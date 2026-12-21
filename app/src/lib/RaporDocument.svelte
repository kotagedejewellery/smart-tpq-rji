<script lang="ts">
  import { page } from '$app/state';
  import QrCode from './QrCode.svelte';
  import { nisValue } from './student-status';
  import { componentGrade, reportTotals, semesterLabel, type ReportComponent } from './report-scoring';
  import { formatScore } from './report-presentation';

  // The approved rapor in the TPQ's own "Evaluasi Hasil Belajar" format, shared by the print page and the wali view.
  type Attendance = { hadir: number; izin: number; sakit: number; alpa: number; days?: { izin: number; sakit: number; alpa: number } };
  type Report = {
    studentName: string; studentNis: string; className: string; schoolYear: string; semester: number | string; jilid: string;
    components: ReportComponent[]; scores: Record<string, number>; averageTenths: number | null; grade: string | null;
    memorization: string; advice: string; attendance: Attendance | null; approvedAt: string | null; approvedByName?: string | null; revision?: number;
    mudirName: string | null; homeroomName?: string | null; classAverages?: Record<string, number>; signaturePlace?: string; verificationToken?: string;
  };
  let { report }: { report: Report } = $props();

  const SURAT = 'penunjang_surat';
  const oneDecimal = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const inGroup = (group: string) => report.components.filter(item => item.group === group && item.id !== SURAT);
  const pokok = $derived(inGroup('Materi pokok'));
  const penunjang = $derived(inGroup('Materi penunjang'));
  const akhlak = $derived(inGroup('Akhlak'));
  const surat = $derived(report.components.find(item => item.id === SURAT));
  const totals = $derived(reportTotals(report.scores, report.components));
  const score = (id: string) => report.scores[id] === undefined ? '-' : formatScore(report.scores[id] / 100);
  const grade = (id: string) => report.scores[id] === undefined ? '-' : componentGrade(report.scores[id]) ?? '-';
  // A wali gets no class averages from the server; their Predikat cell then spans the average column.
  const showAverages = $derived(!!report.classAverages);
  const classAverage = (id: string) => report.classAverages?.[id] === undefined ? '-' : oneDecimal.format(report.classAverages[id] / 100);
  // Rapor approved before absences were counted in days show their meeting counts instead.
  const absence = $derived(report.attendance ? report.attendance.days ?? { izin: report.attendance.izin, sakit: report.attendance.sakit, alpa: report.attendance.alpa } : null);
  const absenceUnit = $derived(report.attendance?.days ? 'Hari' : 'Pertemuan');
  const dateLabel = (value: string) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' }).format(new Date(value));
  const blank = '(..........................)';
  // QR verifikasi: the public page that confirms this approved rapor and says whether a revision replaced it.
  const verifyUrl = $derived(report.approvedAt && report.verificationToken ? `${page.url.origin}/verifikasi/${report.verificationToken}` : '');
</script>

{#snippet scoreRows(items: ReportComponent[])}
  {#each items as item, index (item.id)}
    <tr><td class="no">{index + 1}</td><th scope="row">{item.label}</th><td class="num">{score(item.id)}</td>{#if showAverages}<td class="num">{grade(item.id)}</td><td class="num">{classAverage(item.id)}</td>{:else}<td class="num" colspan="2">{grade(item.id)}</td>{/if}</tr>
  {/each}
{/snippet}

<article class="rapor-document" aria-label={`Rapor ${report.studentName}`}>
  <header class="rapor-title">
    <h1>Evaluasi Hasil Belajar</h1>
    <p>Semester {semesterLabel(report.semester)} Tahun Ajaran {report.schoolYear}</p>
  </header>
  <dl class="rapor-identity">
    <div><dt>NIS</dt><dd>{nisValue(report.studentNis)}</dd></div>
    <div><dt>Tilawati jilid</dt><dd>{report.jilid || '-'}</dd></div>
    <div><dt>Nama</dt><dd>{report.studentName}</dd></div>
    <div><dt>Kelas</dt><dd>{report.className}</dd></div>
  </dl>

  <table class="rapor-table">
    <colgroup><col class="col-no" /><col /><col class="col-num" /><col class="col-num" /><col class="col-avg" /></colgroup>
    <thead>
      <tr><th scope="col" rowspan="2">No</th><th scope="col" rowspan="2">Mata pelajaran</th><th scope="colgroup" colspan="3">Nilai</th></tr>
      <tr><th scope="col">Angka</th>{#if showAverages}<th scope="col">Predikat</th><th scope="col">Rata-rata kelas</th>{:else}<th scope="col" colspan="2">Predikat</th>{/if}</tr>
    </thead>
    <tbody>
      <tr class="section"><th scope="rowgroup" colspan="5">I. Materi pokok (Tilawati)</th></tr>
      {@render scoreRows(pokok)}
      <tr class="section"><th scope="rowgroup" colspan="5">II. Materi penunjang</th></tr>
      {@render scoreRows(penunjang)}
      {#if surat}
        <tr class="subhead"><th scope="col">No</th><th scope="col">Mata pelajaran</th><th scope="col">Angka</th><th scope="col">Predikat</th><th scope="col">Capaian</th></tr>
        <tr><td class="no">1</td><th scope="row">{surat.label}</th><td class="num">{score(surat.id)}</td><td class="num">{grade(surat.id)}</td><td class="capaian" dir="auto">{report.memorization || '-'}</td></tr>
      {/if}
      <tr class="result"><th scope="row" colspan="2">Total nilai</th><td colspan="3">{totals ? formatScore(totals.totalCents / 100) : '-'}</td></tr>
      <tr class="result"><th scope="row" colspan="2">Rata-rata</th><td colspan="3">{report.averageTenths === null ? '-' : oneDecimal.format(report.averageTenths / 10)}</td></tr>
      <tr class="result"><th scope="row" colspan="2">Predikat</th><td colspan="3">{report.grade ?? '-'}</td></tr>
    </tbody>
    <tbody>
      <tr class="section"><th scope="rowgroup" colspan="5">III. Akhlaq santri</th></tr>
      <tr class="subhead"><th scope="col">No</th><th scope="col">Komponen</th><th scope="col">Nilai</th>{#if showAverages}<th scope="col">Predikat</th><th scope="col">Rata-rata kelas</th>{:else}<th scope="col" colspan="2">Predikat</th>{/if}</tr>
      {@render scoreRows(akhlak)}
    </tbody>
    <tbody>
      <tr class="section"><th scope="rowgroup" colspan="5">IV. Kehadiran</th></tr>
      <tr class="subhead"><th scope="col">No</th><th scope="col">Absensi</th><th scope="col" colspan="3">Jumlah</th></tr>
      {#each [['Sakit', absence?.sakit], ['Izin', absence?.izin], ['Alpa', absence?.alpa]] as [label, value], index}
        <tr><td class="no">{index + 1}</td><th scope="row">{label}</th><td colspan="3" class="count">{value ?? '-'} {absenceUnit}</td></tr>
      {/each}
    </tbody>
  </table>

  <section class="rapor-advice"><h2>V. Nasehat dari ustadz/ah</h2><p dir="auto">{report.advice || '-'}</p></section>

  <div class="rapor-signatures">
    <p class="rapor-place">{report.signaturePlace ? `${report.signaturePlace}, ` : ''}{report.approvedAt ? dateLabel(report.approvedAt) : ''}</p>
    <div class="rapor-signers">
      <div><p>Mudir</p><div class="space" aria-hidden="true"></div><p class="name" class:blank={!report.mudirName}>{report.mudirName || blank}</p></div>
      <div><p>Wali kelas</p><div class="space" aria-hidden="true"></div><p class="name" class:blank={!report.homeroomName}>{report.homeroomName || blank}</p></div>
      <div><p>Orang tua/wali</p><div class="space" aria-hidden="true"></div><p class="name blank">{blank}</p></div>
    </div>
    {#if report.approvedAt}
      <div class="rapor-verify">
        {#if verifyUrl}<QrCode text={verifyUrl} label="Kode QR verifikasi rapor" />{/if}
        <p class="rapor-system">Disahkan dalam sistem{report.approvedByName ? ` oleh ${report.approvedByName}` : ''}{report.revision ? ` · versi ${report.revision}` : ''}.{#if verifyUrl}<br />Pindai kode QR untuk memeriksa keaslian rapor ini, atau buka <span class="rapor-url">{verifyUrl}</span>{/if}</p>
      </div>
    {/if}
  </div>
</article>

<style>
  .rapor-document { color: #1d2420; background: #fff; font-size: 13px; line-height: 1.35; }
  .rapor-title { text-align: center; margin-bottom: 14px; }
  .rapor-title h1 { margin: 0; font-size: 17px; font-weight: 700; letter-spacing: 0; text-transform: uppercase; }
  .rapor-title p { margin: 2px 0 0; font-size: 15px; font-weight: 700; text-transform: uppercase; }
  .rapor-identity { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 24px; margin: 0 0 10px; }
  .rapor-identity div { display: grid; grid-template-columns: 104px minmax(0, 1fr); gap: 6px; }
  .rapor-identity dt { text-transform: uppercase; color: inherit; }
  .rapor-identity dd { margin: 0; overflow-wrap: anywhere; }
  .rapor-identity dd::before { content: ': '; }
  .rapor-table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: inherit; line-height: inherit; min-width: 0; }
  .col-no { width: 36px; } .col-num { width: 72px; } .col-avg { width: 112px; }
  .rapor-table th, .rapor-table td { color: inherit; font-size: inherit; white-space: normal; vertical-align: middle; background: none; border: 1px solid #39403b; padding: 3px 6px; text-align: left; font-weight: 400; overflow-wrap: anywhere; }
  .rapor-table thead th, .rapor-table .subhead th { background: #e6ebe7; font-weight: 700; text-align: center; text-transform: uppercase; font-size: 12px; }
  .rapor-table .section th { background: #e6ebe7; font-weight: 700; text-transform: uppercase; }
  .rapor-table .no, .rapor-table .num { text-align: center; font-variant-numeric: tabular-nums; }
  .rapor-table .count { padding-left: 24px; font-variant-numeric: tabular-nums; }
  .rapor-table .capaian { text-align: center; unicode-bidi: plaintext; }
  .rapor-table .result th { font-weight: 700; text-align: center; text-transform: uppercase; }
  .rapor-table .result td { font-weight: 700; text-align: center; font-variant-numeric: tabular-nums; }
  .rapor-advice { margin-top: 0; }
  .rapor-advice h2 { margin: 0; padding: 3px 6px; border: 1px solid #39403b; border-top: 0; background: #e6ebe7; font-size: 13px; text-transform: uppercase; }
  .rapor-advice p { margin: 0; padding: 6px; border: 1px solid #39403b; border-top: 0; min-height: 48px; white-space: pre-wrap; overflow-wrap: anywhere; unicode-bidi: plaintext; }
  .rapor-signatures { margin-top: 20px; break-inside: avoid; }
  .rapor-place { text-align: right; margin: 0 0 14px; }
  .rapor-signers { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; text-align: center; }
  .rapor-signers p { margin: 0; }
  .rapor-signers .space { height: 64px; }
  .rapor-signers .name { font-weight: 700; overflow-wrap: anywhere; }
  .rapor-signers .name.blank { overflow-wrap: normal; white-space: nowrap; overflow: hidden; }
  .rapor-verify { display: flex; align-items: center; gap: 10px; margin-top: 16px; }
  .rapor-verify :global(.qr-code) { width: 84px; height: 84px; }
  .rapor-system { margin: 0; font-size: 10px; color: #4f5a53; }
  .rapor-url { overflow-wrap: anywhere; }
  @media screen and (max-width: 560px) {
    .rapor-document { font-size: 12.5px; }
    .rapor-identity { grid-template-columns: 1fr; }
    .rapor-identity div { grid-template-columns: 96px minmax(0, 1fr); }
    .col-no { width: 28px; } .col-num { width: 52px; } .col-avg { width: 64px; }
    .rapor-table th, .rapor-table td { padding: 4px; }
    .rapor-table thead th, .rapor-table .subhead th { font-size: 10.5px; text-transform: none; }
    .rapor-signers { gap: 8px; font-size: 12px; }
    .rapor-signers .space { height: 48px; }
  }
  @media print {
    .rapor-document { font-size: 9.5pt; line-height: 1.25; }
    .rapor-title { margin-bottom: 3mm; }
    .rapor-title h1 { font-size: 12pt; } .rapor-title p { font-size: 11pt; }
    .rapor-identity { margin-bottom: 2.5mm; gap: 0.5mm 8mm; }
    .rapor-table th, .rapor-table td { padding: 0.5mm 1.5mm; }
    .rapor-table thead th, .rapor-table .subhead th { font-size: 8.5pt; }
    .rapor-advice h2 { padding: 0.5mm 1.5mm; font-size: 9.5pt; }
    .rapor-advice p { min-height: 10mm; padding: 1mm 1.5mm; }
    .rapor-signatures { margin-top: 5mm; }
    .rapor-place { margin-bottom: 3mm; }
    .rapor-verify { margin-top: 3mm; gap: 3mm; }
    .rapor-verify :global(.qr-code) { width: 22mm; height: 22mm; }
    .rapor-system { font-size: 7pt; }
    .rapor-table, .rapor-advice { break-inside: auto; }
    .rapor-table tr { break-inside: avoid; }
    .rapor-signers .space { height: 16mm; }
    .rapor-document :global(*) { print-color-adjust: exact; }
  }
</style>
