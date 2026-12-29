import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";
import {
  withRouteHandlerOriginGuard,
  withServerActionOriginGuard,
  headersFromRecord,
} from "@/lib/origin-guard";

const APP = "https://app.example.test";

describe("wrapper Origin pada proxy, Route Handler, dan Server Action", () => {
  it("TC-003-20 proxy dan wrapper menolak mutasi cookie lintas Origin", async () => {
    process.env.APP_BASE_URL = APP;

    const denied = proxy(
      new NextRequest("https://app.example.test/dashboard", {
        method: "POST",
        headers: {
          cookie: "session=abc",
          origin: "https://evil.example.test",
        },
      }),
    );
    expect(denied.status).toBe(403);

    const allowed = proxy(
      new NextRequest("https://app.example.test/dashboard", {
        method: "POST",
        headers: {
          cookie: "session=abc",
          origin: APP,
        },
      }),
    );
    expect(allowed.status).toBe(200);

    let handlerRan = false;
    const handler = withRouteHandlerOriginGuard(
      async () => {
        handlerRan = true;
        return new Response("ok");
      },
      { allowedOrigin: APP },
    );
    const handlerDenied = await handler(
      new Request("https://app.example.test/api/aksi", {
        method: "POST",
        headers: {
          cookie: "session=abc",
          origin: "https://evil.example.test",
        },
      }),
    );
    expect(handlerDenied.status).toBe(403);
    expect(handlerRan).toBe(false);

    await expect(
      withServerActionOriginGuard(
        headersFromRecord({
          cookie: "session=abc",
          origin: "https://evil.example.test",
        }),
        APP,
        async () => "jalan",
      ),
    ).rejects.toThrow(/ditolak/);
  });
});
