# Deploy reset kata sandi ke VPS 1

Panduan ini untuk pengelola VPS. Isinya cara menerapkan fitur pemulihan kata sandi ke `smart-tpq.kotagedejewellery.tech`, mulai dari menyiapkan Resend, mengatur VPS, menjalankan migrasi `024`, sampai menguji hasilnya. Langkah umum persiapan VPS ada di [DEPLOYMENT-MANUAL-VPS1.md](DEPLOYMENT-MANUAL-VPS1.md). Alur migrasi manualnya sama dengan [DEPLOY-MIGRASI-019-022.md](DEPLOY-MIGRASI-019-022.md).

Pada contoh di bawah, `domain-tpq` adalah domain milik TPQ. Ganti dengan domain sebenarnya.

## Yang berubah

| Bagian | Perilaku |
|---|---|
| **Lupa kata sandi (guru dan wali)** | Halaman masuk menampilkan tautan **Lupa kata sandi**. Pengguna memasukkan email lalu menerima tautan lewat Resend. Tautan berlaku 1 jam dan hanya dapat dipakai sekali. Setelah kata sandi baru disimpan, semua sesi lama keluar. |
| **Admin** | Admin tidak menerima email reset. Pemulihan admin dilakukan di server dengan `scripts/reset-admin-password.mjs` (lihat [Pemulihan kata sandi admin](#pemulihan-kata-sandi-admin)). |
| **Reset oleh admin** | Kata sandi yang diatur admin untuk guru atau wali kini bersifat **sementara**. Saat masuk, pengguna langsung diarahkan ke halaman **Ganti kata sandi sementara**. Halaman dan API lain tertutup sampai kata sandi baru disimpan, dan kata sandi baru harus berbeda dari kata sandi sementara. |
| **Panjang kata sandi** | Minimal **8** karakter (sebelumnya 12) dan maksimal 128 karakter untuk semua peran. Kata sandi yang sudah ada tetap berlaku. |

Pengamanan:

- Jawaban halaman **Lupa kata sandi** selalu sama untuk email apa pun: terdaftar, tidak terdaftar, milik admin, maupun milik akun nonaktif. Jadi halaman ini tidak dapat dipakai untuk menebak email yang terdaftar.
- Email hanya dikirim ke akun guru atau wali yang aktif, paling sering satu email per akun setiap 2 menit.
- Permintaan reset dibatasi 5 kali per 15 menit per alamat IP.
- Tautan yang belum dipakai langsung batal jika admin menonaktifkan akun atau mengatur kata sandi sementara.
- Email hanya berisi nama akun dan tautan, tanpa data santri.

Jika `RESEND_API_KEY` atau `EMAIL_FROM` kosong, tautan **Lupa kata sandi** tidak muncul dan pemulihan tetap lewat admin seperti sebelumnya.

## Migrasi `024_password_reset.sql`

| Isi | Dampak pada data existing |
|---|---|
| Kolom `user_role.must_change_password` (default `false`) | Semua akun existing tidak diwajibkan ganti kata sandi. |
| Kolom `password_change_audit.method` (default `'self'`) | Riwayat lama tercatat sebagai perubahan oleh pemilik akun. |

Migrasi ini hanya **menambah** kolom dengan nilai default. Tidak ada data yang diubah atau dihapus. Aplikasi versi lama tetap berjalan setelah migrasi diterapkan.

**Urutan wajib:** migrasi harus diterapkan **sebelum** aplikasi baru dijalankan. Aplikasi baru membaca kolom `must_change_password` pada setiap permintaan dari pengguna yang sudah masuk.

## Variabel environment

Hanya dua baris baru di `.env.production`. Variabel yang sudah ada tidak diubah.

| Variabel | Isi | Keterangan |
|---|---|---|
| `RESEND_API_KEY` | API key dari Resend, diawali `re_` | Rahasia. Gunakan key dengan izin **Sending access** saja. |
| `EMAIL_FROM` | Nama dan alamat pengirim, misalnya `"RJI Smart TPQ <no-reply@mail.domain-tpq>"` | Domain setelah `@` harus domain yang sudah **Verified** di Resend. Pakai tanda kutip karena ada spasi dan tanda `< >`. |

Isi akhir `.env.production`:

```bash
POSTGRES_PASSWORD=...        # sudah ada, jangan diubah
BETTER_AUTH_SECRET=...       # sudah ada, jangan diubah
RESEND_API_KEY=re_...        # baru
EMAIL_FROM="RJI Smart TPQ <no-reply@mail.domain-tpq>"   # baru
```

`ORIGIN` dan `DATABASE_URL` tidak perlu ditambahkan karena sudah diatur di `compose.production.yml`. Alamat pada tautan email otomatis memakai `ORIGIN` (`https://smart-tpq.kotagedejewellery.tech`). Masa berlaku tautan dan batas permintaan sudah ditetapkan di kode.

Urutan keseluruhan:

1. Siapkan Resend (bagian A).
2. Commit dan push dari komputer Windows (bagian B).
3. Di VPS: tambahkan rahasia, uji Resend, backup, build, migrasi, lalu jalankan aplikasi baru (bagian C).
4. Uji setelah deploy (bagian D).

Perkirakan 30–45 menit, ditambah waktu tunggu verifikasi DNS. Bagian A sebaiknya dikerjakan sehari sebelumnya.

## A. Konfigurasi Resend

Langkah ini dikerjakan di browser.

### A1. Buat akun

1. Daftar di [resend.com](https://resend.com) memakai email pengelola TPQ, bukan email pribadi, supaya akun tidak hilang saat pengurus berganti.
2. Aktifkan 2FA di **Settings → Security**.
3. Periksa batas kirim paket gratis di halaman pricing Resend. Untuk reset kata sandi guru dan wali biasanya sudah cukup.

### A2. Tambahkan domain pengirim

1. Buka **Domains → Add Domain**.
2. Gunakan **subdomain khusus pengiriman**, misalnya `mail.domain-tpq`.
   - Reputasi pengiriman terpisah dari domain utama.
   - Kotak surat yang sudah ada di domain utama tidak terganggu.
3. Jika ada pilihan **Region**, pilih yang terdekat dengan Indonesia, misalnya Tokyo.
4. Resend menampilkan tiga record DNS, kurang lebih seperti ini:

| Tipe | Nama (host) | Isi | Fungsi |
|---|---|---|---|
| MX | `send.mail` | `feedback-smtp.<region>.amazonses.com`, prioritas 10 | Pantulan email |
| TXT | `send.mail` | `v=spf1 include:amazonses.com ~all` | SPF |
| TXT | `resend._domainkey.mail` | kunci panjang `p=MIGf...` | DKIM |

Tabel di atas hanya contoh bentuknya. Salin nilainya **persis dari dashboard Resend**, karena isinya bisa berbeda per akun dan region.

### A3. Pasang record di pengelola DNS

1. Masuk ke panel DNS domain (registrar atau Cloudflare), lalu tambahkan ketiga record tadi.
   - Banyak panel otomatis menambahkan nama domain di belakang host. Jadi isi host cukup `send.mail`, bukan `send.mail.domain-tpq`.
   - Di Cloudflare, record TXT dan MX tidak di-proxy.
2. **Jangan mengubah** MX domain utama. MX dari Resend hanya untuk subdomain `send.mail`.
3. Disarankan: jika domain belum memiliki record `_dmarc`, tambahkan TXT `_dmarc` berisi `v=DMARC1; p=none;`. Jika sudah ada, biarkan.
4. Kembali ke Resend dan pilih **Verify DNS Records**. Tunggu sampai status domain **Verified**. Biasanya hanya beberapa menit, tetapi bisa sampai 48 jam.

### A4. Buat API key

1. Buka **API Keys → Create API Key**.
   - Name: `smart-tpq-production`
   - Permission: **Sending access**, bukan Full access.
   - Domain: hanya `mail.domain-tpq`.
2. Salin key yang diawali `re_`. **Key hanya ditampilkan sekali.** Simpan sementara di password manager, jangan di chat, email, atau dokumen.

### A5. Tentukan alamat pengirim

Contoh: `RJI Smart TPQ <no-reply@mail.domain-tpq>`. Domain setelah `@` harus sama dengan domain yang sudah **Verified**.

Tautan di dalam email mengarah ke `smart-tpq.kotagedejewellery.tech`, yang berbeda dari domain pengirim. Karena itu nama pengirim "RJI Smart TPQ" penting agar penerima mengenali email ini. Beri tahu guru dan wali alamat pengirim resminya.

## B. Commit dan push

Langkah ini dikerjakan di komputer Windows. Pastikan file berikut ikut di-stage:

- `app/migrations/024_password_reset.sql` (wajib);
- perubahan di `app/src/` dan `app/scripts/`;
- `compose.production.yml`, `compose.vps.yaml`, `.env.production.example`, `.env.vps.example`;
- `docs/DEPLOY-RESET-KATA-SANDI.md`.

Jangan sertakan `.env.production` atau API key. Setelah push, buka **GitHub → Actions → Deploy Production**:

- Job **check** harus lulus. Jika gagal, berhenti di sini; belum ada yang berubah di VPS.
- Job **deploy** diharapkan gagal dengan pesan *Riwayat migrasi berbeda*. Ini pengaman: kode di VPS sudah baru, tetapi aplikasi lama masih berjalan.

Jika job deploy gagal karena alasan **lain** (misalnya SSH, `git merge`, atau folder kotor), jangan lanjut. Baca log dan selesaikan penyebabnya dulu.

**Jangan mengubah isi file migrasi setelah diterapkan di VPS.** Skrip migrasi memeriksa checksum dan akan menolak berjalan jika file yang sudah diterapkan berubah.

## C. Konfigurasi VPS

Masuk ke VPS, lalu kerjakan langkah berikut secara berurutan.

### C1. Periksa kondisi

```bash
cd /opt/apps/sistem-smart-tpq
compose=(docker compose -p sistem-smart-tpq --env-file .env.production -f compose.production.yml)

git log -1 --oneline            # harus commit yang baru di-push
git status --short              # harus kosong
ls app/migrations | tail -2     # harus ada 024_password_reset.sql
"${compose[@]}" ps              # db dan app Up / healthy
"${compose[@]}" exec -T db psql -U tpq -d tpq -At -c "select name from migration_history order by name" | tail -2
```

Baris terakhir seharusnya `023_student_profile.sql`.

- Jika baris terakhir `022_period_deletion_audit.sql`, migrasi 023 belum diterapkan dan akan ikut berjalan pada langkah C5. Ini aman selama backup sudah dibuat.
- Jika lebih lama dari 022, berhenti dan periksa riwayat migrasinya dulu.

### C2. Tambahkan rahasia Resend

Cara berikut tidak menampilkan key di layar maupun di riwayat shell:

```bash
grep -c '^RESEND_API_KEY=' .env.production   # harus 0; jika 1, edit baris yang ada dengan nano
read -rsp 'Tempel RESEND_API_KEY lalu Enter: ' key; echo
printf 'RESEND_API_KEY=%s\nEMAIL_FROM="RJI Smart TPQ <no-reply@mail.domain-tpq>"\n' "$key" >> .env.production
unset key
chmod 600 .env.production
grep -q '^RESEND_API_KEY=re_' .env.production && echo 'key tersimpan'
grep '^EMAIL_FROM=' .env.production
"${compose[@]}" config -q && echo 'konfigurasi valid'
```

### C3. Uji Resend dari VPS (disarankan)

Langkah ini memastikan domain dan key sudah benar sebelum aplikasi baru dijalankan. Key dikirim melalui stdin, jadi tidak muncul di daftar proses:

```bash
read -rsp 'Key: ' k; echo
printf 'Authorization: Bearer %s\n' "$k" | curl -sS https://api.resend.com/emails -H @- \
  -H 'Content-Type: application/json' \
  -d '{"from":"RJI Smart TPQ <no-reply@mail.domain-tpq>","to":["email-anda@contoh.com"],"subject":"Uji Resend RJI Smart TPQ","text":"Uji pengiriman berhasil."}'
echo
unset k
```

- **Berhasil:** keluar `{"id":"..."}` dan email sampai ke kotak masuk. Periksa juga folder spam.
- **Ditolak (403 atau 422):** biasanya domain belum **Verified**, atau alamat `from` tidak memakai domain yang terverifikasi. Perbaiki di Resend dulu sebelum lanjut.

### C4. Backup database (wajib)

Database ini berisi data operasional. Jangan lanjut tanpa backup yang sudah diperiksa.

**Pilihan A: restic**, jika repository backup sudah disiapkan. Ikuti langkah 4 pilihan A di [DEPLOY-MIGRASI-019-022.md](DEPLOY-MIGRASI-019-022.md). Pastikan `TPQ_COMPOSE_FILE` menunjuk ke `compose.production.yml`.

**Pilihan B: dump lokal**, jika restic belum siap. File ini **tidak terenkripsi** dan hanya dapat dibaca pemiliknya:

```bash
umask 077
mkdir -p ~/backups/sistem-smart-tpq
dump=~/backups/sistem-smart-tpq/tpq-sebelum-024-$(date -u +%Y%m%dT%H%M%SZ).dump
"${compose[@]}" exec -T db pg_dump -U tpq -d tpq --format=custom --no-owner --no-privileges > "$dump"
ls -lh "$dump"
"${compose[@]}" exec -T db pg_restore --list < "$dump" | grep -c "TABLE DATA"   # harus lebih dari 0
```

Setelah itu salin file dump ke lokasi lain di luar VPS dengan cara yang aman. Backup yang hanya ada di VPS yang sama bukan perlindungan penuh.

### C5. Build image dan jalankan migrasi

Perintah `build` **tidak** me-restart aplikasi yang sedang berjalan.

```bash
"${compose[@]}" build app
"${compose[@]}" run --rm --no-deps --entrypoint node app scripts/migrate.mjs --target db:5432/tpq
```

Keluaran yang diharapkan:

```text
Diterapkan: 024_password_reset.sql
Pemeriksaan migrasi selesai.
```

Jika 023 belum pernah diterapkan, baris `Diterapkan: 023_student_profile.sql` muncul lebih dulu.

Periksa hasilnya:

```bash
"${compose[@]}" exec -T db psql -U tpq -d tpq -At -c "select name from migration_history order by name" | tail -1
"${compose[@]}" exec -T db psql -U tpq -d tpq -At -c "select count(*) filter (where must_change_password) from user_role"
```

Hasil yang diharapkan: `024_password_reset.sql`, lalu `0`. Angka 0 berarti tidak ada akun lama yang tiba-tiba diwajibkan ganti kata sandi.

### C6. Jalankan aplikasi baru

Di GitHub, buka run yang gagal pada bagian B, lalu pilih **Re-run jobs → Re-run failed jobs**. Pilihan lain: **Run workflow** pada branch `main`. Padanan manualnya di VPS:

```bash
"${compose[@]}" up -d --no-deps app
"${compose[@]}" ps
```

Pastikan aplikasi membaca pengaturan email. Perintah ini hanya mencetak `email aktif` tanpa menampilkan key:

```bash
"${compose[@]}" exec -T app sh -c 'test -n "$RESEND_API_KEY" && test -n "$EMAIL_FROM" && echo "email aktif"'
```

Setiap kali `.env.production` diubah, container aplikasi harus dibuat ulang dengan `"${compose[@]}" up -d --no-deps app` agar nilai baru terbaca.

## D. Uji setelah deploy

```bash
curl -I https://smart-tpq.kotagedejewellery.tech/login
"${compose[@]}" logs --tail=50 app
```

Lalu uji di browser memakai akun uji, bukan akun guru atau wali asli:

1. Buka halaman masuk. Tautan **Lupa kata sandi** harus tampil.
2. Minta reset untuk **akun guru uji**, buka email, lalu klik tautannya. Simpan kata sandi baru minimal 8 karakter, lalu masuk dengan kata sandi tersebut.
3. Buka lagi tautan yang sama. Halaman harus menyatakan tautan tidak valid atau sudah dipakai.
4. Minta reset untuk **email admin**. Halaman menampilkan pesan yang sama, tetapi tidak ada email yang masuk.
5. Sebagai admin, atur kata sandi sementara untuk **akun wali uji**, lalu masuk sebagai wali tersebut. Halaman harus langsung menuju **Ganti kata sandi sementara**, lalu membuka halaman utama setelah kata sandi baru disimpan.

Jika email tidak sampai:

- periksa log aplikasi: `"${compose[@]}" logs --tail=100 app | grep 'Password reset email failed'`. Baris ini mencatat status dari Resend tanpa tautan;
- periksa menu **Emails** atau **Logs** di dashboard Resend;
- pastikan status domain masih **Verified**.

## Pemulihan kata sandi admin

Gunakan hanya jika admin lupa kata sandi. Skrip meminta kata sandi baru dua kali tanpa menampilkannya, lalu mengakhiri semua sesi admin tersebut:

```bash
cd /opt/apps/sistem-smart-tpq
docker compose -p sistem-smart-tpq --env-file .env.production -f compose.production.yml run --rm --no-deps --entrypoint node app scripts/reset-admin-password.mjs --target db:5432/tpq email-admin@domain-tpq
```

Skrip menolak dalam tiga kondisi:

- target database tidak cocok;
- kedua kata sandi tidak sama, atau panjangnya di luar 8–128 karakter;
- email bukan milik akun admin.

Setiap pemulihan dicatat di `password_change_audit` dengan `method = 'server'`.

## Jika ada masalah

- **Migrasi gagal:** aplikasi lama tetap berjalan dan data tidak berubah. Jangan mengulang tanpa membaca pesan errornya. Kirim pesan error tanpa password atau key untuk ditelaah. Jangan reset database dan jangan menghapus volume.
- **Email bermasalah dan perlu dimatikan sementara:** kosongkan nilai `RESEND_API_KEY` di `.env.production`, lalu jalankan `"${compose[@]}" up -d --no-deps app`. Tautan **Lupa kata sandi** hilang dan pemulihan kembali hanya lewat admin.
- **Key bocor:** hapus key di **Resend → API Keys**, buat key baru, lalu ulangi langkah C2 dengan mengedit baris yang sudah ada dan membuat ulang container aplikasi.
- **Aplikasi baru bermasalah setelah deploy:** database **tidak perlu** dipulihkan, karena migrasi hanya menambah kolom dan aplikasi lama kompatibel dengannya. Catat gejalanya (halaman, tindakan, pesan error, jam kejadian) dan minta pengembang menyiapkan perbaikan.
  - **Jangan** memakai `git revert` utuh pada commit ini. Revert utuh ikut menghapus file migrasi `024`, sehingga workflow menolak deploy karena riwayat migrasi tidak cocok.
  - **Jangan** menghapus baris dari `migration_history`.

## Bukti yang perlu dicatat

Simpan untuk arsip:

- hash commit yang di-deploy;
- nama atau lokasi backup;
- output perintah migrasi;
- hasil uji Resend dari VPS (ID email, bukan key);
- tanggal dan jam pelaksanaan;
- hasil uji bagian D.
