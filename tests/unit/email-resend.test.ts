import { describe, expect, it } from "vitest";
import { createResendEmailProvider } from "@/adapters/email/resend/provider";
import {
  EmailValidationError,
  type SendEmailInput,
} from "@/adapters/email/types";
import { createLogger } from "@/lib/logger";

const input: SendEmailInput = {
  to: "peserta.rahasia@example.test",
  template: "magic_link",
  variables: {
    link: "https://app.example.test/masuk?token=TOKEN_RAHASIA_123",
  },
  idempotencyKey: "magic:123",
};

const API_KEY = "re_test_rahasia_123456789";

function captureLogger() {
  const lines: string[] = [];
  const logger = createLogger({
    level: "debug",
    stream: {
      write(chunk) {
        lines.push(chunk);
      },
    },
  });
  return { logger, output: () => lines.join("") };
}

describe("provider email Resend", () => {
  it("TC-004-02 mengirim lewat API Resend dengan konfigurasi yang benar", async () => {
    const { logger, output } = captureLogger();
    let capturedUrl = "";
    let capturedInit: RequestInit | undefined;
    const fetchImpl: typeof fetch = async (url, init) => {
      capturedUrl = String(url);
      capturedInit = init;
      return new Response(JSON.stringify({ id: "email_123" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };
    const provider = createResendEmailProvider({
      apiKey: API_KEY,
      from: "Platform Event Komunitas <no-reply@example.test>",
      fetchImpl,
      logger,
    });

    expect(provider.name).toBe("resend");
    const result = await provider.send(input);

    expect(result).toEqual({ status: "sent", providerMessageId: "email_123" });
    expect(capturedUrl).toBe("https://api.resend.com/emails");
    expect(capturedInit?.method).toBe("POST");
    const headers = new Headers(capturedInit?.headers);
    expect(headers.get("authorization")).toBe(`Bearer ${API_KEY}`);
    expect(headers.get("idempotency-key")).toBe("magic:123");
    const body = JSON.parse(String(capturedInit?.body)) as Record<
      string,
      unknown
    >;
    expect(body.to).toEqual([input.to]);
    expect(body.from).toBe("Platform Event Komunitas <no-reply@example.test>");
    expect(body.subject).toBe("Masuk ke Platform Event Komunitas");
    expect(String(body.text)).toContain(input.variables.link!);
    expect(String(body.html)).toContain("<!doctype html>");
    expect(JSON.stringify(body)).not.toContain(API_KEY);
    expect(output()).toBe("");
  });

  it("TC-004-04 batas email gagal keras, tidak dialihkan ke simulasi, dan tercatat", async () => {
    const { logger, output } = captureLogger();
    const fetchImpl: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          name: "daily_quota_exceeded",
          message:
            "Kuota habis untuk peserta.rahasia@example.test TOKEN_RAHASIA_123",
        }),
        {
          status: 429,
          headers: { "Content-Type": "application/json" },
        },
      );
    const provider = createResendEmailProvider({
      apiKey: API_KEY,
      from: "Platform Event Komunitas <no-reply@example.test>",
      fetchImpl,
      logger,
    });

    const result = await provider.send(input);

    expect(result).toEqual({
      status: "failed",
      errorCode: "EMAIL_DAILY_LIMIT",
      retryable: false,
    });
    expect(result.status).not.toBe("simulated");
    const log = output();
    expect(log).toContain("email_send_failed");
    expect(log).toContain("EMAIL_DAILY_LIMIT");
    expect(log).toContain("email_hash");
    expect(log).not.toContain(input.to);
    expect(log).not.toContain("TOKEN_RAHASIA_123");
    expect(log).not.toContain(API_KEY);
  });

  it("mengklasifikasikan rate limit, autentikasi, server error, dan jaringan", async () => {
    const { logger } = captureLogger();
    const cases: Array<{
      response?: Response;
      error?: Error;
      expected: { errorCode: string; retryable: boolean };
    }> = [
      {
        response: new Response(
          JSON.stringify({ name: "rate_limit_exceeded" }),
          {
            status: 429,
          },
        ),
        expected: { errorCode: "EMAIL_RATE_LIMITED", retryable: true },
      },
      {
        response: new Response(JSON.stringify({ name: "invalid_api_key" }), {
          status: 401,
        }),
        expected: { errorCode: "RESEND_AUTH_FAILED", retryable: false },
      },
      {
        response: new Response("upstream error", { status: 503 }),
        expected: { errorCode: "RESEND_SERVER_ERROR", retryable: true },
      },
      {
        response: new Response(JSON.stringify({ name: "validation_error" }), {
          status: 422,
        }),
        expected: { errorCode: "RESEND_REQUEST_REJECTED", retryable: false },
      },
      {
        error: new DOMException("habis waktu", "TimeoutError"),
        expected: { errorCode: "EMAIL_PROVIDER_TIMEOUT", retryable: true },
      },
      {
        error: new TypeError("jaringan putus"),
        expected: { errorCode: "EMAIL_PROVIDER_UNAVAILABLE", retryable: true },
      },
    ];

    for (const testCase of cases) {
      const fetchImpl: typeof fetch = async () => {
        if (testCase.error) {
          throw testCase.error;
        }
        return testCase.response!;
      };
      const provider = createResendEmailProvider({
        apiKey: API_KEY,
        from: "Platform Event Komunitas <no-reply@example.test>",
        fetchImpl,
        logger,
      });
      const result = await provider.send(input);
      expect(result).toEqual({
        status: "failed",
        ...testCase.expected,
      });
    }
  });

  it("menolak input tidak valid sebelum memanggil Resend", async () => {
    let calls = 0;
    const fetchImpl: typeof fetch = async () => {
      calls += 1;
      return new Response("{}", { status: 200 });
    };
    const provider = createResendEmailProvider({
      apiKey: API_KEY,
      from: "Platform Event Komunitas <no-reply@example.test>",
      fetchImpl,
      logger: captureLogger().logger,
    });

    await expect(
      provider.send({ ...input, variables: { link: "javascript:alert(1)" } }),
    ).rejects.toBeInstanceOf(EmailValidationError);
    expect(calls).toBe(0);
  });
});
