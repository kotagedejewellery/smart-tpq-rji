# Graph Report - tpq-rji  (2026-12-21)

## Corpus Check
- 359 files · ~2,198,982 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 352 file(s) not represented in the graph (top: (none) 320, .log 18, .crdownload 9)

## Summary
- 1566 nodes · 4055 edges · 120 communities (90 shown, 30 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 41 edges (avg confidence: 0.86)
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
- login/+page.svelte
- MasterError
- student-profile.ts
- Analisis spreadsheet presensi
- Brief sistem — RJI Smart TPQ
- restore-test.sh
- lib/pagination.ts
- backup.sh
- accounts.ts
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
- lib/operations.ts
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
- student_audit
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
- requiredText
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
- check-dashboard-ui.mjs
- pg
- workspace-ui-scenarios.mjs
- 027_teacher_profile.sql
- lib/GuardianToday.svelte
- lib/ScheduleWorkspace.svelte
- holidays.ts
- role-ui-scenarios.mjs
- lib/ClassWorkspace.svelte
- Validasi penyempurnaan rapor ? 3 Desember 2026
- app_src_lib_assets_rji_mark
- 032_teacher_work_schedule.sql
- 4. Kebutuhan fungsional dan kriteria penerimaan
- +layout.svelte
- tpq-recap.ts
- report-excel.ts
- lib/report-presentation.ts

## God Nodes (most connected - your core abstractions)
1. `MasterError` - 193 edges
2. `masterInput()` - 99 edges
3. `requiredText()` - 89 edges
4. `@sveltejs/kit` - 75 edges
5. `adminTransaction()` - 72 edges
6. `db` - 71 edges
7. `pg` - 56 edges
8. `vitest` - 50 edges
9. `masterResponse()` - 43 edges
10. `"user"` - 38 edges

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

## Communities (120 total, 30 thin omitted)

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
Nodes (24): MIN_MEETINGS, percent(), rankStudents(), Standing, StandingCounts, adabRequired(), classReport(), classStandings() (+16 more)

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

### Community 19 - "MasterError"
Cohesion: 0.05
Nodes (95): lessonCorrectionDetail(), classRoster(), db, deleteHoliday(), updateHoliday(), classCohort(), classHomeroom(), classJilid() (+87 more)

### Community 20 - "student-profile.ts"
Cohesion: 0.09
Nodes (38): parseCsvRows(), deletePhoto(), getProfile(), genders, importProfiles(), MAX_PROFILE_CSV, norm(), parseRows() (+30 more)

### Community 22 - "Analisis spreadsheet presensi"
Cohesion: 0.22
Nodes (9): Analisis salinan presensi guru, Analisis spreadsheet presensi, Anomali yang memerlukan verifikasi, Hal yang belum dipastikan, Hasil presensi santri yang terverifikasi, Jam amal, Keputusan untuk persiapan implementasi, Rekap kehadiran dan kegiatan (+1 more)

### Community 24 - "Brief sistem — RJI Smart TPQ"
Cohesion: 0.29
Nodes (7): Alur kerja inti, Brief sistem — RJI Smart TPQ, Cakupan utama, Ringkasan, Teknologi dan status, Tujuan dan pengguna, Usulan ukuran keberhasilan

### Community 26 - "lib/pagination.ts"
Cohesion: 0.35
Nodes (7): clamp(), PAGE_SIZE, pageCount(), pageItems(), pageNumbers(), pageRange(), list

### Community 28 - "accounts.ts"
Cohesion: 0.05
Nodes (53): email, entered, lines, muted, name, [nameArg, emailArg], pool, args (+45 more)

### Community 29 - "Rencana implementasi — frontend lebih dahulu"
Cohesion: 0.33
Nodes (5): Keputusan dan ketergantungan, Pendekatan, Rencana implementasi — frontend lebih dahulu, Tahap 1 — Frontend, Tahap 2 — Backend dan integrasi

### Community 31 - "Analisis status implementasi RJI Smart TPQ"
Cohesion: 0.40
Nodes (5): Analisis status implementasi RJI Smart TPQ, Belum dibuktikan untuk penggunaan nyata, Sebagian atau masih memerlukan keputusan, Tersedia di aplikasi, Urutan yang disarankan

### Community 32 - "teacher-records.ts"
Cohesion: 0.26
Nodes (14): teacherRecapWorkbook(), attendanceWriter(), fields, jakartaToday(), saveTeacherAttendance(), saveWorkSchedule(), teacherAttendance(), teacherMonthRecap() (+6 more)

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
Nodes (18): output, profile, output, pause(), until(), output, pause(), until() (+10 more)

### Community 42 - "Proposal UI/UX dashboard /akses"
Cohesion: 0.10
Nodes (18): Analisis dashboard `/akses`, Batas pemeriksaan, Kontrak yang harus dipertahankan, Temuan yang terbukti dari source, Alat dan batas analisis, Implementasi dan risiko, Keadaan kosong dan feedback, Komposisi yang diusulkan (+10 more)

### Community 44 - "Validasi header dan konfirmasi — 3 Desember 2026"
Cohesion: 0.33
Nodes (5): Batas validasi, Bukti pengujian, Penutupan gap pemulihan logout — 3 Desember 2026, Perubahan, Validasi header dan konfirmasi — 3 Desember 2026

### Community 45 - "student"
Cohesion: 0.24
Nodes (11): class_enrollment, class_enrollment_class_idx, guardian_student, school_class, student, teacher_class, user_role, student_photo (+3 more)

### Community 46 - "lib/report-scoring.ts"
Cohesion: 0.26
Nodes (11): calculateReport(), componentGrade(), countedScores(), gradeForTenths(), isLegacyReport(), legacyReportComponents, ReportComponent, reportTotals() (+3 more)

### Community 48 - "Validasi navigasi dan favicon — 3 Desember 2026"
Cohesion: 0.33
Nodes (5): Batas bukti, Bukti, Pemilihan favicon browser, Penyebab dan perubahan, Validasi navigasi dan favicon — 3 Desember 2026

### Community 49 - ""user""
Cohesion: 0.19
Nodes (11): "user", access_audit, access_audit_target_user_idx, teacher_attendance, teacher_attendance_audit, teacher_attendance_audit_teacher_idx, password_change_attempt, password_change_audit (+3 more)

### Community 50 - "Proposal interaksi dan feedback RJI Smart TPQ"
Cohesion: 0.14
Nodes (12): Batas dan dokumentasi, Kesimpulan, Matriks cakupan, P1 — Lindungi input selama request dan sediakan pemulihan yang aman, Pola interaksi yang diusulkan, Proposal interaksi dan feedback RJI Smart TPQ, Temuan dan prioritas, Urutan implementasi dan penerimaan (+4 more)

### Community 51 - "lib/operations.ts"
Cohesion: 0.18
Nodes (11): exportResponse(), students, monthlyProgress(), months, matchesReportPeriod(), parseStudentCsv(), summarizeAttendance(), toCsv() (+3 more)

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

### Community 76 - "svelte"
Cohesion: 0.10
Nodes (5): value(), student(), PHOTO_MAX_BYTES, Ask, RequestFn

### Community 77 - "requiredText"
Cohesion: 0.09
Nodes (31): moveInput(), checkArchive(), inflate, months, readHistoryWorkbook(), statuses, studentHistoryImport(), parseHoliday() (+23 more)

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
Cohesion: 0.16
Nodes (34): parseReportScores(), reportComponents, Kind, kinds, recordDeletion(), requireCurrentVersion(), requireDraftOwner(), takeAuditTrail() (+26 more)

### Community 86 - "lib/institution.ts"
Cohesion: 0.33
Nodes (3): app_src_lib_assets_rji_logo, institutionName, officialName

### Community 87 - "lib/teacher-attendance.ts"
Cohesion: 0.21
Nodes (13): formatDuration(), isoWeekday(), monthDates(), pad(), scheduledDates(), SchedulePeriod, sessionKeys, summarizeTeacherAttendance() (+5 more)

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
Cohesion: 0.14
Nodes (18): closeDrawer(), dayBefore(), discardChanges(), latest, load(), remove(), reportSaved(), requestClose() (+10 more)

### Community 95 - "2026-12-17T07-09-37Z__app-src-routes-akses-page-svelte.md"
Cohesion: 0.40
Nodes (4): Catatan keputusan, Design Health Score: 26/40 (Acceptable), Detector, Priority issues

### Community 97 - "Re-audit #13: RJI Smart TPQ /akses"
Cohesion: 0.50
Nodes (3): Catatan kecil, Masalah prioritas, Re-audit #13: RJI Smart TPQ /akses

### Community 99 - "adminTransaction"
Cohesion: 0.06
Nodes (65): CohortColor, cohortColors, neutral, weekdays, cohortColor(), createCohort(), deleteCohort(), importPlacements() (+57 more)

### Community 100 - "check-dashboard-ui.mjs"
Cohesion: 0.23
Nodes (11): checkCancelledNavigation(), login(), output, pause(), until(), checkDiscard(), checkFeedback(), checkHeader() (+3 more)

### Community 101 - "pg"
Cohesion: 0.10
Nodes (30): linkAccess(), auditCategories, listAudit(), setup(), createHolidays(), semester(), shift(), createLesson() (+22 more)

### Community 102 - "workspace-ui-scenarios.mjs"
Cohesion: 0.23
Nodes (12): card, checkWorkspaceDetails(), holidayCalendar(), holidays, holidaySuggestions, promotionFixture(), promotionStudent(), queuedCard() (+4 more)

### Community 103 - "027_teacher_profile.sql"
Cohesion: 0.67
Nodes (3): teacher_profile, teacher_profile_audit, teacher_profile_audit_teacher_idx

### Community 104 - "lib/GuardianToday.svelte"
Cohesion: 0.11
Nodes (4): row(), day(), setup(), owed

### Community 105 - "lib/ScheduleWorkspace.svelte"
Cohesion: 0.20
Nodes (7): changePeriod(), closeDrawer(), discardChanges(), load(), removeEditing(), requestClose(), showToday()

### Community 106 - "holidays.ts"
Cohesion: 0.13
Nodes (18): Day, HolidayKind, holidayKinds, nationalHolidayRanges(), nationalHolidays, nationalHolidayYears, nextDay(), count() (+10 more)

### Community 108 - "role-ui-scenarios.mjs"
Cohesion: 0.40
Nodes (9): checkAdminForms(), checkMatrixSync(), checkRoleFlows(), controls(), printResponse(), reportFixture(), resetRoleCard(), setCardState() (+1 more)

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
Cohesion: 0.23
Nodes (12): holidayDates(), ATTENTION_ALPA, ATTENTION_MIN_RECORDS, ATTENTION_PERCENT, Counts, isoWeekday(), percent(), rates() (+4 more)

### Community 118 - "report-excel.ts"
Cohesion: 0.26
Nodes (8): ExportRow, TeacherRecap, tpqRecapWorkbook(), RecapClass, recapFile(), recapLabel(), TpqRecap, GET()

### Community 119 - "lib/report-presentation.ts"
Cohesion: 0.24
Nodes (3): approvedHistory(), formatScore(), HistoryItem

## Knowledge Gaps
- **428 isolated node(s):** `name`, `version`, `private`, `type`, `#lib` (+423 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 615 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **30 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `pg` to `package.json`, `lessons.ts`, `lib/date-format.ts`, `MasterError`, `lib/pagination.ts`, `accounts.ts`, `teacher-records.ts`, `lib/report-scoring.ts`, `lib/operations.ts`, `access.test.ts`, `lib/ExportMenu.svelte`, `requiredText`, `report-cards.ts`, `lib/teacher-attendance.ts`, `migrate.mjs`, `lib/MudirWorkspace.svelte`, `adminTransaction`, `holidays.ts`, `lib/report-presentation.ts`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **Why does `MasterError` connect `MasterError` to `teacher-records.ts`, `adminTransaction`, `pg`, `lessons.ts`, `holidays.ts`, `requiredText`, `lib/operations.ts`, `report-cards.ts`, `student-profile.ts`, `tpq-recap.ts`, `report-excel.ts`, `accounts.ts`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Why does `pg` connect `pg` to `teacher-records.ts`, `adminTransaction`, `package.json`, `lessons.ts`, `holidays.ts`, `requiredText`, `migrate.mjs`, `MasterError`, `report-cards.ts`, `student-profile.ts`, `tpq-recap.ts`, `accounts.ts`?**
  _High betweenness centrality (0.046) - this node is a cross-community bridge._
- **What connects `name`, `version`, `private` to the rest of the system?**
  _428 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.044444444444444446 - nodes in this community are weakly interconnected._
- **Should `akses/+page.svelte` be split into smaller, more focused modules?**
  _Cohesion score 0.04 - nodes in this community are weakly interconnected._
- **Should `jadwal-kbm/+page.svelte` be split into smaller, more focused modules?**
  _Cohesion score 0.13450292397660818 - nodes in this community are weakly interconnected._