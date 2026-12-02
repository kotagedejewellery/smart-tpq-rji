# Graph Report - tpq-rji  (2026-12-02)

## Corpus Check
- 137 files · ~67,637 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 5, .example 3, .css 1)

## Summary
- 559 nodes · 1388 edges · 42 communities (27 shown, 15 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 1 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `cdd66776`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Instruksi Agen — Default Lintas Proyek
- STATUS-IMPLEMENTASI.md
- PRD — RJI Smart TPQ
- "user"
- package.json
- progress/export/+server.ts
- tsconfig.json
- sv
- +layout.svelte
- Pemetaan status RJI Smart TPQ — 1 Desember 2026
- akses/+page.svelte
- bootstrap-admin.mjs
- access.test.ts
- PRODUCT.md
- history-import.ts
- master.ts
- MasterError
- Analisis spreadsheet presensi
- Brief sistem — RJI Smart TPQ
- restore-test.sh
- pg
- backup.sh
- Rencana implementasi — frontend lebih dahulu
- Analisis status implementasi RJI Smart TPQ
- Pemeriksaan pemetaan impor riwayat
- Pemeriksaan sumber impor riwayat
- Status implementasi RJI Smart TPQ
- Uji penerimaan RJI Smart TPQ
- RJI Smart TPQ
- TECH-STACK-RESEARCH.md
- Ketersediaan identitas pada spreadsheet presensi
- Panduan manual deployment VPS 1
- migrate.mjs

## God Nodes (most connected - your core abstractions)
1. `MasterError` - 81 edges
2. `requiredText()` - 50 edges
3. `masterInput()` - 43 edges
4. `@sveltejs/kit` - 38 edges
5. `db` - 35 edges
6. `pg` - 29 edges
7. `adminTransaction()` - 27 edges
8. `vitest` - 26 edges
9. `masterResponse()` - 21 edges
10. `"user"` - 20 edges

## Surprising Connections (you probably didn't know these)
- `user_role` --references--> `"user"`  [EXTRACTED]
  app/migrations/002_master_data.sql → app/migrations/001_auth.sql
- `teacher_attendance` --references--> `"user"`  [EXTRACTED]
  app/migrations/007_teacher_attendance.sql → app/migrations/001_auth.sql
- `password_change_attempt` --references--> `"user"`  [EXTRACTED]
  app/migrations/010_password_change.sql → app/migrations/001_auth.sql
- `password_change_audit` --references--> `"user"`  [EXTRACTED]
  app/migrations/010_password_change.sql → app/migrations/001_auth.sql
- `account_status_audit` --references--> `"user"`  [EXTRACTED]
  app/migrations/011_account_status.sql → app/migrations/001_auth.sql

## Import Cycles
- None detected.

## Communities (42 total, 15 thin omitted)

### Community 0 - "Instruksi Agen — Default Lintas Proyek"
Cohesion: 0.18
Nodes (10): Batas perubahan, Instruksi Agen — Default Lintas Proyek, Klarifikasi dan konteks proyek, Perbaikan bug, Perlindungan data dan database, Prinsip akhir, Skill dan alat tambahan, Urutan kerja (+2 more)

### Community 2 - "PRD — RJI Smart TPQ"
Cohesion: 0.11
Nodes (18): 10. Risiko dan dependensi, 11. Keputusan yang perlu dikonfirmasi TPQ, 1. Tujuan dan dasar, 2. Pengguna dan hasil yang diharapkan, 3. Lingkup versi awal yang diusulkan, 4. Kebutuhan fungsional dan kriteria penerimaan, 5. Alur utama, 6. Data dan integritas (+10 more)

### Community 3 - ""user""
Cohesion: 0.06
Nodes (41): "account", account_userId_idx, "session", session_userId_idx, "user", "verification", verification_identifier_idx, class_enrollment (+33 more)

### Community 4 - "package.json"
Cohesion: 0.04
Nodes (44): dependencies, better-auth, exceljs, @lucide/svelte, pg, postgres, devDependencies, svelte (+36 more)

### Community 6 - "progress/export/+server.ts"
Cohesion: 0.12
Nodes (17): students, monthlyProgress(), months, matchesReportPeriod(), parseStudentCsv(), summarizeAttendance(), toCsv(), studentProgressExport() (+9 more)

### Community 7 - "tsconfig.json"
Cohesion: 0.29
Nodes (6): compilerOptions, strict, types, extends, include, $app/tsconfig

### Community 8 - "sv"
Cohesion: 0.33
Nodes (5): Adding features, Building, Creating a project, Developing, sv

### Community 10 - "Pemetaan status RJI Smart TPQ — 1 Desember 2026"
Cohesion: 0.40
Nodes (5): Belum selesai atau belum dibuktikan, Bukti pengujian yang tercatat, Pemetaan status RJI Smart TPQ — 1 Desember 2026, Tersedia dalam implementasi, Usulan urutan

### Community 13 - "bootstrap-admin.mjs"
Cohesion: 0.20
Nodes (9): email, entered, lines, muted, name, [nameArg, emailArg], pool, ref_node_readline (+1 more)

### Community 14 - "access.test.ts"
Cohesion: 0.46
Nodes (5): Access, canAccessClass(), canAccessStudent(), canEditClass(), Role

### Community 17 - "PRODUCT.md"
Cohesion: 0.12
Nodes (15): Arah layout yang diusulkan, Batas implementasi, Feedback dan interaksi, Kriteria penerimaan, Proposal peningkatan UI/UX login — RJI Smart TPQ, Status alat dan keputusan terbuka, Temuan dari implementasi, Tujuan dan pengguna (+7 more)

### Community 18 - "history-import.ts"
Cohesion: 0.14
Nodes (21): checkArchive(), inflate, months, readHistoryWorkbook(), statuses, studentHistoryImport(), validDate(), days (+13 more)

### Community 19 - "master.ts"
Cohesion: 0.12
Nodes (25): db, masterInput(), masterResponse(), url, listPeriods(), POST(), POST(), PATCH() (+17 more)

### Community 20 - "MasterError"
Cohesion: 0.11
Nodes (49): calculateReport(), componentGrade(), gradeForTenths(), parseReportScores(), reportComponents, authorizeClass(), classReport(), classReportExport() (+41 more)

### Community 22 - "Analisis spreadsheet presensi"
Cohesion: 0.22
Nodes (9): Analisis salinan presensi guru, Analisis spreadsheet presensi, Anomali yang memerlukan verifikasi, Hal yang belum dipastikan, Hasil presensi santri yang terverifikasi, Jam amal, Keputusan untuk persiapan implementasi, Rekap kehadiran dan kegiatan (+1 more)

### Community 24 - "Brief sistem — RJI Smart TPQ"
Cohesion: 0.29
Nodes (7): Alur kerja inti, Brief sistem — RJI Smart TPQ, Cakupan utama, Ringkasan, Teknologi dan status, Tujuan dan pengguna, Usulan ukuran keberhasilan

### Community 26 - "pg"
Cohesion: 0.09
Nodes (31): App, Locals, createAccount(), linkAccess(), listAccessLinks(), listAccounts(), resetAccountPassword(), setAccountEnabled() (+23 more)

### Community 29 - "Rencana implementasi — frontend lebih dahulu"
Cohesion: 0.33
Nodes (5): Keputusan dan ketergantungan, Pendekatan, Rencana implementasi — frontend lebih dahulu, Tahap 1 — Frontend, Tahap 2 — Backend dan integrasi

### Community 31 - "Analisis status implementasi RJI Smart TPQ"
Cohesion: 0.40
Nodes (5): Analisis status implementasi RJI Smart TPQ, Belum dibuktikan untuk penggunaan nyata, Sebagian atau masih memerlukan keputusan, Tersedia di aplikasi, Urutan yang disarankan

### Community 32 - "Pemeriksaan pemetaan impor riwayat"
Cohesion: 0.50
Nodes (4): Guru, Pemeriksaan pemetaan impor riwayat, Santri, Tindak lanjut

### Community 33 - "Pemeriksaan sumber impor riwayat"
Cohesion: 0.50
Nodes (4): Pemeriksaan sumber impor riwayat, Presensi dan jadwal guru, Presensi santri, Tindak lanjut dan batas

### Community 34 - "Status implementasi RJI Smart TPQ"
Cohesion: 0.50
Nodes (4): Belum dibuktikan atau masih perlu dikerjakan, Pengujian lokal yang telah dilaporkan, Status implementasi RJI Smart TPQ, Tersedia dalam proyek

### Community 35 - "Uji penerimaan RJI Smart TPQ"
Cohesion: 0.40
Nodes (5): Catatan pelaksanaan, Pemeriksaan internal melalui HTTP, Persiapan, Skenario, Uji penerimaan RJI Smart TPQ

### Community 36 - "RJI Smart TPQ"
Cohesion: 0.50
Nodes (4): Backup dan pemulihan, Pengembangan dan pengujian, Persiapan VPS 1, RJI Smart TPQ

### Community 38 - "Ketersediaan identitas pada spreadsheet presensi"
Cohesion: 0.40
Nodes (4): Ketersediaan identitas pada spreadsheet presensi, Sumber guru, Sumber santri, Tindak lanjut

### Community 40 - "Panduan manual deployment VPS 1"
Cohesion: 0.25
Nodes (7): 1. Unggah source dari komputer Windows, 2. Periksa VPS secara manual, 3. Siapkan akses VPS ke repository, 4. Siapkan database dan migrasi, 5. Hubungkan GitHub Actions ke VPS, 6. Jalankan dan periksa deployment, Panduan manual deployment VPS 1

### Community 41 - "migrate.mjs"
Cohesion: 0.13
Nodes (14): chrome, output, pause(), until(), database, directory, names, pool (+6 more)

## Knowledge Gaps
- **166 isolated node(s):** `name`, `version`, `private`, `type`, `#lib` (+161 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 225 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `classReport()` connect `MasterError` to `master.ts`, `akses/+page.svelte`?**
  _High betweenness centrality (0.061) - this node is a cross-community bridge._
- **Why does `vitest` connect `pg` to `package.json`, `progress/export/+server.ts`, `access.test.ts`, `history-import.ts`, `master.ts`, `MasterError`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **Why does `MasterError` connect `MasterError` to `master.ts`, `pg`, `history-import.ts`, `progress/export/+server.ts`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **What connects `name`, `version`, `private` to the rest of the system?**
  _166 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `PRD — RJI Smart TPQ` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Should `"user"` be split into smaller, more focused modules?**
  _Cohesion score 0.06219426974143955 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.044444444444444446 - nodes in this community are weakly interconnected._