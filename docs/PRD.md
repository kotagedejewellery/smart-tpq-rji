# PRD — RJI Smart TPQ

Status: kebutuhan dan aturan yang telah diimplementasikan; penerimaan TPQ dan kesiapan produksi masih diperlukan • diperbarui 21 Desember 2026 (versi sebelumnya 1 Desember 2026)

## 1. Tujuan dan dasar

Membantu TPQ Riyadhul Jannah Indonesia:

- mencatat pembelajaran dan kehadiran santri per pertemuan;
- mencatat presensi guru;
- memantau perkembangan santri dan operasional harian;
- menyusun rapor semester yang dapat dicetak dan diverifikasi keasliannya.

Sistem dipakai bersama secara online oleh admin, guru, dan wali santri.

Dasar kebutuhan:

- dua gambar konsep monitoring dan rapor;
- `RJI_SMART_TPQ_DEMO_WEBSITE.html`;
- spreadsheet [presensi santri](https://docs.google.com/spreadsheets/d/1pZ03IPp9Ab__3y3254cnwcZSqE-8_kJGqu_TSnv6-bs/edit) dan [presensi guru](https://docs.google.com/spreadsheets/d/1HOsHqx5ovzJkDlTl83Su9YIo1b90PGtYeCQULOrOGaU/edit);
- contoh rapor kertas "Evaluasi Hasil Belajar", gambar jadwal KBM, dan catatan tulisan tangan rekap pekanan/bulanan dari pengguna;
- keputusan pengguna selama pengembangan (1–21 Desember 2026).

Angka, nama, dan nilai dalam contoh hanyalah ilustrasi, bukan data produksi. Keputusan yang masih menunggu TPQ dicatat di bagian 11.

## 2. Pengguna dan hasil yang diharapkan

- **Admin.** Mengelola akun, santri, pendaftaran, guru, kelas dan angkatan, semester, jadwal KBM, hari libur, dan data Mudir. Admin juga memantau seluruh kelas, mengesahkan atau mengembalikan rapor, dan membuat rekap TPQ.
- **Guru.** Mencatat pertemuan dan presensi dirinya pada hari itu, melihat perkembangan santri di kelas yang diajarnya, serta menyusun rapor kelas tersebut.
- **Wali santri.** Hanya membaca. Wali memantau pembelajaran harian, riwayat, jadwal, dan rapor yang disahkan untuk anak yang terhubung dengan akunnya.

**Mudir** adalah pimpinan TPQ. Mudir tidak memiliki akun. Namanya dicatat admin (menu Mudir) dan tampil di header, dasbor, serta dokumen cetak. **Wali kelas** adalah salah satu pengajar kelas yang ditetapkan admin; namanya tercetak di rapor.

Keberhasilan diukur setelah operasional, dari tiga hal:

- persentase pertemuan terjadwal yang terkirim;
- kelengkapan rapor yang siap disahkan;
- waktu yang dibutuhkan guru menyelesaikan input satu kelas.

Baseline, target, dan periode pengukuran perlu disetujui TPQ.

## 3. Lingkup yang telah diimplementasikan

1. **Akses.** Login email dan kata sandi; akses berdasarkan peran dan penugasan kelas; reset kata sandi lewat email untuk guru dan wali; reset oleh admin dengan kewajiban mengganti kata sandi.
2. **Master data.** Santri (biodata dan foto), pendaftaran santri baru, angkatan dan kelas, guru, semester, jadwal KBM, hari libur, dan Mudir. Riwayat penempatan kelas, status Lulus/Keluar, dan kenaikan kelas massal.
3. **Pembelajaran.** Input pertemuan per kelas berisi tanggal, nomor pertemuan, kehadiran, jilid, halaman, kelancaran, adab, dan catatan. Pertemuan disimpan sebagai draf lalu dikirim; koreksi wajib disertai alasan.
4. **Presensi guru.** Presensi per jam (H, Sesi 1–3, EV, TB, keterangan), jam amal, dan rekap bulanan.
5. **Pemantauan dan laporan:**
   - dasbor per peran ("Hari ini", pemantauan harian admin, tunggakan, santri perlu perhatian);
   - laporan kelas dan riwayat santri;
   - evaluasi tahunan;
   - Rekap TPQ pekanan/bulanan/semester.
6. **Rapor semester.** Format "Evaluasi Hasil Belajar"; alur ajukan → kembalikan/sahkan → revisi; cetak satuan dan massal; QR verifikasi keaslian.
7. **Ekspor dan audit.** Ekspor PDF/cetak, CSV, dan Excel sesuai hak akses; Riwayat Audit perubahan penting. Impor data awal melalui pratinjau.

Belum termasuk: notifikasi otomatis (WhatsApp/email selain reset kata sandi), aplikasi mobile native, pembayaran/SPP, pendaftaran publik oleh orang tua, dan integrasi eksternal.

## 4. Kebutuhan fungsional dan kriteria penerimaan

### F1 — Master dan akses

**Identitas santri dan NIS**
- Jika NIS belum ada, sistem membuat ID sementara internal. Pengguna tidak pernah melihat kode tersebut: layar dan cetakan menulis "NIS belum ada".
- Admin dapat mengganti ID sementara dengan NIS resmi yang unik. NIS ganda ditolak.
- Riwayat yang sudah tersimpan mempertahankan identitas saat pencatatan.

**Data santri dan status**
- Admin membuat dan memperbarui santri, biodata, foto, dan penempatan kelas.
- Penonaktifan tidak menghapus riwayat.
- Santri yang berhenti diberi alasan **Lulus** atau **Keluar** beserta tanggalnya (tidak boleh di masa depan). Status ini mengakhiri penempatan kelas pada tanggal tersebut.
- Santri tanpa riwayat apa pun boleh dihapus. Santri yang sudah memiliki riwayat hanya dapat dinonaktifkan.

**Pendaftaran santri baru (admin)**
- Hanya admin yang mencatat pendaftar; tidak ada formulir publik.
- Status pendaftar: baru → diterima / ditolak (wajib alasan) / dibatalkan. Pendaftar yang sudah diputuskan tetap tersimpan sebagai riwayat.
- "Terima" dijalankan dalam satu langkah: membuat santri, penempatan kelas, dan biodata. Admin dapat sekaligus membuat akun wali baru (kata sandi sementara yang wajib diganti) atau menautkan akun wali yang sudah ada.
- Sistem memberi peringatan bila ada santri dengan nama (dan tanggal lahir) yang sama, atau bila email wali sudah dipakai akun wali lain.

**Angkatan dan kelas**
- Kelas dikelompokkan per angkatan dan memiliki jilid serta wali kelas.
- Pindah kelas hanya dilakukan admin. Pindah lintas angkatan diizinkan dengan peringatan, dan alasannya tersimpan di audit.
- Tidak ada fitur usulan pindah kelas oleh guru (keputusan 17 Desember 2026). Guru menyampaikan usulan langsung kepada admin; admin memindahkan santri dan mencatat pengusul serta alasannya.

**Kenaikan kelas**
- Kenaikan dilakukan admin dalam satu wizard di menu Kelas. Admin memilih semester tujuan dan tanggal berlaku, lalu menetapkan untuk setiap santri: Naik (ke kelas tujuan), Tetap, Lulus, atau Keluar.
- Semua perubahan disimpan sekaligus atau tidak sama sekali, dan tercatat di audit.
- Lulus/Keluar diberi tanggal sehari sebelum tanggal berlaku, sehingga ditolak bila tanggal itu masih di masa depan.
- Bila semester berikutnya belum dibuat, layar mengarahkan admin ke menu Semester.

**Akun dan peran**
- Admin mengelola akun wali di Akun dan Akses, dan akun guru serta kelas yang diajarnya di menu Guru.
- Guru hanya melihat dan mengubah data kelas yang diajarnya. Wali hanya membaca data anak yang terhubung.
- Verifikasi identitas dan hubungan wali sebelum penautan tetap menjadi prosedur TPQ.

**Kata sandi**
- Panjang minimal 8 karakter untuk semua peran.
- Guru dan wali dapat mengatur ulang lewat email bila layanan email dikonfigurasi.
- Admin dipulihkan melalui server.
- Setelah admin mereset kata sandi seseorang, pengguna itu wajib menggantinya saat masuk.

**Pembatasan akses dan impor**
- Akses tanpa izin ditolak di server, termasuk akses langsung ke URL, ekspor, dan berkas.
- Impor awal melalui pratinjau dan validasi (NIS duplikat, kelas, status) dan tidak menimpa data diam-diam.

### F2 — Pertemuan dan pembelajaran

**Membuat pertemuan**
- Guru memilih kelas, tanggal, dan nomor pertemuan, lalu mengisi seluruh santri yang terdaftar pada tanggal tersebut.
- Satu pertemuan unik per kelas + tanggal + nomor.
- Tanggal pertemuan tidak boleh melewati hari ini (zona waktu WIB).
- Pertemuan pada hari libur tetap boleh dicatat (kelas pengganti), tetapi tidak diwajibkan.

**Isian per santri**
- Kehadiran: Hadir, Izin, Sakit, Alpa.
- Untuk Hadir, empat isian wajib sebelum dikirim: jilid, halaman positif, kelancaran (Lancar/Belum lancar), dan adab (Baik/Tidak baik).
- Untuk Izin, Sakit, dan Alpa, kelancaran dan adab tidak dinilai.
- Catatan opsional.
- Adab wajib hanya untuk pertemuan baru. Riwayat impor dan pertemuan yang terkirim sebelum fitur adab tetap sah tanpa adab.

**Draf, pengiriman, dan koreksi**
- Draf dapat disimpan walau belum lengkap. Pengiriman memvalidasi semua baris, dan data tidak hilang bila validasi gagal.
- Admin dan guru kelas terkait dapat mengoreksi pertemuan terkirim dengan alasan minimal 3 karakter. Koreksi tercatat di audit beserta rincian sebelum dan sesudahnya.
- Draf dapat dihapus oleh pembuatnya atau admin. Pertemuan terkirim tidak dapat dihapus.

**Aturan umum**
- Pertemuan yang belum dicatat tidak otomatis menjadi Alpa.
- Penempatan historis tetap berlaku walau santri kemudian pindah kelas.

### F3 — Laporan, dasbor, dan rekap

**Definisi perhitungan.** Hanya pertemuan terkirim yang dihitung; draf tidak.

| Ukuran | Rumus |
|---|---|
| Kehadiran | Hadir ÷ (Hadir + Izin + Sakit + Alpa) × 100% |
| Kelancaran | Lancar ÷ catatan Hadir yang dinilai kelancarannya × 100% |
| Adab baik | Baik ÷ catatan Hadir yang dinilai adabnya × 100% |

Jika penyebut nol, tampilkan "—", bukan 0%.

**Hari terjadwal** adalah hari kelas tersebut ada di Jadwal KBM semester berjalan dan bukan hari libur.

**Tunggakan** adalah hari terjadwal sebelum tanggal yang dipilih yang belum memiliki pertemuan terkirim.

**Dasbor per peran**
- **Guru:** "Hari ini" berisi jadwal kelas yang diajar, status pencatatan, seragam, dan label hari libur. Ada juga ringkasan bulanan dan 3 santri teratas serta terbawah per kelas, dari gabungan kehadiran, kelancaran, dan adab bulan berjalan. Santri baru diperingkat setelah minimal 4 pertemuan.
- **Admin:** pemantauan harian dengan pilihan tanggal, berisi:
  - kelas terkirim/draf/belum;
  - kehadiran santri;
  - presensi guru terjadwal;
  - rapor menunggu pengesahan;
  - santri alpa hari itu dan alpa 3 pertemuan berturut-turut;
  - tunggakan pembelajaran semester ini, dikelompokkan per kelas (jumlah hari, rentang tanggal, draf, pengajar);
  - pengingat hari libur: tahun semester mendatang yang belum tercakup daftar SKB, dan hari libur tersimpan yang berubah menurut SKB terbaru.
- **Wali:** kartu harian per anak (kehadiran, capaian, kelancaran, adab, catatan, pengajar) dengan pilihan tanggal, ditambah riwayat dan jadwal.

**Laporan kelas dan riwayat santri**
- Laporan kelas harian/pekanan (Senin–Minggu)/bulanan/tahunan.
- Riwayat santri dengan ringkasan bulanan dan grafik.
- Ekspor CSV/Excel dan cetak/PDF.

**Rekap TPQ (admin).** Pekanan, bulanan, atau semester, per kelas dan seluruh TPQ, berisi:
- jumlah santri;
- pertemuan terkirim dibanding terjadwal;
- tunggakan;
- kehadiran, ketidakhadiran, kelancaran, dan adab baik dalam persen;
- presensi guru;
- hari libur;
- santri perlu perhatian, yaitu kehadiran < 70% atau Alpa ≥ 3 dalam rentang;
- untuk semester: rekap rapor per kelas.

Rekap dapat dicetak/PDF dan diekspor ke Excel.

### F4 — Rapor

**Komponen rapor baru (16, format "Evaluasi Hasil Belajar")**

| Kelompok | Komponen |
|---|---|
| I. Materi Pokok (Tilawati) | Kelancaran, Fashohah, Tajwid, Suara dan lagu Rost |
| II. Materi Penunjang | Aqidah Islamiyah, Persholatan, Sirah Nabawiyah, Hafalan doa harian, Ayat pilihan, Menulis huruf Al-Qur'an, Hafalan surat pendek (dengan capaian hafalan) |
| III. Akhlaq santri | Kebersihan dan kerapian, Kedisiplinan, Akhlaq kepada ustadz/ah, Akhlaq kepada teman, Akhlaq ketika belajar |

**Aturan pengisian dan nilai**
- Nilai 0–100.
- Materi Pokok dan Akhlaq wajib diisi; Materi Penunjang boleh dikosongkan dan ditampilkan "-".
- Total dan rata-rata dihitung hanya dari nilai Materi Pokok dan Materi Penunjang yang terisi. Rata-rata dibulatkan satu desimal sebelum predikat ditentukan.
- Akhlaq dinilai terpisah dan tidak masuk rata-rata. Sebagai acuan, guru melihat rekap adab harian semester tersebut.
- Predikat: A ≥ 86, B ≥ 71, C ≥ 60, D < 60. Predikat per komponen memakai batas yang sama.
- Rapor yang dibuat sebelum format ini tetap memakai aturan lamanya: 17 komponen termasuk "Angka", semuanya wajib dan dirata-rata. Rapor lama tidak dihitung ulang.

**Kehadiran di rapor**
- Bersumber dari pertemuan terkirim dalam periode rapor, menggabungkan seluruh kelas santri bila ia pindah kelas.
- Dicetak sebagai jumlah hari: Sakit, Izin, dan Alpa.

**Alur pengesahan**
- Guru menyusun dan mengajukan rapor; admin mengesahkan atau mengembalikannya dengan alasan.
- Wali hanya melihat rapor yang sudah disahkan.
- Pada saat pengesahan, rapor menyimpan secara permanen: nilai, kehadiran, identitas, nama Mudir yang menjabat, dan nama wali kelas.
- Koreksi setelah pengesahan dilakukan dengan revisi, yang menjadi versi baru. Revisi memakai NIS resmi terkini bila sudah tersedia.

**Isi rapor cetak (A4, satu halaman)**
- Identitas, kelima bagian di atas, total/rata-rata/predikat, kehadiran, dan nasihat.
- Kolom **Rata-rata kelas** per komponen hanya ditampilkan kepada admin dan guru. Wali tidak menerimanya, agar nilai anak lain tidak dapat ditebak di kelas kecil.
- Tempat (diatur admin di menu Mudir) dan tanggal pengesahan.
- Tiga kolom tanda tangan: **Mudir**, **Wali kelas**, dan **Orang tua/wali**.
- Keterangan "Disahkan dalam sistem oleh … · versi n" dan **kode QR verifikasi**.

**Pengesahan dokumen (keputusan 21 Desember 2026)**
- Rapor ditandatangani basah dan distempel oleh pihak TPQ.
- Keasliannya dibuktikan dengan kode QR yang mengarah ke halaman publik `/verifikasi/<kode>`. Halaman ini dapat dibuka tanpa login dan menampilkan:
  - nama santri, NIS, kelas, semester;
  - rata-rata dan predikat;
  - pengesah dan tanggal pengesahan;
  - Mudir dan versi rapor;
  - status "berlaku" atau "sudah diganti versi n".
- Halaman verifikasi tidak menampilkan nilai per materi maupun nasihat, serta tidak diindeks mesin pencari.
- Kode verifikasi acak dan unik per rapor.
- Dokumen cetak lain (laporan kelas, rekap, jadwal, daftar kelas) memuat blok "Mengetahui, Mudir …" untuk ditandatangani basah.

**Pengisian dan pencetakan per kelas**
- Admin/guru dapat mengisi nilai per kelas dalam satu tabel (25 santri per halaman). Pengajuan dan pengesahan tetap per santri.
- Rekap kelas menghitung versi terbaru tiap santri. Distribusi A/B/C/D hanya menghitung versi terbaru yang disahkan.
- Cetak rapor massal per kelas dan semester mencetak versi disahkan terakhir tiap santri, satu halaman per santri dan urut nama. Santri tanpa rapor disahkan hanya didaftar di layar. Dapat dipakai admin atau guru kelas; wali tidak.
- Rapor hanya dapat dibuat untuk santri yang masih terdaftar di kelas tersebut pada hari terakhir semester.

### F5 — Ekspor, pemulihan, dan audit

- Ekspor laporan PDF/cetak, CSV, dan Excel mengikuti filter dan hak akses, dengan periode dan cakupan yang jelas. Angka harus sesuai dengan layar.
- Riwayat Audit (admin) mencatat aktor, waktu, dan perubahan pada:
  - akun, peran, dan penugasan;
  - santri: ditambahkan, diimpor, diubah, dipindahkan, dihapus, serta biodata dan foto;
  - pendaftaran;
  - kelas dan angkatan;
  - semester dan hari libur;
  - jadwal KBM;
  - Mudir dan tempat penandatanganan;
  - pertemuan (draf, kirim, koreksi beserta alasan);
  - presensi guru dan jam amal;
  - rapor.

  Kata sandi tidak pernah dicatat.
- Deploy membuat salinan database sebelum menerapkan migrasi baru yang aman. Migrasi berisiko tidak dijalankan otomatis.
- Masih diperlukan: backup terenkripsi terjadwal di lokasi terpisah dari server, pemantauan hasilnya, dan uji pemulihan berkala. Target kehilangan data, waktu pemulihan, dan retensi menunggu keputusan operasional.

### F6 — Jadwal, hari libur, presensi guru, dan Mudir

**Semester dan Jadwal KBM**
- Admin membuat semester (tahun ajaran, Ganjil/Genap).
- Setiap semester memiliki Jadwal KBM sendiri:
  - slot per hari untuk kelas atau kegiatan bersama;
  - jam, sesi 1–3, tempat, dan pengajar;
  - seragam per hari.
- Pengajar harus guru aktif yang mengajar kelas itu.
- Bentrok kelas ditolak. Guru yang terjadwal ganda disimpan dengan peringatan untuk admin.
- Jadwal dapat disalin dari semester lain ke semester yang masih kosong. Semester yang telah berakhir menjadi arsip yang hanya dapat dibaca.
- Guru melihat seluruh jadwal dengan penanda "Jadwal saya". Wali hanya melihat jadwal kelas anaknya.

**Hari libur**
- Admin mengelola libur nasional dan cuti bersama (usulan dari SKB yang dibundel aplikasi, ditinjau admin) serta libur TPQ, sebagai rentang tanggal untuk seluruh TPQ.
- Hari libur tidak dihitung sebagai hari terjadwal, tunggakan, maupun pembagi persentase presensi guru.
- Daftar usulan SKB perlu ditambah setiap tahun setelah SKB baru terbit. Saat ini tersedia untuk 2026–2027. Sistem tidak mengambil data libur dari layanan luar.
- Bila daftar SKB direvisi, hari libur nasional/cuti bersama tersimpan yang tidak lagi cocok diberi tanda "Berubah menurut SKB" beserta keterangannya. Sistem tidak mengubah data tersimpan; admin memutuskan untuk mengubah tanggal, menghapus, atau menjadikannya libur TPQ.
- Hari libur tersimpan yang tanggalnya tidak ada di daftar SKB terbaru, atau tercatat dengan jenis lain, ditandai dengan keterangan tanggalnya. Libur TPQ dan tahun di luar daftar tidak ditandai.
- Dasbor admin menampilkan pengingat bila semester yang belum selesai mencakup tahun tanpa daftar SKB. Guru menerima 403 untuk data pengingat ini.
- Pada semester yang mencakup tahun tanpa daftar SKB dan tidak punya usulan lagi, tombol usulan menyebut "Daftar SKB … belum tersedia", bukan menyatakan libur nasional sudah diisi.

**Presensi guru**
- Isian: H (hadir), Sesi 1–3, EV (evaluasi), TB (tahsin), dan keterangan.
- Guru hanya mengisi presensinya sendiri untuk hari ini. Tanggal lain dikoreksi admin dan tercatat di audit.
- Jam per hari = jumlah centang Sesi 1–3, EV, dan TB; H tidak dihitung sebagai jam.
- Persentase kehadiran = hari dengan H ÷ hari mengajar terjadwal guru tersebut dalam bulan itu, tidak termasuk hari libur.
- Jam amal adalah jadwal datang/pulang tetap per hari yang ditetapkan admin, disimpan terpisah dari jam aktual.
- Rekap bulanan per guru dan seluruh guru dapat dicetak dan diekspor ke Excel.

**Mudir**
- Admin mencatat masa jabatan Mudir (nama, gelar, nomor HP opsional, tanggal mulai). Masa jabatan baru menutup masa sebelumnya; riwayat tersimpan.
- Nama Mudir tampil untuk semua peran. Nomor HP hanya untuk admin.
- Tempat penandatanganan dokumen diatur admin (default Yogyakarta).

## 5. Alur utama

1. Admin menyiapkan semester, jadwal KBM, hari libur, kelas, guru, dan Mudir. Admin mencatat pendaftar lalu menerimanya menjadi santri, dan menautkan wali.
2. Setiap hari guru mengisi presensi dirinya dan mencatat pertemuan: simpan draf, periksa, lalu kirim.
3. Admin memantau dasbor harian dan tunggakan. Guru dan wali melihat data sesuai cakupan. Admin membuat Rekap TPQ pekanan/bulanan.
4. Di akhir semester, guru menyusun dan mengajukan rapor. Admin mengesahkan atau mengembalikannya, lalu mencetak rapor massal untuk ditandatangani basah. Wali dapat memeriksa keasliannya lewat QR.
5. Pada pergantian semester, admin menjalankan kenaikan kelas.

## 6. Data dan integritas

**Entitas:**
- pengguna, peran, penugasan;
- santri, biodata, wali, pendaftaran;
- angkatan, kelas, penempatan menurut tanggal;
- semester, jadwal, hari libur;
- pertemuan dan catatan per santri;
- presensi guru dan jam amal;
- rapor dengan komponen, status, versi, dan kode verifikasi;
- Mudir;
- audit.

**Aturan integritas:**
- Penyimpanan yang saling terkait memakai transaksi.
- Validasi unik dan referensial.
- Kunci versi mencegah perubahan saling menimpa.
- Migrasi hanya maju dan tidak menghapus data.
- Hubungan wali–santri mendukung lebih dari satu anak.

**Data pribadi.** Data santri adalah data pribadi anak.
- Kumpulkan hanya data yang diperlukan, batasi akses, enkripsi transport, dan lindungi backup.
- Halaman verifikasi publik hanya menampilkan ringkasan pengesahan.
- Bersama TPQ, tetapkan penanggung jawab, dasar pemrosesan, retensi, dan prosedur hak subjek data. Evaluasi kewajiban hukum bersama pihak berwenang sebelum peluncuran.

## 7. Kebutuhan nonfungsional

- Antarmuka Bahasa Indonesia, responsif untuk ponsel dan desktop, dapat dipakai dengan keyboard, dengan label formulir dan kontras yang memadai.
- Keamanan:
  - HTTPS;
  - kata sandi di-hash oleh pustaka autentikasi;
  - sesi aman;
  - pembatasan percobaan masuk;
  - perlindungan CSRF;
  - otorisasi server di setiap operasi.
- Kesalahan penyimpanan ditampilkan tanpa memberi kesan berhasil. Tidak ada reset database pada deploy atau startup.
- Target performa dan ketersediaan ditetapkan setelah jumlah pengguna, jaringan, dan hosting diketahui. Uji input kelas dan ekspor dengan data representatif sebelum produksi.
- Cetak, PDF, teks Arab, dan pemindaian QR diverifikasi pada perangkat dan printer yang dipakai TPQ.

## 8. Tahapan

- **Selesai dibangun:** fitur di bagian 3–4. Rinciannya ada di [status implementasi](STATUS-IMPLEMENTASI.md); catatan: dokumen itu bertanggal 1 Desember dan belum diperbarui.
- **Berikutnya:** uji penerimaan bersama admin, guru, dan wali ([UJI-PENERIMAAN](UJI-PENERIMAAN.md)); penetapan backup produksi; keputusan bagian 11.
- **Setelahnya:** fitur tambahan berdasarkan evaluasi penggunaan.

## 9. Kriteria siap digunakan

Uji penerimaan dengan data representatif dan pengguna setiap peran harus mencakup:
- penolakan akses lintas kelas;
- input dan koreksi pertemuan;
- laporan kosong dan perhitungan batas;
- rapor beserta pembulatan, pengesahan, dan verifikasi QR;
- hasil PDF/Excel;
- impor tanpa duplikasi;
- jadwal dan hari libur;
- kenaikan kelas dan pendaftaran;
- pemulihan backup.

TPQ menyetujui hasil uji dan aturan yang masih terbuka sebelum data riil dan rapor resmi diproses.

## 10. Risiko dan dependensi

- Kualitas data awal dan pemetaan kelas belum terverifikasi.
- Perubahan kelas, koreksi setelah pengesahan, dan pertemuan yang tidak tercatat dapat memengaruhi laporan.
- Jadwal KBM yang tidak lengkap membuat tunggakan dan persentase presensi guru tidak akurat.
- Daftar libur nasional perlu diperbarui setiap tahun. Dasbor admin mengingatkan bila belum, tetapi pembaruannya tetap memerlukan pengelola sistem dan deploy ulang.
- Alamat QR mengikuti domain produksi (`ORIGIN`). Bila domain berganti, QR pada rapor yang sudah tercetak tidak lagi mengarah ke alamat yang benar.
- Email reset kata sandi bergantung pada layanan email yang dikonfigurasi.
- Jaringan, hosting, penanggung jawab sistem, kapasitas dukungan, dan prosedur backup perlu ditetapkan.

## 11. Keputusan

### Sudah diputuskan pengguna

| Tanggal | Keputusan |
|---|---|
| 15 Des 2026 | Panjang kata sandi minimal 8 untuk semua peran. Reset lewat email hanya untuk guru dan wali. |
| 17 Des 2026 | Pindah kelas hanya oleh admin, tanpa fitur usulan guru. Status Lulus/Keluar. Jadwal KBM per semester. Mudir tanpa akun. Tempat tanda tangan dapat diubah admin. Adab wajib untuk Hadir. |
| 18 Des 2026 | Format rapor "Evaluasi Hasil Belajar" (rata-rata dari Pokok + Penunjang; Akhlaq terpisah; "Angka" dihapus untuk rapor baru). Wali kelas dipilih admin. Rumus presensi guru dan jam amal. Peringkat santri di dasbor guru. |
| 21 Des 2026 | Hari libur nasional/cuti bersama/TPQ. Rekap TPQ dengan ambang perhatian kehadiran < 70% atau Alpa ≥ 3. Kenaikan kelas massal. Pendaftaran hanya oleh admin. Cetak rapor massal. Pengesahan rapor dengan tanda tangan basah + QR verifikasi. Istilah rapor "Mudir" dan "Alpa". Rata-rata kelas tidak ditampilkan kepada wali. Libur nasional dari daftar resmi SKB di aplikasi plus deteksi perubahan, tanpa API eksternal. |

### Masih perlu dikonfirmasi TPQ

1. Mekanisme verifikasi identitas dan hubungan wali–santri sebelum admin menautkan akun.
2. Penerimaan resmi atas aturan komponen, pembulatan, predikat, dan kelengkapan rapor sebelum rapor dipakai secara resmi.
3. Penerimaan definisi kehadiran, kelancaran, dan adab baik, serta apakah ambang 70% juga menjadi target resmi selain penanda "perlu perhatian".
4. Status hukum dan bentuk stempel pada rapor; penanggung jawab penandatanganan.
5. Informasi pribadi yang boleh tampil di dokumen dan halaman verifikasi, sumber impor, dan persetujuan penggunaan datanya.
6. Hosting, anggaran, kemampuan tim, jumlah pengguna bersamaan, koneksi, retensi, jadwal dan lokasi backup, serta target pemulihan.
7. Penerimaan resmi arti H/EV/TB dan perlakuan centang yang belum diisi; validasi pemetaan dan kelengkapan data impor sebelum penggunaan nyata.
8. Apakah santri yang keluar di tengah semester perlu tetap dapat dibuatkan rapor.
