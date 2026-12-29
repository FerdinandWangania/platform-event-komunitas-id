import { describe, expect, it } from "vitest";
import { createLogger } from "@/lib/logger";

const CANARIES = {
  email: "peserta.canary@example.test",
  token: "CANARY_TOKEN_7F3A",
  magic: "https://app.example.test/auth/verify?token=CANARY_TOKEN_7F3A",
  signature: "CANARY_SIGNATURE_7F3A",
  cookie: "CANARY_COOKIE_7F3A",
  authorization: "Bearer CANARY_TOKEN_7F3A",
  name: "Nama Canary",
  phone: "080000000000",
};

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
  it("TC-003-01 menulis JSON valid dengan level, waktu, dan ID internal", () => {
    const { logger, lines } = memoryLogger("info");
    logger.info("request selesai", {
      request_id: "req_1",
      community_id: "11111111-1111-4111-8111-111111111111",
      event_id: "22222222-2222-4222-8222-222222222222",
      order_id: "33333333-3333-4333-8333-333333333333",
    });

    expect(lines).toHaveLength(1);
    const parsed = JSON.parse(lines[0] ?? "") as Record<string, unknown>;
    expect(parsed.level).toBe("info");
    expect(parsed.time).toBe("2027-01-03T17:30:00.000Z");
    expect(parsed.request_id).toBe("req_1");
    expect(parsed.community_id).toBe("11111111-1111-4111-8111-111111111111");
    expect(parsed.event_id).toBe("22222222-2222-4222-8222-222222222222");
    expect(parsed.order_id).toBe("33333333-3333-4333-8333-333333333333");
  });

  it("TC-003-02 meredaksi data sensitif di semua level termasuk debug", () => {
    const { logger, output } = memoryLogger("debug");
    logger.debug("request masuk", {
      email: CANARIES.email,
      token: CANARIES.token,
      magic_link: CANARIES.magic,
      signature: CANARIES.signature,
      cookie: CANARIES.cookie,
      authorization: CANARIES.authorization,
      name: CANARIES.name,
      phone: CANARIES.phone,
      community_id: "11111111-1111-4111-8111-111111111111",
    });
    logger.info("request masuk", {
      email: CANARIES.email,
      token: CANARIES.token,
    });

    const text = output();
    for (const value of Object.values(CANARIES)) {
      expect(text).not.toContain(value);
    }
    expect(text).toContain("email_hash");
    expect(text).toContain("11111111-1111-4111-8111-111111111111");
  });

  it("TC-003-03 meredaksi error bersarang dan tidak crash pada objek circular", () => {
    const { logger, output } = memoryLogger("debug");
    const cause = new Error(`provider gagal ${CANARIES.token}`);
    const error = new Error(`database ${CANARIES.email}`, { cause });
    const circular: Record<string, unknown> = {
      nested: { signature: CANARIES.signature },
      list: [{ cookie: CANARIES.cookie }],
    };
    circular.self = circular;

    const child = logger.child({ request_id: "req_child" });
    expect(() =>
      child.error("gagal", {
        error,
        circular,
      }),
    ).not.toThrow();

    const text = output();
    expect(text).not.toContain(CANARIES.token);
    expect(text).not.toContain(CANARIES.email);
    expect(text).not.toContain(CANARIES.signature);
    expect(text).not.toContain(CANARIES.cookie);
    expect(text).toContain("[circular]");
    expect(text).toContain("req_child");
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
