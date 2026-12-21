# Pemetaan impor riwayat presensi

Diperbarui 21 Desember 2026. Pemeriksaan sumber dilakukan 1 Desember 2026, baca saja.

Dokumen ini untuk admin dan pengembang yang akan mengimpor riwayat presensi lama dari spreadsheet. Isinya:
- cara impor di aplikasi saat ini (bagian 1);
- hasil pemeriksaan sumber dan uji dengan data sintetis (bagian 2–3);
- daftar periksa sebelum mengimpor data nyata (bagian 4).

Arti rumus spreadsheet ada di [analisis presensi](ANALISIS-PRESENSI.md), dan pemeriksaan isi sumber di [analisis sumber impor](ANALISIS-SUMBER-IMPOR.md).

Tidak ada identitas individu, isi catatan presensi, atau data sumber yang disalin ke dokumen ini. Angka di bawah berasal dari rentang terbatas; ini bukan audit seluruh lembar atau rekonsiliasi dengan database TPQ. **Riwayat nyata belum diimpor.**

## 1. Cara impor di aplikasi

### Riwayat presensi santri

Lokasinya di menu **Santri → Impor data → Riwayat presensi santri** (khusus admin). Impor dilakukan per kelas.

| Hal | Aturan |
|---|---|
| Berkas | XLSX hasil ekspor spreadsheet presensi santri, maksimal 2 MB. |
| Tab | Hanya `Angk.1`–`Angk.6` dan `SDN.1`–`SDN.3`. |
| Kelas | Admin memilih kelas tujuan. Pada tab yang punya kolom `KLS` (C8), hanya baris yang kolom `KLS`-nya sama persis dengan nama kelas tujuan yang dibaca. |
| Tahun | Tahun sumber harus 2026 (keputusan pengguna; header tidak memuat tahun). |
| Tanggal | Dibaca dari baris 9 (bulan) dan baris 10 (tanggal) di atas setiap kolom pertemuan. |
| Kode | `.` = Hadir, `I` = Izin, `S` = Sakit, `A` = Alpa. Sel kosong dilewati, tidak ditebak. Kode lain menjadi masalah. |
| Identitas | Nama di sumber harus **sama persis** dengan nama santri yang ditempatkan di kelas tujuan pada tanggal itu, dan hanya cocok dengan satu santri. |
| Bentrok | Tanggal yang sudah punya pertemuan di kelas itu ditolak. Begitu juga tanggal yang muncul di lebih dari satu kolom, atau santri dengan dua catatan pada tanggal yang sama. |
| Hasil | Satu pertemuan terkirim per tanggal (nomor 1), hanya berisi kehadiran. Jilid, halaman, kelancaran, dan adab tidak ada di sumber, sehingga kosong. |
| Sifat | **Semua atau tidak sama sekali.** Satu masalah di pratinjau mencegah konfirmasi, dan tidak ada data yang tersimpan. |

### Riwayat presensi guru

Lokasinya di menu **Presensi Guru → Impor riwayat guru** (khusus admin). Impor dilakukan per guru dan per blok.

| Hal | Aturan |
|---|---|
| Jenis **Presensi bulanan** | Pilih akun guru, tab bulanan (misalnya `NOV.26`), dan nomor baris blok (baris berlabel `Nama`). Sistem membaca baris hari sampai blok berikutnya: centang H, Sesi 1–3, EV, TB, dan keterangan. |
| Jenis **Jadwal mingguan** | Blok `JAM AMAL`: pilih nomor baris dan nomor kolom `Hari`. Hasilnya menjadi jadwal jam amal guru, bukan jam hadir aktual. |
| Tahun | 2026. |
| Nilai centang | TRUE disimpan sebagai **Ya**, FALSE sebagai **Tidak**, kosong sebagai **Belum dicatat**. Baris yang kosong seluruhnya dilewati. |
| Masalah | Baris hari berisi nilai tetapi tanpa tanggal, tanggal tidak valid, tanggal ganda, nilai bukan centang, atau tanggal yang sudah punya presensi di aplikasi. |
| Sifat | Semua atau tidak sama sekali, sama seperti impor santri. |

Data master lain diimpor lewat CSV dengan pratinjau yang sama: santri baru, biodata, dan penempatan kelas. Caranya ada di [panduan pengguna](PANDUAN-PENGGUNA.md#46-santri).

## 2. Hasil pemeriksaan sumber santri

[Sumber santri](https://docs.google.com/spreadsheets/d/1pZ03IPp9Ab__3y3254cnwcZSqE-8_kJGqu_TSnv6-bs/edit) memiliki enam tab Angk. dan tiga tab SDN yang terlihat. Rentang A8:CT100 setiap tab diperiksa dengan kriteria seleksi impor: baris bernomor dan bernama, serta kolom pertemuan bernomor atau bertanda titik.

| Tab | Baris santri terdeteksi | Tanda presensi terdeteksi | Tanda di kolom tanpa tanggal |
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

Hitungan ini tidak berarti identitas atau penempatan di aplikasi sudah cocok. Ketiga tab SDN tidak memuat tanggal di baris 10 dan tidak menghasilkan tanda dalam rentang ini. Ini bukan dasar untuk menebak tanggal atau menyatakan tab tersebut kosong.

**Uji pratinjau dengan identitas sintetis** (nama dan penempatan buatan, di database sementara, tanpa menyimpan pertemuan):

| Cakupan | Tanda | Tampil di pratinjau | Tertahan |
|---|---:|---:|---:|
| 1 kelompok `Angk. 1` (6 santri) | 324 | 324 (260 H, 6 A, 42 I, 16 S) | 0 |
| 1 kelompok di setiap tab Angk. | 1.593 | 1.467 | 126 (`Angk.5`, tanggal tak terbaca) |
| Seluruh 21 kelompok tab Angk. (139 identitas) | 6.187 | 5.702 | 485 (4 kelompok `Angk.5`) |

Jenis kehadiran yang tampil di pratinjau sesuai dengan tanda sumber. Uji ini tidak memverifikasi identitas nyata, data di luar rentang, kelompok SDN, atau kebenaran tanggal dan penempatan di sumber.

**Temuan yang harus diselesaikan sebelum impor nyata**
- **`Angk.5`.** Baris 9 memuat header `SEPTEEMBER` (salah ketik) yang tidak dikenali. Akibatnya kolom-kolom itu tidak punya tanggal dan impor kelompok tersebut tertahan. Perbaiki di sumber setelah diverifikasi pengelola. Jangan menyimpulkan bulan dari kolom sebelumnya.
- **Kolom `KLS`.** Kolom ini membagi baris tab Angk. ke beberapa kelas. Impor dijalankan sekali per kelas, dan nama di kolom `KLS` harus sama persis dengan nama kelas di aplikasi.
- **Tab SDN.** Tab ini tidak punya kolom `KLS` dan tidak memuat tanggal. Kelas tujuan dan tanggalnya harus dipastikan pengelola dulu.
- **Nama santri.** Nama harus sama persis dengan data di aplikasi, termasuk ejaan dan spasi. Santri yang pindah kelas harus sudah punya riwayat penempatan yang benar pada tanggal-tanggal sumber.

## 3. Hasil pemeriksaan sumber guru

[Sumber guru](https://docs.google.com/spreadsheets/d/1HOsHqx5ovzJkDlTl83Su9YIo1b90PGtYeCQULOrOGaU/edit) memiliki tab `DES.26` dan `JAM AMAL` yang terlihat, sedangkan tab Januari–November tersembunyi. Pemeriksaan membaca `DES.26!A1:I100`: dua blok lengkap dan sebagian blok ketiga.

- **Template bertanggal.** Contoh `DES.26!A37:H42` memuat tanggal 28–31 dengan kotak centang FALSE, lalu dua baris hari tanpa tanggal yang juga FALSE. Karena FALSE diimpor sebagai **Tidak**, baris template untuk tanggal yang belum terjadi akan tercatat seolah-olah guru tidak hadir. Pastikan hanya tanggal yang benar-benar sudah dicatat yang diimpor.
- **Uji blok `DES.26`** dengan identitas sintetis: nilai FALSE muncul di pratinjau, dan konfirmasi ditolak karena ada baris tanpa tanggal. Tidak ada presensi yang disimpan.
- **Inventaris salinan XLSX** (ekspor 1 Desember): 85 baris berlabel `Nama` di 12 tab bulanan, yaitu JAN 6, FEB 6, MAR 6, APRIL 7, MEI 7, JUNI 7, JULI 7, AGT 7, SEP 7, OKT 9, NOV 8, dan DES 8. Ini jumlah kandidat blok, bukan jumlah guru unik atau catatan valid. Pada salinan ini NOV dan DES terlihat, berbeda dengan metadata online yang dicatat sebelumnya.
- **`JAM AMAL`** adalah jadwal, bukan jam hadir aktual (keputusan pengguna).

Arti H, EV, dan TB sudah ditetapkan di aplikasi (H = hadir, EV = evaluasi, TB = tahsin). Penerimaan resminya masih menunggu TPQ; lihat [analisis presensi](ANALISIS-PRESENSI.md#6-masih-menunggu-penerimaan-resmi-tpq).

## 4. Daftar periksa sebelum mengimpor data nyata

Kerjakan di lingkungan uji terlebih dahulu, lalu di produksi **setelah backup**.

1. **Data master lengkap.** Semua kelas, santri (nama persis sesuai sumber), dan riwayat penempatan kelas pada tanggal-tanggal sumber sudah ada. Begitu juga semua akun guru.
2. **Perbaikan sumber** sudah dilakukan dan diverifikasi pengelola: header `SEPTEEMBER` di `Angk.5`, tanggal tab SDN, dan baris template guru yang belum terjadi.
3. **Per kelas atau per blok guru**, buka pratinjau dan cocokkan dengan sumber:
   - periode dan rentang tanggal;
   - jumlah santri atau hari;
   - jumlah per jenis kehadiran;
   - nama yang tidak cocok.

   Selesaikan semua masalah sebelum konfirmasi.
4. **Jangan mengimpor ke tanggal yang sudah dicatat** lewat aplikasi. Sistem akan menolaknya; putuskan sumber mana yang benar.
5. **Hari libur periode sumber** sudah diisi di menu Semester (libur nasional lewat **Isi libur nasional**, ditambah libur TPQ), dan tidak ada yang bertanda **Berubah menurut SKB**. Impor tidak memeriksa hari libur: tanggal sumber yang jatuh pada hari libur tetap tersimpan seperti kelas pengganti. Namun hari libur menentukan tunggakan dan pembagi persentase presensi guru, sehingga perbandingan di langkah berikutnya bisa meleset bila daftar liburnya belum benar.
6. **Setelah impor**, buka laporan kelas dan rekap guru untuk periode tersebut, lalu bandingkan dengan total di spreadsheet. Perhatikan anomali rumus total di [analisis presensi](ANALISIS-PRESENSI.md#3-anomali-rumus-total-di-spreadsheet-santri).
7. **Catat** siapa yang mengimpor, kapan, berkas dan tab apa, serta hasil perbandingannya. Riwayat Audit mencatat hasil impor sebagai pertemuan terkirim atau presensi guru atas nama admin yang mengimpor, tanpa label khusus "impor". Karena itu, catatan manual ini tetap diperlukan.

Pertemuan hasil impor tidak dapat dihapus, hanya dikoreksi dengan alasan. Karena itu, periksa pratinjau dengan teliti sebelum menekan simpan.
