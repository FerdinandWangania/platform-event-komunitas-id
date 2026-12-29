import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { checkCookieMutationOrigin, isWebhookPath } from "@/lib/origin-guard";

/**
 * Proxy Next.js 16 (pengganti middleware).
 * Menolak mutasi berbasis cookie dari Origin lain sebelum handler berjalan.
 */
export function proxy(request: NextRequest) {
  const allowedOrigin =
    process.env.APP_BASE_URL?.trim() || "http://localhost:3000";
  const result = checkCookieMutationOrigin({
    method: request.method,
    headers: request.headers,
    allowedOrigin,
    isWebhook: isWebhookPath(request.nextUrl.pathname),
  });

  if (!result.ok) {
    return NextResponse.json({ error: "Permintaan ditolak." }, { status: 403 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
