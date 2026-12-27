/* The Gilded Coast, piece 12, the plain: the Royal Road over it, from the scarp road's foot to the arch (Session 3724). A kerb
   down both sides; worn setts down the middle, a patch here and there in the dirt at first and unbroken before the city;
   a milestone each hundred metres, a trough and two benches. All of it lies on the land and is walked on as it is drawn */
import * as Land from './land.js';
import { rng, smooth } from '../core/util.js';
import { Mesher, SURF } from './kit.js';
import { ROADS } from './coast-plan.js';
import { along, curve, RD } from './coast-plain-plan.js';
import { THINGS } from './coast-plain-steads.js';
import { seg } from './coast-plan.js';

const END = 72;   /* the avenue's own paving begins at this x */
export function royal(g, zone) {
  const H = (x, z) => Land.heightAt(x, z), L = along(curve(ROADS.plain, 3)), R = rng('coast:plain:royal'), P = new Mesher(37245), M = new Mesher(37249), other = (x, z) => RD.some((r, i) => i > 0 && seg(x, z, r.pts) < r.w / 2 + 1);
  const f = (d) => { const a = L.at((d - 1.5) / L.len), b = L.at((d + 1.5) / L.len), p = L.at(d / L.len), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { x: p[0], z: p[1], nx: -(b[1] - a[1]) / l, nz: (b[0] - a[0]) / l }; };
  const V = (e, w, up) => { const x = e.x + e.nx * w, z = e.z + e.nz * w; return [x, H(x, z) + up, z]; }, SETT = [0xa79d88, 0x978d79, 0xb3a992, 0x8b8372, 0xaca08a], KERB = [0xc4b99f, 0xb5aa90, 0xcfc4aa];
  P.at(0, 0, 0, 0); let a = f(2);
  for (let d = 3.6; d < L.len; d += 1.6) {
    const b = f(d); if (b.x > END) break; const near = smooth(-170, -40, b.x), patch = Math.sin(d * 0.21) * 0.5 + Math.sin(d * 0.083 + 1) * 0.5;
    for (let k = 0; k < 4; k++) { const edge = k === 0 || k === 3; if (R() > Math.max(near * (edge ? 0.86 : 1.02), patch > 0.35 ? 0.85 : patch > 0.1 ? 0.35 : 0.04)) continue; const w = -1.8 + k * 0.9 + R.range(-0.04, 0.04); P.ink(R.pick(SETT), SURF.block, 0.1).quad(V(a, w + 0.9, 0.05), V(b, w + 0.9, 0.05), V(b, w, 0.05), V(a, w, 0.05)); }
    for (const s of [-1, 1]) { const m = [(a.x + b.x) / 2 + b.nx * s * 3.7, (a.z + b.z) / 2 + b.nz * s * 3.7]; if (other(...m) || R() > 0.72 + near * 0.26) continue; const i = s * 3.55, o = s * 3.9, t = 0.13; P.ink(R.pick(KERB), SURF.block, 0.1);
      if (s > 0) { P.quad(V(a, o, t), V(b, o, t), V(b, i, t), V(a, i, t)); P.quad(V(a, i, t), V(b, i, t), V(b, i, -0.1), V(a, i, -0.1), 1, 1, 0.7, 0.7); } else { P.quad(V(a, i, t), V(b, i, t), V(b, o, t), V(a, o, t)); P.quad(V(b, i, t), V(a, i, t), V(a, i, -0.1), V(b, i, -0.1), 1, 1, 0.7, 0.7); } }
    a = b;
  }
  /* the milestones: round-headed, a cut panel to the road */
  for (let d = 52; d < L.len; d += 100) { const e = f(d); if (e.x > END - 40) break; const s = 1, x = e.x + e.nx * 4.9 * s, z = e.z + e.nz * 4.9 * s, yaw = Math.atan2(-e.nx * s, -e.nz * s), y = H(x, z); if (other(x, z)) continue; M.at(x, y, z, yaw).ink(0xd3c9b2, SURF.block, 0.05).box(0, 0.42, 0, 0.29, 0.52, 0.17).box(0, 1.0, 0, 0.23, 0.08, 0.16).box(0, 1.12, 0, 0.14, 0.05, 0.15).ink(0x8c8370, SURF.block, 0.04).box(0, 0.66, 0.172, 0.18, 0.2, 0.01).ink(0xb8892e, SURF.plain, 0.02).box(0, 0.7, 0.186, 0.03, 0.11, 0.008).box(0, 0.66, 0.186, 0.09, 0.025, 0.008); zone.box(x, z, 0.29, 0.17, yaw, y - 0.6, y + 1.15); }
  for (const [d, s, kind] of [[196, -1, 'trough'], [204, -1, 'bench'], [338, 1, 'bench']]) { const e = f(d); THINGS[kind](M, zone, e.x + e.nx * 5.3 * s, e.z + e.nz * 5.3 * s, Math.atan2(-e.nx * s, -e.nz * s)); }
  const p = P.mesh('coast:plain:road:paving'); p.castShadow = false; g.add(p); g.add(M.mesh('coast:plain:milestones'));
}
