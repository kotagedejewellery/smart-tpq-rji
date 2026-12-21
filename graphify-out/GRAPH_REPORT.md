# Graph Report - tpq-rji  (2026-12-21)

## Corpus Check
- 366 files · ~2,204,438 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 352 file(s) not represented in the graph (top: (none) 320, .log 18, .crdownload 9)

## Summary
- 1596 nodes · 4202 edges · 132 communities (98 shown, 34 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 42 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `57e05628`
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
- lessons.ts
- Pemetaan status RJI Smart TPQ — 1 Desember 2026
- jadwal-kbm/+page.svelte
- lib/date-format.ts
- PRODUCT.md
- masterInput
- student-profile.ts
- Analisis spreadsheet presensi
- Brief sistem — RJI Smart TPQ
- restore-test.sh
- lib/pagination.ts
- backup.sh
- password-reset.integration.test.ts
- Rencana implementasi — frontend lebih dahulu
- Analisis status implementasi RJI Smart TPQ
- teacher-records.ts
- Pemeriksaan sumber impor riwayat
- Status implementasi RJI Smart TPQ
- Uji penerimaan RJI Smart TPQ
- RJI Smart TPQ
- TECH-STACK-RESEARCH.md
- Ketersediaan identitas pada spreadsheet presensi
- Deploy migrasi 019–022 ke VPS 1
- chrome-startup.mjs
- Proposal UI/UX dashboard /akses
- Startup Chrome untuk pemeriksaan UI CI
- Validasi header dan konfirmasi — 3 Desember 2026
- student
- lib/report-scoring.ts
- Validasi navigasi dan favicon — 3 Desember 2026
- "user"
- Proposal interaksi dan feedback RJI Smart TPQ
- report-excel.ts
- Logo transparan RJI - 3 Desember 2026
- RJI Smart TPQ - Design system
- access.test.ts
- Regresi overflow header 320px — 3 Desember 2026
- Audit UI/UX ke-9 — RJI Smart TPQ (/akses)
- lesson_session
- Validasi elevasi desain — 3 Desember 2026
- Re-critique ke-5: admin/guru/wali, 1366/390/320px, 2026-12-14
- Re-critique ke-6: admin/guru/wali, 1920/1366/390/320px, 2026-12-14
- Audit UI/UX ke-7 — RJI Smart TPQ (/akses)
- report_card
- 020_record_edit_audit.sql
- 034_holidays.sql
- requiredText
- credential_audit
- 028_schedule.sql
- teacher_schedule_snapshot
- class_audit
- record_deletion_audit
- 029_mudir.sql
- lib/ExportMenu.svelte
- Re-critique ke-2: admin/guru/wali, 1366 dan 390px, 2026-12-11
- Re-critique ke-3: admin/guru/wali, 1366 dan 390px, 2026-12-11
- Panduan uji pengguna: satu guru dan satu wali
- svelte
- history-import.ts
- Re-audit #11: RJI Smart TPQ /akses
- Konsistensi halaman akses
- Re-critique: RJI Smart TPQ, admin/guru/wali, 1366 dan 390px, 2026-12-11
- Re-critique ke-4: admin/guru/wali, 1366 dan 390px, 2026-12-11
- Critique: RJI Smart TPQ, seluruh modul (admin/guru/wali, 320–1920px), 2026-12-10
- Re-audit #12: RJI Smart TPQ /akses
- report-cards.ts
- apply-new-migrations.sh
- lib/institution.ts
- lib/teacher-attendance.ts
- Audit UI/UX ke-10 — RJI Smart TPQ (/akses)
- 026_class_cohort.sql
- Audit UI/UX ke-8 — RJI Smart TPQ (/akses)
- migrate.mjs
- 2026-12-17T08-45-49Z__app-src-routes-akses-page-svelte.md
- lib/MudirWorkspace.svelte
- 2026-12-17T07-09-37Z__app-src-routes-akses-page-svelte.md
- Re-audit #13: RJI Smart TPQ /akses
- adminTransaction
- mudir.ts
- ref_node_crypto
- workspace-ui-scenarios.mjs
- MasterError
- record-workspace.ts
- lib/ScheduleWorkspace.svelte
- validDate
- login/+page.svelte
- check-dashboard-ui.mjs
- lib/ClassWorkspace.svelte
- Validasi penyempurnaan rapor ? 3 Desember 2026
- app_src_lib_assets_rji_mark
- 032_teacher_work_schedule.sql
- 4. Kebutuhan fungsional dan kriteria penerimaan
- +layout.svelte
- tpq-recap.ts
- api/recap/+server.ts
- lib/report-presentation.ts
- pg
- schedule.ts
- lib/GuardianToday.svelte
- national-holidays.ts
- deletion.ts
- student_registration
- 007_teacher_attendance.sql
- students/[id]/profile/+server.ts
- access_audit
- report-cards/[id]/+server.ts
- schedule/[id]/+server.ts

## God Nodes (most connected - your core abstractions)
1. `MasterError` - 201 edges
2. `masterInput()` - 105 edges
3. `requiredText()` - 92 edges
4. `@sveltejs/kit` - 78 edges
5. `adminTransaction()` - 77 edges
6. `db` - 74 edges
7. `pg` - 58 edges
8. `vitest` - 51 edges
9. `masterResponse()` - 45 edges
10. `"user"` - 40 edges

## Surprising Connections (you probably didn't know these)
- `Penuntasan gap sinkronisasi dan santri pindahan` --references--> `checkMatrixSync()`  [INFERRED]
  docs/VALIDASI-RAPOR-UI.md → app/scripts/role-ui-scenarios.mjs
- `P1 — Lindungi input selama request dan sediakan pemulihan yang aman` --references--> `saveTeacherAttendance()`  [INFERRED]
  docs/PROPOSAL-INTERAKSI-FEEDBACK-UX.md → app/src/lib/server/teacher-records.ts
- `P2 — Lengkapi konfirmasi, validasi, dan hasil aksi` --references--> `saveTeacherAttendance()`  [INFERRED]
  docs/PROPOSAL-INTERAKSI-FEEDBACK-UX.md → app/src/lib/server/teacher-records.ts
- `P2 — Lengkapi konfirmasi, validasi, dan hasil aksi` --references--> `resetAccountPassword()`  [EXTRACTED]
  docs/PROPOSAL-INTERAKSI-FEEDBACK-UX.md → app/src/lib/server/accounts.ts
- `P2 — Lengkapi konfirmasi, validasi, dan hasil aksi` --references--> `saveLesson()`  [INFERRED]
  docs/PROPOSAL-INTERAKSI-FEEDBACK-UX.md → app/src/lib/server/lessons.ts

## Import Cycles
- None detected.

## Communities (132 total, 34 thin omitted)

### Community 0 - "Instruksi Agen — Default Lintas Proyek"
Cohesion: 0.15
Nodes (12): Aturan Docker, Batas perubahan, Instruksi Agen — Default Lintas Proyek, Klarifikasi dan konteks proyek, Larangan staging dan commit oleh agen, Perbaikan bug, Perlindungan data dan database, Prinsip akhir (+4 more)

### Community 1 - "STATUS-IMPLEMENTASI.md"
Cohesion: 0.20
Nodes (7): Guru, Pemeriksaan pemetaan impor riwayat, Santri, Tindak lanjut, Modul dan akses, Penyajian rapor kelas dan cetak (3 Desember 2026), Bukti kesiapan sistem — 2 Desember 2026

### Community 2 - "PRD — RJI Smart TPQ"
Cohesion: 0.18
Nodes (11): 10. Risiko dan dependensi, 11. Keputusan yang perlu dikonfirmasi TPQ, 1. Tujuan dan dasar, 2. Pengguna dan hasil yang diharapkan, 3. Lingkup versi awal yang diusulkan, 5. Alur utama, 6. Data dan integritas, 7. Kebutuhan nonfungsional (+3 more)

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

### Community 9 - "lessons.ts"
Cohesion: 0.15
Nodes (26): MIN_MEETINGS, percent(), rankStudents(), Standing, StandingCounts, adabRequired(), classReport(), classReportExport() (+18 more)

### Community 10 - "Pemetaan status RJI Smart TPQ — 1 Desember 2026"
Cohesion: 0.40
Nodes (5): Belum selesai atau belum dibuktikan, Bukti pengujian yang tercatat, Pemetaan status RJI Smart TPQ — 1 Desember 2026, Tersedia dalam implementasi, Usulan urutan

### Community 13 - "jadwal-kbm/+page.svelte"
Cohesion: 0.13
Nodes (3): legend, teacher(), uniformDays

### Community 14 - "lib/date-format.ts"
Cohesion: 0.23
Nodes (10): DateStyle, formatDate(), reportRangeLabel(), ExitReason, statusLabels, studentStatus, studentStatusText(), Field (+2 more)

### Community 17 - "PRODUCT.md"
Cohesion: 0.09
Nodes (20): Arah layout yang diusulkan, Batas implementasi, Feedback dan interaksi, Kriteria penerimaan, Proposal peningkatan UI/UX login — RJI Smart TPQ, Status alat dan keputusan terbuka, Temuan sebelum perubahan, Tujuan dan pengguna (+12 more)

### Community 19 - "masterInput"
Cohesion: 0.08
Nodes (38): masterInput(), masterResponse(), url, DELETE(), POST(), POST(), POST(), POST() (+30 more)

### Community 20 - "student-profile.ts"
Cohesion: 0.06
Nodes (61): students, monthlyProgress(), months, matchesReportPeriod(), parseCsvRows(), parseStudentCsv(), summarizeAttendance(), insertAccount() (+53 more)

### Community 22 - "Analisis spreadsheet presensi"
Cohesion: 0.22
Nodes (9): Analisis salinan presensi guru, Analisis spreadsheet presensi, Anomali yang memerlukan verifikasi, Hal yang belum dipastikan, Hasil presensi santri yang terverifikasi, Jam amal, Keputusan untuk persiapan implementasi, Rekap kehadiran dan kegiatan (+1 more)

### Community 24 - "Brief sistem — RJI Smart TPQ"
Cohesion: 0.29
Nodes (7): Alur kerja inti, Brief sistem — RJI Smart TPQ, Cakupan utama, Ringkasan, Teknologi dan status, Tujuan dan pengguna, Usulan ukuran keberhasilan

### Community 26 - "lib/pagination.ts"
Cohesion: 0.25
Nodes (7): clamp(), PAGE_SIZE, pageCount(), pageItems(), pageNumbers(), pageRange(), list

### Community 28 - "password-reset.integration.test.ts"
Cohesion: 0.06
Nodes (41): email, entered, lines, muted, name, [nameArg, emailArg], pool, args (+33 more)

### Community 29 - "Rencana implementasi — frontend lebih dahulu"
Cohesion: 0.33
Nodes (5): Keputusan dan ketergantungan, Pendekatan, Rencana implementasi — frontend lebih dahulu, Tahap 1 — Frontend, Tahap 2 — Backend dan integrasi

### Community 31 - "Analisis status implementasi RJI Smart TPQ"
Cohesion: 0.40
Nodes (5): Analisis status implementasi RJI Smart TPQ, Belum dibuktikan untuk penggunaan nyata, Sebagian atau masih memerlukan keputusan, Tersedia di aplikasi, Urutan yang disarankan

### Community 32 - "teacher-records.ts"
Cohesion: 0.37
Nodes (11): holidayDates(), attendanceWriter(), fields, saveTeacherAttendance(), saveWorkSchedule(), teacherAttendance(), teacherMonthRecap(), teacherSchedulePeriods() (+3 more)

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
Cohesion: 0.05
Nodes (40): 1. Commit dan push (komputer Windows), 2. Pantau workflow, 3. Periksa kondisi VPS, 4. Backup database (wajib), 5. Build image dan jalankan migrasi, 6. Jalankan ulang workflow, 7. Uji setelah deploy, Bukti yang perlu dicatat (+32 more)

### Community 41 - "chrome-startup.mjs"
Cohesion: 0.14
Nodes (19): output, profile, output, pause(), until(), output, pause(), until() (+11 more)

### Community 42 - "Proposal UI/UX dashboard /akses"
Cohesion: 0.10
Nodes (18): Analisis dashboard `/akses`, Batas pemeriksaan, Kontrak yang harus dipertahankan, Temuan yang terbukti dari source, Alat dan batas analisis, Implementasi dan risiko, Keadaan kosong dan feedback, Komposisi yang diusulkan (+10 more)

### Community 44 - "Validasi header dan konfirmasi — 3 Desember 2026"
Cohesion: 0.33
Nodes (5): Batas validasi, Bukti pengujian, Penutupan gap pemulihan logout — 3 Desember 2026, Perubahan, Validasi header dan konfirmasi — 3 Desember 2026

### Community 45 - "student"
Cohesion: 0.29
Nodes (9): class_enrollment, class_enrollment_class_idx, guardian_student, school_class, student, teacher_class, user_role, student_audit (+1 more)

### Community 46 - "lib/report-scoring.ts"
Cohesion: 0.26
Nodes (11): calculateReport(), componentGrade(), countedScores(), gradeForTenths(), isLegacyReport(), legacyReportComponents, ReportComponent, reportTotals() (+3 more)

### Community 48 - "Validasi navigasi dan favicon — 3 Desember 2026"
Cohesion: 0.33
Nodes (5): Batas bukti, Bukti, Pemilihan favicon browser, Penyebab dan perubahan, Validasi navigasi dan favicon — 3 Desember 2026

### Community 49 - ""user""
Cohesion: 0.18
Nodes (13): "user", password_change_attempt, password_change_audit, student_photo, student_profile, student_profile_audit, student_profile_audit_student_idx, teacher_profile (+5 more)

### Community 50 - "Proposal interaksi dan feedback RJI Smart TPQ"
Cohesion: 0.14
Nodes (12): Batas dan dokumentasi, Kesimpulan, Matriks cakupan, P1 — Lindungi input selama request dan sediakan pemulihan yang aman, Pola interaksi yang diusulkan, Proposal interaksi dan feedback RJI Smart TPQ, Temuan dan prioritas, Urutan implementasi dan penerimaan (+4 more)

### Community 51 - "report-excel.ts"
Cohesion: 0.21
Nodes (12): exportResponse(), toCsv(), ExportRow, reportWorkbook(), studentProgressWorkbook(), TeacherRecap, teacherRecapWorkbook(), GET() (+4 more)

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

### Community 57 - "lesson_session"
Cohesion: 0.60
Nodes (5): lesson_audit, lesson_entry, lesson_entry_student_idx, lesson_session, lesson_session_class_date_idx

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
Cohesion: 0.60
Nodes (5): report_card, report_card_audit, report_card_audit_report_idx, report_card_class_idx, report_card_one_open_idx

### Community 63 - "020_record_edit_audit.sql"
Cohesion: 0.60
Nodes (4): account_profile_audit, account_profile_audit_target_idx, student_deletion_audit, student_deletion_audit_student_idx

### Community 64 - "034_holidays.sql"
Cohesion: 0.60
Nodes (4): holiday, holiday_audit, holiday_audit_holiday_idx, holiday_range_idx

### Community 65 - "requiredText"
Cohesion: 0.13
Nodes (14): db, requiredText(), GET(), GET(), GET(), GET(), GET(), GET() (+6 more)

### Community 67 - "028_schedule.sql"
Cohesion: 0.33
Nodes (7): academic_period, academic_period_audit, schedule_audit, schedule_audit_period_idx, schedule_slot, schedule_slot_period_idx, schedule_uniform

### Community 71 - "029_mudir.sql"
Cohesion: 0.53
Nodes (5): mudir, mudir_audit, mudir_audit_mudir_idx, mudir_open_key, mudir_starts_on_key

### Community 73 - "Re-critique ke-2: admin/guru/wali, 1366 dan 390px, 2026-12-11"
Cohesion: 0.33
Nodes (5): Deteksi, Heuristik Nielsen: 31/40 (baik), sebelumnya 28, Prioritas baru, Re-critique ke-2: admin/guru/wali, 1366 dan 390px, 2026-12-11, Temuan re-audit sebelumnya: semua selesai (P1 laporan ponsel, P1 rapor list/kartu, P2 kondisi awal/copy/perataan, P3 badge/pager/tautan kelas guru, copy presensi, riwayat rapor ponsel).

### Community 74 - "Re-critique ke-3: admin/guru/wali, 1366 dan 390px, 2026-12-11"
Cohesion: 0.33
Nodes (5): Deteksi, Heuristik Nielsen: 35/40 (baik sekali), sebelumnya 31, Prioritas baru (tanpa P0/P1), Re-critique ke-3: admin/guru/wali, 1366 dan 390px, 2026-12-11, Temuan re-audit ke-2: semua selesai. Impor/ekspor (Tahap 1-3) terverifikasi: dialog bertahap, konfirmasi buang, fokus kembali, menu Unduh desktop/ponsel/laci.

### Community 75 - "Panduan uji pengguna: satu guru dan satu wali"
Cohesion: 0.22
Nodes (8): Cara memandu, Dari pengamatan ke keputusan, Di luar sesi ini, Lembar catatan, Panduan uji pengguna: satu guru dan satu wali, Sebelum sesi, Sesi guru (ponsel, ±30 menit), Sesi wali (ponsel, ±20 menit)

### Community 77 - "history-import.ts"
Cohesion: 0.19
Nodes (12): checkArchive(), inflate, months, readHistoryWorkbook(), statuses, studentHistoryImport(), days, monthNumbers (+4 more)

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
Cohesion: 0.26
Nodes (22): parseReportScores(), reportComponents, authorizeClass(), approveReportCard(), audit(), authorizeRead(), classReportCards(), classReportPrint() (+14 more)

### Community 86 - "lib/institution.ts"
Cohesion: 0.33
Nodes (3): app_src_lib_assets_rji_logo, institutionName, officialName

### Community 87 - "lib/teacher-attendance.ts"
Cohesion: 0.21
Nodes (14): formatDuration(), isoWeekday(), monthDates(), pad(), scheduledDates(), SchedulePeriod, sessionKeys, summarizeTeacherAttendance() (+6 more)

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

### Community 94 - "lib/MudirWorkspace.svelte"
Cohesion: 0.18
Nodes (14): closeDrawer(), dayBefore(), discardChanges(), latest, load(), remove(), reportSaved(), requestClose() (+6 more)

### Community 95 - "2026-12-17T07-09-37Z__app-src-routes-akses-page-svelte.md"
Cohesion: 0.40
Nodes (4): Catatan keputusan, Design Health Score: 26/40 (Acceptable), Detector, Priority issues

### Community 97 - "Re-audit #13: RJI Smart TPQ /akses"
Cohesion: 0.50
Nodes (3): Catatan kecil, Masalah prioritas, Re-audit #13: RJI Smart TPQ /akses

### Community 99 - "adminTransaction"
Cohesion: 0.08
Nodes (44): cohortColor(), createCohort(), deleteCohort(), importPlacements(), listCohorts(), MAX_PLACEMENT_CSV, moveInput(), moveStudents() (+36 more)

### Community 100 - "mudir.ts"
Cohesion: 0.12
Nodes (28): classRoster(), audit(), createMudir(), currentMudir(), dayBefore(), deleteMudir(), setup(), listMudir() (+20 more)

### Community 101 - "ref_node_crypto"
Cohesion: 0.17
Nodes (16): linkAccess(), setup(), semester(), shift(), createClass(), createStudent(), createPeriod(), listPeriods() (+8 more)

### Community 102 - "workspace-ui-scenarios.mjs"
Cohesion: 0.14
Nodes (18): checkFeedback(), checkHeader(), advanceTeacherVersion(), blankProfile, card, checkWorkspaceDetails(), holidayCalendar(), holidays (+10 more)

### Community 103 - "MasterError"
Cohesion: 0.12
Nodes (24): requireUnusedEmail(), setAccountEnabled(), updateAccount(), lessonCorrectionDetail(), deleteHoliday(), classCohort(), classHomeroom(), classJilid() (+16 more)

### Community 104 - "record-workspace.ts"
Cohesion: 0.12
Nodes (6): value(), row(), Ask, RequestFn, day(), owed

### Community 105 - "lib/ScheduleWorkspace.svelte"
Cohesion: 0.21
Nodes (10): changePeriod(), closeDrawer(), discardChanges(), load(), remove(), removeEditing(), reportSaved(), requestClose() (+2 more)

### Community 106 - "validDate"
Cohesion: 0.21
Nodes (15): createHolidays(), Holiday, holidayCalendar(), holidayOn(), nextDay(), onHoliday(), parseHoliday(), semester() (+7 more)

### Community 108 - "check-dashboard-ui.mjs"
Cohesion: 0.23
Nodes (15): checkCancelledNavigation(), login(), output, pause(), until(), checkDiscard(), checkAdminForms(), checkMatrixSync() (+7 more)

### Community 110 - "Validasi penyempurnaan rapor ? 3 Desember 2026"
Cohesion: 0.29
Nodes (6): Pemeriksaan browser dan visual, Pemeriksaan otomatis, Penuntasan gap sinkronisasi dan santri pindahan, Review dan batas verifikasi, Ruang lingkup, Validasi penyempurnaan rapor ? 3 Desember 2026

### Community 112 - "032_teacher_work_schedule.sql"
Cohesion: 0.67
Nodes (3): teacher_work_schedule, teacher_work_schedule_audit, teacher_work_schedule_audit_teacher_idx

### Community 113 - "4. Kebutuhan fungsional dan kriteria penerimaan"
Cohesion: 0.29
Nodes (7): 4. Kebutuhan fungsional dan kriteria penerimaan, F1 — Master dan akses, F2 — Pertemuan dan pembelajaran, F3 — Laporan dan dashboard, F4 — Rapor, F5 — Ekspor, pemulihan dan audit, Presensi pada spreadsheet sumber

### Community 114 - "+layout.svelte"
Cohesion: 0.33
Nodes (3): app_src_app, ./$types, app_src_ui_system

### Community 117 - "tpq-recap.ts"
Cohesion: 0.22
Nodes (12): jakartaToday(), ATTENTION_ALPA, ATTENTION_MIN_RECORDS, ATTENTION_PERCENT, Counts, isoWeekday(), percent(), rates() (+4 more)

### Community 118 - "api/recap/+server.ts"
Cohesion: 0.33
Nodes (6): tpqRecapWorkbook(), RecapClass, recapFile(), recapLabel(), TpqRecap, GET()

### Community 119 - "lib/report-presentation.ts"
Cohesion: 0.24
Nodes (3): approvedHistory(), formatScore(), HistoryItem

### Community 120 - "pg"
Cohesion: 0.13
Nodes (17): createAccount(), listAccessLinks(), listAccounts(), resetAccountPassword(), unlinkAccess(), listClasses(), reopenPlacement(), requireActiveClass() (+9 more)

### Community 121 - "schedule.ts"
Cohesion: 0.22
Nodes (22): periodHolidays(), audit(), copySchedule(), createSlot(), currentSlot(), deleteSlot(), editablePeriod(), findPeriod() (+14 more)

### Community 122 - "lib/GuardianToday.svelte"
Cohesion: 0.19
Nodes (4): CohortColor, cohortColors, neutral, weekdays

### Community 123 - "national-holidays.ts"
Cohesion: 0.21
Nodes (8): Day, HolidayKind, holidayKinds, nationalHolidayRanges(), nationalHolidays, nationalHolidayYears, nextDay(), count()

### Community 124 - "deletion.ts"
Cohesion: 0.31
Nodes (10): Kind, kinds, recordDeletion(), requireCurrentVersion(), requireDraftOwner(), takeAuditTrail(), WithAuditTrail, deleteLessonDraft() (+2 more)

### Community 125 - "student_registration"
Cohesion: 0.70
Nodes (4): student_registration, student_registration_audit, student_registration_audit_idx, student_registration_state_idx

### Community 126 - "007_teacher_attendance.sql"
Cohesion: 0.67
Nodes (3): teacher_attendance, teacher_attendance_audit, teacher_attendance_audit_teacher_idx

### Community 127 - "students/[id]/profile/+server.ts"
Cohesion: 0.83
Nodes (3): GET(), PUT(), respond()

## Knowledge Gaps
- **432 isolated node(s):** `name`, `version`, `private`, `type`, `#lib` (+427 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 618 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **34 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `pg` to `package.json`, `lessons.ts`, `lib/date-format.ts`, `masterInput`, `student-profile.ts`, `lib/pagination.ts`, `password-reset.integration.test.ts`, `teacher-records.ts`, `lib/report-scoring.ts`, `report-excel.ts`, `access.test.ts`, `lib/ExportMenu.svelte`, `history-import.ts`, `report-cards.ts`, `lib/teacher-attendance.ts`, `migrate.mjs`, `adminTransaction`, `mudir.ts`, `ref_node_crypto`, `lib/report-presentation.ts`, `national-holidays.ts`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **Why does `MasterError` connect `MasterError` to `report-cards/[id]/+server.ts`, `schedule/[id]/+server.ts`, `lessons.ts`, `masterInput`, `student-profile.ts`, `password-reset.integration.test.ts`, `teacher-records.ts`, `requiredText`, `history-import.ts`, `report-cards.ts`, `adminTransaction`, `mudir.ts`, `ref_node_crypto`, `validDate`, `tpq-recap.ts`, `api/recap/+server.ts`, `pg`, `schedule.ts`, `deletion.ts`, `students/[id]/profile/+server.ts`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **Why does `pg` connect `pg` to `teacher-records.ts`, `requiredText`, `adminTransaction`, `package.json`, `ref_node_crypto`, `mudir.ts`, `MasterError`, `lessons.ts`, `validDate`, `history-import.ts`, `migrate.mjs`, `deletion.ts`, `student-profile.ts`, `report-cards.ts`, `tpq-recap.ts`, `schedule.ts`, `password-reset.integration.test.ts`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **What connects `name`, `version`, `private` to the rest of the system?**
  _432 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.044444444444444446 - nodes in this community are weakly interconnected._
- **Should `akses/+page.svelte` be split into smaller, more focused modules?**
  _Cohesion score 0.03636363636363636 - nodes in this community are weakly interconnected._
- **Should `jadwal-kbm/+page.svelte` be split into smaller, more focused modules?**
  _Cohesion score 0.13450292397660818 - nodes in this community are weakly interconnected._