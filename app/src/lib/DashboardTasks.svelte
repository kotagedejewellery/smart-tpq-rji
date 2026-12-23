<script lang="ts">
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import CalendarOff from '@lucide/svelte/icons/calendar-off';
  import { formatDate } from './date-format';
  import { teacherGreeting } from './teacher-profile-fields';
  export type TodaySlot = { startsAt: string; endsAt: string; session: number | null; place: string | null; teacherName: string | null; teacherGender: string | null };
  export type TodayClass = { id: string; name: string; draftId: string | null; recorded: number; total: number; submitted: number; schedule?: TodaySlot[] };
  export type PendingGroup = { classId: string; className: string; periodId: string | null; schoolYear: string; semester: number; count: number };
  export type Tasks = { date: string; holiday?: { name: string; kind: string } | null; scheduled?: boolean; uniform?: string | null; hasMoreClasses: boolean; today: TodayClass[]; pending: PendingGroup[] };
  type Checks = { h: boolean | null; session1: boolean | null; session2: boolean | null; session3: boolean | null; ev: boolean | null; tb: boolean | null };
  export type Monitoring = { date: string; period: { id: string } | null; holiday?: { name: string; kind: string } | null; students: { hadir: number; izin: number; sakit: number; alpa: number };
    classes: Record<string, { hadir: number; total: number }>; absent: { studentId: string; name: string; className: string }[];
    streaks: { studentId: string; name: string; className: string; count: number; since: string }[];
    teachers: { id: string; name: string; gender: string | null; sessions: number[]; classes: string[]; record: Checks | null }[];
    backlog: { date: string; classId: string; className: string; teachers: string[]; draft: boolean }[]; backlogMore: boolean;
    holidayReminder?: { missingYears: number[]; changed: { name: string; startsOn: string; endsOn: string; note: string }[] }; presensiOpenMonths?: string[] };
  let { role, tasks, busy, error, onretry, onrecord, onpending, today = '', monitoring = null, monitoringError = '', ondate, onstudent, onteacher, onclassday }: {
    role: string; tasks: Tasks | null; busy: boolean; error: string;
    onretry: () => void;
    onrecord: (event: MouseEvent, item: TodayClass) => void;
    onpending: (event: MouseEvent, group: PendingGroup | null) => void;
    // Admin "Pemantauan harian": any past date, with santri, guru presensi and follow-up lists.
    today?: string; monitoring?: Monitoring | null; monitoringError?: string; ondate?: (date: string) => void;
    onstudent?: (event: MouseEvent, studentId: string) => void; onteacher?: (event: MouseEvent, teacherId: string, date: string) => void;
    onclassday?: (event: MouseEvent, classId: string) => void;
  } = $props();
  const BACKLOG_ROWS = 5;
  let backlogAll = $state(false);
  const admin = $derived(role === 'admin');
  const isToday = $derived(!tasks || !today || tasks.date === today);
  const iso = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const shift = (days: number) => { if (!tasks || !ondate) return; const date = new Date(`${tasks.date}T12:00:00`); date.setDate(date.getDate() + days); const next = iso(date); ondate(next > today ? today : next); };
  const checkLabels: [keyof Checks, string][] = [['h', 'H'], ['session1', 'Sesi 1'], ['session2', 'Sesi 2'], ['session3', 'Sesi 3'], ['ev', 'EV'], ['tb', 'TB']];
  const checked = (record: Checks | null) => record ? checkLabels.filter(([key]) => record[key]).map(([, label]) => label) : [];
  const teacherName = (row: { name: string; gender: string | null }) => [teacherGreeting(row.gender), row.name].filter(Boolean).join(' ');
  const openMonthLabel = (month: string) => new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`));
  const scheduledTeachers = $derived(monitoring ? monitoring.teachers.filter(row => row.classes.length) : []);
  const presentScheduled = $derived(scheduledTeachers.filter(row => checked(row.record).length).length);
  const santriTotal = $derived(monitoring ? monitoring.students.hadir + monitoring.students.izin + monitoring.students.sakit + monitoring.students.alpa : 0);
  const lessonCounts = $derived(tasks ? { sent: tasks.today.filter(item => !item.draftId && item.submitted).length, scheduled: tasks.today.filter(item => item.schedule?.length).length, all: tasks.today.length } : { sent: 0, scheduled: 0, all: 0 });
  const PENDING_ROWS = 5;
  const pendingTotal = $derived(tasks ? tasks.pending.reduce((sum, group) => sum + group.count, 0) : 0);
  const attendance = (item: TodayClass) => { const count = monitoring?.classes[item.id]; return admin && count ? ` · hadir ${count.hadir} dari ${count.total}` : ''; };
  const status = (item: TodayClass) => item.draftId ? `Draf · ${item.recorded} dari ${item.total} tercatat`
    : item.submitted ? (item.submitted > 1 ? `Terkirim · ${item.submitted} pertemuan` : 'Terkirim') + attendance(item) : 'Belum dicatat';
  const todaySummary = $derived.by(() => {
    if (!tasks) return '';
    const none = tasks.today.filter(item => !item.draftId && !item.submitted).length, draft = tasks.today.filter(item => item.draftId).length, sent = tasks.today.filter(item => !item.draftId && item.submitted).length;
    return [`${none} belum dicatat`, `${draft} draf`, `${sent} terkirim`].join(' · ');
  });
  // Today's lessons from the Jadwal KBM; admin also sees who teaches. Unscheduled classes say so only once a jadwal exists.
  const slotText = (slot: TodaySlot) => [`${slot.startsAt}–${slot.endsAt}`, slot.session ? `Sesi ${slot.session}` : '', slot.place ?? '',
    role === 'admin' && slot.teacherName ? [teacherGreeting(slot.teacherGender), slot.teacherName].filter(Boolean).join(' ') : ''].filter(Boolean).join(' · ');
  const scheduleText = (item: TodayClass) => item.schedule?.length ? item.schedule.map(slotText).join('; ') : tasks?.holiday ? 'Libur' : tasks?.scheduled ? 'Tidak terjadwal hari ini' : '';
  const off = (item: TodayClass) => !!tasks?.scheduled && !item.schedule?.length;
  // Tunggakan per kelas, most days first: one line per class instead of one per day. The list arrives newest day first,
  // so a class's first row is its latest day.
  const backlogGroups = $derived.by(() => {
    const groups = new Map<string, { classId: string; className: string; days: number; drafts: number; latest: string; oldest: string; teachers: Set<string> }>();
    for (const row of monitoring?.backlog ?? []) {
      const group = groups.get(row.classId) ?? { classId: row.classId, className: row.className, days: 0, drafts: 0, latest: row.date, oldest: row.date, teachers: new Set<string>() };
      group.days++; if (row.draft) group.drafts++; group.oldest = row.date; row.teachers.forEach(name => group.teachers.add(name));
      groups.set(row.classId, group);
    }
    return [...groups.values()].sort((a, b) => b.days - a.days || a.className.localeCompare(b.className, 'id'))
      .map(group => ({ ...group, teachers: [...group.teachers].sort() }));
  });
  const backlogMeta = (group: { days: number; drafts: number; latest: string; oldest: string; teachers: string[] }) =>
    [group.days > 1 ? `${formatDate(group.oldest)} – ${formatDate(group.latest)}` : formatDate(group.latest, 'weekday'),
      group.drafts && group.drafts < group.days ? `${group.drafts} draf` : '', group.teachers.join(', ')].filter(Boolean).join(' · ');
  const action = (item: TodayClass) => !isToday ? 'Buka kelas' : item.draftId ? 'Lanjutkan draf' : item.submitted ? 'Lihat' : 'Catat hari ini';
</script>

<!-- What needs doing now comes before the monthly report: today's lessons, and for admin the rapor awaiting approval. -->
{#if error}
  <section class="panel task-panel" aria-labelledby="task-title">
    <h2 id="task-title">Hari ini</h2>
    <div class="notice warning"><p role="alert">{error}</p><button class="outline" onclick={onretry} disabled={busy}>Coba lagi</button></div>
  </section>
{:else if !tasks}
  {#if busy}<section class="panel task-panel" aria-busy="true"><h2>Hari ini</h2><p class="muted" role="status">Memuat tugas hari ini...</p></section>{/if}
{:else if tasks.today.length || role === 'admin'}
  <section class="panel task-panel" aria-labelledby="task-title">
    <div class="task-head"><h2 id="task-title">{isToday ? 'Hari ini' : 'Pemantauan harian'}</h2><p class="muted">{formatDate(tasks.date, 'long')}{tasks.uniform && !tasks.holiday ? ` · Seragam ${tasks.uniform}` : ''}</p></div>
    {#if tasks.holiday}<div class="notice holiday-notice"><CalendarOff size={18} aria-hidden="true" /><span><strong>Hari libur: {tasks.holiday.name}.</strong> Pembelajaran dan presensi guru tidak wajib; kelas pengganti tetap dapat dicatat.</span></div>{/if}
    {#if admin && ondate}
      <div class="day-nav" role="group" aria-label="Pilih tanggal pemantauan">
        <button type="button" class="outline icon-button" onclick={() => shift(-1)} disabled={busy} aria-label="Hari sebelumnya"><ChevronLeft size={18} aria-hidden="true" /></button>
        <label><span class="visually-hidden">Tanggal</span><input type="date" max={today} value={tasks.date} disabled={busy} onchange={event => { const value = event.currentTarget.value; if (value) ondate(value > today ? today : value); }} /></label>
        <button type="button" class="outline icon-button" onclick={() => shift(1)} disabled={busy || tasks.date >= today} aria-label="Hari berikutnya"><ChevronRight size={18} aria-hidden="true" /></button>
        {#if !isToday}<button type="button" class="outline" disabled={busy} onclick={() => ondate(today)}>Hari ini</button>{/if}
        {#if busy}<span class="muted" role="status">Memuat...</span>{/if}
      </div>
      {#if monitoringError}<div class="notice warning"><p role="alert">{monitoringError}</p><button class="outline" onclick={onretry} disabled={busy}>Coba lagi</button></div>
      {:else if monitoring}
        <dl class="monitor-figures" aria-label="Ringkasan tanggal ini">
          <div><dt>Pembelajaran terkirim</dt>{#if tasks.holiday}<dd><strong>{lessonCounts.sent}</strong> kelas pengganti</dd>{:else}<dd><strong>{lessonCounts.sent}</strong> dari {tasks.scheduled ? lessonCounts.scheduled : lessonCounts.all} kelas{tasks.scheduled ? ' terjadwal' : ''}</dd>{/if}</div>
          <div><dt>Santri hadir</dt><dd><strong>{monitoring.students.hadir}</strong> dari {santriTotal}</dd><dd class="record-meta">Izin {monitoring.students.izin} · Sakit {monitoring.students.sakit} · Alpa {monitoring.students.alpa}</dd></div>
          <div><dt>Guru presensi</dt>{#if tasks.holiday}<dd>Tidak wajib, hari libur</dd>{:else}<dd><strong>{presentScheduled}</strong> dari {scheduledTeachers.length} terjadwal</dd>{/if}</div>
          <div><dt>Rapor menunggu</dt><dd><strong>{pendingTotal}</strong> rapor</dd></div>
        </dl>
      {/if}
    {/if}
    {#if role === 'admin'}
      <div class="task-group" role="group" aria-labelledby="pending-title">
        <h3 id="pending-title">Menunggu pengesahan</h3>
        {#if pendingTotal}
          <p class="muted">{pendingTotal} rapor sudah diajukan guru dan menunggu pengesahan Anda.</p>
          <ul class="lesson-list task-list">
            {#each tasks.pending.slice(0, PENDING_ROWS) as group, index (`${group.classId}|${group.schoolYear}|${group.semester}`)}
              <li>
                <span class="lesson-list-main"><span class="lesson-list-date">{group.className}</span><span class="record-meta">{group.schoolYear} · semester {group.semester}</span></span>
                <span class="workspace-status" data-state="submitted">{group.count} rapor</span>
                <a class={index === 0 ? 'primary' : 'outline'} href="#rapor-semester" aria-label={`Periksa ${group.count} rapor ${group.className}, ${group.schoolYear} semester ${group.semester}`} onclick={event => onpending(event, group)}>Periksa</a>
              </li>
            {/each}
          </ul>
          {#if tasks.pending.length > PENDING_ROWS}<p class="task-more"><a href="#rapor-semester" onclick={event => onpending(event, null)}>dan {tasks.pending.length - PENDING_ROWS} kelas lainnya di Rapor Santri</a></p>{/if}
        {:else}<p class="muted">Tidak ada rapor yang menunggu pengesahan.</p>{/if}
      </div>
    {/if}
    {#if tasks.today.length}
      <div class="task-group" role="group" aria-labelledby="today-title">
        {#if role === 'admin'}<h3 id="today-title">{isToday ? 'Pembelajaran hari ini' : 'Pembelajaran'}</h3><p class="muted task-summary">{todaySummary}</p>{:else}<h3 id="today-title" class="visually-hidden">Pembelajaran hari ini</h3>{/if}
        {#snippet todayList()}<ul class="lesson-list task-list">
          {#each tasks.today as item (item.id)}
            <li>
              <span class="lesson-list-main"><span class="lesson-list-date">{item.name}</span>{#if scheduleText(item)}<span class="record-meta task-schedule">{scheduleText(item)}</span>{/if}</span>
              <span class="workspace-status" data-state={item.draftId ? 'draft' : item.submitted ? 'submitted' : 'none'}>{status(item)}</span>
              <a class={role === 'admin' || (item.submitted && !item.draftId) || off(item) ? 'outline' : 'primary'} href="#pembelajaran" aria-label={`${action(item)}: ${item.name}`} onclick={event => onrecord(event, item)}>{action(item)}</a>
            </li>
          {/each}
        </ul>{/snippet}
        <!-- Admin follows lessons rather than recording them: a one-line summary, with the per-class list on request. -->
        {#if role === 'admin'}<details class="task-details"><summary>Lihat per kelas</summary>{@render todayList()}</details>{:else}{@render todayList()}{/if}
        {#if tasks.hasMoreClasses}<p class="task-more muted">Hanya 100 kelas pertama yang ditampilkan. Buka Pembelajaran untuk kelas lainnya.</p>{/if}
      </div>
    {/if}
    {#if admin && monitoring && !monitoringError}
      <div class="task-group" role="group" aria-labelledby="teacher-presence-title">
        <h3 id="teacher-presence-title">Presensi guru</h3>
        {#if monitoring.teachers.length}
          <ul class="lesson-list task-list monitor-list">
            {#each monitoring.teachers as row (row.id)}
              {@const marks = checked(row.record)}
              <li>
                <span class="lesson-list-main"><span class="lesson-list-date">{teacherName(row)}</span><span class="record-meta">{row.classes.length ? `Terjadwal ${row.sessions.length ? row.sessions.map(n => `Sesi ${n}`).join(', ') : ''}${row.sessions.length ? ' · ' : ''}${row.classes.join(', ')}` : 'Tidak terjadwal pada hari ini'}{marks.length ? ` · Dicentang: ${marks.join(', ')}` : ''}</span></span>
                <span class="workspace-status" data-state={marks.length ? 'submitted' : 'none'}>{marks.length ? 'Sudah presensi' : 'Belum presensi'}</span>
                <a class="outline" href="#presensi-guru" aria-label={`Buka presensi ${teacherName(row)}`} onclick={event => onteacher?.(event, row.id, tasks.date)}>Buka</a>
              </li>
            {/each}
          </ul>
        {:else}<p class="muted">{monitoring.holiday ? 'Hari libur: tidak ada guru yang wajib presensi.' : monitoring.period ? 'Tidak ada guru yang terjadwal atau mengisi presensi pada tanggal ini.' : 'Tanggal ini di luar semester, jadi tidak ada jadwal guru.'}</p>{/if}
      </div>
      <div class="task-group" role="group" aria-labelledby="attention-title">
        <h3 id="attention-title">Perlu perhatian</h3>
        <h4 class="monitor-subhead">Santri alpa pada tanggal ini</h4>
        {#if monitoring.absent.length}
          <ul class="monitor-names">{#each monitoring.absent as row (row.studentId)}<li><a href="#santri-terakses" onclick={event => onstudent?.(event, row.studentId)}>{row.name}</a> <span class="record-meta">{row.className}</span></li>{/each}</ul>
        {:else}<p class="muted">Tidak ada santri alpa pada pertemuan terkirim tanggal ini.</p>{/if}
        <h4 class="monitor-subhead">Alpa beruntun</h4>
        {#if monitoring.streaks.length}
          <ul class="monitor-names">{#each monitoring.streaks as row (row.studentId)}<li><a href="#santri-terakses" onclick={event => onstudent?.(event, row.studentId)}>{row.name}</a> <span class="record-meta">{row.className} · alpa {row.count} pertemuan terakhir sejak {formatDate(row.since)}</span></li>{/each}</ul>
        {:else}<p class="muted">Tidak ada santri yang alpa 3 pertemuan berturut-turut sampai tanggal ini.</p>{/if}
        <h4 class="monitor-subhead">Tunggakan pembelajaran</h4>
        {#if monitoring.backlog.length}
          <p class="muted">{monitoring.backlog.length}{monitoring.backlogMore ? '+' : ''} hari terjadwal semester ini sebelum tanggal ini belum memiliki pertemuan terkirim, di {backlogGroups.length} kelas. Hari libur tidak dihitung.</p>
          <ul class="lesson-list task-list monitor-list">
            {#each backlogAll ? backlogGroups : backlogGroups.slice(0, BACKLOG_ROWS) as group (group.classId)}
              <li>
                <span class="lesson-list-main"><span class="lesson-list-date">{group.className} · {group.days}{monitoring.backlogMore ? '+' : ''} hari belum dikirim</span><span class="record-meta">{backlogMeta(group)}</span></span>
                <span class="workspace-status" data-state={group.drafts === group.days ? 'draft' : 'none'}>{group.drafts === group.days ? 'Masih draf' : 'Belum dikirim'}</span>
                <a class="outline" href="#pembelajaran" aria-label={`Buka pembelajaran ${group.className}`} onclick={event => onclassday?.(event, group.classId)}>Buka kelas</a>
              </li>
            {/each}
          </ul>
          {#if backlogGroups.length > BACKLOG_ROWS}<button type="button" class="outline task-more" onclick={() => { backlogAll = !backlogAll; }} aria-expanded={backlogAll}>{backlogAll ? 'Tampilkan lebih sedikit' : `Lihat semua (${backlogGroups.length} kelas)`}</button>{/if}
        {:else}<p class="muted">{monitoring.period ? 'Semua hari terjadwal semester ini sudah memiliki pertemuan terkirim.' : 'Tanggal ini di luar semester.'}</p>{/if}
        {#if monitoring.presensiOpenMonths?.length}
          <h4 class="monitor-subhead">Pengisian presensi guru</h4>
          <p class="muted">Pengisian presensi oleh guru masih dibuka untuk {monitoring.presensiOpenMonths.map(openMonthLabel).join(' dan ')}. Tutup kembali bila presensi bulan itu sudah lengkap.</p>
          <a class="outline task-more" href="#presensi-guru">Kelola di Presensi Guru</a>
        {/if}
        {#if monitoring.holidayReminder?.missingYears.length || monitoring.holidayReminder?.changed.length}
          {@const reminder = monitoring.holidayReminder}
          <h4 class="monitor-subhead">Hari libur</h4>
          <ul class="monitor-names">
            {#if reminder.missingYears.length}<li>Daftar libur nasional SKB tahun {reminder.missingYears.join(' dan ')} belum tersedia di aplikasi. <span class="record-meta">Isi libur tahun itu secara manual, atau minta pengelola sistem memperbarui daftar SKB.</span></li>{/if}
            {#each reminder.changed as row (`${row.startsOn}-${row.name}`)}<li>{row.name} <span class="record-meta">{formatDate(row.startsOn)}{row.endsOn !== row.startsOn ? ` – ${formatDate(row.endsOn)}` : ''} · {row.note}</span></li>{/each}
          </ul>
          <a class="outline task-more" href="#periode">Periksa di menu Semester</a>
        {/if}
      </div>
    {/if}
  </section>
{/if}
