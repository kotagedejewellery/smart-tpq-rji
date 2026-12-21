<script lang="ts">
  import { onMount } from 'svelte';
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import CalendarOff from '@lucide/svelte/icons/calendar-off';
  import { formatDate } from './date-format';
  import { weekdays } from './schedule-colors';
  import { teacherGreeting } from './teacher-profile-fields';
  import type { RequestFn } from './record-workspace';

  // Wali dashboard "Catatan harian": for the chosen day (today by default), each child's sent lesson record, or the
  // lesson time from the Jadwal KBM while the ustadz/ah has not sent it yet. Drafts are never shown. A hari libur has no lesson.
  type Slot = { weekday: number; startsAt: string; endsAt: string; session: number | null; classId: string | null; className: string | null;
    teacherName: string | null; teacherGender: string | null; place: string | null; studentNames?: string[] | null };
  type Holiday = { startsOn: string; endsOn: string; name: string };
  type Schedule = { period: { startsOn: string; endsOn: string } | null; slots: Slot[]; holidays?: Holiday[] };
  type Student = { id: string; name: string; classId: string | null; className: string | null };
  type DailyEntry = { id: string; date: string; number: number; className: string; attendance: string | null; jilid: string | null; page: number | null;
    fluency: string | null; adab?: string | null; note: string | null; teacherName?: string | null; teacherGender?: string | null };
  let { request, students, progress }: { request: RequestFn; students: Student[]; progress: (studentId: string) => Promise<DailyEntry[]> } = $props();

  const iso = (date: Date) => date.toLocaleDateString('en-CA');
  const today = iso(new Date());
  let day = $state(today);
  let schedule = $state<Schedule | null>(null), scheduleFailed = $state(false);
  let records = $state<Record<string, DailyEntry[] | 'loading' | 'error'>>({});

  onMount(async () => {
    try { schedule = await (await request('/api/schedule')).json() as Schedule; }
    catch { scheduleFailed = true; }
  });
  async function load(student: Student) {
    records[student.id] = 'loading';
    try { records[student.id] = await progress(student.id); } catch { records[student.id] = 'error'; }
  }
  $effect(() => { for (const student of students) if (!(student.id in records)) void load(student); });

  const shift = (days: number) => { const date = new Date(`${day}T12:00:00`); date.setDate(date.getDate() + days); const next = iso(date); day = next > today ? today : next; };
  const weekdayOf = (value: string) => new Date(`${value}T12:00:00`).getDay() || 7;
  const running = (value: string) => !!schedule?.period && schedule.period.startsOn <= value && schedule.period.endsOn >= value;
  const holidayOn = (value: string) => schedule?.holidays?.find(h => h.startsOn <= value && h.endsOn >= value) ?? null;
  const holiday = $derived(holidayOn(day));
  const slotsFor = (student: Student, value: string) => running(value) && !holidayOn(value) ? (schedule?.slots ?? []).filter(slot => slot.classId && slot.classId === student.classId && slot.weekday === weekdayOf(value)).sort((a, b) => a.startsAt.localeCompare(b.startsAt)) : [];
  const teacher = (name: string | null | undefined, gender: string | null | undefined) => name ? [teacherGreeting(gender), name].filter(Boolean).join(' ') : '';
  const time = (slot: Slot) => [`${slot.startsAt}–${slot.endsAt}`, slot.session ? `Sesi ${slot.session}` : '', slot.place ?? ''].filter(Boolean).join(' · ');
  function emptyText(student: Student) {
    const slots = slotsFor(student, day);
    if (holidayOn(day)) return 'Tidak ada catatan pada hari libur ini.';
    if (slots.length) return `Belum ada catatan dari ustadz/ah untuk jadwal ${slots.map(time).join(', ')}.${day === today ? ' Catatan tampil setelah ustadz/ah mengirimnya.' : ''}`;
    if (schedule && running(day)) return day === today ? 'Tidak ada jadwal mengaji hari ini.' : 'Tidak ada jadwal mengaji pada tanggal ini.';
    return 'Belum ada catatan pada tanggal ini.';
  }
  // Today without any lesson for the children: the next date with one, skipping hari libur, within the semester.
  const next = $derived.by(() => {
    if (day !== today || !schedule || !running(today) || students.some(student => slotsFor(student, today).length)) return null;
    const classes = schedule.slots.filter(slot => slot.classId);
    // The date is named when a holiday was passed over, so "Senin" does not read as the coming Monday.
    let skipped = false;
    for (let i = 1; i <= 60; i++) {
      const date = new Date(`${today}T12:00:00`); date.setDate(date.getDate() + i);
      const value = iso(date);
      if (!running(value)) return null;
      if (holidayOn(value)) { skipped = true; continue; }
      const slot = classes.filter(s => s.weekday === weekdayOf(value)).sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
      if (slot) return { ...slot, date: value, skipped: skipped || i > 7 };
    }
    return null;
  });
</script>

{#if students.length}
  <section class="panel task-panel guardian-today" aria-labelledby="guardian-today-title">
    <div class="task-head"><h2 id="guardian-today-title">{day === today ? 'Hari ini' : 'Catatan harian'}</h2><p class="muted">{formatDate(day, 'long')}</p></div>
    <div class="guardian-day-nav" role="group" aria-label="Pilih tanggal catatan">
      <button type="button" class="outline icon-button" onclick={() => shift(-1)} aria-label="Hari sebelumnya"><ChevronLeft size={18} aria-hidden="true" /></button>
      <label><span class="visually-hidden">Tanggal</span><input type="date" max={today} value={day} onchange={event => { const value = event.currentTarget.value; if (value) day = value > today ? today : value; }} /></label>
      <button type="button" class="outline icon-button" onclick={() => shift(1)} disabled={day >= today} aria-label="Hari berikutnya"><ChevronRight size={18} aria-hidden="true" /></button>
      {#if day !== today}<button type="button" class="outline" onclick={() => { day = today; }}>Hari ini</button>{/if}
    </div>
    {#if holiday}<div class="notice holiday-notice"><CalendarOff size={18} aria-hidden="true" /><span><strong>Libur: {holiday.name}.</strong> Tidak ada jadwal mengaji pada hari ini.</span></div>{/if}
    <ul class="guardian-daily" aria-live="polite">
      {#each students as student (student.id)}
        {@const info = records[student.id]}
        <li>
          <p class="guardian-daily-name"><strong>{student.name}</strong><span class="record-meta">{student.className ?? 'Belum ada kelas'}</span></p>
          {#if !info || info === 'loading'}<p class="muted" role="status">Memuat catatan...</p>
          {:else if info === 'error'}<p role="alert">Catatan {student.name} tidak dapat dimuat. <button type="button" class="outline" onclick={() => load(student)}>Coba lagi</button></p>
          {:else}
            {@const entries = info.filter(entry => entry.date === day).sort((a, b) => a.number - b.number)}
            {#each entries as entry (entry.id)}
              <div class="guardian-daily-entry">
                <dl class="guardian-daily-facts">
                  <div><dt>Kehadiran</dt><dd><span class="attendance-tag" data-attendance={entry.attendance ?? ''}>{entry.attendance ?? '-'}</span></dd></div>
                  {#if entry.attendance === 'Hadir'}
                    <div><dt>Bacaan</dt><dd>{[entry.jilid ? `Jilid ${entry.jilid}` : '', entry.page != null ? `hal. ${entry.page}` : ''].filter(Boolean).join(', ') || '-'}</dd></div>
                    <div><dt>Kelancaran</dt><dd>{entry.fluency ?? '-'}</dd></div>
                    <div><dt>Adab</dt><dd>{entry.adab ?? '-'}</dd></div>
                  {/if}
                </dl>
                {#if entry.note?.trim()}<p class="guardian-daily-note">Catatan: <q>{entry.note}</q></p>{/if}
                <p class="record-meta">{[entry.teacherName ? `Dicatat ${teacher(entry.teacherName, entry.teacherGender)}` : '', `${entry.className}, pertemuan ${entry.number}`].filter(Boolean).join(' · ')}</p>
              </div>
            {:else}
              <p class="muted">{emptyText(student)}</p>
            {/each}
          {/if}
        </li>
      {/each}
    </ul>
    {#if next}<p class="guardian-today-next">Jadwal berikutnya {weekdays[next.weekday]}{next.skipped ? `, ${formatDate(next.date)}` : ''} pukul {next.startsAt}{next.studentNames?.length ? ` untuk ${next.studentNames.join(', ')}` : ''}.</p>{/if}
    {#if scheduleFailed}<p class="muted">Jadwal KBM belum dapat dimuat; catatan tetap ditampilkan.</p>{/if}
  </section>
{/if}
