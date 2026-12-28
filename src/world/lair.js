/* global THREE */
// The troll's lair (backlog 4.6's lair; Session 3436). Michael, 23 Dec 2026, asked where the night's new fights should
// live, with "the cave troll: a cave of its own in the Deepwood" before him: "Agree with proposed locations."
/* The map's place 9 (docs/regions/deepwood-road.md): "a cave at the western mountains' foot". It is a spur of dark rock
   that stands thirty metres out of the mountain's foot into the close wood, 150 m west of the map's own dot (which lies
   on the flat of the wood, where there is no hillside to put a cave in). A mouth eight metres wide looks east down a
   trampled way; a passage twelve metres long, wide and high enough for the troll, runs straight in; and it opens into
   one chamber, twenty-five metres across, twenty-nine long and ten high, half of it under the mountain itself. The
   troll keeps the middle of the chamber, by its fire; a hole in the roof lets the smoke out and a little of the day
   in; its hoard is at the back, behind it.

   How it is made, as the hollow over the bay is (world/hollow.js), on a straight line: the ground under it is levelled
   (`lairLand`, called by the Deepwood's `raw`: the wood falls 0.17 a metre to the south here, and the mountain's foot is
   cut back for the chamber's far half); the cave's own skin is swept along its middle line; the rock over it is a sheet
   laid over the plan, as high at each place as the roof beneath wants, cut off square at the mouth's plane with a brow
   that hangs out over the mouth, and laid back over the cut into the mountain as a low outcrop. What stops a body is
   laid from the same plan: rock where the plan is rock, a roof wherever it is cave. Along it, `s` is metres in from
   the mouth (west) and `v` metres across (south). Every number is a first guess */
import { heightAt, region } from './land.js';
import { Mesher, SURF } from './kit.js';
import { lerp, smooth, rng, fbm } from '../core/util.js';
import { under } from './under.js';
import { gloomVolume } from '../render/gloom.js';
import { U } from '../render/shared.js';

export const LAIR = {
  x: -826, z: -600, level: 191.3,      // the mouth's middle, and the floor's height
  pass: 3.5, mid: 27, a: 14.5, b: 12.5,   // half the passage's width; the chamber: its middle, and half its length and width
  low: 5.4, high: 10.2,                // the roof over the passage, and over the chamber's middle
  rock: 2.6, thick: 4.6, brow: 2.6,    // the rock over the roof, outside the walls, and how far the crest hangs out
  cut: [3, 9], bank: 8.5,              // the ground is level to 3 m outside the plan and its own again at 9; the outcrop over the cut
  hole: [31, 4, 2.7],                  // the hole in the roof: s, v and its radius
  fire: [19, -6.5], bed: [34, -6.2], troll: [27, 1], chest: [39.2, 0],
};
const END = LAIR.mid + LAIR.a, LAST = END - 0.6;
/* how much of the day is put out deep in it (render/gloom.js); a first guess */
const DARKEST = 1;   /* (Session 3464) all of it: Michael, 24 Dec 2026, "A bit darker." 0.97 left the far walls a dim blue */
/* its row for the Deepwood's table (actors/foes.js): one creature, and down for good (the kind is `unique`) */
export const FOES = [{ id: 'lair:troll', kind: 'troll', x: LAIR.x - LAIR.troll[0], z: LAIR.z + LAIR.troll[1], yaw: -Math.PI / 2 }];

/* half the cave's width so far in, and the roof's height over the floor there */
const passW = (s) => LAIR.pass + 0.5 * smooth(3, 0, s);
function half(s) {
  if (s < 0 || s > END) return 0;
  const e = (s - LAIR.mid) / LAIR.a, c = Math.abs(e) < 1 ? LAIR.b * Math.sqrt(1 - e * e) : 0;
  return s < LAIR.mid ? Math.max(passW(s), c) : c;
}
function tall(s) {
  const w = half(Math.min(s, LAST));
  if (s < LAIR.mid) return LAIR.low + 0.4 * smooth(3, 0, s) + (LAIR.high - LAIR.low) * smooth(LAIR.pass, 10, w);
  return 3 + (LAIR.high - 3) * Math.pow(w / LAIR.b, 0.7);
}
const ARCH = 0.42;
/* the roof's own height over a place of the floor (what a head meets) */
const roofAt = (s, v) => { const w = half(s); return w <= 0 ? 0 : tall(s) * 0.88 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(v) / w), 2 / ARCH))); };
/* how far outside the cave's plan a place is (under 0: inside it); with `court`, the trampled ground before the mouth too */
function edge(s, v, court) {
  const av = Math.abs(v), dE = (Math.hypot((s - LAIR.mid) / LAIR.a, v / LAIR.b) - 1) * LAIR.b, dP = Math.max(av - passW(s), -s, s - LAIR.mid);
  const e = Math.min(dE, dP);
  return court ? Math.min(e, Math.max(av - 9, -s - 20, s)) : e;
}
const inCave = (s, v, pad = 0.5) => s >= 0 && s <= END + 0.3 && Math.abs(v) < half(s) - pad;

/* The land under it (world/deepwood.js, `raw`): level at the floor's height under the cave and before its mouth, and
   the wood's own again nine metres out. `off` gives the land as it was, for the outcrop that is laid back over the cut */
let off = false;
export function lairLand(h, x, z) {
  if (off || x < LAIR.x - 54 || x > LAIR.x + 32 || z < LAIR.z - 24 || z > LAIR.z + 24) return h;
  const e = edge(LAIR.x - x, z - LAIR.z, true);
  return e >= LAIR.cut[1] ? h : lerp(h, LAIR.level, smooth(LAIR.cut[1], LAIR.cut[0], e));
}
/* 0..1, where no tree stands: through the spur and on the cave's floor (the Deepwood's `forest`) */
export function lairBare(x, z) {
  if (x < LAIR.x - 54 || x > LAIR.x + 2 || z < LAIR.z - 24 || z > LAIR.z + 24) return 0;
  return LAIR.x - x < 0 ? 0 : smooth(LAIR.bank + 3, LAIR.bank - 1, edge(LAIR.x - x, z - LAIR.z));
}

/* the door-stone made solid as it is drawn (Session 3520): its top is the highest of its faces over each quarter metre of
   it, a floor that follows the lumps; its sides a round that stops under the top's lowest edge */
function stoneSolid(zone, vs, x, y, z) {
  const N = 0.25, D = 14, top = new Map(); let r2 = 0, n = 0, hi = -1e9;
  const put = (px, py, pz) => { const k = Math.round((px - x) / N) + ',' + Math.round((pz - z) / N); if (!(top.get(k) >= py)) top.set(k, py); };
  for (let i = 0; i < vs.length; i += 3) {
    const [a, b, e] = [vs[i], vs[i + 1], vs[i + 2]];
    for (let u = 0; u <= D; u++) for (let v = 0; v <= D - u; v++) { const w = D - u - v; put((a[0] * u + b[0] * v + e[0] * w) / D, (a[1] * u + b[1] * v + e[1] * w) / D, (a[2] * u + b[2] * v + e[2] * w) / D); }
    for (const q of [a, b, e]) { hi = Math.max(hi, q[1]); if (Math.abs(q[1] - (y + (hi - y) / 2)) < 1.2) { r2 += Math.hypot(q[0] - x, q[2] - z); n++; } }
  }
  const r = n ? r2 / n : 3, mid = y + (hi - y) * 0.45;
  zone.circle(x, z, r * 0.9, y - 1, mid);
  zone.floor(x, z, r * 1.5, r * 1.5, 0, (lx, lz) => { const t = top.get(Math.round(lx / N) + ',' + Math.round(lz / N)); return t > mid - 0.2 ? t : y - 9; }, true);
}
/* drawn into `g` and made solid in `zone`; `boulder` is the Deepwood's own; its fire and its smoke go into the region's */
export function* buildLair(g, zone, boulder, fires, smokes) {
  const C = LAIR, L0 = C.level, H = heightAt, M = new Mesher(3436), R = rng('troll-lair');
  const P = (s, y, v) => [C.x - s, y, C.z + v], gy = (s, v) => H(C.x - s, C.z + v);
  const def = region(), natural = (s, v) => { off = true; const h = def.raw(C.x - s, C.z + v); off = false; return h; };
  const nz = (x, y, z, f, sd) => fbm(x * f + y * 0.37 * f, z * f - y * 0.41 * f, 3, sd);
  /* what is heard in it (world/under.js): a cave, from the mouth's plane in; the open air is gone four metres up the passage */
  under({ id: 'troll-lair', zone: zone.name, kind: 'cave', size: END, box: [C.x - END - 2, C.x, C.z - C.b - 1, C.z + C.b + 1],
    at(x, y, z) { const s = C.x - x, v = z - C.z; if (!inCave(s, v, -0.4) || y > H(x, z) + roofAt(s, v * 0.9) / 0.88 + 0.5) return null; return { k: smooth(0, 4, s) }; } });
  /* and it is dark (render/gloom.js): the passage and the chamber, to just over their roofs and just outside their walls,
     deepening from the mouth's plane to full dark ten metres in. The chamber's top is a dome that keeps between its
     roof and the spur drawn over it, which is low where the chamber narrows at either end */
  { const mouth = [C.x, C.z], ramp = [0.5, 10], pad = 1.3, pl = 13.5;
    gloomVolume({ zone: zone.name, x: C.x - pl / 2, z: C.z, hx: pl / 2, hz: C.pass + pad, top: L0 + C.low + 1.2, dark: DARKEST, mouth, ramp });
    gloomVolume({ zone: zone.name, round: true, x: C.x - C.mid, z: C.z, hx: C.a + pad, hz: C.b + pad, top: L0 + C.low + 1.35, dome: [L0 + C.high + 1.3, 0.88, 0.55, 0.7], dark: DARKEST, mouth, ramp }); }

  const tone = (p) => 0.86 + 0.2 * nz(p[0], p[1], p[2], 0.25, 31) + 0.08 * nz(p[0], p[1], p[2], 1.3, 37);
  const day = (s) => 0.78 + 0.22 * Math.exp(-Math.max(0, s) / 6);   /* the rock is little darker deep in than at the mouth: the dark is the gloom's, and paint would only take from what a torch shows */
  /* a face whose first corner lies on its last (a column of the mouth's face that has no height) has no normal there,
     and one drawn so is a hole in the picture that the bloom spreads: black, with a hard white edge (Michael, 23 Dec
     2026; Session 3443). It is begun from a corner that has one, or not drawn at all */
  const turned = (q, k) => { for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], d = q[(i + 3) % 4], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    if (Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) > 1e-5) return [[0, 1, 2, 3].map((e) => q[(i + e) % 4]), [0, 1, 2, 3].map((e) => k[(i + e) % 4])]; } return null; };
  const face = (a, b, c, d, ref, toward, k = [1, 1, 1, 1]) => {
    const t = turned([a, b, c, d], k); if (!t) return; [[a, b, c, d], k] = t;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nzz = ux * vy - uy * vx, mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2, mz = (a[2] + c[2]) / 2;
    const dot = nx * (ref[0] - mx) + ny * (ref[1] - my) + nzz * (ref[2] - mz);
    if ((dot > 0) === toward) M.quad(a, b, c, d, k[0], k[1], k[2], k[3]); else M.quad(a, d, c, b, k[0], k[3], k[2], k[1]);
  };
  const DARK = [0x6b665f, 0x625e58, 0x716b62, 0x5b5852], DAMP = [0x8c857a, 0x857e72, 0x7a7469], WALL = 0x716c66;
  /* (Session 3443) Nothing in it is lit of itself any more. Michael, 23 Dec 2026: "the cave should be VERY dark without
     a torch." Until this its inner skin carried a room's own light at any hour (world/kit.js, `lit`), which no torch
     was needed to see by. Now the rock is plain rock, the day is put out for whatever lies inside (render/gloom.js,
     by `dark` above), and what is seen is what the fire and a torch light */

  // ---- the cave's own skin, facing in: a broad flat-headed arch on walls that stand nearly straight
  const A = 22, SS = []; for (let s = 0; s <= LAST + 0.01; s += (s >= 12 && s < 18) || s < 1 ? 0.5 : 1) SS.push(Math.min(s, LAST)); if (SS[SS.length - 1] < LAST) SS.push(LAST);
  const n = SS.length;
  const at = (s, j) => {
    const th = (j / A) * Math.PI, c = Math.cos(th), sn = Math.sin(th), w = half(s), h = tall(s);
    let X = w * Math.sign(c) * Math.pow(Math.abs(c), ARCH), Y = h * Math.pow(sn, 0.9);
    const r = Math.max(1.5, Math.hypot(X, Y)), o = (0.3 + 0.45 * smooth(8, 16, s)) * (nz(C.x - s + X * 0.2, Y, C.z + X, 0.3, 17) + 0.4 * nz(C.x - s, Y, C.z + X, 1.1, 18)) * Math.min(1, s / 1.5 + 0.35);
    X *= 1 + o / r; Y *= 1 + o / r;
    return (j === 0 || j === A) ? P(s, gy(s, X) - 0.4, X) : P(s, L0 + Y, X);
  };
  const IN = SS.map((s) => { const o = []; for (let j = 0; j <= A; j++) o.push(at(s, j)); return o; });
  const mid = (s, f = 0.45) => P(s, L0 + tall(s) * f, 0);
  const holed = (a, c) => { const s = C.x - (a[0] + c[0]) / 2, v = (a[2] + c[2]) / 2 - C.z; return (a[1] + c[1]) / 2 > L0 + tall(s) * 0.7 && Math.hypot(s - C.hole[0], v - C.hole[1]) < C.hole[2]; };
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < A; j++) {
    const a = IN[i][j], b = IN[i + 1][j], c = IN[i + 1][j + 1], d = IN[i][j + 1], low = (jj) => (jj === 0 || jj === A ? 0.7 : 1); if (holed(a, c)) continue;
    const ki = day(SS[i]), kj = day(SS[i + 1]);
    M.ink(WALL, SURF.plaster, 0.04);
    face(a, b, c, d, mid(SS[i]), true, [ki * low(j) * tone(a), kj * low(j) * tone(b), kj * low(j + 1) * tone(c), ki * low(j + 1) * tone(d)]);
  }
  { const s = LAST, back = P(END + 0.5, L0 + tall(s) * 0.42, 0), kb = day(s);
    for (let j = 0; j < A; j++) { M.ink(WALL, SURF.plaster, 0.04); const a = IN[n - 1][j], b = IN[n - 1][j + 1]; face(a, b, back, back, mid(s - 1), true, [kb * tone(a), kb * tone(b), kb * 0.85, kb * 0.85]); }
    face(IN[n - 1][A], IN[n - 1][0], back, back, mid(s - 1), true, [kb * 0.7, kb * 0.7, kb * 0.8, kb * 0.8]); }

  yield; // ---- the spur: how high the rock stands over a place of the plan (null where there is none)
  const TOP = { crown: 0 }, thick = (x, z) => C.thick + 1.6 * nz(x, 0, z, 0.12, 7) + 0.5 * nz(x, 0, z, 0.5, 8);   /* the rock outside the walls: its edge wanders */
  const topAt = (s, v) => {
    if (s < 0) return null;
    const x = C.x - s, z = C.z + v, e = edge(s, v), T = thick(x, z);
    let y = null, crown = 0;
    if (e < T) {
      const base = tall(Math.min(Math.max(s, 0), LAST)) + C.rock + 3.2 * Math.max(0, nz(x, 3, z, 0.06, 9) + 0.25);
      crown = e <= 0 ? 1 : Math.sqrt(Math.max(0, 1 - Math.pow(e / T, 3)));
      y = L0 + base * crown + (e < 0 ? 0.9 * Math.min(1, -e / 6) : 0);
    }
    /* over the cut into the mountain and the bank north of the mouth: the rock the land was, standing a little proud */
    if (e < C.bank && e > -1) { const nat = natural(s, v); if (nat > L0 + 0.5) { const t = smooth(C.bank, C.bank - 2.2, e), y2 = nat - 0.5 + (1.7 + 1.1 * nz(x, 0, z, 0.22, 43)) * t; if (y === null || y2 > y) { y = y2; crown = Math.min(crown, 0.5); } } }
    if (y === null) return null;
    /* the rock weathers in slabs: it stands in steps a metre and more high, each with a ledge, and is lumpy over that */
    const yy = y + 0.7 * nz(x, 0, z, 0.2, 11), st = 1.25, ph = yy / st + 0.4 * nz(x, 0, z, 0.1, 19), fl = Math.floor(ph), fr = ph - fl, k = Math.min(1, Math.max(0, (fr - 0.3) / 0.4));
    TOP.crown = crown;
    return (fl + k * k * (3 - 2 * k)) * st - 0.4 * nz(x, 0, z, 0.1, 19) * st + 0.22 * nz(x, 0, z, 0.9, 13);
  };
  /* the sheet's columns across: the mouth's own arch, corner for corner, and a step of 1.25 m either side of it */
  const m0 = IN[0], VS = [], VM = C.b + C.bank + 2, STEP = 1.25, S1 = END + C.bank + 2, NS = Math.ceil(S1 / STEP);
  { const va = Math.min(m0[0][2], m0[A][2]) - C.z, vb = Math.max(m0[0][2], m0[A][2]) - C.z;
    for (let v = -VM; v < va - 0.4; v += STEP) VS.push({ v });
    const arch = m0.map((p, j) => ({ v: p[2] - C.z, j })).sort((p, q) => p.v - q.v); for (const c of arch) if (!VS.length || c.v > VS[VS.length - 1].v + 0.02) VS.push(c);
    for (let v = vb + 0.6; v <= VM; v += STEP) VS.push({ v }); }
  const NV = VS.length, brow = (v) => C.brow * Math.max(0, 1 - Math.pow(Math.abs(v) / 8.6, 4)) * (1 + 0.25 * nz(C.x, 0, C.z + v, 0.3, 61));
  const yOf = (s, v) => { const t = topAt(s, v); return t === null || t < gy(s, v) + 0.15 ? null : t; };
  /* a corner of the sheet: row k back from the mouth's plane; the first rows are carried forward with the crest */
  const G0 = [];
  for (let k = 0; k <= NS; k++) { const row = []; for (let i = 0; i < NV; i++) { const v = VS[i].v, s = k * STEP, y = yOf(s, v), f = Math.max(0, 1 - k / 4), so = s - brow(v) * f * f; row.push({ s: so, v, y, g: gy(so, v), crown: y === null ? 0 : TOP.crown }); } G0.push(row); }
  const P3 = (q) => P(q.s, q.y === null ? q.g - 0.7 : q.y, q.v);
  const flat = (k, i) => { const a = P3(G0[k][Math.max(0, i - 1)]), b = P3(G0[k][Math.min(NV - 1, i + 1)]), c = P3(G0[Math.max(0, k - 1)][i]), d = P3(G0[Math.min(NS, k + 1)][i]);
    const g1 = (b[1] - a[1]) / (Math.abs(b[2] - a[2]) || 1), g2 = (d[1] - c[1]) / (Math.abs(d[0] - c[0]) || 1); return 1 / Math.sqrt(1 + g1 * g1 + g2 * g2); };
  const RGB = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; }, ROCK = RGB(DARK[0]), MOSS = RGB(0x5d6a42), TURF = RGB(0x435b26), LICH = RGB(0x8a8a74);
  const skin = (p, fl, crown = 1) => {
    const t = Math.min(1, Math.max(0, (fl - 0.86 + 0.1 * nz(p[0], p[1], p[2], 0.2, 23)) / 0.08)) * Math.min(1, Math.max(0, (crown - 0.9) / 0.07)), m = Math.min(1, Math.max(0, (fl - 0.6 + 0.14 * nz(p[0], p[1], p[2], 0.5, 41)) / 0.16));
    const li = Math.max(0, nz(p[0], p[1], p[2], 0.6, 53) - 0.25) * 0.9, k = tone(p), c = ROCK.map((q, i) => { const r = q + (LICH[i] - q) * li; return r + (MOSS[i] - r) * m * 0.75; });
    return c.map((q, i) => (q + (TURF[i] - q) * t) * (k + (1 - k) * t * 0.5));
  };
  const faceRGB = (a, b, c, d, ref, ca, cb, cc, cd) => {
    const t = turned([a, b, c, d], [ca, cb, cc, cd]); if (!t) return; [[a, b, c, d], [ca, cb, cc, cd]] = t;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nzz = ux * vy - uy * vx, mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2, mz = (a[2] + c[2]) / 2;
    M.surf = SURF.plaster;
    if (nx * (ref[0] - mx) + ny * (ref[1] - my) + nzz * (ref[2] - mz) < 0) M.quadRGB(a, b, c, d, ca, cb, cc, cd); else M.quadRGB(a, d, c, b, ca, cd, cc, cb);
  };
  let crest = L0;
  for (let k = 0; k < NS; k++) for (let i = 0; i < NV - 1; i++) {
    const q = [G0[k][i], G0[k][i + 1], G0[k + 1][i + 1], G0[k + 1][i]]; if (q.every((o) => o.y === null)) continue;
    const cs = (q[0].s + q[2].s) / 2, cv = (q[0].v + q[2].v) / 2; if (Math.hypot(cs - C.hole[0], cv - C.hole[1]) < C.hole[2] + 0.3) continue;   /* the hole */
    const p = q.map(P3), fl = [flat(k, i), flat(k, i + 1), flat(k + 1, i + 1), flat(k + 1, i)], c = p.map((o, e) => skin(o, q[e].y === null ? 0.3 : fl[e], q[e].crown));
    faceRGB(p[0], p[1], p[2], p[3], [p[0][0], p[0][1] - 6, p[0][2]], c[0], c[1], c[2], c[3]);
    for (const o of q) if (o.y !== null) crest = Math.max(crest, o.y);
  }
  /* the hole's own throat, from under the roof's skin up through the rock: lit by the sky at its top */
  let holeTop = L0 + C.high + C.rock;
  { const [hs, hv, hr] = C.hole, r = hr - 0.3, y0 = L0 + tall(hs) * 0.97 - 0.6, y1 = (yOf(hs, hv) || holeTop) + 0.6, N = 12; holeTop = y1;
    for (let i = 0; i < N; i++) { const a0 = i / N * 6.283, a1 = (i + 1) / N * 6.283, q = (a, y, rr = r) => P(hs + Math.cos(a) * rr, y, hv + Math.sin(a) * rr * (1 + 0.18 * Math.sin(a * 3 + 1)));
      M.ink(DAMP[0], SURF.plaster, 0.04); M.quad(q(a0, y0), q(a1, y0), q(a1, y1), q(a0, y1), 0.5, 0.5, 1.2, 1.2); M.quad(q(a0, y0), q(a0, y1), q(a1, y1), q(a1, y0), 0.5, 1.2, 1.2, 0.5);
      /* a collar of rock under the skin about it, so that its edge is the shaft's and not the skin's own corners */
      M.ink(WALL, SURF.plaster, 0.04); face(q(a0, y0), q(a1, y0), q(a1, y0 + 0.25, hr + 1.6), q(a0, y0 + 0.25, hr + 1.6), P(hs, L0, hv), true, [0.6, 0.6, 0.55, 0.55]); } }
  yield; // ---- the face at the mouth's plane: from the ground, or from the mouth's own arch, up to the crest, leaning out as
  // it rises; its underside over the mouth is the overhang, and is in its own shadow
  { const NU = 8, col = (i) => { const c = VS[i], top = G0[0][i], foot = c.j !== undefined ? m0[c.j] : P(0, gy(0, c.v) - 0.6, c.v), o = [];
      const ty = top.y === null ? foot[1] : Math.max(top.y, foot[1]), b = brow(c.v);
      for (let u = 0; u <= NU; u++) { const f = u / NU, y = foot[1] + (ty - foot[1]) * f, lean = b * Math.pow(f, 2.1), lump = u > 0 && u < NU && top.y !== null ? 0.55 * nz(C.z + c.v, y * 1.6, C.x, 0.3, 29) * Math.min(1, f * 3) : 0; o.push(u === NU ? P(top.s, y, c.v) : P(-(lean + lump), y, c.v)); }
      o.live = top.y !== null; o.under = c.j !== undefined && c.j > 0 && c.j < A; return o; };
    const CO = VS.map((_, i) => col(i));
    for (let i = 0; i < NV - 1; i++) { if (!CO[i].live && !CO[i + 1].live) continue;
      for (let u = 0; u < NU; u++) { const a = CO[i][u], b = CO[i + 1][u], c = CO[i + 1][u + 1], d = CO[i][u + 1];
        const sh = (p, und, uu) => tone(p) * (und ? 0.5 + 0.5 * Math.min(1, uu / NU * 2) : 0.82 + 0.18 * (uu / NU));
        M.ink(DARK[0], SURF.plaster, 0.04); face(a, b, c, d, [a[0] + 40, a[1] - 4, a[2]], true, [sh(a, CO[i].under, u), sh(b, CO[i + 1].under, u), sh(c, CO[i + 1].under, u + 1), sh(d, CO[i].under, u + 1)]); } } }

  yield; // ---- the floor: a skin of trodden earth on the land, out under the walls' feet and on under the back
  { const FL = [0x4f4233], ft = (p) => 0.85 + 0.3 * nz(p[0], 0, p[2], 0.35, 71) + 0.12 * nz(p[0], 0, p[2], 1.6, 73), SF = [-0.6, ...SS, END + 1.2], wf = (s) => half(Math.min(Math.max(s, 0), LAST)) * 1.12 + 0.4;
    for (let i = 0; i < SF.length - 1; i++) {
      const s0 = SF[i], s1 = SF[i + 1], ki = day(s0) * 1.25, kj = day(s1) * 1.25, m = Math.max(4, Math.ceil(Math.max(wf(s0), wf(s1)) * 2 / 1.6));
      for (let u = 0; u < m; u++) {
        const Q = (s, t) => { const X = wf(s) * (t * 2 - 1); return P(s, gy(s, X) + 0.05, X); };
        const a = Q(s0, u / m), b = Q(s0, (u + 1) / m), c = Q(s1, (u + 1) / m), d = Q(s1, u / m);
        M.ink(FL[0], SURF.plain, 0.06); face(a, b, c, d, [a[0], a[1] + 5, a[2]], true, [ki * ft(a), ki * ft(b), kj * ft(c), kj * ft(d)]);
      }
    } }

  yield; // ---- what stops a body, from the plan, in rows half a metre deep: rock where the spur stands and the cave is not; a
  // roof over the cave, as low as its arch at each place but never at a head; and the brow before the mouth
  /* the rows lap by `LAP`: a roof is asked with a strict less-than, and one who stood exactly on the line between two rows
     went up between them */
  /* (Session 3443) Michael, 23 Dec 2026: "the cave structure from the outside is permeable/ can be walked through (no
     collision)." The rock was solid by a rule of its own (so far out from the plan, or a bank so high), not by what is
     drawn, and stood to the sky: the probe of tools/solid.mjs walked into 1,250 places of the drawn spur, mostly its
     skirt and the bank north of the mouth, and of 6,405 bodies let fall onto it 4,026 sank into it (through the roof
     onto the chamber's floor among them) and 2,097 were thrown aside. Now it is as the boars' crag is (world/hollow.js,
     Session 3427): rock is where the sheet is drawn over the ground, each run is solid up to the sheet's own top there
     and no higher, the roof likewise, and the top is a floor that is stood on. The hole in the roof is a hole */
  const sheet = (s, v) => {   /* the drawn sheet's height at a place, on the very triangle drawn there; null where none is drawn */
    if (v <= VS[0].v || v >= VS[NV - 1].v) return null; let i = 0; while (i < NV - 2 && VS[i + 1].v <= v) i++;
    const fv = (v - VS[i].v) / ((VS[i + 1].v - VS[i].v) || 1), sAt = (k) => lerp(G0[k][i].s, G0[k][i + 1].s, fv); if (s < sAt(0) || s > sAt(NS)) return null;
    let k = Math.min(NS - 1, Math.max(0, Math.floor(s / STEP))); while (k > 0 && sAt(k) > s) k--; while (k < NS - 1 && sAt(k + 1) <= s) k++;
    const q = [G0[k][i], G0[k][i + 1], G0[k + 1][i + 1], G0[k + 1][i]]; if (q.every((o) => o.y === null)) return null;
    const [y00, y01, y11, y10] = q.map((o) => (o.y === null ? o.g - 0.7 : o.y)), fs = Math.min(1, Math.max(0, (s - sAt(k)) / ((sAt(k + 1) - sAt(k)) || 1)));
    return fv >= fs ? y00 + (y01 - y00) * fv + (y11 - y01) * fs : y00 + (y10 - y00) * fs + (y11 - y10) * fv; };
  /* the crest hangs out before the mouth's plane: the height of its underside over a place before the plane, as the
     face is drawn leaning (null where the crest does not reach) */
  const hang = (s, v) => { const b = brow(v); if (s >= 0 || -s >= b) return null; const foot = Math.abs(v) < half(0) ? L0 + roofAt(0, v) / 0.88 : gy(0, v), top = sheet(0.05, v); if (top === null) return null;
    return foot + (top - foot) * Math.pow(-s / b, 1 / 2.1); };
  { const D = 0.5, LAP = 0.02, [hs, hv, hr] = C.hole, holeAt = (s, v) => Math.hypot(s - hs, v - hv) < hr - 0.2;
    const topOf = (s, v) => { if (holeAt(s, v)) return null; const t = sheet(s, v); return t === null || t < gy(s, v) + 0.3 ? null : t; };
    const tops = new Map(), key = (s, v) => Math.round((s - D / 2) / D) + ',' + Math.round((v + VM) / D);
    for (let s = D / 2 - 4; s < S1; s += D) {
      /* `yhi`: a run's underside, which only the crest before the mouth has: it is rock from there up, and air beneath */
      let a = null, ylo = 0, yhi = -1e9; const put = (ve) => { if (ylo > yhi + 0.3) zone.box(C.x - s, C.z + (a + ve) / 2, D / 2 + LAP, (ve - a) / 2 + D / 2, 0, yhi, ylo); a = null; };
      for (let v = -VM; v <= VM + D; v += D) {
        const t = v <= VM && !inCave(s, v) ? topOf(s, v) : null, u = t !== null && s < 0 ? hang(s, v) : -1e9, r = t !== null && u !== null; if (r) tops.set(key(s, v), t);
        if (a !== null && (!r || Math.abs(t - ylo) > 0.35 || Math.abs(u - yhi) > 0.35)) put(v - D);
        if (r) { if (a === null) { a = v; ylo = t; yhi = u; } else { ylo = Math.min(ylo, t); yhi = Math.max(yhi, u); } }
      }
      if (s < 0) continue;
      if (s > END + 0.3) continue;
      for (let v = -C.b - 1; v <= C.b + 1; v += 1) {   /* the roof, in pieces a metre long, up to the sheet's top over it */
        let lo = 1e9, cap = 1e9, va = null, vb = null;
        for (let u = v; u < v + 1; u += D) if (inCave(s, u, 0) && !holeAt(s, u)) { const t = topOf(s, u); if (t === null) continue; lo = Math.min(lo, roofAt(s, u)); cap = Math.min(cap, t); tops.set(key(s, u), t); if (va === null) va = u; vb = u; }
        if (va !== null) { const y0 = L0 + Math.max(lo, 1.95); zone.box(C.x - s, C.z + (va + vb) / 2, D / 2 + LAP, (vb - va) / 2 + D / 2 + LAP, 0, y0, Math.max(cap, y0 + 0.5)); }
      }
    }
    /* the spur's top is stood on: one floor over its plan, where the tops kept above say there is rock, at the sheet's
       own height at the very place (a cell's one height left a body half a metre in the air on a steep slab). `high`: it holds
       only one who has come down onto it, so the troll and the hoard in the cave under it stay where they are */
    { const sc = (S1 - 4) / 2, hx = (S1 + 4) / 2 + D, hz = VM + D;
      zone.floor(C.x - sc, C.z, hx, hz, 0, (lx, lz) => { if (!tops.has(key(sc - lx, lz))) return -1e9; const t = sheet(sc - lx, lz); return t === null ? -1e9 : t; }, true); }
  }

  yield; // ---- what tells you from the wood that something big lives here
  const BONE = 0xd8d0bc, bone = (x, z, l, k = 1, r = 0.045) => { M.ink(BONE, SURF.plain, 0.1).log(x, H(x, z) + r + 0.03, z, r, l, 5, R.range(0, 3.14)); };
  const ribs = (x, z, yaw, sc = 1, k = 1) => { M.at(x, H(x, z), z, yaw).ink(BONE, 0, 0.08);
    M.box(0, 0.12 * sc, 0, 0.06 * sc, 0.06 * sc, 0.8 * sc, 0, 0.8 * k);
    for (let r = 0; r < 7; r++) for (const sd of [-1, 1]) { const zz = (-0.66 + r * 0.22) * sc; M.box(sd * 0.13 * sc, 0.27 * sc, zz, 0.04 * sc, 0.18 * sc, 0.028 * sc, 0, 0.9 * k).box(sd * 0.27 * sc, 0.43 * sc, zz, 0.12 * sc, 0.028 * sc, 0.028 * sc, 0, k).box(sd * 0.39 * sc, 0.27 * sc, zz, 0.028 * sc, 0.16 * sc, 0.028 * sc, 0, 0.9 * k); }
    M.box(0, 0.15 * sc, -1.1 * sc, 0.13 * sc, 0.12 * sc, 0.2 * sc, 0, 0.7 * k).box(0, 0.1 * sc, -1.36 * sc, 0.07 * sc, 0.065 * sc, 0.13 * sc, 0, 0.7 * k); M.at(0, 0, 0, 0); };
  /* a tree it broke: a stump splintered at the height of its shoulder, and the rest of the trunk lying where it fell */
  const broken = (s, v, yaw, hgt, len) => {
    const [x, , z] = P(s, 0, v), y = H(x, z), BARK = [0x4a3a2a, 0x43352a, 0x52412e], PALE = 0xb89a6a;
    M.at(0, 0, 0, 0).ink(R.pick(BARK), SURF.wood, 0.12).drum(x, y - 0.3, z, 0.52, 0.4, hgt + 0.3, 8, false, 0.8);
    M.at(x, y + hgt, z, yaw).ink(PALE, SURF.wood, 0.15); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, l = R.range(0.25, 0.75); M.box(Math.cos(a) * 0.24, l / 2, Math.sin(a) * 0.24, 0.07, l / 2, 0.035, a, 0.9); }
    M.ink(PALE, SURF.wood, 0.1).box(0, 0.02, 0, 0.3, 0.03, 0.3, 0.4, 1);
    zone.circle(x, z, 0.5, y - 1, y + hgt); zone.floor(x, z, 0.4, 0.4, 0, y + hgt, true);   /* a stump is stood on (Session 3443) */
    const fx = x + Math.cos(yaw) * (len + 0.9), fz = z - Math.sin(yaw) * (len + 0.9), fy = H(fx, fz);
    M.at(0, 0, 0, 0).ink(R.pick(BARK), SURF.wood, 0.12).log(fx, fy + 0.36, fz, 0.38, len, 8, yaw);
    M.ink(0x3c4a26, SURF.plain, 0.2); for (let i = 0; i < 5; i++) { const t = R.range(0.3, 1) * len; M.box(fx + Math.cos(yaw) * t + R.range(-0.5, 0.5), fy + R.range(0.3, 0.9), fz - Math.sin(yaw) * t + R.range(-0.5, 0.5), R.range(0.5, 1.0), 0.05, R.range(0.3, 0.6), R.range(0, 3)); }   // what is left of its boughs
    zone.box(fx, fz, len, 0.36, yaw, fy - 1, fy + 0.72); zone.floor(fx, fz, len, 0.3, yaw, fy + 0.72, true);   /* and so is its trunk */
  };
  M.at(0, 0, 0, 0);
  broken(-13, 9.5, 0.5, 2.3, 3.6); broken(-21, -8.5, -0.4, 1.7, 4.2); broken(-33, 6.5, 2.5, 2.6, 3.4); broken(-44, -5.5, 1.2, 2.0, 3.8); broken(-6, -11.5, 2.9, 1.5, 3.0);
  /* rock it has thrown about: the big ones either side of the mouth, lesser ones out along the way */
  for (const [s, v, sz] of [[-2.5, 8.3, 1.7], [-4.2, -9.8, 3.5] /* the door-stone: big enough to shut the mouth, rolled aside (Session 3464) */, [-7, 10.5, 1.1], [-9, -10.8, 1.3], [-17, 5.8, 0.8], [-26, -6.4, 1.0], [-30, 9.5, 1.2], [-39, 4.2, 0.7]]) {
    const [x, , z] = P(s, 0, v), y = H(x, z); const vs = boulder(M, R, x, y + sz * (sz > 3 ? 0.5 : 0.15), z, sz); if (sz > 3) stoneSolid(zone, vs, x, y, z); else zone.circle(x, z, sz * 0.8, y - 1, y + sz * 0.8);
  }
  M.at(0, 0, 0, 0);
  /* bones: strewn over the forecourt and down the way, heaped by the mouth's south side, and three carcasses picked clean */
  for (let i = 0; i < 46; i++) { const s = -R.range(0.5, i < 34 ? 16 : 40), v = R.range(-1, 1) * (i < 34 ? 7.5 : 3), [x, , z] = P(s, 0, v); bone(x, z, R.range(0.16, 0.5), 1, R.range(0.03, 0.06)); }
  { const [x, , z] = P(-2.2, 0, 5.4), y = H(x, z); M.ink(BONE, SURF.plain, 0.1);
    for (let i = 0; i < 40; i++) { const r = Math.sqrt(R()) * 1.7, a = R.range(0, 6.283), hh = (1.7 - r) * 0.42 + R.range(0, 0.12); M.log(x + Math.cos(a) * r, y + 0.05 + hh, z + Math.sin(a) * r, R.range(0.035, 0.07), R.range(0.2, 0.55), 5, R.range(0, 3.14)); }
    for (const [dx, dz, hh] of [[0.3, -0.2, 0.75], [-0.8, 0.6, 0.3], [1.0, 0.9, 0.2]]) M.at(x + dx, y + hh, z + dz, R.range(0, 3)).box(0, 0.12, 0, 0.14, 0.12, 0.17, 0, 0.8).box(0, 0.06, -0.2, 0.08, 0.06, 0.1, 0, 0.8);   // skulls on the heap
    M.at(0, 0, 0, 0); zone.circle(x, z, 1.2, y - 1, y + 0.5); }
  { const a = P(-8, 0, -3.5), b = P(-15, 0, 3), c = P(-27, 0, -1.5); ribs(a[0], a[2], 0.9, 1.5); ribs(b[0], b[2], -2.2, 1.2); ribs(c[0], c[2], 0.2, 1.0); }

  // ---- inside. Its fire (Session 3464: one great fire, the cave's only light): a ring of rocks three paces across,
  // whole trunks laid over it, a bed of embers under them. Its light wavers, as a fire's does (`r` is read five times a
  // second by the lights, game/play.js)
  { const [x, , z] = P(C.fire[0], 0, C.fire[1]), y = H(x, z), FR = 2.0;
    M.at(x, y, z); M.ink(0x4f4b45, SURF.stone, 0.12);
    for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283; M.box(Math.cos(a) * FR, 0.2, Math.sin(a) * FR, 0.36, 0.3, 0.3, -a, 0.8); }
    M.ink(0x241710, SURF.wood, 0.1).log(0, 0.36, 0, 0.22, 2.3, 7, 0.4).log(0, 0.52, 0.15, 0.2, 2.2, 7, 1.9).log(-0.15, 0.66, 0, 0.17, 1.9, 7, 3.0).log(0.2, 0.8, -0.1, 0.15, 1.6, 7, 1.1);
    M.ink(0xff8030, SURF.ember, 0).box(0, 0.16, 0, 1.25, 0.09, 1.25, 0.4, 1);
    M.at(0, 0, 0, 0);
    fires.push({ x, y: y + 0.6, z, dark: DARKEST, get r() { const t = U.uTime.value; return 2.7 * (0.87 + 0.09 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1) + 0.04 * Math.sin(t * 17)); } });   /* `dark`: lit at any hour, as the place it burns in is dark at any hour */
    zone.circle(x, z, FR + 0.2, y - 1, y + 0.7);
    /* a spit over it: two forked posts and a haunch on the bar */
    for (const sd of [-1, 1]) { M.ink(0x3a2c1e, SURF.wood, 0.1).box(x, y + 1.15, z + sd * 2.6, 0.09, 1.15, 0.09, 0.3); zone.circle(x, z + sd * 2.6, 0.16, y - 1, y + 2.3); }
    M.ink(0x3a2c1e, SURF.wood, 0.1).log(x, y + 2.25, z, 0.06, 2.75, 6, Math.PI / 2); M.ink(0x5a2f22, SURF.plain, 0.12).log(x, y + 2.22, z, 0.3, 0.7, 7, Math.PI / 2); }
  // ---- a giant's household by that fire, in plain shapes (Session 3464)
  const BARK = [0x4a3a2a, 0x43352a, 0x52412e], PALE = 0xb89a6a;
  /* a great flat stone for a table, on two stones, across the chamber from the fire: stood on, and walked round */
  { const [x, , z] = P(21.5, 0, 8.2), y = H(x, z), yaw = 0.25;
    M.at(x, y, z, yaw).ink(DARK[1], SURF.stone, 0.1).box(-1.2, 0.5, 0, 0.45, 0.55, 0.8, 0.2, 0.75).box(1.2, 0.5, 0, 0.5, 0.55, 0.75, -0.15, 0.75);
    M.ink(DARK[2], SURF.stone, 0.08).box(0, 1.2, 0, 2.1, 0.16, 1.15, 0.04, 0.95);
    M.ink(BONE, SURF.plain, 0.1).log(-0.6, 1.42, 0.2, 0.06, 0.5, 5, 0.6).log(0.3, 1.41, -0.4, 0.05, 0.4, 5, 2.0).box(0.9, 1.48, 0.3, 0.16, 0.13, 0.2, 0.5, 0.8);
    M.ink(0x5a2f22, SURF.plain, 0.12).log(-0.1, 1.5, 0.1, 0.2, 0.5, 7, 1.2);
    M.at(0, 0, 0, 0); zone.box(x, z, 2.1, 1.15, yaw, y - 1, y + 1.36); zone.floor(x, z, 2.0, 1.05, yaw, y + 1.36, true); }
  /* a pen of rough stakes against the wall past the table: a ring of them, leaning, two rails round, a gap toward the fire */
  { const [x, , z] = P(34.5, 0, 6.6), y0 = H(x, z), PR = 2.5, N = 20;
    for (let i = 0; i < N; i++) { const a = i / N * 6.283 + 0.1; if (i === 9 || i === 10) continue;   /* the gap */
      const sx = x + Math.cos(a) * PR, sz = z + Math.sin(a) * PR, y = H(sx, sz), hgt = R.range(1.6, 2.2);
      M.at(sx, y, sz, a).ink(R.pick(BARK), SURF.wood, 0.14).box(R.range(-0.06, 0.06), hgt / 2 - 0.2, 0, 0.08, hgt / 2 + 0.2, 0.08, R.range(-0.3, 0.3), 0.8).ink(PALE, SURF.wood, 0.1).box(0, hgt + 0.06, 0, 0.05, 0.1, 0.05, 0.6);
      zone.circle(sx, sz, 0.2, y - 1, y + hgt); }
    M.at(0, 0, 0, 0).ink(BARK[0], SURF.wood, 0.14);
    for (let i = 0; i < N; i++) { if (i >= 8 && i <= 10) continue; const a0 = i / N * 6.283 + 0.1, a1 = (i + 1) / N * 6.283 + 0.1, mx = x + Math.cos((a0 + a1) / 2) * PR, mz = z + Math.sin((a0 + a1) / 2) * PR, len = PR * 6.283 / N / 2 + 0.06;
      for (const hh of [0.6, 1.25]) M.log(mx, H(mx, mz) + hh, mz, 0.045, len, 5, -(a0 + a1) / 2 + Math.PI / 2);
      zone.circle(mx, mz, 0.2, y0 - 1, y0 + 1.35); }
    for (let i = 0; i < 26; i++) { const r = Math.sqrt(R()) * (PR - 0.4), a = R.range(0, 6.283); M.at(x + Math.cos(a) * r, y0 + 0.05 + R.range(0, 0.05), z + Math.sin(a) * r, R.range(0, 3.14)).ink(R.pick([0x6a5a2c, 0x7a6a34, 0x5c4e26]), SURF.thatch, 0.25).box(0, 0, 0, R.range(0.3, 0.6), 0.03, R.range(0.1, 0.2), 0, 0.9); }
    M.at(0, 0, 0, 0); }
  /* a carcass hung to cure, and a second: a frame of two trunks and a bar by the wall behind the fire */
  { const [x, , z] = P(27.5, 0, -10.2), y = H(x, z), W = 1.9, HT = 3.5;
    for (const sd of [-1, 1]) { M.at(0, 0, 0, 0).ink(BARK[1], SURF.wood, 0.12).drum(x + sd * W, y - 0.2, z, 0.16, 0.12, HT + 0.2, 7, false, 0.8); zone.circle(x + sd * W, z, 0.22, y - 1, y + HT); }
    M.ink(BARK[0], SURF.wood, 0.12).log(x, y + HT - 0.1, z, 0.09, W + 0.3, 6, 0);
    for (const [dx, sc] of [[-0.75, 1], [0.8, 0.8]]) { const top = y + HT - 0.3;
      M.at(x + dx, top, z, 0.3 * dx).ink(0x3a2c1e, SURF.wood, 0.1).box(0, -0.2, 0, 0.02, 0.2, 0.02);
      M.ink(0x6a3327, SURF.plain, 0.14).drum(0, -0.4 - 1.5 * sc, 0, 0.3 * sc, 0.42 * sc, 1.5 * sc, 7, true, 0.85);
      M.ink(BONE, SURF.plain, 0.08); for (let i = 0; i < 4; i++) M.box(0.33 * sc, -0.6 - i * 0.28 * sc, 0, 0.03, 0.035, 0.3 * sc, 0, 0.85);
      M.ink(0x6a3327, SURF.plain, 0.14).box(-0.15 * sc, -0.42 - 1.5 * sc - 0.3 * sc, 0.12, 0.07, 0.32 * sc, 0.07, 0.2, 0.8).box(0.15 * sc, -0.42 - 1.5 * sc - 0.3 * sc, -0.12, 0.07, 0.32 * sc, 0.07, -0.2, 0.8);
      zone.circle(x + dx, z, 0.42 * sc, top - 0.4 - 2.2 * sc, top); }
    M.at(0, 0, 0, 0); }
  /* its bed: bracken and boughs heaped in a ring against the south wall, hides over it */
  { const [x, , z] = P(C.bed[0], 0, C.bed[1]), y = H(x, z);
    for (let i = 0; i < 150; i++) { const r = Math.sqrt(R()) * 3.6, a = R.range(0, 6.283); M.at(x + Math.cos(a) * r, y + 0.06 + Math.min(r, 3.6 - r) * 0.16 + R.range(0, 0.08), z + Math.sin(a) * r * 0.8, R.range(0, 3.14)).ink(R.pick([0x3a2e1b, 0x44351e, 0x302716, 0x36341b]), SURF.thatch, 0.25).box(0, 0, 0, R.range(0.35, 0.8), 0.025, R.range(0.04, 0.09), R.range(-0.4, 0.4), 0.8); }
    M.at(x, y, z, 0.5).ink(0x5d4a33, SURF.cloth, 0.1).box(0.2, 0.5, 0, 1.5, 0.05, 1.1, 0, 0.9).ink(0x6e5a40, SURF.cloth, 0.1).box(-0.9, 0.46, 0.7, 0.9, 0.05, 0.8, 0.7, 0.9); M.at(0, 0, 0, 0); }
  /* what it has eaten: bones over the chamber's floor, most about the fire, and two great carcasses */
  for (let i = 0; i < 60; i++) { const s = R.range(3, END - 4), w = half(s) - 1.2, v = R.range(-1, 1) * w, [x, , z] = P(s, 0, v); if (Math.hypot(s - C.fire[0], v - C.fire[1]) < 2.5) continue; bone(x, z, R.range(0.16, 0.55), 1, R.range(0.03, 0.06)); }
  { const a = P(15.5, 0, -8.2), b = P(24, 0, -9.6); ribs(a[0], a[2], 1.9, 1.6); ribs(b[0], b[2], 0.4, 1.3); }
  /* stone dripping from the roof, none over the middle where it fights */
  for (let i = 0; i < 26; i++) { const s = R.range(10, END - 2), w = half(s), v = (R.chance(0.5) ? 1 : -1) * R.range(0.55, 0.9) * w, top = L0 + roofAt(s, v) / 0.88 * 0.98, l = R.range(0.5, 1.9), [x, , z] = P(s, 0, v);
    if (top < L0 + 3.6 || Math.hypot(s - C.hole[0], v - C.hole[1]) < 3.4) continue; M.ink(R.pick(DAMP), SURF.plaster, 0.1).drum(x, top - l, z, 0.015, R.range(0.12, 0.3), l + 0.25, 6, false, 0.85); }
  /* the hoard, heaped at the back about the chest: what it took from the road and had no use for. Broken crates, a
     cart's wheel and its shafts, casks, shields, and a few things that shine */
  { const hx = (ds, v) => P(C.chest[0] + ds, 0, v), wood = [0x6b4f33, 0x5c452d, 0x77593a];
    const crate = (ds, v, sz, yaw, up = 0) => { const [x, , z] = hx(ds, v), y = H(x, z) + up; M.ink(R.pick(wood), SURF.wood, 0.1).box(x, y + sz - 0.03, z, sz, sz, sz, yaw); if (!up) zone.circle(x, z, sz * 1.1, y - 1, y + sz * 2); };
    crate(0.7, 2.5, 0.5, 0.3); crate(0.9, 3.7, 0.42, 1.0); crate(0.8, 2.9, 0.36, 0.7, 0.97); crate(0.6, -2.7, 0.55, -0.4); crate(-0.4, -3.8, 0.4, 0.9); crate(1.0, -3.9, 0.45, 0.2);
    for (const [ds, v] of [[1.3, 1.4], [1.4, -1.5], [-0.5, 4.6]]) { const [x, , z] = hx(ds, v), y = H(x, z); M.ink(0x5a4630, SURF.wood, 0.1).drum(x, y - 0.03, z, 0.36, 0.3, 0.9, 9, true, 0.8); M.ink(0x3a3632, SURF.plain, 0.05).drum(x, y + 0.2, z, 0.375, 0.37, 0.07, 9, false).drum(x, y + 0.6, z, 0.35, 0.34, 0.07, 9, false); zone.circle(x, z, 0.4, y - 1, y + 0.9); }
    { const [x, , z] = hx(-1.3, 3.3), y = H(x, z); M.at(x, y + 0.72, z, 0.25).ink(0x5c452d, SURF.wood, 0.1);   // a cart's wheel, leaning on a crate
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; M.box(0, Math.cos(a) * 0.66, Math.sin(a) * 0.66, 0.05, 0.19, 0.05, 0).box(0, 0, 0, 0.04, 0.02, 0.02, 0); }
      for (let i = 0; i < 4; i++) { const a = i / 4 * 3.1416; M.box(0, 0, 0, 0.03, Math.abs(Math.cos(a)) * 0.64 + 0.02, Math.abs(Math.sin(a)) * 0.64 + 0.02, 0); } M.at(0, 0, 0, 0); }
    for (const [ds, v, yaw, hex] of [[1.75, 0.9, 0.2, 0x7a2b22], [1.8, -0.7, -0.3, 0x2f4a6b], [-0.9, -2.2, 1.2, 0x6a6a3a]]) { const [x, , z] = hx(ds, v), y = H(x, z); M.at(x, y + 0.42, z, yaw).ink(hex, SURF.wood, 0.08).box(0, 0, 0, 0.05, 0.42, 0.36, 0, 0.85).ink(0x8f8a80, SURF.plain, 0.05).box(-0.06, 0, 0, 0.03, 0.09, 0.09); M.at(0, 0, 0, 0); }
    M.ink(0xc9a24a, SURF.gilt, 0.1); for (let i = 0; i < 16; i++) { const [x, , z] = hx(R.range(-1.4, 0.9), R.range(-2.0, 2.0)); if (Math.abs(z - C.z) < 0.9 && Math.abs(x - (C.x - C.chest[0])) < 0.8) continue; M.box(x, H(x, z) + 0.07, z, R.range(0.03, 0.08), 0.02, R.range(0.03, 0.08), R.range(0, 3)); } }
  M.at(0, 0, 0, 0);
  g.add(M.mesh('deepwood:lair'));
  /* its smoke, out of the hole in the roof: seen over the trees from the way in */
  { const [x, , z] = P(C.hole[0], 0, C.hole[1]); for (const [dx, dz] of [[0, 0], [0.8, 0.5], [-0.7, 0.6], [0.1, -0.9]]) smokes.push({ x: x + dx, y: holeTop + 0.2, z: z + dz, k: 2.6 }); }
  /* the chest, before the chamber's back wall, its front to the way in: behind the troll, so `reach` 2 (game/loot.js) */
  const [cx, , cz] = P(C.chest[0], 0, C.chest[1]);
  return { chest: { id: 'dw-lair', x: cx, z: cz, yaw: -Math.PI / 2, reach: 2 }, crest };
}
