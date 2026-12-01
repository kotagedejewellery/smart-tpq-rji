# Pemetaan status RJI Smart TPQ — 1 Desember 2026

Pemeriksaan ini membandingkan kebutuhan awal dengan kode dan catatan pengujian lokal. Ketersediaan implementasi bukan bukti penerimaan TPQ atau kesiapan produksi; pemeriksaan ini tidak menjalankan ulang tes dan tidak mengubah data.

## Tersedia dalam implementasi

| Area | Implementasi yang ditemukan | Bukti |
|---|---|---|
| Stack dan akses | SvelteKit, TypeScript, PostgreSQL dan Docker; sesi serta akun admin, guru dan wali; penugasan guru dan hubungan wali–santri. | [Dependensi](../app/package.json), [autentikasi](../app/src/lib/server/auth.ts), [akun](../app/src/lib/server/accounts.ts), [Compose](../compose.vps.yaml) |
| Master dan pembelajaran | Data kelas dan santri, perpindahan kelas, periode, draf dan pengiriman pertemuan, koreksi dengan alasan dan audit. Pendaftaran dan impor CSV tanpa NIS membuat ID sementara yang ditandai; admin dapat menggantinya dengan NIS resmi. | [Master](../app/src/lib/server/master.ts), [migrasi ID sementara](../app/migrations/018_student_temporary_identifier.sql), [pembelajaran](../app/src/lib/server/lessons.ts), [audit koreksi](../app/src/lib/server/audit.ts) |
| Monitoring dan ekspor | Dashboard, laporan harian hingga tahunan dan riwayat santri; ringkasan bulanan untuk perkembangan tahunan; CSV/Excel dan halaman cetak browser untuk PDF. | [Antarmuka](../app/src/routes/akses/+page.svelte), [laporan](../app/src/lib/server/lessons.ts), [Excel](../app/src/lib/server/report-excel.ts), [cetak kelas](../app/src/routes/laporan-kelas/+page.svelte) |
| Rapor | 17 komponen wajib berbobot sama; rata-rata dibulatkan satu desimal dan predikat dihitung; guru mengajukan, admin mengembalikan atau mengesahkan; wali membaca rapor disahkan, revisi membuat versi baru dan snapshot kehadiran mencakup semua kelas dalam periode. Aturan ini adalah aturan awal yang telah disetujui, masih memerlukan penerimaan penggunaan resmi. | [Perhitungan](../app/src/lib/report-scoring.ts), [alur rapor](../app/src/lib/server/report-cards.ts), [PRD](PRD.md) |
| Presensi guru | Catatan H, sesi, EV, TB dan jadwal tersedia; jadwal yang diimpor terpisah dari jam aktual. Makna H/EV/TB belum ditetapkan sebagai aturan resmi. | [Presensi guru](../app/src/lib/server/teacher-records.ts), [impor guru](../app/src/lib/server/teacher-history-import.ts) |
| Impor | CSV master serta pratinjau dan konfirmasi XLSX riwayat santri dan guru. Untuk santri, titik berarti Hadir, sel kosong tidak ditebak, dan tahun sumber dibatasi 2026 sesuai keputusan awal. | [Master](../app/src/lib/server/master.ts), [impor santri](../app/src/lib/server/history-import.ts), [impor guru](../app/src/lib/server/teacher-history-import.ts) |
| Deployment dan backup | Konfigurasi Compose/Caddy dan skrip Restic serta restore uji ada dalam proyek; migrasi dijalankan eksplisit. | [Compose](../compose.vps.yaml), [backup](../deploy/backup.sh), [uji restore](../deploy/restore-test.sh), [panduan](../README.md) |

## Bukti pengujian yang tercatat

- Setelah penerapan ID sementara, catatan pengerjaan melaporkan suite 55 lulus dan 5 dilewati, pemeriksaan tipe dan build lulus, serta uji migrasi baru dan peningkatan 017 ke 018 pada database terisolasi. Tes dilewati tidak dianggap lulus. Alur formulir juga diperiksa melalui Chrome lokal; `agent-browser` tidak tersedia. [Status implementasi](STATUS-IMPLEMENTASI.md); pengujian tidak dijalankan ulang pada pemeriksaan ini.
- Uji HTTP dengan data sintetis telah mencakup login/logout, validasi pertemuan, cakupan guru/wali, laporan, CSV dan Excel; uji ini tidak mencakup seluruh interaksi browser atau penerimaan TPQ. [Catatan uji](UJI-PENERIMAAN.md).
- Pratinjau 21 kelompok dari enam tab Angk. dengan 139 identitas dan penempatan sintetis menampilkan 5.702 dari 6.187 tanda; 485 tertahan karena tanggal tidak terbaca. Ini bukan rekonsiliasi identitas nyata, audit seluruh sumber, atau impor riil. [Analisis pemetaan](ANALISIS-PEMETAAN-IMPOR.md).
- Backup/restore dan migrasi pernah diuji secara lokal dengan data sintetis, bukan pada VPS TPQ. [Status implementasi](STATUS-IMPLEMENTASI.md), [README](../README.md).

## Belum selesai atau belum dibuktikan

1. **Penerimaan TPQ dan responsivitas menyeluruh:** seluruh 13 skenario masih menunggu pelaksanaan oleh perwakilan admin, guru dan wali, termasuk hasil cetak dan perangkat yang dipakai TPQ. Pemeriksaan browser sebelumnya bersifat terbatas; `agent-browser` tidak tersedia pada pemeriksaan terakhir. [Skenario](UJI-PENERIMAAN.md).
2. **Impor riwayat nyata:** seluruh kelompok/blok, nama dan riwayat penempatan belum dicocokkan dengan master data; belum ada bukti bahwa data riil sudah diimpor. `Angk.5` memiliki bulan yang tidak dikenali; blok guru mengandung baris tanpa tanggal dan centang FALSE yang memerlukan pemeriksaan manusia. [Analisis pemetaan](ANALISIS-PEMETAAN-IMPOR.md).
3. **Keputusan operasional:** arti H/EV/TB dan perlakuan kotak kosong, verifikasi hubungan wali, definisi persentase dan format resmi rapor masih memerlukan keputusan atau penerimaan TPQ. Aturan rapor awal sudah disetujui, bukan dianggap belum ada. [PRD](PRD.md).
4. **GitHub, VPS, HTTPS dan backup nyata:** pengguna menyatakan VPS dan domain tersedia namun menunda konfigurasi hingga integrasi auto-deploy GitHub. Pada pemeriksaan lokal `git status` menyatakan direktori ini bukan repositori Git; belum ada bukti auto-deploy terpasang. Server, HTTPS, backup di lokasi terpisah, retensi dan uji pemulihan nyata masih belum dibuktikan. [Compose](../compose.vps.yaml), [README](../README.md).
5. **Kesiapan produksi:** pengujian keamanan, aksesibilitas, kapasitas, SOP operator, perlindungan data dan rencana pemulihan masih memerlukan verifikasi sesuai lingkungan dan kebijakan TPQ. [PRD](PRD.md), [arsitektur](ARCHITECTURE.md).

**Pembaruan:** revisi rapor sekarang mengambil NIS resmi terkini jika tersedia dan mempertahankan identitas sebelumnya jika belum; rapor yang telah disahkan tetap menjadi snapshot. Perilaku ini diuji pada database sementara. [Pembuatan dan revisi rapor](../app/src/lib/server/report-cards.ts), [uji integrasi](../app/src/lib/server/report-cards.integration.test.ts).

## Usulan urutan

1. Tuntaskan verifikasi sumber dan peta identitas/kelas bersama TPQ; koreksi masalah sumber berdasarkan bukti dan periksa pratinjau sebelum impor nyata.
2. Ketika lingkungan uji online terpisah disiapkan, jalankan penerimaan dengan peran admin, guru dan wali; catat hasil dan perbaiki temuan yang terverifikasi. Pelaksanaannya menunggu lingkungan tersebut.
3. Pada tahap GitHub yang ditentukan pengguna, siapkan repositori dan CI/CD; setelah detail VPS diberikan, uji deploy, HTTPS, backup terenkripsi terpisah dan restore tanpa mereset data. Rencana VPS/domain dan integrasi auto-deploy memang ditunda pengguna.
4. Rekonsiliasi dokumentasi dan panduan operasional dengan hasil penerimaan serta deployment sebelum pemakaian resmi.
