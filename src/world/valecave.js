/* global THREE */
// The cave behind the vale's falls (Session 3428). Michael, 22 Dec 2026, of swimming in the pool under the falls: "We
// should add a cave behind the waterfall with a chest in it, because of course we should." And on the rock shelf the
// chest was then stood on (Session 3415), 23 Dec: "Not what I was after. There should be a cave hallway behind the
// waterfall that you can swim through, and a small beach with the chest on it at the end of that hallway, inside of the
// waterfall cave."
/* A mouth in the cliff's foot at the pool's level, straight behind where the low fall comes down, three metres wide and
   as high over the water: swum into through the fall. Behind it a hallway of water in the rock, some seventeen metres
   north under the wall, dim, bearing a little west and then round to the east; there the bed comes up out of the water
   as a beach of shingle in a chamber the size of a small room, where a crack in the roof lets the day down onto the
   stones. The chest stands at the back of the beach, its front to the water.

   The vale's land is not changed: it is a surface with no underside, so the cave is a pocket under it, as the cave
   behind the Deepwood's fall is (world/fallscave.js; world/collide.js, a `pit` with a `top`): one whose feet are under
   the top is in the pocket, and anyone higher stands on the cliff as before. The floor is a `floor` laid in it, the
   walls and the roof are solids of its own, and the cliff's foot is not drawn where the mouth is (the vale's `holes`,
   to a height). The sea's sheet is drawn only where the land lies under it, so the water in the rock is a dark sheet
   of the cave's own. This file is imported by world/land.js for the hole, so nothing here may touch another module as
   it loads: only inside a function. Every number is a first guess */
import * as Land from './land.js';
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { U } from '../render/shared.js';
import { smooth, fbm, spline, rng, distToPath } from '../core/util.js';
import { under } from './under.js';

export const VCAVE = {
  /* its middle line, from the mouth in: [x, z] */
  line: [[-140, -425.3], [-140, -428.5], [-140.5, -432], [-141.6, -435.5], [-142, -439], [-141.2, -442.3], [-139.4, -444.8], [-136.8, -446.4], [-133.6, -447], [-130.4, -447], [-127.6, -446.6]],
  mouth: 1.5,          // half the mouth's width
  lintel: 2.5,         // the top of the hole in the cliff's foot
  lip: 3.0,            // how far before the first ring the cliff's foot is opened: its face leans
  bed: -3.3,           // the pool's bed before the mouth
  hall: -2.4,          // the hallway's bed: swum over
  dry: 0.5,            // the beach, over the water
  swim: 16.5,          // how far in the bed begins to come up
  shore: 6.5,          // and over how far it comes up to `dry`
  under: -3.7,         // the pocket's own bottom, under every floor in it
};
const C = VCAVE, MX = C.line[0][0], Z0 = C.line[0][1];
const LINE = spline(C.line, 0.55), END = LINE.length_;
for (let i = 0; i < LINE.length; i++) {
  const a = LINE[Math.max(0, i - 1)], b = LINE[Math.min(LINE.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  LINE[i].tx = (b.x - a.x) / l; LINE[i].tz = (b.z - a.z) / l; LINE[i].s = LINE[i].d;
}
LINE[0].tx = 0; LINE[0].tz = -1;   /* the mouth's ring lies in the mouth's plane */
/* the floor, the roof and half the width, so far in (before the mouth, so far out: under zero) */
const floorS = (s) => (s < 0 ? C.hall + (C.bed - C.hall) * smooth(0, -2.6, s) : C.hall + (C.dry - C.hall) * smooth(C.swim, C.swim + C.shore, s) + 0.2 * smooth(C.swim + C.shore, END, s));
const roofS = (s) => 2.25 + 0.5 * smooth(1, 5, s) + 2.7 * smooth(C.swim - 1, C.swim + 6, s) - 1.3 * smooth(END - 4, END, s);
const wideS = (s) => C.mouth + 0.25 * smooth(1, 4, s) + 2.4 * smooth(C.swim - 0.5, C.swim + 6.5, s) - 1.3 * smooth(END - 3.5, END, s);
/* how far in a place is, and how far off the middle line */
export function vcaveAt(x, z) { const [d, t] = distToPath(LINE, x, z); return { d, s: z > Z0 ? Z0 - z : t * END }; }
export const vcaveFloor = (x, z) => floorS(vcaveAt(x, z).s);
export const VCAVE_END = END;
/* where the water's edge is on the beach, and a point of the line so far in */
const lineAt = (s) => LINE.reduce((b, q) => (Math.abs(q.s - s) < Math.abs(b.s - s) ? q : b), LINE[0]);
/* what is heard in it (world/under.js): a cave, from the mouth in. The open air is gone three strides inside; the fall is
   kept, muffled, most at the mouth and a quarter of that on the beach */
under({ id: 'vale-falls-cave', zone: 'vale', kind: 'cave', size: END,
  box: [Math.min(...C.line.map((q) => q[0])) - 7, Math.max(...C.line.map((q) => q[0])) + 7, Math.min(...C.line.map((q) => q[1])) - 7, Z0 + 0.2],
  at(x, y, z) {
    if (y > roofS(0) + 4) return null;
    const { d, s } = vcaveAt(x, z); if (d > wideS(s) + 1.2 || y > roofS(s) + 1) return null;
    return { k: smooth(0, 3, s), keep: 'falls', kept: 0.9 - 0.68 * smooth(2, END - 6, s) };
  } });
/* the holes in the land's skin: the cliff's foot, from the pool's bed before the mouth to the first ring. Four of them,
   one over another and each narrower, so that what is cut is an arch in steps and not a doorway (render/terrain.js: a
   hole is a rectangle, to a height). Each is a little wider than the first ring at its height */
export const vcaveHoles = () => [[1.5, 0.9], [1.27, 1.5], [1.0, 2.0], [0.62, C.lintel]].map(([hx, top]) => ({ x: MX, z: Z0 + C.lip / 2, hx, hz: C.lip / 2, yaw: 0, top }));
/* where the chest stands: at the back of the beach, its front to the water. `y` is the beach there */
export function vcaveChest() {
  const q = lineAt(END - 2.4);
  return { x: q.x, z: q.z, yaw: Math.atan2(q.tx, q.tz), y: floorS(q.s) };
}
/* where one stands on the beach looking at the chest, for a jump-in or a check: [x, z, yaw], and the beach's height */
export function vcaveStand() { const q = lineAt(END - 6.2); return { x: q.x, z: q.z, yaw: Math.atan2(-q.tx, -q.tz), y: floorS(q.s) }; }
/* the crack in the roof, over the beach: where its light falls */
const CRACK = { s: END - 4.6, len: 3.4, wide: 0.22 };

export function buildValeCave(scene, out) {
  const zone = Zones.vale, H = (x, z) => Land.heightAt(x, z), M = new Mesher(3428), L = LINE, n = L.length, A = 14, R = rng('vale-cave');
  const nz = (x, y, z, f, sd) => fbm(x * f + y * 0.37 * f, z * f - y * 0.41 * f, 3, sd);
  /* how much light reaches a point: the day through the mouth, falling off along the hallway, and the crack's over the
     beach, which is what the chamber is seen by */
  const cq = lineAt(CRACK.s), pool = [cq.x, floorS(cq.s) + 0.6, cq.z];
  const day = (s) => 1.0 + 0.9 * Math.exp(-Math.max(0, s) / 6);
  const lum = (p, s) => Math.max(day(s), 0.8 + 2.2 * Math.exp(-Math.hypot(p[0] - pool[0], (p[1] - pool[1]) * 0.6, p[2] - pool[2]) / 4.2));
  const tone = (p) => 0.88 + 0.16 * nz(p[0], p[1], p[2], 0.3, 431) + 0.08 * nz(p[0], p[1], p[2], 1.4, 437);
  /* a point of a ring: j of A round the arch, from the right foot (0) over the crown to the left (A) */
  const at = (q, j) => {
    const th = (j / A) * Math.PI, c = Math.cos(th), sn = Math.sin(th), fy = floorS(q.s), w = wideS(q.s), h = roofS(q.s) - fy;
    let X = w * Math.sign(c) * Math.pow(Math.abs(c), 0.5), Y = h * Math.pow(sn, 0.85);
    /* lumps in the rock, none at the mouth, where the ring must sit inside the hole cut for it */
    const r = Math.max(1.2, Math.hypot(X, Y)), off = smooth(0.2, 2.2, q.s) * (0.34 * nz(q.x + X * 0.3, Y, q.z, 0.5, 441) + 0.15 * nz(q.x, Y, q.z + X * 0.3, 1.6, 443));
    X *= 1 + off / r; Y *= 1 + off / r;
    return [q.x - q.tz * X, j === 0 || j === A ? fy - 0.4 : fy + Y, q.z + q.tx * X];
  };
  const face = (a, b, c, d, ref, k = [1, 1, 1, 1]) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nzz = ux * vy - uy * vx, mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2, mz = (a[2] + c[2]) / 2;
    if (nx * (ref[0] - mx) + ny * (ref[1] - my) + nzz * (ref[2] - mz) > 0) M.quad(a, b, c, d, k[0], k[1], k[2], k[3]); else M.quad(a, d, c, b, k[0], k[3], k[2], k[1]);
  };
  const IN = L.map((q) => { const o = []; for (let j = 0; j <= A; j++) o.push(at(q, j)); return o; });
  const mid = (q) => [q.x, floorS(q.s) + (roofS(q.s) - floorS(q.s)) * 0.5, q.z];
  const WET = [0x5a5c53, 0x565950, 0x5e6056, 0x57584c], GREEN = [0x4a5a3f, 0x526044], FACE = [0x7d786e, 0x746f66, 0x847f74];
  M.at(0, 0, 0, 0);
  // the cave's skin, facing in: wet dark rock, green with the spray near the mouth
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < A; j++) {
    const a = IN[i][j], b = IN[i + 1][j], c = IN[i + 1][j + 1], d = IN[i][j + 1], si = L[i].s, sj = L[i + 1].s, low = (jj) => (jj === 0 || jj === A ? 0.6 : 1);
    M.ink(si < 5 && R() < 0.45 - si * 0.08 ? R.pick(GREEN) : R.pick(WET), SURF.plaster, 0.05);
    face(a, b, c, d, mid(L[i]), [lum(a, si) * low(j) * tone(a), lum(b, sj) * low(j) * tone(b), lum(c, sj) * low(j + 1) * tone(c), lum(d, si) * low(j + 1) * tone(d)]);
  }
  /* and from the first ring out to the cliff's own face, which leans back as it rises: each point of the ring is carried
     south to where the land stands at its height, so that the sleeve ends in the face and nothing of the cliff's back
     shows through the hole cut for it */
  { const q = L[0], zf = (p) => { let z = p[2]; while (z < Z0 + C.lip + 0.4 && H(p[0], z) > p[1]) z += 0.1; return z; };
    const lip = IN[0].map((a) => [a[0], a[1], zf(a)]);
    for (let j = 0; j < A; j++) { M.ink(R() < 0.35 ? 0x5d6a4c : R.pick(FACE), SURF.plaster, 0.05); face(lip[j], IN[0][j], IN[0][j + 1], lip[j + 1], [q.x, 0.4, q.z + 1], [1.25, 1.1, 1.1, 1.25]); } }
  // its back, closed round a point a little beyond the last ring
  { const q = L[n - 1], back = [q.x + q.tx * 1.3, floorS(q.s) + 1.4, q.z + q.tz * 1.3], kb = lum(back, q.s) * 0.85;
    M.ink(WET[1], SURF.plaster, 0.05);
    for (let j = 0; j < A; j++) { const a = IN[n - 1][j], b = IN[n - 1][j + 1]; face(a, b, back, back, mid(L[n - 2]), [lum(a, q.s) * tone(a), lum(b, q.s) * tone(b), kb, kb]); }
    /* and under the floor, so that the floor and not the cone's underside is what the back stands on */
    const low = [back[0], floorS(q.s) - 0.4, back[2]]; face(IN[n - 1][A], IN[n - 1][0], low, low, mid(L[n - 2]), [kb, kb, kb, kb]);
    M.tri(IN[n - 1][0], low, back, kb, kb, kb); M.tri(low, IN[n - 1][0], back, kb, kb, kb); M.tri(IN[n - 1][A], low, back, kb, kb, kb); M.tri(low, IN[n - 1][A], back, kb, kb, kb); }
  // the rock round the mouth, at the first ring's plane: what shows in the hole's corners, and nothing through it
  { const q = L[0], fy = floorS(0), ref = [q.x, fy + 2, q.z + 8];
    const outp = (p) => { const x = q.x + (p[0] - q.x) * 2.6; return [x, Math.min(fy + (p[1] - fy) * 1.5, C.lintel + 1.2, H(x, p[2]) - 0.25), p[2]]; };
    M.ink(WET[1], SURF.plaster, 0.05);
    for (let j = 0; j < A; j++) { const a = IN[0][j], b = IN[0][j + 1]; face(a, b, outp(b), outp(a), ref, [0.5, 0.5, 0.62, 0.62]); } }
  /* the floor: the pool's bed going in under the rock, silt in the hallway, and shingle where it comes up, paler and
     drier toward the back; laid from before the mouth in, out under the walls' feet and on under the back */
  const SILT = new THREE.Color(0x4a4b44), DAMP = new THREE.Color(0x6e6a5c), PALE = new THREE.Color(0xa3977a), _c = new THREE.Color();
  /* the floor's colour by its height: silt under the water, shingle dark where the water wets it and pale where it is dry */
  const ground = (fy) => (fy < -0.6 ? _c.copy(SILT).lerp(DAMP, smooth(-1.6, -0.6, fy)) : _c.copy(DAMP).lerp(PALE, smooth(0.06, 0.4, fy))).getHex();
  const fl = (v, s) => Math.min(1.7, lum(v, s));
  const pre = [-3.2, -2.4, -1.7, -1, -0.5].map((s) => ({ x: MX, z: Z0 - s, tx: 0, tz: -1, s }));
  const post = { ...L[n - 1], x: L[n - 1].x + L[n - 1].tx * 1.6, z: L[n - 1].z + L[n - 1].tz * 1.6, s: END + 1.6 }, Lf = [...pre, ...L, post];
  for (let i = 0; i < Lf.length - 1; i++) {
    const p = Lf[i], q = Lf[i + 1], m = Math.max(5, Math.round(wideS(p.s) * 2.6));
    for (let u = 0; u < m; u++) {
      const P = (o, t) => { const X = wideS(o.s) * 1.25 * (t * 2 - 1), x = o.x - o.tz * X, z = o.z + o.tx * X; return [x, floorS(o.s) + 0.03 + (floorS(o.s) > 0.2 ? 0.03 : 0.05) * nz(x, 0, z, 0.9, 447), z]; };
      const a = P(p, u / m), b = P(p, (u + 1) / m), c = P(q, (u + 1) / m), d = P(q, u / m);
      M.ink(ground((floorS(p.s) + floorS(q.s)) / 2), SURF.plain, 0.05);
      face(a, b, c, d, [a[0], a[1] + 5, a[2]], [fl(a, p.s), fl(b, p.s), fl(c, q.s), fl(d, q.s)]);
    }
  }
  /* the water in the rock: the pool's, still and dark, from where the sea's own sheet gives out at the cliff's foot to
     where the shingle comes up through it */
  for (let i = 2; i < Lf.length - 1 && floorS(Lf[i].s) < 0.03; i++) {
    const p = Lf[i], q = Lf[i + 1], P = (o, sd) => [o.x - o.tz * wideS(o.s) * 1.2 * sd, 0.02, o.z + o.tx * wideS(o.s) * 1.2 * sd];
    const a = P(p, -1), b = P(p, 1), c = P(q, 1), d = P(q, -1), k = (o, v) => Math.min(1.25, (o.s < 0 ? 0.6 : 0.3 + 0.5 * Math.exp(-o.s / 4)) + 0.5 * Math.exp(-Math.hypot(v[0] - pool[0], v[2] - pool[2]) / 5));
    M.ink(0x3c5a66, SURF.plain, 0.02); face(a, b, c, d, [p.x, 5, p.z], [k(p, a), k(p, b), k(q, c), k(q, d)]);
  }
  // stone dripping from the roof along the hallway and in the chamber
  for (let i = 0; i < 22; i++) {
    const q = L[Math.floor(R.range(n * 0.12, n - 2))], X = R.range(-0.65, 0.65) * wideS(q.s), x = q.x - q.tz * X, z = q.z + q.tx * X, l = R.range(0.2, 0.8), fy = floorS(q.s);
    const top = fy + (roofS(q.s) - fy) * Math.pow(Math.sqrt(Math.max(0, 1 - (X / wideS(q.s)) ** 2)), 0.85) * 0.97;
    M.ink(R.pick(WET), SURF.plaster, 0.1).drum(x, top - l, z, 0.012, R.range(0.06, 0.15), l + 0.25, 6, false, lum([x, top, z], q.s) * 0.6);
  }
  // on the beach: pebbles thick over the shingle, cobbles among them, a few stones by the walls worn round, and a
  // drift of pale sticks the water left at its edge
  const dryFrom = C.swim + C.shore * 0.72, PEB = [0xb3ab95, 0x9c957f, 0x8a8472, 0xc0b8a2, 0x7a7566, 0xa39a80], WETP = [0x66635a, 0x5b594f, 0x74705f];
  const stone = (x, y, z, r, h, hex, k) => { M.at(x, y, z, R.range(0, 6.28)).ink(hex, SURF.plain, 0.12).drum(0, -r * 0.2, 0, r * 0.92, r, h * 0.55 + r * 0.2, 7, false, 0.8 * k).drum(0, h * 0.55, 0, r, r * 0.55, h * 0.45, 7, true, k); };
  const strew = (count, s0, r0, r1, flat) => { for (let i = 0; i < count; i++) {
    const q = L[Math.floor(R.range(0, n))]; if (q.s < s0) continue;
    const X = R.range(-0.95, 0.95) * wideS(q.s), x = q.x - q.tz * X, z = q.z + q.tx * X, r = R.range(r0, r1), y = floorS(q.s) + 0.03;
    stone(x, y, z, r, r * flat * R.range(0.8, 1.2), R.pick(y < 0.16 ? WETP : PEB), fl([x, y, z], q.s));
  } };
  strew(900, dryFrom - 3.2, 0.035, 0.075, 0.6); strew(160, dryFrom - 2.5, 0.08, 0.16, 0.7);
  for (let i = 0; i < 9; i++) {
    const q = L[Math.floor(R.range(n * 0.72, n - 2))], sd = i % 2 ? 1 : -1, X = sd * R.range(0.74, 0.92) * wideS(q.s), x = q.x - q.tz * X, z = q.z + q.tx * X, r = R.range(0.25, 0.5), y = floorS(q.s);
    stone(x, y, z, r, r * R.range(0.8, 1.1), R.pick(WET), lum([x, y + r, z], q.s) * 0.95);
  }
  { const q = lineAt(dryFrom + 0.6), x = q.x - q.tz * -1.5, z = q.z + q.tx * -1.5, y = floorS(q.s) + 0.07;
    for (let i = 0; i < 9; i++) M.at(x + R.range(-0.7, 0.7), y + R.range(0, 0.06), z + R.range(-0.5, 0.5), R.range(0, 3.14)).ink(R.pick([0xb9b2a0, 0xa9a290, 0x9a917c]), SURF.wood, 0.1).box(0, 0.025, 0, R.range(0.3, 0.75), 0.022, 0.028, R.range(-0.2, 0.2), lum([x, y, z], q.s)); }
  M.at(0, 0, 0, 0);
  const mesh = M.mesh('vale:falls-cave'); scene.add(mesh);

  /* the crack in the roof over the beach: a ragged slit of sky, and the light that comes down from it onto the stones.
     Both take the sun's and the sky's colour of the hour (the shared uniforms), so they are gone at night */
  { const q = cq, top = roofS(q.s) * 0.985, fy = floorS(q.s), hl = CRACK.len / 2, pos = [], uv = [], idx = [];
    const quad = (a, b, c, d, kind) => { const o = pos.length / 3; pos.push(...a, ...b, ...c, ...d); uv.push(0, kind, 1, kind, 1, kind + 0.99, 0, kind + 0.99); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    const P = (al, ac, y) => [q.x + q.tx * al - q.tz * ac, y, q.z + q.tz * al + q.tx * ac];
    /* the slit (uv.y 2 to 3), a hand under the rock; and two sheets of light down from it (0 to 1: 1 at the roof), leaning
       a little as the morning's light would */
    { const N = 6, off = [0, 0.16, -0.08, 0.2, 0.02, -0.14, 0.05], wd = [0.03, 0.14, 0.2, 0.11, 0.22, 0.12, 0.03];
      for (let i = 0; i < N; i++) { const a0 = -hl + i * CRACK.len / N, a1 = a0 + CRACK.len / N; quad(P(a0, off[i] - wd[i], top - 0.06), P(a1, off[i + 1] - wd[i + 1], top - 0.06), P(a1, off[i + 1] + wd[i + 1], top - 0.06), P(a0, off[i] + wd[i], top - 0.06), 2); } }
    for (const ac of [-0.35, 0.3]) quad(P(-hl * 1.15 - 0.3, ac * 2.2, fy + 0.02), P(hl * 1.15 - 0.3, ac * 2.2, fy + 0.02), P(hl, ac * 0.2, top - 0.05), P(-hl, ac * 0.2, top - 0.05), 0);
    quad(P(-0.4, -1.1, fy + 0.02), P(-0.4, 1.1, fy + 0.02), P(0, 0.1, top - 0.05), P(0, -0.1, top - 0.05), 0);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uSunColor: U.uSunColor, uSkyColor: U.uSkyColor, uTime: U.uTime }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; varying float vD; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }',
      /* the sheets of light thin out near the eye, so that one who stands in them is not blinded by them */
      fragmentShader: `uniform vec3 uSunColor; uniform vec3 uSkyColor; uniform float uTime; varying vec2 vUv; varying float vD;
        void main() { vec3 c = uSunColor * 0.75 + uSkyColor * 0.3; float y = fract(vUv.y), x = vUv.x;
          if (vUv.y > 1.5) { gl_FragColor = vec4(c * 1.6, 1.0); return; }
          float a = smoothstep(0.0, 0.3, x) * smoothstep(1.0, 0.7, x) * (0.035 + 0.13 * y * y) * (0.9 + 0.1 * sin(uTime * 0.7 + x * 9.0)) * smoothstep(0.8, 5.0, vD);
          gl_FragColor = vec4(c * a, 1.0); }`,
    });
    const m = new THREE.Mesh(g, mat); m.name = 'vale:falls-cave-light'; m.renderOrder = 3; m.frustumCulled = true; g.computeBoundingSphere(); scene.add(m); }

  /* what gives it away from the pool (the Deepwood's cave has a bird and the noon sun: world/fallshint.js). Here it is
     the dark of the opening itself, seen through the falling water at its foot: a soft shadow laid over the spray, which
     else hides the mouth altogether. Drawn only; a first guess */
  { const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec2 vUv; void main() { vec2 p = (vUv - vec2(0.5, 0.36)) * vec2(2.0, 2.3); float d = dot(p, p); gl_FragColor = vec4(0.03, 0.06, 0.07, 0.62 * exp(-d * 2.2) * smoothstep(1.0, 0.45, d) * smoothstep(0.0, 0.12, vUv.y)); }' });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.0), mat); m.name = 'vale:falls-cave-shadow'; m.position.set(MX, 1.3, Z0 + 2.2); m.rotation.x = -0.4; m.renderOrder = 12; scene.add(m); }

  // ---- what holds a body: the pocket under the land, its floor, the rock either side, the roof and the back
  const xs = L.map((q) => q.x), zs = L.map((q) => q.z), x0 = Math.min(...xs) - 6, x1 = Math.max(...xs) + 6, z0 = Math.min(...zs) - 6, z1 = Z0 + C.lip;
  zone.floor((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, (lx, lz) => { const x = (x0 + x1) / 2 + lx, z = (z0 + z1) / 2 + lz; return z > Z0 && Math.abs(x - MX) > C.mouth + 0.1 ? -1e9 : vcaveFloor(x, z); });
  /* before the first ring, where the cliff's foot is opened: the land either side is its wall */
  zone.pit(MX, Z0 + C.lip / 2, C.mouth, C.lip / 2 + 0.05, 0, C.under).top = C.lintel + 0.2;
  /* the rock over a piece of the cave ends under the land that lies over it, so that nothing stands in the air above the
     cliff's foot, where the land is only a few metres over the mouth */
  const landOver = (mx, mz, r) => { let m = 1e9; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) m = Math.min(m, H(mx + a * r, mz + b * r)); return m - 0.3; };
  for (let i = 0; i < n - 1; i += 2) {
    const p = L[i], q = L[Math.min(n - 1, i + 2)], mx = (p.x + q.x) / 2, mz = (p.z + q.z) / 2, l = Math.hypot(q.x - p.x, q.z - p.z) || 1, tx = (q.x - p.x) / l, tz = (q.z - p.z) / l, len = l / 2 + 0.2, yaw = Math.atan2(tx, tz);
    const wmax = Math.max(wideS(p.s), wideS(q.s)), wi = Math.min(wideS(p.s), wideS(q.s)) * 0.82, wo = wmax + 1.7, roof = Math.min(roofS(p.s), roofS(q.s)) - 0.45, rock = Math.max(roof + 0.5, Math.min(60, landOver(mx, mz, wo)));
    zone.pit(mx, mz, wmax + 0.4, len, yaw, C.under).top = Math.min(rock, roof + 2);
    for (const sd of [-1, 1]) { const off = sd * (wi + wo) / 2; zone.box(mx - tz * off, mz + tx * off, (wo - wi) / 2, len, yaw, C.under, Math.min(rock, landOver(mx - tz * off, mz + tx * off, 1))); }
    zone.box(mx, mz, wo, len, yaw, roof, rock);
  }
  { const q = L[n - 1]; zone.box(q.x + q.tx * 1.5, q.z + q.tz * 1.5, wideS(END) + 1.7, 1.0, Math.atan2(q.tx, q.tz), C.under, 40); }
  /* the chest, on the beach (it stood on a shelf of rock at the fall's foot: Session 3415). `up` takes it down from the
     land over the cave, where a chest is stood, to the beach */
  const cc = vcaveChest();
  return { chest: { id: 'falls', x: cc.x, z: cc.z, yaw: cc.yaw, up: cc.y - Land.heightAt(cc.x, cc.z), reach: 1 }, mesh };
}
