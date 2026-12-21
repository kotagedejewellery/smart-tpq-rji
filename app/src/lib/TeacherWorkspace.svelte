<script lang="ts">
  import { tick } from 'svelte';
  import Plus from '@lucide/svelte/icons/plus';
  import Search from '@lucide/svelte/icons/search';
  import UserRound from '@lucide/svelte/icons/user-round';
  import School from '@lucide/svelte/icons/school';
  import X from '@lucide/svelte/icons/x';
  import RecordDrawer from './RecordDrawer.svelte';
  import PasswordField from './PasswordField.svelte';
  import Pagination from './Pagination.svelte';
  import TeacherProfile from './TeacherProfile.svelte';
  import { pageItems } from './pagination';
  import { PASSWORD_MAX, PASSWORD_MIN, passwordLengthValid } from './password-rules';
  import { sendJson, type Ask, type RequestFn } from './record-workspace';
  import { formatDate } from './date-format';
  import { teacherGreeting } from './teacher-profile-fields';

  type TeacherClass = { id: string; name: string; active: boolean; cohortName: string | null };
  type Teacher = { id: string; name: string; email: string; enabled: boolean; gender: string | null; phone: string | null; classes: TeacherClass[] };
  type ClassOption = { id: string; name: string; active?: boolean; cohortId?: string | null; cohortName?: string | null };
  type HistoryItem = { id: string; createdAt: string; action: string; detail: string | null; actorName: string };
  type Mode = 'create' | 'classes';
  type Tab = 'data' | 'riwayat';
  let { classes, request, confirm, confirmDiscard, onchange, onsaved }: {
    classes: ClassOption[]; request: RequestFn; confirm: Ask; confirmDiscard: (message: string) => Promise<boolean>;
    onchange: (dirty: boolean, busy: boolean) => void; onsaved: () => Promise<void>;
  } = $props();

  let teachers = $state<Teacher[]>([]), loading = $state(true), loadError = $state('');
  let query = $state(''), status = $state<'aktif' | 'nonaktif' | 'semua'>('aktif'), page = $state(0);
  let busy = $state(false), message = $state(''), failed = $state(false), feedback = $state<HTMLElement>();
  let drawer = $state<RecordDrawer>(), mode = $state<Mode>('create'), target = $state<Teacher | null>(null), open = $state(false), formError = $state('');
  let form = $state({ name: '', email: '', password: '', classIds: [] as string[] }), initial = $state(''), opening = $state(0);
  let profileDirty = $state(false), profileBusy = $state(false), profileView = $state<TeacherProfile>();
  const dirty = $derived(open && JSON.stringify(form) !== initial);
  $effect(() => onchange(dirty || profileDirty, busy || profileBusy));
  $effect(() => { void query; void status; page = 0; });

  let detailDialog = $state<HTMLDialogElement>(), detail = $state<Teacher | null>(null), tab = $state<Tab>('data'), opener: HTMLElement | null = null;
  let history = $state<HistoryItem[]>([]), historyLoading = $state(false), historyError = $state(''), historyFor = '';

  const counts = $derived({ aktif: teachers.filter(t => t.enabled).length, nonaktif: teachers.filter(t => !t.enabled).length, semua: teachers.length });
  const visible = $derived.by(() => {
    const text = query.trim().toLocaleLowerCase('id');
    return teachers.filter(t => (status === 'semua' || t.enabled === (status === 'aktif'))
      && (!text || t.name.toLocaleLowerCase('id').includes(text) || t.email.toLowerCase().includes(text) || t.classes.some(c => c.name.toLocaleLowerCase('id').includes(text))));
  });
  // Assignable classes grouped by angkatan; an inactive class stays listed only while the teacher already teaches it.
  const classGroups = $derived.by(() => {
    const keep = new Set(target?.classes.map(c => c.id) ?? []);
    const groups = new Map<string, ClassOption[]>();
    for (const cls of classes.filter(c => c.active !== false || keep.has(c.id))) {
      const key = cls.cohortName ?? 'Belum masuk angkatan';
      groups.set(key, [...(groups.get(key) ?? []), cls]);
    }
    return [...groups.entries()].sort(([a], [b]) => (a === 'Belum masuk angkatan' ? 1 : b === 'Belum masuk angkatan' ? -1 : a.localeCompare(b, 'id', { numeric: true })))
      .map(([name, list]) => ({ name, classes: list.sort((x, y) => x.name.localeCompare(y.name, 'id', { numeric: true })) }));
  });

  export function discardChanges() { closeDrawer(); profileView?.discardChanges(); }
  export async function load() {
    loading = true; loadError = '';
    try { teachers = await (await request('/api/teachers')).json(); }
    catch (error) { loadError = error instanceof Error ? error.message : 'Daftar guru tidak dapat dimuat.'; }
    finally { loading = false; }
  }

  const displayName = (t: Teacher) => [teacherGreeting(t.gender), t.name].filter(Boolean).join(' ');
  function classSummary(t: Teacher) {
    if (!t.classes.length) return 'Belum mengampu kelas';
    const shown = t.classes.slice(0, 6).map(c => c.name).join(', ');
    return `${t.classes.length} kelas: ${shown}${t.classes.length > 6 ? `, dan ${t.classes.length - 6} lainnya` : ''}`;
  }

  async function openDrawer(next: Mode, teacher: Teacher | null, event: Event) {
    mode = next; target = teacher; formError = '';
    form = { name: '', email: '', password: '', classIds: teacher ? teacher.classes.map(c => c.id) : [] };
    initial = JSON.stringify(form); open = true; opening++;
    await tick(); await drawer?.open(event.currentTarget);
  }
  function closeDrawer() { open = false; target = null; formError = ''; drawer?.close(); }
  async function requestClose() {
    if (busy) return;
    if (dirty && !await confirmDiscard('Isian belum disimpan. Tutup formulir dan abaikan isian?')) return;
    closeDrawer();
  }
  function toggleClass(id: string) { form.classIds = form.classIds.includes(id) ? form.classIds.filter(c => c !== id) : [...form.classIds, id]; }

  async function save() {
    if (mode === 'create') {
      formError = !form.name.trim() || !form.email.trim() ? 'Lengkapi nama dan email.' : !passwordLengthValid(form.password) ? `Kata sandi harus ${PASSWORD_MIN} sampai ${PASSWORD_MAX} karakter.` : '';
      if (formError) { drawer?.focusFirstInvalid(); return; }
    }
    const teacher = target;
    if (mode === 'classes' && teacher) {
      const removed = teacher.classes.filter(c => !form.classIds.includes(c.id));
      if (removed.length && !await confirm({ title: 'Ubah kelas diampu?', message: `${teacher.name} tidak lagi mengampu ${removed.map(c => c.name).join(', ')} dan tidak dapat mengisi pembelajaran kelas tersebut. Riwayat yang sudah dicatat tetap tersimpan.`, confirm: 'Simpan kelas diampu', danger: true })) return;
    }
    busy = true;
    try {
      let text: string;
      if (mode === 'create') {
        await sendJson(request, '/api/teachers', 'POST', { name: form.name.trim(), email: form.email.trim(), password: form.password, classIds: form.classIds });
        text = `Guru ${form.name.trim()} berhasil ditambahkan${form.classIds.length ? ` dengan ${form.classIds.length} kelas diampu` : ''}.`; query = ''; status = 'aktif';
      } else {
        await sendJson(request, `/api/teachers/${encodeURIComponent(teacher!.id)}/classes`, 'PUT', { classIds: form.classIds });
        text = `Kelas diampu ${teacher!.name} diperbarui.`;
      }
      busy = false; closeDrawer(); await reportSaved(text);
    } catch (error) { formError = error instanceof Error ? error.message : 'Data belum dapat disimpan.'; drawer?.focusFirstInvalid(); }
    finally { busy = false; }
  }
  // Announce the result only after the lists reflect it; classes elsewhere show their teachers too.
  async function reportSaved(text: string) {
    failed = false; message = '';
    try { await Promise.all([load(), onsaved()]); message = text; }
    catch { message = `${text} Daftar belum dapat dimuat ulang; muat ulang halaman.`; }
    await tick(); feedback?.focus();
  }

  async function openDetail(teacher: Teacher, next: Tab, event: Event) {
    opener = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    detail = teacher; history = []; historyFor = ''; historyError = '';
    if (!detailDialog?.open) detailDialog?.showModal();
    await selectTab(next);
  }
  async function closeDetail() {
    if (profileBusy) return;
    if (profileDirty && !await confirmDiscard('Data diri belum disimpan. Tutup dan abaikan isian?')) return;
    profileView?.discardChanges(); detailDialog?.close();
  }
  function detailClosed() {
    profileView?.discardChanges(); detail = null;
    const back = opener; void tick().then(() => { if (back?.isConnected) back.focus(); });
  }
  async function selectTab(next: Tab) {
    tab = next;
    if (next === 'riwayat' && detail && historyFor !== detail.id) {
      historyFor = detail.id; historyLoading = true; historyError = '';
      try { history = await (await request(`/api/teachers/${encodeURIComponent(detail.id)}/history`)).json(); }
      catch (error) { historyError = error instanceof Error ? error.message : 'Riwayat tidak dapat dimuat.'; historyFor = ''; }
      finally { historyLoading = false; }
    }
  }
  function tabKey(event: KeyboardEvent) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const next: Tab = tab === 'data' ? 'riwayat' : 'data';
    void selectTab(next).then(() => detailDialog?.querySelector<HTMLElement>(`#teacher-tab-${next}`)?.focus());
  }
  const localDay = (iso: string) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const historyLabels: Record<string, string> = { account_created: 'Akun dibuat', teacher_assigned: 'Mulai mengampu kelas', teacher_unassigned: 'Berhenti mengampu kelas', teacher_profile_updated: 'Data diri diubah', account_enabled: 'Akun diaktifkan', account_disabled: 'Akun dinonaktifkan', password_reset: 'Kata sandi diatur ulang', account_updated: 'Nama atau email diubah' };
</script>

<section class="panel" aria-labelledby="teacher-list-title">
  <div class="records-head">
    <div><h2 id="teacher-list-title">Daftar guru</h2><p class="muted">Guru mengisi pembelajaran dan rapor kelas yang diampunya, dan tercatat sebagai pengajar di menu Kelas. Wali kelas dipilih per kelas di menu Kelas.</p></div>
    <button class="primary records-add" type="button" disabled={busy || loading} onclick={event => openDrawer('create', null, event)}><Plus size={18} aria-hidden="true" />Tambah guru</button>
  </div>
  {#if loading && !teachers.length}<p role="status">Memuat daftar guru...</p>
  {:else if loadError}<div class="workspace-empty"><h3>Daftar guru belum dapat dimuat</h3><p>{loadError}</p><button type="button" class="outline" onclick={load}>Coba lagi</button></div>
  {:else}
    <div class="records-toolbar">
      <div class="records-search"><Search size={18} aria-hidden="true" /><input type="search" aria-label="Cari guru" placeholder="Cari nama, email, atau kelas" bind:value={query} /></div>
      <div class="records-filter" role="group" aria-label="Filter status guru">
        {#each [['aktif', 'Aktif'], ['nonaktif', 'Nonaktif'], ['semua', 'Semua']] as [value, text]}
          <button type="button" aria-pressed={status === value} onclick={() => { status = value as typeof status; }}>{text} ({counts[value as keyof typeof counts]})</button>
        {/each}
      </div>
    </div>
    <p class="records-feedback" class:failed bind:this={feedback} tabindex="-1" role={failed ? 'alert' : 'status'} aria-live="polite">{message}</p>
    {#if !teachers.length}
      <div class="workspace-empty"><UserRound size={28} aria-hidden="true" /><h3>Belum ada guru</h3><p>Tambahkan guru beserta kelas yang diampunya.</p></div>
    {:else if !visible.length}
      <p class="records-none">Tidak ada guru yang cocok dengan pencarian atau filter.</p>
    {:else}
      <ul class="records-rows" aria-label="Daftar guru">
        {#each pageItems(visible, page) as teacher (teacher.id)}
          <li class="record-row" class:inactive={!teacher.enabled}>
            <UserRound size={20} aria-hidden="true" />
            <span class="record-main"><span class="record-name">{displayName(teacher)}</span><span class="record-meta">{classSummary(teacher)}{teacher.phone ? ` · ${teacher.phone}` : ''}</span></span>
            {#if !teacher.enabled}<span class="record-state off">Nonaktif</span>{:else if !teacher.classes.length}<span class="record-state warn">Tanpa kelas</span>{:else}<span aria-hidden="true"></span>{/if}
            <span class="record-actions">
              <button type="button" class="outline" disabled={busy} onclick={event => openDetail(teacher, 'data', event)} aria-label={`Data diri ${teacher.name}`}><UserRound size={16} aria-hidden="true" /><span>Data diri</span></button>
              <button type="button" class="outline" disabled={busy || !teacher.enabled} onclick={event => openDrawer('classes', teacher, event)} aria-label={`Ubah kelas diampu ${teacher.name}`}><School size={16} aria-hidden="true" /><span>Kelas diampu</span></button>
            </span>
          </li>
        {/each}
      </ul>
      <Pagination total={visible.length} bind:page noun="guru" label="Halaman daftar guru" />
    {/if}
    <p class="muted records-footnote">Nama, email masuk, kata sandi, dan status akun guru diatur di menu Akun dan Akses.</p>
  {/if}
</section>

<RecordDrawer bind:this={drawer} id="teacher-form" title={mode === 'create' ? 'Tambah guru' : 'Kelas diampu'} {busy} {dirty} error={formError} submitLabel={mode === 'create' ? 'Simpan guru' : 'Simpan kelas diampu'} onsubmit={save} onrequestclose={requestClose}>
  {#if mode === 'classes' && target}<p class="drawer-note">Kelas yang diampu {displayName(target)}. Untuk kelas yang dicentang, ia menjadi pengajar: mengisi pembelajaran, laporan, dan rapor, serta dapat dipilih sebagai pengajar di Jadwal KBM.</p>{/if}
  {#if mode === 'create'}
    <div class="drawer-fields">
      <label class="wide">Nama lengkap<input bind:value={form.name} maxlength="150" required autocomplete="off" disabled={busy} /></label>
      <label class="wide">Email masuk<input type="email" bind:value={form.email} maxlength="254" required autocomplete="off" disabled={busy} /></label>
      {#key opening}<label class="wide">Kata sandi awal<PasswordField minlength={PASSWORD_MIN} maxlength={PASSWORD_MAX} autocomplete="new-password" required disabled={busy} oninput={event => { form.password = event.currentTarget.value; }} /></label>{/key}
    </div>
  {/if}
  <fieldset class="drawer-group teacher-class-picker">
    <legend>Kelas diampu{mode === 'create' ? ' (opsional)' : ''}</legend>
    {#if !classGroups.length}<p class="muted">Belum ada kelas aktif. Tambahkan kelas di menu Kelas.</p>{/if}
    {#each classGroups as group (group.name)}
      <div class="class-pick-group" role="group" aria-label={group.name}>
        <p class="class-pick-title">{group.name}</p>
        <div class="class-pick-options">
          {#each group.classes as cls (cls.id)}
            <label class="class-pick"><input type="checkbox" checked={form.classIds.includes(cls.id)} disabled={busy} onchange={() => toggleClass(cls.id)} /><span>{cls.name}{cls.active === false ? ' (nonaktif)' : ''}</span></label>
          {/each}
        </div>
      </div>
    {/each}
  </fieldset>
  {#if mode === 'create'}<p class="drawer-note">Kata sandi awal minimal {PASSWORD_MIN} karakter. Guru melengkapi data dirinya setelah masuk, lewat menu Profil saya.</p>{/if}
</RecordDrawer>

<dialog class="record-drawer detail-drawer" bind:this={detailDialog} aria-labelledby="teacher-detail-title" oncancel={event => { event.preventDefault(); void closeDetail(); }} onclose={detailClosed}>
  {#if detail}
    <div class="detail-body">
      <div class="drawer-head">
        <div class="detail-identity">
          <span class="detail-photo placeholder" aria-hidden="true"><UserRound size={32} /></span>
          <div><h2 id="teacher-detail-title">{displayName(detail)}</h2><p class="record-meta">{detail.email}{detail.enabled ? '' : ' · Nonaktif'}</p></div>
        </div>
        <button type="button" class="drawer-close" aria-label="Tutup detail guru" disabled={profileBusy} onclick={closeDetail}><X size={20} aria-hidden="true" /></button>
      </div>
      <div class="detail-tabs" role="tablist" aria-label="Detail guru">
        {#each [['data', 'Data diri'], ['riwayat', 'Riwayat']] as [value, text] (value)}
          <button type="button" role="tab" id={`teacher-tab-${value}`} aria-controls={`teacher-panel-${value}`} aria-selected={tab === value} tabindex={tab === value ? 0 : -1} onclick={() => selectTab(value as Tab)} onkeydown={tabKey}>{text}</button>
        {/each}
      </div>
      <div id="teacher-panel-data" class="detail-panel" role="tabpanel" aria-labelledby="teacher-tab-data" tabindex="-1" hidden={tab !== 'data'}>
        <TeacherProfile bind:this={profileView} teacherId={detail.id} {request} {confirmDiscard} onchange={(d, b) => { profileDirty = d; profileBusy = b; }} onsaved={load} />
      </div>
      <div id="teacher-panel-riwayat" class="detail-panel" role="tabpanel" aria-labelledby="teacher-tab-riwayat" tabindex="-1" hidden={tab !== 'riwayat'}>
        {#if historyLoading}<p role="status">Memuat riwayat...</p>
        {:else if historyError}<p class="drawer-error" role="alert">{historyError} <button type="button" class="outline" onclick={() => selectTab('riwayat')}>Coba lagi</button></p>
        {:else if !history.length}<p class="muted">Belum ada riwayat.</p>
        {:else}
          <ol class="teacher-history">
            {#each history as item (item.id)}
              <li><strong>{historyLabels[item.action] ?? item.action}{item.detail ? `: ${item.detail}` : ''}</strong><span class="record-meta">{formatDate(localDay(item.createdAt), 'long')} · oleh {item.actorName}</span></li>
            {/each}
          </ol>
        {/if}
      </div>
    </div>
  {/if}
</dialog>
