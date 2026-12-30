# Platform Event Komunitas Indonesia

Proyek portofolio open source untuk membantu komunitas Indonesia mengelola event. Repository ini memakai Next.js App Router, TypeScript, PostgreSQL, dan Drizzle. Saat ini fondasi yang sudah ada: halaman awal, struktur folder, lint, test, CI, database lokal, migration, logger aman, audit log, rate limiting dasar, health check, penanda demo, adapter email SMTP/Resend/simulasi, serta antrean job PostgreSQL dan transactional outbox.

Dokumen produk dan arsitektur ada di folder [`docs/`](docs/).

## Prasyarat

- **Node.js** sesuai [`.nvmrc`](.nvmrc) (saat ini Node.js 22). Versi yang didukung: `^22.12.0 || ^24.0.0 || >=26.0.0`. Cek dengan `node -v`.
- Jika memakai [nvm](https://github.com/nvm-sh/nvm):

  ```bash
  nvm install
  nvm use
  ```

- **npm** (sudah ikut terpasang bersama Node.js). Versi yang dipakai proyek tercatat di field `packageManager` pada `package.json`. Cek dengan `npm -v`.
- **Docker** dan **Docker Compose**, untuk PostgreSQL dan Mailpit di komputer sendiri.
- Git

Layanan berbayar **tidak dipakai**. Deploy awal ke Vercel Hobby dan Supabase Free dijelaskan di [`docs/deploy-vercel-supabase.md`](docs/deploy-vercel-supabase.md). Jika demo bermasalah, lihat [`docs/runbook.md`](docs/runbook.md).

## Apa itu migration, dan mengapa Drizzle?

Database menyimpan data dalam tabel. Saat aplikasi berkembang, bentuk tabel ikut berubah: ada kolom baru, tabel baru, atau aturan baru.

**Migration** adalah catatan perubahan itu dalam file. Setiap file dijalankan berurutan. Dengan begitu, database kosong di komputer Anda, di CI, atau nanti di server dapat dibentuk ulang dengan hasil yang sama.

Kita memakai **Drizzle** karena:

- Perubahan ditulis sebagai file SQL di folder `drizzle/`, jadi mudah dibaca.
- Perintahnya dekat dengan SQL PostgreSQL, termasuk kunci baris dan index khusus yang akan dipakai fitur tiket dan pembayaran.
- Setiap modul nanti memiliki tabelnya sendiri. Migration menjaga agar perubahan itu tercatat dan tidak dikerjakan manual di database.

Jangan mengubah tabel langsung lewat aplikasi database. Tambah atau ubah schema TypeScript, buat migration baru, lalu jalankan `npm run db:migrate`.

## Cara menjalankan di komputer sendiri

1. Clone repository, lalu masuk ke foldernya.

2. Salin file contoh environment:

   ```bash
   cp .env.example .env.local
   cp .env.example .env
   ```

   File `.env.local` dipakai aplikasi. File `.env` dibaca Docker Compose. `POSTGRES_PASSWORD` wajib diisi di `.env`. Keduanya hanya untuk komputer Anda. Jangan di-commit.

   Ganti password database dan isi secret dengan nilai acak. Placeholder seperti `ganti-dengan-string-acak-minimal-32-karakter` ditolak saat aplikasi mulai. Contoh membuat secret:

   ```bash
   openssl rand -hex 32
   ```

   Jika Anda mengganti `POSTGRES_PASSWORD`, samakan juga password di `DATABASE_URL`, `DIRECT_DATABASE_URL`, dan `TEST_DATABASE_URL`.

   `sslmode` di URL database peka huruf besar-kecil. Host lokal (`localhost`, `127.0.0.1`, atau `db`) boleh tanpa TLS. Host lain, termasuk Supabase dan nama dengan titik di akhir seperti `xxx.supabase.co.`, wajib `sslmode=verify-full` atau `sslmode=verify-ca`. Mode `prefer` dan `allow` ditolak karena dapat mengirim data awal tanpa enkripsi. Mode `require` tidak dipakai untuk host remote karena tidak memverifikasi sertifikat. Jangan set `PGSSLMODE`, dan jangan taruh parameter `ssl` atau `sslrootcert` di URL.

   Untuk TLS terverifikasi ke Supabase atau server lain, unduh sertifikat CA dari dashboard, simpan di luar git, lalu isi salah satu: `DATABASE_CA_CERT` (isi PEM) atau `DATABASE_CA_CERT_PATH` (path file). Jika path tidak bisa dibaca, aplikasi menolak mulai. Aktifkan juga **Enforce SSL** di pengaturan database Supabase.

3. Install dependency dari lockfile:

   ```bash
   npm ci
   ```

4. Nyalakan PostgreSQL dan Mailpit:

   ```bash
   docker compose up -d --wait
   ```

   Port database dan Mailpit hanya terbuka di `127.0.0.1`, jadi hanya komputer Anda yang bisa mengaksesnya. Jika port 5432, 1025, atau 8025 sudah dipakai, ubah `POSTGRES_PORT`, `MAILPIT_SMTP_PORT`, atau `MAILPIT_UI_PORT` di `.env`, lalu samakan URL database bila port Postgres berubah.

   Tunggu sampai keduanya sehat:

   ```bash
   docker compose ps
   ```

   Database siap jika service `db` berstatus healthy. Cek koneksi:

   ```bash
   docker compose exec db pg_isready -U platform -d platform_event
   ```

5. Jalankan migration pada database kosong:

   ```bash
   npm run db:migrate
   ```

   Untuk database test, pakai perintah ini. Skrip membaca `.env.local` sendiri, lalu membuat database test jika belum ada:

   ```bash
   npm run db:migrate:test
   ```

   Perintah ini membaca file di folder `drizzle/` dan mencatat migration yang sudah jalan. Aman diulang: migration yang sudah diterapkan tidak dijalankan dua kali.

6. Jalankan server pengembangan:

   ```bash
   npm run dev
   ```

7. Buka [http://localhost:3000](http://localhost:3000). Halaman awal berbahasa Indonesia akan tampil.

   Jika environment wajib kosong atau salah, aplikasi menolak mulai dan hanya menyebut **nama** variabel yang bermasalah. Nilai secret tidak dicetak.

## Email lokal dengan Mailpit

Mailpit adalah penangkap email lokal. Email uji tidak dikirim ke internet.

- Antarmuka web: [http://localhost:8025](http://localhost:8025)
- SMTP lokal: `localhost` port `1025`

`.env.example` sudah menyetel `EMAIL_PROVIDER=smtp`, `EMAIL_FROM`, `SMTP_HOST=localhost`, dan `SMTP_PORT=1025`. Setelah Mailpit menyala, kirim email uji dari terminal:

```bash
npm run email:test -- --to=peserta.uji@example.test
```

Buka http://localhost:8025. Email uji dari `ticket_confirmation` harus muncul di Mailpit dan tidak dikirim ke internet.

Jika `EMAIL_PROVIDER=simulated`, email tidak dikirim ke mana pun. Penerima disamarkan dan tautan hanya terlihat di lingkungan lokal atau pratinjau demo berdata fiktif yang secara eksplisit mengaktifkan `EMAIL_SIMULATION_SHOW_LINKS=true`. Di demo publik, tautan simulasi disembunyikan.

## Adapter email (SMTP, Resend, simulasi)

Provider dipilih lewat `EMAIL_PROVIDER` tanpa mengubah pemanggil:

| Nilai       | Kegunaan                               | Konfigurasi wajib                                                                                                         |
| ----------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `smtp`      | Mailpit lokal atau server SMTP         | `SMTP_HOST`, `SMTP_PORT`; kredensial opsional `SMTP_USER`/`SMTP_PASSWORD` (wajib berpasangan, butuh TLS untuk host lokal) |
| `resend`    | Demo publik untuk pengguna non-demo    | `RESEND_API_KEY`, `EMAIL_FROM` dari domain terverifikasi                                                                  |
| `simulated` | Default aman untuk test/demo komunitas | Tidak ada                                                                                                                 |

Jika `EMAIL_PROVIDER` kosong, nilai default adalah `simulated`. Untuk SMTP remote, koneksi wajib memakai TLS (`SMTP_SECURE=true` untuk TLS langsung, atau STARTTLS untuk port lain).

Kode adapter ada di `src/adapters/email/`. Provider Resend mengembalikan status `failed` bila kuota/rate limit habis, mencatat kegagalan tanpa data pribadi, dan **tidak** mengalihkannya diam-diam ke simulasi. Pengalihan ke simulasi untuk pesan non-kritis dapat dilakukan pemanggil di story berikutnya; magic link non-demo tidak boleh dialihkan.

Resend Free dibatasi sekitar 100 email per hari. Untuk mengirim ke penerima di luar akun pemilik, Resend memerlukan domain pengirim yang sudah terverifikasi. Periksa dashboard Resend sebelum mengisi kredensial di Vercel.

Template email yang tersedia: `magic_link`, `step_up`, `invitation`, `ticket_confirmation`, `ticket_resend`, `online_event_reminder`, `event_updated`, dan `event_cancelled`. Variabel wajibnya: `link` untuk magic link/step-up/invitation, `communityName` untuk invitation, `eventName` dan `ticketUrl` untuk tiket/pengingat, serta `eventName` untuk perubahan/pembatalan event. Variabel opsional antara lain `recipientName`, `eventDate`, `eventLocation`, `eventUrl`, `action`, `inviterName`, `changes`, dan `refundStatus`. Semua variabel di-escape sebelum masuk HTML dan tautan wajib `http`/`https`.

## Logger, audit log, dan rate limit

Logger di `src/lib/logger.ts` menulis satu objek JSON per baris. Email, token, signature, cookie, dan kredensial dibuang sebelum ditulis. Jika perlu korelasi, yang dicatat adalah hash email atau ID internal.

Aksi sensitif dicatat lewat `auditService.record()` di `src/modules/audit/service.ts`. Tabel `audit_logs` hanya bisa ditambah. Database menolak `UPDATE` dan `DELETE` lewat trigger.

Pembatas percobaan ada di `src/lib/rate-limit.ts` dan tabel `rate_limits`. Penghitung disimpan di PostgreSQL, jadi beberapa instance memakai batas yang sama. Kunci email disimpan sebagai hash. Jika IP klien tidak valid, request yang memakai kunci IP ditolak; pemanggil tanpa IP tidak digabung ke satu ember bersama. Header `X-Forwarded-For` hanya dipercaya jika `TRUSTED_PROXY=true`.

Mutasi berbasis cookie diperiksa Origin-nya terhadap `APP_BASE_URL`. Pemeriksaan itu ada di `src/proxy.ts` dan helper `src/lib/origin-guard.ts`. Header `Host` dari klien tidak mengubah daftar Origin resmi.

Setelah menarik perubahan ini, jalankan `npm run db:migrate` dan `npm run db:migrate:test` lagi supaya tabel baru terbentuk.

## Health check, banner demo, dan header keamanan

`GET /api/health` memeriksa koneksi database. Database hidup menjawab 200. Database mati atau timeout menjawab 503. Respons hanya berisi `status` dan `database`, tanpa URL atau password. Header `Cache-Control: no-store` mencegah cache. Endpoint ini publik dan belum memiliki rate limit; gunakan untuk pengecekan manual, bukan polling dengan interval rapat.

Jika `APP_ENV=demo`, semua halaman menampilkan banner **Demo — tidak menerima uang sungguhan**. `PAYMENT_MODE` otomatis bernilai `sandbox` jika kosong; demo publik menolak `production` atau `live`.

Header `Content-Security-Policy`, `Referrer-Policy: no-referrer`, dan `X-Content-Type-Options: nosniff` dipasang di `next.config.ts`.

Migration ke Supabase dijalankan manual dari komputer sendiri. CI menolak migration ke database remote. `DIRECT_DATABASE_URL` hanya untuk migration manual dan tidak perlu diisi di Vercel.

## Antrean job dan transactional outbox

Migration `0004_jobs_outbox.sql` menambahkan tabel `jobs` dan `outbox_events` di PostgreSQL. RLS diaktifkan dan hak `anon`/`authenticated`/`PUBLIC` dicabut di migration yang sama.

- `enqueueJob()` memasukkan job baru. `dedupeKey` opsional mencegah job ganda.
- `runJobs()` mengambil job dengan `FOR UPDATE SKIP LOCKED`, memberi lock 2 menit, dan menjalankan handler berdasarkan `type`.
- Job yang gagal sementara di-retry dengan backoff `min(30 detik × 2^attempts, 1 jam) + jitter` (jitter 0–29 detik). Job pindah ke `dead` setelah mencapai `maxAttempts` (default 8) atau jika handler melempar `JobPermanentError`.
- Job `running` yang lock-nya kedaluwarsa diambil alih runner berikutnya. Jika percobaan sudah habis, job menjadi `dead`.
- Handler wajib idempotent karena job dapat dijalankan lebih dari sekali.
- `appendOutboxEvent(input, tx)` harus dipanggil dengan transaksi bisnis yang sama (`withTransaction`). Jika transaksi dibatalkan, event outbox ikut batal.
- `dispatchOutbox()` mengunci event yang belum diproses dengan `FOR UPDATE SKIP LOCKED`, memanggil handler dengan transaksi yang sama, lalu mengisi `processed_at`. Handler outbox harus idempotent dan tidak boleh memanggil layanan jaringan; panggilan jaringan dilakukan lewat job.

Payload job/outbox sebaiknya hanya memuat ID internal, bukan nama, email, nomor telepon, token, atau kredensial. Pesan error yang disimpan di `last_error` sudah disanitasi dan dipotong maksimal 1.000 karakter.

## Integration test

Unit test tidak membutuhkan database:

```bash
npm test
```

Integration test memakai `TEST_DATABASE_URL`, bukan database pengembangan. Nama database wajib memuat kata `test` dan host harus lokal. `APP_ENV` harus `test`. Jika `APP_ENV` berisi nilai lain, misalnya `local`, test ditolak.

```bash
docker compose up -d --wait
npm run db:migrate:test
APP_ENV=test npm run test:integration
```

## Perintah yang sering dipakai

| Perintah                                        | Fungsi                                               |
| ----------------------------------------------- | ---------------------------------------------------- |
| `docker compose up -d`                          | Menyalakan PostgreSQL (`db`) dan Mailpit             |
| `docker compose ps`                             | Melihat status service Docker                        |
| `docker compose down`                           | Menghentikan service Docker                          |
| `npm run db:migrate`                            | Menjalankan migration Drizzle                        |
| `npm run db:migrate:test`                       | Menyiapkan lalu migrasi database test                |
| `npm run db:generate`                           | Membuat file migration baru dari perubahan schema    |
| `npm run email:test -- --to=alamat@contoh.test` | Mengirim email uji lewat provider di `.env.local`    |
| `npm run dev`                                   | Menjalankan aplikasi di mode pengembangan            |
| `npm run lint`                                  | Memeriksa gaya kode dengan ESLint dan Prettier       |
| `npm run format`                                | Merapikan format file secara otomatis                |
| `npm run typecheck`                             | Memeriksa tipe TypeScript tanpa menghasilkan file JS |
| `npm test`                                      | Menjalankan unit test Vitest sekali                  |
| `npm run test:integration`                      | Menjalankan integration test ke PostgreSQL sungguhan |
| `npm run test:watch`                            | Menjalankan Vitest dan mengulang saat file berubah   |
| `npm run build`                                 | Membuat build production                             |
| `npm start`                                     | Menjalankan hasil build production                   |

CI GitHub Actions menjalankan install dari lockfile, lint, typecheck, unit test, migration pada PostgreSQL, integration test, cek drift migration, pemeriksaan secret, build, dan smoke test env tidak valid pada pull request serta push ke `main`.

## Fungsi folder tingkat atas

| Folder / file        | Fungsi                                                                                                                                                                                                                      |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/`           | Halaman dan Route Handler Next.js (App Router). Grup seperti `(public)` dan `(dashboard)` disiapkan untuk fitur berikutnya. Check-in ada di `src/app/check-in/`.                                                            |
| `src/modules/`       | Modul bisnis (identity, community, events, dan lainnya). Setiap modul punya `service.ts` (pintu publik) dan `repository.ts` (akses data modul itu). Modul lain hanya boleh memanggil `service.ts`. Aturan ini dicek ESLint. |
| `src/adapters/`      | Tempat adapter pembayaran, WhatsApp, email, dan penyimpanan file. Adapter email (SMTP, Resend, simulasi) sudah tersedia; adapter lain menyusul.                                                                             |
| `src/jobs/`          | Antrean job PostgreSQL (`runner.ts`, `queue.ts`) dan transactional outbox (`outbox-dispatcher.ts`).                                                                                                                         |
| `src/db/`            | Klien PostgreSQL, helper transaksi, dan schema gabungan untuk Drizzle.                                                                                                                                                      |
| `src/lib/`           | Helper bersama, termasuk validasi environment dengan Zod.                                                                                                                                                                   |
| `src/components/`    | Komponen UI bersama.                                                                                                                                                                                                        |
| `tests/`             | Unit test, integration test, e2e, dan fixture.                                                                                                                                                                              |
| `docs/`              | PRD, ARD, ADR, backlog, rencana sprint, panduan deploy, dan runbook.                                                                                                                                                        |
| `public/`            | File statis.                                                                                                                                                                                                                |
| `scripts/`           | Skrip migration, serta seed, reset demo, dan worker pada story berikutnya.                                                                                                                                                  |
| `drizzle/`           | File migration SQL dan catatan Drizzle.                                                                                                                                                                                     |
| `docker-compose.yml` | Service lokal `db` (PostgreSQL) dan `mailpit`.                                                                                                                                                                              |
| `.github/workflows/` | Workflow CI.                                                                                                                                                                                                                |
| `.env.example`       | Contoh variabel environment tanpa secret sungguhan.                                                                                                                                                                         |
| `.nvmrc`             | Versi Node.js yang dipakai pengembangan dan CI.                                                                                                                                                                             |
| `graphify-out/`      | Knowledge graph Graphify dari kode proyek: `graph.json`, `GRAPH_REPORT.md`, dan `graph.html`.                                                                                                                               |
| `.graphifyignore`    | Aturan file yang dilewati Graphify saat membangun graph.                                                                                                                                                                    |

## Graphify

Graphify memetakan kode repository ini menjadi knowledge graph yang bisa
dibaca manusia dan di-query. Hasilnya disimpan di folder `graphify-out/`:

- [`graphify-out/graph.json`](graphify-out/graph.json) — graph lengkap (node dan edge).
- [`graphify-out/GRAPH_REPORT.md`](graphify-out/GRAPH_REPORT.md) — ringkasan komunitas, god node, dan pertanyaan yang disarankan.
- [`graphify-out/graph.html`](graphify-out/graph.html) — tampilan interaktif; buka file ini di browser.

Graph saat ini dibangun dari kode saja (AST lokal, tanpa model bahasa).
Dokumen di `docs/` belum masuk graph karena ekstraksi semantik membutuhkan
kunci API atau model lokal. Cache dan file khusus mesin tidak di-commit.

Untuk membuat ulang graph dari akar repository:

```bash
python3 -m pip install graphifyy
GRAPHIFY_BACKEND=none graphify extract . --code-only
GRAPHIFY_BACKEND=none graphify cluster-only . --no-label
```

Paket PyPI-nya bernama `graphifyy` (dua huruf y). Perintah yang terpasang
adalah `graphify`. Setelah kode berubah, jalankan dua perintah `graphify` di
atas lagi, lalu commit perubahan di `graphify-out/`.

## Lisensi

MIT. Lihat [`LICENSE`](LICENSE).
