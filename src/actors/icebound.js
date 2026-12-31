/* global THREE */
// The thing in the ice (Session 3840). Michael's A on DECISION #3389, 28 Dec 2026: "It fights from behind the walls: You see its shadow
// circle you inside the ice, and an arm smashes through wherever you stand too close. You hurt the arms. Only at the end does it come out whole."
// Its body is icebound-body.js, the hall and what breaks in it world/icebreak.js, how the ice shows it render/icewall.js. On its test links only (game/shipjumps.js).
//
// The one thing no other enemy does: IT IS IN THE ROOM'S WALLS, and what it does to you it does to the room. It is read from three things and never from the floor:
//   the shadow   goes round one in the ice, behind the walls and under the floor. Where it means to strike it stops, and draws near: it goes from a smear to a thing with an edge
//   the ice      white lines run out over it from the place, for a second and more, with a groan from that side. Where there is a hole already there is no crack: the day goes out of the hole
//   the arm      comes through, down on where one stood as it began, and goes into the floor. It is fast there. That is when it is hurt
// The opening is its own: it is held by what it has broken. It pulls; the ice about its hand creaks and it shakes (`warn`), and then it has it out, and
// throws off whoever is still there. One who strikes on through that is thrown every time, and the harder it is hurt the sooner it pulls (`cap`).
//   Away from the walls one is over the floor, which is ice too (`under`). Behind a pillar one is behind a pillar, once: the arm brings it down and is held under it for longer.
//   At a third of its health it goes away. The hall goes dark. Then the far wall opens, and it is not what its shadow was.
//   Out, it is held by what it breaks as before: the clear ice in the middle is thin, and a great hand that comes down there goes through, and its head comes down with
// it. A pillar it runs at holds it too. Anywhere else it is on hard floor and has its hand back at once. So the middle, the one place that had
// nothing to stand behind, is where it is beaten.
// It is as blind outside as it was within, and nothing it does is meant: it is a force, as a flood is.
//
// Its size is its own answer to a blade, an arrow, a body and the view (`swept`, `within`, `shove`, `eye`, `aimAt`), as the stone giant's is. Every number of a place is
// in the ice's own numbers (world/seaice.js: `into`, `out`). Every roll that decides anything is off a seeded stream; every time is the game's; nothing of it is saved. Every
// number is a first guess but where the entry says it was measured.
import { G, say } from '../game/ctx.js';
import { strike, targets } from '../game/combat.js';
import { WAR } from '../game/war.js';
import { S } from '../game/state.js';
import { throwDown } from './clearing.js';
import { FALLS, ICE_U } from '../render/icewall.js';
import { HALL, TURN, floorOf, iceAt, into, out } from '../world/seaice.js';
import { Break, LAST, bearing, wallAt } from '../world/icebreak.js';
import { ARM, ARMN, Body, GREAT, SPN } from './icebound-body.js';
import { JAWS, jaws } from './icebound-jaws.js';
import { readyVoice } from './icebound-voice.js';
import { angDelta, clamp, damp, lerp, rng, sat, smooth, TAU } from '../core/util.js';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0), D = Math.PI / 180, _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _q = new V3(), _pa = new V3(), _pm = new V3();
export const IB = {
  hp: 980, two: 0.72, out: 0.36, cap: 0.078, capOut: 0.1,
  gap: [1.5, 2.3], gap2: [0.9, 1.5], gapOut: [0.7, 1.2], pace: 15, near: 9.6,
  soft: { arm: 0.3, head: 0.3, shot: 0 /* (an arrow or a dart goes in where a blade does not reach: measured, so that all of them win as often) */, moving: 0.68, skull: 0.62, mouth: 0.08, great: 0.62, small: 0.62, back: 0.8 }, warn: 0.85, mend: 0.012, lost: 8, walk: 2.3, turn: 0.62, thin: 10.5, hump: 7.4,
};
export const ICEBOUND = { hid: (f) => f.ai !== 'fight' /* not shown till then: game/ctx.js, `shown` */, hp: IB.hp, power: 26, posture: 1e9, armor: 0.5, poise: 1, radius: 0.6, height: 2, mass: 90, walk: 1, run: 1, fight: 1, turn: 1, sight: 40, leash: 1e9, keep: 4, gap: [1, 1], moves: [], staggerDur: 2, idle: 'stand', voice: null, dies: 'ib_far', bloodless: true, metal: false, name: 'The Thing in the Ice', unique: true, loot: [['ember', 1, 5]], gold: [0, 0], think: mind };
/* where it stands on its links: the far wall, where it always was */
export const iceboundRow = () => { const [x, z] = out(1, -36); return { id: 'icebound:0', kind: 'icebound', zone: 'sea', x, z, y: 3.4, yaw: 0, at_: S.w.flags.icebound }; };

const no = { unblockable: true, parry: false, big: true, heavy: true };
const SHARDS = { name: 'ib_shards', parry: false, big: true, dmg: 0.8, post: 1.5, stop: 0.06 }, SLAM = { ...no, name: 'ib_slam', dmg: 1.55, post: 3, stop: 0.12 }, WRENCH = { ...no, name: 'ib_wrench', dmg: 1.25, post: 2.5, stop: 0.1 }, UPW = { ...no, name: 'ib_up', dmg: 1.5, post: 3, stop: 0.12 }, LASH = { ...no, name: 'ib_lash', dmg: 1.4, post: 2.5, stop: 0.1 }, RAKE = { ...no, name: 'ib_rake', dmg: 1.4, post: 2.5, stop: 0.1 }, SPEAR = { ...no, name: 'ib_spear', dmg: 1.05, post: 1.5, stop: 0.07 }, POUND = { ...no, name: 'ib_pound', dmg: 1.75, post: 3, stop: 0.14 }, SWIPE = { name: 'ib_swipe', parry: false, big: true, dmg: 1.2, post: 2, stop: 0.08 }, LUNGE = { ...no, name: 'ib_lunge', dmg: 1.7, post: 3, stop: 0.14 }, DROP = { ...no, name: 'ib_drop', dmg: 1.7, post: 3, stop: 0.14 }, OUTB = { ...no, name: 'ib_out', dmg: 1.2, post: 3, stop: 0.12 };
const KNOCK = { fling: 7, up: 4.6, lie: 0.7, rise: 0.9 }, LIGHT = { fling: 5, up: 3.6, lie: 0.45, rise: 0.8 }, HIGH = { fling: 4, up: 8.5, lie: 0.7, rise: 0.9 }, FAR = { fling: 11, up: 5, lie: 0.8, rise: 1 };
/* through the walls. `at`: from when it has stopped there to when it is through; `lock`, how long before that it stops following; `down`, how long the hand then takes; `hold`, how long it is fast */
export const BLOWS = {
  wall: { at: 1.75, old: 1.2, lock: 0.34, down: 0.3, r: 1.8, hold: 4.7, holdOld: 3.9, under: 6.6, reach: [2.6, 9.2] },
  under: { at: 1.7, lock: 0.45, r: 2.1, fall: 1.15, flock: 0.42, hold: 4.1, reach: [3.6, 8.6], w: 1.15 },
  rake: { at: 1.35, sweep: 0.8, from: -1.25, to: 1.2, r0: 1.4, r1: 9.9, over: 0.62, hold: 3.6 },
};
/* and out of them */
export const MOVES = {
  pound: { at: 1.3, lock: 0.36, r: 2.4, hold: 1.5, thin: 5.6, reach: [5, 15.5], back: 0.9 },
  swipe: { at: 1.0, end: 1.4, dur: 2.7, r0: 3.5, r1: 13.2, half: 1.05 },
  lunge: { at: 1.25, lock: 0.32, run: 0.42, far: 17, r: 2.0, lie: 1.7, held: 5.6 },
  drop: { at: 1.15, r: 6.6, dur: 3.0 },
  rain: { at: 0.95, dur: 2.6 },
};

/* ---------------- small things ---------------- */
const loc = (o, v) => { const [x, z] = into(o.pos.x, o.pos.z); return v.set(x, o.pos.y, z); };
const sea = (v, o) => { const [x, z] = out(v.x, v.z); return o.set(x, v.y, z); };
/* what comes out of its throat is heard over the whole of the hall, and what its hands do as anything else is (Session 3963) */
const FULL = { ib_scream: 1.35, ib_roar: 1.1, ib_draw: 1.3, ib_lunge: 1.1, ib_cry: 1 }, cry = (k, p, v = 1) => { sea(p, _q); if (FULL[k]) G.sound?.play(k, { at: _q, vol: v * FULL[k], carry: [55, 220] }); else say(k, _q, v); };
const shake = (p, k, far = 30) => { const q = G.player; if (!q) return; loc(q, _q); G.cam?.shake(k * sat(1.25 - Math.hypot(_q.x - p.x, _q.z - p.z) / far)); };
const foes = (f) => targets(f).filter((o) => !o.dead && o.zone === f.zone);
/* one blow, landed: `x, z` where it came from, and the way they go */
function land(f, o, def, T, n, x, z, kx, kz) {
  const [X, Z] = out(x, z), how = strike(f, o, def, { n, charge: 1 }, o.centre(new V3()), X, Z); if (how !== 'hit' || o.dead || o.dying || !T) return how; let dx = o.pos.x - X, dz = o.pos.z - Z; if (kx !== undefined) [dx, dz] = out(kx, kz); const l = Math.hypot(dx, dz) || 1; throwDown(o, f, dx / l, dz / l, T); return how;
}
/* everyone of the other side for whom `at(p)` (their place, in the ice's numbers) is true, struck once; how many */
function smite(f, def, T, x, z, at, seen) { const n = ++f.swingN; let c = 0; for (const o of foes(f)) { if (seen && seen.has(o)) continue; loc(o, _d); if (!at(_d, o)) continue; const how = land(f, o, def, T, n, x, z); if (seen && how !== 'dodge') seen.add(o); if (how === 'hit') c++; } return c; }
const flat = (p, x, z) => Math.hypot(p.x - x, p.z - z);
const off = (p) => p.y - floorOf(p.x, p.z);
const toSeg = (p, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t); };
const rollOf = (f, k) => rng('ib:' + k + ':' + f.id + ':' + f.ib.n + ':' + S.w.day);
/* the pillar that stands between a place and what it reaches for, if there is one yet: its number, or -1 */
const pillarOn = (ax, az, bx, bz, w = 2.6) => FALLS.at.findIndex(([x, z], i) => !Break.fallen[i] && toSeg({ x, z }, { x: ax, z: az }, { x: bx, z: bz }) < w && Math.hypot(x - ax, z - az) < Math.hypot(bx - ax, bz - az) + 0.5);

/* ---------------- its shadow ---------------- */
/* it is a body of long shapes about a middle, set by three ways: `u` its length, `s` across it, `F` toward whoever is in the hall */
const SH = [[[0, -1, 0], 5.0, [0, 5.5, 0.4], 4.4], [[-4.8, 6.4, 0], 2.9, [4.4, 6.8, 0], 3.1], [[0, 6.5, 1.5], 2.6, [0.8, 3.2, 5.6], 1.0]];
const far = (v) => v.set(-300, -300, -300, 0.01);
function shade(f, dt) {
  const e = f.ib, h = e.sh, U = ICE_U, sc = h.big; h.sharp = damp(h.sharp, h.want, h.want > h.sharp ? 3.4 : 2.2, dt); h.k = damp(h.k, h.on, h.on ? 1.8 : 1.4, dt); U.uSharp.value = h.sharp; U.uMid.value.set(h.p.x, h.p.y + 3, h.p.z, h.k); if (h.k < 0.02) { for (const a of [...U.uSA.value, ...U.uSB.value]) far(a); return; }
  /* which way is its length: up, behind a wall; along the way it goes, under the floor */
  const low = smooth(6, -1, h.p.y); h.low = low; h.hd = h.hd ?? 0; if (Math.hypot(h.v.x, h.v.z) > 1) h.hd += angDelta(h.hd, Math.atan2(h.v.x, h.v.z)) * (1 - Math.exp(-3 * dt)); const u = _a.set(Math.sin(h.hd) * low, 1 - low, Math.cos(h.hd) * low).normalize(), p = G.player; loc(p, _b); const F = _b.sub(h.p); if (low < 0.5) F.y = 0; F.addScaledVector(u, -F.dot(u)); if (F.lengthSq() < 0.01) F.set(0, 1, 0); F.normalize(); const s = _c.crossVectors(u, F), sway = Math.sin(G.t * 0.7) * 0.5;
  const put = (v, x, y, z, r) => v.set(h.p.x + (s.x * x + u.x * y + F.x * z) * sc, h.p.y + (s.y * x + u.y * y + F.y * z) * sc, h.p.z + (s.z * x + u.z * y + F.z * z) * sc, r * sc); SH.forEach(([a, r, b, q], i) => { put(U.uSA.value[i], a[0] + sway * (i ? 0.5 : 0), a[1], a[2], r); put(U.uSB.value[i], b[0] + sway, b[1], b[2], q); });
  put(U.uSA.value[3], 0, -2, 0, 3.6); put(U.uSB.value[3], sway * -2.5, -13, -2, 0.8);
  /* its two arms: hanging, or gone out to where it means to come through, or out */
  for (let i = 0; i < 2; i++) { const sd = i ? 1 : -1, a = e.arms[i], A = U.uSA.value[4 + i * 2], B = U.uSB.value[4 + i * 2], C = U.uSA.value[5 + i * 2], E = U.uSB.value[5 + i * 2]; put(A, sd * 4.6, 6.4, 0.5, 1.5); const g = a.to; a.sw = a.sw || new V3(); _d.set(h.p.x + (s.x * sd * 5 + u.x * -3 + F.x * 3.5) * sc, h.p.y + (s.y * sd * 5 + u.y * (-3 + 1.4 * Math.sin(G.t * 0.9 + i * 2)) + F.y * 3.5) * sc, h.p.z + (s.z * sd * 5 + u.z * -3 + F.z * 3.5) * sc); if (g) _d.copy(g); if (a.sw.lengthSq() === 0) a.sw.copy(_d); a.sw.lerp(_d, 1 - Math.exp(-(g ? 6 : 3) * dt)); B.set((A.x + a.sw.x) / 2 + s.x * sd * 3.4 * sc, (A.y + a.sw.y) / 2 + (1 - low) * 1.8 * sc, (A.z + a.sw.z) / 2 + s.z * sd * 3.4 * sc, 1.05 * sc); C.copy(B); E.set(a.sw.x, a.sw.y, a.sw.z, 0.55 * sc); }
}
/* it goes: round behind the walls (`b`, a bearing) by the shorter way, under the way in and never across it; or to a place under the floor */
function drift(f, dt, goal, pace) {
  const h = f.ib.sh; let x, y, z;
  if (goal.b !== undefined) { const b = bearing(h.p.x, h.p.z), r = Math.hypot(h.p.x, h.p.z - HALL.z); if (r < 17) { x = Math.cos(goal.b * D) * 40; z = HALL.z + Math.sin(goal.b * D) * 40; y = -9; } else { let d = ((goal.b - b + 540) % 360) - 180; const st = clamp(d, -16, 16), n = (b + st) * D, R = wallAt(b + st) + (goal.deep ?? 7.6); x = Math.cos(n) * R; z = HALL.z + Math.sin(n) * R; const g = ((b % 360) + 360) % 360; y = 9.5 - 21 * smooth(64, 80, g) * smooth(122, 106, g); } }
  else { x = goal.x; z = goal.z; y = goal.y; }
  const dx = x - h.p.x, dz = z - h.p.z, l = Math.hypot(dx, dz) || 1e-3, st = Math.min(l * 3.2, pace); h.v.x = damp(h.v.x, dx / l * st, 4, dt); h.v.z = damp(h.v.z, dz / l * st, 4, dt); h.p.x += h.v.x * dt; h.p.z += h.v.z * dt; h.p.y = damp(h.p.y, y, 2.6, dt);
  /* how far it still has to go */
  if (goal.b !== undefined) { const R = wallAt(goal.b) + (goal.deep ?? 7.6); return Math.hypot(Math.cos(goal.b * D) * R - h.p.x, HALL.z + Math.sin(goal.b * D) * R - h.p.z); } return l;
}

/* ---------------- through the walls ---------------- */
const fresh = () => ({ stage: 0, n: 0, t: 0, blows: [], cool: 1.6, last: '', took: 0, lostT: 0, wait: 0, arms: [0, 1].map(() => ({ to: null, sw: null })), sh: { p: new V3(1, 9, -50), v: new V3(), b: 270, sharp: 0.25, want: 0.25, k: 1, on: 1, big: 1, low: 0 }, k: 0, prowl: 0, rain: [], part: 'moving', partT: -9, hx: 0, hy: -999, hz: 0, mv: null, cd: {}, c: new V3(), th: 0, hump: 7, tail: [], feet: null, sk: new V3(), skd: new V3(0, 0, 1), gape: 0.1, small: [new V3(), new V3()], open: false, out: -1, heavyT: 0, dying: 0, soft: 0, pl: null, bt: null, flT: -9, turn: null, roll: 0, seen: null, agape: false, wild: 0, wildTo: 0, quake: 0, lastMv: null });
const holeFoot = (h, o) => o.set(h.x + h.nx * 1.2, h.floor, h.z + h.nz * 1.2);
function reachTo(h, p, lim, o) { const ax = h.x + h.nx * 0.5, az = h.z + h.nz * 0.5, dx = p.x - ax, dz = p.z - az, l = Math.hypot(dx, dz) || 1, base = Math.atan2(h.nx, h.nz), a = base + clamp(angDelta(base, Math.atan2(dx, dz)), -1.15, 1.15), r = clamp(l, lim[0], lim[1]); o.set(ax + Math.sin(a) * r, 0, az + Math.cos(a) * r); o.y = floorOf(o.x, o.z) + 0.42; return o; }
const free = (e) => (e.blows.some((b) => b.arm === 0) ? 1 : 0);
function start(f, k, o) { const e = f.ib, b = { k, t: 0, arm: free(e), hit: new Set(), aim: new V3(), took: 0, end: 1e9, S: new V3(), H: new V3(), pole: new V3(0, 1, 0), face: new V3(0, 0, 1), flat: 0, s: 0, gone: 0, warned: false, ...o }; e.n++; e.blows.push(b); e.last = k; return b; }
const chips = (p, n, up = 3, s = 0.16) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 1 + Math.random() * 3; Break.chunk(p.x + Math.cos(a) * 0.5, p.y + 0.1, p.z + Math.sin(a) * 0.5, Math.cos(a) * v, up * (0.5 + Math.random()), Math.sin(a) * v, s * (0.5 + Math.random())); } };

/* the hand down, the hand fast, the hand pulled free: what every arm does once it has struck. `T`: when it struck; false once it is all the way in again */
function held(f, b, dt, T, hold, home) {
  const t = b.t, p = G.player; if (b.end > 1e8) { b.end = T + hold; b.at0 = b.H.clone(); }
  if (b.took > IB.cap * f.hpMax && b.end - t > IB.warn) b.end = t + IB.warn;
  const left = b.end - t, w = left < IB.warn && left > 0 ? 1 - left / IB.warn : 0; b.stuck = left > 0;
  if (w > 0) { if (!b.warned) { b.warned = true; cry('ib_tug', b.H, 1); } b.H.copy(b.at0); b.H.y += 0.10 * w * Math.sin(G.t * 46) + 0.12 * w; b.H.x += 0.09 * w * Math.sin(G.t * 53); if (Math.random() < dt * 26) chips(b.H, 1, 3.4, 0.12); }
  if (left <= 0) { const q = -left; if (!b.free) { b.free = true; cry('ib_rip', b.H, 1); chips(b.H, 9, 6, 0.3); Break.dust(b.H.x, b.H.y, b.H.z, 1.2, 12); loc(p, _a); const ax = b.at0.x - b.S.x, az = b.at0.z - b.S.z; b.side = ax * (_a.z - b.S.z) - az * (_a.x - b.S.x) >= 0 ? 1 : -1; const l = Math.hypot(ax, az) || 1; b.sw = new V3(-az / l * b.side, 0, ax / l * b.side); }
    /* thrown out to the side they stand on */
    const u = smooth(0, 0.34, q), v = smooth(0.42, 1.15, q); b.flat = 1 - 0.7 * smooth(0, 0.2, q); b.H.copy(b.at0).addScaledVector(b.sw, 2.8 * u); b.H.y = b.at0.y + 1.0 * Math.sin(Math.min(1, q / 0.42) * Math.PI) + 0.5 * u; b.H.lerp(home, v);
    if (q > 0.08 && q < 0.4) smite(f, WRENCH, KNOCK, b.at0.x - b.sw.x * 3, b.at0.z - b.sw.z * 3, (o) => off(o) < 2.4 && (toSeg(o, b.S, b.H) < 1.45 || flat(o, b.H.x, b.H.z) < 1.75), b.hitW = b.hitW || new Set());
    if (q > 1.2) { b.gone = 1; return false; } }
  return true;
}
const T = {
  /* through the wall, or in by a hole there is already */
  wall(f, b, dt) {
    const e = f.ib, h = Break.holes[b.i], d = BLOWS.wall, p = G.player; b.isNew = b.isNew ?? !h.open; const at = b.isNew ? d.at : d.old, home = _q; e.arms[b.arm].to = b.in = b.in || new V3(h.x - h.nx * 1.5, h.y, h.z - h.nz * 1.5);
    if (b.t < 0.02 && !b.arrived) { b.wait = (b.wait || 0) + dt; b.t = 0; if (drift(f, dt, { b: h.b, deep: 7 }, IB.pace) > 3.4 && b.wait < 4.5) return true; b.arrived = true; b.t = 0.02; b.S.set(h.x - h.nx * 3, h.y + 0.2, h.z - h.nz * 3); b.H.copy(b.S); b.face.set(h.nx, 0, h.nz); }
    drift(f, dt, { b: h.b, deep: b.t < at ? 4.6 : 5.2 }, 6); e.sh.want = 1; const t = b.t;
    if (t < at) {
      if (!b.told) { b.told = true; cry(b.isNew ? 'ib_crack' : 'ib_breath', _a.set(h.x, h.y, h.z), 1); }
      if (b.isNew) { Break.crack(b.arm, h.x, h.y, h.z, h.nx, 0, h.nz, 7.6 * smooth(0.1, at, t) ** 0.7); if (Math.random() < dt * 14 * t) Break.dust(h.x + h.nx, h.y + (Math.random() - 0.5) * 4, h.z + h.nz, 1.5, 2); shake(h, 0.12 * dt * 60 * sat(t / at) * 0.2, 16); } else { h.shut = smooth(0, 0.45, t); if (Math.random() < dt * 9) Break.dust(h.x + h.nx, h.y - h.r * 0.6, h.z + h.nz, 1, 1); }
      if (t < at - d.lock) { loc(p, _a); reachTo(h, _a, d.reach, b.aim); }
      return true;
    }
    const u = (t - at) / d.down;
    if (!b.through) { b.through = true; const isNew = b.isNew; if (isNew) { Break.crack(b.arm, 0, 0, 0, 0, 1, 0, 0); Break.open(b.i); h.shut = 1; cry('ib_burst', h, 1); shake(h, 0.7); holeFoot(h, _a); smite(f, SHARDS, null, h.x, h.z, (o) => off(o) < 5 && flat(o, _a.x, _a.z) < 3.8); } else { cry('ib_burst', h, 0.5); shake(h, 0.35); }
      /* what stands between is what it takes hold of */
      loc(p, _b); const k = pillarOn(h.x, h.z, _b.x, _b.z); if (k >= 0) { b.pillar = k; const [x, z] = FALLS.at[k], l = Math.hypot(h.x - x, h.z - z); b.aim.set(x + (h.x - x) / l * 3.6, 0, z + (h.z - z) / l * 3.6); b.aim.y = Math.max(floorOf(b.aim.x, b.aim.z), 3) + 1.1; } b.face.set(b.aim.x - h.x, 0, b.aim.z - h.z).normalize(); }
    b.s = 1; b.pole.set(0, 1, 0).addScaledVector(b.face, 0.15);
    if (u < 1) { const v = u * u; b.flat = smooth(0.4, 1, u); b.H.lerpVectors(b.S, b.aim, 0.15 + 0.85 * u); b.H.y = lerp(b.S.y, b.aim.y, v) + 5.2 * Math.sin(Math.min(1, u) * Math.PI) * (1 - 0.35 * u); return true; }
    if (!b.down) { b.down = true; b.H.copy(b.aim); b.flat = 1; cry('ib_slam', b.H, 1); shake(b.H, 0.55); chips(b.H, 12, 5, 0.26); Break.dust(b.H.x, b.H.y, b.H.z, 1.4, 16); if (b.pillar >= 0) { Break.topple(b.pillar); shake(b.H, 0.8); } else smite(f, SLAM, KNOCK, b.aim.x - b.face.x * 1.5, b.aim.z - b.face.z * 1.5, (o) => off(o) < 1.7 && flat(o, b.aim.x, b.aim.z) < d.r + 0.3); }
    home.set(h.x - h.nx * 3.5, h.y, h.z - h.nz * 3.5); if (!held(f, b, dt, at + d.down, b.pillar >= 0 ? d.under : b.isNew ? d.hold : d.holdOld, home)) { h.shut = 0; return false; }
    if (b.free && t - b.end > 0.7) h.shut = damp(h.shut, 0, 5, dt); return true;
  },
  /* up through the floor under one, and then down along it */
  under(f, b, dt) {
    const e = f.ib, d = BLOWS.under, p = G.player, t = b.t, h = e.sh; loc(p, _a); if (!b.arrived) { b.t = 0; b.wait = (b.wait || 0) + dt; h.want = 0.45; const l = drift(f, dt, { x: _a.x, z: _a.z, y: -4.5 }, IB.pace); if ((l > 2.2 || h.p.y > -1) && b.wait < 4.5) return true; b.arrived = true; cry('ib_prowl', _a, 0.9); }
    if (t < d.at) {
      if (t < d.at - d.lock) { const lead = 0.25, [vx, vz] = into(p.vel.x, p.vel.z); b.P = b.P || new V3(); b.P.set(_a.x + vx * lead, 0, _a.z + vz * lead); { const r = Math.hypot(b.P.x, b.P.z - HALL.z), m = Math.min(wallAt(bearing(b.P.x, b.P.z)) - 4, 24); if (r > m) { b.P.x *= m / r; b.P.z = HALL.z + (b.P.z - HALL.z) * m / r; } } b.P.y = floorOf(b.P.x, b.P.z); }
      drift(f, dt, { x: b.P.x, z: b.P.z, y: lerp(-4.5, -2.2, smooth(0.3, d.at, t)) }, 9); h.want = smooth(0.1, 0.8, t); e.arms[b.arm].to = b.in = b.in || new V3(); b.in.set(b.P.x, 1.4, b.P.z);
      if (t > 0.5) { if (!b.told) { b.told = true; cry('ib_crack', b.P, 1); } Break.crack(b.arm, b.P.x, b.P.y, b.P.z, 0, 1, 0, 5.6 * smooth(0.5, d.at, t) ** 0.7); G.cam?.shake(0.02 * smooth(0.5, d.at, t)); if (Math.random() < dt * 12) chips(b.P, 1, 2.4, 0.1); } return true;
    }
    h.want = 1; drift(f, dt, { x: b.P.x, z: b.P.z, y: -3 }, 5);
    if (!b.through) { b.through = true; Break.crack(b.arm, 0, 0, 0, 0, 1, 0, 0); Break.scar(b.P.x, b.P.z, 2.7); cry('ib_burst', b.P, 1); shake(b.P, 0.7); chips(b.P, 26, 8, 0.42); Break.dust(b.P.x, b.P.y + 0.6, b.P.z, 2, 26); b.S.set(b.P.x, b.P.y - 2.6, b.P.z); smite(f, UPW, HIGH, b.P.x, b.P.z, (o) => off(o) < 3 && flat(o, b.P.x, b.P.z) < d.r + 0.3, b.hit); b.face.set(_a.x - b.P.x, 0, _a.z - b.P.z); if (b.face.lengthSq() < 0.1) b.face.set(1, 0, 0); b.face.normalize(); }
    b.s = 1; const q = t - d.at; if (q < d.fall) {
      if (q < d.fall - d.flock) { b.face.lerp(_b.set(_a.x - b.P.x, 0, _a.z - b.P.z).normalize(), 1 - Math.exp(-6 * dt)).normalize(); b.len = clamp(flat(_a, b.P.x, b.P.z), d.reach[0], d.reach[1]); }
      const u = smooth(0, 0.28, q), back = smooth(0.35, d.fall - 0.28, q), v = sat((q - d.fall + 0.24) / 0.24); b.pole.copy(b.face).multiplyScalar(-1).addScaledVector(UP, 0.6 + v); b.flat = 0.15 + 0.85 * v; b.H.set(b.P.x - b.face.x * 1.8 * back * (1 - v) + b.face.x * b.len * v, lerp(lerp(b.P.y - 1, b.P.y + 7.4, u), b.P.y + 0.42, v * v), b.P.z - b.face.z * 1.8 * back * (1 - v) + b.face.z * b.len * v); if (v > 0) b.H.y = lerp(b.P.y + 7.4, floorOf(b.H.x, b.H.z) + 0.42, v ** 1.6); return true;
    }
    if (!b.down) { b.down = true; b.flat = 1; b.pole.set(0, 1, 0).addScaledVector(b.face, -0.3); b.H.set(b.P.x + b.face.x * b.len, 0, b.P.z + b.face.z * b.len); b.H.y = floorOf(b.H.x, b.H.z) + 0.42; cry('ib_slam', b.H, 1); shake(b.H, 0.6); chips(b.H, 12, 5, 0.26); Break.dust(b.H.x, b.H.y, b.H.z, 1.4, 14); const tip = { x: b.H.x + b.face.x * 1.3, z: b.H.z + b.face.z * 1.3 }, ks = FALLS.at.findIndex(([x, z], i) => !Break.fallen[i] && toSeg({ x, z }, b.P, tip) < 2.4); if (ks >= 0) { Break.topple(ks); b.pillar = ks; } else smite(f, LASH, KNOCK, b.P.x, b.P.z, (o) => off(o) < 1.7 && toSeg(o, b.P, tip) < d.w + 0.3, b.hit2 = new Set()); }
    return held(f, b, dt, d.at + d.fall, b.pillar >= 0 ? BLOWS.wall.under : d.hold, _q.set(b.P.x, b.P.y - 4, b.P.z));
  },
  /* out of a hole, low, and round over the floor: it is jumped, or stood clear of */
  rake(f, b, dt) {
    const e = f.ib, h = Break.holes[b.i], d = BLOWS.rake, t = b.t; if (!b.arrived) { b.t = 0; b.wait = (b.wait || 0) + dt; if (drift(f, dt, { b: h.b, deep: 7 }, IB.pace) > 3.4 && b.wait < 4.5) return true; b.arrived = true; b.S.set(h.x - h.nx * 2.4, h.y - 0.4, h.z - h.nz * 2.4); b.H.copy(b.S); }
    drift(f, dt, { b: h.b, deep: 4.8 }, 6); e.sh.want = 1; e.arms[b.arm].to = b.in = b.in || new V3(h.x, h.y, h.z); if (!b.told) { b.told = true; cry('ib_breath', _a.set(h.x, h.y, h.z), 1); } h.shut = Math.max(h.shut, smooth(0, 0.4, t));
    const base = Math.atan2(h.nx, h.nz), place = (a, r, y, o) => { const g = base + a * b.sg; o.set(h.x + Math.sin(g) * r, 0, h.z + Math.cos(g) * r); o.y = Math.min(floorOf(o.x, o.z), h.floor + 1.2) + y; return o; }, th = (q) => lerp(d.from, d.to, smooth(d.at, d.at + d.sweep, q));
    if (t < d.at) { const u = smooth(0.4, 0.95, t); b.s = smooth(0.38, 0.5, t); place(d.from - 0.12 * smooth(0.95, d.at, t), 8.6, 1.3, _a); b.H.lerpVectors(b.S, _a, u); b.H.y += 2 * Math.sin(u * Math.PI); b.flat = u; b.face.set(Math.sin(base + d.from * b.sg), 0, Math.cos(base + d.from * b.sg)); b.pole.set(0, 1, 0).addScaledVector(_b.set(h.nx, 0, h.nz), 0.4); if (t > 0.45 && !b.out) { b.out = true; cry('ib_step', b.S, 1); } return true; }
    const g0 = th(t - dt), g1 = th(t); if (!b.go) { b.go = true; cry('ib_sweep', b.H, 1); }
    if (t < d.at + d.sweep + 0.02) { place(g1, 8.7, 0.62, b.H); b.face.set(Math.sin(base + g1 * b.sg), 0, Math.cos(base + g1 * b.sg)); const n = f.swingN + 1; for (const o of foes(f)) { if (b.hit.has(o)) continue; loc(o, _a); const dx = _a.x - h.x, dz = _a.z - h.z, r = Math.hypot(dx, dz), a = angDelta(base, Math.atan2(dx, dz)) * b.sg; if (r < d.r0 || r > d.r1 || off(_a) > d.over || a < g0 - 0.5 / Math.max(r, 1) || a > g1 + 0.7 / Math.max(r, 1)) continue; f.swingN = n; const k = base + (g1 + Math.PI / 2) * b.sg; if (land(f, o, RAKE, KNOCK, n, h.x, h.z, Math.sin(k), Math.cos(k)) !== 'dodge') b.hit.add(o); } if (Math.random() < dt * 60) chips(b.H, 1, 2.5, 0.14); return true; }
    if (!b.down) { b.down = true; b.hit = new Set(); b.H.y -= 0.25; cry('ib_slam', b.H, 0.8); shake(b.H, 0.4); chips(b.H, 10, 4, 0.24); }
    if (!held(f, b, dt, d.at + d.sweep, d.hold, _q.set(h.x - h.nx * 3.5, h.y, h.z - h.nz * 3.5))) { h.shut = 0; return false; } if (b.free && t - b.end > 0.7) h.shut = damp(h.shut, 0, 5, dt); return true;
  },
};
/* the vault, shaken: one after another, each over where they will be */
function rain(f, n, every, wait) { const e = f.ib; for (let i = 0; i < n; i++) e.rain.push({ at: G.t + 0.3 + i * every, wait }); }
function raining(f) {
  const e = f.ib, p = G.player; for (let i = e.rain.length - 1; i >= 0; i--) { const q = e.rain[i]; if (G.t < q.at) continue; e.rain.splice(i, 1); loc(p, _a); if (_a.z > 8) continue; const [vx, vz] = into(p.vel.x, p.vel.z), R = rollOf(f, 'r' + i), x = _a.x + vx * 0.55 + (R() - 0.5) * 1.6, z = _a.z + vz * 0.55 + (R() - 0.5) * 1.6; Break.spear(x, z, q.wait, (X, Z) => { if (f.dead) return; shake({ x: X, z: Z }, 0.22, 14); smite(f, SPEAR, LIGHT, X, Z, (o) => off(o) < 3 && flat(o, X, Z) < 1.35); }); Break.say('ib_loose', x, 9, z, 1); }
}

/* one who keeps close behind a pillar is reached for from the far side of it, from further off than anybody else: it does not know that the pillar is there */
const covered = (h, px, pz) => { const k = pillarOn(h.x, h.z, px, pz); return k >= 0 && Math.hypot(px - FALLS.at[k][0], pz - FALLS.at[k][1]) < 8.5 && Math.hypot(h.x - FALLS.at[k][0], h.z - FALLS.at[k][1]) < 16; };
/* what it does next, from where whoever it is after stands */
function choose(f, tg) {
  const e = f.ib, R = rollOf(f, 'mv'), two = e.stage === 2; loc(tg, _a); const px = _a.x, pz = _a.z; if (pz > 8) return false; /* in the way in there is no reaching anybody */
  const near = Break.holes.filter((h) => h.i !== LAST).map((h) => { holeFoot(h, _b); return { h, d: Math.hypot(px - _b.x, pz - _b.z) + (h.open ? 0 : -1.6) - (e.lastHole === h.i ? -2.5 : 0), k: covered(h, px, pz) }; }).map((q) => (q.k ? { ...q, d: Math.min(q.d, 3) } : q)).filter((q) => q.d < IB.near).sort((a, b) => a.d - b.d), L = [];
  if (near.length) { const q = near[0]; L.push(['wall', q.k ? 9 : 5]); if (q.h.open && two) L.push(['rake', 3.4]); else if (near.some((k) => k.h.open)) L.push(['rake', two ? 2.6 : 1]); if (px < 21) L.push(['under', 1.6]); } else if (px < 21) L.push(['under', 4]);
  if (two && G.t > (e.cd.rain || 0)) L.push(['rain', near.length ? 1.2 : 2.6]); if (!L.length) L.push(['rain', 1]);
  let sum = 0; for (const q of L) { if (q[0] === e.last) q[1] *= 0.45; sum += q[1]; } let r = R() * sum, k = L[0][0]; for (const q of L) { r -= q[1]; if (r <= 0) { k = q[0]; break; } }
  if (k === 'wall') { e.lastHole = near[0].h.i; start(f, 'wall', { i: near[0].h.i }); } else if (k === 'rake') { const q = near.find((n) => n.h.open); e.lastHole = q.h.i; const h = q.h, base = Math.atan2(h.nx, h.nz); start(f, 'rake', { i: h.i, sg: angDelta(base, Math.atan2(px - h.x, pz - h.z)) > 0 ? 1 : -1 }); } else if (k === 'under') start(f, 'under'); else { e.n++; e.last = 'rain'; e.cd.rain = G.t + 13; e.cool = 2.6; cry('ib_burst', e.sh.p, 0.7); G.cam?.shake(0.3); rain(f, two ? 4 : 3, 0.55, 0.95); return true; }
  return true;
}
/* the second arm, while the first is fast */
function second(f, tg) { const e = f.ib, b = e.blows[0]; if (e.stage !== 2 || e.blows.length !== 1 || !b.stuck || b.second || b.t < b.end - 3.2) return; const R = rollOf(f, '2' + b.k); b.second = true; if (R() > 0.55) return; loc(tg, _a); const q = Break.holes.filter((h) => h.i !== LAST && h.i !== b.i).map((h) => { holeFoot(h, _b); return { h, d: Math.hypot(_a.x - _b.x, _a.z - _b.z) }; }).filter((k) => k.d < 8.5).sort((x, y) => x.d - y.d)[0]; if (q) start(f, 'wall', { i: q.h.i, arrived: true, t: 0.02, S: new V3(q.h.x - q.h.nx * 3, q.h.y + 0.2, q.h.z - q.h.nz * 3), H: new V3(q.h.x, q.h.y, q.h.z), face: new V3(q.h.nx, 0, q.h.nz) }); else if (_a.x < 21 && b.k !== 'under') { rain(f, 3, 0.5, 0.95); } }

/* ---------------- out ---------------- */
const fw = (e, o) => o.set(Math.cos(e.th), 0, Math.sin(e.th)), rt = (e, o) => o.set(-Math.sin(e.th), 0, Math.cos(e.th));
const spot = (e, a, b, y, o) => { const c = Math.cos(e.th), s = Math.sin(e.th); return o.set(e.c.x + c * a - s * b, y, e.c.z + s * a + c * b); };
const floorAt = (x, z) => { const g = iceAt(x, z); return g > 9 || g < 2 ? 3.4 : g; };
function appear(f) { const e = f.ib, h = Break.holes[LAST]; e.c.set(h.x - h.nx * 13, 0, h.z - h.nz * 13); e.th = Math.atan2(h.nz, h.nx); e.feet = [0, 1].map((i) => ({ sd: i ? 1 : -1, p: new V3(h.x - h.nx * 6, h.y, h.z - h.nz * 6), from: new V3(), to: new V3(), t: 1, k: 0 })); e.tail = Array.from({ length: 6 }, (_, i) => new V3(h.x - h.nx * (18 + i * 2.6), h.floor + 1.5, h.z - h.nz * (18 + i * 2.6))); e.sk.set(h.x - h.nx * 6, h.y - 2, h.z - h.nz * 6); fw(e, e.skd); e.hump = h.y - 2.4; e.small.forEach((q, i) => spot(e, 8, (i ? 1 : -1) * 2, h.y - 3, q)); e.body = true; }
/* `burst`: the wall; `scream` to `hush`: its head out of it and back, and its mouth as wide as it goes (Session 3963); then the rest of it */
const OUTT = { dark: 0, back: 2.7, crack: 4.0, burst: 7.0, hand: [7.35, 7.95], out: 8.1, scream: 8.25, hush: 12.5, heave: [12.4, 14.9], rear: 15.0, cry: 15.5, fall: 17.0, held: 5.8 };
/* its coming out, from the dark to its hands going through the floor. All of it is told a long way ahead */
function comeOut(f, dt) {
  const e = f.ib, t = e.out += dt, h = Break.holes[LAST], K = OUTT, t0 = t - dt, at = (k) => t0 < k && t >= k; const s = e.sh;
  if (t < K.burst) {
    Break.dimTo = 1.02; if (at(0.3)) cry('ib_far', _a.set(0, 12, -14), 0.8); if (t < K.back) { s.on = 0; s.want = 0.1; return; }
    if (at(K.back)) { cry('ib_far', h, 1); s.p.set(h.x - h.nx * 26, 6, h.z - h.nz * 26); s.v.set(0, 0, 0); } s.on = 1; s.big = 1.35; s.want = smooth(K.back, K.crack + 1.5, t); const g = lerp(26, 11, smooth(K.back, K.burst - 0.6, t)); s.p.set(h.x - h.nx * g, 7, h.z - h.nz * g); s.v.set(0, 0, 0);
    if (at(K.crack)) cry('ib_crack', h, 1); if (at(K.crack + 1.2)) cry('ib_crack', h, 1); if (t > K.crack) { const u = (t - K.crack) / (K.burst - K.crack); Break.crack(0, h.x, h.y, h.z, h.nx, 0, h.nz, 19 * u ** 1.3); G.cam?.shake(0.035 * u); if (Math.random() < dt * 30 * u) Break.dust(h.x + h.nx + (Math.random() - 0.5) * 18, 6 + Math.random() * 14, h.z + h.nz, 2, 2); } return;
  }
  if (at(K.burst)) { Break.crack(0, 0, 0, 0, 0, 1, 0, 0); Break.open(LAST); Break.topple(1); Break.dimTo = 0; s.on = 0; s.k = 0; cry('ib_burst', h, 1); cry('ib_fall', h, 1); shake(h, 1, 60); G.hitstop = Math.max(G.hitstop, 0.12); appear(f); holeFoot(h, _a); smite(f, OUTB, FAR, h.x, h.z, (o) => flat(o, _a.x, _a.z) < 12.5); }
  const u = 0.5 * smooth(K.burst - 0.1, K.out, t) + 0.5 * smooth(K.heave[0], K.heave[1], t); e.c.set(h.x + h.nx * lerp(-13, 5.2, u), 0, h.z + h.nz * lerp(-13, 5.2, u)); K.hand.forEach((q, i) => { const F = e.feet[i]; if (at(q - 0.45)) { F.from.copy(F.p); F.to.set(h.x + h.nx * 6.2 - h.nz * F.sd * 6.4, 0, h.z + h.nz * 6.2 + h.nx * F.sd * 6.4); F.to.y = floorAt(F.to.x, F.to.z) + 0.75; F.t = 0; F.T = 0.45; } }); for (const F of e.feet) step(f, F, dt, true);
  const rear = smooth(K.rear - 0.6, K.cry, t) * (1 - smooth(K.fall - 0.42, K.fall, t)), down = smooth(K.fall - 0.42, K.fall, t), yell = smooth(K.scream - 0.35, K.scream + 0.05, t) * (1 - smooth(K.hush - 0.5, K.hush + 0.1, t)), heave = smooth(K.heave[0], K.heave[1], t), out_ = smooth(K.burst, K.out, t);
  /* the scream: out to the shoulders, held on both hands, its head laid back and going from side to side with what comes out of it, and every part of it shaking */
  const sway = Math.sin((t - K.scream) * 1.9) * yell, pitch = lerp(lerp(lerp(-0.1, -0.28, heave), 0.5 + 0.07 * Math.sin(t * 5.3), yell), 0.42, rear), a0 = e.th + 0.34 * sway; e.want = { hump: lerp(lerp(h.y - 2.4 + 1.2 * yell, IB.hump, heave), IB.hump + 4.2, rear), sk: spot(e, lerp(lerp(lerp(5, 11, out_), 9.6, heave) - 1.6 * yell, 5.4, rear), 1.5 * sway, lerp(lerp(h.y - 1 + 1.9 * yell, 7, heave), 16.5, rear), _a.clone()), dir: _b.set(Math.cos(a0) * Math.cos(pitch), Math.sin(pitch), Math.sin(a0) * Math.cos(pitch)).normalize().clone(), gape: 0.12 + 1.03 * yell * (0.93 + 0.07 * Math.sin(t * 23)) + 0.55 * smooth(K.burst, K.burst + 0.25, t) * (1 - out_) + 0.85 * smooth(K.cry - 0.2, K.cry + 0.1, t) * (1 - smooth(K.fall - 0.6, K.fall, t)), rate: t > K.fall - 0.45 ? 12 : t < K.out + 0.2 ? 9 : 5, jaw: 11 };
  e.agape = yell > 0.6 || rear > 0.8; e.quake = yell; e.wildTo = yell + 0.6 * rear; e.tongueTo = 0.3 + 0.55 * yell; e.liftTo = 1.5 * yell; e.glowTo = yell;
  if (at(K.scream)) { cry('ib_scream', e.sk, 1); shake(e.sk, 0.6, 70); } if (yell > 0.2) { G.cam?.shake(1.1 * yell * dt * sat(1.4 - t / 40)); /* the ice it stands in, and what hangs in the vault, comes down with it */ if (Math.random() < dt * 34 * yell) { const x = e.sk.x + (Math.random() - 0.5) * 26, z = e.sk.z + (Math.random() - 0.4) * 24; Break.chunk(x, 20 + Math.random() * 6, z, 0, -2, 0, 0.14 + 0.5 * Math.random() ** 3); } if (Math.random() < dt * 16) Break.dust(h.x + (Math.random() - 0.5) * 14 + h.nx * 2, h.y + 6 + Math.random() * 3, h.z + (Math.random() - 0.5) * 6 + h.nz * 2, 1.5, 2); /* its breath, before it */ if (Math.random() < dt * 40) { _c.copy(e.sk).addScaledVector(e.skd, 4 + Math.random() * 2); const [X, Z] = out(_c.x, _c.z), [vx, vz] = out(e.skd.x * 9, e.skd.z * 9); G.fx?.soft.emit(X, _c.y - 1.4, Z, vx + Math.random() * 2 - 1, e.skd.y * 7 + Math.random(), vz + Math.random() * 2 - 1, 0.9, 0.7, 0.62, 0.72, 0.78, 0.16, 1.5, 0.4, 1.6); } }
  if (at(K.heave[0] + 0.3)) cry('ib_prowl', e.sk, 1); if (at(K.cry)) { cry('ib_roar', e.sk, 1); shake(e.sk, 0.7, 60); rain(f, 3, 0.4, 1.0); }
  if (t > K.rear && t < K.fall) for (const F of e.feet) { const v = smooth(K.rear, K.rear + 1, t), w = down; spot(e, 6 + 4 * v + 5 * w, F.sd * lerp(7, 4.3, w), 0, _c); const y = floorAt(F.p.x, F.p.z); F.hold = true; F.p.set(damp(F.p.x, _c.x, 6 + 20 * w, dt), lerp(y + 0.75, lerp(y + 13, y - 1, w * w), v), damp(F.p.z, _c.z, 6 + 20 * w, dt)); F.k = 1 - v * (1 - w); }
  if (at(K.fall)) { for (const F of e.feet) F.hold = false; const m = _a.copy(e.feet[0].p).add(e.feet[1].p).multiplyScalar(0.5); Break.pool = IB.thin + 1.5; cry('ib_slam', m, 1); cry('ib_fall', m, 0.8); shake(m, 1, 50); chips(m, 30, 9, 0.5); Break.dust(m.x, 3.6, m.z, 4, 40); smite(f, POUND, KNOCK, m.x - Math.cos(e.th) * 3, m.z - Math.sin(e.th) * 3, (o) => off(o) < 1.7 && e.feet.some((F) => flat(o, F.p.x, F.p.z) < 3.0)); e.stage = 3; e.took = 0; e.cd.snap = G.t + K.held + JAWS.snap.first; e.mv = { k: 'pound', t: MOVES.pound.at, side: 0, both: true, done: true, thin: true, aim: m.clone(), end: MOVES.pound.at + K.held, hit: new Set() }; for (const F of e.feet) { F.p.y = floorAt(F.p.x, F.p.z) - 1.6; F.k = 1; } e.out = 99; }
}
/* a great hand goes from where it is to where it should be */
function step(f, F, dt, quiet) { if (F.hold || F.t >= 1) return; F.t = Math.min(1, F.t + dt / (F.T || 0.6)); const u = F.t; F.p.lerpVectors(F.from, F.to, smooth(0.05, 0.95, u)); F.p.y += Math.sin(u * Math.PI) * 3.4; F.k = u < 0.75 ? 0.5 : lerp(0.5, 1, (u - 0.75) * 4); if (F.t >= 1) { cry('ib_step', F.p, 1); shake(F.p, quiet ? 0.45 : 0.16, 26); chips(F.p, quiet ? 9 : 4, 3, 0.18); } }
const lift = (e, F, x, z, T = 0.6) => { F.from.copy(F.p); F.to.set(x, floorAt(x, z) + 0.75, z); F.t = 0; F.T = T; };
function outMind(f, dt, tg) {
  const e = f.ib; loc(tg, _a); const px = _a.x, pz = _a.z, dx = px - e.c.x, dz = pz - e.c.z, d = Math.hypot(dx, dz), want = Math.atan2(dz, dx), rel = angDelta(e.th, want), hurt = 1 - f.hp / (f.hpMax * IB.out); e.d = d; e.pl = (e.pl || new V3()).copy(_a); e.agape = false;
  if (e.mv) { if (!moving(f, dt, tg, px, pz, d, rel)) { e.mv = null; e.open = false; e.took = 0; const R = rollOf(f, 'gap'); e.cool = R.range(...IB.gapOut) * (1 - 0.25 * hurt); } return; }
  e.cool -= dt; const lim = (e.c.x / 25) ** 2 + ((e.c.z - HALL.z) / 12) ** 2; e.th += clamp(rel, -1, 1) * IB.turn * (1 + 0.3 * hurt) * dt * Math.min(1, Math.abs(rel) * 3); const go = d > 11 ? 1 : d < 6.5 ? -0.55 : 0, v = IB.walk * go * (Math.abs(rel) > 1 ? 0.3 : 1); e.c.x += Math.cos(e.th) * v * dt; e.c.z += Math.sin(e.th) * v * dt; if (lim > 1) { const k = (Math.sqrt(lim) - 1) * 2; e.c.x -= e.c.x * k * dt; e.c.z -= (e.c.z - HALL.z) * k * dt; }
  poise(e, 0.10 + 0.05 * Math.sin(G.t * 1.7), d, rel);
  if (e.cool > 0) return; const R = rollOf(f, 'mv'), L = [], can = (k) => G.t > (e.cd[k] || 0), add = (k, w) => { if (can(k)) L.push([k, k === e.last ? w * 0.5 : w]); };
  if (d < 6.2 || Math.abs(rel) > 1.7 && d < 10) add('drop', 6); if (Math.abs(rel) < 0.9) { if (d < 17) add('pound', 5); if (d > 5 && d < 20 && Math.abs(rel) < 0.75) add('snap', 9); if (d < 13.5 && d > 3) add('swipe', 2.6); if (d > 8.5) add('lunge', d > 14 ? 4 : 1.8); } if (d > 9) add('rain', d > 16 ? 2.4 : 0.8); if (!L.length) return;
  let sum = 0; for (const q of L) sum += q[1]; let r = R() * sum, k = L[0][0]; for (const q of L) { r -= q[1]; if (r <= 0) { k = q[0]; break; } }
  e.n++; e.last = k; e.cd[k] = G.t + { pound: 1, swipe: 6, lunge: 8, drop: 5, rain: 14, snap: JAWS.snap.every }[k]; e.took = 0; const side = rel > 0 ? 1 : 0; e.mv = { k, t: 0, side, aim: new V3(px, 0, pz), hit: new Set(), end: 1e9, c0: e.c.clone() }; if (k !== 'snap') cry(k === 'lunge' || k === 'rain' ? 'ib_prowl' : 'ib_step', e.sk, 1);
}
/* how it holds itself when it is about nothing (icebound-jaws.js, with all that its head does) */
const J = jaws({ cry, floorAt, flat, foes, land, loc, off, shake, chips, spot, dust: (x, y, z, r, n) => Break.dust(x, y, z, r, n) });
const poise = (e, gape, d, rel) => J.poise(e, gape, d, rel, e.pl);
function moving(f, dt, tg, px, pz, d, rel) {
  const e = f.ib, m = e.mv, D3 = MOVES[m.k], t0 = m.t, t = m.t += dt, at = (k) => t0 < k && t >= k, tilt = (k) => { e.th += clamp(rel, -1, 1) * k * dt; }; e.open = false; poise(e, 0.12, d, rel);
  if (m.k === 'snap') return J.snap(f, dt, m, e.pl, d, rel);
  if (m.k === 'pound') {
    const F = e.feet[m.side]; if (t < D3.at) { if (t < D3.at - D3.lock) { tilt(0.7); /* on its own side of its body, and no further round than that arm goes (Session 3963) */ const a = e.th + F.sd * clamp(F.sd * rel, -0.1, 1.25), r = clamp(d, ...D3.reach); m.aim.set(e.c.x + Math.cos(a) * r, 0, e.c.z + Math.sin(a) * r); } const u = smooth(0, 0.7, t), w = smooth(D3.at - 0.2, D3.at, t); F.hold = true; m.p0 = m.p0 || F.p.clone(); const y = floorAt(m.aim.x, m.aim.z); F.p.set(lerp(m.p0.x, m.aim.x, u * 0.9 + w * 0.1), lerp(lerp(m.p0.y, y + 11.5, u), y + 0.75, w * w), lerp(m.p0.z, m.aim.z, u * 0.9 + w * 0.1)); F.k = lerp(1, 0.25, u) + 0.75 * w; e.want.hump += 1.2 * u * (1 - w); e.want.sk.y += 1.0 * u * (1 - w); J.aside(e, m.aim.x, m.aim.z, F.sd, u); return true; }
    if (!m.done) { m.done = true; F.p.copy(m.aim); m.thin = flat(m.aim, 0, HALL.z) < IB.thin; m.end = D3.at + (m.thin ? D3.thin : D3.hold); F.p.y = floorAt(F.p.x, F.p.z) + (m.thin ? -1.6 : 0.6); F.k = 1; cry('ib_slam', F.p, 1); shake(F.p, 0.8, 40); chips(F.p, m.thin ? 26 : 14, m.thin ? 8 : 5, 0.4); Break.dust(F.p.x, 3.6, F.p.z, 2.4, 24); if (m.thin) { cry('ib_burst', F.p, 0.8); Break.pool = IB.thin + 1.5; } smite(f, POUND, KNOCK, m.aim.x - Math.cos(e.th) * 2, m.aim.z - Math.sin(e.th) * 2, (o) => off(o) < 1.7 && flat(o, m.aim.x, m.aim.z) < D3.r + 0.3); }
    return heldOut(f, dt, m, t, () => { for (const Q of m.both ? e.feet : [F]) { Q.hold = false; spot(e, 7, Q.sd * 6.4, 0, _b); Q.p.y = floorAt(Q.p.x, Q.p.z) + 0.8; lift(e, Q, _b.x, _b.z, 0.7); } }, m.thin, () => { for (const Q of m.both ? e.feet : [F]) { Q.p.y = floorAt(Q.p.x, Q.p.z) + (m.thin ? -1.6 : 0.6) + 0.12 * Math.sin(G.t * 40); } });
  }
  if (m.k === 'swipe') {
    const u = smooth(0, 0.8, t), w = smooth(D3.at, D3.end, t); if (t < D3.at) tilt(0.7); e.want.sk.y += 3.0 * u * (1 - smooth(D3.end + 0.3, D3.dur, t)); /* the two of them meet before it, and do not go through one another */ for (let i = 0; i < 2; i++) { const sd = i ? 1 : -1, a = e.th + sd * lerp(lerp(0.35, 1.02, u), 0.15, w), r = lerp(8.5, 11.5, u); m.h = m.h || [new V3(), new V3()]; m.h[i].set(e.c.x + Math.cos(a) * r, floorAt(e.c.x + Math.cos(a) * r, e.c.z + Math.sin(a) * r) + lerp(2.8, 0.9, w) + 3.4 * u * (1 - w), e.c.z + Math.sin(a) * r); } e.smallTo = m.h; e.smallRate = t > D3.at ? 26 : 7;
    if (at(D3.at)) cry('ib_sweep', e.sk, 1); if (t > D3.at && t < D3.end) smite(f, SWIPE, LIGHT, e.c.x, e.c.z, (o) => { const r = flat(o, e.c.x, e.c.z); return off(o) < 1.0 && r > D3.r0 && r < D3.r1 && Math.abs(angDelta(e.th, Math.atan2(o.z - e.c.z, o.x - e.c.x))) < D3.half; }, m.hit); if (t > D3.dur) { e.smallTo = null; return false; } return true;
  }
  if (m.k === 'lunge') {
    if (t < D3.at) { if (t < D3.at - D3.lock) { tilt(1.1); const a = clamp(rel, -0.6, 0.6) + e.th, r = clamp(d + 1.5, 11, D3.far); m.a = a; m.aim.set(e.c.x + Math.cos(a) * r, 0, e.c.z + Math.sin(a) * r); } const u = smooth(0, 0.85, t); e.want.sk = spot(e, 9.4 - 4.5 * u, 0, 6 + 3.4 * u, new V3()); e.want.dir.set(Math.cos(m.a ?? e.th), -0.25 - 0.2 * u, Math.sin(m.a ?? e.th)).normalize(); e.want.gape = 0.15 + 0.8 * u; e.want.rate = 6; e.glowTo = 1; m.c0 = e.c.clone(); return true; }
    if (!m.go) { m.go = true; cry('ib_lunge', e.sk, 0.8); const k = pillarOn(e.c.x, e.c.z, m.aim.x + Math.cos(m.a) * 2.5, m.aim.z + Math.sin(m.a) * 2.5, 3.2); m.pillar = k; if (k >= 0) { const [x, z] = FALLS.at[k], l = Math.hypot(x - e.c.x, z - e.c.z); m.aim.set(x - (x - e.c.x) / l * 4.6, 0, z - (z - e.c.z) / l * 4.6); } m.r = Math.hypot(m.aim.x - m.c0.x, m.aim.z - m.c0.z); }
    const u = sat((t - D3.at) / D3.run), k = Math.max(0, m.r - 11) + 2.2; { const v = smooth(0, 1, u), x = m.c0.x + Math.cos(m.a) * k * v, z = m.c0.z + Math.sin(m.a) * k * v; if (((x / 27) ** 2 + ((z - HALL.z) / 14) ** 2) < 1 || Math.abs(z - HALL.z) < Math.abs(e.c.z - HALL.z)) { e.c.x = x; e.c.z = z; } } const y = floorAt(m.aim.x, m.aim.z); e.want.sk.set(m.aim.x - Math.cos(m.a) * 6.4, y + 1.25, m.aim.z - Math.sin(m.a) * 6.4); e.want.dir.set(Math.cos(m.a), -0.06, Math.sin(m.a)).normalize(); e.want.rate = 22; e.want.gape = u < 1 ? 0.8 : 0.2; e.want.hump = IB.hump - 1.2;
    if (u < 1) { const s0 = { x: m.c0.x + Math.cos(m.a) * 4, z: m.c0.z + Math.sin(m.a) * 4 }, s1 = { x: lerp(s0.x, m.aim.x + Math.cos(m.a), u), z: lerp(s0.z, m.aim.z + Math.sin(m.a), u) }; smite(f, LUNGE, KNOCK, m.c0.x, m.c0.z, (o) => off(o) < 2 && toSeg(o, s0, s1) < D3.r + 0.3, m.hit); return true; }
    if (!m.done) { m.done = true; e.glowTo = 0; shake(m.aim, 0.7, 36); cry('ib_slam', m.aim, 1); m.thin = m.pillar >= 0; m.end = D3.at + D3.run + (m.thin ? D3.held : D3.lie); if (m.thin) { Break.topple(m.pillar); shake(m.aim, 1, 40); } }
    return heldOut(f, dt, m, t, () => {}, m.thin, () => {});
  }
  if (m.k === 'drop') { const u = smooth(0, 0.8, t), w = smooth(D3.at - 0.16, D3.at, t), r = smooth(D3.at + 0.9, D3.dur, t); e.want.hump = lerp(IB.hump + 2.6 * u, 2.9, w * (1 - r)); e.want.sk.y = lerp(e.want.sk.y + 2 * u, 3.6, w * (1 - r)); e.want.rate = w > 0 && r <= 0 ? 24 : 4; if (at(D3.at)) { cry('ib_slam', e.c, 1); shake(e.c, 0.9, 40); Break.dust(e.c.x, 3.6, e.c.z, 5, 40); smite(f, DROP, FAR, e.c.x, e.c.z, (o) => off(o) < 1.3 && flat(o, e.c.x, e.c.z) < D3.r); } return t < D3.dur; }
  /* it cries, and the vault comes down */
  { const u = smooth(0, 0.7, t) * (1 - smooth(1.7, D3.dur, t)); e.want.hump += 1.8 * u; e.want.sk = spot(e, 9.4 - 3 * u, 0, 5 + 5.5 * u, new V3()); e.want.dir.set(Math.cos(e.th), 0.35 * u - 0.2, Math.sin(e.th)).normalize(); e.want.gape = 0.1 + 0.95 * u; e.want.rate = 5; e.glowTo = u; e.agape = u > 0.6; e.quake = 0.5 * u; e.wildTo = u; e.liftTo = u; if (at(D3.at)) { cry('ib_roar', e.sk, 1); shake(e.sk, 0.5, 50); rain(f, 5, 0.5, 0.95); } if (t >= D3.dur) { e.glowTo = 0; return false; } return true; }
}
/* fast in what it broke, its head brought down with it; and then not. `deep`: it is truly held, and its head can be come at */
function heldOut(f, dt, m, t, let_, deep, each) {
  const e = f.ib, left = () => m.end - t; if (deep && e.took > IB.capOut * f.hpMax && left() > IB.warn + 0.1) m.end = t + IB.warn + 0.1; const l = left();
  if (l > 0) { if (deep) { const u = smooth(0.15, 0.7, t - (m.since = m.since ?? t)); if (m.k === 'pound') { const y = floorAt(e.c.x + Math.cos(e.th) * 9, e.c.z + Math.sin(e.th) * 9); e.want.sk.lerp(_b.set(e.c.x + Math.cos(e.th) * 7.6, y + 1.7, e.c.z + Math.sin(e.th) * 7.6), u); e.want.dir.lerp(_c.set(Math.cos(e.th), 0.10, Math.sin(e.th)), u).normalize(); if (!m.both) J.aside(e, m.aim.x, m.aim.z, m.side ? 1 : -1, 1); e.want.hump = lerp(IB.hump, 5.2, u); e.want.rate = 7; } e.want.gape = 0.36 + 0.16 * Math.sin(G.t * 5) + 0.1 * Math.sin(G.t * 13.3); e.want.jaw = 12; e.wildTo = 0.15; e.open = u > 0.7; }
    const w = l < IB.warn ? 1 - l / IB.warn : 0; if (w > 0) { if (!m.warned) { m.warned = true; cry('ib_tug', m.aim, 1); } each(); e.want.sk.y += 0.2 * w * Math.sin(G.t * 40); e.want.hump += 1.1 * w; if (Math.random() < dt * 24) chips(m.aim, 1, 3, 0.16); } return true; }
  if (!m.free) { m.free = true; let_(); cry('ib_rip', e.sk, 1); shake(e.sk, 0.4, 30); if (deep) smite(f, WRENCH, KNOCK, e.c.x, e.c.z, (o) => off(o) < 2.6 && (flat(o, e.sk.x + e.skd.x * 3, e.sk.z + e.skd.z * 3) < 3.9 || flat(o, m.aim.x, m.aim.z) < 2.6)); }
  return l > -0.8;
}

/* ---------------- its body, laid where all that says ---------------- */
class Bearing {
  constructor(f, body) { this.f = f; this.b = body; this.t = 0; this.pts = Array.from({ length: SPN + 1 }, () => new V3()); this.key = Array.from({ length: 11 }, () => new V3()); this.feel = [new V3(), new V3(), new V3()]; }
  flinch() {} head(o) { const e = this.f.ib; return e.body ? sea(this.b.skull, o) : o.copy(this.f.aimAt); } hand(s, o) { return sea(this.b.hand[s > 0 ? 1 : 0], o); } blade() { return false; } dispose() { this.b.dispose(); }
  update(dt) {
    const f = this.f, e = f.ib, b = this.b; if (dt > 0) dt = Math.min(dt, 0.1); this.t += dt; const u = b.u; u.flash.value = damp(u.flash.value, f.flash * 0.8, 20, dt); u.uHurt.value = damp(u.uHurt.value, e.body ? sat(1 - f.hp / (f.hpMax * IB.out)) * 0.7 : 0.25 * sat(e.took / (IB.cap * f.hpMax)), 3, dt);
    if (!e.body) { b.noTrunk(); for (let i = 0; i < 2; i++) { const q = e.blows.find((k) => k.arm === i); if (q && q.s > 0.02) b.arm(i, q.S, q.H, q.pole, q.flat, q.face, q.s); else b.arm(i, _a, _a, UP, 0, UP, 0); b.arm(2 + i, _a, _a, UP, 0, UP, 0); } return; }
    const w = e.want || (poise(e, 0.1, 10, 0), e.want), k = 1 - Math.exp(-w.rate * dt); if (dt > 0) { e.hump += (w.hump - e.hump) * k; e.sk.lerp(w.sk, k); e.skd.lerp(w.dir, k).normalize(); e.gape = (e.gape ?? 0.1) + (w.gape - e.gape) * (w.jaw ? 1 - Math.exp(-w.jaw * dt) : Math.min(1, k * 1.4)); e.quake = damp(e.quake, 0, 6, dt); e.lift = damp(e.lift || 0, e.liftTo || 0, 6, dt); e.liftTo = 0; const j = e.quake; if (j > 0.02) { e.sk.x += 0.10 * j * Math.sin(G.t * 61); e.sk.y += 0.12 * j * Math.sin(G.t * 53 + 1); e.sk.z += 0.10 * j * Math.sin(G.t * 67 + 2); e.hump += 0.09 * j * Math.sin(G.t * 57); } }
    /* the end that drags comes after, as a rope does */
    const K = this.key, hip = spot(e, -5.5, 0, 0, _a); hip.y = Math.max(floorAt(hip.x, hip.z) + 2.2, e.hump - 4.2); let lead = hip.clone(); for (let i = 0; i < 6; i++) { const q = e.tail[i]; _b.subVectors(q, lead); const l = _b.length() || 1, m = 2.7; if (l > m) q.copy(lead).addScaledVector(_b, m / l); const r = [2.0, 1.55, 1.15, 0.8, 0.55, 0.4][i], g = floorAt(q.x, q.z) + r * 0.8; q.y = iceAt(q.x, q.z) > 9 ? Math.max(q.y, g) : damp(q.y, g + (i ? 0 : 0.6), 4, dt); lead = q; }
    for (let i = 0; i < 6; i++) K[i].copy(e.tail[5 - i]); K[6].copy(hip); spot(e, -0.6, 0, e.hump, K[7]); spot(e, 3.4, 0, e.hump - 0.5, K[8]); K[10].copy(e.sk).addScaledVector(e.skd, -1.5); K[9].lerpVectors(K[8], K[10], 0.55); K[9].y = Math.max(K[9].y, K[10].y * 0.4 + K[8].y * 0.6 + 0.4);
    /* points at even distances along that */
    const P = this.pts, len = [0]; for (let i = 1; i < 11; i++) len.push(len[i - 1] + K[i].distanceTo(K[i - 1])); const L = len[10]; for (let i = 0; i <= SPN; i++) { const s = i / SPN * L; let j = 1; while (j < 10 && len[j] < s) j++; const v = (s - len[j - 1]) / Math.max(len[j] - len[j - 1], 1e-3), p0 = K[Math.max(0, j - 2)], p1 = K[j - 1], p2 = K[j], p3 = K[Math.min(10, j + 1)], v2 = v * v, v3 = v2 * v; for (const c of ['x', 'y', 'z']) P[i][c] = 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * v + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * v2 + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * v3); }
    b.spine(P); { rt(e, _b); const c = Math.cos(e.roll || 0), n = Math.sin(e.roll || 0); b.head(e.sk, e.skd, _c.set(_b.x * n, c, _b.z * n), e.gape); } b.tongue(this.t, Math.min(e.tongueK ?? 0.2, 0.25 + e.gape * 1.1), (e.lift || 0) + 0.25 * sat(e.gape), 0.6 * Math.sin(this.t * 0.8), f.dead ? 0 : e.wild || 0); J.body(e, b); u.uThroat.value = damp(u.uThroat.value, e.glowTo || 0, 5, dt);
    for (const F of e.feet) { spot(e, 2.6, F.sd * 2.3, e.hump - 0.4, _a); rt(e, _b).multiplyScalar(F.sd * 0.75).addScaledVector(UP, 1); _c.set(F.p.x - e.c.x, 0, F.p.z - e.c.z).normalize(); const i = F.sd > 0 ? 3 : 2, S = J.root(b, _a.clone()), H = F.p.clone(), fc = _c.clone(); b.arm(i, S, H, J.clear(e, i, S, H, _b.clone(), dt), F.k, fc, 1, J.bow(e, i, dt)); J.laid(b, i); }
    for (let i = 0; i < 2; i++) { const sd = i ? 1 : -1, q = e.small[i]; if (e.smallTo) _a.copy(e.smallTo[i]); else { spot(e, 8.8, sd * 4.2, 0, _a); _a.y = Math.max(floorAt(_a.x, _a.z) + 2.1, e.hump - 4.6 + 0.4 * Math.sin(this.t * 1.3 + i)); } J.away(_a, 0.7); q.lerp(_a, 1 - Math.exp(-(e.smallTo ? e.smallRate : 4) * dt)); J.away(q, 0.5); spot(e, 5.2, sd * 1.2, e.hump - 2.5, _a); rt(e, _b).multiplyScalar(sd).addScaledVector(UP, 0.7); _c.set(q.x - _a.x, 0, q.z - _a.z).normalize(); const S = J.root(b, _a.clone()), fc = _c.clone(); b.arm(i, S, q.clone(), J.clear(e, i, S, q, _b.clone(), dt), e.smallTo ? 0.8 : 0.35, fc, 1, J.bow(e, i, dt)); J.laid(b, i); }
    const p = G.player; loc(p, _d); for (let i = 0; i < 3; i++) { _a.copy(e.sk).addScaledVector(e.skd, 5.4 + i * 0.7); rt(e, _b); _a.addScaledVector(_b, (i - 1) * 1.6); const d = flat(_d, _a.x, _a.z), k2 = f.dead ? 0 : sat(3.4 / Math.max(d, 0.1)) * 0.6; _a.x += (_d.x - _a.x) * k2; _a.z += (_d.z - _a.z) * k2; _a.y = Math.max(floorAt(_a.x, _a.z) + 0.15, e.sk.y - 5.4); _a.x += 0.5 * Math.sin(this.t * 1.1 + i * 2); _a.z += 0.5 * Math.cos(this.t * 0.9 + i); this.feel[i].lerp(_a, this.t < 0.1 ? 1 : 1 - Math.exp(-3 * dt)); } b.feelers(this.feel, this.t);
  }
}

/* ---------------- its mind ---------------- */
function wake(f, quiet) { const e = f.ib; e.stage = 1; e.t = 0; f.ai = 'fight'; f.woke = true; if (!Break.on) Break.start(G.ice.group); Break.dimTo = 0.34; G.boss = f; G.emit('boss', f); if (!quiet) { cry('ib_far', _a.set(1, 12, -44), 1); } e.cool = quiet ? 1.2 : 3.2; }
function calm(f) { const e = f.ib; Object.assign(e, fresh()); f.hp = f.hpMax; f.ai = 'idle'; f.act = null; if (G.boss === f) G.boss = null; Break.stop(); }
/* what one who has it marked is turned at, and where it is said to be: the arm that is out, else its shadow on the wall; and out, its head when it can be come at, else the nearest of it */
function mark(f, tg) {
  const e = f.ib, m = _a; loc(tg, _b); if (e.body) { if (e.agape && !f.dead) m.copy(e.sk).addScaledVector(e.skd, 1.5); else if (e.open || f.dead) m.copy(e.sk).addScaledVector(e.skd, 2.2); else { let b = 1e9; const near = (q, k) => { const d = q.distanceTo(_b) * k; if (d < b) { b = d; m.copy(q); } }; near(_c.copy(e.sk).addScaledVector(e.skd, 2), 0.8); for (const F of e.feet) near(_d.copy(F.p).setY(Math.min(F.p.y + 0.6, 6)), 1); } }
  else { const h = G.lock && G.lock.chosen(f), q = (h && e.blows.find((k) => k.arm === h.arm)) || e.blows.find((k) => k.stuck) || e.blows.find((k) => k.s > 0.5); if (q) nearArm(f, q, _b, m); else { m.copy(e.sh.p); if (e.sh.low > 0.6) m.y = Math.max(floorOf(m.x, m.z) + 0.1, m.y); else { const g = bearing(m.x, m.z), r = Math.min(Math.hypot(m.x, m.z - HALL.z), wallAt(g) + 1); m.x = Math.cos(g * D) * r; m.z = HALL.z + Math.sin(g * D) * r; m.y = 7; } } }
  if (e.aim) e.aim.lerp(m, e.aim.distanceTo(m) > 6 ? 0.12 : 0.35); else e.aim = m.clone(); sea(e.aim, f.aimAt); _c.copy(m); _c.y = 0; sea(_c, _d); f.pos.set(_d.x, e.body ? 3.4 : clamp(m.y - 0.9, 3.2, 5), _d.z);
}
/* the place on an arm that is nearest to whoever stands at `at`, and not over their head */
function nearArm(f, q, at, m) { const L = f.anim.b.line[q.arm]; let b = 1e9; for (let i = 3; i <= ARMN; i++) { const y = L[i].y - at.y; if (y > 2.3) continue; const d = L[i].distanceTo(at); if (d < b) { b = d; m.copy(L[i]); } } if (b === 1e9) m.copy(q.H); return m; }
export function mind(f, dt, tg) {
  const e = f.ib; f.mode = 'move'; f.vel.set(0, 0, 0); if (!G.ice || !G.ice.done || !G.ice.pinned) return true; if (!e.stage && !tg) return true; const p = tg || G.player; loc(p, _a); const inn = G.ice.inn && _a.z < 6;
  if (!e.stage) { if (inn && p.zone === 'sea') { e.wait += dt; if (e.wait > 0.8 || f.row.at_ === 'out' || f.row.at_ === 'holes' || f.row.at_ === 'jaws') { wake(f, f.row.at_ && f.row.at_ !== true); if (f.row.at_ === 'holes') middle(f); if (f.row.at_ === 'out') { middle(f); f.hp = Math.round(f.hpMax * IB.out); e.stage = 2; begin3(f); } if (f.row.at_ === 'jaws') whole(f); } } else e.wait = 0; e.aim = null; f.aimAt.copy(sea(_b.set(1, 9, -38), _c)); return true; }
  if (!e.voiced) e.voiced = readyVoice(); /* its voice is fetched as the fight begins, and not when it first opens its mouth */
  e.t += dt; e.k = damp(e.k, 1, 1.6, dt); Break.update(dt, e.k); raining(f);
  /* gone from the hall, it goes back to where it was, and is whole; and one who stands in the way in is not struck, and it mends */
  const away = _a.z > 9; e.lostT = away ? e.lostT + dt : 0; if (e.lostT > 4 && e.stage < 3) f.hp = Math.min(f.hpMax * (e.stage === 2 ? IB.two : 1), f.hp + f.hpMax * IB.mend * dt); if ((_a.z > 40 || p.zone !== f.zone) && e.lostT > IB.lost || !tg && e.lostT > IB.lost) { calm(f); return true; }
  if (e.out >= 0 && e.out < 90) { comeOut(f, dt); if (e.body && e.want) J.over(e, dt, f.anim.b); shade(f, dt); if (e.body) mark(f, p); else { const h = Break.holes[LAST]; f.aimAt.copy(sea(_b.set(h.x, 8, h.z), _c)); } return true; }
  if (e.stage === 3) { if (!away || e.mv) outMind(f, dt, p); else { e.pl = null; e.agape = false; poise(e, 0.1, 12, 0); } if (!away) { loc(p, _a); J.bite(f, dt, p, e.pl || _a.clone(), !!e.mv && (e.mv.k !== 'pound' && e.mv.k !== 'swipe')); } else e.bt = null; J.after(f, dt); J.over(e, dt, f.anim.b); for (const F of e.feet) step(f, F, dt); walkFeet(e); mark(f, p); return true; }
  if (e.stage === 1 && f.hp <= f.hpMax * IB.two) e.stage = 2;
  if (f.hp <= f.hpMax * IB.out + 1 && !e.leave) { e.leave = true; for (const b of e.blows) if (b.t < 1e8 && b.end - b.t > 0.3) b.end = Math.min(b.end, Math.max(b.t + 0.3, 0)); }
  for (let i = e.blows.length - 1; i >= 0; i--) { const b = e.blows[i]; b.t += b.arrived === undefined ? 0 : dt; if (e.leave && !b.through) { Break.crack(b.arm, 0, 0, 0, 0, 1, 0, 0); if (b.i !== undefined) Break.holes[b.i].shut = 0; e.blows.splice(i, 1); e.arms[b.arm].to = null; continue; } if (!T[b.k](f, b, dt)) { e.blows.splice(i, 1); e.arms[b.arm].to = null; if (!e.blows.length) { const R = rollOf(f, 'gap'), g = e.stage === 2 ? IB.gap2 : IB.gap; e.cool = R.range(g[0], g[1]); } } }
  e.took = Math.max(0, ...e.blows.map((b) => b.took), 0); if (e.leave && !e.blows.length) { begin3(f); return true; } if (!e.leave) second(f, p);
  if (!e.blows.length) { /* it goes round: after whoever is by a wall, and round and round one who is not */ e.sh.want = 0.32; loc(p, _a); const r = Math.hypot(_a.x, _a.z - HALL.z), b = bearing(_a.x, _a.z); e.go = (e.go ?? 270) + dt * 26 * (e.n % 2 ? 1 : -1); drift(f, dt, { b: r > 12 ? b + 22 * Math.sin(G.t * 0.5) : e.go }, 11); if ((e.prowl -= dt) <= 0) { e.prowl = 3.4 + Math.random() * 2; cry('ib_prowl', e.sh.p, 0.7); } e.cool -= dt; if (e.cool <= 0 && !choose(f, p)) e.cool = 0.5; }
  shade(f, dt); mark(f, p); return true;
}
const begin3 = (f) => { const e = f.ib; e.stage = 2; e.out = 0; e.blows.length = 0; e.rain.length = 0; for (const a of e.arms) a.to = null; };
/* as it is with half of it done, for the links that begin there */
function middle(f) { const e = f.ib; e.stage = 2; f.hp = Math.round(f.hpMax * IB.two) - 1; for (const i of [1, 3, 4, 6]) Break.open(i, true); Break.topple(0, true); }
/* out already, for the link that is its great bite */
function whole(f) { const e = f.ib, h = Break.holes[LAST]; middle(f); f.hp = Math.round(f.hpMax * IB.out); Break.topple(1, true); Break.open(LAST, true); Break.dimTo = 0; Break.pool = IB.thin + 1.5; e.sh.on = 0; e.sh.k = 0; appear(f); e.c.set(h.x + h.nx * 6, 0, h.z + h.nz * 6); for (const F of e.feet) { spot(e, 7, F.sd * 6.4, 0, F.p); F.p.y = floorAt(F.p.x, F.p.z) + 0.75; F.k = 1; } e.hump = IB.hump; spot(e, 9, 0, 7, e.sk); e.tail.forEach((q, i) => spot(e, -7 - i * 2.6, 0, 5, q)); e.want = null; e.stage = 3; e.out = 99; e.cool = 2.6; e.cd = { pound: G.t + 8, swipe: G.t + 9, lunge: G.t + 9, rain: G.t + 14 }; }
/* its great hands go after it as it walks and turns, one and then the other */
function walkFeet(e) { if (e.feet.some((F) => F.t < 1 || F.hold)) return; let w = null, m = 2.8; for (const F of e.feet) { spot(e, 7, F.sd * 6.4, 0, _b); const d = flat(F.p, _b.x, _b.z); if (d > m) { m = d; w = F; } } if (w) { spot(e, 7.8, w.sd * 6.4, 0, _b); lift(e, w, _b.x, _b.z, 0.62); } }

/* what a point is in, or nothing: 'arm' (fast, and to be hurt), 'moving', 'head', 'skull', 'great', 'small', 'back' */
function touch(f, x, y, z, pad) {
  const e = f.ib, b = f.anim.b, near = (q, r) => (q.x - x) ** 2 + (q.y - y) ** 2 + (q.z - z) ** 2 < (r + pad) ** 2;
  if (!e.body) { for (const q of e.blows) { if (q.s < 0.5) continue; const L = b.line[q.arm]; for (let i = 0; i < ARMN; i++) for (const v of [0, 0.5]) { _q.lerpVectors(L[i], L[i + 1], v); if (near(_q, lerp(ARM.r0, ARM.r1, i / ARMN) * 1.05 + 0.1)) { e.hitBlow = q; return q.stuck ? 'arm' : 'moving'; } } if (near(q.H, 0.95) || near(_q.copy(q.H).addScaledVector(q.face, 0.9), 0.8)) { e.hitBlow = q; return q.stuck ? 'arm' : 'moving'; } } return null; }
  if (e.agape) { /* open: its throat, its tongue and the roof of it */ if (near(_q.copy(e.sk).addScaledVector(e.skd, 1.2), 1.25)) return 'mouth'; for (const q of b.tg) if (near(q, 0.6)) return 'mouth'; for (let i = 2; i < 6; i++) if (near(_q.copy(e.sk).addScaledVector(e.skd, i).setY(e.sk.y + e.skd.y * i - 0.5), 0.6)) return 'mouth'; }
  for (let i = -1; i < 7; i++) { _q.copy(e.sk).addScaledVector(e.skd, i); if (near(_q, i < 3 ? 1.5 : 1.0)) return e.open ? 'head' : 'skull'; }
  for (let i = 2; i < 4; i++) { const L = b.line[i]; for (let k = 0; k <= ARMN; k++) if (near(L[k], lerp(GREAT.r0, GREAT.r1, k / ARMN) * 1.1 + 0.15)) return 'great'; if (near(b.hand[i], 1.5)) return 'great'; }
  for (let i = 0; i < 2; i++) { const L = b.line[i]; for (let k = 0; k <= ARMN; k++) if (near(L[k], 0.62)) return 'small'; }
  for (let i = 3; i <= SPN; i++) if (near(b.back[i], [0, 0, 0, 1, 1.3, 1.7, 2.1, 2.6, 2.9, 3, 3, 2.7, 2.1, 1.6, 1.2, 1.1][i] * 0.9)) return 'back'; return null;
}
export function attachIcebound(f) {
  const body = new Body(), e = f.ib = fresh(); body.root.rotation.y = TURN; f.rig = { root: body.root, mesh: body.mesh }; f.aimAt = new V3(f.pos.x, 8, f.pos.z); f.anim = new Bearing(f, body); f.heavies = false; f.noPush = true; f.unique = true; f.farLock = 130; f.boss = false; if (!WAR.dread.includes('icebound')) WAR.dread.push('icebound');
  f.physics = () => {}; f.onStagger = () => { f.post = 0; }; f.onParried = () => {};
  Object.defineProperty(f, 'armor', { get: () => IB.soft[e.partT === G.t ? e.part : e.body ? (e.open ? 'head' : 'skull') : 'moving'], set() {}, configurable: true });
  f.centre = (o) => o.copy(f.aimAt); f.headPos = (o) => o.copy(f.aimAt);
  /* with both its arms held at once, either can be chosen (actors/lockon.js; Session 3857) */
  f.parts = [0, 1].map((arm) => ({ id: 'arm' + arm, what: 'an arm that is held', arm, at: (o) => { const q = !e.body && e.blows.find((k) => k.arm === arm && k.stuck); if (!q) return false; loc(G.player, _pa); sea(nearArm(f, q, _pa, _pm), o); return true; } }));
  const felt = (k, x, y, z) => { e.part = k; e.partT = G.t; const [X, Z] = out(x, z); e.hx = X; e.hy = y; e.hz = Z; };
  f.grazed = (p) => { const [x, z] = into(p.x, p.z); const k = touch(f, x, p.y, z, 0.7) || (e.body ? 'back' : 'moving'); felt(k, x, p.y, z); e.where = k; };   /* what of it has no name (actors/drawnbody.js) */
  f.within = (X, Y, Z, pad = 0) => { const [x, z] = into(X, Z), k = touch(f, x, Y, z, pad + 0.05); if (k) { felt(k === 'arm' || k === 'head' || k === 'mouth' ? 'shot' : k, x, Y, z); e.where = k; } return !!k; };
  f.swept = (att, b0, t0, b1, t1, o) => { let best = null; for (let s = 1; s <= 3; s++) for (let k = 0; k <= 7; k++) { const u = s / 3, w = k / 7 * 1.08; _a.lerpVectors(b0, b1, u); _b.lerpVectors(t0, t1, u); _a.lerp(_b, w); const [x, z] = into(_a.x, _a.z), q = touch(f, x, _a.y, z, 0.1); if (q && (!best || q === 'head' || q === 'mouth')) { best = q; o.copy(_a); felt(q, x, _a.y, z); e.where = q; if (q === 'arm' || q === 'head' || q === 'mouth') return true; } } return !!best; };
  /* a body is kept out of what of it is low enough to meet one */
  f.shove = (p) => { if (!e.body && !e.blows.length) return; loc(p, _a); const px0 = _a.x, pz0 = _a.z, y0 = p.pos.y, y1 = y0 + p.height; let px = px0, pz = pz0; const push = (q, r) => { if (q.y - r > y1 - 0.2 || q.y + r < y0 + 0.2) return; const dx = px - q.x, dz = pz - q.z, l = Math.hypot(dx, dz), w = r + p.radius - l; if (w > 0) { const m = Math.min(w, 0.25) / (l || 1); px += (l ? dx : 1) * m; pz += dz * m; } }; const b = f.anim.b; if (!e.body) for (const q of e.blows) { if (!q.stuck) continue; for (let i = 0; i <= ARMN; i++) push(b.line[q.arm][i], lerp(ARM.r0, ARM.r1, i / ARMN) * 0.9); push(q.H, 0.6); } else { if (e.agape) push(_q.copy(e.sk).addScaledVector(e.skd, 0.2), 1.25); else for (let i = -1; i < 7; i++) push(_q.copy(e.sk).addScaledVector(e.skd, i), i < 3 ? 1.3 : 0.8); for (let i = 2; i < 4; i++) { push(b.hand[i], 1.0); for (let k = 4; k <= ARMN; k++) push(b.line[i][k], 0.8); } for (let i = 3; i < 11; i++) push(b.back[i], 1.6); } const dx = px - px0, dz = pz - pz0, l = Math.hypot(dx, dz); if (l > 0) { const k = Math.min(l, 0.3) / l, [X, Z] = out(dx * k, dz * k); p.pos.x += X; p.pos.z += Z; } };
  /* the view of one who has it marked, and of nobody else: turned toward it at a hand's pace, tipped up for what stands high */
  f.eye = (cam, p, dt) => { if (p.down && p.down.eyeAt) { cam.eyeFar = damp(cam.eyeFar || 0, 5, 2.4, dt); return; } const dx = f.aimAt.x - p.pos.x, dz = f.aimAt.z - p.pos.z, d = Math.hypot(dx, dz); if (d > 1) { const go = angDelta(cam.yaw, Math.atan2(-dx, -dz)); cam.yaw += clamp(go * (1 - Math.exp(-4.2 * dt)), -2.6 * dt, 2.6 * dt) * sat((d - 1) / 2.5); } const up = f.aimAt.y - p.pos.y - 1.4, want = clamp(0.16 - Math.atan2(up, d + 5) * 0.6, -0.26, 0.24); cam.pitch = damp(cam.pitch, want, 2.4, dt); cam.eyeFar = damp(cam.eyeFar || 0, e.body ? 3.2 : 1.6, 2.4, dt); };
  const hurt = f.onHurt.bind(f); let last = f.hp; f.onHurt = (from, def, kx, kz) => { const lost = Math.max(0, last - f.hp); hurt(from, def, kx, kz); f.act = null; f.mode = 'move'; f.vel.set(0, 0, 0); f.post = 0; body.u.hit.value.set(e.hx, e.hy, e.hz); last = f.hp; const k = e.partT === G.t ? e.part : null; if (!e.body && e.hitBlow && k) e.hitBlow.took += lost; else if (e.body) e.took += lost; if (e.body && k && !f.dead && (e.where === 'mouth' || e.where === 'head' || e.where === 'skull')) J.flinch(e, e.where === 'mouth' ? 1.4 : e.where === 'head' ? 1 : 0.6, ...into(from ? from.pos.x : e.hx, from ? from.pos.z : e.hz)); if (k === 'arm' || k === 'head' || k === 'shot' || k === 'mouth') { say('ib_hurt', _a.set(e.hx, e.hy, e.hz), 0.8); G.fx?.burst(_a, [0.5, 1.6, 2.2], 14, 4, 0.09); } };
  /* nothing takes from it what it has begun; and it cannot die before it has come out */
  Object.defineProperty(f, 'hp', { get: () => e.hp_ ?? f.hpMax, set(v) { e.hp_ = e.stage < 3 && e.stage ? Math.max(v, f.hpMax * (e.body ? 0.04 : IB.out)) : v; }, configurable: true }); f.hp = f.hpMax;
  const tick = f.anim.update.bind(f.anim); f.anim.update = (dt, s) => { last = f.hp; if (f.dead) end(f, dt); tick(dt, s); };
  const die = f.onDie.bind(f); f.onDie = (from, kx, kz) => { e.mv = null; e.open = e.agape = false; e.bt = null; e.roll = 0; e.pl = null; e.give = null; e.rain.length = 0; e.smallTo = null; e.glowTo = 0; for (const F of e.feet || []) F.hold = false; die(from, kx, kz); cry('ib_cry', e.sk, 0.8); G.cam?.shake(0.7); const [X, Z] = out(e.sk.x, e.sk.z); f.pos.set(X, 3.4, Z); };
  const reset = f.reset.bind(f); f.reset = () => { reset(); calm(f); }; const dispose = f.dispose.bind(f); f.dispose = () => { if (G.boss === f) G.boss = null; if (e.stage) Break.stop(); dispose(); };
}
/* it goes down, and the ice has it again: white from the ends inward, and still. The day stays in the hall */
function end(f, dt) { const e = f.ib; if (f.deadT > 15) f.deadT = 15; if (!e.body) return; Break.update(dt, 1); e.dying += dt; const t = e.dying, u = smooth(0, 1.5, t); poise(e, 0.1, 10, 0); const y = floorAt(e.c.x + Math.cos(e.th) * 9, e.c.z + Math.sin(e.th) * 9); e.want.hump = lerp(IB.hump, 3.4, u); e.want.sk = spot(e, 8.6, 1.2, lerp(e.sk.y, y + 1.0, u), new V3()); e.want.dir.set(Math.cos(e.th + 0.2), -0.04, Math.sin(e.th + 0.2)).normalize(); e.want.gape = 0.35; e.want.rate = 3.2; if (t > 1.1 && t - dt <= 1.1) { cry('ib_slam', e.sk, 1); cry('ib_fall', e.sk, 0.6); shake(e.sk, 0.8, 40); Break.dust(e.sk.x, 3.6, e.sk.z, 4, 40); } f.anim.b.u.uFrost.value = smooth(1.6, 7, t); for (const F of e.feet) { if (F.p.y < 3.6) F.p.y = damp(F.p.y, floorAt(F.p.x, F.p.z) + 0.6, 3, dt); step(f, F, dt); } }
