# Graph Report - tpq-rji  (2026-12-03)

## Corpus Check
- 185 files · ~1,293,416 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 296 file(s) not represented in the graph (top: (none) 272, .log 11, .crdownload 8)

## Summary
- 737 nodes · 1678 edges · 60 communities (45 shown, 15 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 20 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1e6a1407`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Instruksi Agen — Default Lintas Proyek
- STATUS-IMPLEMENTASI.md
- PRD — RJI Smart TPQ
- "user"
- package.json
- pg
- tsconfig.json
- sv
- +layout.svelte
- Pemetaan status RJI Smart TPQ — 1 Desember 2026
- akses/+page.svelte
- MasterError
- access.test.ts
- PRODUCT.md
- login/+page.svelte
- master.ts
- report-cards.ts
- Analisis spreadsheet presensi
- Brief sistem — RJI Smart TPQ
- restore-test.sh
- P2 — Lengkapi konfirmasi, validasi, dan hasil aksi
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
- Panduan manual deployment VPS 1
- check-dashboard-ui.mjs
- Proposal UI/UX dashboard /akses
- Startup Chrome untuk pemeriksaan UI CI
- Validasi header dan konfirmasi — 3 Desember 2026
- Konsistensi halaman akses
- lib/operations.ts
- Validasi navigasi dan favicon — 3 Desember 2026
- lib/ui-request.ts
- Proposal interaksi dan feedback RJI Smart TPQ
- Proposal peningkatan UI/UX login — RJI Smart TPQ
- Logo transparan RJI - 3 Desember 2026
- RJI Smart TPQ - Design system
- progress/export/+server.ts
- devDependencies
- scripts
- dependencies
- Validasi elevasi desain — 3 Desember 2026
- overrides

## God Nodes (most connected - your core abstractions)
1. `MasterError` - 83 edges
2. `requiredText()` - 52 edges
3. `masterInput()` - 43 edges
4. `@sveltejs/kit` - 39 edges
5. `db` - 36 edges
6. `pg` - 30 edges
7. `vitest` - 29 edges
8. `adminTransaction()` - 27 edges
9. `masterResponse()` - 21 edges
10. `"user"` - 20 edges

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

## Communities (60 total, 15 thin omitted)

### Community 0 - "Instruksi Agen — Default Lintas Proyek"
Cohesion: 0.17
Nodes (11): Batas perubahan, Instruksi Agen — Default Lintas Proyek, Klarifikasi dan konteks proyek, Larangan staging dan commit oleh agen, Perbaikan bug, Perlindungan data dan database, Prinsip akhir, Skill dan alat tambahan (+3 more)

### Community 1 - "STATUS-IMPLEMENTASI.md"
Cohesion: 0.28
Nodes (3): Modul dan akses, Penyajian rapor kelas dan cetak (3 Desember 2026), Bukti kesiapan sistem — 2 Desember 2026

### Community 2 - "PRD — RJI Smart TPQ"
Cohesion: 0.11
Nodes (18): 10. Risiko dan dependensi, 11. Keputusan yang perlu dikonfirmasi TPQ, 1. Tujuan dan dasar, 2. Pengguna dan hasil yang diharapkan, 3. Lingkup versi awal yang diusulkan, 4. Kebutuhan fungsional dan kriteria penerimaan, 5. Alur utama, 6. Data dan integritas (+10 more)

### Community 3 - ""user""
Cohesion: 0.06
Nodes (41): "account", account_userId_idx, "session", session_userId_idx, "user", "verification", verification_identifier_idx, class_enrollment (+33 more)

### Community 4 - "package.json"
Cohesion: 0.12
Nodes (16): imports, #lib, name, private, type, version, @lucide/svelte, postgres (+8 more)

### Community 6 - "pg"
Cohesion: 0.08
Nodes (29): email, entered, lines, muted, name, [nameArg, emailArg], pool, App (+21 more)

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
Cohesion: 0.07
Nodes (3): changeTeacherHistoryContext(), resetTeacherHistoryPreview(), selectTeacherHistory()

### Community 13 - "MasterError"
Cohesion: 0.08
Nodes (60): linkAccess(), unlinkAccess(), lessonCorrectionDetail(), listAudit(), checkArchive(), inflate, months, readHistoryWorkbook() (+52 more)

### Community 14 - "access.test.ts"
Cohesion: 0.46
Nodes (5): Access, canAccessClass(), canAccessStudent(), canEditClass(), Role

### Community 17 - "PRODUCT.md"
Cohesion: 0.14
Nodes (12): Batas dan kendala, Hasil pengujian, Kesesuaian desain, Menjalankan ulang, Validasi UI/UX login, Capabilities and Constraints, Evidence on Hand, Operating Context (+4 more)

### Community 19 - "master.ts"
Cohesion: 0.12
Nodes (27): db, masterInput(), masterResponse(), url, listPeriods(), DELETE(), POST(), POST() (+19 more)

### Community 20 - "report-cards.ts"
Cohesion: 0.19
Nodes (23): calculateReport(), componentGrade(), gradeForTenths(), parseReportScores(), reportComponents, approveReportCard(), audit(), authorizeRead() (+15 more)

### Community 22 - "Analisis spreadsheet presensi"
Cohesion: 0.22
Nodes (9): Analisis salinan presensi guru, Analisis spreadsheet presensi, Anomali yang memerlukan verifikasi, Hal yang belum dipastikan, Hasil presensi santri yang terverifikasi, Jam amal, Keputusan untuk persiapan implementasi, Rekap kehadiran dan kegiatan (+1 more)

### Community 24 - "Brief sistem — RJI Smart TPQ"
Cohesion: 0.29
Nodes (7): Alur kerja inti, Brief sistem — RJI Smart TPQ, Cakupan utama, Ringkasan, Teknologi dan status, Tujuan dan pengguna, Usulan ukuran keberhasilan

### Community 26 - "P2 — Lengkapi konfirmasi, validasi, dan hasil aksi"
Cohesion: 0.25
Nodes (11): focusActionFeedback(), readJson(), request(), retryList(), runHistory(), runTeacherHistory(), selectImport(), submitImport() (+3 more)

### Community 28 - "lib/report-presentation.ts"
Cohesion: 0.22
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

### Community 40 - "Panduan manual deployment VPS 1"
Cohesion: 0.25
Nodes (7): 1. Unggah source dari komputer Windows, 2. Periksa VPS secara manual, 3. Siapkan akses VPS ke repository, 4. Siapkan database dan migrasi, 5. Hubungkan GitHub Actions ke VPS, 6. Jalankan dan periksa deployment, Panduan manual deployment VPS 1

### Community 41 - "check-dashboard-ui.mjs"
Cohesion: 0.06
Nodes (49): checkCancelledNavigation(), login(), output, pause(), until(), output, profile, output (+41 more)

### Community 42 - "Proposal UI/UX dashboard /akses"
Cohesion: 0.10
Nodes (18): Analisis dashboard `/akses`, Batas pemeriksaan, Kontrak yang harus dipertahankan, Temuan yang terbukti dari source, Alat dan batas analisis, Implementasi dan risiko, Keadaan kosong dan feedback, Komposisi yang diusulkan (+10 more)

### Community 44 - "Validasi header dan konfirmasi — 3 Desember 2026"
Cohesion: 0.33
Nodes (5): Batas validasi, Bukti pengujian, Penutupan gap pemulihan logout — 3 Desember 2026, Perubahan, Validasi header dan konfirmasi — 3 Desember 2026

### Community 45 - "Konsistensi halaman akses"
Cohesion: 0.25
Nodes (7): Batas validasi, Konsistensi halaman akses, Pemeriksaan, Penuntasan cakupan role, Penuntasan gap hasil audit, Perubahan, Regresi proteksi isian setelah audit ulang

### Community 47 - "lib/operations.ts"
Cohesion: 0.26
Nodes (6): students, monthlyProgress(), months, matchesReportPeriod(), parseStudentCsv(), summarizeAttendance()

### Community 48 - "Validasi navigasi dan favicon — 3 Desember 2026"
Cohesion: 0.33
Nodes (5): Batas bukti, Bukti, Pemilihan favicon browser, Penyebab dan perubahan, Validasi navigasi dan favicon — 3 Desember 2026

### Community 50 - "Proposal interaksi dan feedback RJI Smart TPQ"
Cohesion: 0.17
Nodes (10): Batas dan dokumentasi, Kesimpulan, Matriks cakupan, Pola interaksi yang diusulkan, Proposal interaksi dan feedback RJI Smart TPQ, Urutan implementasi dan penerimaan, Yang sudah tersedia, Implementasi (+2 more)

### Community 51 - "Proposal peningkatan UI/UX login — RJI Smart TPQ"
Cohesion: 0.20
Nodes (9): busy(), Arah layout yang diusulkan, Batas implementasi, Feedback dan interaksi, Kriteria penerimaan, Proposal peningkatan UI/UX login — RJI Smart TPQ, Status alat dan keputusan terbuka, Temuan sebelum perubahan (+1 more)

### Community 52 - "Logo transparan RJI - 3 Desember 2026"
Cohesion: 0.40
Nodes (4): Batas, Implementasi terbaru, Logo transparan RJI - 3 Desember 2026, Validasi

### Community 53 - "RJI Smart TPQ - Design system"
Cohesion: 0.33
Nodes (5): Components and semantics, Direction and users, RJI Smart TPQ - Design system, Shared tokens, Verification

### Community 54 - "progress/export/+server.ts"
Cohesion: 0.28
Nodes (9): exportResponse(), toCsv(), ExportRow, reportWorkbook(), studentProgressWorkbook(), GET(), GET(), GET() (+1 more)

### Community 55 - "devDependencies"
Cohesion: 0.18
Nodes (11): devDependencies, svelte, svelte-check, @sveltejs/adapter-node, @sveltejs/kit, @sveltejs/vite-plugin-svelte, @types/node, @types/pg (+3 more)

### Community 56 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, build, check, check:watch, dev, prepare, preview, test

### Community 57 - "dependencies"
Cohesion: 0.33
Nodes (6): dependencies, better-auth, exceljs, @lucide/svelte, pg, postgres

### Community 58 - "Validasi elevasi desain — 3 Desember 2026"
Cohesion: 0.40
Nodes (4): Bukti dan batas validasi, Cakupan, Review dan pemeriksaan, Validasi elevasi desain — 3 Desember 2026

### Community 59 - "overrides"
Cohesion: 0.67
Nodes (3): uuid, overrides, exceljs

## Knowledge Gaps
- **227 isolated node(s):** `name`, `version`, `private`, `type`, `#lib` (+222 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 315 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `busy()` connect `Proposal peningkatan UI/UX login — RJI Smart TPQ` to `login/+page.svelte`, `P2 — Lengkapi konfirmasi, validasi, dan hasil aksi`, `lib/report-presentation.ts`?**
  _High betweenness centrality (0.228) - this node is a cross-community bridge._
- **Why does `Proposal peningkatan UI/UX login — RJI Smart TPQ` connect `Proposal peningkatan UI/UX login — RJI Smart TPQ` to `PRODUCT.md`?**
  _High betweenness centrality (0.217) - this node is a cross-community bridge._
- **What connects `name`, `version`, `private` to the rest of the system?**
  _227 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `PRD — RJI Smart TPQ` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Should `"user"` be split into smaller, more focused modules?**
  _Cohesion score 0.06219426974143955 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.11764705882352941 - nodes in this community are weakly interconnected._
- **Should `pg` be split into smaller, more focused modules?**
  _Cohesion score 0.08244897959183674 - nodes in this community are weakly interconnected._