import { getDb } from "@/db/client";

type Database = ReturnType<typeof getDb>;
type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

/**
 * Jalankan beberapa query dalam satu transaksi PostgreSQL.
 * Dipakai modul bisnis pada story berikutnya.
 */
export async function withTransaction<T>(
  callback: (tx: Transaction) => Promise<T>,
): Promise<T> {
  return getDb().transaction(callback);
}
