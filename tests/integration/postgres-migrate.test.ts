import { spawn, spawnSync } from "node:child_process";
import {
  cpSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { bigint, getTableConfig, pgTable } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sql as dsql } from "drizzle-orm";
import { closeDb, createPostgresClient } from "@/db/client";
import { timestamptzNotNull, uuidPrimaryKey } from "@/db/conventions";
import { withTransaction } from "@/db/tx";
import { resetEnvCache } from "@/lib/env";
import { CANARY_TOKEN } from "../helpers/env-fixture";
import { startCredentialEchoServer } from "../helpers/fake-pg-server";
import {
  createEmptyTestDatabase,
  dropTestDatabase,
  requireDatabaseUrl,
} from "../helpers/postgres-admin";

const databaseUrl = requireDatabaseUrl();

describe("PostgreSQL sungguhan setelah migration CI", () => {
  let sql: ReturnType<typeof postgres>;

  beforeAll(() => {
    sql = postgres(databaseUrl, {
      max: 1,
      prepare: false,
      onnotice: () => undefined,
    });
  });

  afterAll(async () => {
    await sql.end({ timeout: 5 });
    await closeDb();
    resetEnvCache();
  });

  it("TC-002-24 memakai PostgreSQL nyata yang sudah dimigrasi sebelum test", async () => {
    const meta = await sql<
      { db: string; version: string }[]
    >`select current_database() as db, version() as version`;
    expect(meta[0]?.version).toMatch(/PostgreSQL/i);
    expect(meta[0]?.db.length).toBeGreaterThan(0);

    const migrations = await sql<{ id: number }[]>`
      select id from drizzle.__drizzle_migrations
    `;
    expect(migrations.length).toBeGreaterThan(0);

    const files = readdirSync("drizzle").filter((name) =>
      name.endsWith(".sql"),
    );
    expect(migrations.length).toBe(files.length);
  });

  it("TC-002-08 memeriksa information_schema memakai helper konvensi", async () => {
    await sql.unsafe(createTableSqlFromConventionHelpers());
    const columns = await sql<
      {
        column_name: string;
        data_type: string;
        column_default: string | null;
      }[]
    >`
      select column_name, data_type, column_default
      from information_schema.columns
      where table_name = 'qa_convention_probe'
      order by column_name
    `;
    const byName = Object.fromEntries(
      columns.map((column) => [column.column_name, column]),
    );
    expect(byName.id?.data_type).toBe("uuid");
    expect(byName.id?.column_default).toContain("gen_random_uuid");
    expect(byName.created_at?.data_type).toBe("timestamp with time zone");
    expect(byName.price_idr?.data_type).toBe("bigint");

    const domainTables = await sql<
      { table_name: string; column_name: string; data_type: string }[]
    >`
      select table_name, column_name, data_type
      from information_schema.columns
      where table_schema = 'public'
        and table_name in ('audit_logs', 'rate_limits')
      order by table_name, column_name
    `;
    const auditId = domainTables.find(
      (column) =>
        column.table_name === "audit_logs" && column.column_name === "id",
    );
    const auditTime = domainTables.find(
      (column) =>
        column.table_name === "audit_logs" &&
        column.column_name === "created_at",
    );
    const rateId = domainTables.find(
      (column) =>
        column.table_name === "rate_limits" && column.column_name === "id",
    );
    const rateWindow = domainTables.find(
      (column) =>
        column.table_name === "rate_limits" &&
        column.column_name === "window_started_at",
    );
    expect(auditId?.data_type).toBe("uuid");
    expect(auditTime?.data_type).toBe("timestamp with time zone");
    expect(rateId?.data_type).toBe("uuid");
    expect(rateWindow?.data_type).toBe("timestamp with time zone");
  });

  it("TC-002-08 memastikan pgcrypto aktif dan jurnal migration tercatat", async () => {
    const extensions = await sql<{ extname: string }[]>`
      select extname from pg_extension where extname = 'pgcrypto'
    `;
    expect(extensions).toHaveLength(1);

    const journal = await sql<{ hash: string }[]>`
      select hash from drizzle.__drizzle_migrations
    `;
    expect(journal.length).toBeGreaterThan(0);
  });

  it("TC-002-08 dan TC-002-10 menjaga UUID acak serta instan timestamptz", async () => {
    await sql`
      create temporary table qa_time_probe (
        id uuid primary key default gen_random_uuid(),
        happened_at timestamptz not null
      )
    `;
    await sql`
      insert into qa_time_probe (happened_at)
      values ('2027-01-04T00:30:00+07:00')
    `;

    try {
      await sql`set time zone 'UTC'`;
      const utc = await sql<{ happened_at: string }[]>`
        select happened_at::text as happened_at from qa_time_probe
      `;
      await sql`set time zone 'Asia/Jakarta'`;
      const jakarta = await sql<{ happened_at: string }[]>`
        select happened_at::text as happened_at from qa_time_probe
      `;

      expect(utc[0]?.happened_at).toContain("2027-01-03 17:30:00");
      expect(jakarta[0]?.happened_at).toContain("2027-01-04 00:30:00");
    } finally {
      await sql`reset time zone`;
    }
  });

  it("TC-002-09 menyimpan rupiah bulat dan menolak nilai negatif pada tabel sementara", async () => {
    await sql`
      create temporary table qa_money_probe (
        id uuid primary key default gen_random_uuid(),
        price_idr bigint not null check (price_idr >= 0),
        status text not null check (status in ('draft', 'published'))
      )
    `;
    await sql`
      insert into qa_money_probe (price_idr, status)
      values (12345, 'draft')
    `;
    const rows = await sql<{ price_idr: string }[]>`
      select price_idr::text as price_idr from qa_money_probe
    `;
    expect(rows[0]?.price_idr).toBe("12345");

    await expect(
      sql`insert into qa_money_probe (price_idr, status) values (-1, 'draft')`,
    ).rejects.toThrow();
  });

  it("TC-002-11 commit dan rollback lewat withTransaction", async () => {
    await sql`
      create table if not exists qa_tx_probe (
        id uuid primary key default gen_random_uuid(),
        label text not null
      )
    `;
    await sql`delete from qa_tx_probe`;

    await withTransaction(async (tx) => {
      await tx.execute(
        dsql`insert into qa_tx_probe (label) values ('satu'), ('dua')`,
      );
    });
    const committed = await sql<{ count: string }[]>`
      select count(*)::text as count from qa_tx_probe
    `;
    expect(committed[0]?.count).toBe("2");

    await expect(
      withTransaction(async (tx) => {
        await tx.execute(dsql`insert into qa_tx_probe (label) values ('tiga')`);
        throw new Error("gagal di tengah transaksi");
      }),
    ).rejects.toThrow(/gagal di tengah transaksi/);

    const afterRollback = await sql<{ count: string }[]>`
      select count(*)::text as count from qa_tx_probe
    `;
    expect(afterRollback[0]?.count).toBe("2");
    await sql`drop table qa_tx_probe`;
  });

  it("TC-002-29 menyimpan teks berparameter tanpa merangkai SQL", async () => {
    await sql`
      create temporary table qa_quote_probe (
        id uuid primary key default gen_random_uuid(),
        name text not null
      )
    `;
    const name = "Komunitas D'Art";
    await sql`insert into qa_quote_probe (name) values (${name})`;
    const rows = await sql<{ name: string }[]>`
      select name from qa_quote_probe
    `;
    expect(rows[0]?.name).toBe(name);
  });
});

describe("migration dari database kosong", () => {
  const freshDb = "platform_event_test_migrate";
  let freshUrl = "";

  beforeAll(async () => {
    freshUrl = await createEmptyTestDatabase(freshDb);
  });

  afterAll(async () => {
    await dropTestDatabase(freshDb);
  });

  it("TC-002-06 dan TC-002-07 migration kosong berhasil dan aman diulang", async () => {
    const first = runMigrate({
      DATABASE_URL: freshUrl,
      DIRECT_DATABASE_URL: freshUrl,
    });
    expect(first.status).toBe(0);

    const sql = postgres(freshUrl, {
      max: 1,
      prepare: false,
      onnotice: () => undefined,
    });
    try {
      const journal = await sql<{ hash: string }[]>`
        select hash from drizzle.__drizzle_migrations
      `;
      const files = readdirSync("drizzle").filter((name) =>
        name.endsWith(".sql"),
      );
      expect(journal).toHaveLength(files.length);

      await sql`create table qa_marker (id int, label text not null)`;
      await sql`insert into qa_marker (id, label) values (1, 'tetap')`;
      const second = runMigrate({
        DATABASE_URL: freshUrl,
        DIRECT_DATABASE_URL: freshUrl,
      });
      expect(second.status).toBe(0);

      const marker = await sql<{ id: number; label: string }[]>`
        select id, label from qa_marker
      `;
      expect(marker).toEqual([{ id: 1, label: "tetap" }]);

      const journalAgain = await sql<{ hash: string }[]>`
        select hash from drizzle.__drizzle_migrations
      `;
      expect(journalAgain).toHaveLength(journal.length);
    } finally {
      await sql.end({ timeout: 5 });
    }
  });
});

describe("pilihan URL dan kegagalan migration", () => {
  const dbA = "platform_event_test_direct";
  const dbB = "platform_event_test_pooled";

  afterAll(async () => {
    await dropTestDatabase(dbA);
    await dropTestDatabase(dbB);
  });

  it("TC-002-13 memakai DIRECT_DATABASE_URL lebih dulu, lalu DATABASE_URL", async () => {
    const urlA = await createEmptyTestDatabase(dbA);
    const urlB = await createEmptyTestDatabase(dbB);

    const first = runMigrate({
      DATABASE_URL: urlB,
      DIRECT_DATABASE_URL: urlA,
    });
    expect(first.status).toBe(0);

    const sqlA = postgres(urlA, { max: 1, prepare: false });
    const sqlB = postgres(urlB, { max: 1, prepare: false });
    try {
      const journalA = await sqlA<{ exists: boolean }[]>`
        select exists(
          select 1 from information_schema.tables
          where table_schema = 'drizzle' and table_name = '__drizzle_migrations'
        ) as exists
      `;
      const journalB = await sqlB<{ exists: boolean }[]>`
        select exists(
          select 1 from information_schema.tables
          where table_schema = 'drizzle' and table_name = '__drizzle_migrations'
        ) as exists
      `;
      expect(journalA[0]?.exists).toBe(true);
      expect(journalB[0]?.exists).toBe(false);
    } finally {
      await sqlA.end({ timeout: 5 });
      await sqlB.end({ timeout: 5 });
    }

    const second = runMigrate({
      DATABASE_URL: urlB,
      DIRECT_DATABASE_URL: "",
    });
    expect(second.status).toBe(0);

    const sqlBAfter = postgres(urlB, {
      max: 1,
      prepare: false,
      onnotice: () => undefined,
    });
    try {
      const journalB = await sqlBAfter<{ hash: string }[]>`
        select hash from drizzle.__drizzle_migrations
      `;
      expect(journalB.length).toBeGreaterThan(0);
    } finally {
      await sqlBAfter.end({ timeout: 5 });
    }
  });

  it("TC-002-14 gagal cepat tanpa membocorkan password atau URL", () => {
    const closed = runMigrate({
      DATABASE_URL: "postgresql://platform:secret@127.0.0.1:1/platform_event",
      DIRECT_DATABASE_URL:
        "postgresql://platform:secret@127.0.0.1:1/platform_event",
    });
    expect(closed.status).not.toBe(0);
    expect(closed.stdout + closed.stderr).not.toContain("secret");
    expect(closed.stdout + closed.stderr).not.toContain("postgresql://");

    const wrongPassword = runMigrate({
      DATABASE_URL: databaseUrl.replace(/:[^:@]+@/, `:${CANARY_TOKEN}@`),
      DIRECT_DATABASE_URL: databaseUrl.replace(/:[^:@]+@/, `:${CANARY_TOKEN}@`),
    });
    expect(wrongPassword.status).not.toBe(0);
    expect(wrongPassword.stdout + wrongPassword.stderr).not.toContain(
      CANARY_TOKEN,
    );
  });

  it("db:migrate:test meredaksi password yang digemakan server palsu", async () => {
    const dummyPassword = "dummy-password-bocor";
    const secrets = { password: dummyPassword, url: "" };
    const echo = await startCredentialEchoServer(secrets);
    const dummyUrl = `postgresql://platform:${dummyPassword}@127.0.0.1:${echo.port}/platform_event_test`;
    secrets.url = dummyUrl;

    try {
      const rawClient = postgres(dummyUrl, {
        max: 1,
        prepare: false,
        connect_timeout: 3,
        onnotice: () => undefined,
      });
      let rawMessage = "";
      try {
        await rawClient`select 1`;
      } catch (error) {
        rawMessage = error instanceof Error ? error.message : String(error);
      } finally {
        await rawClient.end({ timeout: 1 }).catch(() => undefined);
      }

      // Server palsu memang menggemakan kredensial. Tanpa sanitasi,
      // tes ini akan gagal karena password muncul di output.
      expect(rawMessage).toContain(dummyPassword);

      // spawn async: spawnSync memblokir event loop, sehingga server
      // palsu di proses yang sama tidak bisa membalas.
      const failed = await runMigrateTestAsync({
        TEST_DATABASE_URL: dummyUrl,
        DATABASE_URL: dummyUrl,
        DIRECT_DATABASE_URL: dummyUrl,
      });
      const output = `${failed.stdout}${failed.stderr}`;
      expect(failed.status).not.toBe(0);
      expect(output).toContain("Migration gagal");
      expect(output).toContain("password authentication failed");
      expect(output).not.toContain("CONNECT_TIMEOUT");
      expect(output).not.toContain(dummyPassword);
      expect(output).not.toContain(dummyUrl);
      expect(output).not.toContain("postgresql://");
    } finally {
      await echo.close();
    }
  });

  it("TC-002-15 membatalkan migration rusak beserta catatan jurnalnya", async () => {
    const brokenDb = "platform_event_test_broken";
    const brokenUrl = await createEmptyTestDatabase(brokenDb);
    const workdir = mkdtempSync(join(tmpdir(), "drizzle-broken-"));
    cpSync("drizzle", join(workdir, "drizzle"), { recursive: true });
    writeFileSync(
      join(workdir, "drizzle", "0002_broken.sql"),
      "CREATE TABLE qa_broken_probe (id uuid primary key);\nSELECT 1/0;\n",
    );
    const journal = JSON.parse(
      readFileSync(join(workdir, "drizzle", "meta", "_journal.json"), "utf8"),
    ) as {
      entries: Array<Record<string, unknown>>;
    };
    journal.entries.push({
      idx: journal.entries.length,
      version: "7",
      when: Date.now(),
      tag: "0002_broken",
      breakpoints: true,
    });
    writeFileSync(
      join(workdir, "drizzle", "meta", "_journal.json"),
      JSON.stringify(journal, null, 2),
    );

    const sql = postgres(brokenUrl, {
      max: 1,
      prepare: false,
      onnotice: () => undefined,
    });
    try {
      await migrate(drizzle(sql), { migrationsFolder: "./drizzle" });
      await expect(
        migrate(drizzle(sql), {
          migrationsFolder: join(workdir, "drizzle"),
        }),
      ).rejects.toThrow();

      const tables = await sql<{ tablename: string }[]>`
        select tablename from pg_tables
        where schemaname = 'public' and tablename = 'qa_broken_probe'
      `;
      expect(tables).toHaveLength(0);

      const journalRows = await sql<{ id: number }[]>`
        select id from drizzle.__drizzle_migrations
      `;
      const appliedBeforeBroken = readdirSync("drizzle").filter((name) =>
        name.endsWith(".sql"),
      );
      expect(journalRows).toHaveLength(appliedBeforeBroken.length);
    } finally {
      await sql.end({ timeout: 5 });
      await dropTestDatabase(brokenDb);
    }
  });

  it("TC-002-23 menerima password URL-encoded berisi karakter khusus", async () => {
    const password = "p@ss:w/rd#1";
    const role = "qa_special_user";
    const admin = postgres(databaseUrl, {
      max: 1,
      prepare: false,
      onnotice: () => undefined,
    });
    try {
      await admin.unsafe(`DROP ROLE IF EXISTS ${role}`);
      await admin.unsafe(
        `CREATE ROLE ${role} LOGIN PASSWORD '${password.replaceAll("'", "''")}'`,
      );
      await admin.unsafe(
        `GRANT CONNECT ON DATABASE "${currentDb()}" TO ${role}`,
      );

      const encoded = new URL(databaseUrl);
      encoded.username = role;
      encoded.password = password;
      const client = createPostgresClient(encoded.toString(), { max: 1 });
      try {
        const rows = await client<{ ok: number }[]>`select 1 as ok`;
        expect(rows[0]?.ok).toBe(1);
      } finally {
        await client.end({ timeout: 5 });
      }

      const wrong = new URL(databaseUrl);
      wrong.username = role;
      wrong.password = "salah:@/#";
      const failing = createPostgresClient(wrong.toString(), { max: 1 });
      try {
        await expect(failing`select 1`).rejects.toMatchObject({
          code: "28P01",
        });
        try {
          await failing`select 1`;
        } catch (error) {
          const message =
            error instanceof Error ? error.message : String(error);
          expect(message).not.toContain(wrong.toString());
          expect(message).not.toContain(encodeURIComponent("salah:@/#"));
          expect(message).not.toContain("salah:@/#");
        }
      } finally {
        await failing.end({ timeout: 5 });
      }
    } finally {
      await admin.unsafe(`DROP OWNED BY ${role}`);
      await admin.unsafe(`DROP ROLE IF EXISTS ${role}`);
      await admin.end({ timeout: 5 });
    }
  });
});

function runMigrate(overrides: Record<string, string>) {
  return spawnSync("npx", ["tsx", "scripts/migrate.ts"], {
    encoding: "utf8",
    timeout: 20000,
    env: {
      ...process.env,
      CI: "true",
      ...overrides,
    },
  });
}

function runMigrateTestAsync(
  overrides: Record<string, string>,
): Promise<{ status: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn("npx", ["tsx", "scripts/migrate.ts", "--test"], {
      env: {
        ...process.env,
        CI: "true",
        APP_ENV: "test",
        ...overrides,
      },
    });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error("migrate:test melebihi batas waktu"));
    }, 20000);
    child.stdout.on("data", (chunk: Buffer | string) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk: Buffer | string) => {
      stderr += chunk.toString();
    });
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on("close", (status) => {
      clearTimeout(timer);
      resolve({ status, stdout, stderr });
    });
  });
}

function currentDb(): string {
  return new URL(databaseUrl).pathname.replace(/^\//, "");
}

function createTableSqlFromConventionHelpers(): string {
  const probe = pgTable("qa_convention_probe", {
    id: uuidPrimaryKey(),
    createdAt: timestamptzNotNull("created_at"),
    priceIdr: bigint("price_idr", { mode: "number" }).notNull(),
  });
  const config = getTableConfig(probe);
  const columns = config.columns.map((column) => {
    const parts = [`"${column.name}"`, column.getSQLType()];
    if (column.primary) {
      parts.push("primary key");
    }
    if (column.notNull && !column.primary) {
      parts.push("not null");
    }
    const defaultSql = columnDefaultSql(column.default);
    if (defaultSql) {
      parts.push(`default ${defaultSql}`);
    }
    return parts.join(" ");
  });
  return `create temporary table qa_convention_probe (${columns.join(", ")})`;
}

function columnDefaultSql(value: unknown): string | undefined {
  if (!value || typeof value !== "object" || !("queryChunks" in value)) {
    return undefined;
  }
  const chunks = (value as { queryChunks: Array<{ value?: string[] }> })
    .queryChunks;
  const text = chunks
    .map((chunk) => chunk.value?.join("") ?? "")
    .join("")
    .trim();
  return text.length > 0 ? text : undefined;
}
