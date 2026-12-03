<script lang="ts">
  import { afterNavigate, goto } from '$app/navigation';
  import { onMount } from 'svelte';
  import rjiLogo from '#lib/assets/rji-logo.png';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
  import Eye from '@lucide/svelte/icons/eye';
  import EyeOff from '@lucide/svelte/icons/eye-off';
  import CircleAlert from '@lucide/svelte/icons/circle-alert';
  import LoaderCircle from '@lucide/svelte/icons/loader-circle';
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
<main class="login-page">
  <div class="login-layout">
    <section class="login-intro" aria-label="Tentang RJI Smart TPQ">
      <div class="login-identity">
        <strong>RJI Smart TPQ</strong>
      </div>
      <div class="login-story">
        <h2>Mendampingi setiap<br class="desktop-break" /> langkah belajar.</h2>
        <p>Catat pembelajaran, pantau perkembangan santri, dan akses rapor dalam satu tempat.</p>
      </div>
      <div class="login-intro-footer">
        <span>Terhubung dalam proses belajar.</span>
        <p>Admin, guru, dan wali santri.</p>
      </div>
    </section>
    <section class="login-form-panel" aria-labelledby="login-title">
      <div class="login-form-content">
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
          <p>Lupa kata sandi atau belum memiliki akun? Hubungi pengelola TPQ.</p>
          <a href="https://riyadhuljannah.id/" target="_blank" rel="noopener noreferrer">Kunjungi website resmi TPQ <ArrowUpRight size={16} aria-hidden="true" /><span class="login-sr-only"> (terbuka di tab baru)</span></a>
        </aside>
      </div>
      <footer class="login-footer">TPQ Riyadhul Jannah Indonesia</footer>
    </section>
  </div>
</main>

<style>
  .login-page { min-height: 100svh; max-width: none; margin: 0; padding: 0; background: var(--paper); }
  .login-page ::selection { background: #d9eaca; color: #17392c; }
  .login-layout { display: grid; grid-template-columns: 45% 55%; width: 100%; min-height: 100svh; background: var(--paper); }
  .login-intro { background: var(--deep); color: #fff; padding: clamp(32px, 4vw, 80px); display: flex; flex-direction: column; gap: 64px; min-width: 0; }
  .login-identity { display: flex; flex-direction: column; align-items: flex-start; gap: 14px; }
  .login-logo { display: block; width: 248px; max-width: 100%; height: auto; margin-bottom: 24px; }
  .login-identity strong { display: block; font-size: 19px; font-weight: 650; }
  .login-story { margin: auto 0; }
  .login-story h2 { color: #fff; font-size: clamp(32px, 3.2vw, 52px); font-weight: 550; line-height: 1.2; letter-spacing: -.025em; text-wrap: balance; }
  .login-story p { margin-top: 24px; max-width: 32ch; font-size: 16px; line-height: 1.75; color: #c5d9ce; }
  .login-intro-footer { border-top: 1px solid #497063; padding-top: 24px; font-size: 14px; line-height: 1.6; }
  .login-intro-footer span { color: #e7d499; }
  .login-intro-footer p { color: #c5d9ce; margin-top: 4px; }
  .login-form-panel { padding: 48px clamp(32px, 4vw, 80px) 24px; display: flex; flex-direction: column; align-items: center; gap: 32px; min-width: 0; }
  .login-form-content { width: 100%; max-width: 480px; margin: auto; }
  .login-form-content h1 { font-size: 28px; line-height: 1.25; letter-spacing: -.025em; text-wrap: balance; }
  .login-description { margin-top: 12px; color: #52665b; font-size: 15px; line-height: 1.6; }
  form { display: grid; gap: 22px; margin-top: 32px; }
  .login-field { display: grid; gap: 8px; }
  label { color: var(--ink); font-size: 14px; font-weight: 650; }
  input { width: 100%; min-width: 0; min-height: 50px; border: 1px solid var(--control-border); border-radius: var(--control-radius); padding: 12px 14px; color: var(--ink); background: #fff; font-size: 16px; line-height: 1.5; caret-color: var(--green); transition: border-color var(--motion-fast), background-color var(--motion-fast); }
  input::placeholder { color: #65756b; opacity: 1; }
  input:hover { border-color: var(--green); }
  input:focus-visible { outline: 3px solid var(--focus); outline-offset: 3px; }
  input[aria-invalid='true'] { border-color: #ac3434; }
  input[readonly] { background: #f3f6f3; }
  .login-password { position: relative; }
  .login-password input { padding-right: 54px; }
  .login-reveal { position: absolute; right: 3px; top: 3px; bottom: 3px; width: 44px; display: grid; place-items: center; border: 0; border-radius: 6px; color: #52665b; background: transparent; }
  .login-reveal:hover { background: #eaf1eb; color: var(--green); }
  .login-field-error, .login-caps { font-size: 14px; line-height: 1.5; color: #982d2d; }
  .login-caps { color: #745019; }
  .login-feedback { display: flex; align-items: flex-start; gap: 10px; padding: 14px; border: 1px solid #d89898; background: #fff4f2; border-radius: 8px; color: #852b2b; font-size: 14px; line-height: 1.6; }
  .login-feedback :global(svg) { flex-shrink: 0; margin-top: 1px; }
  .login-submit { display: flex; align-items: center; justify-content: center; gap: 10px; width: 100%; min-height: 50px; padding: 12px 16px; border: 1px solid var(--green); border-radius: var(--control-radius); background: var(--green); color: white; font-size: 16px; font-weight: 650; text-decoration: none; }
  .login-submit:hover:not(:disabled) { background: var(--deep); }
  .login-submit:disabled { opacity: 1; background: #456959; border-color: #456959; cursor: wait; }
  .login-submit:focus-visible, .login-reveal:focus-visible, a:focus-visible { outline: 3px solid var(--focus); outline-offset: 3px; }
  .login-support { margin-top: 32px; padding-top: 24px; border-top: 1px solid var(--border); }
  .login-support h2 { font-size: 14px; font-weight: 650; }
  .login-support p { margin-top: 8px; font-size: 14px; line-height: 1.6; color: #52665b; }
  .login-support a { display: inline-flex; align-items: center; gap: 4px; min-height: 44px; margin-top: 6px; font-size: 14px; font-weight: 600; color: var(--green); text-underline-offset: 4px; }
  .login-support a:hover { text-decoration-thickness: 2px; }
  .login-support a :global(svg) { flex-shrink: 0; }
  .login-footer { display: block; margin: 0; border: 0; text-align: center; font-size: 12px; line-height: 1.5; color: #52665b; padding: 0; }
  .login-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  :global(.login-spinner) { animation: login-spin 1s linear infinite; }
  @keyframes login-spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { input { transition: none; } :global(.login-spinner) { animation: none; } }
  @media (max-width: 900px) {
    .login-layout { grid-template-columns: 1fr; grid-template-rows: auto 1fr; }
    .login-intro { padding: 28px 32px; gap: 24px; }
    .login-story h2 { font-size: 25px; }
    .desktop-break, .login-story p, .login-intro-footer { display: none; }
    .login-form-panel { padding: 32px; }
  }
  @media (max-width: 480px) {
    .login-intro { padding: 24px; gap: 22px; }
    .login-story h2 { font-size: 23px; }
    .login-form-panel { padding: 32px 24px; }
    .login-form-content h1 { font-size: 25px; }
  }
</style>
