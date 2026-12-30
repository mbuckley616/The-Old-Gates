/* global THREE */
/* How stone's places ask for a thing (Session 4098). Michael, 29 Dec 2026, of the first two: "The charge was sweet, the wall was not as clear / intuitive. I had to look back here to know what to do."
   So, in every one of them, and in one manner with the hall of the gate (Session 4091): WHAT IS LIT WITH THE GATE'S WRITING IS WHERE THERE IS SOMETHING TO DO, and nothing else there is; it brightens as one comes near; and
   what no eye can guess, which key and when, is one line at the foot of the screen, in the box the crypt's hints stand in: shown while it is wanted, gone once it has been done.
     Hint.ask(key, pad, words)   this step's line; the first who asks has it. `key` is '' where there is none to press
     Hint.end()                  at the foot of a place's tick: a line nobody asked for goes
     Lit                         writing that is lit by itself: `ring`, `line`, `mesh`; `to(k, dt)` how bright */
import { G } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { Runes, ownLight } from './mark-loch-stone.js';

const GIFTS = new Set(['The Wall', 'The Pillar', 'The Crack', 'The Charge', 'The Boulders']);
export const Hint = {
  want: null, on: false, line: '',
  ask(key, pad, words) { if (!this.want) this.want = [Input.pad ? pad : key, words]; },
  end() { const p = G.player, q = p && !p.dead && G.control && !p.rapt && !G.cinematic ? this.want : null; this.want = null; if (q) { this.on = true; this.zone = G.zone; if (!this.gone) this.gone = setInterval(() => { if (G.zone !== this.zone) this.clear(); }, 250); /* (a place that has been left has no more ticks to take its line away) */ this.line = q[1]; const told = q[0] && G.hud.bt > 0 && GIFTS.has(G.hud.bTitle.textContent) /* (the gift's own banner has just said that key: one thing at a time; Session 4099) */; G.hud.teach(told ? '' : (q[0] ? '<b>' + q[0] + '</b>' : '') + q[1]); } else if (this.on) this.clear(); },
  clear() { this.on = false; clearInterval(this.gone); this.gone = 0; this.line = ''; G.hud.teach(''); },
};

export class Lit {
  constructor(crest = 0, span = 12) { this.R = new Runes(); this.L = ownLight(0, crest, span); this.k = 0; this.crest = crest; this.s = 0; }
  /* a ring lying on `y(x, z)`: its middle line's radius and half its breadth; `size` the writing's, 0 for a plain line */
  ring(x, z, y, r, hw, size = 0) { const n = r * Math.PI * 2; this.R.strip((s, w) => { const a = s / r, q = r + w * hw, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; return [X, y(X, Z), Z]; }, 0, n, hw, size, 1, { level: true, step: 0.35 }); return this; }
  /* a line of writing between two places, lying on `y(x, z)`, or up a face whose way across is `side` */
  line(a, b, hw, size, o = {}) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1, q = o.side || [-d[2] / h, 0, d[0] / h], s0 = this.s; this.R.strip((s, w) => { const k = (s - s0) / l, x = a[0] + d[0] * k + q[0] * w * hw, z = a[2] + d[2] * k + q[2] * w * hw; return [x, o.y ? o.y(x, z) : a[1] + d[1] * k + q[1] * w * hw, z]; }, s0, s0 + l, hw, size, 1, { level: true, step: o.y ? 0.8 : 12 }); this.s = s0 + l; return this; }
  mesh(name, g) { this.m = this.R.mesh(name, this.L); g.add(this.m); return this; }
  to(k, dt) { this.k += (k - this.k) * Math.min(1, dt * 3); if (dt > 1) this.k = k; this.L.uK.value = this.k; this.m.visible = this.k > 0.01; }
  /* where there is something to do now: brighter near it, and it swells if nothing is done */
  call(on, d, dt, idle = 0) { this.to(on ? 1.0 + 0.7 * Math.max(0, 1 - d / 16) + Math.min(1, Math.max(0, idle - 12) / 6) * (0.5 + 0.5 * Math.sin(G.t * 4.2)) : 0, dt); }
}
