<script lang="ts">
  import type { Snippet } from 'svelte';
  // Shared frame for the sign-in and password-recovery pages.
  let { labelledby, children }: { labelledby: string; children: Snippet } = $props();
</script>
<main class="login-page">
  <div class="login-layout">
    <section class="login-intro" aria-label="Tentang RJI Smart TPQ">
      <div class="login-identity">
        <strong>RJI Smart TPQ</strong>
      </div>
      <div class="login-story">
        <h2>Mendampingi setiap<br class="desktop-break" /> langkah belajar.</h2>
        <p>Catat pembelajaran, pantau perkembangan santri, dan akses rapor dalam satu tempat.</p>
      </div>
      <div class="login-intro-footer">
        <span>Terhubung dalam proses belajar.</span>
        <p>Admin, guru, dan wali santri.</p>
      </div>
    </section>
    <section class="login-form-panel" aria-labelledby={labelledby}>
      <div class="login-form-content">
        {@render children()}
      </div>
      <footer class="login-footer">TPQ Riyadhul Jannah Indonesia</footer>
    </section>
  </div>
</main>

<style>

  .login-page { min-height: 100svh; max-width: none; margin: 0; padding: 0; background: var(--paper); }
  .login-page :global(::selection) { background: #d9eaca; color: #17392c; }
  .login-layout { display: grid; grid-template-columns: 45% 55%; width: 100%; min-height: 100svh; background: var(--paper); }
  .login-intro { background: var(--deep); color: #fff; padding: clamp(32px, 4vw, 80px); display: flex; flex-direction: column; gap: 64px; min-width: 0; }
  .login-identity { display: flex; flex-direction: column; align-items: flex-start; gap: 14px; }
  .login-form-content :global(.login-logo) { display: block; width: 248px; max-width: 100%; height: auto; margin-bottom: 24px; }
  .login-identity strong { display: block; font-size: 19px; font-weight: 650; }
  .login-story { margin: auto 0; }
  .login-story h2 { color: #fff; font-size: clamp(32px, 3.2vw, 52px); font-weight: 550; line-height: 1.2; letter-spacing: -.025em; text-wrap: balance; }
  .login-story p { margin-top: 24px; max-width: 32ch; font-size: 16px; line-height: 1.75; color: #c5d9ce; }
  .login-intro-footer { border-top: 1px solid #497063; padding-top: 24px; font-size: 14px; line-height: 1.6; }
  .login-intro-footer span { color: #e7d499; }
  .login-intro-footer p { color: #c5d9ce; margin-top: 4px; }
  .login-form-panel { padding: 48px clamp(32px, 4vw, 80px) 24px; display: flex; flex-direction: column; align-items: center; gap: 32px; min-width: 0; }
  .login-form-content { width: 100%; max-width: 480px; margin: auto; }
  .login-form-content :global(h1) { font-size: 28px; line-height: 1.25; letter-spacing: -.025em; text-wrap: balance; }
  .login-form-content :global(.login-description) { margin-top: 12px; color: #52665b; font-size: 15px; line-height: 1.6; }
  .login-form-content :global(form) { display: grid; gap: 22px; margin-top: 32px; }
  .login-form-content :global(.login-field) { display: grid; gap: 8px; }
  .login-form-content :global(label) { color: var(--ink); font-size: 14px; font-weight: 650; }
  .login-form-content :global(input) { width: 100%; min-width: 0; min-height: 50px; border: 1px solid var(--control-border); border-radius: var(--control-radius); padding: 12px 14px; color: var(--ink); background: #fff; font-size: 16px; line-height: 1.5; caret-color: var(--green); transition: border-color var(--motion-fast), background-color var(--motion-fast); }
  .login-form-content :global(input::placeholder) { color: #65756b; opacity: 1; }
  .login-form-content :global(input:hover) { border-color: var(--green); }
  .login-form-content :global(input:focus-visible) { outline: 3px solid var(--focus); outline-offset: 3px; }
  .login-form-content :global(input[aria-invalid='true']) { border-color: #ac3434; }
  .login-form-content :global(input[readonly]) { background: #f3f6f3; }
  .login-form-content :global(.login-password) { position: relative; }
  .login-form-content :global(.login-password input) { padding-right: 54px; }
  .login-form-content :global(.login-reveal) { position: absolute; right: 3px; top: 3px; bottom: 3px; width: 44px; display: grid; place-items: center; border: 0; border-radius: 6px; color: #52665b; background: transparent; }
  .login-form-content :global(.login-reveal:hover) { background: #eaf1eb; color: var(--green); }
  .login-form-content :global(.login-field-error), .login-form-content :global(.login-caps) { font-size: 14px; line-height: 1.5; color: #982d2d; }
  .login-form-content :global(.login-caps) { color: #745019; }
  .login-form-content :global(.login-feedback) { display: flex; align-items: flex-start; gap: 10px; padding: 14px; border: 1px solid #d89898; background: #fff4f2; border-radius: 8px; color: #852b2b; font-size: 14px; line-height: 1.6; }
  .login-form-content :global(.login-feedback svg) { flex-shrink: 0; margin-top: 1px; }
  .login-form-content :global(.login-submit) { display: flex; align-items: center; justify-content: center; gap: 10px; width: 100%; min-height: 50px; padding: 12px 16px; border: 1px solid var(--green); border-radius: var(--control-radius); background: var(--green); color: white; font-size: 16px; font-weight: 650; text-decoration: none; }
  .login-form-content :global(.login-submit:hover:not(:disabled)) { background: var(--deep); }
  .login-form-content :global(.login-submit:disabled) { opacity: 1; background: #456959; border-color: #456959; cursor: wait; }
  .login-form-content :global(.login-submit:focus-visible), .login-form-content :global(.login-reveal:focus-visible), .login-form-content :global(a:focus-visible) { outline: 3px solid var(--focus); outline-offset: 3px; }
  .login-form-content :global(.login-support) { margin-top: 32px; padding-top: 24px; border-top: 1px solid var(--border); }
  .login-form-content :global(.login-support h2) { font-size: 14px; font-weight: 650; }
  .login-form-content :global(.login-support p) { margin-top: 8px; font-size: 14px; line-height: 1.6; color: #52665b; }
  .login-form-content :global(.login-support a) { display: inline-flex; align-items: center; gap: 4px; min-height: 44px; margin-top: 6px; font-size: 14px; font-weight: 600; color: var(--green); text-underline-offset: 4px; }
  .login-form-content :global(.login-support a:hover) { text-decoration-thickness: 2px; }
  .login-form-content :global(.login-support a svg) { flex-shrink: 0; }
  .login-form-content :global(.login-success) { display: flex; align-items: flex-start; gap: 10px; padding: 14px; border: 1px solid #9fc4a8; background: #f0f7f1; border-radius: 8px; color: #1f4d36; font-size: 14px; line-height: 1.6; }
  .login-form-content :global(.login-success svg) { flex-shrink: 0; margin-top: 1px; }
  .login-form-content :global(.login-hint) { font-size: 14px; line-height: 1.5; color: #52665b; }
  .login-form-content :global(h1 + .login-success), .login-form-content :global(h1 + .login-feedback) { margin-top: 24px; }
  .login-form-content :global(.login-note) { margin-top: 16px; }
  .login-form-content :global(.login-inline) { display: inline; min-height: 0; padding: 0; border: 0; background: none; color: var(--green); font: inherit; font-weight: 600; text-decoration: underline; text-underline-offset: 4px; cursor: pointer; }
  .login-form-content :global(.login-inline:hover) { text-decoration-thickness: 2px; }
  .login-form-content :global(.login-inline:focus-visible), .login-form-content :global(.login-back:focus-visible) { outline: 3px solid var(--focus); outline-offset: 3px; }
  .login-form-content :global(.login-support-links) { display: flex; flex-wrap: wrap; column-gap: 24px; }
  .login-form-content :global(.login-back) { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; margin-top: 24px; font-size: 14px; font-weight: 600; color: var(--green); text-underline-offset: 4px; }
  .login-form-content :global(.login-back:hover) { text-decoration-thickness: 2px; }
  .login-footer { display: block; margin: 0; border: 0; text-align: center; font-size: 12px; line-height: 1.5; color: #52665b; padding: 0; }
  .login-form-content :global(.login-sr-only) { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  :global(.login-spinner) { animation: login-spin 1s linear infinite; }
  @keyframes -global-login-spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .login-form-content :global(input) { transition: none; } :global(.login-spinner) { animation: none; } }
  @media (max-width: 900px) {
    .login-layout { grid-template-columns: 1fr; grid-template-rows: auto 1fr; }
    .login-intro { padding: 28px 32px; gap: 24px; }
    .login-story h2 { font-size: 25px; }
    .desktop-break, .login-story p, .login-intro-footer { display: none; }
    .login-form-panel { padding: 32px; }
  }
  @media (max-width: 480px) {
    .login-intro { padding: 24px; gap: 22px; }
    .login-story h2 { font-size: 23px; }
    .login-form-panel { padding: 32px 24px; }
    .login-form-content :global(h1) { font-size: 25px; }
  }

</style>
