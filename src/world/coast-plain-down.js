/* global THREE */
/* The Gilded Coast, piece 12, the plain: the ground under the cliff (Session 3724): the first a player walks on after the
   scarp road, and half the picture from the edge. The slope to the river is an orchard in terraces, cut into the land and
   faced with dry stone; scrub gathers at the cliff's foot; a shepherd's hut stands in the fold. The pastures' walls are
   with the other walls (coast-plain-green.js) */
import * as Land from './land.js';
import { rng, lerp, smooth } from '../core/util.js';
import { Mesher, SURF } from './kit.js';
import { shelter } from './shelter.js';
import { polyD, seg, riverD, ZIG, FALLS, QUARRY } from './coast-plan.js';
import { TERRACE as T, HUT, roadD, VINES, PASTURES } from './coast-plain-plan.js';

const H = (x, z) => Land.heightAt(x, z), Q = T.poly, xs = Q.map((p) => p[0]), zs = Q.map((p) => p[1]);
const STONE = [0xb8ab90, 0xa99c82, 0xc4b79c, 0x9d9279, 0xb3a78f];
/* the land in steps: level for two thirds of a tread, then up to the next in the last third, which its wall faces */
const stepped = (h) => { const q = h / T.step, k = Math.floor(q); return T.step * (k + smooth(0.66, 1, q - k)); };
export const STEPS = { box: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], y: (x, z, h) => lerp(h, stepped(h), smooth(0, 7, -polyD(x, z, Q))) };

/* the walls along the steps, and where the trees stand on the treads: [x, z, kind, size, turn] */
export function terraces(g, zone) {
  const M = new Mesher(37243), R = rng('coast:plain:terrace'), trees = [], z0 = STEPS.box[2], z1 = STEPS.box[3], X = []; for (let x = STEPS.box[0] + 8; x < STEPS.box[1] - 6; x += 4) X.push(x);
  /* the height falls toward the river: down each line of x, where it passes a level */
  const cross = (x, y) => { let a = z0, b = z1; if (H(x, a) < y || H(x, b) > y) return null; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (H(x, m) > y) a = m; else b = m; } return (a + b) / 2; };
  for (let k = 4; k < 32; k++) {
    const lo = T.step * k, mid = lo + T.step * 0.5; let was = null;
    const good = X.map((x) => { const z = cross(x, mid); return z !== null && polyD(x, z, Q) < -7; }), long = (i) => { let n = 1; for (let j = i - 1; good[j]; j--) n++; for (let j = i + 1; good[j]; j++) n++; return n > 5; }, first = (i) => { while (good[i - 1]) i--; return i; }, last = (i) => { while (good[i + 1]) i++; return i; };
    X.forEach((x, i) => {
      const z = cross(x, mid), ok = good[i] && long(i), from = first(i), to = last(i), gap = i - from > 3 && to - i > 3 && (i - from + k * 3) % 11 === 5;   /* a way up, every forty metres, and none that leaves a stray length */
      const at = ok ? { x, z: z + 0.95, y: lo, t: lo + T.step + 0.12 } : null;
      if (at && was && !gap) {
        const a = was, b = at, P = (e, d, y) => [e.x, y, e.z + d]; M.at(0, 0, 0, 0).ink(R.pick(STONE), SURF.stone, 0.12);
        M.quad(P(a, 0.12, a.y - 0.4), P(b, 0.12, b.y - 0.4), P(b, -0.05, b.t), P(a, -0.05, a.t), 0.6, 0.6, 1, 1); M.ink(R.pick(STONE), SURF.block, 0.12).quad(P(a, -0.05, a.t), P(b, -0.05, b.t), P(b, -1.7, b.t - 0.1), P(a, -1.7, a.t - 0.1));
        for (const [e, f] of [[a, 1], [b, 0]]) { const p = [P(e, 0.12, e.y - 0.4), P(e, -0.05, e.t), P(e, -1.7, e.t - 0.1), P(e, -1.7, e.y - 0.4)]; if (f) M.quad(p[3], p[0], p[1], p[2], 0.6, 0.6, 1, 1); else M.quad(p[0], p[3], p[2], p[1], 0.6, 0.6, 1, 1); }
        const l = Math.hypot(b.x - a.x, b.z - a.z) / 2, yaw = Math.atan2(-(b.z - a.z), b.x - a.x), cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2; zone.box(cx, cz - 0.82, l, 0.86, yaw, lo - 1, a.t - 0.06); zone.floor(cx, cz - 0.82, l, 0.86, yaw, a.t - 0.04);
      }
      was = at;
      if (ok && i % 2 === k % 2) { const zt = cross(x, lo + 0.02) ?? z + 3, tz = z + 0.95 + Math.min(3.4, Math.max(2, (zt - z) * 0.8)); if (polyD(x, tz, Q) < -8 && R() > 0.08) trees.push([x + R.range(-0.5, 0.5), tz, 'apple', R.range(0.4, 0.54), R() * 6.283]); }
    });
  }
  const m = M.mesh('coast:plain:terraces'); m.castShadow = false; g.add(m); return trees;
}

/* bushes and a few birches where the slope steepens to the cliff, thinning out into the grass; and lone oaks in the pastures */
export function scrub() {
  const R = rng('coast:plain:scrub'), out = [], n = { bush: 0, ash: 0 };
  const free = (x, z) => seg(x, z, ZIG) > 9 && roadD(x, z) > 3 && riverD(x, z) > 14 && Math.hypot(x - FALLS.edge, z - FALLS.z) > 62 && Math.hypot(x - QUARRY.x, z - QUARRY.z) > 112 && polyD(x, z, Q) > 5 && !VINES.some((v) => polyD(x, z, v.poly) < 4) && Math.hypot(x - HUT.x, z - HUT.z) > 9;
  for (let i = 0; i < 9000 && n.bush < 330; i++) { const x = R.range(-556, -404), z = R.range(-752, 480), h = H(x, z); if (h < 6 || h > 88) continue; const s = Land.slopeAt(x, z), foot = smooth(0.1, 0.24, s) * smooth(0.95, 0.7, s); if (R() > foot + 0.015 || !free(x, z)) continue; const walled = PASTURES.some((p) => polyD(x, z, p.poly) < 2); if (walled) continue; if (R() < 0.2 && s < 0.6) { out.push([x, z, R() < 0.6 ? 'ash' : 'oak', R.range(0.55, 0.95), R() * 6.283]); n.ash++; } else { const c = R() < 0.6 ? 3 : 1; for (let k = 0; k < c; k++) { out.push([x + (k ? R.range(-2.6, 2.6) : 0), z + (k ? R.range(-2.6, 2.6) : 0), 'bush', R.range(0.7, 1.7), R() * 6.283]); n.bush++; } } }
  for (const [x, z] of [[-470, -330], [-438, -318], [-406, -716], [-440, -668], [-352, -300], [-350, 220], [-352, 350], [-412, 322]]) out.push([x, z, 'oak', R.range(0.95, 1.25), R() * 6.283]);
  return out;
}

/* a shepherd's hut: four rough walls, a doorway with no door, turf on the roof; a bed of straw, a hearth and a stool in it */
export function hut(g, zone) {
  const { x, z, yaw } = HUT, M = new Mesher(37244), c = Math.cos(yaw), s = Math.sin(yaw), y = Math.max(...[[-2.6, -2.1], [2.6, -2.1], [2.6, 2.1], [-2.6, 2.1]].map(([u, w]) => H(x + u * c + w * s, z - u * s + w * c))) + 0.04, S = (u, w, hx, hz, lo, hi) => zone.box(x + u * c + w * s, z - u * s + w * c, hx, hz, yaw, y + lo, y + hi);
  M.at(x, y, z, yaw).ink(0x8f8470, SURF.stone, 0.08).box(0, -0.45, 0, 2.65, 0.49, 2.15); zone.floor(x, z, 2.65, 2.15, yaw, y + 0.04);
  const wall = (u, w, hx, hz, h0, h1) => { M.ink(STONE[Math.floor(Math.abs(u * 3 + w * 5)) % 5], SURF.stone, 0.1).box(u, (h0 + h1) / 2, w, hx, (h1 - h0) / 2, hz, 0, h0 > 0 ? 1 : 0.7); S(u, w, hx, hz, h0 ? h0 : -0.8, h1); };
  wall(0, -1.85, 2.6, 0.3, 0, 2.1); wall(-2.3, 0, 0.3, 1.6, 0, 2.1); wall(2.3, 0, 0.3, 1.6, 0, 2.1); wall(-1.55, 1.85, 1.05, 0.3, 0, 2.1); wall(1.55, 1.85, 1.05, 0.3, 0, 2.1);
  M.ink(0x5a4630, SURF.wood, 0.08).box(0, 2.1, 1.85, 0.75, 0.1, 0.34); for (const f of [-1, 1]) M.ink(STONE[1], SURF.stone, 0.08).gable(f * 2.45, 2.1, 0, 2.1, 1.25, 0, f).gable(f * 2.1, 2.1, 0, 2.1, 1.25, 0, -f);
  M.ink(0x565a34, SURF.thatch, 0.12).roof(0, 2.14, 0, 2.95, 2.5, 1.5, 0, 0x5a4a30, 0.22); for (const f of [-1, 1]) zone.floor(x + f * 1.25 * s, z + f * 1.25 * c, 2.95, 1.25, yaw, (u, w) => y + 3.64 - 1.5 * Math.min(1, Math.abs(w + f * 1.25) / 2.5));
  M.ink(STONE[3], SURF.stone, 0.1).box(1.7, 3.0, -1.5, 0.32, 1.1, 0.32); S(1.7, -1.5, 0.32, 0.32, 2.1, 4.1); M.ink(0x2a2420, SURF.plain, 0.05).box(1.55, 0.12, -1.15, 0.42, 0.1, 0.36).ink(0xc9a94f, SURF.thatch, 0.14).box(-1.35, 0.2, -0.75, 0.6, 0.18, 0.85).ink(0x7d6a58, SURF.cloth, 0.06).box(-1.35, 0.4, -0.45, 0.56, 0.03, 0.5).ink(0x6b5539, SURF.wood, 0.1).drum(0.75, 0.04, -0.6, 0.2, 0.22, 0.42, 7);
  /* outside: a bench by the door, cut wood under the eaves, a crook against the wall */
  M.ink(0x6b5539, SURF.wood, 0.14).box(-1.6, 0.42, 2.5, 0.8, 0.05, 0.2).box(-2.2, 0.2, 2.5, 0.06, 0.22, 0.17).box(-1.0, 0.2, 2.5, 0.06, 0.22, 0.17); for (let i = 0; i < 12; i++) M.log(1.55, 0.18 + Math.floor(i / 4) * 0.23, 2.36 + (i % 4) * 0.23 - 0.1, 0.12, 0.6, 6); M.box(0.62, 0.9, 2.22, 0.025, 0.9, 0.025); S(-1.6, 2.5, 0.8, 0.2, -0.5, 0.47); S(1.55, 2.6, 0.62, 0.46, -0.5, 0.78);
  shelter({ id: 'coast:plain:hut', zone: 'coast', kind: 'thatch', x, z, yaw, hx: 2.6, hz: 2.15, top: y + 2.1, rise: 1.4 }); g.add(M.mesh('coast:plain:hut'));
}
