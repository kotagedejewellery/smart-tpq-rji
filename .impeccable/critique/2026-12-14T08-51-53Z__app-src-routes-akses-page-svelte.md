---
target: "re-audit #11 RJI Smart TPQ /akses"
total_score: 26
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 1
target_identity: "file:E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
target_fingerprint: "sha256:0d401529ee4b2f8deaeb5a40630c07cce6d6373459dfcf868d0ec59f7aac9505"
target_path: "E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
timestamp: 2026-12-14T08-51-53Z
slug: app-src-routes-akses-page-svelte
---
# Re-audit #11: RJI Smart TPQ /akses

## Skor kesehatan desain

| # | Heuristik | Skor | Masalah utama |
|---|---|---|---|
| 1 | Visibilitas status sistem | 3 | Chip status, hitungan langsung, "Belum disimpan" kuat; peringatan "Pilihan berubah" di presensi terselip dalam paragraf samar |
| 2 | Kesesuaian dengan dunia nyata | 3 | Istilah TPQ tepat; kode H/EV/TB tak pernah dijelaskan, wali melihat istilah sistem ("Santri terhubung") |
| 3 | Kontrol dan kebebasan pengguna | 3 | Batal di semua dialog, konfirmasi buang perubahan, revisi; tidak ada undo setelah simpan |
| 4 | Konsistensi dan standar | 2 | Kelancaran = select, Kehadiran = tombol radio; aksi baris beda bentuk di Kelas/Santri/Akun; huruf kapital menu campur |
| 5 | Pencegahan error | 3 | Konfirmasi menyebut data dan akibatnya; jilid/halaman diketik dari ingatan; konfirmasi hapus presensi memakai tanggal ISO |
| 6 | Mengenali, bukan mengingat | 2 | Bacaan terakhir tidak tampil saat mencatat; kode presensi harus dihafal |
| 7 | Fleksibilitas dan efisiensi | 2 | Ada "Tandai semua hadir", "Buka rapor berikutnya"; bacaan tidak dibawa dari pertemuan sebelumnya |
| 8 | Estetika dan minimalis | 3 | Tenang dan rapi; tiap view mengulang tujuannya dua kali, presensi dibuka 4 kalimat penafian |
| 9 | Pemulihan dari error | 3 | Ringkasan error bertaut, "Wajib diisi." inline, fokus ke isian pertama yang salah |
| 10 | Bantuan dan dokumentasi | 2 | "Cara membaca ringkasan" bagus; kode presensi tanpa bantuan |
| **Total** | | **26/40** | **Acceptable** |

## Kekhasan desain

Isi dan alur jelas untuk TPQ ini (sapaan Ustadzah, Iqro/Jilid/Halaman/Kelancaran, rapor Materi pokok/penunjang/Akhlak, kartu "Hari ini" untuk guru, kutipan catatan guru untuk wali). Kerangka visual (sidebar hijau, kartu putih, tile statistik) generik; tenang dan terbaca, wajar untuk mode Operate.

Detector CLI: 0 temuan. Overlay browser: repeated-container-text di #ringkasan (false positive: label grafik), nested-cards di .report-actions dan ul.records-rows (false positive: bilah aksi dan daftar), .teacher-record dl > div (nyata, minor), .guardian-card (nyata: kartu di dalam kartu). Ukur: tidak ada overflow di 390/320, semua target sentuh ≥44px, kontras lolos (kecuali tombol disabled 4.41:1, dikecualikan WCAG). Teks tombol .record-actions masih 13px.

## Yang sudah bagus

1. Pencatatan di ponsel sesuai kondisi kelas: baris jadi kartu, radio kehadiran 44px, bilah lengket 68px, tanpa overflow di 320.
2. Konfirmasi berisiko tinggi konkret: menyebut santri, semester, revisi, rata-rata, predikat, dan akibatnya; fokus awal di Batal.
3. Dasbor per peran: admin "Menunggu pengesahan", guru kelas hari ini, wali cerita satu anak.

## Masalah prioritas

1. [P1] Saat mencatat pembelajaran, bacaan terakhir tidak ditampilkan. Entri baru kosong (lib/server/lessons.ts:259-260); guru dengan 20 santri mengetik ~60 nilai dari ingatan. Data sudah ada (dasbor wali menampilkan "Bacaan terakhir"). Perbaikan: tampilkan "Terakhir: Jilid 3 hal. 12 · Lancar" di bawah nama; opsional isi awal jilid. Perintah: $impeccable shape / harden.
2. [P2] Kelancaran berupa select sementara Kehadiran tombol radio (+page.svelte:1242). Perbaikan: radio dua pilihan Lancar / Belum lancar. Perintah: $impeccable polish.
3. [P2] Kode presensi H/EV/TB tak dijelaskan dan view dibuka paragraf penafian 4 kalimat (+page.svelte:1215). Perbaikan: legenda satu baris, penafian ke disclosure "Cara membaca". Perintah: $impeccable clarify.
4. [P2] Alur pengembalian rapor admin: alasan di input satu baris (+page.svelte:1206), tombol Kembalikan nonaktif tanpa penjelasan, rata-rata/predikat tampil dua kali. Perbaikan: textarea, petunjuk, hapus duplikat. Perintah: $impeccable clarify.
5. [P3] Di ponsel daftar pertemuan tetap di atas editor (hingga 25 item), editor bisa jauh di bawah. Perbaikan: ciutkan daftar saat editor terbuka. Perintah: $impeccable layout.

## Persona

- Alex (admin): tidak ada Sahkan massal; aksi baris beda bentuk di tiap layar.
- Sam (aksesibilitas): label 12-13px samar (tren, chip, tombol aksi baris 13px); di rapor ponsel label rata atas, input rata tengah.
- Casey (ponsel): header 64px + bilah 68px makan ~21% layar 320; Kelancaran via select.
- Guru mencatat kelas di ponsel: harus mengingat jilid/halaman tiap anak; kewajiban 3 isian baru terlihat setelah Kirim.

## Catatan kecil

- Konfirmasi hapus presensi memakai tanggal ISO (+page.svelte:915).
- Tiap view mengulang tujuan (subjudul H1 + intro panel).
- "Kehadiran periode ini" jauh dari nilai.
- Bilah aksi wali di rapor hanya berisi Cetak dan mengulang nama.
- Filter Bulan/Tahun wali di atas kartu anak.
- Huruf kapital menu campur ("Daftar santri" vs "Laporan Kelas").
- Baris Kelas tanpa jumlah santri/guru.
- .guardian-card kartu di dalam kartu; .record-actions button 13px.

## Pertanyaan

1. Jika sistem tahu halaman terakhir tiap anak, kenapa guru mengetiknya? Bisakah mencatat menjadi "konfirmasi atau ubah"?
2. Untuk siapa ringkasan bulanan di dasbor guru dan wali yang harus digulir setiap hari?
3. Perlukah wali melihat ketidakpastian aturan ("masih menunggu ketetapan TPQ")?
