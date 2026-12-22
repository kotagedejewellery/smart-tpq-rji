<script lang="ts">
  import { tick } from 'svelte';
  import Plus from '@lucide/svelte/icons/plus';
  import Search from '@lucide/svelte/icons/search';
  import School from '@lucide/svelte/icons/school';
  import Layers from '@lucide/svelte/icons/layers';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Power from '@lucide/svelte/icons/power';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import Upload from '@lucide/svelte/icons/upload';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import RecordDrawer from './RecordDrawer.svelte';
  import ClassRoster from './ClassRoster.svelte';
  import PlacementImport from './PlacementImport.svelte';
  import PromotionWizard from './PromotionWizard.svelte';
  import TrendingUp from '@lucide/svelte/icons/trending-up';
  import { sendJson, type Ask, type RequestFn } from './record-workspace';
  import { classJilidLabel, classJilidOptions } from './class-jilid';
  import { cohortColors, cohortStyle } from './schedule-colors';

  type Class = { id: string; name: string; active: boolean; cohortId?: string | null; cohortName?: string | null; jilid?: string | null; studentCount?: number; teachers?: string[];
    teacherOptions?: { id: string; name: string }[]; homeroomTeacherId?: string | null; homeroomName?: string | null };
  type Cohort = { id: string; name: string; classCount: number; color?: string | null };
  // Kelas is one drill-down: angkatan -> classes in it -> the class roster. `route` is the hash after "#kelas/":
  // "", "angkatan/<id>" ("angkatan/tanpa" = classes outside any angkatan), "kelas/<id>" or "kenaikan" (admin). Teachers start at their classes.
  let { classes, students = [], periods = [], admin, route, request, confirm, confirmDiscard, onchange, onsaved, onopen, ondetail }: {
    classes: Class[]; admin: boolean; route: string;
    // Every student the admin can see (current or last class), for adding students from the class roster.
    students?: { id: string; nis: string; name: string; active: boolean; inactiveReason: 'lulus' | 'keluar' | null; inactiveOn: string | null; classId: string | null; className: string | null }[];
    periods?: { id: string; schoolYear: string; semester: number; startsOn: string; endsOn: string }[];
    onopen?: (classId: string, view: 'pembelajaran' | 'laporan' | 'rapor', event: MouseEvent) => void;
    ondetail: (student: any, tab: 'biodata' | 'riwayat', trigger: EventTarget | null) => void;
    request: RequestFn;
    confirm: Ask; confirmDiscard: (message: string) => Promise<boolean>;
    onchange: (dirty: boolean, busy: boolean) => void; onsaved: () => Promise<void>;
  } = $props();

  const UNASSIGNED = 'tanpa';
  const level = $derived.by(() => {
    const [kind, id] = route.split('/');
    if (kind === 'kelas' && id) return { kind: 'class' as const, id: decodeURIComponent(id) };
    if (admin && kind === 'angkatan' && id) return { kind: 'cohort' as const, id: decodeURIComponent(id) };
    if (admin && kind === 'kenaikan') return { kind: 'promotion' as const, id: '' };
    return { kind: 'top' as const, id: '' };
  });

  let cohorts = $state<Cohort[]>([]), cohortError = $state('');
  let query = $state(''), status = $state<'semua' | 'aktif' | 'nonaktif'>('aktif');
  let busy = $state(false), message = $state(''), failed = $state(false), feedback = $state<HTMLElement>();
  let drawer = $state<RecordDrawer>(), editing = $state<Class | null>(null), open = $state(false), formError = $state('');
  let form = $state({ name: '', cohortId: '', jilid: '', homeroomTeacherId: '' }), initial = $state('');
  let cohortDrawer = $state<RecordDrawer>(), cohortEditing = $state<Cohort | null>(null), cohortOpen = $state(false), cohortName = $state(''), cohortColor = $state(''), cohortError2 = $state('');
  // A new angkatan starts with the first color no other angkatan uses yet.
  const cohortColorDefault = $derived(Object.keys(cohortColors).find(key => !cohorts.some(c => c.color === key)) ?? '');
  const cohortChanged = $derived(cohortOpen && (cohortName.trim() !== (cohortEditing?.name ?? '') || cohortColor !== (cohortEditing ? cohortEditing.color ?? '' : cohortColorDefault)));
  let roster = $state<ClassRoster>(), importer = $state<PlacementImport>();
  let childDirty = $state({ roster: false, import: false, promotion: false }), childBusy = $state({ roster: false, import: false, promotion: false });
  const dirty = $derived((open && JSON.stringify(form) !== initial) || cohortChanged || childDirty.roster || childDirty.import || childDirty.promotion);
  $effect(() => onchange(dirty, busy || childBusy.roster || childBusy.import || childBusy.promotion));

  const cohortOf = (cls: Class) => cls.cohortId ?? null;
  const currentCohort = $derived(level.kind === 'cohort' ? cohorts.find(c => c.id === level.id) ?? null : null);
  const scoped = $derived(level.kind === 'cohort' ? classes.filter(c => (level.id === UNASSIGNED ? !cohortOf(c) : cohortOf(c) === level.id)) : classes);
  const counts = $derived({ aktif: scoped.filter(c => c.active).length, nonaktif: scoped.filter(c => !c.active).length });
  const visible = $derived(scoped.filter(c => (status === 'semua' || (status === 'aktif') === c.active)
    && c.name.toLocaleLowerCase('id').includes(query.trim().toLocaleLowerCase('id'))));
  const unassigned = $derived(classes.filter(c => !cohortOf(c)));
  const cohortStudents = (id: string) => classes.filter(c => cohortOf(c) === id).reduce((n, c) => n + (c.studentCount ?? 0), 0);
  const rosterClass = $derived(level.kind === 'class' ? classes.find(c => c.id === level.id) : undefined);
  const crumbCohort = $derived(level.kind === 'class' ? (rosterClass ? { id: cohortOf(rosterClass) ?? UNASSIGNED, name: rosterClass.cohortName ?? 'Belum masuk angkatan' } : null)
    : level.kind === 'cohort' ? { id: level.id, name: level.id === UNASSIGNED ? 'Belum masuk angkatan' : currentCohort?.name ?? 'Angkatan' } : null);
  const classMeta = (cls: Class) => [cls.cohortName && level.kind !== 'cohort' ? cls.cohortName : '', classJilidLabel(cls.jilid),
    cls.teachers?.length ? `Pengajar ${cls.teachers.join(', ')}` : 'Belum ada pengajar', cls.homeroomName ? `Wali kelas ${cls.homeroomName}` : cls.teachers?.length ? 'Wali kelas belum dipilih' : '', `${cls.studentCount ?? 0} santri`].filter(Boolean).join(' · ');

  let cohortsLoaded = false;
  $effect(() => { if (admin && !cohortsLoaded) { cohortsLoaded = true; void loadCohorts(); } });
  async function loadCohorts() {
    try { cohorts = await (await request('/api/cohorts')).json(); cohortError = ''; }
    catch (error) { cohortError = error instanceof Error ? error.message : 'Daftar angkatan belum dapat dimuat.'; }
  }
  // A new level starts with fresh filters and the previous result message cleared.
  let shown = '';
  $effect(() => { const key = `${level.kind}/${level.id}`; if (key !== shown) { shown = key; query = ''; status = 'aktif'; message = ''; } });

  export function discardChanges() { closeDrawer(); closeCohortDrawer(); roster?.discardChanges(); importer?.discardChanges(); }

  async function openDrawer(cls: Class | null, event: Event) {
    editing = cls; formError = '';
    form = { name: cls?.name ?? '', cohortId: cls ? cohortOf(cls) ?? '' : level.kind === 'cohort' && level.id !== UNASSIGNED ? level.id : '', jilid: cls?.jilid ?? '', homeroomTeacherId: cls?.homeroomTeacherId ?? '' };
    initial = JSON.stringify(form); open = true;
    await drawer?.open(event.currentTarget);
  }
  function closeDrawer() { open = false; editing = null; formError = ''; drawer?.close(); }
  async function requestClose() {
    if (busy) return;
    if (dirty && open && !await confirmDiscard('Isian kelas belum disimpan. Tutup formulir dan abaikan isian?')) return;
    closeDrawer();
  }
  async function openCohortDrawer(cohort: Cohort | null, event: Event) {
    cohortEditing = cohort; cohortName = cohort?.name ?? ''; cohortColor = cohort ? cohort.color ?? '' : cohortColorDefault; cohortError2 = ''; cohortOpen = true;
    await cohortDrawer?.open(event.currentTarget);
  }
  function closeCohortDrawer() { cohortOpen = false; cohortEditing = null; cohortName = ''; cohortError2 = ''; cohortDrawer?.close(); }
  async function requestCohortClose() {
    if (busy) return;
    if (cohortChanged && !await confirmDiscard('Isian angkatan belum disimpan. Tutup formulir dan abaikan isian?')) return;
    closeCohortDrawer();
  }

  const send = (url: string, method: string, body: Record<string, unknown> = {}) => sendJson(request, url, method, body);
  // Announce the result only after the list reflects it, so the message never describes a stale list.
  async function done(text: string, withCohorts = false) {
    failed = false; message = '';
    try { await Promise.all([onsaved(), withCohorts || admin ? loadCohorts() : Promise.resolve()]); message = text; } catch { message = `${text} Daftar belum dapat dimuat ulang; muat ulang halaman.`; }
  }
  // Row buttons are disabled (or removed) while a row action runs, so move focus to the result instead.
  async function focusFeedback() { await tick(); feedback?.focus(); }

  async function save() {
    const value = form.name.trim();
    if (!value) { formError = 'Isi nama kelas.'; drawer?.focusFirstInvalid(); return; }
    if (editing && JSON.stringify(form) === initial) { closeDrawer(); return; }
    busy = true; formError = '';
    try {
      const body: Record<string, unknown> = { name: value, cohortId: form.cohortId || null, jilid: form.jilid || null };
      if (editing) body.homeroomTeacherId = form.homeroomTeacherId || null;
      if (editing) {
        // Send only what changed so a concurrent status change is not overwritten.
        const was = JSON.parse(initial);
        const changes = Object.fromEntries(Object.entries(body).filter(([key, v]) => (v ?? '') !== (was[key] ?? '')));
        await send(`/api/classes/${encodeURIComponent(editing.id)}`, 'PATCH', changes);
      } else await send('/api/classes', 'POST', body);
      const text = editing ? (value !== editing.name ? `Kelas “${editing.name}” diubah menjadi “${value}”.` : `Kelas “${value}” diperbarui.`) : `Kelas “${value}” berhasil dibuat.`;
      if (!editing) { status = 'aktif'; query = ''; }
      busy = false; closeDrawer(); await done(text);
    } catch (error) { formError = error instanceof Error ? error.message : 'Kelas belum dapat disimpan.'; drawer?.focusFirstInvalid(); }
    finally { busy = false; }
  }

  async function saveCohort() {
    const value = cohortName.trim();
    if (!value) { cohortError2 = 'Isi nama angkatan.'; cohortDrawer?.focusFirstInvalid(); return; }
    if (cohortEditing && !cohortChanged) { closeCohortDrawer(); return; }
    busy = true; cohortError2 = '';
    try {
      const body = { name: value, color: cohortColor || null };
      if (cohortEditing) await send(`/api/cohorts/${encodeURIComponent(cohortEditing.id)}`, 'PATCH', body);
      else await send('/api/cohorts', 'POST', body);
      const text = !cohortEditing ? `Angkatan “${value}” berhasil dibuat.` : value !== cohortEditing.name ? `Angkatan “${cohortEditing.name}” diubah menjadi “${value}”.` : `Angkatan “${value}” diperbarui.`;
      busy = false; closeCohortDrawer(); await done(text, true);
    } catch (error) { cohortError2 = error instanceof Error ? error.message : 'Angkatan belum dapat disimpan.'; cohortDrawer?.focusFirstInvalid(); }
    finally { busy = false; }
  }

  async function removeCohort(cohort: Cohort) {
    if (busy) return;
    if (!await confirm({ title: 'Hapus angkatan?', message: `Angkatan “${cohort.name}” akan dihapus. Hanya angkatan tanpa kelas yang dapat dihapus.`, confirm: 'Hapus angkatan', danger: true })) return;
    busy = true;
    try { await send(`/api/cohorts/${encodeURIComponent(cohort.id)}`, 'DELETE', {}); await done(`Angkatan “${cohort.name}” dihapus.`, true); }
    catch (error) { failed = true; message = error instanceof Error ? error.message : 'Angkatan belum dapat dihapus.'; }
    finally { busy = false; await focusFeedback(); }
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
  const classHref = (cls: Class) => `#kelas/kelas/${encodeURIComponent(cls.id)}`;
</script>

{#if level.kind !== 'top'}
  <nav class="class-crumbs" aria-label="Lokasi kelas">
    <ol>
      <li><a href="#kelas">Kelas</a></li>
      {#if admin && crumbCohort}<li><ChevronRight size={14} aria-hidden="true" />{#if level.kind === 'class'}<a href={`#kelas/angkatan/${encodeURIComponent(crumbCohort.id)}`}>{crumbCohort.name}</a>{:else}<span aria-current="page">{crumbCohort.name}</span>{/if}</li>{/if}
      {#if level.kind === 'class'}<li><ChevronRight size={14} aria-hidden="true" /><span aria-current="page">{rosterClass?.name ?? 'Kelas'}</span></li>{/if}
      {#if level.kind === 'promotion'}<li><ChevronRight size={14} aria-hidden="true" /><span aria-current="page">Kenaikan kelas</span></li>{/if}
    </ol>
  </nav>
{/if}

{#if level.kind === 'class'}
  <ClassRoster bind:this={roster} classId={level.id} {classes} {students} {admin} {request} {confirm} {confirmDiscard} {onsaved} {ondetail} {onopen}
    onchange={(d, b) => { childDirty.roster = d; childBusy.roster = b; }} />
{:else if level.kind === 'promotion'}
  <PromotionWizard {periods} {request} {confirm} {onsaved} onchange={(d, b) => { childDirty.promotion = d; childBusy.promotion = b; }} />
{:else}
<section class="panel" aria-labelledby="class-list-title">
  <div class="records-head">
    {#if level.kind === 'top' && admin}
      <div><h2 id="class-list-title">Angkatan</h2><p class="muted">Pilih angkatan untuk melihat kelasnya, lalu pilih kelas untuk melihat santri dan memindahkan santri ke kelas yang sesuai.</p></div>
    {:else if level.kind === 'cohort'}
      <div><h2 id="class-list-title">{crumbCohort?.name}</h2><p class="muted">{level.id === UNASSIGNED ? 'Kelas yang belum dimasukkan ke angkatan. Ubah kelas untuk memilih angkatannya.' : 'Kelas nonaktif tetap menyimpan riwayat dan tidak muncul pada pilihan input baru.'}</p></div>
    {:else}
      <div><h2 id="class-list-title">Daftar kelas</h2><p class="muted">Kelas yang ditugaskan kepada Anda. Pilih kelas untuk melihat daftar santrinya.</p></div>
    {/if}
    {#if admin}<div class="records-head-actions">
      {#if level.kind === 'top'}
        <a class="outline" href="#kelas/kenaikan"><TrendingUp size={18} aria-hidden="true" />Kenaikan kelas</a>
        <button class="outline" type="button" disabled={busy} onclick={event => importer?.open(event.currentTarget)}><Upload size={18} aria-hidden="true" />Impor penempatan</button>
        <button class="outline records-add-secondary" type="button" disabled={busy} onclick={event => openCohortDrawer(null, event)}><Layers size={18} aria-hidden="true" />Tambah angkatan</button>
      {:else if currentCohort}
        <button class="outline" type="button" disabled={busy} onclick={event => openCohortDrawer(currentCohort, event)}><Pencil size={16} aria-hidden="true" />Ubah angkatan</button>
      {/if}
      <button class="primary records-add" type="button" disabled={busy} onclick={event => openDrawer(null, event)}><Plus size={18} aria-hidden="true" />Tambah kelas</button>
    </div>{/if}
  </div>

  <p class="records-feedback" class:failed bind:this={feedback} tabindex="-1" role={failed ? 'alert' : 'status'} aria-live="polite">{message}</p>

  {#if level.kind === 'top' && admin}
    {#if cohortError}<div class="workspace-empty"><h3>Daftar angkatan belum dapat dimuat</h3><p>{cohortError}</p><button type="button" class="outline" onclick={loadCohorts}>Coba lagi</button></div>
    {:else if !cohorts.length && !classes.length}
      <div class="workspace-empty"><Layers size={28} aria-hidden="true" /><h3>Belum ada angkatan dan kelas</h3><p>Buat angkatan, lalu tambahkan kelas di dalamnya.</p></div>
    {:else}
      <ul class="records-rows" aria-label="Daftar angkatan">
        {#each cohorts as cohort (cohort.id)}
          <li class="record-row">
            <span class="cohort-icon" style={cohortStyle(cohort.color)}><Layers size={20} aria-hidden="true" /></span>
            <span class="record-main"><a class="record-name record-link" href={`#kelas/angkatan/${encodeURIComponent(cohort.id)}`}>{cohort.name}</a><span class="record-meta">{cohort.classCount} kelas · {cohortStudents(cohort.id)} santri{cohort.color && cohort.color in cohortColors ? ` · Warna ${cohortColors[cohort.color as keyof typeof cohortColors].label.toLowerCase()}` : ''}</span></span>
            <span aria-hidden="true"></span>
            <span class="record-actions">
              <a class="outline" href={`#kelas/angkatan/${encodeURIComponent(cohort.id)}`} aria-label={`Buka ${cohort.name}`}>Buka</a>
              <button type="button" class="outline" disabled={busy} onclick={event => openCohortDrawer(cohort, event)} aria-label={`Ubah angkatan ${cohort.name}`}><Pencil size={16} aria-hidden="true" /><span>Ubah</span></button>
              {#if !cohort.classCount}<button type="button" class="outline danger-text" disabled={busy} onclick={() => removeCohort(cohort)} aria-label={`Hapus angkatan ${cohort.name}`}><Trash2 size={16} aria-hidden="true" /><span>Hapus</span></button>{/if}
            </span>
          </li>
        {/each}
        {#if unassigned.length}
          <li class="record-row">
            <School size={20} aria-hidden="true" />
            <span class="record-main"><a class="record-name record-link" href={`#kelas/angkatan/${UNASSIGNED}`}>Belum masuk angkatan</a><span class="record-meta">{unassigned.length} kelas · {unassigned.reduce((n, c) => n + (c.studentCount ?? 0), 0)} santri</span></span>
            <span class="record-state warn">Perlu diatur</span>
            <span class="record-actions"><a class="outline" href={`#kelas/angkatan/${UNASSIGNED}`} aria-label="Buka kelas yang belum masuk angkatan">Buka</a></span>
          </li>
        {/if}
      </ul>
    {/if}
  {:else}
    {#if scoped.length}
      <div class="records-toolbar">
        <div class="records-search"><Search size={18} aria-hidden="true" /><input type="search" aria-label="Cari kelas" placeholder="Cari nama kelas" bind:value={query} /></div>
        {#if admin || counts.nonaktif}<div class="records-filter" role="group" aria-label="Filter status kelas">
          {#each [['aktif', `Aktif (${counts.aktif})`], ['nonaktif', `Nonaktif (${counts.nonaktif})`], ['semua', `Semua (${scoped.length})`]] as [value, label]}
            <button type="button" aria-pressed={status === value} onclick={() => { status = value as typeof status; }}>{label}</button>
          {/each}
        </div>{/if}
      </div>
    {/if}
    {#if !scoped.length}
      <div class="workspace-empty"><School size={28} aria-hidden="true" /><h3>Belum ada kelas{admin ? '' : ' dalam cakupan akses Anda'}</h3><p>{admin ? 'Gunakan tombol Tambah kelas untuk memulai.' : 'Hubungi pengelola untuk memeriksa penugasan kelas Anda.'}</p></div>
    {:else if !visible.length}
      <p class="records-none">Tidak ada kelas yang cocok dengan pencarian atau filter.</p>
    {:else}
      <ul class="records-rows" aria-label="Daftar kelas">
        {#each visible as cls (cls.id)}
          <li class="record-row" class:inactive={!cls.active}>
            <School size={20} aria-hidden="true" />
            <span class="record-main"><a class="record-name record-link" href={classHref(cls)}>{cls.name}</a><span class="record-meta">{classMeta(cls)}</span></span>
            {#if !cls.active && status !== 'nonaktif'}<span class="record-state off">Nonaktif</span>{:else}<span aria-hidden="true"></span>{/if}
            {#if admin}
              <span class="record-actions">
                <a class="outline" href={classHref(cls)} aria-label={`Lihat santri ${cls.name}`}>Santri</a>
                <button type="button" class="outline" disabled={busy} onclick={event => openDrawer(cls, event)} aria-label={`Ubah kelas ${cls.name}`}><Pencil size={16} aria-hidden="true" /><span>Ubah</span></button>
                <button type="button" class="outline" disabled={busy} onclick={() => toggleActive(cls)} aria-label={`${cls.active ? 'Nonaktifkan' : 'Aktifkan'} kelas ${cls.name}`}><Power size={16} aria-hidden="true" /><span>{cls.active ? 'Nonaktifkan' : 'Aktifkan'}</span></button>
                <button type="button" class="outline danger-text" disabled={busy} onclick={() => remove(cls)} aria-label={`Hapus kelas ${cls.name}`}><Trash2 size={16} aria-hidden="true" /><span>Hapus</span></button>
              </span>
            {:else if onopen}
              <span class="record-actions">
                <a class="outline" href={classHref(cls)} aria-label={`Lihat santri ${cls.name}`}>Santri</a>
                <a class="outline" href="#pembelajaran" onclick={event => onopen(cls.id, 'pembelajaran', event)} aria-label={`Pembelajaran ${cls.name}`}>Pembelajaran</a>
                <a class="outline" href="#laporan-kelas" onclick={event => onopen(cls.id, 'laporan', event)} aria-label={`Laporan ${cls.name}`}>Laporan</a>
                <a class="outline" href="#rapor-semester" onclick={event => onopen(cls.id, 'rapor', event)} aria-label={`Rapor ${cls.name}`}>Rapor</a>
              </span>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  {/if}
</section>
{/if}

<RecordDrawer bind:this={drawer} id="class-form" title={editing ? 'Ubah kelas' : 'Tambah kelas'} {busy} dirty={open && JSON.stringify(form) !== initial} error={formError}
  submitLabel={editing ? 'Simpan perubahan' : 'Simpan kelas'} onsubmit={save} onrequestclose={requestClose}>
  <div class="drawer-fields">
    <label class="wide">Nama kelas<input bind:value={form.name} name="name" maxlength="100" required autocomplete="off" placeholder="Misalnya 1A" aria-invalid={!!formError && !form.name.trim()} aria-describedby={formError ? 'class-form-error' : undefined} disabled={busy} /></label>
    {#if admin}
      <label>Angkatan<select bind:value={form.cohortId} disabled={busy}><option value="">Belum masuk angkatan</option>{#each cohorts as cohort (cohort.id)}<option value={cohort.id}>{cohort.name}</option>{/each}</select></label>
      <label>Jilid kelas<select bind:value={form.jilid} disabled={busy}><option value="">Belum ditentukan</option>{#each classJilidOptions as option}<option value={option}>{classJilidLabel(option)}</option>{/each}</select></label>
      {#if editing}
        <label class="wide">Wali kelas<select bind:value={form.homeroomTeacherId} disabled={busy || !editing.teacherOptions?.length} aria-describedby="class-homeroom-hint"><option value="">Belum dipilih</option>{#each editing.teacherOptions ?? [] as teacher (teacher.id)}<option value={teacher.id}>{teacher.name}</option>{/each}</select></label>
        <p id="class-homeroom-hint" class="drawer-note wide">{editing.teacherOptions?.length ? 'Dipilih dari pengajar kelas ini. Namanya tercetak pada rapor yang disahkan setelah ini.' : 'Tugaskan pengajar ke kelas ini di menu Guru terlebih dahulu.'}</p>
      {/if}
    {/if}
  </div>
  {#if editing}<p class="drawer-note">Nama baru tampil pada laporan berjalan. Rapor yang sudah disahkan tetap memakai nama saat pengesahan.</p>{/if}
</RecordDrawer>

<RecordDrawer bind:this={cohortDrawer} id="cohort-form" title={cohortEditing ? 'Ubah angkatan' : 'Tambah angkatan'} {busy} dirty={cohortChanged} error={cohortError2}
  submitLabel={cohortEditing ? 'Simpan perubahan' : 'Simpan angkatan'} onsubmit={saveCohort} onrequestclose={requestCohortClose}>
  <label>Nama angkatan<input bind:value={cohortName} maxlength="100" required autocomplete="off" placeholder="Misalnya Angkatan 1" aria-invalid={!!cohortError2} disabled={busy} /></label>
  <label>Warna pada jadwal KBM<select bind:value={cohortColor} disabled={busy}><option value="">Tanpa warna</option>{#each Object.entries(cohortColors) as [key, color] (key)}<option value={key}>{color.label}</option>{/each}</select></label>
</RecordDrawer>

{#if admin}<PlacementImport bind:this={importer} {request} {confirmDiscard} {onsaved} onchange={(d, b) => { childDirty.import = d; childBusy.import = b; }} />{/if}
