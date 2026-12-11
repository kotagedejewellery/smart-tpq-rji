<script lang="ts">
  import { tick } from 'svelte';
  import Plus from '@lucide/svelte/icons/plus';
  import Search from '@lucide/svelte/icons/search';
  import School from '@lucide/svelte/icons/school';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Power from '@lucide/svelte/icons/power';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import RecordDrawer from './RecordDrawer.svelte';
  import { sendJson, type Ask, type RequestFn } from './record-workspace';

  type Class = { id: string; name: string; active: boolean };
  let { classes, admin, request, confirm, confirmDiscard, onchange, onsaved, onopen }: {
    classes: Class[]; admin: boolean;
    onopen?: (classId: string, view: 'pembelajaran' | 'laporan' | 'rapor', event: MouseEvent) => void;
    request: RequestFn;
    confirm: Ask; confirmDiscard: (message: string) => Promise<boolean>;
    onchange: (dirty: boolean, busy: boolean) => void; onsaved: () => Promise<void>;
  } = $props();

  let query = $state(''), status = $state<'semua' | 'aktif' | 'nonaktif'>('aktif');
  let busy = $state(false), message = $state(''), failed = $state(false), feedback = $state<HTMLElement>();
  let drawer = $state<RecordDrawer>(), editing = $state<Class | null>(null), open = $state(false), name = $state(''), formError = $state('');
  const dirty = $derived(open && name.trim() !== (editing?.name ?? ''));
  $effect(() => onchange(dirty, busy));

  const counts = $derived({ aktif: classes.filter(c => c.active).length, nonaktif: classes.filter(c => !c.active).length });
  const visible = $derived(classes.filter(c => (status === 'semua' || (status === 'aktif') === c.active)
    && c.name.toLocaleLowerCase('id').includes(query.trim().toLocaleLowerCase('id'))));

  export function discardChanges() { closeDrawer(); }

  async function openDrawer(cls: Class | null, event: Event) {
    editing = cls; name = cls?.name ?? ''; formError = ''; open = true;
    await drawer?.open(event.currentTarget);
  }
  function closeDrawer() { open = false; editing = null; name = ''; formError = ''; drawer?.close(); }
  async function requestClose() {
    if (busy) return;
    if (dirty && !await confirmDiscard('Nama kelas yang diisi belum disimpan. Tutup formulir dan abaikan isian?')) return;
    closeDrawer();
  }

  const send = (url: string, method: string, body: Record<string, unknown> = {}) => sendJson(request, url, method, body);
  // Announce the result only after the list reflects it, so the message never describes a stale list.
  async function done(text: string) {
    failed = false; message = '';
    try { await onsaved(); message = text; } catch { message = `${text} Daftar belum dapat dimuat ulang; muat ulang halaman.`; }
  }
  // Row buttons are disabled (or removed) while a row action runs, so move focus to the result instead.
  async function focusFeedback() { await tick(); feedback?.focus(); }

  async function save() {
    const value = name.trim();
    if (!value) { formError = 'Isi nama kelas.'; drawer?.focusFirstInvalid(); return; }
    if (editing && value === editing.name) { closeDrawer(); return; }
    busy = true; formError = '';
    try {
      if (editing) await send(`/api/classes/${encodeURIComponent(editing.id)}`, 'PATCH', { name: value });
      else await send('/api/classes', 'POST', { name: value });
      const text = editing ? `Kelas “${editing.name}” diubah menjadi “${value}”.` : `Kelas “${value}” berhasil dibuat.`;
      if (!editing) { status = 'aktif'; query = ''; }
      busy = false; closeDrawer(); await done(text);
    } catch (error) { formError = error instanceof Error ? error.message : 'Kelas belum dapat disimpan.'; drawer?.focusFirstInvalid(); }
    finally { busy = false; }
  }

  async function toggleActive(cls: Class) {
    if (busy) return;
    const deactivate = cls.active;
    const accepted = await confirm(deactivate
      ? { title: 'Nonaktifkan kelas?', message: `Kelas “${cls.name}” tidak dapat dipilih untuk santri, penugasan guru, atau pertemuan baru. Riwayat, laporan, dan rapor tetap tersimpan.`, confirm: 'Nonaktifkan', danger: true }
      : { title: 'Aktifkan kelas?', message: `Kelas “${cls.name}” dapat dipilih kembali untuk santri, penugasan guru, dan pertemuan baru.`, confirm: 'Aktifkan' });
    if (!accepted) return;
    busy = true;
    try { await send(`/api/classes/${encodeURIComponent(cls.id)}`, 'PATCH', { active: !deactivate }); await done(`Kelas “${cls.name}” ${deactivate ? 'dinonaktifkan' : 'diaktifkan kembali'}.`); }
    catch (error) { failed = true; message = error instanceof Error ? error.message : 'Status kelas belum dapat diubah.'; }
    finally { busy = false; await focusFeedback(); }
  }

  async function remove(cls: Class) {
    if (busy) return;
    if (!await confirm({ title: 'Hapus kelas?', message: `Kelas “${cls.name}” akan dihapus permanen. Penghapusan hanya berhasil jika kelas belum pernah dipakai; kelas yang memiliki riwayat perlu dinonaktifkan.`, confirm: 'Hapus kelas', danger: true })) return;
    busy = true;
    try { await send(`/api/classes/${encodeURIComponent(cls.id)}`, 'DELETE', {}); await done(`Kelas “${cls.name}” dihapus.`); }
    catch (error) { failed = true; message = error instanceof Error ? error.message : 'Kelas belum dapat dihapus.'; }
    finally { busy = false; await focusFeedback(); }
  }
</script>

<section class="panel" aria-labelledby="class-list-title">
  <div class="records-head">
    <div><h2 id="class-list-title">Daftar kelas</h2><p class="muted">{admin ? 'Kelas nonaktif tetap menyimpan riwayat dan tidak muncul pada pilihan input baru.' : 'Kelas yang ditugaskan kepada Anda.'}</p></div>
    {#if admin}<button class="primary records-add" type="button" disabled={busy} onclick={event => openDrawer(null, event)}><Plus size={18} aria-hidden="true" />Tambah kelas</button>{/if}
  </div>

  {#if classes.length}
    <div class="records-toolbar">
      <div class="records-search"><Search size={18} aria-hidden="true" /><input type="search" aria-label="Cari kelas" placeholder="Cari nama kelas" bind:value={query} /></div>
      {#if admin || counts.nonaktif}<div class="records-filter" role="group" aria-label="Filter status kelas">
        {#each [['aktif', `Aktif (${counts.aktif})`], ['nonaktif', `Nonaktif (${counts.nonaktif})`], ['semua', `Semua (${classes.length})`]] as [value, label]}
          <button type="button" aria-pressed={status === value} onclick={() => { status = value as typeof status; }}>{label}</button>
        {/each}
      </div>{/if}
    </div>
  {/if}

  <p class="records-feedback" class:failed bind:this={feedback} tabindex="-1" role={failed ? 'alert' : 'status'} aria-live="polite">{message}</p>

  {#if !classes.length}
    <div class="workspace-empty"><School size={28} aria-hidden="true" /><h3>Belum ada kelas{admin ? '' : ' dalam cakupan akses Anda'}</h3><p>{admin ? 'Gunakan tombol Tambah kelas untuk memulai.' : 'Hubungi pengelola untuk memeriksa penugasan kelas Anda.'}</p></div>
  {:else if !visible.length}
    <p class="records-none">Tidak ada kelas yang cocok dengan pencarian atau filter.</p>
  {:else}
    <ul class="records-rows" aria-label="Daftar kelas">
      {#each visible as cls (cls.id)}
        <li class="record-row" class:inactive={!cls.active}>
          <School size={20} aria-hidden="true" />
          <span class="record-main"><span class="record-name">{cls.name}</span></span>
          {#if !cls.active && status !== 'nonaktif'}<span class="record-state off">Nonaktif</span>{:else}<span aria-hidden="true"></span>{/if}
          {#if admin}
            <span class="record-actions">
              <button type="button" class="outline" disabled={busy} onclick={event => openDrawer(cls, event)} aria-label={`Ubah kelas ${cls.name}`}><Pencil size={16} aria-hidden="true" /><span>Ubah</span></button>
              <button type="button" class="outline" disabled={busy} onclick={() => toggleActive(cls)} aria-label={`${cls.active ? 'Nonaktifkan' : 'Aktifkan'} kelas ${cls.name}`}><Power size={16} aria-hidden="true" /><span>{cls.active ? 'Nonaktifkan' : 'Aktifkan'}</span></button>
              <button type="button" class="outline danger-text" disabled={busy} onclick={() => remove(cls)} aria-label={`Hapus kelas ${cls.name}`}><Trash2 size={16} aria-hidden="true" /><span>Hapus</span></button>
            </span>
          {:else if onopen}
            <span class="record-actions">
              <a class="outline" href="#pembelajaran" onclick={event => onopen(cls.id, 'pembelajaran', event)} aria-label={`Pembelajaran ${cls.name}`}>Pembelajaran</a>
              <a class="outline" href="#laporan-kelas" onclick={event => onopen(cls.id, 'laporan', event)} aria-label={`Laporan ${cls.name}`}>Laporan</a>
              <a class="outline" href="#rapor-semester" onclick={event => onopen(cls.id, 'rapor', event)} aria-label={`Rapor ${cls.name}`}>Rapor</a>
            </span>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>

<RecordDrawer bind:this={drawer} id="class-form" title={editing ? 'Ubah kelas' : 'Tambah kelas'} {busy} {dirty} error={formError}
  submitLabel={editing ? 'Simpan perubahan' : 'Simpan kelas'} onsubmit={save} onrequestclose={requestClose}>
  <label>Nama kelas<input bind:value={name} name="name" maxlength="100" required autocomplete="off" aria-invalid={!!formError} aria-describedby={formError ? 'class-form-error' : undefined} disabled={busy} /></label>
  {#if editing}<p class="drawer-note">Nama baru tampil pada laporan berjalan. Rapor yang sudah disahkan tetap memakai nama saat pengesahan.</p>{/if}
</RecordDrawer>
