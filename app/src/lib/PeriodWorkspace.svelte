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
  import HolidayWorkspace from './HolidayWorkspace.svelte';

  type Period = { id: string; schoolYear: string; semester: number; startsOn: string; endsOn: string; used?: boolean; scheduled?: boolean };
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
  let holidays = $state<HolidayWorkspace>(), holidayDirty = $state(false), holidayBusy = $state(false);
  $effect(() => onchange(dirty || holidayDirty, busy || holidayBusy));

  const label = (period: Period) => `${period.schoolYear} · Semester ${period.semester}`;
  const today = new Date().toLocaleDateString('en-CA');
  const running = (period: Period) => period.startsOn <= today && period.endsOn >= today;

  export function discardChanges() { closeDrawer(); holidays?.discardChanges(); }

  async function openDrawer(period: Period | null, event: Event) {
    editing = period; formError = '';
    form = period ? { schoolYear: period.schoolYear, semester: String(period.semester), startsOn: period.startsOn, endsOn: period.endsOn } : { schoolYear: '', semester: '1', startsOn: '', endsOn: '' };
    initial = JSON.stringify(form); open = true;
    await drawer?.open(event.currentTarget);
  }
  function closeDrawer() { open = false; editing = null; formError = ''; drawer?.close(); }
  async function requestClose() {
    if (busy) return;
    if (dirty && !await confirmDiscard('Isian semester belum disimpan. Tutup formulir dan abaikan isian?')) return;
    closeDrawer();
  }

  async function save() {
    if (!form.schoolYear.trim() || !form.startsOn || !form.endsOn) { formError = 'Lengkapi tahun ajaran, tanggal mulai, dan tanggal selesai.'; drawer?.focusFirstInvalid(); return; }
    if (editing && !dirty) { closeDrawer(); return; }
    busy = true; formError = '';
    const body = { schoolYear: form.schoolYear.trim(), semester: Number(form.semester), startsOn: form.startsOn, endsOn: form.endsOn };
    try {
      await sendJson(request, editing ? `/api/periods/${encodeURIComponent(editing.id)}` : '/api/periods', editing ? 'PATCH' : 'POST', body);
      const text = editing ? `Semester ${body.semester} ${body.schoolYear} berhasil diperbarui.` : `Semester ${body.semester} ${body.schoolYear} berhasil dibuat.`;
      busy = false; closeDrawer(); message = ''; failed = false;
      try { await onsaved(); message = text; } catch { message = `${text} Daftar belum dapat dimuat ulang; muat ulang halaman.`; }
    } catch (error) { formError = error instanceof Error ? error.message : 'Semester belum dapat disimpan.'; drawer?.focusFirstInvalid(); }
    finally { busy = false; }
  }

  async function remove(period: Period) {
    if (busy) return;
    if (!await confirm({ title: 'Hapus semester?', message: `Semester ${label(period)} akan dihapus permanen. Penghapusan tercatat di riwayat audit.`, confirm: 'Hapus semester', danger: true })) return;
    busy = true; failed = false; message = '';
    try {
      await sendJson(request, `/api/periods/${encodeURIComponent(period.id)}`, 'DELETE');
      const text = `Semester ${label(period)} dihapus.`;
      try { await onsaved(); message = text; } catch { message = `${text} Daftar belum dapat dimuat ulang; muat ulang halaman.`; }
    } catch (error) { failed = true; message = error instanceof Error ? error.message : 'Semester belum dapat dihapus.'; }
    // The row button is gone or disabled now, so move focus to the result.
    finally { busy = false; await tick(); feedback?.focus(); }
  }
</script>

<section class="panel" aria-labelledby="period-list-title">
  <div class="records-head">
    <div><h2 id="period-list-title">Daftar semester</h2><p class="muted">Tanggal semester tidak boleh bertumpang tindih. Semester yang dipakai rapor terkunci; semester yang memiliki jadwal tidak dapat dihapus.</p></div>
    <button class="primary records-add" type="button" disabled={busy} onclick={event => openDrawer(null, event)}><Plus size={18} aria-hidden="true" />Tambah semester</button>
  </div>
  <p class="records-feedback" class:failed bind:this={feedback} tabindex="-1" role={failed ? 'alert' : 'status'} aria-live="polite">{message}</p>
  {#if !periods.length}
    <div class="workspace-empty"><CalendarDays size={28} aria-hidden="true" /><h3>Belum ada semester</h3><p>Tambahkan semester agar jadwal dan rapor dapat disusun.</p></div>
  {:else}
    <ul class="records-rows even-actions" aria-label="Daftar semester">
      {#each periods as period (period.id)}
        <li class="record-row">
          <CalendarDays size={20} aria-hidden="true" />
          <span class="record-main"><span class="record-name">{label(period)}</span><span class="record-meta">{formatDate(period.startsOn)} – {formatDate(period.endsOn)}</span></span>
          <!-- States explain locks up front: a semester used by a rapor is locked; one holding a jadwal cannot be deleted. -->
          <span class="record-states">{#if running(period)}<span class="record-state">Berjalan</span>{/if}{#if period.used}<span class="record-state warn">Dipakai rapor</span>{:else if period.scheduled}<span class="record-state off">Dipakai jadwal</span>{/if}</span>
          <span class="record-actions">{#if !period.used}
            <button type="button" class="outline" disabled={busy} onclick={event => openDrawer(period, event)} aria-label={`Ubah semester ${label(period)}`}><Pencil size={16} aria-hidden="true" /><span>Ubah</span></button>
            {#if !period.scheduled}<button type="button" class="outline danger-text" disabled={busy} onclick={() => remove(period)} aria-label={`Hapus semester ${label(period)}`}><Trash2 size={16} aria-hidden="true" /><span>Hapus</span></button>{/if}
          {/if}</span>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<HolidayWorkspace bind:this={holidays} {periods} {request} {confirm} {confirmDiscard} onchange={(d, b) => { holidayDirty = d; holidayBusy = b; }} />

<RecordDrawer bind:this={drawer} id="period-form" title={editing ? 'Ubah semester' : 'Tambah semester'} {busy} {dirty} error={formError}
  submitLabel={editing ? 'Simpan perubahan' : 'Simpan semester'} onsubmit={save} onrequestclose={requestClose}>
  <div class="drawer-fields">
    <label>Tahun ajaran<input bind:value={form.schoolYear} placeholder="2026/2027" maxlength="20" required autocomplete="off" disabled={busy} /></label>
    <label>Semester<select bind:value={form.semester} disabled={busy}><option value="1">1</option><option value="2">2</option></select></label>
    <label>Tanggal mulai<input type="date" bind:value={form.startsOn} required disabled={busy} /><DateHint value={form.startsOn} /></label>
    <label>Tanggal selesai<input type="date" bind:value={form.endsOn} required disabled={busy} /><DateHint value={form.endsOn} /></label>
  </div>
</RecordDrawer>
