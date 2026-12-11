import assert from 'node:assert/strict';
import { workspaceFixture } from './workspace-ui-scenarios.mjs';

export async function checkHeader({role,evaluate,until,viewport,screenshot,key,setAuto,login}) {
  setAuto(false);
  const click=selector=>evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const open=async()=>{
    await evaluate('document.querySelector(".topbar .outline").focus();document.querySelector(".topbar .outline").click()');
    await until(()=>evaluate('!!document.querySelector(".confirmation-dialog[open]")'),'logout dialog open');
  };
  const closed=()=>until(()=>evaluate('!document.querySelector(".confirmation-dialog[open]")'),'dialog closed');
  // A clean workspace must also retain the dialog on cross-route Back while pending.
  await login();
  await evaluate(`window.__logoutFetch=window.fetch; window.__logoutPops=0;
    window.addEventListener('popstate',()=>window.__logoutPops++);
    window.fetch=(url,options)=>String(url)==='/api/auth/sign-out'
      ? new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true}))
      : window.__logoutFetch(url,options);`);
  await open(); await click('[data-confirm]');
  await until(()=>evaluate('document.querySelector(".confirmation-dialog [data-confirm]").disabled'),'hung logout pending');
  await evaluate('history.back()');
  await until(()=>evaluate('window.__logoutPops>=2'),'cross-route Back rollback during logout');
  assert.equal(await evaluate('location.pathname==="/akses" && document.querySelector(".confirmation-dialog").open'),true,'Clean pending logout survives cross-route Back');
  // Exercise the real 15-second request deadline, without shortening production timers.
  await new Promise(resolve=>setTimeout(resolve,8000));
  await until(()=>evaluate('document.querySelector(".confirmation-dialog [role=alert]")?.textContent.includes("Status keluar belum dapat dipastikan")'),'logout timeout recovery');
  assert.equal(await evaluate('[...document.querySelectorAll(".confirmation-dialog button")].every(e=>!e.disabled)'),true,'Timeout restores cancel and retry');
  assert.equal(await evaluate('document.activeElement.hasAttribute("data-confirm")'),true,'Timeout focuses retry');
  await evaluate('window.fetch=window.__logoutFetch');
  await click('[data-cancel]'); await closed();
  if(role==='admin') {
    workspaceFixture.regularSecond=true; await login();
    await click('nav a[href="#santri-terakses"]');
    await until(()=>evaluate('location.hash==="#santri-terakses"'),'student edit view');
    const nis='#student-form .drawer-fields label:nth-child(2) input';
    const drawerOpen=()=>evaluate('document.querySelector("#student-form").closest("dialog").open');
    await click('#data-santri .records-filter button:last-child');
    await click('#data-santri button[aria-label="Ubah santri Santri Nonaktif"]');
    await until(drawerOpen,'regular NIS student drawer');
    assert.equal(await evaluate(`!!document.querySelector(${JSON.stringify(nis)})`),false,'Official NIS is not editable');
    await click('#student-form .drawer-close'); await until(async()=>!await drawerOpen(),'clean drawer closed');
    await click('#data-santri button[aria-label="Ubah santri Santri Uji"]');
    await until(()=>evaluate(`!!document.querySelector(${JSON.stringify(nis)})`),'temporary NIS field');
    await evaluate(`{const e=document.querySelector(${JSON.stringify(nis)});e.value="NIS-DRAF";e.dispatchEvent(new Event("input",{bubbles:true}));}`);
    await click('#student-form .drawer-close');
    await until(()=>evaluate('!!document.querySelector(".confirmation-dialog[open]")'),'student discard confirmation');
    await click('.confirmation-dialog [data-cancel]'); await closed();
    assert.equal(await evaluate(`document.querySelector(${JSON.stringify(nis)})?.value`),'NIS-DRAF','Cancel retains unsaved temporary NIS');
    await click('#student-form .drawer-close');
    await until(()=>evaluate('!!document.querySelector(".confirmation-dialog[open]")'),'student discard confirmation again');
    await click('.confirmation-dialog [data-confirm]'); await closed();
    await until(async()=>!await drawerOpen(),'discarded student drawer closed');
    workspaceFixture.regularSecond=false; await login();
  }
  for(const width of [1920,1366,768,390,320]) {
    await viewport(width,900); await evaluate('window.scrollTo(0,0)');
    const geometry=await evaluate('(()=>{const h=document.querySelector(".topbar").getBoundingClientRect(),b=document.querySelector(".brand").getBoundingClientRect();return {header:h.bottom,brand:b.bottom,height:h.height}})()');
    assert.equal(geometry.height,width>760?82:64,`${role} header height ${width}`);
    assert.ok(Math.abs(geometry.header-geometry.brand)<1,`${role} aligned brand ${width}`);
    await evaluate('window.scrollTo(0,600)');
    assert.equal(await evaluate('document.querySelector(".topbar").getBoundingClientRect().top'),0,'Header sticky');
    await open();
    assert.equal(await evaluate('document.activeElement.hasAttribute("data-cancel")'),true,'Safe initial focus');
    assert.equal(await evaluate('document.documentElement.style.overflow'),'hidden','Modal locks page scroll');
    assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'Modal fits viewport');
    await key('Tab'); assert.equal(await evaluate('document.activeElement.hasAttribute("data-confirm")'),true,'Confirm keyboard reachable');
    await key('Tab');
    assert.equal(await evaluate('document.querySelector(".confirmation-dialog").contains(document.activeElement)'),true,'Keyboard stays in dialog');
    await key('Tab','Tab',8); assert.equal(await evaluate('document.activeElement.hasAttribute("data-confirm")'),true,'Shift Tab wraps to final control');
    if(width===390) await screenshot(`${role}-logout-dialog-390.png`);
    await key('Escape'); await closed();
    assert.equal(await evaluate('document.activeElement===document.querySelector(".topbar .outline")'),true,'Focus returns to logout');
    assert.equal(await evaluate('document.documentElement.style.overflow'),'','Scroll restored');
  }
  await viewport(390,320); await open();
  assert.equal(await evaluate('(()=>{const r=document.querySelector(".confirmation-dialog").getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})()'),true,'Short viewport dialog reachable');
  await key('Escape'); await closed();

  await evaluate('document.documentElement.style.zoom="2"'); await viewport(683,450); await open();
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'Dialog reflows at 200% zoom');
  await key('Escape'); await closed(); await evaluate('document.documentElement.style.zoom=""');
  // Dirty logout has a single dialog; errors preserve the draft and allow retry.
  await viewport(390,844);
  await click('nav a[href="#kata-sandi"]');
  await until(()=>evaluate('location.hash==="#kata-sandi"'),'password view');
  assert.equal(await evaluate('document.querySelector("h1").getBoundingClientRect().top>=document.querySelector(".topbar").getBoundingClientRect().bottom'),true,'Heading not hidden under sticky header');
  await evaluate('{const e=document.querySelector("#password-change input");e.value="synthetic-unsaved";e.dispatchEvent(new Event("input",{bubbles:true}));}');
  await open(); assert.match(await evaluate('document.querySelector("#confirmation-description").textContent'),/belum disimpan/);
  await click('[data-cancel]'); await closed();
  assert.equal(await evaluate('document.querySelector("#password-change input").value'),'synthetic-unsaved','Cancel preserves draft');
  await open();
  workspaceFixture.path='/api/auth/sign-out'; workspaceFixture.calls=0; workspaceFixture.fail=true;
  let release; workspaceFixture.gate=new Promise(resolve=>release=resolve);
  await click('[data-confirm]'); await until(()=>workspaceFixture.calls===1,'logout pending');
  assert.equal(await evaluate('[...document.querySelectorAll(".confirmation-dialog button")].every(e=>e.disabled)'),true,'Pending prevents duplicate action');
  assert.match(await evaluate('document.querySelector(".confirmation-feedback").textContent'),/Sedang keluar/);
  assert.equal(await evaluate('document.activeElement===document.querySelector(".confirmation-dialog")'),true,'Pending focuses dialog');
  await key('Tab'); assert.equal(await evaluate('document.activeElement===document.querySelector(".confirmation-dialog")'),true,'Pending focus stays within dialog');
  await click('[data-confirm]'); assert.equal(workspaceFixture.calls,1,'One logout request');
  await key('Escape'); assert.equal(await evaluate('document.querySelector(".confirmation-dialog").open'),true,'Pending cannot dismiss');
  release(); workspaceFixture.gate=null;
  await until(()=>evaluate('document.querySelector(".confirmation-dialog [role=alert]")?.textContent.includes("Tidak dapat keluar")'),'logout error');
  assert.equal(await evaluate('document.querySelector("#password-change input").value'),'synthetic-unsaved','Failed logout preserves draft');
  assert.equal(await evaluate('document.activeElement.hasAttribute("data-confirm")'),true,'Failed request focuses retry');
  workspaceFixture.fail=false;
  await evaluate(`window.__logoutDocument=true; window.__logoutFetch=window.fetch;
    window.fetch=(url,options)=>String(url)==='/api/auth/sign-out' ? window.__logoutFetch(url,options) : Promise.reject(new Error('Simulated client route loading failure'));`);
  await click('[data-confirm]');
  await until(()=>evaluate('location.pathname==="/login" && !!document.querySelector(".login-submit")'),'successful logout destination');
  assert.equal(await evaluate('window.__logoutDocument===undefined'),true,'Logout replaces the document without client route loading');
  assert.equal(workspaceFixture.calls,2,'Retry sends exactly one additional request');
  assert.equal(await evaluate('document.documentElement.style.overflow'),'','Logout unlocks page');
  workspaceFixture.path=''; workspaceFixture.fail=false; workspaceFixture.gate=null;
  setAuto(true); await login();
}
