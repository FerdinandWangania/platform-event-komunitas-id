# ARD-001: Architecture Requirements & Design Document — Platform Event Komunitas Indonesia

- **Status:** Draft
- **Versi:** 0.2
- **Tanggal:** 2026-12-30
- **Nama produk:** Platform Event Komunitas — nama kerja
- **Ruang lingkup:** Arsitektur MVP demo open source untuk portofolio GitHub, dengan pembayaran sandbox, tanpa uang sungguhan, dan tanpa biaya operasional
- **Dokumen terkait:**
  - [PRD-001 v0.2: MVP Platform Event untuk Komunitas Indonesia](PRD-001-mvp-platform-event-komunitas-indonesia-v0.2.md) — sumber kebenaran kebutuhan
  - [ADR-001: Arsitektur Awal Platform Event](ADR-001-platform-event-komunitas-indonesia-v0.2.md) — keputusan arsitektur awal (ditulis saat rencana masih private beta dengan pembayaran production)

## Riwayat perubahan

| Versi | Tanggal | Perubahan |
| --- | --- | --- |
| 0.1 | 2026-12-30 | Draft awal ARD berdasarkan PRD v0.2 dan ADR-001. |
| 0.2 | 2026-12-30 | Perintah package manager diselaraskan ke npm; referensi ADR di bagian 21 dan header Dokumen terkait menunjuk ke ADR-001 v0.2; Node.js 22 LTS ditetapkan sebagai baseline; Tailwind CSS ditegaskan sebagai pilihan styling UI. |

> **Catatan pembacaan:** keputusan yang belum ditetapkan oleh PRD v0.2 atau ADR-001 ditandai **[Keputusan ARD]** beserta alasan singkat dan alternatifnya. Keputusan seperti ini perlu dikonfirmasi owner dan sebaiknya dicatat sebagai ADR lanjutan (lihat bagian 20).

---

## 1. Ringkasan

ARD ini menerjemahkan kebutuhan PRD v0.2 menjadi rancangan arsitektur yang dapat dikerjakan oleh Frontend, Backend, QA, dan Security. Arsitektur mengikuti keputusan inti ADR-001 yang masih berlaku: **modular monolith**, **PostgreSQL** sebagai sumber kebenaran, **durable job queue**, **transactional outbox**, **durable inbox** untuk webhook, **adapter** provider, **PWA online-first**, dan **analytics read model**.

Perubahan arah pada PRD v0.2 (dari private beta dengan pembayaran production menjadi demo portofolio open source tanpa biaya) membuat beberapa keputusan ADR-001 tidak lagi berlaku, terutama model settlement ke akun organizer, paket langganan Pro, dan asumsi worker yang selalu berjalan. ARD ini menyesuaikan hal tersebut dan mencatatnya di bagian 19.

Ringkasan rancangan:

- **Satu aplikasi Next.js (TypeScript)** yang berisi PWA dan API, di-deploy sebagai satu unit ke Vercel Hobby. Tidak ada microservices.
- **PostgreSQL** (Supabase free untuk demo publik, container Postgres untuk self-host) menyimpan semua data, termasuk antrean job, outbox, inbox webhook, dan rate limit.
- **Worker berbasis database** yang dipanggil lewat endpoint internal terlindungi. Pemicunya berbeda per lingkungan: proses worker di docker-compose, atau pemicu berkala plus pemrosesan "setelah respons" dan evaluasi malas (lazy) di Vercel Hobby.
- **Adapter** untuk pembayaran (Midtrans/Xendit sandbox dan provider uji), WhatsApp (simulasi dan Meta Cloud API nomor tes), dan email (Resend, mail catcher lokal, simulasi).
- **Kebenaran transaksi ditegakkan di database**: transaksi, row lock, conditional update, dan unique/partial unique index untuk kuota, tiket, check-in, refund, dan idempotency.

## 2. Ruang Lingkup

### Termasuk

- Arsitektur sistem untuk seluruh kebutuhan **P0** PRD v0.2, dengan catatan titik perluasan untuk fitur **P1**.
- Model data, alur kritis, state machine, strategi concurrency dan idempotency, interface adapter, keamanan, deployment, observability, dan strategi pengujian.
- Lingkungan lokal/self-host (docker-compose) dan demo publik (hosting gratis).

### Tidak termasuk

- Kebutuhan production pada PRD v0.2 bagian 17 (badan usaha, KYC, settlement/split payment, hosting berbayar). Bagian tersebut hanya dijadikan acuan agar desain tidak menutup jalan ke production.
- Non-goals PRD: marketplace discovery, native app, check-in offline-first, transfer tiket, group checkout, API publik.
- Perubahan pada ADR-001. Dokumen ini tidak mengubah ADR-001; perbedaan dicatat di bagian 19.

## 3. Architecture Drivers

### 3.1 Kebutuhan fungsional kunci dan dampak arsitekturnya

| ID PRD | Kebutuhan | Dampak arsitektur |
| --- | --- | --- |
| AUTH-001 | Login magic link (sekali pakai, 15 menit, tombol konfirmasi), sesi 30 hari, verifikasi ulang aksi sensitif | Tabel token ber-hash, sesi server-side yang dapat dicabut, mekanisme step-up terikat aksi. |
| AUTH-002 (P1) | Login Google opsional | Titik perluasan pada modul Identity; satu akun per email ternormalisasi. |
| COMM-001, COMM-002 | Komunitas, anggota, role owner/admin/finance/check-in staff | Multi-tenancy berbasis `community_id`, RBAC di server, satu owner per komunitas. |
| COMM-003 | Pembayaran sandbox platform atau kredensial sandbox organizer | Kredensial terenkripsi, payment terikat ke versi kredensial saat dibuat. |
| EVT-001 | Event online/offline, tautan pertemuan hanya untuk tiket valid | Tautan pertemuan hanya dirender di halaman tiket valid dan pesan pribadi. |
| EVT-002 | Satu tipe tiket (P0), kuota, reservasi kuota atomic | Tabel `ticket_types` terpisah agar P1 multi tipe tiket tidak mengubah order lama; reservasi sebagai baris tersendiri. |
| EVT-003 | Pembatalan event, refund massal, notifikasi | Proses asynchronous per order, status agregat refund/notifikasi yang jujur. |
| REG-001 | Registrasi guest, normalisasi email/telepon, satu pendaftaran aktif per email per event | Partial unique index pada pendaftaran aktif; idempotency key untuk submit. |
| REG-002 | Status pendaftaran, percobaan bayar ulang, satu payment aktif per order | Partial unique index satu payment aktif per order. |
| REG-003 (P1) | Peserta membatalkan pendaftaran gratis sendiri | Titik perluasan; P0 memakai pembatalan oleh admin. |
| TKT-001 | Tiket, QR acak, tautan tiket ≥128 bit berlaku sampai 7 hari setelah event, kirim ulang yang aman dari enumerasi | Token terpisah untuk QR dan tautan tiket, disimpan sebagai hash, masa berlaku dihitung dari waktu selesai event. |
| PAY-001, PAY-002 | Checkout QRIS/e-wallet sandbox, reservasi sampai expiry PSP, webhook idempotent, pembayaran terlambat | Payment adapter, inbox webhook, pelepasan reservasi lazy + terjadwal, rekonsiliasi dan refund otomatis. |
| PAY-003 | Refund penuh 100%, batas waktu, tiket nonaktif saat refund diajukan | State machine refund, unique index refund aktif per order, step-up. |
| PAY-004 | Rekonsiliasi dan laporan | Tabel rekonsiliasi, laporan dari data sumber, penanda sandbox. |
| WA-001–WA-005 | Opt-in, konfirmasi, pengingat, perubahan/pembatalan, jumlah gagal | Messaging adapter, outbox notifikasi, idempotency key logis, email fallback. |
| CHK-001–CHK-003 | Check-in scan/manual atomic, data minimum untuk staff | Unique constraint check-in per tiket, respons terbatas pada nama dan tipe tiket. |
| DASH-001–DASH-003 | Ringkasan komunitas, ekspor CSV | Read model atau agregasi on-demand, netralisasi formula CSV. |
| INT-001 | Adapter yang dapat ditukar lewat konfigurasi | Interface provider dan registry berdasarkan environment. |
| DEMO-001 | Data contoh, login demo, reset demo | Seed deterministik, akun demo terbatas, routing provider simulasi untuk komunitas demo. |

### 3.2 Quality attributes dan target terukur

| Atribut | Target (dari PRD v0.2) | Cara arsitektur memenuhinya |
| --- | --- | --- |
| Kebenaran pembayaran | ≥99% pembayaran sandbox sah yang masih mendapat kuota menghasilkan tiket tanpa intervensi manual; tidak ada tiket berbayar ganda akibat webhook/retry | Pemrosesan webhook dalam transaksi idempotent, unique index tiket per registrasi, retry job. |
| Kecepatan penerbitan tiket | ≥95% tiket terbit dalam 1 menit setelah konfirmasi pembayaran sah; p95 < 1 menit | Tiket diterbitkan langsung di transaksi pemrosesan webhook, tidak menunggu worker. |
| Kuota | Tidak ada penjualan melebihi kuota | Lock baris `ticket_types` + pemeriksaan sisa kuota dalam transaksi yang sama. |
| Check-in | Tidak ada check-in ganda; respons server p95 < 2 detik; median hasil scan ≤ 3 detik | Unique constraint + insert atomik; query sederhana berbasis index hash kode. |
| Dashboard | ≥95% diperbarui dalam 5 menit; p95 keterlambatan < 5 menit | Read model diperbarui dari outbox, atau agregasi on-demand (lihat 7.9). |
| Keandalan job | Retry dengan batas, backoff, dan dead-letter; tidak ada retry tanpa batas | Kolom `attempts`/`max_attempts`, `next_run_at`, status `dead`. |
| Isolasi kegagalan | Kegagalan PSP, WhatsApp, email, atau analytics tidak menggagalkan transaksi yang tidak bergantung padanya | Efek samping dikirim lewat outbox setelah commit; notifikasi tidak berada di transaksi tiket. |
| Keamanan | Otorisasi komunitas diuji pada setiap resource sensitif; rate limiting endpoint publik | Guard otorisasi terpusat, tabel rate limit di Postgres. |
| Aksesibilitas | WCAG 2.1 AA | Komponen UI aksesibel, status tidak hanya lewat warna. |
| Biaya | Demo publik Rp0 | Seluruh komponen memakai paket gratis atau berjalan di dalam database. |

### 3.3 Kendala

| Kendala | Konsekuensi desain |
| --- | --- |
| Biaya Rp0 | Tidak memakai layanan antrean, cache, atau monitoring berbayar. Antrean, scheduler state, dan rate limit disimpan di PostgreSQL. |
| Vercel Hobby: cron hanya sekali per hari dengan presisi per jam ([dokumentasi Vercel Cron](https://vercel.com/docs/cron-jobs/usage-and-pricing)); durasi fungsi maksimum 300 detik ([batas Vercel Functions](https://vercel.com/docs/functions/limitations)) | Tidak boleh bergantung pada cron Vercel untuk pelepasan kuota atau pengingat. Lihat bagian 8 dan 17. |
| Supabase free menjeda proyek setelah 1 minggu tidak aktif | Runbook aktivasi ulang, migration, dan seed; health check yang memeriksa database. |
| Email gratis, misalnya Resend free 100 email per hari | Komunitas demo memakai email simulasi; kuota email dihitung dan dipantau. |
| Pembayaran hanya sandbox | Tidak ada settlement, payout, atau KYC. Adapter tetap memisahkan mode sandbox/production untuk self-host. |
| WhatsApp default simulasi; nomor tes Meta hanya ke nomor terdaftar | Provider simulasi menjadi jalur utama demo. |
| Dikerjakan oleh satu mahasiswa | Satu aplikasi, satu bahasa (TypeScript), sedikit layanan eksternal, pola yang mudah dites. |
| Webhook sulit mencapai localhost | README menjelaskan tunnel; adapter uji untuk automated test. |

### 3.4 Asumsi

- Skala demo kecil: puluhan komunitas, ratusan hingga ribuan pendaftaran. Tidak ada target beban puncak production.
- Satu PSP aktif per deployment (dipilih lewat konfigurasi), sesuai ADR-001 "satu PSP". Kredensial dapat berasal dari platform atau organizer, tetapi providernya sama.
- Semua koneksi memakai HTTPS yang disediakan hosting.
- Pengunjung demo memakai data fiktif.
- Zona waktu event memakai IANA: `Asia/Jakarta` (WIB), `Asia/Makassar` (WITA), `Asia/Jayapura` (WIT).

## 4. Tech Stack

ADR-001 menyatakan framework frontend/backend dan vendor dipilih setelah spike teknis terpisah. Karena itu ARD ini mengusulkan stack berikut.

| Lapisan | Pilihan | Status | Alasan singkat | Alternatif |
| --- | --- | --- | --- | --- |
| Bahasa | TypeScript | [Keputusan ARD] | Satu bahasa untuk UI, API, dan worker; tipe bersama untuk kontrak. | — |
| Aplikasi | Next.js (App Router) sebagai satu deployable: halaman PWA + Route Handlers untuk API dan webhook | [Keputusan ARD] | Satu unit deploy di Vercel Hobby; cocok untuk solo developer. | SvelteKit; React SPA + backend terpisah (dua deployment). |
| UI | React, Tailwind CSS, komponen aksesibel (misalnya shadcn/ui berbasis Radix) | [Keputusan ARD] | Mempercepat UI yang memenuhi WCAG 2.1 AA. | CSS Modules. |
| Runtime | Node.js 22 LTS | [Keputusan ARD] | Baseline pengembangan dan CI. Minimum 22.12 karena Vitest 5; ESLint 9 mendukung Node 22 LTS. Harus selaras dengan `package.json` `engines`, `.nvmrc`, dan README. | Node.js 24 atau >=26 jika environment mendukung. |
| Database | PostgreSQL | ADR-001 | Sumber kebenaran transaksi. | — |
| Akses data | Drizzle ORM + driver `postgres` (postgres.js), dengan SQL eksplisit untuk lock dan conditional update | [Keputusan ARD] | Ringan, dekat dengan SQL, mendukung partial index dan `FOR UPDATE`. | Prisma, Kysely. |
| Validasi | Zod untuk input API, env, dan payload webhook | [Keputusan ARD] | Validasi dan tipe dari satu skema. | Valibot. |
| Antrean job | Tabel `jobs` di PostgreSQL dengan `FOR UPDATE SKIP LOCKED` | [Keputusan ARD], memenuhi "durable job queue" ADR-001 | Tanpa layanan tambahan, gratis, transaksional bersama data bisnis. | pg-boss (library di atas Postgres), Redis/BullMQ (butuh layanan tambahan). |
| Email | Resend (demo publik), SMTP ke Mailpit (lokal), simulasi (komunitas demo/test) | PRD v0.2 (acuan) | Paket gratis dan mail catcher lokal. | Provider gratis lain. |
| Pembayaran | Adapter Midtrans sandbox **atau** Xendit sandbox + `FakePaymentProvider` untuk test | PRD v0.2 bagian 16 (belum dipilih) | Dipilih sebelum M2 setelah spike. | — |
| WhatsApp | `simulated` (default) dan `meta_cloud` (nomor tes) | PRD v0.2 | Sesuai INT-001. | BSP (production, di luar lingkup). |
| Penyimpanan file | Supabase Storage (demo publik), volume lokal yang dilayani aplikasi (self-host) | [Keputusan ARD] | Logo dan cover opsional; filesystem Vercel tidak persisten. | Menyimpan gambar kecil di Postgres (tidak disarankan). |
| QR | Library pembuat QR di server; pemindai kamera di browser memakai library scanner | [Keputusan ARD] | Check-in PWA tanpa aplikasi native. | BarcodeDetector bawaan browser dengan fallback library. |
| Test | Vitest (unit dan integrasi dengan Postgres nyata), Playwright (e2e) | [Keputusan ARD] | Integration test concurrency butuh Postgres sungguhan. | Jest. |
| CI | GitHub Actions | PRD v0.2 | Gratis untuk repository publik. | — |
| Kontainer lokal | docker-compose: `app`, `worker`, `db` (Postgres), `mailpit` | PRD v0.2 | Self-host sesuai README. | — |

Pilihan styling UI yang dipakai implementasi adalah **Tailwind CSS**. Package manager proyek adalah **npm**.

## 5. Konteks Sistem

```mermaid
C4Context
    title Konteks Sistem — Platform Event Komunitas
    Person(peserta, "Peserta", "Guest tanpa akun; mendaftar, membayar sandbox, membuka tiket")
    Person(organizer, "Owner / Admin / Finance", "Mengelola komunitas, event, transaksi, refund")
    Person(staff, "Check-in Staff", "Memindai QR tiket lewat PWA")
    Person(visitor, "Pengunjung Portofolio", "Mencoba demo lewat login demo")
    Person(dev, "Developer Self-host", "Menjalankan aplikasi sendiri dari GitHub")

    System(app, "Platform Event Komunitas", "Aplikasi web/PWA + API + worker (modular monolith)")

    System_Ext(psp, "PSP Sandbox", "Midtrans atau Xendit sandbox: QRIS, e-wallet, webhook, refund")
    System_Ext(wa, "WhatsApp", "Provider simulasi atau Meta Cloud API nomor tes")
    System_Ext(email, "Email", "Resend free, Mailpit lokal, atau simulasi")
    System_Ext(storage, "Object Storage", "Logo dan cover event")
    System_Ext(trigger, "Pemicu Scheduler", "Worker compose, GitHub Actions, atau cron harian")

    Rel(peserta, app, "Mendaftar, membayar, membuka tiket", "HTTPS")
    Rel(organizer, app, "Mengelola", "HTTPS")
    Rel(staff, app, "Check-in", "HTTPS")
    Rel(visitor, app, "Mencoba demo", "HTTPS")
    Rel(dev, app, "Self-host", "docker-compose")
    Rel(app, psp, "Membuat payment, cek status, refund", "HTTPS")
    Rel(psp, app, "Webhook pembayaran/refund", "HTTPS")
    Rel(app, wa, "Kirim template", "HTTPS")
    Rel(wa, app, "Status pengiriman (P1)", "HTTPS")
    Rel(app, email, "Magic link, tiket, fallback", "HTTPS/SMTP")
    Rel(app, storage, "Unggah/baca gambar", "HTTPS")
    Rel(trigger, app, "Memanggil pemrosesan job", "HTTPS/internal")
```

## 6. Container dan Komponen

### 6.1 Container

```mermaid
flowchart LR
    subgraph Client["Browser"]
        PWA["PWA responsif<br/>peserta, organizer, check-in"]
    end

    subgraph App["Satu deployable: Next.js (modular monolith)"]
        UI["Server/Client Components<br/>halaman publik, dashboard, tiket, check-in"]
        API["Route Handlers /api/*<br/>REST internal + webhook"]
        MOD["Modul domain<br/>identity, community, event, registration,<br/>payment, ticket, communication, analytics, demo"]
        JOBEP["Endpoint internal job<br/>POST /api/internal/jobs/run"]
        RUNNER["Job runner<br/>klaim job, dispatch handler"]
    end

    subgraph DB["PostgreSQL"]
        DATA[("Data domain")]
        QUEUE[("jobs, outbox_events,<br/>webhook_inbox")]
    end

    WORKER["Proses worker<br/>(docker-compose saja)<br/>loop berkala"]
    SCHED["Pemicu eksternal<br/>GitHub Actions / cron harian<br/>(demo publik)"]
    PSP["PSP Sandbox"]
    WA["WhatsApp provider"]
    MAIL["Email provider"]
    OBJ["Object storage"]

    PWA --> UI
    PWA --> API
    UI --> MOD
    API --> MOD
    MOD --> DATA
    MOD --> QUEUE
    JOBEP --> RUNNER
    WORKER --> RUNNER
    RUNNER --> QUEUE
    RUNNER --> MOD
    SCHED --> JOBEP
    API -. "after() memproses batch kecil" .-> RUNNER
    MOD --> PSP
    PSP --> API
    RUNNER --> WA
    RUNNER --> MAIL
    MOD --> OBJ
```

Catatan:

- **Tidak ada proses worker terpisah di Vercel.** Di demo publik, job runner berjalan di dalam fungsi serverless yang sama, dipicu oleh endpoint internal, oleh `after()` setelah respons request penting, dan oleh evaluasi malas saat request yang membutuhkan kuota atau status. Di docker-compose, service `worker` memanggil runner yang sama dalam loop. Detail di bagian 8.
- Semua container logis berbagi satu database. Batas modul dijaga di kode, bukan di infrastruktur.

### 6.2 Komponen modul

```mermaid
flowchart TB
    subgraph Edge["Lapisan HTTP"]
        PUB["Halaman & API publik"]
        DASH["API dashboard"]
        WH["Webhook PSP / WhatsApp"]
        INT["Endpoint internal job"]
    end

    GUARD["Auth & RBAC guard<br/>sesi, komunitas, role, step-up"]

    subgraph Modules["Modul domain"]
        IDN["Identity & Access"]
        COM["Community & Roles"]
        EVT["Events & Ticket Types"]
        REG["Registration & Orders"]
        PAY["Payment<br/>adapter + webhook handler + refund + rekonsiliasi"]
        FEE["Pricing & Fees<br/>snapshot biaya 5%"]
        TKT["Ticket & Check-in"]
        MSG["Communication<br/>outbox notifikasi + adapter WA/email"]
        ANL["Analytics & Dashboard"]
        AUD["Audit Log"]
        DEM["Demo Mode"]
        JOB["Jobs & Scheduler"]
    end

    subgraph Infra["Adapter & infrastruktur"]
        PA["PaymentProvider"]
        MA["MessagingProvider"]
        EA["EmailProvider"]
        ST["StorageProvider"]
        OBX["Outbox dispatcher"]
    end

    PUB --> REG
    PUB --> TKT
    DASH --> GUARD --> COM
    GUARD --> EVT
    GUARD --> PAY
    GUARD --> ANL
    WH --> PAY
    WH --> MSG
    INT --> JOB
    REG --> EVT
    REG --> PAY
    REG --> FEE
    PAY --> TKT
    PAY --> OBX
    TKT --> OBX
    EVT --> OBX
    OBX --> MSG
    OBX --> ANL
    PAY --> PA
    MSG --> MA
    MSG --> EA
    COM --> ST
    IDN --> MSG
    DEM --> IDN
    PAY --> AUD
    COM --> AUD
    TKT --> AUD
```

## 7. Pembagian Modul dan Tanggung Jawab

Batas modul mengikuti ADR-001. Aturan ADR-001 tetap berlaku: komunikasi lintas modul melalui interface eksplisit, dan modul lain tidak mengubah tabel milik modul Payment atau Ticket secara langsung. Contohnya, pembatalan event memanggil `TicketService.invalidateForEvent()` dan `PaymentService.refundAllForEvent()`, bukan melakukan `UPDATE tickets`.

| Modul | Tanggung jawab | Tabel milik modul | Requirement |
| --- | --- | --- | --- |
| **Identity & Access** | Magic link, sesi, step-up verification, undangan (penerimaan), login demo; P1: Google login | `users`, `auth_tokens`, `sessions`, `step_up_grants` | AUTH-001, AUTH-002, DEMO-001 |
| **Community & Roles** | Profil komunitas, logo, anggota, role, undangan, penugasan check-in staff ke event, pengaturan pembayaran sandbox (status, kredensial terenkripsi) | `communities`, `community_members`, `invitations`, `staff_event_assignments`, `community_payment_settings` | COMM-001–COMM-003 |
| **Events & Ticket Types** | Event, jadwal, zona waktu, format online/offline, tautan pertemuan, publikasi, pembatalan event, tipe tiket, kuota dan reservasi kuota | `events`, `ticket_types`, `quota_reservations` | EVT-001–EVT-003 |
| **Registration & Orders** | Registrasi guest, normalisasi, pendaftaran aktif unik per email, order, idempotency submit, status pendaftaran, pembatalan pendaftaran gratis | `community_attendees`, `registrations`, `orders`, `idempotency_keys` | REG-001–REG-003 |
| **Pricing & Fees** | Konfigurasi biaya platform berversi, perhitungan 5% dibulatkan ke atas, snapshot biaya pada order | `fee_rules` (konfigurasi), kolom snapshot di `orders` | PAY-001, PAY-004, bagian 9 PRD |
| **Payment** | Payment, adapter PSP, inbox webhook, transisi status, expiry/pembatalan, refund, refund otomatis, rekonsiliasi, laporan transaksi | `payments`, `webhook_inbox`, `refunds`, `reconciliation_items` | PAY-001–PAY-004, COMM-003 |
| **Ticket & Check-in** | Penerbitan tiket, kode QR, token tautan tiket, kirim ulang tiket, validasi dan check-in, ringkasan kehadiran | `tickets`, `check_ins`, `check_in_attempts` | TKT-001, CHK-001–CHK-003 |
| **Communication** | Opt-in/opt-out, template, pengingat terjadwal, outbox notifikasi, adapter WhatsApp dan email, status pengiriman, jumlah gagal | `messaging_consents`, `reminder_schedules`, `notifications`, `notification_deliveries` | WA-001–WA-005, INT-001 |
| **Analytics & Dashboard** | Read model metrik, definisi metrik, filter periode, ekspor CSV | `analytics_event_stats`, `analytics_projection_state` (jika projector dipakai) | DASH-001–DASH-003 |
| **Audit Log** | Catatan append-only untuk aksi sensitif | `audit_logs` | NFR keamanan |
| **Demo Mode** | Seed data fiktif, login demo, pembatasan akun demo, reset demo, routing provider simulasi untuk komunitas demo | `communities.is_demo`, `users.is_demo` | DEMO-001 |
| **Jobs & Scheduler** (lintas modul) | Antrean job, klaim, retry, dead-letter, jadwal tugas berkala | `jobs`, `outbox_events`, `scheduled_tasks` | NFR keandalan |

### 7.1 Identity & Access

- **Permintaan magic link:** `POST /api/auth/magic-link` selalu membalas pesan yang sama. Jika email valid, buat token acak 256 bit, simpan `sha256(token)`, kedaluwarsa 15 menit, lalu antrekan email lewat job. Token tidak pernah masuk log.
- **Pembukaan tautan:** `GET /auth/verify?token=...` hanya **menampilkan** tombol "Masuk". Token baru dikonsumsi saat `POST /auth/verify` dari tombol tersebut, sehingga pemindai tautan otomatis pada email tidak menghabiskan token (AUTH-001).
- **Konsumsi token:** `UPDATE auth_tokens SET consumed_at = now() WHERE token_hash = $1 AND purpose = 'login' AND consumed_at IS NULL AND expires_at > now() RETURNING user_id, email`. Jika tidak ada baris, tautan tidak valid.
- **Pengguna baru:** jika email belum ada, buat `users`; pengguna dapat membuat komunitas pertama. Anggota tim hanya bergabung lewat undangan.
- **Sesi:** token sesi acak 256 bit di cookie `HttpOnly; Secure; SameSite=Lax`; server menyimpan hash-nya. Berlaku 30 hari. Tombol keluar mencabut sesi (`revoked_at`).
- **Pencabutan keanggotaan seketika:** role tidak disimpan di sesi. Setiap request membaca `community_members` sehingga pencabutan berlaku pada request berikutnya.
- **Step-up (verifikasi ulang):** untuk aksi sensitif (refund, pembatalan event yang memicu refund, perubahan pengaturan pembayaran, perubahan role, pengiriman undangan), server membuat `auth_tokens` dengan `purpose = 'step_up'`, terikat `user_id`, `action`, dan `resource_id`, sekali pakai, 15 menit. Setelah dikonfirmasi, dibuat `step_up_grants` berumur pendek (usulan 10 menit) **[Keputusan ARD]** yang hanya berlaku untuk aksi dan resource tersebut. Handler aksi sensitif memeriksa grant dan menandainya terpakai.
- **Login demo:** membuat sesi untuk user demo tanpa email. Lihat 7.10.

### 7.2 Community & Roles

Matriks izin minimum (COMM-002). Semua pemeriksaan dilakukan di server.

| Aksi | Owner | Admin | Finance | Check-in staff |
| --- | --- | --- | --- | --- |
| Ubah profil komunitas | Ya | Ya (usulan) | Tidak | Tidak |
| Pengaturan pembayaran sandbox | Ya + step-up | Tidak | Tidak | Tidak |
| Undang/cabut anggota, ubah role | Ya + step-up | Tidak | Tidak | Tidak |
| Buat/kelola/terbitkan event | Ya | Ya | Tidak | Tidak |
| Batalkan event | Ya + step-up bila memicu refund | Ya + step-up bila memicu refund | Tidak | Tidak |
| Kelola peserta, batalkan pendaftaran gratis | Ya | Ya | Tidak | Tidak |
| Automation WhatsApp, kirim perubahan/pembatalan | Ya | Ya | Tidak | Tidak |
| Lihat transaksi, laporan, rekonsiliasi | Ya | Tidak (usulan) | Ya | Tidak |
| Refund | Ya + step-up | Tidak | Ya + step-up | Tidak |
| Check-in | Ya | Ya | Tidak | Ya, hanya event yang ditugaskan |
| Ringkasan kehadiran | Ya | Ya | Ya (usulan) | Ya, event yang ditugaskan |
| Ekspor CSV daftar peserta | Ya | Ya | Tidak (usulan) | Tidak |
| Dashboard komunitas | Ya | Ya | Ya | Tidak |

Sel yang bertanda "(usulan)" tidak diatur eksplisit oleh PRD dan perlu dikonfirmasi owner.

- **Isolasi tenant:** setiap query resource komunitas menyertakan `community_id` yang berasal dari keanggotaan pengguna, bukan dari input klien saja. Resource yang diakses lewat ID (misalnya `/api/events/:id`) selalu dimuat bersama pemeriksaan keanggotaan; jika tidak berhak, respons `404` agar keberadaan resource tidak terungkap.
- **Satu owner:** partial unique index `community_members(community_id) WHERE role = 'owner' AND status = 'active'`. Pemindahan kepemilikan P1.
- **Pengaturan pembayaran (COMM-003):** `mode = platform_sandbox | organizer_sandbox`. Kredensial organizer dienkripsi AES-256-GCM dengan kunci dari env `CREDENTIALS_ENCRYPTION_KEY`; hanya 4 karakter terakhir yang ditampilkan. Status: `not_configured`, `unverified`, `active`, `action_required`. Setiap penggantian kredensial membuat versi baru (`credential_version`) agar order lama tetap diverifikasi dengan kredensial saat order dibuat. Jika kredensial lama sudah dihapus, webhook terkait masuk rekonsiliasi. Demo publik menolak kredensial yang teridentifikasi sebagai production sejauh provider membedakannya (misalnya prefix kunci sandbox).

### 7.3 Events & Ticket Types

- Event menyimpan `starts_at`, `ends_at` sebagai `timestamptz` (UTC) dan `timezone` IANA. Tampilan selalu memakai `timezone` event.
- Status event: `draft`, `published`, `cancelled`, dan turunan "selesai" dari `ends_at < now()`.
- `ticket_types` dipisah dari `events` sejak P0, dengan satu baris per event. P1 menambah baris tanpa mengubah `orders` lama karena order menunjuk `ticket_type_id`.
- **Sisa kuota** = `quota − tiket yang menempati kuota − reservasi aktif`. Tiket yang menempati kuota: `valid`, `checked_in`, `refund_pending`, dan `refund_failed` (sesuai EVT-002: termasuk refund yang masih diproses atau gagal).
- **Pengurangan kuota** ditolak jika `quota` baru < tiket yang menempati kuota + reservasi aktif; pemeriksaan dilakukan sambil mengunci baris `ticket_types`.
- Tautan pertemuan event online hanya dikembalikan oleh endpoint halaman tiket jika tiket `valid` atau `checked_in`.

### 7.4 Registration & Orders

- Normalisasi: email `trim` + huruf kecil; nomor `08...` → `+62...` (library nomor telepon, misalnya libphonenumber).
- **Idempotency submit:** klien mengirim header `Idempotency-Key` (UUID dibuat saat form dibuka). Server menyimpan key + hash request; submit ulang dengan key sama mengembalikan hasil pertama.
- **Satu pendaftaran aktif per email per event** ditegakkan partial unique index (lihat 9.3). Pendaftaran aktif = `pending_payment` atau `confirmed`.
- Percobaan pembayaran baru untuk order yang masih eligible membuat payment baru dan reservasi baru secara atomic; ditolak jika kuota habis (REG-002).
- Pembatalan pendaftaran gratis oleh admin (P0) membatalkan tiket dan melepas kuota satu kali; dicatat di audit log. Pembatalan mandiri peserta (P1) memakai service yang sama.

### 7.5 Pricing & Fees

- Biaya platform = `ceil(harga_tiket × 5 / 100)`, dihitung dengan aritmetika integer: `fee = (price * fee_bps + 9999) / 10000` dengan `fee_bps = 500`, memakai pembagian integer. Event gratis: `fee = 0`.
- Contoh PRD: harga Rp12.345 → biaya Rp618 → organizer Rp11.727 sebelum biaya PSP.
- Snapshot pada order: `ticket_price_idr`, `platform_fee_idr`, `fee_rule_version`, `fee_bps`. Perubahan aturan biaya tidak mengubah order lama (ADR-001 bagian 3.2).
- Biaya PSP disimpan pada `payments.psp_fee_idr` jika sandbox menyediakannya; jika tidak, `NULL` dan laporan menampilkan Rp0 dengan keterangan "biaya PSP tidak tersedia dari sandbox".
- Pada demo, biaya platform hanya dihitung; tidak ada pemungutan atau pemindahan dana.

### 7.6 Payment

- Status `paid` hanya berasal dari webhook terverifikasi atau pemeriksaan status server-to-server (ADR-001 bagian 3.1). Halaman status peserta melakukan polling ke server; server boleh memanggil `getPaymentStatus` bila webhook belum datang.
- Webhook: verifikasi → simpan ke `webhook_inbox` → proses. Lihat bagian 10.1.
- Refund, refund otomatis, dan rekonsiliasi dijelaskan di bagian 10 dan 11.

### 7.7 Ticket & Check-in

- **Penerbitan tiket** hanya lewat `TicketService.issueForRegistration(tx, registrationId)` di dalam transaksi pemanggil. Unique `tickets.registration_id` menjamin satu tiket per registrasi.
- **Kode QR check-in:** 128 bit acak, dikodekan base32/base64url, ditampilkan sebagai QR dan teks untuk input manual. Disimpan sebagai `sha256` untuk pencarian.
- **Token tautan tiket:** 256 bit acak (≥128 bit sesuai TKT-001), berbeda dari kode QR, disimpan sebagai `sha256`. Karena token hanya disimpan sebagai hash, tautan untuk email/WhatsApp dibentuk saat notifikasi dibuat dan disimpan terenkripsi di payload notifikasi, atau token dirotasi saat kirim ulang. **[Keputusan ARD]** Usulan: simpan token tautan tiket terenkripsi (AES-256-GCM) selain hash, agar kirim ulang mengirim tautan yang sama dan tidak memperpanjang masa berlaku. Alternatif: kirim ulang membuat token baru dan mencabut yang lama.
- **Masa berlaku tautan:** `events.ends_at + 7 hari`, dihitung saat dibuka sehingga otomatis mengikuti perubahan jadwal.
- **Kirim ulang tiket:** selalu membalas "Jika email ini terdaftar, tiket sudah kami kirim". Jika terdaftar dan tiket masih berlaku, antrekan email. Untuk menyamakan waktu respons, pekerjaan pengiriman selalu asynchronous dan jalur "tidak ditemukan" tetap melakukan operasi dummy dengan biaya serupa. Rate limit per email dan per IP.
- **Check-in:** lihat 10.3.

### 7.8 Communication

- Setiap notifikasi logis adalah satu baris `notifications` dengan `dedupe_key` unik, misalnya `confirmation:{ticket_id}`, `reminder:{event_id}:{schedule_version}:{ticket_id}:{channel}`, `event_cancelled:{event_id}:{ticket_id}:{channel}`.
- Setiap kanal pengiriman adalah baris `notification_deliveries` (`whatsapp` atau `email`) dengan status sendiri.
- **Email konfirmasi** selalu dikirim; **WhatsApp konfirmasi** hanya jika opt-in (WA-002).
- **Pengingat (WA-003):** satu `reminder_schedules` aktif per event dengan `version`. Saat jadwal diubah, versi naik dan job lama yang membawa versi lama berhenti tanpa mengirim. Tombol uji demo memanggil fungsi yang sama sehingga dedupe key mencegah duplikat.
- **Event online:** pengingat memuat tautan pertemuan terbaru. Pemegang tiket valid tanpa opt-in, atau yang WhatsApp-nya gagal, menerima pengingat lewat email.
- **Perubahan/pembatalan (WA-004):** pengiriman massal membuat notifikasi per penerima secara asynchronous; ringkasan sukses/gagal dihitung dari `notification_deliveries`. Pesan pembatalan tidak menyatakan refund selesai jika refund masih diproses.
- **Routing provider:** jika komunitas adalah komunitas demo, atau `DEMO_FORCE_SIMULATION=true`, WhatsApp dan email memakai provider simulasi (DEMO-001).

### 7.9 Analytics & Dashboard

ADR-001 memilih analytics read model yang diperbarui asynchronous dari domain event. Untuk skala demo, ada dua opsi:

- **Opsi A — Projector + read model (sesuai ADR-001):** outbox memicu projector yang memperbarui `analytics_event_stats`. Perlu monitoring keterlambatan projector.
- **Opsi B — Agregasi on-demand dari tabel sumber:** query agregat per komunitas saat dashboard dibuka, dengan index yang sesuai. "Waktu pembaruan terakhir" = waktu query.

**[Keputusan ARD]** Usulan: **Opsi B untuk P0** karena data demo kecil, hasil selalu dapat direkonsiliasi dengan sumber (kriteria rilis 8), dan tidak ada projector yang perlu dipantau di hosting serverless. Outbox tetap ada untuk notifikasi dan dapat dipakai projector jika data bertumbuh. Jika owner ingin tetap mengikuti ADR-001 secara ketat, pakai Opsi A; target 5 menit tetap terpenuhi oleh keduanya.

Definisi metrik mengikuti PRD bagian 9: pendaftar, peserta unik per email ternormalisasi per komunitas, penjualan kotor/bersih, estimasi dana bersih, attendance rate, returning attendee berbasis registrasi valid pada event lebih awal.

### 7.10 Demo Mode

- `npm run db:seed` membuat data fiktif deterministik: komunitas demo, event mendatang/lampau, gratis/berbayar, tiket, transaksi, refund, check-in, peserta kembali.
- `POST /api/demo/login` membuat sesi user demo; dibatasi rate limit. User demo hanya anggota komunitas demo.
- Akun demo tidak dapat mengubah kredensial pembayaran platform, mengirim email/WhatsApp sungguhan, atau mengubah konfigurasi global. Step-up untuk aksi sensitif di komunitas demo memakai konfirmasi simulasi yang ditandai jelas di UI, tetapi tetap dibatasi pada komunitas demo.
- Reset demo: hapus data komunitas demo dan seed ulang, dijalankan oleh pemilik proyek lewat perintah atau endpoint admin pemilik. Reset terjadwal menunggu keputusan PRD bagian 16.
- Semua halaman menampilkan banner "Demo — tidak menerima uang sungguhan".

### 7.11 Audit Log

Append-only. Dicatat: perubahan pengaturan pembayaran, perubahan role, undangan, refund, pembatalan event, pembatalan tiket/pendaftaran, perubahan validitas tiket, check-in manual dan hasil check-in. Kolom: aktor, komunitas, aksi, tipe dan ID resource, metadata non-rahasia, waktu. Tidak menyimpan token, kredensial, atau isi pesan.

## 8. Background Job, Outbox, dan Scheduler

### 8.1 Model job

Tabel `jobs`: `id`, `type`, `payload` (JSON tanpa PII bila mungkin; rujukan ID), `status` (`pending`, `running`, `succeeded`, `dead`), `run_at`, `attempts`, `max_attempts` (usulan 8), `locked_until`, `locked_by`, `last_error` (pesan yang sudah disanitasi), `dedupe_key` (unik bila diisi), `created_at`, `updated_at`.

Klaim job:

```sql
UPDATE jobs SET status = 'running', locked_until = now() + interval '2 minutes',
       locked_by = $1, attempts = attempts + 1
WHERE id IN (
  SELECT id FROM jobs
  WHERE status = 'pending' AND run_at <= now()
  ORDER BY run_at
  FOR UPDATE SKIP LOCKED
  LIMIT $2
)
RETURNING *;
```

- Job yang `running` tetapi `locked_until` sudah lewat (fungsi mati di tengah jalan) dikembalikan ke `pending` oleh runner berikutnya.
- **Backoff:** `run_at = now() + min(base × 2^attempts, max) + jitter`. Usulan `base = 30 detik`, `max = 1 jam`.
- **Dead-letter:** jika `attempts >= max_attempts` atau error permanen (template tidak valid, nomor tidak valid), status menjadi `dead`. Job `dead` tampil di halaman operasional pemilik proyek dan dapat dijalankan ulang manual.
- **Implementasi US-005:** `JobPermanentError` menandai error permanen; tipe yang tidak punya handler juga langsung `dead`. Jitter backoff 0–29 detik. Penyelesaian job memakai conditional update pada `locked_by` dan `attempts` agar runner lama tidak menimpa runner baru. Payload dibatasi objek JSON 16 KiB dan `last_error` disanitasi maksimal 1.000 karakter.
- Handler job wajib idempotent karena eksekusi bersifat at-least-once.

Jenis job utama:

| `type` | Pemicu | Fungsi |
| --- | --- | --- |
| `outbox.dispatch` | Outbox baru | Mengubah domain event menjadi notifikasi/efek lanjutan. |
| `webhook.process` | Inbox webhook baru yang belum diproses inline | Memproses ulang webhook yang gagal. |
| `notification.send` | Notifikasi dibuat | Mengirim lewat adapter kanal terkait. |
| `payment.expire_holds` | Berkala + lazy | Melepas reservasi yang lewat `expires_at`. |
| `payment.reconcile_pending` | Berkala | Memeriksa payment lama `pending` ke PSP. |
| `payment.create_at_psp` | Opsional | Jika pembuatan payment di PSP dibuat asynchronous. Default: sinkron saat checkout. |
| `refund.execute` | Refund dibuat | Memanggil refund PSP secara idempotent. |
| `refund.poll_status` | Refund `pending` di PSP | Memeriksa status refund. |
| `event.cancel_refunds` | Event dibatalkan | Membuat refund untuk semua order berbayar. |
| `reminder.dispatch` | Jadwal pengingat / tombol uji demo | Membuat notifikasi pengingat untuk penerima eligible. |
| `event.broadcast` | Admin mengirim perubahan/pembatalan | Membuat notifikasi massal. |
| `auth.email` | Permintaan login/step-up/undangan | Mengirim email berisi tautan. |
| `demo.reset` | Pemilik proyek / jadwal (jika diputuskan) | Reset data demo. |

### 8.2 Transactional outbox

- Domain event (misalnya `ticket.issued`, `payment.paid`, `event.cancelled`, `refund.succeeded`) ditulis ke `outbox_events` **dalam transaksi yang sama** dengan perubahan bisnis.
- Dispatcher membaca outbox yang belum diproses (`FOR UPDATE SKIP LOCKED`), membuat notifikasi atau efek lanjutan, lalu menandai `processed_at`. Pembuatan notifikasi memakai `dedupe_key` sehingga dispatch ulang tidak menggandakan pesan.
- **Implementasi US-005:** `appendOutboxEvent(input, tx)` dipanggil dengan transaksi bisnis yang sama; rollback membatalkan event. `dispatchOutbox()` menjalankan handler di dalam transaksi yang sama dengan penandaan `processed_at`, sehingga efek database dan status proses atomik. Handler outbox wajib idempotent dan tidak boleh melakukan panggilan jaringan; panggilan jaringan dilakukan lewat job. Jika handler gagal, transaksi dibatalkan dan event tetap belum diproses.
- Dengan pola ini, kegagalan WhatsApp/email tidak pernah membatalkan transaksi tiket atau pembayaran (ADR-001 invariant 4).

### 8.3 Durable inbox untuk webhook

- Webhook diverifikasi, lalu disimpan ke `webhook_inbox` dengan unique `(provider, provider_account_ref, event_key)`. Duplikat menghasilkan konflik unik dan dibalas `200` tanpa diproses ulang.
- Pemrosesan dilakukan inline setelah penyimpanan agar tiket terbit cepat. Jika gagal, baris tetap `received` dan job `webhook.process` mencoba ulang.

### 8.4 Pemicu runner per lingkungan

| Lingkungan | Pemicu | Catatan |
| --- | --- | --- |
| Lokal / self-host (docker-compose) | Service `worker` menjalankan loop setiap beberapa detik (usulan 5 detik) dan menjalankan tugas berkala | Paling sederhana dan tepat waktu. |
| Demo publik (Vercel Hobby) | 1. `after()` dari Next.js setelah respons request yang membuat pekerjaan (checkout, webhook, refund, kirim ulang, pengingat uji) memproses batch kecil job. 2. Evaluasi malas saat request terkait. 3. Endpoint `POST /api/internal/jobs/run` dipanggil pemicu berkala. 4. Vercel Cron harian sebagai sapuan cadangan. | Cron Vercel Hobby hanya sekali per hari, jadi tidak cukup sebagai satu-satunya pemicu. |
| Test / CI | Runner dipanggil langsung oleh test | Deterministik. |

**Evaluasi malas (lazy)** yang diwajibkan/diizinkan PRD:

- **Pelepasan reservasi kedaluwarsa:** sebelum menghitung sisa kuota untuk pendaftaran baru, percobaan bayar ulang, atau pembayaran terlambat, transaksi yang sama melepas reservasi event/tipe tiket tersebut yang `status = 'active' AND expires_at <= now()`. Ini memenuhi PAY-002: "Batas waktu diperiksa oleh proses terjadwal dan saat ada pendaftaran baru yang membutuhkan kuota."
- **Status order kedaluwarsa:** saat halaman status dibuka, jika `expires_at` lewat dan payment masih `pending`, tampilkan kedaluwarsa dan lepaskan reservasi.
- **Pengingat:** saat dashboard event dibuka atau ada aktivitas, pengingat yang sudah jatuh tempo tetapi belum diproses dapat ikut diproses.

**Pemicu berkala untuk demo publik [Keputusan ARD]:** usulan memakai workflow GitHub Actions terjadwal di repository publik yang memanggil `POST /api/internal/jobs/run` dengan header rahasia `JOB_RUNNER_SECRET`, misalnya setiap 10 menit. GitHub menyatakan interval minimum 5 menit, tetapi jadwal dapat terlambat dan jadwal repository publik dapat dinonaktifkan setelah 60 hari tanpa aktivitas repository. Karena itu pemicu ini hanya mempercepat, bukan penentu kebenaran: kebenaran kuota dijaga evaluasi malas, dan penerbitan tiket terjadi inline di webhook. Alternatif: layanan cron eksternal gratis, atau menerima keterlambatan pengingat di demo dan mengandalkan tombol uji pengingat (WA-003).

Endpoint internal job:

- Menolak request tanpa `Authorization: Bearer <JOB_RUNNER_SECRET>` (perbandingan constant-time).
- Memproses job sampai batas waktu aman (usulan maksimum 20 detik per panggilan), lalu berhenti; sisanya diproses panggilan berikutnya.
- Mengembalikan jumlah job diproses, gagal, dan `dead`.

## 9. Model Data

### 9.1 Konvensi

- Primary key: UUID (acak, tidak berurutan).
- Uang: `bigint` atau `integer` dalam rupiah bulat. Tidak ada floating point. Di TypeScript gunakan `number` hanya jika dipastikan di bawah `Number.MAX_SAFE_INTEGER`, atau `bigint`.
- Waktu: `timestamptz` disimpan dalam UTC. Zona waktu event disimpan terpisah sebagai teks IANA.
- Semua tabel milik komunitas membawa `community_id` (langsung atau lewat relasi yang selalu di-join dengan pemeriksaan komunitas).
- Status disimpan sebagai `text` + `CHECK` atau enum PostgreSQL; transisi divalidasi di service.

### 9.2 Diagram ER

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : memiliki
    USERS ||--o{ AUTH_TOKENS : meminta
    USERS ||--o{ STEP_UP_GRANTS : memiliki
    USERS ||--o{ COMMUNITY_MEMBERS : bergabung
    COMMUNITIES ||--o{ COMMUNITY_MEMBERS : memiliki
    COMMUNITIES ||--o{ INVITATIONS : mengundang
    COMMUNITIES ||--o| COMMUNITY_PAYMENT_SETTINGS : mengatur
    COMMUNITIES ||--o{ EVENTS : menyelenggarakan
    COMMUNITIES ||--o{ COMMUNITY_ATTENDEES : mencatat
    EVENTS ||--|{ TICKET_TYPES : menawarkan
    EVENTS ||--o{ REGISTRATIONS : menerima
    EVENTS ||--o| REMINDER_SCHEDULES : menjadwalkan
    EVENTS ||--o{ STAFF_EVENT_ASSIGNMENTS : menugaskan
    COMMUNITY_MEMBERS ||--o{ STAFF_EVENT_ASSIGNMENTS : ditugaskan
    TICKET_TYPES ||--o{ REGISTRATIONS : dipilih
    TICKET_TYPES ||--o{ QUOTA_RESERVATIONS : menahan
    COMMUNITY_ATTENDEES ||--o{ REGISTRATIONS : mendaftar
    REGISTRATIONS ||--|| ORDERS : memiliki
    REGISTRATIONS ||--o| TICKETS : menghasilkan
    ORDERS ||--o{ PAYMENTS : mencoba
    ORDERS ||--o{ QUOTA_RESERVATIONS : mereservasi
    ORDERS ||--o{ REFUNDS : direfund
    PAYMENTS ||--o{ REFUNDS : dikembalikan
    PAYMENTS ||--o{ RECONCILIATION_ITEMS : ditinjau
    TICKETS ||--o| CHECK_INS : divalidasi
    TICKETS ||--o{ CHECK_IN_ATTEMPTS : dipindai
    COMMUNITY_ATTENDEES ||--o{ MESSAGING_CONSENTS : menyetujui
    REGISTRATIONS ||--o{ NOTIFICATIONS : menerima
    NOTIFICATIONS ||--o{ NOTIFICATION_DELIVERIES : dikirim
    COMMUNITIES ||--o{ AUDIT_LOGS : mencatat

    USERS {
        uuid id PK
        text email_normalized UK
        boolean is_demo
    }
    COMMUNITIES {
        uuid id PK
        text slug UK
        text timezone
        boolean is_demo
    }
    COMMUNITY_MEMBERS {
        uuid id PK
        uuid community_id FK
        uuid user_id FK
        text role
        text status
    }
    EVENTS {
        uuid id PK
        uuid community_id FK
        text status
        text format
        timestamptz starts_at
        timestamptz ends_at
        text timezone
        text meeting_url
    }
    TICKET_TYPES {
        uuid id PK
        uuid event_id FK
        bigint price_idr
        int quota
        timestamptz sales_start_at
        timestamptz sales_end_at
    }
    QUOTA_RESERVATIONS {
        uuid id PK
        uuid ticket_type_id FK
        uuid order_id FK
        uuid payment_id FK
        text status
        timestamptz expires_at
    }
    REGISTRATIONS {
        uuid id PK
        uuid event_id FK
        uuid ticket_type_id FK
        uuid attendee_id FK
        text email_normalized
        text status
    }
    ORDERS {
        uuid id PK
        uuid registration_id FK
        text status
        bigint ticket_price_idr
        bigint platform_fee_idr
        timestamptz payment_expires_at
    }
    PAYMENTS {
        uuid id PK
        uuid order_id FK
        text provider
        text provider_payment_id
        text status
        bigint amount_idr
        timestamptz expires_at
    }
    REFUNDS {
        uuid id PK
        uuid order_id FK
        uuid payment_id FK
        text reason_type
        text status
        bigint amount_idr
    }
    TICKETS {
        uuid id PK
        uuid registration_id FK,UK
        text status
        bytea qr_code_hash UK
        bytea link_token_hash UK
    }
    CHECK_INS {
        uuid id PK
        uuid ticket_id FK,UK
        uuid event_id FK
        uuid checked_in_by FK
        timestamptz checked_in_at
    }
    NOTIFICATIONS {
        uuid id PK
        text dedupe_key UK
        text type
        text status
    }
    NOTIFICATION_DELIVERIES {
        uuid id PK
        uuid notification_id FK
        text channel
        text provider
        text status
    }
```

Tabel pendukung yang tidak digambar: `webhook_inbox`, `outbox_events`, `jobs`, `scheduled_tasks`, `idempotency_keys`, `rate_limits`, `fee_rules`, `analytics_event_stats`, `analytics_projection_state`.

### 9.3 Constraint dan index kunci

| Aturan bisnis | Penegakan di database |
| --- | --- |
| Satu tiket per registrasi (TKT-001, ADR invariant 2) | `UNIQUE (tickets.registration_id)` |
| Satu order per registrasi | `UNIQUE (orders.registration_id)` |
| Satu pendaftaran aktif per email per event (REG-001) | `CREATE UNIQUE INDEX ... ON registrations (event_id, email_normalized) WHERE status IN ('pending_payment', 'confirmed')` |
| Satu payment aktif per order (REG-002) | `CREATE UNIQUE INDEX ... ON payments (order_id) WHERE status = 'pending'` |
| ID payment PSP unik | `UNIQUE (payments.provider, provider_account_ref, provider_payment_id)` |
| Satu reservasi aktif per order | `CREATE UNIQUE INDEX ... ON quota_reservations (order_id) WHERE status = 'active'` |
| Pelepasan reservasi hanya sekali (EVT-002) | Conditional update `... WHERE id = $1 AND status = 'active'`; hanya baris yang berubah yang mengurangi hitungan |
| Satu check-in per tiket (CHK-001) | `UNIQUE (check_ins.ticket_id)` |
| Satu refund aktif/berhasil per order (PAY-003) | `CREATE UNIQUE INDEX ... ON refunds (order_id) WHERE status IN ('pending', 'succeeded')` |
| Refund otomatis idempotent (PAY-002) | `UNIQUE (refunds.idempotency_key)`, misalnya `auto_refund:{payment_id}` |
| Webhook duplikat (PAY-002) | `UNIQUE (webhook_inbox.provider, provider_account_ref, event_key)` |
| Submit registrasi tidak ganda (REG-001) | `UNIQUE (idempotency_keys.scope, key)` |
| Pesan logis tidak duplikat (WA-002, WA-003) | `UNIQUE (notifications.dedupe_key)` dan `UNIQUE (notification_deliveries.notification_id, channel)` |
| Job dan outbox tidak ganda saat memakai dedupe key | Unique index parsial pada `jobs.dedupe_key` dan `outbox_events.dedupe_key` saat nilainya tidak null |
| Status dan lock job konsisten | Check constraint: `running` wajib memiliki `locked_until` dan `locked_by`; status lain wajib null; `attempts <= max_attempts` |
| Satu pengingat aktif per event (WA-003) | `UNIQUE (reminder_schedules.event_id)` + kolom `version` |
| Satu owner per komunitas (COMM-002) | `CREATE UNIQUE INDEX ... ON community_members (community_id) WHERE role = 'owner' AND status = 'active'` |
| Satu keanggotaan per user per komunitas | `UNIQUE (community_members.community_id, user_id)` |
| Identitas peserta per komunitas (PRD bagian 9) | `UNIQUE (community_attendees.community_id, email_normalized)` |
| Token tidak disimpan plaintext | Simpan `token_hash` unik: `auth_tokens.token_hash`, `sessions.token_hash`, `tickets.link_token_hash`, `tickets.qr_code_hash` |
| Nilai uang tidak negatif | `CHECK (price_idr >= 0)`, `CHECK (amount_idr >= 0)`, `CHECK (quota >= 0)` |
| Waktu selesai setelah mulai (EVT-001) | `CHECK (ends_at > starts_at)` |

Catatan status registrasi untuk partial index: `pending_payment`, `confirmed`, `expired`, `failed`, `cancelled`, `refunded`. Hanya dua status pertama yang dianggap aktif, sehingga peserta dapat mendaftar lagi setelah kedaluwarsa, gagal, dibatalkan, atau direfund penuh.

### 9.4 Identitas peserta guest

PRD bagian 9 menetapkan peserta dianggap sama jika email ternormalisasi sama dalam komunitas yang sama. **[Keputusan ARD]** Simpan `community_attendees (id, community_id, email_normalized, created_at)` sebagai identitas stabil per komunitas (sesuai ADR-001 "identitas peserta memakai ID stabil"). Returning attendee dihitung dari `attendee_id` ini. Tidak ada penggabungan berdasarkan nama atau nomor WhatsApp.

### 9.5 Reservasi kuota

`quota_reservations`: `id`, `community_id`, `ticket_type_id`, `order_id`, `payment_id` (nullable sampai payment dibuat), `status` (`active`, `converted`, `released`), `expires_at`, `release_reason` (`expired`, `cancelled_by_participant`, `psp_create_failed`, `event_cancelled`, `payment_failed`), `created_at`, `updated_at`.

Reservasi disimpan sebagai baris, bukan hanya counter, agar pelepasan dapat dibuktikan terjadi satu kali dan tidak melepas kuota milik order lain. Hitungan reservasi aktif dihitung dari baris dengan `status = 'active' AND expires_at > now()` di dalam lock baris `ticket_types`.

## 10. Alur Kritis

### 10.1 Pendaftaran berbayar, reservasi kuota, dan webhook

```mermaid
sequenceDiagram
    autonumber
    actor P as Peserta
    participant API as API Registrasi
    participant DB as PostgreSQL
    participant PSP as PSP Sandbox
    participant WH as Webhook Handler
    participant JOB as Job Runner

    P->>API: POST registrasi + Idempotency-Key
    API->>DB: BEGIN
    API->>DB: Lock baris ticket_types (FOR UPDATE)
    API->>DB: Lepas reservasi kedaluwarsa tipe tiket ini (lazy)
    API->>DB: Hitung sisa kuota
    alt Kuota habis / penjualan tutup / event tidak aktif
        API->>DB: ROLLBACK
        API-->>P: Ditolak, kuota habis atau penjualan tutup
    else Email sudah punya pendaftaran aktif
        API->>DB: ROLLBACK (partial unique index)
        API-->>P: Ditolak + tawarkan Kirim ulang tiket
    else Kuota tersedia
        API->>DB: Buat registration pending_payment, order pending_payment,<br/>payment pending, reservasi active (expires_at sementara)
        API->>DB: COMMIT
    end
    API->>PSP: Buat payment QRIS/e-wallet (order_id, nominal, metode)
    alt PSP gagal membuat payment
        API->>DB: Tandai payment failed, lepas reservasi (sekali), order tetap bisa dicoba ulang
        API-->>P: Gagal membuat pembayaran, silakan coba lagi
    else PSP berhasil
        PSP-->>API: provider_payment_id, QR/redirect, expires_at dari PSP
        API->>DB: Simpan payment, set reservasi.expires_at = expires_at PSP,<br/>order.payment_expires_at = expires_at PSP
        API-->>P: Tampilkan QR / redirect + sisa waktu
    end

    PSP->>WH: Webhook pembayaran (mungkin duplikat / tidak berurutan)
    WH->>WH: Verifikasi signature dengan kredensial payment terkait
    alt Signature tidak valid
        WH-->>PSP: 401/403, catat tanpa data rahasia
    else Valid
        WH->>DB: INSERT webhook_inbox (unik), duplikat -> abaikan
        WH->>DB: Proses dalam transaksi (lihat 10.1.1)
        WH-->>PSP: 200
        WH->>JOB: after() dispatch outbox -> notifikasi
    end
```

Catatan:

- Reservasi dibuat **sebelum** pemanggilan PSP, di dalam transaksi singkat yang mengunci `ticket_types`. Pemanggilan PSP dilakukan **di luar** transaksi agar lock tidak ditahan selama panggilan jaringan. Selama menunggu respons PSP, reservasi memakai `expires_at` sementara (usulan 10 menit). Jika proses mati setelah commit tetapi sebelum menyimpan respons PSP, reservasi sementara akan kedaluwarsa dan dilepas oleh pelepasan lazy/terjadwal.
- Jika peserta membatalkan pembayaran, server meminta pembatalan ke PSP bila didukung, menandai payment `cancelled`, dan melepas reservasi secara idempotent.

#### 10.1.1 Logika pemrosesan webhook pembayaran

Semua langkah berikut berjalan dalam **satu transaksi database**:

1. Kunci baris `payments` terkait (`FOR UPDATE`), lalu `orders`, lalu `ticket_types` (urutan lock selalu sama untuk mencegah deadlock: `payments` → `orders` → `ticket_types`).
2. Cocokkan `provider_payment_id`/order reference, **nominal**, dan **mata uang** (IDR). Jika tidak cocok, jangan terbitkan tiket; catat `reconciliation_items` dengan alasan `amount_mismatch`.
3. Petakan status provider ke status internal.
4. Jika status masuk `pending` tetapi payment sudah final (`paid`, `expired`, `cancelled`, `failed`), abaikan (out-of-order tidak menurunkan status final).
5. Jika status masuk `paid`:
   - **Payment sudah `paid`:** webhook duplikat → tidak ada efek.
   - **Order sudah dibayar oleh payment lain:** pembayaran ganda → `reconciliation_items` + refund otomatis payment ini; tidak ada tiket tambahan.
   - **Reservasi masih `active` dan belum lewat `expires_at`:** payment → `paid`, reservasi → `converted`, order → `paid`, registrasi → `confirmed`, terbitkan tiket (`INSERT ... ON CONFLICT (registration_id) DO NOTHING`), tulis outbox `ticket.issued`.
   - **Reservasi sudah dilepas (kedaluwarsa/dibatalkan) — pembayaran terlambat:** lepas dulu reservasi kedaluwarsa lain pada tipe tiket ini (lazy), lalu periksa: event masih aktif (published, belum dibatalkan, belum selesai), sisa kuota > 0, dan email peserta belum punya pendaftaran aktif lain di event ini.
     - Jika semua terpenuhi: ambil 1 kuota, buat reservasi baru langsung `converted`, payment → `paid`, order → `paid`, registrasi → `confirmed`, terbitkan satu tiket, outbox `ticket.issued`.
     - Jika tidak: payment → `paid_late_unfulfilled` (dicatat sebagai pembayaran masuk), order → `reconciliation`, registrasi → `expired`/`failed` (tidak aktif), buat `reconciliation_items`, buat `refunds` otomatis dengan `idempotency_key = auto_refund:{payment_id}`, outbox `refund.requested`.
6. Jika status masuk `expired`, `cancelled`, atau `failed` final: payment → status tersebut; jika reservasi `active`, ubah menjadi `released` satu kali; order → `expired`/`cancelled` (peserta masih dapat mencoba bayar lagi selama eligible); registrasi → `expired` sehingga email dapat mendaftar lagi.
7. Tandai `webhook_inbox.processed_at`. Commit.

```mermaid
sequenceDiagram
    autonumber
    participant WH as Webhook Handler
    participant DB as PostgreSQL
    participant PSP as PSP Sandbox

    WH->>DB: BEGIN, lock payment, order, ticket_type
    WH->>DB: Cek order, nominal, mata uang
    alt Reservasi aktif
        WH->>DB: payment paid, reservasi converted, terbitkan tiket, outbox ticket.issued
    else Reservasi sudah dilepas (pembayaran terlambat)
        WH->>DB: Lepas reservasi kedaluwarsa lain (lazy), hitung sisa kuota
        alt Event aktif, kuota ada, email tidak punya pendaftaran aktif lain
            WH->>DB: Ambil 1 kuota, reservasi converted, terbitkan tiket, outbox ticket.issued
        else Kuota habis / event batal atau selesai / email sudah aktif
            WH->>DB: payment paid_late_unfulfilled, order reconciliation,<br/>reconciliation_items, refund otomatis (idempotency key), outbox refund.requested
        end
    end
    WH->>DB: COMMIT
    opt Refund otomatis dibuat
        WH->>PSP: Job refund.execute memanggil refund penuh 100%
        PSP-->>WH: Webhook/hasil refund
        WH->>DB: refund succeeded/failed, jika gagal tetap di rekonsiliasi untuk dicoba ulang owner/finance
    end
```

### 10.2 Penerbitan tiket dan pengiriman konfirmasi

```mermaid
sequenceDiagram
    autonumber
    participant SRC as Sumber (registrasi gratis / webhook paid)
    participant DB as PostgreSQL
    participant OBX as Outbox Dispatcher
    participant MSG as Communication
    participant MAIL as EmailProvider
    participant WA as MessagingProvider
    actor P as Peserta

    SRC->>DB: BEGIN
    SRC->>DB: INSERT ticket (qr_code_hash, link_token_hash, link_token_encrypted)<br/>ON CONFLICT (registration_id) DO NOTHING
    SRC->>DB: INSERT outbox_events ticket.issued
    SRC->>DB: COMMIT
    SRC-->>P: Halaman status menampilkan tautan tiket setelah transaksi sah
    OBX->>DB: Ambil outbox ticket.issued (SKIP LOCKED)
    OBX->>MSG: Buat notifikasi konfirmasi (dedupe_key confirmation:ticket_id)
    MSG->>DB: delivery email queued, delivery whatsapp queued jika opt-in
    MSG->>MAIL: Kirim email konfirmasi + tautan tiket
    opt Opt-in WhatsApp
        MSG->>WA: Kirim template konfirmasi
    end
    MSG->>DB: Catat status delivery, gagal sementara -> retry backoff, permanen -> dead
    Note over MSG,WA: Kegagalan WhatsApp tidak mengubah status tiket atau pembayaran
```

Untuk event gratis, registrasi, order Rp0, pemakaian kuota, dan penerbitan tiket terjadi dalam satu transaksi setelah lock `ticket_types`.

### 10.3 Check-in bersamaan

```mermaid
sequenceDiagram
    autonumber
    actor S1 as Staff A
    actor S2 as Staff B
    participant API as API Check-in
    participant DB as PostgreSQL

    par Scan bersamaan tiket yang sama
        S1->>API: POST check-in (event_id, kode QR)
    and
        S2->>API: POST check-in (event_id, kode QR)
    end
    API->>API: Validasi sesi, role, penugasan staff ke event
    API->>DB: Cari tiket via qr_code_hash
    alt Tiket tidak ditemukan
        API->>DB: Catat check_in_attempts invalid
        API-->>S1: invalid
    else Tiket milik event lain
        API-->>S1: wrong_event
    else Tiket cancelled / refund_pending / refunded
        API-->>S1: cancelled
    else Tiket valid
        API->>DB: INSERT check_ins (ticket_id, ...) ON CONFLICT (ticket_id) DO NOTHING RETURNING id
        alt Insert berhasil (satu pemenang)
            API->>DB: ticket -> checked_in, catat attempt valid
            API-->>S1: valid + nama peserta + tipe tiket
        else Konflik (sudah check-in)
            API->>DB: Baca waktu check-in pertama, catat attempt already_checked_in
            API-->>S2: already_checked_in + waktu pertama + nama + tipe tiket
        end
    end
```

- Input manual memakai endpoint dan aturan yang sama, dan selalu dicatat di audit log bersama identitas staff.
- Respons untuk check-in staff hanya berisi `result`, nama peserta, tipe tiket, dan waktu check-in pertama bila ada. Email, nomor WhatsApp, dan data pembayaran tidak pernah dikirim.
- UI hanya menampilkan hasil setelah respons server diterima; saat offline, UI menampilkan status tidak dapat memverifikasi.
- Jika tiket sedang `refund_failed` dan event masih aktif, tiket masih ditahan sebagai valid sampai owner/finance memutuskan (PAY-003); hasil check-in mengikuti status tiket saat itu.

### 10.4 Pembatalan event, refund massal, dan notifikasi

```mermaid
sequenceDiagram
    autonumber
    actor A as Owner/Admin
    participant API as API Event
    participant DB as PostgreSQL
    participant JOB as Job Runner
    participant PSP as PSP Sandbox
    participant MSG as Communication

    A->>API: Minta ringkasan dampak pembatalan
    API-->>A: Jumlah tiket aktif, order berbayar, reservasi pending, total refund
    A->>API: Step-up verifikasi email (jika memicu refund)
    A->>API: Konfirmasi pembatalan
    API->>DB: BEGIN
    API->>DB: event -> cancelled, tutup pendaftaran
    API->>DB: Lepas semua reservasi active (sekali per reservasi)
    API->>DB: Tiket aktif -> cancelled (tidak berlaku check-in)
    API->>DB: Batalkan reminder schedule
    API->>DB: Outbox event.cancelled, audit log (aktor, refund dipicu)
    API->>DB: COMMIT
    API-->>A: Event dibatalkan, refund dan notifikasi sedang diproses

    JOB->>DB: event.cancel_refunds: buat refund 100% untuk setiap order paid<br/>(unik per order, idempotency key)
    JOB->>PSP: Coba batalkan payment pending bila didukung
    loop Setiap refund
        JOB->>PSP: refund.execute (penuh)
        PSP-->>JOB: succeeded / pending / failed
        JOB->>DB: Perbarui refund, gagal -> tampil perlu tindakan
    end
    A->>API: Pilih template, lihat pratinjau dan jumlah penerima
    A->>API: Kirim notifikasi pembatalan
    API->>DB: Outbox event.cancellation_notice
    JOB->>MSG: Buat notifikasi per penerima (dedupe), WA jika opt-in, email untuk lainnya
    Note over JOB,MSG: Refund dan notifikasi diproses terpisah, status agregat menampilkan yang gagal
    PSP->>API: Pembayaran masuk setelah event dibatalkan
    API->>DB: Tidak terbitkan tiket, reconciliation + refund otomatis 100%
```

### 10.5 Login magic link

```mermaid
sequenceDiagram
    autonumber
    actor U as Owner/Admin/Finance/Staff
    participant API as API Auth
    participant DB as PostgreSQL
    participant MAIL as EmailProvider

    U->>API: POST /api/auth/magic-link (email)
    API->>API: Rate limit per email dan IP
    API->>DB: Simpan auth_tokens (hash, purpose login, expires 15 menit)
    API->>MAIL: Job kirim email berisi tautan
    API-->>U: Pesan sama untuk email terdaftar maupun tidak
    U->>API: GET /auth/verify?token=... (klik dari email)
    API-->>U: Halaman dengan tombol "Masuk" (token belum dikonsumsi)
    U->>API: POST /auth/verify (token)
    API->>DB: UPDATE auth_tokens SET consumed_at=now()<br/>WHERE hash cocok AND belum dipakai AND belum kedaluwarsa
    alt Token valid
        API->>DB: Buat user jika belum ada, buat session (hash, 30 hari)
        API-->>U: Set cookie sesi, redirect dashboard
    else Tidak valid / kedaluwarsa / sudah dipakai
        API-->>U: Tautan tidak berlaku, minta tautan baru
    end

    U->>API: Aksi sensitif (misalnya refund)
    API->>DB: Cek step_up_grants untuk user + aksi + resource
    alt Belum ada grant
        API->>MAIL: Kirim tautan verifikasi ulang (sekali pakai, 15 menit, terikat aksi)
        API-->>U: Minta selesaikan verifikasi lewat email
        U->>API: Konfirmasi tautan verifikasi
        API->>DB: Konsumsi token step-up, buat grant berumur pendek
    end
    U->>API: Ulangi aksi sensitif
    API->>DB: Pakai grant, jalankan aksi, audit log
    API-->>U: Hasil aksi
```

## 11. State Machine

### 11.1 Order

```mermaid
stateDiagram-v2
    [*] --> pending_payment: checkout berbayar
    [*] --> paid: registrasi gratis (order Rp0)
    pending_payment --> paid: pembayaran sah saat reservasi aktif
    pending_payment --> paid: pembayaran terlambat, kuota masih tersedia
    pending_payment --> expired: batas waktu PSP lewat
    pending_payment --> cancelled: peserta membatalkan pembayaran
    pending_payment --> pending_payment: percobaan pembayaran baru
    expired --> pending_payment: percobaan pembayaran baru (kuota tersedia)
    cancelled --> pending_payment: percobaan pembayaran baru (kuota tersedia)
    expired --> paid: pembayaran terlambat, kuota masih tersedia
    cancelled --> paid: pembayaran terlambat, kuota masih tersedia
    expired --> reconciliation: pembayaran terlambat tanpa kuota / event batal / email aktif lain
    cancelled --> reconciliation: pembayaran terlambat tanpa kuota / event batal / email aktif lain
    pending_payment --> reconciliation: pembayaran terlambat tanpa kuota
    paid --> refund_pending: refund diajukan (manual, massal, otomatis)
    refund_pending --> refunded: refund berhasil
    refund_pending --> refund_failed: refund gagal
    refund_failed --> refund_pending: owner/finance mencoba ulang
    reconciliation --> refunded: refund otomatis berhasil
    reconciliation --> reconciliation: refund otomatis gagal, tetap perlu tindakan
    refunded --> [*]
```

Catatan: order `expired` atau `cancelled` masih dapat menerima percobaan pembayaran baru untuk pendaftaran yang sama (REG-002), selama pendaftaran tersebut belum digantikan pendaftaran baru dengan email yang sama.

### 11.2 Payment

```mermaid
stateDiagram-v2
    [*] --> pending: payment dibuat di PSP
    [*] --> failed: PSP gagal membuat payment
    pending --> paid: webhook/cek status sah, reservasi aktif atau terlambat dengan kuota
    pending --> paid_late_unfulfilled: pembayaran sah terlambat tanpa tiket
    pending --> expired: batas waktu PSP lewat
    pending --> cancelled: dibatalkan peserta / event dibatalkan
    pending --> failed: gagal final dari PSP
    paid --> refunded: refund penuh berhasil
    paid_late_unfulfilled --> refunded: refund otomatis berhasil
    paid --> [*]
    refunded --> [*]
```

- Status final (`paid`, `paid_late_unfulfilled`, `expired`, `cancelled`, `failed`, `refunded`) tidak pernah kembali ke `pending`.
- `paid_late_unfulfilled` adalah status internal **[Keputusan ARD]** agar pembayaran terlambat yang direfund otomatis tercatat sebagai pembayaran masuk tetapi tidak dihitung sebagai tiket valid atau pendaftar (PAY-004). Alternatif: tetap `paid` + flag `fulfilled = false`.
- ADR-001 mencantumkan `partially_refunded`; tidak dipakai karena partial refund di luar MVP.

### 11.3 Tiket

```mermaid
stateDiagram-v2
    [*] --> valid: registrasi gratis sah / pembayaran sah
    valid --> checked_in: check-in pertama berhasil
    valid --> refund_pending: refund diajukan (tiket nonaktif untuk check-in)
    checked_in --> refund_pending: refund diajukan
    refund_pending --> refunded: refund berhasil (kuota dilepas)
    refund_pending --> refund_failed: refund gagal
    refund_failed --> refund_pending: percobaan ulang refund
    refund_failed --> valid: event masih aktif, owner/finance menahan tiket (audit log)
    valid --> cancelled: event dibatalkan / pendaftaran gratis dibatalkan
    checked_in --> cancelled: event dibatalkan
    refunded --> [*]
    cancelled --> [*]
```

Tiket menempati kuota pada status `valid`, `checked_in`, `refund_pending`, dan `refund_failed`. Kuota dilepas saat tiket menjadi `refunded` atau `cancelled` (kecuali event dibatalkan, yang kuotanya tidak dibuka kembali).

### 11.4 Refund

```mermaid
stateDiagram-v2
    [*] --> pending: refund dibuat (manual / pembatalan event / otomatis)
    pending --> succeeded: PSP mengonfirmasi
    pending --> failed: PSP menolak / error permanen / batas percobaan
    failed --> pending: dicoba ulang oleh owner/finance (dalam batas waktu refund)
    succeeded --> [*]
```

- `reason_type`: `participant_request`, `event_cancelled`, `late_payment_auto`, `duplicate_payment_auto`.
- Validasi sebelum dibuat: nominal = 100% jumlah dibayar peserta; untuk `participant_request`, waktu ≤ 24 jam sebelum event mulai; semua refund ≤ 7 hari setelah event selesai, atau batas PSP jika lebih pendek; step-up untuk refund manual dan pembatalan event.
- Saat refund `succeeded`: biaya platform order ditandai dibatalkan, tiket → `refunded`, kuota dilepas satu kali.

### 11.5 Pesan notifikasi (per kanal)

```mermaid
stateDiagram-v2
    [*] --> queued: delivery dibuat dari outbox
    queued --> sending: diambil job notification.send
    sending --> sent: provider menerima
    sending --> simulated: provider simulasi mencatat
    sending --> queued: gagal sementara, retry dengan backoff
    sending --> failed: gagal permanen
    sending --> dead: batas percobaan tercapai
    sent --> delivered: status provider (P1)
    delivered --> read: status provider bila tersedia (P1)
    sent --> failed: provider melaporkan gagal
    queued --> skipped: penerima tidak eligible (opt-out, tiket tidak valid, event batal)
    simulated --> [*]
    failed --> [*]
    dead --> [*]
    skipped --> [*]
```

- `simulated` dipisahkan agar pesan simulasi tidak dilaporkan sebagai diterima peserta (WA-005).
- P0 hanya menampilkan jumlah `failed` + `dead` per event, dipisah per kanal bila memungkinkan. Status detail adalah P1.

### 11.6 Reservasi kuota

```mermaid
stateDiagram-v2
    [*] --> active: peserta mulai membayar
    active --> converted: pembayaran sah
    active --> released: kedaluwarsa / dibatalkan peserta / gagal final / gagal membuat payment / event dibatalkan
    converted --> [*]
    released --> [*]
```

## 12. Strategi Concurrency dan Idempotency

### 12.1 Prinsip

1. **Database adalah sumber kebenaran dan penegak invariant.** Aturan yang harus benar saat bersamaan ditegakkan dengan transaksi, row lock, conditional update, dan unique index, bukan dengan pengecekan di aplikasi saja.
2. **Efek eksternal bersifat at-least-once.** Webhook, job, dan retry boleh terjadi berulang; efek bisnis harus idempotent.
3. **Panggilan jaringan tidak dilakukan sambil menahan lock.** Panggil PSP/WhatsApp/email di luar transaksi, lalu simpan hasilnya dengan conditional update.
4. **Urutan lock konsisten:** `payments` → `orders` → `registrations` → `ticket_types` → `tickets`.

### 12.2 Pengambilan kuota atomic

```sql
BEGIN;
-- 1. Serialisasi semua pengambilan kuota pada tipe tiket yang sama
SELECT id, quota FROM ticket_types WHERE id = $1 FOR UPDATE;

-- 2. Lepas reservasi kedaluwarsa (lazy), idempotent
UPDATE quota_reservations
SET status = 'released', release_reason = 'expired', updated_at = now()
WHERE ticket_type_id = $1 AND status = 'active' AND expires_at <= now();

-- 3. Hitung pemakaian
-- occupied = tiket dengan status valid/checked_in/refund_pending/refund_failed
-- held     = reservasi active dengan expires_at > now()

-- 4. Jika quota - occupied - held >= 1: insert registration/order/payment/reservasi
--    Jika tidak: ROLLBACK dan tolak
COMMIT;
```

Untuk perebutan kuota terakhir, transaksi kedua menunggu lock baris `ticket_types`, lalu melihat kuota sudah terpakai dan ditolak.

### 12.3 Pelepasan reservasi idempotent

```sql
UPDATE quota_reservations
SET status = 'released', release_reason = $2, updated_at = now()
WHERE id = $1 AND status = 'active'
RETURNING id;
```

Jika tidak ada baris yang dikembalikan, reservasi sudah dilepas atau sudah menjadi tiket; tidak ada efek lain. Pelepasan tidak pernah menyentuh reservasi order lain.

### 12.4 Idempotency key

| Operasi | Key | Perilaku saat duplikat |
| --- | --- | --- |
| Submit registrasi | Header `Idempotency-Key` dari klien, scope `registration:{event_id}` | Kembalikan hasil pertama; jika hash body berbeda, `409`. |
| Webhook PSP | `provider + provider_account_ref + event_key` (ID event provider, atau hash payload stabil bila tidak ada) | Abaikan, balas `200`. |
| Penerbitan tiket | `tickets.registration_id` unik | `ON CONFLICT DO NOTHING`. |
| Refund otomatis | `auto_refund:{payment_id}` | Tidak membuat refund kedua. |
| Refund manual | Unique refund aktif/berhasil per order | Permintaan kedua ditolak. |
| Refund ke PSP | Idempotency key refund dikirim ke PSP bila didukung; jika tidak, cek status refund sebelum mencoba ulang | Mencegah refund ganda di PSP. |
| Notifikasi | `dedupe_key` logis per jenis, event, penerima, versi jadwal, kanal | Tidak membuat pesan logis kedua. |
| Job | `jobs.dedupe_key` untuk job terjadwal | Tidak membuat job kedua. |

### 12.5 Retry, backoff, dan dead-letter

- Retry hanya untuk kegagalan sementara (timeout, 5xx, rate limit provider). Kesalahan permanen langsung `dead`.
- Backoff eksponensial dengan jitter dan batas percobaan (bagian 8.1).
- Sebelum mencoba ulang panggilan yang mungkin sudah berhasil di provider (misalnya refund atau pembuatan payment), periksa status di provider lebih dulu bila API mendukung.
- Job `dead` terlihat di halaman operasional dan dapat dijalankan ulang manual oleh pemilik proyek.

### 12.6 Tugas terjadwal

| Tugas | Frekuensi usulan | Fungsi | Cadangan jika terlambat |
| --- | --- | --- | --- |
| `payment.expire_holds` | Setiap 1 menit (worker compose) | Melepas reservasi kedaluwarsa | Evaluasi lazy saat pendaftaran baru/pembayaran terlambat. |
| `payment.reconcile_pending` | Setiap 15 menit | Cek payment lama `pending` ke PSP | Halaman status peserta memicu cek status. |
| `reminder.dispatch` | Setiap 1–5 menit | Menjalankan pengingat jatuh tempo | Tombol uji demo; evaluasi saat dashboard dibuka. |
| `outbox.dispatch` | Setiap kali runner jalan | Memproses outbox | `after()` setelah request. |
| `refund.poll_status` | Setiap 15 menit | Memperbarui refund `pending` | Webhook refund bila tersedia. |
| `maintenance.cleanup` | Harian | Hapus token kedaluwarsa, rate limit lama, sesuai retensi demo | — |

## 13. Interface Adapter Integrasi

Provider aktif dipilih lewat environment (`PAYMENT_PROVIDER`, `WHATSAPP_PROVIDER`, `EMAIL_PROVIDER`) tanpa mengubah logika bisnis (INT-001). Registry adapter berada di satu modul `src/adapters`.

### 13.1 PaymentProvider

```ts
type PaymentMethod = "qris" | "ewallet";
type InternalPaymentStatus =
  | "pending" | "paid" | "expired" | "cancelled" | "failed";
type InternalRefundStatus = "pending" | "succeeded" | "failed";

interface CreatePaymentInput {
  orderRef: string;            // referensi internal yang dikirim ke PSP
  amountIdr: number;           // integer rupiah = harga tiket
  method: PaymentMethod;
  customer: { name: string; email: string; phoneE164?: string };
  returnUrl: string;
  idempotencyKey: string;
}

interface CreatePaymentResult {
  providerPaymentId: string;
  status: InternalPaymentStatus;
  expiresAt: Date;             // batas waktu dari PSP; dipakai sebagai batas reservasi
  qris?: { qrString?: string; qrImageUrl?: string };
  ewallet?: { redirectUrl?: string; deeplinkUrl?: string; fallbackUrl?: string };
  raw?: unknown;               // disimpan terbatas untuk debugging, tanpa data rahasia
}

interface WebhookVerification {
  valid: boolean;
  eventKey?: string;           // identitas unik event untuk inbox
  providerPaymentId?: string;
  orderRef?: string;
  kind?: "payment" | "refund";
}

interface PaymentStatusResult {
  status: InternalPaymentStatus;
  amountIdr: number;
  currency: string;
  paidAt?: Date;
  pspFeeIdr?: number | null;   // null jika sandbox tidak menyediakan
}

interface RefundResult {
  providerRefundId?: string;
  status: InternalRefundStatus;
  failureReason?: string;
}

interface PaymentProvider {
  readonly name: "midtrans" | "xendit" | "fake";
  readonly mode: "sandbox" | "production";
  readonly capabilities: { cancelPayment: boolean; refund: boolean; refundWebhook: boolean };

  createPayment(input: CreatePaymentInput, creds: ProviderCredentials): Promise<CreatePaymentResult>;
  cancelPayment?(providerPaymentId: string, creds: ProviderCredentials): Promise<void>;
  getPaymentStatus(providerPaymentId: string, creds: ProviderCredentials): Promise<PaymentStatusResult>;
  verifyWebhook(req: { headers: Record<string, string>; rawBody: string }, creds: ProviderCredentials): WebhookVerification;
  parseWebhook(rawBody: string): { kind: "payment" | "refund"; status: InternalPaymentStatus | InternalRefundStatus };
  refundFull(input: { providerPaymentId: string; amountIdr: number; idempotencyKey: string; reason: string }, creds: ProviderCredentials): Promise<RefundResult>;
  getRefundStatus?(providerRefundId: string, creds: ProviderCredentials): Promise<RefundResult>;
  checkCredentials(creds: ProviderCredentials): Promise<{ ok: boolean; detectedMode?: "sandbox" | "production"; message?: string }>;
}
```

Implementasi:

- `MidtransSandboxAdapter` **atau** `XenditSandboxAdapter`: dipilih sebelum M2 setelah spike (PRD bagian 16). Spike harus membuktikan QRIS/e-wallet, signature webhook, expiry, pembatalan, dan refund di sandbox.
- `FakePaymentProvider`: untuk automated test dan pengembangan tanpa akun PSP. Menyimpan payment di memori/database test, dapat memicu webhook bertanda tangan uji, termasuk duplikat, out-of-order, dan pembayaran setelah expiry. Mendukung simulasi pembayaran dari UI hanya jika `APP_ENV != demo-public` atau di komunitas demo dengan penanda jelas.
- Jika PSP tidak mengembalikan `expiresAt`, adapter memakai durasi default yang dikonfigurasi dan didokumentasikan sebagai perbedaan sandbox. **[Keputusan ARD]** Nilai default diusulkan saat spike PSP.

### 13.2 MessagingProvider (WhatsApp)

```ts
type TemplateName =
  | "registration_confirmation"
  | "event_reminder"
  | "event_updated"
  | "event_cancelled";

interface SendTemplateInput {
  toE164: string;
  template: TemplateName;
  language: "id";
  variables: Record<string, string>;  // nama event, jadwal, tautan tiket, dll.
  idempotencyKey: string;             // = dedupe delivery
}

interface SendResult {
  providerMessageId?: string;
  status: "sent" | "simulated" | "failed";
  retryable?: boolean;
  errorCode?: string;                 // aman ditampilkan, tanpa isi pesan
}

interface MessagingProvider {
  readonly name: "simulated" | "meta_cloud";
  sendTemplate(input: SendTemplateInput): Promise<SendResult>;
  verifyStatusWebhook?(req: { headers: Record<string, string>; rawBody: string }): boolean;
  parseStatusWebhook?(rawBody: string): Array<{ providerMessageId: string; status: "sent" | "delivered" | "read" | "failed" }>;
}
```

Implementasi:

- `SimulatedWhatsAppProvider` (default lokal dan demo publik): tidak mengirim apa pun; mencatat jenis pesan dan data yang disamarkan. Isi simulasi yang memuat tautan hanya dapat dilihat di lingkungan lokal atau pratinjau demo dengan data fiktif. Hasil selalu `simulated`.
- `MetaCloudApiTestProvider`: mengirim lewat Meta WhatsApp Cloud API memakai nomor tes, hanya ke nomor penerima yang terdaftar. Status pengiriman diterima lewat webhook (P1 untuk tampilan detail).

### 13.3 EmailProvider

```ts
type EmailTemplate =
  | "magic_link" | "step_up" | "invitation"
  | "ticket_confirmation" | "ticket_resend"
  | "online_event_reminder" | "event_updated" | "event_cancelled";

interface SendEmailInput {
  to: string;
  template: EmailTemplate;
  variables: Record<string, string>;
  idempotencyKey: string;
}

interface EmailProvider {
  readonly name: "resend" | "smtp" | "simulated";
  send(input: SendEmailInput): Promise<{ providerMessageId?: string; status: "sent" | "simulated" | "failed"; retryable?: boolean; errorCode?: string }>;
}
```

Implementasi:

- `ResendEmailProvider`: demo publik untuk komunitas non-demo. Wajib `RESEND_API_KEY` dan `EMAIL_FROM`. Respons gagal (termasuk HTTP 429/batas harian) dikembalikan sebagai `failed` dan dicatat tanpa PII; tidak dialihkan diam-diam ke simulasi.
- `SmtpEmailProvider`: lokal ke Mailpit di docker-compose (`localhost:1025`), atau SMTP lain dengan TLS. Kredensial `SMTP_USER`/`SMTP_PASSWORD` harus berpasangan; host remote wajib TLS.
- `SimulatedEmailProvider`: komunitas demo, test, dan saat kuota email harian habis untuk pesan non-kritis. Data penerima disamarkan; tautan asli hanya terlihat di lingkungan lokal atau pratinjau demo berdata fiktif dengan `EMAIL_SIMULATION_SHOW_LINKS=true`. Magic link untuk pengguna non-demo tidak boleh diam-diam disimulasikan; kegagalan harus tercatat dan terlihat.
- Provider dipilih lewat `EMAIL_PROVIDER` (`smtp`, `resend`, atau `simulated`; default `simulated`) melalui registry di `src/adapters/email/`. Semua provider memakai kontrak template dan validasi input yang sama.

### 13.4 StorageProvider

```ts
interface StorageProvider {
  putPublicImage(input: { key: string; contentType: "image/png" | "image/jpeg" | "image/webp"; bytes: Uint8Array }): Promise<{ url: string }>;
  delete(key: string): Promise<void>;
}
```

Validasi ukuran dan tipe file dilakukan sebelum unggah (ADR-001 bagian 3.6). Batas ukuran usulan 2 MB **[Keputusan ARD]**.

## 14. Arsitektur Keamanan dan Privasi

### 14.1 Autentikasi

- Magic link dan step-up: token acak dari CSPRNG minimal 256 bit, disimpan sebagai `sha256`, sekali pakai, 15 menit, dikonsumsi hanya lewat POST dari tombol konfirmasi.
- Sesi: token acak 256 bit di cookie `HttpOnly; Secure; SameSite=Lax`, hash disimpan di server, 30 hari, dapat dicabut.
- Tidak ada password di MVP, sehingga tidak ada penyimpanan atau reset password.
- Login demo hanya untuk user demo yang terikat komunitas demo.

### 14.2 Otorisasi

- RBAC berbasis komunitas ditegakkan di server lewat guard terpusat `requireCommunityRole(communityId, allowedRoles)` dan `requireEventAssignment(eventId)` untuk check-in staff.
- Setiap handler API dashboard memanggil guard sebelum membaca/menulis data. Server Actions dan Route Handlers memakai guard yang sama.
- Resource komunitas lain menghasilkan `404`.
- Aksi sensitif memeriksa `step_up_grants` yang terikat user, aksi, dan resource.
- Test otorisasi matriks role × endpoint menjadi bagian CI (kriteria rilis 6).

### 14.3 Token tiket dan QR

- Kode QR: acak ≥128 bit, tidak memuat nama, email, telepon, atau ID berurutan.
- Token tautan tiket: acak ≥128 bit (usulan 256 bit), berbeda dari kode QR, disimpan sebagai hash. Hasil scan QR tidak memberi akses ke halaman tiket.
- Tautan tiket kedaluwarsa pada `ends_at + 7 hari`; setelah itu halaman hanya menyatakan tautan kedaluwarsa tanpa data peserta.
- Token pada URL dapat bocor lewat header `Referer`; halaman tiket mengirim `Referrer-Policy: no-referrer` dan tidak memuat resource pihak ketiga.

### 14.4 Webhook

- Verifikasi signature/token webhook memakai kredensial yang sesuai dengan payment terkait (COMM-003), dengan perbandingan constant-time.
- Body dibaca sebagai raw body sebelum parsing.
- Webhook tidak valid ditolak dan dicatat tanpa signature atau kredensial.
- Replay ditangani oleh inbox unik dan pemeriksaan status; status final tidak diturunkan.
- Endpoint webhook tidak memakai cookie/sesi dan tidak menerima perubahan dari return URL browser.

### 14.5 Rate limiting

Disimpan di PostgreSQL (tabel `rate_limits`, fixed window atau sliding window sederhana) karena instance serverless tidak berbagi memori. **[Keputusan ARD]**

| Endpoint | Kunci | Batas usulan |
| --- | --- | --- |
| Permintaan magic link | email + IP | 5 per 15 menit per email; 20 per 15 menit per IP |
| Konsumsi magic link | IP | 20 per 15 menit |
| Registrasi | IP + event | 10 per 10 menit per IP |
| Kirim ulang tiket | email + IP | 3 per 15 menit per email; 10 per 15 menit per IP |
| Login demo | IP | 20 per 10 menit |
| Check-in | sesi staff | longgar, misalnya 120 per menit |
| Endpoint internal job | — | hanya dengan secret |

Angka batas adalah usulan awal dan dapat disesuaikan saat pengujian.

### 14.6 Secret dan kredensial

- Semua secret dibaca dari environment variables; repository hanya memuat `.env.example` tanpa nilai.
- Kredensial sandbox organizer dienkripsi AES-256-GCM dengan `CREDENTIALS_ENCRYPTION_KEY`; rotasi kunci didukung lewat versi kunci.
- Aktifkan secret scanning GitHub dan pemeriksaan secret di CI.
- Demo publik tidak memakai kredensial production (kriteria rilis 10).

### 14.7 Perlindungan data pribadi dan log

- Log terstruktur tidak memuat nama, email, nomor telepon, isi pesan, token tiket, magic link, signature, atau kredensial. Gunakan ID internal dan email yang di-hash bila perlu korelasi.
- Instrumentasi produk (PRD bagian 12) disimpan di database/log sendiri tanpa PII.
- Provider simulasi mencatat data yang disamarkan.
- Check-in staff hanya menerima nama dan tipe tiket.
- Tautan pertemuan online hanya untuk tiket valid dan kanal pribadi.

### 14.8 Ekspor CSV

- Nilai yang diawali `=`, `+`, `-`, `@`, tab, atau carriage return diberi awalan apostrof (`'`) untuk menetralkan formula injection.
- Ekspor mengikuti filter dan hak akses; tidak memuat tautan aman halaman tiket.
- Peringatan data pribadi ditampilkan sebelum unduh.

### 14.9 Catatan OWASP yang relevan

| Risiko | Mitigasi |
| --- | --- |
| Broken Access Control | Guard terpusat, filter `community_id`, test matriks akses. |
| Cryptographic Failures | HTTPS, token di-hash, kredensial terenkripsi. |
| Injection | Query berparameter lewat ORM/SQL parameter; validasi Zod. |
| Insecure Design | State machine eksplisit, idempotency, webhook sebagai satu-satunya bukti pembayaran. |
| Security Misconfiguration | Validasi env saat startup, header keamanan (CSP, `Referrer-Policy`, `X-Content-Type-Options`), banner demo. |
| Identification and Authentication Failures | Token sekali pakai, rate limit, respons login netral. |
| Software and Data Integrity Failures | Lockfile, dependency scanning (Dependabot), CI. |
| Security Logging and Monitoring Failures | Log webhook gagal, audit log, job dead-letter. |
| Server-Side Request Forgery | Tidak ada fetch URL dari input pengguna; URL PSP/provider tetap dari konfigurasi. |
| Cross-Site Request Forgery | Cookie `SameSite=Lax`, pemeriksaan `Origin` pada request mutasi berbasis cookie. |

### 14.10 Privasi dan retensi

- Demo meminta pengunjung memakai data fiktif; tersedia syarat penggunaan demo, kebijakan privasi, kebijakan refund, dan copy persetujuan WhatsApp.
- Retensi dan penghapusan data demo menunggu keputusan PRD bagian 16; desain menyediakan penghapusan data peserta berdasarkan email oleh pemilik proyek.
- Repository menyediakan `SECURITY.md` untuk pelaporan masalah keamanan.

## 15. Arsitektur Deployment

### 15.1 Demo publik (hosting gratis)

```mermaid
flowchart LR
    U["Browser pengunjung"] -->|HTTPS| V["Vercel Hobby<br/>Next.js: halaman + API + webhook + job runner"]
    V -->|koneksi pooled| S[("Supabase free<br/>PostgreSQL")]
    V --> ST["Supabase Storage<br/>logo/cover"]
    V --> R["Resend free<br/>email non-demo"]
    V --> SIM["Provider simulasi<br/>WA + email komunitas demo"]
    V --> MT["Meta Cloud API<br/>nomor tes (opsional)"]
    PSP["PSP Sandbox"] -->|webhook| V
    V --> PSP
    GH["GitHub Actions terjadwal<br/>(pemicu job)"] -->|POST + secret| V
    VC["Vercel Cron harian<br/>(sapuan cadangan)"] --> V
```

### 15.2 Lokal dan self-host (docker-compose)

```mermaid
flowchart LR
    DEV["Browser developer"] -->|http://localhost:3000| APP["service app<br/>Next.js"]
    WRK["service worker<br/>loop job runner"] --> DB
    APP --> DB[("service db<br/>PostgreSQL")]
    APP --> MP["service mailpit<br/>SMTP + UI email"]
    WRK --> MP
    APP --> SIM["Provider simulasi WA"]
    TUN["Tunnel webhook (opsional)"] --> APP
    PSP["PSP Sandbox"] --> TUN
```

- Image aplikasi yang sama dipakai untuk `app` dan `worker`; `worker` menjalankan perintah runner loop.
- Migration dijalankan saat startup atau lewat perintah `npm run db:migrate`; seed lewat `npm run db:seed`.

### 15.3 Lingkungan

| Lingkungan | `APP_ENV` | Database | Email | WhatsApp | Pembayaran |
| --- | --- | --- | --- | --- | --- |
| Lokal | `local` | Postgres compose | Mailpit | simulasi | fake atau sandbox |
| CI | `test` | Postgres service container | simulasi | simulasi | fake |
| Demo publik | `demo` | Supabase free | Resend (non-demo), simulasi (demo) | simulasi default, Meta tes opsional | sandbox |
| Self-host | `selfhost` | Postgres compose | SMTP pilihan developer | simulasi atau Meta | sandbox atau production milik developer |

### 15.4 Daftar environment variables

| Variabel | Wajib | Keterangan |
| --- | --- | --- |
| `APP_ENV` | Ya | `local`, `test`, `demo`, `selfhost` |
| `APP_BASE_URL` | Ya | URL publik untuk tautan tiket dan magic link |
| `DATABASE_URL` | Ya | Koneksi PostgreSQL (pooled untuk serverless) |
| `DIRECT_DATABASE_URL` | Opsional | Koneksi langsung untuk migration manual dari komputer owner; jangan diisi di Vercel |
| `SESSION_SECRET` | Ya | Pepper untuk hash token sesi/magic link |
| `TOKEN_ENCRYPTION_KEY` | Ya | Enkripsi token tautan tiket yang disimpan untuk kirim ulang |
| `CREDENTIALS_ENCRYPTION_KEY` | Ya | Enkripsi kredensial sandbox organizer |
| `JOB_RUNNER_SECRET` | Ya | Proteksi endpoint internal job |
| `PAYMENT_PROVIDER` | Ya | `midtrans`, `xendit`, atau `fake` |
| `PAYMENT_MODE` | Tidak | Default `sandbox` jika kosong; `production`/`live` ditolak di `APP_ENV=demo`; self-host dapat memakai production dengan kredensial sendiri |
| `PSP_SERVER_KEY` / `PSP_SECRET_KEY` | Jika sandbox | Kredensial sandbox platform |
| `PSP_WEBHOOK_SECRET` | Jika dipakai provider | Verifikasi webhook |
| `ALLOW_ORGANIZER_PSP_CREDENTIALS` | Tidak | Mengizinkan organizer menyimpan kredensial sandbox sendiri (keputusan PRD bagian 16) |
| `WHATSAPP_PROVIDER` | Ya | `simulated` (default) atau `meta_cloud` |
| `META_WA_ACCESS_TOKEN`, `META_WA_PHONE_NUMBER_ID`, `META_WA_APP_SECRET`, `META_WA_VERIFY_TOKEN` | Jika `meta_cloud` | Nomor tes Meta |
| `EMAIL_PROVIDER` | Tidak | `resend`, `smtp`, atau `simulated`; default `simulated` |
| `RESEND_API_KEY`, `EMAIL_FROM` | Jika `resend` | Pengirim email dari domain terverifikasi di Resend |
| `SMTP_HOST`, `SMTP_PORT` | Tidak | Default `localhost:1025` untuk Mailpit lokal |
| `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` | Tidak | TLS langsung dan kredensial SMTP opsional; user/password harus berpasangan |
| `EMAIL_SIMULATION_SHOW_LINKS` | Tidak | Default `false`; hanya `true` untuk lokal atau pratinjau demo berdata fiktif, bukan demo publik |
| `EMAIL_DAILY_LIMIT` | Tidak | Usulan 100 untuk memantau batas paket gratis |
| `DEMO_FORCE_SIMULATION` | Tidak | Paksa simulasi untuk komunitas demo (default true) |
| `DEMO_LOGIN_ENABLED` | Tidak | Aktifkan tombol login demo |
| `STORAGE_PROVIDER` | Tidak | `supabase`, `local` |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET` | Jika `supabase` | Penyimpanan gambar |
| `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` | P1 | Login Google; kosong berarti nonaktif |
| `LOG_LEVEL` | Tidak | Default `info` |

### 15.5 CI (GitHub Actions)

Workflow `ci.yml` pada pull request dan push ke branch utama:

1. Install dependency (lockfile), cache.
2. `lint` dan `typecheck`.
3. Jalankan service container PostgreSQL, `db:migrate`.
4. Unit test dan integration test (webhook, concurrency, kuota, check-in, otorisasi).
5. Build aplikasi.
6. E2E Playwright untuk alur utama (dapat memakai `FakePaymentProvider`).
7. Pemeriksaan secret.

## 16. Observability untuk Skala Demo

| Kebutuhan PRD | Rancangan |
| --- | --- |
| Log terstruktur | Logger JSON (misalnya pino) dengan `request_id`, `community_id`, `event_id`, `order_id`, tanpa PII. Dilihat lewat log hosting atau `docker compose logs`. |
| Health check | `GET /api/health` memeriksa koneksi database; berguna mendeteksi Supabase yang dijeda. |
| Error tracking | Cukup log error terstruktur + log hosting gratis. Layanan error tracking gratis opsional jika owner mau. **[Keputusan ARD]** |
| Webhook gagal / signature tidak valid | Log + hitungan di halaman operasional pemilik. |
| Payment lama `pending` | Query daftar payment `pending` melewati `expires_at`. |
| Perbedaan rekonsiliasi | Halaman rekonsiliasi (PAY-004). |
| Antrean dan dead-letter | Halaman operasional: jumlah job per status, daftar `dead`, tombol jalankan ulang. |
| Kegagalan penerbitan tiket | Log error + inbox webhook yang belum diproses. |
| Kegagalan WhatsApp/email dan batas paket gratis | Hitungan delivery gagal; penghitung email terkirim per hari dibanding `EMAIL_DAILY_LIMIT`. |
| Keterlambatan dashboard | Jika projector dipakai, tampilkan `last_projected_at`; jika on-demand, waktu query. |
| Error rate dan ketersediaan | Log hosting. |

Halaman operasional hanya untuk pemilik proyek (flag `users.is_platform_owner`), bukan untuk organizer demo.

## 17. Batas Paket Gratis dan Cara Desain Mengatasinya

| Batas | Dampak | Cara desain mengatasi |
| --- | --- | --- |
| Vercel Hobby cron hanya sekali per hari, presisi per jam | Pelepasan kuota dan pengingat tidak bisa mengandalkan cron Vercel | Kebenaran kuota dijaga evaluasi lazy di transaksi; pengingat dipercepat pemicu berkala (GitHub Actions terjadwal) dan tombol uji demo; cron harian hanya sapuan cadangan. |
| Fungsi serverless punya batas durasi (maksimum 300 detik di Hobby) dan tidak ada proses latar yang hidup terus | Worker tidak bisa berjalan terus | Job runner dipanggil singkat, memproses batch sampai batas waktu aman, dan melanjutkan di panggilan berikutnya; lock job kedaluwarsa dikembalikan ke antrean. |
| Fungsi serverless dapat berjalan paralel | Job bisa diambil ganda | `FOR UPDATE SKIP LOCKED` dan handler idempotent. |
| Koneksi database terbatas di serverless | Koneksi habis | Gunakan connection pooler dan jumlah koneksi kecil per instance. |
| Supabase free menjeda proyek setelah 1 minggu tidak aktif | Demo tidak bisa dibuka | Health check, runbook aktivasi ulang, migration + seed untuk memulihkan data demo; periksa demo sebelum membagikan tautan. |
| Resend free 100 email per hari | Magic link/tiket gagal terkirim | Komunitas demo memakai email simulasi; login demo tidak butuh email; rate limit; pantau pemakaian harian; tampilkan kegagalan. |
| Kemampuan email gratis mengirim ke penerima tanpa domain terverifikasi | Email tidak diterima pengunjung | Verifikasi sebelum memilih provider (keputusan PRD bagian 16); login demo dan Mailpit lokal sebagai cadangan. |
| Nomor tes Meta hanya ke nomor terdaftar | WhatsApp langsung terbatas | Simulasi sebagai jalur utama demo. |
| Filesystem Vercel tidak persisten | Unggahan hilang | Object storage untuk demo publik; volume lokal untuk self-host. |
| Jadwal GitHub Actions dapat terlambat atau dinonaktifkan setelah 60 hari tanpa aktivitas repository | Pemicu berkala tidak tepat waktu | Tidak dijadikan penentu kebenaran; runbook memeriksa workflow aktif. |

## 18. Strategi Pengujian

| Level | Cakupan | Alat |
| --- | --- | --- |
| Unit | Perhitungan biaya 5% dibulatkan ke atas (termasuk Rp12.345 → Rp618 dan nilai bulat), normalisasi email/telepon, transisi state machine, pemetaan status provider, netralisasi CSV, masa berlaku tautan tiket, batas waktu refund | Vitest |
| Integration (Postgres nyata) | Semua invariant bagian 9.3 dan alur bagian 10 | Vitest + Postgres service container |
| Contract adapter | Setiap adapter pembayaran/WhatsApp/email memenuhi interface; payload sandbox contoh dipetakan benar | Vitest + fixture |
| E2E | Alur utama event gratis dan berbayar sampai check-in, dashboard, refund | Playwright |
| Aksesibilitas | Pemeriksaan otomatis WCAG 2.1 AA + pemeriksaan manual keyboard | axe + Playwright |
| Performa | Respons check-in server p95 < 2 detik pada beban pengujian demo yang dicatat di README | Skrip beban sederhana |

### 18.1 Pemetaan ke kriteria rilis demo publik (PRD bagian 15)

| # | Kriteria rilis | Pengujian |
| --- | --- | --- |
| 1 | Event gratis dan berbayar end-to-end di demo publik | E2E Playwright di demo publik + uji manual tercatat. |
| 2 | Transaksi sandbox dibayar, satu tiket, refund penuh | E2E dengan sandbox PSP. |
| 3 | Duplicate webhook, out-of-order webhook, perebutan kuota terakhir, pembayaran terlambat, retry worker, dua check-in bersamaan lulus di CI | Integration test dengan request paralel (`Promise.all`) dan `FakePaymentProvider`: kirim webhook sama dua kali; kirim `pending` setelah `paid`; N request registrasi bersamaan pada kuota 1; bayar setelah expiry dengan kuota ada dan kuota habis; jalankan job yang sama dua kali; dua check-in paralel untuk tiket sama. |
| 4 | Peserta menolak WhatsApp tetap dapat tiket lewat email | Integration: tidak ada delivery WA, ada delivery email. |
| 5 | Pengingat dan notifikasi perubahan hanya ke penerima eligible, tidak duplikat setelah retry | Integration: tiket dibatalkan/direfund tidak menerima; ubah jadwal menaikkan versi; retry tidak menggandakan. |
| 6 | Check-in staff, akun demo, anggota komunitas lain tidak dapat mengakses data tidak berhak | Test matriks otorisasi. |
| 7 | Magic link, sesi, step-up, masa berlaku tautan tiket, kirim ulang tiket | Integration + E2E: token sekali pakai, GET tidak mengonsumsi, kedaluwarsa 15 menit, tautan tiket setelah 7 hari, respons kirim ulang selalu sama. |
| 8 | Nilai dashboard sampel sama dengan perhitungan dari sumber | Integration: bandingkan dashboard dengan hitungan langsung dari data seed. |
| 9 | Data contoh dan login demo | E2E login demo; seed idempotent. |
| 10 | Tidak memakai kredensial production, penanda demo | Test konfigurasi + pemeriksaan UI. |
| 11 | Backup/restore atau migration + seed, pencatatan error, runbook | Uji manual terdokumentasi. |
| 12–14 | Dokumen legal singkat, README, lisensi, tidak ada defect kritis | Review manual. |

Tambahan integration test: pendaftaran email sama secara bersamaan, dua refund bersamaan, pelepasan reservasi dua kali, kegagalan PSP saat membuat payment melepas reservasi, pembayaran masuk setelah event dibatalkan.

## 19. Perbedaan dengan ADR-001 / ADR yang Perlu Diperbarui

ADR-001 ditulis untuk private beta dengan pembayaran production dan masih berstatus *Proposed*. Keputusan berikut tetap dipakai, sebagian disesuaikan, atau tidak lagi berlaku.

### 19.1 Keputusan ADR-001 yang tetap dipakai

- Modular monolith dengan aplikasi web/API dan background worker.
- PostgreSQL sebagai sumber kebenaran.
- Durable job queue, transactional outbox, durable inbox webhook.
- Adapter untuk PSP dan WhatsApp; satu PSP aktif.
- Return URL bukan bukti pembayaran.
- Uang sebagai integer rupiah; waktu disimpan UTC.
- PWA online-first; offline-first ditunda.
- Multi-tenancy dengan `community_id` dan otorisasi server.
- Unique constraint untuk tiket per order/registrasi dan check-in per tiket.
- Retry dengan backoff dan dead-letter; WhatsApp resmi, bukan gateway tidak resmi.

### 19.2 Konflik dan penyesuaian

| # | ADR-001 | PRD v0.2 / ARD ini | Tindakan yang disarankan |
| --- | --- | --- | --- |
| 1 | Model dana: settlement langsung ke akun organizer/connected account jika didukung PSP; spike settlement organizer dan KYC. | Tidak ada uang sungguhan, KYC, split payment, settlement, atau payout. Organizer memilih sandbox platform atau kredensial sandbox sendiri (COMM-003). | ADR-001 bagian 3.1 "Model dana" dan validasi 7.1/7.4 menjadi tidak berlaku untuk demo; pindahkan ke catatan jalur production. |
| 2 | Modul Pricing & Billing mencakup paket langganan dan pajak; pertanyaan terbuka harga paket Gratis/Pro. | Biaya langganan Pro tidak diaktifkan. Biaya platform 5% ditanggung organizer, dibulatkan ke atas, hanya dihitung. | Ganti menjadi modul Pricing & Fees dengan aturan biaya 5% dan snapshot. |
| 3 | State machine payment memuat `paid -> partially_refunded`. | Partial refund tidak tersedia di MVP; refund selalu 100%. | Hapus `partially_refunded` dari state machine MVP; tambahkan status pembayaran terlambat. |
| 4 | Asumsi satu penyedia WhatsApp resmi. | Provider simulasi default + Meta Cloud API nomor tes. | Perbarui asumsi; adapter WhatsApp memiliki implementasi simulasi. |
| 5 | Background worker sebagai komponen; tidak membahas keterbatasan hosting. | Hosting gratis membatasi worker dan proses terjadwal; Vercel Hobby cron sekali per hari. | Tambahkan desain worker berbasis database dengan pemicu per lingkungan dan evaluasi lazy. |
| 6 | Analytics read model diperbarui asynchronous dari domain event; projector dapat di-rebuild. | Target dashboard 5 menit tetap; skala demo kecil. | ARD mengusulkan agregasi on-demand untuk P0 (Opsi B). Jika owner memilih tetap projector, ADR-001 tetap berlaku. |
| 7 | Metrik awal mencakup conversion rate pendaftaran dan cohort sederhana. | Definisi dashboard PRD bagian 9 tidak memuat keduanya. | Tidak dikerjakan di MVP kecuali owner menambahkannya. |
| 8 | Dashboard menyebut "pendapatan platform" sebagai metrik terpisah. | Biaya platform hanya dihitung dan ditampilkan; laporan menjelaskan tidak benar-benar dipungut. | Gunakan istilah "biaya platform (dihitung)". |
| 9 | Audit log untuk perubahan payout. | Tidak ada payout; audit untuk perubahan pengaturan pembayaran sandbox. | Ganti "payout" menjadi "pengaturan pembayaran". |
| 10 | Automation WhatsApp mencakup pesan pembayaran kedaluwarsa bila relevan. | PRD v0.2 tidak mewajibkan pesan kedaluwarsa. | Tidak masuk P0. |
| 11 | ADR-001 tidak membahas autentikasi, reservasi kuota, atau mode demo. | AUTH-001, EVT-002/PAY-001 reservasi kuota, DEMO-001, INT-001 email adapter. | Tambahkan keputusan autentikasi magic link, reservasi kuota, adapter email, dan mode demo ke ADR lanjutan. |
| 12 | Framework dan vendor dipilih setelah spike; ADR lanjutan "pemilihan stack aplikasi dan strategi deployment/observability". | PRD v0.2 bagian 3 menyebut keputusan teknis final ditulis dalam ADR-001. | Stack di ARD ini masih usulan; tetapkan lewat ADR-002. |
| 13 | Pemilik keputusan: Product, Engineering, Finance, dan Operations. | Proyek dikerjakan owner sendiri sebagai portofolio. | Pemilik keputusan cukup owner. |

## 20. Risiko, Technical Debt, dan Keputusan Terbuka

### 20.1 Risiko teknis

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Pemicu job di demo publik terlambat | Pengingat atau pelepasan kuota tertunda di tampilan | Evaluasi lazy untuk kuota; tombol uji pengingat; status kedaluwarsa dihitung dari `expires_at` saat dibaca. |
| Perilaku sandbox PSP berbeda (expiry, biaya, refund) | Alur berbeda dari asumsi | Spike PSP sebelum M2; `FakePaymentProvider` untuk kasus tepi; dokumentasikan perbedaan. |
| Batas email gratis | Magic link tidak terkirim | Simulasi untuk komunitas demo, login demo, pemantauan kuota harian. |
| Supabase dijeda | Demo mati | Health check dan runbook. |
| Token tautan tiket disimpan terenkripsi untuk kirim ulang | Jika kunci bocor, tautan dapat dipulihkan | Kunci hanya di env; alternatif rotasi token saat kirim ulang. |
| Penolakan email duplikat mengungkapkan pendaftaran | Privasi peserta | Rate limit registrasi; tidak menampilkan data pendaftaran sebelumnya (risiko yang diterima PRD). |
| Akun demo publik disalahgunakan | Data demo rusak | Batasi izin akun demo, rate limit, reset demo. |
| Modular monolith menjadi sulit dirawat | Kecepatan pengembangan turun | Batas modul dan interface eksplisit, review struktur folder. |

### 20.2 Technical debt yang diterima

- Rate limiting di PostgreSQL lebih lambat daripada Redis, tetapi cukup untuk skala demo.
- Dashboard on-demand (jika dipilih) perlu diganti read model bila data membesar.
- Tidak ada monitoring/alert 24 jam.
- Status pengiriman detail WhatsApp ditunda ke P1.
- Multi tipe tiket (P1) belum diuji, tetapi model data sudah mendukung.

### 20.3 Keputusan arsitektur terbuka

| Keputusan | Usulan ARD | Batas waktu |
| --- | --- | --- |
| Stack aplikasi (Next.js, Drizzle) | Seperti bagian 4 | Sebelum M1 |
| Mekanisme pemicu job di demo publik | GitHub Actions terjadwal + `after()` + lazy + cron harian cadangan | Sebelum M1 |
| PSP sandbox | Midtrans atau Xendit setelah spike | Sebelum M2 |
| Penyedia email | Resend free atau lainnya | Sebelum M1 |
| Dashboard projector vs on-demand | On-demand untuk P0 | Sebelum M4 |
| Penyimpanan token tautan tiket untuk kirim ulang | Simpan terenkripsi | Sebelum M1 |
| Kredensial sandbox organizer di demo publik | Ikuti keputusan PRD bagian 16 | Sebelum M2 |
| Reset demo terjadwal dan retensi data demo | Ikuti keputusan PRD bagian 16 | Sebelum M5 |
| Durasi grant step-up | 10 menit | Sebelum M1 |
| Matriks izin yang bertanda "(usulan)" | Lihat 7.2 | Sebelum M1 |
| Retensi audit log dan penghapusan data pribadi | Belum ditentukan; audit log bersifat append-only dan penanganan penghapusan data pribadi di kemudian hari perlu diputuskan | Sebelum story penghapusan data: US-056, Sprint 14 |

### 20.4 ADR lanjutan yang disarankan

- **ADR-002:** Pemilihan stack aplikasi, ORM, dan struktur modular monolith.
- **ADR-003:** Strategi background job, outbox, dan scheduler di hosting gratis dan docker-compose.
- **ADR-004:** Pemilihan PSP sandbox dan pemetaan status, expiry, serta refund.
- **ADR-005:** Desain autentikasi magic link, sesi, dan step-up verification.
- **ADR-006:** Desain token tiket (QR dan tautan tiket) serta penyimpanannya.
- **ADR-007:** Adapter WhatsApp (simulasi dan Meta Cloud API) dan email.
- **ADR-008:** Dashboard: read model projector atau agregasi on-demand.
- **ADR-009:** Pembaruan ADR-001 agar sesuai arah demo open source (opsional, jika owner ingin ADR-001 tetap menjadi rujukan utama).

## 21. Struktur Repository yang Disarankan

```text
platform-event-komunitas/
├─ README.md
├─ LICENSE                      # MIT (usulan, PRD bagian 16)
├─ SECURITY.md
├─ .env.example
├─ docker-compose.yml           # app, worker, db, mailpit
├─ Dockerfile
├─ package.json
├─ drizzle.config.ts
├─ docs/
│  ├─ PRD-001-mvp-platform-event-komunitas-indonesia-v0.2.md
│  ├─ ADR-001-platform-event-komunitas-indonesia-v0.2.md
│  ├─ ARD-001-platform-event-komunitas-indonesia.md
│  ├─ adr/                      # ADR-002 dan seterusnya
│  ├─ runbook.md
│  ├─ metrics.md                # definisi metrik dashboard
│  └─ providers.md              # sandbox vs production, menambah adapter
├─ .github/
│  └─ workflows/
│     ├─ ci.yml
│     └─ jobs-trigger.yml       # pemicu berkala endpoint job (demo publik)
├─ drizzle/                     # migration SQL
├─ scripts/
│  ├─ seed.ts
│  ├─ reset-demo.ts
│  └─ worker.ts                 # loop runner untuk docker-compose
├─ public/
│  ├─ manifest.webmanifest
│  └─ icons/
├─ src/
│  ├─ app/
│  │  ├─ (public)/              # halaman komunitas, event, registrasi, status, tiket
│  │  ├─ (auth)/                # login, verifikasi magic link, undangan
│  │  ├─ (dashboard)/           # dashboard organizer
│  │  ├─ check-in/              # PWA check-in
│  │  ├─ demo/                  # halaman penjelasan demo
│  │  └─ api/
│  │     ├─ auth/
│  │     ├─ demo/
│  │     ├─ public/
│  │     ├─ communities/
│  │     ├─ webhooks/payments/
│  │     ├─ webhooks/whatsapp/
│  │     ├─ internal/jobs/run/
│  │     └─ health/
│  ├─ modules/
│  │  ├─ identity/
│  │  ├─ community/
│  │  ├─ events/                # termasuk ticket types dan reservasi kuota
│  │  ├─ registration/
│  │  ├─ pricing/
│  │  ├─ payments/
│  │  ├─ tickets/               # termasuk check-in
│  │  ├─ communication/
│  │  ├─ analytics/
│  │  ├─ audit/
│  │  └─ demo/
│  ├─ adapters/
│  │  ├─ payments/              # midtrans/ xendit/ fake/
│  │  ├─ messaging/             # simulated/ meta-cloud/
│  │  ├─ email/                 # resend/ smtp/ simulated/
│  │  └─ storage/               # supabase/ local/
│  ├─ jobs/
│  │  ├─ runner.ts
│  │  ├─ handlers/
│  │  └─ outbox-dispatcher.ts
│  ├─ db/
│  │  ├─ schema/
│  │  ├─ client.ts
│  │  └─ tx.ts
│  ├─ lib/
│  │  ├─ auth-guard.ts
│  │  ├─ rate-limit.ts
│  │  ├─ crypto.ts
│  │  ├─ csv.ts
│  │  ├─ money.ts
│  │  ├─ time.ts
│  │  └─ logger.ts
│  └─ components/               # UI bersama, aksesibel
└─ tests/
   ├─ unit/
   ├─ integration/
   ├─ e2e/
   └─ fixtures/                 # payload webhook sandbox contoh
```

Setiap folder modul berisi `service.ts` (interface publik modul), `repository.ts` (akses tabel milik modul), `schema` bila perlu, dan `*.test.ts`. Modul lain hanya mengimpor `service.ts`.
