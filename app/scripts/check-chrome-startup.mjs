import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { waitForChrome } from './chrome-startup.mjs';

async function withProcess(command, args, check) {
  const profile = await mkdtemp(join(tmpdir(), 'tpq-chrome-test-'));
  const child = spawn(command, args(profile), { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
  try { await check(child, profile); }
  finally { child.kill(); await rm(profile, { recursive:true, force:true }); }
}

test('reports early Chrome failure and its stderr instead of generic timeout', async () => {
  await withProcess(process.execPath, () => ['-e', "process.stderr.write('No usable sandbox!');process.exitCode=1"], async (child, profile) => {
    await assert.rejects(waitForChrome(child, profile, 3000), /Chrome exited before startup.*\nChrome stderr:\nNo usable sandbox!/);
  });
});

test('reports an executable that cannot be spawned', async () => {
  await withProcess(join(tmpdir(), 'tpq-missing-chrome-executable'), () => [], async (child, profile) => {
    await assert.rejects(waitForChrome(child, profile, 3000), /Chrome could not start:.*ENOENT/);
  });
});

test('times out with diagnostics when process stays alive without a port', async () => {
  await withProcess(process.execPath, () => ['-e', "process.stderr.write('startup stalled');setInterval(()=>{},1000)"], async (child, profile) => {
    await assert.rejects(waitForChrome(child, profile, 1000), /Timed out: Chrome startup.*\nChrome stderr:\nstartup stalled/);
  });
});

test('waits for the DevTools port from a running process', async () => {
  await withProcess(process.execPath, profile => ['-e', "require('node:fs').writeFileSync(process.argv[1], '9222\\n/devtools/browser/test');setInterval(()=>{},1000)", join(profile,'DevToolsActivePort')], async (child, profile) => {
    assert.equal(await waitForChrome(child, profile, 3000), '9222');
  });
});

test('waits when Windows temporarily locks the DevTools port file', {skip:process.platform!=='win32'}, async () => {
  await withProcess('powershell.exe', profile => ['-NoProfile','-Command', `$file=[IO.File]::Open('${join(profile,'DevToolsActivePort').replaceAll("'","''")}',[IO.FileMode]::Create,[IO.FileAccess]::Write,[IO.FileShare]::None);$bytes=[Text.Encoding]::UTF8.GetBytes("9222");$file.Write($bytes,0,$bytes.Length);[Console]::Error.WriteLine('locked');Start-Sleep -Milliseconds 600;$file.Dispose();Start-Sleep -Seconds 60`], async (child, profile) => {
    await new Promise(resolve=>child.stderr.once('data',resolve));
    try { assert.equal(await waitForChrome(child, profile, 3000),'9222'); }
    finally { await new Promise(resolve=>setTimeout(resolve,700)); }
  });
});
