<script lang="ts">
  import MudirSignature from '#lib/MudirSignature.svelte';
  import { cohortStyle, weekdays } from '#lib/schedule-colors.ts';
  import { teacherGreeting } from '#lib/teacher-profile-fields.ts';
  let { data } = $props();
  const period = $derived(data.schedule.period!);
  const slots = $derived(data.schedule.slots);
  const uniforms = $derived(data.schedule.uniforms);
  const days = $derived([1, 2, 3, 4, 5, 6, 7].filter(day => slots.some(s => s.weekday === day)));
  const uniformDays = $derived([1, 2, 3, 4, 5, 6, 7].filter(day => day < 7 || uniforms.some(u => u.weekday === day)));
  const legend = $derived([...new Map(slots.filter(s => s.cohortName).map(s => [s.cohortId, { name: s.cohortName, color: s.cohortColor }])).values()]);
  const teacher = (s: (typeof slots)[number]) => s.teacherName ? [teacherGreeting(s.teacherGender), s.teacherName].filter(Boolean).join(' ') : '—';
  const printed = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
</script>
<svelte:head><title>Jadwal KBM {period.schoolYear} Semester {period.semester} | RJI Smart TPQ</title></svelte:head>
<main class="official-report">
  <div class="print-controls"><a class="outline" href="/akses#jadwal">Kembali</a><button class="primary" onclick={() => window.print()}>Cetak / simpan PDF</button><p>Dialog cetak browser akan terbuka. Pilih printer atau Simpan sebagai PDF.</p></div>
  <article class="panel report-paper">
    <header class="official-title"><p>TAMAN PENDIDIKAN AL-QUR'AN RIYADHUL JANNAH INDONESIA (RJI)</p><h1>Jadwal Kegiatan Belajar Mengajar (KBM)</h1><p>Tahun ajaran {period.schoolYear} · Semester {period.semester}</p></header>
    {#if legend.length}<ul class="schedule-legend" aria-label="Warna angkatan">{#each legend as item (item.name)}<li style={cohortStyle(item.color)}><span aria-hidden="true"></span>{item.name}</li>{/each}</ul>{/if}
    <section class="official-group schedule-print">
      <table>
        <thead><tr><th scope="col">Hari</th><th scope="col">Waktu</th><th scope="col">Sesi</th><th scope="col">Angkatan</th><th scope="col">Kelas</th><th scope="col">Pengajar</th><th scope="col">Tempat</th></tr></thead>
        <tbody>
          {#each days as day (day)}
            {@const daySlots = slots.filter(s => s.weekday === day)}
            {#each daySlots as slot, index (slot.id)}
              <tr class:schedule-activity={!slot.classId} style={slot.classId ? cohortStyle(slot.cohortColor) : undefined}>
                {#if index === 0}<th scope="rowgroup" rowspan={daySlots.length}>{weekdays[day]}</th>{/if}
                <td>{slot.startsAt}–{slot.endsAt}</td>
                {#if slot.classId}
                  <td>{slot.session ?? '—'}</td><td>{slot.cohortName ?? '—'}</td><td>{slot.className}{slot.studentNames?.length ? ` (${slot.studentNames.join(', ')})` : ''}</td><td>{teacher(slot)}</td>
                {:else}
                  <td>{slot.session ?? '—'}</td><td colspan="3"><strong>{slot.activity}</strong></td>
                {/if}
                <td>{slot.place ?? '—'}</td>
              </tr>
            {/each}
          {:else}
            <tr><td colspan="7">Belum ada jadwal pada semester ini.</td></tr>
          {/each}
        </tbody>
      </table>
    </section>
    {#if uniforms.length}<section class="official-group schedule-print-uniform">
      <h2>Jadwal seragam</h2>
      <table>
        <thead><tr><th scope="col">Hari</th><th scope="col">Seragam</th></tr></thead>
        <tbody>{#each uniformDays as day (day)}<tr><th scope="row">{weekdays[day]}</th><td>{uniforms.find(u => u.weekday === day)?.uniform ?? '—'}</td></tr>{/each}</tbody>
      </table>
    </section>{/if}
    <MudirSignature name={data.mudirName} />
    <p class="official-approval">Dicetak {printed}</p>
  </article>
</main>
