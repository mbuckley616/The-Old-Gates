/* global THREE */
// The hollow (backlog 1.14, "a cave"; Session 3391): a cave in the hillside over the bay's north shore, in the vale's far
// east. It is not the wolves' den, which is a hump of pale limestone on level ground with a short straight way in: this is
// a crag of dark granite standing out of a slope, whose brow hangs out over a wide low mouth; the way in climbs with the
// hill, turns hard to the east and opens into a chamber under the hill's shoulder. A boar and her young root on the
// trampled ground before the mouth, and an old boar keeps the chamber, where a chest stands at the back.
//
// How it is made. The cave's own skin is swept along its middle line, as the den's is. The crag over it is not swept (a
// sweep folds on the inside of a bend this tight): it is a sheet laid over the cave's plan, as high at each place as the
// roof beneath it wants, cut off square at the mouth's plane; and the cut is a face that leans out as it rises, so that
// its crest overhangs the mouth. The floor is the land's own, bare in the masks (`hollowPaint`, called by world/land.js).
// What stops a body is laid from the same plan: rock where the plan is rock, a roof wherever it is cave, and the brow.
// This file is imported by world/land.js, so nothing here may touch another module as it loads: only inside a function.
import * as Land from './land.js';
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { rng, fbm, drain } from '../core/util.js';
import { under } from './under.js';   /* what is heard inside (Session 3404, follow-up), on a line of its own */

/* Where it is, and its middle line from the mouth inward: [x, z off the mouth (+ east, + south), half width at the floor,
   height over the floor]. The mouth looks due south, down the slope to the bay. `thick` is the rock outside the walls,
   `rock` the rock over the roof, `brow` how far the crest hangs out before the mouth. Every size is a first guess */
export const HOLLOW = {
  x: 872, z: -66, thick: 2.6, rock: 1.9, brow: 2.7,
  rings: [[0, 0, 3.3, 2.7], [0, -2.5, 2.9, 2.7], [0, -5.2, 2.2, 2.6], [0.1, -8, 1.9, 2.6], [0.9, -10.8, 1.9, 2.7], [2.8, -13.2, 2.0, 2.8],
    [5.6, -14.5, 2.1, 2.9], [8.3, -15.0, 2.7, 3.2], [10.8, -15.2, 4.3, 3.7], [13.4, -15.4, 5.5, 4.1], [16.2, -15.5, 5.8, 4.2], [19, -15.4, 4.9, 3.8], [21.4, -15.2, 3.0, 2.9]],
  /* who lives there (actors/foes.js makes them; the kind is the boar's own, and the young are the same boar drawn smaller) */
  foes: [
    { id: 'hollow:0', kind: 'boar', at: [-2.2, 8.5], yaw: 2.2 },
    { id: 'hollow:1', kind: 'boar', at: [2.6, 10.5], yaw: -2.4, scale: 0.7, hp: 28, power: 6 },
    { id: 'hollow:2', kind: 'boar', at: [0.8, 5.6], yaw: 2.9, scale: 0.66, hp: 28, power: 6 },
    { id: 'hollow:3', kind: 'boar', at: [15.2, -15.6], yaw: 1.5, scale: 1.18, hp: 84, power: 12 },
  ],
  chest: { id: 'hollow', reach: 2 },   /* behind the old boar: filled by the rule (game/loot.js) */
  /* the trampled ground before the mouth, off the mouth */
  patch: [0.4, 8.5, 7],
};
export const hollowFoes = () => HOLLOW.foes.map((o) => { const { at, ...rest } = o; return { ...rest, x: HOLLOW.x + at[0], z: HOLLOW.z + at[1] }; });

/* the middle line in the world, every half metre: x, z, the way in (tx, tz), half width, height, distance from the mouth */
let LINE = null;
export function hollowLine() {
  if (LINE) return LINE;
  const R = HOLLOW.rings, P = (i) => R[Math.max(0, Math.min(R.length - 1, i))], o = [];
  for (let i = 0; i < R.length - 1; i++) {
    const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.5));
    for (let k = 0; k < n; k++) { const t = k / n, f = (j) => 0.5 * (2 * b[j] + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t * t * t);
      o.push({ x: HOLLOW.x + f(0), z: HOLLOW.z + f(1), w: b[2] + (c[2] - b[2]) * t, h: b[3] + (c[3] - b[3]) * t }); }
  }
  const L = R[R.length - 1]; o.push({ x: HOLLOW.x + L[0], z: HOLLOW.z + L[1], w: L[2], h: L[3] });
  let s = 0; o.forEach((q, i) => { const a = o[Math.max(0, i - 1)], b = o[Math.min(o.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; q.tx = (b.x - a.x) / l; q.tz = (b.z - a.z) / l; if (i) s += Math.hypot(q.x - o[i - 1].x, q.z - o[i - 1].z); q.s = s; });
  o[0].tx = 0; o[0].tz = -1;   /* the mouth's ring lies in the mouth's plane */
  return (LINE = o);
}
/* the nearest point of the line to a place, and how far */
function near(L, x, z) { let b = null, bd = 1e9; for (const q of L) { const d = Math.hypot(x - q.x, z - q.z); if (d < bd) { bd = d; b = q; } } return { q: b, d: bd }; }
/* is a place on the cave's floor: within `k` of a ring's half width of the line, not before the mouth's plane, and not
   more than a metre beyond the last ring */
function inCave(L, x, z, k = 0.84) {
  if (z > HOLLOW.z) return false;
  const E = L[L.length - 1]; if ((x - E.x) * E.tx + (z - E.z) * E.tz > 1.0) return false;
  for (const q of L) if (Math.hypot(x - q.x, z - q.z) < q.w * k) return true;
  return false;
}

/* The masks (world/land.js, `valePaint`): no tree or strewn rock through the crag, bare earth on the cave's floor and out
   under its walls, and the ground before the mouth trampled to earth, with a worn way down from it */
export function hollowPaint(g, { X, Z, stroke, disc }) {
  const L = hollowLine(), E = L[L.length - 1], pts = [...L, { x: E.x + E.tx * 2.5, z: E.z + E.tz * 2.5 }];
  for (let i = 0; i < pts.length; i += 3) disc(pts[i].x, pts[i].z, (pts[i].w || E.w) + HOLLOW.thick + 1.2, '#300000', 2);
  for (let i = 0; i < pts.length; i += 2) disc(pts[i].x, pts[i].z, (pts[i].w || E.w) + 1.6, '#900000', 0.8);
  const [px, pz, pr] = HOLLOW.patch;
  disc(HOLLOW.x + px, HOLLOW.z + pz, pr, '#600000', 3); disc(HOLLOW.x + px - 1, HOLLOW.z + pz - 1.5, pr * 0.55, '#900000', 2);
  stroke([{ x: HOLLOW.x, z: HOLLOW.z + 1 }, { x: HOLLOW.x + px, z: HOLLOW.z + pz }, { x: HOLLOW.x - 2, z: HOLLOW.z + 19 }, { x: HOLLOW.x + 1, z: HOLLOW.z + 28 }], 2.4, '#500000', 2);
}

export function buildHollow(scene, out) { return drain(buildHollowSteps(scene, out)); }
export function* buildHollowSteps(scene, out) {
  const Zn = Zones.vale, H = (x, z) => Land.heightAt(x, z);
  const M = new Mesher(3391), R = rng('hollow'), L = hollowLine(), n = L.length, END = L[n - 1].s, A = 18, Z0 = HOLLOW.z, MX = HOLLOW.x;
  /* what is heard in it (world/under.js; Session 3404, follow-up): a cave, from the mouth's plane in, on its own floor
     (`inCave`, a little wider) and under its own roof. The open air is gone three metres up the way in; on the crag
     overhead, and under the brow before the mouth, you are in the open */
  yield; { const xs = L.map((q) => q.x), zs = L.map((q) => q.z), m = 7;
    under({ id: 'hollow', zone: 'vale', kind: 'cave', size: END, box: [Math.min(...xs) - m, Math.max(...xs) + m, Math.min(...zs) - m, Z0],
      at(x, y, z) {
        if (!inCave(L, x, z, 1.05)) return null;
        const { q } = near(L, x, z); if (y > Land.heightAt(q.x, q.z) + q.h + 0.3) return null;
        const t = Math.max(0, Math.min(1, q.s / 3)); return { k: t * t * (3 - 2 * t) };
      } }); }
  const nz = (x, y, z, f, sd) => fbm(x * f + y * 0.37 * f, z * f - y * 0.41 * f, 3, sd);
  /* how much of the day reaches a point so far in: full at the mouth, about a seventh in the chamber, round the bend */
  const day = (s) => 0.5 + 0.5 * Math.exp(-s / 7);
  const tone = (p) => 0.86 + 0.2 * nz(p[0], p[1], p[2], 0.25, 31) + 0.08 * nz(p[0], p[1], p[2], 1.3, 37);
  const face = (a, b, c, d, ref, toward, k = [1, 1, 1, 1]) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nzz = ux * vy - uy * vx, mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2, mz = (a[2] + c[2]) / 2;
    const dot = nx * (ref[0] - mx) + ny * (ref[1] - my) + nzz * (ref[2] - mz);
    if ((dot > 0) === toward) M.quad(a, b, c, d, k[0], k[1], k[2], k[3]); else M.quad(a, d, c, b, k[0], k[3], k[2], k[1]);
  };
  const DARK = [0x6b665f, 0x625e58, 0x716b62, 0x5b5852], damp = [0x8c857a, 0x857e72, 0x7a7469];

  // ---- the cave's own skin, facing in: a broad arch, flat-headed, on walls that stand nearly straight
  const ARCH = 0.42;
  const at = (q, j) => {
    const th = (j / A) * Math.PI, c = Math.cos(th), sn = Math.sin(th), fy = H(q.x, q.z);
    let X = q.w * Math.sign(c) * Math.pow(Math.abs(c), ARCH), Y = q.h * sn;
    const r = Math.max(1.5, Math.hypot(X, Y)), off = 0.24 * nz(q.x + X * 0.2, Y, q.z, 0.7, 17) * Math.min(1, q.s / 1.5 + 0.35);
    X *= 1 + off / r; Y *= 1 + off / r;
    const x = q.x - q.tz * X, z = q.z + q.tx * X;
    return [x, (j === 0 || j === A) ? H(x, z) - 0.4 : fy + Y, z];
  };
  const IN = L.map((q) => { const o = []; for (let j = 0; j <= A; j++) o.push(at(q, j)); return o; });
  const mid = (q, f = 0.45) => [q.x, H(q.x, q.z) + q.h * f, q.z];
  yield; for (let i = 0; i < n - 1; i++) for (let j = 0; j < A; j++) { yield;
    const a = IN[i][j], b = IN[i + 1][j], c = IN[i + 1][j + 1], d = IN[i][j + 1], ki = day(L[i].s), kj = day(L[i + 1].s), low = (jj) => (jj === 0 || jj === A ? 0.7 : 1);
    M.ink(damp[0], SURF.plaster, 0.04); face(a, b, c, d, mid(L[i]), true, [ki * low(j) * tone(a), kj * low(j) * tone(b), kj * low(j + 1) * tone(c), ki * low(j + 1) * tone(d)]);
  }
  yield; { const q = L[n - 1], k = day(q.s), back = [q.x + q.tx * 1.3, H(q.x, q.z) + q.h * 0.42, q.z + q.tz * 1.3];
    for (let j = 0; j < A; j++) { M.ink(damp[0], SURF.plaster, 0.04); const a = IN[n - 1][j], b = IN[n - 1][j + 1]; face(a, b, back, back, mid(q), true, [k * tone(a), k * tone(b), k * 0.8, k * 0.8]); }
    face(IN[n - 1][A], IN[n - 1][0], back, back, mid(q), true, [k * 0.7, k * 0.7, k * 0.8, k * 0.8]); }

  const TOP = { crown: 0 };
  // ---- the crag: how high the rock stands over a place of the plan (null where there is none)
  const topAt = (x, z) => {
    let best = null, crown = 0;
    const wob = 1.5 * nz(x, 0, z, 0.16, 7) + 0.6 * nz(x, 0, z, 0.5, 8);   /* the crag's edge wanders */
    for (let i = 0; i < n; i += 2) { const q = L[i], t = Math.hypot(x - q.x, z - q.z) / (q.w + HOLLOW.thick + 0.8 + wob);
      if (t >= 1) continue; const c = Math.pow(1 - Math.pow(t, 5), 0.4), y = H(q.x, q.z) + (q.h + HOLLOW.rock + 1.2 * Math.max(0, nz(q.x, 3, q.z, 0.1, 9))) * c; if (best === null || y > best) { best = y; crown = c; } }
    if (best === null) return null;
    /* the granite weathers in slabs: it stands in steps a metre and more high, each with a ledge, and is lumpy over that */
    const y = best + 0.7 * nz(x, 0, z, 0.2, 11), st = 1.25, ph = y / st + 0.4 * nz(x, 0, z, 0.1, 19), fl = Math.floor(ph), fr = ph - fl, e = Math.min(1, Math.max(0, (fr - 0.3) / 0.4));
    TOP.crown = crown;
    return (fl + e * e * (3 - 2 * e)) * st - 0.4 * nz(x, 0, z, 0.1, 19) * st + 0.22 * nz(x, 0, z, 0.9, 13);
  };
  /* the sheet's columns: the mouth's own arch, corner for corner, and a step of 0.8 m either side of it */
  const m0 = IN[0], XS = [];
  yield; { const xa = Math.min(m0[0][0], m0[A][0]), xb = Math.max(m0[0][0], m0[A][0]);
    for (let x = MX - 11; x < xa - 0.3; x += 0.8) XS.push({ x });
    const arch = m0.map((p, j) => ({ x: p[0], j })).sort((a, b) => a.x - b.x); for (const c of arch) if (!XS.length || c.x > XS[XS.length - 1].x + 0.02) XS.push(c);
    for (let x = xb + 0.5; x <= MX + 32; x += 0.8) XS.push({ x }); }
  const NX = XS.length, STEP = 0.8, NZ = 36, brow = (x) => HOLLOW.brow * Math.max(0, 1 - Math.pow(Math.abs(x - MX) / 7.4, 4)) * (1 + 0.25 * nz(x, 0, Z0, 0.3, 61));
  /* a corner of the sheet: row k back from the mouth's plane. The first rows are carried forward with the crest, which
     hangs out before the mouth. Its fourth number is how flat the sheet lies there, for what grows on it */
  const yOf = (x, z) => { const t = topAt(x, z), g = H(x, z); return t === null || t < g - 0.2 ? null : t; };
  const G0 = [];
  yield; for (let k = 0; k <= NZ; k++) { const row = []; for (let i = 0; i < NX; i++) { const x = XS[i].x, z = Z0 - k * STEP, y = yOf(x, z), f = Math.max(0, 1 - k / 5); row.push({ x, z: z + brow(x) * f * f, y, g: H(x, z + brow(x) * f * f), crown: y === null ? 0 : TOP.crown }); } G0.push(row); }
  const P3 = (v) => [v.x, v.y === null ? v.g - 0.7 : v.y, v.z];
  /* the sheet's height as it is drawn over (x, z), between its four corners (Session 3455): what is stood on and what is
     solid follow this, not the crag's own steps, which the sheet's 0.8 m corners round off; stood on the steps a body
     was as much as two metres over the drawn rock where the sheet slopes across one, or down off the crag's edge (the
     probe: 161 of 1,224 drops). The rows nearest the mouth lean out with the brow, and are read here where they would
     stand without it */
  const sheetAt = (x, z) => {
    const kf = (Z0 - z) / STEP; if (kf < 0 || kf > NZ) return null;
    let lo = 0, hi = NX - 1; if (x < XS[0].x || x > XS[hi].x) return null;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (XS[m].x <= x) lo = m; else hi = m; }
    const k = Math.min(NZ - 1, Math.floor(kf)), u = (x - XS[lo].x) / ((XS[hi].x - XS[lo].x) || 1), w = kf - k;
    const [a, b, c, d] = [G0[k][lo], G0[k][hi], G0[k + 1][hi], G0[k + 1][lo]].map((v) => P3(v)[1]);   /* a corner off the crag is drawn under the land */
    return (a * (1 - u) + b * u) * (1 - w) + (d * (1 - u) + c * u) * w;
  };
  const flat = (k, i) => { const a = G0[k][Math.max(0, i - 1)], b = G0[k][Math.min(NX - 1, i + 1)], c = G0[Math.max(0, k - 1)][i], d = G0[Math.min(NZ, k + 1)][i], pa = P3(a), pb = P3(b), pc = P3(c), pd = P3(d);
    const gx = (pb[1] - pa[1]) / (Math.abs(pb[0] - pa[0]) || 1), gz = (pd[1] - pc[1]) / (Math.hypot(pd[2] - pc[2], 0.01)); return 1 / Math.sqrt(1 + gx * gx + gz * gz); };
  const RGB = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; }, ROCK = RGB(DARK[0]), MOSS = RGB(0x5d6a42), TURF = RGB(0x435b26), LICH = RGB(0x8a8a74);
  const skin = (p, fl, crown = 1) => {
    const t = Math.min(1, Math.max(0, (fl - 0.86 + 0.1 * nz(p[0], p[1], p[2], 0.2, 23)) / 0.08)) * Math.min(1, Math.max(0, (crown - 0.9) / 0.07)), m = Math.min(1, Math.max(0, (fl - 0.6 + 0.14 * nz(p[0], p[1], p[2], 0.5, 41)) / 0.16));
    const li = Math.max(0, nz(p[0], p[1], p[2], 0.6, 53) - 0.25) * 0.9, k = tone(p), c = ROCK.map((v, i) => { const r = v + (LICH[i] - v) * li; return r + (MOSS[i] - r) * m * 0.75; });
    return c.map((v, i) => (v + (TURF[i] - v) * t) * (k + (1 - k) * t * 0.5));
  };
  const faceRGB = (a, b, c, d, ref, ca, cb, cc, cd) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nzz = ux * vy - uy * vx, mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2, mz = (a[2] + c[2]) / 2;
    M.surf = SURF.plaster;
    if (nx * (ref[0] - mx) + ny * (ref[1] - my) + nzz * (ref[2] - mz) < 0) M.quadRGB(a, b, c, d, ca, cb, cc, cd); else M.quadRGB(a, d, c, b, ca, cd, cc, cb);
  };
  yield; for (let k = 0; k < NZ; k++) for (let i = 0; i < NX - 1; i++) { yield;
    const v = [G0[k][i], G0[k][i + 1], G0[k + 1][i + 1], G0[k + 1][i]]; if (v.every((q) => q.y === null)) continue;
    const p = v.map(P3), fl = [flat(k, i), flat(k, i + 1), flat(k + 1, i + 1), flat(k + 1, i)], c = p.map((q, e) => skin(q, v[e].y === null ? 0.3 : fl[e], v[e].crown));
    faceRGB(p[0], p[1], p[2], p[3], [p[0][0], p[0][1] - 6, p[0][2]], c[0], c[1], c[2], c[3]);
  }
  // ---- the face at the mouth's plane: from the ground, or from the mouth's own arch, up to the crest, leaning out as it
  // rises; its underside over the mouth is the overhang, and is in its own shadow
  yield; { const NV = 8, col = (i) => { const c = XS[i], top = G0[0][i], foot = c.j !== undefined ? m0[c.j] : [c.x, H(c.x, Z0) - 0.6, Z0], o = [];
      const ty = top.y === null ? foot[1] : Math.max(top.y, foot[1]), b = brow(c.x);
      for (let v = 0; v <= NV; v++) { const u = v / NV, y = foot[1] + (ty - foot[1]) * u, lean = b * Math.pow(u, 2.1), lump = v > 0 && v < NV && top.y !== null ? 0.5 * nz(c.x, y * 1.6, Z0, 0.3, 29) * Math.min(1, u * 3) : 0; o.push([c.x, y, (v === NV ? top.z : Z0 + lean + lump)]); }
      o.live = top.y !== null; o.under = c.j !== undefined && c.j > 0 && c.j < A; return o; };
    const C = XS.map((_, i) => col(i));
    for (let i = 0; i < NX - 1; i++) { if (!C[i].live && !C[i + 1].live) continue;
      for (let v = 0; v < NV; v++) { const a = C[i][v], b = C[i + 1][v], c = C[i + 1][v + 1], d = C[i][v + 1];
        /* darker under the brow, where the sky does not reach */
        const sh = (p, und, vv) => tone(p) * (und ? 0.5 + 0.5 * Math.min(1, vv / NV * 2) : 0.82 + 0.18 * (vv / NV));
        M.ink(DARK[0], SURF.plaster, 0.04); face(a, b, c, d, [a[0], a[1] - 4, a[2] + 40], true, [sh(a, C[i].under, v), sh(b, C[i + 1].under, v), sh(c, C[i + 1].under, v + 1), sh(d, C[i].under, v + 1)]); } } }

  // ---- the floor: a skin of earth on the land, darker the deeper, out under the walls' foot and on under the back
  M.at(0, 0, 0, 0);
  yield; { const FL = [0x4a3e30, 0x524435, 0x453a2d, 0x56493a], Lf = [...L, { ...L[n - 1], x: L[n - 1].x + L[n - 1].tx * 1.6, z: L[n - 1].z + L[n - 1].tz * 1.6, s: END + 1.6 }];
    for (let i = 0; i < n; i++) {
      const p = Lf[i], q = Lf[i + 1], ki = day(p.s), kj = day(q.s), m = 8;
      for (let u = 0; u < m; u++) {
        const P = (o, t) => { const X = o.w * 1.2 * (t * 2 - 1), x = o.x - o.tz * X, z = o.z + o.tx * X; return [x, H(x, z) + 0.04, z]; };
        const a = P(p, u / m), b = P(p, (u + 1) / m), c = P(q, (u + 1) / m), d = P(q, u / m);
        M.ink(FL[(i + u) % 2 ? 0 : 2], SURF.plain, 0.1); face(a, b, c, d, [a[0], a[1] + 5, a[2]], true, [ki * 1.25, ki * 1.25, kj * 1.25, kj * 1.25]);
      }
    } }

  // ---- what stops a body, from the plan, in rows half a metre deep: rock where the crag stands and the cave is not; a
  // roof over the cave, as low as its arch at each place but never at a head; and the brow before the mouth
  yield; { const D = 0.5, x0 = MX - 11, x1 = MX + 32, rock = (x, z) => z <= Z0 + 0.01 && !inCave(L, x, z) && yOf(x, z) !== null;
    const roofY = (x, z) => { const { q, d } = near(L, x, z); return H(q.x, q.z) + q.h * 0.8 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.min(1, d / q.w), 2 / ARCH))); };
    const tops = new Map();   /* the crag's top over each half metre of its plan: what is stood on */
    for (let z = Z0 - D / 2; z > Z0 - NZ * STEP; z -= D) {
      let a = null;
      /* (Session 3427) each run of rock is solid up to the crag's own top there and no higher, and is cut where the top
         steps by more than a body steps: until this every run stood to the sky, a wall of nothing over the crag for one
         who glides across it, and one who came down on the crag was thrown out to its edge (the probe of
         tools/solid.mjs: 1,067 of 1,224 bodies dropped onto it) */
      let ylo = 0; const put = (xe) => { Zn.box((a + xe) / 2, z, (xe - a) / 2 + D / 2, D / 2, 0, -1e9, ylo); a = null; };
      for (let x = x0; x <= x1 + D; x += D) {
        const r = x <= x1 && rock(x, z), t = r ? sheetAt(x, z) ?? yOf(x, z) : 0; if (r) tops.set(Math.round((x - x0) / D) + ',' + Math.round((Z0 - D / 2 - z) / D), t);
        if (a !== null && (!r || Math.abs(t - ylo) > 0.35)) put(x - D);
        if (r) { if (a === null) { a = x; ylo = t; } else ylo = Math.min(ylo, t); }
      }
      for (let x = x0; x <= x1; x += 2) {   /* the roof, in pieces two metres long */
        let lo = 1e9, hi = -1e9, xa = null, xb = null;
        for (let u = x; u < x + 2; u += D) if (inCave(L, u, z, 1.0)) { lo = Math.min(lo, roofY(u, z)); hi = Math.max(hi, H(u, z)); if (xa === null) xa = u; xb = u; }
        if (xa !== null) { let cap = hi + 30; for (let u = xa; u <= xb; u += D) { const t = yOf(u, z); if (t !== null) { cap = Math.min(cap, t); tops.set(Math.round((u - x0) / D) + ',' + Math.round((Z0 - D / 2 - z) / D), t); } } Zn.box((xa + xb) / 2, z, (xb - xa) / 2 + D / 2, D / 2, 0, Math.max(lo, hi + 1.95), Math.max(cap, lo + 0.5)); }   /* to the crag's top over it, not thirty metres on */
      }
    }
    /* and the crag's top is stood on: one floor over its plan, its height read from the tops kept above. `high`: it
       holds only one who has come down onto it, so the chest and the boars in the cave under it stay where they are */
    { const zc = Z0 - NZ * STEP / 2, hz = NZ * STEP / 2 + D, xc = (x0 + x1) / 2, hx = (x1 - x0) / 2 + D;
      Zn.floor(xc, zc, hx, hz, 0, (lx, lz) => { const t = tops.get(Math.round((xc + lx - x0) / D) + ',' + Math.round((Z0 - D / 2 - (zc + lz)) / D)); return t === undefined ? -1e9 : sheetAt(xc + lx, zc + lz) ?? t; }, true); }
    const fy = H(MX, Z0); for (let k = 0; k < 4; k++) { const z = Z0 + 0.45 + k * 0.9, b = Math.sqrt(Math.max(0, 1 - (k * 0.9 + 0.9) / (HOLLOW.brow + 0.4))) * 7; if (b > 0.5) Zn.box(MX, z, b, 0.45, 0, fy + 2.75 + k * 0.6, Math.max(fy + 2.75 + k * 0.6 + 0.5, yOf(MX, Z0 - 0.25) ?? fy + 30)); } }   /* to the crag's top at the mouth, not thirty metres over it (Session 3427) */

  // ---- what lies about: blocks come down from the crag either side of the mouth, bones on the trampled ground and in
  // the way in, a carcass's ribs, the old boar's bed of bracken, and a few drips of stone from the chamber's roof
  yield; for (let i = 0; i < 9; i++) { yield;
    const sd = i % 2 ? 1 : -1, x = MX + sd * R.range(5.5, 11), z = Z0 + R.range(0.5, 7), y = H(x, z), w = R.range(0.5, 1.3), d = R.range(0.4, 1.0), hh = R.range(0.25, 0.6);
    M.at(x, y, z, R.range(0, 3.14)).ink(R.pick(DARK), SURF.plaster, 0.15).box(0, hh - 0.35, 0, w, hh, d, 0, 0.8).box(R.range(-0.15, 0.15), hh * 2 - 0.35 + 0.07, R.range(-0.15, 0.15), w * 0.8, 0.08, d * 0.8, 0, 1);
    if (R.chance(0.5)) M.ink(0x5d6a42, SURF.plaster, 0.15).box(R.range(-0.2, 0.2), hh * 2 - 0.35 + 0.16, R.range(-0.2, 0.2), w * 0.5, 0.012, d * 0.5);
    Zn.circle(x, z, Math.min(w, d) * 0.9 + 0.1, -1e9, y + hh * 2 - 0.25);
  }
  yield; for (let i = 0; i < 50; i++) { yield;
    const sd = R.chance(0.5) ? 1 : -1, x = MX + sd * R.range(3.6, 12), z = Z0 + R.range(0.2, 9), y = H(x, z), e = R.range(0.06, 0.22);
    M.at(x, y, z, R.range(0, 3.14)).ink(R.pick(DARK), SURF.plaster, 0.2).box(0, e * 0.4, 0, e * R.range(1, 1.8), e, e * R.range(0.8, 1.4), R.range(-0.3, 0.3), 0.8);
  }
  const [px, pz, pr] = HOLLOW.patch, BONE = 0xd8d0bc;
  yield; for (let i = 0; i < 34; i++) { yield;
    let x, z, k = 1;
    if (i < 22) { const r = Math.sqrt(R()) * pr * 0.85, a = R.range(0, 6.283); x = MX + px + Math.cos(a) * r; z = Z0 + pz + Math.sin(a) * r; }
    else { const q = L[Math.floor(R.range(0, n * 0.5))], X = R.range(-0.75, 0.75) * q.w; x = q.x - q.tz * X; z = q.z + q.tx * X; k = day(q.s); }
    M.at(x, H(x, z) + 0.05, z, R.range(0, 3)).ink(BONE, 0, 0.1).box(0, 0.03, 0, R.range(0.12, 0.3), 0.028, 0.028, 0, k).box(R.range(0.1, 0.3), 0.03, R.range(0.12, 0.3), 0.03, 0.03, R.range(0.08, 0.2), R.range(-0.6, 0.6), k);
  }
  yield; { /* a deer's ribs and its skull, at the patch's edge */
    const x = MX + px + 3.4, z = Z0 + pz + 2.2, y = H(x, z); M.at(x, y, z, 0.7).ink(BONE, 0, 0.08);
    M.box(0, 0.09, 0, 0.05, 0.05, 0.62, 0, 0.8);
    for (let r = 0; r < 6; r++) for (const sd of [-1, 1]) { const zz = -0.5 + r * 0.2; M.box(sd * 0.1, 0.2, zz, 0.035, 0.14, 0.022, 0, 0.9).box(sd * 0.2, 0.32, zz, 0.09, 0.022, 0.022, 0, 1).box(sd * 0.29, 0.2, zz, 0.022, 0.12, 0.022, 0, 0.9); }
    M.box(0, 0.11, -0.86, 0.1, 0.09, 0.15, 0, 0.7).box(0, 0.07, -1.06, 0.055, 0.05, 0.1, 0, 0.7); }
  M.at(0, 0, 0, 0);
  const ch = L.find((q) => q.s > END - 7);
  yield; for (let i = 0; i < 110; i++) { const r = Math.sqrt(R()) * 2.5, a = R.range(0, 6.283), x = ch.x + 1.5 + Math.cos(a) * r, z = ch.z + 2.2 + Math.sin(a) * r * 0.8, y = H(x, z) + 0.05 + (2.5 - r) * 0.05 + R.range(0, 0.06);
    M.at(x, y, z, R.range(0, 3.14)).ink(R.pick([0x3a2e1b, 0x44351e, 0x302716, 0x36341b]), SURF.thatch, 0.25).box(0, 0, 0, R.range(0.25, 0.5), 0.018, R.range(0.025, 0.06), R.range(-0.4, 0.4), 0.8); }
  M.at(0, 0, 0, 0);
  yield; for (let i = 0; i < 12; i++) { const q = L[Math.floor(R.range(n * 0.55, n - 2))], X = R.range(-0.6, 0.6) * q.w, x = q.x - q.tz * X, z = q.z + q.tx * X, top = H(q.x, q.z) + q.h * Math.sqrt(1 - Math.pow(Math.abs(X / q.w), 2 / ARCH)) * 0.97, l = R.range(0.25, 0.9);
    M.ink(R.pick(damp), SURF.plaster, 0.1).drum(x, top - l, z, 0.01, R.range(0.07, 0.16), l + 0.15, 6, false, day(q.s) * 0.8); }
  yield; scene.add(yield* M.meshSteps('hollow'));
  /* the chest, against the chamber's back wall, its front to the way in */
  const q = L[n - 4]; out.chests.push({ ...HOLLOW.chest, x: q.x + q.tx * 0.6 - q.tz * 1.2, z: q.z + q.tz * 0.6 + q.tx * 1.2, yaw: Math.atan2(q.tx, q.tz) });
}
