<script lang="ts">
  import { onMount } from 'svelte';
  import AuthShell from '#lib/AuthShell.svelte';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import CircleAlert from '@lucide/svelte/icons/circle-alert';
  import CircleCheck from '@lucide/svelte/icons/circle-check';
  import LoaderCircle from '@lucide/svelte/icons/loader-circle';
  let { data } = $props();
  let email = $state('');
  let emailError = $state('');
  let message = $state('');
  let sent = $state(false);
  let busy = $state(false);
  let ready = $state(false);
  let emailInput = $state<HTMLInputElement>();
  let result = $state<HTMLElement>();
  onMount(() => { ready = true; });
  function validateEmail() {
    if (!emailInput) return;
    emailError = !emailInput.value.trim() ? 'Masukkan alamat email.'
      : emailInput.validity.typeMismatch ? 'Masukkan email yang valid, misalnya nama@email.com.' : '';
  }
  async function requestReset(event: SubmitEvent) {
    event.preventDefault();
    if (busy || !ready) return;
    email = email.trim();
    validateEmail();
    message = '';
    if (emailError) { emailInput?.focus(); return; }
    busy = true;
    try {
      const response = await fetch('/api/auth/request-password-reset', { method: 'POST', signal: AbortSignal.timeout(30_000),
        headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, redirectTo: '/atur-ulang-kata-sandi' }) });
      if (response.ok) sent = true;
      else if (response.status === 429) message = 'Terlalu banyak permintaan. Tunggu beberapa menit lalu coba lagi.';
      else if (response.status >= 500) message = 'Layanan sedang mengalami gangguan. Coba beberapa saat lagi.';
      else message = 'Permintaan belum dapat diproses. Periksa email lalu coba lagi.';
    } catch { message = 'Tidak dapat terhubung. Periksa koneksi lalu coba lagi.'; }
    finally { busy = false; }
    if (sent) { await Promise.resolve(); result?.focus(); }
  }
</script>
<svelte:head><title>Lupa kata sandi | RJI Smart TPQ</title></svelte:head>
<AuthShell labelledby="forgot-title">
  <h1 id="forgot-title">Lupa kata sandi</h1>
  {#if !data.resetByEmail}
    <p class="login-description">Atur ulang lewat email belum tersedia. Hubungi pengelola TPQ untuk mendapatkan kata sandi sementara.</p>
  {:else if sent}
    <div class="login-success" role="status" tabindex="-1" bind:this={result}>
      <CircleCheck size={20} aria-hidden="true" />
      <p>Jika <strong>{email}</strong> terdaftar sebagai akun guru atau wali santri, tautan untuk membuat kata sandi baru sudah dikirim. Periksa kotak masuk dan folder spam. Tautan berlaku 1 jam.</p>
    </div>
    <p class="login-hint login-note">Email tidak datang dalam beberapa menit? Pastikan alamatnya benar, lalu <button class="login-inline" type="button" onclick={() => { sent = false; }}>kirim ulang</button>, atau hubungi pengelola TPQ.</p>
  {:else}
    <p class="login-description">Masukkan email akun guru atau wali santri. Kami akan mengirim tautan untuk membuat kata sandi baru.</p>
    <form onsubmit={requestReset} novalidate aria-busy={busy}>
      <div class="login-field">
        <label for="email">Email</label>
        <input id="email" name="email" type="email" bind:this={emailInput} bind:value={email}
          placeholder="nama@email.com" autocomplete="username" autocapitalize="none" spellcheck={false}
          required readonly={busy} aria-invalid={!!emailError} aria-describedby={emailError ? 'email-error' : undefined}
          onblur={() => { if (email) validateEmail(); }} oninput={() => { if (emailError) validateEmail(); }} />
        {#if emailError}<p class="login-field-error" id="email-error">{emailError}</p>{/if}
      </div>
      {#if message}<div class="login-feedback" role="alert"><CircleAlert size={20} aria-hidden="true" /><p>{message}</p></div>{/if}
      <button class="login-submit" type="submit" disabled={busy || !ready}>
        {#if busy}<LoaderCircle class="login-spinner" size={20} aria-hidden="true" />{/if}
        {!ready ? 'Menyiapkan…' : busy ? 'Mengirim…' : 'Kirim tautan'}
      </button>
      <noscript><p class="login-field-error">Aktifkan JavaScript di browser untuk mengirim permintaan.</p></noscript>
    </form>
    <p class="login-hint login-note">Akun admin dipulihkan oleh pengelola server.</p>
  {/if}
  <a class="login-back" href="/login"><ArrowLeft size={16} aria-hidden="true" />Kembali ke halaman masuk</a>
</AuthShell>
