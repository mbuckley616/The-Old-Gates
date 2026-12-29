/* global THREE */
// How the missing crews take you (Session 3904; Michael, 28 Dec 2026: "They should not attack you with weapons - they should grab you and try to drag you into the water - you should
// have to click with LMB fast to break free. Should be 1-2 seconds, but this can stack and become longer if multiple crewmen grab you. Their grab should be slightly telegraphed so you
// can dodge / interrupt it with an attack").
//   THE REACH. One at a time, and never two within `next` seconds: both his arms come up and he leans back on his heels (`wind`, with a breath you hear), then he comes a step forward on to you.
// A roll goes through it, a step back is out of it, a blow that lands on him ends it, and a guard raised as his hands come (a parry) throws them off. He misses and stands open a second.
//   THE HOLD. No harm in it: you are walked backward by him to the nearest rail with open water under it. Each press of attack is a pull; `need` of them is loose, for one man, two or three, and
// they run down if you stop. The count is kept when another takes hold: his is added. Loose, all of them are thrown off and reel, and nobody reaches for `grace` seconds.
//   OVER THE RAIL they go with you, by a way laid over whatever stands there (world/fogcrawl.js; Session 3952), and down (world/fogdeep.js opens the water under it; `under` here is the hold as game/diving.js asks after it).
//   One place for all of it: `Grip`. A man who dies, is put away or is struck by whoever is beside you has let go at once; with none left you are free. Nothing here is counted in frames.
// It is told to the state of one who is taken (actors/taken.js) as `d.grip`, which then does the carrying itself. First guesses, measured in the devlog.
import { G, say } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { Zones } from './collide.js';
import { waterAt } from './land.js';
import { PARRY_WINDOW } from '../game/combat.js';
import { canTake, loose, take } from '../actors/taken.js';
import { along, heading, indoors, joined, laid, trail } from './fogcrawl.js';
import { clamp, damp, dampAngle, lerp, smooth } from '../core/util.js';

const DIR = [0, 0], V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3();
/* `wind`: seconds of warning; `lunge`: and of the step after it, at `step` metres a second; `touch`: how near is a hold; `from`: how near he must be to begin; `rest`: seconds he is open after a miss;
   `next`: seconds from one pair of hands to the next; `grace`: after you are loose, and `wet`: in the water; `need`: presses, by how many hold you; `drain`: presses lost a second once `idle` seconds have gone by without one;
   `haul`: metres a second to the rail; `sink`: and down; `reel`: seconds they are out of it once thrown off */
export const GRAB = { wind: 0.46, lunge: 0.24, step: 4.7, touch: 1.26, from: 2.2, hung: [1.75, -2.4, 1.2] /* one on a net or a ladder: how near along, how far under him, how far over */, rest: 1.05, next: 0.8, grace: 2, wet: 4.5, air: 11 /* and loose in the water you may get to the top and breathe before another has you, for so long at most: it is eight seconds up from where they take you, and those taken twice on the way drowned beside their own ship (Session 3991) */, gasp: 2.5, again: 10 /* after you are free of one who took you off a net, how long before another may: the next climb is a real one */, need: [0, 7, 13, 19], drain: 3, idle: 0.45, haul: [0, 0.9, 1.4, 1.9], sink: [0, 1.45, 2, 2.55], reel: 1.3, most: 3, up: 1.6, fall: 13, out: 2.3 };

/* do you hang on something: a net, a ladder, a rope, a ship's side (Session 3991; Michael, 28 Dec 2026: "They should be able to pull you off of netting/ladders if they lunge at you and grab you").
   The way out from it, [x, z], or null */
const OUT = [0, 0];
export function hangs(p) {
  const m = p.mode === 'mantle' && p.man && (p.man.way || p.boarding) ? p.man : null, w = m ? m.way : p.mode === 'ride' && p.hung; if (!m && !w) return null; let x, z;
  if (w && w.out) { x = w.out[0]; z = w.out[1]; if (w.frame) { const a = w.frame.world(0, 0, 0, _a), b = w.frame.world(x, 0, z, _b); x = b.x - a.x; z = b.z - a.z; } } else { x = m.x0 - m.x; z = m.z0 - m.z; }
  const l = Math.hypot(x, z) || 1; OUT[0] = x / l; OUT[1] = z / l; return OUT;
}

/* ---- where they take you: the nearest rail you can be walked to that has open water on the other side of it */
function decksAt(fn) { const F = G.fog, s = G.sail; if (F && F.pinned) for (const q of F.ships) if (fn(q.d, q.row.hull.out)) return true; return !!(s && s.on && s.ship.deck.out && fn(s.ship.deck, s.ship.deck.out)); }
export function openAt(x, z, by = 0.35) {
  if (decksAt((d, out) => { if (d.far(x, z)) return false; const l = d.local(_c.set(x, 0.5, z), _c); return out(l.x, l.z) < by; })) return false;
  for (const l of (G.fog && G.fog.links) || []) if (l.d.on && !l.d.far(x, z) && l.d.ground(x, z, 12, -1e9) > -1e8) return false;
  return Zones.sea.ground(x, z) < -6;
}
/* `P`: the deck (world/fogcrew.js, `planks`); from `q`, a place in the world. Rows { x, z, dx, dz, far, y }, nearest first; `any`: whatever stands in the way */
/* the same without a word of what stands between (`trail` goes over it): only that it is hers, and that there is open water under the rail there */
export function sides(P, q, rays = 32) {
  const D = P.deck, l = D.local(q, _b), x0 = l.x, y0 = l.y, z0 = l.z, o = [];
  for (let i = 0; i < rays; i++) { const a = i / rays * 6.2832, dx = Math.sin(a), dz = Math.cos(a); let s = 0; while (s < 18 && P.out(x0 + dx * s, z0 + dz * s) < -0.1) s += 0.15; if (s >= 18 || P.out(x0 + dx * (s + 0.9), z0 + dz * (s + 0.9)) < 0.15) continue;
    const w = D.world(x0 + dx * s, y0, z0 + dz * s, _a).clone(), v = D.world(x0 + dx * (s + 1), y0, z0 + dz * (s + 1), _a), ux = v.x - w.x, uz = v.z - w.z, n = Math.hypot(ux, uz) || 1; if (!openAt(w.x + ux / n * 1.3, w.z + uz / n * 1.3) || !openAt(w.x + ux / n * 2.4, w.z + uz / n * 2.4)) continue; o.push({ x: w.x + ux / n * 0.3 /* (a way on, for one who stands at the edge already) */, z: w.z + uz / n * 0.3, far: s }); }
  return o.sort((a, b) => a.far - b.far);
}
export function rails(P, q, any = false, rays = 24) {
  const D = P.deck, l = D.local(q, _b), x0 = l.x, z0 = l.z, o = []; let y0 = l.y; if (D.inside && D.inside(x0, y0 + 0.1, z0)) y0 = Math.max(y0, D.body.groundAt(x0, z0, y0 + 2.6)); /* (you are below: from the deck over you) */
  for (let i = 0; i < rays; i++) {
    const a = i / rays * 6.2832, dx = Math.sin(a), dz = Math.cos(a); let y = y0, s = 0, hit = false;
    for (s = 0.2; s < 18; s += 0.2) { const x = x0 + dx * s, z = z0 + dz * s; if (P.out(x, z) > -0.5) { hit = true; break; } const g = D.body.groundAt(x, z, y + 0.6); if (Math.abs(g - y) > (any ? 3 : 0.7) || (!any && D.body.blocked(x, g + 0.4, z, 0.22))) break; y = g; }
    if (!hit) continue; const w = D.world(x0 + dx * s, y, z0 + dz * s, _a).clone(), v = D.world(x0 + dx * (s + 1), y, z0 + dz * (s + 1), _a), ux = v.x - w.x, uz = v.z - w.z, n = Math.hypot(ux, uz) || 1;
    /* the rail is her top's, never a room's under it: from the cabin of your own ship the way out led down her stair, and he came up through her side on to the floor of her hold (Session 3991) */
    { const x = x0 + dx * s, z = z0 + dz * s; for (let k = 0; k < 3; k++) { const g = D.body.groundAt(x, z, y + 2.6); if (g > y + 0.9) y = g; else break; } } w.y = D.world(x0 + dx * s, y, z0 + dz * s, _a).y;
    /* straight out, or near enough: a rail met on a slant is a long way over */
    if (P.out(x0 + dx * (s + 0.9), z0 + dz * (s + 0.9)) < 0.15) continue; if (!openAt(w.x + ux / n * 1.7, w.z + uz / n * 1.7) || !openAt(w.x + ux / n * 2.6, w.z + uz / n * 2.6)) continue; o.push({ x: w.x, z: w.z, y: w.y, dx: ux / n, dz: uz / n, far: s });
  }
  return o.sort((a, b) => a.far - b.far);
}

/* ---- the bodies. A hand's place is before the chest: x to the right, y over the feet, z behind */
const HOLD = (k) => (P, t) => { const s = Math.sin(t * 5.2 + k * 2); P.rw = P.lw = 1; P.rh.set(0.17, 1.24 + 0.04 * s, -0.5); P.lh.set(-0.17, 1.2 - 0.04 * s, -0.5); P.rd.set(-0.3, 0.1, -1); P.lean = -0.2 - 0.06 * s; P.crouch = 0.12; P.head = 0.3; P.twist = 0.08 * s; };
const LOW = (P, t) => { const s = Math.sin(t * 2.3); P.rw = P.lw = 1; P.rh.set(0.12, 1.62 + 0.04 * s, -0.3); P.lh.set(-0.12, 1.56 - 0.04 * s, -0.3); P.rd.set(0, 1, -0.4); P.head = 0.5; P.lean = 0.1; };
/* you: pushed at him, twisting; and at each press a wrench of it (`Grip.jerk`) */
const FIGHT = (P, t) => { const j = Grip.jerk, s = Math.sin(t * 8.6), e = Grip.men.length > 1 ? 1 : 0; P.rw = P.lw = 1; P.rh.set(0.24 + 0.16 * j + 0.1 * e, 1.22 + 0.06 * s + 0.14 * j, -0.42 - 0.1 * j); P.lh.set(-0.24 - 0.1 * j - 0.1 * e, 1.18 - 0.06 * s, -0.4 + 0.2 * j); P.rd.set(0.2, 0.7, -0.7); P.lean = -0.24 - 0.12 * j; P.twist = 0.18 * s + 0.5 * j * Grip.wise; P.crouch = 0.16; P.head = -0.1 + 0.2 * j; };
/* the reach: `t` seconds of it. Back, with the arms wide and high; then all of him forward */
export const REACH = (f) => (P) => { const t = f.ht, w = smooth(0, 0.3, t), g = smooth(GRAB.wind - 0.03, GRAB.wind + 0.12, t), o = smooth(GRAB.wind + GRAB.lunge + 0.1, GRAB.wind + GRAB.lunge + 0.9, t), k = w * (1 - g); P.rw = P.lw = 1; P.rh.set(0.46 * k + 0.16 * g, lerp(1.0, 1.62, k) + 0.2 * g * (1 - o), -0.3 - 0.12 * k - 0.36 * g * (1 - o)); P.lh.set(-0.46 * k - 0.16 * g, lerp(1.0, 1.58, k) + 0.2 * g * (1 - o), -0.3 - 0.12 * k - 0.36 * g * (1 - o)); P.rd.set(0, 0.6, -0.8); P.lean = -0.26 * k + 0.46 * g * (1 - 0.4 * o); P.crouch = 0.1 * k + 0.14 * g; P.head = -0.1 * k - 0.2 * g; };

export const Grip = {
  off: false /* (a check's: nobody reaches) */, men: [], at: '', got: 0, last: -9, next: 0, who: null, jerk: 0, wise: 1, road: null, gone: 0, t: 0, bound: { v: 0, last: -9, say: '' }, step3: 0, count: { taken: 0, freed: 0, over: 0, up: 0 },
  get on() { return this.men.length > 0; },
  need() { return GRAB.need[Math.min(this.men.length, 3)] || 7; },

  /* ---- may this one reach now: nobody else is, and it is time */
  may(f, p) {
    if (this.who && (this.who.dead || this.who.gone || (this.who.hands !== 'reach' && this.who.hands !== 'grope'))) this.who = null; if (this.who && this.who !== f) return false;
    if (this.air) { if (p.mode !== 'dive' || G.t > this.air || this.air > G.t + 60) { this.air = 0; this.next = Math.max(this.next, G.t + GRAB.gasp); } else return false; }
    if (this.off || G.t < this.next || this.men.length >= GRAB.most || p.dead || p.rapt || !G.control || G.t < p.upT + 0.3 || (G.t < (this.hungT || 0) && G.t > this.hungT - 60 && hangs(p))) return false;
    if (this.men.length) return this.at === 'deck' || this.at === 'water'; return !p.down && (p.mode !== 'mantle' || !!hangs(p)) && p.mode !== 'rest' && p.mode !== 'talk' && p.mode !== 'roll';
  },
  begin(f) { this.who = f; f.hands = 'reach'; f.ht = 0; f.hhp = f.hp; f.touched = false; say('fog_reach', f.pos, 1); },
  stop(f, secs) { if (this.who === f) this.who = null; if (f.hands === 'reach') f.hands = ''; f.cool = secs; },
  /* his hands are on you: is that a hold? */
  lay(f, p) {
    this.who = null; if (this.men.length) { if (this.at !== 'deck' && this.at !== 'water') return false; } else {
      if (p.iframe || p.dead || (G.waterfight && G.waterfight.bursting(p)) /* (a kick away in the water, as a roll is on the planks; Session 3920) */) return false; if (p.block && G.t - p.parryT <= PARRY_WINDOW + (p.parryBonus || 0)) { f.hands = ''; f.onParried(p); G.emit('parry', p, f); this.next = G.t + GRAB.next; return false; }
      const wet = p.mode === 'dive' || p.wet > 0.9, off = hangs(p); if (off && G.t < (this.hungT || 0) && G.t > this.hungT - 60) return false;
      /* off whatever you hung on, and down with him (`over`): into the water, or on to what is under you */
      if (off) { const dir = [off[0], off[1]], d = take(p, f, 'held'); if (!d) return false; { const R = p.hung && p.hung.rope; if (R && R.free) R.free(p); /* (a rope that hangs: world/ropes.js) */ } p.man = null; p.hung = null; p.boarding = null; p.u = 0; d.grip = this; d.bound = this.bound; d.most = 1e9; p.armed = false; p.pose = FIGHT; this.road = null; this.at = 'over'; this.ot = 0; this.from = p.pos.clone(); this.dir = dir; this.off3 = this.pulled = true; p.grounded = false; this.count.off = (this.count.off || 0) + 1; say('fog_heave', p.pos, 1); }
      else       if (!wet) { if (p.mode === 'ride' && G.sail && G.sail.helm) G.sail.letGo(); if (!canTake(p)) return false; const d = take(p, f, 'held'); if (!d) return false; d.grip = this; d.bound = this.bound; d.most = 1e9; p.armed = false; p.grounded = true; p.airT = 0; p.pose = FIGHT; this.at = 'deck'; this.road = null; this.gone = 0; this.lift = 'flat'; }
      else { if (!G.diving) return false; if (p.mode !== 'dive') { if (p.gliding || p.down || p.mode !== 'move') return false; G.diving.enter(p, -3); } this.wet(p); }
      this.t = 0; this.got = 0; this.last = G.t; this.bound.v = 0; this.count.taken++; G.cam?.shake(0.3); G.emit('gripped', p, f);
    }
    f.hands = 'hold'; f.slot = [0, 1, 2].find((i) => !this.men.some((m) => m.slot === i)); f.lay = 0; f.hx = f.pos.x - p.pos.x; f.hy = f.pos.y - p.pos.y; f.hz = f.pos.z - p.pos.z; f.hhp = f.hp; f.act = null; f.mode = 'move'; this.men.push(f); this.next = G.t + GRAB.next; if (this.men.length > 1) G.cam?.shake(0.16);
    say('fog_grab', p.pos, 1); return true;
  },
  wet(p) { this.at = 'water'; p.clutch = this.bound; G.diving.hold = this; G.diving.breathT = 0; },

  /* ---- a press of attack */
  pull() { this.got++; this.last = G.t; this.bound.last = G.t; this.jerk = 1; this.wise = -this.wise; say('fog_wrench', G.player.pos, 0.5 + 0.3 * this.bound.v); if (this.got >= this.need()) this.shake(); else this.bound.v = this.got / this.need(); return true; },
  /* they are off you, all of them. `far`: you broke the top with the power on, and they are left a good way under */
  shake(far = false) {
    const p = G.player, men = this.men, at = this.at; this.men = []; this.next = G.t + (at === 'deck' ? GRAB.grace : GRAB.wet); this.air = at === 'water' ? G.t + GRAB.air : 0; this.count.freed++; if (this.pulled) { this.pulled = false; this.hungT = G.t + GRAB.again; } if (far) this.count.up++;
    for (const f of men) { let x = f.pos.x - p.pos.x, z = f.pos.z - p.pos.z; const l = Math.hypot(x, z) || 1; x /= l; z /= l; this.let(f); if (at === 'deck') { f.vel.x = x * 4.2; f.vel.z = z * 4.2; f.onStagger(GRAB.reel); } else { f.hands = 'swim'; f.off3 = (f.off3 || 0) + 1; f.stun = far ? 4 : 1.5; f.vel.set(x * 3.4, far ? -2 : -1.2, z * 3.4); } }
    /* and whoever was reaching to help him: his hands landed a moment after you were loose, and the respite never came (Session 3952) */ const w = this.who; if (w) { if (w.hands === 'grope') { w.hands = 'swim'; w.stun = 1.2; } this.stop(w, 1); }
    this.end(p, at); G.cam?.shake(0.35); say('fog_loose', p.pos, 1); G.emit('ungripped', p);
  },
  let(f) { f.hands = ''; f.slot = undefined; f.cool = 1; },
  /* what you are, let go of */
  end(p, at) {
    if (p.pose === FIGHT) p.pose = null; if (p.clutch === this.bound) p.clutch = null; if (G.diving && G.diving.hold === this) G.diving.hold = null; this.at = ''; this.bound.v = 0; this.jerk = 0; this.got = 0;
    const d = p.down; if (d && d.grip === this) { d.bound = null; d.grip = null; const v = p.vel.clone(); loose(p, d.by); if (at === 'over') { p.vel.copy(v); p.grounded = false; } else { /* half way up something: back down at the foot of it */ if (this.road && this.lift === 'up') { const T = this.road, i = T.pts.findIndex((q) => q.s >= this.gone); along(T, Math.max(0, T.pts[Math.max(0, i - 1)].s - 0.25), p.pos); } p.grounded = true; p.vel.set(0, 0, 0); } this.road = null; }
  },
  /* it is over whatever it was: you are dead, or it is another scene. They are left where they are */
  drop() { const p = G.player, men = this.men, at = this.at; this.men = []; this.who = null; for (const f of men) { this.let(f); if (at !== 'deck') f.hands = 'sink'; } if (at) this.end(p, at); },

  /* ---- each frame: who still has hold, and what the pull has come to. False when nobody has */
  tally(p, dt) {
    const had = this.men.length; this.men = this.men.filter((f) => { const ok = !f.dead && !f.gone && f.zone === p.zone && G.foes.includes(f) && f.hands === 'hold' && f.hp >= f.hhp - 0.01; if (!ok && !f.gone && f.hands === 'hold') { this.let(f); if (this.at !== 'deck') { f.hands = 'swim'; f.stun = 1.5; } } return ok; });
    if (had && !this.men.length) { const at = this.at; this.next = G.t + GRAB.grace; this.end(p, at); return false; }
    this.t += dt; this.jerk = Math.max(0, this.jerk - dt * 5); if (G.t - this.last > GRAB.idle) this.got = Math.max(0, this.got - GRAB.drain * dt); this.bound.v = clamp(this.got / this.need(), 0, 1);
    this.bound.say = this.at === 'water' && G.diving && G.diving.magic && p.mp > 8 ? 'power' : ''; if (p.down && p.down.grip === this && !this.men.includes(p.down.by)) p.down.by = this.men[0]; return this.men.length > 0;
  },
  /* on the planks and over the rail: what actors/taken.js would do for one who is carried */
  step(p, dt) {
    if (!this.tally(p, dt)) return; const n = this.men.length, Z = Zones[p.zone], d = p.down; p.iframe = true; d.kept = G.t;
    if (this.at === 'over') return this.over(p, dt);
    /* the way to the rail and over it, laid once: along the planks, up whatever is in the way and down it, and out over the side (`trail`, world/fogcrawl.js). You are on it from here on and nothing
       of hers is asked again, so there is nothing to catch on; at one pace, up as along (Michael, 28 Dec 2026: "They struggle greatly with pulling you over a small ledge"; Session 3952) */
    if (!this.road) { const P = this.deck(p), q = P && this.wayOut(P, p.pos); if (!q) { this.lost = (this.lost || 0) + dt; if (this.lost > 3) { this.lost = 0; this.shake(); return; } this.place(p, dt, -p.fx, -p.fz); p.vel.set(0, 0, 0); p.grounded = true; return; } this.lost = 0; this.road = laid(q, P.deck); this.gone = 0; }
    const T = this.road, [ux, uz] = heading(T, DIR, along(T, this.gone, _a)); d.view = this.view || (this.view = { pos: new V3() }); along(T, T.len, d.view.pos); d.view.pos.x += ux * 4; d.view.pos.z += uz * 4;
    /* a press holds you back a little */
    const v = GRAB.haul[n] * smooth(0.15, 0.6, this.t) * (1 - 0.45 * this.jerk); this.gone += v * dt; if ((this.step3 -= v * dt) <= 0) { this.step3 = 0.75; say('fog_drag', p.pos, 0.6 + 0.2 * n); }
    const on = along(T, this.gone, p.pos); this.lift = on.k; if (this.gone >= T.len) { this.goes(p, ux, uz); return; }
    const k = on.k === 'flat' ? 1 : 0; p.vel.set(ux * v * k, 0, uz * v * k); p.grounded = true; p.airT = 0; p.wet = 0; p.yaw = dampAngle(p.yaw, Math.atan2(-ux, -uz), 7, dt); d.clear.x = p.pos.x; d.clear.y = p.pos.y; d.clear.z = p.pos.z;
    this.place(p, dt, ux, uz);
  },
  /* to the nearest rail with open water under it, by the shortest way there is over what stands between; not over anything taller than your chest while there is another way */
  wayOut(P, q) {
    /* below, by her stair and her door to her open deck first */ const I = indoors(P.deck, q, null); if (I) { const e = I[I.length - 1], w = this.wayOut(P, new V3(e.x, e.y, e.z)); return w ? joined(I, w) : null; }
    let b = null, bs = 1e9; for (const R of sides(P, q)) { if (R.far > bs + 1) break; const w = trail(q, { x: R.x, z: R.z }, 1.2, true), l = w && w.brink ? w.reduce((a, e, i) => a + (i ? Math.hypot(e.x - w[i - 1].x, (e.y - w[i - 1].y) * 1.4, e.z - w[i - 1].z) : 0), 0) + (w.high > 1.45 ? 40 : 0) : 1e9; if (l < bs) { bs = l; b = w; } } return b;
  },
  deck(p) { const f = this.men.find((m) => m.on && m.on.has(p.pos)); return f ? f.on : this.men[0].on; },
  /* about you: one before you, going backward with you by the shoulders; one at each side with an arm */
  place(p, dt, ux, uz) {
    for (const f of this.men) {
      f.lay = Math.min(1, f.lay + dt / 0.28); const k = smooth(0, 1, f.lay), s = f.slot === 0 ? 0 : f.slot === 1 ? 1 : -1, a = s ? 0.14 : 0.62, b = s * 0.62; f.pos.x = p.pos.x + lerp(f.hx, ux * a - uz * b, k); f.pos.z = p.pos.z + lerp(f.hz, uz * a + ux * b, k); let y = p.pos.y; if (this.road && this.at === 'deck' && !s) y = along(this.road, Math.min(this.road.len, this.gone + a), _a).y; /* (he goes up before you) */ f.pos.y = lerp(y, f.pos.y, s || k < 1 ? 0 : Math.exp(-14 * dt)) + f.hy * (1 - k); f.vel.set(p.vel.x, 0, p.vel.z); f.grounded = true; f.yaw = dampAngle(f.yaw, Math.atan2(f.pos.x - p.pos.x, f.pos.z - p.pos.z), 12, dt); f.doing = f.held || (f.held = HOLD(f.slot));
    }
  },
  goes(p, x, z) { this.at = 'over'; this.off3 = false; this.ot = 0; this.from = p.pos.clone(); this.count.over++; p.grounded = false; say('fog_heave', p.pos, 1); G.cam?.shake(0.2); this.dir = [x, z]; },
  over(p, dt) {
    this.ot += dt; const t = this.ot, [x, z] = this.dir, F = this.from, y0 = p.pos.y, up = this.off3 ? 0.4 : GRAB.up;
    /* taken off a net he falls clear of her side, and never into it: what is solid beside him he goes down along, and planks under him stop him */
    if (this.off3) { const Z = Zones[p.zone], X = p.pos.x + x * GRAB.out * dt, W = p.pos.z + z * GRAB.out * dt; if (Z.blocked(X, y0 + 0.5, W, 0.25) || Z.blocked(X, y0 + 1.3, W, 0.25)) { F.x -= x * GRAB.out * dt; F.z -= z * GRAB.out * dt; } }
    p.pos.set(F.x + x * GRAB.out * t, F.y + up * t - GRAB.fall * t * t / 2, F.z + z * GRAB.out * t);
    if (this.off3) { const g = Zones[p.zone].groundAt(p.pos.x, p.pos.z, y0); if (g > waterAt(p.pos.x, p.pos.z, 0) - 0.6 && p.pos.y <= g) { p.pos.y = g; p.vel.set(0, 0, 0); p.grounded = true; p.airT = 0; this.at = 'deck'; this.road = null; this.gone = 0; this.t = 0; this.off3 = false; for (const f of this.men) f.on = (f.planksAt && f.planksAt(p.pos)) || f.on; say('land', p.pos, 1); G.cam?.shake(0.3); return; } } p.vel.set(x * GRAB.out, up - GRAB.fall * t, z * GRAB.out); p.grounded = false; p.airT = 0.2 + t; p.yaw = Math.atan2(-x, -z); this.place(p, dt, x, z); for (const f of this.men) f.pos.y += f.slot ? 0.05 : -0.25;
    const top = waterAt(p.pos.x, p.pos.z, 0); if (p.pos.y > top - 1.3 && t < 4) return;
    /* and under. (Where no body can go under, they have to let go) */
    const sp = Math.max(4, -p.vel.y); p.down = null; p.mode = 'move'; if (p.pose === FIGHT) p.pose = null; p.pos.y = top - 1.35; if (!G.diving) { this.at = 'water'; for (const f of this.men) f.hands = 'sink'; this.men = []; this.end(p, 'water'); return; }
    G.diving.enter(p, -Math.min(sp, 9)); G.diving.plunging = 0.7; say('plunge', p.pos, 1); this.wet(p); for (const f of this.men) f.lay = 0; if (G.fx) { G.fx.wy = top; G.fx.ripple(p.pos.x, p.pos.z, 2.2, 26); }
  },
  /* under water (game/diving.js, `swim`): the presses are read here. Answers how many have hold of you */
  under(p, dt, ctl) {
    if (!this.tally(p, dt)) return 0; if (ctl && Input.pressed('attack')) this.pull(); if (!this.men.length) return 0; Input.clear('attack');
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
    for (const f of this.men) { f.lay = Math.min(1, f.lay + dt / 0.4); const k = smooth(0, 1, f.lay), [x, y, z] = [[0, -0.95, -0.34], [0.42, -0.7, 0.12], [-0.42, -0.6, 0.1]][f.slot]; f.pos.x = p.pos.x + lerp(f.hx, x * c + z * s, k); f.pos.y = p.pos.y + lerp(f.hy, y, k); f.pos.z = p.pos.z + lerp(f.hz, z * c - x * s, k); f.vel.copy(p.vel); f.yaw = dampAngle(f.yaw, Math.atan2(f.pos.x - p.pos.x, f.pos.z - p.pos.z), 10, dt); f.doing = LOW; }
    return this.men.length;
  },
  /* once a step from what keeps the crews (world/fogtie.js) */
  update() {
    const p = G.player; if (!this.at) return; if (p.dead) { this.drop(); return; }
    if (this.at === 'water') { if (p.mode !== 'dive') this.shake(true); } else if (!p.down || p.down.grip !== this) { const men = this.men; this.men = []; for (const f of men) this.let(f); this.end(p, 'deck'); }
  },
  sink: GRAB.sink,
};

/* ---- one of them on a deck, with you on it: he comes, he waits his turn, he reaches. The whole of his mind (world/fogcrew.js asks it) */
export function hands(f, dt, p, up = !!hangs(p)) {
  const H = GRAB.hung, high = p.pos.y - f.pos.y, reaches = up ? high > H[1] && high < H[2] : high > -0.9 && high < 1.25, touch = up ? H[0] : GRAB.touch, dx = p.pos.x - f.pos.x, dz = p.pos.z - f.pos.z, d = Math.hypot(dx, dz) || 1, want = Math.atan2(-dx, -dz), still = () => { f.vel.x = damp(f.vel.x, 0, 8, dt); f.vel.z = damp(f.vel.z, 0, 8, dt); };
  if (f.hands === 'reach') {
    f.ht += dt; if (f.hp < f.hhp - 0.01) { Grip.stop(f, 1.6); Grip.next = Math.max(Grip.next, G.t + 0.7); if (f.mode === 'move') { f.mode = 'hurt'; f.mt = 0.45; } return; }
    const t = f.ht, W = GRAB.wind, E = W + GRAB.lunge; f.doing = f.rch || (f.rch = REACH(f)); if (t < W) { still(); f.yaw = dampAngle(f.yaw, want, t < W - 0.14 ? 6 : 1.5, dt); return; }
    if (t < E) { f.vel.x = f.fx * GRAB.step; f.vel.z = f.fz * GRAB.step; if (!f.touched && d < touch && reaches && (f.fx * dx + f.fz * dz) / d > 0.3) { f.touched = true; if (!Grip.lay(f, p) && f.hands === 'reach') { f.ht = E; f.vel.multiplyScalar(0.3); } } return; }
    still(); if (t > E + GRAB.rest) Grip.stop(f, 0.5); return;
  }
  f.yaw = dampAngle(f.yaw, want, 5, dt); if (d < GRAB.from && reaches && f.cool <= 0 && Grip.may(f, p)) { still(); Grip.begin(f); return; }
  if (up) { still(); if (d < 4.5) f.doing = GROPE; return; }
  /* round you while he waits, at arm's length and a half: nearer only when it is his turn */
  const turn = f.cool <= 0 && G.t > Grip.next - 0.5 && !Grip.who, R = turn ? 1.35 : 2.2; if (d > R + 0.15) f.steer(p.pos.x, p.pos.z, d > 5 ? f.k.run : f.k.fight, dt); else if (d < R - 0.4) { f.vel.x = damp(f.vel.x, -dx / d * 1.1, 6, dt); f.vel.z = damp(f.vel.z, -dz / d * 1.1, 6, dt); } else { const k = f.sideways || (f.sideways = f.id.charCodeAt(f.id.length - 1) % 2 ? 0.7 : -0.7); f.vel.x = damp(f.vel.x, -dz / d * k, 5, dt); f.vel.z = damp(f.vel.z, dx / d * k, 5, dt); }
  if (d < 4.5) f.doing = GROPE;
}
/* coming at you: the arms a little out before him, feeling */
const GROPE = (P, t) => { const k = Math.sin(t * 1.9); P.rw = P.lw = 0.9; P.rh.set(0.24, 1.12 + 0.05 * k, -0.46); P.lh.set(-0.22, 1.16 - 0.05 * k, -0.42); P.rd.set(0, 0.2, -1); P.lean = 0.16; P.head = 0.1; };

