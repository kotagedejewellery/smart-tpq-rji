---
target: seluruh modul RJI Smart TPQ (re-audit ke-2 setelah P1-P3 dan dua perbaikan kecil)
total_score: 31
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
timestamp: 2026-12-11T06-00-00Z
slug: app-src-routes-akses-page-svelte
previous: 2026-12-11T00-00-00Z (28/40); 2026-12-10T09-11-06Z (21/40)
---
# Re-critique ke-2: admin/guru/wali, 1366 dan 390px, 2026-12-11

## Heuristik Nielsen: 31/40 (baik), sebelumnya 28
1 Status sistem 4 (+1) · 2 Bahasa pengguna 3 · 3 Kendali 3 · 4 Konsistensi 3 (+1) · 5 Cegah kesalahan 3 · 6 Kenali vs ingat 3 · 7 Efisiensi 3 · 8 Minimalis 3 (+1) · 9 Pemulihan error 3 · 10 Bantuan 3

## Temuan re-audit sebelumnya: semua selesai (P1 laporan ponsel, P1 rapor list/kartu, P2 kondisi awal/copy/perataan, P3 badge/pager/tautan kelas guru, copy presensi, riwayat rapor ponsel).

## Prioritas baru
- P1 Riwayat Audit di ponsel: tabel 6 kolom digeser samping; hanya Waktu/Pelaku/Modul terlihat, Tindakan dan Subjek (inti log) di luar layar; baris tinggi.
- P1 Dashboard "Rekap per kelas" di ponsel: kolom Kehadiran/Kelancaran/Aksi (Lihat laporan) terpotong tanpa petunjuk geser.
- P2 Riwayat Audit tanpa filter (modul, pelaku, tanggal); nama modul huruf kecil ("rapor", "akses"); subjek memakai tanggal ISO ("Angkatan 1 - 2026-12-09"); kolom "Aksi" kosong; paginasi tanpa info halaman.
- P2 Dashboard masih memakai "Terapkan filter" sementara modul lain memuat otomatis.
- P2 Akun dan Akses: badge "Aktif" di setiap baris (tidak konsisten dengan Santri/Kelas yang kini hanya menandai Nonaktif).
- P3 Input bulan/tanggal bawaan browser tampil berbahasa Inggris ("December 2026", "12/11/2026"); diimbangi DateHint, kecuali input bulan dashboard.
- P3 Statistik laporan desktop: 8 kartu dalam grid 6 kolom menyisakan baris yatim (Kehadiran, Kelancaran).
- P3 Periode: tombol Ubah/Hapus nonaktif tetap tampil untuk periode yang dipakai rapor.

## Deteksi
CLI: 1 temuan lama (ui-system.css:246 border-bottom 3px tab detail). Crawl 46 view + 10 state: tanpa page error.
