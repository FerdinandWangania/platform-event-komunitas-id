export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "edge") {
    return;
  }

  const { loadEnv } = await import("@/lib/env");
  loadEnv();
}
