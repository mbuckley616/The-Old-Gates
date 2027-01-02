// The old windmill (Session 3440; backlog 1.14, "a land worth leaving the road for"): on the wooded brow over the walled
// pasture south-west of the village, where the vale's widest empty stretch lay, 150 m and more from anything to find or
// fight. A stone tower mill after the rural works of the roads board (OG-046's "farms and windmills"), long abandoned: its
// cap and sails blown down, the cap lying in the grass, one sail broken in two beside it, and one fallen against the
// tower with its foot in the grass and its head on the stage (the timber gallery round the tower at the first floor).
// That sail is the way up: walk up its lattice to the stage, jump the stretch of the stage that has fallen away, and go in
// at the stage door onto the stone floor, where the millstones stand and the miller's chest is. The ground floor's door
// is open, but its floor is four metres under the stone floor and nothing climbs to it from inside. Everything is built
// ON the land as it is: no height of the vale changes. Every size, colour and place is a first guess.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { rng } from '../core/util.js';

/* The mill in its own frame: + z toward the pasture (its doors' side) once it is turned by `yaw`, as a tor's frame is.
   An angle `a` round the tower is the point (r sin a, r cos a) of that frame, so a = 0 is the doors. The tower is `seg`
   stones round, `r0` at its foot and `r1` at its top, `h` high above the land at its middle (`g0`), its wall `t` thick,
   laid in lifts of `lift`. The stone floor and the stage are `floor` up; the stage reaches `stage.w` out from the wall,
   and stands where `stage.keep` says (its arcs, in degrees). The sail leans at `sail.a`, `sail.L` long and `sail.hw` half
   wide. Open grass at 19 to 21 m at the pasture's south-east corner, under the wood's edge */
export const MILL = {
  id: 'mill', x: -128, z: 308, yaw: Math.PI + 0.45, reach: 2,
  seg: 22, r0: 3.7, r1: 3.05, h: 11, t: 0.65, lift: 1.4, floor: 4.2,
  door: { top: 2.8, w: 0.8 }, upper: { top: 7.0 },   /* `w`: half the clear width of both doorways (Session 3448: one stone's width, 0.5 m between its solids, let nobody in) */
  stage: { w: 1.5, keep: [[-128, -72], [-44, 52]] },
  sail: { a: -100, L: 10.6, hw: 1.05 },
  cap: { a: 150, d: 9.5, shaft: -40 },
  /* where the jump-in stands: off the sail's foot, the tower and the sail ahead */
  from: { a: -78, d: 21 },
};
const RAD = Math.PI / 180;
export function millAt(lx, lz, P = MILL) { const c = Math.cos(P.yaw), s = Math.sin(P.yaw); return [P.x + lx * c + lz * s, P.z - lx * s + lz * c]; }
/* a point at angle `a` (degrees) and `r` out from the tower's middle, in the world */
export function millRound(a, r, P = MILL) { return millAt(r * Math.sin(a * RAD), r * Math.cos(a * RAD), P); }
/* the tower's outer radius `y` over its foot */
const radius = (y, P = MILL) => P.r0 + (P.r1 - P.r0) * Math.max(0, Math.min(1, y / P.h));

/* What the mill does to the vale's paint (world/land.js, `valePaint`, which hands in its brushes): no tree or strewn rock
   through it or its fallen timbers, a cart track trodden up from the main road to its door, and no grass through its
   ground floor. It changes no height */
export function millPaint(g, { X, Z, stroke, disc }, P = MILL) {
  disc(P.x, P.z, 19, '#300000', 5);
  { const [x, z] = millRound(P.cap.a, P.cap.d, P); disc(x, z, 6, '#300000', 3); }
  const Q = (a, r) => { const [x, z] = millRound(a, r, P); return { x, z }; };
  /* in by the gate in the pasture's south wall as far as Q(14, 30); the way to the road turns off short of the gate and passes
     outside the wall, 2.4 m from it, and under its corner (Session 4207; it ran along the inside). `S`: a place in the pasture's frame */
  const F = Land.FIELDS.find((f) => f.kind === 'pasture'), S = (lx, out) => ({ x: F.x + lx * Math.cos(F.rot) + (F.hz + out) * Math.sin(F.rot), z: F.z - lx * Math.sin(F.rot) + (F.hz + out) * Math.cos(F.rot) });
  const gate = [Q(0, 3.2), Q(4, 12), Q(14, 30)], track = [Q(0, 3.2), Q(4, 12), S(16, 2.6), S(28, 2.4), S(F.hx + 2, 2.4), { x: -72, z: 292 }, { x: -50, z: 296 }];
  stroke(track, 3.0, '#500000', 1.6); stroke(gate, 3.0, '#500000', 1.6); stroke(gate, 1.6, '#700000', 0.8);
  disc(P.x, P.z, 3.0, '#00ff00', 0.6);
}

const STONE = [0x8a8477, 0x7f7a6e, 0x938c7d, 0x77736a, 0x868070, 0x9a9382];   /* a paler field stone than the hermit's, limewashed once */
const TIMBER = 0x4d3c2c, OLD = 0x3d3226, GREY = 0x6a6152, SAILC = 0x8a7a5c, MILLSTONE = 0x9b958a;

export function buildMill(scene, P = MILL) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('mill'), M = new Mesher(3440), yaw = P.yaw;
  const W = (lx, lz) => millAt(lx, lz, P), g0 = H(P.x, P.z), Y1 = g0 + P.floor;
  const at = (a, r) => [r * Math.sin(a * RAD), r * Math.cos(a * RAD)];
  /* a box in the mill's frame, turned `tw` more about its own middle */
  const box = (lx, y, lz, hx, hy, hz, tw = 0, foot = 0.86) => { const [x, z] = W(lx, lz); M.at(x, 0, z, yaw + tw).box(0, y, 0, hx, hy, hz, 0, foot); };
  const solid = (lx, lz, hx, hz, y0, y1, tw = 0) => { const [x, z] = W(lx, lz); Z.box(x, z, hx, hz, yaw + tw, y0, y1); };
  /* a frame tilted about its own z by `pitch` (its + x going up for a positive one), turned `tw` in the mill's frame: what
     the fallen sails and the cap are drawn in */
  const tilt = (lx, y, lz, tw, pitch, roll = 0) => {
    const [x, z] = W(lx, lz); M.m.makeRotationY(yaw + tw);
    if (pitch) M.m.multiply(new THREE.Matrix4().makeRotationZ(pitch)); if (roll) M.m.multiply(new THREE.Matrix4().makeRotationX(roll));
    M.m.setPosition(x, y, z); return M;
  };

  /* ---- the tower: `seg` stones round in lifts, each its own grey, tapering; the ground door and the stage door over it
     at a = 0, three small windows, and a ragged top where the cap's curb was torn away, broken down further where the cap sags */
  const da = 360 / P.seg;
  for (let i = 0; i < P.seg; i++) {
    const a = i * da, lo = Math.min(...[-0.45, 0, 0.45].map((f) => H(...W(...at(a + f * da, radius(0, P)))))) - g0;
    let tp = P.h - R.range(0, 0.9); const off = ((a - P.cap.shaft + 540) % 360) - 180; if (Math.abs(off) < 34) tp -= 3.4 * Math.cos(off / 34 * Math.PI / 2) + R.range(0, 0.4);   /* broken down under where the cap sags */
    const holes = i === 0 ? [[lo - 1, P.door.top], [P.floor, P.upper.top]] : [6, 11, 16].includes(i) ? [[7.0, 8.4]] : [];
    /* the stones either side of the doors are their jambs: at the doors' heights each is cut back to leave `door.w` clear
       of the doors' middle line through the whole wall (Session 3448). `cut(r)`: where along the stone that is, at radius r */
    const side = i === 1 ? 1 : i === P.seg - 1 ? -1 : 0, as = Math.abs(side ? (side > 0 ? a : a - 360) : 0) * RAD, jambs = side ? [[-9, P.door.top], [P.floor, P.upper.top]] : [];
    const cut = (r) => (P.door.w - (r - P.t) * Math.sin(as)) / Math.cos(as);
    for (let k = 0, y = lo - 0.4; y < tp - 0.05; k++) {
      const y1 = Math.min(tp, (k + 1) * P.lift), mid = (y + y1) / 2;
      if (!holes.some(([a0, a1]) => mid > a0 && mid < a1)) {
        const r = radius(mid, P), [lx, lz] = at(a, r - P.t / 2), hx = r * Math.tan(Math.PI / P.seg) + 0.015;
        M.ink(R.pick(STONE), SURF.ruin, 0.14); const dz = P.t / 2 * R.range(0.97, 1.04), tw = a * RAD + R.range(-0.01, 0.01);
        if (jambs.some(([a0, a1]) => mid > a0 && mid < a1)) { const u0 = Math.max(-hx, cut(r)), uc = side * (u0 + hx) / 2; if (hx - u0 > 0.05) box(lx + uc * Math.cos(a * RAD), g0 + mid, lz - uc * Math.sin(a * RAD), (hx - u0) / 2, (y1 - y) / 2 + 0.01, dz, tw, 0.8); }
        else box(lx, g0 + mid, lz, hx, (y1 - y) / 2 + 0.01, dz, tw, 0.8);
      }
      y = y1;
    }
    /* what stops a body: the stone, but under the doors' lintels and the stage's */
    const r = radius(P.h / 2, P), [lx, lz] = at(a, r - P.t / 2), hx = r * Math.tan(Math.PI / P.seg) + 0.02;
    if (i === 0) { solid(lx, lz, hx, P.t / 2, g0 + P.door.top, Y1, a * RAD); solid(lx, lz, hx, P.t / 2, g0 + P.upper.top, g0 + tp, a * RAD); }
    else if (side) {
      /* a jamb: the whole stone over each door, and beside each door only what is drawn of it */
      solid(lx, lz, hx, P.t / 2, g0 + P.door.top, Y1, a * RAD); solid(lx, lz, hx, P.t / 2, g0 + P.upper.top, g0 + tp, a * RAD);
      for (const [b0, b1] of [[lo - 1, P.door.top], [P.floor, P.upper.top]]) {
        const rj = radius((Math.max(0, b0) + b1) / 2, P), [jx, jz] = at(a, rj - P.t / 2), jh = rj * Math.tan(Math.PI / P.seg) + 0.02, u0 = Math.max(-jh, cut(radius(b1, P))), uc = side * (u0 + jh) / 2;
        solid(jx + uc * Math.cos(a * RAD), jz - uc * Math.sin(a * RAD), (jh - u0) / 2, P.t / 2, g0 + b0, g0 + b1, a * RAD);
      }
    }
    else solid(lx, lz, hx, P.t / 2, g0 + lo - 1, g0 + tp, a * RAD);
  }
  /* the lintels over the two doors and the windows: long dark stones */
  for (const [y, w] of [[P.door.top, P.door.w + 0.32], [P.upper.top, P.door.w + 0.28]]) { const r = radius(y, P), [lx, lz] = at(0, r - P.t / 2); M.ink(GREY, SURF.block, 0.1); box(lx, g0 + y + 0.14, lz, w, 0.15, P.t / 2 + 0.04, 0, 0.85); }
  for (const i of [6, 11, 16]) { const r = radius(8.4, P), [lx, lz] = at(i * da, r - P.t / 2); M.ink(GREY, SURF.block, 0.1); box(lx, g0 + 8.3, lz, 0.6, 0.1, P.t / 2 + 0.03, i * da * RAD, 0.9); }
  /* the stones that fell from the top lie round the foot; on the west, under the break, a whole slide of them */
  for (let n = 0; n < 34; n++) {
    const a = n < 14 ? R.range(110, 175) : R.range(0, 360), d = radius(0, P) + R.range(0.3, n < 14 ? 4.5 : 2.6);
    if (Math.abs(((a + 540) % 360) - 180) > 168 || Math.abs(a - (360 + P.sail.a)) < 12) continue;   /* clear of the door and the sail's foot */
    const [lx, lz] = at(a, d), s = R.range(0.16, 0.38), y = H(...W(lx, lz));
    M.ink(R.pick(STONE), SURF.ruin, 0.16); box(lx, y + s * 0.35, lz, s * R.range(1.1, 1.7), s * 0.6, s, R.range(0, 3.1), 0.82);
  }

  /* ---- inside, the ground floor: the land, strewn with what came down through the stone floor's hatch; a broken runner
     stone on edge against the wall, sacks gone to rags, a fallen joist across a corner */
  { const yy = (lx, lz) => H(...W(lx, lz));
    for (let n = 0; n < 12; n++) { const [lx, lz] = at(R.range(80, 280), R.range(0.6, 2.5)), s = R.range(0.12, 0.3); M.ink(R.pick(STONE), SURF.ruin, 0.16); box(lx, yy(lx, lz) + s * 0.4, lz, s * 1.4, s * 0.55, s, R.range(0, 3.1), 0.82); }
    { const [lx, lz] = at(205, 2.3), [x, z] = W(lx, lz); M.ink(MILLSTONE, SURF.stone, 0.1); tilt(lx, yy(lx, lz) + 0.55, lz, 205 * RAD + Math.PI / 2, 0, Math.PI / 2 - 0.12).drum(0, -0.12, 0, 0.62, 0.62, 0.24, 14, true); Z.circle(x, z, 0.4, yy(lx, lz) - 1, yy(lx, lz) + 1.2); }
    for (const [a, r] of [[120, 1.6], [140, 2.0]]) { const [lx, lz] = at(a, r); M.ink(0x6e624c, SURF.cloth, 0.12); box(lx, yy(lx, lz) + 0.14, lz, 0.38, 0.16, 0.26, R.range(0, 3), 0.85); }
    { const [lx, lz] = at(250, 1.5); M.ink(OLD, SURF.wood, 0.12); tilt(lx, yy(lx, lz) + 0.55, lz, 250 * RAD + 1.2, 0.32).box(0, 0, 0, 1.7, 0.1, 0.12); }
  }

  /* ---- the stone floor: planks over joists across the whole tower at `floor`, the millstones on their hurst frame, the
     hopper over them, the miller's sacks, and his chest against the back wall facing the stage door */
  const rin = radius(P.floor, P) - P.t + 0.04;
  for (let k = 0, w = 0.32; -rin + (k + 0.5) * w < rin; k++) {
    const u = -rin + (k + 0.5) * w, half = Math.sqrt(Math.max(0, rin * rin - u * u)); if (half < 0.2) continue;
    M.ink(R.pick([0x5a4632, 0x534030, 0x604a36, 0x4c3a2a]), SURF.wood, 0.1); box(u, Y1 - 0.06, 0, w / 2 - 0.012, 0.06, half, 0, 0.9);
  }
  for (const u of [-1.6, 0, 1.6]) { const half = Math.sqrt(rin * rin - u * u); M.ink(OLD, SURF.wood, 0.1); box(0, Y1 - 0.24, u, half, 0.12, 0.1, 0, 0.9); }
  Z.prism(Array.from({ length: 14 }, (_, i) => W(...at(i * 360 / 14, rin + 0.1))), undefined, undefined, Y1);
  /* the doorway's sill, across the wall's thickness from the floor to the stage */
  { const [lx, lz] = at(0, radius(P.floor, P) - P.t / 2), [x, z] = W(lx, lz); M.ink(GREY, SURF.block, 0.1); box(lx, Y1 - 0.08, lz, P.door.w, 0.08, P.t / 2 + 0.2, 0, 0.9); Z.floor(x, z, P.door.w + 0.06, P.t / 2 + 0.3, yaw, Y1); }
  /* the hurst: a timber frame a metre high with the two stones on it, the tun boxed round them and the hopper over */
  { const hx = 0.95, hz = 0.95, hy = 1.0, cx = 1.15, cz = 0.4;
    M.ink(TIMBER, SURF.wood, 0.1); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(cx + sx * hx, Y1 + hy / 2, cz + sz * hz, 0.09, hy / 2, 0.09);
    box(cx, Y1 + hy - 0.06, cz, hx + 0.1, 0.07, hz + 0.1, 0, 0.9);
    const [x, z] = W(cx, cz); M.ink(MILLSTONE, SURF.stone, 0.08).at(x, 0, z, yaw).drum(0, Y1 + hy, 0, 0.72, 0.72, 0.2, 16, true); M.ink(0x8a8478, SURF.stone, 0.08).drum(0, Y1 + hy + 0.2, 0, 0.7, 0.68, 0.18, 16, true);
    M.ink(OLD, SURF.wood, 0.1).drum(0, Y1 + hy + 0.02, 0, 0.8, 0.8, 0.42, 12, false);
    M.ink(TIMBER, SURF.wood, 0.1); box(cx, Y1 + hy + 0.95, cz, 0.34, 0.26, 0.34, 0.2, 0.7); box(cx, Y1 + hy + 0.56, cz, 0.05, 0.14, 0.05, 0.2);
    Z.box(x, z, hx + 0.12, hz + 0.12, yaw, Y1 - 0.2, Y1 + hy + 0.5); }
  /* sacks, a sack barrow, a broken spout and a bin */
  for (const [a, r, s] of [[232, 2.1, 1], [246, 2.2, 0.85], [218, 2.0, 0.9]]) { const [lx, lz] = at(a, r); M.ink(R.pick([0x8a7a5a, 0x7e6e50, 0x94845f]), SURF.cloth, 0.1); box(lx, Y1 + 0.3 * s, lz, 0.28 * s, 0.3 * s, 0.22 * s, R.range(0, 3), 0.8); }
  { const [lx, lz] = at(-95, 2.0), [x, z] = W(lx, lz); M.ink(OLD, SURF.wood, 0.1); box(lx, Y1 + 0.42, lz, 0.5, 0.42, 0.4, -95 * RAD, 0.85); Z.box(x, z, 0.5, 0.4, yaw - 95 * RAD, Y1 - 0.2, Y1 + 0.84); }
  { const [lx, lz] = at(-62, 2.1); M.ink(TIMBER, SURF.wood, 0.1); tilt(lx, Y1 + 0.5, lz, -62 * RAD, -0.7).box(0, 0, 0, 0.5, 0.08, 0.08); }

  /* ---- the stage: a timber gallery `stage.w` wide round the tower at the stone floor, on posts to the ground, with a
     rail at its edge; standing where `keep` says, its planks and posts gone elsewhere but for a few joists' stubs in the
     wall. Where the sail came down on it the rail is broken */
  const sr0 = radius(P.floor, P), sr1 = sr0 + P.stage.w, sm = (sr0 + sr1) / 2, step = 8;
  const kept = (a) => P.stage.keep.some(([a0, a1]) => a >= a0 - 0.01 && a <= a1 + 0.01), norm = (a) => ((a + 540) % 360) - 180;
  for (let a = -180, j = 0; a < 180; a += step, j++) {
    const m = a + step / 2, [lx, lz] = at(m, sm), [x, z] = W(lx, lz), hl = sm * Math.tan(step / 2 * RAD) + 0.03;
    if (kept(a) && kept(a + step)) {
      /* planks across the joists, a little uneven */
      M.ink(R.pick([0x5c4834, 0x55422f, 0x644e38]), SURF.wood, 0.1); box(lx, Y1 - 0.06 + R.range(-0.01, 0.01), lz, hl, 0.06, P.stage.w / 2, m * RAD, 0.9);
      Z.floor(x, z, hl, P.stage.w / 2 + 0.05, yaw + m * RAD, Y1);
      /* the rail, but where the sail broke through it: the sail's whole width and a little over (Session 3448: the break
         was 1.4 m for a sail 2.1 m wide, with a post in the middle of it, and nobody walked off the sail's head) */
      if (Math.abs(norm(m - P.sail.a)) > 13) {
        const [rx, rz] = at(m, sr1 - 0.06), [wx, wz] = W(rx, rz); M.ink(TIMBER, SURF.wood, 0.1); box(rx, Y1 + 0.95, rz, hl, 0.05, 0.05, m * RAD, 0.9); box(rx, Y1 + 0.5, rz, hl * 0.9, 0.035, 0.035, m * RAD, 0.9);
        Z.box(wx, wz, hl, 0.08, yaw + m * RAD, Y1 + 0.05, Y1 + 1.05);
      }
    }
    /* the joists into the wall, every other step, kept or not: a stub where the stage has gone */
    if (j % 2 === 0) { const L = kept(a) ? P.stage.w / 2 + 0.1 : R.range(0.15, 0.4), [jx, jz] = at(a, sr0 + L), [px, pz] = W(...at(a, sr1 - 0.1)); M.ink(OLD, SURF.wood, 0.1); box(jx, Y1 - 0.2, jz, 0.08, 0.09, L, a * RAD, 0.9);
      /* no post to the ground in the ground door's way (Session 3448: one stood a third of a metre off its middle line) */
      if (kept(a)) { const gy = H(px, pz), way = Math.abs(Math.sin(a * RAD) * (sr1 - 0.1)) < P.door.w + 0.2 && Math.cos(a * RAD) > 0, head = Math.abs(norm(a - P.sail.a)) < 4;   /* and at the sail's head the post stands under the stage only, with no upright over it */
        M.ink(TIMBER, SURF.wood, 0.1).at(px, 0, pz, yaw + a * RAD); if (!way) M.box(0, (gy - 0.3 + Y1 - 0.12) / 2, 0, 0.09, (Y1 - 0.12 - gy + 0.3) / 2, 0.09); if (!head) M.box(0, Y1 + 0.5, 0, 0.06, 0.5, 0.06);
        if (!(way && head)) Z.circle(px, pz, 0.14, way ? Y1 : gy - 1, head ? Y1 - 0.25 : Y1 + 1); } }
  }
  /* the fallen stretch's planks, in the grass under it */
  for (let n = 0; n < 9; n++) { const a = R.range(P.stage.keep[0][1] + 2, P.stage.keep[1][0] - 2), [lx, lz] = at(a, sr1 + R.range(-0.4, 1.6)), y = H(...W(lx, lz)); M.ink(R.pick([0x4c3c2c, 0x55432f]), SURF.wood, 0.1); box(lx, y + 0.05, lz, R.range(0.5, 0.75), 0.04, 0.12, R.range(0, 3.1), 0.9); }

  /* ---- the sail against the tower: its whip (the long beam) with the sail bars across it and the hemlaths along both
     edges, the canvas gone but for rags; its head on the stage, its foot in the grass. Walked on: a floor that rises
     from the land at its foot to the stage */
  { const S = P.sail, head = sr1 - 0.35, a = S.a, footR0 = head + S.L, gFoot = H(...W(...at(a, footR0 - 0.6)));
    const rise = Y1 - gFoot, D = Math.sqrt(Math.max(1, S.L * S.L - rise * rise)), footR = head + D, pitch = -Math.atan2(rise, D);
    const midR = head + D / 2, [mx, mz] = at(a, midR), [wx, wz] = W(mx, mz), my = (Y1 + gFoot) / 2 + 0.02, tw = a * RAD - Math.PI / 2;
    M.ink(TIMBER, SURF.wood, 0.1); tilt(mx, my - 0.1, mz, tw, pitch).box(0, 0, 0, S.L / 2, 0.11, 0.12, 0, 0.9);
    for (const e of [-1, 1]) { M.ink(OLD, SURF.wood, 0.1); tilt(mx, my - 0.04, mz, tw, pitch).box(-0.2, 0, e * S.hw, S.L / 2 - 0.25, 0.05, 0.05, 0, 0.9); }
    for (let k = 0, n = Math.floor(S.L / 0.48); k < n; k++) {
      if (k === 6 || k === 13) continue;   /* two bars gone */
      const u = -S.L / 2 + 0.3 + k * 0.48; M.ink(R.pick([0x5a4834, 0x4f3e2c]), SURF.wood, 0.1); tilt(mx, my, mz, tw, pitch).box(u, 0.02, 0, 0.04, 0.035, S.hw + 0.06, 0, 0.9);
    }
    for (const [u0, u1, side] of [[-3.6, -1.5, -1], [1.0, 2.4, 1], [3.0, 4.4, -1]]) {
      const c = (u0 + u1) / 2, hl = (u1 - u0) / 2; M.ink(SAILC, SURF.cloth, 0.12); tilt(mx, my + 0.06, mz, tw, pitch, side * 0.05).box(c, 0, side * S.hw / 2, hl, 0.008, S.hw / 2 - 0.05, 0, 0.9);
    }
    /* the floor along it: at its head the stage, at its foot the land */
    Z.floor(wx, wz, D / 2, S.hw, yaw + tw, (lx) => Y1 - (lx + D / 2) / D * rise + 0.06);
    P.sailFoot = { r: footR, gy: gFoot };
  }

  /* ---- the cap, still on the tower but knocked askew, sagging toward the break in the west of its top: a boarded gable
     roof over its curb frame, the windshaft out of its front, one whole sail up into the sky, one broken short below it
     and a stub of a third. Drawn in one frame tipped with the cap, about the tower's middle, its + x along the shaft */
  { const aw = P.cap.shaft, tw = aw * RAD - Math.PI / 2, yt = g0 + P.h - 0.25, sag = -0.16, F = (roll = 0) => tilt(0, yt, 0, tw, sag, roll), hub = 4.15, S = P.sail.hw;
    M.ink(0x5e4c38, SURF.wood, 0.12); F().roof(0.2, 0.35, 0, 2.3, 1.95, 1.75, 0, 0x4a3a2a, 0.14);
    /* the cap is solid as it is drawn (Session 3489: one who came down on its boards fell through them eight metres
       onto the stone floor, past the whole climb): four lengths along the ridge, each at the cap's own tilt, each a
       stack of four boxes that narrows to the ridge, each as wide as the boards at its own foot, so that the lowest
       reaches the eaves and nobody drops between the cap and the wall. Its boards are stood on, steep as they are: a floor that slopes each way from the ridge */
    { const m = F().m.clone(), v = new THREE.Vector3();
      for (let i = 0; i < 4; i++) { v.set(0.2 - 2.3 + (i + 0.5) * 1.15, 0.35, 0).applyMatrix4(m); const v0 = v.y;
        Z.floor(v.x, v.z, 0.6, 1.95, yaw + tw, (lx, lz) => v0 + 1.75 * (1 - Math.abs(lz) / 1.95), true);
        for (let q = 0; q < 4; q++) Z.box(v.x, v.z, 0.6, 1.95 * (1 - q / 4), yaw + tw, v.y + (q ? 1.75 * q / 4 : -0.18), v.y + 1.75 * (q + 1) / 4); } }
    M.ink(OLD, SURF.wood, 0.1); for (const e of [-1, 1]) { F().box(0.2, 0.18, e * 1.95, 2.3, 0.16, 0.12, 0, 0.9); F().box(0.2 + e * 2.25, 0.18, 0, 0.12, 0.16, 1.95, 0, 0.9); }
    M.ink(0x3a3530, SURF.wood, 0.1); F().log(3.2, 1.05, 0, 0.26, 1.2, 10); M.ink(OLD, SURF.wood, 0.1); F().box(hub, 1.05, 0, 0.32, 0.42, 0.42, 0, 0.9);
    const stock = (roll, len, bars) => {
      M.ink(TIMBER, SURF.wood, 0.1); F(roll).box(hub + 0.05, 1.05 + len / 2, 0, 0.12, len / 2, 0.11, 0, 0.9);
      if (!bars) return;
      for (let u = 2.2, k = 0; u < len - 0.2; u += 0.48, k++) { if (k === 4 || k === 9) continue; M.ink(R.pick([0x5a4834, 0x4f3e2c]), SURF.wood, 0.1); F(roll).box(hub + 0.14, 1.05 + u, 0, 0.035, 0.04, S + 0.06, 0, 0.9); }
      for (const e of [-1, 1]) { M.ink(OLD, SURF.wood, 0.1); F(roll).box(hub + 0.16, 1.05 + (2.1 + len - 0.2) / 2, e * S, 0.045, (len - 2.3) / 2, 0.045, 0, 0.9); }
      M.ink(SAILC, SURF.cloth, 0.12); F(roll).box(hub + 0.2, 1.05 + len - 2.0, -S / 2, 0.008, 1.3, S / 2 - 0.06, 0, 0.9);
    };
    stock(0.55, 10.2, true); stock(0.55 + Math.PI, 4.3, true); stock(0.55 + Math.PI / 2, 1.5, false);
  }
  /* ---- in the grass where it came down: the brake wheel off the windshaft, flat on its face with its cogs up, and the
     fourth sail broken in two beside it */
  { const [lx, lz] = at(P.cap.a, P.cap.d), y = H(...W(lx, lz)), [x, z] = W(lx, lz), wy = y + 0.12;
    M.ink(0x6e5844, SURF.wood, 0.12); tilt(lx, wy + 0.25, lz, 0.3, 0.32).drum(0, -0.18, 0, 1.45, 1.45, 0.3, 18, true, 0.9).drum(0, -0.18, 0, 0.32, 0.32, 0.55, 8, true);
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; M.ink(0x5a4834, SURF.wood, 0.1); tilt(lx, wy + 0.25, lz, 0.3, 0.32).box(Math.cos(a) * 1.3, 0.2, Math.sin(a) * 1.3, 0.07, 0.09, 0.07, -a, 0.9); }
    Z.circle(x, z, 1.3, y - 1, y + 0.9);
    const [sx, sz] = at(P.cap.a + 28, P.cap.d + 2), sy = H(...W(sx, sz));
    for (const [o, len, turn] of [[0, 3.6, 0.2], [4.2, 2.8, 0.55]]) {
      M.ink(TIMBER, SURF.wood, 0.1); tilt(sx, sy + 0.14, sz, P.cap.a * RAD + turn, 0.04).box(o, 0, 0, len / 2, 0.1, 0.12, 0, 0.9);
      for (let k = 0; k < len / 0.5; k++) { M.ink(R.pick([0x5a4834, 0x4f3e2c]), SURF.wood, 0.1); tilt(sx, sy + 0.2, sz, P.cap.a * RAD + turn, 0.04).box(o - len / 2 + 0.25 + k * 0.5, 0, R.range(-0.05, 0.05), 0.04, 0.035, 1.0, R.range(-0.06, 0.06), 0.9); }
    }
  }
  /* a spare millstone leant against the tower by the door, and a cart wheel in the grass */
  { const [lx, lz] = at(26, radius(0, P) + 0.3), y = H(...W(lx, lz)), [x, z] = W(lx, lz); M.ink(MILLSTONE, SURF.stone, 0.1); tilt(lx, y + 0.62, lz, 26 * RAD, 0, Math.PI / 2 - 0.2).drum(0, -0.11, 0, 0.64, 0.64, 0.22, 14, true); Z.circle(x, z, 0.45, y - 1, y + 1.3); }
  { const [lx, lz] = at(-28, 7.5), y = H(...W(lx, lz)); M.ink(OLD, SURF.wood, 0.1); tilt(lx, y + 0.06, lz, 0.4, 0, Math.PI / 2).drum(0, -0.05, 0, 0.62, 0.62, 0.1, 12, false).drum(0, -0.08, 0, 0.12, 0.12, 0.16, 6, true); }

  const mesh = M.mesh('mill'); scene.add(mesh);
  /* the chest: on the stone floor against the back wall, its front to the stage door */
  const [kx, kz] = W(...at(180, rin - 0.72));
  return { mesh, gy: g0, floor: Y1, chest: { id: P.id, x: kx, z: kz, yaw: yaw + Math.PI * 0.9375, reach: P.reach } };   /* turned a little, past the hurst’s corner post (Session 3583) */
}
