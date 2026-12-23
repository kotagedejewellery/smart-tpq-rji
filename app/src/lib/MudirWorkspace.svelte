<script lang="ts">
  import { tick } from 'svelte';
  import Plus from '@lucide/svelte/icons/plus';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import Landmark from '@lucide/svelte/icons/landmark';
  import MapPin from '@lucide/svelte/icons/map-pin';
  import RecordDrawer from './RecordDrawer.svelte';
  import DateHint from './DateHint.svelte';
  import { sendJson, type Ask, type RequestFn } from './record-workspace';
  import { formatDate } from './date-format';
  import { institutionName } from './institution';
  import { genderLabel } from './student-profile-fields';
  import { mudirProfileFields } from './mudir-profile-fields';

  type Term = { id: string; name: string; phone: string | null; startsOn: string; endsOn: string | null } & Record<string, string | null>;
  type Period = { schoolYear: string; semester: number; startsOn: string; endsOn: string };
  let { periods, request, confirm, confirmDiscard, onchange, oncurrent }: {
    periods: Period[]; request: RequestFn; confirm: Ask; confirmDiscard: (message: string) => Promise<boolean>;
    onchange: (dirty: boolean, busy: boolean) => void; oncurrent: (name: string | null) => void;
  } = $props();

  let terms = $state<Term[]>([]), loading = $state(false), loadError = $state(''), loaded = $state(false);
  let busy = $state(false), message = $state(''), failed = $state(false), feedback = $state<HTMLElement>();
  let drawer = $state<RecordDrawer>(), editing = $state<Term | null>(null), open = $state(false), formError = $state('');
  let form = $state<Record<string, string>>({ name: '', phone: '', startsOn: '' }), initial = $state('');
  const bioForm = (term: Term | null) => Object.fromEntries(mudirProfileFields.map(f => [f.key, term?.[f.key] ?? '']));
  // One labelled line under the term, so a place of birth is not read as an address.
  const born = (t: Term) => t.birthPlace ? `Lahir di ${[t.birthPlace, t.birthDate ? formatDate(t.birthDate, 'long') : ''].filter(Boolean).join(', ')}` : t.birthDate ? `Lahir ${formatDate(t.birthDate, 'long')}` : '';
  const bioSummary = (t: Term) => [t.gender ? genderLabel[t.gender] ?? t.gender : '', born(t), t.education ? `Pendidikan ${t.education}` : '', t.address ? `Alamat ${t.address}` : '']
    .filter(Boolean).join(' · ');
  // The drawer edits either a mudir term or the place written before the date on printed documents.
  let mode = $state<'term' | 'place'>('term'), place = $state(''), placeForm = $state('');
  const dirty = $derived(open && (mode === 'place' ? placeForm !== place : JSON.stringify(form) !== initial));
  $effect(() => onchange(dirty, busy));

  const today = new Date().toLocaleDateString('en-CA');
  const status = (t: Term) => t.startsOn > today ? 'Akan menjabat' : t.endsOn && t.endsOn < today ? 'Selesai' : 'Aktif';
  // Like EMIS: the school year and semester the term started in, read from Semester rather than typed again.
  const periodOf = (date: string) => { const p = periods.find(x => x.startsOn <= date && x.endsOn >= date); return p ? `${p.schoolYear} · Semester ${p.semester}` : ''; };
  const dayBefore = (iso: string) => new Date(Date.parse(`${iso}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
  const latest = $derived(terms[0] ?? null);
  // Numbers are kept as typed; shown one way (0852 2768 3832) whether entered as 62… or 08….
  const phoneLabel = (phone: string) => { const digits = phone.replace(/\D/g, '').replace(/^62/, '0'); return digits.length >= 9 ? digits.replace(/^(\d{4})(\d{4})(\d+)$/, '$1 $2 $3') : phone; };

  export function discardChanges() { closeDrawer(); }
  export async function load() {
    loading = true; loadError = '';
    try {
      const [termList, institution] = await Promise.all([request('/api/mudir').then(r => r.json()), request('/api/institution').then(r => r.json())]);
      terms = termList; place = institution.place ?? ''; loaded = true; oncurrent(terms.find(t => status(t) === 'Aktif')?.name ?? null);
    } catch (error) { loadError = error instanceof Error ? error.message : 'Data mudir belum dapat dimuat.'; }
    finally { loading = false; }
  }

  async function openDrawer(term: Term | null, event: Event) {
    mode = 'term'; editing = term; formError = '';
    form = term ? { name: term.name, phone: term.phone ?? '', startsOn: term.startsOn, ...bioForm(term) } : { name: '', phone: '', startsOn: '', ...bioForm(null) };
    initial = JSON.stringify(form); open = true;
    await tick(); await drawer?.open(event.currentTarget);
  }
  async function openPlace(event: Event) {
    mode = 'place'; editing = null; formError = ''; placeForm = place; open = true;
    await tick(); await drawer?.open(event.currentTarget);
  }
  function closeDrawer() { open = false; editing = null; formError = ''; drawer?.close(); }
  async function requestClose() {
    if (busy) return;
    if (dirty && !await confirmDiscard(mode === 'place' ? 'Tempat penandatanganan belum disimpan. Tutup formulir dan abaikan isian?' : 'Isian mudir belum disimpan. Tutup formulir dan abaikan isian?')) return;
    closeDrawer();
  }

  async function save() {
    if (mode === 'place') return savePlace();
    if (!form.name.trim() || !form.startsOn) { formError = 'Lengkapi nama lengkap dan tanggal mulai menjabat.'; drawer?.focusFirstInvalid(); return; }
    if (editing && !dirty) { closeDrawer(); return; }
    const body = { name: form.name.trim(), phone: form.phone.trim(), startsOn: form.startsOn, ...Object.fromEntries(mudirProfileFields.map(f => [f.key, form[f.key].trim()])) };
    // Recording a new mudir ends the current term; say so before it happens.
    if (!editing && latest && form.startsOn > latest.startsOn && !await confirm({ title: 'Catat mudir baru?',
      message: `Masa jabatan ${latest.name} akan berakhir pada ${formatDate(dayBefore(form.startsOn))}, lalu ${body.name} menjabat mulai ${formatDate(form.startsOn)}. Riwayat mudir sebelumnya tetap tersimpan.`, confirm: 'Catat mudir baru' })) return;
    busy = true; formError = '';
    try {
      await sendJson(request, editing ? `/api/mudir/${encodeURIComponent(editing.id)}` : '/api/mudir', editing ? 'PATCH' : 'POST', body);
      const text = editing ? `Data mudir ${body.name} diperbarui.` : `Mudir ${body.name} dicatat mulai ${formatDate(body.startsOn)}.`;
      busy = false; closeDrawer(); await reportSaved(text);
    } catch (error) { formError = error instanceof Error ? error.message : 'Data mudir belum dapat disimpan.'; drawer?.focusFirstInvalid(); }
    finally { busy = false; }
  }

  async function savePlace() {
    const value = placeForm.trim();
    if (!value) { formError = 'Isi tempat penandatanganan, misalnya Yogyakarta.'; drawer?.focusFirstInvalid(); return; }
    if (value === place) { closeDrawer(); return; }
    busy = true; formError = '';
    try {
      await sendJson(request, '/api/institution', 'PUT', { place: value });
      busy = false; closeDrawer(); await reportSaved(`Tempat penandatanganan diubah menjadi ${value}.`);
    } catch (error) { formError = error instanceof Error ? error.message : 'Tempat penandatanganan belum dapat disimpan.'; drawer?.focusFirstInvalid(); }
    finally { busy = false; }
  }

  async function remove(term: Term) {
    const previous = terms[1];
    if (busy || !await confirm({ title: 'Hapus data mudir?', message: `Data ${term.name} dihapus, misalnya karena salah catat.${previous ? ` ${previous.name} kembali tercatat sebagai mudir aktif.` : ''} Penghapusan tercatat di riwayat audit.`, confirm: 'Hapus data mudir', danger: true })) return;
    busy = true;
    try { await sendJson(request, `/api/mudir/${encodeURIComponent(term.id)}`, 'DELETE'); busy = false; await reportSaved(`Data mudir ${term.name} dihapus.`); }
    catch (error) { failed = true; message = error instanceof Error ? error.message : 'Data mudir belum dapat dihapus.'; await tick(); feedback?.focus(); }
    finally { busy = false; }
  }

  async function reportSaved(text: string) {
    failed = false; message = '';
    await load();
    message = loadError ? `${text} Daftar belum dapat dimuat ulang; muat ulang halaman.` : text;
    await tick(); feedback?.focus();
  }
</script>

<section class="panel" aria-labelledby="mudir-title">
  <div class="records-head">
    <div><h2 id="mudir-title">Riwayat mudir</h2><p class="muted">Mudir yang menjabat tampil untuk semua pengguna dan pada blok “Mengetahui” dokumen cetak. No. HP hanya terlihat oleh admin.</p></div>
    <button class="primary records-add" type="button" disabled={busy || loading} onclick={event => openDrawer(null, event)}><Plus size={18} aria-hidden="true" />Catat mudir</button>
  </div>
  <p class="records-feedback" class:failed bind:this={feedback} tabindex="-1" role={failed ? 'alert' : 'status'} aria-live="polite">{message}</p>
  {#if loading && !loaded}<p role="status">Memuat data mudir...</p>
  {:else if loadError}<div class="workspace-empty"><h3>Data mudir belum dapat dimuat</h3><p>{loadError}</p><button type="button" class="outline" onclick={load}>Coba lagi</button></div>
  {:else if !terms.length}
    <div class="workspace-empty"><Landmark size={28} aria-hidden="true" /><h3>Belum ada data mudir</h3><p>Catat mudir {institutionName} agar namanya tampil di sistem dan pada dokumen resmi.</p></div>
  {:else}
    <ul class="records-rows even-actions" aria-label="Riwayat mudir">
      {#each terms as term, index (term.id)}
        <li class="record-row">
          <Landmark size={20} aria-hidden="true" />
          <span class="record-main"><span class="record-name">{term.name}</span>
            <span class="record-meta">{formatDate(term.startsOn)} – {term.endsOn ? formatDate(term.endsOn) : 'sekarang'}{periodOf(term.startsOn) ? ` · mulai ${periodOf(term.startsOn)}` : ''}{term.phone ? ` · ${phoneLabel(term.phone)}` : ''}</span>
            <span class="record-meta">{bioSummary(term) || 'Biodata belum diisi'}</span></span>
          <span class="record-state" class:off={status(term) === 'Selesai'} class:warn={status(term) === 'Akan menjabat'}>{status(term)}</span>
          <span class="record-actions">
            <button type="button" class="outline" disabled={busy} onclick={event => openDrawer(term, event)} aria-label={`Ubah data mudir ${term.name}`}><Pencil size={16} aria-hidden="true" /><span>Ubah</span></button>
            {#if index === 0}<button type="button" class="outline danger-text" disabled={busy} onclick={() => remove(term)} aria-label={`Hapus data mudir ${term.name}`}><Trash2 size={16} aria-hidden="true" /><span>Hapus</span></button>{/if}
          </span>
        </li>
      {/each}
    </ul>
  {/if}
  {#if loaded && !loadError}
    <h3 class="mudir-place-title" id="mudir-place-title">Dokumen cetak</h3>
    <ul class="records-rows even-actions mudir-place-rows" aria-labelledby="mudir-place-title">
      <li class="record-row">
        <MapPin size={20} aria-hidden="true" />
        <span class="record-main"><span class="record-name">{place || 'Belum diisi'}</span>
          <span class="record-meta">Tempat penandatanganan, ditulis sebelum tanggal di atas “Mengetahui,”</span></span>
        <span class="record-actions">
          <button type="button" class="outline" disabled={busy} onclick={openPlace} aria-label="Ubah tempat penandatanganan"><Pencil size={16} aria-hidden="true" /><span>Ubah</span></button>
        </span>
      </li>
    </ul>
  {/if}
</section>

<RecordDrawer bind:this={drawer} id="mudir-form" title={mode === 'place' ? 'Ubah tempat penandatanganan' : editing ? 'Ubah data mudir' : 'Catat mudir'} {busy} {dirty} error={formError}
  submitLabel={mode === 'place' || editing ? 'Simpan perubahan' : 'Simpan mudir'} onsubmit={save} onrequestclose={requestClose}>
  {#if mode === 'place'}
  <div class="drawer-fields">
    <label class="wide">Tempat penandatanganan<input bind:value={placeForm} maxlength="60" required autocomplete="off" placeholder="Misalnya Yogyakarta" disabled={busy} /></label>
  </div>
  <p class="muted">Tampil sebagai “{placeForm.trim() || 'Yogyakarta'}, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}” di atas blok “Mengetahui,” pada Daftar Kelas, Jadwal KBM, dan Laporan Kelas.</p>
  {:else}
  <div class="drawer-fields">
    <label class="wide">Nama lengkap dan gelar<input bind:value={form.name} maxlength="150" required autocomplete="off" placeholder="Misalnya Widodo S.E.I., M.E" disabled={busy} /></label>
    <label>No. HP/WA<input type="tel" bind:value={form.phone} maxlength="20" autocomplete="off" inputmode="tel" disabled={busy} /></label>
    <label>Tanggal mulai menjabat<input type="date" bind:value={form.startsOn} required disabled={busy} /><DateHint value={form.startsOn} /></label>
  </div>
  {#if !editing && latest}<p class="drawer-note">Masa jabatan {latest.name} berakhir sehari sebelum tanggal mulai mudir baru.</p>{/if}
  <fieldset class="drawer-group mudir-bio">
    <legend>Biodata</legend>
    <p class="drawer-note">Semua isian boleh dikosongkan bila belum diketahui. Biodata hanya terlihat oleh admin.</p>
    <div class="drawer-fields">
      {#each mudirProfileFields as field (field.key)}
        <label class:wide={field.key !== 'birthPlace' && field.key !== 'birthDate'}>{field.label}
          {#if field.type === 'gender'}
            <select bind:value={form[field.key]} disabled={busy}><option value="">Belum diisi</option><option value="L">Laki-laki</option><option value="P">Perempuan</option></select>
          {:else if field.type === 'date'}
            <input type="date" bind:value={form[field.key]} max={today} disabled={busy} /><DateHint value={form[field.key]} />
          {:else if field.key === 'address'}
            <textarea rows="3" maxlength={field.max} bind:value={form[field.key]} disabled={busy}></textarea>
          {:else}
            <input type="text" maxlength={field.max} autocomplete="off" bind:value={form[field.key]} disabled={busy} />
          {/if}
        </label>
      {/each}
    </div>
  </fieldset>
  {/if}
</RecordDrawer>
