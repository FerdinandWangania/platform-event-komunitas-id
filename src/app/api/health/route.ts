import { NextResponse } from "next/server";
import { checkDatabaseHealth, healthHeaders } from "@/lib/health";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const result = await checkDatabaseHealth();
    return NextResponse.json(result.body, {
      status: result.httpStatus,
      headers: healthHeaders(),
    });
  } catch {
    return NextResponse.json(
      { status: "degraded", database: "down" },
      { status: 503, headers: healthHeaders() },
    );
  }
}
