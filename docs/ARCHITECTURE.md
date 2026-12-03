# Arsitektur - RJI Smart TPQ

Status: implementasi lokal tersedia; deployment dan penerimaan TPQ belum dibuktikan. Diperbarui 1 Desember 2026.

```text
Browser admin / guru / wali santri
             | HTTPS pada VPS yang telah dikonfigurasi
       Traefik existing pada VPS 1
             |
    SvelteKit + TypeScript
    antarmuka + server routes + aturan akses
             | jaringan privat
         PostgreSQL -- backup terenkripsi ke lokasi terpisah
```

Aplikasi berjalan di Node.js dalam container. Antarmuka menggunakan server routes untuk membaca dan mengubah data, termasuk ekspor; tidak ada layanan API terpisah. PostgreSQL memakai volume persisten pada konfigurasi VPS. Server dan pemulihan sebenarnya masih perlu disiapkan dan diuji sebelum produksi.

## Modul dan akses

- Admin mengelola akun, santri, kelas, periode dan penautan; dapat mengoreksi pertemuan serta mengesahkan atau mengembalikan rapor.
- Guru mengelola pembelajaran dan rapor pada kelas yang ditugaskan, termasuk koreksi pertemuan dengan alasan.
- Wali memiliki akses baca untuk anak yang terhubung dan rapor yang disahkan. Prosedur verifikasi hubungan sebelum penautan masih harus ditetapkan TPQ.
- Pertemuan terkirim menjadi sumber monitoring; draf tidak dihitung. Audit mencatat perubahan penting.
- Rapor memakai 17 komponen wajib berbobot sama, jilid opsional, capaian dan status. Snapshot yang disahkan mempertahankan isi historis; revisi membuat versi baru.
- Impor riwayat santri dan guru menggunakan pratinjau dan validasi. Jadwal jam amal guru disimpan terpisah dari jam aktual.
- Cetak browser mendukung penyimpanan PDF; ExcelJS menghasilkan XLSX. Setiap operasi dan ekspor memeriksa identitas serta cakupan di server.

Data aplikasi dan koneksi database berada di server. Migrasi bersifat maju dan dijalankan secara eksplisit; deploy tidak mereset database. Konfigurasi VPS 1 menggunakan Traefik existing dan Compose, dengan Restic untuk backup dan restore uji terisolasi. Hasil uji lokal serta batasnya dirinci di [status implementasi](STATUS-IMPLEMENTASI.md) dan [README](../README.md).

Domain yang ditetapkan adalah `smart-tpq.kotagedejewellery.tech`; deployment dan auto-deploy belum terbukti sampai diuji pada VPS dan GitHub. Penyimpanan backup terpisah, pemulihan operasional, penerimaan pengguna dan kebijakan data pribadi masih perlu ditentukan atau dibuktikan. Rancangan ini tidak menyatakan sistem siap produksi.

## Penyajian rapor kelas dan cetak (3 Desember 2026)

`GET /api/report-cards/class?classId=...&periodId=...&offset=...` memeriksa akses kelas admin/guru dan membaca rekap serta halaman 25 santri dalam transaksi repeatable-read. Wali tidak memperoleh endpoint matriks kelas. Cakupan menggabungkan keanggotaan pada akhir periode dengan santri yang sudah memiliki rapor pada kelas/semester tersebut. Simpan per baris memakai endpoint rapor existing dengan pemeriksaan versi; tidak ada endpoint bulk mutation baru.

Identitas pengesah memakai `approvedByName` pada audit pengesahan existing, dengan fallback nama akun untuk catatan lama yang tidak memuatnya. Tidak ada perubahan skema atau migrasi baru. Grafik memilih rapor terakhir yang disahkan per semester dari daftar yang telah dibatasi akses server. PDF dibuat melalui cetak browser dengan CSS A4; dokumen panjang dapat berlanjut halaman.

Perubahan dari editor individual mengirim nomor perubahan ke matriks. Penyegaran menunggu request matriks selesai, memperbarui baris bersih/rekap, dan mempertahankan nilai serta versi dasar baris yang belum disimpan. Perbedaan versi/status/ID rapor menandai konflik dan menonaktifkan simpan sampai pengguna memuat ulang dengan konfirmasi.

Untuk santri pindahan, endpoint matriks membedakan `otherReportExists` dari belum memiliki rapor. Rekap `elsewhere` tidak dihitung sebagai `missing`. `otherReportId` hanya tersedia bagi admin atau guru yang ditugaskan pada kelas rapor asal; nilai dan identitas kelas rapor tersebut tidak dimuat dalam matriks kelas tujuan. Tidak ada perubahan hak akses atau pemindahan snapshot rapor.
