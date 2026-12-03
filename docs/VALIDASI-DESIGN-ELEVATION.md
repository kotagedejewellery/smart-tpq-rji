# Validasi elevasi desain — 3 Desember 2026

## Cakupan

Lapisan visual bersama pada login dan workspace admin, guru, serta wali: tipografi, permukaan panel, filter, tabel, tombol, input, fokus keyboard, status rapor, dan dialog konfirmasi. Dashboard mendapat hierarki metrik yang lebih jelas. Form rapor dikelompokkan berdasarkan kelompok komponen snapshot, dengan ringkasan nilai dan tindakan sticky yang kembali ke alur normal pada viewport pendek.

Arah visual dan token dicatat dalam `DESIGN.md`; implementasi bersama berada pada `app/src/ui-system.css`. Tidak ada dependency baru, perubahan API, permission, schema, atau data untuk elevasi ini. Perubahan rapor sebelumnya tetap dipertahankan dalam working tree.

## Review dan pemeriksaan

- Review standar dan spesifikasi menemukan specificity state input, ruang angka desimal, dan reduced motion login; ketiganya diperbaiki.
- `npm run check`: 0 error, 0 warning.
- `npm run build`: lulus.
- `node scripts/check-dashboard-ui.mjs`: lulus pada eksekusi akhir berurutan; mencakup seluruh peran, responsive/zoom, navigasi dan dirty guard, retry, pagination, formulir, header/dialog, PDF resmi dan CSV/Excel. Assertion tambahan untuk kelompok nilai, ruang angka/spinner, state error/disabled, dan sticky pada viewport pendek juga lulus.
- `node scripts/check-login-ui.mjs`: lulus pada eksekusi akhir; responsive/zoom, keyboard, validasi, status request, reduced motion, pemulihan sesi, dan tujuan setelah login.
- `npm test`: 43 lulus, 27 dilewati pada 14 berkas integrasi database. Flag database dinonaktifkan untuk validasi visual ini.
- Impeccable detect pada empat komponen Svelte terdampak: `[]`. Ini pemeriksaan otomatis terbatas, bukan sertifikasi aksesibilitas.
- Graphify update berhasil; parser melaporkan ekstraksi parsial pada 10 file Svelte. Pemeriksaan compiler Svelte di atas tetap lulus.
- `git diff --check`: lulus.

## Bukti dan batas validasi

Screenshot desktop/mobile dan PDF tersedia di `.impeccable/design-elevation/`; bukti login di `.impeccable/design-elevation-login/`. Screenshot rapor terisi diperiksa untuk susunan tiga kelompok, keterbacaan nilai, ringkasan, dan alur mobile.

Agent Browser tidak tersedia pada sesi ini; validasi memakai harness Chrome/CDP existing tanpa memasang alat lain. Semua API browser diintersep dengan fixture; tidak ada akun atau database operasional digunakan. Satu eksekusi workspace bersamaan dengan login berhenti pada `native hash navigation`; pengulangan berurutan lulus tanpa perubahan navigasi aplikasi. Assertion warna harus menunggu transisi 150 ms selesai sebelum membaca computed style.

Belum deploy atau memverifikasi render di VPS. Tidak dilakukan staging atau commit Git.

## Tindak lanjut audit: toolbar dan matriks

- Toolbar rapor dipindahkan sebelum field nilai, setelah metadata. Sticky kini berada di bawah header; viewport pendek tetap memakai alur normal. Scroll margin field memberi ruang untuk toolbar saat navigasi keyboard atau scroll ke field.
- Matriks kelas diperlebar menjadi 2640px dengan input minimal 100px dan padding horizontal 7px; tabel tetap digeser secara horizontal pada layar sempit.
- Assertion browser ditambahkan untuk metadata tanpa overlap, field di bawah toolbar setelah scroll, serta area desimal/spinner dan batas input terhadap sel matriks. Nilai `100.00` diambil sebagai bukti screenshot.
- Review standar dan spesifikasi tidak menemukan regresi tambahan. Typecheck: 0 error/0 warning; tes non-database: 43 lulus, 27 dilewati. Impeccable detect: `[]`; Graphify diperbarui dengan keterbatasan parser Svelte yang sama.
- Bukti tahap ini berada di `.impeccable/design-elevation-gapfix/`. Screenshot mobile yang diperiksa memperlihatkan periode, kelas, status, dan petunjuk sebelum toolbar secara utuh.
- Build produksi dan suite Chrome dashboard/workspace lulus, termasuk assertion baru untuk admin/guru/wali, PDF, serta unduhan CSV/Excel. Login tidak diuji ulang pada tindak lanjut ini karena file login tidak berubah; hasil sebelumnya tercatat di atas.
