/* global THREE */
/* The ship that was held in the ice, and the four aboard her (Session 4070; the Mark's piece 15; mark-stones-ice.js is the cove and the rule). One ship: she stands in the ice, floats free of it, goes out by the cove's mouth with
   you or without you, and lies ever after along the grass under the quay west of the harbour's arches, with a stair hung on the wall to her. Her people sit at a fire on the ice, go up her side when the first
   crack runs, and are aboard from then on. Nobody says anything */
import { G } from '../game/ctx.js';
import { addSpot, fadeTo } from '../game/play.js';
import { Actor } from '../actors/actor.js';
import { person } from '../actors/people.js';
import { HumanAnim } from '../actors/anim.js';
import { U } from '../render/shared.js';
import { clamp, damp, dampAngle, lerp, rng, smooth } from '../core/util.js';
import { Deck } from './deck.js';
import { GLOWS } from './cavedark.js';
import { Mesher, SURF } from './kit.js';
import { bar } from './mark-mine-hall.js';
import { WATER, at as harbour, looseMesh } from './mark-harbour-plan.js';
import { FLOOR, LOOKS, YARD, gun, long, solid, wide } from './mark-ships-draw.js';
import { C, FIRE, SHIP } from './mark-stones-ice.js';
import { Talk } from '../game/quests.js';
import { speakers } from './mark-stones-folk.js';
import { Wedge, at as hill } from './mark-stones-wedge.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), PI = Math.PI;
LOOKS.held = { cloth: [0x1f4a4c, 0xb9b096], trim: 0x8a8f93, shields: [0x1f4a4c, 0xb9b096, 0x2a2d33] };
/* where she lies for good, in the harbour's frame: along the foot of the quay. The stair on its wall: from the quay's edge down to the grass */
export const HOME = { x: -78, z: -73.2, quay: 6.1, wall: 7.32, grass: 1.0, stair: { x0: -92, x1: -80.5, z: -82.35 } };
const GO = { waits: 26, aboard: 3.5, most: 5.4, gain: 0.5, fade: 74 };
/* the four: where each is at the fire (an angle), and aboard (her own space) */
const MEN = [
  { a: 0.5, on: [0.9, -9.3], yaw: PI, look: { tunic: 0x4a3a30, mantle: 0x5e4a36, beard: 0x6a4a2a, hair: 0x6a4a2a, hairStyle: 'short', skirt: 'tunic', bulk: 1.12, faceSeed: 41, fair: 0.4 } },
  { a: 2.2, on: [-1.5, 3.4], yaw: PI / 2, look: { tunic: 0x3a4a52, sleeve: 0x5a6a6c, mantle: 0x3a322c, hair: 0x2a2018, hairStyle: 'long', skirt: 'tunic', bulk: 0.96, faceSeed: 42, fair: 0.6 } },
  { a: 3.7, on: [1.5, 5.2], yaw: -PI / 2, look: { tunic: 0x5e4632, mantle: 0x6a5a44, beard: 0xa89a88, hair: 0xa89a88, hairStyle: 'short', skirt: 'tunic', bulk: 1.08, faceSeed: 43 } },
  { a: 5.2, on: [0.2, 8.6], yaw: PI, look: { tunic: 0x6a5a44, mantle: 0x2f3a40, hair: 0x8a6a3a, hairStyle: 'short', skirt: 'tunic', faceSeed: 44, fair: 0.5 } },
];
/* two chests inside her rail, by which one steps up to the plank: x, half as wide, how high */
const STEPS = [[1.2, 0.3, 0.9], [1.85, 0.36, 1.27]];
const NET = [-2.6, -1.4];   /* where they go up her side, in her own space */
class Hand extends Actor {
  constructor(i) { const q = MEN[i], id = 'mark:stones:hand:' + i; super({ id, team: 'folk', name: '', zone: 'mark', x: 0, z: 0, hp: 999, scale: 1 }); this.q = q; this.i = i; this.rig = person({ skin: 0xc79a78, trousers: 0x3a3028, boots: 0x2a2018, leather: 0x4a3420, trim: 0x9a8a68, ...q.look }, { id: 'mark-stones-hand-' + i }); this.anim = new HumanAnim(this.rig, { scale: 1, r: rng(id) }); this.rig.root.visible = false; G.scene.add(this.rig.root); this.way = 'fire'; this.sat(); }
  sat() { const x = C.x + FIRE[0] + Math.cos(this.q.a) * 1.5, z = C.z + FIRE[1] + Math.sin(this.q.a) * 1.5; this.pos.set(x, C.ice, z); this.yaw = this.rest = Math.atan2(-(C.x + FIRE[0] - x), -(C.z + FIRE[1] - z)); this.vel.set(0, 0, 0); }
  /* which way one stands who has a place: round to you, while it is you they talk with */
  turn(yaw, dt) { const p = G.player; this.yaw = G.talking && Talk.npc === this ? dampAngle(this.yaw, Math.atan2(-(p.pos.x - this.pos.x), -(p.pos.z - this.pos.z)), 7, dt) : dampAngle(this.yaw, yaw, 4, dt); }
  update(dt, S, on) {
    this.rig.root.visible = on; if (!on) return; const p = G.player, s = this.st, d = Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z), by = d < 7 && !p.dead, D = S.deck; let g = null; s.vx = s.vz = s.vy = 0;
    if (this.way === 'go') {
      if ((this.wait -= dt) <= 0) { D.world(NET[0] - 0.75, 0, NET[1] + this.i * 0.5, _a); const dx = _a.x - this.pos.x, dz = _a.z - this.pos.z, l = Math.hypot(dx, dz); if (l < 0.2) { this.way = 'up'; this.u = 0; this.from = this.pos.clone(); } else { const v = Math.min(2.3, l / dt); this.pos.x += dx / l * v * dt; this.pos.z += dz / l * v * dt; this.pos.y = C.ice; s.vx = dx / l * v; s.vz = dz / l * v; this.yaw = dampAngle(this.yaw, Math.atan2(-dx, -dz), 6, dt); } }
    } else if (this.way === 'up') { this.u += dt / 1.1; const k = clamp(this.u, 0, 1); D.world(NET[0] + 0.9, FLOOR, NET[1] + this.i * 0.5, _b); this.pos.lerpVectors(this.from, _b, k * k * (3 - 2 * k)); this.pos.y = lerp(this.from.y, _b.y, k) + 1.1 * Math.sin(k * PI); this.yaw = dampAngle(this.yaw, D.yaw - PI / 2, 8, dt); if (k >= 1) { this.way = 'cross'; this.o = [NET[0] + 0.9, NET[1] + this.i * 0.5]; } } else if (this.way === 'cross') { const [x, z] = this.q.on, dx = x - this.o[0], dz = z - this.o[1], l = Math.hypot(dx, dz), v = Math.min(1.7, l / Math.max(dt, 1e-3)); if (l < 0.06) this.way = 'aboard'; else { this.o[0] += dx / l * v * dt; this.o[1] += dz / l * v * dt; } D.world(this.o[0], FLOOR, this.o[1], this.pos); if (l > 0.06) { this.yaw = dampAngle(this.yaw, D.yaw + Math.atan2(-dx, -dz), 6, dt); s.vx = -Math.sin(this.yaw) * v; s.vz = -Math.cos(this.yaw) * v; } }
    else if (this.way === 'aboard') { const [x, z] = this.q.on; D.world(x, FLOOR, z, this.pos); if (S.state === 'home') this.turn(D.yaw + this.q.yaw, dt); else this.yaw = D.yaw + this.q.yaw; g = this.i === 0 && S.v > 0.3 ? steer : this.i === 2 ? 'arms' : null; } else { this.turn(this.rest, dt); g = by && this.i % 2 || (G.talking && Talk.npc === this) ? null : 'warm'; }
    if (d < 0.75 && Math.abs(p.pos.y - this.pos.y) < 1.5 && !p.dead) { const k = (0.75 - d) / (d || 1); p.pos.x += (p.pos.x - this.pos.x) * k; p.pos.z += (p.pos.z - this.pos.z) * k; }
    s.x = this.pos.x; s.y = this.pos.y; s.z = this.pos.z; s.yaw = this.yaw; s.mode = 'move'; s.u = 0; s.armed = s.block = false; s.action = null; s.gesture = g; s.look = by ? p.headPos(_a) : null; this.anim.update(dt, s);
  }
}
const steer = (P, t) => { P.rw = 1; P.rh.set(0.34, 1.12, -0.32 + 0.03 * Math.sin(t)); };

export const Ship = {
  state: 'held', deck: null, v: 0, up: 0, men: [], fresh: true, u: 0, w: 0, yaw: 0, t: 0, on: 0,
  *build(g, zone) {
    const D = long('held', SHIP.L, SHIP.W); this.root = new THREE.Group(); this.root.name = 'mark:stones:ship'; this.root.matrixAutoUpdate = false; g.add(this.root); for (const k of ['hull', 'sail', 'roll']) { this[k] = looseMesh(this.root, D[k], k); this[k].name = 'mark:stones:ship:' + k; this[k].castShadow = true; yield; }
    /* what she carries of her own: the net over her side, a lantern on her stern, and the rime she has gathered */
    { const M = new Mesher(4211), side = wide(SHIP.W), R = rng('mark:stones:net'); for (let i = 0; i <= 5; i++) { const z = NET[1] - 1.2 + i * 0.5, t = z / SHIP.L; for (const [y0, y1, o0, o1] of [[gun(t) + 0.06, 0.9, 0.08, 0.1], [0.9, -0.3, 0.1, -0.02]]) bar(M, [-side(t) - o0, y0, z], [-side(t) - o1, y1, z + 0.02], 0.022, 0x8a7a5e, SURF.cloth); } for (let j = 0; j < 5; j++) { const y = 1.45 - j * 0.38, z = NET[1]; bar(M, [-side(z / SHIP.L) - 0.12, y, z - 1.25], [-side(z / SHIP.L) - 0.12, y, z + 1.35], 0.022, 0x8a7a5e, SURF.cloth); }
      for (const [x, hx, y] of STEPS) M.ink(0x5a4430, SURF.wood, 0.12).box(x, (FLOOR + y) / 2, 1.6, hx, (y - FLOOR) / 2, 0.55).ink(0x745a40, SURF.wood, 0.12).box(x, y - 0.02, 1.6, hx + 0.03, 0.03, 0.58);
      bar(M, [0, 1.4, -10.6], [0, 4.3, -10.9], 0.06, 0x4a3727); bar(M, [0, 4.3, -10.9], [0, 4.2, -10.2], 0.04, 0x2f3034); M.ink(0x2a2624, SURF.plain, 0.05).drum(0, 3.5, -10.2, 0.17, 0.17, 0.06, 6).drum(0, 3.98, -10.2, 0.2, 0.05, 0.2, 6).ink(0xffb050, SURF.ember, 0).drum(0, 3.56, -10.2, 0.11, 0.11, 0.42, 6); const m = M.mesh('mark:stones:ship:gear'); m.castShadow = true; this.root.add(m); void R; }
    { const M = new Mesher(4212), side = wide(SHIP.W), R = rng('mark:stones:rime'); for (const e of [-1, 1]) for (let i = 0; i < 58; i++) { const t = -0.9 + 1.8 * i / 57, z = t * SHIP.L, x = e * (side(t) + 0.13), l = R.range(0.12, 0.55), y = gun(t) + 0.03; if (e < 0 && Math.abs(z - NET[1]) < 1.6) continue; M.ink(0xdce9f0, SURF.plain, 0.03).box(x - e * 0.08, y + 0.05, z, 0.13, 0.045, 0.24); M.ink(0xbcd8e4, SURF.plain, 0.05).drum(x, y - l, z, 0.005, 0.055, l, 5, false); } for (const y of [9.6, 7.2, 5]) M.ink(0xe6eef3, SURF.plain, 0.03).drum(0, y, 0.2, 0.2, 0.16, 0.5, 8, false); this.rime = M.mesh('mark:stones:ship:rime'); this.root.add(this.rime); } yield;
    this.lamp = { zone: 'mark', x: 0, y: 0, z: 0, r: 0.6, glow: true, reach: 20, color: [1, 0.62, 0.3], dim: 1 }; GLOWS.push(this.lamp);
    this.deck = new Deck('mark:stones:ship', 'mark', { out: null, reach: SHIP.L + 6, low: FLOOR }); this.deck.out = solid(this.deck.body, SHIP.L, SHIP.W); for (const [x, hx, y] of STEPS) this.deck.body.floor(x, 1.6, hx, 0.55, 0, y);
    /* the pan their fire is in */
    { const M = new Mesher(4213), x = C.x + FIRE[0], z = C.z + FIRE[1]; M.at(x, C.ice, z).ink(0x2b2623, SURF.plain, 0.1).drum(0, 0.18, 0, 0.42, 0.62, 0.2, 12, false).drum(0, 0.2, 0, 0.42, 0.42, 0.03, 12); for (let i = 0; i < 3; i++) { const a = i * 2.1; bar(M, [Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5], [Math.cos(a) * 0.4, 0.24, Math.sin(a) * 0.4], 0.035, 0x2b2623, SURF.plain); } for (let i = 0; i < 6; i++) { const a = i * 1.1; bar(M, [Math.cos(a) * 0.42, 0.34 + i * 0.03, Math.sin(a) * 0.42], [-Math.cos(a) * 0.4, 0.4 + i * 0.03, -Math.sin(a) * 0.4], 0.055, 0x4a3a2a); } this.panM = M.mesh('mark:stones:pan'); this.panM.castShadow = true; g.add(this.panM); }
    this.men = MEN.map((_, i) => new Hand(i)); { const HUT = Wedge.HUT, [x, z] = hill(HUT.u - 1.0, HUT.v - 0.1), [cx, cz] = hill(HUT.u - HUT.hu + 0.6, HUT.v); speakers(this, { fire: { x, z, y: HUT.y }, chimney: { x: cx, z: cz, y: HUT.y + HUT.wall + HUT.rise + 0.6 } }); } yield; this.stair = stairs(g, zone); this.spot = { id: 'mark:stones:aboard', zone: 'mark', x: 0, y: 0, z: 0, r: 1.6, label: 'Climb aboard', when: () => this.near, act: () => this.climb(G.player) }; addSpot(this.spot); this.spot = G.at.spotOf('mark:stones:aboard') || this.spot; yield;
  },
  pan(on) { if (this.panM) this.panM.visible = on; },
  put(home) { this.fresh = true; this.v = 0; this.up = 0; this.t = 0; this.on = 0; this.state = home ? 'home' : 'held'; this.u = SHIP.u; this.w = SHIP.v; this.yaw = 0; this.loose = 0; for (const m of this.men) { m.way = home ? 'aboard' : 'fire'; if (!home) m.sat(); } if (this.stair) this.stair.set(home); this.lies(0); },
  /* the first crack: they are up and over her side */
  rouse() { this.men.forEach((m, i) => { if (m.way === 'fire') { m.way = 'go'; m.wait = 0.5 + i * 0.7; } }); },
  free() { this.rouse(); this.state = 'free'; this.t = 0; this.on = 0; G.sound?.play('mark_ice_groan', { vol: 1, at: _a.set(C.x + SHIP.u, 1, C.z + SHIP.v) }); },
  /* is somebody standing on her? (one who only stands beside a deck is already carried by it) */
  holds(p) { if (p.deck !== this.deck || !p.grounded) return false; const l = this.deck.local(p.pos); return l.y > FLOOR - 0.15 && this.deck.out(l.x, l.z) < 0.1; },
  /* over her side, from the ice, the grass or the water: by the word on the screen, or by a jump at her. `side`: the place of her side by you */
  side(p) {
    this.near = false; if (p.dead || p.mode !== 'move' || this.state === 'gone' || this.holds(p) || p.pos.y > 1.1) return; const l = this.deck.local(p.pos), o = this.deck.out(l.x, l.z); if (o > (Math.abs(l.z) > 8 ? 2.2 : 1.5) || Math.abs(l.z) > SHIP.L + 1.8 /* (her ends too: whoever runs straight at her comes to one; Session 4098) */) return;
    this.near = true; const s = Math.sign(l.x) || 1; this.deck.world(s * wide(SHIP.W)(clamp(l.z, -10, 10) / SHIP.L), l.y + 0.2, clamp(l.z, -10, 10), _b); this.spot.x = _b.x; this.spot.y = p.pos.y; this.spot.z = _b.z;
    if (o < 0.95 && !p.grounded && p.vel.y > 0.5) { const dx = _b.x - p.pos.x, dz = _b.z - p.pos.z, d = Math.hypot(dx, dz) || 1; if ((dx * p.fx + dz * p.fz) / d > 0.5) this.climb(p); }
  },
  climb(p) { const D = this.deck, l = D.local(p.pos), s = Math.sign(l.x) || 1, z = clamp(l.z, -10, 10), w = Math.max(0.8, wide(SHIP.W)(z / SHIP.L)); D.world(s * (w - 0.75), FLOOR + 0.03, z, _b); p.mantle({ x: _b.x, y: _b.y, z: _b.z }, Math.atan2(-(_b.x - p.pos.x), -(_b.z - p.pos.z))); p.man.rise = gun(z / SHIP.L) - FLOOR + 0.25; p.man.secs = 1.05; },
  /* where she is among the ice, in the cove's metres; or nothing, when she is not */
  among() { return this.state === 'free' || this.state === 'sail' ? { u: this.u, v: this.w, yaw: this.yaw } : null; },
  /* set where she stands now */
  lies(dt) {
    const t = U.uTime.value, k = this.loose || 0; let x = C.x + this.u, z = C.z + this.w, yaw = this.yaw, y = lerp(SHIP.lift, 0, k), roll = lerp(SHIP.heel, 0.012 * Math.sin(t * 0.62) + 0.045 * this.up, k), pitch = lerp(-0.012, 0.004 * Math.sin(t * 0.5), k);
    if (this.state === 'free' && this.t < 5) roll += 0.11 * Math.sin(this.t * 2.6) * smooth(0, 0.4, this.t) * Math.exp(-this.t * 0.7); y += k * 0.05 * Math.sin(t * 0.8);
    if (this.state === 'home') { [x, z] = harbour(HOME.x, HOME.z); yaw = WATER + PI / 2; y = 0.05 * Math.sin(t * 0.8); roll = 0.012 * Math.sin(t * 0.62); pitch = 0; }
    this.deck.set(x, y, z, yaw, pitch, roll, this.fresh); this.fresh = false; this.root.matrix.copy(this.deck.m); this.root.matrixWorldNeedsUpdate = true; void dt;
  },
  tick(dt, p) {
    if (!this.deck) return; const hour = G.sky ? G.sky.hour : 12, guest = this.holds(p); this.t += dt; if (this.state === 'gone') { this.root.visible = false; this.deck.lift(); for (const m of this.men) m.rig.root.visible = false; this.lamp.dim = 0; if (Math.hypot(p.pos.x - C.x, p.pos.z - C.z) > 260 || this.t > 90) this.home(); return; }
    if (this.state === 'free') { this.loose = smooth(0, 2.2, this.t); if (guest) this.on += dt; const ready = this.men.every((m) => m.way === 'aboard') || this.t > 14; if (ready && (this.on > GO.aboard || this.t > GO.waits)) { this.state = 'sail'; this.t = 0; G.emit('banner', 'The Ship Is Free', guest ? 'She takes you with her to the city' : 'She makes for the city'); } }
    if (this.state === 'sail') {
      this.up = damp(this.up, 1, 0.55, dt); this.v = Math.min(GO.most, this.v + GO.gain * dt * smooth(0, 2, this.t)); this.yaw = 0.95 * smooth(58, 130, this.w); this.u += Math.sin(this.yaw) * this.v * dt; this.w += Math.cos(this.yaw) * this.v * dt;
      if (guest && this.w > GO.fade && !this.landing) { this.landing = true; G.control = false; fadeTo(1, 1.8, () => { this.home(); this.land(p); fadeTo(0, 1.8, () => { G.control = true; this.landing = false; G.emit('banner', 'She Lies in the Harbour', 'Her crew are aboard'); G.emit('save'); }); }); } else if (!guest && this.w > 420) { this.state = 'gone'; this.t = 0; }
    }
    this.lies(dt); const o = this.deck.pos, d = Math.hypot(o.x - p.pos.x, o.z - p.pos.z); this.root.visible = d < 1500; if (d < 130) { this.deck.lay(); this.deck.step(dt); } else this.deck.lift();
    this.side(p); const s = this.up; this.sail.visible = s > 0.05; this.roll.visible = !this.sail.visible; this.sail.position.y = 2.5 + (YARD - 2.5) * s; this.sail.scale.y = Math.max(0.05, s); this.sail.rotation.y = 0.12 * s; this.rime.visible = this.state !== 'home' && (this.loose || 0) < 0.6; if (!this.rime.visible && this.state === 'free' && !this.shed) { this.shed = true; for (let i = 0; i < 50; i++) { this.deck.world((Math.random() < 0.5 ? -1 : 1) * 2.6, 1.8, (Math.random() - 0.5) * 22, _a); G.fx?.soft.emit(_a.x, _a.y, _a.z, (Math.random() - 0.5) * 2, 0.5, (Math.random() - 0.5) * 2, 0.9, 0.14, 0.92, 0.96, 1, 0.8, 9, 0.4, 0.6); } G.sound?.play('ice_crack', { vol: 0.8, pitch: 1.2, at: _a }); }
    this.deck.world(0, 3.75, -10.2, _a); this.lamp.x = _a.x; this.lamp.y = _a.y; this.lamp.z = _a.z; this.lamp.dim = this.state === 'home' ? U.uNight.value : Math.max(0.55, U.uNight.value);
    for (const m of this.men) m.update(dt, this, d < 110 && (this.state !== 'home' || (hour > 5 && hour < 21.5)));
  },
  home() { this.put(true); },
  /* you, on her deck, where she lies */
  land(p) { const D = this.deck; D.lay(); D.world(-0.6, FLOOR + 0.02, 1.8, p.pos); p.vel.set(0, 0, 0); p.deck = D; p.deckK = 1; p.grounded = true; p.wet = 0; p.act = null; p.mode = 'move'; p.yaw = G.cam.yaw = D.yaw + PI / 2; G.cam.pitch = 0.05; G.cam.init = false; G.cam.cut = null; if (p.anim) p.anim.started = false; if (p.cape && p.cape.reset) p.cape.reset(); },
};
/* the stair hung on the quay's wall, from its edge to the grass, and the plank from there to her. It is put up when she has come */
function stairs(g, zone) {
  const S = HOME.stair, M = new Mesher(4214), [ox, oz] = harbour(0, 0), W = 0.62, L = [], pos = (x, z) => harbour(x, z), wood = [0x6a5038, 0x5a4430, 0x745a40], held = []; M.at(ox, 0, oz, WATER);
  const slab = (x0, x1, y, z, hz, y0 = y) => { const [X, Z] = pos((x0 + x1) / 2, z), f = zone.floor(X, Z, Math.abs(x1 - x0) / 2, hz, WATER, y0 === y ? y : (lx) => lerp(y0, y, clamp(lx / Math.abs(x1 - x0) + 0.5, 0, 1))); held.push(f); return f; };
  /* up on to the quay's low wall and over it, by two steps from the quay */
  for (const [y, z] of [[6.5, -86.2], [6.92, -85.5]]) { M.ink(wood[0], SURF.wood, 0.12).box(S.x0 + 0.2, y - 0.06, z, 0.8, 0.06, 0.38).box(S.x0 - 0.45, (y + 5.9) / 2 - 0.1, z, 0.06, (y - 6) / 2, 0.3).box(S.x0 + 0.85, (y + 5.9) / 2 - 0.1, z, 0.06, (y - 6) / 2, 0.3); slab(S.x0 - 0.6, S.x0 + 1, y, z, 0.4); }
  M.ink(wood[1], SURF.wood, 0.12); for (let i = 0; i < 7; i++) M.ink(wood[i % 3], SURF.wood, 0.12).box(S.x0 + 0.2, HOME.wall - 0.02, -84.95 + i * 0.5, 0.82, 0.05, 0.235); slab(S.x0 - 0.62, S.x0 + 1.02, HOME.wall + 0.03, -83.45, 1.75);
  /* down along the wall */
  const x0 = S.x0 + 1, x1 = S.x1, y0 = HOME.wall, y1 = HOME.grass + 0.1, n = 24; for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; M.ink(wood[i % 3], SURF.wood, 0.12).box(lerp(x0, x1, k), lerp(y0, y1, k) - 0.04, S.z, 0.24, 0.045, W); }
  for (const e of [-1, 1]) { const z = S.z + e * (W + 0.05), f = (x, y, o) => [x, y + o, z]; bar(M, f(x0, y0, -0.2), f(x1, y1, -0.2), 0.08, wood[1]); if (e > 0) { bar(M, f(x0, y0, 0.95), f(x1, y1, 0.95), 0.045, wood[0]); for (let i = 0; i <= 6; i++) { const x = lerp(x0, x1, i / 6), y = lerp(y0, y1, i / 6); bar(M, f(x, y, -0.3), f(x, y, 0.98), 0.05, wood[2]); } } for (const k of [0.25, 0.6]) bar(M, f(lerp(x0, x1, k), lerp(y0, y1, k), -0.2), [lerp(x0, x1, k), 0.6, z], 0.07, wood[1]); }
  { const f = slab(x0, x1, y1, S.z, W + 0.1, y0); f.hx += 0.12; L.push(f); }
  /* the plank to her side */
  const pz0 = -79.2, pz1 = HOME.z - SHIP.W + 0.5, px = HOME.x + 1.6, a = HOME.grass + 0.12, b = 1.6, m = 9; for (let i = 0; i < m; i++) { const k = (i + 0.5) / m; M.ink(wood[(i + 1) % 3], SURF.wood, 0.12).box(px, lerp(a, b, k) - 0.03, lerp(pz0, pz1, k), 0.55, 0.035, (pz1 - pz0) / m / 2 - 0.015); } for (const e of [-0.45, 0.45]) bar(M, [px + e, a - 0.1, pz0], [px + e, b - 0.1, pz1], 0.05, wood[1]);
  { const [X, Z] = pos(px, (pz0 + pz1) / 2), f = zone.floor(X, Z, 0.6, (pz1 - pz0) / 2 + 0.1, WATER, (lx, lz) => lerp(a, b, clamp(lz / (pz1 - pz0) + 0.5, 0, 1))); held.push(f); }
  /* what she is tied to */
  for (const x of [HOME.x - 10.5, HOME.x + 10.5]) { M.ink(wood[1], SURF.wood, 0.1).drum(x, HOME.grass - 0.4, -78.4, 0.17, 0.15, 1.3, 8); bar(M, [x, HOME.grass + 0.7, -78.4], [x + (x < HOME.x ? 1.4 : -1.4), 1.7, HOME.z - 1.2], 0.03, 0x8a7a5e, SURF.cloth); }
  const mesh = M.mesh('mark:stones:quay'); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); let on = false; for (const f of held) f.in = () => on; return { set(k) { on = k; mesh.visible = k; } };
}
