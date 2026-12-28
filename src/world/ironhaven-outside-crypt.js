/* global THREE */
/* Ironhaven, piece 9 (Session 3544): the Crypt of Embers' door and the grey fields (docs/regions/ironhaven.md, place 6;
   the canon's name: "oldest binding stones in the region", and a farmer's wheat that grows grey near it).
   On the heath 780 m east of the road. A paved court; on its east side a cairn of dark stone in three low rounds
   with a porch in its west face, and in the porch the door: iron, shut, nothing behind it. Six binding stones stand
   about the court and a seventh lies; four still carry their script, which shows amber after dark (a draft: which
   of them have failed is the story's to say). Three old fields lie round it inside tumbled walls, and what grows
   in them is thin and grey. The wheat is drawn here, in this piece's own mesh, only near to; far off a field is a
   grey sheet laid on the land. Every roll that lays a wall's gaps, a stone's lean or a stalk is from a stream keyed
   by the place and its index */
import { rng } from '../core/util.js';
import { heightAt } from './land.js';
import { Mesher, SURF } from './kit.js';
import { hex, ring, mass, floorIn, portal, nearFar, face } from './ironhaven-outside-kit.js';

export const CRYPT = {
  x: 520, z: 640, court: 13, house: [538, 640], near: 210,
  /* the fields: middle, half sizes, turn; `gate`: the side with a gap toward the court (0 +x, 1 +z, 2 -x, 3 -z) */
  fields: [{ x: 476, z: 603, hx: 25, hz: 15, yaw: 0.07, gate: 1 }, { x: 481, z: 684, hx: 27, hz: 16, yaw: -0.05, gate: 3 }, { x: 572, z: 646, hx: 16, hz: 25, yaw: 0.1, gate: 2 }],
  /* the stones: degrees round the court from east through south, how tall, whether its script still shows */
  stones: [[64, 3.9, 1], [101, 3.2, 0], [139, 4.3, 1], [-62, 3.5, 1], [-98, 4.1, 1], [-141, 3.0, 0]], fallen: [171, 3.6],
};
const DARK = [0x4f5153, 0x57595a, 0x484a4d], FLAG = 0x6a6a66, MONO = [0x5b5d5e, 0x525456, 0x646563], WALL = [0x6f6d66, 0x7a776f, 0x66645e], IRON = 0x2b2726, RUSTB = 0x4d2e22;
const WHEAT = [0xa6a69d, 0xb2b2a8, 0x9a9a92, 0xbdbdb2], ASH = 0x8d8d85;

function field(N, F, Wh, zone, f, k) {
  const R = rng('ironhaven:crypt:field:' + k), c = Math.cos(f.yaw), s = Math.sin(f.yaw), W = (x, z) => [f.x + x * c + z * s, f.z - x * s + z * c];
  /* the wall: lengths of dry stone on the land, some fallen out; a gap for the gate */
  const sides = [[[f.hx, -f.hz], [f.hx, f.hz]], [[f.hx, f.hz], [-f.hx, f.hz]], [[-f.hx, f.hz], [-f.hx, -f.hz]], [[-f.hx, -f.hz], [f.hx, -f.hz]]];
  sides.forEach(([a, b], si) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 5.5), yawL = Math.atan2(-(b[1] - a[1]), b[0] - a[0]) + f.yaw;
    for (let i = 0; i < n; i++) {
      const gate = si === f.gate && i === Math.floor(n / 2), gone = R() < 0.16; if (gate) continue;
      const t = (i + 0.5) / n, p = W(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), g = heightAt(p[0], p[1]), h = gone ? R.range(0.25, 0.45) : R.range(0.95, 1.2), hl = L / n / 2 + 0.05;
      N.ink(WALL[(i + si) % 3], SURF.stone, 0.14).box(p[0], g - 0.4 + (h + 0.4) / 2, p[1], hl, (h + 0.4) / 2, gone ? 0.6 : 0.38, yawL, 0.75);
      if (!gone) { F.ink(WALL[0], SURF.stone, 0.1).box(p[0], g + h / 2, p[1], hl, h / 2, 0.4, yawL, 0.75, 2); zone.box(p[0], p[1], hl, 0.38, yawL, g - 1, g + h); }
      else if (R() < 0.6) { const q = W(a[0] + (b[0] - a[0]) * t + R.range(-0.6, 0.6), a[1] + (b[1] - a[1]) * t + R.range(-0.6, 0.6)); N.box(q[0] + R.range(-1, 1), g + 0.12, q[1] + R.range(-1, 1), 0.35, 0.2, 0.28, R.range(0, 3), 0.8, 2); }
    }
  });
  /* far off, and under the stalks: the field as a grey sheet on the land */
  const nx = 8, nz = 6, at = (i, j, up) => { const p = W(-f.hx + 1 + (2 * f.hx - 2) * i / nx, -f.hz + 1 + (2 * f.hz - 2) * j / nz); return [p[0], heightAt(p[0], p[1]) + up, p[1]]; };
  F.ink(ASH, SURF.plain, 0.1); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) F.quad(at(i, j, 0.55), at(i, j + 1, 0.55), at(i + 1, j + 1, 0.55), at(i + 1, j, 0.55));
  /* the wheat: thin, grey, in drifts; each stalk two faces, its head swaying */
  const area = 4 * (f.hx - 1.2) * (f.hz - 1.2), tufts = Math.round(area * 0.8), blade = (x, y, z, a, h, lean) => {
    const dx = Math.cos(a), dz = Math.sin(a), tx = x + Math.cos(a + 1.3) * lean, tz = z + Math.sin(a + 1.3) * lean, A = [x - dx * 0.015, y, z - dz * 0.015], B = [x + dx * 0.015, y, z + dz * 0.015], C = [tx + dx * 0.045, y + h, tz + dz * 0.045], D = [tx - dx * 0.045, y + h, tz - dz * 0.045];
    Wh.quad(A, B, C, D, 0.6, 0.6, 1.1, 1.1, 0, 0, 0.55, 0.55); Wh.quad(B, A, D, C, 0.6, 0.6, 1.1, 1.1, 0, 0, 0.55, 0.55);
  };
  for (let i = 0; i < tufts; i++) {
    const lx = R.range(-f.hx + 1.2, f.hx - 1.2), lz = R.range(-f.hz + 1.2, f.hz - 1.2), p = W(lx, lz), thin = 0.5 + 0.5 * Math.sin(lx * 0.31 + k) * Math.cos(lz * 0.27 - k); if (R() > 0.55 + 0.45 * thin) continue;
    const g = heightAt(p[0], p[1]); Wh.ink(WHEAT[i % 4], SURF.plain, 0.12);
    for (let b = 0; b < 3; b++) blade(p[0] + R.range(-0.3, 0.3), g - 0.03, p[1] + R.range(-0.3, 0.3), R.range(0, 6.28), R.range(0.8, 1.25), R.range(0.05, 0.3));
  }
}
/* a binding stone: a tall rough slab, leaning a little, a band of script on the face that looks at the court */
function stone(N, F, zone, x, z, h, lit, R, face) {
  const g = heightAt(x, z), yaw = face + R.range(-0.2, 0.2), c = Math.cos(yaw), s = Math.sin(yaw), lean = [R.range(-0.25, 0.25), R.range(-0.25, 0.25)], w = R.range(0.62, 0.8), d = R.range(0.34, 0.44), col = MONO[Math.floor(R() * 3)];
  const P = (lx, y, lz, k) => [x + (lx * c + lz * s) * k + lean[0] * (y / h), g - 0.5 + y, z + (-lx * s + lz * c) * k + lean[1] * (y / h)];
  for (const X of [N, F]) { X.ink(col, SURF.plaster, 0.14); const lv = X === N ? [[0, 1.08], [h * 0.45 + 0.5, 1], [h + 0.5, 0.62]] : [[0, 1.05], [h + 0.5, 0.65]];
    for (let i = 0; i < lv.length - 1; i++) { const [ya, ka] = lv[i], [yb, kb] = lv[i + 1]; hex(X, [P(-w, ya, -d, ka), P(w, ya, -d, ka), P(w, yb, -d, kb), P(-w, yb, -d, kb), P(-w, ya, d, ka), P(w, ya, d, ka), P(w, yb, d, kb), P(-w, yb, d, kb)], 0.8, i < lv.length - 2 ? 3 : 2); } }
  /* (the stone's own colour under the script: the strokes glow by themselves, and an amber ground was a flat orange panel by day; Session 3607) */
  if (lit) { N.ink(col, SURF.script, 0); const e = d + 0.03; N.quad(P(-w * 0.7, h * 0.22 + 0.5, e, 1.04), P(w * 0.7, h * 0.22 + 0.5, e, 1.04), P(w * 0.7, h * 0.8 + 0.5, e, 0.78), P(-w * 0.7, h * 0.8 + 0.5, e, 0.78)); }
  zone.circle(x + lean[0] * 0.4, z + lean[1] * 0.4, w * 0.95, g - 1, g + h);
}

export function* buildCrypt(g, zone) {
  const C = CRYPT, N = new Mesher(35471), F = new Mesher(35472), Wh = new Mesher(35473), R = rng('ironhaven:crypt'), g0 = heightAt(C.x, C.z), yC = g0 + 0.5, [hx, hz] = C.house;
  /* the court: flags, level, a kerb's height over the heath */
  const court = ring(rng('ironhaven:crypt:court'), C.x, C.z, C.court, C.court, 16, 0.02);
  for (const X of [N, F]) { X.ink(FLAG, SURF.slab, 0.12); mass(X, R, court, g0 - 1.6, yC, { bands: 1, foot: 0.5, cap: FLAG, capSurf: SURF.slab }); }
  floorIn(zone, court, yC);
  yield; /* the cairn: three rounds of dark stone, each stood on */
  const rounds = [[8.5, 3.9, 16], [6.2, 6.2, 14], [3.8, 7.9, 10]]; let below = g0 - 1.5;
  rounds.forEach(([r, up, n], i) => {
    const pts = []; for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * Math.PI * 2; pts.push([hx + Math.cos(a) * r, hz + Math.sin(a) * r]); }
    for (const X of [N, F]) { X.ink(DARK[i], SURF.stone, 0.12); mass(X, R, X === N ? pts : pts.filter((_, k) => k % 2 === 0), below, yC + up, { bands: 1, foot: 0.35, cap: DARK[(i + 1) % 3], capSurf: SURF.slab }); }
    zone.circle(hx, hz, r * Math.cos(Math.PI / n), -1e9, yC + up - 0.45); floorIn(zone, pts, yC + up); below = yC + up - 0.5;
  });
  /* a stone set on its crown */
  for (const X of [N, F]) X.ink(MONO[1], SURF.plaster, 0.12).drum(hx, yC + 7.9, hz, 0.7, 0.4, 1.7, 6, true, 0.8); zone.box(hx, hz, 0.6, 0.6, 0, yC + 7, yC + 9.6);
  yield; /* the porch: a block of the same stone standing out of the cairn's west face, the door in it */
  const fx = hx - 8.5 - 2.4, half = 3.1, top = 4.5, a0 = 1.6, spring = 2.1, n = 3, da = 0.28, dd = 0.4, back = hx - 7.6;
  for (const X of [N, F]) {
    X.ink(DARK[1], SURF.stone, 0.1);
    X.box((fx + n * dd + back) / 2, (g0 - 1.5 + yC + top) / 2, hz, (back - fx - n * dd) / 2, (yC + top - g0 + 1.5) / 2, half, 0, 0.75);
    for (const sz of [-1, 1]) X.box(fx + n * dd / 2, (g0 - 1.5 + yC + top) / 2, hz + sz * (half + a0) / 2, n * dd / 2, (yC + top - g0 + 1.5) / 2, (half - a0) / 2, 0, 0.75);
    X.box(fx + n * dd / 2, yC + (spring + a0 * 0.99 + top) / 2, hz, n * dd / 2, (top - spring - a0 * 0.99) / 2, a0, 0, 1);
    const S = X === N ? 8 : 4; for (let i = 0; i < S; i++) { const t0 = Math.PI * i / S, t1 = Math.PI * (i + 1) / S, e = (t) => [fx, yC + spring + Math.sin(t) * a0, hz - Math.cos(t) * a0], u = (t) => [fx, yC + spring + a0, hz - Math.cos(t) * a0]; face(X, u(t1), u(t0), e(t0), e(t1)); }
    X.ink(DARK[2], SURF.slab, 0.08).box((fx + back) / 2 - 0.15, yC + top + 0.2, hz, (back - fx) / 2 + 0.3, 0.2, half + 0.3, 0, 1);
  }
  zone.box((fx + n * dd + back) / 2, hz, (back - fx - n * dd) / 2, half, 0, -1e9, yC + top - 0.05); zone.floor((fx + back) / 2 - 0.15, hz, (back - fx) / 2 + 0.3, half + 0.3, 0, yC + top + 0.4);
  const o = { at: [fx, yC, hz], yaw: Math.PI / 2, a0, spring, n, da, dd, half, top: yC + top - 0.05, stone: DARK, surf: SURF.stone, leaf: IRON, band: RUSTB, bands: [0.2, 0.62, 1.0], bandH: 0.13, ringY: 1.45, ringR: 0.22, seg: 8 };
  portal(N, zone, o); portal(F, null, { ...o, seg: 4 });
  /* the script over the door: the one line of it that still burns */
  N.ink(DARK[1], SURF.script, 0).quad([fx - 0.03, yC + 3.86, hz - 2.4], [fx - 0.03, yC + 3.86, hz + 2.4], [fx - 0.03, yC + 4.3, hz + 2.4], [fx - 0.03, yC + 4.3, hz - 2.4]);
  yield; /* the binding stones about the court, and the one that lies */
  C.stones.forEach(([deg, h, lit], i) => { const a = deg * Math.PI / 180, x = C.x + Math.cos(a) * (C.court - 1.6), z = C.z + Math.sin(a) * (C.court - 1.6); stone(N, F, zone, x, z, h, lit, rng('ironhaven:crypt:stone:' + i), Math.atan2(-(C.x - x), -(C.z - z)) + Math.PI); });
  { const a = C.fallen[0] * Math.PI / 180, x = C.x + Math.cos(a) * (C.court + 2.2), z = C.z + Math.sin(a) * (C.court + 2.2), gy = heightAt(x, z), yaw = 0.5;
    for (const X of [N, F]) X.ink(MONO[2], SURF.plaster, 0.14).box(x, gy + 0.15, z, C.fallen[1] / 2, 0.38, 0.6, yaw, 0.75, 2); zone.box(x, z, C.fallen[1] / 2, 0.6, yaw, gy - 1, gy + 0.08); zone.floor(x, z, C.fallen[1] / 2, 0.6, yaw, gy + 0.53); }
  for (const [k, f] of C.fields.entries()) { yield; field(N, F, Wh, zone, f, k); }
  /* near to: the stone, and the wheat as a mesh of its own that throws no shadow (a shadow a stalk is half the place's cost) */
  const near = new THREE.Group(), wheat = (yield, yield* Wh.meshSteps('ironhaven:crypt:wheat')); wheat.castShadow = false; near.matrixAutoUpdate = false; near.add(yield* N.meshSteps('ironhaven:crypt:near'), wheat); yield;
  const lod = nearFar(g, 'ironhaven:crypt', [C.x, g0 + 2, C.z], near, F.mesh('ironhaven:crypt:far'), C.near);
  return { lod };
}
