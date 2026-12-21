<script lang="ts">
  import { nisText } from './student-status';
  import { tick } from 'svelte';
  import TrendingUp from '@lucide/svelte/icons/trending-up';
  import { sendJson, type Ask, type RequestFn } from './record-workspace';
  import { classJilidLabel } from './class-jilid';
  import { formatDate } from './date-format';

  // Kenaikan kelas (admin): pick the target semester, decide per class and per santri (naik to a class, tetap, lulus,
  // keluar), check the summary, then save everything at once. The semester before is shown as reference only.
  type Period = { id: string; schoolYear: string; semester: number; startsOn: string; endsOn: string };
  type Rapor = { state: string; grade: string | null; averageTenths: number | null } | null;
  type PlanStudent = { id: string; name: string; nis: string; records: number; hadir: number; attendancePercent: number | null; jilid: string | null; page: number | null; rapor: Rapor; done: boolean };
  type PlanClass = { id: string; name: string; active: boolean; jilid: string | null; cohortId: string | null; cohortName: string | null; students: PlanStudent[] };
  type Plan = { period: Period; source: Period | null; startsOn: string; classes: PlanClass[] };

  let { periods, request, confirm, onchange, onsaved }: {
    periods: Period[]; request: RequestFn; confirm: Ask;
    onchange: (dirty: boolean, busy: boolean) => void; onsaved: () => Promise<void>;
  } = $props();

  const today = new Date().toLocaleDateString('en-CA');
  // The next semester (else the running one, else the latest) is the usual target.
  let periodId = $state(''), startsOn = $state('');
  $effect(() => {
    if (periods.some(p => p.id === periodId)) return;
    const upcoming = periods.filter(p => p.startsOn > today).sort((a, b) => a.startsOn.localeCompare(b.startsOn))[0];
    periodId = (upcoming ?? periods.find(p => p.startsOn <= today && p.endsOn >= today) ?? periods[0])?.id ?? '';
  });
  const period = $derived(periods.find(p => p.id === periodId));
  // A new target semester starts on its first day.
  let datedFor = '';
  $effect(() => { if (period && datedFor !== period.id) { datedFor = period.id; startsOn = period.startsOn; } });

  let plan = $state<Plan | null>(null), loading = $state(false), loadError = $state(''), loadedKey = $state('');
  let choice = $state<Record<string, string>>({}), classChoice = $state<Record<string, string>>({});
  let busy = $state(false), message = $state(''), failed = $state(false), feedback = $state<HTMLElement>();
  const dirty = $derived(Object.values(choice).some(Boolean));
  $effect(() => onchange(dirty, busy));

  const key = $derived(period && /^\d{4}-\d{2}-\d{2}$/.test(startsOn) ? new URLSearchParams({ periodId: period.id, startsOn }).toString() : '');
  let seq = 0;
  async function load(params: string) {
    const mine = ++seq;
    loading = true; loadError = '';
    try {
      const result = await (await request(`/api/promotions?${params}`)).json() as Plan;
      if (mine === seq) { plan = result; loadedKey = params; choice = {}; classChoice = {}; }
    } catch (error) { if (mine === seq) { plan = null; loadError = error instanceof Error ? error.message : 'Data kenaikan kelas belum dapat dimuat.'; } }
    finally { if (mine === seq) loading = false; }
  }
  $effect(() => { if (key && key !== loadedKey && !busy) void load(key); });

  const shift = (date: string, days: number) => { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
  const lastDay = $derived(plan ? shift(plan.startsOn, -1) : '');
  const sources = $derived(plan?.classes.filter(c => c.students.length) ?? []);
  const targets = $derived(plan?.classes.filter(c => c.active) ?? []);
  const byId = $derived(new Map(plan?.classes.map(c => [c.id, c]) ?? []));
  const targetGroups = (from: PlanClass) => {
    const list = targets.filter(c => c.id !== from.id);
    return [...new Set(list.map(c => c.cohortName ?? ''))].sort((a, b) => (a === '' ? 1 : b === '' ? -1 : a.localeCompare(b, 'id')))
      .map(name => ({ name: name || 'Belum masuk angkatan', classes: list.filter(c => (c.cohortName ?? '') === name) }));
  };
  function setClass(cls: PlanClass, value: string) {
    classChoice[cls.id] = value;
    for (const s of cls.students) if (!s.done) choice[s.id] = value;
  }

  type Move = { studentId: string; fromClassId: string; action: 'naik' | 'lulus' | 'keluar'; classId?: string; name: string; from: PlanClass; rapor: Rapor };
  const moves = $derived(sources.flatMap(cls => cls.students.filter(s => !s.done && choice[s.id]).map((s): Move => {
    const value = choice[s.id];
    return value === 'lulus' || value === 'keluar' ? { studentId: s.id, fromClassId: cls.id, action: value, name: s.name, from: cls, rapor: s.rapor }
      : { studentId: s.id, fromClassId: cls.id, action: 'naik', classId: value, name: s.name, from: cls, rapor: s.rapor };
  })));
  const open = $derived(sources.reduce((n, c) => n + c.students.filter(s => !s.done).length, 0));
  const processed = $derived(sources.reduce((n, c) => n + c.students.filter(s => s.done).length, 0));
  const totals = $derived({ naik: moves.filter(m => m.action === 'naik').length, lulus: moves.filter(m => m.action === 'lulus').length, keluar: moves.filter(m => m.action === 'keluar').length });
  // Warnings are reference only, except Lulus/Keluar dated after today, which the server refuses.
  const unapproved = $derived(moves.filter(m => m.rapor?.state !== 'approved').length);
  const crossCohort = $derived([...new Map(moves.filter(m => m.action === 'naik' && (byId.get(m.classId!)?.cohortId ?? null) !== (m.from.cohortId ?? null))
    .map(m => [`${m.from.id}>${m.classId}`, `${m.from.name} → ${byId.get(m.classId!)?.name}`])).values()]);
  const exitTooEarly = $derived(totals.lulus + totals.keluar > 0 && lastDay > today);

  const raporText = (r: Rapor) => !r ? 'Belum ada' : r.state === 'approved' ? `Disahkan · ${r.grade ?? '—'}${r.averageTenths !== null ? ` · ${(r.averageTenths / 10).toLocaleString('id-ID')}` : ''}`
    : r.state === 'submitted' ? 'Diajukan' : r.state === 'returned' ? 'Dikembalikan' : 'Draf';
  const attendanceText = (s: PlanStudent) => s.attendancePercent === null ? '—' : `${s.attendancePercent}%`;
  const jilidText = (s: PlanStudent) => s.jilid ? `Jilid ${s.jilid}${s.page ? ` hal. ${s.page}` : ''}` : '—';
  const classMeta = (c: PlanClass) => [c.cohortName ?? 'Belum masuk angkatan', classJilidLabel(c.jilid), `${c.students.length} santri`, c.active ? '' : 'Kelas nonaktif'].filter(Boolean).join(' · ');

  async function save() {
    if (!plan || !moves.length || busy || exitTooEarly) return;
    const parts = [totals.naik && `${totals.naik} naik kelas`, totals.lulus && `${totals.lulus} lulus`, totals.keluar && `${totals.keluar} keluar`].filter(Boolean).join(', ');
    const notes = [unapproved ? ` ${unapproved} di antaranya belum memiliki rapor yang disahkan.` : '', crossCohort.length ? ` Pindah angkatan: ${crossCohort.join(', ')}.` : ''].join('');
    if (!await confirm({ title: 'Simpan kenaikan kelas?', message: `${parts} berlaku ${formatDate(plan.startsOn, 'long')}. Santri lainnya tetap di kelasnya.${notes} Riwayat tetap tersimpan di kelas lama.`, confirm: 'Simpan kenaikan kelas' })) return;
    busy = true; failed = false; message = '';
    try {
      const result = await sendJson(request, '/api/promotions', 'POST', { periodId: plan.period.id, startsOn: plan.startsOn, moves: moves.map(({ studentId, fromClassId, action, classId }) => ({ studentId, fromClassId, action, ...(classId ? { classId } : {}) })) }) as { naik: number; lulus: number; keluar: number };
      const text = `Kenaikan kelas tersimpan: ${result.naik} naik kelas, ${result.lulus} lulus, ${result.keluar} keluar.`;
      busy = false;
      await load(key);
      try { await onsaved(); message = text; } catch { message = `${text} Daftar kelas belum dapat dimuat ulang; muat ulang halaman.`; }
    } catch (error) { failed = true; message = error instanceof Error ? error.message : 'Kenaikan kelas belum dapat disimpan.'; }
    finally { busy = false; await tick(); feedback?.focus(); }
  }
</script>

<section class="panel promotion" aria-labelledby="promotion-title">
  <div class="records-head">
    <div><h2 id="promotion-title">Kenaikan kelas</h2><p class="muted">Tentukan kelas baru setiap santri untuk semester tujuan. Santri yang tidak diubah tetap di kelasnya. Kelas tujuan dibuat terlebih dahulu di menu Kelas.</p></div>
  </div>
  <div class="workspace-toolbar recap-filters">
    <label>Semester tujuan<select bind:value={periodId} disabled={busy}>{#each periods as p (p.id)}<option value={p.id}>{p.schoolYear} · Semester {p.semester}</option>{:else}<option value="">Belum ada semester</option>{/each}</select></label>
    {#if period}<label>Tanggal berlaku<input type="date" bind:value={startsOn} min={period.startsOn} max={period.endsOn} disabled={busy} /></label>{/if}
  </div>
  {#if !periods.length}<p class="muted">Tambahkan semester tujuan terlebih dahulu. <a href="#periode">Buka menu Semester</a></p>
  {:else if !periods.some(p => p.startsOn > today)}<p class="muted promotion-next">Belum ada semester berikutnya. Kenaikan kelas biasanya berlaku mulai semester baru, jadi tambahkan semester tersebut dahulu. <a href="#periode">Tambah semester</a></p>{/if}
  <p class="records-feedback" class:failed bind:this={feedback} tabindex="-1" role={failed ? 'alert' : 'status'} aria-live="polite">{message}</p>
  {#if loading}<p class="muted" role="status">Memuat santri...</p>{/if}
  {#if loadError}<div class="notice" role="alert"><span>{loadError}</span>{#if key}<button type="button" class="outline" onclick={() => load(key)}>Coba lagi</button>{/if}</div>{/if}

  {#if plan}
    <p class="promotion-basis muted">Santri yang terdaftar per {formatDate(lastDay, 'long')} pindah mulai {formatDate(plan.startsOn, 'long')}.
      {plan.source ? `Kehadiran dan rapor sebagai acuan: ${plan.source.schoolYear} semester ${plan.source.semester}.` : 'Belum ada semester sebelumnya sebagai acuan kehadiran dan rapor.'}</p>
    {#if !sources.length}
      <div class="workspace-empty"><TrendingUp size={28} aria-hidden="true" /><h3>Belum ada santri pada tanggal tersebut</h3><p>Pilih semester atau tanggal berlaku lain{periods.some(p => p.startsOn > today) ? '' : ', atau tambahkan semester berikutnya di menu Semester'}.</p></div>
    {:else}
      {#each sources as cls (cls.id)}
        {@const pending = cls.students.filter(s => !s.done)}
        <section class="promotion-class" aria-labelledby={`promotion-class-${cls.id}`}>
          <div class="promotion-class-head">
            <div><h3 id={`promotion-class-${cls.id}`}>{cls.name}</h3><p class="record-meta">{classMeta(cls)}</p></div>
            {#if pending.length}<label>Semua santri {cls.name}<select value={classChoice[cls.id] ?? ''} disabled={busy} onchange={event => setClass(cls, event.currentTarget.value)}>
              <option value="">Tetap di {cls.name}</option>
              {#each targetGroups(cls) as group (group.name)}<optgroup label={group.name}>{#each group.classes as c (c.id)}<option value={c.id}>Naik ke {c.name}</option>{/each}</optgroup>{/each}
              <option value="lulus">Lulus</option>
            </select></label>{/if}
          </div>
          <div class="table-wrap"><table class="card-table promotion-table">
            <thead><tr><th scope="col">Santri</th><th scope="col" class="num">Kehadiran</th><th scope="col">Jilid terakhir</th><th scope="col">Rapor</th><th scope="col">Keputusan</th></tr></thead>
            <tbody>
              {#each cls.students as s (s.id)}
                <tr class:promotion-done={s.done}>
                  <td class="card-title">{s.name}<small class="record-meta">{nisText(s.nis)}</small></td>
                  <td class="num" data-label="Kehadiran">{attendanceText(s)}{#if s.records}<small class="record-meta">{s.hadir} dari {s.records}</small>{/if}</td>
                  <td data-label="Jilid terakhir">{jilidText(s)}</td>
                  <td data-label="Rapor"><span class:promotion-warn={s.rapor?.state !== 'approved'}>{raporText(s.rapor)}</span></td>
                  <td class="card-wide" data-label="Keputusan">
                    {#if s.done}<span class="record-state off">Sudah diproses</span>
                    {:else}<select aria-label={`Keputusan untuk ${s.name}`} bind:value={choice[s.id]} disabled={busy}>
                      <option value="">Tetap di {cls.name}</option>
                      {#each targetGroups(cls) as group (group.name)}<optgroup label={group.name}>{#each group.classes as c (c.id)}<option value={c.id}>Naik ke {c.name}</option>{/each}</optgroup>{/each}
                      <option value="lulus">Lulus</option><option value="keluar">Keluar</option>
                    </select>{/if}
                  </td>
                </tr>
              {/each}
            </tbody>
          </table></div>
        </section>
      {/each}

      <section class="promotion-summary" aria-labelledby="promotion-summary-title">
        <h3 id="promotion-summary-title">Ringkasan</h3>
        <dl class="recap-figures">
          <div><dt>Naik kelas</dt><dd><strong>{totals.naik}</strong></dd></div>
          <div><dt>Tetap</dt><dd><strong>{open - moves.length}</strong></dd></div>
          <div><dt>Lulus</dt><dd><strong>{totals.lulus}</strong></dd></div>
          <div><dt>Keluar</dt><dd><strong>{totals.keluar}</strong></dd></div>
          {#if processed}<div><dt>Sudah diproses</dt><dd><strong>{processed}</strong></dd></div>{/if}
        </dl>
        {#if moves.length && (unapproved || crossCohort.length || exitTooEarly)}
          <ul class="promotion-warnings">
            {#if exitTooEarly}<li class="promotion-error">Lulus dan Keluar dicatat per {formatDate(lastDay, 'long')}, sehingga baru dapat disimpan mulai tanggal itu. Simpan dulu santri yang naik kelas, atau ubah keputusan menjadi Tetap.</li>{/if}
            {#if unapproved}<li>{unapproved} santri yang dipindahkan belum memiliki rapor yang disahkan. Kenaikan tetap dapat disimpan.</li>{/if}
            {#if crossCohort.length}<li>Pindah angkatan: {crossCohort.join(', ')}.</li>{/if}
          </ul>
        {/if}
        <div class="form-actions">
          <button class="primary" type="button" disabled={busy || loading || !moves.length || exitTooEarly} onclick={save}>{busy ? 'Menyimpan...' : 'Simpan kenaikan kelas'}</button>
          {#if dirty}<button class="outline" type="button" disabled={busy} onclick={() => { choice = {}; classChoice = {}; }}>Kosongkan pilihan</button>{/if}
        </div>
      </section>
    {/if}
  {/if}
</section>
