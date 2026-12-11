<script lang="ts">
  import { tick } from 'svelte';
  import Download from '@lucide/svelte/icons/download';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import { uiRequest } from './ui-request.ts';

  // One "Unduh" menu for a report's exports: CSV and Excel download in place (with inline
  // feedback and retry); the print page opens in a new tab for printing or saving as PDF.
  let { id, csv, excel, print, label, align = 'end' }: {
    id: string; csv: string; excel: string; print: string; label: string; align?: 'start' | 'end';
  } = $props();
  let open = $state(false), busy = $state(false), message = $state(''), failed = $state(false), lastHref = '';
  const toggle = () => document.getElementById(`${id}-toggle`);
  async function toggleMenu() {
    open = !open;
    if (open) { await tick(); document.querySelector<HTMLElement>(`#${id}-menu a`)?.focus(); }
  }
  function closeMenu(refocus = false) { open = false; if (refocus) toggle()?.focus(); }
  $effect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!(event.target as Element).closest?.(`#${id}`)) open = false; };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  });
  async function download(href: string, event?: MouseEvent) {
    event?.preventDefault();
    if (open) closeMenu(true);
    if (busy) return;
    lastHref = href; busy = true; failed = false; message = 'Menyiapkan unduhan...';
    try {
      const response = await uiRequest(href);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = response.headers.get('content-disposition')?.match(/filename="?([^";]+)"?/)?.[1] ?? (href.includes('/excel') || href.includes('format=excel') ? 'laporan.xlsx' : 'laporan.csv');
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      message = 'Unduhan dimulai. Periksa daftar unduhan browser Anda.';
    } catch (error) { failed = true; message = error instanceof Error ? error.message : 'Unduhan belum dapat disiapkan. Coba lagi.'; }
    finally { busy = false; }
  }
</script>

<div class="download-control export-menu">
  <!-- svelte-ignore a11y_no_static_element_interactions (Escape closes the disclosure; the links inside stay native) -->
  <span class="record-menu" {id} class:align-start={align === 'start'} onfocusout={event => { if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) open = false; }} onkeydown={event => { if (event.key === 'Escape' && open) { event.stopPropagation(); closeMenu(true); } }}>
    <button type="button" class="outline export-toggle" id={`${id}-toggle`} aria-expanded={open} aria-controls={`${id}-menu`} aria-label={busy ? undefined : label} onclick={toggleMenu}><Download size={18} aria-hidden="true" />{busy ? 'Menyiapkan...' : 'Unduh'}<ChevronDown size={16} aria-hidden="true" /></button>
    <span class="record-menu-items" id={`${id}-menu`} hidden={!open}>
      <a href={csv} aria-disabled={busy} onclick={event => download(csv, event)}>Unduh CSV</a>
      <a href={excel} aria-disabled={busy} onclick={event => download(excel, event)}>Unduh Excel</a>
      <a href={print} target="_blank" rel="noopener" onclick={() => closeMenu(true)}>Cetak / simpan PDF</a>
    </span>
  </span>
  {#if message}<p class="download-feedback" role={failed ? 'alert' : 'status'}>{message}</p>{/if}
  {#if failed}<button type="button" class="outline download-retry" onclick={() => download(lastHref)}>Coba unduh lagi</button>{/if}
</div>
