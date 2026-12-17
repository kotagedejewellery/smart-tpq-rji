# RJI Smart TPQ

Sistem pemantauan pembelajaran dan rapor berbasis SvelteKit, TypeScript, PostgreSQL dan Docker. Halaman `/` mengarahkan ke aplikasi yang terhubung ke database melalui `/akses`. Akun admin, guru dan wali memiliki akses sesuai penugasan masing-masing.

Fungsi yang tersedia meliputi data kelas dan santri, penugasan guru serta wali, pembelajaran dan presensi, laporan dan ekspor, presensi guru, rapor dengan pengesahan dan riwayat versi, serta audit. Rapor memakai 17 komponen berbobot sama, rata-rata satu desimal, dan predikat A ≥86, B ≥71, C ≥60, D <60. Kehadiran dihitung terpisah dan mencakup seluruh kelas santri dalam periode tersebut.

Halaman `/akses` juga menampilkan ringkasan pembelajaran bulanan dari pertemuan terkirim. Admin melihat seluruh kelas, guru melihat kelas yang ditugaskan, dan wali melihat hanya santri yang terhubung. Filter kelas tersedia bagi admin dan guru; gunakan tombol tampilkan untuk memperbarui angka setelah data berubah.

Riwayat per santri dapat diunduh sebagai CSV atau Excel dan dibuka sebagai halaman cetak untuk disimpan sebagai PDF. Ekspor mengikuti periode yang dipilih dan cakupan hak akses saat file diminta; pertemuan draf tidak disertakan.

Admin dan guru yang ditugaskan dapat mengoreksi pertemuan terkirim dengan alasan minimal tiga karakter. Koreksi memperbarui laporan berjalan dan mencatat pelaku, alasan, serta data sebelum dan sesudah. Rapor yang sudah disahkan mempertahankan snapshot; buat dan sahkan revisi rapor jika snapshot tersebut perlu diperbarui.

Pada riwayat audit, admin dapat membuka detail koreksi pembelajaran untuk melihat nilai sebelum dan sesudah pada bagian yang berubah. Akses detail diperiksa kembali di server.

Admin dapat mengimpor maksimal 500 santri sekaligus dari CSV UTF-8 dengan header `NIS,Nama,Kelas`. Buat kelas terlebih dahulu, gunakan nama kelas yang sama persis, tentukan tanggal mulai, dan periksa pratinjau. NIS boleh kosong jika belum diketahui; sistem membuat ID sementara yang ditandai dan dapat diganti admin dengan NIS resmi. Impor hanya menambahkan santri berstatus aktif; NIS yang sudah ada, nama dan kelas tanpa NIS yang sudah terdaftar pada tanggal mulai, atau data tidak valid membatalkan seluruh impor. Riwayat yang telah dicatat tetap memakai identitas pada saat pencatatan.

## Pengembangan dan pengujian

Di direktori `app`, jalankan `npm ci`, `npm run check`, `npm test` dan `npm run build`. Pengujian integrasi database harus memakai database uji terisolasi; beberapa pengujian secara sengaja dilewati jika variabel opt-in database uji tidak diatur. Jangan arahkan pengujian ke database operasional.

Skenario untuk penerimaan bersama admin, guru dan wali tersedia di [uji penerimaan](docs/UJI-PENERIMAAN.md). Pelaksanaan dan keputusan TPQ tetap perlu dicatat pada dokumen tersebut.

Image Docker menetapkan batas badan permintaan 2.900.000 byte agar impor XLSX dapat mencapai validasi API yang dibatasi pada ukuran yang sama. Jika menjalankan `node build` di luar Docker, tetapkan `BODY_SIZE_LIMIT=2900000` pada lingkungan proses; batas bawaan adapter lebih kecil dari berkas sumber. Batas ukuran dan pemeriksaan isi impor tetap berlaku di server.

## Persiapan VPS 1

Untuk langkah lengkap yang dijalankan pengelola, lihat [panduan deployment manual](docs/DEPLOYMENT-MANUAL-VPS1.md).

Gunakan `compose.production.yml` dengan Traefik existing dan network eksternal `proxy`; jangan gunakan `compose.vps.yaml` di VPS ini karena konfigurasi lama menjalankan Caddy pada port 80/443. Targetnya `/opt/apps/sistem-smart-tpq` dan `smart-tpq.kotagedejewellery.tech`. Periksa DNS, network dan router yang sudah ada sebelum menjalankan apa pun. PostgreSQL dan volumenya khusus proyek ini; tidak ada port host yang dipublikasikan.

1. Setelah memastikan direktori tujuan dan repository benar, buat `.env.production` dari `.env.production.example`, isi rahasia unik dan lindungi dengan `chmod 600 .env.production`. Password PostgreSQL harus URL-safe. Jangan masukkan rahasia ke Git.
2. Periksa konfigurasi tanpa mencetak rahasia: `docker compose -p sistem-smart-tpq --env-file .env.production -f compose.production.yml config -q`. Pastikan `proxy` sudah ada dan target database/volume benar.
3. Setelah pemeriksaan target, mulai database proyek saja: `docker compose -p sistem-smart-tpq --env-file .env.production -f compose.production.yml up -d db`. Jangan menghapus atau membuat ulang volume yang sudah ada.
4. Tinjau migrasi dan target, siapkan backup bila database sudah berisi data, dan dapatkan persetujuan sebelum menerapkan migrasi manual: `docker compose -p sistem-smart-tpq --env-file .env.production -f compose.production.yml run --rm --no-deps --entrypoint node app scripts/migrate.mjs --target db:5432/tpq`. Migrasi memeriksa checksum riwayat; jangan mengubah migrasi yang telah diterapkan.
5. Pada database baru yang belum memiliki akun, buat admin pertama: `docker compose -p sistem-smart-tpq --env-file .env.production -f compose.production.yml run --rm -it --no-deps --entrypoint node app scripts/bootstrap-admin.mjs "Nama Admin" admin@example.org`. Masukkan kata sandi dua kali saat diminta; bootstrap menolak database yang sudah memiliki akun.
6. Mulai aplikasi proyek ini, lalu periksa HTTPS dan health: `docker compose -p sistem-smart-tpq --env-file .env.production -f compose.production.yml up -d --build app`. Verifikasi masuk, hak akses dan alur operasional dengan data uji sebelum memuat data nyata.

Workflow `.github/workflows/deploy.yml` menjalankan pemeriksaan pada database CI terisolasi, lalu melalui SSH memperbarui commit `main` yang lolos pemeriksaan. Migrasi baru berjalan otomatis melalui `deploy/apply-new-migrations.sh`: setelah image dibangun, skrip membuat dump database (tidak terenkripsi, hanya dapat dibaca pemiliknya) di `~/backups/sistem-smart-tpq`, memeriksanya, lalu menjalankan `scripts/migrate.mjs --new-only`. Mode itu hanya menerapkan file yang bernomor setelah migrasi terakhir dan tidak berisi perintah yang dapat menghapus atau mengubah data (`DROP` tabel/kolom, `TRUNCATE`, `DELETE`, `UPDATE`, perubahan tipe kolom). Migrasi lama yang berubah atau hilang, file yang urutannya mundur, atau migrasi berisiko menghentikan deploy sebelum aplikasi di-restart; jalankan migrasi tersebut secara manual setelah backup. Dump lama tidak dihapus otomatis, jadi pantau ruang disk dan salin dump ke lokasi lain bila perlu. Pastikan checkout VPS berada pada branch `main`, dapat membaca repository dari `origin`, tidak memiliki perubahan lokal, dan mempunyai file `.env.production`. Atur GitHub Secrets `VPS_HOST`, `VPS_USER` (`Kotagede-Jewellery`), `VPS_SSH_KEY`, dan `VPS_SSH_KNOWN_HOSTS`; verifikasi fingerprint server melalui kanal tepercaya sebelum memasukkannya. Gunakan kunci deploy khusus dan lindungi akses ke repository dan environment GitHub. Setelah deploy periksa audit VPS serta router dan layanan lain sesuai instruksi pemilik.

## Backup dan pemulihan

Volume Docker bukan backup. Pilih repository restic terenkripsi di lokasi terpisah dari VPS, inisialisasi repository tersebut, dan simpan password pemulihan secara aman di lokasi berbeda. `deploy/backup.sh` membuat dump PostgreSQL terenkripsi; `deploy/restore-test.sh` memulihkannya ke container sementara tanpa jaringan atau volume persisten. Kedua skrip memerlukan Docker dan restic pada VPS.

Tetapkan `TPQ_COMPOSE_PROJECT=sistem-smart-tpq`, `TPQ_ENV_FILE` ke `.env.production`, `TPQ_COMPOSE_FILE` ke path absolut `compose.production.yml`, `RESTIC_REPOSITORY` dan `RESTIC_PASSWORD_FILE` di lingkungan shell yang aman, lalu jalankan `bash deploy/backup.sh` dan `bash deploy/restore-test.sh`. Jangan tampilkan password pada command line. Backup yang gagal tetap ditandai belum terverifikasi. Verifikasi pemulihan secara berkala dan tetapkan jadwal serta retensi setelah lokasi penyimpanan dipilih. Skrip pemulihan menguji salinan terisolasi, bukan memulihkan database operasional.

Pada 30 November 2026, backup dan restore diuji dengan Restic 0.20.0 dan database sintetis PostgreSQL 18: migrasi dan satu baris data berhasil dipulihkan, pemeriksaan integritas repository lulus, dan dump yang disimulasikan gagal tetap berstatus belum terverifikasi. Uji ini memakai penyimpanan lokal sementara; bukan bukti kesiapan backup pada VPS TPQ. Skrip restore memeriksa keberhasilan pemulihan serta kesesuaian nama dan checksum migrasi dengan aplikasi; pemeriksaan kesesuaian isi dan pemulihan operasional tetap memerlukan prosedur serta pengujian tersendiri.

Konfigurasi production dan workflow disiapkan di proyek; deployment, GitHub Actions, HTTPS, backup dan pemulihan pada VPS sebenarnya belum terbukti sampai diuji di lingkungan tersebut.
