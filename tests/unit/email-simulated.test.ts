import { describe, expect, it } from "vitest";
import {
  createSimulatedEmailProvider,
  maskEmailRecipient,
} from "@/adapters/email/simulated/provider";
import type {
  SendEmailInput,
  SimulatedEmailRecord,
} from "@/adapters/email/types";
import { createLogger } from "@/lib/logger";

const input: SendEmailInput = {
  to: "peserta.rahasia@example.test",
  template: "magic_link",
  variables: {
    recipientName: "Budi",
    link: "https://app.example.test/masuk?token=TOKEN_RAHASIA_123",
  },
  idempotencyKey: "magic:123",
};

function captureLogger() {
  const lines: string[] = [];
  const logger = createLogger({
    level: "debug",
    stream: {
      write(chunk) {
        lines.push(chunk);
      },
    },
  });
  return { logger, output: () => lines.join("") };
}

describe("provider email simulasi", () => {
  it("TC-004-03 di lokal: penerima disamarkan dan tautan boleh terlihat", async () => {
    const { logger, output } = captureLogger();
    const records: SimulatedEmailRecord[] = [];
    const provider = createSimulatedEmailProvider({
      appEnv: "local",
      logger,
      onRecord: (record) => {
        records.push(record);
      },
    });

    const result = await provider.send(input);

    expect(result).toEqual({ status: "simulated" });
    expect(records).toHaveLength(1);
    const record = records[0];
    expect(record?.linksVisible).toBe(true);
    expect(record?.text).toContain(input.variables.link!);
    expect(record?.recipientMasked).toBe("p***@e***.test");
    expect(record?.recipientMasked).not.toContain("peserta.rahasia");
    expect(JSON.stringify(record)).not.toContain(
      "peserta.rahasia@example.test",
    );
    expect(output()).toContain("email_simulated");
    expect(output()).toContain("p***@e***.test");
    expect(output()).not.toContain("peserta.rahasia@example.test");
    expect(output()).not.toContain("TOKEN_RAHASIA_123");
    expect(output()).not.toContain("Budi");
  });

  it("TC-004-03 di demo publik: tautan dan token disembunyikan", async () => {
    const { logger } = captureLogger();
    const records: SimulatedEmailRecord[] = [];
    const provider = createSimulatedEmailProvider({
      appEnv: "demo",
      showLinks: false,
      logger,
      onRecord: (record) => {
        records.push(record);
      },
    });

    const result = await provider.send(input);

    expect(result.status).toBe("simulated");
    const record = records[0];
    expect(record?.linksVisible).toBe(false);
    expect(JSON.stringify(record)).not.toContain("TOKEN_RAHASIA_123");
    expect(JSON.stringify(record)).not.toContain("https://app.example.test");
    expect(JSON.stringify(record)).not.toContain(
      "peserta.rahasia@example.test",
    );
    expect(record?.text).toContain("[tautan disembunyikan]");
    expect(record?.html).not.toContain('href="https://');
  });

  it("TC-004-03 pratinjau demo berdata fiktif dapat menampilkan tautan dengan opt-in", async () => {
    const records: SimulatedEmailRecord[] = [];
    const provider = createSimulatedEmailProvider({
      appEnv: "demo",
      showLinks: true,
      logger: captureLogger().logger,
      onRecord: (record) => {
        records.push(record);
      },
    });

    await provider.send(input);
    expect(records[0]?.linksVisible).toBe(true);
    expect(records[0]?.text).toContain(input.variables.link!);
  });

  it("tidak menampilkan tautan di selfhost meskipun flag disetel", async () => {
    const records: SimulatedEmailRecord[] = [];
    const provider = createSimulatedEmailProvider({
      appEnv: "selfhost",
      showLinks: true,
      logger: captureLogger().logger,
      onRecord: (record) => {
        records.push(record);
      },
    });

    await provider.send(input);
    expect(records[0]?.linksVisible).toBe(false);
    expect(JSON.stringify(records[0])).not.toContain("TOKEN_RAHASIA_123");
  });

  it("menyamarkan berbagai bentuk alamat penerima", () => {
    expect(maskEmailRecipient("a@b.co")).toBe("a***@b***.co");
    expect(maskEmailRecipient("Budi.Santoso@contoh.id")).toBe("B***@c***.id");
    expect(maskEmailRecipient("bukan-email")).toBe("***");
    expect(maskEmailRecipient("@example.test")).toBe("***");
  });
});
