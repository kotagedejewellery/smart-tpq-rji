<script lang="ts">
  import { formatDate } from './date-format';
  // Native date fields follow the browser locale (often mm/dd/yyyy); echo the chosen date in Indonesian.
  let { value }: { value: string | null | undefined } = $props();
</script>

{#if value}<small class="date-hint" aria-hidden="true">{formatDate(value, 'weekday')}</small>{/if}
