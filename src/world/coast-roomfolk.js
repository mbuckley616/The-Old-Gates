/* global THREE */
/* Who is in the Gilded Coast's rooms, by the hour (Session 3749). They are kept as Ironhaven's are, by the same controller
   (`G.roomfolk`, ironhaven-roomfolk.js: its head says what it does and what it does not), and a room is written the same way
   (the head of ironhaven-roomfolk-cast.js). The rooms are in five files: `coast-roomfolk-port.js`, Portclare; `-city.js`, the houses on
   the canals; `-hill.js`, the palace, the mages' and the great church; `-avenue.js`, the five on the Avenue;
   `-oldtown.js`, the old town's four. This one adds them to the list, and to a row what the Coast has
   of its own:
     looks   a person's look is a name of coast-folk-body.js, or of `OWN` here; `~` before it, and their hat is off
     door    is found, where a row has none: the wall behind the place one stands on coming in
     hands   `cards`, `gut`, `crank`, `squeeze` (the squeezebox) and, at prayers, `pew` and `office`, beside those of ironhaven-roomfolk-poses.js
     guard   a man of the palace's guard with his partisan ('palace'), or of the quays' ('quay')
     talk    how the room sounds (`PLACE`, game/voices.js)
   Nobody has a line, nobody sells, nothing is saved. Loaded by `coast-guards.js` after the region is up, because a person is an
   actor and the land's modules are read before the actors' */
import { G } from '../game/ctx.js';
import { Zones } from './collide.js';
import { lambert, RIM } from '../render/shared.js';
import { rng, smooth } from '../core/util.js';
import { heldItem } from '../actors/rig.js';
import { HumanAnim } from '../actors/anim.js';
import { Voices } from '../game/voices.js';
import { LOOKS } from './ironhaven-folk-body.js';
import './coast-folk-body.js';
import { RoomFolk } from './ironhaven-roomfolk.js';
import { CAST } from './ironhaven-roomfolk-cast.js';
import { POSES } from './ironhaven-roomfolk-poses.js';
import { guardLook, body, partisan, stave } from './coast-guards-kit.js';
import { PORT } from './coast-roomfolk-port.js';
import { CITY } from './coast-roomfolk-city.js';
import { HILL } from './coast-roomfolk-hill.js';
import { AVENUE } from './coast-roomfolk-avenue.js';
import { OLDTOWN } from './coast-roomfolk-oldtown.js';

/* ---------------- what the street has nobody in ---------------- */
const SKINS = [0xc08a62, 0xa97850, 0x8a5d3c, 0xc99a74, 0x9a6a46], LINEN = 0xc9bfa6, base = { skins: SKINS, boots: 0x7a5634, hose: [0x8a7c62, 0x6f6450] };
const man = (o) => ({ skirt: 'tunic', hairStyle: 'short', bare: true, ...base, ...o }), wife = (o) => ({ woman: true, dress: true, skirt: 'long', hairStyle: 'bun', bulk: 0.95, shoulders: 0.9, h: 0.95, bare: true, ...base, ...o }), gown = (o) => man({ robe: true, bare: false, boots: 0x4a3222, ...o });
const OWN = {
  cook: man({ tunic: LINEN, wear: { cap: LINEN, bib: 0xc6bda6 }, bulk: 1.26, beard: true }), cook2: wife({ tunic: 0x8f7a5c, wear: { kerchief: LINEN, bib: 0xc6bda6 }, bulk: 1.1 }), scullion: man({ tunic: 0xa79a7c, wear: { bib: 0x9c927c } }),
  novice: gown({ tunic: 0xb5a98c, wear: { sash: 0x7d7058 }, bald: true }), novice2: gown({ tunic: 0xab9f84, wear: { sash: 0x7d7058 } }), father: gown({ tunic: 0xc4b996, wear: { sash: 0xa07a34 }, grey: true, beard: true, full: true, old: true }),
  mage1: gown({ tunic: 0x3f5a72, wear: { sash: 0xa88a48, cap: 0x33485c }, grey: true, beard: true, full: true }), mage2: wife({ tunic: 0x46657a, wear: { sash: 0xa88a48 }, bare: false, grey: true }), mage3: gown({ tunic: 0x4c6680, wear: { sash: 0xbdb49c }, beard: true }), mage4: wife({ tunic: 0x567188, wear: { sash: 0xbdb49c }, bare: false, hairStyle: 'tail' }),
  steward: gown({ tunic: 0x8a2b26, wear: { sash: 0xb8913c }, grey: true, trim: 0xb8913c }),
  /* Portclare's: old, and washed too often */
  gaffer1: man({ tunic: 0x7f8580, grey: true, old: true, beard: true, full: true, wear: { cap: 0x5d6a70 } }), gaffer2: man({ tunic: 0x928872, grey: true, old: true, beard: true, bald: true }), gaffer3: man({ tunic: 0x6f7468, grey: true, old: true, wear: { cap: 0x7a5646 }, bulk: 1.1 }), keeper: man({ tunic: 0x5c6468, grey: true, old: true, beard: true, full: true, bare: false, wear: { cap: 0x4a4038 } }),
  gammer1: wife({ tunic: 0x77787a, wear: { kerchief: 0xb5ab92 }, grey: true, old: true }), gammer2: wife({ tunic: 0x86745e, wear: { kerchief: 0x74808a, bib: 0xa79d86 }, grey: true, old: true, bulk: 1.05 }), gammer3: wife({ tunic: 0x6e7a70, wear: { bib: 0xa79d86 }, grey: true, old: true }),
};
/* the voices tell a woman by the first word of her look's name */
const named = (k0) => { const k = k0.replace('~', ''); let o = OWN[k] || LOOKS['coast:' + k]; if (!o) throw new Error('no look ' + k); if (k !== k0) { const { straw, felt, cap, ...wear } = o.wear || {}; void straw; void felt; void cap; o = { ...o, wear }; } const n = (o.dress ? (o.child ? 'girl:' : 'woman:') : 'man:') + k0; LOOKS[n] = o; return n; };

/* ---------------- what the hands do ---------------- */
const hand = (P, side, x, y, z) => { if (side > 0) { P.rw = 1; P.rh.set(x, y, z); } else { P.lw = 1; P.lh.set(x, y, z); } };
/* a hand of cards held to the chest; now and then one is laid down */
POSES.cards = (P, t, c) => { const u = (t / 11 + c.ph * 0.31) % 1, k = smooth(0.55, 0.62, u) * (1 - smooth(0.7, 0.78, u)); hand(P, -1, -0.07, 1.2 + c.dy, -0.31); hand(P, 1, 0.09 + 0.05 * k, 1.2 + c.dy + (c.T + 0.05 - 1.2 - c.dy) * k, -0.3 - 0.17 * k); P.rd.set(-1, 0.1, -0.2); P.lean = 0.08; P.head = -0.24 + 0.26 * smooth(0.8, 0.84, u) * (1 - smooth(0.94, 0.99, u)); };
/* a knife along a fish */
POSES.gut = (P, t, c) => { const u = (t / 3.2 + c.ph) % 1, k = smooth(0.1, 0.5, u) * (1 - smooth(0.7, 0.95, u)); hand(P, -1, -0.16, c.T + 0.05, -0.42); hand(P, 1, 0.18 - 0.22 * k, c.T + 0.07 + 0.05 * smooth(0.6, 0.75, u) * (1 - smooth(0.8, 0.98, u)), -0.42); P.rd.set(-0.8, -0.2, -0.4); P.lean = 0.2; P.head = -0.42; };
/* a wheel's handle, round and round */
POSES.crank = (P, t) => { const a = t * 2.1; hand(P, 1, 0.14, 1.06 + 0.17 * Math.sin(a), -0.42 + 0.13 * Math.cos(a)); hand(P, -1, -0.12, 1.0, -0.36); P.lw = 0.7; P.rd.set(-1, 0, 0); P.lean = 0.12 + 0.05 * Math.sin(a); P.head = -0.12; };
/* prayers. The Church has rites of its own and none of ours: one sits with a hand on each knee, or stands with both on the altar's edge */
POSES.pew = (P, t, c) => { hand(P, 1, 0.13, 1.13 + c.dy, -0.4); hand(P, -1, -0.13, 1.13 + c.dy, -0.38); P.rd.set(-0.6, 0.3, -0.5); P.lean = 0.09; P.head = -0.24 + Math.sin(t * 0.27 + c.ph) * 0.04; };
POSES.office = (P, t, c) => { hand(P, 1, 0.24, 1.1, -0.44); hand(P, -1, -0.24, 1.1, -0.44); P.rd.set(-0.6, -0.2, -0.5); P.lean = 0.06; P.head = -0.08 + Math.sin(t * 0.3 + c.ph) * 0.05; };
/* the squeezebox: its two ends drawn apart and pushed together, and he sways to it */
const wide = (t) => 0.5 + 0.5 * Math.sin(t * 1.9), open = (t) => 0.13 + 0.13 * wide(t);
POSES.squeeze = (P, t) => { const w = open(t); hand(P, 1, w, 1.12, -0.33); hand(P, -1, -w, 1.12 + 0.03 * wide(t), -0.33); P.rd.set(0, 0.2, -1); P.lean = 0.02 + 0.03 * Math.sin(t * 0.95); P.head = -0.12 + 0.05 * Math.sin(t * 0.95); };
let MAT = null; const GEO = {};
const solid = (parts) => { const p = [], n = [], q = [], col = new THREE.Color(); for (const [g0, hex] of parts) { const g = g0.index ? g0.toNonIndexed() : g0; col.set(hex); p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) q.push(col.r, col.g, col.b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(q, 3)); return g; };
const THINGS = {
  cards: () => solid([-0.36, -0.12, 0.12, 0.36].map((a, i) => [new THREE.BoxGeometry(0.052, 0.082, 0.0025).translate(0, 0.052, i * 0.003).rotateZ(-a), i % 2 ? 0xcfc4a6 : 0xc4b896])),
  gut: () => solid([[new THREE.BoxGeometry(0.018, 0.024, 0.1), 0x4a3222], [new THREE.BoxGeometry(0.004, 0.026, 0.15).translate(0, 0, -0.12), 0x9aa0a4]]),
};
/* one end of it in each hand, and the folds between: a mesh a metre long along x that is drawn as wide as the hands are apart */
const end = (s) => solid([[new THREE.CylinderGeometry(0.095, 0.095, 0.05, 6).rotateZ(Math.PI / 2), 0x5a2f1c], [new THREE.CylinderGeometry(0.06, 0.06, 0.012, 6).rotateZ(Math.PI / 2).translate(0.03 * s, 0, 0), 0xb8913c]]);
const folds = () => solid(Array.from({ length: 12 }, (_, i) => [new THREE.CylinderGeometry(i % 2 ? 0.088 : 0.07, i % 2 ? 0.07 : 0.088, 1 / 12, 6, 1, true).rotateZ(Math.PI / 2).translate((i + 0.5) / 12 - 0.5, 0, 0), i % 2 ? 0x7a2f28 : 0x8a3a30]));
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
const thing = (k, make) => new THREE.Mesh(GEO[k] || (GEO[k] = make()), MAT || (MAT = lambert({ vertexColors: true, side: THREE.DoubleSide }, { key: 'coast:roomfolk', fpars: '#define RIM_K 0.3', flight: RIM })));
function box(c) {
  const on = c.doing === 'squeeze' && c.settled > 0.5; let m = c.mine && c.mine.box; if (!on) { if (m) m.visible = false; return; }
  if (!m) { m = (c.mine || (c.mine = {})).box = new THREE.Group(); m.add(thing('boxL', () => end(-1)), thing('boxR', () => end(1)), thing('boxM', folds)); c.rig.root.add(m); }
  m.visible = true; c.rig.bones.handL.getWorldPosition(_a); c.rig.bones.handR.getWorldPosition(_b); c.rig.root.worldToLocal(_a); c.rig.root.worldToLocal(_b); const w = Math.max(0.12, _a.distanceTo(_b) - 0.09);
  m.position.copy(_a).add(_b).multiplyScalar(0.5); m.position.z -= 0.04; m.rotation.z = Math.atan2(_b.y - _a.y, _b.x - _a.x); if (_b.x < _a.x) m.rotation.z += Math.PI; m.children[0].position.x = -w / 2; m.children[1].position.x = w / 2; m.children[2].scale.x = w;
}
function holds(c) {
  if (!c.rig) return; box(c); for (const k in THINGS) {
    const on = c.doing === k && c.settled > 0.5; let m = c.mine && c.mine[k]; if (!on) { if (m) m.visible = false; continue; }
    if (!m) { m = (c.mine || (c.mine = {}))[k] = thing(k, THINGS[k]); c.rig.root.add(m); }
    m.visible = true; (k === 'cards' ? c.rig.bones.handL : c.rig.bones.handR).getWorldPosition(_a); c.rig.root.worldToLocal(_a); if (k === 'cards') { m.position.set(_a.x + 0.03, _a.y + 0.02, _a.z - 0.05); m.rotation.set(0.5, 0, 0); m.scale.setScalar(1.35); } else { m.position.set(_a.x - 0.02, _a.y - 0.05, _a.z - 0.06); m.rotation.set(-0.2, 0.9, 0); }
  }
}

/* ---------------- the way out ---------------- */
/* back from where one stands on coming in, to the wall */
const _q = { x: 0, z: 0 };
function doorOf(id, w = 1.3, h = 2.2) {
  const [x, z, yaw, y = 0] = G.rooms[id].row.stand, Z = Zones[id], bx = Math.sin(yaw), bz = Math.cos(yaw); let d = 0; for (; d < 4; d += 0.05) { _q.x = x + bx * d; _q.z = z + bz * d; if (Z.resolve(_q, 0.15, y, 1.6)) break; } return { x: x + bx * (d + 0.12), z: z + bz * (d + 0.12), yaw, w, h, y };
}

/* ---------------- the list ---------------- */
export const COAST = { ...PORT, ...CITY, ...HILL, ...AVENUE, ...OLDTOWN };
for (const id in COAST) {
  const row = COAST[id]; row.people = row.people.map(([look, day, o]) => [o && o.guard ? look : named(look), day, o]);
  if (row.talk) Voices.PLACE[id] = row.talk; CAST[id] = row;
}
const F = G.roomfolk, P0 = RoomFolk.prototype;
/* where somebody plays the squeezebox, the room's music is what he plays (the old port's tune, core/coast-scores.js), and any other time it is the street's */
const plays = () => F.people.some((c) => !c.gone && c.doing === 'squeeze');
const tune = (id) => { const row = G.rooms[id] && G.rooms[id].row; if (row && !row.music) row.music = (fight) => (!fight && G.zone === id && plays() ? 'coast-port' : null); };
F.enter = function (id) { const row = COAST[id]; if (row && !(row.door && row.door.w)) row.door = doorOf(id, ...(row.gap || [])); P0.enter.call(this, id); if (row && row.tune) tune(id); };
F.make = function (c) {
  const kind = COAST[c.room.id] && c.o.guard; if (!kind) { P0.make.call(this, c); return; } if (c.rig) return;
  const { look, scale } = guardLook(kind, c.id), g = new THREE.Group(); c.kind = kind; c.scale = scale; const w = { kind, look, scale, id: c.id }; body(w, g); c.rig = w.rig; c.rig.root.visible = true; c.sc = scale; c.anim = new HumanAnim(c.rig, { scale, r: rng('coast:room:breath:' + c.id) }); this.root.add(c.rig.root);
  c.anim.hold(c.o.sword ? heldItem('steelsword') : kind === 'quay' ? stave() : partisan(), null);
};
/* two floors laid side by side may leave a hair between them (the fish store's, over the water): a foot that finds nothing asks a hand's breadth to each side */
F.under = function (c, x, z) {
  const y = c.fy ?? c.pos.y, g = P0.under.call(this, c, x, z), next = c.path && c.path[c.seg + 1];
  /* one jostled off the line comes onto a stair from its side: whoever is on their way up takes the tread that is there */
  if (next && next[1] > y + 0.5 && COAST[this.in]) { const a = c.path[c.seg], l = Math.hypot(next[0] - a[0], next[2] - a[2]) || 1, q = Math.min(1, Math.max(0, ((x - a[0]) * (next[0] - a[0]) + (z - a[2]) * (next[2] - a[2])) / (l * l))), k = this.floor.groundAt(x, z, Math.max(y + 0.95, a[1] + (next[1] - a[1]) * q + 0.4)); if (k > g + 0.2) return k; }
  if (g > y - 0.3 || !COAST[this.in]) return g; let best = g; for (const [a, b] of [[0.09, 0], [-0.09, 0], [0, 0.09], [0, -0.09]]) { const k = this.floor.groundAt(x + a, z + b, y + 0.22); if (k <= y + 0.36) best = Math.max(best, k); }
  return best > y - 0.3 || this.floor.groundAt(x, z, y + 0.22) > y - 0.6 ? best : y;   /* and a doorstep with no floor laid under it is walked over */
};
F.drop = function (c) { P0.drop.call(this, c); c.mine = null; };
F.draw = function (c, dt, p) { P0.draw.call(this, c, dt, p); if (COAST[this.in]) holds(c); };
