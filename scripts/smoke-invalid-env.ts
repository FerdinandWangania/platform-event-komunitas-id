import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, renameSync } from "node:fs";

const CANARY = "CANARY_TOKEN_7F3A";
const ENV_FILES = [".env.local", ".env"];
const REQUIRED_NAMES = [
  "SESSION_SECRET",
  "TOKEN_ENCRYPTION_KEY",
  "CREDENTIALS_ENCRYPTION_KEY",
  "JOB_RUNNER_SECRET",
];

const moved: Array<[string, string]> = [];
let child: ChildProcess | undefined;

function restoreEnvFiles(): void {
  for (const [backup, fileName] of moved) {
    if (existsSync(backup)) {
      renameSync(backup, fileName);
    }
  }
}

function stopChild(signal: NodeJS.Signals = "SIGTERM"): void {
  if (!child?.pid) {
    return;
  }
  try {
    process.kill(-child.pid, signal);
  } catch {
    // Proses sudah berhenti.
  }
}

function childIsRunning(): boolean {
  return Boolean(child?.pid) && child?.exitCode === null && !child?.killed;
}

function cleanupAndExit(code: number): never {
  stopChild();
  restoreEnvFiles();
  process.exit(code);
}

process.on("SIGINT", () => cleanupAndExit(1));
process.on("SIGTERM", () => cleanupAndExit(1));

async function probePort(): Promise<boolean> {
  try {
    const response = await fetch("http://127.0.0.1:34571/");
    return response.ok;
  } catch {
    return false;
  }
}

async function main(): Promise<void> {
  if (!existsSync(".next")) {
    console.error("Build .next belum ada. Jalankan npm run build lebih dulu.");
    process.exitCode = 1;
    return;
  }

  try {
    for (const fileName of ENV_FILES) {
      if (existsSync(fileName)) {
        const backup = `${fileName}.smoke-bak`;
        if (existsSync(backup)) {
          throw new Error(
            `Cadangan ${backup} sudah ada. Hapus atau kembalikan file itu sebelum menjalankan smoke test.`,
          );
        }
        renameSync(fileName, backup);
        moved.push([backup, fileName]);
      }
    }

    child = spawn("npx", ["next", "start", "--port", "34571"], {
      env: {
        ...process.env,
        APP_ENV: "test",
        APP_BASE_URL: "http://localhost:34571",
        DATABASE_URL:
          "postgresql://platform:contoh@127.0.0.1:5432/platform_event_test",
        SESSION_SECRET: CANARY,
        TOKEN_ENCRYPTION_KEY: "",
        CREDENTIALS_ENCRYPTION_KEY: "",
        JOB_RUNNER_SECRET: "",
      },
      stdio: ["ignore", "pipe", "pipe"],
      detached: true,
    });
    child.on("error", () => {
      console.error("Gagal menjalankan next start.");
      cleanupAndExit(1);
    });

    let output = "";
    const onChunk = (chunk: Buffer) => {
      output += chunk.toString();
    };
    child.stdout?.on("data", onChunk);
    child.stderr?.on("data", onChunk);

    const closed = new Promise<void>((resolve) => {
      child?.on("close", () => resolve());
    });

    let timedOut = false;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([
      closed,
      new Promise<void>((resolve) => {
        timeoutId = setTimeout(() => {
          timedOut = true;
          resolve();
        }, 15000);
      }),
    ]);
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    // Jika proses masih hidup setelah timeout, cek port dulu. Server yang
    // tetap melayani dengan env salah harus menggagalkan smoke test.
    let served = false;
    if (timedOut && childIsRunning()) {
      served = await probePort();
      stopChild("SIGTERM");
      const exitedAfterTerm = await Promise.race([
        closed.then(() => true),
        new Promise<boolean>((resolve) => {
          setTimeout(() => resolve(false), 3000);
        }),
      ]);
      if (!exitedAfterTerm) {
        stopChild("SIGKILL");
      }
    } else {
      served = await probePort();
    }

    await closed;

    if (output.includes(CANARY)) {
      console.error("Canary muncul pada output startup.");
      process.exitCode = 1;
      return;
    }

    const missingNames = REQUIRED_NAMES.filter(
      (name) => !output.includes(name),
    );
    if (missingNames.length > 0) {
      console.error("Startup tidak menyebut nama variabel yang bermasalah.");
      console.error(output);
      process.exitCode = 1;
      return;
    }

    if (served) {
      console.error("Startup tetap melayani request dengan environment salah.");
      process.exitCode = 1;
      return;
    }

    console.log("Smoke env startup menolak environment tidak valid.");
  } finally {
    restoreEnvFiles();
  }

  process.exit(process.exitCode ?? 0);
}

void main();
