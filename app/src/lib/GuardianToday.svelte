<script lang="ts">
  import { onMount } from 'svelte';
  import { formatDate } from './date-format';
  import { weekdays } from './schedule-colors';
  import { teacherGreeting } from './teacher-profile-fields';
  import type { RequestFn } from './record-workspace';

  // Wali dashboard "Hari ini": the child's lessons today from the Jadwal KBM (read-only, no teacher uniform).
  type Slot = { weekday: number; startsAt: string; endsAt: string; session: number | null; classId: string | null; className: string | null;
    teacherName: string | null; teacherGender: string | null; place: string | null; studentNames?: string[] | null };
  type Schedule = { period: { startsOn: string; endsOn: string } | null; slots: Slot[] };
  let { request }: { request: RequestFn } = $props();

  const today = new Date().toLocaleDateString('en-CA');
  const weekday = new Date().getDay() || 7;
  let lessons = $state<Slot[]>([]), next = $state<Slot | null>(null), loaded = $state(false), failed = $state(false);

  onMount(async () => {
    try {
      const data = await (await request('/api/schedule')).json() as Schedule;
      const running = !!data.period && data.period.startsOn <= today && data.period.endsOn >= today;
      const classes = running ? data.slots.filter(s => s.classId) : [];
      lessons = classes.filter(s => s.weekday === weekday);
      // The next lesson day this week (or the first one next week), so an empty day still tells the parent when to come.
      const later = [...classes].sort((a, b) => ((a.weekday - weekday + 7) % 7 || 7) - ((b.weekday - weekday + 7) % 7 || 7) || a.startsAt.localeCompare(b.startsAt));
      next = lessons.length ? null : later[0] ?? null;
    } catch { failed = true; }
    finally { loaded = true; }
  });
  const teacher = (s: Slot) => s.teacherName ? [teacherGreeting(s.teacherGender), s.teacherName].filter(Boolean).join(' ') : '';
  const detail = (s: Slot) => [`${s.startsAt}–${s.endsAt}`, s.session ? `Sesi ${s.session}` : '', s.place ?? '', teacher(s)].filter(Boolean).join(' · ');
</script>

{#if loaded && !failed && (lessons.length || next)}
  <section class="panel task-panel guardian-today" aria-labelledby="guardian-today-title">
    <div class="task-head"><h2 id="guardian-today-title">Hari ini</h2><p class="muted">{formatDate(today, 'long')}</p></div>
    {#if lessons.length}
      <ul class="lesson-list task-list">
        {#each lessons as slot (`${slot.classId}-${slot.startsAt}`)}
          <li>
            <span class="lesson-list-main"><span class="lesson-list-date">{slot.studentNames?.length ? `${slot.studentNames.join(', ')} · ${slot.className}` : slot.className}</span><span class="record-meta task-schedule">{detail(slot)}</span></span>
          </li>
        {/each}
      </ul>
    {:else if next}
      <p class="guardian-today-next">Tidak ada jadwal mengaji hari ini. Jadwal berikutnya {weekdays[next.weekday]} pukul {next.startsAt}{next.studentNames?.length ? ` untuk ${next.studentNames.join(', ')}` : ''}.</p>
    {/if}
  </section>
{/if}
