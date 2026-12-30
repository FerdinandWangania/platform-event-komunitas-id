import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createEmptyTestDatabase,
  dropTestDatabase,
  requireDatabaseUrl,
} from "../helpers/postgres-admin";

const adminDatabaseUrl = requireDatabaseUrl();
const rlsDatabaseName = "platform_event_test_rls";
const DATA_API_ROLES = ["anon", "authenticated"] as const;

let admin: ReturnType<typeof postgres> | undefined;
let sql: ReturnType<typeof postgres> | undefined;
let rlsDatabaseUrl = "";
const createdRoles: string[] = [];

describe("RLS dan hak Data API", () => {
  beforeAll(async () => {
    admin = postgres(adminDatabaseUrl, {
      max: 1,
      prepare: false,
      onnotice: () => undefined,
    });

    for (const role of DATA_API_ROLES) {
      await ensureRole(role);
    }

    rlsDatabaseUrl = await createEmptyTestDatabase(rlsDatabaseName);
    sql = postgres(rlsDatabaseUrl, {
      max: 1,
      prepare: false,
      onnotice: () => undefined,
    });

    // Supabase memberi hak default kepada anon/authenticated/PUBLIC untuk
    // tabel baru di schema public. Pasang hak itu SEBELUM migration supaya
    // test membuktikan migration 0003 benar-benar mencabutnya.
    await sql.unsafe(`
      ALTER DEFAULT PRIVILEGES IN SCHEMA public
        GRANT ALL ON TABLES TO anon, authenticated, PUBLIC
    `);
    await migrate(drizzle(sql), { migrationsFolder: "drizzle" });
  });

  afterAll(async () => {
    try {
      if (sql) {
        await sql.end({ timeout: 5 });
      }
      if (rlsDatabaseUrl) {
        await dropTestDatabase(rlsDatabaseName);
      }
    } finally {
      if (admin) {
        for (const role of createdRoles) {
          await admin.unsafe(`DROP ROLE IF EXISTS "${role}"`);
        }
        await admin.end({ timeout: 5 });
      }
    }
  });

  it("TC-006-16, TC-005-05 RLS aktif dan anon/authenticated/PUBLIC tidak punya hak baca", async () => {
    if (!sql) {
      throw new Error("Database test RLS belum siap.");
    }

    const rls = await sql<
      {
        relname: string;
        relrowsecurity: boolean;
        relforcerowsecurity: boolean;
      }[]
    >`
      select relname, relrowsecurity, relforcerowsecurity
      from pg_class
      where relname in ('audit_logs', 'rate_limits', 'jobs', 'outbox_events')
    `;
    expect(rls).toHaveLength(4);
    for (const row of rls) {
      expect(row.relrowsecurity).toBe(true);
      expect(row.relforcerowsecurity).toBe(false);
    }

    const privileges = await sql<
      { grantee: string; table_name: string; privilege_type: string }[]
    >`
      select grantee, table_name, privilege_type
      from information_schema.role_table_grants
      where table_schema = 'public'
        and table_name in ('audit_logs', 'rate_limits', 'jobs', 'outbox_events')
        and grantee in ('anon', 'authenticated', 'PUBLIC')
    `;
    expect(privileges).toEqual([]);

    for (const table of [
      "audit_logs",
      "rate_limits",
      "jobs",
      "outbox_events",
    ]) {
      for (const role of DATA_API_ROLES) {
        const rows = await sql<{ allowed: boolean }[]>`
          select has_table_privilege(
            ${role},
            ${`public.${table}`},
            'SELECT'
          ) as allowed
        `;
        expect(rows[0]?.allowed, `${role} tidak boleh membaca ${table}`).toBe(
          false,
        );
      }
    }
  });
});

async function ensureRole(role: string): Promise<void> {
  if (!admin) {
    throw new Error("Koneksi admin database test belum siap.");
  }
  const existing = await admin<{ exists: boolean }[]>`
    select exists(select 1 from pg_roles where rolname = ${role}) as exists
  `;
  if (existing[0]?.exists) {
    return;
  }
  await admin.unsafe(`CREATE ROLE "${role}" NOLOGIN`);
  createdRoles.push(role);
}
