<script lang="ts">
  import { tick } from 'svelte';
  import Plus from '@lucide/svelte/icons/plus';
  import CalendarDays from '@lucide/svelte/icons/calendar-days';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import RecordDrawer from './RecordDrawer.svelte';
  import { sendJson, type Ask, type RequestFn } from './record-workspace';
  import { formatDate } from './date-format';
  import DateHint from './DateHint.svelte';

  type Period = { id: string; schoolYear: string; semester: number; startsOn: string; endsOn: string; used?: boolean };
  let { periods, request, confirm, confirmDiscard, onchange, onsaved }: {
    periods: Period[];
    request: RequestFn;
    confirm: Ask;
    confirmDiscard: (message: string) => Promise<boolean>;
    onchange: (dirty: boolean, busy: boolean) => void; onsaved: () => Promise<void>;
  } = $props();

  let busy = $state(false), message = $state(''), failed = $state(false), feedback = $state<HTMLElement>();
  let drawer = $state<RecordDrawer>(), editing = $state<Period | null>(null), open = $state(false), formError = $state('');
  let form = $state({ schoolYear: '', semester: '1', startsOn: '', endsOn: '' }), initial = $state('');
  const dirty = $derived(open && JSON.stringify(form) !== initial);
  $effect(() => onchange(dirty, busy));

  const label = (period: Period) => `${period.schoolYear} · Semester ${period.semester}`;

  export function discardChanges() { closeDrawer(); }

  async function openDrawer(period: Period | null, event: Event) {
    editing = period; formError = '';
    form = period ? { schoolYear: period.schoolYear, semester: String(period.semester), startsOn: period.startsOn, endsOn: period.endsOn } : { schoolYear: '', semester: '1', startsOn: '', endsOn: '' };
    initial = JSON.stringify(form); open = true;
    await drawer?.open(event.currentTarget);
  }
  function closeDrawer() { open = false; editing = null; formError = ''; drawer?.close(); }
  async function requestClose() {
    if (busy) return;
    if (dirty && !await confirmDiscard('Isian periode belum disimpan. Tutup formulir dan abaikan isian?')) return;
    closeDrawer();
  }

  async function save() {
    if (!form.schoolYear.trim() || !form.startsOn || !form.endsOn) { formError = 'Lengkapi tahun ajaran, tanggal mulai, dan tanggal selesai.'; drawer?.focusFirstInvalid(); return; }
    if (editing && !dirty) { closeDrawer(); return; }
    busy = true; formError = '';
    const body = { schoolYear: form.schoolYear.trim(), semester: Number(form.semester), startsOn: form.startsOn, endsOn: form.endsOn };
    try {
      await sendJson(request, editing ? `/api/periods/${encodeURIComponent(editing.id)}` : '/api/periods', editing ? 'PATCH' : 'POST', body);
      const text = editing ? `Periode ${body.schoolYear} semester ${body.semester} berhasil diperbarui.` : `Periode ${body.schoolYear} semester ${body.semester} berhasil dibuat.`;
      busy = false; closeDrawer(); message = ''; failed = false;
      try { await onsaved(); message = text; } catch { message = `${text} Daftar belum dapat dimuat ulang; muat ulang halaman.`; }
    } catch (error) { formError = error instanceof Error ? error.message : 'Periode belum dapat disimpan.'; drawer?.focusFirstInvalid(); }
    finally { busy = false; }
  }

  async function remove(period: Period) {
    if (busy) return;
    if (!await confirm({ title: 'Hapus periode?', message: `Periode ${label(period)} akan dihapus permanen. Penghapusan hanya berhasil jika periode belum dipakai rapor dan belum memiliki jadwal KBM, dan tercatat di riwayat audit.`, confirm: 'Hapus periode', danger: true })) return;
    busy = true; failed = false; message = '';
    try {
      await sendJson(request, `/api/periods/${encodeURIComponent(period.id)}`, 'DELETE');
      const text = `Periode ${label(period)} dihapus.`;
      try { await onsaved(); message = text; } catch { message = `${text} Daftar belum dapat dimuat ulang; muat ulang halaman.`; }
    } catch (error) { failed = true; message = error instanceof Error ? error.message : 'Periode belum dapat dihapus.'; }
    // The row button is gone or disabled now, so move focus to the result.
    finally { busy = false; await tick(); feedback?.focus(); }
  }
</script>

<section class="panel" aria-labelledby="period-list-title">
  <div class="records-head">
    <div><h2 id="period-list-title">Periode semester</h2><p class="muted">Periode dalam satu tahun ajaran tidak boleh bertumpang tindih. Periode yang sudah dipakai rapor tidak dapat diubah atau dihapus.</p></div>
    <button class="primary records-add" type="button" disabled={busy} onclick={event => openDrawer(null, event)}><Plus size={18} aria-hidden="true" />Tambah periode</button>
  </div>
  <p class="records-feedback" class:failed bind:this={feedback} tabindex="-1" role={failed ? 'alert' : 'status'} aria-live="polite">{message}</p>
  {#if !periods.length}
    <div class="workspace-empty"><CalendarDays size={28} aria-hidden="true" /><h3>Belum ada periode semester</h3><p>Tambahkan periode agar rapor dapat dibuat.</p></div>
  {:else}
    <ul class="records-rows" aria-label="Daftar periode semester">
      {#each periods as period (period.id)}
        <li class="record-row">
          <CalendarDays size={20} aria-hidden="true" />
          <span class="record-main"><span class="record-name">{label(period)}</span><span class="record-meta">{formatDate(period.startsOn)} – {formatDate(period.endsOn)}</span></span>
          {#if period.used}<span class="record-state warn">Dipakai rapor</span>{:else}<span></span>{/if}
          <!-- A period used by a report card is locked; its badge explains why, so no dead buttons are shown. -->
          <span class="record-actions">{#if !period.used}
            <button type="button" class="outline" disabled={busy || period.used} title={period.used ? 'Periode sudah dipakai rapor dan tidak dapat diubah.' : undefined} onclick={event => openDrawer(period, event)} aria-label={`Ubah periode ${label(period)}`}><Pencil size={16} aria-hidden="true" /><span>Ubah</span></button>
            <button type="button" class="outline danger-text" disabled={busy || period.used} title={period.used ? 'Periode sudah dipakai rapor dan tidak dapat dihapus.' : undefined} onclick={() => remove(period)} aria-label={`Hapus periode ${label(period)}`}><Trash2 size={16} aria-hidden="true" /><span>Hapus</span></button>
          {/if}</span>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<RecordDrawer bind:this={drawer} id="period-form" title={editing ? 'Ubah periode semester' : 'Tambah periode semester'} {busy} {dirty} error={formError}
  submitLabel={editing ? 'Simpan perubahan' : 'Simpan periode'} onsubmit={save} onrequestclose={requestClose}>
  <div class="drawer-fields">
    <label>Tahun ajaran<input bind:value={form.schoolYear} placeholder="2026/2027" maxlength="20" required autocomplete="off" disabled={busy} /></label>
    <label>Semester<select bind:value={form.semester} disabled={busy}><option value="1">1</option><option value="2">2</option></select></label>
    <label>Tanggal mulai<input type="date" bind:value={form.startsOn} required disabled={busy} /><DateHint value={form.startsOn} /></label>
    <label>Tanggal selesai<input type="date" bind:value={form.endsOn} required disabled={busy} /><DateHint value={form.endsOn} /></label>
  </div>
</RecordDrawer>
