/* global THREE */
// A fight at sea, a first go at one (Session 3911; docs/design/sea-fights.md): a raider who hunts you, shoots, hooks on and boards. On three test links and nowhere else
// (game/raidjumps.js): `G.raid.begin(…)` makes the raider that a link has put on the sea into this one, and every other raider stays as world/seaships-helm.js has her.
//   Five beats, and `phase` is which:
//     hunt    she comes for you, faster than you are on every wind, but only a little across it. World/seaships-helm.js still finds her way: she goes round a rock, and
//             keeps further off it than you need to
//     shoot   within bowshot, a few of her men at a time stand up and loose at you. The air between two ships that run side by side is taken along with them (`air`), so an
//             arrow of theirs or yours goes where it was aimed. It does not go through wood: a rail that lets an eye through stops an arrow (`woody`)
//     close   she comes in, and a man at her rail swings an iron on a rope and throws it (`throw`, then `fly`)
//     hook    it is in your side. She hauls herself in, in your ship's own space, and you drag. The rope can be cut at your rail
//     lashed  side by side. Bows down, axes out, and they come over in twos and threes; the captain comes with the last
//     parley  they have beaten you, and one of them names a price (game/raidyield.js; Session 3972). Nobody strikes
//     yield   he has fallen, or most of them have: those left kneel on their own planks. She lies there until you go. A chest stands on her deck
//     away    cut loose for the third time, or tired: she turns away, and is an ordinary raider who is done with you
//   Who her men are, and how one gets from one ship to the other, is world/raidcrew.js. Nothing of it is saved but what was taken out of her chest.
import { G, say } from '../game/ctx.js';
import { S, flag, setFlag } from '../game/state.js';
import { Input } from '../core/input.js';
import { KIT } from '../core/audio.js';
import { FAR } from '../core/seashipsounds.js';
import { raidSounds } from '../core/raidsounds.js';
import { lambert } from '../render/shared.js';
import { Shots } from '../game/shots.js';
import { fillNow } from '../game/loot.js';
import { targetOf } from '../actors/foes.js';
import { Deck } from './deck.js';
import { Zones } from './collide.js';
import { buildChest, HINGE } from './chests.js';
import { SURF } from './kit.js';
import { Pen } from './shiphull.js';
import { SHIP, half, outside, railY } from './ship.js';
import { KEEP } from './seaships-course.js';
import { steer } from './seaships-helm.js';
import { SeaShips } from './seaships.js';
import { SEA } from './sea.js';
import { mine, planks } from './fogcrew.js';
import { places, taken } from './boarding.js';
import { Yield } from '../game/raidyield.js';   /* what happens when they beat you (Session 3972) */
import { CREW, HANDS, MORE, SHOT, crossTo, enlist, shoot, strengthOf, toAxe, vanish } from './raidcrew.js';
import { CAPTAINS, captainOf } from './raidcaptains.js';
import { feel } from '../actors/mood.js';
import { angDelta, clamp, damp, lerp, rng, sat, smooth } from '../core/util.js';

raidSounds(KIT);
/* metres, seconds and metres a second, first guesses, every one */
export const RAID = {
  /* before the wind, across it, against it (yours: 16, 14, 10), and how much more she has when she is far behind, so that a chase is a minute and not ten */
  pace: { behind: 19.5, beside: 16.4, against: 12.2 }, gust: [150, 480, 0.4], rough: 0.12,
  bow: 72, off: 33, near: 19, shots: 21 /* how long she stands off and shoots */, volley: [2.7, 3.7], two: 2, stray: 0.95 /* how wide of you, either way, at sixty metres */,
  throwAt: 27, swing: 1.5, fly: 0.75, short: 36, irons: 3, again: 13 /* before the next */, drag: 0.42,
  gap: 1.0, haul: 1.55, cut: 1.7, reach: [1.9, 2.4], strands: 2 /* blows that part the rope */,
  round: 0.0052, ease: 1.8, first: 1.6, wave: 13, most: 4, stay: 2 /* and one more for each of your crew who fights */, lost: 8 /* men shot down, of eleven, and she goes home */, tires: 60, shut: 150,
};
/* how many of your crew will fight them: world/crewfight.js, which comes by another door (it asks the quay, and the quay asks this) */
const fighters = () => (G.beside_crew ? G.beside_crew.fighters() : 0);
const IRON = 0.45;   /* where along your side the iron goes in */
const NOTE = { near: 'She is in bowshot.', iron: 'She has a harpoon in your side. Cut the rope!', cut: 'The rope is cut.', board: 'They are coming aboard!', yield: 'They have thrown down their axes. Her chest is yours.', none: 'There is nobody left aboard her. Her chest is yours.', broken: 'You struck one who had given up. The rest take up their axes.', away: 'She has given up.', off: 'You have cast her off.' };
const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3(), _l = new V3();

/* ---------------- a rope between two places: a tube of twelve lengths, bent afresh each frame ---------------- */
const K = 12, SIDES = 5;
class Rope {
  constructor(r) {
    const n = (K + 1) * SIDES, idx = []; this.r = r; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); for (let i = 0; i < K; i++) for (let k = 0; k < SIDES; k++) { const a = i * SIDES + k, b = i * SIDES + (k + 1) % SIDES; idx.push(a, a + SIDES, b, b, a + SIDES, b + SIDES); } g.setIndex(idx);
    this.m = new THREE.Mesh(g, lambert({ color: 0x9a8660, side: THREE.DoubleSide })); this.m.frustumCulled = false; this.m.castShadow = true; this.m.visible = false; this.m.name = 'sea:raid:rope';
  }
  lay(a, b, sag) {
    const P = this.m.geometry.attributes.position, N = this.m.geometry.attributes.normal, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, rx = dz / l, rz = -dx / l; this.m.visible = true;
    for (let i = 0; i <= K; i++) { const u = i / K, x = lerp(a.x, b.x, u), y = lerp(a.y, b.y, u) - sag * 4 * u * (1 - u), z = lerp(a.z, b.z, u); for (let k = 0; k < SIDES; k++) { const w = k / SIDES * Math.PI * 2, c = Math.cos(w), s = Math.sin(w); P.setXYZ(i * SIDES + k, x + rx * c * this.r, y + s * this.r, z + rz * c * this.r); N.setXYZ(i * SIDES + k, rx * c, s, rz * c); } }
    P.needsUpdate = N.needsUpdate = true;
  }
}
function ironMesh() { const M = new Pen(39111, true); M.ink(0x5a4229, SURF.wood, 0.08).spar([0, 0, 0.1], [0, 0, 1.15], 0.032, 0.03, 6); M.ink(0x3a3a3e, SURF.plain, 0.05).spar([0, 0, 0.12], [0, 0, -0.5], 0.026, 0.02, 6).spar([0, 0, -0.45], [0, 0, -0.75], 0.05, 0.004, 5); for (const e of [-1, 1]) M.spar([0, 0, -0.6], [e * 0.12, 0, -0.38], 0.016, 0.006, 4); const m = M.mesh('sea:raid:iron'); m.castShadow = true; m.visible = false; return m; }

const own = (d, p) => d.local(p, _l);
/* the wood of a ship's side, for an arrow: hers and yours, which an eye is let through */
const inMine = (l) => { const o = outside(l.x, l.z), t = clamp(l.z / (SHIP.len / 2), -1, 1); return o > -0.12 && o < 0.45 && l.y < railY(t) && l.y > -2; };
const inHers = (H, l) => { const o = H.out(l.x, l.z), t = clamp(l.z / H.L, -1, 1); return o > -0.12 && o < 0.3 && l.y < H.side(t) + 0.3 /* (and the round shields along it) */ && l.y > -2; };

export const Raid = {
  yield: Yield, spare: (p, from) => Yield.spare(p, from), spared: () => Yield.spared(), refused: false,
  on: false, phase: '', q: null, side: 1, men: [], t: 0, clock: 0, downs: 0, irons: 0, hits: 0, root: null, w: null, RAID, SHOT,
  /* a raider that is out made this one. `phase`: where the link begins */
  /* `cap`: whose ship she is, where a link says so; otherwise it is rolled (world/raidcaptains.js) */
  begin(q, phase = 'hunt', cap = null) {
    this.end(); if (!this.root) this.make(); const y = SeaShips.you(), [lx] = this.rel(q, y); q.raid = this; Object.assign(this, { on: true, q, phase, t: 0, clock: 0, side: Math.sign(lx) || 1, men: [], downs: 0, irons: RAID.irons, hits: 0, best: 1e9, gained: 0, wait: 1.5, shotAt: 0, sentAt: 0, sent: 0, rv: [0, 0, 0], was: null, held: null, gone: new Set(), enlisted: null, crossed: 0, shots: 0, near: 0, cutting: null, throwing: null, tail: null, lee: 1, volley: 0, w: S.w, told: false, away: 0, dead: 0, opened: 0, refused: false, broken: false, gaveT: 0, hailed: phase !== 'hunt', ready: null, more: fighters(), crew: [...CREW, ...MORE.slice(0, 2 * fighters())], deaf: true, cap: CAPTAINS[cap] || captainOf(q), fell: false, R: rng('raid:' + S.w.day + ':' + (S.w.seed || 0)) }); this.strong = strengthOf(this.cap, this.more);
    q.state = 'hunt'; q.done = true; G.scene.add(this.root); this.chest.g.visible = false; if (phase !== 'hunt') { this.irons = RAID.irons - 1; this.told = true; }
  },
  make() {
    this.root = new THREE.Group(); this.root.name = 'sea:raid'; this.rope = new Rope(0.035); this.ties = [new Rope(0.028), new Rope(0.028)]; this.iron = ironMesh(); this.root.add(this.rope.m, this.iron, ...this.ties.map((r) => r.m));
    const [body, lid] = buildChest('bound'), g = new THREE.Group(); g.add(body); lid.position.set(...HINGE); g.add(lid); g.matrixAutoUpdate = false; g.visible = false; this.root.add(g); this.chest = { g, lid };
  },
  end() {
    if (!this.on) return; const s = G.sail; Yield.end(); this.on = false; this.phase = ''; for (const f of [...this.men]) if (!f.gone && G.foes.includes(f)) vanish(f); this.men = []; if (this.q) { this.q.raid = null; this.q.furl = undefined; const b = this.q.b; if (b) this.unpair(b); }
    if (s) s.lee = 1; if (this.cutting) this.drop(); if (this.root) this.root.removeFromParent(); this.rope.m.visible = this.iron.visible = false; for (const r of this.ties) r.m.visible = false; if (this.wood) this.unwood(); this.q = null;
  },
  /* her middle in your ship's own space, and which way she lies in it */
  rel(q, y) { const dx = q.x - y.x, dz = q.z - y.z, c = Math.cos(y.yaw), n = Math.sin(y.yaw); return [dx * c - dz * n, dx * n + dz * c, angDelta(y.yaw, q.yaw)]; },
  put(q, y, [lx, lz, a]) { const c = Math.cos(y.yaw), n = Math.sin(y.yaw); q.x = y.x + lx * c + lz * n; q.z = y.z - lx * n + lz * c; q.yaw = y.yaw + a; },
  /* an arrow, and nothing else, is asked with this breadth (game/shots.js) */
  sides() {
    const b = this.q.b, d = G.sail && G.sail.ship && G.sail.ship.deck; if (this.wood && (this.wood[0] !== d || this.wood[1] !== (b && b.deck))) this.unwood(); if (this.wood || !b || !d) return; const plain = Deck.prototype.blocked;
    d.blocked = function (x, y, z, r) { return (r === 0.04 && !this.far(x, z) && inMine(own(this, _c.set(x, y, z)))) || plain.call(this, x, y, z, r); };
    b.deck.blocked = function (x, y, z, r) { return (r === 0.04 && !this.far(x, z) && inHers(b.H, own(this, _c.set(x, y, z)))) || plain.call(this, x, y, z, r); }; this.wood = [d, b.deck];
  },
  unwood() { for (const d of this.wood) delete d.blocked; this.wood = null; },
  pair(b) { const d = G.sail.ship.deck; d.pair = b.deck; b.deck.pair = d; },
  unpair(b) { b.deck.pair = null; if (G.sail && G.sail.ship) G.sail.ship.deck.pair = null; },
  /* the length between the two sides that face one another */
  get lying() { return SHIP.beam / 2 + this.q.b.H.s.beam / 2 + RAID.gap; },

  /* ---------------- how she goes (world/seaships.js, in place of `minds` and `steer`) ---------------- */
  full(q, w) { const P = RAID.pace, c = -Math.sin(q.yaw) * w.wind[0] - Math.cos(q.yaw) * w.wind[1], y = w.you, d = y ? Math.hypot(q.x - y.x, q.z - y.z) : 0; return (c > 0 ? lerp(P.beside, P.behind, c) : lerp(P.beside, P.against, -c)) * (1 - RAID.rough * w.rough) * (1 + RAID.gust[2] * smooth(RAID.gust[0], RAID.gust[1], d)); },
  /* near you she is steered straight: the ordinary way of finding a course (world/seaships-helm.js) keeps a dozen metres of clear water about your ship, which is manners */
  helm(q, dt, w, y) { if (y && this.phase !== 'away' && Math.hypot(q.x - y.x, q.z - y.z) < 75 && !KEEP.some((k) => Math.hypot(q.x - k.x, q.z - k.z) < k.r + 90)) { q.head = q.want; q.top = q.pace; q.think = 0.2 + dt; } steer(q, dt, w); },
  steer(dt, w) {
    const q = this.q, y = w.you; if (!y) { this.end(); return; } const f = this.phase, r = this.rel(q, y); q.furl = undefined;
    if (f === 'hook' || f === 'lashed' || f === 'yield' || (f === 'parley' && this.held)) { this.haul(dt, w, y, this.held || (this.held = r)); return; } this.held = null;
    if (this.was) this.rv = r.map((v, i) => (dt > 0 ? (i === 2 ? angDelta(this.was[2], v) : v - this.was[i]) / dt : 0)); this.was = r;
    if (f === 'away') { q.want = q.off; q.pace = this.full(q, w); steer(q, dt, w); return; }
    const off = f === 'hunt' || f === 'shoot' ? RAID.off : RAID.near, X = off * this.side - r[0], Z = -r[1] /* her middle to yours */, full = this.full(q, w), d = Math.hypot(X, Z);
    /* she comes round on to your course in time: at her speed that wants a hundred metres, so the nearer she is abeam the less she may point at you */
    const far = X - clamp(this.rv[0], -20, 20) * RAID.ease /* (where she will be once she has answered her oar) */, most = Math.min(Math.abs(far) * 0.024, Math.acos(clamp(1 - Math.abs(far) * RAID.round, -0.3, 1)));
    if (d > 130) { /* to where you will be */ const vx = -Math.sin(y.yaw) * y.v, vz = -Math.cos(y.yaw) * y.v, c = Math.cos(y.yaw), n = Math.sin(y.yaw), px = y.x + off * this.side * c, pz = y.z - off * this.side * n; let t = 0; for (let i = 0; i < 6; i++) t = Math.min(60, Math.hypot(px + vx * t - q.x, pz + vz * t - q.z) / full); let a = angDelta(y.yaw, Math.atan2(-(px + vx * t - q.x), -(pz + vz * t - q.z))); if (d < 420 && Math.abs(a) < 2) a = clamp(a, -most, most); q.want = y.yaw + a; q.pace = full; }
    else { q.want = y.yaw - clamp(far * 0.024, -most, most); q.pace = clamp(y.v + clamp(-Z * 0.17, -6, 6), y.v < 3 && Math.abs(X) > 8 ? 4 : 0, full); }
    q.state = 'hunt'; this.helm(q, dt, w, y);
    /* she goes only where she can: near a rock or in shoal water long enough, she loses you */
    if (f === 'hunt') { if (d < this.best - 4) { this.best = d; this.gained = this.clock; } if (this.clock - this.gained > RAID.tires || (KEEP.some((k) => Math.hypot(y.x - k.x, y.z - k.z) < k.r - 30) && this.clock - this.gained > 25)) this.leave(); }
  },
  /* the iron is in you: from here she moves in your ship's own space, first as she was going, then in along the rope, and at last at rest against you */
  haul(dt, w, y, r) {
    const q = this.q, H = q.b ? q.b.H : null; if (!H) return; const tz = 0.5, tx = this.side * this.lying, out = Math.abs(r[1] - tz) > 4 ? Math.max(12.5, Math.abs(tx)) * this.side : tx, go = (to, at, v, top) => damp(v, clamp((to - at) * 0.55, -top, top), 1.1, dt);
    if (this.phase === 'hook') { this.rv[0] = go(out, r[0], this.rv[0], RAID.haul); this.rv[1] = go(tz, r[1], this.rv[1], RAID.haul); this.rv[2] = damp(this.rv[2], clamp(-r[2] * 0.7, -0.14, 0.14), 1.4, dt); } else { this.rv[0] = damp(this.rv[0], (tx - r[0]) * 1.2, 4, dt); this.rv[1] = damp(this.rv[1], (tz - r[1]) * 1.2, 4, dt); this.rv[2] = damp(this.rv[2], -r[2] * 1.2, 4, dt); }
    const n = [r[0] + this.rv[0] * dt, r[1] + this.rv[1] * dt, r[2] + this.rv[2] * dt]; /* never into your side */ if (n[0] * this.side < Math.abs(tx) - 0.12) { n[0] = (Math.abs(tx) - 0.12) * this.side; this.rv[0] = 0; }
    this.put(q, y, n); this.was = this.held = n; q.v = y.v; q.spin = y.spin; q.head = q.want = q.yaw; q.pace = q.top = y.v; q.furl = this.phase === 'hook' ? 0.35 : 0;
    if (this.phase === 'hook' && Math.abs(n[0] - tx) < 0.35 && Math.abs(n[1] - tz) < 0.8 && Math.abs(n[2]) < 0.05) this.lash();
    /* your ship drags, and lashed she has no wind at all */
    w.lee *= this.phase === 'hook' ? RAID.drag : 0;
  },
  leave(why = 'away') {
    const q = this.q, y = SeaShips.you(), r = this.rel(q, y); this.phase = 'away'; this.t = 0; q.off = y.yaw - this.side * 0.8; void r; for (const f of this.men) if (f.act && f.act.def === SHOT) { f.act = null; f.release(); }
    if (why === 'away') { this.cry('seaship_horn', 'horn', 0.6); this.note(NOTE.away); }
  },

  /* ---------------- what happens, each frame (world/seaships.js, once the ships are where they are) ---------------- */
  note(t) { if (!G.player.dead) G.emit('note', t); },
  cry(id, far, vol) { const q = this.q; if (G.sound && q) G.sound.play(id, { at: new V3(q.x - SEA.origin[0], 4, q.z - SEA.origin[1]), vol, carry: FAR[far] }); },
  set(p) { this.phase = p; this.t = 0; },
  update(dt) {
    if (!this.on) return; const q = this.q, s = G.sail, p = G.player; if (this.w !== S.w || !s || !s.on || !SeaShips.runs.includes(q) || (G.zone !== 'sea')) { this.end(); return; }
    this.t += dt; this.clock += dt; const b = q.b, y = SeaShips.you(), d = Math.hypot(q.x - y.x, q.z - y.z); this.d = d;
    if (p.dead) { this.dead += dt; this.quiet(dt); this.ropes(dt); return; } if (this.dead) { this.end(); return; }   /* (you have risen somewhere: they are gone, and she with them) */
    if (!this.told && this.clock > 0.8) { this.told = true; if (!this.cap.silent) this.cry('seaship_horn', 'horn', 1); this.note(this.cap.turned || 'A black sail has turned toward you.'); }
    if (this.phase === 'away') { if (d > 380 || this.t > 60) { this.end(); return; } }
    if (!b) return;
    if ((this.phase === 'hook' || this.phase === 'lashed' || this.phase === 'yield' || (this.phase === 'parley' && this.held)) && s.ship.deck.pair !== b.deck) this.pair(b);   /* (a link may begin with her alongside) */
    this.sides(); this.muster(b, d); this.air(dt, b, d); if (this.phase !== 'yield' && this.phase !== 'lashed' && this.phase !== 'parley') this.volleys(dt, d);
    if (s.helm && d < 90 && ['attack', 'heavy', 'block', 'dodge', 'jump', 'spell'].some((a) => Input.pressed(a))) { s.letGo(); }   /* a hand put to a weapon is off the wheel */
    if (!p.deck && p.grounded === false) this.ashore = 0;
    const F = this.phase;
    if (F === 'hunt' && d < RAID.bow) { this.set('shoot'); this.wait = 0.6; this.near = 0; this.hail(); }
    else if (F === 'shoot') { if (d > RAID.shut) { this.best = 1e9; this.gained = this.clock; this.set('hunt'); } else { this.near = (this.near || 0) + (d < RAID.bow ? dt : 0); if (this.near > (this.irons === RAID.irons ? RAID.shots : RAID.again)) this.set('close'); } }
    else if (F === 'close') { if (d > RAID.shut * 0.7) { this.near = 6; this.set('shoot'); } else this.reach(b, y); }
    else if (F === 'throw' || F === 'fly') this.cast(dt, b, y);
    else if (F === 'hook') { if ((this.creak = (this.creak ?? 1) - dt) <= 0) { this.creak = 1.5 + Math.random(); say('raid_haul', this.iron.position, 0.8); } this.sever(dt); }
    else if (F === 'lashed') this.board(dt); else if (F === 'yield') this.after(dt); else if (F === 'parley') Yield.tick(dt);
    if (this.ready && this.enlisted) { const f = this.ready; this.ready = null; f(this); }   /* (a link that begins with them all stood up) */
    this.count(); this.ropes(dt); this.box(dt, b);
  },
  /* she is in bowshot, and the first time it is, her captain is heard, or is not: who they are is to be known before they have you down (Session 4001) */
  hail() {
    const C = this.cap, f = this.men.find((o) => o.captain && !o.dead && !o.gone), first = !this.hailed && !this.gone.has(CREW.findIndex((o) => o.captain)); this.hailed = true; if (!C.silent) this.cry('seaship_roar', 'roar', 0.9); this.note(first ? C.hail : NOTE.near); if (first && f) f.hailT = G.t;
  },
  /* your death: they stand where they are */
  quiet(dt) { for (const f of this.men) if (!f.dead && !f.cross) { f.job = 'over'; void dt; } },

  /* her men stand up one at a time while she is too far off for it to be seen, and the drawn ones are put away */
  muster(b, d) {
    /* out of reach they are drawn men again; and those who fell stay fallen */
    if (d > 236 && this.men.length) { this.men.forEach((f, i) => { if (f.dead) this.gone.add(i); if (!f.gone && G.foes.includes(f)) vanish(f); }); this.men = []; this.enlisted = null; }
    if (d > 240 || this.phase === 'away' || this.enlisted) { if (this.enlisted !== b) this.enlisted = null; else return; } if (d > 240 || this.phase === 'away') return;
    this.mine = this.mine || mine(G.sail.ship); this.mine.deck = G.sail.ship.deck; Object.assign(this.mine, { half: (z) => half(z / (SHIP.len / 2)), rail: (z) => railY(z / (SHIP.len / 2)), floor: (z) => (z > SHIP.tq * 14 ? SHIP.quarter : z < SHIP.tf * 14 ? SHIP.fore : SHIP.waist) }); if (!this.hers || this.hers.deck !== b.deck) this.hers = planks(b.deck, (x, z) => b.H.out(x, z), 'hers', null); const H = b.H; Object.assign(this.hers, { half: (z) => H.half(z / H.L), rail: (z) => H.side(z / H.L), floor: (z) => H.deckAt(z / H.L) });
    const n = this.men.length, all = d < 110 ? this.crew.length : n + 1; for (let i = n; i < Math.min(all, this.crew.length); i++) { const f = this.gone.has(i) ? null : enlist(this, i, this.side); if (f) { this.men.push(f); if (this.phase === 'hook' || this.phase === 'lashed') { if (this.phase === 'lashed') toAxe(f); } } else this.men.push({ dead: true, gone: true, counted: true }); }
    if (this.men.length >= this.crew.length) this.enlisted = b;
  },
  get crewed() { return this.on && this.men.length > 0; },
  alive() { return this.men.filter((f) => !f.dead && !f.gone); },
  count() {
    let n = 0; for (const f of this.men) { if (f.dead && !f.counted) { f.counted = true; if (f.captain) this.fell = true; } if (f.dead) n++;
      if (!f.gone && f.dead && f.wet > 0.6 && !f.sunk) { f.sunk = true; say('step_water', f.pos, 1); this.splash(f.pos); }
      if (!f.gone && f.sunk && f.deadT > 2.5) vanish(f);
      /* one alive and in the water is out of it */
      if (!f.gone && !f.dead && !f.cross && f.wet > 0.9) { f.hp = 0; f.onDie(G.player, 0, 0); } }
    this.downs = n; if ((this.phase === 'lashed' || this.phase === 'hook') && ((this.fell && !this.broken) || (n && n === this.men.length))) this.give(); else if ((this.phase === 'shoot' || this.phase === 'close') && n >= RAID.lost) this.leave();
  },
  splash(p) { if (G.noDraw || !G.fx) return; for (let i = 0; i < 26; i++) G.fx.soft.emit(p.x + (Math.random() - 0.5) * 0.8, 0.1, p.z + (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 2.4, 1.5 + Math.random() * 3, (Math.random() - 0.5) * 2.4, 0.7 + Math.random() * 0.4, 0.13, 0.92, 0.95, 0.97, 0.5, 8, 0.5, 0.5); },

  /* ---------------- arrows ---------------- */
  /* over a deck an arrow is carried with it (world/deck.js), less and less with distance. What is left of the way of the two ships is given it here, so that in the air between
     two that run together it flies as over still ground */
  air(dt, b, d) {
    if (d > 130) return; const A = G.sail.ship.deck, B = b.deck, o = [[A, this.va || (this.va = new V3()), 'pa'], [B, this.vb || (this.vb = new V3()), 'pb']];
    for (const [D, v, k] of o) { const was = this[k] || (this[k] = { d: D, x: D.pos.x, z: D.pos.z, o: SEA.origin.slice() }), sx = SEA.origin[0] - was.o[0], sz = SEA.origin[1] - was.o[1]; if (was.d !== D) { v.set(0, 0, 0); } else v.set(D.pos.x - was.x + sx, 0, D.pos.z - was.z + sz); if (v.length() > 2) v.set(0, 0, 0); was.d = D; was.x = D.pos.x; was.z = D.pos.z; was.o[0] = SEA.origin[0]; was.o[1] = SEA.origin[1]; }
    void dt; for (const s of Shots.flying) { if (s.zone !== 'sea') continue; const da = A.out(...flat(own(A, s.p))), db = B.out(...flat(own(B, s.p))), ka = A.on ? 1 - smooth(3, 15, da) : 0, kb = B.on ? 1 - smooth(3, 15, db) : 0, left = 1 - Math.min(1, ka + kb), u = sat(da / Math.max(da + db, 0.1)), x = lerp(this.va.x, this.vb.x, u) * left, z = lerp(this.va.z, this.vb.z, u) * left; s.p.x += x; s.p.z += z; s.x += x; s.z += z; }
  },
  /* is there open air along the way his arrow would go, over both rails and past the masts: how high up you it would come, or 0. He looks for your chest, and then for as much of you as shows */
  open(f, tg) {
    f.anim.hand(-1, _a); const A = G.sail.ship.deck, B = this.q.b.deck, H = this.q.b.H, v = this.arc || (this.arc = new V3());
    for (const up of tg.sneak ? [0.75, 0.98] : [1.05, 1.42]) {
      _b.set(tg.pos.x, tg.pos.y + up, tg.pos.z); const T = _a.distanceTo(_b) / SHOT.speed, n = Math.ceil(T * SHOT.speed / 0.3); Shots.aim(_a, _b, SHOT.speed, v, SHOT.fall); let ok = true;
      for (let i = 3; i < n && ok; i++) { const t = T * i / n; _c.copy(_a).addScaledVector(v, t); _c.y -= SHOT.fall * t * t / 2; const x = _c.x, y = _c.y, z = _c.z; if (!A.far(x, z) && inMine(own(A, _c))) ok = false; else if (i > 5 && !B.far(x, z) && inHers(H, own(B, _c.set(x, y, z)))) ok = false; else if (G.Zones.sea.blocked(x, y, z, 0.05)) ok = false; }
      if (ok) return up;
    }
    return 0;
  },
  volleys(dt, d) {
    if (d > RAID.bow + 12 || this.phase === 'away' || this.phase === 'hunt') return; this.wait -= dt; if (this.wait > 0) return; const L = this.alive().filter((f) => f.bow && !f.act && f.mode === 'move' && !f.doing), R = this.R; let n = 0;
    for (let i = L.length - 1; i > 0; i--) { const k = Math.floor(R() * (i + 1)); [L[i], L[k]] = [L[k], L[i]]; }
    for (const f of L) { if (n >= RAID.two) break; const tg = targetOf(f); if (!tg || tg.dead || tg.floored || Math.abs(angDelta(f.yaw, f.yawTo(tg))) > 0.7) continue; const up = this.open(f, tg); if (!up) continue; const k = RAID.stray * sat(d / 60); f.mark = [R.range(-k, k), up + R.range(-k, k) * 0.35, R.range(-k, k)]; shoot(f, tg); n++; }
    this.shots = (this.shots || 0) + n; this.wait = n ? R.range(...RAID.volley) : 0.35;
  },

  /* ---------------- the iron ---------------- */
  /* where it goes in, in your ship's own space, and where a man stands to throw it */
  bite(out = _a) { return G.sail.ship.deck.world(this.side * (half(IRON / 14) + 0.03), 2.72, IRON, out); },
  thrower() { const f = this.men.find((m) => m.iron && !m.dead && !m.gone) || this.alive().find((m) => !m.captain && !m.bow) || this.alive()[0]; return f || null; },
  reach(b, y) { const r = this.rel(this.q, y); if (Math.abs(r[0]) < RAID.throwAt && Math.abs(r[1]) < 9 && Math.abs(r[2]) < 0.5) { const f = this.thrower(); if (!f) { this.leave(); return; } this.throwing = f; this.set('throw'); f.face = undefined; f.hands = (P, t) => HANDS.iron(P, t, Math.min(1, this.t / RAID.swing)); say('seaship_hail2', f.pos, 0.6); } else if (this.t > 26) { this.near = 5; this.set('shoot'); } },
  cast(dt, b, y) {
    const f = this.throwing, d = this.d;
    if (this.phase === 'throw') { if (!f || f.dead || f.gone || f.mode !== 'move') { if (f) f.hands = HANDS.fist; this.throwing = null; this.near = 7; this.set('shoot'); return; } /* (struck, he does not throw it) */ if (this.t >= RAID.swing * 0.7) { this.set('fly'); this.from = b.deck.local(f.anim.hand(1, _a), new V3()).clone(); say('raid_iron', f.pos, 1); this.iron.visible = true; } return; }
    void dt; if (this.t < RAID.fly) return; if (f) f.hands = HANDS.haul;
    if (d > RAID.short) { this.irons--; this.iron.visible = false; this.tail = { t: 0, x: 0 }; this.bite(_a); say('step_water', _a, 1); this.splash(_a); if (this.irons <= 0) this.leave(); else { this.near = 3; this.set('shoot'); } return; }
    this.set('hook'); this.hits = 0; this.pair(b); this.bite(_a); say('raid_bite', _a, 1); this.cry('seaship_roar', 'roar', 1); G.cam.shake(0.3); if (G.fx && !G.noDraw) { G.fx.burst(_a, [0.9, 0.7, 0.4], 18, 3, 0.06); } this.note(NOTE.iron);
  },
  /* at your rail, by the rope */
  spot(r) { const p = G.player, d = G.sail.ship.deck, l = d.local(p.pos, _a); return p.deck === d && Math.abs(l.y - SHIP.waist) < 1.4 && Math.hypot(l.x - this.side * (half(IRON / 14) - 0.4), l.z - IRON) < r; },
  prompt() {
    const p = G.player, b = this.q && this.q.b; if (!this.on || !b || p.dead || p.mode !== 'move' || !p.grounded || p.act) return null;
    if (this.phase === 'hook' && !this.cutting && this.spot(RAID.reach[0])) return { type: 'ship', label: 'Cut the rope', go: () => this.saw() };
    if (this.phase === 'yield' && Yield.begs && !Yield.heard && Yield.who && Yield.who.dist(p) < 2.8) return { type: 'ship', label: 'Hear what he wants', go: () => Yield.hear() };
    if (this.phase === 'yield') { if (!this.opened && p.deck === b.deck) { const l = b.deck.local(p.pos, _a); if (Math.hypot(l.x - CHEST[0], l.z - CHEST[2]) < 1.7) return { type: 'ship', label: 'Open her chest', go: () => this.open_() }; } if (this.spot(RAID.reach[0]) && !this.aboard) return { type: 'ship', label: 'Cast her off', go: () => this.cast_() }; }
    return null;
  },
  saw() { const p = G.player, w = this.bite(_b); this.cutting = { t: 0, n: 0, pose: (P, t) => { const k = Math.sin(t * 16); P.rw = P.lw = 1; P.lh.set(-0.16, 1.02, -0.5); P.rh.set(0.12 + 0.03 * k, 1.05, -0.5 - 0.12 * k); P.rd.set(-0.8, 0, -0.6); P.lean = 0.24; P.head = 0.3; P.crouch = 0.1; } }; p.yaw = Math.atan2(p.pos.x - w.x, p.pos.z - w.z); p.pose = this.cutting.pose; },
  drop() { const p = G.player; if (this.cutting && p.pose === this.cutting.pose) p.pose = null; this.cutting = null; },
  /* held to it for as long as `cut`; struck, or gone from it, you begin again. Or a blade swung at it, twice */
  sever(dt) {
    const p = G.player, c = this.cutting; if (c) { c.t += dt; if (Math.floor(c.t / 0.3) > c.n) { c.n++; say('raid_saw', p.pos, 0.8); } if (p.dead || p.down || p.mode !== 'move' || p.act || !this.spot(RAID.reach[0] + 0.5)) this.drop(); else if (c.t >= RAID.cut) { this.drop(); this.part(); return; } }
    const a = p.act; if (!a || !a.def.hit || a.rope || a.def.shot || a.t < a.def.hit[0] || a.t > a.def.hit[1] + 0.05 || !this.spot(RAID.reach[1])) return; const w = this.bite(_b), x = w.x - p.pos.x, z = w.z - p.pos.z; if ((-Math.sin(p.yaw) * x - Math.cos(p.yaw) * z) / (Math.hypot(x, z) || 1) < 0.25) return;
    a.rope = true; this.hits += a.def.big ? 2 : 1; say('raid_saw', w, 1); if (G.fx && !G.noDraw) G.fx.burst(w, [1.1, 0.85, 0.5], 8, 1.6, 0.04); if (this.hits >= RAID.strands) this.part();
  },
  part() {
    const q = this.q, b = q.b; say('raid_cut', this.bite(_b), 1); this.irons--; this.tail = { t: 0, on: true }; this.iron.visible = true; this.unpair(b); this.note(NOTE.cut); q.v = Math.max(3, q.v * 0.7); q.spin = this.side * -0.06; if (this.throwing) { this.throwing.hands = HANDS.fist; this.throwing = null; }
    if (this.irons <= 0) this.leave(); else { this.near = 0; this.wait = 1.6; this.set('shoot'); }
  },

  /* ---------------- alongside ---------------- */
  lash() {
    const b = this.q.b; if (this.cutting) this.drop(); if (G.sail.helm) G.sail.letGo(); this.set('lashed'); this.overs = this.backs = null; this.sentAt = -RAID.wave + RAID.first; this.sent = 0; _a.set(b.deck.pos.x, 1.5, b.deck.pos.z); say('raid_hulls', _a, 1); this.cry('seaship_roar', 'roar', 1); G.cam.shake(0.35); this.note(NOTE.board); this.pair(b);
    for (const f of this.men) if (!f.dead && !f.gone) { toAxe(f); f.hands = HANDS.fist; f.face = undefined; }
  },
  /* where they can go over, from hers to yours or back, clear of what stands on both (world/boarding.js). Null while the decks are still being learnt */
  over(to) { const k = to === this.mine ? 'overs' : 'backs'; return this[k] || (this[k] = places(to === this.mine ? this.hers : this.mine, to, to === this.mine ? this.side : -this.side)); },
  came() { this.crossed = (this.crossed || 0) + 1; },
  board(dt) {
    const p = G.player, A = this.alive(), M = this.mine, H = this.hers; void dt; const at = M.has(p.pos) ? M : H.has(p.pos) ? H : this.at || M; this.at = at; const from = at === M ? H : M;
    const more = at === M ? this.more || 0 : 0 /* one more for each of your crew who fights (world/crewfight.js; Session 4068) */, there = A.filter((f) => !f.quit && (f.on === at || (f.cross && f.cross.to === at))).length, left = A.filter((f) => f.on === from && !f.cross && !f.quit), late = this.t - this.sentAt;
    const over = this.over(at); if (!over) return; if (!left.length || !(late > RAID.wave || (there === 0 && late > 2.2 && this.t > RAID.first)) || (at === M && there >= RAID.most + more - 1)) return;
    /* the captain last: with the last of the men, or once five are down */
    const men = left.filter((f) => !f.captain); if (A.length < this.men.length || this.crossed >= 2) men.sort((x, y) => !!y.row.great - !!x.row.great); /* (the one with the great axe is not of the first pair, and is of the second: last in the crew's row, he was met by nobody; Session 4078) */ const cap = left.find((f) => f.captain), room = RAID.most + more - there,
      /* where your crew fight beside you, the last few stay on their own planks for as long as their captain lives, and he comes over with the last of the rest or once half are down: he was the last of all, and there was nobody left to give up when he fell (Session 4123) */ keep = this.strong && !this.broken && A.some((f) => f.captain) ? RAID.stay + more : 0, n = Math.max(0, Math.min(room, 2 + more, men.length - keep)), go = men.slice(0, n); if (cap && (this.strong ? men.length - keep <= n || this.downs >= 5 + more : more ? !men.length || this.downs >= 5 + 4 * more : men.length <= n || this.downs >= 5) && room > 1) { if (go.length >= room) go.pop(); go.push(cap); } if (!go.length) return;
    /* they come over wide of one another and of you: the first of them where you are not, the last where they can */
    const busy = new Set(A.filter((f) => f.cross).map((f) => f.cross.z)), pz = at.deck.local(p.pos, _a).z, Z = over.filter((z) => ![...busy].some((b) => Math.abs(b - z) < 1.2)).sort((x, y) => Math.abs(y - pz) - Math.abs(x - pz)), took = []; for (const f of go) { const z = Z.find((v) => took.every((k) => Math.abs(k - v) > 2.6)) ?? Z.find((v) => took.every((k) => Math.abs(k - v) > 1.2)); if (z === undefined) break; took.push(z); crossTo(f, at, at === M ? this.side : -this.side, z); }
    this.sent++; this.sentAt = this.t; if (this.sent > 1 && !this.cap.silent) this.cry('seaship_roar', 'roar', 0.55);
  },
  /* the captain is down, or most of them: axes on the planks */
  give() {
    const b = this.q.b; if (this.phase === 'hook') { if (this.cutting) this.drop(); } this.set('yield'); this.gaveT = G.t; const none = !this.alive().length; this.note(none ? NOTE.none : NOTE.yield); if (!none) this.cry('seaship_horn', 'horn', 0.5);
    for (const f of this.alive()) { if (f.act) f.act = null; f.release(); f.ai = 'idle'; f.job = 'beaten'; f.bow = false; f.anim.hold(null); f.team = 'beaten'; f.farLock = 0; if (G.player.target === f) G.player.target = null; }
    if ((this.refused || this.cap.talks) && !none) Yield.turned();   /* (and now one of them asks you) */ void b;
  },
  /* one of them has been struck. While their hands are up that is the end of their giving up: the rest take up their axes, at once and for good, and nobody will ask you to yield either (his note
     of 28 Dec 2026: "if you kill anyone that has surrendered with their hands up, they should all turn on you again"; Session 4001). A blow you had begun, or a shot you had loosed, before their
     hands went up is not that; nor is one that nobody is hurt by, which never comes here */
  struck(f, from) {
    const p = G.player; if (!this.on || this.broken || this.phase !== 'yield' || from !== p) return; const since = G.t - this.gaveT, near = Shots.flying.filter((q) => q.att === p && q.p.distanceTo(f.pos) < 3.5).sort((a, b) => a.p.distanceToSquared(f.pos) - b.p.distanceToSquared(f.pos))[0];
    if (near ? near.t > since : !p.act || p.act.t > since) return; this.turn_();
  },
  turn_() {
    this.broken = true; Yield.unask(); this.set('lashed'); this.sentAt = 0; this.at = null; this.note(NOTE.broken); this.cry('seaship_roar', 'roar', 0.9); let k = 0;
    for (const o of this.alive()) { o.quit = false; o.iframe = false; o.knee = null; o.team = 'foe'; o.farLock = 90; o.hands = null; o.arm(); o.ai = 'fight'; o.job = o.on === this.hers ? 'post' : 'over'; o.cool = 0.5 + 0.35 * k++; feel(o, 'angry', 5); }
  },
  /* those aboard you go home as they came, to kneel on their own planks; and she is not cast off before they have */
  after(dt) { Yield.begging(dt); const s = G.sail, L = this.over(this.hers); if (L && L.length) for (const f of this.alive()) if (f.on === this.mine && !f.cross && !Yield.waits(f)) { const z = this.hers.deck.local(f.pos, _a).z, q = this.men.indexOf(f), free = L.filter((v) => !taken(f, this.hers, -this.side, v)), N = [...(free.length ? free : L)].sort((a, b) => Math.abs(a - z) - Math.abs(b - z)); crossTo(f, this.hers, -this.side, N[q % Math.min(3, N.length)]); } if (s.helm && s.set > 0 && this.t > 2 && !this.aboard) this.cast_(); },
  get aboard() { return this.t < 30 && this.alive().some((f) => f.on === this.mine); },
  cast_() { const b = this.q.b; if (G.player.deck === b.deck) return; this.unpair(b); say('raid_cut', this.bite(_b), 0.8); this.note(NOTE.off); for (const f of this.men) if (!f.dead && !f.gone && f.on === this.mine) { this.splash(f.pos); say('step_water', f.pos, 0.8); vanish(f); } this.leave('off'); },
  open_() {
    const b = this.q.b, id = 'chest:sea-raid:' + S.w.day, w = b.deck.world(CHEST[0], CHEST[1] + 0.4, CHEST[2], _a), d = { id, tier: 2, reach: 2 }, o = fillNow(d, false); this.opened = 0.01; setFlag('raided:' + S.w.day); say('chest', w, 1); G.emit('spill', id, { x: w.x, y: w.y, z: w.z, zone: 'sea', loot: o.loot, gold: o.gold, yaw: b.deck.yaw + CHEST[3], up: 0.4, wait: 0.35 }); G.emit('save');
  },
  /* her chest, at the foot of the mast, on her planks as they are */
  box(dt, b) { const g = this.chest.g; g.visible = this.on && this.d < 160; if (!g.visible) return; if (this.opened || flag('raided:' + S.w.day)) this.opened = Math.min(1, (this.opened || 0.01) + dt * 1.6); _m.makeRotationY(CHEST[3]).setPosition(CHEST[0], CHEST[1], CHEST[2]); g.matrix.multiplyMatrices(b.deck.m, _m); g.matrixWorldNeedsUpdate = true; this.chest.lid.rotation.x = 1.75 * smooth(0, 1, this.opened || 0); },

  ropes(dt) {
    const b = this.q && this.q.b, F = this.phase, r = this.rope, i = this.iron; for (const t of this.ties) t.m.visible = false; if (!b) { r.m.visible = i.visible = false; return; } const f = this.throwing, hand = f && !f.dead && !f.gone ? f.anim.hand(1, _b) : b.deck.world(-this.side * (b.H.half(0.08) - 0.1), b.H.side(0.08) + 0.1, 1.2, _b);
    if (F === 'fly') { const u = sat(this.t / RAID.fly); b.deck.world(this.from.x, this.from.y, this.from.z, _c); this.bite(_a); const l = _c.distanceTo(_a); _a.lerpVectors(_c, _a, u); _a.y += l * 0.1 * 4 * u * (1 - u); this.point(i, _c, _a); r.lay(hand, _a, 0.5 + 0.6 * (1 - u)); }
    else if (F === 'hook' || F === 'lashed' || F === 'yield' || (F === 'parley' && this.held)) { this.bite(_a); i.visible = true; i.position.copy(_a); i.rotation.set(0.25, G.sail.yaw + this.side * Math.PI / 2, 0, 'YXZ'); const l = _a.distanceTo(hand); b.deck.world(-this.side * b.H.half(0.05), b.H.side(0.05) + 0.12, 0.8, _c); const end = l < 7 ? _c : hand; r.lay(end, _a, F === 'hook' ? 0.12 + 0.05 * Math.sin(G.t * 5) : 0.1); if (F !== 'hook') this.ties.forEach((t, n) => { const z = n ? 4.4 : -8; G.sail.ship.deck.world(this.side * half(z / 14), railY(z / 14) - 0.05, z, _a); const lz = clamp(own(b.deck, _a).z, -11, 11); b.deck.world(-this.side * b.H.half(lz / b.H.L), b.H.side(lz / b.H.L), lz, _c); t.lay(_c, _a, 0.08); }); }
    else if (this.tail) { const t = this.tail; t.t += dt; if (t.t > 1.1) { this.tail = null; r.m.visible = false; i.visible = false; } else { this.bite(_a); if (t.on) { i.position.copy(_a); _a.lerp(hand, sat(t.t * 1.2)); } _a.y = lerp(_a.y, -0.6, sat(t.t * 1.6)); r.lay(hand, _a, 0.8); } }
    else { r.m.visible = false; i.visible = F === 'throw' && !!f; if (i.visible) { f.anim.hand(1, i.position); i.rotation.set(0.1, f.yaw, 0, 'YXZ'); } }
  },
  point(m, a, b) { m.visible = true; m.position.copy(b); m.rotation.set(-0.1, Math.atan2(a.x - b.x, a.z - b.z), 0, 'YXZ'); },

  /* ---------------- what is played (game/war.js) ---------------- */
  /* low while she is far, whole when she is on you, and lifted from the iron on. `null`: nothing of it */
  music() { if (!this.on || this.phase === 'yield' || this.phase === 'away' || G.player.dead) return null; const far = this.phase === 'parley' || (this.phase === 'hunt' && (!(this.d < 190) || !!this.hush /* (kept low while somebody calls over the water: world/crewfight.js) */)), up = this.phase === 'hook' || this.phase === 'lashed'; return { far, up }; },
};
const CHEST = [0.0, 0.8, 0.7, Math.PI], _m = new THREE.Matrix4();
const flat = (l) => [l.x, l.z];
G.raid = Raid;
/* an arrow does not take the wheel out of your hands: the blow is felt, and she is still yours to steer */
G.on('playerHurt', () => { const p = G.player, s = G.sail; if (Raid.on && s && s.helm && p.riding && p.mode === 'hurt' && !p.dead) p.mode = 'ride'; });
