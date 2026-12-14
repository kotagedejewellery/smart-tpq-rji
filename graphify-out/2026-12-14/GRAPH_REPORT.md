# Graph Report - tpq-rji  (2026-12-14)

## Corpus Check
- 245 files · ~2,124,618 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 352 file(s) not represented in the graph (top: (none) 320, .log 18, .crdownload 9)

## Summary
- 1044 nodes · 2415 edges · 92 communities (63 shown, 29 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 29 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ae3c883b`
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
- report-cards.ts
- lib/operations.ts
- PRODUCT.md
- MasterError
- student-profile.ts
- Analisis spreadsheet presensi
- Brief sistem — RJI Smart TPQ
- restore-test.sh
- request
- backup.sh
- lib/report-presentation.ts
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
- student
- Validasi navigasi dan favicon — 3 Desember 2026
- "user"
- Proposal interaksi dan feedback RJI Smart TPQ
- Konsistensi halaman akses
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
- access_audit
- student_audit
- credential_audit
- academic_period_audit
- teacher_schedule_snapshot
- class_audit
- record_deletion_audit
- login/+page.svelte
- resetTeacherHistoryPreview
- Re-critique ke-2: admin/guru/wali, 1366 dan 390px, 2026-12-11
- Re-critique ke-3: admin/guru/wali, 1366 dan 390px, 2026-12-11
- master.ts
- lib/AccountWorkspace.svelte
- lib/date-format.ts
- Re-critique: RJI Smart TPQ, admin/guru/wali, 1366 dan 390px, 2026-12-11
- Re-critique ke-4: admin/guru/wali, 1366 dan 390px, 2026-12-11
- Critique: RJI Smart TPQ, seluruh modul (admin/guru/wali, 320–1920px), 2026-12-10
- lib/pagination.ts
- lib/ClassWorkspace.svelte
- lib/ExportMenu.svelte
- Panduan manual deployment VPS 1
- bootstrap-admin.mjs
- Audit UI/UX ke-10 — RJI Smart TPQ (/akses)
- photo-resize.ts
- Audit UI/UX ke-8 — RJI Smart TPQ (/akses)
- rapor/[id]/+page.svelte

## God Nodes (most connected - your core abstractions)
1. `MasterError` - 115 edges
2. `masterInput()` - 59 edges
3. `requiredText()` - 56 edges
4. `@sveltejs/kit` - 45 edges
5. `db` - 42 edges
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
- `Penuntasan gap hasil audit` --references--> `time()`  [INFERRED]
  docs/VALIDASI-HALAMAN-AKSES-UX.md → app/src/lib/server/teacher-history-import.ts
- `P1 — Lindungi input selama request dan sediakan pemulihan yang aman` --references--> `saveTeacherAttendance()`  [INFERRED]
  docs/PROPOSAL-INTERAKSI-FEEDBACK-UX.md → app/src/lib/server/teacher-records.ts
- `P2 — Lengkapi konfirmasi, validasi, dan hasil aksi` --references--> `saveTeacherAttendance()`  [INFERRED]
  docs/PROPOSAL-INTERAKSI-FEEDBACK-UX.md → app/src/lib/server/teacher-records.ts

## Import Cycles
- None detected.

## Communities (92 total, 29 thin omitted)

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

### Community 13 - "report-cards.ts"
Cohesion: 0.22
Nodes (22): calculateReport(), componentGrade(), gradeForTenths(), parseReportScores(), reportComponents, authorizeClass(), approveReportCard(), audit() (+14 more)

### Community 14 - "lib/operations.ts"
Cohesion: 0.22
Nodes (8): students, monthlyProgress(), months, matchesReportPeriod(), parseCsvRows(), parseStudentCsv(), summarizeAttendance(), RFC-4180

### Community 17 - "PRODUCT.md"
Cohesion: 0.10
Nodes (19): Arah layout yang diusulkan, Batas implementasi, Feedback dan interaksi, Kriteria penerimaan, Proposal peningkatan UI/UX login — RJI Smart TPQ, Status alat dan keputusan terbuka, Tujuan dan pengguna, Batas dan kendala (+11 more)

### Community 19 - "MasterError"
Cohesion: 0.06
Nodes (79): toCsv(), db, Kind, kinds, recordDeletion(), requireCurrentVersion(), requireDraftOwner(), takeAuditTrail() (+71 more)

### Community 20 - "student-profile.ts"
Cohesion: 0.10
Nodes (36): deletePhoto(), getProfile(), genders, importProfiles(), MAX_PROFILE_CSV, norm(), parseRows(), Row (+28 more)

### Community 22 - "Analisis spreadsheet presensi"
Cohesion: 0.22
Nodes (9): Analisis salinan presensi guru, Analisis spreadsheet presensi, Anomali yang memerlukan verifikasi, Hal yang belum dipastikan, Hasil presensi santri yang terverifikasi, Jam amal, Keputusan untuk persiapan implementasi, Rekap kehadiran dan kegiatan (+1 more)

### Community 24 - "Brief sistem — RJI Smart TPQ"
Cohesion: 0.29
Nodes (7): Alur kerja inti, Brief sistem — RJI Smart TPQ, Cakupan utama, Ringkasan, Teknologi dan status, Tujuan dan pengguna, Usulan ukuran keberhasilan

### Community 26 - "request"
Cohesion: 0.23
Nodes (12): focusActionFeedback(), readJson(), request(), retryList(), runHistory(), runProfileImport(), runTeacherHistory(), selectImport() (+4 more)

### Community 28 - "lib/report-presentation.ts"
Cohesion: 0.28
Nodes (3): approvedHistory(), formatScore(), HistoryItem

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
Cohesion: 0.18
Nodes (11): 1. Commit dan push (komputer Windows), 2. Pantau workflow, 3. Periksa kondisi VPS, 4. Backup database (wajib), 5. Build image dan jalankan migrasi, 6. Jalankan ulang workflow, 7. Uji setelah deploy, Bukti yang perlu dicatat (+3 more)

### Community 41 - "check-dashboard-ui.mjs"
Cohesion: 0.05
Nodes (57): checkCancelledNavigation(), login(), output, pause(), until(), output, profile, output (+49 more)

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

### Community 51 - "Konsistensi halaman akses"
Cohesion: 0.25
Nodes (7): Batas validasi, Konsistensi halaman akses, Pemeriksaan, Penuntasan cakupan role, Penuntasan gap hasil audit, Perubahan, Regresi proteksi isian setelah audit ulang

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

### Community 72 - "resetTeacherHistoryPreview"
Cohesion: 0.50
Nodes (4): changeTeacherHistoryContext(), resetTeacherHistoryImport(), resetTeacherHistoryPreview(), selectTeacherHistory()

### Community 73 - "Re-critique ke-2: admin/guru/wali, 1366 dan 390px, 2026-12-11"
Cohesion: 0.33
Nodes (5): Deteksi, Heuristik Nielsen: 31/40 (baik), sebelumnya 28, Prioritas baru, Re-critique ke-2: admin/guru/wali, 1366 dan 390px, 2026-12-11, Temuan re-audit sebelumnya: semua selesai (P1 laporan ponsel, P1 rapor list/kartu, P2 kondisi awal/copy/perataan, P3 badge/pager/tautan kelas guru, copy presensi, riwayat rapor ponsel).

### Community 74 - "Re-critique ke-3: admin/guru/wali, 1366 dan 390px, 2026-12-11"
Cohesion: 0.33
Nodes (5): Deteksi, Heuristik Nielsen: 35/40 (baik sekali), sebelumnya 31, Prioritas baru (tanpa P0/P1), Re-critique ke-3: admin/guru/wali, 1366 dan 390px, 2026-12-11, Temuan re-audit ke-2: semua selesai. Impor/ekspor (Tahap 1-3) terverifikasi: dialog bertahap, konfirmasi buang, fokus kembali, menu Unduh desktop/ponsel/laci.

### Community 77 - "master.ts"
Cohesion: 0.06
Nodes (70): App, Locals, createAccount(), linkAccess(), listAccessLinks(), listAccounts(), parseEmail(), requireUnusedEmail() (+62 more)

### Community 79 - "lib/date-format.ts"
Cohesion: 0.26
Nodes (7): todaySummary, DateStyle, formatDate(), reportRangeLabel(), Field, installIndonesianValidation(), validationText()

### Community 80 - "Re-critique: RJI Smart TPQ, admin/guru/wali, 1366 dan 390px, 2026-12-11"
Cohesion: 0.33
Nodes (5): Deteksi, Heuristik Nielsen: 28/40 (baik), sebelumnya 21, Prioritas baru, Re-critique: RJI Smart TPQ, admin/guru/wali, 1366 dan 390px, 2026-12-11, Temuan lama

### Community 81 - "Re-critique ke-4: admin/guru/wali, 1366 dan 390px, 2026-12-11"
Cohesion: 0.29
Nodes (6): Catatan, Deteksi, Heuristik Nielsen: 36/40, sebelumnya 35, Prioritas baru, Re-critique ke-4: admin/guru/wali, 1366 dan 390px, 2026-12-11, Temuan re-audit ke-3: semua selesai kecuali tombol Akun (sengaja; Kelas/Periode juga tombol sebaris).

### Community 82 - "Critique: RJI Smart TPQ, seluruh modul (admin/guru/wali, 320–1920px), 2026-12-10"
Cohesion: 0.40
Nodes (4): Critique: RJI Smart TPQ, seluruh modul (admin/guru/wali, 320–1920px), 2026-12-10, Deteksi, Heuristik Nielsen: 21/40 (cukup), Prioritas

### Community 83 - "lib/pagination.ts"
Cohesion: 0.35
Nodes (7): clamp(), PAGE_SIZE, pageCount(), pageItems(), pageNumbers(), pageRange(), list

### Community 84 - "lib/ClassWorkspace.svelte"
Cohesion: 0.38
Nodes (8): closeDrawer(), discardChanges(), done(), focusFeedback(), remove(), requestClose(), save(), toggleActive()

### Community 85 - "lib/ExportMenu.svelte"
Cohesion: 0.24
Nodes (4): RequestError, uiRequest(), busy(), Temuan sebelum perubahan

### Community 86 - "Panduan manual deployment VPS 1"
Cohesion: 0.22
Nodes (7): 1. Unggah source dari komputer Windows, 2. Periksa VPS secara manual, 3. Siapkan akses VPS ke repository, 4. Siapkan database dan migrasi, 5. Hubungkan GitHub Actions ke VPS, 6. Jalankan dan periksa deployment, Panduan manual deployment VPS 1

### Community 87 - "bootstrap-admin.mjs"
Cohesion: 0.20
Nodes (9): email, entered, lines, muted, name, [nameArg, emailArg], pool, ref_node_readline (+1 more)

### Community 88 - "Audit UI/UX ke-10 — RJI Smart TPQ (/akses)"
Cohesion: 0.25
Nodes (7): Audit UI/UX ke-10 — RJI Smart TPQ (/akses), Design Health Score, Design Specificity Verdict, Minor Observations, Persona Red Flags, Priority Issues, Questions to Consider

### Community 91 - "Audit UI/UX ke-8 — RJI Smart TPQ (/akses)"
Cohesion: 0.25
Nodes (7): Audit UI/UX ke-8 — RJI Smart TPQ (/akses), Design Health Score, Design Specificity Verdict, Minor Observations, Persona Red Flags, Priority Issues, Questions to Consider

## Knowledge Gaps
- **322 isolated node(s):** `name`, `version`, `private`, `type`, `#lib` (+317 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 455 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **29 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `busy()` connect `lib/ExportMenu.svelte` to `lib/StudentWorkspace.svelte`, `request`, `login/+page.svelte`?**
  _High betweenness centrality (0.159) - this node is a cross-community bridge._
- **Why does `Proposal peningkatan UI/UX login — RJI Smart TPQ` connect `PRODUCT.md` to `lib/ExportMenu.svelte`?**
  _High betweenness centrality (0.156) - this node is a cross-community bridge._
- **Why does `Temuan sebelum perubahan` connect `lib/ExportMenu.svelte` to `PRODUCT.md`?**
  _High betweenness centrality (0.156) - this node is a cross-community bridge._
- **What connects `name`, `version`, `private` to the rest of the system?**
  _322 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `PRD — RJI Smart TPQ` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.044444444444444446 - nodes in this community are weakly interconnected._
- **Should `akses/+page.svelte` be split into smaller, more focused modules?**
  _Cohesion score 0.045454545454545456 - nodes in this community are weakly interconnected._