/* global THREE */
/* Ironhaven, piece 3: the causeway across the lake and the quays under the south wall (docs/regions/ironhaven.md, "in what order"; Session 3541).
   The fifty seconds of approach: 386 m of dark dressed stone straight over the Tidewater to the Lake Gate's place.
   - THE CAUSEWAY (`CW`). Twenty-two low arches on twenty-three piers, the deck `PLAN.causeway.y` over the sea, which is
     2.4 m over the highest water: the tide rises and falls 2.4 m against the piers, so at high water an arch is a
     crescent a swimmer's head clears and at low water it stands open to where it springs. Every pier has a pointed
     cutwater up the lake and down it, a weed line, wet stone over that, and a pedestal on the parapet; every second
     pier carries a pair of lamp-irons (lit at night) and the others a mooring ring. Half way, at the twelfth pier,
     two beacon pylons stand out of the water either side of the road with a fire basket on each and an iron
     overthrow between them. A pale band of the Crown's stone runs down the middle of the deck: the King's Way begins
     at the south shore. The parapet is stood on.
   - THE QUAYS (`QUAY`). One paved level under the south wall, both sides of the causeway, from the quay's front to
     the wall's foot: the front stands a few metres out from the shore's line (it follows the shore, so the west quay
     runs out south-west and its yard is deep, and the east quay is a strip). On them: bollards, lamp standards, a
     stair down the face on each side, a stone mole out from the east quay into deep water with a stair at its side
     and a crane at its head, a second crane on the west quay, a slip down to the strand at the west end and steps at
     the east. Five boats are moored (drawn and solid; nothing sails): each rides the tide and lies on the mud,
     heeled, when the water leaves it.
   What works at both tides: at high water the stairs go down into 1.5 to 3 m of water and are swum up to; at low
   water the bed at the quay's foot is bare and is walked across to them. The mole's stair is in water at any hour.
   Solid: the deck, the quay, the mole, the stairs and the slip are floors; the piers, their cutwaters, the stone over
   each arch, the quay's faces, the pylons, the pedestals, the cranes, the bollards and the boats stand in the way.
   Two finishes, one mesh each: near, and far (`CW.near` metres from the camera and more: from the Brow all of it is
   far). The boats are a mesh each, since each lies at its own height.
   Everything north of z = -80 at the gate, and the wall, are piece 2's. Nobody lives here: no person, shop, chest or
   line. Every number is a first guess but `PLAN`'s. */
import { G } from '../game/ctx.js';
import { lerp, smooth } from '../core/util.js';
import { heightAt } from './land.js';
import { Mesher, SURF } from './kit.js';
import { PLAN, tideAt } from './ironhaven.js';

const P = PLAN.causeway;
/* the causeway: its line, half its width, the deck's height (a hand over the land brought up to it at each end), the
   bed its piers are drawn down to; the arches: half a span, a pier's half length, where an arch springs and its crown;
   the parapet; where it is drawn near */
export const CW = { x: P.x, hw: P.wide / 2, D: P.y + 0.06, lo: 203.5, half: 6, pier: 2, spring: 214.4, crown: 217.8,
  n: 22, first: -48, pitch: 16, north: -55, south: 322, end: 334, wing: 10, wall: 1.0, cap: 217.0, nose: 3.2, mid: 11, near: 170 };
const R = (CW.half * CW.half + (CW.crown - CW.spring) ** 2) / (2 * (CW.crown - CW.spring)), CY = CW.crown - R;
const pierZ = (k) => CW.first + CW.pitch * k, archZ = (i) => CW.first + CW.pitch * i + CW.pitch / 2;
/* the quays: the paved level's height (a hand over the land at the wall's side, where the land is the gate's 219);
   how far along the front each runs; the front's line each side, [x, z] from the causeway out; the mole */
export const QUAY = { y: 219.08, far: 168, back: -80.3, east: [[6, -55], [168, -63]], west: [[-6, -55], [-168, -30]],
  mole: { u: 104, out: 36, hw: 2.6 } };
const tideNow = () => tideAt(G.sky && isFinite(G.sky.hour) ? G.sky.hour : 9);
const TIDE = { low: PLAN.tide.mean - PLAN.tide.half, high: PLAN.tide.mean + PLAN.tide.half };
/* the deck's height along it: level, then up the last 11 m to the quay's */
/* the wall's own line at x (PLAN.wall's south side: the Lake Gate to either corner tower), and the paving's height
   between the quay's back and it: the quay's level, or the land's where the land is higher */
const HARD = { far: 204, east: -57, west: -15, foot: 213.0, arch: -83.2 };
const wallZ = (x) => PLAN.lakeGate.z + (PLAN.wall[0][1] - PLAN.lakeGate.z) * Math.min(1.15, Math.abs(x) / Math.abs(PLAN.wall[0][0]));
const paveY = (x, z) => (z >= QUAY.back - 0.01 ? QUAY.y : Math.max(QUAY.y, heightAt(x, z) + 0.08));
const deckY = (z) => CW.D + (QUAY.y - CW.D) * smooth(-44, CW.north, z);
/* the quay's front at x (z), and the paved ground's height at z: level, then the city's own slope to the wall's foot */
const frontZ = (x) => { const a = Math.abs(x); if (a <= 6) return CW.north; const L = x > 0 ? QUAY.east : QUAY.west; return lerp(L[0][1], L[1][1], (a - 6) / (QUAY.far - 6)); };

/* the stone, dark; the Crown's, pale; iron; timber; what the tide leaves on a face */
const C = { stone: 0x4f5053, stone2: 0x48494c, dress: 0x717274, dress2: 0x66676a, under: 0x38393c, flag: [0x58595b, 0x515254], pale: [0xc6bea8, 0xbab29d],
  wet: 0x3f4144, weed: 0x3f4830, weedLo: 0x2f3a2a, deep: 0x1f2624, crimson: 0x8a1f1c, gold: 0xa8843a, iron: 0x1c1d20, wood: 0x5a4632, wood2: 0x4a3a2a, slate: 0x3c4046, lamp: 0xffc070, tar: 0x2a2622, strake: 0x8a3a24, sail: 0xb9ad94, rope: 0x7a6a4c };

/* a frame laid along a line: `w(u, v)` is the place u along it and v to its left-hand... to local +z; `yaw` turns the kit's x along it */
function frame(x0, z0, x1, z1) {
  const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), yaw = Math.atan2(-dz, dx), c = Math.cos(yaw), s = Math.sin(yaw);
  return { x0, z0, L, yaw, w: (u, v) => [x0 + u * c + v * s, z0 - u * s + v * c] };
}
const EAST = frame(...QUAY.east[0], ...QUAY.east[1]), WEST = frame(...QUAY.west[0], ...QUAY.west[1]);
/* out over the water is local +z on the east quay and local -z on the west */
const SIDES = [{ F: EAST, o: 1, id: 'east' }, { F: WEST, o: -1, id: 'west' }];

/* where the boats lie: [x, z, the way the bow points, its size, how far it leans aground (and which way)] */
const BOATS = [[-52, -38, 0.35, 1, 0.3], [-96, -27, -0.5, 0.85, -0.34], [-128, -24, 0.2, 1.1, 0.26], [116.6, -27, 1.52, 1.25, -0.2], [140, -59.2, 0.05, 0.9, 0.3]];
const BOAT = { draft: 0.38, deck: 0.42 };

/* ---------------- drawing ---------------- */
function draw(M, zone, fine, lamps = []) {
  const { hw, D, lo } = CW, solid = !!zone;
  M.at(0, 0, 0, 0);
  /* a face by its corners, turned to look the way `want` says */
  const Q = (a, c, d, e, want, ka = 1, kb = 1, kc = 1, kd = 1) => {
    const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] >= 0) M.quad(a, c, d, e, ka, kb, kc, kd); else M.quad(e, d, c, a, kd, kc, kb, ka);
  };
  const T = (a, c, d, want) => { const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] >= 0) M.tri(a, c, d); else M.tri(c, a, d); };
  /* a wall the tide works on, from a to b ([x, z]), from the bed up to `top`: the deep, the weed between low water and
     high, a band of wet stone over the weed, and dry stone */
  const BANDS = fine ? [[lo, TIDE.low - 0.2, C.deep, 0.7, 1], [TIDE.low - 0.2, TIDE.high - 0.5, C.weedLo, 0.9, 1.1], [TIDE.high - 0.5, TIDE.high + 0.1, C.weed, 1, 1.05], [TIDE.high + 0.1, TIDE.high + 0.75, C.wet, 1, 1.2], [TIDE.high + 0.75, 1e9, C.stone, 1, 1]]
    : [[lo, TIDE.high, C.weedLo, 0.8, 1.2], [TIDE.high, 1e9, C.stone, 0.9, 1]];
  const tidal = (a, b, top, want, bot = lo, dry = C.stone) => {
    for (const [y0, y1, ink, k0, k1] of BANDS) { const p = Math.max(y0, bot), q = Math.min(y1, top); if (q - p < 0.02) continue;
      M.ink(y1 > 1e8 ? dry : ink, SURF.slab, 0.05); Q([a[0], q, a[1]], [b[0], q, b[1]], [b[0], p, b[1]], [a[0], p, a[1]], want, k1, k1, k0, k0); }
  };
  const ringAt = (x, y, z, nx, nz) => {   /* a mooring ring: a staple and an iron ring hung flat on a face that looks (nx, nz) */
    const tx = -nz, tz = nx, r0 = 0.2, r1 = 0.29, e = 0.07; M.ink(C.iron, SURF.plain, 0.02);
    M.box(x + nx * 0.05, y + 0.3, z + nz * 0.05, 0.07, 0.07, 0.07);
    for (let i = 0; i < 8; i++) { const a0 = i / 8 * 6.2832, a1 = (i + 1) / 8 * 6.2832, p = (a, r) => [x + nx * e + tx * Math.cos(a) * r, y + Math.sin(a) * r, z + nz * e + tz * Math.cos(a) * r]; Q(p(a0, r0), p(a1, r0), p(a1, r1), p(a0, r1), [nx, 0, nz]); }
  };
  /* a lantern: an iron cage with lit panes, its top at y */
  const lantern = (x, y, z, s = 1) => {
    if (!fine) { M.ink(C.lamp, SURF.window, 0).box(x, y - 0.3, z, 0.3, 0.3, 0.3); return; }
    M.ink(C.iron, SURF.plain, 0.02).box(x, y - 0.03 * s, z, 0.2 * s, 0.03 * s, 0.2 * s).box(x, y - 0.52 * s, z, 0.17 * s, 0.03 * s, 0.17 * s); M.drum(x, y, z, 0.2 * s, 0, 0.2 * s, 4, false);
    M.ink(C.lamp, SURF.window, 0).box(x, y - 0.27 * s, z, 0.14 * s, 0.22 * s, 0.14 * s);
  };
  /* a lamp-iron on a pedestal's top at (x, y, z): a post, a scrolled arm reaching `sx` (toward the road) and a lantern hung from it */
  const lampIron = (x, y, z, sx, sz = 0) => {
    const h = 3.9, r = 1.15; if (solid) lamps.push({ x: x + sx * r, y: y + h - 0.7, z: z + sz * r });
    M.ink(C.iron, SURF.plain, 0.02).box(x, y + h / 2, z, 0.06, h / 2, 0.06);
    if (fine) { M.box(x, y + 0.12, z, 0.14, 0.12, 0.14).box(x + sx * r / 2, y + h - 0.05, z + sz * r / 2, sx ? r / 2 : 0.04, 0.04, sz ? r / 2 : 0.04);
      const a = [x, y + h - 0.75, z], b = [x + sx * r * 0.8, y + h - 0.1, z + sz * r * 0.8], w = 0.035;   /* the brace under the arm */
      Q([a[0] - sz * w, a[1], a[2] - sx * w], [a[0] + sz * w, a[1], a[2] + sx * w], [b[0] + sz * w, b[1], b[2] + sx * w], [b[0] - sz * w, b[1], b[2] - sx * w], [sx, -1, sz]);
      Q([a[0] - sz * w, a[1], a[2] - sx * w], [a[0] + sz * w, a[1], a[2] + sx * w], [b[0] + sz * w, b[1], b[2] + sx * w], [b[0] - sz * w, b[1], b[2] - sx * w], [-sx, 1, -sz]);
      M.box(x + sx * r, y + h - 0.2, z + sz * r, 0.02, 0.12, 0.02); M.drum(x, y + h, z, 0.09, 0, 0.3, 4, false); }
    lantern(x + sx * r, y + h - 0.3, z + sz * r, 1.5);
  };

  /* ---- THE ARCADE ---- */
  const A0 = Math.asin(CW.half / R), nseg = fine ? 12 : 6;
  for (let i = 0; i < CW.n; i++) {
    const c = archZ(i);
    for (let s = 0; s < nseg; s++) {
      const a0 = -A0 + 2 * A0 * s / nseg, a1 = -A0 + 2 * A0 * (s + 1) / nseg, z0 = c + R * Math.sin(a0), z1 = c + R * Math.sin(a1), y0 = CY + R * Math.cos(a0), y1 = CY + R * Math.cos(a1);
      /* the faces up the lake and down it, over the arch; darker where the water reaches */
      const k0 = y0 < TIDE.high + 0.5 ? 0.62 : 1, k1 = y1 < TIDE.high + 0.5 ? 0.62 : 1;
      M.ink(C.stone, SURF.slab, 0.05); for (const sx of [-1, 1]) Q([sx * hw, D, z0], [sx * hw, D, z1], [sx * hw, y1, z1], [sx * hw, y0, z0], [sx, 0, 0], 1, 1, k1, k0);
      /* the barrel, seen from under */
      M.ink(C.under, SURF.slab, 0.06); Q([-hw - 0.15, y0, z0], [hw + 0.15, y0, z0], [hw + 0.15, y1, z1], [-hw - 0.15, y1, z1], [0, -1, 0], 0.8, 0.8, 0.8, 0.8);
      /* the ring of dressed stones round the arch, proud of the face */
      if (fine) for (const sx of [-1, 1]) { const x = sx * (hw + 0.15), p = (a, r) => [x, CY + r * Math.cos(a), c + r * Math.sin(a)], am = (a0 + a1) / 2;
        M.ink(s % 2 ? C.dress : C.dress2, SURF.plain, 0.04); Q(p(a0, R), p(a1, R), p(a1, R + 0.5), p(a0, R + 0.5), [sx, 0, 0], y0 < TIDE.high + 0.4 ? 0.6 : 1, y1 < TIDE.high + 0.4 ? 0.6 : 1, 1, 1);
        Q(p(a0, R + 0.5), p(a1, R + 0.5), [sx * hw, CY + (R + 0.5) * Math.cos(a1), c + (R + 0.5) * Math.sin(a1)], [sx * hw, CY + (R + 0.5) * Math.cos(a0), c + (R + 0.5) * Math.sin(a0)], [0, Math.cos(am), Math.sin(am)], 0.9, 0.9, 0.9, 0.9); }
      /* the stone over the barrel is solid, cut as the faces are */
      if (solid) zone.box(0, (z0 + z1) / 2, hw + 0.1, (z1 - z0) / 2, 0, Math.min(y0, y1), D - 0.2);
    }
    if (fine) for (const sx of [-1, 1]) M.ink(C.dress, SURF.plain, 0.03).box(sx * (hw + 0.2), CW.crown + 0.3, c, 0.12, 0.42, 0.3);   // the keystone
    /* the jambs, from where the arch springs down to the bed */
    M.ink(C.deep, SURF.slab, 0.05); for (const e of [-1, 1]) { const z = c + e * CW.half; Q([-hw, CW.spring, z], [hw, CW.spring, z], [hw, lo, z], [-hw, lo, z], [0, 0, -e], 1.5, 1.5, 0.7, 0.7); }
  }
  /* ---- THE PIERS, and the two abutments ---- */
  for (let k = 0; k <= CW.n; k++) {
    const zc = pierZ(k), hp = CW.pier, mid = k === CW.mid, lamp = k % 2 === 0 && !mid, needle = k === 5 || k === 17;
    const z0 = k === 0 ? CW.north : zc - hp, z1 = k === CW.n ? CW.south : zc + hp;
    for (const sx of [-1, 1]) {
      const x = sx * hw;
      /* the face over the cutwater, and the abutment's own length of wall */
      M.ink(C.stone, SURF.slab, 0.05); Q([x, D, zc - hp], [x, D, zc + hp], [x, CW.cap - 0.2, zc + hp], [x, CW.cap - 0.2, zc - hp], [sx, 0, 0], 1, 1, 0.75, 0.75);
      if (k === 0) tidal([x, z0], [x, zc - hp], D, [sx, 0, 0]); if (k === CW.n) tidal([x, zc + hp], [x, z1], D, [sx, 0, 0]);
      if (mid) continue;
      /* the cutwater: a pointed nose, the tide's marks down it, and a cap sloped back to the face */
      const N = [sx * (hw + CW.nose), zc], Lp = [x, zc - hp], Rp = [x, zc + hp];
      tidal(Lp, N, CW.cap, [sx, 0, -1]); tidal(N, Rp, CW.cap, [sx, 0, 1]);
      const apex = [x, CW.cap + 1.1, zc]; M.ink(C.dress2, SURF.plain, 0.04);
      T([N[0], CW.cap, N[1]], [Lp[0], CW.cap, Lp[1]], apex, [sx, 1, -1]); T([Rp[0], CW.cap, Rp[1]], [N[0], CW.cap, N[1]], apex, [sx, 1, 1]);
      if (solid) for (const [f, rr] of [[0.28, hp * 0.8], [0.66, hp * 0.42]]) zone.circle(sx * (hw + CW.nose * f), zc, rr, lo, CW.cap);
      /* a corbel under the pedestal, the pedestal on the parapet, and what it carries */
      const px = sx * (hw - 0.3), top = D + 1.5;
      if (fine) { M.ink(C.dress, SURF.plain, 0.03).box(sx * (hw + 0.14), D - 0.5, zc, 0.14, 0.3, 0.62).box(px, top + 0.06, zc, 0.52, 0.06, 0.52);
        if (!lamp) ringAt(sx * (hw + 0.3), CW.cap + 0.75, zc, sx, 0); }
      M.ink(C.dress2, SURF.slab, 0.04).box(px, (D + top) / 2, zc, 0.45, (top - D) / 2, 0.45);
      if (needle) {   /* at the quarter points a stone needle stands on the pedestal, either side */
        const nx = sx * (hw + 0.25), nt = D + 10.6;
        M.ink(C.stone, SURF.slab, 0.05).box(nx, (CW.cap + D + 1.7) / 2, zc, 0.85, (D + 1.7 - CW.cap) / 2, 0.85); M.ink(C.dress, SURF.plain, 0.03).box(nx, D + 1.78, zc, 0.95, 0.08, 0.95);
        const q = (e, f, y, r) => [nx + e * r, y, zc + f * r];
        M.ink(C.dress2, SURF.slab, 0.04); for (const [e0, f0, e1, f1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { Q(q(e0, f0, D + 1.86, 0.7), q(e1, f1, D + 1.86, 0.7), q(e1, f1, nt, 0.36), q(e0, f0, nt, 0.36), [e0 + e1, 0.1, f0 + f1], 0.85, 0.85, 1, 1); T(q(e0, f0, nt, 0.36), q(e1, f1, nt, 0.36), [nx, nt + 0.9, zc], [e0 + e1, 1, f0 + f1]); }
        if (solid) { zone.box(nx, zc, 0.85, 0.85, 0, CW.cap, D + 1.86); zone.box(nx, zc, 0.55, 0.55, 0, D + 1.8, nt + 0.6); zone.floor(nx, zc, 0.95, 0.95, 0, D + 1.86, true); }
      }
      if (solid) { zone.box(px, zc, 0.45, 0.45, 0, D - 0.3, top + 0.12); zone.floor(px, zc, 0.5, 0.5, 0, top + 0.12, true); }
      if (lamp) lampIron(px, top + 0.12, zc, -sx);
    }
    if (solid) zone.box(0, (z0 + z1) / 2, hw + 0.1, (z1 - z0) / 2, 0, lo, D - 0.2);
  }

  /* ---- THE DECK ---- */
  { const cuts = [CW.north, -51.5, -46, -44]; for (let k = 0; k <= CW.n; k++) cuts.push(pierZ(k)); cuts.push(CW.south); cuts.sort((p, q) => p - q);
    for (let i = 0; i < cuts.length - 1; i++) {
      const a = cuts[i], b = cuts[i + 1], ya = deckY(a), yb = deckY(b), w = hw - 0.6;
      /* the Crown's pale band down the middle, dark flags either side, and a gutter's dark line between */
      M.ink(C.pale[i % 2], SURF.slab, 0.04); Q([-2.6, ya, a], [2.6, ya, a], [2.6, yb, b], [-2.6, yb, b], [0, 1, 0]);
      for (const sx of [-1, 1]) { M.ink(C.flag[(i + (sx > 0 ? 1 : 0)) % 2], SURF.slab, 0.05); Q([sx * 2.6, ya, a], [sx * w, ya, a], [sx * w, yb, b], [sx * 2.6, yb, b], [0, 1, 0]); }
      /* the parapet, its coping, and the string course under it on the face */
      for (const sx of [-1, 1]) { const zm = (a + b) / 2, hz = (b - a) / 2, px = sx * (hw - 0.3);
        M.ink(C.stone2, SURF.slab, 0.04).box(px, D + CW.wall / 2 - 0.15, zm, 0.3, CW.wall / 2 + 0.15, hz, 0, 1, 2);
        if (fine) M.ink(C.dress, SURF.plain, 0.03).box(px, D + CW.wall + 0.07, zm, 0.38, 0.07, hz).box(sx * (hw + 0.06), D - 0.22, zm, 0.1, 0.12, hz); }
    }
    if (solid) {
      const zm = (CW.north + CW.south) / 2, hz = (CW.south - CW.north) / 2;
      zone.floor(0, zm, hw, hz, 0, (lx, lz) => deckY(zm + lz));
      for (const sx of [-1, 1]) { zone.box(sx * (hw - 0.3), zm, 0.3, hz, 0, D - 0.5, D + CW.wall + 0.14); zone.floor(sx * (hw - 0.3), zm, 0.38, hz, 0, D + CW.wall + 0.14, true); }
    }
  }
  /* ---- THE SOUTH END: the deck widens onto the shore between two wing walls, each ending in a tall post with a lamp ---- */
  { const a = CW.south, b = CW.end, wg = CW.wing;
    M.ink(C.pale[0], SURF.slab, 0.04); Q([-2.6, D, a], [2.6, D, a], [2.6, D, b], [-2.6, D, b], [0, 1, 0]);
    for (const sx of [-1, 1]) {
      M.ink(C.flag[sx > 0 ? 1 : 0], SURF.slab, 0.05); Q([sx * 2.6, D, a], [sx * (hw - 0.6), D, a], [sx * (wg - 0.6), D, b], [sx * 2.6, D, b], [0, 1, 0]);
      const F = frame(sx * hw, a, sx * wg, b), o = sx > 0 ? 1 : -1;   /* the wing wall's own line; its outer side is local -z for the east one */
      tidal([sx * hw, a], [sx * wg, b], D, [sx, 0, 0.3], 213);
      M.at(F.x0, 0, F.z0, F.yaw); M.ink(C.stone2, SURF.slab, 0.04).box(F.L / 2, D + CW.wall / 2 - 0.15, o * 0.3, F.L / 2, CW.wall / 2 + 0.15, 0.3, 0, 1, 2);
      if (fine) M.ink(C.dress, SURF.plain, 0.03).box(F.L / 2, D + CW.wall + 0.07, o * 0.3, F.L / 2, 0.07, 0.38);
      M.at(0, 0, 0, 0);
      if (solid) { const m = F.w(F.L / 2, o * 0.3); zone.box(m[0], m[1], F.L / 2, 0.3, F.yaw, D - 0.5, D + CW.wall + 0.14); zone.floor(m[0], m[1], F.L / 2, 0.38, F.yaw, D + CW.wall + 0.14, true); }
      /* the end post: a plinth, a shaft, a cap and a lamp-iron; and the wall's end face */
      const px = sx * (wg + 0.1), pz = b + 0.2, top = D + 4.6;
      M.ink(C.stone, SURF.slab, 0.05).box(px, (213 + D + 0.5) / 2, pz, 0.95, (D + 0.5 - 213) / 2, 0.95);
      M.ink(C.dress2, SURF.slab, 0.04).box(px, (D + 0.5 + top) / 2, pz, 0.7, (top - D - 0.5) / 2, 0.7);
      M.ink(C.dress, SURF.plain, 0.03).box(px, top + 0.08, pz, 0.82, 0.08, 0.82); if (fine) M.box(px, D + 0.56, pz, 1.02, 0.07, 1.02);
      lampIron(px, top + 0.16, pz, -sx);
      if (solid) { zone.box(px, pz, 0.95, 0.95, 0, 212, D + 0.5); zone.box(px, pz, 0.7, 0.7, 0, D, top + 0.16); zone.floor(px, pz, 0.82, 0.82, 0, top + 0.16, true); }
    }
    M.ink(C.stone, SURF.slab, 0.05); Q([-wg, D, b], [wg, D, b], [wg, 213, b], [-wg, 213, b], [0, 0, 1], 1, 1, 0.7, 0.7);
    if (solid) { const zm = (a + b) / 2, hz = (b - a) / 2; const f = zone.floor(0, zm, wg, hz, 0, D); f.in = (lx, lz) => Math.abs(lx) <= hw + (wg - hw) * (lz + hz) / (2 * hz); }
  }
  /* ---- THE PYLONS, half way: two towers out of the water either side of the road, a fire basket on each ---- */
  { const zc = pierZ(CW.mid), w = 2.3, hz = 2.7, top = D + 13;
    for (const sx of [-1, 1]) {
      const xc = sx * (hw + w), x0 = sx * hw, x1 = sx * (hw + 2 * w);
      /* the foot: square to the bridge, a point up the lake and down it, the tide's marks on every face */
      const foot = D - 0.9, nz = hz + 2.4;
      tidal([x1, zc - hz], [x1, zc + hz], foot, [sx, 0, 0]);
      for (const e of [-1, 1]) { tidal([x0, zc + e * hz], [xc, zc + e * nz], foot, [-sx, 0, e]); tidal([xc, zc + e * nz], [x1, zc + e * hz], foot, [sx, 0, e]);
        M.ink(C.dress2, SURF.plain, 0.04); T([x0, foot, zc + e * hz], [xc, foot, zc + e * nz], [xc, foot + 1.5, zc + e * hz], [-sx, 1, e]); T([xc, foot, zc + e * nz], [x1, foot, zc + e * hz], [xc, foot + 1.5, zc + e * hz], [sx, 1, e]); T([x0, foot, zc + e * hz], [x1, foot, zc + e * hz], [xc, foot + 1.5, zc + e * hz], [0, 0.2, -e]);
        if (solid) zone.circle(xc, zc + e * (hz + 0.8), 1.5, lo, foot); }
      /* the shaft: a plinth, a battered stage, a band, a stage, a cornice and a crown of four merlons */
      M.ink(C.dress, SURF.plain, 0.03).box(xc, foot + 0.15, zc, w + 0.12, 0.15, hz + 0.12);
      M.ink(C.stone, SURF.slab, 0.05).box(xc, (foot + D + 5.6) / 2, zc, w, (D + 5.6 - foot) / 2, hz, 0, 0.8);
      M.ink(C.dress, SURF.plain, 0.03).box(xc, D + 5.75, zc, w + 0.1, 0.15, hz + 0.1);
      M.ink(C.stone2, SURF.slab, 0.05).box(xc, (D + 5.9 + top - 0.6) / 2, zc, w - 0.2, (top - 0.6 - D - 5.9) / 2, hz - 0.2);
      M.ink(C.dress, SURF.plain, 0.03).box(xc, top - 0.3, zc, w + 0.25, 0.3, hz + 0.25);
      if (fine) { M.ink(C.dress2, SURF.plain, 0.04).box(xc, top - 0.75, zc, w, 0.15, hz);
        for (const ex of [-1, 1]) for (const ez of [-1, 1]) M.ink(C.stone, SURF.slab, 0.04).box(xc + ex * (w - 0.3), top + 0.45, zc + ez * (hz - 0.3), 0.5, 0.45, 0.5);
        /* a tall blind slit on each face, and the Crown's pale stone as a shield over the road's side */
        M.ink(C.deep, SURF.plain, 0.02); for (const e of [-1, 1]) M.box(xc, D + 9, zc + e * (hz - 0.19), 0.22, 1.5, 0.02);
        M.box(sx * (hw + 2 * w - 0.19), D + 9, zc, 0.02, 1.5, 0.22);
        M.ink(C.pale[0], SURF.plain, 0.03).box(sx * (hw + 0.185), D + 8.6, zc, 0.03, 0.9, 0.7);
        /* the Crown's crimson and gold, hung down the faces that look along the road, from an iron rod */
        for (const e of [-1, 1]) { const bz = zc + e * (hz + 0.12), y1 = D + 11.6, y0 = D + 6.5;
          M.ink(C.iron, SURF.plain, 0.02).box(xc, y1 + 0.05, bz, 1.0, 0.04, 0.04);
          M.ink(C.crimson, SURF.cloth, 0.05).cloth([xc - 0.85, y1, bz], [xc + 0.85, y1, bz], [xc + 0.85, y0, bz], [xc - 0.85, y0, bz], 0.5);
          M.ink(C.gold, SURF.cloth, 0.04).cloth([xc - 0.2, y1, bz + e * 0.03], [xc + 0.2, y1, bz + e * 0.03], [xc + 0.2, y0, bz + e * 0.03], [xc - 0.2, y0, bz + e * 0.03], 0.5); } }
      /* the fire basket: an iron cage on a stem, and the fire in it */
      M.ink(C.iron, SURF.plain, 0.02).box(xc, top + 0.5, zc, 0.09, 0.5, 0.09); M.drum(xc, top + 1.0, zc, 0.35, 0.75, 0.75, 8, false);
      M.ink(0xff9a3a, SURF.ember, 0).drum(xc, top + 1.2, zc, 0.42, 0.62, 0.5, 6, true); M.drum(xc, top + 1.7, zc, 0.5, 0, fine ? 0.7 : 1.1, 5, false);
      if (solid) { zone.box(xc, zc, w, hz, 0, lo, top); zone.floor(xc, zc, w + 0.25, hz + 0.25, 0, top, true); zone.circle(xc, zc, 0.6, top, top + 1.9);
        if (fine) for (const ex of [-1, 1]) for (const ez of [-1, 1]) { zone.box(xc + ex * (w - 0.3), zc + ez * (hz - 0.3), 0.5, 0.5, 0, top, top + 0.9); zone.floor(xc + ex * (w - 0.3), zc + ez * (hz - 0.3), 0.5, 0.5, 0, top + 0.9, true); } }
    }
    /* the iron overthrow between them: an arch of flat bar over the road, scrolls under it, and a great lantern hung at its crown */
    const sp = D + 6.2, ra = hw, n = fine ? 14 : 7; M.ink(C.iron, SURF.plain, 0.02);
    for (let i = 0; i < n; i++) { const a0 = Math.PI * i / n, a1 = Math.PI * (i + 1) / n;
      const q = (a, r, z) => [-Math.cos(a) * (ra + r), sp + Math.sin(a) * (2.6 + r), z];
      for (const e of [-1, 1]) Q(q(a0, 0, zc + e * 0.07), q(a1, 0, zc + e * 0.07), q(a1, 0.16, zc + e * 0.07), q(a0, 0.16, zc + e * 0.07), [0, 0, e]);
      Q(q(a0, 0.16, zc - 0.07), q(a1, 0.16, zc - 0.07), q(a1, 0.16, zc + 0.07), q(a0, 0.16, zc + 0.07), [0, 1, 0]); Q(q(a0, 0, zc - 0.07), q(a1, 0, zc - 0.07), q(a1, 0, zc + 0.07), q(a0, 0, zc + 0.07), [0, -1, 0]);
      if (fine && i > 0 && i < n) M.box(q(a0, 0, zc)[0], (q(a0, 0, zc)[1] + sp) / 2 + 0.0, zc, 0.025, Math.max(0.01, (q(a0, 0, zc)[1] - sp) / 2), 0.025); }
    M.box(0, sp, zc, ra, 0.06, 0.06); M.box(0, sp + 2.6 - 0.45, zc, 0.03, 0.45, 0.03); lantern(0, sp + 1.75, zc, 2.2);
  }

  /* ---- THE QUAYS ---- */
  { /* the paving: strips from the front back to the wall's foot; the pale band carried on to the gate's place */
    const step = fine ? 12 : 42, back = QUAY.back, xs = [];
    for (let x = -QUAY.far; x < QUAY.far - 1; x += step) xs.push(x); xs.push(QUAY.far); for (const v of [-6, -2.6, 2.6, 6]) if (!xs.includes(v)) xs.push(v); xs.sort((p, q) => p - q);
    for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i], b = xs[i + 1], pale = Math.abs((a + b) / 2) < 2.6, fa = frontZ(a + (a === -6 ? -1e-3 : 0)), fb = frontZ(b + (b === 6 ? 1e-3 : 0));
      const fa2 = Math.abs((a + b) / 2) < 6 ? CW.north : fa, fb2 = Math.abs((a + b) / 2) < 6 ? CW.north : fb;
      M.ink(pale ? C.pale[1] : C.flag[i % 2], SURF.slab, 0.05); Q([a, QUAY.y, fa2], [b, QUAY.y, fb2], [b, QUAY.y, back], [a, QUAY.y, back], [0, 1, 0]);
    }
    /* and on from there to the wall's foot (Session 3549): the land climbs a hand in a metre north of the quay's level,
       and the paving lies on it; it ends inside the wall's own stone. The pale band goes on through the arch's line */
    { const zstep = fine ? 3 : 12;
      for (let i = 0; i < xs.length - 1; i++) {
        const a = xs[i], b = xs[i + 1], mid = (a + b) / 2, pale = Math.abs(mid) < 2.6, end = (x) => (pale ? HARD.arch : wallZ(x) - 0.4);
        if (!pale && Math.abs(mid) < 6) continue;
        const n = Math.max(1, Math.ceil((back - Math.min(end(a), end(b))) / zstep));
        for (let k = 0; k < n; k++) { const za0 = lerp(back, end(a), k / n), za1 = lerp(back, end(a), (k + 1) / n), zb0 = lerp(back, end(b), k / n), zb1 = lerp(back, end(b), (k + 1) / n);
          M.ink(pale ? C.pale[(k + 1) % 2] : C.flag[(i + k + 1) % 2], SURF.slab, 0.05); Q([a, paveY(a, za0), za0], [b, paveY(b, zb0), zb0], [b, paveY(b, zb1), zb1], [a, paveY(a, za1), za1], [0, 1, 0]); }
      } }
    if (solid) { const zs = back, zn = -28, zm = (zs + zn) / 2, hz = (zn - zs) / 2;
      const f = zone.floor(0, zm, QUAY.far, hz, 0, QUAY.y); f.in = (lx, lz) => zm + lz <= frontZ(lx); }
    for (const { F, o, id } of SIDES) {
      const sgn = id === 'east' ? 1 : -1, W = (u, v) => F.w(u, o * v), out = [F.w(0, o)[0] - F.x0, 0, F.w(0, o)[1] - F.z0];
      /* the front: the tide's marks down it, a coping of dressed stone along its edge, mooring rings, bollards */
      const mole = id === 'east' ? QUAY.mole : null;
      tidal(W(0, 0), W(F.L, 0), QUAY.y, out, 210);
      M.at(F.x0, 0, F.z0, F.yaw); M.ink(C.dress, SURF.plain, 0.03).box(F.L / 2, QUAY.y - 0.1, o * -0.3, F.L / 2, 0.13, 0.45);
      M.at(0, 0, 0, 0);
      if (solid) { const m = W(F.L / 2, -0.5); zone.box(m[0], m[1], F.L / 2, 0.5, F.yaw, 208, QUAY.y - 0.2); }
      for (let u = 9; u < F.L - 3; u += 13.5) {
        if (mole && Math.abs(u - mole.u) < mole.hw + 1) continue;
        const b = W(u, -0.9); if (fine) { M.ink(C.iron, SURF.plain, 0.03).drum(b[0], QUAY.y, b[1], 0.26, 0.2, 0.62, 8, false); M.drum(b[0], QUAY.y + 0.62, b[1], 0.3, 0.3, 0.12, 8, true); }
        if (solid) zone.circle(b[0], b[1], 0.3, QUAY.y - 0.2, QUAY.y + 0.74);
        if (fine) { const r = W(u + 6.7, 0); ringAt(r[0], TIDE.high + 1.5, r[1], out[0], out[2]); }
      }
      /* lamp standards along the yard, a row back from the edge */
      for (const u of id === 'east' ? [20, 62, 138] : [24, 70, 116, 156]) { const q = W(u, -5.5); M.ink(C.dress2, SURF.slab, 0.04).box(q[0], QUAY.y + 0.45, q[1], 0.4, 0.45, 0.4);
        if (solid) { zone.box(q[0], q[1], 0.4, 0.4, 0, QUAY.y - 0.2, QUAY.y + 0.9); zone.floor(q[0], q[1], 0.45, 0.45, 0, QUAY.y + 0.9, true); }
        lampIron(q[0], QUAY.y + 0.9, q[1], 0, 1); }
      /* the far end: a return wall back to the land */
      const xe = sgn * QUAY.far, ze = F.w(F.L, 0)[1]; tidal([xe, ze], [xe, QUAY.back], QUAY.y, [sgn, 0, 0], 212);
      if (solid) zone.box(xe - sgn * 0.5, (ze + QUAY.back) / 2, 0.5, Math.abs(ze - QUAY.back) / 2, 0, 208, QUAY.y - 0.2);
      /* a stair down the front's face, along it and away from the causeway, to the bed: the solid stone under each tread, a cheek wall's worth of it, the tide's colours by height */
      stair(W, F, o, id === 'east' ? 30 : 34, 13, 2.6, QUAY.y, 213.4);
    }
    /* the slip at the west end, down to the strand, and steps at the east end */
    ramp(-QUAY.far, -42, -1, 11, 4, QUAY.y, 216.5, false); ramp(QUAY.far, -68.5, 1, 5.5, 2.6, QUAY.y, 216.6, true);
    /* THE HARDS (Session 3549): beyond each quay's end, to the corner tower and a little past it, the bank pitched with
       rough stone from the wall's foot down under the lowest water, and a low groyne of big stones down its far side.
       It lies on the land, so the land is what holds whoever walks it; the groyne is solid and its top is stood on */
    for (const sgn of [-1, 1]) {
      const st = fine ? 3 : 6, sz = sgn > 0 ? st / 2 : st, x0 = QUAY.far, x1 = HARD.far, zN = -96, zS = sgn > 0 ? HARD.east : HARD.west;
      /* the land between two corners of a stone stands over a flat face laid on them where the bank breaks: a corner takes the highest land within half a stone of it */
      const hy = (x, z) => { let y = -1e9; for (const [a, b] of [[0, 0], [0, -1], [0, 1], [-1, 0], [1, 0]]) y = Math.max(y, heightAt(sgn * (x + a * st / 2), z + b * sz / 2)); return y + 0.1; };
      const skip = (x, z) => x <= 190 && z < wallZ(x) - 1.6; const cells = new Map();
      for (let x = x0; x < x1 - 0.01; x += st) for (let z = zN; z < zS - 0.01; z += sz) {
        const xm = x + st / 2, zm = z + sz / 2; if (skip(xm, zm)) continue;
        const ya = hy(x, z), yb = hy(x + st, z), yc = hy(x + st, z + sz), yd = hy(x, z + sz), top = Math.max(ya, yb, yc, yd), ym = (ya + yb + yc + yd) / 4; if (top < HARD.foot) continue;
        const k = Math.round(x / st) + Math.round(z / 3);
        M.ink(ym < TIDE.low + 0.3 ? C.deep : ym < TIDE.high - 0.5 ? C.weedLo : ym < TIDE.high + 0.1 ? C.weed : ym < TIDE.high + 0.75 ? C.wet : (k & 1 ? C.stone : C.stone2), SURF.slab, 0.09);
        Q([sgn * x, ya, z], [sgn * (x + st), yb, z], [sgn * (x + st), yc, z + sz], [sgn * x, yd, z + sz], [0, 1, 0]);
        cells.set(Math.round((x - x0) / st) + ':' + Math.round((z - zN) / sz), [ya, yb, yc, yd]);
      }
      /* stood on as it is drawn: where the bank breaks the stone lies up to a pace over the land */
      if (solid) { const cx = sgn * (x0 + x1) / 2, cz = (zN + zS) / 2;
        zone.floor(cx, cz, (x1 - x0) / 2, (zS - zN) / 2, 0, (lx, lz) => { const u = (Math.abs(cx + lx) - x0) / st, v = (cz + lz - zN) / sz, i = Math.floor(u), j = Math.floor(v), c = cells.get(i + ':' + j); if (!c) return -1e9;
          const fu = u - i, fv = v - j; return lerp(lerp(c[0], c[1], fu), lerp(c[3], c[2], fu), fv); }); }
      /* the groyne: a bank of big stones down the hard's far side, each a block on the land */
      { const gx = sgn * (x1 + 0.6), n = Math.round((zS - (zN + 2)) / 3);
        for (let i = 0; i < n; i++) { const z = zN + 2 + i * 3 + 1.5, y = heightAt(gx, z); if (y < HARD.foot - 0.4) break;
          const h = 0.55 + 0.2 * ((i * 7) % 3) / 2, w = 0.75 + 0.12 * ((i * 5) % 3);
          M.ink(y + h < TIDE.high + 0.1 ? C.weedLo : y + h < TIDE.high + 0.9 ? C.wet : (i & 1 ? C.dress2 : C.stone), SURF.slab, 0.08).box(gx, y + h / 2 - 0.5, z, w, h / 2 + 0.5, 1.46);
          if (solid) { zone.box(gx, z, w, 1.5, 0, y - 1, y + h); zone.floor(gx, z, w, 1.5, 0, y + h, true); } }
      }
      /* a lamp where the quay gives way to the hard, by the wall; and two mooring posts down the slope */
      { const lx = sgn * (x0 + 9), lz = wallZ(lx) + 5.4, ly = heightAt(lx, lz) + 0.1;
        M.ink(C.dress2, SURF.slab, 0.04).box(lx, ly + 0.45, lz, 0.4, 0.45, 0.4); lampIron(lx, ly + 0.9, lz, 0, 1);
        if (solid) { zone.box(lx, lz, 0.4, 0.4, 0, ly - 0.3, ly + 0.9); zone.floor(lx, lz, 0.45, 0.45, 0, ly + 0.9, true); }
        for (const [px, pz] of sgn > 0 ? [[180, -70.5], [194, -69.5]] : [[-180, -40], [-194, -44]]) { const py = heightAt(px, pz) + 0.05;
          if (fine) { M.ink(C.wood2, SURF.wood, 0.08).drum(px, py - 0.3, pz, 0.2, 0.17, 1.35, 7, true); M.ink(C.iron, SURF.plain, 0.02).drum(px, py + 0.72, pz, 0.215, 0.215, 0.1, 7, false); }
          if (solid) zone.circle(px, pz, 0.22, py - 0.4, py + 1.05); }
      }
    }
    /* THE MOLE: a stone pier out from the east quay into deep water, a stair down its west side, a crane at its head */
    { const m = QUAY.mole, F = EAST, a = F.w(m.u - m.hw, 0), b = F.w(m.u + m.hw, 0), c = F.w(m.u + m.hw, m.out), d = F.w(m.u - m.hw, m.out), top = QUAY.y;
      const nrm = (p, q) => [p[0] - q[0], 0, p[1] - q[1]];
      tidal(a, d, top, nrm(a, b)); tidal(b, c, top, nrm(b, a)); tidal(d, c, top, nrm(d, a));
      M.ink(C.flag[0], SURF.slab, 0.05); Q([a[0], top, a[1]], [b[0], top, b[1]], [c[0], top, c[1]], [d[0], top, d[1]], [0, 1, 0]);
      M.at(F.x0, 0, F.z0, F.yaw); M.ink(C.dress, SURF.plain, 0.03);
      for (const e of [-1, 1]) M.box(m.u + e * (m.hw - 0.3), top - 0.1, m.out / 2, 0.45, 0.13, m.out / 2); M.box(m.u, top - 0.1, m.out - 0.3, m.hw, 0.13, 0.45);
      M.at(0, 0, 0, 0);
      const mid = F.w(m.u, m.out / 2); if (solid) { zone.box(mid[0], mid[1], m.hw, m.out / 2, F.yaw, 204, top - 0.2); zone.floor(mid[0], mid[1], m.hw, m.out / 2, F.yaw, top); }
      for (const [u, v] of [[m.u + m.hw - 0.8, 8], [m.u + m.hw - 0.8, 20], [m.u - m.hw + 0.8, 30]]) { const q = F.w(u, v); if (fine) { M.ink(C.iron, SURF.plain, 0.03).drum(q[0], top, q[1], 0.26, 0.2, 0.62, 8, false); M.drum(q[0], top + 0.62, q[1], 0.3, 0.3, 0.12, 8, true); } if (solid) zone.circle(q[0], q[1], 0.3, top - 0.2, top + 0.74); }
      /* the stair: down the west face, going out, into water at any tide */
      const S = frame(...F.w(m.u - m.hw, 6), ...F.w(m.u - m.hw, m.out));
      stair((u, v) => S.w(u, v), S, 1, 0, 19, 2.2, top, 212.2);
      crane(...F.w(m.u, m.out - 4.2), -Math.PI / 2 + 0.5); const l = F.w(m.u, 3); M.ink(C.dress2, SURF.slab, 0.04).box(l[0], top + 0.45, l[1], 0.4, 0.45, 0.4); lampIron(l[0], top + 0.9, l[1], 0, 1);
      if (solid) { zone.box(l[0], l[1], 0.4, 0.4, 0, top - 0.2, top + 0.9); zone.floor(l[0], l[1], 0.45, 0.45, 0, top + 0.9, true); }
    }
    crane(...WEST.w(96, 4.6), -Math.PI / 2 - 0.3);
    /* what a working quay has lying on it: stacked timber baulks and a few casks, by the cranes */
    if (fine) for (const [F, u, v, o] of [[WEST, 84, 7, -1], [WEST, 110, 9, -1], [EAST, 80, 6, 1]]) {
      const q = F.w(u, -o * v); M.at(q[0], QUAY.y, q[1], F.yaw + 0.2); M.ink(C.wood, SURF.wood, 0.1);
      for (let r = 0; r < 3; r++) for (let k = 0; k < 3 - r; k++) M.box(0, 0.22 + r * 0.44, (k - (2 - r) / 2) * 0.5, 2.6, 0.21, 0.23);
      M.ink(C.wood2, SURF.wood, 0.1); for (const [bx, bz] of [[3.6, 0.3], [4.3, -0.5], [3.9, 1.1]]) { M.drum(bx, 0, bz, 0.36, 0.4, 0.5, 8, false); M.drum(bx, 0.5, bz, 0.4, 0.34, 0.5, 8, true); }
      M.at(0, 0, 0, 0);
      if (solid) { zone.box(q[0], q[1], 2.6, 0.8, F.yaw + 0.2, QUAY.y - 0.2, QUAY.y + 1.1); zone.floor(q[0], q[1], 2.6, 0.6, F.yaw + 0.2, QUAY.y + 1.1, true); const c = frame(q[0], q[1], q[0] + Math.cos(F.yaw + 0.2), q[1] - Math.sin(F.yaw + 0.2)).w(3.95, 0.3); zone.circle(c[0], c[1], 0.95, QUAY.y - 0.2, QUAY.y + 1.0); }
    }
  }

  /* a stair along a face: from `u0` along the frame, `len` long going on along it, `wide` out from the face, from
     `top` down to `foot`. Each tread is drawn as a block down to the bed, so its side is the stair's wall */
  function stair(W, F, o, u0, len, wide, top, foot) {
    const n = fine ? Math.round((top - foot) / 0.26) : 6, rise = (top - foot) / n, go = len / n;
    for (let i = 0; i < n; i++) { const y = top - (i + 1) * rise, m = W(u0 + (i + 0.5) * go, wide / 2);
      M.at(m[0], 0, m[1], F.yaw); M.ink(y > TIDE.high + 0.6 ? C.dress2 : y > TIDE.high - 0.1 ? C.wet : y > TIDE.low + 0.5 ? C.weed : C.weedLo, SURF.slab, 0.05).box(0, (y + 209) / 2, 0, go / 2, (y - 209) / 2, wide / 2, 0, 0.7, 2); }
    /* a landing at its head, level with the quay */
    { const m = W(u0 - 1, wide / 2); M.at(m[0], 0, m[1], F.yaw); M.ink(C.dress2, SURF.slab, 0.05).box(0, (top + 209) / 2, 0, 1, (top - 209) / 2, wide / 2, 0, 0.7, 2); if (solid) { zone.floor(m[0], m[1], 1, wide / 2, F.yaw, top); zone.box(m[0], m[1], 1, wide / 2, F.yaw, 204, top - 0.3); } }
    M.at(0, 0, 0, 0);
    if (!solid) return;
    const mid = W(u0 + len / 2, wide / 2), f = zone.floor(mid[0], mid[1], len / 2, wide / 2, F.yaw, (lx) => top - (top - foot) * Math.min(1, Math.max(0, (lx + len / 2 + go * 0.5) / len)));
    f.stair = true;
    for (let k = 0; k < 4; k++) { const m = W(u0 + (k + 0.5) * len / 4, wide / 2), y = top - (top - foot) * (k + 1) / 4; zone.box(m[0], m[1], len / 8, wide / 2, F.yaw, 204, y - 0.35); }
  }
  /* a way down off a quay's end at (x, z): `sx` is the way it goes down, `len` long and `hw` half its width; steps or a plain slope */
  function ramp(x, z, sx, len, hw2, top, foot, steps) {
    const n = steps ? (fine ? Math.round((top - foot) / 0.24) : 4) : (fine ? 4 : 1);
    for (let i = 0; i < n; i++) { const x0 = x + sx * len * i / n, x1 = x + sx * len * (i + 1) / n, y0 = top - (top - foot) * i / n, y1 = top - (top - foot) * (i + 1) / n;
      M.ink(steps ? C.dress2 : C.flag[i % 2], SURF.slab, 0.05);
      if (steps) M.box((x0 + x1) / 2, (y1 + 212) / 2, z, Math.abs(x1 - x0) / 2, (y1 - 212) / 2, hw2, 0, 0.7, 2);
      else { Q([x0, y0, z - hw2], [x0, y0, z + hw2], [x1, y1, z + hw2], [x1, y1, z - hw2], [0, 1, 0]); for (const e of [-1, 1]) { M.ink(C.stone, SURF.slab, 0.05); Q([x0, y0, z + e * hw2], [x1, y1, z + e * hw2], [x1, 212, z + e * hw2], [x0, 212, z + e * hw2], [0, 0, e], 1, 1, 0.7, 0.7); } } }
    if (!steps) { M.ink(C.stone, SURF.slab, 0.05); Q([x + sx * len, foot, z - hw2], [x + sx * len, foot, z + hw2], [x + sx * len, 212, z + hw2], [x + sx * len, 212, z - hw2], [sx, 0, 0], 1, 1, 0.7, 0.7);
      /* a low kerb of dressed stone down each side */
      if (fine) for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { const t0 = i / 4, t1 = (i + 1) / 4; M.ink(C.dress, SURF.plain, 0.03).box(x + sx * len * (t0 + t1) / 2, top - (top - foot) * (t0 + t1) / 2 + 0.06, z + e * (hw2 - 0.2), len / 8, 0.16, 0.2); } }
    if (!solid) return;
    zone.floor(x + sx * len / 2, z, len / 2, hw2, 0, (lx) => top - (top - foot) * Math.min(1, Math.max(0, (sx * lx + len / 2 + (steps ? len / n / 2 : 0)) / len)));
  }
  /* a harbour crane: a round stone foot, a timber house with a slate cap that turns on it, a jib out over the water, a chain and a hook */
  function crane(x, z, yaw) {
    const y = QUAY.y, c = Math.cos(yaw), s = Math.sin(yaw), seg = fine ? 10 : 6;
    M.ink(C.dress2, SURF.slab, 0.04).drum(x, y, z, 2.0, 1.9, 0.9, seg, true);
    M.ink(C.wood, SURF.wood, 0.08).drum(x, y + 0.9, z, 1.6, 1.45, 3.6, seg, false);
    M.ink(C.slate, SURF.plain, 0.06).drum(x, y + 4.5, z, 1.95, 0.55, 1.9, seg, true); M.ink(C.iron, SURF.plain, 0.02).drum(x, y + 6.4, z, 0.1, 0, 0.9, 4, false);
    M.ink(C.wood2, SURF.wood, 0.06).drum(x, y + 4.4, z, 1.7, 1.95, 0.12, seg, false);
    /* the jib: a beam from the house's head, rising out along `yaw`; stays under it; the chain and its hook */
    const L = 7.4, rise = 3.4, tipx = x + c * L, tipz = z - s * L, n = Math.hypot(L, rise);
    M.at(x, y + 4.1, z, yaw); M.ink(C.wood2, SURF.wood, 0.06);
    const bm = (x0, y0, x1, y1, hh, hz) => { for (const e of [-1, 1]) Q([x0, y0 - hh, e * hz], [x1, y1 - hh, e * hz], [x1, y1 + hh, e * hz], [x0, y0 + hh, e * hz], [0, 0, e]); Q([x0, y0 + hh, -hz], [x1, y1 + hh, -hz], [x1, y1 + hh, hz], [x0, y0 + hh, hz], [0, 1, 0]); Q([x0, y0 - hh, -hz], [x1, y1 - hh, -hz], [x1, y1 - hh, hz], [x0, y0 - hh, hz], [0, -1, 0]); };
    bm(0.6, 0, L, rise, 0.2, 0.17); if (fine) { bm(1.5, -2.6, L * 0.6, rise * 0.6 - 0.2, 0.11, 0.1); M.ink(C.iron, SURF.plain, 0.02).box(L, rise - 0.1, 0, 0.3, 0.26, 0.24); }
    M.ink(C.iron, SURF.plain, 0.02).box(L - 0.1, rise - 2.2, 0, 0.035, 2.0, 0.035).box(L - 0.1, rise - 4.3, 0, 0.12, 0.12, 0.05);
    M.at(0, 0, 0, 0);
    if (fine) { M.ink(C.deep, SURF.plain, 0.02); M.at(x, y, z, yaw); M.box(0, 1.9, 1.52, 0.45, 0.9, 0.03); M.at(0, 0, 0, 0); }   // its door, away from the water
    if (!solid) return;
    zone.circle(x, z, 1.95, y - 0.2, y + 4.5); zone.circle(x, z, 1.3, y + 4.4, y + 5.5); zone.circle(x, z, 0.6, y + 5.4, y + 6.4); zone.floor(x, z, 0.5, 0.5, 0, y + 6.4, true);
    zone.floor((x + tipx) / 2 + c * 0.3, (z + tipz) / 2 - s * 0.3, L / 2 - 0.3, 0.25, yaw, (lx) => y + 4.3 + rise * (lx + L / 2 - 0.3) / (L - 0.6), true);
  }
}

/* ---------------- a boat: clinker-built, pointed at both ends, a mast and a furled sail; its keel at y = 0, its bow along +x ---------------- */
function boatMesh() {
  const M = new Mesher(35411), half = 3.4, st = 9, sec = [];
  /* each station: its place along, its half beam, its keel's height, its sheer's height */
  for (let i = 0; i <= st; i++) { const t = i / st * 2 - 1, k = 1 - Math.pow(Math.abs(t), 2.4); sec.push([t * half, 1.12 * Math.pow(Math.max(0, k), 0.75), 0.05 + 0.5 * Math.pow(Math.abs(t), 3), 0.82 + 0.42 * t * t]); }
  const pt = (i, s, e) => { const [x, b, ky, sy] = sec[i], f = [0, 0.62, 0.92, 1][s], h = [0, 0.3, 0.68, 1][s]; return [x, lerp(ky, sy, h), e * b * f]; };
  const Q = (a, b, c, d, e) => (e > 0 ? M.quad(a, b, c, d) : M.quad(d, c, b, a));
  for (let i = 0; i < st; i++) for (let s = 0; s < 3; s++) for (const e of [-1, 1]) {
    M.ink(C.wood, SURF.wood, 0.1); Q(pt(i + 1, s, e), pt(i, s, e), pt(i, s + 1, e), pt(i + 1, s + 1, e), e);                             // inside
    M.ink(s === 2 ? C.strake : C.tar, SURF.wood, 0.1); Q(pt(i, s, e), pt(i + 1, s, e), pt(i + 1, s + 1, e), pt(i, s + 1, e), e);        // outside
  }
  M.ink(C.wood2, SURF.wood, 0.08);
  for (const x of [-1.9, -0.4, 1.3]) M.box(x, 0.6, 0, 0.16, 0.035, 1.0);                                   // thwarts
  M.box(0, 0.33, 0, 2.5, 0.03, 0.5);                                                                       // bottom boards
  M.box(half - 0.05, 0.95, 0, 0.07, 0.5, 0.06).box(-half + 0.05, 0.95, 0, 0.07, 0.5, 0.06);                // stem and stern posts
  M.drum(0.5, 0.3, 0, 0.075, 0.05, 4.6, 6, false);                                                         // the mast
  M.box(0.5, 4.3, 0, 0.05, 0.05, 1.7); M.ink(C.sail, SURF.plain, 0.08).log(0.5, 4.08, 0, 0.17, 1.55, 6, Math.PI / 2);   // the yard, and the sail furled under it
  M.ink(C.rope, SURF.plain, 0.05).box(1.95, 2.55, 0, 1.45, 0.012, 0.012);
  const m = M.mesh('ironhaven:boat'); return m;
}

/* ---------------- the piece ---------------- */
function build(g, zone) {
  const near = new Mesher(3541), lamps = []; draw(near, zone, true, lamps); const nm = near.mesh('ironhaven:causeway');
  if (G.fx && G.fx.lamps) for (const l of lamps) { l.zone = 'ironhaven'; G.fx.lamps.push(l); }   /* a halo round each lantern once it is dark (fx/fx.js) */
  const far = new Mesher(3542); draw(far, null, false); const fm = far.mesh('ironhaven:causeway:far'); fm.castShadow = false;
  /* the boats: one hull, a mesh a boat; each floats at the tide's level or lies on the bed where the water has left it */
  const hull = boatMesh(), boats = BOATS.map(([x, z, yaw, size, lean], i) => {
    const m = i ? new THREE.Mesh(hull.geometry, hull.material) : hull; m.name = 'ironhaven:boat:' + i; m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false;
    const bed = heightAt(x, z), b = { m, x, z, yaw, size, lean, bed, y: () => Math.max(tideNow() - BOAT.draft * size, bed - 0.04) };
    /* solid as it is drawn (Session 3549: a swimmer passed through the stern, which a box of the hull's middle left open):
       the hull's middle, and a narrower length out to each post */
    const tide = (it, up) => { Object.defineProperty(it, 'y0', { get: () => b.y() - 0.2 }); Object.defineProperty(it, 'y1', { get: () => b.y() + up * size }); return it; };
    const it = tide(zone.box(x, z, 2.5 * size, 0.9 * size, yaw, 0, 0), BOAT.deck), f = zone.floor(x, z, 2.7 * size, 0.8 * size, yaw, () => b.y() + BOAT.deck * size, true);
    b.ends = [tide(zone.box(x, z, 3.05 * size, 0.55 * size, yaw, 0, 0), BOAT.deck), tide(zone.box(x, z, 3.4 * size, 0.22 * size, yaw, 0, 0), BOAT.deck)];
    b.solid = it; b.floor = f; return b;
  });
  /* one thing that the renderer asks every frame, seen or not (it is an LOD to it): which finish is drawn, and where each boat lies */
  const root = new THREE.Object3D(); root.name = 'ironhaven:causeway:root'; root.isLOD = true; root.autoUpdate = true;
  const E = new THREE.Euler(), Qn = new THREE.Quaternion(), S = new THREE.Vector3(), Pn = new THREE.Vector3(); let last = null;
  const place = () => {
    const t = tideNow(); if (t === last) return; last = t;
    for (const b of boats) { const y = b.y(), aground = smooth(0.25, 0, y - (b.bed - 0.04));
      E.set(b.lean * aground, b.yaw, 0, 'YXZ'); Qn.setFromEuler(E); S.setScalar(b.size); Pn.set(b.x, y + 0.12 * aground * b.size, b.z); b.m.matrix.compose(Pn, Qn, S); b.m.matrixWorldNeedsUpdate = true; }
  };
  root.update = (camera) => {
    const p = camera.position, dz = Math.max(QUAY.back - 13 - p.z, 0, p.z - CW.end), dx = Math.max(0, Math.abs(p.x) - (p.z < -20 ? QUAY.far : CW.hw + 6)), d = Math.hypot(dx, dz, Math.max(0, p.y - 232));
    const isNear = nm.visible ? d < CW.near + 15 : d < CW.near; nm.visible = isNear; fm.visible = !isNear;
    place();
  };
  fm.visible = false; place();
  root.add(nm, fm, ...boats.map((b) => b.m)); g.add(root);
  /* where things are, for a check or a later piece: the east stair's foot and the way up it, the mole's root and head, the cranes */
  const m = QUAY.mole, at = {
    eastStair: { foot: EAST.w(30 + 13 + 1.5, 1.3), yawUp: Math.atan2(Math.cos(EAST.yaw), -Math.sin(EAST.yaw)) },
    moleAt: { root: EAST.w(m.u, -2), head: EAST.w(m.u, m.out), yawOut: Math.atan2(-Math.sin(EAST.yaw), -Math.cos(EAST.yaw)) },
    cranes: [EAST.w(m.u, m.out - 4.2), WEST.w(96, 4.6)],
    moleStair: (() => { const S = frame(...EAST.w(m.u - m.hw, 6), ...EAST.w(m.u - m.hw, m.out)); return { foot: S.w(19 + 1.2, 1.1), yawUp: Math.atan2(Math.cos(S.yaw), -Math.sin(S.yaw)) }; })(),
  };
  return { near: nm, far: fm, boats, place, lamps, CW, QUAY, deckY, frontZ, tideNow, ...at };
}

export const CAUSEWAY = {
  id: 'causeway', order: 3, replaces: ['bank'],
  build,
  jumps({ facing, leaper, S }) {
    const setup = () => { leaper(200); S.c.glide = true; };
    return {
      'ironhaven-causeway': { name: 'Ironhaven’s causeway, from the south shore', what: 'A clear morning at the south end of the causeway: 386 m of dark stone on twenty-two arches straight across the lake to where the city’s great gate will stand, a pale band down its middle, lamp-irons along it and two beacon towers half way. The lake rises and falls 2.4 m against its piers through the day. The parapet can be stood on. The city’s grey blocks beyond are stand-ins. You have the great jump and the glide.', hour: 8.3, zone: 'ironhaven',
        say: 'The causeway to Ironhaven. Walk it, stand on the parapet, swim under an arch. The grey blocks ahead are stand-ins.',
        at: facing(0, 330, 0, -80), setup },
      'ironhaven-quay': { name: 'Ironhaven’s quays, under the south wall', what: 'A clear morning on the east quay under the line of the city’s south wall, facing the water: the stone pier out into the lake with a crane at its head and boats moored beside it, a stair down the quay’s face on your right, and the causeway beyond. The boats rise and fall with the lake and lie on the mud when it is low (it is low at six in the morning and six in the evening). The west quay is past the causeway. You have the great jump and the glide.', hour: 8.3, zone: 'ironhaven',
        say: 'The quays under the wall. The stairs go down into the lake; the boats rise and fall with it.',
        at: facing(86, -76, 108, -30), setup },
    };
  },
};
