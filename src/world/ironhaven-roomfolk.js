/* global THREE */
/* The people in Ironhaven's ten rooms (Session 3579): who they are and when is `ironhaven-roomfolk-cast.js`, what they do with
   themselves `-poses.js`, and this steps them. One controller among `G.actors`, which does nothing at all but look at `G.zone` until a room
   is entered: then that room's people are made, each where the hour has them, and when it is left they are taken out again and their
   meshes given back. Nothing of them is saved, nobody speaks or can be hurt, and where each is comes off the hour alone, so a room come
   back to is the same room later in the day.
   While you are in the room the day goes on: one whose hour has come gets up and walks to the next place, or in or out by the street
   door. The way is found over the room's own floors, a little a frame (`Way`), and never through a table.
   They let you by. Whoever stands or walks steps aside when you press on them; and one who has nowhere to step to is walked
   through after a moment, so nobody can shut you in.
   Loaded by `ironhaven-rooms.js` after the page is up, because a person is an actor and the land's modules are read before the actors'.
   `G.roomfolk` is the controller; `.on = false` puts everyone away, for a check */
import { IRON, onTop } from '../actors/hotiron.js';
import { G } from '../game/ctx.js';
import { Zones } from './collide.js';
import { buildHuman, heldItem } from '../actors/rig.js';
import { person } from '../actors/people.js';   /* which body a person has (Session 3610) */
import { HumanAnim } from '../actors/anim.js';
import { angDelta, clamp, damp, dampAngle, rng, sat, smooth } from '../core/util.js';
import { dressed } from './ironhaven-folk-body.js';
import { bearing, crownShield, guardLook, halberd } from './ironhaven-guards-kit.js';
import { DAY } from './roomkit.js';
import { CAST } from './ironhaven-roomfolk-cast.js';
import { hold, NEEDS, POSES, prop, REST, TALKS } from './ironhaven-roomfolk-poses.js';

const HOUR = 100, R = 0.22, STEP = 0.25, WALK = 1.15, NEAR = 0.62;
const _v = new THREE.Vector3(), _q = { x: 0, z: 0 };
const faceTo = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));
const within = (h, a, b) => (a < b ? h >= a && h < b : h >= a || h < b);

/* ---------------- a way across a room ----------------
   Over a net of points a quarter of a metre apart on whatever floor is there, so it goes up a stair as it goes over a floor. It is looked
   for a little at a time (`go`), and then drawn tight. Points are kept by the room: the next way is quicker for them */
class Way {
  constructor(zone, known, a, b) {
    this.z = zone; this.known = known; this.done = false; this.path = null; this.a = this.free(a.x, a.y, a.z, a.by); this.b = this.free(b.x, b.y, b.z, b.by);
    if (!this.a || !this.b) { this.done = true; return; }
    this.open = [[0, this.a]]; this.g = new Map([[this.a.k, 0]]); this.from = new Map();
  }
  node(ix, iz, y) {
    const k = ix + ',' + iz + ',' + Math.round(y * 2.5); let n = this.known.get(k); if (n !== undefined) return n;
    const x = ix * STEP, z = iz * STEP, g = this.z.groundAt(x, z, y + 0.22); _q.x = x; _q.z = z; n = Math.abs(g - y) > 0.36 || this.z.resolve(_q, R - 0.02, g, 1.7) ? null : { ix, iz, x, z, y: g, k: ix + ',' + iz + ',' + Math.round(g * 2.5) };
    if (n) { const o = this.known.get(n.k); if (o) n = o; else this.known.set(n.k, n); } this.known.set(k, n); return n;
  }
  /* the nearest point one can stand on to a place, on the side asked for if one is */
  free(x, y, z, by) {
    if (by) { x = by[0]; z = by[1]; } const g = this.z.groundAt(x, z, y + 0.22), y0 = g < y && g > y - 1.3 ? g : y; let best = null, bd = 9; const cx = Math.round(x / STEP), cz = Math.round(z / STEP);
    for (let r = 0; r <= 6 && !best; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const n = this.node(cx + i, cz + j, y0); if (n && Math.abs(n.y - y0) < 0.25 && this.near(n)) { const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; best = n; } } } return best;
  }
  near(n) { let c = 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (this.node(n.ix + i, n.iz + j, n.y)) c++; return c > 0; }
  go(ms) {
    const t0 = performance.now(), B = this.b, H = this.open, est = (n) => Math.hypot(n.x - B.x, n.z - B.z) + Math.abs(n.y - B.y) * 1.6;
    for (let i = 0; !this.done; i++) {
      if (i % 24 === 23 && performance.now() - t0 > ms) return false;
      if (!H.length) { this.done = true; break; }
      /* a heap, the least first */
      const top = H[0], last = H.pop(); if (H.length) { let k = 0; H[0] = last; for (;;) { let c = 2 * k + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= H[k][0]) break; [H[c], H[k]] = [H[k], H[c]]; k = c; } }
      const n = top[1], gn = this.g.get(n.k); if (n === B) { const P = [B]; let m = B; while (m !== this.a) { m = this.from.get(m.k); P.push(m); } this.path = this.tight(P.reverse()); this.done = true; break; }
      if (top[0] > gn + est(n) + 1e-6) continue;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        if (!a && !b) continue; const m = this.node(n.ix + a, n.iz + b, n.y); if (!m || (a && b && (!this.node(n.ix + a, n.iz, n.y) || !this.node(n.ix, n.iz + b, n.y)))) continue;
        const g = gn + STEP * (a && b ? 1.414 : 1) + Math.abs(m.y - n.y) * 0.5; if (g >= (this.g.get(m.k) ?? 1e9) - 1e-9) continue; this.g.set(m.k, g); this.from.set(m.k, n);
        H.push([g + est(m), m]); let k = H.length - 1; while (k) { const p = (k - 1) >> 1; if (H[p][0] <= H[k][0]) break; [H[p], H[k]] = [H[k], H[p]]; k = p; }
      }
    }
    return true;
  }
  sees(a, b) { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.12); let y = a.y; for (let i = 1; i <= n; i++) { _q.x = a.x + (b.x - a.x) * i / n; _q.z = a.z + (b.z - a.z) * i / n; const g = this.z.groundAt(_q.x, _q.z, y + 0.22); if (Math.abs(g - y) > 0.3 || this.z.resolve(_q, R - 0.02, g, 1.7)) return false; y = g; } return Math.abs(y - b.y) < 0.3; }
  tight(P) { const out = [P[0]]; let i = 0; while (i < P.length - 1) { let j = Math.min(P.length - 1, i + 40); while (j > i + 1 && !this.sees(P[i], P[j])) j--; out.push(P[j]); i = j; } return out; }
}

/* one of the garrison with his coat off its hooks: the guards' own faces and crimson, without helm, plate or cape */
function soldier(id) { const { look, scale } = guardLook(id), L = { ...look, hairStyle: 'short', sleeve: 0x9a8f7a }; for (const k of ['helm', 'helmC', 'helmTrim', 'hood', 'mantle', 'surcoat', 'armour', 'pauldron', 'gauntlet', 'greaves', 'greavesTrim', 'glove']) delete L[k]; return { rig: buildHuman(L), h: scale }; }

class Person {
  constructor(room, i, [look, day, o = {}]) {
    this.room = room; this.i = i; this.look = look; this.day = day; this.o = o; this.id = room.id + ':' + i; this.R = rng('iron:room:' + this.id); this.ph = this.R() * 5;
    this.pos = new THREE.Vector3(); this.vx = this.vz = 0; this.yaw = 0; this.k = 0; this.dy = 0; this.T = 0.8; this.at = null; this.to = null; this.way = null; this.path = null; this.m = 0; this.here = 0; this.load = 0; this.bend = 0; this.carry = null; this.doing = null; this.settled = 0; this.tip = 0;
    this.ox = this.oz = 0; this.press = 0; this.thin = 0; this.scared = 0; this.calm = 0; this.nod = 0; this.nodT = -99; this.pair = 0; this.turn = 1; this.gone = true; this.props = {}; this.rig = null;
    this.st = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0, armed: false, block: false, action: null, gesture: null, look: null, rest: null, fall: 0 };
    this.rest = { kind: 'sit', k: 0, h: 0, pose: null }; this.hands = (P, t) => { (POSES[this.doing] || POSES.none)(P, t, this); };
    this.nodT = -99; this.bear = null;
  }
  /* where the hour wants this one: a place's id, or null for out of the house. In a round, `dwell` is how long each place is kept */
  due(hour) {
    for (const [a, b, to] of this.day) {
      if (!within(hour, a, b)) continue; if (typeof to === 'string') { this.dwell = 0; return to; }
      let all = 0; for (let i = 1; i < to.length; i += 2) all += to[i]; let s = (((hour - a + 24) % 24) * HOUR + this.i * 3.7) % all; for (let i = 0; i < to.length; i += 2) { if (s < to[i + 1]) { this.dwell = to[i + 1]; return to[i]; } s -= to[i + 1]; }
    }
    return null;
  }
}

export class RoomFolk {
  constructor() {
    this.id = 'iron:roomfolk'; this.team = 'folk'; this.act = null; this.dead = true; this.zone = 'none'; this.pos = new THREE.Vector3(0, -999, 0); this.on = true;
    this.in = null; this.people = []; this.hour = -1; this.lost = 0; this.ms = 0; this.armed = false; this.leapt = false; this.busy = null; this.known = {};
  }
  hitting() { return false; }
  /* a way found all at once, for a check */
  path(a, b) { const w = new Way(this.floor, this.net, a, b); w.go(1e9); return w; }

  enter(id) {
    const t0 = performance.now(), row = CAST[id]; this.in = id; this.row = row; this.floor = Zones[id]; this.net = this.known[id] || (this.known[id] = new Map()); this.root = new THREE.Group(); this.root.name = 'ironhaven:roomfolk'; G.scene.add(this.root);
    this.spots = {}; for (const k in row.places) { const [x, z, yaw, does, o = {}] = row.places[k]; this.spots[k] = { id: k, x, z, y: o.y || 0, yaw, does, on: o.on || (o.h ? 'chair' : null), h: o.h || 0, ...o }; }
    const d = row.door; this.way = { id: 'door', x: d.x + Math.sin(d.yaw) * 0.1, z: d.z + Math.cos(d.yaw) * 0.1, y: 0, yaw: d.yaw, does: 'none', on: null, h: 0, by: [d.x - Math.sin(d.yaw) * 0.75, d.z - Math.cos(d.yaw) * 0.75] };
    this.people = row.people.map((p, i) => new Person({ id }, i, p)); this.ajar = null; this.hour = G.sky.hour; this.armed = G.player.armed; this.leapt = false;
    for (const c of this.people) this.put(c, c.due(this.hour)); this.greet(); this.ms = performance.now() - t0;
  }
  leave() {
    for (const c of this.people) this.drop(c); if (this.root) { G.scene.remove(this.root); if (this.ajar) { this.ajar.dark.geometry.dispose(); this.ajar.dark.material.dispose(); this.ajar.leaf.material.dispose(); } }
    this.in = null; this.root = null; this.people = []; this.ajar = null; this.busy = null;
  }
  /* a body is made the first time it is wanted, and given back when its owner goes out */
  make(c) {
    if (c.rig) return; let h; if (c.o.guard) { const g = guardLook(c.id); c.rig = person(g.look); h = g.scale; } else if (c.o.soldier) { const s = soldier(c.id); c.rig = s.rig; h = s.h; } else { const d = dressed(c.id, c.look); c.rig = d.rig; h = d.look.h; }
    c.sc = h; c.rig.mesh.frustumCulled = true; c.anim = new HumanAnim(c.rig, { scale: h, r: rng('iron:room:breath:' + c.id) }); this.root.add(c.rig.root);
    if (c.o.guard) c.anim.hold(halberd(), crownShield()); else if (c.o.tool) c.anim.hold(heldItem(c.o.tool), null); else if (c.day.some(([, , p]) => typeof p === 'string' && this.spots[p].does === 'drill')) { c.blade = heldItem('crownsword'); c.anim.hold(c.blade, null); }
    const want = new Set(c.o.carry ? [c.o.carry] : []); for (const [, , p] of c.day) for (const id of typeof p === 'string' ? [p] : p.filter((q) => typeof q === 'string')) for (const k of NEEDS[this.spots[id].does] || []) want.add(k);
    for (const k of want) { c.props[k] = prop(k); c.rig.root.add(c.props[k]); }
  }
  drop(c) {
    if (!c.rig) return; this.root.remove(c.rig.root); c.rig.mesh.geometry.dispose(); if (c.rig.mesh.skeleton) c.rig.mesh.skeleton.dispose(); c.rig = null; c.anim = null; if (c.sheet) { c.sheet.geometry.dispose(); c.sheet = null; } c.props = {}; c.blade = null;
  }
  /* set down at a place at once: as you come in, or when the clock is moved */
  put(c, id) {
    c.way = c.path = null; c.to = null; c.gx = c.gz = undefined; c.fy = undefined; c.ox = c.oz = 0; c.vx = c.vz = 0; c.thin = c.press = 0; c.load = 0; c.bend = 0;
    if (!id) { c.at = null; c.gone = true; this.drop(c); return; }
    const s = this.spots[id]; this.make(c); c.at = s; c.gone = false; c.pos.set(s.x, s.y, s.z); c.yaw = s.yaw; c.k = s.on ? 1 : 0; c.settled = 1; c.here = 3 + c.R() * 3; c.fresh = true;
  }

  update(dt) {
    const id = this.on && CAST[G.zone] && G.rooms && G.rooms[G.zone] && G.rooms[G.zone].out ? G.zone : null;
    if (id !== this.in) { if (this.in) this.leave(); if (id) this.enter(id); }
    if (!this.in) return;
    const hour = G.sky.hour, dh = Math.abs(((hour - this.hour + 36) % 24) - 12), p = G.player; this.hour = hour;
    if (dh > 0.05) for (const c of this.people) this.put(c, c.due(hour));
    this.greet(); this.watch(dt, p); this.open = 0;
    /* one way at a time is looked for, a millisecond and a half of a frame */
    if (this.busy && this.busy.go(1.5)) this.busy = null;
    for (const c of this.people) this.step(c, dt, hour);
    this.part(dt, p);
    for (const c of this.people) if (!c.gone) this.draw(c, dt, p);
    this.leaf(dt);
  }

  /* where one comes in and goes out: by the street door, or, for one with `from`, at a place of the room's own which hides them (behind the baths' screen), and only while you cannot see it (the row's `hid`; Session 4089) */
  out(c) { return c.o.from ? this.spots[c.o.from] : this.way; }
  step(c, dt, hour) {
    if (c.spoken && !c.path && !c.gone) return;   /* one who is spoken to stays where they are (game/askway.js; Session 3787) */
    const id = c.due(hour);
    if (c.o.from && !c.path && !c.way && (c.gone ? id : !id && c.at === this.out(c))) { if (!this.row.hid(G.player)) { c.here += dt; return; } if (!c.gone) { c.gone = true; c.at = null; this.drop(c); return; } }
    if (!c.path && !c.way) {
      const at = c.gone ? null : c.at.id; if (id === at) { if (!c.gone) { c.here += dt; c.k = Math.min(1, c.k + dt / 0.9) * (c.at.on ? 1 : 0); c.settled = c.at.on ? c.k : Math.min(1, c.settled + dt * 3); this.lift(c); } return; }
      if (this.busy || (c.scared > 0) || (c.load && c.bend > 0.05)) { if (!c.gone) c.here += dt; return; }
      if (c.gone && !id) return; c.to = id ? this.spots[id] : this.out(c); c.way = this.busy = new Way(this.floor, this.net, c.gone ? this.out(c) : c.at, c.to); if (c.way.done) this.busy = null; return;
    }
    if (c.way) {
      if (!c.way.done) { if (!c.gone) c.here += dt; return; }
      const w = c.way; c.way = null; if (!w.path) { this.lost++; this.lostAt = c.id + '>' + c.to.id; this.put(c, c.to === this.out(c) ? null : c.to.id); return; }
      const A = c.gone ? this.out(c) : c.at, P = w.path.map((n) => [n.x, n.y, n.z]); P.unshift([A.x, A.y, A.z]); P.push([c.to.x, c.to.y, c.to.z]); c.path = P; c.seg = 0; c.u = 0; c.fy = A.y; c.settled = 0;
      if (c.gone) { this.make(c); c.gone = false; c.fresh = true; c.pos.set(A.x, A.y, A.z); c.fy = A.y; c.yaw = A.yaw; c.k = 0; c.at = this.out(c); }
    }
    /* up off the seat first, and then the way */
    const P = c.path, last = P.length - 2, bx = c.gx ?? c.pos.x, bz = c.gz ?? c.pos.z; c.doing = null;
    if (c.at === this.way || (c.to === this.way && c.seg >= last - 1)) this.open = 1;
    let on = c.at && c.at.on && c.seg === 0, off = c.to.on && c.seg === last; if (on) c.k = 1 - Math.min(1, c.u * 1.15); else if (off) c.k = Math.min(1, c.u); else c.k = 0;
    if (!c.wait && c.scared <= 0) {
      const a = P[c.seg], b = P[c.seg + 1], d = Math.hypot(b[0] - a[0], b[2] - a[2]), slow = on || off ? Math.max(0.85, d / 0.8) : Math.max(0.02, d / (WALK * (c.o.old ? 0.8 : 1)));
      c.u += dt / slow; if (c.u >= 1) { c.seg++; c.u = 0; if (c.seg > last) { this.arrive(c); return; } }
    }
    const a = P[c.seg], b = P[c.seg + 1], u = c.u; c.gx = a[0] + (b[0] - a[0]) * u; c.gz = a[2] + (b[2] - a[2]) * u; on = c.at && c.at.on && c.seg === 0; off = c.to.on && c.seg === last;
    const rise = (c.seg === 0 && Math.abs(P[0][1] - P[1][1]) > 0.3) || (c.seg === last && Math.abs(P[last][1] - P[last + 1][1]) > 0.3), y = rise ? a[1] + (b[1] - a[1]) * smooth(0.2, 1, u) : this.under(c, c.gx + c.ox, c.gz + c.oz);
    c.pos.x = c.gx + c.ox; c.pos.z = c.gz + c.oz; c.fy = y; c.pos.y = rise ? y : damp(c.pos.y, y, 16, dt); c.vx = dt > 0 ? (c.gx - bx) / dt : 0; c.vz = dt > 0 ? (c.gz - bz) / dt : 0; if (c.fresh) c.vx = c.vz = 0;
    const want = off ? c.to.yaw : on ? c.at.yaw : c.seg === last && u > 0.4 ? c.to.yaw : Math.atan2(-(b[0] - a[0]), -(b[2] - a[2])); if (Math.hypot(b[0] - a[0], b[2] - a[2]) > 0.05 || off) c.yaw = dampAngle(c.yaw, want, off ? 9 : 7, dt);
  }
  /* the floor one walks on: what is within a step of where they last stood, and never the seat of a chair they brush past */
  under(c, x, z) { const y = c.fy ?? c.pos.y, g = this.floor.groundAt(x, z, y + 0.22); return g > y + 0.36 ? Math.max(y - 0.36, this.floor.groundAt(x, z, y - 0.3)) : Math.max(y - 0.36, g); }
  arrive(c) {
    const s = c.to; c.path = null; c.to = null; c.gx = c.gz = undefined; c.vx = c.vz = 0; if (s === this.out(c) && !c.o.from) { c.gone = true; c.at = null; this.drop(c); return; }
    c.at = s; c.here = 0; c.fy = undefined; c.pos.set(s.x + c.ox, s.y, s.z + c.oz); c.k = s.on ? 1 : 0; this.lift(c);
  }
  /* a box taken up at one end of a round and set down at the other */
  lift(c) {
    const s = c.at; if (!s || s.does !== 'heave') { c.bend = 0; return; } const at = s.gives ? Math.max(1.6, c.dwell - 1.6) : 1.5, t = c.here; c.bend = smooth(at - 1.1, at, t) * (1 - smooth(at + 0.15, at + 1.1, t));
    if (s.gives && t > at) c.load = 1; if (s.takes && t > at) c.load = 0;
  }

  /* who is speaking with whom: the nearest one at the same talk */
  greet() {
    const talks = (c) => !c.gone && !c.path && c.at && TALKS.has(c.at.does);
    for (const c of this.people) { c.with = null; if (!talks(c)) continue; let bd = 2.4; for (const o of this.people) { if (o === c || o.gone || o.path || !o.at || Math.abs(o.pos.y - c.pos.y) > 1) continue; const d = Math.hypot(o.pos.x - c.pos.x, o.pos.z - c.pos.z) + (talks(o) ? 0 : 0.7); if (d < bd) { bd = d; c.with = o; } } if (c.with) { c.pair = Math.min(c.i, c.with.i) * 1.7; c.turn = c.i < c.with.i ? 1 : -1; } }
  }
  /* a weapon drawn among them, or a leap come down: as in the street */
  watch(dt, p) {
    const drawn = p.armed && !this.armed, landed = this.leapt && !p.leaping && p.grounded; this.armed = p.armed; if (p.leaping) this.leapt = true; else if (p.grounded) this.leapt = false;
    for (const c of this.people) { if (c.scared > 0) c.scared -= dt; if (c.calm > 0 && !p.armed) c.calm -= dt; if (c.gone || !(drawn || landed) || this.asleep(c) || c.o.guard || (c.at && c.at.does === 'drill')) continue; const d = Math.hypot(c.pos.x - p.pos.x, c.pos.z - p.pos.z); if (d > (landed ? 6 : 7) || Math.abs(c.pos.y - p.pos.y) > 2.5 || (drawn && !landed && c.calm > 0)) continue; c.scared = 1.5 + c.R() * 0.5; c.calm = 8; }
  }
  /* how far to one side of the way there is floor, here and over the next step or two */
  width(c, x, z, ux, uz, sx, sz, most) {
    const y = c.fy ?? c.pos.y; for (const f of [1, 0.66, 0.33]) { const e = most * f; let ok = true; for (const a of [0, 0.35, 0.7]) { _q.x = x + ux * a + sx * e; _q.z = z + uz * a + sz * e; const g = this.floor.groundAt(_q.x, _q.z, y + 0.22); if (Math.abs(g - y) > 0.3 || this.floor.resolve(_q, 0.2, g, 1.6)) { ok = false; break; } } if (ok) return e; }
    return 0;
  }
  asleep(c) { return !!c.at && !c.path && (c.at.does === 'sleep' || c.at.does === 'doze' || c.at.does === 'soak'); }

  /* giving way. One on their feet moves off from you as far as there is floor for it, and comes back when you have gone; one who
     walks waits for you to cross. You are held off anybody a little, but only for a moment */
  part(dt, p) {
    const solid = !p.dead && p.mode !== 'roll', P = this.people;
    for (const c of P) {
      if (c.gone) continue; c.wait = false; const s = c.at, down = !c.path && s && s.on; let tx = 0, tz = 0;
      if (c.path) {
        const gx = c.gx ?? c.pos.x, gz = c.gz ?? c.pos.z, ends = c.seg === 0 || c.seg === c.path.length - 2, b = c.path[c.seg + 1], d = Math.hypot(b[0] - gx, b[2] - gz) || 1, ux = (b[0] - gx) / d, uz = (b[2] - gz) / d; let side = 0;
        const meet = (x, z, y) => { if (Math.abs(y - c.pos.y) > 1.5) return; const ex = x - gx, ez = z - gz, a = ex * ux + ez * uz, r = -ex * uz + ez * ux; if (a < -0.4 || a > 1.9 || Math.abs(r) > 0.75) return; side = (r > 0 ? r - 0.75 : r + 0.75) * smooth(1.9, 1.0, a); };
        if (!ends) for (const o of P) if (o !== c && !o.gone && (o.path || !(o.at && o.at.on)) && Math.abs(o.pos.x - gx) < 2 && Math.abs(o.pos.z - gz) < 2) meet(o.pos.x, o.pos.z, o.pos.y);
        if (solid) { meet(p.pos.x, p.pos.z, p.pos.y); const ex = p.pos.x - c.pos.x, ez = p.pos.z - c.pos.z, a = ex * ux + ez * uz; if (Math.abs(p.pos.y - c.pos.y) < 1.5 && a > 0.1 && a < 1.15 && Math.abs(-ex * uz + ez * ux) < 0.5) { c.held = (c.held || 0) + dt; if (c.held < 2.5) c.wait = true; } else c.held = Math.max(0, (c.held || 0) - dt); }
        tx = -uz * side; tz = ux * side; if (ends) tx = tz = 0; c.dx = ends ? 0 : ux; c.dz = ends ? 0 : uz;
      }
      if (solid && !down) { const gx = c.pos.x - c.ox, gz = c.pos.z - c.oz, ex = gx - p.pos.x, ez = gz - p.pos.z, d = Math.hypot(ex, ez), want = 0.78; if (d < want && Math.abs(p.pos.y - c.pos.y) < 1.5 && !(c.path && c.k > 0)) { const e = d > 0.05 ? d : 1, k = want - d; tx += (d > 0.05 ? ex / e : Math.cos(c.yaw)) * k; tz += (d > 0.05 ? ez / e : -Math.sin(c.yaw)) * k; } }
      if (c.scared > 0.2 && !down) { const ex = c.pos.x - p.pos.x, ez = c.pos.z - p.pos.z, e = Math.hypot(ex, ez) || 1; tx += ex / e * 0.35; tz += ez / e * 0.35; }
      if (down) tx = tz = 0; const ox = c.ox, oz = c.oz; if (c.path) { const e = Math.hypot(tx, tz), w = e > 0.01 ? this.width(c, c.pos.x - ox, c.pos.z - oz, c.dx || 0, c.dz || 0, tx / e, tz / e, e) : 0; if (e > w) { tx *= w / (e || 1); tz *= w / (e || 1); } } c.ox = damp(ox, tx, 6, dt); c.oz = damp(oz, tz, 6, dt); { const e = Math.hypot(c.ox - ox, c.oz - oz), m = (c.press > 0 ? 1.9 : 1.4) * dt; if (e > m) { c.ox = ox + (c.ox - ox) * m / e; c.oz = oz + (c.oz - oz) * m / e; } } if (Math.abs(c.ox) + Math.abs(c.oz) < 0.002) c.ox = c.oz = 0;
      if (c.ox || c.oz) { const gx = c.pos.x - ox, gz = c.pos.z - oz; _q.x = gx + c.ox; _q.z = gz + c.oz; this.floor.resolve(_q, 0.24, c.pos.y, 1.6); const y = c.fy ?? c.pos.y, g = this.floor.groundAt(_q.x, _q.z, y + 0.22); if (Math.abs(g - y) < 0.36 && Math.hypot(_q.x - gx, _q.z - gz) < 0.95) { c.ox = _q.x - gx; c.oz = _q.z - gz; } else { c.ox = ox * 0.9; c.oz = oz * 0.9; } }
      c.pos.x += c.ox - ox; c.pos.z += c.oz - oz; c.sx = dt > 0 ? clamp((c.ox - ox) / dt, -1.5, 1.5) : 0; c.sz = dt > 0 ? clamp((c.oz - oz) / dt, -1.5, 1.5) : 0;
      /* you, up against them: held off, softly, for three quarters of a second and then not for two */
      if (c.thin > 0) c.thin -= dt; if (!solid || this.asleep(c) || Math.abs(p.pos.y - c.pos.y) > 1.5) continue;
      const ex = p.pos.x - c.pos.x, ez = p.pos.z - c.pos.z, d = Math.hypot(ex, ez), min = down ? 0.5 : NEAR; if (d >= min || d < 0.001) { c.press = Math.max(0, c.press - dt); continue; }
      c.press += dt; if (c.press > 0.75) { c.thin = 2; c.press = 0; } if (c.thin <= 0) { const k = (min - d) / d; p.pos.x += ex * k; p.pos.z += ez * k; this.floor.resolve(p.pos, 0.3, p.pos.y, 1.7); }
    }
  }

  draw(c, dt, p) {
    const s = c.st, S = c.path ? null : c.at, d = Math.hypot(c.pos.x - p.pos.x, c.pos.z - p.pos.z), level = Math.abs(p.pos.y - c.pos.y) < 2; let look = null, does = S ? S.does : null;
    if (!does && c.path && c.props.iron && c.at && c.to && WORKS.has(c.at.does) && WORKS.has(c.to.does)) does = 'bring'; if (does === 'chat' && !c.with) does = 'stand'; if (does === 'talk' && !c.with) does = 'drink'; if (does === 'serve' && c.here < 0) does = 'tray';
    const src = S && S.on ? S : c.path && c.k > 0 ? (c.seg === 0 && c.at && c.at.on ? c.at : c.to) : null;
    /* the seat, in this body's own measure: it is drawn `sc` times its size */
    let rest = null; if (src && c.k > 0) { rest = c.rest; rest.kind = src.on === 'lie' ? 'lie' : 'sit'; rest.k = c.k; rest.h = src.h; rest.feet = src.on === 'lie' ? 0.72 : 0; rest.pose = src.on === 'lie' ? null : (P, A, e, h, hy) => { const y = REST[src.on](P, A, e, h, hy); c.dy = y - 0.98; if (e > 0.35 && c.doing && !c.wear) (POSES[c.doing] || POSES.none)(P, A.t, c); return y; }; }
    if (!rest || rest.kind === 'lie') c.dy = 0; if (S) { c.T = (S.T || 0.77) / c.sc; c.reach = S.reach ? S.reach / c.sc : 0; if (!c.path) { const yaw = (c.scared > 0 || c.spoken) && !S.on ? faceTo(c.pos.x, c.pos.z, p.pos.x, p.pos.z) : S.yaw; c.yaw = c.fresh ? yaw : dampAngle(c.yaw, yaw, 5, dt); } }
    if (c.blade) c.blade.visible = does === 'drill' || (!!c.path && (c.to.does === 'drill' || (!!c.at && c.at.does === 'drill')));   /* no sword at the table */
    const post = !!c.o.guard, asleep = c.rig.asleep = this.asleep(c); c.carry = c.path && c.o.carry && c.at !== this.out(c) ? c.o.carry : null; c.mug = c.tip = 0; if (does === 'serve' || c.carry) c.settled = Math.max(c.settled, 0.01);
    /* a nod: they look round at you, and the head goes down and up once */
    const f = Math.abs(angDelta(c.yaw, faceTo(c.pos.x, c.pos.z, p.pos.x, p.pos.z))); if (TALKS.has(does) && c.with) look = _v.set(c.with.pos.x, c.with.pos.y + (c.with.at && c.with.at.on ? 1.2 : 1.55), c.with.pos.z);
    if (d < 4.2 && level && !p.dead && f < 1.7 && !asleep) { if (c.nod === 0) c.nod = 0.001; c.nod += dt; if (c.nod < 3.2 || post) { look = p.headPos(_v); if (post) { if (c.nodT < 0 && c.nod > 0.4) c.nodT = G.t; } else { const k = c.nod > 0.45 && c.nod < 1.1 ? Math.sin(sat((c.nod - 0.45) / 0.65) * Math.PI) : 0; look.y -= k * d * 0.32; } } } else if (d > 8) { c.nod = 0; c.nodT = -99; }
    if (c.scared > 0) { look = p.headPos(_v); does = asleep ? does : 'start'; }
    if (c.spoken && S && !S.on) { look = p.headPos(_v); does = c.scared > 0 ? does : 'stand'; }   /* and faces you (Session 3787) */
    if (this.row.stare && !asleep && d < 9 && this.row.stare(p)) look = p.headPos(_v);   /* (something about you they cannot help looking at) */
    c.doing = does || (c.load ? 'box' : c.carry === 'tray' ? 'tray' : null);
    const tool = does === 'hammer', drill = does === 'drill', walk = !!c.path, vx = c.fresh ? 0 : (walk ? c.vx : 0) + (c.sx || 0), vz = c.fresh ? 0 : (walk ? c.vz : 0) + (c.sz || 0), v = Math.hypot(vx, vz), k = v > 2 ? 2 / v : 1, live = rest && c.k > 0.35;
    s.x = c.pos.x; s.y = c.pos.y; s.z = c.pos.z; s.yaw = c.yaw; s.vx = live ? 0 : vx * k; s.vz = live ? 0 : vz * k; s.armed = post || tool || drill; s.look = look; s.rest = rest;
    s.mark = tool && S && S.mark ? onTop(S.mark, S.top, c.sc) : null; s.iron = tool ? IRON.thick : 0; s.gesture = c.pointing && !post ? c.pointing : post ? bearing(c) : live ? null : tool ? (c.anim.draw < 1 ? null : 'hammer') : POSES[c.doing] && !(tool && c.anim.draw < 1) ? c.hands : null;
    /* the first frame of one set down in their place: settled at once, not seen easing into it */
    if (c.fresh) { c.fresh = false; if (s.armed) c.anim.draw = 1; for (let i = 0; i < 5; i++) c.anim.update(0.12, s); }
    c.anim.update(dt, s); hold(c); if (c.o.each) c.o.each(c, dt, p, this);
  }

  /* the street door standing open for whoever goes in or out by it: what is seen past it is the light of the hour */
  leaf(dt) {
    let a = this.ajar; if (!a) { if (!this.open) return; const g = new THREE.Group(), d = this.row.door, pl = new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0); a = this.ajar = { g, k: 0, dark: new THREE.Mesh(pl, new THREE.MeshBasicMaterial({ fog: false })), leaf: new THREE.Mesh(pl, new THREE.MeshLambertMaterial({ color: 0x4a3524, side: THREE.DoubleSide })) }; a.dark.scale.set(d.w, d.h, 1); a.dark.position.x = -d.w / 2; a.leaf.position.set(-d.w / 2, 0, 0.02); g.add(a.dark, a.leaf); g.position.set(d.x - Math.sin(d.yaw) * 0.04, 0.02, d.z - Math.cos(d.yaw) * 0.04); g.rotation.y = d.yaw + Math.PI; this.root.add(g); }
    a.k = damp(a.k, this.open ? 1 : 0, this.open ? 6 : 3.5, dt); a.g.visible = a.k > 0.02; if (!a.g.visible) return; const t = a.k * 1.45, d = this.row.door; a.leaf.scale.set(d.w, d.h, 1); a.leaf.rotation.y = -t; a.dark.material.color.setRGB(DAY.col.x * 0.42 * DAY.k + 0.01, DAY.col.y * 0.42 * DAY.k + 0.009, DAY.col.z * 0.42 * DAY.k + 0.012);
  }
}
const WORKS = new Set(['hammer', 'fire']);   /* between these a smith carries the iron (actors/hotiron.js) */
G.roomfolk = new RoomFolk(); G.actors.push(G.roomfolk);
