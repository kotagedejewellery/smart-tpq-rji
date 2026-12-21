<script lang="ts">
  import { nisText } from './student-status';
  import { tick, untrack } from 'svelte';
  import Printer from '@lucide/svelte/icons/printer';
  import { reportComponents } from './report-scoring';
  import { formatScore, reportState } from './report-presentation';
  type Row = {otherReportExists?:boolean;otherReportId?:string|null;studentId:string;studentName:string;studentNis:string;id:string|null;version:number;revision:number;state:string;scores:Record<string,number>|null;jilid:string;memorization:string;advice:string;averageTenths:number|null;grade:string|null};
  type Page = {classId:string;periodId:string;className:string;schoolYear:string;semester:number;offset:number;limit:number;summary:Record<string,number>;items:Row[]};
  let {classes,periods,request,confirmDiscard,onchange,onopen,revision=0,prioritize=''}: {
    revision?:number; prioritize?:string;
    classes:{id:string;name:string}[]; periods:{id:string;schoolYear:string;semester:number;startsOn?:string;endsOn?:string}[];
    request:(url:string,init?:RequestInit)=>Promise<Response>; confirmDiscard:(message:string)=>Promise<boolean>;
    onchange:(dirty:boolean,busy:boolean)=>void; onopen:(studentId:string,id:string)=>Promise<void>;
  } = $props();
  let classId=$state(''),periodId=$state(''),page=$state<Page|null>(null),busy=$state(false),message=$state(''),failed=$state(false),warning=$state(false);
  let edits=$state<Record<string,Record<string,string|number|undefined>>>({}),dirty=$state<Record<string,boolean>>({}),rowMessages=$state<Record<string,string>>({});
  let invalid=$state<Record<string,string>>({});
  let stale=$state<Record<string,boolean>>({}), appliedRevision=$state(0);
  $effect(()=>{if(revision!==appliedRevision && !busy){appliedRevision=revision;untrack(()=>{if(page)void retrySummary();});}});
  const hasDirty=$derived(Object.values(dirty).some(Boolean));
  // Admin sees rapor awaiting approval first; the rest keep their order.
  const listRows=$derived(page?(prioritize?[...page.items].sort((a,b)=>Number(!!b.id&&b.state===prioritize)-Number(!!a.id&&a.state===prioritize)):page.items):[]);
  const filtersChanged=$derived(!!page && (page.classId!==classId || page.periodId!==periodId));
  $effect(()=>onchange(hasDirty,busy));
  // One rapor flow: class and semester are preselected when the choice is obvious, and the list loads on every change.
  const today=new Date().toLocaleDateString('en-CA');
  $effect(()=>{if(!classId&&classes.length===1)classId=classes[0].id;});
  $effect(()=>{
    if(periodId||!periods.length)return;
    const current=periods.find(item=>item.startsOn&&item.endsOn&&item.startsOn<=today&&today<=item.endsOn);
    periodId=(current??[...periods].sort((a,b)=>(b.startsOn??'').localeCompare(a.startsOn??''))[0]).id;
  });
  let requested='';
  $effect(()=>{if(classId&&periodId&&!busy&&`${classId}|${periodId}`!==requested)untrack(()=>void load(0,classId,periodId));});
  const groupSize=(group:string)=>reportComponents.filter(component=>component.group===group).length;
  const editValues=(row:Row)=>Object.fromEntries(Object.entries(row.scores??{}).map(([key,cents])=>[key,cents/100]));
  // Opening Rapor from a class row preselects that class; the load effect asks before discarding matrix edits.
  export function selectClass(id:string){classId=id;}
  export function selectPeriod(id:string){periodId=id;}
  // After an approval: how many rapor in the same class and semester still wait, and the next one on this page.
  export async function submittedQueue(card:{studentId:string;className:string;schoolYear:string;semester:number}) {
    if(!page || page.className!==card.className || page.schoolYear!==card.schoolYear || page.semester!==card.semester) return null;
    const latest=await readPage(page.classId,page.periodId,page.offset);
    const next=latest.items.find(row=>row.id && row.state==='submitted' && row.studentId!==card.studentId);
    return {count:latest.summary.submitted??0,next:next?{studentId:next.studentId,id:next.id!}:null};
  }
  export function discardChanges() {
    edits=Object.fromEntries((page?.items??[]).map(row=>[row.studentId,editValues(row)]));
    dirty={};rowMessages=Object.fromEntries(Object.entries(rowMessages).filter(([id])=>stale[id]));invalid={};message='';failed=false;
  }
  async function readPage(selectedClass:string,selectedPeriod:string,offset:number):Promise<Page> {
    return (await request(`/api/report-cards/class?${new URLSearchParams({classId:selectedClass,periodId:selectedPeriod,offset:String(offset)})}`)).json();
  }
  async function load(offset=0,selectedClass=classId,selectedPeriod=periodId) {
    if(busy || !selectedClass || !selectedPeriod) return;
    requested=`${selectedClass}|${selectedPeriod}`;
    busy=true;
    try {
      if(hasDirty && !await confirmDiscard('Ada nilai pada tabel kelas yang belum disimpan. Muat ulang tabel dan abaikan isian tersebut?')) {
        // Keep showing (and selecting) the class whose edits were kept.
        if(page){classId=page.classId;periodId=page.periodId;requested=`${page.classId}|${page.periodId}`;}
        return;
      }
      message=''; failed=false; warning=false;
      const result=await readPage(selectedClass,selectedPeriod,offset);
      page=result; edits=Object.fromEntries(result.items.map(row=>[row.studentId,editValues(row)]));dirty={};rowMessages={};invalid={};stale={};
    } catch(error) {failed=true;message=error instanceof Error?error.message:'Tabel belum dapat dimuat. Coba lagi.';}
    finally {busy=false;await tick();if(message)document.getElementById('class-card-feedback')?.focus();}
  }
  async function refreshSummary() {
    if(!page) return;
    const latest=await readPage(page.classId,page.periodId,page.offset);
    const old=new Map(page.items.map(row=>[row.studentId,row]));
    const merged=latest.items.map(row=>{
      const prior=old.get(row.studentId);
      if(prior && dirty[row.studentId]) {
        if(prior.id!==row.id || prior.version!==row.version || prior.state!==row.state){stale[row.studentId]=true;rowMessages[row.studentId]='Data rapor berubah. Isian Anda dipertahankan; muat ulang tabel sebelum menyimpan.';}
        return prior;
      }
      edits[row.studentId]=editValues(row);stale[row.studentId]=false;
      return row;
    });
    for(const prior of page.items)if(dirty[prior.studentId]&&!merged.some(row=>row.studentId===prior.studentId)){merged.push(prior);stale[prior.studentId]=true;rowMessages[prior.studentId]='Santri tidak lagi pada halaman ini. Isian dipertahankan; muat ulang tabel.';}
    page={...latest,items:merged};warning=false;
  }
  async function retrySummary() {
    if(busy) return;
    busy=true;
    try {await refreshSummary();failed=false;message='Rekap berhasil diperbarui. Isian tabel tetap dipertahankan.';}
    catch(error){failed=true;warning=true;message=error instanceof Error?error.message:'Rekap belum dapat dimuat.';}
    finally{busy=false;await tick();if(document.activeElement===document.body)document.getElementById('class-card-feedback')?.focus();}
  }
  function validate(row:Row) {
    const errors:Record<string,string>={};
    for(const component of reportComponents){
      const key=`matrix-${row.studentId}-${component.id}`;
      const field=document.getElementById(key) as HTMLInputElement;
      if(field && !field.validity.valid) errors[key]=`${component.label}: gunakan nilai 0–100, maksimal dua angka desimal.`;
    }
    invalid=errors;
    if(Object.keys(errors).length){void tick().then(()=>document.getElementById(Object.keys(errors)[0])?.focus());return false;}
    return true;
  }
  async function save(row:Row) {
    if(busy || !page || stale[row.studentId] || row.otherReportExists || (row.id && !['draft','returned'].includes(row.state)) || !validate(row))return;
    busy=true;failed=false;warning=false;message='';rowMessages[row.studentId]='Memproses...';
    try {
      const creating=!row.id;
      const response=await request(creating?'/api/report-cards':`/api/report-cards/${encodeURIComponent(row.id!)}`,{
        method:creating?'POST':'PUT',headers:{'content-type':'application/json'},body:JSON.stringify(creating?{studentId:row.studentId,periodId:page.periodId}:{version:row.version,scores:edits[row.studentId],jilid:row.jilid,memorization:row.memorization,advice:row.advice})
      });
      const saved=await response.json();Object.assign(row,saved);edits[row.studentId]=editValues(row);dirty[row.studentId]=false;
      rowMessages[row.studentId]=creating?'Draf dibuat.':'Draf tersimpan.';message=`${row.studentName}: ${rowMessages[row.studentId]}`;
      try {await refreshSummary();} catch {warning=true;message+=' Data tersimpan, tetapi rekap belum diperbarui.';}
    } catch(error){failed=true;message=error instanceof Error?error.message:'Nilai belum dapat disimpan.';rowMessages[row.studentId]=message;}
    finally{busy=false;await tick();document.getElementById('class-card-feedback')?.focus();}
  }
  // Creating a draft from the status list opens it straight away for scoring.
  async function createAndOpen(row:Row){await save(row);if(row.id&&!failed)await onopen(row.studentId,row.id);}
  // Only the statuses that occur are named, e.g. "21 santri: 20 belum dibuat, 1 disahkan".
  function summaryText(summary:Record<string,number>){
    const parts=[[summary.missing,'belum dibuat'],[summary.elsewhere??0,'rapor di kelas lain'],[summary.draft+summary.returned,'draf/perbaikan'],[summary.submitted,'diajukan'],[summary.approved,'disahkan']].filter(([count])=>Number(count)>0).map(([count,label])=>`${count} ${label}`);
    return `${summary.total} santri${parts.length?`: ${parts.join(', ')}`:''}.`;
  }
  function changed(row:Row,id:string){dirty[row.studentId]=true;if(!stale[row.studentId])rowMessages[row.studentId]='Perubahan belum disimpan.';if(!failed&&!warning)message='';delete invalid[id];}
</script>

<div class="class-card-workspace">
  <form class="workspace-toolbar" onsubmit={(event)=>{event.preventDefault();void load();}}>
    <div class="form-grid"><label>Kelas<select bind:value={classId} required disabled={busy}><option value="">Pilih kelas</option>{#each classes as item}<option value={item.id}>{item.name}</option>{/each}</select></label><label>Semester<select bind:value={periodId} required disabled={busy}><option value="">Pilih semester</option>{#each periods as item}<option value={item.id}>{item.schoolYear} · Semester {item.semester}</option>{/each}</select></label></div>
    <div class="form-actions"><button class="outline" disabled={busy||!classId||!periodId}>{busy?'Memproses...':page?'Muat ulang':'Tampilkan'}</button></div>
  </form>
  {#if !page && !busy && !classId && periods.length}<p class="workspace-empty">Pilih kelas untuk melihat status rapor tiap santri.</p>{/if}
  {#if !periods.length}<p class="workspace-hint">Admin perlu membuat periode semester terlebih dahulu.</p>{/if}
  {#if hasDirty}<p class="workspace-hint dirty-hint">Ada nilai pada tabel kelas yang belum disimpan.</p>{/if}
  <div id="class-card-feedback" tabindex="-1" class:notice={!!message||busy} class:warning role={failed?'alert':'status'}>{busy?'Memproses rapor kelas...':message}{#if warning}<button class="outline" disabled={busy} onclick={retrySummary}>Muat ulang rekap</button>{/if}</div>
  {#if page}
    <h3 id="report-class-title" tabindex="-1">{page.className} · {page.schoolYear} · Semester {page.semester}</h3>
    {#if filtersChanged}<p class="workspace-hint">Pilihan berubah. Daftar masih memakai kelas dan semester pada judul di atas sampai daftar baru dimuat.</p>{/if}
    <p>{summaryText(page.summary)}</p>
    {#if page.summary.approved}<p class="report-class-print"><a class="outline" href={`/rapor-kelas?${new URLSearchParams({classId:page.classId,periodId:page.periodId})}`} target="_blank" rel="noopener"><Printer size={18} aria-hidden="true" />Cetak semua rapor disahkan ({page.summary.approved})</a></p>{/if}
    {#if page.items.length}
      <ul class="report-students" aria-label="Status rapor per santri">
        {#each listRows as row (row.studentId)}
          <li>
            <span class="report-student-main"><span class="report-student-name">{row.studentName}</span><span class="record-meta">{nisText(row.studentNis)}{#if row.averageTenths!==null&&row.averageTenths!==undefined}{` · rata-rata ${formatScore(row.averageTenths/10,1)}, predikat ${row.grade}`}{/if}</span></span>
            <span class="workspace-status" data-state={row.id?row.state:'draft'}>{row.id?reportState(row.state):row.otherReportExists?'Di kelas lain':'Belum dibuat'}</span>
            <span class="report-student-action">
              {#if row.id}<button type="button" class={['draft','returned'].includes(row.state)?'primary':'outline'} disabled={busy||!!dirty[row.studentId]} onclick={()=>onopen(row.studentId,row.id!)} aria-label={`Buka rapor ${row.studentName}`}>Buka rapor</button>
              {:else if row.otherReportId}<button type="button" class="outline" disabled={busy} onclick={()=>onopen(row.studentId,row.otherReportId!)} aria-label={`Buka rapor kelas sebelumnya ${row.studentName}`}>Buka rapor kelas sebelumnya</button>
              {:else if row.otherReportExists}<span class="muted">Hubungi pengelola</span>
              {:else}<button type="button" class="outline" disabled={busy} onclick={()=>createAndOpen(row)} aria-label={`Buat draf rapor ${row.studentName}`}>Buat draf</button>{/if}
            </span>
          </li>
        {/each}
      </ul>
      {#if page.offset > 0 || page.offset + page.limit < page.summary.total}<div class="form-actions"><button class="outline" disabled={busy||page.offset===0} onclick={()=>page&&load(Math.max(0,page.offset-page.limit),page.classId,page.periodId)}>Sebelumnya</button><span>{page.items.length?page.offset+1:0}–{page.offset+page.items.length} dari {page.summary.total}</span><button class="outline" disabled={busy||page.offset+page.limit>=page.summary.total} onclick={()=>page&&load(page.offset+page.limit,page.classId,page.periodId)}>Berikutnya</button></div>{/if}
      <details class="report-matrix-details">
        <summary>Isi nilai cepat untuk seluruh kelas</summary>
        <p class="muted">Nilai disimpan per santri; pengajuan, pengesahan, hafalan, dan nasihat dilanjutkan melalui Buka rapor.</p>
        <p class="table-scroll-hint">Geser tabel untuk mengisi seluruh komponen nilai. Gunakan Tab untuk berpindah kolom.</p>
        <!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table requires keyboard focus.) -->
        <div class="table-wrap matrix-scroll" role="region" aria-label="Input nilai rapor per kelas" tabindex="0">
        <table class="report-matrix"><thead><tr><th scope="col" rowspan="2">Santri</th><th scope="colgroup" colspan={groupSize('Materi pokok')}>Materi Pokok</th><th scope="colgroup" colspan={groupSize('Materi penunjang')}>Materi Penunjang</th><th scope="colgroup" colspan={groupSize('Akhlak')}>Akhlak</th><th scope="col" rowspan="2">Status dan tindakan</th></tr><tr>{#each reportComponents as component}<th scope="col">{component.label}</th>{/each}</tr></thead>
          <tbody>{#each page.items as row (row.studentId)}<tr><th scope="row">{row.studentName}<small class="under">{nisText(row.studentNis)}</small></th>
            {#each reportComponents as component}{@const id=`matrix-${row.studentId}-${component.id}`}<td><input {id} type="number" min="0" max="100" step="0.01" bind:value={edits[row.studentId][component.id]} disabled={busy||!row.id||!['draft','returned'].includes(row.state)} aria-label={`${component.label} ${row.studentName}`} aria-invalid={!!invalid[id]} aria-describedby={invalid[id]?`${id}-error`:undefined} oninput={()=>changed(row,id)}/>{#if invalid[id]}<small id={`${id}-error`} class="field-error">{invalid[id]}</small>{/if}</td>{/each}
            <td><strong class="workspace-status" data-state={row.id?row.state:'draft'}>{row.id?reportState(row.state):row.otherReportExists?'Rapor tersedia pada kelas lain':'Belum dibuat'}</strong>{#if row.averageTenths!==null&&row.averageTenths!==undefined}<p>{formatScore(row.averageTenths/10,1)} / {row.grade}</p>{/if}<div class="row-actions">{#if !row.otherReportExists&&(!row.id||['draft','returned'].includes(row.state))}<button class="outline" disabled={busy||!!stale[row.studentId]||(!!row.id&&!dirty[row.studentId])} onclick={()=>save(row)}>{row.id?'Simpan draf':'Buat draf'}</button>{/if}{#if row.otherReportId}<button class="outline" disabled={busy} onclick={()=>onopen(row.studentId,row.otherReportId!)}>Buka rapor kelas sebelumnya</button>{:else if row.otherReportExists}<p>Hubungi pengelola untuk akses rapor tersebut.</p>{/if}{#if row.id}<button class="outline" disabled={busy||!!dirty[row.studentId]} onclick={()=>onopen(row.studentId,row.id!)}>Buka rapor</button>{/if}</div><p class="row-feedback">{rowMessages[row.studentId]??''}</p></td>
          </tr>{/each}</tbody></table>
        </div>
      </details>
    {:else}<p class="workspace-empty">Tidak ada santri atau rapor pada kelas dan periode ini.</p>{/if}
    <details class="report-matrix-details"><summary>Rekap predikat kelas</summary>
    <table class="grade-recap"><caption>Predikat versi terbaru yang disahkan ({page.summary.approved} rapor). Revisi yang masih draf tidak dihitung dalam distribusi ini.</caption><thead><tr><th>Predikat</th><th>Jumlah</th><th>Persentase</th></tr></thead><tbody>{#each ['A','B','C','D'] as grade}<tr><th scope="row">{grade}</th><td>{page.summary[grade]}</td><td>{page.summary.approved?`${formatScore(100*page.summary[grade]/page.summary.approved,1)}%`:'-'}</td></tr>{/each}</tbody></table>
    </details>
  {/if}
</div>

<style>
  .class-card-workspace:has(#report-class-title) { margin-bottom:24px;border-bottom:1px solid var(--border);padding-bottom:24px; }
  .report-class-print { margin:8px 0 12px; }
  .report-class-print a { display:inline-flex;align-items:center;gap:8px;min-height:44px;text-decoration:none; }
  summary { cursor:pointer;font-size:16px;font-weight:650;min-height:44px;display:flex;align-items:center;gap:12px;color:var(--green); }
  summary::-webkit-details-marker { display:none; }
  summary::before { content:'';flex:none;width:8px;height:8px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(-45deg);transition:transform .15s ease; }
  details[open] > summary::before { transform:rotate(45deg); }
  @media (prefers-reduced-motion:reduce) { summary::before { transition:none; } }
  .report-matrix-details { margin-top:16px; }
  .report-students { display:grid;margin:12px 0 0;padding:0;list-style:none;border-top:1px solid var(--border); }
  .report-students li { display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:12px;padding:10px 12px;border-bottom:1px solid var(--border); }
  .report-student-main { display:grid;gap:2px;min-width:0; }
  .report-student-name { font-weight:650;color:var(--ink);overflow-wrap:anywhere; }
  .report-student-action button { min-height:44px;min-width:120px; }
  @media (max-width:640px) { .report-students li { grid-template-columns:minmax(0,1fr) auto; } .report-student-action { grid-column:1/-1; } .report-student-action button { width:100%; } }
  h3 {margin:24px 0 8px;} .grade-recap {width:100%;min-width:0;max-width:560px;margin:16px 0;} .grade-recap th,.grade-recap td {min-width:0;padding:10px 8px;} caption {text-align:left;font-size:13px;padding-bottom:8px;}
  .report-matrix {min-width:2520px;table-layout:fixed;}
  .report-matrix th,.report-matrix td {white-space:normal;vertical-align:top;}
  .report-matrix thead tr:first-child th:first-child,.report-matrix tbody th {width:170px;position:sticky;left:0;background:var(--paper);z-index:1;}
  .report-matrix thead tr:first-child th:last-child {width:220px;}
  .report-matrix input {width:100%;min-width:68px;font-variant-numeric:tabular-nums;}
  /* The status and Simpan draf column stays in view while scores scroll sideways (desktop only; a phone is too narrow for two sticky columns). */
  @media (min-width:761px) { .report-matrix thead tr:first-child th:last-child,.report-matrix tbody td:last-child {position:sticky;right:0;background:var(--paper);z-index:1;box-shadow:-1px 0 0 var(--border);} }
  .row-actions {display:grid;gap:8px;margin-top:8px;}.row-feedback{font-size:13px;margin-top:8px;overflow-wrap:anywhere;}
  .matrix-scroll {max-width:100%;} .form-actions span {align-self:center;}
</style>
