# Graph Report - tpq-rji  (2026-12-02)

## Corpus Check
- 139 files · ~76,171 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 5, .example 3, .css 1)

## Summary
- 567 nodes · 1397 edges · 42 communities (27 shown, 15 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 1 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `72d543d3`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Instruksi Agen — Default Lintas Proyek
- STATUS-IMPLEMENTASI.md
- PRD — RJI Smart TPQ
- "user"
- package.json
- MasterError
- tsconfig.json
- sv
- +layout.svelte
- Pemetaan status RJI Smart TPQ — 1 Desember 2026
- akses/+page.svelte
- excel/+server.ts
- access.test.ts
- PRODUCT.md
- lib/monthly-progress.ts
- masterInput
- report-cards.ts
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
- history-import.ts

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
- `GET()` --calls--> `listAudit()`  [EXTRACTED]
  app/src/routes/api/audit/+server.ts → app/src/lib/server/audit.ts
- `GET()` --calls--> `lessonCorrectionDetail()`  [EXTRACTED]
  app/src/routes/api/audit/[id]/+server.ts → app/src/lib/server/audit.ts
- `GET()` --calls--> `getLesson()`  [EXTRACTED]
  app/src/routes/api/lessons/[id]/+server.ts → app/src/lib/server/lessons.ts
- `user_role` --references--> `"user"`  [EXTRACTED]
  app/migrations/002_master_data.sql → app/migrations/001_auth.sql
- `teacher_attendance` --references--> `"user"`  [EXTRACTED]
  app/migrations/007_teacher_attendance.sql → app/migrations/001_auth.sql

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

### Community 6 - "MasterError"
Cohesion: 0.12
Nodes (45): matchesReportPeriod(), parseStudentCsv(), toCsv(), lessonCorrectionDetail(), listAudit(), studentHistoryImport(), classReport(), classReportExport() (+37 more)

### Community 7 - "tsconfig.json"
Cohesion: 0.29
Nodes (6): compilerOptions, strict, types, extends, include, $app/tsconfig

### Community 8 - "sv"
Cohesion: 0.33
Nodes (5): Adding features, Building, Creating a project, Developing, sv

### Community 10 - "Pemetaan status RJI Smart TPQ — 1 Desember 2026"
Cohesion: 0.40
Nodes (5): Belum selesai atau belum dibuktikan, Bukti pengujian yang tercatat, Pemetaan status RJI Smart TPQ — 1 Desember 2026, Tersedia dalam implementasi, Usulan urutan

### Community 13 - "excel/+server.ts"
Cohesion: 0.43
Nodes (5): ExportRow, reportWorkbook(), studentProgressWorkbook(), GET(), exceljs

### Community 14 - "access.test.ts"
Cohesion: 0.46
Nodes (5): Access, canAccessClass(), canAccessStudent(), canEditClass(), Role

### Community 17 - "PRODUCT.md"
Cohesion: 0.09
Nodes (20): Arah layout yang diusulkan, Batas implementasi, Feedback dan interaksi, Kriteria penerimaan, Proposal peningkatan UI/UX login — RJI Smart TPQ, Status alat dan keputusan terbuka, Temuan sebelum perubahan, Tujuan dan pengguna (+12 more)

### Community 18 - "lib/monthly-progress.ts"
Cohesion: 0.38
Nodes (4): students, monthlyProgress(), months, summarizeAttendance()

### Community 19 - "masterInput"
Cohesion: 0.11
Nodes (30): db, listClasses(), masterInput(), masterResponse(), url, listPeriods(), POST(), PATCH() (+22 more)

### Community 20 - "report-cards.ts"
Cohesion: 0.21
Nodes (22): calculateReport(), componentGrade(), gradeForTenths(), parseReportScores(), reportComponents, authorizeClass(), approveReportCard(), audit() (+14 more)

### Community 22 - "Analisis spreadsheet presensi"
Cohesion: 0.22
Nodes (9): Analisis salinan presensi guru, Analisis spreadsheet presensi, Anomali yang memerlukan verifikasi, Hal yang belum dipastikan, Hasil presensi santri yang terverifikasi, Jam amal, Keputusan untuk persiapan implementasi, Rekap kehadiran dan kegiatan (+1 more)

### Community 24 - "Brief sistem — RJI Smart TPQ"
Cohesion: 0.29
Nodes (7): Alur kerja inti, Brief sistem — RJI Smart TPQ, Cakupan utama, Ringkasan, Teknologi dan status, Tujuan dan pengguna, Usulan ukuran keberhasilan

### Community 26 - "pg"
Cohesion: 0.08
Nodes (32): email, entered, lines, muted, name, [nameArg, emailArg], pool, App (+24 more)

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

### Community 41 - "history-import.ts"
Cohesion: 0.07
Nodes (28): chrome, output, pause(), until(), database, directory, names, pool (+20 more)

## Knowledge Gaps
- **170 isolated node(s):** `name`, `version`, `private`, `type`, `#lib` (+165 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 231 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `classReport()` connect `MasterError` to `report-cards.ts`, `akses/+page.svelte`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Why does `vitest` connect `pg` to `package.json`, `MasterError`, `history-import.ts`, `excel/+server.ts`, `access.test.ts`, `lib/monthly-progress.ts`, `masterInput`, `report-cards.ts`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Why does `MasterError` connect `MasterError` to `history-import.ts`, `excel/+server.ts`, `masterInput`, `report-cards.ts`, `pg`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **What connects `name`, `version`, `private` to the rest of the system?**
  _170 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `PRD — RJI Smart TPQ` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Should `"user"` be split into smaller, more focused modules?**
  _Cohesion score 0.06219426974143955 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.044444444444444446 - nodes in this community are weakly interconnected._