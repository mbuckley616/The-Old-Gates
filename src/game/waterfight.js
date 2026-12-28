/* global THREE */
/* Fighting in the water (Session 3920), swimming on top of it and diving under it. Michael, 28 Dec 2026: "You cannot attack at all while swimming underwater, I think we
   should change that", and of the drowned, "you have no way of retaliating against them".

   WHAT A BLOW IN WATER IS. A swing dies in water and a thrust does not, so whatever is in the hand is thrust. It is slow, it does less than the same weapon does ashore
   (`PART`: a point least worse off, a weight most), and it goes where you look, up and down too, or at what is locked.
     the attack button    a thrust, by the weapon's own reach; pressed again, a cut back across, left to right, quicker to begin, and then a longer wait (Session 3945: a chain of two)
     held, or the heavy   a long lunge: drawn back for most of a second, and the body goes in after the point
     the dodge button     a hard kick away, to where you ask or straight back. There is no rolling through a blow: it takes you out of reach, and out of a hold
   Each costs stamina on the water and breath under it. A blow that lands sets both of you back.
   On the water you tread it, and strike at what is before you or just under you; the guard is as it was. Under it there is none.
   A STAFF AND A WAND cast under water: half as fast and `far` metres at most, the light wrapped in bubbles, and it does not pass through the top. With no magicka left the
   staff itself is thrust. On the water they cast as they always did. A BOW does not shoot down there: the string is slack in the water and the arrow noses out of it, stops
   and floats off, and is not used up; a tap is a stab with an arrow in the fist. Flask and spell are as they are ashore.
   On the water this is the ordinary game's; under it, it is wherever game/diving.js lets you dive. Nothing is saved. `G.waterfight` is null-safe: a start does not wait for this
   file (game/late-all.js), and whoever asks does so with a guard. How it looks is actors/waterblow-pose.js. All numbers are first guesses */
import { G, say } from './ctx.js';
import { Input } from '../core/input.js';
import { Zones } from '../world/collide.js';
import { waterAt } from '../world/land.js';
import { heldItem } from '../actors/rig.js';
import { Under } from '../fx/underwater.js';
import { MOVES, HELD } from './moves.js';
import { strike } from './combat.js';
import { blowTrunk, blowHand } from '../actors/waterblow-pose.js';
import { Shots } from './shots.js';
import { Diving, DIVE } from './diving.js';
import { clamp, damp, lerp, sat, angDelta } from '../core/util.js';

const V3 = THREE.Vector3;
/* `hit`: the seconds in which the point goes out. `stam` on the water, `breath` (seconds of it) under it. `lunge`: when, and how fast below and on top. `back`: how fast a blow that lands sets you back */
export const WATER = {
  quick: { dur: 0.86, hit: [0.38, 0.54], stam: 11, breath: 1, stop: 0.06, back: 0.9, next: 0.5 },
  second: { dur: 1.14, hit: [0.28, 0.46], arc: [-0.85, 0.75], stam: 11, breath: 1, stop: 0.06, back: 0.9, next: 0.84, dmg: 1.08 },   /* the cut back: `arc`, from where to where of the line it is aimed along, in radians to the right */
  long: { dur: 1.5, hit: [0.7, 1.02], stam: 22, breath: 2.4, stop: 0.1, back: 1.4, next: 1.2, lunge: [0.56, 0.96, 6.4, 4.4] },
  cast: { dur: 0.84, loose: 0.36, next: 0.6 }, gather: { dur: 1.3, hold: 0.62, fill: 0.7, loose: 0.76, next: 1.1 },
  limp: { dur: 1.7, hold: 0.55, loose: 0.7, next: 1.5 },
  burst: { dur: 0.66, push: 0.24, speed: 7, top: 6, breath: 1.6, stam: 14, rest: 0.95 },
  told: 0.24, link: 0.25 /* seconds after a thrust is done in which a press is still the second */, reach: 0.85, fat: 0.24, seek: 2.4, cone: 0.72, up: 0.4, down: -1.15,
  shot: { slow: 0.5, far: 14, deep: 1 },
};
/* how much of what it does ashore a weapon's blow does in the water (a thrust is one blow, and slower to come again: all told a bit under half of what the hand does ashore), and how much longer it takes over it; `near`: how close a lunge brings you */
export const PART = { steel: [1.1, 1], dagger: [1.35, 0.8], axe: [0.82, 1.12], mace: [0.85, 1.15], great: [0.8, 1.28], bow: [0.6, 0.85], staff: [0.6, 1.05], wand: [0.45, 0.85] };
const _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _e = new V3(), _q = new V3(), rnd = (r) => (Math.random() - 0.5) * 2 * r;
const topAt = (q) => (G.diving ? G.diving.top(q) : waterAt(q.x, q.z, q.y));
const bubbles = (q, n, r = 0.1, vx = 0, vy = 0, vz = 0) => { if (Under.built && !G.noDraw) for (let i = 0; i < n; i++) Under.bubble(q.x + rnd(r), q.y + rnd(r), q.z + rnd(r), 0.01 + Math.random() ** 2 * 0.04, vx + rnd(0.7), vy + rnd(0.5), vz + rnd(0.7)); };

const loosed = [];   /* arrows that did not fly */
export const WaterFight = {
  WATER, PART, act: null, first: -9, rest: 0, dir: new V3(0, 0, -1), view: { k: 0, u: 0, back: 0, dir: new V3(0, 0, -1), kind: '', two: false, t: 0, fired: false, def: null, under: false, trunk: blowTrunk, place: blowHand }, arrow: null,

  /* ---- what is asked of it from elsewhere */
  bursting(p) { return p === G.player && !!this.act && this.act.kind === 'burst' && this.act.t < 0.52; },
  /* can one be seen by the other, as far as the water goes: from under it only what is in it, and from over it nothing deep. (Walls and ground are actors/sightline.js's) */
  sees(p, f) { if (!G.diving || !f.pos) return true; const t = topAt(p.pos); if (p.mode === 'dive') return f.pos.y < t - 0.3; const lid = f.pos.y + f.height; return lid > t - (p.wet > 1.2 ? 2.6 : 1.1) || Zones[p.zone].groundAt(f.pos.x, f.pos.z, f.pos.y + 0.6) > t - 1.5; },
  wetOne(f) { return f.pos.y < topAt(f.pos) - 0.3; },
  /* a blow that lands on one who is under the water: it costs breath, and they stay under it */
  struck(p, kx, kz, def) { const k = def && def.big ? 2.6 : 1.5; p.vel.x += kx * k; p.vel.z += kz * k; if (this.act && !(this.act.kind === 'long' && this.act.t > 0.5)) this.end(p); p.flash = 1; G.diving.breath = Math.max(0, G.diving.breath - 1); this.jolt(p); },
  jolt(p) { p.anim.head(_a); bubbles(_a, 12, 0.12, 0, 0.5, 0); p.armed = true; p.combatT = G.t; },

  /* ---- a step of it. `below`: under the water. True while the hands are taken up with it, and the land's own answer to the same buttons is not wanted */
  asked(p, dt, ctl, mv, has, below) {
    this.rest -= dt; let a = this.act; if (a && a.below !== below) { this.end(p); a = null; }
    if (ctl && (!a || (a.def.next && a.t > a.def.next))) { if (this.begin(p, mv, has, below)) a = this.act; }
    if (!a) return false; this.step(p, a, dt, ctl, mv, has); if (!below && p.block) p.block = false; return true;
  },
  /* asked every step of the player's, whatever they are at: what has ended is put away */
  tick(p, dt, afloat) {
    const below = p.mode === 'dive', a = this.act; if (a && (p.dead || p.rapt || !(below || (afloat && p.mode === 'move')))) this.end(p);
    if (below && p.armed && !p.keepOut && !p.inCombat() && !p.target && !a) p.armed = false; this.drift(dt);
  },
  end() { if (this.act && this.act.kind === 'quick') this.first = G.t; this.act = null; if (this.arrow) { this.arrow.parent?.remove(this.arrow); this.arrow = null; } },
  start(p, kind, below, o) {
    const def = WATER[kind], pace = PART[p.weapon ? p.hand.name : 'steel']?.[1] || 1; this.end(p);
    const a = this.act = { kind, def, below, t: 0, rate: 1 / (kind === 'burst' || kind === 'drink' || kind === 'word' ? 1 : pace), hit: new Set(), n: ++p.swingN, charge: 1, held: 0, fired: false, aim: null, dir: this.dir, water: true, ...o };
    p.armed = true; p.combatT = G.t; p.act = null; a.aim = this.mark(p, below, kind === 'long' ? 1.6 : 0); this.point(p, a, 1); return a;
  },
  pay(p, d, below) {
    if (below) { G.diving.breath = Math.max(0, G.diving.breath - d.breath); return true; }
    if (p.stam < 4) { G.emit('nostam'); return false; } p.spend(d.stam); return true;
  },
  begin(p, mv, has, below) {
    const I = Input, h = p.hand, shoots = p.shoots, was = this.act;
    if (this.rest <= 0 && I.buffered('dodge', 0.2)) { if (!this.pay(p, WATER.burst, below)) return false; this.rest = WATER.burst.rest; const a = this.start(p, 'burst', below); this.away(p, mv, has, below, a); return true; }
    if (!below && shoots) return false;   /* (on the water a bow, a staff and a wand shoot as they do ashore) */
    const long = I.buffered('heavy', 0.2); if (long || I.buffered('attack', was ? 0.35 : 0.2)) return this.blow(p, below, long);
    if (!below) return false;
    if (I.pressed('flask')) return this.drink(p); if (I.pressed('spell')) return this.word(p); return false;
  },
  blow(p, below, long) {
    if (below && p.magic) { const d = MOVES[long ? p.hand.held : p.hand.quick]; if (p.mp >= p.castCost(d) && p.casts) { this.start(p, long ? 'gather' : 'cast', below, { move: d }); if (long) say('gather', p.pos, 0.6); return true; } G.emit('nomp'); }
    else if (below && p.shoots && long) { const a = this.start(p, 'limp', below); this.string(p); say('bow_draw', p.pos, 0.4); return !!a; }
    const kind = long ? 'long' : (this.act ? this.act.kind === 'quick' : G.t - this.first < WATER.link) ? 'second' : 'quick'; if (!this.pay(p, WATER[kind], below)) return false; this.start(p, kind, below);
    if (below && p.shoots && !p.magic) this.fist(p); return true;
  },
  /* the flask and the spell, as ashore (actors/player.js, `drink` and `cast`) */
  drink(p) { if (p.flasks <= 0 || p.hp >= p.hpMax) { say('deny'); G.emit('note', p.flasks <= 0 ? 'The flask is empty.' : null); return false; } p.flasks--; p.flaskHeal = (p.drinkBase || p.hpMax) * 0.5; this.start(p, 'drink', true, { def: { dur: 1.2, next: 1.05 } }); say('potion', p.pos); G.fx?.heal(p); G.emit('drank', p); return true; },
  word(p) { const sp = p.spell; if (!sp) return false; if (p.mp < sp.cost) { say('deny'); G.emit('note', 'Not enough magicka.'); return false; } p.mp -= sp.cost; p.mpT = G.t; this.start(p, 'word', true, { def: { dur: MOVES.cast.dur || 0.8, fire: MOVES.cast.fire || 0.3 } }); say('spell_cast', p.pos); return true; },

  /* ---- where it goes */
  chest(p, below, out) { return out.set(p.pos.x, p.pos.y + (below ? DIVE.mid + 0.12 : 1.36), p.pos.z); },
  reach(p) { const it = p.anim.item, len = !it ? 0 : p.shoots && !p.magic ? 0.4 : it.userData.len || 0.8; return WATER.reach + Math.min(len, 1.7); },
  look(p, below, out) { if (!below) { const t = clamp(-G.cam.pitch, WATER.down, WATER.up), c = Math.cos(t); return out.set(p.fx * c, Math.sin(t), p.fz * c); } const cp = -G.cam.pitch, c = Math.cos(cp); return out.set(-Math.sin(G.cam.yaw) * c, Math.sin(cp), -Math.cos(G.cam.yaw) * c); },
  /* what it is meant for: the one locked, or the nearest to the line you look along that it could come at */
  mark(p, below, more) {
    const t = p.target; if (t && !t.dead) return t; const r = this.reach(p) + WATER.seek + more; let best = null, bd = 1e9; this.chest(p, below, _a); this.look(p, below, _b); if (!below) _b.y = 0;
    for (const f of G.foes) { if (f.dead || f.gone || f.zone !== p.zone || !this.sees(p, f)) continue; f.centre(_c).sub(_a); if (!below) _c.y = 0; const d = _c.length(); if (d > r + f.radius) continue; const an = d > 0.4 ? Math.acos(clamp(_c.dot(_b) / (d * (_b.length() || 1)), -1, 1)) : 0; if (an > (below ? WATER.cone : 1.05)) continue; if (d * (1 + an) < bd) { bd = d * (1 + an); best = f; } }
    return best;
  },
  /* the line of it, brought round to the mark until the point goes out. `k`: how much of the way */
  point(p, a, k) {
    const m = a.aim && !a.aim.dead && !a.aim.gone && a.aim.zone === p.zone ? a.aim : null; this.chest(p, a.below, _a);
    if (m) { m.centre(_b); if (!a.below) _b.y = clamp(_a.y, m.pos.y + 0.2, m.pos.y + m.height - 0.18); /* (on the water, at what of it is out of the water) */ _b.sub(_a).normalize(); } else this.look(p, a.below, _b);
    if (!a.below) { const h = Math.hypot(_b.x, _b.z) || 1, t = clamp(Math.atan2(_b.y, h), m ? -1.5 : WATER.down /* (at one it is meant for, straight down: a drowner comes from there; Session 3945) */, WATER.up), c = Math.cos(t); _b.set(_b.x / h * c, Math.sin(t), _b.z / h * c); }
    this.dir.lerp(_b, k).normalize(); if (!(this.dir.lengthSq() > 0.5)) this.dir.copy(_b);
  },
  away(p, mv, has, below, a) {
    const y = G.cam.yaw, cp = below ? -G.cam.pitch : 0, c = Math.cos(cp); a.go = new V3();
    if (has) a.go.set(-Math.sin(y) * c * mv[1] + Math.cos(y) * mv[0], Math.sin(cp) * mv[1], -Math.cos(y) * c * mv[1] - Math.sin(y) * mv[0]).normalize(); else { this.look(p, below, a.go).negate(); if (!below) a.go.y = 0; a.go.normalize(); }
    say(below ? 'kick_under' : 'step_water', p.pos, 0.9); if (below) { Under.burst(p, 16); G.diving.ph = 0.8; } else if (G.fx) G.fx.ripple(p.pos.x, p.pos.z, 1.1, 14);
  },

  /* ---- and how it goes */
  step(p, a, dt, ctl, mv, has) {
    const d = a.def, t0 = a.t, v = p.vel; a.t += dt * a.rate; a.s = (a.s || 0) + dt; const t = a.t;
    if (a.kind === 'burst') {
      const sp = a.below ? d.speed : d.top; if (t < d.push) { v.x = damp(v.x, a.go.x * sp, 20, dt); v.z = damp(v.z, a.go.z * sp, 20, dt); if (a.below) v.y = damp(v.y, a.go.y * sp, 20, dt); } else if (a.below) { const k = Math.exp(-2.6 * dt); v.x *= k; v.y *= k; v.z *= k; } else { v.x = damp(v.x, a.go.x * 2, 5, dt); v.z = damp(v.z, a.go.z * 2, 5, dt); }
      if (a.below) { p.anim.root.getWorldPosition(_a); bubbles(_a.setY(p.pos.y + 0.5), 1, 0.3); } if (t >= d.dur) this.end(p); return;
    }
    if (a.kind === 'drink') { const u = t; if (u > 0.45 && u < 0.95) { p.hp = Math.min(p.hpMax, p.hp + p.flaskHeal * dt / 0.5); } if (t >= d.dur) this.end(p); return; }
    if (a.kind === 'word') { if (!a.fired && t >= d.fire) { a.fired = true; G.emit('castFire', p); } if (t >= d.dur) this.end(p); return; }
    /* a tap that is held becomes the long one, as ashore */
    if ((a.kind === 'quick' || a.kind === 'second' || a.kind === 'cast') && !a.told && a.s >= WATER.told) { a.told = true; if (p.atkHeld > WATER.told * 0.9 && ctl) { const g = a.kind === 'cast' ? null : d; if (g) { if (a.below) G.diving.breath += g.breath; else p.stam += g.stam; } if (this.blow(p, a.below, true)) { this.act.t = 0.14; return; } } }
    const out = d.hit ? d.hit[0] : d.loose, first = t < out + 0.03; if (first) this.point(p, a, 1 - Math.exp(-14 * dt));
    if (!a.below) { if (first) p.yaw += clamp(angDelta(p.yaw, Math.atan2(-this.dir.x, -this.dir.z)), -9 * dt, 9 * dt); const k = Math.exp(-3.2 * dt); if (!(d.lunge && t > d.lunge[0] && t < d.lunge[1])) { v.x *= k; v.z *= k; } }
    /* gathered, or an arrow drawn back on a string that will not answer */
    if (d.hold && !a.released) { if (p.atkHeld > 0 && a.held < 6) { if (a.t >= d.hold) { a.t = d.hold; a.held += dt; if (d.fill) { a.charge = 1 + Math.min(a.held / d.fill, 1) * (HELD - 1); if (a.held >= d.fill && !a.glow) { a.glow = true; say('ui_tick'); } } } } else if (a.t >= d.hold) a.released = true; }
    if (d.loose && !a.fired && a.t >= d.loose) { a.fired = true; if (a.kind === 'limp') this.slack(p); else this.cast(p, a); }
    if (d.lunge && t > d.lunge[0] && t < d.lunge[1]) {
      const m = a.aim && !a.aim.dead ? a.aim : null, gap = m ? this.chest(p, a.below, _a).distanceTo(m.centre(_b)) - m.radius : 9, sp = gap < this.reach(p) * 0.62 ? 0.4 : a.below ? d.lunge[2] : d.lunge[3];
      v.x = damp(v.x, this.dir.x * sp, 12, dt); v.z = damp(v.z, this.dir.z * sp, 12, dt); if (a.below) v.y = damp(v.y, this.dir.y * sp, 12, dt);
    }
    if (d.hit) {
      const h0 = d.hit[0], h1 = d.hit[1]; if (t0 < h0 - 0.05 && t >= h0 - 0.05) { say(a.below ? 'thrust_under' : 'thrust_water', p.pos, a.kind === 'long' ? 1 : 0.8); if (a.below && a.kind === 'long') { p.anim.head(_a); bubbles(_a, 8); } }
      if (t >= h0 && t0 <= h1) { if (!d.arc) this.sweep(p, a, lerp(0.4, 1, sat((t - h0) / (h1 - h0) * 1.6))); else { const f = this.arc(a, Math.max(t0, h0)), e = this.arc(a, t), n = Math.max(1, Math.ceil((e - f) / 0.16)); for (let i = 1; i <= n; i++) this.sweep(p, a, 1, this.across(lerp(f, e, i / n), _e)); } }
    }
    if (t >= d.dur) this.end(p);
  },
  /* a cut: how far round of its line it is at `t`, and the line there */
  arc(a, t) { const d = a.def, h = d.hit; return t < h[0] ? d.arc[0] * sat(t / (h[0] * 0.8)) : lerp(d.arc[0], d.arc[1], sat((t - h[0]) / (h[1] - h[0]))); },
  across(q, out) { const D = this.dir, c = Math.cos(q), l = Math.hypot(D.x, D.z), s = Math.sin(q); return l < 1e-3 ? out.copy(D) : out.set(D.x * c - D.z / l * s, D.y * c, D.z * c + D.x / l * s); },
  /* whom the point has come to: a line out of the chest, met by a body's own upright line */
  sweep(p, a, k, D = this.dir) {
    const R = this.reach(p) * k, C = this.chest(p, a.below, _a), tip = _b.copy(C).addScaledVector(D, R), Z = Zones[p.zone];
    if (!G.noDraw) { if (a.below) bubbles(_q.copy(C).addScaledVector(D, R * (0.6 + 0.4 * Math.random())), 2, 0.05, -D.x * 0.8, 0, -D.z * 0.8); else if (!a.wet && tip.y < p.waterY + 0.1) { a.wet = true; const F = G.fx; if (F) { F.ripple(tip.x, tip.z, 0.7, 10); for (let i = 0; i < 10; i++) F.soft.emit(tip.x + rnd(0.15), p.waterY + 0.04, tip.z + rnd(0.15), D.x * 1.6 + rnd(0.7), 1.2 + Math.random() * 1.6, D.z * 1.6 + rnd(0.7), 0.5, 0.06, 0.82, 0.88, 0.9, 0.5, 9, 0.6, 0.08); } } }
    for (const f of G.foes) {
      if (f.dead || f.gone || f.zone !== p.zone || a.hit.has(f)) continue; let at = null;
      if (f.swept) { if (f.swept(p, C, tip, C, tip, _q)) at = _q.clone(); }
      else {
        const y0 = f.pos.y + 0.1, y1 = f.pos.y + Math.max(f.height, 0.9), r = f.radius + WATER.fat, n = 8; if (Math.hypot(f.pos.x - C.x, f.pos.z - C.z) > R + r) continue;
        for (let i = 0; i <= n && !at; i++) { _q.copy(C).addScaledVector(D, R * i / n); if (Math.hypot(_q.x - f.pos.x, clamp(_q.y, y0, y1) - _q.y, _q.z - f.pos.z) < r || (f.also && f.also(_q.x, _q.y, _q.z, 0.15))) at = _q.clone(); }
      }
      if (!at || !Z.sight(C.x, C.y, C.z, at.x, at.y, at.z, 0.25)) continue; a.hit.add(f); this.land(p, a, f, at);
    }
  },
  land(p, a, f, at) {
    const h = p.weapon ? p.hand : { name: 'steel', quick: 'light1', held: 'heavy' }, long = a.kind === 'long', m = p.shoots ? { dmg: long ? 1.5 : 0.8, post: long ? 1.5 : 0.8 } : MOVES[long ? h.held : h.quick], k = PART[h.name][0];
    const how = strike(p, f, { name: 'water', dmg: m.dmg * k * (a.def.dmg || 1), post: m.post * k, stop: a.def.stop, light: !long, big: long, stam: a.def.stam }, a, at);
    const D = this.dir, b = a.def.back; p.vel.x -= D.x * b; p.vel.z -= D.z * b; if (a.below) { p.vel.y -= D.y * b; bubbles(at, long ? 22 : 12, 0.15); } if (how === 'hit' && at.y < topAt(at)) say('thud_under', at, long ? 1 : 0.8);
  },

  /* ---- cast under water */
  cast(p, a) {
    const n = Shots.flying.length, m = a.move; G.emit('loose', p, { def: { ...m, speed: m.speed * WATER.shot.slow }, charge: a.charge, aim: a.aim && !a.aim.dead ? a.aim : null }); const s = Shots.flying[n]; if (!s) return;
    s.wet = { left: WATER.shot.far * (p.casts?.far || 1), gap: 0 }; p.anim.hand(1, _a); bubbles(_a, 10); const D = this.dir; p.vel.x -= D.x * 0.7; p.vel.y -= D.y * 0.7; p.vel.z -= D.z * 0.7; say('kick_under', p.pos, 0.35);
  },
  /* asked of every shot, a quarter of a metre at a time (game/shots.js): true if the water has ended it */
  wets(s, h) {
    const w = s.wet; if (!w && !G.diving) return false; const Z = Zones[s.zone]; if (!Z.open) return false; const top = topAt(s.p);
    if (!w) { if (s.p.y > Math.min(top, waterAt(s.p.x, s.p.z, s.p.y)) - WATER.shot.deep || Z.groundAt(s.p.x, s.p.z, s.p.y + 0.1) > s.p.y) return false; bubbles(s.p, 8); if (G.fx) G.fx.ripple(s.p.x, s.p.z, 0.8, 10); say('step_water', s.p, 0.4); return true; }
    const l = s.v.length() * h; w.left -= l; w.gap -= l; if (w.gap <= 0) { w.gap = 0.22; bubbles(s.p, s.def.burst || s.def.heavy ? 3 : 2, 0.07); }
    if (w.left > 0 && s.p.y < top - 0.05) return false; bubbles(s.p, 24, 0.2); if (s.p.y >= top - 0.05 && G.fx) G.fx.ripple(s.p.x, s.p.z, 0.9, 12); say('fizz_under', s.p, 0.7); return true;
  },
  /* ---- the bow under water. Seen, and never told: the arrow noses off a slack string, stops, and floats up and away */
  string(p) { const m = this.arrow = heldItem('arrow'); G.scene.add(m); m.visible = false; },
  slack(p) {
    const m = this.arrow; this.arrow = null; if (!m) return; const D = this.dir; p.anim.hand(-1, _a); m.position.copy(_a); m.visible = true; m.quaternion.setFromUnitVectors(_c.set(0, 0, -1), D); G.scene.add(m);
    loosed.push({ m, v: D.clone().multiplyScalar(2.6), t: 0, r: rnd(1) }); bubbles(_a, 14, 0.1, D.x, D.y, D.z); say('string_under', p.pos, 0.8);
  },
  fist(p) { const m = this.arrow = heldItem('arrow'); m.position.set(0, -0.09, -0.26); p.rig.bones.handR.add(m); },
  drift(dt) {
    for (let i = loosed.length - 1; i >= 0; i--) { const s = loosed[i]; s.t += dt; const k = Math.exp(-3.6 * dt); s.v.x *= k; s.v.z *= k; s.v.y = damp(s.v.y, 0.45, 2.2, dt); s.m.position.addScaledVector(s.v, dt); s.m.rotateX(dt * 0.9 * sat(s.t)); s.m.rotateY(dt * s.r * sat(s.t)); if (s.t > 5 || s.m.position.y > topAt(s.m.position)) { s.m.parent?.remove(s.m); loosed.splice(i, 1); } }
  },

  /* ---- what the swimming asks as the body goes (game/diving.js): it comes round to the line of the blow, [across, up and down] radians a second; null when it is free */
  steer(p) { const a = this.act; if (!a || a.kind === 'burst' || a.kind === 'drink' || a.kind === 'word') return null; const D = this.dir, w = this.turn || (this.turn = [0, 0]); w[0] = Math.hypot(D.x, D.z) > 0.12 ? clamp(angDelta(p.yaw, Math.atan2(-D.x, -D.z)) * 9, -7, 7) : 0; w[1] = clamp((Math.asin(clamp(D.y, -1, 1)) - G.diving.pitch) * 9, -6, 6); return w; },
  /* and the body, for as long as it is at it (actors/waterblow-pose.js) */
  pose(p, dt) {
    const w = this.view, a = this.act, on = !!a && a.kind !== 'burst'; w.k = clamp(w.k + (on ? dt / 0.12 : -dt / 0.22), 0, 1); if (!on) { w.u = damp(w.u, 0, 8, dt); w.back = damp(w.back, 0, 8, dt); w.def = null; return w.k > 0.001 ? w : null; }
    const d = a.def, h0 = d.hit ? d.hit[0] : d.loose || 0.3, h1 = d.hit ? d.hit[1] : h0 + 0.3, t = a.t, S = (x, y) => { const q = sat((t - x) / (y - x)); return q * q * (3 - 2 * q); };
    if (d.arc) { const q = this.arc(a, t); w.cut = sat((q - d.arc[0]) / (d.arc[1] - d.arc[0])); w.cut = t < h0 ? 0 : w.cut; } w.kind = a.kind; w.under = a.below; w.two = !!p.hand.two && !!p.weapon && !(p.shoots && !p.magic); if (d.arc) this.across(this.arc(a, t), w.dir); else w.dir.copy(this.dir); w.t = t; w.fired = a.fired; w.def = a.kind === 'limp' ? LIMP : d.hit ? d : READY;
    w.back = S(0.02, h0 * 0.6) * (1 - S(h0 - 0.12, h0)); w.u = a.kind === 'limp' ? S(0.1, 0.5) : S(h0 - 0.13, lerp(h0, h1, 0.35)) * (1 - S(h1 + 0.1, d.dur)); return w;
  },
};
const LIMP = { shot: true, hit: [0.3, 0.5], loose: 0.7 }, READY = { hit: [0.3, 0.5] };
G.waterfight = WaterFight;
G.on('started', () => { WaterFight.first = -9; });
/* one of the fog's crew in the water (world/fogclimb.js, `water`): a blow that lands ends his reach and sets him back, as one does on a deck */
G.on('hit', (att, f) => { if (att === G.player && f && (f.hands === 'swim' || f.hands === 'grope')) { f.hands = 'swim'; f.stun = Math.max(f.stun || 0, 1); const x = f.pos.x - att.pos.x, z = f.pos.z - att.pos.z, l = Math.hypot(x, z) || 1; f.vel.x += x / l * 2.4; f.vel.z += z / l * 2.4; } });
