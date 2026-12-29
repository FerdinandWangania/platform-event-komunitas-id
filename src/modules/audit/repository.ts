import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { auditLogs } from "@/modules/audit/schema";

/**
 * Akses tabel milik modul audit.
 * Jangan diimpor dari modul lain.
 */

export type AuditExecutor = Pick<
  ReturnType<typeof getDb>,
  "insert" | "select" | "execute"
>;

export type AuditInsert = {
  actorId: string | null;
  communityId: string | null;
  action: string;
  resourceType: string;
  resourceId: string;
  metadata: Record<string, unknown>;
};

export type AuditRow = {
  id: string;
  actorId: string | null;
  communityId: string | null;
  action: string;
  resourceType: string;
  resourceId: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
};

export const auditRepository = {
  async insert(
    row: AuditInsert,
    executor: AuditExecutor = getDb(),
  ): Promise<AuditRow> {
    const inserted = await executor
      .insert(auditLogs)
      .values({
        actorId: row.actorId,
        communityId: row.communityId,
        action: row.action,
        resourceType: row.resourceType,
        resourceId: row.resourceId,
        metadata: row.metadata,
      })
      .returning();

    const created = inserted[0];
    if (!created) {
      throw new Error("Gagal menulis catatan audit.");
    }
    return mapRow(created);
  },

  async listByCommunity(
    communityId: string,
    executor: AuditExecutor = getDb(),
  ): Promise<AuditRow[]> {
    const rows = await executor
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.communityId, communityId))
      .orderBy(desc(auditLogs.createdAt));
    return rows.map(mapRow);
  },
};

function mapRow(row: typeof auditLogs.$inferSelect): AuditRow {
  return {
    id: row.id,
    actorId: row.actorId,
    communityId: row.communityId,
    action: row.action,
    resourceType: row.resourceType,
    resourceId: row.resourceId,
    metadata: (row.metadata ?? {}) as Record<string, unknown>,
    createdAt: row.createdAt,
  };
}
