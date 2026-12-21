<script lang="ts">
  import { nisText } from '#lib/student-status.ts';
  import MudirSignature from '#lib/MudirSignature.svelte';
  import OfficialHeader from '#lib/OfficialHeader.svelte';
  import { summarizeAttendance } from '#lib/operations.ts';
  let { data } = $props();
  let rows = $derived(data.report.rows);
  let summary = $derived(summarizeAttendance(rows.map((row: { attendance: string | null; fluency: string | null; adab: string | null }) => ({ attendance: row.attendance ?? '', fluency: row.fluency ?? '', adab: row.adab }))));
  let sessions = $derived(new Set(rows.map((row: { date: string; number: number }) => `${row.date}/${row.number}`)).size);
  let students = $derived(new Set(rows.map((row: { studentId: string }) => row.studentId)).size);
</script>
<svelte:head><title>Laporan Kelas | RJI Smart TPQ</title></svelte:head>
<main class="official-report">
  <div class="print-controls"><a class="outline" href="/akses#laporan-kelas">Kembali</a><button class="primary" onclick={() => window.print()}>Cetak / simpan PDF</button><p>Dialog cetak browser akan terbuka. Pilih printer atau Simpan sebagai PDF; hasil penyimpanan dikelola browser.</p></div>
  <article class="panel report-paper">
    <OfficialHeader title="Laporan Kelas" subtitle={`Periode ${data.period.toLowerCase()} - tanggal acuan ${data.date}`} />
    <dl class="official-meta"><div><dt>Kelas</dt><dd>{data.report.className}</dd></div></dl>
    <section class="official-group"><h2>Ringkasan</h2><p>Pertemuan {sessions} - Santri tercatat {students} - Catatan {rows.length}</p><p>Hadir {summary.present} - Izin {rows.filter((row: { attendance: string }) => row.attendance === 'Izin').length} - Sakit {rows.filter((row: { attendance: string }) => row.attendance === 'Sakit').length} - Alpa {rows.filter((row: { attendance: string }) => row.attendance === 'Alpa').length}</p><p>Kehadiran {summary.attendancePercent === null ? '-' : `${summary.attendancePercent}%`} - Kelancaran {summary.fluencyPercent === null ? '-' : `${summary.fluencyPercent}%`} - Adab baik {summary.adabPercent === null ? '-' : `${summary.adabPercent}%`}</p><p class="muted">Hanya pertemuan terkirim. Kehadiran dihitung dari seluruh catatan; kelancaran dan adab dari catatan hadir yang dinilai.</p></section>
    <section class="official-group progress-print"><h2>Rincian pertemuan</h2><p class="print-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Rincian laporan kelas" tabindex="0"><table><thead><tr><th>Tanggal / pertemuan</th><th>Santri / NIS</th><th>Kehadiran</th><th>Capaian</th><th>Kelancaran</th><th>Adab</th></tr></thead><tbody>{#each rows as row}<tr><td>{row.date} / {row.number}</td><td class="audit-value">{row.name}<br/>{nisText(row.nis)}</td><td>{row.attendance ?? '-'}</td><td>{row.attendance === 'Hadir' && row.jilid && row.page ? `Jilid ${row.jilid}, hal. ${row.page}` : '-'}</td><td>{row.attendance === 'Hadir' ? row.fluency ?? '-' : '-'}</td><td>{row.attendance === 'Hadir' ? row.adab ?? '-' : '-'}</td></tr>{:else}<tr><td colspan="6">Belum ada catatan terkirim pada periode ini.</td></tr>{/each}</tbody></table></div></section>
    <MudirSignature name={data.mudirName} place={data.signaturePlace} />
  </article>
</main>
