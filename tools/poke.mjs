// Where does the ground come through what is built on it? (Session 3885)
//
//   node tools/poke.mjs                        every region, worst first
//   node tools/poke.mjs coast --top=40         one of them, and how many lines of each kind
//   node tools/poke.mjs vale --only=barn       only the things whose name holds this
//   node tools/poke.mjs vale --at=-63,215,20   only what stands within 20 m of a place
//   --kinds=floor,wall   --pics=12 --out=tests/out/poke   the worst so many drawn at High from where they are seen
//   --json=file.json     all it found
//
// The land is a grid of 2 m triangles and what is built is drawn to the centimetre, so the two disagree. Five faults are counted:
//   floor  a face that looks up has the land a little over a part of it, bare all round: grass through a step
//   wall   a standing face is hidden by land that is 0.35 m or more lower a stride in front: a triangle leaning on it
//   foot   the lowest edge of a standing face has 0.15 to 0.8 m of air under it
//   twin   two faces of two colours lie in one plane, and flicker
//   grass  paving or a floor laid a hand over land where grass grows: the blades come up through it (Session 3887)
// m2 is how large the place is, `by` how far the land stands proud (or the air under it), `eye` a place a player could stand to see
// it, `near` how far it is from a road or a jump-in. What no such eye sees is only counted. A tool, not a suite: a rock bedded in a slope, a
// fence's low rail, a cart are all in its lists and are right; a person reads them.
import fs from 'node:fs';
import path from 'node:path';
import { open } from '../tests/lib/kit.mjs';

const arg = (k, d) => { const a = process.argv.find((s) => s.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const JUMP = { vale: 'hamlet', deepwood: 'deepwood', ironhaven: 'ironhaven', coast: 'coast', mark: 'mark' /* (its grey blocks only, till its pieces are built; Session 4008) */ };
const want = process.argv.slice(2).filter((s) => !s.startsWith('--')), list = want.length ? want : Object.keys(JUMP);
const top = Number(arg('top', 20)), pics = Number(arg('pics', 0)), kinds = arg('kinds', 'floor,wall,foot,twin,grass').split(','), out = arg('out', 'tests/out/poke'), at = arg('at', '');
const game = await open({ width: 640, height: 400 }), page = game.page, all = {}; page.setDefaultTimeout(0);
try {
  page.on('pageerror', (e) => console.log('  page error: ' + String(e.message).slice(0, 200)));
  for (const id of list) {
    const base = arg('base', '');   /* another build, unpacked under this folder */
    await page.goto(game.url + base + '?jump=' + (JUMP[id] || id)); await page.waitForFunction(() => window.G && G.step && G.started, null, { timeout: 120000 });
    await page.evaluate(async (src) => { G.manual = G.testing = G.noDraw = true; G.hud.drawMini = () => {}; G.run(40, 1 / 30); window.POKE = await import(src); }, '/tools/poke-page.js' + (base ? '?b=' + base : ''));
    const r = all[id] = await page.evaluate((o) => POKE.find(o), { only: arg('only', ''), at: at ? at.split(',').map(Number) : null });
    console.log(`${id}: ${r.tris.toLocaleString('en')} triangles of ${r.meshes} things, ${r.secs} s; seen by nobody: ${Object.entries(r.blind).map((e) => e.join(' ')).join(', ')}`);
    for (const k of kinds) { const L = r.rows.filter((o) => o.kind === k); console.log(`  ${k}: ${L.length} places, ${L.reduce((s, o) => s + o.m2, 0).toFixed(1)} m2`); for (const o of L.slice(0, top)) console.log(`    ${o.m2.toFixed(2).padStart(6)} m2  by ${o.by.toFixed(2)}  ${o.name}  at ${o.at.join(',')}  eye ${o.eye.join(',')}  near ${o.near}`); }
    if (pics) { await page.evaluate(() => G.setQuality(2)); fs.mkdirSync(out, { recursive: true }); for (const k of kinds) { let n = 0; for (const o of r.rows.filter((q) => q.kind === k).slice(0, pics)) fs.writeFileSync(path.join(out, `${id}-${k}-${String(n++).padStart(2, '0')}.jpg`), Buffer.from((await page.evaluate((q) => POKE.shoot(q), o)).split(',')[1], 'base64')); } }
  }
  if (arg('json', '')) fs.writeFileSync(path.resolve(arg('json')), JSON.stringify(all));
} finally { await game.close(); }
process.exit(0);
