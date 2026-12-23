<script lang="ts">
  import { nisText } from './student-status';
  import { tick } from 'svelte';
  import Printer from '@lucide/svelte/icons/printer';
  import ArrowRightLeft from '@lucide/svelte/icons/arrow-right-left';
  import UserRound from '@lucide/svelte/icons/user-round';
  import UserPlus from '@lucide/svelte/icons/user-plus';
  import RecordDrawer from './RecordDrawer.svelte';
  import DateHint from './DateHint.svelte';
  import { sendJson, type Ask, type RequestFn } from './record-workspace';
  import { binBinti, classJilidLabel } from './class-jilid';
  import { formatDate, todayIso } from './date-format';
  import { classesByCohort, reactivationConfirm, reactivationDateError, reactivationMin } from './reactivation';
  import { statusLabels, type ExitReason } from './student-status';

  type ClassItem = { id: string; name: string; active: boolean; cohortId?: string | null; cohortName?: string | null };
  type RosterStudent = { id: string; nis: string; nisTemporary: boolean; name: string; active: boolean; inactiveReason: ExitReason | null; inactiveOn: string | null;
    classId: string | null; className: string | null; gender: string | null; fatherName: string | null };
  type StudentItem = { id: string; nis: string; name: string; active: boolean; inactiveReason: ExitReason | null; inactiveOn: string | null; classId: string | null; className: string | null };
  type AddKind = 'baru' | 'kelas' | 'kembali';
  type Roster = { class: { id: string; name: string; active: boolean; jilid: string | null; cohortId: string | null; cohortName: string | null; teachers: string[]; homeroomName?: string | null }; students: RosterStudent[] };

  // One class: who is in it today (as on the printed "Daftar nama dan kelas"), and for admin, adding students to it and moving them out.
  let { classId, classes, students: allStudents = [], admin, request, confirm, confirmDiscard, onchange, onsaved, ondetail, onopen }: {
    classId: string; classes: ClassItem[]; students?: StudentItem[]; admin: boolean;
    request: RequestFn; confirm: Ask; confirmDiscard: (message: string) => Promise<boolean>;
    onchange: (dirty: boolean, busy: boolean) => void; onsaved: () => Promise<void>;
    ondetail: (student: RosterStudent, tab: 'biodata' | 'riwayat', trigger: EventTarget | null) => void;
    onopen?: (classId: string, view: 'pembelajaran' | 'laporan' | 'rapor', event: MouseEvent) => void;
  } = $props();

  let roster = $state<Roster | null>(null), loadError = $state(''), loading = $state(false);
  let selected = $state<string[]>([]);
  let busy = $state(false), message = $state(''), failed = $state(false), feedback = $state<HTMLElement>();
  let drawer = $state<RecordDrawer>(), open = $state(false), formError = $state('');
  // Dates start on today, so a date is only a change when it differs from that default.
  let moving = $state<string[]>([]), form = $state({ classId: '', startsOn: '', reason: '' }), startDefault = $state('');
  const moveDirty = $derived(open && (!!form.classId || form.startsOn !== startDefault || !!form.reason.trim()));
  // Adding: a new student, students from one other class (all-or-nothing, like moving out), or a student who left.
  let addDrawer = $state<RecordDrawer>(), addOpen = $state(false), addError = $state('');
  const blankAdd = () => ({ kind: 'baru' as AddKind, name: '', nis: '', sourceClassId: '', studentIds: [] as string[], studentId: '', startsOn: todayIso(), reason: '' });
  let add = $state(blankAdd());
  // Only the fields of the chosen kind count: hidden input from another kind is not sent and is not "unsaved".
  const addDirty = $derived(addOpen && (add.startsOn !== startDefault || (add.kind === 'baru' ? !!add.name.trim() || !!add.nis.trim()
    : add.kind === 'kelas' ? !!add.sourceClassId || !!add.reason.trim() : !!add.studentId)));
  const dirty = $derived(moveDirty || addDirty);
  $effect(() => onchange(dirty, busy));

  const info = $derived(roster?.class);
  const students = $derived(roster?.students ?? []);
  const counts = $derived({ l: students.filter(s => s.gender === 'L').length, p: students.filter(s => s.gender === 'P').length });
  const missing = $derived(students.filter(s => !s.gender || !s.fatherName).length);
  const allSelected = $derived(students.length > 0 && selected.length === students.length);
  // Target classes grouped by angkatan; the current class and inactive classes cannot receive students.
  const targets = $derived(classes.filter(c => c.active && c.id !== classId));
  const targetGroups = $derived(classesByCohort(targets));
  const target = $derived(classes.find(c => c.id === form.classId));
  const crossCohort = $derived(!!target && (target.cohortId ?? null) !== (info?.cohortId ?? null));
  const movingNames = $derived(students.filter(s => moving.includes(s.id)).map(s => s.name));
  // Other active classes that have active students today.
  const sourceGroups = $derived(classesByCohort(classes.filter(c => c.active && c.id !== classId && allStudents.some(s => s.active && s.classId === c.id))));
  const source = $derived(classes.find(c => c.id === add.sourceClassId));
  const sourceStudents = $derived(allStudents.filter(s => s.active && s.classId === add.sourceClassId));
  const sourceCrossCohort = $derived(!!source && (source.cohortId ?? null) !== (info?.cohortId ?? null));
  // Students who left with a recorded reason return through a new placement; older inactive records without a reason
  // still hold their placement and are reactivated in menu Santri.
  const returning = $derived((['lulus', 'keluar'] as const).map(reason => ({ reason, students: allStudents.filter(s => !s.active && s.inactiveReason === reason) })).filter(g => g.students.length));
  const returningStudent = $derived(allStudents.find(s => s.id === add.studentId));
  const addChoices: { value: AddKind; label: string }[] = [{ value: 'baru', label: 'Santri baru' }, { value: 'kelas', label: 'Dari kelas lain' }, { value: 'kembali', label: 'Lulus atau keluar' }];

  let loaded = '';
  $effect(() => { if (classId !== loaded) { loaded = classId; selected = []; message = ''; void load(); } });
  async function load() {
    loading = true; loadError = '';
    try { roster = await (await request(`/api/classes/${encodeURIComponent(classId)}/roster`)).json(); selected = selected.filter(id => roster?.students.some(s => s.id === id)); }
    catch (error) { roster = null; loadError = error instanceof Error ? error.message : 'Daftar santri kelas belum dapat dimuat.'; }
    finally { loading = false; }
  }
  export function discardChanges() { closeDrawer(); closeAdd(); }
  function toggleAll() { selected = allSelected ? [] : students.map(s => s.id); }
  function toggle(id: string) { selected = selected.includes(id) ? selected.filter(x => x !== id) : [...selected, id]; }

  async function openMove(ids: string[], trigger: EventTarget | null) {
    startDefault = todayIso(); moving = ids; form = { classId: '', startsOn: startDefault, reason: '' }; formError = ''; open = true;
    await drawer?.open(trigger);
  }
  function closeDrawer() { open = false; formError = ''; drawer?.close(); }
  async function requestClose() {
    if (busy) return;
    if (moveDirty && !await confirmDiscard('Isian pindah kelas belum disimpan. Tutup formulir dan abaikan isian?')) return;
    closeDrawer();
  }
  async function save() {
    formError = !form.classId ? 'Pilih kelas tujuan.' : !form.startsOn ? 'Isi tanggal mulai di kelas tujuan.' : '';
    if (formError) { drawer?.focusFirstInvalid(); return; }
    const count = moving.length, to = target?.name ?? '';
    const who = count === 1 ? movingNames[0] : `${count} santri`;
    if (!await confirm({ title: 'Pindahkan santri?', message: `Pindahkan ${who} ke ${to} mulai ${formatDate(form.startsOn)}? Penempatan di ${info?.name} berakhir sehari sebelumnya; riwayat tetap tersimpan.`, confirm: 'Pindahkan santri' })) return;
    busy = true;
    try {
      await sendJson(request, `/api/classes/${encodeURIComponent(classId)}/move`, 'POST', { studentIds: moving, classId: form.classId, startsOn: form.startsOn, reason: form.reason.trim() });
      busy = false; closeDrawer(); selected = [];
      failed = false; message = `${who} dipindahkan ke ${to} mulai ${formatDate(form.startsOn)}.`;
      try { await Promise.all([load(), onsaved()]); } catch { message += ' Daftar belum dapat dimuat ulang; muat ulang halaman.'; }
      await tick(); feedback?.focus();
    } catch (error) { formError = error instanceof Error ? error.message : 'Santri belum dapat dipindahkan.'; drawer?.focusFirstInvalid(); }
    finally { busy = false; }
  }

  async function openAdd(trigger: EventTarget | null) {
    add = blankAdd(); startDefault = add.startsOn; addError = ''; addOpen = true;
    await addDrawer?.open(trigger);
  }
  function closeAdd() { addOpen = false; addError = ''; addDrawer?.close(); }
  async function requestCloseAdd() {
    if (busy) return;
    if (addDirty && !await confirmDiscard('Isian tambah santri belum disimpan. Tutup formulir dan abaikan isian?')) return;
    closeAdd();
  }
  function chooseSource() { add.studentIds = []; }
  // A returning student cannot start on or before the day they left: move the default date past it.
  function chooseReturning() { const min = reactivationMin(returningStudent); if (min && add.startsOn < min) add.startsOn = min; }
  function toggleSourceStudent(id: string) { add.studentIds = add.studentIds.includes(id) ? add.studentIds.filter(x => x !== id) : [...add.studentIds, id]; }
  function toggleAllSource() { add.studentIds = add.studentIds.length === sourceStudents.length ? [] : sourceStudents.map(s => s.id); }
  function addInvalid() {
    if (add.kind === 'baru' && !add.name.trim()) return 'Isi nama santri.';
    if (add.kind === 'kelas' && !add.sourceClassId) return 'Pilih kelas asal.';
    if (add.kind === 'kelas' && !add.studentIds.length) return 'Centang santri yang akan dimasukkan ke kelas ini.';
    if (add.kind === 'kembali' && !add.studentId) return 'Pilih santri lulus atau keluar.';
    if (!add.startsOn) return 'Isi tanggal mulai di kelas ini.';
    return add.kind === 'kembali' ? reactivationDateError(returningStudent, add.startsOn) : '';
  }
  async function saveAdd() {
    addError = addInvalid();
    if (addError) { addDrawer?.focusFirstInvalid(); return; }
    const here = info?.name ?? '', from = formatDate(add.startsOn);
    const picked = allStudents.filter(s => add.studentIds.includes(s.id)).map(s => s.name);
    const who = picked.length === 1 ? picked[0] : `${picked.length} santri`;
    if (add.kind === 'kelas' && !await confirm({ title: 'Masukkan santri ke kelas ini?', message: `Masukkan ${who} dari ${source?.name} ke ${here} mulai ${from}? Penempatan di ${source?.name} berakhir sehari sebelumnya; riwayat tetap tersimpan.`, confirm: 'Masukkan santri' })) return;
    if (add.kind === 'kembali' && returningStudent && !await confirm(reactivationConfirm(returningStudent, here, add.startsOn))) return;
    busy = true;
    try {
      let text: string;
      if (add.kind === 'baru') {
        await sendJson(request, '/api/students', 'POST', { name: add.name.trim(), nis: add.nis.trim(), classId, startsOn: add.startsOn });
        text = `Santri ${add.name.trim()} ditambahkan ke ${here} mulai ${from}.`;
      } else if (add.kind === 'kelas') {
        await sendJson(request, `/api/classes/${encodeURIComponent(add.sourceClassId)}/move`, 'POST', { studentIds: add.studentIds, classId, startsOn: add.startsOn, reason: add.reason.trim() });
        text = `${who} dimasukkan dari ${source?.name} ke ${here} mulai ${from}.`;
      } else {
        await sendJson(request, `/api/students/${encodeURIComponent(add.studentId)}`, 'PATCH', { active: true, classId, startsOn: add.startsOn });
        text = `${returningStudent?.name} aktif kembali di ${here} mulai ${from}.`;
      }
      busy = false; closeAdd();
      failed = false; message = text;
      try { await Promise.all([load(), onsaved()]); } catch { message += ' Daftar belum dapat dimuat ulang; muat ulang halaman.'; }
      await tick(); feedback?.focus();
    } catch (error) { addError = error instanceof Error ? error.message : 'Santri belum dapat ditambahkan.'; addDrawer?.focusFirstInvalid(); }
    finally { busy = false; }
  }
</script>

<section class="panel class-roster" aria-labelledby="class-roster-title">
  {#if loading && !roster}<p role="status">Memuat daftar santri...</p>
  {:else if loadError}
    <div class="workspace-empty"><h3>Daftar santri belum dapat dimuat</h3><p>{loadError}</p><button type="button" class="outline" onclick={load}>Coba lagi</button></div>
  {:else if info}
    <div class="records-head">
      <div>
        <h2 id="class-roster-title" tabindex="-1">{info.name}{#if !info.active} <span class="record-state off">Nonaktif</span>{/if}</h2>
        <dl class="roster-facts">
          <div><dt>Angkatan</dt><dd>{info.cohortName ?? 'Belum masuk angkatan'}</dd></div>
          <div><dt>Jilid</dt><dd>{classJilidLabel(info.jilid)}</dd></div>
          <div><dt>Pengajar</dt><dd>{info.teachers.length ? info.teachers.join(', ') : 'Belum ditugaskan'}</dd></div>
          <div><dt>Wali kelas</dt><dd>{info.homeroomName ?? 'Belum dipilih'}</dd></div>
          <div><dt>Santri</dt><dd>{students.length}{students.length ? ` (${counts.l} L, ${counts.p} P)` : ''}</dd></div>
        </dl>
      </div>
      <div class="records-head-actions">
        {#if !admin && onopen}
          <a class="outline" href="#pembelajaran" onclick={event => onopen(info.id, 'pembelajaran', event)}>Pembelajaran</a>
          <a class="outline" href="#laporan-kelas" onclick={event => onopen(info.id, 'laporan', event)}>Laporan</a>
          <a class="outline" href="#rapor-semester" onclick={event => onopen(info.id, 'rapor', event)}>Rapor</a>
        {/if}
        <a class="outline" href={`/daftar-kelas?classId=${encodeURIComponent(info.id)}`} target="_blank" rel="noopener"><Printer size={18} aria-hidden="true" />Cetak</a>
        {#if admin && info.active}<button class="outline" type="button" disabled={busy} onclick={event => openAdd(event.currentTarget)}><UserPlus size={18} aria-hidden="true" />Tambah santri</button>{/if}
        {#if admin}<button class="primary" type="button" disabled={busy || !selected.length || !targets.length} onclick={event => openMove(selected, event.currentTarget)}><ArrowRightLeft size={18} aria-hidden="true" />Pindahkan{selected.length ? ` (${selected.length})` : ''}</button>{/if}
      </div>
    </div>
    {#if admin && students.length}<p class="muted">Centang santri yang kemampuannya lebih sesuai di kelas lain, lalu pilih Pindahkan.</p>{/if}
    {#if missing}<p class="workspace-hint">{missing} santri belum memiliki jenis kelamin atau nama ayah di biodata, sehingga bin/binti atau nama orang tua tampil kosong. Lengkapi melalui tombol Biodata.</p>{/if}
    <p class="records-feedback" class:failed bind:this={feedback} tabindex="-1" role={failed ? 'alert' : 'status'} aria-live="polite">{message}</p>

    {#if !students.length}
      <div class="workspace-empty"><UserRound size={28} aria-hidden="true" /><h3>Belum ada santri di kelas ini</h3><p>{admin ? (info.active ? 'Gunakan Tambah santri untuk santri baru, santri dari kelas lain, atau santri yang lulus/keluar. Banyak santri sekaligus dapat lewat Impor penempatan.' : 'Kelas nonaktif tidak menerima santri. Aktifkan kelas ini terlebih dahulu.') : 'Hubungi pengelola untuk memeriksa penempatan santri.'}</p></div>
    {:else}
      <!-- Phones hide the table header, so select-all lives here; the bar below keeps Pindahkan in reach while ticking. -->
      {#if admin}<label class="roster-select-all"><input type="checkbox" checked={allSelected} indeterminate={selected.length > 0 && !allSelected} onchange={toggleAll} disabled={busy} /><span>Pilih semua santri ({students.length})</span></label>{/if}
      <div class="table-wrap roster-wrap"><table class="card-table roster-table">
        <caption class="visually-hidden">Santri di kelas {info.name}</caption>
        <thead><tr>
          {#if admin}<th scope="col" class="roster-check"><input type="checkbox" checked={allSelected} indeterminate={selected.length > 0 && !allSelected} onchange={toggleAll} aria-label="Pilih semua santri" disabled={busy} /></th>{/if}
          <th scope="col" class="roster-no">No</th><th scope="col">Nama lengkap</th><th scope="col">bin / binti</th><th scope="col">Nama orang tua</th><th scope="col"><span class="visually-hidden">Aksi</span></th>
        </tr></thead>
        <tbody>
          {#each students as student, index (student.id)}
            <tr class:selected={selected.includes(student.id)}>
              {#if admin}<td class="roster-check"><label class="roster-pick"><input type="checkbox" checked={selected.includes(student.id)} onchange={() => toggle(student.id)} aria-label={`Pilih ${student.name}`} disabled={busy} /></label></td>{/if}
              <td class="roster-no" data-label="No">{index + 1}</td>
              <td class="roster-name" data-label="Nama lengkap"><strong><span class="roster-phone-no" aria-hidden="true">{index + 1}.</span>{student.name}</strong><span class="record-meta">{nisText(student.nis)}</span><span class="record-meta roster-phone-meta">{binBinti(student.gender) || 'bin/binti —'} · {student.fatherName ?? 'nama orang tua —'}</span></td>
              <td class="roster-detail" data-label="bin / binti">{binBinti(student.gender) || '—'}</td>
              <td class="roster-detail" data-label="Nama orang tua">{student.fatherName ?? '—'}</td>
              <td class="roster-actions" data-label="Aksi">
                <button type="button" class="outline" onclick={event => ondetail(student, 'biodata', event.currentTarget)} aria-label={`Biodata ${student.name}`}>Biodata</button>
                <button type="button" class="outline" onclick={event => ondetail(student, 'riwayat', event.currentTarget)} aria-label={`Lihat riwayat ${student.name}`}>Riwayat</button>
                {#if admin}<button type="button" class="outline" disabled={busy || !targets.length} onclick={event => openMove([student.id], event.currentTarget)} aria-label={`Pindahkan ${student.name} ke kelas lain`}>Pindahkan</button>{/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table></div>
      {#if admin && selected.length}<div class="roster-bulkbar"><span>{selected.length} santri dipilih</span><button type="button" class="outline" disabled={busy} onclick={() => { selected = []; }}>Batal pilih</button><button class="primary" type="button" disabled={busy || !targets.length} onclick={event => openMove(selected, event.currentTarget)}><ArrowRightLeft size={18} aria-hidden="true" />Pindahkan ({selected.length})</button></div>{/if}
    {/if}
  {/if}
</section>

<RecordDrawer bind:this={drawer} id="class-move-form" title="Pindahkan santri" {busy} dirty={moveDirty} error={formError} submitLabel="Pindahkan santri" onsubmit={save} onrequestclose={requestClose}>
  <p class="drawer-note">{moving.length === 1 ? movingNames[0] : `${moving.length} santri: ${movingNames.slice(0, 5).join(', ')}${movingNames.length > 5 ? `, dan ${movingNames.length - 5} lainnya` : ''}`}. Penempatan di {info?.name} berakhir sehari sebelum tanggal mulai; riwayat pembelajaran dan rapor tetap tersimpan.</p>
  <div class="drawer-fields">
    <label>Kelas tujuan<select bind:value={form.classId} required disabled={busy} aria-invalid={!!formError && !form.classId}><option value="">Pilih kelas</option>{#each targetGroups as group (group.name)}<optgroup label={group.name}>{#each group.classes as cls (cls.id)}<option value={cls.id}>{cls.name}</option>{/each}</optgroup>{/each}</select></label>
    <label>Mulai di kelas tujuan<input type="date" bind:value={form.startsOn} required disabled={busy} aria-invalid={!!formError && !!form.classId && !form.startsOn} /><DateHint value={form.startsOn} /></label>
    <label class="wide">Alasan (opsional)<textarea bind:value={form.reason} maxlength="300" rows="2" disabled={busy} placeholder="Misalnya: kemampuan membaca di atas kelas ini"></textarea></label>
  </div>
  {#if crossCohort}<p class="workspace-hint dirty-hint">Kelas tujuan berada di angkatan lain ({target?.cohortName ?? 'belum masuk angkatan'}). Pastikan perpindahan angkatan ini memang dimaksudkan.</p>{/if}
</RecordDrawer>

<RecordDrawer bind:this={addDrawer} id="class-add-form" title={`Tambah santri ke ${info?.name ?? 'kelas'}`} {busy} dirty={addDirty} error={addError}
  submitLabel={add.kind === 'baru' ? 'Simpan santri' : add.kind === 'kelas' ? `Masukkan ke ${info?.name ?? 'kelas'}${add.studentIds.length ? ` (${add.studentIds.length})` : ''}` : 'Aktifkan kembali'}
  onsubmit={saveAdd} onrequestclose={requestCloseAdd}>
  <fieldset class="wide drawer-choice">
    <legend>Santri yang ditambahkan</legend>
    <div class="attendance-choice fluency-choice add-choice" role="radiogroup" aria-label="Santri yang ditambahkan">
      {#each addChoices as choice (choice.value)}<label><input type="radio" name="class-add-kind" value={choice.value} bind:group={add.kind} disabled={busy} /><span>{choice.label}</span></label>{/each}
    </div>
  </fieldset>
  {#if add.kind === 'baru'}
    <p class="drawer-note">Santri baru langsung ditempatkan di {info?.name}. Tanpa NIS resmi, sistem memberi ID sementara yang tampil sebagai "NIS belum ada". Biodata dilengkapi lewat tombol Biodata.</p>
    <div class="drawer-fields">
      <label class="wide">Nama santri<input bind:value={add.name} maxlength="150" required autocomplete="off" disabled={busy} aria-invalid={!!addError && !add.name.trim()} /></label>
      <label class="wide">NIS resmi (opsional)<input bind:value={add.nis} maxlength="50" autocomplete="off" disabled={busy} /></label>
      <label>Mulai di kelas<input type="date" bind:value={add.startsOn} required disabled={busy} aria-invalid={!!addError && !add.startsOn} /><DateHint value={add.startsOn} /></label>
    </div>
  {:else if add.kind === 'kelas'}
    <p class="drawer-note">Pilih satu kelas asal, lalu centang santrinya. Penempatan di kelas asal berakhir sehari sebelum tanggal mulai; riwayat pembelajaran dan rapor tetap tersimpan.</p>
    <div class="drawer-fields">
      <label class="wide">Kelas asal<select bind:value={add.sourceClassId} onchange={chooseSource} required disabled={busy || !sourceGroups.length} aria-invalid={!!addError && !add.sourceClassId}><option value="">{sourceGroups.length ? 'Pilih kelas' : 'Tidak ada kelas lain yang berisi santri aktif'}</option>{#each sourceGroups as group (group.name)}<optgroup label={group.name}>{#each group.classes as cls (cls.id)}<option value={cls.id}>{cls.name}</option>{/each}</optgroup>{/each}</select></label>
    </div>
    {#if source}
      <fieldset class="drawer-group teacher-class-picker">
        <legend class="visually-hidden">Santri di {source.name}</legend>
        <div class="pick-head"><span aria-hidden="true">Santri di {source.name}</span><button type="button" class="pick-all" disabled={busy} onclick={toggleAllSource}>{add.studentIds.length === sourceStudents.length ? 'Kosongkan pilihan' : `Pilih semua (${sourceStudents.length})`}</button></div>
        <div class="class-pick-options">
          {#each sourceStudents as student (student.id)}
            <label class="class-pick"><input type="checkbox" checked={add.studentIds.includes(student.id)} disabled={busy} onchange={() => toggleSourceStudent(student.id)} /><span>{student.name}</span></label>
          {/each}
        </div>
      </fieldset>
      {#if sourceCrossCohort}<p class="workspace-hint dirty-hint">Kelas asal berada di angkatan lain ({source.cohortName ?? 'belum masuk angkatan'}). Pastikan perpindahan angkatan ini memang dimaksudkan.</p>{/if}
    {/if}
    <div class="drawer-fields">
      <label>Mulai di kelas ini<input type="date" bind:value={add.startsOn} required disabled={busy} aria-invalid={!!addError && !add.startsOn} /><DateHint value={add.startsOn} /></label>
      <label class="wide">Alasan (opsional)<textarea bind:value={add.reason} maxlength="300" rows="2" disabled={busy} placeholder="Misalnya: kemampuan membaca sesuai kelas ini"></textarea></label>
    </div>
  {:else}
    <p class="drawer-note">Santri yang tercatat lulus atau keluar kembali aktif dengan penempatan baru di {info?.name}. Tanggal mulai harus setelah tanggal lulus atau keluar.</p>
    <div class="drawer-fields">
      <label class="wide">Santri<select bind:value={add.studentId} onchange={chooseReturning} required disabled={busy || !returning.length} aria-invalid={!!addError && !add.studentId}><option value="">{returning.length ? 'Pilih santri' : 'Belum ada santri lulus atau keluar'}</option>{#each returning as group (group.reason)}<optgroup label={statusLabels[group.reason]}>{#each group.students as student (student.id)}<option value={student.id}>{student.name}{student.className ? ` · ${student.className}` : ''}{student.inactiveOn ? ` · ${formatDate(student.inactiveOn)}` : ''}</option>{/each}</optgroup>{/each}</select></label>
      <label>Mulai di kelas<input type="date" bind:value={add.startsOn} min={reactivationMin(returningStudent)} required disabled={busy} aria-invalid={!!addError && !!add.studentId && (!add.startsOn || !!reactivationDateError(returningStudent, add.startsOn))} /><DateHint value={add.startsOn} /></label>
    </div>
  {/if}
</RecordDrawer>
