# Graph Report - tpq-rji  (2026-12-10)

## Corpus Check
- 210 files · ~2,095,367 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 352 file(s) not represented in the graph (top: (none) 320, .log 18, .crdownload 9)

## Summary
- 845 nodes · 2022 edges · 56 communities (41 shown, 15 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 30 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `fc49413c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Instruksi Agen — Default Lintas Proyek
- STATUS-IMPLEMENTASI.md
- PRD — RJI Smart TPQ
- "user"
- package.json
- Dialog perubahan belum disimpan — 3 Desember 2026
- tsconfig.json
- sv
- +layout.svelte
- Pemetaan status RJI Smart TPQ — 1 Desember 2026
- akses/+page.svelte
- MasterError
- lib/operations.ts
- PRODUCT.md
- lib/ClassWorkspace.svelte
- master.ts
- report-cards.ts
- Analisis spreadsheet presensi
- Brief sistem — RJI Smart TPQ
- restore-test.sh
- request
- backup.sh
- login/+page.svelte
- Rencana implementasi — frontend lebih dahulu
- Analisis status implementasi RJI Smart TPQ
- Pemeriksaan pemetaan impor riwayat
- Pemeriksaan sumber impor riwayat
- Status implementasi RJI Smart TPQ
- Uji penerimaan RJI Smart TPQ
- RJI Smart TPQ
- TECH-STACK-RESEARCH.md
- Ketersediaan identitas pada spreadsheet presensi
- Deploy migrasi 019–022 ke VPS 1
- check-dashboard-ui.mjs
- Proposal UI/UX dashboard /akses
- Startup Chrome untuk pemeriksaan UI CI
- Validasi header dan konfirmasi — 3 Desember 2026
- Konsistensi halaman akses
- Validasi navigasi dan favicon — 3 Desember 2026
- Proposal interaksi dan feedback RJI Smart TPQ
- Logo transparan RJI - 3 Desember 2026
- RJI Smart TPQ - Design system
- access.test.ts
- Regresi overflow header 320px — 3 Desember 2026
- pg
- Validasi elevasi desain — 3 Desember 2026

## God Nodes (most connected - your core abstractions)
1. `MasterError` - 99 edges
2. `requiredText()` - 56 edges
3. `masterInput()` - 53 edges
4. `@sveltejs/kit` - 41 edges
5. `db` - 38 edges
6. `pg` - 34 edges
7. `adminTransaction()` - 33 edges
8. `vitest` - 32 edges
9. `"user"` - 24 edges
10. `masterResponse()` - 21 edges

## Surprising Connections (you probably didn't know these)
- `Penuntasan gap sinkronisasi dan santri pindahan` --references--> `checkMatrixSync()`  [INFERRED]
  docs/VALIDASI-RAPOR-UI.md → app/scripts/role-ui-scenarios.mjs
- `P2 — Lengkapi konfirmasi, validasi, dan hasil aksi` --references--> `saveLesson()`  [INFERRED]
  docs/PROPOSAL-INTERAKSI-FEEDBACK-UX.md → app/src/lib/server/lessons.ts
- `Penuntasan gap hasil audit` --references--> `time()`  [INFERRED]
  docs/VALIDASI-HALAMAN-AKSES-UX.md → app/src/lib/server/teacher-history-import.ts
- `P1 — Lindungi input selama request dan sediakan pemulihan yang aman` --references--> `saveTeacherAttendance()`  [INFERRED]
  docs/PROPOSAL-INTERAKSI-FEEDBACK-UX.md → app/src/lib/server/teacher-records.ts
- `P2 — Lengkapi konfirmasi, validasi, dan hasil aksi` --references--> `saveTeacherAttendance()`  [INFERRED]
  docs/PROPOSAL-INTERAKSI-FEEDBACK-UX.md → app/src/lib/server/teacher-records.ts

## Import Cycles
- None detected.

## Communities (56 total, 15 thin omitted)

### Community 0 - "Instruksi Agen — Default Lintas Proyek"
Cohesion: 0.15
Nodes (12): Aturan Docker, Batas perubahan, Instruksi Agen — Default Lintas Proyek, Klarifikasi dan konteks proyek, Larangan staging dan commit oleh agen, Perbaikan bug, Perlindungan data dan database, Prinsip akhir (+4 more)

### Community 1 - "STATUS-IMPLEMENTASI.md"
Cohesion: 0.28
Nodes (3): Modul dan akses, Penyajian rapor kelas dan cetak (3 Desember 2026), Bukti kesiapan sistem — 2 Desember 2026

### Community 2 - "PRD — RJI Smart TPQ"
Cohesion: 0.11
Nodes (18): 10. Risiko dan dependensi, 11. Keputusan yang perlu dikonfirmasi TPQ, 1. Tujuan dan dasar, 2. Pengguna dan hasil yang diharapkan, 3. Lingkup versi awal yang diusulkan, 4. Kebutuhan fungsional dan kriteria penerimaan, 5. Alur utama, 6. Data dan integritas (+10 more)

### Community 3 - ""user""
Cohesion: 0.05
Nodes (49): "account", account_userId_idx, "session", session_userId_idx, "user", "verification", verification_identifier_idx, class_enrollment (+41 more)

### Community 4 - "package.json"
Cohesion: 0.04
Nodes (44): dependencies, better-auth, exceljs, @lucide/svelte, pg, postgres, devDependencies, svelte (+36 more)

### Community 6 - "Dialog perubahan belum disimpan — 3 Desember 2026"
Cohesion: 0.40
Nodes (4): Dialog perubahan belum disimpan — 3 Desember 2026, Penyebab, Perbaikan, Validasi

### Community 7 - "tsconfig.json"
Cohesion: 0.29
Nodes (6): compilerOptions, strict, types, extends, include, $app/tsconfig

### Community 8 - "sv"
Cohesion: 0.33
Nodes (5): Adding features, Building, Creating a project, Developing, sv

### Community 9 - "+layout.svelte"
Cohesion: 0.40
Nodes (3): app_src_app, ./$types, app_src_ui_system

### Community 10 - "Pemetaan status RJI Smart TPQ — 1 Desember 2026"
Cohesion: 0.40
Nodes (5): Belum selesai atau belum dibuktikan, Bukti pengujian yang tercatat, Pemetaan status RJI Smart TPQ — 1 Desember 2026, Tersedia dalam implementasi, Usulan urutan

### Community 12 - "akses/+page.svelte"
Cohesion: 0.06
Nodes (5): app_src_lib_assets_rji_mark, changeTeacherHistoryContext(), resetTeacherHistoryPreview(), runTeacherHistory(), selectTeacherHistory()

### Community 13 - "MasterError"
Cohesion: 0.07
Nodes (65): exportResponse(), toCsv(), lessonCorrectionDetail(), Kind, kinds, recordDeletion(), requireCurrentVersion(), requireDraftOwner() (+57 more)

### Community 14 - "lib/operations.ts"
Cohesion: 0.26
Nodes (6): students, monthlyProgress(), months, matchesReportPeriod(), parseStudentCsv(), summarizeAttendance()

### Community 17 - "PRODUCT.md"
Cohesion: 0.06
Nodes (26): approvedHistory(), formatScore(), HistoryItem, RequestError, uiRequest(), busy(), Arah layout yang diusulkan, Batas implementasi (+18 more)

### Community 18 - "lib/ClassWorkspace.svelte"
Cohesion: 0.12
Nodes (10): closeDrawer(), discardChanges(), done(), focusFeedback(), remove(), requestClose(), save(), toggleActive() (+2 more)

### Community 19 - "master.ts"
Cohesion: 0.10
Nodes (36): db, deleteClass(), deleteStudent(), masterInput(), masterResponse(), url, DELETE(), POST() (+28 more)

### Community 20 - "report-cards.ts"
Cohesion: 0.19
Nodes (25): calculateReport(), componentGrade(), gradeForTenths(), parseReportScores(), reportComponents, authorizeClass(), approveReportCard(), audit() (+17 more)

### Community 22 - "Analisis spreadsheet presensi"
Cohesion: 0.22
Nodes (9): Analisis salinan presensi guru, Analisis spreadsheet presensi, Anomali yang memerlukan verifikasi, Hal yang belum dipastikan, Hasil presensi santri yang terverifikasi, Jam amal, Keputusan untuk persiapan implementasi, Rekap kehadiran dan kegiatan (+1 more)

### Community 24 - "Brief sistem — RJI Smart TPQ"
Cohesion: 0.29
Nodes (7): Alur kerja inti, Brief sistem — RJI Smart TPQ, Cakupan utama, Ringkasan, Teknologi dan status, Tujuan dan pengguna, Usulan ukuran keberhasilan

### Community 26 - "request"
Cohesion: 0.27
Nodes (10): focusActionFeedback(), readJson(), request(), retryList(), runHistory(), selectImport(), submitImport(), P1 — Lindungi input selama request dan sediakan pemulihan yang aman (+2 more)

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

### Community 40 - "Deploy migrasi 019–022 ke VPS 1"
Cohesion: 0.10
Nodes (18): 1. Commit dan push (komputer Windows), 2. Pantau workflow, 3. Periksa kondisi VPS, 4. Backup database (wajib), 5. Build image dan jalankan migrasi, 6. Jalankan ulang workflow, 7. Uji setelah deploy, Bukti yang perlu dicatat (+10 more)

### Community 41 - "check-dashboard-ui.mjs"
Cohesion: 0.06
Nodes (50): checkCancelledNavigation(), login(), output, pause(), until(), output, profile, output (+42 more)

### Community 42 - "Proposal UI/UX dashboard /akses"
Cohesion: 0.10
Nodes (18): Analisis dashboard `/akses`, Batas pemeriksaan, Kontrak yang harus dipertahankan, Temuan yang terbukti dari source, Alat dan batas analisis, Implementasi dan risiko, Keadaan kosong dan feedback, Komposisi yang diusulkan (+10 more)

### Community 44 - "Validasi header dan konfirmasi — 3 Desember 2026"
Cohesion: 0.33
Nodes (5): Batas validasi, Bukti pengujian, Penutupan gap pemulihan logout — 3 Desember 2026, Perubahan, Validasi header dan konfirmasi — 3 Desember 2026

### Community 45 - "Konsistensi halaman akses"
Cohesion: 0.25
Nodes (7): Batas validasi, Konsistensi halaman akses, Pemeriksaan, Penuntasan cakupan role, Penuntasan gap hasil audit, Perubahan, Regresi proteksi isian setelah audit ulang

### Community 48 - "Validasi navigasi dan favicon — 3 Desember 2026"
Cohesion: 0.33
Nodes (5): Batas bukti, Bukti, Pemilihan favicon browser, Penyebab dan perubahan, Validasi navigasi dan favicon — 3 Desember 2026

### Community 50 - "Proposal interaksi dan feedback RJI Smart TPQ"
Cohesion: 0.17
Nodes (10): Batas dan dokumentasi, Kesimpulan, Matriks cakupan, Pola interaksi yang diusulkan, Proposal interaksi dan feedback RJI Smart TPQ, Urutan implementasi dan penerimaan, Yang sudah tersedia, Implementasi (+2 more)

### Community 52 - "Logo transparan RJI - 3 Desember 2026"
Cohesion: 0.40
Nodes (4): Batas, Implementasi terbaru, Logo transparan RJI - 3 Desember 2026, Validasi

### Community 53 - "RJI Smart TPQ - Design system"
Cohesion: 0.33
Nodes (5): Components and semantics, Direction and users, RJI Smart TPQ - Design system, Shared tokens, Verification

### Community 54 - "access.test.ts"
Cohesion: 0.46
Nodes (5): Access, canAccessClass(), canAccessStudent(), canEditClass(), Role

### Community 55 - "Regresi overflow header 320px — 3 Desember 2026"
Cohesion: 0.50
Nodes (3): Penyebab dan perbaikan, Regresi overflow header 320px — 3 Desember 2026, Validasi

### Community 56 - "pg"
Cohesion: 0.07
Nodes (49): email, entered, lines, muted, name, [nameArg, emailArg], pool, App (+41 more)

### Community 58 - "Validasi elevasi desain — 3 Desember 2026"
Cohesion: 0.33
Nodes (5): Bukti dan batas validasi, Cakupan, Review dan pemeriksaan, Tindak lanjut audit: toolbar dan matriks, Validasi elevasi desain — 3 Desember 2026

## Knowledge Gaps
- **248 isolated node(s):** `name`, `version`, `private`, `type`, `#lib` (+243 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 349 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `busy()` connect `PRODUCT.md` to `lib/ClassWorkspace.svelte`, `request`, `login/+page.svelte`?**
  _High betweenness centrality (0.216) - this node is a cross-community bridge._
- **What connects `name`, `version`, `private` to the rest of the system?**
  _248 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `PRD — RJI Smart TPQ` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Should `"user"` be split into smaller, more focused modules?**
  _Cohesion score 0.05048076923076923 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.044444444444444446 - nodes in this community are weakly interconnected._
- **Should `akses/+page.svelte` be split into smaller, more focused modules?**
  _Cohesion score 0.06417112299465241 - nodes in this community are weakly interconnected._
- **Should `MasterError` be split into smaller, more focused modules?**
  _Cohesion score 0.0686641697877653 - nodes in this community are weakly interconnected._