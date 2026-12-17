<script lang="ts">
  import logo from './assets/rji-logo.png';
  import { officialName } from './institution';
  // One letterhead for every printed document: logo, official name, document title, and what it covers.
  let { title, subtitle }: { title: string; subtitle: string } = $props();
</script>
<header class="official-title">
  <img class="official-logo" src={logo} alt="Riyadhul Jannah Indonesia" width="248" height="98" />
  <div class="official-heading"><p>{officialName}</p><h1>{title}</h1><p>{subtitle}</p></div>
</header>
