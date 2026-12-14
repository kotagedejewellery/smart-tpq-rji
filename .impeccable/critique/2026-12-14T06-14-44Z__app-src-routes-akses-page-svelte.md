---
target: "re-audit #8 RJI Smart TPQ /akses"
total_score: 28
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 0
target_identity: "file:E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
target_fingerprint: "sha256:3bd2a5fbdcdfc9169fe1907512f553d9e21c11315097a49007a9c06efda0487d"
target_path: "E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
timestamp: 2026-12-14T06-14-44Z
slug: app-src-routes-akses-page-svelte
---
# Audit UI/UX ke-8 — RJI Smart TPQ (/akses)

Method: dual-agent (A: design review, B: detector + browser evidence)

## Design Health Score
| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of status | 3 | Sticky rapor action bar does not name the santri |
| 2 | Real world match | 3 | "Kehadiran saat pengesahan" shown on draft rapor |
| 3 | User control | 3 | After Sahkan only "Kembali ke daftar" |
| 4 | Consistency | 2 | Separators " - " / " / " / " · "; Versi vs revisi; rata-rata/predikat order differs editor vs read view |
| 5 | Error prevention | 3 | Desktop Izin/Sakit rows still show editable Jilid/Halaman |
| 6 | Recognition vs recall | 3 | Selected attendance always green; Alpa looks like Hadir |
| 7 | Flexibility | 2 | No next-rapor after Sahkan, no Diajukan filter; matrix hidden in details, ~2640px |
| 8 | Minimalist | 3 | Scores "80.00"; repeated "Kehadiran" label per phone card |
| 9 | Error recovery | 3 | Inline + summary errors, focus, retry |
| 10 | Help | 3 | Long explanatory paragraphs repeated each visit |
| **Total** | | **28/40** | **Good** |

## Design Specificity Verdict
Mostly authored for TPQ (Hadir/Izin/Sakit/Alpa, Jilid hal. summary, rapor materi pokok/penunjang/akhlak, guardian card quoting teacher note). Generic remnants: stat tiles, filter toolbar, white cards on canvas. Dashboard now task-first.
Deterministic scan: CLI `[]` (exit 0). Browser: no overflow at 1366/390/320 for any role; one real small target ("Kembali ke daftar rapor kelas" 19px tall on phone). Overlay: nested-cards (#akun-akses lists, #santri-terakses, wali guardian-card), repeated-container-text on dashboard (Kehadiran/Kelancaran x4, low impact).

## Priority Issues
- [P2] Phone lesson entry still long; progress count scrolls away; sticky bar ~145px at 320. Fix: name+NIS one line, drop per-card "Kehadiran" label, one-row sticky bar "12/20 · Simpan · Kirim". ($impeccable layout)
- [P2] Ajukan/Sahkan decided without identity/result in view; editor puts rata-rata/predikat at bottom. Fix: name · average · grade in sticky bar and dialogs; summary on top in editor. ($impeccable layout / clarify)
- [P2] Approval flow dead-ends after each Sahkan. Fix: "Rapor disahkan. N lagi menunggu" + "Buka berikutnya"; sort Diajukan first. ($impeccable shape)
- [P2] Selected attendance same green for all values (ui-system.css:400). Fix: Hadir green, Izin/Sakit amber/neutral, Alpa red-tint. ($impeccable colorize)
- [P3] Vocabulary/format drift: Versi vs revisi, mixed separators, "Kehadiran saat pengesahan" on draft, "80.00", 19px Kembali link. ($impeccable clarify / polish)

## Persona Red Flags
- Alex: no next rapor, no Diajukan filter, no bulk approve, hidden wide matrix, dashboard filter needs Muat ulang.
- Sam: Tab from Izin radio lands in irrelevant Jilid (desktop); admin Hari ini groups are div+aria-labelledby without role; compact toggle lacks aria-controls.
- Casey: progress count scrolls away; every Hari ini row has a full primary button; "Tutup isian" shown when fields empty.

## Minor Observations
- Phone Hari ini rows ~140px each; chip could sit inline with name.
- Wali dashboard shows Bulan/Tahun filter above the only child card.
- Admin stat tiles (2/2/1) outweigh the work queue.
- "Rapor menggunakan 17 komponen berbobot sama" repeated every visit.

## Questions to Consider
1. Should mid-class attendance be one pass and Jilid/Halaman a second pass after class?
2. Should approval be a queue that walks rapor to rapor instead of living in the per-class editor?
3. Should a parent see the teacher's nasihat and the grade before the 17-component table?
