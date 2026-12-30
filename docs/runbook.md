# Runbook operasional demo

Panduan singkat jika demo publik bermasalah. Jangan menaruh password atau connection string di tiket, chat, atau commit.

## 1. Proyek Supabase dijeda

Paket Free menjeda proyek setelah sekitar 1 minggu tanpa aktivitas.

Tanda:

- Halaman Vercel terbuka, tetapi `/api/health` menjawab 503
- JSON health: `{"status":"degraded","database":"down"}`

Langkah:

1. Buka dashboard Supabase.
2. Jika proyek berstatus paused, pilih **Restore** atau **Resume**.
3. Tunggu sampai database siap.
4. Buka lagi `/api/health`. Harus 200 dan `database: up`.
5. Buka halaman awal. Banner demo harus tetap tampil.

Health check tidak menyimpan cache. Setelah database hidup, request berikutnya langsung membaca kondisi baru.

## 2. Menjalankan ulang migration

Migration dijalankan **manual dari komputer Anda**, bukan dari CI dan bukan dari build Vercel.

1. Pastikan proyek Supabase tidak dijeda.
2. Di komputer, isi `DIRECT_DATABASE_URL` dengan koneksi langsung atau session pooler, plus `sslmode=verify-full`.
3. Isi `DATABASE_CA_CERT` atau `DATABASE_CA_CERT_PATH`.
4. Jalankan:

```bash
npm run db:migrate
```

5. Jika perintah menulis `Migration selesai.`, buka `/api/health` lagi.

Jangan memakai URL pooler transaksi (port 6543) untuk migration.

Jika CI atau Vercel mencoba migration ke host remote, proses itu ditolak. Itu disengaja.

## 3. Mengembalikan deploy Vercel yang rusak

Jika deploy baru membuat halaman error:

1. Buka proyek di Vercel.
2. Masuk ke **Deployments**.
3. Cari deploy sebelumnya yang masih sehat.
4. Pilih **Promote to Production** atau **Rollback** pada deploy itu.
5. Buka URL production dan `/api/health`.

Rollback Vercel hanya mengembalikan kode aplikasi. Rollback itu **tidak** membatalkan migration database. Jika migration baru merusak data, pulihkan database dari backup manual Supabase, atau buat ulang schema dengan migration pada database kosong lalu seed saat seed sudah tersedia.

## 4. Health check

- Database hidup: HTTP 200, `status=ok`, `database=up`
- Database mati atau timeout: HTTP 503, `status=degraded`, `database=down`
- Header: `Cache-Control: no-store`
- Respons tidak boleh memuat URL database, host, password, atau stack trace

Timeout query sekitar 2,5 detik, di bawah batas durasi fungsi Vercel.

Endpoint ini publik dan belum memiliki rate limit. Setiap panggilan membuka koneksi database singkat. Gunakan `/api/health` untuk pengecekan setelah restore atau migration, bukan polling dengan interval rapat, agar kuota koneksi paket gratis tidak cepat habis.

## 5. Email gagal atau tercatat simulasi

Tanda:

- Status pengiriman `failed` dengan kode `EMAIL_DAILY_LIMIT`, `EMAIL_RATE_LIMITED`, `RESEND_AUTH_FAILED`, atau kode SMTP.
- Email lokal tidak muncul di Mailpit.
- Email hanya tercatat sebagai `email_simulated`.

Langkah:

1. Pastikan `EMAIL_PROVIDER` di environment sudah benar: `smtp` untuk Mailpit lokal, `resend` untuk demo publik non-demo, atau `simulated` untuk test/demo komunitas.
2. Untuk lokal, pastikan Mailpit menyala dan `SMTP_HOST`/`SMTP_PORT` cocok. Uji dengan `npm run email:test -- --to=peserta.uji@example.test`.
3. Untuk Resend, periksa dashboard Resend: kuota harian, status domain, dan apakah `EMAIL_FROM` memakai domain terverifikasi. Jika domain belum terverifikasi, pengiriman ke penerima umum dapat ditolak.
4. Jika muncul `EMAIL_DAILY_LIMIT`, tunggu kuota harian reset atau gunakan provider simulated hanya untuk pesan non-kritis. Magic link pengguna non-demo **tidak boleh** dialihkan diam-diam ke simulasi; kegagalannya harus terlihat.
5. Jangan mengaktifkan `EMAIL_SIMULATION_SHOW_LINKS=true` di demo publik. Opsi itu hanya untuk lokal atau pratinjau demo berdata fiktif.

Log kegagalan hanya memuat provider, template, kode error, dan hash email; password, API key, alamat penerima lengkap, dan tautan token tidak boleh muncul.

## 6. Job macet atau outbox tidak diproses

Tanda:

- Job berstatus `dead` di tabel `jobs`.
- Job `running` terlalu lama dengan `locked_until` sudah lewat.
- `outbox_events` tetap memiliki `processed_at` null.

Langkah:

1. Periksa `jobs` berdasarkan `status`, `type`, `attempts`, `run_at`, dan `last_error`. Jangan menyalin payload atau pesan error yang memuat data pribadi ke tiket publik.
2. Job `running` yang lock-nya kedaluwarsa akan diproses ulang otomatis oleh runner berikutnya. Job yang sudah mencapai `max_attempts` dipindahkan ke `dead`.
3. Job `dead` karena error permanen harus diperbaiki penyebabnya dulu (misalnya konfigurasi provider atau handler tidak terdaftar), lalu jalankan ulang secara manual oleh pemilik proyek.
4. Outbox yang gagal diproses tetap memiliki `processed_at` null dan akan dicoba lagi saat dispatcher berikutnya dijalankan. Handler outbox harus idempotent dan tidak melakukan panggilan jaringan.
5. Setelah migration `0004_jobs_outbox.sql` masuk ke Supabase, pastikan tabel `jobs` dan `outbox_events` ada serta RLS aktif dan hak `anon`/`authenticated`/`PUBLIC` dicabut.

## 7. Yang tidak boleh dilakukan

- Jangan commit file `.env`, `.env.local`, atau folder `.vercel`
- Jangan menaruh secret di `NEXT_PUBLIC_`
- Jangan memakai kredensial pembayaran production di demo
- Jangan menjalankan tes destruktif ke Supabase dari GitHub Actions
