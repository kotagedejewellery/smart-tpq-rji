<script lang="ts">
  import { tick } from 'svelte';
  import Plus from '@lucide/svelte/icons/plus';
  import Search from '@lucide/svelte/icons/search';
  import UserPlus from '@lucide/svelte/icons/user-plus';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Check from '@lucide/svelte/icons/check';
  import X from '@lucide/svelte/icons/x';
  import RecordDrawer from './RecordDrawer.svelte';
  import DateHint from './DateHint.svelte';
  import { sendJson, type RequestFn } from './record-workspace';
  import { profileFields, profileGroups } from './student-profile-fields';
  import { formatDate } from './date-format';
  import { PASSWORD_MAX, PASSWORD_MIN } from './password-rules';

  // Pendaftaran santri baru (admin): record an applicant with biodata and guardian contact, then accept (student, class,
  // biodata and optionally the wali account in one step), reject with a reason, or cancel. Decided applicants stay as history.
  type State = 'baru' | 'diterima' | 'ditolak' | 'dibatalkan';
  type Registration = { id: string; state: State; studentName: string; guardianName: string; guardianPhone: string; guardianEmail: string | null; note: string | null;
    profile: Record<string, string | number | null>; version: number; classId: string | null; className: string | null; startsOn: string | null; studentId: string | null;
    guardianUserId: string | null; guardianUserName: string | null; decisionReason: string | null; decidedAt: string | null; createdAt: string;
    duplicates: { studentId: string; name: string; className: string | null }[]; guardianAccount: { id: string; name: string } | null };
  type ClassItem = { id: string; name: string; active: boolean; cohortName?: string | null };
  type Account = { id: string; name: string; email: string; role: string; enabled: boolean };

  let { request, classes, accounts, confirmDiscard, onchange, onsaved }: {
    request: RequestFn; classes: ClassItem[]; accounts: Account[];
    confirmDiscard: (message: string) => Promise<boolean>; onchange: (dirty: boolean, busy: boolean) => void; onsaved: () => Promise<void>;
  } = $props();

  const today = new Date().toLocaleDateString('en-CA');
  const stateLabels: Record<State, string> = { baru: 'Baru', diterima: 'Diterima', ditolak: 'Ditolak', dibatalkan: 'Dibatalkan' };
  // "No. HP orang tua" is the guardian's number entered above, so the biodata form leaves it out.
  const formGroups = profileGroups.map(g => ({ ...g, fields: g.fields.filter(f => f.key !== 'parentPhone') })).filter(g => g.fields.length);

  let rows = $state<Registration[]>([]), loading = $state(false), loadError = $state('');
  let status = $state<State | 'semua'>('baru'), query = $state('');
  let busy = $state(false), message = $state(''), failed = $state(false), feedback = $state<HTMLElement>();
  const counts = $derived(Object.fromEntries((['baru', 'diterima', 'ditolak', 'dibatalkan'] as State[]).map(s => [s, rows.filter(r => r.state === s).length])) as Record<State, number>);
  const visible = $derived(rows.filter(r => (status === 'semua' || r.state === status)
    && `${r.studentName} ${r.guardianName} ${r.guardianPhone}`.toLocaleLowerCase('id').includes(query.trim().toLocaleLowerCase('id'))));
  const activeClasses = $derived(classes.filter(c => c.active));
  const waliAccounts = $derived(accounts.filter(a => a.role === 'wali' && a.enabled));

  // Applicant form (create / edit).
  let drawer = $state<RecordDrawer>(), editing = $state<Registration | null>(null), formOpen = $state(false), formError = $state('');
  const emptyForm = () => ({ studentName: '', guardianName: '', guardianPhone: '', guardianEmail: '', note: '', ...Object.fromEntries(profileFields.map(f => [f.key, ''])) }) as Record<string, string>;
  let form = $state<Record<string, string>>(emptyForm()), initial = $state('');
  const formDirty = $derived(formOpen && JSON.stringify(form) !== initial);

  // Decision form.
  let decision = $state<RecordDrawer>(), deciding = $state<Registration | null>(null), action = $state<'terima' | 'tolak' | 'batal'>('terima'), decisionError = $state('');
  let accept = $state({ classId: '', startsOn: today, nis: '', mode: 'tidak' as 'tidak' | 'baru' | 'tautkan', password: '', userId: '' }), reason = $state('');
  const decisionDirty = $derived(!!deciding && (!!reason.trim() || !!accept.classId || !!accept.nis.trim() || !!accept.password));
  $effect(() => onchange(formDirty || decisionDirty, busy));

  let loaded = false;
  $effect(() => { if (!loaded) { loaded = true; void load(); } });
  async function load() {
    loading = true; loadError = '';
    try { rows = await (await request('/api/registrations')).json(); }
    catch (error) { loadError = error instanceof Error ? error.message : 'Daftar pendaftar belum dapat dimuat.'; }
    finally { loading = false; }
  }
  async function done(text: string, refreshAll = false) {
    failed = false; message = '';
    try { await Promise.all([load(), refreshAll ? onsaved() : Promise.resolve()]); message = text; }
    catch { message = `${text} Daftar belum dapat dimuat ulang; muat ulang halaman.`; }
    await tick(); feedback?.focus();
  }

  async function openForm(row: Registration | null, event: Event) {
    editing = row; formError = '';
    form = row ? { studentName: row.studentName, guardianName: row.guardianName, guardianPhone: row.guardianPhone, guardianEmail: row.guardianEmail ?? '', note: row.note ?? '',
      ...Object.fromEntries(profileFields.map(f => [f.key, row.profile?.[f.key] == null ? '' : String(row.profile[f.key])])) } : emptyForm();
    initial = JSON.stringify(form); formOpen = true;
    await drawer?.open(event.currentTarget);
  }
  export function discardChanges() { closeForm(); closeDecision(); }
  function closeForm() { formOpen = false; editing = null; formError = ''; drawer?.close(); }
  async function requestCloseForm() {
    if (busy) return;
    if (formDirty && !await confirmDiscard('Isian pendaftar belum disimpan. Tutup formulir dan abaikan isian?')) return;
    closeForm();
  }
  async function saveForm() {
    if (!form.studentName.trim() || !form.guardianName.trim() || !form.guardianPhone.trim()) { formError = 'Isi nama calon santri, nama wali, dan No. HP wali.'; drawer?.focusFirstInvalid(); return; }
    if (editing && !formDirty) { closeForm(); return; }
    busy = true; formError = '';
    const profile = { ...Object.fromEntries(profileFields.map(f => [f.key, form[f.key] ?? ''])), parentPhone: form.guardianPhone };
    const body = { studentName: form.studentName, guardianName: form.guardianName, guardianPhone: form.guardianPhone, guardianEmail: form.guardianEmail, note: form.note, profile };
    try {
      if (editing) await sendJson(request, `/api/registrations/${encodeURIComponent(editing.id)}`, 'PATCH', { ...body, version: editing.version });
      else await sendJson(request, '/api/registrations', 'POST', body);
      const text = editing ? `Data pendaftar “${form.studentName.trim()}” diperbarui.` : `Pendaftar “${form.studentName.trim()}” dicatat.`;
      if (!editing) { status = 'baru'; query = ''; }
      busy = false; closeForm(); await done(text);
    } catch (error) { formError = error instanceof Error ? error.message : 'Pendaftar belum dapat disimpan.'; drawer?.focusFirstInvalid(); }
    finally { busy = false; }
  }

  async function openDecision(row: Registration, kind: typeof action, event: Event) {
    deciding = row; action = kind; decisionError = ''; reason = '';
    accept = { classId: '', startsOn: today, nis: '', mode: row.guardianAccount ? 'tautkan' : 'tidak', password: '', userId: row.guardianAccount?.id ?? '' };
    await decision?.open(event.currentTarget);
  }
  function closeDecision() { deciding = null; decisionError = ''; decision?.close(); }
  async function requestCloseDecision() {
    if (busy) return;
    if (decisionDirty && !await confirmDiscard('Keputusan belum disimpan. Tutup formulir dan abaikan isian?')) return;
    closeDecision();
  }
  async function saveDecision() {
    if (!deciding) return;
    if (action === 'tolak' && !reason.trim()) { decisionError = 'Isi alasan penolakan.'; decision?.focusFirstInvalid(); return; }
    if (action === 'terima') {
      if (!accept.classId || !accept.startsOn) { decisionError = 'Pilih kelas dan tanggal masuk.'; decision?.focusFirstInvalid(); return; }
      if (accept.mode === 'baru' && (accept.password.length < PASSWORD_MIN || accept.password.length > PASSWORD_MAX)) { decisionError = `Kata sandi sementara harus ${PASSWORD_MIN} sampai ${PASSWORD_MAX} karakter.`; decision?.focusFirstInvalid(); return; }
      if (accept.mode === 'tautkan' && !accept.userId) { decisionError = 'Pilih akun wali yang akan dihubungkan.'; decision?.focusFirstInvalid(); return; }
    }
    busy = true; decisionError = '';
    const row = deciding;
    const guardian = accept.mode === 'baru' ? { mode: 'baru', password: accept.password } : accept.mode === 'tautkan' ? { mode: 'tautkan', userId: accept.userId } : { mode: 'tidak' };
    const body = action === 'terima' ? { version: row.version, action, classId: accept.classId, startsOn: accept.startsOn, nis: accept.nis, guardian } : { version: row.version, action, reason };
    try {
      const result = await sendJson(request, `/api/registrations/${encodeURIComponent(row.id)}/decision`, 'POST', body) as Registration;
      const text = action === 'tolak' ? `Pendaftar “${row.studentName}” ditolak.` : action === 'batal' ? `Pendaftaran “${row.studentName}” dibatalkan.`
        : `“${row.studentName}” diterima di ${result.className} mulai ${formatDate(result.startsOn, 'long')}.${accept.mode === 'baru' ? ` Akun wali ${row.guardianEmail} dibuat; sampaikan kata sandi sementara kepada wali, yang wajib menggantinya saat pertama masuk.` : result.guardianUserName ? ` Terhubung dengan akun wali ${result.guardianUserName}.` : ''}`;
      busy = false; closeDecision(); await done(text, action === 'terima');
    } catch (error) { decisionError = error instanceof Error ? error.message : 'Keputusan belum dapat disimpan.'; decision?.focusFirstInvalid(); }
    finally { busy = false; }
  }

  const rowMeta = (r: Registration) => [`Wali ${r.guardianName} · ${r.guardianPhone}`, `Didaftarkan ${formatDate(r.createdAt.slice(0, 10))}`].join(' · ');
  const outcome = (r: Registration) => r.state === 'diterima' ? `Masuk ${r.className} mulai ${formatDate(r.startsOn)}${r.guardianUserName ? ` · akun wali ${r.guardianUserName}` : ''}`
    : r.decisionReason ? `Alasan: ${r.decisionReason}` : '';
  const decisionTitle = $derived(action === 'terima' ? 'Terima pendaftar' : action === 'tolak' ? 'Tolak pendaftar' : 'Batalkan pendaftaran');
</script>

<section class="panel registration" aria-labelledby="registration-title">
  <div class="records-head">
    <div><h2 id="registration-title">Pendaftar santri baru</h2><p class="muted">Catat calon santri dari berkas pendaftaran, lalu terima, tolak, atau batalkan. Menerima pendaftar langsung membuat data santri, penempatan kelas, biodata, dan akun wali bila dipilih.</p></div>
    <div class="records-head-actions"><button class="primary records-add" type="button" disabled={busy} onclick={event => openForm(null, event)}><Plus size={18} aria-hidden="true" />Tambah pendaftar</button></div>
  </div>
  <p class="records-feedback" class:failed bind:this={feedback} tabindex="-1" role={failed ? 'alert' : 'status'} aria-live="polite">{message}</p>
  {#if loadError}<div class="workspace-empty"><h3>Daftar pendaftar belum dapat dimuat</h3><p>{loadError}</p><button type="button" class="outline" onclick={load}>Coba lagi</button></div>
  {:else if loading && !rows.length}<p class="muted" role="status">Memuat pendaftar...</p>
  {:else if !rows.length}
    <div class="workspace-empty"><UserPlus size={28} aria-hidden="true" /><h3>Belum ada pendaftar</h3><p>Gunakan tombol Tambah pendaftar untuk mencatat calon santri.</p></div>
  {:else}
    <div class="records-toolbar">
      <div class="records-search"><Search size={18} aria-hidden="true" /><input type="search" aria-label="Cari pendaftar" placeholder="Cari nama santri, wali, atau No. HP" bind:value={query} /></div>
      <div class="records-filter" role="group" aria-label="Filter status pendaftar">
        {#each [['baru', `Baru (${counts.baru})`], ['diterima', `Diterima (${counts.diterima})`], ['ditolak', `Ditolak (${counts.ditolak})`], ['dibatalkan', `Dibatalkan (${counts.dibatalkan})`], ['semua', `Semua (${rows.length})`]] as [value, label]}
          <button type="button" aria-pressed={status === value} onclick={() => { status = value as typeof status; }}>{label}</button>
        {/each}
      </div>
    </div>
    {#if !visible.length}<p class="records-none">{status === 'baru' && !query.trim() ? 'Tidak ada pendaftar yang menunggu keputusan.' : 'Tidak ada pendaftar yang cocok dengan pencarian atau filter.'}</p>
    {:else}
      <ul class="records-rows" aria-label="Daftar pendaftar">
        {#each visible as r (r.id)}
          <li class="record-row registration-row">
            <UserPlus size={20} aria-hidden="true" />
            <span class="record-main">
              <span class="record-name">{r.studentName}</span>
              <span class="record-meta">{rowMeta(r)}</span>
              {#if outcome(r)}<span class="record-meta">{outcome(r)}</span>{/if}
              {#if r.state === 'baru' && r.duplicates.length}<span class="registration-flag">Kemungkinan sudah terdaftar: {r.duplicates.map(d => `${d.name}${d.className ? ` (${d.className})` : ''}`).join(', ')}</span>{/if}
              {#if r.state === 'baru' && r.guardianAccount}<span class="registration-flag info">Email wali sudah dipakai akun wali {r.guardianAccount.name}; hubungkan saat menerima.</span>{/if}
            </span>
            <span class="record-states"><span class="record-state" class:warn={r.state === 'baru'} class:off={r.state === 'ditolak' || r.state === 'dibatalkan'}>{stateLabels[r.state]}</span></span>
            {#if r.state === 'baru'}
              <span class="record-actions">
                <button type="button" class="outline" disabled={busy} onclick={event => openForm(r, event)} aria-label={`Ubah pendaftar ${r.studentName}`}><Pencil size={16} aria-hidden="true" /><span>Ubah</span></button>
                <button type="button" class="primary" disabled={busy} onclick={event => openDecision(r, 'terima', event)} aria-label={`Terima ${r.studentName}`}><Check size={16} aria-hidden="true" /><span>Terima</span></button>
                <button type="button" class="outline danger-text" disabled={busy} onclick={event => openDecision(r, 'tolak', event)} aria-label={`Tolak ${r.studentName}`}><X size={16} aria-hidden="true" /><span>Tolak</span></button>
                <button type="button" class="outline" disabled={busy} onclick={event => openDecision(r, 'batal', event)} aria-label={`Batalkan pendaftaran ${r.studentName}`}><span>Batalkan</span></button>
              </span>
            {:else}<span aria-hidden="true"></span>{/if}
          </li>
        {/each}
      </ul>
    {/if}
  {/if}
</section>

<RecordDrawer bind:this={drawer} id="registration-form" title={editing ? 'Ubah pendaftar' : 'Tambah pendaftar'} {busy} dirty={formDirty} error={formError}
  submitLabel={editing ? 'Simpan perubahan' : 'Simpan pendaftar'} onsubmit={saveForm} onrequestclose={requestCloseForm}>
  <fieldset class="drawer-group">
    <legend>Calon santri dan wali</legend>
    <div class="drawer-fields">
      <label class="wide">Nama calon santri<input bind:value={form.studentName} maxlength="150" required autocomplete="off" aria-invalid={!!formError && !form.studentName.trim()} disabled={busy} /></label>
      <label class="wide">Nama wali<input bind:value={form.guardianName} maxlength="150" required autocomplete="off" aria-invalid={!!formError && !form.guardianName.trim()} disabled={busy} /></label>
      <label>No. HP wali<input type="tel" bind:value={form.guardianPhone} maxlength="20" required autocomplete="off" aria-invalid={!!formError && !form.guardianPhone.trim()} disabled={busy} /></label>
      <label>Email wali (opsional)<input type="email" bind:value={form.guardianEmail} maxlength="254" autocomplete="off" disabled={busy} /></label>
      <label class="wide">Catatan (opsional)<textarea rows="2" maxlength="500" bind:value={form.note} disabled={busy}></textarea></label>
    </div>
    <p class="drawer-note">Email wali diperlukan bila akun wali akan dibuat saat pendaftar diterima.</p>
  </fieldset>
  {#each formGroups as group (group.title)}
    <fieldset class="drawer-group">
      <legend>{group.title}</legend>
      <div class="drawer-fields">
        {#each group.fields as field (field.key)}
          <label class:wide={field.key === 'address' || field.key === 'aspiration' || field.max === 150}>{field.label}
            {#if field.type === 'gender'}
              <select bind:value={form[field.key]} disabled={busy}><option value="">Belum diisi</option><option value="L">Laki-laki</option><option value="P">Perempuan</option></select>
            {:else if field.type === 'date'}
              <input type="date" bind:value={form[field.key]} max={today} disabled={busy} /><DateHint value={String(form[field.key] ?? '')} />
            {:else if field.type === 'count'}
              <input type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" autocomplete="off" bind:value={form[field.key]} disabled={busy} />
            {:else if field.key === 'address'}
              <textarea rows="3" maxlength={field.max} bind:value={form[field.key]} disabled={busy}></textarea>
            {:else}
              <input type="text" maxlength={field.max} autocomplete="off" bind:value={form[field.key]} disabled={busy} />
            {/if}
          </label>
        {/each}
      </div>
    </fieldset>
  {/each}
</RecordDrawer>

<RecordDrawer bind:this={decision} id="registration-decision" title={decisionTitle} {busy} dirty={decisionDirty} error={decisionError}
  submitLabel={action === 'terima' ? 'Terima dan buat data santri' : action === 'tolak' ? 'Tolak pendaftar' : 'Batalkan pendaftaran'} onsubmit={saveDecision} onrequestclose={requestCloseDecision}>
  {#if deciding}
    <p class="drawer-note">{deciding.studentName} · wali {deciding.guardianName} ({deciding.guardianPhone})</p>
    {#if action === 'terima'}
      {#if deciding.duplicates.length}<p class="registration-flag">Periksa dulu: santri dengan nama{deciding.profile?.birthDate ? ' dan tanggal lahir' : ''} yang sama sudah terdaftar ({deciding.duplicates.map(d => `${d.name}${d.className ? `, ${d.className}` : ''}`).join('; ')}).</p>{/if}
      <div class="drawer-fields">
        <label>Kelas<select bind:value={accept.classId} required aria-invalid={!!decisionError && !accept.classId} disabled={busy}><option value="">Pilih kelas</option>{#each activeClasses as c (c.id)}<option value={c.id}>{c.name}{c.cohortName ? ` · ${c.cohortName}` : ''}</option>{/each}</select></label>
        <label>Tanggal masuk<input type="date" bind:value={accept.startsOn} required disabled={busy} /><DateHint value={accept.startsOn} /></label>
        <label class="wide">NIS (opsional)<input bind:value={accept.nis} maxlength="50" autocomplete="off" placeholder="Kosongkan bila NIS resmi belum ada" disabled={busy} /></label>
      </div>
      <fieldset class="drawer-group">
        <legend>Akun wali</legend>
        <div class="registration-modes">
          <label><input type="radio" name="registration-guardian" value="tidak" bind:group={accept.mode} disabled={busy} /> Tidak sekarang</label>
          <label><input type="radio" name="registration-guardian" value="baru" bind:group={accept.mode} disabled={busy || !deciding.guardianEmail} /> Buat akun wali baru{deciding.guardianEmail ? ` (${deciding.guardianEmail})` : ' (isi email wali terlebih dahulu)'}</label>
          <label><input type="radio" name="registration-guardian" value="tautkan" bind:group={accept.mode} disabled={busy || !waliAccounts.length} /> Hubungkan ke akun wali yang sudah ada</label>
        </div>
        {#if accept.mode === 'baru'}
          <label>Kata sandi sementara<input type="text" bind:value={accept.password} minlength={PASSWORD_MIN} maxlength={PASSWORD_MAX} autocomplete="off" aria-invalid={!!decisionError && accept.password.length < PASSWORD_MIN} disabled={busy} /></label>
          <p class="drawer-note">Minimal {PASSWORD_MIN} karakter. Sampaikan kepada wali; wali wajib menggantinya saat pertama masuk.</p>
        {:else if accept.mode === 'tautkan'}
          <label>Akun wali<select bind:value={accept.userId} aria-invalid={!!decisionError && !accept.userId} disabled={busy}><option value="">Pilih akun wali</option>{#each waliAccounts as a (a.id)}<option value={a.id}>{a.name} · {a.email}</option>{/each}</select></label>
        {/if}
      </fieldset>
    {:else}
      <label>{action === 'tolak' ? 'Alasan penolakan' : 'Alasan pembatalan (opsional)'}<textarea rows="3" maxlength="300" bind:value={reason} required={action === 'tolak'} aria-invalid={!!decisionError && !reason.trim()} disabled={busy}></textarea></label>
      <p class="drawer-note">Data pendaftar tetap tersimpan sebagai riwayat.</p>
    {/if}
  {/if}
</RecordDrawer>
