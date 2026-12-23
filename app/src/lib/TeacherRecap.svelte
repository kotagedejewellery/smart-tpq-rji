<script lang="ts">
  import Download from '@lucide/svelte/icons/download';
  import Printer from '@lucide/svelte/icons/printer';
  import { tick, untrack } from 'svelte';
  import { formatDuration } from './teacher-attendance';
  import { sendJson, type Ask, type RequestFn } from './record-workspace';

  // Admin: kehadiran and jam amal of every guru for one month, with Excel and print.
  type Row = { teacherId: string; name: string; hadir: number; totalJam: number; scheduledDays: number; percent: number | null; averageMinutes: number | null; weeklyMinutes: number; monthlyMinutes: number };
  let { request, confirm, initialMonth, revision = 0, onopen, onaccess }: { request: RequestFn; confirm: Ask; initialMonth: string; revision?: number;
    onopen: (teacherId: string, month: string) => void; onaccess?: (openMonths: string[]) => void } = $props();

  let month = $state(''), loaded = $state(''), rows = $state<Row[]>([]), busy = $state(false), error = $state('');
  // Whether guru may fill missed days of the shown month themselves (admin opens and closes it).
  let open = $state(false), toggling = $state(false), accessMessage = $state(''), accessFailed = $state(false), accessBox = $state<HTMLElement>();
  const currentMonth = new Date().toLocaleDateString('en-CA').slice(0, 7);
  $effect.pre(() => { if (!month) month = initialMonth; });
  const label = (value: string) => new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}-01T00:00:00Z`));
  const duration = (minutes: number | null) => minutes ? formatDuration(minutes) : '-';
  const percent = (value: number | null) => value === null ? '-' : `${value.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;

  async function load() {
    if (busy || !/^\d{4}-\d{2}$/.test(month)) return;
    const wanted = month; busy = true; error = '';
    try {
      const recap = await (await request(`/api/teacher-attendance/recap?${new URLSearchParams({ month: wanted })}`)).json() as { month: string; open: boolean; openMonths?: string[]; teachers: Row[] };
      if (recap.month !== loaded) accessMessage = '';
      rows = recap.teachers; open = recap.open; loaded = recap.month;
      if (recap.openMonths) onaccess?.(recap.openMonths);
    } catch (err) { error = err instanceof Error ? err.message : 'Rekap guru tidak dapat dimuat.'; }
    finally { busy = false; }
  }
  // Opening or closing says what guru will be able to do before it is saved; the box itself then shows the new state.
  async function toggleAccess() {
    if (toggling || !loaded) return;
    const target = loaded, next = !open, name = label(target);
    if (!await confirm(next
      ? { title: `Buka pengisian ${name}?`, message: `Guru dapat melengkapi presensinya sendiri untuk hari yang terlewat di ${name}, sampai hari ini. Pengisian tetap dibuka sampai Anda menutupnya; selama itu pengingat tampil di Dashboard.`, confirm: 'Buka pengisian' }
      : { title: `Tutup pengisian ${name}?`, message: `Guru kembali hanya dapat mengisi presensi hari ini. Tanggal lain di ${name} dilengkapi admin.`, confirm: 'Tutup pengisian' })) return;
    toggling = true; accessMessage = ''; accessFailed = false;
    try {
      const saved = await sendJson(request, '/api/teacher-attendance/month', 'PUT', { month: target, open: next }) as { month: string; open: boolean };
      if (loaded === target) open = saved.open;
      await load();
    } catch (err) { accessFailed = true; accessMessage = err instanceof Error ? err.message : 'Akses pengisian belum dapat diubah.'; }
    finally { toggling = false; }
  }
  /** The status line at the top of Presensi Guru jumps here, to an opened month or to the month shown. */
  export async function focusAccess(target?: string) {
    if (target && target !== month) { month = target; error = ''; }
    await tick();
    accessBox?.scrollIntoView({ block: 'center' }); accessBox?.focus({ preventScroll: true });
  }
  // The chosen month loads by itself, like the rest of Presensi Guru.
  $effect(() => { if (month && month !== loaded && !busy && !error) void load(); });
  // A saved presensi or jam amal above changes the recap: reload the month already shown.
  $effect(() => { if (revision) untrack(() => { if (loaded) void load(); }); });
</script>

<section class="teacher-recap" aria-labelledby="teacher-recap-title">
  <div class="report-head">
    <h3 id="teacher-recap-title">Rekap semua guru{loaded ? ` · ${label(loaded)}` : ''}</h3>
    {#if loaded && loaded === month}<div class="report-exports"><a class="outline" href={`/api/teacher-attendance/recap?${new URLSearchParams({ month: loaded, format: 'excel' })}`} download><Download size={18} aria-hidden="true"/>Unduh Excel</a><a class="outline" href={`/rekap-guru?${new URLSearchParams({ month: loaded })}`} target="_blank" rel="noopener"><Printer size={18} aria-hidden="true"/>Cetak</a></div>{/if}
  </div>
  <label class="field-label teacher-recap-month">Bulan<input type="month" bind:value={month} oninput={() => { error = ''; }} disabled={busy}/></label>
  {#if loaded && loaded === month}
    <div class="teacher-month-access" id="teacher-month-access" tabindex="-1" bind:this={accessBox}>
      <p aria-live="polite"><strong>Pengisian presensi {label(loaded)} oleh guru <span class="record-state" class:off={!open}>{open ? 'Dibuka' : 'Ditutup'}</span></strong><span class="muted">{open ? `Guru dapat melengkapi presensinya sendiri untuk hari yang terlewat di ${label(loaded)}, sampai hari ini.` : 'Guru hanya dapat mengisi presensi hari ini; tanggal lain dilengkapi admin.'}</span></p>
      <button class="outline" type="button" disabled={toggling || busy || (!open && loaded > currentMonth)} onclick={toggleAccess}>{toggling ? 'Menyimpan...' : open ? `Tutup pengisian ${label(loaded)}` : `Buka pengisian ${label(loaded)}`}</button>
    </div>
    {#if !open && loaded > currentMonth}<p class="muted">Bulan yang belum berjalan tidak dapat dibuka.</p>{/if}
  {/if}
  <p class="records-feedback" class:failed={accessFailed} role={accessFailed ? 'alert' : 'status'} aria-live="polite">{accessMessage}</p>
  {#if busy}<p role="status">Memuat rekap guru...</p>{/if}
  {#if error}<div class="notice" role="alert">{error} <button type="button" class="outline" onclick={load}>Coba lagi</button></div>{/if}
  {#if loaded}
    <p class="table-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) -->
    <div class="table-wrap" role="region" aria-label="Rekap kehadiran semua guru" tabindex="0">
      <table class="teacher-recap-table">
        <thead><tr><th scope="col">Guru</th><th scope="col">Hari terjadwal</th><th scope="col">Hadir (H)</th><th scope="col">Kehadiran</th><th scope="col">Jam mengajar</th><th scope="col">Jam amal per hari</th><th scope="col">Per pekan</th><th scope="col">Per bulan</th></tr></thead>
        <tbody>
          {#each rows as row (row.teacherId)}
            <tr><th scope="row"><button type="button" class="link-button" onclick={() => onopen(row.teacherId, loaded)}>{row.name}</button></th><td class="num">{row.scheduledDays}</td><td class="num">{row.hadir}</td><td class="num">{percent(row.percent)}</td><td class="num">{row.totalJam}</td><td class="num">{duration(row.averageMinutes)}</td><td class="num">{duration(row.weeklyMinutes)}</td><td class="num">{duration(row.monthlyMinutes)}</td></tr>
          {:else}<tr><td colspan="8">Belum ada akun guru aktif.</td></tr>{/each}
        </tbody>
      </table>
    </div>
  {/if}
</section>
