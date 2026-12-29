/* global THREE */
// A power chosen for each action (Session 3682), to be tried by hand on one test link, `?jump=schools-mix`, and nowhere else.
// Michael, 25 Dec 2026: "Maybe you can 'equip' unlocked magic abilities to certain actions? Like for sprint, I want the
// Water, but for Jump, I want the Stone, and for flying, I want the fire. Idk. We can figure that out later. Maybe we keep
// the 1-6 hotkeys."
//   So the sprint, the jump, the dodge and what is done in the air each have a school of their own, chosen on a page
// (ui/mixpage.js), whatever the weapon is lit with: 1 to 6 light the weapon and change nothing else. One of those keys held for
// half a second gives every action to that school, and held again puts back what there was. L goes to the way he had
// before, where the school that is lit changes everything at once, so that the two can be felt one after the other.
//   The powers are the ones game/schools.js already had, asked for there by action (`way`). Two are new, made here
// because their action had only one school in it: water's jump, a spout that carries you up for as long as jump is held,
// out of the bay as well as off the ground; and fire's dodge, a burst that throws you eight metres and burns what it passes.
//   What carries a body lets go of it when it ends or is replaced: `change` is the one way the choice is changed, and it
// ends whatever the old choice had hold of. Nothing here is kept in a save. Every number is a first guess.
import { G, say } from './ctx.js';
import { Input } from '../core/input.js';
import { strike } from './combat.js';
import { Zones } from '../world/collide.js';
import { waterAt } from '../world/land.js';
import { damp, lerp } from '../core/util.js';
import { Looks } from '../fx/schoolfx.js';
import { drawBurst, drawSpout, noSpout } from '../fx/spoutfx.js';
import { Course, COURSE } from '../world/mixcourse.js';
import { MixPage } from '../ui/mixpage.js';
import { moveSet, setMove } from './earned.js';   /* and in the game itself, what has been earned (Session 3809) */
import { Four } from './mixfour.js';   /* shadow's and light's jump, wind's and water's dodge (Session 3699) */

const V3 = THREE.Vector3;
export const ACTIONS = ['sprint', 'jump', 'dodge', 'air', 'guard', 'rise', 'blow'];   /* the last three are stone's alone so far (Session 4046): `guard`, a wall out of the ground; `rise`, jump while the guard is held, a pillar; `blow`, a strong blow, the ground opened along it */
/* which school has something for which action. The rest of the table is empty, and the page says why */
export const HAS = { sprint: ['uisce', 'cloch', 'gaoth'], jump: ['uisce', 'cloch', 'scath', 'solas'], dodge: ['tine', 'uisce', 'gaoth', 'scath'], air: ['tine', 'gaoth', 'solas'], guard: ['cloch'], rise: ['cloch'], blow: ['cloch'] };
/* sets to begin from. The first is his own example, and no more than he named */
export const SETS = [
  { name: 'Water, stone, fire', set: { sprint: 'uisce', jump: 'cloch', dodge: null, air: 'tine' } },
  { name: 'Run, leap and glide', set: { sprint: 'gaoth', jump: 'cloch', dodge: null, air: 'gaoth' } },
  { name: 'Slip away', set: { sprint: 'gaoth', jump: 'scath', dodge: 'uisce', air: 'gaoth' } },
];
export const SPOUT = { high: 9, start: 8.5, end: 4.5, cost: 13, least: 4 };
export const BURST = { secs: 0.25, speed: 32, out: 9, cost: 14, wait: 0.4, dmg: 0.6, patch: 1.1 };
export const HOLD = { secs: 0.5, show: 0.15 };

export const Mixed = {
  S: null, four: Four, earned: false, page: false, on: false, set: { ...SETS[0].set }, prev: null, chosen: false, spout: null, burstT: -9, lifted: false, fresh: false, key: null, run: null,
  init(schools, ui) { this.S = schools; Four.init(schools, this); MixPage.init(this, ui); },
  /* the link is opened, or left. What was chosen on the page is kept until the page is loaded again, through a death too */
  begin(b, earned = false) {
    this.earned = earned; this.page = earned || !!(b && b.mix); this.on = this.page; this.prev = null; this.key = null; this.spout = null; this.lifted = false; this.run = null; Course.show(this.page && !earned); MixPage.close(); MixPage.marks(this.page);
    if (earned) { this.set = moveSet(); return; }
    if (this.page && !this.chosen) this.set = { ...SETS[0].set };
    if (this.page && !this.spot) { this.spot = true; import('./play.js').then((m) => m.addSpot({ id: 'mix:slab', zone: 'vale', x: COURSE.slab.x, z: COURSE.slab.z, r: 2.6, label: 'Choose your powers', when: () => Mixed.page && !Mixed.earned, act: () => MixPage.open() })); }
  },
  /* another move has been earned, or one put on its action: what is had is asked again (game/schools.js, `renew`) */
  taught() { const s = moveSet(); if (!this.same(s, this.set)) this.change(() => { this.set = s; }); },
  all(id) { const o = {}; for (const a of ACTIONS) o[a] = HAS[a].includes(id) ? id : null; return o; },
  same(a, b) { return ACTIONS.every((k) => a[k] === b[k]); },

  /* ---- the one way the choice is changed: what the old one was carrying you with is put down */
  change(fn) {
    const c = this.S, p = G.player, was = ACTIONS.map((a) => c.way(a)); fn(); if (!p) return;
    ACTIONS.forEach((a, i) => {
      const o = was[i]; if (o === c.way(a)) return;
      if (a === 'sprint') { if (o === 'uisce') c.icy(false); c.stoneway.runK = 0; }
      if (a === 'jump') { p.charge = -1; this.spout = null; Four.let(a); }
      if (a === 'air') { if (o === 'tine' && c.pw && c.pw.kind === 'fly') c.ended(p); if (o === 'gaoth') p.gliding = false; if (o === 'solas') c.unpane(); }
      if (a === 'guard') c.stoneway.up = 0;
      if (a === 'dodge' && c.pw && c.pw.kind === { tine: 'burst', gaoth: 'gale', uisce: 'flow' }[o]) c.ended(p);
    });
    c.ways(p);
  },
  choose(a, id) { if (this.earned) { if (setMove(a, this.set[a] === id ? null : id)) this.taught(); return; } this.chosen = true; this.prev = null; this.change(() => { this.set = { ...this.set, [a]: this.set[a] === id ? null : id }; }); },
  take(set) { this.chosen = true; this.prev = null; this.change(() => { this.set = { ...set }; }); },

  /* ---- the keys (game/schoolfield.js). A number lights the weapon at the press, as it did. Held on, it gives everything to its school */
  pressed(id) { this.change(() => this.S.pick(id)); this.key = { id, on: 'school' + MixPage.numberOf(id), t: 0, done: false }; },
  held(I, real) {
    const k = this.key; if (!k) return; if (!I.down(k.on)) { this.key = null; return; } if (k.done || !this.on) return; k.t += real; if (k.t < HOLD.secs) return; k.done = true; const c = this.S, all = this.all(k.id);
    const back = this.prev && this.same(this.set, all); this.change(() => { if (back) { this.set = this.prev; this.prev = null; } else { if (!this.same(this.set, all)) this.prev = this.set; this.set = all; } if (c.lit !== k.id) c.pick(k.id); });
    this.chosen = true; say('equip'); G.emit('note', back ? 'Your own choice is back' : 'Every action: ' + MixPage.name(k.id) + '. Hold ' + (MixPage.numberOf(k.id)) + ' again to undo');
  },
  /* back to where the course begins, whole */
  restart() { const p = G.player, [x, z, yaw] = COURSE.start; if (p.dead) return; p.act = null; p.mode = 'move'; p.gliding = p.leaping = p.softFall = false; p.charge = -1; p.swift = 0; p.vel.set(0, 0, 0); p.pos.set(x, Zones.vale.groundAt(x, z, 1e9), z); p.yaw = yaw; G.cam.yaw = yaw; this.run = null; this.lifted = false; },

  /* ---- asked with the other powers, of a body free to act (`ownWay`) */
  asked(p, wx, wz, has, z) {
    const I = Input, c = this.S;
    if (c.way('jump') === 'uisce' && this.jet(p, z)) return true;
    if (c.way('dodge') === 'tine' && (c.free || p.mp >= BURST.cost) && p.wet <= 1 && G.t - this.burstT > BURST.wait && !(!p.grounded && this.aired) && I.buffered('dodge', 0.2)) { this.burst(p, has ? Math.atan2(-wx, -wz) : p.yaw); return true; }
    return Four.asked(p, wx, wz, has);
  },
  /* water's jump: a spout under your feet, up for as long as jump is held */
  jet(p, z) {
    const I = Input, c = this.S, K = SPOUT, dt = G.dt; let s = this.spout;
    if (!s) {
      if (!(p.coyote > 0 || p.wet > 0.2) || p.stam <= 2 || !(c.free || p.mp >= K.least) || !I.buffered('jump', 0.13)) return false;
      const top = Math.max(z.open ? waterAt(p.pos.x, p.pos.z) : -1e9, z.groundAt(p.pos.x, p.pos.z, p.pos.y + 0.5)); if (p.wet > 0.2) p.pos.y = Math.max(p.pos.y, top - 0.4);
      s = this.spout = { base: top, y0: p.pos.y, x: p.pos.x, z: p.pos.z, top: p.pos.y, at: G.t, t: 0 }; p.vel.y = K.start; p.grounded = false; p.airT = 0; p.coyote = 0; p.wet = 0; p.spend(p.inCombat() ? 6 : 0);
      say('jump', p.pos); G.sound?.play('step_water', { vol: 1.3, pitch: 0.7, at: p.pos }); G.emit('jumped'); if (z.open && top <= waterAt(s.x, s.z) + 0.1) G.fx?.ripple(s.x, s.z, 1.6, 18); return true;
    }
    const up = p.pos.y - s.y0; s.t += dt; s.at = G.t;
    if (!I.down('jump') || p.grounded || up >= K.high || (s.t > 0.06 && p.vel.y < 1) || (!c.free && p.mp <= 0)) { this.spout = null; return false; }
    p.vel.y = lerp(K.start, K.end, Math.pow(Math.max(0, up) / K.high, 2)) + 24 * dt; if (!c.free) p.mp = Math.max(0, p.mp - K.cost * dt); p.mpT = G.t; s.x = damp(s.x, p.pos.x, 14, dt); s.z = damp(s.z, p.pos.z, 14, dt); s.top = p.pos.y;
    if (G.t - (this.hiss || -9) > 0.22) { this.hiss = G.t; G.sound?.play('step_water', { vol: 0.55, pitch: 0.6 + Math.random() * 0.2, at: p.pos }); } return false;
  },
  /* fire's dodge: thrown the way you point, low along the ground or straight on through the air, once a jump */
  burst(p, yaw) {
    const c = this.S; if (!c.pay(BURST.cost)) return; this.spout = null; this.burstT = G.t; this.aired = !p.grounded; const z = Zones[p.zone];
    c.pw = { kind: 'burst', t: 0, dx: -Math.sin(yaw), dz: -Math.cos(yaw), low: p.grounded, gap: 0, hit: new Set(), dir: new V3(-Math.sin(yaw), 0, -Math.cos(yaw)), sp: BURST.speed, px: p.pos.x, pz: p.pos.z, want: 0, y: z.groundAt(p.pos.x, p.pos.z, p.pos.y + 0.5) };
    p.mode = 'power'; p.yaw = yaw; p.act = null; p.block = false; p.gliding = false; p.missile = true; p.dive = -0.25; Looks.fireburst(p.centre(new V3()), 0.55); G.sound?.play('flame_lash', { vol: 1, pitch: 0.75, at: p.pos }); say('roll', p.pos); G.cam?.shake(0.2); G.emit('rolled');
  },
  bursting(p, w, dt) {
    const c = this.S, K = BURST, z = Zones[p.zone]; const stuck = w.t > 0.05 && w.want > 0.05 && Math.hypot(p.pos.x - w.px, p.pos.z - w.pz) < w.want * 0.35;
    if (w.t >= K.secs || stuck || p.dead) { c.ended(p); const o = stuck ? 0 : K.out; p.vel.set(w.dx * o, 0, w.dz * o); return true; }
    p.iframe = true; p.hover = 0.35; p.vel.set(w.dx * K.speed, 24 * dt, w.dz * K.speed); p.airT = 0.2;
    /* begun on the ground it follows the ground, or the water's top, and goes off an edge as it is */
    const g = Math.max(z.groundAt(p.pos.x, p.pos.z, p.pos.y + 0.6), z.open ? waterAt(p.pos.x, p.pos.z) : -1e9); if (w.low && p.pos.y - g > 1.4) w.low = false; if (w.low) p.pos.y = damp(p.pos.y, g + 0.12, 22, dt); p.grounded = false;
    w.gap += K.speed * dt; if (w.gap > 1.7 && w.low && g > (z.open ? waterAt(p.pos.x, p.pos.z) : -1e9) + 0.05) { w.gap = 0; c.patches.push({ x: p.pos.x, y: g, z: p.pos.z, r: K.patch, t: 2.6, n: 0, zone: p.zone }); }
    for (const f of [...G.foes]) if (!f.dead && !f.gone && f.zone === p.zone && !w.hit.has(f) && Math.hypot(f.pos.x - p.pos.x, f.pos.z - p.pos.z) < f.radius + 1.1 && Math.abs(f.pos.y - p.pos.y) < 2) { w.hit.add(f); if (strike(p, f, { name: 'burst', word: true, ours: true, skill: 'arcana', dmg: K.dmg, post: 0.8, stop: 0.03 }, { n: ++p.swingN, charge: 1 }, f.centre(new V3())) === 'hit' && !f.dead) c.burn(f); }
    w.px = p.pos.x; w.pz = p.pos.z; w.want = K.speed * dt; drawBurst(p, dt); return true;
  },
  /* out of fire's flight by the dodge, whichever school has it */
  fromFlight(p) {
    const c = this.S, d = c.way('dodge'); if (!d || !Input.buffered('dodge', 0.2)) return false; const mv = [0, 0], has = Input.move(mv), yaw = has ? G.cam.yaw + Math.atan2(-mv[0], mv[1]) : G.cam.yaw;
    if (d === 'scath') { c.ended(p); c.shadowStep(p, yaw, has); } else if (d === 'tine' && (c.free || p.mp >= BURST.cost)) { c.ended(p); this.aired = false; this.burst(p, yaw); this.aired = true; } else if (d === 'gaoth' && (c.free || p.mp >= 14)) { c.ended(p); Four.gale(p, yaw, true); } else if (d === 'uisce' && (c.free || p.mp >= Four.K.cost)) { c.ended(p); Four.flow(p); } else return false; return true;
  },

  /* ---- every step, after the bodies have moved */
  tick(p, dt) {
    if (!this.page) return; const c = this.S, s = this.spout; if (s && (s.at !== G.t || p.mode !== 'move')) this.spout = null; if (p.grounded || p.wet > 0.3) this.aired = false;
    /* ice is let go of by whatever takes you off it for good; a plain jump keeps it */
    if (p.icy && !p.grounded && (p.gliding || this.spout || p.missile && c.pw && c.pw.kind === 'fly' || (p.leaping && p.vel.y > 2))) c.icy(false);
    /* stone's jump still being gathered as you run off an edge is let go there, with what it has: on this link you run at jumps twice as fast, and it was lost and you dropped */
    if (this.on && !this.earned && p.charge >= 0 && !p.grounded && p.mode === 'move' && p.coyote > 0 && p.coyote <= 0.05 && Input.down('jump')) { const down = Input.down; Input.down = () => false; try { p.leapStep(dt, 0, 0, false); } finally { Input.down = down; } if (p.leaping) c.noFly = true; /* let go for you, with jump still held: flight wants a fresh press (Session 3717) */ }
    /* where a power has put you, the fall from it does you no harm: one power's height is not another's death. It is over when you stand on anything that is not itself a power */
    const pane = c.pane && p.grounded && Math.abs(p.pos.y - c.pane.y) < 0.12; if ((p.leaping && !this.earned /* (a leap's own fall is player.js's to say, as it is for everybody) */) || this.spout || pane || (c.pw && (c.pw.kind === 'fly' || c.pw.kind === 'crash'))) this.lifted = true; else if (p.grounded || p.wet > 0.3) this.lifted = false; if (this.lifted && !p.grounded) p.softFall = true;
    Four.tick(p); if (this.earned) return;
    /* the crossing, timed from the first slope to the round stage */
    const C = COURSE, r = this.run, x = p.pos.x, zz = p.pos.z; if (!r || r.done) { if (p.grounded && Math.abs(x - C.x) < C.w && zz < C.up[0] && zz > C.deck.z1 && !p.dead) { if (!r) this.run = { t: G.t, mp: 0, last: p.mp }; } else if (r && zz > C.up[0]) this.run = null; } else { if (p.mp < r.last) r.mp += r.last - p.mp; r.last = p.mp; if (p.dead || zz > C.up[0] + 1) this.run = null; else if (p.grounded && Math.hypot(x - C.x, zz - C.goal.z) < C.goal.r && p.pos.y < C.goal.y + 0.3) { r.done = true; r.secs = G.t - r.t; G.emit('note', 'Across in ' + Math.round(r.secs) + ' seconds, for ' + Math.round(r.mp) + ' magicka. N takes you back to the start', 'gain'); say('ui_tick'); } }
  },
  /* what is being used of each action, for the marks */
  using(a) { const p = G.player, c = this.S; if (a === 'guard' || a === 'rise' || a === 'blow') return c.stoneway.using(a); return a === 'sprint' ? p.icy || p.swift > 0.05 || c.stoneway.runK > 0 : a === 'jump' ? p.charge > 0 || p.leaping || !!this.spout || Four.using(c.way(a), a) : a === 'dodge' ? G.t - this.burstT < 0.4 || G.t - c.stepAt < 0.4 || Four.using(c.way(a), a) : p.gliding || (!!c.pw && c.pw.kind === 'fly') || !!c.pane; },
  get hid() { return this.page && Four.hid; }, mark(e) { return this.page ? Four.mark(e) : undefined; }, unseen(e) { return this.page && (Four.unseen(e) || (!!Four.lure && Four.lure.of.has(e))); },
  frame(dt, real) { if (!this.page) return; if (!this.earned) { this.held(Input, real); Course.update(); } drawSpout(this.spout, dt); Four.frame(G.player, dt); MixPage.update(real); },
  clear() { this.spout = null; this.lifted = false; noSpout(); Four.clear(); },
  leave() { this.page = this.on = this.earned = false; this.clear(); Course.show(false); MixPage.close(); MixPage.marks(false); },
};
