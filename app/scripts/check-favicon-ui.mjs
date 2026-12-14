// Inspect the browser's own favicon cache, not a page-level <img> preview.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { once } from 'node:events';
import { startChrome, stopChrome } from './chrome-startup.mjs';

const origin=process.env.LOGIN_TEST_URL || 'http://127.0.0.1:5174';
assert.ok(['localhost','127.0.0.1'].includes(new URL(origin).hostname));
const output=resolve(process.env.FAVICON_TEST_OUTPUT || '../.impeccable/favicon-browser');
await mkdir(output,{recursive:true});
async function until(check,description){for(let n=0;n<150;n++){if(await check())return;await new Promise(resolve=>setTimeout(resolve,100));}throw Error(`Timed out: ${description}`);}
const {chrome,port}=await startChrome();
const profile=chrome.spawnargs.find(arg=>arg.startsWith('--user-data-dir=')).slice('--user-data-dir='.length);
let socket;
try {
  const targets=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  socket=new WebSocket(targets.find(target=>target.type==='page').webSocketDebuggerUrl);
  await new Promise(resolve=>socket.onopen=resolve);
  let id=0,oldIconRequests=0;const pending=new Map(),requestUrls=new Map(),loaded=new Set();
  const send=(method,params={})=>new Promise((resolve,reject)=>{const key=++id;pending.set(key,{resolve,reject});socket.send(JSON.stringify({id:key,method,params}));});
  socket.onmessage=async({data})=>{const event=JSON.parse(data);if(event.id){const task=pending.get(event.id);pending.delete(event.id);event.error?task.reject(Error(event.error.message)):task.resolve(event.result);}else if(event.method==='Network.requestWillBeSent'){requestUrls.set(event.params.requestId,event.params.request.url);}else if(event.method==='Network.loadingFinished'){loaded.add(requestUrls.get(event.params.requestId));}else if(event.method==='Fetch.requestPaused'){oldIconRequests++;await send('Fetch.fulfillRequest',{requestId:event.params.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'image/svg+xml'},{name:'Cache-Control',value:'max-age=86400'}],body:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="orange"/></svg>').toString('base64')});}};
  const evaluate=async expression=>(await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true})).result?.value;
  await send('Page.enable');
  await send('Network.enable');
  await send('Fetch.enable',{patterns:[{urlPattern:`${origin}/previous-test-favicon.svg`}]});
  await send('Page.navigate',{url:`${origin}/login`});
  let icon;
  await until(async()=>{icon=await evaluate('document.querySelector("link[rel=icon]")?.href');return !!icon;},'favicon declaration');
  assert.ok(icon,'Page declares favicon');
  await evaluate(`document.querySelector('link[rel=icon]').href=${JSON.stringify(`${origin}/previous-test-favicon.svg`)}`);
  await until(()=>oldIconRequests && loaded.has(`${origin}/previous-test-favicon.svg`),'previous browser favicon downloaded');
  assert.ok(oldIconRequests,'Browser requests the previous cached favicon fixture');
  loaded.delete(icon);
  await send('Page.reload',{ignoreCache:false});
  await until(()=>loaded.has(icon),'RJI browser favicon downloaded after reload');
  assert.equal(await evaluate('document.querySelector("link[rel=icon]")?.href'),icon,'Reload restores the production favicon declaration');
  // Favicon decoding runs in the browser process; disk changes flush on shutdown.
  // Allow decoding to settle, then assert the actual persisted selection below.
  await new Promise(resolve=>setTimeout(resolve,3000));
  const exited=once(chrome,'exit');
  await send('Browser.close');await exited;
  const db=new DatabaseSync(join(profile,'Default','Favicons'),{readOnly:true});
  const rows=db.prepare('SELECT m.page_url,f.url,b.width,b.height,b.image_data FROM icon_mapping m JOIN favicons f ON f.id=m.icon_id JOIN favicon_bitmaps b ON b.icon_id=f.id WHERE m.page_url=?').all(`${origin}/login`);
  db.close();
  assert.ok(rows.length,'Browser must select and cache a tab favicon');
  assert.ok(rows.every(row=>row.url===icon),'Browser cache uses current RJI asset');
  for(const row of rows){assert.ok(row.image_data.length>0);await writeFile(join(output,`selected-${row.width}.png`),row.image_data);}
  await writeFile(join(output,'selection.json'),JSON.stringify(rows.map(({image_data,...row})=>row),null,2));
  console.log('PASS: browser replaced the previous icon with RJI and persisted its tab favicon bitmap after reload.',rows.map(row=>`${row.width}x${row.height}`).join(', '));
} finally {socket?.close();await stopChrome(chrome);}
