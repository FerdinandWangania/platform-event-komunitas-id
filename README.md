# Platform Event Komunitas Indonesia

Proyek portofolio open source untuk membantu komunitas Indonesia mengelola event. Repository ini memakai Next.js App Router dan TypeScript. Saat ini baru fondasi US-001: halaman awal, struktur folder, lint, test, dan CI.

Dokumen produk dan arsitektur ada di folder [`docs/`](docs/).

## Prasyarat

- **Node.js** sesuai [`.nvmrc`](.nvmrc) (saat ini Node.js 22). Versi yang didukung: `^22.12.0 || ^24.0.0 || >=26.0.0`. Cek dengan `node -v`.
- Jika memakai [nvm](https://github.com/nvm-sh/nvm):

  ```bash
  nvm install
  nvm use
  ```

- **npm** (sudah ikut terpasang bersama Node.js). Versi yang dipakai proyek tercatat di field `packageManager` pada `package.json`. Cek dengan `npm -v`.
- Git

Database, Docker, dan layanan berbayar **belum dibutuhkan** pada tahap ini.

## Cara menjalankan di komputer sendiri

1. Clone repository, lalu masuk ke foldernya.
2. Salin file contoh environment:

   ```bash
   cp .env.example .env.local
   ```

   File `.env.local` hanya untuk komputer Anda. Jangan di-commit. Jangan menaruh secret sungguhan di `.env.example`.

3. Install dependency dari lockfile:

   ```bash
   npm ci
   ```

4. Jalankan server pengembangan:

   ```bash
   npm run dev
   ```

5. Buka [http://localhost:3000](http://localhost:3000). Halaman awal berbahasa Indonesia akan tampil.

## Perintah yang sering dipakai

| Perintah             | Fungsi                                               |
| -------------------- | ---------------------------------------------------- |
| `npm run dev`        | Menjalankan aplikasi di mode pengembangan            |
| `npm run lint`       | Memeriksa gaya kode dengan ESLint dan Prettier       |
| `npm run format`     | Merapikan format file secara otomatis                |
| `npm run typecheck`  | Memeriksa tipe TypeScript tanpa menghasilkan file JS |
| `npm test`           | Menjalankan unit test Vitest sekali                  |
| `npm run test:watch` | Menjalankan Vitest dan mengulang saat file berubah   |
| `npm run build`      | Membuat build production                             |
| `npm start`          | Menjalankan hasil build production                   |

CI GitHub Actions menjalankan install dari lockfile, lint, typecheck, test, pemeriksaan secret, dan build pada pull request serta push ke `main`.

## Fungsi folder tingkat atas

| Folder / file        | Fungsi                                                                                                                                                                                                                      |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/`           | Halaman dan Route Handler Next.js (App Router). Grup seperti `(public)` dan `(dashboard)` disiapkan untuk fitur berikutnya. Check-in ada di `src/app/check-in/`.                                                            |
| `src/modules/`       | Modul bisnis (identity, community, events, dan lainnya). Setiap modul punya `service.ts` (pintu publik) dan `repository.ts` (akses data modul itu). Modul lain hanya boleh memanggil `service.ts`. Aturan ini dicek ESLint. |
| `src/adapters/`      | Tempat adapter pembayaran, WhatsApp, email, dan penyimpanan file. Implementasinya menyusul.                                                                                                                                 |
| `src/jobs/`          | Kerangka antrean job dan outbox. Implementasinya menyusul.                                                                                                                                                                  |
| `src/db/`            | Kerangka klien database. Koneksi PostgreSQL ditambahkan pada US-002.                                                                                                                                                        |
| `src/lib/`           | Helper bersama (nama aplikasi, dan kerangka logger, auth, uang, waktu).                                                                                                                                                     |
| `src/components/`    | Komponen UI bersama.                                                                                                                                                                                                        |
| `tests/`             | Unit test, integration test, e2e, dan fixture.                                                                                                                                                                              |
| `docs/`              | PRD, ARD, ADR, backlog, dan rencana sprint.                                                                                                                                                                                 |
| `public/`            | File statis.                                                                                                                                                                                                                |
| `scripts/`           | Skrip seed, reset demo, dan worker. Diisi pada story berikutnya.                                                                                                                                                            |
| `drizzle/`           | File migration database. Diisi pada US-002.                                                                                                                                                                                 |
| `.github/workflows/` | Workflow CI.                                                                                                                                                                                                                |
| `.env.example`       | Contoh variabel environment tanpa secret.                                                                                                                                                                                   |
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
