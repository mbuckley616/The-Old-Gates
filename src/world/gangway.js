/* global THREE */
// Your ship at a quay, and the plank between them (Session 3863; docs/regions/the-sea.md: "The hours pass, and you wake at that quay"). A harbour with a quay has a
// berth: where she lies against it, where you wake on it, and where the plank goes from. Whoever crosses by the chart wakes ashore there with her tied up behind them
// (`skip`, game/crossing.js), and a rest ashore brings her round to the same place (`fetch` there). A harbour with no quay built yet has no row, and you stay aboard.
//   The plank is out whenever she lies in her berth, however she came to be there, and is drawn in as she leaves it. Nothing about it is saved.
//   It is a floor of its own (world/deck.js), laid afresh every step from a stone that stands still to a rail that does not, as the planks among the ships in the fog are.
// Inside her rail there is a step to it (`STEP`, world/ship.js), so that the whole way aboard and back is walked. Nothing here may import a piece of the Coast: its numbers are written out.
import { G, say } from '../game/ctx.js';
import { angDelta, clamp } from '../core/util.js';
import { REGIONS } from './regions.js';
import { Deck } from './deck.js';
import { Mesher, SURF } from './kit.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3();
/* (the plank lies where her step is, `STEP`: clear of every shroud. At Redmouth she lies 2.2 m further astern than she did, and at Portclare, with a rock behind her and a tower before the plank's foot, neither can move, and the plank goes aslant; Session 3937) */
/* in the numbers of the region it is in. `ship`: her middle and heading; `wake`: x, the floor, z, and the way you face; `foot`: the plank's end on the stone; `rail`: its other end, in her own space */
export const BERTHS = {
  redmouth: { region: 'vale', ship: [353.14, 354.18, -0.12], wake: [342.6, 1.35, 351, Math.PI / 2], foot: [344.9, 1.42, 353.4], rail: [-3.4, 3.16, 0] },
  portclare: { region: 'coast', ship: [613.2, 755.5, -0.227], wake: [601.4, 3.5, 757.2, 1.35], foot: [603.8, 3.58, 758.1], rail: [-3.45, 3.12, 0] },
};
/* how far from her berth, in metres and radians, she is still in it */
const NEAR = 1.6, TURN = 0.12, WIDE = 0.42;
/* Brought in by hand (Session 3874): with her sails in, at no more than `pace` metres a second, within `side` and `along` of her place at the quay and within `turn` of lying
   along it, she is worked in to it, `way` metres and `swing` radians a second at the most, and the plank goes out as it always does. She lies to whichever way she came, so
   there are two places at a quay, and the second is the first turned round about the plank's foot. Setting a sail takes her off again.
   A berth may be on something that moves, or is not always there (`Gangway.add`; world/seaisle-landing.js, Session 3918): its row answers for where it is now, `on` says whether there is a berth at all,
   and while it is `slack` she is not worked in to it nor held. It may have a `side` and a `turn` of its own, and a plank as `wide` as it likes (half of it, in metres). */
const TIE = { pace: 3.2, side: 13, along: 20, turn: 0.75, way: 1.3, swing: 0.13 };
const CLEAR = { off: 8, far: 16, ahead: 9, along: 40, way: 2 };
const lies = (b, about) => { const [x, z, yaw] = b.ship, l = 2 * b.rail[2]; return about ? { x: x + l * Math.sin(yaw), z: z + l * Math.cos(yaw), yaw: yaw + Math.PI, rail: [-b.rail[0], b.rail[1], b.rail[2]] } : { x, z, yaw, rail: b.rail }; };
const places = ([id, b]) => [false, true].map((about) => { const rail = about ? [-b.rail[0], b.rail[1], b.rail[2]] : b.rail; return Object.getOwnPropertyDescriptor(b, 'ship').get ? { id, b, about, rail, get x() { return lies(b, about).x; }, get z() { return lies(b, about).z; }, get yaw() { return lies(b, about).yaw; } } : { id, b, about, ...lies(b, about) }; });
const PLACES = Object.entries(BERTHS).flatMap(places), there = (q) => q.b.on !== false;
/* the plank is bowed up in its middle, so that whoever walks it is over the top of her rail before they come to her side (what is solid of a rail stands out further than it is drawn: world/ship.js) */
const CAMBER = 0.35;
/* her berth at a harbour, in the world's numbers: [x, z, yaw], or null where there is no quay */
export const berthAt = (id) => { const b = BERTHS[id]; if (!b) return null; const o = REGIONS[b.region].origin; return [b.ship[0] + o[0], b.ship[1] + o[1], b.ship[2]]; };

export const Gangway = {
  at: null, place: null, held: null, from: null, stuck: 0, way: 0, d: null, root: null, len: 0,
  /* a berth that is no harbour's, and so is not in `BERTHS`: nobody wakes at it */
  add(id, b) { PLACES.push(...places([id, b])); },
  /* the place at a quay she is lying in, or null */
  berth(s) { for (const q of PLACES) if (there(q) && q.b.region === s.zone && G.zone === s.zone && Math.hypot(s.x - q.x, s.z - q.z) < NEAR && Math.abs(angDelta(s.yaw, q.yaw)) < TURN && Math.abs(s.v) < 0.4) return q; return null; },
  /* asked by the ship before she moves: whether the quay has hold of her, and if it has she is worked in to it here */
  tie(s, dt) {
    for (const k of ['held', 'from']) { const q = this[k]; if (q && (!there(q) || q.b.region !== s.zone || Math.hypot(s.x - q.x, s.z - q.z) > CLEAR.along + 5)) this[k] = null; }   /* (she has been put down somewhere else, by the chart or a save) */
    if (!s.cross || !s.ship || G.zone !== s.zone || s.set || s.v > TIE.pace) { if (this.from) this.cast(s, dt); this.held = null; return false; }
    if (!this.held) { let best = 1e9; for (const q of PLACES) { if (q.b.region !== s.zone || !there(q) || q.b.slack) continue; const dx = s.x - q.x, dz = s.z - q.z, c = Math.cos(q.yaw), n = Math.sin(q.yaw), u = Math.abs(dx * c - dz * n), w = Math.abs(dx * n + dz * c); if (u > (q.b.side || TIE.side) || w > TIE.along || Math.abs(angDelta(s.yaw, q.yaw)) > (q.b.turn || TIE.turn) || u + w > best) continue; best = u + w; this.held = q; } if (!this.held) return false; this.stuck = 0; if (best > NEAR) say('ship_wheel', _a.set(s.x, 1, s.z), 0.6); }
    if (this.stuck > 4 || this.held.b.slack) return false; const q = this.from = this.held, dx = q.x - s.x, dz = q.z - s.z, d = Math.hypot(dx, dz), a = angDelta(s.yaw, q.yaw); s.v *= Math.exp(-1.1 * dt); if (s.v < 0.05) s.v = 0; s.spin *= Math.exp(-2 * dt);
    this.way = Math.min(TIE.way, (this.way || 0) + dt * 0.5, 0.12 + d * 0.35); const m = Math.min(d, this.way * dt), t = Math.sign(a) * Math.min(Math.abs(a), (0.01 + Math.min(TIE.swing, Math.abs(a) * 0.5)) * dt), mx = (d ? dx / d * m : 0) + s.fx * s.v * dt, mz = (d ? dz / d * m : 0) + s.fz * s.v * dt;
    /* the whole of it, or what of it she can do without touching anything: she turns where she cannot come in yet, and comes along where she cannot turn */
    for (const [e, f, g] of [[mx, mz, t], [0, 0, t], [mx, mz, 0], [mx * 0.5 - dz / (d || 1) * m, mz * 0.5 + dx / (d || 1) * m, 0], [mx * 0.5 + dz / (d || 1) * m, mz * 0.5 - dx / (d || 1) * m, 0]]) if (Math.abs(e) + Math.abs(f) + Math.abs(g) > 1e-7 && !s.touch(s.x + e, s.z + f, s.yaw + g)) { s.x += e; s.z += f; s.yaw += g; this.stuck = 0; return true; }
    if (d > NEAR * 0.6 || Math.abs(a) > TURN * 0.6) { this.stuck += dt; s.v = 0; } return true;
  },
  /* and as she leaves she is pushed off: out from the quay `CLEAR.off` metres, and slow to gather way and to turn until she is. With the wheel put over at once she swung her stern
     into the tower at Portclare within two seconds, whichever way it was, and took in the sail one had just set */
  cast(s, dt) {
    const q = this.from, c = Math.cos(q.yaw), n = Math.sin(q.yaw), dx = s.x - q.x, dz = s.z - q.z, out = q.rail[0] < 0 ? 1 : -1, u = (dx * c - dz * n) * out, w = Math.abs(dx * n + dz * c), ox = c * out, oz = -n * out, shut = s.touch(s.x + s.fx * CLEAR.ahead, s.z + s.fz * CLEAR.ahead, s.yaw); if (!s.set || s.zone !== q.b.region || u > CLEAR.off && !shut || u > CLEAR.far || w > CLEAR.along || u < -3) { this.from = null; return; }
    this.way = Math.min(CLEAR.way, (this.way || 0) + dt * 1.2); const m = this.way * dt, k = clamp(u / CLEAR.off, 0, 1), most = 0.012 + 0.2 * k * k; s.v = Math.min(s.v, 0.5 + 5 * k * k); s.spin = clamp(s.spin, -most, most); const at = s.touch(s.x, s.z, s.yaw), can = (h) => !h || at && h.n <= at.n; if (can(s.touch(s.x + ox * m, s.z + oz * m, s.yaw))) { s.x += ox * m; s.z += oz * m; }
    /* lying with her bow to a shoal she makes no way at all until she has been swung round to face away from the quay (the second place at Portclare: five metres of water before her) */
    if (shut) { s.v = 0; s.spin = 0; const t = clamp(angDelta(s.yaw, Math.atan2(-ox, -oz)), -1, 1) * 0.3 * k * dt; if (can(s.touch(s.x, s.z, s.yaw + t))) s.yaw += t; }
  },
  update(s) {
    const q = s.cross && s.ship ? this.berth(s) : null;
    if (q !== this.place) { if (this.at) this.off(); if (q) this.out(q, s); }
    if (this.at) this.lay(s);
  },
  out(q, s) {
    const b = this.b = q.b, W = b.wide || WIDE; this.place = q; this.at = q.id; s.ship.deck.world(...q.rail, _b); const h = this.len = _a.set(...b.foot).distanceTo(_b) / 2;
    const d = this.d = new Deck('gangway', b.region, { out: () => 1e9, reach: h + 2, low: -1e6 }), up = (z) => CAMBER * (1 - (z / h) * (z / h)); d.body.floor(0, 0, W, h, 0, (x, z) => up(z));   /* (its far end is to -z: her rail) */
    const M = new Mesher(3863), N = 8, T = 0.07; for (let k = 0; k < 3; k++) for (let i = 0; i < N; i++) {
      const x = (k - 1) * W * 0.67, w = W * 0.32, a = -h + 2 * h * i / N, c = -h + 2 * h * (i + 1) / N, A = up(a), C = up(c); M.ink([0x8a6c44, 0x7d6240, 0x92744b][k], SURF.wood, 0.05);
      M.quad([x - w, A, a], [x - w, C, c], [x + w, C, c], [x + w, A, a]).quad([x - w, A - T, a], [x + w, A - T, a], [x + w, C - T, c], [x - w, C - T, c]);
      for (const e of [-1, 1]) { const q = [[x + e * w, A - T, a], [x + e * w, C - T, c], [x + e * w, C, c], [x + e * w, A, a]]; M.quad(...(e < 0 ? q : q.reverse())); } if (!i || i === N - 1) { const z = i ? c : a, q = [[x - w, -T, z], [x + w, -T, z], [x + w, 0, z], [x - w, 0, z]]; M.quad(...(i ? q : q.reverse())); }
    }
    M.ink(0x5a4630, SURF.wood, 0.1); for (let z = -h + 0.25; z < h - 0.1; z += 0.45) M.box(0, up(z) + 0.012, z, W * 0.94, 0.02, 0.03); for (const z of [-h * 0.6, h * 0.6]) M.box(0, up(z) - T - 0.03, z, W * 0.9, 0.035, 0.06);
    this.root = M.mesh('sea:gangway'); this.root.castShadow = this.root.receiveShadow = this.root.matrixAutoUpdate = true; G.scene.add(this.root); d.lay();
  },
  off() { this.d.lift(); G.scene.remove(this.root); this.root.geometry.dispose(); if (G.player.deck === this.d) G.player.deck = null; if (G.zone === this.b.region) say('ship_wheel', this.root.position, 0.6); this.at = this.place = this.d = this.root = null; },
  lay(s) {
    const b = this.b; _a.set(...b.foot); s.ship.deck.world(...this.place.rail, _b); const dx = _b.x - _a.x, dz = _b.z - _a.z, yaw = Math.atan2(-dx, -dz), p = Math.atan2(_b.y - _a.y, Math.hypot(dx, dz)), l = _a.distanceTo(_b), t = this.len / l;
    /* her rail keeps her end, and the other slides a little on the stone as she works */
    this.d.set(_b.x - dx * t, _b.y - (_b.y - _a.y) * t, _b.z - dz * t, yaw, p, 0, true); this.root.position.copy(this.d.pos); this.root.rotation.set(p, yaw, 0, 'YXZ'); this.root.visible = true;
  },
  /* you, ashore and on your feet, she lying behind you; and whoever is with you beside you */
  wake(id, s) {
    this.held = this.from = null;
    const [x, y, z, yaw] = BERTHS[id].wake, p = G.player; if (s.helm) s.letGo(); p.deck = null; p.deckK = 0; p.mode = 'move'; p.act = null; p.pos.set(x, y + 0.02, z); p.vel.set(0, 0, 0); p.yaw = yaw; p.wet = 0; p.grounded = true; if (p.anim) p.anim.started = false; if (p.cape && p.cape.reset) p.cape.reset();
    G.cam.yaw = yaw; G.cam.pitch = 0.1; G.cam.init = false; const a = G.ally; if (a) { a.deck = null; a.pos.set(x + Math.cos(yaw) * 1.1, y + 0.02, z - Math.sin(yaw) * 1.1); a.vel.set(0, 0, 0); a.fresh = true; }
  },
};
