---
target: fitur siklus ini (Guru, Jadwal, Semester, Kelas, Hari ini, Mudir, cetak)
total_score: 26
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 1
target_identity: "file:E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
target_fingerprint: "sha256:9b4473e64cc9d46d5b378a3fe478e67cbad4542d8f41bf45624a8b97fd9b24c4"
target_path: "E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
timestamp: 2026-12-17T07-09-37Z
slug: app-src-routes-akses-page-svelte
---
Method: dual-agent (A: design review · B: detector + browser)

Cakupan: fitur siklus ini — Guru, Profil Saya, Jadwal KBM (+cetak), Semester, Kelas drill-down, Hari ini, jadwal wali, Mudir (+header/dashboard), blok Mengetahui di dokumen cetak.

## Design Health Score: 26/40 (Acceptable)
| # | Heuristik | Skor | Isu utama |
|---|---|---|---|
| 1 | Status sistem | 3 | Jadwal tidak menandai hari ini; bentrok hanya chip per baris, tanpa ringkasan |
| 2 | Bahasa pengguna | 3 | Istilah pesantren tepat; wali tetap melihat istilah Angkatan, legenda, pemilih semester |
| 3 | Kontrol pengguna | 3 | Konfirmasi baik; salin jadwal tanpa undo |
| 4 | Konsistensi | 2 | Menu "Semester" tapi panel/tombol "periode"; wali kelas / kelas diampu / pengajar; sapaan Ustadz tidak konsisten; 3 sistem kop cetak |
| 5 | Pencegahan error | 3 | Hapus semester yang punya jadwal tetap aktif lalu ditolak server |
| 6 | Pengenalan | 3 | Kolom tabel per hari tidak sejajar |
| 7 | Efisiensi | 2 | Tidak ada filter kelas/guru/"jadwal saya" |
| 8 | Estetika minimalis | 2 | h1 diulang sebagai h2; paragraf panjang; kolom Angkatan redundan dengan warna |
| 9 | Pemulihan error | 3 | Halaman error generik untuk 400 |
| 10 | Bantuan | 2 | Bantuan berupa paragraf/footnote panjang |

## Priority issues
1. [P1] Jadwal KBM tanpa jangkar "hari ini" dan kolom antarhari tidak sejajar; guru tak bisa menyaring jadwalnya.
2. [P2] Istilah tidak selaras: Semester vs periode (PeriodWorkspace), wali kelas/kelas diampu/pengajar, sapaan Ustadz/Ustadzah.
3. [P2] Dokumen cetak belum satu sistem: kop berbeda (Laporan Kelas & Perkembangan memakai nama produk), tanpa baris tempat-tanggal di atas "Mengetahui", posisi "Dicetak" berbeda.
4. [P2] Semester: tombol Hapus aktif untuk semester berjadwal (berakhir 409); tak ada status "Berjalan".
5. [P3] Judul ganda h1/h2, paragraf panjang, daftar berbingkai di dalam panel (nested-cards), beban aksi per hari di jadwal admin.

## Detector
CLI 0 temuan. Overlay: nested-cards (#mudir, #guru), undersized th 10px di cetak jadwal (sengaja untuk A4, layar ikut kecil), straggler/unbalanced-heading (tergantung wrap), side-tab pada strip warna angkatan (false positive: membawa data). Kontras semua ≥5.04:1. Overflow hanya di /jadwal-kbm pada 390/320px.

## Catatan keputusan
Seragam disembunyikan untuk wali karena itu seragam guru (keputusan 2026-12-17) — bukan bug.
