# Brief sistem — RJI Smart TPQ

Diperbarui 21 Desember 2026.

## Ringkasan

RJI Smart TPQ adalah aplikasi web untuk TPQ Riyadhul Jannah Indonesia. Aplikasi ini menyatukan:
- pendaftaran dan data santri;
- jadwal KBM;
- pencatatan pembelajaran dan kehadiran;
- presensi guru;
- pemantauan dan rekap;
- penyusunan, pengesahan, dan verifikasi rapor semester.

Pengelola, guru, dan wali santri memakainya bersama secara online.

Rincian aturan ada di [PRD](PRD.md), arsitektur di [arsitektur](ARCHITECTURE.md), dan bukti pengujian di [status implementasi](STATUS-IMPLEMENTASI.md).

## Pengguna

- **Admin**
  - Mengelola pendaftaran, santri, angkatan dan kelas, perpindahan dan kenaikan kelas, guru dan akun wali, semester, jadwal, hari libur, Mudir, serta jam amal.
  - Memantau kegiatan harian.
  - Mengesahkan atau mengembalikan rapor.
  - Membaca riwayat audit.
- **Guru / wali kelas**
  - Mencatat pembelajaran kelas yang diajar dan presensi dirinya hari ini.
  - Meninjau perkembangan santri dan menyusun rapor.
- **Wali santri**
  - Memantau anak yang ditautkan secara hanya-baca: kartu harian, riwayat, jadwal, dan rapor yang disahkan.
  - Tidak melihat data santri lain maupun rata-rata kelas.
- **Siapa pun yang memindai QR rapor** dapat memeriksa keaslian rapor tanpa login. Yang ditampilkan hanya ringkasannya, tanpa nilai per materi.

## Cakupan utama

1. **Data dan akses**
   - Akun, santri dan biodata, hubungan wali–santri.
   - Penerimaan santri baru dalam satu langkah.
   - Angkatan, kelas, wali kelas, dan kenaikan kelas.
   - Status Lulus/Keluar.
   - Santri tanpa NIS memakai ID sementara dan ditampilkan sebagai "NIS belum ada".
2. **Jadwal dan kalender**
   - Semester Ganjil/Genap, Jadwal KBM per semester, dan hari libur nasional serta libur TPQ.
   - Libur nasional dan cuti bersama diusulkan dari daftar resmi SKB yang disimpan di aplikasi, lalu ditinjau admin. Bila SKB direvisi, hari libur tersimpan yang tidak lagi cocok diberi tanda untuk diperiksa admin; sistem tidak mengubahnya sendiri.
   - Jadwal dipakai untuk "Hari ini" dan perhitungan kehadiran.
3. **Pembelajaran**
   - Isian: kehadiran, jilid, halaman, kelancaran, adab, dan catatan.
   - Draf dilengkapi lalu dikirim. Tanggal tidak boleh melewati hari ini.
   - Koreksi memerlukan alasan dan tercatat di audit.
4. **Presensi guru**
   - H, Sesi 1–3, EV (evaluasi), TB (tahsin), dan jam amal.
   - Guru mengisi sendiri untuk hari ini; admin mengoreksi.
   - Rekap bulanan tersedia.
5. **Pemantauan dan laporan**
   - Dasbor per peran dan pemantauan harian admin (tunggakan per kelas, alpa, pengingat hari libur).
   - Laporan kelas, riwayat santri, serta rekap TPQ pekanan, bulanan, dan semester.
   - Draf tidak dihitung.
   - Ekspor ke CSV/Excel dan cetak/PDF.
6. **Rapor**
   - Format "Evaluasi Hasil Belajar" dengan 16 komponen. Rata-rata dihitung dari kelompok Pokok dan Penunjang; Akhlaq dinilai terpisah.
   - Alur: guru mengajukan, lalu admin mengesahkan atau mengembalikan. Rapor yang disahkan dibekukan beserta nama Mudir dan wali kelas. Koreksi dilakukan lewat revisi baru.
   - Cetak satuan atau massal per kelas.
   - Pengesahan: tanda tangan basah wali kelas dan Mudir, ditambah QR verifikasi yang menunjukkan apakah rapor masih berlaku atau sudah diganti revisi.
7. **Operasional data**
   - Impor riwayat santri dan guru melalui pratinjau.
   - Audit perubahan penting.

## Alur kerja inti

1. Admin menyiapkan semester, jadwal, kelas, dan akun, lalu menerima santri baru.
2. Guru mencatat dan mengirim pertemuan serta presensinya.
3. Data terkirim membentuk pemantauan, laporan, dan rekap.
4. Guru menyusun rapor semester.
5. Admin mengesahkan, rapor dicetak, lalu ditandatangani basah oleh wali kelas dan Mudir.
6. Wali melihat perkembangan dan rapor anak; pihak lain dapat memverifikasi rapor lewat QR.
7. Di akhir tahun ajaran, admin menjalankan kenaikan kelas.

## Teknologi dan status

- **Teknologi:** SvelteKit, Svelte 5, dan TypeScript di Node.js, dengan PostgreSQL 18, Better Auth, dan Docker. Antarmuka dan server routes berada dalam satu aplikasi. Rinciannya di [stack](TECH-STACK.md).
- **Deploy:** setiap push ke `main` diperiksa otomatis (tipe, tes, migrasi, dan browser), lalu dideploy ke VPS di belakang Traefik. Database disalin sebelum migrasi baru yang aman diterapkan.

Fitur sudah tersedia dalam kode dan lulus pemeriksaan internal dengan data sintetis. Hal itu belum membuktikan kesiapan produksi. Yang masih perlu dibuktikan:
- uji penerimaan bersama TPQ (24 skenario di [uji penerimaan](UJI-PENERIMAAN.md));
- verifikasi impor data nyata;
- pemeriksaan hasil deploy dan domain untuk QR;
- backup terjadwal di lokasi terpisah, beserta uji pemulihannya.

Pemeliharaan rutin: daftar libur SKB (saat ini 2026–2027) perlu ditambah setiap tahun setelah SKB baru terbit. Dasbor admin mengingatkan bila semester mendatang belum tercakup.

Keputusan yang masih perlu dikonfirmasi TPQ tercatat di [PRD bagian 11](PRD.md#11-keputusan).

## Usulan ukuran keberhasilan

Setelah sistem dipakai, ukur:
- persentase pertemuan terjadwal yang tercatat dan dikirim tepat hari;
- kelengkapan rapor yang siap disahkan di akhir semester;
- waktu yang dibutuhkan guru untuk mengisi satu kelas.

Baseline, target, dan periode pengukuran perlu disepakati bersama TPQ.
