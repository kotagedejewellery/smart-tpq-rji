# RJI Smart TPQ

RJI Smart TPQ adalah aplikasi web untuk TPQ Riyadhul Jannah Indonesia. Aplikasi ini membantu pengelola, guru, dan wali santri mengikuti perjalanan belajar setiap santri, dari pendaftaran hingga rapor akhir semester, dalam satu tempat yang bisa dibuka dari ponsel maupun komputer.

## Mengapa sistem ini dibangun

Sebelumnya presensi santri, presensi guru, catatan pembelajaran, dan rapor dikerjakan terpisah di kertas dan spreadsheet. Akibatnya:
- rekap pekanan, bulanan, dan semester disusun ulang dengan tangan;
- sulit melihat dengan cepat kelas mana yang belum mencatat atau santri mana yang sering tidak hadir;
- wali santri baru mengetahui perkembangan anaknya saat rapor dibagikan;
- keaslian rapor cetak sulit diperiksa.

RJI Smart TPQ dibangun untuk:
- mempermudah guru mencatat pembelajaran setiap pertemuan;
- membuat rekap dan rapor tersusun dari catatan harian, tanpa menyalin ulang;
- membantu pengelola memantau kegiatan TPQ setiap hari;
- memberi wali santri gambaran perkembangan anak secara rutin;
- menghasilkan rapor yang dapat dicetak, ditandatangani, dan diperiksa keasliannya.

## Siapa yang memakai

- **Pengelola (admin)** menyiapkan data santri, kelas, guru, jadwal, dan semester, memantau kegiatan harian, serta mengesahkan rapor.
- **Guru** mencatat pembelajaran kelas yang diajar, mengisi presensi diri, dan menyusun rapor santri.
- **Wali santri** melihat perkembangan anaknya sendiri: kehadiran, capaian bacaan, jadwal, dan rapor yang sudah disahkan.

Setiap pengguna hanya melihat data sesuai perannya. Wali hanya melihat data anaknya sendiri.

## Fitur

**Santri dan kelas**
- Pendaftaran santri baru. Santri yang diterima langsung masuk kelas dan wali langsung mendapat akun.
- Data dan biodata santri beserta fotonya.
- Pengelompokan santri per angkatan dan kelas, dengan wali kelas di setiap kelas.
- Perpindahan kelas dan kenaikan kelas di akhir tahun ajaran.
- Pencatatan santri yang lulus atau keluar.

**Jadwal dan kalender**
- Semester Ganjil dan Genap.
- Jadwal KBM mingguan: kelas, sesi, tempat, pengajar, dan seragam, siap dicetak.
- Hari libur nasional, cuti bersama, dan libur TPQ. Libur nasional diusulkan dari daftar resmi pemerintah (SKB) sehingga pengelola cukup meninjaunya, dan aplikasi mengingatkan bila daftar itu berubah.
- Tampilan "Hari ini" yang menunjukkan kegiatan dan seragam hari itu.

**Pembelajaran harian**
- Guru mencatat kehadiran santri, jilid dan halaman yang dibaca, kelancaran, adab, serta catatan pada setiap pertemuan.
- Catatan dapat disimpan sebagai draf dulu, lalu dikirim setelah lengkap.
- Perbaikan catatan yang sudah dikirim wajib disertai alasan.

**Presensi guru**
- Guru mengisi kehadirannya sendiri setiap hari.
- Rekap bulanan per guru dan seluruh guru, siap dicetak atau diunduh.

**Pemantauan dan laporan**
- Beranda sesuai peran: ringkasan hari ini, santri dengan capaian tertinggi dan yang perlu perhatian, serta kelas yang belum mengirim catatan.
- Pemantauan harian untuk pengelola: catatan yang tertunda, santri yang sering alpa, dan kehadiran guru.
- Laporan per kelas, riwayat perkembangan setiap santri, serta rekap TPQ pekanan, bulanan, dan semester.
- Laporan dapat dicetak, disimpan sebagai PDF, atau diunduh sebagai Excel.

**Rapor semester**
- Format "Evaluasi Hasil Belajar" yang dipakai TPQ, berisi nilai materi pokok, penunjang, akhlaq, dan kehadiran.
- Alur rapor: guru mengisi dan mengajukan, lalu pengelola mengesahkan atau mengembalikan untuk diperbaiki.
- Rapor yang sudah disahkan tidak berubah. Perbaikan dibuat sebagai revisi baru.
- Rapor dapat dicetak satu per satu atau sekaligus untuk satu kelas.
- Rapor cetak ditandatangani langsung oleh wali kelas dan Mudir. Setiap rapor memiliki kode QR yang bisa dipindai siapa saja untuk memastikan rapor itu asli dan masih berlaku.

**Keamanan dan jejak perubahan**
- Setiap pengguna masuk dengan akunnya sendiri. Lupa kata sandi dapat diatasi lewat email atau dengan bantuan pengelola.
- Perubahan penting tercatat lengkap dengan pelaku dan waktunya, sehingga pengelola dapat menelusurinya.

## Status

Seluruh fitur di atas sudah tersedia dan sedang menunggu uji penerimaan bersama pengelola, guru, dan wali santri TPQ sebelum dipakai sepenuhnya.

Cara memakai sistem untuk admin, guru, dan wali santri dijelaskan di [Panduan Pengguna](docs/PANDUAN-PENGGUNA.md). Dokumentasi untuk tim pengembang dan pengelola sistem tersedia di folder [`docs`](docs/).
