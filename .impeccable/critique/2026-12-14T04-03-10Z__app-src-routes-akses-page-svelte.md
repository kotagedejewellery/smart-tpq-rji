---
target: "re-audit #7 RJI Smart TPQ /akses"
total_score: 26
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
target_fingerprint: "sha256:1c1c82a1d2f555660bce750b0b03c854dd6b4c1d59e0fa118b519beb00559e23"
target_path: "E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
timestamp: 2026-12-14T04-03-10Z
slug: app-src-routes-akses-page-svelte
---
# Audit UI/UX ke-7 — RJI Smart TPQ (/akses)

Method: dual-agent (A: design review, B: detector + browser evidence)

## Design Health Score
| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of status | 3 | Admin dashboard shows no rapor awaiting approval |
| 2 | Real world match | 3 | Presensi codes H/EV/TB unexplained |
| 3 | User control | 3 | Strong unsaved guards, cancel correction, revisions |
| 4 | Consistency | 2 | Kirim pertemuan saves+submits but Ajukan rapor needs save first; load buttons Tampilkan/Muat ulang/Muat presensi; Kata Sandi and Akun share icon |
| 5 | Error prevention | 3 | Return-reason field always beside Sahkan rapor |
| 6 | Recognition vs recall | 2 | Admin must remember which class/period has submitted rapor |
| 7 | Flexibility | 2 | No dashboard shortcut to record today; no approval queue |
| 8 | Minimalist | 2 | Doubled H1/H2 + descriptions; 8 stat tiles in Laporan; 4-sentence Presensi caveat |
| 9 | Error recovery | 3 | Linked error summary, focus, retry; inline error repeats student name |
| 10 | Help | 3 | Reading guides, import examples, DateHint |
| Total | | 26/40 | Acceptable (edge of Good). Drop from 32 is a stricter workflow lens, not regressions: B measured 0 overflow, 0 small targets, 0 unnamed controls, AA contrast |

## Design Specificity Verdict
Content deeply TPQ-specific (Iqro jilid/halaman, H/I/S/A buttons, rapor states, wali sentences). Shell is a generic admin template; dashboard is one monthly report for every role with no "today" (guru) or "waiting for me" (admin).
Detector: markup 0 findings; CSS 1 false positive border-accent-on-rounded ui-system.css:322 (.detail-tabs underline, radius 0). Overlay (headless, no visible tab): repeated-container-text on admin/guru dashboard (intentional), nested-cards on wali guardian-card inside .panel (real, minor).

## Priority Issues
- [P1] Dashboard does not lead to next task. Guru: add "Hari ini" block with Catat pertemuan hari ini per class (recordToday/todayDraft exist). Admin: "Menunggu pengesahan: N rapor" (needs dashboard API field, +page.svelte:75). Command: shape then layout.
- [P1] Phone lesson recording too long: ~410px per student card at 390px; at 320px topbar+sticky bar take ~180/640px. Fix: attendance-first compact row with per-student expandable progress, or two passes; one-row sticky bar at 320. Command: shape then adapt.
- [P2] Save/submit inconsistent: Ajukan rapor disabled until saved (+page.svelte:1088). Fix: save-then-submit like lessons. Command: clarify.
- [P2] Admin approval view crowded: Alasan pengembalian always shown (+page.svelte:1089). Fix: reveal reason after choosing Kembalikan. Command: distill.
- [P3] Avatar initial from honorific (U/B); "kelas Kelas Iqro" in rapor meta; same Settings icon for Kata Sandi and Akun; wali "Buka rapor" offered for the open rapor. Command: polish.

## Persona Red Flags
- Alex: no next-student movement, 8 tab stops/row, class-by-class rapor triage, audit lacks date filter.
- Sam: strong basics (skip link, heading focus, focus trap, 40/40 visible focus); verbose inline errors; visual-only scroll hints.
- Casey: hamburger top-left, Keluar top-right near avatar.
- Ustadzah on phone in class: 4 steps before first mark; scroll past 4 progress fields per student; possible loss if offline before save (unverified).

## Minor Observations
- Topbar breadcrumb repeats brand and H1.
- H/EV/TB need a short legend.
- "Rapor disahkan/diajukan" offers no next step.
- #audit crash was a harness fixture mismatch (createdAt vs created_at), not an app bug; robustness note: one invalid date from the server throws RangeError and takes down the whole page.

## Questions to Consider
- Why does a teacher at 16:00 Monday see a monthly percentage instead of today's class?
- Should rapor approval be a queue rather than class-by-class browsing?
- Does phone attendance deserve its own flow separate from the desktop progress table?
