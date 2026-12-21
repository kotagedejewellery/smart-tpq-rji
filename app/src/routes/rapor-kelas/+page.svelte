<script lang="ts">
  import RaporDocument from '#lib/RaporDocument.svelte';
  let { data } = $props();
  const p = $derived(data.printout);
  const stateLabel = (state: string | null) => state === 'submitted' ? 'Diajukan' : state === 'returned' ? 'Dikembalikan' : state === 'draft' ? 'Draf' : 'Belum dibuat';
</script>
<svelte:head><title>Rapor {p.className} · {p.schoolYear} semester {p.semester} | RJI Smart TPQ</title></svelte:head>
<main class="official-report semester-document">
  <div class="print-controls"><a class="outline" href="/akses#rapor-semester">Kembali</a>{#if p.reports.length}<button class="primary" onclick={() => window.print()}>Cetak / simpan PDF</button>{/if}<p>Pilih kertas A4, skala 100%, dan matikan header/footer browser. Setiap rapor tercetak pada halaman tersendiri.</p></div>
  <section class="panel class-print-summary print-controls" aria-labelledby="class-print-title">
    <h1 id="class-print-title">Rapor {p.className} · {p.schoolYear} semester {p.semester}</h1>
    <p>{p.reports.length} rapor disahkan siap dicetak{p.pending.length ? `; ${p.pending.length} santri belum memiliki rapor yang disahkan dan tidak ikut tercetak.` : '.'}</p>
    {#if p.pending.length}<ul>{#each p.pending as s (s.studentId)}<li>{s.studentName} <span>· {stateLabel(s.state)}</span></li>{/each}</ul>{/if}
  </section>
  {#each p.reports as report (report.id)}<div class="panel semester-paper"><RaporDocument {report} /></div>{/each}
</main>

<style>
  .semester-document { max-width: 820px; }
  .semester-paper { border: 1px solid #c8d1cb; border-radius: 0; padding: 32px 36px; background: #fff; }
  .class-print-summary { display: block; }
  .class-print-summary h1 { font-size: 20px; margin: 0 0 8px; }
  .class-print-summary p { margin: 0; }
  .class-print-summary ul { margin: 12px 0 0; padding-left: 20px; display: grid; gap: 4px; }
  .class-print-summary span { color: #5e7265; }
  @media screen and (max-width: 600px) {
    .semester-document { padding: 12px; }
    .semester-paper { padding: 16px 12px; }
  }
  @media print {
    @page { size: A4 portrait; margin: 12mm 14mm; }
    .semester-document { max-width: none; padding: 0; margin: 0; }
    .semester-paper { padding: 0; border: 0; margin: 0; }
    .semester-paper + .semester-paper { break-before: page; }
  }
</style>
