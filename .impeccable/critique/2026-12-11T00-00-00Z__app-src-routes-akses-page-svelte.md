---
target: seluruh modul RJI Smart TPQ (re-audit setelah fase 1-5)
total_score: 28
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
timestamp: 2026-12-11T00-00-00Z
slug: app-src-routes-akses-page-svelte
previous: 2026-12-10T09-11-06Z (21/40)
---
# Re-critique: RJI Smart TPQ, admin/guru/wali, 1366 dan 390px, 2026-12-11

## Heuristik Nielsen: 28/40 (baik), sebelumnya 21
1 Status sistem 3 (+1) · 2 Bahasa pengguna 3 (+1) · 3 Kendali 3 · 4 Konsistensi 2 (+1) · 5 Cegah kesalahan 3 (+1) · 6 Kenali vs ingat 3 (+1) · 7 Efisiensi 3 (+2) · 8 Minimalis 2 · 9 Pemulihan error 3 · 10 Bantuan 3

## Temuan lama
Selesai: P0 tab drawer ponsel; P1 dua daftar santri; P1 alur guru form-first; P1 grid input ponsel; P1 aksi baris tersembunyi; P1 dua alur rapor; P2 wali; laporan/audit kosong.
Sebagian: P1 format tanggal (input native mm/dd/yyyy dan "December 2026"; periode rapor ISO); P2 pola filter dan wadah.
Tetap: P3 Kelas buntu untuk guru; P2 Hapus merah per baris di Kelas.

## Prioritas baru
- P1 Laporan Kelas di ponsel: tabel per santri digeser horizontal, kolom Tanggal/Pertemuan berulang, nama terpotong, tombol Unduh/Cetak di bawah 21 baris; judul bulanan memakai tanggal acuan ("11 Des 2026"), bukan bulan.
- P1 Rapor: kartu terbuka dirender di bawah daftar 21 santri (daftar + detail sekaligus); di ponsel jauh dari pandangan; summary "Isi nilai cepat"/"Rekap predikat" tidak tampak dapat dibuka.
- P2 Kondisi awal: Laporan/Rapor/Pembelajaran menunggu pilih kelas bagi guru 2 kelas tanpa empty state; tombol berlabel "Muat ulang" sebelum ada data; Rapor wali dengan satu anak tetap harus memilih; Presensi Guru tanggal kosong dan tidak auto-muat.
- P2 Copy tidak sesuai peran: subjudul Rapor "Pilih santri..." untuk guru/admin; Kelas admin "Tinjau kelas yang dapat Anda akses..."; ringkasan rapor berisik ("0 memiliki rapor pada kelas lain; 0 draf/perbaikan; 0 diajukan") dan banner "21 santri ditampilkan dari 21" ganda.
- P2 Laporan desktop: select 60px vs input tanggal 48px, tombol tidak sejajar.
- P3 Daftar santri: badge "Aktif" di setiap baris saat filter Aktif; jumlah ganda (atas dan paginasi). Kelas guru: tab Nonaktif (0)/Semua tidak berguna.

## Deteksi
CLI: 1 temuan lama (ui-system.css:246 border-bottom 3px tab detail). Crawl 46 view + 10 state: tanpa page error.
