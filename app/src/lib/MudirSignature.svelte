<script lang="ts">
  import { institutionName } from './institution';
  // "Mengetahui" block of printed documents: space for the mudir's signature above their name.
  let { name }: { name: string | null | undefined } = $props();
</script>
<div class="mudir-signature">
  <p>Mengetahui,</p>
  <p>Mudir {institutionName}</p>
  <div class="mudir-signature-space" aria-hidden="true"></div>
  <p class="mudir-signature-name" class:unsigned={!name}>{name || '—'}</p>
</div>
