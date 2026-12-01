# Analisis spreadsheet presensi

> Analisis di bawah merekam pemeriksaan awal. Spreadsheet guru kini dapat dibaca dan sebagian contoh telah diuji pada database terisolasi; akses awal yang gagal bukan kondisi terkini. Jadwal JAM AMAL telah diputuskan sebagai jadwal, bukan jam aktual. Lihat [status implementasi terbaru](STATUS-IMPLEMENTASI.md) untuk hasil dan keterbatasan terkini.

Tanggal pemeriksaan: 30 November 2026. Pemeriksaan bersifat baca saja; tidak ada nama atau data presensi individu yang disalin ke dokumen ini.

## Sumber dan cakupan

- [Presensi santri](https://docs.google.com/spreadsheets/d/1pZ03IPp9Ab__3y3254cnwcZSqE-8_kJGqu_TSnv6-bs/edit): metadata dan rentang baris 5–100 pada sembilan tab `Angk. 1`–`Angk.6` dan `SDN.1`–`SDN.3` diperiksa, termasuk sel rumus rekap. Tidak dilakukan audit semua sel hingga akhir grid atau seluruh kolom tersembunyi. Metadata menunjukkan sembilan tab tersebut; status tersembunyi pada tingkat baris/kolom tidak diaudit.
- [Presensi guru](https://docs.google.com/spreadsheets/d/1HOsHqx5ovJkDlTl83Su9YIo1b90PGtYeCQULOrOGaU/edit): permintaan metadata Google Sheets pada pemeriksaan ini menghasilkan 404 `NOT_FOUND`; halaman tidak dapat dibuka melalui web. Analisis berikutnya menggunakan salinan Excel yang diberikan pengguna; kesesuaiannya dengan versi online saat ini belum diverifikasi.

## Hasil presensi santri yang terverifikasi

Di `Angk. 1`, sel A6 menjelaskan A = Alpa, I = Izin, S = Sakit. Baris 8–10 berisi identitas kolom pertemuan, bulan dan tanggal. Rumus per santri di baris 11:

| Sel | Rumus | Arti |
|---|---|---|
| BY11 | `=COUNTIF(D11:BX11; "A")` | Jumlah Alpa |
| BZ11 | `=COUNTIF(D11:BX11; "I")` | Jumlah Izin |
| CA11 | `=COUNTIF(D11:BX11; "S")` | Jumlah Sakit |
| CB11 | `=COUNTIF(D11:BX11;".")` | Jumlah tanda titik, ditampilkan sebagai total kehadiran |

Titik dihitung sebagai hadir oleh rumus tersebut. Sel kosong tidak cocok dengan salah satu dari empat kriteria itu; karenanya tidak otomatis dihitung hadir, izin, sakit atau alpa. Pada contoh rekap per pertemuan, `Angk. 1!D38` berisi `=COUNTIF(D11:D37;".")` yang menghitung titik di satu kolom. Rumus individu sejenis ditemukan pada `Angk. 2`–`Angk.6`; rentangnya berbeda: `D:BT`, `D:BU`, `D:BW`, `D:CO`, dan `D:BU` berturut-turut. Kolom dan tanggal harus dibaca dari tab masing-masing, bukan diasumsikan sama.

Pada `SDN.1`–`SDN.3` terdapat rumus per kolom di bagian total yang menghitung titik. Baris contoh 11–20 tidak menampilkan rumus rekap per santri; ini tidak membuktikan bahwa seluruh tab tidak memiliki rumus lain.

## Anomali yang memerlukan verifikasi

Rumus total di bawah sebagian tab tampak tidak mencakup seluruh baris dengan rumus individual:

| Tab | Bukti |
|---|---|
| Angk. 1 | Rumus individual ada pada baris 11–37, tetapi `CB38 = SUM(CB8:CB32)`, sehingga baris 33–37 tidak termasuk dalam jumlah tersebut. |
| Angk. 4 | Rumus individual Alpa ada pada baris 11–38, tetapi `BX39 = SUM(BX19:BX38)`; `CA36` dan `CA37` kosong pada kolom total kehadiran. |
| Angk.5 | Rumus individual ada pada baris 11–38, tetapi `CS39 = SUM(CS21:CS38)`. |
| Angk.6 | Rumus individual ada pada baris 11–34, tetapi `BY35 = SUM(BY21:BY34)`. |

Ini adalah perbedaan cakupan rumus, bukan bukti bahwa penyebab atau maksudnya telah diketahui. Pengelola perlu memeriksa apakah baris yang tidak tercakup memang seharusnya masuk. Jangan mengubah spreadsheet sumber atau menyalin total agregat tanpa verifikasi.

## Hal yang belum dipastikan

- Dalam rentang presensi dan rekap yang diperiksa pada baris 11–100 dari sembilan tab, tidak ditemukan rumus persentase kehadiran. Ini tidak membuktikan rumus tersebut tidak ada di bagian lain, file lain, atau kolom tersembunyi. Penyebut, perlakuan data kosong dan pembulatan untuk persentase resmi perlu dikonfirmasi.
- Usulan sementara pada PRD, yaitu hadir dibagi jumlah catatan Hadir + Izin + Sakit + Alpa, bukan rumus resmi yang terverifikasi dari spreadsheet. Jangan menyamakannya dengan jumlah semua kolom jadwal yang tersedia.
- Tanda titik pada lembar santri sudah terverifikasi sebagai kriteria hitung hadir, tetapi pemetaan tanggal, sel kosong, dan identitas saat impor tetap perlu pratinjau dan pemeriksaan manusia.
- Spreadsheet presensi yang bisa diperiksa menunjukkan hitungan kehadiran; area tersebut tidak membuktikan aturan bobot nilai, predikat, pembulatan atau pengesahan rapor.
- Arti operasional H, EV, TB, jam amal sebagai jadwal atau realisasi, dan perlakuan kotak belum tercentang tetap memerlukan konfirmasi TPQ. Rumus memberi tahu apa yang dihitung, bukan makna kebijakannya.

## Analisis salinan presensi guru

Salinan memiliki 12 tab: `JAM AMAL` dan 11 tab bulanan Januari?November 2026; `JAM AMAL` dan `NOV.26` terlihat, tab bulanan lainnya berstatus tersembunyi. Audit membaca struktur dan seluruh sel rumus pada XML workbook, termasuk rumus bersama (shared formula), tanpa membuka atau mengubah file di Excel. Angka hasil cache belum dihitung ulang atau diverifikasi melalui aplikasi spreadsheet.

### Rekap kehadiran dan kegiatan

Pada `NOV.26`, kolom C berjudul `H`, kolom D?F berjudul sesi 1?3, kolom G `EV`, kolom H `TB` dan I `KETERANGAN`. Contoh rumus:

- `I15 = COUNTIF(D9:H14,TRUE)` menghitung semua nilai logis TRUE di rentang D9:H14: mencakup sesi 1?3, EV, dan TB secara bersama. Ini adalah jumlah tanda TRUE, bukan otomatis jumlah hari hadir atau jam kerja.
- `I22`, `I29`, `I36`, dan `I43` menggunakan pola yang sama untuk blok berikutnya. `I44 = SUM(I9:I43)` menjumlah nilai dalam kolom rekap tersebut.
- `I45 = COUNTIF(C9:C42,TRUE)` menghitung nilai logis TRUE di kolom H secara terpisah. Baris subtotal kosong pada kolom C tidak dihitung.

Pola yang sama ditemukan dalam tab bulanan lain; rentang baris dapat berbeda menurut blok. Nilai FALSE dan sel kosong tidak termasuk perhitungan TRUE tersebut, tetapi tidak boleh langsung disamakan dengan absen tanpa kebijakan TPQ. Rumus tidak menunjukkan bahwa satu centang bernilai satu jam, bahwa EV/TB adalah kehadiran, atau bahwa data belum dicentang adalah alpa. Tidak ditemukan operator pembagian, persentase, rata-rata, atau perkalian pada teks rumus di tab bulanan; kesimpulan ini tidak menutup kemungkinan hitungan manual, rumus di sumber lain, atau perbedaan pada dokumen online.

### Jam amal

Pada `JAM AMAL`, `C4`, `D4`, `E4` berturut-turut berlabel Datang, Pulang dan Jam/Hari. Contoh `E5 = IF(D5>C5,D5-C5,D5-C5+1)` menghitung selisih waktu dan menambahkan satu hari bila jam pulang tidak lebih besar dari jam datang. `E11 = AVERAGE(E5:E10)`, `E12 = SUM(E5:E10)`, dan `E13 = E12*4`; blok lain mengikuti pola serupa. Angka waktu pada Excel adalah pecahan hari, sehingga penampilan durasi bergantung pada format sel. Faktor empat adalah rumus di snapshot, bukan bukti perhitungan berdasarkan kalender bulan aktual.

Kasus jam datang sama dengan jam pulang menghasilkan 24 jam dengan rumus tersebut; data kosong dan perjalanan melewati tengah malam perlu diuji dan diatur secara eksplisit sebelum digunakan sebagai perhitungan produksi. Belum dapat dipastikan apakah jam yang dicatat adalah jadwal atau realisasi. Tidak ditemukan aturan bobot nilai, predikat atau pengesahan rapor dalam pemeriksaan rumus ini.

## Keputusan untuk persiapan implementasi

Pengguna menyetujui penolakan jam datang dan pulang yang sama. Fungsi persiapan menghitung selisih dalam menit, mengikuti pola melewati tengah malam pada spreadsheet; waktu yang sama, kosong, atau tidak valid menghasilkan penolakan. Fungsi ini belum terhubung ke formulir atau penyimpanan.

Sebagai usulan untuk kode yang belum dipahami, setiap centang sesi 1?3, EV, dan TB dihitung satu dalam jumlah kegiatan; H tetap dihitung terpisah. Ini mengikuti penghitungan spreadsheet dan tidak menetapkan arti H/EV/TB, nilai rapor, atau bobot evaluasi kinerja.