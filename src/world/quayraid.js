/* global THREE */
// The night raiders come for your ship at the quay (Session 3954; docs/story/the-crew.md, part 4). A black boat is rowed in along the side of her that is off the stone, her people come
// over the rail, and you fight them on your own deck. It is the fight of world/searaid.js from the moment two ships lie side by side (`board`, `count`, `ropes` are that file's, asked of
// this one), and her people are world/raidcrew.js's, six of them: no chase, no arrows, no harpoon to cut. What is told and kept of it is game/crew-raid.js's.
//   when       she is tied up at Portclare, all three of the crew are hers, Sera has warned you, it is night and you are aboard or by her; asleep in her, you are woken
//   the crew   Sera fights beside you and cannot be killed: beaten down, she sits it out. Gervase and Idir keep below with the door shut
//   Mildred    their captain, comes last, and cannot be killed either: near her end she is on one knee, and the rest throw down their axes
//   Wilf       is tied to the mast of her boat. Untie him, and it is morning
//   lose       by dying, or by going off and leaving her: nothing is taken, and they are back the next night
import { G, say } from '../game/ctx.js';
import { Raid } from './searaid.js';
import { crossTo, enlist, vanish } from './raidcrew.js';
import { CAPTAINS } from './raidcaptains.js';
import { line } from './crew-berths.js';
import { mine, planks } from './fogcrew.js';
import { taken } from './boarding.js';
import { berth } from './seaships-kinds.js';
import { SHIP, half, railY } from './ship.js';
import { Gangway } from './gangway.js';
import { FAR } from '../core/seashipsounds.js';
import { BEG } from '../game/raidyield.js';
import { Talk } from '../game/quests.js';
import { after, fadeTo, startTalk } from '../game/play.js';
import { PORT, begun, beaten, lost, night, over, owed, warn } from '../game/crew-raid.js';
import { CRIES } from '../game/crew-raid-words.js';
import { onDeck, tiedAt } from '../game/crew.js';
import { S, flag } from '../game/state.js';
import { said } from './crew-ashore.js';
import { Foe } from '../actors/foes.js';
import { Ally } from '../actors/ally.js';
import { FIRST, row } from '../actors/mildred.js';
import { LOOKS, SCALE } from '../actors/folk.js'; import { LOOKS as WORN } from './ironhaven-folk-body.js';
import { Mesher, SURF } from './kit.js';
import { lerp, smooth } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3();
/* seconds, metres and shares; first guesses. `come`: how long she is rowed in, from `far` astern and `wide` off; `near`: how near you must be for them to come, and how far off is leaving */
export const COMES = { come: 13, far: 58, wide: 7, near: 45, gone: 65, first: 2.5, again: 40, yields: 0.22 };
SCALE.mildred_crew = 1.1; LOOKS.mildred_crew = { woman: true, fair: 0.39, faceSeed: 1 /* a nose broken once and set crooked, and an old cut down the cheek (Session 4061) */, skin: 0xd6a486, hair: 0xa8502a, hairStyle: 'tail', tunic: 0x4a1613, sleeve: 0x4a1613, trousers: 0x2c2826, boots: 0x2e2018, leather: 0x2a1c14, trim: 0x9a9ea2, bulk: 1.2, shoulders: 1.16, skirt: 'tunic' };
LOOKS.wilf_crew = { fair: 0.5, faceSeed: 31, skin: 0xd2a07c, hair: 0x8a6a42, hairStyle: 'short', beard: 0x8a6a42, tunic: 0x6a7a4a, sleeve: 0xcfc4a4, trousers: 0x54483a, boots: 0x3a2a1c, leather: 0x4a3420, trim: 0xb09a68, wear: { sash: 0x7a4a34 }, bulk: 0.96, shoulders: 0.92, skirt: 'tunic' };
WORN.mildred_crew = LOOKS.mildred_crew; WORN.wilf_crew = LOOKS.wilf_crew;   /* (raiders are dressed from that table: world/raidcrew.js) */
/* five and their captain. `rail`: at the side toward you, so far along her */
const MEN = [
  { look: 'reaver1', rail: 6.3, hands: 'fist' }, { look: 'reaver2', rail: 3.8, hands: 'fist' }, { look: 'reaver5', rail: -3.5, hands: 'fist' }, { look: 'reaver3', rail: -6.1, hands: 'fist' }, { look: 'reaver4', at: [0.05, 10.95], face: 0, hands: 'oar' },
  { at: [-0.7, 9.0], captain: true },
];
/* sat at the mast with a rope round him, his hands behind him */
const TIED = { kind: 'sit', k: 1, h: 0.02, feet: 0, pose(P, an, e, h, hy) { an.f0.set(0.14, 0.07, -0.72); an.f1.set(-0.1, 0.07, -0.78); P.lw = P.rw = 1; P.lh.set(-0.2, 0.18, 0.26); P.rh.set(0.2, 0.18, 0.26); P.rd.set(-0.4, -0.2, 0.8); P.lean = -0.06; P.twist = 0; P.head = -0.12; return lerp(hy, 0.1, e); } };
const MAST = [0.08, -1.12];   /* where he sits, before the foot of it */

/* Sera, for as long as there is somebody to fight: her own body, on the side `ally` (actors/crown.js keeps the list of those) */
class Guard extends Ally {
  constructor(w, yaw) { super({ id: 'crew:sera:fight', who: 'crown', kind: 'soldier', look: LOOKS.sera_crew, weapon: 'sword', shield: false, zone: G.sail.zone, x: w.x, y: w.y, z: w.z, yaw, scale: 1, hp: 90, power: 7 }); this.name = ''; this.fresh = false; this.leash = 1e9; this.sight = 40; this.afield = true; this.stop = false; this.woke = true; }
  markOf() { let b = null, bd = 1e9; if (this.stop) return null; for (const f of Quay.men) { if (f.dead || f.gone || f.cross || f.on !== Quay.mine || f.team !== 'foe') continue; const d = this.dist(f) - (f === this.foe ? 2.5 : 0); if (d < bd) { bd = d; b = f; } } return this.foe = b; }
  token() { return Foe.prototype.token.call(this); }
  crowded() { return Foe.prototype.crowded.call(this); }
  /* beaten down she is out of it, and no more than that */
  onDie() { this.hp = 1; this.out(); said(CRIES.hurt); }
  out() { if (this.stop) return; this.stop = true; this.release(); this.act = null; this.iframe = true; this.block = false; const i = G.crown.indexOf(this); if (i >= 0) G.crown.splice(i, 1); }
  update(dt) {
    if (this.zone !== G.zone) { this.rig.root.visible = false; return; } this.rig.root.visible = true; const tg = this.markOf(); if (tg && this.ai !== 'fight') { this.off = false; this.aggro(true); } else if (!tg) { this.ai = 'idle'; this.home.x = this.pos.x; this.home.z = this.pos.z; this.home.yaw = tg ? this.yaw : this.yawTo(G.player); if (this.stop) this.iframe = true; }
    Foe.prototype.update.call(this, dt);
  }
}

const B = { fires: {}, b: null, wilf: null, sera: null, wait: 0, t: 0, told: false, warnT: 0, ending: false };
export const Quay = Object.assign(Object.create(Raid), {
  on: false, w: null, phase: '', men: [], crew: MEN, cap: { ...CAPTAINS.mildred, fight: { hp: 235, ...row(FIRST) } } /* (always her; at sea, the second time, she has more of it) */, broken: false, grade: 2 /* (as at sea: the Coast's own outlaws are a grade over these; game/grades.js) */, q: null, side: 1, refused: false, root: null, mine: null, hers: null, gone: null, B,
  yield: { who: null, downs: 0, home() {}, waits: () => false, turned() {} },
  note(t) { if (!G.player.dead) G.emit('note', t); },
  cry(id, far, vol) { if (G.sound && this.q) G.sound.play(id, { at: this.q.b.deck.world(0, 4, 0, new V3()), vol, carry: FAR[far] }); },
  /* beaten, nobody aboard can be hurt, so nobody takes up arms again */
  struck() {},
  boat() { if (!B.b) { const b = B.b = berth('raider', 'mark', 9); b.deck.zone = 'coast'; b.root.name = 'quay:raider'; b.root.visible = false; b.trim(1.35, 0, 0.4); b.show(0); } return B.b; },

  /* whether tonight is the night, and you near enough to be there for it */
  due() { const s = G.sail, p = G.player; return owed() && !(G.hull && G.hull.sink.down) /* (nobody steals a wreck) */ && !!flag('crew:warned') && night() && G.zone === 'coast' && !!s && s.on && tiedAt() === PORT && !p.dead && Math.hypot(p.pos.x - s.x, p.pos.z - s.z) < COMES.near && !Talk.id && !G.talking && !(G.crewAshore && (G.crewAshore.watching() || G.crewAshore.busy())); },
  /* `skip`: she is alongside already (a link) */
  begin(skip = false) {
    this.end(); const s = G.sail, b = this.boat(), D = s.ship.deck, plank = Gangway.place && (Gangway.place.rail || (Gangway.place.p && Gangway.place.p.rail)); if (!this.root) this.make(); /* the side of her that is off the stone */ const r = plank ? Math.sign(plank[0]) : -1;
    Object.assign(this, { on: true, w: S.w, phase: 'come', t: skip ? COMES.come : 0, clock: 0, side: -r, men: [], downs: 0, sent: 0, sentAt: 0, fell: false, at: null, overs: null, backs: null, cutting: null, throwing: null, tail: null, opened: 0, crossed: 0, dead: 0, q: { b, raid: this, x: 0, z: 0, yaw: 0, people: 'mark' } }); B.ending = false; B.cried = false;
    G.scene.add(this.root); G.scene.add(b.root); b.root.visible = true; this.chest.g.visible = false; this.put(); b.deck.lay(); b.fresh = false;
    this.mine = Object.assign(mine(s.ship), { half: (z) => half(z / (SHIP.len / 2)), rail: (z) => railY(z / (SHIP.len / 2)), floor: (z) => (z > SHIP.tq * 14 ? SHIP.quarter : z < SHIP.tf * 14 ? SHIP.fore : SHIP.waist) }); const H = b.H;
    this.hers = Object.assign(planks(b.deck, (x, z) => H.out(x, z), 'hers', null), { half: (z) => H.half(z / H.L), rail: (z) => H.side(z / H.L), floor: (z) => H.deckAt(z / H.L) });
    begun(); if (!skip) { said(CRIES.boat); say('seaship_hail2', D.world(0, 3, 0, new V3()), 1); } if (G.rest && G.rest.on) G.rest.leave();
  },
  /* fire in an iron basket on each mast, or neither boat can be seen: hers is lit as she comes in, and Sera lights yours */
  basket(root, at) { const m = new Mesher(39542), [x, y, z] = at; m.ink(0x17161a, SURF.plain, 0.05).drum(x, y - 0.3, z, 0.07, 0.17, 0.3, 8, true).box(x, y - 0.32, z - Math.sign(at[3]) * 0.4, 0.02, 0.02, 0.42); m.ink(0x2a1a10, SURF.wood, 0.2).drum(x, y - 0.14, z, 0.13, 0.1, 0.14, 7); const g = m.mesh('quay:fire'); root.add(g); return g; },
  /* and the rope round him and the mast */
  tie(on) { const b = this.q.b; if (!B.rope) { const m = new Mesher(39543), y0 = b.deck.body.groundAt(MAST[0], MAST[1], b.H.deckAt(0) + 0.3); m.ink(0x7d6644, SURF.cloth, 0.08); for (let k = 0; k < 4; k++) { const at = (i) => { const a = i / 18 * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), back = c > 0; return [MAST[0] * (1 - Math.max(0, c)) + s * (c > 0 ? 0.3 : 0.265), y0 + 0.36 + k * 0.05 + 0.02 * s, MAST[1] + (back ? 0.86 : 0.225) * c]; }; for (let i = 0; i < 18; i++) line(m, at(i), at(i + 1), 0.014); } B.rope = m.mesh('quay:rope'); b.root.add(B.rope); } B.rope.visible = on; },
  burn(k, deck, root, at) { const q = B.fires[k] || (B.fires[k] = { g: this.basket(root, at), f: { x: 0, y: 0, z: 0, r: 0.34, zone: 'coast' } }); q.g.visible = true; deck.world(at[0], at[1], at[2], _a); q.f.x = _a.x; q.f.y = _a.y; q.f.z = _a.z; if (G.fx && !G.fx.fires.includes(q.f)) G.fx.fires.push(q.f); },
  out() { for (const k in B.fires) { const q = B.fires[k], i = G.fx ? G.fx.fires.indexOf(q.f) : -1; q.g.visible = false; if (i >= 0) G.fx.fires.splice(i, 1); } },
  /* where she is by now, in your ship's own space: straight up the side of her from astern, and then in */
  put() { const D = G.sail.ship.deck, b = this.q.b, u = this.phase === 'come' ? Math.min(1, this.t / COMES.come) : 1, k = u * (2 - u), z = lerp(COMES.far, 0.5, k), x = this.side * (this.lying + COMES.wide * (1 - smooth(0.55, 1, u))), w = D.world(x, 0, z, _a), t = G.t; b.deck.set(w.x, 0.03 * Math.sin(t * 0.9), w.z, D.yaw, 0.006 * Math.sin(t * 0.7), 0.012 * Math.sin(t * 0.8 + 1), b.fresh); b.fresh = false; b.root.matrix.copy(b.deck.m); b.root.matrixWorldNeedsUpdate = true; this.q.x = w.x; this.q.z = w.z; },
  stand() {   /* one a step */
    const i = this.men.length; if (i < MEN.length) { const f = enlist(this, i, this.side); f.homeDeck = this.q.b.deck; this.men.push(f); if (f.captain) this.lead(f); return; }
    if (!B.wilf) { const b = this.q.b, v = b.deck.world(MAST[0], b.deck.body.groundAt(MAST[0], MAST[1], b.H.deckAt(0) + 0.3), MAST[1], new V3()), [f] = G.muster([{ id: 'raid:wilf', kind: 'bandit', own: { ...this.men[0].k, name: 'Wilf', gold: [0, 0], loot: [] }, look: 'wilf_crew', zone: 'coast', x: v.x, y: v.y, z: v.z, yaw: b.deck.yaw }]);
      Object.assign(f, { raid: this, on: this.hers, spot: MAST, homeDeck: b.deck, deck: b.deck, deckK: 1, ai: 'idle', woke: true, iframe: true, team: 'beaten', farLock: 0, job: 'beaten', knee: TIED, bound: true }); f.anim.hold(null, null); const u = f.update.bind(f); f.update = (dt) => { f.iframe = true; u(dt); if (f.bound) { f.yaw = f.lead ? f.yaw : b.deck.yaw; } }; B.wilf = f; this.tie(true); }
  },
  /* Mildred: no blow kills her, and none puts her in the water */
  lead(f) { f.unique = false; f.onDie = () => { f.dead = false; f.hp = 1; if (this.phase === 'lashed' && !f.cross) this.give(); }; const hurt = f.onHurt; f.onHurt = (from, def, kx, kz) => { hurt(from, def, kx, kz); if (this.phase === 'lashed' && !f.cross && f.hp < f.hpMax * COMES.yields) this.give(); }; },
  alive() { return this.men.filter((f) => !f.dead && !f.gone); },
  captain() { return this.men.find((f) => f.captain); },
  give() {
    if (this.phase !== 'lashed') return; Raid.give.call({ __proto__: this, note() {} , set: (p) => this.set(p) }); const c = this.captain(); if (G.boss === c) G.boss = null; for (const f of this.men) f.iframe = true; if (B.sera) B.sera.out(); c.knee = BEG; c.job = 'beaten'; c.cross = null; beaten();
  },
  guard() { const f = G.crewmates && G.crewmates.F.sera, D = G.sail.ship.deck; if (B.sera) return; const w = f && f.aboard && f.l.y > 1.5 ? _b.copy(f.pos) : D.world(-this.side * 1.9, SHIP.waist, -2.4, _b), g = B.sera = new Guard(w.clone(), D.yaw + this.side * -Math.PI / 2); g.deck = g.homeDeck = D; g.deckK = 1; G.actors.push(g); G.crown.push(g); },
  away() { const g = B.sera; if (!g) return; g.out(); g.release(); g.dispose(); const i = G.actors.indexOf(g); if (i >= 0) G.actors.splice(i, 1); B.sera = null; },

  update(dt) {
    const s = G.sail, p = G.player; if (!G.started) return;
    if (!this.on) { this.watch(dt); return; }
    if (this.w !== S.w) { if (this.w) { this.end(); return; } this.w = S.w; } this.t += dt; this.clock += dt; if (s.set) s.trim(0);
    if (G.zone !== 'coast' || (!tiedAt() && this.clock > 2 /* (a link: her lines are not out yet) */) || Math.hypot(p.pos.x - s.x, p.pos.z - s.z) > COMES.gone) { this.miss(); return; }
    this.put(); this.q.b.deck.step(dt); this.stand(); if (this.phase !== 'come' || this.t > COMES.come * 0.35) { this.burn('hers', this.q.b.deck, this.q.b.root, [0, 3.1, -1.4, -1]); this.burn('yours', s.ship.deck, s.ship.root, [0, 4.9, 0.42, -1]); }
    if (p.dead) { this.dead += dt; for (const f of this.men) if (!f.dead && !f.cross) f.job = 'post'; return; } if (this.dead) { this.miss(); return; }
    if (this.phase === 'come') {
      if (!B.cried && this.t > COMES.come * 0.72) { B.cried = true; said(CRIES.rail); this.cry('seaship_roar', 'roar', 0.9); } if (this.t > COMES.come * 0.5) this.guard();
      if (this.t >= COMES.come && this.men.length >= MEN.length) { this.guard(); Raid.lash.call(this); B.hail = 6; if (this.won) { /* (a link: it is over) */ this.won = false; const c = this.captain(), D = s.ship.deck; for (const f of this.men) if (!f.captain && this.men.indexOf(f) < 3) { f.dead = f.gone = true; vanish(f); } D.world(this.side * 1.9, SHIP.waist + 0.02, -1.6, c.pos); c.deck = c.homeDeck = D; c.on = this.mine; c.vel.set(0, 0, 0); c.yaw = c.yawTo(p); this.give(); } }
    } else if (this.phase === 'lashed') { this.pair(this.q.b); if (B.hail && (B.hail -= dt) <= 0) { B.hail = 0; said(CRIES.wilf); } this.board(dt); }
    else if (this.phase === 'yield') this.after(dt);
    if (this.on) { this.count(); this.ropes(dt); }
  },
  /* her men go home over the rail and kneel there; she stays on her knee where she is */
  after() {
    const L = this.over(this.hers); if (!L || !L.length) return; for (const f of this.alive()) if (!f.captain && f.on === this.mine && !f.cross) { const z = this.hers.deck.local(f.pos, _a).z, free = L.filter((v) => !taken(f, this.hers, -this.side, v)), N = [...(free.length ? free : L)].sort((a, b) => Math.abs(a - z) - Math.abs(b - z)); crossTo(f, this.hers, -this.side, N[this.men.indexOf(f) % Math.min(3, N.length)]); }
  },
  /* the one thing `count` ends a fight by here is the last of them down */
  count() { for (const f of this.men) if (f.captain) { f.counted = true; if (f.wet > 0.6 && !f.cross) { const D = this.q.b.deck; D.world(0.2, this.q.b.H.deckAt(0) + 0.1, 5, f.pos); f.vel.set(0, 0, 0); f.wet = 0; f.deck = D; f.on = this.hers; f.job = 'over'; } } Raid.count.call(this); this.fell = false; if (this.phase === 'lashed' && this.alive().length === 1 && !this.alive()[0].captain) this.fell = false; },
  /* untied: and it is morning */
  free() {
    if (B.ending || !this.on) return; B.ending = true; const f = B.wilf; if (f) { f.bound = false; this.tie(false); } say('raid_cut', G.player.pos, 0.6);
    const go = () => { if (Talk.id) { after(0.2, go); return; } fadeTo(1, 0.9); after(1.4, () => { const p = G.player, D = G.sail.ship.deck; this.end(); G.sky.hour = 7.4; /* (the day turns by itself: Play.update) */ D.world(0.6, SHIP.waist + 0.02, -2.0, p.pos); p.vel.set(0, 0, 0); p.deck = D; p.deckK = 1; p.grounded = true; p.armed = false; p.hp = p.hpMax; p.yaw = G.cam.yaw = D.yaw; G.cam.init = false; over(); if (G.crewmates) G.crewmates.settle(); fadeTo(0, 1.6); }); }; go();
  },
  miss() { const had = this.phase === 'yield'; this.end(); B.wait = COMES.again; B.next = (S.w.day || 1) * 24 + G.sky.hour + 14; lost(); if (!had && !G.player.dead) G.emit('note', CRIES.lost, 'quest'); },
  end() {
    if (!this.on) return; this.on = false; this.phase = ''; this.w = null; this.away(); this.out(); for (const f of [...this.men, B.wilf]) if (f && !f.gone && G.foes.includes(f)) vanish(f); this.men = []; B.wilf = null; const b = this.q.b; this.unpair(b); if (b.deck.on) b.deck.lift(); b.root.visible = false; b.root.removeFromParent(); if (this.root) this.root.removeFromParent(); this.rope.m.visible = this.iron.visible = false; for (const r of this.ties) r.m.visible = false; this.q = null; if (Talk.npc && Talk.id && /^(mildred|wilf)_crew$/.test(Talk.id) && !B.ending) Talk.close();
  },
  /* the evenings before */
  watch(dt) {
    B.t += dt; if (B.t < 0.25) return; const st = B.t; B.t = 0; if (!owed() || G.zone !== 'coast' || tiedAt() !== PORT) { B.warnT = 0; return; }
    if (!flag('crew:warned')) { if (onDeck() && !Talk.id && !G.talking && !G.player.dead && (B.warnT += st) > 6) warn(); return; } B.warnT = 0;
    if (!B.b && G.sky.hour > 12) this.boat();   /* (built before it is wanted) */
    if (B.wait > 0) { B.wait -= st; B.ripe = 0; return; } if (B.next && (S.w.day || 1) * 24 + G.sky.hour < B.next) return; B.next = 0; if (!this.due()) { B.ripe = 0; return; } B.ripe = (B.ripe || 0) + st; if (B.ripe > (G.rest && G.rest.passing ? 0 : COMES.first)) this.begin();
  },
  prompt() {
    const p = G.player; if (!this.on || this.phase !== 'yield' || Talk.id || p.mode !== 'move' || p.dead) return null; const c = this.captain(), w = B.wilf;
    if (c && c.dist(p) < 2.6 && Math.abs(c.pos.y - p.pos.y) < 1.5) return { type: 'ship', label: 'Talk to Mildred', go: () => startTalk('mildred_crew', c) };
    if (w && !B.ending && w.dist(p) < 2.2 && Math.abs(w.pos.y - p.pos.y) < 1.5) return { type: 'ship', label: 'Untie him', go: () => startTalk('wilf_crew', w) };
    return null;
  },
});
G.quayraid = Quay;
