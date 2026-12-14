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
  const drawerOpen=()=>evaluate('document.querySelector("#student-form").closest("dialog").open');
  const openStudent=async opener=>{await evaluate(`document.querySelector(${JSON.stringify(opener)}).click()`);await until(drawerOpen,'student drawer open');};
  await navigate('#santri-terakses');
  await openStudent('#data-santri .records-add');
  await fill('#student-form input','Keep if navigation fails');
  await evaluate(`const link=document.querySelector('nav a[href="#kelas"]');link.id='failed-navigation-test';link.href='https://invalid.example.test/';`);
  setAccept(true);const failedDialogs=dialogCount();
  await evaluate(`document.querySelector('#failed-navigation-test').click()`);
  await until(()=>dialogCount()===failedDialogs+1,'failed navigation confirmation');
  await until(()=>evaluate('!document.querySelector(".confirmation-dialog[open]")'),'failed navigation dialog closed');
  await evaluate(`document.querySelector('#failed-navigation-test').href='#kelas'`);
  assert.equal(await evaluate('location.hash'),'#santri-terakses','Failed navigation retains original view');
  assert.equal(await evaluate('document.querySelector("#student-form input").value'),'Keep if navigation fails','Failed navigation preserves draft');
  await leave('#santri-terakses',async()=>await until(async()=>!await drawerOpen(),'retry discards after success'));
  await navigate('#santri-terakses');
  await openStudent('#data-santri button[aria-label="Ubah santri Santri Uji"]');
  const original=await evaluate('document.querySelector("#student-form input").value');
  assert.equal(original,'Santri Uji','student baseline loaded');
  await fill('#student-form input','Edited identity');
  await leave('#santri-terakses',async()=>{
    assert.equal(await drawerOpen(),false,'Discard closes the edit drawer');
    await openStudent('#data-santri button[aria-label="Ubah santri Santri Uji"]');
    assert.equal(await evaluate('document.querySelector("#student-form input").value'),original,'bound edit baseline restored');
    await evaluate('document.querySelector("#student-form .drawer-close").click()');
    await until(async()=>!await drawerOpen(),'clean edit drawer closes');
  });

  for(const [hash,id] of [['#santri-terakses','student-csv'],['#santri-terakses','student-history-import'],['#presensi-guru','teacher-history-import']]) {
    // Student imports open as dialogs from the "Impor data" menu; teacher history from its own button.
    const open=async()=>{
      if(hash!=='#santri-terakses') { await evaluate("document.querySelector('#teacher-history-open').click()"); return until(()=>evaluate(`document.querySelector('#${id}').open`),'teacher import dialog open'); }
      await evaluate("document.querySelector('#student-import-toggle').click()");
      await until(()=>evaluate("!document.querySelector('#student-import-menu').hidden"),'import menu');
      await evaluate(`document.querySelectorAll('#student-import-menu button')[${id==='student-csv'?0:2}].click()`);
      await until(()=>evaluate(`document.querySelector('#${id}').open`),'import dialog open');
    };
    await navigate(hash);await open();
    const choose=()=>evaluate(`{const e=document.querySelector('#${id} input[type=file]'),d=new DataTransfer();d.items.add(new File([${JSON.stringify('NIS,Nama,Kelas\nTEST,Santri,Kelas')}],${JSON.stringify(id==='student-csv'?'test.csv':'test.xlsx')}));e.files=d.files;e.dispatchEvent(new Event('change',{bubbles:true}));}`);
    await choose();
    await evaluate('new Promise(resolve=>setTimeout(resolve,100))');
    await leave(hash,async()=>assert.equal(await evaluate(`document.querySelector('#${id} input[type=file]').files.length`),0,'Discard clears selected file'));
    await navigate(hash);await open();await choose();
    await evaluate('new Promise(resolve=>setTimeout(resolve,100))');
    await leave(hash,async()=>assert.equal(await evaluate(`document.querySelector('#${id} input[type=file]').value`),'','Same file can be selected again'));
  }

  await navigate('#presensi-guru');
  // Date first, then teacher: choosing the teacher loads that day once, without a button press.
  await fill('#presensi-guru form input','2026-12-01');await fill('#presensi-guru form select','g1');
  await until(()=>evaluate('!!document.querySelector(".teacher-checks")'),'teacher loaded for discard');
  await fill('.teacher-checks textarea','Local attendance draft');
  await leave('#presensi-guru',async()=>assert.equal(await evaluate('!!document.querySelector(".teacher-checks")'),false,'Discarded attendance closes until reload'));

  resetRoleCard('draft');await navigate('#rapor-semester');
  await until(()=>evaluate("!!document.querySelector('.report-students button[aria-label^=\"Buka rapor\"]:not(:disabled)')"),'card list for discard');
  await evaluate("document.activeElement?.blur()"); await evaluate("document.querySelector('.report-students button[aria-label^=\"Buka rapor\"]').click()"); await until(()=>evaluate("!!document.activeElement?.matches('#rapor-semester .annual-summary h3, #card-feedback')"),'card opened');
  await until(()=>evaluate('!!document.querySelector(".score-list input")'),'card for discard');
  const score=await evaluate('document.querySelector(".score-list input").value');
  await fill('.score-list input','13');
  await leave('#rapor-semester',async()=>assert.equal(await evaluate('document.querySelector(".score-list input").value'),score,'Report values restored'));
  await navigate('#rapor-semester');await evaluate('document.querySelector(".class-card-workspace").open=true');
  await fill('.class-card-workspace select','class-1');await fill('.class-card-workspace label:last-child select','period-1');
  await evaluate('document.querySelector(".class-card-workspace form").requestSubmit()');
  await until(()=>evaluate('!!document.querySelector(".report-matrix input") && document.querySelector(".class-card-workspace form button").textContent==="Muat ulang"'),'matrix for discard');
  const matrixScore=await evaluate('document.querySelector(".report-matrix input").value');
  await fill('.report-matrix input','14');
  await leave('#rapor-semester',async()=>assert.equal(await evaluate('document.querySelector(".report-matrix input").value'),matrixScore,'Matrix values restored'));
}
