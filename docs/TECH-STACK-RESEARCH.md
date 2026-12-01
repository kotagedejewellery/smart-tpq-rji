# Riset pilihan teknologi RJI Smart TPQ

> Riset historis: rekomendasi Laravel di bawah telah digantikan pilihan SvelteKit pengguna. Lihat [TECH-STACK.md](TECH-STACK.md).

Tanggal: 30 November 2026. Sumber di bawah adalah dokumentasi resmi; penilaian kecocokan adalah usulan untuk aplikasi administrasi TPQ, bukan klaim benchmark. Kapasitas tim, hosting, anggaran, dan kebutuhan integrasi belum dikonfirmasi.

## Temuan dan implikasi

- **Laravel** menyediakan starter kit resmi untuk React, Vue, Svelte dan Livewire, termasuk fitur autentikasi dasar. Ini memungkinkan satu aplikasi server menangani data, akses, dan tampilan interaktif; kebijakan akses per kelas/santri tetap harus dirancang dan diuji sendiri. [Starter kits Laravel](https://laravel.com/starter-kits), [autentikasi](https://laravel.com/docs/12.x/authentication), [struktur policies](https://laravel.com/docs/12.x/structure).
- **SvelteKit** memiliki form actions, endpoint server, dan adapter Node untuk deployment. Layak sebagai aplikasi full-stack TypeScript, tetapi autentikasi dan otorisasi tetap menjadi tanggung jawab implementasi dan pilihan library. [Routing](https://svelte.dev/docs/kit/routing), [adapters](https://svelte.dev/docs/kit/adapters).
- **Next.js dan React** menyediakan App Router, server components, dan route handlers. Dokumentasi menyarankan library autentikasi serta pemeriksaan akses dekat sumber data; route handlers adalah endpoint publik yang harus dilindungi. Next.js menyebut kapabilitas backend-nya sebagai backend-for-frontend, bukan pengganti backend penuh. [App Router](https://nextjs.org/docs/app), [autentikasi](https://nextjs.org/docs/app/guides/authentication), [backend for frontend](https://nextjs.org/docs/app/guides/backend-for-frontend).
- **NestJS** mendukung pemisahan backend Node dan kebijakan otorisasi. Sebuah API terpisah menambah deployment dan integrasi; berguna jika ada kebutuhan nyata beberapa klien atau integrasi API, bukan keharusan untuk tahap awal. [Otorisasi NestJS](https://docs.nestjs.com/security/authorization).
- **Vue dan React** adalah pilihan antarmuka; keduanya bisa digunakan dengan starter kit Laravel. **Vite** adalah alat pengembangan/build, bukan backend atau database. [Vue](https://vuejs.org/guide/introduction.html), [Vite](https://vite.dev/guide/), [starter kits Laravel](https://laravel.com/starter-kits).
- **PostgreSQL** cocok untuk relasi santri, kelas, pertemuan, dan rapor; transaksi, constraints dan backup/restore mendukung integritas data. Aturan aplikasi, pengujian restore dan jadwal backup tetap harus dibuat. [Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html), [transaksi](https://www.postgresql.org/docs/current/tutorial-transactions.html), [backup](https://www.postgresql.org/docs/current/backup.html).
- **Docker Compose** membantu menjalankan layanan secara konsisten; named volume mempertahankan data di luar siklus container. Volume bukan backup, dan `docker compose down -v` menghapus volume yang dideklarasikan. [Volumes Compose](https://docs.docker.com/reference/compose-file/volumes/), [Compose down](https://docs.docker.com/reference/cli/docker/compose/down/).

## Penilaian awal

Untuk satu aplikasi web administrasi dengan form dan laporan, usulkan **Laravel + Vue + Inertia + PostgreSQL**, Vite sebagai build tool dan Docker Compose untuk pengembangan/deployment bila operator mampu mengelolanya. Starter kit resmi memberi dasar autentikasi dan menghindari pemisahan frontend-backend pada awal proyek. Pastikan tim nyaman dengan PHP dan Vue; bila tim lebih kuat TypeScript atau hosting PHP tidak tersedia, **SvelteKit + PostgreSQL** adalah alternatif wajar dengan biaya tambahan untuk keputusan dan pengujian autentikasi. Pilihan versi, pustaka PDF/Excel, hosting, dan strategi backup ditetapkan setelah kebutuhan operasional dikonfirmasi. Jangan menambahkan NestJS, Redis, atau layanan terpisah tanpa kebutuhan konkret.

