# Panduan Pengguna RJI Smart TPQ

Buku panduan untuk pengelola (admin), guru, dan wali santri TPQ Riyadhul Jannah Indonesia. Diperbarui 21 Desember 2026.

Cara membaca panduan ini:
- **Pengelola yang baru memulai:** baca bagian 1–3 dulu, lalu ikuti urutan penyiapan di bagian 3.
- **Guru:** cukup baca bagian 1, 2, dan 5.
- **Wali santri:** cukup baca bagian 1, 2, dan 6.
- **Bila ada pesan yang membingungkan:** lihat bagian 9.

## Daftar isi

1. [Mengenal sistem](#1-mengenal-sistem)
2. [Masuk dan kata sandi](#2-masuk-dan-kata-sandi)
3. [Menyiapkan sistem dari awal (admin)](#3-menyiapkan-sistem-dari-awal-admin)
4. [Panduan admin per menu](#4-panduan-admin-per-menu)
5. [Panduan guru](#5-panduan-guru)
6. [Panduan wali santri](#6-panduan-wali-santri)
7. [Siklus kerja harian, semester, dan tahun ajaran](#7-siklus-kerja-harian-semester-dan-tahun-ajaran)
8. [Mencetak dokumen dan memeriksa keaslian rapor](#8-mencetak-dokumen-dan-memeriksa-keaslian-rapor)
9. [Pesan yang sering muncul dan solusinya](#9-pesan-yang-sering-muncul-dan-solusinya)
10. [Daftar istilah](#10-daftar-istilah)

---

## 1. Mengenal sistem

RJI Smart TPQ adalah aplikasi web yang dibuka lewat browser di ponsel atau komputer. Aplikasi ini mencatat perjalanan belajar santri dari pendaftaran sampai rapor semester, serta kehadiran guru.

### Tiga peran pengguna

| Peran | Label di aplikasi | Tugas utama |
|---|---|---|
| **Admin** | Admin | Menyiapkan dan mengelola seluruh data, memantau kegiatan harian, mengesahkan rapor. |
| **Guru** | Guru / Wali Kelas | Mencatat pembelajaran kelas yang diajar, mengisi presensi diri, menyusun rapor. |
| **Wali santri** | Wali Santri | Melihat perkembangan anak sendiri dan rapor yang sudah disahkan. |

Setiap orang hanya melihat data sesuai perannya:
- Guru hanya melihat kelas yang diajarnya.
- Wali hanya melihat anaknya sendiri.

### Menu per peran

Menu ada di sisi kiri (di ponsel, buka lewat tombol menu). Menu dikelompokkan menjadi Ringkasan, Akademik, Pengelolaan, dan Sistem.

| Menu | Admin | Guru | Wali |
|---|:-:|:-:|:-:|
| Dashboard | ✓ | ✓ | ✓ |
| Santri | ✓ | ✓ (kelasnya) | ✓ (anaknya) |
| Kelas | ✓ | ✓ (kelasnya) | |
| Jadwal KBM | ✓ | ✓ | ✓ (jadwal anaknya) |
| Pembelajaran | ✓ | ✓ | |
| Laporan Kelas | ✓ | ✓ | |
| Rekap TPQ | ✓ | | |
| Rapor Santri | ✓ | ✓ | ✓ (yang sudah disahkan) |
| Presensi Guru | ✓ | ✓ (diri sendiri) | |
| Pendaftaran | ✓ | | |
| Mudir | ✓ | | |
| Guru | ✓ | | |
| Semester | ✓ | | |
| Akun dan Akses | ✓ | | |
| Riwayat Audit | ✓ | | |
| Profil Saya | | ✓ | |
| Kata Sandi | ✓ | ✓ | ✓ |

### Kebiasaan umum aplikasi

- **Header.** Bagian atas menampilkan nama Mudir yang sedang menjabat dan peran Anda. Tombol **Keluar** ada di sana.
- **Draf dan kirim.** Catatan pembelajaran dan rapor bisa disimpan sebagai draf dulu. Draf belum dihitung di laporan; data baru dihitung setelah dikirim atau disahkan.
- **Data berubah.** Bila muncul "Data berubah. Muat ulang sebelum menyimpan.", berarti orang lain baru saja mengubah data yang sama. Muat ulang, periksa, lalu simpan lagi.
- **Sesi berakhir.** Bila terlalu lama tidak aktif, aplikasi meminta Anda masuk kembali.
- **Semua perubahan penting tercatat:** siapa, kapan, dan apa yang diubah. Admin dapat melihatnya di Riwayat Audit.

---

## 2. Masuk dan kata sandi

### Masuk

1. Buka alamat aplikasi TPQ di browser.
2. Isi **Email** dan **Kata sandi**. Ikon mata dapat menampilkan kata sandi, dan ada peringatan bila Caps Lock menyala.
3. Tekan **Masuk**.

Bila salah lima kali dalam satu menit, tunggu sebentar sebelum mencoba lagi. Akun yang dinonaktifkan admin tidak dapat masuk.

### Aturan kata sandi

Panjang 8–128 karakter. Jangan memakai kata sandi yang sama dengan akun lain, dan jangan membagikannya.

### Kata sandi sementara

Bila admin mengatur ulang kata sandi Anda, atau akun wali dibuat saat pendaftaran santri, Anda akan langsung diarahkan ke halaman **Ganti kata sandi sementara** saat pertama masuk.
1. Isi kata sandi sementara.
2. Isi kata sandi baru dua kali. Kata sandi baru harus berbeda dari yang sementara.
3. Tekan **Simpan dan lanjutkan**.

### Mengganti kata sandi sendiri

1. Buka menu **Kata Sandi**.
2. Isi kata sandi saat ini, lalu kata sandi baru dua kali.
3. Tekan **Ubah kata sandi**.

Sesi di perangkat lain otomatis keluar.

### Lupa kata sandi

- **Guru dan wali.** Tekan **Lupa kata sandi** di halaman masuk, isi email, lalu buka tautan yang dikirim. Tautan berlaku 1 jam dan hanya sekali pakai. Tautan ini hanya muncul bila TPQ sudah mengaktifkan pengiriman email. Bila tidak ada, minta admin mengatur ulang kata sandi Anda.
- **Admin.** Kata sandi admin dipulihkan oleh pengelola server, bukan lewat email.

---

## 3. Menyiapkan sistem dari awal (admin)

Akun admin pertama dibuat oleh pengelola server saat aplikasi dipasang. Setelah bisa masuk, ikuti urutan di bawah. Urutan ini penting, karena beberapa data membutuhkan data lain lebih dulu.

| No | Langkah | Menu | Mengapa urutan ini |
|---|---|---|---|
| 1 | Buat **semester** yang sedang berjalan | Semester | Jadwal, hari libur, rapor, dan kenaikan kelas membutuhkan semester. |
| 2 | Isi **hari libur** semester itu: libur nasional lewat **Isi libur nasional**, lalu libur TPQ | Semester | Hari libur tidak dihitung sebagai tunggakan atau ketidakhadiran. |
| 3 | Catat **Mudir** dan **tempat penandatanganan** | Mudir | Nama Mudir tercetak di dokumen dan tersimpan permanen saat rapor disahkan. |
| 4 | Buat **angkatan** (opsional) lalu **kelas** | Kelas | Santri harus ditempatkan di kelas aktif. |
| 5 | Buat **akun guru** beserta **kelas yang diampu** | Guru | Wali kelas dan pengajar di jadwal hanya bisa dipilih dari guru yang mengampu kelas itu. |
| 6 | Tetapkan **wali kelas** setiap kelas | Kelas → Ubah | Nama wali kelas tercetak di rapor. |
| 7 | Masukkan **santri** | Santri / Pendaftaran | Satu per satu, impor CSV, atau lewat pendaftaran. |
| 8 | Lengkapi **biodata santri** | Santri | Biodata dipakai di daftar kelas dan rapor. |
| 9 | Susun **Jadwal KBM** dan **seragam** | Jadwal KBM | Dashboard "Hari ini", tunggakan, dan persentase kehadiran guru dihitung dari jadwal. |
| 10 | Isi **jam amal** setiap guru | Presensi Guru | Dipakai di rekap jam guru. |
| 11 | Buat **akun wali** dan **hubungkan** ke santri | Akun dan Akses | Wali baru bisa melihat data anaknya setelah dihubungkan. |
| 12 | Bila ada, **impor riwayat** presensi santri dan guru dari spreadsheet lama | Santri / Presensi Guru | Agar riwayat sebelum sistem dipakai tetap tersimpan. |

Setelah langkah 1–11 selesai, guru sudah bisa mulai mencatat pembelajaran.

> Tip: kerjakan langkah 1–9 sebelum hari pertama pemakaian, lalu bagikan akun kepada guru dan wali.

---

## 4. Panduan admin per menu

### 4.1 Dashboard

Pusat pemantauan harian. Gunakan tombol tanggal untuk melihat hari lain dan **Hari ini** untuk kembali. Saat membuka tanggal lampau, judulnya berubah menjadi "Pemantauan harian".

- **Angka ringkas:** pembelajaran terkirim, santri hadir, guru yang sudah presensi, dan rapor yang menunggu pengesahan.
- **Seragam hari itu**, dan pemberitahuan bila tanggal itu hari libur.
- **Menunggu pengesahan:** rapor yang sudah diajukan guru, per kelas. Tekan **Periksa** untuk membukanya.
- **Pembelajaran hari ini:** status setiap kelas yang terjadwal.
- **Presensi guru:** guru yang terjadwal hari itu, dengan status sudah atau belum presensi.
- **Perlu perhatian:**
  - santri yang alpa pada tanggal itu;
  - **alpa beruntun**: santri yang 3 pertemuan terakhirnya berturut-turut alpa;
  - **tunggakan pembelajaran**: hari terjadwal di semester berjalan yang belum ada catatan terkirim, dikelompokkan per kelas. Draf yang belum dikirim diberi tanda;
  - **hari libur**: pengingat bila daftar libur nasional SKB untuk tahun semester mendatang belum tersedia di aplikasi, dan daftar hari libur tersimpan yang berubah menurut SKB terbaru. Tekan **Periksa di menu Semester** untuk menindaklanjuti.
- **Ringkasan pembelajaran:** pilih bulan, tahun, dan kelas. Isinya kehadiran, kelancaran, tren per pekan, dan rekap per kelas.

### 4.2 Semester dan hari libur

**Menambah semester**
1. Tekan **Tambah semester**.
2. Isi tahun ajaran (misalnya `2026/2027`), semester 1 (Ganjil) atau 2 (Genap), tanggal mulai, dan tanggal selesai.
3. Simpan.

Rentang tanggal antarsemester tidak boleh bertumpang tindih.

Status semester:
- **Berjalan:** semester yang sedang berlangsung.
- **Dipakai jadwal:** sudah punya jadwal, sehingga tidak dapat dihapus.
- **Dipakai rapor:** sudah punya rapor, sehingga terkunci (tidak dapat diubah maupun dihapus).

**Hari libur** (di dalam setiap semester)
- **Isi libur nasional:** sistem mengusulkan libur nasional dan cuti bersama sesuai SKB pemerintah (tersedia 2026–2027). Centang yang berlaku, lalu tekan **Simpan … hari libur**. Angka pada tombol menunjukkan jumlah usulan yang belum disimpan. Bila semuanya sudah disimpan, tombol bertuliskan **Libur nasional sudah diisi**.
- **Tambah libur TPQ:** isi nama libur, jenis (Libur nasional / Cuti bersama / Libur TPQ), tanggal mulai, dan tanggal selesai bila lebih dari sehari. Tanggal harus berada di dalam semester.
- **Berubah menurut SKB:** bila pemerintah merevisi SKB dan daftar di aplikasi sudah diperbarui, hari libur tersimpan yang tidak lagi cocok diberi tanda ini beserta keterangannya (misalnya "16 Maret 2027 tidak ada di daftar SKB terbaru"). Ubah tanggalnya atau hapus, lalu ambil tanggal pengganti dari **Isi libur nasional**. Bila memang sengaja dipertahankan, ubah jenisnya menjadi Libur TPQ.
- Bila tahun semester belum tercakup daftar SKB, tombol usulan bertuliskan **Daftar SKB … belum tersedia** dan tidak dapat ditekan. Isi libur nasionalnya secara manual dengan **Tambah libur TPQ** (pilih jenis Libur nasional atau Cuti bersama), atau minta pengelola sistem memperbarui daftar.
- Pada hari libur, pembelajaran dan presensi guru tidak wajib. Kelas pengganti tetap boleh dicatat.

### 4.3 Mudir

1. Tekan **Catat mudir**, lalu isi nama lengkap dan gelar, No. HP/WA, dan tanggal mulai menjabat.
   - **Biodata** (opsional): jenis kelamin, tempat dan tanggal lahir, alamat, serta pendidikan terakhir. Biodata hanya terlihat oleh admin, tampil ringkas di baris riwayat Mudir, dan dapat dilengkapi kemudian lewat **Ubah**. Baris riwayat menampilkannya berlabel, misalnya "Laki-laki · Lahir di Purworejo, 12 Mei 1975 · Pendidikan S2 · Alamat …".
2. Mudir sebelumnya otomatis selesai menjabat sehari sebelum tanggal itu.
3. Status Mudir: Aktif, Selesai, atau Akan menjabat. Hanya catatan terakhir yang dapat dihapus, misalnya bila salah ketik.

**Tempat penandatanganan** (bagian "Dokumen cetak"): isi nama kota, misalnya Yogyakarta. Kota ini tercetak di atas "Mengetahui," pada daftar kelas, jadwal, laporan, dan rapor.

### 4.4 Kelas dan angkatan

**Angkatan** (opsional) mengelompokkan kelas.
1. Tekan **Tambah angkatan**.
2. Isi nama dan pilih warna. Warna ini dipakai di Jadwal KBM.

Angkatan hanya dapat dihapus bila sudah tidak berisi kelas.

**Kelas**
1. Tekan **Tambah kelas**.
2. Isi nama kelas (misalnya 1A), angkatan, dan jilid kelas (Jilid 1–6, Al-Qur'an, atau Belum ditentukan).
3. Setelah guru ditugaskan ke kelas ini (menu Guru), buka **Ubah** untuk memilih **Wali kelas**.

Aksi per kelas:
- **Santri:** membuka daftar santri kelas, yang bisa dicetak.
- **Ubah.**
- **Nonaktifkan:** hanya bila kelas sudah tidak berisi santri aktif.
- **Hapus:** hanya bila kelas belum punya riwayat apa pun.

**Menambah santri ke kelas** (admin, kelas aktif): di daftar santri kelas, tekan **Tambah santri**, lalu pilih. Tanggal mulai terisi hari ini dan dapat diubah. Sebelum menyimpan, sistem meminta konfirmasi.
- **Santri baru:** isi nama, NIS resmi (opsional), dan tanggal mulai. Santri langsung ditempatkan di kelas ini.
- **Dari kelas lain:** pilih kelas asal (dikelompokkan per angkatan), centang santrinya (atau **Pilih semua**), isi tanggal mulai dan alasan, lalu tekan **Masukkan ke {kelas} (n)**. Semua santri yang dicentang dipindahkan sekaligus, atau tidak sama sekali bila ada yang gagal.
- **Lulus atau keluar:** pilih santri yang tercatat lulus atau keluar. Tanggal mulai otomatis disesuaikan agar setelah tanggal lulus/keluarnya. Setelah konfirmasi, santri aktif kembali di kelas ini; riwayat sebelumnya tetap tersimpan.

**Memindahkan santri antarkelas** hanya bisa dilakukan admin.
- Satu santri: dari daftar santri kelas, tekan **Pindahkan**, lalu isi kelas tujuan, tanggal mulai, dan alasan.
- Beberapa santri sekaligus: centang santri (atau **Pilih semua santri**) lalu tekan **Pindahkan (n)**. Di ponsel, bilah berisi jumlah terpilih, **Batal pilih**, dan **Pindahkan (n)** menempel di bawah layar selama ada santri yang dicentang.
- Banyak santri lewat berkas: gunakan **Impor penempatan** dengan CSV berkolom `NIS, Kelas`. Alurnya: periksa pratinjau → centang konfirmasi → **Simpan penempatan**.

**Kenaikan kelas** (tombol **Kenaikan kelas**) dikerjakan di akhir tahun ajaran:
1. Pastikan semester baru sudah dibuat (bagian 4.2).
2. Pilih **Semester tujuan** dan **Tanggal berlaku**.
3. Untuk setiap santri pilih **Naik ke …**, **Tetap di …**, **Lulus**, atau **Keluar**. Pilihan "Semua santri {kelas}" mengisi satu kelas sekaligus. Kolom kehadiran, jilid terakhir, dan status rapor membantu Anda menimbang.
4. Perhatikan peringatan, misalnya santri yang belum punya rapor disahkan, atau santri yang pindah angkatan.
5. Tekan **Simpan kenaikan kelas**. Semua perubahan disimpan sekaligus, atau tidak sama sekali bila ada yang gagal.

### 4.5 Guru

1. Tekan **Tambah guru**.
2. Isi nama lengkap, email masuk, kata sandi awal (minimal 8 karakter), dan centang kelas yang diampu.
3. Berikan email dan kata sandi awal kepada guru. Sarankan guru segera menggantinya di menu Kata Sandi.

Aksi per guru:
- **Data diri:** biodata dan riwayat.
- **Kelas diampu:** menambah atau melepas kelas. Bila guru dilepas dari kelas yang ia walikan, jabatan wali kelasnya ikut dilepas.

Nama, email, status aktif, dan kata sandi guru diatur di **Akun dan Akses**.

### 4.6 Santri

**Menambah santri satu per satu:** tekan **Tambah santri**, lalu isi nama, NIS resmi (opsional), kelas (dikelompokkan per angkatan), dan tanggal mulai di kelas (terisi hari ini). Untuk memasukkan santri langsung ke satu kelas, bisa juga lewat daftar santri kelas di menu Kelas; calon santri baru dicatat lewat Pendaftaran.
- Bila NIS belum ada, sistem memberi kode sementara yang tampil sebagai **"NIS belum ada"**. NIS resmi dapat diisi kemudian lewat **Ubah**.
- Setelah NIS resmi diisi, NIS tidak dapat diubah lagi.

**Impor data** (tombol **Impor data**):
- **Santri baru:** CSV berkolom `NIS, Nama, Kelas`, maksimal 500 baris. Nama kelas harus sama persis dengan yang ada di sistem. Isi tanggal mulai kelas, periksa pratinjau, centang pernyataan pemeriksaan, lalu tekan **Impor santri**. Bila satu baris salah (misalnya NIS ganda), seluruh impor dibatalkan.
- **Biodata santri:** CSV berkolom NIS dan kolom biodata. Format tanggal `TTTT-BB-HH`; jenis kelamin `L` atau `P`. Impor ini hanya mengisi kolom yang masih kosong. Alurnya: **Periksa pratinjau** → **Simpan biodata**.
- **Riwayat presensi santri:** berkas Excel (XLSX) dari spreadsheet presensi lama, maksimal 2 MB. Periksa pratinjau dengan teliti, lalu tekan **Simpan riwayat yang diperiksa**.

**Aksi per santri:**
- **Biodata:** identitas, data penerimaan, sekolah formal, orang tua, dan foto.
- **Riwayat:** riwayat pembelajaran harian, pekanan, bulanan, atau tahunan. Tersedia unduhan CSV, Excel, dan cetak/PDF.
- **Kelola → Ubah / Pindahkan / Nonaktifkan / Aktifkan kembali / Catat lulus atau keluar / Hapus:**
  - **Aktifkan kembali:** santri yang lulus atau keluar ada di filter **Lulus** dan **Keluar**. Kelas terakhirnya terpilih otomatis bila masih aktif; tanggal mulai harus setelah tanggal lulus/keluarnya. Sistem meminta konfirmasi sebelum menyimpan. Untuk santri lulus atau keluar, menu Kelola hanya berisi **Ubah** dan **Aktifkan kembali**. Bisa juga dari daftar santri kelas lewat **Tambah santri → Lulus atau keluar**.
  - **Catat lulus atau keluar:** pilih alasan dan tanggal (paling lambat hari ini). Penempatan kelasnya berakhir pada tanggal itu.
  - **Hapus:** hanya untuk santri yang belum punya riwayat apa pun, misalnya salah input. Santri yang sudah punya riwayat cukup dinonaktifkan atau dicatat keluar.

### 4.7 Pendaftaran santri baru

1. Tekan **Tambah pendaftar**. Isi nama calon santri, nama wali, No. HP wali, email wali (opsional), catatan, dan biodata yang sudah diketahui.
2. Sistem memberi tanda bila nama santri kemungkinan sudah terdaftar, atau email wali sudah dipakai.
3. Putuskan setiap pendaftar:
   - **Terima:** pilih kelas, tanggal masuk, dan NIS (opsional). Untuk akun wali, pilih salah satu: *Tidak sekarang*, *Buat akun wali baru* (dengan email dan kata sandi sementara; wali wajib menggantinya saat pertama masuk), atau *Hubungkan ke akun wali yang sudah ada*. Tekan **Terima dan buat data santri**. Santri, penempatan kelas, biodata, dan akses wali dibuat sekaligus.
   - **Tolak:** alasan wajib diisi.
   - **Batalkan:** alasan opsional.
4. Pendaftaran yang sudah diputuskan terkunci. Gunakan filter (Baru, Diterima, Ditolak, Dibatalkan, Semua) untuk melihat arsipnya.

### 4.8 Akun dan Akses

**Akun pengguna**
- **Tambah akun wali:** isi nama, email, dan kata sandi awal. Akun guru dibuat di menu Guru.
- **Ubah:** mengubah nama atau email.
- **Kata sandi:** mengatur kata sandi sementara. Semua sesi pengguna itu berakhir, dan ia wajib mengganti kata sandi saat masuk berikutnya.
- **Nonaktifkan / Aktifkan:** akun nonaktif tidak bisa masuk, tetapi datanya tetap tersimpan.

Peran akun tidak dapat diubah. Admin tidak dapat mengatur ulang kata sandinya sendiri dari menu ini; gunakan menu Kata Sandi.

**Hubungan wali dan santri**
1. Tekan **Hubungkan wali**, pilih wali dan santri, lalu tekan **Berikan akses**. Satu wali dapat dihubungkan ke beberapa anak.
2. Tekan **Cabut** untuk menghapus akses.

Pastikan hubungan wali dan anak sudah diperiksa sebelum memberi akses.

### 4.9 Jadwal KBM

1. Pilih semester. Semester yang sudah selesai bertanda "(arsip)" dan hanya bisa dilihat.
2. Tekan **Tambah jadwal**, atau tombol **Jadwal** pada hari tertentu.
   - **Jenis:** *Kelas* (kegiatan belajar satu kelas) atau *Kegiatan* (misalnya Istirahat, Ishoma, Evaluasi, Upgrading Guru, Tahsin Bundaku).
   - Isi hari, sesi (tanpa sesi, 1, 2, atau 3), jam mulai dan selesai, kelas, pengajar, dan tempat.
   - **Jam** terisi dari jam kelas yang paling sering dipakai; ubah bila perlu.
   - **Kelas:** centang satu kelas, beberapa kelas, atau **Pilih semua** di satu angkatan. Setiap kelas yang dicentang mendapat jadwal sendiri pada hari dan jam yang sama, dengan pilihan pengajar masing-masing. Pesan berhasil menyebut nama kelas yang ditambahkan.
   - Pengajar hanya bisa dipilih dari guru yang mengampu kelas itu. Bila kelas hanya punya satu guru, guru itu terpilih otomatis.
   - Bila salah satu kelas bentrok, tidak ada jadwal yang disimpan; pesan kesalahan menyebut kelasnya. Hapus centang kelas itu atau ubah jamnya, lalu simpan lagi.
   - Saat mengubah jadwal yang sudah ada, formulir berlaku untuk satu kelas itu saja.
3. Tombol **Seragam** pada setiap hari mengisi seragam hari itu (misalnya Batik Abu, Hitam, Biru). Selama belum ada seragam yang ditetapkan, jadwal menampilkan satu pengingat.
   - Angkatan tanpa warna tampil abu-abu muda; pilih warnanya di menu Kelas.
4. **Salin dari semester lain** menyalin seluruh jadwal ke semester yang masih kosong.
5. **Cetak / PDF** mencetak jadwal mingguan.

Aturan bentrok:
- Satu kelas tidak bisa dijadwalkan dua kali pada jam yang sama; sistem menolaknya.
- Bila satu pengajar terjadwal di dua tempat pada jam yang sama, sistem hanya memberi peringatan **Pengajar bentrok**.

### 4.10 Pembelajaran

Admin dapat membuka dan mengoreksi pembelajaran semua kelas. Cara mengisinya sama dengan guru (lihat 5.2). Admin juga dapat menghapus draf milik siapa pun.

### 4.11 Laporan Kelas

1. Pilih kelas, periode (Harian, Pekanan mulai Senin, Bulanan, atau Tahunan), dan tanggal acuan.
2. Tekan **Tampilkan**.

Isinya: jumlah pertemuan terkirim, kehadiran, kelancaran, dan adab baik per santri. Laporan dapat diunduh sebagai CSV atau Excel, atau dicetak.

### 4.12 Rekap TPQ

Pilih jenis rekap: **Pekanan**, **Bulanan**, atau **Semester (dengan rapor)**. Isinya:
- ringkasan TPQ dan rekap per kelas dalam persen;
- rapor per kelas (khusus rekap semester);
- presensi guru;
- hari libur;
- **santri perlu perhatian**: kehadiran di bawah 70% (minimal 3 catatan), atau alpa 3 kali atau lebih dalam rentang itu.

Rekap dapat diunduh sebagai Excel atau dicetak/PDF.

### 4.13 Rapor Santri

**Memeriksa dan mengesahkan**
1. Rapor yang diajukan guru muncul di Dashboard ("Menunggu pengesahan") dan di menu Rapor Santri.
2. Buka rapor dan periksa nilainya.
3. Pilih tindakan:
   - **Sahkan rapor:** isi rapor dibekukan, bersama nama Mudir, wali kelas, dan jumlah hari kehadiran saat itu. Setelah itu tersedia tombol **Buka rapor berikutnya**.
   - **Kembalikan:** alasan pengembalian wajib diisi. Rapor kembali ke guru dengan status **Dikembalikan**.
4. Rapor yang sudah disahkan dapat dicetak satu per satu (**Cetak / simpan PDF**) atau seluruh kelas sekaligus (**Cetak semua rapor disahkan**).

**Memperbaiki rapor yang sudah disahkan:** tekan **Buat revisi**. Revisi membuat versi baru yang harus diajukan dan disahkan ulang. Versi lama tetap tersimpan, dan kode QR-nya akan menyatakan "sudah diganti".

Aturan rapor:
- Satu rapor per santri per semester.
- Santri harus berada di tepat satu kelas pada tanggal akhir semester.

### 4.14 Presensi Guru

- **Mengisi atau mengoreksi presensi:** pilih guru dan tanggal (boleh tanggal mana pun). Isi H, Sesi 1–3, EV, dan TB dengan Ya / Tidak / Belum dicatat. Jam datang dan pulang serta keterangan bersifat opsional. Tekan **Simpan presensi**. **Hapus presensi** menghapus catatan pada tanggal itu.
- **Jam amal:** jadwal datang dan pulang tetap guru, Senin–Sabtu. Tekan **Isi jam amal** atau **Ubah jam amal**, lalu **Simpan jam amal**. Sistem menghitung rata-rata jam per hari, per pekan, dan per bulan.
- **Kalender bulanan:** total jam mengajar dan persentase kehadiran, yaitu hari hadir dibagi hari terjadwal di luar libur.
- **Rekap semua guru:** pilih bulan. Rekap dapat diunduh sebagai Excel atau dicetak.
- **Membuka pengisian bulan untuk guru:** status pengisian tampil di bagian atas halaman (**Hari ini saja** atau **Dibuka**); tombol **Buka pengisian bulan** / **Kelola pengisian** melompat ke kotak pengisian di **Rekap semua guru**. Pilih bulan lalu tekan **Buka pengisian {bulan}** dan konfirmasi. Selama dibuka, Dashboard admin menampilkan pengingat, dan setiap guru dapat melengkapi presensinya sendiri untuk tanggal mana pun di bulan itu sampai hari ini (tidak untuk tanggal yang akan datang). Tekan **Tutup pengisian {bulan}** bila sudah lengkap. Bulan yang belum berjalan tidak dapat dibuka. Buka dan tutup tercatat di Riwayat Audit.
- **Impor riwayat guru:** dari spreadsheet presensi guru lama (XLSX), memakai pratinjau.

Kode presensi: **H** = hadir, **1/2/3** = sesi mengajar, **EV** = evaluasi, **TB** = tahsin. Jam mengajar = jumlah Sesi 1–3 + EV + TB.

### 4.15 Riwayat Audit

Menampilkan semua perubahan penting: waktu, pelaku, modul, tindakan, subjek, dan alasan bila ada.
- Saring berdasarkan modul atau pelaku.
- Untuk koreksi pembelajaran, tekan **Lihat perubahan** untuk melihat nilai sebelum dan sesudah.

---

## 5. Panduan guru

### 5.1 Dashboard guru

- **Hari ini:** kelas yang Anda ajar hari ini sesuai jadwal, beserta statusnya:
  - **Belum dicatat** → tombol **Catat hari ini**;
  - **Draf** (x dari y santri tercatat) → tombol **Lanjutkan draf**;
  - **Terkirim** → tombol **Lihat**.
- **Santri terbaik dan terendah:** tiga santri teratas dan tiga yang perlu perhatian di setiap kelas bulan ini. Skornya rata-rata persentase hadir, lancar, dan adab baik. Santri baru dinilai setelah minimal 4 pertemuan.
- **Ringkasan pembelajaran:** kehadiran dan kelancaran kelas Anda per bulan.

### 5.2 Mencatat pembelajaran

1. Buka **Pembelajaran** dan pilih kelas, atau langsung tekan **Catat hari ini** di Dashboard.
2. Tekan **Catat pertemuan hari ini**. Untuk tanggal yang terlewat, tekan **Tanggal lain**, isi tanggal dan nomor pertemuan, lalu **Buat draf**. Tanggal tidak boleh melewati hari ini.
3. Untuk setiap santri isi:
   - **Kehadiran:** Hadir / Izin / Sakit / Alpa. Tombol **Tandai semua hadir** mempercepat pengisian.
   - Bila **Hadir**, isi juga **Jilid**, **Halaman**, **Kelancaran** (Lancar / Belum lancar), dan **Adab** (Baik / Tidak baik). Keempatnya wajib.
   - **Catatan** (opsional). Catatan ini dibaca wali.

   Isian jilid dan halaman sudah terisi otomatis dari pertemuan terakhir. Bila santri lancar, halamannya maju satu; bila belum lancar, halamannya tetap. Tautan **Lengkap x/y** melompat ke santri yang belum lengkap.
4. Tekan **Simpan draf** bila belum selesai. Draf belum terlihat oleh wali dan belum dihitung di laporan.
5. Tekan **Kirim pertemuan** setelah semua lengkap. Periksa rekap kehadiran di jendela konfirmasi, lalu kirim.

Catatan:
- Bila hari itu sudah ada pertemuan, sistem bertanya apakah Anda ingin membuat **pertemuan tambahan**.
- Draf yang tertinggal dari hari sebelumnya ditampilkan sebagai peringatan dengan tombol **Lanjutkan draf**. Selesaikan atau hapus draf itu.
- Draf dapat dihapus oleh pembuatnya atau admin. Pertemuan yang sudah dikirim tidak dapat dihapus.

### 5.3 Mengoreksi pertemuan yang sudah dikirim

1. Buka pertemuan, lalu tekan **Koreksi pertemuan**.
2. Ubah isian yang salah.
3. Isi **alasan koreksi** (minimal 3 karakter), lalu tekan **Simpan koreksi**.

Koreksi tercatat di Riwayat Audit beserta nilai sebelum dan sesudahnya.

### 5.4 Presensi diri

1. Buka **Presensi Guru** setiap hari mengajar.
2. Centang kegiatan hari ini: **H · Hadir**, Sesi 1–3, **EV · Evaluasi**, dan **TB · Tahsin**. Sesi yang ada di jadwal Anda bertanda **Terjadwal**.
3. Isi keterangan bila perlu (misalnya "Sesi 1 izin"), lalu tekan **Simpan presensi**.

Presensi biasanya hanya bisa diisi untuk **hari ini**. Bila ada hari yang terlewat, minta admin **membuka pengisian bulan ini**. Selama dibuka, halaman menampilkan pemberitahuan berisi hari terjadwal yang belum Anda isi; tekan salah satu tanggal itu, lalu isi dan simpan seperti biasa. Tanggal yang sudah diisi hilang dari daftar. Bisa juga minta admin melengkapinya. Jam datang dan pulang diisi oleh admin.

### 5.5 Menyusun rapor

1. Buka **Rapor Santri**, lalu pilih kelas dan semester.
2. Tekan **Buat draf** untuk setiap santri. Untuk mengisi seluruh kelas lebih cepat, gunakan **Isi nilai cepat untuk seluruh kelas**.
3. Isi nilai 0–100:
   - **Materi pokok** (wajib): Kelancaran, Fashohah, Tajwid, Suara dan lagu Rost.
   - **Materi penunjang** (boleh kosong bila tidak diajarkan): Aqidah Islamiyah, Persholatan, Sirah Nabawiyah, Hafalan doa harian, Ayat pilihan, Menulis huruf Al-Qur'an, Hafalan surat pendek.
   - **Akhlak** (wajib), 5 butir. Sebagai acuan, sistem menampilkan jumlah adab baik santri dari catatan harian semester ini.
   - Jilid (opsional), capaian hafalan surat pendek, dan nasihat wali kelas.
4. Tekan **Simpan draf**, lalu **Ajukan rapor** bila sudah siap.
5. Bila rapor **Dikembalikan**, baca alasan dari admin, perbaiki, lalu ajukan lagi.

Cara penilaian:
- Rata-rata dihitung dari materi pokok ditambah materi penunjang yang terisi. Akhlak dinilai terpisah.
- Predikat: **A** ≥ 86, **B** ≥ 71, **C** ≥ 60, **D** < 60.

### 5.6 Menu guru lainnya

- **Santri:** daftar santri di kelas Anda. Anda dapat melihat dan mengubah biodata, serta melihat riwayat belajar setiap santri.
- **Kelas:** kelas yang Anda ajar, dengan pintasan ke santri, pembelajaran, laporan, dan rapor. Daftar santri kelas dapat dicetak.
- **Jadwal KBM:** centang **Hanya jadwal saya** untuk melihat jadwal Anda sendiri.
- **Laporan Kelas:** lihat bagian 4.11.
- **Profil Saya:** data diri (jenis kelamin, tempat dan tanggal lahir, No. HP/WA, alamat, pendidikan terakhir, mulai mengajar). Daftar kelas yang diampu hanya dapat diubah admin.

---

## 6. Panduan wali santri

### 6.1 Dashboard wali

- **Catatan harian:** untuk setiap anak tampil kehadiran hari itu. Bila hadir, tampil juga bacaan (jilid dan halaman), kelancaran, adab, catatan ustadz/ustadzah, dan nama pencatatnya. Gunakan tombol tanggal untuk melihat hari lain.
  - Hanya catatan yang sudah dikirim guru yang tampil.
  - Bila belum ada catatan, muncul "Belum ada catatan dari ustadz/ah …". Pada hari tanpa jadwal atau hari libur, muncul keterangannya.
  - Jadwal mengaji berikutnya ikut ditampilkan.
- **Kartu anak:** ringkasan bulan ini, bacaan terakhir, catatan guru terakhir, dan status rapor. Tersedia tombol **Lihat riwayat** dan **Buka rapor**.

### 6.2 Menu wali

- **Santri:** biodata dan riwayat belajar anak. Riwayat dapat diunduh atau dicetak. Bila ada data yang salah, hubungi pengelola TPQ.
- **Jadwal KBM:** jadwal kelas anak, termasuk seragam hari itu.
- **Rapor Santri:** pilih anak, lalu tekan **Buka rapor**. Hanya rapor yang sudah disahkan yang tampil, dan rapor dapat dicetak. Rapor wali tidak menampilkan rata-rata kelas.
- **Kata Sandi:** mengganti kata sandi.

---

## 7. Siklus kerja harian, semester, dan tahun ajaran

### Setiap hari

| Siapa | Kegiatan |
|---|---|
| Guru | Mengisi presensi diri, mencatat dan **mengirim** pembelajaran setiap kelas yang diajar |
| Admin | Membuka Dashboard: memeriksa tunggakan pembelajaran, santri alpa atau alpa beruntun, dan guru yang belum presensi; menindaklanjutinya langsung dengan guru atau wali. Bila muncul pengingat **Hari libur**, periksa di menu Semester |
| Wali | Membaca catatan harian anak |

### Setiap pekan dan bulan

- Admin membuka **Rekap TPQ** pekanan atau bulanan, lalu mencetak atau mengunduhnya untuk rapat.
- Admin membuka **Rekap semua guru** (Presensi Guru) setiap bulan. Bila ada guru yang terlewat mengisi, buka pengisian bulan itu, lalu tutup kembali setelah lengkap.

### Akhir semester

1. Pastikan semua pertemuan sudah **dikirim**. Tidak boleh ada draf maupun tunggakan.
2. Guru menyusun dan **mengajukan** rapor (5.5).
3. Admin memeriksa lalu **mengesahkan** atau mengembalikan rapor (4.13).
4. Admin mencetak rapor per kelas. Wali kelas dan Mudir menandatangani setiap rapor dengan tanda tangan basah (dapat dicap), lalu rapor dibagikan.
5. Admin mencetak **Rekap TPQ semester**.
6. Admin membuat **semester berikutnya**, isi hari liburnya, lalu menyalin dan menyesuaikan **Jadwal KBM**. Bila Dashboard mengingatkan daftar SKB tahun itu belum tersedia, minta pengelola sistem memperbaruinya atau isi libur nasionalnya secara manual.

### Awal tahun ajaran baru

1. Buat semester baru (Ganjil) dan hari liburnya.
2. Jalankan **Kenaikan kelas** (4.4).
3. Buat kelas baru bila perlu, lalu periksa guru pengampu dan wali kelas.
4. Terima santri baru lewat **Pendaftaran**.
5. Susun Jadwal KBM semester baru.
6. Bila Mudir berganti, catat Mudir baru **sebelum** rapor semester itu disahkan.

---

## 8. Mencetak dokumen dan memeriksa keaslian rapor

**Dokumen yang dapat dicetak atau disimpan sebagai PDF** (gunakan tombol Cetak di menu terkait, lalu pilih printer atau "Simpan sebagai PDF"):
- daftar santri per kelas;
- jadwal KBM mingguan;
- laporan kelas dan riwayat santri;
- rapor (satuan atau seluruh kelas);
- rekap presensi guru;
- rekap TPQ.

Dokumen resmi memuat blok "Mengetahui, Mudir" dengan tempat penandatanganan.

**Pengesahan rapor** memakai dua cara sekaligus:
1. **Tanda tangan basah** wali kelas dan Mudir pada rapor cetak.
2. **Kode QR** di setiap rapor. Siapa pun dapat memindainya dengan kamera ponsel, tanpa perlu masuk. Halaman yang terbuka menampilkan salah satu status berikut:
   - **Rapor asli dan berlaku:** data cocok dengan rapor yang disahkan TPQ.
   - **Rapor asli, tetapi sudah diganti:** ada revisi yang lebih baru; mintalah rapor versi terbaru.
   - **Rapor tidak dikenali:** rapor bukan dari sistem ini, atau kodenya rusak.

   Halaman verifikasi hanya menampilkan ringkasan (nama, NIS, kelas, semester, rata-rata, tanggal pengesahan, Mudir, versi), tanpa nilai per materi.

---

## 9. Pesan yang sering muncul dan solusinya

| Pesan / keadaan | Artinya dan yang perlu dilakukan |
|---|---|
| "Email atau kata sandi tidak dapat diverifikasi" | Periksa email dan kata sandi. Bila lupa, gunakan Lupa kata sandi atau minta admin. |
| "Terlalu banyak percobaan" | Tunggu sekitar satu menit, lalu coba lagi. |
| Tautan Lupa kata sandi tidak ada | Pengiriman email belum diaktifkan. Minta admin mengatur ulang kata sandi. |
| "Data berubah. Muat ulang sebelum menyimpan." | Orang lain baru saja mengubah data yang sama. Muat ulang, periksa, lalu simpan lagi. |
| Tombol **Tambah santri** tidak aktif | Belum ada kelas aktif. Buat atau aktifkan kelas dulu. |
| "Tambahkan semester … terlebih dahulu" | Buat semester di menu Semester. |
| Wali kelas / pengajar tidak bisa dipilih | Guru belum ditugaskan ke kelas itu. Atur di menu Guru → Kelas diampu. |
| "Tanggal pertemuan tidak boleh melewati hari ini." | Pembelajaran hanya dapat dicatat untuk hari ini atau tanggal lampau. |
| "Lengkapi kehadiran, capaian, dan adab santri yang hadir." | Setiap santri yang Hadir wajib diisi jilid, halaman, kelancaran, dan adab. |
| "Tidak ada santri yang terdaftar pada tanggal tersebut." | Belum ada santri yang ditempatkan di kelas itu pada tanggal tersebut. Periksa tanggal mulai santri. |
| "Kelas nonaktif. Pertemuan baru tidak dapat dibuat." | Aktifkan kembali kelasnya, atau catat di kelas yang benar. |
| "Alasan koreksi minimal 3 karakter." | Tulis alasan koreksi yang jelas. |
| "Guru hanya dapat mengisi presensi hari ini." | Pengisian bulan itu sedang ditutup. Minta admin membukanya di Rekap semua guru, atau melengkapinya. |
| Kelas tidak bisa dinonaktifkan | Masih ada santri aktif. Pindahkan atau catat keluar santrinya dulu. |
| Santri, kelas, atau semester tidak bisa dihapus | Data sudah punya riwayat. Nonaktifkan saja; riwayat harus tetap tersimpan. |
| Tombol **Libur nasional sudah diisi** tidak aktif | Semua usulan libur SKB untuk semester itu sudah tersimpan. Tidak perlu tindakan. |
| Tombol **Daftar SKB … belum tersedia** tidak aktif | Daftar SKB tahun semester itu belum ada di aplikasi, jadi belum ada usulan. Isi libur nasionalnya secara manual lewat **Tambah libur TPQ**, atau minta pengelola sistem memperbarui daftar. |
| Tanda **Berubah menurut SKB** pada hari libur | SKB direvisi dan tanggal itu tidak lagi cocok. Ubah tanggalnya atau hapus, lalu ambil tanggal pengganti dari **Isi libur nasional**. Bila sengaja dipertahankan, ubah jenisnya menjadi Libur TPQ. |
| "Daftar libur nasional SKB tahun … belum tersedia" | Daftar SKB tahun itu belum ditambahkan ke aplikasi. Minta pengelola sistem memperbaruinya, atau isi libur nasional secara manual lewat **Tambah libur TPQ**. |
| Jadwal ditolak karena bentrok | Kelas itu sudah terjadwal pada jam yang sama. Ubah jam atau hari. |
| Rapor tidak bisa diajukan | Nilai materi pokok dan akhlak wajib diisi lengkap. |
| Rapor tidak bisa dibuat | Santri harus berada di tepat satu kelas pada akhir semester. Periksa penempatannya. |
| "Laporan terlalu besar" | Pilih periode yang lebih pendek. |
| Wali tidak melihat data anaknya | Akun wali belum dihubungkan ke santri (Akun dan Akses → Hubungkan wali), atau guru belum mengirim catatannya. |

---

## 10. Daftar istilah

| Istilah | Arti |
|---|---|
| **Angkatan** | Kelompok kelas, misalnya per tahun masuk. Setiap angkatan punya warna sendiri di jadwal. |
| **Jilid** | Tingkat bacaan santri (Jilid 1–6, lalu Al-Qur'an). |
| **Draf** | Catatan yang disimpan tetapi belum dikirim atau diajukan. Belum dihitung dan belum terlihat wali. |
| **Terkirim** | Catatan pembelajaran yang sudah final dan masuk ke laporan. |
| **Tunggakan** | Hari terjadwal yang belum ada catatan pembelajaran terkirim. |
| **Alpa** | Tidak hadir tanpa keterangan. |
| **Alpa beruntun** | Alpa pada 3 pertemuan terakhir berturut-turut. |
| **Adab** | Penilaian sikap santri per pertemuan (Baik / Tidak baik). |
| **Diajukan / Dikembalikan / Disahkan** | Status rapor: sudah dikirim guru ke admin / dikembalikan untuk diperbaiki / sudah final dan terkunci. |
| **Revisi** | Versi baru dari rapor yang sudah disahkan. |
| **Jam amal** | Jadwal datang dan pulang tetap guru per hari. |
| **EV / TB** | Evaluasi / Tahsin pada presensi guru. |
| **Mudir** | Pimpinan TPQ yang mengetahui dan menandatangani dokumen resmi. |
| **SKB** | Surat Keputusan Bersama 3 Menteri tentang libur nasional dan cuti bersama setiap tahun. Aplikasi memakainya sebagai usulan hari libur. |
| **NIS belum ada** | Santri yang belum punya Nomor Induk Santri resmi. |
