/* global THREE */
// The round tower (Session 3637; backlog 1.14, "a land worth leaving the road for"): at the foot of the wooded hill on the
// vale's south edge, where a strip of meadow runs down out of the trees west of the swallow hole, and nothing to find or
// fight stood within 160 m. A tall, tapering bell tower of pale stone of the kind the old monks raised, standing alone
// with no church left beside it: its conical cap has fallen and lies broken in the grass, its top is jagged, and on its
// west-north-west side the wall has broken down at the top into a breach. Its door is high in the wall, as such doors are,
// and a heap of fallen masonry under it is the way up to the sill. Inside, its floors are long gone; what is left is the
// stair that wound up the inside of the wall, a stone tread cantilevered out of it every few hands, and most of those have
// fallen: one in four still stands, so the way up is a hop from tread to tread round and round the inside of the tower,
// with a broad landing each turn under a window, to the last landing at the breach, where someone left a chest. The
// fallen treads and the cracked bell lie on the floor inside the door. Everything is built ON the land as it is: no height
// of the vale changes. Every size, colour and place is a first guess.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { rng, lerp } from '../core/util.js';

/* In world coordinates. `x`, `z` the tower's middle. `a0` the bearing (an angle about the middle, x = cos, z = sin) of its
   door, the landing of every turn, the windows over them and the breach at the top: west-north-west, the meadow's side.
   `ro`: its outer radius at the foot and at `top`, the height its wall stands to over its foot; `th`: the wall's thickness
   at the foot and at the top. `sill`: the door's sill (and the floor inside it) over the foot. `per`: treads that still
   stand in one turn of the stair, `rise` how far each is over the last, `n` how many there are, the last the top landing.
   `tread`: a tread's depth out of the wall and its half-width as an angle. `seg`: how many pieces the wall is built of.
   `from`: where the jump-in stands, as a bearing and a distance from the middle */
export const TOWER = {
  id: 'roundtower', reach: 2,
  x: -302, z: 848, a0: Math.PI * 1.15,
  ro: [3.6, 3.1], th: [1.1, 0.85], top: 24, sill: 3.2,
  per: 6, rise: 0.7, n: 24,
  tread: { d: 1.15, hw: 0.33 },
  seg: 28,
  from: { a: Math.PI * 1.08, r: 22 },
  cap: { a: Math.PI * 0.2, r: 9.5 },
};
const P0 = TOWER;
/* a point at bearing `a`, `r` from the middle */
export const towerAt = (a, r, P = P0) => [P.x + Math.cos(a) * r, P.z + Math.sin(a) * r];
/* the tower's foot: the ground at its middle (its wall is drawn down past the lowest ground round it) */
export const towerBase = (P = P0) => Land.heightAt(P.x, P.z);
/* the radii at a height `y` over the foot */
const outerAt = (y, P = P0) => lerp(P.ro[0], P.ro[1], Math.max(0, Math.min(1, y / P.top)));
const innerAt = (y, P = P0) => outerAt(y, P) - lerp(P.th[0], P.th[1], Math.max(0, Math.min(1, y / P.top)));
/* every tread still standing, worked out from the numbers alone: its bearing, its top over the foot, and whether it is a
   landing (one a turn, under a window) or the last */
export function towerTreads(P = P0) {
  const out = [], step = (Math.PI * 2) / P.per;
  for (let i = 1; i <= P.n; i++) out.push({ i, a: P.a0 + i * step, y: P.sill + i * P.rise, land: i % P.per === 0, last: i === P.n });
  return out;
}

/* What the tower does to the vale's paint (world/land.js, `valePaint`): no tree or strewn rock round it or under its fallen
   cap, and a trodden path up the meadow to the heap under its door. It changes no height */
export function towerPaint(g, { stroke, disc }, P = P0) {
  disc(P.x, P.z, 15, '#300000', 4);
  { const [x, z] = towerAt(P.cap.a, P.cap.r, P); disc(x, z, 6, '#300000', 3); }
  const pts = []; for (const r of [60, 40, 24, 12, 6]) { const [x, z] = towerAt(P.a0 - 0.18 * (r / 60), r, P); pts.push({ x, z }); }
  stroke(pts, 1.4, '#340000', 1.1);
}

const STONE = [0x9c968a, 0xa39d90, 0x948e83, 0xaaa395, 0x8f897e], DARK = 0x2b2824, MOSS = [0x4f5e2c, 0x56662f, 0x485627];
const IVY = [0x2f4521, 0x354d25, 0x2a3e1d], BRONZE = 0x4d6a58, WOOD = 0x5a4d3d;

/* the parts of [lo, hi] that `cuts` (a list of [a, b]) leave */
function spans(lo, hi, cuts) {
  let out = [[lo, hi]];
  for (const [a, b] of cuts) { const nx = []; for (const [s, e] of out) { if (b <= s || a >= e) { nx.push([s, e]); continue; } if (a > s) nx.push([s, a]); if (b < e) nx.push([b, e]); } out = nx; }
  return out.filter(([s, e]) => e - s > 0.02);
}

export function buildTower(scene, P = P0) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('roundtower'), M = new Mesher(3637), base = towerBase(P);
  const N = P.seg, dA = (Math.PI * 2) / N, W = (a, r, y) => { const [x, z] = towerAt(a, r, P); return [x, base + y, z]; };
  let low = 1e9; for (let k = 0; k < 24; k++) { const [x, z] = towerAt(k / 24 * Math.PI * 2, P.ro[0] + 0.4, P); low = Math.min(low, H(x, z)); }
  const foot = low - base - 0.8;   /* how far under the foot the wall is drawn from */
  const treads = towerTreads(P), last = treads[treads.length - 1];

  /* ---- what is cut out of each piece of the wall, as heights over the foot: the door (two pieces, its sill the floor
     inside), a window over each landing but the last (one piece), and the breach over the last landing (six pieces,
     broken down to just over it). The wall's top is ragged, and falls away towards the breach */
  const doorH = 2.2, cutsOf = [], topOf = [];
  for (let j = 0; j < N; j++) {
    const k = j < N / 2 ? j : j - N;   /* piece j spans a0 + k·dA .. a0 + (k + 1)·dA */
    const c = [];
    if (k === -1 || k === 0) c.push([P.sill, P.sill + doorH]);
    if (k === 0) for (const t of treads) if (t.land && !t.last) c.push([t.y + 1.0, t.y + 2.3]);
    const br = k >= -3 && k <= 2, edge = k === -3 || k === 2;
    let top = P.top + (R() - 0.5) * 2.6 - (Math.abs(k + 0.5) < 6 ? (6 - Math.abs(k + 0.5)) * 0.35 : 0);
    if (br) top = last.y + (edge ? 0.9 + R() * 0.8 : 0.05 + R() * 0.25);
    cutsOf.push(c); topOf.push(top);
  }
  const angOf = (j) => { const k = j < N / 2 ? j : j - N; return P.a0 + k * dA; };

  /* ---- the wall: for each piece, its solid spans faced outside and in, in courses, capped where a span ends; the jambs
     where a piece beside it is open; solid as a box a span, in bands so the taper is followed */
  const course = 0.55;
  const face = (a0, a1, y0, y1, outer) => {
    for (let y = y0; y < y1 - 1e-3; y += course) {
      const ya = y, yb = Math.min(y1, y + course), r = outer ? outerAt : innerAt;
      M.ink(R.pick(STONE), SURF.stone, 0.12);
      const A = W(a0, r(ya, P), ya), B = W(a1, r(ya, P), ya), C = W(a1, r(yb, P), yb), D = W(a0, r(yb, P), yb);
      M.m.identity(); if (outer) M.quad(A, D, C, B, 0.9, 1, 1, 0.9); else M.quad(B, C, D, A, 0.8, 0.9, 0.9, 0.8);
    }
  };
  const cap = (a0, a1, y, up) => {   /* a span's top (up) or underside, between the two faces */
    M.ink(R.pick(STONE), SURF.stone, 0.1); M.m.identity();
    const A = W(a0, innerAt(y, P), y), B = W(a1, innerAt(y, P), y), C = W(a1, outerAt(y, P), y), D = W(a0, outerAt(y, P), y);
    if (up) M.quad(A, B, C, D, 1, 1, 1, 1); else M.quad(A, D, C, B, 0.6, 0.6, 0.6, 0.6);
  };
  const jamb = (a, y0, y1, facing) => {   /* a radial face at bearing a, seen from the side `facing` (+1: the side of larger bearing) */
    M.ink(R.pick(STONE), SURF.stone, 0.1); M.m.identity();
    const A = W(a, innerAt(y0, P), y0), B = W(a, outerAt(y0, P), y0), C = W(a, outerAt(y1, P), y1), D = W(a, innerAt(y1, P), y1);
    if (facing > 0) M.quad(A, B, C, D, 0.75, 0.75, 0.75, 0.75); else M.quad(A, D, C, B, 0.75, 0.75, 0.75, 0.75);
  };
  const solidOf = (j) => spans(foot, topOf[j], cutsOf[j]);
  for (let j = 0; j < N; j++) {
    const a0 = angOf(j), a1 = a0 + dA, sp = solidOf(j);
    for (const [y0, y1] of sp) {
      face(a0, a1, y0, y1, true); face(a0, a1, y0, y1, false);
      cap(a0, a1, y1, true); if (y0 > foot + 0.01) cap(a0, a1, y0, false);
      /* stood on at its top (the breach's lip, a window's sill, the ragged top for one who glides onto it) */
      { const ro = outerAt(y1, P), ri = innerAt(y1, P), o = 0.002; Z.prism([[a0 - o, ri - 0.02], [a1 + o, ri - 0.02], [a1 + o, ro], [a0 - o, ro]].map(([a, r]) => towerAt(a, r, P)), 0, 0, base + y1); }   /* its own wedge, as drawn: as a rectangle it left a crack between each two, a hand wide at the outside (Session 3666) */
      /* solid, in bands of four metres, each at its own radii */
      for (let b = y0; b < y1 - 1e-3; b += 4) {
        const b1 = Math.min(y1, b + 4), ym = (b + b1) / 2, ro = outerAt(ym, P), ri = innerAt(ym, P), am = a0 + dA / 2, rm = (ro + ri) / 2;
        const [x, z] = towerAt(am, rm, P);
        Z.box(x, z, Math.sin(dA / 2) * ro + 0.02, (ro - ri) / 2, -am + Math.PI / 2, base + b - (b === y0 && y0 <= foot + 0.01 ? 2 : 0), base + b1);
      }
    }
    /* the jambs: where this piece is solid and the next is not, and the other way */
    const jn = (j + 1) % N, a = a1, here = sp, there = solidOf(jn);
    for (const [s, e] of here) for (const [s2, e2] of spans(s, e, there)) jamb(a, s2, e2, +1);
    for (const [s, e] of there) for (const [s2, e2] of spans(s, e, here)) jamb(a, s2, e2, -1);
  }
  /* the door's threshold through the wall, stood on at the sill; and a lintel stone over it */
  { const [x, z] = towerAt(P.a0, (outerAt(P.sill, P) + innerAt(P.sill, P)) / 2, P); Z.floor(x, z, (outerAt(P.sill, P) - innerAt(P.sill, P)) / 2 - 0.02, Math.sin(dA) * innerAt(P.sill, P), -P.a0, base + P.sill);
    M.ink(0x8a8478, SURF.block, 0.08).at(...W(P.a0, outerAt(P.sill + doorH, P) + 0.05, P.sill + doorH + 0.2), -P.a0 + Math.PI / 2).box(0, 0, 0, Math.sin(dA) * outerAt(P.sill, P) + 0.25, 0.22, 0.12, 0, 1); }

  /* ---- the floor inside the door: the tower's foot was filled solid to the sill, as such towers were, and it is stood
     on there; on it lie the treads that fell, and the bell */
  { const ri = innerAt(P.sill, P), ring = []; for (let k = 0; k < 16; k++) ring.push(towerAt(k / 16 * Math.PI * 2, ri + 0.2, P));
    Z.prism(ring, base + foot - 1, base + P.sill - 0.3); Z.prism(ring, 0, 0, base + P.sill);
    M.ink(0x7d776c, SURF.block, 0.1); M.m.identity();
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, b = (k + 1) / 16 * Math.PI * 2; M.tri(W(0, 0, P.sill), W(b, ri + 0.05, P.sill), W(a, ri + 0.05, P.sill), 1, 0.85, 0.85); }
    /* the fallen treads, broken, in a heap against the wall away from the door, and a few strewn */
    for (let i = 0; i < 14; i++) {
      const a = P.a0 + Math.PI + R.range(-1.4, 1.4), r = R.range(0.6, ri - 0.5), [x, z] = towerAt(a, r, P), hgt = R.range(0.08, 0.16);
      M.ink(R.pick(STONE), SURF.block, 0.12).at(x, base + P.sill + hgt + (i < 6 ? 0 : 0.1), z, R.range(0, 6)).box(0, 0, 0, R.range(0.45, 0.6), hgt, R.range(0.2, 0.3), 0, 0.85);
    }
    /* the bell, cracked, on its side by the heap: a bronze drum gone green, its mouth to the door */
    { const [x, z] = towerAt(P.a0 + Math.PI - 0.5, ri - 0.9, P), y = base + P.sill + 0.42, q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(P.a0 - 0.3), -0.15, Math.sin(P.a0 - 0.3)).normalize());
      M.ink(BRONZE, SURF.plain, 0.06); M.m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1)); M.drum(0, -0.35, 0, 0.42, 0.28, 0.75, 12, true, 0.9);
      M.ink(DARK, SURF.plain, 0.02); M.drum(0, -0.36, 0, 0.36, 0.36, 0.02, 12, true, 1);
      Z.circle(x, z, 0.45, base + P.sill - 0.5, base + P.sill + 0.8); }
  }

  /* ---- the stair: the treads still standing, each a slab out of the wall, stood on at its top and solid at its edge
     under it; a landing each turn reaches across to the middle. Between them, the sockets of the ones that fell */
  let chest = null;
  for (const t of treads) {
    const ri = innerAt(t.y, P), pl = [];
    if (t.land) {
      const wide = t.last ? [-0.5, 1.6] : [-0.5, 0.5];
      for (let k = 0; k <= 4; k++) pl.push([ri + 0.15, lerp(wide[0], wide[1], k / 4)]);
      if (t.last) pl.push([1.1, 2.2], [1.0, 2.7], [1.0, 3.3], [1.0, 3.9], [1.05, 4.6], [1.15, 5.0]); else pl.push([1.15, 0.72], [0.35, 1.3], [0.35, -1.3], [1.15, -0.72]);
    } else {
      const hw = P.tread.hw, d = P.tread.d;
      pl.push([ri + 0.15, -hw], [ri + 0.15, 0], [ri + 0.15, hw], [ri - d, hw * 0.8], [ri - d, -hw * 0.8]);
    }
    const pts = pl.map(([r, da]) => towerAt(t.a + da, r, P)), y = base + t.y, slab = t.land ? 0.4 : 0.32;
    Z.prism(pts, y - slab, y - 0.25); Z.prism(pts, 0, 0, y);
    /* drawn: its top, its underside and its edges (the edge in the wall is hidden) */
    M.ink(R.pick(STONE), SURF.block, 0.1); M.m.identity();
    const top = pts.map(([x, z]) => [x, y, z]), bot = pts.map(([x, z]) => [x, y - slab, z]), n = pts.length;
    for (let k = 1; k < n - 1; k++) M.tri(top[0], top[k + 1], top[k], 1, 1, 1);
    M.ink(0x9aa3b8, SURF.stone, 0.08); for (let k = 1; k < n - 1; k++) M.tri(bot[0], bot[k], bot[k + 1], 0.9, 0.9, 0.9);   /* its underside, grey stone: blued, as the light from under is the grass's and turned a grey slab olive */
    M.ink(R.pick(STONE), SURF.block, 0.1);
    for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; if (k < (t.land ? 4 : 2)) continue; M.quad(bot[k], top[k], top[k2], bot[k2], 0.7, 0.85, 0.85, 0.7); }
    if (t.last) { const [x, z] = towerAt(t.a + 0.55, 1.75, P); chest = { id: P.id, x, z, yaw: Math.atan2(-(P.x - x), -(P.z - z)), reach: P.reach }; }
  }
  /* the sockets: where the stair's other treads were, a dark notch in the wall's inside, three between each pair */
  M.ink(DARK, SURF.plain, 0.05);
  for (let i = 0; i < P.n * 4; i++) {
    if (i % 4 === 0) continue;
    const a = P.a0 + (i / 4) * (Math.PI * 2) / P.per, y = P.sill + (i / 4) * P.rise - 0.16, ri = innerAt(y, P) - 0.02, [x, z] = towerAt(a, ri, P);
    M.at(x, base + y, z, -a + Math.PI / 2).box(0, 0, 0, 0.32, 0.09, 0.02, 0, 1);
  }

  /* ---- outside: a heap of fallen masonry under the door, dressed blocks tumbled one on another, each a step up to the
     sill; rubble round the foot; ivy up the shaded side */
  const heap = [];
  { const gr = outerAt(0, P) + 0.6, [gx, gz] = towerAt(P.a0, gr + 1.4, P), gd = H(gx, gz), rise = base + P.sill - gd, n = Math.max(2, Math.ceil(rise / 1.05));
    for (let k = n - 1; k >= 1; k--) {
      const tp = gd + rise * k / n, r = gr + (n - 1 - k) * 1.25 + 0.55, a = P.a0 + (k % 2 ? 0.05 : -0.06), [x, z] = towerAt(a, r, P), g0 = H(x, z), yaw = -a + Math.PI / 2 + (k % 2 ? 0.12 : -0.1);
      M.ink(R.pick(STONE), SURF.block, 0.12).at(x, (tp + g0 - 0.3) / 2, z, yaw).box(0, 0, 0, 0.85, (tp - g0 + 0.3) / 2, 0.72, 0, 0.85);
      Z.box(x, z, 0.85, 0.72, yaw, g0 - 1, tp - 0.3); Z.floor(x, z, 0.85, 0.72, yaw, tp); heap.push({ x, z, y: tp });
    }
  }
  for (let i = 0; i < 40; i++) {
    const a = R.range(0, Math.PI * 2); if (Math.abs(Math.atan2(Math.sin(a - P.a0), Math.cos(a - P.a0))) < 0.35) continue;
    const r = outerAt(0, P) + R.range(0.2, 2.2), [x, z] = towerAt(a, r, P), s = R.range(0.12, 0.35);
    M.ink(R.pick(STONE), SURF.block, 0.14).at(x, H(x, z) + s * 0.3, z, R.range(0, 6)).box(0, 0, 0, s * 1.4, s * 0.6, s, R.range(-0.3, 0.3), 0.8);
  }
  for (let i = 0; i < 22; i++) {   /* ivy, thickest low on the north and east, where the wood stands */
    const a = P.a0 + Math.PI * R.range(0.55, 1.25), y0 = R.range(0, 4) + i * 0.35, h = R.range(1.0, 3.0), w = R.range(0.25, 0.7);
    M.ink(R.pick(IVY), SURF.cloth, 0.1); M.m.identity();
    const da = w / outerAt(y0, P), A = W(a - da, outerAt(y0, P) + 0.04, y0), B = W(a + da, outerAt(y0, P) + 0.04, y0), C = W(a + da * 0.6, outerAt(y0 + h, P) + 0.04, y0 + h), D = W(a - da * 0.6, outerAt(y0 + h, P) + 0.04, y0 + h);
    M.quad(A, D, C, B, 0.8, 1, 1, 0.8);
  }
  for (let i = 0; i < 12; i++) {   /* moss on the treads' tops and the sill */
    const t = R.pick(treads), [x, z] = towerAt(t.a + R.range(-0.15, 0.15), innerAt(t.y, P) - R.range(0.3, 0.8), P);
    M.ink(R.pick(MOSS), SURF.block, 0.12).at(x, base + t.y + 0.01, z, R.range(0, 6)).box(0, 0, 0, R.range(0.12, 0.3), 0.012, R.range(0.1, 0.2), 0, 1);
  }

  /* ---- the cap that fell: a cone of stone lying on its side in the grass up the slope, broken off at its foot, with a
     few of its blocks thrown beside it; and a beam of the old floors, black with age, half in the grass */
  { const [cx, cz] = towerAt(P.cap.a, P.cap.r, P), ax = Math.cos(P.cap.a + 1.9), az = Math.sin(P.cap.a + 1.9), g = H(cx, cz), rc = 2.6, hc = 5.2;
    const fall = Math.atan2(H(cx + ax * 2, cz + az * 2) - H(cx - ax * 2, cz - az * 2), 4);
    const dir = new THREE.Vector3(ax * Math.cos(fall), Math.sin(fall), az * Math.cos(fall)).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const foot0 = new THREE.Vector3(cx - ax * hc * 0.4, g + rc * 0.82, cz - az * hc * 0.4);
    M.ink(R.pick(STONE), SURF.stone, 0.1); M.m.compose(foot0, q, new THREE.Vector3(1, 1, 1)); M.drum(0, 0, 0, rc, 0.12, hc, 14, true, 0.85);
    M.ink(DARK, SURF.plain, 0.03); M.drum(0, -0.01, 0, rc - 0.7, rc - 0.7, 0.02, 14, true, 1);   /* its hollow, seen at the broken foot */
    for (let k = 0; k < 4; k++) { const s = k / 3, x = foot0.x + dir.x * hc * s * 0.85, z = foot0.z + dir.z * hc * s * 0.85, r = rc * (1 - s * 0.85) * 1.05; Z.circle(x, z, r, g - 1, g + r * 1.75); }
    /* and stood on along its top, so one who jumps onto it is held there and not pushed off */
    for (let k = 0; k < 4; k++) { const s0 = k / 4, s1 = (k + 1) / 4, sm = (s0 + s1) / 2, rr = rc * (1 - sm * (1 - 0.12 / rc)), x = foot0.x + dir.x * hc * sm, z = foot0.z + dir.z * hc * sm, y = foot0.y + dir.y * hc * sm + rr * 0.92;
      Z.floor(x, z, hc / 8 + 0.05, Math.max(0.3, rr * 0.55), -Math.atan2(az, ax), y); }
    for (const [u, v, s] of [[-1.6, 2.4, 0.4], [0.8, -2.9, 0.33], [2.2, 3.2, 0.28], [-2.8, -1.4, 0.36]]) {
      const x = cx + ax * u - az * v, z = cz + az * u + ax * v; M.ink(R.pick(STONE), SURF.block, 0.12).at(x, H(x, z) + s * 0.6, z, R.range(0, 6)).box(0, 0, 0, s * 1.5, s * 0.8, s, R.range(-0.3, 0.3), 0.8); Z.circle(x, z, s * 1.3, H(x, z) - 1, H(x, z) + s * 1.4);
    }
    { const [bx, bz] = towerAt(P.cap.a - 0.9, 7.5, P), yaw = R.range(0, 6); M.ink(WOOD, SURF.wood, 0.1).at(bx, H(bx, bz) + 0.08, bz, yaw).box(0, 0, 0, 2.2, 0.14, 0.16, 0, 0.9); }
  }

  const mesh = M.mesh('roundtower'); scene.add(mesh);
  return { mesh, chest, base, heap };   /* (`heap`: the blocks under the door, highest first, each a step up; for a check) */
}
