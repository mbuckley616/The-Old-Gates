/* global THREE */
// A ship to steer (Session 3698; backlog stage 7; docs/regions/the-sea.md, section 3), on her test links and nowhere else: the
// world's flag `ship` says which of three ways she lies (`START`), only a jump-in sets it, and without it nothing here is made,
// drawn or asked. Nothing about her is saved.
//   At the wheel: forward and back are more sail and less, and it stays; left and right turn the wheel, which she answers slowly
// and turns tighter for at half sail; the mouse looks. The wind helps and never stops her (`PACE`). Let go of the wheel and she
// goes on as she was set, and her deck is walked, fought on and leapt from while she does (world/deck.js).
//   She grounds softly, comes off by herself and is never held: whatever she touches takes the way off her and her sails in,
// pushes her clear, and leaves her to be steered away. Gone over her side, she takes her sails in and waits for you.
import { G, say } from './ctx.js';
import { S, flag } from './state.js';
import { Input } from '../core/input.js';
import { Zones } from '../world/collide.js';
import { heightAt } from '../world/land.js';
import { U } from '../render/shared.js';
import { BELOW } from '../world/ship-below.js';
import { Below } from '../world/ship-below-live.js';   /* the rooms under her decks (Session 3861) */
import { Boarding } from '../world/seaships-climb.js';   /* and up the side of anybody else's (Session 3937) */
import { Gangway } from '../world/gangway.js';   /* where she lies at a quay (Session 3863) */
import { buildShip, half, railY, outside, RING, SHIP, THIN } from '../world/ship.js';
import { Wake } from '../render/wake.js';
import { Swell, mawIn } from '../world/swell.js';
import { Hull } from '../world/hull.js';   /* what she can take (Session 3973), on its links alone */
import { Sinking } from '../world/sinking.js';
import '../world/hullyard.js';
import { wayOf } from '../actors/climb.js';
import { angDelta, clamp, damp, lerp, smooth } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), L = SHIP.len / 2, HELM = [0, SHIP.quarter, SHIP.helm[2] + 0.74];
/* metres a second at full sail with the wind behind, beside and against her; half sail is half of it. `gain` and `lose`: how
   quickly she comes to a pace and falls off it (a second's share of what is missing) */
export const PACE = { behind: 16, beside: 14, against: 10, half: 0.5, gain: 0.3, lose: 0.2, wait: 1 };
/* radians a second with the wheel hard over: lying still, at half sail, at full; `wheel`: the seconds from amidships to hard over, `back`: and
   to come back by itself; `answer`: how quickly her head follows. At 14 m/s that is a circle of 90 m across the radius, at 7 one of 33 */
export const HELMS = { still: 0.075, half: 0.215, full: 0.155, wheel: 1.1, back: 1.4, answer: 1.0 };
/* the view at the wheel: this much further off than on foot, and this much higher */
export const VIEW = { far: 23, lift: 6.5, secs: 1.3 };
/* on the open sea's swell (Session 3805; world/swell.js): she takes the mean of it under her, so a wave shorter than she is hardly moves her, and comes to it
   slowly. `rise`, `nod`, `lean`: how quickly (radians a second) and how far it is damped; the last two never go past `most` (radians: 4.3 and 4 degrees). `side`: how much of
   the slope across her she takes. `burst`: how far the sea must stand over her bow's own waterline, in metres, for it to be thrown up */
export const RIDE = { rise: [2.8, 0.8], nod: [2.6, 0.8, 0.075], lean: [1.5, 0.8, 0.07], side: 0.6, burst: 0.55 };
/* past this from the middle of the vale the sea is no longer drawn well, and she is turned back as off a shoal */
const FAR = 4800;
/* where each link has her: [x, z, yaw], and what she does there */
export const START = { helm: [560, 380, -Math.PI / 2], deck: [960, 480, 0], shore: [386, 372, 0.12] };
const ROUND = { x: 1290, z: 480, r: 330 };   /* the round she sails by herself, sunwise, out on the open water */

export const Sail = {
  lee: 1,   /* how much of the wind reaches her sails: another ship can lie between (world/seaships.js; Session 3862) */
  zone: 'vale', panel: false, on: false, get cross() { return !!G.crossing && G.crossing.on; }, ship: null, wake: null, w: null, kind: null, x: 0, z: 0, yaw: 0, v: 0, set: 0, rud: 0, spin: 0, wheel: 0, heel: 0, y: 0, pitch: 0, roll: 0, t: 0, helm: false, viewK: 0, off: 0, nx: 0, nz: 0, hitAt: -9, away: 0, auto: false, autoT: 0, creak: 3, push: 0, lash: null, sea: { y: 0, v: 0, p: 0, pv: 0, r: 0, rv: 0, wet: 0, at: -9 },
  sync() {
    const want = G.started && (G.zone === 'vale' || (flag('sea') && (G.zone === 'sea' || G.zone === 'coast')) || (START[flag('ship')] || 0).zone === G.zone /* a link of a region no ship crosses to yet: the Mark's (Session 4008) */) && !G.opening ? flag('ship') || null : null; if (want === this.kind && S.w === this.w) return;
    const load = S.w !== this.w && S.w.zone === G.zone; this.w = S.w; if (this.kind) this.end(); this.kind = want; if (want) { this.begin(START[want] ? want : 'helm'); if (this.cross) G.crossing.back(S.w.sea, load); /* (a save taken up: where it left her, not where the link begins; Session 3860) */ }
  },
  begin(kind) {
    if (!this.ship) { this.ship = buildShip('vale', BELOW); this.wake = new Wake(half, SHIP.len); const was = G.surfaceAt; G.surfaceAt = (x, z) => { const p = G.player; return Sail.on && p.deck === Sail.ship.deck && outside(...Sail.own(x, z)) < 0.5 ? 'step_wood' : was(x, z); }; }
    const st = START[kind], [x, z, yaw] = Array.isArray(st) ? st : [...(st.on || [0, 0]), st.yaw]; this.zone = this.ship.deck.zone = G.zone;
    Object.assign(this, { on: true, x, z, yaw, v: st.v || 0, set: st.set || 0, rud: 0, spin: 0, wheel: 0, heel: 0, t: 0, helm: false, viewK: 0, off: 0, hitAt: -9, away: 0, lash: null, auto: kind === 'deck', autoT: 0 }); Swell.fresh = true; Swell.force = st.blow === undefined ? null : st.blow; this.sea.at = -9;
    G.scene.add(this.ship.root, this.wake.group); if (G.nameShipOn) G.nameShipOn(this.ship.root); /* on her stern, what she is called (world/ship-name.js; Session 3931) */ this.wake.clear(); this.ship.deck.lay(); Zones.vale.wide = FAR + 60; if (st.zone) Zones[st.zone].wide = FAR + 60; if (flag('sea')) G.crossing.begin(this);   /* leaving one coast for another (game/crossing.js; Session 3789): its links alone, and it comes with the files that are fetched after the start (world/far.js) */
    this.sway(0); this.place(true); Below.begin(this); this.draw(0);   /* (last: the sea she is set on is the crossing's to say) */
  },
  end() { Gangway.end();
    if (this.cross) G.crossing.end(); this.lee = 1; if (this.helm) this.letGo(); const p = G.player; if (p.riding && p.riding.ship) p.riding = null;
    Sinking.clear(); Below.end(); this.ship.deck.lift(); this.ship.root.removeFromParent(); this.wake.group.removeFromParent(); Zones.vale.wide = undefined; this.on = false; this.show(false);
  },
  own(x, z) { _b.set(x, this.y, z).applyMatrix4(this.ship.deck.inv); return [_b.x, _b.z]; },
  get fx() { return -Math.sin(this.yaw); }, get fz() { return -Math.cos(this.yaw); },
  /* the way the wind blows, as the grass has it */
  wind() { const w = U.uWind.value, l = Math.hypot(w.x, w.y) || 1; return [w.x / l, w.y / l]; },
  /* the pace the wind gives her as she lies: 1 behind her, -1 against */
  fair() { const [x, z] = this.wind(); return this.fx * x + this.fz * z; },
  pace() { const c = this.fair(); return c > 0 ? lerp(PACE.beside, PACE.behind, c) : lerp(PACE.beside, PACE.against, -c); },
  /* the sea is flat and she rocks on it: a slow roll, a slower nod, a hand's breadth of rise; more of each on a rough day */
  sway(dt) {
    this.t += dt; const t = this.t, w = G.weather && G.weather.now, rough = 1 + 1.4 * (w && w.rain || 0), k = clamp(this.v / 14, 0, 1.2), [wx, wz] = this.wind(), side = (wx * Math.cos(this.yaw) - wz * Math.sin(this.yaw)) * this.ship.sails.full;
    this.heel = damp(this.heel, clamp(-this.spin * this.v * 0.022 - side * 0.03, -0.09, 0.09), 1.1, dt);
    this.roll = this.heel + rough * (0.011 * Math.sin(t * 0.83) + 0.006 * Math.sin(t * 0.51 + 1)); this.pitch = rough * (0.006 + 0.005 * k) * Math.sin(t * 0.97 + 0.6) + 0.006 * k; this.y = rough * 0.07 * Math.sin(t * 0.71);
    if (Swell.stirs(this.x, this.z, L)) this.ride(dt); Hull.lay(this);
  },
  /* the swell under her, asked at ten places along her two sides: how high it stands, and how it slopes along her and across. `dt` nothing: she is set on it as it is */
  ride(dt) {
    const s = this.sea, c = Math.cos(this.yaw), n = Math.sin(this.yaw); let h = 0, along = 0, across = 0, z2 = 0;
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) for (const x of [-3, 3]) { const z = a * L, q = Swell.at(this.x + x * c + z * n, this.z - x * n + z * c); h += q; along -= q * z; across += q * x; z2 += z * z; }
    const cap = (v, m) => m * Math.tanh(v / m), t = mawIn(this.x, this.z), to = [h / 10, cap(along / z2, lerp(RIDE.nod[2], 0.35, Math.min(1, t * 2.5))), cap(RIDE.side * across / 90, lerp(RIDE.lean[2], 0.3, Math.min(1, t * 2.5)))];   /* (on the side of a whirl she leans as it does) */
    if (!(G.t - s.at < 0.5)) { s.y = to[0]; s.p = to[1]; s.r = to[2]; s.v = s.pv = s.rv = 0; } s.at = G.t;
    for (let left = dt; left > 1e-6; left -= 1 / 60) { const d = Math.min(left, 1 / 60), go = (x, v, t, [w, z]) => v + (w * w * (t - x) - 2 * z * w * v) * d; s.v = go(s.y, s.v, to[0], RIDE.rise); s.y += s.v * d; s.pv = go(s.p, s.pv, to[1], RIDE.nod); s.p += s.pv * d; s.rv = go(s.r, s.rv, to[2], RIDE.lean); s.r += s.rv * d; }
    this.y += s.y; this.pitch += s.p; this.roll += s.r;
    /* the bow come down into one: it is thrown up on both sides of her, as hard as she met it */
    const bx = this.x - n * (L - 1), bz = this.z - c * (L - 1), wet = Swell.at(bx, bz) - this.y - Math.sin(this.pitch) * (L - 1), was = s.wet; s.wet = wet;
    if (dt > 0 && was <= RIDE.burst && wet > RIDE.burst && this.v > 3 && G.t - (s.hit || -9) > 1.6) { s.hit = G.t; this.dash(bx, bz, clamp((wet - was) / dt / 2.4, 0.25, 1) * clamp(this.v / 12, 0.4, 1)); }
  },
  dash(x, z, k) {
    _a.set(x, Swell.at(x, z), z); say('ship_slap', _a, 0.3 + 0.7 * k); if (G.noDraw || !G.fx) return; const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), y = _a.y;
    for (let i = 0; i < 40 + 90 * k; i++) { const e = i & 1 ? 1 : -1, back = Math.random() * 3.5, out = 1.2 + back * 0.4, w = 1.5 + Math.random() * 4 * k; G.fx.soft.emit(x - this.fx * back + cy * e * out, y + 0.2, z - this.fz * back - sy * e * out, this.fx * this.v * 0.6 + cy * e * w, (2.2 + Math.random() * 4.6) * (0.55 + 0.6 * k), this.fz * this.v * 0.6 - sy * e * w, 0.8 + Math.random() * 0.8, 0.1 + Math.random() * 0.14, 0.92, 0.95, 0.97, 0.5, 8, 0.5, 0.5); }
  },
  place(jump) { this.ship.deck.set(this.x, this.y, this.z, this.yaw, this.pitch, this.roll, jump); this.ship.root.matrix.copy(this.ship.deck.m); this.ship.root.matrixWorldNeedsUpdate = true; },

  /* what she would be in at a place: null, or the way out of it. The land under her keel, whatever stands in the water, the boats, and what her
     masts would meet */
  touch(x, z, yaw) {
    const c = Math.cos(yaw), s = Math.sin(yaw), Z = Zones[this.zone], decks = Z.decks, depth = this.zone === 'sea' ? Z.ground : heightAt, far = this.cross ? 1e9 : FAR; let n = 0, nx = 0, nz = 0, rock = false; const hit = (px, pz) => { const dx = x - px, dz = z - pz, l = Math.hypot(dx, dz) || 1; nx += dx / l; nz += dz / l; n++; };
    Z.decks = decks && decks.length > 1 ? decks.filter((d) => d !== this.ship.deck && !d.pair /* (hooked to her: world/searaid.js) */) : null;
    for (const [lx, lz] of RING) {
      const px = x + lx * c + lz * s, pz = z - lx * s + lz * c;
      if (depth(px, pz) > -(SHIP.draught + 0.35) || Math.abs(px) > far || Math.abs(pz) > far) { hit(px, pz); continue; }
      for (const y of [-1, 0.4, 1.2, 2.6]) if (Z.blocked(px, y, pz, 0.35)) { hit(px, pz); rock = true; break; }
    }
    for (const [mz, h] of SHIP.masts) for (const o of [-3.5, 0, 3.5]) { const px = x + o * c + mz * s, pz = z - o * s + mz * c; if (Z.blocked(px, h * 0.45, pz, 0.6) || Z.blocked(px, h * 0.8, pz, 0.6)) { hit(px, pz); rock = true; } }
    Z.decks = decks;
    for (const b of this.zone === 'vale' && G.builtOf.vale ? G.builtOf.vale.boats.list : []) { const q = b.hull.position, r = b.hull.rotation.y; for (const k of [-0.42, 0, 0.42]) { const px = q.x - Math.sin(r) * k * b.b.len, pz = q.z - Math.cos(r) * k * b.b.len, dx = px - x, dz = pz - z; if (outside(dx * c - dz * s, dx * s + dz * c) < 1.4) hit(px, pz); } }
    if (!n) return null; const l = Math.hypot(nx, nz); return l > 0.01 ? { x: nx / l, z: nz / l, n, rock } : { x: Math.sin(yaw), z: Math.cos(yaw), n, rock };
  },
  /* on she goes, or is turned back */
  go(dt) {
    const x = this.x + this.fx * this.v * dt, z = this.z + this.fz * this.v * dt; this.off = Math.max(0, this.off - dt);
    const S = this.stream ? this.stream(dt) : null;   /* water that goes somewhere, with her on it: { x, z, spin } a second (world/mark-shore-whirl.js; Session 4014) */
    const px = (this.off > 0 ? this.nx * 1.5 * dt : 0) + (S ? S.x * dt : 0), pz = (this.off > 0 ? this.nz * 1.5 * dt : 0) + (S ? S.z * dt : 0);
    const yaw = this.yaw + (this.spin + (S ? S.spin : 0)) * dt; if (Math.abs(this.v) < 0.01 && !px && !pz && Math.abs(this.spin) < 1e-4) return;
    const h = this.touch(x + px, z + pz, yaw); if (!h) { this.x = x + px; this.z = z + pz; this.yaw = yaw; return; }
    const fast = this.v; this.nx = h.x; this.nz = h.z; this.off = 1.6;
    if (G.t - this.hitAt > 2.5 && fast > 0.8) {
      Hull.struck({ x: h.x, z: h.z, fast, rock: h.rock });
      this.hitAt = G.t; const hard = h.rock && fast > 6; _a.set(this.x, 0, this.z); say(hard ? 'ship_rock' : 'ship_ground', _a, clamp(fast / 9, 0.35, 1)); if (G.player.deck === this.ship.deck) G.cam.shake(hard ? 0.55 : 0.16);
      if (this.set) { this.trim(0); if (this.helm) G.emit('note', hard ? 'She has struck. Her sails are in.' : 'She has touched. Her sails are in.'); }
    }
    this.v = Math.min(this.v * Math.exp(-7 * dt), 2); this.spin *= Math.exp(-5 * dt);
    /* off it by her own weight, a little each step, for as long as there is less of it that way */
    const q = [this.x + h.x * 1.5 * dt, this.z + h.z * 1.5 * dt], k = this.touch(q[0], q[1], this.yaw); if (!k || k.n <= h.n) { this.x = q[0]; this.z = q[1]; }
  },
  trim(n) { n = clamp(n, 0, 2); if (n === this.set) return; const more = n > this.set; this.set = n; _a.set(this.x, 9, this.z); say(more ? 'ship_canvas' : 'ship_furl', _a, 0.8); },

  update(dt) {
    this.sync(); if (!this.on) return;
    const p = G.player, d = this.ship.deck, I = Input, ctl = G.control && !G.paused && !p.dead && this.helm; let want = 0;
    if (this.helm && (p.dead || p.down || p.zone !== this.zone || p.mode !== 'ride')) this.letGo();
    if (ctl) {
      const mv = this.mv || (this.mv = [0, 0]); if (!I.move(mv)) mv[0] = mv[1] = 0; const step = mv[1] > 0.6 ? 1 : mv[1] < -0.6 ? -1 : 0;
      if (step && step !== this.held) this.trim(this.set + step); this.held = step; want = Math.abs(mv[0]) > 0.15 ? clamp(mv[0] * 1.42, -1, 1) : 0;
    } else this.held = 0;
    /* by herself, on her round (the link on deck): the wheel turned toward the circle's line, whoever is not at it */
    if (this.auto && !this.helm) {
      this.autoT += dt; if (this.autoT > 2.2 && this.set < 2 && !this.away) this.trim(2);
      const dx = this.x - ROUND.x, dz = this.z - ROUND.z, r = Math.hypot(dx, dz), a = Math.atan2(dz, dx) + clamp((r - ROUND.r) / 60, -1, 1) * 0.6 + 24 / ROUND.r; want = clamp(-angDelta(this.yaw, Math.atan2(Math.sin(a), -Math.cos(a))) * 2.6, -1, 1);   /* sunwise round it: where she should be heading is square to the line out */
    }
    if (this.lash !== null) want = this.lash;   /* the wheel made fast, for a check */
    /* with nobody aboard she takes her sails in and waits */
    this.away = p.deck === d ? 0 : this.away + dt + (p.wet > 0.4 ? 1 : 0); const waits = this.away > 0.9 && !p.dead; if (waits) want = 0;
    this.rud += clamp(want - this.rud, -dt / (want ? HELMS.wheel : HELMS.back), dt / (want ? HELMS.wheel : HELMS.back));
    const was = this.wheel; this.wheel = this.rud * 2.6; if (this.helm && Math.floor(this.wheel / 0.52) !== Math.floor(was / 0.52)) say('ship_wheel', p.pos, 0.5);
    const top = waits || G.fogHeld || G.tradeHeld /* (lines on her that are not hers: world/fogtie.js; Session 3851; and a trader alongside, until a sail is set: world/seaships-trade.js; Session 3910) */ ? 0 : this.pace() * [0, PACE.half, 1][this.set] * (1 - 0.5 * (G.fogK || 0)) /* there is little wind in the fog that stays */ * this.lee * Hull.pace; this.v = damp(this.v, top, waits ? PACE.wait : top > this.v ? PACE.gain : PACE.lose, dt); if (!top && this.v < 0.05) this.v = 0;
    const k = this.v / 14, turn = k < 0.5 ? lerp(HELMS.still, HELMS.half, k * 2) : lerp(HELMS.half, HELMS.full, Math.min(1, k * 2 - 1)); this.spin = damp(this.spin, G.fogHeld || G.tradeHeld ? 0 : -this.rud * turn * Hull.wheel, HELMS.answer * Hull.wheel, dt);
    if (!Sinking.wreck && !Gangway.tie(this, dt)) this.go(dt); /* (her lines have hold of her, or she is being shoved off: Session 3943) */ if (this.cross) G.crossing.swell(dt); Hull.update(dt); this.sway(dt); this.place(false); d.step(dt); this.stand(dt); this.climbed(); this.reach(dt); this.vault(dt); this.draw(dt); this.sounds(dt); this.guests(); if (this.cross) G.crossing.update(dt); Below.update(dt); Gangway.update(this);
  },
  /* the body at the wheel, and the view from it */
  stand(dt) {
    const p = G.player; this.viewK = clamp(this.viewK + (this.helm ? dt : -dt * 1.4) / VIEW.secs, 0, 1);
    if (p.riding && p.riding.ship) { const e = smooth(0, 1, this.viewK); const m = 1 - 0.74 * (G.fogK || 0); /* (in the fog that stays the view comes in to the wheel, or she is out of her own sight: world/fogbank.js; Session 3817) */ p.riding.far = VIEW.far * m * e - 1.1 * 1; p.riding.lift = VIEW.lift * m * e; if (!this.helm && this.viewK <= 0) p.riding = null; }
    if (!this.helm) return; this.at = Math.min(1, this.at + dt * 3); this.ship.deck.world(HELM[0], HELM[1], HELM[2], _a); p.pos.lerp(_a, this.at >= 1 ? 1 : 1 - Math.exp(-12 * dt)); p.yaw += angDelta(p.yaw, this.yaw) * (1 - Math.exp(-12 * dt)); p.vel.set(0, 0, 0); p.grounded = true; p.airT = 0;
  },
  take() {
    const p = G.player; if (this.helm || !this.on) return; this.helm = true; this.at = 0; this.held = 0; p.wet = 0; p.mode = 'ride'; p.act = null; p.block = false; p.armed = false; p.keepOut = false; p.target = null; p.sneak = false; p.vel.set(0, 0, 0); p.pose = hands; Input.clear('jump'); Input.clear('attack');
    p.riding = { ship: true, k: 0, far: -1.1, lift: 0, yaw: 0, follow: 0, pace: '', walk: null, clear() {} }; say('ship_wheel', p.pos, 0.7);
  },
  letGo() { const p = G.player; this.helm = false; if (p.pose === hands) p.pose = null; if (p.mode === 'ride') { p.mode = 'move'; p.vel.set(0, 0, 0); p.grounded = true; p.airT = 0; } },
  /* what interact would do (game/play.js): the wheel, or the rungs up her side out of the water */
  prompt() {
    const p = G.player; if (!this.on || !G.started || G.paused || !G.control || G.panelOpen || p.dead || p.zone !== this.zone) return null;
    { const q = Sinking.prompt(); if (q) return q; }
    if (this.helm) return this.at >= 1 ? Gangway.prompt(this) || { type: 'ship', label: 'Let go of the wheel', go: () => this.letGo() } : null;
    if (p.mode !== 'move' || p.down || p.act) return null; const l = this.ship.deck.local(p.pos, _a);
    if (!Sinking.down && p.grounded && p.deck === this.ship.deck && Math.abs(l.y - SHIP.quarter) < 0.7 && Math.hypot(l.x, l.z - HELM[2]) < 1.35) return { type: 'ship', label: 'Take the wheel', go: () => this.take() };
    if ((p.wet > 0.8 || p.icy) && Math.abs(l.z - SHIP.ladder) < 3.6 && Math.abs(Math.abs(l.x) - half(SHIP.ladder / L)) < 2.4) return { type: 'ship', label: 'Climb aboard', go: () => this.climb(Math.sign(l.x) || 1) };
    return (G.raid ? G.raid.prompt() : null) /* a rope to cut (world/searaid.js; Session 3911) */ || Boarding.prompt() || Hull.prompt() || Below.prompt() || (G.crewmates ? G.crewmates.prompt() : null) /* your chair at the crew's table (world/crew-aboard.js; Session 3953) */ || (G.fog ? G.fog.prompt() : null);   /* a net to climb or a lantern to light, among the ships in the fog (world/fogbank.js; Session 3817) */
  },
  /* swimming at her side by the rungs is asking for them: a third of a second of it and he is on them, with nothing to press */
  /* a jump that meets her side with her rail in reach of the hands, and is still held towards her, catches it and goes over. Her rail stands higher than a jump from most quays and decks:
     one at a run cleared it by a hand, and one who walked to the edge and jumped fell between the two, three times in four (the fog's last leap; Session 3863) */
  caught() {
    const p = G.player, mv = this.mv || (this.mv = [0, 0]); if (this.helm || p.dead || p.down || p.act || p.mode !== 'move' || p.grounded || p.gliding || p.leaping || p.icy || p.wet > 0.1 || p.airT < 0.15 || p.vel.y > 2.5 || G.paused || !G.control || !Input.move(mv)) return false;
    const d = this.ship.deck, l = d.local(p.pos, _a), s = Math.sign(l.x) || 1, t = l.z / L, w = Math.abs(l.x) - half(t), up = railY(t) - l.y; if (Math.abs(t) > 0.85 || w < 0 || w > 1.25 || up < 0.25 || up > 1.4) return false;
    const y = G.cam.yaw, wx = -Math.sin(y) * mv[1] + Math.cos(y) * mv[0], wz = -Math.cos(y) * mv[1] - Math.sin(y) * mv[0]; if (-s * (wx * Math.cos(this.yaw) - wz * Math.sin(this.yaw)) < 0.4) return false;
    d.world(s * (half(t) - 0.8), railY(t) - 0.1, l.z, _b); p.mantle({ x: _b.x, y: _b.y, z: _b.z }, this.yaw + s * Math.PI / 2); p.man.lip = [s * half(t), railY(t), l.z]; p.boarding = d; p.deck = d; p.deckK = 1; return true;
  },
  reach(dt) {
    if (this.caught()) return; const p = G.player; if (this.helm || p.dead || p.down || p.act || p.mode !== 'move' || !(p.wet > 0.8 || p.icy) || G.paused || !G.control) { this.push = 0; return; }
    const l = this.ship.deck.local(p.pos, _a), s = Math.sign(l.x) || 1, w = Math.abs(l.x) - half(SHIP.ladder / L), mv = this.mv || (this.mv = [0, 0]); if (w > 1.3 || w < -0.5 || Math.abs(l.z - SHIP.ladder) > 3 || !Input.move(mv)) { this.push = 0; return; }
    const y = G.cam.yaw, wx = -Math.sin(y) * mv[1] + Math.cos(y) * mv[0], wz = -Math.cos(y) * mv[1] - Math.sin(y) * mv[0], into = -s * (wx * Math.cos(this.yaw) - wz * Math.sin(this.yaw));
    this.push = into > 0.4 ? this.push + dt : 0; if (this.push > 0.33) { this.push = 0; this.climb(s); }
  },
  /* her rungs as they are drawn (world/ship.js), for the body on them (Session 3905) */
  rungs(s) {
    const R = this.ways || (this.ways = {}); if (R[s]) return R[s]; const t = SHIP.ladder / L, w = half(t), p = []; for (let i = 0; i < 9; i++) { const y = -0.7 + i * 0.44; p.push([s * (w * lerp(0.93, 1, clamp((y + 1.9) / 5, 0, 1)) + 0.15), y, SHIP.ladder]); }
    return (R[s] = wayOf({ p, out: [s, 0], y0: -0.67, step: 0.44, frame: this.ship.deck, edge: [s * w, railY(t), SHIP.ladder] }));
  },
  climb(s) {
    const p = G.player, d = this.ship.deck, t = SHIP.ladder / L, w = half(t); d.world(s * (w + 0.5), -1.2, SHIP.ladder, _a); d.world(s * (w - 0.8), railY(t) - 0.1, SHIP.ladder, _b);
    p.pos.x = _a.x; p.pos.z = _a.z; p.boarding = d; p.mode = 'mantle'; p.u = 0; p.act = null; p.block = false; p.vel.set(0, 0, 0); p.yaw = this.yaw + s * Math.PI / 2; p.man = { x0: _a.x, y0: p.pos.y, z0: _a.z, x: _b.x, y: _b.y, z: _b.z, secs: 1.7, way: this.rungs(s) }; say('step_water', p.pos, 0.8);
  },
  /* One who skates at her side at speed goes over it (Session 3825): thrown up off the last of the ice, over the rail and down on her planks, wherever they
     met her but at her very ends. Nothing is pressed: holding on at her is the asking. The height is worked out for the rail and the deck that are there, for
     she and the sea both rise and fall; and it is flown toward the plank, not aimed once, so it comes down on it at any number of steps a second */
  vault(dt) {
    const p = G.player, d = this.ship.deck; let q = this.leap;
    if (q) {
      if (p.dead || p.down || p.mode !== 'move' || p.grounded || G.t > q.end + 1) { if (p.grounded && q.t > 0.1) { say('step_wood', p.pos, 1); p.vel.x *= 0.2; p.vel.z *= 0.2; } this.leap = null; return; }
      q.t += dt; const left = Math.max(q.end - G.t, 0.08); d.world(q.x, q.y, q.z, _a); p.vel.x = clamp((_a.x - p.pos.x) / left, -16, 16); p.vel.z = clamp((_a.z - p.pos.z) / left, -16, 16); return;
    }
    if (!p.icy || !p.grounded || p.deck === d || p.mode !== 'move' || p.act || p.dead || !G.control || G.paused) return;
    const v = Math.hypot(p.vel.x, p.vel.z), l = d.local(p.pos, _a), out = outside(l.x, l.z); if (out > clamp(v * 0.42, 1.6, 7)) { this.press = 0; return; }
    /* stopped against her, and still holding on at her: a moment of that will do as well */
    if (v < 2) { this.press = p.skate && p.skate.has ? (this.press || 0) + dt : 0; if (this.press < 0.3) return; } else this.press = 0;
    /* where her side will be met, going on as they are */
    const c = Math.cos(this.yaw), n = Math.sin(this.yaw), s = Math.sign(l.x) || 1, end = Math.abs(l.z) > L * 0.8; let vx = p.vel.x * c - p.vel.z * n, vz = p.vel.x * n + p.vel.z * c; if (v < 2) { vx = end ? 0 : -s; vz = end ? -Math.sign(l.z) : 0; } const w = Math.hypot(vx, vz);
    let z1 = l.z; if (end) { if (vz * -Math.sign(l.z) < w * 0.5) return; z1 = Math.sign(l.z) * L * 0.72; } else { if (vx * -s < w * 0.35) return; z1 += vz / Math.abs(vx) * Math.max(0, Math.abs(l.x) - SHIP.beam / 2); z1 = clamp(z1, -L * 0.8, L * 0.8); }
    const z = z1 > 1.6 && z1 < 6 ? 1.6 : z1 > -10.5 && z1 < -7 ? -7 : z1, t = z / L, x = s * Math.max(0.5, half(t) - 1.35), y = d.body.groundAt(x, z, 8); if (y < 1 || y > 6) return;
    const run = Math.hypot(l.x - x, l.z - z), over = end ? 1 - Math.abs(L - Math.abs(z)) / Math.max(1.5, Math.abs(l.z - z)) : 1 - Math.abs(half(t) - Math.abs(x)) / Math.max(1.5, Math.abs(l.x - x)); let T = 0.7, vy = 0;
    for (; T < 1.5; T += 0.05) { vy = (y - l.y + 12 * T * T) / T; const at = T * Math.min(over + 0.06, 1), to = T * Math.max(over - 0.08, 0); if (Math.min(l.y + vy * at - 12 * at * at, l.y + vy * to - 12 * to * to) > railY(t) + 0.3) break; }
    if (run / T > 15) return; if (G.schools) G.schools.icy(false); this.leap = { x, y, z, t: 0, end: G.t + T }; p.vel.y = vy; p.grounded = false; p.airT = 0; p.softFall = true; p.yaw = Math.atan2(-p.vel.x, -p.vel.z); say('jump', p.pos, 1); this.dash(p.pos.x, p.pos.z, 0.25);
  },
  climbed() { const p = G.player, d = p.boarding; if (d && p.mode !== 'mantle') { p.boarding = null; p.deck = d; p.deckK = 1; } },   /* (hers whose side it was: world/seaships-climb.js; Session 3937) */

  draw(dt) {
    const s = this.ship, c = G.camera ? G.camera.position : null, near = !c || Math.hypot(c.x - this.x, c.z - this.z) < 1400; s.root.visible = near; if (!near) return;
    const [wx, wz] = this.wind(), cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), lx = wx * cy - wz * sy, lz = wx * sy + wz * cy, waits = this.away > 0.9;
    /* the yards are braced so that the wind is across them; the canvas is fullest with it behind */
    s.sails.update(dt, G.t, waits ? 0 : this.set, lerp(0.45, 1, (this.fair() + 1) / 2) * (0.94 + 0.06 * Math.sin(this.t * 0.7)) * (0.12 + 0.88 * this.lee), clamp(-lx * 0.4, -0.4, 0.4), lx, lz); s.yards(s.sails.brace);
    s.wheel.rotation.z = -this.wheel; s.root.updateMatrixWorld(true);
    this.wake.update(dt, this.x, this.z, this.yaw, this.x - this.fx * (L - 1), this.z - this.fz * (L - 1), this.v);
    /* spray off the bow */
    if (!G.noDraw && G.fx && this.v > 6) { this.spray = (this.spray || 0) + dt * (this.v - 5) * 2.4; while (this.spray >= 1) { this.spray -= 1; const e = Math.random() < 0.5 ? -1 : 1, bx = this.x + this.fx * (L - 1.2) + cy * e * 1.3, bz = this.z + this.fz * (L - 1.2) - sy * e * 1.3; G.fx.soft.emit(bx, 0.3 + Swell.at(bx, bz), bz, this.fx * this.v * 0.55 + cy * e * (1.5 + Math.random() * 2), 1.4 + Math.random() * 2.2, this.fz * this.v * 0.55 - sy * e * (1.5 + Math.random() * 2), 0.6 + Math.random() * 0.4, 0.13, 0.92, 0.95, 0.97, 0.5, 7, 0.5, 0.5); } }
    { let n = 0; if (c && this.viewK > 0) { G.camera.getWorldDirection(_a); const d = (_a.x * this.fx + _a.z * this.fz) / (Math.hypot(_a.x, _a.z) || 1); n = d > 0 ? smooth(0.35, 0.75, d) : 2 * smooth(-0.6, -0.82, d); } THIN.value = n * smooth(0.3, 1, this.viewK); }
    this.show(this.helm);
  },
  sounds(dt) {
    if (!G.sound || !G.sound.hold) return; const p = G.player, far = Math.max(0, outside(...this.own(p.pos.x, p.pos.z))), k = clamp(this.v / 15, 0, 1), n = clamp(1 - far / 45, 0, 1); const sea = Swell.k * (0.5 + 0.5 * Swell.blow), work = Math.abs(this.sea.pv) + Math.abs(this.sea.rv); G.sound.hold('hull', n * n * Math.min(1, 0.12 + 0.88 * k + 0.25 * sea), Math.max(k, 0.45 * sea));   /* (the sea is heard at her side though she lies still) */
    this.creak -= dt * (0.5 + k + Math.abs(this.spin) * 5 + (Swell.k > 0 ? work * 22 : 0)); if (this.creak <= 0) { this.creak = 3 + Math.random() * 5; const m = SHIP.masts[Math.random() < 0.5 ? 0 : 1]; this.ship.deck.world(0, 3, m[0], _a); say('ship_creak', _a, 0.35 + 0.3 * k); }
  },
  /* at the wheel: how much sail she has, and where the wind is */
  show(on) {
    const h = G.hud && G.hud.root; if (!h) return;
    if (!this.bar) { if (!on) return; const d = this.bar = document.createElement('div'); d.className = 'ship-sail'; d.style.cssText = 'position:absolute;left:50%;bottom:86px;transform:translateX(-50%);display:flex;gap:12px;align-items:center;padding:5px 14px;background:rgba(20,14,8,.5);border:1px solid rgba(196,170,120,.45);border-radius:4px;color:#e4d3a8;font-size:14px;letter-spacing:.04em;white-space:nowrap;opacity:0;transition:opacity .4s;pointer-events:none'; d.innerHTML = '<span></span><span style="opacity:.75"></span>'; h.appendChild(d); }
    const f = this.fair(), a = ['Sails in', 'Half sail', 'Full sail'][this.set], b = f > 0.5 ? 'the wind behind you' : f < -0.5 ? 'the wind against you' : 'the wind beside you'; this.bar.style.opacity = on ? '1' : '0'; if (!on || this.said === a + b) return; this.said = a + b; this.bar.children[0].textContent = a; this.bar.children[1].textContent = b;
  },
  /* the deck's link: two enemies come up out of the bow after ten seconds */
  guests() {
    if (this.kind !== 'deck' || this.w.shipGuests || this.t < 10 || !G.muster) return; const p = G.player; if (p.deck !== this.ship.deck) return; this.w.shipGuests = true; const d = this.ship.deck;
    const l = G.muster([[-1.35, -7.2], [1.35, -7.0]].map(([x, z], i) => { d.world(x, SHIP.waist + 0.05, z, _a); return { id: 'ship:guest:' + i, kind: 'bandit', zone: 'vale', x: _a.x, y: _a.y, z: _a.z, yaw: this.yaw + Math.PI }; }));
    for (const f of l) { f.homeDeck = d; f.deck = d; f.deckK = 1; f.aggro(true); }
  },
};
/* both hands on the wheel, going round with it a little way and changing their hold */
function hands(P) { const g = ((Sail.wheel * 0.55 + 0.6) % 1.2 + 1.2) % 1.2 - 0.6; P.rw = P.lw = 1; P.rh.set(Math.cos(0.25 - g) * 0.46, 0.98 + Math.sin(0.25 - g) * 0.46, -0.46); P.lh.set(-Math.cos(0.25 + g) * 0.46, 0.98 + Math.sin(0.25 + g) * 0.46, -0.46); P.rd.set(0, 0.2, -1); P.lean = 0.05; }
G.sail = Sail;
