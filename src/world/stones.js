// The sinking stones (Session 3390; backlog 1.14, "a stretch only the sprint makes"): a line of old piers of granite
// going up An Dearg from its east bank, upstream of the bridge, to a crag that stands in the stream with a chest on
// it. Tread on one and it gives a little; a moment later it goes down under the river, and the rest follow it one
// after another, outward from the one trodden, faster than a sprint and slower than the wind's run (SWIFT,
// actors/player.js). After a while they come up again. Where everything stands is worked out here from the river's own
// line (`STONES`, `LINE`); nothing of it is saved, and every height is read off the game's clock.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { rng } from '../core/util.js';
import { G, say } from '../game/ctx.js';

const Z = Zones.vale, H = (x, z) => Land.heightAt(x, z);

/* `z0`: the river is met where its line passes this far north. From `out` metres east of its middle there, at the
   bank's foot, one straight line goes up the river and `angle` in toward its middle: `quay` stones that stand fast,
   `step` apart and near enough touching, the run at it; then `n` piers that sink, each `pitch` from the last with
   a metre of water between. (Straight, because the wind's run turns
   slowly: a line with a bend in it cannot be run at 18 m/s.) Their tops climb from the bank's height to `end`, a step
   under the crag's `top`. The crag is `len` long and `hw` to each side, its last `wall` metres standing `high` over
   the rest: what stops one who comes at the wind's pace.
   The rule: the pier trodden dips `dip` at once; `lead` seconds later it sinks, and the sinking spreads from it at
   `wave` m/s, each pier `sink` seconds going down to `under` below the water. `hold` seconds after the last is down
   they rise, `rise` seconds each, in the order they sank. A sprint is 7.3 m/s and the wind's run 18: every number
   here is a first guess */
export const STONES = { z0: -150, quay: 5, n: 14, pitch: 2.9, step: 2.6, out: 5.4, angle: 0.105, end: 5.25, top: 5.4, len: 9, hw: 1.7, wall: 2, high: 2.3,
  dip: 0.1, lead: 0.5, wave: 12, sink: 0.55, under: 1.7, hold: 5, rise: 1.6 };

/* the line, from the river's (the vale's, whatever is loaded): every stone's middle, quay and piers, and how far along
   it lies; the yaw of one who runs it; the crag's middle; and where one stands to run at it, on the quay's first stone */
export const LINE = (() => {
  const S = STONES, Rv = Land.RIVER; let i0 = 0;
  for (let i = 0; i < Rv.length; i++) if (Math.abs(Rv[i].z - S.z0) < Math.abs(Rv[i0].z - S.z0)) i0 = i;
  /* upstream, as the river lies over the line's length */
  let j = i0, a = 0; while (j > 0 && a < S.quay * S.step + S.n * S.pitch + S.len) { a += Math.hypot(Rv[j - 1].x - Rv[j].x, Rv[j - 1].z - Rv[j].z); j--; }
  const O = Rv[i0], l = Math.hypot(Rv[j].x - O.x, Rv[j].z - O.z), ux = (Rv[j].x - O.x) / l, uz = (Rv[j].z - O.z) / l, ex = -uz, ez = ux;
  const c = Math.cos(S.angle), sn = Math.sin(S.angle), dx = ux * c - ex * sn, dz = uz * c - ez * sn, yaw = Math.atan2(-dx, -dz);
  const all = []; for (let k = 0; k < S.quay + S.n; k++) { const s = k < S.quay ? k * S.step : (S.quay - 1) * S.step + (S.step + S.pitch) / 2 + (k - S.quay) * S.pitch; all.push({ k, x: O.x + ex * S.out + dx * s, z: O.z + ez * S.out + dz * s, s }); }
  const last = all[all.length - 1], gap = 1.35;
  return { all, yaw, dx, dz, crag: { x: last.x + dx * (gap + S.len / 2), z: last.z + dz * (gap + S.len / 2), yaw }, start: [all[0].x, all[0].z, yaw] };
})();

const greys = [0x8e887a, 0x979081, 0x857f71, 0x9d9686, 0x7f7a6d];   /* the tors' granite (world/build.js, `tor`) */
/* one weathered block between b and y, as the tors' are: its edges taken off, so each joint reads as a groove */
function block(M, lx, lz, w, d, b, y, tw, col) {
  const e = Math.min(0.16, (y - b) * 0.2);
  M.ink(col, SURF.plaster, 0.2).box(lx, (y + b) / 2, lz, w, (y - b) / 2 - e, d, tw);
  M.ink(col, SURF.plaster, 0.2).box(lx, y - e / 2, lz, w - e, e / 2, d - e, tw).box(lx, b + e / 2, lz, w - e, e / 2, d - e, tw);
}
/* a stack of them in the frame `M` is set to, from `top` down to `foot`: the top one exactly hx by hz, those under it
   shifted, turned and a little broader as they go down, by `loose` */
function stack(M, R, hx, hz, top, foot, loose, cap = [0.45, 0.65], spread = 0.035) {
  let y = top; const lean = [R.range(-0.04, 0.04) * loose, R.range(-0.04, 0.04) * loose];
  for (let k = 0; y > foot; k++) {
    const t = k === 0 ? R.range(cap[0], cap[1]) : R.range(0.7, 1.4), b = y - t < foot + 0.5 ? foot : y - t, down = top - b;
    const g = k === 0 ? 0 : R.range(-0.16, 0.05) * loose + Math.min(0.4, down * spread);
    const ox = k === 0 ? 0 : R.range(-0.14, 0.14) * loose + lean[0] * down, oz = k === 0 ? 0 : R.range(-0.14, 0.14) * loose + lean[1] * down, tw = k === 0 ? 0 : R.range(-0.13, 0.13) * loose;
    block(M, ox, oz, hx + g, hz + g * R.range(0.7, 1.2), b, y, tw, R.pick(greys));
    y = b;
  }
}
const moss = (M, R, hx, hz, top, n) => { for (let i = 0; i < n; i++) M.ink(R.pick([0x7f8266, 0x858568, 0x777c5e, 0x8c8a72]), SURF.plaster, 0.2).box(R.range(-hx, hx) * 0.75, top + 0.006, R.range(-hz, hz) * 0.75, R.range(0.06, 0.2), 0.008, R.range(0.05, 0.16), R.range(-1.5, 1.5)); };

export class Stones {
  /* `rule`: the numbers a line keeps (STONES' own, or another line's: the old road's slabs, world/oldroad.js, which
     fall to the sea from the air by this same rule; Session 3421) */
  constructor(mesh, piers, rule = STONES) {
    this.mesh = mesh; this.piers = piers; this.rule = rule; this.cycle = null; this.was = piers.map((p) => p.top);
    this.pos = mesh.geometry.attributes.position; this.base = Float32Array.from(this.pos.array);
    for (const p of piers) p.floor.y = () => this.topAt(p.i, G.t);
  }
  /* a pier's top at a time of the clock: where it stands, or as far down as the round in hand has taken it */
  topAt(i, t) {
    const p = this.piers[i], c = this.cycle, S = this.rule; if (!c) return p.top;
    const dip = i === c.from ? S.dip * (1 - Math.exp(-(t - c.t0) * 9)) : 0, drop = p.top - p.water + S.under;
    if (t < c.down[i]) return p.top - dip;
    if (t < c.up[i]) { const k = Math.min(1, (t - c.down[i]) / S.sink); return p.top - dip - (drop - dip) * k * k; }
    const k = Math.min(1, (t - c.up[i]) / S.rise); return p.top - drop * (1 - k * k * (3 - 2 * k));
  }
  /* the pier a body stands on, or -1 */
  under(b) {
    if (!b.grounded) return -1;
    for (const p of this.piers) { const f = p.floor, dx = b.pos.x - f.x, dz = b.pos.z - f.z; if (Math.abs(dx * f.c - dz * f.s) <= f.hx && Math.abs(dx * f.s + dz * f.c) <= f.hz && Math.abs(b.pos.y - this.topAt(p.i, G.t)) < 0.25) return p.i; }
    return -1;
  }
  begin(from, t) {
    const S = this.rule, P = this.piers, far = Math.max(P[from].s, P[P.length - 1].s - P[from].s);
    const down = P.map((p) => t + S.lead + Math.abs(p.s - P[from].s) / S.wave), allDown = t + S.lead + far / S.wave + S.sink;
    this.cycle = { t0: t, from, down, up: down.map((d) => allDown + S.hold + (d - down[from]) * 0.5), said: P.map(() => 0) };
    say('land', G.player.pos, 0.45);
  }
  /* all of them up again, at once (a check's, between two tries) */
  reset() { this.cycle = null; this.draw(G.t); }
  /* each frame: `t` the clock, `b` the player. A round begins when a stone is trodden with all of them up */
  update(t, b, fx) {
    const S = this.rule, P = this.piers; let c = this.cycle;
    if (!c && b && !b.dead && b.zone === 'vale') { const i = this.under(b); if (i >= 0) { this.begin(i, t); c = this.cycle; } }
    if (!c) return;
    let end = 0;
    for (const p of P) {
      const i = p.i;
      /* a stone does not come up under one who is in the water over it: it waits until they have swum off */
      if (b && t > c.down[i] && t < c.up[i] + S.rise * 0.45 && b.pos.y < p.water - 0.5 && Math.hypot(b.pos.x - p.x, b.pos.z - p.z) < (p.r || 2.4)) c.up[i] = t + 1.2;
      end = Math.max(end, c.up[i] + S.rise);
      /* heard and seen going down and coming up: the look only */
      if (c.said[i] < 1 && t >= c.down[i] + S.sink * 0.6) { c.said[i] = 1; say('step_water', p.at, 0.9); if (fx) { fx.wy = p.water; fx.ripple(p.x, p.z, 2.6, 22); spray(fx, p, 26); } }
      if (c.said[i] === 1 && t < c.up[i]) c.said[i] = 1.5;   /* (a rise put off is told again) */
      if (c.said[i] < 2 && c.said[i] >= 1 && t >= c.up[i] + S.rise * 0.35) { c.said[i] = 2; say('step_water', p.at, 0.4); if (fx) { fx.wy = p.water; fx.ripple(p.x, p.z, 1.8, 14); } }
      else if (c.said[i] === 2 && t < c.up[i]) c.said[i] = 1.5;
    }
    this.draw(t);
    if (t >= end) { this.cycle = null; this.draw(t); }
  }
  /* move each pier's stone, and what is solid of it, to where its top is */
  draw(t) {
    const a = this.pos.array; let any = false;
    for (const p of this.piers) {
      const y = this.topAt(p.i, t); if (y === this.was[p.i]) continue;
      const d = y - p.top; for (let v = p.v0; v < p.v1; v++) a[v * 3 + 1] = this.base[v * 3 + 1] + d;
      p.solid.y1 = y - 0.02; if (p.thick) p.solid.y0 = y - p.thick; /* (a slab with air under it: its underside goes with it) */ this.was[p.i] = y; any = true;
    }
    if (any) this.pos.needsUpdate = true;
  }
}
function spray(fx, p, n) {
  const S = fx.soft; if (!S) return;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = 0.4 + Math.random() * 0.9; S.emit(p.x + Math.cos(a) * r, p.water + 0.05, p.z + Math.sin(a) * r, Math.cos(a) * (0.5 + Math.random() * 1.5), 2.5 + Math.random() * 4.5, Math.sin(a) * (0.5 + Math.random() * 1.5), 0.6 + Math.random() * 0.6, 0.05 + Math.random() * 0.05, 0.82, 0.88, 0.9, 0.85, 9.8, 0.4, 0.05); }
}

/* the quay, the piers, the crag; `chest` is what the crag keeps */
export function buildStones(g) {
  const S = STONES, R = rng('stones'), M = new Mesher(3390), L = LINE, piers = [];
  const local = (o, lx, lz) => { const c = Math.cos(o.yaw), s = Math.sin(o.yaw); return [o.x + lx * c + lz * s, o.z - lx * s + lz * c]; };
  const bedAt = (o, hx, hz, lz = 0) => { let b = 1e9; for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) { const [x, z] = local(o, a * hx, lz + c * hz); b = Math.min(b, H(x, z)); } return b; };
  /* the quay's first stone lies in the bank's foot, its top level with the grass on its landward side (the line's left) */
  const q0 = L.all[0], side = local({ ...q0, yaw: L.yaw }, 1.3, 0), top0 = H(side[0], side[1]) + 0.05, N = L.all.length;
  for (const q of L.all) {
    const fast = q.k < S.quay, hx = R.range(1.0, 1.2), hz = fast ? 1.2 : R.range(0.9, 1.0), top = +(top0 + (S.end - top0) * q.k / (N - 1) + (q.k ? R.range(-0.035, 0.035) : 0)).toFixed(3), yaw = L.yaw + R.range(-0.08, 0.08), o = { x: q.x, z: q.z, yaw };
    const water = Land.waterAt(q.x, q.z), v0 = M.p.length / 3;
    M.at(q.x, 0, q.z, yaw); stack(M, R, hx, hz, top, bedAt(o, hx, hz) - 0.7, fast ? 0.7 : 1.3, [0.4, 0.55], fast ? 0.035 : 0); moss(M, R, hx, hz, top, fast ? 7 : 5);
    /* weed and wet where the river stands on it */
    M.ink(0x46503c, SURF.plaster, 0.12).box(0, water + 0.04, 0, hx + 0.05, 0.13, hz + 0.05, R.range(-0.05, 0.05), 0.8);
    const v1 = M.p.length / 3, floor = Z.floor(q.x, q.z, hx + 0.04, hz + 0.1, yaw, top), solid = Z.box(q.x, q.z, hx - 0.03, hz - 0.03, yaw, -30, top - 0.02);
    if (!fast) piers.push({ i: piers.length, x: q.x, z: q.z, s: q.s, top, water, at: { x: q.x, y: water, z: q.z }, v0, v1, floor, solid });
  }
  /* the crag: two lengths of it at one height, and a third standing over them at the far end */
  const C = L.crag, low = (S.len - S.wall) / 2, segs = [[S.len / 2 - low / 2, low / 2, 0], [S.len / 2 - low * 1.5, low / 2, 0], [-S.len / 2 + S.wall / 2, S.wall / 2, S.high]];
  for (const [lz, hz, up] of segs) {
    const hx = S.hw + R.range(-0.1, 0.2), [x, z] = local(C, 0, lz), top = S.top + up;
    M.at(x, 0, z, C.yaw); stack(M, R, hx, hz, top, bedAt(C, hx, hz, lz) - 0.7, 0.8, [0.8, 1.2]); moss(M, R, hx, hz, top, 9);
    M.ink(0x46503c, SURF.plaster, 0.12).box(0, 0.04, 0, hx + 0.34, 0.13, hz + 0.06, 0, 0.8);
    Z.floor(x, z, hx, hz + 0.01, C.yaw, top); Z.box(x, z, hx - 0.02, hz, C.yaw, -30, top - 0.02);
  }
  /* on the bank: two short stones leaning either side of the way onto the quay */
  for (const lz of [-0.2, 2.2]) { const [x, z] = local({ ...q0, yaw: L.yaw }, 2.2, lz), y = H(x, z); M.at(x, y, z, L.yaw + 0.3 + lz * 0.4); { const h = R.range(0.95, 1.2); M.ink(R.pick(greys), SURF.plaster, 0.2).box(0, h / 2 - 0.2, 0, 0.3, h / 2 + 0.2, 0.2).box(0.03, h + 0.06, 0, 0.24, 0.07, 0.16, 0.2); } Z.circle(x, z, 0.34, y - 1, y + 1.0); }
  const mesh = M.mesh('stones'); g.add(mesh);
  const st = new Stones(mesh, piers);
  const [cx, cz] = local(C, 0.75, -S.len / 2 + S.wall + 0.75);
  st.chest = { id: 'stones', x: cx, z: cz, yaw: C.yaw + Math.PI, reach: 3 };   /* only a power reaches it: filled by the rule (game/loot.js) */
  return st;
}
