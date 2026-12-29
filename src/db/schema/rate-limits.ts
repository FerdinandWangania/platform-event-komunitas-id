import { sql } from "drizzle-orm";
import {
  check,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
import { uuidPrimaryKey } from "@/db/conventions";

/**
 * Tabel infrastruktur rate limit. Bukan milik modul bisnis.
 * Kunci disimpan sebagai hash agar email tidak tertulis di database.
 */
export const rateLimits = pgTable(
  "rate_limits",
  {
    id: uuidPrimaryKey(),
    keyHash: text("key_hash").notNull(),
    windowStartedAt: timestamp("window_started_at", {
      withTimezone: true,
      mode: "date",
    }).notNull(),
    hitCount: integer("hit_count").notNull(),
    expiresAt: timestamp("expires_at", {
      withTimezone: true,
      mode: "date",
    }).notNull(),
  },
  (table) => [
    unique("rate_limits_key_window_uidx").on(
      table.keyHash,
      table.windowStartedAt,
    ),
    check("rate_limits_hit_count_positive", sql`${table.hitCount} >= 1`),
  ],
);
