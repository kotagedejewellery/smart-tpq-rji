# Graph Report - tpq-rji  (2026-12-03)

## Corpus Check
- 171 files · ~541,090 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 190 file(s) not represented in the graph (top: (none) 178, .crdownload 6, .example 3)

## Summary
- 700 nodes · 1614 edges · 53 communities (34 shown, 19 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 17 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `20808618`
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
- Proposal interaksi dan feedback RJI Smart TPQ
- resetTeacherHistoryPreview
- Logo transparan RJI - 3 Desember 2026

## God Nodes (most connected - your core abstractions)
1. `MasterError` - 81 edges
2. `requiredText()` - 50 edges
3. `masterInput()` - 43 edges
4. `@sveltejs/kit` - 38 edges
5. `db` - 35 edges
6. `pg` - 29 edges
7. `vitest` - 27 edges
8. `adminTransaction()` - 27 edges
9. `masterResponse()` - 21 edges
10. `"user"` - 20 edges

## Surprising Connections (you probably didn't know these)
- `P2 — Lengkapi konfirmasi, validasi, dan hasil aksi` --references--> `saveLesson()`  [INFERRED]
  docs/PROPOSAL-INTERAKSI-FEEDBACK-UX.md → app/src/lib/server/lessons.ts
- `P1 — Lindungi input selama request dan sediakan pemulihan yang aman` --references--> `saveTeacherAttendance()`  [INFERRED]
  docs/PROPOSAL-INTERAKSI-FEEDBACK-UX.md → app/src/lib/server/teacher-records.ts
- `P2 — Lengkapi konfirmasi, validasi, dan hasil aksi` --references--> `saveTeacherAttendance()`  [INFERRED]
  docs/PROPOSAL-INTERAKSI-FEEDBACK-UX.md → app/src/lib/server/teacher-records.ts
- `P2 — Lengkapi konfirmasi, validasi, dan hasil aksi` --references--> `focusActionFeedback()`  [INFERRED]
  docs/PROPOSAL-INTERAKSI-FEEDBACK-UX.md → app/src/routes/akses/+page.svelte
- `P2 — Lengkapi konfirmasi, validasi, dan hasil aksi` --references--> `runTeacherHistory()`  [INFERRED]
  docs/PROPOSAL-INTERAKSI-FEEDBACK-UX.md → app/src/routes/akses/+page.svelte

## Import Cycles
- None detected.

## Communities (53 total, 19 thin omitted)

### Community 0 - "Instruksi Agen — Default Lintas Proyek"
Cohesion: 0.17
Nodes (11): Batas perubahan, Instruksi Agen — Default Lintas Proyek, Klarifikasi dan konteks proyek, Larangan staging dan commit oleh agen, Perbaikan bug, Perlindungan data dan database, Prinsip akhir, Skill dan alat tambahan (+3 more)

### Community 2 - "PRD — RJI Smart TPQ"
Cohesion: 0.11
Nodes (18): 10. Risiko dan dependensi, 11. Keputusan yang perlu dikonfirmasi TPQ, 1. Tujuan dan dasar, 2. Pengguna dan hasil yang diharapkan, 3. Lingkup versi awal yang diusulkan, 4. Kebutuhan fungsional dan kriteria penerimaan, 5. Alur utama, 6. Data dan integritas (+10 more)

### Community 3 - ""user""
Cohesion: 0.06
Nodes (41): "account", account_userId_idx, "session", session_userId_idx, "user", "verification", verification_identifier_idx, class_enrollment (+33 more)

### Community 4 - "package.json"
Cohesion: 0.04
Nodes (44): dependencies, better-auth, exceljs, @lucide/svelte, pg, postgres, devDependencies, svelte (+36 more)

### Community 6 - "pg"
Cohesion: 0.07
Nodes (44): email, entered, lines, muted, name, [nameArg, emailArg], pool, App (+36 more)

### Community 7 - "tsconfig.json"
Cohesion: 0.29
Nodes (6): compilerOptions, strict, types, extends, include, $app/tsconfig

### Community 8 - "sv"
Cohesion: 0.33
Nodes (5): Adding features, Building, Creating a project, Developing, sv

### Community 10 - "Pemetaan status RJI Smart TPQ — 1 Desember 2026"
Cohesion: 0.40
Nodes (5): Belum selesai atau belum dibuktikan, Bukti pengujian yang tercatat, Pemetaan status RJI Smart TPQ — 1 Desember 2026, Tersedia dalam implementasi, Usulan urutan

### Community 13 - "MasterError"
Cohesion: 0.09
Nodes (52): exportResponse(), toCsv(), checkArchive(), inflate, months, readHistoryWorkbook(), statuses, studentHistoryImport() (+44 more)

### Community 14 - "access.test.ts"
Cohesion: 0.46
Nodes (5): Access, canAccessClass(), canAccessStudent(), canEditClass(), Role

### Community 17 - "PRODUCT.md"
Cohesion: 0.07
Nodes (23): RequestError, uiRequest(), busy(), Arah layout yang diusulkan, Batas implementasi, Feedback dan interaksi, Kriteria penerimaan, Proposal peningkatan UI/UX login — RJI Smart TPQ (+15 more)

### Community 19 - "master.ts"
Cohesion: 0.11
Nodes (29): db, listClasses(), masterInput(), masterResponse(), url, listPeriods(), POST(), PATCH() (+21 more)

### Community 20 - "report-cards.ts"
Cohesion: 0.23
Nodes (20): calculateReport(), componentGrade(), gradeForTenths(), parseReportScores(), reportComponents, approveReportCard(), audit(), authorizeRead() (+12 more)

### Community 22 - "Analisis spreadsheet presensi"
Cohesion: 0.22
Nodes (9): Analisis salinan presensi guru, Analisis spreadsheet presensi, Anomali yang memerlukan verifikasi, Hal yang belum dipastikan, Hasil presensi santri yang terverifikasi, Jam amal, Keputusan untuk persiapan implementasi, Rekap kehadiran dan kegiatan (+1 more)

### Community 24 - "Brief sistem — RJI Smart TPQ"
Cohesion: 0.29
Nodes (7): Alur kerja inti, Brief sistem — RJI Smart TPQ, Cakupan utama, Ringkasan, Teknologi dan status, Tujuan dan pengguna, Usulan ukuran keberhasilan

### Community 26 - "P2 — Lengkapi konfirmasi, validasi, dan hasil aksi"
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

### Community 40 - "Panduan manual deployment VPS 1"
Cohesion: 0.25
Nodes (7): 1. Unggah source dari komputer Windows, 2. Periksa VPS secara manual, 3. Siapkan akses VPS ke repository, 4. Siapkan database dan migrasi, 5. Hubungkan GitHub Actions ke VPS, 6. Jalankan dan periksa deployment, Panduan manual deployment VPS 1

### Community 41 - "check-dashboard-ui.mjs"
Cohesion: 0.07
Nodes (42): checkCancelledNavigation(), login(), output, pause(), until(), output, profile, output (+34 more)

### Community 42 - "Proposal UI/UX dashboard /akses"
Cohesion: 0.10
Nodes (18): Analisis dashboard `/akses`, Batas pemeriksaan, Kontrak yang harus dipertahankan, Temuan yang terbukti dari source, Alat dan batas analisis, Implementasi dan risiko, Keadaan kosong dan feedback, Komposisi yang diusulkan (+10 more)

### Community 44 - "Validasi header dan konfirmasi — 3 Desember 2026"
Cohesion: 0.33
Nodes (5): Batas validasi, Bukti pengujian, Penutupan gap pemulihan logout — 3 Desember 2026, Perubahan, Validasi header dan konfirmasi — 3 Desember 2026

### Community 45 - "Konsistensi halaman akses"
Cohesion: 0.22
Nodes (8): time(), Batas validasi, Konsistensi halaman akses, Pemeriksaan, Penuntasan cakupan role, Penuntasan gap hasil audit, Perubahan, Regresi proteksi isian setelah audit ulang

### Community 47 - "lib/operations.ts"
Cohesion: 0.26
Nodes (6): students, monthlyProgress(), months, matchesReportPeriod(), parseStudentCsv(), summarizeAttendance()

### Community 48 - "Validasi navigasi dan favicon — 3 Desember 2026"
Cohesion: 0.33
Nodes (5): Batas bukti, Bukti, Pemilihan favicon browser, Penyebab dan perubahan, Validasi navigasi dan favicon — 3 Desember 2026

### Community 50 - "Proposal interaksi dan feedback RJI Smart TPQ"
Cohesion: 0.17
Nodes (10): Batas dan dokumentasi, Kesimpulan, Matriks cakupan, Pola interaksi yang diusulkan, Proposal interaksi dan feedback RJI Smart TPQ, Urutan implementasi dan penerimaan, Yang sudah tersedia, Implementasi (+2 more)

### Community 51 - "resetTeacherHistoryPreview"
Cohesion: 0.50
Nodes (4): changeTeacherHistoryContext(), resetTeacherHistoryPreview(), runTeacherHistory(), selectTeacherHistory()

### Community 52 - "Logo transparan RJI - 3 Desember 2026"
Cohesion: 0.40
Nodes (4): Batas, Implementasi terbaru, Logo transparan RJI - 3 Desember 2026, Validasi

## Knowledge Gaps
- **214 isolated node(s):** `name`, `version`, `private`, `type`, `#lib` (+209 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 296 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **19 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `P1 — Lindungi input selama request dan sediakan pemulihan yang aman` connect `P2 — Lengkapi konfirmasi, validasi, dan hasil aksi` to `PRODUCT.md`, `login/+page.svelte`, `pg`?**
  _High betweenness centrality (0.240) - this node is a cross-community bridge._
- **Why does `saveTeacherAttendance()` connect `pg` to `P2 — Lengkapi konfirmasi, validasi, dan hasil aksi`, `master.ts`, `MasterError`?**
  _High betweenness centrality (0.236) - this node is a cross-community bridge._
- **Why does `busy()` connect `PRODUCT.md` to `login/+page.svelte`, `P2 — Lengkapi konfirmasi, validasi, dan hasil aksi`?**
  _High betweenness centrality (0.234) - this node is a cross-community bridge._
- **What connects `name`, `version`, `private` to the rest of the system?**
  _214 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `PRD — RJI Smart TPQ` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Should `"user"` be split into smaller, more focused modules?**
  _Cohesion score 0.06219426974143955 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.044444444444444446 - nodes in this community are weakly interconnected._