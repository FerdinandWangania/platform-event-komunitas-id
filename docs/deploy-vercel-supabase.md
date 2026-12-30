# Panduan deploy awal: Vercel Hobby dan Supabase Free

Panduan ini untuk Dinand. Ikuti langkahnya pelan-pelan. Semua layanan di sini memakai paket gratis. Jangan upgrade ke paket berbayar.

Agen yang menulis kode **tidak bisa** membuat akun Vercel atau Supabase. Bagian itu harus Anda kerjakan sendiri.

## Apa yang akan Anda dapat

- Aplikasi terbuka di alamat `https://nama-proyek.vercel.app`
- Database PostgreSQL di Supabase
- Health check di `/api/health`
- Banner **Demo — tidak menerima uang sungguhan** jika `APP_ENV=demo`

## 1. Buat akun gratis

1. Buka [https://supabase.com](https://supabase.com) dan daftar. Pakai paket **Free**.
2. Buka [https://vercel.com](https://vercel.com) dan daftar. Pakai paket **Hobby**.
3. Hubungkan Vercel ke akun GitHub yang berisi repository ini.

Jangan isi kartu kredit jika tidak diminta. Jika suatu layar meminta upgrade, batalkan.

## 2. Buat proyek Supabase

1. Di dashboard Supabase, pilih **New project**.
2. Isi nama proyek, misalnya `platform-event-demo`.
3. Buat password database yang panjang. Simpan di pengelola password. Jangan taruh di chat, README, atau Git.
4. Pilih region yang dekat, misalnya Singapore.
5. Tunggu sampai proyek selesai dibuat.

### Ambil dua jenis URL database

Supabase memberi beberapa connection string. Pakai yang berbeda untuk tugas yang berbeda.

| Dipakai untuk | Nama env | Jenis koneksi | Port |
| --- | --- | --- | --- |
| Aplikasi di Vercel | `DATABASE_URL` | Pooler transaksi | `6543` |
| Migration dari komputer Anda | `DIRECT_DATABASE_URL` | Koneksi langsung, atau session pooler jika koneksi langsung gagal | `5432` |

Jangan pakai pooler transaksi untuk migration. Pooler transaksi tidak mendukung semua perintah yang dibutuhkan migration.

Tambahkan `?sslmode=verify-full` di akhir kedua URL. Jangan pakai `prefer`, `allow`, atau `require`.

Aktifkan **Enforce SSL** di pengaturan database Supabase.

### Sertifikat CA

1. Di dashboard Supabase, unduh sertifikat CA database.
2. Simpan file itu di komputer Anda, **di luar** folder git.
3. Untuk Vercel, salin isi file PEM ke env `DATABASE_CA_CERT`. Ganti baris baru dengan `\n` jika perlu.
4. Jangan isi `DATABASE_CA_CERT` dan `DATABASE_CA_CERT_PATH` sekaligus.

Tanpa CA, koneksi TLS terverifikasi ke Supabase akan gagal.

## 3. Siapkan environment di komputer sendiri

Salin `.env.example` seperti biasa. Untuk migration ke Supabase, isi sementara:

- `APP_ENV=local` boleh untuk uji lokal
- `DIRECT_DATABASE_URL` = URL langsung Supabase + `sslmode=verify-full`
- `DATABASE_CA_CERT_PATH` = path file CA di komputer Anda

Lalu jalankan:

```bash
npm run db:migrate
```

Perintah ini hanya boleh dijalankan dari komputer Anda. Jangan menaruh langkah migration di GitHub Actions atau di build Vercel. CI menolak migration ke host remote.

Setelah migration, buka SQL editor Supabase dan pastikan tabel `audit_logs`, `rate_limits`, `jobs`, serta `outbox_events` ada. Untuk deployment yang sudah berjalan, jalankan ulang `npm run db:migrate` dari komputer setelah menarik `main` terbaru agar migration `0004_jobs_outbox.sql` ikut masuk.

## 4. Buat proyek Vercel

1. Di Vercel, pilih **Add New Project**.
2. Import repository GitHub ini.
3. Framework: Next.js. Biarkan perintah build default (`npm run build`). Jangan menambah `npm run db:migrate` ke build.
4. Node.js: 22.

### Environment variables

Isi **nama** berikut di Vercel. Jangan menaruh nilainya di repository.

Wajib:

- `APP_ENV` = `demo`
- `APP_BASE_URL` = `https://nama-proyek.vercel.app`
- `DATABASE_URL` = URL pooler transaksi Supabase, port 6543, plus `sslmode=verify-full`
- `DATABASE_CA_CERT` = isi PEM sertifikat CA
- `SESSION_SECRET`
- `TOKEN_ENCRYPTION_KEY`
- `CREDENTIALS_ENCRYPTION_KEY`
- `JOB_RUNNER_SECRET`
- `TRUSTED_PROXY` = `true`
- `TRUSTED_PROXY_HOPS` = `1`

Opsional:

- `PAYMENT_MODE` = `sandbox` (jika kosong, otomatis `sandbox`; nilai `production` atau `live` ditolak di mode demo)
- `LOG_LEVEL` = `info`
- `DATABASE_POOL_MAX` = `3`

Jangan isi `DIRECT_DATABASE_URL` di Vercel. Variabel itu hanya untuk migration manual dari komputer Anda. Aplikasi di Vercel tidak menjalankan migration, jadi tidak perlu memegang kredensial koneksi langsung.

### Email Resend (US-004)

Jika fitur email untuk pengunjung non-demo mulai dipakai, tambahkan env berikut di Vercel:

- `EMAIL_PROVIDER` = `resend`
- `RESEND_API_KEY` = API key dari dashboard Resend
- `EMAIL_FROM` = alamat pengirim dari domain yang sudah terverifikasi di Resend, misalnya `Platform Event Komunitas <no-reply@domain-anda.example>`

Jika ketiganya belum diisi, aplikasi memakai provider `simulated` secara default. Jangan mengisi `EMAIL_SIMULATION_SHOW_LINKS=true` di demo publik; opsi itu hanya untuk lokal atau pratinjau demo berdata fiktif.

Resend Free dibatasi sekitar 100 email per hari. Untuk mengirim ke penerima di luar akun pemilik, domain pengirim harus terverifikasi di Resend. Jika kuota habis, pengiriman mengembalikan kegagalan dan tidak dialihkan diam-diam ke simulasi.

Buat secret dengan:

```bash
openssl rand -hex 32
```

Jangan memakai nilai contoh dari `.env.example`. Aplikasi menolak placeholder.

### Mengapa `TRUSTED_PROXY=true` dan `TRUSTED_PROXY_HOPS=1` di Vercel

Rate limit memakai IP pengunjung. Di Vercel, request selalu lewat proxy Vercel. Vercel menimpa header `X-Forwarded-For` dengan IP klien, jadi klien tidak bisa memalsukan IP itu.

- `TRUSTED_PROXY=true` artinya aplikasi boleh membaca `X-Forwarded-For`.
- `TRUSTED_PROXY_HOPS=1` artinya ada satu proxy tepercaya di depan aplikasi, yaitu Vercel. IP diambil dari entri paling kanan.

Di komputer sendiri, biarkan `TRUSTED_PROXY=false`. Tidak ada proxy Vercel di lokal.

`SESSION_SECRET` wajib karena dipakai sebagai pepper hash. Secret lain juga wajib minimal 32 karakter.

### Preview dan production

- **Production**: branch `main`. Env production hanya untuk demo publik.
- **Preview**: deploy dari pull request di repository yang sama. Boleh memakai database yang sama untuk uji awal, atau database terpisah jika nanti diperlukan.
- Pull request dari **fork** tidak boleh mendapat secret. Di Vercel, jangan aktifkan pengiriman env ke fork. Fork tidak boleh melihat `DATABASE_URL` atau secret lain.

Jangan taruh secret di variabel yang namanya diawali `NEXT_PUBLIC_`. Nama itu ikut terkirim ke browser.

## 5. Deploy

1. Merge atau push ke `main` setelah PR ini diterima.
2. Tunggu Vercel selesai build.
3. Buka URL `https://nama-proyek.vercel.app`. Browser harus memakai HTTPS. Jika Anda membuka `http://`, Vercel mengalihkan ke HTTPS.

## 6. Cara memastikan deploy berhasil

1. Buka halaman awal. Harus berbahasa Indonesia.
2. Pastikan banner **Demo — tidak menerima uang sungguhan** terlihat.
3. Buka `/api/health`. Jika database hidup, status HTTP 200 dan JSON `{"status":"ok","database":"up"}`.
4. Jika Supabase dijeda, `/api/health` harus 503 dan `database` bernilai `down`.
5. Kirim 10–20 kali buka halaman dan health check. Jika koneksi pooler salah, biasanya muncul error setelah beberapa request.
6. Di Vercel, buka daftar environment. Pastikan tidak ada secret di repository GitHub.
7. Ingat bahwa `/api/health` bersifat publik dan belum memiliki rate limit. Setiap panggilan membuka koneksi database singkat. Gunakan untuk pengecekan manual, bukan polling dengan interval rapat.

## Role database

Pada US-006, aplikasi **belum** memakai role database terpisah. Aplikasi masih memakai role pemilik proyek Supabase, sama seperti migration.

Alasannya: tabel `audit_logs` dan `rate_limits` menyalakan RLS tanpa policy. Role yang bukan pemilik akan tertahan. Memisah role tanpa policy akan membuat aplikasi gagal menulis audit dan rate limit.

Yang sudah dikerjakan sekarang:

- RLS tetap aktif pada `audit_logs`, `rate_limits`, `jobs`, dan `outbox_events`
- Hak `anon`, `authenticated`, dan `PUBLIC` dicabut lewat migration `0001`, `0003`, dan `0004`
- Data API Supabase tidak boleh membaca tabel-tabel itu

Pemisahan role aplikasi dilakukan nanti, dan policy RLS wajib ikut pada saat itu.

## Yang dicek otomatis, dan yang harus Anda cek sendiri

Otomatis di CI: validasi env demo (termasuk default `PAYMENT_MODE=sandbox`), health check, banner, header keamanan, penolakan secret `NEXT_PUBLIC_`, larangan migration remote, RLS dan pencabutan hak Data API pada database baru, serta pengiriman email SMTP ke Mailpit.

Harus Anda cek manual: akun Vercel/Supabase, isi env di hosting, HTTPS, migration ke Supabase, uji 10–20 request, tampilan banner di HP dan desktop, serta Data API anon.
