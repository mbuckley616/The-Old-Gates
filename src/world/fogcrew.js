/* global THREE */
// The missing crews of the eleven ships in the fog (Session 3851; world/fogtie.js says when and what they do). They are not the dead: each is whole, dressed as their own
// ship's age dressed, pale and wet with the fog, and asleep. Their eyes are shut. They work by feel, as people do who have done one thing every night for three hundred
// years, and they do not know you are there until your feet are on their planks. Struck down, one comes apart into the fog it stepped out of, and nothing lies there.
//   There is nothing in their hands and they strike no blow: they take hold of you and walk you to the rail (Session 3904; world/foggrab.js), and come up out of the water as well (world/fogclimb.js).
//   Those far off in the white are the far figure (one draw for all); one that you come close to comes apart, and stands there again when you have gone by.
import { G } from '../game/ctx.js';
import { KINDS } from '../actors/foes.js';
import { HumanAnim } from '../actors/anim.js';
import { hands } from './foggrab.js'; import { afloat, drips, tell, water } from './fogclimb.js';
import { FarFolk, LOOKS, dressed, inks, lookOf, newLook } from './ironhaven-folk-body.js';
import { SHIP, half, wide } from './ship.js';
import { clamp, damp, dampAngle, lerp, rng, smooth, TAU } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), PALE = [0xb9b2a4, 0xaeaa9e, 0xc0b7a6];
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
/* from one of a ship's decks to another by her own steps, or it would press at the break under your feet. Answers whether that is what it is at */
function climbs(f, dt, p, S) {
  if (!S.steps || !p.grounded) return false; const a = S.deck.local(f.pos, _a), x = a.x, y = a.y, z = a.z, b = S.deck.local(p.pos, _b).y; if (Math.abs(b - y) < 0.5) return false; let best = null, bd = 1e9;
  for (const [sx, z0, z1, y0, y1] of S.steps) { const up = b > y, k = Math.sign(z1 - z0), on = Math.abs(x - sx) < 0.75 && (z - z0) * k > -0.2 && (z1 - z) * k > -0.2 && y > lerp(y0, y1, clamp((z - z0) / (z1 - z0), 0, 1)) - 0.45 /* (and not under them: one ran at the wall there for ever; Session 3904) */; if (up ? y1 < y + 0.3 : y0 > y - 0.3) continue; const at = up ? z0 - k * 0.35 : z1 + k * 0.35, to = up ? z1 + k * 0.7 : z0 - k * 0.7, d = Math.hypot(x - sx, z - at), go = on || (Math.abs(x - sx) < 0.4 && d < 0.6); if ((go ? 0 : d) < bd) { bd = go ? 0 : d; best = [sx, go ? to : at]; } }
  if (!best) return false; S.deck.world(best[0], y, best[1], _a); f.steer(_a.x, _a.z, f.k.run * 0.8, dt); return true;
}
export const SLEEPER = {
  ...KINDS.bandit, hp: 58, power: 11, posture: 46, armor: 0.05, walk: 1.3, run: 3.3, fight: 2.0, hurry: 3.6, turn: 5, sight: 60, leash: 90, gap: [1.1, 2.3], moves: [], gold: [0, 0], loot: [], idle: 'stand', name: 'Sleeper', bloodless: true, voice: null, cry: 'fog_sigh', dies: 'fog_gone', asleep: true,
  attach(f, T) { const o = f.row;
    f.rig = dressed(f.id, 'fog:' + o.crew).rig; f.anim = new HumanAnim(f.rig, { scale: f.scale, r: T }); f.rig.shut = true;
    f.anim.hold(null, null); f.edge = []; f.hands = '';
    /* (the pose is made afresh each step by the enemy's own; what its hands are at is put in as it is handed over) */
    const up = f.anim.update.bind(f.anim); f.anim.update = (dt, s) => { if (!f.dead) { s.armed = false; if (f.doing && !f.act && f.mode !== 'stagger') s.gesture = f.doing; if (f.hands) tell(f, s); } s.look = null; return up(dt, s); };
    /* held on to you, in the water or on a ship's side, he is where that puts him, and falls and is stopped by nothing */
    const walks = f.physics.bind(f); Object.defineProperty(f, 'adrift', { get: () => afloat(f) }); f.physics = (dt) => { if (!f.dead && afloat(f)) { f.grounded = false; f.airT = 0; return; } walks(dt); };
  },
  /* it knows only its own planks: you on them, and it comes; you gone from them, and it stands at the rail nearest you with its face to you */
  think(f, dt, tg) {
    const S = f.on, p = G.player; if (!S || !p) return true; if (f.hands === 'hold') { f.mode = 'move'; f.ai = 'fight'; return true; } if (afloat(f)) { f.mode = 'move'; f.ai = 'fight'; water(f, dt, p, f.crewmen(), f.where(), f.dice); return true; }
    if (f.hands !== 'reach' && (f.mode === 'hurt' || f.mode === 'stagger')) return false; f.doing = null; if (f.dripT > 0) drips(f, dt);
    if (f.work && !f.hurtBy) { f.vel.x = damp(f.vel.x, 0, 7, dt); f.vel.z = damp(f.vel.z, 0, 7, dt); f.yaw = dampAngle(f.yaw, S.yaw + f.face, 5, dt); f.doing = f.work; return true; }
    if (tg === p && !p.dead && S.has(p.pos)) { if (f.ai !== 'fight') f.aggro(true); f.unbalk(); if (f.hands === 'reach' || !climbs(f, dt, p, S)) hands(f, dt, p); return true; } if (f.hands === 'reach') f.hands = '';
    if (f.ai === 'fight') { f.ai = 'idle'; f.release(); } const q = S.rail(p.pos, f, _a), dx = q.x - f.pos.x, dz = q.z - f.pos.z, l = Math.hypot(dx, dz);
    if (l > 0.7) f.steer(q.x, q.z, 1.7, dt); else { f.vel.x = damp(f.vel.x, 0, 7, dt); f.vel.z = damp(f.vel.z, 0, 7, dt); f.yaw = dampAngle(f.yaw, f.yawTo(p), 4, dt); f.doing = HANDS.feel; } return true;
  },
};
/* a deck as one of them knows it. `raft`: one of the eleven (world/fogbank.js); else your own */
export const planks = (deck, out, id, steps, inset = null) => ({
  inset, /* how far in from her outline her side is at a height: (z, y) */
  deck, id, steps, out, get yaw() { return deck.yaw; },
  has(q) { const l = deck.local(q, _b); return out(l.x, l.z) < 0.25 && l.y > -0.4 && l.y < 13; },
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
export function rouse(id, crew, P, x, z, y, face, work) {
  const v = P.deck.world(x, y, z, new V3()), [f] = G.muster([{ id, kind: 'bandit', own: SLEEPER, crew, zone: 'sea', x: v.x, y: v.y, z: v.z, yaw: P.yaw + face }]); if (!f) return null;
  f.on = P; f.crewmen = () => [f]; f.where = () => f.on; f.dice = rng('fog:water:' + id); f.face = face; f.work = work || null; f.homeDeck = f.deck = P.deck; f.deckK = 1; mist(v.x, v.y, v.z, 26); return f;
}
/* what is seen to of each, after it has moved. Answers false once there is nothing of it left */
export function mind(f) {
  if (f.gone || !G.foes.includes(f)) return false;
  if (f.dead) { if (!f.burst) { f.burst = true; mist(f.pos.x, f.pos.y, f.pos.z, 46, 0.8); } if (f.deadT > 0.5) { mist(f.pos.x, f.pos.y, f.pos.z, 26, 1.2, 0.9); vanish(f); return false; } return true; }
  if (f.hp < f.hpMax) f.hurtBy = true; if (!f.hands || f.hands === 'reach') f.on.keep(f); if (f.hands === 'sink' && (f.lost || 0) > 6) { vanish(f); return false; } const e = G.camera.position; if (Math.hypot(f.pos.x - e.x, f.pos.z - e.z) > 52) f.rig.root.visible = false; return true;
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
  update(dt, how, since) {
    this.far.begin(); const p = G.player;
    if (how) for (const m of this.men) {
      if (since < 2.4 + (m.i * 0.37) % 3) { m.up = 0; continue; } let x = m.x0, z = m.z0, go = 0; const D = m.s.d;
      if (how === 'work' && m.walk) { const c = Math.sin(G.t * 0.55 / m.walk + m.i), v = Math.cos(G.t * 0.55 / m.walk + m.i); z += c * m.walk; go = Math.abs(v) > 0.25 ? 1 : 0; m.want = v > 0 ? Math.PI : 0; if (Math.abs(D.body.groundAt(x, z, m.y + 0.3) - m.y) > 0.2 || D.body.blocked(x, m.y + 0.3, z, 0.25)) { z = m.z; go = 0; } } else if (how === 'work') m.want = m.e > 0 ? -Math.PI / 2 : Math.PI / 2;
      m.x = x; m.z = z; const w = D.world(x, m.y, z, _a), d = Math.hypot(w.x - p.pos.x, w.z - p.pos.z); if (how === 'see') m.want = Math.atan2(w.x - p.pos.x, w.z - p.pos.z) - D.yaw;
      m.yaw = dampAngle(m.yaw, m.want || 0, 3, dt); m.stride = damp(m.stride, go, 6, dt); m.phase = (m.phase + go * dt * TAU * 0.6) % TAU; const near = m.up ? 8.5 : 11; if (d < near) { if (m.up) mist(w.x, w.y, w.z, 22); m.up = 0; continue; } if (!m.up) { m.up = 1; if (d < 30) mist(w.x, w.y, w.z, 8); }
      this.far.put(w.x, w.y, w.z, m.yaw + D.yaw, m.phase, m.stride, m.ink, false);
    }
    this.far.end();
  }
}
