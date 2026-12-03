# Validasi interaksi dan feedback

Tanggal: 3 Desember 2026. Acuan: `PROPOSAL-INTERAKSI-FEEDBACK-UX.md`.

## Implementasi

- Request workspace memiliki batas 30 detik, mencakup pembacaan body. Status 401, 403, 409, 429, kegagalan layanan, jaringan, dan timeout memiliki petunjuk pemulihan. Kegagalan jaringan/5xx pada mutasi menyatakan hasil belum pasti, mempertahankan input, dan tidak mengirim ulang otomatis. Login juga memiliki batas waktu; kebijakan sesi dan pesan kredensial tetap dipertahankan.
- Sesi berakhir menyediakan tautan login pada tab baru. Request terautentikasi berikutnya membersihkan banner; respons lama tidak menghapus 401 yang lebih baru.
- Reset kata sandi admin, pindah kelas, penonaktifan santri, pemberian akses, kirim pertemuan, dan seluruh transisi rapor memakai dialog existing. Target dan akibat dijelaskan tanpa menampilkan kata sandi. Simpan biasa/draf tidak meminta konfirmasi tambahan.
- Pesan sukses menyebut tindakan/objek. Kegagalan refresh setelah simpan menjadi warning dengan retry GET. Refresh rekap guru mempertahankan record/version dasar editor agar draft tidak melewati perlindungan konflik versi.
- Validasi pembelajaran dan nilai rapor menunjukkan field, nama santri/komponen, ringkasan yang dapat difokuskan, serta `aria-invalid`/`aria-describedby`. Draf parsial tetap diperbolehkan. Form master memakai validasi native dengan penjelasan inline; konfirmasi kata sandi dapat dipulihkan dengan mengedit salah satu field.
- Input CSV dikunci saat pending. Impor menggunakan alert untuk kegagalan dan mempertahankan preview pada kegagalan request. Persetujuan existing tetap digunakan, tanpa popup tambahan yang mengulang preview.
- CSV/Excel menampilkan proses, kegagalan, dan retry di halaman asal. Pesan hanya menyebut unduhan dimulai, bukan menjamin file sudah tersimpan. Tiga halaman cetak menjelaskan dialog browser. Halaman error aplikasi menyediakan pemulihan untuk 403/404/5xx. `error.html` menyediakan tampilan cadangan ketika kegagalan terjadi sebelum halaman aplikasi dirender.
- Pesan sukses lama dibersihkan ketika edit baru dimulai; warning refresh tetap terlihat sampai daftar berhasil diperbarui.

Tidak ada perubahan API contract, schema, permission, perhitungan akademik, dependency, fitur hapus permanen, atau database. Tidak dilakukan staging, commit, push, maupun deploy.

## Pengujian

- `npm run check`: 0 error, 0 warning.
- `npm run build`: berhasil.
- `npm test` dengan flag integrasi database dinonaktifkan: 38 lulus, 26 dilewati.
- `check-login-ui.mjs`: lulus, termasuk timeout, input tetap tersedia, status 401/429/503/network, pending/duplikasi, keyboard, mobile/desktop, dan pemulihan sesi.
- `check-dashboard-ui.mjs`: alur admin/guru/wali, form master, impor, pembelajaran, rapor, presensi, keyboard, Back/Forward, ukuran layar, cetak, CSV/Excel. Skenario tambahan di `feedback-ui-scenarios.mjs` memeriksa klasifikasi 401/403/409, pemulihan sesi, sukses+refresh gagal tanpa POST ulang, pembatalan reset tanpa request, draft parsial, field invalid, unduhan gagal/retry, konflik versi presensi setelah retry rekap, serta render dan navigasi kembali halaman error 403/404/500.
- Review dua sisi (standar dan spesifikasi) menemukan masalah versi draft, banner sesi, dan pemulihan konfirmasi kata sandi; seluruhnya diperbaiki dengan regresi.
- Impeccable detector: tidak ada temuan mekanis pada UI yang dipindai. Screenshot mobile error akademik diperiksa secara visual.

Bukti browser tersedia di `.impeccable/feedback/` dan `.impeccable/feedback-login/`. Semua API pengujian browser diintersep; tidak menggunakan akun atau database nyata. Ini memverifikasi perilaku UI, bukan otorisasi server/database secara end-to-end. Integrasi database, VPS produksi, Firefox/Safari, dan pembaca layar dengan perangkat nyata belum diuji pada pekerjaan ini.

Graphify diperbarui. Parser melaporkan ekstraksi parsial pada delapan berkas Svelte; pemeriksaan tipe Svelte yang sebenarnya lulus. Agent Browser/Desktop tidak tersedia pada sesi ini; validasi memakai harness Chrome CDP existing tanpa memasang tool pengganti.
