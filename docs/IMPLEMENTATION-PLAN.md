# Rencana implementasi — frontend lebih dahulu

> Catatan historis: dokumen ini menggambarkan tahap sebelumnya; mode demo telah dihapus dari kode lokal. Lihat status implementasi untuk kondisi terkini.

> Dokumen ini merupakan rencana awal dan beberapa pernyataan status di bawah sudah kedaluwarsa. Untuk implementasi dan pekerjaan yang masih tersisa, gunakan [status implementasi terbaru](STATUS-IMPLEMENTASI.md).

Status: usulan berdasarkan PRD dan permintaan pengguna • 30 November 2026

## Pendekatan

Bangun dan tinjau seluruh alur frontend versi awal dengan data sintetis sebelum menghubungkan backend. Gunakan SvelteKit dan TypeScript yang sudah dipilih, memakai gambar dan prototype yang diberikan sebagai referensi arah visual. Labeli mode demo dengan jelas. Data contoh tidak boleh mengandung data santri/guru nyata; perubahan dalam demo tidak boleh memberi kesan telah disimpan permanen atau dikirim.

Pisahkan penyedia data demo dari tampilan secukupnya agar integrasi berikutnya tidak menuntut penulisan ulang halaman. Tentukan bentuk data dan hasil tindakan berdasarkan PRD, tetapi hindari membuat API lengkap atau abstraksi generik sebelum kebutuhan nyatanya jelas. Tombol yang belum memiliki layanan nyata harus menyatakan status demo secara jelas atau dinonaktifkan dengan penjelasan. Peran demo untuk meninjau tampilan bukan mekanisme keamanan.

## Tahap 1 — Frontend

1. **Fondasi antarmuka:** halaman masuk, kerangka aplikasi, navigasi responsif, identitas visual yang selaras referensi dan pola komponen bersama. Sesi dan akun nyata masih berstatus belum terhubung.
2. **Admin:** dashboard; daftar dan formulir santri, guru dan wali; kelas dan penugasan; tahun ajaran/periode; pengaturan akun; pratinjau impor yang jelas berstatus demo. Data historis dan status kosong dapat ditinjau dengan contoh sintetis.
3. **Guru/wali kelas:** daftar kelas yang ditugaskan; input pertemuan dan presensi; draft dan pengiriman simulasi; riwayat dan laporan per santri/kelas; input dan pratinjau rapor.
4. **Wali santri:** monitoring hanya-baca untuk anak contoh yang terhubung; perkembangan, kehadiran dan rapor yang tersedia sesuai keputusan TPQ.
5. **Laporan dan rapor:** tampilan harian, pekanan, bulanan dan tahunan, filter, rekap serta pratinjau cetak. Nilai, predikat, persetujuan dan ekspor resmi tetap ditandai menunggu aturan atau implementasi. Jangan menyajikan bobot dan ambang prototype sebagai kebijakan resmi.
6. **Pemeriksaan frontend:** navigasi dan keadaan data kosong, panjang, validasi, error, loading, akses per peran demo, desktop dan mobile, keyboard dan kontras. Uji interaksi memakai Agent Browser sesuai AGENTS.md; catat keterbatasan aktual.

Kriteria selesai tahap 1: seluruh halaman dalam lingkup di atas dapat dinavigasi dan alur demo dapat ditinjau tanpa data riil; seluruh tindakan yang tidak terhubung dijelaskan dengan jujur. Tampilan rapor untuk hal yang belum diputuskan bersifat contoh dan tidak menciptakan aturan final.

## Tahap 2 — Backend dan integrasi

1. Selesaikan autentikasi email/kata sandi, bootstrap admin yang aman, pengelolaan/pemulihan akun, sesi dan pembatasan percobaan masuk. Sambungkan frontend login dan uji pendaftaran publik ditolak.
2. Model data PostgreSQL dan migrasi forward-only yang ditinjau; admin mengelola akun dan master data, kelas, periode, riwayat dan penugasan. Tambahkan pengaitan wali-santri yang diverifikasi.
3. Sambungkan form actions dan server load SvelteKit untuk master data, input pembelajaran, laporan dan monitoring. Gunakan server routes saat memang diperlukan, misalnya unduh/ekspor; tidak perlu membuat API terpisah untuk setiap halaman.
4. Terapkan otorisasi server pada setiap operasi dan akses data: admin, guru sesuai penugasan, wali hanya-baca untuk anak yang terhubung. Uji akses langsung termasuk URL, ekspor dan objek yang tidak berhak diakses.
5. Implementasikan rapor, pengesahan dan ekspor setelah aturan resmi dan format dikonfirmasi; pertahankan versi historis dan catat perubahan penting.
6. Verifikasi alur menyeluruh, backup dan restore terisolasi, migrasi, audit, aksesibilitas dan penerimaan pengguna sebelum penggunaan data produksi.

Kriteria selesai tahap 2: perubahan tersimpan dan dapat ditinjau ulang, angka laporan sesuai data sumber dan aturan yang disetujui, akses lintas kelas/anak ditolak di server, rapor dan ekspor sesuai aturan resmi, dan backup dapat dipulihkan. Fitur yang belum disetujui tidak diklaim selesai.

## Keputusan dan ketergantungan

- Aturan resmi komponen/bobot/nilai/predikat dan pengesahan rapor belum diberikan; implementasi perhitungan final dan penerbitan rapor menunggu aturan tersebut.
- Lingkup presensi guru, arti H/EV/TB, pengelolaan akun, pemulihan kata sandi, verifikasi wali-santri, hak koreksi, format ekspor dan hosting masih perlu dikonfirmasi.
- `app/src/lib/server/auth.ts` dan migrasi autentikasi adalah pekerjaan awal, bukan sistem akun lengkap. Pertahankan dan integrasikan kembali pada tahap backend; jangan terapkan migrasi secara otomatis.
- Frontend dengan data demo bukan bukti keamanan, penyimpanan, kinerja, kebenaran laporan atau kesiapan produksi. Backend tetap harus memvalidasi dan mengotorisasi semua operasi.