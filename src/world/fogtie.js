/* global THREE */
// The fog wants your ship too (Session 3851; his B on #3412): "Take the treasure and the missing crews step out of the fog and start tying your ship to theirs."
//   The chest of the last ship is opened, and from then until you are clear of the row this has the raft. The fog closes to twenty metres; a deep bell is struck once for
// every line; the crews are on every deck; the crossings you came by have been drawn in. On the first ship men throw lines over yours. Each line has a lamp that runs down
// it, so that from anywhere on the way back you see how many are on her: that is the clock, and the only one.
//   Before any of that they stand and look at you, more of them each time you turn round, for a quarter of a minute or a half (world/fogstare.js; Session 3952): the lines, the bell and the chase begin
// when they do.
//   Nobody lifts a weapon to you: they take hold of you and walk you to the rail (world/foggrab.js), and there is a way back from under it (world/fogclimb.js, world/fogdeep.js; Session 3904).
//   They stop when they are struck, for as long as it takes another to step out of the fog. While one line is on her she goes nowhere (`G.fogHeld`, game/sail.js). A line
// is cut at your rail, by a press or by a blow; Cast-off, the axe out of the chest, goes through all that are near.
//   All eight on her, and you are too late: the fog goes white, and hours after you are standing at your own rail with a rope in your hands, hauling it tight. You have tied
// her up yourself. The crews stand asleep about you and nobody lifts a hand. Nothing is lost: cut her loose, and go.
//   What is remembered: the chest, and `fog:away` once she is clear. Between the two it is not over, and to stand on those decks again begins it again, with no line on her.
// Afterwards the crews are never gone again: they stand at their rails and look at you, all their lamps are lit, and eight cut ropes hang at the empty berth.
import { G, say } from '../game/ctx.js';
import { S, flag, setFlag } from '../game/state.js';
import { Drops } from '../game/drops.js';
import { lambert } from '../render/shared.js';
import { Deck } from './deck.js';
import { Mesher, SURF } from './kit.js';
import { half, railY } from './ship.js';
import { NEW, beam, spar } from './fogship-kit.js';
import { HANDS, Watch, mind, mine, mist, planks, rouse, vanish } from './fogcrew.js'; import { Grip, openAt } from './foggrab.js'; import { afloat, side } from './fogclimb.js'; import { Few, Gaze, STARE, unseen } from './fogstare.js'; import { wayOf } from '../actors/climb.js';
import { CAST, away, water } from './fogcast.js';   /* she is loose, and they are still after you (Session 4075) */
import { clamp, damp, lerp, rng, smooth } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3(), L = 14, COUNT = 8, K = 12, SIDES = 5;
/* First guesses. `first`: seconds from the lid to the first line; `every`: and from one to the next, with all three of them at it; `rest`: how long one who is struck down is
   missed; `close`: how thick the fog is a metre; `reach`: how near a line must be to be cut, by a press and by a blow; `press`: seconds of it; `clear`: metres she must have gone */
export const TIE = { first: 7, every: 15, rest: 24, close: 0.082, reach: [1.75, 2.3], press: 0.6, clear: 46, late: 5 };
/* those who come up out of the water: `first` seconds from the lid and `every` from one to the next; `most` of them in it or on a ship's side at once; `near`: none while so many already stand within twelve metres of you. With you in the water: `wet` seconds from one to the next,
   `off` metres from you (Michael, 28 Dec 2026: "they should spawn in the water near you if you decide to jump overboard ... every few seconds, up to a maximum of maybe 30-40"; `STARE.most`; Session 3952) */
export const RISE = { first: 10, every: 12, most: 2, near: 3, wet: 2.6, off: [3.4, 6.5] };
/* how many of them come after you when you leave the planks they are on: the nearest */
const AFTER = 10;
export const BERTH = [31.7, 16.5], CHEST = 'sea-fog-last';
/* from whose ship, where on the raft's plan, and to how far along your own (z in her space; all on the side that lies to theirs) */
const LINES = [['tub', 26.0, 2.75, 19.0, 1.9], ['tub', 25.6, 2.75, 12.2, -5.4], ['tub', 25.9, 4.7, 22.6, 6.4], ['great', 19.9, 9.4, 6.4, -9.9], ['tub', 23.1, 11.6, 16.1, -7.4], ['carrack', 7.6, 14.6, 30.7, 11.6], ['tub', 25.7, 4.7, 24.6, 8.9], ['great', 19.8, 19.5, -4.2, -11.7]];
/* who there is to meet: [ship, x, z] on the raft's plan. The three at the lines are the last three */
const MEN = [['cutter', 9.8, -5.6], ['cutter', 12.6, -3.4], ['great', 18.4, -7.0], ['great', 21.6, -13.5], ['great', 20.4, 0.6], ['carrack', 6.4, 15.6], ['carrack', 8.8, 27.0], ['long', 15.0, 25.0], ['tub', 22.4, 11.6], ['long', 15.6, 14.4], ['tub', 23.4, 20.4]];
const HAUL = [['tub', 25.0, 18.6], ['tub', 24.7, 13.2], ['tub', 25.0, 15.4]];
/* the ways that are drawn in, and the two there are instead: a net let down the great ship's inner side to the cutter's bow, and one slung from her bow to the first ship */
const SHUT = ['first', 'breach', 'sling', 'bridge'];
const UP = { e: 1, z: -7.7 };

export class Tie {
  constructor(fog, root) {
    this.fog = fog; this.phase = ''; this.t = 0; this.men = []; this.wait = 0; this.root = new THREE.Group(); this.root.name = 'sea:fog:tie'; root.add(this.root); this.watch = new Watch(this.root, fog.ships); this.gaze = new Gaze(this); this.crowd = new Few(this.root); this.told = 0; this.seen = null; this.cutting = null; this.said = -99; this.off = false; this.lead = null; this.hush = 0; this.wonT = 0; this.count2 = { over: 0 };
    this.lines = LINES.map(([id, x, y, z, to], i) => ({ i, a: fog.end([id, x, y, z]), to: new V3(-half(to / L) + 0.02, railY(to / L) + 0.04, to), st: '', u: 0, k: 0, tip: new V3() })); this.lights = this.lines.map(() => ({ x: 0, y: 0, z: 0, k: 0 }));
    this.draw(); this.extra();
  }
  get on() { return this.phase === 'on' || this.phase === 'late' || this.phase === 'bound'; }
  get done() { return flag('fog:away'); }
  count() { return this.lines.filter((l) => l.st === 'on').length; }

  /* ---- what is drawn: eight lines, a hook and a lamp to each; and the two nets and the boards that are theirs */
  draw() {
    const n = COUNT, P = new Float32Array(n * (K + 1) * SIDES * 3), I = []; for (let l = 0; l < n; l++) for (let k = 0; k < K; k++) for (let i = 0; i < SIDES; i++) { const a = (l * (K + 1) + k) * SIDES + i, b = (l * (K + 1) + k) * SIDES + (i + 1) % SIDES; I.push(a, b, a + SIDES, b, b + SIDES, a + SIDES); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.length), 3)); g.setIndex(I); this.rope = new THREE.Mesh(g, lambert({ color: 0xb79f6c, side: THREE.DoubleSide }, { key: 'sea:rope' })); this.rope.frustumCulled = false; this.rope.castShadow = true; this.rope.name = 'sea:fog:lines'; this.root.add(this.rope);
    this.hooks = this.lines.map((l) => { const M = new Mesher(3851 + l.i); M.ink(0x2c2d2c, SURF.plain, 0.05); for (const e of [-1, 0, 1]) { spar(M, [-0.1, 0.02, e * 0.02], [0.14, 0.05, e * 0.12], 0.022, 0.02, 5); spar(M, [0.14, 0.05, e * 0.12], [0.17, -0.16, e * 0.15], 0.02, 0.008, 5); } M.ink(NEW, SURF.cloth, 0.1); for (let k = 0; k < 3; k++) spar(M, [-0.11 + k * 0.03, -0.05, 0], [-0.09 + k * 0.03, 0.08, 0], 0.05, 0.05, 6);
      M.ink(0x2b2824, SURF.plain, 0.05); for (const [y, r] of [[-0.46, 0.09], [-0.2, 0.1]]) M.drum(-0.16, y, 0, r, r * 0.7, 0.04, 8, true, 0.8, true); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.78; M.box(-0.16 + Math.cos(a) * 0.075, -0.33, Math.sin(a) * 0.075, 0.009, 0.13, 0.009); } spar(M, [-0.16, -0.17, 0], [-0.1, 0.02, 0], 0.01, 0.01, 4); const m = M.mesh('sea:fog:hook'); m.visible = false; m.matrixAutoUpdate = true; m.castShadow = true; this.root.add(m); return m; });
  }
  extra() {
    const F = this.fog; this.slung = F.link({ id: 'theirs', kind: 'net', a: ['great', 20.5, 7.98, 2.35], b: ['tub', 22.2, 2.72, 8.25], w: 0.95, sag: 0.12 }); this.slung.d.lift(); this.slung.g.visible = false;
    const s = F.ship('great'), h = s.row.hull, t = UP.z / 15, p = h.P(t, 6, 1), M = new Mesher(38511), at = (u, y) => { const q = h.P(clamp((UP.z + u) / 15, -0.99, 0.99), y, 1); return [q[0] + 0.1, y, UP.z + u]; };
    M.ink(0x7b6b4a, SURF.cloth, 0.1); for (let i = 0; i <= 5; i++) { const u = lerp(-0.95, 0.95, i / 5); for (let k = 0; k < 9; k++) spar(M, at(u, lerp(1.7, 6.08, k / 9)), at(u, lerp(1.7, 6.08, (k + 1) / 9)), 0.02, 0.02, 4, false); } for (let k = 0; k <= 11; k++) for (let i = 0; i < 5; i++) spar(M, at(lerp(-0.95, 0.95, i / 5), lerp(1.7, 6.08, k / 11)), at(lerp(-0.95, 0.95, (i + 1) / 5), lerp(1.7, 6.08, k / 11)), 0.02, 0.02, 4, false);
    this.net = M.mesh('sea:fog:let-down'); this.net.castShadow = this.net.receiveShadow = true; this.net.visible = false; s.m.add(this.net); this.up = { e: 1, z: UP.z, x: p[0], in: p[0] - 0.8, top: 6.02, side: (y) => h.P(t, y, 1)[0] + 0.11, rail: 6.08, foot: 1.7, rows: 11 };
    /* the boards they lay to you, two and a bit metres of them, from the gap in the first one's rail up on to yours */
    const len = 2.5, d = new Deck('fog:boards', 'sea', { out: () => 1e9, reach: len, low: -1e6 }); d.body.floor(0, 0, 0.42, len / 2 + 0.15, 0, 0); const B = new Mesher(38512), g = new THREE.Group(); for (const x of [-0.21, 0.21]) { B.ink(x > 0 ? 0xa58a5c : 0x9a7f52, SURF.wood, 0.14); beam(B, [x, -0.035, -len / 2 - 0.1], [x, -0.035, len / 2 + 0.1], 0.2, 0.03); } B.ink(0x7a6340, SURF.wood, 0.1); for (let z = -1; z < 1.1; z += 0.5) B.box(0, 0.006, z, 0.36, 0.014, 0.03); const m = B.mesh('sea:fog:boards'); m.castShadow = m.receiveShadow = true; g.add(m); g.visible = false; this.root.add(g); this.boards = { a: F.end(['tub', 26.25, 1.95, 17.2]), b: null, d, g, len };
  }
  /* the crossings as they are now: theirs from the lid until you are clear, whether or not anybody is about, so that a save made on one finds it there */
  ways() {
    const F = this.fog, on = !!S.w.taken['chest:' + CHEST] && !this.done, set = (l, up) => { if (up === l.d.on) return; if (up) l.d.lay(); else l.d.lift(); l.g.visible = up; }; for (const l of F.links) if (SHUT.includes(l.q.id)) set(l, !on); set(this.slung, on);
    const ups = F.ship('great').row.ups, i = ups.indexOf(this.up); if (on && i < 0) ups.push(this.up); else if (!on && i >= 0) ups.splice(i, 1); this.net.visible = on; if (on) F.lay(this.slung);
  }

  /* ---- begun, and ended */
  begin(tied = 0) {
    const s = G.sail; this.clear(); this.w = S.w; this.dead = 0; this.gap = null; this.phase = 'on'; this.t = 0; this.off = false; this.wonT = 0; this.hush = 0; this.lead = null; setFlag('fog:off', undefined); this.called = new Set(); this.wait = TIE.first; this.next = 0; this.shorts = 0; this.fresh = !tied; if (tied) this.t = 5; this.ways(); this.moor();
    for (const l of this.lines) if (l.i < tied) { l.st = 'on'; l.k = 1; } this.next = tied; if (tied) { this.wait = 12; if (this.boards.b) this.board(true); }
    this.told++; if (tied) this.bell(1); else this.gaze.begin([S.w.seed || 0, S.w.day || 0, this.told].join(':')); void s;
  }
  /* she lies at the berth they have for her. Left anywhere else, she has been brought there, but never before your eyes: near you, she stays where she is and they have no line that long */
  moor() {
    const s = G.sail, p = G.player.pos; this.boards.b = null; if (!s || !s.on) return; const off = Math.hypot(s.x - BERTH[0], s.z - BERTH[1]), square = Math.abs(Math.atan2(Math.sin(s.yaw), Math.cos(s.yaw)));
    if ((off > 5 || square > 0.35) && Math.hypot(s.x - p.x, s.z - p.z) > 34 && p.y < 90) { s.x = BERTH[0]; s.z = BERTH[1]; s.yaw = 0; s.v = s.set = s.spin = s.rud = 0; s.wake.clear(); s.place(true); }
    this.berthed = Math.hypot(s.x - BERTH[0], s.z - BERTH[1]) < 8 && Math.abs(Math.atan2(Math.sin(s.yaw), Math.cos(s.yaw))) < 0.6; const w = -half(0.09) + 0.1; this.boards.b = this.berthed && Math.hypot(s.x - BERTH[0], s.z - BERTH[1]) < 0.6 ? { s: { d: s.ship.deck }, v: new V3(w, railY(0.09) + 0.03, 0.7) } : null;
  }
  board(on) { const b = this.boards; if (on === b.d.on || (on && !b.b)) return; if (on) { this.fog.lay(b); b.d.lay(); say('ship_ground', b.d.pos, 0.5); } else b.d.lift(); b.g.visible = on; }
  /* they have started: from here on it is counted */
  starts() { this.t = 0; this.riseT = RISE.first; this.bell(1); say('fog_call', G.player.pos, 0.9); }
  alive() { let n = 0; for (const f of this.men) if (!f.dead && !f.gone) n++; return n; }
  clear() { Grip.drop(); this.gaze.end(); this.riseT = undefined; for (const f of this.men) if (!f.gone && G.foes.includes(f)) vanish(f); this.men = []; for (const l of this.lines) { l.st = ''; l.k = 0; l.u = 0; } if (this.cutting) this.drop(); this.board(false); this.thrower = null; this.off = false; G.fogHeld = false; }
  /* nothing of it is going on: you are dead, or gone, and it is not over */
  reset() { this.clear(); this.phase = ''; this.lead = null; this.hush = this.wonT = 0; if (this.w === S.w) setFlag('fog:off', undefined); /* (never in a save that is only now being taken up) */ this.free(); this.ways(); }
  free() { const p = G.player; if (this.pose && p.pose === this.pose) p.pose = null; if (this.pose) p.rapt = false; this.pose = null; }
  /* over. Whoever is left of them is not put away: they stand where they are, and look, until you do not see them go (`linger`) */
  won() {
    const men = this.men; this.men = []; this.clear(); this.men = men.filter((f) => !f.gone); this.phase = ''; setFlag('fog:off', undefined); setFlag('fog:away'); this.ways(); this.bell(1, 40); for (const l of this.lines) l.st = 'end'; this.wonT = 1e-3; this.hush = 1; for (const f of this.men) f.loosed = f.after3 = () => false; G.emit('save');
  }
  /* she is loose: no more of them are called. Who is left goes on */
  loose() { if (this.off) return; this.off = true; this.offT = this.freeT = this.gapT = 0; this.tollT = 2.2; if (this.phase === 'on') setFlag('fog:off', 'none'); }
  /* she has sailed right away from the raft, in this telling and with you aboard, and it was not over yet: it is now (and not as a save is taken up, or a link opened) */
  far() { const s = G.sail; return this.off && this.w === S.w && !!s && s.on && G.zone === 'sea' && G.player.deck === s.ship.deck && !this.count() && Math.hypot(s.x, s.z) > 400; }
  resume(n) { this.clear(); this.dead = 0; this.gap = null; this.phase = 'on'; this.t = 60; this.fresh = false; this.called = new Set(); this.wait = 1e9; this.shorts = 9; this.wonT = this.hush = 0; this.ways(); this.loose(); if (n > 0) this.crowded(n); }
  /* those of them who are aboard her, or have a hand on her rail, or are in the air to her */
  boarders() { const D = G.sail && G.sail.ship.deck; return D ? this.men.filter((f) => !f.dead && !f.gone && f.hands !== 'sink' && f.hands !== 'fall' && f.hands !== 'drop' && f.hands !== 'paw' && (f.hands === 'hold' || (f.hands === 'climb' || f.hands === 'over') && f.way && f.way.D === D || f.hands === 'crawl' && f.to && f.to.P.deck === D || f.hands !== 'swim' && f.hands !== 'grope' && f.on.deck === D)) : []; }
  loosened(dt) {
    const s = G.sail, p = G.player; if (!s || !s.on) return; this.offT += dt; const on = this.boarders(), N = on.length ? Math.min(6, on.length) : 'none'; if (this.phase === 'on' && flag('fog:off') !== N) setFlag('fog:off', N); const mine = p.deck === s.ship.deck && p.wet < 0.6 && p.mode !== 'dive';
    /* the haul is let go of, once she is off or there is nothing left to throw */
    if (s.v > 0.9 || this.shorts > 1) for (const f of this.men) if (f.work) { f.work = null; f.after = null; }
    /* the fog goes with her, and the great bell with it, for as long as one of them is aboard */
    const d = Math.hypot(s.x, s.z), k = Math.max(0, d - 70) / (d || 1); this.lead = [s.x * k, s.z * k]; if ((this.tollT -= dt) <= 0) { this.tollT = CAST.bell; if (on.length) this.bell(0.5); }
    /* left astern, one in the water gives it up; and whoever is out of sight and a long way behind is the fog's again */
    for (const f of this.men) { const q = Math.hypot(f.pos.x - s.x, f.pos.z - s.z); if (q > CAST.far && (f.hands === 'swim' || f.hands === 'paw') && !(p.wet > 0.6 || p.mode === 'dive')) { f.hands = 'sink'; f.way = null; } if (q > 45 && f.hands !== 'hold' && away(f)) vanish(f); }
    if (!mine || on.length || Grip.at || this.count()) { this.freeT = 0; return; } if ((this.gapT = (this.gapT || 0) - dt) <= 0) { this.gapT = 0.25; this.gapW = water(this.fog); } if (this.gapW < CAST.gap) { this.freeT = 0; return; } if ((this.freeT = (this.freeT || 0) + dt) > 1) this.won();
  }
  linger(dt) {
    if (this.wonT) { this.wonT += dt; this.hush = 1 - smooth(6, 20, this.wonT); const q = this.lead; if (q) { const e = Math.exp(-0.25 * dt); q[0] *= e; q[1] *= e; if (Math.hypot(q[0], q[1]) < 1) this.lead = null; } } if (!this.men.length) return;
    this.men = this.men.filter((f) => { if (f.work && f.on.id !== 'mine') f.work = null; if (f.hands === 'swim' || f.hands === 'grope' || f.hands === 'paw' || f.hands === 'climb' || f.hands === 'over') { f.hands = f.hands === 'climb' || f.hands === 'over' ? 'drop' : 'sink'; f.way = null; f.vel.set(0, -1, 0); }
      else if (!f.hands && f.grounded && !f.work && !f.dead) { const l = f.on.deck.local(f.pos, _a); f.spot = [l.x, l.y, l.z]; f.hands = 'stare'; f.act = null; f.mode = 'move'; if (f.release) f.release(); } if (!f.dead && away(f)) { vanish(f); return false; } return mind(f); });
  }

  /* ---- each step, while the raft is near */
  update(dt) {
    const F = this.fog, p = G.player, s = G.sail, open = !!S.w.taken['chest:' + CHEST];
    if (!F.pinned) { if (this.phase || this.men.length) this.reset(); this.seen = null; this.has = false; F.want = undefined; this.rope.visible = false; this.crowd.update(dt, this.men); for (const h of this.hooks) h.visible = false; return; }
    /* a save taken up, or a new game: whatever was going on was another telling's */
    if (this.w !== S.w) { if (this.phase || this.men.length) this.reset(); this.lead = null; this.hush = this.wonT = 0; this.late0 = this.done ? 0 : flag('fog:off'); this.w = S.w; this.seen = null; this.has = false; for (const l of this.lines) l.st = ''; this.ways(); }
    if (this.seen === null) { this.seen = open; this.load = 1.5; } this.load = Math.max(0, this.load - dt);
    /* a save made after you had cast off: as many of them as were aboard are aboard */
    if (this.late0 && open && !this.done && !this.phase && G.started && s && s.on && p.deck === s.ship.deck) { const n = Number(this.late0) || 0; this.late0 = 0; this.resume(n); } else if (this.load <= 0.01) this.late0 = 0;
    if (open && !this.done && !this.phase && !p.dead && G.started) {
      if (!this.seen) this.begin(); else { const at = F.on(p.pos); if (at && p.grounded) this.begin(); else if (this.load > 0 && s && s.on && Math.abs(s.v) < 0.3 && p.deck === s.ship.deck && Math.hypot(s.x - BERTH[0], s.z - BERTH[1]) < 8) this.begin(3); else if (this.load > 0 && Math.hypot(p.pos.x, p.pos.z) < 42 && !(s && s.helm)) this.begin(); /* (a save made between two decks, on a way that is there only now) */ }
    }
    this.seen = open; if (this.done && !this.phase) for (const l of this.lines) l.st = 'end';
    if (open && !this.has) this.keep(dt); if (this.phase) { this.t += dt; if (this.phase === 'on') this.run(dt); else if (this.phase === 'late') this.late(dt); if (this.phase) this.wheel(); /* she is clear */ if (this.on && this.phase !== 'on' && s && !p.dead && !this.count() && p.deck === s.ship.deck && Math.hypot(s.x, s.z) > TIE.clear + 34) this.won(); if (p.dead) this.dead = (this.dead || 0) + dt; else if (this.dead) { this.dead = 0; this.reset(); } }
    F.want = this.phase === 'late' ? this.white : this.phase === 'on' ? TIE.close : this.wonT && this.wonT < CAST.open[1] ? CAST.open[0] : undefined; if (!this.phase) this.linger(dt);
    if (this.phase !== 'on') { if (!this.phase && !this.wonT) this.hush = 0; } this.watch.update(dt, this.done && !this.phase || this.gaze.on || this.off ? 'see' : this.phase === 'on' ? 'work' : this.phase ? 'sleep' : 0, 9, this.gaze.on || this.off || this.wonT > 0, this.off || this.wonT > 0);
    if (this.boards.d.on) { F.lay(this.boards); } if (this.slung.d.on) F.lay(this.slung); this.strike(dt); this.ropes(dt); this.crowd.update(dt, this.men);
  }
  /* the axe is never lost: it is on you, or it lies there */
  keep(dt) { if ((this.look = (this.look || 0) - dt) > 0) return; this.look = 2; const has = S.c.inv.some((q) => q[0] === 'cast_off') || S.c.equip.weapon === 'cast_off' || flag('fog:axe'); if (has) { this.has = true; setFlag('fog:axe'); return; } if (this.t > 3 || !this.phase) { const c = this.fog.chest; if (c && !Drops.live.some((e) => e.d.id === 'cast_off' || e.d.item === 'cast_off' || JSON.stringify(e.d).includes('cast_off'))) Drops.spill('chest:' + CHEST + ':again:' + (S.w.day || 0), c.def.x, c.def.y + 0.3, c.def.z, 'sea', { loot: [['cast_off', 1]], gold: 0, yaw: c.def.yaw, up: 0.5, wait: 0.3 }); } }
  bell(k, d = 14) { if (!G.sound) return; const p = G.player.pos; G.sound.play('fog_deep', { at: _c.set(p.x + (25 - p.x) * 0.4, 6, p.z + (15 - p.z) * 0.4).clone(), vol: k, carry: [d + 60, 300] }); }
  run(dt) {
    const F = this.fog, p = G.player, s = G.sail; if (this.gaze.on) this.t = 0; const t = this.t, was = t - dt; this.order(dt);
    if (this.gaze.on) { this.gather(dt); this.gaze.update(dt); this.men = this.men.filter((f) => mind(f)); Grip.update(); if (!p.dead && this.phase) this.rising(dt, 0); return; }
    /* who steps out, and when: those of the ship you stand on give you a breath; the last of them have the furthest to come */
    if (this.fresh) for (const b of [2.4, 4.8]) if (was < b && t >= b) this.bell(0.9);
    if (!this.off) MEN.forEach(([id, x, z], i) => { const at = this.fresh ? 3.2 + i * 0.45 : 0; if (t >= at && !this.called.has(i)) { this.called.add(i); this.stand('fog:man:' + i, id, x, z); } }); if (!this.off) HAUL.forEach((q, i) => { if (t >= 5 && !this.called.has('h' + i)) { this.called.add('h' + i); this.hand(i); } });
    this.men = this.men.filter((f) => mind(f)); Grip.update(); if (p.dead) return; if (this.off) { this.loosened(dt); if (!this.phase) return; } else this.rising(dt, t);
    /* they are at the lines: as many as there are, so fast it goes */
    const h = this.men.filter((f) => f.work && !f.dead && !f.hurtBy); this.gap = this.gap || [0, 0, 0]; for (let i = 0; i < 3; i++) if (t > 6 && !this.men.some((f) => f.id === 'fog:haul:' + i || f.was === i)) { this.gap[i] += dt; if (this.gap[i] > TIE.rest && !this.off) { this.gap[i] = 0; this.hand(i); } } else this.gap[i] = 0;
    const n = this.count(), off = s ? Math.hypot(s.x - BERTH[0], s.z - BERTH[1]) : 99, gone = !this.berthed || off > 24, moves = s && (s.v > 0.9 || off > 3);   /* (thrown after her as she goes, they fall short) */
    const fly = this.lines.find((l) => l.st === 'fly');
    if (h.length && !gone && !fly) { this.wait -= dt * [0, 0.42, 0.72, 1][h.length]; if (this.wait <= 0) this.cast(h, moves); }
    if (this.thrower) { this.thrower.u += dt / 1.5; const f = this.thrower.f, l = this.thrower.l; if (f.dead || f.hurtBy || f.gone) { if (l && l.st === 'due') l.st = ''; this.thrower = null; this.wait = Math.max(this.wait, 4); } else { if (this.thrower.u > 0.5 && l.st === 'due') { l.st = 'fly'; l.u = 0; l.short = this.thrower.short; say('fog_throw', f.pos, 1); } if (this.thrower.u >= 1) { f.work = HANDS.haul; this.thrower = null; } } }
    for (const l of this.lines) if (l.st === 'fly') { l.u += dt / 1.15; if (l.u >= 1) this.lands(l); }
    if (n === COUNT) { this.full = (this.full || 0) + dt; if (this.full > TIE.late) { this.full = 0; this.phase = 'late'; this.t = 0; this.white = TIE.close; this.bell(1); } } else this.full = 0;
    if (s && !n && !this.off && s.v > 0.9 && p.deck === s.ship.deck) this.loose(); /* (she was never tied, or not to them: under way with you aboard is cast off too) */
  }
  /* who is nearest you: they are the ones who come after you, and take their turn */
  order(dt) { if ((this.ordT = (this.ordT || 0) - dt) > 0) return; this.ordT = 0.4; const p = G.player.pos; this.men.map((f) => [Math.hypot(f.pos.x - p.x, f.pos.z - p.z) + Math.abs(f.pos.y - p.y) * 0.6, f]).sort((a, b) => a[0] - b[0]).forEach(([, f], i) => { f.rank = i; }); }
  /* those of the way back and of the lines are in their places too while they stare, put there where you do not see them come */
  gather(dt) {
    if ((this.gathT = (this.gathT ?? 1) - dt) > 0) return; this.gathT = 0.7;
    const put = (key, id, crew, x, z, work, was) => { if (this.called.has(key)) return false; const q = this.fog.ship(crew), [lx, lz] = this.fog.own(q.row, x, z), y = q.d.body.groundAt(lx, lz, 9), w = q.d.world(lx, y, lz, _c), d = Math.hypot(w.x - G.player.pos.x, w.z - G.player.pos.z); if (d < 5 || !unseen(w.x, w.y, w.z)) return false; const f = this.stands(id, { q, kind: 'plank', x: lx, y, z: lz }); if (!f) return false; this.called.add(key); f.after = work; f.was = was; return true; };
    for (let i = MEN.length - 1; i >= 0; i--) if (put(i, 'fog:man:' + i, ...MEN[i], null)) return; for (let i = 0; i < 3; i++) if (put('h' + i, 'fog:haul:' + i, ...HAUL[i], HANDS.haul, i)) return;
  }
  /* one who only stands there and looks (world/fogstare.js), on a ship's planks or her rail, or hung on her mast */
  stands(id, { q, x, y, z, kind, s }) {
    const P = q.P || (q.P = planks(q.d, q.row.hull.out, q.row.id, q.row.hull.steps, q.row.hull.inset)), n = Number(id.split(':').pop()) || 0, f = this.join(rouse(id, n % 2 ? ['tub', 'great', 'long', 'carrack', 'galley'][(n >> 1) % 5] : q.row.id, P, x, z, y, 0, null, { quiet: true })); if (!f) return null; f.hands = 'stare'; f.spot = [x, y, z]; f.rank = 99; f.yaw = Math.atan2(f.pos.x - G.player.pos.x, f.pos.z - G.player.pos.z);
    if (kind === 'mast') { const e = s[4] + 0.02, X = s[0] + Math.sin(s[3]) * e, Z = s[2] + Math.cos(s[3]) * e; f.cling = { yaw: s[3], way: wayOf({ p: [[X, 0, Z], [X, y + 4, Z]], kind: 'rope', out: [Math.sin(s[3]), Math.cos(s[3])], y0: 0, step: 0.4, frame: q.d }) }; }
    return f;
  }
  stand(id, crew, x, z, work) { const q = this.fog.ship(crew), [lx, lz] = this.fog.own(q.row, x, z), P = q.P || (q.P = planks(q.d, q.row.hull.out, crew, q.row.hull.steps, q.row.hull.inset)), y = q.d.body.groundAt(lx, lz, 9), f = rouse(id, crew, P, lx, lz, y, work ? -Math.PI / 2 : 0, work); return this.join(f); }
  hand(i) { const [id, x, z] = HAUL[i], f = this.stand('fog:haul:' + i, id, x, z, HANDS.haul); if (f) f.was = i; }
  cast(h, moves) {
    const l = this.lines.find((q) => !q.st || q.st === 'cut'); if (!l) { this.wait = 5; return; } let f = h[0], d = 1e9; l.a.s.d.world(l.a.v.x, l.a.v.y, l.a.v.z, _a); for (const q of h) { const k = q.pos.distanceTo(_a); if (k < d) { d = k; f = q; } }
    l.st = 'due'; const T = this.thrower = { f, l, u: 0, short: moves }; f.work = (P, t) => HANDS.throw(P, t, T.u); this.wait = TIE.every; say('fog_call', f.pos, 1.1);
  }
  lands(l) {
    const d = G.sail.ship.deck; if (l.short) { l.st = 'cut'; l.u = 0; _a.copy(l.tip); _a.y = 0.1; say('fog_lap', _a, 1); if (this.shorts++ > 1) this.wait = 1e9; return; }
    l.st = 'on'; l.k = 0; d.world(l.to.x, l.to.y, l.to.z, _a); say('fog_tied', _a, 1); this.bell(0.55 + 0.06 * this.count()); const n = this.count(); if (n >= 2) this.board(true); if ((n === 2 || n === 5) && !this.off /* (a line may still catch one who stays; nobody more is called for it: Session 4075) */) this.aboard(n);
  }
  /* and with the second line on her, and the fifth, one of them comes over to yours */
  aboard(n) { const s = G.sail, id = 'fog:mine:' + n; if (this.men.some((f) => f.id === id && !f.dead)) return; const P = this.P || (this.P = mine(s.ship)); P.deck = s.ship.deck; const z = n === 2 ? -1 : 6.4, a = s.ship.deck.world(0, 2, z, _a).clone(); if (this.rise(P, a, id)) return; this.join(rouse(id, 'tub', P, n === 2 ? 0.6 : -0.6, z, s.ship.deck.body.groundAt(0.6, z, 6), Math.PI / 2)); }
  /* so many of them on your deck already, for a link and a check (`sea-fog-castoff`; Session 4075) */
  crowded(n) {
    const s = G.sail, D = s.ship.deck, P = this.P || (this.P = mine(s.ship)); P.deck = D;
    for (let i = 0; i < n; i++) { const x = i % 2 ? 1.3 : -1.3, z = -7.6 + (i >> 1) * 1.6 + (i % 2) * 0.9, f = this.join(rouse('fog:mine:c' + i, ['tub', 'great', 'long', 'carrack'][i % 4], P, x, z, D.body.groundAt(x, z, 4), Math.PI, null, { quiet: true })); if (f) { f.grounded = true; f.cool = 1.6; } } Grip.next = Math.max(Grip.next || 0, G.t + 1.5);
  }
  /* one more of them, who is told who else there is and what you stand on */
  join(f) { if (!f) return null; f.crewmen = () => this.men; f.where = () => this.under(); f.planksAt = (q) => this.at(q, 0.6); f.after3 = (p) => f.rank < AFTER && !p.dead; f.loosed = () => this.off; this.men.push(f); return f; }
  /* the deck you are on, as they know it; between two, the last you were on */
  under() { const P = this.at(G.player.pos); if (P) this.last = P; return this.last || null; }
  /* and any place. `feet`: only if it is planks he stands on, to so many metres */
  at(p, feet = 0) {
    const s = G.sail, ok = (d) => !feet || Math.abs(d.ground(p.x, p.z, p.y + 0.2, -1e9) - p.y) < feet; if (s && s.on) { const M = this.P || (this.P = mine(s.ship)); M.deck = s.ship.deck; if (M.has(p) && ok(M.deck)) return M; }
    for (const q of this.fog.ships) { if (q.d.far(p.x, p.z)) continue; const P = q.P || (q.P = planks(q.d, q.row.hull.out, q.row.id, q.row.hull.steps, q.row.hull.inset)); if (P.has(p) && ok(q.d)) return P; } return null;
  }
  /* out of the water: at the side of that deck nearest `q` he comes up from under, swims in and climbs */
  rise(P, q, id) {
    const R = rng('fog:rise:' + id), w = side(P, q, this.men, R); if (!w) return null; const crew = ['tub', 'great', 'long', 'carrack', 'galley'][Math.floor(R() * 5)]; let x = 0, z = 0; for (let i = 0; i < 8; i++) { const a = (R() - 0.5) * 1.6, d = 3 + R() * 4, c = Math.cos(a), s = Math.sin(a); x = w.x + (w.dx * c + w.dz * s) * d; z = w.z + (w.dz * c - w.dx * s) * d; if (openAt(x, z)) break; }
    const f = this.join(rouse(id, crew, P, 0, 0, 0, 0)); if (!f) return null; f.pos.set(x, -7 - R() * 3, z); f.vel.set(0, 1.5, 0); f.hands = 'swim'; f.way = w; f.wayP = P; f.homeDeck = f.deck = null; f.sea = true; return f;
  }
  rising(dt, t) {
    if (this.riseT === undefined) this.riseT = this.fresh ? RISE.first : 5; const P0 = G.player, p = P0.pos;
    /* you are in it with them: they come up round you out of the dark, one after another */
    if (P0.mode === 'dive' || P0.wet > 0.9 && P0.mode === 'move') { this.wetT = Math.min(this.wetT ?? 1.4, RISE.wet) - dt; if (this.wetT > 0) return; this.wetT = RISE.wet; if (this.alive() >= STARE.most) { const f = this.men.filter((q) => !q.work && !q.hands || q.hands === 'stare').filter((q) => q.pos.distanceTo(p) > 20 && unseen(q.pos.x, q.pos.y, q.pos.z)).sort((a, b) => b.pos.distanceTo(p) - a.pos.distanceTo(p))[0]; if (!f) return; vanish(f); this.men = this.men.filter((q) => q !== f); } this.deepen(p); return; } this.wetT = 1.4;
    if (this.gaze.on || this.alive() >= STARE.most) return; const wet = this.men.filter((f) => afloat(f) && f.hands !== 'hold' && f.hands !== 'sink' && f.hands !== 'crawl').length, near = this.men.filter((f) => !f.dead && !afloat(f) && !f.work && Math.hypot(f.pos.x - p.x, f.pos.z - p.z) < 12).length; if (wet >= RISE.most || near >= RISE.near || Grip.on) return;
    this.riseT -= dt; if (this.riseT > 0) return; this.riseT = RISE.every; const P = this.under(); if (P) this.rise(P, p, 'fog:sea:' + (this.rises = (this.rises || 0) + 1)); void t;
  }
  /* one under you and a little way off, and coming up: never nearer than an arm and a half */
  deepen(p) {
    const n = this.rises = (this.rises || 0) + 1, R = rng('fog:deep:' + n), crew = ['tub', 'great', 'long', 'carrack', 'galley'][Math.floor(R() * 5)], P = this.under() || this.fog.ship('tub').P || planks(this.fog.ship('tub').d, () => 1, 'tub'), [a, b] = RISE.off; /* one in two is where you are going, if you are going anywhere */ const V = G.player.vel, sp = Math.hypot(V.x, V.z), on = sp > 1.5 && n % 2 === 0; let x = p.x, z = p.z; for (let i = 0; i < 10; i++) { const w = on ? Math.atan2(V.z, V.x) + (R() - 0.5) * 0.7 : R() * 6.283, d = a + (b - a) * R() + (on ? sp * 1.5 : 0); x = p.x + Math.cos(w) * d; z = p.z + Math.sin(w) * d; if (openAt(x, z)) break; }
    const f = this.join(rouse('fog:deep:' + n, crew, P, 0, 0, 0, 0, null, { quiet: true })); if (!f) return null; f.pos.set(x, Math.min(p.y, -1) - 4.5 - R() * 3, z); f.vel.set(0, 1.2, 0); f.hands = 'swim'; f.homeDeck = f.deck = null; f.sea = true; f.rank = 9; return f;
  }
  /* on a link: over the side already, with so many holding on (game/shipjumps.js) */
  sunk(x, y, z, n) {
    const p = G.player; if (!G.diving && G.Diving) G.Diving.sync(); if (!G.diving) return; p.mode = 'move'; p.act = null; p.deck = null; p.pos.set(x, y, z); p.vel.set(0, 0, 0); G.diving.enter(p, -1.5); G.diving.wasUnder = true; G.diving.camY = null; G.cam.init = false; const P = this.fog.ship('tub').P || this.stand('fog:over:x', 'tub', 24, 14).on;
    this.men = this.men.filter((f) => f.id !== 'fog:over:x' || (vanish(f), false)); Grip.next = -1; for (let i = 0; i < n; i++) { const f = this.join(rouse('fog:over:' + i, ['tub', 'great', 'long'][i], P, 0, 0, 0, 0)); if (!f) continue; f.homeDeck = f.deck = null; f.pos.set(x + (i ? 0.5 : -0.4), y - 0.8, z + 0.4); f.hands = 'swim'; Grip.next = -1; p.upT = -9; Grip.lay(f, p); f.lay = 1; } this.last = P; this.riseT = 25;
  }

  /* ---- the lines at your own rail */
  wheel() { const s = G.sail, n = this.count(); G.fogHeld = n > 0; if (n && s && s.helm && s.set && G.t - this.said > 6) { this.said = G.t; G.emit('note', 'The lines are holding her.'); s.ship.deck.world(-3, 3, 0, _a); say('fog_rope', _a, 1); } }
  near(r) { const s = G.sail, p = G.player; if (!s || !s.on || !this.on) return []; const l = s.ship.deck.local(p.pos, _a), x = l.x, z = l.z, o = []; for (const q of this.lines) if (q.st === 'on') { const d = Math.hypot(q.to.x - x, q.to.z - z); if (d < r && Math.abs(q.to.y - 0.85 - l.y) < 1.7) o.push([d, q]); } return o.sort((a, b) => a[0] - b[0]).map((q) => q[1]); }
  prompt() { const p = G.player; if (this.phase === 'late' || this.cutting || !p.grounded) return null; const q = this.near(TIE.reach[0])[0]; return q ? { type: 'ship', label: 'Cut the line', go: () => this.take(q) } : null; }
  take(l) { const p = G.player, w = G.sail.ship.deck.world(l.to.x, l.to.y, l.to.z, _b); this.cutting = { l, t: 0, pose: (P, t) => { const k = Math.sin(t * 16); P.rw = P.lw = 1; P.lh.set(-0.16, 1.02, -0.5); P.rh.set(0.12 + 0.03 * k, 1.05, -0.5 - 0.12 * k); P.rd.set(-0.8, 0, -0.6); P.lean = 0.24; P.head = 0.3; P.crouch = 0.1; } }; p.yaw = Math.atan2(p.pos.x - w.x, p.pos.z - w.z); p.pose = this.cutting.pose; say('fog_rope', w, 0.9); }
  drop() { const p = G.player; if (this.cutting && p.pose === this.cutting.pose) p.pose = null; this.cutting = null; }
  strike(dt) {
    const p = G.player, c = this.cutting; if (c) { c.t += dt; if (p.dead || p.down || p.mode !== 'move' || p.act || c.l.st !== 'on' || !this.near(TIE.reach[0] + 0.5).includes(c.l)) this.drop(); else if (c.t >= TIE.press) { this.drop(); this.cut(c.l); } }
    const a = p.act; if (!a || !a.def.hit || a.lines || a.t < a.def.hit[0] || a.t > a.def.hit[1] + 0.05 || a.def.shot) return; const axe = S.c.equip.weapon === 'cast_off', d = G.sail && G.sail.ship.deck;
    const l = this.near(TIE.reach[1] + (axe ? 1.6 : 0)).filter((q) => { const w = d.world(q.to.x, q.to.y, q.to.z, _b), x = w.x - p.pos.x, z = w.z - p.pos.z; return (-Math.sin(p.yaw) * x - Math.cos(p.yaw) * z) / (Math.hypot(x, z) || 1) > (axe ? -0.2 : 0.25); }); if (!l.length) return; a.lines = true; for (const q of axe ? l : [l[0]]) this.cut(q);
  }
  cut(l) {
    l.st = 'cut'; l.u = 0; const w = G.sail.ship.deck.world(l.to.x, l.to.y, l.to.z, _b); say('fog_loosed', w, 1); if (G.fx && !G.noDraw) G.fx.burst(w, [1.1, 0.85, 0.5], 10, 1.6, 0.04); if (this.phase === 'on') this.wait = Math.max(this.wait, 9); if (this.count()) return;
    /* the last of them: the boards go, and nobody else is called. Whoever came over to you is still aboard, and whoever is beside you still comes (world/fogcast.js; Session 4075: they were all gone in a breath) */
    this.board(false); this.loose(); if (this.phase === 'on') this.wait = Math.max(this.wait, 13);
  }

  /* ---- too late */
  late(dt) {
    const p = G.player, s = G.sail, t = this.t, was = t - dt; if (p.dead) return; this.white = t < 3.2 ? TIE.close + 2.6 * smooth(0.3, 3, t) ** 3 : lerp(2.6, 0.052, smooth(3.4, 7.5, t)) ;
    if (was < 0.2 && t >= 0.2) { Grip.drop(); if (p.mode === 'dive' && G.diving) G.diving.surface(p); this.men = this.men.filter((f) => !afloat(f) || (vanish(f), false)); this.gaze.end(); }
    if (was < 0.2 && t >= 0.2) for (const f of this.men) { f.work = f.work || HANDS.feel; f.hurtBy = false; if (f.ai === 'fight') { f.ai = 'idle'; f.release(); } f.act = null; }
    if (t < 3.1) { this.men = this.men.filter((f) => mind(f)); p.rapt = t > 1.6 || p.rapt; if (t > 1.6) this.pose = this.pose || ((P, q) => HANDS.haul(P, q * 0.6)); return; }
    if (was < 3.1) {
      for (const f of this.men) vanish(f); this.men = []; if (this.cutting) this.drop(); if (s.helm) s.letGo(); s.v = s.set = s.spin = s.rud = 0; const h = (G.sky.hour + 9) % 24; G.sky.hour = h;
      const y = s.ship.deck.body.groundAt(-2.0, 2.0, 3); s.ship.deck.world(-2.05, y, 2.0, _a); p.mode = 'move'; p.act = null; p.pos.copy(_a); p.vel.set(0, 0, 0); p.grounded = true; p.airT = 0; p.wet = 0; p.deck = s.ship.deck; p.deckK = 1; p.yaw = s.yaw + Math.PI / 2; p.pose = this.pose; p.rapt = true; p.armed = false; p.hp = Math.max(p.hp, p.hpMax * 0.5); G.cam.yaw = p.yaw + 0.5; G.cam.pitch = -0.12; G.cam.init = false; for (const l of this.lines) { l.st = 'on'; l.k = 1; } this.board(true);
      /* round you, on your own planks, asleep on their feet */
      this.P = this.P || mine(s.ship); this.P.deck = s.ship.deck; [[-1.7, 4.0], [-1.6, -5.0], [0.9, 1.0], [0.4, -7.2]].forEach(([x, z], i) => { const f = rouse('fog:still:' + i, ['tub', 'long', 'carrack', 'great'][i], this.P, x, z, s.ship.deck.body.groundAt(x, z, 3.4), x < 0 ? Math.PI / 2 : [0, 0, 2.2, 0.8][i], x < -1 ? (P, q) => HANDS.haul(P, q * 0.6 + 0.4 * i) : (P) => { P.head = 0.35; P.lean = 0.04; }, { asleep: true }); if (f) { f.hp = f.hpMax = 1e6; this.men.push(f); } });
      this.bell(0.5, 40); G.emit('save');
    }
    this.men = this.men.filter((f) => mind(f)); if (t > 8.2) { this.free(); this.phase = 'bound'; }
  }

  /* ---- the ropes as they are: thrown, tight, cut, and what hangs there for good */
  ropes(dt) {
    const P = this.rope.geometry.attributes.position, W = this.rope.geometry.attributes.normal, d = G.sail && G.sail.on ? G.sail.ship.deck : null; this.rope.visible = this.phase !== '' || this.done; let o = 0; if (this.phase === 'bound') this.men = this.men.filter((f) => (this.off && away(f) ? (vanish(f), false) : mind(f))); /* (the sleepers about you go when you do not look; Session 4075) */
    for (const l of this.lines) {
      const lit = this.lights[l.i], hook = this.hooks[l.i]; hook.visible = l.st === 'on'; lit.k = 0; l.a.s.d.world(l.a.v.x, l.a.v.y, l.a.v.z, _a); const low = Math.min(2.4, _a.y - 0.2); let sag = 0; if (d) d.world(l.to.x, l.to.y, l.to.z, _b); else _b.copy(_a);
      if (l.st === 'fly') { const u = l.u, e = l.short ? 0.75 : 1; l.tip.set(lerp(_a.x, _b.x, u * e), lerp(_a.y, l.short ? 0 : _b.y, u) + (2.2 + 0.12 * _a.distanceTo(_b)) * 4 * u * (1 - u) * 0.6, lerp(_a.z, _b.z, u * e)); sag = 0.4; }
      else if (l.st === 'on') { l.k = Math.min(1, l.k + dt / 1.3); l.tip.copy(_b); sag = 0.05 + 0.03 * Math.sin(G.t * 1.3 + l.i); hook.position.copy(_b); hook.rotation.y = d.yaw; const q = smooth(0, 1, l.k), g = Math.sin(G.t * 2 + l.i) * 0.04; lit.k = Math.min(1, l.k * 3); _c.lerpVectors(_a, _b, q); lit.x = _c.x + (-0.16) * q; lit.y = _c.y - 0.33 * q - 0.1; lit.z = _c.z + g; }
      else if (l.st === 'cut' || l.st === 'end') { l.u = Math.min(1, (l.st === 'end' ? 1 : l.u + dt / 0.8)); const u = l.u, k = u * u * (3 - 2 * u); _c.set(_a.x + 0.12, _a.y - low, _a.z + 0.1 * Math.sin(G.t * 0.8 + l.i)); if (l.u >= 1) l.tip.copy(_c); else l.tip.lerpVectors(l.tip.lengthSq() ? l.tip : _b, _c, Math.min(1, dt * 5 + k * 0.2)); sag = 0.1 * (1 - k); }
      else l.tip.copy(_a);
      const none = !l.st || l.st === 'due', dx = l.tip.x - _a.x, dz = l.tip.z - _a.z, h = Math.hypot(dx, dz) || 1, ux = -dz / h, uz = dx / h, r = none ? 0 : 0.034; for (let k = 0; k <= K; k++) { const t = k / K, x = lerp(_a.x, l.tip.x, t), y = lerp(_a.y, l.tip.y, t) - 4 * sag * t * (1 - t), z = lerp(_a.z, l.tip.z, t); for (let i = 0; i < SIDES; i++, o++) { const a = i / SIDES * 6.283, c = Math.cos(a), n = Math.sin(a); P.setXYZ(o, x + ux * c * r, y + n * r, z + uz * c * r); W.setXYZ(o, ux * c, n, uz * c); } }
    }
    P.needsUpdate = W.needsUpdate = true;
  }
}
