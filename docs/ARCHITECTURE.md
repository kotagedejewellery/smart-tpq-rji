# Arsitektur - RJI Smart TPQ

Diperbarui 21 Desember 2026 (versi sebelumnya 1 dan 3 Desember 2026); migrasi sampai `037`.

Status: implementasi dan alur deploy otomatis sudah tersedia. Penerimaan TPQ dan backup terpisah belum dibuktikan; lihat [status implementasi](STATUS-IMPLEMENTASI.md). Rancangan ini tidak menyatakan sistem siap produksi.

```text
Browser admin / guru / wali          Siapa pun yang memindai QR rapor
            | HTTPS                               | HTTPS, tanpa login
            +------------------+------------------+
                               |
             Traefik existing di VPS (jaringan `proxy`)
             host smart-tpq.kotagedejewellery.tech
                               |
        Container app: SvelteKit + TypeScript (adapter Node)
        halaman + server routes /api/* + aturan akses + ekspor
                               | jaringan privat Compose
                  PostgreSQL 18 (volume persisten)
                               |
        pg_dump sebelum migrasi (VPS yang sama) | Restic: skrip tersedia, belum dijadwalkan
```

- Tidak ada layanan API terpisah. Halaman membaca dan mengubah data lewat server routes SvelteKit di `app/src/routes/api`. Aturan bisnis ada di `app/src/lib/server`.
- Sesi memakai Better Auth (email dan kata sandi). `hooks.server.ts` mewajibkan login untuk semua halaman, kecuali login, lupa/atur ulang kata sandi, dan `/verifikasi/*`.
- Email reset kata sandi dikirim lewat API Resend (`RESEND_API_KEY`, `EMAIL_FROM`). Tanpa konfigurasi ini, reset lewat email tidak tersedia, tetapi admin tetap bisa mereset kata sandi.
- Cetak/PDF memakai cetak browser dengan CSS A4. XLSX dibuat dengan ExcelJS, dan QR dibuat di browser dengan `qrcode-generator`.

## Peta modul

| Area | Server (`app/src/lib/server`) | Halaman / API utama |
|---|---|---|
| Akses dan akun | `auth`, `access`, `accounts`, `password`, `email` | `/login`, `/lupa-kata-sandi`, `/atur-ulang-kata-sandi`, `/ganti-kata-sandi`, `/api/accounts`, `/api/access-links`, `/api/me` |
| Santri dan pendaftaran | `master`, `students`, `student-profile`, `student-profile-import`, `registrations`, `master-request` | `/akses` (menu Santri, Pendaftaran), `/api/students`, `/api/registrations` |
| Angkatan, kelas, kenaikan | `cohorts`, `promotion` | `/akses` (Kelas), `/daftar-kelas`, `/api/classes`, `/api/cohorts`, `/api/promotions` |
| Guru dan Mudir | `teachers`, `mudir` | `/akses` (Guru, Profil Saya, Mudir), `/api/teachers`, `/api/mudir`, `/api/institution` |
| Semester, jadwal, libur | `periods`, `schedule`, `holidays` | `/jadwal-kbm`, `/api/periods`, `/api/schedule`, `/api/holidays` |
| Pembelajaran | `lessons`, `deletion` | `/akses` (Pembelajaran), `/api/lessons` |
| Presensi guru | `teacher-records`, `teacher-history-import` | `/rekap-guru`, `/api/teacher-attendance` |
| Pemantauan dan laporan | `monitoring`, `tpq-recap`, `report-excel`, `history-import` | dasbor `/akses`, `/laporan-kelas`, `/perkembangan/[id]`, `/rekap-tpq`, `/api/dashboard`, `/api/reports`, `/api/recap`, `/api/progress`, `/api/history` |
| Rapor | `report-cards` | `/rapor`, `/rapor-kelas`, `/api/report-cards`, `/verifikasi/[token]` (publik) |
| Audit | `audit` | `/akses` (Riwayat Audit), `/api/audit` |

## Akses

Setiap operasi dan ekspor memeriksa identitas serta cakupan di server; tampilan menu bukan pengaman.

- **Admin**
  - Mengelola akun, santri, pendaftaran, angkatan/kelas, perpindahan dan kenaikan kelas, semester, jadwal, libur, Mudir, dan jam amal.
  - Mengoreksi pertemuan dan presensi guru.
  - Mengesahkan atau mengembalikan rapor.
  - Membaca audit.
  - Semua mutasi admin berjalan di `adminTransaction`, yang menolak peran lain dengan 403.
- **Guru**
  - Mencatat pembelajaran dan menyusun rapor pada kelas yang diajarnya (`authorizeClass`). Dapat mengoreksi pertemuan dengan alasan.
  - Mengisi presensi sendiri hanya untuk hari ini.
  - Tidak dapat memindahkan santri antarkelas.
- **Wali**
  - Hanya dapat membaca data anak yang ditautkan: kartu harian, riwayat, jadwal, dan rapor yang disahkan.
  - Tidak menerima matriks kelas maupun rata-rata kelas. `getReportCard` tidak menyertakan `classAverages` untuk peran wali.
- **Publik**
  - Hanya dapat membuka `/verifikasi/<kode>` dengan ringkasan rapor yang disahkan (lihat bawah).

Pertemuan terkirim adalah sumber pemantauan, rekap, dan rapor; draf tidak dihitung. Tanggal pertemuan tidak boleh melewati hari ini (WIB, `jakartaToday`). Audit mencatat perubahan penting beserta pelaku dan waktunya, termasuk penambahan santri (`student_creation_audit`, migrasi 036) dan perubahan jam amal.

## Data dan migrasi

- Skema dibangun oleh migrasi SQL berurutan di `app/migrations` (001–037), dijalankan oleh `app/scripts/migrate.mjs`. Checksum setiap migrasi disimpan di `migration_history`.
- Migrasi bersifat maju dan aditif. Migrasi lama tidak diubah setelah dipakai. Deploy, build, dan startup tidak pernah mereset database.
- Rapor yang disahkan adalah snapshot: nilai, aturan komponen (16 untuk rapor baru, 17 untuk rapor lama), serta nama Mudir dan wali kelas saat pengesahan. Revisi membuat versi baru dan tidak mengubah versi lama.
- Impor riwayat santri dan guru melalui pratinjau dan validasi. Jadwal `JAM AMAL` disimpan terpisah dari jam aktual.

## Integrasi dan deploy

`.github/workflows/deploy.yml` berjalan setiap kali ada push ke `main`.

1. **Job pemeriksaan** (runner GitHub, PostgreSQL 18 sebagai service):
   - `npm ci`;
   - migrasi;
   - `npm run check`;
   - `npm test`;
   - uji migrasi pada database terpisah;
   - uji bootstrap admin;
   - build;
   - pemeriksaan Chrome untuk login dan dasbor;
   - validasi `compose.production.yml`.
2. **Job deploy** (SSH ke VPS, direktori `/opt/apps/sistem-smart-tpq`), hanya jika pemeriksaan lulus:
   1. `git merge --ff-only` ke commit yang diuji.
   2. `docker compose build app`.
   3. `deploy/apply-new-migrations.sh`:
      - menyalin database dengan `pg_dump` ke `$HOME/backups/sistem-smart-tpq`;
      - menjalankan `migrate.mjs --new-only`.

      Migrasi yang mengandung `DROP`, `TRUNCATE`, `DELETE FROM`, `UPDATE … SET`, atau `ALTER COLUMN TYPE`, serta migrasi lama yang berubah, menghentikan deploy agar dijalankan manual.
   4. Memastikan checksum `migration_history` sama dengan berkas migrasi.
   5. `docker compose up -d app`.
   6. Menunggu health check.

Konfigurasi produksi memakai `compose.production.yml` dengan Traefik existing. `compose.vps.yaml` dan `deploy/Caddyfile` adalah konfigurasi lama dan tidak dipakai. `deploy/backup.sh` dan `deploy/restore-test.sh` (Restic) tersedia, tetapi belum dijadwalkan dan belum memakai penyimpanan terpisah.

## Hari libur dan daftar SKB (21 Desember 2026)

- Tabel `holiday` (migrasi 034) menyimpan rentang tanggal untuk seluruh TPQ, dengan jenis `nasional`, `cuti`, atau `tpq`. Tabel ini tidak terikat ke semester. Perubahannya tercatat di `holiday_audit`. Hanya admin yang mengelolanya.
- Satu aturan dipakai di semua modul: hari terjadwal adalah hari Jadwal KBM yang bukan hari libur. Aturan ini dipakai di `monitoring` (tunggakan), `teacher-records` (persentase presensi guru), `tpq-recap`, `lessons`, dan `schedule` ("Hari ini"), melalui `holidayOn`, `holidayDates`, dan `periodHolidays`.
- Daftar libur nasional dan cuti bersama SKB disimpan di `app/src/lib/national-holidays.ts` (saat ini 2026–2027). Modul ini dipakai bersama oleh server dan antarmuka. Tidak ada API eksternal. Daftar menjadi usulan di **Isi libur nasional**, dan admin meninjaunya sebelum disimpan.
- **Deteksi perubahan.** `skbChange` membandingkan hari libur nasional/cuti yang tersimpan dengan daftar terbaru. Hasilnya adalah keterangan bila suatu tanggal tidak lagi ada atau tercatat dengan jenis lain; tahun di luar daftar dan libur TPQ diabaikan.
  - `holidayCalendar` menyertakan keterangan itu sebagai `skbChange` per hari libur, sehingga menu Semester dapat menampilkan tanda "Berubah menurut SKB". Fungsi ini juga mengembalikan `missingYears` (tahun semester tanpa daftar SKB). Bila tidak ada usulan dan `missingYears` terisi, tombol usulan di `HolidayWorkspace` bertuliskan "Daftar SKB … belum tersedia", bukan "Libur nasional sudah diisi".
  - `holidayReminder`, yang dipanggil `adminMonitoring` (`/api/dashboard/monitoring`), mengembalikan dua hal: tahun semester yang belum selesai tetapi belum tercakup daftar SKB (`missingYears`), dan hari libur tersimpan yang berubah (`changed`). Hasilnya tampil di Dashboard admin, bagian "Perlu perhatian".
  - Data tersimpan tidak pernah diubah otomatis. Memperbarui daftar SKB cukup dengan mengubah berkas lalu deploy ulang, tanpa migrasi.

## Pengesahan dan verifikasi rapor (21 Desember 2026)

Pengesahan rapor bersifat hibrida:
- **Sistem** mencatat siapa yang mengesahkan dan kapan, lalu membekukan isi rapor.
- **Dokumen cetak** tetap ditandatangani basah oleh wali kelas dan Mudir, dan dapat dicap.

Rapor tidak memuat gambar tanda tangan.

- Setiap baris `report_card` memiliki `verification_token`: 32 karakter hex acak (dari `gen_random_uuid()`) dengan indeks unik (migrasi 037). Token dibuat lewat default kolom, sehingga migrasi tidak memerlukan `UPDATE` dan lolos deploy otomatis.
- `RaporDocument.svelte` menampilkan QR (level M, 22 mm saat dicetak) berisi `<origin>/verifikasi/<token>`, beserta alamat yang dapat diketik. Origin diambil dari URL halaman, sehingga `ORIGIN` produksi harus berupa domain publik.
- `verifyReportCard` hanya menerima token berformat valid milik rapor yang disahkan. Fungsi ini hanya mengembalikan ringkasan:
  - nama santri, NIS, kelas, tahun ajaran, semester, revisi, rata-rata, dan predikat;
  - tanggal pengesahan, nama Mudir, dan nama pengesah;
  - apakah revisi ini masih yang terbaru.

  Nilai per materi tidak dikembalikan.
- Halaman `/verifikasi/[token]` tidak memerlukan login dan mengirim header `cache-control: no-store`, `x-robots-tag: noindex, nofollow`, dan `referrer-policy: no-referrer`. Halaman ini menampilkan salah satu dari tiga status: berlaku, sudah diganti revisi yang lebih baru, atau tidak dikenali.

## Penyajian rapor kelas dan cetak (3 Desember 2026, masih berlaku)

`GET /api/report-cards/class?classId=...&periodId=...&offset=...` memeriksa akses kelas admin/guru, lalu membaca rekap serta halaman berisi 25 santri dalam transaksi repeatable-read.
- Wali tidak memperoleh endpoint matriks kelas.
- Cakupan menggabungkan keanggotaan pada akhir periode dengan santri yang sudah memiliki rapor pada kelas/semester tersebut.
- Simpan per baris memakai endpoint rapor existing dengan pemeriksaan versi; tidak ada endpoint mutasi massal.

`/rapor-kelas` mencetak semua rapor yang disahkan dalam satu kelas/semester, masing-masing dengan QR sendiri. Identitas pengesah memakai `approvedByName` pada audit pengesahan, dengan nama akun sebagai cadangan untuk catatan lama. Grafik memilih rapor terakhir yang disahkan per semester dari daftar yang sudah dibatasi aksesnya di server.

Perubahan di editor individual mengirim nomor perubahan ke matriks. Penyegaran:
- menunggu request matriks selesai;
- memperbarui baris yang tidak sedang diedit dan rekapnya;
- mempertahankan nilai serta versi dasar baris yang belum disimpan.

Perbedaan versi, status, atau ID rapor ditandai sebagai konflik, dan tombol simpan dinonaktifkan sampai pengguna memuat ulang dengan konfirmasi.

Untuk santri pindahan, endpoint matriks membedakan `otherReportExists` dari santri yang belum memiliki rapor. Rekap `elsewhere` tidak dihitung sebagai `missing`. `otherReportId` hanya tersedia bagi admin atau guru yang ditugaskan di kelas rapor asal. Nilai dan identitas kelas rapor asal tidak dimuat dalam matriks kelas tujuan.
