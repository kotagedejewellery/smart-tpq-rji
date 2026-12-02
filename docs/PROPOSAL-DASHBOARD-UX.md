# Proposal UI/UX dashboard /akses

Tanggal: 2 Desember 2026. Status: disetujui dan diimplementasikan lokal; belum dipush atau dideploy. Dasar proposal: screenshot admin dari pengguna dan source lokal. Hasil serta batas pemeriksaan setelah implementasi dicatat dalam [validasi dashboard](VALIDASI-DASHBOARD-UX.md).

## Tujuan dan batas

Dashboard membantu admin memahami kondisi TPQ dan tindakan berikutnya; guru melihat kelas tugasnya; wali melihat santri yang terhubung. Mode Operate: keterbacaan, konteks data, dan penyelesaian tugas diutamakan. Pertahankan hijau, font sistem, ikon Lucide, dan pola login yang sudah disepakati.

Scope usulan: dashboard ringkasan serta navigasi/header bersama pada `/akses`. Isi formulir, tabel pengelolaan, dan proses bisnis menu lain tidak didesain ulang dalam tahap ini. Tetap pertahankan URL/hash, hak akses server, rumus persentase, pagination, dan perlindungan perubahan belum tersimpan.

## Temuan dan arah perbaikan

| Temuan | Bukti / dampak | Usulan |
|---|---|---|
| Ruang utama belum dimanfaatkan penuh | `.access-shell .access-page` maksimum 1400 px; di layar 1920 px menghasilkan margin tambahan di dalam area setelah sidebar. | Dashboard memakai seluruh sisa lebar setelah sidebar dengan padding desktop 24–32 px, mobile 16 px. Teks panjang tetap dibatasi agar mudah dibaca. Formulir menu lain tidak otomatis dilebarkan. |
| Filter berjauhan dengan tombol | `.form-grid` tiga kolom, dashboard admin/guru hanya memiliki bulan dan kelas; tombol di baris terpisah rata kanan. | Satu toolbar: bulan, kelas fleksibel, tombol primer “Terapkan filter”. Pada mobile susun vertikal. Wali hanya melihat bulan. Tetap memakai submit eksplisit. |
| Konteks angka bercampur | Santri/kelas/guru berasal dari daftar data terakses; pertemuan berasal dari hasil bulan/kelas. Pertemuan juga diulang di ringkasan. | Pisahkan “Data yang dapat diakses” dari “Pembelajaran periode terpilih”. Tampilkan pertemuan sekali di kelompok periode. Jangan membuat total santri terlihat seolah ikut berubah oleh filter bulan. |
| Hierarki metrik rata | Tujuh kotak ringkasan memiliki bobot hampir sama. Label statistik 10 px, label filter 11 px. | Tiga metrik utama: pertemuan terkirim, kehadiran, kelancaran. Hadir/izin/sakit/alpa menjadi rincian ringkas dengan satuan catatan, bukan jumlah santri unik. Label 13–14 px, isi 14–16 px, angka 26–32 px. |
| Tampilan kosong terlalu panjang | Grafik tetap dirender walau tidak ada catatan, ditambah kartu nol dan tabel kosong. | Saat benar-benar kosong, ganti grafik dengan satu pesan kontekstual dan tindakan berikutnya. Tetap bedakan nilai 0 dari persentase yang belum bisa dihitung. |
| Gagal memuat dapat menyerupai data nol | Dari source, kegagalan pemuatan awal mengakhiri loading sementara daftar masih berupa array kosong; kartu dapat menampilkan 0. Belum direproduksi runtime. | Prioritas fungsional: bedakan gagal memuat dari sukses kosong, tampilkan aksi coba lagi dan tahan angka sampai sumbernya berhasil dimuat. |
| Menu admin panjang dan datar | Seluruh menu berada dalam satu kelompok “Menu utama”; Data Santri dan Kelola Santri tampak mirip. | Kelompokkan tanpa menghapus tujuan: Ringkasan; Akademik; Pengelolaan; Sistem. Bedakan label baca “Daftar santri” dan kelola “Kelola data santri”. Visibilitas tetap menurut peran. |
| Konteks hasil perlu lebih tegas | Hasil menyimpan bulan/kelas yang diterapkan, berbeda dari pilihan form yang belum disubmit. | Tampilkan “Hasil: Desember 2026 · Semua kelas yang dapat diakses”; bila pilihan berubah, tampilkan “Perubahan filter belum diterapkan”. Saat gagal refresh, beri label hasil lama dan tombol coba lagi. |

Sumber utama: [CSS](../app/src/app.css), [halaman akses](../app/src/routes/akses/+page.svelte). Analisis alur dan permission rinci ada di [catatan analisis](ANALISIS-DASHBOARD-UX.md).

## Komposisi yang diusulkan

Urutan desktop:

1. Header ringkas: nama halaman, identitas/peran, Keluar.
2. Salam dan deskripsi pendek; tanpa hero besar atau dekorasi tambahan.
3. Ringkasan data terakses: santri aktif, kelas, guru aktif sesuai peran.
4. Panel pembelajaran: judul, konteks akses, toolbar bulan/kelas/Terapkan filter, lalu konteks hasil yang benar-benar diterapkan.
5. Jika berisi: tiga metrik utama dan rincian kehadiran; perkembangan per rentang tanggal dan rekap kelas dalam dua kolom bila cukup lebar, bertumpuk pada layar lebih kecil.
6. Jika kosong: pesan dan aksi kontekstual menggantikan grafik kosong. Daftar kelas tetap dapat ditampilkan bila kelas memang ada, dengan penjelasan belum ada catatan.

Sidebar desktop sekitar ukuran existing 236 px. Pengelompokan menu lebih penting daripada menambah fitur collapse desktop. Mobile menggunakan drawer existing yang diperbaiki fokus keyboard, Escape, pengembalian fokus ke pemicu, serta pencegahan interaksi dengan halaman di belakangnya. Navigasi harus menutup setelah pilihan dan konten tujuan dapat dikenali pembaca layar.

## Keadaan kosong dan feedback

| Keadaan | Respons |
|---|---|
| Admin belum mempunyai kelas | “Belum ada kelas. Tambahkan kelas untuk mulai mengelola pembelajaran.” Aksi utama menuju menu kelas; petunjuk lanjut santri/periode mengikuti data yang benar-benar tersedia. |
| Kelas ada, periode belum memiliki catatan | “Belum ada catatan pembelajaran terkirim untuk periode ini.” Tawarkan ubah filter atau buka Pembelajaran bagi peran yang berhak. Jangan menyiratkan semua akun berhak menambah kelas. |
| Guru belum mendapat kelas / wali belum terhubung | Petunjuk menghubungi pengelola untuk penugasan/hubungan akses. Jangan tampilkan CTA administrasi. |
| Awal memuat | Placeholder sesuai bentuk konten dan status memuat aksesibel; jangan tampilkan 0 sebagai pengganti data yang belum diterima. |
| Memuat ulang | Pertahankan konteks hasil sebelumnya dengan penanda sedang diperbarui; tombol loading dan cegah submit ganda. |
| Gagal | Pesan dekat area terdampak, aksi coba lagi, dan penjelasan bila hasil sebelumnya masih ditampilkan. Kegagalan tidak boleh menyerupai keadaan kosong. |
| Berhasil menerapkan filter | Perbarui judul periode/kelas dan hasil bersama; pengumuman status singkat, tanpa toast berlebihan. |
| Persentase null | “Belum ada data” atau tanda — dengan penjelasan. Nilai 0% tetap 0% bila pembaginya valid. |

Tanggal tampilan memakai bahasa Indonesia. Kelompok tren tetap “Tanggal 1–7”, “8–14”, dan seterusnya sesuai perhitungan existing; jangan menggantinya dengan minggu kalender atau mengubah rumus. Penjelasan rumus bisa dalam bagian “Cara membaca ringkasan” yang dapat dibuka dengan keyboard.

Saat ini kegagalan refresh menghapus hasil dashboard. Mempertahankan hasil terakhir dengan label jelas merupakan enhancement yang diusulkan, bukan perilaku existing; hasil lama tidak boleh disebut hasil filter baru.

## Implementasi dan risiko

Gunakan CSS terlingkup pada dashboard dan shell akses. Selektor global seperti `.form-grid`, `.report-stats`, `.panel`, dan `main` dipakai halaman lain; jangan mengubahnya secara global untuk memperbaiki dashboard. Tidak perlu dependency grafik, komponen React, atau perubahan schema/API.

Perubahan shell berdampak pada navigasi seluruh menu `/akses`, sehingga seluruh hash dan role harus diuji. Perubahan metrik hanya pengelompokan/presentasi; rumus dan sumber angka tetap. Tidak menambah pencarian global, notifikasi, statistik pertumbuhan, maupun angka contoh sebagai data nyata.

## Kriteria penerimaan

- Lebar 320, 390, 768, 1366, dan 1920 px: dashboard memenuhi area setelah sidebar tanpa gutter besar; tidak ada overflow halaman. Tabel boleh bergulir di dalam region yang jelas.
- Data kosong, berisi, sangat panjang, gagal awal, gagal refresh, loading lambat, dan perubahan filter belum diterapkan memiliki tampilan berbeda.
- Setiap angka menyebut konteks dan satuannya; total data terakses terpisah dari metrik periode. Rumus, null, dan pagination tetap benar.
- Admin/guru/wali hanya melihat menu, filter, dan aksi yang sesuai permission. Deep link/hash, Back/Forward, serta perlindungan perubahan belum tersimpan tetap bekerja.
- Tab/Shift+Tab, Escape, fokus drawer, pengembalian fokus, label, status, dan kontras diperiksa pada render. Kontrol interaktif minimum 44 px; zoom 200% dan viewport pendek tetap dapat digunakan.
- Pemeriksaan tipe/build, tes regresi dashboard dan shell dengan data sintetis, serta smoke test login dan menu lain yang terkena CSS. Tidak menguji dengan mutasi database operasional.

## Alat dan batas analisis

Impeccable context sudah dijalankan pada sesi ini; `DESIGN.md` belum tersedia, sehingga visual existing menjadi acuan. Graphify ditelusuri sebelum source; peta Svelte parsial tidak cukup untuk menilai markup sehingga source diperiksa langsung. Research skill dipakai untuk catatan bukti terpisah.

Inspo dicoba dengan brief dashboard dan dua pencarian. Hasil yang dikembalikan antara lain halaman careers CIID dan artikel Artforum/compare Capacities, tidak cukup relevan sebagai referensi dashboard operasional. Tidak mengadopsi struktur marketing, ukuran hero, atau spacing hasil tersebut. Referensi utama tetap screenshot pengguna, shell existing, dan standar interaksi Impeccable Operate.

Temuan di atas merekam tahap proposal. Implementasi dan pengujian lokal telah selesai; lihat [validasi dashboard](VALIDASI-DASHBOARD-UX.md) untuk hasil aktual. Pemeriksaan lokal tidak memverifikasi keadaan VPS atau menggantikan pengujian perangkat nyata.
