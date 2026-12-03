<script lang="ts">
  import { onDestroy, tick } from 'svelte';

  type Options = { danger?: boolean; title: string; message: string; confirm?: string; cancel?: string; pending?: string; action?: () => Promise<void> };
  let dialog: HTMLDialogElement;
  let options = $state<Options>({ title: '', message: '' });
  let pending = $state(false), error = $state('');
  let resolve: ((accepted: boolean) => void) | undefined;
  let previousOverflow = '';

  export async function ask(value: Options): Promise<boolean> {
    if (resolve) return false;
    options = value; error = ''; pending = false;
    const result = new Promise<boolean>(done => resolve = done);
    await tick();
    previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    dialog.showModal();
    dialog.querySelector<HTMLButtonElement>('[data-cancel]')?.focus();
    return result;
  }
  function finish(accepted: boolean) {
    dialog.close();
    document.documentElement.style.overflow = previousOverflow;
    const done = resolve; resolve = undefined; done?.(accepted);
  }
  function trapFocus(event: KeyboardEvent) {
    if (event.key === 'Escape' && pending) { event.preventDefault(); event.stopPropagation(); return; }
    if (event.key !== 'Tab') return;
    const buttons = [...dialog.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
    const first = buttons[0], last = buttons[buttons.length - 1];
    if (!first) { event.preventDefault(); dialog.focus(); }
    else if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
  async function accept() {
    if (pending) return;
    if (!options.action) { finish(true); return; }
    pending = true; error = '';
    await tick(); dialog.focus();
    try { await options.action(); finish(true); }
    catch (cause) { error = cause instanceof Error ? cause.message : 'Tindakan gagal. Silakan coba lagi.'; }
    finally { pending = false; if (error) { await tick(); dialog.querySelector<HTMLButtonElement>('[data-confirm]')?.focus(); } }
  }
  onDestroy(() => {
    if (resolve) { document.documentElement.style.overflow = previousOverflow; resolve(false); resolve = undefined; }
  });
</script>

<dialog bind:this={dialog} tabindex="-1" onkeydown={trapFocus} class="confirmation-dialog" aria-labelledby="confirmation-title" aria-describedby="confirmation-description" oncancel={(event) => { event.preventDefault(); if (!pending) finish(false); }}>
  <h2 id="confirmation-title">{options.title}</h2>
  <p id="confirmation-description">{options.message}</p>
  <div class="confirmation-feedback" role={error ? 'alert' : 'status'} aria-atomic="true">{error || (pending ? options.pending ?? 'Sedang memproses...' : '')}</div>
  <div class="confirmation-actions">
    <button data-cancel class="outline" disabled={pending} onclick={() => finish(false)}>{options.cancel ?? 'Batal'}</button>
    <button data-confirm class="primary" class:danger={options.danger} disabled={pending} onclick={accept}>{pending ? options.pending ?? 'Sedang memproses...' : options.confirm ?? 'Lanjutkan'}</button>
  </div>
</dialog>
