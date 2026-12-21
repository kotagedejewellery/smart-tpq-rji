# Panduan operasional — RJI Smart TPQ

Dokumen internal untuk pengembang dan pengelola server; diperbarui 21 Desember 2026.

- Rancangan sistem: [arsitektur](ARCHITECTURE.md).
- Aturan bisnis: [PRD](PRD.md).
- Bukti pengujian dan hal yang belum dibuktikan: [status implementasi](STATUS-IMPLEMENTASI.md).

**Aturan tetap di semua lingkungan:**
- jangan mereset atau membuat ulang database;
- jangan menghapus volume (`docker compose down -v`, `docker volume rm`);
- jangan mengubah migrasi yang sudah pernah diterapkan;
- jangan mengarahkan tes ke database operasional.

## 1. Pengembangan dan pengujian

Jalankan dari direktori `app`:

```sh
npm ci
npm run check    # svelte-check + TypeScript
npm test         # Vitest
npm run build
```

**Tes integrasi database** hanya berjalan bila variabel opt-in diatur dan `DATABASE_URL` menunjuk ke database uji terisolasi. Tanpa variabel itu, tes tersebut dilewati.
- `LESSON_TEST_DATABASE=1` dan `MASTER_TEST_DATABASE=1` untuk sebagian besar tes.
- `MIGRATION_TEST_DATABASE`, `BOOTSTRAP_TEST_DATABASE`, dan `AUTH_TEST_DATABASE` untuk tes khusus, masing-masing di database terpisah. Lihat workflow CI untuk contohnya.

Database uji sementara dapat dibuat dengan container sekali pakai. Jalankan migrasi dengan `node scripts/migrate.mjs --target localhost:<port>/<db>`, lalu hapus container setelah selesai:

```sh
docker run -d --rm --name tpq-test -e POSTGRES_USER=tpq_test -e POSTGRES_PASSWORD=testonly -e POSTGRES_DB=tpq_test -p 55432:5432 postgres:18-alpine
```

**Pemeriksaan tampilan di Chrome** (Chrome terpasang dan server build harus berjalan; semua API dimock):
- `DASHBOARD_TEST_URL=http://127.0.0.1:4173 node scripts/check-dashboard-ui.mjs`
- `LOGIN_TEST_URL=http://127.0.0.1:4173 node scripts/check-login-ui.mjs`

**Batas unggahan.** Image Docker menetapkan `BODY_SIZE_LIMIT=2900000` agar impor XLSX dapat mencapai validasi server dengan batas yang sama. Jika menjalankan `node build` di luar Docker, tetapkan variabel itu sendiri, karena batas bawaan adapter lebih kecil.

**Migrasi baru**
- Buat berkas bernomor berikutnya (`038_...sql`) yang hanya menambah: tabel, kolom dengan default, atau indeks.
- Migrasi yang mengandung `DROP`, `TRUNCATE`, `DELETE FROM`, `UPDATE … SET`, atau `ALTER COLUMN TYPE` akan menghentikan deploy otomatis dan harus dijalankan manual setelah backup (lihat bagian 4).
- Periksa risikonya dengan aturan di `scripts/migration-plan.mjs` (tes: `scripts/migration-plan.test.mjs`).

**Penerimaan pengguna** mengikuti [uji penerimaan](UJI-PENERIMAAN.md). Hasil dan keputusan TPQ dicatat di dokumen tersebut.

## 2. Lingkungan produksi

| Hal | Nilai |
|---|---|
| Server | VPS 1, pengguna `Kotagede-Jewellery`, direktori `/opt/apps/sistem-smart-tpq` |
| Compose | Project `sistem-smart-tpq`, berkas `compose.production.yml`, env `.env.production` |
| Layanan | `app` (SvelteKit, port 3000 di jaringan internal) dan `db` (`postgres:18-alpine`, volume khusus proyek, tanpa port host) |
| Proxy | Traefik existing, jaringan eksternal `proxy`, sertifikat `letsencrypt` |
| Domain | `smart-tpq.kotagedejewellery.tech`; `ORIGIN` di compose sudah menunjuk ke `https://smart-tpq.kotagedejewellery.tech`, yang juga menjadi alamat QR rapor |
| Health check | `GET /login` di dalam container |

Jangan gunakan `compose.vps.yaml` atau `deploy/Caddyfile` di VPS ini. Keduanya konfigurasi lama yang menjalankan Caddy di port 80/443 dan akan bentrok dengan Traefik.

**Isi `.env.production`** (salin dari `.env.production.example`, `chmod 600`, jangan masuk Git):
- `POSTGRES_PASSWORD`: unik dan URL-safe.
- `BETTER_AUTH_SECRET`: minimal 32 karakter acak.
- `RESEND_API_KEY` dan `EMAIL_FROM`: opsional. Jika keduanya diisi, guru dan wali dapat memakai "Lupa kata sandi" lewat email. Jika kosong, pemulihan kata sandi hanya lewat admin. Lihat [deploy reset kata sandi](DEPLOY-RESET-KATA-SANDI.md).

Untuk menyebut semua perintah Compose di bawah, gunakan singkatan ini:

```sh
compose="docker compose -p sistem-smart-tpq --env-file .env.production -f compose.production.yml"
```

### Persiapan pertama (sekali saja)

Langkah lengkapnya, termasuk deploy key dan GitHub Secrets, ada di [panduan pemasangan server](DEPLOYMENT-MANUAL-VPS1.md). Sebelum mulai, periksa DNS, jaringan `proxy`, dan router Traefik yang sudah ada.

1. Buat `.env.production`, lalu periksa konfigurasi tanpa mencetak rahasia: `$compose config -q`.
2. Mulai database saja: `$compose up -d db`.
3. Terapkan migrasi: `$compose run --rm --no-deps --entrypoint node app scripts/migrate.mjs --target db:5432/tpq`.
4. Pada database baru tanpa akun, buat admin pertama: `$compose run --rm -it --no-deps --entrypoint node app scripts/bootstrap-admin.mjs "Nama Admin" admin@example.org`. Kata sandi diminta dua kali. Skrip menolak database yang sudah punya akun.
5. Mulai aplikasi: `$compose up -d --build app`. Setelah itu periksa HTTPS, login, dan hak akses dengan data uji sebelum memuat data nyata.

## 3. Deploy otomatis

Setiap push ke `main` menjalankan `.github/workflows/deploy.yml`.

1. **Pemeriksaan** di runner GitHub dengan database CI terisolasi:
   - migrasi;
   - `npm run check` dan `npm test`;
   - uji migrasi dan bootstrap di database terpisah;
   - build;
   - pemeriksaan login dan dasbor di Chrome;
   - validasi `compose.production.yml`.

   Jika satu langkah gagal, deploy tidak berjalan.
2. **Deploy** lewat SSH ke VPS:
   1. Checkout di-*fast-forward* ke commit yang diuji. Deploy berhenti bila branch bukan `main`, ada perubahan lokal, atau commit bukan bagian dari `origin/main`.
   2. Deploy berhenti bila database belum berjalan.
   3. Image `app` dibangun.
   4. `deploy/apply-new-migrations.sh` membuat dump database di `~/backups/sistem-smart-tpq` (tidak terenkripsi, hanya terbaca pemilik), memeriksanya, lalu menjalankan `migrate.mjs --new-only`.
   5. Checksum `migration_history` dicocokkan dengan berkas migrasi. Bila berbeda, deploy berhenti.
   6. `app` dijalankan ulang, lalu ditunggu sampai *healthy* (maksimal sekitar 60 detik).

**Migrasi yang menghentikan deploy:** migrasi berisiko, migrasi lama yang berubah atau hilang, dan berkas yang urutannya mundur. Aplikasi lama tetap berjalan. Jalankan migrasi itu secara manual (bagian 4), lalu jalankan ulang workflow.

**SSH tidak terhubung.** Sebelum deploy, langkah *Check SSH reachability* mencoba login kosong sampai 5 kali. Bila tetap gagal (`Connection timed out`), aplikasi lama tetap berjalan dan tidak ada yang berubah. Penyebabnya ada di jaringan server, bukan di kode:
- **Firewall.** Firewall panel penyedia VPS atau `ufw` hanya mengizinkan port 22 dari IP tertentu. Runner GitHub memakai IP yang berganti-ganti, jadi port 22 perlu dibuka untuk umum. Tetap gunakan login hanya dengan kunci.
- **Pemblokir otomatis.** fail2ban atau CrowdSec memblokir IP runner. Periksa dengan `sudo fail2ban-client status sshd` atau `sudo cscli decisions list`.
- **Secret.** `VPS_HOST` tidak menunjuk ke IP server yang sekarang.

Setelah penyebabnya diperbaiki, jalankan ulang job yang gagal.

**GitHub Secrets**
- `VPS_HOST`;
- `VPS_USER` (harus `Kotagede-Jewellery`);
- `VPS_SSH_KEY` (kunci deploy khusus);
- `VPS_SSH_KNOWN_HOSTS` (baris `known_hosts` lengkap yang fingerprint-nya sudah diverifikasi lewat kanal tepercaya).

**Setelah deploy**
- Buka situs dan periksa versi terbaru.
- Lihat hasil run di tab Actions.
- Pantau ruang disk karena dump lama tidak dihapus otomatis.

## 4. Migrasi manual

Bagian ini dipakai bila job deploy berhenti dengan pesan *Migrasi tidak dapat diterapkan otomatis* atau *Riwayat migrasi berbeda*. Pada titik itu kode di VPS sudah di commit terbaru, tetapi aplikasi lama masih berjalan dan data belum berubah. Jika deploy gagal karena alasan lain (SSH, `git merge`, folder kotor), selesaikan penyebab itu dulu dan jangan lanjut ke langkah di bawah.

1. **Periksa kondisi.** Jalankan di `/opt/apps/sistem-smart-tpq`:

   ```sh
   git log -1 --oneline && git status --short     # commit terbaru, tanpa perubahan lokal
   $compose ps                                     # db dan app Up / healthy
   $compose exec -T db psql -U tpq -d tpq -At -c "select name from migration_history order by name" | tail -3
   ls app/migrations | tail -3
   ```

   Hasil ini menunjukkan migrasi mana yang belum diterapkan. **Berhenti** dan minta pengembang menelaah bila:
   - ada migrasi lama yang berubah atau hilang;
   - urutannya mundur;
   - `migration_history` berisi nama yang tidak ada di folder.
2. **Tinjau isi migrasi** dan dampaknya terhadap data, lalu dapatkan persetujuan pemilik sistem.
3. **Backup.**
   - Pakai Restic (bagian 5) bila sudah disiapkan. `restore-test.sh` akan melaporkan *Restore succeeded, but migration history differs from this application* karena backup dibuat sebelum migrasi baru. Untuk backup sebelum migrasi pesan itu wajar; pesan error lain berarti backup belum bisa diandalkan.
   - Jika Restic belum siap, buat dump lokal dan periksa isinya:

     ```sh
     umask 077; mkdir -p ~/backups/sistem-smart-tpq
     dump=~/backups/sistem-smart-tpq/tpq-manual-$(date -u +%Y%m%dT%H%M%SZ).dump
     $compose exec -T db pg_dump -U tpq -d tpq --format=custom --no-owner --no-privileges > "$dump"
     ls -lh "$dump"                                                     # bukan 0 byte
     $compose exec -T db pg_restore --list < "$dump" | grep -c "TABLE DATA"   # lebih dari 0
     ```

     Salin dump itu ke luar VPS dengan cara yang aman.
4. **Build dan migrasi.** `build` tidak me-restart aplikasi yang sedang berjalan.

   ```sh
   $compose build app
   $compose run --rm --no-deps --entrypoint node app scripts/migrate.mjs --target db:5432/tpq
   ```

   Keluaran yang diharapkan: satu baris `Diterapkan: <nama>.sql` per migrasi, diakhiri `Pemeriksaan migrasi selesai.`

   Setiap migrasi berjalan dalam transaksinya sendiri. Bila satu gagal, migrasi itu dibatalkan seluruhnya dan migrasi berikutnya tidak dijalankan. Jangan mengulang sebelum membaca pesan errornya.
5. **Jalankan ulang deploy.** Di GitHub, buka run yang gagal, lalu pilih **Re-run failed jobs** atau **Run workflow** pada `main`. Padanan manualnya: `$compose up -d --no-deps app`.
6. **Uji** halaman `/login` dan alur yang terkait dengan migrasi tersebut, memakai data uji.

**Bila ada masalah**
- Migrasi gagal: aplikasi lama tetap berjalan dan data tidak berubah. Kirim pesan errornya (tanpa password) ke pengembang.
- Aplikasi baru bermasalah setelah migrasi aditif: database tidak perlu dipulihkan, karena aplikasi lama kompatibel dengan struktur tambahan.
  - Jangan memakai `git revert` utuh yang ikut menghapus berkas migrasi, karena deploy akan menolak riwayat yang tidak cocok. Perbaikan kode harus mempertahankan berkas migrasi.
  - Jangan menghapus baris `migration_history`.
- Pemulihan dari backup hanya untuk kehilangan data yang nyata, lewat prosedur tersendiri dengan persetujuan pengelola TPQ. Jangan menimpa database yang sedang berjalan.

**Catat untuk arsip:**
- hash commit;
- nama backup;
- keluaran migrasi;
- tanggal dan jam;
- hasil uji.

Contoh pelaksanaan sebelum ada deploy otomatis tersimpan di [arsip migrasi 019–022](DEPLOY-MIGRASI-019-022.md).

## 5. Backup dan pemulihan

Volume Docker bukan backup. Dump sebelum migrasi hanya melindungi saat deploy, dan tersimpan di VPS yang sama. Backup terjadwal di lokasi terpisah **belum disiapkan**.

**Restic (sudah tersedia, belum dijadwalkan)**
- `deploy/backup.sh` membuat dump PostgreSQL terenkripsi ke repository Restic.
- `deploy/restore-test.sh` memulihkan dump itu ke container sementara tanpa jaringan dan tanpa volume persisten. Skrip ini menguji salinan, bukan memulihkan database operasional.

Langkah memakai Restic:
1. Siapkan repository Restic di lokasi terpisah dari VPS. Simpan password pemulihannya di tempat aman yang berbeda.
2. Di shell yang aman, tetapkan variabel berikut:
   - `TPQ_COMPOSE_PROJECT=sistem-smart-tpq`;
   - `TPQ_ENV_FILE=.env.production`;
   - `TPQ_COMPOSE_FILE`: path absolut ke `compose.production.yml`, karena bawaan skrip masih `compose.vps.yaml`;
   - `RESTIC_REPOSITORY` dan `RESTIC_PASSWORD_FILE`.

   Jangan menaruh password di baris perintah.
3. Jalankan `bash deploy/backup.sh`, lalu `bash deploy/restore-test.sh`. Backup yang gagal tetap ditandai belum terverifikasi.
4. Sebelum dianggap siap, masih harus ditetapkan:
   - jadwal (misalnya cron harian) dan retensi;
   - penanggung jawab;
   - target kehilangan data maksimal (RPO) dan target waktu pemulihan (RTO);
   - jadwal uji pemulihan berkala.

**Riwayat uji:** pada 30 November 2026, backup dan restore diuji dengan Restic 0.20.0 dan database sintetis PostgreSQL 18 di penyimpanan lokal sementara. Migrasi dan data berhasil dipulihkan, dan dump yang disimulasikan gagal tetap berstatus belum terverifikasi. Uji ini bukan bukti kesiapan backup di VPS.

## 6. Tugas admin yang perlu bantuan server

- **Kata sandi admin lupa.** Admin tidak menerima email reset. Jalankan:

  ```sh
  $compose run --rm --no-deps --entrypoint node app scripts/reset-admin-password.mjs --target db:5432/tpq email-admin@domain
  ```

  Rinciannya ada di [deploy reset kata sandi](DEPLOY-RESET-KATA-SANDI.md#d-pemulihan-kata-sandi-admin).
- **Impor santri dari CSV.** Dilakukan di aplikasi, dengan ketentuan:
  - maksimal 500 baris, UTF-8, header `NIS,Nama,Kelas`;
  - kelas harus sudah ada, dengan nama yang sama persis;
  - NIS boleh kosong; sistem lalu membuat ID sementara yang tampil sebagai "NIS belum ada" sampai admin mengisi NIS resmi;
  - NIS ganda, nama dan kelas tanpa NIS yang sudah terdaftar pada tanggal mulai, atau data tidak valid membatalkan seluruh impor.
- **Daftar libur nasional.** Daftar resmi SKB disimpan di `app/src/lib/national-holidays.ts`, saat ini mencakup 2026–2027. Sistem tidak mengambil data dari layanan luar.
  - **Tahunan:** setelah SKB tahun berikutnya terbit (biasanya September–Oktober). Selama belum ditambah, Dashboard admin menampilkan pengingat "Daftar libur nasional SKB tahun … belum tersedia" untuk semester yang mencakup tahun itu, dan di menu Semester tombol usulan bertuliskan **Daftar SKB … belum tersedia** (tidak aktif). Langkahnya:
    1. Di `nationalHolidays`, tambahkan setiap hari sesuai urutan tanggal: `n('YYYY-MM-DD', 'Nama')` untuk libur nasional, `c(...)` untuk cuti bersama. Satu baris untuk satu hari. Hari berurutan dengan nama dan jenis yang sama digabung otomatis menjadi satu usulan, jadi tulis namanya persis sama.
    2. Catat nomor SKB dan tautan sumbernya di komentar atas file.
    3. Daftar tahun tersedia dihitung otomatis dari tanggal, jadi tidak perlu diisi terpisah.
    4. Di `app/src/lib/national-holidays.test.ts`, tambahkan jumlah libur nasional dan cuti bersama tahun itu sesuai yang tertulis di SKB, lalu jalankan `npx vitest run src/lib/national-holidays.test.ts` dari folder `app`. Test memeriksa jumlah per tahun, urutan tanggal, dan tanggal ganda.
    5. Commit, push, dan biarkan deploy otomatis berjalan. Tidak perlu migrasi.
    6. Setelah deploy, minta admin membuka menu Semester untuk semester tahun itu. Tombol usulan harus berubah menjadi **Isi libur nasional (…)**, dan pengingat tahun itu hilang dari Dashboard.
  - **Bila SKB direvisi:** ubah tanggal di file yang sama (dan jumlahnya di test bila berubah), lalu deploy ulang. Hari libur yang sudah disimpan admin tidak diubah otomatis; yang tidak lagi cocok diberi tanda **Berubah menurut SKB** di menu Semester dan muncul di Dashboard, dan tanggal barunya kembali diusulkan di **Isi libur nasional**. Admin yang memutuskan perubahannya.
  - **Bila belum sempat diperbarui:** admin tetap dapat mengisi libur nasional secara manual lewat **Tambah libur TPQ** dengan jenis Libur nasional atau Cuti bersama. Setelah daftar ditambahkan, hari yang diisi manual dengan tanggal dan jenis yang sama tidak ditandai.

## 7. Status yang masih perlu dibuktikan

Dokumen ini tidak memeriksa:
- hasil run GitHub Actions terakhir;
- versi yang sedang berjalan di VPS;
- konfigurasi email.

Hal-hal berikut juga masih perlu dikerjakan atau dibuktikan:
- backup terjadwal di lokasi terpisah, beserta uji pemulihannya di VPS;
- uji penerimaan bersama TPQ;
- verifikasi impor data nyata.

Daftar lengkapnya ada di [status implementasi](STATUS-IMPLEMENTASI.md#belum-dibuktikan-atau-masih-perlu-dikerjakan).
