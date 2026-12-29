-- Migration awal US-002.
-- Menyiapkan ekstensi untuk UUID acak (konvensi ARD bagian 9.1).
-- Tabel domain belum dibuat di sini; story berikutnya menambahkannya
-- lewat migration masing-masing.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
