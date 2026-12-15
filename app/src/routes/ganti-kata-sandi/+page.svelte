<script lang="ts">
  import { onMount } from 'svelte';
  import AuthShell from '#lib/AuthShell.svelte';
  import PasswordField from '#lib/PasswordField.svelte';
  import { PASSWORD_MAX, PASSWORD_MIN } from '#lib/password-rules.ts';
  import CircleAlert from '@lucide/svelte/icons/circle-alert';
  import LoaderCircle from '@lucide/svelte/icons/loader-circle';
  let { data } = $props();
  let current = $state('');
  let password = $state('');
  let confirmation = $state('');
  let errors = $state<Record<string, string>>({});
  let message = $state('');
  let busy = $state(false);
  let ready = $state(false);
  let form = $state<HTMLFormElement>();
  onMount(() => { ready = true; });
  function validate() {
    errors = {
      current: current ? '' : 'Masukkan kata sandi sementara dari pengelola TPQ.',
      password: password.length < PASSWORD_MIN ? `Kata sandi baru minimal ${PASSWORD_MIN} karakter.` : password.length > PASSWORD_MAX ? `Kata sandi baru maksimal ${PASSWORD_MAX} karakter.` : password === current ? 'Gunakan kata sandi yang berbeda dari kata sandi sementara.' : '',
      confirmation: confirmation !== password ? 'Ulangi kata sandi baru yang sama persis.' : ''
    };
    return Object.entries(errors).find(([, text]) => text)?.[0];
  }
  async function changePassword(event: SubmitEvent) {
    event.preventDefault();
    if (busy || !ready) return;
    message = '';
    const invalid = validate();
    if (invalid) { form?.querySelector<HTMLInputElement>(`#change-${invalid}`)?.focus(); return; }
    busy = true;
    let changed = false;
    try {
      const response = await fetch('/api/me/password', { method: 'POST', signal: AbortSignal.timeout(30_000),
        headers: { 'content-type': 'application/json' }, body: JSON.stringify({ currentPassword: current, newPassword: password }) });
      if (response.ok) changed = true;
      else if (response.status === 401) { window.location.replace('/login'); return; }
      else { const body = await response.json().catch(() => ({})); message = body.message || 'Kata sandi belum dapat diubah. Coba lagi.'; }
    } catch { message = 'Tidak dapat terhubung. Periksa koneksi lalu coba lagi.'; }
    finally { busy = false; }
    // A fresh document reloads the workspace with the restriction lifted.
    if (changed) window.location.replace('/akses');
  }
  async function signOut() {
    if (busy) return;
    busy = true;
    try { await fetch('/api/auth/sign-out', { method: 'POST', signal: AbortSignal.timeout(15_000) }); } catch { /* the login page still opens */ }
    window.location.replace('/login');
  }
  const describedBy = (key: string) => errors[key] ? `change-${key}-error` : undefined;
</script>
<svelte:head><title>Ganti kata sandi sementara | RJI Smart TPQ</title></svelte:head>
<AuthShell labelledby="change-title">
  <h1 id="change-title">Ganti kata sandi sementara</h1>
  <p class="login-description">Assalamu'alaikum, {data.name}. Pengelola TPQ telah mengatur ulang kata sandi Anda. Buat kata sandi baru sebelum melanjutkan.</p>
  <form bind:this={form} onsubmit={changePassword} novalidate aria-busy={busy}>
    <div class="login-field">
      <label for="change-current">Kata sandi sementara</label>
      <PasswordField id="change-current" name="currentPassword" value={current} maxlength={PASSWORD_MAX} autocomplete="current-password" required readonly={busy}
        aria-invalid={!!errors.current} aria-describedby={describedBy('current')} oninput={event => { current = event.currentTarget.value; }} />
      {#if errors.current}<p class="login-field-error" id="change-current-error">{errors.current}</p>{/if}
    </div>
    <div class="login-field">
      <label for="change-password">Kata sandi baru</label>
      <PasswordField id="change-password" name="newPassword" value={password} minlength={PASSWORD_MIN} maxlength={PASSWORD_MAX} autocomplete="new-password" required readonly={busy}
        aria-invalid={!!errors.password} aria-describedby={describedBy('password') ?? 'change-password-hint'} oninput={event => { password = event.currentTarget.value; }} />
      {#if errors.password}<p class="login-field-error" id="change-password-error">{errors.password}</p>{:else}<p class="login-hint" id="change-password-hint">Minimal {PASSWORD_MIN} karakter.</p>{/if}
    </div>
    <div class="login-field">
      <label for="change-confirmation">Ulangi kata sandi baru</label>
      <PasswordField id="change-confirmation" name="confirmation" value={confirmation} minlength={PASSWORD_MIN} maxlength={PASSWORD_MAX} autocomplete="new-password" required readonly={busy}
        aria-invalid={!!errors.confirmation} aria-describedby={describedBy('confirmation')} oninput={event => { confirmation = event.currentTarget.value; }} />
      {#if errors.confirmation}<p class="login-field-error" id="change-confirmation-error">{errors.confirmation}</p>{/if}
    </div>
    {#if message}<div class="login-feedback" role="alert"><CircleAlert size={20} aria-hidden="true" /><p>{message}</p></div>{/if}
    <button class="login-submit" type="submit" disabled={busy || !ready}>
      {#if busy}<LoaderCircle class="login-spinner" size={20} aria-hidden="true" />{/if}
      {!ready ? 'Menyiapkan…' : busy ? 'Menyimpan…' : 'Simpan dan lanjutkan'}
    </button>
  </form>
  <p class="login-hint login-note">Bukan akun Anda? <button class="login-inline" type="button" onclick={signOut} disabled={busy}>Keluar</button></p>
</AuthShell>
