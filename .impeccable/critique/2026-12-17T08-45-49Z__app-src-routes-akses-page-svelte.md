---
target: "Pembelajaran (/akses#pembelajaran)"
total_score: 26
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
target_fingerprint: "sha256:b0b4f88b9509a09236642ddd610a91f5fda1d77d021723a2e3f678877e3c1f9f"
target_path: "E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
timestamp: 2026-12-17T08-45-49Z
slug: app-src-routes-akses-page-svelte
---
Method: dual-agent (A: design review · B: detector + browser)

Cakupan: Pembelajaran (/akses#pembelajaran) — pilih kelas & pertemuan, isi kehadiran/capaian/kelancaran, simpan draf, kirim, koreksi. Guru 1280 & 390, admin sekilas. Data sintetis (2 kelas, 12 santri, 7 pertemuan terkirim, 1 draf kemarin).

## Design Health Score: 26/40 (Acceptable)
| # | Heuristik | Skor | Isu utama |
|---|---|---|---|
| 1 | Status sistem | 3 | Bilah "Kehadiran 9/9" hanya menghitung kehadiran; Kirim lalu gagal "Periksa 10 isian" |
| 2 | Bahasa pengguna | 3 | Jilid/halaman/Lancar tepat; NIS sementara tampil sebagai ID-SEMENTARA-<uuid> 2–3 baris |
| 3 | Kontrol pengguna | 3 | Draf, Batalkan koreksi, konfirmasi buang baik; Hapus draf jauh di bawah |
| 4 | Konsistensi | 3 | Baris terkirim (read-only) memakai gaya disabled opacity 0.55; dua tombol primer di layar kelas |
| 5 | Pencegahan error | 3 | Rekap di konfirmasi kirim bagus; draf hari lalu yang belum dikirim tidak ditandai |
| 6 | Pengenalan | 3 | "Terakhir: Jilid 3 hal. 18" sangat baik; Halaman tanpa saran |
| 7 | Efisiensi | 2 | ±4 aksi per santri hadir; satu-satunya aksi massal "Tandai semua hadir" |
| 8 | Estetika minimalis | 2 | UUID NIS, paragraf pengantar ganda, kolom Catatan terpotong di 1280, daftar pertemuan tetap terbuka di desktop |
| 9 | Pemulihan error | 2 | Ringkasan error di atas panel; di ponsel field yang difokus tertutup bilah sticky (WCAG 2.4.11) |
| 10 | Bantuan | 2 | Format Jilid tidak dijelaskan; arti "Lancar" tidak dijelaskan; minimal 3 karakter alasan koreksi tak disebut |

## Design specificity
Sebagian besar khas produk: baris "Terakhir", prefill Jilid, baris ringkas di ponsel, chip kehadiran berwarna, rekap saat kirim, koreksi beralasan. Generik: desktop berupa grid tabel 9 kolom ala CRUD admin, dua paragraf pengantar.
Detector: CLI 0 temuan; CDP 0 temuan di 4 keadaan × 2 viewport (kontrol uji positif terbukti bekerja). Kontras teks ≥5.9:1; semua kontrol ≥44px; tanpa overflow halaman di 390/320. Masalah terukur: tabel 997px dalam wadah 915px di 1280 (Catatan terpotong); pertemuan terkirim di 390 = 4243px (±5 layar) karena semua baris terbuka; baris diperluas 469px.

## Priority issues
1. [P1] Penghitung "Kehadiran x/9" menyesatkan dan error jauh dari tombol Kirim. Fix: hitung kesiapan ("Siap kirim 4/9"), saat gagal tampilkan "5 santri belum lengkap · Berikutnya" di bilah sticky yang melompat ke baris berikutnya.
2. [P1] Di ponsel field tidak valid yang difokus tertutup bilah Simpan/Kirim. Fix: scroll-margin-bottom setinggi bilah + scroll baris ke tengah.
3. [P1] Draf hari lalu yang belum dikirim tidak ditandai. Fix: pemberitahuan amber "Draf 16 Des belum dikirim (5 santri belum dicatat) · Lanjutkan" di daftar pertemuan (dan kartu Hari ini); saat ada, jadi satu-satunya tombol primer.
4. [P2] Pertemuan terkirim tampil dengan gaya disabled pudar (chip Izin ±2:1) dan di ponsel semua baris terbuka. Fix: tampilan read-only penuh kontras — nilai terpilih sebagai teks/chip, baris ringkas; sembunyikan "Tandai semua hadir" bila 0 belum dicatat.
5. [P2] Kebisingan desktop: NIS sementara UUID, Catatan terpotong, daftar pertemuan selalu terbuka di atas editor. Fix: tampilkan "NIS belum ada" untuk NIS sementara, lipat daftar pertemuan seperti ponsel, Catatan menyesuaikan lebar.

## Persona red flags
Casey (guru di ponsel): pesan "5 santri ditandai hadir" muncul di luar layar; 5 baris terbuka sekaligus (±4400px); Jilid keyboard teks, Halaman numerik → keyboard berganti tiap baris; field fokus tertutup bilah.
Jordan (pertama kali): tidak ada kelas terpilih otomatis; "Pertemuan 1" & "Nomor pertemuan pada tanggal itu" perlu ditebak; dua tombol hijau primer.
Sam (keyboard/pembaca layar): fieldset.lesson-fields tanpa legend; region tabel menambah tab stop tanpa guna di ponsel; jumlah error tidak terdengar saat fokus lompat ke field.

## Minor
h2 tersembunyi "Pembelajaran tersimpan" tidak sesuai isi; textarea alasan koreksi menyempitkan bilah sticky; Halaman max 100000 tidak realistis; "Simpan koreksi" disabled tanpa petunjuk minimal 3 karakter.

## Pertanyaan
- Haruskah Halaman otomatis terisi halaman terakhir (+1 bila Lancar)?
- Haruskah desktop juga memakai ritme kartu per santri yang sudah berhasil di ponsel?
- "Selesai" bagi guru: semua sudah diabsen, atau semua siap dikirim?
