# Validasi UI/UX dashboard /akses

Tanggal: 2 Desember 2026. Cakupan: dashboard ringkasan dan shell navigasi/header `/akses`, diimplementasikan lokal. Belum dipush atau dideploy. Hasil eksekusi di bawah berasal dari agen utama; dokumen ini tidak mengklaim pengujian VPS.

## Hasil implementasi

[Halaman akses](../app/src/routes/akses/+page.svelte) dan [CSS](../app/src/app.css) kini memakai area kerja penuh setelah sidebar untuk dashboard, toolbar filter sejajar, ringkasan data terakses terpisah dari statistik periode, tiga metrik utama, serta rincian kehadiran dan penjelasan rumus. Grafik kosong diganti petunjuk yang sesuai peran. Formulir pengelolaan menu lain tidak ikut dilebarkan.

Kegagalan pemuatan awal menampilkan error dan aksi coba lagi tanpa angka nol palsu. Filter pilihan dan filter yang sudah diterapkan tetap terpisah; hasil terakhir dipertahankan saat refresh gagal dengan penjelasan eksplisit. Nilai 0% dibedakan dari persentase tanpa data. Hash tujuan, API, permission server, rumus, dan pagination tetap dipertahankan.

Navigasi dikelompokkan, label daftar/kelola santri diperjelas, dan drawer mobile mengelola fokus, Tab/Shift+Tab, Escape, serta `inert` pada area belakang. Identitas hijau, font sistem, dan Lucide existing dipertahankan. Tidak ada dependency baru.

Sumber keputusan: [proposal](PROPOSAL-DASHBOARD-UX.md) dan [analisis source](ANALISIS-DASHBOARD-UX.md).

## Pemeriksaan yang dijalankan

| Pemeriksaan | Hasil aktual |
|---|---|
| `npm.cmd run check` | Lulus; 0 error, 0 warning. |
| `npm.cmd run build` | Lulus. |
| `npm.cmd test` | 30 tes lulus, 26 dilewati; 11 file lulus, 14 dilewati. Tes yang dilewati bukan bukti kelulusan. |
| Impeccable `detect app/src/routes/akses app/src/app.css --json` | Menghasilkan `[]`. |
| Chrome pengembangan dan build produksi lokal | Cakupan awal lulus pada pengembangan; cakupan final yang diperluas lulus pada build di `127.0.0.1:4173`. |
| Lebar 320/390/768/1366/1920 px | Dashboard memenuhi area kerja, tanpa overflow horizontal halaman; tabel memiliki area gulir tersendiri. |
| Viewport 390 × 400 px | Filter, tombol, penjelasan, dan tautan laporan digulir dan difokuskan; assertion keterjangkauan lulus. |
| CSS zoom 200% | Assertion reflow lulus; bukan pengujian browser-toolbar zoom. |
| Admin, guru, wali | Keadaan kosong dan berisi diuji; menu admin tidak tersedia untuk guru/wali, wali tanpa filter kelas dan rekap kelas. Seluruh respons API sintetis. |
| Gagal memuat awal | Daftar gagal tidak merender kartu nol; coba lagi memulihkan dashboard. Gagal ringkasan awal juga diuji tanpa hasil palsu. |
| Pending, submit ganda, gagal refresh | Area hasil berstatus sibuk, tombol disabled, satu request; hasil lama tetap berlabel ketika gagal, lalu retry berhasil. |
| Filter dan pagination | Pilihan belum diterapkan diberi indikator; filter kelas diterapkan; pagination memakai bulan hasil yang diterapkan, bukan draft input. |
| Retry pagination gagal | Mengulang bulan, kelas, dan offset request gagal walaupun kedua filter draft berbeda. Offset 50 tetap 50; draft input tidak berubah. |
| Nol versus tidak tersedia | 0% kehadiran dan tanda — untuk kelancaran tanpa data dibedakan. |
| Navigasi | Smoke test seluruh tujuan menu admin, hash aktif, Back, serta kembali ke dashboard lulus. Ini bukan tes seluruh operasi tiap menu. |
| Perubahan belum disimpan | Draf pembelajaran diedit: menu desktop/mobile, Back, dan Forward meminta konfirmasi. Batal mempertahankan URL, view, dan nilai; lanjut berpindah tanpa membuang nilai draf. Batal di mobile mempertahankan drawer. |
| Drawer mobile | Fokus awal, perputaran Tab/Shift+Tab, Escape, pengembalian fokus, dan `inert` area belakang lulus. Snapshot menunggu animasi selesai. |
| Fokus filter | Tab keyboard nyata melalui CDP mengaktifkan fokus; assertion outline bukan `none`, lebar minimum 3 px, dan kontras outline kontrol yang disampel lulus. |
| Target sentuh | Filter dan tautan laporan yang diperiksa memiliki tinggi minimum 44 px. |
| Regresi login | Skrip login existing lulus pada build produksi lokal, termasuk pemulihan redirect sesi dan tujuan berhasil yang dirender. |

Skrip: [check-dashboard-ui.mjs](../app/scripts/check-dashboard-ui.mjs) dan [check-login-ui.mjs](../app/scripts/check-login-ui.mjs). Semua API yang dipakai tes diintersep; tidak ada akun, sesi, atau database operasional yang digunakan.

## Bukti visual dan kontras

Bukti tersimpan di `.impeccable/dashboard/`:

- [Desktop 1920](../.impeccable/dashboard/populated-1920.png), [desktop 1366](../.impeccable/dashboard/populated-1366.png), [tablet](../.impeccable/dashboard/populated-768.png), [mobile 390](../.impeccable/dashboard/populated-390.png), [mobile 320](../.impeccable/dashboard/populated-320.png), dan [zoom](../.impeccable/dashboard/zoom.png).
- [Admin kosong](../.impeccable/dashboard/admin-empty.png), [guru kosong](../.impeccable/dashboard/guru-empty.png), [wali kosong](../.impeccable/dashboard/wali-empty.png), serta `guru-populated.png` dan `wali-populated.png`.
- [Gagal awal](../.impeccable/dashboard/initial-error.png), [pending](../.impeccable/dashboard/pending.png), [gagal refresh](../.impeccable/dashboard/refresh-error.png), dan [drawer mobile](../.impeccable/dashboard/mobile-menu.png).

[contrast.json](../.impeccable/dashboard/contrast.json) mencatat 18 sampel computed style pada teks, kontrol filter, statistik, tabel, navigasi, batas input, outline fokus, dan ikon menu. Komposisi alpha latar sidebar diperhitungkan. Sampel teks terendah 5,82:1; batas input 3,14:1; outline fokus 3,57:1; ikon menu 6,66:1. Sampel fokus diperiksa setelah Tab keyboard, termasuk style dan ketebalan outline yang terlihat. Ini pengukuran terbatas pada kontrol yang disampel, bukan audit seluruh state atau sertifikasi aksesibilitas.

Review visual independen memberikan **ship** setelah warna teks CTA kosong diperbaiki dan capture drawer diambil setelah transisi selesai. Review Standards menghasilkan 0 temuan material. Review Spec terakhir menghasilkan 0 temuan tersisa setelah target sentuh tautan laporan dan petunjuk bulan khusus wali diperbaiki.

Review lanjutan menemukan dua gap yang telah diperbaiki: retry dahulu menggunakan filter draft/offset 0, dan tautan hash native melewati guard `beforeNavigate`. Tes retry baru terbukti gagal sebelum perbaikan. Implementasi kini menyimpan parameter request gagal dan menggunakan `goto` untuk seluruh tautan antar-view, dengan sinkronisasi sesudah navigasi. Callback laporan hanya dijalankan setelah tujuan tercapai. Tes dashboard dan login lulus pada build produksi lokal; review Standards/Spec perbaikan menghasilkan nol temuan. Konfirmasi berpindah menu tidak berarti menghapus draf yang masih ada di state halaman.

## CI dan menjalankan ulang

[Workflow deploy](../.github/workflows/deploy.yml) menjalankan pemeriksaan dashboard setelah pemeriksaan login pada hasil build lokal yang sama. Bukti dashboard masuk subfolder artifact UI existing. Runner GitHub belum dijalankan karena perubahan belum dipush.

Dengan server pengembangan lokal aktif, jalankan dari `app`:

```powershell
$env:DASHBOARD_TEST_URL = 'http://127.0.0.1:5174'
node scripts/check-dashboard-ui.mjs
```

Untuk hasil build produksi, hidupkan `node build/index.js` dengan `ORIGIN=http://127.0.0.1:4173`, `HOST=127.0.0.1`, dan `PORT=4173`, lalu gunakan URL tersebut sebagai `DASHBOARD_TEST_URL`. `CHROME_PATH` dapat menunjuk Chrome terpasang; `DASHBOARD_TEST_OUTPUT` mengatur lokasi bukti.

## Batas dan kendala

`agent-browser` tidak tersedia pada sesi ini. Pemeriksaan memakai Chrome melalui CDP dan Node bawaan; Chrome dijalankan dengan eskalasi sandbox setelah keterbatasan GPU pada lingkungan tool diketahui. Impeccable context telah dijalankan satu kali pada sesi ini; `DESIGN.md` belum tersedia sehingga visual existing menjadi acuan.

Pembaruan Graphify terakhir berhasil: 597 node, 1437 edge, dan 42 community. Ekstraksi memperingatkan lima file Svelte mungkin parsial; perubahan dokumen/gambar memerlukan pembaruan semantik terpisah. Peta kode tidak dianggap verifikasi semantik dokumen.

Belum diuji: API/permission server dengan sesi nyata, perangkat mobile dan keyboard layar nyata, pembaca layar, browser-toolbar zoom, dan operasi mutasi menu pengelolaan. Guard perubahan belum tersimpan diuji runtime dengan draf pembelajaran; rapor/presensi memakai guard bersama tetapi belum diuji langsung dengan edit kedua formulir tersebut. Tidak ada perubahan database, push, atau deployment dalam validasi ini.
