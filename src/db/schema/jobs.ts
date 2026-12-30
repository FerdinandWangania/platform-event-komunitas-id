import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import {
  timestamptz,
  timestamptzNotNull,
  uuidPrimaryKey,
} from "@/db/conventions";

/**
 * Antrean job durable dan transactional outbox (ARD bagian 8).
 * Infrastruktur lintas modul; payload hanya boleh memuat referensi ID,
 * bukan data pribadi, token, atau kredensial.
 */
export const jobs = pgTable(
  "jobs",
  {
    id: uuidPrimaryKey(),
    type: text("type").notNull(),
    payload: jsonb("payload")
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    status: text("status").notNull().default("pending"),
    runAt: timestamptzNotNull("run_at"),
    attempts: integer("attempts").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(8),
    lockedUntil: timestamptz("locked_until"),
    lockedBy: text("locked_by"),
    lastError: text("last_error"),
    dedupeKey: text("dedupe_key"),
    createdAt: timestamptzNotNull("created_at"),
    updatedAt: timestamptzNotNull("updated_at"),
  },
  (table) => [
    uniqueIndex("jobs_dedupe_key_uidx")
      .on(table.dedupeKey)
      .where(sql`${table.dedupeKey} is not null`),
    index("jobs_claim_idx")
      .on(table.runAt, table.createdAt)
      .where(sql`${table.status} = 'pending'`),
    index("jobs_running_lock_idx")
      .on(table.lockedUntil)
      .where(sql`${table.status} = 'running'`),
    check(
      "jobs_type_length",
      sql`char_length(${table.type}) between 1 and 100`,
    ),
    check(
      "jobs_payload_object",
      sql`jsonb_typeof(${table.payload}) = 'object'`,
    ),
    check(
      "jobs_status_valid",
      sql`${table.status} in ('pending', 'running', 'succeeded', 'dead')`,
    ),
    check(
      "jobs_max_attempts_range",
      sql`${table.maxAttempts} between 1 and 100`,
    ),
    check(
      "jobs_attempts_range",
      sql`${table.attempts} >= 0 and ${table.attempts} <= ${table.maxAttempts}`,
    ),
    check(
      "jobs_lock_consistent",
      sql`(${table.status} = 'running' and ${table.lockedUntil} is not null and ${table.lockedBy} is not null) or (${table.status} <> 'running' and ${table.lockedUntil} is null and ${table.lockedBy} is null)`,
    ),
    check(
      "jobs_last_error_length",
      sql`${table.lastError} is null or char_length(${table.lastError}) <= 1000`,
    ),
  ],
);

export const outboxEvents = pgTable(
  "outbox_events",
  {
    id: uuidPrimaryKey(),
    type: text("type").notNull(),
    payload: jsonb("payload")
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    dedupeKey: text("dedupe_key"),
    processedAt: timestamptz("processed_at"),
    createdAt: timestamptzNotNull("created_at"),
    updatedAt: timestamptzNotNull("updated_at"),
  },
  (table) => [
    uniqueIndex("outbox_events_dedupe_key_uidx")
      .on(table.dedupeKey)
      .where(sql`${table.dedupeKey} is not null`),
    index("outbox_events_pending_idx")
      .on(table.createdAt, table.id)
      .where(sql`${table.processedAt} is null`),
    check(
      "outbox_events_type_length",
      sql`char_length(${table.type}) between 1 and 100`,
    ),
    check(
      "outbox_events_payload_object",
      sql`jsonb_typeof(${table.payload}) = 'object'`,
    ),
  ],
);
