import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export async function waitForChrome(chrome, profile, timeoutMs = 30_000) {
  let stderr = '', failure;
  const onData = data => { stderr = (stderr + data.toString()).slice(-8192); };
  const onError = error => { failure = `Chrome could not start: ${error.message}`; };
  const onExit = (code, signal) => { failure = `Chrome exited before startup (code ${code}, signal ${signal ?? 'none'})`; };
  chrome.stderr.on('data', onData);
  chrome.on('error', onError);
  chrome.on('exit', onExit);
  try {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (failure) throw Error(failure);
      try {
        const port = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0].trim();
        if (/^\d+$/.test(port) && Number(port) > 0 && Number(port) <= 65535) return port;
      } catch (error) { if (!['ENOENT', 'EBUSY'].includes(error.code)) throw error; }
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw Error(`Timed out: Chrome startup after ${timeoutMs}ms`);
  } catch (error) {
    throw Error(`${error.message}\nChrome stderr:\n${stderr.trim() || '(no stderr)'}`);
  } finally {
    chrome.stderr.off('data', onData);
    chrome.stderr.resume();
    chrome.off('error', onError);
    chrome.off('exit', onExit);
  }
}

export async function startChrome() {
  const profile = await mkdtemp(join(tmpdir(), 'tpq-ui-chrome-'));
  const executable = process.env.CHROME_PATH || (process.platform === 'win32'
    ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : 'google-chrome');
  const args = ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--disable-dev-shm-usage'];
  // Only the isolated GitHub Linux UI job opts out of Chrome's OS sandbox.
  if (process.env.CHROME_NO_SANDBOX === '1') {
    if (process.platform !== 'linux' || process.env.GITHUB_ACTIONS !== 'true') throw Error('CHROME_NO_SANDBOX is restricted to the GitHub Actions Linux UI job.');
    args.push('--no-sandbox');
  }
  const chrome = spawn(executable, [...args, 'about:blank'], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
  try {
    const port = await waitForChrome(chrome, profile);
    return { chrome, port };
  } catch (error) {
    await stopChrome(chrome);
    throw error;
  }
}

// Every run stops Chrome through this so its temporary profile never outlives the run.
// Windows keeps profile files locked until Chrome has exited, so wait for exit and retry the removal.
export async function stopChrome(chrome) {
  if (!chrome) return;
  const profile = chrome.spawnargs.find(arg => arg.startsWith('--user-data-dir='))?.slice('--user-data-dir='.length);
  if (chrome.pid !== undefined && chrome.exitCode === null && chrome.signalCode === null) {
    let timer;
    const exited = new Promise(resolve => { chrome.once('exit', resolve); timer = setTimeout(resolve, 5000); });
    chrome.kill();
    await exited;
    clearTimeout(timer);
  }
  // A failed cleanup must not hide the test result, so it only warns.
  if (profile) await rm(profile, { recursive: true, force: true, maxRetries: 20, retryDelay: 200 })
    .catch(error => console.warn(`Chrome profile not removed: ${profile} (${error.message})`));
}
