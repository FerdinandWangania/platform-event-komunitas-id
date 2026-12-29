import { describe, expect, it } from "vitest";
import { sanitizeMigrationError } from "@/lib/sanitize-migration-error";

describe("pesan error migration", () => {
  it("menyembunyikan password mandiri, terkutip, dan ter-encode serta mencetak SQLSTATE", () => {
    const password = "p@ss:w/rd#1";
    const encoded = encodeURIComponent(password);
    const connectionString = `postgresql://platform:${encoded}@127.0.0.1:5432/platform_event`;
    const cause = Object.assign(new Error(`auth failed for ${password}`), {
      code: "28P01",
    });
    const error = new Error(
      `connection failed password=${password} "${password}" '${encoded}'`,
      { cause },
    );

    const sanitized = sanitizeMigrationError(error, connectionString);
    expect(sanitized).toContain("SQLSTATE 28P01");
    expect(sanitized).not.toContain(password);
    expect(sanitized).not.toContain(encoded);
    expect(sanitized).not.toContain(connectionString);
    expect(sanitized).not.toContain("postgresql://");
  });

  it("menyembunyikan password berisi spasi, @, dan / sebelum regex umum", () => {
    const password = "p@ss w/rd";
    const encoded = encodeURIComponent(password);
    const connectionString = `postgresql://platform:${encoded}@127.0.0.1:5432/platform_event`;
    const error = new Error(`login failed password=${password} for user`);

    const sanitized = sanitizeMigrationError(error, connectionString);
    expect(sanitized).not.toContain(password);
    expect(sanitized).not.toContain("w/rd");
    expect(sanitized).not.toContain(encoded);
  });

  it("menyembunyikan URL yang sepenuhnya di-encode", () => {
    const password = "p@ss w/rd";
    const connectionString = `postgresql://platform:${encodeURIComponent(password)}@127.0.0.1:5432/platform_event`;
    const encodedUrl = encodeURIComponent(connectionString);
    const error = new Error(`cannot open ${encodedUrl}`);

    const sanitized = sanitizeMigrationError(error, connectionString);
    expect(sanitized).not.toContain(encodedUrl);
    expect(sanitized).not.toContain(connectionString);
    expect(sanitized).not.toContain(password);
  });

  it("tetap meredaksi password jika %-encoding rusak", () => {
    const connectionString =
      "postgresql://platform:rahasia%ZZ@127.0.0.1:5432/platform_event";
    const error = new Error(
      "auth failed for rahasia%ZZ and postgresql://platform:rahasia%ZZ@127.0.0.1:5432/platform_event",
    );

    const sanitized = sanitizeMigrationError(error, connectionString);
    expect(sanitized).not.toContain("rahasia%ZZ");
    expect(sanitized).not.toContain(connectionString);
  });
});
