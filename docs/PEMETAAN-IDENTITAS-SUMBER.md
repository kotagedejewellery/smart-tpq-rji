# Ketersediaan identitas pada spreadsheet presensi

Pemeriksaan baca saja, 1 Desember 2026. Pengguna menyatakan spreadsheet yang sudah diberikan adalah sumber identitas dan kelas. Pemeriksaan ini menguraikan informasi yang dapat digunakan tanpa menganggap seluruh identitas atau penempatan telah terverifikasi. Tidak ada nama individu yang disalin ke dokumen ini.

## Sumber santri

Pada [spreadsheet presensi santri](https://docs.google.com/spreadsheets/d/1pZ03IPp9Ab__3y3254cnwcZSqE-8_kJGqu_TSnv6-bs/edit), metadata menunjukkan enam tab Angk. dan tiga tab SDN terlihat. Header `A8:C8` pada keenam tab Angk. adalah `No`, `Nama`, `KLS`. Jadi nama dan nilai kelas tersebut dapat dipakai sebagai dasar pencocokan riwayat; `No` adalah label nomor baris, bukan bukti NIS resmi. Pada tiga tab SDN, header yang diperiksa adalah `No`, `Nama`, dan nomor pertemuan pada kolom C; tidak ada label kelas pada posisi itu. Identitas dan kelas SDN memerlukan pencocokan yang sesuai, bukan penetapan otomatis berdasarkan nama tab.

Pada header identitas `A8:C8` yang diperiksa tidak ada kolom berlabel NIS atau tanggal mulai/akhir penempatan. Ini bukan audit seluruh workbook dan bukan bukti bahwa NIS atau riwayat penempatan tidak tersedia di area atau dokumen lain. Tanggal pertemuan pada header presensi tidak dengan sendirinya menetapkan tanggal masuk atau pindah kelas. Metadata mencantumkan tab `LAPORAN KBM` tersembunyi; isi tab itu belum diperiksa dalam pemeriksaan ini.

Pemeriksaan tambahan pada salinan XLSX memindai label tepat `NIS`, `NISN`, `NOMOR INDUK`, `TANGGAL MULAI` dan `TANGGAL MASUK`, termasuk tab tersembunyi; tidak menemukan label tersebut atau sel dengan format email. Sebanyak 32 sel tidak dapat dibaca sebagai teks oleh ExcelJS, sehingga hasil ini bukan bukti bahwa informasi tersebut tidak ada di workbook. Pencarian ini tidak mengaudit label dengan nama lain, gambar atau informasi di luar sel.

Pada database sementara, nama dari sumber digunakan dalam uji pencocokan 21 kelompok Angk. baris 11–100. NIS, nama kelas tujuan dan tanggal penempatan pada database itu dibuat khusus untuk pengujian; 5.702 catatan muncul dan 485 pada `Angk.5` tertahan karena tanggal tidak terbaca. Pemeriksaan ini menunjukkan cara nama pada sumber dapat dicocokkan, bukan bahwa identitas, NIS, tanggal masuk atau kelas historis telah diverifikasi. Tidak ada data presensi yang disimpan.

Pengguna menyetujui ID sementara yang ditandai dan dapat diganti ketika NIS resmi tersedia. Kode master kini dapat membuat ID itu saat NIS kosong, sementara tanggal mulai penempatan tetap diperlukan; impor riwayat mencocokkan nama dan penempatan yang berlaku pada tanggal pertemuan. Lihat [skema master](../app/migrations/002_master_data.sql), [pembuatan santri](../app/src/lib/server/master.ts), dan [impor riwayat](../app/src/lib/server/history-import.ts). Karena itu, nilai yang belum terbukti tidak boleh diambil dari nomor baris atau dibuat seolah-olah NIS/tanggal resmi. Kelas sumber dapat dijadikan kandidat yang diperiksa, termasuk kemungkinan perubahan kelas sepanjang periode.

## Sumber guru

Pada [spreadsheet presensi guru](https://docs.google.com/spreadsheets/d/1HOsHqx5ovzJkDlTl83Su9YIo1b90PGtYeCQULOrOGaU/edit), `DES.26!A5:B6` mencakup label `Nama` dan `Jabatan`; `DES.26!A7:I8` memuat hari, tanggal, H, sesi 1–3, EV, TB dan keterangan. `JAM AMAL!B4:E4` memuat hari, jam datang, jam pulang dan jam/hari. Berdasarkan keputusan pengguna, jam amal adalah jadwal, bukan waktu aktual. Nama pada blok dapat digunakan sebagai kandidat pemetaan ke akun guru, dengan pemeriksaan operator sebelum konfirmasi.

Email tidak ditemukan pada rentang header guru yang disebut di atas; ini bukan audit semua blok, tab tersembunyi, atau isi workbook. Aplikasi saat ini memakai email unik untuk akun dan meminta akun guru tujuan saat impor; lihat [skema autentikasi](../app/migrations/001_auth.sql) dan [impor guru](../app/src/lib/server/teacher-history-import.ts). Nama sumber dan akun yang dipilih perlu ditinjau bersama agar catatan tidak tertukar.

## Tindak lanjut

Gunakan dua spreadsheet yang sudah diberikan untuk menyiapkan kandidat nama, kelas dan blok guru serta pratinjau, lalu selesaikan nilai yang tidak terbukti dari rentang yang diperiksa bersama pengelola TPQ. Pemetaan identitas, tanggal perpindahan, email dan NIS belum boleh dinyatakan lengkap hanya dari pemeriksaan header ini. Sebelum konfirmasi impor, periksa masalah tanggal pada `Angk.5` dan baris guru tanpa tanggal serta status FALSE template seperti dijelaskan di [analisis pemetaan impor](ANALISIS-PEMETAAN-IMPOR.md). Sumber tetap tidak diubah dan tidak ada data operasional diimpor pada pemeriksaan ini.
