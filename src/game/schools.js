/* global THREE */
// The six schools' powers, a first version to be played (Session 3601). Michael, 25 Dec 2026, of the set laid out with them in
// chat: "I also would really want to see playtests of all of the magical spells/abilities we defined above. I want to
// test these and see if they're really what I'd want." So every one of them is here, rough, behind test links
// (`?jump=schools` and its fellows, game/jumps.js), and nothing of it is in the ordinary game: `S.c.schools` is set by
// those links alone, and without it `G.schools` is null and every hook in the game's own files is passed over.
//
// Each school gives three things: a power on the weapon in your hand, a way of moving, and one big act.
//   What is decided (25 Dec 2026): "Let's go with stamina for basics, magicka for magic", with weaker darts and a slower
//   recovery for a staff or a wand; and "yes, no recharge" for a plain staff or wand.
//   And from his playing it (Session 3602): no wait on the big acts, "Magica cost is enough"; every strong blow, a sprint's and
//   a jump's among them, carries its school; each act may be cast on the move.
//   What is a first guess: everything else in this file, every number and every draft word.
//
// How a foe is held: one that is thrown, washed away or in the whirlwind is not stepped by its own `update` but by the
// `hold` on its state here (`of(f)`); one that is chilled is stepped at a slower clock; one that is frozen is not
// stepped at all. So nothing of a foe's own mind had to be changed. What it all looks like is fx/schoolfx.js, and the
// practice field with its panel is game/schoolfield.js.
import { seen } from '../actors/sightline.js';
import { G, say, shown } from './ctx.js';
import { S, ITEMS } from './state.js';
import { Input } from '../core/input.js';
import { MOVES, HANDS } from './moves.js';
import { strike, HIDDEN } from './combat.js';
import { yours } from './challenge.js';   /* the challenge's five steps (Session 3598), on a line of its own */
import { Shots } from './shots.js';
import { LIFTS } from './lifts.js';
import { Zones } from '../world/collide.js';
import { waterAt } from '../world/land.js';
import { Swell } from '../world/swell.js';   /* the open sea's height, for one who skates on it (Session 3825) */
import { lightAt } from '../actors/foes.js';
import { clamp, damp, lerp, smooth, angDelta } from '../core/util.js';
import { Looks } from '../fx/schoolfx.js';
import { gone } from '../fx/schoolbits.js';
import { Doubles } from '../fx/doubles.js';
import { Stone, CLOCH } from './stoneway.js';
import { Field } from './schoolfield.js';
import { tickStones } from './earned.js';   /* the moves a character has earned (Session 3809) */
import { MixPage } from '../ui/mixpage.js';
import { Mixed } from './mixed.js';   /* a power chosen for each action, on the link `schools-mix` alone (Session 3682) */

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3();
export const ORDER = ['tine', 'uisce', 'cloch', 'gaoth', 'scath', 'solas'];
/* the colour each is seen in, as HDR */
export const HUE = { tine: [3.0, 1.05, 0.22], uisce: [0.55, 1.5, 2.5], cloch: [1.5, 1.05, 0.6], gaoth: [1.5, 1.7, 1.75], scath: [0.75, 0.25, 1.5], solas: [2.7, 2.3, 1.3] };

/* ---- the numbers, all of them first guesses */
/* the magicka a lit weapon spends on a blow, on a strong one, and on a quick dart */
export const HIT = 6, STRONG = 10, DART = 3;
export const TINE = { reach: { dagger: 5.5, great: 7.5, any: 6.5 }, strong: 1.15, line: 1.35, near: 2.1, width: 0.42, part: 0.55, burn: 3, tick: 2, burst: 2.2, patch: 2.2, patchT: 5, leap: 7,
  fly: { speed: 35, dive: 9, cost: 25, climb: 25, start: 24, keep: 12, hug: 0.9 }, crash: { least: 30, reach: 45, air: 90, r: 3, more: 4, dmg: 1.4, dmgMore: 3.2 } };
/* `chill` is how much of the way to frozen each kind of blow takes a foe; `slow` how much of its pace is gone at the last of it */
export const UISCE = { chill: { light: 0.27, heavy: 0.45, dart: 0.15, snap: 0.24, full: 0.42, burst: 0.5, bolt: 0.62, wave: 0.35 }, slow: 0.78, frozen: 2.8, shatter: 2.5, after: 5, keep: 3.5, thaw: 0.16,
  fan: { wide: 4.8, line: 8, arc: 0.72, slim: 0.2, speed: 17, dmg: 0.35 },
  skate: { pace: 11.5, fast: 13.5, top: 24, push: 15, slope: 19, turn: 2.6, water: 5, land: 3 }, sea: { pace: 14, fast: 17.5, top: 27, low: 0.55, wave: 3.4, get: 1.5, span: 3, steep: 0.066, fling: 3.2, lift: 26, toll: 8, least: 0.5, most: 1.6 /* what a slope makes of the price: dearer up it, cheaper down it, and never nothing (Session 3969; until then the sea was a tenth of the lake's price and paid some back) */ }, trips: [0.66, 0.86] /* how far into the last third a foot goes through */, trip: 0.45 /* what is left of your pace */, wave: { cost: 45, wide: 3.6, far: 24, speed: 14, dmg: 0.9 } };
/* a gust: how far and how wide, by a blow that goes across you and one that goes ahead, light and strong */
export const GAOTH = { out: 13, up: 6.5, again: 4.5, wall: 12, gust: { speed: 25, wide: [4.6, 8], line: [6, 11.5], arc: 1.15, slim: 0.36, dmg: [0.12, 0.35], shove: 9 }, whirl: { cost: 45, reach: 18, r: 8.5, secs: 5, tall: 45, lift: 6 } };
export const SCATH = { after: 0.42, part: 0.5, lost: { secs: 1.5, big: 0.9, r: 18, k: 1.6 }, step: { far: 12, lit: 20, dark: 8, wait: 0.35 }, dark: { start: 8, drain: 6.5, near: 2.5, know: 2 } };
export const SOLAS = { blind: 3, r: 7, dead: 1.8, pane: { cost: 15, secs: 4, half: 1.15 }, dome: { cost: 45, r: 4.5, secs: 8 } };
/* what light does more harm to: the dead, and what is like them */
const UNDEAD = new Set(['dead', 'wraith']);
const LIFT_HANG = 0.95;

const CAST = { ...MOVES.cast, fire: undefined }, MOVING = new Set(Object.values(HANDS).map((h) => MOVES[h.moving]).filter((d) => d && !d.shot));
/* the blows that go across you; every other comes down before you or goes straight ahead (each was measured as it is swung, Session 3602) */
const ACROSS = new Set(['light1', 'light2', 'heavy', 'mow', 'mowback', 'reap', 'slit', 'hack', 'cleave', 'clout', 'swat']);
const right = (p, out) => out.set(Math.cos(p.yaw), 0, -Math.sin(p.yaw));
const of = (f) => f.sch || (f.sch = { chill: 0, chillT: -9, ice: 0, after: 0, burn: 0, burnT: 0, flung: -9, blind: 0, know: -9, daze: 0, dazedAt: -9, hold: null });
const heavyKind = (f) => f.boss || (f.mass || 1) >= 3 || f.type === 'bear' || f.type === 'troll' || f.type === 'warden';
const alive = (f) => !f.dead && !f.gone && f.zone === G.zone;
const human = (f) => typeof f.anim.hold === 'function';
const flat = (f, x, z) => Math.hypot(f.pos.x - x, f.pos.z - z);
const waterTop = (z, x, zz) => (z.open ? waterAt(x, zz) : -1e9);
/* the top of what is under a point: the ground, or the water over it */
/* asked at each step down from `y`: an upper storey answers only to feet within 0.6 m of it (world/collide.js, `high`), and
   asked once from a metre up it said nothing: a crash upstairs went through the boards and out under the wall (Session 3604) */
const topAt = (z, x, zz, y) => { let g = waterTop(z, x, zz); for (let k = 0; k < 5; k++) g = Math.max(g, z.groundAt(x, zz, y - k * 0.6)); return g; };

export const Schools = {
  sel: 'tine', lit: null, free: false, own: true, aim: null, jets: [], gusts: [], fans: [], of, heavyKind, queue: [], patches: [], wave: null, whirl: null, dark: false, dome: null, pane: null, pw: null, stepAt: -9, was: false,
  mix: Mixed, earned: false, who: null,
  init(scene, ui) { G.schoolsOf = this; Stone.init(this); Looks.init(scene); Field.init(this, ui); Mixed.init(this, ui);
    /* a perfect parry with light on the weapon blinds those who stand near. It asks no magicka: the risk is its price (his "does this parry ability cost magic? Should it?") */
    G.on('parry', (tgt) => { if (!G.schools || tgt !== G.player || this.lit !== 'solas') return; const p = tgt;
      Looks.flash(p.pos.x, p.pos.y + 1.3, p.pos.z, SOLAS.r); G.sound?.play('spell_hit', { vol: 0.8, pitch: 1.6 });
      for (const f of G.foes) if (alive(f) && p.dist(f) < SOLAS.r + f.radius && Zones[p.zone].sight(p.pos.x, p.pos.y + 1.4, p.pos.z, f.pos.x, f.pos.y + f.height * 0.8, f.pos.z)) this.blind(f); });
  },
  rows() { return Field.rows(); },
  /* ---- the pool */
  pay(n) { const p = G.player; if (this.free) return true; if (p.mp < n) { G.emit('nomp'); return false; } p.mp -= n; p.mpT = G.t; return true; },
  pick(id) { this.lit = this.sel === id && this.lit === id ? null : id; this.sel = id; this.aim = null; Looks.mark(null); if (!this.mix.on && (id !== 'uisce' || (this.own && !this.lit))) this.icy(false); if (id !== 'scath') this.cloak(false); say('ui_tick'); if (this.lit) { G.player.armed = true; G.player.combatT = G.t; } },
  /* whole again, and nothing of any power left in the world: another telling begins, or the links' own key is pressed */
  clear() {
    const p = G.player; this.queue.length = 0; this.patches.length = 0; this.jets.length = 0; this.gusts.length = 0; this.fans.length = 0; this.spent(); this.whirlEnd(); this.dark = false; this.dome = null; this.unpane(); this.aim = null; Stone.clear(); this.mix.clear();
    for (const f of G.foes) if (f.sch) { this.colour(f, true); f.sch = null; }
    if (p) { if (this.pw) this.ended(p); p.missile = false; p.borne = false; p.icy = false; p.pose = null; this.poseT = 0; this.unrink(); }
    Looks.clear();
  },
  leave() { this.clear(); this.mix.leave(); this.lit = null; this.sel = 'tine'; this.free = false; this.own = true; },

  /* ---- every body's step, in place of the plain loop in main.js */
  step(dt) {
    this.ways(G.player); if (G.player.icy) this.rinkUnder(G.player, dt);
    for (const a of [...G.actors]) {
      const q = a.sch; if (!q || a.dead || a === G.player) { a.update(dt); continue; }
      if (q.hold) { q.hold(a, q, dt); continue; }
      if (q.ice > G.t) { a.vel.set(0, 0, 0); a.tickBody(dt); continue; }
      a.update(q.chill > 0.02 ? dt * (1 - UISCE.slow * Math.pow(q.chill, 0.85)) : dt);
    }
    if (dt > 0) this.tick(dt);
  },
  /* Which ways of moving are had. As he first played it, the wind's run, the glide and the great jump are everybody's, and a
     school has a key of its own for its way. His note of 25 Dec 2026: "it doesn't make a lot of sense to have one school of
     magic each basically have their own keys, while all others have to be selected separately … something feels off here".
     So there is a second way to try (`own`, a key on the test links): the school that is lit changes the run, the jump
     and the dodge you already have, and no school has a key to itself. He played both: "the separate setup you mapped to L is
     better" (25 Dec 2026), so the links open on it, and L goes back to the run, the leap and the glide all at once */
  ways(p) {
    const c = S.c, own = this.own; p.canSwift = !p.icy && (own ? this.way('sprint') === 'gaoth' : !!c.swift && this.lit !== 'cloch'); p.canGlide = own ? this.way('air') === 'gaoth' : !!c.glide; p.canLeap = own ? this.way('jump') === 'cloch' : !!c.leap;
    if (!p.canLeap && p.charge >= 0) p.charge = -1;   /* a leap that was being gathered goes with it: kept, it held the magicka from coming back (Session 3682) */
  },
  /* the school an action answers to: the one chosen for it (game/mixed.js), or else the one that is lit. With L's other
     layout, the run, the leap and the glide at once, none has one */
  way(a) { return this.mix.on ? this.mix.set[a] || null : this.own ? this.lit : null; },
  get charges() { return this.mix.on ? this.mix.set.sprint === 'cloch' : this.lit === 'cloch'; },
  /* asked every frame, whether or not any of this is on (game/play.js): the looks, the keys, and the end of it */
  update(dt, real) {
    tickStones(dt);
    if (!G.schools) { if (this.was) { this.was = this.earned = false; this.leave(); Field.show(false); } return; }
    this.renew();
    const I = Input;
    if (G.control && !G.paused && !G.talking && !G.panelOpen) {
      if (this.earned) { if (I.pressed('tryPage') || (I.pad && I.pressed('power'))) MixPage.open(); }
      else {
        for (let i = 0; i < 6; i++) if (I.pressed('school' + (i + 1))) { if (this.mix.page) this.mix.pressed(ORDER[i]); else this.pick(ORDER[i]); }
        if (I.pressed('schoolNext')) { this.lit = null; this.pick(ORDER[(ORDER.indexOf(this.sel) + 1) % 6]); }
        Field.keys(I);
      }
    }
    this.mix.frame(dt, real); Looks.update(this, dt); if (!this.earned) Field.update(this, real);
  },
  /* whose they are: a test link's, every one with its field and its panel; or a character's who has earned some (`earned`;
     game/earned.js, Session 3809), and then those alone, each on its action. Begun again when that changes, or another character is taken up */
  renew(again) {
    if (!G.schools) return; const mine = !S.c.schools; if (this.was && (mine !== this.earned || (mine && this.who !== S.c))) this.was = false;
    if (mine) { if (!this.was) { this.was = true; this.leave(); Field.show(false); this.earned = true; this.who = S.c; this.mix.begin(null, true); } else if (again) this.mix.taught(); return; }
    this.earned = false;
    if (this.was && Field.begun !== S.c.schoolsBegin && ((Field.begun && Field.begun.mix) || (S.c.schoolsBegin && S.c.schoolsBegin.mix))) this.was = false;   /* from one link to another, where either is the page's own */
    if (!this.was) { this.was = true; this.leave(); Field.begin(); Field.show(true); }
  },

  tick(dt) {
    const p = G.player, zone = Zones[p.zone]; if (this.free) p.mp = p.mpMax;
    if (this.queue.length) { const now = this.queue.filter((q) => q.at <= G.t); if (now.length) { this.queue = this.queue.filter((q) => q.at > G.t); for (const q of now) q.fn(); } }
    if (this.pw && p.mode !== 'power') this.ended(p);   /* struck out of the air */
    if (p.dead) { this.icy(false); this.aim = null; Looks.mark(null); }
    this.swing(p); this.burning(p); if (this.gusts.length) this.blow(dt); if (this.fans.length) this.freeze(dt); Stone.tick(dt); if (this.lit === 'scath' && !p.dead) Doubles.keep(p);
    if (p.pose && this.poseT && G.t > this.poseT) { p.pose = null; this.poseT = 0; }
    for (const f of G.foes) if (f.sch && !f.gone) this.foe(f, f.sch, dt);
    /* shadow's second arrow, burst or bolt */
    for (const s of Shots.flying) if (s.def.school === 'scath' && !s.def.echo && !s.told) { s.told = true; const from = s.p.clone(), vel = s.v.clone(), def = { ...s.def, dmg: s.def.dmg * SCATH.part, post: s.def.post * SCATH.part, echo: true, dart: true, big: false, fall: s.fall }; this.later(0.26, () => { Shots.loose(p, from, vel, def, s.charge); say('dart', from, 0.6); }); }
    /* the ground left burning */
    for (let i = this.patches.length - 1; i >= 0; i--) {
      const q = this.patches[i]; q.t += dt; q.n += dt; if (q.t > TINE.patchT) { this.patches.splice(i, 1); continue; }
      if (q.n >= 0.5) { q.n -= 0.5; for (const f of G.foes) if (alive(f) && flat(f, q.x, q.z) < q.r + f.radius && Math.abs(f.pos.y - q.y) < 1.5) { this.sear(f, TINE.tick * 1.5); of(f).burn = Math.max(of(f).burn, G.t + 1.2); } }
    }
    if (this.wave) this.rollWave(dt);
    if (this.whirl) { const w = this.whirl; w.t += dt; if (w.t > GAOTH.whirl.secs) this.whirlEnd(); else this.gather(w, dt); }
    /* the dark worn: it is paid for as long as it is on, and whoever is further off than an arm and a half, and was not
       just struck, has lost you and goes back to its idling where it stands */
    if (this.dark) { if (!this.free) { p.mp = Math.max(0, p.mp - SCATH.dark.drain * dt); p.mpT = G.t; } if (p.mp <= 0 && !this.free) { this.cloak(false); G.emit('nomp'); } else if (p.dead) this.cloak(false); else G.sound?.hold('cloak', 1, 0); }
    if (this.dark) for (const f of G.foes) if (alive(f) && (f.ai === 'fight' || f.ai === 'return') && this.unseen(f) && !of(f).hold) this.lose(f);
    if (this.dome) { const m = this.dome; if (G.t > m.until) this.dome = null; else for (const f of G.foes) if (alive(f) && !of(f).hold) { const d = flat(f, m.x, m.z), lim = SOLAS.dome.r + f.radius; if (d < lim && Math.abs(f.pos.y - m.y) < 5) { const k = d > 0.05 ? (lim - d) / d : 0; f.pos.x += (f.pos.x - m.x) * k * Math.min(1, dt * 14); f.pos.z += (f.pos.z - m.z) * k * Math.min(1, dt * 14); } } }
    if (this.pane) { const q = this.pane; if (G.t > q.until) this.unpane(); else if (p.grounded && Math.abs(p.pos.y - q.y) < 0.12 && Math.abs(p.pos.x - q.x) < SOLAS.pane.half + 0.2 && Math.abs(p.pos.z - q.z) < SOLAS.pane.half + 0.2) p.mpT = G.t; /* a pane is no ground to get your breath on */ }
    this.mix.tick(p, dt);
    if (p.icy) this.ice(p, zone, dt);
  },
  later(t, fn) { this.queue.push({ at: G.t + t, fn }); },
  /* a hand thrown out, and what it does a moment after. On the move, or on ice, only the arm does it and the feet go on
     as they were (his "Having to stop while you're moving to cast that ruins the fluidity of this") */
  gesture(p, fn) { p.armed = true; p.combatT = G.t; if (p.grounded && !p.icy && Math.hypot(p.vel.x, p.vel.z) < 2.5) { p.startMove(CAST); p.mode = 'attack'; p.block = false; this.later(0.28, fn); } else { this.show(p, 'cast'); this.later(p.grounded ? 0.14 : 0.05, fn); } },
  /* the arms alone, over whatever the legs are doing: P is what the animator asks of the body (actors/anim.js) */
  show(p, how) {
    const t0 = G.t, T = how === 'push' ? 0.42 : 0.46; this.poseT = t0 + T;
    p.pose = (P) => { const u = clamp((G.t - t0) / T, 0, 1), k = smooth(0.08, 0.42, u), off = 1 - smooth(0.7, 1, u); P.lw = Math.max(P.lw * (1 - off), off);
      if (how === 'push') { P.lh.set(lerp(-0.3, -0.12, k), lerp(1.12, 1.28, k), lerp(-0.12, -0.64, k)); P.twist = lerp(-0.45, 0.5, k) * off; P.lean += 0.2 * k * off; }
      else if (how === 'throw') { P.lh.set(lerp(-0.42, -0.02, k), lerp(1.78, 1.12, k), lerp(0.16, -0.6, k)); P.twist = lerp(-0.5, 0.45, k) * off; P.lean += lerp(-0.12, 0.22, k) * off; }
      else { P.lh.set(lerp(-0.46, -0.1, k), lerp(1.08, 1.42, k), lerp(0.08, -0.64, k)); P.twist = lerp(-0.42, 0.42, k) * off; P.lean += lerp(-0.05, 0.12, k) * off; } };
  },

  /* ---- what a foe is under */
  foe(f, q, dt) {
    if (f.dead) { if (q.ice || q.chill || q.burn) { if (q.ice > G.t) Looks.shatter(f); q.ice = 0; q.chill = 0; q.burn = 0; this.colour(f, true); } q.hold = null; return; }
    if (q.burn > G.t) { q.burnT += dt; if (q.burnT >= 0.7) { q.burnT -= 0.7; this.sear(f, TINE.tick); if (f.dead) return; } Looks.flames(f, dt); } else q.burnT = 0;
    if (q.ice && q.ice <= G.t) { q.ice = 0; q.after = G.t + UISCE.after; q.chill = 0; Looks.thaw(f); f.mode = 'move'; f.cool = 0.6; f.aggro(true); }
    if (!q.ice && q.chill > 0 && G.t - q.chillT > UISCE.keep) q.chill = Math.max(0, q.chill - UISCE.thaw * dt);
    if (q.chill > 0.05 && !q.ice) { Looks.frost(f, q.chill, dt); Looks.frostOn(f, q.chill); }
    if (q.blind > G.t && !q.ice && !q.hold) { if (f.mode !== 'stagger') { f.act = null; f.block = false; f.mode = 'hurt'; f.mt = Math.max(f.mt, q.blind - G.t); } f.yaw += Math.sin(G.t * 2.1 + f.pos.x) * 0.9 * dt; Looks.dazzled(f, dt); }
    this.colour(f);
  },
  colour(f, off) {
    const u = f.rig && f.rig.mesh.material.userData, q = f.sch; if (!u || !u.tint) return; q.tint0 = q.tint0 || (G.gatecast && G.gatecast.plain(f)) || u.tint.value.clone();
    const k = off ? 0 : q.ice > G.t ? 1 : q.chill * 0.85; u.tint.value.setRGB(lerp(q.tint0.r, 0.55, k), lerp(q.tint0.g, 1.05, k), lerp(q.tint0.b, 1.8, k));
  },
  /* harm with no blow in it: a burn, a fall, a wall */
  sear(f, dmg, kx = 0, kz = 0) {
    if (f.dead) return; dmg = Math.max(1, Math.round(dmg * yours())); f.hp -= dmg; f.hpShown = G.t; f.centre(_a); _a.y += 0.5; G.fx?.number(_a, dmg, 'hit dull');
    if (f.hp <= 0) f.onDie(G.player, kx, kz); else if (f.ai !== 'fight' && !this.dark) f.aggro(true);
  },
  burn(f, secs = 0) { const q = of(f); q.burn = Math.max(q.burn, G.t + (secs || TINE.burn)); if (q.chill && !q.ice) q.chill = Math.max(0, q.chill - 0.3); },
  chill(f, n) {
    const q = of(f); if (q.ice > G.t) return; if (G.t < q.after) n *= 0.5; q.burn = 0; q.chill = Math.min(heavyKind(f) ? 0.8 : 1, q.chill + n); q.chillT = G.t;
    if (q.chill >= 1) { q.ice = G.t + UISCE.frozen; f.act = null; f.block = false; f.release?.(); f.vel.set(0, 0, 0); Looks.freeze(f, UISCE.frozen); G.sound?.play('ice_form', { vol: 1, at: f.pos }); } else G.sound?.play('ice_crack', { vol: 0.35 + 0.35 * q.chill, pitch: 1 + 0.3 * q.chill, at: f.pos });
  },
  blind(f) { const q = of(f); if (q.ice > G.t) return; q.blind = G.t + (heavyKind(f) ? 1.2 : SOLAS.blind); f.release?.(); f.act = null; f.block = false; f.mode = 'hurt'; f.mt = q.blind - G.t; f.reelT = q.blind; },
  lose(f) { f.release?.(); f.ai = 'idle'; f.act = null; f.mode = 'move'; f.notice = 0; f.heardAt = null; f.sees = false; f.woke = true; if (G.boss === f) G.boss = null; },
  undead: (f) => UNDEAD.has(f.type),
  unseen(e) { return this.dark && !(e.sch && e.sch.know > G.t) && e.dist(G.player) > SCATH.dark.near * (e.ai === 'fight' ? 1.3 : 1) + (e.radius || 0.4); },
  cloak(on) {
    if (this.dark === on) return; const p = G.player; this.dark = on; if (!p) return; Looks.murk(p.centre(_a), on ? 34 : 18, on ? 1.4 : 1); G.sound?.play('shade', { vol: 0.9, pitch: on ? 0.8 : 1.25 }); if (on) for (const f of G.foes) if (alive(f)) of(f).know = -9;
  },
  /* one that had you and has lost you: it stops what it was doing, looks for you where you are not, and only then finds you
     again (his "They should have at least a 1 second delay before they recalibrate and relocate you"). Soon after, less */
  disorient(f, secs) {
    const q = of(f); if (q.hold || q.ice > G.t || f.mode === 'stagger' || f.dead) return; if (G.t - q.dazedAt < 5) secs *= 0.5; q.dazedAt = G.t; q.daze = G.t + secs;
    f.release?.(); f.act = null; f.block = false; f.mode = 'move'; q.dz = { t: 0, yaw: f.yaw, dir: Math.sin(f.pos.x * 7.3 + f.pos.z * 3.1) < 0 ? -1 : 1 }; q.hold = this.lostYou;
  },
  lostYou(f, q, dt) {
    const b = q.dz; b.t += dt; f.vel.x = damp(f.vel.x, 0, 9, dt); f.vel.z = damp(f.vel.z, 0, 9, dt); f.yaw = b.yaw + b.dir * 1.25 * Math.sin(Math.max(0, b.t - 0.18) * 4.1); f.physics(dt); f.tickBody(dt); f.pose(dt, null); if (Math.random() < dt * 14) Looks.murk(f.headPos(_a), 1, 0.4);
    if (G.t >= q.daze || f.dead) { q.hold = null; q.daze = 0; if (!f.dead) { f.cool = Math.max(f.cool, 0.35); f.aggro(true); } }
  },

  /* ---- a blow, as combat.js resolves it */
  /* a dome turns whatever is struck from outside it at one who stands inside */
  stops(att, tgt, def, pt) {
    if (tgt === G.player && Stone.stops(att, tgt, def, pt)) return true;
    const m = this.dome; if (!m || tgt !== G.player || att === tgt || flat(tgt, m.x, m.z) > SOLAS.dome.r || Math.abs(tgt.pos.y - m.y) > SOLAS.dome.r) return false;
    if (flat(att, m.x, m.z) < SOLAS.dome.r - 0.4 && !def.shot) return false;
    Looks.domeHit(pt); say('ward', pt); return true;
  },
  turned(s) {
    const m = this.dome; if (!m || s.att === G.player || s.zone !== G.zone) return false; const d = Math.hypot(s.p.x - m.x, s.p.y - m.y, s.p.z - m.z); if (d > SOLAS.dome.r) return false;
    Looks.domeHit(s.p); say('ward', s.p); return true;
  },
  harm(tgt, def) {
    const q = of(tgt), A = tgt.act; let k = 1; q.shat = false; q.know = G.t + SCATH.dark.know; /* a blow tells it where you are */ const until = A && (A.def.hit ? A.def.hit[1] : A.def.loose); q.mid = !!A && until !== undefined && A.t < until;
    if (q.ice > G.t && this.strong(def) && !def.echo && !def.ours) { k = UISCE.shatter; q.shat = true; }
    if (q.hold === this.lostYou) { k *= SCATH.lost.k; q.hold = null; q.daze = 0; } else if (this.dark && tgt.ai !== 'fight' && !G.player.sneak) k *= HIDDEN.shot; /* struck while it does not know where you are */
    return k;
  },
  /* what kind of harm it is taken as: light's is what the dead care for most, whatever weapon it is on */
  takes(tgt, def, took) { if (this.school(def) !== 'solas' || !UNDEAD.has(tgt.type) || !(def.shot || def.word || this.pay(HIT))) return took; tgt.centre(_a); Looks.flash(_a.x, _a.y, _a.z, 1.1); G.sound?.play('spell_hit', { vol: 0.6, pitch: 1.5, at: tgt.pos }); return SOLAS.dead; },
  /* a blow with weight behind it: a held one, the last of a run of three, a sprint's, a jump's */
  strong(d, a) { return !!(d.big || d.heavy || d.burst || d.air || MOVING.has(d) || (a && a.charge > 1.3)); },
  stoneway: Stone,
  /* the feet, in place of the enchanted light of the ordinary links: white air for the wind's run and the great jump, rock with stone lit */
  feet(p, k, fly, dt, run) {
    if (this.mix.on) { const st = this.mix.set.jump === 'cloch' || (Stone.ft && Stone.ft.was); if (st) Stone.feet(p, k, fly, dt); Looks.air(p, st ? 0 : k, !st && fly, run, dt); return; }
    if (this.lit === 'cloch' || (Stone.ft && Stone.ft.was)) Stone.feet(p, k, fly, dt); else Looks.air(p, k, fly, run, dt); },
  taken(def) { return Stone.taken(def); }, firm(p, kx, kz) { return Stone.firm(p, kx, kz); }, pace(p, sp, sprint, dt) { return Stone.pace(p, sp, sprint, dt); },
  school(def) { return def.ours ? null : def.shot || def.word || def.spell ? def.school || null : this.lit; },
  /* stone goes through a guard: a light blow opens it, and a heavy one takes the shield off the arm */
  breaks(tgt, def, a, pt) {
    const far = def.shot || def.word; if (this.school(def) !== 'cloch' || (far && !this.strong(def))) return false;
    if (!far) { if (!this.pay(HIT)) return false; a.paid = tgt; }
    tgt.block = false; Looks.stone(pt, 26); G.sound?.play('rock_hit', { vol: 1, at: pt }); G.cam?.shake(0.25);
    if (!this.unshield(tgt, def, a)) of(tgt).opened = true;
    return true;
  },
  unshield(f, def, a) { if (!f.shielded || !this.strong(def, a)) return false; f.shielded = false; f.block = false; if (human(f)) f.anim.hold(f.anim.item, null); G.emit('note', 'Shield broken', 'skill'); return true; },
  /* what follows a blow of yours that landed */
  landed(tgt, def, a, pt, kx, kz) {
    const q = of(tgt), id = this.school(def), far = def.shot || def.word, big = this.strong(def, a), lite = !!def.lite;
    if (q.shat) { q.shat = false; q.ice = 0; q.chill = 0; q.after = G.t + UISCE.after; Looks.shatter(tgt); this.colour(tgt); G.sound?.play('ice_break', { vol: 1.2, at: pt }); G.hitstop = Math.max(G.hitstop, 0.1); if (!tgt.dead) tgt.onStagger(1.2); return; }
    if (!id || tgt.dead && id !== 'scath') return;
    if (id === 'tine') { if (far || a.sw) this.burn(tgt, lite ? 1.5 : 0); return; }
    if (id === 'uisce') { if (!far && !a.sw && !this.pay(HIT)) return; this.chill(tgt, far ? (lite ? UISCE.chill.dart : def.burst ? UISCE.chill.burst : def.heavy ? UISCE.chill.bolt : def.big ? UISCE.chill.full : UISCE.chill.snap) : big ? UISCE.chill.heavy : UISCE.chill.light); return; }
    if (id === 'cloch') {
      if (lite) { this.press(tgt, 0, 5); Looks.stone(pt, 5); return; } if (!far && !a.sw && a.paid !== tgt && !this.pay(HIT)) return; Looks.stone(pt, 12); this.unshield(tgt, def, a);   /* a heavy blow takes it whether or not it was up */
      if (def.burst) { if (heavyKind(tgt)) this.press(tgt, 0.35); else tgt.onStagger(1.6); return; }
      if (q.opened) { q.opened = false; if (!heavyKind(tgt)) { tgt.onStagger(CLOCH.open); return; } }
      this.press(tgt, 0, CLOCH.post * (def.post || 1)); return;
    }
    if (id === 'gaoth') { if (!far) return; /* a blade's gust does it (`blow`) */ if (big) this.fling(tgt, kx, kz, GAOTH.out * (def.heavy ? 1.35 : 1), GAOTH.up); else { tgt.vel.x += kx * 6; tgt.vel.z += kz * 6; Looks.gust(pt, 0.4); } return; }
    if (id === 'solas' && far && !lite && q.mid) { Looks.flash(tgt.pos.x, tgt.pos.y + tgt.height * 0.8, tgt.pos.z, 1.6); this.blind(tgt); }
  },
  press(f, part, n = 0) { f.post += f.postMax * part + n; f.postT = G.t; if (f.post >= f.postMax && f.mode !== 'stagger') f.onStagger(f.staggerDur || 2); },
  /* what a held cast and an arrow carry when they leave (game/play.js): the held cast is paid for already */
  get hue() { return HUE[this.lit] || null; },
  cast(d, held) { if (!held) { if (!this.lit || d.crit || (!this.free && G.player.mp < DART)) return null; this.pay(DART); return { school: this.lit, color: HUE[this.lit], lite: true }; } return this.lit ? { school: this.lit, color: HUE[this.lit], ...(d && d.burst ? { burst: d.burst * 1.9 } : {}) } : null; },
  arrow(d) { return this.lit && !d.crit && this.pay(HIT) ? { school: this.lit, color: HUE[this.lit] } : null; },
  /* and what is done where it came down: on `o`, or on whatever stopped it */
  fell(s, o) {
    const d = s.def, id = d.school, zone = Zones[s.zone]; if (d.ours) return; if (d.lite) { Looks.met(id, s.p, 0.45); return; }
    if (id === 'tine') {
      if (d.burst) { const y = zone.groundAt(s.p.x, s.p.z, s.p.y + 0.6); if (s.p.y - y < 2.5) this.patches.push({ x: s.p.x, y, z: s.p.z, r: TINE.patch, t: 0, n: 0, zone: s.zone }); Looks.fireburst(s.p, 1.3); }
      else if (d.heavy) { if (!o || d.leapt) return; let best = null, bd = TINE.leap; for (const f of G.foes) { if (f === o || !alive(f) || !shown(f)) continue; const e = o.dist(f); if (e < bd && seen(o, f) /* never through a wall (Session 3896) */) { bd = e; best = f; } } if (best) { const from = o.centre(new V3()), to = best.centre(new V3()); _d.copy(to).sub(from).setLength(o.radius + 0.35); from.add(_d); Shots.loose(G.player, from, Shots.aim(from, to, 20, new V3(), 0), { ...d, dmg: d.dmg * 0.6, post: d.post * 0.5, leapt: true, big: false }, s.charge); say('dart', from, 0.8); } }
      else { this.around(s.p.x, s.p.y, s.p.z, TINE.burst, { name: 'fire arrow', dmg: d.dmg * 0.5 * s.charge, post: 0.6 }, o); Looks.fireburst(s.p, 1); say('spell_hit', s.p, 0.6); }
    } else if (id === 'uisce') Looks.ice(s.p, d.burst ? 26 : 12); else if (id === 'cloch') Looks.stone(s.p, d.burst ? 26 : 12); else if (id === 'gaoth') { Looks.gust(s.p, d.burst ? 1.6 : 0.8); G.sound?.play('gust', { vol: 0.7, at: s.p }); } else if (id === 'scath') Looks.murk(s.p, d.burst ? 26 : 12, 0.7);
  },
  /* fire's harm to everything of theirs about a point, but one: and it burns */
  around(x, y, z, r, def, but, out = 0, up = 5.5) {
    const p = G.player, n = ++p.swingN; let hit = 0;
    for (const f of [...G.foes]) { if (!alive(f) || f === but || flat(f, x, z) > r + f.radius || y < f.pos.y - r || y > f.pos.y + f.height + r) continue; const how = strike(p, f, { word: true, ours: true, skill: 'arcana', stop: 0.03, ...def }, { n, charge: 1 }, f.centre(new V3()), x, z); hit++; if (how !== 'hit' || f.dead) continue; if (def.name !== 'boulder') this.burn(f); if (out) { const l = flat(f, x, z) || 1; this.fling(f, (f.pos.x - x) / l, (f.pos.z - z) / l, out, up, { force: def.name === 'boulder' }); } }
    return hit;
  },

  /* ---- a lit blade as it is swung. Fire goes out from it all along its way; the others go at the middle of the blow, across
     you or ahead of you as the blade went. Fire, wind and shadow are paid for by the swing, and so is a strong blow of water or
     stone; a light one of those two is paid for when it lands (`landed`) */
  swing(p) {
    const a = p.act, id = this.lit; if (this.sw && this.sw.a !== p.act) { this.sw.t1 = this.sw.t1 ?? G.t; this.sw = null; } if (!id || !a || p.mode !== 'attack') return; const d = a.def; if (d.word || d.shot || d.noHit || !d.hit) return;
    if (a.sw === undefined) {
      if (a.t < d.hit[0] - 0.07 || !p.anim.blade(_a, _b)) return; const big = this.strong(d, a), swung = id === 'tine' || id === 'gaoth' || id === 'scath' || (big && (id === 'uisce' || id === 'cloch'));
      a.sw = swung && this.pay(big ? STRONG : HIT) ? { a, id, big, across: ACROSS.has(d.name), y0: 9, y1: -9, p0: 9, p1: -9, last: null, first: 0 } : null; if (a.sw) this.begun(p, a, a.sw);
    }
    const w = a.sw; if (!w) return;
    if (a.t <= d.hit[1] + 0.03 && p.anim.blade(_a, _b)) {
      /* where the point is from the chest: how far round, and how far up. One straight overhead is ahead of you, not to a side */
      _c.set(p.pos.x, p.pos.y + 1.25, p.pos.z); _d.copy(_b).sub(_c); const L = _d.length() || 1, X = _d.dot(right(p, _a)), F = _d.x * p.fx + _d.z * p.fz, yo = clamp(Math.atan2(X, F), -1.3, 1.3) * smooth(0.3, 0.7, Math.hypot(X, F) / L) * (w.across ? 1 : 0.22), pi = Math.asin(clamp(_d.y / L, -1, 1));
      if (!w.last) w.first = yo; w.y0 = Math.min(w.y0, yo); w.y1 = Math.max(w.y1, yo); w.p0 = Math.min(w.p0, pi); w.p1 = Math.max(w.p1, pi); const was = w.last || { yo, pi, b: _b.clone() }; if (id === 'tine') this.flame(p, a, w, was, yo, pi, _b); else if (id === 'uisce') Looks.coldEdge(_b, w.big); w.last = { yo, pi, b: _b.clone() }; w.reach = L;
    }
    if (!w.done && a.t >= lerp(d.hit[0], d.hit[1], 0.5)) { w.done = true; const across = w.across, over = !across && w.p1 - w.p0 > 0.5, side = Math.sign(w.last ? w.last.yo - w.first : 1) || 1; if (id === 'gaoth') this.gust(p, a, w, across, over, side); else if (id === 'uisce') this.fan(p, a, across); else if (id === 'cloch') Stone.ridge(p, across, a.charge); else if (id === 'scath') this.echo(p, a, w, across); }
  },
  begun(p, a, w) {
    if (w.id === 'tine') { const it = ITEMS[S.c.equip.weapon], h = it && it.hand; w.far = (TINE.reach[h] || TINE.reach.any) * (w.big ? TINE.strong : 1); G.sound?.play('flame_lash', { vol: w.big ? 1 : 0.8, pitch: w.big ? 0.85 : 1.05, at: p.pos }); }
    else if (w.id === 'scath') { this.sw = w; Doubles.make(p, G.t - Math.min(a.t, 0.32), SCATH.after, () => w.t1 ?? Infinity); }
  },

  /* ---- fire on a blade: flame leaves the point the way it is going round, and flies on from there (his "Lashes should follow
     the direction of the attack, and travel from there"). A blow that goes ahead, or comes down, puts all of it in one line, which goes further */
  flame(p, a, w, was, yo, pi, tip) {
    const z = Zones[p.zone], dt = Math.max(G.dt, 1e-3), dy = yo - was.yo, dp = pi - was.pi, line = w.across ? 0 : 1, far = w.far * lerp(1, TINE.line, line), n = clamp(Math.ceil(Math.max(Math.abs(dy), Math.abs(dp) * 0.6) / 0.09), 1, 9), each = 15 * Math.min(dt * 60, 3) / n;
    for (let i = 1; i <= n; i++) {
      const k = i / n, yaw = p.yaw - (was.yo + dy * k), o = new V3().lerpVectors(was.b, tip, k), up = clamp((lerp(p.pos.y + 1.15, o.y, 0.25) - o.y) / far, -0.3, 0.12), cu = Math.cos(up), dx = -Math.sin(yaw) * cu, dyy = Math.sin(up), dz = -Math.cos(yaw) * cu, y0 = p.pos.y + 1.1, reach = Math.max(0.6, z.ray(p.pos.x, y0, p.pos.z, dx, Math.max(0, dyy), dz, far + 0.6, 0.45) - 0.6);
      this.jets.push({ a, t: G.t, x: p.pos.x, y: o.y, z: p.pos.z, dx: -Math.sin(yaw), dz: -Math.cos(yaw), up: dyy, reach, end: a.def.hit[1], charge: a.charge, def: a.def, zone: p.zone }); Looks.throwFlame(o, yaw, up, reach, each, line, p.pos.y);
    }
  },
  /* it burns whoever it reaches, when it reaches them. One the blade itself may still strike is left to the blade */
  burning(p) {
    if (!this.jets.length) return; const z = Zones[p.zone]; this.jets = this.jets.filter((j) => G.t - j.t < 0.8 && j.zone === p.zone);
    for (const f of [...G.foes]) {
      if (!alive(f)) continue; for (const j of this.jets) {
        if (j.a.hit.has(f)) continue; const rx = f.pos.x - j.x, rz = f.pos.z - j.z, al = rx * j.dx + rz * j.dz, front = j.reach * gone(G.t - j.t) + 0.5; if (al < 0.2 || al - f.radius > front || Math.abs(rx * -j.dz + rz * j.dx) > f.radius + TINE.width) continue;
        if (al < TINE.near + f.radius && p.act === j.a && j.a.t < j.end) continue; const y = j.y + j.up * al; if (y > f.pos.y + f.height + 0.7 || y < f.pos.y - 1.2 || !z.sight(j.x, p.pos.y + 1.2, j.z, f.pos.x, f.pos.y + f.height * 0.6, f.pos.z)) continue;
        j.a.hit.add(f); if (strike(p, f, { name: 'lash', word: true, ours: true, skill: 'arcana', dmg: j.def.dmg * TINE.part, post: j.def.post * 0.5, stop: 0.03 }, { n: ++p.swingN, charge: j.charge }, f.centre(new V3())) === 'hit' && !f.dead) this.burn(f); Looks.fireburst(f.centre(_a), 0.5); break;
      }
    }
  },

  /* ---- wind on a blade: a gust that goes out from the blow as wide as the blow was. A light one shoves; a strong one throws */
  gust(p, a, w, across, over, side) {
    const K = GAOTH.gust, big = w.big ? 1 : 0, reach = across ? K.wide[big] : K.line[big], arc = across ? K.arc : K.slim, y = p.pos.y + 1.15; this.gusts.push({ a, big, x: p.pos.x, y: p.pos.y, z: p.pos.z, fx: p.fx, fz: p.fz, arc, reach, d: 0.7, hit: new Set(), def: a.def, charge: a.charge, zone: p.zone });
    _a.set(p.fx, 0, p.fz); if (over) _b.set(0, -1, 0); else right(p, _b).multiplyScalar(side); Looks.gale(p.pos.x, y, p.pos.z, _a.clone(), _b.clone(), across ? arc : over ? 0.8 : 0.5, reach, reach / K.speed, big, p.pos.y); G.sound?.play(big ? 'gust_big' : 'gust', { vol: big ? 1.2 : 0.8, pitch: big ? 1 : 1.15, at: p.pos }); if (big) G.cam?.shake(0.15);
  },
  blow(dt) {
    const p = G.player, K = GAOTH.gust, z = Zones[p.zone]; this.gusts = this.gusts.filter((g) => {
      g.d += K.speed * dt; for (const f of [...G.foes]) {
        if (!alive(f) || g.hit.has(f)) continue; const rx = f.pos.x - g.x, rz = f.pos.z - g.z, l = Math.hypot(rx, rz) || 1, ahead = (rx * g.fx + rz * g.fz) / l; if (l - f.radius > Math.min(g.d, g.reach) || Math.abs(f.pos.y - g.y) > 3 || (l > 1 && Math.acos(clamp(ahead, -1, 1)) > g.arc + f.radius / l)) continue;
        if (!z.sight(g.x, g.y + 1.2, g.z, f.pos.x, f.pos.y + f.height * 0.6, f.pos.z)) continue; g.hit.add(f); const kx = rx / l, kz = rz / l;
        if (!g.a.hit.has(f)) { if (strike(p, f, { name: 'gust', word: true, ours: true, skill: 'arcana', dmg: g.def.dmg * K.dmg[g.big], post: 0.5, stop: 0.02 }, { n: ++p.swingN, charge: g.charge }, f.centre(new V3()), g.x, g.z) !== 'hit') continue; }
        if (f.dead) continue; if (g.big) this.fling(f, kx, kz, GAOTH.out, GAOTH.up); else { f.vel.x += kx * K.shove / (f.mass || 1); f.vel.z += kz * K.shove / (f.mass || 1); f.anim.flinch?.(kx, kz, 0.8); }
      }
      return g.d < g.reach + 1 && g.zone === p.zone;
    });
  },

  /* ---- water on a strong blow: ice comes up out of the ground before it, and chills whoever is in it */
  fan(p, a, across) { const K = UISCE.fan; this.fans.push({ a, x: p.pos.x, y: p.pos.y, z: p.pos.z, yaw: p.yaw, fx: p.fx, fz: p.fz, far: across ? K.wide : K.line, arc: across ? K.arc : K.slim, d: 1, n: 1.2, hit: new Set(), charge: a.charge, zone: p.zone }); G.sound?.play('ice_form', { vol: 1, pitch: 0.85, at: p.pos }); G.cam?.shake(0.15); },
  freeze(dt) {
    const p = G.player, K = UISCE.fan, z = Zones[p.zone]; this.fans = this.fans.filter((q) => {
      q.d += K.speed * dt; while (q.n < q.d && q.n < q.far) { const wide = Math.max(1, Math.round(q.n * q.arc * 2 / 0.55)); for (let i = 0; i < wide; i++) { const an = q.yaw + (wide > 1 ? (i / (wide - 1) * 2 - 1) * q.arc : 0) + (Math.random() - 0.5) * 0.16, r = q.n + (Math.random() - 0.5) * 0.4, x = q.x - Math.sin(an) * r, zz = q.z - Math.cos(an) * r, g = topAt(z, x, zz, q.y + 1); if (Math.abs(g - q.y) < 1.4) Looks.iceTooth(x, g, zz, -Math.sin(an) * 0.6 + (Math.random() - 0.5) * 0.4, -Math.cos(an) * 0.6 + (Math.random() - 0.5) * 0.4, 0.2 + 0.16 * Math.random(), 0.5 + 0.75 * Math.random() * (0.5 + q.n / q.far)); } q.n += 0.55; }
      for (const f of [...G.foes]) { if (!alive(f) || q.hit.has(f)) continue; const rx = f.pos.x - q.x, rz = f.pos.z - q.z, l = Math.hypot(rx, rz) || 1; if (l - f.radius > Math.min(q.d, q.far) || Math.abs(f.pos.y - q.y) > 2 || Math.acos(clamp((rx * q.fx + rz * q.fz) / l, -1, 1)) > q.arc + (f.radius + 0.35) / l) continue; q.hit.add(f); if (q.a.hit.has(f)) continue; /* the blade has seen to it */
        if (strike(p, f, { name: 'frost', word: true, ours: true, skill: 'arcana', dmg: K.dmg, post: 0.8, stop: 0.03 }, { n: ++p.swingN, charge: q.charge }, f.centre(new V3()), q.x, q.z) === 'hit' && !f.dead) this.chill(f, UISCE.chill.heavy); }
      return q.d < q.far + 1 && q.zone === p.zone;
    });
  },

  /* ---- shadow on a blade: your double strikes the same blow from where you stood, a moment later, whatever you do next */
  echo(p, a, w, across) {
    const from = p.pos.clone(), fx = p.fx, fz = p.fz, reach = w.reach + 0.55, def = { ...a.def, name: 'echo', dmg: a.def.dmg * SCATH.part, post: (a.def.post || 1) * SCATH.part, big: false, ours: true, echo: true, stop: 0.03 }, charge = a.charge;
    this.later(SCATH.after - 0.08, () => G.sound?.play('shade_swing', { vol: 0.8, at: from }));
    this.later(SCATH.after, () => { if (p.dead) return; const n = ++p.swingN; for (const f of [...G.foes]) { if (!alive(f) || Math.abs(f.pos.y - from.y) > 2) continue; const rx = f.pos.x - from.x, rz = f.pos.z - from.z, l = Math.hypot(rx, rz) || 1; if (l - f.radius > reach || (l > 0.8 && (rx * fx + rz * fz) / l < (across ? 0.1 : 0.6))) continue; const pt = f.centre(new V3()); strike(p, f, def, { n, charge }, pt, from.x, from.z); Looks.murk(pt, 14, 0.6); } });
  },

  /* ---- wind: a foe thrown. Limp if it has a man's body, end over end if it is a beast, and hurt by what stops it */
  fling(f, dx, dz, out, up, o = {}) {
    if (f.dead) return false; const q = of(f), m = f.mass || 1; if (q.hold && !o.force) return false;
    if (heavyKind(f)) { f.vel.x += dx * out * 0.3; f.vel.z += dz * out * 0.3; this.press(f, 0.2); return false; }
    if (!o.force && G.t - q.flung < GAOTH.again) { f.vel.x += dx * 4; f.vel.z += dz * 4; return false; }
    q.flung = G.t; q.ice = 0; const k = 1 / Math.sqrt(m), b = q.b = { phase: 'air', t: 0, vx: dx * out * k, vz: dz * out * k, turn: 0, spin: 5 + 4 * k, wave: null, orbit: null, limp: null };
    f.act = null; f.block = false; f.release?.(); f.mode = 'hurt'; f.mt = 1; f.vel.set(b.vx, up * k, b.vz); f.grounded = false; f.airT = 0; f.pos.y += 0.05; q.hold = this.thrown; Looks.gust(f.centre(_a), 0.8); return true;
  },
  /* (called as `q.hold(f, q, dt)`: `this` is the state, so everything is asked of Schools by name) */
  thrown(f, q, dt) {
    const b = q.b, z = Zones[f.zone], s = f.st; b.t += dt; if (f.zone !== G.zone || !(dt > 0)) return;
    if (b.phase === 'air') {
      let sp = 0;
      if (b.orbit) { const w = b.orbit; b.a += dt * lerp(5.2, 3.4, clamp(b.rad / 8, 0, 1)); b.rad = damp(b.rad, b.to, 1.6, dt); b.h = damp(b.h, b.up + Math.sin(b.t * 2.2 + b.a) * 0.5, 1.8, dt); const x = w.x + Math.cos(b.a) * b.rad, zz = w.z + Math.sin(b.a) * b.rad; f.vel.set((x - f.pos.x) / dt, 0, (zz - f.pos.z) / dt); f.vel.clampLength(0, 16); f.pos.x += f.vel.x * dt; f.pos.z += f.vel.z * dt; z.resolve(f.pos, f.radius, f.pos.y, f.height); f.pos.y = damp(f.pos.y, topAt(z, f.pos.x, f.pos.z, f.pos.y + 1) + b.h, 5, dt); f.grounded = false; f.airT += dt; f.wet = 0; }
      else {
        const w = b.wave; if (w && w.on && b.t < b.carry) { b.vx = w.dx * UISCE.wave.speed; b.vz = w.dz * UISCE.wave.speed; f.vel.y = clamp((topAt(z, f.pos.x, f.pos.z, f.pos.y + 1) + 0.7 - f.pos.y) * 7, -5, 6); f.grounded = false; } else if (w) { b.wave = null; b.vx *= 0.45; b.vz *= 0.45; }
        f.vel.x = b.vx; f.vel.z = b.vz; const px = f.pos.x, pz = f.pos.z, want = Math.hypot(b.vx, b.vz) * dt; sp = -f.vel.y; f.fellFor = 0; f.physics(dt);
        if (!f.grounded && want > 0.03 && Math.hypot(f.pos.x - px, f.pos.z - pz) < want * 0.35) { b.vx = b.vz = 0; if (!b.walled) { b.walled = true; say('body_land', f.pos, 0.9); G.cam?.shake(0.25); G.fx?.dust(f.centre(_a), 6); Schools.sear(f, GAOTH.wall); } }
        if (f.grounded || f.wet > 0.8) { b.phase = 'lie'; b.t = 0; if (f.wet > 0.6) say('step_water', f.pos, 1); else { say('body_land', f.pos, clamp(0.5 + sp / 20, 0.5, 1)); G.fx?.dust(f.pos, 8); const hurt = Math.max(0, sp - 4) * 1.7 - (f.fellFor || 0) /* (what the fall itself has cost it: actors/foes.js, `onLand`; Session 3693) */; if (hurt >= 1 && !f.dead) Schools.sear(f, hurt); } }
      }
    } else { f.vel.x = damp(f.vel.x, 0, 6, dt); f.vel.z = damp(f.vel.z, 0, 6, dt); f.physics(dt); if (b.phase === 'lie' && b.t > 0.85) { b.phase = 'rise'; b.t = 0; } }
    if (f.dead) { s.limp = null; s.rise = -1; q.hold = null; f.update(0); return; }
    f.tickBody(dt); const up = b.phase === 'rise' ? clamp(b.t / 0.7, 0, 1) : -1;
    s.x = f.pos.x; s.y = f.pos.y; s.z = f.pos.z; s.yaw = f.yaw; s.vx = f.vel.x; s.vz = f.vel.z; s.vy = f.vel.y; s.zone = f.zone; s.action = null; s.block = false; s.look = null; s.aim = null; s.gesture = null; s.open = false; s.graze = false;
    if (human(f)) {
      if (up < 0) { const L = b.limp || (b.limp = { phase: 'thrown', pin: { name: 'pel', x: 0, y: 0, z: 0, free: false }, push: { x: b.vx, y: f.vel.y, z: b.vz } }); L.pin.x = f.pos.x; L.pin.z = f.pos.z; L.pin.y = f.pos.y + (b.phase === 'lie' ? 0.55 : LIFT_HANG) * (f.scale || 1); L.pin.free = b.phase === 'lie'; L.phase = b.phase === 'lie' ? 'lying' : 'thrown'; s.limp = L; s.mode = 'air'; s.rise = -1; } else { s.limp = null; s.rise = up; s.mode = up < 0.5 ? 'stagger' : 'move'; }
      f.anim.update(dt, s); if (f.shroud) { f.shroud.floor = f.pos.y; f.shroud.update(dt, G.t); }
    } else {
      s.mode = 'stagger'; f.anim.update(dt, s); const r = f.rig.root; if (b.phase === 'air') { b.turn += b.spin * dt; r.rotation.x = b.turn; r.position.y += f.height * 0.4; } else { const k = b.phase === 'lie' ? 1 : 1 - up; r.rotation.set(0, f.yaw, 1.45 * k); r.position.y += f.radius * 0.5 * k; }
    }
    if (up >= 1) { q.hold = null; s.limp = null; s.rise = -1; f.mode = 'move'; f.cool = 0.5; if (!human(f)) f.rig.root.rotation.set(0, f.yaw, 0); if (!Schools.dark) f.aggro(true); }
  },

  /* ---- the keys that act, asked first of all things a free hand may do (actors/player.js) */
  asked(p, dt, wx, wz, has) {
    const I = Input, id = this.sel, zone = Zones[p.zone];
    if (this.own && (this.mix.on || this.lit) && this.ownWay(p, wx, wz, has, zone)) return true;
    if (this.earned) return false;   /* the moves alone: no big act, and F and V are what they were */
    if (id === 'cloch' && Stone.shove(p)) return true;
    if (this.own && I.pressed('power')) { G.emit('note', this.mix.on ? 'Each power is on the action you chose it for. P opens the page' : this.lit === id ? Field.own(id) : 'Press ' + (Field.keyOf(id)) + ' to light it first'); return true; }
    if (I.pressed('power')) {
      if (id === 'tine') { if (p.grounded) { G.emit('note', 'Fire’s flight begins in the air: jump or glide, then hold V.'); say('deny'); return true; } if (this.free || p.mp >= TINE.fly.start) { this.fly(p); return true; } G.emit('nomp'); say('deny'); return true; }
      if (id === 'uisce') { if (p.icy) this.icy(false); else if (this.free || p.mp > 4) { this.icy(true); if (p.skate) p.skate.keep = true; /* (by its own key it stays till that is pressed again) */ } else G.emit('nomp'); return true; }
      if (id === 'scath') { this.shadowStep(p, has ? Math.atan2(-wx, -wz) : G.cam.yaw, has); return true; }
      if (id === 'solas') { this.putPane(p, zone); return true; }
      G.emit('note', id === 'cloch' ? 'Stone’s way of moving is the charge: with stone lit, hold sprint. Hold jump and let go for the great jump.' : 'Wind’s way of moving is the sprint: hold sprint and run. Hold jump in the air to glide.'); return true;
    }
    /* fire and wind ask for a spot: held, it is marked; let go, it is done. The others are done at the press */
    if (I.buffered('spell', 0.3)) { if (id === 'tine' || id === 'gaoth') { if (!this.free && p.mp < (id === 'tine' ? TINE.crash.least : GAOTH.whirl.cost)) { G.emit('nomp'); say('deny'); return true; } this.aim = { id, at: new V3() }; } else { this.act(id, p); return true; } }
    if (this.aim) {
      if (this.aim.id !== id || p.mode !== 'move') { this.aim = null; Looks.mark(null); return false; }
      const crash = id === 'tine'; this.spot(p, crash ? (this.high(p) ? TINE.crash.air : TINE.crash.reach) : GAOTH.whirl.reach, this.aim.at); Looks.mark(this.aim.at, crash ? this.blastR(p) : GAOTH.whirl.r, id);
      if (!I.down('spell')) { const at = this.aim.at.clone(); this.aim = null; Looks.mark(null); if (crash) this.crash(p, at); else this.gesture(p, () => this.spin(p, at)); return true; }
    }
    return false;
  },
  /* the second way of moving (`ways`): the school that is lit, on the run, the jump and the dodge */
  ownWay(p, wx, wz, has, z) {
    const I = Input, page = this.mix.page, sprint = this.way('sprint'), air = this.way('air');
    if (page && !p.grounded && I.pressed('jump')) this.mix.fresh = true; else if (p.grounded || !I.down('jump')) this.mix.fresh = false;
    if (sprint === 'uisce') {
      /* the hand's own: held, there is ice; let go of, there is none a moment later, on deep water as on land (until Session 3969 it stayed under you there, and no key took it away). Once the magicka has
         run out it is not begun again till the key has been let go: held on, you swim or run as hard as anybody */
      const down = I.down('sprint'), go = down && has; if (!down) this.iceOut = false; if (down && p.icy) this.iceAt = G.t; if (go) { if (!p.icy && !this.iceOut && p.vel.y > -9 && (p.grounded || p.wet > 0.2 || (page && !p.gliding && p.vel.y < 0 && p.pos.y - waterTop(z, p.pos.x, p.pos.z) < 1.2 && waterTop(z, p.pos.x, p.pos.z) > z.ground(p.pos.x, p.pos.z) + 0.3)) && (this.free || p.mp > 4) && this.takes(p)) this.icy(true); } else if (p.icy && !(p.skate && p.skate.keep) && G.t - (this.iceAt || 0) > 0.45) this.icy(false);
      /* and one who drops from a height drops into the water: ice would be a floor to break on */
      if (p.icy && !p.grounded && p.vel.y < -13 && waterTop(z, p.pos.x, p.pos.z) > z.ground(p.pos.x, p.pos.z) + 1.5) this.icy(false);
    }
    if (page && this.mix.asked(p, wx, wz, has, z)) return true;
    if (air === 'tine') { if (!I.down('jump') || p.grounded) this.noFly = false; if (I.down('jump') && !p.grounded && !this.noFly && !this.mix.spout && !this.mix.four.from /* a jump held for its own power first */ && ((p.airT > 0.18 && p.vel.y < 2.5) || this.mix.fresh /* a second press is plain asking */) && (this.free || p.mp >= TINE.fly.start)) { this.noFly = true; this.fly(p); return true; } }
    if (this.way('dodge') === 'scath' && I.buffered('dodge', 0.2)) { this.shadowStep(p, has ? Math.atan2(-wx, -wz) : G.cam.yaw, has); return true; }
    if (air === 'solas') { if (p.grounded || p.airT < 0.14 || !I.pressed('jump')) return false; I.clear('jump'); this.putPane(p, z); return true; }
    return false;
  },
  /* in the air, or stood on a pane in it */
  high(p) { return !p.grounded || (!!this.pane && p.pos.y - Zones[p.zone].groundAt(p.pos.x, p.pos.z, this.pane.y - 0.3) > 6); },
  /* where the view points on the ground, no further off than `far` */
  spot(p, far, out) {
    const c = G.cam.c, o = c.position, d = c.getWorldDirection(_a), z = Zones[p.zone], t0 = Math.hypot(o.x - p.pos.x, o.z - p.pos.z) + 0.4; let t = t0; const most = far + t0 + 20;
    for (; t < most; t += 0.5) { const x = o.x + d.x * t, y = o.y + d.y * t, zz = o.z + d.z * t; if (z.blocked(x, y, zz, 0.05) || y < waterTop(z, x, zz)) break; }
    let x = o.x + d.x * t, zz = o.z + d.z * t; const y0 = o.y + d.y * t, dx = x - p.pos.x, dz = zz - p.pos.z, l = Math.hypot(dx, dz) || 1; let y = y0 + 1; if (l > far) { x = p.pos.x + dx / l * far; zz = p.pos.z + dz / l * far; y = 1e9; }
    x = clamp(x, -1000, 1000); zz = clamp(zz, -1000, 1000); return out.set(x, topAt(z, x, zz, y), zz);
  },
  act(id, p) {
    if (id === 'uisce') { if (!this.pay(UISCE.wave.cost)) { say('deny'); return; } const yaw = p.target ? p.yawTo(p.target) : G.cam.yaw; if (!p.icy) p.yaw = yaw; this.gesture(p, () => this.pour(p, yaw)); }
    else if (id === 'cloch') { if (Stone.boulders.length) { Stone.hurl(p); return; } if (!this.pay(CLOCH.heave.cost)) { say('deny'); return; } this.gesture(p, () => Stone.heave(p)); }
    else if (id === 'scath') { if (this.dark) { this.cloak(false); return; } if (!this.pay(SCATH.dark.start)) { say('deny'); return; } this.show(p, 'cast'); this.cloak(true); }
    else if (id === 'solas') { if (!this.pay(SOLAS.dome.cost)) { say('deny'); return; } this.gesture(p, () => { this.dome = { x: p.pos.x, y: Math.max(p.pos.y, topAt(Zones[p.zone], p.pos.x, p.pos.z, p.pos.y + 0.5)), z: p.pos.z, until: G.t + SOLAS.dome.secs, t0: G.t }; Looks.flash(p.pos.x, p.pos.y + 1, p.pos.z, 3); G.sound?.play('spell_cast', { vol: 0.9, pitch: 1.3 }); }); }
  },

  /* ---- fire: the missile's flight, and the fall that ends it */
  blastR(p) { const k = clamp(this.free ? 1 : p.mp / 100, 0, 1); return TINE.crash.r + TINE.crash.more * k; },
  fly(p) { this.pw = { kind: 'fly', t: 0, sp: Math.max(12, p.vel.length()), dir: p.vel.clone().normalize(), px: p.pos.x, pz: p.pos.z }; p.mode = 'power'; p.missile = true; p.gliding = false; p.leaping = false; p.softFall = false; p.armed = false; p.target = null; Looks.ignite(p); G.sound?.play('spell_cast', { vol: 1, pitch: 0.6 }); G.cam?.shake(0.25); },
  ended(p) { this.pw = null; p.water = false; p.missile = false; p.borne = false; p.dive = 0; if (p.mode === 'power') p.mode = 'move'; p.rig.root.visible = true; Looks.unball(); },
  powered(p, dt, ctl) {
    const w = this.pw; if (!w) return false; if (!(dt > 0)) return true; w.t += dt; if (w.kind === 'burst') return this.mix.bursting(p, w, dt); if (w.kind === 'gale') return this.mix.four.blown(p, w, dt); if (w.kind === 'flow') return this.mix.four.flowing(p, w, dt); return w.kind === 'crash' ? this.falling(p, w, dt) : this.flying(p, w, dt, ctl);
  },
  flying(p, w, dt, ctl) {
    const I = Input, F = TINE.fly, z = Zones[p.zone], cp = Math.cos(G.cam.pitch); _a.set(-Math.sin(G.cam.yaw) * cp, -Math.sin(G.cam.pitch), -Math.cos(G.cam.yaw) * cp);
    if (ctl && this.mix.page && this.mix.fromFlight(p)) return true;
    if (ctl && !this.earned && I.pressed('spell') && (!this.mix.on || this.sel === 'tine') && (this.free || p.mp >= TINE.crash.least)) { I.clear('spell'); const at = this.spot(p, TINE.crash.air, new V3()); this.ended(p); this.crash(p, at); return true; }
    if (!this.free) { p.mp = Math.max(0, p.mp - (F.cost + F.climb * Math.max(0, w.dir.y)) * dt); p.mpT = G.t; }
    if (!ctl || !(I.down('power') || (this.own && I.down('jump'))) || p.mp <= F.keep) { this.ended(p); if (p.mp <= F.keep) G.emit('nomp'); return true; }   /* it goes out with enough left to open the glide on */
    const k = 1 - Math.exp(-6 * dt); w.dir.lerp(_a, k).normalize(); w.sp = damp(w.sp, F.speed + F.dive * Math.max(0, -w.dir.y), 2.6, dt);
    /* what was in the way of the last step: a wall */
    if (w.t > 0.12 && w.want > 0.05 && Math.hypot(p.pos.x - w.px, p.pos.z - w.pz) < w.want * 0.4) return this.met(p, w, null);
    p.vel.copy(w.dir).multiplyScalar(w.sp);
    /* near the ground, a shallow way is bent along it and a steep one meets it */
    const g = topAt(z, p.pos.x, p.pos.z, p.pos.y + 1), ga = topAt(z, p.pos.x + p.vel.x * 0.1, p.pos.z + p.vel.z * 0.1, p.pos.y + 2.5), rise = (ga - g) / 0.1, close = rise - p.vel.y;
    if (p.pos.y - g < F.hug + Math.max(0, close) * dt * 1.2) { if (close > w.sp * 0.5 && w.t > 0.15) return this.met(p, w, null); p.pos.y = Math.max(p.pos.y, damp(p.pos.y, g + F.hug, 20, dt)); if (p.vel.y < rise) p.vel.y = rise; Looks.skim(p, g, dt); }
    for (const f of G.foes) if (alive(f) && !of(f).hold && flat(f, p.pos.x, p.pos.z) < f.radius + 0.95 && p.pos.y < f.pos.y + f.height + 0.3 && p.pos.y + 0.8 > f.pos.y) return this.met(p, w, f);
    p.yaw = Math.atan2(-w.dir.x, -w.dir.z); p.dive = -Math.asin(clamp(w.dir.y, -1, 1)); w.px = p.pos.x; w.pz = p.pos.z; w.want = Math.hypot(p.vel.x, p.vel.z) * dt;
    p.vel.y += 24 * dt; p.grounded = false; p.airT = 0.2; Looks.trail(p, w, dt); return true;
  },
  /* flown into something: the crash, if there is one to be had; else you are stopped, and whoever you struck is knocked down */
  met(p, w, f) {
    this.ended(p); if ((!this.mix.on || this.lit === 'tine') /* chosen for flight alone, it stops you and no more */ && (this.free || p.mp >= TINE.crash.least)) { this.boom(p, p.pos.x, p.pos.y, p.pos.z); p.vel.set(-w.dir.x * 3, 5, -w.dir.z * 3); p.grounded = false; p.softFall = true; return true; }
    if (f) { strike(p, f, { name: 'flown into', word: true, ours: true, skill: 'arcana', dmg: 0.9, post: 1.6, stop: 0.08, big: true }, { n: ++p.swingN, charge: 1 }, f.centre(new V3())); if (!f.dead) this.burn(f); }
    Looks.fireburst(p.centre(new V3()), 1); say('body_slam', p.pos, 0.7); G.cam?.shake(0.4); p.vel.set(-w.dir.x * 4, 4, -w.dir.z * 4); return true;
  },
  crash(p, at) {
    const air = this.high(p), a = p.pos.clone(), d = a.distanceTo(at); p.icy = false;
    this.pw = { kind: 'crash', t: 0, a, b: at, h: air ? 0 : 3 + d * 0.2, T: air ? Math.max(0.22, d / 52) : 0.45 + d / 40, air }; p.mode = 'power'; p.act = null; p.block = false; p.borne = true; p.missile = false; p.gliding = false; p.leaping = false; p.grounded = false; p.target = null; p.rig.root.visible = false;
    Looks.ball(p.centre(new V3())); Looks.ignite(p); G.sound?.play('spell_cast', { vol: 1, pitch: 0.5 });
  },
  falling(p, w, dt) {
    const z = Zones[p.zone], u = Math.min(1, w.t / w.T), ease = w.air ? u * (0.4 + 0.6 * u) : u, n = Math.max(1, Math.ceil(w.a.distanceTo(w.b) * dt / w.T / 0.5)), from = w.e || 0; p.airT += dt; p.rig.root.visible = false; let end = u >= 1;
    for (let i = 1; i <= n; i++) { const e = lerp(from, ease, i / n); _a.lerpVectors(w.a, w.b, e); _a.y += 4 * w.h * e * (1 - e); if (z.open) _a.y = Math.max(_a.y, z.groundAt(_a.x, _a.z, _a.y + 1.2)); /* over a rise on the way, never through it */ if (e > 0.08 && e < 0.97 && z.blocked(_a.x, _a.y + 0.9, _a.z, 0.2)) { end = true; break; } _b.copy(_a).sub(p.pos); p.pos.copy(_a); }
    w.e = ease; p.vel.copy(_b).multiplyScalar(n / dt).clampLength(0, 40); Looks.ball(p.centre(_c)); Looks.trail(p, w, dt);
    if (!end) return true;
    const g = topAt(z, p.pos.x, p.pos.z, p.pos.y + 1); this.ended(p); p.vel.set(0, 0, 0); if (p.pos.y - g < 2) { p.pos.y = Math.max(g, z.groundAt(p.pos.x, p.pos.z, p.pos.y + 1)); p.grounded = true; p.wet = 0; p.leaping = false; p.airT = 0; } else p.softFall = true;
    if (p.anim) p.anim.landK = 1; this.boom(p, p.pos.x, p.pos.y, p.pos.z); return true;
  },
  /* what is left of the magicka is spent, and is the size of it */
  boom(p, x, y, z) {
    const k = clamp(this.free ? 1 : p.mp / 100, 0, 1), C = TINE.crash, r = C.r + C.more * k; if (!this.free) p.mp = 0; p.mpT = G.t;
    this.around(x, y + 0.6, z, r, { name: 'crash', dmg: C.dmg + C.dmgMore * k, post: 4, big: true, stop: 0.12, unblockable: true }, null, 7 + 4 * k);
    Looks.explode(x, y, z, r); G.sound?.play('boss_slam', { vol: 1.2, pitch: 0.7, at: p.pos }); G.sound?.play('spell_hit', { vol: 1.1, pitch: 0.5, at: p.pos }); G.cam?.shake(0.9);
  },

  /* ---- water: ice underfoot, and the wave */
  /* will ice take here? Not while something in the water has you or has just broken it (`iceOff`: world/sea-dead.js; Session 3969).
     Asked for so, it is seen and heard to begin, and to break */
  takes(p) {
    if (G.t >= (p.iceOff || 0)) return true; if (G.t > (this.brokeT || 0)) { this.brokeT = G.t + 1.6; G.sound?.play('ice_crack', { vol: 0.55, pitch: 1.5, at: p.pos }); if (p.grounded || p.wet > 0.2) this.rooster(p, 8, 0.45); } return false;
  },
  /* THE LAST OF THE MAGIC (Session 3969; Michael, 28 Dec 2026: "I also want someone to feel a bit of panic if their magic starts to run low and they realize they may not make it"). `thin`, 0 to 1, is
     how far into the last third of the bar one is. Nothing is written: the light in the ice under the feet dims and fails for a moment at a time, the ice is narrower and full of holes (fx/skateice.js),
     the edge on it is heard thin and high and in snatches, and cracks; and twice, near the end, a foot goes through: most of your pace, and never you */
  waning(p, dt, on) {
    const q = p.skate, m = this.free ? 1 : p.mp / Math.max(1, p.mpMax), k = q.thin = clamp((1 / 3 - m) * 3, 0, 1); q.age = (q.age || 0) + dt; if (!k) { q.gut = 1; q.trips = 0; return; }
    const t = q.age, f = Math.sin(t * 23) * Math.sin(t * 7.3 + 1) + 0.6 * Math.sin(t * 3.1); q.gut = f > 1.15 - 1.5 * k ? 0.12 : 1 - 0.45 * k; const was = q.hold; q.hold = q.gut < 0.5; if (q.hold && !was && on) G.sound?.play('ice_crack', { vol: 0.35 + 0.5 * k, pitch: 1.35 - 0.4 * k, at: p.pos });
    if (!on || !p.grounded || p.mode !== 'move') return; const at = UISCE.trips[q.trips || 0]; if (at === undefined || k < at) return; q.trips = (q.trips || 0) + 1; p.vel.x *= UISCE.trip; p.vel.z *= UISCE.trip; this.rooster(p, 26, 0.9); p.anim?.flinch?.(p.fx, p.fz, 1.5); G.cam?.shake(0.22); say('step_water', p.pos, 1); G.sound?.play('ice_crack', { vol: 1, pitch: 0.8, at: p.pos });
  },
  icy(on) { const p = G.player; if (!p || !!p.icy === on) return; p.icy = on; if (on) this.rinkUnder(p, 0); else { this.unrink(); p.glue = false; if (p.grounded) p.offIce = G.t + 1; /* let down into the water where it goes, not thrown under it (game/diving.js, `plunge`; Session 3969) */ } p.skate = on ? { ph: 0, k: 0, turn: 0, low: 0 } : null; if (on) { if (p.wet > 0.2) { p.pos.y = p.waterY + 0.03; p.wet = 0; } G.sound?.play('ice_form', { vol: 0.7, pitch: 1.2, at: p.pos }); } else G.sound?.play('ice_crack', { vol: 0.6, pitch: 0.8, at: p.pos }); },
  /* the ice that is stood on: a small floor at the water's top that goes where your feet go */
  rinkUnder(p, dt) {
    const z = Zones[p.zone]; let q = this.rink; if (q && q.zone !== z) { this.unrink(); q = null; } const x = p.pos.x + p.vel.x * dt, zz = p.pos.z + p.vel.z * dt, sea = this.rough(p), y = sea ? null : Math.max(waterTop(z, x, zz) + 0.03, -1e8);
    if (!q) q = this.rink = { zone: z, f: z.floor(x, zz, 1.4, 1.4, 0, y) }; q.f.x = x; q.f.z = zz; q.f.y = sea ? q.sea || (q.sea = (lx, lz) => Swell.at(q.f.x + lx, q.f.z + lz) + 0.03) : y;
    p.glue = sea && p.grounded && z.groundAt(p.pos.x, p.pos.z, p.pos.y) <= Swell.at(p.pos.x, p.pos.z) + 0.1;
  },
  unrink() { const q = this.rink; if (!q) return; this.rink = null; const i = q.zone.floors.indexOf(q.f); if (i >= 0) q.zone.floors.splice(i, 1); },
  /* ---- on the open sea (Session 3825). The ice is the sea's own shape, wave by wave, and the sea does the work: you run down the back of one and labour up
     the face of the next, and the climb costs more than the run down. From the top of a steep one you are thrown */
  rough(p) { return p.zone === 'sea' && Swell.k > 0; },
  surf(p, dt, wx, wz, has, sprint) {
    const K = UISCE.sea, q = p.skate; let sp = Math.hypot(p.vel.x, p.vel.z); const u = sp > 0.5 ? [p.vel.x / sp, p.vel.z / sp] : [p.fx, p.fz], x = p.pos.x, z = p.pos.z, a = Swell.at(x + u[0] * K.span, z + u[1] * K.span), b = Swell.at(x - u[0] * K.span, z - u[1] * K.span);
    const s = q.slope = (a - b) / (2 * K.span), base = (sprint ? K.fast : K.pace) * p.speedK, want = has ? clamp(base * (1 - s * K.wave), base * K.low, K.top) : 0; p.iceDown = 0;
    if (has) {
      const yw = Math.atan2(-wx, -wz), at = sp > 0.5 ? Math.atan2(-p.vel.x, -p.vel.z) : yw, off = angDelta(at, yw), T = UISCE.skate;
      if (Math.abs(off) > 2.2 && sp > 2) sp *= Math.exp(-2.6 * dt);
      else { const t = clamp(off, -T.turn * dt, T.turn * dt); sp = sp < want * 0.8 ? Math.min(want * 0.8, sp + T.push * dt * Math.max(0, Math.cos(off))) : damp(sp, want, K.get, dt); const yaw = at + t; p.vel.x = -Math.sin(yaw) * sp; p.vel.z = -Math.cos(yaw) * sp; q.edge = damp(q.edge || 0, clamp(off, -1, 1), 9, dt); }
      if (Math.abs(off) > 2.2) { p.vel.x *= Math.exp(-2.6 * dt); p.vel.z *= Math.exp(-2.6 * dt); }
    } else { const drag = Math.exp(-0.5 * dt); p.vel.x *= drag; p.vel.z *= drag; q.edge = damp(q.edge || 0, 0, 9, dt); }
    /* the steepest of the climb just made; and at its top, going on as the water falls away, one is thrown by that */
    q.climb = Math.max(s, (q.climb || 0) * Math.exp(-0.35 * dt));
    if (s < 0 && q.climb > K.steep && sp > 13 && G.t - (q.hopT || -9) > 1.8) { q.hopT = G.t; p.vel.y = K.fling + q.climb * K.lift; q.climb = 0; p.grounded = false; p.airT = 0; p.glue = false; q.flung = true; this.rooster(p, 26, 1.3); G.sound?.play('skate_push', { vol: 0.8, pitch: 0.8, at: p.pos }); }
    if (s < 0) q.climb *= Math.exp(-6 * dt);
  },
  /* water thrown from under the edge: to the outside of a turn, and behind */
  rooster(p, n, k) {
    if (G.noDraw || !G.fx) return; const q = p.skate || {}, sp = Math.hypot(p.vel.x, p.vel.z) || 1, ux = p.vel.x / sp, uz = p.vel.z / sp, e = q.edge || 0, y = p.pos.y;
    for (let i = 0; i < n; i++) { const r = Math.random, side = Math.abs(e) > 0.12 ? Math.sign(e) * (0.5 + r()) : (r() - 0.5) * 1.6, out = (2 + 3.5 * Math.abs(e)) * side * k, bx = p.pos.x - ux * (0.2 + r() * 0.5) + uz * side * -0.2, bz = p.pos.z - uz * (0.2 + r() * 0.5) + ux * side * 0.2; G.fx.soft.emit(bx, y + 0.05, bz, ux * sp * 0.35 - uz * out, (0.9 + r() * r() * 4.2) * k, uz * sp * 0.35 + ux * out, 0.35 + r() * 0.45, 0.018 + r() * r() * 0.06, 1.35, 1.42, 1.46, 0.95, 9, 0.7, 0.03); }
  },
  skate(p, dt, wx, wz, has, sprint) {
    if (this.rough(p) && p.grounded && p.pos.y <= Swell.at(p.pos.x, p.pos.z) + 0.12) { p.skate.has = has; this.surf(p, dt, wx, wz, has, sprint); return; }
    const K = UISCE.skate, z = Zones[p.zone]; let sp = Math.hypot(p.vel.x, p.vel.z); if (p.skate) p.skate.has = has;
    if (!p.grounded) { p.vel.x += wx * 5 * dt; p.vel.z += wz * 5 * dt; return; }
    /* the ground's own fall pulls you down it, and nothing but your turning slows you much */
    const w = waterTop(z, p.pos.x, p.pos.z), on = p.pos.y <= w + 0.06, h = 0.8; let gx = 0, gz = 0; if (!on) { gx = (topAt(z, p.pos.x + h, p.pos.z, p.pos.y + 1) - topAt(z, p.pos.x - h, p.pos.z, p.pos.y + 1)) / (2 * h); gz = (topAt(z, p.pos.x, p.pos.z + h, p.pos.y + 1) - topAt(z, p.pos.x, p.pos.z - h, p.pos.y + 1)) / (2 * h); }
    const m = Math.hypot(gx, gz), lim = m > 1.2 ? 1.2 / m : 1; p.vel.x -= gx * lim * K.slope * dt; p.vel.z -= gz * lim * K.slope * dt; sp = Math.hypot(p.vel.x, p.vel.z); p.iceDown = m > 0.06 ? m : 0;
    const top = (sprint ? K.fast : K.pace) * p.speedK;
    if (has) {
      const want = Math.atan2(-wx, -wz), at = sp > 0.5 ? Math.atan2(-p.vel.x, -p.vel.z) : want, off = angDelta(at, want);
      if (Math.abs(off) > 2.2 && sp > 2) { const b = Math.exp(-2.6 * dt); p.vel.x *= b; p.vel.z *= b; } /* against the way you go: you brake */
      else { const yaw = at + clamp(off, -K.turn * dt, K.turn * dt); if (sp < top) sp = Math.min(top, sp + K.push * dt * Math.max(0, Math.cos(off))); p.vel.x = -Math.sin(yaw) * sp; p.vel.z = -Math.cos(yaw) * sp; }
    }
    const drag = Math.exp(-(has ? 0.05 : 0.5) * dt); p.vel.x *= drag; p.vel.z *= drag; sp = Math.hypot(p.vel.x, p.vel.z);
    const cap = m > 0.06 ? K.top : Math.max(top, damp(sp, top, 0.35, dt)), k = sp > cap ? cap / sp : 1; p.vel.x *= k; p.vel.z *= k;
  },
  /* a blow struck on the ice does not stop the feet: you slide on through it, and may still turn a little */
  slide(p, vx, vz, dt, wx, wz) { const k = Math.exp(-0.22 * dt); p.vel.x = vx * k + wx * 3 * dt; p.vel.z = vz * k + wz * 3 * dt; },
  /* how the legs go (actors/anim.js): a push from one foot and then the other while you are driving on, and both feet down
     when you are only sliding. A push is heard, and so are the edge on the ice and the sheet giving under it */
  stride(p, sp, dt, on) {
    const q = p.skate; if (!q) return; const drive = q.has && p.grounded && p.mode === 'move' && !(p.iceDown > 0.06 && sp > UISCE.skate.pace + 1);
    q.k = damp(q.k, drive ? 1 : 0, 5, dt); q.low = clamp(sp / 13, 0, 1); q.sp = sp; const was = q.ph; q.ph = (q.ph + dt / lerp(1.35, 0.98, q.low) * (q.k > 0.15 ? 1 : 0)) % 1;
    if (drive && q.k > 0.4) for (const at of [0.44, 0.94]) if ((was < at && q.ph >= at) || (was > q.ph && at > was)) { G.sound?.play('skate_push', { vol: 0.4 + 0.45 * q.low, pitch: at < 0.5 ? 1 : 1.1, at: p.pos }); Looks.carve(p, at < 0.5 ? 1 : -1); }
    if (p.grounded && sp > 0.8) { { const w = on ? q.thin || 0 : 0; G.sound?.hold('skate', clamp(sp / 9, 0.12, 1) * (on ? 1 : 0.7) * (1 - 0.55 * w) * (w ? 0.35 + 0.65 * q.gut : 1), clamp(sp / 20 + 0.7 * w, 0, 1.3)); } q.far = (q.far || 0) + sp * dt; if (q.far > (q.next || 2)) { q.far = 0; q.next = (on ? 1.6 : 3) + Math.random() * 3.2; G.sound?.play('ice_crack', { vol: (on ? 0.5 : 0.3) * (0.6 + 0.4 * Math.random()), pitch: 0.7 + 0.6 * Math.random(), at: p.pos }); } }
  },
  ice(p, z, dt) {
    if (p.skate && this.rough(p)) { const q = p.skate; if (q.flung && p.grounded) { q.flung = false; this.rooster(p, 40, 1.5); say('step_water', p.pos, 0.9); } if (p.grounded && !p.deck) { const v = Math.hypot(p.vel.x, p.vel.z); q.thrown = (q.thrown || 0) + dt * (Math.max(0, v - 11) * 60 + Math.max(0, Math.abs(q.edge || 0) - 0.1) * v * 80); if (q.thrown >= 1) { const n = Math.min(40, Math.floor(q.thrown)); q.thrown %= 1; this.rooster(p, n, 0.55 + v / 40); } } }
    if (p.mode === 'down' || p.mode === 'rest' || p.mode === 'ride' || p.zone !== 'vale' && !z.open) { this.icy(false); return; }
    const on = p.grounded && p.pos.y <= waterTop(z, p.pos.x, p.pos.z) + 0.08, sp = Math.hypot(p.vel.x, p.vel.z), K = UISCE.skate; this.waning(p, dt, on); this.stride(p, sp, dt, on);
    if (p.grounded && (on || sp > 0.6)) { if (!this.free) p.mp = clamp(p.mp - (on ? K.water * (this.rough(p) ? clamp(1 + (p.skate ? p.skate.slope || 0 : 0) * UISCE.sea.toll, UISCE.sea.least, UISCE.sea.most) : 1) : K.land) * dt, 0, Math.max(p.mp, p.mpMax)); p.mpT = G.t; if (on || !(p.iceDown > 0.35)) Looks.plates(p, on, sp); /* (a sheet lies level: down a steep one it stood up before the eye; Session 3809) */ if (p.mp <= 0) { this.icy(false); this.iceOut = true; G.emit('nomp'); } }
  },
  /* the wave has gone out, or another is begun: whoever it carries is let go of. (Cast again while the first still ran, the first was
     forgotten and never told to stop, and carried its soldiers over the bay for as long as they lived: his note of 25 Dec) */
  spent() { const w = this.wave; if (w) w.on = false; this.wave = null; },
  pour(p, yaw) { this.spent(); const dx = -Math.sin(yaw), dz = -Math.cos(yaw); this.wave = { on: true, x: p.pos.x + dx * 1.2, z: p.pos.z + dz * 1.2, y: p.pos.y, dx, dz, d: 0, hit: new Set(), zone: p.zone }; G.sound?.play('step_water', { vol: 1.6, pitch: 0.5 }); G.sound?.play('spell_cast', { vol: 0.8, pitch: 0.7 }); G.cam?.shake(0.3); },
  rollWave(dt) {
    const w = this.wave, V = UISCE.wave, p = G.player; w.d += V.speed * dt; if (w.d > V.far || w.zone !== G.zone) { this.spent(); return; }
    for (const f of [...G.foes]) {
      if (!alive(f) || w.hit.has(f)) continue; const rx = f.pos.x - w.x, rz = f.pos.z - w.z, al = rx * w.dx + rz * w.dz, sd = Math.abs(rx * -w.dz + rz * w.dx); if (sd > V.wide + f.radius || al > w.d + 0.9 || al < w.d - 2.2) continue;
      w.hit.add(f); const how = strike(p, f, { name: 'wave', word: true, ours: true, skill: 'arcana', dmg: V.dmg, post: 2, big: true, stop: 0.03, unblockable: true }, { n: ++p.swingN, charge: 1 }, f.centre(new V3()), f.pos.x - w.dx, f.pos.z - w.dz); if (how !== 'hit' || f.dead) continue;
      this.chill(f, UISCE.chill.wave); if (this.fling(f, w.dx, w.dz, V.speed, 2.5, { force: true })) { const b = of(f).b; b.wave = w; b.carry = (V.far - w.d) / V.speed + 0.1; }
    }
  },

  /* ---- wind: the whirlwind, which holds what it gathers and lifts a glider */
  spin(p, at) {
    if (!this.pay(GAOTH.whirl.cost)) { say('deny'); return; } this.whirlEnd(); const W = GAOTH.whirl;
    this.whirl = { x: at.x, y: at.y, z: at.z, t: 0, zone: p.zone, lift: { id: 'whirl', zone: p.zone, x: at.x, z: at.z, r: W.lift, core: 0.85, tall: W.tall, base: at.y, rise: 11, hold: 9, room: true } }; LIFTS.push(this.whirl.lift); Looks.whirl(this.whirl); G.sound?.play('gust_big', { vol: 1.3, pitch: 0.75, at }); G.cam?.shake(0.25);
  },
  gather(w, dt) {
    const W = GAOTH.whirl; if (w.zone !== G.zone) { this.whirlEnd(); return; }
    for (const f of G.foes) {
      if (!alive(f)) continue; const q = of(f), d = flat(f, w.x, w.z); if (q.hold || d > W.r + f.radius || Math.abs(f.pos.y - w.y) > 7) continue;
      if (heavyKind(f)) { const k = Math.min(1, dt * 1.6); if (d > 2.5) { f.pos.x += (w.x - f.pos.x) / d * 3.2 * dt; f.pos.z += (w.z - f.pos.z) / d * 3.2 * dt; } f.act = f.act && f.act.t < 0.1 ? null : f.act; f.post += f.postMax * 0.12 * k; f.postT = G.t; continue; }
      if (!this.fling(f, 0, 0, 0, 3, { force: true })) continue; const b = q.b; b.orbit = w; b.a = Math.atan2(f.pos.z - w.z, f.pos.x - w.x); b.rad = Math.max(d, 0.8); b.to = 1.5 + ((f.pos.x * 7.13 + f.pos.z * 3.7) % 1 + 1) % 1 * 1.6; b.up = 1.6 + ((f.pos.x * 3.31 + f.pos.z * 5.9) % 1 + 1) % 1 * 2; b.h = 0.2; f.aggro(true);
    }
  },
  whirlEnd() {
    const w = this.whirl; if (!w) return; this.whirl = null; const i = LIFTS.indexOf(w.lift); if (i >= 0) LIFTS.splice(i, 1); Looks.whirl(null);
    for (const f of G.foes) { const q = f.sch, b = q && q.b; if (!q || !q.hold || !b || b.orbit !== w) continue; b.orbit = null; b.vx = -Math.sin(b.a) * 4; b.vz = Math.cos(b.a) * 4; f.vel.set(b.vx, 1.5, b.vz); }
  },

  /* ---- shadow: the step */
  shadowStep(p, yaw, has) {
    const K = SCATH.step, z = Zones[p.zone]; if (G.t - this.stepAt < K.wait || p.wet > 1) return; const l = this.dark ? 0 : lightAt(p), cost = lerp(K.dark, K.lit, l); if (!this.pay(cost)) { say('deny'); return; }
    let to = null, back = null; const t = p.target || p.assist(yaw, K.far);
    if (t && !t.dead && p.dist(t) < K.far + 1 && (!has || Math.abs(angDelta(yaw, p.yawTo(t))) < 0.7) && z.sight(p.pos.x, p.pos.y + 1.2, p.pos.z, t.pos.x, t.pos.y + t.height * 0.7, t.pos.z)) { const r = t.radius + 1.15; const x = t.pos.x - t.fx * r, zz = t.pos.z - t.fz * r, y = z.groundAt(x, zz, t.pos.y + 1); if (Math.abs(y - t.pos.y) < 1.2 && !z.blocked(x, y + 1, zz, 0.3)) { to = _b.set(x, y, zz); back = t; } }
    if (!to) { /* the way you are going, till something solid or a rise too tall to walk up */ const dx = -Math.sin(yaw), dz = -Math.cos(yaw); let x = p.pos.x, y = p.pos.y, zz = p.pos.z; for (let d = 0; d < K.far; d += 0.4) { const X = x + dx * 0.4, Z = zz + dz * 0.4, g = topAt(z, X, Z, y + 0.7); if (z.blocked(X, Math.max(y, g) + 1, Z, 0.3) || Math.max(y, g) - y > 0.6 || Math.abs(X) > 1000 || Math.abs(Z) > 1000) break; y = p.grounded && y - g < 0.8 ? g : Math.max(y, g); x = X; zz = Z; } to = _b.set(x, y, zz); }
    this.stepAt = G.t; Looks.murk(p.centre(_c), 30, 1.1); Looks.streakDark(p.pos, to); p.pos.copy(to); p.vel.multiplyScalar(0.2); if (back) { p.yaw = p.yawTo(back); p.armed = true; p.combatT = G.t; back.lastSeen = 0; } p.upT = Math.max(p.upT || 0, G.t + 0.15); p.anim.started = false; Looks.murk(p.centre(_c), 30, 1.1); G.sound?.play('shade', { vol: 1, pitch: 1.5 });
    const L = SCATH.lost; for (const f of G.foes) if (alive(f) && f.ai === 'fight' && p.dist(f) < L.r) this.disorient(f, heavyKind(f) ? L.big : L.secs);
  },

  /* ---- light: a pane to stand on */
  putPane(p, z) {
    if (p.grounded) { G.emit('note', 'The pane is put under you in the air: jump, then press V.'); say('deny'); return; } if (!this.pay(SOLAS.pane.cost)) { say('deny'); return; } this.unpane();
    const H = SOLAS.pane.half, y = p.pos.y - 0.12 - Math.max(0, -p.vel.y) * 0.02; const f = z.floor(p.pos.x + p.vel.x * 0.05, p.pos.z + p.vel.z * 0.05, H, H, p.yaw, y); this.pane = { f, zone: z, x: f.x, y, z: f.z, yaw: p.yaw, until: G.t + SOLAS.pane.secs, t0: G.t }; if (p.gliding) p.glideOut = true; p.vel.x *= 0.3; p.vel.z *= 0.3; G.sound?.play('spell_hit', { vol: 0.6, pitch: 1.9 });
  },
  unpane() { const q = this.pane; if (!q) return; this.pane = null; const i = q.zone.floors.indexOf(q.f); if (i >= 0) q.zone.floors.splice(i, 1); },
};
