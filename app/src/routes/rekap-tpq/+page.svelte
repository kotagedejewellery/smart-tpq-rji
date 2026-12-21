<script lang="ts">
  import MudirSignature from '#lib/MudirSignature.svelte';
  import OfficialHeader from '#lib/OfficialHeader.svelte';
  import TpqRecapReport from '#lib/TpqRecapReport.svelte';
  import { recapLabel } from '#lib/tpq-recap-format.ts';
  import { formatDate } from '#lib/date-format.ts';
  let { data } = $props();
  const label = $derived(recapLabel(data.recap));
</script>
<svelte:head><title>Rekap TPQ {label} | RJI Smart TPQ</title></svelte:head>
<main class="official-report">
  <div class="print-controls"><a class="outline" href="/akses#rekap">Kembali</a><button class="primary" onclick={() => window.print()}>Cetak / simpan PDF</button><p>Dialog cetak browser akan terbuka. Pilih printer atau Simpan sebagai PDF; hasil penyimpanan dikelola browser.</p></div>
  <article class="panel report-paper recap-paper">
    <OfficialHeader title={`Rekap ${data.recap.kind === 'Semester' ? 'Semester' : data.recap.kind} TPQ`} subtitle={`${label} · ${formatDate(data.recap.start)} – ${formatDate(data.recap.end)}`} />
    <TpqRecapReport recap={data.recap} print />
    <MudirSignature name={data.mudirName} place={data.signaturePlace} />
  </article>
</main>
