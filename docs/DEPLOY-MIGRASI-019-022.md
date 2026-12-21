# Arsip: deploy migrasi 019–022 (Desember 2026)

Status: **arsip**, diperbarui 21 Desember 2026. Jangan dijalankan ulang.

Dokumen ini mencatat cara migrasi 019–022 diterapkan ke `smart-tpq.kotagedejewellery.tech` sekitar 10 Desember 2026, sebelum deploy otomatis menerapkan migrasi. Saat itu setiap migrasi baru sengaja menghentikan deploy (*Riwayat migrasi berbeda*), lalu pengelola melakukan backup dan menjalankan migrasi secara manual di VPS.

**Cara yang berlaku sekarang:**
- Migrasi baru yang hanya menambah struktur diterapkan otomatis saat deploy, setelah database disalin (`pg_dump`). Lihat [panduan operasional, bagian 3](PANDUAN-OPERASIONAL.md#3-deploy-otomatis).
- Migrasi berisiko atau riwayat yang tidak cocok tetap menghentikan deploy. Prosedur manualnya, termasuk pengecekan, backup, dan penanganan masalah dari dokumen ini, kini ada di [panduan operasional, bagian 4](PANDUAN-OPERASIONAL.md#4-migrasi-manual).

## Isi pembaruan

Fitur yang dibawa:
- ubah/hapus data dengan audit;
- tombol tampilkan/sembunyikan kata sandi;
- tata letak daftar dengan panel samping.

| Migrasi | Isi | Dampak pada data existing |
|---|---|---|
| `019_class_status.sql` | Kolom `school_class.active` (default `true`) dan tabel `class_audit` | Semua kelas existing otomatis aktif. |
| `020_record_edit_audit.sql` | Tabel `student_deletion_audit` dan `account_profile_audit` | Hanya menambah tabel kosong. |
| `021_record_deletion_audit.sql` | Tabel `record_deletion_audit` | Hanya menambah tabel kosong. |
| `022_period_deletion_audit.sql` | Memperluas aturan `record_deletion_audit` agar dapat mencatat penghapusan periode | Hanya mengganti aturan isian tabel yang masih kosong. |

Keempatnya hanya menambah atau melonggarkan struktur. Aplikasi versi lama tetap berjalan setelah migrasi diterapkan.

## Langkah yang dulu dijalankan

1. Commit dan push. Job `check` lulus, sedangkan job `deploy` berhenti dengan pesan *Riwayat migrasi berbeda*.
2. Di VPS:
   - memastikan riwayat berhenti di `018_student_temporary_identifier.sql`;
   - membuat backup (Restic atau dump lokal);
   - `compose build app`;
   - `scripts/migrate.mjs --target db:5432/tpq`.

   Hasil yang diharapkan: empat baris `Diterapkan: …`, `migration_history` berisi 22 baris, dan semua kelas berstatus aktif.
3. Menjalankan ulang workflow sampai aplikasi *healthy*.
4. Menguji sebagai admin dengan data uji:
   - ikon mata di halaman login;
   - tambah, ubah, dan hapus kelas serta santri uji (santri yang punya riwayat ditolak);
   - label "Dipakai rapor" pada periode;
   - hapus draf pertemuan;
   - entri Riwayat Audit;
   - akses guru tetap normal.

Sebelumnya, jalur 018 → 022 sudah diuji di database PostgreSQL 18 sekali pakai berisi data sintetis. Keempat migrasi berhasil dan semua kelas tetap aktif.

Dokumen ini tidak memuat bukti pelaksanaan di VPS, seperti hash commit, nama backup, atau keluaran migrasi. Bila bukti itu dicatat pengelola, simpan bersama arsip operasional.
