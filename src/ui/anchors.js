// A place to tie up, told of while you have the wheel (Session 3987; Michael, 28 Dec 2026: "I also think that there should be some sort of 'anchor' icon that shows up when you
// get close-ish to a dock (within 100m or so). Maybe also show it on minimap").
//   IN THE WORLD    an anchor over the water where she would lie, from `TIE.seen` metres (world/gangway.js), pale as a sign over a door is, with how far off she is. The moment *Tie up* is
//                   offered it is gold in a ring, so that one learns the distance by it. It goes when she is tied up, and while nobody could tie up there.
//   THE SMALL MAP   the same anchor at the same time, held at the map's edge where the place is beyond it; never over a quest's diamond or the N (it slides round), and never on top of your own arrow, which at sea is where a hundred metres would put it.
// Which places those are is asked of `Gangway.near`, so a new berth needs nothing. The setting is the doors' (`doors`): a quay is a door for a ship. The small map keeps its anchor either way.
import { G } from '../game/ctx.js';
import { Gangway, TIE } from '../world/gangway.js';
import { smooth } from '../core/util.js';

const _v = new THREE.Vector3(), HIGH = 5 /* metres over the water */, CLEAR = 17 /* the small map's own units, from its middle */;
const LINES = '<circle cx="0" cy="-8.2" r="2.1"/><path d="M0 -6V8.6M-4.2 -3H4.2M-8 2.2Q-6.8 8.2 0 8.8Q6.8 8.2 8 2.2M-9.6 4.6L-8 2.2 -5.6 3.6M9.6 4.6L8 2.2 5.6 3.6"/>';
const ART = `<svg viewBox="-15 -15 30 30"><circle class="f" r="13.5"/><g class="u">${LINES}</g><g class="o">${LINES}</g><circle class="r" r="13.5"/></svg>`;
const set = (e, k, v) => { if (e['_' + k] !== v) { e['_' + k] = v; e.style[k] = v; } };

export const Anchors = {
  e: null, a: 0, at: null,
  /* asked by whoever draws first in a frame, and good for that frame */
  find() { if (this.t !== G.t || !G.t) { this.t = G.t; this.at = G.zone && G.sail ? Gangway.near(G.sail) : null; } return this.at; },
  draw(root, dt, on) {
    const m = this.find(); if (!this.e) { if (!m || !on) return; const e = this.e = document.createElement('div'); e.className = 'wanchor'; e.innerHTML = `<i>${ART}</i><b></b>`; root.append(e); this.b = e.lastChild; }
    let a = m && on ? smooth(TIE.seen, TIE.seen - 12, m.d) : 0;
    if (a) {
      _v.set(m.x, HIGH, m.z).project(G.camera); const x = _v.x * 0.5 + 0.5, y = 0.5 - _v.y * 0.5; if (_v.z > 1 || x < 0.015 || x > 0.985 || y < 0.02 || y > 0.97) a = 0;
      else { set(this.e, 'transform', `translate(${(x * innerWidth).toFixed(1)}px,${(y * innerHeight).toFixed(1)}px) scale(${(1 - 0.2 * smooth(10, 100, m.d)).toFixed(3)})`); const t = m.now ? '' : Math.round(m.d) + ' m'; if (this.said !== t) this.b.textContent = this.said = t; if (this.now !== m.now) this.e.classList.toggle('now', this.now = m.now); }
    }
    this.a += (a - this.a) * Math.min(1, dt * 7); set(this.e, 'opacity', this.a < 0.02 ? '0' : this.a.toFixed(2));
  },
  mini(g, P, r, marks = [], turn = 0) {
    const m = this.find(); if (!m) return; let [x, y] = P(m.x, m.z); const keep = () => { const dx = x - r, dy = y - r, d = Math.hypot(dx, dy) || 1, k = Math.min(r - 11, Math.max(CLEAR, d)) / d; x = r + dx * k; y = r + dy * k; }; keep();
    /* it gives way to a quest's diamond and to the N, sideways round the map, where they lie the same way */
    const at = marks.map((q) => { const [a, b] = P(q.x, q.z), d = Math.hypot(a - r, b - r) || 1, k = Math.min(1, (r - 9) / d); return [r + (a - r) * k, r + (b - r) * k]; }); at.push([r + Math.sin(turn) * (r - 9), r - Math.cos(turn) * (r - 9)]);
    const ang = Math.atan2(y - r, x - r), far = Math.hypot(x - r, y - r), hit = (a) => at.some((q) => Math.hypot(r + Math.cos(a) * far - q[0], r + Math.sin(a) * far - q[1]) < 14);
    for (let i = 0, a = ang; i < 13; i++) { a = ang + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 4 / far; if (!hit(a)) { x = r + Math.cos(a) * far; y = r + Math.sin(a) * far; break; } }
    g.save(); g.translate(x, y); g.lineCap = g.lineJoin = 'round'; if (m.now) { g.fillStyle = '#f0d080'; g.strokeStyle = '#7a5a10'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 8.6, 0, 7); g.fill(); g.stroke(); }
    for (const [ink, w] of [['#f0e0b8', 3.6], ['#2e1c0c', 1.6]]) { if (m.now && w > 3) continue; g.strokeStyle = ink; g.lineWidth = w; g.beginPath(); g.arc(0, -4.6, 1.3, 0, 7); g.moveTo(0, -3.2); g.lineTo(0, 5.2); g.moveTo(-2.6, -1.4); g.lineTo(2.6, -1.4); g.moveTo(-4.8, 1.4); g.quadraticCurveTo(-4, 5, 0, 5.3); g.quadraticCurveTo(4, 5, 4.8, 1.4); g.stroke(); }
    g.restore();
  },
};
G.Anchors = Anchors;
