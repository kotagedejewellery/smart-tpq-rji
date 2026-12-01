# Panduan manual deployment VPS 1

Target: repository `kotagedejewellery/smart-tpq-rji`, folder VPS `/opt/apps/sistem-smart-tpq`, domain `smart-tpq.kotagedejewellery.tech`. Pada pemeriksaan terakhir repository masih kosong. Langkah berikut dijalankan oleh pengelola; jangan kirim password atau private key melalui percakapan.

## 1. Unggah source dari komputer Windows

Buka PowerShell di folder proyek. Periksa kembali bahwa file yang akan diunggah tidak berisi data sensitif; perintah berikut hanya memilih source dan konfigurasi proyek, bukan `graphify-out`, dan `.gitignore` mengecualikan `.env` serta build lokal.

```powershell
cd 'E:\AI Engineer\PT KotaGede Jewellery\New System\tpq-rji'
git init -b main
git add app deploy docs .github .env.example .env.production.example .env.vps.example .gitignore AGENTS.md PRODUCT.md README.md compose.yaml compose.vps.yaml compose.production.yml
git status
```

Periksa daftar **Changes to be committed**, khususnya jangan memasukkan `.env.production`, password, private key, spreadsheet santri, atau data operasional. Setelah diperiksa:

```powershell
git commit -m "Initial RJI Smart TPQ application"
git remote add origin https://github.com/kotagedejewellery/smart-tpq-rji.git
git push -u origin main
```

Gunakan akun GitHub yang berhak menulis repository. Jika repository ternyata sudah terisi, jangan force push; hentikan dan periksa riwayatnya. Push pertama memicu workflow; karena VPS dan secrets belum siap, job deploy dapat gagal. Setelah persiapan selesai jalankan kembali melalui Actions.

## 2. Periksa VPS secara manual

Masuk sendiri sebagai `Kotagede-Jewellery`. Pastikan domain menunjuk ke VPS 1 dan hasil audit awal disimpan sesuai prosedur Anda. Periksa folder dan resource yang akan digunakan:

```bash
cd /opt/apps/sistem-smart-tpq
pwd
ls -la
docker network inspect proxy >/dev/null && echo 'Network proxy tersedia'
docker compose ls
docker volume inspect sistem-smart-tpq_database
```

Perintah terakhir dapat menyatakan volume tidak ada pada instalasi pertama. Jika folder berisi file, volume sudah ada, atau nama router `sistem-smart-tpq` sudah digunakan, berhenti dan verifikasi pemilik serta datanya sebelum melanjutkan. Jangan menghapus atau menimpa data. Pastikan juga port SSH yang digunakan adalah 22; workflow yang disiapkan saat ini memakai port SSH default.

## 3. Siapkan akses VPS ke repository

Repository privat memerlukan akses baca GitHub **yang tetap dapat bekerja saat GitHub Actions menjalankan `git fetch` di VPS**. Siapkan deploy key read-only khusus repository sesuai [panduan GitHub](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/managing-deploy-keys), atau gunakan mekanisme kredensial read-only yang sudah dikelola dan diuji di VPS. Ini adalah kredensial terpisah dari kunci GitHub Actions ke VPS.

Jika folder tujuan benar-benar kosong, clone ke folder tersebut. Untuk repository publik atau HTTPS dengan kredensial yang dikelola:

```bash
cd /opt/apps/sistem-smart-tpq
git clone https://github.com/kotagedejewellery/smart-tpq-rji.git .
git branch --show-current
git status --short
```

Untuk deploy key SSH, gunakan URL SSH dan konfigurasi identitas yang sesuai panduan GitHub. Uji `git fetch origin main` sebagai pengguna `Kotagede-Jewellery` tanpa prompt interaktif. Jangan menyisipkan token dalam URL, shell history, file source, atau logs.

## 4. Siapkan database dan migrasi

Pada folder proyek di VPS, buat file rahasia hanya jika belum ada. Rahasia tidak ditampilkan di terminal:

```bash
cd /opt/apps/sistem-smart-tpq
if [ -e .env.production ]; then
  echo 'File sudah ada; periksa isinya secara aman dan jangan timpa.'
else
  umask 077
  printf 'POSTGRES_PASSWORD=%s\nBETTER_AUTH_SECRET=%s\n' "$(openssl rand -hex 32)" "$(openssl rand -hex 32)" > .env.production
  chmod 600 .env.production
fi
docker compose -p sistem-smart-tpq --env-file .env.production -f compose.production.yml config -q
docker compose -p sistem-smart-tpq --env-file .env.production -f compose.production.yml up -d --no-recreate db
docker compose -p sistem-smart-tpq --env-file .env.production -f compose.production.yml ps
docker compose -p sistem-smart-tpq --env-file .env.production -f compose.production.yml build app
```

Pastikan database healthy dan benar-benar milik proyek ini. **Sebelum perintah migrasi:** tinjau seluruh migrasi dan target, buat serta uji backup jika ada data, dan dapatkan persetujuan sesuai aturan deployment. Tidak ada migrasi otomatis pada push. Setelah persetujuan, jalankan:

```bash
docker compose -p sistem-smart-tpq --env-file .env.production -f compose.production.yml run --rm --no-deps --entrypoint node app scripts/migrate.mjs --target db:5432/tpq
```

Untuk database baru yang belum berisi akun, admin awal dibuat secara interaktif. Ganti nama dan email dengan identitas yang disetujui TPQ; masukkan kata sandi hanya pada prompt:

```bash
docker compose -p sistem-smart-tpq --env-file .env.production -f compose.production.yml run --rm -it --no-deps --entrypoint node app scripts/bootstrap-admin.mjs 'Nama Admin' 'admin@example.org'
```

Skrip menolak database yang sudah memiliki akun. Jangan reset database, menghapus volume, atau mengubah password PostgreSQL pada `.env.production` setelah database dibuat tanpa prosedur perubahan password database yang benar.

## 5. Hubungkan GitHub Actions ke VPS

Buat pasangan kunci Ed25519 khusus di komputer pengelola, misalnya dengan `ssh-keygen -t ed25519 -f "$env:USERPROFILE\.ssh\smart-tpq-actions"` di PowerShell. Jangan menimpa kunci lain. Agar workflow noninteraktif dapat memakai kunci tersebut, siapkan kunci tanpa passphrase dengan penyimpanan yang aman; setelah menambahkan public key ke `~/.ssh/authorized_keys` milik `Kotagede-Jewellery` di VPS, uji login dengan kunci tersebut secara manual. Pertahankan seluruh entri existing.

Untuk `VPS_SSH_KNOWN_HOSTS`, dapatkan baris host key untuk alamat VPS dengan `ssh-keyscan` di komputer pengelola. **Jangan langsung mempercayai hasil jaringan:** bandingkan fingerprint baris itu menggunakan `ssh-keygen -lf` dengan fingerprint kunci host VPS yang diperoleh melalui kanal tepercaya, misalnya dari `/etc/ssh/ssh_host_ed25519_key.pub` pada sesi VPS yang sudah terverifikasi. Nilai secret harus berupa baris `known_hosts` lengkap untuk host yang sama dengan `VPS_HOST`, bukan fingerprint saja.

Pada GitHub repository, buka **Settings → Secrets and variables → Actions → New repository secret**. Buat empat repository secret:

| Nama | Isi |
|---|---|
| `VPS_HOST` | Alamat IP atau hostname VPS 1 yang telah diverifikasi, tanpa username. |
| `VPS_USER` | `Kotagede-Jewellery` |
| `VPS_SSH_KEY` | Seluruh isi private key khusus GitHub Actions, termasuk baris BEGIN dan END. |
| `VPS_SSH_KNOWN_HOSTS` | Baris known_hosts lengkap yang fingerprint-nya telah diverifikasi. |

Masukkan private key hanya melalui halaman secret GitHub; jangan commit atau kirim ke chat. Simpan atau hapus salinan sementara sesuai kebijakan keamanan Anda. Lihat [panduan GitHub untuk secrets](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets).

## 6. Jalankan dan periksa deployment

Pastikan branch default repository `main`. Buka **Actions → Deploy Production → Run workflow**, pilih `main`, dan jalankan. Opsi ini tersedia karena workflow menggunakan `workflow_dispatch`; akses tulis ke repository diperlukan. Lihat [panduan GitHub](https://docs.github.com/en/enterprise-cloud@latest/actions/how-tos/manage-workflow-runs/manually-run-a-workflow?tool=webui).

Workflow akan menjalankan pemeriksaan, memverifikasi riwayat migrasi, membangun dan memperbarui container aplikasi proyek ini, lalu memeriksa health halaman login. Workflow tidak membuat database atau menjalankan migrasi. Jika gagal, baca log job dan perbaiki penyebab sebelum mengulang; jangan reset database.

Setelah berhasil, di VPS jalankan:

```bash
cd /opt/apps/sistem-smart-tpq
docker compose -p sistem-smart-tpq --env-file .env.production -f compose.production.yml ps
curl -I https://smart-tpq.kotagedejewellery.tech
~/vps-audit.sh > ~/vps-audit-latest.txt
```

Redirect dari `/` dapat normal; periksa juga `/login`, sertifikat HTTPS, login/logout, hak akses, database dan alur aplikasi dengan data uji. Bandingkan hasil audit dengan kondisi awal dan pastikan router serta layanan existing tetap berjalan. Health check workflow hanya membuktikan halaman login merespons, bukan seluruh fungsi aplikasi. Backup terpisah, uji restore, UAT bersama TPQ dan kebijakan operasional masih harus diselesaikan sebelum pemakaian resmi.
