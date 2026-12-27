/* global THREE */
/* Portclare's masonry (Session 3723): stone drawn and made solid in one call, so that the two are one. `Stone` is the
   Mesher with a zone; `block` is a box to stand on and be stopped by. Only `world/coast-portclare*.js` reads this */
import { Mesher, SURF, makeKitMaterial } from './kit.js';
import { heightAt } from './land.js';
import { lerp } from '../core/util.js';

export const C = { wall: 0xb9ab8f, pale: 0xcbbd9f, quay: 0xaea48f, dark: 0x8f8470, coping: 0xc6b99e, wet: 0x5d594d, tile: 0xa9532f, tile2: 0x8f4629, wood: 0x6e5a44, grey: 0x857a6b, iron: 0x2e2b28, rope: 0x8b7750, rust: 0x74412a, black: 0x17150f, door: 0x55655e, white: 0xcfc6b2, red: 0x8a3a2c, blue: 0x496a78, gold: 0xb48a3a };
export const B = SURF.block, S = SURF.slab, WD = SURF.wood;
export const yawOf = (a, b) => Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
export const dirOf = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, l]; };
export const along = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
let both = null; const twoSided = () => { if (!both) { both = makeKitMaterial(); both.side = THREE.DoubleSide; both.shadowSide = THREE.BackSide; } return both; };

export class Stone extends Mesher {
  constructor(seed, zone = null) { super(seed); this.zone = zone; this.at(0, 0, 0, 0); }
  /* a box drawn, solid, and stood on. `o.high`: an upper storey's floor; `o.floor` false: no footing; `o.skip` as the Mesher's */
  block(x, y0, y1, z, hx, hz, yaw = 0, o = {}) {
    this.box(x, (y0 + y1) / 2, z, hx, (y1 - y0) / 2, hz, yaw, o.foot === undefined ? 0.9 : o.foot, o.skip || 0);
    if (this.zone) { this.zone.box(x, z, hx, hz, yaw, y0, y1 - 0.01); if (o.floor !== false) this.zone.floor(x, z, hx, hz, yaw, y1, !!o.high); }
    return this;
  }
  /* an upright drum of `n` sides, solid to its outline; `o.floor` false for one that is not stood on */
  round(x, y0, y1, z, r, n = 16, o = {}) {
    this.drum(x, y0, z, r * (o.batter || 1), r, y1 - y0, n, o.cap !== false, 0.8, !!o.sole);
    if (this.zone) { const P = Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * r, z + Math.sin(i / n * Math.PI * 2) * r]); this.zone.prism(P, y0, y1 - 0.01); if (o.floor !== false) for (const f of this.zone.prism(P, 0, 0, y1)) f.high = !!o.high; }
    return this;
  }
  /* a timber or an iron from a to b: a square bar, whatever way it runs. Drawn only */
  bar(a, b, r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; for (let i = 0; i < 3; i++) d[i] /= l;
    let u = Math.abs(d[1]) > 0.98 ? [1, 0, 0] : [-d[2], 0, d[0]]; const ul = Math.hypot(...u); u = u.map((q) => q / ul); const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    const c = (p, i, j) => [0, 1, 2].map((k) => p[k] + u[k] * r * i + v[k] * r * j), Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < 4; i++) { const p = Q[i], q = Q[(i + 1) % 4]; this.quad(c(a, ...p), c(a, ...q), c(b, ...q), c(b, ...p)); }
    this.quad(c(a, ...Q[3]), c(a, ...Q[2]), c(a, ...Q[1]), c(a, ...Q[0])); this.quad(c(b, ...Q[0]), c(b, ...Q[1]), c(b, ...Q[2]), c(b, ...Q[3])); return this;
  }
  /* a parapet from a to b on a floor at `y` (a number, or [y at a, y at b]): a low wall and its teeth, each stood on. `skip(x, z)`: left out there */
  parapet(a, b, y, o = {}) {
    const [ux, uz, l] = dirOf(a, b), yaw = yawOf(a, b), n = Math.max(1, Math.round(l / (o.pitch || 2.5))), p = l / n, w = o.wide || 0.27, h = o.high || 0.95, t = o.tooth === undefined ? 0.95 : o.tooth, ya = Array.isArray(y) ? y[0] : y, yb = Array.isArray(y) ? y[1] : y;
    for (let i = 0; i < n; i++) {
      const at = (i + 0.5) * p, x = a[0] + ux * at, z = a[1] + uz * at, yy = lerp(ya, yb, at / l), tilt = Math.abs(yb - ya) / l * p; if (o.skip && o.skip(x, z)) continue;
      this.block(x, yy - 0.3 - tilt / 2, yy + h, z, p / 2 + 0.01, w, yaw, { high: true, skip: 2 });
      if (t > 0 && !(o.gone && this.rnd() < o.gone)) this.block(x, yy + h - 0.05, yy + h + t, z, p * 0.29, w, yaw, { high: true, skip: 2 });
    }
    return this;
  }
  /* a flight from (x, z) at y0, `run` metres the way `yaw` faces (its own +x), up to y1; `s` is the stair's own mesh, whose
     treads are drawn, and this one holds the mass under them */
  stair(s, x, z, yaw, run, half, y0, y1, o = {}) {
    const c = Math.cos(yaw), q = Math.sin(yaw), n = Math.max(2, Math.round((y1 - y0) / 0.21)), P = (a, b) => [x + a * c + b * q, z - a * q + b * c];
    for (let i = 0; i < n; i++) { const [px, pz] = P((i + 0.5) / n * run, 0), top = y0 + (i + 1) / n * (y1 - y0), lo = o.thin ? top - o.thin : (o.from === undefined ? y0 - 1.2 : o.from); s.box(px, (top + lo) / 2, pz, run / n / 2 + 0.004, (top - lo) / 2, half, yaw, 0.85, o.thin ? 0 : 2); }
    if (this.zone) {
      const [mx, mz] = P(run / 2, 0); this.zone.floor(mx, mz, run / 2, half, yaw, (lx) => lerp(y0, y1, Math.max(0, Math.min(1, (lx + run / 2) / run))) + (y1 - y0) / n / 2);
      const k = Math.max(1, Math.round(run / 1)); for (let i = 0; i < k; i++) { const [px, pz] = P((i + 0.5) / k * run, 0), top = lerp(y0, y1, i / k); this.zone.box(px, pz, run / k / 2, half, yaw, o.thin ? top - o.thin : (o.from === undefined ? y0 - 1.2 : o.from), top - 0.02); }
    }
    return this;
  }
  /* the footing of a pointed roof as it is drawn: round, or square, `r` across at y0 and nothing at y1 */
  peak(x, z, r, y0, y1, square = false) {
    const zone = this.zone, n = 6, h = y1 - y0; if (!zone) return this; const f = zone.floor(x, z, r, r, 0, (a, b) => y0 + h * Math.max(0, 1 - (square ? Math.max(Math.abs(a), Math.abs(b)) : Math.hypot(a, b)) / r)); if (!square) f.in = (a, b) => a * a + b * b <= r * r;
    for (let k = 0; k < n; k++) { const q = r * (1 - (k + 1) / n) + 0.05, a = y0 + h * k / n - 0.05, b = y0 + h * (k + 1) / n - 0.1; if (square) zone.box(x, z, q, q, 0, a, b); else zone.circle(x, z, q, a, b); }
    return this;
  }
  done(name, two = false) { const m = this.mesh(name); if (two) m.material = twoSided(); return m; }
}
/* the lowest ground under a line, for a foot to stand in */
export const lowest = (a, b, w = 3) => { let y = 1e9; const [ux, uz, l] = dirOf(a, b); for (let t = 0; t <= 1.001; t += 1 / Math.max(2, Math.ceil(l / 3))) for (const k of [-w, 0, w]) y = Math.min(y, heightAt(a[0] + ux * l * t - uz * k, a[1] + uz * l * t + ux * k)); return y; };
/* a sign on an iron arm out from a wall: a picture and no word. At (x, y, z), its arm along `yaw` (+x), the board hung under it */
export const PICTURES = {
  tower: [['wall', 0, -0.02, 0.13, 0.2], ['wall', -0.1, 0.22, 0.035, 0.05], ['wall', 0, 0.22, 0.035, 0.05], ['wall', 0.1, 0.22, 0.035, 0.05], ['black', 0, -0.13, 0.04, 0.09]],
  anchor: [['iron', 0, 0, 0.028, 0.22], ['iron', 0, 0.13, 0.11, 0.025], ['iron', 0, -0.2, 0.17, 0.028], ['iron', -0.16, -0.14, 0.028, 0.06], ['iron', 0.16, -0.14, 0.028, 0.06], ['iron', 0, 0.24, 0.05, 0.03]],
  jug: [['blue', -0.02, -0.04, 0.12, 0.15], ['blue', -0.02, 0.14, 0.08, 0.05], ['blue', 0.14, 0, 0.03, 0.09], ['blue', 0.11, 0.07, 0.03, 0.025]],
  rope: [['rope', 0, 0.14, 0.17, 0.035], ['rope', 0, -0.14, 0.17, 0.035], ['rope', -0.17, 0, 0.035, 0.14], ['rope', 0.17, 0, 0.035, 0.14], ['rope', 0, 0, 0.09, 0.03]],
  sail: [['iron', -0.02, 0, 0.018, 0.24], ['white', 0.08, 0.05, 0.08, 0.15], ['white', -0.09, 0.02, 0.05, 0.12], ['wood', 0, -0.2, 0.17, 0.035]],
  fish: [['blue', -0.03, 0, 0.13, 0.06], ['blue', -0.03, 0, 0.09, 0.09], ['blue', 0.15, 0, 0.03, 0.1], ['black', -0.12, 0.02, 0.012, 0.012]],
  lamp: [['iron', 0, 0.17, 0.09, 0.03], ['gold', 0, 0, 0.08, 0.13], ['iron', 0, -0.16, 0.1, 0.03]],
  star: [['gold', 0, 0, 0.045, 0.23], ['gold', 0, 0, 0.23, 0.045], ['gold', 0, 0, 0.1, 0.1]],
  crate: [['wood', 0, 0, 0.18, 0.18], ['iron', 0, 0.1, 0.18, 0.018], ['iron', 0, -0.1, 0.18, 0.018]],
  chain: [['iron', -0.12, 0.06, 0.1, 0.02], ['iron', -0.12, -0.06, 0.1, 0.02], ['iron', 0.12, 0.06, 0.1, 0.02], ['iron', 0.12, -0.06, 0.1, 0.02], ['iron', 0, 0, 0.09, 0.02], ['iron', -0.21, 0, 0.02, 0.06], ['iron', 0.21, 0, 0.02, 0.06]],
  key: [['gold', -0.13, 0, 0.07, 0.07], ['gold', 0.06, 0, 0.14, 0.022], ['gold', 0.14, -0.06, 0.02, 0.05], ['gold', 0.07, -0.05, 0.02, 0.04]],
  gull: [['white', 0, 0, 0.06, 0.05], ['white', -0.12, 0.05, 0.09, 0.025], ['white', 0.12, 0.05, 0.09, 0.025], ['gold', 0, -0.07, 0.02, 0.02]],
  bell: [['gold', 0, 0.03, 0.08, 0.12], ['gold', 0, -0.1, 0.14, 0.035], ['iron', 0, -0.17, 0.025, 0.035]],
};
export function sign(M, x, y, z, yaw, what) {
  const c = Math.cos(yaw), s = Math.sin(yaw), P = (a, h) => [x + a * c, y + h, z - a * s]; M.ink(C.iron, 0, 0.05).bar(P(0, 0), P(1.15, 0), 0.028); M.bar(P(0, -0.42), P(0.55, 0), 0.02); M.bar(P(0.4, 0), P(0.4, -0.12), 0.012); M.bar(P(1, 0), P(1, -0.12), 0.012);
  const [bx, by, bz] = P(0.7, -0.45); M.ink(0xb7a684, WD, 0.1).box(bx, by, bz, 0.36, 0.34, 0.03, yaw); M.ink(C.wood, WD, 0.1).box(bx, by + 0.34, bz, 0.4, 0.03, 0.05, yaw); M.box(bx, by - 0.34, bz, 0.4, 0.03, 0.05, yaw);
  for (const [k, u, v, a, b] of PICTURES[what] || []) for (const f of [-1, 1]) M.ink(C[k], 0, 0.05).box(bx + u * f * c + f * 0.036 * s, by + v, bz - u * f * s + f * 0.036 * c, a, b, 0.01, yaw);
}
/* a plain shut door in a stone frame, on a wall at (x, z) whose face looks the way `yaw` does (+z of its own) */
export function door(M, x, y, z, yaw, w = 0.75, h = 2.4, hex = C.door) {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (a, b) => [x + a * c + b * s, z - a * s + b * c], bx = (a, yy, b, hx, hy, hz) => { const [px, pz] = at(a, b); M.box(px, yy, pz, hx, hy, hz, yaw); };
  M.ink(C.coping, S, 0.06); bx(-w - 0.16, y + h / 2, 0.08, 0.17, h / 2, 0.14); bx(w + 0.16, y + h / 2, 0.08, 0.17, h / 2, 0.14); bx(0, y + h + 0.17, 0.08, w + 0.36, 0.18, 0.17); bx(0, y - 0.1, 0.2, w + 0.3, 0.1, 0.3);
  const n = Math.max(3, Math.round(w * 2 / 0.3)); for (let i = 0; i < n; i++) { M.ink(hex, WD, 0.2); bx(lerp(-w, w, (i + 0.5) / n), y + h / 2, 0.04, w / n - 0.012, h / 2, 0.05); }
  M.ink(C.iron, 0, 0.05); bx(0, y + h * 0.24, 0.1, w * 0.95, 0.05, 0.02); bx(0, y + h * 0.78, 0.1, w * 0.95, 0.05, 0.02); bx(w * 0.62, y + h * 0.48, 0.12, 0.05, 0.09, 0.03);
}
/* a window: a frame, a dark pane that is lit by night where `lit`, and a bar or two */
export function pane(M, x, y, z, yaw, w = 0.4, h = 0.6, lit = false) {
  const c = Math.cos(yaw), s = Math.sin(yaw), P = (b) => [x + b * s, z + b * c]; let [a, q] = P(0.04); M.ink(C.coping, S, 0.05).box(a, y, q, w + 0.14, h + 0.14, 0.06, yaw); [a, q] = P(0.1); M.ink(lit ? 0xffc766 : 0x20262a, lit ? SURF.window : 0, 0).box(a, y, q, w, h, 0.02, yaw); [a, q] = P(0.13); M.ink(C.iron, 0).box(a, y, q, 0.025, h, 0.02, yaw).box(a, y, q, w, 0.025, 0.02, yaw);
}
