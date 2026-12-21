<script lang="ts">
  import { formatDate } from './date-format';
  import { holidayKinds, type HolidayKind } from './national-holidays';
  import { average, pct, type TpqRecap } from './tpq-recap-format';

  // The Rekap TPQ body, shared by the admin screen (cards on phones) and the print page (official paper).
  let { recap, print = false }: { recap: TpqRecap; print?: boolean } = $props();
  const s = $derived(recap.summary);
  const range = (h: { startsOn: string; endsOn: string }) => h.startsOn === h.endsOn ? formatDate(h.startsOn, 'weekday') : `${formatDate(h.startsOn, 'weekday')} – ${formatDate(h.endsOn, 'weekday')}`;
  const owed = $derived(recap.today <= recap.end ? `sampai ${formatDate(recap.today)}` : '');
</script>

<section class="recap-section" aria-labelledby="recap-summary-title">
  <h3 id="recap-summary-title">Ringkasan TPQ</h3>
  <dl class="recap-figures">
    <div><dt>Santri</dt><dd><strong>{s.students}</strong> di {s.classes} kelas</dd></div>
    <div><dt>Pertemuan terkirim</dt><dd><strong>{s.sentDays}</strong> dari {s.scheduledDays} terjadwal</dd>{#if s.missingDays}<dd class="record-meta">Tunggakan {s.missingDays}{owed ? ` ${owed}` : ''}</dd>{/if}</div>
    <div><dt>Kehadiran</dt><dd><strong>{pct(s.attendancePercent)}</strong></dd><dd class="record-meta">{s.hadir} hadir dari {s.records} catatan</dd></div>
    <div><dt>Tidak hadir</dt><dd><strong>{pct(s.absentPercent)}</strong></dd><dd class="record-meta">Izin {s.izin} · Sakit {s.sakit} · Alpa {s.alpa}</dd></div>
    <div><dt>Kelancaran</dt><dd><strong>{pct(s.fluencyPercent)}</strong></dd></div>
    <div><dt>Adab baik</dt><dd><strong>{pct(s.adabPercent)}</strong></dd></div>
  </dl>
  <p class="muted">Hanya pertemuan terkirim yang dihitung. Terjadwal = hari di Jadwal KBM yang bukan hari libur. Kehadiran = Hadir ÷ catatan; tidak hadir = Izin + Sakit + Alpa ÷ catatan; kelancaran dan adab dihitung dari santri yang hadir dan dinilai. Tanda — berarti belum ada data.</p>
</section>

<section class="recap-section" aria-labelledby="recap-class-title">
  <h3 id="recap-class-title">Rekap per kelas</h3>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) -->
  <div class="table-wrap" class:card-wrap={!print} role="region" aria-label="Rekap per kelas" tabindex="0">
    <table class="recap-table" class:card-table={!print}>
      <thead><tr><th scope="col">Kelas</th><th scope="col" class="num">Santri</th><th scope="col" class="num">Pertemuan</th><th scope="col" class="num">Tunggakan</th><th scope="col" class="num">Kehadiran</th><th scope="col" class="num">Tidak hadir</th><th scope="col" class="num">Kelancaran</th><th scope="col" class="num">Adab baik</th></tr></thead>
      <tbody>
        {#each recap.classes as c (c.id)}
          <tr>
            <td class="card-title"><span>{c.name}</span>{#if c.teachers.length || c.homeroomName}<small class="record-meta">{[c.teachers.length ? `Pengajar ${c.teachers.join(', ')}` : '', c.homeroomName ? `Wali kelas ${c.homeroomName}` : ''].filter(Boolean).join(' · ')}</small>{/if}</td>
            <td class="num" data-label="Santri">{c.students}</td>
            <td class="num" data-label="Pertemuan">{c.sentDays} / {c.scheduledDays}</td>
            <td class="num" data-label="Tunggakan">{c.missingDays}</td>
            <td class="num" data-label="Kehadiran">{pct(c.attendancePercent)}</td>
            <td class="num" data-label="Tidak hadir">{pct(c.absentPercent)}<small class="record-meta">I {c.izin} · S {c.sakit} · A {c.alpa}</small></td>
            <td class="num" data-label="Kelancaran">{pct(c.fluencyPercent)}</td>
            <td class="num" data-label="Adab baik">{pct(c.adabPercent)}</td>
          </tr>
        {:else}<tr><td colspan="8" class="empty">Belum ada kelas dengan santri atau pertemuan pada rentang ini.</td></tr>{/each}
      </tbody>
      {#if recap.classes.length > 1}<tfoot><tr><th scope="row">Seluruh TPQ</th><td class="num" data-label="Santri">{s.students}</td><td class="num" data-label="Pertemuan">{s.sentDays} / {s.scheduledDays}</td><td class="num" data-label="Tunggakan">{s.missingDays}</td><td class="num" data-label="Kehadiran">{pct(s.attendancePercent)}</td><td class="num" data-label="Tidak hadir">{pct(s.absentPercent)}</td><td class="num" data-label="Kelancaran">{pct(s.fluencyPercent)}</td><td class="num" data-label="Adab baik">{pct(s.adabPercent)}</td></tr></tfoot>{/if}
    </table>
  </div>
  <p class="muted">Pertemuan = hari terkirim / hari terjadwal{owed ? `; tunggakan dihitung ${owed}` : ''}. Kelas pengganti pada hari libur ikut terhitung sebagai terkirim.</p>
</section>

{#if recap.kind === 'Semester'}
  <section class="recap-section" aria-labelledby="recap-rapor-title">
    <h3 id="recap-rapor-title">Rapor per kelas</h3>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) -->
    <div class="table-wrap" class:card-wrap={!print} role="region" aria-label="Rapor per kelas" tabindex="0">
      <table class="recap-table" class:card-table={!print}>
        <thead><tr><th scope="col">Kelas</th><th scope="col" class="num">Disahkan</th><th scope="col" class="num">Diajukan</th><th scope="col" class="num">Draf / dikembalikan</th><th scope="col" class="num">Belum dibuat</th><th scope="col" class="num">Rata-rata</th><th scope="col">Predikat</th></tr></thead>
        <tbody>
          {#each recap.classes as c (c.id)}
            {@const r = c.rapor}
            <tr><td class="card-title">{c.name}</td><td class="num" data-label="Disahkan">{r?.approved ?? 0}</td><td class="num" data-label="Diajukan">{r?.submitted ?? 0}</td><td class="num" data-label="Draf / dikembalikan">{r?.inProgress ?? 0}</td><td class="num" data-label="Belum dibuat">{r?.missing ?? 0}</td><td class="num" data-label="Rata-rata">{average(r?.averageTenths)}</td><td data-label="Predikat">{r?.approved ? (['A', 'B', 'C', 'D'] as const).filter(g => r.grades[g]).map(g => `${g} ${r.grades[g]}`).join(' · ') : '—'}</td></tr>
          {:else}<tr><td colspan="7" class="empty">Belum ada kelas pada semester ini.</td></tr>{/each}
        </tbody>
      </table>
    </div>
    <p class="muted">Rata-rata dan predikat hanya dari rapor yang sudah disahkan (revisi terakhir). Rapor setiap santri dibuka di menu Rapor Santri.</p>
  </section>
{/if}

<section class="recap-section" aria-labelledby="recap-teacher-title">
  <h3 id="recap-teacher-title">Presensi guru</h3>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) -->
  <div class="table-wrap" class:card-wrap={!print} role="region" aria-label="Presensi guru" tabindex="0">
    <table class="recap-table" class:card-table={!print}>
      <thead><tr><th scope="col">Nama guru</th><th scope="col" class="num">Hari terjadwal</th><th scope="col" class="num">Hari hadir (H)</th><th scope="col" class="num">Kehadiran</th><th scope="col" class="num">Jam mengajar</th></tr></thead>
      <tbody>
        {#each recap.teachers as t (t.id)}
          <tr><td class="card-title">{t.name}</td><td class="num" data-label="Hari terjadwal">{t.scheduledDays}</td><td class="num" data-label="Hari hadir (H)">{t.hadir}</td><td class="num" data-label="Kehadiran">{pct(t.percent)}</td><td class="num" data-label="Jam mengajar">{t.jam}</td></tr>
        {:else}<tr><td colspan="5" class="empty">Belum ada akun guru aktif.</td></tr>{/each}
      </tbody>
    </table>
  </div>
</section>

<section class="recap-section" aria-labelledby="recap-attention-title">
  <h3 id="recap-attention-title">Santri perlu perhatian</h3>
  <p class="muted">Kehadiran di bawah {recap.thresholds.percent}% (minimal {recap.thresholds.minRecords} catatan) atau alpa {recap.thresholds.alpa} kali atau lebih pada rentang ini.</p>
  {#if recap.attention.length}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) -->
    <div class="table-wrap" class:card-wrap={!print} role="region" aria-label="Santri perlu perhatian" tabindex="0">
      <table class="recap-table" class:card-table={!print}>
        <thead><tr><th scope="col">Santri</th><th scope="col">Kelas</th><th scope="col" class="num">Hadir</th><th scope="col" class="num">Alpa</th><th scope="col" class="num">Kehadiran</th></tr></thead>
        <tbody>{#each recap.attention as a (a.studentId)}<tr><td class="card-title">{a.name}</td><td data-label="Kelas">{a.className}</td><td class="num" data-label="Hadir">{a.hadir} dari {a.records}</td><td class="num" data-label="Alpa">{a.alpa}</td><td class="num" data-label="Kehadiran">{pct(a.attendancePercent)}</td></tr>{/each}</tbody>
      </table>
    </div>
  {:else}<p>Tidak ada santri yang perlu perhatian pada rentang ini.</p>{/if}
</section>

<section class="recap-section" aria-labelledby="recap-holiday-title">
  <h3 id="recap-holiday-title">Hari libur</h3>
  {#if recap.holidays.length}
    <ul class="recap-holidays">{#each recap.holidays as h (`${h.startsOn}-${h.name}`)}<li><strong>{h.name}</strong> <span class="record-meta">{range(h)} · {holidayKinds[h.kind as HolidayKind] ?? h.kind}</span></li>{/each}</ul>
  {:else}<p>Tidak ada hari libur pada rentang ini.</p>{/if}
</section>
