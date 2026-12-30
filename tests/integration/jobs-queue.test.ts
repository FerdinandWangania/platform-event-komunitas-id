import { randomUUID } from "node:crypto";
import { eq, sql as dsql } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { closeDb, getDb, getSql } from "@/db/client";
import { jobs, outboxEvents } from "@/db/schema/jobs";
import { withTransaction } from "@/db/tx";
import { JobPermanentError } from "@/jobs/errors";
import { appendOutboxEvent, dispatchOutbox } from "@/jobs/outbox-dispatcher";
import {
  claimJobs,
  enqueueJob,
  EXPIRED_LOCK_ERROR,
  type ClaimedJob,
} from "@/jobs/queue";
import { runJobs } from "@/jobs/runner";
import { createLogger } from "@/lib/logger";

const sqlClient = getSql();
const quietLogger = createLogger({
  level: "error",
  stream: { write() {} },
});

beforeEach(async () => {
  await sqlClient`truncate table jobs, outbox_events`;
});

afterAll(async () => {
  await sqlClient`drop table if exists qa_job_effects`;
  await sqlClient`drop table if exists qa_outbox_business_probe`;
  await sqlClient`drop table if exists qa_outbox_effect_probe`;
  await closeDb();
});

describe("antrean job PostgreSQL", () => {
  it("TC-005-01 dua runner bersamaan tidak mengambil job yang sama", async () => {
    const total = 8;
    for (let index = 0; index < total; index += 1) {
      await enqueueJob({
        type: "qa.concurrent",
        payload: { index },
      });
    }

    const executed: Array<{ runner: string; id: string }> = [];
    const handlerFor =
      (runner: string) =>
      async (job: ClaimedJob): Promise<void> => {
        await delay(15);
        executed.push({ runner, id: job.id });
      };

    const [runnerA, runnerB] = await Promise.all([
      runJobs({
        runnerId: "runner-a",
        batchSize: 1,
        handlers: { "qa.concurrent": handlerFor("a") },
        logger: quietLogger,
      }),
      runJobs({
        runnerId: "runner-b",
        batchSize: 1,
        handlers: { "qa.concurrent": handlerFor("b") },
        logger: quietLogger,
      }),
    ]);

    expect(executed).toHaveLength(total);
    expect(new Set(executed.map((item) => item.id)).size).toBe(total);
    expect(executed.some((item) => item.runner === "a")).toBe(true);
    expect(executed.some((item) => item.runner === "b")).toBe(true);
    expect(runnerA.processed + runnerB.processed).toBe(total);
    expect(runnerA.succeeded + runnerB.succeeded).toBe(total);
    const rows = await getDb().select({ status: jobs.status }).from(jobs);
    expect(rows.every((row) => row.status === "succeeded")).toBe(true);

    await sqlClient`truncate table jobs, outbox_events`;
    const { job } = await enqueueJob({ type: "qa.single" });
    const [claimA, claimB] = await Promise.all([
      claimJobs({ runnerId: "claim-a", limit: 1 }),
      claimJobs({ runnerId: "claim-b", limit: 1 }),
    ]);
    const claimed = [...claimA.jobs, ...claimB.jobs];
    expect(claimed).toHaveLength(1);
    expect(claimed[0]?.id).toBe(job.id);
  });

  it("TC-005-02 perubahan bisnis dan outbox batal bersama saat rollback", async () => {
    await sqlClient`drop table if exists qa_outbox_business_probe`;
    await sqlClient`drop table if exists qa_outbox_effect_probe`;
    await sqlClient`create table qa_outbox_business_probe (id uuid primary key)`;
    await sqlClient`create table qa_outbox_effect_probe (id uuid primary key)`;

    const rollbackId = randomUUID();
    await expect(
      withTransaction(async (tx) => {
        await tx.execute(
          dsql`insert into qa_outbox_business_probe (id) values (${rollbackId})`,
        );
        await appendOutboxEvent(
          {
            type: "qa.outbox",
            payload: { probeId: rollbackId },
            dedupeKey: `probe:${rollbackId}`,
          },
          tx,
        );
        throw new Error("batalkan transaksi");
      }),
    ).rejects.toThrow("batalkan transaksi");

    expect(await countProbe("qa_outbox_business_probe", rollbackId)).toBe(0);
    expect(await countOutbox()).toBe(0);

    const commitId = randomUUID();
    await withTransaction(async (tx) => {
      await tx.execute(
        dsql`insert into qa_outbox_business_probe (id) values (${commitId})`,
      );
      const result = await appendOutboxEvent(
        {
          type: "qa.outbox",
          payload: { probeId: commitId },
          dedupeKey: `probe:${commitId}`,
        },
        tx,
      );
      expect(result.created).toBe(true);
    });

    expect(await countProbe("qa_outbox_business_probe", commitId)).toBe(1);
    expect(await countOutbox()).toBe(1);

    const duplicate = await appendOutboxEvent({
      type: "qa.outbox",
      payload: { probeId: "payload-beda" },
      dedupeKey: `probe:${commitId}`,
    });
    expect(duplicate.created).toBe(false);
    expect(duplicate.event.payload.probeId).toBe(commitId);
    expect(await countOutbox()).toBe(1);

    const dispatched = await dispatchOutbox({
      logger: quietLogger,
      handlers: {
        "qa.outbox": async (event, tx) => {
          await tx.execute(
            dsql`insert into qa_outbox_effect_probe (id) values (${String(event.payload.probeId)})`,
          );
        },
      },
    });
    expect(dispatched.processed).toBe(1);
    expect(await countProbe("qa_outbox_effect_probe", commitId)).toBe(1);
    const processed = await getDb().select().from(outboxEvents);
    expect(processed[0]?.processedAt).toBeInstanceOf(Date);

    await sqlClient`truncate table outbox_events`;
    const failId = randomUUID();
    await appendOutboxEvent({
      type: "qa.outbox.fail",
      payload: { probeId: failId },
    });
    await expect(
      dispatchOutbox({
        logger: quietLogger,
        handlers: {
          "qa.outbox.fail": async (_event, tx) => {
            await tx.execute(
              dsql`insert into qa_outbox_effect_probe (id) values (${failId})`,
            );
            throw new Error("gagal memproses outbox");
          },
        },
      }),
    ).rejects.toThrow("gagal memproses outbox");
    const failed = await getDb().select().from(outboxEvents);
    expect(failed[0]?.processedAt).toBeNull();
    expect(await countProbe("qa_outbox_effect_probe", failId)).toBe(0);
  });

  it("TC-005-03 retry memakai backoff lalu dead setelah batas atau error permanen", async () => {
    const flaky = await enqueueJob({
      type: "qa.flaky",
      maxAttempts: 2,
    });
    const flakyHandler = () => {
      throw new Error("gangguan sementara budi@example.test token=RAHASIA123");
    };

    const first = await runJobs({
      handlers: { "qa.flaky": flakyHandler },
      runnerId: "runner-retry",
      baseBackoffMs: 1000,
      maxBackoffMs: 60_000,
      random: () => 0,
      logger: quietLogger,
    });
    expect(first).toMatchObject({
      processed: 1,
      succeeded: 0,
      retried: 1,
      dead: 0,
    });

    let row = await getJob(flaky.job.id);
    expect(row?.status).toBe("pending");
    expect(row?.attempts).toBe(1);
    expect(row?.lockedUntil).toBeNull();
    expect(row?.lockedBy).toBeNull();
    expect(row?.runAt.getTime()).toBeGreaterThan(Date.now() + 1500);
    expect(row?.lastError).toContain("gangguan sementara");
    expect(row?.lastError).not.toContain("budi@example.test");
    expect(row?.lastError).not.toContain("RAHASIA123");

    const immediate = await runJobs({
      handlers: { "qa.flaky": flakyHandler },
      runnerId: "runner-retry",
      logger: quietLogger,
    });
    expect(immediate.processed).toBe(0);

    await sqlClient`update jobs set run_at = now() - interval '1 second' where id = ${flaky.job.id}`;
    const second = await runJobs({
      handlers: { "qa.flaky": flakyHandler },
      runnerId: "runner-retry",
      baseBackoffMs: 1000,
      maxBackoffMs: 60_000,
      random: () => 0,
      logger: quietLogger,
    });
    expect(second).toMatchObject({
      processed: 1,
      succeeded: 0,
      retried: 0,
      dead: 1,
    });
    row = await getJob(flaky.job.id);
    expect(row?.status).toBe("dead");
    expect(row?.attempts).toBe(2);
    expect(row?.lockedUntil).toBeNull();
    expect(row?.lockedBy).toBeNull();

    const permanent = await enqueueJob({
      type: "qa.permanent",
      maxAttempts: 8,
    });
    const permanentSummary = await runJobs({
      handlers: {
        "qa.permanent": () => {
          throw new JobPermanentError("template tidak valid");
        },
      },
      runnerId: "runner-permanent",
      logger: quietLogger,
    });
    expect(permanentSummary).toMatchObject({
      processed: 1,
      succeeded: 0,
      retried: 0,
      dead: 1,
    });
    const permanentRow = await getJob(permanent.job.id);
    expect(permanentRow?.status).toBe("dead");
    expect(permanentRow?.attempts).toBe(1);
    expect(permanentRow?.lastError).toBe("template tidak valid");

    const unknown = await enqueueJob({ type: "qa.unknown" });
    const unknownSummary = await runJobs({
      handlers: {},
      runnerId: "runner-unknown",
      logger: quietLogger,
    });
    expect(unknownSummary).toMatchObject({ processed: 1, dead: 1 });
    const unknownRow = await getJob(unknown.job.id);
    expect(unknownRow?.status).toBe("dead");
    expect(unknownRow?.lastError).toBe("Handler job tidak ditemukan.");
  });

  it("TC-005-04 lock kedaluwarsa diambil runner berikutnya dan efek idempoten", async () => {
    await sqlClient`drop table if exists qa_job_effects`;
    await sqlClient`create table qa_job_effects (
      effect_key text primary key,
      executions integer not null default 0
    )`;

    const { job } = await enqueueJob({
      type: "qa.effect",
      payload: { effectKey: "efek-satu" },
    });
    const crashed = await claimJobs({
      runnerId: "runner-mati",
      limit: 1,
    });
    expect(crashed.jobs).toHaveLength(1);
    expect(crashed.jobs[0]?.id).toBe(job.id);

    await applyIdempotentEffect("efek-satu");
    await sqlClient`update jobs set locked_until = now() - interval '1 second' where id = ${job.id}`;

    const recovered = await runJobs({
      runnerId: "runner-baru",
      handlers: {
        "qa.effect": async (claimed) => {
          await applyIdempotentEffect(String(claimed.payload.effectKey));
        },
      },
      logger: quietLogger,
    });
    expect(recovered).toMatchObject({
      processed: 1,
      succeeded: 1,
      recovered: 1,
    });

    const completed = await getJob(job.id);
    expect(completed?.status).toBe("succeeded");
    expect(completed?.attempts).toBe(2);
    expect(completed?.lockedBy).toBeNull();
    const effects = await sqlClient<
      { effect_key: string; executions: number }[]
    >`select effect_key, executions from qa_job_effects`;
    expect(effects).toEqual([{ effect_key: "efek-satu", executions: 1 }]);

    await sqlClient`truncate table jobs, outbox_events`;
    const maxed = await enqueueJob({ type: "qa.never", maxAttempts: 1 });
    const abandoned = await claimJobs({ runnerId: "runner-mati", limit: 1 });
    expect(abandoned.jobs[0]?.id).toBe(maxed.job.id);
    await sqlClient`update jobs set locked_until = now() - interval '1 second' where id = ${maxed.job.id}`;

    const nextClaim = await claimJobs({ runnerId: "runner-baru", limit: 1 });
    expect(nextClaim.jobs).toHaveLength(0);
    expect(nextClaim.recovered).toBe(1);
    const deadRow = await getJob(maxed.job.id);
    expect(deadRow?.status).toBe("dead");
    expect(deadRow?.attempts).toBe(1);
    expect(deadRow?.lastError).toBe(EXPIRED_LOCK_ERROR);
  });
});

async function applyIdempotentEffect(effectKey: string): Promise<void> {
  await sqlClient`
    insert into qa_job_effects (effect_key, executions)
    values (${effectKey}, 1)
    on conflict (effect_key) do nothing
  `;
}

async function getJob(id: string) {
  const rows = await getDb()
    .select()
    .from(jobs)
    .where(eq(jobs.id, id))
    .limit(1);
  return rows[0];
}

async function countOutbox(): Promise<number> {
  const rows = await sqlClient<{ count: number }[]>`
    select count(*)::int as count from outbox_events
  `;
  return rows[0]?.count ?? 0;
}

async function countProbe(table: string, id: string): Promise<number> {
  const rows = await sqlClient.unsafe<{ count: number }[]>(
    `select count(*)::int as count from ${table} where id = $1`,
    [id],
  );
  return rows[0]?.count ?? 0;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
