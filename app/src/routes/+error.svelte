<script lang="ts">
  import { page } from '$app/state';
  const title = $derived(page.status === 403 ? 'Akses tidak tersedia' : page.status === 404 ? 'Halaman tidak ditemukan' : 'Halaman belum dapat dimuat');
</script>

<svelte:head><title>{title} | RJI Smart TPQ</title></svelte:head>
<main class="error-page">
  <h1>{title}</h1>
  <p>{page.status === 403 ? 'Akun Anda tidak memiliki akses ke halaman atau data ini. Hubungi pengelola TPQ jika membutuhkan bantuan.' : page.status === 404 ? 'Periksa alamat halaman atau kembali ke dashboard untuk membuka menu yang tersedia.' : 'Layanan sedang bermasalah. Coba muat ulang beberapa saat lagi.'}</p>
  <div class="form-actions"><a class="primary" href="/akses">Kembali ke dashboard</a>{#if page.status >= 500}<button class="outline" onclick={() => location.reload()}>Muat ulang halaman</button>{/if}</div>
</main>
