# Uji penerimaan RJI Smart TPQ

Status: **disiapkan; belum dilaksanakan atau disetujui oleh TPQ**. Dokumen ini memandu pengujian bersama admin, guru dan wali santri; pengujian internal tidak menggantikan hasil penerimaan mereka. Rujukan aturan: [PRD](PRD.md), [status implementasi](STATUS-IMPLEMENTASI.md), [alur pembelajaran](../app/src/lib/server/lessons.integration.test.ts), [alur rapor](../app/src/lib/server/report-cards.integration.test.ts) dan [pengujian impor](../app/src/lib/server/history-import.integration.test.ts).

Perwakilan TPQ akan mengikuti penerimaan melalui lingkungan uji online yang akan disiapkan kemudian, sesuai jawaban pengguna. Pelaksanaan dan keputusan TPQ masih menunggu lingkungan tersebut.

## Persiapan

1. Gunakan lingkungan uji yang terpisah dan target database yang telah diverifikasi. Jangan menjalankan pengujian yang mengubah data pada database operasional. Jangan mereset database atau menghapus volume; ikuti [README](../README.md) untuk persiapan dan backup.
2. Catat versi aplikasi, tanggal, perangkat, browser, URL lingkungan uji, nama pelaksana dan pendamping. Jangan mencatat kata sandi, data pribadi atau isi dokumen riil dalam bukti uji.
3. Siapkan akun sintetis **Admin Uji**, **Guru A**, **Guru B**, **Wali A** dan **Wali B**. Buat **Kelas A**, **Kelas B**, **Santri A** dan **Santri B** dengan NIS uji unik. Tempatkan A di Kelas A dan B di Kelas B; tugaskan Guru A ke Kelas A, Guru B ke Kelas B, Wali A ke Santri A dan Wali B ke Santri B. Gunakan tanggal penempatan yang mendahului pertemuan uji.
4. Admin membuat periode semester dengan tanggal yang mencakup seluruh pertemuan dan tanggal pindah kelas yang akan diuji. Siapkan file CSV/XLSX sintetis dengan struktur yang sesuai, termasuk contoh tanggal kosong dan data duplikat. Jangan gunakan file sumber nyata pada lingkungan uji tanpa prosedur TPQ.
5. Gunakan tabel hasil di bawah: status awal **Belum diuji**; ubah menjadi **Lulus**, **Gagal** atau **Terhalang** setelah pelaksanaan. Catat bukti, pelaksana, tanggal dan masalah. Bila hasil berbeda, jangan menandainya lulus sebelum diuji ulang.

## Skenario

| ID | Pelaksana dan langkah | Hasil yang diharapkan |
|---|---|---|
| U01 | Admin, Guru A dan Wali A masuk memakai akun masing-masing; keluar dan coba buka kembali halaman terlindungi. | Setiap akun masuk ke cakupan yang sesuai; sesi yang telah keluar tidak lagi memberi akses. |
| U02 | Admin membuat kelas, santri, periode, penugasan dan hubungan wali seperti persiapan; buat santri tanpa NIS, ganti ID sementara dengan NIS resmi, lalu coba NIS duplikat. | Data sintetis muncul sesuai penempatan; ID sementara ditandai dan dapat diganti; NIS duplikat ditolak tanpa menimpa data. Riwayat yang sudah tercatat mempertahankan identitas sebelumnya. |
| U03 | Guru A mencoba mengakses kelas atau pertemuan Kelas B; Wali A mencoba mengakses Santri B, rapor dan ekspornya melalui tautan langsung yang tersedia. | Akses lintas cakupan ditolak atau data tidak ditampilkan; tidak ada data pihak lain yang terlihat. |
| U04 | Guru A membuat pertemuan Kelas A, mengisi Hadir tanpa halaman/kelancaran, menyimpan draf lalu mencoba mengirim. | Draf tersimpan; pengiriman yang belum lengkap ditolak dan draf tetap tersedia. Draf tidak masuk ringkasan. |
| U05 | Guru A melengkapi jilid, halaman dan kelancaran lalu mengirim; buka ringkasan dan laporan kelas. | Pertemuan terkirim dihitung. Kehadiran dihitung dari catatan Hadir/Izin/Sakit/Alpa; kelancaran memakai catatan Hadir yang dinilai. Periode kosong menampilkan tanda kosong, bukan persentase palsu. |
| U06 | Guru A mengoreksi pertemuan terkirim dengan alasan minimal tiga karakter; Admin membuka audit. Guru B dan Wali A mencoba mengoreksi pertemuan itu. | Koreksi sah memperbarui laporan berjalan dan tercatat dalam audit; pengguna yang tidak berhak ditolak. |
| U07 | Admin memindahkan Santri A dari Kelas A ke Kelas B pada tanggal di tengah periode. Guru B mencatat pertemuan baru setelah pindah; bandingkan riwayat sebelum dan sesudah. | Riwayat sebelum pindah tetap berada pada kelas lama; pertemuan baru berada pada kelas baru. |
| U08 | Guru B membuat rapor Santri A, mencoba mengajukan dengan nilai belum lengkap, lalu mengisi 17 komponen masing-masing 86 dan mengajukan. | Pengajuan tidak lengkap ditolak; nilai lengkap menghasilkan rata-rata 86,0 dan predikat A. Wali belum melihat rapor sebelum disahkan. |
| U09 | Admin mengembalikan rapor dengan alasan; Guru B mengajukan kembali, Admin mengesahkan, lalu Wali A membukanya. | Status mengikuti alur; Wali A dapat melihat rapor yang disahkan. Kehadiran mencakup catatan Santri A pada kedua kelas dalam periode tersebut dan ditampilkan terpisah dari nilai. |
| U10 | Setelah pengesahan, koreksi presensi pertemuan dan, jika masih memakai ID sementara, ganti dengan NIS resmi. Periksa rapor lama, buat revisi, lalu sahkan revisi. | Laporan berjalan berubah; rapor lama tetap mempertahankan snapshot dan identitas lama. Revisi menggunakan NIS resmi terkini jika tersedia, menjadi versi baru dan rapor yang terlihat wali mengikuti status pengesahan. |
| U11 | Admin atau guru yang berhak membuka laporan kelas dan mengunduh CSV/Excel serta cetak/simpan PDF. Wali membuka ekspor perkembangan anak dan cetak rapor yang disahkan. | Cakupan, tanggal, jumlah, nilai dan status sesuai layar; PDF dan Excel dapat dibuka, terbaca pada desktop dan ponsel, dan teks Arab tidak rusak. Akses langsung pengguna lain ditolak. |
| U12 | Admin mempratinjau CSV master serta XLSX riwayat santri dan guru sintetis; uji data dengan tanggal kosong atau duplikat dan coba konfirmasi. | Masalah terlihat dan data bermasalah tidak disimpan. Titik berarti Hadir, sel presensi kosong tidak ditebak; capaian impor presensi santri dapat kosong. Jadwal `JAM AMAL` tersimpan terpisah dari jam aktual. |
| U13 | Periksa kolom dan tombol utama pada lebar ponsel serta desktop; gunakan keyboard pada formulir dan tabel yang dapat digulir. | Isi terbaca, kontrol dapat dijangkau dan dipakai; catat perangkat atau interaksi yang gagal. |

Aturan rapor di U08–U10 adalah aturan awal yang disetujui: 17 komponen berbobot sama, rata-rata dibulatkan satu desimal sebelum predikat A ≥86, B ≥71, C ≥60, D <60. Definisi dan format resmi tetap perlu diterima oleh TPQ. Arti H, EV, TB dan kotak belum diisi belum dipastikan; jangan menganggapnya penilaian resmi. Lihat [analisis sumber impor](ANALISIS-PEMETAAN-IMPOR.md).

## Catatan pelaksanaan

### Pemeriksaan internal melalui HTTP

Pada 1 Desember 2026, server build lokal dan PostgreSQL sementara diuji dengan akun, kelas dan santri sintetis. Admin, dua guru dan satu wali berhasil masuk; pengiriman pertemuan yang tidak lengkap ditolak, sedangkan pertemuan lengkap tercatat pada laporan. Guru di kelas lain dan wali ditolak saat mengakses laporan kelas, CSV dan Excel. Isi CSV dan Excel memuat santri serta kehadiran yang diuji; wali melihat riwayat anak terkait dan tidak mendapatkan riwayat anak lain. Setelah keluar, akses sesi guru ditolak. Database dan server uji dihentikan setelah pemeriksaan.

Ini hanya pemeriksaan internal pada jalur HTTP untuk sebagian U01, U03, U04, U05 dan U11. Formulir, tata letak, navigasi dan hasil cetak tidak diperiksa pada pelaksanaan ini karena `agent-browser` tidak tersedia. Status penerimaan TPQ di bawah tetap belum diuji.

Pemeriksaan internal tambahan pada database sementara untuk master, pembelajaran, rapor, perhitungan nilai dan impor guru menghasilkan 12 tes lulus dan 1 dilewati (tes yang memerlukan workbook guru). Pengujian ini mencakup sebagian perilaku koreksi, perpindahan, pengesahan dan revisi, tetapi tidak menyatakan skenario UAT sudah dilaksanakan oleh TPQ.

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

**Keputusan TPQ:** Belum diberikan. Catat keputusan, penanggung jawab, tanggal, masalah yang belum selesai dan pengujian ulang sebelum menyatakan penerimaan.

**VPS dan backup:** penerimaan alur di atas belum membuktikan kesiapan produksi. VPS dan domain tersedia menurut pengguna, tetapi konfigurasinya ditunda hingga integrasi auto-deploy GitHub. Setelah target dan lokasi backup terpisah ditetapkan, operator perlu menguji HTTPS, akses, backup dan pemulihan terisolasi pada lingkungan tersebut sesuai [README](../README.md); jadwal, retensi, penanggung jawab dan target pemulihan masih harus ditetapkan.
