/**
 * Interface publik modul events.
 * Events & Ticket Types — event, jadwal, lokasi, publikasi, pembatalan, tipe tiket, kuota, dan reservasi kuota.
 *
 * Modul lain hanya boleh mengimpor file ini, bukan `repository.ts`.
 * Implementasi fitur ditambahkan pada story berikutnya.
 */
export const eventsService = {
  moduleName: "events",
} as const;
