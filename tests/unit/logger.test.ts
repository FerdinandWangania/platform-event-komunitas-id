import { randomBytes, randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resetEnvCache } from "@/lib/env";
import { createLogger } from "@/lib/logger";
import { isSensitiveFieldName, redactText } from "@/lib/redact";
import { validEnv } from "../helpers/env-fixture";

function secret(): string {
  return randomBytes(18).toString("hex");
}

function memoryLogger(level: "debug" | "info" = "debug") {
  const lines: string[] = [];
  const logger = createLogger({
    level,
    stream: {
      write(chunk) {
        lines.push(chunk);
      },
    },
    now: () => new Date("2027-01-03T17:30:00.000Z"),
  });
  return { logger, lines, output: () => lines.join("") };
}

describe("logger terstruktur", () => {
  const original = { ...process.env };

  beforeEach(() => {
    Object.assign(process.env, validEnv());
    resetEnvCache();
  });

  afterEach(() => {
    for (const key of Object.keys(process.env)) {
      if (!(key in original)) {
        delete process.env[key];
      }
    }
    Object.assign(process.env, original);
    resetEnvCache();
  });

  it("TC-003-01 menulis JSON valid dengan level, waktu, dan ID internal", () => {
    const { logger, lines } = memoryLogger("info");
    logger.info("request selesai", {
      request_id: "req_1",
      community_id: "11111111-1111-4111-8111-111111111111",
      event_id: "22222222-2222-4222-8222-222222222222",
      order_id: "33333333-3333-4333-8333-333333333333",
      level: "palsu",
      time: "palsu",
      msg: "palsu",
    });

    expect(lines).toHaveLength(1);
    const parsed = JSON.parse(lines[0] ?? "") as Record<string, unknown>;
    expect(parsed.level).toBe("info");
    expect(parsed.time).toBe("2027-01-03T17:30:00.000Z");
    expect(parsed.msg).toBe("request selesai");
    expect(parsed.request_id).toBe("req_1");
    expect(parsed.community_id).toBe("11111111-1111-4111-8111-111111111111");
    expect(parsed.event_id).toBe("22222222-2222-4222-8222-222222222222");
    expect(parsed.order_id).toBe("33333333-3333-4333-8333-333333333333");
  });

  it("TC-003-02 meredaksi data sensitif di semua level termasuk debug", () => {
    const { logger, output } = memoryLogger("debug");
    const email = `user.${secret()}@example.test`;
    const ticketToken = secret();
    const apiKey = secret();
    const signature = secret();
    const cookie = secret();
    const phone = "081234567890";
    const magic = `https://app.example.test/auth/verify?token=${ticketToken}&sig=${signature}`;

    logger.debug("request masuk", {
      email,
      ticketToken,
      APIKey: apiKey,
      APIToken: ticketToken,
      tokens: ticketToken,
      passwords: apiKey,
      "x-api-key": apiKey,
      magic_link: magic,
      href: magic,
      tokenCount: 3,
      ticketType: "reguler",
      ticket_type_id: "tt_1",
      statusCode: 200,
      errorCode: "none",
      eventName: "Konser Komunitas",
      fileName: "poster.png",
      signature,
      cookie,
      authorization: `Bearer ${ticketToken}`,
      name: "Nama Contoh",
      phone,
      note: `hubungi ${email} atau ${phone}`,
      payload: JSON.stringify({ ticketToken, email }),
      happened_at: new Date("2027-01-03T17:30:00.000Z"),
      community_id: "11111111-1111-4111-8111-111111111111",
    });
    logger.info("request masuk", { email, ticketToken });

    const text = output();
    for (const value of [
      email,
      ticketToken,
      apiKey,
      signature,
      cookie,
      phone,
      "Nama Contoh",
    ]) {
      expect(text).not.toContain(value);
    }
    expect(text).toContain("email_hash");
    expect(text).toContain("11111111-1111-4111-8111-111111111111");
    expect(text).toContain("https://app.example.test/auth/verify");
    expect(text).not.toContain("?token=");
    expect(text).toContain('"tokenCount":3');
    expect(text).toContain("reguler");
    expect(text).toContain("tt_1");
    expect(text).toContain("Konser Komunitas");
    expect(text).toContain("poster.png");
    expect(isSensitiveFieldName("ticketToken")).toBe(true);
    expect(isSensitiveFieldName("APIKey")).toBe(true);
    expect(isSensitiveFieldName("tokenCount")).toBe(false);
    expect(isSensitiveFieldName("ticketType")).toBe(false);
    expect(isSensitiveFieldName("statusCode")).toBe(false);
  });

  it("telepon Indonesia diredaksi tanpa merusak UUID atau angka panjang", () => {
    const phones = [
      "081234567890",
      "+6281234567890",
      "+62 812-3456-7890",
      "0812-3456-7890",
    ];
    for (const phone of phones) {
      expect(redactText(`hubungi ${phone} sekarang`)).toContain(
        "[telepon disembunyikan]",
      );
      expect(redactText(`hubungi ${phone} sekarang`)).not.toContain(phone);
    }

    expect(redactText("nomor 10812345678901 tetap")).toContain(
      "10812345678901",
    );

    for (let i = 0; i < 500; i += 1) {
      const id = randomUUID();
      expect(redactText(id)).toBe(id);
    }
  });

  it("email pada teks panjang tanpa @ selesai dalam batas waktu longgar", () => {
    const long = "a".repeat(20_000);
    const started = Date.now();
    const redacted = redactText(long);
    expect(redacted.startsWith("a".repeat(4000))).toBe(true);
    expect(redacted).toContain("[dipotong]");
    expect(Date.now() - started).toBeLessThan(200);
  });

  it("rahasia yang memotong batas 4000 tetap diredaksi sebelum dipotong", () => {
    const email = `user.${secret()}@example.test`;
    const token = secret();
    const emailText = `${"x".repeat(3990)} ${email} ekor`;
    const jsonText = `${"y".repeat(3990)} {"token":"${token}"}`;

    const redactedEmail = redactText(emailText);
    const redactedJson = redactText(jsonText);
    expect(redactedEmail).not.toContain(email);
    expect(redactedEmail).not.toContain(email.slice(0, 8));
    expect(redactedJson).not.toContain(token);
    expect(redactedJson).not.toContain(token.slice(0, 8));
  });

  it("JSON yang didahului teks tetap dipindai", () => {
    const token = secret();
    const text = redactText(`provider gagal {"token":"${token}"}`);
    expect(text).not.toContain(token);
    expect(text).toContain("provider gagal");
  });

  it("TC-003-03 meredaksi error bersarang dan tidak crash pada objek circular", () => {
    const { logger, output } = memoryLogger("debug");
    const token = secret();
    const stackSecret = secret();
    const childSecret = secret();
    const email = `user.${secret()}@example.test`;
    const signature = secret();
    const cookie = secret();
    const cause = new Error(`provider gagal token=${token}`);
    const error = new Error(`database ${email}`, { cause });
    error.stack = `Error: database gagal\n    at verify (token=${stackSecret})`;
    const shared = { community_id: "11111111-1111-4111-8111-111111111111" };
    const circular: Record<string, unknown> = {
      nested: { signature },
      list: [{ cookie }],
      left: shared,
      right: shared,
    };
    circular.self = circular;

    const throwing = {
      get boom() {
        throw new Error("getter gagal");
      },
    };

    let deep: Record<string, unknown> = { leaf: token };
    for (let i = 0; i < 12; i += 1) {
      deep = { child: deep };
    }

    const child = logger.child({
      request_id: "req_child",
      ticketToken: childSecret,
    });
    expect(() =>
      child.error("gagal", {
        error,
        circular,
        throwing,
        deep,
      }),
    ).not.toThrow();

    const text = output();
    expect(text).not.toContain(token);
    expect(text).not.toContain(stackSecret);
    expect(text).not.toContain(childSecret);
    expect(text).not.toContain(email);
    expect(text).not.toContain(signature);
    expect(text).not.toContain(cookie);
    expect(text).toContain("[circular]");
    expect(text).toContain("req_child");
    expect(text).toContain("11111111-1111-4111-8111-111111111111");
    const parsed = JSON.parse(text) as {
      circular: { left: unknown; right: unknown };
      error: { stack?: string; cause?: { message?: string } };
    };
    expect(parsed.circular.left).toEqual(parsed.circular.right);
    expect(parsed.error.stack).toBeTruthy();
    expect(parsed.error.cause?.message).toBeTruthy();
  });

  it("TC-003-04 menjaga satu objek JSON per event meski input berisi newline", () => {
    const { logger, lines } = memoryLogger("info");
    logger.info("pesan", {
      note: 'baris1\n{"level":"error","msg":"palsu"}\nbaris2',
      community_id: "11111111-1111-4111-8111-111111111111",
    });

    expect(lines).toHaveLength(1);
    expect(lines[0]?.includes('\n{"level"')).toBe(false);
    const parsed = JSON.parse(lines[0] ?? "") as { note: string };
    expect(parsed.note).toContain("palsu");
    expect(lines[0]?.trim().split("\n")).toHaveLength(1);
  });
});
