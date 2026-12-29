/* global THREE */
/* The hall of the gate of stone (Session 4033): a weight on its chain, and the mountain's foot at the other end of it.
   `Weight`   a house of stone 19.2 m every way hung on a chain that goes up over two wheels under the roof and down to a staple in the block he holds. Its roof is a floor and it has a room in it. It is a
              `Deck` (world/deck.js), so whoever is on it goes with it. `y` is its roof's height: write it (`to`) and the chain runs, the wheels turn
   `Foot`     what he holds. `to(y)` puts its underside there: what is drawn, what is solid, and what he is told of it (`HERE.load`, actors/titan.js)
   What makes a weight come down is not here: each has a lesson of its own (mark-gatehall-first.js) */
import { G } from '../game/ctx.js';
import { Hew, Runes, KINDS, hewn } from './mark-loch-stone.js';
import { HERE as AT, INK } from './mark-gatehall-shell.js';
import { ID, HALL, LOAD, SIDE, DEEP } from './mark-gatehall-plan.js';
import { HERE as HIS } from '../actors/titan.js';
import { lambert } from '../render/shared.js';
import { Deck } from './deck.js';

const hypot = Math.hypot, S0 = (n) => { const S = new Hew(4033 + n); S.in(AT); return S; }, PITCH = 3.1, WHEEL = 6.6, WHY = HALL.top - 9;
/* a chain that stands up from 0: links a stride long, turn about. How much of it is drawn is said with `show` */
class Chain {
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
    this.row = row; this.y = this.y0 = row.top[0]; this.tip = [0, 0]; this.group = new THREE.Group(); this.group.name = 'mark:gatehall:weight:' + row.n; g.add(this.group);
    const d = this.deck = new Deck('mark-gatehall:' + row.n, ID, { out: (x, z) => Math.max(Math.abs(x), Math.abs(z)) - SIDE, reach: 27, low: -8.4, floor: -8.4 }); this.zone = zone; this.solids(d.body);
    /* its chain, up to the first wheel, over the second, and down to the staple */
    const [sx, sz] = row.staple, dx = sx - row.x, dz = sz - row.z, l = hypot(dx, dz), ux = dx / l, uz = dz / l, yaw = Math.atan2(-uz, ux); this.up = new Chain(WHY - row.top[1], 'mark:gatehall:chain'); this.group.add(this.up.mesh);
    this.wheels = [[row.x + ux * WHEEL, row.z + uz * WHEEL], [sx - ux * WHEEL, sz - uz * WHEEL]].map(([x, z], i) => { const w = wheel(20 + i); w.position.set(x, WHY, z); w.rotation.y = yaw; g.add(w); return w; });
    this.over = new Chain(l - WHEEL * 2 + PITCH * 4, 'mark:gatehall:chain'); const o = this.along = new THREE.Group(); o.position.set(row.x + ux * (WHEEL - PITCH * 2), WHY + WHEEL + 0.1, row.z + uz * (WHEEL - PITCH * 2)); o.rotation.set(0, yaw, -Math.PI / 2, 'YXZ'); o.add(this.over.mesh); g.add(o); this.dir = [ux, uz]; this.from = o.position.clone(); this.over.show(l - WHEEL * 2 + PITCH * 2);
    this.down = new Chain(WHY - LOAD.at[0] - 9, 'mark:gatehall:chain'); this.end = new THREE.Group(); this.end.position.set(sx, 0, sz); this.end.add(this.down.mesh); g.add(this.end); this.to(this.y, true);
  }
  /* put at a height, leant by `tip` (about its x, about its z). `jump`: with nobody carried */
  to(y, jump = false) {
    const { row, deck } = this; this.y = y; deck.set(row.x, y, row.z, 0, this.tip[0], this.tip[1], jump); this.group.position.set(row.x, y, row.z); this.group.rotation.set(this.tip[0], 0, this.tip[1], 'YXZ');
    const run = this.y0 - y; this.up.show(WHY - y); for (const w of this.wheels) w.children[0].rotation.z = run / WHEEL, w.children[0].matrixAutoUpdate = true; const k = ((-run % (PITCH * 2)) + PITCH * 2) % (PITCH * 2); this.along.position.set(this.from.x + this.dir[0] * k, this.from.y, this.from.z + this.dir[1] * k);
  }
  /* the staple's end of it, as the block stands */
  hang(load) { this.end.position.y = load + 9; this.down.show(WHY - load - 9); }
  /* what is solid of it, in its own space: the roof about its hatch, the room's floor and walls with a window in three of them, and the stair */
  solids(b) {
    const s = SIDE, F = (x0, x1, z0, z1, y, hi = true) => b.floor((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, y, hi), B = (x0, x1, y0, y1, z0, z1) => b.box((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, y0, y1);
    for (const [x0, x1, z0, z1] of [[-s, s, -5.6, s], [-s, s, -s, -8.1], [-s, -7.4, -8.1, -5.6], [-0.9, s, -8.1, -5.6]]) { F(x0 - (x0 === -s) * 0.13, x1 + (x1 === s) * 0.13, z0, z1, 0); /* (its floor laps over the four centimetres between it and a walk: whoever stepped across them was in the air for that step) */ B(x0, x1, -1.2, -0.06, z0, z1); }
    F(-8, 8, -8.1, 8, -8.4); B(-s, s, -DEEP, -8.46, -s, s); b.floor(-0.2, -6.85, 7.2, 1.25, 0, (x) => -8.4 * (x + 7.2) / 14.4, true); B(-7.6, -1, -8.4, -4.6, -5.75, -5.45);
    const e = this.row.x < 0 ? -1 : 1;   /* its blind side is to the wall it hangs by */
    if (e > 0) B(8, s, -8.4, -0.06, -s, s); else B(-s, -8, -8.4, -0.06, -s, s); const wall = (f) => { f(-s, -2.5, -8.4, -0.06); f(2.5, s, -8.4, -0.06); f(-2.5, 2.5, -8.4, -7.35); f(-2.5, 2.5, -2.4, -0.06); }; wall((u0, u1, y0, y1) => (e > 0 ? B(-s, -8, y0, y1, u0, u1) : B(8, s, y0, y1, u0, u1))); wall((u0, u1, y0, y1) => B(u0, u1, y0, y1, 8, s)); wall((u0, u1, y0, y1) => B(u0, u1, y0, y1, -s, -8.1));
    /* the kerb of its roof, but where one comes on to it; and the foot of its chain */
    B(-s, -8.9, -0.3, 1, -s, s); B(-s, s, -0.3, 1, 8.9, s); B(-s, s, -0.3, 1, -s, -8.9); B(-1.3, 1.3, 0, 1.9, -1.3, 1.3); B(-1.55, 1.55, -8.4, -4.1, -1.55, 1.55); B(-7.4, -0.9, 0, 0.9, -5.75, -5.45);
  }
  /* and what is drawn of it */
  *build() {
    const S = S0(this.row.n), s = SIDE, cut = KINDS.cut; S.ink(INK.floor, KINDS.pave);
    for (const [x0, x1, z0, z1] of [[-s, -3.2, -5.6, 2], [-3.2, 3.2, -5.6, 2], [3.2, s, -5.6, 2], [-s, -3.2, 2, s], [-3.2, 3.2, 2, s], [3.2, s, 2, s], [-s, 0, -s, -8.1], [0, s, -s, -8.1], [-s, -7.4, -8.1, -5.6], [-0.9, s, -8.1, -5.6]]) S.block(x0, x1, -1.2, 0, z0, z1, 0.08);
    S.ink(INK.band, cut); for (let i = 0; i < 8; i++) { const a = -s + i * 2.4, h = 0.95 + S.rnd() * 0.1; S.block(-s, -8.9, 0, h, a, a + 2.4, 0.09); S.block(a, a + 2.4, 0, h, 8.9, s, 0.09); S.block(a, a + 2.4, 0, h, -s, -8.9, 0.09); } S.block(-7.4, -0.9, 0, 0.9, -5.75, -5.45, 0.06); yield;
    /* four walls of great stones, thicker at the foot; three of them have a window, closed as every arch of this gate is */
    const side = (f, open) => { S.in(f); let y = -DEEP; for (const [r, h] of [3.2, 3.8, 3.8, 3.3, 3.9].entries()) { const odd = r % 2; S.ink(r === 0 ? INK.band : odd ? INK.pier : INK.band, cut); const top = r === 4, row = (a, b) => S.block(a, b, y, y + h - (top ? 0 : 0.03), 0, 1.6, 0.16);
      if (open && r >= 3) { row(-s, -5.4 + odd); row(-5.4 + odd, -2.5 - (0)); row(2.5, 5.4 - odd); row(5.4 - odd, s); if (r === 3) S.block(-2.5, 2.5, -8.4, -7.35, 0, 1.6, 0.1); } else for (let a = -s; a < s - 0.1; a += 4.8) { if (odd && a > -s) { row(a - 2.4, a + 2.4); if (a + 4.8 >= s - 0.1) row(a + 2.4, s); } else if (odd) row(a, a + 2.4); else row(a, a + 4.8); } y += h; }
      if (open) { S.ink(INK.pier, cut); for (const e of [-1, 1]) for (let k = 0; k < 2; k++) S.block(e > 0 ? 2.6 - k * 0 - (k + 1) * 0.8 : -2.6, e > 0 ? 2.6 : -2.6 + (k + 1) * 0.8, -4.4 + k, -3.4 + k, 0.1, 1.5, 0.08); S.block(-2.7, 2.7, -2.4, -1.2, 0.05, 1.55, 0.08); } S.in(AT); };
    const e = this.row.x < 0 ? -1 : 1; side((a, b, c) => [e * (-s + c), b, a], true); yield; side((a, b, c) => [a, b, s - c], true); yield; side((a, b, c) => [a, b, -s + c], true); yield; side((a, b, c) => [e * (s - c), b, a], false); yield;
    S.ink(INK.dark, KINDS.rock); S.block(-s + 0.4, s - 0.4, -DEEP + 0.2, -DEEP + 1.6, -s + 0.4, s - 0.4, 0.1); S.ink(INK.floor, KINDS.pave); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) S.block(-8 + i * 4, -4 + i * 4, -9.2, -8.4, -8.1 + k * 4.03, -4.1 + k * 4.03, 0.05);
    S.ink(INK.walk, KINDS.pave); for (let i = 0; i < 28; i++) { const x = 7 - i * 0.514, y = -8.4 + (i + 1) * 0.3; S.block(x - 0.53, x, y - 0.7, y, -8.1, -5.6, 0.03); } S.ink(INK.pier, cut); S.block(-7.5, -1, -4.5, -1.2, -5.75, -5.45, 0.06);
    /* where its chain is fast: a block on the roof with a staple in it, and the chain goes on down through the room to its foot */
    S.ink(INK.pier, cut); S.block(-1.3, 1.3, 0, 1.9, -1.3, 1.3, 0.2); S.block(-1.55, 1.55, -8.4, -6.85, -1.55, 1.55, 0.2); S.ink(0x3a3632, KINDS.door); S.block(-0.35, 0.35, -7, -1, -0.35, 0.35, 0.12); for (let i = 0; i < 4; i++) for (const [x, z] of [[-1.4, -1.4 + i * 0.94], [1.4, -1.4 + i * 0.94], [-1.4 + i * 0.94, -1.4], [-1.4 + i * 0.94, 1.4]]) S.block(x - 0.07, x + 0.07, -6.95, -4.2, z - 0.07, z + 0.07, 0.03); S.block(-1.55, 1.55, -4.35, -4.1, -1.55, 1.55, 0.05); for (const e of [-1, 1]) for (const q of [-1, 1]) { S.in((a, b, c) => [e * (8.2 - b * 0.72 + 0) + a, b + 0.2, q * (8.2 - b * 0.72) + c]); S.block(-0.22, 0.22, 0, 10.4, -0.22, 0.22, 0.08); } S.in(AT);
    this.group.add(S.mesh('mark:gatehall:weight', hewn(true))); yield;
    /* a lamp hung in its room: from across the hall it is three lit windows, and says that somebody could stand in there */
    { const g = new THREE.BoxGeometry(2.6, 2.4, 2.6), m = new THREE.Mesh(g, LAMP || (LAMP = lambert({ color: 0x000000, emissive: new THREE.Color(2.0, 0.92, 0.26) }, { key: 'gatehall-lamp' }))); m.position.y = -5.6; m.name = 'mark:gatehall:lamp'; m.castShadow = false; this.group.add(m); }
    const R = new Runes(), band = (f, y, hw, z, k) => R.strip((u, w) => f(u, y + w * hw, -0.06), -s + 0.6, s - 0.6, hw, z, k, { level: true }); for (const f of [(a, b, c) => [e * (-s + c), b, a], (a, b, c) => [a, b, s - c], (a, b, c) => [a, b, -s + c]]) { band(f, -10.6, 0.8, 1.5, 0.95); band(f, -17.6, 0.7, 1.3, 0.6); for (const u of [-7.4, 7.4]) R.strip((q, w) => f(u + w * 0.7, q, -0.06), -8, -1.6, 0.7, 1.2, 0.8); }
    this.group.add(R.mesh('mark:gatehall:weight:runes'));
  }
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
