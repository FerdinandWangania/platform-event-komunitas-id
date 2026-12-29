import { randomBytes, randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { hashValueForLog, sha256Hex } from "@/lib/crypto";
import { resetEnvCache } from "@/lib/env";
import { createLogger } from "@/lib/logger";
import {
  isSensitiveFieldName,
  redactText,
  redactValue,
  textContainsSensitiveData,
} from "@/lib/redact";
import { validEnv } from "../helpers/env-fixture";

function secret(): string {
  return randomBytes(18).toString("hex");
}

function memoryLogger(level: "debug" | "info" = "debug") {
  const lines: string[] = [];
  const logger = createLogger({
    level,
    stream: {
      write(chunk) {
        lines.push(chunk);
      },
    },
    now: () => new Date("2027-01-03T17:30:00.000Z"),
  });
  return { logger, lines, output: () => lines.join("") };
}

describe("logger terstruktur", () => {
  const original = { ...process.env };

  beforeEach(() => {
    Object.assign(process.env, validEnv());
    resetEnvCache();
  });

  afterEach(() => {
    for (const key of Object.keys(process.env)) {
      if (!(key in original)) {
        delete process.env[key];
      }
    }
    Object.assign(process.env, original);
    resetEnvCache();
  });

  it("TC-003-01 menulis JSON valid dengan level, waktu, dan ID internal", () => {
    const { logger, lines } = memoryLogger("info");
    logger.info("request selesai", {
      request_id: "req_1",
      community_id: "11111111-1111-4111-8111-111111111111",
      event_id: "22222222-2222-4222-8222-222222222222",
      order_id: "33333333-3333-4333-8333-333333333333",
      level: "palsu",
      time: "palsu",
      msg: "palsu",
    });

    expect(lines).toHaveLength(1);
    const parsed = JSON.parse(lines[0] ?? "") as Record<string, unknown>;
    expect(parsed.level).toBe("info");
    expect(parsed.time).toBe("2027-01-03T17:30:00.000Z");
    expect(parsed.msg).toBe("request selesai");
    expect(parsed.request_id).toBe("req_1");
    expect(parsed.community_id).toBe("11111111-1111-4111-8111-111111111111");
    expect(parsed.event_id).toBe("22222222-2222-4222-8222-222222222222");
    expect(parsed.order_id).toBe("33333333-3333-4333-8333-333333333333");
  });

  it("TC-003-02 meredaksi data sensitif di semua level termasuk debug", () => {
    const { logger, output } = memoryLogger("debug");
    const email = `user.${secret()}@example.test`;
    const ticketToken = secret();
    const apiKey = secret();
    const signature = secret();
    const cookie = secret();
    const phone = "081234567890";
    const magic = `https://app.example.test/auth/verify?token=${ticketToken}&sig=${signature}`;

    logger.debug("request masuk", {
      email,
      ticketToken,
      APIKey: apiKey,
      APIToken: ticketToken,
      tokens: ticketToken,
      passwords: apiKey,
      "x-api-key": apiKey,
      magic_link: magic,
      href: magic,
      tokenCount: 3,
      ticketType: "reguler",
      ticket_type_id: "tt_1",
      statusCode: 200,
      errorCode: "NONE",
      eventName: "Konser Komunitas",
      fileName: "poster.png",
      signature,
      cookie,
      authorization: `Bearer ${ticketToken}`,
      name: "Nama Contoh",
      phone,
      note: `hubungi ${email} atau ${phone}`,
      payload: JSON.stringify({ ticketToken, email }),
      happened_at: new Date("2027-01-03T17:30:00.000Z"),
      community_id: "11111111-1111-4111-8111-111111111111",
    });
    logger.info("request masuk", { email, ticketToken });

    const text = output();
    for (const value of [
      email,
      ticketToken,
      apiKey,
      signature,
      cookie,
      phone,
      "Nama Contoh",
    ]) {
      expect(text).not.toContain(value);
    }
    expect(text).toContain("email_hash");
    expect(text).toContain("11111111-1111-4111-8111-111111111111");
    expect(text).toContain("https://app.example.test/auth/verify");
    expect(text).not.toContain("?token=");
    expect(text).toContain('"tokenCount":3');
    expect(text).toContain("reguler");
    expect(text).toContain("tt_1");
    expect(text).toContain("Konser Komunitas");
    expect(text).toContain("poster.png");
    expect(text).toContain("NONE");
    expect(isSensitiveFieldName("ticketToken")).toBe(true);
    expect(isSensitiveFieldName("APIKey")).toBe(true);
    expect(isSensitiveFieldName("tokenCount")).toBe(false);
    expect(isSensitiveFieldName("ticketType")).toBe(false);
    expect(isSensitiveFieldName("statusCode")).toBe(false);
  });

  it("menyamarkan rahasia berbentuk header dan field otp/pin", () => {
    const password = secret();
    const cookie = secret();
    const basic = secret();
    const apiKey = secret();
    const { logger, output } = memoryLogger("debug");
    logger.info("header", {
      note: `password: ${password} cookie: ${cookie} Authorization: Basic ${basic} x-api-key: ${apiKey}`,
      otp: secret(),
      pin: "123456",
      passcode: secret(),
    });
    const text = output();
    expect(text).not.toContain(password);
    expect(text).not.toContain(cookie);
    expect(text).not.toContain(basic);
    expect(text).not.toContain(apiKey);
    expect(text).not.toContain("123456");
  });

  it("field diagnostik menolak nilai tidak aman dan Buffer tidak dicatat mentah", () => {
    const leak = `leak-${secret()}`;
    const { logger, output } = memoryLogger("debug");
    logger.info("diagnostik", {
      tokenCount: leak,
      statusCode: [200],
      errorCode: leak,
      fileName: "Nama Peserta Rahasia.pdf",
      blob: Buffer.from(leak),
    });
    const text = output();
    expect(text).not.toContain(leak);
    expect(text).not.toContain("Nama Peserta Rahasia");
    expect(text).toContain('"type":"Buffer"');
  });

  it("email di akhir kalimat dan sebelum tanda baca tetap diredaksi", () => {
    const email = "peserta@example.test";
    for (const sample of [
      `hubungi ${email}.`,
      `hubungi ${email}, lalu lanjut`,
      `hubungi ${email};`,
      `(${email})`,
      `${email}!`,
      `${email}?`,
    ]) {
      const text = redactText(sample);
      expect(text).not.toContain(email);
      expect(text).toContain("[email disembunyikan]");
    }
    expect(textContainsSensitiveData(`catatan ${email}.`)).toBe(true);
    expect(redactText("tulis ke budi@example.com.")).not.toContain(
      "budi@example.com",
    );
    expect(redactText("arsip budi@example.com_backup")).not.toContain(
      "budi@example.com",
    );
  });

  it("Cookie, Authorization, dan password berkutip diredaksi utuh", () => {
    const cookie = "theme=dark; session=x; sid=y";
    const quoted = redactText(`password: "a b c" dan password='a b'`);
    const header = redactText(
      `Cookie: ${cookie} Set-Cookie: sid=abc Authorization: Bearer tok123`,
    );
    expect(quoted).not.toContain("a b c");
    expect(quoted).not.toContain("a b");
    expect(header).not.toContain("theme=dark");
    expect(header).not.toContain("session=x");
    expect(header).not.toContain("sid=y");
    expect(header).not.toContain("sid=abc");
    expect(header).not.toContain("tok123");
  });

  it("fileName dan eventName dipindai, errorCode memakai pola ketat", () => {
    const jwt = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig";
    const { logger, output } = memoryLogger("debug");
    logger.info("diagnostik", {
      fileName: jwt,
      eventName: "hubungi 081234567890",
      errorCode: "not found",
    });
    const text = output();
    expect(text).not.toContain(jwt);
    expect(text).not.toContain("081234567890");
    expect(text).not.toContain("not found");
  });

  it("JWT, URL mysql, dan query api_key relatif ikut diredaksi", () => {
    const jwt =
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIn0.signature";
    const mysql = "mysql://user:sandi@localhost:3306/app";
    const relative = `/callback?api_key=${secret()}&access_token=${secret()}`;
    const encoded =
      "postgresql%3A%2F%2Fplatform%3Arahasia%40127.0.0.1%3A5432%2Fdb";
    const text = redactText(`${jwt} ${mysql} ${relative} ${encoded}`);
    expect(text).not.toContain(jwt);
    expect(text).not.toContain("sandi");
    expect(text).not.toContain(relative.split("api_key=")[1] ?? "missing");
    expect(text).not.toContain("rahasia");

    const token = secret();
    const otp = secret();
    const redis = "rediss://user:sandi-redis@localhost:6379/0";
    const mongo = "mongodb+srv://user:sandi-mongo@cluster.example.test/db";
    const extra = redactText(
      `/callback?user_token=${token} user_otp: ${otp} ${redis} ${mongo}`,
    );
    expect(extra).not.toContain(token);
    expect(extra).not.toContain(otp);
    expect(extra).not.toContain("sandi-redis");
    expect(extra).not.toContain("sandi-mongo");

    const password = secret();
    const refresh = secret();
    const client = secret();
    const prefixed = redactText(
      `user_password=${password} refresh_token=${refresh} client_secret=${client}`,
    );
    expect(prefixed).not.toContain(password);
    expect(prefixed).not.toContain(refresh);
    expect(prefixed).not.toContain(client);
  });

  it("JWT berulang eyJ- selesai linear dan nilai biner/bigint aman", () => {
    const long = "eyJ-".repeat(16_000);
    const started = Date.now();
    const redacted = redactText(long);
    expect(Date.now() - started).toBeLessThan(250);
    expect(redacted.length).toBeLessThan(4100);

    const { logger, output } = memoryLogger("debug");
    logger.info("biner", {
      count: BigInt(12),
      bytes: new Uint8Array([1, 2, 3, 4]),
    });
    const text = output();
    expect(text).toContain('"count":"12"');
    expect(text).toContain('"type":"Uint8Array"');
    expect(text).not.toContain("[circular]");
    expect(text).not.toContain('"0":1');
  });

  it("fileName yang tidak aman di-hash dengan HMAC, bukan SHA-256", () => {
    const name = "Nama Peserta Rahasia.pdf";
    const { logger, output } = memoryLogger("debug");
    logger.info("berkas", { fileName: name });
    const text = output();
    expect(text).not.toContain(name);
    expect(text).toContain(hashValueForLog(name));
    expect(text).not.toContain(sha256Hex(name));
    expect(redactValue({ ticketTypeId: "budi@example.com." })).toEqual({
      ticketTypeId: "[disembunyikan]",
    });
    expect(
      redactValue({
        ticketType: "Nama Peserta",
        errorCode: "Nama Peserta",
      }),
    ).toEqual({
      ticketType: "[disembunyikan]",
      errorCode: "[disembunyikan]",
    });
  });

  it("JWT dengan payload panjang tetap diredaksi", () => {
    for (const size of [600, 4000]) {
      const payload = "a".repeat(size);
      const jwt = `eyJhbGciOiJIUzI1NiJ9.${payload}.sig`;
      const text = redactText(`token ${jwt} selesai`);
      expect(text).not.toContain(payload);
      expect(text).toContain("[disembunyikan]");
    }
  });

  it("prefix bertingkat dan kutipan password yang tidak ditutup ikut diredaksi", () => {
    const nested = secret();
    const open = secret();
    const text = redactText(
      `app_user_password=${nested} password: "${open} sisa rahasia`,
    );
    expect(text).not.toContain(nested);
    expect(text).not.toContain(open);
    expect(text).not.toContain("sisa rahasia");
  });

  it("kunci rahasia camelCase dan cookie sid ikut diredaksi", () => {
    const password = secret();
    const refresh = secret();
    const sid = secret();
    const text = redactText(
      `db_user_password=${password} userPassword=${password} x-refresh-token: ${refresh} cookie=a; sid=${sid}`,
    );
    expect(text).not.toContain(password);
    expect(text).not.toContain(refresh);
    expect(text).not.toContain(sid);
  });

  it("kode diagnostik dan authorization non-kredensial tetap terlihat", () => {
    const text = redactText(
      "status_code: 201 error_code=ECONNREFUSED country_code=ID cache_key=abc authorization: denied",
    );
    expect(text).toContain("status_code: 201");
    expect(text).toContain("error_code=ECONNREFUSED");
    expect(text).toContain("country_code=ID");
    expect(text).not.toContain("cache_key=abc");
    expect(text).toContain("authorization: denied");

    const bearer = secret();
    const hidden = redactText(`authorization: Bearer ${bearer}`);
    expect(hidden).not.toContain(bearer);

    const opaque = "opaqueShort";
    const digest = "digest-response-secret";
    const code = secret();
    const key = secret();
    expect(redactText(`authorization=${opaque}`)).not.toContain(opaque);
    expect(
      redactText(`Authorization: Digest username="bob", response="${digest}"`),
    ).not.toContain(digest);
    expect(redactText(`/callback?code=${code}&key=${key}`)).not.toContain(code);
    expect(redactText(`/callback?code=${code}&key=${key}`)).not.toContain(key);

    const verification = secret();
    const reset = secret();
    const privateKey = secret();
    const encryption = secret();
    const bare = redactText(
      `code=${code} verification_code=${verification} reset_code=${reset} key=${key} private_key=${privateKey} encryption_key=${encryption}`,
    );
    expect(bare).not.toContain(code);
    expect(bare).not.toContain(verification);
    expect(bare).not.toContain(reset);
    expect(bare).not.toContain(key);
    expect(bare).not.toContain(privateKey);
    expect(bare).not.toContain(encryption);

    const token = secret();
    expect(redactText(`authorization: denied ${token}`)).not.toContain(token);
    expect(redactText(`authorization: Token ${token}`)).not.toContain(token);
    expect(redactText("authorization: failed")).toContain(
      "authorization: failed",
    );

    const nextLine = secret();
    expect(redactText(`password:\n${nextLine}`)).not.toContain(nextLine);

    const remember = secret();
    expect(redactText(`cookie=theme=a; remember_me=${remember}`)).not.toContain(
      remember,
    );

    const quotedSecret = secret();
    const cookieSecret = secret();
    expect(redactText(`Authorization: "denied" ${quotedSecret}`)).not.toContain(
      quotedSecret,
    );
    expect(redactText(`Authorization: "denied"`)).toContain('"denied"');
    expect(redactText(`cookie="a"; remember=${cookieSecret}`)).not.toContain(
      cookieSecret,
    );

    expect(redactText("error_code=SECRET_TOKEN_ABC")).not.toContain(
      "SECRET_TOKEN_ABC",
    );
    expect(redactText(`error_code=${"A".repeat(65)}`)).not.toContain(
      "A".repeat(65),
    );
    expect(redactText("error_code=ECONNREFUSED")).toContain(
      "error_code=ECONNREFUSED",
    );

    const aws = "AKIAIOSFODNN7EXAMPLE";
    const asia = "ASIAIOSFODNN7EXAMPLE";
    expect(redactText(`kunci ${aws} dan ${asia}`)).not.toContain(aws);
    expect(redactText(`kunci ${aws} dan ${asia}`)).not.toContain(asia);
    expect(redactText(`error_code=${aws}`)).not.toContain(aws);
    expect(redactText("error_code=23505")).toContain("error_code=23505");
    expect(redactText("error_code=42P01")).toContain("error_code=42P01");
    expect(redactValue({ errorCode: "23505" })).toEqual({ errorCode: "23505" });
  });

  it("telepon Indonesia diredaksi tanpa merusak UUID atau angka panjang", () => {
    const phones = [
      "081234567890",
      "+6281234567890",
      "+62 812-3456-7890",
      "0812-3456-7890",
    ];
    for (const phone of phones) {
      expect(redactText(`hubungi ${phone} sekarang`)).toContain(
        "[telepon disembunyikan]",
      );
      expect(redactText(`hubungi ${phone} sekarang`)).not.toContain(phone);
    }

    expect(redactText("nomor 10812345678901 tetap")).toContain(
      "10812345678901",
    );

    for (let i = 0; i < 500; i += 1) {
      const id = randomUUID();
      expect(redactText(id)).toBe(id);
    }
  });

  it("email pada teks panjang tanpa @ selesai dalam batas waktu longgar", () => {
    const long = "a".repeat(20_000);
    const started = Date.now();
    const redacted = redactText(long);
    expect(redacted.startsWith("a".repeat(4000))).toBe(true);
    expect(redacted).toContain("[dipotong]");
    expect(Date.now() - started).toBeLessThan(200);
  });

  it("teks 40k yang berakhiran @ tidak memblokir event loop", () => {
    const long = `${"a".repeat(40_000)}@`;
    const started = Date.now();
    const redacted = redactText(long);
    expect(Date.now() - started).toBeLessThan(250);
    expect(redacted.length).toBeLessThan(4100);
    expect(redacted).toContain("[dipotong]");
  });

  it("teks 64k tanpa spasi yang berakhiran @ tetap cepat", () => {
    const long = `${"a".repeat(63_999)}@`;
    const started = Date.now();
    const redacted = redactText(long);
    expect(Date.now() - started).toBeLessThan(250);
    expect(redacted.length).toBeLessThan(4100);
  });

  it("baris log membatasi jumlah field dan elemen array", () => {
    const { logger, output } = memoryLogger("info");
    const fields: Record<string, unknown> = {};
    for (let i = 0; i < 120; i += 1) {
      fields[`k${i}`] = i;
    }
    logger.info("banyak", {
      fields,
      list: Array.from({ length: 105 }, (_, index) => index),
    });
    const text = output();
    expect(text).toContain("[+20 lagi]");
    expect(text).toContain("[+5 lagi]");
  });

  it("pemotongan tidak membelah penanda redaksi", () => {
    const email = "user@example.test";
    const prefix = `${"a".repeat(3985)}|`;
    const text = redactText(`${prefix}${email}`);
    expect(text).not.toContain(email);
    expect(text).not.toMatch(/\[email disembuny(?!ikan\])/);
    expect(text).toContain("[dipotong]");
    expect(text.startsWith(prefix)).toBe(true);
    expect(
      text.includes("[email disembunyikan]") || !text.includes("[email"),
    ).toBe(true);
  });

  it("input di atas 64k diganti penanda tanpa membocorkan pecahan", () => {
    const email = `user.${secret()}@example.test`;
    const raw = `${"a".repeat(63_990)}${email}${"b".repeat(100)}`;
    const text = redactText(raw);
    expect(text).toBe(`[teks terlalu panjang: ${raw.length} karakter]`);
    expect(text).not.toContain(email);
    expect(text).not.toContain("user.");
  });

  it("rahasia yang memotong batas 4000 tetap diredaksi sebelum dipotong", () => {
    const email = `user.${secret()}@example.test`;
    const token = secret();
    const emailText = `${"x".repeat(3990)} ${email} ekor`;
    const jsonText = `${"y".repeat(3990)} {"token":"${token}"}`;

    const redactedEmail = redactText(emailText);
    const redactedJson = redactText(jsonText);
    expect(redactedEmail).not.toContain(email);
    expect(redactedEmail).not.toContain(email.slice(0, 8));
    expect(redactedJson).not.toContain(token);
    expect(redactedJson).not.toContain(token.slice(0, 8));
  });

  it("JSON yang didahului teks tetap dipindai", () => {
    const token = secret();
    const text = redactText(`provider gagal {"token":"${token}"}`);
    expect(text).not.toContain(token);
    expect(text).toContain("provider gagal");
  });

  it("TC-003-03 meredaksi error bersarang dan tidak crash pada objek circular", () => {
    const { logger, output } = memoryLogger("debug");
    const token = secret();
    const stackSecret = secret();
    const childSecret = secret();
    const email = `user.${secret()}@example.test`;
    const signature = secret();
    const cookie = secret();
    const cause = new Error(`provider gagal token=${token}`);
    const error = new Error(`database ${email}`, { cause });
    error.stack = `Error: database gagal\n    at verify (token=${stackSecret})`;
    const shared = { community_id: "11111111-1111-4111-8111-111111111111" };
    const circular: Record<string, unknown> = {
      nested: { signature },
      list: [{ cookie }],
      left: shared,
      right: shared,
    };
    circular.self = circular;

    const throwing = {
      get boom() {
        throw new Error("getter gagal");
      },
    };

    let deep: Record<string, unknown> = { leaf: token };
    for (let i = 0; i < 12; i += 1) {
      deep = { child: deep };
    }

    const child = logger.child({
      request_id: "req_child",
      ticketToken: childSecret,
    });
    expect(() =>
      child.error("gagal", {
        error,
        circular,
        throwing,
        deep,
      }),
    ).not.toThrow();

    const text = output();
    expect(text).not.toContain(token);
    expect(text).not.toContain(stackSecret);
    expect(text).not.toContain(childSecret);
    expect(text).not.toContain(email);
    expect(text).not.toContain(signature);
    expect(text).not.toContain(cookie);
    expect(text).toContain("[circular]");
    expect(text).toContain("req_child");
    expect(text).toContain("11111111-1111-4111-8111-111111111111");
    const parsed = JSON.parse(text) as {
      circular: { left: unknown; right: unknown };
      error: { stack?: string; cause?: { message?: string } };
    };
    expect(parsed.circular.left).toEqual(parsed.circular.right);
    expect(parsed.error.stack).toBeTruthy();
    expect(parsed.error.cause?.message).toBeTruthy();
  });

  it("TC-003-04 menjaga satu objek JSON per event meski input berisi newline", () => {
    const { logger, lines } = memoryLogger("info");
    logger.info("pesan", {
      note: 'baris1\n{"level":"error","msg":"palsu"}\nbaris2',
      community_id: "11111111-1111-4111-8111-111111111111",
    });

    expect(lines).toHaveLength(1);
    expect(lines[0]?.includes('\n{"level"')).toBe(false);
    const parsed = JSON.parse(lines[0] ?? "") as { note: string };
    expect(parsed.note).toContain("palsu");
    expect(lines[0]?.trim().split("\n")).toHaveLength(1);
  });
});
