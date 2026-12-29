# SPRINT-PLAN-001: Rencana Sprint MVP — Platform Event Komunitas Indonesia

- **Status:** Draft
- **Versi:** 0.2
- **Tanggal:** 2026-12-30
- **Sumber:** [PRD-001 v0.2](PRD-001-mvp-platform-event-komunitas-indonesia-v0.2.md), [ARD-001](ARD-001-platform-event-komunitas-indonesia.md), [BACKLOG-001](BACKLOG-001-user-stories-p0.md)

## 1. Ringkasan

Rencana dasar terdiri dari **16 sprint (Sprint 0–15), yaitu 32 minggu**, untuk **60 story** dan **232 SP**. Dengan mempertimbangkan ketidakpastian, perkiraan waktunya **15–21 sprint atau 30–42 minggu**. Alur event gratis pertama sudah dapat didemokan pada akhir **Sprint 3 (minggu ke-8)**, dan alur pembayaran sandbox pertama pada akhir **Sprint 7 (minggu ke-16)**.

Rencana ini hanya mencakup P0. Fitur P1 dikerjakan setelah demo publik dirilis. Untuk pembagian story ke sprint, dokumen ini menjadi acuan jika berbeda dari nomor sprint yang tercatat di BACKLOG-001.

## 2. Asumsi

Asumsi berikut dapat diubah owner:

1. Owner mengerjakan proyek sendiri. Bot pendamping membantu membuat dan mereview pekerjaan, tetapi owner tetap perlu memahami dan menerima setiap perubahan.
2. Waktu yang tersedia **15–20 jam per minggu**, atau **30–40 jam per sprint dua minggu**. Seluruh waktu tersebut dipakai untuk pengerjaan dan penyelesaian story proyek, termasuk buffer.
3. Stack mengikuti ARD dan keputusan owner: Next.js App Router, TypeScript, PostgreSQL/Supabase, Drizzle, job di PostgreSQL, dashboard on-demand, Vitest, Playwright, dan GitHub Actions.
4. Biaya tetap Rp0. Rencana tidak mencakup fitur P1 maupun pekerjaan untuk peluncuran production.
5. Tanggal mulai belum ditentukan. Jadwal di bawah memakai **pekan relatif**.

## 3. Perkiraan velocity

**Angka velocity di dokumen ini adalah asumsi perencanaan, bukan data hasil pengukuran.**

- **20% waktu** dicadangkan untuk review, perbaikan bug, demo, dan retrospektif. Sisa waktu untuk mengerjakan story: **24–32 jam per sprint**.
- Sebagai padanan awal saja, **1 SP dianggap sekitar 2 jam** pekerjaan termasuk test. Dengan demikian, kapasitas adalah **12 SP** pada 15 jam per minggu hingga **16 SP** pada 20 jam per minggu.
- Semua sprint, termasuk **Sprint 0**, memakai kapasitas yang sama tanpa tahap peningkatan velocity.

| Sprint | Kapasitas rencana | Alasan |
| --- | ---: | --- |
| 0–15 | Target 14–15 SP, maksimum 16 SP | Target berada di sekitar nilai tengah 14 SP (17,5 jam per minggu). Beberapa sprint berisi 16 SP karena story tidak dipecah; beban tersebut tetap dalam batas waktu 20 jam per minggu. |

Sprint 0 diisi dengan pekerjaan setup proyek: repository dan CI, database, logging dan audit log, deployment awal, serta adapter email.

Setelah **Sprint 3**, ganti kapasitas rencana dengan rata-rata SP yang benar-benar selesai dan memenuhi Definition of Done. Jika owner hanya memiliki 15 jam per minggu secara konsisten, kurangi kapasitas menjadi 12 SP dan perpanjang jadwal.

## 4. Ringkasan sprint dan milestone

| Sprint | Minggu | Milestone | Fokus | SP |
| --- | --- | --- | --- | ---: |
| 0 | 1–2 | M1 | Setup proyek dan deployment awal | 15 |
| 1 | 3–4 | M1 | Job, pemicu job, dan login | 15 |
| 2 | 5–6 | M1 | Otorisasi, komunitas, dan penerbitan event | 14 |
| 3 | 7–8 | M1 | Event gratis end-to-end pertama | 13 |
| 4 | 9–10 | M1 | Kelengkapan tiket gratis dan verifikasi ulang | 14 |
| 5 | 11–12 | M1 → M2 | Penyelesaian M1 dan awal adapter pembayaran | 14 |
| 6 | 13–14 | M2 | Koneksi PSP sandbox dan biaya platform | 14 |
| 7 | 15–16 | M2 | Checkout dan tiket berbayar | 13 |
| 8 | 17–18 | M2 | Kedaluwarsa, pembayaran ulang, dan refund | 15 |
| 9 | 19–20 | M2 | Pembayaran terlambat dan pembatalan event | 16 |
| 10 | 21–22 | M2 → M3 | Rekonsiliasi dan awal notifikasi WhatsApp | 15 |
| 11 | 23–24 | M3 | Meta WhatsApp, pengingat, dan notifikasi perubahan | 15 |
| 12 | 25–26 | M4 | Check-in dan dashboard peserta | 14 |
| 13 | 27–28 | M4 → M5 | Dashboard keuangan dan demo publik | 16 |
| 14 | 29–30 | M5 | Monitoring, keamanan, dan aksesibilitas | 16 |
| 15 | 31–32 | M5 | Pemulihan, dokumentasi, dan rilis demo | 13 |
| | | | **Total** | **232** |

Pekerjaan mengikuti urutan milestone PRD bagian 14: **M1** selesai di tengah Sprint 5, **M2** selesai di tengah Sprint 10, **M3** selesai di Sprint 11, **M4** selesai di tengah Sprint 13, dan **M5** selesai di Sprint 15.

- Evaluasi PSP dilakukan di Sprint 5, sebelum implementasi adapter pembayaran, sesuai batas waktu PRD.
- Ekspor CSV daftar peserta dikerjakan di Sprint 7, sehingga laporan keuangan di Sprint 9 memakai aturan ekspor yang sama.
- Unggah logo dan cover yang bersifat opsional dikerjakan di Sprint 6 agar alur event gratis pertama selesai lebih cepat.

## 5. Grafik jadwal

Grafik memakai tanggal mulai ilustrasi **4 Januari 2027**. Ganti tanggal tersebut dengan tanggal mulai yang sebenarnya.

```mermaid
gantt
    title Rencana Sprint Platform Event Komunitas
    dateFormat  YYYY-MM-DD
    axisFormat  %d-%m-%Y
    tickInterval 4week
    section M1 Event gratis
    Sprint 0 - Setup proyek dan deployment awal :s0, 2027-01-04, 14d
    Sprint 1 - Job, pemicu job, dan login :s1, after s0, 14d
    Sprint 2 - Otorisasi, komunitas, dan penerbitan event :s2, after s1, 14d
    Sprint 3 - Event gratis end-to-end pertama :s3, after s2, 14d
    Sprint 4 - Kelengkapan tiket gratis dan verifikasi ulang :s4, after s3, 14d
    Sprint 5 - Penyelesaian M1 dan awal adapter pembayaran :s5, after s4, 14d
    section M2 Pembayaran sandbox
    Sprint 6 - Koneksi PSP sandbox dan biaya platform :s6, after s5, 14d
    Sprint 7 - Checkout dan tiket berbayar :s7, after s6, 14d
    Sprint 8 - Kedaluwarsa, pembayaran ulang, dan refund :s8, after s7, 14d
    Sprint 9 - Pembayaran terlambat dan pembatalan event :s9, after s8, 14d
    section M3 Notifikasi WhatsApp
    Sprint 10 - Rekonsiliasi dan awal notifikasi WhatsApp :s10, after s9, 14d
    Sprint 11 - Meta WhatsApp, pengingat, dan notifikasi perubahan :s11, after s10, 14d
    section M4 Check-in dan dashboard
    Sprint 12 - Check-in dan dashboard peserta :s12, after s11, 14d
    Sprint 13 - Dashboard keuangan dan demo publik :s13, after s12, 14d
    section M5 Pengerasan dan rilis
    Sprint 14 - Monitoring, keamanan, dan aksesibilitas :s14, after s13, 14d
    Sprint 15 - Pemulihan, dokumentasi, dan rilis demo :s15, after s14, 14d
```

## 6. Rincian Sprint 0–15

### Sprint 0 — Setup proyek dan deployment awal

**Milestone:** M1 · **Minggu:** 1–2

**Tujuan:** Menyiapkan repository, CI, database, logging dan audit log, deployment awal, serta adapter email.

| Urutan | ID | Story | SP |
| --- | --- | --- | ---: |
| 1 | US-001 | Repository Next.js, TypeScript, dan CI awal | 3 |
| 2 | US-002 | Database PostgreSQL lokal dan migration Drizzle | 3 |
| 3 | US-003 | Logging aman, audit log, dan rate limiting dasar | 3 |
| 4 | US-006 | Deployment awal ke Vercel dan Supabase | 3 |
| 5 | US-004 | Adapter email lokal, Resend, dan simulasi | 3 |
| | | **Total** | **15** |

**Demo/checkpoint:** Aplikasi berjalan lokal dan di URL Vercel; migration berhasil, health check terhubung ke Supabase, email uji dapat dikirim melalui adapter, dan CI GitHub Actions hijau.

**Risiko:**

- Konfigurasi lingkungan lokal dan hosting gratis berbeda.
- Email gratis tidak dapat mengirim ke penerima luar tanpa domain terverifikasi.

> **Keputusan yang harus ditutup:** penyedia email, hosting dan database, mekanisme pemicu job, serta nama repository.

### Sprint 1 — Job, pemicu job, dan login

**Milestone:** M1 · **Minggu:** 3–4

**Tujuan:** Menyediakan antrean job dan outbox, menjalankan job di lingkungan lokal dan deployment publik, serta mengaktifkan login magic link dan instrumentasi awal.

| Urutan | ID | Story | SP |
| --- | --- | --- | ---: |
| 1 | US-005 | Antrean job PostgreSQL dan transactional outbox | 5 |
| 2 | US-008 | Pemicu job lokal dan di hosting gratis | 3 |
| 3 | US-010 | Login magic link dan sesi | 5 |
| 4 | US-007 | Instrumentasi produk tanpa data pribadi | 2 |
| | | **Total** | **15** |

**Demo/checkpoint:** Pengguna masuk dengan magic link dan keluar dari sesi; job mengirim email baik secara lokal ke Mailpit maupun di deployment publik; kegagalan job dicoba ulang.

**Risiko:**

- Keterlambatan pemicu terjadwal GitHub Actions.
- Bug pada token atau sesi berdampak pada keamanan.

### Sprint 2 — Otorisasi, komunitas, dan penerbitan event

**Milestone:** M1 · **Minggu:** 5–6

**Tujuan:** Menegakkan izin di server dan memungkinkan owner membuat komunitas serta menerbitkan event gratis dengan satu tipe tiket.

| Urutan | ID | Story | SP |
| --- | --- | --- | ---: |
| 1 | US-012 | Otorisasi role dan isolasi komunitas | 3 |
| 2 | US-013 | Membuat profil dan halaman publik komunitas | 3 |
| 3 | US-015 | Membuat, menyunting, dan menerbitkan event | 5 |
| 4 | US-016 | Mengatur satu tipe tiket dan kuota | 3 |
| | | **Total** | **14** |

**Demo/checkpoint:** Owner membuat komunitas, membuat event online atau offline, mengatur tiket gratis, lalu menerbitkan event dan membuka halaman publiknya; akses dari pengguna komunitas lain ditolak.

**Risiko:**

- Kesalahan penanganan zona waktu WIB, WITA, dan WIT.
- Tautan pertemuan online tidak sengaja terkirim ke halaman publik.

### Sprint 3 — Event gratis end-to-end pertama

**Milestone:** M1 · **Minggu:** 7–8

**Tujuan:** Menyelesaikan alur vertikal pertama dari pembuatan event gratis sampai peserta menerima tiket.

| Urutan | ID | Story | SP |
| --- | --- | --- | ---: |
| 1 | US-018 | Registrasi guest untuk event gratis | 5 |
| 2 | US-033 | Penerbitan tiket dan halaman tiket aman | 5 |
| 3 | US-034 | Email konfirmasi tiket | 3 |
| | | **Total** | **13** |

**Demo/checkpoint:** Dari akun baru: buat komunitas → terbitkan event gratis → peserta mendaftar → halaman tiket terbuka → email konfirmasi diterima.

**Risiko:**

- Race condition pada kuota terakhir.
- Alur ini menggabungkan banyak modul sekaligus.

> Alur pertama ini belum lengkap: pencegahan pendaftaran duplikat dan kirim ulang tiket diselesaikan pada Sprint 4.

### Sprint 4 — Kelengkapan tiket gratis dan verifikasi ulang

**Milestone:** M1 · **Minggu:** 9–10

**Tujuan:** Menangani pendaftaran duplikat, kirim ulang tiket, dan pembatalan pendaftaran gratis, serta menyediakan verifikasi ulang aksi sensitif.

| Urutan | ID | Story | SP |
| --- | --- | --- | ---: |
| 1 | US-019 | Mencegah pendaftaran aktif ganda per email | 3 |
| 2 | US-035 | Kirim ulang tiket ke email terdaftar | 3 |
| 3 | US-011 | Verifikasi ulang untuk aksi sensitif | 5 |
| 4 | US-020 | Membatalkan pendaftaran gratis oleh organizer | 3 |
| | | **Total** | **14** |

**Demo/checkpoint:** Pendaftaran duplikat ditolak, peserta meminta kirim ulang tiket, admin membatalkan pendaftaran gratis, dan verifikasi ulang aksi sensitif berfungsi.

**Risiko:**

- Informasi tentang keberadaan email bocor melalui respons.
- Pembatalan yang diulang membebaskan kuota lebih dari sekali.

### Sprint 5 — Penyelesaian M1 dan awal adapter pembayaran

**Milestone:** M1 → M2 · **Minggu:** 11–12

**Tujuan:** Menambahkan pengelolaan tim, menguji alur gratis secara menyeluruh, memilih PSP sandbox, dan membuat interface pembayaran.

| Urutan | ID | Story | SP |
| --- | --- | --- | ---: |
| 1 | US-014 | Mengundang, mengubah, dan mencabut anggota tim | 5 |
| 2 | US-021 | Evaluasi dan pemilihan PSP sandbox | 3 |
| 3 | US-054 | Uji end-to-end event gratis dan audit akses awal | 3 |
| 4 | US-022 | Interface pembayaran dan adapter uji | 3 |
| | | **Total** | **14** |

**Demo/checkpoint:** Owner mengundang anggota dan mencabut akses; test Playwright event gratis dan audit lintas komunitas lulus; owner memilih PSP dan adapter uji berfungsi.

**Risiko:**

- Kesalahan izin antar-role atau antar-komunitas.
- Tidak ada PSP sandbox yang mendukung semua kebutuhan tanpa penyesuaian.

> **Keputusan yang harus ditutup:** PSP sandbox, serta apakah pengunjung demo publik boleh menyimpan kredensial sandbox sendiri.

### Sprint 6 — Koneksi PSP sandbox dan biaya platform

**Milestone:** M2 · **Minggu:** 13–14

**Tujuan:** Menghubungkan PSP sandbox terpilih, mengaktifkan pembayaran sandbox platform, menghitung biaya platform, dan menambahkan unggah gambar.

| Urutan | ID | Story | SP |
| --- | --- | --- | ---: |
| 1 | US-024 | Perhitungan biaya platform | 3 |
| 2 | US-025 | Mengaktifkan pembayaran sandbox platform | 3 |
| 3 | US-023 | Adapter PSP sandbox terpilih | 5 |
| 4 | US-009 | Unggah logo komunitas dan cover event | 3 |
| | | **Total** | **14** |

**Demo/checkpoint:** Owner mengaktifkan pembayaran sandbox platform, mengunggah logo atau cover, dan melihat pratinjau biaya 5% yang dibulatkan ke atas; contract test adapter lulus.

**Risiko:**

- Perilaku sandbox PSP berbeda dari dokumentasi.
- File yang diunggah tidak sesuai aturan tipe atau ukuran.

### Sprint 7 — Checkout dan tiket berbayar

**Milestone:** M2 · **Minggu:** 15–16

**Tujuan:** Menyelesaikan alur vertikal pembayaran sandbox: reservasi kuota, checkout, webhook, dan penerbitan tiket.

| Urutan | ID | Story | SP |
| --- | --- | --- | ---: |
| 1 | US-026 | Checkout QRIS dan e-wallet dengan reservasi kuota | 5 |
| 2 | US-027 | Webhook terverifikasi dan penerbitan tiket berbayar | 5 |
| 3 | US-047 | Ekspor CSV daftar peserta | 3 |
| | | **Total** | **13** |

**Demo/checkpoint:** Peserta membeli tiket melalui QRIS atau e-wallet sandbox, pembayaran diverifikasi webhook, dan tepat satu tiket diterbitkan. Admin juga dapat mengekspor CSV peserta.

**Risiko:**

- Webhook tidak dapat mencapai lingkungan lokal.
- Kesalahan verifikasi webhook atau penerbitan tiket ganda.

### Sprint 8 — Kedaluwarsa, pembayaran ulang, dan refund

**Milestone:** M2 · **Minggu:** 17–18

**Tujuan:** Menangani pembayaran kedaluwarsa atau dibatalkan, menyediakan refund penuh, dan mendukung kredensial sandbox organizer.

| Urutan | ID | Story | SP |
| --- | --- | --- | ---: |
| 1 | US-028 | Menghubungkan kredensial sandbox organizer | 5 |
| 2 | US-029 | Status pembayaran, kedaluwarsa, dan pembayaran ulang | 5 |
| 3 | US-036 | Refund penuh oleh owner atau finance | 5 |
| | | **Total** | **15** |

**Demo/checkpoint:** Peserta membatalkan pembayaran lalu mencoba lagi; owner atau finance melakukan refund penuh setelah verifikasi ulang; owner menghubungkan kredensial sandbox sendiri.

**Risiko:**

- Kedaluwarsa dan pembayaran sukses terjadi hampir bersamaan.
- Pengelolaan versi kredensial terenkripsi menjadi rumit.

### Sprint 9 — Pembayaran terlambat dan pembatalan event

**Milestone:** M2 · **Minggu:** 19–20

**Tujuan:** Menangani pembayaran terlambat dan ganda, membatalkan event beserta refund massal, dan menampilkan laporan keuangan.

| Urutan | ID | Story | SP |
| --- | --- | --- | ---: |
| 1 | US-037 | Menangani refund gagal dan percobaan ulang | 3 |
| 2 | US-030 | Pembayaran terlambat dan pembayaran ganda | 5 |
| 3 | US-017 | Membatalkan event dan merefund seluruh order | 5 |
| 4 | US-031 | Laporan transaksi dan ekspor CSV keuangan | 3 |
| | | **Total** | **16** |

**Demo/checkpoint:** Simulasi pembayaran terlambat saat kuota habis menghasilkan refund otomatis; pembatalan event merefund semua order berbayar; finance memeriksa laporan transaksi.

**Risiko:**

- Refund ganda saat retry.
- Batas jumlah panggilan atau waktu eksekusi pada refund massal.

> **Persiapan M3:** mulai proses nomor tes Meta dan template WhatsApp lebih awal karena persetujuan template dapat tertunda.

### Sprint 10 — Rekonsiliasi dan awal notifikasi WhatsApp

**Milestone:** M2 → M3 · **Minggu:** 21–22

**Tujuan:** Menyelesaikan M2 dengan rekonsiliasi dan runbook transaksi, lalu memulai M3 dengan persetujuan dan konfirmasi WhatsApp simulasi.

| Urutan | ID | Story | SP |
| --- | --- | --- | ---: |
| 1 | US-032 | Antrean rekonsiliasi dan runbook transaksi | 5 |
| 2 | US-038 | Mencatat persetujuan dan berhenti berlangganan WhatsApp | 3 |
| 3 | US-039 | Konfirmasi WhatsApp melalui provider simulasi | 5 |
| 4 | US-040 | Melihat jumlah pesan gagal per event | 2 |
| | | **Total** | **15** |

**Demo/checkpoint:** Finance meninjau antrean rekonsiliasi; peserta yang opt-in mendapat konfirmasi WhatsApp simulasi, sedangkan peserta tanpa opt-in tetap mendapat email.

**Risiko:**

- Perbedaan data sistem dan PSP tidak terdeteksi.
- Sprint ini memuat penutupan satu milestone dan awal milestone berikutnya.

> **Keputusan yang harus ditutup sebelum atau pada awal sprint:** konfigurasi WhatsApp untuk M3.

### Sprint 11 — Meta WhatsApp, pengingat, dan notifikasi perubahan

**Milestone:** M3 · **Minggu:** 23–24

**Tujuan:** Menyelesaikan WhatsApp automation dengan adapter Meta nomor tes, pengingat, serta notifikasi perubahan dan pembatalan.

| Urutan | ID | Story | SP |
| --- | --- | --- | ---: |
| 1 | US-041 | Adapter Meta WhatsApp Cloud API nomor tes | 5 |
| 2 | US-042 | Pengingat event terjadwal | 5 |
| 3 | US-043 | Notifikasi perubahan dan pembatalan event | 5 |
| | | **Total** | **15** |

**Demo/checkpoint:** Admin memicu pengingat dan mengirim notifikasi perubahan; nomor tes menerima WhatsApp, peserta lain menerima email sesuai aturan.

**Risiko:**

- Template WhatsApp ditolak atau nomor tes terbatas.
- Pengingat terkirim terlambat di hosting gratis.

### Sprint 12 — Check-in dan dashboard peserta

**Milestone:** M4 · **Minggu:** 25–26

**Tujuan:** Menyediakan check-in QR dan manual melalui PWA serta dashboard peserta, kehadiran, dan peserta kembali.

| Urutan | ID | Story | SP |
| --- | --- | --- | ---: |
| 1 | US-044 | Check-in dengan scan QR melalui PWA | 5 |
| 2 | US-045 | Check-in manual dengan kode tiket | 2 |
| 3 | US-046 | Ringkasan kehadiran event | 2 |
| 4 | US-048 | Dashboard peserta, kehadiran, dan peserta kembali | 5 |
| | | **Total** | **14** |

**Demo/checkpoint:** Staff memindai QR dari HP; pemindaian kedua menampilkan sudah check-in; owner membuka dashboard dan melihat kehadiran serta peserta kembali.

**Risiko:**

- Kamera browser berbeda antar-perangkat.
- Definisi metrik returning attendee salah diterjemahkan ke query.

### Sprint 13 — Dashboard keuangan dan demo publik

**Milestone:** M4 → M5 · **Minggu:** 27–28

**Tujuan:** Menyelesaikan dashboard keuangan dan menyediakan data contoh, login demo, serta reset demo.

| Urutan | ID | Story | SP |
| --- | --- | --- | ---: |
| 1 | US-049 | Dashboard penjualan dan biaya komunitas | 3 |
| 2 | US-050 | Data contoh deterministik | 5 |
| 3 | US-051 | Login demo satu klik dan isolasinya | 5 |
| 4 | US-052 | Reset data demo dan panduan pengunjung | 3 |
| | | **Total** | **16** |

**Demo/checkpoint:** Pengunjung menekan **Masuk sebagai demo organizer**, melihat data contoh, dan memakai fitur hanya di komunitas demo; pemilik proyek mereset demo.

**Risiko:**

- Akun demo publik mengakses atau mengubah data di luar haknya.
- Nilai dashboard berbeda dari laporan transaksi.

> **Keputusan yang harus ditutup:** reset data demo, retensi data demo, domain demo, nama produk, dan lisensi open source.

### Sprint 14 — Monitoring, keamanan, dan aksesibilitas

**Milestone:** M5 · **Minggu:** 29–30

**Tujuan:** Melengkapi monitoring dan kebijakan privasi, serta memeriksa keamanan dan aksesibilitas sebelum rilis.

| Urutan | ID | Story | SP |
| --- | --- | --- | ---: |
| 1 | US-055 | Monitoring operasional dan dead-letter | 5 |
| 2 | US-056 | Halaman kebijakan, retensi, dan penghapusan data | 3 |
| 3 | US-057 | Pemeriksaan keamanan menyeluruh sebelum rilis | 5 |
| 4 | US-058 | Aksesibilitas dan tampilan mobile | 3 |
| | | **Total** | **16** |

**Demo/checkpoint:** Pemilik proyek melihat monitoring dan menjalankan ulang job gagal; test matriks akses seluruh endpoint lulus; halaman kebijakan tersedia.

**Risiko:**

- Review keamanan menemukan masalah yang membutuhkan perubahan besar.
- Perbaikan aksesibilitas menyentuh banyak halaman.

### Sprint 15 — Pemulihan, dokumentasi, dan rilis demo

**Milestone:** M5 · **Minggu:** 31–32

**Tujuan:** Menguji pemulihan data, menyelesaikan dokumentasi self-hosting, dan menjalankan pemeriksaan akhir untuk merilis demo publik.

| Urutan | ID | Story | SP |
| --- | --- | --- | ---: |
| 1 | US-053 | Paket self-hosting, README, dan lisensi | 5 |
| 2 | US-059 | Uji end-to-end dan performa pada demo publik | 5 |
| 3 | US-060 | Backup, pemulihan, dan runbook operasional | 3 |
| | | **Total** | **13** |

**Demo/checkpoint:** Developer mengikuti README untuk menjalankan proyek dari awal; pemilik proyek memulihkan data demo; alur gratis, berbayar, check-in, dan refund berhasil di demo publik.

**Risiko:**

- Database Supabase dijeda menjelang rilis.
- Keputusan lisensi atau retensi data belum ditutup.
- Defect yang ditemukan pada uji akhir menunda rilis.

> Rilis hanya jika seluruh 14 kriteria kelayakan demo publik pada PRD bagian 15 terpenuhi.

## 7. Total durasi dan kemungkinan perpanjangan

| Skenario | Jumlah sprint | Durasi | Dasar perkiraan |
| --- | ---: | ---: | --- |
| Cepat | 15 | 30 minggu | Owner konsisten memiliki 20 jam per minggu, yaitu 16 SP per sprint setelah buffer. |
| Dasar | 16 | 32 minggu | Sesuai pembagian story pada dokumen ini. |
| Lambat | 21 | 42 minggu | Owner hanya memiliki 15 jam per minggu, yaitu 12 SP per sprint setelah buffer (20 sprint), ditambah 1 sprint untuk jeda kuliah atau kendala integrasi. |

Hal utama yang dapat memperpanjang jadwal:

- Integrasi PSP sandbox: perilaku expiry, webhook, e-wallet, atau refund berbeda dari kebutuhan PRD.
- Integrasi Meta WhatsApp: template ditolak atau nomor tes terbatas.
- Pembatasan email gratis terkait verifikasi domain dan batas harian.
- Perbaikan hasil review keamanan dan test konkurensi.
- Keputusan PRD bagian 16 yang terlambat ditutup.
- Bertambahnya ruang lingkup di luar P0, serta waktu kuliah owner.

Jika waktu tidak cukup, pindahkan story yang belum selesai ke sprint berikutnya dan perbarui jadwal. Jangan merilis demo publik dengan menghilangkan syarat P0 tanpa mengubah keputusan di PRD.

## 8. Cara memakai rencana ini bersama bot tim

Berikan setiap bot ID story dan minta bot membaca PRD, ARD, serta backlog yang terkait. Satu story tetap dikerjakan sesuai dependensinya di backlog.

| Bot | Story yang diberikan | Tanggung jawab |
| --- | --- | --- |
| **Frontend Dev** | Halaman login (US-010), komunitas (US-013), event dan tiket (US-015, US-016, US-009), registrasi dan halaman tiket (US-018, US-033), checkout dan status (US-026, US-029), check-in (US-044, US-045, US-046), dashboard (US-048, US-049), halaman demo (US-051, US-052), aksesibilitas (US-058) | UI responsif berbahasa Indonesia, form, validasi tampilan, dan aksesibilitas. |
| **Backend Dev** | Fondasi (US-001–US-009), auth dan otorisasi (US-010, US-011, US-012, US-014), registrasi, pembayaran, refund, notifikasi, serta data demo | Migration Drizzle, logika bisnis, transaksi database, job, dan adapter. Frontend dan Backend menyepakati bentuk API sebelum mengerjakan bagian masing-masing. |
| **QA & Code Review** | Semua story saat selesai, terutama US-054, US-059, dan US-058 | Review kode dan test kasus sulit: webhook duplikat/out-of-order, kuota terakhir, pembayaran terlambat, refund bersamaan, retry worker, dan dua check-in bersamaan. |
| **Security** | Login dan verifikasi ulang (US-010, US-011), otorisasi (US-012, US-014, US-054), pembayaran dan kredensial (US-025, US-028, US-027, US-030, US-036), token tiket (US-033, US-035), ekspor (US-047, US-031), demo (US-051, US-052), serta review akhir (US-057, US-056) | Review auth, otorisasi, webhook, token, kredensial, dan data pribadi sebelum story ditutup. |

Alur kerja tiap sprint:

1. Di awal sprint, owner memilih story sesuai urutan dependensi dan menyerahkannya ke Frontend Dev dan/atau Backend Dev.
2. Setelah perubahan siap, QA & Code Review memeriksanya. Security ikut memeriksa jika story menyentuh auth, akses data, pembayaran, webhook, atau token.
3. Owner memperbaiki temuan, memastikan CI hijau, dan menerima story berdasarkan Definition of Done.
4. Di akhir sprint, owner menjalankan demo/checkpoint, mencatat SP yang selesai, dan menyesuaikan kapasitas sprint berikutnya.
