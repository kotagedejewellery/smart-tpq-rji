<script lang="ts">
  import { tick } from 'svelte';
  import CalendarOff from '@lucide/svelte/icons/calendar-off';
  import ListChecks from '@lucide/svelte/icons/list-checks';
  import Plus from '@lucide/svelte/icons/plus';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import RecordDrawer from './RecordDrawer.svelte';
  import DateHint from './DateHint.svelte';
  import { sendJson, type Ask, type RequestFn } from './record-workspace';
  import { formatDate } from './date-format';
  import { holidayKinds, type HolidayKind } from './national-holidays';

  // Hari libur of one semester (menu Semester, admin only). On these dates no lesson or guru presensi is expected;
  // a kelas pengganti can still be recorded. National days come from the SKB list as suggestions to review.
  type Period = { id: string; schoolYear: string; semester: number; startsOn: string; endsOn: string };
  type Holiday = { id: string; startsOn: string; endsOn: string; name: string; kind: HolidayKind; lessons: number; skbChange: string | null };
  type Suggestion = { startsOn: string; endsOn: string; name: string; kind: HolidayKind };
  type Calendar = { period: Period; holidays: Holiday[]; suggestions: Suggestion[]; missingYears: number[] };
  let { periods, request, confirm, confirmDiscard, onchange }: {
    periods: Period[]; request: RequestFn; confirm: Ask;
    confirmDiscard: (message: string) => Promise<boolean>; onchange: (dirty: boolean, busy: boolean) => void;
  } = $props();

  const today = new Date().toLocaleDateString('en-CA');
  const label = (period: Period) => `${period.schoolYear} · Semester ${period.semester}`;
  const defaultPeriod = () => (periods.find(p => p.startsOn <= today && p.endsOn >= today) ?? periods.find(p => p.startsOn > today) ?? periods[0])?.id ?? '';
  let periodId = $state(''), calendar = $state<Calendar | null>(null), loading = $state(false), loadError = $state('');
  let busy = $state(false), message = $state(''), failed = $state(false), feedback = $state<HTMLElement>();
  let formDrawer = $state<RecordDrawer>(), editing = $state<Holiday | null>(null), formOpen = $state(false), formError = $state('');
  let form = $state({ name: '', kind: 'tpq' as HolidayKind, startsOn: '', endsOn: '' }), initial = $state('');
  let importDrawer = $state<RecordDrawer>(), importOpen = $state(false), importError = $state(''), picked = $state<number[]>([]);
  const dirty = $derived(formOpen && JSON.stringify(form) !== initial);
  $effect(() => onchange(dirty, busy));
  // Follow the semester list: keep the chosen one while it exists, else fall back to the running one.
  $effect(() => { if (!periods.some(p => p.id === periodId)) periodId = defaultPeriod(); });
  $effect(() => { if (periodId) void load(periodId); else calendar = null; });

  const range = (h: { startsOn: string; endsOn: string }) => h.startsOn === h.endsOn ? formatDate(h.startsOn, 'weekday') : `${formatDate(h.startsOn, 'weekday')} – ${formatDate(h.endsOn, 'weekday')}`;
  const changed = $derived(calendar ? calendar.holidays.filter(h => h.skbChange).length : 0);
  const days = (h: { startsOn: string; endsOn: string }) => Math.round((Date.parse(h.endsOn) - Date.parse(h.startsOn)) / 86400000) + 1;

  let loadSeq = 0;
  async function load(id: string) {
    const seq = ++loadSeq; loading = true; loadError = '';
    try {
      const result = await (await request(`/api/holidays?periodId=${encodeURIComponent(id)}`)).json() as Calendar;
      if (seq === loadSeq) calendar = result;
    } catch (error) { if (seq === loadSeq) loadError = error instanceof Error ? error.message : 'Hari libur belum dapat dimuat.'; }
    finally { if (seq === loadSeq) loading = false; }
  }
  async function done(text: string) {
    message = ''; failed = false;
    try { await load(periodId); message = text; } catch { message = `${text} Daftar belum dapat dimuat ulang; muat ulang halaman.`; }
  }
  const lessonNote = (lessons: number) => lessons ? ` Ada ${lessons} pembelajaran terkirim pada tanggal libur ini; datanya tetap tersimpan.` : '';

  export function discardChanges() { closeForm(); closeImport(); }

  async function openForm(holiday: Holiday | null, event: Event) {
    if (!calendar) return;
    editing = holiday; formError = '';
    form = holiday ? { name: holiday.name, kind: holiday.kind, startsOn: holiday.startsOn, endsOn: holiday.endsOn } : { name: '', kind: 'tpq', startsOn: '', endsOn: '' };
    initial = JSON.stringify(form); formOpen = true;
    await formDrawer?.open(event.currentTarget);
  }
  function closeForm() { formOpen = false; editing = null; formError = ''; formDrawer?.close(); }
  async function requestCloseForm() {
    if (busy) return;
    if (dirty && !await confirmDiscard('Isian hari libur belum disimpan. Tutup formulir dan abaikan isian?')) return;
    closeForm();
  }
  async function save() {
    if (!calendar) return;
    if (!form.name.trim() || !form.startsOn) { formError = 'Lengkapi nama libur dan tanggal mulai.'; formDrawer?.focusFirstInvalid(); return; }
    if (editing && !dirty) { closeForm(); return; }
    const body = { name: form.name.trim(), kind: form.kind, startsOn: form.startsOn, endsOn: form.endsOn || form.startsOn };
    busy = true; formError = '';
    try {
      if (editing) await sendJson(request, `/api/holidays/${encodeURIComponent(editing.id)}`, 'PATCH', { periodId: calendar.period.id, ...body });
      else await sendJson(request, '/api/holidays', 'POST', { periodId: calendar.period.id, holidays: [body] });
      busy = false; closeForm();
      await done(editing ? `${body.name} diperbarui.` : `${body.name} ditambahkan.`);
      const saved = calendar?.holidays.find(h => h.name === body.name && h.startsOn === body.startsOn);
      if (saved?.lessons) message += lessonNote(saved.lessons);
    } catch (error) { formError = error instanceof Error ? error.message : 'Hari libur belum dapat disimpan.'; formDrawer?.focusFirstInvalid(); }
    finally { busy = false; }
  }

  async function openImport(event: Event) {
    if (!calendar?.suggestions.length) return;
    picked = calendar.suggestions.map((_, i) => i); importError = ''; importOpen = true;
    await importDrawer?.open(event.currentTarget);
  }
  function closeImport() { importOpen = false; importError = ''; importDrawer?.close(); }
  function togglePick(index: number) { picked = picked.includes(index) ? picked.filter(i => i !== index) : [...picked, index].sort((a, b) => a - b); }
  async function saveImport() {
    if (!calendar) return;
    if (!picked.length) { importError = 'Pilih minimal satu hari libur.'; return; }
    const holidays = picked.map(i => calendar!.suggestions[i]);
    busy = true; importError = '';
    try {
      await sendJson(request, '/api/holidays', 'POST', { periodId: calendar.period.id, holidays });
      busy = false; closeImport();
      await done(`${holidays.length} hari libur nasional ditambahkan.`);
    } catch (error) { importError = error instanceof Error ? error.message : 'Hari libur belum dapat disimpan.'; }
    finally { busy = false; }
  }

  async function remove(holiday: Holiday) {
    if (busy) return;
    if (!await confirm({ title: 'Hapus hari libur?', message: `${holiday.name} (${range(holiday)}) akan dihapus. Tanggal ini kembali dihitung sebagai hari terjadwal. Penghapusan tercatat di riwayat audit.`, confirm: 'Hapus hari libur', danger: true })) return;
    busy = true; failed = false; message = '';
    try { await sendJson(request, `/api/holidays/${encodeURIComponent(holiday.id)}`, 'DELETE'); await done(`${holiday.name} dihapus.`); }
    catch (error) { failed = true; message = error instanceof Error ? error.message : 'Hari libur belum dapat dihapus.'; }
    finally { busy = false; await tick(); feedback?.focus(); }
  }
</script>

<section class="panel holiday-panel" aria-labelledby="holiday-title">
  <div class="records-head">
    <div><h2 id="holiday-title">Hari libur</h2><p class="muted">Pada hari libur, kelas tidak wajib mengisi pembelajaran dan guru tidak wajib presensi. Kelas pengganti tetap dapat dicatat.</p></div>
    {#if periods.length}<label class="holiday-period">Semester<select bind:value={periodId} disabled={busy}>{#each periods as period (period.id)}<option value={period.id}>{label(period)}</option>{/each}</select></label>{/if}
  </div>
  <p class="records-feedback" class:failed bind:this={feedback} tabindex="-1" role={failed ? 'alert' : 'status'} aria-live="polite">{message}</p>
  {#if !periods.length}
    <p class="muted">Tambahkan semester terlebih dahulu.</p>
  {:else if loadError}
    <p role="alert">{loadError} <button type="button" class="outline" onclick={() => load(periodId)}>Coba lagi</button></p>
  {:else if !calendar}
    <p class="muted" role="status">Memuat hari libur...</p>
  {:else}
    <div class="holiday-actions">
      <button type="button" class="primary" disabled={busy || loading || !calendar.suggestions.length} onclick={openImport}><ListChecks size={18} aria-hidden="true" />{calendar.suggestions.length ? `Isi libur nasional (${calendar.suggestions.length})` : calendar.missingYears.length ? `Daftar SKB ${calendar.missingYears.join(' dan ')} belum tersedia` : 'Libur nasional sudah diisi'}</button>
      <button type="button" class="outline" disabled={busy || loading} onclick={event => openForm(null, event)}><Plus size={18} aria-hidden="true" />Tambah libur TPQ</button>
    </div>
    {#if changed}<div class="notice warning" role="status"><p>{changed} hari libur tersimpan tidak lagi sesuai daftar SKB terbaru, biasanya karena SKB direvisi. Periksa yang bertanda <strong>Berubah menurut SKB</strong>: ubah tanggalnya atau hapus. Tanggal pengganti dari SKB muncul di <strong>Isi libur nasional</strong>. Bila memang sengaja dipertahankan, ubah jenisnya menjadi Libur TPQ.</p></div>{/if}
    {#if calendar.missingYears.length}<p class="drawer-note">Daftar libur nasional SKB tahun {calendar.missingYears.join(' dan ')} belum tersedia di aplikasi. Tambahkan libur tahun itu secara manual.</p>{/if}
    {#if !calendar.holidays.length}
      <div class="workspace-empty"><CalendarOff size={28} aria-hidden="true" /><h3>Belum ada hari libur</h3><p>Semua hari di Jadwal KBM semester ini dihitung sebagai hari belajar.</p></div>
    {:else}
      <ul class="records-rows even-actions" aria-label={`Hari libur ${label(calendar.period)}`} aria-busy={loading}>
        {#each calendar.holidays as holiday (holiday.id)}
          <li class="record-row">
            <CalendarOff size={20} aria-hidden="true" />
            <span class="record-main"><span class="record-name">{holiday.name}</span><span class="record-meta">{range(holiday)}{days(holiday) > 1 ? ` · ${days(holiday)} hari` : ''}</span>{#if holiday.skbChange}<span class="record-meta">{holiday.skbChange}</span>{/if}</span>
            <span class="record-states"><span class="record-state" class:off={holiday.kind === 'tpq'}>{holidayKinds[holiday.kind]}</span>{#if holiday.skbChange}<span class="record-state warn">Berubah menurut SKB</span>{/if}{#if holiday.lessons}<span class="record-state warn">{holiday.lessons} pembelajaran terkirim</span>{/if}</span>
            <span class="record-actions">
              <button type="button" class="outline" disabled={busy} onclick={event => openForm(holiday, event)} aria-label={`Ubah ${holiday.name}, ${range(holiday)}`}><Pencil size={16} aria-hidden="true" /><span>Ubah</span></button>
              <button type="button" class="outline danger-text" disabled={busy} onclick={() => remove(holiday)} aria-label={`Hapus ${holiday.name}, ${range(holiday)}`}><Trash2 size={16} aria-hidden="true" /><span>Hapus</span></button>
            </span>
          </li>
        {/each}
      </ul>
    {/if}
  {/if}
</section>

<RecordDrawer bind:this={formDrawer} id="holiday-form" title={editing ? 'Ubah hari libur' : 'Tambah libur TPQ'} {busy} {dirty} error={formError}
  submitLabel={editing ? 'Simpan perubahan' : 'Simpan hari libur'} onsubmit={save} onrequestclose={requestCloseForm}>
  <div class="drawer-fields">
    <label class="wide">Nama libur<input bind:value={form.name} placeholder="Libur akhir semester" maxlength="80" required autocomplete="off" disabled={busy} /></label>
    <label class="wide">Jenis<select bind:value={form.kind} disabled={busy}>{#each Object.entries(holidayKinds) as [value, text] (value)}<option {value}>{text}</option>{/each}</select></label>
    <label>Tanggal mulai<input type="date" bind:value={form.startsOn} min={calendar?.period.startsOn} max={calendar?.period.endsOn} required disabled={busy} /><DateHint value={form.startsOn} /></label>
    <label>Tanggal selesai (opsional)<input type="date" bind:value={form.endsOn} min={form.startsOn || calendar?.period.startsOn} max={calendar?.period.endsOn} disabled={busy} /><DateHint value={form.endsOn} /></label>
  </div>
  {#if calendar}<p class="drawer-note">Tanggal harus di dalam {label(calendar.period)} ({formatDate(calendar.period.startsOn)} – {formatDate(calendar.period.endsOn)}). Kosongkan tanggal selesai untuk libur satu hari.</p>{/if}
</RecordDrawer>

<RecordDrawer bind:this={importDrawer} id="holiday-import" title="Isi libur nasional" {busy} error={importError}
  submitLabel={`Simpan ${picked.length} hari libur`} onsubmit={saveImport} onrequestclose={() => { if (!busy) closeImport(); }}>
  {#if calendar && importOpen}
    <p class="drawer-note">Dari SKB 3 Menteri tentang hari libur nasional dan cuti bersama. Hilangkan centang pada libur yang tidak diikuti TPQ.</p>
    <fieldset class="drawer-group holiday-picks">
      <legend>Libur nasional {label(calendar.period)}</legend>
      {#each calendar.suggestions as suggestion, index (`${suggestion.startsOn}-${suggestion.kind}`)}
        <label class="holiday-pick"><input type="checkbox" checked={picked.includes(index)} disabled={busy} onchange={() => togglePick(index)} />
          <span><span class="record-name">{suggestion.name}</span><span class="record-meta">{range(suggestion)} · {holidayKinds[suggestion.kind]}</span></span></label>
      {/each}
    </fieldset>
  {/if}
</RecordDrawer>
