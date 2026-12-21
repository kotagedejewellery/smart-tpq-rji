# Panduan uji pengguna: satu guru dan satu wali

Diperbarui 21 Desember 2026.

Panduan ini untuk satu putaran uji singkat RJI Smart TPQ bersama **satu guru (wali kelas)** dan **satu wali santri**. Uji ini tidak menilai orangnya. Tujuannya:
- melihat bagian aplikasi yang masih membingungkan;
- memastikan fitur yang sudah dibangun cocok dengan kebiasaan di TPQ;
- mengambil dua keputusan produk yang masih tertunda:
  1. Apa yang seharusnya terjadi **setelah guru menekan "Kirim pertemuan"**? Sekarang aplikasi hanya menampilkan pesan "Pertemuan dikirim."
  2. Apakah **kalimat pembuka dasbor** perlu berbeda untuk guru dan wali? Sekarang semua peran melihat "Pantau pembelajaran dan perkembangan santri dalam satu tempat."

Uji ini berbeda dari [uji penerimaan](UJI-PENERIMAAN.md). Uji penerimaan memeriksa apakah aturan sistem benar. Uji ini memeriksa apakah guru dan wali bisa memakainya tanpa bantuan.

Satu sesi sekitar 35 menit untuk guru dan 20 menit untuk wali. Hasilnya diisi di lembar catatan di bagian akhir.

## Sebelum sesi

**Gunakan server uji, bukan data produksi.** Pertemuan yang sudah dikirim tidak dapat dihapus, hanya dikoreksi dengan alasan, dan tercatat di riwayat audit. Bila belum ada server uji, siapkan dulu salinan berisi data contoh.

Jangan berikan [panduan pengguna](PANDUAN-PENGGUNA.md) kepada peserta sebelum sesi, karena yang diuji adalah apakah aplikasi bisa dipahami tanpa panduan. Panduan itu boleh dibagikan setelah sesi selesai.

Siapkan:
- **Akun guru** yang mengampu satu kelas berisi minimal 8 santri contoh, dengan:
  - kelas itu terjadwal **hari ini** di Jadwal KBM pada sesi yang diajar guru tersebut, supaya kartu "Hari ini" dan tanda "Terjadwal" di presensi muncul;
  - hari sesi **bukan hari libur** di menu Semester (termasuk libur nasional dari usulan SKB). Pada hari libur, dasbor menampilkan "Hari libur: …" dan pencatatan tidak wajib, sehingga tugas guru tidak lagi mewakili hari biasa;
  - minimal satu pertemuan **terkirim** sebelumnya, supaya baris "Terakhir: Jilid … hal. …" dan isian otomatis muncul;
  - satu rapor santri berstatus **draf** di kelas tersebut.
- **Akun wali** yang terhubung ke satu santri di kelas itu, dengan:
  - catatan pembelajaran terkirim bulan ini dan bulan lalu, termasuk satu catatan guru;
  - satu rapor yang **sudah disahkan**.
- Ponsel milik peserta bila memungkinkan, karena guru biasanya mencatat dari ponsel di kelas. Untuk tugas QR wali, siapkan rapor itu dalam bentuk cetak atau PDF di layar lain.

Minta izin sebelum merekam layar atau suara. Jangan memotret wajah santri. Pakai nama contoh, bukan nama santri sungguhan.

## Cara memandu

- Bacakan tugas apa adanya. Jangan menyebut nama tombol yang harus ditekan.
- Minta peserta **berpikir keras**: "Ceritakan apa yang Bapak/Ibu lihat dan pikirkan."
- Bila peserta bertanya "harus tekan apa?", jawab: "Menurut Bapak/Ibu, apa yang paling masuk akal?" Bantu hanya bila peserta macet lebih dari 1 menit, lalu catat sebagai **dibantu**.
- Catat kutipan persis, terutama kalimat seperti "saya kira…", "kok…", atau "harusnya…".

## Sesi guru (ponsel, ±35 menit)

**Pembuka (2 menit).** "Bagaimana biasanya Bapak/Ibu mencatat bacaan santri saat ini? Apa yang paling merepotkan?"

**Tugas 1: presensi diri.**
"Bapak/Ibu baru tiba di TPQ. Catat kehadiran Bapak/Ibu hari ini."
Perhatikan:
- Apakah menu **Presensi Guru** ditemukan?
- Apakah arti H, Sesi 1–3, EV, dan TB dipahami tanpa penjelasan?
- Apakah tanda **Terjadwal** membantu?

**Tugas 2: mulai mencatat hari ini.**
"Kelas dimulai. Catat pertemuan hari ini untuk kelas Bapak/Ibu."
Perhatikan:
- Apakah peserta memakai kartu **Hari ini** di dasbor (tombol **Catat hari ini**), atau mencari lewat menu?
- Apakah peserta paham bahwa yang terbuka adalah draf?

**Tugas 3: kehadiran.**
"Semua santri hadir, kecuali satu santri yang izin."
Perhatikan:
- Apakah **Tandai semua hadir** dipakai?
- Apakah mengubah satu santri menjadi Izin terasa mudah?

**Tugas 4: bacaan dan adab.**
"Isi bacaan dan adab hari ini untuk tiga santri. Dua santri lancar dan melanjutkan halaman; satu santri belum lancar dan mengulang halaman yang sama. Satu santri adabnya kurang baik hari ini."

Jilid dan halaman sudah terisi otomatis dari pertemuan terakhir. Halaman maju satu bila pertemuan lalu santri lancar, dan tetap bila belum lancar.

Perhatikan:
- Apakah peserta sadar jilid dan halaman sudah terisi otomatis? Apakah ia memeriksanya, atau langsung percaya?
- Apakah isian otomatis cocok dengan kenyataan? Seberapa sering peserta harus mengubahnya?
- Apakah isian **Adab** (Baik / Tidak baik) dipahami dan terasa wajar diisi setiap pertemuan?
- Apakah tautan **Lengkap x/y** dipakai untuk melompat ke santri yang belum lengkap?

Tanyakan setelah tugas: "Seberapa sering halaman santri bertambah tepat satu dari pertemuan lalu? Kapan biasanya melompat atau mundur?"

**Tugas 5: menyimpan dan mengirim.** *(bahan keputusan 1)*
"Simpan dulu, lalu kirim pertemuan ini."
Perhatikan:
- Apakah peserta paham beda **Simpan draf** dan **Kirim pertemuan**?
- Apakah rekap kehadiran di dialog konfirmasi dibaca?

Setelah pesan "Pertemuan dikirim." muncul, tanyakan: "Setelah ini, biasanya Bapak/Ibu mau ke mana? Apa yang Bapak/Ibu harapkan muncul di layar?"

**Tugas 6: memperbaiki kesalahan.**
"Ternyata halaman salah satu santri keliru. Perbaiki."
Perhatikan: apakah cara mengoreksi pertemuan terkirim ditemukan, dan apakah kewajiban mengisi alasan terasa wajar?

**Tugas 7: rapor.**
"Buka rapor santri yang masih draf, isi nilainya, lalu ajukan."
Perhatikan:
- Apakah peserta paham bahwa Materi Penunjang boleh dikosongkan, sedangkan Materi Pokok dan Akhlak wajib?
- Apakah acuan "adab baik X dari Y pertemuan" membantu mengisi nilai Akhlak?
- Apakah rata-rata dan predikat yang dihitung otomatis dipahami?
- Apakah peserta mengerti bahwa rapor tidak bisa diubah lagi setelah diajukan, kecuali dikembalikan admin?

**Penutup (3 menit).**
- "Bagian mana yang paling cepat? Mana yang paling lambat?"
- "Di dasbor tertulis 'Pantau pembelajaran dan perkembangan santri dalam satu tempat.' Apakah kalimat itu cocok untuk pekerjaan Bapak/Ibu? Kalimat apa yang lebih pas?" *(bahan keputusan 2)*
- "Apakah daftar 'Santri terbaik dan terendah' di dasbor berguna? Apakah ada yang terasa kurang tepat?"

## Sesi wali (ponsel, ±20 menit)

**Pembuka (2 menit).** "Selama ini bagaimana Bapak/Ibu mengetahui perkembangan mengaji anak?"

**Tugas 1: kabar anak hari ini.**
"Bagaimana ananda mengaji hari ini? Lalu, bagaimana kemarin?"
Perhatikan:
- Apakah catatan harian (kehadiran, bacaan, kelancaran, adab, catatan ustadz/ah) dipahami tanpa penjelasan?
- Apakah tombol tanggal untuk melihat hari sebelumnya ditemukan?

**Tugas 2: kabar anak bulan ini.**
"Bagaimana perkembangan ananda bulan ini?" Biarkan peserta membaca dasbor sendiri, lalu minta ia menceritakan ulang.
Perhatikan apakah kehadiran, bacaan terakhir, dan catatan guru terakhir di kartu anak dipahami.

**Tugas 3: bulan lalu.**
"Lihat bagaimana ananda bulan lalu."
Perhatikan:
- Apakah **Lihat bulan lain** ditemukan?
- Apakah perlunya menekan **Muat ulang** setelah memilih bulan terasa aneh?

**Tugas 4: jadwal.**
"Hari apa saja ananda mengaji, dan seragam apa yang dipakai besok?"
Perhatikan apakah menu **Jadwal KBM** ditemukan dan apakah seragamnya terbaca.

**Tugas 5: rapor.**
"Lihat rapor semester ananda, lalu simpan sebagai PDF atau cetak."
Perhatikan:
- Apakah nilai, rata-rata, dan predikat dipahami?
- Apakah **Nasehat dari ustadz/ah** (bagian V di bawah) dibaca?
- Apakah tombol **Cetak / simpan PDF** ditemukan?

**Tugas 6: keaslian rapor.**
"Bila ada yang meragukan rapor ini, bagaimana Bapak/Ibu membuktikan bahwa rapor ini asli?"
Bila peserta tidak menemukan QR sendiri, tunjukkan kode QR di rapor cetak dan minta peserta memindainya dengan kamera ponsel.
Perhatikan:
- Apakah peserta menyadari keberadaan QR?
- Apakah keterangan "Rapor asli dan berlaku" di halaman yang terbuka dipahami?

**Penutup.**
- "Apa yang paling ingin Bapak/Ibu lihat setiap kali membuka aplikasi ini?"
- "Kalimat pembuka di atas: 'Pantau pembelajaran dan perkembangan santri dalam satu tempat.' Apakah terasa ditujukan untuk Bapak/Ibu?" *(bahan keputusan 2)*

## Lembar catatan

Isi satu baris per tugas. Hasil: **B** = berhasil sendiri, **D** = dibantu, **G** = gagal.

| Peserta | Tugas | Hasil (B/D/G) | Waktu kira-kira | Kutipan atau kejadian penting |
|---|---|---|---|---|
| Guru | 1. Presensi diri | | | |
| Guru | 2. Mulai mencatat | | | |
| Guru | 3. Kehadiran | | | |
| Guru | 4. Bacaan dan adab | | | |
| Guru | 5. Simpan dan kirim | | | |
| Guru | 6. Koreksi | | | |
| Guru | 7. Rapor | | | |
| Wali | 1. Kabar hari ini | | | |
| Wali | 2. Kabar bulan ini | | | |
| Wali | 3. Bulan lalu | | | |
| Wali | 4. Jadwal | | | |
| Wali | 5. Rapor dan PDF | | | |
| Wali | 6. Keaslian rapor (QR) | | | |

## Dari pengamatan ke keputusan

Putuskan bersama pengelola TPQ setelah kedua sesi. Pilihan di bawah hanya titik awal.

**Keputusan 1: setelah "Kirim pertemuan".**
- Bila guru ingin **kembali ke dasbor**: tampilkan tombol "Kembali ke Hari ini".
- Bila guru mengajar **beberapa kelas berturut-turut**: tampilkan "Catat kelas berikutnya" selama masih ada kelas yang belum dicatat hari ini.
- Bila guru **puas dengan pesan konfirmasi** saja: tidak perlu diubah.

**Keputusan 2: kalimat pembuka dasbor.**
Catat usulan kalimat dari masing-masing peserta. Bila keduanya merasa kalimat sekarang tidak ditujukan untuk mereka, buat kalimat per peran. Contoh arah:
- guru: tentang kelas hari ini;
- wali: tentang perkembangan ananda.

**Pemeriksaan fitur yang sudah dibangun.** Bila hasilnya tidak cocok, catat sebagai temuan dan putuskan bersama apakah perlu diubah:
- **Halaman otomatis (+1 bila lancar).** Bila guru sering mengubah halaman karena bacaan melompat atau mundur, pertimbangkan isian halaman dibiarkan kosong. Bila guru langsung percaya tanpa memeriksa, perjelas tanda bahwa isian itu terisi otomatis.
- **Arti H/EV/TB.** Bila guru tidak memahami kodenya, perjelas legenda di layar Presensi Guru. Penerimaan resmi artinya tetap termasuk keputusan TPQ yang masih terbuka di [PRD bagian 11](PRD.md#11-keputusan).
- **Adab per pertemuan.** Bila guru merasa terlalu sering atau kurang jelas, catat usulannya.
- **QR rapor.** Bila wali tidak menyadarinya, pertimbangkan keterangan yang lebih jelas di rapor atau saat rapor dibagikan.

Temuan lain cukup dicatat di lembar, lalu diprioritaskan bersama.
