import { randomBytes } from "node:crypto";
import { sql as dsql } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { closeDb } from "@/db/client";
import { withTransaction } from "@/db/tx";
import { resetEnvCache } from "@/lib/env";
import { auditService } from "@/modules/audit/service";
import { requireDatabaseUrl } from "../helpers/postgres-admin";

const COMMUNITY_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const COMMUNITY_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const ACTOR_A = "11111111-1111-4111-8111-111111111111";
const ACTOR_B = "22222222-2222-4222-8222-222222222222";

const databaseUrl = requireDatabaseUrl();

describe("audit log", () => {
  let sql: ReturnType<typeof postgres>;

  beforeAll(() => {
    process.env.DATABASE_URL = databaseUrl;
    resetEnvCache();
    sql = postgres(databaseUrl, {
      max: 1,
      prepare: false,
      onnotice: () => undefined,
    });
  });

  beforeEach(async () => {
    await clearAuditLogs(sql);
  });

  afterAll(async () => {
    await clearAuditLogs(sql);
    await sql.end({ timeout: 5 });
    await closeDb();
    resetEnvCache();
  });

  it("TC-003-05 mencatat field wajib audit", async () => {
    const row = await auditService.record({
      actorId: ACTOR_A,
      communityId: COMMUNITY_A,
      action: "role.changed",
      resourceType: "community_member",
      resourceId: ACTOR_B,
      metadata: { from: "admin", to: "finance" },
    });

    expect(row.actorId).toBe(ACTOR_A);
    expect(row.communityId).toBe(COMMUNITY_A);
    expect(row.action).toBe("role.changed");
    expect(row.resourceType).toBe("community_member");
    expect(row.resourceId).toBe(ACTOR_B);
    expect(row.metadata).toEqual({ from: "admin", to: "finance" });
    expect(row.createdAt).toBeInstanceOf(Date);

    const stored = await sql<
      { created_at: string; metadata: Record<string, unknown> }[]
    >`
      select created_at::text as created_at, metadata
      from audit_logs
      where id = ${row.id}
    `;
    expect(stored[0]?.metadata).toEqual({ from: "admin", to: "finance" });
    expect(stored[0]?.created_at.length).toBeGreaterThan(0);

    const forced = await sql<{ created_at: Date }[]>`
      insert into audit_logs (
        actor_id, community_id, action, resource_type, resource_id, metadata, created_at
      ) values (
        ${ACTOR_A}, ${COMMUNITY_A}, 'role.changed', 'community_member', ${ACTOR_B},
        '{}'::jsonb, '2000-01-01T00:00:00Z'
      )
      returning created_at
    `;
    expect(forced[0]?.created_at.getUTCFullYear()).toBeGreaterThan(2020);
  });

  it("TC-003-06 menolak UPDATE, DELETE, dan TRUNCATE pada audit_logs", async () => {
    expect(auditService).not.toHaveProperty("update");
    expect(auditService).not.toHaveProperty("delete");
    expect(Object.keys(auditService).sort()).toEqual(
      [
        "listForCommunity",
        "moduleName",
        "record",
        "recordInTransaction",
      ].sort(),
    );

    const row = await auditService.record({
      actorId: ACTOR_A,
      communityId: COMMUNITY_A,
      action: "role.changed",
      resourceType: "community_member",
      resourceId: ACTOR_B,
    });

    await expect(
      sql`update audit_logs set action = 'diubah' where id = ${row.id}`,
    ).rejects.toThrow(/append-only/);
    await expect(
      sql`delete from audit_logs where id = ${row.id}`,
    ).rejects.toThrow(/append-only/);
    await expect(sql`truncate audit_logs`).rejects.toThrow(/append-only/);

    const role = `qa_audit_app_${randomBytes(4).toString("hex")}`;
    const password = randomBytes(12).toString("hex");
    await sql.unsafe(`DROP ROLE IF EXISTS ${role}`);
    await sql.unsafe(
      `CREATE ROLE ${role} LOGIN PASSWORD '${password.replaceAll("'", "''")}'`,
    );
    try {
      await sql.unsafe(`GRANT CONNECT ON DATABASE "${currentDb()}" TO ${role}`);
      await sql.unsafe(`GRANT USAGE ON SCHEMA public TO ${role}`);
      await sql.unsafe(`GRANT SELECT, INSERT ON TABLE audit_logs TO ${role}`);
      const appUrl = new URL(databaseUrl);
      appUrl.username = role;
      appUrl.password = password;
      const appSql = postgres(appUrl.toString(), {
        max: 1,
        prepare: false,
        onnotice: () => undefined,
      });
      try {
        await expect(
          appSql`update audit_logs set action = 'diubah' where id = ${row.id}`,
        ).rejects.toThrow();
        await expect(
          appSql`delete from audit_logs where id = ${row.id}`,
        ).rejects.toThrow();
        await expect(appSql`truncate audit_logs`).rejects.toThrow();
      } finally {
        await appSql.end({ timeout: 5 });
      }
    } finally {
      await sql.unsafe(`DROP OWNED BY ${role}`);
      await sql.unsafe(`DROP ROLE IF EXISTS ${role}`);
    }
  });

  it("TC-003-07 menolak metadata sensitif dan catatan tidak lengkap", async () => {
    const token = randomBytes(16).toString("hex");
    await expect(
      auditService.record({
        actorId: ACTOR_A,
        communityId: COMMUNITY_A,
        action: "role.changed",
        resourceType: "community_member",
        resourceId: ACTOR_B,
        metadata: { token },
      }),
    ).rejects.toThrow(/tidak boleh memuat/);

    await expect(
      auditService.record({
        actorId: ACTOR_A,
        communityId: COMMUNITY_A,
        action: "ticket.resent",
        resourceType: "ticket",
        resourceId: ACTOR_B,
        metadata: { body: "isi pesan rahasia" },
      }),
    ).rejects.toThrow(/tidak boleh memuat/);

    await expect(
      auditService.record({
        actorId: ACTOR_A,
        communityId: COMMUNITY_A,
        action: "role.changed",
        resourceType: "community_member",
        resourceId: ACTOR_B,
        metadata: {
          from: {
            url: `https://app.example.test/auth/verify?token=${token}`,
          },
          to: "finance",
        },
      }),
    ).rejects.toThrow(/tidak boleh memuat/);

    await expect(
      auditService.record({
        actorId: ACTOR_A,
        communityId: COMMUNITY_A,
        action: "role.changed",
        resourceType: "community_member",
        resourceId: ACTOR_B,
        metadata: ["bukan-objek"] as unknown as Record<string, unknown>,
      }),
    ).rejects.toThrow(/objek biasa/);

    await expect(
      auditService.record({
        actorId: ACTOR_A,
        communityId: COMMUNITY_A,
        action: "role.changed",
        resourceType: "community_member",
        resourceId: ACTOR_B,
        metadata: { from: "/events/abc", to: "finance" },
      }),
    ).rejects.toThrow(/tidak boleh memuat/);

    await expect(
      auditService.record({
        actorId: ACTOR_A,
        communityId: COMMUNITY_A,
        action: "role.changed",
        resourceType: "community_member",
        resourceId: ACTOR_B,
        metadata: { from: `/${"a".repeat(4100)}`, to: "finance" },
      }),
    ).rejects.toThrow(/terlalu besar|tidak boleh memuat/);

    await expect(
      auditService.record({
        actorId: ACTOR_A,
        communityId: COMMUNITY_A,
        action: "role.changed",
        resourceType: "community_member",
        resourceId: ACTOR_B,
        metadata: { from: "/reset/abc?token=rahasia", to: "finance" },
      }),
    ).rejects.toThrow(/tidak boleh memuat/);

    await expect(
      auditService.record({
        actorId: ACTOR_A,
        communityId: COMMUNITY_A,
        action: "role.changed",
        resourceType: "community_member",
        resourceId: ACTOR_B,
        metadata: { from: { role: "admin" }, to: "finance" },
      }),
    ).rejects.toThrow(/tidak boleh memuat/);

    await expect(
      auditService.record({
        actorId: ACTOR_A,
        communityId: COMMUNITY_A,
        action: "role.changed",
        resourceType: "community_member",
        resourceId: ACTOR_B,
        metadata: { from: "superadmin", to: "finance" },
      }),
    ).rejects.toThrow(/tidak boleh memuat/);

    await expect(
      auditService.record({
        actorId: ACTOR_A,
        communityId: COMMUNITY_A,
        action: "role.changed",
        resourceType: "community_member",
        resourceId: ACTOR_B,
        metadata: { from: "pwd=rahasia", to: "finance" },
      }),
    ).rejects.toThrow(/tidak boleh memuat/);

    await expect(
      auditService.record({
        actorId: ACTOR_A,
        communityId: COMMUNITY_A,
        action: "role.changed",
        resourceType: "community_member",
        resourceId: ACTOR_B,
        metadata: { from: "admin", to: "budi@example.com." },
      }),
    ).rejects.toThrow(/tidak boleh memuat/);

    await expect(
      auditService.record({
        actorId: ACTOR_A,
        communityId: COMMUNITY_A,
        action: "role.changed",
        resourceType: "community_member",
        resourceId: ACTOR_B,
        metadata: { from: "/reset/token-rahasia\nadmin", to: "finance" },
      }),
    ).rejects.toThrow(/tidak boleh memuat/);

    await expect(
      auditService.record({
        actorId: ACTOR_A,
        communityId: COMMUNITY_A,
        action: "ticket.resent",
        resourceType: "ticket",
        resourceId: ACTOR_B,
        metadata: { channel: "email" },
      }),
    ).resolves.toMatchObject({ metadata: { channel: "email" } });

    const circular: Record<string, unknown> = { from: "admin" };
    circular.self = circular;
    await expect(
      auditService.record({
        actorId: ACTOR_A,
        communityId: COMMUNITY_A,
        action: "role.changed",
        resourceType: "community_member",
        resourceId: ACTOR_B,
        metadata: circular,
      }),
    ).rejects.toThrow(/circular|tidak boleh/);

    await expect(
      auditService.record({
        actorId: ACTOR_A,
        communityId: COMMUNITY_A,
        action: "role.changed",
        resourceType: "community_member",
        resourceId: ACTOR_B,
        metadata: { from: "admin", to: BigInt(1) } as never,
      }),
    ).rejects.toThrow(/bigint/);

    let deep: Record<string, unknown> = { from: "admin" };
    for (let i = 0; i < 20_000; i += 1) {
      deep = { child: deep };
    }
    await expect(
      auditService.record({
        actorId: ACTOR_A,
        communityId: COMMUNITY_A,
        action: "role.changed",
        resourceType: "community_member",
        resourceId: ACTOR_B,
        metadata: deep,
      }),
    ).rejects.toThrow(/terlalu dalam|terlalu besar|tidak boleh/);

    await expect(
      auditService.record({
        actorId: ACTOR_A,
        communityId: COMMUNITY_A,
        action: "role.changed",
        resourceType: "community_member",
        resourceId: ACTOR_B,
        created_at: new Date().toISOString(),
      } as never),
    ).rejects.toThrow(/created_at/);

    await expect(
      auditService.record({
        actorId: ACTOR_A,
        communityId: COMMUNITY_A,
        action: "",
        resourceType: "ticket",
        resourceId: ACTOR_B,
      }),
    ).rejects.toThrow(/tidak lengkap/);
  });

  it("TC-003-08 menyimpan atau membatalkan audit bersama transaksi bisnis", async () => {
    await sql`
      create table if not exists qa_audit_tx_probe (
        id uuid primary key default gen_random_uuid(),
        label text not null
      )
    `;
    await sql`delete from qa_audit_tx_probe`;

    await auditService.recordInTransaction(
      {
        actorId: ACTOR_A,
        communityId: COMMUNITY_A,
        action: "role.changed",
        resourceType: "community_member",
        resourceId: ACTOR_B,
      },
      async (tx) => {
        await tx.execute(
          dsql`insert into qa_audit_tx_probe (label) values ('ok')`,
        );
      },
    );

    const committed = await sql<{ count: string }[]>`
      select count(*)::text as count from qa_audit_tx_probe
    `;
    expect(committed[0]?.count).toBe("1");
    expect(await auditService.listForCommunity(COMMUNITY_A)).toHaveLength(1);

    await clearAuditLogs(sql);
    await sql`delete from qa_audit_tx_probe`;

    await expect(
      withTransaction(async (tx) => {
        await tx.execute(
          dsql`insert into qa_audit_tx_probe (label) values ('batal')`,
        );
        await auditService.record(
          {
            actorId: ACTOR_A,
            communityId: COMMUNITY_A,
            action: "role.changed",
            resourceType: "community_member",
            resourceId: ACTOR_B,
          },
          tx,
        );
        throw new Error("gagal setelah audit");
      }),
    ).rejects.toThrow(/gagal setelah audit/);

    const rolled = await sql<{ count: string }[]>`
      select count(*)::text as count from qa_audit_tx_probe
    `;
    expect(rolled[0]?.count).toBe("0");
    expect(await auditService.listForCommunity(COMMUNITY_A)).toHaveLength(0);

    await expect(
      auditService.recordInTransaction(
        {
          actorId: ACTOR_A,
          communityId: COMMUNITY_A,
          action: "role.changed",
          resourceType: "community_member",
          resourceId: ACTOR_B,
          metadata: { token: randomBytes(16).toString("hex") },
        },
        async (tx) => {
          await tx.execute(
            dsql`insert into qa_audit_tx_probe (label) values ('gagal-audit')`,
          );
        },
      ),
    ).rejects.toThrow(/tidak boleh memuat/);

    const afterFailedAudit = await sql<{ count: string }[]>`
      select count(*)::text as count from qa_audit_tx_probe
    `;
    expect(afterFailedAudit[0]?.count).toBe("0");
    await sql`drop table qa_audit_tx_probe`;
  });

  it("TC-003-09 tidak mengembalikan audit komunitas lain", async () => {
    await auditService.record({
      actorId: ACTOR_A,
      communityId: COMMUNITY_A,
      action: "role.changed",
      resourceType: "community_member",
      resourceId: ACTOR_A,
    });
    await auditService.record({
      actorId: ACTOR_B,
      communityId: COMMUNITY_B,
      action: "role.changed",
      resourceType: "community_member",
      resourceId: ACTOR_B,
    });

    const forA = await auditService.listForCommunity(COMMUNITY_A);
    expect(forA).toHaveLength(1);
    expect(forA[0]?.communityId).toBe(COMMUNITY_A);
    expect(forA.some((row) => row.communityId === COMMUNITY_B)).toBe(false);
  });
});

async function clearAuditLogs(sql: ReturnType<typeof postgres>): Promise<void> {
  await sql`alter table audit_logs disable trigger audit_logs_no_delete`;
  try {
    await sql`delete from audit_logs`;
  } finally {
    await sql`alter table audit_logs enable trigger audit_logs_no_delete`;
  }
}

function currentDb(): string {
  return new URL(databaseUrl).pathname.replace(/^\//, "");
}
