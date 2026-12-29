import { sql } from "drizzle-orm";
import { check, index, jsonb, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { timestamptzNotNull, uuidPrimaryKey } from "@/db/conventions";

/**
 * Tabel milik modul audit. Kolom mengikuti ARD 7.11:
 * aktor, komunitas, aksi, tipe dan ID resource, metadata non-rahasia, waktu.
 *
 * actor_id dan community_id boleh kosong untuk aksi sistem, karena tabel
 * users/communities belum ada. Tidak ada foreign key sampai story itu.
 */
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuidPrimaryKey(),
    actorId: uuid("actor_id"),
    communityId: uuid("community_id"),
    action: text("action").notNull(),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id").notNull(),
    metadata: jsonb("metadata")
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    createdAt: timestamptzNotNull("created_at"),
  },
  (table) => [
    index("audit_logs_community_created_idx").on(
      table.communityId,
      table.createdAt,
    ),
    check("audit_logs_action_present", sql`char_length(${table.action}) > 0`),
    check(
      "audit_logs_resource_type_present",
      sql`char_length(${table.resourceType}) > 0`,
    ),
    check(
      "audit_logs_resource_id_present",
      sql`char_length(${table.resourceId}) > 0`,
    ),
  ],
);
