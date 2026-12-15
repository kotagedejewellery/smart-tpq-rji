<script lang="ts">
  import { tick } from 'svelte';
  import Plus from '@lucide/svelte/icons/plus';
  import Search from '@lucide/svelte/icons/search';
  import UserRound from '@lucide/svelte/icons/user-round';
  import Link2 from '@lucide/svelte/icons/link-2';
  import Pencil from '@lucide/svelte/icons/pencil';
  import KeyRound from '@lucide/svelte/icons/key-round';
  import Power from '@lucide/svelte/icons/power';
  import Unlink from '@lucide/svelte/icons/unlink';
  import RecordDrawer from './RecordDrawer.svelte';
  import { PASSWORD_MAX, PASSWORD_MIN, passwordLengthValid } from './password-rules';
  import { sendJson, type Ask, type RequestFn } from './record-workspace';
  import PasswordField from './PasswordField.svelte';
  import Pagination from './Pagination.svelte';
  import { pageItems } from './pagination';

  type Account = { id: string; name: string; email: string; role: string; enabled: boolean };
  type Link = { userId: string; userName: string; role: 'guru' | 'wali'; targetId: string; targetName: string };
  type Option = { id: string; name: string; active?: boolean };
  type Mode = 'create' | 'edit' | 'password' | 'link';
  let { accounts, links, classes, students, request, confirm, confirmDiscard, onchange, onsaved }: {
    accounts: Account[]; links: Link[]; classes: Option[]; students: Option[];
    request: RequestFn;
    confirm: Ask; confirmDiscard: (message: string) => Promise<boolean>;
    onchange: (dirty: boolean, busy: boolean) => void; onsaved: () => Promise<void>;
  } = $props();

  const roleLabel: Record<string, string> = { admin: 'Admin', guru: 'Guru', wali: 'Wali santri' };
  let accountQuery = $state(''), accountRole = $state<'semua' | 'guru' | 'wali'>('semua');
  let linkQuery = $state(''), linkFilter = $state<'semua' | 'guru' | 'wali'>('semua');
  let busy = $state(false), message = $state(''), failed = $state(false), feedback = $state<HTMLElement>();
  let linkMessage = $state(''), linkFailed = $state(false), linkFeedback = $state<HTMLElement>();
  let drawer = $state<RecordDrawer>(), mode = $state<Mode>('create'), target = $state<Account | null>(null), open = $state(false), formError = $state('');
  let form = $state({ name: '', email: '', role: 'guru', password: '', userId: '', targetId: '' }), initial = $state('');
  // The password input is uncontrolled; a new key per opening guarantees it starts empty.
  let opening = $state(0);
  const dirty = $derived(open && JSON.stringify(form) !== initial);
  $effect(() => onchange(dirty, busy));

  let accountPage = $state(0), linkPage = $state(0);
  $effect(() => { void accountQuery; void accountRole; accountPage = 0; });
  $effect(() => { void linkQuery; void linkFilter; linkPage = 0; });
  const visibleAccounts = $derived.by(() => {
    const text = accountQuery.trim().toLocaleLowerCase('id');
    return accounts.filter(a => (accountRole === 'semua' || a.role === accountRole)
      && (!text || a.name.toLocaleLowerCase('id').includes(text) || a.email.toLowerCase().includes(text)));
  });
  const visibleLinks = $derived.by(() => {
    const text = linkQuery.trim().toLocaleLowerCase('id');
    return links.filter(l => (linkFilter === 'semua' || l.role === linkFilter)
      && (!text || l.userName.toLocaleLowerCase('id').includes(text) || l.targetName.toLocaleLowerCase('id').includes(text)));
  });
  const linkRole = $derived(form.role === 'wali' ? 'wali' : 'guru');
  const linkAccounts = $derived(accounts.filter(a => a.role === linkRole && a.enabled));
  // Inactive classes keep their history but cannot receive new assignments.
  const linkTargets = $derived(linkRole === 'guru' ? classes.filter(c => c.active !== false) : students);
  const titles: Record<Mode, string> = { create: 'Tambah akun guru atau wali', edit: 'Ubah akun', password: 'Atur ulang kata sandi', link: 'Tambah penugasan atau hubungan wali' };
  const submitLabels: Record<Mode, string> = { create: 'Buat akun', edit: 'Simpan perubahan', password: 'Atur ulang kata sandi', link: 'Berikan akses' };

  export function discardChanges() { closeDrawer(); }

  async function openDrawer(next: Mode, account: Account | null, event: Event) {
    mode = next; target = account; formError = '';
    form = { name: account?.name ?? '', email: account?.email ?? '', role: 'guru', password: '', userId: '', targetId: '' };
    initial = JSON.stringify(form); open = true; opening++;
    await tick(); await drawer?.open(event.currentTarget);
  }
  function closeDrawer() { open = false; target = null; formError = ''; drawer?.close(); }
  async function requestClose() {
    if (busy) return;
    if (dirty && !await confirmDiscard('Isian belum disimpan. Tutup formulir dan abaikan isian?')) return;
    closeDrawer();
  }
  const send = (url: string, method: string, body: Record<string, unknown> = {}) => sendJson(request, url, method, body);
  // Announce the result only after the list reflects it.
  async function report(text: string, links = false) {
    if (links) { linkFailed = false; linkMessage = ''; } else { failed = false; message = ''; }
    let shown = text;
    try { await onsaved(); } catch { shown = `${text} Daftar belum dapat dimuat ulang; muat ulang halaman.`; }
    if (links) linkMessage = shown; else message = shown;
  }
  function fail(text: string, links = false) { if (links) { linkFailed = true; linkMessage = text; } else { failed = true; message = text; } }
  async function focusFeedback(links = false) { await tick(); (links ? linkFeedback : feedback)?.focus(); }
  const nameOf = (list: Option[] | Account[], id: string) => list.find(item => item.id === id)?.name ?? '';

  function invalid(): string {
    if ((mode === 'create' || mode === 'edit') && (!form.name.trim() || !form.email.trim())) return 'Lengkapi nama dan email.';
    if ((mode === 'create' || mode === 'password') && !passwordLengthValid(form.password)) return `Kata sandi harus ${PASSWORD_MIN} sampai ${PASSWORD_MAX} karakter.`;
    if (mode === 'link' && (!form.userId || !form.targetId)) return linkRole === 'guru' ? 'Pilih guru dan kelas.' : 'Pilih wali dan santri.';
    return '';
  }

  async function save() {
    formError = invalid();
    if (formError) { drawer?.focusFirstInvalid(); return; }
    const account = target;
    if (mode === 'password' && account && !await confirm({ title: 'Atur ulang kata sandi?', message: `Atur ulang kata sandi ${account.name}? Seluruh sesi akun tersebut akan diakhiri.`, confirm: 'Atur ulang kata sandi', danger: true })) return;
    if (mode === 'link' && !await confirm({ title: 'Berikan akses?', message: `Berikan akses ${nameOf(accounts, form.userId)} ke ${nameOf(linkTargets, form.targetId)}? Pengguna dapat mengakses data sesuai perannya.`, confirm: 'Berikan akses' })) return;
    busy = true;
    try {
      let text: string;
      if (mode === 'create') {
        await send('/api/accounts', 'POST', { name: form.name.trim(), email: form.email.trim(), role: form.role, password: form.password });
        text = `Akun ${form.name.trim()} berhasil dibuat.`; accountQuery = ''; accountRole = 'semua';
      } else if (mode === 'edit' && account) {
        await send(`/api/accounts/${encodeURIComponent(account.id)}`, 'PATCH', { name: form.name.trim(), email: form.email.trim() });
        text = `Akun ${form.name.trim()} berhasil diperbarui.`;
      } else if (mode === 'password' && account) {
        await send(`/api/accounts/${encodeURIComponent(account.id)}/reset-password`, 'POST', { password: form.password });
        text = `Kata sandi ${account.name} berhasil diatur ulang. Sesi akun tersebut telah diakhiri.`;
      } else {
        await send('/api/access-links', 'POST', { role: linkRole, userId: form.userId, targetId: form.targetId });
        text = `Akses ke ${nameOf(linkTargets, form.targetId)} berhasil diberikan.`;
      }
      const isLink = mode === 'link';
      busy = false; closeDrawer(); await report(text, isLink);
    } catch (error) { formError = error instanceof Error ? error.message : 'Data belum dapat disimpan.'; drawer?.focusFirstInvalid(); }
    finally { busy = false; }
  }

  async function toggleEnabled(account: Account) {
    if (busy) return;
    if (!await confirm({ title: 'Ubah status akun?', message: `${account.enabled ? 'Nonaktifkan' : 'Aktifkan'} akun ${account.name}?${account.enabled ? ' Sesi aktif akan berakhir; penugasan dan riwayat tetap tersimpan.' : ''}`, confirm: account.enabled ? 'Nonaktifkan akun' : 'Aktifkan akun', danger: account.enabled })) return;
    busy = true;
    try { await send(`/api/accounts/${encodeURIComponent(account.id)}/status`, 'PATCH', { enabled: !account.enabled }); await report(`Akun ${account.name} ${account.enabled ? 'dinonaktifkan' : 'diaktifkan kembali'}.`); }
    catch (error) { fail(error instanceof Error ? error.message : 'Status akun tidak dapat diubah.'); }
    finally { busy = false; await focusFeedback(); }
  }

  async function unlink(link: Link) {
    if (busy || !await confirm({ title: 'Cabut akses pengguna?', message: `Akses ${link.userName} ke ${link.targetName} akan dicabut.`, confirm: 'Cabut akses', danger: true })) return;
    busy = true;
    try { await send('/api/access-links', 'DELETE', { role: link.role, userId: link.userId, targetId: link.targetId }); await report(`Akses ${link.userName} ke ${link.targetName} dicabut.`, true); }
    catch (error) { fail(error instanceof Error ? error.message : 'Akses tidak dapat dicabut.', true); }
    finally { busy = false; await focusFeedback(true); }
  }
</script>

<section class="panel" aria-labelledby="account-list-title">
  <div class="records-head">
    <div><h2 id="account-list-title">Akun pengguna</h2><p class="muted">Admin dapat mengubah nama dan email, mengatur ulang kata sandi, atau menonaktifkan akun guru dan wali. Peran akun tidak dapat diubah.</p></div>
    <button class="primary records-add" type="button" disabled={busy} onclick={event => openDrawer('create', null, event)}><Plus size={18} aria-hidden="true" />Tambah akun</button>
  </div>
  <div class="records-toolbar">
    <div class="records-search"><Search size={18} aria-hidden="true" /><input type="search" aria-label="Cari akun" placeholder="Cari nama atau email" bind:value={accountQuery} /></div>
    <div class="records-filter" role="group" aria-label="Filter peran akun">
      {#each [['semua', 'Semua'], ['guru', 'Guru'], ['wali', 'Wali']] as [value, text]}
        <button type="button" aria-pressed={accountRole === value} onclick={() => { accountRole = value as typeof accountRole; }}>{text}</button>
      {/each}
    </div>
  </div>
  <p class="records-feedback" class:failed bind:this={feedback} tabindex="-1" role={failed ? 'alert' : 'status'} aria-live="polite">{message}</p>
  {#if !visibleAccounts.length}
    <p class="records-none">Tidak ada akun yang cocok dengan pencarian atau filter.</p>
  {:else}
    <ul class="records-rows" aria-label="Daftar akun">
      {#each pageItems(visibleAccounts, accountPage) as account (account.id)}
        <li class="record-row" class:inactive={!account.enabled}>
          <UserRound size={20} aria-hidden="true" />
          <span class="record-main"><span class="record-name">{account.name}</span><span class="record-meta">{account.email} · {roleLabel[account.role] ?? account.role}</span></span>
          {#if !account.enabled}<span class="record-state off">Nonaktif</span>{:else}<span aria-hidden="true"></span>{/if}
          <span class="record-actions">
            {#if account.role !== 'admin'}
              <button type="button" class="outline" disabled={busy} onclick={event => openDrawer('edit', account, event)} aria-label={`Ubah akun ${account.name}`}><Pencil size={16} aria-hidden="true" /><span>Ubah</span></button>
              <button type="button" class="outline" disabled={busy || !account.enabled} onclick={event => openDrawer('password', account, event)} aria-label={`Atur ulang kata sandi ${account.name}`}><KeyRound size={16} aria-hidden="true" /><span>Kata sandi</span></button>
              <button type="button" class="outline" disabled={busy} onclick={() => toggleEnabled(account)} aria-label={`${account.enabled ? 'Nonaktifkan' : 'Aktifkan'} akun ${account.name}`}><Power size={16} aria-hidden="true" /><span>{account.enabled ? 'Nonaktifkan' : 'Aktifkan'}</span></button>
            {/if}
          </span>
        </li>
      {/each}
    </ul>
    <Pagination total={visibleAccounts.length} bind:page={accountPage} noun="akun" label="Halaman daftar akun" />
  {/if}
</section>

<section class="panel" aria-labelledby="link-list-title">
  <div class="records-head">
    <div><h2 id="link-list-title">Penugasan dan hubungan wali</h2><p class="muted">Guru mengakses kelas yang ditugaskan; wali hanya melihat santri yang terhubung. Pastikan identitas wali sebelum menautkan.</p></div>
    <button class="primary records-add" type="button" disabled={busy || !accounts.some(a => a.role !== 'admin' && a.enabled)} onclick={event => openDrawer('link', null, event)}><Link2 size={18} aria-hidden="true" />Tambah akses</button>
  </div>
  {#if links.length}
    <div class="records-toolbar">
      <div class="records-search"><Search size={18} aria-hidden="true" /><input type="search" aria-label="Cari penugasan" placeholder="Cari pengguna, kelas, atau santri" bind:value={linkQuery} /></div>
      <div class="records-filter" role="group" aria-label="Filter jenis akses">
        {#each [['semua', 'Semua'], ['guru', 'Guru → kelas'], ['wali', 'Wali → santri']] as [value, text]}
          <button type="button" aria-pressed={linkFilter === value} onclick={() => { linkFilter = value as typeof linkFilter; }}>{text}</button>
        {/each}
      </div>
    </div>
  {/if}
  <p class="records-feedback" class:failed={linkFailed} bind:this={linkFeedback} tabindex="-1" role={linkFailed ? 'alert' : 'status'} aria-live="polite">{linkMessage}</p>
  {#if !links.length}
    <div class="workspace-empty"><Link2 size={28} aria-hidden="true" /><h3>Belum ada penugasan</h3><p>Tugaskan guru ke kelas atau hubungkan wali dengan santri.</p></div>
  {:else if !visibleLinks.length}
    <p class="records-none">Tidak ada penugasan yang cocok dengan pencarian atau filter.</p>
  {:else}
    <ul class="records-rows" aria-label="Daftar penugasan">
      {#each pageItems(visibleLinks, linkPage) as link (`${link.role}:${link.userId}:${link.targetId}`)}
        <li class="record-row">
          <Link2 size={20} aria-hidden="true" />
          <span class="record-main"><span class="record-name">{link.targetName}</span><span class="record-meta">{link.role === 'guru' ? 'Guru' : 'Wali'}: {link.userName}</span></span>
          <span class="record-state off">{link.role === 'guru' ? 'Kelas' : 'Santri'}</span>
          <span class="record-actions"><button type="button" class="outline danger-text" disabled={busy} onclick={() => unlink(link)} aria-label={`Cabut akses ${link.userName} ke ${link.targetName}`}><Unlink size={16} aria-hidden="true" /><span>Cabut</span></button></span>
        </li>
      {/each}
    </ul>
    <Pagination total={visibleLinks.length} bind:page={linkPage} noun="penugasan" label="Halaman daftar penugasan" />
  {/if}
</section>

<RecordDrawer bind:this={drawer} id="account-form" title={titles[mode]} {busy} {dirty} error={formError} submitLabel={submitLabels[mode]} onsubmit={save} onrequestclose={requestClose}>
  {#if mode === 'password' && target}<p class="drawer-note">Pastikan identitas {target.name} terlebih dahulu. Seluruh sesi akun tersebut akan berakhir.</p>{/if}
  <div class="drawer-fields">
    {#if mode === 'create' || mode === 'edit'}
      <label class="wide">Nama<input bind:value={form.name} maxlength="150" required autocomplete="off" disabled={busy} /></label>
      <label class="wide">Email<input type="email" bind:value={form.email} maxlength="254" required autocomplete="off" disabled={busy} /></label>
    {/if}
    {#if mode === 'create' || mode === 'link'}
      <label class="wide">Peran<select bind:value={form.role} disabled={busy} onchange={() => { form.userId = ''; form.targetId = ''; }}><option value="guru">Guru</option><option value="wali">Wali santri</option></select></label>
    {/if}
    {#if mode === 'create' || mode === 'password'}
      {#key opening}<label class="wide">{mode === 'create' ? 'Kata sandi awal' : 'Kata sandi baru'}<PasswordField minlength={PASSWORD_MIN} maxlength={PASSWORD_MAX} autocomplete="new-password" required disabled={busy} oninput={event => { form.password = event.currentTarget.value; }} /></label>{/key}
    {/if}
    {#if mode === 'link'}
      <label class="wide">{linkRole === 'guru' ? 'Guru' : 'Wali'}<select bind:value={form.userId} required disabled={busy}><option value="">Pilih akun</option>{#each linkAccounts as account (account.id)}<option value={account.id}>{account.name}</option>{/each}</select></label>
      <label class="wide">{linkRole === 'guru' ? 'Kelas' : 'Santri'}<select bind:value={form.targetId} required disabled={busy}><option value="">{linkRole === 'guru' ? 'Pilih kelas' : 'Pilih santri'}</option>{#each linkTargets as item (item.id)}<option value={item.id}>{item.name}</option>{/each}</select></label>
    {/if}
  </div>
  {#if mode === 'create'}<p class="drawer-note">Kata sandi awal minimal {PASSWORD_MIN} karakter. Admin dapat mengatur ulang kata sandi guru dan wali.</p>{/if}
  {#if mode === 'edit'}<p class="drawer-note">Email dipakai untuk masuk. Beri tahu pengguna jika email diubah.</p>{/if}
</RecordDrawer>
