---
target: "re-audit #10 RJI Smart TPQ /akses"
total_score: 26
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 0
target_identity: "file:E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
target_fingerprint: "sha256:53398984c979d0a3d71964f36b75ac212905db6a34810d13ddb640dc70c6621c"
target_path: "E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
timestamp: 2026-12-14T07-47-01Z
slug: app-src-routes-akses-page-svelte
---
# Audit UI/UX ke-10 — RJI Smart TPQ (/akses)

Method: dual-agent (A: design review, B: detector + browser evidence)

## Design Health Score
| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of status | 3 | Stale-filter notes until "Muat ulang" |
| 2 | Real world match | 3 | H/EV/TB need prose; "Muat ulang" applies filters |
| 3 | User control | 3 | Drafts, Batal, discard confirm, reasoned corrections |
| 4 | Consistency | 2 | Three names per view (nav/H1/H2); button font sizes differ |
| 5 | Error prevention | 3 | Hapus beside Nonaktifkan on class rows |
| 6 | Recognition vs recall | 3 | Predikat without range |
| 7 | Flexibility | 2 | Audit lacks date range/search |
| 8 | Minimalist | 2 | Prose under every heading; read view repeats average |
| 9 | Error recovery | 3 | Inline errors repeat student name, break row alignment |
| 10 | Help | 2 | Scattered prose, no grade scale |
| **Total** | | **26/40** | **Acceptable** |

## Design Specificity Verdict
Moderately specific (emerald/gold, greeting, TPQ vocabulary, Hari ini, compact attendance); generic admin chrome and legacy app.css 10-12px type remain.
Deterministic: CLI `[]` exit 0. Browser: no overflow, <44px targets, unnamed controls or contrast failures; Izin hides Jilid (row 408→160px); lesson bar 65-68px@390, 96px@320; rapor bar 94px@390/320 one row; no focus obscured. Overlay: nested-cards (rapor bar, records lists, guardian card), repeated-container-text dashboard.
Verified by parent: task-panel links 12px vs buttons 14px.

## Priority Issues
- [P2] Primary task links 12px (legacy app.css), smaller than 14px buttons; .muted 12px. Fix: set .access-shell .primary/.outline font-size incl. <a>; muted 14px in task panel. ($impeccable typeset)
- [P2] Inline lesson errors repeat "Name: Field: wajib diisi." and wrap 3-4 lines, misaligning rows. Fix: inline "Wajib diisi", full text in summary only. ($impeccable clarify)
- [P2] Filters need manual "Muat ulang", stale-data notes. Fix: apply on change like audit; else label "Tampilkan". ($impeccable harden)
- [P3] Naming drift: H1/H2/nav differ (Rapor Santri/Rapor semester, Pembelajaran tersimpan, Presensi dan jam amal guru). ($impeccable clarify)
- [P3] Rapor framing: metadata sentence, nasihat last for wali, no predikat range (pending TPQ rule). ($impeccable layout)

## Persona Red Flags
- Alex: audit no date range/search, admin missing in Pelaku; Hapus on every class row.
- Sam: status chip mid-sentence "status Draf ."; H1 then H2 repeat.
- Casey: two equal full-width primaries in Hari ini and lesson list; long errors at 320.

## Minor Observations
- Disabled "Sedang dibuka" 4.41:1 (exempt).
- Error summary bullets misalign when wrapped.
- Presensi date input in browser format.
- Wali with one child still sees "Daftar santri".
- Dashboard Kelas select ~1000px wide at 1920.

## Questions to Consider
1. Guru first screen during teaching hours = today's attendance?
2. Wali: month/year filters or a "this month vs last" story with rapor/nasihat?
3. Move rule prose into labels, scales and chips?
