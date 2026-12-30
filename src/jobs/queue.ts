import { and, asc, eq, gte, inArray, lte, lt, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { jobs } from "@/db/schema/jobs";
import { withTransaction } from "@/db/tx";
import { JobValidationError } from "./errors";
import {
  validateDedupeKey,
  validateIdentifier,
  validatePayload,
  validatePositiveInteger,
  validateJobType,
} from "./validation";

export const DEFAULT_MAX_ATTEMPTS = 8;
export const DEFAULT_LOCK_DURATION_MS = 120_000;
export const EXPIRED_LOCK_ERROR =
  "Lock job kedaluwarsa setelah mencapai batas percobaan.";

export type JobStatus = "pending" | "running" | "succeeded" | "dead";

export type JobRow = {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  status: JobStatus;
  runAt: Date;
  attempts: number;
  maxAttempts: number;
  lockedUntil: Date | null;
  lockedBy: string | null;
  lastError: string | null;
  dedupeKey: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type ClaimedJob = JobRow & {
  status: "running";
  lockedUntil: Date;
  lockedBy: string;
};

export type JobExecutor = Pick<
  ReturnType<typeof getDb>,
  "insert" | "select" | "update" | "execute"
>;

export type EnqueueJobInput = {
  type: string;
  payload?: Record<string, unknown>;
  runAt?: Date;
  maxAttempts?: number;
  dedupeKey?: string | null;
};

export type EnqueueJobResult = {
  job: JobRow;
  created: boolean;
};

/**
 * Menambahkan job baru. Jika dedupeKey sudah ada, job lama dikembalikan
 * dan tidak membuat baris baru.
 */
export async function enqueueJob(
  input: EnqueueJobInput,
  executor: JobExecutor = getDb(),
): Promise<EnqueueJobResult> {
  const type = validateJobType(input.type);
  const payload = validatePayload(input.payload ?? {});
  const dedupeKey = validateDedupeKey(input.dedupeKey) ?? null;
  const maxAttempts = validatePositiveInteger(
    input.maxAttempts,
    DEFAULT_MAX_ATTEMPTS,
    100,
  );
  if (input.runAt !== undefined && Number.isNaN(input.runAt.getTime())) {
    throw new JobValidationError("Waktu jalan job tidak valid.");
  }

  const now = new Date();
  const inserted = await executor
    .insert(jobs)
    .values({
      type,
      payload,
      status: "pending",
      runAt: input.runAt ?? now,
      attempts: 0,
      maxAttempts,
      dedupeKey,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing()
    .returning();

  const created = inserted[0];
  if (created) {
    return { job: mapJob(created), created: true };
  }

  if (!dedupeKey) {
    throw new Error("Job gagal dibuat.");
  }
  const existing = await executor
    .select()
    .from(jobs)
    .where(eq(jobs.dedupeKey, dedupeKey))
    .limit(1);
  const row = existing[0];
  if (!row) {
    throw new Error("Job dengan dedupe key tersebut tidak ditemukan.");
  }
  return { job: mapJob(row), created: false };
}

export type ClaimJobsOptions = {
  runnerId: string;
  limit?: number;
  lockDurationMs?: number;
  now?: Date;
};

export type ClaimJobsResult = {
  jobs: ClaimedJob[];
  recovered: number;
};

/**
 * Mengambil job yang siap dijalankan dengan SELECT ... FOR UPDATE SKIP LOCKED.
 * Job running yang lock-nya kedaluwarsa dipulihkan lebih dulu:
 * - attempts < max_attempts -> pending dan langsung bisa diklaim lagi;
 * - attempts >= max_attempts -> dead.
 */
export async function claimJobs(
  options: ClaimJobsOptions,
): Promise<ClaimJobsResult> {
  const runnerId = validateIdentifier(options.runnerId, "runnerId");
  const limit = validatePositiveInteger(options.limit, 10, 500);
  const lockDurationMs = validatePositiveInteger(
    options.lockDurationMs,
    DEFAULT_LOCK_DURATION_MS,
    24 * 60 * 60 * 1000,
  );
  const now = options.now ?? new Date();

  return withTransaction(async (tx) => {
    const expiredDead = await tx
      .update(jobs)
      .set({
        status: "dead",
        lockedUntil: null,
        lockedBy: null,
        lastError: EXPIRED_LOCK_ERROR,
        updatedAt: now,
      })
      .where(
        and(
          eq(jobs.status, "running"),
          lte(jobs.lockedUntil, now),
          gte(jobs.attempts, jobs.maxAttempts),
        ),
      )
      .returning({ id: jobs.id });

    const requeued = await tx
      .update(jobs)
      .set({
        status: "pending",
        lockedUntil: null,
        lockedBy: null,
        runAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(jobs.status, "running"),
          lte(jobs.lockedUntil, now),
          lt(jobs.attempts, jobs.maxAttempts),
        ),
      )
      .returning({ id: jobs.id });

    const candidates = await tx
      .select({ id: jobs.id })
      .from(jobs)
      .where(
        and(
          eq(jobs.status, "pending"),
          lte(jobs.runAt, now),
          lt(jobs.attempts, jobs.maxAttempts),
        ),
      )
      .orderBy(asc(jobs.runAt), asc(jobs.createdAt), asc(jobs.id))
      .limit(limit)
      .for("update", { skipLocked: true });

    if (candidates.length === 0) {
      return { jobs: [], recovered: expiredDead.length + requeued.length };
    }

    const updated = await tx
      .update(jobs)
      .set({
        status: "running",
        lockedUntil: new Date(now.getTime() + lockDurationMs),
        lockedBy: runnerId,
        attempts: sql`${jobs.attempts} + 1`,
        updatedAt: now,
      })
      .where(
        and(
          inArray(
            jobs.id,
            candidates.map((candidate) => candidate.id),
          ),
          eq(jobs.status, "pending"),
        ),
      )
      .returning();

    const byId = new Map(updated.map((row) => [row.id, row]));
    const claimed = candidates
      .map((candidate) => byId.get(candidate.id))
      .filter((row): row is typeof jobs.$inferSelect => row !== undefined)
      .map((row) => mapClaimedJob(row));

    return {
      jobs: claimed,
      recovered: expiredDead.length + requeued.length,
    };
  });
}

/**
 * Menyelesaikan job hanya jika lock masih dipegang runner dan attempt sama.
 * Jika lock sudah diambil runner lain, perubahan diabaikan (stale).
 */
export async function completeJob(
  job: ClaimedJob,
  runnerId: string,
  now: Date = new Date(),
): Promise<boolean> {
  return updateOwnedJob(job, runnerId, {
    status: "succeeded",
    lockedUntil: null,
    lockedBy: null,
    lastError: null,
    updatedAt: now,
  });
}

export async function retryJob(
  job: ClaimedJob,
  runnerId: string,
  runAt: Date,
  lastError: string,
  now: Date = new Date(),
): Promise<boolean> {
  return updateOwnedJob(job, runnerId, {
    status: "pending",
    runAt,
    lockedUntil: null,
    lockedBy: null,
    lastError,
    updatedAt: now,
  });
}

export async function deadLetterJob(
  job: ClaimedJob,
  runnerId: string,
  lastError: string,
  now: Date = new Date(),
): Promise<boolean> {
  return updateOwnedJob(job, runnerId, {
    status: "dead",
    lockedUntil: null,
    lockedBy: null,
    lastError,
    updatedAt: now,
  });
}

async function updateOwnedJob(
  job: ClaimedJob,
  runnerId: string,
  values: Partial<typeof jobs.$inferInsert>,
): Promise<boolean> {
  const updated = await getDb()
    .update(jobs)
    .set(values)
    .where(
      and(
        eq(jobs.id, job.id),
        eq(jobs.status, "running"),
        eq(jobs.lockedBy, runnerId),
        eq(jobs.attempts, job.attempts),
      ),
    )
    .returning({ id: jobs.id });
  return updated.length > 0;
}

function mapJob(row: typeof jobs.$inferSelect): JobRow {
  return {
    ...row,
    payload: (row.payload ?? {}) as Record<string, unknown>,
    status: row.status as JobStatus,
  };
}

function mapClaimedJob(row: typeof jobs.$inferSelect): ClaimedJob {
  const mapped = mapJob(row);
  if (mapped.status !== "running" || !mapped.lockedUntil || !mapped.lockedBy) {
    throw new Error("Job yang diklaim tidak memiliki lock yang valid.");
  }
  return {
    ...mapped,
    status: "running",
    lockedUntil: mapped.lockedUntil,
    lockedBy: mapped.lockedBy,
  };
}
