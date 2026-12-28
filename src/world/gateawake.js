/* global THREE */
/* The Wind gate wakes (Session 3831). In the first act, with the Sky Leviathan down, its ring gives the light (world/act-gate.js), and the hall answers it, once.
   Michael, 27 Dec 2026, of the fountain's stone: "whoa - this is something important that will give me power".

     0 to 2.4 s    every line of writing in the hall goes out, and the lamps with it. No wind at all. The script runs in to the ring and climbs whoever
                   stands there: the moment an old stone gives (fx/awaken.js), with its chord, but you are free in it
     2.4 s         the chord arrives, and one great gust sets out from the ring, down the keeper's ground and out into the hall, slow at first; all that
                   is written is lit behind it, and the hung rings swing into line as it reaches them
     7.8 s         it is over. From then on, in that world, the hall is awake: the writing is always lit, low; the rings turn together, one way; the wind is warmer

   Nothing is given here: the light is yours, and saved, before this begins. The view is never touched and nothing can hurt you while it lasts. */
import { G } from '../game/ctx.js';
import { flag } from '../game/state.js';
import { U } from '../render/shared.js';
import { acting, LIT } from '../game/act-one.js';
import { Moment } from '../fx/awaken.js';
import { GLOW_U } from './glow.js';
import { HOLD } from './gatewind.js';

export const WAKE = { at: 2.4, over: 7.8, ring: [0, 1, -252] };
const clamp = (x) => Math.max(0, Math.min(1, x)), ramp = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
/* how far the front has got, t seconds in: past the hall's south wall in under four */
export const front = (t) => { const u = t - WAKE.at; return u < 0 ? -99 : 5 * u + 12 * u * u; };
let acc = 0;
export const Wake = {
  t: -1, awake: false, line: 0,
  begin(s) {
    this.t = 0; const p = G.player, y = s.y === undefined ? 0.42 : s.y; p.upT = Math.max(p.upT || 0, G.t + WAKE.over + 1);
    Moment.begin('gift', { free: true, magic: 'wind', into: 'chest', floor: y, heart: [s.x, y + 0.3, s.z], o: { zone: 'gate', form: 'flat' }, drawn: null });
  },
  update(dt) {
    const u = GLOW_U.uWake.value, p = G.player; if (G.zone !== 'gate' || !p) { if (this.awake || this.t >= 0) { this.t = -1; this.awake = false; this.line = 0; u.set(-99, 1, 0, 0); HOLD.k = HOLD.bed = 1; HOLD.blow = HOLD.warm = 0; G.gateAwake = false; } return; }
    const lit = acting() && flag(LIT);
    if (!lit && acting() && Math.hypot(p.pos.x, p.pos.z + 252) < 16) Moment.ready();   /* its sounds and its shaders, before they are wanted */
    if (this.t < 0) { this.awake = lit; G.gateAwake = lit; u.set(-99, 1, lit ? 1 : 0, 0); HOLD.k = HOLD.bed = 1; HOLD.blow = 0; HOLD.warm = lit ? 1 : 0; this.line = 0; return; }
    const was = this.t; this.t += dt; const t = this.t, f = front(t), on = ramp(t, WAKE.at - 0.05, WAKE.at + 0.15), d = Math.hypot(p.pos.x, p.pos.y - 1, p.pos.z + 252) - f;
    u.set(f, 1 - ramp(t, 0.05, 0.7), ramp(t, 6.2, WAKE.over), on * (1 - ramp(t, 5.6, WAKE.over)));
    HOLD.k = 0; HOLD.bed = t < WAKE.at ? 1 - ramp(t, 0, 0.5) : ramp(t, WAKE.at, WAKE.at + 0.2); HOLD.blow = t < WAKE.at ? 0 : 1.7 * Math.exp(-d * d / 300) + 0.5 * (1 - ramp(t, 4, WAKE.over)); HOLD.warm = ramp(t, 5, WAKE.over);
    this.line = ramp(t, 3.4, 4.7) * (1 - ramp(t, 6, WAKE.over)); this.awake = G.gateAwake = t > WAKE.at;
    if (was < WAKE.at && t >= WAKE.at) G.cam.shake(0.5);
    if (t > WAKE.at) { const x = p.pos.x, z = p.pos.z + 252, l = Math.hypot(x, z) || 1; U.uWind.value.set(x / l, z / l, 1 + 3 * Math.exp(-d * d / 400)); this.dust(dt, f); }
    if (t >= WAKE.over) this.t = -1;
  },
  /* what the front carries, near whoever is looking: dust along the floor and up the air of the keeper's ground */
  dust(dt, f) {
    const F = G.fx, c = G.camera && G.camera.position; if (!F || G.noDraw || !c || f > 110) return; acc = Math.min(acc + dt, 0.1);
    while (acc > 1 / 60) { acc -= 1 / 60; for (let i = 0; i < 9; i++) { const a = (Math.random() - 0.5) * 2.4, x = Math.sin(a) * f, z = -252 + Math.cos(a) * f; if (Math.abs(x) > 12.6 || Math.hypot(x - c.x, z - c.z) > 45) continue; const s = 16 + Math.random() * 14, y = Math.random() ** 2 * 9; F.soft.emit(x, y + 0.1, z, Math.sin(a) * s, 0.6, Math.cos(a) * s, 0.7, 0.05 + Math.random() * 0.06, 0.9, 0.92, 0.95, 0.5, 0, 0.6); F.glow.emit(x, y + 0.2, z, Math.sin(a) * s, 0.4, Math.cos(a) * s, 0.5, 0.035, 0.86, 0.9, 0.93, 1, 0, 0.5); } }
  },
};
G.Wake = Wake;
