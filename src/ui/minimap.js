/* The small map's ground (Session 3975). Michael, 28 Dec 2026: "We need much better minimap detail". The same drawing as a town's map (ui/plan.js: everything that is built, seen from
   straight above), cut into squares of `TILE` metres that are drawn once each, in the time frames leave over, when you come near, and kept: ten times a second the small map only copies
   from them (`ground`). Till a square is there, the region's own map is under it, as it always was.
   Over the ground go the signs of the doors (`over`; ui/townmap.js), the same as on the town's map: one that can be gone into has one and no other has. Indoors it shows the ways out and
   on, and the stairs.
   It is turned with the view, what is ahead of you at the top, and an N on its rim keeps the north; at sea alone it is the chart, north up (ui/hud.js, `drawMini`) */
import { G } from '../game/ctx.js';
import { nextInSpareTime } from '../core/idle.js';
import { mapOf } from '../world/mapmarks.js';
import { allSpots } from '../game/play.js';
import { planSteps, drawable, warm } from './plan.js';
import { doorsOf, drawSign, townOf } from './townmap.js';

const TILE = 96, KEEP = 14, TOWN = 84, WILD = 150, EDGE = 20;   /* (EDGE, pixels: the shade of a slope is read three metres to either side) */
const tiles = new Map(); let busy = null, doors = [], doorsAt = -1e9, doorsIn = '', width = WILD;
export const stats = { made: 0, longest: 0, copies: 0 };
/* one square, in steps; its edges are drawn a little over and cut off, so that no line of the pen stops at a seam */
function* tile(key, region, i, j, px) {
  const over = EDGE / px * TILE, o = { region, x0: i * TILE - over, x1: (i + 1) * TILE + over, z0: j * TILE - over, z1: (j + 1) * TILE + over, w: px + EDGE * 2, pen: Math.max(0.8, px / TILE / 3.4), later: true };
  const g = planSteps(o); let s; for (;;) { const t = performance.now(); s = g.next(); stats.longest = Math.max(stats.longest, performance.now() - t); if (s.done) break; yield; }
  const put = (cv) => { busy = null; if (!cv) return; const c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').drawImage(cv, -EDGE, -EDGE); tiles.set(key, { c, t: performance.now() }); stats.made++; if (tiles.size > KEEP) { let k = null, old = Infinity; for (const [q, v] of tiles) if (v.t < old) { old = v.t; k = q; } tiles.delete(k); } };
  Promise.resolve(s.value).then(put, () => { busy = null; });
}
/* the squares the round takes in, those missing asked for one at a time, the nearest first. (None while nothing is being drawn: a suite that steps the game has no use for them) */
export function ground(g, x, z, span, n, fine) {
  const px = fine > 1 ? 512 : 320, half = span / 2 * 1.02, now = performance.now(), burned = G.burned && G.burned.on ? 'b' : ''; let want = null, best = 1e9; stats.copies++;
  for (let j = Math.floor((z - half) / TILE); j <= Math.floor((z + half) / TILE); j++) for (let i = Math.floor((x - half) / TILE); i <= Math.floor((x + half) / TILE); i++) {
    const key = G.region + burned + ':' + i + ':' + j + ':' + px, t = tiles.get(key), k = n / span;
    if (t) { t.t = now; g.drawImage(t.c, n / 2 + (i * TILE - x) * k - 0.25, n / 2 + (j * TILE - z) * k - 0.25, TILE * k + 0.5, TILE * k + 0.5); continue; }
    const d = Math.hypot((i + 0.5) * TILE - x, (j + 0.5) * TILE - z); if (d < best) { best = d; want = [key, i, j]; }
  }
  if (want && !busy && (!G.noDraw || miniMap.always) && drawable(G.region) && warm()) { busy = { at: now }; nextInSpareTime(tile(want[0], G.region, want[1], want[2], px)); }
}
/* how much ground is shown, metres across: less in a town, so that one can walk by it; it eases from one to the other */
export function span(dt = 0.1) { const p = G.player.pos, to = townOf(G.region, p.x, p.z) ? TOWN : WILD; width = Math.abs(width - to) < 0.5 ? to : width + (to - width) * Math.min(1, dt * 3); return width; }

const SIGN = { cave: 'down', gate: 'gate' };
/* what stands on the ground: `P` puts a place on the small map */
export function over(g, P, half, open) {
  const p = G.player.pos, n = performance.now(), zone = G.zone;
  if (n - doorsAt > 1500 || doorsIn !== zone) { doorsAt = n; doorsIn = zone; doors = open ? doorsOf(G.region) : allSpots().filter((s) => s.zone === zone && (s.door || s.act === 'leave')).map((s) => ({ x: s.x, z: s.z, y: s.y, kind: 'door', s })); }
  if (!open) { for (const d of doors) { if (d.s.when && !d.s.when()) continue; const q = P(d.x, d.z); if (Math.hypot(q[0] - half, q[1] - half) < half - 5) doorway(g, q[0], q[1], d.y !== undefined && Math.abs(d.y - p.y) > 2.2); } return; }
  for (const back of [true, false]) for (const d of doors) { if (!!d.back !== back) continue; const q = P(d.x, d.z), e = Math.hypot(q[0] - half, q[1] - half); if (e < half - 6) drawSign(g, d, q[0], q[1], back ? 5.5 : 7.5); }
  for (const m of mapOf(G.region).marks) if (SIGN[m.kind] && !doored(m)) { const q = P(m.x, m.z); if (Math.hypot(q[0] - half, q[1] - half) < half - 6) drawSign(g, { kind: SIGN[m.kind], open: true }, q[0], q[1], 7.5); }
}
/* a mark of the region's map that has a sign here (where no door has one already), or is the town whose streets are drawn: neither wants the plain square */
export const signed = (m) => !!SIGN[m.kind] || m.kind === 'town';
const doored = (m) => doors.some((d) => Math.hypot(d.x - m.x, d.z - m.z) < 30);
function doorway(g, x, y, far) { g.save(); g.translate(x, y); g.globalAlpha = far ? 0.45 : 1; g.fillStyle = '#7a2418'; g.strokeStyle = '#f0e0b8'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-3.6, 4.6); g.lineTo(-3.6, -1.2); g.arc(0, -1.2, 3.6, Math.PI, 0); g.lineTo(3.6, 4.6); g.closePath(); g.fill(); g.stroke(); g.restore(); }
/* a room's stairs and ramps, ruled across: every floor there whose height is worked out and that climbs more than a hand. `at` puts a place on the ground as it is being drawn, before it is turned */
const STAIRS = new Map();
export function stairs(g, at) {
  const Z = G.Zones[G.zone]; if (!Z) return; let L = STAIRS.get(G.zone);
  if (!L || L.n !== Z.floors.length) { L = Z.floors.filter((f) => typeof f.y === 'function' && !f.gone).map((f) => { const c = f.c, s = f.s, W = (u, v) => [f.x + u * c + v * s, f.z - u * s + v * c], h = (u, v) => { const w = W(u, v); return f.y(w[0], w[1]); }, a = Math.abs(h(f.hx * 0.9, 0) - h(-f.hx * 0.9, 0)), b = Math.abs(h(0, f.hz * 0.9) - h(0, -f.hz * 0.9)); return { W, f, along: a > b, rise: Math.max(a, b) }; }).filter((q) => q.rise > 0.25 && q.rise < 40); L.n = Z.floors.length; STAIRS.set(G.zone, L); }
  g.strokeStyle = 'rgba(74,48,24,.8)'; g.lineWidth = 0.9; g.beginPath();
  for (const { W, f, along } of L) { const len = along ? f.hx : f.hz, wide = along ? f.hz : f.hx, n = Math.max(2, Math.min(40, Math.round(len * 2 / 0.75))); for (let i = 0; i <= n; i++) { const u = -len + 2 * len * i / n, a = along ? W(u, -wide) : W(-wide, u), b = along ? W(u, wide) : W(wide, u); g.moveTo(...at(...a)); g.lineTo(...at(...b)); } }
  g.stroke();
}
export const north = (g, turn, r) => { const x = r - Math.sin(-turn) * (r - 9), y = r - Math.cos(turn) * (r - 9); g.fillStyle = '#2e1c0c'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.fillStyle = '#f0e0b8'; g.font = '700 9.5px Cinzel, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', x, y + 0.5); };
const miniMap = G.miniMap = { ground, span, over, signed, stairs, north, stats, tiles, always: false };
