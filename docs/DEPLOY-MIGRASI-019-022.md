# Deploy migrasi 019–022 ke VPS 1

Panduan ini untuk pengelola VPS. Isinya cara menerapkan fitur Fase 1–4 (ubah/hapus data, password show/hide, tata letak daftar + panel samping) beserta empat migrasi database baru ke `smart-tpq.kotagedejewellery.tech`. Langkah umum persiapan VPS ada di [DEPLOYMENT-MANUAL-VPS1.md](DEPLOYMENT-MANUAL-VPS1.md); dokumen ini hanya membahas pembaruan ini.

## Ringkasan

| Migrasi | Isi | Dampak pada data existing |
|---|---|---|
| `019_class_status.sql` | Kolom `school_class.active` (default `true`) dan tabel `class_audit` | Semua kelas existing otomatis aktif. Tidak ada data yang diubah atau dihapus. |
| `020_record_edit_audit.sql` | Tabel `student_deletion_audit` dan `account_profile_audit` | Hanya menambah tabel kosong. |
| `021_record_deletion_audit.sql` | Tabel `record_deletion_audit` | Hanya menambah tabel kosong. |
| `022_period_deletion_audit.sql` | Memperluas aturan `record_deletion_audit` agar bisa mencatat penghapusan periode | Hanya mengganti aturan isian tabel yang masih kosong. |

Keempatnya hanya **menambah** atau melonggarkan struktur. Tidak ada kolom atau tabel yang dihapus. Aplikasi versi lama tetap berjalan normal setelah migrasi diterapkan, jadi migrasi aman dijalankan selagi aplikasi lama masih melayani pengguna.

Urutan keseluruhan:

1. Commit dan push dari komputer Windows.
2. Workflow **Deploy Production** berjalan. Job `check` seharusnya lulus, tetapi job `deploy` **sengaja gagal** dengan pesan *Riwayat migrasi berbeda*. Ini perilaku pengaman yang diharapkan: kode di VPS sudah diperbarui, tetapi aplikasi belum dibangun ulang atau di-restart.
3. Di VPS: periksa, backup, build image, lalu jalankan migrasi.
4. Jalankan ulang workflow sampai deploy berhasil.
5. Uji aplikasi.

Perkirakan 20–30 menit. Lakukan di luar jam input guru bila memungkinkan.

## 1. Commit dan push (komputer Windows)

Di PowerShell, pada folder proyek:

```powershell
cd 'E:\AI Engineer\PT KotaGede Jewellery\New System\tpq-rji'
git status
```

Pastikan empat file migrasi ikut di-stage, bersama perubahan lain di `app/`:

```powershell
git add app/migrations/019_class_status.sql app/migrations/020_record_edit_audit.sql app/migrations/021_record_deletion_audit.sql app/migrations/022_period_deletion_audit.sql
git add app/src
git status
```

Periksa daftar **Changes to be committed**. Jangan sertakan `.env.production`, password, atau data santri. Setelah yakin:

```powershell
git commit -m "Edit/delete data, password toggle, record workspaces (migrations 019-022)"
git push origin main
```

**Jangan mengubah isi file migrasi setelah diterapkan di VPS.** Skrip migrasi memeriksa checksum dan akan menolak berjalan kalau file yang sudah diterapkan berubah.

## 2. Pantau workflow

Buka **GitHub → Actions → Deploy Production**.

- Job **check** harus lulus. Kalau gagal, berhenti di sini dan perbaiki dulu. Tidak ada yang berubah di VPS.
- Job **deploy** diharapkan gagal dengan pesan:
  `Riwayat migrasi berbeda; tinjau, backup dan jalankan migrasi manual sebelum deploy.`
  Pada titik ini kode di VPS sudah di commit terbaru, sedangkan container aplikasi lama masih berjalan.

Kalau job deploy gagal karena alasan **lain** (misalnya SSH, `git merge`, atau folder kotor), jangan lanjut. Baca log dan selesaikan penyebabnya dulu.

## 3. Periksa kondisi VPS

Masuk ke VPS sebagai `Kotagede-Jewellery`:

```bash
cd /opt/apps/sistem-smart-tpq
compose=(docker compose -p sistem-smart-tpq --env-file .env.production -f compose.production.yml)

git log -1 --oneline          # harus commit yang baru di-push
git status --short            # harus kosong
ls app/migrations | tail -4   # harus ada 019, 020, 021, 022
"${compose[@]}" ps            # db dan app harus Up / healthy
```

Lihat migrasi yang sudah diterapkan di database:

```bash
"${compose[@]}" exec -T db psql -U tpq -d tpq -At -c "select name from migration_history order by name" | tail -3
```

Hasil yang diharapkan: baris terakhir adalah `018_student_temporary_identifier.sql`.

- Kalau 019–022 **sudah** tercantum, migrasi sudah pernah dijalankan. Lewati langkah 5.
- Kalau baris terakhir **bukan** 018, berhenti dan periksa riwayatnya dulu.

## 4. Backup database (wajib)

Database ini berisi data operasional. Jangan lanjut tanpa backup yang sudah diperiksa.

**Pilihan A: restic, kalau repository backup sudah disiapkan sesuai README.** Perhatikan `TPQ_COMPOSE_FILE` harus menunjuk ke `compose.production.yml`, karena default skrip memakai `compose.vps.yaml`:

```bash
export TPQ_COMPOSE_PROJECT=sistem-smart-tpq
export TPQ_ENV_FILE=/opt/apps/sistem-smart-tpq/.env.production
export TPQ_COMPOSE_FILE=/opt/apps/sistem-smart-tpq/compose.production.yml
export RESTIC_REPOSITORY=...          # repository yang sudah diinisialisasi
export RESTIC_PASSWORD_FILE=...       # file password yang dilindungi
bash deploy/backup.sh
bash deploy/restore-test.sh
```

Catatan: `restore-test.sh` membandingkan checksum migrasi di backup dengan file di folder kode. Karena kode sudah berisi 019–022 sedangkan backup masih berhenti di 018, skrip ini akan berhenti dengan pesan `Restore succeeded, but migration history differs from this application.` Untuk backup sebelum migrasi, pesan itu wajar: bagian *Restore succeeded* menunjukkan pemulihan berhasil. Pesan error lain berarti backup belum bisa diandalkan.

**Pilihan B: dump lokal, kalau restic belum siap.** File ini **tidak terenkripsi**. File disimpan di luar volume Docker dan hanya bisa dibaca pemiliknya:

```bash
umask 077
mkdir -p ~/backups/sistem-smart-tpq
dump=~/backups/sistem-smart-tpq/tpq-sebelum-019-022-$(date -u +%Y%m%dT%H%M%SZ).dump
"${compose[@]}" exec -T db pg_dump -U tpq -d tpq --format=custom --no-owner --no-privileges > "$dump"
ls -lh "$dump"
"${compose[@]}" exec -T db pg_restore --list < "$dump" | grep -c "TABLE DATA"
```

Pastikan ukuran file wajar (bukan 0 byte) dan perintah terakhir menampilkan angka lebih dari 0. Sesudahnya salin file dump ke lokasi lain di luar VPS dengan cara yang aman. Backup yang hanya ada di VPS yang sama bukan perlindungan penuh.

## 5. Build image dan jalankan migrasi

Migrasi dijalankan dari image aplikasi, jadi image harus dibangun dulu dari kode terbaru. Perintah `build` **tidak** me-restart aplikasi yang sedang berjalan.

```bash
"${compose[@]}" config -q
"${compose[@]}" build app
"${compose[@]}" run --rm --no-deps --entrypoint node app scripts/migrate.mjs --target db:5432/tpq
```

Output yang diharapkan:

```text
Diterapkan: 019_class_status.sql
Diterapkan: 020_record_edit_audit.sql
Diterapkan: 021_record_deletion_audit.sql
Diterapkan: 022_period_deletion_audit.sql
Pemeriksaan migrasi selesai.
```

Setiap migrasi berjalan dalam transaksi sendiri. Kalau salah satu gagal, migrasi itu dibatalkan seluruhnya dan migrasi berikutnya tidak dijalankan. Data tidak rusak, tetapi **jangan diulang tanpa membaca pesan errornya dulu**. Aplikasi lama tetap berjalan.

Periksa hasilnya:

```bash
"${compose[@]}" exec -T db psql -U tpq -d tpq -At -c "select count(*) from migration_history"
"${compose[@]}" exec -T db psql -U tpq -d tpq -At -c "select count(*) filter (where active) || ' aktif dari ' || count(*) || ' kelas' from school_class"
```

Hasil yang diharapkan: `22`, dan semua kelas berstatus aktif.

## 6. Jalankan ulang workflow

Di GitHub, buka run yang gagal di langkah 2, lalu klik **Re-run jobs → Re-run failed jobs**. Pilihan lain: **Run workflow** pada branch `main`.

Job deploy sekarang harus lolos pemeriksaan migrasi, membangun ulang dan menjalankan container aplikasi, lalu menunggu status `healthy`.

Kalau workflow tidak bisa dipakai, padanan manualnya di VPS:

```bash
"${compose[@]}" up -d --no-deps app
"${compose[@]}" ps
```

## 7. Uji setelah deploy

```bash
curl -I https://smart-tpq.kotagedejewellery.tech/login
"${compose[@]}" logs --tail=50 app
```

Lalu uji di browser sebagai admin. Pakai data uji, bukan data asli, untuk mencoba hapus:

1. Halaman login: ikon mata pada kolom kata sandi bisa menampilkan dan menyembunyikan kata sandi.
2. **Kelas**: daftar kelas tampil dengan status Aktif. Tambah kelas uji, ubah namanya, lalu hapus.
3. **Kelola data santri**: daftar santri tampil. Tambah santri uji lalu hapus. Santri yang sudah punya riwayat harus ditolak dengan anjuran menonaktifkan.
4. **Periode Semester**: periode existing tampil, dan yang sudah dipakai rapor berlabel "Dipakai rapor".
5. **Akun dan Akses**: daftar akun dan penugasan tampil. Coba ubah nama akun uji.
6. **Pembelajaran**: buat draf pertemuan uji, lalu klik "Hapus draf".
7. **Riwayat Audit**: muncul entri untuk tindakan-tindakan di atas.
8. Masuk sebagai guru: dashboard, pembelajaran, dan rapor kelasnya tetap bisa dibuka.

## Kalau ada masalah

- **Migrasi gagal:** aplikasi lama tetap berjalan dan data tidak berubah. Kirim pesan error (tanpa password) untuk ditelaah. Jangan reset database dan jangan menghapus volume.
- **Aplikasi baru bermasalah setelah deploy:** database **tidak perlu** dipulihkan, karena migrasi hanya menambah struktur dan aplikasi lama kompatibel dengannya. Catat gejalanya (halaman, tindakan, pesan error, jam kejadian) dan minta pengembang menyiapkan commit perbaikan atau pengembalian kode.
  - **Jangan** memakai `git revert` utuh pada commit ini. Revert utuh ikut menghapus file migrasi 019–022, sehingga workflow menolak deploy karena riwayat migrasi tidak cocok. Commit pengembalian harus tetap mempertahankan keempat file migrasi.
  - **Jangan** menghapus baris dari `migration_history`.
- **Pemulihan dari backup** hanya untuk kehilangan data yang nyata, dan harus melalui prosedur pemulihan tersendiri dengan persetujuan pengelola TPQ. Jangan menimpa database yang sedang berjalan.

Jalur 018 → 022 sudah diuji sebelumnya di database PostgreSQL 18 sekali pakai yang berisi data. Keempat migrasi berhasil diterapkan dan semua kelas existing berstatus aktif. Uji itu memakai data sintetis, bukan salinan data VPS.

## Bukti yang perlu dicatat

Simpan untuk arsip:

- hash commit yang di-deploy;
- nama atau ID backup;
- output perintah migrasi;
- hasil `count(*)` migration_history;
- tanggal dan jam pelaksanaan;
- hasil uji langkah 7.
