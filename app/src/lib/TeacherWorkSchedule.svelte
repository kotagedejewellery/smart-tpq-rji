<script lang="ts">
  import { tick } from 'svelte';
  import { formatDuration, teacherWorkMinutes } from './teacher-attendance';
  import { sendJson, type RequestFn } from './record-workspace';

  // Jam amal: the guru's fixed weekly datang/pulang, read like the TPQ sheet. Only admin edits it.
  export type WorkSchedule = { days: { weekday: number; arrival: string | null; departure: string | null; minutes: number | null }[]; averageMinutes: number | null; weeklyMinutes: number; monthlyMinutes: number };
  let { schedule, teacherId, teacherName, editable, request, onsaved }: {
    schedule: WorkSchedule; teacherId: string; teacherName: string; editable: boolean; request: RequestFn; onsaved: () => void | Promise<void>;
  } = $props();

  const dayNames = ['Senin', 'Selasa', 'Rabu', 'Kamis', "Jum'at", 'Sabtu'];
  let editing = $state(false), busy = $state(false), message = $state(''), failed = $state(false);
  let form = $state(dayNames.map(() => ({ arrival: '', departure: '' })));
  const entryOf = (weekday: number) => schedule.days.find(day => day.weekday === weekday);
  const duration = (minutes: number | null | undefined) => minutes ? formatDuration(minutes) : '-';

  async function startEdit() {
    form = dayNames.map((_, i) => ({ arrival: entryOf(i + 1)?.arrival ?? '', departure: entryOf(i + 1)?.departure ?? '' }));
    editing = true; message = ''; failed = false;
    await tick(); document.getElementById('work-schedule-0-arrival')?.focus();
  }
  // Both times or neither; an empty day has no jam amal, like "-" in the sheet.
  const formIssue = $derived(form.map((day, i) => (day.arrival || day.departure) && (!day.arrival || !day.departure || teacherWorkMinutes(day.arrival, day.departure) === null) ? `${dayNames[i]}: isi jam datang dan pulang yang berbeda, atau kosongkan keduanya.` : '').find(Boolean) ?? '');

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (busy) return;
    if (formIssue) { failed = true; message = formIssue; return; }
    busy = true; message = ''; failed = false;
    try {
      const entries = form.map((day, i) => ({ weekday: i + 1, ...day })).filter(day => day.arrival && day.departure);
      await sendJson(request, '/api/teacher-attendance/schedule', 'PUT', { teacherId, entries });
      editing = false; message = `Jam amal ${teacherName} tersimpan.`;
      await onsaved();
    } catch (err) { failed = true; message = err instanceof Error ? err.message : 'Jam amal tidak dapat disimpan.'; }
    finally { busy = false; await tick(); if (message) document.getElementById('work-schedule-feedback')?.focus(); }
  }
</script>

<section class="work-schedule" aria-labelledby="work-schedule-title">
  <div class="work-schedule-head">
    <h3 id="work-schedule-title">Jam amal</h3>
    {#if editable && !editing}<button type="button" class="outline" onclick={startEdit}>{schedule.days.length ? 'Ubah jam amal' : 'Isi jam amal'}</button>{/if}
  </div>
  <p class="muted">Jadwal tetap datang dan pulang. Rata-rata dihitung dari hari yang terisi; asumsi per bulan = per pekan × 4.</p>
  {#if message}<div id="work-schedule-feedback" tabindex="-1" class="notice" role={failed ? 'alert' : 'status'}>{message}</div>{/if}
  {#if editing}
    <form class="work-schedule-form" onsubmit={save} novalidate>
      <fieldset disabled={busy}><legend class="visually-hidden">Jam datang dan pulang per hari</legend>
        {#each dayNames as name, i (name)}
          <div class="work-schedule-row"><span class="work-day" id={`work-schedule-${i}-label`}>{name}</span>
            <label>Datang<input id={`work-schedule-${i}-arrival`} type="time" bind:value={form[i].arrival} aria-describedby={`work-schedule-${i}-label`}/></label>
            <label>Pulang<input type="time" bind:value={form[i].departure} aria-describedby={`work-schedule-${i}-label`}/></label>
            <span class="work-minutes">{form[i].arrival && form[i].departure ? duration(teacherWorkMinutes(form[i].arrival, form[i].departure)) : '-'}</span>
          </div>
        {/each}
      </fieldset>
      <p class="muted">Kosongkan datang dan pulang pada hari tanpa jam amal.</p>
      <div class="form-actions"><button type="button" class="outline" disabled={busy} onclick={() => { editing = false; message = ''; }}>Batal</button><button class="primary" disabled={busy}>{busy ? 'Menyimpan...' : 'Simpan jam amal'}</button></div>
    </form>
  {:else if schedule.days.length}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) -->
    <div class="table-wrap" role="region" aria-label={`Jam amal ${teacherName}`} tabindex="0">
      <table class="work-schedule-table">
        <thead><tr><th scope="col">Hari</th><th scope="col">Datang</th><th scope="col">Pulang</th><th scope="col">Jam/hari</th></tr></thead>
        <tbody>{#each dayNames as name, i (name)}{@const day = entryOf(i + 1)}<tr><th scope="row">{name}</th><td>{day?.arrival ?? '-'}</td><td>{day?.departure ?? '-'}</td><td class="num">{duration(day?.minutes)}</td></tr>{/each}</tbody>
        <tfoot>
          <tr><th scope="row" colspan="3">Rata-rata jam per hari</th><td class="num">{duration(schedule.averageMinutes)}</td></tr>
          <tr><th scope="row" colspan="3">Asumsi jam per pekan</th><td class="num">{duration(schedule.weeklyMinutes)}</td></tr>
          <tr><th scope="row" colspan="3">Asumsi jam amal per bulan</th><td class="num">{duration(schedule.monthlyMinutes)}</td></tr>
        </tfoot>
      </table>
    </div>
  {:else}
    <p class="workspace-empty">{editable ? 'Jam amal guru ini belum diisi.' : 'Jam amal Anda belum diisi admin.'}</p>
  {/if}
</section>
