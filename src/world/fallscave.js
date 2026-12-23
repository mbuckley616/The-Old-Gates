/* global THREE */
// The cave behind the Deepwood's scarp fall (backlog 1.14; Session 3387). Michael, 22 Dec 2026, of the pool under the
// fall: "We should add a cave behind the waterfall with a chest in it, because of course we should."
/* A mouth in the bowl's back wall at the pool's level, straight behind where the water comes down, three metres wide
   and as high over the water: swum into through the fall. The floor comes up out of the pool as a bank of gravel in the
   first few strides, and the passage runs north under the shelf, bends west and ends in a low chamber some eleven
   metres in, where the chest stands: from the mouth the bend's rock is all that shows.

   The land is a surface and has no underside, so the cave is not cut into it: it is a pocket under it, as the cellar
   under the inn is (world/collide.js, `pit`), with a `top`: one whose feet are under the top is in the pocket, and
   anyone higher (on the shelf, which lies thirty metres over it) stands on the land as before. The floor is a `floor`
   laid in it, the walls and the roof are solids of its own, and the bowl's back wall is not drawn where the mouth is
   (the region's `holes`, to a height). Its water is a dark sheet of its own: the brook's is drawn only where the land
   lies under it. Every number is a first guess */
import { smooth, fbm, spline, rng, distToPath } from '../core/util.js';
import { SURF } from './kit.js';
import { under } from './under.js';

export const CAVE = {
  /* its middle line, from the mouth in: [x, z]. It keeps south of z = -36: north of that the brook runs overhead on the
     upland, and water has a level at a place and no height (`waterAt`): a body under it was borne up seventy metres */
  line: [[250, -28.4], [250, -30.6], [249.4, -32.6], [247.4, -33.7], [244.8, -33.8], [242.4, -33.5]],
  mouth: 1.5,          // half the mouth's width
  lintel: 48.6,        // the top of the hole in the bowl's wall
  bed: 43.05,          // the floor at the mouth: the plunge pool's bed
  dry: 45.45,          // the floor beyond the gravel bank
  bank: 5,             // how far in the floor has come up to `dry`
  under: 41.5,         // the pocket's own bottom, under every floor in it
  top: 50.5,           // one whose feet are under this is in the cave
  rock: 72,            // the roof's rock goes up to here: under the shelf
};
const LINE = spline(CAVE.line, 0.55), END = LINE.length_;
for (let i = 0; i < LINE.length; i++) {
  const a = LINE[Math.max(0, i - 1)], b = LINE[Math.min(LINE.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  LINE[i].tx = (b.x - a.x) / l; LINE[i].tz = (b.z - a.z) / l; LINE[i].s = LINE[i].d;
}
/* the floor, the roof and half the width, so far in */
const floorS = (s) => CAVE.bed + (CAVE.dry - CAVE.bed) * smooth(0, CAVE.bank, s);
const roofS = (s) => 48.3 + 0.45 * smooth(1, 4, s) + 0.75 * smooth(END - 5, END - 2, s);
const wideS = (s) => CAVE.mouth - 0.12 * smooth(0.5, 3, s) + 0.85 * smooth(END - 4.5, END - 1.5, s);
/* how far in a place is, and how far off the middle line */
export function caveAt(x, z) { const [d, t] = distToPath(LINE, x, z); return { d, s: t * END }; }
export const caveFloor = (x, z) => floorS(caveAt(x, z).s);
/* what is heard in it (world/under.js; Session 3404): a cave, from the mouth in. The open air is gone two strides inside;
   the fall is kept, muffled, most at the mouth and a third of that at the back */
under({ id: 'falls-cave', zone: 'deepwood', kind: 'cave', size: END,
  box: [Math.min(...CAVE.line.map((q) => q[0])) - 4, Math.max(...CAVE.line.map((q) => q[0])) + 4, Math.min(...CAVE.line.map((q) => q[1])) - 4, CAVE.line[0][1] + 0.45],
  at(x, y, z) {
    if (y > CAVE.top) return null;
    const { d, s } = caveAt(x, z); if (d > wideS(s) + 1.2) return null;
    return { k: smooth(0, 2, s), keep: 'falls', kept: 0.9 - 0.6 * smooth(1.5, END, s) };
  } });
/* where the pool's water lies in it: the mouth and the bank, as far as the floor is under the water */
export const caveWet = (x, z) => Math.abs(x - CAVE.line[0][0]) < CAVE.mouth + 1 && z < CAVE.line[0][1] + 0.5 && z > CAVE.line[0][1] - CAVE.bank;
/* the hole in the land's skin: the bowl's back wall, the mouth's width, as high as the lintel (render/terrain.js) */
export const caveHole = () => ({ x: CAVE.line[0][0], z: CAVE.line[0][1] + 0.21, hx: CAVE.mouth, hz: 0.21, yaw: 0, top: CAVE.lintel });
/* where the chest stands: at the chamber's west end, its front to the one who comes round the bend */
export function caveChest() {
  const q = LINE[LINE.length - 3];
  return { x: q.x, z: q.z + 0.15, yaw: Math.atan2(q.tx, q.tz), y: floorS(q.s) };
}

/* drawn into `M` (the region's own mesh) and made solid in `zone`; `pool` is the water's level */
export function buildCave(M, zone, pool) {
  const L = LINE, n = L.length, A = 14, R = rng('dw-cave');
  const nz = (x, y, z, f, sd) => fbm(x * f + y * 0.37 * f, z * f - y * 0.41 * f, 3, sd);
  /* how much of the day reaches so far in: all of it at the mouth, a sixth round the bend */
  const day = (s) => 0.36 + 0.64 * Math.exp(-Math.max(0, s) / 3.4);
  const tone = (p) => 0.84 + 0.22 * nz(p[0], p[1], p[2], 0.3, 331) + 0.1 * nz(p[0], p[1], p[2], 1.4, 337);
  /* a point of a ring: j of A round the arch, from the right foot (0) over the crown to the left (A) */
  const at = (q, j) => {
    const th = (j / A) * Math.PI, c = Math.cos(th), sn = Math.sin(th), fy = floorS(q.s), w = wideS(q.s), h = roofS(q.s) - fy;
    let X = w * Math.sign(c) * Math.pow(Math.abs(c), 0.5), Y = h * Math.pow(sn, 0.85);
    /* lumps in the rock, none at the mouth, where the ring must sit inside the hole cut for it */
    const r = Math.max(1.2, Math.hypot(X, Y)), off = smooth(0.2, 1.8, q.s) * (0.3 * nz(q.x + X * 0.3, Y, q.z, 0.55, 341) + 0.14 * nz(q.x, Y, q.z + X * 0.3, 1.6, 343));
    X *= 1 + off / r; Y *= 1 + off / r;
    return [q.x - q.tz * X, j === 0 || j === A ? fy - 0.4 : fy + Y, q.z + q.tx * X];
  };
  const face = (a, b, c, d, ref, k = [1, 1, 1, 1]) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nzz = ux * vy - uy * vx, mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2, mz = (a[2] + c[2]) / 2;
    if (nx * (ref[0] - mx) + ny * (ref[1] - my) + nzz * (ref[2] - mz) > 0) M.quad(a, b, c, d, k[0], k[1], k[2], k[3]); else M.quad(a, d, c, b, k[0], k[3], k[2], k[1]);
  };
  const IN = L.map((q) => { const o = []; for (let j = 0; j <= A; j++) o.push(at(q, j)); return o; });
  const mid = (q) => [q.x, floorS(q.s) + (roofS(q.s) - floorS(q.s)) * 0.45, q.z];
  const WET = [0x4c5049, 0x454a43, 0x53564d, 0x494b40], GREEN = [0x3f4c36, 0x45523a];
  M.at(0, 0, 0, 0);
  // the cave's skin, facing in: wet dark rock, green with the spray near the mouth, darker the deeper it goes
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < A; j++) {
    const a = IN[i][j], b = IN[i + 1][j], c = IN[i + 1][j + 1], d = IN[i][j + 1], ki = day(L[i].s), kj = day(L[i + 1].s), low = (jj) => (jj === 0 || jj === A ? 0.6 : 1);
    M.ink(L[i].s < 3.5 && R() < 0.45 - L[i].s * 0.1 ? R.pick(GREEN) : R.pick(WET), SURF.plaster, 0.05);
    face(a, b, c, d, mid(L[i]), [ki * low(j) * tone(a), kj * low(j) * tone(b), kj * low(j + 1) * tone(c), ki * low(j + 1) * tone(d)]);
  }
  /* and from the first ring out to the land's own face, which leans: a jamb either side and a lintel, so that nothing of
     the cliff's back shows in the gap between them */
  { const q = L[0], lip = IN[0].map((a) => [a[0], a[1], a[2] + 0.42]);
    M.ink(WET[0], SURF.plaster, 0.05);
    for (let j = 0; j < A; j++) face(lip[j], IN[0][j], IN[0][j + 1], lip[j + 1], mid(q), [0.9, 0.9, 0.9, 0.9]); }
  // its back, closed round a point a little beyond the last ring
  { const q = L[n - 1], k = day(q.s), back = [q.x + q.tx * 1.2, floorS(q.s) + 1.1, q.z + q.tz * 1.2];
    M.ink(WET[1], SURF.plaster, 0.05);
    for (let j = 0; j < A; j++) { const a = IN[n - 1][j], b = IN[n - 1][j + 1]; face(a, b, back, back, mid(L[n - 2]), [k * tone(a), k * tone(b), k * 0.8, k * 0.8]); }
    face(IN[n - 1][A], IN[n - 1][0], back, back, mid(L[n - 2]), [k * 0.6, k * 0.6, k * 0.8, k * 0.8]); }
  // the rock round the mouth, just behind the land's own face: what shows in the hole's corners, and nothing through it
  { const q = L[0], fy = floorS(0), ref = [q.x, fy + 2, q.z + 8];
    const out = (p) => [q.x + (p[0] - q.x) * 2.6, Math.min(fy + (p[1] - fy) * 1.7, CAVE.lintel + 0.6), p[2]];
    M.ink(WET[1], SURF.plaster, 0.05);
    for (let j = 0; j < A; j++) { const a = IN[0][j], b = IN[0][j + 1]; face(a, b, out(b), out(a), ref, [0.55, 0.55, 0.7, 0.7]); } }
  /* the floor: the pool's gravel coming up out of the water, then wet rock; laid from the land's face in, out under the
     walls' feet and on under the back */
  const GRAVEL = [0x6b675c, 0x77736a, 0x5f5b52, 0x7d7a6c], ROCK = [0x3d403a, 0x444740, 0x383b35];
  const pre = { ...L[0], x: L[0].x, z: L[0].z + 0.5, s: -0.5 }, post = { ...L[n - 1], x: L[n - 1].x + L[n - 1].tx * 1.5, z: L[n - 1].z + L[n - 1].tz * 1.5, s: END + 1.5 }, Lf = [pre, ...L, post];
  for (let i = 0; i < Lf.length - 1; i++) {
    const p = Lf[i], q = Lf[i + 1], ki = day(p.s), kj = day(q.s), m = 5;
    for (let u = 0; u < m; u++) {
      const P = (o, t) => { const X = wideS(o.s) * 1.25 * (t * 2 - 1); return [o.x - o.tz * X, floorS(o.s) + 0.03 + 0.05 * nz(o.x - o.tz * X, 0, o.z + o.tx * X, 0.9, 347), o.z + o.tx * X]; };
      const a = P(p, u / m), b = P(p, (u + 1) / m), c = P(q, (u + 1) / m), d = P(q, u / m);
      M.ink(p.s < CAVE.bank + R.range(-0.8, 0.8) ? R.pick(GRAVEL) : R.pick(ROCK), SURF.plain, 0.14); face(a, b, c, d, [a[0], a[1] + 5, a[2]], [ki, ki, kj, kj]);
    }
  }
  /* the water in the mouth and over the bank: the pool's, still and dark under the rock; a finger over the pool's own
     sheet, whose foam where it meets the cliff's foot would else be a pale line across the threshold */
  for (let i = 0; i < Lf.length - 1 && floorS(Lf[i].s) < pool; i++) {
    const p = Lf[i], q = Lf[i + 1], ki = day(p.s) * 0.9, kj = day(q.s) * 0.9, P = (o, sd) => [o.x - o.tz * wideS(o.s) * 1.2 * sd, pool + 0.02, o.z + o.tx * wideS(o.s) * 1.2 * sd];
    M.ink(0x22343f, SURF.plain, 0.02); face(P(p, -1), P(p, 1), P(q, 1), P(q, -1), [p.x, pool + 5, p.z], [ki, ki, kj, kj]);
  }
  // stone dripping from the roof, round the bend and in the chamber; and stones fallen on the chamber's floor
  for (let i = 0; i < 11; i++) {
    const q = L[Math.floor(R.range(n * 0.3, n - 2))], X = R.range(-0.65, 0.65) * wideS(q.s), x = q.x - q.tz * X, z = q.z + q.tx * X, l = R.range(0.2, 0.75);
    const top = floorS(q.s) + (roofS(q.s) - floorS(q.s)) * Math.pow(Math.sqrt(Math.max(0, 1 - (X / wideS(q.s)) ** 2)), 0.85) * 0.97;
    M.ink(R.pick(WET), SURF.plaster, 0.1).drum(x, top - l, z, 0.012, R.range(0.06, 0.14), l + 0.2, 6, false, day(q.s) * 0.85);
  }
  for (let i = 0; i < 16; i++) {
    const q = L[Math.floor(R.range(n * 0.35, n - 1))], X = R.range(-0.9, 0.9) * wideS(q.s), x = q.x - q.tz * X, z = q.z + q.tx * X, e = R.range(0.05, 0.16), k = day(q.s);
    M.at(x, floorS(q.s) + 0.03, z, R.range(0, 3.14)).ink(R.pick(WET), SURF.plaster, 0.2).box(0, e * 0.5, 0, e * R.range(1, 1.8), e * 0.6, e * R.range(0.8, 1.4), R.range(-0.3, 0.3), k);
  }
  M.at(0, 0, 0, 0);

  // ---- what holds a body: the pocket under the land, its floor, the rock either side, the roof and the back
  const C = CAVE, x0 = Math.min(...L.map((q) => q.x)) - 4, x1 = Math.max(...L.map((q) => q.x)) + 4, z0 = Math.min(...L.map((q) => q.z)) - 4, z1 = L[0].z + 0.45;
  zone.floor((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, (lx, lz) => caveFloor((x0 + x1) / 2 + lx, (z0 + z1) / 2 + lz));
  zone.pit(L[0].x, L[0].z + 0.225, C.mouth, 0.225, 0, C.under).top = C.top;   // from the land's face to the first ring
  for (let i = 0; i < n - 1; i += 2) {
    const p = L[i], q = L[Math.min(n - 1, i + 2)], mx = (p.x + q.x) / 2, mz = (p.z + q.z) / 2, l = Math.hypot(q.x - p.x, q.z - p.z) || 1, tx = (q.x - p.x) / l, tz = (q.z - p.z) / l, len = l / 2 + 0.2, yaw = Math.atan2(tx, tz);
    const wi = Math.min(wideS(p.s), wideS(q.s)) * 0.8, wo = Math.max(wideS(p.s), wideS(q.s)) + 1.7, roof = Math.min(roofS(p.s), roofS(q.s)) - 0.45;
    zone.pit(mx, mz, Math.max(wideS(p.s), wideS(q.s)) + 0.4, len, yaw, C.under).top = C.top;
    for (const sd of [-1, 1]) { const off = sd * (wi + wo) / 2; zone.box(mx - tz * off, mz + tx * off, (wo - wi) / 2, len, yaw, C.under, C.rock); }
    zone.box(mx, mz, wo, len, yaw, roof, C.rock);
  }
  { const q = L[n - 1]; zone.box(q.x + q.tx * 1.5, q.z + q.tz * 1.5, wideS(END) + 1.7, 1.0, Math.atan2(q.tx, q.tz), C.under, C.rock); }
}
