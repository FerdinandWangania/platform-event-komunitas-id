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
});
