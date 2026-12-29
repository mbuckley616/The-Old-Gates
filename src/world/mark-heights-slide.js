/* What stands on the slope that lets go (Session 4013), and round it: the rocks, the hollow under its roof of rock, the bare ice the snow lies on, broken pines at the foot, the poles. The snow itself, and what it
   does, is mark-heights-snow.js. A careful player is told three ways before it is ever loaded: the crack across the top, the poles in it all leaning downhill, and the wreck of trees below;
   and beside it a line of upright poles with rags goes up the ridge, which never moves */
import { G } from '../game/ctx.js';
import { fbm, rng } from '../core/util.js';
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { shelter } from './shelter.js';
import { S, sillY } from './mark-heights-plan.js';
import { ROCK, SNOW, WOOD, campfire, logSeat, pole, sheet, windbreak } from './mark-heights-kit.js';
import { Snow, cover } from './mark-heights-snow.js';

const at = (u, v) => [S.x + u, S.z + v];
let snow = null;
export function* build(g, zone, out) {
  const H = (x, z) => Land.heightAt(x, z), R = rng('mark:slide:built'), M = new Mesher(4016);
  /* the bed: old ice, blue and dirty, with the stones that are frozen in it */
  sheet(M, H, 62, 46, (a, b) => { const u = 2 + a * 124, v = b * 92 - 46, hole = u > S.hole.u - 5 && u < S.hole.u + 8 && Math.abs(v - S.hole.v) < 6; return [...at(u, v), cover(u, v) > 0.3 && !hole ? 0.17 : -0.6]; }, (m, a, b) => { const n = fbm(a * 7, b * 9, 3, 861); m.ink(n > 0.58 ? 0x8ea6b5 : n > 0.5 ? 0x96b0be : n > 0.42 ? 0x9eb9c7 : 0x92abb9, SURF.plain, 0.02); });
  yield;
  /* the rocks: slabs tilted as the slope is, their tops a hand over the snow, so that one walks on to them from above and from either side */
  for (const [u, v, r] of S.rocks) {
    const [x, z] = at(u, v), n = 9, gx = (H(x + 3, z) - H(x - 3, z)) / 6, gz = (H(x, z + 3) - H(x, z - 3)) / 6, y0 = H(x, z) + 1.3, top = (dx, dz) => y0 + gx * dx + gz * dz, P = Array.from({ length: n }, (_, i) => { const a = (i + R.range(-0.2, 0.2)) / n * Math.PI * 2, q = r * R.range(0.9, 1.08); return [Math.cos(a) * q, Math.sin(a) * q]; }); M.at(x, 0, z, 0);
    for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], lo = Math.min(H(x + a[0], z + a[1]), H(x + b[0], z + b[1])) - 1.6; M.ink(R.pick(ROCK), SURF.plaster, 0.1).quad([b[0] * 1.1, lo, b[1] * 1.1], [a[0] * 1.1, lo, a[1] * 1.1], [a[0], top(...a), a[1]], [b[0], top(...b), b[1]], 0.8, 0.8, 1, 1); const k = 0.45 + 0.4 * ((i * 7) % 5) / 5, k2 = 0.45 + 0.4 * (((i + 1) % n * 7) % 5) / 5, ia = [a[0] * k, top(a[0] * k, a[1] * k) + 0.05, a[1] * k], ib = [b[0] * k2, top(b[0] * k2, b[1] * k2) + 0.05, b[1] * k2]; M.ink(ROCK[i % 3], SURF.plaster, 0.08).quad([b[0], top(...b), b[1]], [a[0], top(...a), a[1]], ia, ib, 0.8, 0.8, 1, 1); M.ink(SNOW, SURF.plain, 0.02).tri(ib, ia, [0, y0 + 0.07, 0]); }
    /* and the rest of the stone standing up in the middle of it, so that it is seen for a rock from below and above */
    { const h = R.range(0.9, 1.5), bx = r * R.range(-0.12, 0.12), bz = r * R.range(-0.12, 0.12), yb = top(bx, bz); M.ink(ROCK[1], SURF.plaster, 0.1).box(bx, yb + h / 2 - 0.4, bz, r * 0.26, h / 2 + 0.4, r * 0.36, R.range(-0.3, 0.3)).ink(SNOW, SURF.plain, 0.02).box(bx, yb + h + 0.03, bz, r * 0.22, 0.05, r * 0.32, 0.05); zone.box(x + bx, z + bz, r * 0.27, r * 0.37, 0, yb - 1, yb + h); }
    const f = zone.floor(x, z, r * 1.1, r * 1.1, 0, (lx, lz) => (lx * lx + lz * lz < (r * 0.97) ** 2 ? top(lx, lz) : -1e9)); f.rock = true;
    for (let i = 0; i < 6; i++) { const w = r * 2 / 6, dx = -r + (i + 0.5) * w, hz = Math.sqrt(Math.max(0.2, (r * 0.93) ** 2 - dx * dx)); zone.box(x + dx, z, w / 2, hz, 0, H(x + dx, z) - 2, top(dx, 0) - Math.abs(gz) * hz - w / 2 * Math.abs(gx) - 0.2); }
  }
  yield;
  /* the hollow: a floor of rock, a back, two sides and a low roof */
  { const o = S.hole, y = sillY(), [x, z] = at(o.u, o.v), w = o.half, D = 0.9; M.at(x, y, z, 0);
    const lump = (cx, cy, cz, hx, hy, hz) => { M.ink(R.pick(ROCK), SURF.plaster, 0.1).box(cx, cy, cz, hx, hy, hz, R.range(-0.03, 0.03)); };
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) lump(-1.4 + i * 1.75, o.high / 2 - 0.4, s * (w + 0.75 + R.range(-0.08, 0.05)), 0.95, o.high / 2 + 0.5, 0.75); zone.box(x + 0.35, z + s * (w + 0.75), 2.75, 0.75, 0, y - 1, y + o.high + 0.5); }
    for (let i = 0; i < 3; i++) lump(-2.75 + R.range(-0.1, 0.1), o.high / 2 - 0.3, (i - 1) * 2.0, 0.85, o.high / 2 + 0.6, 1.1); zone.box(x - 2.75, z, 0.85, w + 1.4, 0, y - 1, y + o.high + 0.5);
    for (let i = 0; i < 4; i++) lump(-2.3 + i * 1.75, o.high + 0.42 + (i === 3 ? 0.03 : R.range(-0.05, 0.08)), 0, 1.0, 0.44, w + 1.5); zone.box(x + 0.4, z, 3.6, w + 1.5, 0, y + o.high, y + o.high + 0.84); zone.floor(x + 0.4, z, 3.6, w + 1.5, 0, y + o.high + 0.88, true);
    M.ink(0x5a5f68, SURF.stone, 0.06).box(1.4, -0.36, 0, 4.4, 0.4, w + 0.1); zone.floor(x + 1.4, z, 4.4, w + 0.1, 0, y + 0.04); for (let i = 0; i < 14; i++) { const q = at(o.u + R.range(-1, 4), o.v + R.range(-w, w)); M.at(q[0], y + 0.05, q[1], R() * 6).ink(R.pick(ROCK), SURF.plaster, 0.1).box(0, 0.05, 0, R.range(0.06, 0.16), 0.06, 0.09); }
    out.chests.push({ id: 'mark:heights:slide', x: x - 1.2, z, y: y + 0.04, yaw: Math.PI / 2 * -1 + Math.PI, reach: 2 }); shelter({ id: 'mark-slide-hollow', zone: 'mark', kind: 'stone', x: x + 0.2, z, yaw: 0, hx: 3.4, hz: w + 0.2, top: y + o.high, floor: y - 0.5 }); if (D < 0) return; }
  /* poles: those in the snow lean with it, all one way; those on the ridge stand straight */
  for (const [u, v] of [[14, -30], [16, -8], [15, 14], [17, 34], [60, -40], [70, 38], [74, -4], [108, -12], [106, 18]]) { const [x, z] = at(u, v); pole(M, x, H(x, z) + 0.8, z, { lean: [0.5 + R.range(-0.12, 0.14), R.range(-0.1, 0.1)], h: 2.3, rags: u < 20, rag: 0x6b2a26 }); }
  for (const [x, z] of [[-446, 418], [-470, 416], [-494, 414], [-518, 414], [-542, 413], [-566, 412], [-590, 412], [-614, 408], [-626, 392], [-630, 370]]) pole(M, x, H(x, z), z, { rag: 0xb8862f });
  /* trees it has thrown down, at the foot, all lying the way it went */
  for (let i = 0; i < 9; i++) { const [x, z] = at(R.range(S.run - 26, S.run + 16), R.range(-S.half + 4, S.half - 4)), l = R.range(1.6, 3.4), y = H(x, z) + 0.7, q = R.range(-0.4, 0.4); M.at(x, y, z, q).ink(WOOD[i % 3], SURF.wood, 0.12).log(0, 0, 0, 0.17, l, 7); for (let j = 0; j < 7; j++) { const a = R() * 6.28, e = R.range(-l, l * 0.9); M.ink(0x24382f, SURF.plain, 0.1).box(e, Math.sin(a) * 0.35, Math.cos(a) * 0.35, 0.05, 0.05 + Math.abs(Math.sin(a)) * 0.4, 0.05 + Math.abs(Math.cos(a)) * 0.4); } zone.box(x, z, l, 0.17, q, y - 1.5, y + 0.17); }
  yield;
  /* a fire at the foot by the way up the ridge, and one at the top, in the lee of a rock */
  { const [x, z] = [-436, 414]; campfire(M, zone, out, x, H(x, z), z); logSeat(M, zone, x + 0.6, H(x + 0.6, z + 1.9), z + 1.9, 0.1); windbreak(M, zone, x + 3.6, H(x + 3.6, z - 0.5), z - 0.5, -Math.PI / 2); }
  { const [x, z] = [-636, 344]; campfire(M, zone, out, x, H(x, z), z); logSeat(M, zone, x + 0.3, H(x + 0.3, z - 1.9), z - 1.9, 0); windbreak(M, zone, x - 3.6, H(x - 3.6, z), z, Math.PI / 2); }
  g.add(M.mesh('mark:heights:slope')); yield;
  snow = G.markSnow = new Snow(g); const X = S.x + S.run / 2, hx = S.run / 2 + 6; zone.floor(X, S.z, hx, S.half + 7, 0, (lx, lz) => snow.floor(X + lx, S.z + lz)); yield;
}
export const tick = (dt, p) => { if (snow && G.zone === 'mark') snow.update(dt, p); };
export const jumps = (kit) => {
  const face = (a, b) => Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]));
  const T = at(8, 28), C = at(28, -44);
  return {
    'mark-slide': { name: 'The Mark: the slope that lets go', what: 'at the bottom of a long slope of loose snow, by a fire, with no powers. Look at it first: there is a crack across the top, and every pole in it leans. Stay on it too long and it comes down. Upright poles mark a safe way round', hour: 10.4, zone: 'mark', say: 'Cross from rock to rock. If the snow thumps and cracks, run for a rock or the edge.', at: [...at(100, 52), face(at(100, 52), at(60, 0))], setup: kit.seasoned },
    'mark-slide-top': { name: 'The Mark: above the slope that lets go', what: 'at the top of the same slope, by its crack. When the snow has come down, a hollow it was covering stands open halfway, until the snow gathers again', hour: 10.4, zone: 'mark', say: 'Bring the snow down, and live. Then look for what was under it.', at: [...T, face(T, at(60, 0))], setup: kit.seasoned },
    'mark-slide-run': { name: 'The Mark: outrun the slope', what: 'at the top of the same slope, with the magic sprint yours. Fast enough, you can stay in front of the snow all the way down', hour: 10.4, zone: 'mark', say: 'Set it off, then run straight down with the magic sprint.', at: [...C, face(C, at(120, -20))], setup() { kit.seasoned(); kit.S.c.swift = true; kit.S.c.bonus.mp = 60; } },
  };
};
