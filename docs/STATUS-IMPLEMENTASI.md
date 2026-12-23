# Status implementasi RJI Smart TPQ

Pemeriksaan sumber: 23 Desember 2026 (versi sebelumnya 1–3 dan 21 Desember 2026), migrasi sampai `039`.

Dokumen ini memisahkan tiga hal:
- fitur yang tersedia dalam kode;
- bukti pengujian yang benar-benar dijalankan;
- hal yang masih harus dibuktikan.

Fitur yang tersedia dalam kode belum berarti sudah digunakan TPQ atau siap produksi. Aturan bisnis dirinci di [PRD](PRD.md) dan skenario penerimaan di [uji penerimaan](UJI-PENERIMAAN.md).

## Tersedia dalam proyek

| Area | Implementasi dan batas | Sumber |
|---|---|---|
| Aplikasi dan akses | SvelteKit, TypeScript, PostgreSQL. Login email dan kata sandi (minimal 8 karakter) dengan peran admin, guru, dan wali; otorisasi di server untuk setiap operasi. Reset kata sandi lewat email untuk guru dan wali (bila layanan email dikonfigurasi). Setelah admin mereset kata sandi, pengguna wajib menggantinya saat masuk. | [akses](../app/src/routes/akses/+page.svelte), [autentikasi](../app/src/lib/server/auth.ts), [hak akses](../app/src/lib/server/access.ts), [email](../app/src/lib/server/email.ts) |
| Santri | Daftar dan pencarian santri, biodata dan foto, impor CSV master dan biodata. ID sementara saat NIS kosong ditampilkan sebagai "NIS belum ada". Status Lulus/Keluar mengakhiri penempatan. Hapus hanya untuk santri tanpa riwayat. Setiap penambahan santri tercatat di audit (migrasi 036). | [master](../app/src/lib/server/master.ts), [santri](../app/src/lib/server/students.ts), [biodata](../app/src/lib/server/student-profile.ts) |
| Pendaftaran | Khusus admin: pendaftar baru → diterima/ditolak/dibatalkan. "Terima" membuat santri, penempatan, biodata, dan akun wali baru atau tautan ke wali yang ada dalam satu transaksi. Ada peringatan nama ganda dan email wali yang sudah terpakai. | [pendaftaran](../app/src/lib/server/registrations.ts), [migrasi 035](../app/migrations/035_student_registration.sql) |
| Angkatan, kelas, kenaikan | Kelas per angkatan dengan jilid dan wali kelas; daftar kelas dapat dicetak. Pindah kelas hanya oleh admin, termasuk pindah massal dan impor penempatan. Dari daftar santri kelas, admin dapat menambah santri baru, mengambil santri dari kelas lain, atau mengaktifkan kembali santri lulus/keluar (UAT 22 Des 2026); konfirmasi sebelum menyimpan, tanggal default hari ini, pilih semua dan bilah aksi menempel di ponsel (polish UI 23 Des 2026). Wizard kenaikan kelas (Naik/Tetap/Lulus/Keluar) disimpan sekaligus atau tidak sama sekali. | [angkatan](../app/src/lib/server/cohorts.ts), [kenaikan](../app/src/lib/server/promotion.ts) |
| Guru dan akun | Menu Guru: akun guru, kelas yang diajar, data diri. Akun dan Akses: akun wali dan tautan ke santri. Status akun dan reset kata sandi untuk semua peran. | [guru](../app/src/lib/server/teachers.ts), [akun](../app/src/lib/server/accounts.ts) |
| Semester, jadwal, libur | Semester Ganjil/Genap. Jadwal KBM per semester (slot kelas/kegiatan, sesi, tempat, pengajar, seragam per hari; satu isian untuk beberapa atau semua kelas satu angkatan, pengajar per kelas, disimpan semua atau tidak sama sekali — UAT 22 Des 2026; jam terisi dari jam kelas tersering dan guru tunggal terpilih otomatis — 23 Des 2026) dengan penolakan bentrok kelas, peringatan guru ganda, salin jadwal, dan cetak. Hari libur nasional/cuti bersama (usulan SKB 2026–2027, tanda "Berubah menurut SKB" bila daftar direvisi, pengingat di Dashboard, tombol usulan yang menyebut bila daftar SKB tahun semester belum tersedia) dan libur TPQ. | [semester](../app/src/lib/server/periods.ts), [jadwal](../app/src/lib/server/schedule.ts), [libur](../app/src/lib/server/holidays.ts) |
| Pembelajaran | Draf lalu kirim. Hadir wajib jilid, halaman, kelancaran, dan adab. Tanggal tidak boleh melewati hari ini (WIB). Koreksi dengan alasan dan audit rinci. Draf dapat dihapus oleh pembuatnya atau admin. | [pertemuan](../app/src/lib/server/lessons.ts), [penghapusan](../app/src/lib/server/deletion.ts) |
| Presensi guru | H, Sesi 1–3, EV, TB, keterangan. Guru mengisi sendiri untuk hari ini, admin mengoreksi tanggal lain. UAT 22 Des: admin dapat membuka/menutup pengisian per bulan (seluruh TPQ); selama dibuka guru melengkapi hari yang terlewat di bulan itu sampai hari ini, tercatat di audit (migrasi 039). Polish 23 Des: status pengisian di atas halaman, konfirmasi buka/tutup, pengingat di Dashboard admin, dan daftar hari terjadwal yang belum diisi untuk guru (tanpa migrasi). Jam amal per hari dari admin. Rekap bulanan per guru dan seluruh guru, dengan cetak dan Excel. | [catatan guru](../app/src/lib/server/teacher-records.ts), [rumus](../app/src/lib/teacher-attendance.ts) |
| Pemantauan dan laporan | Dasbor per peran: "Hari ini", peringkat santri, kartu harian wali, dan pemantauan harian admin (tunggakan per kelas, alpa, presensi guru, pengingat hari libur). Laporan kelas, riwayat santri, evaluasi tahunan. Rekap TPQ pekanan/bulanan/semester. Tersedia CSV/Excel dan cetak/PDF. | [pemantauan](../app/src/lib/server/monitoring.ts), [rekap](../app/src/lib/server/tpq-recap.ts), [Excel](../app/src/lib/server/report-excel.ts) |
| Rapor | Format "Evaluasi Hasil Belajar", 16 komponen: rata-rata dari Pokok + Penunjang yang terisi, Akhlaq terpisah. Rapor lama tetap memakai aturan 17 komponen. Alur ajukan, kembalikan/sahkan, revisi. Saat disahkan, rapor menyimpan nama Mudir dan wali kelas secara permanen. Rata-rata kelas hanya untuk admin/guru. Cetak satuan dan massal per kelas. QR verifikasi ke halaman publik `/verifikasi/<kode>` (migrasi 037). | [rapor](../app/src/lib/server/report-cards.ts), [aturan nilai](../app/src/lib/report-scoring.ts), [dokumen](../app/src/lib/RaporDocument.svelte), [verifikasi](../app/src/routes/verifikasi/[token]/+page.svelte) |
| Mudir | Masa jabatan Mudir dengan riwayat. Nama tampil untuk semua peran; nomor HP dan biodata (jenis kelamin, tempat/tanggal lahir, alamat, pendidikan; migrasi 038, UAT 22 Des 2026) hanya admin. Tempat penandatanganan diatur admin. Blok "Mengetahui, Mudir" di dokumen cetak. | [mudir](../app/src/lib/server/mudir.ts) |
| Audit | Riwayat Audit (admin) dengan filter modul dan pelaku: akun, santri, pendaftaran, kelas, semester/libur, jadwal, Mudir, pembelajaran, presensi guru dan jam amal, rapor. Kata sandi tidak dicatat. | [audit](../app/src/lib/server/audit.ts) |
| Impor riwayat | XLSX riwayat santri dan guru melalui pratinjau. Tahun sumber 2026; titik berarti hadir; sel kosong tidak ditebak. Jadwal `JAM AMAL` disimpan terpisah dari jam aktual. | [impor santri](../app/src/lib/server/history-import.ts), [impor guru](../app/src/lib/server/teacher-history-import.ts) |
| Deployment | GitHub Actions menjalankan pemeriksaan (tipe, test, migrasi, bootstrap, build, Chrome) lalu deploy lewat SSH ke VPS. Sebelum migrasi baru yang aman diterapkan, database disalin (`pg_dump`). Migrasi berisiko menghentikan deploy untuk dijalankan manual. Skrip backup/restore Restic tersedia. | [workflow](../.github/workflows/deploy.yml), [migrasi deploy](../deploy/apply-new-migrations.sh), [backup](../deploy/backup.sh), [uji restore](../deploy/restore-test.sh) |

## Bukti pengujian

### 21 Desember 2026

Semua pengujian memakai database PostgreSQL sementara dengan data sintetis; database dihapus setelah selesai.

- **Suite lengkap:** 168 tes lulus, 7 dilewati (tes yang butuh workbook sumber atau database khusus). Tes yang dilewati tidak dihitung lulus.
  - Pemeriksaan tipe (`npm run check`): 0 kesalahan.
  - Build berhasil.
  - Pemeriksaan Chrome untuk tata letak dasbor dan login lulus.
- **Tes baru:**
  - audit penambahan santri dan jam amal;
  - penolakan pertemuan bertanggal masa depan;
  - tampilan "NIS belum ada";
  - verifikasi QR rapor (berlaku, sudah diganti, draf, kode salah);
  - rata-rata kelas tidak dikirim ke wali;
  - deteksi perubahan SKB: hari libur tersimpan yang tidak ada di daftar terbaru atau berbeda jenis diberi keterangan, sedangkan libur TPQ dan tahun di luar daftar tidak;
  - pengingat hari libur di pemantauan admin (tahun tanpa daftar SKB dan hari libur yang berubah), ditolak 403 untuk guru.
- **Pemeriksaan di browser (Chrome) pada server build:**
  - QR rapor terbaca dan berisi alamat verifikasi yang benar;
  - rapor tetap satu halaman A4;
  - halaman verifikasi terbuka tanpa login di lebar 390 dan 1366 px, tanpa nilai per materi;
  - setelah revisi disahkan, kode lama berstatus "sudah diganti";
  - cetak massal memuat QR untuk tiap rapor;
  - wali tidak melihat kolom "Rata-rata kelas".
- **Pemeriksaan hari libur di browser (agent-browser) pada server build:**
  - Dashboard admin menampilkan pengingat SKB 2028 dan cuti bersama yang tidak ada di SKB;
  - tautan "Periksa di menu Semester" membuka menu Semester;
  - hari libur itu bertanda "Berubah menurut SKB" dengan keterangan tanggalnya, disertai pemberitahuan cara menindaklanjutinya.
- **Skrip regresi menu Semester** (`check-dashboard-ui.mjs`): untuk semester tanpa daftar SKB, tombol usulan bertuliskan "Daftar SKB 2028 belum tersedia" dan tidak aktif (sebelumnya keliru menulis "Libur nasional sudah diisi"), dan tetap muat di lebar 390 px.
- **Fitur 17–21 Desember** (jadwal, libur, presensi guru, pemantauan, rekap, kenaikan kelas, pendaftaran, cetak massal) masing-masing diuji end-to-end di browser dengan data sintetis saat dibangun.
- **Pemeriksaan migrasi:** migrasi 034–039 dinilai aman oleh pemeriksa migrasi deploy (tanpa `DROP`, `DELETE`, maupun `UPDATE`), sehingga deploy otomatis akan menerapkannya. Deteksi perubahan SKB tidak menambah migrasi.

### 1–3 Desember 2026 (ringkas)

- Suite saat itu: 52–57 tes lulus, 3–5 dilewati. Pengujian migrasi dan bootstrap terpisah lulus.
- **Uji HTTP** dengan akun sintetis: masuk/keluar, validasi pengiriman pertemuan, laporan, pembatasan guru/wali, CSV/Excel, dan riwayat anak.
- **Impor riwayat santri:** 21 kelompok dari enam tab Angk. dengan 139 identitas sintetis. Sebanyak 5.702 dari 6.187 tanda tampil; 485 tanda di `Angk.5` ditahan karena tanggalnya tidak terbaca.
- **Impor guru:** blok `NOV.26` dan `JAM AMAL` diuji. Tanggal kosong pada NOV mencegah konfirmasi. Rinciannya di [pemetaan impor](ANALISIS-PEMETAAN-IMPOR.md).
- **Backup dan restore:** diuji dengan Restic dan database sintetis di penyimpanan lokal sementara. Ini bukan bukti backup di VPS.
- **Batas unggah:** 2.900.000 byte; XLSX santri lolos ke pratinjau.

## Belum dibuktikan atau masih perlu dikerjakan

1. **Penerimaan TPQ.** Ke-24 skenario di [uji penerimaan](UJI-PENERIMAAN.md) belum dilaksanakan maupun disetujui. Uji akan dilakukan bersama admin, guru, dan wali di lingkungan uji online, termasuk cetak dan pemindaian QR di perangkat dan printer TPQ.
2. **Produksi.** Alur deploy otomatis tersedia, tetapi dokumen ini tidak memeriksa hasil run GitHub Actions terakhir maupun versi yang sedang berjalan di VPS. `ORIGIN` di `compose.production.yml` sudah berisi domain publik, yang dipakai QR rapor; tetap periksa QR hasil cetak dari server produksi. Konfigurasi `RESEND_API_KEY` dan `EMAIL_FROM` untuk reset lewat email belum diperiksa.
3. **Backup.** Salinan sebelum migrasi disimpan di VPS yang sama, tidak terenkripsi, dan tidak dihapus otomatis. Masih perlu:
   - backup terjadwal terenkripsi ke lokasi terpisah (`deploy/backup.sh` belum dijadwalkan);
   - retensi;
   - penanggung jawab;
   - uji pemulihan di lingkungan sebenarnya.
4. **Impor riwayat nyata.** Seluruh blok dan pemetaan santri serta guru belum diverifikasi. Cocokkan setiap pratinjau, identitas, dan penempatan sebelum menyimpan. Tanda tanpa tanggal dan kotak FALSE pada tanggal mendatang perlu ditinjau di sumbernya. Lihat [pemeriksaan sumber](ANALISIS-SUMBER-IMPOR.md).
5. **Pemeliharaan tahunan.** Daftar usulan libur nasional perlu ditambah setelah SKB tahun berikutnya terbit; saat ini sampai 2027. Dashboard admin mengingatkan bila semester mendatang belum tercakup. Langkahnya ada di [panduan operasional](PANDUAN-OPERASIONAL.md#6-tugas-admin-yang-perlu-bantuan-server).
6. **Sisa kerapian.** `compose.vps.yaml` dan `deploy/Caddyfile` adalah konfigurasi lama yang tidak dipakai di VPS (panduan operasional memakai `compose.production.yml` + Traefik). Folder `app/src/routes/demo` kosong.
7. **Keputusan TPQ** yang masih terbuka tercatat di [PRD bagian 11](PRD.md#11-keputusan).

Urutan yang disarankan:
1. Siapkan lingkungan uji online dan jalankan uji penerimaan bersama TPQ.
2. Tetapkan dan uji backup terpisah.
3. Verifikasi impor data nyata melalui pratinjau.
4. Mulai pemakaian dengan pendampingan operator.
