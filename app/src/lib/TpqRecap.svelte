<script lang="ts">
  import Download from '@lucide/svelte/icons/download';
  import Printer from '@lucide/svelte/icons/printer';
  import TpqRecapReport from './TpqRecapReport.svelte';
  import { recapLabel, type TpqRecap } from './tpq-recap-format';
  import type { RequestFn } from './record-workspace';

  // Admin "Rekap TPQ": one week, month or semester for every class, in percentages, with print/PDF and Excel.
  type Period = { id: string; schoolYear: string; semester: number; startsOn: string; endsOn: string };
  let { request, periods }: { request: RequestFn; periods: Period[] } = $props();

  const today = new Date().toLocaleDateString('en-CA');
  let kind = $state<'Pekanan' | 'Bulanan' | 'Semester'>('Bulanan'), day = $state(today), month = $state(today.slice(0, 7)), periodId = $state('');
  let recap = $state<TpqRecap | null>(null), busy = $state(false), error = $state(''), loadedKey = $state('');
  // The running semester (else the latest) is the default; keep the choice while it still exists.
  $effect(() => { if (!periods.some(p => p.id === periodId)) periodId = (periods.find(p => p.startsOn <= today && p.endsOn >= today) ?? periods[0])?.id ?? ''; });

  const query = $derived.by(() => {
    if (kind === 'Semester') return periodId ? new URLSearchParams({ kind, periodId }) : null;
    if (kind === 'Bulanan') return /^\d{4}-\d{2}$/.test(month) ? new URLSearchParams({ kind, date: `${month}-01` }) : null;
    return /^\d{4}-\d{2}-\d{2}$/.test(day) ? new URLSearchParams({ kind, date: day }) : null;
  });
  let seq = 0;
  async function load(params: URLSearchParams) {
    const key = params.toString(), mine = ++seq;
    busy = true; error = '';
    try {
      const result = await (await request(`/api/recap?${key}`)).json() as TpqRecap;
      if (mine === seq) { recap = result; loadedKey = key; }
    } catch (err) { if (mine === seq) error = err instanceof Error ? err.message : 'Rekap TPQ tidak dapat dimuat.'; }
    finally { if (mine === seq) busy = false; }
  }
  // The chosen range loads by itself.
  $effect(() => { const params = query; if (params && params.toString() !== loadedKey) void load(params); });
  const current = $derived(!!recap && !!query && query.toString() === loadedKey);
</script>

<section class="panel tpq-recap" aria-labelledby="tpq-recap-title">
  <div class="report-head">
    <h2 id="tpq-recap-title">Rekap TPQ{recap ? ` · ${recapLabel(recap)}` : ''}</h2>
    {#if current && recap}<div class="report-exports">
      <a class="outline" href={`/api/recap?${loadedKey}&format=excel`} download><Download size={18} aria-hidden="true" />Unduh Excel</a>
      <a class="outline" href={`/rekap-tpq?${loadedKey}`} target="_blank" rel="noopener"><Printer size={18} aria-hidden="true" />Cetak / PDF</a>
    </div>{/if}
  </div>
  <div class="workspace-toolbar recap-filters">
    <label>Jenis rekap<select bind:value={kind} disabled={busy && !recap}><option value="Pekanan">Pekanan</option><option value="Bulanan">Bulanan</option><option value="Semester">Semester (dengan rapor)</option></select></label>
    {#if kind === 'Pekanan'}<label>Tanggal dalam pekan<input type="date" bind:value={day} max={today} /></label>
    {:else if kind === 'Bulanan'}<label>Bulan<input type="month" bind:value={month} max={today.slice(0, 7)} /></label>
    {:else}<label>Semester<select bind:value={periodId}>{#each periods as p (p.id)}<option value={p.id}>{p.schoolYear} · Semester {p.semester}</option>{:else}<option value="">Belum ada semester</option>{/each}</select></label>{/if}
  </div>
  {#if busy}<p class="muted" role="status">Memuat rekap...</p>{/if}
  {#if error}<div class="notice" role="alert"><span>{error}</span>{#if query}<button type="button" class="outline" onclick={() => query && load(query)}>Coba lagi</button>{/if}</div>{/if}
  {#if kind === 'Semester' && !periods.length}<p class="muted">Tambahkan semester di menu Semester untuk melihat rekap semester.</p>{/if}
  {#if recap}<div class="tpq-recap-body" aria-busy={busy}><TpqRecapReport {recap} /></div>{/if}
</section>
