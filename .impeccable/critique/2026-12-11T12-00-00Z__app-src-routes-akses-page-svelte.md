---
target: seluruh modul RJI Smart TPQ (re-audit ke-3 setelah dialog impor dan menu Unduh)
total_score: 35
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 0
timestamp: 2026-12-11T12-00-00Z
slug: app-src-routes-akses-page-svelte
previous: 2026-12-11T06-00-00Z (31/40); 2026-12-11T00-00-00Z (28/40); 2026-12-10T09-11-06Z (21/40)
---
# Re-critique ke-3: admin/guru/wali, 1366 dan 390px, 2026-12-11

## Heuristik Nielsen: 35/40 (baik sekali), sebelumnya 31
1 Status sistem 4 · 2 Bahasa pengguna 3 · 3 Kendali 4 (+1) · 4 Konsistensi 4 (+1) · 5 Cegah kesalahan 4 (+1) · 6 Kenali vs ingat 3 · 7 Efisiensi 3 · 8 Minimalis 4 (+1) · 9 Pemulihan error 3 · 10 Bantuan 3

## Temuan re-audit ke-2: semua selesai. Impor/ekspor (Tahap 1-3) terverifikasi: dialog bertahap, konfirmasi buang, fokus kembali, menu Unduh desktop/ponsel/laci.

## Prioritas baru (tanpa P0/P1)
- P2 Galat impor tampil dalam kotak bernuansa sukses (latar hijau #f1f7f3, teks merah), mis. "kolom tidak dikenal: Hobi"; app.css:178/232.
- P2 Kontrol bawaan browser berbahasa Inggris kini menonjol di dialog impor: "Choose File / No file chosen"; input bulan "December 2026" (ada DateHint).
- P2 Rapor wali: satu rapor disahkan tetap harus dipilih dari "Pilih rapor"; grafik satu titik dengan label sumbu sangat kecil; tombol "Buka versi 1" memakai istilah teknis.
- P3 Akun pengguna memakai tiga tombol sebaris, sedangkan Daftar santri memakai menu Kelola.
- P3 Riwayat Audit ponsel: Muat ulang di atas filter; pager membuat "Berikutnya" turun ke baris sendiri.
- P3 Dialog impor riwayat guru: petunjuk baris/kolom (A = 1, B = 2) teknis, tanpa contoh.
- P3 Grafik perkembangan dashboard: pekan kosong tampil sebagai batang abu penuh dengan "-" berulang.

## Deteksi
CLI: 1 temuan lama (ui-system.css:270 border-bottom 3px tab detail). Crawl 46 view + 10 state impor/ekspor: tanpa page error.
