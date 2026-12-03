# Logo transparan RJI - 3 Desember 2026

## Implementasi terbaru

- Sumber: `C:/Users/marke/Downloads/RJI.png`, PNG RGBA 248 x 98 px. Aset `app/src/lib/assets/rji-logo.png` merupakan salinan byte-identik. Warna dan transparansi sumber tidak diubah.
- Logo lengkap berada di panel formulir login yang terang, di atas judul. Ukuran maksimal 248 px, proporsi dipertahankan; tanpa background, padding, border, atau kotak putih tambahan. Panel hijau mempertahankan nama aplikasi dan pesan pembuka.
- Sidebar semua role memakai lambang transparan 42 px. Favicon menggunakan lambang saja tanpa wordmark. Keduanya menggunakan `rji-mark.svg`, yang memotong viewport sumber PNG, bukan menggambar ulang lambang. Persegi putih dalam SVG telah dihapus.
- WebP lama dihapus setelah seluruh referensi aplikasi diganti. Import bundler menghasilkan URL produksi berhash konten baru. Tidak menambah dependency.

## Validasi

- Pemeriksaan tipe: 0 error, 0 warning. Build produksi berhasil.
- Suite login lulus: layout 320-1920 px, mobile, zoom, viewport pendek, keyboard, validasi, dan pemulihan login melalui API sintetis.
- Regresi logo memeriksa sumber alpha transparan, CSS tanpa background tambahan, penempatan di panel formulir, dan alpha transparan pada sisi favicon.
- `check-favicon-ui.mjs` lulus: browser mengganti favicon fixture lama setelah reload dan menyimpan bitmap baru 16x16 serta 32x32 pada cache favicon Chrome.
- Screenshot desktop, mobile, dashboard setelah login, dan lambang ukuran 16/32/48/98 px diperiksa. Bukti: `.impeccable/logo-transparent/`.
- Review standar dan spesifikasi: tidak ada blocker pada scope perubahan logo. Impeccable detector tidak menemukan temuan mekanis.
- Graphify diperbarui; parser masih melaporkan ekstraksi parsial pada berkas Svelte, sementara pemeriksaan tipe Svelte lulus.

## Batas

Detail raster dibatasi resolusi sumber. Garis hijau asli lebih samar pada latar gelap; warna logo tidak diubah dan tidak diberi alas putih. SVG adalah pembungkus raster, bukan vektor murni. Pemeriksaan browser memakai Chrome lokal dengan API sintetis, bukan VPS atau perangkat fisik. Tidak dilakukan staging, commit, deploy, maupun perubahan database.
