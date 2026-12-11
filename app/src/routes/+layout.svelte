<script lang="ts">
  import '../app.css';
  import '../ui-system.css';
  import favicon from '#lib/assets/rji-mark.svg';
  import { installIndonesianValidation } from '#lib/validation-messages.ts';
  import type { LayoutProps } from './$types';
  let { children }: LayoutProps = $props();
  $effect(() => installIndonesianValidation());
</script>
<svelte:head><link rel="icon" type="image/svg+xml" sizes="any" href={favicon}/></svelte:head>
{@render children()}
