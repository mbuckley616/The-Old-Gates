/* global THREE */
// Your crew when raiders come aboard (Session 4068; Michael, 29 Dec 2026: "I feel like Mildred and Sera should help fight when there is naval combat"). At sea (world/searaid.js) and at the
// quay (world/quayraid.js), one rule for both, and one Sera:
//   while the raider comes on   Mildred stands at the rail on her side and Sera is in the bow. Once there are arrows in the air they are down behind the wood, and nothing is aimed at them
//   when they come aboard       each who fights is a fighting body, stood in the place of the one you talk to (`Hand`: actors/ally.js's, as the Crown's soldiers are): Sera with the sword she
//                               had at Ashenmoor, Mildred with her axe. They go first for a raider who is not on you. A raider turns on whoever is hitting him, and otherwise goes for whoever is nearest (`marks`, below, asked
//                               by `targetOf`, actors/foes.js), and the two who may strike at once are counted for each mark, so what comes at them does not come at you.
//                               A raider at sea carries two more men for each of them, or it is no fight (`MORE`, world/raidcrew.js)
//   help, and not a victory     their blows are light. Their captain is yours: they leave him for last, and leave him alone once he is near his end
//   knocked down                they sit, and nobody touches them. They get up when it is over. Nobody of the crew dies
//   the others                  Gervase is at his work below, and heard. Idir comes to the cabin's door once and throws a pot. Wilf is in his bunk, and says so
//   when it is over             not a word about it (Michael, 31 Dec 2026: "corny and not adding much value"; Session 4145), and back to their places on foot. They keep to your ship: nobody of hers goes over to the raider's deck with you
//   yield, or fall              while you are on one knee they stand still. Say no, and they fight on. If you are in the water, or dead, they hold the deck until the raid ends
// And before any of it, `Hail`: Mildred calls to you, once, what kind of raiders they are and who most likely leads them (`kind`, world/raidcaptains.js). It is your half minute's warning. Nothing is said
// between her and them (Michael, 29 Dec 2026: "Them calling out to her and her having a back and forth with them is too much"; Session 4123)
import { G, say } from '../game/ctx.js';
import { feel } from '../actors/mood.js';
import { Foe, KINDS } from '../actors/foes.js';
import { Ally } from '../actors/ally.js';
import { ANSWER, BACK, CHOP, CUT } from '../actors/mildred.js'; import { wear } from '../actors/mildred-queen.js';
import { LOOKS, SCALE } from '../actors/folk.js';
import { person } from '../actors/people.js';
import { HumanAnim } from '../actors/anim.js';
import { heldItem } from '../actors/rig.js';
import { FAR } from '../core/seashipsounds.js';
import { Shouts, shout, tell } from '../ui/shout.js';
import { CALLS, FOUGHT } from '../game/crew-raid-words.js';
import { hers } from '../game/crew.js';
import { Captain } from '../game/raid-captain.js'; import { Danger } from '../game/raid-danger.js';   /* a captain who is beaten, and the very dangerous crew (Session 4145) */
import { S } from '../game/state.js';
import { SHIP } from './ship.js';
import { Mesher, SURF } from './kit.js';
import { damp, dampAngle, lerp, rng, smooth } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), D = SHIP.waist, FO = SHIP.fore;
/* metres, seconds and shares; first guesses, measured (docs/devlog/4068.md). `yours`: how much further off a raider counts who is on you already; `shared`: the same of one the other has;
   `captain`: of theirs; `lead`: how much further off you may be than one of them and still be whom a raider goes for, when nobody is hitting him; `grudge`: how long he goes for one who struck him;
   `spare`: under this much of his health he is left to you; `light`: at sea their blows are worth so much of what they are at the quay, so that most of the work is yours (Session 4123) */
export const BESIDE = { yours: 3.5, shared: 3, captain: 6, spare: 0.35, light: 0.4, keep: 2.5, lead: 4, grudge: 4, home: 6.5, pot: 7, throws: 9.5, hail: 5, far: 235 };
/* `post`: where each waits between two waves, [toward the raider's side, along her] */
export const WHO = {
  sera: { look: 'sera_crew', grip: 'ironsword', hp: 90, power: 10, voice: ['woman', 1.06], post: [1.75, -5.0] },
  mildred: { get k() { return { moves: [CUT, BACK] }; }, look: 'mildred_crew', grip: 'rogueaxe', hp: 110, power: 12, voice: ['woman', 0.95], dress: wear, guard: 0.3 /* how many of the blows her guard meets she turns */, runs: [[CUT, BACK, CHOP], [BACK, CHOP]] /* (her own blows, as she had them against you: actors/mildred.js; the first of a run is what she begins, and the rest follow it) */, post: [1.75, 2.9] },
};
/* sat on the planks, a hand behind and one to the ribs */
const DOWN = { kind: 'sit', k: 0, h: 0.02, feet: 0, pose(P, an, e, h, hy) { const b = Math.sin(an.t * 2.6) * 0.012; an.f0.set(0.16, 0.07, -0.7); an.f1.set(-0.12, 0.07, -0.5); P.lw = P.rw = 1; P.lh.set(-0.36, 0.1, 0.3); P.rh.set(0.12, 0.42 + b, -0.16); P.rd.set(-0.9, 0.1, -0.4); P.lean = 0.1 + b; P.twist = 0.1; P.head = 0.1; return lerp(hy, 0.1, e); } };


const EDGE = { ironsword: [[0, 0, -0.35, 0, 0, -0.78, 0.05]], rogueaxe: [[0, -0.23, -0.59, 0, -0.23, -0.77, 0.085], [0, -0.1, -0.6, 0, -0.1, -0.76, 0.075]] };
const ROW = { ...KINDS.soldier, shield: false, posture: 90, armor: 0.12, fight: 2.6, gap: [0.9, 1.7], name: '',
  attach(f, T) { const o = f.row.hand; f.rig = person(LOOKS[o.look], { who: f }); f.anim = new HumanAnim(f.rig, { scale: f.scale, r: T }); f.anim.hold(heldItem(o.grip), null); f.edge = EDGE[o.grip]; f.voice = o.voice; if (o.dress) o.dress(f.rig, LOOKS[o.look]); const up = f.anim.update.bind(f.anim); f.anim.update = (dt, st) => { st.rest = f.downK > 0.01 ? DOWN : null; DOWN.k = smooth(0, 1, f.downK); if (st.rest) st.armed = false; up(dt, st); }; } };

class Hand extends Ally {
  constructor(id, R, w, yaw, scale) {
    const o = WHO[id], k = o.k ? { ...ROW, ...o.k } : ROW; super({ id: `crew:${id}:fight`, who: 'crown', kind: 'soldier', own: k, hand: o, look: LOOKS[o.look], zone: G.sail.zone, x: w.x, y: w.y, z: w.z, yaw, scale, hp: o.hp, power: o.power * (R.strong ? BESIDE.light : 1) });
    Object.assign(this, { who1: id, raid: R, downK: 0, sat: false, hurtOnce: false, fresh: false, leash: 1e9, sight: 40, afield: true, woke: true, name: '', lowT: 0, owe: 0 }); this.deck = this.homeDeck = G.sail.ship.deck; this.deckK = 1;
  }
  /* one who is aboard your ship, on his feet and still in it; the nearest, by a measure in which one who is on you, or whom the other of them has, is further off */
  markOf() {
    const R = this.raid, p = G.player; if (this.sat || !R.on || R.phase !== 'lashed' || p.dead) return this.foe = null; let b = null, bd = 1e9; const other = Beside.hands.find((h) => h !== this && !h.sat);
    for (const f of R.men) {
      if (f.dead || f.gone || f.cross || f.quit || f.on !== R.mine || f.team !== 'foe') continue; if (f.captain && f.hp < f.hpMax * BESIDE.spare) continue;
      const d = this.dist(f) - (f === this.foe ? BESIDE.keep : 0) + (f !== this.foe && f.mark === p ? BESIDE.yours : 0) + (other && other.foe === f ? BESIDE.shared : 0) + (f.captain ? BESIDE.captain : 0); if (d < bd) { bd = d; b = f; }
    }
    return this.foe = b;
  }
  token() { return Foe.prototype.token.call(this); }
  crowded() { return Foe.prototype.crowded.call(this); }
  onDie() { this.dead = false; this.hp = 1; this.sit(); }
  sit() { if (this.sat) return; this.sat = this.hurtOnce = true; this.leave(); say('body_land', this.pos, 0.7); feel(this, 'pain', 3); if (this.raid.phase === 'lashed') shout(NAME[this.who1], 'you', FOUGHT[this.who1].down); }
  /* out of it: nobody goes for her, and she for nobody */
  leave() { this.release(); this.act = null; this.block = false; this.iframe = true; this.mode = 'move'; this.ai = 'idle'; this.foe = null; const i = G.crown.indexOf(this); if (i >= 0) G.crown.splice(i, 1); }
  back() { this.sat = false; this.iframe = false; if (!G.crown.includes(this)) G.crown.push(this); }
  /* between two waves, and once it is over: to a place of her own by the rail, clear of the hatch, the stairs and the wheel */
  idle(dt) {
    const dk = this.deck, q = WHO[this.who1].post, x = this.raid.side * q[0], z = q[1]; if (!dk || this.sat) { this.vel.x = damp(this.vel.x, 0, 9, dt); this.vel.z = damp(this.vel.z, 0, 9, dt); return; } const l = dk.local(this.pos, _a), d = Math.hypot(x - l.x, z - l.z), stood = d < (this.there ? 1.1 : 0.35); this.there = stood;
    if (!stood && (this.raid.phase === 'lashed' || (this.raid.phase === 'yield' && this.raid === G.quayraid && !G.talking))) { const v = dk.way.to(this, x, D, z, _b); if (v) { this.steer(v.x, v.z, 2.4, dt); return; } }
    this.vel.x = damp(this.vel.x, 0, 8, dt); this.vel.z = damp(this.vel.z, 0, 8, dt); this.yaw = dampAngle(this.yaw, this.raid.phase === 'lashed' ? dk.yaw - this.raid.side * Math.PI / 2 : this.yawTo(G.player), 4, dt);
  }
  /* Mildred's guard (actors/mildred.js has all of it): the haft held across between her own blows, and now and then a raider's axe knocked off its line, and answered */
  pose(dt, tg) {
    const o = WHO[this.who1]; if (o.guard) {
      const c = tg && tg.act, up = this.block = !!tg && !this.sat && !this.act && this.mode === 'move' && !this.dead && G.t > this.lowT && this.dist(tg) < 4; if (up && c && c.def.hit && !c.def.noHit && c !== this.met && c.def.hit[0] / (c.rate || 1) - c.t < 0.13) { this.met = c; if (rng('turn:' + this.id + ':' + (this.turnN = (this.turnN || 0) + 1)).chance(o.guard)) this.parryT = G.t; }
    } super.pose(dt, tg);
  }
  parried() { if (this.sat || this.mode !== 'move') return; this.owe = G.t + 0.08; feel(this, 'amused', 1.5); }
  update(dt) {
    if (this.zone !== G.zone) { this.rig.root.visible = false; return; } this.rig.root.visible = true; const dk = G.sail && G.sail.ship.deck;
    /* over the side: she is up her own ship's side again before anybody has missed her */
    if (dk && this.wet > 0.6) { this.release(); this.act = null; dk.world(-this.raid.side * WHO[this.who1].post[0], D + 0.02, WHO[this.who1].post[1], this.pos); this.vel.set(0, 0, 0); this.wet = 0; this.deck = this.homeDeck = dk; this.deckK = 1; this.grounded = true; this.anim.started = false; }
    this.downK = Math.max(0, Math.min(1, this.downK + (this.sat ? dt / 0.5 : -dt / 0.9))); const tg = this.markOf(); this.home.x = this.pos.x; this.home.z = this.pos.z;
    if (tg && this.ai !== 'fight') { this.off = false; this.aggro(true); } else if (!tg && this.ai !== 'idle') { this.ai = 'idle'; this.release(); this.block = false; }
    /* a run: the next of it begins where the one before lets it, for as long as he is in reach */
    const o = WHO[this.who1], c = this.act; if (o.runs && c && c !== this.ran) { if (!this.rest || c.def !== this.rest.on) { const r = o.runs.find((q) => q[0] === c.def); this.rest = r ? { on: c.def, left: r.slice(1) } : null; } this.ran = c; }
    if (this.rest && c && this.rest.left.length && c.def.link && c.t >= c.def.link && tg && this.mode === 'move' && this.dist(tg) - tg.radius < 2.4) { const mv = this.rest.left.shift(); this.rest.on = mv; this.act = null; this.begin(mv, tg, this.dist(tg)); }
    if (this.owe && G.t > this.owe) { this.owe = 0; if (tg && !this.act && this.mode === 'move' && this.dist(tg) < ANSWER.range + 0.6) { this.block = false; this.begin(ANSWER, tg, this.dist(tg)); } }
    const a = this.act; if (a) this.lowT = G.t + 0.35; if (a && tg && a.def.lunge && !a.def.past && a.t < a.def.lunge[0]) this.reachFor(a, tg); Foe.prototype.update.call(this, dt);
  }
}
const NAME = { sera: 'Sera', mildred: 'Mildred', idir: 'Idir', wilf: 'Wilf' };

/* ---- how each stands while she comes on */
/* (an arm out at them, and the other hand to her mouth: it is you she calls to) */
const CALL = (P) => { P.rw = 1; P.rh.set(0.2, 1.42, -0.6); P.rd.set(0, 1, -0.1); P.lw = 1; P.lh.set(-0.1, 1.56, -0.24); P.lean = 0.06; P.head = 0.04; };
const HOLD = (P) => { P.rw = 1; P.rh.set(0.26, 1.02, -0.4); P.rd.set(0, 0, -1); P.lw = 1; P.lh.set(-0.26, 1.02, -0.4); P.lean = 0.12; };
const LOW = (P) => { P.crouch = 0.75; P.lean = 0.42; P.head = -0.3; P.lw = 1; P.lh.set(-0.2, 0.78, -0.42); P.rw = 1; P.rh.set(0.3, 0.6, -0.1); P.rd.set(0, -0.3, -0.9); };
const near = (P) => (Hail.calls > 0 ? CALL(P) : LOWERED() ? LOW(P) : HOLD(P)), bow = (P) => (LOWERED() ? LOW(P) : HOLD(P));
const LOWERED = () => { const R = G.raid; return !!R && (R.phase === 'shoot' || R.phase === 'close' || R.phase === 'throw' || R.phase === 'fly'); };
const at = (x, y, z, yaw, does, o) => ({ ship: true, x, y, z, yaw, does, turns: false, pace: 1.9, ...o });
const RAIL = { 1: at(2.45, D, -4.6, -Math.PI / 2, near), '-1': at(-2.45, D, -4.6, Math.PI / 2, near) }, BOW = { 1: at(1.2, FO, -10.4, -0.9, bow), '-1': at(-1.2, FO, -10.4, 0.9, bow) };
/* Idir at the cabin's door: up over his shoulder in both hands, and gone at `u` 0.62 */
const TOSS = (P) => { const u = Pot.u, b = smooth(0, 0.4, u) * (1 - smooth(0.5, 0.64, u)), f = smooth(0.52, 0.66, u) * (1 - smooth(0.85, 1, u)); P.rw = P.lw = 1; P.rh.set(0.16, 1.1 + 0.72 * b + 0.4 * f, -0.3 + 0.4 * b - 0.42 * f); P.lh.set(-0.16, 1.1 + 0.7 * b + 0.36 * f, -0.3 + 0.38 * b - 0.4 * f); P.lean = -0.16 * b + 0.34 * f; P.twist = 0; P.head = 0.05; };
const DOOR = at(0.0, D, 4.55, 0, TOSS, { pace: 2.2 });

/* ---- the pot: one, once a raid */
const Pot = {
  u: 0, st: '', t: 0, m: null, by: null, to: null, from: new V3(),
  mesh() { if (this.m) return this.m; const m = new Mesher(40680); m.at(0, 0, 0).ink(0x2c2c30, SURF.plain, 0.08).drum(0, -0.13, 0, 0.13, 0.17, 0.12, 10, true).drum(0, -0.01, 0, 0.17, 0.15, 0.13, 10, true).drum(0, 0.12, 0, 0.17, 0.17, 0.025, 10, true).box(0.2, 0.05, 0, 0.05, 0.02, 0.07).box(-0.2, 0.05, 0, 0.05, 0.02, 0.07); this.m = m.mesh('crew:pot'); this.m.castShadow = true; this.m.matrixAutoUpdate = true; this.m.visible = false; return this.m; },
  mark(R) { const dk = R.mine.deck, d = (f) => { const l = dk.local(f.pos, _a); return Math.abs(l.y - D) > 1 || l.z > DOOR.z - 1.2 ? 99 : Math.hypot(l.x - DOOR.x, l.z - DOOR.z); }; return R.men.filter((f) => !f.dead && !f.gone && !f.cross && !f.quit && !f.captain && f.on === R.mine && d(f) < BESIDE.throws).sort((a, b) => d(a) - d(b))[0] || null; },
  end() { this.st = ''; this.u = 0; if (this.m) this.m.visible = false; },
  tick(dt, R) {
    const f = G.crewmates && G.crewmates.F.idir; if (!R || !f || !hers('idir') || !f.aboard) { if (this.st && this.st !== 'lies') this.end(); return; } this.t += dt; const m = this.mesh(), dk = G.sail.ship.deck;
    if (!this.st) { if (R.phase === 'lashed' && R.t > BESIDE.pot && this.mark(R)) { this.st = 'comes'; this.t = 0; this.u = 0; } return; }
    if (this.st === 'comes') { this.inHand(f, m); if (f.place() === DOOR && !f.busy() && f.l.z < DOOR.z + 0.4) { this.to = this.mark(R); if (this.to) { this.st = 'throws'; this.t = 0; } } if (this.t > 14 || R.phase !== 'lashed') this.end(); return; }
    if (this.st === 'throws') {
      this.u = this.t / 1.1; DOOR.yaw = this.face(dk); if (this.u < 0.62) { this.inHand(f, m); return; }
      this.st = 'flies'; this.t = 0; this.from.copy(m.position); say('swing_heavy', f.pos, 0.6); shout('Idir', 'the raiders', FOUGHT.idir.pot); return;
    }
    if (this.st === 'flies') { this.u = 0.62 + this.t / 1.1; const q = this.to, k = Math.min(1, this.t / 0.6); q.headPos(_b); m.position.lerpVectors(this.from, _b, k); m.position.y += 1.2 * k * (1 - k); m.rotation.set(k * 5, 0, k * 3); if (k < 1) return;
      this.st = 'lies'; this.t = 0; say('raid_iron', _b, 1); say('parry', _b, 0.7); if (!q.dead && !q.gone && !q.cross && R.phase === 'lashed') { q.hp = Math.max(1, q.hp - 14); q.hpShown = G.t; q.onStagger(1.8); } const l = dk.local(_b, _a); this.x = l.x; this.y = l.y; this.z = l.z; if (G.fx && !G.noDraw) G.fx.burst(_b, [1, 0.8, 0.5], 10, 2, 0.05); return; }
    /* it drops, and stays where it fell until the raid is over */
    const k = Math.min(1, this.t / 0.45), y = dk.body.groundAt(this.x, this.z, this.y) + 0.15; this.u = Math.min(1, this.u + dt); dk.world(this.x, lerp(this.y, y, k * k), this.z, m.position); m.rotation.set(1.45, dk.yaw + 0.7, 0); if (k >= 1 && !this.rang) { this.rang = true; say('raid_iron', m.position, 0.5); } if (!R.on) this.end();
  },
  face(dk) { const l = dk.local(this.to.pos, _a); return Math.atan2(-(l.x - DOOR.x), -(l.z - DOOR.z)); },
  inHand(f, m) { f.anim.hand(1, _a); f.anim.hand(-1, _b); if (m.parent !== G.scene) G.scene.add(m); m.visible = f.rig.root.visible; m.position.lerpVectors(_a, _b, 0.5); m.rotation.set(0, f.yaw, 0); },
};

/* ---- what Mildred calls to you as they come on: one line, a raid; none for a captain she has no words for (herself, when she comes back) */
const Hail = {
  q: null, st: 0, calls: 0,
  get busy() { return this.st > 0 || Shouts.on; },
  tick(dt, R) {
    this.calls = Math.max(0, this.calls - dt); if (!R || !R.on || !R.q || !hers('mildred') || (G.hull && G.hull.sink.down)) { this.st = 0; if (R) R.hush = false; return; }
    if (this.q !== R.q) {
      const w = !Captain.none && CALLS[(R.cap || {}).id]; if (w && (R.phase === 'hunt' || R.phase === 'shoot') && R.d < BESIDE.far && (R.clock > BESIDE.hail || R.d < 110) && !G.talking) {
        const m = G.crewmates && G.crewmates.F.mildred; this.q = R.q; this.st = 1; this.calls = 3.5; shout('Mildred', 'you', w, 7); if (m) { feel(m, 'wary', 7); if (G.sound) G.sound.play('seaship_hail2', { at: m.pos, vol: 0.8, pitch: 1.2, carry: FAR.hail }); }
      }
    } else if (this.st && !Shouts.on) this.st = 0;
    R.hush = this.st > 0;
  },
};

/* whom a raider goes for (Michael, 31 Dec 2026: "Raiders often prioritize trying to attack me even if they have my crewmates actively attacking them": the one who struck him had him for half a second,
   and then you did, from twelve metres; Session 4145). Whoever is hitting him: of two who both are, the one he has; and a blow of his own, once begun, is finished on whom it was begun at. With nobody
   hitting him, the nearest, you counting as a little nearer than you are (`lead`): it is your ship, and you are who they came for */
const fit = (e, h, p) => h && !h.dead && !h.sat && h.zone === e.zone && (h === p || G.crown.includes(h)), sore = new WeakMap();
G.on('hit', (a, f) => { if (f && f.raid && a && (a === G.player || a.who1)) { let L = sore.get(f); if (!L) sore.set(f, L = new Map()); L.set(a, G.t); } });
function marks(e, p) {
  const was = fit(e, e.mark, p) ? e.mark : null; if (was && e.act && e.act.def.hit && e.act.t < e.act.def.hit[1]) return was;
  const L = e.ai === 'fight' && sore.get(e); if (L) { let h = null, at = -1e9; for (const [a, t] of L) if (G.t - t >= BESIDE.grudge || !fit(e, a, p)) L.delete(a); else if (a === was) return was; else if (t > at) { at = t; h = a; } if (h) return e.mark = h; }
  let best = p, bd = e.dist(p) - BESIDE.lead; for (const s of G.crown) { if (s.dead || s.zone !== e.zone) continue; const d = e.dist(s); if (d < bd) { best = s; bd = d; } }
  const m = e.mark; if (m && m !== best && !m.dead && m.zone === e.zone && (m === p || G.crown.includes(m)) && e.dist(m) - (m === p ? BESIDE.lead : 0) - 2.5 <= bd) return m; return e.mark = best;
}
let asked = null;
function ask() { if (G.crownMark && G.crownMark !== asked) { const was = G.crownMark; asked = (e, p, a) => (e.raid && Beside.hands.length ? marks(e, p) : was(e, p, a)); G.crownMark = asked; } }

/* what the raid tells you (`note`, world/searaid.js and world/quayraid.js) is told where everything in a raid is said, and not among the small notes. `AT_ONCE`: what you have to do something about.
   That they have given up is not told where their captain is about to say so */
const AT_ONCE = /harpoon|coming aboard|take up their axes/;
function told(t) { if (!G.player.dead && !(this.phase === 'yield' && !Captain.on && Captain.due(this))) tell(t, AT_ONCE.test(t)); }
function quiet() { for (const R of [G.raid, G.quayraid]) if (R && R.note !== told) R.note = told; }
quiet();

/* ---- the whole of it, each frame */
export const Beside = {
  hands: [], raid: null, t: 0, won: false, w: null, WHO, BESIDE, Pot, Hail, FIGHTS: ['sera', 'mildred'],
  fighters() { return this.FIGHTS.filter(hers).length; },
  has(id) { return this.hands.some((h) => h.who1 === id); },
  get at() { const Q = G.quayraid, R = G.raid; return Q && Q.on ? Q : R && R.on ? R : null; },
  /* where one of them is while raiders are about: null, nowhere (she is a fighting body); undefined, wherever they would be */
  place(id, bed, hold, stove) {
    if (this.has(id)) return null; const R = this.at; if (!R || R.phase === 'away' || (R.phase === 'yield' && R === G.raid)) return undefined; const quay = R === G.quayraid, on = R.phase !== 'hunt', s = R.side > 0 ? 1 : -1;
    if (id === 'mildred') return quay ? undefined : on || R.d < BESIDE.far + 25 ? RAIL[s] : undefined; if (id === 'sera') return quay || !on ? undefined : BOW[s];
    if (!on) return undefined; if (id === 'gervase') return hold; if (id === 'wilf') return hers('wilf') ? bed : undefined; if (id === 'idir') return this.Pot.st === 'comes' || this.Pot.st === 'throws' || this.Pot.st === 'flies' ? DOOR : stove; return undefined;
  },
  raise(R, ids) {
    ask(); const dk = G.sail.ship.deck, F = G.crewmates ? G.crewmates.F : {}; for (const id of ids) {
      if (this.has(id)) continue; const f = F[id], up = f && f.aboard && f.l.y > 1.5, q = WHO[id].post, w = up ? _b.copy(f.pos) : dk.world(R.side * q[0] * 0.6, D, q[1], _b), h = new Hand(id, R, w.clone(), up ? f.yaw : dk.yaw - R.side * Math.PI / 2, f ? f.scale : SCALE[WHO[id].look] || 1);
      this.hands.push(h); G.actors.push(h); G.crown.push(h); say('equip_iron', w, 0.6);
    } this.raid = R; this.won = false; this.t = 0; this.w = S.w;
  },
  /* off their guard; and off the deck: the one you talk to stands there instead, and walks home */
  rest() { for (const h of this.hands) h.leave(); },
  clear(walk = true) {
    const dk = G.sail && G.sail.on && G.sail.ship ? G.sail.ship.deck : null; for (const h of this.hands) { h.leave(); const f = G.crewmates && G.crewmates.F[h.who1]; if (f && walk && dk && h.zone === G.zone && h.deck === dk) f.stand(dk, h.pos, h.yaw); h.dispose(); const i = G.actors.indexOf(h); if (i >= 0) G.actors.splice(i, 1); } this.hands = []; this.raid = null;
  },
  tick(dt) {
    quiet(); Shouts.tick(dt); const R = this.at, sea = R && R === G.raid; if (sea) { Captain.lead(R); Captain.watch(R); Danger.tick(dt, R); } Hail.tick(dt, sea ? R : null); Pot.tick(dt, R); if (!R) Pot.end();
    if (this.w && this.w !== S.w) { this.clear(false); this.w = null; Shouts.clear(); Pot.end(); } if (G.player.dead) Shouts.clear();
    if (R && this.was !== R.q) { if (R.phase === 'lashed') { this.was = R.q; Pot.rang = false; if (hers('wilf')) shout('Wilf', 'you', FOUGHT.wilf.hides); } } else if (!R) this.was = null;
    if (sea && R.phase === 'lashed' && R.mine && !this.hands.length && !G.player.dead) this.raise(R, this.FIGHTS.filter(hers));
    if (!this.hands.length) return; if (!this.raid.on || this.raid.phase === 'away') { this.clear(); return; } const H = this.raid;
    if (H.phase === 'yield') { if (!this.won) { this.won = true; this.t = 0; this.rest(); for (const h of this.hands) h.sat = false; } if (Captain.open) this.t = 0; /* (they stand and watch, until their captain has had an answer) */ this.t += dt; if (sea && this.t > BESIDE.home) this.clear(); }
    else if (this.won) { /* one with his hands up was struck, and it is on again */ this.won = false; for (const h of this.hands) h.back(); }
  },
};
G.beside_crew = Beside; G.on('parry', (a) => { if (a.parried) a.parried(); });
