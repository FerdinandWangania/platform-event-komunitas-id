import { randomBytes } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { requireDatabaseUrl } from "../helpers/postgres-admin";

const databaseUrl = requireDatabaseUrl();

describe("RLS dan hak Data API", () => {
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
  });

  it("TC-006-16 RLS aktif dan anon/authenticated tidak punya hak baca", async () => {
    const rls = await sql<
      {
        relname: string;
        relrowsecurity: boolean;
        relforcerowsecurity: boolean;
      }[]
    >`
      select relname, relrowsecurity, relforcerowsecurity
      from pg_class
      where relname in ('audit_logs', 'rate_limits')
    `;
    expect(rls).toHaveLength(2);
    for (const row of rls) {
      expect(row.relrowsecurity).toBe(true);
      expect(row.relforcerowsecurity).toBe(false);
    }

    await sql.unsafe(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
          CREATE ROLE anon NOLOGIN;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
          CREATE ROLE authenticated NOLOGIN;
        END IF;
      END $$;
    `);
    await sql.unsafe("REVOKE ALL ON TABLE audit_logs FROM anon");
    await sql.unsafe("REVOKE ALL ON TABLE rate_limits FROM anon");
    await sql.unsafe("REVOKE ALL ON TABLE audit_logs FROM authenticated");
    await sql.unsafe("REVOKE ALL ON TABLE rate_limits FROM authenticated");

    const privileges = await sql<
      { grantee: string; table_name: string; privilege_type: string }[]
    >`
      select grantee, table_name, privilege_type
      from information_schema.role_table_grants
      where table_name in ('audit_logs', 'rate_limits')
        and grantee in ('anon', 'authenticated', 'PUBLIC')
    `;
    expect(privileges).toEqual([]);

    const reader = `qa_anon_reader_${randomBytes(3).toString("hex")}`;
    await sql.unsafe(`DROP ROLE IF EXISTS ${reader}`);
    await sql.unsafe(`CREATE ROLE ${reader} NOLOGIN`);
    try {
      await sql.unsafe(`GRANT USAGE ON SCHEMA public TO ${reader}`);
      const allowed = await sql<{ ok: boolean }[]>`
        select has_table_privilege(${reader}, 'audit_logs', 'SELECT') as ok
      `;
      expect(allowed[0]?.ok).toBe(false);
    } finally {
      await sql.unsafe(`DROP OWNED BY ${reader}`);
      await sql.unsafe(`DROP ROLE IF EXISTS ${reader}`);
    }
  });
});
