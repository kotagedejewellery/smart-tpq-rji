<script lang="ts">
  import { tick } from 'svelte';
  import Plus from '@lucide/svelte/icons/plus';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import Copy from '@lucide/svelte/icons/copy';
  import Printer from '@lucide/svelte/icons/printer';
  import Shirt from '@lucide/svelte/icons/shirt';
  import CalendarClock from '@lucide/svelte/icons/calendar-clock';
  import RecordDrawer from './RecordDrawer.svelte';
  import { sendJson, type Ask, type RequestFn } from './record-workspace';
  import { cohortStyle, weekdays } from './schedule-colors';
  import { teacherGreeting } from './teacher-profile-fields';

  type Period = { id: string; schoolYear: string; semester: number; startsOn: string; endsOn: string };
  type Class = { id: string; name: string; active: boolean; cohortId?: string | null; cohortName?: string | null };
  type Slot = { id: string; weekday: number; startsAt: string; endsAt: string; session: number | null; classId: string | null; className: string | null;
    cohortId: string | null; cohortName: string | null; cohortColor: string | null; teacherId: string | null; teacherName: string | null;
    teacherGender: string | null; activity: string | null; place: string | null; mine: boolean; teacherClash: boolean; studentNames?: string[] | null };
  type Schedule = { period: Period | null; editable: boolean; slots: Slot[]; uniforms: { weekday: number; uniform: string }[] };
  type Teacher = { id: string; name: string; enabled: boolean; gender: string | null; classes: { id: string }[] };
  type Mode = 'slot' | 'uniform' | 'copy';

  let { periods, classes, admin, guardian = false, request, confirm, confirmDiscard, onchange }: {
    periods: Period[]; classes: Class[]; admin: boolean; guardian?: boolean; request: RequestFn; confirm: Ask;
    confirmDiscard: (message: string) => Promise<boolean>; onchange: (dirty: boolean, busy: boolean) => void;
  } = $props();

  let schedule = $state<Schedule | null>(null), periodId = $state(''), loading = $state(false), loadError = $state('');
  let teachers = $state<Teacher[]>([]);
  let busy = $state(false), message = $state(''), failed = $state(false), feedback = $state<HTMLElement>();
  let drawer = $state<RecordDrawer>(), mode = $state<Mode>('slot'), editing = $state<Slot | null>(null), open = $state(false), formError = $state('');
  // A new class lesson may cover several classes (classIds, each with its own teacher); editing keeps one class.
  const blank = { kind: 'kelas', weekday: '1', startsAt: '', endsAt: '', session: '', classId: '', teacherId: '', classIds: [] as string[], teachers: {} as Record<string, string>,
    activity: '', place: '', uniform: '', fromPeriodId: '' };
  let form = $state({ ...blank }), initial = $state('');
  const dirty = $derived(open && JSON.stringify(form) !== initial);
  $effect(() => onchange(dirty, busy));

  const periodLabel = (p: Period) => `${p.schoolYear} · Semester ${p.semester}`;
  const today = new Date().toLocaleDateString('en-CA');
  const teacherLabel = (slot: Slot) => slot.teacherName ? [teacherGreeting(slot.teacherGender), slot.teacherName].filter(Boolean).join(' ') : '';
  const slotLabel = (slot: Slot) => `${weekdays[slot.weekday]} ${slot.startsAt}–${slot.endsAt} ${slot.className ?? slot.activity}${slot.className && slot.cohortName ? ` (${slot.cohortName})` : ''}`;
  // New lessons start from the time pair class lessons use most, so the common slot is one click away.
  const commonTimes = $derived.by(() => {
    const count = new Map<string, number>();
    for (const s of slots) if (s.classId) count.set(`${s.startsAt}|${s.endsAt}`, (count.get(`${s.startsAt}|${s.endsAt}`) ?? 0) + 1);
    const best = [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0];
    return best ? { startsAt: best.split('|')[0], endsAt: best.split('|')[1] } : null;
  });
  let timesPrefilled = $state(false);
  const slots = $derived(schedule?.slots ?? []);
  const uniformOf = (day: number) => schedule?.uniforms.find(u => u.weekday === day)?.uniform ?? '';
  // Senin–Sabtu always show; Minggu only when it holds something. A wali sees only the days their child has lessons.
  const days = $derived([1, 2, 3, 4, 5, 6, 7].filter(day => slots.some(s => s.weekday === day) || (!guardian && (day < 7 || uniformOf(day)))));
  const legend = $derived([...new Map(slots.filter(s => s.cohortName).map(s => [s.cohortId, { name: s.cohortName!, color: s.cohortColor }])).values()]);
  const editable = $derived(admin && !!schedule?.editable);
  const places = $derived([...new Set(slots.map(s => s.place).filter(Boolean))] as string[]);
  const classGroups = $derived.by(() => {
    const groups = new Map<string, { name: string; classes: Class[] }>();
    for (const cls of classes.filter(c => c.active || c.id === form.classId)) {
      const key = cls.cohortId ?? '';
      if (!groups.has(key)) groups.set(key, { name: cls.cohortName ?? 'Belum masuk angkatan', classes: [] });
      groups.get(key)!.classes.push(cls);
    }
    return [...groups.values()];
  });
  const teachersOf = (classId: string) => teachers.filter(t => t.enabled && t.classes.some(c => c.id === classId));
  const classTeachers = $derived(teachersOf(form.classId));
  const teacherName = (t: Teacher) => [teacherGreeting(t.gender), t.name].filter(Boolean).join(' ');
  const pickedClasses = $derived(classGroups.flatMap(g => g.classes).filter(c => form.classIds.includes(c.id)));
  const groupState = (group: { classes: Class[] }) => {
    const n = group.classes.filter(c => form.classIds.includes(c.id)).length;
    return { all: n === group.classes.length, some: n > 0 && n < group.classes.length };
  };
  // A ticked class with exactly one guru gets that guru; an unticked class drops its choice, so the form is clean again.
  function setPicked(ids: string[]) {
    const next: Record<string, string> = {};
    for (const id of ids) { const only = teachersOf(id); next[id] = form.teachers[id] ?? (only.length === 1 ? only[0].id : ''); }
    form.classIds = ids; form.teachers = Object.fromEntries(Object.entries(next).filter(([, teacher]) => teacher));
  }
  function togglePick(id: string) { setPicked(form.classIds.includes(id) ? form.classIds.filter(x => x !== id) : [...form.classIds, id]); }
  function toggleGroup(group: { classes: Class[] }) {
    const ids = group.classes.map(c => c.id);
    setPicked(groupState(group).all ? form.classIds.filter(id => !ids.includes(id)) : [...new Set([...form.classIds, ...ids])]);
  }
  const nameList = (names: string[]) => names.length <= 6 ? names.join(', ') : `${names.slice(0, 5).join(', ')}, dan ${names.length - 5} kelas lain`;
  const copySources = $derived(periods.filter(p => p.id !== schedule?.period?.id));

  // Desktop shows the week as a grid; phones (and wali, who see only their child's days) keep the list per day.
  let wide = $state(false);
  $effect(() => {
    const query = matchMedia('(min-width: 1100px)');
    const sync = () => { wide = query.matches; };
    sync(); query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  });
  // Today is marked only when the shown semester is running (1 = Senin … 7 = Minggu).
  const todayDay = $derived(schedule?.period && schedule.period.startsOn <= today && schedule.period.endsOn >= today ? (new Date().getDay() || 7) : 0);

  // Filters narrow class lessons only; shared activities (Istirahat, Evaluasi) stay for context.
  let onlyMine = $state(false), classFilter = $state(''), teacherFilter = $state('');
  const filtered = $derived(onlyMine || !!classFilter || !!teacherFilter);
  const visibleSlots = $derived(slots.filter(s => !s.classId || ((!onlyMine || s.mine) && (!classFilter || s.classId === classFilter) && (!teacherFilter || s.teacherId === teacherFilter))));
  const classSlotCount = $derived(slots.filter(s => s.classId).length);
  const visibleClassCount = $derived(visibleSlots.filter(s => s.classId).length);
  const classOptions = $derived([...new Map(slots.filter(s => s.classId).map(s => [s.classId!, { id: s.classId!, name: s.className ?? 'Kelas' }])).values()].sort((a, b) => a.name.localeCompare(b.name, 'id')));
  const teacherOptions = $derived([...new Map(slots.filter(s => s.teacherId).map(s => [s.teacherId!, { id: s.teacherId!, name: teacherLabel(s) }])).values()].sort((a, b) => a.name.localeCompare(b.name, 'id')));
  const clashCount = $derived(slots.filter(s => s.teacherClash).length);
  function resetFilters() { onlyMine = false; classFilter = ''; teacherFilter = ''; }

  // Grid rows: each session, each shared activity, and lessons without a session, ordered by their earliest start.
  const bandKey = (s: Slot) => s.session ? `sesi-${s.session}` : s.classId ? 'tanpa-sesi' : `kegiatan-${s.activity ?? ''}`;
  const bands = $derived.by(() => {
    const rows = new Map<string, { key: string; label: string; activity: boolean; start: string; session: number }>();
    for (const s of visibleSlots) {
      const key = bandKey(s), row = rows.get(key);
      if (!row) rows.set(key, { key, label: s.session ? `Sesi ${s.session}` : s.classId ? 'Tanpa sesi' : s.activity ?? 'Kegiatan', activity: !s.classId, start: s.startsAt, session: s.session ?? 9 });
      else if (s.startsAt < row.start) row.start = s.startsAt;
    }
    // On a tie a shared activity (a break) comes first: it usually separates two sessions.
    return [...rows.values()].sort((a, b) => a.start.localeCompare(b.start) || Number(b.activity) - Number(a.activity) || a.session - b.session);
  });

  // On phones the list opens at today's day, once per visit, so a guru does not scroll through the week.
  let scrolledToToday = false;
  async function showToday() {
    if (scrolledToToday || wide || !todayDay || todayDay === days[0]) return;
    scrolledToToday = true; await tick();
    document.getElementById(`schedule-day-${todayDay}`)?.closest('section')?.scrollIntoView({ block: 'start' });
  }

  export function discardChanges() { closeDrawer(); }
  // Teachers are read again on every load: classes taught may have changed in menu Guru meanwhile.
  export async function load(next = periodId) {
    loading = true; loadError = '';
    try {
      const query = next ? `?periodId=${encodeURIComponent(next)}` : '';
      const [data, list] = await Promise.all([
        (await request(`/api/schedule${query}`)).json() as Promise<Schedule>,
        admin ? (await request('/api/teachers')).json() as Promise<Teacher[]> : Promise.resolve([])
      ]);
      schedule = data; teachers = list; periodId = data.period?.id ?? '';
      if (!classOptions.some(o => o.id === classFilter)) classFilter = '';
      if (!teacherOptions.some(o => o.id === teacherFilter)) teacherFilter = '';
      void showToday();
    } catch (error) { loadError = error instanceof Error ? error.message : 'Jadwal belum dapat dimuat.'; }
    finally { loading = false; }
  }
  async function changePeriod() { message = ''; await load(periodId); }

  async function openDrawer(next: Mode, slot: Slot | null, event: Event, day = 1) {
    mode = next; editing = slot; formError = '';
    form = slot ? { ...blank, kind: slot.classId ? 'kelas' : 'kegiatan', weekday: String(slot.weekday), startsAt: slot.startsAt, endsAt: slot.endsAt,
      session: slot.session ? String(slot.session) : '', classId: slot.classId ?? '', teacherId: slot.teacherId ?? '', activity: slot.activity ?? '', place: slot.place ?? '' }
      : { ...blank, weekday: String(day), uniform: next === 'uniform' ? uniformOf(day) : '', ...(next === 'slot' && commonTimes ? commonTimes : {}) };
    timesPrefilled = !slot && next === 'slot' && !!commonTimes;
    initial = JSON.stringify(form); open = true;
    await tick(); await drawer?.open(event.currentTarget);
  }
  function closeDrawer() { open = false; editing = null; formError = ''; drawer?.close(); }
  async function requestClose() {
    if (busy) return;
    if (dirty && !await confirmDiscard('Isian jadwal belum disimpan. Tutup formulir dan abaikan isian?')) return;
    closeDrawer();
  }
  // A teacher who does not teach the newly chosen class cannot stay selected.
  $effect(() => { if (form.teacherId && !classTeachers.some(t => t.id === form.teacherId)) form.teacherId = ''; });

  async function save() {
    if (!schedule?.period) return;
    const period = schedule.period;
    if (mode === 'slot') {
      formError = !form.startsAt || !form.endsAt ? 'Isi jam mulai dan jam selesai.' : form.endsAt <= form.startsAt ? 'Jam selesai harus setelah jam mulai.'
        : form.kind === 'kelas' && (editing ? !form.classId : !form.classIds.length) ? 'Pilih kelas.' : form.kind === 'kegiatan' && !form.activity.trim() ? 'Isi nama kegiatan.' : '';
      if (formError) { drawer?.focusFirstInvalid(); return; }
    }
    if (mode === 'copy' && !form.fromPeriodId) { formError = 'Pilih semester sumber.'; drawer?.focusFirstInvalid(); return; }
    if (mode !== 'copy' && editing && !dirty) { closeDrawer(); return; }
    busy = true; formError = '';
    try {
      let text: string;
      if (mode === 'slot') {
        const body = { periodId: period.id, kind: form.kind, weekday: Number(form.weekday), startsAt: form.startsAt, endsAt: form.endsAt, session: form.session ? Number(form.session) : null,
          classId: form.kind === 'kelas' ? form.classId : null, teacherId: form.kind === 'kelas' && form.teacherId ? form.teacherId : null,
          activity: form.kind === 'kegiatan' ? form.activity.trim() : null, place: form.place.trim() || null };
        const many = !editing && form.kind === 'kelas';
        const sent = many ? { ...body, classId: undefined, teacherId: undefined, classes: pickedClasses.map(c => ({ classId: c.id, teacherId: form.teachers[c.id] || null })) } : body;
        const saved = await sendJson(request, editing ? `/api/schedule/${encodeURIComponent(editing.id)}` : '/api/schedule', editing ? 'PUT' : 'POST', sent);
        const name = many ? nameList(pickedClasses.map(c => c.name))
          : form.kind === 'kelas' ? classes.find(c => c.id === form.classId)?.name ?? 'Kelas' : form.activity.trim();
        // A teacher scheduled twice at once is saved anyway; the warning says where else they teach.
        text = [`Jadwal ${name} ${weekdays[body.weekday]} ${body.startsAt} ${editing ? 'diperbarui' : 'ditambahkan'}.`, ...(saved.warnings ?? []).map((w: string) => `Perhatian: ${w}`)].join(' ');
      } else if (mode === 'uniform') {
        const uniform = form.uniform.trim();
        await sendJson(request, '/api/schedule/uniform', 'PUT', { periodId: period.id, weekday: Number(form.weekday), uniform });
        text = uniform ? `Seragam ${weekdays[Number(form.weekday)]}: ${uniform}.` : `Seragam ${weekdays[Number(form.weekday)]} dikosongkan.`;
      } else {
        const result = await sendJson(request, '/api/schedule/copy', 'POST', { fromPeriodId: form.fromPeriodId, toPeriodId: period.id });
        text = [`${result.copied} jadwal disalin.`, result.skipped ? `${result.skipped} dilewati karena kelasnya nonaktif.` : '',
          result.teachersCleared ? `${result.teachersCleared} pengajar dikosongkan karena tidak lagi mengampu kelasnya; periksa kembali.` : ''].filter(Boolean).join(' ');
      }
      busy = false; closeDrawer(); await reportSaved(text);
    } catch (error) { formError = error instanceof Error ? error.message : 'Jadwal belum dapat disimpan.'; drawer?.focusFirstInvalid(); }
    finally { busy = false; }
  }

  async function remove(slot: Slot) {
    if (busy || !await confirm({ title: 'Hapus jadwal?', message: `Jadwal ${slotLabel(slot)} dihapus dari semester ini. Perubahan tercatat di riwayat audit.`, confirm: 'Hapus jadwal', danger: true })) return;
    busy = true;
    try { await sendJson(request, `/api/schedule/${encodeURIComponent(slot.id)}`, 'DELETE'); busy = false; await reportSaved(`Jadwal ${slotLabel(slot)} dihapus.`); }
    catch (error) { failed = true; message = error instanceof Error ? error.message : 'Jadwal belum dapat dihapus.'; await tick(); feedback?.focus(); }
    finally { busy = false; }
  }

  // Hapus lives in the edit form on the week grid, where a card opens that form.
  async function removeEditing() {
    const slot = editing; if (!slot) return;
    closeDrawer(); await remove(slot);
  }

  async function reportSaved(text: string) {
    failed = false; message = '';
    await load(periodId);
    message = loadError ? `${text} Jadwal belum dapat dimuat ulang; muat ulang halaman.` : text;
    await tick(); feedback?.focus();
  }
</script>

{#snippet cardBody(slot: Slot)}
  <span class="schedule-card-title"><strong>{slot.classId ? slot.className : slot.activity}</strong>{#if slot.classId && !guardian && slot.cohortName}<span class="schedule-card-cohort">{slot.cohortName}</span>{/if}</span>
  <span class="schedule-card-time">{slot.startsAt}–{slot.endsAt}</span>
  {#if slot.classId}<span class="schedule-card-meta">{teacherLabel(slot) || 'Pengajar belum ditentukan'}</span>{/if}
  {#if slot.place}<span class="schedule-card-meta">{slot.place}</span>{/if}
  {#if slot.mine || (admin && slot.teacherClash)}<span class="schedule-card-states">{#if slot.mine}<span class="record-state schedule-mine">Jadwal saya</span>{/if}{#if admin && slot.teacherClash}<span class="record-state warn schedule-clash">Pengajar bentrok</span>{/if}</span>{/if}
{/snippet}

<section class="panel" aria-labelledby="schedule-title">
  <div class="records-head">
    <div><h2 id="schedule-title">Jadwal mingguan</h2><p class="muted">{admin ? (wide ? 'Berlaku per semester. Pilih kartu jadwal untuk mengubah atau menghapusnya.' : 'Berlaku per semester. Pengajar dipilih dari guru yang mengampu kelasnya.') : guardian ? 'Jadwal kelas anak Anda. Perubahan jadwal dilakukan oleh pengelola TPQ.' : 'Jadwal yang Anda ajar bertanda “Jadwal saya”.'}</p></div>
    {#if editable}<button class="primary records-add" type="button" disabled={busy || loading} onclick={event => openDrawer('slot', null, event)}><Plus size={18} aria-hidden="true" />Tambah jadwal</button>{/if}
  </div>
  {#if !periods.length}
    <div class="workspace-empty"><CalendarClock size={28} aria-hidden="true" /><h3>Belum ada semester</h3><p>{admin ? 'Tambahkan semester di menu Semester sebelum menyusun jadwal.' : 'Jadwal belum disusun oleh pengelola TPQ.'}</p></div>
  {:else}
    <div class="workspace-toolbar schedule-toolbar">
      <div class="schedule-filters">
        <label>Semester<select bind:value={periodId} onchange={changePeriod} disabled={busy || loading}>{#each periods as period (period.id)}<option value={period.id}>{periodLabel(period)}{period.endsOn < today ? ' (arsip)' : ''}</option>{/each}</select></label>
        {#if admin && classOptions.length}
          <label>Kelas<select bind:value={classFilter} disabled={loading}><option value="">Semua kelas</option>{#each classOptions as option (option.id)}<option value={option.id}>{option.name}</option>{/each}</select></label>
          <label>Pengajar<select bind:value={teacherFilter} disabled={loading}><option value="">Semua pengajar</option>{#each teacherOptions as option (option.id)}<option value={option.id}>{option.name}</option>{/each}</select></label>
        {:else if !admin && !guardian && slots.some(s => s.mine)}
          <label class="schedule-only-mine"><input type="checkbox" bind:checked={onlyMine} />Hanya jadwal saya</label>
        {/if}
      </div>
      <div class="schedule-tools">
        {#if editable && !slots.length && !schedule?.uniforms.length && copySources.length}<button type="button" class="outline" disabled={busy || loading} onclick={event => openDrawer('copy', null, event)}><Copy size={16} aria-hidden="true" />Salin dari semester lain</button>{/if}
        {#if schedule?.period}<a class="outline" href={`/jadwal-kbm?periodId=${encodeURIComponent(schedule.period.id)}`}><Printer size={16} aria-hidden="true" />Cetak / PDF</a>{/if}
      </div>
    </div>
    <p class="records-feedback" class:failed bind:this={feedback} tabindex="-1" role={failed ? 'alert' : 'status'} aria-live="polite">{message}</p>
    {#if loading && !schedule}<p role="status">Memuat jadwal...</p>
    {:else if loadError}<div class="workspace-empty"><h3>Jadwal belum dapat dimuat</h3><p>{loadError}</p><button type="button" class="outline" onclick={() => load(periodId)}>Coba lagi</button></div>
    {:else if schedule?.period}
      {#if admin && !schedule.editable}<p class="schedule-note">Semester ini sudah berakhir. Jadwalnya disimpan sebagai arsip dan hanya dapat dibaca.</p>{/if}
      {#if admin && clashCount}<p class="schedule-note schedule-clash-note">{clashCount} jadwal berlabel “Pengajar bentrok”: pengajarnya terjadwal di kelas lain pada jam yang bertumpuk. Periksa dan ganti pengajar bila perlu.</p>{/if}
      {#if filtered}<p class="schedule-filter-note" role="status">Menampilkan {visibleClassCount} dari {classSlotCount} jadwal kelas. Kegiatan bersama tetap ditampilkan. <button type="button" class="outline" onclick={resetFilters}>Tampilkan semua</button></p>{/if}
      {#if legend.length && !guardian}<ul class="schedule-legend" aria-label="Warna angkatan">{#each legend as item (item.name)}<li style={cohortStyle(item.color)}><span aria-hidden="true"></span>{item.name}</li>{/each}</ul>
        {#if admin && legend.length > 1 && legend.some(item => !item.color)}<p class="muted schedule-legend-note">Angkatan tanpa warna tampil abu-abu muda. Pilih warna tiap angkatan di menu Kelas agar mudah dibedakan.</p>{/if}{/if}
      {#if guardian && !slots.length}<div class="workspace-empty"><CalendarClock size={28} aria-hidden="true" /><h3>Belum ada jadwal untuk kelas anak Anda</h3><p>Jadwal semester ini belum mencakup kelas anak Anda. Hubungi pengelola TPQ bila ada pertanyaan.</p></div>{/if}
      {#if wide && !guardian}
        {#if editable && !schedule.uniforms.length}<p class="muted schedule-legend-note">Seragam belum ditetapkan untuk semua hari. Atur lewat tombol baju di kepala tiap hari.</p>{/if}
        <!-- Week grid: days across, sessions and shared activities down, so gaps and clashes show at a glance. -->
        <!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) -->
        <div class="table-wrap schedule-week-wrap" role="region" aria-label="Jadwal mingguan {periodLabel(schedule.period)}" tabindex="0">
          <table class="schedule-week" style={`--days:${days.length}`}>
            <thead><tr>
              <th scope="col" class="schedule-band"><span class="visually-hidden">Sesi</span></th>
              {#each days as day (day)}
                <th scope="col" class:today={day === todayDay} aria-current={day === todayDay ? 'date' : undefined}>
                  <span class="schedule-week-day"><span id={`schedule-day-${day}`}>{weekdays[day]}</span>{#if day === todayDay}<span class="record-state schedule-today">Hari ini</span>{/if}</span>
                  {#if schedule.uniforms.length || !editable}<span class="schedule-uniform"><Shirt size={14} aria-hidden="true" /><span>{uniformOf(day) || (editable ? 'Seragam belum ditetapkan' : 'Seragam —')}</span></span>{/if}
                  {#if editable}<span class="schedule-day-actions">
                    <button type="button" class="icon-button outline" disabled={busy} onclick={event => openDrawer('uniform', null, event, day)} aria-label={`Ubah seragam ${weekdays[day]}`}><Shirt size={16} aria-hidden="true" /></button>
                    <button type="button" class="icon-button outline" disabled={busy} onclick={event => openDrawer('slot', null, event, day)} aria-label={`Tambah jadwal ${weekdays[day]}`}><Plus size={16} aria-hidden="true" /></button>
                  </span>{/if}
                </th>
              {/each}
            </tr></thead>
            <tbody>
              {#each bands as band (band.key)}
                <tr class:schedule-band-activity={band.activity}>
                  <th scope="row" class="schedule-band">{band.label}</th>
                  {#each days as day (day)}
                    {@const cell = visibleSlots.filter(s => s.weekday === day && bandKey(s) === band.key)}
                    <td class:today={day === todayDay}>
                      {#each cell as slot (slot.id)}
                        {#if editable}<button type="button" class="schedule-card schedule-row" class:schedule-activity={!slot.classId} class:mine={slot.mine} style={slot.classId ? cohortStyle(slot.cohortColor) : undefined} disabled={busy} onclick={event => openDrawer('slot', slot, event)} aria-label={`Ubah jadwal ${slotLabel(slot)}${slot.classId ? `, ${teacherLabel(slot) || 'pengajar belum ditentukan'}` : ''}${slot.place ? `, ${slot.place}` : ''}${slot.teacherClash ? ', pengajar bentrok' : ''}`}>{@render cardBody(slot)}</button>
                        {:else}<div class="schedule-card schedule-row" class:schedule-activity={!slot.classId} class:mine={slot.mine} style={slot.classId ? cohortStyle(slot.cohortColor) : undefined}>{@render cardBody(slot)}</div>{/if}
                      {/each}
                    </td>
                  {/each}
                </tr>
              {:else}
                <tr><td class="schedule-empty-week" colspan={days.length + 1}>{filtered ? 'Tidak ada jadwal yang cocok dengan pilihan ini.' : 'Belum ada jadwal pada semester ini.'}</td></tr>
              {/each}
            </tbody>
          </table>
        </div>
      {:else}
        {#each days as day (day)}
          {@const daySlots = visibleSlots.filter(s => s.weekday === day)}
          <section class="schedule-day" class:today={day === todayDay} aria-labelledby={`schedule-day-${day}`} aria-current={day === todayDay ? 'date' : undefined}>
            <div class="schedule-day-head">
              <h3 id={`schedule-day-${day}`}>{weekdays[day]}</h3>
              {#if day === todayDay}<span class="record-state schedule-today">Hari ini</span>{/if}
              {#if !guardian}<p class="schedule-uniform"><Shirt size={16} aria-hidden="true" /><span>Seragam: {uniformOf(day) || 'belum ditetapkan'}</span></p>{/if}
              {#if editable}<span class="record-actions">
                <button type="button" class="outline" disabled={busy} onclick={event => openDrawer('uniform', null, event, day)} aria-label={`Ubah seragam ${weekdays[day]}`}><Shirt size={16} aria-hidden="true" /><span>Seragam</span></button>
                <button type="button" class="outline" disabled={busy} onclick={event => openDrawer('slot', null, event, day)} aria-label={`Tambah jadwal ${weekdays[day]}`}><Plus size={16} aria-hidden="true" /><span>Jadwal</span></button>
              </span>{/if}
            </div>
            {#if !daySlots.length}<p class="muted schedule-empty">{filtered && slots.some(s => s.weekday === day) ? 'Tidak ada jadwal yang cocok.' : 'Belum ada jadwal.'}</p>
            {:else}
              <!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) -->
              <div class="table-wrap card-wrap" role="region" aria-label={`Jadwal ${weekdays[day]}`} tabindex="0">
                <table class="card-table schedule-table">
                  <colgroup><col class="schedule-col-time" /><col class="schedule-col-session" /><col /><col class="schedule-col-teacher" /><col class="schedule-col-place" />{#if editable}<col class="schedule-col-actions" />{/if}</colgroup>
                  <thead><tr><th scope="col">Waktu</th><th scope="col">Sesi</th><th scope="col">Kelas / kegiatan</th><th scope="col">Pengajar</th><th scope="col">Tempat</th>{#if editable}<th scope="col">Aksi</th>{/if}</tr></thead>
                  <tbody>
                    {#each daySlots as slot (slot.id)}
                      <tr class="schedule-row" class:schedule-activity={!slot.classId} class:mine={slot.mine} style={slot.classId ? cohortStyle(slot.cohortColor) : undefined}>
                        <td class="card-title schedule-time">{slot.startsAt}–{slot.endsAt}{#if slot.mine}<span class="record-state schedule-mine">Jadwal saya</span>{/if}</td>
                        <td data-label="Sesi">{slot.session ?? '—'}</td>
                        <td data-label={slot.classId ? 'Kelas' : 'Kegiatan'}>{#if slot.classId}{slot.className}{#if !guardian && slot.cohortName}<span class="record-meta schedule-cohort"><span class="schedule-dot" aria-hidden="true"></span>{slot.cohortName}</span>{/if}{#if slot.studentNames?.length}<span class="record-meta schedule-students">{slot.studentNames.join(', ')}</span>{/if}{:else}<strong>{slot.activity}</strong>{/if}</td>
                        {#if slot.classId}<td data-label="Pengajar">{teacherLabel(slot) || 'Belum ditentukan'}{#if admin && slot.teacherClash}<span class="record-state warn schedule-clash">Pengajar bentrok</span>{/if}</td>{:else}<td class="schedule-blank" aria-hidden="true"></td>{/if}
                        {#if slot.place}<td data-label="Tempat">{slot.place}</td>{:else}<td class="schedule-blank" data-label="Tempat">—</td>{/if}
                        {#if editable}<td class="card-wide"><span class="record-actions">
                          <button type="button" class="outline" disabled={busy} onclick={event => openDrawer('slot', slot, event)} aria-label={`Ubah jadwal ${slotLabel(slot)}`}><Pencil size={16} aria-hidden="true" /><span>Ubah</span></button>
                          <button type="button" class="outline danger-text" disabled={busy} onclick={() => remove(slot)} aria-label={`Hapus jadwal ${slotLabel(slot)}`}><Trash2 size={16} aria-hidden="true" /><span>Hapus</span></button>
                        </span></td>{/if}
                      </tr>
                    {/each}
                  </tbody>
                </table>
              </div>
            {/if}
          </section>
        {/each}
      {/if}
    {:else}<p role="status">Memuat jadwal...</p>{/if}
  {/if}
</section>

<RecordDrawer bind:this={drawer} id="schedule-form" title={mode === 'copy' ? 'Salin jadwal' : mode === 'uniform' ? `Seragam ${weekdays[Number(form.weekday)]}` : editing ? 'Ubah jadwal' : 'Tambah jadwal'}
  {busy} {dirty} error={formError} submitLabel={mode === 'copy' ? 'Salin jadwal' : mode === 'uniform' ? 'Simpan seragam' : editing ? 'Simpan perubahan' : 'Simpan jadwal'} onsubmit={save} onrequestclose={requestClose}>
  {#if mode === 'copy'}
    <p class="muted">Jadwal dan seragam disalin ke {schedule?.period ? periodLabel(schedule.period) : 'semester ini'}. Kelas nonaktif dilewati; pengajar yang tidak lagi mengampu kelasnya dikosongkan.</p>
    <div class="drawer-fields"><label class="wide">Salin dari<select bind:value={form.fromPeriodId} required disabled={busy}><option value="">Pilih semester</option>{#each copySources as period (period.id)}<option value={period.id}>{periodLabel(period)}</option>{/each}</select></label></div>
  {:else if mode === 'uniform'}
    <div class="drawer-fields"><label class="wide">Seragam<input bind:value={form.uniform} maxlength="60" list="schedule-uniforms" placeholder="Misalnya Batik Abu" autocomplete="off" disabled={busy} /></label></div>
    <p class="muted">Kosongkan untuk menghapus seragam hari ini.</p>
    <datalist id="schedule-uniforms"><option value="Batik Abu"></option><option value="Batik Hitam"></option><option value="Batik Biru"></option></datalist>
  {:else}
    <fieldset class="schedule-kind" disabled={busy}><legend>Jenis</legend>
      <label><input type="radio" bind:group={form.kind} value="kelas" />Kelas</label>
      <label><input type="radio" bind:group={form.kind} value="kegiatan" />Kegiatan</label>
    </fieldset>
    <div class="drawer-fields">
      <label>Hari<select bind:value={form.weekday} disabled={busy}>{#each [1, 2, 3, 4, 5, 6, 7] as day (day)}<option value={String(day)}>{weekdays[day]}</option>{/each}</select></label>
      <label>Sesi<select bind:value={form.session} disabled={busy}><option value="">Tanpa sesi</option><option value="1">1</option><option value="2">2</option><option value="3">3</option></select></label>
      <label>Jam mulai<input type="time" bind:value={form.startsAt} required disabled={busy} /></label>
      <label>Jam selesai<input type="time" bind:value={form.endsAt} required disabled={busy} /></label>
      {#if timesPrefilled}<p class="muted wide schedule-time-note">Jam diisi dari jadwal kelas yang paling sering dipakai. Ubah bila perlu.</p>{/if}
      {#if form.kind === 'kelas' && !editing}
        <fieldset class="wide drawer-group teacher-class-picker schedule-class-picker">
          <legend>Kelas</legend>
          <p class="muted">Centang satu kelas, beberapa kelas, atau semua kelas di satu angkatan. Setiap kelas mendapat jadwal sendiri pada waktu yang sama.</p>
          {#each classGroups as group (group.name)}
            {@const state = groupState(group)}
            <div class="class-pick-group" role="group" aria-label={group.name}>
              <div class="pick-head"><span class="class-pick-title">{group.name}</span>{#if group.classes.length > 1}<button type="button" class="pick-all" disabled={busy} onclick={() => toggleGroup(group)} aria-label={`${state.all ? 'Kosongkan' : 'Pilih semua'} kelas ${group.name}`}>{state.all ? 'Kosongkan' : 'Pilih semua'}</button>{/if}</div>
              <div class="class-pick-options">
                {#each group.classes as cls (cls.id)}
                  <label class="class-pick"><input type="checkbox" checked={form.classIds.includes(cls.id)} disabled={busy} onchange={() => togglePick(cls.id)} /><span>{cls.name}</span></label>
                {/each}
              </div>
            </div>
          {/each}
        </fieldset>
        {#if pickedClasses.length}
          <fieldset class="wide drawer-group schedule-teacher-picker">
            <legend>Pengajar</legend>
            <div class="drawer-fields">
              {#each pickedClasses as cls (cls.id)}
                {@const options = teachersOf(cls.id)}
                <label>{cls.name}<select value={form.teachers[cls.id] ?? ''} onchange={event => { form.teachers = { ...form.teachers, [cls.id]: event.currentTarget.value }; }} disabled={busy || !options.length}><option value="">Belum ditentukan</option>{#each options as teacher (teacher.id)}<option value={teacher.id}>{teacherName(teacher)}</option>{/each}</select>
                  {#if !options.length}<small class="muted">Belum memiliki guru. Atur kelas diampu di menu Guru.</small>{/if}</label>
              {/each}
            </div>
          </fieldset>
        {/if}
      {:else if form.kind === 'kelas'}
        <label class="wide">Kelas<select bind:value={form.classId} required disabled={busy}><option value="">Pilih kelas</option>{#each classGroups as group (group.name)}<optgroup label={group.name}>{#each group.classes as cls (cls.id)}<option value={cls.id}>{cls.name}</option>{/each}</optgroup>{/each}</select></label>
        <label class="wide">Pengajar<select bind:value={form.teacherId} disabled={busy || !form.classId}><option value="">Belum ditentukan</option>{#each classTeachers as teacher (teacher.id)}<option value={teacher.id}>{[teacherGreeting(teacher.gender), teacher.name].filter(Boolean).join(' ')}</option>{/each}</select>
          {#if form.classId && !classTeachers.length}<small class="muted">Kelas ini belum memiliki guru. Atur kelas diampu di menu Guru.</small>{/if}</label>
      {:else}
        <label class="wide">Nama kegiatan<input bind:value={form.activity} maxlength="60" list="schedule-activities" required autocomplete="off" placeholder="Misalnya Istirahat" disabled={busy} /></label>
        <datalist id="schedule-activities"><option value="Istirahat"></option><option value="Ishoma"></option><option value="Evaluasi"></option><option value="Upgrading Guru"></option><option value="Tahsin Bundaku"></option></datalist>
      {/if}
      <label class="wide">Tempat<input bind:value={form.place} maxlength="100" list="schedule-places" autocomplete="off" placeholder="Misalnya Masjid Al-Makmur" disabled={busy} /></label>
      <datalist id="schedule-places">{#each places as place (place)}<option value={place}></option>{/each}</datalist>
    </div>
    {#if editing && editable}<button type="button" class="outline danger-text schedule-delete" disabled={busy} onclick={removeEditing}><Trash2 size={16} aria-hidden="true" />Hapus jadwal ini</button>{/if}
  {/if}
</RecordDrawer>
