import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  createEmailProviderFromEnv,
  type EmailSendResult,
  type SimulatedEmailRecord,
} from "../src/adapters/email";
import { parseEnv } from "../src/lib/env";
import { loadEnvFiles } from "../src/lib/load-env-files";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(projectRoot);

async function main(): Promise<void> {
  loadEnvFiles(projectRoot);
  const to = readArgument("to") ?? "peserta.uji@example.test";
  const env = parseEnv(process.env);
  let preview: SimulatedEmailRecord | undefined;

  const provider = createEmailProviderFromEnv(env, {
    onSimulatedRecord: (record) => {
      preview = record;
    },
  });

  let result: EmailSendResult;
  try {
    result = await provider.send({
      to,
      template: "ticket_confirmation",
      variables: {
        recipientName: "Peserta Uji",
        eventName: "Event Uji US-004",
        eventDate: "Sabtu, 10 Januari 2027",
        eventLocation: "Daring",
        ticketUrl: `${env.APP_BASE_URL}/tiket/uji?token=contoh-lokal`,
      },
      idempotencyKey: `email-test:${Date.now()}`,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Pengiriman email gagal.";
    console.error(message);
    process.exitCode = 1;
    return;
  }

  console.log(`Provider: ${provider.name}`);
  console.log(`Status: ${result.status}`);
  if (result.providerMessageId) {
    console.log(`Provider message ID: ${result.providerMessageId}`);
  }
  if (result.errorCode) {
    console.log(`Kode error: ${result.errorCode}`);
  }

  if (preview) {
    console.log(`Penerima disamarkan: ${preview.recipientMasked}`);
    console.log(`Tautan terlihat: ${preview.linksVisible ? "ya" : "tidak"}`);
    if (preview.linksVisible) {
      console.log("\n--- Pratinjau email simulasi (lokal) ---");
      console.log(preview.text);
      console.log("--- Akhir pratinjau ---");
    }
  }

  if (result.status === "failed") {
    process.exitCode = 1;
  }
}

function readArgument(name: string): string | undefined {
  const prefix = `--${name}=`;
  const argument = process.argv
    .slice(2)
    .find((item) => item.startsWith(prefix));
  return argument?.slice(prefix.length).trim() || undefined;
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Terjadi kesalahan.");
  process.exitCode = 1;
});
