/**
 * Schema gabungan untuk Drizzle Kit.
 *
 * Setiap modul mengekspor tabel miliknya (biasanya dari folder modul), lalu
 * file ini hanya mengumpulkan ekspor itu. Modul lain tidak boleh menulis ke
 * tabel yang bukan miliknya.
 *
 * US-002 belum membuat tabel domain. Tabel awal story ini adalah infrastruktur
 * migration Drizzle (`drizzle.__drizzle_migrations`). Tabel berikutnya
 * ditambahkan lewat migration pada story masing-masing.
 */
export {};
