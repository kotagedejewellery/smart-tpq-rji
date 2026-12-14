import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { access, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startChrome, stopChrome, waitForChrome } from './chrome-startup.mjs';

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

test('stopChrome ends the process and removes its temporary profile', async () => {
  const profile = await mkdtemp(join(tmpdir(), 'tpq-ui-chrome-'));
  await writeFile(join(profile, 'DevToolsActivePort'), '9222');
  const child = spawn(process.execPath, ['-e', 'setInterval(()=>{},1000)', '--', `--user-data-dir=${profile}`], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
  try {
    await stopChrome(child);
    assert.ok(child.exitCode !== null || child.signalCode !== null, 'Process has exited');
    await assert.rejects(access(profile), { code: 'ENOENT' }, 'Profile folder removed');
  } finally { child.kill(); await rm(profile, { recursive:true, force:true }); }
});

test('a Chrome that cannot start leaves no temporary profile behind', async () => {
  const profiles = async () => new Set((await readdir(tmpdir())).filter(name => name.startsWith('tpq-ui-chrome-')));
  const before = await profiles(), previous = process.env.CHROME_PATH;
  process.env.CHROME_PATH = join(tmpdir(), 'tpq-missing-chrome-executable');
  try { await assert.rejects(startChrome(), /Chrome could not start:.*ENOENT/); }
  finally { if (previous === undefined) delete process.env.CHROME_PATH; else process.env.CHROME_PATH = previous; }
  assert.deepEqual([...await profiles()].filter(name => !before.has(name)), [], 'Failed start removed its profile');
});
