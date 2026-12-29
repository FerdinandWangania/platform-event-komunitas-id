import { spawn } from "node:child_process";
import { existsSync, renameSync } from "node:fs";

const CANARY = "CANARY_TOKEN_7F3A";
const ENV_FILES = [".env.local", ".env"];

async function main(): Promise<void> {
  if (!existsSync(".next")) {
    console.error("Build .next belum ada. Jalankan npm run build lebih dulu.");
    process.exitCode = 1;
    return;
  }

  const moved: Array<[string, string]> = [];
  for (const fileName of ENV_FILES) {
    if (existsSync(fileName)) {
      const backup = `${fileName}.smoke-bak`;
      renameSync(fileName, backup);
      moved.push([backup, fileName]);
    }
  }

  try {
    const child = spawn("npx", ["next", "start", "--port", "34571"], {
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

    let output = "";
    child.stdout.on("data", (chunk: Buffer) => {
      output += chunk.toString();
    });
    child.stderr.on("data", (chunk: Buffer) => {
      output += chunk.toString();
    });

    await Promise.race([
      new Promise<number | null>((resolve) => {
        child.on("exit", (code) => resolve(code));
      }),
      new Promise<"timeout">((resolve) => {
        setTimeout(() => resolve("timeout"), 15000);
      }),
    ]);

    let served = false;
    try {
      const response = await fetch("http://127.0.0.1:34571/");
      served = response.ok;
    } catch {
      served = false;
    }

    if (child.pid) {
      try {
        process.kill(-child.pid, "SIGTERM");
      } catch {
        // Proses sudah berhenti.
      }
    }

    if (output.includes(CANARY)) {
      console.error("Canary muncul pada output startup.");
      process.exitCode = 1;
      return;
    }

    if (!output.includes("TOKEN_ENCRYPTION_KEY")) {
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
    for (const [backup, fileName] of moved) {
      if (existsSync(backup)) {
        renameSync(backup, fileName);
      }
    }
  }

  process.exit(process.exitCode ?? 0);
}

void main();
