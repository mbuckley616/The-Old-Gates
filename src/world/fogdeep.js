/* global THREE */
// The open sea under you (Session 3904; Michael, 28 Dec 2026: "having the water be diveable, but showing nothing but dark open ocean below would be a good addition - should trigger
// some thalassophobia").
//   Out on the open sea anybody can go under (game/diving.js), and only there: the vale's water and the two coasts' hold a body up as they always did, unless a link's own flag says otherwise.
// There is no bed to it and nothing in it. Over you the light, and the hulls lying black against it; about you blue, further than you would like; under you less and less, and then none.
//   HOW THAT IS DRAWN costs nothing that a dive did not cost: the haze takes its colour from how deep the eye is and which way each part of the picture looks (fx/underwater.js, `uDeep`), and
// nothing is drawn below at all.
//   SOMETHING, now and then: far down, and only after one has been under a while, a long darkness goes slowly by in the dark (`uBeast`). It is a shade darker than what is behind it. It never comes
// nearer, it is never lit, nobody names it, and a player who looks for it will mostly not find it. It is not to be made plainer than this.
import { G, say } from '../game/ctx.js';
import { S } from '../game/state.js';
import { Under } from '../fx/underwater.js';
import { damp, rng, smooth } from '../core/util.js';

/* `after`: seconds under, and `deep`: metres down, before there may be anything; `chance`: that a dive so long has it; `lasts`: seconds it takes to go by; `down`: how far under the eye it is */
export const BEAST = { after: 7, deep: 5, chance: 0.55, lasts: 19, down: 46, wide: 34 };
export const Deep = {
  on: 0, t: 0, n: 0, go: null, k: 0,
  /* once a step, wherever you are (game/crossing.js) */
  update(dt) {
    const F = S.w.flags || {}, p = G.player, D = G.diving, sea = G.zone === 'sea' && !!F.sea, here = sea || !!G.Diving && G.Diving.wrecked() /* (or by your own ship, lying off Portclare; Session 4059) */; if (!p) return;
    /* the sea's own: taken up as you come out on to it, and put away as you leave */
    if (!F.dive) { if (here && !D) this.sync(); else if (!here && D) { if (p.mode === 'dive') { D.hold = null; D.surface(p); } this.sync(); } }
    if (!Under.built) return; const T = G.seatown, open = sea && !(T && T.pinned); this.on = damp(this.on, open ? 1 : 0, 3, dt); if (!open) this.on = 0; Under.deep = this.on;
    const u = G.diving && G.diving.under && open; if (!u) { if (this.t) { this.t = 0; this.n++; this.go = null; } Under.beast.w = 0; return; }
    this.t += dt; if (!this.go && this.t > BEAST.after && p.pos.y < -BEAST.deep) { const R = rng('deep:' + (S.w.day || 0) + ':' + this.n), on = this.always || R() < BEAST.chance; this.go = { t: 0, on, a: R() * 6.283, off: (R() - 0.5) * 24, x: p.pos.x, z: p.pos.z }; if (on) say('deep_far', null, 0.8); }
    const g = this.go; if (!g || !g.on || g.t > BEAST.lasts) { Under.beast.w = 0; return; } g.t += dt; const q = g.t / BEAST.lasts, s = (q - 0.5) * 2 * BEAST.wide * 1.7; Under.beast.set(g.x + Math.sin(g.a) * s + Math.cos(g.a) * g.off, g.z + Math.cos(g.a) * s - Math.sin(g.a) * g.off, g.a, smooth(0, 0.25, q) * smooth(1, 0.75, q));
  },
  sync() { const A = G.Diving; if (A) A.sync(); },
};
void THREE;
