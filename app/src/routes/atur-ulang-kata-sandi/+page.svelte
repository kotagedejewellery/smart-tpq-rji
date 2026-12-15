<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import AuthShell from '#lib/AuthShell.svelte';
  import PasswordField from '#lib/PasswordField.svelte';
  import { PASSWORD_MAX, PASSWORD_MIN } from '#lib/password-rules.ts';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import CircleAlert from '@lucide/svelte/icons/circle-alert';
  import CircleCheck from '@lucide/svelte/icons/circle-check';
  import LoaderCircle from '@lucide/svelte/icons/loader-circle';
  // Read once: the address bar is cleared so the token does not linger in history.
  const token = page.url.searchParams.get('token') ?? '';
  let invalid = $state(!token || page.url.searchParams.has('error'));
  let password = $state('');
  let confirmation = $state('');
  let passwordError = $state('');
  let confirmationError = $state('');
  let message = $state('');
  let done = $state(false);
  let busy = $state(false);
  let ready = $state(false);
  let form = $state<HTMLFormElement>();
  let result = $state<HTMLElement>();
  onMount(() => {
    ready = true;
    if (page.url.search) history.replaceState(history.state, '', page.url.pathname);
  });
  function validate() {
    passwordError = password.length < PASSWORD_MIN ? `Kata sandi baru minimal ${PASSWORD_MIN} karakter.` : password.length > PASSWORD_MAX ? `Kata sandi baru maksimal ${PASSWORD_MAX} karakter.` : '';
    confirmationError = !passwordError && confirmation !== password ? 'Ulangi kata sandi yang sama persis.' : '';
  }
  async function resetPassword(event: SubmitEvent) {
    event.preventDefault();
    if (busy || !ready) return;
    validate();
    message = '';
    if (passwordError || confirmationError) { form?.querySelector<HTMLInputElement>(passwordError ? '#new-password' : '#confirm-password')?.focus(); return; }
    busy = true;
    try {
      const response = await fetch('/api/auth/reset-password', { method: 'POST', signal: AbortSignal.timeout(30_000),
        headers: { 'content-type': 'application/json' }, body: JSON.stringify({ newPassword: password, token }) });
      if (response.ok) { done = true; password = ''; confirmation = ''; }
      else if (response.status === 429) message = 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
      else if (response.status >= 500) message = 'Layanan sedang mengalami gangguan. Coba beberapa saat lagi.';
      else {
        const body = await response.json().catch(() => ({}));
        if (body?.code === 'INVALID_TOKEN' || body?.code === 'USER_NOT_FOUND') invalid = true;
        else message = `Kata sandi belum dapat disimpan. Gunakan ${PASSWORD_MIN} sampai ${PASSWORD_MAX} karakter lalu coba lagi.`;
      }
    } catch { message = 'Tidak dapat terhubung. Periksa koneksi lalu coba lagi.'; }
    finally { busy = false; }
    if (done || invalid) { await Promise.resolve(); result?.focus(); }
  }
</script>
<svelte:head><title>Buat kata sandi baru | RJI Smart TPQ</title><meta name="referrer" content="no-referrer" /></svelte:head>
<AuthShell labelledby="reset-title">
  <h1 id="reset-title">Buat kata sandi baru</h1>
  {#if done}
    <div class="login-success" role="status" tabindex="-1" bind:this={result}>
      <CircleCheck size={20} aria-hidden="true" />
      <p>Kata sandi sudah diperbarui dan semua sesi lama telah keluar. Masuk dengan kata sandi baru Anda.</p>
    </div>
    <a class="login-submit login-note" href="/login">Masuk <ArrowRight size={18} aria-hidden="true" /></a>
  {:else if invalid}
    <div class="login-feedback" role="alert" tabindex="-1" bind:this={result}>
      <CircleAlert size={20} aria-hidden="true" />
      <p>Tautan ini tidak valid, sudah dipakai, atau sudah lewat 1 jam. Minta tautan baru untuk melanjutkan.</p>
    </div>
    <a class="login-submit login-note" href="/lupa-kata-sandi">Minta tautan baru <ArrowRight size={18} aria-hidden="true" /></a>
  {:else}
    <p class="login-description">Gunakan {PASSWORD_MIN} sampai {PASSWORD_MAX} karakter yang belum pernah Anda pakai di tempat lain. Setelah disimpan, semua sesi lama akan keluar.</p>
    <form bind:this={form} onsubmit={resetPassword} novalidate aria-busy={busy}>
      <div class="login-field">
        <label for="new-password">Kata sandi baru</label>
        <PasswordField id="new-password" name="newPassword" value={password} minlength={PASSWORD_MIN} maxlength={PASSWORD_MAX} autocomplete="new-password"
          required readonly={busy} aria-invalid={!!passwordError} aria-describedby={passwordError ? 'new-password-error' : 'new-password-hint'}
          oninput={event => { password = event.currentTarget.value; if (passwordError || confirmationError) validate(); }} />
        {#if passwordError}<p class="login-field-error" id="new-password-error">{passwordError}</p>{:else}<p class="login-hint" id="new-password-hint">Minimal {PASSWORD_MIN} karakter.</p>{/if}
      </div>
      <div class="login-field">
        <label for="confirm-password">Ulangi kata sandi baru</label>
        <PasswordField id="confirm-password" name="confirmation" value={confirmation} minlength={PASSWORD_MIN} maxlength={PASSWORD_MAX} autocomplete="new-password"
          required readonly={busy} aria-invalid={!!confirmationError} aria-describedby={confirmationError ? 'confirm-password-error' : undefined}
          oninput={event => { confirmation = event.currentTarget.value; if (confirmationError) validate(); }} />
        {#if confirmationError}<p class="login-field-error" id="confirm-password-error">{confirmationError}</p>{/if}
      </div>
      {#if message}<div class="login-feedback" role="alert"><CircleAlert size={20} aria-hidden="true" /><p>{message}</p></div>{/if}
      <button class="login-submit" type="submit" disabled={busy || !ready}>
        {#if busy}<LoaderCircle class="login-spinner" size={20} aria-hidden="true" />{/if}
        {!ready ? 'Menyiapkan…' : busy ? 'Menyimpan…' : 'Simpan kata sandi'}
      </button>
      <noscript><p class="login-field-error">Aktifkan JavaScript di browser untuk menyimpan kata sandi.</p></noscript>
    </form>
  {/if}
  <a class="login-back" href="/login"><ArrowLeft size={16} aria-hidden="true" />Kembali ke halaman masuk</a>
</AuthShell>
