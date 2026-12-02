# Brief sistem — RJI Smart TPQ

## Ringkasan

RJI Smart TPQ adalah aplikasi web untuk TPQ Riyadhul Jannah Indonesia yang menyatukan pencatatan pembelajaran dan kehadiran santri, pemantauan perkembangan, serta penyusunan dan pengesahan rapor semester. Sistem ditujukan untuk penggunaan bersama secara online oleh pengelola, guru, dan wali santri. ([PRD](PRD.md), [README](../README.md))

## Tujuan dan pengguna

- **Admin** mengelola akun, kelas, santri, periode dan penugasan; memantau data serta mengesahkan atau mengembalikan rapor.
- **Guru/wali kelas** mencatat pembelajaran, meninjau perkembangan dan menyusun rapor untuk kelas yang ditugaskan.
- **Wali santri** memantau anak yang terhubung dan rapor yang telah disahkan dengan akses hanya-baca. ([Produk](../PRODUCT.md), [arsitektur](ARCHITECTURE.md))

## Cakupan utama

1. **Data dan akses:** akun, kelas, santri, penempatan dan perpindahan kelas, periode, penugasan guru serta hubungan wali–santri. NIS yang belum tersedia dapat memakai ID sementara. ([Status implementasi](STATUS-IMPLEMENTASI.md))
2. **Pembelajaran dan kehadiran:** guru mencatat pertemuan, kehadiran, capaian jilid dan halaman, kelancaran serta catatan; draf dapat dilengkapi sebelum dikirim. Koreksi pertemuan terkirim memerlukan alasan dan dicatat dalam audit. ([PRD](PRD.md), [README](../README.md))
3. **Monitoring dan laporan:** dashboard, laporan kelas dan riwayat perkembangan santri berdasarkan periode dan hak akses; draf tidak masuk laporan. Data dapat diekspor sebagai CSV atau Excel dan dicetak/disimpan sebagai PDF melalui browser. ([README](../README.md), [status implementasi](STATUS-IMPLEMENTASI.md))
4. **Rapor:** guru mengisi dan mengajukan rapor, admin mengesahkan atau mengembalikan, dan wali melihat rapor yang disahkan. Rapor memakai 17 komponen wajib berbobot sama; kehadiran dihitung terpisah. Snapshot rapor yang disahkan dipertahankan, sementara koreksi dilakukan melalui versi baru. ([PRD](PRD.md), [arsitektur](ARCHITECTURE.md))
5. **Operasional data:** presensi dan kegiatan guru, impor riwayat dengan pratinjau dan validasi, serta audit perubahan penting. ([Status implementasi](STATUS-IMPLEMENTASI.md))

## Alur kerja inti

Admin menyiapkan data dan akses → guru mencatat dan mengirim pertemuan → data terkirim membentuk monitoring dan laporan → guru menyusun rapor semester → admin memverifikasi dan mengesahkan → wali melihat perkembangan dan rapor anak yang terhubung. ([PRD](PRD.md), [arsitektur](ARCHITECTURE.md))

## Teknologi dan status

Aplikasi menggunakan SvelteKit, Svelte dan TypeScript pada Node.js, PostgreSQL, Better Auth, dan Docker. Antarmuka serta server routes berada dalam satu aplikasi; konfigurasi deployment menggunakan Traefik dan backup terenkripsi Restic. ([Stack](TECH-STACK.md), [arsitektur](ARCHITECTURE.md))

Fitur tersedia dalam proyek lokal, tetapi hal itu belum membuktikan kesiapan produksi. Penerimaan oleh TPQ, verifikasi data impor nyata, deployment dan HTTPS pada VPS, serta backup dan pemulihan operasional masih perlu dilakukan atau dibuktikan. Aturan nilai adalah aturan awal dan kesesuaian format rapor masih perlu diterima TPQ; arti kode presensi guru H, EV dan TB juga belum dipastikan. ([Status implementasi](STATUS-IMPLEMENTASI.md))

## Usulan ukuran keberhasilan

Setelah operasional, ukur persentase pertemuan yang tercatat, kelengkapan rapor yang siap disahkan, dan waktu yang dibutuhkan guru untuk menyelesaikan input satu kelas. Baseline, target dan periode pengukuran perlu disepakati bersama TPQ. ([PRD](PRD.md))
