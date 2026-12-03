# Regresi overflow header 320px — 3 Desember 2026

CI berhenti pada `#data-santri no overflow at 320`. Reproduksi lokal memakai harness Chrome/CDP existing dengan API fixture, membuka Kelola data santri pada viewport 320×700.

## Penyebab dan perbaikan

Container `.top-right` pada header dapat menyusut, sedangkan isi profil dan tombol Keluar membutuhkan lebar minimum. Metrik font yang lebih lebar mendorong tombol melewati sisi kanan layar. Dengan Verdana, sebelum perbaikan `scrollWidth` menjadi 324px dan sisi kanan tombol berada pada 324.42px. Perubahan pada ukuran input tanggal, kolom form, atau label tidak menghilangkan overflow.

`flex-shrink: 0` pada `.access-shell .top-right` mempertahankan ruang area aksi. Judul di sebelah kiri tetap memakai ellipsis yang sudah tersedia. Tidak menggunakan overflow-hidden pada halaman, menghilangkan tombol, atau melonggarkan assertion.

## Validasi

- Assertion reproduksi gagal sebelum perbaikan dan lulus setelahnya. Lebar halaman kembali 320px untuk system-ui, Arial, Verdana, dan sans-serif.
- Tes permanen di `check-dashboard-ui.mjs` memeriksa semua menu admin pada 320px dengan metrik font lebih lebar: halaman tidak overflow dan tombol Keluar tetap berada di dalam padding header.
- Typecheck: 0 error, 0 warning.
- Build produksi dan suite browser dashboard/workspace lulus, termasuk seluruh peran, viewport, assertion font tambahan, navigasi, formulir, dan PDF. Bukti berada di `.impeccable/overflow-fixed/`.
- Graphify berhasil diperbarui; parser tetap memperingatkan ekstraksi parsial pada 10 file Svelte. Compiler Svelte lulus sebagaimana dicatat di atas.
- Skrip diagnosis sementara telah dihapus. Data operasional tidak digunakan.

Pengujian lokal memakai Chrome Windows. Browser Linux tidak tersedia dalam image uji lokal yang diperiksa; hasil CI GitHub Actions belum dijalankan ulang dari sesi ini. Tidak melakukan deploy, staging, atau commit.
