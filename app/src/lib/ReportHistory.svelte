<script lang="ts">
  import { approvedHistory, formatScore } from './report-presentation';
  let {cards,onopen,disabled=false,currentId}: {cards:{id:string;schoolYear:string;semester:number;revision:number;state:string;averageTenths:number|null;grade:string|null}[];onopen:(id:string)=>Promise<void>;disabled?:boolean;currentId?:string}=$props();
  const history=$derived(approvedHistory(cards));
  const x=(index:number)=>history.length===1?300:40+index*520/(history.length-1);
  const y=(score:number)=>140-score/10*1.2;
  const points=$derived(history.map((item,index)=>`${x(index)},${y(item.averageTenths!)}`).join(' '));
</script>

<section class="report-history" aria-labelledby="report-history-title">
  <h3 id="report-history-title">Perkembangan nilai rapor</h3>
  <p class="muted">{history.length > 1 ? 'Rata-rata rapor yang sudah disahkan; satu versi terakhir yang disahkan per semester. Draf revisi tidak menggantikan nilai pada grafik.' : 'Rata-rata rapor yang sudah disahkan, satu baris per semester. Grafik tampil setelah ada dua semester.'}</p>
  {#if history.length}
    <!-- A trend needs at least two semesters; with one, the table below says it all. -->
    {#if history.length > 1}<svg viewBox="0 0 600 165" role="img" aria-label="Grafik rata-rata rapor. Rincian angka dan semester tersedia pada tabel di bawah.">
      {#each [0,50,100] as value}<line x1="48" x2="560" y1={y(value*10)} y2={y(value*10)} stroke="#cbd8cf"/><text x="5" y={y(value*10)+4}>{value}</text>{/each}
      {#if history.length>1}<polyline {points} fill="none" stroke="#07563d" stroke-width="3"/>{/if}
      {#each history as item,index}<circle cx={x(index)} cy={y(item.averageTenths!)} r="5" fill="#07563d"><title>{item.schoolYear}, semester {item.semester}: {formatScore(item.averageTenths!/10,1)}</title></circle>{/each}
    </svg>{/if}
    <div class="table-wrap"><table><thead><tr><th scope="col">Tahun ajaran dan semester</th><th scope="col">Rata-rata</th><th scope="col">Predikat</th><th scope="col">Rapor</th></tr></thead><tbody>{#each history as item}<tr><th scope="row">{item.schoolYear} · Semester {item.semester}</th><td data-label="Rata-rata">{formatScore(item.averageTenths!/10,1)}</td><td data-label="Predikat">{item.grade}</td><td class="history-action"><button class="outline" disabled={disabled || item.id === currentId} aria-current={item.id === currentId ? 'true' : undefined} aria-label={`${item.id === currentId ? 'Sedang dibuka' : 'Buka'}: rapor ${item.schoolYear} semester ${item.semester}`} onclick={()=>onopen(item.id)}>{item.id === currentId ? 'Sedang dibuka' : 'Buka rapor'}</button></td></tr>{/each}</tbody></table></div>
  {:else}<p class="workspace-hint">Perkembangan nilai akan tampil setelah ada rapor yang disahkan.</p>{/if}
</section>

<style>
  .report-history {margin-top:24px;border-top:1px solid var(--border);padding-top:20px;}
  h3{margin:0 0 8px;} svg{display:block;width:100%;max-width:640px;margin:16px 0;} text{fill:#435c4b;font:18px system-ui,sans-serif;}
  td{font-variant-numeric:tabular-nums;white-space:nowrap;}
  .table-wrap{margin-top:12px;}
  /* Phones: one card per semester instead of a table that scrolls sideways. */
  @media (max-width:760px){
    .table-wrap{overflow:visible;border:0;}
    table,tbody{display:block;width:100%;min-width:0;}
    thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);}
    tr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 12px;margin-bottom:10px;padding:14px;border:1px solid var(--border);border-radius:12px;background:var(--paper);}
    th,td{display:grid;gap:2px;padding:0;border:0;background:none;text-align:left;}
    th{grid-column:1/-1;font-weight:650;}
    td[data-label]::before{content:attr(data-label);font-size:13px;font-weight:600;color:var(--muted);}
    .history-action{grid-column:1/-1;}
    .history-action button{width:100%;}
  }
</style>
