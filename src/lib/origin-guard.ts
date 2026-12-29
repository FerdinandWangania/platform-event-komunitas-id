/**
 * Pemeriksaan Origin untuk mutasi berbasis cookie.
 * Origin resmi diambil dari APP_BASE_URL, bukan dari header Host
 * atau Forwarded yang dikirim klien.
 */

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export type HeaderReader = {
  get(name: string): string | null;
};

export type OriginCheckInput = {
  method: string;
  headers: HeaderReader;
  allowedOrigin: string;
  isWebhook?: boolean;
};

export type OriginCheckResult =
  { ok: true } | { ok: false; status: 403; reason: string };

export function originFromBaseUrl(baseUrl: string): string {
  return new URL(baseUrl).origin;
}

export function hasCookieHeader(headers: HeaderReader): boolean {
  const cookie = headers.get("cookie");
  return Boolean(cookie && cookie.trim().length > 0);
}

export function isWebhookPath(pathname: string): boolean {
  return pathname.startsWith("/api/webhooks/");
}

export function checkCookieMutationOrigin(
  input: OriginCheckInput,
): OriginCheckResult {
  const method = input.method.toUpperCase();
  if (!MUTATING_METHODS.has(method)) {
    return { ok: true };
  }

  const cookiePresent = hasCookieHeader(input.headers);

  // Webhook server-ke-server tanpa cookie tidak memakai sesi.
  // Signature tetap diverifikasi pada story webhook.
  if (input.isWebhook && !cookiePresent) {
    return { ok: true };
  }

  // Mutasi tanpa cookie bukan mutasi berbasis cookie.
  if (!cookiePresent) {
    return { ok: true };
  }

  const origin = input.headers.get("origin");
  if (origin === null || origin.trim() === "" || origin.trim() === "null") {
    return {
      ok: false,
      status: 403,
      reason: "Origin wajib untuk mutasi berbasis cookie.",
    };
  }

  let requestOrigin: string;
  try {
    requestOrigin = new URL(origin).origin;
  } catch {
    return { ok: false, status: 403, reason: "Origin tidak valid." };
  }

  let allowed: string;
  try {
    allowed = originFromBaseUrl(input.allowedOrigin);
  } catch {
    return { ok: false, status: 403, reason: "Origin resmi tidak valid." };
  }

  if (requestOrigin !== allowed) {
    return {
      ok: false,
      status: 403,
      reason: "Origin tidak diizinkan.",
    };
  }

  return { ok: true };
}

export function forbiddenOriginResponse(): Response {
  return Response.json({ error: "Permintaan ditolak." }, { status: 403 });
}

export function withRouteHandlerOriginGuard<TArgs extends unknown[]>(
  handler: (request: Request, ...args: TArgs) => Promise<Response> | Response,
  options: { allowedOrigin: string; isWebhook?: boolean },
): (request: Request, ...args: TArgs) => Promise<Response> {
  return async (request, ...args) => {
    const result = checkCookieMutationOrigin({
      method: request.method,
      headers: request.headers,
      allowedOrigin: options.allowedOrigin,
      isWebhook: options.isWebhook,
    });
    if (!result.ok) {
      return forbiddenOriginResponse();
    }
    return handler(request, ...args);
  };
}

export async function withServerActionOriginGuard<T>(
  headers: HeaderReader,
  allowedOrigin: string,
  action: () => Promise<T> | T,
): Promise<T> {
  const result = checkCookieMutationOrigin({
    method: "POST",
    headers,
    allowedOrigin,
  });
  if (!result.ok) {
    throw new Error("Permintaan ditolak.");
  }
  return action();
}

export function headersFromRecord(
  record: Record<string, string | undefined>,
): HeaderReader {
  const normalized = new Map(
    Object.entries(record).map(([key, value]) => [key.toLowerCase(), value]),
  );
  return {
    get(name: string) {
      return normalized.get(name.toLowerCase()) ?? null;
    },
  };
}
