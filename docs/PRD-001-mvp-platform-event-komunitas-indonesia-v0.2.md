# PRD-001: MVP Platform Event untuk Komunitas Indonesia

- **Status:** Draft
- **Versi:** 0.2
- **Tanggal:** 2026-12-30
- **Nama produk:** Platform Event Komunitas — nama kerja
- **Ruang lingkup:** MVP demo open source untuk portofolio di GitHub dengan pembayaran sandbox, tanpa uang sungguhan dan tanpa biaya operasional
- **Dokumen terkait:** [ADR-001: Arsitektur Awal Platform Event](ADR-001-platform-event-komunitas-indonesia-v0.2.md)

## Riwayat perubahan

| Versi | Tanggal | Perubahan |
| --- | --- | --- |
| 0.1 | 2026-12-29 | Draft awal untuk private beta dengan pembayaran production. |
| 0.2 | 2026-12-30 | Perubahan arah menjadi proyek portofolio open source dengan pembayaran sandbox; penetapan aturan reservasi kuota, biaya platform, refund, dan login; pembagian prioritas P0/P1; serta penutupan celah lain dari hasil review. Tautan dokumen terkait menunjuk ke ADR-001 v0.2. |

Alasan utama perubahan pada v0.2:

- **Perubahan arah produk:** owner tidak memiliki dana untuk biaya pilot production yang diperkirakan sekitar Rp4–9 juta. Selain itu, Xendit xenPlatform untuk split payment dikenai biaya USD 10.000 sekali bayar ditambah USD 7.500 per bulan mulai 1 Februari 2027. Proyek ini sekarang dibangun sebagai demo yang lengkap secara teknis, dapat dijalankan tanpa biaya, dan dipublikasikan sebagai open source di GitHub. Rencana peluncuran sungguhan dipindahkan ke bagian 17.
- **Aturan bisnis:** reservasi kuota selama pembayaran, penanggung dan pembulatan biaya platform, serta kebijakan refund kini ditetapkan agar developer tidak perlu menebak.
- **Akses pengguna:** login organizer/staff menggunakan magic link email, dan tautan tiket peserta memiliki masa berlaku serta fitur kirim ulang.
- **Prioritas:** fitur dibagi menjadi P0 dan P1 agar rilis demo tetap dapat dilakukan jika waktu terbatas.
- **Kelengkapan alur:** ditambahkan aturan pendaftaran ganda, pembatalan pendaftaran gratis, tautan event online, data yang dilihat check-in staff, dan transfer tiket sebagai non-goal.

## 1. Ringkasan Produk

Platform ini membantu komunitas Indonesia membuat event, menerima pendaftaran dan pembayaran lokal, mengirim informasi melalui WhatsApp, melakukan check-in, serta memahami perkembangan peserta lintas event.

MVP difokuskan pada komunitas yang mengadakan meetup, workshop, kelas, atau gathering kecil hingga menengah. MVP bukan marketplace discovery dan tidak mengejar seluruh kebutuhan konferensi besar.

Versi ini merupakan proyek portofolio open source. Pengunjung dapat mencoba demo publik, dan siapa pun dapat menjalankan aplikasinya sendiri (self-host) dari repository GitHub.

### Hipotesis utama

Jika komunitas dapat menerima QRIS/e-wallet, mengotomasi komunikasi WhatsApp, dan melihat data peserta lintas event dalam satu produk berbahasa Indonesia, mereka akan lebih sedikit menggunakan spreadsheet dan pemindahan data manual sehingga lebih sering menyelenggarakan event kembali.

Hipotesis ini tetap menjadi dasar desain produk, tetapi belum diuji dengan komunitas pilot pada versi ini. Keberhasilan versi ini diukur melalui kriteria portofolio pada bagian 6.

### Definisi MVP

MVP dianggap selesai ketika pengunjung demo publik dan developer yang menjalankan proyek sendiri dapat menjalankan alur berikut dengan pembayaran sandbox:

> Membuat komunitas dan event → menerbitkan halaman event → menerima pendaftaran gratis/berbayar → menerbitkan tiket setelah pembayaran sah → mengirim konfirmasi dan pengingat → melakukan check-in → melihat hasil event dan komunitas → melakukan refund penuh bila diperlukan.

MVP dirilis sebagai demo publik dan repository open source. Seluruh pembayaran pada demo publik menggunakan uang simulasi.

## 2. Latar Belakang dan Masalah

### Masalah organizer

1. Pendaftaran, pembayaran, daftar peserta, dan check-in tersebar di beberapa alat.
2. Pembayaran manual melalui transfer atau chat membutuhkan pencocokan satu per satu.
3. Konfirmasi dan pengingat WhatsApp dilakukan manual sehingga memakan waktu dan rawan terlewat.
4. Data peserta hanya tersimpan per event; organizer sulit mengetahui peserta yang kembali atau event yang paling efektif.
5. Produk global belum tentu sesuai dengan kebiasaan pembayaran, bahasa, mata uang, dan kebutuhan operasional komunitas Indonesia.

### Masalah peserta

1. Instruksi pendaftaran dan pembayaran tidak konsisten.
2. Bukti pembayaran dan tiket dapat tersebar di chat atau email.
3. Perubahan jadwal/lokasi sering terlambat diketahui.
4. Check-in menjadi lambat ketika panitia masih mencari nama di spreadsheet.

## 3. Tujuan dan Batasan

### Tujuan MVP

- Menunjukkan alur lengkap pengelolaan event gratis dan berbayar dalam demo publik yang dapat dicoba tanpa mendaftar.
- Menyediakan alur event gratis dan berbayar yang dapat digunakan tanpa rekonsiliasi manual untuk kasus normal.
- Menerbitkan tepat satu tiket yang valid untuk setiap pendaftaran yang berhak mendapatkannya.
- Mengurangi waktu check-in tanpa mengharuskan instalasi aplikasi.
- Memberikan ringkasan performa event dan komunitas yang dapat direkonsiliasi dengan data transaksi.
- Menunjukkan perhitungan biaya platform dalam rupiah beserta laporannya.
- Menyediakan kode dan dokumentasi yang memungkinkan orang lain menjalankan proyek ini sendiri, termasuk menghubungkan penyedia pembayaran dan WhatsApp milik mereka.
- Menjaga biaya menjalankan demo tetap Rp0.

### Bukan tujuan MVP

- Menjadi marketplace discovery event seperti Luma Discover. MVP tidak menyediakan pencarian atau daftar event lintas komunitas; peserta masuk melalui tautan yang dibagikan organizer.
- Mendukung konferensi multi-track, seat selection, badge printing, atau exhibitor management.
- Menggantikan CRM, email marketing, atau aplikasi chat komunitas secara penuh.
- Menyediakan white-label, custom domain, atau page builder.
- Menyediakan API publik, integrasi Zapier, dan developer ecosystem.
- Menyediakan native app atau check-in offline-first.
- Menerima uang sungguhan, menjalankan KYC, melakukan split payment, settlement, atau payout pada demo publik.
- Menyediakan transfer tiket antarpeserta. Tiket hanya berlaku untuk peserta yang mendaftar.

### Kendala biaya dan infrastruktur

| Komponen | Ketentuan MVP |
| --- | --- |
| Hosting aplikasi | Paket gratis, misalnya Vercel Hobby. Vercel Hobby hanya untuk penggunaan non-komersial, sehingga sesuai untuk demo portofolio ini. |
| Database | Paket gratis, misalnya Supabase free. Supabase free menjeda proyek setelah 1 minggu tidak aktif; proyek dapat diaktifkan kembali melalui dashboard dan data demo dapat dipulihkan dengan seed. |
| Email | Paket gratis, misalnya Resend free dengan batas 100 email per hari. |
| Domain | Opsional. Demo dapat memakai subdomain gratis `namaproyek.vercel.app`; alternatifnya domain `.my.id` yang murah jika owner bersedia membayar. |
| Pembayaran | Sandbox PSP, misalnya Midtrans atau Xendit sandbox. |
| WhatsApp | Provider simulasi sebagai default; nomor tes Meta WhatsApp Cloud API untuk demo pengiriman langsung. |

Pilihan hosting, database, dan teknologi di atas adalah acuan. Keputusan teknis final ditulis dalam ADR-001. Pekerjaan terjadwal, worker, dan penyimpanan file seperti logo harus dapat berjalan dalam batas paket gratis yang dipilih.

## 4. Pengguna dan Jobs-to-be-Done

| Persona | Kebutuhan utama | Job-to-be-done |
| --- | --- | --- |
| Owner komunitas | Mengatur tim, pengaturan pembayaran sandbox, dan seluruh event. | “Saya ingin menjalankan event komunitas tanpa menyatukan banyak alat dan spreadsheet.” |
| Admin event | Membuat event, mengelola peserta, dan mengirim informasi. | “Saya ingin peserta mendapatkan informasi yang benar tanpa menghubungi mereka satu per satu.” |
| Finance | Memeriksa pembayaran, refund, dan laporan. | “Saya ingin mengetahui uang masuk, refund, biaya, dan dana bersih dengan jelas.” |
| Check-in staff | Memvalidasi tiket dengan cepat. | “Saya ingin memindai tiket dan langsung tahu apakah peserta boleh masuk.” |
| Peserta | Mendaftar, membayar, menerima tiket, dan menghadiri event. | “Saya ingin mendaftar melalui metode pembayaran yang saya gunakan sehari-hari dan menerima informasi di kanal yang saya buka.” |
| Pengunjung portofolio | Mencoba aplikasi dengan cepat dan menilai kualitas kode serta dokumentasi. | “Saya ingin melihat seluruh alur produk tanpa harus membuat akun atau menyiapkan layanan pihak ketiga.” |
| Developer self-host | Menjalankan aplikasi di laptop atau server sendiri. | “Saya ingin menjalankan aplikasi dengan mengikuti README dan menghubungkan penyedia layanan saya sendiri.” |

### Audiens sasaran

- Komunitas yang mengadakan event berulang.
- Komunitas yang anggotanya menerima informasi event melalui WhatsApp, Instagram, atau tautan lain dari organizer.
- Komunitas yang tidak membutuhkan fitur konferensi kompleks.

## 5. Asumsi Produk

- Bahasa utama adalah Bahasa Indonesia.
- Seluruh harga dan laporan menggunakan IDR tanpa pecahan desimal.
- Zona waktu event dapat dipilih: WIB, WITA, atau WIT menggunakan zona waktu IANA yang sesuai.
- Peserta tidak memiliki akun pada MVP dan selalu mendaftar sebagai guest.
- Satu pendaftaran menghasilkan satu tiket untuk satu peserta. Group checkout tidak termasuk MVP.
- Event menggunakan pendaftaran otomatis, bukan seleksi/manual approval.
- Pembayaran dan WhatsApp dibuat sebagai modul provider yang dapat ditukar melalui adapter interface (lihat bagian 8.8). MVP wajib menyediakan minimal satu adapter sandbox PSP yang berfungsi penuh, provider simulasi WhatsApp, dan adapter Meta WhatsApp Cloud API.
- Demo publik hanya menggunakan sandbox atau simulasi. Tidak dibutuhkan badan usaha (PT), KYC, split payment, maupun settlement sungguhan.
- Data contoh pada demo publik menggunakan data fiktif.
- MVP menggunakan PWA responsif untuk organizer, peserta, dan check-in staff.

## 6. Metrik Keberhasilan

Keberhasilan MVP diukur dari kelengkapan dan keandalan demo portofolio.

### Kriteria keberhasilan portofolio

| Kriteria | Target |
| --- | --- |
| Alur end-to-end | Alur event gratis dan event berbayar, dari membuat event hingga check-in, dashboard, dan refund penuh, dapat didemokan pada demo publik. |
| Kemudahan mencoba demo | Demo memiliki data contoh dan tombol **Masuk sebagai demo organizer** yang langsung membuka dashboard dalam satu klik. |
| Test kasus sulit | Automated test lulus untuk webhook duplikat dan out-of-order, dua check-in bersamaan, perebutan kuota terakhir, serta retry yang tidak boleh menghasilkan tiket atau pesan duplikat. |
| Self-hosting | README memuat petunjuk setup dan menjalankan proyek dengan docker-compose atau cara setara; developer baru dapat menjalankan versi lokal hanya dengan mengikuti README. |
| Dokumentasi | Folder `docs/` memuat PRD, ADR, dan runbook singkat. |
| Lisensi | Repository menggunakan lisensi open source. Usulan: **MIT**, diputuskan pada bagian 16. |
| Biaya | Demo publik dapat dijalankan dengan biaya Rp0. |

### Keandalan alur utama

- Minimal 99% pembayaran sandbox yang sah pada pengujian end-to-end menghasilkan tiket tanpa intervensi manual, untuk pembayaran yang masih mendapat kuota.
- Tidak ada kasus tiket berbayar ganda yang disebabkan webhook atau retry.
- Tidak ada check-in ganda yang disebabkan pemindaian bersamaan.
- Tidak ada penjualan melebihi kuota.
- Minimal 95% tiket diterbitkan dalam 1 menit setelah sistem menerima konfirmasi pembayaran yang sah, di luar outage pihak ketiga.
- Minimal 95% dashboard diperbarui dalam 5 menit setelah perubahan transaksi.
- Waktu median hasil pemindaian check-in tidak lebih dari 3 detik pada koneksi yang memenuhi syarat.

## 7. Ruang Lingkup Fitur MVP

| Area | Termasuk MVP | Tidak termasuk MVP |
| --- | --- | --- |
| Komunitas dan akses | Login magic link, profil, logo, daftar event milik komunitas, anggota tim, role; login Google (P1). | White-label, custom domain, dan akun peserta. |
| Event | Draft, publish, edit, batalkan; event online atau offline. | Recurring event otomatis, multi-session, dan pencarian event lintas komunitas. |
| Tiket | Gratis/berbayar, satu tipe tiket (beberapa tipe tiket pada P1), harga, kuota, reservasi kuota, periode penjualan, kirim ulang tiket. | Group checkout, coupon, waitlist, seat selection, dan transfer tiket. |
| Registrasi | Nama, email, nomor WhatsApp, persetujuan, guest checkout. | Custom form builder dan manual approval. |
| Pembayaran | QRIS/e-wallet dalam mode sandbox, expiry, retry, status pembayaran, refund penuh, perhitungan biaya platform. | Uang sungguhan pada demo, KYC, split payment, payout, multi-currency, cicilan, partial refund, multi-PSP routing. |
| Notifikasi | Email tiket serta WhatsApp opt-in untuk konfirmasi, pengingat, perubahan, dan pembatalan; mode simulasi dan nomor tes. | Newsletter promosi dan template builder bebas. |
| Check-in | PWA, scan QR, input kode manual, status hasil, hitungan hadir. | Offline-first dan badge printing. |
| Dashboard | Ringkasan komunitas, peserta kembali, filter periode, ekspor CSV daftar peserta; tabel per event dan ekspor ringkasan (P1). | Custom BI, funnel builder, dan data warehouse ekspor. |
| Operasional dan demo | Audit log dasar, monitoring, rekonsiliasi, data contoh, login demo, reset data demo. | Self-serve enterprise admin dan SSO. |

## 8. Kebutuhan Fungsional dan Acceptance Criteria

### Definisi prioritas

- **P0:** wajib tersedia sebelum demo publik dirilis.
- **P1:** penting, tetapi dapat dikerjakan setelah demo publik dirilis.
- Belum ada fitur P2; kebutuhan yang tidak mendukung MVP dimasukkan ke daftar bukan tujuan.

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| AUTH-001 | Login organizer/staff dengan magic link email | **P0** |
| AUTH-002 | Login Google | **P1** |
| COMM-001 | Membuat komunitas | **P0** |
| COMM-002 | Mengelola anggota tim (pemindahan kepemilikan: **P1**) | **P0** |
| COMM-003 | Menghubungkan pembayaran sandbox | **P0** |
| EVT-001 | Membuat dan menerbitkan event | **P0** |
| EVT-002 | Mengelola tiket: satu tipe tiket per event (**P0**); beberapa tipe tiket per event (**P1**) | **P0 / P1** |
| EVT-003 | Membatalkan event | **P0** |
| REG-001 | Registrasi guest | **P0** |
| REG-002 | Status pendaftaran | **P0** |
| REG-003 | Peserta membatalkan pendaftaran event gratis | **P1** |
| TKT-001 | Penerbitan dan kirim ulang tiket | **P0** |
| PAY-001 | Checkout QRIS dan e-wallet | **P0** |
| PAY-002 | Pemrosesan status pembayaran | **P0** |
| PAY-003 | Refund penuh | **P0** |
| PAY-004 | Rekonsiliasi dan laporan | **P0** |
| WA-001 | Pengelolaan persetujuan | **P0** |
| WA-002 | Konfirmasi pembayaran/registrasi | **P0** |
| WA-003 | Pengingat event | **P0** |
| WA-004 | Perubahan dan pembatalan event | **P0** |
| WA-005 | Jumlah pesan gagal (**P0**); log pengiriman detail (**P1**) | **P0 / P1** |
| CHK-001 | Scan QR melalui PWA | **P0** |
| CHK-002 | Check-in manual | **P0** |
| CHK-003 | Ringkasan kehadiran | **P0** |
| DASH-001 | Ringkasan komunitas | **P0** |
| DASH-002 | Tabel perbandingan event | **P1** |
| DASH-003 | Ekspor CSV daftar peserta (**P0**); ekspor ringkasan dashboard (**P1**) | **P0 / P1** |
| DEMO-001 | Data contoh dan login demo | **P0** |

### 8.1 Onboarding, komunitas, dan akses tim

**AUTH-001 — Login organizer dan staff [P0]**

Owner, admin, finance, dan check-in staff masuk menggunakan magic link melalui email. MVP tidak menggunakan password.

**Acceptance criteria:**
- Pengguna memasukkan email, lalu sistem mengirim magic link ke email tersebut. Tautan hanya dapat digunakan sekali dan kedaluwarsa setelah 15 menit.
- Membuka tautan menampilkan tombol konfirmasi masuk, sehingga pemindai tautan otomatis pada email tidak menghabiskan tautan sebelum pengguna masuk.
- Respons halaman login selalu sama, tanpa mengungkapkan apakah suatu email sudah terdaftar.
- Pengguna baru yang memverifikasi email dapat membuat komunitas pertama. Anggota tim hanya dapat bergabung melalui undangan ke email miliknya.
- Sesi berlaku selama 30 hari dan dapat diakhiri melalui tombol keluar. Pencabutan keanggotaan tetap berlaku seketika pada permintaan berikutnya meskipun sesi belum berakhir.
- Aksi sensitif memerlukan verifikasi ulang melalui email: refund, pembatalan event yang memicu refund, perubahan pengaturan pembayaran, serta perubahan role dan pengiriman undangan anggota. Tautan verifikasi ulang hanya sekali pakai, kedaluwarsa setelah 15 menit, dan terikat pada pengguna serta aksi yang diminta.
- Token magic link disimpan di server dalam bentuk hash, tidak dicatat dalam log, dan permintaan login dibatasi dengan rate limiting.
- Peserta tidak dapat dan tidak perlu membuat akun.

**AUTH-002 — Login Google [P1]**

Organizer dan staff dapat memilih login dengan Google sebagai metode kedua. Magic link tetap tersedia.

**Acceptance criteria:**
- Sistem hanya menerima email Google yang telah diverifikasi oleh Google.
- Anggota yang diundang hanya mendapat akses jika email Google sama dengan email undangan.
- Email yang sama pada Google dan magic link menghasilkan satu akun pengguna yang sama.
- Aksi sensitif tetap memerlukan verifikasi ulang melalui email.
- Login Google dapat dinonaktifkan melalui konfigurasi oleh developer self-host.

**COMM-001 — Membuat komunitas [P0]**

Owner dapat membuat profil komunitas berisi nama, deskripsi singkat, logo opsional, kota utama opsional, dan zona waktu default.

**Acceptance criteria:**
- Nama komunitas wajib dan memiliki batas karakter yang divalidasi.
- Halaman komunitas hanya menampilkan event mendatang dan event lampau milik komunitas tersebut yang sudah dipublikasikan.
- Informasi draft tidak terlihat oleh publik.

**COMM-002 — Mengelola anggota tim [P0]**

Owner dapat mengundang dan mencabut anggota melalui email.

Role dan izin minimum:

| Role | Izin utama |
| --- | --- |
| Owner | Semua izin, termasuk pengaturan pembayaran, pengelolaan tim, penugasan check-in staff ke event, dan penghapusan/cabut akses. |
| Admin | Membuat/mengelola event, peserta, dan WhatsApp automation. Admin tidak dapat menugaskan check-in staff ke event. |
| Finance | Melihat transaksi/laporan dan melakukan refund sesuai konfirmasi. |
| Check-in staff | Melihat event yang ditugaskan dan melakukan validasi/check-in. |

**Acceptance criteria:**
- Undangan hanya dapat diterima oleh pengguna yang login dengan email yang diundang.
- Perubahan role memerlukan verifikasi ulang email sesuai AUTH-001.
- Pencabutan akses berlaku pada permintaan berikutnya.
- Check-in staff tidak dapat membuka pengaturan pembayaran, laporan transaksi, refund, ekspor data peserta, atau data komunitas lain.
- Hanya owner yang dapat menugaskan atau mencabut penugasan check-in staff ke event (keputusan 2026-12-30).
- Semua akses resource divalidasi berdasarkan komunitas pada server, bukan hanya disembunyikan di UI.
- Setiap komunitas memiliki satu owner. Pemindahan kepemilikan komunitas adalah **P1** dan tidak menjadi syarat rilis demo; pada P0, kepemilikan tidak dapat dipindahkan dan akses owner tidak dapat dihapus oleh anggota lain.

**COMM-003 — Menghubungkan pembayaran sandbox [P0]**

Sebelum menerbitkan tiket berbayar, owner memilih sumber pembayaran sandbox: menggunakan akun sandbox PSP milik platform demo, atau menghubungkan kredensial sandbox PSP milik organizer sendiri.

**Acceptance criteria:**
- Status pengaturan terlihat: belum diatur, belum diverifikasi, aktif, atau perlu tindakan.
- Jika owner menghubungkan kredensial sendiri, sistem memeriksa bahwa kredensial dapat digunakan atau menjelaskan langkah pengujian webhook sebelum menandai status aktif.
- Sistem menampilkan prasyarat yang belum terpenuhi tanpa meminta dokumen identitas, KYC, atau data rekening bank.
- Demo publik hanya menerima kredensial sandbox; kredensial production ditolak sejauh provider memungkinkan keduanya dibedakan.
- Kredensial organizer disimpan terenkripsi dan tidak pernah ditampilkan kembali secara utuh. Kredensial dapat diganti atau dihapus oleh owner setelah verifikasi ulang email.
- Webhook diverifikasi menggunakan kredensial yang sesuai dengan payment terkait. Order lama tetap dapat diproses sesuai kredensial saat order dibuat; jika kredensial sudah dihapus, kasus tersebut masuk rekonsiliasi.
- Event gratis tetap dapat dibuat dan diterbitkan ketika pengaturan pembayaran belum selesai.
- Tiket berbayar tidak dapat dijual sebelum pengaturan pembayaran aktif.
- Kebutuhan onboarding, KYC, dan payout untuk production dijelaskan pada bagian 17 sebagai di luar ruang lingkup.

### 8.2 Pengelolaan event

**EVT-001 — Membuat dan menerbitkan event [P0]**

Admin dapat mengisi:

- Judul, deskripsi, dan cover opsional.
- Waktu mulai/selesai dan zona waktu.
- Format offline atau online.
- Lokasi/alamat untuk offline atau tautan pertemuan untuk online.
- Informasi kontak organizer.
- Status draft atau published.

**Acceptance criteria:**
- Waktu selesai harus setelah waktu mulai.
- Tautan pertemuan event online hanya ditampilkan pada halaman tiket yang valid, serta dicantumkan dalam pengingat untuk pemegang tiket valid.
- Tautan pertemuan tidak ditampilkan pada halaman publik event, halaman komunitas, atau ekspor lain yang dapat diakses publik. Peserta dengan pembayaran pending, tiket dibatalkan, atau tiket yang direfund tidak dapat melihatnya.
- Jika penyelenggara mengubah tautan pertemuan, halaman tiket menampilkan tautan terbaru dan organizer dapat mengirim notifikasi perubahan melalui WA-004.
- Informasi kontak organizer tersedia sebagai kanal bagi peserta yang ingin meminta pembatalan atau refund.
- Kebijakan refund ditampilkan pada halaman event dan checkout.
- Perubahan yang berdampak pada peserta memicu konfirmasi sebelum notifikasi dikirim.
- Halaman event dapat dibagikan melalui URL publik.

**EVT-002 — Mengelola tipe tiket [P0]**

Setiap event memiliki satu tipe tiket dengan nama, harga, kuota, serta waktu mulai/selesai penjualan. Mendukung beberapa tipe tiket dalam satu event adalah **P1**. Data dan aturan kuota sebaiknya tetap memungkinkan penambahan tipe tiket tanpa mengubah order lama.

**Acceptance criteria:**
- Harga gratis disimpan sebagai Rp0; harga berbayar berupa integer rupiah.
- Sisa kuota dihitung dari total kuota dikurangi tiket yang sudah diterbitkan dan belum dibatalkan/direfund (termasuk tiket yang refund-nya masih diproses atau gagal) serta kuota yang sedang direservasi.
- Sistem menolak pendaftaran ketika kuota habis atau periode penjualan tidak aktif.
- Untuk pendaftaran gratis, tiket langsung memakai kuota ketika registrasi berhasil.
- Untuk pendaftaran berbayar, ketika peserta mulai membayar, sistem menahan 1 kuota sampai batas waktu pembayaran QRIS/e-wallet dari PSP.
- Jika batas waktu pembayaran habis atau peserta membatalkan pembayaran, reservasi dilepas dan kuota tersedia kembali.
- Pemeriksaan sisa kuota dan pengambilan kuota dilakukan secara atomic. Jika beberapa peserta memperebutkan kuota terakhir secara bersamaan, hanya satu yang berhasil mendapatkannya.
- Pelepasan reservasi bersifat idempotent dan tidak melepas kuota milik order lain atau tiket yang sudah diterbitkan.
- Konfirmasi refund atau pembatalan tiket membebaskan kuota terkait sesuai bagian 9.
- Perubahan harga hanya berlaku untuk order baru dan tidak mengubah order lama.
- Pengurangan kuota tidak boleh lebih rendah daripada jumlah kuota yang sudah terpakai berdasarkan tiket yang belum dibatalkan/direfund dan reservasi aktif.

**EVT-003 — Membatalkan event [P0]**

Owner/admin dapat membatalkan event dengan dialog konfirmasi yang menjelaskan dampaknya.

**Acceptance criteria:**
- Halaman publik menampilkan status dibatalkan dan tidak menerima pendaftaran baru.
- Tiket aktif ditandai tidak berlaku untuk check-in.
- Seluruh reservasi pembayaran yang masih pending dilepas. Sistem mencoba membatalkan payment pending di PSP jika provider mendukungnya.
- Semua order berbayar yang sudah dibayar wajib direfund penuh sebesar 100% dari nominal yang dibayar peserta. Konfirmasi pembatalan event sudah mencakup persetujuan untuk memulai refund tersebut, termasuk jika pembatalan dilakukan oleh admin.
- Pembayaran yang baru masuk setelah event dibatalkan juga direfund penuh secara otomatis.
- Jika pembatalan memicu refund, pengguna yang membatalkan event harus menyelesaikan verifikasi ulang email karena tindakan ini merupakan aksi sensitif.
- Refund pembatalan event dicatat dalam audit log bersama identitas pengguna yang membatalkan event.
- Organizer memilih template notifikasi pembatalan dan melihat ringkasan penerima sebelum mengirim.
- Kegagalan refund atau notifikasi terlihat dan dapat ditindaklanjuti; sistem tidak menampilkan semua proses berhasil jika masih ada yang gagal.

### 8.3 Registrasi dan tiket peserta

**REG-001 — Registrasi guest [P0]**

Peserta memilih tipe tiket lalu mengisi nama, email, dan nomor WhatsApp. Pada P0, tipe tiket tunggal langsung terpilih.

**Acceptance criteria:**
- Nomor lokal yang valid seperti format `08...` dinormalisasi ke format internasional `+62...`.
- Email dinormalisasi dengan menghapus spasi di awal/akhir dan menyamakan huruf besar-kecil.
- Email dan nomor telepon divalidasi; kesalahan ditampilkan di samping field terkait.
- Peserta menyetujui syarat dan kebijakan privasi sebelum menyelesaikan pendaftaran.
- Opt-in WhatsApp menggunakan checkbox terpisah, tidak dicentang secara default, dengan penjelasan jenis pesan.
- Satu pendaftaran hanya membuat satu tiket; tombol submit tidak dapat menghasilkan order ganda akibat klik berulang.
- Satu email hanya boleh memiliki satu pendaftaran aktif untuk event yang sama, yaitu pendaftaran yang sedang menunggu pembayaran atau tiket valid. Pendaftaran dengan email yang sama ditolak dengan pesan jelas dan menawarkan **Kirim ulang tiket**.
- Aturan email unik berlaku juga ketika dua pendaftaran dengan email yang sama dikirim bersamaan, dan ditegakkan pada database.
- Peserta dapat mendaftar kembali dengan email yang sama jika pendaftaran sebelumnya kedaluwarsa, gagal, dibatalkan, atau sudah direfund penuh.
- Penolakan pendaftaran duplikat tidak menampilkan nama, tautan tiket, atau tautan pembayaran milik pendaftaran sebelumnya.

**TKT-001 — Penerbitan tiket [P0]**

Untuk event gratis, tiket diterbitkan setelah registrasi valid. Untuk event berbayar, tiket diterbitkan hanya setelah pembayaran dikonfirmasi sah oleh server.

**Acceptance criteria:**
- Tiket memiliki kode unik dan QR acak yang tidak memuat nama, email, nomor telepon, atau sequential ID.
- Peserta menerima halaman tiket responsif dan email konfirmasi.
- Jika notifikasi gagal, peserta tetap dapat membuka tiket melalui tautan aman yang tersedia setelah transaksi.
- Tautan tiket menggunakan token acak yang panjang dan tidak dapat ditebak, minimal 128 bit. Token tautan tiket berbeda dari kode QR check-in, sehingga hasil scan QR tidak memberi akses ke halaman tiket.
- Tautan tiket berlaku sampai 7 hari setelah event selesai. Setelah itu, halaman hanya menampilkan bahwa tautan sudah kedaluwarsa tanpa data peserta.
- Jika jadwal event berubah, masa berlaku mengikuti waktu selesai event yang baru.
- Halaman tiket event online menampilkan tautan pertemuan hanya jika tiket valid.
- Halaman event memiliki fitur **Kirim ulang tiket**. Peserta memasukkan email, lalu sistem mengirim tiket hanya ke email yang terdaftar pada event tersebut.
- Setelah formulir kirim ulang dikirim, halaman selalu menampilkan pesan yang sama: **“Jika email ini terdaftar, tiket sudah kami kirim”**. Perbedaan waktu respons sedapat mungkin tidak mengungkapkan keberadaan email.
- Kirim ulang tiket dibatasi dengan rate limiting per email dan per alamat IP. Mengirim ulang tidak memperpanjang masa berlaku tautan.
- Tiket yang direfund penuh atau dibatalkan tidak lagi valid.
- Proses retry tidak menerbitkan tiket tambahan untuk pendaftaran yang sama.

**REG-002 — Status pendaftaran [P0]**

Peserta dapat melihat status yang mudah dipahami: menunggu pembayaran, berhasil, pembayaran kedaluwarsa/gagal, dibatalkan, refund diproses, atau direfund.

**Acceptance criteria:**
- Halaman sukses tidak ditampilkan sebagai tiket sah hanya karena pengguna kembali dari aplikasi e-wallet.
- Status akhir berasal dari sistem setelah verifikasi pembayaran.
- Saat menunggu pembayaran, peserta melihat sisa waktu pembayaran dan dapat membatalkan pembayaran.
- Peserta dapat membuat percobaan pembayaran baru untuk order yang masih eligible tanpa membuat pendaftaran duplikat.
- Percobaan baru membutuhkan kuota tersedia dan mengambil reservasi baru secara atomic. Jika kuota sudah habis, sistem menolak dan menjelaskannya.
- Satu order hanya memiliki satu payment aktif pada satu waktu.

**REG-003 — Pembatalan pendaftaran event gratis [P1]**

Peserta dapat membatalkan sendiri pendaftaran event gratis melalui halaman tiket. Fitur ini P1; pada **P0**, owner/admin dapat membatalkan pendaftaran gratis atas permintaan peserta agar kuotanya tersedia kembali.

**Acceptance criteria:**
- Pembatalan oleh peserta hanya dapat dilakukan sebelum event mulai dan sebelum check-in, dengan dialog konfirmasi.
- Setelah dibatalkan, tiket menjadi tidak berlaku dan kuota dibebaskan satu kali.
- Peserta tidak lagi menerima pengingat untuk event tersebut.
- Pembatalan oleh owner/admin dicatat dalam audit log.
- Pembatalan event berbayar mengikuti kebijakan refund pada PAY-003.

### 8.4 Pembayaran lokal

**PAY-001 — Checkout QRIS dan e-wallet [P0]**

Peserta dapat memilih metode yang tersedia dan melihat total pembayaran sebelum melanjutkan. Pada demo, checkout menggunakan sandbox PSP sehingga QRIS dan e-wallet tampil seperti alur sebenarnya, tetapi tidak ada uang sungguhan yang berpindah.

**Acceptance criteria:**
- QRIS menampilkan QR, nominal, batas waktu, dan status pembayaran.
- E-wallet menggunakan redirect/deep link resmi yang disediakan PSP dan memiliki fallback web bila tersedia.
- Peserta hanya membayar harga tiket. Checkout menampilkan harga tiket dan total dengan nominal yang sama, tanpa tambahan biaya platform maupun biaya PSP.
- Halaman checkout dan status pembayaran menandai bahwa transaksi adalah mode demo/sandbox.
- Saat peserta mulai membayar, sistem membuat order dan memesan 1 kuota sebelum atau bersamaan dengan pembuatan payment di PSP. Reservasi berlaku sampai waktu kedaluwarsa QRIS/e-wallet dari PSP, dan waktu tersebut disimpan pada order.
- Jika sistem gagal membuat payment di PSP, reservasi dilepas dan peserta dapat mencoba lagi.
- Jika pembayaran kedaluwarsa atau peserta membatalkan pembayaran, kuota dilepas.
- Return dari aplikasi e-wallet membawa peserta kembali ke halaman status, bukan langsung menyatakan pembayaran berhasil.
- Event gratis tidak membuka checkout pembayaran.

**PAY-002 — Pemrosesan status pembayaran [P0]**

Server memproses webhook terverifikasi secara idempotent dan menyediakan pemeriksaan status server-to-server bila diperlukan.

**Acceptance criteria:**
- Webhook yang sama diproses berulang tanpa menggandakan tiket, mengubah kuota dua kali, atau mengubah laporan dua kali.
- Webhook out-of-order tidak mengubah status final menjadi `pending`.
- Signature tidak valid ditolak dan dicatat tanpa data rahasia berlebihan.
- Server memeriksa kecocokan ID order, nominal, dan mata uang sebelum menerbitkan tiket.
- Pembayaran sah yang diterima selama reservasi aktif mengubah reservasi menjadi tiket valid satu kali.
- Pembayaran yang kedaluwarsa atau dibatalkan oleh peserta melepas kuota dan tidak langsung menghasilkan tiket.
- Reservasi tetap dilepas ketika waktu kedaluwarsa lewat meskipun webhook kedaluwarsa dari PSP tidak diterima. Batas waktu diperiksa oleh proses terjadwal dan saat ada pendaftaran baru yang membutuhkan kuota.
- Jika PSP melaporkan pembayaran sah setelah reservasi dilepas karena kedaluwarsa atau dibatalkan:
  - Jika event masih aktif dan masih ada kuota, serta email peserta belum memiliki pendaftaran aktif lain, sistem mengambil 1 kuota secara atomic dan menerbitkan satu tiket.
  - Jika kuota sudah terambil semua, event dibatalkan/selesai, atau email peserta sudah memiliki pendaftaran aktif lain, order dimasukkan ke antrean rekonsiliasi dan sistem melakukan refund otomatis sebesar 100% dari nominal yang dibayar. Tiket tidak diterbitkan atau tetap tidak berlaku.
- Pembayaran kedua yang sah untuk order yang sudah dibayar juga masuk rekonsiliasi dan direfund otomatis tanpa menerbitkan tiket tambahan.
- Refund otomatis bersifat idempotent. Jika refund otomatis gagal, order tetap berada di antrean rekonsiliasi dengan status gagal dan dapat dicoba ulang oleh owner/finance.

**PAY-003 — Refund penuh [P0]**

Owner/finance dapat meminta refund penuh dengan alasan dan konfirmasi eksplisit. Tidak ada tombol refund mandiri bagi peserta pada MVP.

**Acceptance criteria:**
- Peserta selalu menerima kembali 100% dari nominal yang dibayarnya.
- Jika event dibatalkan organizer, semua order berbayar wajib direfund penuh.
- Jika peserta ingin membatalkan sendiri, peserta menghubungi organizer melalui kontak pada halaman event. Owner/finance kemudian memproses refund. Refund atas permintaan peserta hanya dapat dilakukan paling lambat 24 jam sebelum event mulai.
- Batas akhir seluruh pemrosesan refund adalah 7 hari setelah event selesai, termasuk refund karena event dibatalkan dan percobaan ulang refund yang gagal. Batas ini perlu disesuaikan jika PSP yang dipilih memiliki batas refund yang lebih pendek; gunakan batas yang paling awal.
- Refund melewati batas waktu ditolak oleh sistem dengan penjelasan batas yang berlaku.
- Biaya platform dibatalkan untuk order yang direfund; platform tidak mengambil biaya dari order tersebut.
- Biaya PSP untuk transaksi yang direfund ditanggung organizer dan dicatat sebagai pengurang dana organizer.
- Owner/finance menyelesaikan verifikasi ulang email sebelum refund dikirim ke PSP.
- Sistem menampilkan order, peserta, nominal, dan konsekuensi refund sebelum konfirmasi.
- Refund tidak dapat diminta melebihi jumlah yang dapat direfund, dan dua permintaan refund bersamaan tidak menghasilkan refund ganda.
- Status `pending`, `succeeded`, atau `failed` mengikuti hasil PSP dan dapat diaudit.
- Saat refund diajukan, tiket langsung dinonaktifkan untuk check-in agar tidak dapat digunakan selama refund diproses. Kuota dibebaskan setelah refund berhasil.
- Jika refund gagal dan event masih aktif, tiket dapat tetap ditahan sampai owner/finance mencoba ulang refund; sistem menampilkan tiket tersebut sebagai perlu tindakan. Perubahan validitas tiket tercatat dalam audit log.
- Partial refund tidak tersedia pada UI MVP.

**PAY-004 — Rekonsiliasi dan laporan [P0]**

Finance dapat melihat daftar transaksi dan mengekspor CSV.

**Acceptance criteria:**
- Laporan memisahkan penjualan kotor, refund, biaya PSP, biaya platform, dan estimasi dana bersih.
- Laporan ditandai sebagai data sandbox dan menjelaskan bahwa biaya platform hanya dihitung, tidak benar-benar dipungut.
- Transaksi yang membutuhkan perhatian, termasuk pembayaran terlambat dan refund otomatis atau refund gagal, memiliki status jelas untuk operations beserta alasan dan tindakan berikutnya.
- Nilai laporan dapat ditelusuri ke order/payment terkait.
- Transaksi yang direfund otomatis karena pembayaran terlambat dicatat sebagai pembayaran masuk dan refund, tanpa dihitung sebagai tiket valid atau pendaftar.
- Perbedaan antara data sistem dan status PSP tidak disamarkan sebagai penjualan atau pendapatan platform.
- Ekspor CSV mengikuti aturan keamanan yang sama dengan DASH-003.

### 8.5 WhatsApp automation dan email fallback

**WA-001 — Pengelolaan persetujuan [P0]**

Sistem mencatat opt-in/opt-out, sumber, waktu, dan tujuan penggunaan nomor.

**Acceptance criteria:**
- Peserta yang tidak memberikan opt-in tetap dapat menyelesaikan pendaftaran dan menerima tiket melalui email.
- Perubahan opt-out menghentikan pesan non-transaksional berikutnya sesuai kebijakan provider dan persetujuan pengguna.
- Nomor tidak digunakan untuk promosi hanya karena peserta memberikan persetujuan untuk informasi event.

**WA-002 — Konfirmasi pembayaran/registrasi [P0]**

Setelah tiket diterbitkan, sistem mengirim template konfirmasi kepada peserta yang memberikan opt-in.

**Acceptance criteria:**
- Template memuat nama event, jadwal, dan tautan aman ke tiket.
- Worker retry tidak menghasilkan pesan logis duplikat.
- Kegagalan WhatsApp tidak mengubah status tiket atau pembayaran.
- Email konfirmasi tetap dikirim terlepas dari status pengiriman WhatsApp.

**WA-003 — Pengingat event [P0]**

Admin dapat mengaktifkan satu pengingat terjadwal per event dan memilih waktu pengiriman.

**Acceptance criteria:**
- Admin melihat perkiraan jumlah penerima dan waktu/zona waktu sebelum menjadwalkan.
- Perubahan jadwal automation membatalkan job lama agar tidak mengirim dua pengingat.
- Pengingat tidak dikirim setelah event dibatalkan atau setelah waktu yang sudah tidak relevan.
- Pengingat WhatsApp hanya dikirim kepada peserta eligible yang memiliki opt-in sesuai kebijakan.
- Pengingat hanya dikirim kepada pemegang tiket valid; tiket yang dibatalkan atau direfund tidak mendapat pengingat.
- Untuk event online, pengingat memuat tautan pertemuan terbaru.
- Untuk event online, pemegang tiket valid yang tidak memberikan opt-in WhatsApp, atau yang pengiriman WhatsApp-nya gagal, menerima pengingat melalui email.
- Pada demo, admin dapat memicu pengingat melalui tombol uji khusus demo; pemicu ini tetap mengikuti aturan yang mencegah pengiriman duplikat.

**WA-004 — Perubahan dan pembatalan event [P0]**

Admin dapat mengirim informasi perubahan waktu/lokasi atau pembatalan menggunakan template yang disetujui.

**Acceptance criteria:**
- Sistem menampilkan pratinjau variabel dan jumlah penerima sebelum pengiriman.
- Pengiriman massal berjalan asynchronous dan memiliki ringkasan sukses/gagal.
- Peserta yang tidak menggunakan WhatsApp menerima informasi perubahan atau pembatalan melalui email.
- Tautan pertemuan baru hanya dikirim kepada pemegang tiket valid melalui kanal pribadi.
- Pesan tidak menyatakan refund selesai jika refund masih diproses.

**WA-005 — Log pengiriman [P0 / P1]**

Pada P0, admin dapat melihat jumlah pesan gagal per event. Pada P1, admin dapat melihat status detail `queued`, `sent`, `delivered`, `read`, atau `failed` sejauh disediakan provider.

**Acceptance criteria:**
- **P0:** Admin melihat jumlah pesan gagal, dibedakan antara WhatsApp dan email jika memungkinkan. Sistem tetap menyimpan data minimum yang dibutuhkan untuk retry dan mencegah duplikasi.
- **P1:** Admin dapat memfilter pesan gagal dan melihat alasan yang aman untuk ditampilkan.
- Pesan simulasi ditandai sebagai simulasi dan tidak dilaporkan sebagai pesan yang benar-benar diterima peserta.
- `read` tidak diperlakukan sebagai status yang dijamin tersedia.
- Data log dibatasi agar tidak memperlihatkan seluruh isi pesan atau data pribadi kepada role yang tidak berhak.

### 8.6 Check-in

**CHK-001 — Scan QR melalui PWA [P0]**

Staff memilih event yang ditugaskan dan mengaktifkan kamera untuk memindai tiket.

**Acceptance criteria:**
- Hasil ditampilkan sebagai `valid`, `already_checked_in`, `invalid`, `cancelled`, atau `wrong_event`.
- Hasil tidak hanya dibedakan melalui warna; terdapat teks yang jelas.
- Untuk verifikasi, check-in staff hanya melihat nama peserta dan tipe tiket, selain status hasil check-in. Email, nomor WhatsApp, dan informasi pembayaran tidak dikirim server ke UI check-in staff.
- Tiket valid pertama kali menghasilkan satu catatan check-in dan menambah hitungan hadir satu kali.
- Pemindaian ulang menampilkan waktu check-in pertama tanpa menambah hitungan.
- Dua permintaan bersamaan untuk tiket yang sama tetap menghasilkan maksimal satu check-in.
- UI tidak menampilkan sukses ketika perangkat sedang offline atau server belum mengonfirmasi.

**CHK-002 — Check-in manual [P0]**

Jika kamera atau QR bermasalah, staff dapat memasukkan kode tiket secara manual.

**Acceptance criteria:**
- Validasi manual menggunakan aturan yang sama dengan QR.
- Data verifikasi yang ditampilkan sama dengan CHK-001, yaitu hanya nama peserta dan tipe tiket.
- Pencarian umum data peserta tidak tersedia di luar event yang ditugaskan.
- Hasil manual tetap tercatat dalam audit log bersama identitas staff.

**CHK-003 — Ringkasan kehadiran [P0]**

Admin dan staff yang berwenang dapat melihat jumlah tiket valid, hadir, dan belum hadir.

**Acceptance criteria:**
- Hitungan sesuai dengan catatan check-in server.
- Daftar dapat diekspor oleh admin untuk kebutuhan operasional melalui DASH-003; check-in staff tidak dapat mengekspor daftar tersebut dari aplikasi.
- Tiket batal/refund tidak dihitung sebagai tiket valid.

### 8.7 Dashboard komunitas lintas event

**DASH-001 — Ringkasan komunitas [P0]**

Owner, admin, dan finance sesuai izin dapat memilih periode dan melihat:

- Jumlah event published.
- Jumlah pendaftar dan peserta unik.
- Tiket berbayar terjual.
- Penjualan kotor, refund, dan penjualan bersih.
- Biaya platform dan estimasi dana bersih organizer.
- Jumlah check-in dan attendance rate.
- Jumlah serta persentase returning attendees.

**Acceptance criteria:**
- Setiap metrik memiliki tooltip/definisi.
- Filter periode menggunakan tanggal mulai event kecuali dinyatakan lain.
- Data menampilkan waktu pembaruan terakhir.
- Data kosong ditampilkan sebagai nol atau “belum ada data” sesuai konteks, bukan grafik yang menyesatkan.

**DASH-002 — Tabel perbandingan event [P1]**

Organizer dapat membandingkan event berdasarkan pendaftar, pendapatan, check-in, attendance rate, dan returning attendees.

**Acceptance criteria:**
- Tabel dapat diurutkan dan difilter berdasarkan periode.
- Event gratis tidak dihitung sebagai event dengan pendapatan nol yang menurunkan rata-rata pendapatan event berbayar tanpa penjelasan.
- Nilai total dapat direkonsiliasi dengan detail transaksi dan definisi metrik.

**DASH-003 — Ekspor [P0 / P1]**

Owner/admin dapat mengekspor daftar peserta dalam CSV (**P0**). Daftar ini juga menjadi cadangan untuk check-in manual jika internet di venue terputus. Ekspor ringkasan dashboard adalah **P1**.

**Acceptance criteria:**
- Ekspor mengikuti filter dan hak akses pengguna.
- CSV daftar peserta untuk cadangan check-in memuat nama peserta, tipe tiket, kode tiket, dan status check-in, beserta status validitas tiket. File ini tidak memuat tautan aman halaman tiket.
- Sebelum mengunduh, sistem mengingatkan bahwa file berisi data pribadi dan harus dihapus setelah tidak diperlukan.
- Kolom memiliki nama serta zona waktu yang jelas.
- Formula-like input pada nilai CSV dinetralkan untuk mengurangi risiko spreadsheet formula injection.

### 8.8 Integrasi provider, demo, dan self-hosting

**INT-001 — Adapter provider yang dapat ditukar [P0]**

Pembayaran, WhatsApp, dan email dihubungkan melalui adapter interface. Logika bisnis seperti reservasi kuota, penerbitan tiket, refund, dan persetujuan peserta tidak bergantung pada satu provider.

**Acceptance criteria:**
- Adapter pembayaran mencakup pembuatan payment QRIS/e-wallet, pembatalan payment jika didukung, pemeriksaan status, verifikasi webhook, dan refund penuh. Setiap adapter mengubah status khas provider menjadi status internal yang konsisten.
- Adapter WhatsApp mencakup pengiriman template pesan dan penerimaan status pengiriman sejauh tersedia.
- Provider aktif dipilih melalui konfigurasi environment tanpa mengubah kode logika bisnis.
- Tersedia provider WhatsApp **simulasi** yang mencatat pesan tanpa mengirimkannya. Provider ini menjadi default untuk pengembangan lokal dan demo publik.
- Tersedia adapter Meta WhatsApp Cloud API untuk demo langsung menggunakan nomor tes Meta, dengan pengiriman terbatas pada nomor penerima yang didaftarkan.
- Orang yang melakukan self-host dapat memasang kredensial production milik sendiri dan menambahkan adapter baru dengan mengikuti dokumentasi. Dokumentasi menjelaskan perbedaan sandbox dan production.
- Email menggunakan provider pada paket gratis, misalnya Resend free. Untuk pengembangan lokal, tersedia cara membaca email tanpa mengirimnya, misalnya mail catcher pada docker-compose.
- Seluruh kredensial dibaca dari environment atau penyimpanan terenkripsi. Repository hanya memuat contoh konfigurasi tanpa nilai rahasia.
- Rincian interface dan pilihan implementasi ditulis dalam ADR-001.

**DEMO-001 — Data contoh dan login demo [P0]**

Demo publik menyediakan data contoh dan tombol **Masuk sebagai demo organizer**.

**Acceptance criteria:**
- Satu klik pada tombol tersebut membuka dashboard komunitas demo tanpa meminta email.
- Data contoh berupa data fiktif: komunitas, event mendatang dan lampau, event gratis dan berbayar, tiket, transaksi, refund, check-in, serta peserta yang kembali.
- Data contoh dapat dibuat ulang dengan satu perintah seed. Pemilik proyek dapat mereset data demo; jadwal reset otomatis diputuskan pada bagian 16.
- Akun demo hanya dapat mengakses komunitas demo dan tidak dapat membaca data komunitas lain.
- Akun demo tidak dapat mengganti kredensial pembayaran platform, mengirim email atau WhatsApp sungguhan kepada pihak lain, atau mengubah konfigurasi global. Verifikasi ulang untuk aksi sensitif pada komunitas demo menggunakan simulasi yang jelas; akun demo tetap tidak boleh melakukan aksi di luar komunitas demo.
- Email dan WhatsApp yang berasal dari komunitas demo secara default masuk ke provider simulasi, agar batas paket gratis tidak cepat habis dan demo tidak dipakai untuk spam.
- Cara pengunjung mencoba alur peserta pada demo dijelaskan di halaman demo, termasuk cara melihat tiket dan mensimulasikan pembayaran sandbox.
- Seluruh halaman demo publik menampilkan penanda bahwa aplikasi adalah demo dan tidak menerima uang sungguhan.

## 9. Aturan Bisnis dan Definisi Metrik

### Reservasi kuota

- Reservasi 1 kuota dibuat ketika peserta mulai membayar.
- Reservasi berlangsung sampai batas waktu pembayaran QRIS atau e-wallet yang diberikan PSP. Sistem mengikuti batas waktu tersebut dan tidak membuat batas waktu yang berbeda.
- Reservasi berakhir dengan salah satu hasil berikut:
  - Pembayaran sah: reservasi menjadi tiket valid.
  - Pembayaran kedaluwarsa, gagal secara final, atau dibatalkan peserta: kuota kembali tersedia.
- Kegagalan sementara yang masih memungkinkan pembayaran pada payment yang sama tidak melepas kuota sebelum batas waktu PSP.
- Pelepasan kuota hanya terjadi satu kali untuk setiap reservasi.
- Pembayaran sah yang masuk setelah reservasi dilepas ditangani sesuai PAY-002.

### Biaya platform MVP

- Event gratis: Rp0 biaya platform. Organizer tidak membayar biaya untuk membuat event gratis, dan peserta tidak membayar apa pun.
- Event berbayar: biaya platform **5% dari harga tiket**, ditanggung oleh **organizer**.
- Peserta membayar harga tiket saja.
- Biaya platform dibulatkan **ke atas** ke rupiah terdekat untuk setiap order. Jika hasil perkalian sudah berupa rupiah bulat, nilainya tidak ditambah.
- Contoh: tiket Rp12.345 menghasilkan biaya platform 5% × Rp12.345 = Rp617,25, sehingga menjadi **Rp618**. Peserta membayar Rp12.345; organizer menerima Rp11.727 dikurangi biaya PSP.
- Estimasi dana bersih organizer = harga tiket − biaya platform − biaya PSP.
- Biaya PSP juga ditanggung organizer, ditampilkan terpisah, dan tidak diakui sebagai pendapatan platform. Jika sandbox tidak mengembalikan nilai biaya PSP, laporan mencatatnya sebagai Rp0 dengan keterangan bahwa biaya PSP tidak tersedia dari sandbox.
- Biaya platform dan aturan biaya disimpan sebagai snapshot pada setiap order.
- Pada MVP, biaya platform hanya dihitung dan ditampilkan dalam pratinjau event serta laporan. Tidak ada uang yang benar-benar dipungut atau dipindahkan.
- Biaya langganan Pro tidak diaktifkan pada MVP.
- Penggunaan WhatsApp dan email selama demo dibatasi sesuai batas paket gratis. Demo publik memakai provider simulasi WhatsApp sebagai default.

### Kebijakan refund dan pembebasan kuota

- Peserta yang direfund selalu menerima 100% dari nominal yang dibayar.
- Kondisi refund:
  - Organizer membatalkan event: seluruh order berbayar wajib direfund penuh.
  - Peserta meminta pembatalan: peserta menghubungi organizer, lalu owner/finance memprosesnya paling lambat 24 jam sebelum event mulai.
  - Pembayaran terlambat tanpa kuota atau kondisi lain pada PAY-002: sistem melakukan refund otomatis.
- Seluruh refund diproses paling lambat 7 hari setelah event selesai, atau lebih awal jika batas refund PSP lebih pendek.
- Biaya platform dibatalkan untuk refund yang berhasil.
- Biaya PSP tetap ditanggung organizer. Dengan demikian, estimasi dana bersih organizer untuk order yang direfund adalah negatif sebesar biaya PSP tersebut.
- Kuota dibebaskan ketika pembayaran kedaluwarsa atau dibatalkan peserta, ketika pendaftaran gratis dibatalkan, atau ketika refund berhasil.
- Kuota event yang dibatalkan tidak dibuka kembali untuk pendaftaran.

### Definisi dashboard

| Metrik | Definisi MVP |
| --- | --- |
| Pendaftar | Registrasi valid pada periode terpilih; order pending yang belum menjadi registrasi valid tidak dihitung. Registrasi yang dibatalkan atau direfund tidak dihitung. |
| Peserta unik | Jumlah orang berbeda berdasarkan email yang telah dinormalisasi, dihitung terpisah dalam setiap komunitas dan pada periode terpilih. |
| Penjualan kotor | Nilai tiket dari pembayaran yang sah untuk registrasi yang menerbitkan tiket, sebelum refund dan biaya. Pembayaran terlambat atau pembayaran ganda yang direfund otomatis ditampilkan terpisah pada laporan rekonsiliasi. |
| Penjualan bersih | Penjualan kotor dikurangi refund tiket; biaya ditampilkan terpisah. |
| Estimasi dana bersih | Penjualan bersih dikurangi biaya platform yang berlaku dan biaya PSP, sesuai aturan refund. |
| Attendance rate | Tiket valid yang sudah check-in dibagi seluruh tiket valid untuk event yang telah berlangsung. |
| Returning attendee | Peserta yang memiliki registrasi valid pada event lebih awal dalam komunitas yang sama. Dasarnya adalah registrasi, bukan kehadiran. Registrasi yang dibatalkan, direfund, kedaluwarsa, atau masih pending tidak dihitung. |
| Returning rate | Returning attendees dibagi peserta unik pada periode terpilih. |

Peserta dianggap orang yang sama jika email yang telah dinormalisasi sama dalam komunitas yang sama. Nama dan nomor WhatsApp tidak digunakan untuk menggabungkan peserta. Cara penyimpanan identitas ini dijelaskan dalam ADR-001.

Event lebih awal ditentukan dari waktu mulai event, dan event tersebut boleh berada di luar periode filter. Setiap peserta dihitung paling banyak satu kali sebagai returning attendee dalam satu periode. Jika registrasi sebelumnya kemudian direfund atau dibatalkan, metrik dihitung ulang. Karena peserta dapat menggunakan email berbeda pada event lain, returning attendee untuk guest ditandai sebagai estimasi dalam dokumentasi metrik.

## 10. Alur Pengguna Kritis

### A. Organizer membuat event berbayar

1. Owner login dengan magic link email, membuat komunitas, dan memilih pembayaran sandbox platform atau menghubungkan kredensial sandbox sendiri.
2. Owner mengundang admin/finance/check-in staff sesuai kebutuhan.
3. Admin membuat event, zona waktu, lokasi atau tautan pertemuan, dan tiket.
4. Admin melihat pratinjau halaman serta rincian harga, biaya platform, dan estimasi dana bersih.
5. Admin menerbitkan event dan membagikan URL.
6. Admin mengaktifkan pengingat WhatsApp bila diperlukan.

### B. Peserta membeli tiket

1. Peserta membuka event dari tautan yang dibagikan organizer dan memilih tiket.
2. Peserta mengisi data dan memilih opt-in WhatsApp secara sukarela.
3. Peserta memilih QRIS atau e-wallet dan menyetujui total yang sama dengan harga tiket.
4. Sistem membuat order/payment `pending` dan menahan 1 kuota sampai batas waktu pembayaran PSP.
5. Peserta menyelesaikan pembayaran sandbox pada kanal yang dipilih.
6. Server memverifikasi pembayaran dan menerbitkan tiket secara idempotent.
7. Peserta melihat tiket, menerima email, dan menerima WhatsApp jika memiliki opt-in. Untuk event online, halaman tiket memuat tautan pertemuan.
8. Jika pembayaran kedaluwarsa, gagal, atau dibatalkan peserta, kuota dilepas. Peserta dapat mencoba lagi tanpa mengulang seluruh registrasi selama kuota masih tersedia.

### C. Staff melakukan check-in

1. Staff login dengan magic link email dan memilih event yang ditugaskan.
2. Staff memindai QR atau memasukkan kode manual.
3. Server memvalidasi tiket secara atomic.
4. Staff melihat status yang jelas, nama peserta, dan tipe tiket; check-in sukses hanya setelah konfirmasi server.
5. Hitungan hadir diperbarui tanpa duplikasi.

### D. Event dibatalkan

1. Owner/admin memilih pembatalan dan membaca ringkasan dampak, termasuk kewajiban refund seluruh order berbayar.
2. Sistem menutup registrasi, melepas reservasi pending, dan mencabut validitas tiket.
3. Sistem memulai refund penuh 100% untuk semua order berbayar.
4. Sistem memproses refund dan notifikasi secara terpisah agar kegagalan salah satunya dapat ditangani.
5. Organizer memantau daftar refund/pesan yang gagal dan menindaklanjutinya.

### E. Peserta meminta pembatalan

1. Untuk event berbayar, peserta menghubungi organizer paling lambat 24 jam sebelum event mulai.
2. Owner/finance membuka transaksi, meninjau nominal, melakukan verifikasi ulang email, dan mengonfirmasi refund.
3. Peserta menerima kembali 100% pembayaran; biaya platform dibatalkan dan biaya PSP ditanggung organizer.
4. Untuk event gratis, pada P0 peserta meminta owner/admin membatalkan pendaftaran; pada P1 peserta dapat membatalkan sendiri dari halaman tiket.

### F. Pengunjung mencoba demo publik

1. Pengunjung membuka demo dan menekan **Masuk sebagai demo organizer**.
2. Pengunjung melihat komunitas dan event contoh, lalu dapat membuat atau membagikan event.
3. Pengunjung mencoba pendaftaran peserta, pembayaran sandbox, notifikasi simulasi, check-in, dashboard, dan refund.
4. Data demo dapat direset ke kondisi awal oleh pemilik proyek.

## 11. Kebutuhan Nonfungsional

### Lokalisasi dan aksesibilitas

- Seluruh copy utama menggunakan Bahasa Indonesia yang ringkas dan tidak ambigu.
- Nominal menggunakan format lokal, misalnya `Rp50.000`, tanpa desimal.
- Jadwal selalu menampilkan zona waktu event secara eksplisit.
- PWA responsif pada perangkat mobile dan desktop yang masih didukung.
- Target aksesibilitas adalah **WCAG 2.1 AA**.
- Form memiliki label, pesan error spesifik, navigasi keyboard, dan kontras yang memadai.
- Status check-in dan pembayaran tidak bergantung pada warna saja.

### Performa dan keandalan

- Target respons check-in server p95 di bawah 2 detik pada beban pengujian demo, tidak termasuk keterlambatan kamera/perangkat. Beban pengujian dicatat dalam README atau ADR-001.
- Target penerbitan tiket p95 di bawah 1 menit setelah webhook pembayaran sah diterima sistem.
- Target keterlambatan pembaruan dashboard p95 di bawah 5 menit pada kondisi operasional normal.
- Kegagalan PSP, WhatsApp, email, atau analytics diisolasi dari transaksi yang tidak bergantung padanya.
- Retry memakai batas percobaan, backoff, dan dead-letter handling; tidak ada retry tanpa batas.

### Keamanan dan privasi

- TLS untuk seluruh koneksi publik. Secret dikelola melalui environment variables terlindungi pada hosting atau secret manager, dan tidak disimpan dalam repository.
- Otorisasi komunitas dan role diuji pada setiap resource sensitif.
- Audit log untuk perubahan pengaturan pembayaran, role, refund, pembatalan, dan check-in.
- Rate limiting untuk registrasi, login, kirim ulang tiket, login demo, dan endpoint publik lainnya.
- Data pribadi, token tiket, magic link, signature, dan credential tidak dicatat secara berlebihan pada log/analytics. Provider WhatsApp simulasi mencatat jenis pesan dan data yang disamarkan; isi simulasi yang memuat tautan hanya dapat dilihat dalam lingkungan lokal atau pratinjau demo dengan data fiktif.
- Syarat penggunaan demo, kebijakan privasi, kebijakan refund, dan dasar persetujuan WhatsApp tersedia dalam bentuk singkat sebelum demo publik.
- Demo publik meminta pengunjung menggunakan data fiktif. Pengunjung dapat menghapus data pribadinya dengan menghubungi pemilik proyek; pemilik proyek menetapkan masa retensi dan penghapusan data demo dengan tetap memperhatikan UU PDP.
- Repository menyediakan cara melaporkan masalah keamanan.

### Observability dan operasional

Monitoring dan pencatatan minimum tersedia untuk:

- Webhook gagal atau signature tidak valid.
- Payment lama berstatus `pending`.
- Perbedaan hasil rekonsiliasi.
- Antrean dan dead-letter job.
- Kegagalan penerbitan tiket.
- Kegagalan WhatsApp/email dan penggunaan yang mendekati batas paket gratis.
- Keterlambatan proses yang memperbarui data dashboard.
- Error rate dan ketersediaan aplikasi.

Monitoring menggunakan fasilitas gratis dari hosting atau log aplikasi; pemantauan tidak harus berupa alert 24 jam. Pemilik proyek memiliki runbook singkat untuk pembayaran tanpa tiket, tiket tanpa konfirmasi pesan, refund gagal, webhook terlambat, outage PSP/WhatsApp, database yang dijeda, batas paket gratis tercapai, dan reset data demo.

Pemilik proyek dapat membuat backup manual database dan telah mencoba pemulihan data demo melalui migration dan seed.

## 12. Instrumentasi Produk

Catat event berikut tanpa memasukkan nama, email, nomor telepon, isi pesan, atau token tiket ke analytics:

- `community_created`
- `organizer_payment_onboarding_completed`
- `event_created`
- `event_published`
- `registration_started`
- `registration_completed`
- `payment_created`
- `payment_paid`
- `payment_failed`
- `payment_expired`
- `payment_cancelled`
- `ticket_issued`
- `ticket_resent`
- `registration_cancelled`
- `whatsapp_opted_in`
- `whatsapp_message_sent`
- `whatsapp_message_delivered`
- `whatsapp_message_failed`
- `checkin_completed`
- `refund_requested`
- `refund_completed`
- `dashboard_viewed`
- `csv_exported`
- `demo_login`

Setiap event membawa timestamp, ID internal/pseudonim komunitas atau event yang sesuai, dan properti non-PII yang dibutuhkan untuk funnel. Dashboard operasional transaksi tetap menggunakan data sistem, bukan analytics pihak ketiga. Instrumentasi dapat disimpan pada database atau log aplikasi sendiri tanpa layanan analytics berbayar; onboarding pembayaran pada versi ini berarti aktivasi pembayaran sandbox.

## 13. Dependensi dan Risiko

| Dependensi/risiko | Dampak | Mitigasi MVP |
| --- | --- | --- |
| Batas paket gratis hosting, email, atau database tercapai | Email login/tiket gagal terkirim atau demo berhenti sementara. | Rate limiting, gunakan simulasi untuk komunitas demo, tampilkan jumlah kegagalan, dan catat batas penggunaan pada runbook. |
| Email gratis tidak dapat mengirim ke semua penerima tanpa domain terverifikasi | Magic link dan tiket tidak diterima pengunjung. | Verifikasi kemampuan provider email sebelum memilihnya; sediakan login demo dan mail catcher lokal. Pertimbangkan domain `.my.id` jika diperlukan. |
| Supabase free menjeda proyek setelah 1 minggu tidak aktif | Demo publik tidak dapat dibuka saat dilihat pengunjung. | Tambahkan runbook untuk mengaktifkan kembali database serta perintah migration dan seed untuk memulihkan demo. Periksa demo sebelum membagikan tautan. |
| Perilaku sandbox berbeda dari production | Alur sukses di sandbox dapat berbeda pada waktu kedaluwarsa, biaya PSP, metode pembayaran, atau refund. | Dokumentasikan perbedaan yang diketahui, gunakan adapter interface, dan uji juga dengan event webhook buatan pada automated test. |
| Hosting gratis membatasi worker dan proses terjadwal | Pengingat atau pelepasan kuota terlambat. | Pilih mekanisme worker/scheduler yang sesuai paket gratis; periksa kedaluwarsa juga saat pendaftaran baru dan penerbitan tiket. |
| Webhook sulit dikirim ke lingkungan lokal | Developer self-host kesulitan menguji pembayaran. | Jelaskan cara meneruskan webhook ke lokal dalam README dan sediakan adapter pengujian untuk automated test. |
| Akun demo publik disalahgunakan | Data demo rusak, spam, atau akses tidak sah. | Pisahkan komunitas demo, batasi izin akun demo, gunakan data fiktif, terapkan rate limiting, dan sediakan reset data. |
| Template WhatsApp ditolak atau nomor tes terbatas | Pengiriman WhatsApp langsung hanya dapat dicoba ke beberapa nomor. | Gunakan provider simulasi sebagai jalur utama demo, daftar nomor tes lebih awal, dan sediakan email sebagai fallback. |
| Internet venue buruk | Check-in online terhambat. | Uji pada kondisi jaringan terbatas, sediakan input manual, dan siapkan daftar peserta cetak/CSV sebagai contingency; offline app tetap di luar MVP. |
| QR atau tautan tiket diteruskan ke orang lain | Risiko penggunaan tiket tidak sah atau kebocoran data peserta. | Satu kali check-in, tautan tiket kedaluwarsa 7 hari setelah event, data peserta terbatas untuk verifikasi staff, dan transfer tiket tidak didukung. |
| Pembayaran terlambat setelah kuota dilepas | Peserta membayar tetapi tidak mendapat tiket. | Rekonsiliasi dan refund otomatis sesuai PAY-002. |
| Identitas guest tidak konsisten | Returning attendee kurang akurat. | Cocokkan email ternormalisasi per komunitas, dokumentasikan metrik sebagai estimasi, jangan menggabungkan berdasarkan nama. |
| Penolakan email duplikat mengungkapkan pendaftaran | Orang lain dapat mengetahui bahwa suatu email terdaftar pada event. | Terapkan rate limiting pada registrasi, jangan tampilkan data pendaftaran sebelumnya, dan tetap gunakan pesan netral pada kirim ulang tiket. |
| Secret ikut terunggah ke repository publik | Kredensial disalahgunakan. | Gunakan `.env.example`, abaikan file environment di Git, dan aktifkan pemeriksaan secret. |
| Refund atau webhook terlambat | Organizer tidak mengetahui status sebenarnya. | Status pending yang jujur, monitoring, rekonsiliasi, dan runbook. |
| Scope bertambah, misalnya ke fitur konferensi atau kebutuhan production | Demo terlambat selesai karena dikerjakan oleh satu mahasiswa. | Kerjakan P0 terlebih dahulu, gunakan daftar prioritas dan non-goals, tunda fitur P1, group checkout, waitlist, coupon, multi-session, serta white-label. |

## 14. Tahapan Menuju MVP

Tahapan ini adalah urutan pengerjaan, bukan estimasi tanggal.

### M1 — Persiapan dan event gratis end-to-end

- Repository GitHub, lingkungan lokal dengan docker-compose atau setara, konfigurasi contoh, dan deployment awal ke hosting gratis.
- Login magic link, komunitas, role, event, tiket gratis, registrasi, tautan tiket, email, dan halaman peserta.
- Audit akses lintas komunitas.
- Instrumentasi awal.

### M2 — Pembayaran sandbox

- Adapter pembayaran dan pengaturan pembayaran sandbox, QRIS/e-wallet, reservasi kuota, status pembayaran, tiket berbayar, expiry/pembatalan/retry, perhitungan biaya, refund penuh, dan laporan.
- Pengujian webhook duplikat/out-of-order, perebutan kuota terakhir, pembayaran terlambat, dan penerbitan tiket konkuren.
- Rekonsiliasi serta runbook transaksi.

### M3 — WhatsApp automation

- Adapter WhatsApp dengan provider simulasi dan Meta WhatsApp Cloud API nomor tes.
- Opt-in/opt-out, konfirmasi, pengingat termasuk tautan event online, perubahan/pembatalan, jumlah pesan gagal, dan email fallback.
- Uji retry, duplikasi, dan template gagal.

### M4 — Check-in dan dashboard

- PWA scan/manual check-in, concurrency protection, dan ringkasan kehadiran.
- Dashboard komunitas, definisi metrik, waktu pembaruan data, dan ekspor CSV daftar peserta.

### M5 — Demo publik, dokumentasi, dan pengujian

- Data contoh, login demo, dan reset data demo.
- End-to-end test pada demo publik: event gratis dan event berbayar sandbox dari awal hingga check-in, serta refund penuh sandbox.
- Uji kinerja check-in sesuai beban demo dan pemeriksaan aksesibilitas WCAG 2.1 AA.
- Security review, pemeriksaan secret, monitoring, backup/restore, dan runbook.
- README, folder `docs/`, dan file lisensi dilengkapi.
- Setelah M5, fitur P1 dapat dikerjakan sesuai prioritas.

## 15. Kriteria Kelayakan Demo Publik

MVP tidak dirilis sebagai demo publik sebelum seluruh kondisi berikut terpenuhi:

1. Satu event gratis dan satu event berbayar berhasil dijalankan end-to-end pada demo publik.
2. Transaksi sandbox berhasil dibayar, menghasilkan satu tiket, dan berhasil direfund penuh.
3. Duplicate webhook, out-of-order webhook, perebutan kuota terakhir, pembayaran terlambat, retry worker, dan dua check-in bersamaan lulus automated test; automated test berjalan di CI.
4. Peserta yang menolak WhatsApp tetap mendapatkan tiket melalui email.
5. Pengingat dan notifikasi perubahan hanya terkirim kepada penerima eligible serta tidak duplikat setelah retry.
6. Pengujian akses membuktikan check-in staff, akun demo, dan anggota komunitas lain tidak dapat mengakses data yang tidak berhak.
7. Login magic link, sesi, verifikasi ulang aksi sensitif, masa berlaku tautan tiket, dan kirim ulang tiket berfungsi sesuai requirement.
8. Nilai dashboard sampel sama dengan hasil perhitungan dari transaksi sumber berdasarkan definisi metrik.
9. Data contoh dan tombol **Masuk sebagai demo organizer** tersedia.
10. Demo publik tidak menggunakan kredensial production dan menampilkan penanda mode demo.
11. Backup/restore atau pemulihan melalui migration dan seed, pencatatan error, serta runbook telah diuji.
12. Syarat penggunaan demo, privasi, refund, dan copy persetujuan WhatsApp tersedia.
13. README memuat petunjuk setup dan self-hosting dengan docker-compose atau setara; folder `docs/` memuat PRD dan ADR; repository memiliki file lisensi.
14. Tidak ada defect kritis yang diketahui pada pembayaran, kuota, tiket, refund, akses data, atau check-in.

Fitur P1 tidak menghalangi rilis demo publik.

## 16. Keputusan yang Harus Ditutup Sebelum/Dalam Pengembangan

| Keputusan | Usulan / pilihan | Batas waktu |
| --- | --- | --- |
| PSP sandbox | Pilih satu untuk MVP: Midtrans sandbox atau Xendit sandbox. Pertimbangkan dukungan QRIS, e-wallet, expiry, pembatalan payment, webhook, dan refund pada sandbox. | Sebelum M2 |
| Penyedia email | Resend free (100 email per hari) atau provider gratis lain; periksa kebutuhan verifikasi domain. | Sebelum M1 |
| Lisensi open source | MIT. | Sebelum M5 |
| Hosting dan database | Vercel Hobby dan Supabase free, atau kombinasi gratis lain. Tetapkan juga mekanisme worker dan scheduler. | Sebelum M1 |
| Domain demo | Subdomain gratis `vercel.app`; domain `.my.id` hanya jika diperlukan untuk email atau pemilik memilihnya. | Sebelum M5 |
| Konfigurasi WhatsApp | Provider simulasi sebagai default dan Meta WhatsApp Cloud API nomor tes untuk demo langsung. | Sebelum M3 |
| Kredensial sandbox pada demo publik | Izinkan organizer demo hanya memakai sandbox platform; tentukan apakah pengunjung publik boleh menyimpan kredensial sandbox sendiri. | Sebelum M2 |
| Reset data demo | Reset manual oleh pemilik proyek atau reset terjadwal; tentukan frekuensinya. | Sebelum M5 |
| Retensi data demo | Tentukan berapa lama data yang dibuat pengunjung disimpan dan cara menghapusnya. | Sebelum M5 |
| Nama produk | Pertahankan nama kerja Platform Event Komunitas atau pilih nama untuk repository. | Sebelum M5 |

Keputusan yang belum ditutup pada bagian ini merupakan **release blocker** jika memengaruhi fitur P0, keamanan, pengiriman pesan kepada pengguna demo, atau publikasi repository.

## 17. Jalur Menuju Production (di luar ruang lingkup)

Bagian ini mencatat kebutuhan jika suatu saat produk diluncurkan untuk komunitas sungguhan dengan uang sungguhan. Tidak ada item di sini yang menjadi syarat rilis demo.

- **Badan usaha:** menyiapkan badan usaha terdaftar, misalnya PT, jika disyaratkan oleh penyedia layanan.
- **PSP dan KYC:** memilih PSP production, menyelesaikan verifikasi bisnis, dan menjalankan KYC organizer serta pengaturan payout.
- **Settlement/split payment:** memilih model pembagian dana. Split payment dapat mahal; contohnya, Xendit xenPlatform dikenai USD 10.000 sekali bayar dan USD 7.500 per bulan mulai 1 Februari 2027. Menampung dana organizer di rekening platform lalu mentransfernya kepada organizer dapat menyentuh aturan izin pembayaran dari Bank Indonesia dan perlu diperiksa secara hukum terlebih dahulu. Alternatif lain adalah organizer menggunakan akun PSP sendiri dan platform menagih biaya secara terpisah.
- **WhatsApp:** memilih Meta WhatsApp Cloud API atau BSP, menyelesaikan verifikasi dan persetujuan template, serta menentukan siapa yang menanggung biaya. Tarif pesan utility diperkirakan sekitar Rp356,65 per pesan ditambah PPN 11%; BSP dapat mengenakan biaya tambahan.
- **Hosting dan email berbayar:** menggunakan paket yang mengizinkan penggunaan komersial, menyediakan backup, dan mendukung volume email serta pekerjaan terjadwal yang lebih tinggi.
- **Keamanan dan operasional:** menambahkan monitoring production, rencana insiden, dan dukungan pengguna.
- **Legal dan privasi:** menyusun syarat layanan, kebijakan privasi, kebijakan refund, dan proses retensi/penghapusan data yang sesuai dengan UU PDP.
- **Validasi produk:** menjalankan pilot terbatas dengan komunitas untuk menguji hipotesis produk pada bagian 1.
