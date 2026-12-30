# HANDOFF: Platform Event Komunitas Indonesia

> Foto kondisi proyek pada **2026-12-30**, berdasarkan `main` commit [`adfcf91`](https://github.com/FerdinandWangania/platform-event-komunitas-id/commit/adfcf91a08fb8a482119f2b03283bd59e0bc3a72) setelah PR #72 dan status PR #74 di GitHub. **Selalu cek GitHub lagi sebelum bekerja**, karena status dapat berubah. Perbarui file ini setiap kali pekerjaan berpindah tangan.

## 1. Ringkasan proyek

- Repository publik: [FerdinandWangania/platform-event-komunitas-id](https://github.com/FerdinandWangania/platform-event-komunitas-id), lisensi **MIT**. Branch utama: `main`.
- Platform bagi komunitas Indonesia untuk membuat event, menerima pendaftaran dan pembayaran lokal, mengirim email dan WhatsApp, melakukan check-in QR, serta melihat dashboard.
- Demo portofolio open source dengan biaya **Rp0**. Pembayaran hanya lewat **sandbox** PSP (payment service provider). Tidak ada uang sungguhan, KYC, split payment, settlement, atau payout.
- Pemilik dan satu-satunya pengambil keputusan: **Dinand Wangania**, mahasiswa Informatika dan developer solo. Ia masih baru dengan Next.js dan TypeScript. Berkomunikasilah dalam **Bahasa Indonesia** dengan penjelasan sederhana.
- Rencana: 16 sprint (Sprint 0–15), sekitar 32 minggu (rentang 30–42 minggu), 60 story P0, 232 story points. Fitur P1 ditunda sampai demo publik dirilis.

## 2. Status saat ini

**Sprint aktif: Sprint 0 — Setup proyek dan deployment awal.** 3 dari 5 story sudah closed (9 dari 15 SP). US-006 sudah di-merge lewat PR #72 dan berjalan di https://platform-event-komunitas-id.vercel.app (`/api/health` 200, database `up`), tetapi issue #7 masih open sampai checklist manual Supabase selesai dan ditutup Dinand. US-004 sedang direview di PR #74. Tracker P1: [issue #67](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/67). CI pada `main` hijau untuk commit di atas.

| Urutan | Issue | Status | PR |
| --- | --- | --- | --- |
| 1 | [US-001 #2](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/2): Repository Next.js, TypeScript, dan CI awal | Selesai (closed) | [PR #1](https://github.com/FerdinandWangania/platform-event-komunitas-id/pull/1) merged |
| 2 | [US-002 #3](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/3): Database PostgreSQL lokal dan migration Drizzle | Selesai (closed) | [PR #69](https://github.com/FerdinandWangania/platform-event-komunitas-id/pull/69) merged |
| 3 | [US-003 #4](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/4): Logging aman, audit log, dan rate limiting dasar | Selesai (closed) | [PR #70](https://github.com/FerdinandWangania/platform-event-komunitas-id/pull/70) merged |
| 4 | [US-006 #7](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/7): Deployment awal ke Vercel dan Supabase | Implementasi merged dan live; issue menunggu verifikasi manual lalu ditutup | [PR #72](https://github.com/FerdinandWangania/platform-event-komunitas-id/pull/72) merged |
| 5 | [US-004 #5](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/5): Adapter email lokal, Resend, dan simulasi | Siap review, belum merged | [PR #74](https://github.com/FerdinandWangania/platform-event-komunitas-id/pull/74) open |

Setelah Sprint 0, Sprint 1 berurutan: [US-005 #6](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/6) antrean job → [US-008 #9](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/9) pemicu job → [US-010 #11](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/11) login magic link → [US-007 #8](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/8) instrumentasi produk.

PR tambahan yang sudah merged: [PR #68](https://github.com/FerdinandWangania/platform-event-komunitas-id/pull/68) (knowledge graph Graphify), [PR #73](https://github.com/FerdinandWangania/platform-event-komunitas-id/pull/73) (sinkronisasi dokumen Sprint 0 dan HANDOFF), dan [PR #72](https://github.com/FerdinandWangania/platform-event-komunitas-id/pull/72) (US-006).

### PR yang masih terbuka

| PR | Konten | Menunggu apa |
| --- | --- | --- |
| [#74](https://github.com/FerdinandWangania/platform-event-komunitas-id/pull/74) | US-004: adapter email `smtp`, `resend`, `simulated`; template Bahasa Indonesia; default `EMAIL_PROVIDER=simulated`; CI Mailpit; skrip `email:test`; dokumen dan Graphify diperbarui | CI hijau. Menunggu review QA/Security dan merge Dinand. Setelah merged, isi env Resend di Vercel bila fitur email non-demo mulai dipakai. |
| [#24](https://github.com/FerdinandWangania/platform-event-komunitas-id/pull/24) | Dependabot: TypeScript 5.9.3 → 7.1.2 (**major**) | CI **gagal**. Menunggu keputusan Dinand; jangan merge tanpa evaluasi. |
| [#34](https://github.com/FerdinandWangania/platform-event-komunitas-id/pull/34) | Dependabot: ESLint 9.39.5 → 10.17.0 (**major**) | CI hijau, tetapi upgrade major tetap perlu evaluasi kompatibilitas dan keputusan Dinand. |
| [#37](https://github.com/FerdinandWangania/platform-event-komunitas-id/pull/37) | Dependabot: @types/node 22 → 26.6.12 (**major**) | CI hijau. Baseline proyek adalah Node.js 22; perlu evaluasi dan keputusan Dinand. |
| [#28](https://github.com/FerdinandWangania/platform-event-komunitas-id/pull/28) | Dependabot: @tailwindcss/turbopack 4.3.3 → 4.3.5 (patch) | CI hijau; menunggu review dan merge Dinand. Sebaiknya dinilai bersama #31. |
| [#31](https://github.com/FerdinandWangania/platform-event-komunitas-id/pull/31) | Dependabot: tailwindcss 4.3.3 → 4.3.5 (patch) | CI hijau; menunggu review dan merge Dinand. |

### Yang sudah ada di `main`

- Halaman awal, struktur folder, lint batas modul, CI, database lokal, migration Drizzle, logger aman, audit log append-only, rate limiting, dan pemeriksaan Origin.
- Migration: `0000_initial.sql` (ekstensi pgcrypto), `0001_audit_rate_limits.sql`, `0002_audit_created_at.sql`, `0003_revoke_data_api.sql`.
- Sebagian besar folder produk masih kerangka: adapter pembayaran, job, login, komunitas, event, dan tiket belum diimplementasikan sebagai fitur. Adapter email ada di PR #74 dan belum masuk `main` sampai PR di-merge.

### Ketidaksesuaian dokumen yang sudah diketahui

- Pembaruan ADR bagian 3.13/8, ARD bagian 20.3, dan HANDOFF ini sudah masuk ke `main` melalui PR #73. PR #72 menambahkan klarifikasi default `PAYMENT_MODE`, cakupan `DIRECT_DATABASE_URL`, dan dokumentasi deploy. PR #74 menambahkan keputusan adapter email US-004.
- ADR bagian 8 masih menyebut MIT sebagai usulan, padahal repository sudah memakai lisensi MIT. ARD bagian 20.3 dan PRD bagian 16 juga masih memuat beberapa item yang sudah diputuskan.
- Rencana memakai docker-compose dengan `app`, `worker`, `db`, dan `mailpit`. Di `main`, baru `db` dan `mailpit` yang tersedia; `app` dan `worker` ditambahkan pada story self-host berikutnya.
- ADR menyebut `npm run db:seed` dan Playwright, tetapi script `db:seed` dan dependensi Playwright belum ada di `package.json`.
- Graph `graphify-out/` sudah diperbarui di PR #74 dari commit kode `8662964`; graph hanya mencakup kode dan belum `docs/`.

## 3. Peta dokumen

| File di repository | Kegunaan |
| --- | --- |
| [`README.md`](https://github.com/FerdinandWangania/platform-event-komunitas-id/blob/main/README.md) | Cara menjalankan proyek lokal, perintah, struktur folder, dan Graphify. |
| [`docs/PRD-001-mvp-platform-event-komunitas-indonesia-v0.2.md`](https://github.com/FerdinandWangania/platform-event-komunitas-id/blob/main/docs/PRD-001-mvp-platform-event-komunitas-indonesia-v0.2.md) | Sumber kebenaran kebutuhan produk: pengguna, fitur, acceptance criteria, aturan bisnis, dan kebutuhan nonfungsional. |
| [`docs/ARD-001-platform-event-komunitas-indonesia.md`](https://github.com/FerdinandWangania/platform-event-komunitas-id/blob/main/docs/ARD-001-platform-event-komunitas-indonesia.md) | Desain arsitektur terperinci (v0.2): modul, model data, alur, state machine, keamanan, deployment. |
| [`docs/ADR-001-platform-event-komunitas-indonesia-v0.2.md`](https://github.com/FerdinandWangania/platform-event-komunitas-id/blob/main/docs/ADR-001-platform-event-komunitas-indonesia-v0.2.md) | Keputusan arsitektur yang sudah diterima beserta alasannya. Jika ada opsi lama di ARD, ADR berlaku. Bagian 3.13 memuat keputusan implementasi Sprint 0; bagian 8 memuat pertanyaan terbuka. |
| [`docs/BACKLOG-001-user-stories-p0.md`](https://github.com/FerdinandWangania/platform-event-komunitas-id/blob/main/docs/BACKLOG-001-user-stories-p0.md) | 60 user story, dependensi, acceptance criteria, dan Definition of Done. |
| [`docs/SPRINT-PLAN-001-mvp.md`](https://github.com/FerdinandWangania/platform-event-komunitas-id/blob/main/docs/SPRINT-PLAN-001-mvp.md) | Urutan dan pembagian story ke sprint. **Acuan utama nomor sprint** jika berbeda dari BACKLOG. |
| `docs/adr/.gitkeep` | Folder kosong yang disiapkan untuk ADR berikutnya. |
| `.github/workflows/ci.yml` | Pemeriksaan CI untuk setiap PR dan push ke `main`. |

ADR-001 v0.1 (rencana lama private beta) tidak ada di repository dan tidak lagi berlaku. Saat pemeriksaan awal, kelima dokumen utama di `main` sama dengan salinan lokal sebelum pembaruan US-003.

## 4. Stack dan cara menjalankan lokal

- **Stack:** satu aplikasi Next.js App Router (Next.js 16 di `main`) + TypeScript, PostgreSQL 16 (Docker lokal; Supabase free untuk demo), Drizzle ORM, antrean job di PostgreSQL dengan `FOR UPDATE SKIP LOCKED`, Zod, Tailwind CSS, Vitest + Playwright, GitHub Actions.
- **Package manager hanya npm** (`package-lock.json`). **Jangan gunakan pnpm.**
- **Node.js 22 LTS**, minimal 22.12. File `.nvmrc` berisi `22`.

Ikuti README untuk detail pengisian environment. Jangan pernah commit file `.env` atau `.env.local`.

```bash
cp .env.example .env.local
cp .env.example .env
# Isi password database dan secret acak (openssl rand -hex 32).
# Samakan password di POSTGRES_PASSWORD, DATABASE_URL, DIRECT_DATABASE_URL, dan TEST_DATABASE_URL.

npm ci
docker compose up -d --wait
npm run db:migrate
npm run db:migrate:test
npm run dev
```

- Aplikasi: http://localhost:3000. Mailpit (penangkap email lokal): http://localhost:8025. Port lokal hanya terbuka di `127.0.0.1`.

### Script yang tersedia di `package.json` pada `main`

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Server pengembangan |
| `npm run lint` | ESLint (peringatan dianggap gagal) dan pemeriksaan format Prettier |
| `npm run lint:fix`, `npm run format` | Memperbaiki lint/format secara otomatis (mengubah file) |
| `npm run typecheck` | `next typegen` dan pemeriksaan TypeScript |
| `npm test`, `npm run test:watch` | Unit test Vitest tanpa database |
| `APP_ENV=test npm run test:integration` | Integration test; memakai `TEST_DATABASE_URL` lokal yang namanya memuat `test` |
| `npm run db:migrate`, `npm run db:migrate:test` | Migration database pengembangan dan test |
| `npm run db:generate` | Membuat migration baru dari perubahan schema |
| `npm run build`, `npm start` | Build dan menjalankan hasil build |
| `npm run test:startup` | Smoke test startup dengan environment tidak valid |

Jalankan perintah dari akar repository. Windows PowerShell memakai sintaks berbeda untuk menyalin file dan mengatur variabel environment.

## 5. Aturan kerja

1. Kerjakan **satu issue demi satu issue** sesuai urutan SPRINT-PLAN dan dependensi story. Jangan membuat pekerjaan duplikat untuk issue yang sudah punya PR.
2. **Satu PR per story.** Buat branch baru dari `main` terbaru. **Jangan pernah push langsung ke `main`.**
3. Tulis `Closes #N` di deskripsi PR. Jika PR sebelumnya lupa menghubungkan issue, periksa apakah issue sudah tertutup.
4. **Dinand sendiri yang melakukan merge** (Squash and merge), kecuali ia mengatakan lain.
5. Setiap PR wajib **review QA**. Tambahkan **review Security** untuk auth, akses data, pembayaran, webhook, dan token. CI harus hijau.
6. Folder `docs/` di repository adalah sumber requirement. Jika keputusan berubah, perbarui dokumen terkait dalam PR yang sama dan catat keputusan baru di memori Graphify jika tersedia.
7. Ubah database hanya melalui schema dan migration Drizzle baru. Modul lain hanya boleh memanggil `service.ts` suatu modul.
8. GitHub Issues berjudul `US-0XX: ...`, dan setiap sprint adalah satu milestone. Nomor issue **tidak berurutan** karena PR Dependabot memakai sebagian nomor; cari berdasarkan judul. Saat pemeriksaan, milestone dari 60 issue story sesuai dengan SPRINT-PLAN.
9. Jangan memutuskan sendiri hal yang masih terbuka; tanyakan kepada Dinand.
10. Jelaskan langkah kepada Dinand dengan bahasa sederhana dalam Bahasa Indonesia.

## 6. Aturan bisnis kunci

- **Kuota:** satu kuota ditahan saat peserta mulai membayar sampai batas waktu pembayaran dari PSP. Pelepasan kuota harus idempotent.
- **Pembayaran terlambat:** terbitkan satu tiket jika event masih aktif, kuota masih ada, dan email belum punya pendaftaran aktif lain. Jika tidak, catat `paid_late_unfulfilled` dan lakukan refund otomatis 100%.
- **Pembayaran:** status `paid` hanya dari webhook terverifikasi atau pemeriksaan status server-to-server, bukan dari URL kembali di browser. Webhook harus aman terhadap duplikat dan urutan yang berbeda.
- **Biaya platform:** 5% dari harga tiket, ditanggung organizer, dibulatkan ke atas dengan aritmetika integer: `(price * 500 + 9999) / 10000`. Hanya dihitung dan dilaporkan, tidak dipungut.
- **Refund:** selalu 100%; tidak ada refund sebagian.
- **Login:** magic link sekali pakai berlaku 15 menit; sesi 30 hari; aksi sensitif memerlukan verifikasi ulang. Hanya **owner** yang menugaskan check-in staff ke event. Data setiap komunitas terisolasi.
- **Tiket:** token acak dan disimpan sebagai hash. Kirim ulang tiket hanya ke email terdaftar dan selalu memberi respons yang sama agar pendaftaran tidak dapat ditebak.
- **Log dan audit:** tidak ada PII (data pribadi), token, atau kredensial dalam log. Keputusan implementasi US-003 tercatat di ADR bagian 3.13.

## 7. Keputusan terbuka

| Keputusan | Keterangan | Kapan |
| --- | --- | --- |
| PSP sandbox | Midtrans atau Xendit; pilih setelah evaluasi [US-021 #22](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/22), Sprint 5. | Sebelum M2 |
| Email Resend | Resend sudah dipilih untuk provider non-demo (US-004). Masih perlu verifikasi domain di dashboard Resend dan memastikan kemampuan mengirim ke semua penerima sebelum dipakai nyata. | Sebelum fitur email non-demo dipakai, M1 |
| Retensi audit log vs penghapusan data pribadi | Belum ditentukan. `audit_logs` bersifat append-only; database menolak `UPDATE` dan `DELETE`. | Sebelum [US-056 #62](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/62), Sprint 14 |
| Dependabot major | TypeScript 7, ESLint 10, dan @types/node 26: terima setelah evaluasi atau tutup/tunda. | Sesuai keputusan Dinand |
| Reset dan retensi data demo | Reset manual atau terjadwal, frekuensi, serta lama penyimpanan dan cara menghapus data pengunjung. | Sebelum M5; relevan untuk [US-052 #58](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/58) |
| Nama produk | Pertahankan "Platform Event Komunitas" sebagai nama kerja atau pilih nama lain. | Sebelum M5 |
| Lainnya di ADR bagian 8 | Domain demo, serta apakah pengunjung demo publik boleh menyimpan kredensial sandbox sendiri. | Lihat ADR |

## 8. Graphify

Graphify adalah peta kode (knowledge graph): hubungan antarfile dan fungsi, dampak perubahan, serta tes terkait. Layanan Graphify terhubung ke workspace Dinand `ferdinand-s-workspace-a663f9`; indeks repository berstatus siap saat diperiksa. Pada sesi PR #72 dan PR #74, Graphify MCP tidak terkonfigurasi di OpenCode, sehingga graph diperbarui dan dibaca lewat CLI lokal `graphifyy`.

**Jika Graphify MCP tersedia**, gunakan (nama tool dapat sedikit berbeda tergantung klien):

- `setup_status`: cek koneksi dan pilih repository yang benar.
- `recall`: baca keputusan proyek.
- `search`, `graphify_search_code`, `graphify_find`: cari kode.
- `graphify_impact`, `graphify_callers`, `graphify_trace`: cek dampak dan alur sebelum mengubah kode.
- `graphify_tests_for`: temukan tes terkait.
- `graphify_pr_changes`, `review_status`: lihat perubahan dan review PR.
- `remember`: simpan keputusan baru yang disetujui Dinand.

**Jika tidak tersedia**, gunakan `docs/`, pencarian teks biasa, dan file Graphify di repository. PR #68 menambahkan:

- `graphify-out/graph.json`: graph lengkap.
- `graphify-out/GRAPH_REPORT.md`: ringkasan graph.
- `graphify-out/graph.html`: tampilan interaktif di browser.
- `.graphifyignore`: file yang dilewati; juga menyesuaikan `.gitattributes`, `.gitignore`, konfigurasi lint/format, dan README.

Graph di repository sudah diperbarui lewat CLI lokal `graphifyy` (termasuk ekstraksi SQL) dari commit kode `8662964`: 705 node, 1.351 edge, 64 komunitas. Graph hanya mencakup kode, belum `docs/`. Perbarui lagi setelah kode berubah:

```bash
python3 -m pip install "graphifyy[sql]"
GRAPHIFY_BACKEND=none graphify extract . --code-only
GRAPHIFY_BACKEND=none graphify cluster-only . --no-label
```

**Memori Graphify:** 9 catatan keputusan proyek disimpan sebelumnya: ruang lingkup, stack, kuota, biaya platform, refund, auth, token tiket/privasi, alur kerja, dan konvensi GitHub Issues. Awalnya Dinand diminta menyetujuinya di [Memory Graphify](https://app.graphify.com/ferdinand-s-workspace-a663f9/memory?repo=e5586f6d-265c-4a77-b859-ff1ef1d19d4c). Saat diperiksa untuk handoff ini, beberapa catatan tersebut sudah terbit otomatis dan statistik Graphify menunjukkan 0 catatan menunggu review, meskipun masih ada catatan berstatus kandidat. Status masing-masing dari 9 catatan tidak diverifikasi satu per satu. Jika memori berbeda dari dokumen, utamakan `docs/` dan tanyakan kepada Dinand. Memori Graphify belum diperbarui pada sesi PR #72 dan PR #74 karena MCP tidak tersedia; setelah MCP terhubung, catat keputusan default `PAYMENT_MODE=sandbox`, larangan `DIRECT_DATABASE_URL` di Vercel, dan keputusan adapter email (`EMAIL_PROVIDER` default `simulated`, kegagalan Resend tidak dialihkan diam-diam ke simulasi).

## 9. Riwayat keputusan penting

- **2026-12-29:** Proyek beralih dari private beta production menjadi demo portofolio open source tanpa biaya. Salah satu penyebabnya biaya split payment Xendit xenPlatform: **USD 10.000 sekali bayar + USD 7.500 per bulan mulai 1 Februari 2027**.
- **2026-12-30:** Disetujui satu aplikasi Next.js App Router + TypeScript + PostgreSQL/Drizzle; rencana sprint tidak memuat sprint khusus belajar.
- **2026-12-30:** Menggunakan **npm**, bukan pnpm; baseline **Node.js 22 LTS** (minimal 22.12); UI memakai **Tailwind CSS**. Repository bernama `platform-event-komunitas-id`, publik, dengan lisensi **MIT** di file `LICENSE`.
- **2026-12-30:** Hanya owner yang dapat menugaskan check-in staff ke event.
- **2026-12-30:** US-002 tidak membuat tabel domain: migration awal hanya mengaktifkan pgcrypto dan mencatat migration. Tabel domain dibuat pada story masing-masing.
- **2026-12-30:** Backlog dipindahkan ke GitHub: 60 issue P0, satu tracker P1, 16 milestone sprint, dan label. Graphify dihubungkan ke proyek.
- **2026-12-30:** Keputusan implementasi US-003 dicatat di ADR bagian 3.13; retensi audit log dicatat sebagai keputusan terbuka.
- **2026-12-30:** US-006 di-merge lewat PR #72 dan live di Vercel; issue #7 tetap open sampai verifikasi SQL/Data API manual dan penutupan oleh Dinand.
- **2026-12-30:** Resend dipilih untuk provider email non-demo; US-004 diimplementasikan di PR #74 dengan provider SMTP, Resend, dan simulasi.

## 10. Langkah pertama untuk AI berikutnya

1. Baca HANDOFF dan dokumen di `docs/`; gunakan Graphify jika tersedia.
2. Ambil `main` terbaru dan periksa kembali issue serta PR di GitHub.
3. Jalankan pemeriksaan pada `main` tanpa mengubah kode, lalu bandingkan hasil implementasi dengan acceptance criteria issue yang sudah closed.
4. Laporkan temuan dan perbedaan antara kode, dokumen, dan issue kepada Dinand.
5. Usulkan pekerjaan berikutnya sesuai SPRINT-PLAN. Pada saat handoff, selesaikan verifikasi manual issue #7 lalu tutup, review dan merge [PR #74](https://github.com/FerdinandWangania/platform-event-komunitas-id/pull/74) (US-004), lalu lanjut ke US-005 ([#6](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/6)) di Sprint 1.
6. Tunggu persetujuan Dinand sebelum menulis kode.

## Lampiran: daftar issue per sprint

Semua issue Sprint 1–15 masih open saat pemeriksaan.

| Sprint | Story sesuai urutan |
| --- | --- |
| 0 | [US-001 #2](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/2) → [US-002 #3](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/3) → [US-003 #4](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/4) → [US-006 #7](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/7) → [US-004 #5](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/5) |
| 1 | [US-005 #6](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/6) → [US-008 #9](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/9) → [US-010 #11](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/11) → [US-007 #8](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/8) |
| 2 | [US-012 #13](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/13) → [US-013 #14](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/14) → [US-015 #16](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/16) → [US-016 #17](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/17) |
| 3 | [US-018 #19](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/19) → [US-033 #39](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/39) → [US-034 #40](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/40) |
| 4 | [US-019 #20](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/20) → [US-035 #41](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/41) → [US-011 #12](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/12) → [US-020 #21](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/21) |
| 5 | [US-014 #15](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/15) → [US-021 #22](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/22) → [US-054 #60](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/60) → [US-022 #23](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/23) |
| 6 | [US-024 #26](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/26) → [US-025 #27](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/27) → [US-023 #25](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/25) → [US-009 #10](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/10) |
| 7 | [US-026 #29](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/29) → [US-027 #30](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/30) → [US-047 #53](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/53) |
| 8 | [US-028 #32](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/32) → [US-029 #33](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/33) → [US-036 #42](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/42) |
| 9 | [US-037 #43](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/43) → [US-030 #35](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/35) → [US-017 #18](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/18) → [US-031 #36](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/36) |
| 10 | [US-032 #38](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/38) → [US-038 #44](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/44) → [US-039 #45](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/45) → [US-040 #46](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/46) |
| 11 | [US-041 #47](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/47) → [US-042 #48](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/48) → [US-043 #49](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/49) |
| 12 | [US-044 #50](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/50) → [US-045 #51](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/51) → [US-046 #52](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/52) → [US-048 #54](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/54) |
| 13 | [US-049 #55](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/55) → [US-050 #56](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/56) → [US-051 #57](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/57) → [US-052 #58](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/58) |
| 14 | [US-055 #61](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/61) → [US-056 #62](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/62) → [US-057 #63](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/63) → [US-058 #64](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/64) |
| 15 | [US-053 #59](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/59) → [US-059 #65](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/65) → [US-060 #66](https://github.com/FerdinandWangania/platform-event-komunitas-id/issues/66) |
