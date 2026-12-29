/* global THREE */
// The missing crews of the eleven ships in the fog (Session 3851; world/fogtie.js says when and what they do). They are not the dead: each is whole, dressed as their own
// ship's age dressed, pale and wet with the fog, and asleep. They work as people do who have done one thing every night for three hundred
// years. From the moment the last chest is opened their eyes are open, and on you (world/fogstare.js; Session 3952). Struck down, one comes apart into the fog it stepped out of, and nothing lies there.
//   There is nothing in their hands and they strike no blow: they take hold of you and walk you to the rail (Session 3904; world/foggrab.js), and come up out of the water as well (world/fogclimb.js).
//   Those far off in the white are the far figure (one draw for all); one that you come close to comes apart, and stands there again when you have gone by.
import { G } from '../game/ctx.js';
import { KINDS } from '../actors/foes.js';
import { HumanAnim } from '../actors/anim.js';
import { hands, hangs } from './foggrab.js'; import { afloat, drips, tell, water } from './fogclimb.js'; import { crawl, hop, indoors, trail, turned } from './fogcrawl.js'; import { stares, unseen } from './fogstare.js';
import { atHelm, beside, tossed } from './fogcast.js';
import { FarFolk, LOOKS, dressed, inks, lookOf, newLook } from './ironhaven-folk-body.js';
import { SHIP, half, wide } from './ship.js';
import { Zones } from './collide.js';
import { angDelta, clamp, damp, dampAngle, lerp, rng, smooth, TAU } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3(), _y = new V3(0, 1, 0), _q = new THREE.Quaternion(), PALE = [0xb9b2a4, 0xaeaa9e, 0xc0b7a6];
/* by the ship: what they wore when they came. First guesses, all of them, at the age each ship is of */
const WORN = {
  tub: { skirt: 'tunic', tunic: 0x6d6a5c, hairStyle: 'short', beard: true, wear: { hood: 0x55584f } }, long: { skirt: 'tunic', tunic: 0x4a4034, hairStyle: 'long', beard: true, full: true, bulk: 1.12, shoulders: 1.08, wear: { shawl: 0x6a5f50 } },
  carrack: { skirt: 'tunic', tunic: 0x6b3a33, hairStyle: 'short', trim: 0x9a8452, wear: { cap: 0x3a2a26, sash: 0x9a8452 } }, galley: { skirt: 'tunic', tunic: 0x8d8468, hairStyle: 'short', wear: { kerchief: 0x40565a } },
  lugger: { skirt: 'tunic', tunic: 0x37464c, hairStyle: 'short', beard: true, wear: { cap: 0x2a3034 } }, twin: { skirt: 'tunic', tunic: 0x8a6a42, hairStyle: 'long', wear: { sash: 0xa08a5c } },
  junk: { skirt: 'tunic', tunic: 0x54423c, hairStyle: 'tail', wear: { sash: 0x7a3a2c } }, hulk: { skirt: 'tunic', tunic: 0x5c5a4c, hairStyle: 'short', beard: true, wear: {} }, lighter: { skirt: 'tunic', tunic: 0x6a5a44, hairStyle: 'short', bulk: 1.1, wear: { cap: 0x44392c } },
  great: { skirt: 'tunic', tunic: 0x3c4450, hairStyle: 'tail', trim: 0xa49c86, wear: { cap: 0x23262c, scarf: 0xa49c86 } }, cutter: { skirt: 'tunic', tunic: 0x2f5046, hairStyle: 'short', trim: 0xc9a453, wear: { sash: 0xc9a453 } },
};
for (const k in WORN) LOOKS['fog:' + k] = { ...WORN[k], boots: 0x2c2822, skins: PALE };

/* what a hand does here. `haul`: hand over hand on a line; `throw`: a coil swung back and let go (`c.u`, 0 to 1); `feel`: a hand put out before a face that cannot see */
export const HANDS = {
  haul(P, t) { const a = Math.sin(t * 2.7) * 0.5 + 0.5; P.rw = P.lw = 1; P.rh.set(0.08, 1.02 + 0.12 * a, -0.62 + 0.34 * a); P.lh.set(-0.08, 1.08 - 0.1 * a, -0.28 - 0.34 * a); P.rd.set(-0.2, 0.2, -1); P.lean = 0.02 - 0.2 * a; P.crouch = 0.14; P.twist = 0.16 * (a - 0.5); P.head = 0.16; },
  throw(P, t, u) { const k = smooth(0, 0.42, u) - 1.5 * smooth(0.5, 0.66, u); P.rw = 1; P.rh.set(0.34, 1.12 + 0.55 * Math.max(0, -k) + 0.1 * k, 0.32 * Math.max(0, k) - 0.62 * Math.max(0, -k) - 0.1); P.rd.set(0.1, 0.5, -0.8); P.lw = 0.9; P.lh.set(-0.22, 1.1, -0.4); P.twist = -0.55 * k; P.lean = 0.08 - 0.12 * k; P.head = 0.1; },
  feel(P, t) { const k = Math.sin(t * 0.9), m = Math.sin(t * 1.7 + 1); P.rw = 1; P.rh.set(0.16 + 0.2 * k, 1.26 + 0.05 * m, -0.56); P.rd.set(0.2 * k, 0.1, -1); P.lw = 0.5; P.lh.set(-0.26, 0.98, -0.2); P.lean = 0.07; P.head = 0.12; P.twist = -0.12 * k; },
};
const still = (f, dt) => { f.vel.x = damp(f.vel.x, 0, 7, dt); f.vel.z = damp(f.vel.z, 0, 7, dt); };
const WET = new Set(['swim', 'grope', 'sink', 'drop', 'fall', 'paw']);
export const SLEEPER = {
  ...KINDS.bandit, hp: 58, power: 11, posture: 46, armor: 0.05, walk: 1.3, run: 3.3, fight: 2.0, hurry: 3.6, turn: 5, sight: 60, leash: 90, gap: [1.1, 2.3], moves: [], gold: [0, 0], loot: [], idle: 'stand', name: 'Sleeper', bloodless: true, voice: null, cry: 'fog_sigh', dies: 'fog_gone', asleep: true,
  attach(f, T) { const o = f.row;
    /* (two of each ship's crew are all there are of it: whoever looks like another shares his shape; Session 3952) */
    let h = 0; for (let i = 0; i < f.id.length; i++) h = (h * 31 + f.id.charCodeAt(i)) >>> 0; f.crew = o.crew; f.stareN = h % 97; f.lookId = 'fog:look:' + o.crew + ':' + h % 2; f.rig = dressed(f.lookId, 'fog:' + o.crew).rig; f.anim = new HumanAnim(f.rig, { scale: f.scale, r: T }); f.rig.shut = !!o.asleep;
    f.anim.hold(null, null); f.edge = []; f.hands = '';
    /* (the pose is made afresh each step by the enemy's own; what its hands are at is put in as it is handed over) */
    const up = f.anim.update.bind(f.anim); f.anim.update = (dt, s) => { if (f.tiny) return true; /* (far off he is not drawn: world/fogstare.js, `Few`) */ let look = null; if (!f.dead) { s.armed = false; if (f.doing && !f.act && f.mode !== 'stagger') s.gesture = f.doing; if (f.hands) tell(f, s); if (!f.rig.shut && G.player && !G.player.dead && f.hands !== 'hold') look = G.player.headPos(f.eyes || (f.eyes = new V3())); } s.look = look; const o = up(f.hands === 'stare' ? dt * 0.35 : dt, s); turned(f); if (f.cling && look) { /* (hung on a mast, over his shoulder) */ const a = clamp(angDelta(f.yaw, Math.atan2(f.pos.x - look.x, f.pos.z - look.z)), -1.9, 1.9), b = f.rig.bones; _q.setFromAxisAngle(_y, a * 0.24); for (const n of ['chest', 'neck', 'head', 'head']) b[n]?.quaternion.premultiply(_q); f.rig.root.updateMatrixWorld(true); } return o; };
    /* held on to you, in the water or on a ship's side, he is where that puts him, and falls and is stopped by nothing */
    const walks = f.physics.bind(f); Object.defineProperty(f, 'adrift', { get: () => afloat(f) }); Object.defineProperty(f, 'awash', { get: () => WET.has(f.hands) }); f.physics = (dt) => { if (!f.dead && afloat(f)) { f.grounded = false; f.airT = 0; return; } walks(dt); };
  },
  /* you on its planks, and it comes; you gone from them, and it comes after you, or stands at the rail nearest you with its face to you */
  think(f, dt, tg) {
    const S = f.on, p = G.player; if (!S || !p) return true; if (f.hands === 'stare') { f.mode = 'move'; stares(f, dt, p); return true; } if (f.hands === 'hold') { f.mode = 'move'; f.ai = 'fight'; return true; } if (afloat(f)) { f.mode = 'move'; f.ai = 'fight'; water(f, dt, p, f.crewmen(), f.where(), f.dice); return true; }
    if (f.hands !== 'reach' && (f.mode === 'hurt' || f.mode === 'stagger')) return false; f.doing = null; if (f.dripT > 0) drips(f, dt);
    if (f.work && !f.hurtBy) { f.vel.x = damp(f.vel.x, 0, 7, dt); f.vel.z = damp(f.vel.z, 0, 7, dt); f.yaw = dampAngle(f.yaw, S.yaw + f.face, 5, dt); f.doing = f.work; return true; }
    if (f.hands === 'reach' && (p.dead || !S.has(p.pos) && !hangs(p))) f.hands = ''; if (p.dead || f.hands === 'reach') { if (f.hands) hands(f, dt, p); else still(f, dt); return true; }
    if (f.ai !== 'fight') f.aggro(true); f.unbalk(); if (!f.grounded && !f.slide) return true;
    if (atHelm(f, dt, p)) return true;
    /* on your planks: straight at you, or round what is there if that is as quick; and where it is not, over it, whatever it is (world/fogcrawl.js; Session 3952) */
    const D = S.deck, up = !!hangs(p) && Math.hypot(p.pos.x - f.pos.x, p.pos.z - f.pos.z) < 7 && p.pos.y - f.pos.y > -3.2 && p.pos.y - f.pos.y < 1.6, here = !up && S.has(p.pos) && !(p.wet > 0.6) && p.mode !== 'dive'; if (here) {
      const a = D.local(f.pos, _a), x = a.x, y = a.y, z = a.z, b = D.local(p.pos, _b), W = D.way, ok = W.work(), d = Math.hypot(b.x - x, b.z - z), plain = !f.slide && d < 1.6 && !(D.inside && D.inside(x, y + 0.1, z) !== D.inside(b.x, b.y + 0.1, b.z)) && b.y - y > -0.9 && b.y - y < 1.25 /* (you on a cask, and he at the foot of it) */ || !f.slide && Math.abs(b.y - y) < 0.75 && (d < 1.2 || !ok || W.line(x, y, z, b.x, b.y, b.z)); if (plain) { hands(f, dt, p); return true; }
      if (G.t > (f.crT || 0) && p.grounded && G.t > (f.cool > 2 ? 1e9 : 0)) { f.crT = G.t + 0.6; const I = indoors(D, f.pos, p.pos, -1.1); if (I) { f.slide = false; crawl(f, I, D); return true; } const j = !f.slide && !(S.id === 'mine' && f.loosed()) /* (aboard her already, he does not leap off to come at you by another ship's deck: she is going; Session 4075) */ && hop(f.pos, p.pos); if (j) { crawl(f, j, D); return true; } let w = trail(f.pos, _c.set(p.pos.x, p.pos.y, p.pos.z), -1.1); /* (up to your own height, or it is no way to you: he stopped at the foot of what you stood on, and over your head when you were below) */ const by = (q) => q && q.length > 1 && Math.abs(q[q.length - 1].y - p.pos.y) < 1.2; if (!by(w)) { w = trail(f.pos, _c, 0); if (!by(w)) w = null; } const n = !f.slide && ok ? W.path(W.node(x, y, z), W.node(b.x, b.y, b.z)) : null; f.slide = false; if (w && w.length > 1 && !w.sea && (!n || w.secs < n.length * 0.33 / f.k.run + 0.3)) { crawl(f, w, D); return true; } f.byway = !!n; }
      const w = f.byway && W.to(f, b.x, b.y, b.z, _c); if (w) { f.steer(w.x, w.z, d > 4 ? f.k.run : f.k.fight, dt); return true; } hands(f, dt, p); return true;
    }
    /* you hang on a net or a ladder within their reach: to the rail over you, and down with both hands (Session 3991) */
    if (up) { const q = S.rail(p.pos, f, _a), dx = q.x - f.pos.x, dz = q.z - f.pos.z, l = Math.hypot(dx, dz); if (l > 0.55) { const a = D.local(q, _b), w = D.way.work() && D.way.to(f, a.x, a.y, a.z, _c); f.steer(w ? w.x : q.x, w ? w.z : q.z, l > 2 ? f.k.run : f.k.fight, dt); } if (l < 1.1) hands(f, dt, p, true); return true; }
    /* your ship is loose, and you are on her (world/fogcast.js; Session 4075) */
    if (f.loosed() && beside(f, dt, p, S)) return true;
    /* you are off them. Those who are nearest you come after you, over the rail and down her side, on to the next planks or into the water; the others go to the rail, and look */
    if (f.after3(p)) { if (G.t > (f.crT || 0)) { f.crT = G.t + 1 + (f.stareN % 7) * 0.1; f.slide = false; /* a leap, if there is one to be made: before any way round is thought of (Session 3991) */ const j = hop(f.pos, p.pos); if (j) { crawl(f, j, D); return true; } const q = S.rail(p.pos, f, _c), dx = q.x - f.pos.x, dz = q.z - f.pos.z, l = Math.hypot(dx, dz); let w = trail(f.pos, _c.set(p.pos.x, p.pos.y, p.pos.z), Math.hypot(p.pos.x - f.pos.x, p.pos.z - f.pos.z) > 6 ? 0 : -1); if (!w && l > 0.5) w = trail(f.pos, q, 1.6); if (w && w.length > 1) { crawl(f, w, D); return true; } } }
    const q = S.rail(p.pos, f, _a), dx = q.x - f.pos.x, dz = q.z - f.pos.z, l = Math.hypot(dx, dz);
    if (l > 0.7) { const a = D.local(q, _b), w = D.way.work() && D.way.to(f, a.x, a.y, a.z, _c); f.steer(w ? w.x : q.x, w ? w.z : q.z, 1.7, dt); } else { still(f, dt); f.yaw = dampAngle(f.yaw, f.yawTo(p), 4, dt); f.doing = HANDS.feel; } return true;
  },
};
/* a deck as one of them knows it. `raft`: one of the eleven (world/fogbank.js); else your own */
export const planks = (deck, out, id, steps, inset = null) => ({
  inset, /* how far in from her outline her side is at a height: (z, y) */
  deck, id, steps, out, get yaw() { return deck.yaw; },
  has(q) { const l = deck.local(q, _b); return out(l.x, l.z) < 0.25 && l.y > (deck.inside ? deck.floor : 0) - 0.4 /* (in her hold you are aboard her) */ && l.y < 13; },
  /* the place half a metre inside her side that is nearest `q`, along from where `f` stands */
  rail(q, f, v) { const l = deck.local(q, _b), x = l.x, z = l.z; let k = 1; while (k > 0.02 && out(x * k, z * k) > -0.85) k -= 0.02; const m = deck.local(f.pos, _b); return deck.world(x * k, m.y, z * k + ((f.id.charCodeAt(f.id.length - 1) % 5) - 2) * 0.7, v); },
  /* and nobody is put over it */
  keep(f) { const l = deck.local(f.pos, _b), o = out(l.x, l.z); if (o < -0.32 || !f.grounded) return; let k = 1; while (k > 0.02 && out(l.x * k, l.z * k) > -0.36) k -= 0.01; deck.world(l.x * k, l.y, l.z * k, _b); f.pos.x = _b.x; f.pos.z = _b.z; f.vel.x *= 0.2; f.vel.z *= 0.2; },
});
/* (her four stairs, as world/ship.js has them) */
const STAIR = { x: 2.05, run: 2.9, frun: 1.3, fx: 1.35 }, ZQ = SHIP.tq * 14, ZF = SHIP.tf * 14;
export const mine = (ship) => planks(ship.deck, (x, z) => Math.max(Math.abs(x) - half(clamp(z / 14, -0.99, 0.99)), Math.abs(z) - 13.4), 'mine', [-1, 1].map((e) => [e * STAIR.x, ZQ - STAIR.run, ZQ, SHIP.waist, SHIP.quarter]).concat([-1, 1].map((e) => [e * STAIR.fx, ZF + STAIR.frun, ZF, SHIP.waist, SHIP.fore])), (z, y) => Math.max(0, half(clamp(z / 14, -0.98, 0.98)) - wide(z, y)));

export const mist = (x, y, z, n, r = 0.5, h = 1.8) => { if (G.noDraw || !G.fx) return; for (let i = 0; i < n; i++) G.fx.soft.emit(x + (Math.random() - 0.5) * r, y + Math.random() * h, z + (Math.random() - 0.5) * r, (Math.random() - 0.5) * 0.7, 0.1 + Math.random() * 0.35, (Math.random() - 0.5) * 0.7, 1.1 + Math.random() * 0.9, 0.34 + Math.random() * 0.3, 0.72, 0.75, 0.77, 0.3, -0.05, 1.2, 0.5); };
/* one of them stepped out of the fog. `P`: the deck; (x, z) there, in the ship's own space */
export function rouse(id, crew, P, x, z, y, face, work, o = null) {
  const v = P.deck.world(x, y, z, new V3()), [f] = G.muster([{ id, kind: 'bandit', own: SLEEPER, crew, zone: 'sea', x: v.x, y: v.y, z: v.z, yaw: P.yaw + face, asleep: !!(o && o.asleep) }]); if (!f) return null;
  f.on = P; f.crewmen = () => [f]; f.where = () => f.on; f.dice = rng('fog:water:' + id); f.after3 = () => false; f.loosed = () => false; f.face = face; f.work = work || null; f.homeDeck = f.deck = P.deck; f.deckK = 1; if (!(o && o.quiet)) mist(v.x, v.y, v.z, 26); return f;
}
/* what is seen to of each, after it has moved. Answers false once there is nothing of it left */
export function mind(f) {
  if (f.gone || !G.foes.includes(f)) return false;
  if (f.dead) { if (!f.burst) { f.burst = true; mist(f.pos.x, f.pos.y, f.pos.z, 46, 0.8); } if (f.deadT > 0.5) { mist(f.pos.x, f.pos.y, f.pos.z, 26, 1.2, 0.9); vanish(f); return false; } return true; }
  /* on his feet and in the sea, however he came there: he swims */ if (!f.hands && !f.grounded && f.pos.y < -0.9 && !Zones.sea.dry(f.pos.x, f.pos.y, f.pos.z)) { f.hands = 'swim'; f.way = null; f.wayT = 0; f.homeDeck = f.deck = null; f.mode = 'move'; f.act = null; }
  if (f.hp < f.hpMax) f.hurtBy = true; if (tossed(f)) return true; if ((!f.hands || f.hands === 'reach') && !f.slide) f.on.keep(f); if (f.hands === 'sink' && (f.lost || 0) > 6) { vanish(f); return false; } return true;
}
export function vanish(f) { f.gone = true; if (f.release) f.release(); G.foes = G.foes.filter((q) => q !== f); G.actors = G.actors.filter((q) => q !== f); if (G.player.target === f) G.player.target = null; f.dispose(); }

/* ---- the rest of them, on every deck: seen through the white and never reached */
export class Watch {
  constructor(root, ships) {
    this.men = []; const R = rng('fog:watch');
    for (const s of ships) {
      const h = s.row.hull, S = [].concat(s.row.s)[0], n = s.row.id === 'cutter' ? 3 : S.L > 24 ? 5 : 4; let made = 0;
      for (let k = 0; k < 40 && made < n; k++) {
        const e = made % 2 ? 1 : -1, t = -0.72 + 1.44 * ((made + R()) / n), z = t * S.L / 2, w = s.row.half ? s.row.half(t) : h.half(t), y = s.row.deck || (S.hollow && t > S.hollow[0] && t < S.hollow[1] ? S.hollow[2] : h.deckY(t)), x = e * (w - 0.75), g = s.d.body.groundAt(x, z, y + 0.3);
        if (Math.abs(g - y) > 0.25 || s.d.body.blocked(x, y + 0.3, z, 0.3)) continue; const id = `fog:${s.row.id}:${made}`, L = lookOf(id, 'fog:' + s.row.id);
        this.men.push({ s, x, z, y, x0: x, z0: z, e, i: this.men.length, ink: inks(L, newLook(id, L)), yaw: 0, phase: made * 2.1, stride: 0, up: 0, walk: made % 3 === 1 ? 1.6 + R() * 1.6 : 0 }); made++;
      }
    }
    this.far = new FarFolk(this.men.length); this.far.mesh.name = 'sea:fog:folk'; root.add(this.far.mesh);
  }
  /* `how`: 0 nobody; 'work', about their ship; 'sleep', all of them still; 'see', at the rail, their faces to you */
  update(dt, how, since, quiet = false, close = false) {
    this.far.begin(); const p = G.player;
    if (how) for (const m of this.men) {
      if (since < 2.4 + (m.i * 0.37) % 3) { m.up = 0; continue; } let x = m.x0, z = m.z0, go = 0; const D = m.s.d;
      if (how === 'work' && m.walk) { const c = Math.sin(G.t * 0.55 / m.walk + m.i), v = Math.cos(G.t * 0.55 / m.walk + m.i); z += c * m.walk; go = Math.abs(v) > 0.25 ? 1 : 0; m.want = v > 0 ? Math.PI : 0; if (Math.abs(D.body.groundAt(x, z, m.y + 0.3) - m.y) > 0.2 || D.body.blocked(x, m.y + 0.3, z, 0.25)) { z = m.z; go = 0; } } else if (how === 'work') m.want = m.e > 0 ? -Math.PI / 2 : Math.PI / 2;
      m.x = x; m.z = z; const w = D.world(x, m.y, z, _a), d = Math.hypot(w.x - p.pos.x, w.z - p.pos.z); if (how === 'see') m.want = Math.atan2(w.x - p.pos.x, w.z - p.pos.z) - D.yaw;
      m.yaw = dampAngle(m.yaw, m.want || 0, 3, dt); m.stride = damp(m.stride, go, 6, dt); m.phase = (m.phase + go * dt * TAU * 0.6) % TAU; const near = close ? 0 : m.up ? 8.5 : 11; if (d < near) { if (m.up) mist(w.x, w.y, w.z, 22); m.up = 0; continue; } if (!m.up && quiet && !unseen(w.x, w.y, w.z)) continue; /* (nobody is seen to come while they stare; Session 3952) */ if (!m.up) { m.up = 1; if (!quiet) if (d < 30) mist(w.x, w.y, w.z, 8); }
      this.far.put(w.x, w.y, w.z, m.yaw + D.yaw, m.phase, m.stride, m.ink, false);
    }
    this.far.end();
  }
}
