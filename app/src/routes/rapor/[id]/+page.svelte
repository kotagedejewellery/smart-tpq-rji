<script lang="ts">
  import { componentGrade } from '#lib/report-scoring.ts';
  let { data } = $props();
  let report = $derived(data.report);
  let groups = $derived([...new Set<string>(report.components.map((item: { group: string }) => item.group))]);
</script>
<svelte:head><title>Rapor {report.studentName} | RJI Smart TPQ</title></svelte:head>
<main class="official-report">
  <div class="print-controls"><a class="outline" href="/akses#rapor-semester">Kembali</a><button class="primary" onclick={() => window.print()}>Cetak / simpan PDF</button><p>Dialog cetak browser akan terbuka. Pilih printer atau Simpan sebagai PDF; hasil penyimpanan dikelola browser.</p></div>
  <article class="panel report-paper">
    <header class="official-title"><p>RJI SMART TPQ - RIYADHUL JANNAH INDONESIA</p><h1>Rapor Santri</h1><p>Semester {report.semester} - Tahun ajaran {report.schoolYear} - Versi {report.revision}</p></header>
    <dl class="official-meta"><div><dt>Nama santri</dt><dd>{report.studentName}</dd></div><div><dt>NIS</dt><dd>{report.studentNis}</dd></div><div><dt>Kelas</dt><dd>{report.className}</dd></div><div><dt>Jilid</dt><dd>{report.jilid || '-'}</dd></div><div><dt>Periode</dt><dd>{report.periodStart} sampai {report.periodEnd}</dd></div></dl>
    {#each groups as group}<section class="official-group"><h2>{group}</h2><table><thead><tr><th>Komponen</th><th>Nilai</th><th>Predikat</th></tr></thead><tbody>{#each report.components.filter((item: { group: string }) => item.group === group) as item}<tr><td>{item.label}</td><td>{(report.scores[item.id] / 100).toFixed(2)}</td><td>{componentGrade(report.scores[item.id]) ?? '-'}</td></tr>{/each}</tbody></table></section>{/each}
    <p class="muted">Predikat komponen menggunakan batas rapor awal setelah nilai dibulatkan satu desimal; penerapan per komponen menunggu penerimaan TPQ.</p>
    <section class="official-result"><p>Rata-rata <strong>{(report.averageTenths / 10).toFixed(1)}</strong></p><p>Predikat <strong>{report.grade}</strong></p></section>
    <section class="official-group"><h2>Kehadiran</h2><p>Hadir {report.attendance.hadir} · Izin {report.attendance.izin} · Sakit {report.attendance.sakit} · Alpa {report.attendance.alpa} · Kehadiran {report.attendance.percent === null ? '-' : `${report.attendance.percent}%`}</p><p class="muted">Data pertemuan terkirim dari seluruh kelas selama periode, disimpan saat pengesahan.</p></section>
    <section class="official-group"><h2>Capaian hafalan</h2><p class="preserve-text">{report.memorization || '-'}</p></section><section class="official-group"><h2>Nasihat wali kelas</h2><p class="preserve-text">{report.advice || '-'}</p></section>
    <footer class="official-approval">Disahkan oleh {report.approvedByName ?? 'Admin'} pada {new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' }).format(new Date(report.approvedAt))}.</footer>
  </article>
</main>
