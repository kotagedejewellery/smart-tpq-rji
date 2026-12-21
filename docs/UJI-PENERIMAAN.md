# Uji penerimaan RJI Smart TPQ

Status: **disiapkan, belum dilaksanakan maupun disetujui TPQ.** Diperbarui 21 Desember 2026 mengikuti fitur dan aturan di [PRD](PRD.md).

Dokumen ini memandu pengujian bersama admin, guru, dan wali santri. Pengujian internal tidak menggantikan hasil penerimaan mereka.

Rujukan otomatis:
- [alur pembelajaran](../app/src/lib/server/lessons.integration.test.ts)
- [alur rapor](../app/src/lib/server/report-cards.integration.test.ts)
- [pengujian impor](../app/src/lib/server/history-import.integration.test.ts)

Perwakilan TPQ mengikuti penerimaan melalui lingkungan uji online yang akan disiapkan kemudian. Pelaksanaan dan keputusan TPQ menunggu lingkungan tersebut.

## Persiapan

1. **Lingkungan.** Gunakan lingkungan uji terpisah dengan target database yang sudah diverifikasi. Jangan menjalankan pengujian yang mengubah data di database operasional. Jangan mereset database atau menghapus volume; ikuti [panduan operasional](PANDUAN-OPERASIONAL.md) untuk persiapan dan backup. Pastikan `ORIGIN` berisi alamat lingkungan uji agar QR rapor mengarah ke sana.
2. **Pencatatan.** Catat versi aplikasi, tanggal, perangkat, browser, URL lingkungan uji, serta nama pelaksana dan pendamping. Jangan mencatat kata sandi, data pribadi, atau isi dokumen riil dalam bukti uji.
3. **Akun sintetis.** Siapkan **Admin Uji**, **Guru A**, **Guru B**, **Wali A**, dan **Wali B**. Bila menguji reset lewat email (U19), siapkan kotak surat uji.
4. **Data dasar.**
   - Buat **Angkatan Uji** berisi **Kelas A** dan **Kelas B**, plus satu kelas tujuan kenaikan.
   - Buat **Santri A** (Kelas A) dan **Santri B** (Kelas B) dengan NIS uji unik, dan satu santri tanpa NIS.
   - Tugaskan Guru A ke Kelas A dan Guru B ke Kelas B. Tautkan Wali A ke Santri A dan Wali B ke Santri B.
   - Tetapkan wali kelas, dan pakai tanggal penempatan yang mendahului pertemuan uji.
5. **Semester dan jadwal.**
   - Buat semester yang tanggalnya mencakup seluruh pertemuan uji dan tanggal pindah kelas.
   - Susun Jadwal KBM untuk Kelas A dan B (minimal dua hari per pekan), catat satu hari libur TPQ di dalam semester, dan catat Mudir.
   - Untuk menguji kenaikan kelas, buat juga semester berikutnya.
6. **Berkas uji.** Siapkan berkas CSV/XLSX sintetis dengan struktur yang sesuai, termasuk contoh tanggal kosong dan data duplikat. Jangan memakai berkas sumber nyata di lingkungan uji tanpa prosedur TPQ.
7. **Pencatatan hasil.** Gunakan tabel hasil di bawah. Status awal **Belum diuji**; ubah menjadi **Lulus**, **Gagal**, atau **Terhalang** setelah pelaksanaan. Catat bukti, pelaksana, tanggal, dan masalah. Hasil yang berbeda tidak boleh ditandai lulus sebelum diuji ulang.

## Skenario

### Akses, master data, dan pembelajaran

| ID | Pelaksana dan langkah | Hasil yang diharapkan |
|---|---|---|
| U01 | Admin, Guru A, dan Wali A masuk memakai akun masing-masing, lalu keluar dan mencoba membuka kembali halaman terlindungi. | Setiap akun hanya melihat menu dan data sesuai cakupannya. Setelah keluar, halaman terlindungi tidak lagi dapat dibuka. |
| U02 | Admin membuat kelas, santri, semester, penugasan, dan hubungan wali sesuai persiapan. Admin membuat santri tanpa NIS, menggantinya dengan NIS resmi, lalu mencoba memakai NIS yang sudah ada. Admin membuka Riwayat Audit. | Santri tanpa NIS tampil "NIS belum ada" (tanpa kode panjang) di daftar dan cetakan, lalu dapat diganti NIS resmi. NIS ganda ditolak tanpa menimpa data. Audit mencatat "Santri ditambahkan" dan perubahan NIS. Riwayat yang sudah tercatat mempertahankan identitas lama. |
| U03 | Guru A mencoba membuka kelas atau pertemuan Kelas B. Wali A mencoba membuka data, rapor, dan ekspor Santri B lewat tautan langsung. | Akses lintas cakupan ditolak atau data tidak ditampilkan. Tidak ada data pihak lain yang terlihat. |
| U04 | Guru A membuat pertemuan Kelas A. Ia mengisi Hadir tanpa halaman, kelancaran, atau adab, menyimpan draf, lalu mencoba mengirim. Ia juga mencoba membuat pertemuan bertanggal besok. | Draf tersimpan dan tidak masuk ringkasan. Pengiriman yang belum lengkap ditolak dan draf tetap tersedia. Pertemuan bertanggal besok ditolak dengan pesan "Tanggal pertemuan tidak boleh melewati hari ini." |
| U05 | Guru A melengkapi jilid, halaman, kelancaran, dan adab, lalu mengirim. Ia membuka dasbor dan laporan kelas. | Pertemuan terkirim ikut dihitung. Kehadiran dihitung dari Hadir/Izin/Sakit/Alpa; kelancaran dan adab baik dari catatan Hadir yang dinilai. Periode kosong menampilkan "—", bukan persentase palsu. |
| U06 | Guru A mengoreksi pertemuan terkirim dengan alasan minimal 3 karakter. Admin membuka audit. Guru B dan Wali A mencoba mengoreksi pertemuan yang sama. | Koreksi sah memperbarui laporan berjalan dan tercatat di audit lengkap dengan rincian sebelum dan sesudah. Pengguna yang tidak berhak ditolak. |
| U07 | Admin memindahkan Santri A dari Kelas A ke Kelas B pada tanggal di tengah semester. Guru B mencatat pertemuan setelah pindah. Riwayat sebelum dan sesudah pindah dibandingkan. | Riwayat sebelum pindah tetap di kelas lama, pertemuan baru di kelas baru. Alasan pindah tersimpan di audit. |

### Rapor

| ID | Pelaksana dan langkah | Hasil yang diharapkan |
|---|---|---|
| U08 | Guru B membuat rapor Santri A dan mencoba mengajukannya dengan Materi Pokok atau Akhlaq yang belum lengkap. Ia lalu mengisi ke-16 komponen dengan nilai 86 dan mengajukan. Ia juga mencoba skenario kedua: tiga komponen Penunjang dikosongkan. | Pengajuan tanpa Pokok/Akhlaq lengkap ditolak. Nilai lengkap 86 menghasilkan rata-rata 86,0 dan predikat A. Penunjang yang kosong tampil "-" dan tidak ikut rata-rata. Akhlaq tidak masuk rata-rata. Wali belum dapat melihat rapor sebelum disahkan. |
| U09 | Admin mengembalikan rapor dengan alasan. Guru B mengajukan ulang, Admin mengesahkan, lalu Wali A membukanya. | Status mengikuti alur. Wali A dapat melihat rapor yang disahkan dalam format "Evaluasi Hasil Belajar". Kehadiran mencakup catatan Santri A di kedua kelas dan tercetak dalam hari (Sakit, Izin, Alpa). Kolom tanda tangan bertuliskan Mudir, Wali kelas, dan Orang tua/wali. Wali tidak melihat kolom "Rata-rata kelas"; admin dan guru melihatnya. |
| U10 | Setelah pengesahan, koreksi presensi sebuah pertemuan. Bila santri masih memakai ID sementara, ganti dengan NIS resmi. Periksa rapor lama, buat revisi, lalu sahkan revisi tersebut. | Laporan berjalan berubah, tetapi rapor lama tetap mempertahankan isi dan identitas saat disahkan. Revisi memakai NIS resmi terkini bila tersedia dan menjadi versi baru. Wali melihat versi terbaru. |
| U11 | Pindai kode QR pada rapor cetak atau PDF dengan kamera ponsel, tanpa login. Ulangi untuk rapor versi lama setelah U10. Coba juga alamat verifikasi dengan kode yang diubah. | QR terbaca dan membuka halaman "Rapor asli dan berlaku" berisi nama, NIS, kelas, semester, rata-rata/predikat, pengesah, tanggal, Mudir, dan versi, tanpa nilai per materi maupun nasihat. Rapor versi lama tampil "Rapor asli, tetapi sudah diganti" dengan versi terbarunya. Kode yang diubah tampil "Rapor tidak dikenali". |
| U12 | Admin atau guru kelas membuka Rapor Santri per kelas dan memilih "Cetak semua rapor disahkan". Wali mencoba membuka alamat cetak massal. | Satu halaman A4 per santri, urut nama, masing-masing dengan QR. Santri tanpa rapor disahkan hanya didaftar di layar dan tidak tercetak. Akses wali ditolak. |

### Laporan, ekspor, dan impor

| ID | Pelaksana dan langkah | Hasil yang diharapkan |
|---|---|---|
| U13 | Admin atau guru yang berhak membuka laporan kelas, mengunduh CSV/Excel, dan mencetak/menyimpan PDF. Wali membuka ekspor perkembangan anak dan mencetak rapor yang disahkan. | Cakupan, tanggal, jumlah, nilai, dan status sesuai layar. PDF dan Excel dapat dibuka dan terbaca di desktop maupun ponsel, dengan teks Arab utuh. Akses langsung oleh pengguna lain ditolak. |
| U14 | Admin mempratinjau CSV master serta XLSX riwayat santri dan guru sintetis, termasuk data bertanggal kosong atau duplikat, lalu mencoba mengonfirmasi. | Masalah terlihat dan data bermasalah tidak disimpan. Titik berarti Hadir; sel kosong tidak ditebak; capaian impor boleh kosong. Jadwal `JAM AMAL` tersimpan terpisah dari jam aktual. |

### Operasional harian

| ID | Pelaksana dan langkah | Hasil yang diharapkan |
|---|---|---|
| U15 | Admin menyusun Jadwal KBM, mencoba membuat dua jadwal kelas yang bentrok, dan menjadwalkan satu guru pada dua kelas di jam yang sama. Guru A dan Wali A membuka menu Jadwal. Admin menyalin jadwal ke semester berikutnya yang masih kosong. | Bentrok kelas ditolak. Guru ganda tersimpan dengan peringatan "Pengajar bentrok" yang hanya terlihat admin. Guru melihat penanda "Jadwal saya". Wali hanya melihat kelas anaknya. Penyalinan jadwal berhasil. |
| U16 | Admin mengisi libur nasional dari usulan SKB dan menambah satu libur TPQ. Pada hari libur, buka dasbor guru dan admin, lalu catat satu kelas pengganti. Untuk meniru revisi SKB, admin menambah satu hari berjenis Libur nasional pada tanggal 2027 yang tidak ada di SKB. Admin juga membuat semester yang mencakup tahun tanpa daftar SKB (misalnya 2028), lalu membuka dasbor. | Dasbor menampilkan "Hari libur: …". Hari libur tidak menjadi tunggakan dan tidak menambah pembagi persentase presensi guru. Kelas pengganti tetap dapat dicatat dan dihitung terkirim. Hari libur tiruan tadi bertanda "Berubah menurut SKB" dengan keterangan tanggalnya, dan tanda hilang setelah jenisnya diubah menjadi Libur TPQ. Bagian "Perlu perhatian" di dasbor admin memuat pengingat tahun tanpa daftar SKB dan hari libur yang berubah, dengan tautan ke menu Semester. Pada semester tahun tanpa daftar SKB, tombol usulan bertuliskan "Daftar SKB … belum tersedia" dan tidak aktif, bukan "Libur nasional sudah diisi". Libur TPQ tidak pernah ditandai. |
| U17 | Admin membuka dasbor pada tanggal yang memiliki kelas terjadwal yang belum dikirim, santri alpa, dan alpa 3 pertemuan berturut-turut. Ia juga berpindah ke tanggal sebelumnya. | Angka kelas, santri, presensi guru, dan rapor menunggu sesuai data. Santri alpa dan alpa beruntun tercantum. Tunggakan dikelompokkan per kelas (jumlah hari, rentang tanggal, draf, pengajar), dengan kelas yang paling banyak tertunggak di atas. |
| U18 | Guru A mengisi presensinya hari ini dan mencoba mengubah presensi kemarin. Admin mengoreksi presensi kemarin dan mengatur jam amal Guru A. Rekap bulanan dibuka, dicetak, dan diekspor ke Excel. | Guru hanya dapat mengisi presensi hari ini. Koreksi admin dan perubahan jam amal tercatat di Riwayat Audit. Jam per hari hanya menghitung Sesi 1–3, EV, dan TB. Persentase = hari H ÷ hari mengajar terjadwal, tidak termasuk hari libur. |
| U19 | Admin mereset kata sandi Guru B, lalu Guru B masuk. Wali A memakai "Lupa kata sandi" (bila email dikonfigurasi). Coba kata sandi baru 7 karakter. | Guru B wajib mengganti kata sandi sebelum dapat memakai aplikasi. Wali A menerima tautan reset yang berlaku 1 jam. Kata sandi kurang dari 8 karakter ditolak. |

### Pengelolaan semester

| ID | Pelaksana dan langkah | Hasil yang diharapkan |
|---|---|---|
| U20 | Admin membuat Rekap TPQ bulanan dan semester, lalu mencetak dan mengekspornya ke Excel. Angkanya dibandingkan dengan laporan kelas. | Persentase kehadiran, ketidakhadiran, kelancaran, dan adab baik sesuai laporan kelas. Pertemuan terkirim, terjadwal, dan tunggakan sesuai jadwal dan hari libur. Santri dengan kehadiran < 70% atau Alpa ≥ 3 tercantum sebagai perlu perhatian. |
| U21 | Admin mencatat dua pendaftar (salah satunya bernama sama dengan santri yang sudah ada), menerima satu dengan membuat akun wali baru, dan menolak satu dengan alasan. Wali baru tersebut lalu masuk. | Peringatan nama sama muncul sebelum diterima. Pendaftar yang diterima menjadi santri di kelas terpilih beserta biodatanya, dan wali tertaut. Wali baru wajib mengganti kata sandi. Penolakan tanpa alasan ditolak. Audit mencatat setiap keputusan. |
| U22 | Admin menjalankan Kenaikan kelas ke semester berikutnya: sebagian santri Naik, satu Tetap, satu Lulus. Admin juga membuka wizard saat semester berikutnya belum ada. | Pratinjau sesuai pilihan dan semua perubahan tersimpan sekaligus. Riwayat lama tetap di kelas lama. Lulus ditolak bila tanggalnya masih di masa depan. Tanpa semester berikutnya, layar mengarahkan ke menu Semester. |
| U23 | Admin mengganti Mudir dan tempat penandatanganan. Admin membuka dokumen cetak (laporan kelas, rekap, jadwal, daftar kelas) dan rapor yang sudah disahkan sebelumnya. | Dokumen cetak baru memuat "Mengetahui, Mudir …" dengan nama dan tempat terbaru. Rapor yang sudah disahkan tetap memuat nama Mudir saat pengesahan. Nomor HP Mudir hanya terlihat admin. |
| U24 | Periksa kolom dan tombol utama di layar ponsel dan desktop. Gunakan keyboard pada formulir dan tabel yang dapat digulir. | Isi terbaca, dan kontrol dapat dijangkau serta dipakai. Catat perangkat atau interaksi yang gagal. |

**Catatan aturan.** Aturan rapor di U08–U12 adalah aturan yang telah diputuskan pengguna:
- 16 komponen;
- rata-rata dari Materi Pokok dan Penunjang yang terisi, dibulatkan satu desimal;
- predikat A ≥ 86, B ≥ 71, C ≥ 60, D < 60;
- Akhlaq terpisah dari rata-rata.

Rapor lama yang memiliki komponen "Angka" tetap memakai aturan 17 komponen. Definisi dan format resmi tetap perlu diterima TPQ (lihat PRD bagian 11). Arti H, EV, dan TB serta perlakuan kotak yang belum diisi juga perlu diterima resmi. Lihat [analisis sumber impor](ANALISIS-PEMETAAN-IMPOR.md).

## Catatan pelaksanaan

### Pemeriksaan internal, 1 Desember 2026

Server build lokal dan PostgreSQL sementara diuji lewat HTTP, dengan akun, kelas, dan santri sintetis. Hasilnya:
- Login, penolakan pertemuan yang tidak lengkap, dan pencatatan pertemuan lengkap berjalan sesuai harapan.
- Penolakan akses lintas kelas dan oleh wali, termasuk untuk CSV/Excel, berjalan sesuai harapan.
- Riwayat wali terbatas pada anak yang terhubung.
- Setelah keluar, sesi tidak lagi memberi akses.

Pemeriksaan ini hanya mencakup sebagian U01, U03, U04, U05, dan U13.

### Pemeriksaan internal, 21 Desember 2026

Dijalankan di database uji sementara yang dihapus setelah selesai.

**Pengujian otomatis.** Seluruh test: 168 lulus, 7 dilewati, 0 gagal. Test ini mencakup aturan master data, pembelajaran (termasuk penolakan tanggal masa depan), rapor (termasuk aturan 16 komponen, rata-rata kelas yang tidak dikirim ke wali, dan verifikasi QR), audit, hari libur (termasuk tanda "Berubah menurut SKB" dan pengingat dasbor yang ditolak untuk guru), rekap, kenaikan kelas, dan pendaftaran.

**Pemeriksaan di browser (Chrome) dengan data sintetis:**
- daftar santri menampilkan "NIS belum ada";
- QR rapor terbaca dan berisi alamat verifikasi yang benar;
- rapor tetap satu halaman A4;
- halaman verifikasi terbuka tanpa login di lebar 390 px dan 1366 px;
- kode lama berstatus "sudah diganti" setelah revisi disahkan;
- cetak massal memuat QR di setiap rapor.

Pemeriksaan otomatis tata letak dasbor dan login juga lulus.

**Pemeriksaan hari libur di browser (agent-browser) dengan data sintetis:** dasbor admin menampilkan pengingat "Daftar libur nasional SKB tahun 2028 belum tersedia" dan cuti bersama yang tidak ada di SKB. Tautan "Periksa di menu Semester" membuka menu Semester, dan hari libur itu bertanda "Berubah menurut SKB" dengan keterangan "16 Maret 2027 tidak ada di daftar SKB terbaru." Skrip regresi menu Semester juga memastikan tombol usulan bertuliskan "Daftar SKB 2028 belum tersedia" dan tidak aktif untuk semester tanpa daftar SKB, dan tetap muat di lebar 390 px. Pemeriksaan ini mencakup sebagian U16.

Ini adalah pemeriksaan internal pengembang, bukan pelaksanaan skenario oleh TPQ. Status di bawah tetap **Belum diuji**.

| ID | Status | Pelaksana dan tanggal | Bukti atau temuan / tindak lanjut |
|---|---|---|---|
| U01 | Belum diuji | — | — |
| U02 | Belum diuji | — | — |
| U03 | Belum diuji | — | — |
| U04 | Belum diuji | — | — |
| U05 | Belum diuji | — | — |
| U06 | Belum diuji | — | — |
| U07 | Belum diuji | — | — |
| U08 | Belum diuji | — | — |
| U09 | Belum diuji | — | — |
| U10 | Belum diuji | — | — |
| U11 | Belum diuji | — | — |
| U12 | Belum diuji | — | — |
| U13 | Belum diuji | — | — |
| U14 | Belum diuji | — | — |
| U15 | Belum diuji | — | — |
| U16 | Belum diuji | — | — |
| U17 | Belum diuji | — | — |
| U18 | Belum diuji | — | — |
| U19 | Belum diuji | — | — |
| U20 | Belum diuji | — | — |
| U21 | Belum diuji | — | — |
| U22 | Belum diuji | — | — |
| U23 | Belum diuji | — | — |
| U24 | Belum diuji | — | — |

**Keputusan TPQ:** belum diberikan. Catat keputusan, penanggung jawab, tanggal, masalah yang belum selesai, dan pengujian ulang sebelum menyatakan penerimaan.

**VPS dan backup.** Penerimaan alur di atas belum membuktikan kesiapan produksi. Deploy otomatis sudah membuat salinan database sebelum migrasi, tetapi backup terjadwal di lokasi terpisah belum ditetapkan. Setelah target dan lokasi backup ditetapkan, operator perlu menguji HTTPS, akses, backup, dan pemulihan terisolasi di lingkungan produksi sesuai [panduan operasional](PANDUAN-OPERASIONAL.md). Jadwal, retensi, penanggung jawab, dan target pemulihan masih harus ditetapkan.
