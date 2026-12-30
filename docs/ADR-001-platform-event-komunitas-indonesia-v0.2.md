# ADR-001: Arsitektur Awal Platform Event untuk Komunitas Indonesia

- **Status:** Accepted
- **Versi:** 0.2
- **Tanggal:** 2026-12-30
- **Pemilik keputusan:** Dinand Wangania (mahasiswa Informatika, developer solo)
- **Ruang lingkup:** MVP demo open source platform event untuk komunitas Indonesia sebagai portofolio GitHub, dengan pembayaran sandbox, tanpa uang sungguhan, dan tanpa biaya operasional
- **Menggantikan:** ADR-001 v0.1 (2026-12-29), yang disimpan tanpa perubahan sebagai riwayat
- **Dokumen terkait:**
  - [PRD-001 v0.2](PRD-001-mvp-platform-event-komunitas-indonesia-v0.2.md) — sumber kebenaran kebutuhan
  - [ARD-001](ARD-001-platform-event-komunitas-indonesia.md) — rincian desain arsitektur

> Status Accepted mencakup stack dan seluruh item yang sebelumnya ditandai usulan di ARD-001, yang telah disetujui Dinand. Item yang masih belum diputuskan hanya yang tercantum pada bagian 8. Jika ARD-001 masih memuat opsi lama (misalnya analytics read model) atau tanda usulan, ADR ini yang berlaku.

## Riwayat perubahan

| Versi | Tanggal | Perubahan |
| --- | --- | --- |
| 0.1 | 2026-12-29 | ADR awal untuk private beta dengan pembayaran production. |
| 0.2 | 2026-12-30 | Penyesuaian ke demo portofolio open source; penyelesaian 13 konflik pada ARD-001 bagian 19.2; penetapan stack dan persetujuan seluruh usulan ARD-001. Referensi historis ke ADR-001 v0.1 dijadikan teks biasa karena file v0.1 tidak ada di repository. |
| 0.2 | 2026-12-30 | Penambahan keputusan implementasi Sprint 0 dari US-003 (PR #70) pada bagian 3.13 dan pertanyaan terbuka tentang retensi audit log pada bagian 8; tanpa menaikkan versi. |
| 0.2 | 2026-12-30 | Penambahan keputusan implementasi US-006 (PR #72) pada bagian 3.13: role database, mode demo, PAYMENT_MODE, health check, migration manual, CSP sementara, dan variabel koneksi database; tanpa menaikkan versi. |
| 0.2 | 2026-12-30 | Klarifikasi implementasi PR #72: `PAYMENT_MODE` default `sandbox`; `DIRECT_DATABASE_URL` hanya untuk migration manual dan tidak diisi di Vercel; risiko `/api/health` tanpa rate limit dicatat. |
| 0.2 | 2026-12-30 | Keputusan implementasi US-004: adapter email SMTP, Resend, dan simulasi; `EMAIL_PROVIDER` default `simulated`; kegagalan Resend (termasuk batas harian) tidak dialihkan diam-diam ke simulasi. |
| 0.2 | 2026-12-30 | Keputusan implementasi US-005: antrean `jobs`, transactional outbox `outbox_events`, klaim `FOR UPDATE SKIP LOCKED`, retry/backoff/dead-letter, pemulihan lock kedaluwarsa, dan RLS tabel antrean. |

Pada 2026-12-29, proyek berubah arah dari private beta production menjadi demo portofolio open source karena biaya production tidak terjangkau bagi owner. Biaya pilot diperkirakan sekitar Rp4–9 juta. Selain itu, split payment melalui Xendit xenPlatform akan dikenai biaya **USD 10.000 sekali bayar ditambah USD 7.500 per bulan mulai 1 Februari 2027**. Proyek kini dibangun sebagai demo yang lengkap secara teknis, berjalan dengan biaya Rp0, dan dapat dijalankan sendiri oleh orang lain dari GitHub.

### Penyelesaian konflik dengan ADR-001 v0.1

Nomor mengikuti ARD-001 bagian 19.2.

| # | ADR-001 v0.1 | ADR-001 v0.2 |
| --- | --- | --- |
| 1 | Settlement langsung ke akun organizer/connected account; spike settlement dan KYC. | Tidak ada uang sungguhan, KYC, split payment, settlement, atau payout. Organizer memilih sandbox platform atau kredensial sandbox sendiri. Model dana dipindahkan ke jalur production (3.1). |
| 2 | Modul Pricing & Billing untuk paket langganan dan pajak. | Modul Pricing & Fees: biaya platform 5% ditanggung organizer, dibulatkan ke atas, hanya dihitung (3.2). |
| 3 | Payment memiliki status `partially_refunded`. | Refund hanya 100%; `partially_refunded` dihapus dan `paid_late_unfulfilled` ditambahkan (3.1). |
| 4 | Satu penyedia WhatsApp resmi. | Provider simulasi sebagai default, ditambah Meta Cloud API dengan nomor tes (3.3). |
| 5 | Background worker selalu berjalan; tidak membahas batas hosting. | Job runner berbasis tabel `jobs` dengan pemicu sesuai lingkungan dan evaluasi malas (3.7). |
| 6 | Analytics read model dan projector asynchronous. | Dashboard P0 dihitung langsung dari data sumber saat dibuka (3.5). |
| 7 | Metrik mencakup conversion rate pendaftaran dan cohort sederhana. | Kedua metrik tidak dikerjakan pada MVP; metrik mengikuti PRD v0.2 bagian 9 (3.5). |
| 8 | Dashboard menampilkan "pendapatan platform". | Istilah menjadi "biaya platform (dihitung)" (3.5). |
| 9 | Audit log perubahan payout. | Audit log perubahan pengaturan pembayaran sandbox (3.6). |
| 10 | Pesan WhatsApp untuk pembayaran kedaluwarsa bila relevan. | Tidak masuk P0; tidak dikirim pada MVP (3.3). |
| 11 | Belum membahas autentikasi, reservasi kuota, mode demo, dan adapter email. | Ditambahkan pada 3.8 (autentikasi dan tiket), 3.9 (reservasi kuota), 3.3 dan 3.10 (adapter integrasi), serta 3.11 (mode demo). |
| 12 | Framework dan vendor dipilih setelah spike. | Stack, deployment, pengujian, dan observability ditetapkan pada 2 dan 3.12. |
| 13 | Pemilik keputusan: Product, Engineering, Finance, dan Operations. | Pemilik keputusan hanya Dinand Wangania. |

## 1. Konteks

Platform akan membantu komunitas mengelola banyak event dan peserta dalam satu tempat. Fitur pembeda utamanya adalah:

- Pembayaran tiket melalui QRIS dan e-wallet Indonesia dalam mode sandbox.
- Harga tiket dan perhitungan biaya layanan dalam rupiah.
- Otomasi WhatsApp untuk konfirmasi, pengingat, dan perubahan event, dengan email sebagai kanal utama dan cadangan.
- Check-in sederhana berbasis QR melalui web/PWA.
- Dashboard komunitas lintas event.

Keputusan arsitektur harus mengutamakan kebenaran transaksi, isolasi data antar-komunitas, kemudahan operasional, dan kemampuan menunjukkan alur lengkap sebagai portofolio. Proyek dikerjakan oleh satu mahasiswa. Skala demo kecil: puluhan komunitas dan ratusan hingga ribuan pendaftaran. Demo publik harus dapat dicoba pengunjung tanpa mendaftar, dan developer lain harus dapat menjalankannya sendiri dengan mengikuti README.

### Asumsi MVP

- Satu negara dan satu mata uang transaksi utama: Indonesia dan IDR. Bahasa utama Bahasa Indonesia.
- Satu Payment Service Provider (PSP) aktif per deployment, dipakai dalam mode sandbox pada demo publik.
- Adapter WhatsApp memiliki provider simulasi sebagai default dan Meta WhatsApp Cloud API untuk nomor tes.
- Tidak ada uang sungguhan pada demo publik. Tidak dibutuhkan badan usaha, KYC, split payment, settlement, atau payout.
- Peserta tidak memiliki akun dan mendaftar sebagai guest. Satu pendaftaran menghasilkan satu tiket.
- Organizer dan staf menggunakan browser; tidak ada aplikasi native pada MVP.
- Check-in membutuhkan koneksi internet; offline-first belum termasuk MVP.
- Demo publik memakai layanan paket gratis. Vercel Hobby hanya menjalankan cron sekali sehari, Supabase free menjeda proyek setelah satu minggu tidak aktif, dan email gratis memiliki batas harian.

### Pendorong keputusan

1. Pembayaran dan penerbitan tiket tidak boleh duplikat, dan penjualan tidak boleh melebihi kuota.
2. Webhook PSP dan pengiriman pesan dapat datang terlambat atau lebih dari sekali.
3. Kegagalan WhatsApp, email, atau analytics tidak boleh menggagalkan transaksi utama.
4. Data satu komunitas tidak boleh bocor ke komunitas lain.
5. Arsitektur awal harus sederhana, tetapi batas modul harus jelas agar dapat berkembang.
6. Biaya demo publik Rp0, dan provider dapat diganti melalui konfigurasi.

## 2. Keputusan

Gunakan **modular monolith** berupa satu aplikasi Next.js (App Router) dengan TypeScript yang berisi PWA, API, webhook, dan job runner, dengan:

- **PostgreSQL** sebagai sumber kebenaran data transaksi.
- **Durable job queue** pada tabel `jobs` PostgreSQL untuk pekerjaan asynchronous dan retry.
- **Transactional outbox** untuk menerbitkan domain event secara andal.
- **Adapter** untuk PSP, WhatsApp, email, dan penyimpanan file agar integrasi dapat ditukar dan tidak tersebar ke seluruh sistem.
- **PWA online-first** untuk check-in.
- **Dashboard yang dihitung langsung dari data sumber** saat dibuka.
- **Mode demo** dengan data fiktif dan notifikasi simulasi.

Belum menggunakan microservices, event sourcing penuh, data warehouse, Redis, multi-PSP aktif, atau aplikasi native.

### Tech stack

| Lapisan | Pilihan | Alasan singkat |
| --- | --- | --- |
| Bahasa | TypeScript | Satu bahasa untuk UI, API, dan worker; tipe bersama untuk kontrak. |
| Aplikasi | Next.js (App Router) sebagai satu deployable: halaman PWA, Route Handlers untuk API dan webhook, serta job runner | Satu unit deploy di Vercel Hobby; cocok untuk solo developer. |
| UI | React, Tailwind CSS, komponen aksesibel (misalnya shadcn/ui berbasis Radix) | Mempercepat UI yang memenuhi WCAG 2.1 AA. |
| Database | PostgreSQL. Supabase free untuk demo publik melalui koneksi pooled; container Postgres untuk lokal dan self-host | Sumber kebenaran transaksi. |
| Akses data | Drizzle ORM + driver `postgres` (postgres.js), dengan SQL eksplisit untuk lock dan conditional update | Ringan, dekat dengan SQL, mendukung partial index dan `FOR UPDATE`. |
| Validasi | Zod untuk input API, env, dan payload webhook | Validasi dan tipe dari satu skema. |
| Antrean job | Tabel `jobs` di PostgreSQL dengan `FOR UPDATE SKIP LOCKED`, tanpa Redis | Tanpa layanan tambahan, gratis, transaksional bersama data bisnis. |
| Pembayaran | Adapter Midtrans sandbox **atau** Xendit sandbox + `FakePaymentProvider` untuk test | PSP belum dipilih (bagian 8). |
| WhatsApp | `simulated` (default) dan `meta_cloud` (nomor tes) | Demo tanpa biaya; tetap menunjukkan integrasi resmi. |
| Email | Resend (demo publik), SMTP ke Mailpit (lokal), simulasi (komunitas demo/test) | Paket gratis dan mail catcher lokal. |
| Penyimpanan file | Supabase Storage (demo publik), volume lokal yang dilayani aplikasi (self-host) | Logo dan cover opsional; filesystem Vercel tidak persisten. |
| QR | Library pembuat QR di server; pemindai kamera di browser memakai library scanner | Check-in PWA tanpa aplikasi native. |
| Test | Vitest (unit dan integrasi dengan Postgres nyata), Playwright (e2e) | Integration test concurrency membutuhkan Postgres sungguhan. |
| CI | GitHub Actions | Gratis untuk repository publik. |
| Kontainer lokal | docker-compose: `app`, `worker`, `db` (Postgres), `mailpit` | Self-host sesuai README. |

### Batas modul

| Modul | Tanggung jawab utama |
| --- | --- |
| Identity & Access | Pengguna, magic link, sesi, verifikasi ulang, penerimaan undangan, dan login demo. |
| Community & Roles | Profil komunitas, anggota, role, undangan, penugasan check-in staff, dan pengaturan pembayaran sandbox. |
| Events & Ticket Types | Event, jadwal, lokasi, publikasi, pembatalan event, tipe tiket, kuota, dan reservasi kuota. |
| Registration & Orders | Identitas peserta per komunitas, pendaftaran guest, order, dan pembatalan pendaftaran gratis. |
| Pricing & Fees | Konfigurasi biaya platform berversi, perhitungan 5%, dan snapshot biaya pada order. |
| Payment | Payment, status pembayaran, webhook, refund, dan rekonsiliasi. |
| Ticket & Check-in | Penerbitan tiket, kode QR, tautan tiket, validasi, pembatalan, dan audit check-in. |
| Communication | Persetujuan WhatsApp, template, pengingat, serta pengiriman WhatsApp dan email. |
| Analytics & Dashboard | Perhitungan metrik komunitas dan event, filter periode, dan ekspor CSV. |
| Audit Log | Catatan append-only untuk aksi sensitif. |
| Demo Mode | Seed data fiktif, login demo, pembatasan akun demo, reset demo, dan routing ke provider simulasi. |
| Jobs & Scheduler (lintas modul) | Antrean job, outbox, retry, dead-letter, dan jadwal tugas berkala. |

Semua modul berada dalam satu repository dan satu deployment unit. Setiap modul memiliki `service.ts` sebagai interface publik dan `repository.ts` untuk tabel miliknya; modul lain hanya mengimpor `service.ts`. Komunikasi lintas modul melalui interface yang eksplisit; modul lain tidak boleh mengubah tabel milik modul Payment atau Ticket secara langsung. Contohnya, pembatalan event memanggil `TicketService.invalidateForEvent()` dan `PaymentService.refundAllForEvent()`. Struktur repository mengikuti ARD-001 bagian 21.

## 3. Keputusan Teknis Utama

### 3.1 Pembayaran QRIS dan e-wallet

1. **Gunakan satu PSP di belakang adapter `PaymentProvider`.** Adapter mencakup pembuatan pembayaran QRIS/e-wallet, pemeriksaan status, pembatalan bila didukung, refund penuh, dan verifikasi webhook.
2. **Jangan menjadikan return URL browser sebagai bukti pembayaran.** Status `paid` hanya boleh berasal dari webhook terverifikasi atau pemeriksaan status server-to-server.
3. Simpan nominal sebagai **integer dalam satuan rupiah**, bukan floating point. Simpan waktu dalam UTC dan tampilkan sesuai zona waktu IANA event (WIB, WITA, atau WIT).
4. Simpan order dan payment dalam status `pending`, serta buat reservasi kuota, sebelum menampilkan QRIS atau mengarahkan pengguna ke e-wallet. Satu order hanya memiliki satu payment aktif.
5. Gunakan state machine eksplisit untuk payment:
   - `pending -> paid`
   - `pending -> expired | failed | cancelled`
   - `pending | expired | cancelled -> paid | paid_late_unfulfilled` untuk pembayaran sah setelah reservasi dilepas: `paid` jika masih dapat dipenuhi, `paid_late_unfulfilled` jika tidak (lihat poin 9).
   - `paid | paid_late_unfulfilled -> refunded`

   Tidak ada `partially_refunded` karena partial refund tidak tersedia pada MVP. Transisi yang tidak valid ditolak dan dicatat untuk investigasi. Status order, tiket, refund, dan reservasi mengikuti ARD-001 bagian 11.
6. Webhook diproses dengan pola **durable inbox**: verifikasi signature dari raw body menggunakan kredensial payment terkait, simpan event ke `webhook_inbox`, lalu proses. Beri unique constraint pada `(provider, provider_account_ref, event_key)`; jika provider tidak memberi event ID, gunakan hash payload yang stabil. Duplikat dibalas `200`. Untuk MVP, webhook yang tersimpan langsung diproses inline agar tiket cepat terbit; jika pemrosesan gagal, job `webhook.process` mencoba ulang.
7. Sistem harus toleran terhadap webhook duplikat dan out-of-order. Webhook lama tidak boleh menurunkan status pembayaran yang sudah final. Sebelum menerbitkan tiket, cocokkan referensi order, nominal, dan mata uang; ketidakcocokan masuk rekonsiliasi.
8. Penerbitan tiket dilakukan dalam transaksi yang idempotent setelah pembayaran valid. Unique constraint pada `tickets.registration_id` memastikan satu registrasi hanya menghasilkan satu tiket.
9. **Pembayaran terlambat:** jika pembayaran sah masuk setelah reservasi dilepas, sistem menerbitkan satu tiket bila event masih aktif, kuota masih ada, dan email peserta belum memiliki pendaftaran aktif lain. Jika tidak, payment dicatat `paid_late_unfulfilled`, order masuk rekonsiliasi, dan sistem melakukan refund otomatis 100% dengan idempotency key `auto_refund:{payment_id}`. Pembayaran ganda untuk order yang sudah dibayar juga direfund otomatis tanpa tiket tambahan. Jika refund otomatis gagal, kasus tetap di rekonsiliasi dan owner/finance dapat mencoba ulang.
10. Lakukan rekonsiliasi berkala antara payment lokal dan PSP, terutama untuk pembayaran yang terlalu lama `pending` atau memiliki status yang bertentangan.
11. Pisahkan pencatatan **penjualan kotor, refund, biaya PSP, biaya platform (dihitung), dan estimasi dana bersih organizer**. Laporan ditandai sebagai data sandbox.

**Model dana:** MVP tidak memindahkan uang sungguhan. Tidak ada settlement, split payment, payout, maupun KYC. Sebelum menerbitkan tiket berbayar, owner memilih akun sandbox PSP milik platform demo atau kredensial sandbox sendiri. Kredensial organizer dienkripsi dengan AES-256-GCM, hanya empat karakter terakhir yang ditampilkan, dan setiap penggantian membuat versi baru agar payment lama tetap diverifikasi dengan kredensial saat dibuat. Jika kredensial lama sudah dihapus, webhook terkait masuk rekonsiliasi. Demo publik tidak memakai kredensial production.

**Refund:** hanya refund penuh 100% dari nominal yang dibayar peserta. Jika event dibatalkan, semua order berbayar wajib direfund. Refund atas permintaan peserta dilakukan owner/finance paling lambat 24 jam sebelum event mulai. Seluruh refund diproses paling lambat 7 hari setelah event selesai, atau lebih awal jika batas PSP lebih pendek. Tiket langsung nonaktif saat refund diajukan; kuota dilepas setelah refund berhasil. Biaya platform dibatalkan untuk refund yang berhasil, sedangkan biaya PSP tetap ditanggung organizer. Refund idempotent dan hanya ada satu refund aktif atau berhasil per order.

### 3.2 Harga lokal dan biaya platform

- Aturan biaya platform disimpan sebagai konfigurasi berversi pada `fee_rules`, bukan hardcode di UI.
- Biaya platform **5% dari harga tiket**, ditanggung **organizer**, dan dibulatkan **ke atas** ke rupiah untuk setiap order. Nilai yang sudah bulat tidak ditambah.
- Hitung dengan aritmetika integer: `fee = (price * fee_bps + 9999) / 10000` menggunakan pembagian integer dan `fee_bps = 500`. Contoh: tiket Rp12.345 menghasilkan biaya Rp618.
- Peserta hanya membayar harga tiket, tanpa tambahan biaya platform maupun biaya PSP. Biaya PSP juga ditanggung organizer dan ditampilkan terpisah. Jika sandbox tidak menyediakan biaya PSP, simpan `NULL` dan tampilkan sebagai tidak tersedia.
- Event gratis tidak dikenai biaya platform maupun biaya bagi organizer dan peserta.
- Biaya platform **hanya dihitung dan ditampilkan**; biaya ini bukan pendapatan platform. Tidak ada pemungutan atau pemindahan dana.
- Setiap order menyimpan snapshot harga tiket, biaya platform, versi aturan, dan tarif. Perubahan harga atau biaya tidak boleh mengubah arti laporan transaksi lama.
- Tidak ada paket berlangganan; biaya langganan Pro tidak diaktifkan pada MVP. Penanganan pajak tidak termasuk MVP.

### 3.3 Otomasi WhatsApp dan email

1. WhatsApp **default menggunakan provider simulasi** yang mencatat pesan tanpa mengirimkannya. Untuk demo pengiriman langsung, gunakan **Meta WhatsApp Cloud API resmi dengan nomor tes**, hanya ke nomor penerima yang terdaftar. Untuk production nanti, gunakan Meta atau BSP resmi. Jangan memakai gateway tidak resmi yang bergantung pada otomasi aplikasi personal.
2. Simpan opt-in, sumber persetujuan, waktu persetujuan, dan opt-out. Checkbox opt-in terpisah dan tidak dicentang secara default. Nomor telepon peserta tidak otomatis dianggap sebagai izin menerima pesan promosi. Peserta yang tidak memberikan persetujuan tetap dapat mendaftar.
3. Gunakan template yang disetujui untuk pesan yang diwajibkan memakai template oleh kebijakan WhatsApp.
4. Automation P0:
   - Konfirmasi registrasi atau pembayaran beserta tautan aman ke tiket.
   - Satu pengingat event terjadwal per event; perubahan jadwal menaikkan versi sehingga job lama tidak mengirim pesan.
   - Perubahan atau pembatalan event.
   - Pesan pembayaran kedaluwarsa **tidak termasuk P0** dan tidak dikirim pada MVP; peserta melihat status kedaluwarsa di halaman status.
5. Email konfirmasi selalu dikirim; WhatsApp konfirmasi hanya jika opt-in. Perubahan dan pembatalan dikirim melalui email kepada peserta yang tidak menggunakan WhatsApp. Untuk event online, pengingat melalui email dikirim kepada pemegang tiket valid yang tidak opt-in atau yang WhatsApp-nya gagal, dan memuat tautan pertemuan terbaru.
6. Pengiriman berjalan melalui queue. Kegagalan pengiriman tidak membatalkan order, pembayaran, atau tiket.
7. Setiap notifikasi memiliki `dedupe_key` logis yang unik, misalnya jenis pesan, event, peserta, versi jadwal, dan kanal. Retry worker tidak boleh menghasilkan pesan logis ganda.
8. Retry hanya untuk kegagalan sementara, sesuai aturan pada 3.7. Kesalahan permanen seperti template tidak valid menjadi dead-letter dan ditampilkan pada halaman operasional pemilik proyek.
9. P0 menampilkan jumlah pesan gagal per event, dipisahkan antara WhatsApp dan email jika memungkinkan. Status detail `queued`, `sent`, `delivered`, `read`, atau `failed` ditampilkan pada P1 sejauh disediakan API. Jangan menampilkan `read` sebagai sesuatu yang dijamin. Pesan simulasi disimpan sebagai `simulated` dan tidak dilaporkan sebagai diterima peserta.
10. MVP hanya mengirim pesan operasional yang berkaitan dengan event. Newsletter dan pesan promosi tidak termasuk MVP. Jika kelak ada pesan non-transaksional, terapkan quiet hours, rate limit, dan opt-out, serta bedakan template operasional dan promosi.

### 3.4 Check-in sederhana

- Gunakan PWA dengan pemindai kamera dan API check-in server-authoritative. Input manual memakai endpoint dan aturan yang sama.
- Kode QR tiket berisi token acak 128 bit; jangan memakai sequential ID, nama, email, atau nomor telepon. Simpan sebagai hash untuk pencarian.
- Endpoint check-in harus atomic dan idempotent. Gunakan transaksi database serta unique constraint pada `check_ins.ticket_id` untuk mencegah dua staf menghasilkan dua check-in.
- Respons pemindaian dibedakan menjadi `valid`, `already_checked_in`, `invalid`, `cancelled`, dan `wrong_event` tanpa membocorkan data pribadi berlebihan. Check-in staff hanya menerima status, nama peserta, tipe tiket, dan waktu check-in pertama bila ada.
- UI hanya menampilkan hasil setelah server merespons; saat offline, UI menyatakan tiket tidak dapat diverifikasi.
- Simpan waktu, event, tiket, perangkat/staf, dan hasil pemindaian sebagai audit trail.
- Tiket refunded, sedang diproses refund, dibatalkan, atau dicabut tidak dapat digunakan untuk check-in.
- Role `check-in staff` hanya dapat melihat data minimum dan melakukan check-in pada event yang ditugaskan.
- Offline-first ditunda karena memerlukan sinkronisasi konflik, masa berlaku token, dan strategi pencabutan tiket. Ekspor CSV daftar peserta (P0) menjadi cadangan jika internet venue terputus.

### 3.5 Dashboard komunitas lintas event

Untuk P0, **hitung dashboard langsung dari data sumber setiap kali dibuka**, dengan query agregat per komunitas dan index yang sesuai. Jangan membangun projector atau analytics read model. Data demo kecil dan pendekatan ini tidak memerlukan komponen tambahan yang harus dipantau di hosting serverless.

Transactional outbox tetap dipakai untuk notifikasi dan efek lanjutan. Jika data bertumbuh dan query menjadi lambat, projector dapat ditambahkan melalui ADR tersendiri.

Metrik awal mengikuti definisi PRD v0.2 bagian 9:

- Jumlah event published, pendaftar, peserta unik, tiket berbayar terjual, dan check-in.
- Penjualan kotor, refund, penjualan bersih, **biaya platform (dihitung)**, dan estimasi dana bersih organizer sebagai metrik terpisah.
- Attendance rate, serta jumlah dan persentase returning attendees berdasarkan registrasi valid pada event lebih awal dalam komunitas yang sama.

Conversion rate pendaftaran dan cohort sederhana tidak dikerjakan pada MVP. Tabel perbandingan event dan ekspor ringkasan dashboard adalah P1.

Aturan tambahan:

- Semua metrik wajib memiliki definisi dan cakupan waktu yang terdokumentasi. Filter periode memakai tanggal mulai event kecuali dinyatakan lain.
- Identitas peserta disimpan pada tabel **`community_attendees`** `(id, community_id, email_normalized, created_at)`, unik untuk `(community_id, email_normalized)`. Email dinormalisasi dengan menghapus spasi awal/akhir dan mengubahnya ke huruf kecil. Jangan menggabungkan orang berdasarkan nama atau nomor WhatsApp. Returning attendee dihitung dari `attendee_id` dan ditandai sebagai estimasi karena satu orang dapat memakai email berbeda.
- Setiap query dashboard dibatasi pada satu komunitas untuk mencegah agregasi lintas tenant.
- Dashboard menampilkan waktu pembaruan terakhir, yaitu waktu query dijalankan. Kegagalan query dashboard tidak memengaruhi registrasi, pembayaran, atau check-in.
- Ekspor CSV mengikuti hak akses, tidak memuat tautan aman tiket, dan menetralkan nilai yang diawali `=`, `+`, `-`, `@`, tab, atau carriage return dengan apostrof.

### 3.6 Multi-tenancy, keamanan, dan privasi

- Semua resource milik komunitas membawa `community_id`; otorisasi dilakukan di server pada setiap permintaan melalui guard terpusat yang dipakai Server Actions dan Route Handlers. Resource yang tidak berhak diakses menghasilkan `404`.
- Role awal: `owner`, `admin`, `finance`, dan `check-in staff`, mengikuti least privilege. Satu komunitas memiliki satu owner; pemindahan kepemilikan adalah P1.

Matriks izin yang disetujui:

| Aksi | Owner | Admin | Finance | Check-in staff |
| --- | --- | --- | --- | --- |
| Ubah profil komunitas | Ya | Ya | Tidak | Tidak |
| Pengaturan pembayaran sandbox | Ya + verifikasi ulang | Tidak | Tidak | Tidak |
| Undang/cabut anggota, ubah role | Ya + verifikasi ulang | Tidak | Tidak | Tidak |
| Buat/kelola/terbitkan event | Ya | Ya | Tidak | Tidak |
| Batalkan event | Ya + verifikasi ulang bila memicu refund | Ya + verifikasi ulang bila memicu refund | Tidak | Tidak |
| Kelola peserta, batalkan pendaftaran gratis | Ya | Ya | Tidak | Tidak |
| Automation WhatsApp, kirim perubahan/pembatalan | Ya | Ya | Tidak | Tidak |
| Lihat transaksi, laporan, rekonsiliasi | Ya | Tidak | Ya | Tidak |
| Refund | Ya + verifikasi ulang | Tidak | Ya + verifikasi ulang | Tidak |
| Check-in | Ya | Ya | Tidak | Ya, hanya event yang ditugaskan |
| Ringkasan kehadiran | Ya | Ya | Ya | Ya, hanya event yang ditugaskan |
| Ekspor CSV daftar peserta | Ya | Ya | Tidak | Tidak |
| Dashboard komunitas | Ya | Ya | Ya | Tidak |

Keamanan lainnya:

- Gunakan HTTPS untuk seluruh koneksi publik. Secret dibaca dari environment variables terlindungi pada hosting atau secret manager; repository hanya memuat `.env.example`. Rotasi kunci enkripsi didukung melalui versi kunci. Aktifkan secret scanning GitHub, pemeriksaan secret di CI, dan Dependabot.
- Catat audit log append-only untuk refund, perubahan role, undangan, perubahan pengaturan pembayaran sandbox, pembatalan event, pembatalan tiket/pendaftaran, perubahan validitas tiket, dan check-in.
- Terapkan rate limit yang disimpan pada tabel PostgreSQL `rate_limits`:

| Endpoint | Batas |
| --- | --- |
| Permintaan magic link | 5 per 15 menit per email; 20 per 15 menit per IP |
| Konsumsi magic link | 20 per 15 menit per IP |
| Registrasi | 10 per 10 menit per IP dan event |
| Kirim ulang tiket | 3 per 15 menit per email; 10 per 15 menit per IP |
| Login demo | 20 per 10 menit per IP |
| Check-in | 120 per menit per sesi staff |
| Endpoint internal job | Hanya dengan `JOB_RUNNER_SECRET` |

- Unggahan gambar hanya menerima PNG, JPEG, dan WebP dengan ukuran maksimum **2 MB**.
- Jangan menaruh token pembayaran, magic link, token tiket, signature, kredensial, nama, email, nomor telepon, atau isi pesan pada log aplikasi.
- Tautan pertemuan event online hanya diberikan kepada pemegang tiket valid.
- Penolakan pendaftaran kedua dengan email yang sama dapat mengungkapkan bahwa email tersebut terdaftar. Risiko ini diterima dan diredam dengan rate limit; respons tidak menampilkan data pendaftaran sebelumnya.
- Demo meminta pengunjung memakai data fiktif. Sediakan syarat penggunaan demo, kebijakan privasi, kebijakan refund, dan copy persetujuan WhatsApp. Pemilik proyek harus dapat menghapus data peserta berdasarkan email, serta menetapkan kebijakan retensi, ekspor, koreksi, dan penghapusan data. Sediakan `SECURITY.md` untuk pelaporan masalah keamanan. Kepatuhan terhadap kewajiban UU PDP perlu divalidasi secara legal sebelum production; keputusan teknis ini tidak otomatis menyatakan produk patuh.

### 3.7 Background job, outbox, dan scheduler

- Simpan job pada tabel `jobs` dengan status `pending`, `running`, `succeeded`, atau `dead`. Runner mengambil job dengan `FOR UPDATE SKIP LOCKED` dan menguncinya selama 2 menit. Job yang lock-nya kedaluwarsa dikembalikan ke `pending`.
- Maksimum **8 percobaan**. Retry hanya untuk kegagalan sementara dengan backoff `min(30 detik × 2^attempts, 1 jam) + jitter`. Kesalahan permanen langsung menjadi `dead`. Job `dead` dapat dijalankan ulang secara manual oleh pemilik proyek.
- Domain event ditulis ke `outbox_events` dalam transaksi yang sama dengan perubahan bisnis. Dispatcher memakai `FOR UPDATE SKIP LOCKED`, membuat notifikasi atau efek lanjutan, lalu menandai event diproses.
- Semua handler job wajib idempotent karena eksekusi bersifat at-least-once.
- Pemicu runner per lingkungan:
  - **Lokal / self-host (docker-compose):** service `worker` menjalankan loop setiap **5 detik** beserta tugas terjadwal. `app` dan `worker` memakai image aplikasi yang sama.
  - **Demo publik (Vercel Hobby):** (1) `after()` dari Next.js memproses batch kecil setelah respons request yang membuat pekerjaan; (2) evaluasi malas saat request terkait; (3) workflow **GitHub Actions terjadwal**, setiap 10 menit sebagai interval awal, memanggil `POST /api/internal/jobs/run`; (4) Vercel Cron harian sebagai sapuan cadangan. Tidak ada proses worker terpisah di Vercel.
  - **Test / CI:** runner dipanggil langsung oleh test.
- Endpoint internal job menolak request tanpa `Authorization: Bearer <JOB_RUNNER_SECRET>`, dengan perbandingan constant-time. Setiap panggilan memproses job maksimum **20 detik**.
- Evaluasi malas: sebelum menghitung sisa kuota untuk pendaftaran baru, percobaan bayar ulang, atau pembayaran terlambat, transaksi yang sama melepas reservasi yang kedaluwarsa. Halaman status order dan dashboard event juga dapat memicu pemeriksaan kedaluwarsa atau pengingat yang jatuh tempo.
- Frekuensi tugas berkala: pelepasan reservasi setiap 1 menit pada worker compose; rekonsiliasi payment dan pemeriksaan refund setiap 15 menit; pengingat setiap 1–5 menit; pengiriman outbox setiap runner berjalan; pembersihan data setiap hari.
- Jadwal GitHub Actions dapat terlambat dan dapat dinonaktifkan setelah 60 hari tanpa aktivitas repository. Karena itu, pemicu berkala hanya mempercepat pekerjaan: kebenaran kuota dijaga oleh evaluasi malas, dan tiket diterbitkan inline saat webhook diproses.

### 3.8 Autentikasi dan tautan tiket

- Organizer dan staff login dengan **magic link email**; tidak ada password pada MVP. Login Google adalah P1.
- Token magic link acak 256 bit dari CSPRNG, disimpan sebagai SHA-256, sekali pakai, dan kedaluwarsa setelah 15 menit. Membuka tautan (GET) hanya menampilkan tombol "Masuk"; token dikonsumsi saat POST sehingga pemindai tautan email tidak menghabiskannya. Respons permintaan login selalu sama.
- Pengguna baru yang memverifikasi email dapat membuat komunitas pertama. Anggota tim hanya bergabung melalui undangan ke email miliknya.
- Sesi memakai token acak 256 bit pada cookie `HttpOnly; Secure; SameSite=Lax`, disimpan sebagai hash di server, berlaku **30 hari**, dan dapat dicabut melalui tombol keluar. Role dibaca dari keanggotaan komunitas pada setiap request sehingga pencabutan akses berlaku seketika. Request mutasi berbasis cookie memeriksa `Origin`.
- Aksi sensitif (refund, pembatalan event yang memicu refund, perubahan pengaturan pembayaran, perubahan role, dan pengiriman undangan) memerlukan verifikasi ulang melalui email. Tautannya sekali pakai, 15 menit, dan terikat pada pengguna, aksi, serta resource. Konfirmasi menghasilkan grant sekali pakai berumur **10 menit** untuk aksi dan resource tersebut.
- Peserta membuka tiket melalui tautan dengan token acak **256 bit**, berbeda dari kode QR, sehingga hasil scan QR tidak memberi akses ke halaman tiket. Token disimpan sebagai hash untuk pencarian dan juga disimpan terenkripsi dengan AES-256-GCM agar kirim ulang mengirim tautan yang sama.
- Tautan tiket berlaku sampai **7 hari setelah event selesai** dan otomatis mengikuti perubahan jadwal. Kirim ulang tidak memperpanjang masa berlaku.
- Fitur kirim ulang tiket hanya mengirim ke email terdaftar dan selalu membalas "Jika email ini terdaftar, tiket sudah kami kirim", dengan pengiriman asynchronous.
- Halaman tiket mengirim `Referrer-Policy: no-referrer` dan tidak memuat resource pihak ketiga.

### 3.9 Registrasi dan reservasi kuota

- P0 menyediakan satu tipe tiket per event. Tabel `ticket_types` tetap terpisah agar beberapa tipe tiket dapat ditambahkan pada P1 tanpa mengubah order lama.
- Satu email hanya memiliki satu pendaftaran aktif per event, ditegakkan dengan partial unique index. Submit registrasi memakai header `Idempotency-Key`; key yang sama dengan isi berbeda menghasilkan `409`.
- Saat peserta mulai membayar melalui QRIS atau e-wallet, sistem menahan **1 kuota** sebagai baris `quota_reservations` sampai batas waktu pembayaran dari PSP.
- Pengambilan kuota mengunci baris `ticket_types` dengan `FOR UPDATE`, melepas reservasi kedaluwarsa, lalu menghitung sisa kuota dalam transaksi yang sama. Urutan lock umum: `payments` → `orders` → `registrations` → `ticket_types` → `tickets`.
- Panggilan ke PSP dilakukan di luar transaksi agar lock tidak ditahan selama panggilan jaringan. Selama menunggu respons PSP, reservasi memakai batas sementara **10 menit**, lalu diganti dengan batas waktu dari PSP. Jika PSP tidak mengembalikan batas waktu, adapter memakai durasi default yang ditentukan saat spike PSP dan didokumentasikan.
- Reservasi dilepas secara idempotent satu kali jika pembayaran kedaluwarsa, gagal final, dibatalkan peserta, gagal dibuat di PSP, atau event dibatalkan. Kegagalan sementara yang masih memungkinkan pembayaran tidak melepas kuota sebelum batas waktu PSP.
- Pendaftaran gratis menerbitkan tiket dan memakai kuota dalam satu transaksi. Pada P0, owner/admin dapat membatalkan pendaftaran gratis; pembatalan mandiri oleh peserta adalah P1.
- Pembatalan event menutup pendaftaran, menonaktifkan tiket, melepas reservasi, dan membuat refund penuh untuk semua order berbayar melalui job. Kuota event yang dibatalkan tidak dibuka kembali.

### 3.10 Adapter integrasi yang dapat ditukar

- Pembayaran, WhatsApp, dan email dihubungkan melalui interface `PaymentProvider`, `MessagingProvider`, dan `EmailProvider`; penyimpanan file melalui `StorageProvider`. Rincian interface mengikuti ARD-001 bagian 13. Registry berada di `src/adapters`.
- Provider aktif dipilih melalui `PAYMENT_PROVIDER`, `WHATSAPP_PROVIDER`, dan `EMAIL_PROVIDER` tanpa mengubah logika bisnis.
- Default memakai sandbox atau simulasi:
  - **Pembayaran:** sandbox PSP yang dipilih; `FakePaymentProvider` untuk automated test dan pengembangan tanpa akun PSP.
  - **WhatsApp:** simulasi; Meta Cloud API nomor tes bersifat opsional.
  - **Email:** Mailpit untuk lokal, simulasi untuk komunitas demo dan test, Resend untuk komunitas non-demo di demo publik.
- Jika kuota email harian habis (batas dipantau, awalnya 100 email per hari), pesan non-kritis dapat dicatat melalui simulasi. Magic link untuk pengguna non-demo tidak boleh disimulasikan diam-diam; kegagalannya harus tercatat dan terlihat.
- Developer self-host dapat memasang kredensial production milik sendiri dan menambahkan adapter baru mengikuti dokumentasi. Setiap adapter diuji dengan contract test.

### 3.11 Mode demo

- `npm run db:seed` membuat data fiktif deterministik: komunitas, event, tiket, transaksi, refund, check-in, dan peserta yang kembali.
- Tombol **Masuk sebagai demo organizer** membuat sesi pengguna demo tanpa email. Akun demo hanya dapat mengakses komunitas demo.
- Akun demo tidak dapat mengubah kredensial pembayaran platform, mengirim email/WhatsApp sungguhan, atau mengubah konfigurasi global. Seluruh WhatsApp dan email komunitas demo memakai provider simulasi.
- Verifikasi ulang aksi sensitif pada komunitas demo memakai konfirmasi simulasi yang ditandai jelas dan tetap terbatas pada komunitas demo.
- Pemilik proyek dapat mereset data demo melalui perintah atau endpoint admin.
- Semua halaman demo publik menampilkan banner "Demo — tidak menerima uang sungguhan".

### 3.12 Deployment, observability, dan pengujian

- **Demo publik:** Vercel Hobby untuk Next.js, Supabase free untuk PostgreSQL melalui connection pooler, dan Supabase Storage untuk gambar. Domain memakai subdomain gratis `vercel.app` atau dipilih kemudian.
- **Lokal dan self-host:** docker-compose dengan empat service `app`, `worker`, `db`, dan `mailpit`. Migration dijalankan saat startup atau melalui `npm run db:migrate`; seed melalui `npm run db:seed`. README menjelaskan tunnel untuk menerima webhook di lokal.
- **Lingkungan:** `local`, `test`, `demo`, dan `selfhost`. Environment variables divalidasi dengan Zod saat startup.
- **CI:** GitHub Actions pada pull request dan push ke branch utama menjalankan instalasi sesuai lockfile, lint, typecheck, migration pada PostgreSQL service container, unit dan integration test, build, e2e Playwright, serta pemeriksaan secret.
- **Observability:** log JSON terstruktur (misalnya pino) dengan `request_id`, `community_id`, `event_id`, dan `order_id` tanpa data pribadi. Pelacakan error cukup memakai log error terstruktur dan log hosting; tidak wajib memakai layanan error tracking. Pantau juga health check `GET /api/health`, webhook gagal, payment lama, rekonsiliasi, dead-letter, dan pemakaian email harian.
- Halaman operasional hanya untuk pemilik proyek (`users.is_platform_owner`).
- Pemulihan data demo dilakukan melalui migration dan seed; pemilik proyek juga dapat membuat backup manual. Sediakan runbook singkat, termasuk untuk mengaktifkan kembali Supabase yang dijeda.

### 3.13 Keputusan implementasi Sprint 0

Keputusan implementasi berikut diterima pada **2026-12-30**, berdasarkan US-003 ([PR #70](https://github.com/FerdinandWangania/platform-event-komunitas-id/pull/70)):

1. **Kolom audit log:** `actor_id` dan `community_id` pada `audit_logs` boleh bernilai `null` untuk aksi sistem. Kedua kolom belum memiliki foreign key sampai tabel users dan communities tersedia; foreign key ditambahkan pada story yang membuat tabel tersebut.
2. **Rate limiting:** gunakan algoritma **fixed window**. Batas pada ADR bagian 3.6 menggantikan usulan batas pada ARD bagian 14.5.
3. **Pemeriksaan Origin:** request yang mengubah data dan diautentikasi dengan cookie ditolak jika header `Origin` tidak ada atau bernilai `null`. Satu-satunya Origin yang diizinkan adalah `APP_BASE_URL`.

Keputusan implementasi tambahan berikut diterima pada **2026-12-30**, berdasarkan US-006 ([PR #72](https://github.com/FerdinandWangania/platform-event-komunitas-id/pull/72)):

4. **Role database:** role aplikasi belum dipisah dari role pemilik database. Policy RLS wajib ditambahkan di PR yang memisahkan role tersebut.
5. **Banner demo:** banner demo hanya muncul jika `APP_ENV=demo`.
6. **Syarat mode demo:** `APP_BASE_URL` wajib HTTPS, `TRUSTED_PROXY=true`, dan `TRUSTED_PROXY_HOPS=1`.
7. **Mode pembayaran:** `PAYMENT_MODE` default `sandbox` jika kosong; nilai `production`/`live` ditolak pada mode demo.
8. **Health check:** memakai klien database terpisah dengan timeout 2,5 detik. Endpoint publik ini belum memiliki rate limit; risiko pemakaian koneksi dan log dicatat di panduan deploy serta runbook.
9. **Migration remote:** migration ke Supabase dijalankan manual oleh owner; CI dan Vercel tidak boleh menjalankan migration ke database remote.
10. **Content Security Policy (sementara):** CSP masih mengizinkan `unsafe-inline` dan `unsafe-eval` karena App Router belum memakai nonce. Ini utang keamanan yang harus ditutup sebelum rilis demo (review Security, Sprint 14).
11. **Koneksi database:** `DIRECT_DATABASE_URL` hanya untuk migration manual dari komputer owner dan tidak diisi di Vercel, sedangkan `DATABASE_URL` memakai pooler Supabase port 6543 dengan `prepare: false`.

Keputusan implementasi berikut diterima pada **2026-12-30** berdasarkan US-004:

12. **Adapter email:** provider dipilih lewat `EMAIL_PROVIDER` dengan pilihan `smtp`, `resend`, dan `simulated`; jika kosong default `simulated`. Implementasi berada di `src/adapters/email/` dan menerima input template yang sama untuk semua provider.
13. **Provider Resend:** wajib `RESEND_API_KEY` dan `EMAIL_FROM`. Kegagalan provider, termasuk batas harian (HTTP 429), mengembalikan hasil `failed` dan dicatat tanpa PII; tidak pernah dialihkan diam-diam menjadi simulasi. Pengalihan ke simulasi untuk pesan non-kritis hanya boleh dilakukan pemanggil secara eksplisit; magic link non-demo tidak boleh dialihkan.
14. **Provider SMTP:** default lokal ke Mailpit (`localhost:1025`); kredensial SMTP wajib berpasangan dan host remote wajib TLS (langsung atau STARTTLS).
15. **Provider simulasi:** data penerima selalu disamarkan. Isi tautan asli hanya disimpan/ditampilkan jika `APP_ENV=local` atau `APP_ENV=demo` dengan `EMAIL_SIMULATION_SHOW_LINKS=true` untuk pratinjau berdata fiktif; demo publik tidak boleh mengaktifkan opsi itu.

Keputusan implementasi berikut diterima pada **2026-12-30** berdasarkan US-005:

16. **Antrean job:** tabel `jobs` dengan klaim `FOR UPDATE SKIP LOCKED`, lock default 2 menit, `attempts` bertambah saat klaim, default `max_attempts=8`, dan backoff `min(30 detik × 2^attempts, 1 jam) + jitter` dengan jitter 0–29 detik. Job menjadi `dead` saat mencapai `max_attempts`, melempar `JobPermanentError`, atau tidak memiliki handler.
17. **Pemulihan lock:** job `running` yang lock-nya kedaluwarsa dikembalikan ke `pending` bila `attempts < max_attempts`, atau menjadi `dead` bila percobaan sudah habis. Penyelesaian job hanya berlaku jika `locked_by` dan `attempts` masih sama, sehingga runner lama tidak dapat menimpa hasil runner baru.
18. **Transactional outbox:** `appendOutboxEvent(input, tx)` wajib memakai transaksi bisnis yang sama; rollback membatalkan keduanya. `dispatchOutbox()` mengunci event belum diproses dengan `FOR UPDATE SKIP LOCKED`, memanggil handler dengan transaksi yang sama, lalu mengisi `processed_at`; handler wajib idempotent dan tidak melakukan panggilan jaringan. Retry outbox dilakukan lewat job pemanggil, bukan kolom retry terpisah.
19. **Validasi dan keamanan:** tipe job/outbox mengikuti pola huruf kecil/angka/titik; payload wajib objek JSON maksimal 16 KiB; `dedupe_key` unik parsial; `last_error` disanitasi dan maksimal 1.000 karakter. Tabel `jobs` dan `outbox_events` mengaktifkan RLS serta mencabut hak `anon`/`authenticated`/`PUBLIC`; role aplikasi masih role pemilik sampai pemisahan role dilakukan.

## 4. Invariant Sistem

Invariant berikut harus dilindungi oleh constraint database dan integration test:

1. Order berbayar yang belum sah `paid` tidak menghasilkan tiket berbayar yang valid.
2. Satu registrasi hanya menghasilkan satu tiket meskipun webhook diterima berulang kali.
3. Webhook dan job bersifat at-least-once; efek bisnis tetap idempotent.
4. Kegagalan WhatsApp atau email tidak mengubah status pembayaran atau tiket.
5. Satu tiket hanya memiliki satu check-in aktif untuk satu event.
6. Pengguna, termasuk akun demo, tidak dapat membaca atau mengubah resource komunitas lain.
7. Perubahan harga dan biaya tidak mengubah snapshot transaksi historis.
8. Nilai dashboard dapat direkonsiliasi dengan data transaksi sesuai definisi metriknya.
9. Jumlah tiket yang menempati kuota dan reservasi aktif tidak melebihi kuota; setiap reservasi dilepas paling banyak satu kali.
10. Satu order memiliki paling banyak satu refund aktif atau berhasil, dan refund selalu 100% dari nominal yang dibayar.
11. Komunitas demo tidak mengirim email atau WhatsApp sungguhan, dan demo publik tidak memakai kredensial production.

## 5. Alternatif yang Dipertimbangkan

| Alternatif | Keputusan | Alasan |
| --- | --- | --- |
| Microservices sejak MVP | Ditolak untuk saat ini | Menambah kompleksitas deployment, observability, distributed transaction, dan kebutuhan tim. |
| React SPA + backend terpisah atau SvelteKit | Tidak dipilih | Dua deployment menambah pekerjaan; satu aplikasi Next.js cukup dan mudah di-hosting di Vercel Hobby. |
| Prisma atau Kysely | Tidak dipilih | Drizzle ringan, dekat dengan SQL, dan mendukung partial index serta `FOR UPDATE`. |
| Redis/BullMQ atau pg-boss | Tidak dipilih | Redis membutuhkan layanan tambahan; tabel `jobs` sendiri cukup untuk kebutuhan demo dan transaksional bersama data bisnis. |
| Multi-PSP aktif sejak awal | Ditolak untuk MVP | Rekonsiliasi, refund, dan perbedaan state machine akan memperlambat pengembangan; adapter tetap disiapkan. |
| Pembayaran production dengan split payment dan settlement ke organizer | Ditunda ke jalur production | Biaya tidak terjangkau, termasuk biaya Xendit xenPlatform mulai 1 Februari 2027, serta membutuhkan badan usaha dan KYC. |
| Mempercayai redirect/return URL pembayaran | Ditolak | Return URL dapat hilang, dimanipulasi, atau tidak mencerminkan status final. |
| Login email + password | Tidak dipilih | Magic link tidak memerlukan penyimpanan dan reset password, serta selaras dengan undangan tim melalui email. |
| Kirim ulang tiket dengan token baru dan mencabut token lama | Tidak dipilih untuk MVP | Menyimpan token terenkripsi memungkinkan kirim ulang tautan yang sama. |
| Analytics read model dengan projector | Ditunda | Perlu monitoring projector; agregasi langsung cukup untuk skala demo. |
| Event sourcing penuh/data warehouse | Ditunda | PostgreSQL dan outbox cukup untuk kebutuhan awal dan lebih mudah dioperasikan. |
| Layanan cron eksternal gratis, atau hanya mengandalkan pengunjung | Tidak dipilih | GitHub Actions terjadwal tersedia gratis di repository publik; tetap dikombinasikan dengan `after()` dan evaluasi malas. |
| Layanan error tracking khusus | Tidak dipakai untuk P0 | Log error terstruktur dan log hosting cukup untuk skala demo. |
| Aplikasi check-in native | Ditolak untuk MVP | PWA mengurangi biaya pengembangan dan distribusi aplikasi. |
| Check-in offline-first | Ditunda | Menambah konflik sinkronisasi dan risiko tiket yang dicabut tetap diterima di perangkat lama. |
| Gateway WhatsApp tidak resmi | Ditolak | Risiko pemblokiran, keamanan, keandalan, dan ketidaksesuaian dengan kebijakan platform. |

## 6. Konsekuensi

### Positif

- MVP dapat dikembangkan dan di-deploy oleh satu developer dengan biaya operasional Rp0.
- Transaksi tetap kuat tanpa distributed transaction.
- Integrasi PSP, WhatsApp, dan email dapat diganti tanpa menulis ulang seluruh sistem.
- Job asynchronous mengisolasi kegagalan layanan pihak ketiga dari alur utama.
- Dashboard selalu selaras dengan data transaksi dan tidak memerlukan projector.
- Pengunjung dapat mencoba demo langsung, dan developer lain dapat menjalankan proyek melalui docker-compose.

### Negatif dan biaya

- Batas modul membutuhkan disiplin code review agar monolith tidak menjadi big ball of mud.
- Queue, outbox, inbox, dan rekonsiliasi tetap menambah pekerjaan operasional.
- Owner perlu mempelajari Next.js dan TypeScript, termasuk perbedaan kode server dan browser.
- Pengingat dan notifikasi di demo publik dapat terlambat jika tidak ada pengunjung dan jadwal GitHub Actions terlambat.
- Paket gratis membatasi layanan: Supabase dapat dijeda, email terbatas per hari, dan WhatsApp tes hanya ke nomor terdaftar.
- Penyimpanan token tautan tiket terenkripsi menambah risiko jika kunci enkripsi bocor; kunci hanya disimpan di environment.
- Rate limiting di PostgreSQL lebih lambat daripada Redis, tetapi cukup untuk skala demo.
- Check-in online dapat terganggu di venue dengan internet buruk.
- Query dashboard on-demand perlu diganti atau ditambah projector jika data membesar.
- Perilaku sandbox dapat berbeda dari production; peluncuran sungguhan memerlukan keputusan tambahan pada bagian 10.
- Adapter mengurangi coupling, tetapi tidak membuat migrasi vendor menjadi gratis.

## 7. Validasi Implementasi

Keputusan arsitektur ini telah **Accepted**. Validasi berikut wajib diselesaikan sebelum demo publik dirilis, sesuai kriteria PRD v0.2 bagian 15:

1. Spike PSP terpilih sebelum M2 untuk membuktikan QRIS/e-wallet, signature webhook, expiry, pembatalan, refund, dan rekonsiliasi di sandbox.
2. Uji WhatsApp simulasi dan Meta Cloud API nomor tes, termasuk opt-in/opt-out, template, dan email fallback.
3. Uji threat model untuk QR palsu, replay webhook, pengambilalihan tautan tiket, penyalahgunaan akun demo, dan akses lintas komunitas.
4. Buat unit test dan integration test dengan Vitest dan PostgreSQL nyata untuk webhook duplikat/out-of-order, job retry, penerbitan tiket konkuren, perebutan kuota terakhir, pembayaran terlambat, refund bersamaan, dua check-in bersamaan, dan matriks otorisasi.
5. Buat e2e test Playwright untuk alur event gratis dan berbayar sampai check-in, dashboard, dan refund penuh.
6. Uji self-host melalui docker-compose, pemulihan melalui migration dan seed, serta pemicu job di demo publik.

## 8. Pertanyaan Terbuka

| Keputusan | Pilihan | Batas waktu |
| --- | --- | --- |
| **PSP sandbox** | Midtrans sandbox atau Xendit sandbox; pilih satu setelah spike. Durasi default jika PSP tidak mengembalikan expiry juga ditentukan saat spike. | Sebelum M2 |
| **Lisensi open source** | **MIT** masih merupakan usulan. | Sebelum M5 |
| Penyedia email | Rancangan memakai Resend free; sebelum dipakai, periksa kemampuan mengirim ke semua penerima dan kebutuhan verifikasi domain, atau pilih provider gratis lain. | Sebelum M1 |
| Domain demo | Subdomain gratis `vercel.app`; domain `.my.id` hanya jika diperlukan untuk email. | Sebelum M5 |
| Kredensial sandbox organizer di demo publik | Apakah pengunjung publik boleh menyimpan kredensial sandbox sendiri, atau hanya memakai sandbox platform. | Sebelum M2 |
| Reset data demo | Reset manual oleh pemilik proyek atau reset terjadwal, termasuk frekuensinya. | Sebelum M5 |
| Retensi data demo | Lama penyimpanan data yang dibuat pengunjung dan cara menghapusnya. | Sebelum M5 |
| Nama produk | Pertahankan nama kerja Platform Event Komunitas atau pilih nama untuk repository. | Sebelum M5 |
| Retensi audit log dan penghapusan data pribadi | Belum ditentukan berapa lama audit log (append-only) disimpan dan bagaimana menangani penghapusan data pribadi di kemudian hari. | Sebelum story penghapusan data: US-056, Sprint 14 |

## 9. ADR Lanjutan

ADR berikut mengikuti daftar ARD-001 bagian 20.4. Penulisannya tidak mengubah keputusan yang sudah Accepted dalam dokumen ini kecuali ADR baru menggantikannya secara eksplisit.

| ADR | Topik | Status |
| --- | --- | --- |
| ADR-002 | Pemilihan stack aplikasi, ORM, dan struktur modular monolith. | Diusulkan |
| ADR-003 | Strategi background job, outbox, dan scheduler di hosting gratis dan docker-compose. | Diusulkan |
| ADR-004 | Pemilihan PSP sandbox dan pemetaan status, expiry, serta refund. | Diusulkan |
| ADR-005 | Desain autentikasi magic link, sesi, dan step-up verification. | Diusulkan |
| ADR-006 | Desain token tiket (QR dan tautan tiket) serta penyimpanannya. | Diusulkan |
| ADR-007 | Adapter WhatsApp (simulasi dan Meta Cloud API) dan email. | Diusulkan |
| ADR-008 | Dashboard: read model projector atau agregasi on-demand. | Diusulkan |
| ADR-009 | Pembaruan ADR-001 agar sesuai arah demo open source; topiknya sudah dipenuhi oleh dokumen v0.2 ini. | Diusulkan |

ADR lain dapat dibuat jika diperlukan, misalnya untuk model dana production atau check-in offline-first bila kebutuhannya tervalidasi.

## 10. Jalur Menuju Production (di luar ruang lingkup)

Item berikut tidak menjadi syarat rilis demo dan memerlukan keputusan baru sebelum menerima uang sungguhan:

- Badan usaha terdaftar, PSP production, KYC organizer, dan pengaturan payout.
- Model dana: settlement langsung ke akun organizer/connected account melalui split payment, atau organizer memakai akun PSP sendiri dan platform menagih biaya secara terpisah. Platform tidak menampung dana organizer di rekening sendiri tanpa kajian hukum, finance, dan operasional refund yang memadai, termasuk aturan izin pembayaran dari Bank Indonesia.
- Kebijakan biaya dan pajak, serta klasifikasi pesan WhatsApp transaksional dan promosi.
- WhatsApp Business Platform resmi melalui Meta atau BSP, persetujuan template, dan penanggung biaya pesan.
- Hosting, database, email, backup, monitoring, dan pembatasan akses yang sesuai untuk penggunaan komersial.
- Validasi settlement, refund, retensi data, dan UU PDP dari sisi finance/legal.
