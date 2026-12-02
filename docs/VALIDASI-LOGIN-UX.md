# Validasi UI/UX login

Tanggal: 2 Desember 2026. Cakupan: implementasi lokal `/login`; belum dideploy ke VPS. Hasil eksekusi di bawah berasal dari pengujian agen utama. [Proposal](PROPOSAL-LOGIN-UX.md) merekam kondisi sebelum implementasi; dokumen ini mencatat hasil dan batas pemeriksaan setelah perubahan.

## Kesesuaian desain

Halaman tetap memakai identitas hijau, permukaan terang, dan font sistem existing. Token pada [app.css](../app/src/app.css) menjadi bukti visual: `--green: #075b3e`, `--deep: #063f2f`, `--bg: #f4f7f4`, `--paper: #fff`, `--ink: #1c3029`, dan `--border: #e2eae4`. Font tetap `ui-sans-serif, system-ui` beserta fallback existing. Tidak ada font atau dependency baru.

Pada [implementasi login](../app/src/routes/login/+page.svelte), revisi final menggantikan kartu maksimum 1080 px dengan layout selebar viewport tanpa margin luar dan tinggi minimum `100svh`. Desktop memakai panel hijau 45% dan putih 55%; formulir maksimum 480 px dan footer berada di panel putih. Pada lebar ≤900 px panel menjadi satu kolom selebar layar dan pengantar diringkas. Tinggi mengikuti konten sehingga halaman pendek tetap dapat digulir. Label/bantuan 14 px, input 16 px, input/tombol utama minimum 50 px, dan toggle minimum 44 px dipertahankan. CSS tetap terlingkup pada login; logika autentikasi tidak diubah dalam revisi layout ini.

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
| Chrome lokal, lebar 320/390/768/1366/1920 px | Lulus: tanpa margin luar/overflow horizontal, tinggi minimum memenuhi viewport, formulir maksimum 480 px, footer di panel putih, pembagian desktop 45%/55%, serta panel satu kolom tanpa celah luar. Kontrol muat secara horizontal; screenshot dibuat. |
| CSS zoom 200% | Pemeriksaan reflow/overflow lulus. Ini CSS zoom, belum browser-toolbar zoom. |
| Viewport pendek 390 × 400 px | Email, sandi, toggle, submit, dan bantuan digulir satu per satu; hit-test memastikan terlihat/tidak tertutup dan fokus diperiksa. Lulus, tanpa keyboard perangkat nyata. |
| Tab, Shift+Tab, Enter, toggle sandi | Urutan fokus, fokus terlihat pada kontrol yang diperiksa, toggle lewat keyboard, dan submit Enter lulus. |
| Input kosong/format email, Caps Lock | Pesan lokal, fokus bidang invalid pertama, tanpa request pada input invalid, serta indikator Caps Lock sintetis lulus. |
| Pending dan submit ganda | `aria-busy`, tombol disabled, dan hanya satu request untuk submit berulang lulus. |
| Respons 401/429/503/jaringan gagal | Pesan sesuai keadaan, sandi sintetis tetap tersedia, dan tombol dapat dicoba kembali; seluruh respons diintersep. |
| Sesi ditolak setelah respons sukses | Redirect kembali ke `/login` pada URL yang sama memulihkan formulir editable, mempertahankan email, mengosongkan sandi, menampilkan pesan sesi dan tombol masuk. Percobaan ulang mengirim request baru. |
| Berhasil setelah mencoba ulang | `/akses` benar-benar dirender dengan `.access-shell`, pengguna sintetis “Wali Uji”, dan heading “Ringkasan pembelajaran”; formulir login tidak tersisa. Semua data/API diintersep, tanpa sesi atau database nyata. |
| Autofill dan bantuan | Atribut `username`/`current-password` dan URL bantuan sesuai; tidak menguji password manager atau ketersediaan website tujuan. |
| Kontras dan reduced motion | 60 sampel computed style termasuk pengulangan memenuhi ambang 4,5:1 untuk teks dan 3:1 untuk batas, fokus, dan ikon terpilih. Nilai terendah masing-masing 4,87:1 dan 3,14:1. Spinner berhenti saat reduced motion aktif. Bukan audit aksesibilitas lengkap. |
| Browser pada build produksi lokal | Skrip lulus pada server pengembangan dan hasil build di `127.0.0.1:4173`. |
| Workflow CI | Blok shell pemeriksaan browser lulus `bash -n`; runner GitHub belum dijalankan karena perubahan belum dipush. |

Skrip: [check-login-ui.mjs](../app/scripts/check-login-ui.mjs). Bukti lokal di `.impeccable/review/`: `small.png`, `mobile.png`, `tablet.png`, `desktop.png`, `user-1920.png`, `zoom.png`, `error.png`, `invalid.png`, `session-rejected.png`, `short-viewport.png`, `success-destination.png`, serta pengukuran `contrast.json`. Batas capture diperbaiki agar mencakup seluruh viewport, kemudian screenshot diambil ulang.

Sampel kontras mencakup label, heading, isi, input, ikon, tombol, footer, placeholder, dan batas input; hover tombol/toggle/input/tautan; fokus keyboard email/sandi/toggle/submit/tautan; teks/batas invalid; Caps Lock; loading beserta input readonly dan toggle dengan latar input aktual; serta teks/ikon error 401, 429, 503, dan jaringan. Cakupan ini terbatas pada elemen dan state yang diukur.

Regresi redirect sesi semula gagal dengan `Session rejection must unlock login: true !== false`. Perbaikan memakai `afterNavigate` untuk menghapus status `signedIn` ketika kembali ke `/login` dan menampilkan pesan sesi. Tes yang sama kemudian lulus pada pengembangan dan build produksi lokal. Ini membuktikan pemulihan redirect sesi, bukan cabang exception `goto`.

Review visual independen untuk layout penuh memberikan disposition **ship** setelah memeriksa enam screenshot desktop, mobile, tablet, layar kecil, dan zoom. Tidak ditemukan clipping, tumpang tindih, atau masalah keterbacaan material. Review tersebut terbatas pada gambar; hasil interaksi dan kontras berasal dari skrip agen utama. Review kode Standards dan Spec menghasilkan nol temuan.

Pengujian build produksi sempat gagal pada assertion `Loading button is distinct`: respons simulasi 250 ms selesai sebelum seluruh pemeriksaan loading selesai. Skrip kini menahan respons dengan promise sampai assertion loading selesai dan request teramati, lalu melepaskannya. Pengujian produksi lokal diulang dan lulus; perubahan ini hanya memperbaiki sinkronisasi tes.

[Workflow deploy](../.github/workflows/deploy.yml) kini menjalankan pemeriksaan browser setelah build dalam job pemeriksaan yang menjadi prasyarat deploy. Workflow memakai Chrome yang tersedia, menghidupkan hasil build, menyimpan screenshot/pengukuran kontras/log server dengan `if: always()`, dan menghentikan proses server lewat trap. Pemeriksaan sintaks lokal tidak membuktikan eksekusi runner atau deployment.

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

Untuk mengulang terhadap build produksi, setelah build jalankan dari `app` pada terminal pertama:

```powershell
$env:ORIGIN = 'http://127.0.0.1:4173'
$env:HOST = '127.0.0.1'
$env:PORT = '4173'
node build/index.js
```

Pada terminal kedua, jalankan skrip yang sama dengan `$env:LOGIN_TEST_URL = 'http://127.0.0.1:4173'`.

## Batas dan kendala

`agent-browser --version` tidak tersedia. Chrome awalnya gagal pada GPU sandbox dalam lingkungan tool terbatas, lalu berhasil dijalankan di luar sandbox tool. Hasil di atas adalah pemeriksaan Chrome lokal, bukan keberhasilan Agent Browser.

Pemanggilan `impeccable detect --target app/src/routes/login --json` sempat gagal karena `--target` membutuhkan `--cdp`. Setelah mengikuti bantuan CLI, `impeccable detect app/src/routes/login --json` berhasil dan menghasilkan `[]`.

`graphify update .` berhasil memperbarui peta kode; lima file Svelte termasuk login diperingatkan mungkin diekstrak sebagian. Graphify menyatakan perubahan dokumen/gambar memerlukan pembaruan semantik terpisah; keberhasilan peta kode tidak dianggap verifikasi semantik dokumen.

Belum diuji: autentikasi/database/sesi nyata, perangkat mobile dan keyboard layar nyata, pembaca layar/teknologi bantu, password manager nyata, browser-toolbar zoom, serta pemulihan ketika `goto('/akses')` melempar exception. Implementasi memiliki pesan pemulihan dan tautan “Buka halaman utama” untuk exception tersebut; tes browser membuktikan pemulihan redirect sesi, bukan cabang exception itu. Runner GitHub belum dijalankan dan perubahan belum dipush atau dideploy. Hasil ini bukan sertifikasi aksesibilitas atau pernyataan kesiapan produksi.
