<script lang="ts">
  import { componentGrade } from '#lib/report-scoring.ts';
  import { formatScore } from '#lib/report-presentation.ts';
  import logo from '#lib/assets/rji-logo.png';
  import MudirSignature from '#lib/MudirSignature.svelte';
  let { data } = $props();
  let report = $derived(data.report);
  let groups = $derived([...new Set<string>(report.components.map((item: { group: string }) => item.group))]);
  const dateLabel = (date: string) => new Intl.DateTimeFormat('id-ID', {dateStyle:'long',timeZone:'Asia/Jakarta'}).format(new Date(date.length === 10 ? `${date}T12:00:00+07:00` : date));
</script>
<svelte:head><title>Rapor {report.studentName} | RJI Smart TPQ</title></svelte:head>
{#snippet scoreTable(group: string, index: number)}
  <section class="grade-group">
    <h2>{String.fromCharCode(65+index)}. {group}</h2>
    <table><colgroup><col/><col class="number-column"/><col class="grade-column"/></colgroup><thead><tr><th scope="col">Komponen</th><th scope="col">Nilai</th><th scope="col">Predikat</th></tr></thead><tbody>
      {#each report.components.filter((item: {group:string}) => item.group === group) as item}
        <tr><th scope="row">{item.label}</th><td class="numeric">{formatScore(report.scores[item.id] / 100)}</td><td class="numeric">{componentGrade(report.scores[item.id]) ?? '-'}</td></tr>
      {/each}
    </tbody></table>
  </section>
{/snippet}
<main class="official-report semester-document">
  <div class="print-controls"><a class="outline" href="/akses#rapor-semester">Kembali</a><button class="primary" onclick={() => window.print()}>Cetak / simpan PDF</button><p>Pilih kertas A4, skala 100%, dan matikan header/footer browser. Dokumen panjang dapat berlanjut ke halaman berikutnya.</p></div>
  <article class="panel report-paper semester-paper">
    <header class="report-heading">
      <img src={logo} width="248" height="98" alt="Yayasan Riyadhul Jannah Indonesia"/>
      <div><h1>Rapor Santri</h1><p>TPQ Riyadhul Jannah Indonesia</p></div>
    </header>
    <div class="period-band"><strong>Laporan Hasil Belajar Santri</strong><span>Semester {report.semester} / Tahun Ajaran {report.schoolYear}</span></div>
    <dl class="student-identity">
      <div><dt>Nama santri</dt><dd>{report.studentName}</dd></div><div><dt>NIS</dt><dd>{report.studentNis}</dd></div>
      <div><dt>Kelas</dt><dd>{report.className}</dd></div><div><dt>Jilid</dt><dd>{report.jilid || '-'}</dd></div>
      <div><dt>Periode</dt><dd>{dateLabel(report.periodStart)} sampai {dateLabel(report.periodEnd)}</dd></div><div><dt>Versi rapor</dt><dd>{report.revision}</dd></div>
    </dl>
    <div class="grade-columns">
      <div>{#each groups.slice(0,2) as group, index}{@render scoreTable(group,index)}{/each}</div>
      <div>{#each groups.slice(2) as group, index}{@render scoreTable(group,index+2)}{/each}
        <section class="result-band" aria-label="Hasil akhir"><div><span>Rata-rata nilai</span><strong>{formatScore(report.averageTenths / 10,1)}</strong></div><div><span>Predikat akhir</span><strong>{report.grade}</strong></div></section>
        <section class="attendance-block"><h2>Kehadiran</h2><dl>{#each [{label:'Hadir',value:report.attendance.hadir},{label:'Izin',value:report.attendance.izin},{label:'Sakit',value:report.attendance.sakit},{label:'Alpa',value:report.attendance.alpa}] as item}<div><dt>{item.label}</dt><dd>{item.value}</dd></div>{/each}</dl><p><strong>{report.attendance.percent === null ? '-' : `${report.attendance.percent}%`}</strong> kehadiran dari {report.attendance.total ?? report.attendance.hadir + report.attendance.izin + report.attendance.sakit + report.attendance.alpa} pertemuan tercatat untuk santri.</p></section>
      </div>
    </div>
    <section class="narrative"><h2>Capaian Hafalan</h2><p dir="auto">{report.memorization || '-'}</p></section>
    <section class="narrative"><h2>Nasihat Wali Kelas</h2><p dir="auto">{report.advice || '-'}</p></section>
    <div class="report-notes"><p>Nilai berbobot sama. Predikat: A mulai 86; B mulai 71; C mulai 60; D di bawah 60, setelah pembulatan satu desimal. Penerapan predikat komponen menunggu penerimaan TPQ.</p><p>Kehadiran berasal dari pertemuan terkirim di seluruh kelas selama periode dan disimpan saat pengesahan.</p></div>
    <footer class="report-authorization"><div><strong>Rapor disahkan dalam sistem</strong><span>Versi {report.revision}</span></div><div><span>{dateLabel(report.approvedAt)}</span><strong>{report.approvedByName ?? 'Admin'}</strong><span>Pengesah</span></div><MudirSignature name={report.mudirName} date={null} /></footer>
  </article>
</main>

<style>
  .semester-document { max-width: 920px; }
  .semester-paper { border: 1px solid #b79b50; border-radius: 0; padding: 28px; color: #17392c; background: #fff; }
  .report-heading { display: flex; gap: 24px; align-items: center; justify-content: space-between; padding-bottom: 18px; }
  .report-heading img { width: 184px; max-width: 40%; height: auto; }
  .report-heading div { text-align: right; }
  .report-heading h1 { font-family: Georgia,serif; font-size: 32px; letter-spacing: 0; text-transform: uppercase; }
  .report-heading p { margin-top: 6px; font-size: 14px; }
  .period-band { display: grid; gap: 4px; padding: 10px 16px; text-align: center; background: #f6edcf; border-block: 1px solid #b79b50; }
  .period-band strong { font-size: 18px; }
  .student-identity { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 24px; margin: 18px 0; font-size: 13px; }
  .student-identity div { display: grid; grid-template-columns: 92px 1fr; gap: 8px; }
  dt { color: #435c4b; } dd { margin: 0; font-weight: 600; overflow-wrap: anywhere; }
  .grade-columns { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
  .grade-columns > div { min-width: 0; }
  .grade-group { margin-bottom: 14px; break-inside: avoid; }
  .grade-group h2, .narrative h2 { padding: 7px 10px; background: #07563d; color: white; font-size: 14px; }
  .grade-group table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 12px; }
  .grade-group th, .grade-group td { border: 1px solid #cbd8cf; padding: 6px 8px; line-height: 1.35; text-align: left; }
  .grade-group th[scope=row] { font-weight: 400; overflow-wrap: anywhere; }
  .grade-group thead { background: #eef4ee; display: table-header-group; }
  .number-column { width: 56px; } .grade-column { width: 63px; }
  .grade-group .numeric { white-space: nowrap; overflow-wrap: normal; text-align: center; font-variant-numeric: tabular-nums; }
  .result-band { background: #07563d; color: white; padding: 12px; margin-bottom: 14px; break-inside: avoid; }
  .result-band div { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
  .result-band strong { font-size: 23px; font-variant-numeric: tabular-nums; }
  .attendance-block { padding: 10px; border: 1px solid #cbd8cf; break-inside: avoid; }
  .attendance-block h2 { font-size: 14px; }
  .attendance-block dl { display: grid; grid-template-columns: repeat(4,1fr); gap: 8px; margin: 10px 0; font-size: 12px; }
  .attendance-block p { font-size: 12px; }
  .narrative { margin-top: 14px; }
  .narrative p { margin: 0; padding: 10px; border: 1px solid #cbd8cf; border-top: 0; white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.6; unicode-bidi: plaintext; }
  .report-notes { margin-top: 12px; font-size: 10px; line-height: 1.4; color: #435c4b; }
  .report-notes p + p { margin-top: 4px; }
  .report-authorization { display: flex; justify-content: space-between; gap: 20px; border-top: 1px solid #b79b50; margin-top: 18px; padding-top: 12px; padding-bottom: 0; font-size: 12px; color: #17392c; break-inside: avoid; }
  .report-authorization div { display: grid; gap: 6px; } .report-authorization > div:nth-child(2) { text-align: right; }
  .report-authorization :global(.mudir-signature) { margin: 0; min-width: 180px; font-size: inherit; }
  .report-authorization span { display: block; font-size: inherit; color: inherit; }
  @media screen and (max-width: 600px) {
    .semester-document { padding: 12px; }
    .semester-paper { padding: 16px; }
    .report-heading { flex-direction: column; gap: 12px; }
    .report-heading img { max-width: 100%; }
    .report-heading div { text-align: center; } .report-heading h1 { font-size: 27px; }
    .student-identity, .grade-columns { grid-template-columns: 1fr; }
    .grade-group table { font-size: 13px; }
    .report-authorization { flex-direction: column; }
  }
  @media print {
    @page { size: A4 portrait; margin: 12mm; }
    .semester-document { max-width: none; padding: 0; margin: 0; }
    .semester-paper { padding: 5mm; border: 1px solid #b79b50; break-inside: auto; }
    .report-heading { padding-bottom: 3mm; }
    .report-heading img { width: 38mm; }
    .period-band { padding: 6px 12px; }
    .period-band strong { font-size: 16px; }
    .report-heading h1 { font-size: 23pt; }
    .student-identity { margin: 3mm 0; font-size: 9pt; }
    .grade-group table { font-size: 9pt; }
    .grade-group th, .grade-group td { padding: 1mm 1.5mm; font-size: inherit; line-height: 1.25; }
    .grade-group h2, .narrative h2 { padding: 5px 8px; font-size: 13px; }
    .grade-columns { gap: 4mm; }
    .narrative { margin-top: 3mm; } .narrative h2 { break-after: avoid; }
    .narrative p { padding: 6px 8px; font-size: 10pt; line-height: 1.4; orphans: 3; widows: 3; }
    .report-notes { font-size: 7pt; }
    .report-authorization { flex-direction: row; align-items: flex-start; margin-top: 3mm; font-size: 9pt; }
    .report-authorization :global(.mudir-signature) { gap: 0; line-height: 1.2; }
    .report-authorization :global(.mudir-signature-space) { height: 9mm; }
    .semester-paper :global(*) { print-color-adjust: exact; }
  }
</style>
