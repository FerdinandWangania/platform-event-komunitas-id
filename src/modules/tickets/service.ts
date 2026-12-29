/**
 * Interface publik modul tickets.
 * Ticket & Check-in — penerbitan tiket, kode QR, tautan tiket, validasi, pembatalan, dan audit check-in.
 *
 * Modul lain hanya boleh mengimpor file ini, bukan `repository.ts`.
 * Implementasi fitur ditambahkan pada story berikutnya.
 */
export const ticketsService = {
  moduleName: "tickets",
} as const;
