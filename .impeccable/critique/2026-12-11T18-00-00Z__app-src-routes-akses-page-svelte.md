---
target: seluruh modul RJI Smart TPQ (re-audit ke-4 setelah P2 dan P3 re-audit ke-3)
total_score: 36
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 1
timestamp: 2026-12-11T18-00-00Z
slug: app-src-routes-akses-page-svelte
previous: 2026-12-11T12-00-00Z (35/40); 2026-12-11T06-00-00Z (31/40); 2026-12-11T00-00-00Z (28/40); 2026-12-10T09-11-06Z (21/40)
---
# Re-critique ke-4: admin/guru/wali, 1366 dan 390px, 2026-12-11

## Heuristik Nielsen: 36/40, sebelumnya 35
1 Status sistem 3 (-1, temuan presensi guru) · 2 Bahasa pengguna 3 · 3 Kendali 4 · 4 Konsistensi 4 · 5 Cegah kesalahan 4 · 6 Kenali vs ingat 3 · 7 Efisiensi 4 (+1) · 8 Minimalis 4 · 9 Pemulihan error 4 (+1) · 10 Bantuan 4 (+1)

## Temuan re-audit ke-3: semua selesai kecuali tombol Akun (sengaja; Kelas/Periode juga tombol sebaris).

## Prioritas baru
- P1 Presensi Guru untuk guru (baca saja): tanggal tanpa catatan menampilkan "Belum ada catatan" tetapi formulir nonaktif di bawahnya berisi "Tidak" di H, Sesi 1-3, EV, TB (default form, +page.svelte:817). Terbaca sebagai tercatat tidak hadir; bertentangan dengan copy "kolom tidak dicentang belum tentu berarti tidak hadir". Temuan lama yang terlewat, bukan regresi.
- P3 Presensi Guru guru di ponsel: label H/Sesi sebaris dengan select nonaktif yang lebarnya berbeda-beda; data baca-saja tampil sebagai kontrol nonaktif abu-abu. Kalimat "Jam tercatat pekan pilihan: -. Estimasi empat minggu: -;" janggal saat kosong.
- P3 Daftar santri wali dengan satu anak: pencarian, filter kelas, dan Aktif/Nonaktif/Semua tetap tampil.
- P3 (sisa) input bulan/tanggal bawaan browser berbahasa Inggris, dibantu DateHint.

## Catatan
Admin presensi: nilai bawaan "Tidak" adalah perilaku formulir input yang sudah ada; tidak diusulkan berubah tanpa keputusan TPQ.

## Deteksi
CLI: 1 temuan lama (ui-system.css border-bottom 3px tab detail). Crawl 46 view + 10 state: tanpa page error.
