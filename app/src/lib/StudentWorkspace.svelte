<script lang="ts">
  import { tick } from 'svelte';
  import Plus from '@lucide/svelte/icons/plus';
  import Search from '@lucide/svelte/icons/search';
  import UserRound from '@lucide/svelte/icons/user-round';
  import Pencil from '@lucide/svelte/icons/pencil';
  import ArrowRightLeft from '@lucide/svelte/icons/arrow-right-left';
  import Power from '@lucide/svelte/icons/power';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import RecordDrawer from './RecordDrawer.svelte';
  import { sendJson, type Ask, type RequestFn } from './record-workspace';

  type Student = { id: string; nis: string; nisTemporary: boolean; name: string; active: boolean; classId?: string | null; className: string | null };
  type Class = { id: string; name: string; active: boolean };
  type Mode = 'create' | 'edit' | 'transfer';
  let { students, classes, request, confirm, confirmDiscard, onchange, onsaved }: {
    students: Student[]; classes: Class[];
    request: RequestFn;
    confirm: Ask; confirmDiscard: (message: string) => Promise<boolean>;
    onchange: (dirty: boolean, busy: boolean) => void; onsaved: () => Promise<void>;
  } = $props();

  const PAGE = 50;
  let query = $state(''), classFilter = $state(''), status = $state<'semua' | 'aktif' | 'nonaktif'>('aktif'), limit = $state(PAGE);
  let busy = $state(false), message = $state(''), failed = $state(false), feedback = $state<HTMLElement>();
  let drawer = $state<RecordDrawer>(), mode = $state<Mode>('create'), target = $state<Student | null>(null), open = $state(false), formError = $state('');
  let form = $state({ name: '', nis: '', classId: '', startsOn: '' }), initial = $state('');
  const dirty = $derived(open && JSON.stringify(form) !== initial);
  $effect(() => onchange(dirty, busy));

  const activeClasses = $derived(classes.filter(cls => cls.active));
  const counts = $derived({ aktif: students.filter(s => s.active).length, nonaktif: students.filter(s => !s.active).length });
  const filtered = $derived.by(() => {
    const text = query.trim().toLocaleLowerCase('id');
    return students.filter(s => (status === 'semua' || (status === 'aktif') === s.active)
      && (!classFilter || s.classId === classFilter)
      && (!text || s.name.toLocaleLowerCase('id').includes(text) || (!s.nisTemporary && s.nis.toLocaleLowerCase('id').includes(text))));
  });
  const visible = $derived(filtered.slice(0, limit));
  $effect(() => { void query; void classFilter; void status; limit = PAGE; });
  const transferTargets = $derived(activeClasses.filter(cls => cls.id !== target?.classId));
  const titles: Record<Mode, string> = { create: 'Tambah santri', edit: 'Ubah santri', transfer: 'Pindahkan santri' };

  export function discardChanges() { closeDrawer(); }

  async function openDrawer(next: Mode, student: Student | null, event: Event) {
    mode = next; target = student; formError = '';
    form = { name: student?.name ?? '', nis: '', classId: '', startsOn: '' };
    initial = JSON.stringify(form); open = true;
    await drawer?.open(event.currentTarget);
  }
  function closeDrawer() { open = false; target = null; formError = ''; drawer?.close(); }
  async function requestClose() {
    if (busy) return;
    if (dirty && !await confirmDiscard('Isian santri belum disimpan. Tutup formulir dan abaikan isian?')) return;
    closeDrawer();
  }
  const send = (url: string, method: string, body: Record<string, unknown> = {}) => sendJson(request, url, method, body);
  async function done(text: string) {
    failed = false; message = '';
    try { await onsaved(); message = text; } catch { message = `${text} Daftar belum dapat dimuat ulang; muat ulang halaman.`; }
  }
  async function focusFeedback() { await tick(); feedback?.focus(); }
  const className = (id: string) => classes.find(cls => cls.id === id)?.name ?? '';
  const nisLabel = (s: Student) => s.nisTemporary ? 'ID sementara' : `NIS ${s.nis}`;

  function invalid(): string {
    if (mode !== 'transfer' && !form.name.trim()) return 'Isi nama santri.';
    if (mode !== 'edit' && !form.classId) return mode === 'create' ? 'Pilih kelas.' : 'Pilih kelas tujuan.';
    if (mode !== 'edit' && !form.startsOn) return mode === 'create' ? 'Isi tanggal mulai di kelas.' : 'Isi tanggal perpindahan.';
    return '';
  }

  async function save() {
    formError = invalid();
    if (formError) { drawer?.focusFirstInvalid(); return; }
    const student = target;
    if (mode === 'transfer' && student && !await confirm({ title: 'Pindahkan santri?', message: `Pindahkan ${student.name} ke ${className(form.classId)} mulai ${form.startsOn}? Penempatan sebelumnya akan diakhiri sehari sebelum tanggal tersebut; riwayat tetap tersimpan.`, confirm: 'Pindahkan santri' })) return;
    busy = true;
    try {
      let text: string;
      if (mode === 'create') {
        await send('/api/students', 'POST', { name: form.name.trim(), nis: form.nis.trim(), classId: form.classId, startsOn: form.startsOn });
        text = `Santri ${form.name.trim()} berhasil ditambahkan.`; status = 'aktif'; query = ''; classFilter = '';
      } else if (mode === 'edit' && student) {
        // Send only what changed so a concurrent status change by another admin is not overwritten.
        const changes = { ...(form.name.trim() !== student.name ? { name: form.name.trim() } : {}), ...(form.nis.trim() ? { nis: form.nis.trim() } : {}) };
        if (Object.keys(changes).length) await send(`/api/students/${encodeURIComponent(student.id)}`, 'PATCH', changes);
        text = `Data santri ${form.name.trim()} berhasil diperbarui.`;
      } else {
        await send(`/api/students/${encodeURIComponent(student!.id)}/transfer`, 'POST', { classId: form.classId, startsOn: form.startsOn });
        text = `Santri ${student!.name} berhasil dipindahkan ke ${className(form.classId)}.`;
      }
      busy = false; closeDrawer(); await done(text);
    } catch (error) { formError = error instanceof Error ? error.message : 'Data santri belum dapat disimpan.'; drawer?.focusFirstInvalid(); }
    finally { busy = false; }
  }

  async function toggleActive(student: Student) {
    if (busy) return;
    const deactivate = student.active;
    const accepted = await confirm(deactivate
      ? { title: 'Nonaktifkan santri?', message: `Nonaktifkan santri ${student.name}? Riwayat tetap tersimpan.`, confirm: 'Nonaktifkan santri', danger: true }
      : { title: 'Aktifkan santri?', message: `Aktifkan kembali santri ${student.name}?`, confirm: 'Aktifkan santri' });
    if (!accepted) return;
    busy = true;
    try { await send(`/api/students/${encodeURIComponent(student.id)}`, 'PATCH', { active: !deactivate }); await done(`Santri ${student.name} ${deactivate ? 'dinonaktifkan' : 'diaktifkan kembali'}.`); }
    catch (error) { failed = true; message = error instanceof Error ? error.message : 'Status santri belum dapat diubah.'; }
    finally { busy = false; await focusFeedback(); }
  }

  async function remove(student: Student) {
    if (busy) return;
    if (!await confirm({ title: 'Hapus santri?', message: `Data ${student.name} akan dihapus permanen. Penghapusan hanya berhasil untuk santri tanpa riwayat (pertemuan, rapor, wali, perpindahan, atau impor); selain itu nonaktifkan santri.`, confirm: 'Hapus santri', danger: true })) return;
    busy = true;
    try { await send(`/api/students/${encodeURIComponent(student.id)}`, 'DELETE', {}); await done(`Santri ${student.name} dihapus.`); }
    catch (error) { failed = true; message = error instanceof Error ? error.message : 'Santri belum dapat dihapus.'; }
    finally { busy = false; await focusFeedback(); }
  }
</script>

<section class="panel" aria-labelledby="student-list-title">
  <div class="records-head">
    <div><h2 id="student-list-title">Data santri</h2><p class="muted">Santri nonaktif tetap menyimpan riwayat. Kosongkan NIS saat menambah santri jika belum tersedia; sistem membuat ID sementara yang dapat diganti.</p></div>
    <button class="primary records-add" type="button" disabled={busy || !activeClasses.length} onclick={event => openDrawer('create', null, event)}><Plus size={18} aria-hidden="true" />Tambah santri</button>
  </div>
  {#if !activeClasses.length}<p class="workspace-hint">Tambahkan atau aktifkan kelas terlebih dahulu sebelum mendaftarkan santri. <a href="#kelas">Buka kelas</a></p>{/if}

  {#if students.length}
    <div class="records-toolbar">
      <div class="records-search"><Search size={18} aria-hidden="true" /><input type="search" aria-label="Cari santri" placeholder="Cari nama atau NIS" bind:value={query} /></div>
      <select aria-label="Filter kelas" bind:value={classFilter}><option value="">Semua kelas</option>{#each classes as cls (cls.id)}<option value={cls.id}>{cls.name}{cls.active ? '' : ' (nonaktif)'}</option>{/each}</select>
      <div class="records-filter" role="group" aria-label="Filter status santri">
        {#each [['aktif', `Aktif (${counts.aktif})`], ['nonaktif', `Nonaktif (${counts.nonaktif})`], ['semua', `Semua (${students.length})`]] as [value, label]}
          <button type="button" aria-pressed={status === value} onclick={() => { status = value as typeof status; }}>{label}</button>
        {/each}
      </div>
    </div>
  {/if}

  <p class="records-feedback" class:failed bind:this={feedback} tabindex="-1" role={failed ? 'alert' : 'status'} aria-live="polite">{message}</p>

  {#if !students.length}
    <div class="workspace-empty"><UserRound size={28} aria-hidden="true" /><h3>Belum ada santri</h3><p>Gunakan tombol Tambah santri atau impor CSV di bawah.</p></div>
  {:else if !filtered.length}
    <p class="records-none">Tidak ada santri yang cocok dengan pencarian atau filter.</p>
  {:else}
    <ul class="records-rows" aria-label="Daftar santri">
      {#each visible as student (student.id)}
        <li class="record-row" class:inactive={!student.active}>
          <UserRound size={20} aria-hidden="true" />
          <span class="record-main"><span class="record-name">{student.name}</span><span class="record-meta">{nisLabel(student)} · {student.className ?? 'Tanpa kelas saat ini'}</span></span>
          <span class="record-state" class:off={!student.active}>{student.active ? 'Aktif' : 'Nonaktif'}</span>
          <span class="record-actions">
            <button type="button" class="outline" disabled={busy} onclick={event => openDrawer('edit', student, event)} aria-label={`Ubah santri ${student.name}`}><Pencil size={16} aria-hidden="true" /><span>Ubah</span></button>
            <button type="button" class="outline" disabled={busy || !student.classId} onclick={event => openDrawer('transfer', student, event)} aria-label={`Pindahkan santri ${student.name}`}><ArrowRightLeft size={16} aria-hidden="true" /><span>Pindahkan</span></button>
            <button type="button" class="outline" disabled={busy} onclick={() => toggleActive(student)} aria-label={`${student.active ? 'Nonaktifkan' : 'Aktifkan'} santri ${student.name}`}><Power size={16} aria-hidden="true" /><span>{student.active ? 'Nonaktifkan' : 'Aktifkan'}</span></button>
            <button type="button" class="outline danger-text" disabled={busy} onclick={() => remove(student)} aria-label={`Hapus santri ${student.name}`}><Trash2 size={16} aria-hidden="true" /><span>Hapus</span></button>
          </span>
        </li>
      {/each}
    </ul>
    {#if filtered.length > visible.length}<button type="button" class="outline records-more" onclick={() => { limit += PAGE; }}>Tampilkan {Math.min(PAGE, filtered.length - visible.length)} santri lagi ({visible.length} dari {filtered.length})</button>{/if}
  {/if}
</section>

<RecordDrawer bind:this={drawer} id="student-form" title={titles[mode]} {busy} {dirty} error={formError}
  submitLabel={mode === 'create' ? 'Simpan santri' : mode === 'edit' ? 'Simpan perubahan' : 'Pindahkan santri'} onsubmit={save} onrequestclose={requestClose}>
  {#if mode === 'transfer' && target}
    <p class="drawer-note">{target.name} saat ini di {target.className ?? 'tanpa kelas'}. Kelas sebelumnya berakhir sehari sebelum tanggal perpindahan; riwayat tetap tersimpan.</p>
  {/if}
  <div class="drawer-fields">
    {#if mode !== 'transfer'}
      <label class="wide">Nama santri<input bind:value={form.name} maxlength="150" required autocomplete="off" disabled={busy} aria-invalid={!!formError && !form.name.trim()} /></label>
    {/if}
    {#if mode === 'create'}
      <label class="wide">NIS resmi (opsional)<input bind:value={form.nis} maxlength="50" autocomplete="off" disabled={busy} /></label>
    {:else if mode === 'edit' && target?.nisTemporary}
      <label class="wide">NIS resmi (opsional)<input bind:value={form.nis} maxlength="50" autocomplete="off" disabled={busy} placeholder="Ganti ID sementara" /></label>
    {/if}
    {#if mode !== 'edit'}
      <label>{mode === 'create' ? 'Kelas' : 'Kelas tujuan'}<select bind:value={form.classId} required disabled={busy} aria-invalid={!!formError && !form.classId}><option value="">Pilih kelas</option>{#each mode === 'create' ? activeClasses : transferTargets as cls (cls.id)}<option value={cls.id}>{cls.name}</option>{/each}</select></label>
      <label>{mode === 'create' ? 'Mulai di kelas' : 'Tanggal perpindahan'}<input type="date" bind:value={form.startsOn} required disabled={busy} aria-invalid={!!formError && !form.startsOn} /></label>
    {/if}
  </div>
  {#if mode === 'edit' && target && !target.nisTemporary}<p class="drawer-note">NIS resmi {target.nis} tidak dapat diubah melalui formulir ini. Riwayat yang tersimpan tetap memakai identitas saat dicatat.</p>{/if}
</RecordDrawer>
