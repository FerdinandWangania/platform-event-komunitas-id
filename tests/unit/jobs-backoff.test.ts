import { describe, expect, it } from "vitest";
import { computeBackoffMs } from "@/jobs/backoff";

describe("backoff job", () => {
  it("memakai min(base x 2^attempts, max) tanpa jitter saat random 0", () => {
    expect(
      computeBackoffMs(1, {
        baseMs: 30_000,
        maxMs: 3_600_000,
        random: () => 0,
      }),
    ).toBe(60_000);
    expect(
      computeBackoffMs(2, {
        baseMs: 30_000,
        maxMs: 3_600_000,
        random: () => 0,
      }),
    ).toBe(120_000);
    expect(
      computeBackoffMs(7, {
        baseMs: 30_000,
        maxMs: 3_600_000,
        random: () => 0,
      }),
    ).toBe(3_600_000);
    expect(
      computeBackoffMs(30, {
        baseMs: 30_000,
        maxMs: 3_600_000,
        random: () => 0,
      }),
    ).toBe(3_600_000);
  });

  it("menambahkan jitter 0 sampai baseMs - 1", () => {
    expect(
      computeBackoffMs(1, {
        baseMs: 30_000,
        maxMs: 3_600_000,
        random: () => 0.5,
      }),
    ).toBe(75_000);
    expect(
      computeBackoffMs(1, {
        baseMs: 30_000,
        maxMs: 3_600_000,
        random: () => 1,
      }),
    ).toBe(60_000 + 29_999);
    expect(
      computeBackoffMs(1, {
        baseMs: 30_000,
        maxMs: 3_600_000,
        random: () => Number.NaN,
      }),
    ).toBe(60_000);
  });

  it("menolak argumen backoff yang tidak valid", () => {
    expect(() => computeBackoffMs(0)).toThrow(RangeError);
    expect(() => computeBackoffMs(1.5)).toThrow(RangeError);
    expect(() => computeBackoffMs(1, { baseMs: 0, maxMs: 1000 })).toThrow(
      RangeError,
    );
    expect(() => computeBackoffMs(1, { baseMs: 1000, maxMs: 500 })).toThrow(
      RangeError,
    );
  });
});
