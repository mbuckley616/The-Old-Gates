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
// the hour has the patrol. They do not push a player: within a few metres they step to the side the player is not on.
// No line, no name, no mark on the map.
import { G } from '../game/ctx.js';
import { S } from '../game/state.js';
import { buildHuman, heldItem } from '../actors/rig.js';
import { HumanAnim } from '../actors/anim.js';
import { LOOKS } from '../actors/folk.js';
import { Zones } from './collide.js';
import { ROADS, PLACES } from './land.js';
import { DEEPWOOD } from './deepwood.js';
import { THORN } from './thorngate.js';
import { GRISE_AT } from './portegrise.js';
import { BRIDGE } from './droichead.js';
import { rng, dampAngle, damp } from '../core/util.js';

/* `pace`: metres a second. `gap`: how far the second walks behind the first. `right`: how far right of the road's line
   they keep. `aside`: how much further they step from a player within `room`. `sight`: how far the pair's watch sees a fight; `close`: how near something hostile that is not yet fighting must come before they draw on it.
   `dusk`, `dawn`: the hours the torch is carried between. Every number a first guess */
export const PATROL = { pace: 1.4, gap: 1.9, right: 0.25, aside: 1.1, room: 3.2, sight: 24, close: 9, dusk: 19.2, dawn: 6, start: 6, hp: 78, power: 7.5 /* harder men than a post's (46 and 5.5): two of them meet the road's wolves every day */ };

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
  const R = ROUNDS[region], q = patrolAt(region, day, hour, i ? PATROL.gap : 0, out), r = q.walking ? PATROL.right + side : 0; q.x += -q.dz * r; q.z += q.dx * r; decked(R, q);
  const Z = Zones[R.zone]; q.y = Z.groundAt(q.x, q.z, q.deck ? 1e9 : Z.ground(q.x, q.z) + 1.5); return q;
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

class Walker {
  constructor(region, i) {
    this.region = region; this.i = i; this.id = i ? 'b' : 'a'; this.scale = i ? 0.99 : 1.03; this.side = 0; this.yaw = 0; this.near = false; this.nodT = -9; this.lit = null; this.away = false; this.x = 0; this.y = 0; this.z = 0; this.seen = false;
    const T = rng('walk:patrol:' + region + ':' + i); this.look = { ...LOOKS.guard, ...(i ? { skin: 0xb88660, hair: 0x4a3420, beard: 0x4a3420 } : {}) };
    this.rig = buildHuman(this.look); this.anim = new HumanAnim(this.rig, { scale: this.scale, r: T }); this.rig.root.visible = false; G.scene.add(this.rig.root);
    this.st = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0 }; this.fire = { x: 0, y: 0, z: 0, r: 0.4, zone: ROUNDS[region].zone, torch: true };
    this.hands = (P) => { const k = (G.t - this.nodT) / 0.9; if (k > 0 && k < 1) P.head = (P.head || 0) - 0.4 * Math.sin(k * Math.PI); };
  }
  /* where the hour has him, and how he stands there */
  where(day, hour, out = {}) { return bodyAt(this.region, day, hour, this.i, this.side, out); }
  douse() { const F = G.fx && G.fx.fires, k = F ? F.indexOf(this.fire) : -1; if (k >= 0) F.splice(k, 1); }
  update(dt, day, hour, p) {
    const R = ROUNDS[this.region], on = G.zone === R.zone && !this.away;
    if (!on) { this.rig.root.visible = false; this.douse(); this.seen = false; return; }
    const q = this.where(day, hour, _q), d = Math.hypot(p.pos.x - q.x, p.pos.z - q.z), vis = d < 150; this.x = q.x; this.z = q.z;
    this.rig.root.visible = vis; if (!vis) { this.douse(); this.seen = false; this.y = q.y; this.yaw = q.yaw; return; }
    const y = this.y = q.y, level = Math.abs(p.pos.y - y) < 2.5, close = d < 4 && level && !p.dead;
    /* a player within a few steps: he keeps to the side they are not on, and never shoulders them */
    const sideOf = (p.pos.x - q.x) * -q.dz + (p.pos.z - q.z) * q.dx, want = q.walking && d < PATROL.room && level && !p.dead ? (sideOf > 0 ? -PATROL.aside - PATROL.right : PATROL.aside) : 0;
    this.side = dt > 0 ? damp(this.side, want, 4, dt) : want;
    if (close && !this.near) this.nodT = G.t + 0.3; this.near = close;
    const face = !q.walking && close ? Math.atan2(-(p.pos.x - q.x), -(p.pos.z - q.z)) : q.yaw; this.yaw = this.seen && dt > 0 ? dampAngle(this.yaw, face, q.walking ? 8 : 3, dt) : face; this.seen = true;
    /* the torch, from dusk to first light: the second man's */
    const dark = hour >= PATROL.dusk || hour < PATROL.dawn, lit = !!this.i && dark;
    if (lit !== this.lit) { this.lit = lit; this.anim.hold(heldItem('sword'), lit ? heldItem('torch') : null); }
    const s = this.st, v = q.walking ? PATROL.pace : 0; s.x = q.x; s.y = y; s.z = q.z; s.yaw = this.yaw; s.vx = q.dx * v; s.vz = q.dz * v; s.vy = 0; s.mode = 'move'; s.u = 0; s.armed = false; s.block = false; s.action = null; s.gesture = this.hands; s.look = d < 7 && level && !p.dead ? p.headPos(_h) : null;
    this.anim.update(dt, s);
    const F = G.fx && G.fx.fires; if (F) { if (lit && this.anim.flame(_f)) { this.fire.x = _f.x; this.fire.y = _f.y; this.fire.z = _f.z; if (F.indexOf(this.fire) < 0) F.push(this.fire); } else this.douse(); }
  }
}

export const Patrol = {
  pairs: {},
  /* made the first time they are asked for, and told to the Crown's fighting side as a post that moves (actors/crown.js) */
  make(region) {
    const pair = this.pairs[region] = [new Walker(region, 0), new Walker(region, 1)], R = ROUNDS[region];
    const list = pair.map((w) => ({ id: w.id, look: w.look, scale: w.scale, weapon: 'sword', shield: true, hp: PATROL.hp, power: PATROL.power, where: () => { if (G.patrolOff) return null;   /* a suite that uses the road's wolves as standing dummies says so (tests/smoke.test.mjs): the two still walk, and do not draw */
      const q = w.where(S.w.day || 1, G.sky.hour, {}); return { x: q.x, z: q.z, yaw: q.yaw, y: q.y }; }, show: (on) => { w.away = !on; } }));
    if (G.crownPost) G.crownPost({ id: 'patrol-' + region, zone: R.zone, sight: PATROL.sight, close: PATROL.close, moving: true, get x() { return patrolAt(region, S.w.day || 1, G.sky.hour, 0, _p).x; }, get z() { return patrolAt(region, S.w.day || 1, G.sky.hour, 0, _p).z; }, rooms: null, stations: () => list });
    return pair;
  },
  /* once a frame: whoever's region is loaded walks; the others are not drawn */
  update(dt, hour, p) {
    if (!p || G.opening) return; const day = S.w.day || 1;
    for (const region in ROUNDS) { if (ROUNDS[region].zone !== G.zone && !this.pairs[region]) continue; for (const w of this.pairs[region] || this.make(region)) w.update(dt, day, hour, p); }
  },
};
