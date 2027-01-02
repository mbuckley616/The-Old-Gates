/* global THREE */
// The people of the vale: each at their work, each with a face of their own, each turning to look when you come near.
import { G, say, WALL } from '../game/ctx.js';
import { Actor, yawTo } from './actor.js';
import { buildHuman, heldItem } from './rig.js';
import { person } from './people.js';   /* which body a person has (Session 3610) */
import { HumanAnim } from './anim.js';
import { FOLK, roomAt, TOWN, WORK, HOUSES } from '../world/layout.js';
import { ROADS, FIELDS, heightAt } from '../world/land.js';
import { Zones } from '../world/collide.js';
import { Errand, IRON, waiting } from './hotiron.js';   /* what a smith strikes (Session 4019) */
import { Talk } from '../game/quests.js';
import { damp, dampAngle, TAU, rng, drain } from '../core/util.js';
import { porchOf, hop, settle, giveWay, Slip, wet } from './folk-day.js'; import { FAIR, TRADERS, fair } from '../world/market.js';   /* market day (Session 3594) */   /* the ten's days (Session 3588) */

const _a = new THREE.Vector3();
// where in a swing of the smith's hammer it lands (the pose's `up` falls from 0.6 to 0.72: anim.js)
const STRIKE = 0.72;
const CROWN = { skin: 0xc09674, hair: 0x2a1c14, tunic: 0x8c1d19, surcoat: 0x7a1a16, mantle: 0x6e1713, armour: 0x42464c, sleeve: 0x3e4248, trousers: 0x2a2626, boots: 0x241a14, leather: 0x2a1c12, trim: 0xb08a2e, pauldron: 0x5a5e65, bracer: 0x3e3a34, glove: 0x3a2a1a, hood: 0x44484e, helm: 'nasal', helmC: 0x62676e, helmTrim: 0xb08a2e, gauntlet: 0x42464c, greaves: 0x50545a, greavesTrim: 0x666b72 };
export const LOOKS = {
  bram: { fair: 0.3, skin: 0xb88660, hair: 0x6a6a68, hairStyle: 'short', beard: 0x6e6e6a, tunic: 0x6a4630, sleeve: 0x8a7a64, trousers: 0x2e2a26, boots: 0x2a1c12, leather: 0x241810, apron: 0x33261a, bracer: 0x3a2a1a, bulk: 1.18, shoulders: 1.12, skirt: 'tunic' },
  edna: { fair: 0.45, woman: true, skin: 0xc9a488, hair: 0xcfcfc8, hairStyle: 'bun', tunic: 0x4a5a50, dress: 0x4a5a50, sleeve: 0x8a8a78, trousers: 0x2a2a26, boots: 0x2a1c12, leather: 0x4a3a2a, trim: 0x33403a, skirt: 'long', bulk: 0.92, shoulders: 0.92 },
  mira: { fair: 0.8, woman: true, skin: 0xd0a482, hair: 0x7a3c1c, hairStyle: 'tail', tunic: 0x3c6054, dress: 0x3c6054, sleeve: 0xd8d0bc, trousers: 0x2a2a26, boots: 0x2a1c12, leather: 0x3a2a1a, trim: 0x2a443c, apron: 0xd8d0bc, skirt: 'long', bulk: 0.9, shoulders: 0.9 },
  barnaby: { fair: 0.35, skin: 0xc4926c, hair: 0x3a2a1a, hairStyle: 'short', beard: 0x3a2a1a, tunic: 0x80602c, sleeve: 0xb8a888, trousers: 0x3a3026, boots: 0x2a1c12, leather: 0x2a1c12, trim: 0xa88a3a, bulk: 1.26, shoulders: 1.02, skirt: 'tunic' },
  oswin: { fair: 0.4, skin: 0xc8a080, hair: 0x4a4a48, tunic: 0x5c5648, dress: 0x5c5648, sleeve: 0x5c5648, trousers: 0x2a2a26, boots: 0x2a2018, leather: 0x8a7a50, trim: 0x4a4438, hood: 0x565042, skirt: 'long' },
  sera: { fair: 0.6, woman: true, skin: 0xc49470, hair: 0x8a5a2a, hairStyle: 'tail', tunic: 0x3a4a5a, armour: 0x4c4e56, sleeve: 0x3a4a5a, trousers: 0x2a2826, boots: 0x241a14, leather: 0x241a14, trim: 0x7a6a3a, pauldron: 0x62656c, bracer: 0x3c3e44, glove: 0x2a2018, bulk: 0.96, shoulders: 0.96, skirt: 'tunic' },
  nessa: { fair: 0.75, woman: true, skin: 0xcc9e7c, hair: 0x2a1a10, hairStyle: 'bun', tunic: 0x7c3a32, dress: 0x7c3a32, sleeve: 0xd8ceb8, trousers: 0x2a2a26, boots: 0x2a1c12, leather: 0x2a1c12, trim: 0x5a2a24, apron: 0xcfc6ae, skirt: 'long', bulk: 1.02, shoulders: 0.94 },
  corwin: { fair: 0.7, skin: 0xb48a68, hair: 0x18140f, hairStyle: 'long', beard: 0x18140f, tunic: 0x3c2a5c, sleeve: 0x2a2030, trousers: 0x201c22, boots: 0x1c1410, leather: 0x1c1410, trim: 0xc49a3a, bracer: 0x1c1410, glove: 0x1c1410, bulk: 0.96, skirt: 'tunic' },
  tom: { fair: 0.45, skin: 0xb98660, hair: 0x8a6a3a, hairStyle: 'short', beard: 0x8a6a3a, tunic: 0x6c6c44, sleeve: 0xb0a484, trousers: 0x4a3c2a, boots: 0x2a1c12, leather: 0x3a2a1a, trim: 0x55552f, bulk: 1.06, skirt: 'tunic' },
  finn: { fair: 0.6, skin: 0xd2a684, hair: 0xa8642a, hairStyle: 'short', tunic: 0x5a7a8a, sleeve: 0xc8bea4, trousers: 0x4a3c2a, boots: 0x3a2818, leather: 0x3a2a1a, trim: 0x44606c, headScale: 1.34, child: 9, kid: 0, bulk: 0.9, skirt: 'tunic' },
  captain: { ...CROWN, hood: undefined, helm: undefined, hair: 0x3a3a38, hairStyle: 'short', beard: 0x3a3a38, bulk: 1.08, shoulders: 1.06 },
  guard: CROWN,
};
export const SCALE = { finn: 0.66, edna: 0.93, mira: 0.95, nessa: 0.96, bram: 1.03, captain: 1.02 };
const ARMED = { bram: 'hammer' /* (in his fist at the anvil, and at his belt; Session 3973) */, sera: 'ironsword', captain: 'crownlong', guard: 'crownsword' };

export class Folk extends Actor {
  constructor(id, f) {
    super({ id, team: 'folk', name: f.name, x: f.x, z: f.z, yaw: f.yaw, hp: 999, scale: SCALE[id] || 1 });
    const key = f.plain ? 'guard' : id;
    this.title = f.title || ''; this.home = { x: f.x, z: f.z, yaw: f.yaw }; this.gesture = f.gesture || null; this.mark = f.mark || null; /* (what a smith strikes: actors/hammering.js) */ this.wander = f.wander || 0; this.talkId = key; this.plain = !!f.plain;
    /* where each walks is its own stream too: a villager can stand in a fight's way */
    const T = this.turns = rng('walk:' + id);
    this.rig = person(LOOKS[key] || LOOKS.tom); this.anim = new HumanAnim(this.rig, { scale: this.scale, r: T });
    if (ARMED[key]) this.anim.hold(heldItem(ARMED[key]), null);
    if (f.fire) this.errand = new Errand(this, f.fire, f.fire[2]);
    this.goal = null; this.goalT = T() * 4; this.turnT = 0; this.rig.root.visible = false; G.scene.add(this.rig.root);
  }
  update(dt) {
    const p = G.player, d = this.dist(p), near = this.zone === G.zone && d < 130;
    if (this.errand && (!near || this.away)) this.errand.hide();
    if (this.away) { this.rig.root.visible = false; return; }   /* a fighting body stands in for him (actors/crown.js; Session 3515) */
    if (this.day && !this.day.step(dt)) { if (this.errand) this.errand.hide(); return; }   /* at anything but their own work, the day has them (actors/folk-day.js; Session 3588) */
    this.rig.root.visible = near; if (!near) return;
    if (this.sits) { this.sits(dt, d); return; }   /* one who does not get up (world/act-one-people.js; Session 3700) */
    const talking = Talk.id && Talk.npc === this; let gesture = this.gesture, look = null, sp = 0; const off = this.errand && !talking ? this.errand.out(dt, d) : null;
    if (talking) { this.yaw = dampAngle(this.yaw, this.yawTo(p), 6, dt); gesture = this.pointing /* (showing the way: game/askway.js) */ || 'talk'; look = p.headPos(_a); this.goal = null; }
    else if (this.watch) { look = d < 2.4 ? p.headPos(_a) : this.watch; gesture = d < 3 ? null : this.points || null; this.yaw = dampAngle(this.yaw, d < 2.4 ? this.yawTo(p) : this.home.yaw, 3, dt); this.goal = null; }   /* stood in the street to look at something (world/act-stir.js; Session 3799) */
    else if (off) { gesture = off; }   /* to his fire with the iron, and back (actors/hotiron.js) */
    else if (this.wander) {
      this.goalT -= dt;
      if (this.day && this.day.soon()) { this.goalT = 1; if (Math.hypot(this.pos.x - this.home.x, this.pos.z - this.home.z) > 0.8) this.goal = this.home; }   /* called home (Session 3588) */
      if (this.goalT <= 0) { const T = this.turns; this.goalT = 2.5 + T() * 5; const a = T() * TAU, r = 2 + T() * this.wander; this.goal = T() < 0.75 ? { x: this.home.x + Math.cos(a) * r, z: this.home.z + Math.sin(a) * r } : null; }
      if (this.goal) { const dx = this.goal.x - this.pos.x, dz = this.goal.z - this.pos.z, l = Math.hypot(dx, dz); if (l < 0.5) this.goal = null; else { sp = 3.1; this.yaw = dampAngle(this.yaw, Math.atan2(-dx, -dz), 7, dt); } }
      if (d < 5) { look = p.headPos(_a); if (!this.goal) this.yaw = dampAngle(this.yaw, this.yawTo(p), 3, dt); }
    } else {
      if (d < 7) { look = p.headPos(_a); if (d < 3.2 && !this.gesture) this.yaw = dampAngle(this.yaw, this.yawTo(p), 2.5, dt); else this.yaw = dampAngle(this.yaw, this.home.yaw, 2, dt); }
      else this.yaw = dampAngle(this.yaw, this.home.yaw, 2, dt);
      if (d < 4 && this.gesture === 'hammer') gesture = this.errand ? this.still || (this.still = waiting(this.mark)) : null;
    }
    if (!off) { this.vel.x = damp(this.vel.x, this.fx * sp, 8, dt); this.vel.z = damp(this.vel.z, this.fz * sp, 8, dt); }
    this.physics(dt);
    // people are solid enough not to be walked through
    if (d < 0.8 && !p.dead && Math.abs(p.pos.y - this.pos.y) < 1.5) { const k = (0.8 - d) / (d || 1); p.pos.x += (p.pos.x - this.pos.x) * k; p.pos.z += (p.pos.z - this.pos.z) * k; }
    const s = this.st;
    s.x = this.pos.x; s.y = this.pos.y; s.z = this.pos.z; s.yaw = this.yaw; s.vx = this.vel.x; s.vz = this.vel.z; s.vy = 0; s.mode = 'move'; s.u = 0; s.armed = gesture === 'hammer'; s.block = false; s.action = null; s.gesture = gesture; s.mark = this.mark; s.iron = this.errand ? IRON.thick : 0; s.look = look;
    this.anim.update(dt, s); if (this.errand) this.errand.draw(gesture);
    /* the forge at work (Session 3245): the anvil rings as the hammer lands, at STRIKE of each swing (anim.js draws the
       swing off the same clock), and is not heard while he has stopped to look at you. Through a wall, WALL of it */
    if (gesture === 'hammer') {
      const k = (this.anim.t * 0.9) % 1, was = this.swing ?? k; this.swing = k;
      if (k >= was ? was < STRIKE && k >= STRIKE : was < STRIKE || k >= STRIKE) { if (this.room === undefined) this.room = roomAt(this.pos.x, this.pos.z)?.id ?? null; say('anvil', this.pos, this.room === (G.here ?? null) ? 1 : WALL); }
    } else this.swing = undefined;
  }
}
/* The townsfolk's day (backlog 3.3, the bodies' half; Session 3314). Where one of them is, and what it is doing, is
   worked out from the hour alone: its `day` (world/layout.js) says when it leaves for where, the way there is found once
   along the roads, and the hour says how far along it is. So a reload, a jump or a rest finds each where the day has
   put them, and two players in one world would see them in the same place. Nothing is saved and nothing is rolled
   that decides anything: their looks come from their own streams. Indoors in a house with no room, they are not drawn */
const PACE = 1.25, PACE_OLD = 0.95;      /* m/s at a walk; a play-second is 1/100 of an hour (render/sky.js: a day is 2400 s) */
let NET = null;
function roadNet() { return NET || drain(netSteps()); }
function* netSteps() {
  const P = [], E = [];
  for (const k in ROADS) { const r = ROADS[k]; for (let i = 0; i < r.length; i++) { P.push(r[i]); E.push([]); if (i) { const a = P.length - 2, b = P.length - 1, l = Math.hypot(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z); E[a].push([b, l]); E[b].push([a, l]); } } }
  /* where two roads meet: the points of each within 2.5 m of the other are joined */
  for (let i = 0; i < P.length; i++, i & 31 || (yield)) for (let j = i + 2; j < P.length; j++) { const l = Math.hypot(P[i].x - P[j].x, P[i].z - P[j].z); if (l < 2.5 && !E[i].some((e) => e[0] === j)) { E[i].push([j, l]); E[j].push([i, l]); } }
  return (NET = { P, E });
}
function nearest(x, z) { const { P } = roadNet(); let b = 0, bd = 1e9; for (let i = 0; i < P.length; i++) { const d = (P[i].x - x) ** 2 + (P[i].z - z) ** 2; if (d < bd) { bd = d; b = i; } } return b; }
function along(a, b) {
  const { P, E } = roadNet(), D = new Float64Array(P.length).fill(1e18), from = new Int32Array(P.length).fill(-1), done = new Uint8Array(P.length);
  D[a] = 0;
  for (;;) { let u = -1, m = 1e18; for (let i = 0; i < P.length; i++) if (!done[i] && D[i] < m) { m = D[i]; u = i; } if (u < 0 || u === b) break; done[u] = 1; for (const [v, l] of E[u]) if (D[u] + l < D[v]) { D[v] = D[u] + l; from[v] = u; } }
  const out = []; for (let u = b; u >= 0; u = from[u]) out.push(P[u]); return out.reverse();
}
/* a place's way in from the road, outermost first, and where it is stood at the end */
const XZ = (q) => ({ x: q[0], z: q[1] });
function porch(where) {
  const F = G.built.fronts, mine = porchOf(where); if (mine) return mine;
  if (F[where]) { const f = F[where], rm = HOUSES.find((h) => h.id === where)?.room; return { way: [XZ(f.out), XZ(f.at)], hide: !rm, yaw: f.yaw + Math.PI }; }
  let w = WORK[where]; if (!w) return null;
  if (w.room) { const f = F[w.room]; return { way: [XZ(f.out), XZ(f.at), XZ(f.in), ...(w.via || []), w], yaw: w.yaw, room: w.room, door: XZ(f.at) }; }
  if (w.field !== undefined) {
    /* the gap in a field's north wall is 0.42 to 0.5 of the way along it (world/build.js): out before it, in past it */
    const q = FIELDS[w.field], c = Math.cos(q.rot), sn = Math.sin(q.rot), L = (lx, lz) => ({ x: q.x + lx * c + lz * sn, z: q.z - lx * sn + lz * c }), gx = -q.hx * 0.08;
    return { way: [...(w.via || []), L(gx, -q.hz - 2.5), L(gx, -q.hz + 2.5), L(w.at[0], w.at[1])], yaw: w.yaw };
  }
  return { way: [...(w.via || []), w], yaw: w.yaw };
}
function route(from, to, home) {   /* `home`: what `post` is, one's own spot */
  const at = (w) => (w === 'post' ? { way: [...(home.via || []), home], yaw: home.yaw } : porch(w)), A = at(from), B = at(to);
  if (from === to) return { way: [B.way[B.way.length - 1]], len: [0], total: 0, yaw: B.yaw, hide: B.hide, from: A.hide, seat: B.seat };
  const a = A.way, b = B.way;
  const s = a[0], e = b[0], pts = [...a.slice().reverse()];
  /* two places a short walk apart on open ground go straight; otherwise by the roads */
  const in1 = hop(from, to); if (in1) { pts.length = 1; pts.push(...in1); b.splice(0, b.length - 1); }   /* from one place to another of the same room, never out of its door and in again */
  else if (Math.hypot(s.x - e.x, s.z - e.z) > 18) { const r = along(nearest(s.x, s.z), nearest(e.x, e.z)); pts.push(...r); }
  pts.push(...b);
  const way = [pts[0]]; for (const q of pts) { const l = way[way.length - 1]; if (Math.hypot(q.x - l.x, q.z - l.z) > 0.3) way.push(q); }
  const len = [0]; for (let i = 1; i < way.length; i++) len.push(len[i - 1] + Math.hypot(way[i].x - way[i - 1].x, way[i].z - way[i - 1].z));
  /* how far along the way its door is passed, into a room at the end or out of one at the start */
  const past = (d) => { let k = 0, bd = 1e9; way.forEach((q, j) => { const e = Math.hypot(q.x - d.x, q.z - d.z); if (e < bd) { bd = e; k = j; } }); return len[k]; };
  return { way, len, total: len[len.length - 1], hide: B.hide, from: A.hide, yaw: B.yaw, room: B.room || A.room || null, inAt: in1 ? 0 : B.door ? past(B.door) : null, outAt: A.door ? past(A.door) : null, seat: B.seat || null, off: A.seat || null, T: B.T, door: B.door || (B.hide ? b[b.length - 1] : null), up: !!B.up, climb: B.up ? 1 : A.up ? -1 : 0 };
}
const TOWN_SKIN = [0xc9966f, 0xb88660, 0xd0a482, 0xa8784f, 0xc49470], TOWN_HAIR = [0x2a1c14, 0x5a3a1e, 0x8a5a2a, 0x3a2a1a, 0x9a7a4a];
const TOWN_CLOTH = [0x8a7a64, 0xb0a484, 0xc8bea4, 0x7a6a54], TOWN_LEGS = [0x3a3026, 0x2e2a26, 0x4a3c2a];
function townLook(i, o) {
  const R = rng('town:' + i), pick = (a) => a[Math.floor(R() * a.length)];
  const L = { skin: pick(TOWN_SKIN), hair: pick(TOWN_HAIR), tunic: 0x6a5a40, sleeve: pick(TOWN_CLOTH), trousers: pick(TOWN_LEGS), boots: 0x2a1c12, leather: 0x3a2a1a, trim: 0x4a3c2a, skirt: 'tunic', bulk: 0.94 + R() * 0.16, shoulders: 0.94 + R() * 0.1, ...o.look };
  if (L.beard === true) L.beard = L.hair; if (L.dress === true) L.dress = L.tunic;
  if (o.old) { L.bulk = 0.9; L.shoulders = 0.9; }
  return L;
}
export class Townsfolk extends Actor {
  constructor(i, o) {
    const w = WORK[o.day[0][1]] || { x: 0, z: 0 };
    super({ id: 'town:' + i, team: 'folk', name: '', x: w.x, z: w.z, hp: 999, scale: o.old ? 0.96 : 0.97 + rng('town:' + i + ':h')() * 0.07 });
    this.o = o; this.old = !!o.old; this.title = ''; this.turns = rng('walk:town:' + i);
    this.rig = person(townLook(i, o)); this.anim = new HumanAnim(this.rig, { scale: this.scale, r: this.turns });
    if (o.tool) this.anim.hold(heldItem(o.tool), null);
    /* a tool is not carried indoors: it is left leaning on the wall by the door, each hand's a little along from the last
       (the critic's note of 19 Dec: two field hands wore their hoes in the inn all evening; Session 3317) */
    this.slot = TOWN.slice(0, i).filter((t) => t.tool).length; this.leant = null;
    /* each leg of the day: [leaves at, the way]. The first leaves from where the last left for */
    const legs = (D) => D.map((d, k) => ({ at: d[0], to: d[1], gesture: d[2] || null, r: route(D[(k + D.length - 1) % D.length][1], d[1]) }));
    this.legs = legs(o.day); const M = o.fair || FAIR.town[i]; this.fair = M ? legs(M) : null;   /* and of market day, for those who have one (world/market.js; Session 3594) */
    this.inside = false; this.rig.root.visible = false; G.scene.add(this.rig.root);
  }
  /* where the hour puts them: the leg they are on, how far along it, and whether that is indoors */
  place(hour) {
    const L = this.fair && fair() ? this.fair : this.legs; let k = L.length - 1; for (let j = 0; j < L.length; j++) if (L[j].at <= hour) k = j;
    const g = L[k], secs = ((hour - g.at + 24) % 24) * 100, m = secs * (this.old ? PACE_OLD : PACE), r = g.r;
    const indoors = (r.inAt !== null && m >= r.inAt) || (r.outAt !== null && m < r.outAt);
    if (m >= r.total) { const q = r.way[r.way.length - 1]; return { x: q.x, z: q.z, yaw: r.yaw, there: true, hide: r.hide, gesture: g.gesture, leg: g, indoors }; }
    let i = 1; while (i < r.len.length - 1 && r.len[i] < m) i++;
    const a = r.way[i - 1], b = r.way[i], t = (m - r.len[i - 1]) / Math.max(1e-6, r.len[i] - r.len[i - 1]);
    /* the first metre from a door with no room behind it is still indoors */
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, yaw: Math.atan2(-(b.x - a.x), -(b.z - a.z)), there: false, hide: r.from && m < 0.6, leg: g, indoors, ux: (b.x - a.x) / Math.max(1e-6, r.len[i] - r.len[i - 1]), uz: (b.z - a.z) / Math.max(1e-6, r.len[i] - r.len[i - 1]) };
  }
  update(dt) {
    const p = G.player, h = G.sky.hour, pos = this.pos; let dh = this.h === undefined ? 9 : h - this.h; if (dh < -12) dh += 24; const fresh = dh < -0.0005 || dh > dt / 50 + 0.02; this.h = h; if (fresh) { this.lag = 0; this.ox = this.oz = 0; }
    let q = this.place((h - (this.lag || 0) / 100 + 24) % 24);
    /* out of the rain, where the day's work has a roof by it (`dry`, world/layout.js), and back to it before they go anywhere else (Session 3588) */
    if (q.there && WORK[q.leg.to] && WORK[q.leg.to].dry && (!this.slip || this.slip.of !== q.leg.to) && !(this.slip && this.slip.m > 0)) { this.slip = new Slip(WORK[q.leg.to], WORK[q.leg.to].dry); this.slip.of = q.leg.to; }
    const due = this.place(h), mine = this.slip && due.there && due.leg.to === this.slip.of, dry = this.slip && (mine || this.slip.m > 0) ? this.slip.go(mine && wet(fresh), fresh, dt) : null;
    this.lag = dry && !mine ? (this.lag || 0) + dt : Math.max(0, (this.lag || 0) - dt * 0.25);
    if (dry) q = { ...q, x: dry.x, z: dry.z, yaw: dry.yaw ?? q.yaw, there: dry.there, hide: false, gesture: dry.there ? 'arms' : null, indoors: false, ux: 0, uz: 0 };
    this.at = q; const was = { x: pos.x, z: pos.z }; if (!q.hide && this.zone === G.zone) giveWay(this, q.x, q.z, pos.y, q.ux || 0, q.uz || 0, dt, !q.there && !dry); else this.ox = this.oz = 0;   /* round whoever is in the way */
    pos.x = q.x + this.ox; pos.z = q.z + this.oz;
    const moved = Math.hypot(pos.x - was.x, pos.z - was.z), jumped = moved > 3;
    const d = this.dist(p), near = this.zone === G.zone && !q.hide && d < 130;
    this.rig.root.visible = near; this.inside = q.hide; this.leave(q.indoors ? q.leg.r.room : null);
    if (!near) { this.yaw = q.yaw; return; }
    const z = Zones.vale; pos.y = z.groundAt(pos.x, pos.z, heightAt(pos.x, pos.z) + 1.2);
    let look = null, gesture = q.there ? q.gesture : this.o.wheel || null, vx = 0, vz = 0;
    /* the walk's speed is the way's (a step of the clock larger than a stride is a jump, not a run) */
    if (!q.there && dt > 0 && !jumped) { const v = moved / dt; if (v > 0.05 && v < 3) { vx = (pos.x - was.x) / dt; vz = (pos.z - was.z) / dt; } }
    /* a hoe is taken off the back before it is worked (the body draws a tool only with nothing else in hand: anim.js) */
    const tool = gesture === 'hoe'; if (tool && this.anim.draw < 1) gesture = null;
    this.yaw = jumped ? q.yaw : dampAngle(this.yaw, q.yaw, q.there ? 3 : 8, dt);
    /* a nod in passing: within a few metres they look at you, and stop their work to do it when you are right by them */
    if (d < 5 && !p.dead) { look = p.headPos(_a); if (q.there && d < 2.6 && gesture !== 'pray' && !gesture?.keep) gesture = null; }
    /* a door they are going through is held open for them, as it opens for you (world/build.js) */
    if (!q.there) for (const o of G.built.doors) if (o.y == null && Math.hypot(o.x - pos.x, o.z - pos.z) < 2.4) o.pass = 0.4;
    if (d < 0.8 && !p.dead && Math.abs(p.pos.y - pos.y) < 1.5) { const k = (0.8 - d) / (d || 1); p.pos.x += (p.pos.x - pos.x) * k; p.pos.z += (p.pos.z - pos.z) * k; }
    const s = this.st;
    s.x = pos.x; s.y = pos.y; s.z = pos.z; s.yaw = this.yaw; s.vx = vx; s.vz = vz; s.vy = 0; s.mode = 'move'; s.u = 0; s.armed = tool; s.block = false; s.action = null; s.gesture = gesture; s.mark = this.mark; s.look = look;
    this.anim.update(dt, s);
  }
}
/* a tool set down outside a room's door while its owner is in: stood on its handle's end, its blade up against the wall */
Townsfolk.prototype.leave = function (room) {
  const it = this.anim.item; if (!it) return;
  it.visible = !room;
  if (!room) { if (this.leant) this.leant.visible = false; return; }
  if (!this.leant) { this.leant = heldItem(this.o.tool); this.leant.visible = false; G.scene.add(this.leant); }
  const f = G.built.fronts[room], L = this.leant;
  if (L.userData.room !== room) {
    const ux = f.out[0] - f.at[0], uz = f.out[1] - f.at[1], ul = Math.hypot(ux, uz) || 1, ox = ux / ul, oz = uz / ul, sx = -oz, sz = ox;
    /* the wall's face is 0.1 m out from the door's sill; the haft's foot 0.42 m out from it, its top on the wall at 1.4 m */
    const side = 1.05 + 0.34 * this.slot, wx = f.at[0] + ox * 0.1 + sx * side, wz = f.at[1] + oz * 0.1 + sz * side;
    const fx = wx + ox * 0.42, fz = wz + oz * 0.42, fy = Zones.vale.groundAt(fx, fz, heightAt(fx, fz) + 1.2), top = new THREE.Vector3(wx + ox * 0.04, fy + 1.4, wz + oz * 0.04);
    const foot = new THREE.Vector3(fx, fy, fz), dir = top.clone().sub(foot).normalize();
    L.position.copy(foot).addScaledVector(dir, 0.2); L.up.set(-ox, 0, -oz); L.lookAt(L.position.clone().sub(dir)); L.userData.room = room;
  }
  L.visible = G.zone === 'vale' && Math.hypot(L.position.x - G.player.pos.x, L.position.z - G.player.pos.z) < 130;
};
export const spawnFolk = () => drain(folkSteps());
export function* folkSteps() {   /* (one to a step, and nobody is among the others until all are made; Session 3886) */
  const F = [], T = []; if (!NET) { yield* netSteps(); yield; } for (const id in FOLK) { F.push(new Folk(id, FOLK[id])); yield; }
  /* the townsfolk are not among `G.folk`: they have no lines yet, so nobody offers to talk to them */
  for (const [i, o] of [...TOWN, ...TRADERS].entries()) { T.push(new Townsfolk(i, o)); yield; }
  G.folk.push(...F); G.town = T; G.actors.push(...F, ...T); yield;
  settle(route);
}
export { yawTo };
