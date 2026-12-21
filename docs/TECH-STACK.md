# Tech stack - RJI Smart TPQ

Diperbarui 21 Desember 2026 (versi sebelumnya 1 Desember 2026).

Status: stack sudah diterapkan dan dideploy otomatis lewat GitHub Actions. Penerimaan TPQ dan kesiapan produksi masih perlu dibuktikan; lihat [status implementasi](STATUS-IMPLEMENTASI.md).

| Kebutuhan | Implementasi | Catatan |
|---|---|---|
| Web dan server | SvelteKit 3, Svelte 5 (runes), TypeScript 6, Vite 8, `@sveltejs/adapter-node`, Node.js 24 | Satu aplikasi menangani antarmuka dan server routes (`/api/*`); tidak ada layanan API terpisah. |
| Database | PostgreSQL 18 dan driver `pg` | SQL langsung dengan transaksi dan constraint. Mutasi admin memakai `adminTransaction`. |
| Migrasi | SQL forward-only di `app/migrations` (001–037) dan `scripts/migrate.mjs` | Checksum disimpan di `migration_history`. Mode `--new-only` dipakai deploy untuk menerapkan migrasi baru yang aman. |
| Autentikasi | Better Auth (email + kata sandi, sesi server) | Kata sandi minimal 8 karakter. Akses kelas dan santri diperiksa oleh kode aplikasi. |
| Email | API Resend lewat `fetch`, tanpa SDK | Hanya untuk reset kata sandi guru/wali. Membutuhkan `RESEND_API_KEY` dan `EMAIL_FROM`. |
| Libur nasional | Daftar SKB statis di `app/src/lib/national-holidays.ts` (saat ini 2026–2027) | Tanpa API atau paket pihak ketiga. Diperbarui tiap tahun lewat deploy, tanpa migrasi. Hari libur tersimpan yang tidak lagi cocok diberi tanda untuk ditinjau admin. Lihat [arsitektur](ARCHITECTURE.md#hari-libur-dan-daftar-skb-21-desember-2026). |
| Validasi | Validasi server dalam kode proyek | Input dan impor diperiksa di batas server. |
| Ikon | `@lucide/svelte` | Ikon antarmuka. |
| PDF dan Excel | Cetak browser dengan CSS A4 untuk PDF; ExcelJS untuk XLSX | Hasil cetak masih perlu diterima TPQ pada perangkat dan printer yang dipakai. |
| QR verifikasi rapor | `qrcode-generator` 2.0.4 (MIT, tanpa dependensi turunan), digambar sebagai SVG di browser | Menunjuk ke `/verifikasi/<kode>`, sehingga `ORIGIN` produksi harus berupa domain publik. |
| Test | Vitest (unit dan integrasi) | Tes database hanya berjalan bila target terisolasi diaktifkan (`LESSON_TEST_DATABASE`, `MASTER_TEST_DATABASE`). |
| Pemeriksaan browser | Skrip `scripts/check-*-ui.mjs` memakai Chrome terpasang melalui CDP bawaan Node | Tidak memakai Playwright atau Puppeteer. API dimock oleh skenario di `scripts/*-ui-scenarios.mjs`. |
| Container | Dockerfile `node:24-alpine` multi-stage; `compose.production.yml` (app + `postgres:18-alpine`) | PostgreSQL tidak dipublikasikan ke luar. Traefik existing (jaringan `proxy`) menjadi reverse proxy dan menangani HTTPS. |
| CI/CD | GitHub Actions (`.github/workflows/deploy.yml`) | Menjalankan pemeriksaan, tes, migrasi, build, dan Chrome. Setelah lulus, deploy lewat SSH dengan `pg_dump` sebelum migrasi. Lihat [arsitektur](ARCHITECTURE.md#integrasi-dan-deploy). |
| Backup | `pg_dump` otomatis sebelum migrasi; Restic (`deploy/backup.sh`, `deploy/restore-test.sh`) | Restic belum dijadwalkan dan belum memakai penyimpanan terpisah. |

Versi dependensi yang berlaku tercantum di [package.json](../app/package.json) dan lockfile.
- Drizzle, Zod, Playwright, NestJS, React, dan Laravel bukan bagian dari stack.
- Paket `postgres` masih tercantum di `dependencies`, tetapi tidak di-import oleh kode aplikasi. Penghapusannya perlu diputuskan terpisah.
- Menambah dependensi baru memerlukan alasan yang jelas, seperti saat menambah `qrcode-generator` untuk QR rapor. Sebaliknya, data libur nasional sengaja tidak memakai API pihak ketiga agar tidak bergantung pada layanan luar yang tidak resmi.

Keamanan origin, IP proxy, HTTPS, dan akses langsung ke server perlu diverifikasi di lingkungan produksi.

Volume database bukan backup. Salinan `pg_dump` sebelum migrasi tersimpan di VPS yang sama. Masih harus ditetapkan dan diuji:
- lokasi penyimpanan terpisah;
- jadwal dan retensi;
- penanggung jawab;
- target kehilangan data maksimal (RPO) dan target waktu pemulihan (RTO).

Lihat [panduan operasional](PANDUAN-OPERASIONAL.md) dan [status implementasi](STATUS-IMPLEMENTASI.md).

`compose.vps.yaml` dan `deploy/Caddyfile` adalah konfigurasi lama (Caddy) yang tidak dipakai di VPS. [TECH-STACK-RESEARCH.md](TECH-STACK-RESEARCH.md) adalah riset awal; usulan Laravel di sana sudah digantikan oleh stack pilihan pengguna.
