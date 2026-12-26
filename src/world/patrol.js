/* global THREE */
// A patrol of the Crown (Session 3516). Michael, 24 Dec 2026, after playing Thorngate: "There should be patrols of the
// Crown's men that walk the roads - maybe 1 patrol of 1-2 guards that walks between towns every day. They should
// respawn if killed."
//
// One patrol a region, two soldiers each, on the road's own line:
//   the vale        from the camp at the gate down the road to Ashenmoor, on to where the farm road turns down to the
//                   hamlet, and back; the night at the camp. One day.
//   the Deepwood    Thorngate to Hearthwick (the night at the inn's door); Hearthwick back through Thorngate to La
//                   Porte Grise (the night in its yard); La Porte Grise to Thorngate by midday, and the rest of that
//                   day and the night at its south way. Three days: the road is four kilometres there and back, and
//                   nobody walks that between six and ten.
// Where they are is read off the day and the hour, as a pack's place is (`roamAt`, world/layout.js): the same for
// everyone who asks, nothing saved, and a check that moves the clock moves them. They halt at a town's edge, a
// wayshrine and a bridge, and from dusk to first light the second man carries a torch.
//
// They are bodies that walk, look at you and nod, as a post's are; and they are soldiers of Session 3515
// (actors/crown.js): the pair is a post that moves, whose watch sees `sight` metres, so what attacks them on the road
// is fought, and one who walks with them has two swords beside them. One who falls is back the next morning, where
// the hour has the patrol. How they meet a player, stop for one and are talked to is `MEET` and `Walker`, below
// (Session 3532); their lines are `PATROL_WHEN` (game/quests.js). No name, and no mark on the map.
import { G } from '../game/ctx.js';
import { S } from '../game/state.js';
import { buildHuman, heldItem } from '../actors/rig.js';
import { person } from '../actors/people.js';   /* which body a person has (Session 3610) */
import { HumanAnim } from '../actors/anim.js';
import { LOOKS } from '../actors/folk.js';
import { Zones } from './collide.js';
import { ROADS, PLACES } from './land.js';
import { DEEPWOOD } from './deepwood.js';
import { THORN } from './thorngate.js';
import { GRISE_AT } from './portegrise.js';
import { BRIDGE } from './droichead.js';
import { Talk, PATROL_WHEN } from '../game/quests.js';
import { rng, clamp, angDelta } from '../core/util.js';

/* `pace`: metres a second. `gap`: how far the second walks behind the first. `right`: how far right of the road's line
   they keep. `sight`: how far the pair's watch sees a fight; `close`: how near something hostile that is not yet fighting must come before they draw on it.
   `dusk`, `dawn`: the hours the torch is carried between. Every number a first guess */
export const PATROL = { pace: 1.4, gap: 1.9, right: 0.25, sight: 24, close: 9, dusk: 19.2, dawn: 6, start: 6, hp: 78, power: 7.5 /* harder men than a post's (46 and 5.5): two of them meet the road's wolves every day */ };

/* the stretch of a road between the points of it nearest two places, in the order asked for */
function stretch(road, a, b) {
  const near = (q) => { let bi = 0, bd = 1e9; road.forEach((p, i) => { const d = Math.hypot(p.x - q[0], p.z - q[1]); if (d < bd) { bd = d; bi = i; } }); return bi; };
  const i = near(a), j = near(b), out = [];
  if (i <= j) for (let k = i; k <= j; k++) out.push([road[k].x, road[k].z]); else for (let k = i; k >= j; k--) out.push([road[k].x, road[k].z]);
  return out;
}
const back = (P) => P.slice().reverse();

/* A round is a list of things done in order from midnight of its first day: { go: [[x, z], ...] } walks a line,
   { wait: hours } stands, { until: hour } stands until the clock next reads that hour. `plan` turns it into stretches
   of time, each with where it begins and ends along one long line */
function plan(steps, days) {
  const segs = []; let t = 0, at = null, face = 0;
  for (const s of steps) {
    if (s.go) {
      const P = at ? [at, ...s.go] : s.go, cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      const len = cum[cum.length - 1], dur = len / (PATROL.pace * 100);
      segs.push({ t0: t, t1: t + dur, P, cum, len }); t += dur; at = P[P.length - 1]; const q = P[P.length - 2] || at; face = Math.atan2(-(at[0] - q[0]), -(at[1] - q[1]));
    } else {
      const dur = s.wait !== undefined ? s.wait : ((s.until - (t % 24)) + 24) % 24;
      segs.push({ t0: t, t1: t + dur, stand: at, yaw: s.yaw !== undefined ? s.yaw : face, night: !!s.night }); t += dur;
    }
  }
  const whole = days * 24; if (t < whole) segs.push({ t0: t, t1: whole, stand: at, yaw: segs[segs.length - 1].yaw ?? face, night: true });
  return { segs, days, whole, over: Math.max(0, t - whole) };
}
/* where along a line: the point `m` metres from its start, and the way it runs there */
function along(seg, m, out) {
  const { P, cum } = seg; m = Math.max(0, Math.min(seg.len, m)); let i = 1; while (i < P.length - 1 && cum[i] < m) i++;
  const a = P[i - 1], b = P[i], l = cum[i] - cum[i - 1] || 1, k = (m - cum[i - 1]) / l;
  out.x = a[0] + (b[0] - a[0]) * k; out.z = a[1] + (b[1] - a[1]) * k; out.dx = (b[0] - a[0]) / l; out.dz = (b[1] - a[1]) / l; return out;
}

// ---- the two rounds
const vMain = ROADS.main, vFarm = ROADS.farm, dMain = DEEPWOOD.roads.main;
const CAMP = [57.5, -398.5], TURN = [250, 300], GREEN = [-40, 150];
/* the vale's: out by the wayshrine below the North Door, the bridge and the town's north edge; the turning; and home */
const valeOut = [...stretch(vMain, [60, -400], GREEN), ...stretch(vFarm, GREEN, TURN).slice(1)];
const cut = (P, q) => { let bi = 0, bd = 1e9; P.forEach((p, i) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < bd) { bd = d; bi = i; } }); return bi; };
/* a line walked with halts: at the point of it nearest each place, for so long */
function legs(P, halts) {
  const out = []; let from = 0;
  for (const [q, wait] of halts) { const i = cut(P, q); if (i > from) { out.push({ go: P.slice(from, i + 1) }); from = i; } out.push({ wait }); }
  if (from < P.length - 1) out.push({ go: P.slice(from) });
  return out;
}
const VALE_HALTS = [[[66, -356], 0.2], [[PLACES.bridge.x, PLACES.bridge.z], 0.15], [[-12, 92], 0.3]];
const VALE = [
  { go: [CAMP] }, { until: PATROL.start, yaw: Math.PI, night: true },
  ...legs(valeOut, VALE_HALTS), { wait: 0.4 },
  ...legs(back(valeOut), back(VALE_HALTS)),
  { go: [CAMP] },
];
/* the Deepwood's: its nights at the inn's door, in La Porte Grise's yard, and outside Thorngate's south way */
const T_NIGHT = [THORN.south[0] - THORN.south[1] - 1.6, THORN.zs + 3.4], T_ROAD = [-167.6, -410], G_YARD = [GRISE_AT.yard[0], GRISE_AT.yard[1]], INN = [340, 388], INN_DOOR = [339.6, 381.6] /* two steps out from the inn's door (world/hearthwick.js, `AT.inn.door`, which is not known until the town is built) */;
const B0 = [BRIDGE.x - BRIDGE.ax * (BRIDGE.hl + 6), BRIDGE.z - BRIDGE.az * (BRIDGE.hl + 6)], B1 = [BRIDGE.x + BRIDGE.ax * (BRIDGE.hl + 6), BRIDGE.z + BRIDGE.az * (BRIDGE.hl + 6)];
const toWick = stretch(dMain, T_ROAD, INN), toGrise = stretch(dMain, T_ROAD, G_YARD);
const nearer = (a, b, q) => (Math.hypot(a[0] - q[0], a[1] - q[1]) < Math.hypot(b[0] - q[0], b[1] - q[1]) ? a : b);
const WOOD_HALTS = [[nearer(B0, B1, T_ROAD), 0.15], [[60, -44], 0.25], [[214, 320], 0.25]];
const WOOD = [
  { go: [T_NIGHT] }, { until: PATROL.start, yaw: Math.PI, night: true },
  { go: [T_ROAD] }, ...legs(toWick, WOOD_HALTS), { go: [INN_DOOR] }, { until: PATROL.start, yaw: Math.PI, night: true },
  ...legs(back(toWick), back(WOOD_HALTS)), { go: [T_NIGHT] }, { wait: 0.6, yaw: Math.PI }, { go: [T_ROAD] }, ...legs(toGrise, [[[80, -680], 0.25]]), { until: PATROL.start, night: true },
  ...legs(back(toGrise), [[[80, -680], 0.25]]), { go: [T_NIGHT] },
];
/* where the road is a deck over the land: its middle, the way it runs, half its length and the half-width a walker
   may use. On it the top of what stands there is walked, and the walker is brought onto its middle line, eased in
   over `EASE` metres at each end (the road's own line is drawn freehand, and clips a parapet) */
const EASE = 7, VB = 0.311;
export const ROUNDS = {
  vale: { zone: 'vale', ...plan(VALE, 1), decks: [{ x: PLACES.bridge.x, z: PLACES.bridge.z, ax: Math.cos(VB), az: -Math.sin(VB), hl: 19, hw: 1.5 }] },
  deepwood: { zone: 'deepwood', ...plan(WOOD, 3), decks: [{ x: BRIDGE.x, z: BRIDGE.z, ax: BRIDGE.ax, az: BRIDGE.az, hl: BRIDGE.hl, hw: 1.9 }] },
};
/* A round of another region's, from the module that has it (world/ironhaven-guards.js; Session 3561). `o`: `zone`, `steps`
   and `days` as the two above have them, and what is its own, each left out where a road's pair will do: `men`, one row a man
   (`look`, `scale`, `torch`, `items(lit)` in his hands, `pose(walker)`, `armed`, `after(walker, dt)`); `abreast`, metres the
   second walks beside the first and in step with him, not behind; `right`; `level(x, z)`, about how high the way runs where it
   is no land (a wall's top, a street under a gate); `hold`, for men who keep their way and leave a fight to others; `seen`,
   metres at which they are drawn; `when(hour)`, the hours they are out; `says`, the lines that are true of them
   (`PATROL_WHEN`); `near`, the places they may speak of; `title` */
export function addRound(id, o) { return ROUNDS[id] = { ...o, ...plan(o.steps, o.days || 1), decks: o.decks || [] }; }
/* the height a walker's feet are at: the floor of his way where it has a level of its own, a deck's top, or the land's */
const footing = (R, x, z, deck) => { const Z = Zones[R.zone]; return R.level ? Z.groundAt(x, z, R.level(x, z) + 0.6) : Z.groundAt(x, z, deck ? 1e9 : Z.ground(x, z) + 1.5); };
const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/* a point brought onto a deck where it is on or near one; says whether it is on it */
function decked(R, q) {
  q.deck = false;
  for (const d of R.decks) {
    const dx = q.x - d.x, dz = q.z - d.z, lx = dx * d.ax + dz * d.az, lz = -dx * d.az + dz * d.ax, k = 1 - sm(d.hl, d.hl + EASE, Math.abs(lx)); if (k <= 0 || Math.abs(lz) > 12) continue;
    const to = Math.max(-d.hw, Math.min(d.hw, lz)), nz = lz + (to - lz) * k; q.x = d.x + lx * d.ax - nz * d.az; q.z = d.z + lx * d.az + nz * d.ax; q.deck = Math.abs(lx) < d.hl + 0.5; return q;
  }
  return q;
}
/* where one of the pair stands on a day at an hour: the first (0) or the second, `side` metres further right than they
   keep. x, y, z, the way he faces, whether he is walking */
export function bodyAt(region, day, hour, i, side = 0, out = {}) {
  const R = ROUNDS[region], ab = i ? R.abreast || 0 : 0, q = patrolAt(region, day, hour, i && !ab ? PATROL.gap : 0, out), r = (q.walking ? (R.right ?? PATROL.right) + side : 0) - ab; q.x += -q.dz * r; q.z += q.dx * r; decked(R, q);
  q.y = footing(R, q.x, q.z, q.deck); return q;
}

const _q = {}, _p = {};
/* where a region's patrol is on a day at an hour; `behind` metres back along the way it is walking (the second man).
   Gives x, z, the way it faces, whether it is walking, and whether this is its night's stand */
export function patrolAt(region, day, hour, behind = 0, out = {}) {
  const R = ROUNDS[region], T = ((((day - 1) % R.days) + R.days) % R.days) * 24 + hour; let seg = R.segs[R.segs.length - 1];
  for (const s of R.segs) if (T >= s.t0 && T < s.t1) { seg = s; break; }
  if (seg.stand) {
    /* standing: the second man beside the first, a pace to his left */
    const c = Math.cos(seg.yaw), s = Math.sin(seg.yaw); out.x = seg.stand[0] + (behind ? -c * 1.3 : 0); out.z = seg.stand[1] + (behind ? s * 1.3 : 0); out.yaw = seg.yaw; out.dx = -s; out.dz = -c; out.walking = false; out.night = seg.night; return out;
  }
  const m = (T - seg.t0) / (seg.t1 - seg.t0) * seg.len - behind; along(seg, m, _q);
  out.x = _q.x; out.z = _q.z; out.dx = _q.dx; out.dz = _q.dz; out.yaw = Math.atan2(-_q.dx, -_q.dz); out.walking = true; out.night = false; return out;
}
/* a place to meet a patrol: `ahead` metres on along the way it is walking at that hour, facing back at it (a jump-in's) */
export function meet(region, day, hour, ahead) {
  const R = ROUNDS[region], T = ((day - 1) % R.days) * 24 + hour, i = R.segs.findIndex((s) => T >= s.t0 && T < s.t1); let seg = R.segs[i], m = 0;
  /* standing: the way they will go next, from where they stand */
  if (seg.stand) { seg = R.segs.slice(i + 1).find((s) => !s.stand && s.len > 1) || R.segs.find((s) => !s.stand && s.len > 1); } else m = (T - seg.t0) / (seg.t1 - seg.t0) * seg.len;
  const a = along(seg, m + ahead, {});
  return [a.x, a.z, Math.atan2(a.dx, a.dz)];
}
/* the top of whatever stands at a place: a bridge's deck (a jump-in's `y`) */
export const topAt = (zone, x, z) => Zones[zone].groundAt(x, z, 1e9);
/* the hour of a day at which a region's patrol is nearest a place (a jump-in's, and the check's) */
export function hourAt(region, day, x, z) { let bh = 0, bd = 1e9; for (let h = 0; h < 24; h += 0.02) { const q = patrolAt(region, day, h); const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; bh = h; } } return +bh.toFixed(2); }

const _h = new THREE.Vector3(), _f = new THREE.Vector3();

/* How a walking soldier meets a player (Session 3532; Michael, 24 Dec 2026: "when I approach them / walk up to them,
   they oddly jolt away from me instantly, and it looks very strange"). He was drawn wherever the hour put him, and
   his step out of your way was a number eased at a rate no legs have: 5 m a second aside, and 10 across the road when
   you crossed his line. Now he is a body with a place of its own that goes after the hour's place on its feet:
   `walk` m/s, `brisk` to make up a little ground, `jog` to make up a lot, speed gained and lost at `gain` m/s a second,
   and turned at `turn` rad/s at most. One who comes within `greet` of him stops both men, who turn to face them, for
   `stay` seconds at most; then they walk on, round whoever is in the road (`berth` m). One who comes within `toes` of
   a standing man gets one walked step of `step` m away, and no more for `again` seconds. Past `lost` m from where the
   hour has him (a rest, a clock moved by hand) he is simply put there: nobody saw the walk */
export const MEET = { walk: 1.4, brisk: 2, jog: 3.4, far: 12, gain: 3.2, turn: 3.2, greet: 3.2, stay: 5, forget: 7, berth: 1.5, toes: 0.95, step: 1, again: 1.6, body: 0.72, lost: 45, reach: 3 };
/* whether one of the lines is true of a soldier where he stands: one who has a list of his own (`says`) and none of it holds only nods. `road` is the last line, which has no condition */
export const speaks = (w) => !w.says || w.says.some((k) => k === 'road' || PATROL_WHEN[k](w));
const toward = (a, b, by) => (Math.abs(b - a) <= by ? b : a + Math.sign(b - a) * by);

class Walker {
  constructor(region, i) {
    const R = ROUNDS[region], M = this.man = R.men ? R.men[i] : {};
    this.region = region; this.i = i; this.id = i ? 'b' : 'a'; this.scale = M.scale || (i ? 0.99 : 1.03); this.yaw = 0; this.near = false; this.nodT = -9; this.lit = null; this.away = false; this.x = 0; this.y = 0; this.z = 0; this.seen = false;
    this.sp = 0; this.dx = 0; this.dz = -1; this.stay = 0; this.greeted = false; this.stepT = 0; this.sx = 0; this.sz = 0; this.stepping = false; this.foughtT = -99; this.deck = false; this.place = null;
    /* what the interact scan and the talk ask of one who can be talked to (game/play.js) */
    this.pos = new THREE.Vector3(); this.talkId = 'patrol'; this.name = 'A soldier of the Crown'; this.title = R.title || 'On patrol'; this.says = R.says || null; this.out = true;
    const T = rng('walk:patrol:' + region + ':' + i); this.look = M.look || { ...LOOKS.guard, ...(i ? { skin: 0xb88660, hair: 0x4a3420, beard: 0x4a3420 } : {}) };
    this.rig = person(this.look); this.anim = new HumanAnim(this.rig, { scale: this.scale, r: T }); this.rig.root.visible = false; G.scene.add(this.rig.root);
    this.st = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0 }; this.fire = { x: 0, y: 0, z: 0, r: 0.4, zone: R.zone, torch: true };
    this.hands = (P) => { const k = (G.t - this.nodT) / 0.9; if (k > 0 && k < 1) P.head = (P.head || 0) - 0.4 * Math.sin(k * Math.PI); };
  }
  /* where the patrol sleeps tonight (a line of talk says it) */
  get bed() { return bedOf(this.region, S.w.day || 1); }
  /* where the hour has him */
  where(day, hour, out = {}) { return bodyAt(this.region, day, hour, this.i, 0, out); }
  douse() { const F = G.fx && G.fx.fires, k = F ? F.indexOf(this.fire) : -1; if (k >= 0) F.splice(k, 1); }
  /* shown again after a fight (actors/crown.js): he is where the soldier who stood in for him stopped, facing as he faced */
  show(on, sol) { this.away = !on; if (on && sol) { this.x = sol.pos.x; this.z = sol.pos.z; this.yaw = sol.yaw; this.sp = 0; this.seen = true; this.foughtT = G.t; } }
  /* whether the ground a step would end on is his to stand on: about level with where he is, and nothing solid there */
  clear(x, z) { const R = ROUNDS[this.region], Z = Zones[R.zone], y = Z.groundAt(x, z, this.y + 1.2); return Math.abs(y - this.y) < 0.5 && !Z.resolve(_f.set(x, y, z), 0.3, y, 1.8); }
  /* does this man want the pair stopped: somebody has just come up to him, or is talking to him */
  wants(p) { return this.stay > 0 || (G.talking && Talk.npc && Talk.npc.talkId === 'patrol' && Talk.npc.region === this.region); }
  update(dt, day, hour, p, halt) {
    const R = ROUNDS[this.region], on = G.zone === R.zone && !this.away && this.out;
    if (!on) { this.rig.root.visible = false; this.douse(); if (G.zone !== R.zone || !this.out) this.seen = false; return; }
    const q = this.where(day, hour, _q); this.deck = q.deck;
    let lag = Math.hypot(q.x - this.x, q.z - this.z);
    if (!this.seen || lag > MEET.lost) { this.x = q.x; this.z = q.z; this.yaw = q.yaw; this.sp = q.walking ? MEET.walk : 0; this.dx = q.dx; this.dz = q.dz; this.stay = 0; this.stepping = false; lag = 0; this.seen = true; }
    const pdx = p.pos.x - this.x, pdz = p.pos.z - this.z, d = Math.hypot(pdx, pdz), vis = d < (R.seen || 150);
    this.rig.root.visible = vis; if (!vis) { this.douse(); this.x = q.x; this.z = q.z; this.y = q.y; this.yaw = q.yaw; this.pos.set(this.x, this.y, this.z); return; }
    const level = Math.abs(p.pos.y - this.y) < 2.5 && !p.dead, close = d < 4 && level;
    /* somebody comes up: stop, and face them. Once for each coming */
    if (level && d < MEET.greet && !this.greeted) { this.greeted = true; this.stay = MEET.stay; } else if (d > MEET.forget) this.greeted = false;
    if (this.stay > 0) { this.stay -= dt; if (!level || d > MEET.greet + 0.6) this.stay = 0; }
    if (close && !this.near) this.nodT = G.t + 0.3; this.near = close;
    /* one walked step away from somebody on his toes */
    this.stepT -= dt;
    if (!this.stepping && halt && level && d < MEET.toes && this.stepT <= 0) {
      const ux = -pdx / (d || 1), uz = -pdz / (d || 1), tx = this.x + ux * MEET.step, tz = this.z + uz * MEET.step;
      if (this.clear(tx, tz)) { this.stepping = true; this.sx = tx; this.sz = tz; } this.stepT = MEET.again;
    }
    /* where he is going and how fast he would like to */
    let tx = q.x, tz = q.z, want = 0;
    if (this.stepping) { tx = this.sx; tz = this.sz; want = MEET.walk; if (Math.hypot(tx - this.x, tz - this.z) < 0.06) { this.stepping = false; want = 0; } }
    else if (!halt) want = lag > MEET.far ? MEET.jog : lag > 0.5 ? MEET.brisk : lag > 0.04 ? (q.walking ? MEET.walk : Math.min(MEET.walk, lag * 3)) : 0;
    let ux = tx - this.x, uz = tz - this.z; const ul = Math.hypot(ux, uz); if (ul > 1e-4) { ux /= ul; uz /= ul; } else { ux = this.dx; uz = this.dz; }
    /* walking on with somebody in the road: round them, on the side they are not */
    if (!this.stepping && want > 0 && level && d < MEET.berth + 1.2) {
      const ahead = pdx * ux + pdz * uz, off = pdx * -uz + pdz * ux;
      if (ahead > -0.3 && Math.abs(off) < MEET.berth) { const k = (1 - Math.abs(off) / MEET.berth) * 1.6, sgn = off > 0 ? -1 : 1; let bx = ux + -uz * sgn * k, bz = uz + ux * sgn * k; const bl = Math.hypot(bx, bz) || 1; bx /= bl; bz /= bl;
        if (this.clear(this.x + bx * 0.8, this.z + bz * 0.8)) { ux = bx; uz = bz; } want = Math.min(want, MEET.walk); }
    }
    /* his direction turns as a walking body's does, and his speed is gained and lost */
    if (dt > 0) {
      const cur = Math.atan2(this.dx, this.dz), aim = Math.atan2(ux, uz), nd = this.sp < 0.15 ? aim : cur + clamp(angDelta(cur, aim), -MEET.turn * 1.6 * dt, MEET.turn * 1.6 * dt); this.dx = Math.sin(nd); this.dz = Math.cos(nd);
      this.sp = toward(this.sp, want, MEET.gain * dt);
      let step = this.sp * dt; if (!this.stepping && lag < 0.5 && q.walking && !halt) step = Math.min(step, Math.max(lag, MEET.walk * dt)); if (this.stepping || !q.walking) step = Math.min(step, ul);
      let nx = this.x + this.dx * step, nz = this.z + this.dz * step;
      /* and he does not walk into anybody: he stops short of them */
      if (level) { const nd2 = Math.hypot(p.pos.x - nx, p.pos.z - nz); if (nd2 < MEET.body && nd2 < d) { nx = this.x; nz = this.z; this.sp = 0; } }
      this.vx = (nx - this.x) / dt; this.vz = (nz - this.z) / dt; this.x = nx; this.z = nz;
    } else { this.vx = 0; this.vz = 0; }
    const y = this.y = footing(R, this.x, this.z, this.deck); this.pos.set(this.x, y, this.z);
    /* a body is solid enough not to be walked through, as the townsfolk are: whoever walks into him is the one moved */
    if (level && d < MEET.body - 0.02 && d > 1e-3 && p.mode !== 'roll') { const k = (MEET.body - 0.02 - d) / d; if (!Zones[R.zone].resolve(_f.set(p.pos.x + pdx * k, p.pos.y, p.pos.z + pdz * k), 0.3, p.pos.y, 1.8)) { p.pos.x += pdx * k; p.pos.z += pdz * k; } }
    /* he faces the way he walks, and whoever has stopped him */
    const moving = Math.hypot(this.vx, this.vz) > 0.25, face = (halt || (!q.walking && close)) && level && d < 6 ? Math.atan2(-pdx, -pdz) : moving && !this.stepping ? Math.atan2(-this.dx, -this.dz) : this.stepping ? this.yaw : q.walking ? this.yaw : q.yaw;
    if (dt > 0) this.yaw += clamp(angDelta(this.yaw, face), -MEET.turn * dt, MEET.turn * dt);
    /* where he is for a line of talk (game/quests.js): on a bridge, by a town, by the gate */
    this.place = this.deck ? 'bridge' : placeOf(this.region, this.x, this.z);
    /* the torch, from dusk to first light: the second man's */
    const dark = hour >= PATROL.dusk || hour < PATROL.dawn, M = this.man, lit = (R.men ? !!M.torch : !!this.i) && dark;
    if (lit !== this.lit) { this.lit = lit; const it = M.items ? M.items(lit) : [heldItem('crownsword'), lit ? heldItem('torch') : null]; this.anim.hold(it[0], it[1]); }
    const s = this.st; s.x = this.x; s.y = y; s.z = this.z; s.yaw = this.yaw; s.vx = this.vx; s.vz = this.vz; s.vy = 0; s.mode = 'move'; s.u = 0; s.armed = !!M.armed; s.block = false; s.action = null; s.gesture = M.pose ? M.pose(this) : this.hands; s.look = d < 7 && level ? p.headPos(_h) : null;
    this.anim.update(dt, s); if (M.after) M.after(this, dt);
    const F = G.fx && G.fx.fires; if (F) { if (lit && this.anim.flame(_f)) { this.fire.x = _f.x; this.fire.y = _f.y; this.fire.z = _f.z; if (F.indexOf(this.fire) < 0) F.push(this.fire); } else this.douse(); }
  }
}
/* the places a soldier may speak of, by how near he stands to each */
const NEAR = { vale: [['town', PLACES.village.x, PLACES.village.z, 110], ['gate', 60, -394, 60]], deepwood: [['town', THORN.x, THORN.z, 60], ['town', 300, 380, 90], ['town', GRISE_AT.yard[0], GRISE_AT.yard[1], 70], ['outlaws', -232, -300, 95]] };
function placeOf(region, x, z) { for (const n of NEAR[region] || ROUNDS[region].near || []) if (Math.hypot(x - n[1], z - n[2]) < n[3]) return n[0]; return null; }
/* where a region's patrol sleeps on a day: a line of talk says it */
export function bedOf(region, day) { return region === 'vale' ? 'the camp' : ['Hearthwick', 'La Porte Grise', 'Thorngate'][(((day - 1) % 3) + 3) % 3]; }

export const Patrol = {
  pairs: {},
  posts: [],   /* a region's men who stand, not walk (world/ironhaven-guards.js; Session 3561): { zone, update(dt, hour, p), talkers(p) }, asked here with the rounds */
  /* made the first time they are asked for, and told to the Crown's fighting side as a post that moves (actors/crown.js) */
  make(region) {
    const R = ROUNDS[region], pair = this.pairs[region] = (R.men || [0, 1]).map((_, i) => new Walker(region, i));
    const list = pair.map((w) => ({ id: w.id, look: w.look, scale: w.scale, weapon: 'sword', shield: true, hp: PATROL.hp, power: PATROL.power, where: () => { if (G.patrolOff) return null;   /* a suite that uses the road's wolves as standing dummies says so (tests/smoke.test.mjs): the two still walk, and do not draw */
      /* where his body stands, while it is his body that is seen; where the hour has him, while a soldier stands in for him and must find his way back to the round */
      if (!w.out) return null; if (!w.away && w.seen) return { x: w.x, z: w.z, yaw: w.yaw, y: w.y, hold: R.hold };
      const q = w.where(S.w.day || 1, G.sky.hour, {}); return { x: q.x, z: q.z, yaw: q.yaw, y: q.y, hold: R.hold }; }, show: (on, sol) => w.show(on, sol) }));
    G.patrolTalk = (pl) => Patrol.talkers(pl);
    if (G.crownPost) G.crownPost({ id: 'patrol-' + region, zone: R.zone, sight: PATROL.sight, close: PATROL.close, moving: true, get x() { return patrolAt(region, S.w.day || 1, G.sky.hour, 0, _p).x; }, get z() { return patrolAt(region, S.w.day || 1, G.sky.hour, 0, _p).z; }, rooms: null, stations: () => list });
    return pair;
  },
  /* once a frame: whoever's region is loaded walks; the others are not drawn */
  update(dt, hour, p) {
    if (!p || G.opening) return; const day = S.w.day || 1;
    for (const region in ROUNDS) {
      if (ROUNDS[region].zone !== G.zone && !this.pairs[region]) continue; const pair = this.pairs[region] || this.make(region);
      /* one man stopped is both stopped: the second does not walk on through the first */
      const halt = pair.some((w) => !w.away && w.wants(p)); if (halt) for (const w of pair) w.greeted = true;   /* and one greeting is the pair's: the second does not stop them again as he comes up */
      const R = ROUNDS[region]; if (R.when) this.shift(R, pair, hour, p);
      if (R.abreast && pair[1] && pair[0].sp > 0.5 && pair[1].sp > 0.5) { const a = pair[0].anim.phase - pair[1].anim.phase; pair[1].anim.phase += (a - Math.round(a)) * Math.min(1, dt * 3); }   /* two abreast fall into step */
      for (const w of pair) w.update(dt, day, hour, p, halt);
    }
    for (const o of this.posts) if (o.zone === G.zone) o.update(dt, hour, p);
  },
  /* a round that is out for part of the day goes on and off while nobody is near enough to see it, or when the clock has moved by itself */
  shift(R, pair, hour, p) {
    const leapt = R.at === undefined || Math.abs(hour - R.at) > 0.25, on = !!R.when(hour); R.at = hour;
    for (const w of pair) if (w.out !== on && (leapt || !w.seen || Math.hypot(p.pos.x - w.x, p.pos.z - w.z) > 70)) { w.out = on; w.seen = false; }
  },
  /* the soldiers one could talk to now: seen, in this zone, level with the player, and not fighting (game/play.js) */
  talkers(p) { const out = []; for (const region in this.pairs) if (ROUNDS[region].zone === G.zone) for (const w of this.pairs[region]) if (!w.away && w.seen && w.rig.root.visible && Math.abs(p.pos.y - w.y) < 1.6 && speaks(w)) out.push(w); for (const o of this.posts) if (o.zone === G.zone) out.push(...o.talkers(p)); return out; },
};
