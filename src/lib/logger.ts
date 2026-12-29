import { redactText, redactValue } from "@/lib/redact";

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
    try {
      if (LEVEL_RANK[entryLevel] < LEVEL_RANK[level]) {
        return;
      }

      const redactedFields = redactValue({
        ...bindings,
        ...fields,
      }) as Record<string, unknown>;

      // Field bawaan ditulis terakhir supaya input pengguna tidak bisa
      // menimpa level, waktu, atau pesan.
      const record = {
        ...redactedFields,
        level: entryLevel,
        time: now().toISOString(),
        msg: redactText(message),
      };

      // Satu objek JSON per baris. JSON.stringify meng-escape newline,
      // jadi input pengguna tidak bisa menyisipkan baris log palsu.
      stream.write(`${JSON.stringify(record)}\n`);
    } catch {
      try {
        stream.write(
          `${JSON.stringify({
            level: entryLevel,
            time: new Date().toISOString(),
            msg: "log_write_failed",
          })}\n`,
        );
      } catch {
        // Logging tidak boleh melempar ke pemanggil.
      }
    }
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

export { redactValue } from "@/lib/redact";

function readLogLevel(): LogLevel {
  const raw = process.env.LOG_LEVEL?.trim();
  if (raw && (LOG_LEVELS as readonly string[]).includes(raw)) {
    return raw as LogLevel;
  }
  return "info";
}
