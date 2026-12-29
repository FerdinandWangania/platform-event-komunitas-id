/**
 * Interface publik modul audit.
 * Audit Log — catatan append-only untuk aksi sensitif.
 *
 * Modul lain hanya boleh mengimpor file ini, bukan `repository.ts`.
 * Implementasi fitur ditambahkan pada story berikutnya.
 */
export const auditService = {
  moduleName: "audit",
} as const;
