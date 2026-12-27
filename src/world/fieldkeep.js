// Who is at the old mine head and at the rockfall (Sessions 3742 and 3743; backlog 1.14, owed since Sessions 3713 and 3695):
// enemies the game already has, and each place played in its own way.
//   the mine: the chest under the wheel is somebody's, and they are out. Three outlaws rest on the old cart track in the
//     wood, out of sight of the yard. When somebody is up on the works (the bin's roof, the trestle, the frame) they come
//     home: down the track in single file, at a walk, and to their places. One with a shield and the purse stops under the
//     stair of treads, one with an axe goes round to the foot of the spoil heap, which is the way down, and one with a bow
//     to the horse gin. They have not seen anybody. Whoever is up there may be gone first, wait and shoot from above, glide off over
//     their heads, or climb down behind their backs. Met on the track before that, they are three outlaws on a track.
//   the rockfall: four wolves that go up and down the field's open side in a file, from the way up to the far end behind the
//     great block and back, with a rest at each end. Let them go by, and there is most of a minute. The blocks are the
//     refuge: a wolf cannot come up on one, and they do not stand under whoever is up there, but go on with their round.
// Nothing is saved of either: the outlaws are out again whenever the vale's bodies are made anew (a rest, a load), and
// the wolves' place is read off the clock. The rows are the vale's, called in actors/foes.js (`table`). Every number is a first guess.
import { G } from '../game/ctx.js';
import * as Land from './land.js';
import { band } from '../actors/band.js';
import { MINEHEAD, mineAt, mineY } from './minehead.js';
import { BOULDERS, bouldersAt } from './boulders.js';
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

/* the rockfall's four, in its own frame: `line` their round, up and back; `pace`; `rest` seconds at each end; `apart`
   seconds one behind another, and `gap` metres where they rest; `sight`; `high`: this far over the grass is up on a block */
export const FILE = { n: 4, line: [[8, -20], [15, -14], [20, -4], [33, 6], [30, 26], [16, 47], [-4, 47]], pace: 1.5, rest: 9, apart: 1.9, gap: 1.5, sight: 14, high: 1.5 };
const FLEN = FILE.line.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - FILE.line[i][0], q[1] - FILE.line[i][1]), 0);
const upOnRock = (p) => p && Math.hypot(p.pos.x - BOULDERS.x, p.pos.z - BOULDERS.z - 6) < 44 && p.pos.y > Land.heightAt(p.pos.x, p.pos.z) + FILE.high;
export function fileAt(f, hour, out = {}, dl, tg) {
  const F = FILE, i = f.fileN ?? (f.fileN = +f.id.split(':').pop()), leg = FLEN / F.pace, all = 2 * (leg + F.rest);
  const t = (((hour / 24 * dl - i * F.apart) % all) + all) % all, back = t >= leg + F.rest, u = back ? t - leg - F.rest : t, on = u < leg;
  const w = Math.min(1, u / leg), s = i * F.gap + (back ? 1 - w : w) * (FLEN - 2 * i * F.gap), q = along(F.line, s), k = back ? -1 : 1;
  [out.x, out.z] = bouldersAt(q.x, q.z); out.pace = on ? F.pace : 0; out.yaw = Math.atan2(-q.dx * k, -q.dz * k) + (on ? 0 : Math.PI);   /* at rest it has turned to look back the way it came */
  if (!f.kept) f.sight = upOnRock(tg) ? 0 : F.sight;
  return out;
}
band('boulders', { zone: 'vale', at: bouldersAt(10, 12), far: 60, horn: null, gap: 0.5, lost: (p) => p.grounded && upOnRock(p) });
export function fileFoes() {
  const [x, z] = bouldersAt(...FILE.line[0]);
  return Array.from({ length: FILE.n }, (_, i) => ({ id: 'boulders:' + i, kind: 'wolf', x, z, route: [[x, z]], slot: [0, 0], at: fileAt, sight: FILE.sight, stay: true, lead: !i, band: 'boulders' }));
}

/* the way about the mine for one with its timber or its spoil between it and its mark (world/valefour.js, `via`): round
   the frame, the gin, the bin and the heap, and up the heap to its crest */
place('mine', { x: MINEHEAD.x + 8, z: MINEHEAD.z - 4, r: 34, at: () => [[0, -5], [-5, -5], [-5.5, 0], [-2, 5.5], [4, 6], [4.5, -5.5], [8, 3.5], [9, -9], [16.5, -4], [16.5, 1], [22, 1], [26, 10], [28, 21], [24, 18.5], [18.8, 9.8], [15.4, 5.2], [13, 14], [7, 10], [17, -12], [6, -21], [-5, -19], [-5, -12], [6.5, -12]].map(([u, v]) => { const [x, z] = mineAt(u, v); return [x, z, Zones.vale.groundAt(x, z, Land.heightAt(x, z) + 4)]; }) });
