# Panduan pemasangan server (VPS 1)

Diperbarui 21 Desember 2026.

Panduan ini untuk pengelola server yang perlu memasang RJI Smart TPQ di server baru, misalnya saat pindah VPS atau memasang ulang setelah kerusakan. Untuk operasi sehari-hari, deploy otomatis, migrasi manual, dan backup, lihat [panduan operasional](PANDUAN-OPERASIONAL.md).

**Target:**
- repository `kotagedejewellery/smart-tpq-rji` (sudah berisi kode; tidak perlu unggah awal lagi);
- folder VPS `/opt/apps/sistem-smart-tpq`;
- pengguna `Kotagede-Jewellery`;
- domain `smart-tpq.kotagedejewellery.tech`.

Jangan kirim password atau private key lewat chat. Jangan mereset database atau menghapus volume. Jika server lama masih berisi data, data itu dipindahkan lewat backup dan pemulihan (langkah 5), bukan dibuat ulang.

## 1. Periksa server

Masuk sebagai `Kotagede-Jewellery`. Pastikan DNS domain sudah menunjuk ke server ini dan Traefik existing berjalan dengan jaringan `proxy` serta certresolver `letsencrypt`. Simpan hasil audit awal sesuai prosedur Anda.

```bash
cd /opt/apps/sistem-smart-tpq
pwd && ls -la
docker network inspect proxy >/dev/null && echo 'Network proxy tersedia'
docker compose ls
docker volume inspect sistem-smart-tpq_database
```

Pada pemasangan pertama, perintah terakhir biasanya menyatakan volume tidak ada. **Berhenti dan periksa pemilik serta datanya** jika:
- folder sudah berisi file;
- volume sudah ada;
- nama router `sistem-smart-tpq` sudah dipakai.

Jangan menimpa apa pun. Workflow deploy memakai port SSH bawaan (22).

## 2. Siapkan akses server ke repository

`git fetch` di server harus bisa berjalan tanpa prompt saat dipicu GitHub Actions. Siapkan **deploy key read-only** khusus repository ini sesuai [panduan GitHub](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/managing-deploy-keys). Kunci ini terpisah dari kunci GitHub Actions ke server di langkah 4.

Jika folder tujuan benar-benar kosong:

```bash
cd /opt/apps/sistem-smart-tpq
git clone git@github.com:kotagedejewellery/smart-tpq-rji.git .
git branch --show-current     # harus: main
git status --short            # harus kosong
git fetch origin main         # harus berhasil tanpa prompt
```

Jangan menyisipkan token di URL, shell history, berkas, atau log. Deploy otomatis akan berhenti bila checkout tidak berada di `main` atau memiliki perubahan lokal.

## 3. Siapkan rahasia dan database

Buat `.env.production` hanya jika belum ada. Rahasia dibuat acak dan tidak ditampilkan:

```bash
cd /opt/apps/sistem-smart-tpq
if [ -e .env.production ]; then
  echo 'File sudah ada; periksa isinya secara aman dan jangan timpa.'
else
  umask 077
  printf 'POSTGRES_PASSWORD=%s\nBETTER_AUTH_SECRET=%s\nRESEND_API_KEY=\nEMAIL_FROM=\n' "$(openssl rand -hex 32)" "$(openssl rand -hex 32)" > .env.production
  chmod 600 .env.production
fi
compose="docker compose -p sistem-smart-tpq --env-file .env.production -f compose.production.yml"
$compose config -q
$compose up -d --no-recreate db
$compose ps            # db harus healthy
$compose build app
```

- Isi `RESEND_API_KEY` dan `EMAIL_FROM` bila "Lupa kata sandi" lewat email ingin diaktifkan. Lihat [deploy reset kata sandi](DEPLOY-RESET-KATA-SANDI.md).
- Jika data dipulihkan dari server lama, `POSTGRES_PASSWORD` tidak harus sama, karena dump dipulihkan ke database baru.
- Setelah database dibuat, jangan mengubah `POSTGRES_PASSWORD` tanpa prosedur penggantian password database.

## 4. Hubungkan GitHub Actions ke server

1. **Kunci SSH.** Di komputer pengelola, buat kunci Ed25519 khusus tanpa passphrase dan simpan dengan aman. Misalnya di PowerShell: `ssh-keygen -t ed25519 -f "$env:USERPROFILE\.ssh\smart-tpq-actions"`. Jangan menimpa kunci lain.
2. **Izinkan kunci di server.** Tambahkan public key ke `~/.ssh/authorized_keys` milik `Kotagede-Jewellery` tanpa menghapus entri lain, lalu uji login manual dengan kunci itu.
3. **Host key.** Ambil baris host key dengan `ssh-keyscan <alamat-server>`. Bandingkan fingerprint-nya (`ssh-keygen -lf`) dengan fingerprint yang diperoleh lewat kanal tepercaya, misalnya `/etc/ssh/ssh_host_ed25519_key.pub` dari sesi server yang sudah terverifikasi. Jangan langsung mempercayai hasil jaringan.
4. **Secrets.** Di GitHub, buka **Settings → Secrets and variables → Actions** dan isi atau ganti empat secret berikut:

| Nama | Isi |
|---|---|
| `VPS_HOST` | Alamat IP atau hostname server yang sudah diverifikasi, tanpa username. |
| `VPS_USER` | `Kotagede-Jewellery` (workflow menolak nilai lain). |
| `VPS_SSH_KEY` | Seluruh isi private key dari butir 1, termasuk baris BEGIN dan END. |
| `VPS_SSH_KNOWN_HOSTS` | Baris `known_hosts` lengkap dari butir 3, bukan fingerprint saja. |

Private key hanya dimasukkan lewat halaman secret GitHub; jangan di-commit atau dikirim ke chat. Lihat [panduan GitHub untuk secrets](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets).

## 5. Isi database

Pilih **salah satu** dari dua cara berikut.

**A. Server baru tanpa data lama**

1. Tinjau migrasi dan targetnya, lalu jalankan:

   ```bash
   $compose run --rm --no-deps --entrypoint node app scripts/migrate.mjs --target db:5432/tpq
   ```
2. Buat admin pertama. Pakai nama dan email yang disetujui TPQ, dan masukkan kata sandi hanya di prompt:

   ```bash
   $compose run --rm -it --no-deps --entrypoint node app scripts/bootstrap-admin.mjs 'Nama Admin' 'admin@example.org'
   ```

   Skrip menolak database yang sudah memiliki akun.

**B. Pindah dari server lama**
1. Pulihkan dump terbaru dari backup terpisah, atau dump `~/backups/sistem-smart-tpq` dari server lama, ke database baru.
2. Jalankan perintah migrasi di cara A untuk menerapkan migrasi yang lebih baru dari dump.
3. Jangan menjalankan bootstrap admin.
4. Pastikan isi `migration_history` sama dengan berkas di `app/migrations`. Deploy otomatis memeriksa hal ini dan akan berhenti bila berbeda.

Prosedur backup dan pemulihan ada di [panduan operasional](PANDUAN-OPERASIONAL.md#5-backup-dan-pemulihan).

## 6. Jalankan deploy pertama dan periksa

Buka **Actions → Deploy Production → Run workflow**, pilih `main`, lalu jalankan. Setelah itu, setiap push ke `main` akan dideploy otomatis.

Workflow di server akan:
1. *fast-forward* ke commit yang diuji;
2. membangun image;
3. membuat dump sebelum menerapkan migrasi baru yang aman;
4. memeriksa riwayat migrasi;
5. menjalankan ulang `app`;
6. menunggu health check.

Jika gagal, baca log job dan perbaiki penyebabnya sebelum mengulang. Jangan reset database.

Setelah berhasil, jalankan di server:

```bash
cd /opt/apps/sistem-smart-tpq
$compose ps
curl -I https://smart-tpq.kotagedejewellery.tech/login
~/vps-audit.sh > ~/vps-audit-latest.txt
```

Health check hanya membuktikan halaman login merespons. Periksa juga dengan data uji:
- sertifikat HTTPS;
- login dan logout setiap peran;
- hak akses;
- cetak rapor: QR harus mengarah ke `https://smart-tpq.kotagedejewellery.tech/verifikasi/...`.

Bandingkan hasil audit dengan kondisi awal, dan pastikan router serta layanan lain di server tetap berjalan.

Sebelum pemakaian resmi, pastikan backup terjadwal di lokasi terpisah sudah berjalan (lihat [panduan operasional](PANDUAN-OPERASIONAL.md#5-backup-dan-pemulihan)).
