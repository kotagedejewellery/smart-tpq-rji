# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Admin mengelola data dan akun. Guru sebagai wali kelas mencatat pembelajaran dan rapor kelas yang ditugaskan. Wali santri memantau anak yang terhubung secara hanya-baca.

## Product Purpose

RJI Smart TPQ membantu TPQ Riyadhul Jannah Indonesia mencatat kehadiran dan perkembangan belajar serta menyusun laporan dan rapor.

## Operating Context

Pencatatan per pertemuan dan pelaporan harian, pekanan, bulanan dan semester. Lihat `docs/PRD.md` untuk kebutuhan dan keputusan yang masih terbuka.

## Capabilities and Constraints

Tahap frontend menggunakan data sintetis, bertanda demo, tanpa menyiratkan penyimpanan atau keamanan nyata. Aturan nilai dan pengesahan rapor belum dikonfirmasi. Stack: SvelteKit, TypeScript, PostgreSQL dan Docker.

## Evidence on Hand

Pengguna memberikan gambar konsep dashboard dan rapor serta prototype HTML. Jangan menyalin identitas pribadi dari sumber ke data demo.

## Product Principles

- Permudah input pembelajaran per kelas.
- Buat data dan status mudah ditinjau oleh pengguna yang berwenang.
- Bedakan simulasi dari data resmi.
