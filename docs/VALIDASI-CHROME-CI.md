# Startup Chrome untuk pemeriksaan UI CI

Tanggal: 2 Desember 2026. Pemicu: GitHub Actions berhenti dengan `Timed out: Chrome startup` setelah sekitar 10 detik sebelum tes UI login dimulai.

Log lama tidak menyertakan stderr atau exit code Chrome. Karena itu penyebab spesifik runner belum terkonfirmasi. Pembatasan sandbox Ubuntu merupakan kemungkinan yang didokumentasikan [Chromium](https://chromium.googlesource.com/chromium/src/+/main/docs/security/apparmor-userns-restrictions.md); jangan menganggapnya terbukti hanya dari pesan timeout.

Perubahan:

- Login dan dashboard menggunakan launcher bersama `app/scripts/chrome-startup.mjs`.
- Startup menunggu maksimal 30 detik, mendeteksi kegagalan spawn/exit lebih awal, dan menyertakan maksimal 8 KiB stderr pada error. Kegagalan baca selain file port belum ada tidak disembunyikan.
- `--disable-dev-shm-usage` menghindari ketergantungan shared memory kecil di container.
- Job UI GitHub Linux mengaktifkan `CHROME_NO_SANDBOX=1` untuk halaman localhost sintetis pada runner sementara. Penggunaan opsi ini ditolak di luar Linux GitHub Actions; aplikasi/VPS tidak diubah. Ini mitigasi kompatibilitas runner, bukan penghapusan tes UI.
- Workflow mencetak versi Chrome dan menjalankan tes diagnostik startup sebelum kedua tes UI. Kegagalan tetap menggagalkan job dan menahan deploy.

Validasi yang dijalankan:

- Empat tes proses lulus di Windows dan container Node 24 Linux: proses mati dengan stderr, executable tidak tersedia, proses hidup tanpa port sampai timeout, dan port berhasil ditulis.
- Tes tersebut memakai proses sintetis untuk memverifikasi diagnostik, bukan bukti Chrome pada runner GitHub sudah berhasil.
- Seluruh tes UI login dan dashboard lulus dengan Chrome lokal Windows sesudah menggunakan launcher bersama.
- Chrome tidak tersedia pada image Linux lokal existing yang diperiksa. Tidak memasang browser tambahan; kegagalan GitHub asli belum direproduksi pada lingkungan identik.

Jalankan tes diagnostik dari `app`: `node --test scripts/check-chrome-startup.mjs`.

Log GitHub Actions berikutnya yang diberikan pengguna mengonfirmasi Chrome 158 berhasil startup, empat tes launcher lulus, dan tes login lulus. Kegagalan berikutnya adalah `Timed out: forward confirmation` pada tes dashboard.

## Regresi Back/Forward dashboard

- Tes dashboard awal lulus pada Chrome Windows dengan kecepatan normal. Menambahkan CPU throttling 20x pada skenario Back/Forward mereproduksi pesan `Timed out: forward confirmation` yang sama.
- Handler `hashchange` memperbarui tampilan sebelum router selesai memproses Back. Tes kemudian memanggil Forward saat SvelteKit masih bernavigasi; dalam keadaan ini callback `beforeNavigate` tidak dijalankan lagi. Ini menjelaskan mengapa timeout bergantung pada timing.
- Handler hash sekarang hanya menyinkronkan navigasi native ketika `navigating.to` kosong. Navigasi yang dikelola router menyinkronkan tampilan melalui `afterNavigate`. URL, isi draft, dan alur konfirmasi tetap dipertahankan.
- Tes regresi mempertahankan CPU throttling 20x pada skenario tersebut, menunggu pemulihan URL setelah Cancel, serta menunggu tampilan Pembelajaran setelah Forward. Navigasi hash native juga diuji.
- Setelah perbaikan, build produksi dan `npm.cmd run check` lulus (0 error, 0 warning). Tes dashboard dengan CPU throttling lulus dua kali; putaran terakhir juga memeriksa hash native. Tes login lengkap lulus pada build yang sama. Seluruh API tes browser diintersep; tidak menggunakan akun atau database operasional.
- `graphify update .` selesai: 605 node, 1453 edge, 44 komunitas. Tool memperingatkan ekstraksi parsial pada lima file Svelte; source terkait diperiksa langsung.

Perbaikan Forward belum dijalankan di GitHub Actions atau VPS. Tidak melakukan staging maupun commit; perubahan diserahkan di working tree.
