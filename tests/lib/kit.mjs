// The test kit. A suite is tests/<name>.test.mjs: a script that opens the game, makes its checks and exits 0 when all passed.
//
//   import { open, suite } from './lib/kit.mjs';
//   const t = suite('smoke'), game = await open();
//   try { await game.title(); t.check('boots to the title', true); … } catch (e) { t.fail(e); } finally { await game.close(); }
//   t.done();
//
// open() serves the repository root on a free port and loads it in headless Chromium on software GL. The scene runs at a few
// frames a second there, so a suite drives time itself: G.quick() starts a game with the loop in the suite's hands, and
// G.run(frames, dt) steps it. Basic tests, not bulletproof ones (Michael, 20 Oct 2026): a suite is for something that would
// hurt to lose unnoticed.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { serve, root } from '../../tools/serve.mjs';

// the Chromium a cloud container ships, for when the download is blocked there (scripts/cloud-setup.sh)
const PREINSTALLED = '/opt/pw-browsers/chromium';

// Playwright from the repository's own node_modules, or from the folder the suite was started in (a worktree without an
// install of its own borrows a neighbour's that way)
function playwright() {
  for (const base of [root, process.cwd()]) {
    try { return createRequire(path.join(base, 'x.js'))('playwright'); } catch (e) { /* try the next */ }
  }
  console.error('Playwright was not found: run npm install in the repository root.'); process.exit(2);
}

export async function open({ width = 960, height = 600 } = {}) {
  const { chromium } = playwright();
  // by number, not by name: the server listens on 127.0.0.1 only, and a runner may resolve localhost to ::1 first
  const server = await serve(0), url = `http://127.0.0.1:${server.address().port}/`;
  // software GL through ANGLE: the form the Linux runners' headless Chromium takes (the old game's harness ran every suite on it in CI)
  const launch = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] };
  if (process.env.CHROME) launch.executablePath = process.env.CHROME;
  else if (!fs.existsSync(chromium.executablePath()) && fs.existsSync(PREINSTALLED)) launch.executablePath = PREINSTALLED;
  const browser = await chromium.launch(launch);
  const page = await browser.newPage({ viewport: { width, height } });
  // the title is up: the world is built and the first frame drawn
  const title = () => page.waitForFunction(() => window.G && G.step && G.Panels && G.Panels.current === 'title', null, { timeout: 120000 });
  await page.goto(url);
  return {
    page, url, title,
    reload: async () => { await page.reload(); await title(); },
    close: async () => { await browser.close(); server.close(); },
  };
}

export function suite(name) {
  const results = [];
  const check = (what, ok, detail = '') => { results.push(!!ok); console.log((ok ? 'ok   ' : 'FAIL ') + what + (detail ? '  — ' + detail : '')); return !!ok; };
  return {
    check,
    fail: (e) => check('the run finished', false, String((e && e.message) || e).slice(0, 400)),
    done: () => {
      const bad = results.filter((r) => !r).length;
      console.log(bad ? `${name}: ${bad} of ${results.length} failed` : `${name}: all ${results.length} passed`);
      process.exit(bad || !results.length ? 1 : 0);
    },
  };
}
