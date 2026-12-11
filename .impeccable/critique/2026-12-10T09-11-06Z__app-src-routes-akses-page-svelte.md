---
target: seluruh modul RJI Smart TPQ
total_score: 21
max_score: 40
na_heuristics: 
p0_count: 1
p1_count: 6
target_identity: "file:E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
target_fingerprint: "sha256:6ce18e5cba7d0f508a0101c5faaa7f2709dae123d6d7b21f110d5d550ce145b7"
target_path: "E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
timestamp: 2026-12-10T09-11-06Z
slug: app-src-routes-akses-page-svelte
---
# Critique: RJI Smart TPQ, seluruh modul (admin/guru/wali, 320–1920px), 2026-12-10

Method: dual-agent (A: design review · B: detector + browser)

## Heuristik Nielsen: 21/40 (cukup)
1 Status sistem 2 · 2 Bahasa pengguna 2 · 3 Kendali 3 · 4 Konsistensi 1 · 5 Cegah kesalahan 2 · 6 Kenali vs ingat 2 · 7 Efisiensi 1 · 8 Minimalis 2 · 9 Pemulihan error 3 · 10 Bantuan 3

## Prioritas
- P0 Tab Biodata|Riwayat hilang di drawer Detail santri pada layar ponsel (.detail-tabs tertekan flex, ui-system.css:208/218); ring fokus panel menutupi teks.
- P1 Dua daftar santri (Daftar santri vs Kelola data santri) dengan pola, filter, default dan jumlah berbeda (158 vs 143).
- P1 Alur guru form-first: pertemuan lama tersembunyi di dropdown, tanggal tidak default hari ini, nomor pertemuan tidak otomatis.
- P1 Grid input pembelajaran tidak dapat dipakai di ponsel (hanya 2 dari 6 kolom terlihat; nama terlipat 4–5 baris; tidak ada "tandai semua hadir"; tombol simpan di bawah 21 baris).
- P1 Tabel di ponsel menyembunyikan aksi baris (Daftar santri: Biodata/Lihat riwayat di luar layar).
- P1 Rapor: dua alur dan pemilih periode ganda di satu halaman.
- P1 Format tanggal campur (mm/dd/yyyy, 2026-11-02, 1 Jul 2026, December 2026); pesan validasi bawaan berbahasa Inggris.
- P2 Wadah tugas sekunder tidak konsisten (details/akordeon, drawer, form inline).
- P2 Kepadatan aksi dan gaya destruktif (Hapus merah di setiap baris; Nonaktifkan memakai konfirmasi merah).
- P2 Pola filter/terapkan dan paginasi berbeda antar modul; laporan/audit kosong sampai tombol ditekan.
- P2 Pengalaman wali tidak dirancang untuk wali (anak tidak disebut di dashboard, filter untuk satu anak, persentase tanpa konteks).
- P3 Kelas buntu untuk guru (tanpa tautan ke pembelajaran/laporan/rapor).
- P3 Teks 10–11px di footer sidebar, sub-brand dan avatar.

## Deteksi
CLI: 0 temuan (20 file). Overlay: tiny-text (shell sidebar), low-contrast #9ba9a1 (kemungkinan false positive: diukur terhadap putih, sidebar sebenarnya hijau tua), nested-cards (Kelola, Akun), straggler. Tidak ada overflow, target <44px, label hilang, atau loncatan heading.
