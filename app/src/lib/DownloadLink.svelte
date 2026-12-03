<script lang="ts">
  import { uiRequest } from './ui-request.ts';
  let { href, label }: { href: string; label: string } = $props();
  let busy = $state(false), message = $state(''), failed = $state(false);
  async function download(event?: MouseEvent) {
    event?.preventDefault();
    if (busy) return;
    busy = true; failed = false; message = 'Menyiapkan unduhan...';
    try {
      const response = await uiRequest(href);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = response.headers.get('content-disposition')?.match(/filename="?([^";]+)"?/)?.[1] ?? (href.includes('/excel') ? 'laporan.xlsx' : 'laporan.csv');
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      message = 'Unduhan dimulai. Periksa daftar unduhan browser Anda.';
    } catch (error) { failed = true; message = error instanceof Error ? error.message : 'Unduhan belum dapat disiapkan. Coba lagi.'; }
    finally { busy = false; }
  }
</script>

<div class="download-control">
  <a class="outline" {href} aria-disabled={busy} onclick={download}>{busy ? 'Menyiapkan...' : label}</a>
  {#if message}<p class="download-feedback" role={failed ? 'alert' : 'status'}>{message}</p>{/if}
  {#if failed}<button class="outline" onclick={() => download()}>Coba unduh lagi</button>{/if}
</div>
