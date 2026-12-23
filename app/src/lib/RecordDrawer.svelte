<script lang="ts">
  import { tick, type Snippet } from 'svelte';
  import X from '@lucide/svelte/icons/x';

  // Side drawer form for record workspaces. The parent owns the fields, validation and the
  // "discard changes?" decision: Escape, the close button and Batal all call onrequestclose.
  let { id, title, busy = false, dirty = false, error = '', submitLabel, busyLabel = 'Menyimpan...', onsubmit, onrequestclose, children }: {
    id: string; title: string; busy?: boolean; dirty?: boolean; error?: string; submitLabel: string; busyLabel?: string;
    onsubmit: (form: HTMLFormElement) => void; onrequestclose: () => void; children: Snippet;
  } = $props();
  let dialog: HTMLDialogElement, form: HTMLFormElement, opener: HTMLElement | null = null, wanted = false;
  // Browsers only let Escape be cancelled after fresh user activation; otherwise the dialog closes
  // anyway. Reopen it so the parent still decides, instead of silently dropping unsaved input.
  function closedByBrowser() {
    if (!wanted || dialog.open) return;
    dialog.showModal();
    if (!busy) onrequestclose();
  }

  export async function open(trigger: EventTarget | null) {
    opener = trigger instanceof HTMLElement ? trigger : null;
    wanted = true; dialog.showModal(); await tick();
    form.querySelector<HTMLElement>('input:not([type=hidden]):not(:disabled), select:not(:disabled)')?.focus();
  }
  // Wait for the DOM to drop `disabled` from the opener before returning focus to it.
  export function close() {
    wanted = false;
    if (dialog?.open) dialog.close();
    const target = opener; void tick().then(() => { if (target?.isConnected) target.focus(); });
  }
  // Callers in a catch block still hold busy (disabled fields); wait for `finally` to re-enable them.
  // A selector list matches in document order, so look for the invalid field first; a flagged
  // group (fieldset, radiogroup) hands focus to its first control.
  export async function focusFirstInvalid() {
    await tick();
    const fields = 'input:not([type=hidden]):not(:disabled), select:not(:disabled), textarea:not(:disabled)';
    const invalid = form.querySelector<HTMLElement>('[aria-invalid=true]');
    const target = invalid && (invalid.matches(fields) ? invalid : invalid.querySelector<HTMLElement>(fields));
    (target ?? form.querySelector<HTMLElement>(fields))?.focus();
  }
</script>

<dialog class="record-drawer" bind:this={dialog} aria-labelledby={`${id}-title`} oncancel={event => { event.preventDefault(); if (event.cancelable && !busy) onrequestclose(); }} onclose={closedByBrowser}>
  <form bind:this={form} {id} novalidate onsubmit={event => { event.preventDefault(); if (!busy) onsubmit(form); }}>
    <div class="drawer-head"><h2 id={`${id}-title`}>{title}</h2><button type="button" class="drawer-close" aria-label="Tutup formulir" disabled={busy} onclick={onrequestclose}><X size={20} aria-hidden="true" /></button></div>
    {@render children()}
    {#if error}<p class="drawer-error" id={`${id}-error`} role="alert">{error}</p>{/if}
    <div class="drawer-actions">
      {#if dirty}<span class="drawer-dirty">Belum disimpan</span>{/if}
      <button type="button" class="outline" disabled={busy} onclick={onrequestclose}>Batal</button>
      <button class="primary" disabled={busy}>{busy ? busyLabel : submitLabel}</button>
    </div>
  </form>
</dialog>
