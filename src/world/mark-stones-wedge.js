/* global THREE */
/* The hut under the slope that lets go, and the wall (Session 4046; the Mark's piece 15). It stands at the foot of world/mark-heights-snow.js's slope, whose snow it asks two things of: `less`, how much
   of the snow comes to a place, and `more`, what is heaped there besides.

   (Session 4098: it is to be known with no card. Michael: "the wall was not as clear / intuitive. I had to look back here to know what to do.")
   SEEN       a chimney that smokes, out of a heap of snow. Over it two long walls of old masonry that lean together like a ship's bows, a line of the gate's writing running up each of them to where their point is
              gone; there a pale stone stands at the end of either, lit, and between them, where one is to stand, lies the stone itself
   ONCE       it gives the wall, and one is in the gap already, looking up the hill. A little snow comes down at once: it breaks on a raised wall, and shoves whoever has none, and comes again. The key is on the screen
   IN EARNEST somebody knocks under the snow. Then the crack opens over all of the slope (its own sign, `warn`), and all of it comes. Held till its tail is by, the wall parts it. Let go, and it goes over you: dark, a
              seventh of your health and never the last of it, and you are in the gap again with the snow lying as it lay
   FOR GOOD   `mark:stones:wedge`: the wall you raised stays, and is the wedge's point; the snow has gone by on both sides, and does ever after; the hut stands clear, and somebody is in it */
import { G, say } from '../game/ctx.js';
import { S as Save, flag, setFlag } from '../game/state.js';
import { earnStone, hasMove } from '../game/earned.js';
import { Stone } from '../game/stoneway.js';
import { Looks } from '../fx/schoolfx.js';
import { Actor } from '../actors/actor.js';
import { person } from '../actors/people.js';
import { HumanAnim } from '../actors/anim.js';
import { clamp, dampAngle, lerp, rng, sat, smooth } from '../core/util.js';
import { mapMark } from './mapmarks.js';
import { shelter } from './shelter.js';
import { gloomVolume } from '../render/gloom.js';
import { Mesher, SURF } from './kit.js';
import * as Land from './land.js';
import { S } from './mark-heights-plan.js';
import { awake } from './mark-stones-plan.js';
import { Hint, Lit } from './mark-stones-hint.js';
import { fadeTo } from '../game/play.js';
import { theirs } from '../game/challenge.js';

export const DONE = 'mark:stones:wedge', GAP = { u: 135.6, v: 18, half: 1.75 };
const ARM = { u: 147, w: 7.4, high: 3.1, thick: 0.6 }, HUT = { u: 149.6, v: 18, hu: 2.9, hv: 2.6, y: 121.6, wall: 2.35, rise: 1.9 }, SMALL = { from: 109, secs: 3.6 }, SLAB = { u: 137.3, v: 18, r: 1.6 }, FAIL = { hurt: 0.14, mp: 40 };
export const at = (u, v) => [S.x + u, S.z + v], isDone = () => !!flag(DONE);
const V3 = THREE.Vector3, _a = new V3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new V3(), _e = new THREE.Euler(), OLD = [0x6a6c70, 0x5d5f64, 0x76777a, 0x63625f], SNOW = 0xe3eaf2, WOOD = [0x4a3727, 0x54402d, 0x3f3023];
/* how far from its middle line the walls stand, at a place down the slope; and past them, how wide what they keep off is */
const wide = (u) => (u < GAP.u ? 0 : u < ARM.u ? lerp(GAP.half, ARM.w, (u - GAP.u) / (ARM.u - GAP.u)) : u < 158 ? ARM.w : ARM.w * smooth(172, 158, u));

/* ---------------- built ---------------- */
let lit = null, runs = null, snow = null, point = null, tips = [], leaf = null, balls = null, keeper = null, stone = null; const T = { state: 'idle', t: 0, once: false, held: 0, who: null, clear: 0, runs: 0, broke: 0, shoved: 0, lost: 0 };
export function* build(g, zone) {
  const H = (u, v) => Land.heightAt(S.x + u, S.z + v), M = new Mesher(4180), R = rng('mark:stones:wedge'), out = { fires: [], smokes: [], lit: [] }; snow = G.markSnow;
  /* the two walls, in courses of big stones, each length stepped down the slope; toward the gap they are broken */
  for (const s of [-1, 1]) for (let i = 0, n = 8; i < n; i++) {
    const a = i / n, b = (i + 1) / n, P = (k) => [lerp(GAP.u, ARM.u, k), GAP.v + s * lerp(GAP.half + 0.35, ARM.w + 0.3, k)], [u0, v0] = P(a), [u1, v1] = P(b), [x0, z0] = at(u0, v0), [x1, z1] = at(u1, v1), L = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(-(z1 - z0), x1 - x0), lo = Math.min(H(u0, v0), H(u1, v1)) - 1.2, top = (H(u0, v0) + H(u1, v1)) / 2 + ARM.high * (i ? 1 : 0.55) + R.range(-0.15, 0.1), c = Math.round((top - lo) / 0.62), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    M.at(cx, 0, cz, yaw); for (let j = 0; j < c; j++) { const y = lo + (j + 0.5) * (top - lo) / c, e = j % 2 ? 0.28 : 0.72, t = ARM.thick * (1.12 - 0.22 * j / c); for (const [p, q] of [[-L / 2 - 0.12, -L / 2 + L * e], [-L / 2 + L * e, L / 2 + 0.12]]) M.ink(R.pick(OLD), SURF.stone, 0.12).box((p + q) / 2, y, R.range(-0.04, 0.04), (q - p) / 2 - 0.012, (top - lo) / c / 2 - 0.01, t * R.range(0.95, 1.05)); }
    M.ink(SNOW, SURF.plain, 0.02).box(0, top + 0.06, 0, L / 2 + 0.08, 0.09, ARM.thick * 0.82); zone.box(cx, cz, L / 2 + 0.12, ARM.thick * 1.05, yaw, lo - 1, top + 0.1);
  }
  /* what is left of its point: footings in the gap, and fallen stones below it */
  for (let i = 0; i < 9; i++) { const u = GAP.u + R.range(-1.6, 0.2), v = GAP.v + (i / 8 - 0.5) * 3.4, [x, z] = at(u, v); M.at(x, H(u, v) + 0.02, z, R.range(-0.4, 0.4)).ink(R.pick(OLD), SURF.stone, 0.12).box(0, 0, 0, 0.32, 0.13, 0.26); }
  for (let i = 0; i < 9; i++) { const u = R.range(154, 163), v = GAP.v + R.range(-9, 9), [x, z] = at(u, v), k = R.range(0.35, 0.6); M.at(x, H(u, v) + k * 0.3, z, R() * 3).ink(R.pick(OLD), SURF.stone, 0.12).box(0, 0, 0, k, k * 0.55, k * 0.7, R.range(-0.25, 0.25)); zone.box(x, z, k, k * 0.7, 0, H(u, v) - 1, H(u, v) + k * 0.8); }
  /* the two pale stones at the ends of them, dressed smooth, their heads broken off slantwise; and the writing: up each of them, and along the walls to them */
  const lamp = (lit = new Lit()), run = (runs = new Lit(2.6, 9)); for (const s of [-1, 1]) {
    const u = GAP.u - 0.15, v = GAP.v + s * (GAP.half + 0.42), [x, z] = at(u, v), y = H(u, v), h = s < 0 ? 3.7 : 3.2; M.at(x, y, z).ink(0xe2d8c0, SURF.plaster, 0.05).box(0, h / 2 - 0.7, 0, 0.44, h / 2 + 0.7, 0.42).ink(0xb4ab98, SURF.plaster, 0.05).box(0, -0.2, 0, 0.56, 0.55, 0.52); for (const [dx, k] of [[-0.26, 0.42], [0.02, 0.25], [0.26, 0.1]]) M.ink(0xe2d8c0, SURF.plaster, 0.05).box(dx, h + k / 2 - 0.02, 0, 0.15, k / 2 + 0.02, 0.4); zone.box(x, z, 0.5, 0.48, 0, y - 2, y + h + 0.1);
    for (const e of [-1, 1]) lamp.line([x + e * 0.455, y + 0.5, z], [x + e * 0.455, y + h - 0.15, z], 0.2, 0.4, { side: [0, 0, 1] }); lamp.line([x, y + 0.5, z - s * 0.435], [x, y + h - 0.15, z - s * 0.435], 0.2, 0.4, { side: [1, 0, 0] });
    for (const e of [-1, 1]) { run.s = 0; const P = (k) => { const uu = lerp(ARM.u - 0.3, GAP.u + 0.5, k), vv = GAP.v + s * (lerp(ARM.w + 0.3, GAP.half + 0.35, clamp((ARM.u - uu) / (ARM.u - GAP.u), 0, 1)) + e * (ARM.thick * 1.3 + 0.05)), [px, pz] = at(uu, vv); return [px, lerp(H(ARM.u, GAP.v + s * ARM.w), H(GAP.u, GAP.v + s * GAP.half), k) + lerp(ARM.high * 0.62, 1.35, k), pz]; }; run.line(P(0), P(1), 0.2, 0.4, { side: [0, 1, 0] }); }
  }
  yield; hut(M, zone, out, H); g.add(leaf.m); g.add(M.mesh('mark:stones:wedge')); yield;
  /* the point, as you will have made it: three tall teeth of the slope's own rock, leaning up the hill, and small ones at their feet */
  { const Q = new Mesher(4181), [x, z] = at(GAP.u, GAP.v), y = H(GAP.u, GAP.v); Q.at(x, y, z, 0); for (const [dx, dz, h, w, l] of [[-0.55, 0, 3.7, 0.72, 0.42], [-0.12, -0.95, 3.2, 0.66, 0.3], [-0.12, 0.95, 3.0, 0.68, 0.32], [0.15, -1.75, 2.5, 0.5, 0.2], [0.15, 1.75, 2.6, 0.5, 0.2], [-1.25, 0.45, 1.5, 0.45, 0.4], [-1.15, -0.6, 1.2, 0.42, 0.42], [-0.9, 1.5, 1.2, 0.4, 0.35], [-0.9, -1.55, 1.35, 0.4, 0.35]]) tooth(Q, dx, dz, h, w, l, R);
    point = Q.mesh('mark:stones:point'); point.castShadow = point.receiveShadow = true; g.add(point); tips = [zone.box(x - 0.25, z, 0.6, 2.3, 0, y - 2, y + 3)]; }
  /* the slide that comes first: a few balls of snow and the smoke of them */
  { const geo = new THREE.IcosahedronGeometry(1, 1), A = geo.attributes.position; for (let i = 0; i < A.count; i++) { const k = 0.82 + 0.3 * R(); A.setXYZ(i, A.getX(i) * k, A.getY(i) * k, A.getZ(i) * k); } geo.computeVertexNormals(); balls = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0xdfe8f2, side: THREE.DoubleSide }), 34); balls.name = 'mark:stones:balls'; balls.frustumCulled = false; balls.castShadow = true; balls.visible = false; g.add(balls); balls.userData.b = Array.from({ length: 34 }, () => ({ v: R.range(-1, 1) * 3.2, lag: R() * 7, k: 0.18 + 0.5 * R() ** 2, up: R() * 6 })); }
  /* the stone lies in the gap, along the hill, and is what one stands on: the wind keeps it bare */
  { const [x, z] = at(SLAB.u, SLAB.v), y = H(SLAB.u, SLAB.v), tu = (H(SLAB.u + 1.2, SLAB.v) - H(SLAB.u - 1.2, SLAB.v)) / 2.4, tv = (H(SLAB.u, SLAB.v + 1.2) - H(SLAB.u, SLAB.v - 1.2)) / 2.4, top = (px, pz) => y + 0.1 + tu * (px - x) + tv * (pz - z); T.top = top;
    stone = earnStone({ id: 'mark:stones:wall', zone: 'mark', x, z, y: y - 0.15, yaw: 0, move: 'cloch:guard', form: 'flat', size: SLAB.r, thick: 0.5, grown: 0.2, parent: g, heart: [x, y + 0.3, z], r: 2.6, when: awake, off: () => hasMove('cloch', 'guard') /* (one stands on it with all of the hill coming: it asks nothing more) */, then: () => { T.t = 0; } }); stone.g.rotation.set(0, 0, 0); stone.g.quaternion.setFromUnitVectors(_a.set(0, 1, 0), _s.set(-tu, 1, -tv).normalize());
    const f = zone.floor(x, z, SLAB.r, SLAB.r, 0, (a, b) => 0.1 + y + tu * a + tv * b); f.in = (a, b) => a * a + b * b < SLAB.r * SLAB.r; lamp.ring(x, z, (a, b) => top(a, b) + 0.02, SLAB.r + 0.14, 0.05).ring(x, z, (a, b) => top(a, b) + 0.02, SLAB.r - 0.1, 0.03); lamp.mesh('mark:stones:lit', g); run.mesh('mark:stones:lit', g); }
  const n = snow.land.length; snow.less = new Float32Array(n).fill(1); snow.more = new Float32Array(n); keeper = new Keeper(); G.actors.push(keeper); put(); yield; return out;
}
function tooth(M, x, z, h, w, lean, R) { const n = 6, ring = (k, y) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + 0.3, r = w * k * (0.85 + 0.3 * ((i * 7 + Math.round(h * 10)) % 5) / 5); return [x - lean * y + Math.cos(a) * r, y, z + Math.sin(a) * r * 1.15]; }), L = [ring(1.15, -1.2), ring(1, h * 0.35), ring(0.72, h * 0.75), ring(0.3, h)]; for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n; M.ink([0x7a7164, 0x716859, 0x82796c, 0x6a6257][(i + j) % 4], SURF.plaster, 0.1).quad(L[j][k], L[j][i], L[j + 1][i], L[j + 1][k]); } for (let i = 1; i + 1 < n; i++) M.tri(L[3][0], L[3][i + 1], L[3][i]); void R; }
/* a refuge of thick stone, its floor level and its foot let down the slope; its door in the side, on a step of its own; a hearth against the hill */
function hut(M, zone, out, H) {
  const { u, v, hu, hv, y, wall, rise } = HUT, [x, z] = at(u, v), t = 0.42, D = { u: -1.35, w: 0.62, h: 1.95 }; M.at(x, y, z, 0);
  const block = (cx, cz, hx, hz, y0, y1, solid = true) => { const n = Math.max(1, Math.round((y1 - y0) / 0.46)); for (let j = 0; j < n; j++) { const m = Math.max(1, Math.round(Math.max(hx, hz) / 0.5)), long = hx > hz; for (let i = 0; i < m; i++) { const a = -1 + (i * 2 + 1 + (j % 2 ? 0.35 : -0.2) * (i && i < m - 1 ? 1 : 0)) / m, l = 1 / m, e = 0.008 * ((i * 2 + j) % 5); M.ink(OLD[(i * 3 + j * 5) % 4], SURF.stone, 0.12).box(cx + (long ? a * hx : 0), y0 + (j + 0.5) * (y1 - y0) / n, cz + (long ? 0 : a * hz), long ? l * hx + 0.05 : hx + e, (y1 - y0) / n / 2, long ? hz + e : l * hz + 0.05); } } if (solid) zone.box(x + cx, z + cz, hx, hz, 0, y + y0, y + y1); };
  block(-hu, 0, t, hv + t, -1, wall); block(hu, 0, t, hv + t, -4.6, wall); block(0, -hv, hu + t, t, -4.2, wall); const a = D.u - D.w, b = D.u + D.w; block((-hu + a) / 2, hv, (a + hu) / 2, t, -2, wall); block((b + hu) / 2, hv, (hu - b) / 2, t, -4.2, wall); block(D.u, hv, D.w, t, D.h, wall); block(D.u, hv, D.w, t, -2.4, -0.02, false);
  for (const e of [-1, 1]) { const f = [e * (hu + t * 0.6), wall, -hv - t], h = [e * (hu + t * 0.6), wall, hv + t], k = [e * (hu + t * 0.6), wall + rise, 0]; M.ink(OLD[1], SURF.stone, 0.1); e > 0 ? M.tri(h, f, k) : M.tri(f, h, k); }
  M.ink(0x4a4c51, SURF.slab, 0.1).roof(0, wall, 0, hu + 0.75, hv + 0.75, rise, 0, WOOD[0]); { const n = 6; for (let j = 0; j < n; j++) zone.box(x, z, hu + 0.7, (hv + 0.75) * (1 - (j + 0.35) / n), 0, y + wall + rise * j / n, y + wall + rise * (j + 0.8) / n + 0.12); }
  M.ink(0x55514a, SURF.stone, 0.1).box(0, -0.12, 0, hu - 0.36, 0.12, hv - 0.36); zone.floor(x, z, hu + 0.1, hv + t, 0, y); 
  /* the step before the door, built out over the slope */
  block(-1.2, hv + 1.35, 1.75, 0.95, -3.4, -0.08); M.ink(0x5a5c60, SURF.stone, 0.1).box(-1.2, 0, hv + 1.36, 1.8, 0.035, 1.0); zone.floor(x - 1.2, z + hv + 1.3, 1.78, 1.05, 0, y + 0.03); M.ink(SNOW, SURF.plain, 0.02).box(-2.2, 0.02, hv + 1.7, 0.7, 0.05, 0.55);
  /* inside: the hearth and its chimney, a bed, a bench, wood, what is hung to dry */
  block(-hu + 0.75, 0, 0.42, 0.85, 0, 0.3); for (const s of [-1, 1]) block(-hu + 0.72, s * 0.95, 0.42, 0.24, 0, 1.45); block(-hu + 0.72, 0, 0.46, 1.2, 1.45, 1.8); block(-hu + 0.6, 0, 0.36, 0.62, 1.8, wall + rise + 2.6); M.ink(SNOW, SURF.plain, 0.02).box(-hu + 0.6, wall + rise + 2.65, 0.44, 0.38, 0.06, 0.18);
  M.ink(WOOD[2], SURF.wood, 0.14).log(-hu + 0.82, 0.38, -0.12, 0.09, 0.4, 7, 1.3).log(-hu + 0.8, 0.4, 0.16, 0.08, 0.42, 7, 1.8); M.ink(0xff8a30, SURF.ember, 0.1).box(-hu + 0.8, 0.33, 0, 0.2, 0.05, 0.34); out.fires.push({ x: x - hu + 0.82, y: y + 0.42, z, r: 0.85, dark: 1 }); out.smokes.push({ x: x - hu + 0.6, y: y + wall + rise + 2.7, z, k: 1.4 });
  M.ink(WOOD[0], SURF.wood, 0.12).box(1.35, 0.34, -hv + 0.95, 1.05, 0.08, 0.48); for (const e of [-0.95, 0.95]) M.box(1.35 + e, 0.24, -hv + 0.95, 0.07, 0.24, 0.48); M.ink(0x6a3a32, SURF.cloth, 0.1).box(1.35, 0.48, -hv + 0.95, 0.98, 0.07, 0.44); M.ink(0xb8b0a0, SURF.cloth, 0.08).box(2.1, 0.6, -hv + 0.95, 0.24, 0.07, 0.34); zone.box(x + 1.35, z - hv + 0.95, 1.08, 0.5, 0, y - 1, y + 0.54);
  M.ink(WOOD[1], SURF.wood, 0.12).box(0.1, 0.42, 1.25, 0.24, 0.05, 0.75); for (const e of [-0.6, 0.6]) M.box(0.1, 0.2, 1.25 + e, 0.2, 0.2, 0.05); zone.box(x + 0.1, z + 1.25, 0.24, 0.75, 0, y - 1, y + 0.47); for (let i = 0; i < 11; i++) M.ink(WOOD[i % 3], SURF.wood, 0.14).log(hu - 0.55, 0.13 + 0.2 * (i % 4), hv - 0.75 + 0.2 * Math.floor(i / 4) - 0.02, 0.1, 0.42, 7, Math.PI / 2); zone.box(x + hu - 0.6, z + hv - 0.65, 0.35, 0.45, 0, y - 1, y + 0.85);
  for (const e of [-1.7, 0, 1.7]) M.ink(WOOD[0], SURF.wood, 0.12).box(e, wall - 0.06, 0, 0.09, 0.09, hv); for (let i = 0; i < 4; i++) M.ink([0x7a4a3a, 0x8a7a5a, 0x5a6a4a, 0x7a4a3a][i], SURF.cloth, 0.12).box(0.05, wall - 0.42, -1.2 + i * 0.3, 0.05, 0.24, 0.07); void H;
  shelter({ id: 'mark:stones:hut', zone: 'mark', kind: 'stone', x, z, yaw: 0, hx: hu + 0.4, hz: hv + 0.4, top: y + wall, rise }); gloomVolume({ zone: 'mark', x, z, hx: hu + 0.1, hz: hv + 0.1, top: y + wall + rise, floor: y - 0.5, dark: 0.3, mouth: [x + D.u, z + hv], ramp: [0.3, 3] });
  /* its door: shut and buried, or open against the wall */
  leaf = { u: x + a, z: z + hv + t + 0.05, y, w: D.w * 2, h: D.h, box: zone.box(x + D.u, z + hv, D.w, 0.12, 0, y - 1, y + D.h) }; M.at(0, 0, 0);
  const L = new Mesher(4183); for (let i = 0; i < 4; i++) L.ink(WOOD[i % 3], SURF.wood, 0.12).box(0.16 + i * 0.31, D.h / 2, 0, 0.15, D.h / 2 - 0.02, 0.045); for (const h of [0.4, 1.5]) L.ink(0x2f3034, SURF.plain, 0.05).box(0.58, h, 0.055, 0.56, 0.05, 0.015); leaf.m = L.mesh('mark:stones:leaf'); leaf.m.position.set(leaf.u, y, leaf.z); leaf.m.matrixAutoUpdate = true;
}

/* ---------------- one who was under it ---------------- */
const LOOK = { fair: 0.3, faceSeed: 27, skin: 0xc79a78, hair: 0x9a9288, hairStyle: 'short', beard: 0x9a9288, tunic: 0x4a5a5e, sleeve: 0x5a6a6c, trousers: 0x3a3028, boots: 0x2a2018, leather: 0x4a3420, trim: 0xb8a888, mantle: 0x5e4a36, skirt: 'tunic', bulk: 1.04 };
class Keeper extends Actor {
  constructor() { const [x, z] = at(HUT.u - 1.0, HUT.v - 0.1); super({ id: 'mark:stones:keeper', team: 'folk', name: '', zone: 'mark', x, z, hp: 999, scale: 1 }); this.rig = person(LOOK, { id: 'mark-stones-keeper' }); this.anim = new HumanAnim(this.rig, { scale: 1, r: rng('mark:stones:keeper') }); this.pos.set(x, HUT.y, z); this.yaw = Math.PI / 2; this.rig.root.visible = false; G.scene.add(this.rig.root); }
  update(dt) {
    const p = G.player, d = Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z), dy = Math.abs(p.pos.y - this.pos.y), on = G.zone === 'mark' && isDone() && d < 90; this.rig.root.visible = on; if (!on) return;
    const by = d < 6 && dy < 2 && !p.dead; if (d < 0.8 && dy < 2 && !p.dead) { const k = (0.8 - d) / (d || 1); p.pos.x += (p.pos.x - this.pos.x) * k; p.pos.z += (p.pos.z - this.pos.z) * k; }
    this.yaw = dampAngle(this.yaw, by && (d > 1 || G.talking) ? Math.atan2(-(p.pos.x - this.pos.x), -(p.pos.z - this.pos.z)) : Math.PI / 2, 3, dt); const s = this.st; s.x = this.pos.x; s.y = HUT.y; s.z = this.pos.z; s.yaw = this.yaw; s.vx = s.vz = s.vy = 0; s.mode = 'move'; s.u = 0; s.armed = s.block = false; s.action = null; s.gesture = by ? null : 'warm'; s.look = by ? p.headPos(_a) : null; this.anim.update(dt, s);
  }
}

/* ---------------- the snow at it ---------------- */
const STEP = 2, U0 = -6, V0 = -54, W = (S.run + 8 - U0) / STEP + 1, near = []; const corners = () => { if (!near.length) for (let k = 0; k < snow.land.length; k++) { const u = U0 + (k % W) * STEP, v = V0 + Math.floor(k / W) * STEP; if (u > 130 && Math.abs(v - GAP.v) < 13) near.push([k, u, v]); } return near; };
/* `kept`, 0 to 1: how much is kept off behind the walls. `heap`: how much of what buried the hut still lies there */
function set(kept, heap) {
  if (T.kept === kept && T.heap === heap) return; T.kept = kept; T.heap = heap;
  for (const [k, u, v] of corners()) { const q = Math.abs(v - GAP.v), w = u < 146 ? Math.max(3.4, wide(u)) : wide(u) /* (a grid step more than the gap: its corners are 2 m apart) */; snow.less[k] = Math.min(smooth(1.9, 3.6, Math.hypot(u - SLAB.u, v - SLAB.v)) /* (the stone in the gap is blown bare, whatever lies round it) */, 1 - kept * (u > GAP.u - 2.4 ? smooth(w + 1.2, w - 0.8, q) : 0));
    const top = u < 153 ? lerp(127.0, HUT.y + HUT.wall + HUT.rise + 0.55, smooth(138, 146, u)) : 1e9, deep = u < 153 ? top - snow.land[k] : lerp(8.6, 0, smooth(151, 163, u)); snow.more[k] = heap * Math.max(0, deep) * smooth(140, 143.5, u) * smooth(6.6, 3.6, q); }
  if (snow.state !== 'run') { snow.lay(); }
}
function stand() { const d = isDone(); point.visible = d; for (const b of tips) b.dead = !d; leaf.box.dead = d; if (leaf.m) leaf.m.rotation.y = d ? -2.9 : 0; }
/* as the save has it */
function put() { T.back = T.lost = T.knock = 0; T.who = Save.w; T.state = 'idle'; T.t = 0; T.once = false; T.held = 0; T.clear = 1; T.kept = -1; set(isDone() ? 1 : 0, isDone() ? 0 : 1); stand(); balls.visible = false; }

/* ---------------- what happens in the gap ---------------- */
const inGap = (p, more = 0) => { const u = p.pos.x - S.x, v = p.pos.z - S.z - GAP.v; return u > GAP.u - 0.9 - more && u < GAP.u + 3.6 + more && Math.abs(v) < GAP.half + more; }, up = (p) => Stone.walls && Stone.up > 0.5 && p.fx < UPHILL, UPHILL = -0.35;
export const Wedge = { T, GAP, HUT, get stone() { return stone; }, up, inGap };
const spray = (n, k) => { const [x, z] = at(GAP.u - 0.4, GAP.v), y = Land.heightAt(x, z); for (let i = 0; i < n; i++) { const s = Math.random() < 0.5 ? -1 : 1; G.fx?.soft.emit(x + Math.random(), y + Math.random() * 1.8, z + s * Math.random() * 1.6, 1 + Math.random() * 3, (1.5 + Math.random() * 4) * k, s * (2 + Math.random() * 6) * k, 0.9 + Math.random() * 0.7, 0.35, 0.94, 0.96, 1, 0.55, 5, 0.5, 1.2); } };
const KEY = ['Hold right click', 'Hold LB'], idle = { t: 0 };
/* what is asked of whoever is there, and what is lit for it */
function guide(dt, p, d) {
  const done = isDone(), had = hasMove('cloch', 'guard'), wants = !done && awake(), in_ = inGap(p, 0.3); idle.t = wants && d < 40 && !in_ ? idle.t + dt : 0; lit.call(wants, d, dt, idle.t); if (done) lit.to(0.35, dt); runs.call(wants && T.state !== 'great', d, dt, idle.t);
  if (!wants || d > 34 || Math.abs(p.pos.y - T.top(p.pos.x, p.pos.z)) > 12) return; const turned = p.fx > UPHILL, w = Stone.up > 0.5;
  if (!had) { if (d > 3.2) Hint.ask('', '', 'Go to the lit stone, between the two walls'); return; } if (!in_) { if (T.state !== 'great' || snow.state !== 'run') Hint.ask('', '', 'Stand on the lit stone, between the two walls'); }
  else if (turned) Hint.ask('Mouse', 'RS', 'Turn and look up the slope');
  else if (T.state === 'great') { if (w) Hint.ask('', '', 'Keep holding!'); else Hint.ask(...KEY, 'All of it is coming. Your wall will turn it'); }
  else if (T.once) { if (T.knock) Hint.ask('', '', 'Somebody is knocking, under the snow'); }
  else Hint.ask(...KEY, w ? 'Keep it up. The snow breaks on it' : 'A wall comes up before you, and the snow breaks on it');
}
export function tick(dt, p) {
  if (!snow || G.zone !== 'mark') return; if (T.who !== Save.w) put(); const d = Math.hypot(p.pos.x - S.x - GAP.u, p.pos.z - S.z - GAP.v); if (d < 160) guide(dt, p, d); if (isDone()) { if (T.clear < 1) { T.clear = Math.min(1, T.clear + dt / 2.2); set(1, 1 - T.clear); } return; }
  if (T.back) return; if (d > 90 && T.state !== 'great') { T.state = 'idle'; T.once = false; balls.visible = false; return; } const in_ = inGap(p) && !p.dead; T.t += dt;
  if (in_ && T.state !== 'great' && p.mp < p.mpMax && hasMove('cloch', 'guard')) p.mp = Math.min(p.mpMax, p.mp + 30 * dt); /* (the stone under you gives back what it takes; Session 4099) */
  if (T.state === 'idle') {
    if (!(in_ && p.grounded && hasMove('cloch', 'guard') && !p.rapt)) { T.t = 0; T.knock = 0; } else if (snow.state !== 'set') { snow.quick = 60; T.t = 0; } else if (!T.once) { if (T.t > 0.6) { T.t = 0; T.state = 'small'; say('snow_creak', p.pos, 0.9); snow.roll(3, 0.6); } }
    else { if (!T.knock && T.t > 0.9 && !T.lost) { T.knock = 1; knock(); } if (T.t > (T.lost ? 1.4 : 3.6)) { T.t = 0; T.knock = 0; T.state = 'great'; T.held = T.slip = 0; snow.start(p, GAP.v); set(1, 1); } }
  }
  else if (T.state === 'small') small(p, in_);
  else if (T.state === 'great') great(dt, p, in_);
}
/* somebody is alive down there: three knocks, through a roof and two metres of snow */
function knock() { const [x, z] = at(HUT.u, HUT.v); G.sound?.play('door_knock', { vol: 1.1, pitch: 0.6, at: _a.set(x, HUT.y + HUT.wall + 1.5, z), carry: [16, 90] }); snow.puff(x, HUT.y + HUT.wall + HUT.rise + 0.8, z, 4, 0.5); }
/* the little one: it comes to the gap in `secs`, and breaks on a wall or on you */
function small(p, in_) {
  const k = T.t / SMALL.secs, u = lerp(SMALL.from, GAP.u - 0.6, k ** 1.35); balls.visible = true;
  if (k < 1) { if (Math.random() < 0.5) { const [x, z] = at(u, GAP.v + (Math.random() - 0.5) * 5); snow.puff(x, Land.heightAt(x, z) + 0.8, z, 2, 1.6, 6); } if (T.t % 0.5 < 0.02) say('snow_roar', p.pos, 0.35); }
  balls.userData.b.forEach((b, i) => { const q = Math.min(u, GAP.u + 5) - b.lag, on = q > SMALL.from - 6 && k < 1.02, [x, z] = at(q, GAP.v + b.v * (0.55 + 0.45 * sat((GAP.u - q) / 20))), s = on ? b.k : 0.0001; _m.compose(_a.set(x, Land.heightAt(x, z) + 0.5 + b.k * 0.6 + Math.abs(Math.sin(q * 0.6 + b.up)) * 0.5, z), _q.setFromEuler(_e.set(0, 0, -q / b.k)), _s.set(s, s, s)); balls.setMatrixAt(i, _m); }); balls.instanceMatrix.needsUpdate = true;
  if (k < 1) return; balls.visible = false; spray(46, 0.8); G.cam?.shake(0.3); say('body_land', p.pos, 0.9); T.t = 0; T.state = 'idle';
  if (in_ && up(p)) { T.once = true; T.broke++; Stone.shake = 0.16; G.sound?.play('rock_hit', { vol: 0.9, at: p.pos }); Looks.stone(_a.set(p.pos.x - 1, p.pos.y + 1, p.pos.z), 10); } else if (in_) { T.shoved++; p.vel.x += 3.5; say('hurt', p.pos, 0.5); T.t = -0.6; }
}
/* all of it. What is behind the wall is out of it for as long as the wall stands there */
function great(dt, p, in_) {
  const s = snow; if (T.held <= 0.8 && !in_ && s.state === 'run' && (s.held || s.front > GAP.u - 2.5)) { T.state = 'idle'; T.held = 0; T.t = 0; set(0, 1); return; } if (s.state === 'warn' || (s.state === 'run' && s.front < GAP.u - 2.5)) return; const wall = in_ && up(p) && !s.held, holds = wall || (in_ && !s.held && T.slip < 0.5); T.slip = wall ? 0 : T.slip + dt;
  if (s.state === 'run' && s.tail < GAP.u + 5) {
    if (holds) { T.held += dt; set(1, 1 - 0.7 * sat(T.held / 3)); Stone.shake = 0.1; if (!Stone.S.free) { p.mp = Math.max(6, p.mp - 5 * dt); p.mpT = G.t; } spray(Math.ceil(dt * 260), 1); G.cam?.shake(0.12); if ((T.hit = (T.hit || 0) - dt) < 0) { T.hit = 0.28; G.sound?.play('rock_hit', { vol: 0.6, pitch: 0.8, at: p.pos }); Looks.stone(_a.set(p.pos.x - 1, p.pos.y + 1, p.pos.z), 6); } }
    else back(p); return;
  }
  if (T.held > 0.8) { T.runs++; T.clear = 0.3; T.state = 'idle'; p.pos.x = Math.max(p.pos.x, S.x + GAP.u + 0.85); setFlag(DONE); stand(); Stone.up = 0; Stone.slabT = G.t; Looks.landed(p.pos.x - 1.1, p.pos.y, p.pos.z, 2.4); G.sound?.play('rock_rise', { vol: 1.3, pitch: 0.7, at: p.pos }); G.cam?.shake(0.5); G.emit('note', 'Your wall stands. The old wedge has its point again.'); G.emit('save'); }
  else { T.state = 'idle'; T.held = 0; T.t = 0; set(0, 1); s.quick = 60; }
}
/* it has gone over you: dark, and there you are again, with the snow lying as it lay. It costs, and never kills */
function back(p) {
  T.back = 1; T.lost++; T.held = 0; if (Stone.up > 0.1) Stone.fallSlab(p); spray(90, 1.2); G.control = false; p.hp = Math.max(1, p.hp - p.hpMax * FAIL.hurt * theirs()); G.emit('playerHurt'); say('hurt', p.pos); say('body_land', p.pos, 1); G.cam?.shake(0.8);
  fadeTo(1, 0.22, () => { const s = snow, [x, z] = at(SLAB.u + 0.5, SLAB.v); s.to('settle'); s.k = 0.999; s.quick = 1e4; s.front = s.tail = -1; s.held = null; T.state = 'idle'; T.t = 0; T.back = 0; set(0, 1); p.vel.set(0, 0, 0); p.pos.set(x, T.top(x, z), z); p.yaw = Math.PI / 2; p.mp = Math.max(p.mp, Math.min(p.mpMax, FAIL.mp)); G.cam.snap(p); G.control = true; fadeTo(0, 0.6); });
}
mapMark('mark', 'The Snow Wedge', ...at(HUT.u, HUT.v), 'post', { small: true, at: 'at the hut under the slope', near: 30 });

