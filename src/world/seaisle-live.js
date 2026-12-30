/* global THREE */
// The island that breathes, as something that goes on (Session 3854; world/seaisle.js has its shape and its day's place, world/seaisle-look.js how it is drawn).
//   It is one floor that goes somewhere (world/deck.js): whoever is on it is carried, and nothing that stands, runs, jumps or falls has to know.
//   It has four states, and is in the last for the rest of its day:
//     up      it breathes. A few minutes after the first foot is set on it, it has had enough of the air
//     warn    the last breath is drawn and not let go. Everything on it that can leave, leaves; what can shut, shuts; the pool goes; the water comes up the shallow side
//     going   the low end sinks, and so the high end rises, streaming; and then it all goes, the high end last
//     gone    nothing there but foam, and birds with nowhere to sit
//   What is gathered here is carried in the hand (`hand`) and is not anybody's until its owner is off: on a deck, or on ground that is not this, or well out on the water
//   before it goes. If it goes with them on it, or too near, the sea has what was in the hand, and nothing else. Nobody is ever hurt by it.
//   It does not know that you are there. Nothing here asks what the player is doing but whether they are standing on it.
import { G, say } from '../game/ctx.js';
import { S, give } from '../game/state.js';
import { KIT } from '../core/audio.js';
import { isleSounds } from '../core/islesounds.js';
import { addSpot } from '../game/play.js';
import { perch } from '../render/perched.js';
import { clamp, damp, lerp, rng, smooth } from '../core/util.js';
import { Zones } from './collide.js';
import { Deck } from './deck.js';
import { REGIONS } from './regions.js';
import { BED, THINGS } from './seachart.js';
import { Swell } from './swell.js';
import { BRIM, BROW, CLEFT, LABEL, PLANTS, POOL, SHELF, SURF, calmAt, heads, heightAt, on, outside, placeOf, shape, trees } from './seaisle.js';
import { BERTH, Landing, mooring } from './seaisle-landing.js';
import { Gangway } from './gangway.js';
import { LEFT, lipAt } from './seaisle-grown.js';
import { Look } from './seaisle-look.js';

isleSounds(KIT.def, KIT);
const V3 = THREE.Vector3, _v = new V3(), _w = new V3(), Q = THINGS.back, NONE = 1e7;
/* seconds. `breath`: one, in and out; `stay`: from the first foot on it to the first sign; `warn`: how long the signs last before it moves.
   Metres: `rise`, half of what a breath lifts it. `keep`: how far out on the water one must have got before it goes; `leap`: how far a leap must clear its side, once it is going, and `clear` its high end */
export const ISLE = { breath: 17, rise: 0.27, stay: [150, 215], warn: 9, keep: 42, leap: 14, clear: 1.5, shut: 40 };
/* how it goes: seconds from its first move, how deep its middle is, how far over it leans (its low end down), how far it has gone on its way */
export const GOING = [[0, 0, 0, 0], [3, -0.1, 0.012, 0], [6, -1.1, 0.034, 0], [10, -4.0, 0.05, 0], [14, -8.2, 0.058, 0], [18, -12, 0.066, 0], [22, -15.6, 0.074, 2], [26, -21.8, 0.082, 9], [30, -29.5, 0.09, 26], [36, -42, 0.095, 62], [46, -70, 0.095, 130]];
const ease = (g) => { let i = 1; while (i < GOING.length - 1 && GOING[i][0] < g) i++; const p0 = GOING[Math.max(0, i - 2)], a = GOING[i - 1], b = GOING[i], p3 = GOING[Math.min(GOING.length - 1, i + 1)], h = b[0] - a[0], t = clamp((g - a[0]) / h, 0, 1), t2 = t * t, t3 = t2 * t; return [1, 2, 3].map((k) => { const m0 = (b[k] - p0[k]) / (b[0] - p0[0]) * h, m1 = (p3[k] - a[k]) / (p3[0] - a[0]) * h; return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * m1; }); };
/* where in a breath it is: 0 let go, 1 drawn in; it is drawn in slowly, held, let go, and rests */
const lung = (f) => (f < 0.36 ? smooth(0, 0.36, f) : f < 0.48 ? 1 : f < 0.74 ? 1 - smooth(0.48, 0.74, f) : 0);

export const Island = {
  made: false, pinned: false, drawn: false, day: 0, state: 'gone', t: 0 /* in this state */, clock: 0, landed: false, phase: 0, lung: 0, y: 0, pitch: 0, roll: 0, slid: 0, yaw: 0, hand: [], told: false, wet: 0, swam: 0, near: 1e9, pool: 0, spots: [], flock: null, deck: null, lost: null, calls: {}, lee: null,
  /* once, as the sea is made */
  build(root) {
    if (this.made) return; this.made = true; shape(); const d = this.deck = new Deck('sea:isle', 'sea', { out: outside, reach: 330, low: 0 }); const floor = d.body.ground = (x, z) => heightAt(x, z) + lipAt(x, z);
    const was = d.body.blocked.bind(d.body); d.body.blocked = (x, y, z, r) => floor(x, z) + (y < 0 && on(SURF, x, z, 0) > 0.3 ? BRIM.more : 0) > y + 0.2 || was(x, y, z, r);   /* (what stops a ship, and the eye; a body walks up it) */
    this.trees = trees(); for (const t of this.trees) d.body.circle(t.x, t.z, t.great ? 0.66 : 0.24, t.y - 1, t.y + t.h * 0.6); for (const [x, z, r, h] of LEFT) { const y = heightAt(x, z); d.body.circle(x, z, r, y - 1, y + h); }
    this.heads = heads(); for (const [x, z, r, h] of this.heads) { d.body.circle(x, z, r * 0.96, -3, h - 0.1); d.body.floor(x, z, r * 0.62, r * 0.62, 0, h * 0.94); } Gangway.add('isle', mooring(this));   /* (Session 3918) */
    this.look = Look; this.root = root; this.spots = PLANTS.map((p) => addSpot({ id: 'sea:isle:' + p.i, zone: 'sea', x: 0, y: 0, z: 0, r: 1.7, label: LABEL[p.kind], when: () => this.pinned && !this.taken[p.i] && (this.state === 'up' || this.state === 'warn'), act: () => this.pick(p) })); this.taken = [];
    this.sits = []; { const R = rng('sea:isle:gulls'); for (let i = 0; i < 400 && this.sits.length < 26; i++) { const x = R.range(-50, 40), z = R.range(-196, 190), y = heightAt(x, z); if (y < 0.9 || (y > 3 && z > -165 && R() < 0.8) || PLANTS.some((p) => Math.hypot(p.x - x, p.z - z) < 9)) continue; this.sits.push([x, y, z, R.range(0, 6.28)]); } }
    const step = G.surfaceAt; G.surfaceAt = (x, z) => { if (!this.pinned || G.zone !== 'sea' || G.player.deck !== this.deck) return step(x, z); const l = this.deck.local(G.player.pos, _w); return this.look.turf(l.x, l.z) > 0.4 ? 'step_grass' : 'step_dirt'; };
    this.lee = Swell.lees.find((q) => q.at === Q) || null; this.place(S.w.day || 1);
  },
  open(x, z) { for (let i = 0; i < 9; i++) { const a = i * 0.785, r = i === 8 ? 0 : 430; if (G.Seas.rough(x + Math.cos(a) * r, z + Math.sin(a) * r) > BED + 1.5) return false; } return true; },
  /* today's: where it lies, whole and with everything on it; or, if it has gone down today, not at all */
  place(day) {
    this.day = day; const w = placeOf(day, S.w.seed, this.open) || { x: NONE, z: NONE, yaw: 0 }, gone = S.w.taken['sea:isle'] === day; Q.x = w.x; Q.z = w.z; Q.yaw = w.yaw; this.yaw = w.yaw; this.at = { x: w.x, z: w.z }; const R = rng(`sea:isle:stay:${S.w.seed || 0}:${day}`);
    this.state = 'up'; this.t = 0; this.landed = false; this.clock = R.range(...ISLE.stay); this.phase = R(); this.y = this.pitch = this.roll = this.slid = this.pool = 0; this.taken = []; this.hand = []; this.told = false; this.lost = null; this.calls = {}; this.wet = this.swam = 0; if (gone || w.x === NONE) this.go('gone', true); this.birds(); this.settle(); return [w.x, w.z];
  },
  birds() {
    Landing.flock(this); Landing.fresh = true; const [X, Z] = this.o, c = Math.cos(this.yaw), s = Math.sin(this.yaw); if (this.state !== 'up' || !this.pinned) { return; }
    this.flock = perch({ region: 'sea', id: 'sea:isle', kind: 'gull', at: this.sits.map(([x, y, z, a]) => [X + x * c + z * s, y, Z - x * s + z * c, a + this.yaw]), near: 11, r: 34, up: 17, far: 800, out: [16, 26], when: () => this.pinned });
  },
  /* where it stands in the loaded numbers */
  get o() { const o = REGIONS.sea ? REGIONS.sea.origin : [0, 0]; return [this.at.x - o[0], this.at.z - o[1]]; },
  put(jump) { const [X, Z] = this.o, s = this.slid; this.deck.set(X - Math.sin(this.yaw) * s, this.y, Z - Math.cos(this.yaw) * s, this.yaw, this.pitch, this.roll, jump); },
  settle() { if (this.made) this.put(true); },
  /* the sea's numbers begin at its middle, or they do not (game/crossing.js) */
  pin(on, now) { if (!this.made || (on === this.pinned && !now)) return; this.pinned = on; if (on) { this.ready(); this.put(true); this.birds(); } else { this.hand = []; this.quiet(); } },
  ready() { if (!this.drawn) { this.drawn = true; Look.build(this.root, this.trees); } },
  quiet() { if (G.sound && G.sound.hold) { G.sound.hold('isle_breath', 0, 0); G.sound.hold('isle_rush', 0, 0); } },
  go(state, at) { this.state = state; this.t = 0; if (state === 'warn') { S.w.taken['sea:isle'] = this.day; } if (state === 'gone') { if (at) this.t = 1e6; this.deck.lift(); } },
  once(k) { if (this.calls[k]) return false; this.calls[k] = true; return true; },

  /* ---------------- each step, before any body moves ---------------- */
  update(dt) {
    if (!this.made) return; const sea = G.zone === 'sea', p = G.player, o = REGIONS.sea.origin, s = G.sail, d = this.deck, dx = this.at.x - o[0], dz = this.at.z - o[1], e = G.camera.position; this.near = sea ? Math.min(Math.hypot(e.x - dx, e.z - dz), Math.hypot(s.x - dx, s.z - dz)) : 1e9;
    if (this.day !== (S.w.day || 1) && this.near > 1700) this.place(S.w.day || 1);   /* and a new one tomorrow, where nobody was looking */
    if (this.near < 3000) this.ready(); this.t += dt; const show = this.drawn && sea && this.near < 5200 && !(this.state === 'gone' && this.t > 90); Look.show(show); if (!show) { if (d.on) d.lift(); this.heard = false; return; }
    if (this.state !== 'gone' && (this.near < 900) !== d.on) { if (d.on) d.lift(); else { this.put(true); d.lay(); } }
    this.move(dt); this.put(false); if (d.on) d.step(dt);
    if (this.pinned) { this.places(); this.carry(dt); this.sea(dt); this.ship(dt); this.sounds(dt, p); }
    Look.draw(dt, this);
  },
  move(dt) {
    const st = this.state; if (st === 'up') {
      this.phase = (this.phase + dt / ISLE.breath) % 1; this.lung = lung(this.phase); this.y = damp(this.y, ISLE.rise * (this.lung * 2 - 1), 3, dt); this.pitch = damp(this.pitch, 0.0011 * (this.lung * 2 - 1), 2, dt); this.roll = 0.0008 * Math.sin(G.t * 0.21); this.pool = damp(this.pool, 0.05 * (1 - this.lung), 1.5, dt);
      const p = G.player; if (!this.landed && this.pinned && p.deck === this.deck && p.grounded) this.landed = true; if (this.landed && (this.clock -= dt) <= 0 && (this.phase < 0.08 || this.clock < -ISLE.breath)) this.go('warn');   /* (on a breath's beginning: it is the next one that is kept) */
    } else if (st === 'warn') {
      this.lung = smooth(0, 5, this.t) * 1.5; const k = smooth(0, 6.5, this.t), sh = smooth(6.6, 7, this.t) * smooth(8.6, 7.6, this.t); this.y = damp(this.y, 0.5 * k, 2, dt) + 0.012 * sh * Math.sin(this.t * 41); this.roll = damp(this.roll, 0.013 * smooth(4, 9, this.t), 1.5, dt); this.pitch = damp(this.pitch, 0.004 * smooth(5, 9, this.t), 1.5, dt); this.pool = damp(this.pool, 0.75 * smooth(3, 8, this.t), 1.5, dt);
      if (this.t > 1.5 && this.flock && this.once('birds')) { this.flock.birds.forEach((b, i) => { b.mode = 'up'; b.wait = (i % 9) * 0.13 + Math.random() * 0.4; b.t = 0; b.stay = 95; b.cry = i % 4 === 0; }); }
      if (this.t >= ISLE.warn) { this.from = [this.y, this.pitch, this.roll]; this.go('going'); }
    } else if (st === 'going') {
      const g = this.t, [y, a, on] = ease(g), k = smooth(5, 0, g); this.y = y + this.from[0] * k; this.pitch = a + this.from[1] * k; this.roll = lerp(this.roll, 0.013 * smooth(9, 0, g) + 0.02 * smooth(6, 16, g), 1 - Math.exp(-dt * 2)); this.slid = on; this.pool = 0.8; this.lung = 1.5; this.phase = 0;
      if (g > ISLE.shut) this.go('gone');
    } else { this.y = -60; this.slid = 90; }
    /* it stills the sea about it, and when it is gone the sea has its own way again */
    const L = this.lee; if (L) { const k = st === 'gone' ? smooth(30, 5, this.t) : st === 'going' ? lerp(1, 0.75, smooth(20, 40, this.t)) : 1, f = st === 'gone' && this.t > 1e5 ? 0 : k; L.wind = 0.8 * f; L.lee = 0.93 * f; }
    if (st === 'gone' && this.t > 60 && this.t < 1e5) { Q.x = Q.z = NONE; }
  },
  /* where each thing one may take is by now */
  places() { for (const p of PLANTS) { const s = this.spots[p.i], w = this.deck.world(p.x, p.y, p.z, _w); s.x = w.x; s.y = w.y; s.z = w.z; } if (this.flock && this.state === 'up') for (let i = 0; i < this.sits.length; i++) { const b = this.flock.birds[i], a = this.sits[i], w = this.deck.world(a[0], a[1], a[2], _w); b.hy = w.y; if (b.mode === 'sit') b.y = w.y; } },

  /* ---------------- what is gathered ---------------- */
  pick(p) { this.taken[p.i] = true; this.hand.push(p.kind); say('isle_pick', G.player.pos, 0.8); Look.pull(p, this); if (!this.told) { this.told = true; G.emit('note', 'Not yours until it is off this ground.'); } },
  keep() { const n = {}; for (const k of this.hand) n[k] = (n[k] || 0) + 1; this.hand = []; for (const k in n) give(k, n[k]); G.emit('save'); },
  lose() { this.lost = { t: 0, kinds: this.hand.slice(), x: G.player.pos.x, z: G.player.pos.z }; this.hand = []; Look.strew(this.lost); say('step_water', G.player.pos, 1); },
  carry(dt) {
    const p = G.player, d = this.deck, l = d.local(p.pos, _v), out = outside(l.x, l.z), s = G.sail.ship.deck, wet = p.wet > 0.4, st = this.state, going = st === 'going' || (st === 'gone' && this.t < 12); this.out = out;
    if (going && !p.grounded && out < 60) p.softFall = true;   /* off a height that was not there a minute ago: it costs nothing */
    this.wet = wet ? this.wet + dt : 0; if (wet && this.dry) this.leapt = out > (l.z < BROW + 14 ? ISLE.clear : ISLE.leap); this.dry = !wet && (p.gliding || !p.grounded || this.dry); if (!wet) this.dry = true;
    if (!this.hand.length) return; if (p.dead) { this.hand = []; return; }
    if (p.deck === s && (p.grounded || p.mode === 'ride')) return this.keep(); if (p.grounded && !wet && p.deck !== d && out > 6) return this.keep(); if (!wet && out > 130) return this.keep();
    if (wet && out > ISLE.keep) return this.keep(); if (wet && going) { if (this.leapt) return this.keep(); if (this.wet > 0.5) this.lose(); }
  },
  /* the water's own way as it goes: in to it from all round while it sinks, and when it has shut over, out again and toward the ship */
  sea(dt) {
    const p = G.player, st = this.state, g = this.t; if (p.wet < 0.4 || p.mode === 'mantle' || p.dead) return; let vx = 0, vz = 0; const l = this.deck.local(p.pos, _v), c = Math.cos(this.yaw), n = Math.sin(this.yaw);
    if (st === 'going' && g < 30 && this.out > -2 && this.out < 60) { const k = 3.1 * smooth(1, 5, g) * smooth(30, 24, g) * smooth(60, 30, this.out) * (l.z < BROW + 30 ? smooth(24, 28, g) * 0.4 : 1), a = outside(l.x + 1, l.z) - outside(l.x - 1, l.z), b = outside(l.x, l.z + 1) - outside(l.x, l.z - 1), q = Math.hypot(a, b) || 1; vx -= (a / q * c + b / q * n) * k; vz -= (-a / q * n + b / q * c) * k; }
    if ((st === 'going' && g > 24) || (st === 'gone' && g < 75)) { const s = G.sail, dx = s.x - p.pos.x, dz = s.z - p.pos.z, r = Math.hypot(dx, dz), k = 2.6 * smooth(8, 26, r) * (st === 'going' ? smooth(24, 32, g) : smooth(75, 55, g)); if (r < 420) { vx += dx / r * k; vz += dz / r * k; } }
    p.pos.x += vx * dt; p.pos.z += vz * dt;
  },
  /* your ship, if she lies against it: put off by it as it goes, and never carried under. Off the brim, which comes up under her at the high end, she goes the way that is open (Session 3918) */
  ship(dt) {
    const s = G.sail; if (this.state !== 'going' && this.state !== 'warn') return; const l = this.deck.local(_v.set(s.x, 0, s.z), _w), out = outside(l.x, l.z); if (out > 62) return; if ((this.feel = (this.feel || 0) - dt) <= 0) { this.feel = 0.1; this.hit = s.touch(s.x, s.z, s.yaw); } const h = this.hit, k = this.state === 'going' ? smooth(0, 6, this.t) : 0.3; if (!h) return;
    const c = Math.cos(this.yaw), n = Math.sin(this.yaw), e = l.x < 0 ? -1 : 1, v = 1.5 * k; const by = Math.abs(l.z - SHELF.z) < 24 && l.x > 0, ux = by ? e * c : h.x, uz = by ? -e * n : h.z, w = by ? v : v * 1.8; s.x += ux * w * dt; s.z += uz * w * dt; s.nx = ux; s.nz = uz; if (G.t - (this.bump || -9) > 2.4 && k > 0.3) { this.bump = G.t; say('ship_ground', _v.set(s.x, 0, s.z), 0.5); }
  },

  /* ---------------- what is heard ---------------- */
  sounds(dt, p) {
    const st = this.state, out = this.out ?? 1e3, hold = G.sound && G.sound.hold ? (n, k, t) => G.sound.hold(n, k, t) : () => {}, l = this.deck.local(p.pos, _v), on = smooth(150, 0, Math.max(0, this.out ?? 1e3)), cl = this.deck.world(CLEFT.x, heightAt(CLEFT.x, CLEFT.z), CLEFT.z, _w), far = Math.hypot(cl.x - p.pos.x, cl.z - p.pos.z), t = this.t;
    hold('isle_breath', st === 'up' ? on * (0.3 + 0.7 * this.lung) : st === 'warn' ? on * smooth(5.5, 3.5, t) : 0, clamp(this.lung, 0, 1));
    if (st === 'up') { const f = this.phase; if (f > 0.5 && f < 0.6 && this.blew !== true) { this.blew = true; say('isle_blow', null, lerp(0.95, 0.12, smooth(20, 420, far))); } else if (f < 0.4) this.blew = false; }
    if (st === 'warn') { if (this.once('draw')) say('isle_draw', null, 0.2 + 0.8 * on); if (t > 3.2 && this.once('drain')) { this.deck.world(POOL.x, POOL.y, POOL.z, _w); say('isle_drain', Math.hypot(_w.x - p.pos.x, _w.z - p.pos.z) < 80 ? _w.clone() : null, Math.hypot(_w.x - p.pos.x, _w.z - p.pos.z) < 80 ? 1 : 0.25); } if (t > 6.6 && this.once('go')) say('isle_go', null, 0.25 + 0.75 * on); }
    if (st === 'going') { if (t > 7 && this.once('go2')) say('isle_go', null, 0.2 + 0.6 * on); if (t > 22 && this.once('shut')) say('isle_shut', null, lerp(1, 0.3, smooth(60, 500, Math.hypot(l.x, l.z + 150)))); }
    /* trees that creak as they lean */
    if ((st === 'warn' && t > 4) || (st === 'going' && t < 12)) if ((this.creak = (this.creak || 0) - dt) <= 0) { this.creak = 0.5 + Math.random() * 0.8; let b = null, m = 45; for (const q of this.trees) { const r = Math.hypot(q.x - l.x, q.z - l.z) * (0.6 + Math.random() * 0.8); if (r < m) { m = r; b = q; } } if (b) { const w = this.deck.world(b.x, b.y + 1.5, b.z, _w); say('ship_creak', w.clone(), 0.7); } }
    /* and the sea on its rocks, before one is on them: what a helmsman hears in the dark */
    const surf = st === 'up' || st === 'warn' ? smooth(85, 8, Math.max(0, out - BRIM.wide * 0.6)) * smooth(-50, -5, out) * (1 - 0.85 * calmAt(l.x, l.z)) * (0.62 + 0.3 * Math.sin(G.t * 0.62 + l.z * 0.04)) : 0;
    const f = this.front === undefined ? 1e3 : Math.abs(l.z - this.front); hold('isle_rush', st === 'going' ? smooth(1, 5, t) * smooth(38, 28, t) * lerp(0.35, 1, smooth(90, 8, f)) : st === 'gone' ? 0.5 * smooth(16, 0, t) : surf, st === 'going' ? smooth(3, 20, t) : st === 'gone' ? 0.3 : 0.55);
  },
  /* how far along it the water has come, on its middle line: for the sound of it, the foam and the check */
  get front() { if (this.frontAt !== this.t) { this.frontAt = this.t; this.line = this.reach(); } return this.line; },
  reach() { if (this.state !== 'going') return undefined; for (let z = BROW; z < 214; z += 4) { const y = this.y + heightAt(0, z) * Math.cos(this.pitch) - z * Math.sin(this.pitch); if (y < 0) return z === BROW ? BROW : z; } return 214; },
  /* the shelf where a ship can lie, in the loaded numbers: for a link */
  berth() { return BERTH.slice(0, 2); },
  get moored() { return !!Gangway.tied && Gangway.tied.id === 'isle'; }, get berthAbout() { return !!Gangway.tied && Gangway.tied.p.about; },
};
G.isle = Island;
