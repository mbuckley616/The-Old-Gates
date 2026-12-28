// Does the player's own body fill the picture? (Session 3923; the critic, 28 Dec 2026: "two more places put the player's back across a third of the frame.")
//
//   node tools/ownback.mjs                      every jump-in (long: use --part)
//   node tools/ownback.mjs gate2-in ship-       those whose ids begin so
//   node tools/ownback.mjs --part=1/3           a third of them; run the parts side by side
//   --worst=30   how many to print     --json=<file>   every measure, to compare two builds
//
// At each jump-in, and a second's walk forward and to the left of it, the view is turned eight ways, tipped up, level and tipped down. Wherever the
// eye has under 2.4 m, the share of the picture that is your body is counted from its own pixels: `whole` were nothing let through, `drawn` as
// it is. A row is the worst view of a jump-in. Not a suite: it checks nothing and never runs in CI.
import fs from 'node:fs';
import { open } from '../tests/lib/kit.mjs';

const arg = (k, d) => { const a = process.argv.find((s) => s.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const pre = process.argv.slice(2).filter((a) => !a.startsWith('--')), [part, parts] = arg('part', '1/1').split('/').map(Number);
const game = await open({ width: 640, height: 360 }), page = game.page, all = [], odd = []; let places = 0, views = 0, tight = 0; page.setDefaultNavigationTimeout(120000);
try {
  await game.title(); await page.goto(game.url + '?jump=act-brynn'); await page.waitForFunction(() => window.G && G.step && G.started && G.jumps.length > 500, null, { timeout: 120000 });
  await page.evaluate(() => { G.manual = G.testing = G.noDraw = true; G.hud.drawMini = () => {}; });
  const ids = await page.evaluate(async () => { const { JUMPS } = await import('/src/game/jumps.js'); return G.jumps.map((id) => [id, JUMPS[id].zone || 'vale']).sort((a, b) => (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0)).map((r) => r[0]); });
  const mine = pre.length ? ids.filter((id) => pre.some((s) => id.startsWith(s))) : ids.slice(Math.floor(ids.length * (part - 1) / parts), Math.floor(ids.length * part / parts));
  for (const id of mine) {
    let r; try { r = await page.evaluate(async (i) => { const M = await import('/tools/ownback-page.js'); return M.visit(i); }, id); } catch (e) { r = { id, err: String(e.message || e).split('\n')[0].slice(0, 160) }; }
    if (r.err) { odd.push(`${id}: ${r.err}`); continue; } places++; views += r.views; tight += r.tight; all.push(...r.out);
  }
} finally { await game.close(); }
if (arg('json', '')) fs.writeFileSync(arg('json'), JSON.stringify({ places, views, tight, all }));
const best = new Map(); for (const v of all) if (!best.has(v.id) || best.get(v.id).drawn < v.drawn) best.set(v.id, v);
const rows = [...best.values()].sort((a, b) => b.drawn - a.drawn), pc = (k) => (100 * k).toFixed(0).padStart(3) + '%', over = (k) => all.filter((v) => v.drawn > k).length;
console.log(`${places} jump-ins, ${views} views, ${tight} of them with the eye under 2.4 m; you are over a fifth of the picture in ${over(0.2)}, over a third in ${over(1 / 3)}`);
console.log('drawn whole   eye   arm  open  turn  tip   where');
for (const v of rows.slice(0, Number(arg('worst', 30)))) console.log(`${pc(v.drawn)}  ${pc(v.whole)}  ${v.eye.toFixed(2)}  ${v.arm.toFixed(2)}  ${(v.open ?? v.near / 1.3).toFixed(2)}  ${String(v.turn).padStart(4)}  ${v.pitch.toFixed(2).padStart(5)}  ${v.id} (${v.at})`);
for (const o of odd) console.log('  ' + o);
process.exit(0);
