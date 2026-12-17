<script lang="ts">
  import { tick } from 'svelte';
  import Pencil from '@lucide/svelte/icons/pencil';
  import RecordDrawer from './RecordDrawer.svelte';
  import DateHint from './DateHint.svelte';
  import { sendJson, type RequestFn } from './record-workspace';
  import { formatDate } from './date-format';
  import { genderLabel, type ProfileField, type ProfileValues } from './student-profile-fields';
  import { teacherGreeting, teacherProfileFields } from './teacher-profile-fields';

  type TeacherClass = { id: string; name: string; active: boolean; cohortName: string | null };
  type Profile = { teacherId: string; name: string; email: string; version: number; values: ProfileValues; classes: TeacherClass[] };
  // A teacher's personal data and the classes they teach. The teacher edits their own; an admin may correct it.
  let { teacherId, request, confirmDiscard, onchange, onsaved = async () => {}, self = false }: {
    teacherId: string; request: RequestFn; confirmDiscard: (message: string) => Promise<boolean>;
    onchange: (dirty: boolean, busy: boolean) => void; onsaved?: () => Promise<void>; self?: boolean;
  } = $props();

  let profile = $state<Profile | null>(null), loading = $state(false), loadError = $state(''), loadToken = 0;
  let busy = $state(false), message = $state(''), failed = $state(false), feedback = $state<HTMLElement>();
  let drawer = $state<RecordDrawer>(), editing = $state(false), formError = $state('');
  let form = $state<Record<string, string>>({}), initial = $state('');
  const dirty = $derived(editing && JSON.stringify(form) !== initial);
  $effect(() => onchange(dirty, busy));
  $effect(() => { void teacherId; void load(); });

  export function discardChanges() { closeEdit(); }

  async function load() {
    const token = ++loadToken; loading = true; loadError = ''; message = '';
    try {
      const data = await (await request(`/api/teachers/${encodeURIComponent(teacherId)}/profile`)).json();
      if (token === loadToken) profile = data;
    } catch (error) { if (token === loadToken) loadError = error instanceof Error ? error.message : 'Data diri tidak dapat dimuat.'; }
    finally { if (token === loadToken) loading = false; }
  }
  function age(birthDate: string) {
    const born = new Date(`${birthDate}T00:00:00Z`), now = new Date();
    let years = now.getUTCFullYear() - born.getUTCFullYear();
    if (now.getUTCMonth() < born.getUTCMonth() || (now.getUTCMonth() === born.getUTCMonth() && now.getUTCDate() < born.getUTCDate())) years--;
    return years;
  }
  function display(field: ProfileField, value: string | number | null) {
    if (value === null || value === '') return '';
    if (field.type === 'gender') return genderLabel[String(value)] ?? String(value);
    if (field.type === 'date') return field.key === 'birthDate' ? `${formatDate(String(value), 'long')} (${age(String(value))} tahun)` : formatDate(String(value), 'long');
    return String(value);
  }
  const classLabel = (cls: TeacherClass) => `${cls.name}${cls.cohortName ? ` (${cls.cohortName})` : ''}${cls.active ? '' : ' · nonaktif'}`;

  async function openEdit(event: Event) {
    if (!profile) return;
    form = Object.fromEntries(teacherProfileFields.map(f => [f.key, profile!.values[f.key] == null ? '' : String(profile!.values[f.key])]));
    initial = JSON.stringify(form); formError = ''; editing = true;
    await tick(); await drawer?.open(event.currentTarget);
  }
  function closeEdit() { editing = false; formError = ''; drawer?.close(); }
  async function requestCloseEdit() {
    if (busy) return;
    if (dirty && !await confirmDiscard('Data diri belum disimpan. Tutup formulir dan abaikan isian?')) return;
    closeEdit();
  }
  async function save() {
    if (!profile) return;
    if (!dirty) { closeEdit(); return; }
    busy = true; formError = '';
    try {
      profile = await sendJson(request, `/api/teachers/${encodeURIComponent(teacherId)}/profile`, 'PUT', { ...form, version: profile.version });
      busy = false; closeEdit(); message = 'Data diri tersimpan.'; failed = false;
      await onsaved(); await tick(); feedback?.focus();
    } catch (error) { formError = error instanceof Error ? error.message : 'Data diri belum dapat disimpan.'; drawer?.focusFirstInvalid(); }
    finally { busy = false; }
  }
</script>

{#if loading && !profile}<p role="status">Memuat data diri...</p>
{:else if loadError}<p class="drawer-error" role="alert">{loadError} <button type="button" class="outline" onclick={load}>Coba lagi</button></p>
{:else if profile}
  <p class="records-feedback" class:failed bind:this={feedback} tabindex="-1" role={failed ? 'alert' : 'status'} aria-live="polite">{message}</p>
  <section class="detail-section" aria-labelledby={`teacher-identity-${teacherId}`}>
    <div class="detail-section-head"><h3 id={`teacher-identity-${teacherId}`}>Data diri</h3><span class="detail-actions"><button type="button" class="outline" disabled={busy} onclick={openEdit}><Pencil size={16} aria-hidden="true" />Ubah data diri</button></span></div>
    <dl class="detail-list">
      <div><dt>Nama</dt><dd>{[teacherGreeting(String(profile.values.gender ?? '')), profile.name].filter(Boolean).join(' ')}</dd></div>
      <div><dt>Email masuk</dt><dd>{profile.email}</dd></div>
      {#each teacherProfileFields as field (field.key)}
        {@const shown = display(field, profile.values[field.key])}
        <div><dt>{field.label}</dt><dd class:detail-empty={!shown}>{shown || 'Belum diisi'}</dd></div>
      {/each}
    </dl>
  </section>
  <section class="detail-section" aria-labelledby={`teacher-classes-${teacherId}`}>
    <h3 id={`teacher-classes-${teacherId}`}>Kelas diampu</h3>
    {#if profile.classes.length}<ul class="teacher-class-list">{#each profile.classes as cls (cls.id)}<li>{classLabel(cls)}</li>{/each}</ul>
    {:else}<p class="muted">Belum mengampu kelas.</p>{/if}
    {#if self}<p class="drawer-note">Kelas diampu diatur oleh pengelola TPQ. Nama dan email masuk juga diubah oleh pengelola.</p>{/if}
  </section>
{/if}

<RecordDrawer bind:this={drawer} id={self ? 'my-profile-form' : 'teacher-profile-form'} title="Ubah data diri" {busy} {dirty} error={formError} submitLabel="Simpan data diri" onsubmit={save} onrequestclose={requestCloseEdit}>
  {#if profile}<p class="drawer-note">{profile.name}. Semua isian boleh dikosongkan bila belum diketahui.</p>{/if}
  <div class="drawer-fields">
    {#each teacherProfileFields as field (field.key)}
      <label class:wide={field.key === 'address'}>{field.label}
        {#if field.type === 'gender'}
          <select bind:value={form[field.key]} disabled={busy}><option value="">Belum diisi</option><option value="L">Laki-laki</option><option value="P">Perempuan</option></select>
        {:else if field.type === 'date'}
          <input type="date" bind:value={form[field.key]} max={new Date().toISOString().slice(0, 10)} disabled={busy} /><DateHint value={String(form[field.key] ?? '')} />
        {:else if field.key === 'address'}
          <textarea rows="3" maxlength={field.max} bind:value={form[field.key]} disabled={busy}></textarea>
        {:else}
          <input type={field.type === 'phone' ? 'tel' : 'text'} inputmode={field.type === 'phone' ? 'tel' : undefined} maxlength={field.max} autocomplete="off" bind:value={form[field.key]} disabled={busy} />
        {/if}
      </label>
    {/each}
  </div>
</RecordDrawer>
