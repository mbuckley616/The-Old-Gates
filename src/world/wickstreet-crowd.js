/* global THREE */
// Hearthwick's street, its people as they go about (Session 3980): Ironhaven's crowd (world/ironhaven-folk-crowd.js, whose head says how it works) with a plan of its own
// (wickstreet-plan.js), and what only these do: two who meet stop and nod; one goes round with a light, and what he has lit is read off the hour, as he is; a coat is taken off
// its rail, tried and hung back; two doors stand open by the hour; and a dog goes where its man goes. They nod and have no lines, and nothing of them is saved.
// `G.wickstreet.crowd.on = false` puts them away, for a check. Fetched by world/wickstreet.js once the cities' files are in: nothing else may import it.
import { G } from '../game/ctx.js';
import { town } from '../game/wick.js';
import { BUSY, CARRY, POSE, Townsfolk } from './ironhaven-folk-crowd.js';
import { MORE } from './ironhaven-folk-body.js';
import { DogBody } from '../render/dogbody.js';
import { damp, dampAngle, sat, smooth } from '../core/util.js';
import { heightAt, region } from './land.js';
import { joined } from '../actors/emptyhand.js'; import { AT, POSTS } from './hearthwick.js';
import { pick } from './wicklanterns.js';
import { FORD, OPEN, PEOPLE, PLACES, RAIL, WAYS } from './wickstreet-plan.js';
import './godric.js';

const HOUR = 100, TOWNS = ['before', 'sell', 'keep'], face = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z)), within = (h, a, b) => h >= a && h < b;
/* a turn with the coat, in seconds: taken down, held up, hung back, thought about */
const TRY = 15, coatAt = () => { const u = (G.t % TRY) / TRY; return { u, got: smooth(0.07, 0.1, u) * (1 - smooth(0.7, 0.73, u)), held: smooth(0.1, 0.2, u) * (1 - smooth(0.6, 0.7, u)), up: smooth(0, 0.07, u) * (1 - smooth(0.73, 0.79, u)) }; };

/* what the hands do */
POSE.wick_sell = (P, t, c) => { const k = smooth(-0.1, 0.5, Math.sin(t * 0.31 + c.i)); if (k < 0.02) { POSE.arms(P); return; } const a = 0.12 * Math.sin(t * 1.3); P.rw = P.lw = 1; P.rh.set(0.2 + a, 1.08, -0.42); P.lh.set(-0.16 + a * 0.5, 1.06, -0.4); P.rd.set(0, -0.3, -1); P.lean = 0.1; P.head = -0.24; };
POSE.wick_rail = (P, t) => { P.rw = P.lw = 1; P.rh.set(-0.07, 1.0, -0.24); P.lh.set(0.07, 1.0, -0.25); P.rd.set(-1, -0.2, 0); joined(P, 1); P.head = -0.34 + 0.05 * Math.sin(t * 0.3); P.lean = 0.05; };
POSE.wick_gate = (P, t) => { P.rw = P.lw = 1; const s = 0.05 * Math.sin(G.t * 0.9); P.rh.set(0.14 + s, 1.24, -0.34); P.lh.set(-0.12 + s, 1.24, -0.34); P.rd.set(0, -0.6, -0.8); P.lean = 0.14; P.head = 0.04 * Math.sin(t * 0.7); };
POSE.wick_coat = (P) => { const { u, held, up } = coatAt(); if (up < 0.02) { POSE.arms(P); P.head = -0.1; return; } P.rw = P.lw = up; const y = 1.64 - 0.3 * held, arc = Math.sin(held * Math.PI) * 0.12; P.lh.set(-0.6 + 0.41 * held, y, -0.06 - 0.32 * held - arc); P.rh.set(-0.26 + 0.45 * held, y, -0.18 - 0.2 * held - arc); P.rd.set(-1, 0.12, -0.2); P.twist = 0.3 * (1 - held) + 0.3 * held * Math.sin(u * 26); P.head = -0.36 * held; };
/* the pole up to a lamp in the street; a hand to one on a sill */
POSE.wick_light = (P) => { P.rw = 1; P.rh.set(0.12, 1.3, -0.36); P.rd.set(0, 0.6, -0.8); P.head = 0.34; };
POSE.wick_sill = (P) => { P.rw = 1; P.rh.set(0.1, 1.26, -0.46); P.rd.set(0, 0, -1); P.lean = 0.08; };
const HANDED = new Set(['wick_light', 'wick_sill']);
MORE.wick_pole = (B, w, bar, drum) => { bar([0, -0.6, 0], [0, 1.12, 0], 0.014, 0x5c4630); bar([0, 1.1, 0], [0, 1.2, -0.05], 0.007, 0x2c2c30, 4); drum(0, 1.17, 1.23, -0.05, 0.016, 0.022, 0xe0d6b8, 6); };
CARRY.wick_pole = { at: [0.23, 1.04, -0.17], rot: [0.42, 0, 0], hand(P) { P.rw = 1; P.rh.set(0.23, 1.06, -0.17); P.rd.set(0, 0.6, -0.6); } };

/* the plan, with what the town itself has to say put in: the road, the lamps, the inn's door */
function plan() {
  const P = {}, rounds = {}; for (const k in PLACES) P[k] = { ...PLACES[k] }; const Z = G.Zones.deepwood;
  for (const k in P) { const q = P[k]; if (q.ground) q.y = heightAt(q.x, q.z); if (q.y === 'deck') q.y = Z.groundAt(q.x, q.z, heightAt(q.x, q.z) + 2.4); }
  { const [x, z] = AT.inn.yard, a = [x - 0.3, z + 1.5], b = [x + 0.75, z + 1.95]; P.yarddoor = { x: a[0], z: a[1], to: b, via: [[353.2, 373.2]] }; P.yarddoor2 = { x: b[0], z: b[1], to: a, via: [[353.4, 374]] }; }
  POSTS.forEach((q, i) => { const dx = (q.lamp.x - q.x) / 0.55, dz = (q.lamp.z - q.z) / 0.55, x = q.lamp.x + dx * 0.42, z = q.lamp.z + dz * 0.42; P['post' + i] = { x, z, to: [q.x, q.z], light: true }; });
  pick().forEach((s, i) => { const f = (d) => [s.x - Math.sin(s.yaw) * d, s.z - Math.cos(s.yaw) * d], [x, z] = f(0.62); P['sill' + i] = { x, z, to: [s.x, s.z], via: [f(1.5)], light: true }; });
  /* the round: from the east end of the street to the west, at dusk and again before it is light */
  const order = (k) => Object.keys(P).filter((id) => id.startsWith(k)).sort((a, b) => P[b].x - P[a].x), stops = (t) => order(t === 'keep' ? 'sill' : 'post');
  const people = PEOPLE.map(([home, look, day, more]) => {
    if (!more.round) return [home, look, day, more]; const S = stops(more.round[0]), does = more.round[0] === 'keep' ? 'wick_sill' : 'wick_light', D = S.map((id) => [more.round[0] === 'keep' ? 5.75 : 6.0, id, does]).concat([[7.6, 'home']]);
    for (const d of day) if (d[0] === 'round') D.push(...S.map((id) => [more.round[0] === 'keep' ? 16.25 : 17.2, id, does])); else D.push(d);
    for (const t of more.round) rounds[t] = new Set(S); return [home, look, D, { ...more, only: more.round, tag: 'light', loaded: ['post', 'sill'] }];
  });
  const R = region().roads.main.filter((q) => q.x > 226 && q.x < 404 && q.z > 300 && q.z < 460), road = (a, b) => R.filter((q, i) => q.x > a && q.x < b && (i % 3 === 0 || q.x < a + 3 || q.x > b - 3)).map((q) => [q.x, q.z]);
  return { rounds, plan: { pre: 'wick', where: 'deepwood', name: 'hearthwick:street-folk', aside: [1.1, -1.1], most: [8, 12, 14], WAYS: [['the road', road(FORD[1], 404), 3.6], ['the road, west', road(226, FORD[0]), 3.2], ...WAYS], PLACES: P, PEOPLE: people, DECKS: [[295, 302.6, 370.2, 371.8, P.bridge.y + 0.3]], rounds: 'deepwood', guards: false,
    doors: () => { const out = {}; for (const id in AT.homes) { const h = AT.homes[id], ux = h.at[0] - h.out[0], uz = h.at[1] - h.out[1], y = Z.groundAt(h.at[0], h.at[1], heightAt(h.at[0], h.at[1]) + 1.4), k = new THREE.Color(h.ink || 0x4b3420); out[id] = { x: h.at[0] + ux * 0.2, z: h.at[1] + uz * 0.2, y, hide: true, via: [h.at, h.out], yaw: h.yaw + Math.PI, leaf: { x: h.at[0] + ux * 0.36, z: h.at[1] + uz * 0.36, y, yaw: h.yaw + Math.PI, w: 1.0, h: 2.04, paint: [k.r, k.g, k.b] } }; } return out; } } };
}

/* the old man's dog: behind him as he goes, at his feet where he stops, and before his door when he is in */
class Dog extends DogBody {
  constructor(root) { super(root, 'hearthwick:dog', 'grey'); }
  update(dt, man, hour, leap, home) {
    const p = G.player.pos; let tx, tz, does; this.m.visible = !(man.hide && (hour > 21 || hour < 6)); if (!this.m.visible) { this.set = false; return; }
    if (man.hide) { tx = home.via[1][0] + 0.9; tz = home.via[1][1] - 0.2; does = 'nap'; }
    else { const s = Math.sin(man.yaw), c = Math.cos(man.yaw), seat = man.there && man.does === 'sit', b = seat ? -0.72 : man.there ? -0.15 : 1.15, w = seat ? 0.78 : man.there ? 0.85 : 0.35;   /* (sitting, clear of the bench's end) */ tx = man.pos.x + s * b + c * w; tz = man.pos.z + c * b - s * w; does = !man.there ? 'go' : man.does === 'sit' ? 'nap' : 'sit'; }
    if (!this.set || leap) { this.set = true; this.x = tx; this.z = tz; this.v = 0; this.y = G.Zones.deepwood.groundAt(tx, tz, heightAt(tx, tz) + 1.4); this.yaw = man.yaw; }
    const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz), go = d > (this.v > 0.1 ? 0.15 : 0.55), pd = Math.hypot(p.x - this.x, p.z - this.z), K = this.k; this.v = damp(this.v, go ? Math.min(3.2, 0.3 + d * 1.5) : 0, 5, dt);
    if (go) { this.yaw = dampAngle(this.yaw, face(0, 0, dx, dz), 6, dt); const s = Math.min(d, this.v * dt); _q.x = this.x + dx / d * s; _q.z = this.z + dz / d * s; G.Zones.deepwood.resolve(_q, 0.2, this.y + 0.3, 0.6); this.x = _q.x; this.z = _q.z; }
    this.y = damp(this.y, G.Zones.deepwood.groundAt(this.x, this.z, this.y + 0.3), 12, dt);
    const near = pd < 2.6 && !G.player.dead, still = !go; K.sit = damp(K.sit, still && (does === 'sit' || near) ? 1 : 0, 4, dt); K.lie = damp(K.lie, still && does === 'nap' && !near ? 1 : 0, 3, dt); K.wag = damp(K.wag, near ? 1 : 0, 4, dt); K.go = damp(K.go, this.v > 0.2 ? 1 : 0, 8, dt);
    let hy = near ? face(this.x, this.z, p.x, p.z) - this.yaw : Math.sin(G.t * 0.31) * 0.6 * K.sit; hy = Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(hy), Math.cos(hy)))); this.look = damp(this.look, hy * (1 - K.lie), 5, dt);
    if (Math.hypot(p.x - this.x, p.z - this.z) < 140) this.draw();
  }
}
const _q = { x: 0, z: 0 }, _v = new THREE.Vector3(), _w = new THREE.Vector3(), _x = new THREE.Vector3(), _e = new THREE.Quaternion(), _f = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);

export class Streetfolk extends Townsfolk {
  constructor(B, zone) {
    const { plan: P, rounds } = plan(); super(B, zone, P); this.rounds = rounds; this.lights = {}; this.met = new Map(); const by = (tag) => this.people.filter((c) => c.o.tag === tag);
    for (const c of by('light')) for (const t of c.o.only) this.lights[t] = c; [this.child] = by('child'); [this.trier] = by('coat'); [this.seller] = by('seller'); this.dog = new Dog(this.root); this.hem = { set: false };
  }
  here(c, t = town()) { return !c.o.only || c.o.only.includes(t); }
  place(c, hour) { const q = super.place(c, hour); if (q && !this.here(c)) q.hide = true; return q; }
  /* whether he has been to a lamp: lit from when he is at it in the evening until he is at it again in the morning. Kept up by the player on his way, he is late, and so is the light */
  litAt(id) {
    const c = this.lights[town()]; if (!c) return false; const w = c.when || (c.when = {}); if (!w[id]) { const L = c.legs.filter((g) => g.to === id).map((g) => g.at + this.way(c, g).total / c.pace / HOUR + 0.013); w[id] = [Math.min(...L), Math.max(...L)]; }
    const h = G.sky.hour - c.late / c.pace / HOUR; return h >= w[id][1] || h < w[id][0];
  }
  make(c) {
    super.make(c); const up = c.anim.update;
    c.hands = (P, t) => { if (c.hand) c.hand(P, t, c); if (c.dy) { P.rh.y += c.dy; P.lh.y += c.dy; } for (const q of c.things) if (q.held && !(q.kind === c.o.carry && (this.bare(c) || HANDED.has(c.there && c.does)))) q.k.hand(P); };
    c.anim.update = function (dt, s) { if (c.greet && c.greet.with.y !== undefined) { const o = c.greet.with, u = c.greet.t; s.look = _v.set(o.pos.x, o.y + 1.56 * o.look.h - 0.42 * Math.sin(sat((u - 0.35) / 0.6) * Math.PI), o.pos.z); } up.call(this, dt, s); };
    return c;
  }
  bare(c) { const L = c.o.loaded; return !!L && !L.some((k) => c.leg && c.leg.to.replace(/\+\d+$|(?<=post|sill)\d+$/, '') === k); }
  body(c, dt, p, night) {
    super.body(c, dt, p, night); if (!c.o.carry) return; const q = c.things.find((k) => k.kind === c.o.carry); if (!q) return; const at = c.there && c.does;
    if (this.bare(c)) q.m.visible = false; if (q.kind === 'wick_pole') { if (at === 'wick_light') { q.m.position.set(0.12, 1.28, -0.34); q.m.rotation.set(-0.03, 0, 0); } else if (at === 'wick_sill') { q.m.position.set(0.24, 0.62, 0.02); q.m.rotation.set(0.06, 0, 0); } }
    if (q.kind === 'sack' && at === 'lift') q.m.visible = false;
  }
  /* two who come toward one another stop a moment and nod, and go on: once a quarter of a minute at most for each. What it costs them they make up */
  mind(dt, p) {
    super.mind(dt, p); const P = this.people;
    for (const c of P) { if (c.shy > 0) c.shy -= dt; if (!c.greet) continue; c.greet.t += dt; if (c.greet.t > 1.5 || c.hide || c.greet.with.hide || c.scared > 0) { c.greet = null; c.shy = 16; } else if (!c.there) { c.wait = true; c.late += dt * c.pace; } }
    for (let i = 0; i < P.length; i++) { const a = P[i]; if (a.hide || a.greet || a.shy > 0 || a.there || a.scared > 0 || a.d > 60) continue; for (let j = 0; j < P.length; j++) { const b = P[j]; if (i === j || b.hide || b.greet || b.shy > 0 || b.scared > 0 || (b.there && BUSY.has(b.does) && b.does !== 'sit')) continue; const x = b.gx - a.gx, z = b.gz - a.gz, d = Math.hypot(x, z); if (d > 2.5 || d < 0.6) continue;
      if (x * a.dx + z * a.dz < d * 0.35 || (!b.there && a.dx * b.dx + a.dz * b.dz > -0.2)) continue; a.greet = { with: b, t: 0 }; b.greet = { with: a, t: 0 }; this.nods = (this.nods || 0) + 1; break; } }
  }
  update(dt) {
    const leap = this.hour < 0 || Math.abs(((G.sky.hour - this.hour + 36) % 24) - 12) > 0.05; super.update(dt); if (!this.root.visible) return; const h = G.sky.hour, p = G.player.pos;
    if (leap) for (const c of this.people) { c.greet = null; c.shy = 0; }
    for (const [id, hours] of OPEN) if (hours.some(([a, b]) => within(h, a, b))) { const d = this.doors[id].leaf; if (Math.hypot(d.x - p.x, d.z - p.z) < 90) this.openDoor(d, 0.75); }
    const man = this.lights[town()]; if (man) this.dog.update(dt, man, h, leap, this.doors[man.home]); this.coat(dt);
  }
  /* the end coat of Godric's rail (world/hungcoat.js), in the hands of whoever is trying it: hung from the two fists where they are, its hem coming after them */
  coat(dt) {
    const c = this.trier, T = G.godric && G.godric.T, m = T && T.last; if (!m) return; const y0 = heightAt(RAIL.x, RAIL.z) + RAIL.up - 0.03, on = c.there && !c.hide && c.near && c.rig && c.scared <= 0, u = on ? coatAt() : null, k = u ? u.got : 0, W = this.hem;
    { const F = c.rig && c.rig.person && c.rig.person.fig && c.rig.person.fig.F; if (F && F.curl) F.curl.Rx = F.curl.Lx = u && u.up > 0.7 ? 1 : undefined; }   /* (his fists shut on it) */
    m.position.set(RAIL.x, y0, RAIL.z); m.rotation.set(0, RAIL.yaw, 0); if (k <= 0) { W.set = false; T.end.hang({}); return; }
    const hand = (n, v) => { const b = c.rig.bones['hand' + n]; b.updateWorldMatrix(true, false); return v.set(0, -0.085, -0.012).applyMatrix4(b.matrixWorld); }; hand('L', _v); hand('R', _w); const dx = _w.x - _v.x, dy = _w.y - _v.y, dz = _w.z - _v.z, wide = Math.hypot(dx, dz) || 0.3;
    _f.setFromAxisAngle(UP, Math.atan2(dx, dz)); _v.add(_w).multiplyScalar(0.5); _v.y += 0.012; m.position.lerp(_v, k); _e.setFromAxisAngle(UP, RAIL.yaw); m.quaternion.copy(_e.slerp(_f, k));
    /* the hem: a weight on the end of a string */
    const p = m.position; if (!W.set || dt > 0.3) { W.set = true; W.x = p.x; W.z = p.z; W.vx = W.vz = 0; } for (let i = 0; i < 3; i++) { const h = Math.min(dt, 0.06) / 3; W.vx += ((p.x - W.x) * 26 - W.vx * 2.6) * h; W.vz += ((p.z - W.z) * 26 - W.vz * 2.6) * h; W.x += W.vx * h; W.z += W.vz * h; }
    let ox = W.x - p.x, oz = W.z - p.z; const o = Math.hypot(ox, oz); if (o > 0.34) { ox *= 0.34 / o; oz *= 0.34 / o; W.x = p.x + ox; W.z = p.z + oz; } _x.set(ox, 0, oz).applyQuaternion(_e.copy(m.quaternion).invert());
    T.end.hang({ held: k, wide: Math.max(0.1, Math.min(0.24, wide / 2)), tip: Math.max(-0.6, Math.min(0.6, dy / wide)) * k, sx: _x.x, sz: _x.z });
  }
}
