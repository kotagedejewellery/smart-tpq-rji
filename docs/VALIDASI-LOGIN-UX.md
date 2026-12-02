# Validasi UI/UX login

Tanggal: 2 Desember 2026. Cakupan: implementasi lokal `/login`; belum dideploy ke VPS. Hasil eksekusi di bawah berasal dari pengujian agen utama. [Proposal](PROPOSAL-LOGIN-UX.md) merekam kondisi sebelum implementasi; dokumen ini mencatat hasil dan batas pemeriksaan setelah perubahan.

## Kesesuaian desain

Halaman tetap memakai identitas hijau, permukaan terang, dan font sistem existing. Token pada [app.css](../app/src/app.css) menjadi bukti visual: `--green: #075b3e`, `--deep: #063f2f`, `--bg: #f4f7f4`, `--paper: #fff`, `--ink: #1c3029`, dan `--border: #e2eae4`. Font tetap `ui-sans-serif, system-ui` beserta fallback existing. Tidak ada font atau dependency baru.

Pada [implementasi login](../app/src/routes/login/+page.svelte), kartu sempit diperluas menjadi dua panel dengan lebar maksimum 1080 px. Di bawah 900 px panel menjadi satu kolom dan pengantar diringkas; di bawah 480 px bingkai luar dilepas. Label/bantuan 14 px, input 16 px, input/tombol utama minimum 50 px, dan toggle minimum 44 px memberi ruang interaksi yang lebih jelas. CSS utama halaman berada dalam style Svelte terlingkup. Ini perluasan permukaan login, bukan aturan komposisi baru untuk seluruh aplikasi.

Komposisi panel mengambil referensi Inspo [Convex](https://convex.dev) yang dicatat dalam proposal; warna, tipografi, dan identitas mengikuti proyek. Formulir tetap berurutan email, sandi, Masuk, bantuan. Endpoint `/api/auth/sign-in/email`, tujuan `/akses`, serta penentuan hak akses oleh server dipertahankan. Tautan website resmi merupakan informasi lembaga, bukan reset sandi mandiri.

Judul final adalah “Selamat datang kembali”; pesan kredensial mempertahankan redaksi generik existing, “Email atau kata sandi tidak dapat diverifikasi. Periksa kembali atau hubungi pengelola TPQ.” Ini berbeda dari contoh redaksi proposal tanpa mengubah tujuan interaksi. Status jaringan, server, pembatasan percobaan, input invalid, dan proses pengiriman dibedakan.

`DESIGN.md` belum tersedia sebelum pekerjaan ini. Kekurangan dokumentasi global tersebut dilaporkan tanpa membuat sistem desain baru. [PRODUCT.md](../PRODUCT.md) masih menyebut tahap frontend demo, sedangkan pengguna menyatakan VPS telah berjalan; kondisi VPS tidak diperiksa dan perbedaan konteks itu tidak diperbaiki dalam pekerjaan login ini.

## Hasil pengujian

| Pemeriksaan | Hasil aktual |
|---|---|
| `npm.cmd run check` | Lulus, 0 error dan 0 warning. |
| `npm.cmd run build` | Lulus, exit code 0. |
| `npm.cmd test` | 30 tes lulus, 26 dilewati; 11 file lulus, 14 dilewati. Tes yang dilewati bukan bukti keberhasilan. |
| Impeccable `detect --json` pada login | Hasil `[]`; tidak ada temuan mekanis pada target. |
| Chrome lokal, lebar 320/390/768/1366/1920 px | Assertion tidak ada overflow horizontal dan kontrol muat/lengkap secara horizontal lulus; screenshot dibuat. |
| CSS zoom 200% dan viewport pendek | Pemeriksaan reflow/overflow lulus. Ini CSS zoom, belum browser-toolbar zoom atau keyboard perangkat nyata. |
| Tab, Shift+Tab, Enter, toggle sandi | Urutan fokus, fokus terlihat pada kontrol yang diperiksa, toggle lewat keyboard, dan submit Enter lulus. |
| Input kosong/format email, Caps Lock | Pesan lokal, fokus bidang invalid pertama, tanpa request pada input invalid, serta indikator Caps Lock sintetis lulus. |
| Pending dan submit ganda | `aria-busy`, tombol disabled, dan hanya satu request untuk submit berulang lulus. |
| Respons 401/429/503/jaringan gagal | Pesan sesuai keadaan, sandi sintetis tetap tersedia, dan tombol dapat dicoba kembali; seluruh respons diintersep. |
| Berhasil | Respons sukses simulasi memicu request `/akses` dan mengosongkan sandi; sesi nyata tidak dibuat. |
| Autofill dan bantuan | Atribut `username`/`current-password` dan URL bantuan sesuai; tidak menguji password manager atau ketersediaan website tujuan. |
| Kontras dan reduced motion | Teks elemen terpilih memenuhi rasio 4,5:1 dari computed style; animasi spinner berhenti saat preferensi reduced motion aktif. Bukan audit seluruh state/kontrol. |

Skrip: [check-login-ui.mjs](../app/scripts/check-login-ui.mjs). Bukti screenshot lokal: `.impeccable/review/small.png`, `mobile.png`, `tablet.png`, `desktop.png`, `user-1920.png`, `zoom.png`, dan `error.png`. Batas capture diperbaiki agar mencakup seluruh viewport, kemudian seluruh screenshot diambil ulang.

Review visual independen memberikan disposition **ship**: komposisi desktop, satu kolom mobile/tablet, hierarki, identitas, feedback, dan bantuan sesuai proposal; tidak ada perbaikan material tersisa dalam cakupan visual yang diperiksa. Review kode Standards dan Spec tidak menemukan masalah implementasi material; batas pengujian pemulihan navigasi tetap dicatat di bawah.

## Menjalankan ulang

Dari direktori `app`, jalankan `npm.cmd run check`, `npm.cmd run build`, dan `npm.cmd test`. Untuk browser, hidupkan server lokal pada terminal pertama:

```powershell
npm.cmd run dev -- --host 127.0.0.1 --port 5174
```

Pada terminal kedua, tetap dari `app`:

```powershell
$env:LOGIN_TEST_URL = 'http://127.0.0.1:5174'
node scripts/check-login-ui.mjs
```

Skrip menggunakan Chrome terpasang; sesuaikan `CHROME_PATH` bila lokasinya berbeda. Respons autentikasi dan tujuan diintersep agar pemeriksaan UI tidak menggunakan akun/database operasional.

## Batas dan kendala

`agent-browser --version` tidak tersedia. Chrome awalnya gagal pada GPU sandbox dalam lingkungan tool terbatas, lalu berhasil dijalankan di luar sandbox tool. Hasil di atas adalah pemeriksaan Chrome lokal, bukan keberhasilan Agent Browser.

`graphify update .` berhasil memperbarui peta kode; lima file Svelte termasuk login diperingatkan mungkin diekstrak sebagian. Graphify menyatakan perubahan dokumen/gambar memerlukan pembaruan semantik terpisah; keberhasilan peta kode tidak dianggap verifikasi semantik dokumen.

Belum diuji: autentikasi/database/sesi nyata, perangkat mobile dan keyboard layar nyata, pembaca layar/teknologi bantu, password manager nyata, browser-toolbar zoom, serta pemulihan ketika navigasi `/akses` ditolak. Implementasi memiliki pesan pemulihan dan tautan “Buka halaman utama”, tetapi cabang penolakan navigasi belum dibuktikan oleh tes browser. Hasil ini bukan sertifikasi aksesibilitas atau pernyataan kesiapan produksi; perubahan belum dideploy.
