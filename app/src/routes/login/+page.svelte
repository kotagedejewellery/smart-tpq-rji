<script lang="ts">
  import { afterNavigate, goto } from '$app/navigation';
  import { onMount } from 'svelte';
  import rjiLogo from '#lib/assets/rji-logo.png';
  import AuthShell from '#lib/AuthShell.svelte';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
  import Eye from '@lucide/svelte/icons/eye';
  import EyeOff from '@lucide/svelte/icons/eye-off';
  import CircleAlert from '@lucide/svelte/icons/circle-alert';
  import LoaderCircle from '@lucide/svelte/icons/loader-circle';
  let { data } = $props();
  let email = $state('');
  let password = $state('');
  let busy = $state(false);
  let ready = $state(false);
  let message = $state('');
  let signedIn = $state(false);
  let showPassword = $state(false);
  let capsLock = $state(false);
  let emailTouched = $state(false);
  let passwordTouched = $state(false);
  let emailError = $state('');
  let emailInput: HTMLInputElement;
  let passwordInput: HTMLInputElement;
  const passwordError = $derived(passwordTouched && !password ? 'Masukkan kata sandi.' : '');
  onMount(() => { ready = true; });
  afterNavigate(({ to }) => {
    if (signedIn && to?.url.pathname === '/login') {
      signedIn = false;
      message = 'Sesi masuk belum dapat digunakan. Silakan masuk kembali.';
    }
  });
  function validateEmail() {
    emailTouched = true;
    emailError = !emailInput.value.trim() ? 'Masukkan alamat email.'
      : emailInput.validity.typeMismatch ? 'Masukkan email yang valid, misalnya nama@email.com.' : '';
  }
  function checkCapsLock(event: KeyboardEvent) {
    capsLock = event.getModifierState('CapsLock');
  }
  async function signIn(event: SubmitEvent) {
    event.preventDefault();
    if (busy || !ready || signedIn) return;
    email = email.trim();
    validateEmail();
    passwordTouched = true;
    message = '';
    if (emailError || !password) {
      (emailError ? emailInput : passwordInput).focus();
      return;
    }
    busy = true; message = '';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);
    try {
      const response = await fetch('/api/auth/sign-in/email', { method: 'POST', signal: controller.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: email.trim(), password }) });
      if (response.ok) {
        signedIn = true;
        password = '';
        passwordTouched = false;
        try { await goto('/akses'); }
        catch { message = 'Anda sudah masuk, tetapi halaman belum dapat dibuka. Pilih Buka halaman utama untuk melanjutkan.'; }
      }
      else if (response.status === 429) message = 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
      else if (response.status >= 500) message = 'Layanan sedang mengalami gangguan. Coba beberapa saat lagi.';
      else message = 'Email atau kata sandi tidak dapat diverifikasi. Periksa kembali atau hubungi pengelola TPQ.';
    } catch { message = controller.signal.aborted ? 'Waktu tunggu habis. Status masuk belum dapat dipastikan. Periksa koneksi lalu coba lagi.' : 'Tidak dapat terhubung. Periksa koneksi lalu coba lagi.'; }
    finally { clearTimeout(timeout); busy = false; }
  }
</script>
<svelte:head><title>Masuk | RJI Smart TPQ</title></svelte:head>
<AuthShell labelledby="login-title">
  <img class="login-logo" src={rjiLogo} width="248" height="98" alt="Yayasan Riyadhul Jannah Indonesia" />
  <h1 id="login-title">Selamat datang kembali</h1>
  <p class="login-description">Masuk menggunakan akun yang disediakan pengelola TPQ.</p>
  <form onsubmit={signIn} novalidate aria-busy={busy}>
    <div class="login-field">
      <label for="email">Email</label>
      <input id="email" name="email" type="email" bind:this={emailInput} bind:value={email}
        placeholder="nama@email.com" autocomplete="username" autocapitalize="none" spellcheck={false}
        required readonly={busy || signedIn} aria-invalid={!!emailError} aria-describedby={emailError ? 'email-error' : undefined}
        onblur={validateEmail} oninput={() => { if (emailTouched) validateEmail(); }} />
      {#if emailError}<p class="login-field-error" id="email-error">{emailError}</p>{/if}
    </div>
    <div class="login-field">
      <label for="password">Kata sandi</label>
      <div class="login-password">
        <input id="password" name="password" type={showPassword ? 'text' : 'password'} bind:this={passwordInput} bind:value={password}
          placeholder="Masukkan kata sandi" autocomplete="current-password" required readonly={busy || signedIn}
          aria-invalid={!!passwordError} aria-describedby={[passwordError ? 'password-error' : '', capsLock ? 'caps-lock' : ''].filter(Boolean).join(' ') || undefined}
          onblur={() => { passwordTouched = !signedIn; capsLock = false; }} onkeydown={checkCapsLock} onkeyup={checkCapsLock} />
        <button class="login-reveal" type="button" aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
          aria-controls="password" onclick={() => { showPassword = !showPassword; }}>
          {#if showPassword}<EyeOff size={20} aria-hidden="true" />{:else}<Eye size={20} aria-hidden="true" />{/if}
        </button>
      </div>
      {#if passwordError}<p class="login-field-error" id="password-error">{passwordError}</p>{/if}
      {#if capsLock}<p class="login-caps" id="caps-lock" role="status">Caps Lock aktif. Periksa huruf besar pada kata sandi.</p>{/if}
    </div>
    {#if message}
      <div class="login-feedback" role="alert"><CircleAlert size={20} aria-hidden="true" /><p>{message}</p></div>
    {/if}
    {#if signedIn && !busy}
      <a class="login-submit" href="/akses">Buka halaman utama <ArrowRight size={18} aria-hidden="true" /></a>
    {:else}
      <button class="login-submit" type="submit" disabled={busy || !ready}>
        {#if busy}<LoaderCircle class="login-spinner" size={20} aria-hidden="true" />{/if}
        {!ready ? 'Menyiapkan…' : signedIn ? 'Membuka halaman…' : busy ? 'Sedang masuk…' : 'Masuk'}
        {#if !busy && ready}<ArrowRight size={18} aria-hidden="true" />{/if}
      </button>
    {/if}
    <span class="login-sr-only" role="status">{busy ? (signedIn ? 'Berhasil masuk. Membuka halaman utama.' : 'Sedang memverifikasi akun Anda.') : ''}</span>
    <noscript><p class="login-field-error">Aktifkan JavaScript di browser untuk masuk ke RJI Smart TPQ.</p></noscript>
  </form>
  <aside class="login-support" aria-label="Bantuan masuk">
    <h2>Butuh bantuan masuk?</h2>
    {#if data.resetByEmail}
      <p>Guru dan wali santri dapat mengatur ulang kata sandi lewat email. Belum memiliki akun atau email tidak aktif? Hubungi pengelola TPQ.</p>
    {:else}
      <p>Lupa kata sandi atau belum memiliki akun? Hubungi pengelola TPQ.</p>
    {/if}
    <div class="login-support-links">
      {#if data.resetByEmail}<a href="/lupa-kata-sandi">Lupa kata sandi</a>{/if}
      <a class="login-site-link" href="https://riyadhuljannah.id/" target="_blank" rel="noopener noreferrer">Kunjungi website resmi TPQ <ArrowUpRight size={16} aria-hidden="true" /><span class="login-sr-only"> (terbuka di tab baru)</span></a>
    </div>
  </aside>
</AuthShell>
