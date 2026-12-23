// The wreck off the river's mouth (Session 3383; backlog 1.14, "a wreck on the river", and its "Something for the powers
// to do"): a river barge driven up on a ledge of rock where An Dearg meets the bay, north of the channel, its bow in the
// air and its stern under. It lies in water too deep to wade, so it is swum to, and boarded where the deck runs down
// into the water astern; or a great jump or a glide comes down on it. A chest stands in its open hold. Its mast has
// broken off above the top (the platform at its head), and a box up there is reached by the great jump or the glide
// alone: nothing climbs the mast. Everything here is in the hull's own frame (x across, y up from the keel, z along,
// the bow at -z, as a boat's is in world/hamlet.js) and turned into the world by `at`: turned by `yaw` as a body is,
// then pitched bow up and heeled. Where it lies, its size and what its chests hold are first guesses.
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { rng } from '../core/util.js';

export const WRECK = {
  x: 367, z: 284.5, yaw: 1.2, pitch: 0.19, heel: -0.122,   /* the +x side, which looks north to the bank, is the low one */
  deck: 1.1,                                               /* the deck amidships, over the water */
  len: 22, beam: 6.2, depth: 2.5, stern: 0.9,              /* the hull is cut off square at `stern` of its half length */
  hold: { z0: -7.6, z1: -3.2, hx: 1.5, deep: 1.3 },
  mast: { z: -1.4, top: 11, half: 1.4 },                   /* the top: `top` over the deck, `half` its half width */
  ramp: 3.6,                                               /* how far the broken deck runs on astern, under the water */
  /* the bank to see it from (the jump-in `wreck`): level grass on the bay's north shore */
  bank: { x: 354, z: 265 },
  chest: { id: 'wreck', loot: [['hide_gauntlets', 1], ['draught', 2]], gold: 60 },
  box: { id: 'wreck-top', small: true, loot: [['kettle_hat', 1]], gold: 25 },
};
const W = WRECK, Z = Zones.vale, HL = W.len / 2, HB = W.beam / 2, D = W.depth;
const ch = Math.cos(W.heel), sh = Math.sin(W.heel), cp = Math.cos(W.pitch), sp = Math.sin(W.pitch), cy = Math.cos(W.yaw), sy = Math.sin(W.yaw);
const OY = W.deck - D * ch * cp;
/* a point of the hull's frame in the world */
export function wreckAt([x, y, z]) {
  const x1 = x * ch - y * sh, y1 = x * sh + y * ch, y2 = y1 * cp - z * sp, z2 = y1 * sp + z * cp;
  return [W.x + x1 * cy + z2 * sy, OY + y2, W.z - x1 * sy + z2 * cy];
}
const at = wreckAt;
/* the world's height, over a place in the world, of the hull's own level `Y` (its deck is the level `depth`) */
const UP = [-sh * cy + ch * sp * sy, ch * cp, sh * sy + ch * sp * cy];
const level = (Y) => { const q = at([0, Y, 0]); return (x, z) => q[1] - (UP[0] * (x - q[0]) + UP[2] * (z - q[2])) / UP[1]; };
const deckY = (x, z) => at([x, D, z])[1];
/* half the hull's width at t (-1 the stem, 1 where the sternpost stood), and how far its bottom has risen there */
const hb = (t) => HB * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 4)), 0.42);
const rake = (t) => { const a = Math.max(0, (Math.abs(t) - 0.5) / 0.5); return D * (t < 0 ? 0.85 : 0.5) * a * a; };

const WOOD = 0x6b5640, WOOD2 = 0x5e4a38, WOODD = 0x3e2c1e, TAR = 0x2a231c, WEED = 0x232c25, PAINT = 0x6a4034, ROPE = 0x8a7a58, RAG = 0xa89c80, IRON = 0x2c2c30;
const DECK = [0x8a7a62, 0x7d6e58, 0x93826a, 0x74664f, 0x85745c];

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
/* does a face a, b, c, d (in the hull's frame) look away from `ref` as its corners come? */
const outward = (a, b, c, d, ref) => dot(cross(sub(c, a), sub(d, b)), sub(mid(a, c), ref)) > 0;
/* a face in the hull's frame, its front the side away from `ref` (or toward it, `inward`) */
function Q(M, a, b, c, d, ref, inward = false, k = 1) {
  if (outward(a, b, c, d, ref) !== inward) M.quad(at(a), at(b), at(c), at(d), k, k, k, k); else M.quad(at(d), at(c), at(b), at(a), k, k, k, k);
}
function T3(M, a, b, c, ref, k = 1) {
  if (dot(cross(sub(b, a), sub(c, a)), sub(a, ref)) > 0) M.tri(at(a), at(b), at(c), k, k, k); else M.tri(at(c), at(b), at(a), k, k, k);
}
/* a box in the hull's frame, by its middle and half sizes */
function slab(M, cx, cy0, cz, hx, hy, hz, k = 1) {
  const v = []; for (const sz of [-1, 1]) for (const s of [-1, 1]) for (const t of [-1, 1]) v.push([cx + s * hx, cy0 + t * hy, cz + sz * hz]);
  const c = [cx, cy0, cz], f = (i, j, m, n, kk) => Q(M, v[i], v[j], v[m], v[n], c, false, kk);
  f(0, 1, 3, 2, k * 0.85); f(4, 5, 7, 6, k * 0.85); f(0, 1, 5, 4, k * 0.8); f(2, 3, 7, 6, k * 0.8); f(1, 3, 7, 5, k); f(0, 2, 6, 4, k * 0.6);
}
/* a round timber or a rope from a to b in the hull's frame, r0 thick at a and r1 at b */
function tube(M, a, b, r0, r1, seg = 6, cap = false) {
  const d = sub(b, a), l = Math.hypot(...d) || 1, e = d.map((q) => q / l);
  let u = Math.abs(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; const v0 = cross(e, u), vl = Math.hypot(...v0), v = v0.map((q) => q / vl); u = cross(v, e);
  const ring = (p, r, i) => { const th = (i / seg) * Math.PI * 2, c = Math.cos(th) * r, s = Math.sin(th) * r; return [p[0] + u[0] * c + v[0] * s, p[1] + u[1] * c + v[1] * s, p[2] + u[2] * c + v[2] * s]; };
  const m = mid(a, b);
  for (let i = 0; i < seg; i++) {
    Q(M, ring(a, r0, i), ring(a, r0, i + 1), ring(b, r1, i + 1), ring(b, r1, i), m);
    if (cap) { T3(M, ring(b, r1, i), ring(b, r1, i + 1), b, m); T3(M, ring(a, r0, i), ring(a, r0, i + 1), a, m, 0.7); }
  }
}
/* a floor on the hull's level `Y`, about (cx, cz) of its frame */
function floor(cx, cz, hx, hz, Y, high = false) {
  const [wx, , wz] = at([cx, Y, cz]), f = level(Y);
  return Z.floor(wx, wz, hx, hz, W.yaw, (lx, lz) => f(wx + lx * cy + lz * sy, wz - lx * sy + lz * cy), high);
}

/* The deck as it is stood on: rectangles along the hull, each as wide as the hull is at its narrower end ([z0, z1, half
   width]); the last is the broken deck astern, under the water. Under each the hull is solid, in cells small enough that
   a cell's top (the lowest of its deck) is never over the feet of one who stands on it, and never so far under the
   water that a swimmer passes over it and in under the deck. Where the deck is far enough under to be swum onto, it
   has no cell under it: that is the way aboard */
function deckRects() {
  const H = W.hold, zs = [-10.7, -9.9, -9, H.z0, H.z1, 5, 7, 8.5, W.stern * HL], out = [];
  for (let i = 0; i + 1 < zs.length; i++) out.push([zs[i], zs[i + 1], Math.min(hb(zs[i] / HL), hb(zs[i + 1] / HL)) - 0.05]);
  return out;
}
function solids() {
  const H = W.hold, CELL = 0.9, AWASH = -0.62, rects = deckRects(), aft = rects[rects.length - 1];
  const strip = (z0, z1, x0, x1) => {
    floor((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, D);
    const nz = Math.ceil((z1 - z0) / CELL), nx = Math.ceil((x1 - x0) / CELL), dz = (z1 - z0) / nz, dx = (x1 - x0) / nx;
    for (let i = 0; i < nz; i++) for (let j = 0; j < nx; j++) {
      const xa = x0 + j * dx, za = z0 + i * dz, ys = [deckY(xa, za), deckY(xa + dx, za), deckY(xa, za + dz), deckY(xa + dx, za + dz)];
      if (Math.max(...ys) <= AWASH) continue;
      const [wx, , wz] = at([xa + dx / 2, D, za + dz / 2]); Z.box(wx, wz, dx / 2, dz / 2, W.yaw, -14, Math.min(...ys));
    }
  };
  for (const [z0, z1, hx] of rects) { if (z0 === H.z0) { strip(z0, z1, H.hx, hx); strip(z0, z1, -hx, -H.hx); } else strip(z0, z1, -hx, hx); }
  floor(0, aft[1] + W.ramp / 2, aft[2], W.ramp / 2, D);
  /* the hold: its floor, and three crates against its after end, a stair of them up to the deck (each a step a body
     takes; the taller two are solid to one who is not yet on the one before) */
  const Y = D - H.deep; floor(0, (H.z0 + H.z1) / 2, H.hx, (H.z1 - H.z0) / 2, Y);
  STEPS.forEach(([x, h], i) => {
    floor(x, H.z1 - STEP.hz, STEP.hx, STEP.hz, Y + h);
    if (i) { const [wx, wy, wz] = at([x, Y + h, H.z1 - STEP.hz]); Z.box(wx, wz, STEP.hx, STEP.hz, W.yaw, wy - h - 0.4, wy - 0.12); }
  });
}
const STEP = { hx: 0.45, hz: 0.5 }, STEPS = [[0.95, 0.33], [0, 0.66], [-0.95, 0.99]];

/* a rock: a twice-cut icosahedron stretched and broken, as the vale's boulders are (world/build.js), wet and dark to
   a hand over the water. In the world's frame */
const ICO = (() => { const g = new THREE.IcosahedronGeometry(1, 1), a = g.attributes.position.array, v = []; for (let i = 0; i < a.length; i += 3) v.push([a[i], a[i + 1], a[i + 2]]); g.dispose(); return v; })();
function rock(M, R, cx, cy0, cz, hx, hy, hz, col) {
  const p = [R.range(0, 6.28), R.range(0, 6.28), R.range(0, 6.28)], yaw = R.range(0, 6.28), c = Math.cos(yaw), s = Math.sin(yaw);
  const P = ([x, y, z]) => {
    const k = 1 + 0.16 * Math.sin(x * 3.1 + p[0]) * Math.sin(y * 2.7 + p[1]) + 0.12 * Math.sin(z * 3.7 + p[2] + x * 1.3) + 0.06 * Math.sin((x + y + z) * 6.1 + p[0]);
    const lx = x * hx * k, lz = z * hz * k; return [cx + lx * c + lz * s, cy0 + y * hy * k, cz - lx * s + lz * c];
  };
  const wet = (q) => 0.45 + 0.55 * Math.min(1, Math.max(0, (q[1] - 0.05) / 0.35));
  M.ink(col, SURF.plaster, 0.14);
  for (let i = 0; i < ICO.length; i += 3) { const a = P(ICO[i]), b = P(ICO[i + 1]), d = P(ICO[i + 2]); M.tri(a, b, d, wet(a), wet(b), wet(d)); }
}
/* the ledge it struck: [x, z in the hull's frame, top over the water, half sizes across, up and along]. Those under the
   bow break the water and are seen; those under its middle and stern are what it lies on, and are not */
const ROCKS = [
  [0.2, -7.4, 0.5, 2.7, 2.0, 2.2], [0.3, -9.5, 1.3, 1.7, 2.2, 1.5], [3.9, -9.4, 1.25, 1.5, 2.0, 1.3], [-1.3, -12.6, 0.85, 1.3, 1.8, 1.1], [-3.7, -6.2, 0.7, 1.2, 1.8, 1.5],
  [2.6, -12.9, 0.4, 0.8, 1.2, 0.7], [5.4, -6.6, 0.5, 0.9, 1.4, 0.8], [-4.6, -10.4, 0.35, 0.7, 1.2, 0.9],
  [0.5, -2, -1.15, 3.1, 2.2, 3.6], [-0.2, 4.2, -2.0, 2.9, 2.4, 3.2],
];

function hull(M, R) {
  const n = 26, t1 = W.stern, col = new THREE.Color(), weed = new THREE.Color(WEED);
  /* a strake's colour at a corner: its own above, and the river's weed from the water's line down */
  const tint = (hex, p, j) => { const y = at(p)[1], k = Math.min(1, Math.max(0, (0.5 - y) / 0.55)); col.set(hex).multiplyScalar(j).lerp(weed, k); return [col.r, col.g, col.b]; };
  const sec = (t, s) => { const b = hb(t), k = rake(t), z = t * HL; return [[s * b, D, z], [s * b * 0.985, k + (D - k) * 0.72, z], [s * b * 0.96, k + (D - k) * 0.42, z], [s * b * 0.86, k + (D - k) * 0.16, z], [s * b * 0.6, k + (D - k) * 0.02, z], [0, k, z]]; };
  const cols = [PAINT, WOOD, WOOD2, TAR, TAR];
  M.ink(WOOD, SURF.wood, 0);
  for (let i = 0; i < n; i++) {
    const ta = -1 + (1 + t1) * i / n, tb = -1 + (1 + t1) * (i + 1) / n, ref = [0, D * 0.6, (ta + tb) / 2 * HL];
    for (const s of [-1, 1]) {
      const A = sec(ta, s), B = sec(tb, s);
      for (let j = 0; j < 5; j++) {
        const q = [A[j], B[j], B[j + 1], A[j + 1]], jit = 1 - 0.16 * R(), c = q.map((p) => tint(cols[j], p, jit));
        if (outward(...q, ref)) M.quadRGB(at(q[0]), at(q[1]), at(q[2]), at(q[3]), c[0], c[1], c[2], c[3]); else M.quadRGB(at(q[3]), at(q[2]), at(q[1]), at(q[0]), c[3], c[2], c[1], c[0]);
      }
    }
  }
  /* the stern, where it broke off: closed with what planks are left */
  { const A = sec(t1, -1), B = sec(t1, 1), ref = [0, D * 0.5, t1 * HL - 2]; M.ink(WOODD, SURF.wood, 0.12); for (let j = 0; j < 5; j++) Q(M, A[j], B[j], B[j + 1], A[j + 1], ref, false, 0.8); }
  /* the stem: a post up past the rail */
  M.ink(WOODD, SURF.wood, 0.08); slab(M, 0, D + 0.1, -HL + 0.05, 0.11, 0.85, 0.13);
  /* the rail: a low bulwark along each side where the deck is out of the water, gone in places */
  for (let i = 0; i < n; i++) {
    const ta = -1 + (1 + t1) * i / n, tb = -1 + (1 + t1) * (i + 1) / n;
    for (const s of [-1, 1]) {
      const a = [s * hb(ta), D, ta * HL], b = [s * hb(tb), D, tb * HL], gone = R() < (s > 0 ? 0.3 : 0.14);
      if (gone || Math.min(at(a)[1], at(b)[1]) < 0.12 || hb(ta) < 0.5) continue;
      const h = 0.34 + 0.2 * Math.pow(Math.abs(ta), 4), in0 = (p) => [p[0] - s * 0.14, p[1], p[2]], up = (p) => [p[0], p[1] + h, p[2]], ref = [0, D + h / 2, (ta + tb) / 2 * HL];
      M.ink(R.pick([WOOD, WOOD2, PAINT]), SURF.wood, 0.1);
      Q(M, a, b, up(b), up(a), ref); Q(M, in0(a), in0(b), up(in0(b)), up(in0(a)), ref, true, 0.75);
      Q(M, up(a), up(b), up(in0(b)), up(in0(a)), [ref[0], D - 3, ref[2]], false);
      Q(M, a, in0(a), up(in0(a)), up(a), mid(a, b)); Q(M, b, in0(b), up(in0(b)), up(b), mid(a, b));
    }
  }
}

function decks(M, R) {
  const H = W.hold, rects = deckRects(), endZ = W.stern * HL, below = [0, -20, 0];
  /* the deck's boards, each its own length and shade, running out ragged past the broken stern; none over the hatch */
  const w = 0.37;
  for (let x = -HB + 0.12; x < HB - 0.1; x += w) {
    const xm = x + w / 2, xa = Math.max(Math.abs(x), Math.abs(x + w));
    /* how far forward and aft a board at this x runs before it meets the hull's side */
    let zf = -HL; while (zf < 0 && hb(zf / HL) < xa + 0.08) zf += 0.1;
    let zb = endZ; while (zb > 0 && hb(zb / HL) < xa + 0.08) zb -= 0.1;
    if (zb >= endZ - 0.11) zb = endZ + R.range(0.4, W.ramp);
    for (let z = zf; z < zb - 0.05;) {
      let z2 = Math.min(zb, z + R.range(2.2, 4.6));
      const inHatch = Math.abs(xm) < H.hx + 0.05;
      if (inHatch && z < H.z0 && z2 > H.z0) z2 = H.z0;
      if (inHatch && z >= H.z0 - 0.01 && z < H.z1) { z = H.z1; continue; }
      M.ink(R.pick(DECK), SURF.wood, 0.1);
      Q(M, [x + 0.01, D, z + 0.012], [x + w - 0.01, D, z + 0.012], [x + w - 0.01, D, z2 - 0.012], [x + 0.01, D, z2 - 0.012], below);
      z = z2;
    }
  }
  /* under the boards, the dark of the hull, so that a seam is a seam */
  M.ink(0x15110d, SURF.plain, 0.02);
  for (const [z0, z1, hx] of rects) {
    const f = (x0, x1) => Q(M, [x0, D - 0.03, z0], [x1, D - 0.03, z0], [x1, D - 0.03, z1], [x0, D - 0.03, z1], below);
    if (z0 === H.z0) { f(H.hx, hx + 0.05); f(-hx - 0.05, -H.hx); } else f(-hx - 0.05, hx + 0.05);
  }
  /* the hold: its sides, its floor of boards, and a coaming round the hatch */
  const Y = D - H.deep, mz = (H.z0 + H.z1) / 2, c = [0, Y + 0.5, mz];
  M.ink(WOODD, SURF.wood, 0.1);
  for (const s of [-1, 1]) Q(M, [s * H.hx, Y, H.z0], [s * H.hx, Y, H.z1], [s * H.hx, D, H.z1], [s * H.hx, D, H.z0], c, true, 0.7);
  for (const z of [H.z0, H.z1]) Q(M, [-H.hx, Y, z], [H.hx, Y, z], [H.hx, D, z], [-H.hx, D, z], c, true, 0.62);
  for (let x = -H.hx; x < H.hx - 0.01; x += 0.375) { M.ink(R.pick([0x5c4c3a, 0x534434, 0x64533f]), SURF.wood, 0.1); Q(M, [x + 0.01, Y, H.z0], [x + 0.365, Y, H.z0], [x + 0.365, Y, H.z1], [x + 0.01, Y, H.z1], below, false, 0.85); }
  M.ink(0x15110d, SURF.plain, 0.02); Q(M, [-H.hx, Y - 0.03, H.z0], [H.hx, Y - 0.03, H.z0], [H.hx, Y - 0.03, H.z1], [-H.hx, Y - 0.03, H.z1], below);
  M.ink(WOOD2, SURF.wood, 0.08);
  for (const s of [-1, 1]) slab(M, s * (H.hx + 0.07), D + 0.08, mz, 0.07, 0.09, (H.z1 - H.z0) / 2 + 0.14);
  for (const z of [H.z0 - 0.07, H.z1 + 0.07]) slab(M, 0, D + 0.08, z, H.hx, 0.09, 0.07);
  /* the crates that are its stair, each with a lid of darker board, and two casks forward, one on its side */
  STEPS.forEach(([x, h]) => {
    M.ink(R.pick([0x6a4a2e, 0x735234, 0x624428]), SURF.wood, 0.1); slab(M, x, Y + h / 2 - 0.015, H.z1 - STEP.hz, STEP.hx - 0.02, h / 2 - 0.015, STEP.hz - 0.02);
    M.ink(WOODD, SURF.wood, 0.08); slab(M, x, Y + h - 0.015, H.z1 - STEP.hz, STEP.hx, 0.015, STEP.hz);
  });
  const cask = (x, z) => { M.ink(0x6a4a2e, SURF.wood, 0.1); tube(M, [x, Y, z], [x, Y + 0.45, z], 0.3, 0.37, 9); tube(M, [x, Y + 0.45, z], [x, Y + 0.9, z], 0.37, 0.3, 9, true);
    M.ink(IRON, SURF.plain, 0.04); tube(M, [x, Y + 0.2, z], [x, Y + 0.26, z], 0.345, 0.352, 9); tube(M, [x, Y + 0.64, z], [x, Y + 0.7, z], 0.352, 0.345, 9);
    const [wx, wy, wz] = at([x, Y, z]); Z.circle(wx, wz, 0.4, wy - 0.3, wy + 0.95); };
  cask(1.05, H.z0 + 0.5); cask(1.0, H.z0 + 1.35);
  M.ink(0x6a4a2e, SURF.wood, 0.1); tube(M, [0.1, Y + 0.33, H.z0 + 2.4], [0.95, Y + 0.33, H.z0 + 2.55], 0.3, 0.36, 9, true); tube(M, [0.95, Y + 0.33, H.z0 + 2.55], [1.4, Y + 0.33, H.z0 + 2.63], 0.36, 0.31, 9, true);
  { const [wx, wy, wz] = at([0.75, Y, H.z0 + 2.5]); Z.box(wx, wz, 0.7, 0.36, W.yaw, wy - 0.3, wy + 0.7); }
}

function rig(M, R) {
  const m = W.mast, mz = m.z, top = D + m.top, c = [0, top, mz];
  /* the mast, from the deck to the top, and what is left of it above: a stump, split */
  M.ink(0x5a4632, SURF.wood, 0.06); tube(M, [0, D - 0.3, mz], [0, top, mz], 0.25, 0.18, 9);
  tube(M, [0, top, mz], [0, top + 0.8, mz], 0.18, 0.165, 9);
  M.ink(0x8a7250, SURF.wood, 0.1);
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, b = (i + 1) / 5 * 6.283, r = 0.165, y = top + 0.8; T3(M, [Math.cos(a) * r, y, mz + Math.sin(a) * r], [Math.cos(b) * r, y, mz + Math.sin(b) * r], [Math.cos((a + b) / 2) * r * 0.5, y + R.range(0.25, 0.75), mz + Math.sin((a + b) / 2) * r * 0.5], [0, y, mz]); }
  M.ink(IRON, SURF.plain, 0.04); for (const y of [D + 0.5, D + 4, top - 0.5]) { const r = 0.25 - 0.07 * (y - D) / m.top + 0.012; tube(M, [0, y, mz], [0, y + 0.09, mz], r, r, 9); }
  /* it leans with the hull, so what stops a body is a stack of rounds, each where the mast is at its height */
  for (let i = 0; i < 9; i++) { const y0 = D - 0.3 + (m.top + 1.4) * i / 9, y1 = D - 0.3 + (m.top + 1.4) * (i + 1) / 9, a = at([0, y0, mz]), b = at([0, y1, mz]); Z.circle((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, 0.42, a[1], b[1]); }
  /* the top: boards across two trees, on the hull's own slant */
  for (const s of [-1, 1]) { M.ink(WOODD, SURF.wood, 0.08); slab(M, s * 0.55, top - 0.2, mz, 0.09, 0.12, m.half + 0.12); slab(M, 0, top - 0.42, mz + s * 0.5, m.half * 0.8, 0.1, 0.08); }
  for (let x = -m.half; x < m.half - 0.01; x += 0.4) { M.ink(R.pick(DECK), SURF.wood, 0.1); slab(M, x + 0.2, top - 0.04, mz, 0.19, 0.04, m.half); }
  floor(0, mz, m.half, m.half, top, true);
  /* the yard, hanging aslant by its sling, with what is left of the sail on it */
  const ya = [-3.3, top - 1.7, mz - 0.32], yb = [3.3, top - 4.5, mz - 0.32], yp = (k) => [ya[0] + (yb[0] - ya[0]) * k, ya[1] + (yb[1] - ya[1]) * k, ya[2]];
  M.ink(WOODD, SURF.wood, 0.08); tube(M, ya, yb, 0.1, 0.1, 6, true);
  M.ink(RAG, SURF.cloth, 0.1);
  const hang = (k0, k1, d0, d1, w) => { const a = yp(k0), b = yp(k1); M.cloth(at(a), at(b), at([b[0] - 0.25, b[1] - d1, b[2] + 0.25]), at([a[0] + 0.2, a[1] - d0, a[2] + 0.3]), w); };
  hang(0.52, 0.95, 3.6, 2.2, 0.8); hang(0.08, 0.3, 1.5, 2.3, 0.6); hang(0.3, 0.46, 0.5, 0.35, 0.3);
  /* the standing rigging: a stay to the stem, two shrouds a side to the rail (one has parted, and hangs), the yard's sling */
  M.ink(ROPE, SURF.plain, 0.06);
  tube(M, [0, top - 0.3, mz - 0.2], [0, D + 0.9, -HL + 0.1], 0.022, 0.022, 3);
  tube(M, [0, top - 0.5, mz - 0.2], yp(0.5), 0.02, 0.02, 3);
  for (const s of [-1, 1]) for (const dz of [1.3, 2.6]) {
    const foot = [s * (hb((mz + dz) / HL) - 0.05), D + 0.3, mz + dz], head = [s * 0.5, top - 0.42, mz + 0.5];
    if (s > 0 && dz > 2) tube(M, head, [s * 1.1, top - 5.5, mz + 1.4], 0.02, 0.02, 3); else tube(M, head, foot, 0.022, 0.022, 3);
  }
  /* forward, a windlass on two bitts; aft, the topmast where it fell across the deck and over the low side; a coil of line */
  M.ink(WOODD, SURF.wood, 0.08); for (const s of [-1, 1]) slab(M, s * 0.75, D + 0.34, -8.75, 0.09, 0.34, 0.11);
  M.ink(WOOD2, SURF.wood, 0.1); tube(M, [-0.66, D + 0.42, -8.75], [0.66, D + 0.42, -8.75], 0.17, 0.17, 8);
  { const [wx, wy, wz] = at([0, D, -8.75]); Z.box(wx, wz, 0.85, 0.2, W.yaw, wy - 0.4, wy + 0.75); }
  M.ink(0x5a4632, SURF.wood, 0.08); tube(M, [-1.9, D + 0.2, 2.2], [3.7, D + 0.42, 8.3], 0.16, 0.11, 7, true);
  M.ink(ROPE, SURF.plain, 0.1); tube(M, [-1.6, D, -1.9], [-1.6, D + 0.13, -1.9], 0.4, 0.36, 10, true);
}

/* something level for a chest to stand on, on a deck that is not: a round of old line, its top `r` across at the
   height of the highest deck under it. Gives that height */
function bed(M, x, z, Y, r) {
  let y = -1e9; for (const [dx, dz] of [[-r, -r], [r, -r], [-r, r], [r, r]]) y = Math.max(y, at([x + dx, Y, z + dz])[1]);
  const [wx, , wz] = at([x, Y, z]); y += 0.03;
  M.at(wx, 0, wz).ink(0x6e6248, SURF.plain, 0.12).drum(0, y - 0.3, 0, r * 1.25, r * 1.2, 0.3, 12, true); M.at(0, 0, 0);
  return [wx, y, wz];
}

/* the wreck, into the vale's group; its two chests are added to `out.chests` (world/build.js) */
export function buildWreck(g, out) {
  const M = new Mesher(3383), R = rng('wreck'), H = W.hold; M.at(0, 0, 0);
  solids(); hull(M, R); decks(M, R); rig(M, R);
  const greys = [0x7a7468, 0x6f6a5f, 0x837c6e];
  for (const [lx, lz, top, hx, hy, hz] of ROCKS) {
    const [wx, , wz] = at([lx, 0, lz]); rock(M, R, wx, top - hy, wz, hx, hy, hz, R.pick(greys));
    if (top > -0.9) Z.circle(wx, wz, Math.min(hx, hz) * 0.85, -14, top - 0.1);
  }
  /* the chest in the hold, forward, its front to the stair; and the box at the masthead, in a corner of the top */
  { const [x, y, z] = bed(M, -0.45, H.z0 + 0.75, D - H.deep, 0.62); Z.floor(x, z, 0.6, 0.6, W.yaw, y);
    out.chests.push({ ...W.chest, loot: W.chest.loot.map((q) => [...q]), x, z, yaw: W.yaw + Math.PI }); }
  { const m = W.mast, [x, y, z] = bed(M, 0.78, m.z - 0.78, D + m.top, 0.4);
    out.chests.push({ ...W.box, loot: W.box.loot.map((q) => [...q]), x, z, yaw: W.yaw + Math.PI * 0.75, up: y - Z.groundAt(x, z, 1e9) }); }
  g.add(M.mesh('wreck'));
}
