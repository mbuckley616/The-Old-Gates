/* global THREE */
/* Ironhaven's townsfolk as they go about (Session 3566). One controller among `G.actors` steps them all.
   Where each is comes off the hour (`Citizen.at`: the leg of the day they are on, and how many metres along it), as it does for
   Hearthwick's seven, so nothing of them is saved. Two things are laid over that and die away: `late`, the metres they are behind
   for having waited, and `ox, oz`, how far they have stepped aside. Neither lasts, so the day is the same whoever watches.
   Three ways to be seen, by the distance from the eye: a body within `NEAR`, the far figure to `FAR` (`FarFolk`,
   ironhaven-folk-body.js, one instanced mesh for all), and beyond that nothing. A body is made the first time one is wanted, one a
   frame (all at once behind a fade), and the far figure stands for them until it is made and dressed (`People.ready`; Session 3778). Indoors is the only place anyone is put away: a door is a dark opening
   that they walk into, and they are gone behind it */
import { IRON as BAR, Irons, atFire, onTop } from '../actors/hotiron.js'; import { ANVIL } from '../actors/hammering.js';   /* a street smith's iron (Session 4019) */
import { G, say } from '../game/ctx.js';
import { heldItem } from '../actors/rig.js';
import { HumanAnim, folded } from '../actors/anim.js'; import { bare, filled } from '../actors/emptyhand.js';
import { heightAt } from './land.js';
import { angDelta, clamp, damp, dampAngle, rng, sat, smooth, TAU } from '../core/util.js';
import { Patrol } from './patrol.js';
import { Guards } from './ironhaven-guards.js';
import { WAYS, PLACES, PEOPLE, DECKS } from './ironhaven-folk-plan.js';
import { netSteps, route, along, ease } from './ironhaven-folk-ways.js';
import { dressed, FarFolk, inks, lookOf, newLook, thing } from './ironhaven-folk-body.js';
import { People, peopleOn } from '../actors/people.js';

export const CROWD = { near: 50, keep: 55, make: 85, far: 300, most: [14, 28, 48], pace: 1.25, slow: 0.85, r: 0.27, start: 7, land: 6, flee: 24, safe: 34, run: 2.4, heard: 13 };
const HOUR = 100;   /* seconds to an hour of the game's day (render/sky.js) */
const _v = new THREE.Vector3(), _d = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), _o = {}, _q = { x: 0, z: 0 }, _w = {}, _s = { x: 0, z: 0 };
const faceTo = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));

/* ---------------- what the hands do ----------------
   In the body's own frame (actors/anim.js): `P.rh`, `P.lh` where a hand is, `P.rw`, `P.lw` how much it is asked for */
export const POSE = {
  talk(P, t, c) { const on = Math.sin(G.t * 0.4 + c.pair) * c.turn > -0.25; if (!on) { if (c.i % 3) POSE.arms(P, t); else P.head = -0.06; return; } const k = Math.sin(t * 2.1) * 0.5 + 0.5, k2 = Math.sin(t * 1.3 + 1) * 0.5 + 0.5; P.rw = 0.8; P.rh.set(0.3 - k2 * 0.06, 1.02 + k * 0.14, -0.3 - k * 0.05); P.rd.set(0, 0.3, -1); bare(P, [-0.72, 0.5, -0.4], null, 0.28); P.twist = Math.sin(t * 0.7) * 0.06; },
  arms(P) { folded(P); },
  look(P, t) { const k = smooth(0.35, 0.9, Math.sin(t * 0.45)); P.rw = k; P.rh.set(0.2, 1.02, -0.2 - 0.26 * k); P.rd.set(0, -0.1, -1); bare(P, [-0.25, -1, 0], null, 0.3); P.lean = 0.06 + 0.12 * k; P.head = -0.22; },
  hang(P, t) { const k = 0.5 - 0.5 * Math.cos(t * 0.7); P.rw = P.lw = 1; const y = 1.0 + 0.62 * k; P.rh.set(0.26, y, -0.34); P.lh.set(-0.26, y, -0.34); P.rd.set(0, 0.3, -1); P.lean = 0.22 * (1 - k); P.head = -0.25 + 0.4 * k; },
  /* a box taken up off the ground, turned with, and set down */
  lift(P, t, c) {
    const u = (t * 0.16) % 1, down = 1 - smooth(0.08, 0.26, u) + smooth(0.72, 0.9, u), tw = (smooth(0.3, 0.45, u) - smooth(0.93, 1, u)) * 0.5; P.rw = P.lw = 1; const y = 1.02 - 0.62 * down, z = -0.36 - 0.1 * down;
    P.rh.set(0.25, y, z); P.lh.set(-0.25, y, z); P.rd.set(0, 0, -1); P.crouch = 0.75 * down; P.lean = 0.12 + 0.42 * down; P.twist = tw; P.head = -0.3 * down;
    if (c.box) { const a = tw * 0.8; c.box.position.set(-Math.sin(a) * 0.42, y - 0.02, -Math.cos(a) * 0.46 - 0.06 * down); c.box.rotation.y = a; }
  },
  sweep(P, t) { const k = Math.sin(t * 2.2); P.rw = P.lw = 1; P.rh.set(0.12 + 0.07 * k, 1.24, -0.22); P.lh.set(-0.09 + 0.2 * k, 0.95, -0.4); P.rd.set(-0.6, -0.5, -0.6); P.lean = 0.17; P.twist = 0.16 * k; P.head = -0.3; },
  read(P, t, c) { P.rw = P.lw = 1; P.rh.set(0.12, 1.24, -0.33); P.lh.set(-0.12, 1.24, -0.33); P.rd.set(-1, 0.3, 0); P.head = -0.34 + Math.sin(t * 0.23 + c.i) * 0.04; P.lean = 0.06; },
  start(P) { P.rw = P.lw = 1; P.rh.set(0.2, 1.3, -0.34); P.lh.set(-0.2, 1.26, -0.32); P.rd.set(0, 1, -0.2); bare(P, [0.1, -0.2, -1], [-0.1, -0.2, -1], 0.15); P.lean = -0.12; P.crouch = 0.12; },
};
/* and what they carry, laid over it: the hand that holds, and where the thing hangs */
export const CARRY = {
  basket: { at: [0.33, 0.67, -0.13], set: [0.5, 0, -0.12], hand(P) { P.rw = 1; P.rh.set(0.16, 1.08, -0.29); P.rd.set(-0.6, 0.1, -0.8); } },
  sack: { at: [0.17, 1.27, 0.25], rot: [0.12, 0, 0.12], set: [0.55, 0.29, -0.1], hand(P) { P.rw = 1; P.rh.set(0.19, 1.46, -0.12); P.rd.set(0, 0.5, 0.85); P.lean += 0.12; } },
  yoke: { at: [0, 1.5, 0.075], hand(P) { P.rw = P.lw = 1; P.rh.set(0.5, 1.13, -0.04); P.lh.set(-0.5, 1.13, -0.04); P.rd.set(0, 1, -0.2); P.lean += 0.06; } },
  book: { at: [-0.2, 1.1, -0.12], rot: [0.25, 0.5, 0], hand(P) { P.lw = 1; P.lh.set(-0.17, 1.03, -0.21); } },
  stick: { at: [0.31, 0, -0.26], hand(P) { P.rw = 1; P.rh.set(0.31, 0.9, -0.24); P.rd.set(0, 0, -1); P.lean += 0.07; } },
  lantern: { at: [-0.31, 1.0, -0.3], hand(P) { P.lw = 1; P.lh.set(-0.31, 1.03, -0.27); } },
};
export const BUSY = new Set(['scrub', 'hoe', 'hammer', 'hang', 'lift', 'sit', 'pray', 'sweep', 'read']), PAIRED = new Set(['talk']);   /* PAIRED: what takes two; one left alone at it folds their arms */

/* what is in the hands only while they are at it, drawn from where the hands have come to */
export const PROPS = { sweep: 'broom', read: 'book' };
/* how a body sits on a seat of its own height, on its knees, and on an edge with nothing under the feet (the Coast's, and everybody's since Session 3768) */
export const SEATED = {
  /* on the top step of a flight, the feet on the next one down */
  step(P, A, e, h, hy) { A.f0.set(0.12, h - 0.095, -0.5); A.f1.set(-0.11, h - 0.095, -0.47); P.lean = 0.12 * e; P.crouch = 0; return hy + (h + 0.115 - hy) * e; },
  chair(P, A, e, h, hy) { A.f0.set(0.11, 0.085, -0.4); A.f1.set(-0.12, 0.085, -0.36); P.lean = 0.05 * e; P.crouch = 0; return hy + (h + 0.115 - hy) * e; },
  kneel(P, A, e, h, hy) { A.f0.set(0.1, 0.1, 0.36); A.f1.set(-0.1, 0.1, 0.36); P.lean = 0.2 * e; P.crouch = 0; return hy + (0.52 - hy) * e; },
  edge(P, A, e, h, hy) { A.f0.set(0.1, h - 0.31, -0.34); A.f1.set(-0.11, h - 0.35, -0.31); P.lean = 0.06 * e; P.crouch = 0; return hy + (h + 0.06 - hy) * e; },
};

/* Whose crowd it is (Session 3736): Ironhaven's, unless another region's piece hands over a plan of its own with the same fields
   (world/coast-folk-crowd.js). `pre` begins every id and seeds every roll; `rounds`, the walking guards they give way to */
export const IRON = { pre: 'iron', where: 'ironhaven', name: 'ironhaven:folk', WAYS, PLACES, PEOPLE, DECKS, rounds: 'iron-way', guards: true, doors: (T, B) => T.findDoors({ l: B.lowtown.district, k: B.kingsway.district, h: B.hammers.district, g: B.garrison.districts[0], c: B.garrison.districts[1] }) };

/* how many are whole and how many wear the middle body, at Low, Medium and High, and how far off each reaches (`finery`) */
const FINE = [[1, 4], [3, 7], [5, 14]], WHOLE = 14.5, MID = 34;

class Citizen {
  constructor(i, [home, look, day, more = {}], pre) {
    this.i = i; this.id = pre + ':' + i; this.home = home; this.name = look; this.o = more; this.day = day; this.R = rng(pre + ':walk:' + i);
    this.look = lookOf(this.id, look); this.ink = inks(this.look); this.pace = (more.old ? CROWD.slow : CROWD.pace * (0.94 + this.R() * 0.12)) * (more.child ? 0.98 : 1) * (more.quick || 1); this.side = 0.35 + this.R() * 0.5; if (more.dwell !== undefined) this.side = more.side ?? 0.12 + (this.side - 0.35) * 1.46;   /* (the added ones use the whole of a street's width) */
    this.pos = new THREE.Vector3(); this.yaw = 0; this.late = 0; this.ox = 0; this.oz = 0; this.gone = 0; this.phase = this.R() * TAU; this.stride = 0; this.fresh = true; this.near = false; this.there = false; this.hide = true; this.scared = 0; this.calm = 0; this.nod = 0; this.pair = 0; this.turn = i % 2 ? 1 : -1; this.vx = 0; this.vz = 0;
    this.st = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0, armed: false, block: false, action: null, gesture: null, look: null, rest: null, fall: 0 };
  }
}

export class Townsfolk {
  /* `steps`: not yet made as this returns; whoever asked draws `making` to its end, a piece at a time, before it is used (coast-folk.js; Session 3873) */
  constructor(B, zone, plan = IRON, steps = false) { const w = this.raise(B, zone, plan); if (steps) this.making = w; else for (const _ of w); }
  *raise(B, zone, plan) {
    this.plan = plan; this.zone = zone; this.id = plan.pre + ':folk'; this.team = 'folk'; this.act = null; this.dead = true;   /* one of `G.actors`, and nothing to fight, to lock on to or to push */
    this.pos = new THREE.Vector3(0, -999, 0); this.on = true; this.hour = -1; this.t = 0; this.frame = 0; this.shown = 0; this.bodies = 0;
    let D = plan.doors(this, B); if (typeof D.next === 'function') D = yield* D; this.doors = D; const { WAYS, PLACES, PEOPLE } = plan;   /* (a plan may add to itself once it has seen the doors) */
    this.people = PEOPLE.map((row, i) => new Citizen(i, row, plan.pre)); for (const c of this.people) if (c.o.with) c.lead = this.people.find((q) => q !== c && (q.o.tag || q.home) === c.o.with);
    this.at = {}; const outer = {};
    for (const c of this.people) { const d = this.doors[c.home]; if (!d) throw new Error('no house ' + c.home); this.at['home:' + c.home] = d; }
    for (const c of this.people) for (const [, to] of c.day) if (to !== 'home') { if (!PLACES[to]) throw new Error('no place ' + to); this.at[to] = { id: to, ...PLACES[to] }; }
    yield; this.clear(); yield;
    for (const id in this.at) { const a = this.at[id], v = a.via; a.id = id; if (a.to) a.yaw = faceTo(a.x, a.z, a.to[0], a.to[1]); outer[id] = v && v.length ? v[v.length - 1] : [a.x, a.z]; if (a.on) outer[id] = [...outer[id].slice(0, 2), a.on]; }
    this.net = yield* netSteps(WAYS, outer); yield;
    for (const c of this.people) { const D = c.day; c.legs = D.map((d, k) => ({ due: d[0], at: d[0], from: this.key(c, D[(k + D.length - 1) % D.length][1]), to: this.key(c, d[1]), does: d[2] || null, r: null })); }
    /* (each way is found once and kept: found here, a few people at a time, `times` only adds them up) */
    let n = 0; for (const c of this.people) { if (!(++n & 7)) yield; for (const g of c.legs) this.way(c, g); }
    yield; this.times(); yield; yield* this.spread(); yield;
    this.root = new THREE.Group(); this.root.name = plan.name; G.scene.add(this.root); this.far = new FarFolk(this.people.length + 4); this.root.add(this.far.mesh);
    this.ajar = Array.from({ length: 6 }, () => this.makeAjar()); this.lamp = null;
  }
  /* Nobody stands in a thing (Session 3797). A place is a pair of numbers, and what is built round it is moved by others: a place found inside
     something solid is moved out of it by up to half a metre as the crowd is made. `stuck` is who is left in one, asked for by the
     suites; `node tools/inside.mjs` looks at everybody, every quarter of an hour, against what is drawn as well */
  clear() { for (const id in this.at) { const a = this.at[id]; if (a.hide || a.seat || a.kneel || a.edge !== undefined || a.y !== undefined) continue; const v = this.out(a); if (v && v.d < 0.5) { if (a.yaw === undefined && !a.to) a.yaw = 0; a.x = v.x; a.z = v.z; } } }
  out(a) { const y = this.stand(a.x, a.z, a), v = { x: a.x, z: a.z }; this.zone.resolve(v, 0.2, y + (a.seat || 0), 1.5); v.d = Math.hypot(v.x - a.x, v.z - a.z); return v.d > 0.02 ? v : null; }
  stuck() { const L = []; for (const id in this.at) { const a = this.at[id]; if (a.hide || a.raft) continue; const v = this.out(a); if (v && v.d > 0.06) L.push(id + ' ' + a.x.toFixed(1) + ',' + a.z.toFixed(1) + ' by ' + v.d.toFixed(2)); } return L; }
  /* a day's hours are when they are looked for at each place, so they leave as long before it as the walk takes; and nobody leaves
     a place before they have been at it a while */
  times() {
    for (const c of this.people) { const L = c.legs; let was = -9; for (const g of L) { const t = this.way(c, g).total / c.pace / HOUR; g.at = Math.max(g.due - t, was); was = g.at + t + (c.o.dwell ?? 0.35); } if (L.length) c.over = was - (c.o.dwell ?? 0.35) - 24 - L[0].at; }
  }
  /* two whose hours put them on one spot at once: the later of them stands a step to the side of it */
  *spread() {
    const by = {}; for (const c of this.people) c.legs.forEach((g, k) => { if (!this.at[g.to].hide) (by[g.to] || (by[g.to] = [])).push({ c, g, k, a: g.at + g.r.total / c.pace / HOUR, b: c.legs[(k + 1) % c.legs.length].at }); });
    const shut = (x, z, own) => { for (const id in this.at) { const q = this.at[id]; if (id !== own && !q.hide && Math.hypot(q.x - x, q.z - z) < 0.7) return true; } const v = { x, z }; this.zone.resolve(v, CROWD.r, this.stand(x, z, this.at[own]), 1.6); return Math.hypot(v.x - x, v.z - z) > 0.05; };
    let n = 0; for (const id in by) { if (!(++n & 31)) yield; const L = by[id].sort((a, b) => a.a - b.a); L.forEach((q, i) => {
      const A = this.at[id]; if (!L.some((o, j) => j < i && o.b > q.a - 0.05 && !(o.c === q.c && A.seat !== undefined))) return;   /* (whoever keeps their own seat from one thing to the next is not in their own way: they were sat down again on the air beside it; Session 4063) */
      const y = A.yaw || 0, n = id + '+' + q.c.i;
      for (const o of this.plan.aside || (q.c.o.dwell !== undefined ? [1.55, -1.55, 3, -3] : [0.85, -0.85, 1.7, -1.7])) { const x = A.x + Math.cos(y) * o, z = A.z - Math.sin(y) * o; if (shut(x, z, id)) continue; this.at[n] = { ...A, id: n, x, z }; this.net.at[n] = this.net.at[id]; q.g.to = n; q.g.r = null; const next = q.c.legs[(q.k + 1) % q.c.legs.length]; next.from = n; next.r = null; break; }
    }); }
  }
  key(c, to) { return to === 'home' ? 'home:' + c.home : to; }
  way(c, g) { return g.r || (g.r = route(this.net, this.at[g.from], this.at[g.to], c.side)); }

  /* every house's door as a place to go in at: the middle of its doorway, the step before it, and what its leaf is painted */
  findDoors(D) {
    const out = {};
    for (const k in D) { if (!D[k] || !D[k].houses) continue; D[k].houses.forEach((h, i) => { if (h.stoop) out[k + i] = this.doorOf(h); }); }
    return out;
  }
  doorOf(h) {
      const f = (lx, lz) => [h.x + lx * h.cs + lz * h.sn, h.z - lx * h.sn + lz * h.cs], s = h.stoop, a = f(s.x, h.zf - 0.95), b = f(s.x, h.zf), c = f(s.x, s.z1 + 0.55), m = f(s.x, h.zf - 0.17);
      return { x: a[0], z: a[1], y: h.F, hide: true, via: [b, c], yaw: h.yaw, leaf: { x: m[0], z: m[1], y: h.F, yaw: h.yaw, w: h.dw, h: h.dh - (h.pale ? 0.5 : 0), paint: h.cPaint } };
  }
  makeAjar() {
    const g = new THREE.Group(), dark = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0x040302, side: THREE.DoubleSide, fog: false })), leaf = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0), new THREE.MeshLambertMaterial({ color: 0x4a3a2a, side: THREE.DoubleSide }));
    leaf.position.z = 0.012; g.add(dark, leaf); g.visible = false; this.root.add(g); return { g, dark, leaf, d: null, k: 0, want: 0 };
  }
  /* a door that somebody near is going in or out of, standing open. The leaf is seen turning away from the street */
  openDoor(d, k) { let a = this.ajar.find((q) => q.d === d) || this.ajar.find((q) => !q.d); if (!a) return; if (a.d !== d) { a.d = d; a.k = 0; a.g.position.set(d.x, d.y, d.z); a.g.rotation.y = d.yaw; a.dark.scale.set(d.w, d.h, 1); a.leaf.position.x = -d.w / 2; if (d.paint) a.leaf.material.color.setRGB(d.paint[0], d.paint[1], d.paint[2]); } a.want = Math.max(a.want, k); }

  /* where the hour puts one: out into `_o` */
  place(c, hour) {
    const L = c.legs; if (!L.length) return null; let k = L.length - 1; for (let j = 0; j < L.length; j++) if (L[j].at <= hour) k = j;
    const g = L[k], r = this.way(c, g), m = ((hour - g.at + 24) % 24) * HOUR * c.pace - c.late, q = _o;
    q.k = k; q.raw = m; if (c.feet) { const f = c.feet, l = L[f.k]; return this.stood(q, l, this.way(c, l), f.m, f.back); }
    return this.stood(q, g, r, m, false);
  }
  stood(q, g, r, m, back) {
    const A = this.at[g.from], B = this.at[g.to]; q.leg = g; q.r = r; q.m = Math.max(0, m); q.A = A; q.B = B; q.there = m >= r.total; along(r, m, q); if (back) { q.dx = -q.dx; q.dz = -q.dz; } q.hide = (B.hide && m > r.total - 0.12) || (A.hide && m < 0.12) || r.lost; q.left = r.total - m; return q;
  }

  /* A fight near them: they make off along the way they were on, whichever way along it leads away, on their own `feet` and not the
     hour's, as far as `safe`, and in at a door if they come to one. When it is over, or far enough off, they go back to their day at
     a quick walk: on to where they were going, and through each place they should have been at since, until the hour has them again */
  alarm(dt) {
    const F = G.foes.filter((f) => !f.dead && !f.gone && f.ai === 'fight' && f.zone === this.plan.where && f.team !== 'crown'); this.fights = F;
    for (const c of this.people) {
      if (c.lead || c.stay || c.pos.y === 0) continue; let near = null, nd = c.feet && c.feet.away ? CROWD.safe : CROWD.flee;
      if (!c.hide) for (const f of F) { const d = Math.hypot(f.pos.x - c.pos.x, f.pos.z - c.pos.z); if (d < nd) { nd = d; near = f; } }
      if (!near && !c.feet) continue; const L = c.legs, n = L.length;
      if (!c.feet) { const q = this.place(c, G.sky.hour); c.feet = { k: q.k, m: Math.min(q.m, q.r.total), back: false, away: true, t: 0 }; }
      const f = c.feet; let r = this.way(c, L[f.k]);
      if (near) {
        f.away = true; f.t -= dt;
        if (f.t <= 0) { f.t = 1.2; const far = (m) => { along(r, m, _w); return Math.hypot(_w.x - near.pos.x, _w.z - near.pos.z) - (m <= 0 || m >= r.total ? 2 : 0); }, a = far(f.m + 7), b = far(f.m - 7); f.back = Math.abs(a - b) < 1.5 && f.sure ? f.back : b > a; f.sure = true; }
        f.m += (f.back ? -1 : 1) * CROWD.run * (c.o.old ? 0.7 : 1) * dt;
        if (f.back && f.m <= 0) { if (this.at[L[f.k].from].hide) f.m = 0; else { f.k = (f.k + n - 1) % n; f.m = this.way(c, L[f.k]).total; f.t = 0; } }
        else if (!f.back && f.m >= r.total) { if (this.at[L[f.k].to].hide) f.m = r.total; else { f.k = (f.k + 1) % n; f.m = 0; f.t = 0; } }
        continue;
      }
      f.sure = false; if (f.away) { f.away = false; f.rest = 3 + (c.i % 5); } if ((f.rest -= dt) > 0) continue;   /* they stand a while and look, before they go on */
      f.back = false; const go = c.pace * 1.3 * dt, q = (c.feet = null, this.place(c, G.sky.hour)), k = q.k, m = Math.min(q.m, q.r.total); c.feet = f; r = this.way(c, L[f.k]);
      if (k === f.k) { if (Math.abs(m - f.m) <= go) { c.feet = null; continue; } f.m += Math.sign(m - f.m) * go; f.back = m < f.m; }
      else { f.m += go; if (f.m >= r.total) { f.k = (f.k + 1) % n; f.m = 0; } }
    }
  }

  update(dt) {
    const on = this.on && G.zone === this.plan.where && G.region === this.plan.where; this.root.visible = on;
    if (!on) { if (this.lamp) this.lamp.y = -999; for (const c of this.people) this.stow(c); this.hour = -1; this.outside(); return; }
    const hour = G.sky.hour, dh = this.hour < 0 ? 9 : Math.abs(((hour - this.hour + 36) % 24) - 12), jump = dh > 0.05; this.hour = hour; this.frame++; this.t += dt;
    const p = G.player, eye = G.cam && G.cam.cut ? G.cam.cut.pos : p.pos, P = this.people, zone = this.zone, night = G.sky.night || 0; this.lit = 0;
    this.watch(dt, p); if (jump) for (const c of P) c.feet = null; else this.alarm(dt);
    this.others = G.actors.filter((a) => a !== this && a !== p && !a.dead && a.pos && a.zone === this.plan.where && a.rig && a.rig.root && a.rig.root.visible && Math.hypot(a.pos.x - p.pos.x, a.pos.z - p.pos.z) < 60);
    this.soldiers();
    /* where each is */
    for (const c of P) {
      /* one indoors well away, or out and further off than anybody is drawn, is asked where they are eight times a second and not sixty: most of a city is one or the other (Session 3778) */
      c.idle = !jump && !c.feet && (this.frame + c.i) % 8 !== 0 && (c.hide ? c.d > 90 : !c.fresh && c.d > CROWD.far + 10); if (c.idle) continue;
      const w = c.lead, q = this.place(w || c, hour); if (!q || (w && w.hide)) { c.hide = true; c.near = false; continue; }
      if (jump) { c.late = 0; c.ox = c.oz = 0; c.fresh = true; }
      const bx = c.gx, bz = c.gz; let x = q.x, z = q.z;
      /* one who goes with another: a stride behind and at their side, beside them where they stand, and drawn in to them at a door */
      if (w) { const s = 0.62 * Math.min(sat((q.left - 0.6) / 2.5), sat((q.m - 0.6) / 2.5)); let ex, ez; if (q.there && !q.B.hide) { const y = q.B.yaw || 0; ex = -Math.cos(y) * 0.72; ez = Math.sin(y) * 0.72; } else { ex = q.dz * s - q.dx * 0.3; ez = -q.dx * s - q.dz * 0.3; } const k = c.fresh ? 1 : 1 - Math.exp(-3 * dt); c.ex = (c.ex || 0) + (ex - (c.ex || 0)) * k; c.ez = (c.ez || 0) + (ez - (c.ez || 0)) * k; x += c.ex; z += c.ez; }
      c.gx = x; c.gz = z; c.hide = q.hide; c.there = q.there; c.does = q.there ? q.leg.does : null; c.spot = q.there ? q.B : null; c.dx = q.dx; c.dz = q.dz; c.left = q.left; c.m = q.m; c.leg = q.leg;
      if (c.fresh || c.hide) { c.vx = c.vz = 0; } else if (dt > 0) { c.vx = (x - bx) / dt; c.vz = (z - bz) / dt; }
      const v = Math.hypot(c.vx, c.vz); c.v = v; c.phase = (c.phase + v * dt * TAU / 1.5) % TAU; c.stride = damp(c.stride, v > 0.2 ? 1 : 0, 8, dt);
      c.d = Math.hypot(x - eye.x, z - eye.z);
      /* a door near the eye opens for them */
      if (c.d < 70 && !w) { const a = q.A.leaf && q.m < 3.2 && q.m > 0.01 ? q.A.leaf : q.B.leaf && q.left < 3.6 && q.left > -0.7 ? q.B.leaf : null; if (a) this.openDoor(a, 1); }
      if (c.late > 0 && !c.wait) c.late = Math.max(0, c.late - dt * 0.16);
    }
    this.mind(dt, p);
    /* a way is eased round what stands in it the first time it is wanted, the nearest first, a piece of one a frame */
    let want = null; for (const c of P) if (!c.hide && !c.lead) { const r = c.leg.r; if (!r.eased && (!want || c.d < want.d)) want = c; }
    if (want) { const g = want.leg, A = this.at[g.from]; const r = g.r, y = r.easing ? 0 : this.stand(r.way[0][0], r.way[0][1], A); for (let k = 0; k < 5; k++) { along(r, r.easing ? r.easing.m : 0, _w); if (this.lend(_w.x, _w.z, () => ease(r, zone, y, 0.3, 12))) break; } }
    /* what they are seen as */
    const most = (this.plan.most || CROWD.most)[G.quality ?? 2], row = P.filter((c) => !c.hide && c.d < CROWD.make).sort((a, b) => a.d - b.d); let made = 0, n = 0; const dark = People.dark();
    for (const c of P) c.want = false;
    for (const c of row) { if (n >= most) break; if (!c.rig && ((!made && !People.laid) || dark)) { this.make(c); made = 1; People.took(); } if (!c.rig) continue; const ready = c.near || People.ready(c.rig, c.d); if (c.d < (c.near ? CROWD.keep : CROWD.near)) { c.want = ready; n++; } }
    this.far.begin(); let shown = 0; const newOn = this.farNew = peopleOn();   /* (the far figure agrees with the near body it becomes) */
    for (const c of P) {
      if (c.hide) { this.stow(c); c.fresh = true; continue; } if (c.idle) { shown++; continue; }
      const x = c.gx + c.ox, z = c.gz + c.oz;
      if (c.fresh) { c.y = this.footing(c, x, z, null); c.ty = c.y; c.yaw = this.heading(c, x, z); }
      else if ((this.frame + c.i) % (c.d < 14 ? 1 : c.want ? 3 : 8) === 0) c.ty = this.lend(x, z, () => this.footing(c, x, z, c.y));
      c.y = c.fresh ? c.ty : damp(c.y, c.ty, 12, dt); c.pos.set(x, c.y, z);
      c.yaw = c.fresh ? c.yaw : dampAngle(c.yaw, this.heading(c, x, z), c.there ? 3 : 7, dt); c.fresh = false; shown++;
      if (c.o.lantern && night > 0.05) this.carryLamp(c);
      if (c.want) this.lend(x, z, () => this.slow(c, dt, p, night)); else { this.stow(c); if (c.d < CROWD.far) { const h = this.seat(c); this.far.put(x, c.y + (h || 0), z, c.yaw, c.phase, c.stride, newOn ? c.inkNew || (c.inkNew = inks(c.look, newLook(c.id, c.look))) : c.ink, h !== null); } }
    }
    this.far.end(); this.shown = shown; this.bodies = n; if (this.lamp && !this.lit) this.lamp.y = -999;
    for (const a of this.ajar) { if (!a.d) continue; a.k = damp(a.k, a.want, a.want > a.k ? 5 : 3.5, dt); if (!a.want && a.k < 0.02) { a.d = null; a.g.visible = false; continue; } a.g.visible = true; const t = a.k * 1.35; a.leaf.scale.set(a.d.w * Math.max(0.04, Math.cos(t)), a.d.h, 1); a.leaf.material.color.multiplyScalar(1); a.want = 0; }
  }
  /* (A zone was lent the floors about one place while something was asked of it there, when `groundAt` looked through every floor of the
     city. It has known its floors by their squares since Session 3580, and finding the ones to lend was by then the dearer: Session 3778) */
  lend(x, z, fn) { return fn(); }
  /* the floor under a place, for one who has not walked to it: a doorway's own, a deck's, or the land's and what lies just over it */
  stand(x, z, A) { if (A && A.y !== undefined) return A.y; for (const d of this.plan.DECKS) if (x > d[0] && x < d[1] && z > d[2] && z < d[3]) return this.zone.groundAt(x, z, d[4]);
    const y = this.zone.groundAt(x, z, heightAt(x, z) + 1.4), v = _s; v.x = x; v.z = z; this.zone.resolve(v, 0.2, y, 1.5); if (Math.hypot(v.x - x, v.z - z) < 0.2) return y;
    /* (inside something: a flight of steps stands higher over its land than that. The next floor up, if one can be stood on) */
    for (const up of [1.4, 2.2, 3.2, 4.4, 5.6]) { const q = this.zone.groundAt(x, z, y + up); if (q <= y + 0.8) continue; v.x = x; v.z = z; this.zone.resolve(v, 0.2, q, 1.5); if (Math.hypot(v.x - x, v.z - z) < 0.2) return q; } return y; }
  footing(c, x, z, y) { const g = c.leg, A = g && this.at[g.from], B = g && this.at[g.to], sill = c.lead ? null : A && A.y !== undefined && c.m < 1.15 ? A.y : B && B.y !== undefined && c.left < 1.15 ? B.y : null; if (sill !== null) return sill; if (y !== null) return this.zone.groundAt(x, z, y); return this.stand(x, z, c.m < 1.2 ? A : c.left < 1.2 ? B : null); }
  heading(c) { if (c.feet && !c.feet.away && c.feet.rest > 0 && this.fights.length) return faceTo(c.gx, c.gz, this.fights[0].pos.x, this.fights[0].pos.z); if (c.scared > 0 && c.from) return faceTo(c.gx, c.gz, c.from[0], c.from[1]); if (c.there) return (c.spot.yaw || 0) + (c.does === 'hammer' && Irons.turned(c) ? Math.PI : 0); if (c.wait && c.v < 0.05) return faceTo(c.gx, c.gz, G.player.pos.x, G.player.pos.z); return Math.atan2(-c.dx - c.sx * 0.5, -c.dz - c.sz * 0.5); }

  /* the Crown's men, as the crowd sees them when it gives way: those who walk (world/patrol.js) and those who stand (world/ironhaven-guards.js) */
  soldiers() {
    const S = this.crown || (this.crown = []), eye = G.player.pos; let n = 0;
    const add = (x, z, vx, vz) => { if (Math.abs(x - eye.x) > 70 || Math.abs(z - eye.z) > 70) return; const o = S[n] || (S[n] = {}); n++; o.x = x; o.z = z; o.vx = vx; o.vz = vz; };
    for (const id in Patrol.pairs) if (id.startsWith(this.plan.rounds)) for (const w of Patrol.pairs[id]) if (w.out && !w.away && w.seen) add(w.x, w.z, w.dx * w.sp, w.dz * w.sp);
    if (this.plan.guards) for (const m of Guards.men) if (m.on && !m.away) add(m.x, m.z, 0, 0); this.crownN = n;
  }
  /* a weapon drawn beside them, or a leap landing: those near start and step back from it, once, and are not troubled again
     until it has been put away a while */
  watch(dt, p) {
    const drawn = p.armed && !this.armed, landed = this.leapt && !p.leaping && p.grounded; this.armed = p.armed; if (p.leaping) this.leapt = true; else if (p.grounded || landed) this.leapt = false;
    const m = G.ride && G.ride.phase === 'on' && G.ride.mount && G.ride.mount.v > 2.6 ? G.ride.mount : null;
    for (const c of this.people) {
      if (c.scared > 0) c.scared -= dt; if (c.calm > 0 && !p.armed) c.calm -= dt;
      /* a horse coming at a run: whoever is on its line jumps to their own side of it (Session 3645) */
      if (m && !c.hide && !(c.scared > 0.4)) { const ex = c.gx - m.pos.x, ez = c.gz - m.pos.z, a = ex * m.fx + ez * m.fz, s = ez * m.fx - ex * m.fz; if (a > 0.5 && a < 1.4 + m.v * 1.1 && Math.abs(s) < 1.5) { const w = Math.min(1.2, 1.8 - Math.abs(s)) * (s < 0 ? -1 : 1); c.scared = 1.1 + c.R() * 0.4; c.from = [m.pos.x, m.pos.z]; c.bx = -m.fz * w; c.bz = m.fx * w; } }
      if (c.hide || !(drawn || landed)) continue;
      const d = Math.hypot(c.pos.x - p.pos.x, c.pos.z - p.pos.z); if (d > (landed ? CROWD.land : CROWD.start) || (drawn && !landed && c.calm > 0)) continue;
      c.scared = 1.5 + c.R() * 0.5; c.calm = 8; c.from = [p.pos.x, p.pos.z]; const e = d || 1; c.bx = (c.pos.x - p.pos.x) / e * 0.75; c.bz = (c.pos.z - p.pos.z) / e * 0.75;
    }
  }
  /* giving way. A walker waits for you to cross, goes round whoever stands in the way, keeps to the right of one coming, and
     falls in behind one going the same way slower. One who stands or works stays where they are */
  mind(dt, p) {
    const P = this.people, by = P.filter((c) => !c.hide && c.d < 66) /* (who can be in anybody's way: asked of the whole crowd, each of the near ones went through hundreds; Session 3768) */, pv = Math.hypot(p.vel.x, p.vel.z), pd = !p.dead && p.mode !== 'roll';
    for (const c of P) {
      c.wait = false; c.sx = c.sx || 0; c.sz = c.sz || 0; if (c.hide) continue; let tx = 0, tz = 0; const near = c.d < 60;
      if (c.scared > 0.25) { tx = c.bx; tz = c.bz; if (!c.there) { c.wait = true; } }
      else if (near && !c.there && !(c.feet && c.feet.rest > 0 && !c.feet.away)) {
        const ux = c.dx, uz = c.dz, rx = -uz, rz = ux, x = c.gx, z = c.gz; let side = 0;
        const meet = (ox, oz, wide, gap, vx, vz) => { const ex = ox - x, ez = oz - z, a = ex * ux + ez * uz, s = ex * rx + ez * rz; const along_ = vx * ux + vz * uz, on = along_ < -0.35, far = on ? gap * 1.6 : gap; if (a < -0.5 || a > far || Math.abs(s) > wide) return;
          /* one who crosses from the right goes first */
          if (Math.abs(along_) <= 0.35 && s > 0.2 && a > 0.3 && a < 1.7 && vx * rx + vz * rz < -0.5) { c.wait = true; return; } if (along_ > 0.35) { if (a > 0.2 && a < 1.5 && along_ < c.pace) c.wait = true; return; } const go = s > (on ? 0.3 : 0.12) ? -1 : 1;   /* to the right of one coming, unless they are well over to that side already: each sees the other so, and both turn the same way */ const need = go > 0 ? wide + s : s - wide; if (Math.abs(need) > Math.abs(side)) side = need * smooth(far, far * 0.5, a); };
        if (pd) {
          const ex = p.pos.x - x, ez = p.pos.z - z, a = ex * ux + ez * uz, s = ex * rx + ez * rz, across = p.vel.x * rx + p.vel.z * rz;
          if (pv > 0.6 && a > 0 && a < 3.4 && Math.abs(across) > pv * 0.55 && s * across < 0.2 && Math.abs(s) < 1 + pv * 1.1) c.wait = true;
          else meet(p.pos.x, p.pos.z, 0.95, 3, p.vel.x, p.vel.z);
        }
        for (const o of by) if (o !== c && o !== c.lead && o.lead !== c && Math.abs(o.gx - x) < 4.2 && Math.abs(o.gz - z) < 4.2) meet(o.pos.x, o.pos.z, 0.72, 2.6, o.vx, o.vz);
        for (const o of this.others) if (Math.abs(o.pos.x - x) < 3 && Math.abs(o.pos.z - z) < 3) meet(o.pos.x, o.pos.z, 0.8, 2.6, o.vel ? o.vel.x : 0, o.vel ? o.vel.z : 0);
        for (let i = 0; i < this.crownN; i++) { const o = this.crown[i]; if (Math.abs(o.x - x) < 4.5 && Math.abs(o.z - z) < 4.5) meet(o.x, o.z, 0.85, 2.6, o.vx, o.vz); }
        side = clamp(side, -1.1, 1.1) * sat((Math.min(c.left, c.m) - 0.8) / 1.6); tx = rx * side; tz = rz * side;
      }
      /* nobody waits for ever: after six seconds they go round */
      c.waited = c.wait ? (c.waited || 0) + dt : Math.max(0, (c.waited || 0) - dt * 2); if (c.waited > 6 && c.scared <= 0) c.wait = false;
      if (c.wait) (c.lead || c).late += dt * (c.lead || c).pace;
      const bx = c.ox, bz = c.oz; c.ox = damp(c.ox, tx, c.scared > 0 ? 7 : 2.6, dt); c.oz = damp(c.oz, tz, c.scared > 0 ? 7 : 2.6, dt); if (Math.abs(c.ox) + Math.abs(c.oz) < 0.002) c.ox = c.oz = 0;
      /* you, up against them */
      if (pd && near && Math.abs(p.pos.y - c.y) < 1.6) { const ex = p.pos.x - c.gx - c.ox, ez = p.pos.z - c.gz - c.oz, d = Math.hypot(ex, ez), min = 0.66; if (d < min) { const k = (min - d) / (d || 1), mine = c.there ? 0 : 0.6; c.ox -= ex * k * mine; c.oz -= ez * k * mine; p.pos.x += ex * k * (1 - mine); p.pos.z += ez * k * (1 - mine); } }
      if (c.ox || c.oz) { _q.x = c.gx + c.ox; _q.z = c.gz + c.oz; if (Math.min(c.left, c.m) > 0.8 || c.there) this.zone.resolve(_q, CROWD.r, c.y ?? heightAt(_q.x, _q.z), 1.6); if (Math.hypot(_q.x - c.gx, _q.z - c.gz) < 1.6) { c.ox = _q.x - c.gx; c.oz = _q.z - c.gz; } }
      const k = dt > 0 ? 1 / dt : 0; c.sx = damp(c.sx, clamp((c.ox - bx) * k, -1.5, 1.5), 10, dt); c.sz = damp(c.sz, clamp((c.oz - bz) * k, -1.5, 1.5), 10, dt);
    }
    /* two bodies that have come together all the same are eased apart */
    for (let i = 0; i < by.length; i++) { const a = by[i]; if (a.d > 60 || Math.min(a.left, a.m) < 1 && !a.there) continue; for (let j = i + 1; j < by.length; j++) { const b = by[j]; if (a.there && b.there) continue; const ex = b.gx + b.ox - a.gx - a.ox, ez = b.gz + b.oz - a.gz - a.oz; if (ex > 0.56 || ex < -0.56 || ez > 0.56 || ez < -0.56) continue; const d = Math.hypot(ex, ez); if (d >= 0.56) continue; const k = (0.56 - d) / (d || 1) * Math.min(1, dt * 8), s = a.there ? 0 : b.there ? 1 : 0.5; a.ox -= ex * k * s; a.oz -= ez * k * s; b.ox += ex * k * (1 - s); b.oz += ez * k * (1 - s); } }
  }

  make(c) {
    const { rig } = dressed(c.id, c.name); c.rig = rig; c.iron = null; rig.mesh.frustumCulled = true; c.anim = new HumanAnim(rig, { scale: c.look.h, r: rng(this.plan.pre + ':breath:' + c.i) }); if (c.o.tool) c.anim.hold(heldItem(c.o.tool), null);
    /* their feet, near you: as yours sound, and quieter; no two within a tenth of a second */
    c.anim.onStep = (i, at) => { if (c.v < 0.4 || c.d > CROWD.heard || G.t - (this.stepT || 0) < 0.1 && G.t >= (this.stepT || 0)) return; this.stepT = G.t; this.steps = (this.steps || 0) + 1; say(G.surfaceAt ? G.surfaceAt(c.pos.x, c.pos.z) : 'step_stone', at, c.v > 1.8 ? 0.3 : 0.2); };
    c.things = []; for (const kind of [c.o.carry, c.o.lantern && 'lantern']) if (kind) { const m = thing(kind), k = CARRY[kind]; m.position.set(...k.at); if (k.rot) m.rotation.set(...k.rot); rig.root.add(m); c.things.push({ kind, m, k }); }
    for (const [w, kind] of [['lift', 'box'], ['hang', 'cloth']]) if (c.day.some((d) => d[2] === w)) { const m = thing(kind); m.visible = false; rig.root.add(m); if (w === 'lift') c.box = m; else c.cloth = m; }
    c.hands = (P, t) => { const g = c.hand; if (g) { g(P, t, c); if (c.dy) { P.rh.y += c.dy; P.lh.y += c.dy; } } for (const q of c.things) if (q.held) filled(P, q.k); };
    c.props = []; const does = new Set(c.stay ? [c.stay.does] : c.day.map((d) => d[2])); for (const k in PROPS) if (does.has(k)) { const m = thing(PROPS[k]); m.visible = false; rig.root.add(m); c.props.push({ k, m }); }
    rig.root.visible = false; this.root.add(rig.root); return c;
  }
  /* While you are in a room of theirs: who will be about its door when you come out, worked out a few at a time, and dressed before you do (they were all
     dressed in the dark at the door; Session 3886). No more of them than the street itself would have */
  outside() {
    const R = this.on && G.region === this.plan.where && G.rooms && G.rooms[G.zone], l = R && R.row && (R.row.leave || (R.row.stand && { x: R.row.stand[0], z: R.row.stand[1] })), p = G.player;
    if (!l || !R.at || Math.hypot(l.x - p.pos.x, l.z - p.pos.z) > 40) { this.soon = null; return; }
    const S = this.soon && this.soon.at === R.at ? this.soon : (this.soon = { at: R.at, i: 0, near: [], row: [], wait: 0 }), P = this.people, hour = G.sky.hour;
    for (let k = 0; k < 12 && S.i < P.length; k++) { const c = P[S.i++], q = this.place(c.lead || c, hour); if (!q || q.hide) continue; const d = Math.hypot(q.x - R.at.x, q.z - R.at.z); if (d < CROWD.make) S.near.push({ c, d }); }
    if (S.i >= P.length) { S.row = S.near.sort((a, b) => a.d - b.d).slice(0, (this.plan.most || CROWD.most)[G.quality ?? 2]); S.near = []; S.i = 0; }
    const [whole, mid] = FINE[G.quality ?? 2]; S.wait--;
    S.row.forEach(({ c, d }, i) => { if (!c.rig) { if (S.wait < 0 && !People.laid) { this.make(c); People.took(); S.wait = 6; } return; } People.comes(c.rig, d, i <= whole + 1 && d < WHOLE + 6 ? 2 : i < whole + mid + 3 && d < MID + 6 ? 1 : 0); });
  }
  stow(c) { c.near = false; if (c.rig && c.rig.root.visible) c.rig.root.visible = false; }
  carryLamp(c) { if (!this.lamp) { this.lamp = { x: 0, y: -999, z: 0, zone: this.plan.where, r: 6 }; G.fx.lamps.push(this.lamp); } if (this.lit && c.d > this.lit) return; this.lit = c.d; this.lamp.x = c.pos.x - Math.cos(c.yaw) * 0.31 - Math.sin(c.yaw) * 0.3; this.lamp.z = c.pos.z + Math.sin(c.yaw) * 0.31 - Math.cos(c.yaw) * 0.3; this.lamp.y = c.pos.y + 0.8; }

  /* how high the seat is that one is sitting on, or null for one on their feet; and how the body rests there */
  seat(c) { const S = c.spot; if (!c.there) return null; return S && S.kneel ? 0 : S && S.edge !== undefined ? S.edge : S && S.seat !== undefined ? S.seat : c.does === 'sit' ? 0 : null; }
  rest(c) {
    const S = c.spot; if (S.seat === undefined && S.edge === undefined && !S.kneel) return c.sat || (c.sat = { kind: 'sit', k: 1, h: 0 }); const r = c.sat2 || (c.sat2 = { kind: 'sit', k: 1, h: 0, pose: null }), how = SEATED[S.how] || (S.kneel ? SEATED.kneel : S.edge !== undefined ? SEATED.edge : SEATED.chair);
    r.h = S.kneel ? 0 : S.edge !== undefined ? S.edge : S.seat; if (r.how !== how) { r.how = how; r.pose = (P, A, e, h, hy) => { const y = how(P, A, e, h, hy); c.dy = y - 0.98; return y; }; } return r;
  }
  /* What each may wear (`rig.detail`, actors/people.js; the Coast's rule, everybody's since Session 3768). Whole within `WHOLE` metres, the middle
     body within `MID`, the plain one beyond, and of each kind no more than the quality allows, the nearest first. Michael, 27 Dec 2026: "I am maybe
     20 feet from them before they start changing from vague shapes to defined people". Side by side at the size they are drawn, the plain body and
     the whole one are one person from about fifteen metres; what changed before him was the far figure, which only the nearest sixteen were not. So the bodies
     go out to `near` now (`most`), and near by nobody changes for the worse while they are looked at: behind you, or further off (Session 3797) */
  finery() {
    const Q = G.quality ?? 2, [whole, mid] = FINE[Q], L = this.people.filter((c) => c.near && c.rig).sort((a, b) => a.d * (1 - 0.1 * (a.rig.detail || 0)) - b.d * (1 - 0.1 * (b.rig.detail || 0))), cam = G.cam && G.cam.c; let spare = 2;
    if (cam) { cam.getWorldDirection(_d); cam.getWorldPosition(_v); }
    for (let i = 0; i < L.length; i++) {
      const c = L[i], was = c.rig.detail || 0; let to = i < whole && c.d < WHOLE + (was === 2 ? 1.5 : 0) ? 2 : i < whole + mid && c.d < MID + (was ? 2 : 0) ? 1 : 0;
      if (to < was && c.d < WHOLE && spare > 0 && cam) { const x = c.pos.x - _v.x, z = c.pos.z - _v.z; if (x * _d.x + z * _d.z > 0.45 * Math.hypot(x, z)) { to = was; spare--; } }
      c.rig.detail = to; c.rig.soon = i <= whole && c.d < WHOLE + 6 ? 2 : i < whole + mid + 3 && c.d < MID + 10 ? 1 : 0;
    }
  }

  /* one further off is moved every frame and posed every second or third: at thirty metres a stride is a few points on the screen (Session 3797) */
  slow(c, dt, p, night) {
    const n = c.d < 20 || !c.rig.root.visible || c.scared > 0 ? 1 : c.d < 32 ? 2 : 3; c.owed = (c.owed || 0) + dt;
    if (n > 1 && (this.frame + c.i) % n) { const r = c.rig.root; r.position.copy(c.pos); r.rotation.y = c.yaw; c.near = true; return; }
    const t = c.owed; c.owed = 0; this.body(c, Math.min(t, 0.1), p, night);
  }
  body(c, dt, p, night) {
    const s = c.st, root = c.rig.root, first = !root.visible; root.visible = true; c.near = true;
    let does = c.scared > 0 ? 'start' : c.does, sit = c.scared <= 0 && this.seat(c) !== null, look = null; const tool = does === 'hoe' || does === 'hammer', d = Math.hypot(c.pos.x - p.pos.x, c.pos.z - p.pos.z);
    if (PAIRED.has(does)) { const q = this.people.find((o) => o !== c && o.there && !o.hide && Math.abs(o.pos.x - c.pos.x) < 2.3 && Math.abs(o.pos.z - c.pos.z) < 2.3 && Math.hypot(o.pos.x - c.pos.x, o.pos.z - c.pos.z) < 2.3); if (!q) does = 'arms'; else { c.pair = Math.min(c.i, q.i); c.turn = c.i < q.i ? 1 : -1; look = _v.set(q.pos.x, q.y + 1.5 * q.look.h, q.pos.z); } }
    /* a nod in passing: they look round at you, and the head goes down and up once */
    const f = Math.abs(angDelta(c.yaw, faceTo(c.pos.x, c.pos.z, p.pos.x, p.pos.z))); if (d < 4.5 && !p.dead && f < 1.9) { if (c.nod === 0) c.nod = 0.001; c.nod += dt; look = p.headPos(_v); const k = c.nod < 1.1 ? Math.sin(sat((c.nod - 0.45) / 0.65) * Math.PI) : 0; look.y -= k * d * 0.32; } else if (d > 9) c.nod = 0;
    if (c.scared > 0) look = p.headPos(_v);
    let g = null; c.hand = null;
    if (does === 'hammer' && c.there && (Irons.turned(c) || Math.cos(c.yaw - (c.spot.yaw || 0)) < 0.985)) { c.hand = atFire; g = c.hands; } else if (POSE[does]) { c.hand = POSE[does]; } else if (does && !sit) g = does === 'hammer' || does === 'hoe' ? (c.anim.draw < 1 ? null : does) : does;
    const busy = BUSY.has(c.does) && c.there; for (const q of c.things) { const lamp = q.kind === 'lantern', stick = q.kind === 'stick'; q.held = lamp ? night > 0.02 : !busy || q.kind === 'yoke' || q.kind === 'book'; q.m.visible = lamp ? q.held : true; if (!lamp && !stick) { const a = q.held ? q.k.at : q.k.set || q.k.at; q.m.position.set(a[0], a[1], a[2]); if (q.k.rot) { if (q.held) q.m.rotation.set(...q.k.rot); else q.m.rotation.set(0, 0, 0); } } if (stick) { q.held = !sit; q.m.position.set(...(sit ? [0.42, 0.02, -0.2] : q.k.at)); } }
    if (c.box) c.box.visible = does === 'lift'; if (c.cloth) { c.cloth.visible = does === 'hang'; if (c.cloth.visible) { const h = c.anim.cur; c.cloth.position.set(0, (h.rh.y + h.lh.y) / 2 - 0.22, h.rh.z - 0.05); } }
    if (!g && (c.hand || c.things.some((q) => q.held))) g = c.hands;
    const vx = first ? 0 : c.vx + c.sx, vz = first ? 0 : c.vz + c.sz, v = Math.hypot(vx, vz), k = v > 2.4 ? 2.4 / v : 1;
    s.x = c.pos.x; s.y = c.pos.y; s.z = c.pos.z; s.yaw = c.yaw; s.vx = vx * k; s.vz = vz * k; s.armed = tool; s.gesture = g; s.look = look; s.rest = sit ? this.rest(c) : null; if (!sit) c.dy = 0; s.iron = does === 'hammer' ? BAR.thick : 0; s.mark = does === 'hammer' ? onTop(ANVIL, 0.9, c.look.h) : null;
    c.anim.update(dt, s); if (c.iron || does === 'hammer') { if (does === 'hammer') Irons.step(c, s.mark); else { c.iron.grip(c.anim, false); c.iron.visible = false; } }
    if (!c.props.length) return; const on = c.there && c.scared <= 0 ? c.does : null, H = c.anim.cur;
    for (const { k, m } of c.props) {
      m.visible = k === on; if (!m.visible) continue; const r = H.rh, l = H.lh;
      if (k === 'fish' || k === 'ladle') { m.position.copy(r); m.rotation.set(0, 0, 0); } else if (k === 'pipe') { m.position.copy(l); m.rotation.set(0, 0, 0); } else if (k === 'sweep' || k === 'reap') { m.position.copy(r); _d.copy(r).sub(l).normalize(); m.quaternion.setFromUnitVectors(UP, _d); }
      else { m.position.copy(r).add(l).multiplyScalar(0.5); if (k === 'read') m.rotation.set(-0.9, 0, 0); else { m.position.y += 0.02; m.rotation.set(-0.35, 0, 0); } }
      /* a jar being filled is the one that is carried: it is not on the shoulder as well */
      if (k === 'fill') for (const q of c.things) if (q.kind === 'jar') q.m.visible = false;
    }
  }
}
