<script lang="ts">
  import { tick, type Snippet } from 'svelte';
  import X from '@lucide/svelte/icons/x';

  // Large modal for a file import: choose a file, check the preview, done. The parent owns the
  // import state and derives `step`; Escape and the close button call onrequestclose so the parent
  // can confirm discarding a chosen file. Nothing closes while the import is busy.
  let { id, title, step, busy = false, onrequestclose, children, actions }: {
    id: string; title: string; step: 1 | 2 | 3; busy?: boolean;
    onrequestclose: () => void; children: Snippet; actions: Snippet;
  } = $props();
  const steps = ['Pilih berkas', 'Periksa pratinjau', 'Selesai'];
  let dialog: HTMLDialogElement, opener: HTMLElement | null = null, wanted = false;
  // Browsers only let Escape be cancelled after fresh user activation; reopen so the parent still decides.
  function closedByBrowser() {
    if (!wanted || dialog.open) return;
    dialog.showModal();
    if (!busy) onrequestclose();
  }
  export async function open(trigger: EventTarget | null) {
    opener = trigger instanceof HTMLElement ? trigger : null;
    wanted = true; dialog.showModal(); await tick();
    dialog.querySelector<HTMLElement>('.import-dialog-body :is(input, select):not(:disabled)')?.focus();
  }
  export function close() {
    const wasOpen = wanted || dialog?.open; wanted = false;
    if (dialog?.open) dialog.close();
    if (!wasOpen) return;
    const target = opener; opener = null;
    void tick().then(() => { if (target?.isConnected) target.focus(); });
  }
  // A step change replaces the button that had focus; move focus to the new step's content.
  let shownStep = 0;
  $effect(() => {
    const current = step;
    if (current === shownStep) return;
    shownStep = current;
    if (!dialog?.open) return;
    void tick().then(() => {
      const active = document.activeElement;
      if (active && active !== document.body && active !== dialog && dialog.contains(active)) return;
      const target = dialog.querySelector<HTMLElement>('[data-step-focus]') ?? dialog.querySelector<HTMLElement>('.import-dialog-actions button:not(:disabled):last-child');
      target?.focus();
    });
  });
</script>

<dialog class="import-dialog" {id} bind:this={dialog} aria-labelledby={`${id}-title`} oncancel={event => { event.preventDefault(); if (event.cancelable && !busy) onrequestclose(); }} onclose={closedByBrowser}>
  <div class="import-dialog-head">
    <h2 id={`${id}-title`}>{title}</h2>
    <button type="button" class="drawer-close" aria-label="Tutup impor" disabled={busy} onclick={onrequestclose}><X size={20} aria-hidden="true" /></button>
  </div>
  <ol class="import-steps" aria-label="Langkah impor">
    {#each steps as label, index}
      <li class:done={step > index + 1} aria-current={step === index + 1 ? 'step' : undefined}><span aria-hidden="true">{index + 1}</span><span class="import-step-label">{label}</span></li>
    {/each}
  </ol>
  <div class="import-dialog-body">{@render children()}</div>
  <div class="import-dialog-actions">{@render actions()}</div>
</dialog>
