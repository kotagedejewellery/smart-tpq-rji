# Graph Report - tpq-rji  (2026-12-22)

## Corpus Check
- 377 files · ~2,222,652 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 352 file(s) not represented in the graph (top: (none) 320, .log 18, .crdownload 9)

## Summary
- 1732 nodes · 4453 edges · 126 communities (98 shown, 28 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 63 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1f56a706`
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
- holidays.integration.test.ts
- Pemetaan status RJI Smart TPQ — 1 Desember 2026
- akses/+page.svelte
- report-excel.ts
- lib/student-status.ts
- PRODUCT.md
- login/+page.svelte
- createClass
- student-profile.ts
- Analisis spreadsheet presensi
- Brief sistem — RJI Smart TPQ
- restore-test.sh
- lib/pagination.ts
- backup.sh
- ClassRoster.svelte
- Rencana implementasi — frontend lebih dahulu
- Analisis status implementasi RJI Smart TPQ
- requiredText
- 4. Panduan admin per menu
- Status implementasi RJI Smart TPQ
- Skenario
- auth.ts
- teacher-records.ts
- lib/operations.ts
- reset-admin-password.mjs
- chrome-startup.mjs
- Proposal UI/UX dashboard /akses
- Startup Chrome untuk pemeriksaan UI CI
- Validasi header dan konfirmasi — 3 Desember 2026
- student
- adminTransaction
- Validasi navigasi dan favicon — 3 Desember 2026
- "user"
- master.ts
- pg
- Logo transparan RJI - 3 Desember 2026
- RJI Smart TPQ - Design system
- access.test.ts
- Regresi overflow header 320px — 3 Desember 2026
- Audit UI/UX ke-9 — RJI Smart TPQ (/akses)
- accounts.ts
- Validasi elevasi desain — 3 Desember 2026
- Re-critique ke-5: admin/guru/wali, 1366/390/320px, 2026-12-14
- Re-critique ke-6: admin/guru/wali, 1920/1366/390/320px, 2026-12-14
- Audit UI/UX ke-7 — RJI Smart TPQ (/akses)
- report_card
- 020_record_edit_audit.sql
- 034_holidays.sql
- lib/report-scoring.ts
- credential_audit
- 028_schedule.sql
- teacher_schedule_snapshot
- class_audit
- record_deletion_audit
- 029_mudir.sql
- mudir.ts
- Re-critique ke-2: admin/guru/wali, 1366 dan 390px, 2026-12-11
- Re-critique ke-3: admin/guru/wali, 1366 dan 390px, 2026-12-11
- Panduan uji pengguna: satu guru dan satu wali
- svelte
- Email reset kata sandi dan pemulihan admin
- Re-audit #11: RJI Smart TPQ /akses
- Konsistensi halaman akses
- Re-critique: RJI Smart TPQ, admin/guru/wali, 1366 dan 390px, 2026-12-11
- Re-critique ke-4: admin/guru/wali, 1366 dan 390px, 2026-12-11
- Critique: RJI Smart TPQ, seluruh modul (admin/guru/wali, 320–1920px), 2026-12-10
- Re-audit #12: RJI Smart TPQ /akses
- report-cards.ts
- apply-new-migrations.sh
- lib/institution.ts
- holidays.ts
- Audit UI/UX ke-10 — RJI Smart TPQ (/akses)
- 026_class_cohort.sql
- Audit UI/UX ke-8 — RJI Smart TPQ (/akses)
- migrate.mjs
- 2026-12-17T08-45-49Z__app-src-routes-akses-page-svelte.md
- photo-resize.ts
- 2026-12-17T07-09-37Z__app-src-routes-akses-page-svelte.md
- Re-audit #13: RJI Smart TPQ /akses
- email.ts
- 030_institution_profile.sql
- workspace-ui-scenarios.mjs
- Panduan pemasangan server (VPS 1)
- lib/report-presentation.ts
- password-reset.integration.test.ts
- PromotionWizard.svelte
- lib/GuardianToday.svelte
- check-dashboard-ui.mjs
- Pemetaan impor riwayat presensi
- Validasi penyempurnaan rapor ? 3 Desember 2026
- app_src_lib_assets_rji_mark
- 039_teacher_attendance_month.sql
- lib/ScheduleWorkspace.svelte
- lib/ui-request.ts
- TECH-STACK-RESEARCH.md
- MasterError
- schedule.ts
- Proposal interaksi dan feedback RJI Smart TPQ
- student_registration
- student_creation_audit
- Pemeriksaan sumber impor riwayat
- access_audit
- ARCHITECTURE.md
- Panduan operasional — RJI Smart TPQ

## God Nodes (most connected - your core abstractions)
1. `MasterError` - 203 edges
2. `masterInput()` - 107 edges
3. `requiredText()` - 93 edges
4. `adminTransaction()` - 81 edges
5. `@sveltejs/kit` - 79 edges
6. `db` - 76 edges
7. `pg` - 58 edges
8. `vitest` - 51 edges
9. `masterResponse()` - 47 edges
10. `"user"` - 43 edges

## Surprising Connections (you probably didn't know these)
- `Penuntasan gap sinkronisasi dan santri pindahan` --references--> `checkMatrixSync()`  [INFERRED]
  docs/VALIDASI-RAPOR-UI.md → app/scripts/role-ui-scenarios.mjs
- `Pengesahan dan verifikasi rapor (21 Desember 2026)` --references--> `verifyReportCard()`  [INFERRED]
  docs/ARCHITECTURE.md → app/src/lib/server/report-cards.ts
- `P1 — Lindungi input selama request dan sediakan pemulihan yang aman` --references--> `saveTeacherAttendance()`  [INFERRED]
  docs/PROPOSAL-INTERAKSI-FEEDBACK-UX.md → app/src/lib/server/teacher-records.ts
- `Akses` --references--> `jakartaToday()`  [INFERRED]
  docs/ARCHITECTURE.md → app/src/lib/server/master.ts
- `Akses` --references--> `adminTransaction()`  [INFERRED]
  docs/ARCHITECTURE.md → app/src/lib/server/master.ts

## Import Cycles
- None detected.

## Communities (126 total, 28 thin omitted)

### Community 0 - "Instruksi Agen — Default Lintas Proyek"
Cohesion: 0.14
Nodes (13): Aturan Docker, Batas perubahan, Browser testing dan screenshot, Instruksi Agen — Default Lintas Proyek, Klarifikasi dan konteks proyek, Larangan staging dan commit oleh agen, Perbaikan bug, Perlindungan data dan database (+5 more)

### Community 1 - "STATUS-IMPLEMENTASI.md"
Cohesion: 0.21
Nodes (5): Ketersediaan identitas pada spreadsheet presensi, Sumber guru, Sumber santri, Tindak lanjut, Bukti kesiapan sistem — 2 Desember 2026

### Community 2 - "PRD — RJI Smart TPQ"
Cohesion: 0.10
Nodes (20): 10. Risiko dan dependensi, 11. Keputusan, 1. Tujuan dan dasar, 2. Pengguna dan hasil yang diharapkan, 3. Lingkup yang telah diimplementasikan, 4. Kebutuhan fungsional dan kriteria penerimaan, 5. Alur utama, 6. Data dan integritas (+12 more)

### Community 3 - "001_auth.sql"
Cohesion: 0.24
Nodes (8): "account", account_userId_idx, "session", session_userId_idx, "verification", verification_identifier_idx, account_status_audit, session_requires_enabled_user

### Community 4 - "package.json"
Cohesion: 0.04
Nodes (46): dependencies, better-auth, exceljs, @lucide/svelte, pg, postgres, qrcode-generator, devDependencies (+38 more)

### Community 6 - "Dialog perubahan belum disimpan — 3 Desember 2026"
Cohesion: 0.40
Nodes (4): Dialog perubahan belum disimpan — 3 Desember 2026, Penyebab, Perbaikan, Validasi

### Community 7 - "tsconfig.json"
Cohesion: 0.29
Nodes (6): compilerOptions, strict, types, extends, include, $app/tsconfig

### Community 8 - "sv"
Cohesion: 0.33
Nodes (5): Adding features, Building, Creating a project, Developing, sv

### Community 9 - "holidays.integration.test.ts"
Cohesion: 0.14
Nodes (17): Kind, kinds, recordDeletion(), requireCurrentVersion(), requireDraftOwner(), takeAuditTrail(), WithAuditTrail, deleteHoliday() (+9 more)

### Community 10 - "Pemetaan status RJI Smart TPQ — 1 Desember 2026"
Cohesion: 0.40
Nodes (5): Belum selesai atau belum dibuktikan, Bukti pengujian yang tercatat, Pemetaan status RJI Smart TPQ — 1 Desember 2026, Tersedia dalam implementasi, Usulan urutan

### Community 12 - "akses/+page.svelte"
Cohesion: 0.03
Nodes (3): app_src_app, ./$types, app_src_ui_system

### Community 13 - "report-excel.ts"
Cohesion: 0.19
Nodes (11): ExportRow, reportWorkbook(), TeacherRecap, teacherRecapWorkbook(), tpqRecapWorkbook(), RecapClass, recapFile(), recapLabel() (+3 more)

### Community 14 - "lib/student-status.ts"
Cohesion: 0.12
Nodes (13): row(), formatDate(), reportRangeLabel(), ExitReason, nisText(), nisValue(), statusLabels, studentStatus (+5 more)

### Community 17 - "PRODUCT.md"
Cohesion: 0.09
Nodes (20): Arah layout yang diusulkan, Batas implementasi, Feedback dan interaksi, Kriteria penerimaan, Proposal peningkatan UI/UX login — RJI Smart TPQ, Status alat dan keputusan terbuka, Temuan sebelum perubahan, Tujuan dan pengguna (+12 more)

### Community 18 - "login/+page.svelte"
Cohesion: 0.10
Nodes (3): r(), signIn(), validateEmail()

### Community 19 - "createClass"
Cohesion: 0.27
Nodes (10): linkAccess(), setup(), createClass(), createStudent(), importStudents(), listClasses(), blank, setup() (+2 more)

### Community 20 - "student-profile.ts"
Cohesion: 0.06
Nodes (69): mudirProfileFields, insertAccount(), parseEmail(), auditCategories, listAudit(), audit(), createRegistration(), decideRegistration() (+61 more)

### Community 22 - "Analisis spreadsheet presensi"
Cohesion: 0.22
Nodes (9): 1. Sumber dan cakupan pemeriksaan, 2. Presensi santri, 3. Anomali rumus total di spreadsheet santri, 4. Presensi guru dan jam amal (salinan Excel), 5. Aturan yang kini berlaku di aplikasi, 6. Masih menunggu penerimaan resmi TPQ, Analisis spreadsheet presensi, Presensi guru (+1 more)

### Community 24 - "Brief sistem — RJI Smart TPQ"
Cohesion: 0.29
Nodes (7): Alur kerja inti, Brief sistem — RJI Smart TPQ, Cakupan utama, Pengguna, Ringkasan, Teknologi dan status, Usulan ukuran keberhasilan

### Community 26 - "lib/pagination.ts"
Cohesion: 0.44
Nodes (7): clamp(), PAGE_SIZE, pageCount(), pageItems(), pageNumbers(), pageRange(), list

### Community 28 - "ClassRoster.svelte"
Cohesion: 0.05
Nodes (39): add, addDirty, addError, addInvalid(), addOpen, allSelected, blankAdd(), busy (+31 more)

### Community 29 - "Rencana implementasi — frontend lebih dahulu"
Cohesion: 0.33
Nodes (5): Keputusan dan ketergantungan, Pendekatan, Rencana implementasi — frontend lebih dahulu, Tahap 1 — Frontend, Tahap 2 — Backend dan integrasi

### Community 31 - "Analisis status implementasi RJI Smart TPQ"
Cohesion: 0.40
Nodes (5): Analisis status implementasi RJI Smart TPQ, Belum dibuktikan untuk penggunaan nyata, Sebagian atau masih memerlukan keputusan, Tersedia di aplikasi, Urutan yang disarankan

### Community 32 - "requiredText"
Cohesion: 0.12
Nodes (33): unlinkAccess(), adabRequired(), classReport(), classReportExport(), classStandings(), createLesson(), dashboardSummary(), entriesFor() (+25 more)

### Community 33 - "4. Panduan admin per menu"
Cohesion: 0.04
Nodes (47): 10. Daftar istilah, 1. Mengenal sistem, 2. Masuk dan kata sandi, 3. Menyiapkan sistem dari awal (admin), 4.10 Pembelajaran, 4.11 Laporan Kelas, 4.12 Rekap TPQ, 4.13 Rapor Santri (+39 more)

### Community 34 - "Status implementasi RJI Smart TPQ"
Cohesion: 0.33
Nodes (6): 1–3 Desember 2026 (ringkas), 21 Desember 2026, Belum dibuktikan atau masih perlu dikerjakan, Bukti pengujian, Status implementasi RJI Smart TPQ, Tersedia dalam proyek

### Community 35 - "Skenario"
Cohesion: 0.18
Nodes (11): Akses, master data, dan pembelajaran, Catatan pelaksanaan, Laporan, ekspor, dan impor, Operasional harian, Pemeriksaan internal, 1 Desember 2026, Pemeriksaan internal, 21 Desember 2026, Pengelolaan semester, Persiapan (+3 more)

### Community 36 - "auth.ts"
Cohesion: 0.21
Nodes (8): App, Locals, PUBLIC_PAGES, auth, sendMail(), ref_app, better-auth, ref_node_child_process

### Community 37 - "teacher-records.ts"
Cohesion: 0.09
Nodes (40): checkArchive(), inflate, months, readHistoryWorkbook(), statuses, studentHistoryImport(), days, monthNumbers (+32 more)

### Community 38 - "lib/operations.ts"
Cohesion: 0.16
Nodes (14): exportResponse(), students, monthlyProgress(), months, matchesReportPeriod(), parseCsvRows(), parseStudentCsv(), summarizeAttendance() (+6 more)

### Community 40 - "reset-admin-password.mjs"
Cohesion: 0.11
Nodes (18): email, entered, lines, muted, name, [nameArg, emailArg], pool, args (+10 more)

### Community 41 - "chrome-startup.mjs"
Cohesion: 0.15
Nodes (18): output, profile, output, pause(), until(), output, pause(), until() (+10 more)

### Community 42 - "Proposal UI/UX dashboard /akses"
Cohesion: 0.10
Nodes (18): Analisis dashboard `/akses`, Batas pemeriksaan, Kontrak yang harus dipertahankan, Temuan yang terbukti dari source, Alat dan batas analisis, Implementasi dan risiko, Keadaan kosong dan feedback, Komposisi yang diusulkan (+10 more)

### Community 44 - "Validasi header dan konfirmasi — 3 Desember 2026"
Cohesion: 0.33
Nodes (5): Batas validasi, Bukti pengujian, Penutupan gap pemulihan logout — 3 Desember 2026, Perubahan, Validasi header dan konfirmasi — 3 Desember 2026

### Community 45 - "student"
Cohesion: 0.15
Nodes (18): class_enrollment, class_enrollment_class_idx, guardian_student, school_class, student, teacher_class, user_role, student_audit (+10 more)

### Community 46 - "adminTransaction"
Cohesion: 0.22
Nodes (17): lessonCorrectionDetail(), cohortColor(), createCohort(), deleteCohort(), importPlacements(), listCohorts(), MAX_PLACEMENT_CSV, moveInput() (+9 more)

### Community 48 - "Validasi navigasi dan favicon — 3 Desember 2026"
Cohesion: 0.33
Nodes (5): Batas bukti, Bukti, Pemilihan favicon browser, Penyebab dan perubahan, Validasi navigasi dan favicon — 3 Desember 2026

### Community 49 - ""user""
Cohesion: 0.18
Nodes (12): "user", teacher_attendance, teacher_attendance_audit, teacher_attendance_audit_teacher_idx, password_change_attempt, password_change_audit, teacher_profile, teacher_profile_audit (+4 more)

### Community 50 - "master.ts"
Cohesion: 0.06
Nodes (76): classRoster(), db, deleteClass(), exitReasons, masterInput(), masterResponse(), mudirOn(), signaturePlace() (+68 more)

### Community 51 - "pg"
Cohesion: 0.22
Nodes (8): listAccounts(), deleteStudent(), listStudents(), GET(), GET(), ref_node_crypto, pg, vitest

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

### Community 56 - "Audit UI/UX ke-9 — RJI Smart TPQ (/akses)"
Cohesion: 0.25
Nodes (7): Audit UI/UX ke-9 — RJI Smart TPQ (/akses), Design Health Score, Design Specificity Verdict, Minor Observations, Persona Red Flags, Priority Issues, Questions to Consider

### Community 57 - "accounts.ts"
Cohesion: 0.27
Nodes (9): PASSWORD_MAX, PASSWORD_MIN, passwordLengthValid(), listAccessLinks(), requireUnusedEmail(), resetAccountPassword(), updateAccount(), changeOwnPassword() (+1 more)

### Community 58 - "Validasi elevasi desain — 3 Desember 2026"
Cohesion: 0.33
Nodes (5): Bukti dan batas validasi, Cakupan, Review dan pemeriksaan, Tindak lanjut audit: toolbar dan matriks, Validasi elevasi desain — 3 Desember 2026

### Community 59 - "Re-critique ke-5: admin/guru/wali, 1366/390/320px, 2026-12-14"
Cohesion: 0.25
Nodes (7): Deteksi, Heuristik Nielsen: 33/40 (sebelumnya 36; tanpa regresi, pemeriksaan lebih dalam), Minor, Perbaikan re-audit #4: semua tampil benar (presensi guru baca-saja, filter wali satu anak, Bulan+Tahun)., Persona, Prioritas, Re-critique ke-5: admin/guru/wali, 1366/390/320px, 2026-12-14

### Community 60 - "Re-critique ke-6: admin/guru/wali, 1920/1366/390/320px, 2026-12-14"
Cohesion: 0.25
Nodes (7): Deteksi, Heuristik Nielsen: 32/40 (sebelumnya 33; tanpa regresi, state error dan 320px diuji lebih dalam), Minor, Perbaikan #5 terkonfirmasi, Persona, Prioritas, Re-critique ke-6: admin/guru/wali, 1920/1366/390/320px, 2026-12-14

### Community 61 - "Audit UI/UX ke-7 — RJI Smart TPQ (/akses)"
Cohesion: 0.25
Nodes (7): Audit UI/UX ke-7 — RJI Smart TPQ (/akses), Design Health Score, Design Specificity Verdict, Minor Observations, Persona Red Flags, Priority Issues, Questions to Consider

### Community 62 - "report_card"
Cohesion: 0.39
Nodes (6): report_card, report_card_audit, report_card_audit_report_idx, report_card_class_idx, report_card_one_open_idx, report_card_verification_token_idx

### Community 63 - "020_record_edit_audit.sql"
Cohesion: 0.60
Nodes (4): account_profile_audit, account_profile_audit_target_idx, student_deletion_audit, student_deletion_audit_student_idx

### Community 64 - "034_holidays.sql"
Cohesion: 0.60
Nodes (4): holiday, holiday_audit, holiday_audit_holiday_idx, holiday_range_idx

### Community 65 - "lib/report-scoring.ts"
Cohesion: 0.26
Nodes (11): calculateReport(), componentGrade(), countedScores(), gradeForTenths(), isLegacyReport(), legacyReportComponents, ReportComponent, reportTotals() (+3 more)

### Community 67 - "028_schedule.sql"
Cohesion: 0.33
Nodes (7): academic_period, academic_period_audit, schedule_audit, schedule_audit_period_idx, schedule_slot, schedule_slot_period_idx, schedule_uniform

### Community 71 - "029_mudir.sql"
Cohesion: 0.53
Nodes (5): mudir, mudir_audit, mudir_audit_mudir_idx, mudir_open_key, mudir_starts_on_key

### Community 72 - "mudir.ts"
Cohesion: 0.07
Nodes (24): audit(), Bio, bioColumns, bioInsert, bioParams(), bioSet(), bioValues(), createMudir() (+16 more)

### Community 73 - "Re-critique ke-2: admin/guru/wali, 1366 dan 390px, 2026-12-11"
Cohesion: 0.33
Nodes (5): Deteksi, Heuristik Nielsen: 31/40 (baik), sebelumnya 28, Prioritas baru, Re-critique ke-2: admin/guru/wali, 1366 dan 390px, 2026-12-11, Temuan re-audit sebelumnya: semua selesai (P1 laporan ponsel, P1 rapor list/kartu, P2 kondisi awal/copy/perataan, P3 badge/pager/tautan kelas guru, copy presensi, riwayat rapor ponsel).

### Community 74 - "Re-critique ke-3: admin/guru/wali, 1366 dan 390px, 2026-12-11"
Cohesion: 0.33
Nodes (5): Deteksi, Heuristik Nielsen: 35/40 (baik sekali), sebelumnya 31, Prioritas baru (tanpa P0/P1), Re-critique ke-3: admin/guru/wali, 1366 dan 390px, 2026-12-11, Temuan re-audit ke-2: semua selesai. Impor/ekspor (Tahap 1-3) terverifikasi: dialog bertahap, konfirmasi buang, fokus kembali, menu Unduh desktop/ponsel/laci.

### Community 75 - "Panduan uji pengguna: satu guru dan satu wali"
Cohesion: 0.15
Nodes (12): Cara memandu, Dari pengamatan ke keputusan, Lembar catatan, Panduan uji pengguna: satu guru dan satu wali, Sebelum sesi, Sesi guru (ponsel, ±35 menit), Sesi wali (ponsel, ±20 menit), Fitur (+4 more)

### Community 76 - "svelte"
Cohesion: 0.10
Nodes (5): value(), DateStyle, student(), Ask, RequestFn

### Community 77 - "Email reset kata sandi dan pemulihan admin"
Cohesion: 0.18
Nodes (11): A. Siapkan Resend, B1. Uji key dari server (disarankan), B2. Simpan rahasia, B3. Buat ulang container aplikasi, B. Aktifkan di server, C. Uji, Cara kerja, Catatan untuk arsip (+3 more)

### Community 78 - "Re-audit #11: RJI Smart TPQ /akses"
Cohesion: 0.22
Nodes (8): Catatan kecil, Kekhasan desain, Masalah prioritas, Persona, Pertanyaan, Re-audit #11: RJI Smart TPQ /akses, Skor kesehatan desain, Yang sudah bagus

### Community 79 - "Konsistensi halaman akses"
Cohesion: 0.25
Nodes (7): Batas validasi, Konsistensi halaman akses, Pemeriksaan, Penuntasan cakupan role, Penuntasan gap hasil audit, Perubahan, Regresi proteksi isian setelah audit ulang

### Community 80 - "Re-critique: RJI Smart TPQ, admin/guru/wali, 1366 dan 390px, 2026-12-11"
Cohesion: 0.33
Nodes (5): Deteksi, Heuristik Nielsen: 28/40 (baik), sebelumnya 21, Prioritas baru, Re-critique: RJI Smart TPQ, admin/guru/wali, 1366 dan 390px, 2026-12-11, Temuan lama

### Community 81 - "Re-critique ke-4: admin/guru/wali, 1366 dan 390px, 2026-12-11"
Cohesion: 0.29
Nodes (6): Catatan, Deteksi, Heuristik Nielsen: 36/40, sebelumnya 35, Prioritas baru, Re-critique ke-4: admin/guru/wali, 1366 dan 390px, 2026-12-11, Temuan re-audit ke-3: semua selesai kecuali tombol Akun (sengaja; Kelas/Periode juga tombol sebaris).

### Community 82 - "Critique: RJI Smart TPQ, seluruh modul (admin/guru/wali, 320–1920px), 2026-12-10"
Cohesion: 0.40
Nodes (4): Critique: RJI Smart TPQ, seluruh modul (admin/guru/wali, 320–1920px), 2026-12-10, Deteksi, Heuristik Nielsen: 21/40 (cukup), Prioritas

### Community 83 - "Re-audit #12: RJI Smart TPQ /akses"
Cohesion: 0.50
Nodes (3): Catatan kecil, Masalah prioritas, Re-audit #12: RJI Smart TPQ /akses

### Community 84 - "report-cards.ts"
Cohesion: 0.19
Nodes (27): parseReportScores(), reportComponents, authorizeClass(), approveReportCard(), audit(), authorizeRead(), classReportCards(), classReportPrint() (+19 more)

### Community 86 - "lib/institution.ts"
Cohesion: 0.33
Nodes (3): app_src_lib_assets_rji_logo, institutionName, officialName

### Community 87 - "holidays.ts"
Cohesion: 0.09
Nodes (35): datesText(), Day, HolidayKind, holidayKinds, joinWords(), monthNames, nationalHolidayRanges(), nationalHolidays (+27 more)

### Community 88 - "Audit UI/UX ke-10 — RJI Smart TPQ (/akses)"
Cohesion: 0.25
Nodes (7): Audit UI/UX ke-10 — RJI Smart TPQ (/akses), Design Health Score, Design Specificity Verdict, Minor Observations, Persona Red Flags, Priority Issues, Questions to Consider

### Community 90 - "026_class_cohort.sql"
Cohesion: 0.47
Nodes (5): cohort, cohort_audit, cohort_audit_cohort_idx, cohort_name_key, school_class_cohort_idx

### Community 91 - "Audit UI/UX ke-8 — RJI Smart TPQ (/akses)"
Cohesion: 0.25
Nodes (7): Audit UI/UX ke-8 — RJI Smart TPQ (/akses), Design Health Score, Design Specificity Verdict, Minor Observations, Persona Red Flags, Priority Issues, Questions to Consider

### Community 92 - "migrate.mjs"
Cohesion: 0.16
Nodes (12): database, directory, dryRun, names, newOnly, pool, targetIndex, planNewMigrations() (+4 more)

### Community 93 - "2026-12-17T08-45-49Z__app-src-routes-akses-page-svelte.md"
Cohesion: 0.29
Nodes (6): Design Health Score: 26/40 (Acceptable), Design specificity, Minor, Persona red flags, Pertanyaan, Priority issues

### Community 95 - "2026-12-17T07-09-37Z__app-src-routes-akses-page-svelte.md"
Cohesion: 0.40
Nodes (4): Catatan keputusan, Design Health Score: 26/40 (Acceptable), Detector, Priority issues

### Community 97 - "Re-audit #13: RJI Smart TPQ /akses"
Cohesion: 0.50
Nodes (3): Catatan kecil, Masalah prioritas, Re-audit #13: RJI Smart TPQ /akses

### Community 99 - "email.ts"
Cohesion: 0.27
Nodes (8): emailEnabled(), escapeHtml(), Mail, MailTransport, passwordResetMail(), setMailTransport(), load(), load()

### Community 101 - "030_institution_profile.sql"
Cohesion: 0.67
Nodes (3): institution_profile, institution_profile_audit, institution_profile_audit_created_idx

### Community 102 - "workspace-ui-scenarios.mjs"
Cohesion: 0.14
Nodes (18): checkFeedback(), checkHeader(), advanceTeacherVersion(), blankProfile, card, checkWorkspaceDetails(), holidayCalendar(), holidays (+10 more)

### Community 103 - "Panduan pemasangan server (VPS 1)"
Cohesion: 0.29
Nodes (7): 1. Periksa server, 2. Siapkan akses server ke repository, 3. Siapkan rahasia dan database, 4. Hubungkan GitHub Actions ke server, 5. Isi database, 6. Jalankan deploy pertama dan periksa, Panduan pemasangan server (VPS 1)

### Community 104 - "lib/report-presentation.ts"
Cohesion: 0.32
Nodes (3): approvedHistory(), formatScore(), HistoryItem

### Community 105 - "password-reset.integration.test.ts"
Cohesion: 0.36
Nodes (6): createAccount(), setAccountEnabled(), headers(), post(), setup(), signIn()

### Community 106 - "PromotionWizard.svelte"
Cohesion: 0.14
Nodes (7): classJilidOptions, MIN_MEETINGS, percent(), rankStudents(), Standing, StandingCounts, s()

### Community 107 - "lib/GuardianToday.svelte"
Cohesion: 0.14
Nodes (3): today(), group(), owed

### Community 108 - "check-dashboard-ui.mjs"
Cohesion: 0.23
Nodes (15): checkCancelledNavigation(), login(), output, pause(), until(), checkDiscard(), checkAdminForms(), checkMatrixSync() (+7 more)

### Community 109 - "Pemetaan impor riwayat presensi"
Cohesion: 0.29
Nodes (7): 1. Cara impor di aplikasi, 2. Hasil pemeriksaan sumber santri, 3. Hasil pemeriksaan sumber guru, 4. Daftar periksa sebelum mengimpor data nyata, Pemetaan impor riwayat presensi, Riwayat presensi guru, Riwayat presensi santri

### Community 110 - "Validasi penyempurnaan rapor ? 3 Desember 2026"
Cohesion: 0.29
Nodes (6): Pemeriksaan browser dan visual, Pemeriksaan otomatis, Penuntasan gap sinkronisasi dan santri pindahan, Review dan batas verifikasi, Ruang lingkup, Validasi penyempurnaan rapor ? 3 Desember 2026

### Community 112 - "039_teacher_attendance_month.sql"
Cohesion: 0.67
Nodes (3): teacher_attendance_month, teacher_attendance_month_audit, teacher_attendance_month_audit_month_idx

### Community 113 - "lib/ScheduleWorkspace.svelte"
Cohesion: 0.15
Nodes (14): sendJson(), changePeriod(), closeDrawer(), discardChanges(), load(), remove(), removeEditing(), reportSaved() (+6 more)

### Community 120 - "MasterError"
Cohesion: 0.17
Nodes (23): createHolidays(), parseHoliday(), semester(), updateHoliday(), dashboardTasks(), exitStudent(), insertStudent(), MasterError (+15 more)

### Community 121 - "schedule.ts"
Cohesion: 0.15
Nodes (29): CohortColor, cohortColors, neutral, weekdays, listPeriods(), audit(), copySchedule(), createClassSlots() (+21 more)

### Community 123 - "Proposal interaksi dan feedback RJI Smart TPQ"
Cohesion: 0.14
Nodes (12): Batas dan dokumentasi, Kesimpulan, Matriks cakupan, P1 — Lindungi input selama request dan sediakan pemulihan yang aman, Pola interaksi yang diusulkan, Proposal interaksi dan feedback RJI Smart TPQ, Temuan dan prioritas, Urutan implementasi dan penerimaan (+4 more)

### Community 125 - "student_registration"
Cohesion: 0.70
Nodes (4): student_registration, student_registration_audit, student_registration_audit_idx, student_registration_state_idx

### Community 127 - "Pemeriksaan sumber impor riwayat"
Cohesion: 0.50
Nodes (4): Pemeriksaan sumber impor riwayat, Presensi dan jadwal guru, Presensi santri, Tindak lanjut dan batas

### Community 129 - "ARCHITECTURE.md"
Cohesion: 0.17
Nodes (8): Data dan migrasi, Integrasi dan deploy, Pengesahan dan verifikasi rapor (21 Desember 2026), Penyajian rapor kelas dan cetak (3 Desember 2026, masih berlaku), Peta modul, Arsip: deploy migrasi 019–022 (Desember 2026), Isi pembaruan, Langkah yang dulu dijalankan

### Community 130 - "Panduan operasional — RJI Smart TPQ"
Cohesion: 0.22
Nodes (9): 1. Pengembangan dan pengujian, 2. Lingkungan produksi, 3. Deploy otomatis, 4. Migrasi manual, 5. Backup dan pemulihan, 6. Tugas admin yang perlu bantuan server, 7. Status yang masih perlu dibuktikan, Panduan operasional — RJI Smart TPQ (+1 more)

## Knowledge Gaps
- **505 isolated node(s):** `name`, `version`, `private`, `type`, `#lib` (+500 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 699 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **28 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `adminTransaction()` connect `adminTransaction` to `requiredText`, `schedule.ts`, `STATUS-IMPLEMENTASI.md`, `teacher-records.ts`, `mudir.ts`, `password-reset.integration.test.ts`, `holidays.integration.test.ts`, `master.ts`, `createClass`, `pg`, `student-profile.ts`, `report-cards.ts`, `holidays.ts`, `MasterError`, `accounts.ts`?**
  _High betweenness centrality (0.160) - this node is a cross-community bridge._
- **Why does `MasterError` connect `MasterError` to `requiredText`, `schedule.ts`, `teacher-records.ts`, `lib/operations.ts`, `mudir.ts`, `password-reset.integration.test.ts`, `holidays.integration.test.ts`, `report-excel.ts`, `adminTransaction`, `master.ts`, `createClass`, `student-profile.ts`, `report-cards.ts`, `pg`, `holidays.ts`, `accounts.ts`?**
  _High betweenness centrality (0.067) - this node is a cross-community bridge._
- **Why does `vitest` connect `pg` to `package.json`, `holidays.integration.test.ts`, `report-excel.ts`, `lib/student-status.ts`, `createClass`, `student-profile.ts`, `lib/pagination.ts`, `requiredText`, `auth.ts`, `teacher-records.ts`, `lib/operations.ts`, `adminTransaction`, `access.test.ts`, `accounts.ts`, `lib/report-scoring.ts`, `mudir.ts`, `report-cards.ts`, `holidays.ts`, `migrate.mjs`, `lib/report-presentation.ts`, `password-reset.integration.test.ts`, `PromotionWizard.svelte`, `lib/ScheduleWorkspace.svelte`, `lib/ui-request.ts`, `MasterError`, `schedule.ts`?**
  _High betweenness centrality (0.065) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `adminTransaction()` (e.g. with `Akses` and `TECH-STACK.md`) actually correct?**
  _`adminTransaction()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `name`, `version`, `private` to the rest of the system?**
  _505 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Instruksi Agen — Default Lintas Proyek` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._
- **Should `PRD — RJI Smart TPQ` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._