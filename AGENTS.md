# Instruksi Agen — Default Lintas Proyek

## Larangan staging dan commit oleh agen

Staging dan commit Git dilakukan secara manual oleh pengguna.

- Agen dilarang keras menjalankan `git add` dan `git commit`, termasuk `git commit -a`, amend, atau operasi setara melalui skrip, alias, tool, maupun sub-agent.
- Setelah pekerjaan selesai, biarkan perubahan di working tree untuk ditinjau dan diproses pengguna. Laporkan file yang berubah dan hasil validasi tanpa melakukan staging atau commit.
- Aturan ini mengesampingkan instruksi skill atau workflow yang meminta agen melakukan staging atau commit. Permintaan umum seperti “lanjutkan”, “tuntaskan”, atau “perbaiki” tidak membatalkan larangan ini.
- Pemeriksaan Git yang hanya membaca, seperti `git status`, `git diff`, dan `git log`, tetap diperbolehkan.

## Urutan kerja

1. Baca seluruh `AGENTS.md` yang berlaku sebelum melakukan pekerjaan proyek.
2. Pilih satu skill Matt Pocock yang paling relevan, baca seluruh `SKILL.md`, lalu ikuti workflow-nya.
3. Untuk pekerjaan kode, gunakan Ponytail sebagai standar analisis dependency dan blast radius. Gunakan level `full` untuk perubahan behavior, business logic, data flow, permission, shared code, bug, atau refactor. Analisis perubahan trivial dapat proporsional.
4. Gunakan Graphify sebelum memahami atau mengubah kode/arsitektur yang non-trivial. Baca source langsung hanya jika konteks Graphify belum cukup.
5. Setelah satu logical change selesai, update Graphify sebelum handoff.
6. Untuk pekerjaan UI/UX, jalankan `impeccable context` satu kali per sesi dan gunakan Impeccable.

## Skill dan alat tambahan

- [Superpowers](https://github.com/obra/superpowers): gunakan skill yang relevan untuk merencanakan perubahan non-trivial, menelusuri akar masalah, dan memverifikasi hasil sebelum handoff. Gabungkan langkah yang tumpang tindih dengan workflow Matt Pocock dan Ponytail agar analisis dan validasi cukup dilakukan sekali.
- [Andrej Karpathy Skills](https://github.com/multica-ai/andrej-karpathy-skills): terapkan pada pekerjaan kode. Nyatakan asumsi yang memengaruhi hasil, pilih solusi paling sederhana, batasi perubahan pada scope, dan gunakan acceptance criteria yang dapat diverifikasi.
- [Agent Browser](https://github.com/vercel-labs/agent-browser): wajib untuk semua testing di browser dan screenshot; ikuti [Browser testing dan screenshot](#browser-testing-dan-screenshot).
- [Agent Desktop](https://github.com/vercel-labs/agent-desktop): gunakan `agent-desktop` untuk testing atau E2E yang memerlukan interaksi aplikasi desktop, dialog OS, atau alur lintas aplikasi. Sebelum digunakan, periksa `agent-desktop status` dan baca panduan `agent-desktop skills get desktop` serta `agent-desktop skills get platform`. Jalankan alur snapshot → aksi → snapshot ulang untuk memverifikasi hasil, dan gunakan referensi elemen dari snapshot terbaru. Laporkan skenario yang diuji, hasil aktual dibandingkan hasil yang diharapkan, serta kendala yang menghalangi pengujian.

Baca seluruh `SKILL.md` yang relevan jika tersedia sebelum menggunakan skill tambahan. Jika skill atau alat yang dibutuhkan tidak tersedia, sebutkan kendalanya dan ikuti aturan kegagalan tool di bawah.

## Browser testing dan screenshot

Untuk semua testing di browser (E2E, QA, verifikasi UI, smoke test) dan pengambilan screenshot halaman web atau aplikasi, selalu gunakan skill `agent-browser` dan CLI `agent-browser`.

1. Sebelum menjalankan perintah `agent-browser` lain, muat panduannya dengan `agent-browser skills get core`.
2. Periksa hasil setiap aksi. Ambil snapshot baru setelah navigasi atau perubahan DOM sebelum memakai referensi elemen lagi.
3. Laporkan skenario yang diuji, hasil aktual dibandingkan hasil yang diharapkan, dan kendala yang menghalangi pengujian.

Jangan memakai Claude in Chrome, built-in browser, computer use, atau skrip CDP/Playwright/Puppeteer buatan agen untuk tugas-tugas ini, kecuali pengguna memintanya secara eksplisit.

Pengecualian: skrip regresi milik proyek yang juga dijalankan CI (`app/scripts/check-*-ui.mjs`) tetap dijalankan apa adanya sebagai bagian dari test suite. Pemeriksaan tambahan di luar skrip tersebut memakai `agent-browser`. Interaksi aplikasi desktop atau dialog OS tetap memakai Agent Desktop.

Jika `agent-browser` tidak tersedia atau gagal, ikuti aturan kegagalan tool. Jangan beralih ke alat browser lain tanpa persetujuan pengguna.

## Workflow design UI/UX

1. Baca `DESIGN.md`, kebutuhan pengguna, dan pola UI existing. Jalankan `impeccable context` satu kali per sesi sesuai urutan kerja.
2. Gunakan [Inspo](https://github.com/Nutlope/inspo) melalui MCP untuk mencari referensi saat membuat tampilan baru, redesign, atau ketika arah visual belum cukup jelas. Pilih referensi yang relevan dengan jenis produk dan tujuan halaman, lalu pelajari layout, tipografi, warna, spacing, serta versi desktop dan mobile. Sertakan sumber referensi dan alasan adaptasinya secara singkat.
3. Gunakan Impeccable bersama [Hallmark](https://github.com/Nutlope/hallmark) sesuai kebutuhan task. Impeccable memandu kualitas UI/UX dan konsistensi implementasi. Hallmark membantu menentukan karakter visual dan mengaudit pola desain generik. Baca `SKILL.md` yang relevan dan gabungkan langkah yang tumpang tindih agar cukup dilakukan sekali.
4. Adaptasikan referensi dan arahan Hallmark ke brand, design system, komponen, dan stack proyek. Perubahan kecil mengikuti desain existing. Redesign hanya pada halaman atau komponen yang diminta. Pilihan tema atau format output skill harus mengikuti requirement dan architecture proyek.
5. Validasi hasil render, responsive layout, kontras, focus keyboard, dan interaksi yang terdampak. Gunakan Agent Browser untuk web dan Agent Desktop saat alur melibatkan desktop atau dialog OS. Jalankan pemeriksaan Hallmark yang relevan bila tersedia, laporkan hasil aktual, lalu berhenti ketika acceptance criteria terpenuhi.

Jika Inspo, Hallmark, atau Impeccable yang diperlukan tidak tersedia atau gagal, ikuti aturan kegagalan tool di bawah.

## Batas perubahan

1. Pilih solusi paling sederhana yang menyelesaikan requirement sepenuhnya.
2. Jaga scope. Jangan melakukan refactor, cleanup, improvement, atau inisiasi lain yang tidak diminta.
3. Pertahankan behavior existing. Jangan mengubah API contract, URL, schema, permission, UX flow, default value, atau behavior di luar kebutuhan task.
4. Ikuti pola existing. Gunakan architecture, convention, component, utility, dan dependency yang sudah tersedia sebelum membuat pola baru.
5. Jangan menambah dependency jika kebutuhan dapat diselesaikan dengan stack existing.
6. Berhenti ketika acceptance criteria terpenuhi. Jangan melanjutkan improvement setelah task selesai.

## Perbaikan bug

Saat memperbaiki bug:

1. Temukan root cause, bukan hanya gejala.
2. Telusuri caller, shared component, handler, utility, query, test, dan alur lain yang menggunakan pola yang sama.
3. Perbaiki seluruh kasus yang memiliki root cause yang sama.
4. Laporkan kasus yang terlihat mirip tetapi memiliki behavior berbeda; jangan otomatis mengubahnya.
5. Tambahkan atau jalankan test yang membuktikan bug tidak muncul kembali.

## Perlindungan data dan database

Data existing tidak boleh dianggap disposable, termasuk database lokal.

Tanpa persetujuan eksplisit user, jangan:

- reset atau recreate database;
- menjalankan `migrate:fresh`, database reset, `DROP DATABASE`, atau `DROP SCHEMA`;
- melakukan truncate atau delete massal;
- menghapus database Docker volume;
- menjalankan destructive seed;
- membuat destructive migration; atau
- mengubah migration lama yang sudah pernah digunakan di shared, staging, atau production environment.

Gunakan migration forward-only dan non-destructive secara default. Sebelum migration, seed, atau mutation data berisiko:

1. Verifikasi environment dan target database.
2. Pahami dampaknya terhadap data existing.
3. Pilih solusi non-destructive.

Jika satu-satunya solusi berisiko kehilangan data: berhenti, jelaskan risiko, dan minta persetujuan eksplisit.

Deploy, build, startup, CI/CD, Dockerfile, entrypoint, dan post-deploy tidak boleh mengandung database reset.

## Aturan Docker

1. Gunakan container existing bila cukup. Command aplikasi, formatter, lint, unit test, dan validasi sederhana dijalankan pada service/container project yang sudah tersedia. Buat container atau image temporary hanya jika ada kebutuhan isolasi yang jelas.
2. Gunakan environment test terisolasi. Integration test, migration test, dan operasi database disposable memakai container atau database test terpisah dengan target yang sudah diverifikasi. Database development, staging, dan production tidak dipakai untuk destructive test.
3. Bersihkan temporary resource. Container, network, image, atau volume temporary untuk testing/validation memakai `--rm` bila memungkinkan; sisanya dihapus setelah task selesai. Laporkan resource yang tidak dapat dibersihkan.
4. Lindungi persistent data. Aturan [Perlindungan data dan database](#perlindungan-data-dan-database) berlaku untuk Docker. Tanpa persetujuan eksplisit user, jangan menjalankan `docker compose down -v`, `docker system prune --volumes`, `docker volume rm`, atau tindakan lain yang dapat menghapus volume/data project.
5. Batasi aksi pada service yang terkait task. Container/service project yang tidak terkait langsung dengan task tetap berjalan apa adanya: tidak di-stop, recreate, remove, atau diubah konfigurasinya. Selalu sebutkan compose project, env file, dan compose file secara eksplisit agar target tidak tertukar.

Prinsip:

```text
Existing command      → existing container
Isolated test         → disposable test container
Destructive DB test   → isolated test database
Task selesai          → cleanup temporary resources
Persistent data       → never delete without approval
```

## Validasi dan performa

Uji secara proporsional terhadap risiko perubahan. Prioritaskan test untuk:

- business logic;
- permission dan access control;
- calculation;
- data mutation;
- database migration;
- shared behavior; dan
- bug regression.

Jangan mengklaim sesuatu sudah tervalidasi jika belum benar-benar dijalankan atau diperiksa.

Optimasi hanya jika relevan terhadap task atau bottleneck. Prioritasnya:

1. Hilangkan pekerjaan, query, request, atau render yang tidak diperlukan.
2. Optimalkan query dan hindari N+1.
3. Gunakan pagination untuk dataset besar.
4. Minimalkan API payload dan deduplicate request.
5. Gunakan caching bila data sering dibaca dan invalidasinya jelas.
6. Lazy-load komponen atau media berat dan optimalkan image.
7. Tambah database index berdasarkan access pattern nyata.
8. Gunakan code splitting, memoization, CDN, atau background job bila memang dibutuhkan.

Jangan mengorbankan simplicity demi micro-optimization.

## Klarifikasi dan konteks proyek

Minta klarifikasi hanya jika ambiguitas dapat mengubah hasil secara material, seperti business rule, permission, destructive operation, data interpretation, scope, atau behavior yang memiliki beberapa pilihan valid. Tentukan detail lain dari codebase, test, dokumentasi, design system, atau convention existing.

- Perubahan product atau business rule: baca `PRODUCT.md` dan `docs/PRD.md`.
- Architecture, dependency, integration, data, atau deployment: baca `docs/TECH-STACK.md` dan `docs/ARCHITECTURE.md`.
- UI/UX: baca `DESIGN.md`.
- Database: baca schema, migration, dan deployment documentation yang relevan.

Jangan membaca seluruh dokumentasi tanpa alasan.

Jika Graphify, Impeccable, test, build, atau tool wajib gagal:

1. Laporkan perintah dan error yang relevan.
2. Jangan mengklaim proses berhasil.
3. Jangan membuat pengganti atau hasil tiruan.
4. Jangan memasang tool lain tanpa kebutuhan atau persetujuan.

Jika dua aturan bertentangan, gunakan urutan:

```text
1. Keselamatan data
2. Security dan permission
3. Correctness
4. Scope / acceptance criteria
5. Existing behavior
6. Existing architecture
7. Regression prevention
8. Testing
9. Performance
10. Cleanup / improvement
```

## Prinsip akhir

```text
Understand
→ Trace
→ Change minimally
→ Protect data
→ Test
→ Validate
→ Stop
```
