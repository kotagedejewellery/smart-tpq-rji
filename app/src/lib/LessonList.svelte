<script lang="ts">
  import Pagination from './Pagination.svelte';
  import { pageItems } from './pagination';
  import { formatDate } from './date-format';

  type Item = { id: string; date: string; number: number; state: 'draft' | 'submitted'; source?: 'app' | 'history' };
  // Drafts first (they still need work), then newest first.
  let { lessons, currentId = null, busy = false, onopen }: { lessons: Item[]; currentId?: string | null; busy?: boolean; onopen: (id: string) => void } = $props();
  let page = $state(0);
  const ordered = $derived([...lessons].sort((a, b) => (a.state === 'draft' ? 0 : 1) - (b.state === 'draft' ? 0 : 1) || b.date.localeCompare(a.date) || b.number - a.number));
</script>

{#if ordered.length}
  <ul class="lesson-list" aria-label="Daftar pertemuan">
    {#each pageItems(ordered, page) as item (item.id)}
      <li class:current={item.id === currentId}>
        <span class="lesson-list-main">
          <span class="lesson-list-date">{formatDate(item.date, 'weekday')}</span>
          <span class="record-meta">Pertemuan {item.number}{item.source === 'history' ? ' · riwayat impor' : ''}</span>
        </span>
        <span class="workspace-status" data-state={item.state}>{item.state === 'draft' ? 'Draf' : 'Terkirim'}</span>
        <button type="button" class={item.state === 'draft' ? 'primary' : 'outline'} disabled={busy || item.id === currentId} aria-current={item.id === currentId ? 'true' : undefined}
          aria-label={`${item.state === 'draft' ? 'Lanjutkan' : 'Buka'} pertemuan ${item.number}, ${formatDate(item.date, 'long')}`} onclick={() => onopen(item.id)}>
          {item.id === currentId ? 'Sedang dibuka' : item.state === 'draft' ? 'Lanjutkan' : 'Buka'}
        </button>
      </li>
    {/each}
  </ul>
  <Pagination total={ordered.length} bind:page noun="pertemuan" label="Halaman daftar pertemuan" />
{:else}
  <p class="workspace-empty">Belum ada pertemuan untuk kelas ini. Mulai dengan "Catat pertemuan hari ini".</p>
{/if}
