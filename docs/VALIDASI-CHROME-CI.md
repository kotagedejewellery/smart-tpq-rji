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

Belum dipush atau dijalankan ulang di GitHub Actions. Jika runner masih gagal setelah perubahan diterapkan, log baru akan menampilkan penyebab proses Chrome sehingga diagnosis berikutnya tidak hanya mengandalkan timeout. Data dan database operasional tidak diakses.
