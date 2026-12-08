// A basic check that the game still boots and its spine still works: a new game, a talk, a fight, the door, a save.
// Run from a folder that has Playwright installed (the repository root):  node next/tools/smoke.mjs
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(process.cwd(), 'x.js'));
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.error('Playwright was not found from ' + process.cwd() + ': run this from the repository root.'); process.exit(2); }

const PORT = 8791, URL = `http://localhost:${PORT}/`;
const server = spawn(process.execPath, [path.join(here, 'serve.mjs'), String(PORT)], { stdio: 'ignore' });
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log((ok ? 'ok   ' : 'FAIL ') + name + (detail ? '  — ' + detail : '')); };

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  await new Promise((r) => setTimeout(r, 600));
  await page.goto(URL);
  await page.waitForFunction(() => window.G && G.step && G.Panels && G.Panels.current === 'title', null, { timeout: 120000 });
  check('boots to the title', true);

  const start = await page.evaluate(() => { G.noDraw = true; G.quick(); G.noDraw = false; const p = G.player; return { started: G.started, hp: p.hp, folk: G.folk.length, foes: G.foes.length, errs: G.errs }; });
  check('a new game starts', start.started && start.hp === 100 && start.folk === 14 && start.foes >= 20, JSON.stringify(start));

  const talk = await page.evaluate(async () => {
    const { Talk } = await import('/src/game/quests.js'); G.noDraw = true;
    const f = G.folk.find((x) => x.id === 'bram'); G.go(f.pos.x - Math.sin(f.yaw) * 1.7, f.pos.z - Math.cos(f.yaw) * 1.7); G.run(12, 1 / 30);
    const prompt = G.prompt && G.prompt.label; G.tap('interact'); G.run(6, 1 / 30);
    const id = Talk.id, n = Talk.opts.length; Talk.pick(2); G.run(4, 1 / 30); Talk.pick(0); G.run(4, 1 / 30); Talk.close(); G.run(20, 1 / 30);
    return { prompt, id, n, quest: G.S.c.quests.first_blood };
  });
  check('Bram talks and gives First Blood', talk.prompt === 'Talk to Bram' && talk.id === 'bram' && talk.quest && talk.quest.s === 10, JSON.stringify(talk));

  const wolf = await page.evaluate(() => { const f = G.foes.find((x) => x.id === 'road:0'); G.go(f.pos.x + 3, f.pos.z + 3, 0); G.run(10, 1 / 60); return G.bot('road:0', 60); });
  check('a wolf can be fought and killed', wolf.foeDead && !wolf.pDead, JSON.stringify(wolf));

  const hall = await page.evaluate(() => {
    G.noDraw = true; const p = G.player; p.hp = p.hpMax;
    G.run(60, 1 / 30); G.go(60, -462, 0); G.run(30, 1 / 30); const prompt = G.prompt && G.prompt.label; G.tap('interact'); G.run(120, 1 / 30);
    const zone = G.zone, f = G.foes.find((x) => x.id === 'hall:0'); G.go(f.pos.x, f.pos.z + 6, 0); G.run(60, 1 / 60);
    const r = G.bot('hall:0', 60, 0.8);
    return { prompt, zone, dead: r.foeDead, n: G.S.c.quests.first_blood.n };
  });
  check('the North Door opens on the nave, and the dead count', hall.zone === 'gate' && hall.dead && hall.n === 1, JSON.stringify(hall));

  await page.evaluate(() => { G.Save.write(); });
  await page.reload();
  await page.waitForFunction(() => window.G && G.step && G.Panels && G.Panels.current === 'title', null, { timeout: 120000 });
  const cont = await page.evaluate(() => {
    G.manual = true; G.testing = true; G.noDraw = true;
    const b = [...document.querySelectorAll('.pn-link')].find((x) => x.textContent === 'Continue'); if (!b || b.hidden) return { button: false };
    b.click(); G.run(90, 1 / 30);
    return { button: true, started: G.started, zone: G.zone, n: G.S.c.quests.first_blood && G.S.c.quests.first_blood.n, errs: G.errs };
  });
  check('a save is taken up again where it was left', cont.button && cont.started && cont.zone === 'gate' && cont.n === 1, JSON.stringify(cont));

  const errs = await page.evaluate(() => G.errs);
  check('nothing was thrown', errs.length === 0 && start.errs.length === 0, errs.concat(start.errs).join(' | ').slice(0, 400));
} catch (e) {
  check('the run finished', false, String(e && e.message || e).slice(0, 400));
} finally {
  await browser.close(); server.kill();
}
const bad = results.filter((r) => !r).length;
console.log(bad ? `${bad} of ${results.length} failed` : `all ${results.length} passed`);
process.exit(bad ? 1 : 0);
