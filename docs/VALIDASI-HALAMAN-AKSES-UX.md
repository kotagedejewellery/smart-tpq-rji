# Konsistensi halaman akses

Tanggal: 3 Desember 2026.

## Perubahan

Halaman selain dashboard memakai seluruh area setelah sidebar dengan padding yang konsisten. Formulir pendek tetap dibatasi di dalam area kerja. Pola workspace berlaku pada halaman akses. Audit berikutnya menambahkan keterbacaan layar dan navigasi kembali pada halaman cetak; format cetak resmi dipertahankan.

- Heading memiliki deskripsi tugas masing-masing. Tabel, label, input, tombol, status, dan penanda fokus mengikuti skala dashboard.
- Daftar santri memiliki pencarian nama/NIS, filter kelas/status, jumlah hasil, reset, serta status Aktif/Nonaktif. Filter hanya menyaring data terakses yang sudah diterima, bukan pencarian seluruh database. Kelas disaring berdasarkan nama yang tersedia dalam respons existing.
- Daftar kosong dibedakan dari hasil filter kosong. Aksi pengelolaan hanya untuk admin; guru/wali memperoleh petunjuk pemeriksaan hubungan akses.
- Membuka riwayat santri memindahkan fokus ke area hasil. Tabel mobile mempertahankan lebar kolom dan bergulir dalam panel; pesan kosong tetap terbaca tanpa geser horizontal.
- Formulir pengelolaan mengutamakan tambah, ubah, dan perpindahan sebelum impor. Impor memakai disclosure native; form tetap mounted ketika ditutup.
- Presensi dan laporan memakai toolbar konteks. Pesan proses, draf belum tersimpan, dan hasil lama setelah error lebih jelas. Status rapor ditampilkan dalam bahasa Indonesia tanpa mengubah nilai status internal.
- Permission server, payload API, rumus, dan database tetap menggunakan implementasi existing. Guard navigasi diperluas untuk isian formulir mutasi dan berkas impor yang belum disimpan.

## Pemeriksaan

Script browser: `app/scripts/check-dashboard-ui.mjs`. Semua API diintersep dengan data sintetis; tidak memakai akun maupun database operasional.

Skenario:

- Semua menu admin: 320, 390, 768, 1366, dan 1920 px; area kerja penuh, kontrol minimal 44 px, tidak ada overflow halaman.
- Bagian impor terbuka pada mobile; pesan tabel kosong tidak membutuhkan scroll horizontal.
- Semua menu yang tersedia untuk guru/wali pada 320/390/768/1366/1920 px; CTA administrasi tidak muncul pada daftar santri mereka.
- Pencarian nama/NIS, status aktif/nonaktif, kombinasi filter, hasil kosong, reset, dan fokus riwayat.
- Laporan berhasil dimuat lalu refresh gagal: hasil lama tetap memiliki konteks tanggal aslinya dan penanda jelas. Audit kosong serta validasi ketidakcocokan kata sandi.
- Kontras sampel teks, badge, border input, dan fokus; urutan Tab serta reflow pada zoom CSS 200%.
- Regresi dashboard existing: error/loading, retry parameter tepat, pagination, drawer, serta konfirmasi perubahan belum tersimpan pada menu dan Back/Forward dengan CPU Chrome diperlambat.

Pemeriksaan screenshot menemukan tabel mobile menyempit menjadi teks vertikal; diperbaiki dengan lebar minimum tabel dan kolom. Tes kontras fokus menemukan rasio 2,13:1 pada warna lama; warna fokus halaman operasional digelapkan. Keduanya kini memiliki assertion regresi.

Hasil akhir: `npm.cmd run check` lulus dengan 0 error/0 warning; build produksi lulus; tes browser dashboard/workspace lulus; tes login lengkap lulus. `git diff --check` lulus. Login diuji sebelum penyesuaian terakhir yang hanya menyasar tabel kosong dan fokus `.workspace-page`.

Bukti render: [daftar desktop](../.impeccable/workspace/workspace-santri-terakses-1920.png), [daftar mobile](../.impeccable/workspace/workspace-santri-terakses-390.png), [daftar kosong admin](../.impeccable/workspace/workspace-admin-empty.png), [presensi mobile](../.impeccable/workspace/workspace-presensi-guru-390.png). Hasil kontras tersimpan dalam [contrast.json](../.impeccable/workspace/contrast.json).

## Batas validasi

Browser lokal Windows dengan Chrome melalui CDP existing. `agent-browser` tidak tersedia pada PATH; tidak memasang tool tambahan. Impeccable detector mengembalikan `[]`, yang merupakan pemeriksaan statis, bukan bukti aksesibilitas menyeluruh.

Belum diuji pada VPS/GitHub Actions, perangkat sentuh fisik, screen reader, atau database nyata. Pengujian submit menggunakan respons API sintetis. Penyimpanan database, parser XLSX server, dan pengumuman suara screen reader belum diuji end-to-end; kontrak server tidak diubah. Koreksi catatan sebelumnya: respons daftar santri sudah menyediakan `classId` (`app/src/lib/server/students.ts`), dan nama kelas dibatasi unik oleh migration `002_master_data.sql`. Filter UI saat ini memakai nama kelas; risiko dua kelas bernama sama tidak berlaku pada schema existing.

Graphify berhasil diperbarui dengan peringatan ekstraksi parsial lima file Svelte; source terkait diperiksa langsung. PRODUCT.md masih menyebut tahap frontend demo, sehingga implementasi existing dan requirement pengguna menjadi acuan untuk task ini; dokumen produk tidak diubah sebagai pekerjaan tambahan.

Tidak melakukan staging, commit, push, atau deploy.


## Penuntasan gap hasil audit

- Setiap formulir yang memakai handler tulis bersama memiliki feedback lokal. Hasil difokuskan dan digulir ke area terlihat bila formulir masih tampil. Aksi status akun dan pencabutan akses memakai feedback pada bagian terkait. Validasi kata sandi juga muncul di formulirnya.
- Impor CSV santri, riwayat santri, dan riwayat guru memiliki live status di luar disclosure. Loading, kegagalan, keberhasilan, dan tersedianya pratinjau tetap terlihat ketika disclosure ditutup.
- `aria-busy` pada pembungkus seluruh bagian akademik dihapus supaya tidak menunda live status di dalamnya. Kontrol tetap memakai state disabled yang ada. Tes memeriksa status yang terlihat dan tidak memiliki ancestor `aria-busy=true`; ini tidak menggantikan pengujian suara screen reader.
- `workspace-ui-scenarios.mjs` dipanggil oleh tes dashboard existing, sehingga tercakup di job CI yang sama. Fixture memakai daftar 17 komponen rapor asli, presensi beserta jadwal, laporan berisi, serta pratinjau impor. Seluruh request tulis tetap diintersep.
- Skenario `workspace-ui-scenarios.mjs` dijalankan sebagai admin. Tes tambahan memeriksa feedback lokal dari formulir bawah, submit ganda, fokus error, retry berhasil, loading akademik, layout berisi pada 320/390/768/900/1366 px, kegagalan simpan tanpa kehilangan isian, guard navigasi untuk rapor/presensi, dan keyboard disclosure impor.
- Tes menemukan input jam presensi hanya selebar 22 px akibat style checkbox. Input waktu sekarang memakai lebar field. Grid nilai rapor mengikuti lebar panel agar label tetap terbaca pada tablet.
- Helper Enter CDP kini mengirim karakter Enter; selector tes pembelajaran dibatasi pada `#pembelajaran` supaya tidak mengambil input rapor tersembunyi yang tetap mounted.

Bukti red: tes awal gagal pada `Validation feedback belongs to the submitting form`; tes kondisi berisi kemudian gagal pada dua input `time` dengan lebar 22 px. Setelah perbaikan, tes browser dashboard/workspace lengkap dan tes login lulus. Pemeriksaan tipe: 0 error/0 warning. Build produksi lulus. Impeccable detector menghasilkan `[]`; tidak ada klaim aksesibilitas menyeluruh.

Bukti render tambahan: [rapor tablet](../.impeccable/workspace/filled-rapor-768.png), [presensi mobile](../.impeccable/workspace/filled-presensi-390.png), [pratinjau santri](../.impeccable/workspace/filled-impor-student-390.png), [pratinjau guru](../.impeccable/workspace/filled-impor-teacher-390.png).


## Penuntasan cakupan role

Implementasi dan validasi lokal tanggal 3 Desember 2026. `role-ui-scenarios.mjs` dipanggil dari `check-dashboard-ui.mjs` sehingga otomatis mengikuti job CI existing; tidak ada dependency baru.

Semua menu yang diizinkan: admin 12, guru 8, wali 4. Layout/navigasi diperiksa pada 320, 390, 768, 1366, dan 1920 px. Tanda ? berarti menu bukan hak akses role tersebut, bukan fitur yang belum selesai.

| Menu | Admin | Guru | Wali |
|---|---|---|---|
| Dashboard | Kosong/berisi, filter, gagal/retry, pagination | Kosong/berisi, cakupan kelas | Kosong/berisi, cakupan santri |
| Daftar santri | Cari/filter/reset, riwayat, ekspor, cetak | Berisi, riwayat, ekspor, cetak | Berisi, riwayat, ekspor, cetak |
| Kelas | Tambah: dirty, gagal/retry/sukses | Daftar kelas | ? |
| Pembelajaran | Edit, gagal/retry, simpan/kirim, guard | Edit, gagal/retry, simpan/kirim, guard | ? |
| Laporan Kelas | Berisi, hasil lama setelah gagal, CSV/Excel, cetak | Berisi, CSV/Excel, cetak | ? |
| Rapor Santri | 17 nilai, gagal/retry, ajukan/kembalikan/sahkan/revisi, cetak | 17 nilai, gagal/retry, ajukan, tanpa pengesahan, cetak disahkan | Disahkan, baca tanpa edit, cetak |
| Presensi Guru | Berisi, gagal/retry/simpan, guard, impor | Tanggal sendiri, berisi, field read-only, tanpa impor/simpan | ? |
| Kelola data santri | Tambah/ubah/pindah: dirty, gagal/retry/sukses; impor | ? | ? |
| Periode Semester | Tambah/ubah: dirty, gagal/retry/sukses | ? | ? |
| Akun dan Akses | Tambah/hubungkan: dirty, gagal/retry/sukses; reset sandi pending/duplikat/gagal/retry | ? | ? |
| Riwayat Audit | Navigasi/layout, muat daftar kosong | ? | ? |
| Kata Sandi | Validasi mismatch, guard, simpan | Guard, simpan akun sendiri | Guard, simpan akun sendiri |

Perbaikan UX:

- Petunjuk Presensi dan legend kegiatan menyesuaikan role. Guru diberi petunjuk melihat presensi dirinya; pencatatan dilakukan pengelola.
- Sepuluh formulir mutasi melacak perubahan terhadap baseline, menampilkan isian belum disimpan, dan memakai konfirmasi navigasi/keluar existing. Filter/pilihan baca tidak memicu guard. Gagal simpan mempertahankan isian; sukses/reset membersihkan guard; mengembalikan nilai awal juga dianggap bersih.
- Pergantian santri/periode yang sedang diedit meminta konfirmasi. Pemilihan record pertama bukan edit. NIS opsional tidak terbawa ke santri berikutnya. Tes meniru event select native (`input` lalu `change`) serta cancel/confirm antar dua santri ber-ID sementara.
- Berkas impor yang sudah dipilih tetapi belum disimpan dan alasan pengembalian rapor ikut dilindungi. Tidak ada penyimpanan otomatis ke browser atau database.
- Halaman rapor kembali ke menu Rapor Santri; perkembangan kembali ke Daftar santri. Tabel resmi lebih terbaca di layar dan memiliki petunjuk geser; CSS format print tetap dipertahankan.

Bukti pengujian:

- Skenario pembelajaran memeriksa payload kirim yang valid (Hadir, jilid, halaman, kelancaran), bukan hanya respons sukses mock.
- Rapor revisi memakai ID fixture baru, dapat disunting, lalu rapor disahkan sebelumnya dibuka kembali dengan nilai semula. Ini bukti interaksi UI; immutability database tetap tanggung jawab tes integrasi terpisah.
- Ketiga halaman cetak dirender melalui route Svelte aktual. Tes memeriksa keyboard Enter pada tombol cetak, kontrol tersembunyi pada media print, buffer PDF valid dari Chrome, dan tautan kembali ke menu asal.
- Unduhan CSV/Excel kelas (admin/guru) dan perkembangan (semua role) memeriksa parameter konteks, event unduhan selesai, ekstensi, serta isi CSV/signature XLSX. Workbook sintetis memakai generator server existing. Handler HTTP/auth/database produksi tidak dijalankan oleh browser test ini.
- Unit suite: 30 lulus, 26 dilewati (integrasi database dan fixture sumber opsional). Test database dinonaktifkan secara eksplisit; tidak ada mutation data operasional.
- Review Standards dan Spec menemukan masalah selector dirty, NIS terbawa, serta fixture submit pembelajaran terlalu permisif. Semuanya diperbaiki dan review ulang tidak menemukan blocker dalam scope ini.

Bukti visual lintas role: [presensi guru](../.impeccable/workspace/guru-presensi-390.png), [rapor wali](../.impeccable/workspace/wali-rapor-390.png), [cetak perkembangan wali](../.impeccable/workspace/wali-cetak-perkembangan-390.png), [cetak rapor admin](../.impeccable/workspace/admin-cetak-rapor-390.png).

Batas: ini matriks skenario representatif, bukan klaim seluruh kombinasi aksi/kondisi sudah diuji. Koreksi pembelajaran, detail audit berisi, deaktivasi akun/pencabutan akses, parser XLSX server, izin backend, dan persistensi database tidak diuji end-to-end pada pekerjaan ini. Tes backend existing yang memerlukan database khusus tetap dilewati. Perangkat fisik, screen reader, VPS dan GitHub Actions belum diperiksa. Chrome lokal perlu dijalankan di luar sandbox Windows karena proses GPU ditolak di sandbox. Tidak ada staging, commit atau deploy.

Catatan stabilitas tes: aksi rapor menunggu tombol tidak disabled setelah refresh daftar selesai. Pesan sukses saja tidak dipakai sebagai tanda bahwa aksi berikutnya siap. Pemeriksaan statis Impeccable pada source terkait menghasilkan `[]`; Graphify diperbarui dengan peringatan parser parsial lima file Svelte, sehingga bukan pengganti pemeriksaan tipe Svelte.

Hasil akhir setelah seluruh perbaikan: browser dashboard/workspace lengkap lulus, login lulus, Svelte check 0 error/0 warning, build produksi lulus, unit suite 30 lulus/26 dilewati, dan git diff --check lulus. Bukti screenshot diperbarui dari run akhir. Tidak ada validasi VPS atau database operasional.


## Regresi proteksi isian setelah audit ulang

- Sepuluh formulir mutasi mengunci input/select melalui fieldset hanya ketika request formulir tersebut sedang berjalan. Pesan proses/error/sukses tetap di luar fieldset. Baseline diambil kembali setelah kontrol aktif agar FormData tidak dianggap kosong akibat disabled.
- Input alasan pengembalian rapor juga dikunci selama aksi rapor berlangsung.
- Guard pergantian rapor/santri memakai kondisi nilai rapor atau alasan belum disimpan. Cancel mempertahankan alasan; pergantian yang disetujui ke opsi kosong/santri lain membersihkannya, sehingga tidak ada peringatan dari alasan tersembunyi.
- Mengubah konteks workbook yang masih tersedia atau membuat pratinjau ulang mengaktifkan kembali dirty impor. Keberhasilan simpan membersihkannya. Perilaku ini mencakup impor riwayat santri dan guru.
- Regresi browser: request reset sandi ditahan untuk memeriksa seluruh field disabled dan live feedback tetap terlihat; kata sandi sendiri diperiksa pada ketiga role; request pengembalian rapor ditahan untuk memeriksa alasan disabled; cancel/confirm pergantian rapor; siklus kedua impor file sama dengan konteks berbeda, sebelum dan sesudah preview, hingga save.
- Bukti red: assertion `Pending mutation locks its fields` gagal sebelum perbaikan. Skenario baseline/revert dan seluruh alur existing tetap diperiksa oleh suite yang sama.

Batas tetap sama: pengujian browser memakai API sintetis, bukan bukti persistensi atau permission database produksi. Tidak ada perubahan schema/API, staging, commit, atau deploy.

Hasil penutupan tiga gap: suite browser dashboard/workspace lengkap lulus dengan assertion pending reset sandi, kata sandi sendiri per-role, pengembalian rapor, dan impor berulang. Svelte check 0 error/0 warning; build produksi lulus; unit test 30 lulus/26 dilewati; Impeccable statis []; git diff --check lulus. Review Standards dan Spec terarah tidak menyisakan temuan dari audit ini. Graphify diperbarui (peringatan parser parsial lima file Svelte tetap berlaku).
