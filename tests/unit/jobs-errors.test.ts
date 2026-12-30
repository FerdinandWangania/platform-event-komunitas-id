import { describe, expect, it } from "vitest";
import { JobPermanentError, sanitizeJobError } from "@/jobs/errors";
import {
  validateDedupeKey,
  validateJobType,
  validatePayload,
  validatePositiveInteger,
} from "@/jobs/validation";

describe("validasi dan sanitasi job", () => {
  it("menyaring email, token, dan password dari pesan error", () => {
    const message = sanitizeJobError(
      new Error(
        "Gagal untuk budi@example.test token=RAHASIA123 https://app.example.test/a?token=RAHASIA456 password=sandi",
      ),
    );
    expect(message).toContain("Gagal untuk");
    expect(message).not.toContain("budi@example.test");
    expect(message).not.toContain("RAHASIA123");
    expect(message).not.toContain("RAHASIA456");
    expect(message).not.toContain("sandi");
    expect(message.length).toBeLessThanOrEqual(1000);
  });

  it("membatasi panjang pesan error dan menangani nilai non-Error", () => {
    expect(sanitizeJobError(new Error("x".repeat(5000))).length).toBe(1000);
    expect(sanitizeJobError("   ")).toBe("Job gagal.");
    expect(sanitizeJobError(123)).toBe("Job gagal.");
    expect(new JobPermanentError("permanen").name).toBe("JobPermanentError");
  });

  it("memvalidasi tipe, payload, dedupe key, dan angka", () => {
    expect(validateJobType("outbox.dispatch")).toBe("outbox.dispatch");
    expect(validateJobType("notification.send")).toBe("notification.send");
    for (const invalid of ["", "Upper", "ada spasi", "1awal", "a".repeat(65)]) {
      expect(() => validateJobType(invalid)).toThrow();
    }

    expect(validateDedupeKey(undefined)).toBeUndefined();
    expect(validateDedupeKey(null)).toBeNull();
    expect(validateDedupeKey("confirmation:ticket-1")).toBe(
      "confirmation:ticket-1",
    );
    expect(() => validateDedupeKey("ada spasi")).toThrow();
    expect(() => validateDedupeKey("x".repeat(201))).toThrow();

    expect(validatePayload({ id: "123" })).toEqual({ id: "123" });
    expect(() => validatePayload(null)).toThrow();
    expect(() => validatePayload([])).toThrow();
    expect(() => validatePayload("teks")).toThrow();
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    expect(() => validatePayload(circular)).toThrow();
    expect(() => validatePayload({ data: "x".repeat(20_000) })).toThrow();

    expect(validatePositiveInteger(undefined, 8, 100)).toBe(8);
    expect(validatePositiveInteger(3, 8, 100)).toBe(3);
    expect(() => validatePositiveInteger(0, 8, 100)).toThrow();
    expect(() => validatePositiveInteger(101, 8, 100)).toThrow();
    expect(() => validatePositiveInteger(1.5, 8, 100)).toThrow();
  });
});
