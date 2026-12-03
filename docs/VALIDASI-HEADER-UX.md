# Validasi header dan konfirmasi — 3 Desember 2026

## Perubahan

- Header `/akses` dan area logo sidebar menggunakan tinggi desktop yang sama (82 px); header mobile 64 px. Header sticky, navigasi sidebar memiliki scroll sendiri, dan offset fokus mempertimbangkan tinggi header.
- Konfirmasi logout menggunakan dialog bersama dengan tombol Batal sebagai fokus awal. Perubahan belum tersimpan dijelaskan dalam satu dialog. Selama request, tombol dan Escape tidak dapat memicu penutupan atau request ganda. Kegagalan menampilkan pesan dan menyediakan percobaan ulang.
- Konfirmasi perpindahan konteks, meninggalkan draft, perubahan status akun, pencabutan akses, koreksi, dan persetujuan mengikuti dialog yang sama. Peringatan saat menutup tab tetap menggunakan browser.
- Pembatalan pergantian santri mempertahankan draft NIS, termasuk ketika pilihan sementara berpindah dari santri NIS sementara ke santri NIS permanen.

## Bukti pengujian

`node scripts/check-dashboard-ui.mjs` lulus dengan API sintetis yang diintersep, tanpa mengakses database. Skenario header dijalankan untuk admin, guru, dan wali:

- Lebar 320, 390, 768, 1366, dan 1920 px; keselarasan garis header/logo, posisi sticky setelah scroll, tanpa overflow horizontal.
- Dialog pada viewport pendek dan zoom 200%; fokus awal, Tab/Shift+Tab, Escape, pengembalian fokus, dan pemulihan scroll.
- Logout dengan draft: batal mempertahankan input; pending menahan fokus serta request ganda; gagal mempertahankan input dan memfokuskan retry; retry berhasil menuju login.
- Regresi workspace mencakup Back/Forward dengan draft, menu setiap role, formulir akademik, unduhan, serta retry/pagination.

Screenshot: `../.impeccable/workspace/populated-1366.png` dan `admin-logout-dialog-390.png`, `guru-logout-dialog-390.png`, `wali-logout-dialog-390.png` pada direktori yang sama. Screenshot halaman penuh dapat menampilkan area di luar viewport tanpa backdrop; dialog dan backdrop diuji pada viewport aktif.

`npm run check`: 0 error dan 0 warning. Impeccable `detect` pada tiga file UI terkait mengembalikan daftar temuan kosong. `git diff --check` lulus. Review standar dan spesifikasi selesai; temuan draft NIS dan fokus dialog diperbaiki serta diperiksa ulang.

`npm run build` berhasil. `npm test` menghasilkan 11 file lulus dan 14 dilewati; 30 tes lulus dan 26 dilewati. Flag integrasi database (`LESSON_TEST_DATABASE`, `MASTER_TEST_DATABASE`, `AUTH_TEST_DATABASE`, `BOOTSTRAP_TEST_DATABASE`, `MIGRATION_TEST_DATABASE`) disetel `0`; tes yang memerlukan database atau sumber workbook khusus tidak dijalankan.

## Batas validasi

- Belum deploy atau menguji sesi/logout terhadap VPS dan database nyata. Tidak ada perubahan API, permission, schema, atau dependency.
- Agent Browser tidak tersedia; validasi browser memakai Chrome melalui harness CDP existing. Superpowers/Karpathy dan `DESIGN.md` tidak tersedia; implementasi mengikuti pola proyek dan Impeccable.
- `graphify update .` berhasil memperbarui graph, tetapi melaporkan ekstraksi parsial pada enam file Svelte. Source diperiksa langsung dan svelte-check digunakan untuk validasi sintaks/type.
- Tidak dilakukan staging atau commit Git.

## Penutupan gap pemulihan logout — 3 Desember 2026

- Request logout sekarang menggunakan AbortController dengan batas 15 detik. Timer dibersihkan pada seluruh jalur hasil. Timeout memulihkan kontrol dialog dan menjelaskan bahwa status keluar belum dapat dipastikan; pembatalan request di klien tidak membuktikan proses server dibatalkan.
- Navigasi selama request logout ditahan meskipun tidak ada draft. Penutupan/reload tab memakai perlindungan bawaan browser; pengguna tetap dapat memilih meninggalkan halaman melalui konfirmasi browser.
- Setelah server mengonfirmasi sukses, login dibuka melalui `location.replace`, mengganti dokumen dan menghindari ketergantungan pada pemuatan route klien. Ini tidak menjamin halaman login dapat dimuat jika jaringan/server sepenuhnya tidak tersedia.
- Regresi tambahan menguji deadline 15 detik sebenarnya, Back lintas route pada workspace tanpa draft, pemulihan tombol/fokus, dan dokumen login baru ketika pemuatan melalui fetch klien disimulasikan gagal. Skenario ini dijalankan untuk setiap role bersama suite workspace.
- Review standar dan spesifikasi tidak menemukan blocker baru. Tidak ada dependency, API, permission, atau schema yang diubah.
- Validasi setelah penutupan gap: suite browser workspace lulus untuk admin/guru/wali dengan API sintetis; `npm run check` 0 error/0 warning; `npm run build` berhasil; `npm test` 30 lulus/26 dilewati dengan integrasi database nonaktif. Impeccable detector tidak menemukan isu pada file perubahan. Graphify diperbarui dengan keterbatasan ekstraksi Svelte yang sama seperti di atas.
