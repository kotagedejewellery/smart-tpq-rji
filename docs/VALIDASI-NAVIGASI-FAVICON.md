# Validasi navigasi dan favicon — 3 Desember 2026

## Penyebab dan perubahan

Timeout `forward confirmation` direproduksi pada pengulangan keempat dalam tes navigasi terfokus. Instrumentasi menunjukkan handler `hashchange` menyinkronkan tampilan ke dashboard ketika router sebenarnya sedang membatalkan Back untuk meminta konfirmasi. Kondisi tampilan dashboard kemudian membuat tes mengirim Forward sebelum rollback dan konfirmasi selesai.

Regresi deterministik menahan `history.go(1)` milik rollback router. Sebelum perbaikan, judul berubah menjadi `Assalamu'alaikum, Pengguna Uji admin` padahal yang diharapkan tetap `Pembelajaran`. Sesudah `syncNativeHash` juga memeriksa `!navigationPrompt`, regresi yang sama lulus. Tes permanen berada di `app/scripts/check-dashboard-ui.mjs` dan memeriksa tampilan sebelum konfirmasi serta pembatalan setelah rollback dilanjutkan.

Startup Chrome juga beberapa kali mengalami `EBUSY` saat membaca `DevToolsActivePort`. Helper sekarang mengulang pembacaan untuk kunci sementara tersebut dalam deadline startup existing. Error lainnya tetap dilaporkan. Tes Windows memakai file dengan exclusive lock; lima tes startup lulus.

## Bukti

- Tes navigasi terfokus setelah perbaikan: **30 pengulangan lulus**, termasuk rollback tertunda, pembatalan/konfirmasi Back dan Forward, draft tetap utuh, serta CPU throttling 20×. Harness sementara dan instrumentasi debug sudah dihapus; regresi deterministik dipertahankan dalam suite dashboard.
- `npm run check`: **0 error, 0 warning**. `npm run build`: berhasil. `npm test`: **30 lulus, 26 dilewati**, flag integrasi database nonaktif.
- `node --test scripts/check-chrome-startup.mjs`: **5 lulus** pada Windows.
- Suite dashboard/workspace lengkap lulus setelah perbaikan, termasuk seluruh role, Back/Forward, perlindungan draft, formulir, dan unduhan. API diintersep dengan fixture sintetis; database aplikasi tidak digunakan.

## Pemilihan favicon browser

`node scripts/check-favicon-ui.mjs` membuka login dengan profil browser sementara, menyediakan ikon lama sintetis yang dapat di-cache, lalu melakukan reload biasa ke deklarasi favicon RJI. Tes menunggu unduhan favicon, memberi waktu decoding browser, menutup browser untuk flush cache, kemudian membaca database `Favicons` milik profil uji dengan `readOnly:true`. Mapping URL halaman harus menunjuk aset RJI dan memiliki bitmap tersimpan.

**Chrome dan Edge lulus**: mapping menunjuk aset RJI sesudah pergantian ikon lama; bitmap 16 × 16 dan 32 × 32 tersimpan. Bukti ada di `.impeccable/favicon-browser/selection.json`, `.impeccable/favicon-edge/selection.json`, dan `selected-16.png`/`selected-32.png` masing-masing direktori. Bitmap browser diperiksa: hanya lambang, tanpa wordmark.

Untuk Edge, atur `CHROME_PATH` ke executable Edge dan `FAVICON_TEST_OUTPUT` ke direktori bukti terpisah. Tes hanya mengizinkan URL localhost. Tidak ada profil browser pengguna atau database aplikasi yang dibuka/diubah.

## Batas bukti

- Cache browser membuktikan pemilihan favicon tab dan bitmapnya, bukan screenshot bilah tab native pada tema OS terang/gelap. Pratinjau bitmap terang/gelap tersedia pada validasi logo sebelumnya. Agent Browser/Desktop tidak tersedia; browser diperiksa melalui CDP lokal.
- Firefox, Safari, perangkat fisik, dan VPS belum diuji. Hasil Chrome/Edge tidak digeneralisasi ke browser tersebut. Tidak ada bukti yang mengharuskan fallback PNG/ICO, sehingga aset produk tidak diubah lagi.
- Tes favicon memiliki waktu settle decode 3 detik setelah unduhan; hasil akhir tetap diperiksa dari cache setelah shutdown, bukan diasumsikan dari waktu tunggu.
- Resolusi sumber logo tetap 248 × 98 px; pembungkus SVG tidak menambah detail.
- Graphify diperbarui dengan peringatan ekstraksi parsial pada enam file Svelte; svelte-check bersih. Tidak dilakukan staging, commit, atau deploy.
