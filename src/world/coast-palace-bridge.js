/* The palace that is the bridge, its bridge (Session 3704): nine arches over the river's mouth, the piers and their
   footings, the door at the water. In the palace's own frame (world/coast-palace-draw.js): x across, y up, z along.
   The great arch is 40 m wide and 41.5 m clear at its crown, so that a ship 40 m to the masthead passes under the court;
   the four on each side grow less toward the banks. A pier has a ledge about it a metre over the water, with steps down
   into it on its sea side */
import { SURF } from './kit.js';
import { C, OX, OZ, G4 } from './coast-palace-draw.js';

export const HX = 24, W = 17, ZM = 27.5, DECK = 36, TOP = 44, FOOT = -8, LEDGE = 1.1;
/* the road's height along the bridge: level, and over the great arch eight metres higher */
export const roadY = (z) => { const a = Math.abs(z), u = a - ZM, v = 75.5 - a, E = 7, k = (TOP - DECK) / (48 - E); return u <= 0 ? TOP : v <= 0 ? DECK : u < E ? TOP - (k * u * u) / (2 * E) : v < E ? DECK + (k * v * v) / (2 * E) : TOP - k * (u - E / 2); };   /* eased over 7 m at its head and its foot, so that a gallop has no hop in it */
/* the side arches from the great one out: middle, width, the height of the crown; and the piers between */
const SIDE = [[42, 29, 33.5], [77, 27, 32.5], [110, 25, 31.5], [140.75, 22.5, 30.2]];
export const PIERS = [{ z0: 20, z1: 27.5, hx: HX, tip: 5.8, top: 13 }, { z0: 56.5, z1: 63.5, hx: W, tip: 6, top: 9 }, { z0: 90.5, z1: 97.5, hx: 20, tip: 6.5, top: 10 }, { z0: 122.5, z1: 129.5, hx: W, tip: 6, top: 9 }];

/* a level outline drawn up from y0 to y1, `P1` its outline at the top if that is another; convex, and wound any way */
function pile(B, P0, y0, y1, P1 = P0, cap = true) {
  const n = P0.length, cx = P0.reduce((s, p) => s + p[0], 0) / n, cz = P0.reduce((s, p) => s + p[1], 0) / n;
  for (let i = 0; i < n; i++) { const a = P0[i], b = P0[(i + 1) % n], c = P1[(i + 1) % n], d = P1[i], N = [(a[0] + b[0]) / 2 - cx, 0, (a[1] + b[1]) / 2 - cz]; B.qn([a[0], y0, a[1]], [b[0], y0, b[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], N); if (cap) B.qn([d[0], y1, d[1]], [c[0], y1, c[1]], [cx, y1, cz], null, [0, 1, 0]); }
}
const hexa = (p, s, e) => { const zc = s * (p.z0 + p.z1) / 2, h = (p.z1 - p.z0) / 2 + e, x = p.hx, t = p.tip + e * 1.1; return [[-x, zc - h], [x, zc - h], [x + t, zc], [x, zc + h], [-x, zc + h], [-x - t, zc]]; };
const tips = (p, s) => { const zc = s * (p.z0 + p.z1) / 2, h = (p.z1 - p.z0) / 2; return [-1, 1].map((e) => ({ e, zc, h, P: [[e * p.hx, zc - h], [e * (p.hx + p.tip), zc], [e * p.hx, zc + h]] })); };
const world = (P) => P.map((q) => [OX + q[0], OZ + q[1]]);

/* a pier's footing and cutwaters. Its body is the arches' own wall */
function pier(B, p, s, landing) {
  const L = hexa(p, s, 1.5); B.k = 0.8; B.wall(C.wet); pile(B, hexa(p, s, 1.75), FOOT, 0.35); B.k = 1; B.wall(C.dark); pile(B, L, 0.35, LEDGE);
  if (B.zone) { B.zone.prism(world(L), FOOT, LEDGE - 0.02); B.zone.prism(world(L), 0, 0, LEDGE); }
  for (const t of tips(p, s)) {
    B.wall(C.stone); pile(B, t.P, LEDGE, p.top, t.P, false); B.dress(); const up = t.P.map((q) => [q[0] + t.e * 0.35, (q[1] - t.zc) * 1.06 + t.zc]); pile(B, up, p.top, p.top + 0.6);
    B.ink(C.pale, SURF.slab, 0.02); const y = p.top + 0.6, a = [t.P[0][0], y, t.P[0][1]], b = [t.P[1][0], y, t.P[1][1]], c = [t.P[2][0], y, t.P[2][1]], h = [t.e * p.hx, y + 5, t.zc]; B.qn(a, b, h, null, [t.e, 1, -1]); B.qn(b, c, h, null, [t.e, 1, 1]);
    if (B.zone) { B.zone.prism(world(t.P), LEDGE, p.top + 0.6); const x0 = Math.min(t.e * p.hx, t.e * (p.hx + p.tip)); B.floor(x0, x0 + p.tip, t.zc - t.h, t.zc + t.h, (x, z) => { const u = (Math.abs(x) - p.hx) / p.tip, v = Math.abs(z - t.zc) / t.h; return u + v > 1 ? -99 : y + 5 * (1 - u - v); }); }
  }
  /* rings to make a boat fast to, down both its sides */
  if (B.fine) { B.ink(C.iron); for (const f of [-1, 1]) for (let x = -p.hx + 4; x < p.hx - 2; x += 8) { if (landing && f * s < 0 && Math.abs(x) < 6) continue; const z = s * (f * s > 0 ? p.z1 : p.z0) + f * 0.12, y = 2.5; for (const i of G4(8)) { const a = (i / 8) * Math.PI * 2, b = ((i + 1) / 8) * Math.PI * 2, q = (t, r) => [x + Math.cos(t) * r, y - 0.3 + Math.sin(t) * r, z + f * 0.05]; B.qn(q(a, 0.2), q(b, 0.2), q(b, 0.29), q(a, 0.29), [0, 0, f]); } B.bx(x - 0.09, x + 0.09, y - 0.1, y + 0.12, z - 0.12, z + 0.12); } }
  /* steps down into the water, on the side away from the great arch, from the ledge's edge */
  const z0 = s * (p.z1 + 1.4), z1 = s * (p.z1 + 3.2), a = Math.min(z0, z1), b = Math.max(z0, z1), n = 11, x0 = 3, x1 = 9.6; B.wall(C.dark);
  for (const i of G4(n)) { const t = x0 + ((x1 - x0) * i) / n, y = LEDGE - (2.9 * (i + 0.5)) / n; B.ink(y < 0.2 ? C.wet : C.dark, SURF.slab, 0.05); B.bx(t, t + (x1 - x0) / n + 0.02, -2.2, y, a, b, 'b'); } B.wall(C.dark).bx(x0 - 2, x0, -2.2, LEDGE, a, b, 'b'); B.floor(x0 - 2, x0, a, b, LEDGE); B.floor(x0, x1, a, b, (x) => LEDGE - (2.9 * (x - x0)) / (x1 - x0));
}

/* the door at the water: in the south centre pier, on the great arch's side, with a landing before it. Shut */
function waterDoor(B) {
  const F = B.face('n', 20), w = 2.6; B.wall(C.dark).bx(-6, 6, FOOT, LEDGE, 14.5, 18.6, 'b'); B.hard(-6, 6, FOOT, LEDGE - 0.02, 14.5, 18.6); B.floor(-6, 6, 14.5, 18.6, LEDGE);
  for (const s of [-1, 1]) { const n = 10; for (const i of G4(n)) { const y = LEDGE - (2.8 * (i + 0.5)) / n, u = 6 + i * 0.55; B.ink(y < 0.2 ? C.wet : C.dark, SURF.slab, 0.05).bx(s > 0 ? u : -u - 0.57, s > 0 ? u + 0.57 : -u, -2.2, y, 14.5, 18.4, 'b'); } B.floor(s > 0 ? 6 : -11.5, s > 0 ? 11.5 : -6, 14.5, 18.4, (x) => LEDGE - (2.8 * (Math.abs(x) - 6)) / 5.5); }
  B.dress(); for (const s of [-1, 1]) { B.out(F, s * 2.2 - 0.45, s * 2.2 + 0.45, LEDGE, 6.2, 0.5); B.out(F, s * 2.2 - 0.6, s * 2.2 + 0.6, LEDGE, LEDGE + 0.6, 0.65); } B.out(F, -3, 3, 6.2, 6.9, 0.7); B.crest(F, 0, 8.1, 1.0);
  B.wall(C.pale); B.out(F, -1.75, 1.75, LEDGE, 6.2, 0.02); const D = B.face('n', 19.98); B.dress(); B.ring(D, { c: 0, w, y0: LEDGE, y1: 5.4 }, 8, 0.35, 0.2); B.inset(B.face('n', 19.9), { c: 0, w, y0: LEDGE, y1: 5.4, kind: 'door', dep: 0.02, bare: true }, 8, () => B.wall());
  for (const s of [-1, 1]) { B.lamp(s * 3.3, 4.2, 19.2, 0.5, 1.2); if (B.fine) { B.ink(C.iron); B.bx(s * 3.3 - 0.04, s * 3.3 + 0.04, 4.7, 4.8, 19.1, 20); } }
}

/* the great arch and the block it carries, up to the court's floor */
export function great(B) {
  const n = B.fine ? 26 : 12, hole = { c: 0, w: 40, y0: FOOT, y1: 41.5, nojamb: true, nosill: true, ring: 1.5 };
  B.screen('x', -HX, HX, -ZM, ZM, FOOT, TOP, [hole], { seg: n, foot: 0.85 });
  for (const s of [-1, 1]) { const F = B.face(s < 0 ? 'n' : 's', s * ZM); for (const e of [-1, 1]) B.front(F, e > 0 ? W : -HX, e > 0 ? HX : -W, FOOT, TOP); }
  /* ribs under it, springing from corbels */
  if (B.fine) { B.dress(C.pale); const h = { c: 0, w: 40, y1: 41.5 }, p = B.curve(h, n), q = B.curve({ c: 0, w: 38.4, y1: 40.7 }, n); for (const x of [-16, -8, 0, 8, 16]) for (const i of G4(n)) { const u = q[i], v = q[i + 1], U = p[i], V = p[i + 1], m = (u[0] + v[0]) / 2; B.qn([x - 0.8, u[1], u[0]], [x - 0.8, v[1], v[0]], [x + 0.8, v[1], v[0]], [x + 0.8, u[1], u[0]], [0, -4, -m], 0.86); for (const s of [-1, 1]) B.qn([x + s * 0.8, u[1], u[0]], [x + s * 0.8, v[1], v[0]], [x + s * 0.8, V[1], V[0]], [x + s * 0.8, U[1], U[0]], [s, 0, 0], 0.76); }
    for (const x of [-16, -8, 0, 8, 16]) for (const s of [-1, 1]) { B.bx(x - 1.1, x + 1.1, 20.6, 21.5, s > 0 ? 18.9 : -20, s > 0 ? 20 : -18.9); B.bx(x - 0.8, x + 0.8, 19.8, 20.6, s > 0 ? 19.3 : -20, s > 0 ? 20 : -19.3); } }
  for (const f of ['w', 'e']) { const F = B.face(f, f === 'w' ? -HX : HX); B.cornice(F, -ZM, ZM, TOP - 0.1, 1.5, 1.1); for (const s of [-1, 1]) { B.pil(F, s * 23.75, 13.5, TOP - 1.6, 4.6, 0.6); if (B.fine) { B.dress(); B.ring(F, { c: s * 23.75, w: 2.4, y0: 34, y1: 36.4, rise: 1.2, nojamb: true }, 8, 0.3, 0.75); } } B.dress(); B.out(F, -1.5, 1.5, 41.2, 43.2, 1.0);  }
  for (const s of [-1, 1]) pier(B, PIERS[0], s, s > 0); waterDoor(B);
}

/* one side's four arches, as a run between two places along it */
export function run(B, s, a0, a1, from, to, pierN) {
  const holes = SIDE.slice(from, to).map(([c, w, y1]) => ({ c: s * c, w, y0: FOOT, y1, nojamb: true, nosill: true, ring: 1.0 })), z0 = Math.min(s * a0, s * a1), z1 = Math.max(s * a0, s * a1);
  B.screen('x', -W, W, z0, z1, FOOT, DECK, holes, { seg: B.fine ? 18 : 8, foot: 0.85 });
  if (B.fine) for (const h of holes) { const n = 18, p = B.curve(h, n), q = B.curve({ ...h, w: h.w - 1.2, y1: h.y1 - 0.6 }, n); B.dress(C.pale); for (const x of [-9, 0, 9]) for (const i of G4(n)) { const u = q[i], v = q[i + 1], U = p[i], V = p[i + 1], m = (u[0] + v[0]) / 2 - h.c; B.qn([x - 0.6, u[1], u[0]], [x - 0.6, v[1], v[0]], [x + 0.6, v[1], v[0]], [x + 0.6, u[1], u[0]], [0, -4, -m], 0.86); for (const e of [-1, 1]) B.qn([x + e * 0.6, u[1], u[0]], [x + e * 0.6, v[1], v[0]], [x + e * 0.6, V[1], V[0]], [x + e * 0.6, U[1], U[0]], [e, 0, 0], 0.76); } }
  for (const f of ['w', 'e']) B.cornice(B.face(f, f === 'w' ? -W : W), z0, z1, DECK - 0.1, 1.3, 0.8, 0);
  for (const i of pierN) pier(B, PIERS[i], s, false);
}
/* a half-round turret up a pier from its cutwater, on both faces: `y1` its top, with a cone or a gallery */
export function turrets(B, s, z, r, y0, y1, o = {}) { for (const e of o.only || [-1, 1]) B.drum(e * (W + 0.6), s * z, r, y0, y1, { foot: 0.95, ...o, rings: [y0 + 0.2, ...(y0 < DECK ? [DECK - 1] : []), ...(o.rings || [])], at: e > 0 ? [0] : [Math.PI] }); }
export const pier2 = (B, s) => pier(B, PIERS[2], s, false);
/* or a flat one, up to the road's cornice */
export function buttress(B, s, z) { for (const f of ['w', 'e']) { const F = B.face(f, f === 'w' ? -W : W); B.pil(F, s * z, 13.5, DECK - 1.4, 3.6, 0.5); } }
