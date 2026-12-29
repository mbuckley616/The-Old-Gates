/* global THREE */
/* THE DAYS OF ASHENMOOR'S TEN NAMED PEOPLE (backlog 3.3; Session 3588). The six townsfolk have gone about their day since
   Session 3314 and these ten stood on one spot day and night. Now each works at their own place from about seven until the
   evening, eats there at midday, and then goes to the inn or home, and to bed.

   WHERE ONE IS comes from the hour alone, as the six's does: `DAYS` says when each sets out for where, the way is found once
   (actors/folk.js, `route`: by the roads, and through a room by the points given here), and the hour says how far along it
   they are. Nothing is saved, and a reload, a rest or a jump-in finds each where the day has them. By day they are the
   people they always were: `step` hands them back to `Folk.update`, on the same spot, to the centimetre.

   What the hour cannot know is made up afterwards. One you stop to talk to, or stand in front of, falls behind by as long
   as it took (`lag`, in seconds) and walks a quarter faster until it is made up; one who steps round somebody carries the
   step as an offset (`ox`, `oz`). Neither outlasts the clock being moved, or your being seventy metres off.

   ONE WHO IS ABED is behind their door. The door says so (`asleep`, asked by the scan in game/play.js), and so do the bed
   and, for the two who sleep over the inn, the bar room beneath them. A quest's mark follows the person or their door
   (`MARKS`, in `settle`). A shopkeeper sells at their own counter only (`G.selling`, asked by `shop` in game/quests.js),
   and world/shutters.js closes the shop up behind them.

   ANOTHER PERSON is a row of `DAYS`, and any new place of a row of `PLACES`. A story that moves someone sets `f.put =
   { x, z, yaw }` on them, or `f.away`, and either wins over the day. */
import { G, say } from '../game/ctx.js';
import { FOLK, HOUSES, MARKS } from '../world/layout.js';
import { heightAt } from '../world/land.js';
import { Zones } from '../world/collide.js';
import { Talk } from '../game/quests.js';
import { S } from '../game/state.js';
import { weatherAt } from '../render/weather.js';
import { Shutters } from '../world/shutters.js';
import { FAIR, fair } from '../world/market.js';   /* market day (Session 3594) */
import { REST, POSES, NEEDS, prop, hold } from '../world/ironhaven-roomfolk-poses.js';
import { damp, dampAngle, rng, clamp, sat, smooth } from '../core/util.js';

const PI = Math.PI, _v = new THREE.Vector3(), _q = new THREE.Vector3();
const PACE = 1.25, DOWN = 1.25;       /* metres a second at a walk; seconds to sit or lie down, and to get up */

/* The places that are not their own spot. In a house's own frame (x along it, −z out of its door): `at` is where they stand,
   `seat` what they sit or lie on, `yaw` the way they face there (0 looks out of the front), `via` the way from inside the
   door, `h` the seat's height over the floor, `T` the table's. `hide`: behind a door of the inn's landing that is shut */
export const PLACES = {
  /* the inn: the long table's two benches, the small table, the stool by the fire, and behind the bar */
  bench1: { room: 'inn', at: [1.0, -2.1], seat: [1.0, -1.45], yaw: PI, h: 0.46, T: 0.77 },
  bench2: { room: 'inn', at: [2.5, -2.1], seat: [2.5, -1.45], yaw: PI, h: 0.46, T: 0.77 },
  bench3: { room: 'inn', at: [1.2, 0.85], seat: [1.2, 0.25], yaw: 0, h: 0.46, T: 0.77 },
  small1: { room: 'inn', at: [-3.1, 1.5], seat: [-2.38, 1.9], yaw: -PI / 2, h: 0.45, T: 0.75 },
  small2: { room: 'inn', at: [-0.1, 1.7], seat: [-0.82, 1.9], yaw: PI / 2, h: 0.45, T: 0.75 },
  round1: { room: 'inn', at: [3.1, -2.6], seat: [3.42, -1.99], yaw: Math.atan2(-0.68, 0.51), h: 0.45, T: 0.75 },
  barkeep: { room: 'inn', at: [-4.75, -0.4], yaw: -PI / 2, T: 1.02 },
  roomA: { room: 'inn', at: [1.05, 2.45], yaw: 0, hide: true, climb: true },
  roomB: { room: 'inn', at: [4.7, 2.45], yaw: 0, hide: true, climb: true },
  /* four homes with a room to them: a table, and a bed */
  cot: { room: 'forge', at: [2.6, -1.9], seat: [3.1, -2.78], yaw: PI / 2, h: 0.45, lie: true },
  ednaTable: { room: 'edna', at: [-2.0, -1.4], seat: [-1.35, -1.13], yaw: PI, h: 0.45, T: 0.75 },
  ednaBed: { room: 'edna', at: [-2.3, 1.5], seat: [-3.23, 1.98], yaw: 0, h: 0.47, lie: true },
  tomTable: { room: 'farm', at: [-0.75, 1.45], seat: [-0.75, 0.78], yaw: 0, h: 0.45, T: 0.75 },
  tomFire: { room: 'farm', at: [2.1, 0.4], yaw: -PI / 2 },
  tomBed: { room: 'farm', at: [-2.9, -1.4], seat: [-3.97, -2.08], yaw: PI, h: 0.46, lie: true },
  finnTable: { room: 'c4', at: [-1.3, 0.35], seat: [-0.8, 0.35], yaw: -PI / 2, h: 0.45, T: 0.75 },
  finnBed: { room: 'c4', at: [-2.3, 1.7], seat: [-3.29, 2.18], yaw: 0, h: 0.4, lie: true },
  /* Sera's round by night, each a stand of a few minutes */
  watch1: { x: -40.5, z: 151, yaw: PI }, watch2: { x: -37, z: 181, yaw: -PI / 2 }, watch3: { x: -50, z: 207, yaw: PI }, watch4: { x: -97, z: 165, yaw: PI / 2 },
};

/* Each one's day: [the hour they set out, where for, what they do there]. `post` is their own spot, and with nothing to do
   there they are what they have always been. A house's id is a house nobody can go into, and there they sleep. Work ends at about
   seven, as the last light goes; `abed` in PLACES above by `lie` or `hide` */
export const DAYS = {
  bram: [[6.5, 'post'], [12.5, 'post', 'meal'], [13.0, 'post'], [19.0, 'bench1', 'talk'], [22.3, 'cot', 'sleep']],
  edna: [[6.8, 'post'], [12.6, 'post', 'meal'], [13.0, 'post'], [19.3, 'ednaTable', 'mend'], [22.0, 'ednaBed', 'sleep']],
  mira: [[6.9, 'post'], [12.4, 'post', 'meal'], [12.9, 'post'], [19.02, 'bench2', 'drink'], [21.9, 'mira']],
  barnaby: [[6.2, 'post'], [12.7, 'post', 'meal'], [13.2, 'post'], [18.98, 'bench3', 'talk'], [22.2, 'c6']],
  oswin: [[6.5, 'post'], [12.6, 'post', 'meal'], [13.0, 'post'], [18.9, 'small1', 'eat'], [21.3, 'c2']],
  sera: [[6.7, 'post'], [12.9, 'post', 'meal'], [13.3, 'post'], [19.7, 'small2', 'eat'], [21.2, 'watch1', 'arms'], [22.2, 'watch3', 'arms'], [23.1, 'watch4', 'arms'], [0.1, 'watch2', 'arms'], [1.5, 'watch1', 'arms'], [2.3, 'watch3', 'arms'], [3.3, 'c1']],
  nessa: [[5.3, 'barkeep', 'wipe'], [6.9, 'post'], [18.55, 'barkeep', 'wipe'], [1.2, 'roomB']],
  corwin: [[6.0, 'post'], [12.8, 'post', 'meal'], [13.2, 'post'], [18.9, 'round1', 'drink'], [22.7, 'roomA']],
  tom: [[6.6, 'post'], [12.2, 'post', 'meal'], [12.7, 'post'], [19.2, 'tomTable', 'eat'], [20.7, 'tomFire', 'warm'], [21.9, 'tomBed', 'sleep']],
  finn: [[7.0, 'post'], [18.4, 'finnTable', 'eat'], [20.2, 'finnBed', 'sleep']],
};
/* out of the rain: a roof near one's place of work, and the way to it. (the last one's third number: the way they face there).
   Bram is under his porch already, and Sera stands in it. A shopkeeper under their own awning still sells */
const DRY = {
  edna: [[-80.77, 145.4], [-80.77, 143.4, PI]], oswin: [[-104, 177.6], [-104, 181.5, PI]], mira: [[-34.2, 187.6], [-33.2, 188.45, PI / 2]], barnaby: [[-55, 143.15, PI]],
  nessa: [[-55.2, 175.05], [-57.0, 175.05], [-57.8, 174.4, -PI / 2]], finn: [[-45, 171], [-55.2, 175.05], [-57, 175.05], [-59.2, 176.1, -PI / 2]],
  corwin: [[40.11, 207.2], [44.8, 203.8], [43.85, 202.21, 2.2 + PI]], tom: [[95.6, 245.2], [96.1, 242.13], [98.6, 242.13], [99, 241.2, PI / 2]],
};

const SPOT = { x: 0, z: 0 };
const inHouse = (h, a) => { const c = Math.cos(h.yaw), s = Math.sin(h.yaw); return { x: h.x + a[0] * c + a[1] * s, z: h.z - a[0] * s + a[1] * c }; };
const XZ = (q) => ({ x: q[0], z: q[1] });
/* a place's way in from the road, outermost first: what `porch` in actors/folk.js answers for the six's places */
export function porchOf(where) {
  const w = PLACES[where]; if (!w) return null; if (!w.room) return { way: [w], yaw: w.yaw };
  const h = HOUSES.find((q) => q.id === w.room), f = G.built.fronts[w.room], L = (a) => inHouse(h, a);
  return { way: [XZ(f.out), XZ(f.at), XZ(f.in), ...(VIA[where] || []).map(L), L(w.at)], yaw: h.yaw + w.yaw, room: w.room, door: XZ(f.at), hide: !!w.hide, up: w.climb, seat: w.seat ? { ...L(w.seat), yaw: h.yaw + w.yaw, h: w.h, T: w.T, lie: !!w.lie } : null, T: w.T };
}
/* the ways through the rooms from inside each door, found over the floor as it is built (Session 3588) and written down */
const UP = [[-0.2, 1.9], [-0.45, 3.15], [-0.2, 3.4], [3, 3.4]];   /* the inn's stair */
const VIA = {
  bench3: [[-0.8, 0.5]], small2: [[-0.4, 1.2]], barkeep: [[-4.8, -1.6]], roomA: [...UP, [3, 2.6]], roomB: UP,
  ednaBed: [[0, 0.6]], tomTable: [[0.8, 1.2], [-0.4, 1.8]], finnBed: [[-2, 1]],
};
/* from one place to another in the same house */
const HOP = { 'ednaTable>ednaBed': [], 'tomTable>tomFire': [[0.9, 1.3]], 'tomFire>tomBed': [[0.9, -1.4]], 'finnTable>finnBed': [[-1.8, 0.9]], 'barkeep>roomB': [[-4.8, -1.9], [-2, -1.9], [-1, -0.2], [-0.2, 1.4], ...UP.slice(1)] };
export function hop(from, to) { const v = HOP[from + '>' + to]; if (!v) return null; const h = HOUSES.find((q) => q.id === PLACES[to].room); return v.map((a) => inHouse(h, a)); }
/* and the way to a post from the road, where it is not a straight one */
const POST = { barnaby: [[-58.7, 146.4], [-58.7, 142.2]], tom: [[95.6, 245.2]] };   /* round the end of his stall; round the barrel by the farm's door */

/* a polyline walked in and out of as a thing comes and goes (the rain): how far along it one is, in metres */
export class Slip {
  constructor(from, pts) { this.P = [from, ...pts.map(XZ)]; this.L = [0]; for (let i = 1; i < this.P.length; i++) this.L.push(this.L[i - 1] + Math.hypot(this.P[i].x - this.P[i - 1].x, this.P[i].z - this.P[i - 1].z)); this.m = 0; this.dir = 0; this.total = this.L[this.L.length - 1]; this.face = pts[pts.length - 1][2]; }
  /* `on`: whether they want to be at its end; `now`: at once. Answers where they are, or null at the start of it */
  go(on, now, dt) {
    const was = this.m; this.m = now ? (on ? this.total : 0) : clamp(this.m + (on ? 1 : -1) * PACE * dt, 0, this.total); this.dir = now ? 0 : Math.sign(this.m - was); if (this.m <= 0) return null;
    let i = 1; while (i < this.L.length - 1 && this.L[i] < this.m) i++; const a = this.P[i - 1], b = this.P[i], t = (this.m - this.L[i - 1]) / Math.max(1e-6, this.L[i] - this.L[i - 1]), e = this.dir < 0 ? -1 : 1;
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, yaw: this.dir ? Math.atan2(-(b.x - a.x) * e, -(b.z - a.z) * e) : null, there: !this.dir };
  }
}
/* `now`: the clock has just been moved, and the sky's own reading of the hour is a frame behind */
export const wet = (now) => !!G.weather && (now ? weatherAt(S.w.day, G.sky.hour).rain : G.weather.now.rain) > 0.15;

/* Going round somebody. How far to step aside from the way, for whoever stands on it just ahead: each of two who meet goes
   to their own side. `o` carries the step (`ox`, `oz`) and walks at x, z toward ux, uz; at rest it comes back */
export function giveWay(o, x, z, y, ux, uz, dt, walks) {
  let side = 0; const p = G.player;
  if (walks) {
    const meet = (b, r0) => { const ex = b.pos.x - x, ez = b.pos.z - z; if (ex * ex + ez * ez > 5 || Math.abs(b.pos.y - y) > 1.5) return; const a = ex * ux + ez * uz, r = -ex * uz + ez * ux; if (a < -0.5 || a > 2.1 || Math.abs(r) > r0) return; side += (r > 0 ? r - r0 : r + r0) * smooth(2.1, 1.1, a); };
    for (const b of G.folk) if (b !== o && b.zone === 'vale' && !b.away && !(b.day && (b.day.q.hide || b.day.q.k > 0.3))) meet(b, 0.8);
    for (const b of G.town) if (b !== o && !b.inside) meet(b, 0.8);
    if (!p.dead && G.zone === 'vale') meet(p, 0.95); side = clamp(side, -1.1, 1.1);
  }
  const tx = -uz * side, tz = ux * side, ox = o.ox || 0, oz = o.oz || 0; let nx = damp(ox, tx, 5, dt), nz = damp(oz, tz, 5, dt); const e = Math.hypot(nx - ox, nz - oz), m = 1.3 * dt; if (e > m) { nx = ox + (nx - ox) * m / e; nz = oz + (nz - oz) * m / e; }
  if (Math.abs(nx) + Math.abs(nz) < 0.003) nx = nz = 0;
  /* never into a wall for it: only as far as there is room */
  if (nx || nz) { _q.set(x + nx, y, z + nz); Zones.vale.resolve(_q, 0.24, y, 1.6); const g = Zones.vale.groundAt(_q.x, _q.z, y + 0.4); if (Math.abs(g - y) < 0.6 && Math.hypot(_q.x - x, _q.z - z) < 1.4) { nx = _q.x - x; nz = _q.z - z; } else { nx = ox * 0.9; nz = oz * 0.9; } }
  o.ox = nx; o.oz = nz;
}

export class Day {
  constructor(f, rows, route) {
    this.f = f; this.id = f.id;
    const legs = (rows) => rows.map((d, k) => ({ at: d[0], to: d[1], does: d[2] || null, r: route(rows[(k + rows.length - 1) % rows.length][1], d[1], f.home) })).sort((a, b) => a.at - b.at); this.own = legs(rows); this.fair = FAIR.ten[f.id] ? legs(FAIR.ten[f.id]) : null;
    this.lag = 0; this.h = null; this.waited = 0; this.q = this.place(G.sky.hour); this.slip = DRY[f.id] ? new Slip(f.home, DRY[f.id]) : null;
    f.ox = f.oz = 0;
    /* what the hands of the poses ask for (world/ironhaven-roomfolk-poses.js) */
    const want = new Set(); for (const l of this.legs) for (const k of NEEDS[l.does === 'meal' ? 'eat' : l.does] || []) want.add(k);
    const R = rng('day:' + f.id), i = Object.keys(DAYS).indexOf(f.id);
    const c = this.c = { rig: f.rig, st: f.st, sc: f.scale, props: {}, ph: R() * 5, i, pair: 0, turn: i % 2 ? 1 : -1, dy: 0, T: 0.77, settled: 0, doing: null, mug: 0, tip: 0, spoon: 0 };
    for (const k of want) { c.props[k] = prop(k); f.rig.root.add(c.props[k]); }
    c.hands = (P, t) => (c.doing === 'meal' ? meal : POSES[c.doing] || POSES.none)(P, t, c);
    this.rest = { kind: 'sit', k: 0, h: 0, pose: null, feet: 0 };
  }
  /* their day, and market day's for those who have one (world/market.js; Session 3594) */
  get legs() { return this.fair && fair() ? this.fair : this.own; }
  /* where an hour puts them: the leg they are on, how far along it, and how far down on what they rest on (`k`) */
  place(hour) {
    hour = ((hour % 24) + 24) % 24; const L = this.legs; let k = L.length - 1; for (let j = 0; j < L.length; j++) if (L[j].at <= hour) k = j;
    const g = L[k], r = g.r, secs = ((hour - g.at + 24) % 24) * 100, up = r.off ? DOWN : 0, m = Math.max(0, secs - up) * PACE, post = g.to === 'post', out = { leg: g, there: false, post: false, hide: false, abed: false, k: 0, seat: null, yaw: r.yaw, x: 0, z: 0, m: 0, ux: 0, uz: 0 };
    const down = (s, q, e) => { const u = smooth(0, 1, e); out.x = q.x + (s.x - q.x) * u; out.z = q.z + (s.z - q.z) * u; out.k = e; out.seat = s; out.yaw = s.yaw; };
    if (r.total < 0.1) { const q = r.way[0]; out.x = q.x; out.z = q.z; out.there = true; out.post = post; return out; }   /* the same place, and another thing to do there */
    if (secs < up) { out.x = r.way[0].x; out.z = r.way[0].z; down(r.off, r.way[0], 1 - secs / up); return out; }
    if (m >= r.total) {
      const q = r.way[r.way.length - 1]; out.m = r.total; out.x = q.x; out.z = q.z; out.there = true; out.post = post; out.hide = !!r.hide; if (r.seat) { down(r.seat, q, Math.min(1, (m - r.total) / PACE / DOWN)); out.there = out.k >= 1; } out.abed = out.hide || (!!r.seat && r.seat.lie && out.k > 0.5); return out;
    }
    let i = 1; while (i < r.len.length - 1 && r.len[i] < m) i++; const a = r.way[i - 1], b = r.way[i], l = r.len[i] - r.len[i - 1], t = (m - r.len[i - 1]) / Math.max(1e-6, l);
    out.m = m; out.x = a.x + (b.x - a.x) * t; out.z = a.z + (b.z - a.z) * t; out.ux = (b.x - a.x) / (l || 1); out.uz = (b.z - a.z) / (l || 1); out.yaw = Math.atan2(-out.ux, -out.uz); out.hide = !!r.from && m < 0.6; return out;
  }
  now() { return this.place(G.sky.hour - this.lag / 100); }
  /* the floor under them. A way that climbs a stair is measured once along its length, a step up at a time */
  floor(q) {
    const r = q.leg.r, z = Zones.vale; if (!r.climb) { const a = q.seat ? (q.there || q.leg.r.seat === q.seat ? r.way[r.way.length - 1] : r.way[0]) : q; return z.groundAt(a.x, a.z, heightAt(a.x, a.z) + 1.2); }
    if (!r.ys && G.region !== 'vale') return 0;   /* measured on the vale's own land and no other's: asked at sea, once, it kept the sea's bed for good, and whoever slept upstairs was found under it (Session 3851) */
    if (!r.ys) {
      const ys = r.ys = [], up = r.climb < 0;
      const n = Math.ceil(r.total / 0.15); if (up) { const rev = r.way.slice().reverse(), len = r.len.map((l) => r.total - l).reverse(), y = track(rev, len, n, r.total); for (let j = n; j >= 0; j--) ys.push(y[j]); } else ys.push(...track(r.way, r.len, n, r.total));
    }
    return r.ys[clamp(Math.round(q.m / r.total * (r.ys.length - 1)), 0, r.ys.length - 1)];
  }
  /* A frame of the day. True: they are at their own place with nothing else to do, and are what they always were */
  step(dt) {
    const f = this.f, p = G.player, hour = G.sky.hour, d = Math.hypot(f.pos.x - p.pos.x, f.pos.z - p.pos.z), talking = Talk.id && Talk.npc === f;
    let dh = this.h === null ? 9 : hour - this.h; if (dh < -12) dh += 24; const fresh = dh < -0.0005 || dh > dt / 50 + 0.02; this.h = hour;
    if (fresh || d > 70 || G.zone !== 'vale') { this.lag = 0; if (fresh) { f.ox = f.oz = 0; this.waited = 0; } }
    const due = this.place(hour); let q = this.now();
    if (talking || this.wait) { if (!(q.there && due.leg === q.leg)) this.lag += dt; } else this.lag = Math.max(0, this.lag - dt * 0.25);
    if (this.slip && this.slip.m > 0 && !due.post) this.lag += dt * 1.25;   /* back out from under the roof first */
    if (q.there && due.there && q.leg === due.leg) this.lag = 0; q = this.now(); this.q = q; this.wait = false;
    if (Shutters.has(this.id) && G.zone === 'vale') Shutters.set(this.id, !q.post, fresh, dt);   /* the shop shut behind them, and opened when they are back */
    if (f.put) { if (fresh || !this.wasPut) { this.tidy(); f.pos.x = f.put.x; f.pos.z = f.put.z; f.yaw = f.home.yaw = f.put.yaw; this.wasPut = true; } return true; } this.wasPut = false;
    if (f.errand && f.errand.away) { if (!fresh) { this.last = null; return true; } f.errand.hide(); }   /* gone to the fire and coming back: seen through, whatever the weather (actors/hotiron.js; Session 4019) */
    /* the rain, at work: under the roof by them */
    const dry = this.slip && (q.post || this.slip.m > 0) ? this.slip.go(due.post && wet(fresh), fresh, dt) : null;
    if (q.post && !q.leg.does && !dry) {
      if (f.wander) { this.last = null; if (fresh) { f.pos.x = f.home.x; f.pos.z = f.home.z; f.goal = null; } return true; }
      const e = Math.hypot(f.pos.x - f.home.x, f.pos.z - f.home.z); if (fresh || e < 0.04 || e > 4) { if (e) { f.pos.x = f.home.x; f.pos.z = f.home.z; } if (fresh) f.yaw = f.home.yaw; f.ox = f.oz = 0; this.last = null; this.tidy(); return true; }
    }
    this.draw(q, dry, dt, d, talking, fresh); return false;
  }
  /* about to be off somewhere else: ten seconds or so */
  soon(h = 0.12) { const q = this.now(), k = this.legs.indexOf(q.leg), n = this.legs[(k + 1) % this.legs.length]; return q.post && ((n.at - G.sky.hour + 24) % 24) < h; }
  tidy() { if (this.c.doing) { this.c.doing = null; this.c.settled = 0; hold(this.c); } this.f.st.rest = null; }
  draw(q, dry, dt, d, talking, fresh) {
    const f = this.f, p = G.player, c = this.c, s = f.st, pos = f.pos, near = f.zone === G.zone && !q.hide && d < 130, wx = pos.x, wz = pos.z, on = q.seat && q.k > 0;
    if (this.last === undefined || fresh) this.last = null;
    /* one who was off their mark when the walk began (Finn at his running about, anyone pushed) starts it from where they stand */
    if (!fresh && !this.last && !on) { const far = f.wander || 2; f.ox = clamp(wx - q.x, -far, far); f.oz = clamp(wz - q.z, -far, far); } this.last = q;
    const gx = dry ? dry.x : q.x, gz = dry ? dry.z : q.z, walks = !q.there && !on && !dry && !talking;
    f.rig.root.visible = near; if (!near) { pos.x = q.x; pos.z = q.z; f.ox = f.oz = 0; f.yaw = q.yaw; if (q.hide) pos.y = this.floor(q); return; }
    const y = dry ? Zones.vale.groundAt(gx, gz, heightAt(gx, gz) + 1.2) : this.floor(q);
    if (on) { f.ox *= Math.exp(-6 * dt); f.oz *= Math.exp(-6 * dt); } else giveWay(f, gx, gz, y, q.ux, q.uz, dt, walks);
    /* you, square in their way: they wait for you a little, and then go round */
    if (walks && !p.dead) { const ex = p.pos.x - pos.x, ez = p.pos.z - pos.z, a = ex * q.ux + ez * q.uz; if (a > 0.1 && a < 1.2 && Math.abs(-ex * q.uz + ez * q.ux) < 0.55 && Math.abs(p.pos.y - y) < 1.5) { this.waited += dt; if (this.waited < 2.2) this.wait = true; } else this.waited = Math.max(0, this.waited - dt); }
    pos.x = gx + f.ox; pos.z = gz + f.oz; pos.y = fresh || Math.abs(pos.y - y) > 1.2 ? y : damp(pos.y, y, 14, dt);
    let vx = 0, vz = 0; if (!fresh && dt > 0 && !on) { vx = (pos.x - wx) / dt; vz = (pos.z - wz) / dt; const v = Math.hypot(vx, vz); if (v < 0.05 || v > 6) vx = vz = 0; }
    /* what they are at */
    const still = dry ? dry.there : q.there; let does = still && !dry ? q.leg.does : null, look = null, gesture = null, yaw = dry && dry.yaw !== null ? dry.yaw : dry ? (dry.there ? this.slip.face : q.yaw) : q.yaw;
    const abed = q.seat && q.seat.lie, room = q.seat ? 2.2 : 3.2;
    if (!abed && !p.dead && d < 5) look = p.headPos(_v);
    if (talking) { does = on ? 'talk' : null; if (!on) { gesture = 'talk'; yaw = f.yawTo(p); vx = vz = 0; } }
    else if (still && !on && d < room && does !== 'arms') yaw = f.yawTo(p);
    if (dry && still && f.id === 'oswin') gesture = 'pray';
    c.pair = 0; c.T = ((q.seat ? q.seat.T : q.leg.r.T) || 0.77) / c.sc; c.doing = on && q.k < 0.6 ? null : does; if (c.doing === 'arms') { c.doing = null; gesture = 'arms'; }
    if (c.doing === 'talk' && !talking && !this.company()) c.doing = 'drink'; if (c.doing === 'meal') c.T = 1.1;
    c.mug = c.tip = c.spoon = 0; c.settled = c.doing ? (fresh ? 1 : Math.min(1, c.settled + dt * 2.5)) : 0;
    let rest = null; if (on) { rest = this.rest; rest.k = q.k; rest.h = q.seat.h; rest.kind = abed ? 'lie' : 'sit'; rest.feet = abed ? 0.72 : 0; rest.pose = abed ? null : (P, A, e, h, hy) => { const r = REST.chair(P, A, e, h, hy); c.dy = r - 0.98; if (e > 0.35 && c.doing) c.hands(P, A.t); return r; }; } else c.dy = 0;
    if (c.doing && !on) gesture = c.hands;
    f.yaw = fresh ? yaw : dampAngle(f.yaw, yaw, talking ? 6 : still ? 4 : 8, dt); f.vel.x = f.vel.z = 0;
    /* a door they go through is held open for them (world/build.js) */
    if (!q.there || dry) for (const o of G.built.doors) if (o.y == null && Math.hypot(o.x - pos.x, o.z - pos.z) < 2.4) o.pass = 0.4;
    if (d < 0.8 && !p.dead && !abed && Math.abs(p.pos.y - pos.y) < 1.5) { const k = (0.8 - d) / (d || 1); p.pos.x += (p.pos.x - pos.x) * k; p.pos.z += (p.pos.z - pos.z) * k; }
    s.x = pos.x; s.y = pos.y; s.z = pos.z; s.yaw = f.yaw; s.vx = vx; s.vz = vz; s.vy = 0; s.mode = 'move'; s.u = 0; s.armed = false; s.block = false; s.action = null; s.gesture = gesture; s.look = look; s.rest = rest;
    if (fresh) for (let i = 0; i < 5; i++) f.anim.update(0.12, s); f.anim.update(dt, s); hold(c);
  }
  /* somebody within reach of a talk, at the same table */
  company() { for (const o of G.folk) if (o !== this.f && o.day && o.day.q.there && o.day.q.seat && !o.day.q.seat.lie && Math.hypot(o.pos.x - this.f.pos.x, o.pos.z - this.f.pos.z) < 2.6) return true; return false; }
  /* at their counter, and so selling */
  get selling() { return this.now().post; }
  /* where a mark points: them, or the door they are behind */
  where() { const q = this.now(); if (this.f.put) return this.f.put; if (q.abed) return this.door(q); if (q.post && G.zone === 'vale') return this.f.pos; return q; }
  door(q) { const r = q.leg.r, a = !r.up && r.door || r.way[Math.max(0, r.way.length - 1)]; SPOT.x = a.x; SPOT.z = a.z; return SPOT; }
}
/* the height of a way's floor along its length, each step taken from the last */
function track(way, len, n, total) {
  const out = []; let i = 1, y = heightAt(way[0].x, way[0].z) + 0.9; for (let j = 0; j <= n; j++) { const m = total * j / n; while (i < len.length - 1 && len[i] < m) i++; const a = way[i - 1], b = way[i], t = clamp((m - len[i - 1]) / Math.max(1e-6, len[i] - len[i - 1]), 0, 1), x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; y = Zones.vale.groundAt(x, z, y + 0.35); out.push(y); } return out;
}
/* a bowl in one hand and a spoon in the other, on their feet, by their work */
function meal(P, t, c) {
  const u = ((t + c.ph) / 4.8) % 1, k = smooth(0.3, 0.45, u) * (1 - smooth(0.6, 0.78, u)); P.rw = P.lw = 1; P.lh.set(-0.04, c.T - 0.03, -0.4); P.rh.set(0.1 - 0.025 * k, c.T + 0.1 + (1.5 - c.T - 0.1) * k, -0.4 + 0.17 * k); P.rd.set(-1, 0.2, -0.1); P.head = -0.24 + 0.16 * k; c.spoon = 1; c.doing = 'eat';
}

/* What the door of one who is abed says: where it is offered, and to how near. null: they are up, and one talks to them */
export function asleep(f) {
  const D = f.day; if (!D || f.put || f.away) return null; const q = D.q; if (!q.abed) return null;
  const r = q.leg.r, e = r.way[r.way.length - 1]; if (r.up) return [{ x: e.x, z: e.z, y: D.floor(q), r: 1.9 }];   /* a room in the inn, which anybody may walk about at night: at its own door on the landing, and nowhere downstairs (Session 3620) */
  const d = D.door(q), out = [{ x: d.x, z: d.z, y: Zones.vale.groundAt(d.x, d.z, heightAt(d.x, d.z) + 1.2), r: 2.6 }]; if (r.room) out.push({ x: e.x, z: e.z, y: D.floor(q), r: 2.4 }); return out;
}
export const abedLabel = (f) => f.name + ' is asleep';
export function knock(f) { G.emit('note', `${f.name} is asleep, and will be up in the morning. Rest somewhere to pass the night.`); say('deny'); }

/* the ten are given their days, their marks and their shops (actors/folk.js, `spawnFolk`) */
export function settle(route) {
  for (const f of G.folk) {
    const rows = DAYS[f.id]; if (!rows) continue; f.home.via = (POST[f.id] || []).map(XZ);
    if (!f.wander) { _q.set(f.home.x, 0, f.home.z); _q.y = Zones.vale.groundAt(_q.x, _q.z, heightAt(_q.x, _q.z) + 1.2); Zones.vale.resolve(_q, f.radius, _q.y, 1.7); if (Math.hypot(_q.x - f.home.x, _q.z - f.home.z) < 1) { f.home.x = _q.x; f.home.z = _q.z; } }   /* where they have always come to stand (Barnaby, half a metre back from his stall) */ f.day = new Day(f, rows, route); MARKS[f.id] = { get x() { return f.day.where().x; }, get z() { return f.day.where().z; }, name: FOLK[f.id].name };
  }
  G.selling = (id) => { const f = G.folk.find((o) => o.id === id); return !f || !f.day || f.day.selling; };
}
