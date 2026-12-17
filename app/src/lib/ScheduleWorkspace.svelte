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
  const blank = { kind: 'kelas', weekday: '1', startsAt: '', endsAt: '', session: '', classId: '', teacherId: '', activity: '', place: '', uniform: '', fromPeriodId: '' };
  let form = $state({ ...blank }), initial = $state('');
  const dirty = $derived(open && JSON.stringify(form) !== initial);
  $effect(() => onchange(dirty, busy));

  const periodLabel = (p: Period) => `${p.schoolYear} · Semester ${p.semester}`;
  const today = new Date().toLocaleDateString('en-CA');
  const teacherLabel = (slot: Slot) => slot.teacherName ? [teacherGreeting(slot.teacherGender), slot.teacherName].filter(Boolean).join(' ') : '';
  const slotLabel = (slot: Slot) => `${weekdays[slot.weekday]} ${slot.startsAt} ${slot.className ?? slot.activity}`;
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
  const classTeachers = $derived(teachers.filter(t => t.enabled && t.classes.some(c => c.id === form.classId)));
  const copySources = $derived(periods.filter(p => p.id !== schedule?.period?.id));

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
    } catch (error) { loadError = error instanceof Error ? error.message : 'Jadwal belum dapat dimuat.'; }
    finally { loading = false; }
  }
  async function changePeriod() { message = ''; await load(periodId); }

  async function openDrawer(next: Mode, slot: Slot | null, event: Event, day = 1) {
    mode = next; editing = slot; formError = '';
    form = slot ? { ...blank, kind: slot.classId ? 'kelas' : 'kegiatan', weekday: String(slot.weekday), startsAt: slot.startsAt, endsAt: slot.endsAt,
      session: slot.session ? String(slot.session) : '', classId: slot.classId ?? '', teacherId: slot.teacherId ?? '', activity: slot.activity ?? '', place: slot.place ?? '' }
      : { ...blank, weekday: String(day), uniform: next === 'uniform' ? uniformOf(day) : '' };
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
        : form.kind === 'kelas' && !form.classId ? 'Pilih kelas.' : form.kind === 'kegiatan' && !form.activity.trim() ? 'Isi nama kegiatan.' : '';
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
        const saved = await sendJson(request, editing ? `/api/schedule/${encodeURIComponent(editing.id)}` : '/api/schedule', editing ? 'PUT' : 'POST', body);
        const name = form.kind === 'kelas' ? classes.find(c => c.id === form.classId)?.name ?? 'Kelas' : form.activity.trim();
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
    if (busy || !await confirm({ title: 'Hapus jadwal?', message: `Jadwal ${slotLabel(slot)}–${slot.endsAt} dihapus dari semester ini. Perubahan tercatat di riwayat audit.`, confirm: 'Hapus jadwal', danger: true })) return;
    busy = true;
    try { await sendJson(request, `/api/schedule/${encodeURIComponent(slot.id)}`, 'DELETE'); busy = false; await reportSaved(`Jadwal ${slotLabel(slot)} dihapus.`); }
    catch (error) { failed = true; message = error instanceof Error ? error.message : 'Jadwal belum dapat dihapus.'; await tick(); feedback?.focus(); }
    finally { busy = false; }
  }

  async function reportSaved(text: string) {
    failed = false; message = '';
    await load(periodId);
    message = loadError ? `${text} Jadwal belum dapat dimuat ulang; muat ulang halaman.` : text;
    await tick(); feedback?.focus();
  }
</script>

<section class="panel" aria-labelledby="schedule-title">
  <div class="records-head">
    <div><h2 id="schedule-title">Jadwal Kegiatan Belajar Mengajar (KBM)</h2><p class="muted">{admin ? 'Jadwal berlaku per semester. Pengajar dipilih dari guru yang mengampu kelasnya.' : guardian ? 'Jadwal kelas anak Anda saat ini. Perubahan jadwal dilakukan oleh pengelola TPQ.' : 'Jadwal Anda ditandai “Jadwal saya”. Perubahan jadwal dilakukan oleh pengelola TPQ.'}</p></div>
    {#if editable}<button class="primary records-add" type="button" disabled={busy || loading} onclick={event => openDrawer('slot', null, event)}><Plus size={18} aria-hidden="true" />Tambah jadwal</button>{/if}
  </div>
  {#if !periods.length}
    <div class="workspace-empty"><CalendarClock size={28} aria-hidden="true" /><h3>Belum ada semester</h3><p>{admin ? 'Tambahkan semester di menu Semester sebelum menyusun jadwal.' : 'Jadwal belum disusun oleh pengelola TPQ.'}</p></div>
  {:else}
    <div class="workspace-toolbar schedule-toolbar">
      <label>Semester<select bind:value={periodId} onchange={changePeriod} disabled={busy || loading}>{#each periods as period (period.id)}<option value={period.id}>{periodLabel(period)}{period.endsOn < today ? ' (arsip)' : ''}</option>{/each}</select></label>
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
      {#if legend.length}<ul class="schedule-legend" aria-label="Warna angkatan">{#each legend as item (item.name)}<li style={cohortStyle(item.color)}><span aria-hidden="true"></span>{item.name}</li>{/each}</ul>{/if}
      {#if guardian && !slots.length}<div class="workspace-empty"><CalendarClock size={28} aria-hidden="true" /><h3>Belum ada jadwal untuk kelas anak Anda</h3><p>Jadwal semester ini belum mencakup kelas anak Anda. Hubungi pengelola TPQ bila ada pertanyaan.</p></div>{/if}
      {#each days as day (day)}
        {@const daySlots = slots.filter(s => s.weekday === day)}
        <section class="schedule-day" aria-labelledby={`schedule-day-${day}`}>
          <div class="schedule-day-head">
            <h3 id={`schedule-day-${day}`}>{weekdays[day]}</h3>
            {#if !guardian}<p class="schedule-uniform"><Shirt size={16} aria-hidden="true" /><span>Seragam: {uniformOf(day) || 'belum ditetapkan'}</span></p>{/if}
            {#if editable}<span class="record-actions">
              <button type="button" class="outline" disabled={busy} onclick={event => openDrawer('uniform', null, event, day)} aria-label={`Ubah seragam ${weekdays[day]}`}><Shirt size={16} aria-hidden="true" /><span>Seragam</span></button>
              <button type="button" class="outline" disabled={busy} onclick={event => openDrawer('slot', null, event, day)} aria-label={`Tambah jadwal ${weekdays[day]}`}><Plus size={16} aria-hidden="true" /><span>Jadwal</span></button>
            </span>{/if}
          </div>
          {#if !daySlots.length}<p class="muted schedule-empty">Belum ada jadwal.</p>
          {:else}
            <!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) -->
            <div class="table-wrap card-wrap" role="region" aria-label={`Jadwal ${weekdays[day]}`} tabindex="0">
              <table class="card-table schedule-table">
                <thead><tr><th scope="col">Waktu</th><th scope="col">Sesi</th><th scope="col">Angkatan</th><th scope="col">Kelas / kegiatan</th><th scope="col">Pengajar</th><th scope="col">Tempat</th>{#if editable}<th scope="col">Aksi</th>{/if}</tr></thead>
                <tbody>
                  {#each daySlots as slot (slot.id)}
                    <tr class="schedule-row" class:schedule-activity={!slot.classId} class:mine={slot.mine} style={slot.classId ? cohortStyle(slot.cohortColor) : undefined}>
                      <td class="card-title schedule-time">{slot.startsAt}–{slot.endsAt}{#if slot.mine}<span class="record-state schedule-mine">Jadwal saya</span>{/if}</td>
                      <td data-label="Sesi">{slot.session ?? '—'}</td>
                      <td data-label="Angkatan">{slot.classId ? slot.cohortName ?? '—' : '—'}</td>
                      <td data-label={slot.classId ? 'Kelas' : 'Kegiatan'}>{#if slot.classId}{slot.className}{#if slot.studentNames?.length}<span class="record-meta schedule-students">{slot.studentNames.join(', ')}</span>{/if}{:else}<strong>{slot.activity}</strong>{/if}</td>
                      <td data-label="Pengajar">{slot.classId ? teacherLabel(slot) || 'Belum ditentukan' : '—'}{#if admin && slot.teacherClash}<span class="record-state warn schedule-clash" title="Pengajar ini terjadwal di kelas lain pada jam yang bertumpuk.">Pengajar bentrok</span>{/if}</td>
                      <td data-label="Tempat">{slot.place ?? '—'}</td>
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
      {#if form.kind === 'kelas'}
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
  {/if}
</RecordDrawer>
