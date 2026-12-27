/* The palace that is the bridge, its two ends on the banks (Session 3704): each a gate, a small yard open to the sky, and a
   way through into the vaulted street. North, on the Great Court, is the show of it: two round towers and a balcony over
   the gate. South, on the old town's square, one broad square tower stands over a lower front */
import { SURF } from './kit.js';
import { C, G4 } from './coast-palace-draw.js';
import { DECK, W } from './coast-palace-bridge.js';
import { WALK, paving, post, tub } from './coast-palace-wings.js';

const X = 24, Y = 8, A = 152, B1 = 163, F0 = 176, E = 188;      // half its width, half the yard's; the four lines it is laid to
const row = (list, w, y0, y1, o = {}) => list.map((c) => ({ c, w, y0, y1, dep: 0.55, ...o }));

export function gate(B, s) {
  const Z = (a, b) => (s < 0 ? [-b, -a] : [a, b]), out = s < 0 ? 'n' : 's', inn = s < 0 ? 's' : 'n', north = s < 0, EV = north ? 74 : 67; B.k = 1;
  { const [a, b] = Z(A, 192.4); paving(B, a, b, -X, X); }
  /* the foot of it on the bank: a base of great stone with blind arches down each side */
  { const [a, b] = Z(A, E); B.hard(-X, X, -8, DECK - 0.05, a, b); for (const f of ['w', 'e']) { const F = B.face(f, f === 'w' ? -X : X), c = (a + b) / 2; B.front(F, a, b, -8, DECK, [-12, 0, 12].map((q) => ({ c: c + q, w: 7, y0: 6, y1: 29, kind: 'blind', dep: 1.2, ring: 0.6, bare: true })), { foot: 0.8 }); for (const q of [-18, -6, 6, 18]) B.pil(F, c + q, -4, DECK - 1.2, 2.2, 0.8); B.cornice(F, a, b, DECK, 1.4, 0.9, 0); } const F = B.face(inn, s * A); B.front(F, -X, X, -8, DECK, [], { foot: 0.8 }); B.front(F, -X, -W, DECK, WALK, row([-20.5], 1.9, 48.2, 53.2, { rise: 0 })); B.front(F, W, X, DECK, WALK, row([20.5], 1.9, 48.2, 53.2, { rise: 0 })); }
  /* the inner range, over the way into the street */
  { const [a, b] = Z(A, B1); B.screen('z', a, b, -Y - 0.001, Y + 0.001, DECK, WALK, [{ c: 0, w: 12.6, y0: DECK, y1: 46, rise: 4.8, ring: 0.6, nosill: true }], { seg: B.fine ? 14 : 7, wide: 12 }); const F = B.face(out, s * B1); if (B.fine) for (const c of [-4.4, 0, 4.4]) for (const y of [49.5, 57]) B.inset(F, { c, w: 1.8, y0: y, y1: y + 4.4, rise: 0, dep: -0.04 }, 8, () => B.wall()); B.hard(-X, -Y, DECK, WALK - 0.05, a, b); B.hard(Y, X, DECK, WALK - 0.05, a, b); if (B.fine) { B.k = 0.9; const G = B.face(inn, s * A); for (const e of [-1, 1]) B.front(G, e < 0 ? -15.3 : Y, e < 0 ? -Y : 15.3, DECK, 46.2, [], { hex: C.pale }); B.k = 1; } B.lamp(0, DECK + 6.2, (a + b) / 2, 3, 1.5); }
  /* the yard's two sides, with their doors, and the wings behind them */
  { const [a, b] = Z(B1, F0), c = (a + b) / 2; for (const e of [-1, 1]) { B.hard(e < 0 ? -X : Y, e < 0 ? -Y : X, DECK, WALK - 0.05, a, b); const F = B.face(e < 0 ? 'e' : 'w', e * Y), kind = 'door'; B.front(F, a, b, DECK, 46.4, [{ c, w: 2.2, y0: DECK, y1: DECK + 4, kind, dep: 0.6, ring: 0.4, hood: 1 }].concat(row([c - 4.4, c + 4.4], 1.2, DECK + 1.6, DECK + 4.4, { rise: 0 }))); for (const [y, h] of [[46.4, 55], [55, WALK]]) { B.front(F, a, b, y, h, row([c - 4.2, c, c + 4.2], 1.7, y + 1.9, y + 6.4, { rise: 0 })); B.band(F, a, b, y - 0.2, 0.5, 0.25); } B.cornice(F, a, b, WALK, 1.2, 0.7, 0); B.rail([e * (Y + 0.2), WALK, a], [e * (Y + 0.2), WALK, b]); for (const f of [-1, 1]) tub(B, e * (Y - 1.2), DECK, c + f * 2.4); } B.rail([-Y, WALK, s * (B1 - 0.2)], [Y, WALK, s * (B1 - 0.2)]); post(B, 5.6 * -s, s * (F0 - 1.4), s < 0 ? 'w' : 'e'); }
  /* the roofs' level over the range and the wings */
  B.wall(C.pave); const t = (x0, x1, p, q) => { const [a, b] = Z(p, q); B.wall(C.pave).qn([x0, WALK, a], [x1, WALK, a], [x1, WALK, b], [x0, WALK, b], [0, 1, 0]); B.floor(x0, x1, a, b, WALK); }; t(-X, X, A, B1); t(-X, -Y, B1, F0); t(Y, X, B1, F0); for (const e of [-1, 1]) { B.rail([e * (X - 0.1), WALK, s * A], [e * (X - 0.1), WALK, s * F0]); B.rail([e * W, WALK, s * (A + 0.2)], [e * X, WALK, s * (A + 0.2)], 1.05, { bay: 3.5 }); tub(B, e * 20.5, WALK, s * 157.5); tub(B, e * 20.5, WALK, s * 169.5); }
  /* the long sides: three rows */
  for (const f of ['w', 'e']) { const F = B.face(f, f === 'w' ? -X : X), [a, b] = Z(A, E), n = 7, cs = G4(n).map((i) => a + ((i + 0.5) * (b - a)) / n); B.front(F, a, b, DECK, 46.2, row(cs, 1.8, DECK + 2.4, DECK + 7.6, { hood: 1 })); B.front(F, a, b, 46.2, 55.4, row(cs, 1.9, 48.2, 53.2, { rise: 0, hood: 2 })); B.front(F, a, b, 55.4, WALK, row(cs, 1.7, 57.2, 61.2, { rise: 0 })); for (const y of [46, 55.2]) B.band(F, a, b, y, 0.5, 0.3); const [c, d] = Z(F0, E); B.front(F, c, d, WALK, EV, north ? row([c + 3.5, c + 10.5], 1.7, 66.2, 71, { rise: 0 }) : []); const [g, h] = Z(A, F0); B.cornice(F, g, h, WALK, 1.4, 0.9, 0); for (const q of [a + 0.9, b - 0.9, s * F0]) B.pil(F, q, DECK, WALK - 1.3, 1.6, 0.4); }

  /* the front: the gate, and what stands over it */
  const [a, b] = Z(F0, E), F = B.face(out, s * E), R = B.face(inn, s * F0), hole = { c: 0, w: 10, y0: DECK, y1: 47, rise: 5, ring: 0.9, nosill: true };
  B.screen('z', a, b, -Y, Y, DECK, 55.4, [hole], { seg: B.fine ? 16 : 8, wide: 12 }); B.hard(-X, X, 55, EV, a, b); for (const e of [-1, 1]) B.hard(e < 0 ? -X : Y, e < 0 ? -Y : X, DECK, 55.4, a, b);
  if (B.fine) { B.ink(C.iron); for (let x = -4.6; x <= 4.7; x += 0.92) { const y = 42 + 5 * Math.sqrt(Math.max(0, 1 - (x / 5) ** 2)); B.bx(x - 0.07, x + 0.07, y - 1.5, y + 0.1, s * 185 - 0.07, s * 185 + 0.07, 't'); } B.bx(-4.3, 4.3, 44.7, 44.86, s * 185 - 0.05, s * 185 + 0.05); } B.lamp(0, DECK + 7, s * 181, 3.6, 1.7);
  for (const e of [-1, 1]) { B.front(F, e < 0 ? -X : Y, e < 0 ? -Y : X, DECK, 46.2, row([e * 20.4], 2, DECK + 2.6, DECK + 7.8, { hood: 1 })); B.front(F, e < 0 ? -X : Y, e < 0 ? -Y : X, 46.2, 55.4, row([e * 20.4], 2, 48.2, 53.2, { rise: 0, hood: 2 })); }
  const cs = north ? [-20.4, -4.6, 0, 4.6, 20.4] : [-20.4, -14, -5.6, 0, 5.6, 14, 20.4]; B.front(F, -X, X, 55.4, WALK, row(cs, 1.8, 57, 61.8, { rise: north ? undefined : 0 })); for (const y of [46, 55.2]) B.band(F, -X, X, y, 0.5, 0.35); B.band(F, -X, X, WALK - 0.3, 0.6, 0.4);
  B.front(R, -X, X, WALK, EV, row([-16, -5, 5, 16], 1.7, 65.2, EV - 2.4, { rise: 0 })); B.cornice(R, -X, X, EV, 1.7, 1.1); B.cornice(F, -X, X, EV, 1.7, 1.1); for (const f of ['w', 'e']) B.cornice(B.face(f, f === 'w' ? -X : X), a, b, EV, 1.7, 1.1);
  if (north) {
    B.front(F, -X, X, WALK, EV, row(cs, 1.8, 66, 71.2, { rise: 0 })); for (const e of [-1, 1]) B.drum(e * 11.6, s * 188.4, 4.4, DECK - 0.5, 80, { rings: [46, 55.2, 63.7, 79.2], cone: 17, eave: 0.7, n: B.fine ? 18 : 9, at: [-Math.PI / 2, -Math.PI / 2 + 0.7 * e, Math.PI / 2 - Math.PI / 2 * (1 - e)].slice(0, 2), wins: [[39, 3, 0.8], [49, 4, 1.1], [58, 4, 1.1], [67, 4, 1.1], [75, 3, 1.1]] });
    /* the Great Court's paving before the gate is drawn by its own piece, but lies in this one's plot: its footing is here */
    B.floor(-40, 50, -195, -187.8, 36.18);
    B.dress(); B.out(F, -6.4, 6.4, 55.2, 55.9, 2.2); B.rail([-6.4, 55.9, s * (E + 1.95)], [6.4, 55.9, s * (E + 1.95)], 1.0, { bay: 3 }); B.floor(-6.4, 6.4, ...Z(E, E + 2.2), 55.9); B.hard(-6.4, 6.4, 55.2, 55.85, ...Z(E, E + 2.2)); B.crest(F, 0, 51.4, 1.7); for (const e of [-1, 1]) B.banner(F, e * 6.3, 54.4, 1.9, 9, 0.7);
    B.hip(-X - 0.8, X + 0.8, a - 0.8, b + 0.8, EV, 17, 14, 6.6); for (const x of [-9, 0, 9]) B.point(x, s * 183, EV + 17, 3.4); for (const x of [-15, -6, 6, 15]) B.dormer(R, x, EV + 0.9, 2, 2.6, 4); B.dormer(F, 0, EV + 0.9, 2.8, 3.2, 4); for (const e of [-1, 1]) { B.dormer(F, e * 18.6, EV + 0.9, 2, 2.6, 4); B.chimney(e * 15, s * 180, EV + 9, 10, 'x'); }
  } else {
    B.front(F, -X, X, WALK, EV, []); const T = 90, tz = [a + 0.8, b + 0.7]; for (const f of ['w', 'e', 'n', 's']) { const side = f === 'w' || f === 'e', G = B.face(f, f === 'w' ? -9.4 : f === 'e' ? 9.4 : f === 'n' ? tz[0] : tz[1]), p = side ? tz[0] : -9.4, q = side ? tz[1] : 9.4, m = (p + q) / 2; B.front(G, p, q, EV - 0.5, 77, row([m - 5, m, m + 5], 1.7, 69.6, 74.6, { rise: 0 })); B.front(G, p, q, 77, T, row([m - 4.6, m, m + 4.6], 2.4, 79.4, 86.4)); B.band(G, p, q, 76.8, 0.6, 0.35); B.cornice(G, p, q, T, 1.8, 1.2); for (const x of [p + 0.9, q - 0.9]) B.pil(G, x, EV, T - 1.7, 1.6, 0.4); }
    B.wall(); const out2 = B.face(out, tz[1]); B.front(out2, -9.4, 9.4, 55.4, EV - 0.5, row([-5.6, 0, 5.6], 1.8, 57, 61.8, { rise: 0 })); for (const e of [-1, 1]) { const G = B.face(e < 0 ? 'w' : 'e', e * 9.4); B.ink(C.stone); B.fq(G, b, tz[1], 55.4, EV); B.banner(F, e * 7.2, 54.6, 1.9, 9, 0.7); } B.dress(); B.out(F, -9.6, 9.6, 54.6, 55.4, 0.8); B.hard(-9.4, 9.4, 55, T, ...tz);
    B.hip(-10.2, 10.2, tz[0] - 0.8, tz[1] + 0.8, T, 14, 8.4, 7.4); for (const x of [-1.6, 1.6]) B.point(x, (tz[0] + tz[1]) / 2, T + 14, 3.6); B.crest(out2, 0, 65, 1.5);
    for (const e of [-1, 1]) { B.hip(e < 0 ? -X - 0.8 : 9.4, e < 0 ? -9.4 : X + 0.8, a - 0.8, b + 0.8, EV, 11, 6.4, 6.4); B.dormer(F, e * 16.6, EV + 0.9, 2, 2.6, 4); B.dormer(R, e * 16.6, EV + 0.9, 2, 2.6, 4); B.chimney(e * 12, s * 180, EV + 6, 8, 'x'); }
  }
  /* small round turrets on the outer corners */
  for (const e of [-1, 1]) { B.drum(e * X, s * E, 2.3, north ? 56 : 52, EV + 6, { corbel: 7, rings: [WALK - 0.4, EV + 5.4], cone: 12, n: B.fine ? 12 : 7, wins: [[58, 2.4, 0.8], [EV + 1.6, 2.4, 0.9]] }); if (north) B.drum(e * X, s * A, 2.1, 54, WALK + 6, { corbel: 6, rings: [WALK + 5.4], cone: 9, n: B.fine ? 12 : 7, wins: [[57, 2.4, 0.8], [WALK + 1.6, 2.2, 0.8]] }); }
}
