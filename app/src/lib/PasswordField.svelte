<script lang="ts">
  import Eye from '@lucide/svelte/icons/eye';
  import EyeOff from '@lucide/svelte/icons/eye-off';
  import type { HTMLInputAttributes } from 'svelte/elements';

  // Place inside the field's existing <label>; the input stays the label's control.
  let { ...attributes }: Omit<HTMLInputAttributes, 'type'> = $props();
  let visible = $state(false);
  let input: HTMLInputElement;

  // Hide again once the form is sent or cleared so a password is never left on screen.
  $effect(() => {
    const form = input.form;
    if (!form) return;
    const hide = () => { visible = false; };
    form.addEventListener('submit', hide);
    form.addEventListener('reset', hide);
    return () => { form.removeEventListener('submit', hide); form.removeEventListener('reset', hide); };
  });
</script>

<span class="password-field">
  <input {...attributes} bind:this={input} type={visible ? 'text' : 'password'} />
  <button class="password-reveal" type="button" aria-label={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
    aria-pressed={visible} onclick={() => { visible = !visible; }}>
    {#if visible}<EyeOff size={20} aria-hidden="true" />{:else}<Eye size={20} aria-hidden="true" />{/if}
  </button>
</span>

<style>
  .password-field { position: relative; display: block; min-width: 0; }
  .password-field input { width: 100%; padding-right: 52px; }
  .password-reveal { position: absolute; right: 1px; top: 1px; bottom: 1px; width: 44px; min-height: 44px; display: grid; place-items: center; padding: 0; border: 0; border-radius: 8px; color: var(--muted); background: transparent; transition: background-color var(--motion-fast), color var(--motion-fast); }
  .password-reveal:hover { background: var(--surface-soft); color: var(--green); }
  .password-reveal:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
  @media (prefers-reduced-motion: reduce) { .password-reveal { transition: none; } }
</style>
