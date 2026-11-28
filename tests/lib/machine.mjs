// Session 2770 (Michael, 28 Nov 2026): one test run at a time on this machine, and at low priority. Three local sessions each running
// suites on software GL pinned the CPU and dropped his voice chat mid-game; a lock and a lower priority keep the game and Discord first.
//
// holdMachine() is called by tests/run.mjs before its first suite and by boot() before Chromium starts:
// - The process (and so the Chromium it launches, which inherits it) drops to below-normal priority: anything the user is doing
//   takes the CPU first, and the suites only run slower when something else wants it.
// - It waits for a machine-wide lock, a file in the home folder, so a second run (another session, another worktree) waits until the
//   first finishes. tests/run.mjs takes it for the whole run and passes it to its suites (OG_TEST_LOCK = its pid); a suite started
//   by hand, or a check script that imports boot(), takes it for its own life. The holder touches the file every 20 s: a file
//   whose process is gone, or untouched for two minutes (a killed run), is taken over.
// Neither applies on CI (each runner is its own machine). OG_PARALLEL=1 skips the lock, never the priority.
import fs from 'fs';
import os from 'os';
import path from 'path';

export const LOCK = path.join(os.homedir(), '.old-gates-tests.lock');
const STALE_MS = 120000, BEAT_MS = 20000;
const onCI = () => !!(process.env.CI || process.env.GITHUB_ACTIONS);
let held = false;

function alive(pid) {
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; }
}

function readLock() {
  let st;
  try { st = fs.statSync(LOCK); } catch (e) { return null; }
  const age = Date.now() - st.mtimeMs;
  try { return { ...JSON.parse(fs.readFileSync(LOCK, 'utf8')), age }; } catch (e) { return { pid: 0, age }; }
}

export function lowerPriority() {
  try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch (e) {}
}

// Chromium raises its GPU process to above normal on Windows whatever it inherited, and on software GL that process does the drawing,
// most of a suite's CPU. lowerBrowser asks the browser for its processes (CDP SystemInfo.getProcessInfo) and drops every one to below
// normal, then again every 10 s (a GPU process that restarts comes back raised). Seen on this machine: the GPU process AboveNormal
// before, BelowNormal after; the rest inherit below normal from holdMachine.
export async function lowerBrowser(browser) {
  if (onCI()) return;
  let cdp;
  try { cdp = await browser.newBrowserCDPSession(); } catch (e) { return; }
  const low = os.constants.priority.PRIORITY_BELOW_NORMAL;
  const once = async () => {
    try { const { processInfo } = await cdp.send('SystemInfo.getProcessInfo');
      for (const p of processInfo) { try { if (os.getPriority(p.id) < low) os.setPriority(p.id, low); } catch (e) {} } } catch (e) {}
  };
  await once();
  const t = setInterval(once, 10000); t.unref();
  browser.on('disconnected', () => clearInterval(t));
}

export async function holdMachine() {
  if (onCI()) return;
  lowerPriority();
  if (held || process.env.OG_PARALLEL === '1') return;
  const parent = +process.env.OG_TEST_LOCK || 0;
  if (parent) { const l = readLock(); if (l && l.pid === parent && alive(parent)) { held = true; return; } }
  let told = false;
  for (;;) {
    try {
      const fd = fs.openSync(LOCK, 'wx');
      fs.writeSync(fd, JSON.stringify({ pid: process.pid, cwd: process.cwd(), since: new Date().toISOString() }));
      fs.closeSync(fd);
      break;
    } catch (e) {
      if (e.code !== 'EEXIST') return;
    }
    const l = readLock();
    if (!l) continue;
    if (!l.pid && l.age < 3000) { await new Promise(r => setTimeout(r, 500)); continue; }
    if (!l.pid || !alive(l.pid) || l.age > STALE_MS) {
      try { fs.unlinkSync(LOCK); } catch (e) {}
      continue;
    }
    if (!told) { told = true; console.log(`waiting: another test run holds the machine (pid ${l.pid}, ${l.cwd}, since ${l.since}); OG_PARALLEL=1 skips this`); }
    await new Promise(r => setTimeout(r, 3000));
  }
  held = true;
  process.env.OG_TEST_LOCK = String(process.pid);
  const beat = setInterval(() => { try { const t = new Date(); fs.utimesSync(LOCK, t, t); } catch (e) {} }, BEAT_MS);
  beat.unref();
  process.on('exit', () => { try { const l = JSON.parse(fs.readFileSync(LOCK, 'utf8')); if (l.pid === process.pid) fs.unlinkSync(LOCK); } catch (e) {} });
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(sig, () => process.exit(130));
}
