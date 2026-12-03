# Proposal interaksi dan feedback RJI Smart TPQ

Tanggal: 3 Desember 2026. Status: disetujui dan diimplementasikan. Hasil serta batas pengujian: [Validasi interaksi dan feedback](VALIDASI-INTERAKSI-FEEDBACK-UX.md). Catatan audit awal di bawah dipertahankan sebagai acuan.

## Kesimpulan

Sistem sudah memiliki feedback dan perlindungan interaksi. Kebutuhan berikutnya adalah menyamakan kualitasnya antarmodul: aksi berisiko memiliki konteks sebelum dijalankan, hasil simpan menyebut objeknya, kesalahan menunjukkan langkah pemulihan, dan draft tidak hilang selama proses.

Audit membaca implementasi seluruh menu `/akses` untuk admin/guru/wali, login/logout, halaman laporan kelas, perkembangan santri, rapor cetak, handler mutasi, serta pola validasi server. Graphify dipakai untuk pemetaan awal; state interaksi ditelusuri dari source karena graph belum menjelaskan urutan UI. Impeccable detector tidak menemukan temuan mekanis pada source yang dipindai. Tidak ada skor visual/performa atau klaim lulus skenario baru: audit ini berbasis source dan bukti tes sebelumnya, bukan pengujian browser ulang atau database produksi.

## Yang sudah tersedia

- Dialog bersama dengan fokus awal aman, keyboard, pengembalian fokus, dan perlindungan draft; dipakai untuk logout, cabut akses, perubahan status akun, pengesahan rapor, koreksi pembelajaran, dan pergantian konteks berisi draft.
- Status proses, pencegahan submit ganda pada banyak aksi, serta pesan sukses/gagal untuk master data, pembelajaran, rapor, presensi, dan impor.
- Feedback master data memiliki target form serta perpindahan fokus. Login memiliki validasi field, status jaringan/429/5xx, dan pemulihan saat navigasi gagal.
- Preview impor, daftar isu, indikator data kosong sesuai role, retry pemuatan dashboard, dan keterangan hasil lama ketika pemuatan laporan gagal.
- Server memvalidasi permission, aturan data, dan konflik versi. UI tidak boleh menggantikan validasi server.
- Tidak ditemukan fitur hapus permanen santri/kelas/rapor. Endpoint DELETE yang tersedia mencabut hubungan akses guru–kelas atau wali–santri. Penonaktifan santri/akun berbeda dari penghapusan data.

## Temuan dan prioritas

### P1 — Lindungi input selama request dan sediakan pemulihan yang aman

1. **Kontrol impor CSV tetap dapat diubah ketika submit berlangsung.** Tombol impor dinonaktifkan, tetapi input file dan tanggal di section `student-csv` tidak mengikuti `busy`. `selectImport` dapat mengganti isi pratinjau saat request lama berjalan, sementara jalur sukses `submitImport` kemudian mengosongkan input/pratinjau. Ini risiko isian baru di form terhapus, bukan bukti data server terhapus. Kunci kontrol konteks impor selama request, sebagaimana impor XLSX lainnya, dan uji perubahan file/tanggal saat pending.

   Bukti: `app/src/routes/akses/+page.svelte`, `selectImport`, `submitImport`, section `student-csv` (sekitar baris 151–174 dan 747).

2. **Pemulihan request dan sesi belum konsisten.** Batas waktu eksplisit baru ada pada logout. `readJson` meratakan kegagalan ke pesan yang menyebut konfigurasi database; banyak mutasi hanya menampilkan pesan error tanpa membedakan sesi berakhir, akses ditolak, konflik versi, dan koneksi bermasalah. Request yang menggantung membuat state busy tetap aktif. Proposal: penanganan status yang konsisten, batas waktu sesuai jenis operasi, serta langkah pemulihan yang jelas. Timeout mutasi harus disebut “hasil belum dapat dipastikan”; jangan otomatis mengirim ulang operasi create/impor/reset password. Periksa status tersimpan bila memungkinkan sebelum pengguna mencoba lagi.

   Bukti: `readJson` sekitar baris 146, `write` 353, `lessonRequest` 410, `saveTeacherAttendance` 587, `signIn` pada halaman login. Server sudah mengembalikan konflik versi di `lib/server/lessons.ts` dan `report-cards.ts`.

### P2 — Lengkapi konfirmasi, validasi, dan hasil aksi

3. **Konfirmasi aksi berdampak besar belum merata.** Reset kata sandi admin dan pindah kelas langsung memanggil `write`; kirim pertemuan serta ajukan/kembalikan/buat revisi rapor tidak memiliki tahap ringkasan konfirmasi seperti pengesahan rapor. Teks dampak sebagian sudah tersedia di halaman. Ini usulan penguatan UX, bukan klaim endpoint tidak aman. Gunakan dialog bersama untuk memastikan nama akun/santri, kelas/periode/tanggal, dan akibat tindakan sebelum aksi. Pertahankan kebijakan dan permission existing.

   Bukti: `resetPassword` 383, `changeStudent` 378, `saveLesson` 445, `actOnCard` 642. Reset password mengakhiri sesi target pada `lib/server/accounts.ts::resetAccountPassword`.

4. **Pesan sukses master data terlalu umum dan warning tercampur dengan error.** `write` menampilkan “Data tersimpan.” untuk membuat kelas, akun, mengubah santri, memindahkan kelas, maupun reset kata sandi. Jika simpan berhasil tetapi refresh gagal, state berubah menjadi error. Proposal: pesan spesifik objek/aksi dan state warning terpisah: “Santri berhasil dipindahkan. Daftar belum diperbarui.” dengan aksi “Muat ulang daftar”, bukan “Simpan lagi”.

   Bukti: `write` 353–376, `unlink` 469, `setStatus` 481, `saveTeacherAttendance` 587, `saveCard` 632.

5. **Validasi akademik belum menunjukkan field/baris yang perlu diperbaiki.** Pesan server pembelajaran seperti “Lengkapi kehadiran dan capaian santri yang hadir” tidak menyebut santri atau kolom. Input sudah memiliki label, tetapi belum memiliki error per field dan hubungan `aria-describedby`/`aria-invalid`. Feedback akademik juga tidak memakai pemindahan fokus seperti master data. Proposal: tandai baris/komponen bermasalah, tampilkan ringkasan dengan tautan ke field, fokus pada error pertama, dan tetap izinkan penyimpanan draft parsial sesuai aturan existing.

   Bukti: `lib/server/lessons.ts::parseEntries`, section pembelajaran sekitar 802–810, `focusActionFeedback` 55; `lib/report-scoring.ts` dan form rapor untuk komponen nilai.

6. **Feedback impor belum membedakan gagal, sukses, dan informasi.** Tiga jenis impor memakai `import-feedback` dengan `role="status"` dan tampilan yang sama, termasuk saat gagal. Proposal: error menggunakan alert dan petunjuk perbaikan; sukses menyebut jumlah serta cakupan; preview tetap dipertahankan jika kegagalan tidak membuatnya tidak valid. Ringkasan final impor disediakan dalam preview, tanpa menumpuk checkbox dan popup yang mengulang informasi identik.

   Bukti: `runHistory` 76, `runTeacherHistory` 119, `submitImport` 158; `.import-feedback` dalam `app/src/app.css`.

7. **Unduhan dan halaman error belum memiliki pemulihan yang seragam.** CSV/Excel berupa link langsung ke endpoint. Pada kegagalan, tidak ada feedback inline dari UI asal; halaman laporan memakai server error dan tidak memiliki `+error.svelte` khusus aplikasi. Proposal: status persiapan unduhan, error dan retry yang jelas, serta halaman 403/404/5xx dengan aksi yang tepat. Untuk PDF, jelaskan bahwa tombol membuka dialog cetak browser. Jangan mengklaim file berhasil disimpan ke perangkat karena aplikasi tidak dapat memastikan hasil dialog OS.

   Bukti: link export di section laporan/riwayat `/akses`; `laporan-kelas/+page.svelte`, `perkembangan/[id]/+page.svelte`, `rapor/[id]/+page.svelte` dan load server-nya.

8. **Pesan simpan lama dapat tetap muncul setelah pengguna mengedit lagi.** Event input mengubah flag dirty, sementara pesan sukses sebelumnya tetap tersimpan. Proposal: ketika edit baru dimulai, hapus pesan sukses aktif atau tampilkan sebagai riwayat “Terakhir disimpan …”, dengan status utama “Perubahan belum disimpan”. Jangan menampilkan status sukses seolah perubahan terbaru sudah tersimpan.

   Bukti: `protectForm`, `actionFeedback`, event input fieldset pembelajaran, serta state `lessonMessage`/`cardMessage`.

## Matriks cakupan

| Menu/alur | Role | Penyesuaian utama |
|---|---|---|
| Login, logout | Semua | Pertahankan UX existing; samakan batas waktu dan pesan sesi/jaringan |
| Dashboard | Semua | Pertahankan retry dan hasil lama; samakan klasifikasi error |
| Daftar santri, riwayat | Semua sesuai akses | Feedback pemuatan/ekspor; tindakan pemulihan saat gagal |
| Kelas | Admin menambah; guru membaca | Pesan sukses menyebut kelas; validasi dan status proses jelas |
| Kelola santri | Admin | Konfirmasi pindah/nonaktif sesuai dampak; pesan spesifik; input impor terkunci saat pending |
| Periode Semester | Admin | Validasi rentang tanggal; jelaskan penolakan periode yang sudah digunakan |
| Akun dan Akses | Admin | Konfirmasi reset sandi, pemberian/pencabutan akses dan penonaktifan dengan target jelas |
| Pembelajaran | Admin/guru | Validasi per santri, ringkasan pengiriman, feedback dekat tindakan, konflik versi |
| Presensi Guru | Admin/guru | Feedback simpan/rekap terpisah, konflik versi, fokus error dan status impor |
| Rapor Santri | Admin/guru; wali membaca hasil disahkan | Ringkasan transisi status, komponen invalid, refresh tanpa menyimpan ulang |
| Laporan Kelas dan halaman cetak | Admin/guru | Feedback unduhan, error page, petunjuk dialog cetak |
| Rapor/perkembangan cetak | Sesuai akses | Error page dan navigasi kembali; tidak mengklaim cetak/simpan perangkat berhasil |
| Riwayat Audit | Admin | Pertahankan hasil lama saat error, retry detail, tanpa aksi mutasi baru |
| Kata Sandi | Semua | Validasi jelas, status proses/sukses, pertahankan aturan sesi existing |

## Pola interaksi yang diusulkan

- **Simpan biasa/draft:** validasi → proses → sukses spesifik. Tidak perlu popup konfirmasi setiap kali menyimpan.
- **Aksi berisiko:** dialog ringkas berisi target dan akibat; tombol “Batal” dan tindakan spesifik, misalnya “Cabut akses” atau “Atur ulang kata sandi”. Kata sandi tidak pernah dimasukkan ke dialog, toast, log atau audit.
- **Impor:** pilih → preview → validasi → ringkasan dan persetujuan → simpan → jumlah hasil. Pertahankan preview jika aman saat gagal; jangan otomatis mengulangi mutasi.
- **Feedback utama:** inline dekat formulir/tabel dan tersedia untuk pembaca layar. Toast hanya pelengkap jika hasil terjadi di luar area yang sedang terlihat; bukan satu-satunya tempat menampilkan error atau bukti simpan.
- **Jenis feedback:** proses, sukses, peringatan (misalnya tersimpan tetapi daftar belum diperbarui), error, dan perubahan belum tersimpan. Gunakan teks/ikon selain warna.
- **Konflik versi:** jelaskan ada perubahan lebih baru, pertahankan draft, dan minta persetujuan sebelum memuat ulang yang dapat mengganti input.

Contoh pesan:

- “Kelas Al-Quran A berhasil ditambahkan.”
- “Draf pertemuan 3 Desember berhasil disimpan. Belum masuk laporan.”
- “Rapor berhasil diajukan. Nilai tidak dapat diubah sampai dikembalikan.”
- “Data sudah tersimpan, tetapi daftar belum diperbarui. Muat ulang daftar.”
- “Status penyimpanan belum dapat dipastikan. Periksa data sebelum mencoba lagi.”

## Urutan implementasi dan penerimaan

1. **Keandalan dan data:** kunci input pending, klasifikasi error/sesi/konflik, pemulihan request tanpa retry mutasi otomatis.
2. **Konfirmasi dan feedback bersama:** gunakan `ConfirmationDialog` existing, feedback inline konsisten, pesan spesifik, sukses terpisah dari warning refresh, bersihkan pesan lama saat edit baru.
3. **Validasi dan keluaran:** error per field/baris, fokus keyboard, feedback impor/unduhan dan halaman error. Selesaikan dengan pemeriksaan visual konsistensi.

Kriteria penerimaan: semua aksi relevan per role diuji pada sukses, validasi gagal, pending/klik ganda, batal/konfirmasi, 401/403/409/5xx, koneksi terputus, request tertahan, serta simpan sukses tetapi refresh gagal. Saat gagal sebelum tersimpan, input tidak dikosongkan. Saat hasil mutasi tidak pasti, tidak ada klaim pasti gagal/berhasil atau retry otomatis. Status read-only wali tetap dipertahankan. Uji keyboard, fokus, pembaca layar secara proporsional, serta viewport mobile dan desktop.

Tidak menambah fitur hapus permanen, notifikasi otomatis, perubahan role, schema, perhitungan, atau API contract sebagai bagian proposal awal. Jika implementasi memerlukan kontrak error baru, pisahkan sebagai keputusan eksplisit. Tidak ada dependency baru yang diperlukan untuk pola UI dasar ini.

## Batas dan dokumentasi

`PRODUCT.md` masih menyebut tahap frontend sintetis, sedangkan implementasi dan PRD sudah mencakup backend; audit menjadikan kode dan PRD sebagai acuan perilaku saat ini. Pembaruan konteks produk adalah pekerjaan dokumentasi terpisah, bukan alasan untuk mengubah aturan operasional. Tidak ada perubahan kode aplikasi, staging, commit, deploy, atau akses database dalam audit ini.
