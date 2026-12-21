<script lang="ts">
  import Check from '@lucide/svelte/icons/check';

  // The TPQ presensi sheet for one guru and month: Senin–Sabtu per pekan, jam = Sesi 1–3, EV, TB; H counted as kehadiran.
  type Flags = { h: boolean | null; session1: boolean | null; session2: boolean | null; session3: boolean | null; ev: boolean | null; tb: boolean | null; note?: string | null };
  export type TeacherMonth = { month: string; totalJam: number; hadir: number; scheduledDays: number; percent: number | null;
    weeks: { number: number; jam: number; days: { date: string; weekday: number; scheduled: boolean; holiday?: string | null; jam: number; record: Flags | null }[] }[] };
  let { month, label, selected = '' }: { month: TeacherMonth; label: string; selected?: string } = $props();

  const dayNames = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', "Jum'at", 'Sabtu', 'Minggu'];
  const columns = [['h', 'H'], ['session1', '1'], ['session2', '2'], ['session3', '3'], ['ev', 'EV'], ['tb', 'TB']] as const;
  const percent = (value: number | null) => value === null ? '-' : `${value.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
</script>

<section class="teacher-month" aria-labelledby="teacher-month-title">
  <h3 id="teacher-month-title">Rekap {label}</h3>
  <dl class="dashboard-metrics report-metrics teacher-month-totals">
    <div><dt>Total jam mengajar</dt><dd>{month.totalJam}</dd></div>
    <div><dt>Total kehadiran mengajar</dt><dd>{month.hadir} hari</dd></div>
    <div><dt>Kehadiran</dt><dd>{percent(month.percent)}</dd></div>
  </dl>
  <p class="muted">{month.scheduledDays ? `Kehadiran = hari dengan H ÷ ${month.scheduledDays} hari mengajar menurut Jadwal KBM bulan ini, di luar hari libur.` : 'Belum ada hari mengajar di Jadwal KBM bulan ini, jadi persentase kehadiran belum dihitung.'} Jam = centang Sesi 1–3, EV (Evaluasi), dan TB (Tahsin); H tidak dihitung sebagai jam.</p>
  <p class="table-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) -->
  <div class="table-wrap" role="region" aria-label={`Presensi guru ${label}`} tabindex="0">
    <table class="teacher-month-table">
      <thead><tr><th scope="col">Hari</th><th scope="col">Tgl</th>{#each columns as [, name]}<th scope="col" class="mark">{name}</th>{/each}<th scope="col" class="mark">Jam</th><th scope="col">Keterangan</th></tr></thead>
      {#each month.weeks as week (week.number)}
        <tbody>
          {#each week.days as day (day.date)}
            <tr class:unscheduled={!day.scheduled} class:selected={day.date === selected}>
              <th scope="row">{dayNames[day.weekday]}</th><td class="num">{Number(day.date.slice(8))}</td>
              {#each columns as [key]}<td class="mark">{#if day.record?.[key] === true}<Check size={16} strokeWidth={2.5} aria-hidden="true"/><span class="visually-hidden">Ya</span>{/if}</td>{/each}
              <td class="mark num">{day.jam || ''}</td><td class="note">{[day.holiday ? `Libur: ${day.holiday}` : '', day.record?.note ?? ''].filter(Boolean).join(' · ')}</td>
            </tr>
          {/each}
          <tr class="week-total"><th scope="row" colspan="8">Total jam pekan {week.number}<span class="week-total-inline" aria-hidden="true">: {week.jam}</span></th><td class="mark num">{week.jam}</td><td></td></tr>
        </tbody>
      {/each}
    </table>
  </div>
</section>
