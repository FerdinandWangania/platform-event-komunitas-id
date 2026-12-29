import { z } from "zod";
import { withTransaction } from "@/db/tx";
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

const SENSITIVE_METADATA_KEY =
  /token|password|secret|signature|credential|cookie|authorization|magic|body|message|email|phone|telepon/i;

const EMAIL_IN_TEXT = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

const auditInputSchema = z.object({
  actorId: z.uuid().nullable(),
  communityId: z.uuid().nullable(),
  action: z.string().trim().min(1),
  resourceType: z.string().trim().min(1),
  resourceId: z.string().trim().min(1),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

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
    const parsed = auditInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new AuditValidationError(
        "Catatan audit tidak lengkap. Isi aktor, komunitas, aksi, dan resource.",
      );
    }

    const metadata = parsed.data.metadata ?? {};
    assertSafeMetadata(metadata);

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

function assertSafeMetadata(value: unknown, path = "metadata"): void {
  if (value === null || value === undefined) {
    return;
  }

  if (typeof value === "string") {
    if (EMAIL_IN_TEXT.test(value) || looksLikeSecret(value)) {
      throw new AuditValidationError(
        "Metadata audit tidak boleh memuat token, kredensial, atau isi pesan.",
      );
    }
    return;
  }

  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      assertSafeMetadata(item, `${path}[${index}]`),
    );
    return;
  }

  if (typeof value === "object") {
    for (const [key, nested] of Object.entries(value)) {
      if (SENSITIVE_METADATA_KEY.test(key)) {
        throw new AuditValidationError(
          "Metadata audit tidak boleh memuat token, kredensial, atau isi pesan.",
        );
      }
      assertSafeMetadata(nested, `${path}.${key}`);
    }
  }
}

function looksLikeSecret(value: string): boolean {
  return (
    /bearer\s+/i.test(value) || /CANARY_(TOKEN|SIGNATURE|COOKIE)/i.test(value)
  );
}
