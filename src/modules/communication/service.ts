/**
 * Interface publik modul communication.
 * Communication — persetujuan WhatsApp, template, pengingat, serta pengiriman WhatsApp dan email.
 *
 * Modul lain hanya boleh mengimpor file ini, bukan `repository.ts`.
 * Implementasi fitur ditambahkan pada story berikutnya.
 */
export const communicationService = {
  moduleName: "communication",
} as const;
