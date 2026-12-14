---
target: seluruh modul RJI Smart TPQ (re-audit ke-6)
total_score: 32
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 0
target_identity: "file:E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
target_fingerprint: "sha256:879abdaf6a61fc9e159eeb28e33937fc59c348b95c5e889559ea1b8ab889a680"
target_path: "E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
timestamp: 2026-12-14T03-03-03Z
slug: app-src-routes-akses-page-svelte
---
# Re-critique ke-6: admin/guru/wali, 1920/1366/390/320px, 2026-12-14

## Heuristik Nielsen: 32/40 (sebelumnya 33; tanpa regresi, state error dan 320px diuji lebih dalam)
1 Status 3 · 2 Bahasa 4 · 3 Kendali 3 · 4 Konsistensi 3 · 5 Cegah 4 · 6 Kenali 3 · 7 Efisiensi 3 · 8 Minimalis 3 · 9 Pemulihan 3 · 10 Bantuan 3

## Perbaikan #5 terkonfirmasi
Rapor baca-saja, kontras topbar 6,66:1, drawer-close 44x44, skip link pertama dan terlihat, tabel pelajaran 1366, presensi admin grid, wali satu anak, kartu wali satu anak, status tersembunyi. Kata Sandi diubah saat audit (isian penuh, tombol kanan) atas permintaan user.

## Prioritas
- P2 Heading halaman di <=600px terpusat (app.css:29 align-items:center) -> stretch.
- P2 Kartu wali beberapa anak di 1920: 2 x 339px = 47% panel (ui-system.css:337 auto-fill) -> auto-fit.
- P2 Error riwayat drawer tanpa Coba lagi (+page.svelte:1070 studentHistory progressError).
- P2 Bulan dashboard terpotong di 320 ("Deser"; app.css:107 year-field 112px) -> bertumpuk <=360px.
- P2 Kehadiran ponsel: select per santri, kartu ~410px; usul tombol H/I/S/A (perlu shape dulu).

## Persona
Alex: tanpa aksi massal, aksi baris jauh di 1920. Sam: error riwayat tanpa aksi, fokus setelah drawer dari beranda. Casey: heading terpusat, bulan terpotong, tabel jadwal min-width 680. Ustadzah: select per santri.

## Minor
Rapor edit: rata-rata di bawah, celah 12px bar sticky; spasi "NIS…· rata-rata" (ReportClassWorkspace.svelte:132); "tombol Kelola" vs ikon; ikon Akun = Kata Sandi; judul ganda h1/h2; deskripsi Kata Sandi berulang; "Buka rapor" untuk rapor terbuka; "Total kegiatan" sendirian; halaman error rata campur; dua pesan + dua tombol ulang saat dashboard gagal.

## Deteksi
CLI markup 0; CSS 1 positif palsu (ui-system.css:319). Crawl 118 audit: 0 target <44px, 0 kontras gagal (teks aktif), 0 fokus tak terlihat, 0 page error. Overlay 6 view: nested-cards (disengaja).
