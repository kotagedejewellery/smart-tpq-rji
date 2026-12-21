<script lang="ts">
  import CircleCheck from '@lucide/svelte/icons/circle-check';
  import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
  import CircleX from '@lucide/svelte/icons/circle-x';
  import logo from '#lib/assets/rji-logo.png';
  import { institutionName, officialName } from '#lib/institution.ts';
  import { semesterLabel } from '#lib/report-scoring.ts';
  import { nisValue } from '#lib/student-status.ts';
  let { data } = $props();
  const r = $derived(data.result);
  const date = (value: string | Date) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' }).format(new Date(value));
  const average = (tenths: number | null) => tenths === null ? '-' : new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(tenths / 10);
</script>
<svelte:head><title>Verifikasi rapor | RJI Smart TPQ</title><meta name="robots" content="noindex, nofollow" /></svelte:head>
<main class="verify-page">
  <article class="verify-card" aria-labelledby="verify-title">
    <header class="verify-head">
      <img src={logo} alt="Riyadhul Jannah Indonesia" width="186" height="74" />
      <p>{officialName}</p>
    </header>
    <h1 id="verify-title">Verifikasi rapor</h1>
    {#if !r}
      <div class="verify-status" data-state="unknown" role="status"><CircleX size={24} aria-hidden="true" /><div><h2>Rapor tidak dikenali</h2><p>Kode verifikasi ini tidak terdaftar. Rapor mungkin bukan terbitan TPQ atau kodenya rusak. Hubungi pengelola TPQ untuk memastikan.</p></div></div>
    {:else}
      {#if r.current}
        <div class="verify-status" data-state="valid" role="status"><CircleCheck size={24} aria-hidden="true" /><div><h2>Rapor asli dan berlaku</h2><p>Rapor ini disahkan di RJI Smart TPQ. Cocokkan data di bawah dengan rapor yang Anda pegang; bila berbeda, rapor tersebut telah diubah.</p></div></div>
      {:else}
        <div class="verify-status" data-state="replaced" role="status"><TriangleAlert size={24} aria-hidden="true" /><div><h2>Rapor asli, tetapi sudah diganti</h2><p>Versi {r.revision} ini telah digantikan oleh versi {r.latestRevision}{r.latestApprovedAt ? ` yang disahkan ${date(r.latestApprovedAt)}` : ''}. Mintalah rapor versi terbaru kepada TPQ.</p></div></div>
      {/if}
      <dl class="verify-data">
        <div><dt>Nama santri</dt><dd>{r.studentName}</dd></div>
        <div><dt>NIS</dt><dd>{nisValue(r.studentNis)}</dd></div>
        <div><dt>Kelas</dt><dd>{r.className}</dd></div>
        <div><dt>Semester</dt><dd>{semesterLabel(r.semester)} · Tahun ajaran {r.schoolYear}</dd></div>
        <div><dt>Rata-rata</dt><dd>{average(r.averageTenths)}{r.grade ? ` · predikat ${r.grade}` : ''}</dd></div>
        <div><dt>Disahkan</dt><dd>{r.approvedAt ? date(r.approvedAt) : '-'}{r.approvedByName ? ` oleh ${r.approvedByName}` : ''}</dd></div>
        {#if r.mudirName}<div><dt>Mudir</dt><dd>{r.mudirName}</dd></div>{/if}
        <div><dt>Versi</dt><dd>{r.revision}</dd></div>
      </dl>
      <p class="verify-note">Halaman ini hanya menampilkan ringkasan pengesahan. Nilai per materi dan nasihat tidak ditampilkan. Tanda tangan basah dan stempel tetap tercantum pada rapor cetak.</p>
    {/if}
    <footer class="verify-foot">{institutionName}</footer>
  </article>
</main>

<style>
  .verify-page { min-height: 100svh; max-width: none; margin: 0; padding: 32px 16px; background: var(--bg); display: grid; place-items: start center; }
  .verify-card { width: 100%; max-width: 560px; background: var(--paper); border: 1px solid var(--border); border-radius: var(--panel-radius); padding: 28px; color: var(--ink); }
  .verify-head { display: grid; justify-items: start; gap: 10px; padding-bottom: 18px; border-bottom: 1px solid var(--border); }
  .verify-head img { width: 186px; height: auto; }
  .verify-head p { margin: 0; font-size: 12px; font-weight: 650; letter-spacing: .02em; color: var(--muted); }
  h1 { margin: 20px 0 14px; font-size: 24px; color: var(--deep); }
  .verify-status { display: flex; gap: 12px; align-items: flex-start; padding: 14px 16px; border-radius: var(--control-radius); border: 1px solid; }
  .verify-status h2 { margin: 0 0 4px; font-size: 17px; }
  .verify-status p { margin: 0; line-height: 1.5; }
  .verify-status :global(svg) { flex: none; margin-top: 1px; }
  .verify-status[data-state='valid'] { background: #e7f3ea; border-color: #8fbf9d; color: #0d4a2c; }
  .verify-status[data-state='replaced'] { background: var(--surface-warm); border-color: #d2b45c; color: #5a4208; }
  .verify-status[data-state='unknown'] { background: #fbeaea; border-color: #d9a0a0; color: #7a1d1d; }
  .verify-data { display: grid; gap: 0; margin: 20px 0 0; }
  .verify-data div { display: grid; grid-template-columns: 128px minmax(0, 1fr); gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--border); }
  .verify-data dt { color: var(--muted); }
  .verify-data dd { margin: 0; font-weight: 650; overflow-wrap: anywhere; }
  .verify-note { margin: 16px 0 0; font-size: 13px; line-height: 1.5; color: var(--muted); }
  .verify-foot { margin-top: 24px; font-size: 12px; color: var(--muted); }
  @media (max-width: 480px) {
    .verify-page { padding: 12px; }
    .verify-card { padding: 20px 16px; }
    .verify-data div { grid-template-columns: 1fr; gap: 2px; }
  }
</style>
