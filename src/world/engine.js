/* global THREE */
// The old war engine (Session 3608; backlog 1.14, "a land worth leaving the road for"): in the flat wood north of the west
// road, between the village and the pass, where nothing to find or fight stood within 150 m. A great stone-thrower of some
// war nobody in the vale remembers was dragged here, cocked and never loosed: its throwing arm is still wound down to the
// ground at its tail by a windlass whose rope has held, and its counterweight, a timber box of stones, still hangs high
// between the two frames. The wood has grown up round it. The way up is the arm itself: from where its end rests in the
// grass, up the beam to the axle six metres up, over it and up the short end to where the box hangs, and down into the
// box, where someone hid a chest on the stones. Round shot lies stacked beside it, the sling lies in the grass under the
// arm's end, and a wheel of the cart it came on is fallen at its foot. Everything is built ON the land as it is: no
// height of the vale changes. Every size, colour and place is a first guess.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { rng, lerp } from '../core/util.js';

/* Everything in world coordinates. The engine's frame: `x`, `z` is the foot of its axle, and `yaw` turns its own + u (the
   way it would throw, east-north-east over the wood) and + v (across it), as a box's x and z are turned (world/collide.js).
   `pivot`: the axle's height over the frame's foot. `long`, `short`: the arm's two ends from the axle. `rail`: how far
   either frame stands from the middle. `sill`: how far the frame's sills run either way along u. `box`: the counterweight's
   half sizes and how far its rim hangs under the arm's short end. `from`: where its jump-in stands */
export const ENGINE = {
  id: 'engine', reach: 2,
  x: -500, z: -96, yaw: 0.25,
  pivot: 6.2, long: 10.8, short: 3.7, rail: 1.75, sill: 5.2,
  box: { hu: 1.25, hv: 1.4, h: 2.0, hang: 1.95, u: 3.1 /* where it hangs along u, the arm's short end as the land lays the arm (engineArm; written out, as a jump-in is read before the land is baked) */ },
  chest: { du: 0.75, v: 0 },
  from: { u: -17, v: -7.5 },
};
const P0 = ENGINE;
/* a point of the engine's frame in the world */
export const engineAt = (u, v, P = P0) => [P.x + Math.cos(P.yaw) * u + Math.sin(P.yaw) * v, P.z - Math.sin(P.yaw) * u + Math.cos(P.yaw) * v];
/* the frame's foot: the lowest ground under its sills, so no sill hangs in the air */
export function engineBase(P = P0) {
  let lo = 1e9; for (let u = -P.sill; u <= P.sill; u += 1) for (const v of [-P.rail, P.rail]) { const [x, z] = engineAt(u, v, P); lo = Math.min(lo, Land.heightAt(x, z)); }
  return lo;
}
/* the arm's angle under the level (its long end down), so that end rests on the ground at its tail */
export function engineArm(P = P0) {
  const base = engineBase(P); let th = 0.5;
  for (let i = 0; i < 4; i++) { const [x, z] = engineAt(-P.long * Math.cos(th), 0, P); th = Math.asin(Math.min(0.95, (base + P.pivot - (Land.heightAt(x, z) + 0.06)) / P.long)); }
  const c = Math.cos(th), s = Math.sin(th);
  return { base, th, tail: { u: -P.long * c, y: base + P.pivot - P.long * s }, end: { u: P.short * c, y: base + P.pivot + P.short * s } };
}

/* What the engine does to the vale's paint (world/land.js, `valePaint`, which hands in its brushes): no tree or strewn rock
   in its clearing, and a cart's old way in from the west road, grown over to a trail. It changes no height */
export function enginePaint(g, { stroke, disc }, P = P0) {
  disc(P.x, P.z, 17, '#300000', 4);
  { const [x, z] = engineAt(-12, 0, P); disc(x, z, 6, '#300000', 3); }
  stroke([[-468, 112], [-474, 60], [-486, 10], [-497, -40], [-506, -82], [P.x, P.z]].map(([x, z]) => ({ x, z })), 1.6, '#340000', 1.2);
}

const WOOD = [0x6f604c, 0x645644, 0x786954, 0x5a4d3d], GREY = [0x7f7668, 0x8a8172, 0x746b5e], IRON = 0x34312d, RUST = 0x5a3f2c;
const ROPE = 0x6a5a40, LEATHER = 0x4a3527, MOSS = [0x4f5e2c, 0x56662f, 0x485627], SHOT = [0x8a857a, 0x7d786e, 0x948e82], FILL = [0x7a756b, 0x6c675e, 0x847e72, 0x5f5b53];

export function buildEngine(scene, P = P0) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('engine'), M = new Mesher(3608);
  const { base, th, tail, end } = engineArm(P), c = Math.cos(th), s = Math.sin(th);
  const W = (u, v) => engineAt(u, v, P), world = (u, v, y) => { const [x, z] = W(u, v); return [x, y, z]; };
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1);
  /* a squared timber from a to b (world points), `w` across and `h` deep: a box whose own x lies along the line and own y
     is as near up as the line allows */
  const beam = (a, b, w, h, hex) => {
    _a.set(...a); _b.set(...b); _x.subVectors(_b, _a); const len = _x.length(); if (len < 1e-3) return; _x.normalize();
    _y.copy(UP).addScaledVector(_x, -UP.dot(_x)); if (_y.lengthSq() < 1e-6) _y.set(1, 0, 0); _y.normalize(); _z.crossVectors(_x, _y);
    M.ink(hex == null ? R.pick(WOOD) : hex, SURF.wood, 0.09); M.m.makeBasis(_x, _y, _z).setPosition((_a.x + _b.x) / 2, (_a.y + _b.y) / 2, (_a.z + _b.z) / 2);
    M.box(0, 0, 0, len / 2 + 0.02, h / 2, w / 2, 0, 0.9);
  };
  /* a round thing from a to b: a rope, a rod, an axle */
  const rod = (a, b, r, hex, seg = 6) => {
    _a.set(...a); _b.set(...b); _x.subVectors(_b, _a); const len = _x.length(); if (len < 1e-3) return;
    M.ink(hex, SURF.wood, 0.08); _q.setFromUnitVectors(UP, _x.normalize()); M.m.compose(_a, _q, _s); M.drum(0, 0, 0, r, r, len, seg, true, 0.95);
  };
  /* a ball of stone, `r` through */
  const ball = (x, y, z, r, hex) => {
    M.ink(hex, SURF.block, 0.1); M.m.identity(); const NA = 7, NB = 4, p = (i, j) => { const a = (i / NA) * Math.PI * 2, b = (j / NB) * Math.PI - Math.PI / 2; return [x + Math.cos(b) * Math.cos(a) * r, y + Math.sin(b) * r, z + Math.cos(b) * Math.sin(a) * r]; };
    for (let i = 0; i < NA; i++) for (let j = 0; j < NB; j++) { const A = p(i, j), B = p(i, j + 1), C = p(i + 1, j + 1), D = p(i + 1, j); if (j === 0) M.tri(A, B, C, 0.85, 1, 1); else if (j === NB - 1) M.tri(A, C, D, 1, 1, 1); else M.quad(A, B, C, D, 0.85, 1, 1, 0.85); }   /* a triangle at each pole: a quad with two corners on one point has no normal */
  };
  const piv = base + P.pivot, armAt = (u) => piv + u * Math.tan(th);   /* the arm's middle line, over the frame's u */

  /* ---- the two frames: each a sill on the ground, an upright to the axle, two raking braces, and a short cross-piece at
     the top; tied across at both ends by a sill */
  for (const sv of [-1, 1]) {
    const v = sv * P.rail;
    beam(world(-P.sill, v, base + 0.1), world(P.sill, v, base + 0.1), 0.4, 0.4);
    beam(world(0, v, base), world(0, v, piv + 0.45), 0.42, 0.42);
    for (const su of [-1, 1]) { beam(world(su * (P.sill - 0.9), v, base + 0.25), world(su * 0.25, v, piv - 0.55), 0.3, 0.3); beam(world(su * 2.1, v, base + 0.3), world(su * 2.1, v, base + 2.1), 0.22, 0.22); }
    beam(world(-1.0, v, piv - 0.7), world(1.0, v, piv - 0.7), 0.3, 0.26);
    beam(world(-0.32, v, piv + 0.45), world(0.32, v, piv + 0.45), 0.5, 0.14, IRON);   /* the iron cap the axle turns in */
    /* solid where it stands: the upright and the sill, held from the sides; the braces are left to be walked round */
    { const [x, z] = W(0, v); Z.box(x, z, 0.24, 0.24, P.yaw, base - 1, piv + 0.55); }
    { const [x, z] = W(0, v); Z.box(x, z, P.sill, 0.22, P.yaw, base - 1, base + 0.3); }
  }
  for (const su of [-1, 1]) { beam(world(su * P.sill, -P.rail - 0.4, base + 0.14), world(su * P.sill, P.rail + 0.4, base + 0.14), 0.36, 0.34); const [x, z] = W(su * P.sill, 0); Z.box(x, z, 0.2, P.rail + 0.4, P.yaw, base - 1, base + 0.3); }
  /* the axle through both frames, iron at its ends */
  rod(world(0, -P.rail - 0.45, piv), world(0, P.rail + 0.45, piv), 0.21, R.pick(WOOD), 9);
  for (const sv of [-1, 1]) rod(world(0, sv * (P.rail + 0.4), piv), world(0, sv * (P.rail + 0.52), piv), 0.26, IRON, 9);

  /* ---- the arm, wound down: deep at the axle and tapering to its tail, banded with iron, its end resting in the grass.
     It is walked from the ground to the axle and on up the short end: stood on along its top, held from the sides, in
     short pieces so the solid follows its slope */
  const hh = (u) => (u >= -1.5 ? 0.32 : lerp(0.2, 0.32, (u - tail.u) / (-1.5 - tail.u)));   /* half its depth */
  for (let u = tail.u; u < end.u - 1e-3; u += 1.2) {
    const u1 = Math.min(end.u, u + 1.2), m = (u + u1) / 2, k = hh(m);
    beam(world(u, 0, armAt(u)), world(u1, 0, armAt(u1)), lerp(0.36, 0.46, (k - 0.2) / 0.12), k * 2, R.pick(WOOD));
  }
  for (const u of [tail.u + 0.4, -6, -3, -0.7, 0.7, end.u - 0.25]) { const k = hh(u) + 0.03; beam(world(u - 0.09, 0, armAt(u - 0.09)), world(u + 0.09, 0, armAt(u + 0.09)), 0.5, k * 2, IRON); }
  const top = (u) => armAt(u) + hh(u) / c;
  for (let u = tail.u - 0.15; u < end.u + 0.15; u += 1) {
    const u1 = Math.min(end.u + 0.15, u + 1), m = (u + u1) / 2, [cx, cz] = W(m, 0), g = H(cx, cz);
    if (top(u1) < g + 0.15) continue;
    Z.box(cx, cz, (u1 - u) / 2, 0.24, P.yaw, Math.max(g - 0.5, armAt(m) - hh(m) / c - 0.05), Math.min(top(u), top(u1)) - 0.4);
    Z.floor(cx, cz, (u1 - u) / 2 + 0.02, 0.4, P.yaw, (lx) => top(m + lx));   /* wider than the beam, so a body is not tipped off it by a step to the side */
  }
  /* the windlass at the tail that wound it down: a drum between the sills with a spoked wheel at each end, and its rope,
     still taut, to an iron ring on the arm */
  { const wu = -P.sill + 0.7, wy = base + 0.85;
    rod(world(wu, -P.rail + 0.2, wy), world(wu, P.rail - 0.2, wy), 0.3, R.pick(WOOD), 10);
    for (const sv of [-1, 1]) {
      const v = sv * (P.rail - 0.3); beam(world(wu, sv * P.rail, base + 0.2), world(wu, sv * P.rail, wy + 0.2), 0.24, 0.24);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4 + 0.3; beam(world(wu + Math.cos(a) * 0.75, v, wy + Math.sin(a) * 0.75), world(wu - Math.cos(a) * 0.75, v, wy - Math.sin(a) * 0.75), 0.08, 0.08); }
    }
    M.ink(ROPE, SURF.wood, 0.08); for (let k = 0; k < 4; k++) rod(world(wu, -0.6 + k * 0.4 - 0.15, wy), world(wu, -0.6 + k * 0.4 + 0.15, wy), 0.33, ROPE, 10);
    const ru = tail.u + 1.4; rod(world(wu, 0, wy + 0.3), world(ru, 0, armAt(ru) - hh(ru)), 0.035, ROPE, 5);
    rod(world(ru - 0.12, 0, armAt(ru) - hh(ru) - 0.02), world(ru + 0.12, 0, armAt(ru) - hh(ru) - 0.02), 0.07, IRON, 6);
  }
  /* the sling: two ropes from the arm's tail to a leather pouch lying in the grass beyond it */
  { const su = tail.u - 3.2, [sx, sz] = W(su, 0.4), sy = H(sx, sz) + 0.06;
    for (const sv of [-0.25, 0.25]) rod(world(tail.u + 0.1, sv * 0.4, tail.y + 0.05), [sx + sv * 0.3, sy + 0.08, sz], 0.025, ROPE, 4);
    M.ink(LEATHER, SURF.cloth, 0.08).at(sx, sy, sz, P.yaw + 0.3).box(0, 0, 0, 0.42, 0.05, 0.3, 0, 0.95);
  }

  /* ---- the counterweight: a box of planks bound with iron, hung by two straps from a pin through the arm's short end,
     its rim high over the ground and filled with stones nearly to the top. Its walls are solid, its stones stood on */
  let chest = null;
  { const B = P.box, rim = end.y - B.hang, bot = rim - B.h, fill = rim - 0.4, [bx, bz] = W(end.u, 0);
    /* its sides stand 0.8 m over the stones' rim, as a cradle, and hold one who steps down into it off the arm; its ends
       are as high as the rim, a step up and out */
    for (const [du, dv, hu, hv, up] of [[0, -B.hv, B.hu, 0.08, 0.8], [0, B.hv, B.hu, 0.08, 0.8], [-B.hu, 0, 0.08, B.hv, 0], [B.hu, 0, 0.08, B.hv, 0]]) {
      const [x, z] = W(end.u + du, dv), y1 = rim + up; M.ink(R.pick(WOOD), SURF.wood, 0.1).at(x, (y1 + bot) / 2, z, P.yaw).box(0, 0, 0, hu + 0.02, (y1 - bot) / 2, hv + 0.02, 0, 0.9);
      if (up) Z.box(x, z, hu + 0.04, hv + 0.04, P.yaw, bot, y1);
      else { Z.box(x, z, hu + 0.04, hv + 0.04, P.yaw, bot, rim - 0.45); Z.floor(x, z, hu + 0.06, hv + 0.06, P.yaw, rim); }   /* its top under the rim's floor, so the rim is a step up out of the stones and not a wall */
      M.ink(IRON, SURF.plain, 0.06); for (const y of [bot + 0.18, y1 - 0.18]) M.at(x, y, z, P.yaw).box(0, 0, 0, hu + 0.05, 0.06, hv + 0.05, 0, 1);
    }
    M.ink(R.pick(WOOD), SURF.wood, 0.1).at(bx, bot + 0.05, bz, P.yaw).box(0, 0, 0, B.hu, 0.06, B.hv, 0, 0.9);   /* its bottom, seen from under */
    /* the stones in it, a heap of grey rubble to near the rim, stood on */
    M.ink(R.pick(FILL), SURF.block, 0.12).at(bx, fill - 0.15, bz, P.yaw).box(0, 0, 0, B.hu - 0.06, 0.15, B.hv - 0.06, 0, 0.85);
    for (let i = 0; i < 22; i++) { const u = R.range(-B.hu + 0.25, B.hu - 0.25), v = R.range(-B.hv + 0.25, B.hv - 0.25); if (Math.abs(u - P.chest.du) < 0.6 && Math.abs(v - P.chest.v) < 0.45) continue; const [x, z] = W(end.u + u, v), r = R.range(0.12, 0.24); M.ink(R.pick(FILL), SURF.block, 0.14).at(x, fill - r * 0.4, z, R.range(0, 6)).box(0, r * 0.4, 0, r * 1.2, r * 0.6, r, R.range(-0.3, 0.3), 0.8); }
    Z.floor(bx, bz, B.hu - 0.05, B.hv - 0.05, P.yaw, fill);
    Z.box(bx, bz, B.hu, B.hv, P.yaw, bot, fill - 0.3);
    /* hung from a pin through the arm's end: an iron strap down each side */
    rod(world(end.u, -B.hv - 0.25, end.y), world(end.u, B.hv + 0.25, end.y), 0.07, IRON, 6);
    /* and over the pin a block of oak shod with iron stands up off the arm's end, where the straps were braced: it stops
       one walking up the arm, who steps off it to the side and down into the box */
    { const u = end.u + 0.12, y0 = armAt(u) + hh(u) / c - 0.05, [x, z] = W(u, 0);
      M.ink(R.pick(WOOD), SURF.wood, 0.1).at(x, y0 + 0.5, z, P.yaw).box(0, 0, 0, 0.2, 0.5, 0.26, 0, 0.9); M.ink(IRON, SURF.plain, 0.06).at(x, y0 + 0.92, z, P.yaw).box(0, 0, 0, 0.22, 0.08, 0.28, 0, 1);
      Z.box(x, z, 0.24, 0.42, P.yaw, y0 - 0.6, y0 + 1.0); }
    for (const sv of [-1, 1]) beam(world(end.u, sv * (B.hv + 0.16), end.y + 0.05), world(end.u, sv * (B.hv + 0.16), rim - 0.3), 0.06, 0.14, RUST);
    /* the chest on the stones, at the far end from the axle, its front to the arm */
    { const [x, z] = W(end.u + P.chest.du, P.chest.v); chest = { id: P.id, x, z, yaw: P.yaw + Math.PI / 2, reach: P.reach }; }
  }

  /* ---- the shot: round stones stacked in a pyramid by the east frame, and three rolled off into the grass */
  { const [ox, oz] = W(2.6, P.rail + 2.6), gy = H(ox, oz), r = 0.3;
    for (let k = 0; k < 3; k++) for (let i = 0; i < 3 - k; i++) for (let j = 0; j < 3 - k; j++) {
      const du = (i - (2 - k) / 2) * 2 * r, dv = (j - (2 - k) / 2) * 2 * r, [x, z] = [ox + Math.cos(P.yaw) * du + Math.sin(P.yaw) * dv, oz - Math.sin(P.yaw) * du + Math.cos(P.yaw) * dv];
      ball(x, gy + r + k * r * 1.41, z, r, R.pick(SHOT));
    }
    Z.circle(ox, oz, 1.0, gy - 1, gy + 1.4);
    for (const [u, v] of [[5.5, 5.2], [-1.5, 4.6], [7.8, -3.4]]) { const [x, z] = W(u, v); ball(x, H(x, z) + 0.24, z, 0.3, R.pick(SHOT)); }
  }
  /* ---- a wheel of the cart it came on, fallen flat at the frame's foot, and the cart's broken axle beside it */
  { const [x, z] = W(-2.4, -P.rail - 2.6), y = H(x, z);
    M.ink(R.pick(WOOD), SURF.wood, 0.1).at(x, y + 0.02, z, 0).drum(0, 0, 0, 0.95, 0.95, 0.14, 14, true, 0.9);
    M.ink(IRON, SURF.plain, 0.06).at(x, y + 0.16, z, 0).drum(0, 0, 0, 0.22, 0.22, 0.12, 8, true, 1);
    beam(world(-4.4, -P.rail - 3.8, H(...W(-4.4, -P.rail - 3.8)) + 0.12), world(-1.0, -P.rail - 4.6, H(...W(-1.0, -P.rail - 4.6)) + 0.12), 0.2, 0.2);
    Z.circle(x, z, 0.95, y - 1, y + 0.16);
  }
  /* ---- moss on the sills, and grass grown up round their feet */
  for (let i = 0; i < 26; i++) { const sv = R.pick([-1, 1]), u = R.range(-P.sill + 0.3, P.sill - 0.3), [x, z] = W(u, sv * P.rail + R.range(-0.15, 0.15)); M.ink(R.pick(MOSS), SURF.block, 0.12).at(x, base + 0.3, z, P.yaw).box(0, 0, 0, R.range(0.15, 0.4), 0.03, 0.17, 0, 1); }
  for (let i = 0; i < 6; i++) { const u = lerp(tail.u + 0.5, -2, i / 5), [x, z] = W(u, 0); M.ink(R.pick(MOSS), SURF.block, 0.12); M.m.makeRotationY(P.yaw); M.m.multiply(new THREE.Matrix4().makeRotationZ(th)); M.m.setPosition(x, top(u) + 0.01, z); M.box(0, 0, 0, R.range(0.2, 0.45), 0.02, 0.15, 0, 1); }

  const mesh = M.mesh('engine'); scene.add(mesh);
  return { mesh, chest };
}
