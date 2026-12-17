# PRD — RJI Smart TPQ

Status: kebutuhan dan aturan awal yang diimplementasikan; penerimaan TPQ dan kesiapan produksi masih diperlukan • 1 Desember 2026

## 1. Tujuan dan dasar

Membantu TPQ Riyadhul Jannah Indonesia mencatat pembelajaran dan kehadiran santri per pertemuan, memantau perkembangannya, serta menyusun rapor semester yang dapat diverifikasi dan dicetak. Sistem ditujukan untuk penggunaan bersama secara online; contoh HTML saat ini adalah prototype lokal berbasis penyimpanan perangkat, bukan sistem multi-pengguna.

Dasar: dua gambar konsep monitoring dan rapor, `RJI_SMART_TPQ_DEMO_WEBSITE.html`, serta [presensi santri](https://docs.google.com/spreadsheets/d/1pZ03IPp9Ab__3y3254cnwcZSqE-8_kJGqu_TSnv6-bs/edit) dan [presensi guru](https://docs.google.com/spreadsheets/d/1HOsHqx5ovzJkDlTl83Su9YIo1b90PGtYeCQULOrOGaU/edit) yang diberikan. Angka, nama, jadwal, nilai, dan tampilan dalam contoh adalah ilustrasi, bukan data produksi atau kebijakan yang telah disahkan. Rancangan di bawah adalah usulan; keputusan yang belum dikonfirmasi dicatat di bagian 11.

## 2. Pengguna dan hasil yang diharapkan

- **Admin:** mengelola pengguna, santri, guru, kelas, tahun ajaran dan penugasan; memverifikasi data awal.
- **Guru/wali kelas:** mencatat pertemuan kelas yang menjadi tanggung jawabnya, melihat perkembangan dan menyusun rapor.
- **Wali santri:** masuk sejak versi awal untuk memantau perkembangan anak yang terhubung dengan akunnya; akses hanya-baca.

Direktur muncul dalam contoh, tetapi belum ditetapkan sebagai peran akun tersendiri. Dalam aturan awal, admin memantau seluruh kelas dan mengesahkan atau mengembalikan rapor.

Keberhasilan awal diukur setelah operasional: persentase pertemuan yang tercatat, kelengkapan rapor yang siap disahkan, dan waktu yang dibutuhkan guru menyelesaikan input satu kelas. Baseline, target, dan periode pengukuran perlu disetujui TPQ; tidak memakai angka contoh sebagai target resmi.

## 3. Lingkup versi awal yang diusulkan

1. Autentikasi email dan kata sandi serta akses berbasis peran dan penugasan kelas.
2. Master santri, guru, kelas, tahun ajaran, periode, dan riwayat penempatan kelas. NIS unik; santri nonaktif tetap memiliki riwayat.
3. Input pertemuan per kelas: tanggal, nomor pertemuan, guru, kehadiran, jilid, halaman, kelancaran dan catatan; simpan draft dan kirim.
4. Dashboard monitoring; laporan harian, pekanan dan bulanan per kelas dan per santri; riwayat perkembangan; evaluasi tahunan berdasarkan tahun yang dipilih.
5. Akses monitoring hanya-baca bagi wali santri untuk anak yang terhubung.
6. Rapor semester: input nilai, capaian hafalan dan nasihat; rekap kehadiran; alur verifikasi/pengesahan; arsip dan cetak/simpan PDF.
7. Ekspor laporan ke format yang disepakati; gambar meminta PDF dan Excel. Ekspor harus mengikuti hak akses.
8. Audit perubahan penting dan backup yang dapat dipulihkan; impor data awal melalui proses terverifikasi.

Notifikasi otomatis, aplikasi mobile native, pembayaran dan integrasi eksternal belum termasuk versi awal. Penjadwalan tiga pertemuan per minggu pada gambar merupakan contoh, bukan aturan tetap.

## 4. Kebutuhan fungsional dan kriteria penerimaan

### F1 — Master dan akses

- Jika NIS belum terverifikasi, sistem membuat ID sementara yang ditandai jelas; admin dapat menggantinya dengan NIS resmi yang unik. Riwayat yang sudah disimpan mempertahankan identitas saat pencatatan. Kolom NIS boleh kosong pada impor CSV dan pengulangan nama serta kelas tanpa NIS diperiksa sebelum penyimpanan.

- Admin dapat membuat dan memperbarui santri dengan NIS unik, identitas yang diperlukan, status verifikasi/aktif/nonaktif dan penempatan kelas berdasarkan periode. Penonaktifan tidak menghapus riwayat.
- Admin mengelola akun, peran dan penugasan guru ke kelas. Guru sebagai wali kelas hanya melihat dan mengubah data kelas yang ditugaskan. Wali santri hanya melihat data monitoring anak yang terhubung ke akunnya dan tidak dapat mengubah data. Verifikasi identitas dan hubungan wali sebelum penautan tetap menjadi prosedur TPQ.
- Pindah kelas hanya dilakukan admin, termasuk perpindahan lintas angkatan dengan peringatan. Tidak ada fitur usulan pindah kelas oleh guru (keputusan 17 Desember 2026): guru menyampaikan usulan langsung kepada admin, lalu admin memindahkan santri dan mencatat pengusul serta alasannya pada kolom alasan yang tersimpan di audit. Fitur usulan, atau penanda ringan "perlu dievaluasi", baru dipertimbangkan kembali jika usulan sering terlupa, admin jarang berada di TPQ, atau perpindahan dikumpulkan per evaluasi.
- Akses tanpa izin ditolak pada server, termasuk akses langsung ke URL, ekspor dan berkas; penolakan tidak menampilkan data santri lain.
- Impor awal melalui pratinjau dan validasi NIS duplikat, kelas dan status; tidak menimpa data diam-diam. Prototype menyatakan kelas dan status sumber perlu diverifikasi. Jangan menyalin data contoh sebagai data produksi tanpa persetujuan dan verifikasi.

### F2 — Pertemuan dan pembelajaran

- Guru memilih kelas, tanggal dan nomor pertemuan lalu mengisi seluruh santri yang relevan. Sistem mencegah duplikasi identitas pertemuan sesuai aturan yang disetujui; usulan awal adalah kelas + tanggal + nomor.
- Kehadiran: Hadir, Izin, Sakit, Alpa. Untuk Hadir, jilid, halaman positif dan status Lancar/Belum Lancar wajib diisi sebelum dikirim; untuk selain Hadir kelancaran tidak dihitung. Catatan opsional.
- Draft dapat disimpan dengan data belum lengkap; pengiriman memvalidasi semua baris dan menunjukkan kesalahan. Data yang sudah tersimpan tidak hilang saat validasi gagal. Admin dan guru kelas terkait dapat mengoreksi pertemuan terkirim dengan alasan dan audit. Riwayat impor presensi dapat memiliki capaian yang kosong.
- Pertemuan yang belum dicatat tidak otomatis menjadi Alpa. Daftar santri dan penempatan historis harus tetap mencerminkan kondisi pertemuan meskipun santri pindah kelas kemudian.

### Presensi pada spreadsheet sumber

- Spreadsheet santri: tab `Angk. 1` baris 6–11 mencatat A = Alpa, I = Izin, S = Sakit. Rumus COUNTIF menghitung tanda titik (`.`) sebagai hadir; sel kosong tidak dihitung sebagai hadir. Jadwal dan jumlah kolom berbeda antar kelompok. Saat impor, tampilkan pratinjau dan verifikasi pemetaan titik, sel kosong dan tanggal.
- Spreadsheet guru: `NOV.26` baris 7–12 memuat H, sesi 1–3, EV, TB dan keterangan dengan kotak centang. `JAM AMAL` memuat jadwal mingguan; pengguna menetapkan jam tersebut sebagai jadwal, sehingga disimpan terpisah dari jam aktual. Arti H, EV dan TB serta perlakuan centang belum diisi untuk penilaian resmi masih perlu dikonfirmasi.
- Area yang diperiksa belum menunjukkan bobot, predikat atau persetujuan rapor. Nama dan data presensi individu tidak disalin ke PRD.

### F3 — Laporan dan dashboard

- Filter periode dan kelas; tampilkan jumlah pertemuan tercatat, Hadir/Izin/Sakit/Alpa, kelancaran, kehadiran, dan capaian terakhir. Laporan per santri menampilkan riwayat dan rapor; evaluasi tahunan menyajikan ringkasan bulanan.
- Definisi awal yang diterapkan: kehadiran = jumlah Hadir ÷ jumlah catatan Hadir, Izin, Sakit dan Alpa × 100%; kelancaran = jumlah Lancar ÷ jumlah catatan Hadir yang memiliki penilaian Lancar atau Belum lancar × 100%. Data draft tidak masuk laporan. Jika penyebut nol, tampilkan “—”, bukan 0%; jelaskan jumlah dan cakupan data pada laporan. Definisi ini masih memerlukan penerimaan TPQ sebagai aturan operasional.
- Dashboard hanya menghitung data sesuai periode dan cakupan yang dinyatakan. Dapat ditelusuri dari total ke catatan sumber; angka grafik tidak boleh menutupi data kosong atau belum dilaporkan.
- Grafik dashboard mengelompokkan tanggal bulan terpilih dalam rentang 1–7, 8–14, dan seterusnya; rentang tanpa penyebut menampilkan tanda kosong. Riwayat santri tahunan menampilkan grafik berdasarkan ringkasan bulanan yang sama dengan tabel.

### F4 — Rapor

- Guru memilih santri dan periode, mengisi nilai 0–100, capaian hafalan, jilid opsional dan nasihat. Aturan awal yang disetujui mencakup 4 materi pokok, 8 materi penunjang dan 5 akhlak: 17 komponen wajib dengan bobot sama.
- Nilai akhir adalah rata-rata seluruh komponen, dibulatkan satu desimal sebelum penentuan predikat: A ≥86, B ≥71, C ≥60, D <60. Aturan ini disetujui sebagai aturan awal, bukan bukti pengesahan kebijakan resmi TPQ.
- Cetak rapor menampilkan usulan predikat per komponen menggunakan batas yang sama setelah pembulatan satu desimal; penerapan predikat per komponen masih memerlukan penerimaan TPQ.
- Kehadiran bersumber dari pertemuan terkirim dalam periode rapor dan menggabungkan seluruh kelas santri saat pindah kelas. Kehadiran ditampilkan terpisah dari nilai.
- Guru mengajukan rapor; admin mengesahkan atau mengembalikannya. Wali melihat rapor yang disahkan. Koreksi setelah pengesahan membuat versi baru; snapshot yang telah disahkan mempertahankan isi, periode dan identitas historis. Revisi baru menggunakan NIS resmi terkini jika sudah tersedia; jika belum, identitas pada rapor sebelumnya dipertahankan.
- Rapor yang berhak dicetak memuat identitas, periode, kelas, nilai, rata-rata/predikat, kehadiran, capaian, nasihat dan informasi pengesahan. Pratinjau cetak dan PDF harus terbaca termasuk teks Arab; bentuk tanda tangan/stempel dan status legalnya harus disepakati.

- Admin/guru dapat memilih kelas dan semester untuk input nilai per santri dalam tabel 17 komponen, 25 santri per halaman. Pengajuan dan pengesahan tetap melalui editor rapor individual.
- Rekap kelas menghitung versi terbaru setiap santri; distribusi A/B/C/D hanya menghitung versi terbaru yang berstatus disahkan. Revisi draf tercatat sebagai draf dan tidak masuk distribusi tersebut.
- Grafik perkembangan menggunakan versi terakhir yang sudah disahkan per semester; draf revisi tidak menghilangkan nilai historis yang sudah disahkan.
- Format cetak A4 memakai logo yayasan yang tersedia, dua kolom nilai, hafalan/nasihat yang dapat berlanjut halaman, serta nama/tanggal pengesah sistem. Tidak menambahkan direktur, kota, tanda tangan, atau stempel contoh.

### F5 — Ekspor, pemulihan dan audit

- Ekspor laporan PDF dan Excel sesuai filter dan izin, dengan nama periode dan cakupan yang jelas; uji kesesuaian angka terhadap layar.
- Backup terenkripsi dan terjadwal, disimpan terpisah dari server utama, dengan pemantauan hasil dan uji pemulihan berkala. Target kehilangan data dan waktu pemulihan menunggu keputusan operasional.
- Catat aktor, waktu dan perubahan pada nilai, kehadiran, peran dan status rapor tanpa mencatat kata sandi. Akses log dibatasi. Retensi, prosedur koreksi/penghapusan dan penanganan insiden perlu disahkan.

## 5. Alur utama

1. Admin memverifikasi data, membuat periode dan menugaskan guru ke kelas.
2. Guru mengisi pertemuan, menyimpan draft, memeriksa, lalu mengirim.
3. Admin, guru, dan wali santri melihat laporan sesuai cakupan akses. Sistem menghitung hanya data yang memenuhi aturan laporan.
4. Pada akhir periode, guru menyiapkan dan mengajukan rapor; admin mengesahkan atau mengembalikannya sesuai aturan awal.
5. Pengguna berwenang mencetak atau mengekspor rapor dan meninjau arsip.

## 6. Data dan integritas

Entitas konseptual: pengguna, peran dan penugasan; santri dan wali; kelas dan keanggotaan menurut periode; tahun ajaran dan periode; pertemuan dan catatan per santri; rapor, komponen nilai, status serta riwayat pengesahan; audit. Ini model awal, bukan skema final. Gunakan transaksi untuk penyimpanan yang saling terkait, validasi unik dan referensial, serta migrasi maju non-destruktif. Hubungan wali-santri perlu mendukung lebih dari satu anak atau wali bila kelak diperlukan.

Data santri adalah data pribadi dan dapat mencakup anak. Kumpulkan hanya data yang diperlukan; batasi akses, enkripsi transport, lindungi backup dan tetapkan penanggung jawab, dasar pemrosesan, retensi dan prosedur hak subjek data bersama pihak TPQ. Evaluasi kewajiban hukum dengan pihak yang berwenang sebelum peluncuran.

## 7. Kebutuhan nonfungsional

- Antarmuka Bahasa Indonesia, responsif untuk ponsel dan desktop, akses keyboard, label formulir dan kontras yang memadai.
- Koneksi aman HTTPS; kata sandi di-hash menggunakan mekanisme pustaka autentikasi, sesi aman, pembatasan percobaan masuk, perlindungan CSRF dan otorisasi server pada setiap operasi.
- Data tersimpan terpusat dan terlindung; kesalahan penyimpanan ditampilkan tanpa memberi kesan berhasil. Tidak ada reset database pada deploy atau startup.
- Tetapkan target performa dan ketersediaan setelah jumlah pengguna bersamaan, jaringan dan hosting diketahui; uji input kelas dan ekspor pada data representatif sebelum produksi.
- Browser modern yang disepakati; verifikasi cetak, PDF dan teks Arab pada perangkat yang dipakai TPQ.

## 8. Tahapan usulan

- **Validasi:** setujui aturan nilai, peran, data dan alur rapor; inventarisasi sumber dan kualitas data.
- **Versi awal:** master dan akses → input pertemuan → laporan → rapor dan ekspor, dengan backup serta audit sebagai bagian rilis. Uji bersama admin, guru dan wali santri sebelum pemakaian produksi.
- **Tahap berikutnya:** fungsi tambahan berdasarkan evaluasi penggunaan.

## 9. Kriteria siap digunakan

Uji penerimaan dengan data representatif dan pengguna setiap peran: penolakan akses lintas kelas, input dan koreksi, laporan kosong dan perhitungan batas, rapor beserta pembulatan/pengesahan, hasil PDF/Excel, impor tanpa duplikasi, serta pemulihan backup. TPQ menyetujui hasil uji dan aturan yang masih terbuka sebelum data riil dan rapor resmi diproses.

## 10. Risiko dan dependensi

Kualitas data awal dan pemetaan kelas belum terverifikasi; prototype menggunakan data lokal dan aturan sementara. Perubahan kelas, koreksi data setelah pengesahan dan kurangnya catatan pertemuan dapat memengaruhi laporan. Ketersediaan jaringan, hosting, penanggung jawab sistem, kapasitas dukungan dan prosedur backup perlu ditentukan.

## 11. Keputusan yang perlu dikonfirmasi TPQ

1. Mekanisme verifikasi identitas dan hubungan wali–santri sebelum admin menautkan akun.
2. Kalender akademik dan jadwal yang berlaku; ketentuan awal koreksi, pindah kelas dan pengesahan telah disetujui sebagaimana dijelaskan di atas.
3. Penerimaan TPQ terhadap aturan awal komponen, bobot, pembulatan, predikat dan kondisi kelengkapan pembelajaran sebelum rapor dipakai secara resmi.
4. Penerimaan definisi kehadiran dan kelancaran serta keputusan apakah target 70% pada gambar berlaku.
5. Bentuk dan status resmi tanda tangan atau stempel pada rapor.
6. Format PDF/Excel, informasi pribadi yang diperbolehkan, sumber impor dan persetujuan penggunaan datanya.
7. Hosting, anggaran, kemampuan tim, jumlah pengguna bersamaan, koneksi, retensi, backup serta target pemulihan.
8. Arti H/EV/TB dan perlakuan centang yang belum diisi sebagai kebijakan resmi; validasi pemetaan dan kelengkapan data impor sebelum penggunaan nyata.



