<script lang="ts">
  import { tick } from 'svelte';
  import Plus from '@lucide/svelte/icons/plus';
  import Search from '@lucide/svelte/icons/search';
  import UserRound from '@lucide/svelte/icons/user-round';
  import Pencil from '@lucide/svelte/icons/pencil';
  import ArrowRightLeft from '@lucide/svelte/icons/arrow-right-left';
  import Power from '@lucide/svelte/icons/power';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import Ellipsis from '@lucide/svelte/icons/ellipsis';
  import Upload from '@lucide/svelte/icons/upload';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import RecordDrawer from './RecordDrawer.svelte';
  import { sendJson, type Ask, type RequestFn } from './record-workspace';
  import Pagination from './Pagination.svelte';
  import { pageItems } from './pagination';
  import { formatDate, todayIso } from './date-format';
  import { classesByCohort, reactivationConfirm, reactivationDateError, reactivationMin } from './reactivation';
  import DateHint from './DateHint.svelte';
  import { statusLabels, studentStatus, type ExitReason, type StudentStatus, nisText } from './student-status';

  type Student = { id: string; nis: string; nisTemporary: boolean; name: string; active: boolean; inactiveReason: ExitReason | null; inactiveOn: string | null; classId: string | null; className: string | null };
  type Class = { id: string; name: string; active: boolean; cohortName?: string | null };
  type Mode = 'create' | 'edit' | 'transfer' | 'exit' | 'reactivate';
  type ImportKind = 'csv' | 'profile' | 'history';
  const importChoices: { kind: ImportKind; label: string }[] = [{ kind: 'csv', label: 'Santri baru' }, { kind: 'profile', label: 'Biodata santri' }, { kind: 'history', label: 'Riwayat presensi santri' }];
  // One student list for every role. Admin also gets add/import in the header and a per-row "⋯" menu.
  let { students, classes, role, request, confirm, confirmDiscard, onchange, onsaved, ondetail, onimport }: {
    students: Student[]; classes: Class[]; role: string;
    ondetail: (student: Student, tab: 'biodata' | 'riwayat', trigger: EventTarget | null) => void;
    onimport?: (kind: ImportKind, trigger: HTMLElement | null) => void;
    request: RequestFn;
    confirm: Ask; confirmDiscard: (message: string) => Promise<boolean>;
    onchange: (dirty: boolean, busy: boolean) => void; onsaved: () => Promise<void>;
  } = $props();

  const admin = $derived(role === 'admin');
  // Admin starts on active students; guru and wali see their whole scope, as before.
  const defaultStatus = (): 'semua' | 'aktif' => role === 'admin' ? 'aktif' : 'semua';
  let query = $state(''), classFilter = $state(''), status = $state<'semua' | StudentStatus>(defaultStatus()), page = $state(0);
  let menuFor = $state<string | null>(null), importMenu = $state(false);
  let busy = $state(false), message = $state(''), failed = $state(false), feedback = $state<HTMLElement>();
  let drawer = $state<RecordDrawer>(), mode = $state<Mode>('create'), target = $state<Student | null>(null), open = $state(false), formError = $state('');
  let form = $state({ name: '', nis: '', classId: '', startsOn: '', reason: '' as ExitReason | '', note: '' }), initial = $state('');
  const dirty = $derived(open && JSON.stringify(form) !== initial);
  $effect(() => onchange(dirty, busy));

  const activeClasses = $derived(classes.filter(cls => cls.active));
  const counts = $derived(students.reduce((all, s) => { all[studentStatus(s)]++; return all; }, { aktif: 0, lulus: 0, keluar: 0, nonaktif: 0 } as Record<StudentStatus, number>));
  // "Nonaktif" only lists students made inactive before the reason was recorded, so it shows only while there are any.
  const statusFilters = $derived((['aktif', 'lulus', 'keluar', 'nonaktif'] as const).filter(value => value !== 'nonaktif' || counts.nonaktif || status === 'nonaktif'));
  const filtered = $derived.by(() => {
    const text = query.trim().toLocaleLowerCase('id');
    return students.filter(s => (status === 'semua' || studentStatus(s) === status)
      && (!classFilter || s.classId === classFilter)
      && (!text || s.name.toLocaleLowerCase('id').includes(text) || s.nis.toLocaleLowerCase('id').includes(text)));
  });
  const visible = $derived(pageItems(filtered, page));
  $effect(() => { void query; void classFilter; void status; page = 0; });
  const transferTargets = $derived(activeClasses.filter(cls => cls.id !== target?.classId));
  const classGroups = $derived(classesByCohort(mode === 'transfer' ? transferTargets : activeClasses));
  const titles: Record<Mode, string> = { create: 'Tambah santri', edit: 'Ubah santri', transfer: 'Pindahkan santri', exit: 'Nonaktifkan santri', reactivate: 'Aktifkan kembali santri' };
  const submitLabels: Record<Mode, string> = { create: 'Simpan santri', edit: 'Simpan perubahan', transfer: 'Pindahkan santri', exit: 'Nonaktifkan santri', reactivate: 'Aktifkan kembali' };
  const exitChoices: { value: ExitReason; label: string }[] = [{ value: 'lulus', label: 'Lulus' }, { value: 'keluar', label: 'Keluar' }];
  // Local calendar date: an exit cannot be recorded for a future day.
  const today = todayIso;

  export function discardChanges() { closeDrawer(); }

  async function openDrawer(next: Mode, student: Student | null, trigger: EventTarget | null) {
    mode = next; target = student; formError = '';
    // Dates start on today; a returning student starts no earlier than the day after leaving, in their last class if it is still open.
    const min = next === 'reactivate' ? reactivationMin(student) : undefined;
    const classId = next === 'reactivate' && student?.classId && activeClasses.some(cls => cls.id === student.classId) ? student.classId : '';
    form = { name: student?.name ?? '', nis: '', classId, startsOn: next === 'edit' ? '' : min && min > today() ? min : today(), reason: '', note: '' };
    initial = JSON.stringify(form); open = true;
    await drawer?.open(trigger);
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
  function resetFilters() { query = ''; classFilter = ''; status = 'semua'; }
  const menuTrigger = (id: string) => document.getElementById(`student-menu-${id}-toggle`);
  async function toggleMenu(id: string) {
    menuFor = menuFor === id ? null : id;
    if (menuFor) { await tick(); document.querySelector<HTMLButtonElement>(`#student-menu-${id} button:not(:disabled)`)?.focus(); }
  }
  function closeMenu(refocus = false) { const id = menuFor; menuFor = null; if (refocus && id) menuTrigger(id)?.focus(); }
  // Close the row menu as soon as focus or a pointer goes elsewhere.
  function menuFocusOut(event: FocusEvent) { const wrap = event.currentTarget as HTMLElement; if (!wrap.contains(event.relatedTarget as Node | null)) menuFor = null; }
  $effect(() => {
    if (!menuFor && !importMenu) return;
    const outside = (event: PointerEvent) => { if (!(event.target as Element).closest?.('.record-menu')) { menuFor = null; importMenu = false; } };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  });
  function menuAction(student: Student, action: (student: Student, trigger: EventTarget | null) => void) { const trigger = menuTrigger(student.id); menuFor = null; action(student, trigger); }
  async function toggleImportMenu() {
    importMenu = !importMenu;
    if (importMenu) { await tick(); document.querySelector<HTMLButtonElement>('#student-import-menu button')?.focus(); }
  }
  function chooseImport(kind: ImportKind) { importMenu = false; onimport?.(kind, document.getElementById('student-import-toggle')); }
  const nisLabel = (s: Student) => nisText(s.nis);

  function invalid(): string {
    if (mode === 'exit') return !form.reason ? 'Pilih alasan: Lulus atau Keluar.' : !form.startsOn ? 'Isi tanggal lulus atau keluar.' : form.startsOn > today() ? 'Tanggal lulus atau keluar tidak boleh setelah hari ini.' : '';
    if ((mode === 'create' || mode === 'edit') && !form.name.trim()) return 'Isi nama santri.';
    if (mode !== 'edit' && !form.classId) return mode === 'transfer' ? 'Pilih kelas tujuan.' : 'Pilih kelas.';
    if (mode !== 'edit' && !form.startsOn) return mode === 'transfer' ? 'Isi tanggal perpindahan.' : 'Isi tanggal mulai di kelas.';
    if (mode === 'reactivate') return reactivationDateError(target, form.startsOn);
    return '';
  }

  async function save() {
    formError = invalid();
    if (formError) { drawer?.focusFirstInvalid(); return; }
    const student = target;
    if (mode === 'reactivate' && student && !await confirm(reactivationConfirm(student, className(form.classId), form.startsOn))) return;
    if (mode === 'transfer' && student && !await confirm({ title: 'Pindahkan santri?', message: `Pindahkan ${student.name} ke ${className(form.classId)} mulai ${formatDate(form.startsOn)}? Penempatan sebelumnya akan diakhiri sehari sebelum tanggal tersebut; riwayat tetap tersimpan.`, confirm: 'Pindahkan santri' })) return;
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
      } else if (mode === 'exit' && student) {
        await send(`/api/students/${encodeURIComponent(student.id)}`, 'PATCH', { active: false, inactiveReason: form.reason, inactiveOn: form.startsOn });
        text = `Santri ${student.name} dicatat ${statusLabels[form.reason as ExitReason].toLowerCase()} per ${formatDate(form.startsOn)}.`;
      } else if (mode === 'reactivate' && student) {
        await send(`/api/students/${encodeURIComponent(student.id)}`, 'PATCH', { active: true, classId: form.classId, startsOn: form.startsOn });
        text = `Santri ${student.name} aktif kembali di ${className(form.classId)} mulai ${formatDate(form.startsOn)}.`;
      } else {
        await send(`/api/students/${encodeURIComponent(student!.id)}/transfer`, 'POST', { classId: form.classId, startsOn: form.startsOn, reason: form.note.trim() });
        text = `Santri ${student!.name} berhasil dipindahkan ke ${className(form.classId)}.`;
      }
      busy = false; closeDrawer(); await done(text);
    } catch (error) { formError = error instanceof Error ? error.message : 'Data santri belum dapat disimpan.'; drawer?.focusFirstInvalid(); }
    finally { busy = false; }
  }

  // Deactivating asks why (Lulus/Keluar) and ends the placement; a student who left returns through a new placement.
  // Students made inactive before reasons existed still hold their placement and return in place.
  async function toggleActive(student: Student, trigger: EventTarget | null) {
    if (busy) return;
    if (student.active) return openDrawer('exit', student, trigger);
    if (student.inactiveReason) return openDrawer('reactivate', student, trigger);
    if (!await confirm({ title: 'Aktifkan santri?', message: `Aktifkan kembali santri ${student.name}?`, confirm: 'Aktifkan santri' })) return;
    busy = true;
    try { await send(`/api/students/${encodeURIComponent(student.id)}`, 'PATCH', { active: true }); await done(`Santri ${student.name} diaktifkan kembali.`); }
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
    <div><h2 id="student-list-title">{admin ? 'Data santri' : 'Santri yang dapat diakses'}</h2><p class="muted">{admin ? 'Ubah, pindahkan, atau nonaktifkan santri melalui tombol Kelola di tiap baris. Santri nonaktif tetap menyimpan riwayat; yang lulus atau keluar ada di filter Lulus dan Keluar dan dapat diaktifkan kembali lewat Kelola. Untuk memasukkan santri langsung ke satu kelas, buka kelasnya di menu Kelas; calon santri baru dicatat lewat Pendaftaran.' : 'Daftar ini mengikuti hubungan akses akun Anda.'}</p></div>
    {#if admin}<div class="records-head-actions">
      <!-- svelte-ignore a11y_no_static_element_interactions (Escape closes the disclosure; the buttons inside stay native) -->
      <span class="record-menu import-menu" onfocusout={event => { if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) importMenu = false; }} onkeydown={event => { if (event.key === 'Escape' && importMenu) { event.stopPropagation(); importMenu = false; document.getElementById('student-import-toggle')?.focus(); } }}>
        <button class="outline records-add-secondary" id="student-import-toggle" type="button" aria-expanded={importMenu} aria-controls="student-import-menu" onclick={toggleImportMenu}><Upload size={18} aria-hidden="true" />Impor data<ChevronDown size={16} aria-hidden="true" /></button>
        <span class="record-menu-items" id="student-import-menu" hidden={!importMenu}>
          {#each importChoices as choice}<button type="button" onclick={() => chooseImport(choice.kind)}>{choice.label}</button>{/each}
        </span>
      </span>
      <button class="primary records-add" type="button" disabled={busy || !activeClasses.length} onclick={event => openDrawer('create', null, event.currentTarget)}><Plus size={18} aria-hidden="true" />Tambah santri</button>
    </div>{/if}
  </div>
  {#if admin && !activeClasses.length}<p class="workspace-hint">Tambahkan atau aktifkan kelas terlebih dahulu sebelum mendaftarkan santri. <a href="#kelas">Buka kelas</a></p>{/if}

  {#if admin ? students.length : students.length > 1}
    <div class="records-toolbar">
      <div class="records-search"><Search size={18} aria-hidden="true" /><input type="search" aria-label="Cari santri" placeholder="Cari nama atau NIS" bind:value={query} /></div>
      <select aria-label="Filter kelas" bind:value={classFilter}><option value="">Semua kelas</option>{#each classes as cls (cls.id)}<option value={cls.id}>{cls.name}{cls.active ? '' : ' (nonaktif)'}</option>{/each}</select>
      <div class="records-filter" role="group" aria-label="Filter status santri">
        {#each statusFilters as value (value)}
          <button type="button" aria-pressed={status === value} onclick={() => { status = value; }}>{statusLabels[value]} ({counts[value]})</button>
        {/each}
        <button type="button" aria-pressed={status === 'semua'} onclick={() => { status = 'semua'; }}>Semua ({students.length})</button>
      </div>
    </div>
    <p class="result-count" role="status">{filtered.length} dari {students.length} santri{admin ? '' : ' dalam cakupan akses Anda'}</p>
  {/if}

  <p class="records-feedback" class:failed bind:this={feedback} tabindex="-1" role={failed ? 'alert' : 'status'} aria-live="polite">{message}</p>

  {#if !students.length}
    {#if admin}<div class="workspace-empty"><UserRound size={28} aria-hidden="true" /><h3>Belum ada santri</h3><p>Gunakan tombol Tambah santri, atau Impor data untuk memasukkan banyak santri sekaligus.</p></div>
    {:else}<div class="workspace-empty"><UserRound size={28} aria-hidden="true" /><h3>Belum ada santri dalam cakupan akses Anda</h3><p>{role === 'guru' ? 'Hubungi pengelola untuk memeriksa penugasan kelas dan penempatan santri.' : 'Hubungi pengelola untuk memeriksa hubungan akun Anda dengan santri.'}</p></div>{/if}
  {:else if !filtered.length}
    <div class="workspace-empty"><Search size={28} aria-hidden="true" /><h3>Tidak ada santri yang cocok</h3><p>Periksa nama atau NIS, atau tampilkan semua santri.</p><button type="button" class="outline" onclick={resetFilters}>Tampilkan semua santri</button></div>
  {:else}
    <ul class="records-rows" aria-label="Daftar santri">
      {#each visible as student (student.id)}
        {@const rowStatus = studentStatus(student)}
        <li class="record-row" class:inactive={!student.active}>
          <UserRound size={20} aria-hidden="true" />
          <span class="record-main"><span class="record-name">{student.name}</span><span class="record-meta">{nisLabel(student)} · {student.className ?? 'Tanpa kelas saat ini'}{student.inactiveOn ? ` · hingga ${formatDate(student.inactiveOn)}` : ''}</span></span>
          <!-- Only the exception is labelled: inactive rows say why they left, unless the filter already shows only that status. -->
          {#if rowStatus !== 'aktif' && status !== rowStatus}<span class="record-state" class:off={rowStatus !== 'lulus'}>{statusLabels[rowStatus]}</span>{:else}<span aria-hidden="true"></span>{/if}
          <span class="record-actions">
            <button type="button" class="outline" onclick={event => ondetail(student, 'biodata', event.currentTarget)} aria-label={`Biodata ${student.name}`}><span>Biodata</span></button>
            <button type="button" class="outline" onclick={event => ondetail(student, 'riwayat', event.currentTarget)} aria-label={`Lihat riwayat ${student.name}`}><span>Riwayat</span></button>
            {#if admin}
              <!-- svelte-ignore a11y_no_static_element_interactions (Escape closes the disclosure; the buttons inside stay native) -->
              <span class="record-menu" onfocusout={menuFocusOut} onkeydown={event => { if (event.key === 'Escape' && menuFor === student.id) { event.stopPropagation(); closeMenu(true); } }}>
                <button type="button" class="outline record-menu-toggle" id={`student-menu-${student.id}-toggle`} disabled={busy} aria-expanded={menuFor === student.id} aria-controls={`student-menu-${student.id}`} aria-label={`Kelola ${student.name}`} onclick={() => toggleMenu(student.id)}><Ellipsis size={18} aria-hidden="true" /><span class="record-menu-text">Kelola</span></button>
                <span class="record-menu-items" id={`student-menu-${student.id}`} hidden={menuFor !== student.id}>
                  <button type="button" disabled={busy} onclick={() => menuAction(student, (s, t) => openDrawer('edit', s, t))} aria-label={`Ubah santri ${student.name}`}><Pencil size={16} aria-hidden="true" /><span>Ubah</span></button>
                  {#if !student.inactiveReason}<button type="button" disabled={busy || !student.classId} onclick={() => menuAction(student, (s, t) => openDrawer('transfer', s, t))} aria-label={`Pindahkan santri ${student.name}`}><ArrowRightLeft size={16} aria-hidden="true" /><span>Pindahkan</span></button>{/if}
                  <button type="button" disabled={busy} onclick={() => menuAction(student, (s, t) => toggleActive(s, t))} aria-label={`${student.active ? 'Nonaktifkan' : 'Aktifkan kembali'} santri ${student.name}`}><Power size={16} aria-hidden="true" /><span>{student.active ? 'Nonaktifkan' : 'Aktifkan kembali'}</span></button>
                  {#if rowStatus === 'nonaktif'}<button type="button" disabled={busy} onclick={() => menuAction(student, (s, t) => openDrawer('exit', s, t))} aria-label={`Catat lulus atau keluar ${student.name}`}><Pencil size={16} aria-hidden="true" /><span>Catat lulus/keluar</span></button>{/if}
                  <!-- A graduated or departed student keeps history, so only Aktifkan kembali is offered, not Hapus. -->
                  {#if !student.inactiveReason}<button type="button" class="danger-text" disabled={busy} onclick={() => menuAction(student, s => remove(s))} aria-label={`Hapus santri ${student.name}`}><Trash2 size={16} aria-hidden="true" /><span>Hapus</span></button>{/if}
                </span>
              </span>
            {/if}
          </span>
        </li>
      {/each}
    </ul>
    <Pagination total={filtered.length} bind:page noun="santri" label="Halaman daftar santri" showTotal={false} />
  {/if}
</section>

<RecordDrawer bind:this={drawer} id="student-form" title={mode === 'exit' && target && !target.active ? 'Catat lulus atau keluar' : titles[mode]} {busy} {dirty} error={formError}
  submitLabel={mode === 'exit' && target && !target.active ? 'Simpan status' : submitLabels[mode]} onsubmit={save} onrequestclose={requestClose}>
  {#if mode === 'transfer' && target}
    <p class="drawer-note">{target.name} saat ini di {target.className ?? 'tanpa kelas'}. Kelas sebelumnya berakhir sehari sebelum tanggal perpindahan; riwayat tetap tersimpan.</p>
  {:else if mode === 'exit' && target}
    <p class="drawer-note">Penempatan {target.name}{target.className ? ` di ${target.className}` : ''} berakhir pada tanggal ini. Sesudahnya santri tidak masuk pertemuan baru dan daftar rapor kelas. Riwayat tetap tersimpan.</p>
  {:else if mode === 'reactivate' && target}
    <p class="drawer-note">{target.name} tercatat {statusLabels[studentStatus(target)].toLowerCase()}{target.inactiveOn ? ` per ${formatDate(target.inactiveOn)}` : ''}. Pilih kelas dan tanggal mulai setelah tanggal tersebut.</p>
  {/if}
  <div class="drawer-fields">
    {#if mode === 'exit'}
      <fieldset class="wide drawer-choice">
        <legend>Alasan</legend>
        <div class="attendance-choice fluency-choice" role="radiogroup" aria-label="Alasan nonaktif" aria-invalid={!!formError && !form.reason}>
          {#each exitChoices as choice (choice.value)}<label><input type="radio" name="student-exit-reason" value={choice.value} bind:group={form.reason} disabled={busy} /><span>{choice.label}</span></label>{/each}
        </div>
      </fieldset>
      <label>Tanggal lulus atau keluar<input type="date" bind:value={form.startsOn} max={today()} required disabled={busy} aria-invalid={!!formError && !form.startsOn} /><DateHint value={form.startsOn} /></label>
    {/if}
    {#if mode === 'create' || mode === 'edit'}
      <label class="wide">Nama santri<input bind:value={form.name} maxlength="150" required autocomplete="off" disabled={busy} aria-invalid={!!formError && !form.name.trim()} /></label>
    {/if}
    {#if mode === 'create'}
      <label class="wide">NIS resmi (opsional)<input bind:value={form.nis} maxlength="50" autocomplete="off" disabled={busy} /></label>
    {:else if mode === 'edit' && target?.nisTemporary}
      <label class="wide">NIS resmi (opsional)<input bind:value={form.nis} maxlength="50" autocomplete="off" disabled={busy} placeholder="Ganti ID sementara" /></label>
    {/if}
    {#if mode === 'create' || mode === 'transfer' || mode === 'reactivate'}
      <label>{mode === 'transfer' ? 'Kelas tujuan' : 'Kelas'}<select bind:value={form.classId} required disabled={busy} aria-invalid={!!formError && !form.classId}><option value="">Pilih kelas</option>{#each classGroups as group (group.name)}<optgroup label={group.name}>{#each group.classes as cls (cls.id)}<option value={cls.id}>{cls.name}</option>{/each}</optgroup>{/each}</select></label>
      <label>{mode === 'transfer' ? 'Tanggal perpindahan' : 'Mulai di kelas'}<input type="date" bind:value={form.startsOn} min={mode === 'reactivate' ? reactivationMin(target) : undefined} required disabled={busy} aria-invalid={!!formError && (!form.startsOn || (mode === 'reactivate' && !!reactivationDateError(target, form.startsOn)))} /><DateHint value={form.startsOn} /></label>
    {/if}
    {#if mode === 'transfer'}<label class="wide">Alasan (opsional)<textarea bind:value={form.note} maxlength="300" rows="2" disabled={busy} placeholder="Misalnya: kemampuan membaca di atas kelas ini"></textarea></label>{/if}
  </div>
  {#if mode === 'edit' && target && !target.nisTemporary}<p class="drawer-note">NIS resmi {target.nis} tidak dapat diubah melalui formulir ini. Riwayat yang tersimpan tetap memakai identitas saat dicatat.</p>{/if}
</RecordDrawer>
