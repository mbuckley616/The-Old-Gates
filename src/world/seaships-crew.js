/* global THREE */
// Who sails the open sea's ships (Session 3862), after the Gilded Coast's crews (world/coast-ships-crew.js). A crew stands in its ship's own space, feet and all, and is
// stepped there with her laid level at the middle of the numbers; then it is drawn where she is. So nothing carries them and nothing slides, whatever she does.
//   One crew of each sort of ship there is (`trader:aurenne`: a kind and a people, world/seaships-kinds.js), with whichever of that sort is nearest, dressed as its people are. They work her: one steers, one hauls, one keeps a look-out, one goes about. Those of
// the rail go to the side you are on, and look at you. Nobody is an enemy, and nobody can be hit.
import { G } from '../game/ctx.js';
import { HumanAnim } from '../actors/anim.js';
import { World } from './collide.js';
import { clamp, damp, dampAngle, rng, smooth, TAU } from '../core/util.js';
import { FarFolk, LOOKS, dressed, inks, lookOf, newLook } from './ironhaven-folk-body.js';

const NEAR = 85, FAR = 340, MOST = [3, 6, 9], N = 0, S = Math.PI, E = -Math.PI / 2, W = Math.PI / 2;
const SOUTH = [0xa8764e, 0x8a5a3a, 0x6b4430, 0x55362a, 0xb78558];
const M = (o) => ({ skirt: 'tunic', hairStyle: 'short', boots: 0x33261a, ...o });
Object.assign(LOOKS, {
  seaman1: M({ tunic: 0x8a6a44, wear: { cap: 0x4f7466, scarf: 0xb5743a }, beard: true }), seaman2: M({ tunic: 0xb9a884, wear: { kerchief: 0xa4642e, sash: 0x4f7466 }, bulk: 1.08 }), seaman3: M({ tunic: 0x5c6a62, wear: { cap: 0x6e4434 }, bulk: 1.1, beard: true }), seaman4: M({ tunic: 0xa08a62, wear: { straw: 0xb99c5e } }), seamaster: M({ tunic: 0x4a5a52, wear: { felt: 0x3a322a, scarf: 0xb5743a }, grey: true, beard: true, full: true, bulk: 1.2 }),
  crownsman1: M({ tunic: 0x9e2b26, wear: { cap: 0x2a2320, sash: 0xc8963a }, trim: 0xc8963a, shoulders: 1.05 }), crownsman2: M({ tunic: 0x8c1d19, wear: { cap: 0x2a2320, sash: 0xc8963a }, trim: 0xc8963a, beard: true, shoulders: 1.06 }), crownsman3: M({ tunic: 0x9e2b26, wear: { sash: 0xc8963a }, trim: 0xc8963a, bulk: 1.06 }), crownmaster: M({ tunic: 0x6e1613, wear: { felt: 0x1f1a17, sash: 0xc8963a, shawl: 0x2a2320 }, trim: 0xc8963a, grey: true, beard: true, bulk: 1.08 }),
  /* Aurenne's (Session 3910): olive to deep brown, linen and loose breeches, a sash, blue and white */
  compact1: M({ tunic: 0xe2dac6, skins: SOUTH, hose: [0xd8cdb4], wear: { sash: 0x2b5f99, kerchief: 0x2b5f99, breech: 0xd8cdb4 }, beard: true }), compact2: M({ tunic: 0x2f6197, skins: SOUTH, wear: { sash: 0xc99a3a, breech: 0xe2dac6 }, bulk: 1.06 }), compact3: M({ tunic: 0xcbbf9f, skins: SOUTH, wear: { kerchief: 0xe9e3d2, sash: 0x9b3046, puff: 0xe9e3d2 }, beard: true }), compact4: M({ tunic: 0xe9e3d2, skins: SOUTH, wear: { straw: 0xcdb27a, sash: 0x2b5f99, breech: 0x35506e } }), compactmaster: M({ tunic: 0x23507f, skins: SOUTH, wear: { felt: 0xe4dac3, sash: 0xd2a850, puff: 0xe9e3d2, shawl: 0x1c3f66 }, trim: 0xd2a850, grey: true, beard: true, full: true, bulk: 1.16 }),
  /* the Gatelands' who took to it: farm wool gone dark, no two alike */
  wrecker1: M({ tunic: 0x54483a, wear: { hood: 0x3f4438 }, beard: true, bulk: 1.05 }), wrecker2: M({ tunic: 0x5c4a34, wear: { cap: 0x3a3630, scarf: 0x6e3a28 }, beard: true, bulk: 1.1 }), wrecker3: M({ tunic: 0x4a4e42, wear: { kerchief: 0x6e3a28 }, bulk: 1.04 }), wrecker4: M({ tunic: 0x3e3a36, wear: { scarf: 0x8a7a58 }, beard: true, full: true, bald: true, bulk: 1.16, shoulders: 1.08 }),
  reaver1: M({ tunic: 0x2c2826, wear: { hood: 0x1d1a1a, shawl: 0x4a4038 }, beard: true, full: true, bulk: 1.16, shoulders: 1.12 }), reaver2: M({ tunic: 0x3a322c, wear: { shawl: 0x5a4e42 }, beard: true, full: true, hairStyle: 'long', bulk: 1.12, shoulders: 1.1 }), reaver3: M({ tunic: 0x262428, wear: { hood: 0x2c2826 }, bulk: 1.05, shoulders: 1.08 }), reaver4: M({ tunic: 0x453a30, wear: { shawl: 0x2c2826 }, bald: true, beard: true, full: true, bulk: 1.2, shoulders: 1.14 }), reaver5: M({ tunic: 0x33302e, wear: { cap: 0x4a1613, shawl: 0x3a322c }, beard: true, bulk: 1.08 }),
});

/* ---- what the hands do ---- */
const over = (t, o) => { const f = (((t + o) % 1) + 1) % 1; return f < 0.62 ? smooth(0, 0.62, f) : 1 - smooth(0.62, 1, f); };
const DO = {
  helm(P, t) { const a = 0.3 * Math.sin(t * 0.55) + 0.12 * Math.sin(t * 1.3); P.rw = P.lw = 1; P.rh.set(0.46 * Math.cos(a), 1.06 - 0.46 * Math.sin(a), -0.5); P.lh.set(-0.46 * Math.cos(a), 1.06 + 0.46 * Math.sin(a), -0.5); P.rd.set(0, 0.6, -0.8); P.lean = 0.05; P.twist = -a * 0.15; P.head = 0.04; },
  oar(P, t) { const k = Math.sin(t * 0.5) * 0.06; P.rw = 1; P.rh.set(0.32 + k, 1.06, -0.2); P.rd.set(0, 0.2, -1); P.lw = 0.8; P.lh.set(0.12 + k, 1.08, -0.28); P.lean = 0.08; P.head = 0.05; },
  shade(P, t) { const k = smooth(-0.2, 0.3, Math.sin(t * 0.21)); P.rw = k; P.rh.set(0.1, 1.72, -0.2); P.rd.set(-1, 0.1, -0.2); P.lw = 1; P.lh.set(-0.3, 1.12, 0.1); P.head = 0.05; P.twist = 0.45 * Math.sin(t * 0.17); },
  haul(P, t) { const a = over(t * 0.55, 0), b = over(t * 0.55, 0.5); P.rw = P.lw = 1; P.rh.set(0.06, 0.98 + 0.6 * a, -0.3); P.lh.set(-0.06, 0.98 + 0.6 * b, -0.3); P.rd.set(-0.6, 0.6, -0.4); P.lean = 0.1 - 0.08 * a; P.crouch = 0.12; P.head = 0.2; },
  /* both hands on the rail, the weight on them */
  rail(P, t, c) { P.rw = P.lw = 1; const y = c.rail; P.rh.set(0.24, y, -0.42); P.lh.set(-0.24, y, -0.42); P.rd.set(-0.2, 0, -1); P.lean = 0.1 + 0.02 * Math.sin(t * 0.7 + c.i); P.head = 0.02; },
  arms(P) { P.rw = P.lw = 1; P.rh.set(-0.1, 1.2, -0.2); P.lh.set(0.1, 1.17, -0.21); P.rd.set(-1, 0.1, 0); },
  /* an arm put up, and moved from side to side over the head */
  wave(P, t, c) { const k = Math.sin(t * 5.2); P.rw = 1; P.rh.set(0.3 + 0.17 * k, 1.96 - 0.04 * Math.abs(k), -0.14); P.rd.set(0.25 * k, 1, -0.15); P.lw = 0.8; P.lh.set(-0.24, c.rail, -0.4); P.lean = 0.04; P.head = 0.08; },
  /* hands about the mouth: a hail */
  call(P) { P.rw = P.lw = 1; P.rh.set(0.11, 1.55, -0.24); P.lh.set(-0.11, 1.55, -0.24); P.rd.set(-0.3, 0.9, -0.3); P.lean = 0.12; P.head = 0.1; },
  point(P, t) { P.rw = 1; P.rh.set(0.12, 1.46, -0.66 + 0.02 * Math.sin(t * 3)); P.rd.set(0, 0, -1); P.lw = 0.6; P.lh.set(-0.3, 1.1, 0.05); P.lean = 0.12; P.head = 0.05; },
  /* a fist shaken over the head */
  fist(P, t, c) { const k = Math.max(0, Math.sin(t * 7 + c.i)); P.rw = 1; P.rh.set(0.26, 1.66 + 0.28 * k, -0.2); P.rd.set(0, 1, -0.2); P.lw = 1; P.lh.set(-0.24, c.rail, -0.4); P.lean = 0.1 + 0.05 * k; P.head = 0.1; },
};
/* each hand: a look, a place [x, z] and which way they face, and what they do there. `rail`: goes to the side you are on, `side` metres in from her planks. `walk`: to
   and fro between places. `market`: the way a trader's master goes from her wheel to her hatch when she lies to for you, and the last of it is where they sell (Session 3910) */
const CREWS = {
  'trader:gate': [
    { look: 'seamaster', at: [0, 10.72], face: N, does: 'helm', market: [[1.5, 10.6], [2.9, 6.3], [2.9, 2.3], [1.95, 2.5], [1.8, 3.4], [0, 3.55]] }, { look: 'seaman1', rail: 7.5, does: 'rail', hails: true }, { look: 'seaman2', at: [0.75, -2.2], face: W - 0.6, does: 'haul' },
    { look: 'seaman3', walk: [[-2.05, -6.6], [-1.95, 4.4]] }, { look: 'seaman4', at: [1.2, -10.4], face: N, does: 'shade' },
  ],
  'patrol:crown': [
    { look: 'crownsman2', at: [0, 13.3], face: N, does: 'helm' }, { look: 'crownmaster', rail: 11.6, does: 'arms', hails: true, inn: 0.9 }, { look: 'crownsman1', rail: 5.6, does: 'rail' }, { look: 'crownsman3', rail: 0.7, does: 'arms' }, { look: 'crownsman2', rail: -5.3, does: 'rail' },
    { look: 'crownsman1', at: [0.6, -7.0], face: W, does: 'haul' }, { look: 'crownsman3', at: [0.45, -14.2], face: N, does: 'shade' }, { look: 'crownsman1', walk: [[1.3, -10.6], [1.35, 7.4]] },
  ],
  'trader:aurenne': [
    { look: 'compactmaster', at: [0, 8.05], face: N, does: 'helm', market: [[0.95, 8.1], [3.1, 5.0], [3.1, 0.95], [1.8, -0.6], [0, -0.85]] }, { look: 'compact1', rail: 2.6, does: 'rail', hails: true }, { look: 'compact2', at: [0.75, 0.9], face: W - 0.6, does: 'haul' },
    { look: 'compact3', walk: [[-2.2, -7.6], [-2.1, 0.6]] }, { look: 'compact4', at: [1.1, -10.6], face: N, does: 'shade' }, { look: 'compact2', at: [-2.0, 12.0], face: S, does: 'arms' },
  ],
  'raider:gate': [
    { look: 'wrecker4', at: [0, 12.3], face: N, does: 'helm' }, { look: 'wrecker1', rail: 5.8, does: 'rail' }, { look: 'wrecker2', rail: 0.4, does: 'rail' }, { look: 'wrecker3', rail: -3.6, does: 'rail' }, { look: 'wrecker2', at: [0.15, -11.6], face: N, does: 'shade', points: true }, { look: 'wrecker1', at: [0.62, -1.4], face: W - 0.7, does: 'haul' }, { look: 'wrecker3', rail: -7.0, does: 'arms' },
  ],
  'raider:mark': [
    { look: 'reaver4', at: [0.05, 10.95], face: N, does: 'oar' }, { look: 'reaver1', rail: 6.3, does: 'rail' }, { look: 'reaver2', rail: 3.8, does: 'rail' }, { look: 'reaver5', rail: -3.8, does: 'rail' }, { look: 'reaver3', rail: -6.2, does: 'rail' },
    { look: 'reaver1', at: [0.15, -12.5], face: N, does: 'shade', points: true }, { look: 'reaver5', at: [0.62, 0.35], face: W - 0.7, does: 'haul' }, { look: 'reaver2', rail: -9.0, does: 'arms' },
  ],
};
const V = () => new THREE.Vector3(), _p = V(), _l = V(), _v = V(), ID = new THREE.Matrix4(), facing = (dx, dz) => Math.atan2(-dx, -dz);

class Hand {
  constructor(crew, i, o) {
    this.crew = crew; this.i = i; this.o = o; this.id = `sea:${crew.kind}:${i}`; this.look = lookOf(this.id, o.look); this.ink = inks(this.look, newLook(this.id, this.look));
    this.x = this.z = this.y = this.yaw = 0; this.vx = this.vz = 0; this.phase = i * 1.7; this.stride = 0; this.d = 1e9; this.fresh = true; this.rig = null; this.rail = 1.05; this.does = null; this.wait = 0; this.leg = 1;
    this.st = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0, armed: false, block: false, action: null, gesture: null, look: null, rest: null, fall: 0 }; this.hands = (P, t) => { if (this.does) this.does(P, t, this); };
  }
  make(root) { const { rig } = dressed(this.id, this.o.look); this.rig = rig; this.anim = new HumanAnim(rig, { scale: this.look.h, r: rng(this.id) }); rig.root.visible = false; root.add(rig.root); }
}

export class SeaCrews {
  constructor(root) {
    this.root = root; this.crews = {}; let n = 0; for (const kind in CREWS) { const c = this.crews[kind] = { kind, root: new THREE.Group(), ship: null, men: [] }; c.root.matrixAutoUpdate = c.root.matrixWorldAutoUpdate = false; c.root.visible = false; root.add(c.root); c.zone = { groundAt: (x, z, y) => { const h = c.ship.deck.body.groundAt(x, z, y); return h > -1e8 ? h : y; } }; c.men = CREWS[kind].map((o, i) => new Hand(c, i, o)); n += c.men.length; }
    this.far = new FarFolk(n); this.far.mesh.name = 'sea:ships:folk'; root.add(this.far.mesh); this.bodies = this.shown = 0;
  }
  /* `on`: { kind: the ship of it that is nearest, and what she is about } */
  update(dt, on) {
    const p = G.player, eye = G.camera.position, row = []; this.far.begin(); let shown = 0;
    for (const kind in this.crews) {
      const c = this.crews[kind], b = on[kind], d = b ? Math.hypot(b.deck.pos.x - eye.x, b.deck.pos.z - eye.z) - b.H.L : 1e9, was = c.ship; c.ship = d < FAR ? b : null; c.root.visible = !!c.ship; if (!c.ship) { if (was) for (const m of c.men) { m.fresh = true; if (m.rig) m.rig.root.visible = false; } continue; }
      if (was !== b) for (const m of c.men) m.fresh = true; const H = b.H, q = b.q, l = b.deck.local(p.pos, _l), lx = l.x, lz = l.z, side = lx > 0 ? 1 : -1, away = Math.hypot(lx, lz), you = away < 260 && !p.dead;
      const sells = q && b.kind === 'trader' && !q.sour && q.v < 1.2 && (q.state === 'heave' || q.state === 'warp' || q.state === 'moored'); b.master = null;
      for (const m of c.men) {
        const o = m.o, bx = m.x, bz = m.z; let gx, gz, face = o.face ?? 0, does = DO[o.does] || null, go = 0;
        if (o.rail !== undefined) { const e = you ? side : m.side || (m.i % 2 ? 1 : -1); m.side = e; gz = o.rail; gx = e * (H.half(gz / H.L) - (o.inn || 0.62)); go = 1.3; face = e > 0 ? E : W; m.rail = clamp(H.side(gz / H.L) - H.deckAt(gz / H.L) + 0.07, 0.85, 1.2); if (you) { const f = facing(lx - m.x, lz - m.z), a = Math.atan2(Math.sin(f - face), Math.cos(f - face)); face += clamp(a, -0.7, 0.7); } }
        else if (o.walk) { const [a, z] = o.walk[m.leg]; gx = a; gz = z; go = 1.0; if (m.wait > 0) { m.wait -= dt; gx = m.x; gz = m.z; if (m.wait <= 0) m.leg = (m.leg + 1) % o.walk.length; does = DO.arms; face = m.yaw; } }
        else if (o.market && (sells || m.mk > 0)) {
          const last = o.market.length, P = (i) => (i ? o.market[i - 1] : o.at); if (m.fresh || !(m.mk >= 0)) m.mk = m.fresh && sells ? last : 0; /* (a master first seen while under way had no number to count from, and never came down to the hatch: Session 3937) */ const to = sells ? last : 0; let n = m.mk === to ? to : m.mk + Math.sign(to - m.mk); if (m.mk !== to && Math.hypot(P(n)[0] - m.x, P(n)[1] - m.z) < 0.06) { m.mk = n; n = n === to ? to : n + Math.sign(to - n); }
          [gx, gz] = P(n); go = 1.35; if (m.mk === last && sells) { b.master = m; does = DO.arms; if (you && away < 30) { const f = facing(lx - m.x, lz - m.z), a = Math.atan2(Math.sin(f), Math.cos(f)); face = clamp(a, -1.2, 1.2); } }
        }
        else { gx = o.at[0]; gz = o.at[1]; }
        if (m.fresh) { if (o.walk) { gx = o.walk[0][0]; gz = o.walk[0][1]; m.leg = 1; m.wait = 0; } m.x = gx; m.z = gz; m.y = b.deck.body.groundAt(gx, gz, H.deckAt(gz / H.L) + 0.3); m.vx = m.vz = 0; }
        else if (go) { const dx = gx - m.x, dz = gz - m.z, r = Math.hypot(dx, dz), s = Math.min(r, go * dt); if (r > 0.02) { m.x += dx / r * s; m.z += dz / r * s; face = facing(dx, dz); does = null; } else if (o.walk && m.wait <= 0) m.wait = 5 + (m.i % 3) * 2; m.vx = dt > 0 ? (m.x - bx) / dt : 0; m.vz = dt > 0 ? (m.z - bz) / dt : 0; m.y = b.deck.body.groundAt(m.x, m.z, m.y + 0.3); }
        /* and what they do about you */
        const still = Math.hypot(m.vx, m.vz) < 0.2; if (still && q && you) {
          const h = G.t - (q.hailAt ?? -99); if (o.hails && h < 9) does = h < 1.7 ? DO.call : DO.wave; if (b.kind === 'trader' && o.rail !== undefined && h > 14 && away < 120) does = DO.wave;
          if (b.kind === 'raider' && q.state !== 'way' && q.state !== 'leave') { if (o.points) { face = facing(lx - m.x, lz - m.z); does = away < 150 && m.i % 2 ? DO.point : DO.shade; } else if (o.rail !== undefined && away < 70 && Math.sin(G.t * 0.6 + m.i * 2) > 0.1) does = DO.fist; }
        }
        const v = Math.hypot(m.vx, m.vz); m.phase = (m.phase + v * dt * TAU / 1.5) % TAU; m.stride = damp(m.stride, v > 0.2 ? 1 : 0, 8, dt); m.yaw = m.fresh ? face : dampAngle(m.yaw, face, 5, dt); m.does = does; m.mark = you && (o.rail !== undefined || o.points || b.master === m) && away < 110; m.fresh = false;
        b.deck.world(m.x, m.y, m.z, _p); m.wx = _p.x; m.wy = _p.y; m.wz = _p.z; m.d = _p.distanceTo(eye); shown++; row.push(m);
      }
    }
    row.sort((a, b) => a.d - b.d); const most = MOST[G.quality ?? 2]; let n = 0, made = false;
    for (const m of row) {
      let body = n < most && m.d < NEAR + (m.rig && m.rig.root.visible ? 8 : 0); if (body && !m.rig) { if (made) body = false; else { m.make(m.crew.root); made = true; } }
      if (body) { n++; this.body(m, dt); continue; } if (m.rig) m.rig.root.visible = false; this.far.put(m.wx, m.wy, m.wz, m.yaw + m.crew.ship.deck.yaw, m.phase, m.stride, m.ink, false);
    }
    this.far.end(); this.bodies = n; this.shown = shown;
  }
  body(m, dt) {
    const s = m.st, root = m.rig.root, deck = m.crew.ship.deck, X = m.crew.root.matrixWorld; root.visible = true; s.x = m.x; s.y = m.y; s.z = m.z; s.yaw = m.yaw; s.vx = m.vx; s.vz = m.vz; s.gesture = m.does ? m.hands : null; s.look = m.mark ? deck.local(G.player.headPos(_v), _v) : null;
    const zone = World.zone; World.zone = m.crew.zone; X.copy(ID); try { m.anim.update(dt, s); } finally { World.zone = zone; } X.copy(deck.m); root.updateMatrixWorld(true);
  }
  hide() { for (const k in this.crews) { const c = this.crews[k]; c.root.visible = false; c.ship = null; for (const m of c.men) { m.fresh = true; if (m.rig) m.rig.root.visible = false; } } this.far.begin(); this.far.end(); }
}
void S;
