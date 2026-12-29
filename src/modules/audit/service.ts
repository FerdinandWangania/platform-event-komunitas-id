import { z } from "zod";
import { withTransaction } from "@/db/tx";
import {
  isSensitiveFieldName,
  redactValue,
  textContainsSensitiveData,
} from "@/lib/redact";
import {
  auditRepository,
  type AuditExecutor,
  type AuditRow,
} from "@/modules/audit/repository";

/**
 * Interface publik modul audit.
 * Audit Log — catatan append-only untuk aksi sensitif.
 *
 * Modul lain hanya boleh mengimpor file ini, bukan `repository.ts`.
 * Service hanya menambah dan membaca. Tidak ada update atau delete.
 */

const METADATA_ALLOWLIST: Record<string, readonly string[]> = {
  "role.changed": ["from", "to"],
  "ticket.resent": ["channel"],
};

const ROLES = new Set([
  "owner",
  "admin",
  "finance",
  "check_in",
  "check-in",
  "check_in_staff",
  "member",
]);
const CHANNELS = new Set(["email", "whatsapp", "sms"]);
const MAX_METADATA_DEPTH = 4;
const MAX_METADATA_KEYS = 20;
const MAX_METADATA_BYTES = 8000;

const auditInputSchema = z
  .object({
    actorId: z.uuid().nullable(),
    communityId: z.uuid().nullable(),
    action: z.string().trim().min(1),
    resourceType: z.string().trim().min(1),
    resourceId: z.string().trim().min(1),
    metadata: z.unknown().optional(),
  })
  .strict();

export type AuditRecordInput = z.input<typeof auditInputSchema>;

export class AuditValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuditValidationError";
  }
}

export const auditService = {
  moduleName: "audit",

  async record(
    input: AuditRecordInput,
    executor?: AuditExecutor,
  ): Promise<AuditRow> {
    if (
      input &&
      typeof input === "object" &&
      ("created_at" in input || "createdAt" in input)
    ) {
      throw new AuditValidationError(
        "Catatan audit tidak boleh mengisi created_at.",
      );
    }

    const parsed = auditInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new AuditValidationError(
        "Catatan audit tidak lengkap. Isi aktor, komunitas, aksi, dan resource.",
      );
    }

    const metadata = normalizeMetadata(
      parsed.data.action,
      parsed.data.metadata,
    );

    return auditRepository.insert(
      {
        actorId: parsed.data.actorId,
        communityId: parsed.data.communityId,
        action: parsed.data.action,
        resourceType: parsed.data.resourceType,
        resourceId: parsed.data.resourceId,
        metadata,
      },
      executor,
    );
  },

  async listForCommunity(communityId: string): Promise<AuditRow[]> {
    const parsed = z.uuid().safeParse(communityId);
    if (!parsed.success) {
      throw new AuditValidationError("ID komunitas audit tidak valid.");
    }
    return auditRepository.listByCommunity(parsed.data);
  },

  /**
   * Tulis perubahan bisnis dan audit dalam satu transaksi.
   * Jika salah satu gagal, keduanya dibatalkan.
   */
  async recordInTransaction<T>(
    input: AuditRecordInput,
    work: (tx: AuditExecutor) => Promise<T>,
  ): Promise<{ result: T; audit: AuditRow }> {
    return withTransaction(async (tx) => {
      const result = await work(tx);
      const audit = await auditService.record(input, tx);
      return { result, audit };
    });
  },
};

function normalizeMetadata(
  action: string,
  metadata: unknown,
): Record<string, unknown> {
  if (metadata === undefined) {
    return {};
  }
  if (!isPlainObject(metadata)) {
    throw new AuditValidationError("Metadata audit harus berupa objek biasa.");
  }

  assertSupportedMetadata(metadata);
  assertMetadataBytes(metadata);
  assertMetadataShape(metadata, [], 0);

  const allowed = METADATA_ALLOWLIST[action] ?? [];
  for (const key of Object.keys(metadata)) {
    if (!allowed.includes(key) || isSensitiveFieldName(key)) {
      throw new AuditValidationError(
        "Metadata audit tidak boleh memuat token, kredensial, atau isi pesan.",
      );
    }
    assertSafeMetadataValue(metadata[key]);
    assertFieldFormat(key, metadata[key]);
  }
  return metadata;
}

function assertFieldFormat(key: string, value: unknown): void {
  if (key === "channel") {
    if (typeof value !== "string" || !CHANNELS.has(value)) {
      throw new AuditValidationError(
        "Metadata audit tidak boleh memuat token, kredensial, atau isi pesan.",
      );
    }
    return;
  }

  if (key === "from" || key === "to") {
    if (typeof value === "string" && ROLES.has(value)) {
      return;
    }
    throw new AuditValidationError(
      "Metadata audit tidak boleh memuat token, kredensial, atau isi pesan.",
    );
  }
}

function assertSupportedMetadata(root: unknown): void {
  const stack: Array<{ value: unknown; depth: number; exit?: boolean }> = [
    { value: root, depth: 0 },
  ];
  const visiting = new Set<object>();

  while (stack.length > 0) {
    const current = stack.pop();
    if (!current) {
      break;
    }
    const { value, depth } = current;
    if (current.exit) {
      if (value && typeof value === "object") {
        visiting.delete(value);
      }
      continue;
    }
    if (typeof value === "bigint") {
      throw new AuditValidationError(
        "Metadata audit tidak mendukung tipe bigint.",
      );
    }
    if (value === null || typeof value !== "object") {
      continue;
    }
    if (depth > MAX_METADATA_DEPTH) {
      throw new AuditValidationError("Metadata audit terlalu dalam.");
    }
    if (visiting.has(value)) {
      throw new AuditValidationError("Metadata audit tidak boleh circular.");
    }
    visiting.add(value);
    stack.push({ value, depth, exit: true });
    if (Array.isArray(value)) {
      for (const item of value) {
        stack.push({ value: item, depth: depth + 1 });
      }
      continue;
    }
    for (const key of Object.keys(value)) {
      stack.push({
        value: (value as Record<string, unknown>)[key],
        depth: depth + 1,
      });
    }
  }
}

function assertMetadataBytes(value: unknown): void {
  try {
    if (JSON.stringify(value).length > MAX_METADATA_BYTES) {
      throw new AuditValidationError("Metadata audit terlalu besar.");
    }
  } catch (error) {
    if (error instanceof AuditValidationError) {
      throw error;
    }
    throw new AuditValidationError("Metadata audit tidak boleh circular.");
  }
}

function assertMetadataShape(
  value: unknown,
  ancestors: object[],
  depth: number,
): void {
  if (depth > MAX_METADATA_DEPTH) {
    throw new AuditValidationError("Metadata audit terlalu dalam.");
  }
  if (value === null || typeof value !== "object") {
    return;
  }
  if (ancestors.includes(value)) {
    throw new AuditValidationError("Metadata audit tidak boleh circular.");
  }

  const next = [...ancestors, value];
  if (Array.isArray(value)) {
    if (value.length > MAX_METADATA_KEYS) {
      throw new AuditValidationError("Metadata audit terlalu besar.");
    }
    for (const item of value) {
      assertMetadataShape(item, next, depth + 1);
    }
    return;
  }

  const keys = Object.keys(value);
  if (keys.length > MAX_METADATA_KEYS) {
    throw new AuditValidationError("Metadata audit terlalu besar.");
  }
  for (const key of keys) {
    assertMetadataShape(
      (value as Record<string, unknown>)[key],
      next,
      depth + 1,
    );
  }

  try {
    if (JSON.stringify(value).length > MAX_METADATA_BYTES) {
      throw new AuditValidationError("Metadata audit terlalu besar.");
    }
  } catch (error) {
    if (error instanceof AuditValidationError) {
      throw error;
    }
    throw new AuditValidationError("Metadata audit tidak boleh circular.");
  }
}

function assertSafeMetadataValue(value: unknown): void {
  if (value === null || value === undefined) {
    return;
  }
  if (typeof value === "string") {
    if (
      textContainsSensitiveData(value) ||
      redactValue(value, { truncate: false }) !== value
    ) {
      throw new AuditValidationError(
        "Metadata audit tidak boleh memuat token, kredensial, atau isi pesan.",
      );
    }
    return;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return;
  }
  if (!isPlainObject(value) && !Array.isArray(value)) {
    throw new AuditValidationError("Metadata audit harus berupa objek biasa.");
  }

  const redacted = redactValue(value, { truncate: false });
  if (JSON.stringify(redacted) !== JSON.stringify(value)) {
    throw new AuditValidationError(
      "Metadata audit tidak boleh memuat token, kredensial, atau isi pesan.",
    );
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
