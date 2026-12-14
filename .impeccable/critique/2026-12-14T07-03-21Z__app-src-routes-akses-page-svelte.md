---
target: "re-audit #9 RJI Smart TPQ /akses"
total_score: 26
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 0
target_identity: "file:E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
target_fingerprint: "sha256:a32a9da3f7fb7a646e9c63ceb52b846e8da95a62fbf40c9f65a9ec8e67cc6e3f"
target_path: "E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
timestamp: 2026-12-14T07-03-21Z
slug: app-src-routes-akses-page-svelte
---
# Audit UI/UX ke-9 — RJI Smart TPQ (/akses)

Method: dual-agent (A: design review, B: detector + browser evidence)

## Design Health Score
| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of status | 3 | "x/y tercatat" counts attendance only; rapor bar lacks status |
| 2 | Real world match | 3 | Kirim dialog "kelas Kelas …" (+page.svelte:737) |
| 3 | User control | 3 | Batal default, drafts, Kembalikan |
| 4 | Consistency | 2 | Duplicate "Kembali ke daftar rapor kelas" after Sahkan; all-primary admin Hari ini; H1/H2 repeat |
| 5 | Error prevention | 3 | Kirim dialog has no attendance tally |
| 6 | Recognition vs recall | 3 | Score labels far from inputs at 1920 |
| 7 | Flexibility | 2 | No next-santri for guru; no next class when queue empties |
| 8 | Minimalist | 2 | Average/grade shown twice in editor; santri name x3 |
| 9 | Error recovery | 3 | aria-invalid on radiogroup, reasons required |
| 10 | Help | 2 | Presensi Guru 4-sentence caveat |
| **Total** | | **26/40** | **Acceptable** |

## Design Specificity Verdict
Mostly authored for TPQ; compact phone row and rapor bar are the most product-specific parts; chrome (sidebar, stat tiles, Muat ulang toolbars) still generic.
Deterministic: CLI `[]` exit 0. Browser: no overflow, no <44px targets, no unnamed controls; chip contrast Hadir 8.16, Alpa 7.46, Izin/Sakit 6.37; 0 focus-obscured fields. Overlay: nested-cards (records lists, guardian card, rapor sticky bar — intentional), repeated-container-text on dashboard (low impact).
Corrected A claims: Kirim already requires Jilid/Halaman/Kelancaran for Hadir (not silently incomplete → P3 clarity); lesson editor is focused/scrolled on open (full-page screenshot artefact); audit "update/correct" is fixture data.

## Priority Issues
- [P2] Progress fields stay open after switching Hadir → Izin/Sakit/Alpa. Fix: auto-collapse when not Hadir, keep values hidden. ($impeccable harden)
- [P2] Rapor action bar 146px (23%) at 320, buttons stack. Fix: one row with short labels at ≤360. ($impeccable adapt)
- [P2] Admin Hari ini: 5 equal primary buttons. Fix: only first Periksa primary; admin today-lessons as summary line. ($impeccable layout)
- [P3] Rapor redundancy: average twice in editor, Kembali twice after Sahkan, H1/H2 repeat; offer next pending class when queue empties. ($impeccable distill)
- [P3] Kirim dialog: "kelas Kelas", no tally; "tercatat" meaning unclear. ($impeccable clarify)

## Persona Red Flags
- Alex: no next class after queue empties; Muat ulang filters; 11-item nav without shortcuts.
- Sam: duplicate Kembali announced after Sahkan; status chip mid-sentence reads awkwardly.
- Casey: 50px chips with 6px gap at 320; absent rows keep progress fields; rapor bar quarter of screen at 320.

## Minor Observations
- Disabled "Sedang dibuka" 4.41:1 (exempt, borderline).
- Hari ini status chip ~1300px from class name at 1920.
- "Kehadiran periode ini" buried under nasihat.
- Wali phone dashboard starts with Bulan/Tahun form.

## Questions to Consider
1. Should Hari ini open attendance directly instead of a meeting list?
2. Does "tercatat" mean attendance taken or ready to send?
3. Does wali need month/year filters at all?
