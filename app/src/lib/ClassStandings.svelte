<script lang="ts">
  import { onMount } from 'svelte';
  import type { RequestFn } from './record-workspace';

  // Dashboard guru: 3 santri terbaik dan terendah per kelas yang diampu, from this month's submitted lessons.
  type Standing = { studentId: string; name: string; meetings: number; attendancePercent: number; fluencyPercent: number | null; adabPercent: number | null; score: number };
  type ClassStanding = { classId: string; className: string; month: string; minMeetings: number; top: Standing[]; bottom: Standing[]; ranked: number; unranked: number };
  let { request, onopen }: { request: RequestFn; onopen: (studentId: string, event: MouseEvent) => void } = $props();

  let classes = $state<ClassStanding[]>([]), loaded = $state(false), failed = $state(false), busy = $state(false);
  const today = new Date().toLocaleDateString('en-CA');
  const monthLabel = (month: string) => new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`));
  const value = (percent: number | null) => percent === null ? '—' : `${percent}%`;

  async function load() {
    busy = true; failed = false;
    try { classes = await (await request(`/api/dashboard/standings?${new URLSearchParams({ date: today })}`)).json(); }
    catch { failed = true; }
    finally { busy = false; loaded = true; }
  }
  onMount(load);
</script>

{#snippet list(title: string, rows: Standing[], kind: 'top' | 'bottom')}
  <div class={`standing-list ${kind}`}>
    <h4>{title}</h4>
    <ol>
      {#each rows as row (row.studentId)}
        <li>
          <button type="button" class="link-button" onclick={event => onopen(row.studentId, event)}>{row.name}</button>
          <span class="standing-score" aria-label={`Skor ${row.score}`}>{row.score}</span>
          <span class="standing-parts">Hadir {value(row.attendancePercent)} · Lancar {value(row.fluencyPercent)} · Adab baik {value(row.adabPercent)}</span>
        </li>
      {/each}
    </ol>
  </div>
{/snippet}

{#if loaded && (failed || classes.length)}
  <section class="panel class-standings" aria-labelledby="class-standings-title" aria-busy={busy}>
    <h2 id="class-standings-title">Santri terbaik dan terendah</h2>
    <p class="muted">{classes[0] ? `${monthLabel(classes[0].month)}. ` : ''}Skor = rata-rata kehadiran, kelancaran, dan adab baik dari pertemuan terkirim{classes[0] ? `; santri dengan kurang dari ${classes[0].minMeetings} pertemuan tercatat belum diperingkat` : ''}.</p>
    {#if failed}<div class="notice" role="alert">Peringkat santri tidak dapat dimuat. <button type="button" class="outline" disabled={busy} onclick={load}>Coba lagi</button></div>{/if}
    {#each classes as cls (cls.classId)}
      <section class="standing-class" aria-label={`Peringkat kelas ${cls.className}`}>
        <h3>{cls.className}</h3>
        {#if cls.ranked}
          <div class="standing-lists">
            {@render list('Terbaik', cls.top, 'top')}
            {#if cls.bottom.length}{@render list('Terendah', cls.bottom, 'bottom')}{:else}<p class="muted standing-few">Santri yang diperingkat baru {cls.ranked}, jadi belum ada daftar terendah.</p>{/if}
          </div>
        {:else}<p class="workspace-empty">Belum ada santri dengan minimal {cls.minMeetings} pertemuan tercatat bulan ini.</p>{/if}
        {#if cls.unranked && cls.ranked}<p class="muted">{cls.unranked} santri belum diperingkat karena pertemuannya kurang dari {cls.minMeetings}.</p>{/if}
      </section>
    {/each}
  </section>
{/if}
