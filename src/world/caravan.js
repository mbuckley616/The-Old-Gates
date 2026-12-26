/* global THREE */
// The broken caravan (Session 3690; backlog 1.14, "a land worth leaving the road for"): on a level shelf of grass 25 m
// below the west road's last stretch, where nothing to find or fight stood within 160 m. A merchants' train that pulled
// off the road to camp for the night, its wagons drawn round a fire as such trains camp, and was set on and left: a
// covered house wagon with a wooden roof, a cart thrown over on its side with its upper wheel lying flat over it, a tall
// wain still loaded with bales of wool lashed under ropes, and a fourth wagon burnt to its frame; the fire dead in its
// ring of stones, a lean-to tent fallen in, crates broken open, casks and sacks spilled, arrows in the planks. It is
// unlike the places before it: no stone and no ruin, but timber and canvas, low and spread out, and the way up is a run
// of short hops from one thing to the next. A crate by the cart, the cart's upper side, a stack of two crates, the house
// wagon's roof, and over a gap the top of the wool, where someone left a chest. Everything is built ON the land as it is:
// no height of the vale changes. Every size, colour and place is a first guess.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { rng } from '../core/util.js';

/* In world coordinates, laid out square to the world: `x`, `z` the dead fire's middle. Each thing is [dx, dz, yaw] from
   it (yaw as `Mesher.at`'s: a thing's own x along its length). `house`: the covered house wagon, `hx`, `hz` half its
   body's length and width, its floor `floor` over the ground, its walls to `wall`, its roof's ridge at `ridge`.
   `cart`: the cart on its side, `hx` half its bed's length, `side` how high its upper side lies (the bed's width).
   `crate`: the crate one first climbs, `hs` half its size. `stack`: the two crates stacked, `hs` half the size of each.
   `wain`: the wool wain, its bed at `bed`, its load half `lx`, `lz` and topped at `top`. `burnt`, `tent`: the burnt
   wagon and the fallen tent. `from`: where the jump-in stands on the road's edge. Heights are over the ground at each
   thing's own middle */
export const CARAVAN = {
  id: 'caravan', reach: 1,
  x: -778, z: 68,
  house: { at: [-0.2, -3.4, 0.02], hx: 2.3, hz: 1.1, floor: 1.05, wall: 2.7, ridge: 3.12 },
  cart: { at: [-6.0, -1.0, 0.05], hx: 1.3, side: 1.42 },
  crate: { at: [-8.1, -1.5, 0.3], hs: 0.42 },
  stack: { at: [-3.45, -2.2, -0.12], hs: 0.58 },
  wain: { at: [4.7, -1.5, -0.5], hx: 2.2, hz: 1.0, bed: 1.1, lx: 1.55, lz: 0.95, top: 3.95 },
  burnt: { at: [1.8, 6.2, 0.35] },
  tent: { at: [-5.2, 5.0, -0.25] },
  fire: [0, 1.4],
  from: [-3, -24],
  chest: 0.75,   /* how far along the load from its middle, towards its far end, the chest stands */
};
const P0 = CARAVAN;
/* a point dx, dz from the fire; and a point lx, lz in the frame of a thing placed at [dx, dz, yaw] */
export const caravanAt = (dx, dz, P = P0) => [P.x + dx, P.z + dz];
export const thingAt = (at, lx, lz, P = P0) => { const c = Math.cos(at[2]), s = Math.sin(at[2]); return [P.x + at[0] + lx * c + lz * s, P.z + at[1] - lx * s + lz * c]; };
/* the ground a thing stands on: the land at its middle */
export const groundOf = (at, P = P0) => Land.heightAt(P.x + at[0], P.z + at[1]);

/* What the camp does to the vale's paint (world/land.js, `valePaint`): no tree or strewn rock in it or round it, the grass
   worn about the fire, and the wagons' ruts down from the road. It changes no height */
export function caravanPaint(g, { stroke, disc }, P = P0) {
  disc(P.x - 1, P.z, 17, '#300000', 4);
  /* the grass trodden down and worn through about the fire and among the wagons */
  disc(P.x - 1.5, P.z - 0.5, 9, '#7a0000', 5); disc(P.x, P.z + 1.4, 3.5, '#b00000', 3);
  for (const off of [-1.1, 1.1]) {
    const pts = []; for (const [dx, dz] of [[-14, -27], [-11, -20], [-9, -13], [-8.5, -7], [-7.6, -3]]) { const [x, z] = caravanAt(dx + off, dz, P); pts.push({ x, z }); }
    stroke(pts, 0.5, '#340000', 0.6);
  }
  const pts = []; for (const [dx, dz] of [[-2, -28], [-1.5, -18], [-1, -9], [0, 0]]) { const [x, z] = caravanAt(dx, dz, P); pts.push({ x, z }); }
  stroke(pts, 1.1, '#2c0000', 1);
}

const WOOD = [0x6b5a44, 0x735f47, 0x64533f, 0x7a654b], DARKWOOD = 0x3f342a, PAINT = [0x7a3b2c, 0x6d3527], GREEN = 0x3f5a45,
  CANVAS = [0xa3967a, 0x9a8d72, 0xaa9e83], WOOL = [0xa89f88, 0x9e957d, 0xb0a790], SHEET = [0x6e6650, 0x675f4a], ROPE = 0x9a8158, IRON = 0x34302c,
  CHAR = [0x1d1a17, 0x272320, 0x14120f], ASH = 0x5d5a55, STONE = [0x8a857c, 0x7d786f, 0x958f84], SACK = [0xa08d68, 0x9a8460];

export function buildCaravan(scene, P = P0) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('caravan'), M = new Mesher(3690);
  /* place the mesher at a thing's own frame, its feet on the ground at its middle (or at `y` over that) */
  const put = (at, y = 0) => { const [x, z] = caravanAt(at[0], at[1], P); return M.at(x, groundOf(at, P) + y, z, at[2]); };
  const out = { tops: [] };   /* (`tops`: each thing stood on along the way up, in order, with its height: for a check) */
  const wheel = (lx, ly, lz, r, w = 0.06, burnt = false) => {   /* a wheel in the frame M stands in, its axle across (z): rim, hub */
    M.ink(R.pick(burnt ? CHAR : WOOD), SURF.wood, 0.08).log(lx, ly, lz, r, w, 14, Math.PI / 2);
    M.ink(DARKWOOD, SURF.wood, 0.05).log(lx, ly, lz + Math.sign(lz || 1) * (w + 0.04), r * 0.22, 0.05, 8, Math.PI / 2);
    M.ink(IRON, SURF.plain, 0.03).log(lx, ly, lz, r + 0.025, w * 0.7, 14, Math.PI / 2);
  };
  const crateAt = (at, hs, y = 0, broken = false) => {   /* a crate: planks and two dark battens a side; stood on at its top */
    put(at, y).ink(R.pick(WOOD), SURF.wood, 0.1).box(0, hs, 0, hs, hs, hs, 0, 0.8);
    M.ink(DARKWOOD, SURF.wood, 0.05).box(0, hs, hs + 0.01, hs + 0.01, 0.05, 0.01).box(0, hs, -hs - 0.01, hs + 0.01, 0.05, 0.01).box(hs + 0.01, hs, 0, 0.01, 0.05, hs + 0.01).box(-hs - 0.01, hs, 0, 0.01, 0.05, hs + 0.01);
    if (broken) M.ink(0x15120f, SURF.plain, 0).box(0, hs * 2 + 0.005, 0, hs * 0.7, 0.005, hs * 0.5, 0, 1);   /* its lid stove in */
    const [x, z] = caravanAt(at[0], at[1], P), g = groundOf(at, P) + y;
    Z.box(x, z, hs + 0.02, hs + 0.02, at[2], g - 1, g + hs * 2 - 0.05); Z.floor(x, z, hs + 0.02, hs + 0.02, at[2], g + hs * 2);
    return g + hs * 2;
  };
  const cask = (dx, dz, y = 0, lying = null) => {   /* a cask: standing, or on its side at bearing `lying` */
    const [x, z] = caravanAt(dx, dz, P), g = H(x, z) + y;
    M.ink(R.pick(WOOD), SURF.wood, 0.08);
    if (lying === null) { M.at(x, g, z, 0).drum(0, 0, 0, 0.3, 0.3, 0.8, 10, true, 0.8); M.ink(IRON, SURF.plain, 0.03).drum(0, 0.12, 0, 0.31, 0.31, 0.05, 10, false).drum(0, 0.63, 0, 0.31, 0.31, 0.05, 10, false); Z.circle(x, z, 0.32, g - 1, g + 0.8); }
    else { M.at(x, g + 0.3, z, lying).log(0, 0, 0, 0.3, 0.4, 10, 0); M.ink(IRON, SURF.plain, 0.03).log(0.28, 0, 0, 0.31, 0.03, 10, 0).log(-0.28, 0, 0, 0.31, 0.03, 10, 0); Z.circle(x, z, 0.4, g - 1, g + 0.6); }
  };
  const sack = (dx, dz, yaw) => { const [x, z] = caravanAt(dx, dz, P), g = H(x, z); M.ink(R.pick(SACK), SURF.cloth, 0.1).at(x, g, z, yaw).box(0, 0.16, 0, 0.42, 0.16, 0.26, 0, 0.8).box(0.36, 0.3, 0, 0.1, 0.08, 0.12, 0.2, 0.9); };
  const arrow = (x, y, z, dx, dy, dz) => {   /* an arrow stuck in something, its shaft out along (dx, dy, dz), fletched pale */
    const d = Math.hypot(dx, dy, dz), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / d, dy / d, dz / d));
    M.ink(0x5a4a36, SURF.wood, 0.05); M.m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1)); M.box(0, 0.32, 0, 0.012, 0.32, 0.012, 0, 1);
    M.ink(0xd8d2c4, SURF.cloth, 0.05).box(0, 0.58, 0, 0.035, 0.06, 0.004, 0, 1).box(0, 0.58, 0, 0.004, 0.06, 0.035, 0, 1);
  };

  /* ---- the fire: a ring of stones, the ash, three burnt ends of log, a pot knocked over beside it */
  {
    const [fx, fz] = caravanAt(...P.fire, P), g = H(fx, fz);
    for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2 + R() * 0.2, s = 0.13 + R() * 0.08; M.ink(R.pick(STONE), SURF.block, 0.12).at(fx + Math.cos(a) * 0.78, g + s * 0.4, fz + Math.sin(a) * 0.78, R() * 6).box(0, 0, 0, s * 1.3, s * 0.6, s, 0, 0.8); }
    M.ink(ASH, SURF.plain, 0.1).at(fx, g + 0.015, fz, 0).drum(0, 0, 0, 0.62, 0.62, 0.02, 12, true, 1);
    for (let k = 0; k < 3; k++) M.ink(R.pick(CHAR), SURF.wood, 0.05).at(fx, g + 0.08, fz, k * 2.1 + 0.4).log(0.22, 0, 0, 0.07, 0.32, 6, 0);
    M.ink(IRON, SURF.plain, 0.04).at(fx + 1.15, g + 0.18, fz + 0.4, 0.9).log(0, 0, 0, 0.18, 0.16, 10, 0);
  }

  /* ---- the house wagon: a box body of planks painted red long ago, a door at the back up three steps, a little window a
     side, a curved wooden roof with a lip; four wheels, the shafts down on the grass before it. Stood on along its roof */
  {
    const S = P.house, at = S.at, g = groundOf(at, P), hx = S.hx, hz = S.hz, f = S.floor, w = S.wall;
    put(at).ink(R.pick(PAINT), SURF.wood, 0.1).box(0, (f + w) / 2, 0, hx, (w - f) / 2, hz, 0, 0.85);
    M.ink(DARKWOOD, SURF.wood, 0.06).box(0, f - 0.06, 0, hx + 0.08, 0.07, hz + 0.08);   /* its sole */
    for (const sz of [-1, 1]) {
      for (let k = -2; k <= 2; k++) M.ink(GREEN, SURF.wood, 0.06).box(k * hx * 0.45, (f + w) / 2, sz * (hz + 0.012), 0.04, (w - f) / 2, 0.012);   /* its ribs, once green */
      M.ink(0x1b1d22, SURF.plain, 0.02).box(-0.5, f + 1.0, sz * (hz + 0.02), 0.32, 0.26, 0.01, 0, 1);   /* a window, dark */
      M.ink(GREEN, SURF.wood, 0.05).box(-0.5, f + 1.0, sz * (hz + 0.025), 0.37, 0.31, 0.005, 0, 1);
      wheel(sz < 0 ? -hx + 0.65 : -hx + 0.65, 0.7, sz * (hz + 0.12), 0.7); wheel(hx - 0.7, 0.58, sz * (hz + 0.12), 0.58);
    }
    M.ink(0x1b1d22, SURF.plain, 0.02).box(-hx - 0.012, f + 0.85, 0, 0.01, 0.82, 0.42, 0, 1);   /* the back door, open on the dark */
    M.ink(R.pick(PAINT), SURF.wood, 0.08).at(...(() => { const [x, z] = thingAt(at, -hx - 0.05, 0.48, P); return [x, g + f + 0.85, z]; })(), at[2] + 1.45).box(0.42, 0, 0, 0.42, 0.82, 0.025);   /* the door, hanging open */
    for (let k = 0; k < 3; k++) put(at).ink(R.pick(WOOD), SURF.wood, 0.08).box(-hx - 0.25 - k * 0.24, f - 0.32 - k * 0.32 + 0.05, 0, 0.13, 0.04, 0.4);   /* its steps */
    /* the roof: an arc of planks across the body from wall to ridge, with a lip that stands out over each side and end */
    const n = 8, arc = (t) => { const a = (t - 0.5) * 2.1; return [Math.sin(a) / Math.sin(1.05) * (hz + 0.12), w + (S.ridge - w) * (Math.cos(a) - Math.cos(1.05)) / (1 - Math.cos(1.05))]; };
    M.ink(DARKWOOD, SURF.wood, 0.08);
    for (let k = 0; k < n; k++) {
      const [z0, y0] = arc(k / n), [z1, y1] = arc((k + 1) / n), L = hx + 0.18;
      M.ink(k % 2 ? 0x4a3e32 : DARKWOOD, SURF.wood, 0.08); put(at); M.quad([-L, y0, z0], [-L, y1, z1], [L, y1, z1], [L, y0, z0], 0.85, 1, 1, 0.85);
      M.ink(0x2e2620, SURF.wood, 0.04); M.quad([L, y0 - 0.06, z0], [L, y1 - 0.06, z1], [-L, y1 - 0.06, z1], [-L, y0 - 0.06, z0], 0.6, 0.6, 0.6, 0.6);
    }
    for (const sx of [-1, 1]) { put(at).ink(R.pick(PAINT), SURF.wood, 0.08); const pts = []; for (let k = 0; k <= n; k++) pts.push(arc(k / n)); for (let k = 0; k < n; k++) M.quad([sx * hx, w, pts[k][0] * 0.9], [sx * hx, w, pts[k + 1][0] * 0.9], [sx * hx, pts[k + 1][1], pts[k + 1][0] * 0.9], [sx * hx, pts[k][1], pts[k][0] * 0.9], 0.9, 0.9, 1, 1); }   /* the gable ends, filled */
    for (const sz of [-1, 1]) put(at).ink(DARKWOOD, SURF.wood, 0.05).box(hx + 1.6, 0.12, sz * 0.48, 1.5, 0.05, 0.05, 0.08 * sz, 0.9);   /* the shafts, down in the grass */
    M.ink(IRON, SURF.plain, 0.03).box(-0.6, w + 0.2, 0.25, 0.06, 0.18, 0.06).box(-0.6, w + 0.4, 0.25, 0.08, 0.03, 0.08);   /* a stove pipe */
    const [x, z] = caravanAt(at[0], at[1], P);
    Z.box(x, z, hx + 0.05, hz + 0.12, at[2], g - 1, g + w);
    Z.floor(x, z, hx + 0.12, 0.55, at[2], g + S.ridge - 0.01); Z.floor(x, z, hx + 0.12, hz + 0.1, at[2], g + w + 0.18);
    out.house = { y: g + S.ridge, edge: g + w + 0.18 };
    /* arrows in its north side, the side the road is on */
    for (const [lx, ly] of [[0.6, 1.6], [1.1, 2.1], [-1.4, 1.3], [1.6, 1.25]]) { const [ax, az] = thingAt(at, lx, -hz - 0.01, P); arrow(ax, g + ly, az, -0.25 + R() * 0.2, 0.25, -1); }
  }

  /* ---- the cart on its side: its bed's floor stands up like a wall facing the fire, its lower side board in the grass
     and its upper one lying level 1.4 m up; its axle stands up out of the far side with the upper wheel flat over it */
  {
    const S = P.cart, at = S.at, g = groundOf(at, P), hx = S.hx, sd = S.side;
    put(at).ink(R.pick(WOOD), SURF.wood, 0.1).box(0, sd / 2, -0.03, hx, sd / 2, 0.04, 0, 0.85);   /* the bed's floor, on edge */
    for (const y of [0.03, sd - 0.03]) M.ink(R.pick(WOOD), SURF.wood, 0.1).box(0, y, 0.26, hx, 0.03, 0.27, 0, 0.9);   /* the two side boards, flat */
    for (const sx of [-1, 1]) M.ink(R.pick(WOOD), SURF.wood, 0.1).box(sx * (hx - 0.03), sd / 2, 0.26, 0.03, sd / 2, 0.27, 0, 0.9);   /* its ends */
    M.ink(DARKWOOD, SURF.wood, 0.05).box(0, sd / 2, -0.12, 0.06, sd / 2 + 0.12, 0.06);   /* the axle, upright */
    M.box(0.9, 0.35, -0.12, 0.85, 0.05, 0.05, 0, 0.9).box(1.5, 0.35, -0.3, 0.5, 0.05, 0.05, -0.4, 0.9);   /* the tongue, and its broken end */
    put(at).ink(R.pick(WOOD), SURF.wood, 0.08).drum(0, sd + 0.1, -0.3, 0.62, 0.62, 0.09, 14, true, 0.9);   /* the upper wheel, flat */
    M.ink(DARKWOOD, SURF.wood, 0.05).drum(0, sd + 0.19, -0.3, 0.14, 0.14, 0.05, 8, true, 1); M.ink(IRON, SURF.plain, 0.03).drum(0, sd + 0.09, -0.3, 0.645, 0.645, 0.07, 14, false, 1);
    put(at).ink(R.pick(WOOD), SURF.wood, 0.08).drum(0.25, 0, -0.42, 0.62, 0.62, 0.08, 14, true, 0.85);   /* and the lower, in the grass */
    const [x, z] = thingAt(at, 0, 0.22, P);
    Z.box(x, z, hx + 0.02, 0.32, at[2], g - 1, g + sd - 0.04); Z.floor(x, z, hx + 0.02, 0.3, at[2], g + sd + 0.02);
    const [wx, wz] = thingAt(at, 0, -0.3, P); Z.circle(wx, wz, 0.6, g + sd - 0.05, g + sd + 0.19); Z.floor(wx, wz, 0.45, 0.45, at[2] + 0.4, g + sd + 0.2); Z.box(wx, wz, 0.1, 0.1, 0, g - 1, g + sd);
    out.cart = { y: g + sd + 0.02, wheel: g + sd + 0.2 };
    /* what it carried, spilled out of its bed towards the fire */
    for (const [dx, dz, yaw] of [[-5.4, 0.3, 0.4], [-6.6, 0.6, 1.2], [-5.9, 1.0, 2.2]]) sack(dx, dz, yaw);
    cask(-4.6, 0.6, 0, 0.7); cask(-7.2, 0.1, 0, 2.6);
  }

  /* ---- the crates: one on its own by the cart's end, the first step; and two stacked between the cart and the house
     wagon, the bottom one stove in */
  out.crate = { y: crateAt(P.crate.at, P.crate.hs) };
  { const S = P.stack; crateAt(S.at, S.hs, 0, true); out.stack = { y: crateAt([S.at[0], S.at[1], S.at[2] + 0.25], S.hs - 0.02, S.hs * 2) }; }
  crateAt([-2.6, 0.2, 0.7], 0.4, 0, true); crateAt([-1.9, -0.6, 0.15], 0.3);

  /* ---- the wool wain: a long flat bed with low sides on four big wheels, loaded with bales of wool in three layers,
     lashed with ropes over the top; the chest left on the top, where the ropes cross */
  {
    const S = P.wain, at = S.at, g = groundOf(at, P), b = S.bed;
    put(at).ink(R.pick(WOOD), SURF.wood, 0.1).box(0, b, 0, S.hx, 0.08, S.hz, 0, 0.85);
    for (const sz of [-1, 1]) { M.ink(R.pick(WOOD), SURF.wood, 0.1).box(0, b + 0.22, sz * (S.hz - 0.03), S.hx, 0.16, 0.03, 0, 0.9); wheel(-S.hx + 0.8, 0.78, sz * (S.hz + 0.1), 0.78, 0.07); wheel(S.hx - 0.8, 0.78, sz * (S.hz + 0.1), 0.78, 0.07); }
    M.ink(DARKWOOD, SURF.wood, 0.05).box(S.hx + 1.4, 0.55, 0, 1.4, 0.06, 0.06, 0, 0.9).box(S.hx + 2.7, 0.55, 0, 0.06, 0.06, 0.7, 0, 0.9);   /* its pole and the yoke's bar */
    const layers = 3, lh = (S.top - b - 0.08) / layers;
    for (let L = 0; L < layers; L++) for (let i = 0; i < 3; i++) for (const sz of [-1, 1]) {
      const bw = S.lx * 2 / 3, cx = -S.lx + bw * (i + 0.5) + (R() - 0.5) * 0.05, cz = sz * S.lz / 2 + (R() - 0.5) * 0.05, y = b + 0.08 + L * lh;
      put(at).ink(R.pick(WOOL), SURF.cloth, 0.12).box(cx, y + lh / 2, cz, bw / 2 - 0.015, lh / 2 - 0.01, S.lz / 2 - 0.015, (R() - 0.5) * 0.04, 0.82);
    }
    /* an oiled sheet over the top layer, hanging a little way down each side */
    put(at).ink(R.pick(SHEET), SURF.cloth, 0.1).box(0, S.top - 0.2, 0, S.lx + 0.035, 0.2, S.lz + 0.035, 0, 0.9);
    for (const sz of [-1, 1]) { M.ink(R.pick(SHEET), SURF.cloth, 0.08).cloth([-S.lx - 0.03, S.top - 0.38, sz * (S.lz + 0.04)], [S.lx + 0.03, S.top - 0.38, sz * (S.lz + 0.04)], [S.lx + 0.03, S.top - 0.62 - R() * 0.15, sz * (S.lz + 0.05)], [-S.lx - 0.03, S.top - 0.7, sz * (S.lz + 0.05)], 0.2); }
    for (const lx of [-S.lx * 0.62, 0, S.lx * 0.62]) put(at).ink(ROPE, SURF.cloth, 0.06).box(lx, S.top + 0.012, 0, 0.025, 0.012, S.lz + 0.01).box(lx, (b + S.top) / 2 + 0.1, S.lz + 0.012, 0.025, (S.top - b) / 2 - 0.05, 0.012).box(lx, (b + S.top) / 2 + 0.1, -S.lz - 0.012, 0.025, (S.top - b) / 2 - 0.05, 0.012);
    put(at).ink(ROPE, SURF.cloth, 0.06).box(0, S.top + 0.014, 0, S.lx + 0.01, 0.012, 0.025);
    for (const [lx, ly] of [[-0.6, 2.9], [0.9, 2.2]]) { const [ax, az] = thingAt(at, lx, -S.lz - 0.01, P); arrow(ax, g + ly, az, 0.3, 0.2, -1); }
    const [x, z] = caravanAt(at[0], at[1], P);
    Z.box(x, z, S.hx + 0.05, S.hz + 0.15, at[2], g - 1, g + b + 0.38); Z.floor(x, z, S.hx, S.hz, at[2], g + b + 0.1);
    Z.box(x, z, S.lx + 0.02, S.lz + 0.02, at[2], g + b, g + S.top - 0.05); Z.floor(x, z, S.lx + 0.02, S.lz + 0.02, at[2], g + S.top);
    /* one bale fallen off the end towards the house wagon, split, wool trodden into the grass */
    { const [bx, bz] = thingAt(at, -S.hx - 0.7, 0.7, P), bg = H(bx, bz); M.ink(R.pick(WOOL), SURF.cloth, 0.12).at(bx, bg, bz, at[2] + 0.5).box(0, 0.22, 0, 0.5, 0.22, 0.4, 0.15, 0.8); Z.box(bx, bz, 0.5, 0.4, at[2] + 0.5, bg - 1, bg + 0.4); }
    const [cx, cz] = thingAt(at, P.chest, 0, P), [tx, tz] = thingAt(at, -S.lx, 0, P);
    out.chest = { id: P.id, x: cx, z: cz, yaw: Math.atan2(-(tx - cx), -(tz - cz)), reach: P.reach };
    out.wain = { y: g + S.top, bed: g + b + 0.1 };
  }

  /* ---- the burnt wagon: its frame black and broken, two hoops of its cover still standing, the bed fallen in at one end
     and one wheel off; ash round it */
  {
    const at = P.burnt.at, g = groundOf(at, P);
    put(at).ink(R.pick(CHAR), SURF.wood, 0.06).box(0, 0.85, 0, 1.9, 0.06, 0.8, 0, 0.9);
    put(at); M.m.multiply(new THREE.Matrix4().makeRotationZ(0.22)); M.ink(R.pick(CHAR), SURF.wood, 0.05).box(-1.3, 0.95, 0, 0.8, 0.05, 0.75, 0, 0.9);
    put(at); for (const sz of [-1, 1]) { M.ink(R.pick(CHAR), SURF.wood, 0.05).box(0, 1.15, sz * 0.78, 1.9, 0.12, 0.03, 0, 0.9); wheel(1.1, 0.6, sz * 0.92, 0.6, 0.06, true); }
    put(at).ink(R.pick(CHAR), SURF.wood, 0.05).log(-1.1, 0.6, 0.92, 0.6, 0.06, 14, Math.PI / 2);
    for (const lx of [-0.6, 0.5]) for (let k = 0; k < 7; k++) {   /* a hoop, as seven black staves */
      const a0 = k / 7 * Math.PI, a1 = (k + 1) / 7 * Math.PI, A = [lx, 1.25 + Math.sin(a0) * 0.95, Math.cos(a0) * 0.8], B = [lx, 1.25 + Math.sin(a1) * 0.95, Math.cos(a1) * 0.8];
      if (lx > 0 && k === 5) continue;
      M.ink(R.pick(CHAR), SURF.wood, 0.04).quad([lx - 0.03, A[1], A[2]], [lx + 0.03, A[1], A[2]], [lx + 0.03, B[1], B[2]], [lx - 0.03, B[1], B[2]], 0.8, 0.8, 0.8, 0.8).quad([lx + 0.03, A[1], A[2]], [lx - 0.03, A[1], A[2]], [lx - 0.03, B[1], B[2]], [lx + 0.03, B[1], B[2]], 0.6, 0.6, 0.6, 0.6);
    }
    M.ink(CANVAS[0], SURF.cloth, 0.1).cloth([0.5, 2.15, -0.25], [0.5, 2.05, 0.35], [0.85, 1.4, 0.55], [0.75, 1.5, -0.1], 0.3);   /* a scrap of its cover, scorched */
    put(at).ink(ASH, SURF.plain, 0.1).box(0, 0.012, 0, 2.3, 0.01, 1.2, 0, 1);
    const [x, z] = caravanAt(at[0], at[1], P); Z.box(x, z, 2.0, 0.95, at[2], g - 1, g + 1.3);
  }

  /* ---- the tent: a lean-to of canvas on two poles, one pole down, so the cloth hangs to the grass; a bedroll by it */
  {
    const at = P.tent.at; put(at).ink(DARKWOOD, SURF.wood, 0.05).box(-1.3, 0.9, -0.9, 0.04, 0.9, 0.04);
    M.box(1.0, 0.18, -0.5, 0.04, 0.04, 0.9, 1.2, 0.9);   /* the pole that fell */
    M.ink(R.pick(CANVAS), SURF.cloth, 0.1).cloth([-1.35, 1.8, -0.9], [1.3, 0.25, -0.95], [1.4, 0.04, 0.9], [-1.4, 0.04, 1.1], 0.4);
    M.ink(0x6a5a46, SURF.cloth, 0.08).box(-0.3, 0.06, 1.7, 0.9, 0.06, 0.3, 0.1, 0.9);
    const [x, z] = caravanAt(at[0], at[1], P), g = groundOf(at, P); Z.circle(...thingAt(at, -1.3, -0.9, P), 0.08, g - 1, g + 1.8);
    void x; void z;
  }

  /* ---- strewn about: casks, sacks, a wheel off its axle, broken planks, a yoke, a bolt of cloth unrolled, arrows in the
     ground from the road's side */
  cask(1.6, 1.0); cask(2.2, 1.6, 0, 1.9); cask(-3.4, 3.2); sack(0.9, 3.4, 0.7); sack(3.8, 3.1, 2.4); sack(-1.4, 4.4, 1.2);
  { const [x, z] = caravanAt(6.5, 3.2, P), g = H(x, z); M.ink(R.pick(WOOD), SURF.wood, 0.08).at(x, g + 0.62, z, 0.9); M.m.multiply(new THREE.Matrix4().makeRotationX(0.32)); M.log(0, 0, 0, 0.62, 0.06, 14, Math.PI / 2); }   /* a wheel leaning */
  for (let i = 0; i < 9; i++) { const [x, z] = caravanAt(R.range(-8, 7), R.range(-6, 7), P); M.ink(R.pick(WOOD), SURF.wood, 0.1).at(x, H(x, z) + 0.03, z, R() * 6).box(0, 0, 0, R.range(0.3, 0.7), 0.025, 0.08, 0, 0.9); }
  { const [x, z] = caravanAt(-1.6, 6.2, P), g = H(x, z); M.ink(0x5b6f8c, SURF.cloth, 0.08).at(x, g + 0.02, z, 0.4).box(0, 0, 0, 1.3, 0.02, 0.35, 0, 1).at(x, g, z, 0.4).log(-1.35, 0.14, 0, 0.14, 0.4, 8, Math.PI / 2); }   /* a bolt of blue cloth, unrolled */
  { const [x, z] = caravanAt(8.4, -4.0, P), g = H(x, z); M.ink(DARKWOOD, SURF.wood, 0.05).at(x, g + 0.12, z, 1.0).box(0, 0, 0, 0.9, 0.07, 0.07, 0, 0.9).box(-0.55, 0.12, 0, 0.04, 0.16, 0.12, 0, 0.9).box(0.55, 0.12, 0, 0.04, 0.16, 0.12, 0, 0.9); }   /* a yoke */
  for (let i = 0; i < 7; i++) { const [x, z] = caravanAt(R.range(-6, 6), R.range(-11, -6.5), P); arrow(x, H(x, z) - 0.15, z, R.range(-0.2, 0.2), 1, -R.range(0.6, 1.2)); }

  const mesh = M.mesh('caravan'); scene.add(mesh);
  return { mesh, ...out };
}
