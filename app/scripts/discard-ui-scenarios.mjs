import assert from 'node:assert/strict';
import { resetRoleCard } from './workspace-ui-scenarios.mjs';

export async function checkDiscard({evaluate,until,setAccept,dialogCount}) {
  const navigate=async hash=>{
    await evaluate(`document.querySelector('nav a[href="${hash}"]').click()`);
    await until(()=>evaluate(`location.hash==="${hash}" && !document.querySelector('dialog[open]')`),'discard navigation');
  };
  const fill=async(selector,value)=>evaluate(`{const e=document.querySelector(${JSON.stringify(selector)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));}`);
  const leave=async(hash,verify)=>{
    const before=dialogCount();setAccept(true);await navigate('#ringkasan');setAccept(false);
    assert.equal(dialogCount(),before+1,'Dirty view asks once');
    await verify();await navigate(hash);
    await navigate('#ringkasan');assert.equal(dialogCount(),before+1,'Discard does not prompt on subsequent navigation');
  };
  await navigate('#data-santri');
  await fill('#student-create input[name=name]','Keep if navigation fails');
  await evaluate(`const link=document.querySelector('nav a[href="#kelas"]');link.id='failed-navigation-test';link.href='https://invalid.example.test/';`);
  setAccept(true);const failedDialogs=dialogCount();
  await evaluate(`document.querySelector('#failed-navigation-test').click()`);
  await until(()=>dialogCount()===failedDialogs+1,'failed navigation confirmation');
  await until(()=>evaluate('!document.querySelector("dialog[open]")'),'failed navigation dialog closed');
  await evaluate(`document.querySelector('#failed-navigation-test').href='#kelas'`);
  assert.equal(await evaluate('location.hash'),'#data-santri','Failed navigation retains original view');
  assert.equal(await evaluate('document.querySelector("#student-create input[name=name]").value'),'Keep if navigation fails','Failed navigation preserves draft');
  await leave('#data-santri',async()=>await until(()=>evaluate('document.querySelector("#student-create input[name=name]").value===""'),'retry discards after success'));
  await navigate('#data-santri');
  await fill('#student-update select[name=studentId]','s1');
  await until(()=>evaluate('!!document.querySelector("#student-update input[name=name]").value'),'student baseline loaded');
  const original=await evaluate('document.querySelector("#student-update input[name=name]").value');
  await fill('#student-update input[name=name]','Edited identity');
  await leave('#data-santri',async()=>{
    await until(()=>evaluate(`document.querySelector('#student-update input[name=name]').value===${JSON.stringify(original)}`),'bound edit baseline restored');
    assert.equal(await evaluate('document.querySelector("#student-update select[name=studentId]").value'),'s1');
  });

  for(const [hash,id] of [['#data-santri','student-csv'],['#data-santri','student-history-import'],['#presensi-guru','teacher-history-import']]) {
    await navigate(hash);
    await evaluate(`document.querySelector('#${id} details').open=true`);
    const choose=()=>evaluate(`{const e=document.querySelector('#${id} input[type=file]'),d=new DataTransfer();d.items.add(new File([${JSON.stringify('NIS,Nama,Kelas\nTEST,Santri,Kelas')}],${JSON.stringify(id==='student-csv'?'test.csv':'test.xlsx')}));e.files=d.files;e.dispatchEvent(new Event('change',{bubbles:true}));}`);
    await choose();
    await evaluate('new Promise(resolve=>setTimeout(resolve,100))');
    await leave(hash,async()=>assert.equal(await evaluate(`document.querySelector('#${id} input[type=file]').files.length`),0,'Discard clears selected file'));
    await navigate(hash);await choose();
    await evaluate('new Promise(resolve=>setTimeout(resolve,100))');
    await leave(hash,async()=>assert.equal(await evaluate(`document.querySelector('#${id} input[type=file]').value`),'','Same file can be selected again'));
  }

  await navigate('#presensi-guru');
  await fill('#presensi-guru form select','g1');await fill('#presensi-guru form input','2026-12-01');
  await evaluate('document.querySelector("#presensi-guru form").requestSubmit()');
  await until(()=>evaluate('!!document.querySelector(".teacher-checks")'),'teacher loaded for discard');
  await fill('.teacher-checks textarea','Local attendance draft');
  await leave('#presensi-guru',async()=>assert.equal(await evaluate('!!document.querySelector(".teacher-checks")'),false,'Discarded attendance closes until reload'));

  resetRoleCard('draft');await navigate('#rapor-semester');
  await fill('#rapor-semester > label select','s1');
  await until(()=>evaluate('!!document.querySelector("#rapor-semester option[value=card-1]")'),'card list for discard');
  await fill('#rapor-semester > label:last-of-type select','card-1');
  await until(()=>evaluate('!!document.querySelector(".score-list input")'),'card for discard');
  const score=await evaluate('document.querySelector(".score-list input").value');
  await fill('.score-list input','13');
  await leave('#rapor-semester',async()=>assert.equal(await evaluate('document.querySelector(".score-list input").value'),score,'Report values restored'));
  await navigate('#rapor-semester');await evaluate('document.querySelector(".class-card-workspace").open=true');
  await fill('.class-card-workspace select','class-1');await fill('.class-card-workspace label:last-child select','period-1');
  await evaluate('document.querySelector(".class-card-workspace form").requestSubmit()');
  await until(()=>evaluate('!!document.querySelector(".report-matrix input")'),'matrix for discard');
  const matrixScore=await evaluate('document.querySelector(".report-matrix input").value');
  await fill('.report-matrix input','14');
  await leave('#rapor-semester',async()=>assert.equal(await evaluate('document.querySelector(".report-matrix input").value'),matrixScore,'Matrix values restored'));
}
