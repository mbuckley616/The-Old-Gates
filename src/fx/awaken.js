// The moment an old stone wakes, and the moment it gives (Session 3826).
import { G, say } from '../game/ctx.js';
export const LASTS = { reveal: 3.4, gift: 3.6 }, HOLD = 3.2, TELL = 2.4;
export const Moment = {
  on: false, st: null, kind: null, t: 0, then: null, told: null,
  begin(kind, st, then, told) {
    if (this.on) this.cut(); Object.assign(this, { on: true, st, kind, t: 0, then: then || null, told: told || null }); const p = G.player;
    say('heal', p.pos); if (kind === 'gift') { p.rapt = true; p.vel.x = p.vel.z = 0; p.upT = Math.max(p.upT, G.t + LASTS.gift + 0.4); } return true;
  },
  update(dt) {
    if (!this.on) return; const p = G.player; this.t += dt; if (p.dead || G.zone !== this.st.o.zone) { this.cut(); return; }
    if (this.kind === 'gift') { if (this.t > HOLD) p.rapt = false; else p.vel.x = p.vel.z = 0; if (this.t > TELL) this.tell(); }
    if (this.t >= LASTS[this.kind]) this.cut();
  },
  tell() { const f = this.told; this.told = null; if (f) f(); },
  /* over, or cut short: whatever was owed is done, once */
  cut() { if (!this.on) return; this.on = false; this.st = null; G.player.rapt = false; this.tell(); const f = this.then; this.then = null; if (f) f(); },
};
