/* global THREE */
/* What the camps and the finds of the Gilded Coast are drawn and made solid with (Session 3755). A `Site` is a place with a
   frame of its own: `u` to its right, `w` behind its front, heights from the ground under each thing. What is drawn is solid
   where one would walk into it. Only coast-danger*.js reads this */
import { Mesher, SURF } from './kit.js';
import { rng, TAU } from '../core/util.js';
import { heightAt } from './land.js';
import { frame, hearth, GREY } from './ironhaven-heath-kit.js';
import { beam, hex, face } from './ironhaven-outside-kit.js';

export const WOOD = [0x6b4f33, 0x5f4a34, 0x75593a], DARK = 0x4a3524, IRON = 0x2c2a28, CHALK = [0xc9c2ae, 0xbdb59f, 0xd3ccb9, 0xb1a992], LINEN = [0xb9ab8a, 0x8a7a5c, 0x74705c, 0x9c6a4a];
/* the headland's stone, and the same with lichen on it */
export const PALE = [0xada289, 0x9f957e, 0xb5aa91], LICHEN = [0xa3a07c, 0x99977a];
export class Site {
  constructor(name, at, zone, seed) { Object.assign(this, { name, at, zone, M: new Mesher(seed), R: rng('coast:danger:' + name), W: frame(at.x, at.z, at.yaw || 0), yaw: at.yaw || 0, fires: [], smokes: [], chests: [], lit: [], lamps: [] }); }
  g(u, w) { const q = this.W(u, w); return heightAt(q[0], q[1]); }
  /* a thing's own frame, standing at (u, w), turned by `t`: [x, y, z] of the world */
  put(u, w, t = 0, up = 0) { const [x, z] = this.W(u, w), y = heightAt(x, z) + up, F = frame(x, z, this.yaw + t); const P = (a, b, c) => { const q = F(a, c); return [q[0], y + b, q[1]]; }; Object.assign(P, { x, y, z, yaw: this.yaw + t, F }); return P; }
  solid(P, a, c, ha, hc, y0, y1, floor) { const q = P.F(a, c); this.zone.box(q[0], q[1], ha, hc, P.yaw, P.y + y0, P.y + y1); if (floor) this.zone.floor(q[0], q[1], ha, hc, P.yaw, P.y + y1); }
  chest(u, w, t, o) { const [x, z] = this.W(u, w); this.chests.push({ id: 'coast:danger:' + this.name, x, z, yaw: this.yaw + t, ...o }); }
  fire(u, w, on) { const [x, z] = this.W(u, w), F = hearth(this.M, this.zone, x, z, on); if (on) { this.fires.push(F); this.smokes.push({ x, y: F.y + 1.5, z, k: 0.4 }); this.lit.push([x, F.y + 0.5, z, 1, 0.5, 0.2, 9]); } }
  box(P, a, b, c, ha, hb, hc, t = 0) { const q = P(a, b, c); this.M.box(q[0], q[1], q[2], ha, hb, hc, P.yaw + t); }
  crate(u, w, s, t = 0, up = 0) { const P = this.put(u, w, t, up), M = this.M; M.ink(this.R.pick(WOOD), SURF.wood, 0.1); this.box(P, 0, s, 0, s, s, s); M.ink(DARK, SURF.wood, 0.1); for (const y of [0.05, s * 2 - 0.05]) this.box(P, 0, y, 0, s + 0.02, 0.05, s + 0.02); this.solid(P, 0, 0, s, s, up ? 0 : -1, s * 2, true); }
  cask(u, w, k = 1, lie) {
    const P = this.put(u, w, lie || 0), M = this.M, r = 0.32 * k, h = 0.86 * k;
    if (lie !== undefined) { M.ink(this.R.pick(WOOD), SURF.wood, 0.1).log(P.x, P.y + r - 0.04, P.z, r, h / 2, 10, P.yaw); M.ink(IRON, SURF.plain, 0.05); for (const e of [-1, 1]) { const q = P(e * h * 0.28, r - 0.04, 0); M.log(q[0], q[1], q[2], r + 0.012, 0.03, 10, P.yaw); } this.zone.box(P.x, P.z, h / 2, r * 0.9, P.yaw, P.y - 1, P.y + r * 1.8); return; }
    M.ink(this.R.pick(WOOD), SURF.wood, 0.1).drum(P.x, P.y - 0.05, P.z, r * 0.9, r, h / 2 + 0.05, 10, false).drum(P.x, P.y + h / 2, P.z, r, r * 0.9, h / 2, 10); M.ink(IRON, SURF.plain, 0.05); for (const y of [0.16, 0.66]) M.drum(P.x, P.y + y * k, P.z, r * 0.99, r * 0.99, 0.05, 10, false); this.zone.circle(P.x, P.z, r, P.y - 1, P.y + h); this.zone.floor(P.x, P.z, r * 0.7, r * 0.7, 0, P.y + h);
  }
  sack(u, w, k = 1) { const P = this.put(u, w); this.M.ink(this.R.pick([0x9b8660, 0x8a7450, 0xa58f69]), SURF.cloth, 0.12).drum(P.x, P.y - 0.05, P.z, 0.32 * k, 0.24 * k, 0.4 * k, 8, false).drum(P.x, P.y + 0.35 * k, P.z, 0.24 * k, 0.07 * k, 0.2 * k, 8); }
  log(u, w, t, l = 0.9, r = 0.2) { const P = this.put(u, w, t); this.M.ink(0x4f3e2b, SURF.wood, 0.14).log(P.x, P.y + r - 0.03, P.z, r, l, 8, P.yaw); this.zone.box(P.x, P.z, l, r, P.yaw, P.y - 1, P.y + r * 2 - 0.05); }
  roll(u, w, t, col) { const P = this.put(u, w, t); this.M.ink(0x7a6b48, SURF.thatch, 0.12); this.box(P, 0, 0.03, 0, 0.48, 0.07, 1.0); this.M.ink(col, SURF.cloth, 0.1); this.box(P, 0, 0.12, 0.2, 0.42, 0.05, 0.75, 0.06); this.M.ink(LINEN[0], SURF.cloth, 0.08); this.box(P, 0, 0.17, -0.78, 0.3, 0.08, 0.15); }
  /* a shelter of sailcloth on two poles, open to its front (its own -w) */
  lean(u, w, t, col) {
    const P = this.put(u, w, t, -0.05), M = this.M; M.ink(DARK, SURF.wood, 0.1); for (const e of [-1.7, 1.7]) { beam(M, P(e, -0.4, -0.9), P(e, 2.1, -0.9), 0.1, 0.1, { yaw: P.yaw }); const q = P(e, 0, -0.9); this.zone.circle(q[0], q[2], 0.1, P.y - 1, P.y + 2.1); }
    beam(M, P(-1.95, 2.05, -0.9), P(1.95, 2.05, -0.9), 0.09, 0.09); M.ink(col, SURF.cloth, 0.08).cloth(P(-1.85, 2.1, -0.95), P(1.85, 2.1, -0.95), P(2.05, -0.1, 1.75), P(-2.05, -0.1, 1.75), 0.3); this.solid(P, 0, 1.35, 1.95, 0.32, -1, 0.95); this.solid(P, 0, 0.55, 1.95, 0.5, 0.8, 1.35); this.solid(P, 0, -0.45, 1.95, 0.5, 1.8, 2.05);   /* the cloth, in three steps: a head does not go through it */
    M.ink(0x5d4a33, SURF.thatch, 0.1); this.box(P, 0, 0.1, 0.25, 0.95, 0.09, 0.5); M.ink(this.R.pick(LINEN), SURF.cloth, 0.1); this.box(P, 0.2, 0.22, 0.3, 0.66, 0.05, 0.42, 0.08);
  }
  wheel(P, c, n, r) { const M = this.M, at = (t, k) => (n === 'x' ? [c[0], c[1] + Math.cos(t) * k, c[2] + Math.sin(t) * k] : [c[0] + Math.cos(t) * k, c[1], c[2] + Math.sin(t) * k]); M.ink(DARK, SURF.wood, 0.1); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, b = (i + 1.02) / 14 * TAU; beam(M, P(...at(a, r)), P(...at(b, r)), 0.09, 0.09); if (i % 2) beam(M, P(...c), P(...at(a, r)), 0.055, 0.055); } this.box(P, c[0], c[1], c[2], 0.1, 0.1, 0.1); }
  /* a merchant's wagon: four wheels, a bed with a rail, hoops over it; `hood` how many of its three lengths of cover are left on
     them; `tilt` over on its side by that much, with the wheel of that side off and lying by it */
  wagon(u, w, t, hood, col, tilt = 0) {
    const Q = this.put(u, w, t), M = this.M, P = Object.assign((a, b, c) => [a, b, c], { yaw: 0 }); M.m.makeRotationZ(-tilt).premultiply(new THREE.Matrix4().makeRotationY(Q.yaw)).setPosition(Q.x, Q.y - Math.sin(tilt) * 0.75, Q.z);
    M.ink(WOOD[1], SURF.wood, 0.12); this.box(P, 0, 0.86, 0, 0.85, 0.07, 1.95); for (const e of [-1, 1]) for (const y of [1.08, 1.36]) this.box(P, e * 0.86, y, 0, 0.04, 0.11, 1.95); for (const e of [-1, 1]) this.box(P, 0, 1.2, e * 1.95, 0.86, 0.26, 0.04);
    M.ink(DARK, SURF.wood, 0.1); for (const z of [-1.25, 1.25]) { this.box(P, 0, 0.62, z, 1.02, 0.07, 0.07); for (const e of [-1, 1]) if (!(tilt && e > 0 && z < 0)) this.wheel(P, [e * 1.02, 0.62, z], 'x', 0.62); } for (const e of [-1, 1]) beam(M, P(e * 0.32, 0.6, -1.9), P(e * 0.3, 0.1, -4.1), 0.09, 0.09); beam(M, P(-0.5, 0.18, -3.7), P(0.5, 0.18, -3.7), 0.08, 0.08);
    const arc = (z, k) => { const a = Math.PI * k / 8; return P(Math.cos(a) * 0.9, 1.45 + Math.sin(a) * 1.05, z); }, hoops = [-1.8, -0.6, 0.6, 1.8]; M.ink(0x8a7250, SURF.wood, 0.1); for (const z of hoops) for (let k = 0; k < 8; k++) beam(M, arc(z, k), arc(z, k + 1), 0.045, 0.045);
    M.ink(col, SURF.cloth, 0.07); for (let i = 0; i < hood; i++) for (let k = 0; k < 8; k++) M.cloth(arc(hoops[i], k + 1), arc(hoops[i], k), arc(hoops[i + 1], k), arc(hoops[i + 1], k + 1), 0); if (hood < 3) M.cloth(arc(hoops[hood], 5), arc(hoops[hood], 1), P(1.1, 0.7, hoops[hood] + 0.9), P(0.1, 1.5, hoops[hood] + 1.0), 0.4);
    M.at(0, 0, 0, 0); if (tilt) { const G2 = this.put(u, w, t); this.wheel(G2, [2.3, 0.08, -1.7], 'y', 0.62); }
    this.solid(Q, 0, 0, 1.05, 1.98, -1, 1.46 - Math.sin(tilt) * 0.5); return Q;
  }
  /* a pair of oars' worth of boat, clinker built, pointed at both ends, five metres; `over`: turned over on the ground */
  skiff(u, w, t, over, ink) {
    const P0 = this.put(u, w, t), M = this.M, L = 2.6, N = 12, S = 6, half = (s) => 0.88 * Math.pow(Math.max(0, 1 - Math.abs(s / L) ** 2.3), 0.72) + 0.03, sheer = (s) => 0.72 + 0.26 * (s / L) ** 2, tip = over ? 0.2 : 0.16;
    const P = (a, b, c) => { let x = a, y = b; if (over) y = 0.98 - y; const cs = Math.cos(tip), sn = Math.sin(tip); return P0(x * cs - y * sn, x * sn + y * cs + (over ? 0.05 : 0.04), c); };
    const at = (i, j, d) => { const s = -L + 2 * L * i / N, k = j / S * 2 - 1, r = half(s) - d, keel = 0.3 * (s / L) ** 4; return P(Math.sin(k * 1.35) / Math.sin(1.35) * r, keel + d + (sheer(s) - keel) * (1 - Math.cos(k * 1.5)) / (1 - Math.cos(1.5)), s); };
    for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const o = [at(i, j, 0), at(i, j + 1, 0), at(i + 1, j + 1, 0), at(i + 1, j, 0)], n = [at(i, j, 0.05), at(i, j + 1, 0.05), at(i + 1, j + 1, 0.05), at(i + 1, j, 0.05)]; M.ink(ink[(j + (i >> 2)) % ink.length], SURF.wood, 0.12); if (over) face(M, ...o); else face(M, o[3], o[2], o[1], o[0]); M.ink(0x4a3b2c, SURF.wood, 0.12); if (over) face(M, n[3], n[2], n[1], n[0]); else face(M, ...n); }
    M.ink(DARK, SURF.wood, 0.1); for (let i = 0; i < N; i++) { beam(M, at(i, S / 2, -0.04), at(i + 1, S / 2, -0.04), 0.08, 0.1); for (const j of [0, S]) beam(M, at(i, j, 0.02), at(i + 1, j, 0.02), 0.09, 0.07); } if (!over) for (const s of [-1, 0.6]) { const h = half(s) - 0.04; beam(M, P(-h, 0.52, s), P(h, 0.52, s), 0.24, 0.05); }
    for (const s of [-1.75, -0.6, 0.6, 1.75]) this.solid(P0, 0, s, half(s) * 0.92, 0.6, -1, over ? 0.86 : 0.74); return P0;
  }
  /* what is asked of everything built here at the end */
  out(g, o) { this.M.at(0, 0, 0, 0); const m = this.M.mesh('coast:danger:' + this.name); m.castShadow = m.receiveShadow = true; g.add(m); for (const k of ['fires', 'smokes', 'chests', 'lit', 'lamps']) if (this[k].length) (o[k] || (o[k] = [])).push(...this[k]); return m; }
}
export { beam, hex, face, GREY, SURF };
