import assert from 'node:assert/strict';
import { workspaceFixture, advanceTeacherVersion } from './workspace-ui-scenarios.mjs';

export async function checkFeedback({evaluate,until,viewport,screenshot,setAuto,setAccept}) {
  const click = selector => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const fill = (selector,value) => evaluate(`{const e=document.querySelector(${JSON.stringify(selector)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}`);
  const navigate = async hash => { await click(`nav a[href="${hash}"]`); await until(()=>evaluate(`location.hash===${JSON.stringify(hash)}`),'feedback navigation'); };
  const submit = id => evaluate(`document.querySelector('#${id}').requestSubmit()`);
  await navigate('#kelas');
  const drawerOpen=id=>evaluate(`document.querySelector("#${id}").closest("dialog").open`);
  await click('section[aria-labelledby=class-list-title] .records-add');
  await until(()=>drawerOpen('class-form'),'class drawer open');
  await fill('#class-form input','Kelas Dipertahankan');
  workspaceFixture.path='/api/classes'; workspaceFixture.fail=true;
  for(const [status,copy] of [[401,'Sesi Anda berakhir'],[403,'Jika tetap ditolak'],[409,'Muat ulang data terbaru']]) {
    workspaceFixture.status=status;
    await submit('class-form');
    await until(()=>evaluate(`document.querySelector('#class-form-error')?.textContent.includes(${JSON.stringify(copy)})`),`classified error ${status}`);
    assert.equal(await evaluate('document.querySelector("#class-form input").value'),'Kelas Dipertahankan','Failure preserves input');
  }
  assert.equal(await evaluate("!!document.querySelector('a[href=\"/login\"][target=_blank]')"),true,'Reauthentication keeps original draft tab');
  workspaceFixture.status=503; workspaceFixture.failMethod='GET';
  const before=workspaceFixture.requests.filter(r=>r.path==='/api/classes'&&r.method==='POST').length;
  await submit('class-form');
  await until(()=>evaluate('document.querySelector("section[aria-labelledby=class-list-title] .records-feedback").textContent.includes("belum dapat dimuat ulang")'),'saved but refresh failed');
  assert.equal(await evaluate('document.querySelector("section[aria-labelledby=class-list-title] .records-feedback").getAttribute("role")'),'status','Successful save is not an error');
  assert.match(await evaluate('document.querySelector("section[aria-labelledby=class-list-title] .records-feedback").textContent'),/Kelas Dipertahankan.*berhasil dibuat/);
  assert.equal(await drawerOpen('class-form'),false,'Saved form closes even when the list cannot refresh');
  assert.equal(workspaceFixture.requests.filter(r=>r.path==='/api/classes'&&r.method==='POST').length,before+1,'Refresh never repeats mutation');
  assert.equal(await evaluate("!!document.querySelector('a[href=\"/login\"][target=_blank]')"),false,'Session warning clears after authenticated recovery');
  workspaceFixture.fail=false; workspaceFixture.failMethod=''; workspaceFixture.status=0; workspaceFixture.path='';

  await navigate('#akun-akses');
  await click('#akun-akses button[aria-label="Atur ulang kata sandi Guru Uji"]');
  await until(()=>drawerOpen('account-form'),'password drawer open');
  await fill('#account-form input[type=password]','synthetic-secret-123');
  const calls=workspaceFixture.requests.length;
  setAuto(false); await submit('account-form');
  await until(()=>evaluate('!!document.querySelector(".confirmation-dialog[open]")'),'reset confirmation');
  const dialog=await evaluate('document.querySelector(".confirmation-dialog").textContent');
  assert.match(dialog,/Guru Uji/); assert.match(dialog,/sesi/); assert.ok(!dialog.includes('synthetic-secret'));
  await click('.confirmation-dialog [data-cancel]');
  assert.equal(workspaceFixture.requests.length,calls,'Cancelling sends no API request');
  assert.equal(await evaluate('document.querySelector("#account-form input[type=password]").value'),'synthetic-secret-123');
  setAuto(true); setAccept(true); await click('#account-form .drawer-close');
  await until(async()=>!await drawerOpen('account-form'),'password drawer discarded'); setAccept(false);

  await navigate('#pembelajaran');
  await fill('#pembelajaran > label select','class-1');
  await until(()=>evaluate('!!document.querySelector("#pembelajaran .lesson-list button:not(:disabled)")'),'lesson for validation');
  await evaluate(`{const e=document.querySelector('#pembelajaran .lesson-list button:not(:disabled)');e.click();}`);
  await until(()=>evaluate('!!document.querySelector("#lesson-s1-attendance")'),'lesson entry');
  await evaluate(`Array.from(document.querySelectorAll('#pembelajaran button')).find(e=>e.textContent==='Kirim pertemuan').click()`);
  await until(()=>evaluate('document.activeElement.id==="lesson-s1-attendance"'),'first invalid field focus');
  assert.equal(await evaluate('document.querySelector("#lesson-s1-attendance").getAttribute("aria-invalid")'),'true');
  // The row names the student; the inline error says only what is wrong, the summary keeps the full context.
  assert.equal(await evaluate('document.querySelector("#lesson-s1-attendance-error").textContent'),'Wajib diisi.');
  assert.match(await evaluate('document.querySelector("#pembelajaran .validation-summary").textContent'),/Santri Uji: Kehadiran: wajib diisi/);
  await viewport(390,844); await screenshot('feedback-validation-mobile.png');
  // Choosing a state inside the radio group clears the group's error.
  await evaluate('document.querySelector("#lesson-s1-attendance input[value=Izin]").click()');
  await until(()=>evaluate('document.querySelector("#lesson-s1-attendance").getAttribute("aria-invalid")==="false"'),'attendance error cleared');
  assert.equal(await evaluate('!!document.querySelector("#lesson-s1-attendance-error")'),false,'Attendance error message removed');
  await evaluate(`Array.from(document.querySelectorAll('#pembelajaran button')).find(e=>e.textContent==='Simpan draf').click()`);
  await until(()=>evaluate('document.querySelector("#lesson-feedback")?.textContent.includes("Draf tersimpan")'),'partial draft allowed');
  await navigate('#rapor-semester');
  await until(()=>evaluate("!!document.querySelector('.report-students button[aria-label^=\"Buka rapor\"]:not(:disabled)')"),'card list validation');
  await evaluate("document.activeElement?.blur()"); await evaluate("document.querySelector('.report-students button[aria-label^=\"Buka rapor\"]').click()"); await until(()=>evaluate("!!document.activeElement?.matches('#rapor-semester .annual-summary h3, #card-feedback')"),'card opened');
  await until(()=>evaluate('!!document.querySelector(".score-list input")'),'card validation');
  await fill('.score-list input','101');
  await evaluate(`Array.from(document.querySelectorAll('#rapor-semester .annual-summary button')).find(e=>e.textContent==='Simpan draf').click()`);
  await until(()=>evaluate('document.querySelector(".score-list input").getAttribute("aria-invalid")==="true"'),'score range');
  await fill('.score-list input','80');
  await evaluate(`Array.from(document.querySelectorAll('#rapor-semester .annual-summary button')).find(e=>e.textContent==='Simpan draf').click()`);
  await until(()=>evaluate('document.querySelector("#card-feedback")?.textContent.includes("Draf rapor tersimpan")'),'score recovery');
  await navigate('#presensi-guru');
  await fill('#presensi-guru form input','2026-12-01'); await fill('#presensi-guru form select','g1');
  await until(()=>evaluate('!!document.querySelector(".teacher-checks")'),'teacher for recap retry');
  workspaceFixture.path='/api/teacher-attendance'; workspaceFixture.fail=true; workspaceFixture.failMethod='GET';
  await fill('.teacher-checks textarea','Catatan tersimpan');
  await click('#presensi-guru > .form-actions button');
  await until(()=>evaluate('!!document.querySelector("#presensi-guru .warning")'),'teacher saved recap failure');
  const version=workspaceFixture.requests.filter(r=>r.path==='/api/teacher-attendance'&&r.method==='PUT').at(-1).input.version+1;
  advanceTeacherVersion(); workspaceFixture.fail=false; workspaceFixture.enforceTeacherVersion=true;
  await fill('.teacher-checks textarea','Draft lokal berikutnya');
  await click('#presensi-guru .warning button');
  await until(()=>evaluate('!document.querySelector("#presensi-guru .warning")'),'recap refreshed');
  assert.equal(await evaluate('document.querySelector(".teacher-checks textarea").value'),'Draft lokal berikutnya');
  await click('#presensi-guru > .form-actions button');
  await until(()=>evaluate('document.querySelector("#teacher-feedback")?.textContent.includes("Data telah berubah")'),'concurrent version remains protected');
  assert.equal(workspaceFixture.requests.filter(r=>r.path==='/api/teacher-attendance'&&r.method==='PUT').at(-1).input.version,version,'Recap never advances draft version');
  setAccept(true); await evaluate('document.querySelector("#presensi-guru form").requestSubmit()'); setAccept(false);
  await until(()=>evaluate('document.querySelector(".teacher-checks textarea").value==="Perubahan admin lain"'),'confirmed reload replaces draft atomically');
  workspaceFixture.enforceTeacherVersion=false; workspaceFixture.path=''; workspaceFixture.failMethod='';
  await navigate('#laporan-kelas');
  await fill('#laporan-kelas form select','class-1'); await fill('#laporan-kelas form input','2026-12-01');
  await evaluate('document.querySelector("#laporan-kelas form").requestSubmit()');
  await until(()=>evaluate('!!document.querySelector("#laporan-kelas .download-control") && !!document.querySelector("#laporan-kelas .report-exports a[target]")?.getAttribute("href").includes("date=2026-12-01")'),'download action');
  // Exports sit in one Unduh menu: CSV, Excel and the print page.
  await click('#class-report-export-toggle');
  await until(()=>evaluate('!document.querySelector("#class-report-export-menu").hidden'),'export menu opens');
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#class-report-export-menu a")].map(a=>a.textContent.trim())'),['Unduh CSV','Unduh Excel','Cetak / simpan PDF'],'Export menu items');
  assert.equal(await evaluate('document.activeElement?.textContent.trim()'),'Unduh CSV','Export menu focuses its first item');
  await screenshot('feedback-export-menu.png');
  workspaceFixture.downloadFailure=true;
  await click('#class-report-export-menu a');
  await until(()=>evaluate('document.querySelector("#class-report-export-menu").hidden'),'export menu closes after choosing');
  await until(()=>evaluate('!!document.querySelector(".download-feedback[role=alert]")'),'download inline failure');
  assert.equal(await evaluate('location.hash'),'#laporan-kelas','Download failure stays on original page');
  workspaceFixture.downloadFailure=false;
  await click('#laporan-kelas .download-retry');
  await until(()=>evaluate('document.querySelector(".download-feedback")?.textContent.includes("Unduhan dimulai")'),'download retry');
  await viewport(1366,900); await screenshot('feedback-download-desktop.png');
  await navigate('#ringkasan');
  for (const [status,title] of [[403,'Akses tidak tersedia'],[500,'Halaman belum dapat dimuat'],[404,'Halaman tidak ditemukan']]) {
    workspaceFixture.pageErrorStatus=status;
    await evaluate(`{const a=document.createElement('a');a.href=${JSON.stringify('/rapor/card-1')};document.body.append(a);a.click();}`);
    await until(()=>evaluate(`document.querySelector('.error-page h1')?.textContent===${JSON.stringify(title)}`),`error page ${status}`);
    await viewport(390,844);
    assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,`error ${status} fits mobile`);
    await screenshot(`feedback-error-${status}.png`);
    workspaceFixture.pageErrorStatus=0;
    await click('.error-page a');
    await until(()=>evaluate("!!document.querySelector('nav a[href=\"#ringkasan\"]')"),'error page recovery');
  }
  await until(()=>evaluate('!!document.querySelector(".dashboard-result") && !document.querySelector(".dashboard-loading")'),'error recovery data ready');
}
