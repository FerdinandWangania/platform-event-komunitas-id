import { createPostgresClient } from "@/db/client";
import { loadEnv } from "@/lib/env";
import { createLogger } from "@/lib/logger";

/**
 * Health check database untuk GET /api/health.
 * Timeout 2,5 detik: cukup untuk query singkat, di bawah batas fungsi Vercel.
 * Hasil tidak di-cache supaya pemulihan langsung terlihat.
 */

export const HEALTH_QUERY_TIMEOUT_MS = 2500;

export type HealthBody = {
  status: "ok" | "degraded";
  database: "up" | "down";
};

export type HealthCheckResult = {
  httpStatus: 200 | 503;
  body: HealthBody;
};

const log = createLogger();

export async function checkDatabaseHealth(
  ping: () => Promise<void> = pingDatabase,
  timeoutMs = HEALTH_QUERY_TIMEOUT_MS,
): Promise<HealthCheckResult> {
  try {
    await withTimeout(ping(), timeoutMs);
    return {
      httpStatus: 200,
      body: { status: "ok", database: "up" },
    };
  } catch {
    log.warn("health_database_down");
    return {
      httpStatus: 503,
      body: { status: "degraded", database: "down" },
    };
  }
}

export async function pingDatabase(): Promise<void> {
  const env = loadEnv();
  const client = createPostgresClient(env.DATABASE_URL, {
    max: 1,
    caCert: env.DATABASE_CA_CERT,
    connectTimeout: 2,
  });

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      client`select 1 as ok`,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error("health_timeout"));
        }, HEALTH_QUERY_TIMEOUT_MS);
      }),
    ]);
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
    try {
      await client.end({ timeout: 1 });
    } catch {
      // Tutup koneksi health tanpa membocorkan error koneksi.
    }
  }
}

export function healthHeaders(): HeadersInit {
  return {
    "Cache-Control": "no-store",
  };
}

async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error("health_timeout"));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}
