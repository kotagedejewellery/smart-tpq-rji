<script lang="ts">
  import MudirSignature from '#lib/MudirSignature.svelte';
  import OfficialHeader from '#lib/OfficialHeader.svelte';
  import { formatDuration } from '#lib/teacher-attendance.ts';
  let { data } = $props();
  const label = $derived(new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${data.recap.month}-01T00:00:00Z`)));
  const duration = (minutes: number | null) => minutes ? formatDuration(minutes) : '-';
  const percent = (value: number | null) => value === null ? '-' : `${value.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
</script>
<svelte:head><title>Rekap Kehadiran Guru | RJI Smart TPQ</title></svelte:head>
<main class="official-report">
  <div class="print-controls"><a class="outline" href="/akses#presensi-guru">Kembali</a><button class="primary" onclick={() => window.print()}>Cetak / simpan PDF</button><p>Dialog cetak browser akan terbuka. Pilih printer atau Simpan sebagai PDF; hasil penyimpanan dikelola browser.</p></div>
  <article class="panel report-paper">
    <OfficialHeader title="Rekap Kehadiran Guru" subtitle={label} />
    <section class="official-group progress-print"><h2>Kehadiran dan jam amal</h2><p>Kehadiran = hari dengan H ÷ hari mengajar menurut Jadwal KBM. Jam mengajar = centang Sesi 1–3, EV, dan TB. Jam amal mengikuti jadwal tetap; asumsi per bulan = per pekan × 4.</p><p class="print-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Rekap kehadiran guru" tabindex="0"><table><thead><tr><th>Nama guru</th><th>Hari terjadwal</th><th>Hari hadir (H)</th><th>Kehadiran</th><th>Total jam mengajar</th><th>Jam amal per hari</th><th>Per pekan</th><th>Per bulan</th></tr></thead><tbody>{#each data.recap.teachers as t (t.teacherId)}<tr><td>{t.name}</td><td>{t.scheduledDays}</td><td>{t.hadir}</td><td>{percent(t.percent)}</td><td>{t.totalJam}</td><td>{duration(t.averageMinutes)}</td><td>{duration(t.weeklyMinutes)}</td><td>{duration(t.monthlyMinutes)}</td></tr>{:else}<tr><td colspan="8">Belum ada akun guru aktif.</td></tr>{/each}</tbody></table></div></section>
    <MudirSignature name={data.mudirName} place={data.signaturePlace} />
  </article>
</main>
