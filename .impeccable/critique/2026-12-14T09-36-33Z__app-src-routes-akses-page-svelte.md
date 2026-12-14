---
target: "re-audit #12 RJI Smart TPQ /akses"
total_score: 28
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 1
target_identity: "file:E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
target_fingerprint: "sha256:3a46472034d25f42ae2e0c0ccdcd816f5e21861baca20953fef114c0588f39e4"
target_path: "E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
timestamp: 2026-12-14T09-36-33Z
slug: app-src-routes-akses-page-svelte
---
# Re-audit #12: RJI Smart TPQ /akses

| # | Heuristik | Skor | Masalah utama |
|---|---|---|---|
| 1 | Visibilitas status | 3 | Peringatan "belum disimpan" bergaya sama dengan notifikasi sukses |
| 2 | Dunia nyata | 3 | "Muat ulang" dipakai sebagai tombol tampilkan |
| 3 | Kontrol pengguna | 3 | Konfirmasi buang, Batal, Kembalikan wajib alasan |
| 4 | Konsistensi | 2 | Aksi baris beda pola (menu … vs tombol), dua gaya disclosure |
| 5 | Pencegahan error | 3 | Konfirmasi di semua aksi berisiko |
| 6 | Mengenali | 3 | Judul editor jauh dari konteks di ponsel |
| 7 | Fleksibilitas | 2 | Tidak ada aksi massal admin |
| 8 | Minimalis | 3 | Editor di bawah ~600px pemilih di ponsel |
| 9 | Pemulihan error | 3 | Ringkasan bertaut, fokus ke isian pertama |
| 10 | Bantuan | 3 | "Cara membaca" jujur dan terlipat |
| **Total** | | **28/40** | **Good** |

Detector CLI 0 temuan. Overlay: nested-cards (.report-actions, .records-rows: false positive; .teacher-record tiles: nyata minor; .guardian-card: borderline), repeated-container-text di #ringkasan (false positive, label grafik). Tidak ada overflow 390/320, tidak ada target <44px, tabel pembelajaran 1366 pas (1001=1001).

## Masalah prioritas
1. [P1] Membuka draf di ponsel mendarat di pemilih kelas; "Catat pertemuan hari ini" tetap tombol utama bersaing dengan Kirim (+page.svelte:1250, focusLessonEditor tidak menggulir).
2. [P2] .workspace-hint (perubahan belum disimpan) bergaya hijau seperti sukses (app.css:152).
3. [P2] Teks "tombol Kelola" padahal di desktop hanya ikon … (StudentWorkspace.svelte:160, ui-system.css:248).
4. [P3] Dasbor wali menampilkan filter Bulan/Tahun sebelum kartu anak.
Dicoret: klaim presensi hanya dimuat manual (auto-load ada di +page.svelte:879; kalimat "Pilihan berubah" berasal dari fixture).

## Catatan kecil
Instruksi daftar rapor tetap tampil saat kartu terbuka; dua gaya disclosure; default presensi admin "Tidak" untuk tanggal baru; reset filter santri 'semua' vs default 'aktif'; teks grafik 12px.
