// The chase over Ironhaven's roofs, proved and written down (src/game/chase.js; Session 3652).
//
//   node tools/chase.mjs            the first four seconds twice (forward only; with a jump), then five chases, each followed by a body with no powers at all that is a little
//                                   worse than the one before (it stands still more often): which way the runner
//                                   took, whether it was caught, how long it took and how far ahead it got
//   node tools/chase.mjs --record   runs the route and its second way once each with that body and writes the rows
//                                   of `ROUTE` and `FORKS` in src/game/chase-route.js: run it when a roof, a prop
//                                   or a waypoint below has changed
//
// The runner goes where this body went, so whatever it does a player can do. The waypoints are the body's errand,
// not the runner's path: [x, z, 'n' for a stretch it must not jump on (a stair), how near counts as there].
// Not a suite: it checks nothing and never runs in CI.
import fs from 'node:fs';
import { open } from '../tests/lib/kit.mjs';

const WAY = [
  [-11.6, -292.4], [-11.6, -287.6, "n", 0.5], [-11.6, -280.0, "n", 0.5], [-11.9, -278.2, "n", 0.6], [-13.6, -275.4],
  [-13.65, -269.6], [-13.2, -260.57], [-13.9, -251.82], [-13.7, -242.97], [-13.55, -234.72], [-13.05, -227.32],
  [-13.25, -220.13], [-13, -212.9], [-13.45, -205.25], [-13.6, -197.32], [-13.15, -188.8], [-13.45, -181.1],
  [-13.6, -173.5], [-13.7, -164.6], [-13.55, -156.22], [-13.7, -147.85], [-13.1, -138.88], [-13.15, -130.8],
  [-13.15, -123.6], [-13.55, -116.75], [-13.35, -108.7], [-13.4, -104.6], [-13.4, -102.7], [-17.5, -102.7],
  [-18.6, -102.7], [-25, -102.7], [-31, -102.2], [-22, -99.5], [-8.8, -99.2], [12, -98.5],
  [30, -93], [46.6, -89.2], [45.6, -86.8, "n", 0.6], [40, -86.4, "n", 0.6], [34, -86.05, "n", 0.6], [29, -85.75, "n", 0.6],
  [26.3, -85.3, "n", 0.6], [24.2, -84.4, null, 0.6], [24, -82, null, 0.7], [36, -83, "n"], [44.2, -84, "n"], [46.4, -85, "n", 0.6],
  [48.8, -86.7, "n", 0.6], [53, -87, "n", 0.6], [58.6, -87.3, "n", 0.6], [60.4, -86.2, "n", 0.6], [63.5, -84.8, "n"], [61.3, -81.6, "n", 0.4],
];
/* the second way, from the stage's last deck: the gate's west stair and through the rooms over the gate */
const WEST = [
  [-25, -102.7], [-31.5, -102.2], [-38, -97], [-46.6, -89.2], [-45.6, -86.8, "n", 0.6], [-40, -86.4, "n", 0.6],
  [-34, -86.05, "n", 0.6], [-29, -85.75, "n", 0.6], [-26.3, -85.3, "n", 0.6], [-24.2, -84.4, null, 0.6], [-24.0, -82.0, null, 0.7], [-21.5, -81.4, "n", 0.6],
  [-14, -80.9, "n", 0.8], [-6.5, -80.4, "n", 0.6], [0, -80.2, "n", 0.8], [6.5, -80.4, "n", 0.6], [14, -80.9, "n", 0.8], [21.5, -81.4, "n", 0.6],
  [24, -82, "n", 0.8], [36, -83.0, "n"], [44.2, -84.0, "n"], [46.4, -85.0, "n", 0.6], [48.8, -86.7, "n", 0.6], [53, -87.0, "n", 0.6],
  [58.6, -87.3, "n", 0.6], [60.4, -86.2, "n", 0.6], [63.5, -84.8, "n"], [61.3, -81.6, "n", 0.4],
];
const FILE = new URL('../src/game/chase-route.js', import.meta.url);

const game = await open(), page = game.page;
setTimeout(() => { console.log('stopped: ten minutes, and no end'); process.exit(1); }, 600000).unref();
await page.evaluate(() => { G.manual = true; G.testing = true; G.noDraw = true; G.hud.drawMini = () => {}; });
/* the body: sprint held, steered at the next waypoint, a jump at a step up or at a gap with somewhere to land */
await page.evaluate(() => { window.Bot = {
  ground(x, z, y) { return G.Zones[G.zone].groundAt(x, z, y); },
  place(x, z) { const p = G.player; p.pos.set(x, this.ground(x, z, 1e9) + 0.02, z); p.vel.set(0, 0, 0); },
  run(way, o = {}) {
    const p = G.player, rec = [], log = [], dt = 1 / 60; let i = 0, t = 0, stuck = 0, last = [p.pos.x, p.pos.z], jumpCool = 0, minHp = p.hp;
    p.canLeap = false; G.S.c.glide = false; p.canSwift = false;
    G.hold('forward', true); G.hold('sprint', true);
    while (i < way.length && t < (o.max || 200)) {
      const w = way[i], dx = w[0] - p.pos.x, dz = w[1] - p.pos.z, d = Math.hypot(dx, dz), yaw = Math.atan2(-dx, -dz), ux = dx / (d || 1), uz = dz / (d || 1);
      if (d < (w[3] || 0.9)) { i++; continue; }
      G.cam.yaw = yaw;
      if (p.grounded && jumpCool <= 0 && p.mode === 'move') {
        const y = p.pos.y, g = (a) => this.ground(p.pos.x + ux * a, p.pos.z + uz * a, y + 3.2);
        const g1 = g(0.9); let jump = false;
        if (w[2] === 'j' && d < (w[4] || 1.2)) jump = true;
        else if (w[2] !== 'n') {
          if (g1 > y + 0.45 || g(0.6) > y + 0.45) jump = true;                       /* a step up */
          else if (g1 < y - 1.3) { for (let a = 1.6; a <= 4.6; a += 0.3) { const ga = this.ground(p.pos.x + ux * a, p.pos.z + uz * a, y + 2.6); if (ga > y - 1.4 && ga < y + 2.4) { jump = true; break; } } }   /* a gap with somewhere to land */
        }
        if (jump) { G.tap('jump'); jumpCool = 0.25; log.push('J' + t.toFixed(1) + '@' + p.pos.x.toFixed(0) + ',' + p.pos.z.toFixed(0)); }
      }
      jumpCool -= dt; G.run(1, dt); t += dt; minHp = Math.min(minHp, p.hp); if (o.each && o.each(t)) break;
      if (Math.round(t * 60) % 6 === 0) rec.push([+p.pos.x.toFixed(2), +p.pos.y.toFixed(2), +p.pos.z.toFixed(2), p.mode === 'mantle' ? 2 : p.grounded ? 0 : 1]);
      if (Math.round(t * 60) % 60 === 0) { const mv = Math.hypot(p.pos.x - last[0], p.pos.z - last[1]); last = [p.pos.x, p.pos.z]; if (mv < 0.6) { if (++stuck >= 2) break; } else stuck = 0; }
      if (p.dead) break;
    }
    G.hold('forward', false); G.hold('sprint', false);
    return { ok: i >= way.length, i, t: +t.toFixed(1), at: [p.pos.x, p.pos.y, p.pos.z].map((v) => +v.toFixed(1)), hp: Math.round(minHp) + '/' + p.hpMax, dead: !!p.dead, log: log.join(' '), rec };
  },
}; });

if (process.argv.includes('--record')) {
  const rows = (rec, ind) => { const out = []; for (let i = 0; i < rec.length; i += 8) out.push(ind + rec.slice(i, i + 8).map((r) => '[' + r.join(',') + ']').join(',') + ','); return out.join('\n'); };
  const run = (way) => page.evaluate((way) => { G.jump('ironhaven-chase'); G.run(20, 1 / 60); G.chase.phase = 'held'; window.Bot.place(way[0][0], way[0][1]); G.run(20, 1 / 60); return window.Bot.run(way.slice(1), { max: 150 }); }, way);
  let s = fs.readFileSync(FILE, 'utf8');
  const a = await run(WAY), b = await run(WEST);
  if (!a.ok || !b.ok) { console.log('the body did not finish:', JSON.stringify({ main: [a.ok, a.i, a.at], west: [b.ok, b.i, b.at] })); await game.close(); process.exit(1); }
  { const i = s.indexOf("  { id: 'west', rows: ["), j = s.indexOf('  ] },', i); s = s.slice(0, i) + "  { id: 'west', rows: [\n" + rows(b.rec, '    ') + '\n' + s.slice(j); }
  { const i = s.indexOf('export const ROUTE'); s = s.slice(0, i) + 'export const ROUTE = [\n' + rows(a.rec, '  ') + '\n];\n'; }
  fs.writeFileSync(FILE, s); console.log('written: the route ' + a.rec.length + ' rows (' + a.t + ' s), the second way ' + b.rec.length + ' rows (' + b.t + ' s)');
} else {
  /* the first four seconds, for one who only holds forward and sprint with their eyes on the lantern, and one who jumps at the roof's edge */
  for (const [what, jumpAt] of [['forward and sprint only', 0], ['and a jump at the edge', -288.6]]) {
    const r = await page.evaluate((jumpAt) => { G.jump('ironhaven-chase'); G.run(30, 1 / 60); const C = G.chase, p = G.player, hp0 = p.hp; let jumped = false; p.canLeap = false; G.hold('forward', true); G.hold('sprint', true);
      for (let i = 0; i < 240; i++) { const s = C.runner.s; G.cam.yaw = Math.atan2(-(s.x - p.pos.x), -(s.z - p.pos.z)); if (jumpAt && !jumped && p.pos.z > jumpAt) { G.tap('jump'); jumped = true; } G.run(1, 1 / 60); }
      G.hold('forward', false); G.hold('sprint', false); return { falls: C.falls, hurt: Math.round(hp0 - p.hp), on: p.grounded && p.pos.y > 250, behind: Math.round(C.behind) }; }, jumpAt);
    console.log('first four seconds, ' + what + ': ' + (r.on && !r.falls ? 'on the roofs' : 'FELL') + ', ' + r.behind + ' m behind it, hurt ' + r.hurt);
  }
  console.log('try  way   caught  secs  nearest  farthest  hurt');
  for (let k = 0; k < 5; k++) {
    const r = await page.evaluate(({ WAY, WEST, k }) => { G.jump('ironhaven-chase'); G.run(30, 1 / 60); const B = window.Bot, C = G.chase, p = G.player, hp0 = p.hp;
      const cut = WAY.findIndex((w) => Math.abs(w[0] + 25) < 0.01 && Math.abs(w[1] + 102.7) < 0.01); let dmax = 0, dmin = 1e9, rnd = k * 7919 + 13;
      const each = () => { if (C.phase === 'run' || C.phase === 'bay') { dmax = Math.max(dmax, C.behind); dmin = Math.min(dmin, C.behind); }
        rnd = (rnd * 1103515245 + 12345) % 2147483648; if (rnd / 2147483648 < k * 0.012) { G.hold('forward', false); G.run(30, 1 / 60); G.hold('forward', true); }   /* worse each try: half a second lost, more and more often */
        return C.phase === 'caught' || C.phase === 'lost'; };
      const r = B.run(WAY.slice(1, cut + 1), { max: 240, each }); if (r.ok) B.run(C.took === 'west' ? WEST.slice(1) : WAY.slice(cut + 1), { max: 240, each });
      return { took: C.took || '-', phase: C.phase, secs: Math.round(C.time), dmin: Math.round(dmin), dmax: Math.round(dmax), hurt: Math.round(hp0 - p.hp) }; }, { WAY, WEST, k });
    console.log(String(k + 1).padEnd(5) + r.took.padEnd(6) + (r.phase === 'caught' ? 'yes' : r.phase).padEnd(8) + String(r.secs).padEnd(6) + (r.dmin + ' m').padEnd(9) + (r.dmax + ' m').padEnd(10) + r.hurt);
  }
}
await game.close();
