<script lang="ts">
  import { nisValue } from '#lib/student-status.ts';
  import OfficialHeader from '#lib/OfficialHeader.svelte';
  import { summarizeAttendance } from '#lib/operations.ts';
  let { data } = $props();
  let summary = $derived(summarizeAttendance(data.report.rows.map((row: { attendance: string | null; fluency: string | null; adab: string | null }) => ({ attendance: row.attendance ?? '', fluency: row.fluency ?? '', adab: row.adab }))));
</script>
<svelte:head><title>Perkembangan Santri | RJI Smart TPQ</title></svelte:head>
<main class="official-report">
  <div class="print-controls"><a class="outline" href="/akses#santri-terakses">Kembali</a><button class="primary" onclick={() => window.print()}>Cetak / simpan PDF</button><p>Dialog cetak browser akan terbuka. Pilih printer atau Simpan sebagai PDF; hasil penyimpanan dikelola browser.</p></div>
  <article class="panel report-paper">
    <OfficialHeader title="Laporan Perkembangan Santri" subtitle={`Periode ${data.period.toLowerCase()}${data.date ? ` - tanggal acuan ${data.date}` : ''}`} />
    <dl class="official-meta"><div><dt>Nama santri</dt><dd>{data.report.name}</dd></div><div><dt>NIS</dt><dd>{nisValue(data.report.nis)}</dd></div></dl>
    <section class="official-group"><h2>Ringkasan</h2><p>Catatan {data.report.rows.length} - Hadir {summary.present} - Kehadiran {summary.attendancePercent === null ? '-' : `${summary.attendancePercent}%`} - Kelancaran {summary.fluencyPercent === null ? '-' : `${summary.fluencyPercent}%`} - Adab baik {summary.adabPercent === null ? '-' : `${summary.adabPercent}%`}</p><p class="muted">Hanya pertemuan terkirim dalam cakupan akses. Kehadiran dihitung dari seluruh catatan; kelancaran dan adab dari catatan hadir yang dinilai.</p></section>
    <section class="official-group progress-print"><h2>Rincian pertemuan</h2><p class="print-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Rincian perkembangan santri" tabindex="0"><table><thead><tr><th>Tanggal / pertemuan</th><th>Kelas</th><th>Kehadiran</th><th>Capaian</th><th>Kelancaran</th><th>Adab</th><th>Catatan</th></tr></thead><tbody>{#each data.report.rows as row}<tr><td>{row.date} / {row.number}</td><td>{row.className}</td><td>{row.attendance ?? '-'}</td><td>{row.attendance === 'Hadir' && row.jilid && row.page ? `Jilid ${row.jilid}, hal. ${row.page}` : '-'}</td><td>{row.attendance === 'Hadir' ? row.fluency ?? '-' : '-'}</td><td>{row.attendance === 'Hadir' ? row.adab ?? '-' : '-'}</td><td class="audit-value">{row.note ?? '-'}</td></tr>{:else}<tr><td colspan="7">Belum ada catatan terkirim pada periode ini.</td></tr>{/each}</tbody></table></div></section>
  </article>
</main>
