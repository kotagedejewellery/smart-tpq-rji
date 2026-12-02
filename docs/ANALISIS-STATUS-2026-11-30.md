# Analisis status implementasi RJI Smart TPQ

> Catatan historis: dokumen ini menggambarkan tahap sebelumnya; mode demo telah dihapus dari kode lokal. Lihat status implementasi untuk kondisi terkini.

> Dokumen ini adalah snapshot historis. Lihat [status implementasi terbaru](STATUS-IMPLEMENTASI.md) untuk perkembangan berikutnya.

Pemeriksaan source dan dokumentasi pada 30 November 2026. **Tersedia** berarti fungsi ada di kode aplikasi; bukan pernyataan bahwa telah diterima TPQ atau siap produksi. Dokumen ini tidak menjalankan tes ulang atau memeriksa VPS. [PRD](PRD.md) dan [status lama](STATUS-IMPLEMENTASI.md) memuat keterangan yang belum mengikuti sejumlah keputusan dan implementasi terbaru.

## Tersedia di aplikasi

| Area | Temuan dan sumber |
|---|---|
| Stack dan aplikasi | SvelteKit, TypeScript, PostgreSQL, Docker; `/` menuju `/akses`, sedangkan `/demo` memakai data sintetis. [Dependensi](../app/package.json), [README](../README.md). |
| Akun dan akses | Email/kata sandi, bootstrap admin, pembuatan dan status akun, reset akun lain oleh admin, perubahan kata sandi sendiri, penugasan guru dan relasi wali. Pendaftaran publik dinonaktifkan. [Auth](../app/src/lib/server/auth.ts), [akun](../app/src/lib/server/accounts.ts), [akses](../app/src/lib/server/access.ts). |
| Data utama | Kelas, santri, status, pindah kelas dengan riwayat, periode semester; impor santri CSV dengan pratinjau/konfirmasi dan validasi. [Master](../app/src/lib/server/master.ts), [periode](../app/src/lib/server/periods.ts), [antarmuka](../app/src/routes/akses/+page.svelte). |
| Pertemuan | Draf, pengiriman, validasi, pembatasan kelas dan koreksi pertemuan terkirim dengan alasan dan audit. [Pembelajaran](../app/src/lib/server/lessons.ts), [audit](../app/src/lib/server/audit.ts), [tes integrasi](../app/src/lib/server/lessons.integration.test.ts). |
| Monitoring | Dashboard bulanan, laporan kelas harian/pekanan/bulanan/tahunan dan riwayat santri; ringkasan bulanan pada pilihan tahunan. Data draf tidak masuk laporan. [Pembelajaran](../app/src/lib/server/lessons.ts), [antarmuka](../app/src/routes/akses/+page.svelte). |
| Ekspor | Laporan kelas CSV dan Excel. Riwayat santri CSV, Excel dan halaman cetak untuk disimpan sebagai PDF. [API kelas](../app/src/routes/api/reports/excel/+server.ts), [API santri](../app/src/routes/api/progress/export/+server.ts), [cetak santri](../app/src/routes/perkembangan/[id]/+page.server.ts). |
| Rapor | 17 komponen, nilai rata-rata satu desimal dan predikat sesuai aturan awal; draf, pengajuan, pengembalian, pengesahan, revisi dan cetak rapor yang disahkan. Snapshot mempertahankan riwayat; kehadiran dihitung terpisah. [Perhitungan](../app/src/lib/report-scoring.ts), [alur](../app/src/lib/server/report-cards.ts), [cetak](../app/src/routes/rapor/[id]/+page.server.ts), [README](../README.md). |
| Presensi guru | Pencatatan kegiatan dan waktu datang/pulang, perhitungan durasi, validasi jam, audit dan rekap. [Implementasi](../app/src/lib/server/teacher-records.ts), [perhitungan](../app/src/lib/teacher-attendance.ts). |
| Audit dan infrastruktur | Audit untuk peristiwa penting, termasuk detail koreksi pembelajaran bagi admin; migrasi 001–013, Compose VPS/Caddy, skrip backup dan uji restore terisolasi. [Audit](../app/src/lib/server/audit.ts), [Compose](../compose.vps.yaml), [backup](../deploy/backup.sh), [restore](../deploy/restore-test.sh). |

## Sebagian atau masih memerlukan keputusan

- **Ekspor kelas ke PDF:** antarmuka laporan kelas menyediakan CSV dan Excel, sedangkan cetak/PDF ditemukan pada laporan santri dan rapor; tombol/halaman khusus cetak laporan kelas belum terlihat pada [antarmuka](../app/src/routes/akses/+page.svelte). PRD F5 meminta PDF dan Excel sesuai cakupan.
- **Format dan aturan rapor:** aturan awal disetujui pengguna dan diimplementasikan, tetapi kesesuaian sebagai aturan resmi, bentuk tanda tangan/stempel, serta tampilan teks Arab pada perangkat TPQ memerlukan penerimaan. [PRD F4](PRD.md), [perhitungan](../app/src/lib/report-scoring.ts).
- **Presensi guru:** arti H, EV, TB dan penggunaan centang sebagai penilaian resmi masih belum pasti; belum tepat menyimpulkan kode tersebut identik atau menetapkan bobot resmi. [Analisis presensi](ANALISIS-PRESENSI.md), [implementasi](../app/src/lib/server/teacher-records.ts).
- **Impor:** yang terlihat adalah impor CSV data santri baru; impor riwayat presensi spreadsheet dengan pemetaan titik, kosong, tanggal, dan validasi belum dibuktikan. [Antarmuka](../app/src/routes/akses/+page.svelte), [PRD F2](PRD.md).
- **Pemulihan akun:** admin dapat mereset akun lain; pemulihan mandiri admin belum tersedia. [Akun](../app/src/lib/server/accounts.ts). Prosedur aman untuk kehilangan akses seluruh admin tetap perlu ditentukan.
- **Dokumentasi:** [status lama](STATUS-IMPLEMENTASI.md) menyatakan login, rapor, laporan dan penyimpanan belum diimplementasikan; kesimpulan tersebut tidak lagi sesuai source. PRD dan dokumen arsitektur juga masih menyimpan keputusan yang sudah dijawab pengguna sebagai pertanyaan terbuka. Rekonsiliasi diperlukan agar menjadi sumber operasional yang andal.

## Belum dibuktikan untuk penggunaan nyata

1. Deploy pada VPS TPQ, domain, HTTPS, konfigurasi rahasia dan pemeriksaan lingkungan sebenarnya. [README](../README.md).
2. Lokasi backup terpisah, jadwal, retensi, pemantauan dan pengujian pemulihan operasional. README mencatat uji backup/restore dengan data sintetis dan lokasi sementara, yang tidak membuktikan kesiapan VPS. [README](../README.md).
3. Penerimaan admin, guru dan wali dengan data representatif; verifikasi identitas/relasi dan mutu data sebelum impor data riil; pengujian cetak/PDF pada perangkat dan printer TPQ. [PRD](PRD.md).
4. Kebijakan privasi, retensi, penanganan insiden, petugas operasional serta target ketersediaan dan pemulihan. [PRD](PRD.md).
5. Pengujian beban, keamanan dan aksesibilitas menyeluruh pada lingkungan target. Adanya tes dan pemeriksaan lokal tidak membuktikan seluruh kondisi produksi.

## Urutan yang disarankan

1. Tutup celah laporan PDF kelas jika memang dibutuhkan; periksa kesesuaian angka, hak akses dan responsivitas hasil cetak.
2. Rekonsiliasi aturan dan dokumen berdasarkan keputusan yang telah disetujui, serta konfirmasi arti kode presensi guru dan format resmi rapor.
3. Lakukan UAT terstruktur berdasarkan peran dan contoh data TPQ, termasuk koreksi, pindah kelas, rapor, ekspor dan kasus data kosong.
4. Tentukan domain/VPS dan lokasi backup terpisah, terapkan konfigurasi secara aman, uji restore dan jalankan uji akhir sebelum peluncuran.

Notifikasi otomatis, pembayaran, integrasi eksternal dan aplikasi mobile native tidak termasuk lingkup awal [PRD](PRD.md); status tidak tersedia pada versi awal bukan otomatis cacat.