# Validasi penyempurnaan rapor ? 3 Desember 2026

## Ruang lingkup

- Cetak A4 portrait hijau/emas dengan logo yayasan existing, identitas santri, 17 nilai dalam dua kolom, rata-rata/predikat, kehadiran, hafalan, nasihat, serta nama/tanggal pengesah sistem.
- Tidak menambahkan logo organisasi lain, direktur, kota, tanda tangan, atau stempel ilustrasi. Nama pengesah memakai snapshot audit pengesahan, fallback nama akun untuk audit lama tanpa nilai tersebut.
- Input nilai per kelas bagi admin/guru, penyimpanan per santri dengan pemeriksaan versi, filter kelas/semester, pagination 25 santri, rekap status dan distribusi predikat versi terbaru yang disahkan.
- Grafik riwayat memakai versi terakhir yang disahkan per semester. Membuka rapor menyinkronkan status/nilai terbaru ke daftar agar pengesahan oleh admin juga terlihat oleh guru.
- Wali tetap hanya melihat rapor disahkan milik anak yang terhubung. Tidak ada perubahan skema, aturan nilai, permission, atau dependency.

## Pemeriksaan otomatis

- `npm run check`: 0 error, 0 warning.
- `npm run build`: berhasil.
- `npm test`: 26 file lulus, 2 dilewati; 64 tes lulus, 5 dilewati. Integrasi lesson/master/auth diaktifkan hanya pada database sintetis `rapor_test`, container baru `tpq-rapor-validation-20261203`, port lokal 55439. Database existing tidak dipakai. Container uji dihentikan setelah tes.
- Tes rapor PostgreSQL: pembulatan/pengesahan, revisi dan snapshot, akses lintas kelas/wali, pagination serta rekap, nama pengesah tetap setelah nama akun diganti. Dua tes integrasi rapor lulus.
- Tes tanpa database: format angka Indonesia, riwayat mengabaikan revisi draf dan memilih versi disahkan terbaru, penolakan matriks untuk wali/akun nonaktif/guru tanpa kelas, offset tidak valid.
- Impeccable `detect` pada komponen baru dan halaman cetak menghasilkan `[]`.

## Pemeriksaan browser dan visual

Menggunakan harness Chrome CDP existing dengan API sintetis yang seluruhnya diintersep; tidak memakai akun atau data operasional. Agent Browser/Agent Desktop tidak tersedia pada sesi ini. File skenario: `app/scripts/role-ui-scenarios.mjs`, dijalankan melalui `app/scripts/check-dashboard-ui.mjs`.

`node scripts/check-dashboard-ui.mjs`: PASS untuk admin, guru, dan wali, termasuk skenario respons detail lama yang tidak boleh menimpa ringkasan pengesahan lebih baru.

Skenario rapor mencakup layar 320?1920px, tabel geser, konflik 409 yang mempertahankan nilai, gagal memperbarui rekap setelah simpan (retry GET tanpa mengulang mutasi), pembatalan navigasi dengan isian belum tersimpan, perpindahan fokus ke editor, akses per role, alur pengajuan/pengembalian/pengesahan/revisi, dan grafik versi disahkan.

PDF normal diperiksa satu halaman A4 (ukuran dengan toleransi pembulatan Chrome). Nasihat panjang menghasilkan lebih dari satu halaman. Render teks Arab diperiksa melalui screenshot pratinjau cetak. Bukti tersimpan pada `.impeccable/rapor-redesign/`, termasuk PDF per role, screenshot mobile, dan `quick-arabic-long.png`/PDF.

## Review dan batas verifikasi

Review awal Standards dan Spec masing-masing menemukan satu masalah yang sama: fokus keyboard Buka rapor belum berpindah. Perbaikan menempatkan fokus pada heading editor atau feedback kesalahan, dengan regresi browser. Review lanjutan Spec menemukan respons detail yang lebih lama dapat menimpa ringkasan daftar terbaru; sinkronisasi kini memeriksa versi dan memiliki skenario regresi. Pengujian juga menemukan dan memperbaiki overflow rekap 320px, cetak normal dua halaman, dan grafik yang belum mengikuti status pengesahan terbaru.

Graphify diperbarui. Parser Graphify memberi warning ekstraksi parsial untuk 10 file Svelte; pemeriksaan compiler Svelte tetap 0 error/0 warning. Tidak mengklaim pemetaan AST lengkap.

Tes bootstrap, migrasi khusus, serta sumber workbook khusus tetap dilewati. Tidak melakukan deploy, cetak printer fisik, uji Safari/Firefox, atau penerimaan kebijakan predikat komponen oleh TPQ. Hasil cetak panjang sengaja dapat berlanjut halaman. Tidak melakukan staging/commit Git.

## Penuntasan gap sinkronisasi dan santri pindahan

- Editor individual memberi sinyal penyegaran setelah create/save/submit/return/approve/revise berhasil. Baris bersih dan rekap diperbarui; isian belum disimpan tetap ada. Konflik versi/ID/status diberi petunjuk muat ulang, termasuk setelah pengguna kembali mengetik. Penyimpanan baris konflik diblokir sampai muat ulang dikonfirmasi.
- Santri yang memiliki rapor semester sama pada kelas lain mendapat status yang benar dan tidak ditawarkan Buat draf. Link rapor hanya tersedia bagi pengguna yang memiliki akses kelas asal; guru lain mendapat petunjuk menghubungi pengelola.
- Suite database terbaru: 65 tes lulus, 5 dilewati, termasuk 3 tes integrasi rapor. Database sintetis baru: container `tpq-rapor-gap-validation-20261203`, `rapor_test` pada port 55439. Database existing tidak digunakan.
- Skenario browser tambahan `checkMatrixSync`: simpan individual memperbarui matriks, draft baris lain tetap ada, perubahan pada baris dirty ditandai konflik, reload berkonfirmasi, submit/approve/revise mengikuti status server, dan rapor kelas lain tidak menampilkan tombol Buat draf.
- Bukti pengujian lanjutan disimpan di `.impeccable/rapor-gapfix/`. Tidak ada migrasi skema baru atau perubahan permission.

Hasil akhir gapfix: `check` 0 error/0 warning, build berhasil, suite browser lengkap PASS untuk seluruh role, dan pemeriksaan terarah matriks PASS termasuk edit setelah konflik. Impeccable detect tidak menghasilkan temuan. Container database uji dihentikan setelah validasi.
