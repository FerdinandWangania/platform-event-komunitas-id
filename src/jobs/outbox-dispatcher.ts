import { and, asc, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db/client";
import { outboxEvents } from "@/db/schema/jobs";
import { withTransaction } from "@/db/tx";
import { createLogger, type Logger } from "@/lib/logger";
import { JobPermanentError, sanitizeJobError } from "./errors";
import {
  validateDedupeKey,
  validateJobType,
  validatePayload,
  validatePositiveInteger,
} from "./validation";

export type OutboxEventRow = {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  dedupeKey: string | null;
  processedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type OutboxExecutor = Pick<
  ReturnType<typeof getDb>,
  "insert" | "select" | "update" | "execute"
>;

export type OutboxEventHandler = (
  event: OutboxEventRow,
  tx: OutboxExecutor,
) => Promise<void> | void;

export type AppendOutboxEventInput = {
  type: string;
  payload?: Record<string, unknown>;
  dedupeKey?: string | null;
};

export type AppendOutboxEventResult = {
  event: OutboxEventRow;
  created: boolean;
};

export type DispatchOutboxOptions = {
  handlers: Record<string, OutboxEventHandler | undefined>;
  maxEvents?: number;
  logger?: Logger;
  now?: () => Date;
};

export type DispatchOutboxResult = {
  processed: number;
};

export const DEFAULT_OUTBOX_BATCH_SIZE = 50;

/**
 * Menulis domain event ke outbox. Panggil dengan `tx` dari withTransaction
 * agar insert outbox atomik dengan perubahan bisnis pemanggil.
 */
export async function appendOutboxEvent(
  input: AppendOutboxEventInput,
  executor: OutboxExecutor = getDb(),
): Promise<AppendOutboxEventResult> {
  const type = validateJobType(input.type);
  const payload = validatePayload(input.payload ?? {});
  const dedupeKey = validateDedupeKey(input.dedupeKey) ?? null;
  const now = new Date();

  const inserted = await executor
    .insert(outboxEvents)
    .values({
      type,
      payload,
      dedupeKey,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing()
    .returning();

  const created = inserted[0];
  if (created) {
    return { event: mapOutboxEvent(created), created: true };
  }

  if (!dedupeKey) {
    throw new Error("Outbox event gagal dibuat.");
  }
  const existing = await executor
    .select()
    .from(outboxEvents)
    .where(eq(outboxEvents.dedupeKey, dedupeKey))
    .limit(1);
  const row = existing[0];
  if (!row) {
    throw new Error("Outbox event dengan dedupe key tersebut tidak ditemukan.");
  }
  return { event: mapOutboxEvent(row), created: false };
}

/**
 * Memproses outbox yang belum diproses. Baris dikunci dengan
 * FOR UPDATE SKIP LOCKED selama transaksi; handler menerima transaksi yang
 * sama sehingga efek database-nya atomik dengan penandaan processed_at.
 * Handler tidak boleh melakukan panggilan jaringan di dalam transaksi ini.
 */
export async function dispatchOutbox(
  options: DispatchOutboxOptions,
): Promise<DispatchOutboxResult> {
  const logger = options.logger ?? createLogger();
  const now = options.now ?? (() => new Date());
  const maxEvents = validatePositiveInteger(
    options.maxEvents,
    DEFAULT_OUTBOX_BATCH_SIZE,
    500,
  );

  return withTransaction(async (tx) => {
    const rows = await tx
      .select()
      .from(outboxEvents)
      .where(isNull(outboxEvents.processedAt))
      .orderBy(asc(outboxEvents.createdAt), asc(outboxEvents.id))
      .limit(maxEvents)
      .for("update", { skipLocked: true });

    for (const row of rows) {
      const event = mapOutboxEvent(row);
      const handler = options.handlers[event.type];
      if (!handler) {
        logger.error("outbox_dispatch_failed", {
          eventId: event.id,
          eventType: event.type,
        });
        throw new JobPermanentError("Handler outbox tidak ditemukan.");
      }

      try {
        await handler(event, tx);
      } catch (error) {
        logger.error("outbox_dispatch_failed", {
          eventId: event.id,
          eventType: event.type,
          error: sanitizeJobError(error),
        });
        throw error;
      }

      const updatedAt = now();
      const marked = await tx
        .update(outboxEvents)
        .set({ processedAt: updatedAt, updatedAt })
        .where(
          and(eq(outboxEvents.id, event.id), isNull(outboxEvents.processedAt)),
        )
        .returning({ id: outboxEvents.id });
      if (marked.length === 0) {
        throw new Error("Outbox event gagal ditandai diproses.");
      }
    }

    return { processed: rows.length };
  });
}

function mapOutboxEvent(row: typeof outboxEvents.$inferSelect): OutboxEventRow {
  return {
    ...row,
    payload: (row.payload ?? {}) as Record<string, unknown>,
  };
}
