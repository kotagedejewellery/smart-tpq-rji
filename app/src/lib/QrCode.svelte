<script lang="ts">
  import qrcode from 'qrcode-generator';
  // A QR code drawn as one SVG path (crisp on screen and paper). Level M survives a smudged or slightly torn print.
  let { text, label, size = '20mm' }: { text: string; label: string; size?: string } = $props();
  const qr = $derived.by(() => { const code = qrcode(0, 'M'); code.addData(text); code.make(); return code; });
  const count = $derived(qr.getModuleCount());
  const path = $derived.by(() => {
    let d = '';
    for (let row = 0; row < count; row++) for (let col = 0; col < count; col++) if (qr.isDark(row, col)) d += `M${col + 4} ${row + 4}h1v1h-1z`;
    return d;
  });
</script>
<svg class="qr-code" viewBox={`0 0 ${count + 8} ${count + 8}`} width={size} height={size} role="img" aria-label={label} shape-rendering="crispEdges">
  <rect width="100%" height="100%" fill="#fff" /><path d={path} fill="#000" />
</svg>
<style>.qr-code { display: block; flex: none; }</style>
