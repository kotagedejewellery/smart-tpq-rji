<script lang="ts">
  import { formatDate } from './date-format';
  import { teacherGreeting } from './teacher-profile-fields';
  export type TodaySlot = { startsAt: string; endsAt: string; session: number | null; place: string | null; teacherName: string | null; teacherGender: string | null };
  export type TodayClass = { id: string; name: string; draftId: string | null; recorded: number; total: number; submitted: number; schedule?: TodaySlot[] };
  export type PendingGroup = { classId: string; className: string; periodId: string | null; schoolYear: string; semester: number; count: number };
  export type Tasks = { date: string; scheduled?: boolean; uniform?: string | null; hasMoreClasses: boolean; today: TodayClass[]; pending: PendingGroup[] };
  let { role, tasks, busy, error, onretry, onrecord, onpending }: {
    role: string; tasks: Tasks | null; busy: boolean; error: string;
    onretry: () => void;
    onrecord: (event: MouseEvent, item: TodayClass) => void;
    onpending: (event: MouseEvent, group: PendingGroup | null) => void;
  } = $props();
  const PENDING_ROWS = 5;
  const pendingTotal = $derived(tasks ? tasks.pending.reduce((sum, group) => sum + group.count, 0) : 0);
  const status = (item: TodayClass) => item.draftId ? `Draf · ${item.recorded} dari ${item.total} tercatat`
    : item.submitted ? (item.submitted > 1 ? `Terkirim · ${item.submitted} pertemuan` : 'Terkirim') : 'Belum dicatat';
  const todaySummary = $derived.by(() => {
    if (!tasks) return '';
    const none = tasks.today.filter(item => !item.draftId && !item.submitted).length, draft = tasks.today.filter(item => item.draftId).length, sent = tasks.today.filter(item => !item.draftId && item.submitted).length;
    return [`${none} belum dicatat`, `${draft} draf`, `${sent} terkirim`].join(' · ');
  });
  // Today's lessons from the Jadwal KBM; admin also sees who teaches. Unscheduled classes say so only once a jadwal exists.
  const slotText = (slot: TodaySlot) => [`${slot.startsAt}–${slot.endsAt}`, slot.session ? `Sesi ${slot.session}` : '', slot.place ?? '',
    role === 'admin' && slot.teacherName ? [teacherGreeting(slot.teacherGender), slot.teacherName].filter(Boolean).join(' ') : ''].filter(Boolean).join(' · ');
  const scheduleText = (item: TodayClass) => item.schedule?.length ? item.schedule.map(slotText).join('; ') : tasks?.scheduled ? 'Tidak terjadwal hari ini' : '';
  const off = (item: TodayClass) => !!tasks?.scheduled && !item.schedule?.length;
  const action = (item: TodayClass) => item.draftId ? 'Lanjutkan draf' : item.submitted ? 'Lihat' : 'Catat hari ini';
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
    <div class="task-head"><h2 id="task-title">Hari ini</h2><p class="muted">{formatDate(tasks.date, 'long')}{tasks.uniform ? ` · Seragam ${tasks.uniform}` : ''}</p></div>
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
        {#if role === 'admin'}<h3 id="today-title">Pembelajaran hari ini</h3><p class="muted task-summary">{todaySummary}</p>{:else}<h3 id="today-title" class="visually-hidden">Pembelajaran hari ini</h3>{/if}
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
  </section>
{/if}
