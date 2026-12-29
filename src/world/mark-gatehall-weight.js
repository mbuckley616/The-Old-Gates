/* global THREE */
/* The hall of the gate of stone (Session 4033): a weight on its chain, and the mountain's foot at the other end of it.
   `Weight`   a house of stone 19.2 m every way hung on a chain that goes up over two wheels under the roof and down to a staple in the block he holds. Its roof is a floor and it has a room in it. It is a
              `Deck` (world/deck.js), so whoever is on it goes with it. `y` is its roof's height: write it (`to`) and the chain runs, the wheels turn
   `Foot`     what he holds. `to(y)` puts its underside there: what is drawn, what is solid, and what he is told of it (`HERE.load`, actors/titan.js)
   What makes a weight come down is not here: each has a lesson of its own (mark-gatehall-first.js) */
import { G } from '../game/ctx.js';
import { Hew, Runes, KINDS, hewn, ownLight } from './mark-loch-stone.js';
import { HERE as AT, INK } from './mark-gatehall-shell.js';
import { ID, HALL, LOAD, SIDE, DEEP } from './mark-gatehall-plan.js';
import { HERE as HIS } from '../actors/titan.js';
import { lambert } from '../render/shared.js';
import { Deck } from './deck.js';

const hypot = Math.hypot, HALF = Math.PI / 2, IRON = 0x3a3632, BAND = [-9.2, -11.6], S0 = (n) => { const S = new Hew(4033 + n); S.in(AT); return S; }, PITCH = 3.1, APEX = 10.6, _o = new THREE.Vector3(), _e = new THREE.Euler(), WHEEL = 6.6, WHY = HALL.top - 9;
/* a chain that stands up from 0: links a stride long, turn about. How much of it is drawn is said with `show` */
export class Chain {
  constructor(len, name) {
    const S = S0(7), n = Math.ceil(len / PITCH) + 1; S.ink(0x3a3632, KINDS.door); for (let i = 0; i < n; i++) { const y = i * PITCH, t = i % 2, b = (a0, a1, y0, y1) => (t ? S.block(-0.3, 0.3, y0, y1, a0, a1, 0.14) : S.block(a0, a1, y0, y1, -0.3, 0.3, 0.14)); b(-1.15, -0.55, y - 0.4, y + 3.6); b(0.55, 1.15, y - 0.4, y + 3.6); b(-0.6, 0.6, y - 0.55, y + 0.1); b(-0.6, 0.6, y + 3.1, y + 3.75); }
    this.mesh = S.mesh(name, hewn(true)); this.per = this.mesh.geometry.attributes.position.count / n; this.n = n; this.mesh.castShadow = false;
  }
  show(len) { this.mesh.geometry.setDrawRange(0, Math.min(this.n, Math.max(0, Math.round(len / PITCH))) * this.per); return this; }
}
const wheel = (n) => { const S = S0(n); for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); S.in((x, y, z) => [c * x - s * y, s * x + c * y, z]); S.ink(0x3f3a35, KINDS.door); S.block(WHEEL - 1.5, WHEEL - 0.2, -1.05, 1.05, -0.8, 0.8, 0.1); for (const q of [-1, 1]) S.block(WHEEL - 1.7, WHEEL + 0.7, -1.08, 1.08, q * 1.1 - 0.3, q * 1.1 + 0.3, 0.1); if (i % 5 === 0) S.block(0.6, WHEEL - 1.4, -0.5, 0.5, -0.5, 0.5, 0.12); } S.in(AT); S.block(-0.9, 0.9, -0.9, 0.9, -2.6, 2.6, 0.2); const m = S.mesh('mark:gatehall:wheel', hewn(true)), g = new THREE.Group(); g.add(m); return g; };

let LAMP = null;
export class Weight {
  constructor(row, g, zone) {
    this.row = row; this.y = this.y0 = row.top[0]; this.tip = [0, 0]; this.light = ownLight(0.16); this.group = new THREE.Group(); this.group.name = 'mark:gatehall:weight:' + row.n; g.add(this.group);
    const d = this.deck = new Deck('mark-gatehall:' + row.n, ID, { out: (x, z) => Math.max(Math.abs(x), Math.abs(z)) - SIDE, reach: 27, low: -8.4, floor: -8.4 }); this.zone = zone; this.solids(d.body);
    /* its chain, up to the first wheel, over the second, and down to the staple */
    const [sx, sz] = row.staple, dx = sx - row.x, dz = sz - row.z, l = hypot(dx, dz), ux = dx / l, uz = dz / l, yaw = Math.atan2(-uz, ux); this.up = new Chain(WHY - row.top[1], 'mark:gatehall:chain'); this.rope = new THREE.Group(); this.rope.add(this.up.mesh); g.add(this.rope); { const low = new Chain(PITCH * 2, 'mark:gatehall:chain'); low.show(PITCH * 3); this.group.add(low.mesh); }
    this.wheels = [[row.x + ux * WHEEL, row.z + uz * WHEEL], [sx - ux * WHEEL, sz - uz * WHEEL]].map(([x, z], i) => { const w = wheel(20 + i); w.position.set(x, WHY, z); w.rotation.y = yaw; g.add(w); return w; });
    this.over = new Chain(l - WHEEL * 2 + PITCH * 4, 'mark:gatehall:chain'); const o = this.along = new THREE.Group(); o.position.set(row.x + ux * (WHEEL - PITCH * 2), WHY + WHEEL + 0.1, row.z + uz * (WHEEL - PITCH * 2)); o.rotation.set(0, yaw, -Math.PI / 2, 'YXZ'); o.add(this.over.mesh); g.add(o); this.dir = [ux, uz]; this.from = o.position.clone(); this.over.show(l - WHEEL * 2 + PITCH * 2);
    this.down = new Chain(WHY - LOAD.at[0] - 9, 'mark:gatehall:chain'); this.end = new THREE.Group(); this.end.position.set(sx, 0, sz); this.end.add(this.down.mesh); g.add(this.end); this.to(this.y, true);
  }
  /* put at a height, leant by `tip` (about its own x, about its own z) from where its four rods meet, which stays where it is. `jump`: with nobody carried */
  to(y, jump = false) {
    const { row, deck } = this; this.y = y; const v = _o.set(0, -APEX, 0).applyEuler(_e.set(this.tip[0], row.yaw, this.tip[1], 'YXZ')), x = row.x + v.x, z = row.z + v.z, h = y + APEX + v.y; deck.set(x, h, z, row.yaw, this.tip[0], this.tip[1], jump); this.group.position.set(x, h, z); this.group.rotation.copy(_e); this.rope.position.set(row.x, y + PITCH * 3, row.z);
    const run = this.y0 - y; this.up.show(WHY - y - PITCH * 3); for (const w of this.wheels) w.children[0].rotation.z = run / WHEEL, w.children[0].matrixAutoUpdate = true; const k = ((-run % (PITCH * 2)) + PITCH * 2) % (PITCH * 2); this.along.position.set(this.from.x + this.dir[0] * k, this.from.y, this.from.z + this.dir[1] * k);
  }
  /* the staple's end of it, as the block stands */
  hang(load) { this.end.position.y = load + 9; this.down.show(WHY - load - 9); }
  /* its outline, `k` of the way out, at an angle */
  rim(a, k = 1) { const n = this.row.square, c = Math.cos(a), s = Math.sin(a), r = k * SIDE / Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), 1 / n); return [c * r, s * r]; }
  within(x, z, k = 1) { const n = this.row.square, s = SIDE * k; return Math.pow(Math.abs(x / s), n) + Math.pow(Math.abs(z / s), n) <= 1; }
  /* which of its four sides has no window (0 is +x, then +z, -x, -z): the one to the wall it hangs by */
  get blind() { return this.row.blind; }
  lit(a) { const q = Math.round(a / HALF) % 4, off = Math.abs(a - Math.round(a / HALF) * HALF); return (q + 4) % 4 !== this.blind && off < 0.262; }
  /* what is solid of it, in its own space: the roof about its hatch, the room's floor and walls with a window in three of them, the stair, and the stone under them step by step */
  solids(b) {
    const s = SIDE, F = (x0, x1, z0, z1, y, k) => { const x = (x0 + x1) / 2, z = (z0 + z1) / 2, f = b.floor(x, z, (x1 - x0) / 2, (z1 - z0) / 2, 0, y, true); if (k) f.in = (lx, lz) => this.within(x + lx, z + lz, k); return f; }, B = (x0, x1, y0, y1, z0, z1) => b.box((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, y0, y1), g = s + 0.13, m = 7.6;
    /* (its floor laps over the four centimetres between it and a walk: whoever stepped across them was in the air for that step) */
    for (const [x0, x1, z0, z1] of [[-g, g, -5.6, g], [-g, g, -g, -8.1], [-g, -7.4, -8.1, -5.6], [-0.9, g, -8.1, -5.6]]) { F(x0, x1, z0, z1, 0, 1.014); if (z0 > -8 || x0 > -1) B(Math.max(-m, x0), Math.min(m, x1), -1.2, -0.06, Math.max(-m, z0), Math.min(m, z1)); }
    b.floor(0, -0.05, 8, 8.05, 0, -8.4); b.floor(-0.2, -6.85, 7.2, 1.25, 0, (x) => -8.4 * (x + 7.2) / 14.4); B(-7.6, -1, -8.4, -4.6, -5.75, -5.45);
    /* its skin, a piece to every fifteen degrees */
    for (let i = 0; i < 24; i++) {
      const a = (i + 0.5) * Math.PI / 12, p = this.rim(a - Math.PI / 24, 0.915), q = this.rim(a + Math.PI / 24, 0.915), dx = q[0] - p[0], dz = q[1] - p[1], w = (y0, y1, k = 1, d = 0.78) => b.box((p[0] + q[0]) / 2 * k, (p[1] + q[1]) / 2 * k, Math.hypot(dx, dz) / 2 * k + 0.02, d, Math.atan2(-dz, dx), y0, y1);
      if (this.lit(a)) { w(-8.5, -7.35); w(-2.4, -0.06); } else w(-8.5, -0.06); if (this.kerbed(a)) w(-0.3, 1, 1.045, 0.36);
    }
    const ring = (k) => [...Array(24)].map((_, i) => this.rim((i + 0.5) * Math.PI / 12, k)); b.prism(ring(0.995), -9.1, -8.46); b.prism(ring(0.95), BAND[1], -9.1); let y = BAND[1]; const R = this.row.body; for (let i = 0; i < R.length; i++) { if (R[i][0] < y) { b.prism(ring((R[i][1] + (i ? R[i - 1][1] : 1)) / 2), R[i][0], y); y = R[i][0]; } }
    B(-1.3, 1.3, 0, 1.9, -1.3, 1.3); B(-1.55, 1.55, -8.4, -4.1, -1.55, 1.55); B(-7.4, -0.9, 0, 0.9, -5.75, -5.45);
  }
  /* and while it goes down that is closed too: four stones stand up out of its rim, and go back as it comes to rest (Session 4091: whoever walked off it on its way was between it and the walk, and fell) */
  shut(on) { this.closed = on; }
  lip(dt, p) {
    const q = this.gate; if (!q) return; const to = this.closed ? 1 : 0; if (q.k !== to) { q.k = Math.max(0, Math.min(1, q.k + (to ? dt * 2.2 : -dt * 1.4))); q.g.visible = q.k > 0; q.g.position.y = q.k - 1; q.it.y1 = q.k; }
    /* (whoever is just stepping over it as it comes up is brought in, not put out) */
    if (to && p && p.deck === this.deck && Math.abs(p.pos.y - this.y) < 1.5) { const l = this.deck.local(p.pos, _o), w = (this.blind ? l.z : l.x) - SIDE * 0.925 + 0.55; if (w > 0) { l[this.blind ? 'z' : 'x'] -= Math.min(w, dt * 10); this.deck.world(l.x, l.y, l.z, _o); p.pos.x = _o.x; p.pos.z = _o.z; } }
    q.it.dead = q.k < 0.4;
  }
  open() { this.closed = false; if (this.gate) { this.gate.k = 0; this.gate.g.visible = false; this.gate.it.dead = true; } }
  /* the parapet goes round but where one comes on to it */
  kerbed(a) { const [x, z] = this.rim(a), k = this.blind; return !((k ? z : x) > SIDE * 0.8 && Math.abs(k ? x : z) < this.row.gap); }
  /* and what is drawn of it: one mass, hewn and worn, and not laid of stones */
  *build() {
    const S = S0(this.row.n), N = 48, TAU = Math.PI * 2, n0 = (i, j) => { const v = Math.sin((((i % N) + N) % N) * 12.9898 + j * 78.233 + this.row.n * 17.1) * 43758.5453; return v - Math.floor(v); };
    const rows = [[0, 0.988], [-0.5, 1], [-1.4, 1], [-2.4, 1], [-4.1, 1], [-5.7, 1], [-7.35, 1], [-8.9, 1], [BAND[0], 0.952], [BAND[1], 0.952], [BAND[1] - 0.3, 1], ...this.row.body], at = (i, j) => { const [y, k] = rows[j], w = j < 3 || j === 8 || j === 9 ? 0 : 0.022 * n0(i, j) + 0.012 * n0(i >> 2, j + 50), q = this.rim(i / N * TAU, k * (1 - w)); return [q[0], y - (j > 10 ? 0.12 * n0(i, j + 9) : 0), q[1]]; };
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < N; i++) {
      const a = (i + 0.5) / N * TAU; if (j >= 3 && j <= 5 && this.lit(a)) continue; const V = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], tread = Math.abs(rows[j][0] - rows[j + 1][0]) < 0.2; S.ink(j === 8 ? INK.back : j < 2 ? INK.band : INK.pier, KINDS.rock); const u = i * 1.25, m = tread ? [0, 0, 0] : [0, V[0][1], 0]; S.quad(...V, m, (0.86 + 0.24 * n0(i >> 1, j + 20)) * (tread ? 0.7 : 1), [u, V[0][1]], [u + 1.25, V[1][1]], [u + 1.25, V[2][1]], [u, V[3][1]]);
    } yield;
    { const j = rows.length - 1; for (let i = 0; i < N; i++) S.tri(at(i, j), at(i + 1, j), [0, rows[j][0] - 0.05, 0], [0, 0, 0], 0.7, [i, 0], [i + 1, 0], [i, 5]); }
    /* the room's own walls, from inside */
    S.ink(INK.back, KINDS.rock); for (let i = 0; i < N; i++) { const a = (i + 0.5) / N * TAU, out = this.rim(a, 2); for (const [y0, y1] of [[-8.4, -7.35], [-7.35, -2.4], [-2.4, -1.2]]) { if (y0 === -7.35 && this.lit(a)) continue; const p = this.rim(i / N * TAU, 0.835), q = this.rim((i + 1) / N * TAU, 0.835); S.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], [out[0], (y0 + y1) / 2, out[1]], 1, [i, y0], [i + 1, y0], [i + 1, y1], [i, y1]); } } yield;
    /* its windows: set in frames, and closed at the head as every arch of this gate is */
    for (let k = 0; k < 4; k++) { if (k === this.blind) continue; const c = Math.round(Math.cos(k * HALF)), e = Math.round(Math.sin(k * HALF)); S.in((u, y, d) => [c * (SIDE - d) - e * u, y, e * (SIDE - d) + c * u]); S.ink(INK.band, KINDS.cut); for (const q of [-1, 1]) { S.block(q > 0 ? 2.05 : -3.1, q > 0 ? 3.1 : -2.05, -7.6, -2.3, -0.22, 1.75, 0.12); for (let i = 0; i < 2; i++) S.block(q > 0 ? 2.2 - (i + 1) * 0.72 : -2.2, q > 0 ? 2.2 : -2.2 + (i + 1) * 0.72, -4.3 + i * 0.95, -3.35 + i * 0.95, -0.05, 1.6, 0.08); } S.block(-3.3, 3.3, -8.25, -7.35, -0.4, 1.75, 0.14); S.block(-3.2, 3.2, -2.45, -1.55, -0.3, 1.75, 0.14); } S.in(AT); yield;
    /* its top: slabs, and a rim of the mass itself round them */
    S.ink(INK.floor, KINDS.pave); const xs = [-7.4, -2.5, 2.5, 7.4], zs = [-5.6, -1, 3.4, 7.9]; for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) S.block(xs[i], xs[i + 1], -1.2, 0, zs[k], zs[k + 1], 0.07); S.block(-0.9, 7.4, -1.2, 0, -8.1, -5.6, 0.07);
    S.ink(INK.band, KINDS.pave); const inn = (q) => [Math.max(-7.4, Math.min(7.4, q[0] * 0.9)), 0, Math.max(-8.1, Math.min(7.9, q[1] * 0.9))]; for (let i = 0; i < N; i++) { const p = this.rim(i / N * TAU, 0.988), q = this.rim((i + 1) / N * TAU, 0.988), a = inn(p), b = inn(q); S.quad([p[0], 0, p[1]], [q[0], 0, q[1]], b, a, [0, -5, 0], 0.95, p, q, [b[0], b[2]], [a[0], a[2]]); }
    for (let i = 0; i < 24; i++) { const a = (i + 0.5) * Math.PI / 12; if (!this.kerbed(a)) continue; const h = 0.9 + 0.2 * n0(i, 77), w = Math.PI / 24 * 0.98, c = [[a - w, 0.915], [a + w, 0.915], [a + w, 0.995], [a - w, 0.995]].map(([t, k]) => this.rim(t, k)); S.ink(i % 2 ? INK.band : INK.pier, KINDS.cut); S.hexa([...c.map((q) => [q[0], -0.05, q[1]]), ...c.map((q) => [q[0] * 0.992, h, q[1] * 0.992])], 0.95 + 0.1 * n0(i, 5)); } yield;
    S.ink(INK.floor, KINDS.pave); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) S.block(-7.6 + i * 3.8, -3.8 + i * 3.8, -8.9, -8.4, -8.1 + k * 3.95, -4.15 + k * 3.95, 0.05);
    S.ink(INK.walk, KINDS.pave); for (let i = 0; i < 28; i++) { const x = 7 - i * 0.514, y = -8.4 + (i + 1) * 0.3; S.block(x - 0.53, x, y - 0.7, y, -8.1, -5.6, 0.03); } S.ink(INK.pier, KINDS.cut); S.block(-7.5, -1, -4.5, -1.2, -5.75, -5.45, 0.06); S.block(-7.4, -0.9, 0, 0.9, -5.75, -5.45, 0.06);
    /* where its chain is fast: a block on the roof with a staple in it; and four straps of iron, over the rim and down the corners to its foot, that the four rods take hold of */
    S.ink(INK.pier, KINDS.cut); S.block(-1.3, 1.3, 0, 1.9, -1.3, 1.3, 0.2); S.block(-1.55, 1.55, -8.4, -6.85, -1.55, 1.55, 0.2); S.ink(IRON, KINDS.door); S.block(-0.35, 0.35, -7, -1, -0.35, 0.35, 0.12);
    for (let i = 0; i < 4; i++) for (const [x, z] of [[-1.4, -1.4 + i * 0.94], [1.4, -1.4 + i * 0.94], [-1.4 + i * 0.94, -1.4], [-1.4 + i * 0.94, 1.4]]) S.block(x - 0.07, x + 0.07, -6.95, -4.2, z - 0.07, z + 0.07, 0.03); S.block(-1.55, 1.55, -4.35, -4.1, -1.55, 1.55, 0.05);
    const R45 = Math.hypot(...this.rim(HALF / 2)), foot = R45 * 0.9 / Math.SQRT2, lean = (foot - 0.7) / 10.4;
    for (const e of [-1, 1]) for (const q of [-1, 1]) { const D = e / Math.SQRT2, H = q / Math.SQRT2, P = (r, y, t) => [D * r - H * t, y, H * r + D * t], seg = (r0, y0, r1, y1, nr, ny) => { const w = 0.62, o = 0.2; S.hexa([P(r0, y0, -w), P(r0, y0, w), P(r1, y1, w), P(r1, y1, -w), P(r0 + nr * o, y0 + ny * o, -w), P(r0 + nr * o, y0 + ny * o, w), P(r1 + nr * o, y1 + ny * o, w), P(r1 + nr * o, y1 + ny * o, -w)]); };
      S.in((a, b, c) => [e * (foot - b * lean) + a, b + 0.2, q * (foot - b * lean) + c]); S.block(-0.24, 0.24, 0, 10.4, -0.24, 0.24, 0.08); S.in(AT); S.block(e * foot - 0.55, e * foot + 0.55, -0.05, 0.5, q * foot - 0.55, q * foot + 0.55, 0.12); seg(R45 * 0.8, -0.05, R45 + 0.12, -0.05, 0, 1); seg(R45 - 0.02, 0.12, R45 - 0.02, BAND[0] + 0.3, 1, 0); seg(R45 - 0.02, BAND[0] + 0.3, R45 - 0.02, BAND[1] - 0.3, 1, 0); seg(R45 - 0.02, BAND[1] - 0.3, R45 - 0.02, this.row.body[0][0], 1, 0); }
    this.group.add(S.mesh('mark:gatehall:weight', hewn(true))); yield;
    { const Q = S0(90 + this.row.n), w = this.row.gap, k = this.blind, a = SIDE * 0.925, b = SIDE * 0.99, g = new THREE.Group(); Q.ink(INK.band, KINDS.cut); for (let i = 0; i < 4; i++) { const u0 = -w + i * w / 2 + 0.03, u1 = u0 + w / 2 - 0.06; if (k) Q.block(u0, u1, 0, 1, a, b, 0.05); else Q.block(a, b, 0, 1, u0, u1, 0.05); } g.add(Q.mesh('mark:gatehall:lip', hewn(true))); g.visible = false; this.group.add(g);
      const m = (a + b) / 2, h = (b - a) / 2 + 0.1; this.gate = { k: 0, g, it: this.deck.body.box(k ? 0 : m, k ? m : 0, k ? w : h, k ? h : w, 0, -0.5, 1) }; this.open(); }
    { const g = new THREE.BoxGeometry(2.6, 2.4, 2.6), m = new THREE.Mesh(g, LAMP || (LAMP = lambert({ color: 0x000000, emissive: new THREE.Color(3.0, 1.45, 0.42) }, { key: 'gatehall-lamp' }))); m.position.y = -5.6; m.name = 'mark:gatehall:lamp'; m.castShadow = false; this.group.add(m); }
    /* its writing, cut deep round the middle of it: one band, all the way round, but where the iron goes over it */
    const T = [0]; for (let i = 1; i <= 360; i++) { const p = this.rim((i - 1) / 360 * TAU, 0.958), q = this.rim(i / 360 * TAU, 0.958); T.push(T[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); } const L = T[360], ang = (u) => { let i = 1; while (i < 360 && T[i] < u) i++; return (i - 1 + (u - T[i - 1]) / (T[i] - T[i - 1])) / 360 * TAU; }, mid = (BAND[0] + BAND[1]) / 2, R = new Runes();
    for (let k = 0; k < 4; k++) R.strip((u, w) => { const q = this.rim(ang(((u % L) + L) % L), 0.958); return [q[0], mid + w * 0.95, q[1]]; }, L * (k + 0.5) / 4 + 0.9, L * (k + 1.5) / 4 - 0.9, 0.95, 1.8, 1, { level: true, step: 0.5 }); this.group.add(R.mesh('mark:gatehall:weight:runes', this.light));
    /* the light of its lamp as it stands in each window: what is seen of it across the hall */
    { const p = [], q = [], ix = []; for (let k = 0; k < 4; k++) { if (k === this.blind) continue; const c = Math.round(Math.cos(k * HALF)), e = Math.round(Math.sin(k * HALF)), b = p.length / 3; for (const [u, y] of [[-2.1, -7.35], [2.1, -7.35], [2.1, -2.4], [-2.1, -2.4]]) { p.push(c * 8.1 - e * u, y, e * 8.1 + c * u); q.push(u / 2.1, (y + 7.35) / 4.95); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q, 2)); g.setIndex(ix); g.computeBoundingSphere(); const m = new THREE.Mesh(g, PANE || (PANE = pane())); m.name = 'mark:gatehall:panes'; m.renderOrder = 6; this.group.add(m); }
  }
}
/* nothing from close by, and from forty metres on a window with a lamp behind it */
let PANE = null; const pane = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vQ; varying float vF; void main(){ vQ = uv; vec4 v = modelViewMatrix * vec4(position, 1.0); vF = smoothstep(14.0, 55.0, -v.z); gl_Position = projectionMatrix * v; }', fragmentShader: 'varying vec2 vQ; varying float vF; void main(){ float d = length(vec2(vQ.x * 0.8, (vQ.y - 0.35) * 1.3)); gl_FragColor = vec4(vec3(1.5, 0.66, 0.17) * vF * (0.45 + 0.9 * smoothstep(1.1, 0.0, d)), 1.0); }' });

/* how many weights are down, whichever they were, and where that has the foot of the mountain: `lift(k)` while one more goes, k of the way; `done()` as it rests. It tells whoever listens: `titan-weight`, and
   as the third rests `titan-free`: his hands are empty (piece 10 begins there) */
export class Load {
  constructor(foot, weights) { this.foot = foot; this.weights = weights; this.n = 0; }
  set(n) { this.gave = 0; this.n = n; this.at(LOAD.at[n]); }
  at(y) { this.foot.to(y); for (const w of this.weights) w.hang(y); }
  lift(k) { k = Math.max(k, this.gave || 0); const a = LOAD.at[this.n], b = LOAD.at[Math.min(3, this.n + 1)]; this.at(a + (b - a) * k); }
  /* `k` of the next step given already, by what has been done to a weight that hangs yet (his hand gives under each: Session 4091). A weight's own going begins from there */
  give(k, dt) { const a = this.gave || 0; if (a === k) return; this.gave = dt ? a + Math.max(-dt * 0.12, Math.min(dt * 0.12, k - a)) : k; this.lift(this.gave); }
  done() { this.gave = 0; this.n = Math.min(3, this.n + 1); this.at(LOAD.at[this.n]); G.emit('titan-weight', this.n); if (this.n === 3) G.emit('titan-free'); }
}
/* the foot of the mountain: the block, in its own beds, and the six-sided columns over it that go up through the roof */
export class Foot {
  constructor(g, zone) { this.group = new THREE.Group(); this.group.name = 'mark:gatehall:foot'; g.add(this.group); this.box = zone.box(0, 0, LOAD.half, LOAD.half, 0, LOAD.at[0], 1e9); this.y = LOAD.at[0]; }
  *build() {
    const S = S0(40), h = LOAD.half, col = (x, z, r, y0, y1, k) => { const P = [...Array(6)].map((_, i) => [x + Math.cos(i * Math.PI / 3 + 0.2) * r, z + Math.sin(i * Math.PI / 3 + 0.2) * r]), m = [x, (y0 + y1) / 2, z]; for (let i = 0; i < 6; i++) { const a = P[i], b = P[(i + 1) % 6]; S.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], m, k, [i * r, y0], [(i + 1) * r, y0], [(i + 1) * r, y1], [i * r, y1]); if (i > 0 && i < 5) S.tri([P[0][0], y0, P[0][1]], [a[0], y0, a[1]], [b[0], y0, b[1]], m, k * 0.8, P[0], a, b); } };
    for (let i = 0; i < 6; i++) { for (let k = 0; k < 6; k++) { S.ink((i + k) % 3 ? INK.pier : INK.band, KINDS.cut); const a = h * 2 / 6, dip = S.rnd() * 0.5; S.block(-h + i * a, -h + (i + 1) * a, dip, 7.5, -h + k * a, -h + (k + 1) * a, 0.35); } yield; }
    S.ink(INK.band, KINDS.cut); for (const q of [-1, 1]) for (let i = 0; i < 6; i++) { const a = (h - 1.5) * 2 / 6, u = -h + 1.5 + i * a; S.block(u, u + a, 7.5, 14, q * (h - 4.5) - 3, q * (h - 4.5) + 3, 0.3); S.block(q * (h - 4.5) - 3, q * (h - 4.5) + 3, 7.5, 14, u, u + a, 0.3); } yield;
    for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) { if (Math.max(Math.abs(i), Math.abs(k)) < 3) continue; const n = S.rnd(); S.ink([0x4a4d56, 0x565b65, 0x3f434c][Math.floor(n * 3)], KINDS.rock); col(i * 7.4 + (k % 2) * 1.6, k * 7.3, 4.5, 12 + n * 9, 150, 0.9 + n * 0.25); } yield;
    this.group.add(S.mesh('mark:gatehall:foot', hewn(true)));
    const R = new Runes(); for (const f of [(u, y, d) => [u, y, h - d], (u, y, d) => [-u, y, -h + d], (u, y, d) => [h - d, y, -u], (u, y, d) => [-h + d, y, u]]) R.strip((u, w) => f(u, 4 + w * 1.5, -0.08), -h + 2, h - 2, 1.5, 2.8, 1, { level: true }); this.group.add(R.mesh('mark:gatehall:foot:runes')); this.to(this.y);
  }
  to(y) { this.y = y; this.box.y0 = y; this.group.position.y = y; if (G.zone === ID || HIS.zone === ID) HIS.load = y; }
}
