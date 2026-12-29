import { hashEmailForLog } from "@/lib/crypto";

/**
 * Logger JSON terstruktur. Redaksi terpusat membuang email, token,
 * signature, kredensial, cookie, nama, telepon, dan isi pesan.
 * Yang dicatat adalah ID internal, atau hash email bila perlu korelasi.
 */

export const LOG_LEVELS = ["debug", "info", "warn", "error"] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

export type LogFields = Record<string, unknown>;

export type LogStream = {
  write(chunk: string): void;
};

export type Logger = {
  debug(message: string, fields?: LogFields): void;
  info(message: string, fields?: LogFields): void;
  warn(message: string, fields?: LogFields): void;
  error(message: string, fields?: LogFields): void;
  child(bindings: LogFields): Logger;
};

const LEVEL_RANK: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const REDACTED = "[disembunyikan]";

const SENSITIVE_KEY =
  /^(e-?mail|password|passwd|pwd|secret|token|authorization|cookie|set-cookie|signature|credential|credentials|api[_-]?key|access[_-]?token|refresh[_-]?token|magic[_-]?link|session|phone|telepon|whatsapp|nama|full[_-]?name|display[_-]?name|body|message|payload|raw[_-]?body)$/i;

const EMAIL_KEY = /^(e-?mail|email_address|recipient)$/i;

const EMAIL_IN_TEXT = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

const SECRET_IN_TEXT =
  /(bearer\s+)[a-z0-9._\-+=\/]+|(postgres(?:ql)?:\/\/[^\s]+)|((?:token|signature|password|secret|authorization)=)[^\s&]+|CANARY_[A-Z0-9_]+/gi;

export function createLogger(
  options: {
    level?: LogLevel;
    stream?: LogStream;
    bindings?: LogFields;
    now?: () => Date;
  } = {},
): Logger {
  const level = options.level ?? readLogLevel();
  const stream = options.stream ?? process.stdout;
  const bindings = options.bindings ?? {};
  const now = options.now ?? (() => new Date());

  const write = (entryLevel: LogLevel, message: string, fields?: LogFields) => {
    if (LEVEL_RANK[entryLevel] < LEVEL_RANK[level]) {
      return;
    }

    const record = redactValue({
      level: entryLevel,
      time: now().toISOString(),
      msg: message,
      ...bindings,
      ...fields,
    }) as Record<string, unknown>;

    // Satu objek JSON per baris. JSON.stringify meng-escape newline,
    // jadi input pengguna tidak bisa menyisipkan baris log palsu.
    stream.write(`${JSON.stringify(record)}\n`);
  };

  return {
    debug: (message, fields) => write("debug", message, fields),
    info: (message, fields) => write("info", message, fields),
    warn: (message, fields) => write("warn", message, fields),
    error: (message, fields) => write("error", message, fields),
    child: (childBindings) =>
      createLogger({
        level,
        stream,
        now,
        bindings: { ...bindings, ...childBindings },
      }),
  };
}

export const logger = createLogger();

export function redactValue(value: unknown): unknown {
  return redactUnknown(value, new WeakSet());
}

function readLogLevel(): LogLevel {
  const raw = process.env.LOG_LEVEL?.trim();
  if (raw && (LOG_LEVELS as readonly string[]).includes(raw)) {
    return raw as LogLevel;
  }
  return "info";
}

function redactUnknown(value: unknown, seen: WeakSet<object>): unknown {
  if (value === null || value === undefined) {
    return value;
  }

  if (typeof value === "string") {
    return redactText(value);
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return value;
  }

  if (typeof value === "bigint") {
    return value.toString();
  }

  if (typeof value !== "object") {
    return String(value);
  }

  if (seen.has(value)) {
    return "[circular]";
  }
  seen.add(value);

  if (value instanceof Error) {
    return redactError(value, seen);
  }

  if (Array.isArray(value)) {
    return value.map((item) => redactUnknown(item, seen));
  }

  const output: Record<string, unknown> = {};
  for (const [key, nested] of Object.entries(value)) {
    if (EMAIL_KEY.test(key) && typeof nested === "string") {
      output.email_hash = hashEmailForLog(nested);
      continue;
    }
    if (SENSITIVE_KEY.test(key) || key.toLowerCase() === "name") {
      output[key] = REDACTED;
      continue;
    }
    output[key] = redactUnknown(nested, seen);
  }
  return output;
}

function redactError(
  error: Error,
  seen: WeakSet<object>,
): Record<string, unknown> {
  const output: Record<string, unknown> = {
    name: error.name,
    message: redactText(error.message),
  };
  if (error.stack) {
    output.stack = redactText(error.stack);
  }
  if (error.cause !== undefined) {
    output.cause = redactUnknown(error.cause, seen);
  }
  return output;
}

function redactText(text: string): string {
  return text
    .replace(EMAIL_IN_TEXT, "[email disembunyikan]")
    .replace(SECRET_IN_TEXT, (match, bearer, url, prefix) => {
      if (bearer) {
        return `${bearer}${REDACTED}`;
      }
      if (url) {
        return "[url disembunyikan]";
      }
      if (prefix) {
        return `${prefix}${REDACTED}`;
      }
      return REDACTED;
    });
}
