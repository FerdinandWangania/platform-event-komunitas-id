import { randomUUID } from "node:crypto";
import { createLogger, type Logger } from "@/lib/logger";
import {
  computeBackoffMs,
  DEFAULT_BACKOFF_BASE_MS,
  DEFAULT_BACKOFF_MAX_MS,
} from "./backoff";
import { JobPermanentError, sanitizeJobError } from "./errors";
import {
  claimJobs,
  completeJob,
  deadLetterJob,
  DEFAULT_LOCK_DURATION_MS,
  retryJob,
  type ClaimedJob,
} from "./queue";
import { validateIdentifier, validatePositiveInteger } from "./validation";

export type JobHandler = (job: ClaimedJob) => Promise<void> | void;
export type JobHandlers = Record<string, JobHandler | undefined>;

export type RunJobsOptions = {
  handlers: JobHandlers;
  runnerId?: string;
  maxJobs?: number;
  batchSize?: number;
  lockDurationMs?: number;
  baseBackoffMs?: number;
  maxBackoffMs?: number;
  now?: () => Date;
  random?: () => number;
  logger?: Logger;
};

export type JobRunSummary = {
  processed: number;
  succeeded: number;
  retried: number;
  dead: number;
  recovered: number;
  stale: number;
};

export const DEFAULT_MAX_JOBS_PER_RUN = 100;
export const DEFAULT_BATCH_SIZE = 20;

/**
 * Menjalankan job yang tersedia. Handler menerima job yang sudah diklaim
 * dan harus idempotent karena eksekusi bersifat at-least-once.
 *
 * Error selain JobPermanentError dianggap sementara dan di-retry dengan
 * backoff. Job yang mencapai maxAttempts atau melempar JobPermanentError
 * langsung menjadi `dead`.
 */
export async function runJobs(options: RunJobsOptions): Promise<JobRunSummary> {
  const logger = options.logger ?? createLogger();
  const now = options.now ?? (() => new Date());
  const random = options.random ?? Math.random;
  const runnerId = validateIdentifier(
    options.runnerId ?? `runner-${randomUUID()}`,
    "runnerId",
  );
  const maxJobs = validatePositiveInteger(
    options.maxJobs,
    DEFAULT_MAX_JOBS_PER_RUN,
    10_000,
  );
  const batchSize = validatePositiveInteger(
    options.batchSize,
    DEFAULT_BATCH_SIZE,
    500,
  );
  const lockDurationMs = validatePositiveInteger(
    options.lockDurationMs,
    DEFAULT_LOCK_DURATION_MS,
    24 * 60 * 60 * 1000,
  );
  const baseBackoffMs = options.baseBackoffMs ?? DEFAULT_BACKOFF_BASE_MS;
  const maxBackoffMs = options.maxBackoffMs ?? DEFAULT_BACKOFF_MAX_MS;
  if (
    !Number.isFinite(baseBackoffMs) ||
    baseBackoffMs <= 0 ||
    !Number.isFinite(maxBackoffMs) ||
    maxBackoffMs < baseBackoffMs
  ) {
    throw new RangeError("Konfigurasi backoff job tidak valid.");
  }

  const summary: JobRunSummary = {
    processed: 0,
    succeeded: 0,
    retried: 0,
    dead: 0,
    recovered: 0,
    stale: 0,
  };

  while (summary.processed < maxJobs) {
    const remaining = maxJobs - summary.processed;
    const claim = await claimJobs({
      runnerId,
      limit: Math.min(batchSize, remaining),
      lockDurationMs,
      now: now(),
    });
    summary.recovered += claim.recovered;
    if (claim.jobs.length === 0) {
      break;
    }

    for (const job of claim.jobs) {
      if (summary.processed >= maxJobs) {
        break;
      }
      summary.processed += 1;
      const handler = options.handlers[job.type];

      try {
        if (!handler) {
          throw new JobPermanentError("Handler job tidak ditemukan.");
        }
        await handler(job);
        const applied = await completeJob(job, runnerId, now());
        if (applied) {
          summary.succeeded += 1;
        } else {
          summary.stale += 1;
          logger.warn("job_completion_stale", {
            jobId: job.id,
            jobType: job.type,
          });
        }
      } catch (error) {
        const failureNow = now();
        const message = sanitizeJobError(error);
        const permanent = error instanceof JobPermanentError;

        if (permanent || job.attempts >= job.maxAttempts) {
          const applied = await deadLetterJob(
            job,
            runnerId,
            message,
            failureNow,
          );
          if (applied) {
            summary.dead += 1;
            logger.error("job_dead", {
              jobId: job.id,
              jobType: job.type,
              attempts: job.attempts,
              maxAttempts: job.maxAttempts,
            });
          } else {
            summary.stale += 1;
          }
        } else {
          const delayMs = computeBackoffMs(job.attempts, {
            baseMs: baseBackoffMs,
            maxMs: maxBackoffMs,
            random,
          });
          const runAt = new Date(failureNow.getTime() + delayMs);
          const applied = await retryJob(
            job,
            runnerId,
            runAt,
            message,
            failureNow,
          );
          if (applied) {
            summary.retried += 1;
            logger.warn("job_retry_scheduled", {
              jobId: job.id,
              jobType: job.type,
              attempts: job.attempts,
              maxAttempts: job.maxAttempts,
            });
          } else {
            summary.stale += 1;
          }
        }
      }
    }
  }

  return summary;
}
