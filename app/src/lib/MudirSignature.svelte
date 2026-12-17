<script lang="ts">
  import { institutionName } from './institution';
  // "Mengetahui" block of printed documents: place and date, then space for the mudir's signature above their name.
  // The place is set by the admin in menu Mudir. The rapor passes no date: its approval date already stands beside the block.
  let { name, place = '', date = new Date() }: { name: string | null | undefined; place?: string | null; date?: Date | null } = $props();
  const dateText = $derived(date ? date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
</script>
<div class="mudir-signature">
  {#if dateText}<p class="mudir-signature-date">{place ? `${place}, ` : ''}{dateText}</p>{/if}
  <p>Mengetahui,</p>
  <p>Mudir {institutionName}</p>
  <div class="mudir-signature-space" aria-hidden="true"></div>
  <p class="mudir-signature-name" class:unsigned={!name}>{name || '—'}</p>
</div>
