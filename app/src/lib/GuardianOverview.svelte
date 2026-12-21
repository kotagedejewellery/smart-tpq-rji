<script lang="ts">
  import { nisText } from './student-status';
  import UserRound from '@lucide/svelte/icons/user-round';
  import type { RequestFn } from './record-workspace';
  import { formatDate } from './date-format';

  type Student = { id: string; nis: string; nisTemporary: boolean; name: string; active: boolean; inactiveReason: 'lulus' | 'keluar' | null; inactiveOn: string | null; classId: string | null; className: string | null };
  type Entry = { id: string; date: string; number: number; className: string; attendance: string | null; jilid: string | null; page: number | null; fluency: string | null; adab?: string | null; note: string | null };
  type Card = { id: string; schoolYear: string; semester: number | string; state: string };
  type Summary = { entries: Entry[]; cards: Card[] };
  // Wali home: one card per linked child, in plain sentences instead of percentages.
  let { students, month, monthLabel, request, progress, onhistory, onrapor }: {
    students: Student[]; month: string; monthLabel: string; request: RequestFn; progress: (studentId: string) => Promise<Entry[]>;
    onhistory: (student: Student, event: MouseEvent) => void; onrapor: (studentId: string, cardId: string, event: MouseEvent) => void;
  } = $props();

  let data = $state<Record<string, Summary | 'loading' | 'error'>>({});
  const readJson = async <T,>(url: string): Promise<T> => (await request(url)).json();
  async function load(student: Student) {
    data[student.id] = 'loading';
    try {
      const query = `studentId=${encodeURIComponent(student.id)}`;
      const [entries, cards] = await Promise.all([progress(student.id), readJson<Card[]>(`/api/report-cards?${query}`)]);
      data[student.id] = { entries, cards };
    } catch { data[student.id] = 'error'; }
  }
  // Progress and rapor are loaded once per child; the month only changes what is counted.
  $effect(() => { for (const student of students) if (!(student.id in data)) void load(student); });

  function monthSentence(entries: Entry[]) {
    const inMonth = entries.filter(entry => entry.date.startsWith(month));
    if (!inMonth.length) return `Belum ada pertemuan terkirim pada ${monthLabel}.`;
    const count = (state: string) => inMonth.filter(entry => entry.attendance === state).length;
    const others = (['Izin', 'Sakit', 'Alpa'] as const).filter(state => count(state)).map(state => `${state.toLocaleLowerCase('id')} ${count(state)}`);
    return `Hadir ${count('Hadir')} dari ${inMonth.length} pertemuan pada ${monthLabel}${others.length ? ` (${others.join(', ')})` : ''}.`;
  }
  function readingSentence(entries: Entry[]) {
    const last = entries.find(entry => entry.attendance === 'Hadir' && (entry.jilid || entry.page != null));
    if (!last) return 'Belum ada catatan bacaan.';
    const parts = [last.jilid ? `Jilid ${last.jilid}` : '', last.page != null ? `halaman ${last.page}` : ''].filter(Boolean).join(' ');
    return `Bacaan terakhir: ${parts}${last.fluency ? `, ${last.fluency.toLocaleLowerCase('id')}` : ''}${last.adab ? `, adab ${last.adab.toLocaleLowerCase('id')}` : ''} (${formatDate(last.date, 'weekday')}).`;
  }
  const lastNote = (entries: Entry[]) => entries.find(entry => entry.note?.trim());
</script>

<div class="guardian-cards" class:single={students.length === 1}>
  {#each students as student (student.id)}
    {@const info = data[student.id]}
    <article class="guardian-card" aria-labelledby={`guardian-${student.id}`}>
      <header>
        <span class="guardian-avatar" aria-hidden="true"><UserRound size={22} /></span>
        <div><h4 id={`guardian-${student.id}`}>{student.name}</h4><p class="record-meta">{student.className ?? 'Belum ada kelas'} · {nisText(student.nis)}{student.active ? '' : ' · nonaktif'}</p></div>
      </header>
      {#if !info || info === 'loading'}
        <p class="muted" role="status">Memuat ringkasan...</p>
      {:else if info === 'error'}
        <p role="alert">Ringkasan {student.name} tidak dapat dimuat. <button type="button" class="outline" onclick={() => load(student)}>Coba lagi</button></p>
      {:else}
        {@const note = lastNote(info.entries)}
        {@const card = info.cards[0]}
        <ul class="guardian-facts">
          <li>{monthSentence(info.entries)}</li>
          <li>{readingSentence(info.entries)}</li>
          <li>{#if note}Catatan guru terakhir ({formatDate(note.date, 'weekday')}): <q>{note.note}</q>{:else}Belum ada catatan dari guru.{/if}</li>
          <li>{card ? `Rapor ${card.schoolYear} semester ${card.semester} sudah disahkan.` : 'Belum ada rapor yang disahkan.'}</li>
        </ul>
        <div class="guardian-actions">
          <a class="outline" href="#santri-terakses" onclick={event => onhistory(student, event)} aria-label={`Lihat riwayat ${student.name}`}>Lihat riwayat</a>
          {#if card}<a class="primary" href="#rapor-semester" onclick={event => onrapor(student.id, card.id, event)} aria-label={`Buka rapor ${student.name}`}>Buka rapor</a>{/if}
        </div>
      {/if}
    </article>
  {/each}
</div>
