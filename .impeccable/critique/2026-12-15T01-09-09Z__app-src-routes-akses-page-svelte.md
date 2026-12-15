---
target: "re-audit #13 RJI Smart TPQ /akses"
total_score: 27
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 0
target_identity: "file:E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
target_fingerprint: "sha256:487e1f4035179f309305c51253bfa78a4fc53771790aa9c7981cd546748fcd97"
target_path: "E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
timestamp: 2026-12-15T01-09-09Z
slug: app-src-routes-akses-page-svelte
---
# Re-audit #13: RJI Smart TPQ /akses

| # | Heuristik | Skor | Masalah utama |
|---|---|---|---|
| 1 | Visibilitas status | 3 | Peringatan belum disimpan tampil dua kali (atas panel + bilah) |
| 2 | Dunia nyata | 3 | "Muat ulang" istilah teknis |
| 3 | Kontrol pengguna | 3 | Baris Hadir tidak terlipat sendiri |
| 4 | Konsistensi | 2 | Statistik laporan beda pola dari dasbor; "-" vs "—"; presensi select vs chip |
| 5 | Pencegahan error | 3 | Simpan draf matriks jauh di kanan |
| 6 | Mengenali | 3 | Bacaan terakhir tampil dan jilid terisi |
| 7 | Fleksibilitas | 2 | Hanya "Tandai semua hadir"; tidak ada simpan semua di matriks |
| 8 | Minimalis | 2 | Paragraf penjelas di tiap panel; 8 kotak setara di laporan |
| 9 | Pemulihan error | 3 | Ringkasan bertaut, fokus ke isian pertama |
| 10 | Bantuan | 3 | Disclosure "Cara membaca" |
| **Total** | | **27/40** | **Acceptable** |

Detector CLI 0. Overlay: nested-cards (.report-actions, .records-rows, .guardian-card: false positive/borderline; .teacher-record tiles: nyata minor), repeated-container-text (label grafik, false positive). Tidak ada overflow, target <44px, atau kontras gagal pada kontrol aktif. P1 audit #12 terverifikasi: .lesson-start tersembunyi di 390, satu tombol utama, fokus di judul editor.

## Masalah prioritas
1. [P2] Baris Hadir yang sudah lengkap tidak terlipat (entryIsOpen memakai entryOpen sebelum progressComplete; +page.svelte:686,696).
2. [P2] Laporan Kelas: 8 kotak setara, persentase terakhir, pola beda dari dasbor, "-" vs "—" (+page.svelte:1251).
3. [P2] Matriks isi nilai cepat: kolom Status/Simpan draf di ujung kanan tabel 2640px, tidak sticky (ReportClassWorkspace.svelte:189-191).
4. [P3] Presensi admin: 6 select tri-state (+page.svelte:1239); pakai chip Ya/Tidak/Belum.
5. [P3] Peringatan belum disimpan ganda di editor pembelajaran; intro daftar rapor tetap tampil saat kartu terbuka.

## Catatan kecil
Tagline dasbor sama untuk semua peran; "Data yang dapat diakses" redundan; Hapus kelas sejajar Nonaktifkan; label grafik 12px; tidak ada langkah lanjut setelah Kirim.
