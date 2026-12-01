# Pemeriksaan sumber impor riwayat

Pemeriksaan baca saja pada 1 Desember 2026. Tidak ada data presensi individu yang disalin ke dokumen ini atau diimpor. Metadata kedua workbook serta header rentang terbatas diperiksa; ini bukan audit seluruh sel atau bukti kesiapan semua data untuk impor.

## Presensi santri

[Sumber presensi santri](https://docs.google.com/spreadsheets/d/1pZ03IPp9Ab__3y3254cnwcZSqE-8_kJGqu_TSnv6-bs/edit) memiliki sembilan tab terlihat: `Angk. 1`–`Angk. 4`, `Angk.5`, `Angk.6`, dan `SDN.1`–`SDN.3`. Metadata juga menunjukkan tab `LAPORAN KBM` tersembunyi, yang tidak diperiksa dalam pembacaan ini.

Header A6:AM10 dari sembilan tab terlihat menunjukkan keterangan A/I/S dan bulan pada baris 9. Pada tab Angk., kolom C berjudul `KLS`, sedangkan ketiga tab SDN langsung menempatkan pertemuan pada kolom C. Tahun 2026 merupakan keputusan pengguna, bukan tahun yang dapat dipastikan dari header yang diperiksa.

- Pada `Angk.5`, header bulan pada baris 9 tertulis `SEPTEEMBER`, bukan `SEPTEMBER`. Parser kini mengosongkan bulan yang tidak dikenali dan menahan impor jika sel presensi terkait tidak memiliki tanggal valid. Pemetaan bulan harus didasarkan pada koreksi yang terverifikasi; jangan menebak atau meneruskan bulan sebelumnya tanpa peringatan.
- Pada `Angk.6`, sejumlah tanggal di baris 10 dalam rentang yang diperiksa kosong. Sel presensi pada kolom tanpa tanggal perlu ditinjau sebelum penyimpanan.
- Pada ketiga tab `SDN`, baris 10 dalam rentang A:AM tidak menampilkan tanggal. Pemetaan riwayat yang memiliki tanda presensi memerlukan tanggal yang diverifikasi terlebih dahulu.
- Nomor pertemuan dan tanggal berbeda antar-tab; nama santri dan penempatan pada tanggal terkait tetap perlu dicocokkan dengan data aplikasi. Sel kosong tidak boleh otomatis diperlakukan sebagai kehadiran.

## Presensi dan jadwal guru

[Sumber presensi guru](https://docs.google.com/spreadsheets/d/1HOsHqx5ovzJkDlTl83Su9YIo1b90PGtYeCQULOrOGaU/edit) dapat dibaca. Metadata menunjukkan `JAM AMAL` dan `DES.26` terlihat; tab bulanan Januari–November tersembunyi. Pemeriksaan baru ini membaca header `DES.26!A1:I8` dan `JAM AMAL!A1:H3`; tidak memeriksa seluruh blok guru atau isi tab tersembunyi.

Header Desember memisahkan H, sesi 1–3, EV, TB dan keterangan. Arti operasional H, EV dan TB belum dipastikan. Pengguna menetapkan jam pada `JAM AMAL` sebagai jadwal, bukan jam hadir aktual; pencocokan identitas dan jadwal historis perlu dilakukan melalui pratinjau.

## Tindak lanjut dan batas

Periksa pratinjau tiap tab dan kelas, validitas tanggal, identitas dan penempatan, lalu cocokkan jumlah catatan dengan sumber sebelum mengonfirmasi impor. Penanda atau tanggal yang bermasalah harus diselesaikan bersama pengelola sumber; jangan memakai total rekap sebagai pengganti pemeriksaan baris. Data sumber dan database operasional belum diubah dalam pemeriksaan ini. Analisis rumus sebelumnya dan keterbatasannya tersedia dalam [analisis presensi](ANALISIS-PRESENSI.md).

Salinan XLSX santri yang diekspor dari sumber berhasil dibuka oleh pembaca arsip aplikasi pada pengujian terisolasi. Pemeriksaan ini memastikan berkas dapat dibaca, bukan bahwa seluruh data dan pemetaan sudah divalidasi atau siap diimpor.
