# BACKLOG-001: User Stories P0 — Platform Event Komunitas Indonesia

- **Status:** Draft
- **Versi:** 0.1
- **Tanggal:** 2026-12-30
- **Sumber:** [PRD-001 v0.2](PRD-001-mvp-platform-event-komunitas-indonesia-v0.2.md), [ARD-001](ARD-001-platform-event-komunitas-indonesia.md)
- **Rencana pelaksanaan:** [SPRINT-PLAN-001](SPRINT-PLAN-001-mvp.md)

## 1. Ringkasan

Backlog ini mencakup seluruh kebutuhan **P0** untuk demo open source tanpa biaya, termasuk pekerjaan teknis yang dibutuhkan ARD. Terdapat **60 story** dengan total **232 story points (SP)**.

| Konvensi | Penjelasan |
| --- | --- |
| Estimasi | Skala Fibonacci 1, 2, 3, 5, 8. Estimasi adalah perkiraan awal, bukan hasil pengukuran. Story yang ternyata lebih besar dari 8 harus dipecah. |
| Prioritas | Semua story di bawah adalah P0 atau pekerjaan teknis pendukung P0. |
| Dependensi | Story yang perlu dikerjakan sebelumnya. Jika dependensi berada di sprint yang sama, kerjakan dependensi tersebut lebih dulu. |
| Area | Area tim yang terlibat. Pembagian ke bot dijelaskan di rencana sprint. |
| Kode tambahan | Aturan bisnis dan kebutuhan nonfungsional tidak memiliki ID di PRD, sehingga backlog memberi kode **BR-01–BR-04** dan **NFR-01–NFR-06** untuk pelacakan. |

Stack yang sudah disetujui owner: Next.js App Router, TypeScript, dan PostgreSQL, mengikuti ARD (Drizzle, job di PostgreSQL, adapter provider). Dashboard dihitung langsung dari data sumber setiap kali dibuka.

## 2. Definition of Done

Sebuah story dianggap selesai jika:

- [ ] Semua acceptance criteria terpenuhi dan tidak ada defect kritis yang diketahui pada bagian yang diubah.
- [ ] Kode direview: owner membaca ulang perubahannya sendiri melalui pull request dan meminta review kepada QA & Code Review. Perubahan pada auth, otorisasi, pembayaran, webhook, atau token juga direview oleh Security.
- [ ] Unit test dan/atau integration test Vitest ditambahkan sesuai perubahan. Test konkurensi memakai PostgreSQL sungguhan.
- [ ] Kasus sulit yang berkaitan dengan story diuji: webhook duplikat dan out-of-order, perebutan kuota terakhir, pendaftaran email sama secara bersamaan, pembayaran terlambat, dua refund bersamaan, retry worker tanpa tiket atau pesan duplikat, serta dua check-in bersamaan.
- [ ] Perubahan database dibuat melalui migration Drizzle dan constraint penting ditegakkan di database.
- [ ] Otorisasi komunitas dan role diperiksa di server untuk setiap resource baru.
- [ ] Log dan analytics tidak memuat PII, token, signature, atau kredensial; tidak ada secret di repository.
- [ ] Tampilan berbahasa Indonesia, berfungsi di mobile dan desktop, serta form memiliki label dan dapat digunakan dengan keyboard.
- [ ] Event instrumentasi PRD bagian 12 yang terkait dengan fitur tersebut tercatat.
- [ ] README, runbook, atau dokumen arsitektur diperbarui jika cara setup, perilaku, atau keputusan berubah.
- [ ] CI GitHub Actions hijau: lint, typecheck, migration, test, build, dan pemeriksaan secret.
- [ ] Fitur ditunjukkan pada akhir sprint dan diterima owner.

## 3. Ringkasan per epic

| No. | Epic | Jumlah story | Total SP |
| --- | --- | ---: | ---: |
| 1 | Fondasi & setup | 9 | 28 |
| 2 | Auth | 2 | 10 |
| 3 | Komunitas & tim | 3 | 11 |
| 4 | Event & tiket | 3 | 13 |
| 5 | Registrasi guest | 3 | 11 |
| 6 | Pembayaran sandbox | 12 | 50 |
| 7 | Tiket | 3 | 11 |
| 8 | Refund | 2 | 8 |
| 9 | Notifikasi WhatsApp & email | 6 | 25 |
| 10 | Check-in | 3 | 9 |
| 11 | Dashboard & ekspor | 3 | 11 |
| 12 | Demo mode & dokumentasi | 4 | 18 |
| 13 | Keamanan/kualitas | 7 | 27 |
| | **Total** | **60** | **232** |

## 4. User stories

### Epic 1 — Fondasi & setup

#### US-001 — Repository Next.js, TypeScript, dan CI awal

Sebagai developer proyek, saya ingin menyiapkan repository Next.js App Router dan TypeScript dengan CI, agar setiap perubahan diperiksa otomatis sejak awal.

- **PRD:** NFR-01, NFR-02
- **Estimasi:** 3 SP
- **Dependensi:** Tidak ada
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 0
- **Acceptance criteria:**
  - **Dengan kondisi** repository baru, **ketika** developer menjalankan aplikasi lokal, **maka** halaman awal berbahasa Indonesia tampil dan struktur folder mengikuti ARD bagian 21.
  - **Dengan kondisi** ada push atau pull request, **ketika** GitHub Actions berjalan, **maka** install dengan lockfile, lint, typecheck, test Vitest, build, dan pemeriksaan secret dijalankan.
  - **Dengan kondisi** diperlukan konfigurasi, **ketika** developer menyalin `.env.example`, **maka** hanya contoh tanpa nilai rahasia yang tersedia dan file `.env` diabaikan Git.

#### US-002 — Database PostgreSQL lokal dan migration Drizzle

Sebagai developer proyek, saya ingin menjalankan PostgreSQL lewat docker-compose dan membuat migration dengan Drizzle, agar skema data dapat dibuat ulang secara konsisten.

- **PRD:** NFR-01, NFR-04
- **Estimasi:** 3 SP
- **Dependensi:** US-001
- **Area:** Backend, QA
- **Sprint:** 0
- **Acceptance criteria:**
  - **Dengan kondisi** Docker tersedia, **ketika** developer menjalankan docker-compose untuk `db` dan Mailpit, **maka** database dan mail catcher lokal dapat diakses.
  - **Dengan kondisi** database kosong, **ketika** `npm run db:migrate` dijalankan, **maka** migration berhasil, mengaktifkan ekstensi pgcrypto, dan mencatat migration; tabel domain dibuat pada story masing-masing sesuai konvensi ARD bagian 9.1.
  - **Dengan kondisi** environment wajib tidak ada atau salah, **ketika** aplikasi mulai, **maka** validasi Zod menampilkan nama variabel yang bermasalah tanpa menampilkan nilai rahasia.
  - **Dengan kondisi** CI berjalan, **ketika** integration test pertama dieksekusi, **maka** test memakai PostgreSQL sungguhan yang sudah dimigrasikan.

#### US-003 — Logging aman, audit log, dan rate limiting dasar

Sebagai developer proyek, saya ingin memiliki logger, audit log, dan pembatas percobaan bersama, agar semua fitur memakai perlindungan yang sama.

- **PRD:** NFR-04, NFR-05
- **Estimasi:** 3 SP
- **Dependensi:** US-002
- **Area:** Backend, Security, QA
- **Sprint:** 1
- **Acceptance criteria:**
  - **Dengan kondisi** sebuah request memuat email, token, signature, atau kredensial, **ketika** aplikasi menulis log terstruktur, **maka** nilai tersebut tidak tercatat dan log memakai ID internal.
  - **Dengan kondisi** aksi sensitif terjadi, **ketika** modul mencatat audit, **maka** catatan append-only memuat aktor, komunitas, aksi, resource, dan waktu tanpa token atau isi pesan.
  - **Dengan kondisi** jumlah request melewati batas pada tabel `rate_limits`, **ketika** request berikutnya datang, meskipun dilayani instance lain, **maka** request ditolak.
  - **Dengan kondisi** request mutasi berbasis cookie berasal dari Origin lain, **ketika** server menerimanya, **maka** request ditolak.

#### US-004 — Adapter email lokal, Resend, dan simulasi

Sebagai developer proyek, saya ingin memilih provider email melalui konfigurasi, agar email dapat diuji lokal tanpa mengirim pesan sungguhan.

- **PRD:** INT-001
- **Estimasi:** 3 SP
- **Dependensi:** US-002
- **Area:** Backend, QA, Security
- **Sprint:** 1
- **Acceptance criteria:**
  - **Dengan kondisi** pengembangan lokal memakai SMTP, **ketika** aplikasi mengirim email, **maka** email terbaca di Mailpit dan tidak dikirim ke internet.
  - **Dengan kondisi** `EMAIL_PROVIDER` diubah menjadi Resend atau simulasi, **ketika** aplikasi dijalankan ulang, **maka** provider tersebut dipakai tanpa mengubah logika bisnis.
  - **Dengan kondisi** dipakai provider simulasi, **ketika** pesan dicatat, **maka** data penerima disamarkan dan isi bertautan hanya terlihat di lingkungan lokal atau pratinjau demo berdata fiktif.
  - **Dengan kondisi** magic link pengguna non-demo gagal karena batas email, **ketika** pengiriman dicoba, **maka** email tidak diam-diam disimulasikan dan kegagalannya tercatat.

#### US-005 — Antrean job PostgreSQL dan transactional outbox

Sebagai developer proyek, saya ingin menyimpan pekerjaan latar belakang di PostgreSQL, agar email dan proses lain dapat dicoba ulang tanpa server antrean tambahan.

- **PRD:** NFR-03, INT-001
- **Estimasi:** 5 SP
- **Dependensi:** US-003
- **Area:** Backend, QA
- **Sprint:** 1
- **Acceptance criteria:**
  - **Dengan kondisi** dua runner berjalan bersamaan, **ketika** keduanya mengambil job, **maka** `FOR UPDATE SKIP LOCKED` mencegah job yang sama diambil dua kali secara bersamaan.
  - **Dengan kondisi** perubahan bisnis dan outbox disimpan dalam satu transaksi, **ketika** transaksi dibatalkan, **maka** outbox juga tidak tersimpan.
  - **Dengan kondisi** job gagal sementara, **ketika** runner mencoba ulang, **maka** retry memakai backoff dan berhenti sebagai `dead` setelah batas percobaan atau jika error permanen.
  - **Dengan kondisi** runner mati di tengah job, **ketika** lock job kedaluwarsa, **maka** runner berikutnya mengambil job tersebut dan handler idempotent tidak menggandakan efek bisnis.

#### US-006 — Deployment awal ke Vercel dan Supabase

Sebagai developer proyek, saya ingin melakukan deployment awal ke hosting gratis, agar masalah deployment ditemukan sebelum fitur menumpuk.

- **PRD:** NFR-04, NFR-01
- **Estimasi:** 3 SP
- **Dependensi:** US-002, US-003
- **Area:** Backend, Frontend, Security, QA
- **Sprint:** 2
- **Acceptance criteria:**
  - **Dengan kondisi** proyek dihubungkan ke Vercel Hobby dan Supabase free, **ketika** branch utama di-deploy, **maka** aplikasi dapat dibuka melalui HTTPS pada subdomain `vercel.app`.
  - **Dengan kondisi** deployment publik, **ketika** environment diperiksa, **maka** secret hanya berada di pengaturan hosting dan tidak ada kredensial production.
  - **Dengan kondisi** database dapat diakses atau tidak dapat diakses, **ketika** `GET /api/health` dipanggil, **maka** respons menunjukkan kondisi koneksi database.
  - **Dengan kondisi** deployment adalah demo publik, **ketika** pengunjung membuka halaman, **maka** halaman menampilkan penanda demo dan tidak menerima uang sungguhan.

#### US-007 — Instrumentasi produk tanpa data pribadi

Sebagai pemilik proyek, saya ingin mencatat event penggunaan produk, agar alur dapat dipantau tanpa mengumpulkan data pribadi di analytics.

- **PRD:** NFR-06
- **Estimasi:** 2 SP
- **Dependensi:** US-003
- **Area:** Backend, QA, Security
- **Sprint:** 3
- **Acceptance criteria:**
  - **Dengan kondisi** komunitas dibuat atau event diterbitkan, **ketika** aksi berhasil, **maka** event `community_created` atau event terkait tercatat beserta timestamp dan ID internal/pseudonim.
  - **Dengan kondisi** fitur berikutnya dibangun, **ketika** modul mencatat event pada daftar PRD bagian 12 melalui modul instrumentasi, **maka** nama, email, nomor telepon, isi pesan, dan token tiket tidak ikut tercatat.
  - **Dengan kondisi** pencatatan analytics gagal, **ketika** transaksi bisnis terjadi, **maka** transaksi tersebut tidak ikut gagal.

#### US-008 — Pemicu job lokal dan di hosting gratis

Sebagai developer proyek, saya ingin menjalankan job di docker-compose maupun Vercel Hobby, agar pekerjaan terjadwal tetap diproses dalam batas paket gratis.

- **PRD:** NFR-03
- **Estimasi:** 3 SP
- **Dependensi:** US-005
- **Area:** Backend, Security, QA
- **Sprint:** 5
- **Acceptance criteria:**
  - **Dengan kondisi** berjalan di docker-compose, **ketika** job jatuh tempo, **maka** service `worker` memprosesnya secara berkala.
  - **Dengan kondisi** berjalan di Vercel, **ketika** request penting selesai, **maka** `after()` memproses sebagian job; GitHub Actions terjadwal dan cron harian menjadi pemicu tambahan.
  - **Dengan kondisi** request ke endpoint internal job tidak membawa secret yang benar, **ketika** endpoint dipanggil, **maka** request ditolak.
  - **Dengan kondisi** banyak job menunggu, **ketika** runner dipanggil di serverless, **maka** runner berhenti sebelum batas waktu aman dan sisanya dikerjakan pemanggilan berikutnya.

#### US-009 — Unggah logo komunitas dan cover event

Sebagai organizer, saya ingin mengunggah logo dan cover opsional, agar halaman komunitas dan event lebih mudah dikenali.

- **PRD:** COMM-001, EVT-001
- **Estimasi:** 3 SP
- **Dependensi:** US-015
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 8
- **Acceptance criteria:**
  - **Dengan kondisi** organizer mengunggah PNG, JPEG, atau WebP maksimal 2 MB, **ketika** disimpan, **maka** gambar tersedia melalui Supabase Storage di demo publik atau volume lokal di self-host.
  - **Dengan kondisi** file melebihi ukuran atau tipenya tidak didukung, **ketika** diunggah, **maka** server menolaknya.
  - **Dengan kondisi** organizer tidak mengunggah gambar, **ketika** komunitas atau event disimpan, **maka** penyimpanan tetap berhasil.

### Epic 2 — Auth

#### US-010 — Login magic link dan sesi

Sebagai organizer atau staff, saya ingin masuk melalui magic link email, agar dapat mengakses dashboard tanpa password.

- **PRD:** AUTH-001
- **Estimasi:** 5 SP
- **Dependensi:** US-004, US-005, US-003
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 2
- **Acceptance criteria:**
  - **Dengan kondisi** pengguna meminta magic link, **ketika** form dikirim, **maka** respons selalu sama untuk email terdaftar maupun tidak, dan permintaan dibatasi rate limiting.
  - **Dengan kondisi** email magic link diterima, **ketika** tautan dibuka, **maka** halaman hanya menampilkan tombol konfirmasi; token baru terpakai setelah tombol ditekan.
  - **Dengan kondisi** token sudah dipakai atau berumur lebih dari 15 menit, **ketika** pengguna mencoba masuk, **maka** login ditolak. Token hanya disimpan sebagai hash dan tidak masuk log.
  - **Dengan kondisi** pengguna baru berhasil memverifikasi email, **ketika** masuk, **maka** ia dapat membuat komunitas pertama, dan tidak dapat bergabung ke komunitas lain tanpa undangan.
  - **Dengan kondisi** sesi aktif, **ketika** pengguna menekan keluar atau sesi melewati 30 hari, **maka** sesi tidak berlaku lagi.
  - **Dengan kondisi** seseorang mendaftar sebagai peserta, **ketika** pendaftaran selesai, **maka** ia tidak perlu dan tidak dapat membuat akun peserta.

#### US-011 — Verifikasi ulang untuk aksi sensitif

Sebagai owner komunitas, saya ingin aksi sensitif meminta verifikasi ulang melalui email, agar sesi yang tertinggal terbuka tidak cukup untuk melakukan aksi berisiko.

- **PRD:** AUTH-001
- **Estimasi:** 5 SP
- **Dependensi:** US-010
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 5
- **Acceptance criteria:**
  - **Dengan kondisi** pengguna melakukan refund, pembatalan event yang memicu refund, perubahan pengaturan pembayaran, perubahan role, atau pengiriman undangan, **ketika** verifikasi ulang belum selesai, **maka** server menolak aksi dan mengirim tautan verifikasi.
  - **Dengan kondisi** tautan verifikasi diterbitkan, **ketika** dikonfirmasi, **maka** grant hanya berlaku untuk pengguna, aksi, dan resource tersebut selama 10 menit dan dipakai satu kali.
  - **Dengan kondisi** tautan sudah dipakai, kedaluwarsa setelah 15 menit, atau dipakai untuk aksi lain, **ketika** digunakan, **maka** server menolaknya.

### Epic 3 — Komunitas & tim

#### US-012 — Otorisasi role dan isolasi komunitas

Sebagai owner komunitas, saya ingin izin setiap role diperiksa di server, agar anggota dan komunitas lain tidak mengakses data di luar haknya.

- **PRD:** COMM-002, NFR-04
- **Estimasi:** 3 SP
- **Dependensi:** US-010
- **Area:** Backend, Security, QA
- **Sprint:** 2
- **Acceptance criteria:**
  - **Dengan kondisi** pengguna bukan anggota komunitas pemilik resource, **ketika** ia meminta resource tersebut langsung ke server, **maka** server mengembalikan `404`.
  - **Dengan kondisi** anggota mengakses fitur, **ketika** server memeriksa izin, **maka** keputusan mengikuti matriks ARD bagian 7.2 dan role dibaca ulang dari database pada setiap request.
  - **Dengan kondisi** ada Server Action atau Route Handler dashboard, **ketika** test matriks role × endpoint berjalan di CI, **maka** akses yang tidak berhak ditolak.

#### US-013 — Membuat profil dan halaman publik komunitas

Sebagai pengguna terverifikasi, saya ingin membuat komunitas, agar dapat menerbitkan event atas nama komunitas tersebut.

- **PRD:** COMM-001, AUTH-001
- **Estimasi:** 3 SP
- **Dependensi:** US-010, US-012
- **Area:** Frontend, Backend, QA
- **Sprint:** 3
- **Acceptance criteria:**
  - **Dengan kondisi** pengguna terverifikasi, **ketika** ia mengisi nama, deskripsi, kota opsional, dan zona waktu default, **maka** komunitas tersimpan dan ia menjadi satu-satunya owner.
  - **Dengan kondisi** nama kosong atau melebihi batas karakter, **ketika** form dikirim, **maka** sistem menolak dan menampilkan pesan pada field tersebut.
  - **Dengan kondisi** komunitas memiliki event draft dan published, **ketika** pengunjung membuka halaman komunitas, **maka** hanya event mendatang dan lampau yang published dari komunitas itu yang tampil.

#### US-014 — Mengundang, mengubah, dan mencabut anggota tim

Sebagai owner komunitas, saya ingin mengelola anggota dan role, agar setiap orang hanya mengerjakan bagian tugasnya.

- **PRD:** COMM-002, AUTH-001
- **Estimasi:** 5 SP
- **Dependensi:** US-013, US-011, US-015
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 6
- **Acceptance criteria:**
  - **Dengan kondisi** owner mengirim undangan atau mengubah role, **ketika** verifikasi ulang selesai, **maka** undangan terkirim atau role berubah dan perubahan dicatat di audit log.
  - **Dengan kondisi** undangan ditujukan ke suatu email, **ketika** pengguna dengan email lain mencoba menerimanya, **maka** akses ditolak.
  - **Dengan kondisi** akses anggota dicabut, **ketika** anggota tersebut mengirim request berikutnya, **maka** akses ditolak meskipun sesinya belum berakhir.
  - **Dengan kondisi** check-in staff menjadi anggota komunitas, **ketika** owner menugaskannya ke event tertentu, **maka** staff hanya dapat mengakses check-in event yang ditugaskan.
  - **Dengan kondisi** anggota mencoba memindahkan kepemilikan atau menghapus owner, **ketika** aksi dikirim, **maka** sistem menolaknya.

### Epic 4 — Event & tiket

#### US-015 — Membuat, menyunting, dan menerbitkan event

Sebagai admin event, saya ingin membuat dan menerbitkan event online atau offline, agar peserta dapat membuka informasi event melalui URL publik.

- **PRD:** EVT-001
- **Estimasi:** 5 SP
- **Dependensi:** US-012, US-013
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 3
- **Acceptance criteria:**
  - **Dengan kondisi** admin mengisi judul, deskripsi, waktu, zona waktu, format, lokasi atau tautan pertemuan, dan kontak organizer, **ketika** draft disimpan lalu diterbitkan, **maka** event dapat dibuka melalui URL publik.
  - **Dengan kondisi** waktu selesai tidak setelah waktu mulai, **ketika** event disimpan, **maka** sistem menolaknya.
  - **Dengan kondisi** event online, **ketika** halaman publik event atau komunitas dibuka, **maka** tautan pertemuan tidak dikirim ke browser publik.
  - **Dengan kondisi** organizer mengubah tautan pertemuan, **ketika** peserta bertiket valid membuka tiketnya, **maka** tautan terbaru tampil dan organizer mendapat konfirmasi sebelum mengirim notifikasi perubahan.
  - **Dengan kondisi** event masih draft, **ketika** pengunjung membuka URL-nya, **maka** informasi draft tidak terlihat.
  - **Dengan kondisi** halaman event dibuka, **ketika** pengunjung membaca detail, **maka** jadwal menampilkan zona waktu event serta kontak organizer dan kebijakan refund tersedia.

#### US-016 — Mengatur satu tipe tiket dan kuota

Sebagai admin event, saya ingin mengatur tipe tiket, harga, kuota, dan periode penjualan, agar pendaftaran sesuai dengan kapasitas event.

- **PRD:** EVT-002
- **Estimasi:** 3 SP
- **Dependensi:** US-015
- **Area:** Frontend, Backend, QA
- **Sprint:** 3
- **Acceptance criteria:**
  - **Dengan kondisi** admin membuat event, **ketika** ia mengatur tiket, **maka** tersedia satu tipe tiket dengan nama, harga integer rupiah, kuota, serta awal dan akhir penjualan.
  - **Dengan kondisi** harga gratis, **ketika** disimpan, **maka** nilainya Rp0. Perhitungan biaya tiket berbayar dilengkapi pada bagian pembayaran.
  - **Dengan kondisi** sudah ada tiket atau reservasi, **ketika** admin mengurangi kuota di bawah jumlah yang terpakai, **maka** perubahan ditolak.
  - **Dengan kondisi** ada order lama, **ketika** admin mengubah harga, **maka** order lama tidak berubah.
  - **Dengan kondisi** kuota habis atau periode penjualan tidak aktif, **ketika** peserta mencoba mendaftar, **maka** sistem menolak pendaftaran.

#### US-017 — Membatalkan event dan merefund seluruh order

Sebagai owner atau admin, saya ingin membatalkan event, agar peserta tidak lagi mendaftar dan pembayaran mereka dikembalikan.

- **PRD:** EVT-003, PAY-003, BR-03
- **Estimasi:** 5 SP
- **Dependensi:** US-037, US-030
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 10
- **Acceptance criteria:**
  - **Dengan kondisi** owner atau admin membuka pembatalan event, **ketika** dialog tampil, **maka** ringkasan dampak terlihat dan verifikasi ulang diwajibkan jika pembatalan memicu refund.
  - **Dengan kondisi** pembatalan dikonfirmasi, **ketika** transaksi selesai, **maka** halaman publik menampilkan status dibatalkan, pendaftaran ditutup, tiket tidak berlaku, reservasi dilepas, dan sistem mencoba membatalkan payment pending di PSP.
  - **Dengan kondisi** ada order berbayar, **ketika** event dibatalkan, termasuk oleh admin, **maka** semua order tersebut direfund 100% melalui job dan dicatat di audit log bersama identitas pelaku.
  - **Dengan kondisi** pembayaran masuk setelah event dibatalkan, **ketika** webhook diproses, **maka** pembayaran direfund penuh secara otomatis.
  - **Dengan kondisi** sebagian refund atau notifikasi gagal, **ketika** organizer melihat status, **maka** kegagalan terlihat dan dapat ditindaklanjuti, dan sistem tidak menyatakan semua proses berhasil.

### Epic 5 — Registrasi guest

#### US-018 — Registrasi guest untuk event gratis

Sebagai peserta, saya ingin mendaftar event tanpa membuat akun, agar dapat bergabung dengan cepat.

- **PRD:** REG-001, EVT-002, TKT-001, WA-001, BR-01
- **Estimasi:** 5 SP
- **Dependensi:** US-016, US-005
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 4
- **Acceptance criteria:**
  - **Dengan kondisi** event gratis diterbitkan, **ketika** peserta mengisi nama, email, dan nomor WhatsApp serta menyetujui syarat dan privasi, **maka** registrasi, order Rp0, pemakaian kuota, dan tiket dibuat dalam satu transaksi tanpa checkout pembayaran.
  - **Dengan kondisi** peserta memasukkan nomor `08...` dan email dengan spasi atau huruf besar, **ketika** form dikirim, **maka** nomor menjadi `+62...` dan email dinormalisasi; input salah menampilkan error di samping field.
  - **Dengan kondisi** peserta belum menyetujui syarat dan privasi, **ketika** mengirim form, **maka** pendaftaran ditolak. Opt-in WhatsApp berupa checkbox terpisah yang tidak dicentang secara default.
  - **Dengan kondisi** peserta menekan submit berulang kali, **ketika** request diterima, **maka** hanya satu pendaftaran dan satu tiket yang dibuat.
  - **Dengan kondisi** tersisa satu kuota, **ketika** beberapa peserta mendaftar bersamaan, **maka** hanya satu yang berhasil.

#### US-019 — Mencegah pendaftaran aktif ganda per email

Sebagai admin event, saya ingin satu email hanya memiliki satu pendaftaran aktif per event, agar daftar peserta tidak berisi duplikasi.

- **PRD:** REG-001
- **Estimasi:** 3 SP
- **Dependensi:** US-018
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 5
- **Acceptance criteria:**
  - **Dengan kondisi** email sudah memiliki pendaftaran aktif, **ketika** email yang sama mendaftar lagi, **maka** sistem menolak dengan pesan jelas dan menawarkan Kirim ulang tiket, tanpa menampilkan data pendaftaran sebelumnya.
  - **Dengan kondisi** dua pendaftaran dengan email sama dikirim bersamaan, **ketika** keduanya diproses, **maka** database hanya menerima satu pendaftaran aktif.
  - **Dengan kondisi** pendaftaran sebelumnya kedaluwarsa, gagal, dibatalkan, atau direfund penuh, **ketika** email yang sama mendaftar lagi, **maka** pendaftaran baru diterima jika kuota tersedia.
  - **Dengan kondisi** registrasi melewati batas percobaan, **ketika** request berikutnya datang, **maka** rate limiting menolaknya.

#### US-020 — Membatalkan pendaftaran gratis oleh organizer

Sebagai owner atau admin, saya ingin membatalkan pendaftaran gratis atas permintaan peserta, agar kuota dapat dipakai peserta lain.

- **PRD:** REG-003 (bagian P0), BR-03
- **Estimasi:** 3 SP
- **Dependensi:** US-033
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 6
- **Acceptance criteria:**
  - **Dengan kondisi** peserta memiliki tiket gratis, **ketika** owner atau admin membatalkannya, **maka** tiket menjadi tidak valid, kuota dibebaskan satu kali, dan pembatalan dicatat di audit log.
  - **Dengan kondisi** pembatalan diulang, **ketika** request diproses, **maka** kuota tidak dibebaskan lagi.
  - **Dengan kondisi** pendaftaran sudah dibatalkan, **ketika** pengingat event dijalankan, **maka** peserta tersebut tidak menerima pengingat.
  - **Dengan kondisi** pengguna berperan finance atau check-in staff, **ketika** mencoba membatalkan pendaftaran, **maka** server menolaknya.

### Epic 6 — Pembayaran sandbox

#### US-021 — Evaluasi dan pemilihan PSP sandbox

Sebagai developer proyek, saya ingin menguji Midtrans dan Xendit sandbox sebelum memilih satu, agar PSP yang dipilih mendukung alur yang dibutuhkan.

- **PRD:** INT-001, PAY-001, PAY-003
- **Estimasi:** 3 SP
- **Dependensi:** US-001
- **Area:** Backend, QA
- **Sprint:** 6
- **Acceptance criteria:**
  - **Dengan kondisi** tersedia akun sandbox, **ketika** developer mencoba QRIS, e-wallet, signature webhook, expiry, pembatalan payment, dan refund, **maka** hasilnya dicatat sebagai perbandingan.
  - **Dengan kondisi** perbandingan selesai, **ketika** owner memilih satu PSP, **maka** pilihan dan perbedaannya dicatat sebagai ADR lanjutan, termasuk penanganan jika PSP tidak mengembalikan waktu kedaluwarsa.

#### US-022 — Interface pembayaran dan adapter uji

Sebagai developer proyek, saya ingin menghubungkan pembayaran melalui satu interface adapter, agar logika bisnis tidak bergantung pada satu PSP.

- **PRD:** INT-001
- **Estimasi:** 3 SP
- **Dependensi:** US-021, US-002
- **Area:** Backend, QA, Security
- **Sprint:** 7
- **Acceptance criteria:**
  - **Dengan kondisi** interface `PaymentProvider` tersedia, **ketika** adapter diimplementasikan, **maka** interface mencakup pembuatan QRIS/e-wallet, pembatalan jika didukung, pemeriksaan status, verifikasi webhook, dan refund penuh.
  - **Dengan kondisi** test dijalankan, **ketika** `FakePaymentProvider` dipakai, **maka** test dapat menghasilkan webhook bertanda tangan, duplikat, out-of-order, dan pembayaran setelah expiry.
  - **Dengan kondisi** `PAYMENT_PROVIDER` diubah melalui environment, **ketika** aplikasi dimulai, **maka** provider aktif berganti tanpa mengubah logika bisnis.

#### US-023 — Adapter PSP sandbox terpilih

Sebagai organizer, saya ingin platform terhubung ke PSP sandbox yang dipilih, agar pembayaran dan refund dapat diuji tanpa uang sungguhan.

- **PRD:** INT-001, PAY-001, NFR-04
- **Estimasi:** 5 SP
- **Dependensi:** US-022
- **Area:** Backend, QA, Security
- **Sprint:** 7
- **Acceptance criteria:**
  - **Dengan kondisi** adapter PSP terpilih aktif, **ketika** membuat pembayaran QRIS atau e-wallet sandbox, **maka** respons provider dipetakan ke status internal dan contract test lulus.
  - **Dengan kondisi** webhook PSP diterima, **ketika** adapter memeriksa signature, **maka** hanya webhook dengan signature valid yang diterima.
  - **Dengan kondisi** demo publik dikonfigurasi production, **ketika** aplikasi memeriksa konfigurasi, **maka** konfigurasi tersebut tidak diizinkan sejauh provider membedakan keduanya.
  - **Dengan kondisi** developer self-host membaca dokumentasi, **ketika** ia menghubungkan kredensial sendiri atau menambah adapter, **maka** dokumentasi menjelaskan langkahnya serta perbedaan sandbox dan production.

#### US-024 — Perhitungan biaya platform

Sebagai organizer, saya ingin melihat perhitungan biaya platform sebelum menerbitkan event berbayar, agar mengetahui estimasi dana yang diterima.

- **PRD:** PAY-001, EVT-001, EVT-002, BR-02
- **Estimasi:** 3 SP
- **Dependensi:** US-016
- **Area:** Frontend, Backend, QA
- **Sprint:** 7
- **Acceptance criteria:**
  - **Dengan kondisi** tiket berharga Rp12.345, **ketika** biaya dihitung, **maka** biaya platform 5% menjadi Rp618 dan estimasi organizer Rp11.727 sebelum biaya PSP.
  - **Dengan kondisi** 5% harga sudah berupa rupiah bulat, **ketika** biaya dihitung, **maka** nilainya tidak ditambah; event gratis memiliki biaya Rp0.
  - **Dengan kondisi** admin melihat pratinjau event, **ketika** halaman ditampilkan, **maka** harga, biaya platform, dan estimasi dana bersih tampil dalam format rupiah.
  - **Dengan kondisi** order dibuat, **ketika** aturan biaya kemudian berubah, **maka** snapshot biaya pada order lama tetap sama.

#### US-025 — Mengaktifkan pembayaran sandbox platform

Sebagai owner komunitas, saya ingin mengaktifkan akun sandbox platform, agar komunitas dapat menerbitkan tiket berbayar.

- **PRD:** COMM-003
- **Estimasi:** 3 SP
- **Dependensi:** US-022, US-011, US-015
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 7
- **Acceptance criteria:**
  - **Dengan kondisi** owner memilih sandbox platform, **ketika** verifikasi ulang selesai, **maka** pengaturan disimpan dan statusnya terlihat sebagai belum diatur, belum diverifikasi, aktif, atau perlu tindakan.
  - **Dengan kondisi** pengaturan pembayaran belum aktif, **ketika** organizer menerbitkan event gratis, **maka** event tetap dapat diterbitkan, sedangkan tiket berbayar tidak dapat dijual.
  - **Dengan kondisi** ada prasyarat yang belum terpenuhi, **ketika** owner membuka pengaturan, **maka** sistem menampilkannya tanpa meminta identitas, KYC, atau rekening bank.
  - **Dengan kondisi** pengaturan pembayaran berubah, **ketika** disimpan, **maka** perubahan dicatat di audit log.

#### US-026 — Checkout QRIS dan e-wallet dengan reservasi kuota

Sebagai peserta, saya ingin membayar tiket melalui QRIS atau e-wallet sandbox, agar kuota saya ditahan selama menyelesaikan pembayaran.

- **PRD:** PAY-001, EVT-002, REG-001, BR-01
- **Estimasi:** 5 SP
- **Dependensi:** US-024, US-025, US-033, US-019
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 8
- **Acceptance criteria:**
  - **Dengan kondisi** event berbayar dan kuota tersedia, **ketika** peserta membuka checkout, **maka** total sama dengan harga tiket dan halaman menandai mode sandbox serta menampilkan kebijakan refund.
  - **Dengan kondisi** peserta mulai membayar, **ketika** payment dibuat, **maka** satu kuota direservasi sebelumnya; setelah PSP merespons, batas reservasi mengikuti waktu kedaluwarsa dari PSP.
  - **Dengan kondisi** peserta memilih QRIS, **ketika** checkout tampil, **maka** terlihat QR, nominal, batas waktu, dan status; untuk e-wallet, peserta diarahkan ke redirect atau deep link resmi dengan fallback web bila tersedia.
  - **Dengan kondisi** PSP gagal membuat payment, **ketika** kesalahan diterima, **maka** reservasi dilepas satu kali dan peserta dapat mencoba lagi.
  - **Dengan kondisi** tersisa satu kuota, **ketika** beberapa peserta mulai membayar bersamaan, **maka** hanya satu yang mendapat reservasi.

#### US-027 — Webhook terverifikasi dan penerbitan tiket berbayar

Sebagai peserta, saya ingin tiket diterbitkan setelah pembayaran diverifikasi server, agar saya menerima tiket yang sah.

- **PRD:** PAY-002, TKT-001, PAY-004
- **Estimasi:** 5 SP
- **Dependensi:** US-026
- **Area:** Backend, QA, Security
- **Sprint:** 8
- **Acceptance criteria:**
  - **Dengan kondisi** webhook valid untuk reservasi aktif, **ketika** ID order, nominal, dan mata uang cocok, **maka** reservasi menjadi tepat satu tiket dalam transaksi yang sama dan email konfirmasi diantrikan.
  - **Dengan kondisi** signature tidak valid, **ketika** webhook diterima, **maka** server menolaknya dan mencatat kejadian tanpa data rahasia.
  - **Dengan kondisi** ID order, nominal, atau mata uang tidak cocok, **ketika** webhook diproses, **maka** tiket tidak diterbitkan dan kasus dicatat untuk rekonsiliasi.
  - **Dengan kondisi** webhook yang sama diterima berulang atau bersamaan, **ketika** diproses, **maka** tiket, kuota, dan laporan hanya berubah satu kali.
  - **Dengan kondisi** payment sudah final, **ketika** webhook `pending` datang terlambat, **maka** status final tidak berubah.
  - **Dengan kondisi** pemrosesan webhook gagal setelah tersimpan di inbox, **ketika** job mencoba ulang, **maka** webhook diproses kembali tanpa efek ganda.

#### US-028 — Menghubungkan kredensial sandbox organizer

Sebagai owner komunitas, saya ingin menghubungkan kredensial sandbox PSP milik sendiri, agar dapat memakai akun pembayaran komunitas.

- **PRD:** COMM-003
- **Estimasi:** 5 SP
- **Dependensi:** US-025, US-023
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 9
- **Acceptance criteria:**
  - **Dengan kondisi** owner menyimpan kredensial sandbox sendiri, **ketika** kredensial disimpan, **maka** kredensial dienkripsi dan hanya sebagian akhirnya yang ditampilkan.
  - **Dengan kondisi** kredensial baru disimpan, **ketika** sistem memverifikasinya, **maka** sistem memeriksa kredensial atau menjelaskan langkah pengujian webhook sebelum menandai aktif.
  - **Dengan kondisi** kredensial terdeteksi sebagai production di demo publik, **ketika** disimpan, **maka** sistem menolaknya.
  - **Dengan kondisi** owner mengganti kredensial setelah verifikasi ulang, **ketika** webhook order lama diterima, **maka** verifikasi memakai versi kredensial saat order dibuat; jika kredensial sudah dihapus, kasus masuk rekonsiliasi.

#### US-029 — Status pembayaran, kedaluwarsa, dan pembayaran ulang

Sebagai peserta, saya ingin melihat status pendaftaran dan mencoba membayar lagi, agar tahu apakah pembayaran saya berhasil.

- **PRD:** REG-002, PAY-001, PAY-002, EVT-002, BR-01
- **Estimasi:** 5 SP
- **Dependensi:** US-027
- **Area:** Frontend, Backend, QA
- **Sprint:** 9
- **Acceptance criteria:**
  - **Dengan kondisi** peserta kembali dari e-wallet, **ketika** halaman status dibuka, **maka** halaman status tampil dan tiket hanya dianggap sah setelah server memverifikasi pembayaran.
  - **Dengan kondisi** pembayaran menunggu, **ketika** peserta membuka halaman status, **maka** sisa waktu tampil dan peserta dapat membatalkan pembayaran sehingga kuota dilepas.
  - **Dengan kondisi** batas waktu PSP lewat tanpa webhook kedaluwarsa, **ketika** proses terjadwal berjalan atau ada pendaftaran baru, **maka** reservasi dilepas satu kali.
  - **Dengan kondisi** pelepasan reservasi terjadi dua kali atau tiket sudah terbit, **ketika** pelepasan diproses, **maka** kuota order lain dan tiket yang sudah terbit tidak terpengaruh.
  - **Dengan kondisi** PSP melaporkan kegagalan sementara yang masih memungkinkan pembayaran pada payment yang sama, **ketika** status diterima, **maka** reservasi tetap ditahan sampai batas waktu.
  - **Dengan kondisi** order masih eligible, **ketika** peserta membuat percobaan baru, **maka** reservasi baru diambil secara atomic atau ditolak dengan penjelasan jika kuota habis; satu order hanya memiliki satu payment aktif.

#### US-030 — Pembayaran terlambat dan pembayaran ganda

Sebagai organizer, saya ingin pembayaran terlambat atau ganda ditangani otomatis, agar jumlah tiket tidak melebihi kuota dan peserta tidak dirugikan.

- **PRD:** PAY-002, PAY-004, BR-01
- **Estimasi:** 5 SP
- **Dependensi:** US-029, US-036
- **Area:** Backend, QA, Security
- **Sprint:** 10
- **Acceptance criteria:**
  - **Dengan kondisi** pembayaran sah masuk setelah reservasi dilepas, dan event aktif, kuota ada, serta email belum memiliki pendaftaran aktif lain, **ketika** diproses, **maka** sistem mengambil satu kuota dan menerbitkan satu tiket.
  - **Dengan kondisi** pembayaran terlambat tidak memenuhi syarat tersebut, **ketika** diproses, **maka** order masuk rekonsiliasi, sistem merefund 100% secara otomatis, dan tiket tidak berlaku.
  - **Dengan kondisi** pembayaran kedua yang sah diterima untuk order yang sudah dibayar, **ketika** diproses, **maka** pembayaran kedua direfund otomatis tanpa tiket tambahan.
  - **Dengan kondisi** pemrosesan pembayaran tersebut diulang, **ketika** refund otomatis dipanggil lagi, **maka** hanya ada satu refund; jika refund gagal, kasus tetap di rekonsiliasi dan dapat dicoba ulang oleh owner atau finance.

#### US-031 — Laporan transaksi dan ekspor CSV keuangan

Sebagai finance, saya ingin melihat dan mengekspor laporan transaksi, agar dapat memeriksa penjualan, refund, dan biaya.

- **PRD:** PAY-004, BR-02, BR-03
- **Estimasi:** 3 SP
- **Dependensi:** US-036, US-030, US-047
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 10
- **Acceptance criteria:**
  - **Dengan kondisi** ada transaksi, **ketika** finance membuka laporan, **maka** penjualan kotor, refund, biaya PSP, biaya platform, dan estimasi dana bersih ditampilkan terpisah dan dapat ditelusuri ke order serta payment.
  - **Dengan kondisi** laporan dibuka, **ketika** ditampilkan, **maka** laporan ditandai sandbox dan menjelaskan biaya platform hanya dihitung.
  - **Dengan kondisi** sandbox tidak memberikan biaya PSP, **ketika** laporan dihitung, **maka** biaya PSP tampil Rp0 dengan keterangan bahwa biaya tidak tersedia dari sandbox.
  - **Dengan kondisi** pembayaran terlambat direfund otomatis, **ketika** laporan dihitung, **maka** pembayaran masuk dan refund dicatat terpisah, bukan sebagai tiket valid atau pendaftar.
  - **Dengan kondisi** pengguna berhak mengekspor CSV, **ketika** file diunduh, **maka** file mengikuti aturan keamanan ekspor pada DASH-003; pengguna tanpa hak ditolak.

#### US-032 — Antrean rekonsiliasi dan runbook transaksi

Sebagai finance, saya ingin melihat transaksi yang perlu ditinjau, agar perbedaan antara sistem dan PSP dapat ditindaklanjuti.

- **PRD:** PAY-004, PAY-002, NFR-05
- **Estimasi:** 5 SP
- **Dependensi:** US-031, US-008
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 11
- **Acceptance criteria:**
  - **Dengan kondisi** ada pembayaran terlambat, refund otomatis, refund gagal, atau ketidakcocokan data, **ketika** finance membuka rekonsiliasi, **maka** setiap kasus menampilkan status, alasan, dan tindakan berikutnya.
  - **Dengan kondisi** payment lama masih pending, **ketika** proses pemeriksaan server-to-server berjalan, **maka** status diperbarui sesuai hasil PSP.
  - **Dengan kondisi** data sistem berbeda dari status PSP, **ketika** laporan dihitung, **maka** perbedaan tersebut tidak dicatat sebagai penjualan atau pendapatan platform.
  - **Dengan kondisi** M2 selesai, **ketika** pemilik proyek membuka runbook transaksi, **maka** tersedia langkah untuk pembayaran tanpa tiket, refund gagal, webhook terlambat, dan outage PSP.

### Epic 7 — Tiket

#### US-033 — Penerbitan tiket dan halaman tiket aman

Sebagai peserta, saya ingin menerima tiket dengan QR dan halaman tiket yang aman, agar dapat menunjukkan tiket saat datang ke event.

- **PRD:** TKT-001, EVT-001, REG-002
- **Estimasi:** 5 SP
- **Dependensi:** US-018
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 4
- **Acceptance criteria:**
  - **Dengan kondisi** registrasi gratis berhasil, **ketika** transaksi selesai, **maka** tepat satu tiket diterbitkan dan peserta dapat membuka halaman tiket dari tautan setelah transaksi.
  - **Dengan kondisi** tiket diterbitkan, **ketika** QR dan tautan tiket diperiksa, **maka** keduanya memakai token acak berbeda minimal 128 bit dan QR tidak memuat data pribadi atau ID berurutan.
  - **Dengan kondisi** seseorang memakai kode QR untuk membuka halaman tiket, **ketika** server memeriksanya, **maka** akses halaman tiket tidak diberikan.
  - **Dengan kondisi** tautan dibuka lebih dari 7 hari setelah event selesai, **ketika** halaman dimuat, **maka** hanya pesan kedaluwarsa yang tampil; jika jadwal berubah, masa berlaku mengikuti waktu selesai baru.
  - **Dengan kondisi** event online, **ketika** halaman tiket dibuka, **maka** tautan pertemuan hanya tampil jika tiket valid.
  - **Dengan kondisi** penerbitan dicoba ulang, **ketika** request diproses, **maka** tidak ada tiket tambahan untuk registrasi yang sama.

#### US-034 — Email konfirmasi tiket

Sebagai peserta, saya ingin menerima email konfirmasi berisi tautan tiket, agar dapat membuka tiket kembali sebelum event.

- **PRD:** TKT-001, WA-002
- **Estimasi:** 3 SP
- **Dependensi:** US-033, US-004
- **Area:** Backend, QA
- **Sprint:** 4
- **Acceptance criteria:**
  - **Dengan kondisi** tiket diterbitkan, **ketika** outbox diproses, **maka** peserta menerima email konfirmasi berisi tautan tiket, terlepas dari opt-in WhatsApp.
  - **Dengan kondisi** pengiriman email gagal, **ketika** peserta membuka tautan setelah transaksi, **maka** tiket tetap dapat dibuka dan tiket tetap valid.
  - **Dengan kondisi** job pengiriman dijalankan ulang, **ketika** diproses, **maka** tidak ada pesan konfirmasi logis tambahan.

#### US-035 — Kirim ulang tiket ke email terdaftar

Sebagai peserta, saya ingin meminta kirim ulang tiket, agar dapat mengakses tiket jika email sebelumnya hilang.

- **PRD:** TKT-001, NFR-04
- **Estimasi:** 3 SP
- **Dependensi:** US-034, US-019
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 5
- **Acceptance criteria:**
  - **Dengan kondisi** peserta membuka halaman event, **ketika** ia meminta kirim ulang tiket, **maka** email hanya dikirim jika email terdaftar pada event tersebut dan halaman selalu menampilkan "Jika email ini terdaftar, tiket sudah kami kirim".
  - **Dengan kondisi** email tidak terdaftar, **ketika** form dikirim, **maka** pemrosesan asynchronous mengurangi perbedaan waktu respons.
  - **Dengan kondisi** batas kirim ulang per email atau per IP tercapai, **ketika** permintaan berikutnya datang, **maka** permintaan dibatasi.
  - **Dengan kondisi** tiket dikirim ulang, **ketika** tautan baru diterima, **maka** masa berlaku tautan tidak bertambah.

### Epic 8 — Refund

#### US-036 — Refund penuh oleh owner atau finance

Sebagai finance, saya ingin memproses refund penuh atas permintaan peserta, agar peserta menerima kembali seluruh pembayaran.

- **PRD:** PAY-003, PAY-004, BR-03
- **Estimasi:** 5 SP
- **Dependensi:** US-027, US-011
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 9
- **Acceptance criteria:**
  - **Dengan kondisi** owner atau finance memilih order, **ketika** dialog refund dibuka, **maka** sistem menampilkan order, peserta, nominal, dan konsekuensi refund serta meminta alasan dan konfirmasi eksplisit.
  - **Dengan kondisi** verifikasi ulang belum selesai, **ketika** refund dikirim, **maka** server tidak mengirim refund ke PSP.
  - **Dengan kondisi** refund diminta kurang dari 24 jam sebelum event atas permintaan peserta, atau melewati 7 hari setelah event selesai atau batas PSP yang lebih awal, **ketika** diproses, **maka** sistem menolak dan menjelaskan batas yang berlaku.
  - **Dengan kondisi** refund diajukan, **ketika** transaksi tersimpan, **maka** tiket langsung tidak dapat dipakai check-in; kuota baru dilepas setelah refund berhasil.
  - **Dengan kondisi** dua permintaan refund terjadi bersamaan atau nominal melebihi yang dapat direfund, **ketika** diproses, **maka** tidak terjadi refund ganda atau kelebihan refund.
  - **Dengan kondisi** refund berhasil, **ketika** laporan dihitung, **maka** peserta menerima 100%, biaya platform dibatalkan, dan biaya PSP tetap ditanggung organizer; UI tidak menyediakan partial refund.

#### US-037 — Menangani refund gagal dan percobaan ulang

Sebagai owner atau finance, saya ingin melihat dan mencoba ulang refund yang gagal, agar tidak ada refund yang terlupakan.

- **PRD:** PAY-003, PAY-002
- **Estimasi:** 3 SP
- **Dependensi:** US-036
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 10
- **Acceptance criteria:**
  - **Dengan kondisi** PSP melaporkan status refund, **ketika** sistem menerimanya, **maka** status `pending`, `succeeded`, atau `failed` tersimpan dan dapat diaudit.
  - **Dengan kondisi** refund gagal, **ketika** owner atau finance membuka transaksi, **maka** tiket tampil sebagai perlu tindakan dan kuota tetap terpakai.
  - **Dengan kondisi** refund gagal masih dalam batas waktu, **ketika** owner atau finance mencoba ulang, **maka** hanya satu refund yang berhasil; server memeriksa status PSP sebelum mengulang panggilan yang mungkin sudah berhasil.
  - **Dengan kondisi** refund gagal dan event masih aktif, **ketika** owner atau finance memutuskan mempertahankan tiket, **maka** perubahan validitas tiket dicatat di audit log.

### Epic 9 — Notifikasi WhatsApp & email

#### US-038 — Mencatat persetujuan dan berhenti berlangganan WhatsApp

Sebagai peserta, saya ingin mengendalikan persetujuan WhatsApp, agar hanya menerima pesan yang saya setujui.

- **PRD:** WA-001, REG-001
- **Estimasi:** 3 SP
- **Dependensi:** US-018
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 11
- **Acceptance criteria:**
  - **Dengan kondisi** peserta memilih opt-in atau opt-out, **ketika** pilihan disimpan, **maka** sistem mencatat pilihan, sumber, waktu, dan tujuan penggunaan nomor.
  - **Dengan kondisi** peserta tidak memberikan opt-in, **ketika** mendaftar, **maka** pendaftaran tetap berhasil dan tiket diterima melalui email.
  - **Dengan kondisi** peserta melakukan opt-out, **ketika** pesan non-transaksional berikutnya akan dikirim, **maka** pesan tersebut dihentikan. Nomor tidak digunakan untuk promosi.

#### US-039 — Konfirmasi WhatsApp melalui provider simulasi

Sebagai admin event, saya ingin peserta yang opt-in menerima konfirmasi WhatsApp, agar mereka mendapat informasi event di kanal tersebut.

- **PRD:** WA-002, INT-001, DEMO-001
- **Estimasi:** 5 SP
- **Dependensi:** US-034, US-038
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 11
- **Acceptance criteria:**
  - **Dengan kondisi** tiket diterbitkan untuk peserta yang opt-in, **ketika** notifikasi diproses, **maka** template konfirmasi memuat nama event, jadwal, dan tautan aman ke tiket.
  - **Dengan kondisi** konfigurasi default, **ketika** WhatsApp dikirim, **maka** provider simulasi mencatat pesan berstatus simulasi tanpa mengirimkannya; komunitas demo selalu memakai simulasi secara default.
  - **Dengan kondisi** worker mencoba ulang job, **ketika** pesan diproses, **maka** tidak ada pesan logis duplikat.
  - **Dengan kondisi** WhatsApp gagal, **ketika** kegagalan tercatat, **maka** status tiket dan pembayaran tidak berubah dan email konfirmasi tetap dikirim.

#### US-040 — Melihat jumlah pesan gagal per event

Sebagai admin event, saya ingin melihat jumlah pesan yang gagal, agar mengetahui event yang komunikasinya bermasalah.

- **PRD:** WA-005
- **Estimasi:** 2 SP
- **Dependensi:** US-039
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 11
- **Acceptance criteria:**
  - **Dengan kondisi** ada pesan gagal, **ketika** admin membuka event, **maka** jumlah pesan gagal ditampilkan dan dibedakan antara WhatsApp dan email.
  - **Dengan kondisi** pesan dikirim melalui simulasi, **ketika** jumlah ditampilkan, **maka** pesan ditandai sebagai simulasi dan tidak dilaporkan sebagai diterima peserta.
  - **Dengan kondisi** role tidak berhak, **ketika** meminta data pengiriman, **maka** server tidak memberikan isi pesan atau data pribadi.

#### US-041 — Adapter Meta WhatsApp Cloud API nomor tes

Sebagai developer proyek, saya ingin mengirim WhatsApp melalui nomor tes Meta, agar dapat menunjukkan pengiriman langsung ke nomor terdaftar.

- **PRD:** INT-001, WA-002, DEMO-001
- **Estimasi:** 5 SP
- **Dependensi:** US-039
- **Area:** Backend, QA, Security
- **Sprint:** 12
- **Acceptance criteria:**
  - **Dengan kondisi** `WHATSAPP_PROVIDER` diatur ke Meta, **ketika** pesan dikirim ke nomor tes yang terdaftar, **maka** pesan template terkirim melalui Meta WhatsApp Cloud API.
  - **Dengan kondisi** penerima tidak terdaftar pada nomor tes atau template ditolak, **ketika** pengiriman gagal, **maka** kegagalan dicatat tanpa mengubah tiket.
  - **Dengan kondisi** webhook status dari Meta diterima, **ketika** signature diperiksa, **maka** webhook tidak valid ditolak.
  - **Dengan kondisi** komunitas demo atau konfigurasi memaksa simulasi, **ketika** notifikasi dibuat, **maka** tidak ada WhatsApp sungguhan yang terkirim dari komunitas demo.

#### US-042 — Pengingat event terjadwal

Sebagai admin event, saya ingin menjadwalkan satu pengingat per event, agar peserta mengingat waktu dan lokasi event.

- **PRD:** WA-003, EVT-001
- **Estimasi:** 5 SP
- **Dependensi:** US-039, US-008
- **Area:** Frontend, Backend, QA
- **Sprint:** 12
- **Acceptance criteria:**
  - **Dengan kondisi** admin mengatur pengingat, **ketika** melihat pratinjau, **maka** perkiraan jumlah penerima serta waktu dan zona waktu ditampilkan.
  - **Dengan kondisi** admin mengubah jadwal pengingat, **ketika** job lama berjalan, **maka** job lama tidak mengirim pengingat.
  - **Dengan kondisi** event dibatalkan atau waktu pengingat tidak lagi relevan, **ketika** job dijalankan, **maka** pengingat tidak dikirim.
  - **Dengan kondisi** event online, **ketika** pengingat dikirim, **maka** hanya pemegang tiket valid yang menerima tautan pertemuan terbaru; peserta tanpa opt-in atau yang WhatsApp-nya gagal menerima email.
  - **Dengan kondisi** admin menekan tombol uji pada demo, **ketika** pengingat sudah pernah dibuat, **maka** tidak terjadi pengiriman duplikat.

#### US-043 — Notifikasi perubahan dan pembatalan event

Sebagai admin event, saya ingin mengirim informasi perubahan atau pembatalan, agar peserta mengetahui keadaan terbaru event.

- **PRD:** WA-004, EVT-001, EVT-003
- **Estimasi:** 5 SP
- **Dependensi:** US-039, US-017
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 12
- **Acceptance criteria:**
  - **Dengan kondisi** admin memilih template perubahan atau pembatalan, **ketika** melihat pratinjau, **maka** nilai variabel dan jumlah penerima ditampilkan sebelum pengiriman.
  - **Dengan kondisi** admin mengirim notifikasi, **ketika** proses berjalan, **maka** pengiriman massal asynchronous dan sistem menampilkan ringkasan sukses serta gagal.
  - **Dengan kondisi** peserta tidak memakai WhatsApp, **ketika** notifikasi dikirim, **maka** ia menerima informasi melalui email.
  - **Dengan kondisi** tautan pertemuan berubah, **ketika** pesan dikirim, **maka** tautan baru hanya dikirim ke pemegang tiket valid melalui kanal pribadi.
  - **Dengan kondisi** refund masih diproses, **ketika** pesan pembatalan dikirim, **maka** pesan tidak menyatakan refund selesai.
  - **Dengan kondisi** job pengiriman diulang, **ketika** diproses, **maka** penerima tidak mendapat pesan logis duplikat.

### Epic 10 — Check-in

#### US-044 — Check-in dengan scan QR melalui PWA

Sebagai check-in staff, saya ingin memindai QR tiket dari browser HP, agar peserta dapat masuk tanpa staf memasang aplikasi.

- **PRD:** CHK-001, NFR-03
- **Estimasi:** 5 SP
- **Dependensi:** US-033, US-014
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 13
- **Acceptance criteria:**
  - **Dengan kondisi** staff membuka PWA, **ketika** memilih event yang ditugaskan dan mengaktifkan kamera, **maka** staff dapat memindai tiket; event lain tidak dapat diakses.
  - **Dengan kondisi** tiket dipindai, **ketika** server memvalidasinya, **maka** hasil tampil sebagai `valid`, `already_checked_in`, `invalid`, `cancelled`, atau `wrong_event` dengan teks jelas, tidak hanya warna.
  - **Dengan kondisi** tiket valid pertama kali dipindai, **ketika** server menyimpan check-in, **maka** satu catatan check-in dibuat; pemindaian ulang menampilkan waktu check-in pertama tanpa menambah hitungan.
  - **Dengan kondisi** dua perangkat memindai tiket yang sama bersamaan, **ketika** request diproses, **maka** hanya satu check-in berhasil.
  - **Dengan kondisi** staff melihat hasil, **ketika** server mengirim respons, **maka** hanya status, nama peserta, tipe tiket, dan waktu check-in bila relevan yang dikirim.
  - **Dengan kondisi** perangkat offline atau server belum mengonfirmasi, **ketika** staff memindai, **maka** UI tidak menampilkan sukses.

#### US-045 — Check-in manual dengan kode tiket

Sebagai check-in staff, saya ingin memasukkan kode tiket secara manual, agar tetap dapat memvalidasi peserta jika kamera atau QR bermasalah.

- **PRD:** CHK-002
- **Estimasi:** 2 SP
- **Dependensi:** US-044
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 13
- **Acceptance criteria:**
  - **Dengan kondisi** staff memasukkan kode tiket, **ketika** form dikirim, **maka** validasi dan data yang ditampilkan sama dengan scan QR.
  - **Dengan kondisi** check-in manual dilakukan, **ketika** hasil dicatat, **maka** audit log memuat identitas staff.
  - **Dengan kondisi** staff memakai halaman check-in, **ketika** mencari tiket, **maka** tidak tersedia pencarian umum data peserta di luar event yang ditugaskan.

#### US-046 — Ringkasan kehadiran event

Sebagai admin event, saya ingin melihat jumlah tiket valid, hadir, dan belum hadir, agar mengetahui kehadiran peserta.

- **PRD:** CHK-003
- **Estimasi:** 2 SP
- **Dependensi:** US-044
- **Area:** Frontend, Backend, QA
- **Sprint:** 13
- **Acceptance criteria:**
  - **Dengan kondisi** ada check-in, **ketika** admin atau staff berwenang membuka ringkasan, **maka** hitungan sesuai catatan check-in server.
  - **Dengan kondisi** ada tiket batal atau direfund, **ketika** ringkasan dihitung, **maka** tiket tersebut tidak dihitung sebagai tiket valid.
  - **Dengan kondisi** check-in staff membuka ringkasan, **ketika** mencoba mengekspor daftar, **maka** ekspor ditolak.

### Epic 11 — Dashboard & ekspor

#### US-047 — Ekspor CSV daftar peserta

Sebagai admin event, saya ingin mengekspor daftar peserta ke CSV, agar tersedia cadangan jika internet di venue terputus.

- **PRD:** DASH-003, CHK-003, NFR-04
- **Estimasi:** 3 SP
- **Dependensi:** US-033, US-012
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 8
- **Acceptance criteria:**
  - **Dengan kondisi** owner atau admin memilih ekspor, **ketika** file dibuat, **maka** CSV mengikuti filter dan memuat nama peserta, tipe tiket, kode tiket, status check-in, dan status validitas tiket, tanpa tautan aman halaman tiket.
  - **Dengan kondisi** pengguna akan mengunduh file, **ketika** ekspor dimulai, **maka** sistem mengingatkan bahwa file berisi data pribadi dan harus dihapus setelah tidak diperlukan.
  - **Dengan kondisi** nilai diawali karakter yang menyerupai formula, **ketika** CSV dibuat, **maka** nilai tersebut dinetralkan; kolom memiliki nama dan zona waktu yang jelas.
  - **Dengan kondisi** pengguna berperan finance atau check-in staff, **ketika** meminta ekspor daftar peserta, **maka** server menolaknya.

#### US-048 — Dashboard peserta, kehadiran, dan peserta kembali

Sebagai owner komunitas, saya ingin melihat ringkasan peserta lintas event berdasarkan periode, agar memahami perkembangan komunitas.

- **PRD:** DASH-001, BR-04
- **Estimasi:** 5 SP
- **Dependensi:** US-046, US-030
- **Area:** Frontend, Backend, QA
- **Sprint:** 13
- **Acceptance criteria:**
  - **Dengan kondisi** owner, admin, atau finance memilih periode, **ketika** dashboard dibuka, **maka** jumlah event published, pendaftar, peserta unik, check-in, attendance rate, serta jumlah dan persentase returning attendees dihitung langsung dari data sumber berdasarkan tanggal mulai event.
  - **Dengan kondisi** satu email mendaftar pada beberapa event dalam komunitas yang sama, **ketika** metrik dihitung, **maka** peserta dihitung satu kali sebagai peserta unik dan paling banyak satu kali sebagai returning attendee; event lebih awal boleh berada di luar periode filter.
  - **Dengan kondisi** registrasi sebelumnya dibatalkan atau direfund, **ketika** dashboard dibuka kembali, **maka** metrik dihitung ulang.
  - **Dengan kondisi** dashboard ditampilkan, **ketika** pengguna membaca metrik, **maka** setiap metrik memiliki definisi, waktu pembaruan terakhir terlihat, dan data kosong tampil sebagai nol atau pesan belum ada data.

#### US-049 — Dashboard penjualan dan biaya komunitas

Sebagai finance, saya ingin melihat penjualan dan biaya komunitas pada dashboard, agar dapat mencocokkannya dengan laporan transaksi.

- **PRD:** DASH-001, BR-04, PAY-004
- **Estimasi:** 3 SP
- **Dependensi:** US-048, US-031
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 14
- **Acceptance criteria:**
  - **Dengan kondisi** ada tiket berbayar dan refund, **ketika** dashboard dibuka, **maka** tiket berbayar terjual, penjualan kotor, refund, penjualan bersih, biaya platform, dan estimasi dana bersih sesuai definisi PRD dan laporan transaksi.
  - **Dengan kondisi** ada pembayaran terlambat yang direfund otomatis, **ketika** dashboard dihitung, **maka** pembayaran tersebut tidak masuk penjualan kotor.
  - **Dengan kondisi** check-in staff meminta dashboard, **ketika** request diterima, **maka** server menolaknya.

### Epic 12 — Demo mode & dokumentasi

#### US-050 — Data contoh deterministik

Sebagai pengunjung portofolio, saya ingin menemukan data contoh yang lengkap, agar dapat melihat seluruh fitur aplikasi.

- **PRD:** DEMO-001
- **Estimasi:** 5 SP
- **Dependensi:** US-049, US-032, US-017, US-042, US-043
- **Area:** Backend, QA
- **Sprint:** 14
- **Acceptance criteria:**
  - **Dengan kondisi** database sudah dimigrasikan, **ketika** `npm run db:seed` dijalankan, **maka** dibuat data fiktif berisi komunitas, event mendatang dan lampau, event gratis dan berbayar, tiket, transaksi, refund, check-in, serta peserta kembali.
  - **Dengan kondisi** seed dijalankan ulang, **ketika** selesai, **maka** data contoh tidak menjadi duplikat.
  - **Dengan kondisi** data contoh tersedia, **ketika** dashboard dibuka, **maka** nilainya sama dengan perhitungan dari data transaksi sumber.

#### US-051 — Login demo satu klik dan isolasinya

Sebagai pengunjung portofolio, saya ingin masuk sebagai demo organizer dalam satu klik, agar dapat mencoba dashboard tanpa mendaftar.

- **PRD:** DEMO-001, AUTH-001
- **Estimasi:** 5 SP
- **Dependensi:** US-050, US-028
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 14
- **Acceptance criteria:**
  - **Dengan kondisi** pengunjung membuka halaman demo, **ketika** menekan **Masuk sebagai demo organizer**, **maka** dashboard komunitas demo langsung terbuka tanpa meminta email.
  - **Dengan kondisi** sesi demo aktif, **ketika** mencoba mengakses komunitas lain, mengubah kredensial pembayaran platform, atau mengubah konfigurasi global, **maka** server menolaknya.
  - **Dengan kondisi** akun demo melakukan aksi sensitif, **ketika** verifikasi ulang diperlukan, **maka** verifikasi simulasi yang ditandai jelas digunakan dan tetap terbatas pada komunitas demo.
  - **Dengan kondisi** komunitas demo mengirim notifikasi, **ketika** pesan diproses, **maka** email dan WhatsApp masuk ke provider simulasi secara default.
  - **Dengan kondisi** login demo melewati batas percobaan, **ketika** request berikutnya datang, **maka** rate limiting menolaknya.

#### US-052 — Reset data demo dan panduan pengunjung

Sebagai pemilik proyek, saya ingin mereset data demo dan menyediakan panduan, agar demo publik tetap dapat dicoba setelah dipakai banyak pengunjung.

- **PRD:** DEMO-001
- **Estimasi:** 3 SP
- **Dependensi:** US-051
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 14
- **Acceptance criteria:**
  - **Dengan kondisi** pemilik proyek menjalankan reset, **ketika** selesai, **maka** hanya data komunitas demo yang dihapus dan dibuat ulang; data komunitas lain tidak berubah.
  - **Dengan kondisi** pengguna bukan pemilik proyek, termasuk akun demo, **ketika** mencoba mereset demo, **maka** request ditolak.
  - **Dengan kondisi** pengunjung membuka halaman demo, **ketika** membaca panduan, **maka** tersedia cara mencoba alur peserta, melihat tiket, dan mensimulasikan pembayaran sandbox, serta permintaan memakai data fiktif.
  - **Dengan kondisi** pengunjung membuka halaman mana pun di demo publik, **ketika** halaman tampil, **maka** banner demo dan tidak menerima uang sungguhan terlihat.

#### US-053 — Paket self-hosting, README, dan lisensi

Sebagai developer self-host, saya ingin menjalankan proyek hanya dengan mengikuti README, agar dapat memakai aplikasi di lingkungan sendiri.

- **PRD:** NFR-01, PRD bagian 15, INT-001
- **Estimasi:** 5 SP
- **Dependensi:** US-008, US-023, US-041, US-050
- **Area:** Backend, Frontend, QA, Security
- **Sprint:** 16
- **Acceptance criteria:**
  - **Dengan kondisi** komputer bersih yang memiliki prasyarat di README, **ketika** developer mengikuti README, **maka** docker-compose menjalankan `app`, `worker`, `db`, dan Mailpit, lalu migration dan seed membuat aplikasi siap dipakai.
  - **Dengan kondisi** developer ingin menguji webhook lokal, **ketika** membaca README, **maka** tersedia petunjuk meneruskan webhook ke lokal dan memakai adapter uji.
  - **Dengan kondisi** repository dipublikasikan, **ketika** diperiksa, **maka** folder `docs/` memuat PRD, ARD, ADR, dan runbook, serta tersedia `LICENSE` open source sesuai keputusan owner dan `SECURITY.md`.
  - **Dengan kondisi** developer self-host menghubungkan provider, **ketika** membaca dokumentasi adapter, **maka** perbedaan sandbox dan production serta cara menambah adapter dijelaskan.

### Epic 13 — Keamanan/kualitas

#### US-054 — Uji end-to-end event gratis dan audit akses awal

Sebagai developer proyek, saya ingin menguji alur event gratis dari awal sampai akhir, agar fondasi alur utama terbukti bekerja sebelum menambah pembayaran.

- **PRD:** NFR-01, PRD bagian 14, PRD bagian 15, COMM-002
- **Estimasi:** 3 SP
- **Dependensi:** US-034, US-035, US-020, US-014, US-008, US-006
- **Area:** QA, Security, Frontend, Backend
- **Sprint:** 6
- **Acceptance criteria:**
  - **Dengan kondisi** deployment awal berjalan, **ketika** owner membuat komunitas dan event gratis lalu peserta mendaftar, **maka** peserta menerima tiket dan email yang dapat dibuka.
  - **Dengan kondisi** test Playwright berjalan di CI, **ketika** alur event gratis diuji, **maka** test lulus pada tampilan desktop dan mobile.
  - **Dengan kondisi** ada dua komunitas, **ketika** anggota satu komunitas mencoba mengakses resource komunitas lain, **maka** semua akses tersebut ditolak dan hasil audit dicatat.

#### US-055 — Monitoring operasional dan dead-letter

Sebagai pemilik proyek, saya ingin melihat kegagalan sistem dan pemakaian paket gratis, agar dapat menangani gangguan demo.

- **PRD:** NFR-05
- **Estimasi:** 5 SP
- **Dependensi:** US-032, US-040, US-008
- **Area:** Backend, Frontend, QA, Security
- **Sprint:** 15
- **Acceptance criteria:**
  - **Dengan kondisi** terjadi webhook gagal, payment pending lama, perbedaan rekonsiliasi, job dead-letter, kegagalan penerbitan tiket, atau kegagalan pesan, **ketika** pemilik proyek membuka monitoring, **maka** kejadian tersebut dapat ditemukan tanpa data pribadi di log.
  - **Dengan kondisi** jumlah email mendekati batas harian, **ketika** pemilik proyek memeriksa pemakaian, **maka** jumlah terkirim dibanding batas harian terlihat.
  - **Dengan kondisi** ada job `dead`, **ketika** pemilik proyek menjalankannya ulang secara manual, **maka** job diproses tanpa menggandakan tiket, refund, atau pesan.
  - **Dengan kondisi** pengguna bukan pemilik proyek, **ketika** membuka halaman operasional, **maka** server menolak akses.

#### US-056 — Halaman kebijakan, retensi, dan penghapusan data

Sebagai pengunjung, saya ingin membaca kebijakan demo dan meminta penghapusan data, agar memahami cara data saya digunakan.

- **PRD:** NFR-04, REG-001, WA-001
- **Estimasi:** 3 SP
- **Dependensi:** US-052
- **Area:** Frontend, Backend, QA, Security
- **Sprint:** 15
- **Acceptance criteria:**
  - **Dengan kondisi** demo publik dirilis, **ketika** pengunjung membuka halaman syarat penggunaan demo, kebijakan privasi, kebijakan refund, dan dasar persetujuan WhatsApp, **maka** semua penjelasan singkat tersebut tersedia.
  - **Dengan kondisi** pengunjung meminta penghapusan data pribadinya, **ketika** pemilik proyek menjalankan proses penghapusan berdasarkan email, **maka** data peserta tersebut dihapus.
  - **Dengan kondisi** masa retensi yang diputuskan owner terlewati, **ketika** proses pembersihan berjalan, **maka** data demo yang kedaluwarsa dibersihkan sesuai kebijakan tersebut.

#### US-057 — Pemeriksaan keamanan menyeluruh sebelum rilis

Sebagai pemilik proyek, saya ingin melakukan pemeriksaan keamanan menyeluruh, agar demo publik tidak membocorkan data atau secret.

- **PRD:** NFR-04, PRD bagian 15, COMM-002, DEMO-001
- **Estimasi:** 5 SP
- **Dependensi:** US-051, US-044, US-047, US-055
- **Area:** Security, Backend, QA
- **Sprint:** 15
- **Acceptance criteria:**
  - **Dengan kondisi** test matriks otorisasi diperluas ke seluruh endpoint, **ketika** CI berjalan, **maka** check-in staff, akun demo, dan anggota komunitas lain tidak dapat mengakses data yang tidak berhak.
  - **Dengan kondisi** endpoint publik diperiksa, **ketika** dilakukan audit, **maka** registrasi, login, kirim ulang tiket, login demo, dan endpoint publik lain memiliki rate limiting.
  - **Dengan kondisi** deployment publik diperiksa, **ketika** header dan konfigurasi dibaca, **maka** TLS dan header keamanan aktif, serta tidak ada kredential production.
  - **Dengan kondisi** repository diperiksa, **ketika** pemindaian secret dan dependency dijalankan, **maka** tidak ada secret yang tersimpan dan temuan penting ditindaklanjuti.
  - **Dengan kondisi** log dari alur utama diperiksa, **ketika** test selesai, **maka** log tidak memuat PII, token, signature, atau kredensial.

#### US-058 — Aksesibilitas dan tampilan mobile

Sebagai peserta yang memakai HP atau keyboard, saya ingin memakai seluruh halaman utama dengan nyaman, agar dapat mendaftar dan membuka tiket tanpa hambatan.

- **PRD:** NFR-02
- **Estimasi:** 3 SP
- **Dependensi:** US-049, US-044, US-042
- **Area:** Frontend, QA
- **Sprint:** 15
- **Acceptance criteria:**
  - **Dengan kondisi** halaman utama dibuka di mobile dan desktop, **ketika** diperiksa, **maka** seluruh isi dapat dibaca dan digunakan tanpa harus menggeser halaman ke samping.
  - **Dengan kondisi** pemeriksaan aksesibilitas otomatis dan pemeriksaan keyboard manual dijalankan, **ketika** hasil ditinjau, **maka** temuan terhadap WCAG 2.1 AA diperbaiki atau dicatat dan ditangani sebelum rilis.
  - **Dengan kondisi** halaman menampilkan nominal, jadwal, atau status, **ketika** pengguna membacanya, **maka** copy berbahasa Indonesia, nominal memakai format `Rp50.000`, jadwal menyebut zona waktu, dan status tidak hanya dibedakan melalui warna.

#### US-059 — Uji end-to-end dan performa pada demo publik

Sebagai pemilik proyek, saya ingin menguji seluruh alur pada demo publik, agar rilis memenuhi kriteria kelayakan demo.

- **PRD:** NFR-01, NFR-03, PRD bagian 15
- **Estimasi:** 5 SP
- **Dependensi:** US-051, US-023, US-047, US-043, US-054
- **Area:** QA, Frontend, Backend
- **Sprint:** 16
- **Acceptance criteria:**
  - **Dengan kondisi** demo publik tersedia, **ketika** event gratis dan event berbayar dijalankan dari pembuatan event sampai check-in, dashboard, dan refund penuh, **maka** kedua alur berhasil.
  - **Dengan kondisi** transaksi sandbox dibayar, **ketika** webhook diterima, **maka** tepat satu tiket terbit dan transaksi dapat direfund penuh.
  - **Dengan kondisi** pengujian performa check-in dijalankan, **ketika** hasil diukur, **maka** respons server p95 di bawah 2 detik dan beban pengujian dicatat di README.
  - **Dengan kondisi** pengujian alur selesai, **ketika** hasil diperiksa, **maka** target penerbitan tiket dan pembaruan dashboard terpenuhi dan tidak ada defect kritis yang diketahui.

#### US-060 — Backup, pemulihan, dan runbook operasional

Sebagai pemilik proyek, saya ingin menguji backup dan pemulihan data, agar demo dapat dipulihkan saat terjadi gangguan.

- **PRD:** NFR-05, PRD bagian 15
- **Estimasi:** 3 SP
- **Dependensi:** US-050, US-055, US-032
- **Area:** Backend, QA, Security
- **Sprint:** 16
- **Acceptance criteria:**
  - **Dengan kondisi** database demo tersedia, **ketika** pemilik proyek membuat backup manual, **maka** backup dapat dipulihkan dan hasil percobaan dicatat.
  - **Dengan kondisi** database kosong, **ketika** migration dan seed dijalankan, **maka** data demo pulih.
  - **Dengan kondisi** terjadi tiket tanpa konfirmasi pesan, outage WhatsApp, database dijeda, batas paket gratis tercapai, atau kebutuhan reset demo, **ketika** pemilik proyek membuka runbook, **maka** langkah penanganannya tersedia dan sudah diuji.

## 5. Traceability PRD → user story

PRD bagian 8.8 menandai **INT-001** sebagai P0, meskipun ID tersebut tidak tercantum pada tabel ringkasan di awal bagian 8. Karena itu INT-001 tetap dimasukkan. **REG-003** adalah P1, tetapi penjelasan PRD menetapkan pembatalan pendaftaran gratis oleh owner/admin sebagai bagian P0.

### 5.1 Kebutuhan fungsional P0

| ID PRD | Kebutuhan | User story |
| --- | --- | --- |
| AUTH-001 | Login organizer/staff dengan magic link email | US-010, US-011, US-013, US-014, US-051 |
| COMM-001 | Membuat komunitas | US-009, US-013 |
| COMM-002 | Mengelola anggota tim | US-012, US-014, US-054, US-057 |
| COMM-003 | Menghubungkan pembayaran sandbox | US-025, US-028 |
| EVT-001 | Membuat dan menerbitkan event | US-009, US-015, US-024, US-033, US-042, US-043 |
| EVT-002 | Mengelola satu tipe tiket per event | US-016, US-018, US-024, US-026, US-029 |
| EVT-003 | Membatalkan event | US-017, US-043 |
| REG-001 | Registrasi guest | US-018, US-019, US-026, US-038, US-056 |
| REG-002 | Status pendaftaran | US-029, US-033 |
| REG-003 (bagian P0) | Owner/admin membatalkan pendaftaran gratis | US-020 |
| TKT-001 | Penerbitan dan kirim ulang tiket | US-018, US-027, US-033, US-034, US-035 |
| PAY-001 | Checkout QRIS dan e-wallet | US-021, US-023, US-024, US-026, US-029 |
| PAY-002 | Pemrosesan status pembayaran | US-027, US-029, US-030, US-032, US-037 |
| PAY-003 | Refund penuh | US-017, US-021, US-036, US-037 |
| PAY-004 | Rekonsiliasi dan laporan | US-027, US-030, US-031, US-032, US-036, US-049 |
| WA-001 | Pengelolaan persetujuan | US-018, US-038, US-056 |
| WA-002 | Konfirmasi pembayaran/registrasi | US-034, US-039, US-041 |
| WA-003 | Pengingat event | US-042 |
| WA-004 | Perubahan dan pembatalan event | US-043 |
| WA-005 | Jumlah pesan gagal | US-040 |
| CHK-001 | Scan QR melalui PWA | US-044 |
| CHK-002 | Check-in manual | US-045 |
| CHK-003 | Ringkasan kehadiran | US-046, US-047 |
| DASH-001 | Ringkasan komunitas | US-048, US-049 |
| DASH-003 | Ekspor CSV daftar peserta | US-047 |
| INT-001 | Adapter provider yang dapat ditukar | US-004, US-005, US-021, US-022, US-023, US-039, US-041, US-053 |
| DEMO-001 | Data contoh dan login demo | US-039, US-041, US-050, US-051, US-052, US-057 |

### 5.2 Aturan bisnis dan kebutuhan nonfungsional

| Kode | Kebutuhan | User story |
| --- | --- | --- |
| BR-01 | PRD bagian 9: reservasi kuota | US-018, US-026, US-029, US-030 |
| BR-02 | PRD bagian 9: biaya platform | US-024, US-031 |
| BR-03 | PRD bagian 9: kebijakan refund dan pembebasan kuota | US-017, US-020, US-031, US-036 |
| BR-04 | PRD bagian 9: definisi dashboard | US-048, US-049 |
| NFR-01 | PRD bagian 6 dan 3: keberhasilan portofolio, self-hosting, biaya Rp0 | US-001, US-002, US-006, US-053, US-054, US-059 |
| NFR-02 | PRD bagian 11: lokalisasi dan aksesibilitas | US-001, US-058 |
| NFR-03 | PRD bagian 11: performa dan keandalan | US-005, US-008, US-044, US-059 |
| NFR-04 | PRD bagian 11: keamanan dan privasi | US-002, US-003, US-006, US-012, US-023, US-035, US-047, US-056, US-057 |
| NFR-05 | PRD bagian 11: observability dan operasional | US-003, US-032, US-055, US-060 |
| NFR-06 | PRD bagian 12: instrumentasi produk | US-007 |
| PRD bagian 14 | PRD bagian 14: tahapan menuju MVP | US-054 |
| PRD bagian 15 | PRD bagian 15: kriteria kelayakan demo publik | US-053, US-054, US-057, US-059, US-060 |

### 5.3 Kriteria kelayakan demo publik (PRD bagian 15)

| No. | Kriteria | User story |
| --- | --- | --- |
| 1 | Event gratis dan berbayar end-to-end pada demo publik | US-054, US-059 |
| 2 | Transaksi sandbox dibayar, menghasilkan satu tiket, dan direfund penuh | US-027, US-036, US-059 |
| 3 | Test kasus sulit otomatis berjalan di CI | US-001, US-018, US-027, US-030, US-036, US-039, US-044 |
| 4 | Peserta yang menolak WhatsApp tetap mendapat tiket melalui email | US-034, US-038 |
| 5 | Pengingat dan notifikasi perubahan hanya ke penerima eligible dan tidak duplikat | US-020, US-042, US-043 |
| 6 | Pembatasan akses check-in staff, akun demo, dan komunitas lain | US-012, US-054, US-051, US-057 |
| 7 | Magic link, sesi, verifikasi ulang, masa berlaku dan kirim ulang tiket | US-010, US-011, US-033, US-035 |
| 8 | Nilai dashboard sama dengan perhitungan dari transaksi sumber | US-048, US-049, US-050 |
| 9 | Data contoh dan tombol masuk sebagai demo organizer | US-050, US-051 |
| 10 | Demo publik tanpa kredensial production dan menampilkan penanda demo | US-006, US-023, US-052, US-057 |
| 11 | Backup/restore, pencatatan error, dan runbook teruji | US-003, US-032, US-055, US-060 |
| 12 | Syarat penggunaan demo, privasi, refund, dan persetujuan WhatsApp | US-056 |
| 13 | README, folder docs, dan file lisensi | US-053 |
| 14 | Tidak ada defect kritis yang diketahui | US-057, US-059 |

## 6. Ditunda (P1)

Item berikut dikerjakan setelah demo publik dirilis dan tidak menghalangi rilis:

- **AUTH-002:** Login Google.
- **COMM-002 (sebagian):** Pemindahan kepemilikan komunitas.
- **EVT-002 (sebagian):** Beberapa tipe tiket per event.
- **REG-003:** Peserta membatalkan sendiri pendaftaran event gratis melalui halaman tiket.
- **WA-005 (sebagian):** Log detail status pengiriman WhatsApp dan filter pesan gagal.
- **DASH-002:** Tabel perbandingan antar-event.
- **DASH-003 (sebagian):** Ekspor ringkasan dashboard.
