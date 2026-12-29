/**
 * Interface publik modul identity.
 * Identity & Access — pengguna, magic link, sesi, verifikasi ulang, undangan, login demo.
 *
 * Modul lain hanya boleh mengimpor file ini, bukan `repository.ts`.
 * Implementasi fitur ditambahkan pada story berikutnya.
 */
export const identityService = {
  moduleName: "identity",
} as const;
