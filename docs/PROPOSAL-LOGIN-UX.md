# Proposal peningkatan UI/UX login — RJI Smart TPQ

Tanggal: 2 Desember 2026. Status: proposal disetujui dan diimplementasikan lokal; belum dideploy. Cakupan: halaman `/login`. Hasil pemeriksaan dan batasnya dicatat di [validasi login](VALIDASI-LOGIN-UX.md).

## Tujuan dan pengguna

Membantu admin, guru, dan wali santri masuk dengan mudah, memahami hasil setiap tindakan, serta mengetahui langkah berikutnya ketika terjadi kesalahan. Halaman ini berfungsi untuk menyelesaikan tugas masuk (mode Operate). Identitas hijau dan latar lembut yang sudah ada dipertahankan. Pengguna menyatakan aplikasi sudah berjalan baik di VPS; pemeriksaan ini tidak memverifikasi VPS secara independen. [Sumber: permintaan pengguna, PRODUCT.md](../PRODUCT.md)

## Temuan sebelum perubahan

| Area | Sudah tersedia | Kekurangan yang terlihat dari kode/gambar |
|---|---|---|
| Layout | Kartu terpusat, lebar maksimum 420 px, padding halaman 24 px | Pada desktop lebar, kartu terlihat kecil dengan ruang kosong dominan. Padding kartu 32 px tetap dipakai di layar sempit; belum ada komposisi khusus mobile. |
| Formulir | Label permanen, input email/password, `required`, autocomplete username/current-password | Ukuran label 11 px dan teks penjelas 12 px kecil. Belum ada tombol tampil/sembunyikan sandi, petunjuk Caps Lock, atau pesan kesalahan khusus per bidang. |
| Loading | Status Menyiapkan/Memproses; tombol disabled sebelum siap dan saat request; guard `busy` mencegah pengiriman ganda | Belum ada status proses yang diumumkan eksplisit melalui live region; belum ada indikator proses visual terpisah. |
| Kesalahan | Pesan generik kredensial, pesan 429, pesan jaringan, dan `role="alert"` | Semua kegagalan HTTP selain 429 dianggap kredensial tidak dapat diverifikasi, termasuk kegagalan server. Error belum ditata sebagai blok feedback yang jelas. |
| Berhasil | Sandi dihapus dari state lalu berpindah ke `/akses` | Proses perpindahan belum dibedakan secara eksplisit; kegagalan navigasi masuk catch yang sama dengan jaringan. |
| Bantuan | Teks meminta pengguna menghubungi pengelola TPQ | Belum ada petunjuk lupa sandi yang spesifik atau kontak resmi terverifikasi. |

Sumber: [halaman login](../app/src/routes/login/+page.svelte), [CSS login dan token global](../app/src/app.css). Temuan bukan hasil pengujian interaksi pada VPS. Fokus keyboard global sudah tersedia; UX tidak sepenuhnya kosong, tetapi perlu dibuat lebih lengkap dan mudah dikenali.

## Arah layout yang diusulkan

Revisi yang disetujui setelah pengguna menilai screenshot: implementasi awal dua panel maksimum 1080 px masih menyisakan margin luar yang terlalu besar. Arah final berikut menggantikan batas lebar kartu tersebut.

- **Desktop:** dua panel memenuhi lebar viewport tanpa margin atau bingkai luar, dengan tinggi minimum `100svh`. Panel pengantar hijau mengambil 45% dan panel putih 55%. Formulir tetap maksimum 480 px agar mudah dibaca; footer berada di dalam panel putih. Panel pengantar berisi identitas TPQ, judul singkat, dan manfaat faktual.
- **Tablet dan mobile (≤900 px):** susun satu kolom memenuhi lebar layar; ringkas panel pengantar menjadi identitas dan satu kalimat. Padding mengecil secara proporsional. Tinggi tetap mengikuti konten agar formulir dapat digulir pada viewport pendek; keyboard perangkat nyata tetap memerlukan validasi tersendiri.
- **Keterbacaan:** isi formulir sekitar 16 px, label dan bantuan sekitar 14 px, tinggi kontrol sekitar 48 px; ruang antarelemen cukup untuk mengenali kelompok input. Gunakan token hijau existing, putih, warna latar lembut, dan warna error yang berbeda tanpa hanya mengandalkan warna.
- **Hierarki:** identitas → “Masuk ke RJI Smart TPQ” → petunjuk akun dari pengelola → email → sandi dan toggle → tombol “Masuk” → bantuan. Peran akun ditentukan sistem setelah autentikasi; pemilih peran tidak diperlukan.

Referensi komposisi: arsip Inspo untuk [Convex](https://convex.dev), khusus pengelompokan panel pengantar dan formulir serta pengurangan konten pada layar kecil. Tangkapan tersebut merupakan signup/tutorial portal, bukan bukti alur login Convex. Adaptasi mengambil struktur, bukan warna, isi, atau opsi akun mereka. Tampilan existing tetap menjadi sumber identitas proyek.

## Feedback dan interaksi

| Keadaan / tindakan | Respons yang diusulkan |
|---|---|
| Membuka halaman | Label dan petunjuk langsung terlihat; status persiapan hanya muncul bila aplikasi memang belum siap. |
| Email kosong atau format keliru | Validasi setelah blur atau submit, pesan tepat di bawah input, `aria-invalid` dan hubungan ke pesan; fokus menuju bidang pertama yang bermasalah saat submit. Hindari menegur setiap ketikan. |
| Kata sandi kosong | Pesan “Masukkan kata sandi.”; jangan memberlakukan aturan pembuatan sandi baru pada login. |
| Tampil/sembunyikan sandi | Tombol bertipe `button`, nama aksesibel berubah mengikuti aksi berikutnya, status dapat dikenali, dan tidak mengirim form. Nilai serta fokus pengguna dipertahankan. |
| Caps Lock aktif | Petunjuk lokal pada bidang sandi bila terdeteksi; tidak menjadi syarat agar pengguna dapat masuk. |
| Mengirim form | Tombol “Sedang masuk…” dengan indikator proses, `aria-busy`, status yang diumumkan, serta pencegahan submit ganda existing. |
| Kredensial ditolak | Pesan generik “Email atau kata sandi belum sesuai. Periksa kembali dan coba lagi.” tanpa mengungkap apakah email terdaftar. Input tidak hilang. |
| Terlalu banyak percobaan | Pesan untuk menunggu; jangan membuat countdown palsu tanpa durasi yang diberikan server. |
| Server gagal (5xx) | Pesan “Layanan sedang mengalami gangguan. Coba beberapa saat lagi.”; dibedakan dari kredensial salah. |
| Koneksi gagal | Pesan “Tidak dapat terhubung. Periksa koneksi Anda lalu coba lagi.” dan formulir siap dicoba ulang. |
| Masuk berhasil | Bersihkan sandi sesuai behavior existing dan lanjutkan ke `/akses`; tidak perlu menunda dengan toast sukses. Jika perpindahan gagal, sediakan feedback pemulihan yang sesuai. |
| Lupa sandi / belum punya akun | Petunjuk bahwa akun dan pengaturan ulang dibantu pengelola TPQ. Tampilkan tautan sekunder “Kunjungi website resmi TPQ” ke https://riyadhuljannah.id/ sesuai arahan pengguna. Tautan ini merupakan akses informasi lembaga, bukan layanan reset sandi. |

Sumber perilaku yang dipertahankan: [login](../app/src/routes/login/+page.svelte), [konfigurasi auth](../app/src/lib/server/auth.ts). Pendaftaran publik dinonaktifkan; reset sandi guru/wali tersedia melalui admin pada [halaman akses](../app/src/routes/akses/+page.svelte). Proposal tidak mengasumsikan fitur reset email mandiri telah tersedia.

## Batas implementasi

Perubahan utama cukup pada [halaman login](../app/src/routes/login/+page.svelte) dan aturan `.login-*` pada [app.css](../app/src/app.css), dengan pengujian interaksi relevan. CSS global dimuat oleh [layout](../app/src/routes/+layout.svelte), sehingga aturan baru harus tetap terlingkup pada login agar halaman lain tidak berubah. Gunakan Svelte dan ikon Lucide yang telah terpasang; tidak membutuhkan dependency baru. [Sumber dependency](../app/package.json)

Endpoint autentikasi, URL tujuan, sesi, role, batas percobaan, database, dan alur reset oleh admin tetap dipertahankan. Jangan menambahkan pendaftaran publik, login sosial, pemilih peran, atau opsi ingat-saya tanpa requirement dan kontrak server yang sesuai. [Sumber auth](../app/src/lib/server/auth.ts), [hooks](../app/src/hooks.server.ts)

## Kriteria penerimaan

1. Layout diperiksa pada lebar 320, 390, 768, 1366, dan 1920 px serta zoom 200%; tidak ada scroll horizontal atau kontrol terpotong, dan seluruh konten dapat diakses pada viewport pendek. Pastikan tidak ada margin luar, tinggi minimum memenuhi viewport, pembagian desktop 45%/55%, formulir maksimum 480 px, footer di panel putih, serta panel satu kolom tanpa celah luar pada layar ≤900 px.
2. Tab/Shift+Tab dan Enter bekerja; fokus terlihat; toggle sandi dapat dipakai dengan keyboard; label, error, dan status dapat dikenali teknologi bantu.
3. Kontras teks dan kontrol diperiksa pada hasil render; keadaan normal, fokus, hover, invalid, loading, dan disabled dapat dibedakan. Animasi menghormati preferensi reduced motion.
4. Skenario kosong, email salah format, kredensial ditolak, 429, 5xx, jaringan gagal, berhasil, dan submit ganda diuji; tidak ada sandi atau data pribadi di bukti pengujian.
5. Autofill/password manager tetap didukung. Login sukses tetap menuju `/akses` dan hak akses akun tetap ditentukan server.
6. Jalankan pemeriksaan tipe, build, pengujian yang relevan, pemeriksaan mekanis Impeccable, dan validasi browser. Tes autentikasi existing menggunakan database terisolasi dan flag eksplisit; jangan mengarahkannya ke database operasional. [Sumber tes auth](../app/src/lib/server/auth.integration.test.ts)

## Status alat dan keputusan terbuka

- `impeccable context --target app/src/routes/login` berhasil dijalankan oleh agen utama. `DESIGN.md` belum ada; visual existing dan token CSS digunakan sebagai dasar.
- Graphify telah ditelusuri sebelum membaca source. Hasil query login lebih banyak memetakan autentikasi/test daripada layout Svelte, sehingga source login diperiksa langsung.
- `agent-browser --version` dilaporkan tidak tersedia oleh agen utama; belum ada verifikasi interaksi browser dalam pekerjaan proposal ini.
- Pengguna mengonfirmasi tidak ada kontak bantuan untuk ditampilkan dan memilih https://riyadhuljannah.id/ sebagai alternatif website resmi. Jangan menambahkan nomor WhatsApp/email yang belum diberikan. Pemeriksaan URL melalui alat web gagal dengan “URL https://riyadhuljannah.id/ is not accessible via this tool”; ketersediaan dan isi situs belum terverifikasi.
- Halaman login sudah diubah sesuai proposal. Deployment dan data operasional tidak diubah. Lihat [validasi login](VALIDASI-LOGIN-UX.md) untuk skenario yang benar-benar diperiksa dan keterbatasannya.
