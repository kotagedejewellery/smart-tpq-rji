<script lang="ts">
  import { goto } from '$app/navigation';
  import { onMount } from 'svelte';
  import BookOpen from '@lucide/svelte/icons/book-open';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Info from '@lucide/svelte/icons/info';
  let email = $state('');
  let password = $state('');
  let busy = $state(false);
  let ready = $state(false);
  let message = $state('');
  onMount(() => { ready = true; });
  async function signIn(event: SubmitEvent) {
    event.preventDefault();
    if (busy) return;
    busy = true; message = '';
    try {
      const response = await fetch('/api/auth/sign-in/email', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: email.trim(), password }) });
      if (response.ok) { password = ''; await goto('/akses'); }
      else if (response.status === 429) message = 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
      else message = 'Email atau kata sandi tidak dapat diverifikasi.';
    } catch { message = 'Tidak dapat terhubung. Periksa koneksi lalu coba lagi.'; }
    finally { busy = false; }
  }
</script>
<svelte:head><title>Masuk | RJI Smart TPQ</title></svelte:head>
<div class="login-shell"><div class="login-wrap"><a class="login-back" href="/demo"><ArrowLeft size={16}/> Kembali ke demo</a><section class="login-card"><div class="login-brand"><div class="login-icon"><BookOpen size={24}/></div><div><strong>RJI Smart TPQ</strong><span>Riyadhul Jannah Indonesia</span></div></div><h1>Selamat datang kembali</h1><p>Masuk menggunakan akun yang disediakan pengelola TPQ.</p><div class="login-note"><Info size={17}/><span>Login dan halaman data tersimpan tersedia untuk pengujian. Halaman demo menggunakan data contoh.</span></div><form onsubmit={signIn}><label>Email<input type="email" bind:value={email} placeholder="nama@email.com" autocomplete="username" required/></label><label>Kata sandi<input type="password" bind:value={password} placeholder="Masukkan kata sandi" autocomplete="current-password" required/></label>{#if message}<p role="alert">{message}</p>{/if}<button class="primary" type="submit" disabled={busy || !ready}>{!ready ? 'Menyiapkan...' : busy ? 'Memproses...' : 'Masuk'}</button></form><p class="login-help">Belum memiliki akun? Hubungi pengelola TPQ.</p></section><div class="login-foot">RJI Smart TPQ - Pengujian autentikasi</div></div></div>
