---
target: seluruh modul RJI Smart TPQ (re-audit ke-5)
total_score: 33
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 0
target_identity: "file:E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
target_fingerprint: "sha256:7a6e83338fe3697c9f7d8df74fdd24b72912aadcad5a9e9913ce0c52a1b99918"
target_path: "E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
timestamp: 2026-12-14T01-27-26Z
slug: app-src-routes-akses-page-svelte
---
# Re-critique ke-5: admin/guru/wali, 1366/390/320px, 2026-12-14

## Heuristik Nielsen: 33/40 (sebelumnya 36; tanpa regresi, pemeriksaan lebih dalam)
1 Status 3 · 2 Bahasa 3 · 3 Kendali 4 · 4 Konsistensi 3 · 5 Cegah kesalahan 3 · 6 Kenali 4 · 7 Efisiensi 3 · 8 Minimalis 3 · 9 Pemulihan 4 · 10 Bantuan 3

## Perbaikan re-audit #4: semua tampil benar (presensi guru baca-saja, filter wali satu anak, Bulan+Tahun).

## Prioritas
- P2 Rapor wali tampil sebagai fieldset nonaktif (+page.svelte:1080): kotak abu-abu, "80.00", "(opsional)", resize grip, ~2900px di ponsel. Fix: tampilan baca-saja (dl/tabel), rata-rata+predikat di atas.
- P2 Kontras topbar .top-left #9ba9a1 di putih 2,45:1 di semua view (app.css). Fix: pakai --muted.
- P2 Tabel pelajaran meluber di 1366 (table-wrap 1144 vs 1001), Catatan terpotong. Fix: sempitkan Jilid/Halaman, lesson-student ~160px, note mengisi sisa (app.css:34, ui-system.css:343-344).
- P2 Presensi guru: catatan tanggal lama tetap tampil setelah tanggal diganti (+page.svelte:1089-1090), peringatan hanya teks muted tanpa live region. Fix: auto-load saat tanggal berubah untuk guru.
- P3 drawer-close menyusut 33-40px di 390/320 (ui-system.css:276, tanpa flex:none); tidak ada skip link; legend "Centang kegiatan" untuk select dan label sebaris tidak rata (admin presensi); "snapshot" di dialog Sahkan.

## Persona
Alex: tanpa skip link, presensi admin satu guru x satu tanggal, matriks 17 kolom geser. Sam: skip link, nilai rapor wali di input disabled, peringatan stale bukan live region, kontras topbar. Casey: rapor wali panjang, 7 kotak rekap, drawer-close 33px. Ustadzah guru: 5 kontrol per santri, kehadiran select 5 opsi.

## Minor
Chip "Guru / Wali Kelas" untuk semua guru; 80.00 vs 80; label tombol muat beragam; Tampilkan Laporan aktif tanpa kelas; Materi Pokok/pokok; Kembalikan nonaktif tanpa petunjuk; penjelasan presensi selalu terbuka; overflow 15px di 320 desktop (min-width+scrollbar); teks 10px di /rapor layar.

## Deteksi
CLI markup 0; CSS 1 positif palsu (ui-system.css:297 tab underline). Crawl 3 peran x 1366/390/320 + detail/print: tanpa page error. Overlay 6 view: topbar kontras, nested-cards (disengaja), 10px di rapor.
