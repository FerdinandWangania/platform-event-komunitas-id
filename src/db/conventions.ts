import { timestamp, uuid } from "drizzle-orm/pg-core";

/**
 * Helper kolom mengikuti ARD bagian 9.1.
 * Tabel domain memakai helper ini saat story masing-masing menambah migration.
 */
export function uuidPrimaryKey() {
  return uuid("id").primaryKey().defaultRandom();
}

export function timestamptzNotNull(columnName: string) {
  return timestamp(columnName, { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow();
}

export function timestamptz(columnName: string) {
  return timestamp(columnName, { withTimezone: true, mode: "date" });
}
