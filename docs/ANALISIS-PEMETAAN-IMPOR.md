# Pemeriksaan pemetaan impor riwayat

Pemeriksaan baca saja pada 1 Desember 2026. Tidak ada identitas individu, isi catatan presensi, atau data sumber yang disalin ke dokumen ini maupun diimpor. Pemeriksaan menggunakan metadata workbook dan rentang terbatas; angka di bawah bukan audit seluruh lembar atau rekonsiliasi dengan database TPQ.

## Santri

[Sumber santri](https://docs.google.com/spreadsheets/d/1pZ03IPp9Ab__3y3254cnwcZSqE-8_kJGqu_TSnv6-bs/edit) memiliki enam tab Angk. dan tiga tab SDN yang terlihat. Rentang A8:CT100 dari masing-masing tab diperiksa dengan kriteria baris bernomor dan bernama serta kolom pertemuan bernomor atau titik, mengikuti pola seleksi impor. Baris di luar rentang tidak diperiksa.

| Tab | Baris santri terdeteksi | Tanda presensi terdeteksi | Tanda dalam kolom tanpa tanggal |
|---|---:|---:|---:|
| Angk. 1 | 23 | 1239 | 0 |
| Angk. 2 | 13 | 243 | 0 |
| Angk. 3 | 24 | 1267 | 0 |
| Angk. 4 | 28 | 1484 | 0 |
| Angk.5 | 27 | 1619 | 0 |
| Angk.6 | 24 | 335 | 0 |
| SDN.1 | 0 | 0 | 0 |
| SDN.2 | 15 | 0 | 0 |
| SDN.3 | 10 | 0 | 0 |

Hitungan itu tidak menunjukkan bahwa identitas atau penempatan di aplikasi sudah cocok. Kolom bertanggal kosong tetap ada pada semua tab, namun pada rentang baris dan kriteria di atas tidak ditemukan tanda dalam kolom tersebut. Tiga tab SDN tidak menampilkan tanggal pada baris 10 dan tidak menghasilkan tanda terdeteksi dalam rentang ini; hal tersebut bukan dasar untuk menebak tanggal atau menyatakan seluruh tab kosong.

Pengujian tambahan menggunakan satu kelompok dari `Angk. 1` baris 11–100. Nama diganti dengan identitas sintetis dan penempatan dibuat pada database sementara. Sebanyak 6 santri sintetis menghasilkan 324 entri pratinjau: 260 Hadir, 6 Alpa, 42 Izin, dan 16 Sakit, sesuai tanda pada kelompok sumber yang diuji. Pratinjau tidak menyimpan pertemuan. Hasil ini tidak membuktikan identitas atau penempatan TPQ, dan tidak mencakup kelompok lain.

Pengujian kemudian diperluas ke satu kelompok pada masing-masing enam tab Angk., tetap dengan nama dan penempatan sintetis. Dari 1.593 tanda, 1.467 masuk pratinjau dan 126 ditahan karena tanggal tidak dapat dibaca pada `Angk.5`; tipe kehadiran yang diterima sesuai tanda sumber. Lima kelompok lainnya menghasilkan pratinjau tanpa masalah dalam pengujian ini. Ini bukan pemeriksaan seluruh kelompok, bukan pencocokan identitas nyata, dan tidak menyimpan pertemuan.

Pemeriksaan berikutnya mencakup seluruh 21 kelompok dengan kelas dan nama pada baris 11–100 dari enam tab Angk., menggunakan 139 identitas dan penempatan sintetis. Dari 6.187 tanda, 5.702 tampil pada pratinjau dan 485 pada empat kelompok `Angk.5` tertahan karena tanggal tidak dapat dibaca; jenis kehadiran yang tampil sesuai tanda yang diuji. Tidak ada pertemuan yang disimpan. Ini tidak memverifikasi identitas nyata, data di luar rentang, kelompok SDN, atau apakah tanggal dan penempatan pada sumber benar.

Kolom `KLS` pada tab Angk. membagi baris ke beberapa kelas. Operator perlu memilih kelas yang tepat dan mencocokkan nama serta riwayat penempatan satu per satu sebelum konfirmasi. Tab SDN tidak memuat kolom `KLS` pada posisi tersebut; kelas tujuan harus diverifikasi oleh pengelola. `Angk.5` memuat header `SEPTEEMBER` pada baris 9 yang tidak dikenali parser; perbaiki sumber berdasarkan verifikasi pengelola, jangan menyimpulkan bulan dari kolom sebelumnya. Tahun 2026 merupakan keputusan pengguna, bukan pembuktian dari header.

## Guru

[Sumber guru](https://docs.google.com/spreadsheets/d/1HOsHqx5ovzJkDlTl83Su9YIo1b90PGtYeCQULOrOGaU/edit) memiliki tab `DES.26` dan `JAM AMAL` yang terlihat, sedangkan tab Januari–November tersembunyi. Pemeriksaan tambahan membaca `DES.26!A1:I100`, yang mencakup dua blok lengkap dan sebagian blok ketiga, bukan seluruh workbook.

Contoh `DES.26!A37:H42` memuat tanggal 28–31 dengan kotak centang FALSE, lalu dua baris hari tanpa tanggal dengan kotak centang FALSE. False pada template bertanggal tidak dengan sendirinya membuktikan bahwa kegiatan tidak dilakukan; tanggal yang diperiksa juga meliputi tanggal setelah pemeriksaan. Baris tanpa tanggal yang masih mengandung nilai akan menimbulkan masalah pada pratinjau. Pengelola perlu menentukan data yang memang telah dicatat sebelum mengonfirmasi impor; jangan menganggap baris template sebagai catatan operasional terverifikasi. JAM AMAL merupakan jadwal, bukan jam hadir aktual, sesuai keputusan pengguna.

Satu blok `DES.26` diuji dengan identitas sintetis: nilai FALSE tetap muncul pada pratinjau dan konfirmasi ditolak karena ada tanggal tidak tersedia. Tidak ada presensi guru yang disimpan dalam pengujian tersebut; peninjauan manusia tetap diperlukan untuk nilai template yang sudah memiliki tanggal.

Inventaris baca saja pada salinan XLSX yang diekspor pada 1 Desember menemukan 85 baris berlabel `Nama` pada 12 tab bulanan: JAN 6, FEB 6, MAR 6, APRIL 7, MEI 7, JUNI 7, JULI 7, AGT 7, SEP 7, OKT 9, NOV 8 dan DES 8. Ini adalah jumlah kandidat blok, bukan jumlah orang unik atau catatan yang valid. Salinan ekspor menandai NOV dan DES terlihat dan sepuluh tab bulanan lainnya tersembunyi; status ini berbeda dari metadata yang dicatat sebelumnya dan tidak membuktikan kapan atau mengapa status sumber berubah. Setiap blok tetap harus dicocokkan dan diperiksa lewat pratinjau; tidak ada presensi nyata yang disimpan pada inventaris ini.

## Tindak lanjut

Untuk setiap kelas atau blok guru, cocokkan periode, tanggal, identitas, penempatan dan jumlah catatan pada pratinjau dengan sumber yang telah diverifikasi; selesaikan masalah tanggal dan nama sebelum konfirmasi. Makna H, EV dan TB, kelengkapan sumber, serta identitas historis tetap memerlukan konfirmasi TPQ. Sumber dan database operasional tidak diubah dalam pemeriksaan ini.
