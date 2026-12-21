# Email reset kata sandi dan pemulihan admin

Diperbarui 21 Desember 2026.

Panduan ini untuk pengelola server `smart-tpq.kotagedejewellery.tech`. Isinya:
- cara mengaktifkan "Lupa kata sandi" lewat email (Resend);
- cara menguji, mematikan, atau mengganti key email;
- cara memulihkan kata sandi admin.

Operasi umum ada di [panduan operasional](PANDUAN-OPERASIONAL.md), dan pemasangan server baru di [panduan pemasangan server](DEPLOYMENT-MANUAL-VPS1.md).

Fitur ini sudah ada di kode sejak migrasi `024_password_reset.sql`, yang kini bagian dari riwayat migrasi dan diterapkan otomatis bersama migrasi lain. **Mengaktifkan email tidak memerlukan deploy kode maupun migrasi**; cukup menambah dua variabel lalu membuat ulang container aplikasi.

Pada contoh di bawah, `domain-tpq` adalah domain milik TPQ untuk pengirim email. Ganti dengan domain sebenarnya.

## Cara kerja

| Bagian | Perilaku |
|---|---|
| **Lupa kata sandi (guru dan wali)** | Muncul di halaman masuk hanya bila email aktif. Pengguna memasukkan email lalu menerima tautan. Tautan berlaku 1 jam dan hanya dapat dipakai sekali. Setelah kata sandi baru disimpan, semua sesi lama keluar. |
| **Admin** | Tidak menerima email reset. Pemulihan admin dilakukan di server (lihat [bagian D](#d-pemulihan-kata-sandi-admin)). |
| **Reset oleh admin** | Kata sandi yang diatur admin untuk guru atau wali bersifat sementara. Saat masuk, pengguna langsung diarahkan ke **Ganti kata sandi sementara**; halaman lain tertutup sampai kata sandi baru (yang berbeda) disimpan. |
| **Panjang kata sandi** | 8–128 karakter untuk semua peran. |

**Pengamanan:**
- Jawaban halaman "Lupa kata sandi" selalu sama untuk email apa pun: terdaftar, tidak terdaftar, milik admin, atau milik akun nonaktif. Halaman ini tidak bisa dipakai untuk menebak email yang terdaftar.
- Email hanya dikirim ke akun guru atau wali yang aktif, paling sering satu email per akun setiap 2 menit.
- Permintaan reset dibatasi 5 kali per 15 menit per alamat IP.
- Tautan yang belum dipakai langsung batal jika admin menonaktifkan akun atau mengatur kata sandi sementara.
- Email hanya berisi nama akun dan tautan, tanpa data santri. Alamat tautan memakai `ORIGIN` dari `compose.production.yml`.

Jika `RESEND_API_KEY` atau `EMAIL_FROM` kosong, tautan "Lupa kata sandi" tidak muncul. Pemulihan tetap bisa dilakukan lewat admin.

## A. Siapkan Resend

Dikerjakan di browser, sebaiknya sehari sebelum mengaktifkan, karena verifikasi DNS bisa memakan waktu.

1. **Akun**
   - Daftar di [resend.com](https://resend.com) memakai email pengelola TPQ, bukan email pribadi.
   - Aktifkan 2FA.
   - Periksa batas kirim paket gratis; untuk reset kata sandi biasanya sudah cukup.
2. **Domain pengirim**
   - Buka **Domains → Add Domain** dan pakai subdomain khusus, misalnya `mail.domain-tpq`, supaya reputasi dan kotak surat domain utama tidak terganggu.
   - Jika ada pilihan region, pilih yang terdekat dengan Indonesia.
3. **Record DNS.** Resend menampilkan record kurang lebih seperti tabel di bawah. Salin nilainya **persis dari dashboard Resend**.

   | Tipe | Nama (host) | Isi | Fungsi |
   |---|---|---|---|
   | MX | `send.mail` | `feedback-smtp.<region>.amazonses.com`, prioritas 10 | Pantulan email |
   | TXT | `send.mail` | `v=spf1 include:amazonses.com ~all` | SPF |
   | TXT | `resend._domainkey.mail` | kunci panjang `p=MIGf...` | DKIM |

   Tambahkan record itu di panel DNS:
   - Host cukup `send.mail`, karena kebanyakan panel menambahkan domain otomatis.
   - Di Cloudflare, record ini jangan di-proxy.
   - Jangan mengubah MX domain utama.
   - Jika belum ada `_dmarc`, tambahkan TXT `v=DMARC1; p=none;`.

   Setelah itu pilih **Verify DNS Records** dan tunggu sampai statusnya **Verified**.
4. **API key**
   - Buka **API Keys → Create API Key**, dengan nama `smart-tpq-production`, izin **Sending access** saja, dan domain hanya `mail.domain-tpq`.
   - Key (diawali `re_`) hanya ditampilkan sekali. Simpan di password manager, jangan di chat atau dokumen.
5. **Alamat pengirim**, misalnya `RJI Smart TPQ <no-reply@mail.domain-tpq>`. Domainnya harus yang sudah Verified. Beri tahu guru dan wali alamat pengirim resmi ini, karena tautan di email mengarah ke domain yang berbeda.

## B. Aktifkan di server

```bash
cd /opt/apps/sistem-smart-tpq
compose=(docker compose -p sistem-smart-tpq --env-file .env.production -f compose.production.yml)
```

### B1. Uji key dari server (disarankan)

Key dikirim lewat stdin, jadi tidak muncul di daftar proses maupun riwayat shell:

```bash
read -rsp 'Key: ' k; echo
printf 'Authorization: Bearer %s\n' "$k" | curl -sS https://api.resend.com/emails -H @- \
  -H 'Content-Type: application/json' \
  -d '{"from":"RJI Smart TPQ <no-reply@mail.domain-tpq>","to":["email-anda@contoh.com"],"subject":"Uji Resend RJI Smart TPQ","text":"Uji pengiriman berhasil."}'
echo; unset k
```

- **Berhasil:** keluar `{"id":"..."}` dan email sampai (periksa juga folder spam).
- **Ditolak (403 atau 422):** biasanya domain belum Verified, atau alamat `from` memakai domain lain.

### B2. Simpan rahasia

`.env.production` sudah memuat baris `RESEND_API_KEY=` dan `EMAIL_FROM=` bila dibuat dari contoh atau panduan pemasangan. Isi baris yang ada; jangan menambah baris ganda.

```bash
grep -c '^RESEND_API_KEY=' .env.production   # 1 = edit baris itu dengan nano; 0 = tambahkan baris baru
nano .env.production                          # isi RESEND_API_KEY=re_... dan EMAIL_FROM="RJI Smart TPQ <no-reply@mail.domain-tpq>"
chmod 600 .env.production
grep -q '^RESEND_API_KEY=re_' .env.production && echo 'key tersimpan'
grep '^EMAIL_FROM=' .env.production
"${compose[@]}" config -q && echo 'konfigurasi valid'
```

Nilai `EMAIL_FROM` diberi tanda kutip karena mengandung spasi dan `< >`.

### B3. Buat ulang container aplikasi

Nilai baru di `.env.production` hanya terbaca setelah container dibuat ulang. Database tidak tersentuh.

```bash
"${compose[@]}" up -d --no-deps app
"${compose[@]}" ps
"${compose[@]}" exec -T app sh -c 'test -n "$RESEND_API_KEY" && test -n "$EMAIL_FROM" && echo "email aktif"'
```

## C. Uji

Gunakan akun uji, bukan akun guru atau wali asli.

1. Buka halaman masuk. Tautan **Lupa kata sandi** harus tampil.
2. Minta reset untuk akun guru uji, buka email, lalu klik tautannya. Simpan kata sandi baru dan masuk dengan kata sandi itu.
3. Buka lagi tautan yang sama. Halaman harus menyatakan tautan tidak valid atau sudah dipakai.
4. Minta reset untuk email admin. Pesannya harus sama, tetapi tidak ada email yang masuk.
5. Sebagai admin, atur kata sandi sementara untuk akun wali uji, lalu masuk sebagai wali itu. Halaman harus langsung menuju **Ganti kata sandi sementara**.

Jika email tidak sampai:
- Periksa log aplikasi: `"${compose[@]}" logs --tail=100 app | grep 'Password reset email failed'`. Log ini mencatat status dari Resend tanpa tautan.
- Periksa menu **Emails/Logs** di Resend, dan pastikan domain masih Verified.

## D. Pemulihan kata sandi admin

Gunakan hanya jika admin lupa kata sandi. Skrip meminta kata sandi baru dua kali tanpa menampilkannya, lalu mengakhiri semua sesi admin tersebut:

```bash
cd /opt/apps/sistem-smart-tpq
docker compose -p sistem-smart-tpq --env-file .env.production -f compose.production.yml run --rm --no-deps --entrypoint node app scripts/reset-admin-password.mjs --target db:5432/tpq email-admin@domain-tpq
```

Skrip menolak bila:
- target database tidak cocok;
- kedua kata sandi berbeda atau panjangnya di luar 8–128 karakter;
- email bukan milik akun admin.

Setiap pemulihan dicatat di `password_change_audit` dengan `method = 'server'`.

## E. Jika ada masalah

- **Email perlu dimatikan sementara.** Kosongkan nilai `RESEND_API_KEY` di `.env.production`, lalu jalankan `"${compose[@]}" up -d --no-deps app`. Tautan "Lupa kata sandi" hilang dan pemulihan kembali lewat admin.
- **Key bocor.** Hapus key di **Resend → API Keys**, buat key baru, ganti baris `RESEND_API_KEY` (B2), lalu buat ulang container (B3).
- **Ganti domain pengirim.** Ulangi bagian A untuk domain baru, ubah `EMAIL_FROM`, lalu buat ulang container.

Jangan mereset database, menghapus volume, atau menghapus baris `migration_history` untuk mengatasi masalah email. Masalah email tidak menyentuh data.

## Catatan untuk arsip

Catat:
- tanggal pengaktifan;
- domain pengirim;
- ID email uji dari B1 (bukan key);
- hasil uji bagian C;
- siapa yang memegang akun Resend.
