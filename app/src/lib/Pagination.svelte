<script lang="ts">
  import { tick } from 'svelte';
  import { PAGE_SIZE, pageCount, pageNumbers, pageRange } from './pagination';

  // Place directly after the paged list. Hidden while everything fits on one page.
  // showTotal=false when a count above the list already states the total.
  let { total, page = $bindable(0), noun, label, showTotal = true }: { total: number; page?: number; noun: string; label: string; showTotal?: boolean } = $props();
  let nav = $state<HTMLElement>();
  const pages = $derived(pageCount(total));
  const current = $derived(Math.min(page, pages - 1));
  const range = $derived(pageRange(total, current));

  async function go(next: number) {
    page = next;
    await tick();
    // Bring the top of the list back into view and keep focus on an enabled control.
    const list = nav?.previousElementSibling;
    if (list && list.getBoundingClientRect().top < 0) list.scrollIntoView({ block: 'start' });
    nav?.querySelector<HTMLElement>('[aria-current="page"]')?.focus();
  }
</script>

{#if total > PAGE_SIZE}
  <nav class="pager" bind:this={nav} aria-label={label}>
    <p class="pager-range" aria-live="polite">Menampilkan {range.from}–{range.to}{showTotal ? ` dari ${total} ${noun}` : ''}</p>
    <div class="pager-buttons">
      <button type="button" class="outline" disabled={current === 0} onclick={() => go(current - 1)}>Sebelumnya</button>
      {#each pageNumbers(current, pages) as number, index (number ?? `gap-${index}`)}
        {#if number === null}<span class="pager-gap" aria-hidden="true">…</span>
        {:else}<button type="button" class="outline pager-number" aria-current={number === current ? 'page' : undefined} aria-label={`Halaman ${number + 1}`} onclick={() => go(number)}>{number + 1}</button>{/if}
      {/each}
      <button type="button" class="outline" disabled={current === pages - 1} onclick={() => go(current + 1)}>Berikutnya</button>
    </div>
  </nav>
{/if}
