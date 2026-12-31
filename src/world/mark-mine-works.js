/* global THREE */
/* What moves in the iron mine (Session 4015): the cage in its shaft, and the weight that is dropped on the blade.

   THE CAGE goes down with whoever comes in at the head, and up again from the ledge, which is the way back.
   THE WEIGHT is the only thing that breaks adamant: wound up at the gantry and let go. For one with a token it breaks one piece off; it falls to the
   foot, twenty metres under whoever did it, and lies there. The blade rings.
   LEAVE. The blade is the captains', and nobody lets a stranger at the weight: a man of theirs stands at the winch (mark-mine-folk.js) and it does not turn for one who has no `leave()`. Leave is a captain's token, won in the ring of shields
   (mark-captains.js; his A on #3630, 29 Dec 2026; Session 4103), and it is good for the weight once: ONE piece comes off for it. Let go by one with none, it rings, and nothing breaks
   THE ROOF no longer falls (it dropped stones on whoever walked under the ledge; he found that more annoying than cool, 29 Dec 2026; Session 4117). The great gate's way has a fall of its own, mark-stones-tunnel.js */
import { G } from '../game/ctx.js';
import { S } from '../game/state.js';
import { owed, strikeFor, win } from './mark-captains.js';
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { lambert } from '../render/shared.js';
import { lerp } from '../core/util.js';
import * as P from './mark-mine-plan.js';
import { bar, rock, adamant, bedrock } from './mark-mine-hall.js';
import { leaf, runHole } from './mark-mine-hole.js';
import './mark-mine-sounds.js';

const { ID, CAGE, FOOT, SHELF, SPUR } = P, heard = (n, x, y, z, v = 1) => G.sound && G.sound.play(n, { at: { x, y, z }, vol: v });

/* ---------------- leave */
export const leave = () => !!owed();
/* for a jump-in: one captain has been beaten, and his token is in your pack */
export const giveLeave = (id = 'osk') => { S.w.day = Math.max(S.w.day || 1, 3); win(id, 1); };

/* ---------------- the cage ---------------- */
const cage = { y: 0, to: 0, group: null, floor: null, sides: [], up: null, noise: 0 };
export const Cage = cage;
/* set at the top, on its way down, for one about to be stood in it (the yard's door calls this before the room is shown) */
export function cageFrom(top) { cage.y = top ? CAGE.top : 0; cage.to = 0; cage.up = null; cage.noise = 0; setCage(); }
function setCage() {
  if (!cage.group) return; const y = cage.y; cage.group.position.y = y; cage.floor.y = y + 0.02; const shut = y > 0.05;
  cage.sides.forEach((s, i) => { s.y0 = y - 0.2; s.y1 = y + 1.1; s.dead = i === 3 && !shut; }); cage.gate.visible = shut;
}
function* makeCage(g, zone) {
  const M = new Mesher(4021), T = new Mesher(4022), h = CAGE.h, w = 0x5c4630, iron = 0x3a3a3e; M.ink(w, SURF.wood, 0.1); for (let i = 0; i < 9; i++) M.box(-h + (i + 0.5) * h * 2 / 9, -0.05, 0, h / 9 - 0.01, 0.05, h);
  for (const a of [-1, 1]) for (const b of [-1, 1]) bar(M, [a * h, -0.1, b * h], [a * h, 2.6, b * h], 0.06, iron, SURF.plain); for (const [a, b] of [[[-1, -1], [-1, 1]], [[1, -1], [1, 1]], [[-1, 1], [1, 1]]]) for (const y of [0.5, 1.05]) bar(M, [a[0] * h, y, a[1] * h], [b[0] * h, y, b[1] * h], 0.035, iron, SURF.plain);
  for (const s of [-1, 1]) { bar(M, [s * h, 2.55, -h], [s * h, 2.55, h], 0.06, iron, SURF.plain); bar(M, [-h, 2.55, s * h], [h, 2.55, s * h], 0.06, iron, SURF.plain); bar(M, [s * h, 2.6, 0], [0, 3.5, 0], 0.05, iron, SURF.plain); bar(M, [0, 2.6, s * h], [0, 3.5, 0], 0.05, iron, SURF.plain); }
  bar(M, [0, 3.5, 0], [0, 40, 0], 0.035, 0x6a5c44, SURF.plain); M.ink(0xffc070, SURF.window, 0.02).box(0.9, 2.2, 0.9, 0.09, 0.13, 0.09); M.ink(iron, SURF.plain, 0.04).box(0.9, 2.38, 0.9, 0.13, 0.04, 0.13);
  for (const y of [0.5, 1.05]) bar(T, [-h, y, -h], [h, y, -h], 0.035, iron, SURF.plain);
  const G1 = new THREE.Group(); G1.position.set(CAGE.x, 0, CAGE.z); G1.add(M.mesh('mark:mine:cage'), (cage.gate = T.mesh('mark:mine:gate'))); G1.traverse((o) => { o.frustumCulled = false; }); g.add(G1); cage.group = G1;
  cage.floor = zone.floor(CAGE.x, CAGE.z, h, h, 0, 0.02, true); cage.sides = [[h, 0, 0.06, h], [-h, 0, 0.06, h], [0, h, h, 0.06], [0, -h, h, 0.06]].map(([x, z, a, b]) => zone.box(CAGE.x + x, CAGE.z + z, a, b, 0, 0, 1)); setCage(); yield;
}
const aboard = (p) => Math.abs(p.pos.x - CAGE.x) < CAGE.h && Math.abs(p.pos.z - CAGE.z) < CAGE.h && Math.abs(p.pos.y - cage.y) < 1.4;
function runCage(p, dt) {
  if (cage.y === cage.to && !cage.up) return; const was = cage.y, on = aboard(p) && p.grounded, d = cage.to - cage.y, v = CAGE.pace * Math.min(1, 0.25 + Math.abs(d) * 0.5); cage.y = Math.abs(d) <= v * dt ? cage.to : cage.y + Math.sign(d) * v * dt;
  setCage(); if (on) p.pos.y += cage.y - was;
  cage.noise -= dt; if (cage.noise <= 0 && cage.y !== cage.to) { cage.noise = 1.75; heard('mm_cage', CAGE.x, cage.y + 2, CAGE.z); }
  if (cage.y === cage.to && was !== cage.y && !cage.up) { heard('mm_cage_down', CAGE.x, cage.y, CAGE.z); G.cam.shake(0.12); }
  if (cage.up && cage.y > CAGE.top - 9) { const go = cage.up; cage.up = null; go(); }
}

/* ---------------- the weight ---------------- */
const weight = { y: SPUR.top, v: 0, state: 'down', t: 0, ring: 0, group: null, chain: null, noise: 0 };
export const Weight = weight;
const UP = -4.6, LOW = SPUR.top + 0.05;
function* makeWeight(g) {
  const M = new Mesher(4023), C = new Mesher(4024); M.ink(0x46464b, SURF.plain, 0.06).drum(0, 0.35, 0, 0.95, 0.85, 1.5, 10, true, 0.8); M.drum(0, 0, 0, 0.12, 0.95, 0.35, 10, false, 0.7, true); M.ink(0x2e2e32, SURF.plain, 0.05); for (const y of [0.55, 1.35]) M.drum(0, y, 0, 0.99, 0.97, 0.14, 10); bar(M, [0, 1.8, 0], [0, 2.4, 0], 0.09, 0x2e2e32, SURF.plain);
  const m = lambert({ vertexColors: true }), w = new THREE.Group(); w.position.set(SPUR.x, LOW, SPUR.z); w.add(M.mesh('mark:mine:weight')); g.add(w); weight.group = w; void m;
  for (let i = 0; i < 12; i++) C.ink(0x3a3a3e, SURF.plain, 0.1).box(0, -(i + 0.5) / 12, 0, i % 2 ? 0.09 : 0.03, 0.045, i % 2 ? 0.03 : 0.09); const c = C.mesh('mark:mine:chain'); c.position.set(SPUR.x, P.HEADTREE.y, SPUR.z); c.matrixAutoUpdate = true; g.add(c); weight.chain = c; hang(); yield;
  /* the winch: a drum of rope on two feet, a crank at each end */
  const W = new Mesher(4025), [x, z] = P.WINCH, y = SHELF + 0.06, yaw = Math.atan2(-(P.DECK.b[1] - P.DECK.a[1]), P.DECK.b[0] - P.DECK.a[0]); W.at(x, y, z, yaw); for (const s of [-1, 1]) { W.ink(0x5c4630, SURF.wood, 0.1).box(0, 0.45, s * 0.62, 0.3, 0.45, 0.07); W.ink(0x3a3a3e, SURF.plain, 0.05).box(0, 0.85, s * 0.8, 0.03, 0.26, 0.03); W.box(0, 1.1, s * 0.92, 0.03, 0.03, 0.13); } W.ink(0x8a7a5e, SURF.cloth, 0.1); for (let i = 0; i < 6; i++) W.box(0, 0.78, -0.5 + i * 0.2, 0.19, 0.19, 0.09); W.at(0, 0, 0); g.add(W.mesh('mark:mine:winch')); Zones[ID].box(x, z, 0.35, 0.75, yaw, y - 1, y + 1);
}
function hang() { weight.group.position.y = weight.y; weight.chain.scale.y = Math.max(0.2, P.HEADTREE.y - weight.y - 2.3); weight.chain.updateMatrix(); }
export const wind = () => { if (weight.state !== 'down' || !leave()) return; weight.state = 'winding'; weight.noise = 0; };
export const loose = () => { if (weight.state !== 'up') return; weight.state = 'falling'; weight.v = 0; };
function runWeight(p, dt) {
  const w = weight; w.ring = Math.max(0, w.ring - dt / 5);
  if (w.state === 'winding') { w.y += dt * 2.6; w.noise -= dt; if (w.noise <= 0) { w.noise = 2; heard('mm_wind', P.WINCH[0], SHELF + 1, P.WINCH[1]); } if (w.y >= UP) { w.y = UP; w.state = 'up'; } hang(); }
  else if (w.state === 'falling') { w.v += 24 * dt; w.y -= w.v * dt; if (w.y <= LOW) { w.y = LOW; w.state = 'down'; struck(p); } hang(); }
}
function struck() {
  weight.ring = 1; heard('mm_strike', SPUR.x, SPUR.top, SPUR.z); G.cam.shake(0.55); const F = G.fx; if (F) { F.burst({ x: SPUR.x, y: SPUR.top + 0.3, z: SPUR.z }, [0.5, 1.5, 0.95], 40, 7, 0.09); dust(SPUR.x, SPUR.top + 0.3, SPUR.z, 12, 2); }
  const c = owed();
  if (!c) { G.emit('note', 'It rings, and nothing breaks.'); return; } strikeFor(c.id);
  G.Drops.spill('mark:mine:shard:' + c.id, 10.4, FOOT, 6.8, ID, { loot: [['adamant_shard', 1]], up: 17 }); G.emit('note', 'One piece broke off, and fell to the bottom.'); G.emit('save');
}

/* ---------------- what the weight shakes down ---------------- */
const R3 = (k) => (Math.random() - 0.5) * k;
function dust(x, y, z, n, sp) { const F = G.fx; if (F) for (let i = 0; i < n; i++) F.soft.emit(x + R3(1.6), y + 0.1, z + R3(1.6), R3(sp * 2), 0.4 + Math.random() * sp * 0.6, R3(sp * 2), 0.9 + Math.random() * 0.8, 0.3, 0.42, 0.41, 0.42, 0.42, 0.2, 1.4, 0.9); }
export function* works(g, zone) { yield* makeCage(g, zone); yield* makeWeight(g); yield* leaf(g, zone); }
/* the light down here is what they carried down, the same at noon and midnight; the blade takes more of it, and all but burns when it rings */
export function lights() { const u = rock.userData.u, a = adamant.userData.u, b = bedrock.userData.u, f = 1 + 0.03 * Math.sin(G.t * 7.3) + 0.02 * Math.sin(G.t * 11.9), k = weight.ring; u.uLampCol.value.set(1.25 * f, 0.95 * f, 0.7 * f); u.uSkyIn.value.set(0, 0, 0); b.uLampCol.value.copy(u.uLampCol.value); b.uSkyIn.value.set(0, 0, 0); a.uLampCol.value.set(lerp(1.25, 4.4, k), lerp(1.25, 6.4, k), lerp(1.1, 5, k)); a.uSkyIn.value.set(0, 0, 0); }
export function run(p, dt) { runCage(p, dt); runWeight(p, dt); runHole(p, dt); lights(); }
