// What can be looked at from its back and seen through? (Session 3784; Michael, 27 Dec 2026: "We have a LOT of instances of
// meshes being invisible from one side.")
//
//   node tools/backs.mjs                        every region and room, from everywhere the jump-ins lead (an hour)
//   node tools/backs.mjs vale coast-inn         those zones
//   node tools/backs.mjs --jumps=coast-         the zones of the jump-ins whose ids begin so, from those jump-ins
//   node tools/backs.mjs --bodies               every worn, held and carried thing and every animal, turned in the hand
//   --spots=60    at most so many places stood at in a zone        --out=file.json   all it found, to read or compare
//   --base=tests/tmp/before/    another build, unpacked under this folder
//
// A face is drawn from its front. Where a solid is not closed (a sheet, a wall with no back, a lid with no underside) the eye
// can reach a face's back, nothing is drawn there, and one sees through. So the game is looked at with its own camera from
// places a player can stand (each jump-in, and whatever can be walked to from it), round and up and down, and everything is drawn
// by its own shader, from both sides, writing down whose face is nearest in each pixel and whether it is that face's back.
// A back that the game does not draw is a hole. It is told by the thing's name and by place: one place is a metre's cube.
import fs from 'node:fs';
import path from 'node:path';
import { open } from '../tests/lib/kit.mjs';

const arg = (k, d) => { const a = process.argv.find((s) => s.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const zones = process.argv.slice(2).filter((s) => !s.startsWith('--')), bodies = process.argv.includes('--bodies');
const spots = Number(arg('spots', 60)), starts = arg('jumps', ''), out = arg('out', ''), base = arg('base', '');

if (base) { fs.mkdirSync(path.join(base, 'tools'), { recursive: true }); fs.copyFileSync('tools/backs-page.js', path.join(base, 'tools', 'backs-page.js')); }
const game = await open({ width: 320, height: 200 }), page = game.page; page.setDefaultTimeout(0);
const all = {}; let looks = 0;
try {
  page.on('pageerror', (e) => console.log('  page error: ' + String(e.message).slice(0, 200)));
  await page.goto(game.url + base + '?jump=act-brynn');
  await page.waitForFunction(() => window.G && G.step && G.started, null, { timeout: 120000 });
  await page.evaluate(async (src) => { G.manual = G.testing = G.noDraw = true; G.hud.drawMini = () => {}; G.run(5, 1 / 30); window.BACKS = await import(src); }, '/' + base + 'tools/backs-page.js');
  if (bodies) {
    const r = await page.evaluate(() => BACKS.bodies()); for (const x of r) console.log(`${String(x.share).padStart(6)}%  ${x.what}  ${x.mesh}`); all.bodies = r;
  } else {
    const list = await page.evaluate(() => BACKS.zones());
    if (process.argv.includes('--list')) { for (const z of list) console.log(z.zone, z.ids.length); }
    const pick = list.filter((z) => (!zones.length || zones.includes(z.zone)) && (!starts || z.ids.some((i) => i.startsWith(starts))));
    for (const z of pick) {
      const t0 = Date.now(), ids = starts ? z.ids.filter((i) => i.startsWith(starts)) : z.ids; let r;
      try { r = await page.evaluate(([a, b, c]) => BACKS.walk(a, b, c), [z.zone, ids, spots]); } catch (e) { console.log(`${z.zone}: ${String(e.message || e).split('\n')[0]}`); break; }
      all[z.zone] = r; looks += r.looks;
      console.log(`${z.zone}: ${r.places} places in ${r.rows.length} things, ${r.share}% of what was seen, ${r.at} spots, ${r.looks} looks (${r.odd} px unread, the player behind a back in ${r.lost}), ${Math.round((Date.now() - t0) / 1000)} s`);
      for (const x of r.rows.slice(0, Number(arg('top', 12)))) console.log(`    ${String(x.places).padStart(5)} places ${String(x.px).padStart(7)} px  ${x.name}  e.g. ${x.eg.map((e) => e.at.join(',')).slice(0, 3).join('  ')}`);
      if (out) fs.writeFileSync(path.resolve(out), JSON.stringify(all));
    }
    const tot = Object.values(all).reduce((n, r) => n + r.places, 0); console.log(`in all: ${tot} places seen through, ${looks} looks`);
  }
  if (out) fs.writeFileSync(path.resolve(out), JSON.stringify(all));
} finally { await game.close(); }
process.exit(0);
