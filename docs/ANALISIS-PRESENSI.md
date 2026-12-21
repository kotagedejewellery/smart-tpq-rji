# Analisis spreadsheet presensi

Diperbarui 21 Desember 2026.

Pemeriksaan sumber: 30 November 2026, baca saja. Tidak ada nama atau data presensi individu yang disalin ke dokumen ini.

Dokumen ini berisi dua hal:
- **Analisis spreadsheet sumber** (bagian 1–4): rujukan saat mengimpor riwayat lama. Isinya tidak berubah dari pemeriksaan 30 November.
- **Aturan yang kini berlaku di aplikasi** dan hal yang masih menunggu penerimaan resmi TPQ (bagian 5–6).

Hasil impor dan bukti pengujian ada di [status implementasi](STATUS-IMPLEMENTASI.md), pemetaan impor di [analisis pemetaan impor](ANALISIS-PEMETAAN-IMPOR.md), dan aturan bisnis lengkap di [PRD](PRD.md).

## 1. Sumber dan cakupan pemeriksaan

- **[Presensi santri](https://docs.google.com/spreadsheets/d/1pZ03IPp9Ab__3y3254cnwcZSqE-8_kJGqu_TSnv6-bs/edit).** Yang diperiksa adalah metadata dan baris 5–100 pada sembilan tab `Angk. 1`–`Angk.6` dan `SDN.1`–`SDN.3`, termasuk sel rumus rekap. Tidak semua sel sampai akhir grid diaudit, begitu pula kolom atau baris tersembunyi.
- **[Presensi guru](https://docs.google.com/spreadsheets/d/1HOsHqx5ovzJkDlTl83Su9YIo1b90PGtYeCQULOrOGaU/edit).** Pada pemeriksaan 30 November, permintaan metadata menghasilkan 404, sehingga analisis memakai salinan Excel dari pengguna. Versi lama dokumen ini menulis ID spreadsheet tanpa huruf `z` (`…5ovJk…`), berbeda dari ID di PRD dan dokumen lain (`…5ovzJk…`); salah ketik ini mungkin penyebab 404 tersebut. Kesesuaian salinan Excel dengan versi online belum diverifikasi.

## 2. Presensi santri

Di `Angk. 1`, sel A6 menjelaskan kodenya: A = Alpa, I = Izin, S = Sakit. Baris 8–10 berisi identitas kolom pertemuan, bulan, dan tanggal. Rumus per santri di baris 11:

| Sel | Rumus | Arti |
|---|---|---|
| BY11 | `=COUNTIF(D11:BX11; "A")` | Jumlah Alpa |
| BZ11 | `=COUNTIF(D11:BX11; "I")` | Jumlah Izin |
| CA11 | `=COUNTIF(D11:BX11; "S")` | Jumlah Sakit |
| CB11 | `=COUNTIF(D11:BX11;".")` | Jumlah tanda titik, ditampilkan sebagai total kehadiran |

- **Titik dihitung sebagai hadir.** Sel kosong tidak cocok dengan keempat kriteria itu, sehingga tidak dihitung hadir, izin, sakit, maupun alpa.
- **Rekap per pertemuan.** `Angk. 1!D38` berisi `=COUNTIF(D11:D37;".")`, yang menghitung titik dalam satu kolom.
- **Tab lain.** Rumus serupa ada di `Angk. 2`–`Angk.6`, dengan rentang kolom `D:BT`, `D:BU`, `D:BW`, `D:CO`, dan `D:BU`. Kolom dan tanggal harus dibaca dari tab masing-masing.
- **`SDN.1`–`SDN.3`.** Di bagian total ada rumus per kolom yang menghitung titik. Baris contoh 11–20 tidak berisi rumus rekap per santri, tetapi ini tidak membuktikan tab tersebut tidak punya rumus lain.
- **Persentase.** Pada rentang yang diperiksa tidak ditemukan rumus persentase kehadiran.

## 3. Anomali rumus total di spreadsheet santri

Rumus total di sebagian tab tidak mencakup semua baris yang berisi rumus individual:

| Tab | Bukti |
|---|---|
| Angk. 1 | Rumus individual di baris 11–37, tetapi `CB38 = SUM(CB8:CB32)`; baris 33–37 tidak ikut dijumlah. |
| Angk. 4 | Rumus individual Alpa di baris 11–38, tetapi `BX39 = SUM(BX19:BX38)`; `CA36` dan `CA37` kosong di kolom total kehadiran. |
| Angk.5 | Rumus individual di baris 11–38, tetapi `CS39 = SUM(CS21:CS38)`. |
| Angk.6 | Rumus individual di baris 11–34, tetapi `BY35 = SUM(BY21:BY34)`. |

Ini perbedaan cakupan rumus; penyebab dan maksudnya belum diketahui. Aplikasi tidak memakai total agregat spreadsheet. Saat impor, sistem membaca tanda per santri per tanggal, sehingga anomali ini tidak terbawa. Spreadsheet sumber tidak boleh diubah.

## 4. Presensi guru dan jam amal (salinan Excel)

Salinan berisi 12 tab: `JAM AMAL` dan 11 tab bulanan Januari–November 2026. `JAM AMAL` dan `NOV.26` terlihat, sedangkan tab bulanan lainnya tersembunyi. Struktur dan seluruh sel rumus dibaca dari XML workbook, termasuk rumus bersama, tanpa membuka atau mengubah file. Angka hasil cache tidak dihitung ulang.

**Rekap bulanan (`NOV.26`).** Kolom C = `H`, D–F = sesi 1–3, G = `EV`, H = `TB`, I = `KETERANGAN`.
- `I15 = COUNTIF(D9:H14,TRUE)` menghitung semua centang sesi 1–3, EV, dan TB dalam satu blok pekan.
- `I22`, `I29`, `I36`, dan `I43` memakai pola yang sama. `I44 = SUM(I9:I43)` adalah total bulan.
- `I45 = COUNTIF(C9:C42,TRUE)` menghitung centang H secara terpisah.

Tidak ditemukan pembagian, persentase, rata-rata, atau perkalian di tab bulanan. Nilai FALSE dan sel kosong tidak ikut dihitung.

**Jam amal (`JAM AMAL`).** Kolom C, D, E = Datang, Pulang, Jam/Hari.
- `E5 = IF(D5>C5,D5-C5,D5-C5+1)` menambah satu hari bila jam pulang tidak lebih besar dari jam datang. Akibatnya, jam yang sama menghasilkan 24 jam.
- `E11 = AVERAGE(E5:E10)`, `E12 = SUM(E5:E10)`, dan `E13 = E12*4`. Faktor 4 adalah asumsi spreadsheet, bukan hitungan kalender bulan.

## 5. Aturan yang kini berlaku di aplikasi

Aturan di bawah sudah diputuskan pengguna selama pengembangan (1–21 Desember 2026) dan diterapkan di kode. Penerimaan resminya oleh TPQ masih terbuka (bagian 6).

### Presensi santri

| Hal | Aturan di aplikasi | Hubungan dengan spreadsheet |
|---|---|---|
| Kode kehadiran | Hadir / Izin / Sakit / Alpa, wajib dipilih per santri per pertemuan. | Sama dengan titik / I / S / A. |
| Persentase kehadiran | Hadir ÷ (Hadir + Izin + Sakit + Alpa), dibulatkan ke bilangan bulat. | Spreadsheet tidak punya rumus persentase; ini aturan baru. |
| Draf | Tidak dihitung; hanya pertemuan terkirim yang masuk hitungan. | Tidak ada padanan. |
| Hari libur | Tidak dihitung sebagai tunggakan. Kelas pengganti tetap dapat dicatat. Libur nasional dan cuti bersama diambil dari daftar resmi SKB di aplikasi lalu ditinjau admin. Bila SKB direvisi, hari libur yang tidak lagi cocok diberi tanda "Berubah menurut SKB" agar admin memperbaikinya; data tidak diubah otomatis. | Tidak ada padanan. |
| Penanda "perlu perhatian" (Rekap TPQ) | Kehadiran di bawah 70% (minimal 3 catatan), atau alpa 3 kali atau lebih dalam rentang rekap. Di dasbor ada juga penanda alpa 3 pertemuan berturut-turut. | Tidak ada padanan. |
| Impor riwayat | Titik = hadir. Sel kosong tidak ditebak. Tahun sumber 2026. Hanya tab `Angk.1–6` dan `SDN.1–3`. Semua melalui pratinjau. | Mengikuti rumus `COUNTIF` di atas. |

### Presensi guru

| Hal | Aturan di aplikasi | Hubungan dengan spreadsheet |
|---|---|---|
| Arti kode | **H** = hadir, **Sesi 1–3** = sesi mengajar, **EV** = evaluasi, **TB** = tahsin. Legendanya tampil di layar. | Ditetapkan pengguna 18 Desember 2026. |
| Jam mengajar per hari | Jumlah centang Sesi 1–3 + EV + TB; H tidak dihitung sebagai jam. | Sama dengan `COUNTIF(D:H,TRUE)`. |
| Kehadiran | Jumlah hari dengan centang H. | Sama dengan `COUNTIF(C,TRUE)`. |
| Persentase kehadiran | Hari H ÷ hari mengajar terjadwal di Jadwal KBM, di luar hari libur. Hari libur yang salah tanggal mengubah pembaginya, sehingga tanda "Berubah menurut SKB" perlu ditindaklanjuti sebelum rekap bulanan dipakai. | Spreadsheet tidak punya; aturan baru. |
| Isian belum dicatat | Admin memilih Ya / Tidak / Belum dicatat. Hanya "Ya" yang dihitung. | Sama: hanya TRUE yang dihitung. |
| Siapa mengisi | Guru mengisi sendiri untuk hari ini; admin mengoreksi tanggal mana pun. Jam datang dan pulang aktual (opsional) hanya diisi admin. | Tidak ada padanan. |
| Jam amal | **Jadwal tetap** per hari (Senin–Sabtu) yang diatur admin, bukan jam aktual. | Sama dengan tab `JAM AMAL`. |
| Hitungan jam amal | Selisih dalam menit. Bila melewati tengah malam, jam pulang dihitung hari berikutnya. Jam datang = pulang, kosong, atau tidak valid ditolak. Ditampilkan rata-rata per hari, total per pekan, dan per bulan (per pekan × 4). | Mengikuti `E5`, kecuali jam sama ditolak, bukan dihitung 24 jam. |
| Impor riwayat guru | Blok bulanan (`NOV.26` dan sejenisnya) dan blok jadwal `JAM AMAL`, melalui pratinjau. Tanggal kosong pada blok bulanan mencegah konfirmasi. | — |

## 6. Masih menunggu penerimaan resmi TPQ

Hal berikut tercatat juga di [PRD bagian 11](PRD.md#11-keputusan):

1. **Arti H/EV/TB dan perlakuan centang yang belum diisi.** Aplikasi memakai arti di bagian 5, dan isian yang belum dicatat tidak dihitung. Keduanya perlu disetujui resmi oleh pengelola TPQ.
2. **Definisi kehadiran santri dan ambang 70%.** Perlu diputuskan apakah rumus Hadir ÷ semua catatan diterima, dan apakah 70% hanya penanda "perlu perhatian" atau juga target resmi.
3. **Anomali rumus total** di bagian 3. Pengelola perlu memastikan apakah baris yang tidak tercakup memang seharusnya masuk, terutama bila total lama akan dibandingkan dengan rekap aplikasi.
4. **Kelengkapan data impor nyata.** Pemetaan tanggal, sel kosong, tanda tanpa tanggal, dan identitas santri/guru harus diperiksa manusia lewat pratinjau sebelum disimpan. Lihat [pemeriksaan sumber impor](ANALISIS-SUMBER-IMPOR.md).
