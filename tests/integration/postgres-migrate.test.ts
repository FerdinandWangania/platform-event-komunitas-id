import { readdirSync } from "node:fs";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const databaseUrl = process.env.DATABASE_URL;

describe("PostgreSQL sungguhan setelah migration", () => {
  let sql: ReturnType<typeof postgres> | undefined;

  beforeAll(async () => {
    if (!databaseUrl) {
      throw new Error(
        "DATABASE_URL wajib diisi untuk integration test. Jalankan PostgreSQL yang sudah dimigrasikan.",
      );
    }

    sql = postgres(databaseUrl, {
      max: 1,
      prepare: false,
      onnotice: () => undefined,
    });
    const db = drizzle(sql);
    await migrate(db, { migrationsFolder: "./drizzle" });
  });

  afterAll(async () => {
    await sql?.end({ timeout: 5 });
  });

  function db() {
    if (!sql) {
      throw new Error("Koneksi PostgreSQL belum siap.");
    }
    return sql;
  }

  it("terhubung ke PostgreSQL dan mencatat migration Drizzle", async () => {
    const ping = await db()<{ ok: number }[]>`select 1 as ok`;
    expect(ping[0]?.ok).toBe(1);

    const migrations = await db()<{ hash: string }[]>`
      select hash from drizzle.__drizzle_migrations
    `;
    expect(migrations.length).toBeGreaterThan(0);
  });

  it("mendukung konvensi ARD 9.1: UUID acak dan timestamptz UTC", async () => {
    const rows = await db()<{ id: string; created_at: string; tz: string }[]>`
      select
        gen_random_uuid()::text as id,
        now()::text as created_at,
        current_setting('TimeZone') as tz
    `;

    expect(rows[0]?.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(rows[0]?.created_at).toMatch(/\+00/);
    expect(["UTC", "Etc/UTC"]).toContain(rows[0]?.tz);
  });

  it("belum membuat tabel domain yang menjadi milik story berikutnya", async () => {
    const tables = await db()<{ tablename: string }[]>`
      select tablename
      from pg_tables
      where schemaname = 'public'
      order by tablename
    `;

    expect(tables.map((table) => table.tablename)).toEqual([]);
  });

  it("menyimpan file migration SQL di folder drizzle", () => {
    const files = readdirSync("drizzle").filter((name) =>
      name.endsWith(".sql"),
    );
    expect(files.length).toBeGreaterThan(0);
  });
});
