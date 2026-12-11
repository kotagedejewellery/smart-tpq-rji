# Graph Report - tpq-rji  (2026-12-11)

## Corpus Check
- 232 files · ~2,106,926 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 352 file(s) not represented in the graph (top: (none) 320, .log 18, .crdownload 9)

## Summary
- 954 nodes · 2308 edges · 83 communities (56 shown, 27 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 29 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3004df96`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Instruksi Agen — Default Lintas Proyek
- STATUS-IMPLEMENTASI.md
- PRD — RJI Smart TPQ
- 001_auth.sql
- package.json
- Dialog perubahan belum disimpan — 3 Desember 2026
- tsconfig.json
- sv
- +layout.svelte
- Pemetaan status RJI Smart TPQ — 1 Desember 2026
- akses/+page.svelte
- progress/export/+server.ts
- lib/operations.ts
- PRODUCT.md
- lib/StudentWorkspace.svelte
- master.ts
- student-profile.ts
- Analisis spreadsheet presensi
- Brief sistem — RJI Smart TPQ
- restore-test.sh
- request
- backup.sh
- check-dashboard-ui.mjs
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
- check-favicon-ui.mjs
- Proposal UI/UX dashboard /akses
- Startup Chrome untuk pemeriksaan UI CI
- Validasi header dan konfirmasi — 3 Desember 2026
- student
- Validasi navigasi dan favicon — 3 Desember 2026
- "user"
- Proposal interaksi dan feedback RJI Smart TPQ
- MasterError
- Logo transparan RJI - 3 Desember 2026
- RJI Smart TPQ - Design system
- access.test.ts
- Regresi overflow header 320px — 3 Desember 2026
- report-cards.ts
- lesson_session
- Validasi elevasi desain — 3 Desember 2026
- bootstrap-admin.mjs
- lib/AccountWorkspace.svelte
- report_card
- 020_record_edit_audit.sql
- access_audit
- student_audit
- credential_audit
- academic_period_audit
- teacher_schedule_snapshot
- class_audit
- record_deletion_audit
- login/+page.svelte
- lib/pagination.ts
- role-ui-scenarios.mjs
- lib/ClassWorkspace.svelte
- lib/date-format.ts
- busy
- lib/report-presentation.ts
- migrate.mjs
- Validasi penyempurnaan rapor ? 3 Desember 2026
- Re-critique: RJI Smart TPQ, admin/guru/wali, 1366 dan 390px, 2026-12-11
- rapor/[id]/+page.svelte
- Critique: RJI Smart TPQ, seluruh modul (admin/guru/wali, 320–1920px), 2026-12-10

## God Nodes (most connected - your core abstractions)
1. `MasterError` - 113 edges
2. `masterInput()` - 59 edges
3. `requiredText()` - 56 edges
4. `@sveltejs/kit` - 44 edges
5. `db` - 41 edges
6. `pg` - 38 edges
7. `vitest` - 36 edges
8. `adminTransaction()` - 35 edges
9. `"user"` - 27 edges
10. `masterResponse()` - 23 edges

## Surprising Connections (you probably didn't know these)
- `Penuntasan gap sinkronisasi dan santri pindahan` --references--> `checkMatrixSync()`  [INFERRED]
  docs/VALIDASI-RAPOR-UI.md → app/scripts/role-ui-scenarios.mjs
- `P2 — Lengkapi konfirmasi, validasi, dan hasil aksi` --references--> `saveLesson()`  [INFERRED]
  docs/PROPOSAL-INTERAKSI-FEEDBACK-UX.md → app/src/lib/server/lessons.ts
- `P1 — Lindungi input selama request dan sediakan pemulihan yang aman` --references--> `saveTeacherAttendance()`  [INFERRED]
  docs/PROPOSAL-INTERAKSI-FEEDBACK-UX.md → app/src/lib/server/teacher-records.ts
- `P2 — Lengkapi konfirmasi, validasi, dan hasil aksi` --references--> `saveTeacherAttendance()`  [INFERRED]
  docs/PROPOSAL-INTERAKSI-FEEDBACK-UX.md → app/src/lib/server/teacher-records.ts
- `P2 — Lengkapi konfirmasi, validasi, dan hasil aksi` --references--> `focusActionFeedback()`  [INFERRED]
  docs/PROPOSAL-INTERAKSI-FEEDBACK-UX.md → app/src/routes/akses/+page.svelte

## Import Cycles
- None detected.

## Communities (83 total, 27 thin omitted)

### Community 0 - "Instruksi Agen — Default Lintas Proyek"
Cohesion: 0.15
Nodes (12): Aturan Docker, Batas perubahan, Instruksi Agen — Default Lintas Proyek, Klarifikasi dan konteks proyek, Larangan staging dan commit oleh agen, Perbaikan bug, Perlindungan data dan database, Prinsip akhir (+4 more)

### Community 1 - "STATUS-IMPLEMENTASI.md"
Cohesion: 0.28
Nodes (3): Modul dan akses, Penyajian rapor kelas dan cetak (3 Desember 2026), Bukti kesiapan sistem — 2 Desember 2026

### Community 2 - "PRD — RJI Smart TPQ"
Cohesion: 0.11
Nodes (18): 10. Risiko dan dependensi, 11. Keputusan yang perlu dikonfirmasi TPQ, 1. Tujuan dan dasar, 2. Pengguna dan hasil yang diharapkan, 3. Lingkup versi awal yang diusulkan, 4. Kebutuhan fungsional dan kriteria penerimaan, 5. Alur utama, 6. Data dan integritas (+10 more)

### Community 3 - "001_auth.sql"
Cohesion: 0.24
Nodes (8): "account", account_userId_idx, "session", session_userId_idx, "verification", verification_identifier_idx, account_status_audit, session_requires_enabled_user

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
Cohesion: 0.33
Nodes (3): app_src_app, ./$types, app_src_ui_system

### Community 10 - "Pemetaan status RJI Smart TPQ — 1 Desember 2026"
Cohesion: 0.40
Nodes (5): Belum selesai atau belum dibuktikan, Bukti pengujian yang tercatat, Pemetaan status RJI Smart TPQ — 1 Desember 2026, Tersedia dalam implementasi, Usulan urutan

### Community 13 - "progress/export/+server.ts"
Cohesion: 0.19
Nodes (12): exportResponse(), toCsv(), classReportExport(), ExportRow, reportWorkbook(), studentProgressWorkbook(), GET(), GET() (+4 more)

### Community 14 - "lib/operations.ts"
Cohesion: 0.23
Nodes (7): students, monthlyProgress(), months, matchesReportPeriod(), parseStudentCsv(), summarizeAttendance(), RFC-4180

### Community 17 - "PRODUCT.md"
Cohesion: 0.10
Nodes (19): Arah layout yang diusulkan, Batas implementasi, Feedback dan interaksi, Kriteria penerimaan, Proposal peningkatan UI/UX login — RJI Smart TPQ, Status alat dan keputusan terbuka, Tujuan dan pengguna, Batas dan kendala (+11 more)

### Community 19 - "master.ts"
Cohesion: 0.08
Nodes (44): db, deleteClass(), listClasses(), masterInput(), masterResponse(), url, listPeriods(), DELETE() (+36 more)

### Community 20 - "student-profile.ts"
Cohesion: 0.10
Nodes (38): parseCsvRows(), deletePhoto(), getProfile(), genders, importProfiles(), MAX_PROFILE_CSV, norm(), parseRows() (+30 more)

### Community 22 - "Analisis spreadsheet presensi"
Cohesion: 0.22
Nodes (9): Analisis salinan presensi guru, Analisis spreadsheet presensi, Anomali yang memerlukan verifikasi, Hal yang belum dipastikan, Hasil presensi santri yang terverifikasi, Jam amal, Keputusan untuk persiapan implementasi, Rekap kehadiran dan kegiatan (+1 more)

### Community 24 - "Brief sistem — RJI Smart TPQ"
Cohesion: 0.29
Nodes (7): Alur kerja inti, Brief sistem — RJI Smart TPQ, Cakupan utama, Ringkasan, Teknologi dan status, Tujuan dan pengguna, Usulan ukuran keberhasilan

### Community 26 - "request"
Cohesion: 0.17
Nodes (15): changeTeacherHistoryContext(), focusActionFeedback(), readJson(), request(), resetTeacherHistoryPreview(), retryList(), runHistory(), runProfileImport() (+7 more)

### Community 28 - "check-dashboard-ui.mjs"
Cohesion: 0.19
Nodes (15): checkCancelledNavigation(), login(), output, pause(), until(), checkDiscard(), checkFeedback(), checkHeader() (+7 more)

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

### Community 41 - "check-favicon-ui.mjs"
Cohesion: 0.15
Nodes (14): output, profile, output, pause(), until(), startChrome(), waitForChrome(), ref_node_child_process (+6 more)

### Community 42 - "Proposal UI/UX dashboard /akses"
Cohesion: 0.10
Nodes (18): Analisis dashboard `/akses`, Batas pemeriksaan, Kontrak yang harus dipertahankan, Temuan yang terbukti dari source, Alat dan batas analisis, Implementasi dan risiko, Keadaan kosong dan feedback, Komposisi yang diusulkan (+10 more)

### Community 44 - "Validasi header dan konfirmasi — 3 Desember 2026"
Cohesion: 0.33
Nodes (5): Batas validasi, Bukti pengujian, Penutupan gap pemulihan logout — 3 Desember 2026, Perubahan, Validasi header dan konfirmasi — 3 Desember 2026

### Community 45 - "student"
Cohesion: 0.24
Nodes (11): class_enrollment, class_enrollment_class_idx, guardian_student, school_class, student, teacher_class, user_role, student_photo (+3 more)

### Community 48 - "Validasi navigasi dan favicon — 3 Desember 2026"
Cohesion: 0.33
Nodes (5): Batas bukti, Bukti, Pemilihan favicon browser, Penyebab dan perubahan, Validasi navigasi dan favicon — 3 Desember 2026

### Community 49 - ""user""
Cohesion: 0.36
Nodes (6): "user", teacher_attendance, teacher_attendance_audit, teacher_attendance_audit_teacher_idx, password_change_attempt, password_change_audit

### Community 50 - "Proposal interaksi dan feedback RJI Smart TPQ"
Cohesion: 0.17
Nodes (10): Batas dan dokumentasi, Kesimpulan, Matriks cakupan, Pola interaksi yang diusulkan, Proposal interaksi dan feedback RJI Smart TPQ, Urutan implementasi dan penerimaan, Yang sudah tersedia, Implementasi (+2 more)

### Community 51 - "MasterError"
Cohesion: 0.06
Nodes (91): createAccount(), linkAccess(), listAccessLinks(), listAccounts(), parseEmail(), requireUnusedEmail(), resetAccountPassword(), setAccountEnabled() (+83 more)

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

### Community 56 - "report-cards.ts"
Cohesion: 0.17
Nodes (27): calculateReport(), componentGrade(), gradeForTenths(), parseReportScores(), reportComponents, authorizeClass(), approveReportCard(), audit() (+19 more)

### Community 57 - "lesson_session"
Cohesion: 0.60
Nodes (5): lesson_audit, lesson_entry, lesson_entry_student_idx, lesson_session, lesson_session_class_date_idx

### Community 58 - "Validasi elevasi desain — 3 Desember 2026"
Cohesion: 0.33
Nodes (5): Bukti dan batas validasi, Cakupan, Review dan pemeriksaan, Tindak lanjut audit: toolbar dan matriks, Validasi elevasi desain — 3 Desember 2026

### Community 60 - "bootstrap-admin.mjs"
Cohesion: 0.12
Nodes (14): email, entered, lines, muted, name, [nameArg, emailArg], pool, App (+6 more)

### Community 62 - "report_card"
Cohesion: 0.60
Nodes (5): report_card, report_card_audit, report_card_audit_report_idx, report_card_class_idx, report_card_one_open_idx

### Community 63 - "020_record_edit_audit.sql"
Cohesion: 0.60
Nodes (4): account_profile_audit, account_profile_audit_target_idx, student_deletion_audit, student_deletion_audit_student_idx

### Community 72 - "lib/pagination.ts"
Cohesion: 0.35
Nodes (7): clamp(), PAGE_SIZE, pageCount(), pageItems(), pageNumbers(), pageRange(), list

### Community 73 - "role-ui-scenarios.mjs"
Cohesion: 0.40
Nodes (9): checkAdminForms(), checkMatrixSync(), checkRoleFlows(), controls(), printResponse(), reportFixture(), resetRoleCard(), setCardState() (+1 more)

### Community 74 - "lib/ClassWorkspace.svelte"
Cohesion: 0.38
Nodes (8): closeDrawer(), discardChanges(), done(), focusFeedback(), remove(), requestClose(), save(), toggleActive()

### Community 75 - "lib/date-format.ts"
Cohesion: 0.39
Nodes (6): DateStyle, formatDate(), reportRangeLabel(), Field, installIndonesianValidation(), validationText()

### Community 76 - "busy"
Cohesion: 0.32
Nodes (4): RequestError, uiRequest(), busy(), Temuan sebelum perubahan

### Community 77 - "lib/report-presentation.ts"
Cohesion: 0.28
Nodes (3): approvedHistory(), formatScore(), HistoryItem

### Community 78 - "migrate.mjs"
Cohesion: 0.29
Nodes (6): database, directory, names, pool, targetIndex, ref_node_url

### Community 79 - "Validasi penyempurnaan rapor ? 3 Desember 2026"
Cohesion: 0.29
Nodes (6): Pemeriksaan browser dan visual, Pemeriksaan otomatis, Penuntasan gap sinkronisasi dan santri pindahan, Review dan batas verifikasi, Ruang lingkup, Validasi penyempurnaan rapor ? 3 Desember 2026

### Community 80 - "Re-critique: RJI Smart TPQ, admin/guru/wali, 1366 dan 390px, 2026-12-11"
Cohesion: 0.33
Nodes (5): Deteksi, Heuristik Nielsen: 28/40 (baik), sebelumnya 21, Prioritas baru, Re-critique: RJI Smart TPQ, admin/guru/wali, 1366 dan 390px, 2026-12-11, Temuan lama

### Community 82 - "Critique: RJI Smart TPQ, seluruh modul (admin/guru/wali, 320–1920px), 2026-12-10"
Cohesion: 0.40
Nodes (4): Critique: RJI Smart TPQ, seluruh modul (admin/guru/wali, 320–1920px), 2026-12-10, Deteksi, Heuristik Nielsen: 21/40 (cukup), Prioritas

## Knowledge Gaps
- **271 isolated node(s):** `name`, `version`, `private`, `type`, `#lib` (+266 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 386 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **27 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `busy()` connect `busy` to `lib/StudentWorkspace.svelte`, `request`, `login/+page.svelte`?**
  _High betweenness centrality (0.197) - this node is a cross-community bridge._
- **Why does `Proposal peningkatan UI/UX login — RJI Smart TPQ` connect `PRODUCT.md` to `busy`?**
  _High betweenness centrality (0.192) - this node is a cross-community bridge._
- **Why does `Temuan sebelum perubahan` connect `busy` to `PRODUCT.md`?**
  _High betweenness centrality (0.191) - this node is a cross-community bridge._
- **What connects `name`, `version`, `private` to the rest of the system?**
  _271 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `PRD — RJI Smart TPQ` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.044444444444444446 - nodes in this community are weakly interconnected._
- **Should `akses/+page.svelte` be split into smaller, more focused modules?**
  _Cohesion score 0.05714285714285714 - nodes in this community are weakly interconnected._