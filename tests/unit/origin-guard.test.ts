import { describe, expect, it } from "vitest";
import {
  checkCookieMutationOrigin,
  headersFromRecord,
  isWebhookPath,
  withRouteHandlerOriginGuard,
  withServerActionOriginGuard,
} from "@/lib/origin-guard";
import { isTrustedProxyEnabled, resolveClientIp } from "@/lib/rate-limit";

const APP = "https://app.example.test";

function check(
  method: string,
  headers: Record<string, string | undefined>,
  isWebhook = false,
) {
  return checkCookieMutationOrigin({
    method,
    headers: headersFromRecord(headers),
    allowedOrigin: APP,
    isWebhook,
  });
}

describe("pemeriksaan Origin mutasi cookie", () => {
  it("TC-003-17 mengizinkan mutasi cookie dari Origin yang sama", async () => {
    let ran = false;
    const handler = withRouteHandlerOriginGuard(
      async () => {
        ran = true;
        return new Response("ok");
      },
      { allowedOrigin: APP },
    );

    const response = await handler(
      new Request("https://app.example.test/api/aksi", {
        method: "POST",
        headers: {
          cookie: "session=abc",
          origin: APP,
        },
      }),
    );

    expect(response.status).toBe(200);
    expect(ran).toBe(true);
    expect(check("POST", { cookie: "session=abc", origin: APP }).ok).toBe(true);
  });

  it.each(["POST", "PUT", "PATCH", "DELETE"])(
    "TC-003-18 menolak %s cookie dari Origin lain",
    async (method) => {
      const foreignOrigins = [
        "https://evil.example.test",
        "https://app.example.test.evil.test",
        "http://app.example.test",
        "https://app.example.test:444",
      ];

      for (const origin of foreignOrigins) {
        let ran = false;
        const handler = withRouteHandlerOriginGuard(
          async () => {
            ran = true;
            return new Response("ok");
          },
          { allowedOrigin: APP },
        );
        const response = await handler(
          new Request("https://app.example.test/api/aksi", {
            method,
            headers: { cookie: "session=abc", origin },
          }),
        );
        expect(response.status).toBe(403);
        expect(ran).toBe(false);
      }
    },
  );

  it("TC-003-19 menolak Origin hilang, kosong, atau null dan mengabaikan Host palsu", () => {
    expect(check("POST", { cookie: "session=abc" }).ok).toBe(false);
    expect(check("POST", { cookie: "session=abc", origin: "" }).ok).toBe(false);
    expect(check("POST", { cookie: "session=abc", origin: "null" }).ok).toBe(
      false,
    );
    expect(
      check("POST", {
        cookie: "session=abc",
        origin: "https://evil.example.test",
        host: "app.example.test",
        "x-forwarded-host": "app.example.test",
        forwarded: "host=app.example.test",
      }).ok,
    ).toBe(false);
  });

  it("TC-003-21 mengenali path webhook dan tidak memblokir webhook tanpa cookie", () => {
    expect(isWebhookPath("/api/webhooks/payments")).toBe(true);
    expect(isWebhookPath("/api/webhooks/whatsapp")).toBe(true);
    expect(isWebhookPath("/api/auth/magic-link")).toBe(false);
    expect(check("POST", { host: "app.example.test" }, true).ok).toBe(true);
    expect(
      check("POST", { cookie: "session=abc", host: "app.example.test" }, true)
        .ok,
    ).toBe(false);
  });

  it("TC-003-20 wrapper Server Action menolak Origin lain", async () => {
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

    await expect(
      withServerActionOriginGuard(
        headersFromRecord({ cookie: "session=abc", origin: APP }),
        APP,
        async () => "jalan",
      ),
    ).resolves.toBe("jalan");
  });

  it("wrapper Route Handler meneruskan context rute dinamis", async () => {
    const handler = withRouteHandlerOriginGuard(
      async (
        _request: Request,
        context: { params: Promise<{ id: string }> },
      ) => {
        const params = await context.params;
        return Response.json({ id: params.id });
      },
      { allowedOrigin: APP },
    );

    const response = await handler(
      new Request("https://app.example.test/api/events/evt_1", {
        method: "POST",
        headers: { cookie: "session=abc", origin: APP },
      }),
      { params: Promise.resolve({ id: "evt_1" }) },
    );
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ id: "evt_1" });
  });
});

describe("alamat IP klien", () => {
  it("TC-003-15 mengabaikan header IP jika proxy tidak dipercaya", () => {
    expect(
      resolveClientIp({
        remoteAddress: "192.0.2.10",
        forwardedFor: "198.51.100.9",
        realIp: "198.51.100.8",
        trustedProxy: false,
      }),
    ).toBe("192.0.2.10");

    expect(
      resolveClientIp({
        remoteAddress: "10.0.0.1",
        forwardedFor: "198.51.100.9, 192.0.2.10",
        trustedProxy: true,
        trustedHops: 1,
      }),
    ).toBe("192.0.2.10");

    expect(
      resolveClientIp({
        remoteAddress: "10.0.0.1",
        forwardedFor: "bukan-ip, 192.0.2.10",
        trustedProxy: true,
        trustedHops: 1,
      }),
    ).toBe("192.0.2.10");

    expect(
      resolveClientIp({
        remoteAddress: "10.0.0.1",
        forwardedFor: "192.0.2.10, bukan-ip",
        trustedProxy: true,
        trustedHops: 1,
      }),
    ).toBeNull();

    expect(
      resolveClientIp({
        remoteAddress: "tidak-valid",
        forwardedFor: "juga-tidak-valid",
        trustedProxy: false,
      }),
    ).toBeNull();

    expect(
      resolveClientIp({
        remoteAddress: "2001:db8::10",
        trustedProxy: false,
      }),
    ).toBe("2001:db8::10");

    expect(
      resolveClientIp({
        remoteAddress: "10.0.0.1",
        forwardedFor: "192.0.2.10",
        realIp: "198.51.100.8",
        trustedProxy: true,
        trustedHops: 2,
      }),
    ).toBeNull();

    expect(isTrustedProxyEnabled({ TRUSTED_PROXY: "true" })).toBe(true);
    expect(isTrustedProxyEnabled({})).toBe(false);
  });
});
