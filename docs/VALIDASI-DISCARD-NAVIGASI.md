# Dialog perubahan belum disimpan — 3 Desember 2026

## Penyebab

Persetujuan navigasi sebelumnya hanya melewati guard satu kali. Form dan editor tetap terpasang, draf serta dirty flag dipertahankan, sehingga setiap perpindahan berikutnya kembali meminta konfirmasi. Tes lama bahkan mengharapkan draf tetap ada setelah persetujuan; expectation tersebut diganti sesuai arti tombol **Tinggalkan perubahan**.

Reproduksi awal: sebelum edit 0 dialog; setelah edit dan persetujuan pindah menu 1 dialog; pindah lagi tanpa edit menjadi 2 dialog; isian lama masih ada.

## Perbaikan

- Persetujuan mencatat tujuan navigasi. Draf dibuang hanya ketika `afterNavigate` mengonfirmasi tujuan tersebut. Navigasi yang ditolak router mempertahankan isian; pembatalan dialog juga mempertahankan isian.
- Form master kembali ke baseline terakhir saat dimuat atau disimpan, termasuk binding form edit. Form yang bersih tidak direset.
- Editor pembelajaran dan presensi yang memiliki edit lokal ditutup sampai dimuat ulang. Rapor individual serta nilai matriks dikembalikan ke snapshot tersimpan.
- CSV dan impor riwayat membersihkan payload, preview, konfirmasi, serta input berkas. Berkas yang sama dapat dipilih lagi.
- Konflik stale pada matriks tetap terkunci dan tetap menampilkan instruksi pemulihan. Membuang edit tidak membuka proteksi version check.
- Menekan menu dengan URL yang sama tidak meminta konfirmasi pembuangan.

Tidak ada perubahan API, permission, schema, atau penghapusan data server. Pembuangan hanya menyentuh draf lokal yang sudah disetujui pengguna.

## Validasi

- Typecheck: 0 error dan 0 warning. Build produksi lulus.
- Vitest: 43 lulus, 27 tes integrasi database dilewati karena database tidak digunakan dalam tugas ini.
- Tes Chrome terfokus lulus untuk seluruh domain draf, binding form edit, navigasi yang ditolak router, pemilihan ulang berkas sama, dan matriks stale.
- Suite Chrome dashboard/workspace lengkap lulus, termasuk admin/guru/wali, pembatalan dialog, Back/Forward, tes discard tambahan, formulir, serta PDF dan unduhan. Bukti berada di `.impeccable/discard-gapfix/`.
- Pengujian Back/Forward diperbarui: setelah Back disetujui, Forward serta menu berikutnya tidak meminta konfirmasi baru; editor pembelajaran lama tidak menyimpan draf tersembunyi.
- Tes regresi permanen berada pada `check-dashboard-ui.mjs`, `discard-ui-scenarios.mjs`, dan `role-ui-scenarios.mjs`. Harness diagnosis sementara dihapus.
- Graphify diperbarui; parser masih memperingatkan ekstraksi parsial pada 10 berkas Svelte, sementara compiler Svelte lulus.

Semua pengujian browser menggunakan API fixture lokal. VPS/CI belum dijalankan ulang dari sesi ini. Tidak dilakukan staging atau commit.
