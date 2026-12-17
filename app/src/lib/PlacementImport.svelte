<script lang="ts">
  import ImportDialog from './ImportDialog.svelte';
  import FilePicker from './FilePicker.svelte';
  import Pagination from './Pagination.svelte';
  import DateHint from './DateHint.svelte';
  import { pageItems } from './pagination';
  import { formatDate } from './date-format';
  import type { RequestFn } from './record-workspace';

  // Admin: move many students at once from a CSV of NIS and class name, e.g. when an old "Angkatan" class is split
  // into 1A-1D. The server previews first and saves all rows or none (importPlacements).
  type Preview = { issues: string[]; moves: number; skipped: number; rows: { nis: string; name: string; from: string; to: string }[] };
  let { request, confirmDiscard, onchange, onsaved }: {
    request: RequestFn; confirmDiscard: (message: string) => Promise<boolean>;
    onchange: (dirty: boolean, busy: boolean) => void; onsaved: () => Promise<void>;
  } = $props();

  let dialog = $state<ImportDialog>();
  let csv = $state(''), startsOn = $state(''), reason = $state(''), preview = $state<Preview | null>(null), confirmed = $state(false);
  let busy = $state(false), message = $state(''), failed = $state(false), page = $state(0), saved = $state(false);
  const dirty = $derived(!saved && (!!csv || !!reason.trim()));
  const step = $derived<1 | 2 | 3>(saved ? 3 : preview ? 2 : 1);
  $effect(() => onchange(dirty, busy));

  function reset() { csv = ''; startsOn = ''; reason = ''; preview = null; confirmed = false; message = ''; failed = false; page = 0; saved = false; }
  export async function open(trigger: EventTarget | null) { reset(); await dialog?.open(trigger); }
  export function discardChanges() { reset(); dialog?.close(); }
  async function requestClose() {
    if (busy) return;
    if (dirty && !await confirmDiscard('Berkas penempatan belum disimpan. Tutup impor dan abaikan berkas?')) return;
    reset(); dialog?.close();
  }
  async function selectFile(event: Event) {
    const file = (event.currentTarget as HTMLInputElement).files?.[0];
    preview = null; confirmed = false; message = ''; failed = false; csv = '';
    if (!file) return;
    if (file.size > 200_000) { failed = true; message = 'Berkas terlalu besar; batas 200 KB.'; return; }
    try { csv = await file.text(); } catch { failed = true; message = 'Berkas tidak dapat dibaca.'; }
  }
  async function run(save: boolean) {
    if (!csv || busy) return;
    if (!startsOn) { failed = true; message = 'Isi tanggal mulai di kelas baru.'; return; }
    busy = true; message = ''; failed = false;
    try {
      const response = await request('/api/classes/placement-import', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ csv, startsOn, reason, confirmed: save }) });
      const result = await response.json();
      if (save) {
        saved = true; preview = null; csv = '';
        message = `${result.moved} santri dipindahkan mulai ${formatDate(startsOn)}${result.skipped ? `; ${result.skipped} santri sudah berada di kelas tujuan` : ''}.`;
        try { await onsaved(); } catch { message += ' Daftar belum dapat dimuat ulang; muat ulang halaman.'; }
      } else { preview = result; confirmed = false; page = 0; }
    } catch (error) { failed = true; message = error instanceof Error ? error.message : 'Impor penempatan tidak dapat diproses.'; }
    finally { busy = false; }
  }
</script>

<ImportDialog bind:this={dialog} id="placement-import" title="Impor penempatan kelas" {step} {busy} onrequestclose={requestClose}>
  {#if step < 3}
    <p class="muted">CSV UTF-8 dengan dua kolom: NIS dan Kelas (nama kelas tujuan, misalnya 1A). Setiap santri pindah ke kelas tersebut mulai tanggal yang dipilih; penempatan lama berakhir sehari sebelumnya dan riwayatnya tetap tersimpan. Santri yang sudah berada di kelas tujuan dilewati. Maksimal 500 santri dan 200 KB.</p>
    <div class="form-grid">
      <FilePicker id="placement-file" label="Berkas CSV" accept=".csv,text/csv" onchange={selectFile} disabled={busy} selected={!!csv} />
      <label>Mulai di kelas baru<input type="date" bind:value={startsOn} required disabled={busy || !!preview} /><DateHint value={startsOn} /></label>
      <label class="wide">Alasan (opsional)<input bind:value={reason} maxlength="300" disabled={busy || !!preview} placeholder="Misalnya: pembagian kelas Angkatan 1" /></label>
    </div>
    {#if preview}
      <h3 tabindex="-1" data-step-focus>Pratinjau penempatan</h3>
      <p>{preview.moves} santri akan dipindahkan mulai {formatDate(startsOn)}; {preview.skipped} sudah di kelas tujuan. {preview.issues.length} masalah.</p>
      {#if preview.issues.length}<ul>{#each preview.issues as issue}<li>{issue}</li>{/each}</ul>{/if}
      <p class="table-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p>
      <!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) -->
      <div class="table-wrap" role="region" aria-label="Pratinjau impor penempatan" tabindex="0"><table>
        <thead><tr><th>NIS</th><th>Nama</th><th>Dari</th><th>Ke</th></tr></thead>
        <tbody>{#each pageItems(preview.rows, page) as row (row.nis)}<tr><td>{row.nis}</td><td>{row.name}</td><td>{row.from}</td><td>{row.to}</td></tr>{:else}<tr><td colspan="4" class="empty">Tidak ada santri yang dipindahkan.</td></tr>{/each}</tbody>
      </table></div>
      <Pagination total={preview.rows.length} bind:page noun="santri" label="Halaman pratinjau penempatan" />
      {#if !preview.issues.length && preview.moves}<label class="import-confirmation"><input type="checkbox" bind:checked={confirmed} disabled={busy} /><span>Saya telah memeriksa kelas tujuan dan tanggal mulai.</span></label>{/if}
    {/if}
  {/if}
  <div class="import-feedback" role={failed || preview?.issues.length ? 'alert' : 'status'} aria-atomic="true">{busy ? 'Sedang memproses impor...' : message}</div>
  {#snippet actions()}
    {#if step === 3}<button class="primary" type="button" onclick={() => { reset(); dialog?.close(); }}>Selesai</button>
    {:else}
      <button class="outline" type="button" disabled={busy} onclick={requestClose}>Batal</button>
      {#if preview}<button class="outline" type="button" disabled={busy} onclick={() => { preview = null; confirmed = false; }}>Ubah berkas</button><button class="primary" type="button" disabled={busy || !confirmed || preview.issues.length > 0 || !preview.moves} onclick={() => run(true)}>Simpan penempatan</button>
      {:else}<button class="primary" type="button" disabled={busy || !csv} onclick={() => run(false)}>Periksa pratinjau</button>{/if}
    {/if}
  {/snippet}
</ImportDialog>
