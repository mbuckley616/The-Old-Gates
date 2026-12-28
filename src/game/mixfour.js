/* global THREE */
// Four more powers for a power on each action (Session 3699; game/mixed.js), on the test link `schools-mix` alone. The jump and
// the dodge had two each, and "a choice between one thing and nothing is not a choice". Each does what no other in its row does:
//   Shadow's jump leaves you behind: a double stands where you stood and those who fight you go for it, while you go up
//     unseen. In the dark it costs less, and you are hidden longer.
//   Light's jump goes off under your feet: whoever is near is blinded, and the dead are burnt by it and thrown.
//   Wind's dodge throws you one way and everybody behind you the other. In the air too, once a jump.
//   Water's dodge moves you nowhere: for a little over a second you are water (half a second until Session 3850; his note of 28 Dec 2026:
//     "needs some other bonus or needs to last longer"). A blow goes through you, and so does whoever struck it; they are chilled, and slow;
//     twice, frozen. The first blow of each gives a third of its price back (12 magicka, and 4). A fall that ends in it does no harm: from high up you go to
//     a puddle and rise out of it, held there until you stand. No breath of magicka comes while it holds, or a staff would pay for it.
// A tap of jump is a plain jump with the first two: the power is in holding it, and comes a quarter of a second after. Nothing
// here is carried by anything once it ends: `clear` and `drop` let go of all of it. Every number is a first guess.
import { G, say } from './ctx.js';
import { Input } from '../core/input.js';
import { strike } from './combat.js';
import { Shots } from './shots.js';
import { Zones } from '../world/collide.js';
import { lightAt } from '../actors/foes.js';
import { damp, lerp } from '../core/util.js';
import { Looks } from '../fx/schoolfx.js';
import { Doubles } from '../fx/doubles.js';
import { daybreak, parted, flashing, noFlash } from '../fx/mixfx.js';
import { drawWater, warm, release, struck, fallen, FORM } from '../fx/waterform.js';

const V3 = THREE.Vector3, GRAV = 24;
export const AFTER = 0.24;   /* jump held this long, and it is the power that is asked for: just short of a plain jump's top. Stone's gathering begins at 0.16, but a point at a time; here the whole price goes at once, so a press held a moment too long out of habit must not be one */
export const LEFT = { high: 5, lit: 20, dark: 8, hid: [2, 4], stands: [3, 5], r: 20, near: 1.3, struck: 2.7, takes: 4 };
export const DAY = { high: 3.5, cost: 20, r: 7, dead: 1.6, out: 7, up: 4.5 };
export const GALE = { cost: 14, secs: 0.42, speed: 14, up: 7.2, safe: 0.3, wait: 0.35, reach: 7, arc: 1.15, close: 2.2, out: 10, lift: 5, dmg: 0.2 };
export const FLOW = { cost: 12, back: 4, secs: 1.1, wait: 0.5, chill: 0.55, slow: 2.4, high: 17 /* as hard as a fall that would have hurt (LANDING, actors/actor.js) */ };

export const Four = {
  K: FLOW, S: null, M: null, from: null, still: null, dbl: null, lure: null, hidT: -9, galeT: -9, flowT: -9, dayT: -9,
  init(schools, mixed) {
    this.S = schools; this.M = mixed;
    /* a plain jump off the ground: the power may follow it */
    G.on('jumped', () => { const p = G.player, w = this.M.page && G.schools ? schools.way('jump') : null; this.from = w === 'scath' || w === 'solas' ? { t: G.t, id: w, x: p.pos.x, y: p.pos.y, z: p.pos.z, yaw: p.yaw, zone: p.zone } : null; });
    /* a blow that found you water */
    G.on('dodged', (tgt, att, def) => {
      const w = schools.pw; if (!w || w.kind !== 'flow' || tgt !== G.player || !att || att.dead || att === tgt) return; const key = att.act || def; if (w.met.has(key)) return; w.met.add(key);
      const first = !w.gave; struck(tgt, att.pos, def && def.low ? 0.6 : 1.15, first);
      if (first) { w.gave = true; if (!schools.free) { tgt.mp = Math.min(tgt.mpMax, tgt.mp + FLOW.back); G.emit('mpback', FLOW.back); G.fx?.number(tgt.centre(new V3()).setY(tgt.pos.y + 1.7), '+' + FLOW.back, 'back'); } }
      if (def && (def.shot || def.spell)) return; schools.chill(att, FLOW.chill); att.post += att.postMax * 0.15; att.postT = G.t;
    });
  },
  get hid() { return G.t < this.hidT; },

  /* asked with the other powers, of a body free to act */
  asked(p, wx, wz, has) {
    const I = Input, c = this.S, f = this.from;
    if (f) { if (!I.down('jump') || p.grounded || p.zone !== f.zone || c.way('jump') !== f.id || p.gliding || p.wet > 0.2) this.from = null; else if (G.t - f.t >= AFTER) { this.from = null; if (f.id === 'scath') this.leave(p, f); else this.day(p, f); } }
    const d = c.way('dodge'); if (d === 'gaoth' && p.wet <= 1 && G.t - this.galeT > GALE.wait && !(!p.grounded && this.M.aired) && (c.free || p.mp >= GALE.cost) && I.buffered('dodge', 0.2)) { this.gale(p, has ? Math.atan2(-wx, -wz) : p.yaw + Math.PI, has); return true; }
    if (d === 'uisce' && p.wet <= 1 && G.t - this.flowT > FLOW.secs + FLOW.wait && (c.free || p.mp >= FLOW.cost) && I.buffered('dodge', 0.2)) { this.flow(p); return true; }
    return false;
  },
  /* `high` over where a tap would have taken you at 0.16, whatever of the plain jump is done */
  rise(p, high, from) { p.vel.y = Math.max(p.vel.y, Math.sqrt(2 * GRAV * Math.max(1, high + 0.92 - Math.max(0, p.pos.y - from.y)))); p.grounded = false; p.coyote = 0; this.M.lifted = true; this.S.noFly = true; /* and flight wants a fresh press of jump: the hold that asked for this one is not asking for fire at the top of it (Session 3717) */ },

  /* ---- shadow's jump */
  leave(p, f) {
    const c = this.S, l = c.dark ? 0 : lightAt(p); if (!c.pay(lerp(LEFT.dark, LEFT.lit, l))) return; this.drop(); this.rise(p, LEFT.high, f); this.hidT = G.t + lerp(LEFT.hid[1], LEFT.hid[0], l);
    /* what stands there answers for itself as you would to whoever asks where you are, and is struck at in your place (`mark`) */
    const q = this.lure = Object.create(p, { pos: { value: new V3(f.x, f.y, f.z), writable: true }, vel: { value: new V3(), writable: true } }); q.yaw = f.yaw; q.zone = f.zone; q.grounded = true; q.act = null; q.mode = 'move'; q.block = false; q.iframe = false; q.until = G.t + lerp(LEFT.stands[1], LEFT.stands[0], l); q.of = new Set(); q.took = new Set();
    for (const e of G.foes) if (!e.dead && !e.gone && e.zone === p.zone) { if (e.sch) e.sch.know = -9; if (e.ai === 'fight' && e.dist(q) < LEFT.r) q.of.add(e); else e.notice = 0; }
    if (this.still) { this.dbl = Doubles.make(p, G.t, 0, () => (this.lure === q ? Infinity : G.t)); this.dbl.still = this.still; }
    Looks.murk(p.centre(new V3()), 24, 1); G.sound?.play('shade', { vol: 1, pitch: 1.15, at: p.pos });
  },
  /* asked by targetOf (actors/foes.js): the double, for one it has drawn; nothing, for any other you are hidden from; or undefined, and it is as it always is */
  mark(e) { const q = this.lure; if (q && q.zone === e.zone && q.of.has(e)) return q; return this.unseen(e) ? null : undefined; },
  unseen(e) { return this.hid && !(e.sch && e.sch.know > G.t) && e.dist(G.player) > LEFT.near + (e.radius || 0.4) - (e.pos.y + e.height < G.player.pos.y ? 9 : 0); },
  /* the double goes: struck, or its time is up. Whoever it had is left looking about */
  drop(struck) {
    const q = this.lure; this.dbl = null; if (!q) return; this.lure = null; const c = this.S, v = new V3(q.pos.x, q.pos.y + 1, q.pos.z); Looks.murk(v, struck ? 34 : 16, struck ? 1.4 : 0.8); if (struck) G.sound?.play('shade', { vol: 0.8, pitch: 1.6, at: q.pos });
    for (const e of q.of) if (!e.dead && !e.gone && e.zone === q.zone && e.ai === 'fight' && !(e.sch && e.sch.know > G.t)) c.disorient(e, c.heavyKind(e) ? 0.8 : 1.4);
  },

  /* ---- light's jump */
  day(p, f0) {
    const c = this.S; if (!c.pay(DAY.cost)) return; this.rise(p, DAY.high, f0); this.dayT = G.t; const x = p.pos.x, y = p.pos.y, z = p.pos.z, Z = Zones[p.zone], n = ++p.swingN; daybreak(x, Math.min(y, Math.max(f0.y, Z.groundAt(x, z, y + 0.5))), z, DAY.r); G.sound?.play('spell_hit', { vol: 1, pitch: 1.35, at: p.pos }); G.sound?.play('spell_cast', { vol: 0.8, pitch: 1.5, at: p.pos }); G.cam?.shake(0.25);
    for (const f of [...G.foes]) {
      if (f.dead || f.gone || f.zone !== p.zone || p.dist(f) > DAY.r + f.radius || Math.abs(f.pos.y - y) > 5 || !Z.sight(x, y + 1, z, f.pos.x, f.pos.y + f.height * 0.8, f.pos.z)) continue;
      if (c.undead(f)) { const l = Math.hypot(f.pos.x - x, f.pos.z - z) || 1; if (strike(p, f, { name: 'daybreak', word: true, ours: true, skill: 'arcana', dmg: DAY.dead, post: 2, stop: 0.04, unblockable: true }, { n, charge: 1 }, f.centre(new V3()), x, z) === 'hit' && !f.dead) c.fling(f, (f.pos.x - x) / l, (f.pos.z - z) / l, DAY.out, DAY.up); if (!f.dead && !(f.sch && f.sch.hold)) c.blind(f); }
      else { if (f.ai !== 'fight') f.aggro(true); c.blind(f); }
    }
  },

  /* ---- wind's dodge */
  gale(p, yaw, has) {
    const c = this.S; if (!c.pay(GALE.cost)) return; const dx = -Math.sin(yaw), dz = -Math.cos(yaw), x = p.pos.x, z = p.pos.z, y = p.pos.y; this.M.spout = null; this.M.aired = true; this.galeT = G.t; p.act = null; p.block = false; p.gliding = false; p.leaping = false; p.charge = -1;
    c.pw = { kind: 'gale', t: 0, dx, dz, px: x, pz: z, want: 0 }; p.mode = 'power'; if (has) p.yaw = yaw; p.vel.set(dx * GALE.speed, GALE.up, dz * GALE.speed); p.grounded = false; p.coyote = 0;
    Looks.gale(x, y + 1, z, new V3(-dx, 0, -dz), new V3(-dz, 0, dx), GALE.arc, GALE.reach, GALE.reach / 24, 1, y); Looks.gust(p.centre(new V3()), 1); parted(x, y, z, dx, dz); G.sound?.play('gust_big', { vol: 1.2, pitch: 1.1, at: p.pos }); say('roll', p.pos); G.cam?.shake(0.18); G.emit('rolled'); const n = ++p.swingN, Z = Zones[p.zone];
    for (const f of [...G.foes]) {
      if (f.dead || f.gone || f.zone !== p.zone || Math.abs(f.pos.y - y) > 3) continue; const rx = f.pos.x - x, rz = f.pos.z - z, l = Math.hypot(rx, rz) || 1, back = (rx * -dx + rz * -dz) / l; if (l - f.radius > GALE.close && (l - f.radius > GALE.reach || Math.acos(Math.max(-1, Math.min(1, back))) > GALE.arc + f.radius / l)) continue;
      if (!Z.sight(x, y + 1.2, z, f.pos.x, f.pos.y + f.height * 0.6, f.pos.z)) continue; if (strike(p, f, { name: 'gale', word: true, ours: true, skill: 'arcana', dmg: GALE.dmg, post: 0.8, stop: 0.02, unblockable: true }, { n, charge: 1 }, f.centre(new V3()), x, z) !== 'hit' || f.dead) continue;
      /* thrown the way the wind goes, and never the way you went */
      let kx = rx / l - dx * 1.2, kz = rz / l - dz * 1.2; const m = Math.hypot(kx, kz); if (m < 0.2) { kx = -dx; kz = -dz; } else { kx /= m; kz /= m; } c.fling(f, kx, kz, GALE.out, GALE.lift);
    }
  },
  blown(p, w, dt) {
    const c = this.S; const stuck = w.t > 0.05 && w.want > 0.05 && Math.hypot(p.pos.x - w.px, p.pos.z - w.pz) < w.want * 0.35; if (w.t >= GALE.secs || stuck || p.dead || p.wet > 0.6 || (p.grounded && w.t > 0.12)) { c.ended(p); const o = stuck ? 0 : 0.7; p.vel.x = w.dx * GALE.speed * o; p.vel.z = w.dz * GALE.speed * o; return true; }
    p.iframe = w.t < GALE.safe; p.vel.x = w.dx * GALE.speed; p.vel.z = w.dz * GALE.speed; w.px = p.pos.x; w.pz = p.pos.z; w.want = GALE.speed * dt; if (Math.random() < dt * 40) Looks.gust(p.centre(new V3()), 0.12); return true;
  },

  /* ---- water's dodge */
  flow(p) {
    const c = this.S; if (!c.pay(FLOW.cost)) return; this.M.spout = null; this.flowT = G.t; p.act = null; p.block = false; p.gliding = false; p.leaping = false; p.charge = -1; c.pw = { kind: 'flow', t: 0, met: new Set(), gave: false, down: p.grounded ? 0 : Math.max(0, -p.vel.y), pud: -1 }; p.water = true; p.mode = 'power'; p.vel.y = Math.min(p.vel.y, 2);
    G.sound?.play('step_water', { vol: 1.3, pitch: 0.75, at: p.pos }); G.emit('rolled');
  },
  flowing(p, w, dt) {
    /* come down from high up: a puddle, and out of it again (fx/waterform.js) before the ground is given back to your feet */
    if (p.grounded) { if (w.down > FLOW.high && w.pud < 0 && !(p.wet > 0.6)) { w.pud = 0; fallen(p, w.down); } w.down = 0; } else w.down = Math.max(0, -p.vel.y);
    if (w.pud >= 0) w.pud += dt;
    if ((w.pud >= 0 ? w.pud >= FORM.fall : w.t >= FLOW.secs) || p.dead || p.wet > 1) { this.S.ended(p); return true; }
    p.iframe = true; p.softFall = true; p.mpT = G.t; const k = w.pud >= 0 ? 30 : p.icy ? 0.6 : FLOW.slow; p.vel.x = damp(p.vel.x, 0, k, dt); p.vel.z = damp(p.vel.z, 0, k, dt); return true;
  },

  /* ---- every step, after the bodies have moved */
  tick(p) {
    const c = this.S, w = c.pw;
    if (this.M.page && c.way('jump') === 'scath' && p.grounded && !p.dead && p.rig) { if (c.lit !== 'scath') Doubles.keep(p); const r = Doubles.at(G.t); if (r && !this.lure) this.still = r; } else if (c.way('jump') !== 'scath') this.still = null;
    if (this.landed && !(w && w.kind === 'flow')) { if (!this.M.lifted) p.softFall = false; this.landed = false; } if (w && w.kind === 'flow') this.landed = true;
    const q = this.lure; if (q) {
      if (G.t > q.until || p.dead || p.zone !== q.zone) this.drop(); else {
        for (const e of q.of) { const a = e.act, h = a && a.def.hit; if (!e.dead && h && a.t >= h[0] && e.dist(q) < LEFT.struck + e.radius && Math.abs(e.pos.y - q.pos.y) < 2.5) q.took.add(a); }
        if (q.took.size > (q.told || 0)) { q.told = q.took.size; Looks.murk(new V3(q.pos.x, q.pos.y + 1.1, q.pos.z), 12, 0.8); G.sound?.play('shade_swing', { vol: 0.8, at: q.pos }); if (q.told >= LEFT.takes) this.drop(true); }
        if (this.lure) for (const s of Shots.flying) if (s.att !== p && s.zone === q.zone && Math.hypot(s.p.x - q.pos.x, s.p.z - q.pos.z) < 0.7 && Math.abs(s.p.y - q.pos.y - 1) < 1.2) q.took.add(s);
      }
    }
    if (this.hid && (p.dead || (p.act && p.act.def.hit && p.act.t >= p.act.def.hit[0]))) this.hidT = -9;   /* you show yourself by striking */
  },
  using(id, a) { const w = this.S.pw; return a === 'jump' ? (id === 'scath' ? this.hid || !!this.lure : id === 'solas' && G.t - this.dayT < 0.5) : !!w && w.kind === (id === 'gaoth' ? 'gale' : 'flow'); },
  frame(p, dt) { const w = this.S.pw; if (this.S.way('dodge') === 'uisce') warm(p); drawWater(p, w && w.kind === 'flow' ? w : null, dt); flashing(dt); },
  /* the choice has changed */
  let(a) { if (a === 'jump') { this.from = null; this.hidT = -9; this.drop(); } },
  clear() { this.from = null; this.hidT = this.galeT = this.flowT = -9; this.lure = null; this.dbl = null; this.still = null; this.landed = false; release(); noFlash(); },
};
