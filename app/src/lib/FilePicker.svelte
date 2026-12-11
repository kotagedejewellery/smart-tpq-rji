<script lang="ts">
  // File field with Indonesian copy in place of the browser's own button text ("Choose File").
  // The native input stays in place (transparent, covering the field) so clicking, keyboard
  // and screen readers keep native behaviour. `selected` comes from the parent's import state,
  // so the file name disappears whenever the parent resets the import.
  let { id, label, accept, disabled = false, selected, onchange }: {
    id: string; label: string; accept: string; disabled?: boolean; selected: boolean; onchange: (event: Event) => void;
  } = $props();
  let name = $state('');
</script>

<div class="file-field">
  <span class="file-field-label" id={`${id}-label`}>{label}</span>
  <span class="file-picker" class:disabled>
    <input type="file" {id} {accept} {disabled} aria-labelledby={`${id}-label`} aria-describedby={`${id}-name`} onchange={event => { name = (event.currentTarget as HTMLInputElement).files?.[0]?.name ?? ''; onchange(event); }}/>
    <span class="file-button" aria-hidden="true">Pilih berkas…</span>
    <span class="file-name" id={`${id}-name`}>{selected && name ? name : 'Belum ada berkas dipilih'}</span>
  </span>
</div>
