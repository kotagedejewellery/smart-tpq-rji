<script lang="ts">
  import RaporDocument from '#lib/RaporDocument.svelte';
  let { data } = $props();
</script>
<svelte:head><title>Rapor {data.report.studentName} | RJI Smart TPQ</title></svelte:head>
<main class="official-report semester-document">
  <div class="print-controls"><a class="outline" href="/akses#rapor-semester">Kembali</a><button class="primary" onclick={() => window.print()}>Cetak / simpan PDF</button><p>Pilih kertas A4, skala 100%, dan matikan header/footer browser.</p></div>
  <div class="panel semester-paper"><RaporDocument report={data.report} /></div>
</main>

<style>
  .semester-document { max-width: 820px; }
  .semester-paper { border: 1px solid #c8d1cb; border-radius: 0; padding: 32px 36px; background: #fff; }
  @media screen and (max-width: 600px) {
    .semester-document { padding: 12px; }
    .semester-paper { padding: 16px 12px; }
  }
  @media print {
    @page { size: A4 portrait; margin: 12mm 14mm; }
    .semester-document { max-width: none; padding: 0; margin: 0; }
    .semester-paper { padding: 0; border: 0; }
  }
</style>
