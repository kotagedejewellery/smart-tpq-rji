# Graph Report - tpq-rji  (2026-11-30)

## Corpus Check
- 115 files · ~42,522 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: (none) 5, .example 2, .css 1)

## Summary
- 480 nodes · 1201 edges · 26 communities (17 shown, 9 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Instruksi Agen — Default Lintas Proyek
- PRD.md
- ARCHITECTURE.md
- "user"
- package.json
- MasterError
- tsconfig.json
- sv
- +layout.svelte
- pg
- teacher-records.ts
- access.test.ts
- IMPLEMENTATION-PLAN.md
- PRODUCT.md
- lib/demo.ts
- master.ts
- migrate.mjs
- bootstrap-admin.mjs
- restore-test.sh
- backup.sh

## God Nodes (most connected - your core abstractions)
1. `MasterError` - 74 edges
2. `requiredText()` - 44 edges
3. `masterInput()` - 39 edges
4. `@sveltejs/kit` - 35 edges
5. `db` - 32 edges
6. `vitest` - 25 edges
7. `pg` - 25 edges
8. `adminTransaction()` - 23 edges
9. `"user"` - 19 edges
10. `masterResponse()` - 17 edges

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

## Communities (26 total, 9 thin omitted)

### Community 0 - "Instruksi Agen — Default Lintas Proyek"
Cohesion: 0.18
Nodes (10): Batas perubahan, Instruksi Agen — Default Lintas Proyek, Klarifikasi dan konteks proyek, Perbaikan bug, Perlindungan data dan database, Prinsip akhir, Skill dan alat tambahan, Urutan kerja (+2 more)

### Community 1 - "PRD.md"
Cohesion: 0.05
Nodes (33): Analisis salinan presensi guru, Analisis spreadsheet presensi, Anomali yang memerlukan verifikasi, Hal yang belum dipastikan, Hasil presensi santri yang terverifikasi, Jam amal, Keputusan untuk persiapan implementasi, Rekap kehadiran dan kegiatan (+25 more)

### Community 2 - "ARCHITECTURE.md"
Cohesion: 0.14
Nodes (11): Akses awal, Bentuk sistem, Model data konseptual, Modul dan alur, Urutan implementasi dan verifikasi, Deploy dan perlindungan data, Desain dan pengamanan, Keputusan yang belum ditetapkan (+3 more)

### Community 3 - ""user""
Cohesion: 0.07
Nodes (39): "account", account_userId_idx, "session", session_userId_idx, "user", "verification", verification_identifier_idx, class_enrollment (+31 more)

### Community 4 - "package.json"
Cohesion: 0.04
Nodes (44): dependencies, better-auth, exceljs, @lucide/svelte, pg, postgres, devDependencies, svelte (+36 more)

### Community 6 - "MasterError"
Cohesion: 0.10
Nodes (51): toCsv(), calculateReport(), parseReportScores(), reportComponents, scores(), authorizeClass(), classReport(), classReportExport() (+43 more)

### Community 7 - "tsconfig.json"
Cohesion: 0.29
Nodes (6): compilerOptions, strict, types, extends, include, $app/tsconfig

### Community 8 - "sv"
Cohesion: 0.33
Nodes (5): Adding features, Building, Creating a project, Developing, sv

### Community 10 - "pg"
Cohesion: 0.10
Nodes (33): App, Locals, createAccount(), linkAccess(), listAccessLinks(), listAccounts(), resetAccountPassword(), setAccountEnabled() (+25 more)

### Community 13 - "teacher-records.ts"
Cohesion: 0.20
Nodes (13): validDate(), createPeriod(), listPeriods(), parsePeriod(), updatePeriod(), fields, saveTeacherAttendance(), teacherAttendance() (+5 more)

### Community 14 - "access.test.ts"
Cohesion: 0.46
Nodes (5): Access, canAccessClass(), canAccessStudent(), canEditClass(), Role

### Community 15 - "IMPLEMENTATION-PLAN.md"
Cohesion: 0.40
Nodes (4): Keputusan dan ketergantungan, Pendekatan, Tahap 1 — Frontend, Tahap 2 — Backend dan integrasi

### Community 17 - "PRODUCT.md"
Cohesion: 0.25
Nodes (7): Capabilities and Constraints, Evidence on Hand, Operating Context, Platform, Product Principles, Product Purpose, Users

### Community 18 - "lib/demo.ts"
Cohesion: 0.14
Nodes (16): checkStudentImport(), demoStudentHistory(), LessonSession, matchesReportPeriod(), parseStudentCsv(), recordDemoSession(), scoreGroups, selectDemoStudent() (+8 more)

### Community 19 - "master.ts"
Cohesion: 0.13
Nodes (23): db, masterInput(), masterResponse(), url, POST(), PATCH(), POST(), POST() (+15 more)

### Community 20 - "migrate.mjs"
Cohesion: 0.22
Nodes (8): database, directory, names, pool, targetIndex, ref_node_fs, ref_node_path, ref_node_url

### Community 21 - "bootstrap-admin.mjs"
Cohesion: 0.20
Nodes (9): email, entered, lines, muted, name, [nameArg, emailArg], pool, ref_node_readline (+1 more)

## Knowledge Gaps
- **129 isolated node(s):** `name`, `version`, `private`, `type`, `#lib` (+124 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 186 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `pg` to `package.json`, `MasterError`, `teacher-records.ts`, `access.test.ts`, `lib/demo.ts`, `master.ts`?**
  _High betweenness centrality (0.108) - this node is a cross-community bridge._
- **Why does `pg` connect `pg` to `package.json`, `MasterError`, `teacher-records.ts`, `master.ts`, `migrate.mjs`, `bootstrap-admin.mjs`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **Why does `@sveltejs/kit` connect `master.ts` to `pg`, `package.json`, `MasterError`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **What connects `name`, `version`, `private` to the rest of the system?**
  _129 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `PRD.md` be split into smaller, more focused modules?**
  _Cohesion score 0.05405405405405406 - nodes in this community are weakly interconnected._
- **Should `ARCHITECTURE.md` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._
- **Should `"user"` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._