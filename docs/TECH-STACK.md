# Tech stack - RJI Smart TPQ

Status: stack diterapkan pada proyek; penerimaan dan kesiapan produksi masih perlu dibuktikan. Diperbarui 1 Desember 2026.

| Kebutuhan | Implementasi | Status |
|---|---|---|
| Web dan server | SvelteKit, Svelte, TypeScript, Node.js dan adapter-node | Satu aplikasi menangani antarmuka dan server routes. |
| Database | PostgreSQL dan driver pg | Query SQL, transaksi dan constraint dipakai di server. |
| Migrasi | SQL forward-only dan scripts/migrate.mjs | Migrasi dijalankan secara eksplisit; checksum riwayat diperiksa. |
| Autentikasi | Better Auth dan sesi server | Login dan pengelolaan akun tersedia; hak akses kelas dan santri diperiksa aplikasi. |
| Validasi | Validasi server dalam kode proyek | Input dan impor diperiksa pada batas server. |
| Build dan operasi | Vite, Docker Compose, Traefik existing | Konfigurasi VPS 1 disiapkan; server dan HTTPS sebenarnya belum diuji. |
| Test | Vitest untuk unit dan integrasi | Pengujian database harus memakai target terisolasi dan diaktifkan secara eksplisit. |
| PDF dan Excel | Cetak browser untuk PDF; ExcelJS untuk XLSX | Format dan hasil cetak masih perlu diterima TPQ pada perangkat yang digunakan. |

Versi dependensi yang berlaku tercantum di [package.json](../app/package.json) dan lockfile. Drizzle, Zod dan Playwright bukan dependensi yang saat ini tercantum. Stack ini tidak mensyaratkan NestJS, React atau Laravel.

SvelteKit menggunakan hak akses pada server untuk setiap operasi yang relevan. PostgreSQL tidak dipublikasikan oleh konfigurasi Compose production; Traefik existing menjadi reverse proxy. Keamanan origin, IP proxy, HTTPS dan akses langsung harus diverifikasi lagi pada lingkungan sebenarnya.

Volume database bukan backup. Skrip Restic menyiapkan backup terenkripsi dan pengujian restore terisolasi. Lokasi penyimpanan terpisah, jadwal, retensi, penanggung jawab, RPO dan RTO masih harus ditetapkan dan diuji pada VPS TPQ. Lihat [README](../README.md) dan [status implementasi](STATUS-IMPLEMENTASI.md).

Catatan: [TECH-STACK-RESEARCH.md](TECH-STACK-RESEARCH.md) merupakan riset awal; usulan Laravel di sana telah digantikan pilihan stack pengguna.
