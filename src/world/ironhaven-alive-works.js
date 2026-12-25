/* global THREE */
/* Ironhaven, what moves (Session 3568): the bodies of it and how each goes. Only `ironhaven-alive.js` calls this file.
   - THE GREAT HAMMER in the yard of the Hammers: its helve rocks on the axle its stone frame holds, the head comes up
     slowly and falls (`BEAT`). Its solid and the top of its head go with it.
   - THE CRANES: three in the yard, two on the quays. Each stands a while with its load on the ground, hoists it clear of
     everything it will pass over, swings, lets it down, and after a rest brings it back (`Crane`). The arm, the load
     and what can be stood on turn together.
   - THE ORE TUB: comes down the trestle from outside the wall, is turned at the turning place, crosses the stage and goes
     through the gallery into the furnace's loft, is tipped there, and is hauled back up. It stops for one in its way.
   - THE BOATS (the causeway's own meshes): each rocks and rides on the water where it floats, and lies still aground.
   - THE CLOCK on the Market Hall's tower: eight hands, set to the game's hour.
   The still half of each (frames, feet, rails) is its own piece's, which leaves out only what is drawn here. All of it
   but the tub is read off the game's clock, never counted up, so a dropped frame or a load changes nothing.
   One who stands on a thing that moves is taken along with it (`carry`). */
import { G } from '../game/ctx.js';
import { rng, smooth, lerp } from '../core/util.js';
import { CELL } from './collide.js';
import { Mesher, SURF, kitMaterial } from './kit.js';
import { cityY } from './ironhaven.js';
import { MOVES, TRESTLE } from './ironhaven-hammers.js';
import { INK, beam, rod } from './ironhaven-hammers-kit.js';
import { STRAIGHTS, trestleAt } from './ironhaven-outside-works.js';
import { JIBS } from './ironhaven-causeway.js';
import { CLOCK } from './ironhaven-lowtown-hall.js';

const HALF = Math.PI / 2, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

/* ---------------- what moves is drawn with ----------------
   The kit's surfaces are laid by where a thing is in the world, so on a thing that moves the grain would slide over
   the wood. Here it is laid by the thing's own corners instead; all else is the kit's */
let mat = null;
function material() {
  if (mat) return mat;
  mat = kitMaterial().clone(); const base = kitMaterial(), first = base.onBeforeCompile;
  mat.customProgramCacheKey = () => 'ogkit:moving';
  mat.onBeforeCompile = (sh, r) => { first(sh, r); sh.vertexShader = sh.vertexShader.replace('varying vec2 vSurf;', 'varying vec2 vSurf; varying vec3 vOwn;').replace('vSurf = aSurf;', 'vSurf = aSurf; vOwn = position;'); sh.fragmentShader = sh.fragmentShader.replace('varying vec2 vSurf;', 'varying vec2 vSurf; varying vec3 vOwn;').replace('vec3 wp = vWPos;', 'vec3 wp = vOwn;'); };
  return mat;
}
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _e = new THREE.Euler();
const made = (M, name) => { const m = M.mesh('ironhaven:' + name); m.material = material(); return m; };
/* set a mesh somewhere: turned by yaw about its upright, then by `tilt` about its own z; `tall` stretches it upward */
function put(m, x, y, z, yaw = 0, tilt = 0, tall = 1) {
  _e.set(0, yaw, tilt, 'YXZ'); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(1, tall, 1); m.matrix.compose(_p, _q, _s); m.matrixWorldNeedsUpdate = true;
}

/* ---------------- solids that move ----------------
   The zone finds a solid by the cells it was laid in, so one that moves is laid in every cell it will ever touch and
   then only told where it is */
function wide(zone, cells) { const it = { t: 1, x: 0, z: 0, hx: 1, hz: 1, c: 1, s: 0, y0: -1e9, y1: -1e9, id: zone.n++, moves: true }; for (const k of cells) { let a = zone.grid.get(k); if (!a) zone.grid.set(k, (a = [])); a.push(it); } return it; }
const around = (pts, r) => { const out = new Set(); for (const [x, z] of pts) for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) out.add(i + ',' + j); return out; };
const at = (it, x, z, yaw, hx, hz, y0, y1) => { it.x = x; it.z = z; it.c = Math.cos(yaw); it.s = Math.sin(yaw); it.hx = hx; it.hz = hz; if (y0 !== undefined) { it.y0 = y0; it.y1 = y1; } it.yaw = yaw; };
/* a top that is stood on, however hard one lands on it (not `high`: a great leap comes down half a metre a step and more) */
const top = (zone, hx, hz, y) => { const f = zone.floor(0, 0, hx, hz, 0, y); f.yaw = 0; return f; };
/* one who stands on it goes where it goes: called with where the top was, once it has been moved */
function carry(f, x, z, yaw, y) {
  const p = G.player; if (!p || p.dead || !p.grounded || G.zone !== 'ironhaven') return;
  const dx = p.pos.x - x, dz = p.pos.z - z, c = Math.cos(yaw), s = Math.sin(yaw), lx = dx * c - dz * s, lz = dx * s + dz * c;
  if (Math.abs(lx) > f.hx || Math.abs(lz) > f.hz || Math.abs(p.pos.y - (typeof y === 'function' ? y(lx, lz) : y)) > 0.3) return;
  p.pos.x = f.x + lx * f.c + lz * f.s; p.pos.z = f.z - lx * f.s + lz * f.c;
}

/* ---------------- the great hammer ---------------- */
/* a blow every `every` seconds: up over `up` of it, held, down in `fall` of it. The angles are the helve's about its axle: at rest on the bar, and raised as far as its tail's end clears the bed */
export const BEAT = { every: 5.4, up: 0.56, hold: 0.64, fall: 0.075, low: 0.074, high: -0.265 };
export const lift = (u) => (u < BEAT.up ? smooth(0, BEAT.up, u) : u < BEAT.hold ? 1 : u < BEAT.hold + BEAT.fall ? 1 - ((u - BEAT.hold) / BEAT.fall) ** 2 : 0.055 * Math.max(0, Math.sin((u - BEAT.hold - BEAT.fall) / 0.04 * Math.PI)) * (u < BEAT.hold + BEAT.fall + 0.04 ? 1 : 0));
export const STRUCK = (BEAT.hold + BEAT.fall) * BEAT.every;
export function hammer(g, zone) {
  const [x, z, yaw] = MOVES.hammer, Y = cityY(x, z) + 0.07, ax = 3, M = new Mesher(35681), K = (x0, x1, y0, y1, z0, z1) => M.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, 0, 1);
  M.at(0, -ax, 0); M.ink(INK.board, SURF.wood, 0.1); beam(M, [4.8, 2.2, 0], [-3.9, 3.7, 0], 0.7, 0.8); M.ink(INK.iron2, SURF.plain, 0.04);
  for (const t of [0.12, 0.4, 0.75]) { const p = 4.8 - 8.7 * t, q = 2.2 + 1.5 * t; K(p - 0.14, p + 0.14, q - 0.46, q + 0.46, -0.42, 0.42); }
  M.log(0, 3, 0, 0.34, 1.9, 10, HALF);
  K(-4.6, -3.1, 2.7, 4.6, -0.75, 0.75); K(-4.4, -3.3, 2.3, 2.7, -0.55, 0.55); M.ink(INK.trim, SURF.plain, 0.04); for (const y of [2.95, 4.2]) K(-4.66, -3.04, y, y + 0.16, -0.81, 0.81);   /* two bright bands on the head, so its rise is seen from the gateway */
  const m = made(M, 'hammer'), c = Math.cos(yaw), s = Math.sin(yaw), W = (u) => [x + u * c, z - u * s], h = W(-3.85), t = W(4), cells = around([h, t], 1.6), head = wide(zone, cells), tail = wide(zone, cells), f = top(zone, 0.75, 0.75, 0);
  g.add(m); let a = 9;
  const S = { m, x: h[0], z: h[1], y: Y + 1.95, Y, head, tail, floor: f, angle: 0,
    set(k) {   /* k: 0 down, 1 up */
      const v = lerp(BEAT.low, BEAT.high, k); if (Math.abs(v - a) < 1e-5) return; a = v; S.angle = v; put(m, x, Y + ax, z, yaw, v);
      const d = 3.85 * Math.sin(v), e = 4 * Math.sin(v); at(head, h[0], h[1], yaw, 0.75, 0.75, Y + 2.3 - d, Y + 4.6 - d); at(tail, t[0], t[1], yaw, 0.8, 0.4, Y + 1.8 + e, Y + 2.8 + e); at(f, h[0], h[1], yaw, 0.75, 0.75); f.y = Y + 4.6 - d;
    } };
  S.set(0); return S;
}

/* ---------------- a crane ----------------
   One round is `ROUND` seconds: the load stands, is hoisted, swung, let down, stands, and is brought back. Its two places
   and how high it is hoisted are each crane's own (`turn`, `over`) */
const ROUND = [[0, 0, 0], [9, 0, 0], [18, 0, 1], [31, 1, 1], [40, 1, 0], [51, 1, 0], [60, 1, 1], [73, 0, 1], [82, 0, 0]];
export const ROUND_S = 82;
const goes = (t, i) => { for (let k = 1; k < ROUND.length; k++) if (t <= ROUND[k][0]) { const a = ROUND[k - 1], b = ROUND[k]; return a[i] === b[i] ? a[i] : lerp(a[i], b[i], smooth(a[0], b[0], t)); } return 0; };
function yardArm(h, reach) {
  const M = new Mesher(35682); M.at(0, 0, 0); const K = (x0, x1, y0, y1, z0, z1) => M.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, 0, 1);
  M.ink(INK.timber, SURF.wood, 0.1); beam(M, [0, 0.9, 0], [0, h, 0], 0.7, 0.7); beam(M, [0.2, h * 0.32, 0], [reach, h - 0.4, 0], 0.4, 0.5); beam(M, [-1.8, h - 0.25, 0], [reach + 0.6, h - 0.25, 0], 0.45, 0.5); beam(M, [-1.6, h - 0.4, 0], [-0.1, h * 0.5, 0], 0.3, 0.3);
  M.ink(INK.iron, SURF.plain, 0.03); for (const y of [1.4, h * 0.5, h - 0.9]) K(-0.42, 0.42, y, y + 0.2, -0.42, 0.42); rod(M, [-1.7, h, 0], [0, h + 1.5, 0], 0.06); rod(M, [0, h + 1.5, 0], [reach + 0.4, h, 0], 0.06); beam(M, [0, h, 0], [0, h + 1.5, 0], 0.2, 0.2);
  M.log(reach, h + 0.1, 0, 0.42, 0.1, 10, HALF); M.log(-0.1, 1.9, 0.62, 0.62, 0.1, 10, HALF); return M;
}
/* the harbour's: the jib alone, its foot at the house's head */
const JIB = { L: 7.4, rise: 3.4 }, WET = 216.7;   /* over the lake a load is let down to a boat's rail at the highest water, no lower */
function quayArm() {
  const M = new Mesher(35683), { L, rise } = JIB, wood = 0x4a3a2a, iron = 0x1c1d20; M.at(0, 0, 0); M.ink(wood, SURF.wood, 0.06); beam(M, [0.6, 0, 0], [L, rise, 0], 0.34, 0.4); beam(M, [1.5, -2.6, 0], [L * 0.6, rise * 0.6 - 0.2, 0], 0.2, 0.22); M.ink(iron, SURF.plain, 0.02).box(L, rise - 0.1, 0, 0.3, 0.26, 0.24); M.log(L - 0.1, rise - 0.1, 0, 0.3, 0.27, 10, HALF); return M;
}
/* a crane's load: bars of iron in a chain sling, or bales in a rope one. Its foot at 0, its hook over it */
function load(kind) {
  const M = new Mesher(35684), R = rng('ironhaven:load:' + kind), iron = 0x1c1d20; M.at(0, 0, 0);
  if (kind === 'iron') { for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { M.ink(R() < 0.5 ? 0x4c3a33 : 0x3c3b3e, SURF.plain, 0.15); M.box((i - 1) * 0.24, 0.12 + j * 0.24, 0, 0.11, 0.11, 1.2, 0, 1); } }
  else { M.ink(0x7a5f3e, SURF.wood, 0.1).box(0, 0.08, 0, 0.85, 0.08, 0.85, 0, 1); for (const [x, z, h2, c] of [[-0.4, -0.4, 0.42, 0x9b8860], [0.42, -0.38, 0.5, 0x8a7a58], [0.02, 0.42, 0.46, 0xa4926c]]) { M.ink(c, SURF.thatch, 0.12).box(x, 0.16 + h2, z, 0.38, h2, 0.38, R() * 0.3, 0.8); M.ink(0x5a4a34, SURF.plain, 0.05).box(x, 0.16 + h2, z, 0.39, 0.04, 0.39, 0, 1); } }
  const H = kind === 'iron' ? 0.72 : 1.16, e = kind === 'iron' ? [[0, 0.8], [0, -0.8]] : [[0.8, 0.8], [-0.8, 0.8], [0.8, -0.8], [-0.8, -0.8]], hook = H + 0.95; M.ink(kind === 'iron' ? iron : 0x7a6a4c, SURF.plain, 0.04);
  for (const [x, z] of e) { rod(M, [x, kind === 'iron' ? H : 0.1, z], [0, hook, 0], 0.03); if (kind === 'iron') M.box(0, H / 2, z, 0.38, H / 2 + 0.03, 0.05, 0, 1); }
  M.ink(iron, SURF.plain, 0.02).box(0, hook + 0.12, 0, 0.12, 0.16, 0.05); const m = made(M, 'load:' + kind); m.userData.H = H; m.userData.hook = hook + 0.26; m.userData.hz = kind === 'iron' ? 1.2 : 0.85; m.userData.hx = kind === 'iron' ? 0.36 : 0.85; return m;
}
function chain() { const M = new Mesher(35685); M.at(0, 0, 0); M.ink(INK.iron, SURF.plain, 0.02).box(0, 0.5, 0, 0.035, 0.5, 0.035, 0, 1); const m = made(M, 'chain'); return m; }
/* o: { x, y (its foot's ground), z, yaw, turn: how far round its other place is, over: how high the load's foot is hoisted over `y`, head: the pulley's height over `y`, reach, arm(), armY, kind, phase, lows: the ground at its two places } */
function crane(g, zone, o, shapes) {
  const arm = made(o.arm(), 'crane:' + o.id), ch = new THREE.Mesh(shapes.chain.geometry, shapes.chain.material), shape = shapes[o.kind], ld = new THREE.Mesh(shape.geometry, shape.material), U = shape.userData;
  for (const m of [ch, ld]) { m.matrixAutoUpdate = false; m.castShadow = m === ld; m.receiveShadow = true; m.name = 'ironhaven:crane:' + o.id; } g.add(arm, ch, ld);
  const cells = around([[o.x, o.z]], o.reach + 1.6), box = wide(zone, cells), f = top(zone, U.hx, U.hz, 0), beamB = o.jib ? null : wide(zone, cells), beamF = top(zone, o.jib ? o.reach / 2 - 0.3 : o.reach / 2 + 1.2, o.jib ? 0.25 : 0.3, 0), mid = o.jib ? o.reach / 2 + 0.3 : (o.reach - 1.2) / 2;
  if (o.jib) { const r = JIB.rise, L = o.reach, y0 = o.armY + 0.2; beamF.y = (lx) => y0 + r * (lx + L / 2 - 0.3) / (L - 0.6); } else beamF.y = o.y + o.h;
  let last = -1;
  const C = { ...o, arm, ld, yawNow: o.yaw, up: 0, moving: 0, tip: [o.x, o.head + o.y, o.z],
    set(t) {   /* t: seconds into its round */
      if (t === last) { C.moving = 0; return; } last = t; const sw = goes(t, 1), up = goes(t, 2), yaw = o.yaw + o.turn * sw, c = Math.cos(yaw), s = Math.sin(yaw), px = o.x + c * o.reach, pz = o.z - s * o.reach, y = lerp(sw < 0.5 ? o.lows[0] : o.lows[1], o.y + o.over, up);
      C.moving = (sw !== C.sw ? 1 : 0) + (up !== C.up ? 2 : 0); C.sw = sw;
      put(arm, o.x, o.armY, o.z, yaw); put(ld, px, y, pz, yaw); put(ch, px, y + U.hook - 0.1, pz, yaw, 0, Math.max(0.05, o.y + o.head - y - U.hook + 0.1));
      const was = [f.x, f.z, f.yaw, f.y]; at(box, px, pz, yaw, U.hx, U.hz, y, y + U.H); at(f, px, pz, yaw, U.hx, U.hz); f.y = y + U.H; carry(f, ...was);
      const mx = o.x + c * mid, mz = o.z - s * mid, wb = [beamF.x, beamF.z, beamF.yaw, beamF.y]; if (beamB) at(beamB, mx, mz, yaw, o.reach / 2 + 1.2, 0.23, o.y + o.h - 0.5, o.y + o.h); at(beamF, mx, mz, yaw, beamF.hx, beamF.hz); if (yaw !== C.yawNow) carry(beamF, ...wb);
      C.yawNow = yaw; C.up = up; C.tip[0] = px; C.tip[2] = pz; C.y1 = y;
    } };
  return C;
}
export function cranes(g, zone) {
  const shapes = { iron: load('iron'), bales: load('bales'), chain: chain() }, out = [], ground = (x, z, y) => zone.groundAt(x, z, y);
  /* where a load comes down: over the highest thing under its middle and its ends */
  const low = (o, yaw, U) => { const c = Math.cos(yaw), s = Math.sin(yaw), px = o.x + c * o.reach, pz = o.z - s * o.reach; let y = -1e9; for (const v of [-U.hz, 0, U.hz]) for (const u of [-U.hx, U.hx]) y = Math.max(y, ground(px + u * c + v * s, pz - u * s + v * c, o.y + 3)); return Math.max(y + 0.04, o.jib ? WET : -1e9); };
  const add = (o) => { const U = shapes[o.kind].userData; o.lows = [low(o, o.yaw, U), low(o, o.yaw + o.turn, U)]; out.push(crane(g, zone, o, shapes)); };
  MOVES.cranes.forEach(([x, z, yaw, h, reach, turn, over], i) => { const y = cityY(x, z) + 0.07; add({ id: 'yard' + i, x, y, z, yaw, h, reach, turn, over, head: h - 0.1, arm: () => yardArm(h, reach), armY: y, kind: 'iron', phase: i * 27 }); zone.circle(x, z, 0.42, y + 0.9, y + h); });
  JIBS.forEach(([x, y, z, yaw, turn, over], i) => add({ id: 'quay' + i, x, y, z, yaw, reach: JIB.L - 0.1, turn, over, head: 4.1 + JIB.rise - 0.3, arm: quayArm, armY: y + 4.1, jib: true, kind: 'bales', phase: 11 + i * 38 }));
  return out;
}

/* ---------------- the ore tub ---------------- */
export const TUB = { down: 4.2, up: 3, wait: 7, turn: 3.2, tip: 5, out: 0.62 };
export function tub(g, zone) {
  const T = TRESTLE, S = T.stage, a0 = trestleAt(STRAIGHTS[1], TUB.out), rail = 0.13;
  /* its way: [x, y, z]; the second is the turning place, where it is turned standing */
  const P = [a0, T.b, T.hub, [T.hub[0], S.y, -311], [S.x, S.y, S.z + S.hz], [S.x, S.y, -279.6]], L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]));
  const end = L[P.length - 1], hub = L[2], yaws = [Math.atan2(-(P[1][2] - P[0][2]), P[1][0] - P[0][0]), -HALF], cells = new Set();
  const place = (s, o) => { let i = 1; while (i < P.length - 1 && s > L[i]) i++; const k = clamp((s - L[i - 1]) / (L[i] - L[i - 1]), 0, 1), a = P[i - 1], b = P[i]; o.x = lerp(a[0], b[0], k); o.y = lerp(a[1], b[1], k); o.z = lerp(a[2], b[2], k); o.pitch = Math.atan2(b[1] - a[1], L[i] - L[i - 1]); return o; }, now = {};
  for (let s = 0; s <= end; s += 3) { place(s, now); for (const k of around([[now.x, now.z]], 1.5)) cells.add(k); }
  const M = new Mesher(35686), O = new Mesher(35687); M.at(0, 0, 0); M.ink(INK.board, SURF.wood, 0.12);   /* open at the top, unlike the still ones, whose ore fills them */
  for (const e of [-1, 1]) { M.box(0, 0.62, e * 0.56, 0.85, 0.42, 0.04, 0, 0.8); M.box(e * 0.81, 0.62, 0, 0.04, 0.42, 0.52, 0, 0.8); } M.box(0, 0.24, 0, 0.8, 0.04, 0.55, 0, 1); M.ink(INK.iron, SURF.plain, 0.05).box(0, 0.16, 0, 0.7, 0.08, 0.45, 0, 1); for (const e of [-1, 1]) { M.box(0, 1.0, e * 0.58, 0.89, 0.05, 0.06, 0, 1); M.box(e * 0.83, 1.0, 0, 0.06, 0.05, 0.6, 0, 1); for (const u of [-1, 1]) M.log(u * 0.5, 0.13, e * 0.6, 0.18, 0.05, 10, HALF); }
  O.at(0, 0, 0); O.ink(INK.ore, SURF.plaster, 0.25).drum(0, 0.75, 0, 0.66, 0.2, 0.55, 8, true, 0.9); O.box(0, 0.8, 0, 0.76, 0.12, 0.51, 0, 0.9); { const R = rng('ironhaven:tub'); for (let i = 0; i < 9; i++) O.box(R.range(-0.6, 0.6), 0.98 + R() * 0.1, R.range(-0.38, 0.38), 0.13, 0.12, 0.14, R() * 3); }
  const m = made(M, 'tub'), ore = made(O, 'tub:ore'), box = wide(zone, cells), f = top(zone, 0.8, 0.55, 0); g.add(m, ore);
  const B = { m, ore, box, floor: f, s: 0, dir: 0, t: TUB.wait, full: true, turned: 0, end, hub, now, v: 0, tipped: false, held: false,
    /* `run`: whether the mine is at work. It finishes the run it is on */
    step(dt, run) {
      const p = G.player; B.tipped = false; B.held = false; let v = 0;
      if (B.dir === 0) { if (B.t > 0) B.t -= dt; else if (B.s >= end) { B.full = false; B.dir = -1; } else if (run) { B.full = true; B.dir = 1; } }
      else if (B.turning) { B.turned = clamp(B.turned + B.dir * dt / TUB.turn, 0, 1); if (B.turned === 0 || B.turned === 1) B.turning = false; }
      else {
        v = B.dir > 0 ? TUB.down : TUB.up; v *= smooth(-0.6, 5, B.dir > 0 ? Math.min(end - B.s, B.s < hub ? hub - B.s : 99) : Math.min(B.s, B.s > hub ? B.s - hub : 99)) * 0.9 + 0.1;
        /* one who stands on the rails before it is not run down */
        if (p && G.zone === 'ironhaven' && Math.abs(p.pos.y - now.y) < 1.6) { const dx = p.pos.x - now.x, dz = p.pos.z - now.z, q = place(clamp(B.s + B.dir * 2, 0, end), {}), ux = q.x - now.x, uz = q.z - now.z, l = Math.hypot(ux, uz) || 1, on = (dx * ux + dz * uz) / l, off = Math.abs(dx * uz - dz * ux) / l; if (on > 0.4 && on < 3.4 && off < 1.15) { v = 0; B.held = true; } }
        const was = B.s; B.s = clamp(B.s + B.dir * v * dt, 0, end);
        if ((was - hub) * (B.s - hub) < 0 || (B.s === hub && was !== hub)) { B.s = hub; B.turning = true; }
        if (B.dir > 0 && B.s >= end) { B.dir = 0; B.t = TUB.tip; B.tipped = true; } else if (B.dir < 0 && B.s <= 0) { B.dir = 0; B.t = TUB.wait; }
      }
      B.v = v; B.lay();
    },
    lay() {
      place(B.s, now); const yaw = lerp(yaws[0], yaws[1] < yaws[0] - Math.PI ? yaws[1] + Math.PI * 2 : yaws[1], smooth(0, 1, B.turned)), tip = B.s >= end && B.dir === 0 ? Math.sin(Math.PI * clamp(1 - B.t / TUB.tip, 0, 1)) : 0, y = now.y + rail, pitch = B.turning ? 0 : now.pitch - tip * 0.9;
      put(m, now.x, y + tip * 0.35, now.z, yaw, pitch); ore.visible = B.full && !(tip > 0.8) && !(B.s >= end && B.t < TUB.tip * 0.6); if (ore.visible) { ore.matrix.copy(m.matrix); ore.matrixWorldNeedsUpdate = true; }
      const was = [f.x, f.z, f.yaw, f.y]; at(box, now.x, now.z, yaw, 0.86, 0.6, now.y - 0.05, y + 1.05); at(f, now.x, now.z, yaw, 0.8, 0.55); f.y = y + (B.full ? 1.12 : 1.05); carry(f, ...was);
    } };
  B.lay(); return B;
}

/* ---------------- the boats ----------------
   `boats` are the causeway's (its build hands them over). A boat's height is asked by its solid and its floor too, so what it rides is added there, and one who stands in it goes with it */
export function boats(list) {
  const E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), W = new THREE.Vector3();
  const B = list.map((b, i) => { const flat = b.y, r = rng('ironhaven:boat:' + i), o = { b, w: 0.9 + r() * 0.35, ph: r() * 6.28, bob: 0, afloat: 1 }; b.y = () => flat() + o.bob; o.flat = flat; return o; });
  return { list: B, set(t, wind) {
    for (const o of B) {
      const b = o.b, y0 = o.flat(), a = clamp((y0 - (b.bed - 0.04)) / 0.25, 0, 1), aground = 1 - a * a * (3 - 2 * a), k = (1 - aground) * (0.65 + 0.35 * wind) / b.size; o.afloat = 1 - aground;
      o.bob = k * 0.06 * (Math.sin(t * o.w * 1.1 + o.ph) + 0.5 * Math.sin(t * o.w * 0.63 + o.ph * 2)); o.roll = k * (0.062 * Math.sin(t * o.w * 1.35 + o.ph) + 0.022 * Math.sin(t * 2.3 + o.ph));
      E.set(b.lean * aground + o.roll, b.yaw + k * 0.045 * Math.sin(t * 0.23 + o.ph), k * 0.024 * Math.sin(t * o.w * 0.9 + o.ph * 1.7), 'YXZ'); Q.setFromEuler(E); W.setScalar(b.size); V.set(b.x, y0 + o.bob + 0.12 * aground * b.size, b.z); b.m.matrix.compose(V, Q, W); b.m.matrixWorldNeedsUpdate = true;
    } } };
}

/* ---------------- the clock ---------------- */
export function clock(g) {
  const M = new Mesher(35688), H = []; M.at(0, 0, 0); M.ink(0x1c1d20, SURF.plain, 0.01); for (let f = 0; f < 4; f++) for (const k of [0, 1]) { H.push([f, k]); M.quad([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]); }
  const m = M.mesh('ironhaven:clock'), P = m.geometry.attributes.position, N = m.geometry.attributes.normal; m.castShadow = false; g.add(m); let last = -1;
  /* a hand: from a little behind the middle out to its point, narrower there */
  const set = (hour) => {
    const min = Math.floor(hour * 60); if (min === last) return; last = min; let o = 0;
    for (const [f, k] of H) {
      const a = k ? (min % 60) / 60 * Math.PI * 2 : (min % 720) / 720 * Math.PI * 2, len = k ? 1.3 : 0.86, w = k ? 0.075 : 0.12, yaw = f * HALF, c = Math.cos(yaw), s = Math.sin(yaw), sa = Math.sin(a), ca = Math.cos(a), zf = CLOCK.out + (k ? 0.075 : 0.06);
      const q = (r, e) => { const u = r * sa + e * ca, v = r * ca - e * sa; return [CLOCK.x + u * c + zf * s, CLOCK.y + v, CLOCK.z - u * s + zf * c]; }, A = q(-0.22, -w), B = q(-0.22, w), C = q(len, w * 0.35), D = q(len, -w * 0.35);
      for (const v of [A, B, C, A, C, D]) { P.setXYZ(o, ...v); N.setXYZ(o++, s, 0, c); }
    }
    P.needsUpdate = N.needsUpdate = true; m.geometry.computeBoundingSphere();
  };
  return { m, set, get minute() { return last; } };
}
