/**
 * Interface publik modul payments.
 * Payment — payment, status pembayaran, webhook, refund, dan rekonsiliasi.
 *
 * Modul lain hanya boleh mengimpor file ini, bukan `repository.ts`.
 * Implementasi fitur ditambahkan pada story berikutnya.
 */
export const paymentsService = {
  moduleName: "payments",
} as const;
