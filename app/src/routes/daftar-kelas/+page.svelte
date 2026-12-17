<script lang="ts">
  import MudirSignature from '#lib/MudirSignature.svelte';
  import { binBinti, classJilidLabel } from '#lib/class-jilid.ts';
  let { data } = $props();
  const cls = $derived(data.roster.class);
  const students = $derived(data.roster.students);
  const printed = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
</script>
<svelte:head><title>Daftar Kelas {cls.name} | RJI Smart TPQ</title></svelte:head>
<main class="official-report">
  <div class="print-controls"><a class="outline" href={`/akses#kelas/kelas/${encodeURIComponent(cls.id)}`}>Kembali</a><button class="primary" onclick={() => window.print()}>Cetak / simpan PDF</button><p>Dialog cetak browser akan terbuka. Pilih printer atau Simpan sebagai PDF.</p></div>
  <article class="panel report-paper">
    <header class="official-title"><p>TAMAN PENDIDIKAN AL-QUR'AN RIYADHUL JANNAH INDONESIA (RJI)</p><h1>Daftar Nama dan Kelas</h1><p>{cls.cohortName ?? 'Tanpa angkatan'}</p></header>
    <dl class="official-meta">
      <div><dt>Nama kelas</dt><dd>{cls.name}</dd></div>
      <div><dt>Jilid</dt><dd>{classJilidLabel(cls.jilid)}</dd></div>
      <div><dt>Wali kelas</dt><dd>{cls.teachers.length ? cls.teachers.join(', ') : '—'}</dd></div>
      <div><dt>Jumlah santri</dt><dd>{students.length}</dd></div>
    </dl>
    <section class="official-group class-roster-print">
      <table>
        <thead><tr><th scope="col">No</th><th scope="col">Nama lengkap</th><th scope="col">bin / binti</th><th scope="col">Nama orang tua</th></tr></thead>
        <tbody>
          {#each students as student, index (student.id)}
            <tr><td>{index + 1}</td><td>{student.name}</td><td>{binBinti(student.gender) || '—'}</td><td>{student.fatherName ?? '—'}</td></tr>
          {:else}
            <tr><td colspan="4">Belum ada santri di kelas ini.</td></tr>
          {/each}
        </tbody>
      </table>
    </section>
    <MudirSignature name={data.mudirName} />
    <p class="official-approval">Dicetak {printed}</p>
  </article>
</main>
