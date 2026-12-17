<script lang="ts" generics="Student extends { id: string; name: string; nis: string; nisTemporary: boolean; className: string | null; active: boolean; inactiveReason: ExitReason | null; inactiveOn: string | null }">
  import { tick, type Snippet } from 'svelte';
  import X from '@lucide/svelte/icons/x';
  import UserRound from '@lucide/svelte/icons/user-round';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Camera from '@lucide/svelte/icons/camera';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import RecordDrawer from './RecordDrawer.svelte';
  import { sendJson, type Ask, type RequestFn } from './record-workspace';
  import { genderLabel, profileFields, profileGroups, type ProfileField, type ProfileValues } from './student-profile-fields';
  import { resizePhoto } from './photo-resize';
  import { formatDate } from './date-format';
  import DateHint from './DateHint.svelte';
  import { studentStatusText, type ExitReason } from './student-status';

  type Profile = { studentId: string; version: number; canEdit: boolean; values: ProfileValues; photo: number | null };
  type Tab = 'biodata' | 'riwayat';
  // Side panel for one student: biodata (view, edit, photo) and the learning history rendered by the page.
  let { request, confirm, confirmDiscard, onchange, onhistory, history }: {
    request: RequestFn; confirm: Ask; confirmDiscard: (message: string) => Promise<boolean>;
    onchange: (dirty: boolean, busy: boolean) => void; onhistory: (student: Student) => void; history: Snippet;
  } = $props();

  let dialog: HTMLDialogElement, opener: HTMLElement | null = null, loadToken = 0, historyFor = '';
  let student = $state<Student | null>(null), tab = $state<Tab>('biodata');
  let profile = $state<Profile | null>(null), loading = $state(false), loadError = $state('');
  let busy = $state(false), message = $state(''), failed = $state(false), feedback = $state<HTMLElement>();
  let photoInput = $state<HTMLInputElement>(), biodataPanel = $state<HTMLElement>(), historyPanel = $state<HTMLElement>();
  let drawer = $state<RecordDrawer>(), editing = $state(false), formError = $state('');
  let form = $state<Record<string, string>>({}), initial = $state('');
  const dirty = $derived(editing && JSON.stringify(form) !== initial);
  $effect(() => onchange(dirty, busy));

  export async function open(next: Student, nextTab: Tab, trigger: EventTarget | null) {
    opener = trigger instanceof HTMLElement ? trigger : null;
    student = next; profile = null; message = ''; failed = false; historyFor = '';
    if (!dialog.open) dialog.showModal();
    void load();
    await selectTab(nextTab, true);
  }
  export function close() { closeEdit(); if (dialog?.open) dialog.close(); }
  export function discardChanges() { closeEdit(); }

  function closed() {
    closeEdit();
    const target = opener; void tick().then(() => { if (target?.isConnected) target.focus(); });
  }
  async function load() {
    if (!student) return;
    const token = ++loadToken; loading = true; loadError = '';
    try {
      const data = await (await request(`/api/students/${encodeURIComponent(student.id)}/profile`)).json();
      if (token === loadToken) profile = data;
    } catch (error) { if (token === loadToken) loadError = error instanceof Error ? error.message : 'Biodata tidak dapat dimuat.'; }
    finally { if (token === loadToken) loading = false; }
  }
  async function selectTab(next: Tab, focusPanel = false) {
    tab = next;
    // Load the history once per opening; switching tabs keeps what is shown.
    if (next === 'riwayat' && student && historyFor !== student.id) { historyFor = student.id; onhistory(student); }
    await tick();
    if (focusPanel) (next === 'riwayat' ? historyPanel : biodataPanel)?.focus();
  }
  function tabKey(event: KeyboardEvent) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const next: Tab = tab === 'biodata' ? 'riwayat' : 'biodata';
    void selectTab(next).then(() => dialog.querySelector<HTMLElement>(`#student-tab-${next}`)?.focus());
  }

  const formatLong = (value: string) => formatDate(value, 'long');
  function age(birthDate: string) {
    const born = new Date(`${birthDate}T00:00:00Z`), now = new Date();
    let years = now.getUTCFullYear() - born.getUTCFullYear();
    if (now.getUTCMonth() < born.getUTCMonth() || (now.getUTCMonth() === born.getUTCMonth() && now.getUTCDate() < born.getUTCDate())) years--;
    return years;
  }
  function display(field: ProfileField, value: string | number | null) {
    if (value === null || value === '') return '';
    if (field.type === 'gender') return genderLabel[String(value)] ?? String(value);
    if (field.type === 'date') return field.key === 'birthDate' ? `${formatLong(String(value))} (${age(String(value))} tahun)` : formatLong(String(value));
    return String(value);
  }
  async function announce(text: string, error = false) { message = text; failed = error; await tick(); feedback?.focus(); }

  async function openEdit(event: Event) {
    if (!profile) return;
    form = Object.fromEntries(profileFields.map(f => [f.key, profile!.values[f.key] == null ? '' : String(profile!.values[f.key])]));
    initial = JSON.stringify(form); formError = ''; editing = true;
    await tick(); await drawer?.open(event.currentTarget);
  }
  function closeEdit() { editing = false; formError = ''; drawer?.close(); }
  async function requestCloseEdit() {
    if (busy) return;
    if (dirty && !await confirmDiscard('Biodata belum disimpan. Tutup formulir dan abaikan isian?')) return;
    closeEdit();
  }
  async function save() {
    if (!student || !profile) return;
    if (!dirty) { closeEdit(); return; }
    if (form.childOrder && form.siblingCount && Number(form.childOrder) > Number(form.siblingCount)) { formError = 'Anak ke- tidak boleh lebih besar dari jumlah bersaudara.'; drawer?.focusFirstInvalid(); return; }
    busy = true; formError = '';
    try {
      profile = await sendJson(request, `/api/students/${encodeURIComponent(student.id)}/profile`, 'PUT', { ...form, version: profile.version });
      busy = false; closeEdit(); await announce('Biodata tersimpan.');
    } catch (error) { formError = error instanceof Error ? error.message : 'Biodata belum dapat disimpan.'; drawer?.focusFirstInvalid(); }
    finally { busy = false; }
  }

  async function choosePhoto() {
    const file = photoInput?.files?.[0];
    if (photoInput) photoInput.value = '';
    if (!file || !student || busy) return;
    busy = true; message = ''; failed = false;
    try {
      const photo = await resizePhoto(file);
      profile = await (await request(`/api/students/${encodeURIComponent(student.id)}/photo`, { method: 'PUT', headers: { 'content-type': photo.type }, body: photo })).json();
      busy = false; await announce('Foto tersimpan.');
    } catch (error) { busy = false; await announce(error instanceof Error ? error.message : 'Foto belum dapat disimpan.', true); }
    finally { busy = false; }
  }
  async function removePhoto() {
    if (!student || busy) return;
    if (!await confirm({ title: 'Hapus foto?', message: `Foto ${student.name} akan dihapus. Biodata lain tidak berubah.`, confirm: 'Hapus foto', danger: true })) return;
    busy = true; message = ''; failed = false;
    try { profile = await sendJson(request, `/api/students/${encodeURIComponent(student.id)}/photo`, 'DELETE'); busy = false; await announce('Foto dihapus.'); }
    catch (error) { busy = false; await announce(error instanceof Error ? error.message : 'Foto belum dapat dihapus.', true); }
    finally { busy = false; }
  }
</script>

<dialog class="record-drawer detail-drawer" bind:this={dialog} aria-labelledby="student-detail-title"
  oncancel={event => { if (busy) event.preventDefault(); }} onclose={closed}>
  {#if student}
    <div class="detail-body">
      <div class="drawer-head">
        <div class="detail-identity">
          {#if profile?.photo}<img class="detail-photo" src={`/api/students/${encodeURIComponent(student.id)}/photo?v=${profile.photo}`} alt={`Foto ${student.name}`} width="72" height="72" />
          {:else}<span class="detail-photo placeholder" aria-hidden="true"><UserRound size={32} /></span>{/if}
          <div><h2 id="student-detail-title">{student.name}</h2><p class="record-meta">{student.nisTemporary ? 'ID sementara' : `NIS ${student.nis}`} · {student.className ?? 'Tanpa kelas saat ini'}{student.active ? '' : ` · ${studentStatusText(student)}`}</p></div>
        </div>
        <button type="button" class="drawer-close" aria-label="Tutup detail santri" disabled={busy} onclick={() => close()}><X size={20} aria-hidden="true" /></button>
      </div>
      <div class="detail-tabs" role="tablist" aria-label="Detail santri">
        {#each [['biodata', 'Biodata'], ['riwayat', 'Riwayat pembelajaran']] as [value, text] (value)}
          <button type="button" role="tab" id={`student-tab-${value}`} aria-controls={`student-${value === 'biodata' ? 'biodata' : 'history'}`} aria-selected={tab === value} tabindex={tab === value ? 0 : -1}
            onclick={() => selectTab(value as Tab)} onkeydown={tabKey}>{text}</button>
        {/each}
      </div>

      <div id="student-biodata" class="detail-panel" role="tabpanel" aria-labelledby="student-tab-biodata" tabindex="-1" bind:this={biodataPanel} hidden={tab !== 'biodata'}>
        {#if loading}<p role="status">Memuat biodata...</p>
        {:else if loadError}<p class="drawer-error" role="alert">{loadError} <button type="button" class="outline" onclick={load}>Coba lagi</button></p>
        {:else if profile}
          <p class="records-feedback" class:failed bind:this={feedback} tabindex="-1" role={failed ? 'alert' : 'status'} aria-live="polite">{message}</p>
          {#if profile.canEdit}
            <div class="detail-actions">
              <button type="button" class="outline" disabled={busy} onclick={openEdit}><Pencil size={16} aria-hidden="true" />Ubah biodata</button>
              <button type="button" class="outline" disabled={busy} onclick={() => photoInput?.click()}><Camera size={16} aria-hidden="true" />{busy ? 'Memproses...' : profile.photo ? 'Ganti foto' : 'Tambah foto'}</button>
              {#if profile.photo}<button type="button" class="outline danger-text" disabled={busy} onclick={removePhoto}><Trash2 size={16} aria-hidden="true" />Hapus foto</button>{/if}
              <input type="file" accept="image/jpeg,image/png,image/webp" hidden bind:this={photoInput} onchange={choosePhoto} />
            </div>
          {/if}
          {#each profileGroups as group (group.title)}
            {@const fields = group.fields.filter(field => field.key in profile!.values)}
            {#if fields.length}
              <section class="detail-section" aria-labelledby={`detail-${group.title}`}>
                <h3 id={`detail-${group.title}`}>{group.title}</h3>
                <dl class="detail-list">
                  {#each fields as field (field.key)}
                    {@const shown = display(field, profile.values[field.key])}
                    <div><dt>{field.label}</dt><dd class:detail-empty={!shown}>{shown || 'Belum diisi'}</dd></div>
                  {/each}
                </dl>
              </section>
            {/if}
          {/each}
          {#if !profile.canEdit}<p class="drawer-note">Hubungi pengelola TPQ bila ada data yang perlu diperbaiki.</p>{/if}
        {/if}
      </div>
      <div id="student-history" class="detail-panel" role="tabpanel" aria-labelledby="student-tab-riwayat" tabindex="-1" bind:this={historyPanel} hidden={tab !== 'riwayat'}>
        {@render history()}
      </div>
    </div>
  {/if}
</dialog>

<RecordDrawer bind:this={drawer} id="profile-form" title="Ubah biodata" {busy} {dirty} error={formError} submitLabel="Simpan biodata" onsubmit={save} onrequestclose={requestCloseEdit}>
  {#if student}<p class="drawer-note">{student.name}. Kosongkan isian yang belum diketahui.</p>{/if}
  {#each profileGroups as group (group.title)}
    <fieldset class="drawer-group">
      <legend>{group.title}</legend>
      <div class="drawer-fields">
        {#each group.fields as field (field.key)}
          <label class:wide={field.key === 'address' || field.key === 'aspiration' || field.max === 150}>{field.label}
            {#if field.type === 'gender'}
              <select bind:value={form[field.key]} disabled={busy}><option value="">Belum diisi</option><option value="L">Laki-laki</option><option value="P">Perempuan</option></select>
            {:else if field.type === 'date'}
              <input type="date" bind:value={form[field.key]} max={new Date().toISOString().slice(0, 10)} disabled={busy} /><DateHint value={String(form[field.key] ?? '')} />
            {:else if field.type === 'count'}
              <input type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" autocomplete="off" bind:value={form[field.key]} disabled={busy} />
            {:else if field.key === 'address'}
              <textarea rows="3" maxlength={field.max} bind:value={form[field.key]} disabled={busy}></textarea>
            {:else}
              <input type={field.type === 'phone' ? 'tel' : 'text'} maxlength={field.max} autocomplete="off" bind:value={form[field.key]} disabled={busy} />
            {/if}
          </label>
        {/each}
      </div>
    </fieldset>
  {/each}
</RecordDrawer>
