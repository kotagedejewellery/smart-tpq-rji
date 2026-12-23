---
target: UI UAT 22 Des (akses page)
total_score: 25
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
target_fingerprint: "sha256:b8d66bb3a7f8fe5db0598014cad034130c86263a47ad52ff901ee8ca03aa5e8f"
target_path: "E:\\AI Engineer\\PT KotaGede Jewellery\\New System\\tpq-rji\\app\\src\\routes\\akses\\+page.svelte"
timestamp: 2026-12-22T09-00-14Z
slug: app-src-routes-akses-page-svelte
---
# Critique: UAT 22 Des 2026 UI (Tambah santri, Aktifkan kembali, Jadwal per angkatan, Biodata Mudir, Pengisian presensi guru per bulan)

Score 25/40. H1 3, H2 3, H3 3, H4 2, H5 2, H6 3, H7 2, H8 2, H9 2, H10 3.

Detector: CLI 0 findings (6 files). Overlay: 2 nested-cards (teacher-month-access, roster workspace-hint), deliberate callouts, likely false positive. Contrast all >= 5.78:1. No overflow at 390/320.

## Priority issues
- [P1] Presensi month access not discoverable, contradicting guru copy: admin box mid-rekap (2 screens down on phone), saves without confirm, tied to rekap month field, no reminder; guru today view says "tanggal lain dilengkapi pengelola TPQ" while open. Fix: status chip at top + month in button + confirm; dashboard reminder; guru notice with missed-day chips; open-aware copy.
- [P1] RecordDrawer.focusFirstInvalid (app/src/lib/RecordDrawer.svelte:32) selector list focuses first input in DOM order, not the invalid field; 36 call sites. Fix: query [aria-invalid="true"] first, then fallback; regression check.
- [P1] Reactivation duplicated: StudentWorkspace drawer (flat class list, no min date, confusing server error) vs ClassRoster "Lulus atau keluar" (grouped, min, clear message). Fix: one shared block, preselect last class, confirm, hide Hapus beside Aktifkan kembali.
- [P2] Tambah jadwal drawer long/repetitive: auto-pick sole guru, prefill times, "Pilih semua" on angkatan title row, name classes in success message, brand-colour Kelas/Kegiatan radios.
- [P2] Phone roster ~330px per student; select-all visually hidden but focusable at 390/320; row checkbox 20px wide. Fix: compact phone rows, one Kelola menu, sticky "Pindahkan (n)" bar, visible select-all.

## Minor
Schedule aria-label/confirm order "Senin 15:30 1A–16:40" (ScheduleWorkspace.svelte:43,195); date-hint inside label (Mudir, Presensi Tanggal); Mudir drawer: Pendidikan truncated, consequence note far from date, summary lacks context; no Lulus badge in Santri "Semua"; admin status message repeats box; empty default dates; Cetak not full width on phone roster; "Seragam belum ditetapkan" x6.

## Questions
Keep Tambah santri in menu Santri? Whole-month open vs per-day/time-boxed? Split Presensi Guru into two tabs?
