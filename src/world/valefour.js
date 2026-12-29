/* global THREE */
// What lives in four of the vale's places (Session 3565; backlog 1.14): the ring fort's souterrain, the whale's bones, the
// swallow hole and the old oak, which their builder left empty for this. Enemies the game already has, few at each, and
// each place played in its own way:
//   the ring fort: four of the Uncleared on their knees down in the dark, their backs to the stair, two along the passage
//     and two by the chest. Crouched, each can be come up on. Heard, all four come, in a place with room for one.
//   the whale: four outlaws who live in the ribs and watch the sea. One with a bow stands on the spine with the horn. The
//     way to him is the spine itself, up from the tail, behind every back in the camp.
//   the swallow hole: three wolves that have fallen in and cannot get out. They go round and round the wall; when someone
//     stands over them they come to where they can see them and wait, and nothing comes of it until that someone is on their floor.
//   the old oak: three boars asleep under it, wide apart. Gone past crouched, or killed one at a time where they lie; one
//     that is woken squeals, and the others get up after it, slowly, one by one.
// The rows are the vale's (`fourFoes`, called in actors/foes.js, `table`). Every place and number is a first guess.
import * as Land from './land.js';
import { FARMSTEAD, farmAt } from './farmstead.js';
import { G, say } from '../game/ctx.js';
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { band } from '../actors/band.js';
import { rng, clamp, damp, angDelta } from '../core/util.js';
import { RATH } from './rath.js';
import { WHALE, whaleAt } from './whale.js';
import { SWALLOW, swallowAt } from './sinkhole.js';
import { OAK, oakAt } from './oldoak.js';

const TAU = Math.PI * 2, Z = Zones.vale, H = (x, z) => Land.heightAt(x, z);

/* ---- the ring fort. [x, z, yaw], all on the souterrain's floor: the first is just past the bend, out of sight from the
   stair's foot, the second further along, both with their backs to the way in, and the last two either side of the
   chest, turned to it. Those in the passage are five metres and more from the next: within five a kill would be felt
   (BAND.near, actors/band.js), as it is between the last two */
const DEEP = RATH.F - RATH.deep;
export const RATH_DEAD = [[-893.35, -313.6, -Math.PI / 2], [-888.25, -313.6, -Math.PI / 2], [-883.35, -315.1, -2.65], [-883.35, -312.1, -0.49]];
/* and long down there: far easier put down than the gate's (62 health and 11). A heavy blow from hiding with the sword a character
   begins with puts one down (24 to 26, for a blade does the dead little harm); heard, all four come, one behind another.
   `glow`: how much of the gate's dead's ember is left in them: no more than a shape in the dark, bones and rags by a torch */
export const WORN = { hp: 23, power: 10, glow: 0.14 };
/* ---- the whale's camp, in the whale's own frame ([along to the head, up the beach]): the one with the bow, up on the
   spine; the one with the shield and the purse, outside the gap; one by the fire at the ribs' open end; one alone by the driftwood down
   the strand. All four watch the sea, so that the spine, up from the tail, is behind every one of them; and nobody stands
   within a step of its line, where a crouched foot is heard, nor within five metres of the lookout (BAND.near) */
export const CAMP = { lookout: [3.4, 0], gap: [2.3, -5.5], fire: [-3.7, -1.6], alone: [-7.6, -5.2], hearth: [-1.15, 0.1], from: [-15, 1.5] };
/* ---- the swallow hole: how many wolves, how fast they pace and how fast they go to whoever is over them (metres a
   second), how far off they mark one up there, how far over the floor counts as over them, where the rim's lip is, and how long one that is hit
   from above keeps out of sight. They are half starved (a wolf has 30 health and strikes with 8) */
export const PIT = { n: 3, lip: 9.6, pace: 1.35, go: 2.6, mark: 27, over: 1.2, shy: 6, hp: 25, power: 7 };

/* ---- the old oak's boars, each in a bed of its own: [angle, metres out from the trunk's middle, how far its nose is turned
   from the trunk]. The old one lies between the roots by the cleft, one by the fallen limb's foot, and one under the third
   and fourth shelves. `near`: how close one who walks comes before a sleeper has them; `loud`, one who runs or
   rolls; `ear`: how much further than a waking boar it hears one who is crouched; `high`: over this height up the tree
   nobody is come after; `gap`: the seconds between one getting up and the next */
export const OAKBOARS = { lie: [[1.35, 8.4, 0.5], [0.28, 14, -0.4], [-1.42, 7.6, 0.35]], old: { hp: 64, power: 10, scale: 1.14 }, hp: 44, power: 9, near: 5, loud: 14, ear: 1.2, high: 2.2, gap: 2.6 };

/* the wall's foot as the wolves go round it: at each of 48 angles the furthest a wolf can walk clear of the fallen
   blocks and the ash, eased so that the way does not jump. Made once, when it is first asked for */
let RING = null;
function ring() {
  if (RING) return RING;
  const n = 48, q = {}, free = (a, r) => { const [x, z] = swallowAt(a, r); q.x = x; q.z = z; return !Z.resolve(q, 0.6, SWALLOW.F, 0.95); };
  const at = []; for (let i = 0; i < n; i++) { let r = 6.2; while (r > 2.6 && !free(i / n * TAU, r)) r -= 0.2; at.push(r); }
  const low = at.map((_, i) => Math.min(...[-2, -1, 0, 1, 2].map((k) => at[(i + k + n) % n])));
  return (RING = low.map((_, i) => [-2, -1, 0, 1, 2].reduce((s, k) => s + low[(i + k + n) % n], 0) / 5));
}
const ringR = (a) => { const R = ring(), n = R.length, u = ((a / TAU) % 1 + 1) % 1 * n, i = Math.floor(u), t = u - i; return R[i % n] * (1 - t) + R[(i + 1) % n] * t; };
/* is a body over the pit's wolves: on the rim, a shelf or in the air, and near enough to be marked */
const overPit = (p) => p && p.pos.y > SWALLOW.F + PIT.over;
/* where one of them is to be (a row's `at`, asked each frame by actors/foes.js, `roam`) */
export function pitAt(f, hour, out = {}, dl, tg) {
  const i = f.pitN ?? (f.pitN = +f.id.split(':').pop()), dt = clamp(G.t - (f.pitT ?? G.t), 0, 0.1); f.pitT = G.t;
  if (f.pitA === undefined) f.pitA = i * TAU / PIT.n + 0.4;
  const up = overPit(tg), dx = tg ? tg.pos.x - SWALLOW.x : 0, dz = tg ? tg.pos.z - SWALLOW.z : 0, near = up && Math.hypot(dx, dz) < PIT.mark;
  let go = PIT.pace, w = 1;
  if (near) {
    /* one on the rim sees the far side of the floor and nothing under the lip: they stand over there, side by side, and
       look up; one on the shelves has them underneath. Hit from up there, a wolf goes where it is not seen */
    const hid = f.hateT !== undefined && G.t - f.hateT < PIT.shy, rim = Math.hypot(dx, dz) > PIT.lip, want = Math.atan2(dz, dx) + (hid !== rim ? Math.PI : 0) + (i - (PIT.n - 1) / 2) * 0.42, o = angDelta(f.pitA, want);
    w = Math.sign(o); go = Math.abs(o) < 0.05 ? 0 : PIT.go;
    if (!f.pitUp) { f.pitUp = true; if (!i && G.t - (f.pitCry ?? -99) > 15 && f.ai === 'idle' && G.started) { f.pitCry = G.t; say('wolf_growl', f.pos, 1); } }
  } else f.pitUp = false;
  const r = ringR(f.pitA);
  /* the place it makes for does not run on ahead of a wolf that is busy fighting, or held up */
  const [hx, hz] = swallowAt(f.pitA, r); if (f.ai === 'idle' && Math.hypot(f.pos.x - hx, f.pos.z - hz) < 2.4) f.pitA += w * go * dt / r;
  const [x, z] = swallowAt(f.pitA, ringR(f.pitA)); out.x = x; out.z = z; out.pace = go; out.home = go === 0;
  out.yaw = near ? Math.atan2(-(tg.pos.x - x), -(tg.pos.z - z)) : f.pitA + (w > 0 ? Math.PI : 0);
  if (!f.kept) f.sight = up ? 0 : f.k.sight;   /* it cannot come at one who is over it, and does not try (a band that is roused has its own say: actors/band.js) */
  if (f.anim && !f.anim.post) { f.anim.post = look; f.anim.of = f; }
  return out;
}
/* the head thrown back at whoever is up there (laid over the wolf's gait: actors/foes.js, `WolfAnim`) */
function look(an, dt, s) {
  const f = an.of; const k = f && f.pitUp && !f.dead && f.ai === 'idle' ? 1 : 0; an.lookUp = damp(an.lookUp || 0, k, 5, dt);
  if (an.lookUp > 0.01) { an.b.neck.rotation.x += 0.62 * an.lookUp; an.b.head.rotation.x += 0.5 * an.lookUp; }
}

/* where a sleeper lies (a row's `at`), and how deep: one in its bed, at ease, knows of nobody past `near`, which is all
   its sleep is, as with the wolves of the wood's den (world/woodden.js, `denAt`) */
const sat = (t) => Math.max(0, Math.min(1, t));
export function sleepAt(f, hour, out = {}, dl, tg) {
  const O = OAKBOARS, i = f.lieN ?? (f.lieN = +f.id.split(':').pop()), [a, r, t] = O.lie[i], [x, z] = oakAt(a, r);
  out.x = x; out.z = z; out.pace = 0; out.home = true; out.yaw = Math.atan2(Math.cos(a), Math.sin(a)) + t;
  const abed = f.ai === 'idle' && !f.dead && Math.hypot(f.pos.x - x, f.pos.z - z) < 1.6; f.asleep = abed && f.notice < 0.25;
  if (abed) {
    const d = tg ? Math.hypot(tg.pos.x - f.pos.x, tg.pos.z - f.pos.z) : 1e9, up = tg && tg.pos.y > f.pos.y + O.high;
    if (!f.kept) f.sight = up ? 0 : tg && (tg.sprinting || tg.mode === 'roll') ? O.loud : O.near;
    f.ear = O.ear;
    const want = f.asleep ? Math.max(sat(f.notice * 4), up ? 0 : tg && tg.sneak ? sat((3.5 - d) / 2) : sat((O.near + 6 - d) / 4)) : 1;
    f.stir = (f.stir || 0) + (want - (f.stir || 0)) * (want > (f.stir || 0) ? 0.1 : 0.03);
  } else { if (!f.kept) f.sight = f.k.sight; f.ear = 1; f.stir = 1; }
  if (f.anim && !f.anim.post) { f.anim.post = belly; f.anim.of = f; }
  return out;
}
/* a boar sleeps on its belly, its legs folded under it and its snout on the ground, and gets up hind end first; the gait's
   own sleeper goes over on a flank, as a wolf does */
function belly(an, dt, s) {
  const f = an.of, k = an.down = damp(an.down ?? (f.asleep ? 1 : 0), f.asleep ? 1 : 0, 4.5, dt), b = an.b; an.root.position.y = s.y; an.root.rotation.set(an.pitch, s.yaw, 0.1 * k);
  if (k < 0.01) return;
  const up = f.stir || 0, br = Math.sin(an.t * 1.25) * 0.02, on = (o, x) => { o.rotation.x += (x - o.rotation.x) * k; };
  b.hips.position.y -= 0.4 * k; b.hips.rotation.x += 0.05 * k; b.chest.scale.setScalar(1 + br * k);
  on(b.neck, -0.42 + 0.5 * up); on(b.head, 0.12 + 0.2 * up); on(b.flU, 1.25); on(b.frU, 1.05); on(b.flL, -2.3); on(b.frL, -2.2); on(b.hlU, 1.15); on(b.hrU, 1.35); on(b.hlL, -1.9); on(b.hrL, -2.0);
}

/* the bands that are not groups by nearness alone. The whale's camp has a horn, and it is the lookout who is heard; the
   wolves are of one mind, and let go of whoever climbs out of their reach (`lost`) */
band('whale', { zone: 'vale', at: [WHALE.x, WHALE.z], far: 70 });
band('sinkhole', { zone: 'vale', at: [SWALLOW.x, SWALLOW.z], far: 45, horn: null, lost: overPit });
band('oldoak', { zone: 'vale', at: [OAK.x, OAK.z], far: 48, horn: null, gap: OAKBOARS.gap, lost: (p) => Math.hypot(p.pos.x - OAK.x, p.pos.z - OAK.z) < 18 && p.grounded && p.pos.y > H(p.pos.x, p.pos.z) + OAKBOARS.high });

export function fourFoes() {
  const T = [], W = (q) => whaleAt(q[0], q[1]);
  RATH_DEAD.forEach(([x, z, yaw], i) => T.push({ id: 'rath:' + i, kind: 'dead', x, z, y: DEEP, yaw, hp: WORN.hp, power: WORN.power, glow: WORN.glow, lead: i === 3 }));
  { const row = (i, kind, q, yaw, o) => { const [x, z] = W(q); T.push({ id: 'whale:' + i, kind, x, z, y: H(x, z), yaw: WHALE.yaw + yaw, stay: true, band: 'whale', ...o }); };
    { const [x, z] = W(CAMP.lookout); row(0, 'archer', CAMP.lookout, 0, { y: Z.groundAt(x, z, 1e9), post: true }); }
    row(1, 'bandit', CAMP.gap, 0.25, { shield: true, weapon: 'sword', lead: true });
    row(2, 'bandit', CAMP.fire, -0.15, { weapon: 'axe' });
    row(3, 'bandit', CAMP.alone, 0.2, { weapon: 'axe' }); }
  for (let i = 0; i < PIT.n; i++) { const a = i * TAU / PIT.n + 0.4, [x, z] = swallowAt(a, ringR(a)); T.push({ id: 'sinkhole:' + i, kind: 'wolf', hp: PIT.hp, power: PIT.power, x, z, y: SWALLOW.F, yaw: a + Math.PI, route: [[x, z]], slot: [0, 0], at: pitAt, stay: true, lead: !i, band: 'sinkhole' }); }
  OAKBOARS.lie.forEach(([a, r, t], i) => { const [x, z] = oakAt(a, r); T.push({ id: 'oldoak:' + i, kind: 'boar', x, z, y: H(x, z), yaw: Math.atan2(Math.cos(a), Math.sin(a)) + t, hp: OAKBOARS.hp, power: OAKBOARS.power, ...(i ? {} : OAKBOARS.old), route: [[x, z]], slot: [0, 0], at: sleepAt, stay: true, lead: !i, band: 'oldoak' }); });
  return T;
}

/* ---- the way to a mark in a place with walls in it (a zone's `via`: actors/foes.js asks for one of these bodies where to
   make for, and for nobody else). Each place has a few points one can stand on; from each, which others can be walked
   to in a straight line is found by walking it (`walk`), once. A body goes straight at its mark where it can; where it
   cannot it makes for the point that is nearest to the mark by the points, of those it can walk to. Where there is no
   way it is told nothing, and does what any enemy does before a wall */
const PLACES = {
  rath: { x: RATH.x, z: RATH.z, r: 20, at: () => { const S = RATH.stair, D = DEEP, F = RATH.F; return [[-885.6, -313.6, D], [-887.4, -313.6, D], [S.x, -313.6, D], [S.x, -318.6, D], [S.x, S.z - 0.7, F], [-890.2, -322.5, F], [-889, -326, F], [-884, -324.5, F], [-879, -319.8, F]]; } },
  /* the burnt farm (Session 3884): whoever stood by their fire was held by a log of it with an archer across the yard, gave up after six seconds as one does who cannot come at you,
     and mended there as fast as he was shot. Only against one who shoots (`shot`): a blade comes to them, and
     its fight there is as it was. In the farm's own frame: about the fire, about the barn and in it, and through the house's door */
  farmstead: { x: FARMSTEAD.x, z: FARMSTEAD.z, r: 24, shot: true, at: () => [[0, -2.6], [4.6, -2.6], [-3, 0.6], [-3, 5], [3, 5.2], [6.6, 3.4], [11.4, 3.4], [11.4, -4], [5, -8.6], [5, -13], [12, -13.5], [19.4, -13], [19.4, 3.4], [-6, 8.6], [1.4, 8.6], [-11.7, 2], [-11.7, -2.6], [-18, 3], [-18, -9.4], [-9, -9.4]].map(([u, v]) => { const [x, z] = farmAt(u, v); return [x, z, H(x, z)]; }) },
  whale: { x: WHALE.x, z: WHALE.z, r: 24, at: () => {
    const on = ([u, v]) => { const [x, z] = whaleAt(u, v); return [x, z, H(x, z)]; }, up = (u) => { const [x, z] = whaleAt(u, 0); return [x, z, Z.groundAt(x, z, 1e9)]; };
    return [...[[-2.3, -0.5], [2, -0.6], [5.4, 0], [2, -2.7], [2, -4.4], [-4.3, 0], [-4.3, -3], [-4.3, 3], [-14.2, 0], [7.4, 4], [8.5, 7.6], [15.4, 4.2], [15.2, 2.6], [15.2, -2.6], [9.5, -4.4], [7, -5.9], [4.9, -6], [-10, -4.5]].map(on), ...[-11.3, -8, -4, 0, 4, 7.6, 10.5].map(up)]; } },
  oldoak: { x: OAK.x, z: OAK.z, r: 22, at: () => { const o = []; for (const [n, d] of [[14, 8.6], [12, 13.5], [12, 19]]) for (let i = 0; i < n; i++) { const [x, z] = oakAt(i / n * TAU, d); o.push([x, z, H(x, z)]); } return o; } },
  sinkhole: { x: SWALLOW.x, z: SWALLOW.z, r: 10.5, at: () => { const o = [[SWALLOW.x, SWALLOW.z, SWALLOW.F]]; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; o.push([...swallowAt(a, ringR(a)), SWALLOW.F]); } return o; } },
};
/* another place's, handed in by its own module: those whose ids begin `id:` (world/chapelkeep.js; Session 3590) */
export const place = (id, P) => { PLACES[id] = P; };
const _w = { x: 0, z: 0 };
/* the height one's feet come to who walks straight from a (at height y) to b, or null where something is in the way */
function walk(ax, y, az, bx, bz, r = 0.36, short = 0) {
  const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz) - short, l = Math.hypot(dx, dz) || 1, n = Math.max(1, Math.ceil(d / 0.3)); if (d <= 0) return y;
  for (let i = 1; i <= n; i++) {
    const x = ax + dx / l * d * i / n, z = az + dz / l * d * i / n, g = Z.groundAt(x, z, y); if (Math.abs(g - y) > 0.62) return null; y = g;
    _w.x = x; _w.z = z; if (Z.resolve(_w, r * 0.92, y, 1.6)) return null;
  }
  return y;
}
function graph(P) {
  if (P.g) return P.g;
  const N = P.at(), n = N.length, D = N.map(() => new Array(n).fill(1e9)), step = N.map(() => new Array(n).fill(-1));
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (i === j) { D[i][j] = 0; continue; } const y = walk(N[i][0], N[i][2], N[i][1], N[j][0], N[j][1]); if (y !== null && Math.abs(y - N[j][2]) < 0.4) D[i][j] = Math.hypot(N[i][0] - N[j][0], N[i][1] - N[j][1]); }
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (D[i][k] + D[k][j] < D[i][j]) D[i][j] = D[i][k] + D[k][j];
  return (P.g = { N, D, step });
}
export const fourGraph = (id) => graph(PLACES[id]);   /* for a check */
export const WAY = { every: 0.35, off: 1.5, keep: 8 };
function via(a, b, e) {
  if (!e || !e.id || (e.posted && e.ai === 'fight') || G.region !== 'vale') return null;
  const P = PLACES[e.seat /* one of another sort who stands with a place's own (world/fieldkeep.js; Session 3925) */ || e.id.slice(0, e.id.indexOf(':'))]; if (!P || (P.shot && !G.player.shoots)) return null;
  if (Math.hypot(a.x - P.x, a.z - P.z) > P.r && Math.hypot(b.x - P.x, b.z - P.z) > P.r) return null;
  if (P.aim) b = P.aim(b, e) || b;   /* a mark none of them can come at is followed as far as they can (world/fieldkeep.js, the unfinished keep; Session 4038) */
  const o = e.way4 || (e.way4 = { t: -9, x: 0, z: 0, on: false });
  if (G.t - o.t < WAY.every && G.t >= o.t && !(o.on && Math.hypot(a.x - o.x, a.z - o.z) < 0.35)) return o.on ? o : null;
  o.t = G.t; o.on = false; o.run = e.ai === 'fight' && Math.hypot(a.x - b.x, a.z - b.z) > 6;
  const by = b.y === undefined ? e.homeY : b.y, y0 = walk(a.x, a.y, a.z, b.x, b.z, e.radius, 0.5);
  if (y0 !== null && Math.abs(y0 - by) < WAY.off) return null;
  const { N, D } = graph(P), n = N.length, cost = new Array(n).fill(1e9), end = [];
  for (let j = 0; j < n; j++) { const l = Math.hypot(b.x - N[j][0], b.z - N[j][1]); if (Math.abs(N[j][2] - by) > 4 || l > 30) continue; const y = walk(N[j][0], N[j][2], N[j][1], b.x, b.z, e.radius, 0.5); if (y !== null && Math.abs(y - by) < WAY.off) end.push([j, l]); }
  if (!end.length) return null;
  for (let i = 0; i < n; i++) for (const [j, l] of end) cost[i] = Math.min(cost[i], D[i][j] + l);
  /* once it goes one way round it keeps to that way, unless the other is `WAY.keep` metres shorter: with its mark straight
     across the trunk from it, it would turn about at every step the mark took */
  const turn = (q) => (o.hx === undefined || G.t - o.ht > 1.5 || (q[0] - a.x) * o.hx + (q[1] - a.z) * o.hz >= 0 ? 0 : WAY.keep);
  const order = N.map((q, i) => [i, cost[i] + Math.hypot(a.x - q[0], a.z - q[1]) + turn(q)]).filter((q) => q[1] < 1e8).sort((p, q) => p[1] - q[1]);
  for (const [i] of order) { const q = N[i]; if (Math.hypot(a.x - q[0], a.z - q[1]) < 0.4) continue; const y = walk(a.x, a.y, a.z, q[0], q[1], e.radius); if (y !== null && Math.abs(y - q[2]) < 0.6) { o.x = q[0]; o.z = q[1]; o.on = true; o.hx = q[0] - a.x; o.hz = q[1] - a.z; o.ht = G.t; return o; } }
  return null;
}
{ const was = Z.via; Z.via = (a, b, e) => (was && was(a, b, e)) || via(a, b, e); }

/* ---- what they have brought: the outlaws' fire in the ribs, their beds and what they have picked out of the sea; the
   sheep the wolves went in after. Drawn as one, and nothing in it but the fire is walked into. `out` is the vale's
   (world/build.js): its fires and its smokes */
export function dressFour(scene, out) {
  const M = new Mesher(3565), R = rng('valefour'), P = (u, v) => { const [x, z] = whaleAt(u, v); return [x, H(x, z), z]; }, yaw = WHALE.yaw;
  { const [x, y, z] = P(...CAMP.hearth);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; M.ink(R.pick([0x8b867b, 0x77736a, 0x979184]), SURF.block, 0.12).at(x + Math.cos(a) * 0.46, y + 0.05, z + Math.sin(a) * 0.46, a).box(0, 0, 0, 0.11, 0.1, 0.13, 0, 0.85); }
    M.ink(0x1c1916, SURF.plain, 0.05).at(x, y + 0.015, z, 0).drum(0, 0, 0, 0.42, 0.38, 0.03, 10, true, 1);
    M.ink(0x3a2c20, SURF.wood, 0.12); for (let i = 0; i < 4; i++) M.at(x, y + 0.1 + i * 0.03, z, i * 0.9 + 0.3).log(0, 0, 0, 0.045, 0.34, 6);
    out.fires.push({ x, y: y + 0.18, z, r: 0.6 }); out.smokes.push({ x, y: y + 0.6, z, k: 0.3 }); Z.circle(x, z, 0.48, y - 1, y + 0.42); }
  /* three beds in the ribs' far end: a hide on the sand, a blanket thrown back, a roll for the head */
  for (const [u, v, a, c] of [[4.6, 1.15, 0.05, 0x5b4a3a], [4.9, -0.75, -0.08, 0x46503f], [3.3, 0.35, 0.04, 0x63392c]]) {
    const [x, y, z] = P(u, v); M.at(x, y + 0.03, z, yaw + a); M.ink(0x7d6a50, SURF.cloth, 0.12).box(0, 0.01, 0, 0.92, 0.035, 0.36, 0, 0.9);
    M.ink(c, SURF.cloth, 0.12).box(-0.22, 0.07, 0.02, 0.6, 0.05, 0.38, 0.05, 0.9).box(-0.5, 0.12, -0.05, 0.22, 0.04, 0.3, 0.3, 0.9); M.ink(0x8a7a5e, SURF.cloth, 0.1).box(0.74, 0.1, 0, 0.12, 0.07, 0.26, 0.06, 0.9); }
  /* what the sea has sent them, by the gap: a cask, a broken crate, a coil of rope */
  { const [x, y, z] = P(4.9, -4.1); M.at(x, y, z, yaw + 0.4).ink(0x6d5539, SURF.wood, 0.12).drum(0, 0, 0, 0.3, 0.36, 0.4, 12, false, 0.9).drum(0, 0.4, 0, 0.36, 0.3, 0.4, 12, true, 0.95); M.ink(0x4b4640, SURF.plain, 0.08).drum(0, 0.16, 0, 0.345, 0.35, 0.05, 12, false, 1).drum(0, 0.6, 0, 0.35, 0.34, 0.05, 12, false, 1); Z.circle(x, z, 0.36, y - 1, y + 0.8); }
  { const [x, y, z] = P(5.8, -4.7); M.at(x, y, z, yaw - 0.3).ink(0x7b6446, SURF.wood, 0.14).box(0, 0.22, 0, 0.42, 0.22, 0.3, 0, 0.9).ink(0x5b4932, SURF.wood, 0.12).box(0, 0.45, 0, 0.45, 0.02, 0.05, 0, 1).box(0, 0.45, 0.2, 0.45, 0.02, 0.06, 0.05, 1).box(0, 0.45, -0.2, 0.45, 0.02, 0.06, -0.04, 1); Z.box(x, z, 0.42, 0.3, yaw - 0.3, y - 1, y + 0.45); }
  { const [x, y, z] = P(4.2, -4.9); M.ink(0x8a7550, SURF.cloth, 0.12); for (let k = 0; k < 3; k++) M.at(x, y + k * 0.07, z, k).drum(0, 0, 0, 0.27 - k * 0.02, 0.27 - k * 0.02, 0.065, 12, true, 0.9); }
  /* the sheep, on the pit's floor clear of the wolves' round: the ribs, the skull, and fleece trodden about */
  { const [x, z] = swallowAt(-1.75, 1.7), y = SWALLOW.F + 0.03; M.at(x, y, z, 0.7).ink(0xcfc6ae, SURF.plain, 0.1).box(0, 0.05, 0, 0.42, 0.035, 0.035, 0, 0.9);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const u = -0.3 + i * 0.11; M.box(u, 0.12, s * 0.09, 0.014, 0.08, 0.03, 0, 0.9).box(u, 0.18, s * 0.17, 0.014, 0.014, 0.07, 0, 0.9); }
    M.box(0.58, 0.07, 0.05, 0.12, 0.06, 0.055, 0.3, 0.9).box(0.72, 0.045, 0.02, 0.07, 0.035, 0.035, 0.3, 0.9);
    for (let i = 0; i < 9; i++) { const a = R.range(0, TAU), d = R.range(0.4, 1.3); M.ink(R.pick([0xb9b2a0, 0xa39b88, 0x8f8672]), SURF.thatch, 0.16).at(x + Math.cos(a) * d, y + 0.02, z + Math.sin(a) * d, a).box(0, 0.015, 0, R.range(0.1, 0.24), 0.03, R.range(0.08, 0.17), 0, 0.85); } }
  /* the boars' beds under the oak: bracken and leaf raked together, trodden flat in the middle */
  OAKBOARS.lie.forEach(([a, r], i) => { const [x, z] = oakAt(a, r), k = i ? 1 : 1.2;
    for (let j = 0; j < 210; j++) { const t = R.range(0, TAU), d = Math.sqrt(R.range(0, 1)) * 1.45 * k, px = x + Math.cos(t) * d, pz = z + Math.sin(t) * d, edge = d / (1.45 * k);
      M.ink(R.pick([0x4e4129, 0x5c4d30, 0x3f3522, 0x675a38]), SURF.plain, 0.2).at(px, H(px, pz) + 0.02 + 0.09 * edge * R.range(0.3, 1), pz, t + R.range(-0.5, 0.5) + Math.PI / 2).box(0, 0, 0, R.range(0.05, 0.17), 0.006, R.range(0.012, 0.035), 0, 0.8); } });
  const mesh = M.mesh('valefour'); scene.add(mesh); return mesh;
}
