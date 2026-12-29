import { isLocalDatabaseHost } from "@/lib/env";

/**
 * Migration ke database remote hanya boleh dijalankan manual oleh owner.
 * CI dan build hosting tidak boleh menyentuh Supabase.
 */
export function assertMigrationsAllowedInThisProcess(
  source: Record<string, string | undefined> = process.env,
): void {
  const ci = source.CI === "true" || source.CI === "1";
  const hostedBuild = Boolean(source.VERCEL?.trim());
  if (!ci && !hostedBuild) {
    return;
  }

  const raw =
    emptyToUndefined(source.DIRECT_DATABASE_URL) ??
    emptyToUndefined(source.DATABASE_URL);
  if (!raw) {
    return;
  }

  let hostname: string;
  try {
    hostname = new URL(raw).hostname;
  } catch {
    return;
  }

  if (!isLocalDatabaseHost(hostname)) {
    throw new Error(
      "Migration ke database remote ditolak di CI atau build hosting. Jalankan migration secara manual.",
    );
  }
}

function emptyToUndefined(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}
