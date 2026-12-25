/* global THREE */
// The six schools' powers, a first version to be played (Session 3595). Michael, 25 Dec 2026, of the set laid out with them in
// chat: "I also would really want to see playtests of all of the magical spells/abilities we defined above. I want to
// test these and see if they're really what I'd want." So every one of them is here, rough, behind test links
// (`?jump=schools` and its fellows, game/jumps.js), and nothing of it is in the ordinary game: `S.c.schools` is set by
// those links alone, and without it `G.schools` is null and every hook in the game's own files is passed over.
//
// Each school gives three things: a power on the weapon in your hand, a way of moving, and one big act.
//   What is decided (25 Dec 2026): "Let's go with stamina for basics, magicka for magic", with weaker darts and a slower
//   recovery for a staff or a wand; and "yes, no recharge" for a plain staff or wand.
//   What is a first guess: everything else in this file, every number and every draft word.
//
// How a foe is held: one that is thrown, washed away or in the whirlwind is not stepped by its own `update` but by the
// `hold` on its state here (`of(f)`); one that is chilled is stepped at a slower clock; one that is frozen is not
// stepped at all. So nothing of a foe's own mind had to be changed. What it all looks like is fx/schoolfx.js, and the
// practice field with its panel is game/schoolfield.js.
import { G, say } from './ctx.js';
import { S, ITEMS } from './state.js';
import { Input } from '../core/input.js';
import { MOVES } from './moves.js';
import { strike } from './combat.js';
import { Shots } from './shots.js';
import { LIFTS } from './lifts.js';
import { Zones } from '../world/collide.js';
import { waterAt } from '../world/land.js';
import { lightAt } from '../actors/foes.js';
import { clamp, damp, lerp, smooth, angDelta } from '../core/util.js';
import { Looks } from '../fx/schoolfx.js';
import { Field } from './schoolfield.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3();
export const ORDER = ['tine', 'uisce', 'cloch', 'gaoth', 'scath', 'solas'];
/* the colour each is seen in, as HDR */
export const HUE = { tine: [3.0, 1.05, 0.22], uisce: [0.55, 1.5, 2.5], cloch: [1.5, 1.05, 0.6], gaoth: [1.5, 1.7, 1.75], scath: [0.75, 0.25, 1.5], solas: [2.7, 2.3, 1.3] };

/* ---- the numbers, all of them first guesses */
/* stamina for a staff's quick blows and its ward; a dart's harm beside today's (0.55 of a light blow, from 0.8); and how
   fast magicka comes back with a staff or a wand in the hand, a second (it is 20 in the ordinary game) */
export const BASICS = { stam: 9, dart: 0.55 / 0.8, rate: 5 };
export const HIT = 6, WAIT = 30;          /* the magicka a lit weapon spends on a blow; the wait all big acts share */
export const TINE = { reach: { dagger: 5.5, great: 7.5, any: 6.5 }, near: 2.3, arc: 1.15, part: 0.55, burn: 3, tick: 2, burst: 2.2, patch: 2.2, patchT: 5, leap: 7,
  fly: { speed: 35, dive: 9, cost: 25, climb: 25, start: 24, keep: 12, hug: 0.9 }, crash: { least: 30, reach: 45, air: 90, r: 3, more: 4, dmg: 1.4, dmgMore: 3.2 } };
export const UISCE = { chill: { light: 0.34, heavy: 0.5, snap: 0.2, full: 0.36, burst: 0.5, bolt: 0.62 }, slow: 0.5, frozen: 2.5, shatter: 2.5, after: 6, keep: 2.5, thaw: 0.25,
  skate: { pace: 11.5, fast: 13.5, top: 24, push: 15, slope: 19, turn: 2.6, water: 5, land: 3 }, wave: { cost: 45, wide: 3.6, far: 24, speed: 14, dmg: 0.9 } };
export const CLOCH = { post: 7, open: 1.3, kneel: { cost: 45, r: 12, secs: 2.6, big: 0.7 } };
export const GAOTH = { out: 13, up: 6.5, again: 6, wall: 12, whirl: { cost: 45, reach: 18, r: 8.5, secs: 5, tall: 45, lift: 6 } };
export const SCATH = { after: 0.3, part: 0.5, step: { far: 12, lit: 20, dark: 8, wait: 0.35 }, dark: { cost: 45, secs: 8, know: 2 } };
export const SOLAS = { blind: 3, r: 7, pane: { cost: 15, secs: 4, half: 1.15 }, dome: { cost: 45, r: 4.5, secs: 8 } };
const LIFT_HANG = 0.95;

const CAST = { ...MOVES.cast, fire: undefined };
const of = (f) => f.sch || (f.sch = { chill: 0, chillT: -9, ice: 0, after: 0, burn: 0, burnT: 0, flung: -9, blind: 0, know: -9, hold: null });
const heavyKind = (f) => f.boss || (f.mass || 1) >= 3 || f.type === 'bear' || f.type === 'troll' || f.type === 'warden';
const alive = (f) => !f.dead && !f.gone && f.zone === G.zone;
const human = (f) => typeof f.anim.hold === 'function';
const flat = (f, x, z) => Math.hypot(f.pos.x - x, f.pos.z - z);
const waterTop = (z, x, zz) => (z.open ? waterAt(x, zz) : -1e9);
/* the top of what is under a point: the ground, or the water over it */
const topAt = (z, x, zz, y) => Math.max(z.groundAt(x, zz, y), waterTop(z, x, zz));

export const Schools = {
  basics: BASICS, sel: 'tine', lit: null, free: false, bigAt: -99, aim: null, queue: [], patches: [], wave: null, whirl: null, dark: 0, dome: null, pane: null, pw: null, stepAt: -9, was: false,
  init(scene, ui) { G.schoolsOf = this; Looks.init(scene); Field.init(this, ui);
    /* a perfect parry with light on the weapon blinds those who stand near */
    G.on('parry', (tgt) => { if (!G.schools || tgt !== G.player || this.lit !== 'solas' || !this.pay(HIT)) return; const p = tgt;
      Looks.flash(p.pos.x, p.pos.y + 1.3, p.pos.z, SOLAS.r); G.sound?.play('spell_hit', { vol: 0.8, pitch: 1.6 });
      for (const f of G.foes) if (alive(f) && p.dist(f) < SOLAS.r + f.radius && Zones[p.zone].sight(p.pos.x, p.pos.y + 1.4, p.pos.z, f.pos.x, f.pos.y + f.height * 0.8, f.pos.z)) this.blind(f); });
  },
  rows() { return Field.rows(); },
  /* ---- the pool */
  pay(n) { const p = G.player; if (this.free) return true; if (p.mp < n) { G.emit('nomp'); return false; } p.mp -= n; p.mpT = G.t; return true; },
  ready() { return this.free || G.t - this.bigAt >= WAIT; },
  waits() { return this.free ? 0 : Math.max(0, WAIT - (G.t - this.bigAt)); },
  pick(id) { this.lit = this.sel === id && this.lit === id ? null : id; this.sel = id; this.aim = null; Looks.mark(null); if (id !== 'uisce') this.icy(false); say('ui_tick'); if (this.lit) { G.player.armed = true; G.player.combatT = G.t; } },
  /* whole again, and nothing of any power left in the world: another telling begins, or the links' own key is pressed */
  clear() {
    const p = G.player; this.queue.length = 0; this.patches.length = 0; this.wave = null; this.whirlEnd(); this.dark = 0; this.dome = null; this.unpane(); this.aim = null; this.bigAt = -99;
    for (const f of G.foes) if (f.sch) { this.colour(f, true); f.sch = null; }
    if (p) { if (this.pw) this.ended(p); p.missile = false; p.borne = false; p.icy = false; this.unrink(); }
    Looks.clear();
  },
  leave() { this.clear(); this.lit = null; this.sel = 'tine'; this.free = false; },

  /* ---- every body's step, in place of the plain loop in main.js */
  step(dt) {
    if (G.player.icy) this.rinkUnder(G.player, dt);
    for (const a of [...G.actors]) {
      const q = a.sch; if (!q || a.dead || a === G.player) { a.update(dt); continue; }
      if (q.hold) { q.hold(a, q, dt); continue; }
      if (q.ice > G.t) { a.vel.set(0, 0, 0); a.tickBody(dt); continue; }
      a.update(q.chill > 0.02 ? dt * (1 - UISCE.slow * q.chill) : dt);
    }
    if (dt > 0) this.tick(dt);
  },
  /* asked every frame, whether or not any of this is on (game/play.js): the looks, the keys, and the end of it */
  update(dt, real) {
    if (!G.schools) { if (this.was) { this.was = false; this.leave(); Field.show(false); } return; }
    if (!this.was) { this.was = true; this.leave(); Field.begin(); Field.show(true); }
    const I = Input;
    if (G.control && !G.paused && !G.talking && !G.panelOpen) {
      for (let i = 0; i < 6; i++) if (I.pressed('school' + (i + 1))) this.pick(ORDER[i]);
      if (I.pressed('schoolNext')) { this.lit = null; this.pick(ORDER[(ORDER.indexOf(this.sel) + 1) % 6]); }
      Field.keys(I);
    }
    Looks.update(this, dt); Field.update(this, real);
  },

  tick(dt) {
    const p = G.player, zone = Zones[p.zone]; if (this.free) p.mp = p.mpMax;
    if (this.queue.length) { const now = this.queue.filter((q) => q.at <= G.t); if (now.length) { this.queue = this.queue.filter((q) => q.at > G.t); for (const q of now) q.fn(); } }
    if (this.pw && p.mode !== 'power') this.ended(p);   /* struck out of the air */
    if (p.dead) { this.icy(false); this.aim = null; Looks.mark(null); }
    this.lash(p);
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
    /* the dark: whoever you have not just struck has lost you, and goes back to its idling where it stands */
    if (this.dark && G.t > this.dark) { this.dark = 0; G.sound?.play('still', { vol: 0.5 }); }
    if (this.dark) for (const f of G.foes) if (alive(f) && (f.ai === 'fight' || f.ai === 'return') && this.unseen(f) && !of(f).hold) this.lose(f);
    if (this.dome) { const m = this.dome; if (G.t > m.until) this.dome = null; else for (const f of G.foes) if (alive(f) && !of(f).hold) { const d = flat(f, m.x, m.z), lim = SOLAS.dome.r + f.radius; if (d < lim && Math.abs(f.pos.y - m.y) < 5) { const k = d > 0.05 ? (lim - d) / d : 0; f.pos.x += (f.pos.x - m.x) * k * Math.min(1, dt * 14); f.pos.z += (f.pos.z - m.z) * k * Math.min(1, dt * 14); } } }
    if (this.pane) { const q = this.pane; if (G.t > q.until) this.unpane(); else if (p.grounded && Math.abs(p.pos.y - q.y) < 0.12 && Math.abs(p.pos.x - q.x) < SOLAS.pane.half + 0.2 && Math.abs(p.pos.z - q.z) < SOLAS.pane.half + 0.2) p.mpT = G.t; /* a pane is no ground to get your breath on */ }
    if (p.icy) this.ice(p, zone, dt);
  },
  later(t, fn) { this.queue.push({ at: G.t + t, fn }); },
  /* a hand thrown out, and what it does a quarter of a second after; in the air it is done at once */
  gesture(p, fn) { p.armed = true; p.combatT = G.t; if (p.grounded) { p.startMove(CAST); p.mode = 'attack'; p.block = false; this.later(0.28, fn); } else fn(); },

  /* ---- what a foe is under */
  foe(f, q, dt) {
    if (f.dead) { if (q.ice || q.chill || q.burn) { if (q.ice > G.t) Looks.shatter(f); q.ice = 0; q.chill = 0; q.burn = 0; this.colour(f, true); } q.hold = null; return; }
    if (q.burn > G.t) { q.burnT += dt; if (q.burnT >= 0.7) { q.burnT -= 0.7; this.sear(f, TINE.tick); if (f.dead) return; } Looks.flames(f, dt); } else q.burnT = 0;
    if (q.ice && q.ice <= G.t) { q.ice = 0; q.after = G.t + UISCE.after; q.chill = 0; Looks.thaw(f); f.mode = 'move'; f.cool = 0.6; f.aggro(true); }
    if (!q.ice && q.chill > 0 && G.t - q.chillT > UISCE.keep) q.chill = Math.max(0, q.chill - UISCE.thaw * dt);
    if (q.chill > 0.05 && !q.ice) Looks.frost(f, q.chill, dt);
    if (q.blind > G.t && !q.ice && !q.hold) { if (f.mode !== 'stagger') { f.act = null; f.block = false; f.mode = 'hurt'; f.mt = Math.max(f.mt, q.blind - G.t); } f.yaw += Math.sin(G.t * 2.1 + f.pos.x) * 0.9 * dt; Looks.dazzled(f, dt); }
    this.colour(f);
  },
  colour(f, off) {
    const u = f.rig && f.rig.mesh.material.userData, q = f.sch; if (!u || !u.tint) return; q.tint0 = q.tint0 || u.tint.value.clone();
    const k = off ? 0 : q.ice > G.t ? 1 : q.chill * 0.7; u.tint.value.setRGB(lerp(q.tint0.r, 0.62, k), lerp(q.tint0.g, 1.05, k), lerp(q.tint0.b, 1.7, k));
  },
  /* harm with no blow in it: a burn, a fall, a wall */
  sear(f, dmg, kx = 0, kz = 0) {
    if (f.dead) return; dmg = Math.max(1, Math.round(dmg)); f.hp -= dmg; f.hpShown = G.t; f.centre(_a); _a.y += 0.5; G.fx?.number(_a, dmg, 'hit dull');
    if (f.hp <= 0) f.onDie(G.player, kx, kz); else if (f.ai !== 'fight' && !this.dark) f.aggro(true);
  },
  burn(f) { const q = of(f); q.burn = G.t + TINE.burn; if (q.chill && !q.ice) q.chill = Math.max(0, q.chill - 0.3); },
  chill(f, n) {
    const q = of(f); if (q.ice > G.t) return; if (G.t < q.after) n *= 0.5; q.burn = 0; q.chill = Math.min(heavyKind(f) ? 0.8 : 1, q.chill + n); q.chillT = G.t;
    if (q.chill >= 1) { q.ice = G.t + UISCE.frozen; f.act = null; f.block = false; f.release?.(); f.vel.set(0, 0, 0); Looks.freeze(f, UISCE.frozen); G.sound?.play('spell_hit', { vol: 0.7, pitch: 2.1, at: f.pos }); }
  },
  blind(f) { const q = of(f); if (q.ice > G.t) return; q.blind = G.t + (heavyKind(f) ? 1.2 : SOLAS.blind); f.release?.(); f.act = null; f.block = false; f.mode = 'hurt'; f.mt = q.blind - G.t; f.reelT = q.blind; },
  lose(f) { f.release?.(); f.ai = 'idle'; f.act = null; f.mode = 'move'; f.notice = 0; f.heardAt = null; f.sees = false; f.woke = true; if (G.boss === f) G.boss = null; },
  unseen(e) { return !!this.dark && !(e.sch && e.sch.know > G.t); },

  /* ---- a blow, as combat.js resolves it */
  /* a dome turns whatever is struck from outside it at one who stands inside */
  stops(att, tgt, def, pt) {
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
    if (q.ice > G.t && (def.big || def.heavy) && !def.echo) { k = UISCE.shatter; q.shat = true; }
    return k;
  },
  school(def) { return def.ours ? null : def.shot || def.word || def.spell ? def.school || null : this.lit; },
  /* stone goes through a guard: a light blow opens it, and a heavy one takes the shield off the arm */
  breaks(tgt, def, a, pt) {
    const far = def.shot || def.word; if (this.school(def) !== 'cloch' || (far && !def.big && !def.heavy && !def.burst)) return false;
    if (!far) { if (!this.pay(HIT)) return false; a.paid = tgt; }
    tgt.block = false; Looks.stone(pt, 26); say('boss_slam', pt, 0.45); G.cam?.shake(0.25);
    if (!this.unshield(tgt, def, a)) of(tgt).opened = true;
    return true;
  },
  unshield(f, def, a) { if (!f.shielded || !(def.big || def.heavy || (a.charge || 1) > 1.3)) return false; f.shielded = false; f.block = false; if (human(f)) f.anim.hold(f.anim.item, null); G.emit('note', 'Shield broken', 'skill'); return true; },
  /* what follows a blow of yours that landed */
  landed(tgt, def, a, pt, kx, kz) {
    const q = of(tgt), id = this.school(def), far = def.shot || def.word, big = !!(def.big || def.heavy);
    if (q.shat) { q.shat = false; q.ice = 0; q.chill = 0; q.after = G.t + UISCE.after; Looks.shatter(tgt); this.colour(tgt); say('parry', pt, 0.8); G.sound?.play('spell_hit', { vol: 0.9, pitch: 1.8, at: pt }); G.hitstop = Math.max(G.hitstop, 0.1); if (!tgt.dead) tgt.onStagger(1.2); return; }
    if (!id || tgt.dead && id !== 'scath') return;
    if (id === 'tine') { if (far || a.lash) this.burn(tgt); return; }
    if (id === 'uisce') { if (!far && !this.pay(HIT)) return; this.chill(tgt, far ? (def.burst ? UISCE.chill.burst : def.heavy ? UISCE.chill.bolt : def.big ? UISCE.chill.full : UISCE.chill.snap) : big ? UISCE.chill.heavy : UISCE.chill.light); return; }
    if (id === 'cloch') {
      if (!far && a.paid !== tgt && !this.pay(HIT)) return; Looks.stone(pt, 12); this.unshield(tgt, def, a);   /* a heavy blow takes it whether or not it was up */
      if (def.burst) { if (heavyKind(tgt)) this.press(tgt, 0.35); else tgt.onStagger(1.6); return; }
      if (q.opened) { q.opened = false; if (!heavyKind(tgt)) { tgt.onStagger(CLOCH.open); return; } }
      this.press(tgt, 0, CLOCH.post * (def.post || 1)); return;
    }
    if (id === 'gaoth') { if (far ? !(big || def.burst) : !big || !this.pay(HIT)) return; this.fling(tgt, kx, kz, GAOTH.out * (def.heavy ? 1.35 : 1), GAOTH.up); return; }
    if (id === 'scath') { if (far || !this.pay(HIT)) return; this.echo(tgt, def, a); return; }
    if (id === 'solas' && far && q.mid) { Looks.flash(tgt.pos.x, tgt.pos.y + tgt.height * 0.8, tgt.pos.z, 1.6); this.blind(tgt); }
  },
  press(f, part, n = 0) { f.post += f.postMax * part + n; f.postT = G.t; if (f.post >= f.postMax && f.mode !== 'stagger') f.onStagger(f.staggerDur || 2); },
  /* what a held cast and an arrow carry when they leave (game/play.js): the held cast is paid for already */
  cast(d) { return this.lit ? { school: this.lit, color: HUE[this.lit], ...(d && d.burst ? { burst: d.burst * 1.9 } : {}) } : null; },
  arrow(d) { return this.lit && !d.crit && this.pay(HIT) ? { school: this.lit, color: HUE[this.lit] } : null; },
  /* and what is done where it came down: on `o`, or on whatever stopped it */
  fell(s, o) {
    const d = s.def, id = d.school, zone = Zones[s.zone]; if (d.ours) return;
    if (id === 'tine') {
      if (d.burst) { const y = zone.groundAt(s.p.x, s.p.z, s.p.y + 0.6); if (s.p.y - y < 2.5) this.patches.push({ x: s.p.x, y, z: s.p.z, r: TINE.patch, t: 0, n: 0, zone: s.zone }); Looks.fireburst(s.p, 1.3); }
      else if (d.heavy) { if (!o || d.leapt) return; let best = null, bd = TINE.leap; for (const f of G.foes) { if (f === o || !alive(f)) continue; const e = o.dist(f); if (e < bd) { bd = e; best = f; } } if (best) { const from = o.centre(new V3()), to = best.centre(new V3()); _d.copy(to).sub(from).setLength(o.radius + 0.35); from.add(_d); Shots.loose(G.player, from, Shots.aim(from, to, 20, new V3(), 0), { ...d, dmg: d.dmg * 0.6, post: d.post * 0.5, leapt: true, big: false }, s.charge); say('dart', from, 0.8); } }
      else { this.around(s.p.x, s.p.y, s.p.z, TINE.burst, { name: 'fire arrow', dmg: d.dmg * 0.5 * s.charge, post: 0.6 }, o); Looks.fireburst(s.p, 1); say('spell_hit', s.p, 0.6); }
    } else if (id === 'uisce') Looks.ice(s.p, d.burst ? 26 : 12); else if (id === 'cloch') Looks.stone(s.p, d.burst ? 26 : 12); else if (id === 'gaoth') Looks.gust(s.p, d.burst ? 1.6 : 0.8); else if (id === 'scath') Looks.murk(s.p, d.burst ? 26 : 12, 0.7);
  },
  /* fire's harm to everything of theirs about a point, but one: and it burns */
  around(x, y, z, r, def, but, out = 0) {
    const p = G.player, n = ++p.swingN; let hit = 0;
    for (const f of [...G.foes]) { if (!alive(f) || f === but || flat(f, x, z) > r + f.radius || y < f.pos.y - r || y > f.pos.y + f.height + r) continue; const how = strike(p, f, { word: true, ours: true, skill: 'arcana', stop: 0.03, ...def }, { n, charge: 1 }, f.centre(new V3()), x, z); hit++; if (how !== 'hit' || f.dead) continue; this.burn(f); if (out) { const l = flat(f, x, z) || 1; this.fling(f, (f.pos.x - x) / l, (f.pos.z - z) / l, out, 5.5); } }
    return hit;
  },

  /* ---- fire on a blade: the lash */
  lash(p) {
    const a = p.act; if (this.lit !== 'tine' || !a || a.def.word || a.def.shot || a.def.noHit || !a.def.hit) return;
    const d = a.def; if (a.lash === undefined && a.t >= d.hit[0] - 0.07) { if (!p.anim.blade(_a, _b)) { a.lash = null; return; } a.lash = this.pay(HIT) ? { hit: false } : null; if (a.lash) { const w = ITEMS[S.c.equip.weapon], h = w && w.hand; a.lash.reach = (TINE.reach[h] || TINE.reach.any) * (d.big || a.charge > 1.3 ? 1.15 : 1); Looks.whip(a, a.lash.reach); G.sound?.play('spell_cast', { vol: 0.5, pitch: 0.75, at: p.pos }); } }
    if (!a.lash || a.lash.hit || a.t < lerp(d.hit[0], d.hit[1], 0.6)) return; a.lash.hit = true;
    const zone = Zones[p.zone], n = ++p.swingN;
    for (const f of [...G.foes]) {
      if (!alive(f) || a.hit.has(f)) continue; const dx = f.pos.x - p.pos.x, dz = f.pos.z - p.pos.z, l = Math.hypot(dx, dz) || 1, edge = l - f.radius;
      if (edge > a.lash.reach || edge < TINE.near - 0.5 || Math.abs(f.pos.y - p.pos.y) > 2.6 || (dx * p.fx + dz * p.fz) / l < Math.cos(TINE.arc)) continue;
      if (!zone.sight(p.pos.x, p.pos.y + 1.2, p.pos.z, f.pos.x, f.pos.y + f.height * 0.6, f.pos.z)) continue;
      a.hit.add(f); if (strike(p, f, { name: 'lash', word: true, ours: true, skill: 'arcana', dmg: d.dmg * TINE.part, post: d.post * 0.5, stop: 0.03 }, { n, charge: a.charge }, f.centre(new V3())) === 'hit' && !f.dead) this.burn(f);
      Looks.fireburst(f.centre(_a), 0.5);
    }
  },

  /* ---- shadow on a blade: the echo, the same blow again a moment later out of the dark */
  echo(tgt, def, a) {
    const p = G.player; Looks.double(p, SCATH.after);
    this.later(SCATH.after, () => { if (!alive(tgt) || p.dead || p.dist(tgt) > 5 + tgt.radius) return; const pt = tgt.centre(new V3()); strike(p, tgt, { ...def, name: 'echo', dmg: def.dmg * SCATH.part, post: (def.post || 1) * SCATH.part, big: false, ours: true, echo: true, stop: 0.03 }, { n: ++p.swingN, charge: a.charge }, pt); Looks.murk(pt, 14, 0.5); });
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
        const w = b.wave; if (w && w.on) { b.vx = w.dx * UISCE.wave.speed; b.vz = w.dz * UISCE.wave.speed; f.vel.y = clamp((topAt(z, f.pos.x, f.pos.z, f.pos.y + 1) + 0.7 - f.pos.y) * 7, -5, 6); f.grounded = false; } else if (w) { b.wave = null; b.vx *= 0.45; b.vz *= 0.45; }
        f.vel.x = b.vx; f.vel.z = b.vz; const px = f.pos.x, pz = f.pos.z, want = Math.hypot(b.vx, b.vz) * dt; sp = -f.vel.y; f.physics(dt);
        if (!f.grounded && want > 0.03 && Math.hypot(f.pos.x - px, f.pos.z - pz) < want * 0.35) { b.vx = b.vz = 0; if (!b.walled) { b.walled = true; say('body_land', f.pos, 0.9); G.cam?.shake(0.25); G.fx?.dust(f.centre(_a), 6); Schools.sear(f, GAOTH.wall); } }
        if (f.grounded || f.wet > 0.8) { b.phase = 'lie'; b.t = 0; if (f.wet > 0.6) say('step_water', f.pos, 1); else { say('body_land', f.pos, clamp(0.5 + sp / 20, 0.5, 1)); G.fx?.dust(f.pos, 8); const hurt = Math.max(0, sp - 4) * 1.7; if (hurt >= 1 && !f.dead) Schools.sear(f, hurt); } }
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
    if (I.pressed('power')) {
      if (id === 'tine') { if (p.grounded) { G.emit('note', 'Fire’s flight begins in the air: jump or glide, then hold V.'); say('deny'); return true; } if (this.free || p.mp >= TINE.fly.start) { this.fly(p); return true; } G.emit('nomp'); say('deny'); return true; }
      if (id === 'uisce') { if (p.icy) this.icy(false); else if (this.free || p.mp > 4) this.icy(true); else G.emit('nomp'); return true; }
      if (id === 'scath') { this.shadowStep(p, has ? Math.atan2(-wx, -wz) : G.cam.yaw, has); return true; }
      if (id === 'solas') { this.putPane(p, zone); return true; }
      G.emit('note', id === 'cloch' ? 'Stone’s way of moving is the great jump: hold jump, let go.' : 'Wind’s way of moving is the sprint: hold sprint and run. Hold jump in the air to glide.'); return true;
    }
    /* fire and wind ask for a spot: held, it is marked; let go, it is done. The others are done at the press */
    if (I.pressed('spell')) { I.clear('spell'); if (!this.ready()) { G.emit('note', 'Big act: ready in ' + Math.ceil(this.waits()) + ' s'); say('deny'); return true; } if (id === 'tine' || id === 'gaoth') { if (!this.free && p.mp < (id === 'tine' ? TINE.crash.least : GAOTH.whirl.cost)) { G.emit('nomp'); say('deny'); return true; } this.aim = { id, at: new V3() }; } else { this.act(id, p); return true; } }
    if (this.aim) {
      if (this.aim.id !== id || p.mode !== 'move') { this.aim = null; Looks.mark(null); return false; }
      const crash = id === 'tine'; this.spot(p, crash ? (this.high(p) ? TINE.crash.air : TINE.crash.reach) : GAOTH.whirl.reach, this.aim.at); Looks.mark(this.aim.at, crash ? this.blastR(p) : GAOTH.whirl.r, id);
      if (!I.down('spell')) { const at = this.aim.at.clone(); this.aim = null; Looks.mark(null); if (crash) this.crash(p, at); else this.gesture(p, () => this.spin(p, at)); return true; }
    }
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
    if (id === 'uisce') { if (!this.pay(UISCE.wave.cost)) { say('deny'); return; } const yaw = G.cam.yaw; p.yaw = yaw; this.gesture(p, () => this.pour(p, yaw)); }
    else if (id === 'cloch') { if (!this.pay(CLOCH.kneel.cost)) { say('deny'); return; } this.gesture(p, () => this.kneel(p)); }
    else if (id === 'scath') { if (!this.pay(SCATH.dark.cost)) { say('deny'); return; } this.gesture(p, () => { this.dark = G.t + SCATH.dark.secs; Looks.murk(p.centre(new V3()), 40, 2.2); G.sound?.play('spell_cast', { vol: 0.9, pitch: 0.45 }); for (const f of G.foes) if (alive(f)) of(f).know = -9; }); }
    else if (id === 'solas') { if (!this.pay(SOLAS.dome.cost)) { say('deny'); return; } this.gesture(p, () => { this.dome = { x: p.pos.x, y: Math.max(p.pos.y, topAt(Zones[p.zone], p.pos.x, p.pos.z, p.pos.y + 0.5)), z: p.pos.z, until: G.t + SOLAS.dome.secs, t0: G.t }; Looks.flash(p.pos.x, p.pos.y + 1, p.pos.z, 3); G.sound?.play('spell_cast', { vol: 0.9, pitch: 1.3 }); }); }
    this.bigAt = G.t;
  },

  /* ---- fire: the missile's flight, and the fall that ends it */
  blastR(p) { const k = clamp(this.free ? 1 : p.mp / 100, 0, 1); return TINE.crash.r + TINE.crash.more * k; },
  fly(p) { this.pw = { kind: 'fly', t: 0, sp: Math.max(12, p.vel.length()), dir: p.vel.clone().normalize(), px: p.pos.x, pz: p.pos.z }; p.mode = 'power'; p.missile = true; p.gliding = false; p.leaping = false; p.softFall = false; p.armed = false; p.target = null; Looks.ignite(p); G.sound?.play('spell_cast', { vol: 1, pitch: 0.6 }); G.cam?.shake(0.25); },
  ended(p) { this.pw = null; p.missile = false; p.borne = false; p.dive = 0; if (p.mode === 'power') p.mode = 'move'; p.rig.root.visible = true; Looks.unball(); },
  powered(p, dt, ctl) {
    const w = this.pw; if (!w) return false; if (!(dt > 0)) return true; w.t += dt; return w.kind === 'crash' ? this.falling(p, w, dt) : this.flying(p, w, dt, ctl);
  },
  flying(p, w, dt, ctl) {
    const I = Input, F = TINE.fly, z = Zones[p.zone], cp = Math.cos(G.cam.pitch); _a.set(-Math.sin(G.cam.yaw) * cp, -Math.sin(G.cam.pitch), -Math.cos(G.cam.yaw) * cp);
    if (ctl && I.pressed('spell') && this.ready() && (this.free || p.mp >= TINE.crash.least)) { I.clear('spell'); const at = this.spot(p, TINE.crash.air, new V3()); this.ended(p); this.crash(p, at); return true; }
    if (!this.free) { p.mp = Math.max(0, p.mp - (F.cost + F.climb * Math.max(0, w.dir.y)) * dt); p.mpT = G.t; }
    if (!ctl || !I.down('power') || p.mp <= F.keep) { this.ended(p); if (p.mp <= F.keep) G.emit('nomp'); return true; }   /* it goes out with enough left to open the glide on */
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
    this.ended(p); if (this.ready() && (this.free || p.mp >= TINE.crash.least)) { this.bigAt = G.t; this.boom(p, p.pos.x, p.pos.y, p.pos.z); p.vel.set(-w.dir.x * 3, 5, -w.dir.z * 3); p.grounded = false; p.softFall = true; return true; }
    if (f) { strike(p, f, { name: 'flown into', word: true, ours: true, skill: 'arcana', dmg: 0.9, post: 1.6, stop: 0.08, big: true }, { n: ++p.swingN, charge: 1 }, f.centre(new V3())); if (!f.dead) this.burn(f); }
    Looks.fireburst(p.centre(new V3()), 1); say('body_slam', p.pos, 0.7); G.cam?.shake(0.4); p.vel.set(-w.dir.x * 4, 4, -w.dir.z * 4); return true;
  },
  crash(p, at) {
    const air = this.high(p), a = p.pos.clone(), d = a.distanceTo(at); p.icy = false;
    this.pw = { kind: 'crash', t: 0, a, b: at, h: air ? 0 : 3 + d * 0.2, T: air ? Math.max(0.22, d / 52) : 0.45 + d / 40, air }; p.mode = 'power'; p.act = null; p.block = false; p.borne = true; p.missile = false; p.gliding = false; p.leaping = false; p.grounded = false; p.target = null; p.rig.root.visible = false; this.bigAt = G.t;
    Looks.ball(p.centre(new V3())); Looks.ignite(p); G.sound?.play('spell_cast', { vol: 1, pitch: 0.5 });
  },
  falling(p, w, dt) {
    const z = Zones[p.zone], u = Math.min(1, w.t / w.T), ease = w.air ? u * (0.4 + 0.6 * u) : u, n = Math.max(1, Math.ceil(w.a.distanceTo(w.b) * dt / w.T / 0.5)), from = w.e || 0; p.airT += dt; p.rig.root.visible = false; let end = u >= 1;
    for (let i = 1; i <= n; i++) { const e = lerp(from, ease, i / n); _a.lerpVectors(w.a, w.b, e); _a.y += 4 * w.h * e * (1 - e); if (e > 0.08 && e < 0.97 && z.blocked(_a.x, _a.y + 0.9, _a.z, 0.2)) { end = true; break; } _b.copy(_a).sub(p.pos); p.pos.copy(_a); }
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
  icy(on) { const p = G.player; if (!p || !!p.icy === on) return; p.icy = on; if (on) this.rinkUnder(p, 0); else this.unrink(); if (on) { if (p.wet > 0.2) { p.pos.y = p.waterY + 0.03; p.wet = 0; } G.sound?.play('spell_hit', { vol: 0.5, pitch: 2.2 }); } else say('still', null, 0.4); },
  /* the ice that is stood on: a small floor at the water's top that goes where your feet go */
  rinkUnder(p, dt) {
    const z = Zones[p.zone]; let q = this.rink; if (q && q.zone !== z) { this.unrink(); q = null; } const x = p.pos.x + p.vel.x * dt, zz = p.pos.z + p.vel.z * dt, y = Math.max(waterTop(z, x, zz) + 0.03, -1e8);
    if (!q) q = this.rink = { zone: z, f: z.floor(x, zz, 1.4, 1.4, 0, y) }; q.f.x = x; q.f.z = zz; q.f.y = y;
  },
  unrink() { const q = this.rink; if (!q) return; this.rink = null; const i = q.zone.floors.indexOf(q.f); if (i >= 0) q.zone.floors.splice(i, 1); },
  skate(p, dt, wx, wz, has, sprint) {
    const K = UISCE.skate, z = Zones[p.zone]; let sp = Math.hypot(p.vel.x, p.vel.z);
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
  ice(p, z, dt) {
    if (p.mode === 'down' || p.mode === 'rest' || p.mode === 'ride' || p.zone !== 'vale' && !z.open) { this.icy(false); return; }
    const on = p.grounded && p.pos.y <= waterTop(z, p.pos.x, p.pos.z) + 0.08, sp = Math.hypot(p.vel.x, p.vel.z), K = UISCE.skate;
    if (p.grounded && (on || sp > 0.6)) { if (!this.free) p.mp = Math.max(0, p.mp - (on ? K.water : K.land) * dt); p.mpT = G.t; Looks.plates(p, on, sp); if (p.mp <= 0) { this.icy(false); G.emit('nomp'); } }
  },
  pour(p, yaw) { const dx = -Math.sin(yaw), dz = -Math.cos(yaw); this.wave = { on: true, x: p.pos.x + dx * 1.2, z: p.pos.z + dz * 1.2, y: p.pos.y, dx, dz, d: 0, hit: new Set(), zone: p.zone }; G.sound?.play('step_water', { vol: 1.6, pitch: 0.5 }); G.sound?.play('spell_cast', { vol: 0.8, pitch: 0.7 }); G.cam?.shake(0.3); },
  rollWave(dt) {
    const w = this.wave, V = UISCE.wave, p = G.player; w.d += V.speed * dt; if (w.d > V.far || w.zone !== G.zone) { w.on = false; this.wave = null; return; }
    for (const f of [...G.foes]) {
      if (!alive(f) || w.hit.has(f)) continue; const rx = f.pos.x - w.x, rz = f.pos.z - w.z, al = rx * w.dx + rz * w.dz, sd = Math.abs(rx * -w.dz + rz * w.dx); if (sd > V.wide + f.radius || al > w.d + 0.9 || al < w.d - 2.2) continue;
      w.hit.add(f); const how = strike(p, f, { name: 'wave', word: true, ours: true, skill: 'arcana', dmg: V.dmg, post: 2, big: true, stop: 0.03, unblockable: true }, { n: ++p.swingN, charge: 1 }, f.centre(new V3()), f.pos.x - w.dx, f.pos.z - w.dz); if (how !== 'hit' || f.dead) continue;
      this.chill(f, 0.3); if (this.fling(f, w.dx, w.dz, V.speed, 2.5, { force: true })) of(f).b.wave = w;
    }
  },

  /* ---- stone: everything near is forced to its knees */
  kneel(p) {
    const K = CLOCH.kneel; Looks.quake(p.pos.x, p.pos.y, p.pos.z, K.r); say('boss_slam', p.pos, 1.2); G.sound?.play('body_slam', { vol: 1, pitch: 0.6 }); G.cam?.shake(0.75);
    for (const f of G.foes) { if (!alive(f) || p.dist(f) > K.r + f.radius || Math.abs(f.pos.y - p.pos.y) > 16) continue; if (!f.grounded) f.vel.y = -14; f.release?.(); if (heavyKind(f)) { this.press(f, K.big); f.act = null; } else f.onStagger(K.secs); if (f.ai !== 'fight' && !this.dark) f.aggro(true); }
  },

  /* ---- wind: the whirlwind, which holds what it gathers and lifts a glider */
  spin(p, at) {
    if (!this.pay(GAOTH.whirl.cost)) { say('deny'); return; } this.bigAt = G.t; this.whirlEnd(); const W = GAOTH.whirl;
    this.whirl = { x: at.x, y: at.y, z: at.z, t: 0, zone: p.zone, lift: { id: 'whirl', zone: p.zone, x: at.x, z: at.z, r: W.lift, core: 0.85, tall: W.tall, base: at.y, rise: 11, hold: 9, room: true } }; LIFTS.push(this.whirl.lift); Looks.whirl(this.whirl); G.sound?.play('spell_cast', { vol: 1, pitch: 0.55, at }); G.cam?.shake(0.25);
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
    this.stepAt = G.t; Looks.murk(p.centre(_c), 30, 1.1); Looks.streakDark(p.pos, to); p.pos.copy(to); p.vel.multiplyScalar(0.2); if (back) { p.yaw = p.yawTo(back); p.armed = true; p.combatT = G.t; back.lastSeen = 0; } p.upT = Math.max(p.upT || 0, G.t + 0.15); p.anim.started = false; Looks.murk(p.centre(_c), 30, 1.1); G.sound?.play('dart', { vol: 0.9, pitch: 0.5 }); G.sound?.play('still', { vol: 0.4, pitch: 1.4 });
  },

  /* ---- light: a pane to stand on */
  putPane(p, z) {
    if (p.grounded) { G.emit('note', 'The pane is put under you in the air: jump, then press V.'); say('deny'); return; } if (!this.pay(SOLAS.pane.cost)) { say('deny'); return; } this.unpane();
    const H = SOLAS.pane.half, y = p.pos.y - 0.12 - Math.max(0, -p.vel.y) * 0.02; const f = z.floor(p.pos.x + p.vel.x * 0.05, p.pos.z + p.vel.z * 0.05, H, H, p.yaw, y); this.pane = { f, zone: z, x: f.x, y, z: f.z, yaw: p.yaw, until: G.t + SOLAS.pane.secs, t0: G.t }; if (p.gliding) p.glideOut = true; p.vel.x *= 0.3; p.vel.z *= 0.3; G.sound?.play('spell_hit', { vol: 0.6, pitch: 1.9 });
  },
  unpane() { const q = this.pane; if (!q) return; this.pane = null; const i = q.zone.floors.indexOf(q.f); if (i >= 0) q.zone.floors.splice(i, 1); },
};
