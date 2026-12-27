/* The palace that is the bridge, its two wings (Session 3704): the vaulted street that is the public road, what stands over
   it, and the pavilion half way along each. From the middle out, on each side: a long gallery (27.5 to 81 m from the
   middle), where the road climbs or comes down between arches open on both sides; the pavilion (81 to 107), a crossing
   with a balcony over the river and one over the sea; and the outer gallery (107 to 152). The two wings are not a pair:
   north, toward the Court, the outer gallery carries a garden on its roof; south it has a ridge of red tile, and the south
   pavilion a belfry. Roof walks at y 64, one down each side, run the whole length through whatever stands across them */
import { SURF } from './kit.js';
import { C, G4 } from './coast-palace-draw.js';
import { W, DECK, roadY, ZM } from './coast-palace-bridge.js';

export const WALK = 64, WX = [11.4, 15.9];            // the roof walks' height, and where they run across
const T = 1.7, IN = W - T, NAVE = 6.6;                 // the outer wall's thickness, the street inside it, the nave between its pillars
const PI = Math.PI;

/* the street: `a0` to `a1` (as they run, low to high z), `n` bays, `crown` the height of its vault */
function street(B, a0, a1, n, crown, rise) {
  const p = (a1 - a0) / n, C0 = (i) => a0 + (i + 0.5) * p, spring = crown - rise, bays = G4(n);
  /* the two outer walls: an arch a bay, open to the river and to the sea */
  for (const e of [-1, 1]) {
    const lo = e < 0 ? -W : IN, hi = e < 0 ? -IN : W, top = crown + 0.6; B.k = 1;
    B.screen('x', lo, hi, a0, a1, DECK, top, bays.map((i) => ({ c: C0(i), w: 7.1, y0: roadY, y1: crown - 1.0, ring: 0.45, nojamb: false })), { seg: B.fine ? 12 : 6, smooth: true });
    const F = B.face(e < 0 ? 'w' : 'e', e * W); for (let i = 0; i <= n; i++) B.pil(F, Math.min(a1 - 0.7, Math.max(a0 + 0.7, a0 + i * p)), DECK, top - 0.2, 1.4, 0.45);
    for (const i of bays) { const l = C0(i) - 3.55, r = C0(i) + 3.55, x = e * (W - 0.45); B.rail([x, roadY(l), l], [x, roadY(r), r], 1.1, { bay: 3.2 }); }
  }
  /* within: pillars, the arches between them, the vault over the way and the flat bays over its sides */
  B.k = 1.06; const at = crown - 0.9;
  for (const e of [-1, 1]) {
    const lo = e < 0 ? -NAVE - 1.5 : NAVE, hi = lo + 1.5; B.screen('x', lo, hi, a0, a1, spring - 2.6, crown + 0.4, bays.map((i) => ({ c: C0(i), w: p - 1.9, y0: spring - 2.6, y1: spring + 0.1, rise: 2.5, nosill: true, nojamb: true, ring: 0.3 })), { hex: C.pale, smooth: true });
    for (let i = 0; i <= n; i++) { const z = a0 + i * p, half = i === 0 || i === n, z0 = i === 0 ? z : z - 0.95, z1 = i === n ? z : z + 0.95, y0 = Math.min(roadY(z0), roadY(z1)); B.dress(C.pale).bx(lo, hi, y0, spring - 2.6, z0, z1, 'tb'); B.hard(lo, hi, y0, spring - 2.2, z0, z1); if (B.fine) { B.dress(); B.bx(lo - 0.22, hi + 0.22, spring - 3.3, spring - 2.6, z0 - (half && i === 0 ? 0 : 0.22), z1 + (i === n ? 0 : 0.22)); B.bx(lo - 0.18, hi + 0.18, y0, Math.max(roadY(z0), roadY(z1)) + 0.8, z0 - (i === 0 ? 0 : 0.18), z1 + (i === n ? 0 : 0.18), 'b'); } }
    /* the side ways' ceiling, and a beam of stone at each bay */
    const c0 = e < 0 ? -IN : NAVE + 1.5, c1 = e < 0 ? -NAVE - 1.5 : IN; B.ink(C.vault, SURF.plaster, 0.02).bx(c0, c1, at, at + 0.4, a0, a1, 'wenst'); B.hard(c0, c1, at, crown + 0.4, a0, a1); if (B.fine) { B.dress(); for (let i = 0; i <= n; i++) { const z = Math.min(a1 - 0.45, Math.max(a0 + 0.45, a0 + i * p)); B.bx(c0, c1, at - 0.55, at, z - 0.45, z + 0.45, 't'); } }
  }
  B.k = 1.1; B.vault('z', 0, NAVE * 2, spring, rise, a0, a1, crown + 0.6, { sky: true, ribs: G4(n + 1).map((i) => Math.min(a1 - 0.5, Math.max(a0 + 0.5, a0 + i * p))) }); B.k = 1;
  for (const i of bays) B.lamp(0, roadY(C0(i)) + 4.6, C0(i), spring + rise - roadY(C0(i)) - 4.7, 1.5);
}
/* the paving, and the floor under it: a broad pale way with a dark edge, and the side ways' flags */
export function paving(B, a0, a1, x0 = -W, x1 = W) {
  const bend = B.fine ? [0, 1.4, 2.8, 4.2, 5.6, 7] : [0, 3.5, 7], cuts = [a0, ...[-1, 1].flatMap((s) => [...bend.map((q) => s * (ZM + q)), ...bend.map((q) => s * (75.5 - q))]).filter((z) => z > a0 + 0.01 && z < a1 - 0.01).sort((p, q) => p - q), a1]; B.k = 1; B.floor(x0, x1, a0, a1, (x, z) => roadY(z));
  for (let i = 0; i + 1 < cuts.length; i++) { const p = cuts[i], q = cuts[i + 1], strip = (u, v, hex, surf) => { B.ink(hex, surf === undefined ? SURF.slab : surf, 0.03); B.qn([u, roadY(p), p], [v, roadY(p), p], [v, roadY(q), q], [u, roadY(q), q], [0, 1, 0]); }; const e = Math.min(5.4, x1 - 0.1); strip(-e, e, C.pave); if (x1 > 6.2) { strip(-6.2, -e, C.pave2, 0); strip(e, 6.2, C.pave2, 0); strip(x0, -6.2, C.pale); strip(6.2, x1, C.pale); } }
}
/* what stands in the street, all of it empty: boards on trestles with an awning, a guard's post, benches */
function stall(B, x, z, hue) {
  if (!B.fine) return; const y = roadY(z), e = Math.sign(x); B.ink(C.wood, SURF.wood, 0.1).bx(x - 0.55, x + 0.55, y + 0.86, y + 0.95, z - 1.7, z + 1.7); for (const s of [-1, 1]) B.bx(x - 0.45, x + 0.45, y - 0.2, y + 0.86, z + s * 1.4 - 0.06, z + s * 1.4 + 0.06); B.hard(x - 0.55, x + 0.55, y - 0.2, y + 0.95, z - 1.7, z + 1.7); B.floor(x - 0.55, x + 0.55, z - 1.7, z + 1.7, y + 0.95);
  for (const s of [-1, 1]) { B.ink(C.wood, SURF.wood, 0.1); B.bx(x - 0.9 * e - 0.05, x - 0.9 * e + 0.05, y - 0.2, y + 2.5, z + s * 1.75 - 0.05, z + s * 1.75 + 0.05, 'b'); B.bx(x + 0.9 * e - 0.05, x + 0.9 * e + 0.05, y - 0.2, y + 3.1, z + s * 1.75 - 0.05, z + s * 1.75 + 0.05, 'b'); B.post(x - 0.9 * e, z + s * 1.75, 0.07, y - 0.2, y + 2.4).post(x + 0.9 * e, z + s * 1.75, 0.07, y - 0.2, y + 3); }
  const n = 6; for (const i of G4(n)) { B.ink(i % 2 ? 0xe9dfc6 : hue, SURF.cloth, 0.03); const u = z - 1.9 + (3.8 * i) / n, v = u + 3.8 / n; const a = [x - 1.15 * e, y + 2.4, u], b = [x - 1.15 * e, y + 2.4, v], c = [x + 1.0 * e, y + 3.15, v], d = [x + 1.0 * e, y + 3.15, u]; B.qn(a, b, c, d, [0, 1, 0]); B.qn(a, b, c, d, [0, -1, 0], 0.7); B.qn(a, b, [b[0], b[1] - 0.3, b[2]], [a[0], a[1] - 0.3, a[2]], [-e, 0, 0]); B.qn(a, b, [b[0], b[1] - 0.3, b[2]], [a[0], a[1] - 0.3, a[2]], [e, 0, 0], 0.7); }
}
export function post(B, x, z, face) {   /* a guard's box, open the way it faces ('w' or 'e') */
  const y = roadY(z), s = face === 'e' ? 1 : -1; B.ink(C.crimson, SURF.wood, 0.05).bx(x - 0.6, x + 0.6, y, y + 2.4, z - 0.65, z + 0.65, (s > 0 ? 'e' : 'w') + 'tb'); if (B.fine) { B.k = 0.5; B.qn([x + s * 0.02 - s * 0.5, y, z - 0.6], [x - s * 0.5, y, z + 0.6], [x - s * 0.5, y + 2.4, z + 0.6], [x - s * 0.5, y + 2.4, z - 0.6], [s, 0, 0]); B.k = 1; } B.ink(C.gilt).bx(x - 0.7, x + 0.7, y + 2.4, y + 2.55, z - 0.75, z + 0.75); B.ink(C.crimson, SURF.wood, 0.05).M.drum(x, y + 2.55, z, 0.75, 0, 0.8, 4, false, 1); B.hard(x - 0.6, x + 0.6, y, y + 2.6, z - 0.65, z + 0.65); B.floor(x - 0.6, x + 0.6, z - 0.65, z + 0.65, y + 2.6);
}
function bench(B, x, z) { if (!B.fine) return; const y = roadY(z); B.wall(C.dress).bx(x - 0.32, x + 0.32, y + 0.1, y + 0.5, z - 1.3, z + 1.3, '', true); }

/* the storeys over the street: `y0` where they begin; `rows` of windows on each long face, each { y0, y1, w, per (a bay), ... } */
function storeys(B, a0, a1, n, y0, rows, o = {}) {
  const p = (a1 - a0) / n; B.k = 1; if (!o.loggia) B.hard(-W, W, y0, WALK - 0.05, a0, a1);
  for (const e of [-1, 1]) {
    const F = B.face(e < 0 ? 'w' : 'e', e * W); let y = y0; if (o.loggia && e > 0) continue;
    rows.forEach((r, k) => { const top = k + 1 < rows.length ? rows[k + 1].from : WALK, holes = []; for (const i of G4(n)) for (const j of G4(r.per)) holes.push({ c: a0 + (i + (j + 0.5) / r.per) * p, w: r.w, y0: r.y0, y1: r.y1, rise: r.rise, dep: 0.55, hood: r.hood && (r.hood < 3 ? r.hood : (i + j) % 2 ? 2 : 1) }); B.front(F, a0, a1, y, top, holes); if (k) B.band(F, a0, a1, y - 0.25, 0.5, 0.25); y = top; });
    for (let i = 0; i <= n; i++) B.pil(F, Math.min(a1 - 0.6, Math.max(a0 + 0.6, a0 + i * p)), y0 + 0.3, WALK - 1.2, 1.0, 0.32);
  }
  for (const e of [-1, 1]) { const F = B.face(e < 0 ? 'w' : 'e', e * W); B.band(F, a0, a1, y0 - 0.2, 0.6, 0.5); B.cornice(F, a0, a1, WALK, 1.5, 1.0, 0); }
}
/* the roof's level: flags, and a rail along each edge */
function terrace(B, a0, a1, x0 = -W, x1 = W) { B.k = 1; B.wall(C.pave); B.qn([x0, WALK, a0], [x1, WALK, a0], [x1, WALK, a1], [x0, WALK, a1], [0, 1, 0]); B.floor(x0, x1, a0, a1, WALK); for (const e of [-1, 1]) B.rail([e * (W - 0.1), WALK, a0], [e * (W - 0.1), WALK, a1]); }

/* ---- the long gallery, beside the middle ---- */
export function gallery(B, s) {
  const a0 = s > 0 ? ZM : -81, a1 = s > 0 ? 81 : -ZM, n = 6, p = (a1 - a0) / n;
  street(B, a0, a1, n, 53, 5); storeys(B, a0, a1, n, 53.6, [{ from: 53.6, y0: 55.2, y1: 61.3, w: 2.1, per: 2, hood: 0 }]); terrace(B, a0, a1); paving(B, a0, a1, -IN, IN);
  B.hip(-10.6, 10.6, a0, a1, WALK, 9.5, 4.8, 0); B.k = 1;
  for (const e of [-1, 1]) { const F = B.face(e < 0 ? 'w' : 'e', e * 10.1); for (const i of G4(n)) B.dormer(F, a0 + (i + 0.5) * p, WALK + 0.6, 2.4, s > 0 ? 2.6 : 3.4, 3.4); }
  for (const i of [1, 3, 5]) { B.chimney(i % 4 === 1 ? -5 : 5, a0 + i * p, WALK + 9.5, 4.6); }
  /* a balcony the length of the sea side, on brackets */
  { const F = B.face('e', W), y = 54.6; B.dress(); B.out(F, a0 + p, a1 - p, y - 0.35, y, 1.7); B.floor(W, W + 1.7, a0 + p, a1 - p, y); B.hard(W, W + 1.7, y - 0.35, y - 0.05, a0 + p, a1 - p); B.rail([W + 1.5, y, a0 + p], [W + 1.5, y, a1 - p]); if (B.fine) for (let z = a0 + p; z <= a1 - p + 0.1; z += p / 2) { B.dress(); B.out(F, z - 0.25, z + 0.25, y - 1.3, y - 0.35, 0.9); B.out(F, z - 0.25, z + 0.25, y - 0.8, y - 0.35, 1.4); } }
  if (s < 0) { stall(B, 10.4, a0 + 1.5 * p, 0x8f2620); stall(B, -10.4, a0 + 2.5 * p, 0x3d6a5a); stall(B, 10.4, a0 + 3.5 * p, 0xc98b2b); } else { stall(B, -10.4, a0 + 2.5 * p, 0x8f2620); stall(B, 10.4, a0 + 3.5 * p, 0x35557a); stall(B, -10.4, a0 + 4.5 * p, 0xc98b2b); }
  bench(B, 12.2, a0 + 4.5 * p); bench(B, -12.2, a0 + 0.5 * p); bench(B, 12.2, a0 + 0.5 * p);
}
/* ---- the outer gallery: a garden on its roof to the north, a ridge of tile to the south ---- */
export function outer(B, s) {
  const a0 = s > 0 ? 107 : -152, a1 = s > 0 ? 152 : -107, n = 5, p = (a1 - a0) / n;
  street(B, a0, a1, n, 45.6, 4.4); const low = { from: 46.2, y0: 48.2, y1: 53.2, w: 1.9, per: 2, rise: 0, hood: 3 }, high = { from: 55.4, y0: 57.2, y1: 61.2, w: 1.7, per: 2, rise: s > 0 ? 0.4 : 0 };
  storeys(B, a0, a1, n, 46.2, [low, high], { loggia: true }); terrace(B, a0, a1); paving(B, a0, a1, -IN, IN); if (B.zone) loggiaSolid(B, a0, a1);
  /* the sea side: a loggia of small arches, deep in the wall, that one can stand in; plain windows over it */
  { const F = B.face('e', W), m = n * 3, q = (a1 - a0) / m, y = 47.4, D = 4.2; B.k = 1; B.front(F, a0, a1, 46.2, 55.4, G4(m).map((i) => ({ c: a0 + (i + 0.5) * q, w: q - 0.7, y0: y, y1: 53.6, kind: 'open', dep: 0.7, ring: 0.22 })));
    B.front(F, a0, a1, 55.4, WALK, G4(n * 2).map((i) => ({ c: a0 + (i + 0.5) * p / 2, w: 1.7, y0: 57.2, y1: 61.2, rise: s > 0 ? 0.4 : 0, dep: 0.5 }))); B.band(F, a0, a1, 55.1, 0.5, 0.25);
    B.k = 0.82; B.front(B.face('e', W - D), a0, a1, y, 54.4, G4(n).map((i) => ({ c: a0 + (i + 0.5) * p, w: 2.2, y0: i === 2 ? y : y + 1, y1: 52, rise: 0, kind: i === 2 ? 'door' : 'win', dep: 0.4 })), { hex: C.vault, surf: SURF.plaster }); B.wall(C.pave); B.qn([W - D, y, a0], [W, y, a0], [W, y, a1], [W - D, y, a1], [0, 1, 0]); B.ink(C.vault, SURF.plaster, 0.02); B.qn([W - D, 54.4, a0], [W, 54.4, a0], [W, 54.4, a1], [W - D, 54.4, a1], [0, -1, 0]); B.k = 1;
    if (B.fine) for (const i of G4(m)) B.rail([W - 0.4, y, a0 + i * q + 0.35], [W - 0.4, y, a0 + (i + 1) * q - 0.35], 0.95, { bay: 4, t: 0.12 }); }
  if (s < 0) {   /* the garden: clipped hedges in beds, trees in tubs, a long basin */
    B.k = 1; B.dress().bx(-3, 3, WALK, WALK + 0.55, a0 + 14, a1 - 14, 'b', true); B.ink(0x5f9aa6, 0, 0).bx(-2.6, 2.6, WALK + 0.4, WALK + 0.57, a0 + 14.4, a1 - 14.4, 'wensb');
    for (const e of [-1, 1]) for (const z of [a0 + 7, (a0 + a1) / 2, a1 - 7]) { B.dress(C.pale).bx(e * 7.6 - 2.6, e * 7.6 + 2.6, WALK, WALK + 0.45, z - 5.6, z + 5.6, 'b', true); B.ink(C.green, 0, 0.16).bx(e * 7.6 - 2.3, e * 7.6 + 2.3, WALK + 0.45, WALK + 1.1, z - 5.3, z + 5.3, 'b', true); for (const f of [-1, 1]) tub(B, e * 7.6, WALK + 1.1, z + f * 3.4, true); }
  } else { B.hip(-9.6, 9.6, a0, a1, WALK, 6.4, 9.6 - 0.9, 0, { hex: C.tile2, crest: C.dress }); for (const i of [0, 2, 4]) B.chimney(i === 2 ? 5.4 : -5.4, a0 + (i + 0.5) * p, WALK + 3.4, 4.4); for (const e of [-1, 1]) for (const i of [1, 3]) B.dormer(B.face(e < 0 ? 'w' : 'e', e * 8.6), a0 + (i + 0.5) * p, WALK + 0.4, 1.9, 2.1, 3); }
  if (s < 0) { stall(B, -10.4, a0 + 2.5 * p, 0x35557a); stall(B, 10.4, a0 + 1.5 * p, 0x3d6a5a); post(B, -9.6, a1 - 2.2, 'e'); } else { stall(B, 10.4, a0 + 2.5 * p, 0x3d6a5a); post(B, 9.6, a0 + 2.2, 'w'); bench(B, -12.2, a0 + 1.5 * p); }
}
/* the solid of the storeys, round the loggia's hollow */
function loggiaSolid(B, a0, a1) {
  const D = 4.2, y = 47.4; B.hard(-W, W - D, 46.2, WALK - 0.05, a0, a1); B.hard(W - D, W, 46.2, y - 0.02, a0, a1); B.hard(W - D, W, 54.4, WALK - 0.05, a0, a1); B.floor(W - D, W, a0, a1, y); const m = 15, q = (a1 - a0) / m; for (let i = 0; i <= m; i++) { const z = a0 + i * q; B.hard(W - 0.7, W, y, 54.4, Math.max(a0, z - 0.35), Math.min(a1, z + 0.35)); }
}
export function tub(B, x, y, z, bare = false) { if (!bare) { B.dress(C.pale).bx(x - 0.6, x + 0.6, y, y + 0.8, z - 0.6, z + 0.6, 'b'); B.hard(x - 0.6, x + 0.6, y, y + 0.8, z - 0.6, z + 0.6); B.floor(x - 0.6, x + 0.6, z - 0.6, z + 0.6, y + 0.8); y += 0.8; } B.ink(C.wood, SURF.wood); B.M.drum(x, y, z, 0.13, 0.1, 1.5, 5, false); B.post(x, z, 0.16, y, y + 1.4); B.ink(C.green, 0, 0.22); const n = B.fine ? 8 : 5; B.M.drum(x, y + 1.2, z, 0.5, 1.05, 0.7, n, false, 0.7, true).drum(x, y + 1.9, z, 1.05, 0.95, 0.6, n, false).drum(x, y + 2.5, z, 0.95, 0.3, 0.6, n, true); B.post(x, z, 0.9, y + 1.4, y + 3); }

/* a tall stone vase, for a niche; and a bench against a wall, along x */
function vase(B, x, y, z, k) { B.dress(); B.bx(x - 0.36, x + 0.36, y, y + 0.5 * k, z - 0.36, z + 0.36, 'b'); let v = y + 0.5 * k; B.ink(C.vault, SURF.plain, 0.02); for (const [r0, r1, h] of [[0.24, 0.13, 0.18], [0.13, 0.4, 0.5], [0.4, 0.42, 0.35], [0.42, 0.2, 0.4], [0.2, 0.2, 0.12], [0.2, 0.32, 0.12]]) { B.M.drum(x, v, z, r0 * k * 0.85, r1 * k * 0.85, h * k, 10, true, 1, true); v += h * k; } }
function seat(B, x, z) { B.wall(C.dress).bx(x - 1.1, x + 1.1, DECK + 0.36, DECK + 0.5, z - 0.3, z + 0.3, '', true); for (const s of [-1, 1]) B.bx(x + s * 0.8 - 0.15, x + s * 0.8 + 0.15, DECK, DECK + 0.36, z - 0.24, z + 0.24, 'tb'); }

/* ---- the pavilion: the road crosses under it, and a way out on each hand to a balcony ---- */
export function pavilion(B, s) {
  const c = s * 94, a0 = c - 13, a1 = c + 13, X = 20, E = 77, crown = 50, way = 7, cross = 5.6; paving(B, a0, a1, -X, X);
  /* four masses round the crossing, each a corner of it */
  for (const e of [-1, 1]) for (const f of [-1, 1]) { const x0 = e < 0 ? -X : way, x1 = e < 0 ? -way : X, z0 = f < 0 ? a0 : c + cross, z1 = f < 0 ? c - cross : a1; B.hard(x0, x1, DECK - 4, crown, z0, z1); B.k = 1; const door = s < 0 ? (e > 0 && f > 0 ? 1 : e < 0 && f < 0 ? 1 : 0) : e > 0 && f < 0 ? 1 : 0;
    const V = B.face(e < 0 ? 'e' : 'w', e * way), H = B.face(f < 0 ? 's' : 'n', c + f * cross), course = DECK + 7.4, zm = (z0 + z1) / 2, xm = (x0 + x1) / 2;
    B.front(V, z0, z1, DECK, course, [{ c: zm, w: door ? 3 : 2.4, y0: door ? DECK : DECK + 1, y1: door ? DECK + 5.4 : DECK + 5, kind: door ? 'door' : 'blind', dep: 0.9, ring: 0.4, hood: door ? 2 : 0 }], { hex: C.pale }); B.front(H, x0, x1, DECK, course, [{ c: xm, w: 3.2, y0: DECK + 1, y1: DECK + 6, kind: 'blind', dep: 0.9, ring: 0.35 }], { hex: C.pale });
    for (const [F, p, q] of [[V, z0, z1], [H, x0, x1]]) { B.front(F, p, q, course, crown, [], { hex: C.pale, smooth: true }); B.band(F, p, q, course - 0.2, 0.55, 0.22); }
    if (B.fine) { if (!door) { const g = V.P(zm, 0, -0.42); vase(B, g[0], DECK + 1, g[2], 1.15); } const h = H.P(xm, 0, -0.42); vase(B, h[0], DECK + 1, h[2], 1.5); for (const t of [-4, 4]) { const b = H.P(xm + t, 0, 0.45); if (Math.abs(b[0]) > way + 1.6) seat(B, b[0], b[2]); } } B.k = 1; }
  /* the crossing dressed: a flat pillar at every corner, a cornice under the ceiling, and the Crown's banners over the road */
  if (B.fine) { B.k = 0.94; for (const e of [-1, 1]) for (const f of [-1, 1]) { const V = B.face(e < 0 ? 'e' : 'w', e * way), H = B.face(f < 0 ? 's' : 'n', c + f * cross), zi = c + f * (cross + 0.75), zo = c + f * 12.25; for (const z of [zi, zo]) B.pil(V, z, DECK, crown - 1, 1.2, 0.3); B.pil(H, e * (way + 0.75), DECK, crown - 1, 1.2, 0.3); B.pil(H, e * (X - 2.5), DECK, crown - 1, 1.2, 0.3); B.cornice(V, Math.min(zi, zo) - 0.6, Math.max(zi, zo) + 0.6, crown - 0.1, 1.3, 0.8, 0); B.cornice(H, Math.min(e * way, e * X), Math.max(e * way, e * X), crown - 0.1, 1.3, 0.8, 0); B.banner(H, e * 13.4, crown - 1.6, 2.2, 5.4, 0.35); B.crest(V, (zi + zo) / 2, DECK + 9.6, 1.1, 0.25); } B.k = 1; }
  /* its ceiling, in panels, and the arch at each of its four ways */
  B.k = 1.25; B.ink(C.sky, SURF.plain, 0.02).bx(-X, X, crown, crown + 0.4, c - cross, c + cross, 'wenst').bx(-way, way, crown, crown + 0.4, a0, a1, 'wenst'); B.hard(-X, X, crown, WALK - 0.05, a0, a1); if (B.fine) { B.dress(); for (const z of [c - cross, c, c + cross]) B.bx(-way, way, crown - 0.5, crown, z - 0.4, z + 0.4, 't'); for (const x of [-way, -way / 3, way / 3, way]) B.bx(x - 0.35, x + 0.35, crown - 0.4, crown, c - cross, c + cross, 't'); B.ink(C.gilt); B.M.drum(0, crown - 0.9, c, 0.2, 0.9, 0.9, 8, false, 1, true); }
  B.k = 1; for (const e of [-1, 1]) { B.screen('x', e < 0 ? -X : X - 1.6, e < 0 ? -X + 1.6 : X, c - cross, c + cross, DECK, crown, [{ c, w: 8.4, y0: DECK, y1: crown - 1.4, ring: 0.7, nosill: true }], { seg: B.fine ? 14 : 7 });
    /* the balcony beyond it */
    const F = B.face(e < 0 ? 'w' : 'e', e * X); B.dress(); B.out(F, c - 6, c + 6, DECK - 0.5, DECK, 3.2); B.floor(e < 0 ? -X - 3.2 : X, e < 0 ? -X : X + 3.2, c - 6, c + 6, DECK); B.hard(e < 0 ? -X - 3.2 : X, e < 0 ? -X : X + 3.2, DECK - 0.5, DECK - 0.05, c - 6, c + 6); const x = e * (X + 2.95); B.rail([x, DECK, c - 5.8], [x, DECK, c + 5.8]); for (const f of [-1, 1]) B.rail([e * (X + 0.2), DECK, c + f * 5.8], [x, DECK, c + f * 5.8], 1.05, { bay: 3 });
    /* the front: three storeys, the great arch in the middle of its foot */
    for (const f of [-1, 1]) B.front(F, f < 0 ? a0 : c + cross, f < 0 ? c - cross : a1, DECK, crown, [{ c: c + f * 9.4, w: 1.9, y0: DECK + 3, y1: DECK + 9.4, dep: 0.5, hood: 0 }]);
    B.front(F, a0, a1, crown, WALK, [-9.4, -4.7, 0, 4.7, 9.4].map((q) => ({ c: c + q, w: 2.2, y0: crown + 2.2, y1: crown + 10.4, dep: 0.6, hood: 0 }))); B.front(F, a0, a1, WALK, E, [-9.4, -4.7, 0, 4.7, 9.4].map((q) => ({ c: c + q, w: 1.9, y0: WALK + 3.4, y1: WALK + 9.2, rise: 0, dep: 0.5, hood: q ? 1 : 2 }))); B.band(F, a0, a1, crown - 0.3, 0.7, 0.4); B.band(F, a0, a1, WALK - 0.4, 0.8, 0.5); for (const q of [-12.2, -7.05, 7.05, 12.2]) B.pil(F, c + q, DECK, E - 1.4, 1.3, 0.5); B.cornice(F, a0, a1, E, 1.8, 1.3);
    /* it stands out over the arches either side of its pier, on brackets */
    B.wall(C.stone); const w0 = e * W, w1 = e * X; for (const f of [-1, 1]) { const z = c + f * 13; B.qn([w0, DECK - 4.4, c], [w0, DECK - 4.4, z], [w1, DECK - 1.2, z], [w1, DECK - 1.2, c], [e, -0.4, 0], 0.8); B.qn([w0, DECK - 4.4, z], [w1, DECK - 1.2, z], [w1, DECK, z], [w0, DECK, z], [0, 0, f]); if (B.fine) { B.dress(); for (const q of [2.2, 5.6, 9, 12.4]) for (const [y, d] of [[6.4, 1.1], [5.3, 2.0], [4.2, 2.9]]) { const v = c + f * q; B.bx(Math.min(w0, w0 + e * d), Math.max(w0, w0 + e * d), DECK - y, DECK - y + 1.1, v - 0.45, v + 0.45, 't'); } B.wall(C.stone); } } B.front(F, a0, a1, DECK - 1.2, DECK, []); B.hard(Math.min(w0, w1), Math.max(w0, w1), DECK - 4, DECK, a0, a1); B.hard(e < 0 ? -W - 1.4 : W, e < 0 ? -W : W + 1.4, DECK - 6.4, DECK - 4, a0, a1); B.cornice(F, a0, a1, DECK, 0.9, 0.5);
    B.banner(F, c - 7.05, crown + 10, 1.9, 8, 0.95); B.banner(F, c + 7.05, crown + 10, 1.9, 8, 0.95);
  }
  /* over the galleries' roofs its ends are seen, with the roof walks going through */
  for (const f of [-1, 1]) { const F = B.face(f < 0 ? 'n' : 's', c + f * 13); for (const e of [-1, 1]) B.front(F, e < 0 ? -X : W, e < 0 ? -W : X, DECK, WALK); B.front(F, -X, X, WALK, E, [-1, 1].map((e) => ({ c: e * 13.65, w: 3.6, y0: WALK, y1: WALK + 5, kind: 'open', dep: 0, ring: 0.35 })).concat([{ c: 0, w: 2, y0: WALK + 10.2, y1: WALK + 12, rise: 0.4, dep: 0.4 }])); B.cornice(F, -X, X, E, 1.8, 1.3); }
  for (const e of [-1, 1]) { const x0 = e * 13.65 - 1.8, x1 = x0 + 3.6; B.k = 0.85; B.front(B.face('e', x0), a0, a1, WALK, WALK + 3.2, [], { hex: C.pale }); B.front(B.face('w', x1), a0, a1, WALK, WALK + 3.2, [], { hex: C.pale }); B.vault('z', e * 13.65, 3.6, WALK + 3.2, 1.8, a0, a1, WALK + 5.4, { ribs: [c] }); B.k = 1; B.wall(C.pave); B.qn([x0, WALK, a0], [x1, WALK, a0], [x1, WALK, a1], [x0, WALK, a1], [0, 1, 0]); B.floor(x0, x1, a0, a1, WALK); B.lamp(e * 13.65, WALK + 3.6, c, 1.2); }
  B.hard(-11.85, 11.85, WALK - 0.05, E, a0, a1); for (const e of [-1, 1]) B.hard(e < 0 ? -X : 15.45, e < 0 ? -15.45 : X, WALK - 0.05, E, a0, a1); B.hard(-X, X, WALK + 5.3, E, a0, a1);
  B.hip(-X - 0.9, X + 0.9, a0 - 0.9, a1 + 0.9, E, s < 0 ? 15 : 13, s < 0 ? 13 : 12, s < 0 ? 10.5 : 8.4); const Y = E + (s < 0 ? 15 : 13);
  for (const e of [-1, 1]) for (const q of [-6, 0, 6]) B.dormer(B.face(e < 0 ? 'w' : 'e', e * (X - 0.7)), c + q, E + 1, 2.2, 2.8, 4.5);
  for (const e of [-1, 1]) for (const f of [-1, 1]) B.chimney(e * 12.4, c + f * 9.6, E + 7, 9, 'x');
  if (s < 0) { B.point(0, a0 + 13 - 2, Y, 4); B.point(0, a0 + 13 + 2, Y, 4); }
  else {   /* the south one's belfry: open on four sides, its bell unhung */
    const y = Y; B.wall(C.pale).bx(-3, 3, y, y + 1.4, c - 3, c + 3, 'b', true); for (const e of [-1, 1]) for (const f of [-1, 1]) { B.dress().bx(e * 2.4 - 0.5, e * 2.4 + 0.5, y + 1.4, y + 6.6, c + f * 2.4 - 0.5, c + f * 2.4 + 0.5, 'tb'); B.hard(e * 2.4 - 0.5, e * 2.4 + 0.5, y + 1.4, y + 6.6, c + f * 2.4 - 0.5, c + f * 2.4 + 0.5); } B.dress().bx(-3.3, 3.3, y + 6.6, y + 7.4, c - 3.3, c + 3.3, '', true); B.hip(-3.1, 3.1, c - 3.1, c + 3.1, y + 7.4, 7, 3.1, 3.1, { hex: C.tile2 }); B.point(0, c, y + 14, 3.4);
  }
}
