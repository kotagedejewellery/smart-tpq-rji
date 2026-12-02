# Graph Report - tpq-rji  (2026-12-02)

## Corpus Check
- 144 files · ~128,446 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 5, .example 3, .css 1)

## Summary
- 596 nodes · 1434 edges · 43 communities (29 shown, 14 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a529b2dc`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Instruksi Agen — Default Lintas Proyek
- STATUS-IMPLEMENTASI.md
- PRD — RJI Smart TPQ
- "user"
- package.json
- lessons.ts
- tsconfig.json
- sv
- +layout.svelte
- Pemetaan status RJI Smart TPQ — 1 Desember 2026
- akses/+page.svelte
- MasterError
- access.test.ts
- PRODUCT.md
- reports/export/+server.ts
- master.ts
- report-cards.ts
- Analisis spreadsheet presensi
- Brief sistem — RJI Smart TPQ
- restore-test.sh
- bootstrap-admin.mjs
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
- check-dashboard-ui.mjs
- Proposal UI/UX dashboard /akses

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
- `Temuan sebelum perubahan` --references--> `busy()`  [INFERRED]
  docs/PROPOSAL-LOGIN-UX.md → app/src/routes/login/+page.svelte
- `user_role` --references--> `"user"`  [EXTRACTED]
  app/migrations/002_master_data.sql → app/migrations/001_auth.sql
- `teacher_attendance` --references--> `"user"`  [EXTRACTED]
  app/migrations/007_teacher_attendance.sql → app/migrations/001_auth.sql
- `password_change_attempt` --references--> `"user"`  [EXTRACTED]
  app/migrations/010_password_change.sql → app/migrations/001_auth.sql
- `password_change_audit` --references--> `"user"`  [EXTRACTED]
  app/migrations/010_password_change.sql → app/migrations/001_auth.sql

## Import Cycles
- None detected.

## Communities (43 total, 14 thin omitted)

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

### Community 6 - "lessons.ts"
Cohesion: 0.13
Nodes (28): authorizeClass(), classReport(), classReportExport(), createLesson(), dashboardSummary(), entriesFor(), Entry, getLesson() (+20 more)

### Community 7 - "tsconfig.json"
Cohesion: 0.29
Nodes (6): compilerOptions, strict, types, extends, include, $app/tsconfig

### Community 8 - "sv"
Cohesion: 0.33
Nodes (5): Adding features, Building, Creating a project, Developing, sv

### Community 10 - "Pemetaan status RJI Smart TPQ — 1 Desember 2026"
Cohesion: 0.40
Nodes (5): Belum selesai atau belum dibuktikan, Bukti pengujian yang tercatat, Pemetaan status RJI Smart TPQ — 1 Desember 2026, Tersedia dalam implementasi, Usulan urutan

### Community 12 - "akses/+page.svelte"
Cohesion: 0.07
Nodes (4): busy(), signIn(), validateEmail(), Temuan sebelum perubahan

### Community 13 - "MasterError"
Cohesion: 0.09
Nodes (51): createAccount(), linkAccess(), listAccessLinks(), listAccounts(), resetAccountPassword(), setAccountEnabled(), unlinkAccess(), lessonCorrectionDetail() (+43 more)

### Community 14 - "access.test.ts"
Cohesion: 0.46
Nodes (5): Access, canAccessClass(), canAccessStudent(), canEditClass(), Role

### Community 17 - "PRODUCT.md"
Cohesion: 0.10
Nodes (19): Arah layout yang diusulkan, Batas implementasi, Feedback dan interaksi, Kriteria penerimaan, Proposal peningkatan UI/UX login — RJI Smart TPQ, Status alat dan keputusan terbuka, Tujuan dan pengguna, Batas dan kendala (+11 more)

### Community 18 - "reports/export/+server.ts"
Cohesion: 0.22
Nodes (8): students, monthlyProgress(), months, matchesReportPeriod(), parseStudentCsv(), summarizeAttendance(), toCsv(), GET()

### Community 19 - "master.ts"
Cohesion: 0.12
Nodes (27): db, masterInput(), masterResponse(), url, listPeriods(), DELETE(), POST(), POST() (+19 more)

### Community 20 - "report-cards.ts"
Cohesion: 0.20
Nodes (22): calculateReport(), componentGrade(), gradeForTenths(), parseReportScores(), reportComponents, approveReportCard(), audit(), authorizeRead() (+14 more)

### Community 22 - "Analisis spreadsheet presensi"
Cohesion: 0.22
Nodes (9): Analisis salinan presensi guru, Analisis spreadsheet presensi, Anomali yang memerlukan verifikasi, Hal yang belum dipastikan, Hasil presensi santri yang terverifikasi, Jam amal, Keputusan untuk persiapan implementasi, Rekap kehadiran dan kegiatan (+1 more)

### Community 24 - "Brief sistem — RJI Smart TPQ"
Cohesion: 0.29
Nodes (7): Alur kerja inti, Brief sistem — RJI Smart TPQ, Cakupan utama, Ringkasan, Teknologi dan status, Tujuan dan pengguna, Usulan ukuran keberhasilan

### Community 26 - "bootstrap-admin.mjs"
Cohesion: 0.12
Nodes (14): email, entered, lines, muted, name, [nameArg, emailArg], pool, App (+6 more)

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

### Community 41 - "check-dashboard-ui.mjs"
Cohesion: 0.09
Nodes (21): chrome, login(), output, pause(), until(), chrome, output, pause() (+13 more)

### Community 42 - "Proposal UI/UX dashboard /akses"
Cohesion: 0.10
Nodes (18): Analisis dashboard `/akses`, Batas pemeriksaan, Kontrak yang harus dipertahankan, Temuan yang terbukti dari source, Alat dan batas analisis, Implementasi dan risiko, Keadaan kosong dan feedback, Komposisi yang diusulkan (+10 more)

## Knowledge Gaps
- **186 isolated node(s):** `name`, `version`, `private`, `type`, `#lib` (+181 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 246 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `classReport()` connect `lessons.ts` to `master.ts`, `akses/+page.svelte`, `MasterError`?**
  _High betweenness centrality (0.284) - this node is a cross-community bridge._
- **Why does `Proposal peningkatan UI/UX login — RJI Smart TPQ` connect `PRODUCT.md` to `akses/+page.svelte`?**
  _High betweenness centrality (0.250) - this node is a cross-community bridge._
- **What connects `name`, `version`, `private` to the rest of the system?**
  _186 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `PRD — RJI Smart TPQ` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Should `"user"` be split into smaller, more focused modules?**
  _Cohesion score 0.06219426974143955 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.044444444444444446 - nodes in this community are weakly interconnected._
- **Should `lessons.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.13015873015873017 - nodes in this community are weakly interconnected._