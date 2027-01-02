// Who is at the old mine head and at the rockfall (Sessions 3742 and 3743; backlog 1.14, owed since Sessions 3713 and 3695), and
// at the crannog, the tithe barn and the hunting lodge (Session 3841; owed since Sessions 3752, 3772 and 3820), and the old
// tiltyard (Session 3875; owed since Session 3865): enemies the
// game already has, and each place played in its own way.
//   the mine: the chest under the wheel is somebody's, and they are out. Three outlaws rest on the old cart track in the
//     wood, out of sight of the yard. When somebody is up on the works (the bin's roof, the trestle, the frame) they come
//     home: down the track in single file, at a walk, and to their places. One with a shield and the purse stops under the
//     stair of treads, one with an axe goes round to the foot of the spoil heap, which is the way down, and one with a bow
//     to the horse gin. They have not seen anybody. Whoever is up there may be gone first, wait and shoot from above, glide off over
//     their heads, or climb down behind their backs. Met on the track before that, they are three outlaws on a track.
//   the rockfall: four wolves that go up and down the field's open side in a loose pack, from the way up to the far end behind the
//     great block and back, with a rest at each end. Let them go by, and there is most of a minute. The blocks are the
//     refuge: a wolf cannot come up on one, and they do not stand under whoever is up there, but go on with their round.
//   the crannog: the causeway is crossed under a bow. An outlaw stands in the island's gate with the whole length of it before
//     him, and does not leave it; two more are inside the palisade, where they cannot be seen from the shore, and fight for the island and no further.
//   the barn: five outlaws live on its floor, too many to walk in on, and the way up goes over their heads. They do not look
//     up. One who runs flat out up there is heard, and one of them has a bow.
//   the lodge: a bear has its den in the undercroft, right under the hole one leaps. Fall short and it is getting up; the door is
//     narrower than it is. Killed, the undercroft is empty for some days.
//   the tiltyard: three outlaws hold bouts in the old lists. One waits in the ring and the others look on over the tilt. Come into the ring and he
//     alone fights you; when he is down the next walks round and takes his place, and the third, the best of them, has the
//     purse. Lay a hand on one who is looking on and that is over: whoever is left comes at once. On some days
//     a Duelist looks on with them, and has the last bout (Session 3925).
//   the unfinished keep (Session 4038; owed since Session 3889): the one climb where height is no refuge. Three outlaws are camped among the cut
//     stone; when somebody is up on the scaffold, two of them come up its boards behind them and the third shoots from the bailey. The gap in the
//     boards stops the two, so the running jump is the way out of it. The best of them is up by the crane with the chest, and has not looked down.
//   the cliff stair (Session 4038; owed since Session 3883): it is held, and fought for from below: one man on the second landing, one with a
//     shield at the head of the fifth flight, who lets you land from the gallery's jump before he comes down, and two on the ledge.
// Nothing is saved of the first two: the outlaws are out again whenever the vale's bodies are made anew (a rest, a load), and
// the wolves' place is read off the clock. Of the rest only the day the bear fell is. The rows are the vale's, called in actors/foes.js (`table`). Every number is a first guess.
import { G, say } from '../game/ctx.js';
import { S, flag, setFlag } from '../game/state.js';
import * as Land from './land.js';
import { band } from '../actors/band.js';
import { SEATS } from '../actors/duelist.js';
import { MINEHEAD, mineAt, mineY } from './minehead.js';
import { BOULDERS, bouldersAt } from './boulders.js';
import { CRANNOG, crannogAt } from './crannog.js';
import { BARN, barnAt, barnBase } from './barn.js';
import { HUNTLODGE, lodgeAt, lodgeBase } from './huntlodge.js';
import { TILTYARD, tiltAt } from './tiltyard.js';
import { KEEPWORKS, keepAt, keepBase, walkPlan } from './keepworks.js';
import { CLIFFSTAIR, stairPlan } from './cliffstair.js';
import { place } from './valefour.js';
import { Zones } from './collide.js';

/* the mine's three, in its own frame. `wait`: where the first rests on the track, and how far behind the next one does.
   `way`: the walk in, which all three take. `men`: what each carries, the last of his way with his place at its end, and
   what he looks at from there. `up`: how high over the shaft's land is up on the works, and over `off` (the tipping floor, the deck) nobody below stays to swing at them past `tire` seconds; `pace` of the walk; `sight` */
export const STASH = {
  wait: [64, -37], file: [2.4, -1.5], way: [[52, -30], [30, -14], [17, -10]],
  men: [
    { weapon: 'sword', on: [[4, -6.5], [-0.8, -5]], face: [-6, -14] },
    { weapon: 'axe', on: [[23.5, -1], [25.5, 9]], face: [34, 16] },
    { weapon: 'bow', on: [[9, -18], [5.4, -19]], face: [12, -28] },
  ],
  up: 3.9, off: 6.2, tire: 5, pace: 2.3, sight: 13, works: [-6, 16, 5],
};
/* the first of them to be told tells the rest: `on` is set by whoever is up there, and is let go when the bodies are made anew */
const Home = { on: false };
G.on('foes', (add) => { if (!add) Home.on = false; });
export const comingHome = () => Home.on;
const upOnWorks = (p) => {
  const S = STASH, x = p.pos.x - MINEHEAD.x, z = p.pos.z - MINEHEAD.z;
  return p.grounded && !p.dead && x > S.works[0] && x < S.works[1] && Math.abs(z) < S.works[2] && p.pos.y > mineY() + S.up;
};
const tooHigh = (p) => upOnWorks(p) && p.pos.y > mineY() + STASH.off;
const facing = (x, z, [tx, tz]) => Math.atan2(-(tx - x), -(tz - z));
/* one man's whole way, as points of the mine's frame */
const wayOf = (i) => { const S = STASH; return [[S.wait[0] + S.file[0] * i, S.wait[1] + S.file[1] * i], ...S.way, ...S.men[i].on]; };
/* a place `s` metres along a line of points: [x, z, dx, dz], and `end` past its last */
function along(L, s) {
  for (let i = 0; i + 1 < L.length; i++) { const [ax, az] = L[i], [bx, bz] = L[i + 1], l = Math.hypot(bx - ax, bz - az); if (s < l) return { x: ax + (bx - ax) * s / l, z: az + (bz - az) * s / l, dx: bx - ax, dz: bz - az, end: false }; s -= l; }
  const a = L.at(-2), b = L.at(-1); return { x: b[0], z: b[1], dx: b[0] - a[0], dz: b[1] - a[1], end: true };
}
/* where one of them is to be (a row's `at`, asked each frame by actors/foes.js, `roam`) */
export function stashAt(f, hour, out = {}, dl, tg) {
  const i = f.stashN ?? (f.stashN = +f.id.split(':').pop()), L = f.stashL || (f.stashL = wayOf(i)), dt = Math.min(0.1, Math.max(0, G.t - (f.stashT ?? G.t))); f.stashT = G.t;
  if (tg && G.started && upOnWorks(tg)) Home.on = true;
  f.stashS = f.stashS || 0;
  /* straight under one on the deck he is in reach by the plan and eleven metres short: he gives it up as the others do */
  if (f.ai === 'fight' && !f.k.ranged && tg && tooHigh(tg)) { f.stashU = (f.stashU || 0) + dt; if (f.stashU > STASH.tire) { f.stashU = 0; f.drawOff(tg); } } else f.stashU = 0;
  const go = Home.on && f.ai === 'idle';
  /* the place he makes for does not run on ahead of one who is held up */
  if (go && Math.hypot(f.pos.x - f.home.x, f.pos.z - f.home.z) < 1.6) f.stashS += STASH.pace * dt;
  const q = along(L, f.stashS), [x, z] = mineAt(q.x, q.z), rest = q.end || !Home.on;
  out.x = x; out.z = z; out.pace = rest ? 0 : STASH.pace;
  out.yaw = q.end ? facing(q.x, q.z, STASH.men[i].face) : rest ? facing(...L[0], [90, -48]) : Math.atan2(-q.dx, -q.dz);
  return out;
}
band('mine', { zone: 'vale', at: mineAt(18, -8), far: 76, horn: null, gap: 0.6, lost: tooHigh });
export function mineFoes() {
  return STASH.men.map(({ weapon }, i) => { const q = wayOf(i)[0], [x, z] = mineAt(...q), bow = weapon === 'bow'; return { id: 'mine:' + i, kind: bow ? 'archer' : 'bandit', x, z, yaw: facing(...q, [90, -48]), shield: !i, weapon: bow ? undefined : weapon, sight: STASH.sight, lead: !i, stay: true, route: [[x, z]], slot: [0, 0], at: stashAt, band: 'mine' }; });
}

/* the rockfall's four, in its own frame. They go as a loose pack, no two alike (his note, 27 Dec 2026: "They're all walking
   in a straight line / are phasing into one another. They should spread out a bit more, and move more organically";
   Session 3792). `line`: the way the pack's middle goes, up and back; `pace`; `rest` seconds at each end. `keep`: each
   one's own place about that middle: metres on along the line, metres to its side, and how many seconds after the first
   it sets off. Whoever is furthest along goes first and, coming back, last: so nobody has to come through the others at a turn, as
   all four did in the file they went in. `drift`: how far each strays from its place, forward or back and to either
   side, slowly and each in its own time. The places are far enough apart that no two drifts meet. `strays`: how far one ambles while they rest. `end`: how short of the line's ends
   the middle turns. `sight`; `high`: this far over the grass is up on a block */
export const FILE = { n: 4, line: [[4, -26], [8, -20], [15, -14], [20, -4], [33, 6], [30, 26], [16, 47], [-4, 47]], pace: 1.5, rest: 9, end: 5,
  keep: [[4.6, 0.7, 0], [0.9, -2.4, 0.8], [-1.6, 2.2, 1.7], [-5.2, -0.8, 2.9]], drift: [0.9, 0.9], strays: 1.6, sight: 14, high: 1.5 };
const FLEN = FILE.line.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - FILE.line[i][0], q[1] - FILE.line[i][1]), 0);
const upOnRock = (p) => p && Math.hypot(p.pos.x - BOULDERS.x, p.pos.z - BOULDERS.z - 6) < 44 && p.pos.y > Land.heightAt(p.pos.x, p.pos.z) + FILE.high;
/* where the line is `s` metres along, and its way there: taken over eight metres, so that it comes round a corner and does not snap */
function bend(s) { const q = along(FILE.line, s), a = along(FILE.line, Math.max(0, s - 4)), b = along(FILE.line, Math.min(FLEN - 0.01, s + 4)), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; return { x: q.x, z: q.z, dx: dx / l, dz: dz / l }; }
/* one's own place in the pack at `T` seconds of the clock, and whether it is on the move */
function filed(i, T, out) {
  const F = FILE, len = FLEN - 2 * F.end, leg = len / F.pace, all = 2 * (leg + F.rest), t = ((T % all) + all) % all, back = t >= leg + F.rest;
  const u = (back ? t - leg - F.rest : t) - F.keep[back ? F.n - 1 - i : i][2], w = Math.max(0, Math.min(1, u / leg));
  const sway = (a, b, c) => 0.6 * Math.sin(T * a + i * 2.1 + c) + 0.4 * Math.sin(T * b + i * 3.7 + c);
  const s = F.end + (back ? 1 - w : w) * len + F.keep[i][0] + F.drift[0] * sway(0.43 - i * 0.03, 0.71 + i * 0.05, 0), side = F.keep[i][1] + F.drift[1] * sway(0.31 + i * 0.04, 0.83 - i * 0.05, 1.3);
  const q = bend(Math.max(0, Math.min(FLEN - 0.01, s))); out.x = q.x - q.dz * side; out.z = q.z + q.dx * side; out.on = u > 0 && u < leg; return out;
}
const _q = {}, _r = {};
export function fileAt(f, hour, out = {}, dl, tg) {
  const F = FILE, i = f.fileN ?? (f.fileN = +f.id.split(':').pop()), T = hour / 24 * dl, q = filed(i, T, _q), n = filed(i, T + 0.25, _r), vx = (n.x - q.x) * 4, vz = (n.z - q.z) * 4;
  [out.x, out.z] = bouldersAt(q.x, q.z); out.yaw = Math.atan2(-vx, -vz);
  /* as fast as its place goes, and by how far it is from it: it trails a little over a metre behind, and does not stop and start */
  out.pace = q.on ? Math.hypot(vx, vz) * (0.5 + 0.4 * Math.min(4, Math.hypot(f.pos.x - out.x, f.pos.z - out.z))) : 0;
  if (!f.kept) f.sight = upOnRock(tg) ? 0 : F.sight;
  return out;
}
band('boulders', { zone: 'vale', at: bouldersAt(10, 12), far: 60, horn: null, gap: 0.5, lost: (p) => p.grounded && upOnRock(p) });
export function fileFoes() {
  const [x, z] = bouldersAt(...FILE.line[0]);
  return Array.from({ length: FILE.n }, (_, i) => ({ id: 'boulders:' + i, kind: 'wolf', x, z, route: [[x, z]], slot: [0, 0], at: fileAt, sight: FILE.sight, strays: FILE.strays, lead: !i, band: 'boulders' }));
}

/* the way about the mine for one with its timber or its spoil between it and its mark (world/valefour.js, `via`): round
   the frame, the gin, the bin and the heap, and up the heap to its crest */
place('mine', { x: MINEHEAD.x + 8, z: MINEHEAD.z - 4, r: 34, at: () => [[0, -5], [-5, -5], [-5.5, 0], [-2, 5.5], [4, 6], [4.5, -5.5], [8, 3.5], [9, -9], [16.5, -4], [16.5, 1], [22, 1], [26, 10], [28, 21], [24, 18.5], [18.8, 9.8], [15.4, 5.2], [13, 14], [7, 10], [17, -12], [6, -21], [-5, -19], [-5, -12], [6.5, -12]].map(([u, v]) => { const [x, z] = mineAt(u, v); return [x, z, Zones.vale.groundAt(x, z, Land.heightAt(x, z) + 4)]; }) });

/* ---- the crannog's three (Session 3841), in its own frame. `bow`: in the gate, a step inside its posts and to one side of the way;
   `sight`: how far he looks, which is to the second of the bents and not to the shore. `men`: what the two inside carry, where, and what each looks at.
   `isle`: this near the middle and this far over the sea is on the island */
export const GATEBOW = { bow: [-8.1, 0.75], sight: 21, men: [['sword', [-5.4, -4.6], [-9, -1]], ['axe', [0.5, 7.0], [-6, 3]]], near: 9, isle: [12.2, 0.4] };
const ashore = (p) => Math.hypot(p.pos.x - CRANNOG.x, p.pos.z - CRANNOG.z) < GATEBOW.isle[0] && p.pos.y > GATEBOW.isle[1];
/* the two inside keep the island: they know of nobody who is not on it, and turn to the gate when the bow is busy */
export function isleAt(f, hour, out = {}, dl, tg) {
  const [, on, to] = f.isleM || (f.isleM = GATEBOW.men[f.id.split(':').pop() - 1]), here = !!tg && ashore(tg), bow = G.foes.find((o) => o.id === 'crannog:0');
  [out.x, out.z] = crannogAt(...on); out.pace = 0; out.yaw = facing(...on, bow && !bow.dead && bow.ai === 'fight' ? [-9.5, 0] : to);
  if (!f.kept) f.sight = here ? GATEBOW.near : 0;
  if (!here && f.ai === 'fight') { f.ai = 'return'; f.release(); }
  return out;
}
band('crannog', { zone: 'vale', at: [CRANNOG.x, CRANNOG.z], far: 30, horn: null, gap: 0.6, lost: (p) => !ashore(p) });
export function crannogFoes() {
  const C = GATEBOW, y = CRANNOG.isle.top, [bx, bz] = crannogAt(...C.bow);
  return [{ id: 'crannog:0', kind: 'archer', x: bx, z: bz, y, yaw: facing(...C.bow, [-30, 0]), sight: C.sight, stay: true, post: true, alone: true },
    ...C.men.map(([weapon, on, to], i) => { const [x, z] = crannogAt(...on); return { id: 'crannog:' + (i + 1), kind: 'bandit', x, z, y, yaw: facing(...on, to), shield: !i, weapon, sight: C.near, lead: !i, stay: true, route: [[x, z]], slot: [0, 0], at: isleAt, band: 'crannog' }; })];
}

/* ---- the barn's five (Session 3841), in its own frame: what each carries, where, and what he looks at. `sight`: how far they look; `up`: this
   far over the floor is over their heads, and none of them looks there but at one who runs flat out or rolls (`heard`: how
   far off that is); `tire`: how long one with a blade stands under somebody he cannot come at; `far`: how far from the barn
   the lot of them follow */
export const UNDER = { men: [['sword', [-0.9, -2.2], [-2, 1.5]], ['axe', [-3.0, 1.9], [-1, -1]], ['axe', [-8.6, -2.0], [-4, 0]], ['sword', [-13.6, 1.6], [-8, -1]], ['bow', [6.6, -1.4], [0, 0]]], sight: 9, heard: 15, up: 2.4, tire: 5, far: 50 };
const overhead = (p) => { const dx = p.pos.x - BARN.x, dz = p.pos.z - BARN.z; return Math.hypot(dx, dz) < 24 && p.pos.y > (UNDER.base ?? (UNDER.base = barnBase())) + UNDER.up; };
export function underAt(f, hour, out = {}, dl, tg) {
  const U = UNDER, [, on, to] = f.underM || (f.underM = U.men[f.id.split(':').pop()]), up = !!tg && overhead(tg), loud = up && (tg.sprinting || tg.mode === 'roll'), blade = !f.k.ranged;
  const dt = Math.min(0.1, Math.max(0, G.t - (f.underT ?? G.t))); f.underT = G.t;
  [out.x, out.z] = barnAt(...on); out.pace = 0; { const [tx, tz] = barnAt(...to); out.yaw = Math.atan2(-(tx - out.x), -(tz - out.z)); }
  f.sight = up && blade && f.kept ? 0 : f.kept ? (U.far + 40) / 2.8 : up ? (loud ? U.heard : 0) : U.sight;
  if (up && blade && f.ai === 'fight') { f.sight = U.heard; f.underU = (f.underU || 0) + dt; if (f.underU > U.tire) { f.underU = 0; f.sight = 0; f.drawOff(tg); } } else f.underU = 0;
  return out;
}
band('barn', { zone: 'vale', at: [BARN.x, BARN.z], far: UNDER.far, horn: null, gap: 0.9 });
export function barnFoes() {
  const y = barnBase(); UNDER.base = y;
  return UNDER.men.map(([weapon, on, to], i) => { const [x, z] = barnAt(...on), [tx, tz] = barnAt(...to), bow = weapon === 'bow'; return { id: 'barn:' + i, kind: bow ? 'archer' : 'bandit', x, z, y, yaw: Math.atan2(-(tx - x), -(tz - z)), shield: !i, weapon: bow ? undefined : weapon, sight: UNDER.sight, lead: !i, stay: true, post: bow, route: [[x, z]], slot: [0, 0], at: underAt, band: 'barn' }; });
}
/* in and out by the porch, and round the barn's outside */
place('barn', { x: BARN.x, z: BARN.z, r: 34, at: () => [[0, 0], [0, 4], [0, 8.5], [0, 13], [-6, 0], [-12, 0], [-16, 0], [6, -1], [12, 0], [5, 14], [13, 10], [21, 9], [21, -9], [0, -9.5], [-21, -9], [-21, 9], [-9, 14]].map(([u, v]) => { const [x, z] = barnAt(u, v); return [x, z, Zones.vale.groundAt(x, z, Math.max(Land.heightAt(x, z), barnBase()) + 1)]; }) });

/* ---- the lodge's bear (Session 3841), in its own frame. `on`: where it lies up, at the dark end, its back to the hole and the door; `up`: this far
   over the undercroft's floor is over it, and it knows of nobody there; `wake`: how many seconds after somebody is in there with
   it it is on them, and how many if they are crouched and keep `clear` metres from it; `tire`: how long it stands under one it cannot come at;
   `away`: the days its den stays empty once it is killed */
export const DEN = { on: [-5.0, 0.4], face: [-7.4, 0.6], up: 1.9, wake: [1.8, 9], clear: 3.4, tire: 4, away: 3 };
const inDen = (p) => { const c = Math.cos(HUNTLODGE.yaw), s = Math.sin(HUNTLODGE.yaw), dx = p.pos.x - HUNTLODGE.x, dz = p.pos.z - HUNTLODGE.z; return Math.abs(dx * c - dz * s) < HUNTLODGE.hx && Math.abs(dx * s + dz * c) < HUNTLODGE.hz && p.pos.y < DEN.base + DEN.up; };
export function denBearAt(f, hour, out = {}, dl, tg) {
  const D = DEN, inside = !!tg && inDen(tg), dt = Math.min(0.1, Math.max(0, G.t - (f.denT ?? G.t))); f.denT = G.t;
  [out.x, out.z] = lodgeAt(...D.on); out.pace = 0; { const [tx, tz] = lodgeAt(...D.face); out.yaw = Math.atan2(-(tx - out.x), -(tz - out.z)); }
  if (f.ai === 'idle') {
    f.sight = 0; f.denU = 0;
    if (inside && !tg.dead) { if (!f.denW) say('bear_growl', f.pos, 1); const soft = tg.sneak && f.dist(tg) > D.clear; f.denW = (f.denW || 0) + dt / D.wake[soft ? 1 : 0]; if (f.denW > 0.35) out.yaw = f.yawTo(tg); if (f.denW >= 1) { f.sight = f.k.sight; f.aggro(); } }
    else f.denW = Math.max(0, (f.denW || 0) - dt / 6);
  } else if (f.ai === 'fight') { f.sight = f.k.sight; f.denU = tg && !inside ? (f.denU || 0) + dt : 0; if (f.denU > D.tire) { f.denU = 0; f.sight = 0; f.drawOff(tg); } }
  else f.sight = inside ? f.k.sight : 0;
  return out;
}
const denDay = () => S.w.day || 1;
export function denFoes() {
  const D = DEN, fell = flag('huntlodge:bear'), [x, z] = lodgeAt(...D.on), [tx, tz] = lodgeAt(...D.face); D.base = lodgeBase();
  if (typeof fell === 'number' && denDay() < fell + D.away) return [];
  return [{ id: 'huntlodge:0', kind: 'bear', x, z, y: D.base, yaw: Math.atan2(-(tx - x), -(tz - z)), stay: true, route: [[x, z]], slot: [0, 0], at: denBearAt }];
}
G.on('death', (f) => { if (f && f.id === 'huntlodge:0') setFlag('huntlodge:bear', denDay()); });

/* ---- the tiltyard's three (Session 3875), in its own frame. `ring`: where the one whose turn it is stands, in the south lane; `men`: what each
   carries, his health, the weight of his blows and his size, in the order they fight; `rail`: where the others look on from, behind the
   tilt; `way`: from there by the length that was knocked flat; `beat`: seconds between one falling and the next setting off, and `pace` of
   his walk, so that there is time for a breath and a drink; `sight`: how far the one in the ring looks; `call`: how near the last bout's winner must still be
   for the next man to come straight on; `meet`: and how near on his walk round, for him to take it up there; `overs`: from how near they strike over the tilt, which is no higher than a blade is held; `over`: how far off one must be for them to take up the bouts again once the terms were broken */
export const BOUTS = {
  ring: [-9, 5.5], rail: [null, [-8.2, -1.05], [-11.4, -1.1], [-14.4, -1.1]], way: [[-4.05, -1.3], [-4.05, 1.5]],
  /* `fights`: what a bout's man has over an outlaw. The first has nothing. The other two are dear to one who only clicks (the rule of
     actors/clearing.js, `parked`; `firm`, so that quick blows without end do not stop theirs; Session 3925), and the third waits less */
  men: [{ weapon: 'axe' },
    { weapon: 'sword', shield: true, hp: 68, fights: { parked: { within: 2, swung: 1.6, secs: 9, cools: 1, knocks: 2, knock: 1.2, firm: 2, keeps: 0.4, earned: 1, missed: 0.8, steady: 5, trade: 2.4 } } },
    { weapon: 'sword', shield: true, hp: 180 /* (160 until a chain's last blow into an opening was worth more; Session 4077) */, power: 13, posture: 100, scale: 1.06, fights: { gap: [0.55, 1.2], parked: { within: 2, swung: 1.6, secs: 9, cools: 1, knocks: 2, knock: 1.2, firm: 2, keeps: 0.4, earned: 1, missed: 0.8, steady: 5, trade: 3.8 } } }],
  beat: 3, pace: 2.4, sight: 12, call: 24, meet: 5, overs: 2.6, over: 45,
  band: 'tiltyard', look: [4, 7],   /* whose bouts they are, and which way the one in the ring looks for the next comer */
};
/* The bouts themselves, for any place that holds them (Session 4156: the sword court, world/duelcourt.js, is the second). `B` is what the tiltyard's numbers above are,
   and `at` takes the place's own frame to the world's; a man may have a way round of his own (`way` in his row of `men`). `done`, if there is one, is told of each who comes because the terms were broken.
   What comes back is the rows' `at`, and `broken()`: somebody laid a hand on one who was only looking on. Forgotten when the bodies are made anew */
export function boutsOf(B, at, done) {
  const Terms = { broken: false };
  G.on('foes', (add) => { if (!add) Terms.broken = false; });
  const lists = () => G.foes.filter((o) => o.boutN !== undefined && o.band === B.band && !o.dead);
  const bout = (f, hour, out, dl, tg) => boutOf(B, at, Terms, lists, done, f, out || {}, tg);
  bout.broken = () => Terms.broken; return bout;
}
const tiltBouts = boutsOf(BOUTS, tiltAt);
export const termsBroken = () => tiltBouts.broken();
export const boutAt = (f, hour, out, dl, tg) => tiltBouts(f, hour, out, dl, tg);
function boutOf(B, at, Terms, lists, done, f, out, tg) {
  if (f.boutN === undefined) { f.boutN = +f.id.split(':').pop(); f.k = { ...f.k, ...B.men[f.boutN].fights, overs: B.overs }; }
  /* a Duelist, on a day one is here, has the last bout: it stands with those who look on, is in no hurry to help them if the terms are
     broken, and comes when the three are down. Struck while it waits, it fights, and so does everybody else */
  const i = f.boutN, dt = Math.min(0.1, Math.max(0, G.t - (f.boutT ?? G.t))); f.boutT = G.t;
  const left = lists(), mine = !left.some((o) => o.boutN < i), d = tg ? f.dist(tg) : 1e9;
  if (Terms.broken && d > B.over && left.every((o) => o.ai !== 'fight')) Terms.broken = false;
  const rouse = () => { Terms.broken = true; for (const o of left) if (!o.last) { o.waits = false; o.sight = o.k.sight; o.aggro(true, true); if (done) done(o); } };
  if (f.last && !mine && f.ai === 'fight' && !Terms.broken) rouse();
  const broken = Terms.broken && !f.last;
  if (!broken && !mine && !(f.last && f.ai === 'fight')) {
    f.waits = true; f.sight = 0; f.boutS = 0; f.boutU = 0;
    /* struck, shot or burned while he looks on: that is the end of the terms, and everybody left comes */
    if (!f.last && (f.hp < f.hpMax || f.ai === 'fight') && f.ai !== 'return') rouse();
    [out.x, out.z] = at(...B.rail[i]); out.pace = 0;
    const on = left.find((o) => o.ai === 'fight'); out.yaw = on ? f.yawTo(on) : tg && !tg.sneak && d < B.sight ? f.yawTo(tg) : facing(out.x, out.z, at(...B.ring));
    return out;
  }
  f.waits = false;
  /* his turn: round by the gap to the ring, unless nobody is near enough to see him walk it. The way does not run on ahead of him */
  const L = f.boutL || (f.boutL = i ? [B.rail[i], ...(B.men[i]?.way || B.way), B.ring] : [B.ring, B.ring]); let q = along(L, f.boutS || 0);
  if (i && !broken && !q.end) {
    f.boutU = (f.boutU || 0) + dt;
    if (d >= 120) f.boutS = 1e3; else if (f.boutU > B.beat && f.ai === 'idle' && f.distHome() < 1.6) f.boutS = (f.boutS || 0) + B.pace * dt;
    q = along(L, f.boutS || 0); f.sight = f.ai === 'fight' ? f.k.sight : 0;
    /* whoever comes to meet him on the way round is met: he is not to be cut down as he walks (Session 3925) */
    if (!q.end && tg && !tg.dead && !tg.sneak && d < ((f.boutU || 0) > B.beat ? B.meet : B.meet / 2) && f.ai === 'idle') { f.sight = f.k.sight; f.aggro(true); }
    /* in the ring, and whoever beat the last man is still there and not hiding: he comes straight on */
    if (q.end && tg && !tg.dead && !tg.sneak && d < B.call && f.ai === 'idle') { f.sight = f.k.sight; f.aggro(true); }
  } else f.sight = f.ai === 'fight' || broken ? f.k.sight : B.sight;
  if (broken) q = along(L, 1e3);
  [out.x, out.z] = at(q.x, q.z); out.pace = q.end || (f.boutU || 0) <= B.beat ? 0 : B.pace;
  const [ex, ez] = at(q.x + q.dx, q.z + q.dz); out.yaw = q.end ? (tg && !tg.sneak && d < B.sight ? f.yawTo(tg) : facing(out.x, out.z, at(...B.look))) : out.pace ? facing(out.x, out.z, [ex, ez]) : tg ? f.yawTo(tg) : 0;
  return out;
}
/* (`band` with nothing said of it in actors/band.js: they are of no group that wakes together, and are given their way home round the tilt) */
export function boutFoes() {
  const B = BOUTS;
  return B.men.map((m, i) => { const [x, z] = tiltAt(...(B.rail[i] || B.ring)); return { id: 'tiltyard:' + i, kind: 'bandit', x, z, y: Land.heightAt(x, z), yaw: facing(x, z, tiltAt(4, 7)), sight: i ? 0 : B.sight, lead: i === B.men.length - 1, stay: true, route: [[x, z]], slot: [0, 0], at: boutAt, band: 'tiltyard', ...m }; });
}
/* the lists either side of the tilt, through its two gaps, out by the ends and the south side, and round to the stand's fallen end */
SEATS.tiltyard = { at: lastBout, route: [[...tiltAt(...BOUTS.rail[3])]], slot: [0, 0], stay: true, band: 'tiltyard' };
export function lastBout(f, hour, out, dl, tg) { if (!f.last) { f.last = true; f.seat = 'tiltyard'; f.boutN = 3; f.k.overs = BOUTS.overs; } return boutAt(f, hour, out, dl, tg); }
place('tiltyard', { x: TILTYARD.x, z: TILTYARD.z, r: 60, at: () => [[-31, 5], [-18, 5], [-4.05, 5], [-4.05, 1.5], [-4.05, -1.5], [-4.05, -5], [12.15, 5], [12.15, 1.5], [12.15, -1.5], [12.15, -5], [24, 5], [24, -5], [-18, -5], [-31, -5], [-31, 0], [31, 0], [-35.9, 0], [35.9, 0], [-41, 0], [41, 0], [0, 10.9], [0, 15], [-41, 15], [41, 15], [41, -16], [24, -16.5], [-41, -16]].map(([u, v]) => { const [x, z] = tiltAt(u, v); return [x, z, Zones.vale.groundAt(x, z, Land.heightAt(x, z) + 1)]; }) });

/* ---- the unfinished keep's four (Session 4038), in its own frame. `men`: what each carries, where, and what he looks at; `sight`: how far
   they look over the grass; `up`: this far over the keep's base, and within `near` of its middle, is on the scaffold, and seen from `seen` metres;
   `top`: this far over the base is on the stepped courses that lead to the man at the crane, who knows of nobody lower, and `stays`: how far down he still minds one he has fought */
export const SCAFFOLD = { men: [['sword', [-13.5, 17.5], [-9, 6]], ['axe', [-15.5, 13.5], [-9, 4]], ['bow', [-18.5, 9.5], [-8, 0]]], sight: 11, up: 1.0, near: 11, seen: 34, far: 44,
  boss: { on: [2.3, -2.5], face: [4.9, -1.2], weapon: 'sword', shield: true, hp: 180, power: 14, posture: 100, scale: 1.06 }, top: 11.8, stays: 9.6, watch: 9 };
const overBase = (p) => p.pos.y - (SCAFFOLD.base ?? (SCAFFOLD.base = keepBase()));
const byKeep = (p) => Math.hypot(p.pos.x - KEEPWORKS.x, p.pos.z - KEEPWORKS.z) < SCAFFOLD.near;
export function scaffoldAt(f, hour, out = {}, dl, tg) {
  const C = SCAFFOLD, i = f.scafN ?? (f.scafN = +f.id.split(':').pop()), boss = i === C.men.length, [on, to] = boss ? [C.boss.on, C.boss.face] : C.men[i].slice(1);
  [out.x, out.z] = keepAt(...on); out.pace = 0; out.yaw = facing(out.x, out.z, keepAt(...to));
  /* (`waits`: one who is not on their floor is not woken by the others' shouts either, which carry by the plan and not the height) */
  if (boss) { if (!f.scafK) { f.scafK = true; f.k = { ...f.k, ...BOUTS.men[2].fights }; } const here = !!tg && byKeep(tg) && overBase(tg) > (f.ai === 'fight' ? C.stays : C.top); f.waits = !here; if (tg && !tg.dead && !tg.sneak && byKeep(tg) && overBase(tg) > C.stays) out.yaw = f.yawTo(tg); /* he watches whoever is on the wall's top, and lets them come */ f.sight = here ? f.ai === 'fight' ? f.k.sight : C.watch : 0; }
  else if (!f.kept) f.sight = tg && byKeep(tg) && overBase(tg) > C.up ? C.seen : C.sight;
  return out;
}
band('keepworks', { zone: 'vale', at: [KEEPWORKS.x, KEEPWORKS.z], far: SCAFFOLD.far, horn: null, gap: 0.5, lost: (p) => byKeep(p) && overBase(p) > SCAFFOLD.stays });
export function scaffoldFoes() {
  const C = SCAFFOLD, B = C.base = keepBase();
  const T = C.men.map(([weapon, on, to], i) => { const [x, z] = keepAt(...on), bow = weapon === 'bow'; return { id: 'keepworks:' + i, kind: bow ? 'archer' : 'bandit', x, z, y: Land.heightAt(x, z), yaw: facing(x, z, keepAt(...to)), shield: !i, weapon: bow ? undefined : weapon, sight: C.sight, stay: true, route: [[x, z]], slot: [0, 0], at: scaffoldAt, band: 'keepworks' }; });
  { const { on, face, ...o } = C.boss, [x, z] = keepAt(...on); T.push({ id: 'keepworks:' + C.men.length, kind: 'bandit', x, z, y: B + KEEPWORKS.keep.top.n, yaw: facing(x, z, keepAt(...face)), sight: 0, lead: true, stay: true, alone: true, route: [[x, z]], slot: [0, 0], at: scaffoldAt, ...o }); }
  return T;
}
/* the scaffold's boards run by run, the east wall's top and the working floor, and the grass from the camp to the scaffold's foot */
/* whoever is over the gap is come after as far as its near edge */
const EDGE = { x: 0, y: 0, z: 0 };
const overGap = (b, e) => {
  if (+e.id.split(':').pop() === SCAFFOLD.men.length || b.y === undefined || Math.hypot(b.x - KEEPWORKS.x, b.z - KEEPWORKS.z) > SCAFFOLD.near || b.y - SCAFFOLD.base < KEEPWORKS.walk.l1 - 0.6) return null;
  const c = Math.cos(KEEPWORKS.yaw), s = Math.sin(KEEPWORKS.yaw), u = (b.x - KEEPWORKS.x) * c - (b.z - KEEPWORKS.z) * s, v = (b.x - KEEPWORKS.x) * s + (b.z - KEEPWORKS.z) * c;
  if (u < -KEEPWORKS.keep.h && v > KEEPWORKS.walk.gap[1]) return null;
  const [x, z] = keepAt(-7.1, KEEPWORKS.walk.gap[1] + 0.7); EDGE.x = x; EDGE.z = z; EDGE.y = SCAFFOLD.base + KEEPWORKS.walk.l1; return EDGE;
};
place('keepworks', { x: KEEPWORKS.x, z: KEEPWORKS.z, r: 30, aim: overGap, at: () => {
  const { base: B, runs, band: [i0, i1] } = walkPlan(), m = (i0 + i1) / 2, up = runs.flatMap((r) => [0.12, 0.5, 0.88].map((k) => { const a = r.from + (r.to - r.from) * k; return [...(r.ax === 'z' ? [r.side * m, a] : [a, r.side * m]), r.y0 + (r.y1 - r.y0) * k]; }));
  up.push([-m, -m, KEEPWORKS.walk.l1], [m, -m, KEEPWORKS.walk.l2]);
  const e = KEEPWORKS.keep.h - KEEPWORKS.keep.t / 2, T = KEEPWORKS.keep.top; up.push([e, 5, T.e], [e, 2.6, T.e], [e, 0.6, T.e], [e, -0.9, 12], [e, -2.2, 12.5], [e, -3.4, T.n], [2.9, -2.2, T.n], [2.1, -2.8, T.n], [1, -3.1, T.n], [-0.3, -2.6, T.n]);   /* (and round the chest) */
  const grass = [[-m, 11.5], [-m, 13.5], [-11, 15], [-11, 8], [-11, 0], [-11, -10], [0, -11], [11, -10], [11, 0], [11, 10], [0, 11], [-15, 9]];
  return [...up.map(([u, v, y]) => { const [x, z] = keepAt(u, v); return [x, z, Zones.vale.groundAt(x, z, B + y + 0.4)]; }), ...grass.map(([u, v]) => { const [x, z] = keepAt(u, v); return [x, z, Land.heightAt(x, z)]; })];
} });

/* ---- the cliff stair's four (Session 4038), in the world's own numbers. Each knows of nobody but one who is on his own stretch, told by its height:
   `from` and `to`, in flights over the foot; `past`: and only once he is this far west, over the gallery's gap; `tire`: how long he stays once they are off it */
export const HOLD = { men: [
  { weapon: 'axe', land: 2, from: 0.9, to: 3.3 },
  { weapon: 'sword', shield: true, land: 6, from: 3.9, to: 6.2, past: 824.6, hp: 68 },
  { weapon: 'bow', on: [839.5, -437.5], face: [826, -434], from: 5.9, to: 9 },
  { weapon: 'axe', on: [829.5, -441], face: [822, -434], from: 5.9, to: 9, lead: true, hp: 84, power: 11 },
], sight: 26, tire: 2.5, r: 34 };
export function holdAt(f, hour, out = {}, dl, tg) {
  const m = f.holdM || (f.holdM = HOLD.men[f.id.split(':').pop()]), P = stairPlan(), dt = Math.min(0.1, Math.max(0, G.t - (f.holdT ?? G.t))); f.holdT = G.t;
  out.x = f.row.x; out.z = f.row.z; out.yaw = f.row.yaw; out.pace = 0;
  const k = tg ? (tg.pos.y - P.y0) / P.h : -1, mine = !!tg && Math.hypot(tg.pos.x - 836, tg.pos.z + 425) < HOLD.r && k > m.from && k < m.to && !(m.past && k < 4.3 && tg.pos.x > m.past);
  if (m.lead && !f.holdK) { f.holdK = true; f.k = { ...f.k, ...BOUTS.men[1].fights }; }
  f.waits = !mine;   /* nor does a shout from another landing wake him: it carries by the plan, and they stand over one another */
  if (mine) f.holdU = 0; else f.holdU = (f.holdU || 0) + dt;
  if (!f.kept) f.sight = mine ? HOLD.sight : f.ai === 'fight' && f.holdU < HOLD.tire ? HOLD.sight : 0;
  return out;
}
band('cliffstair', { zone: 'vale', at: [832, -440], far: 40, horn: null, gap: 0.6, lost: (p) => p.grounded && p.pos.y < stairPlan().top - 3 });
export function holdFoes() {
  const P = stairPlan();
  return HOLD.men.map(({ weapon, land, on, face, from, to, past, ...o }, i) => {
    const L = land && P.landings[land - 1], [x, z] = L ? [(L.xa + L.xb) / 2, L.z + L.d / 2] : on, bow = weapon === 'bow';
    /* on a landing he looks down the flight that comes up to it */
    const F = land && P.flights[land - 1], yaw = facing(x, z, F ? [F.T[0].x, F.T[0].z] : face);
    return { id: 'cliffstair:' + i, kind: bow ? 'archer' : 'bandit', x, z, y: L ? L.y : Land.heightAt(x, z), yaw, weapon: bow ? undefined : weapon, sight: 0, stay: true, alone: !!land, route: [[x, z]], slot: [0, 0], at: holdAt, ...(land ? {} : { band: 'cliffstair' }), ...o };
  });
}
/* the flights and their landings, and the ledge */
place('cliffstair', { x: 836, z: -425, r: HOLD.r, at: () => {
  const P = stairPlan(), W = CLIFFSTAIR.wide / 2, on = (x, z, y) => [x, z, Zones.vale.groundAt(x, z, y + 0.4)], o = [];
  for (const f of P.flights) for (const k of [0, 0.5, 1]) { const t = f.T[Math.round((f.T.length - 1) * k)]; o.push(on(t.x + f.v[0] * W, t.z + f.v[1] * W, t.y)); }
  for (const L of P.landings) o.push(on((L.xa + L.xb) / 2, L.z + 0.6, L.y), on((L.xa + L.xb) / 2, L.z + L.d - 0.65, L.y));
  for (const x of [819.5, 823.5]) o.push(on(x, P.gallery.z + 0.6, P.gallery.y));
  for (const [x, z] of [[819.2, -436], [824, -437], [830, -438], [836, -438], [842, -438]]) o.push([x, z, Land.heightAt(x, z)]);
  return o;
} });
