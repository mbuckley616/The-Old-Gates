/* global THREE */
/* What a Markman is (Session 4063; docs/lore_canon.md, section 2: "tall, broad, pale, ash-blond, grey-eyed, weathered young"). The one place that says so: how tall
   and how broad, what colour of skin, hair and eye, and how hair and beard are worn. A nation who row and cut timber: big in the shoulder, thick in the arm
   and the leg, deep in the chest and narrow at the waist (`mass`, actors/figure-shape.js: an athlete's body, never a fat one; Session 4116) and nobody's joke. Most of them are no raiders. Whoever makes one of the Mark's people asks here, by one of two doors:
     born: markman          on a row of LOOKS (ironhaven-folk-body.js), for whoever is made by `lookOf` and `dressed`: a crowd, a room's people, the watch, rowers
     bred(id, look, more)   for a look handed straight to `person`: answers { look, scale, o }, to be used as person(look, o) and as the animator's scale
   A person's own roll is by their id, so they are the same each time. `HIGH` is height against the player's, who is 1. The bodies' own blows, doors and seats go by the
   scale the maker already keeps for each; nothing else is told of it.
     One in sixteen of a crowd is an incomer and is left as their row has them: a port has two peoples in it and a third at the quay */
import { WORE, worn } from './ironhaven-folk-body.js';
import { rng } from '../core/util.js';

export const HIGH = { man: 1.09, woman: 1.06, span: 0.05, spanW: 0.04, few: 0.125, more: 0.03, old: 0.925, child: 1.08 };
const PALE = [0xddb69c, 0xd8ab8e, 0xe0bca4, 0xd4a284, 0xdcb094, 0xcf9a7e], ASH = [0xb3a386, 0xa59476, 0xc2b496, 0x98896e, 0xbaa98a], FLAX = [0xcdb47c, 0xd6c28e, 0xc6a868], RED = [0x7e4426, 0x6e3820, 0x8f5636], DARK = [0x3a2a1e, 0x4a3828, 0x2c211a], MID = [0x7c684a, 0x6e5a3e], GREY = [0xb9b6ae, 0xa09c94, 0xcac6bc], EYES = [0x6f7f88, 0x5d7690, 0x7d8a8e, 0x4f6f92, 0x748478];
const dim = (c, f) => new THREE.Color(c).multiplyScalar(f).getHex(), any = (L, x) => L[Math.floor(x * L.length) % L.length];

function roll(id, { woman, child, grey, old, h }) {
  const R = rng('markman:' + id), a = R(), b = R(), c = R(), d = R(), e = R(), f = R(), g = R();
  const hair = grey || (!child && a > 0.92) ? any(GREY, b) : child ? any(a < 0.55 ? FLAX : a < 0.8 ? ASH : RED, b) : any(a < 0.52 ? ASH : a < 0.77 ? FLAX : a < 0.87 ? RED : a < 0.9 ? MID : DARK, b);
  const high = child ? HIGH.child : ((woman ? HIGH.woman : HIGH.man) + d * (woman ? HIGH.spanW : HIGH.span) + (e < HIGH.few ? HIGH.more : 0)) * (old ? HIGH.old : 1) * (h || 1);
  return { hair, fair: ((hair >> 16) & 255) >= 0x90 && (hair & 255) > 0x50, skin: any(PALE, c), eyes: any(EYES, f), high, R, way: g };
}
/* broad: never less than the first, never more than the last */
const between = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function build(L, woman, old, x) {
  L.bulk = between((L.bulk || 1) * (woman ? 1.07 : 1.05), woman ? 1.04 : 1.08, woman ? 1.18 : 1.24) * (old ? 0.94 : 1); L.shoulders = (woman ? 1.03 : 1.07) + x * 0.06 - (old ? 0.08 : 0); L.limb = woman ? 1.0 : 1.04; L.brawn = woman ? 0.45 : 1; L.neck = woman ? 1.08 : 1.24; L.headScale = woman ? 1.2 : 1.235; L.mass = ((woman ? 0.5 : 0.52) + ((x * 7.3) % 1) * (woman ? 0.18 : 0.3)) * (old ? 0.6 : 1); L.span = woman ? 1.05 : 1.09;   /* (a head and a neck to go with it: on broad shoulders the same head is a doll's) */
}
/* how hair and beard are worn. `hat`: what is on the head hides the hair, and what hangs below it still shows. `coat`: how far the chest's cloth or fur stands out */
function locks(L, w, { woman, child, old, hat, beard, coat }, R) {
  const a = R(), b = R(), c = R(), d = R();
  if (woman || child) { if (!child || L.hairStyle !== 'short') { if (a < 0.5) w.braids = { c: L.hair, two: true, coat }; else if (a < 0.78) w.braids = { c: L.hair, two: false, coat }; } }
  else if (L.hairStyle !== 'bald' || hat) { if (a < 0.3 && !hat) L.hairStyle = 'long'; else if (a < 0.58 && !hat) L.hairStyle = 'tail'; if (a > 0.2 && a < 0.44) w.braids = { c: L.hair, two: b < 0.6, coat }; }
  if (!woman && !child && (beard || b < 0.3)) { L.beard = L.hair; if (c < 0.62 || old) { L.beardFull = true; if (c < 0.5) w.chin = { c: L.hair, kind: old ? 'long' : ['long', 'plait', 'fork', 'knot'][Math.floor(d * 4) % 4], coat }; } }
}

export function markman(id, q) {
  const { L, w, h, o } = q, W = { ...w }, m = roll(id, { woman: o.woman, child: o.child, grey: o.grey, old: o.old, h: 1 });
  if (!o.child && !o.guard && m.way < 0.0625) return q;
  const was = L.skin; { L.skin = o.soot ? dim(m.skin, 0.62) : m.skin; if (L.sleeve === was) L.sleeve = m.skin; if (L.bracer === was) L.bracer = m.skin; if (L.trousers === was) L.trousers = m.skin; }
  L.hair = m.hair; if (L.beard) L.beard = m.hair; L.eyes = m.eyes; L.broad = !o.child; if (!o.child) build(L, o.woman, o.old, m.R()); else L.mass = 0.3;
  if (!o.child && !o.guard && !w.iron && !o.bald && m.R() < (m.fair ? 0.97 : 0.25)) { for (const k of ['cap', 'rim', 'coif', 'kerchief', 'felt', 'hood']) delete W[k]; delete L.hood; if (L.hairStyle === 'bald') L.hairStyle = o.hairStyle || (o.woman ? 'bun' : 'short'); }   /* the fair go bareheaded, whatever the weather, and it is mostly the dark who are seen in hats: from across a terrace it is the hair that says who they are */
  const hat = !!(W.hood || W.cap || W.felt || W.coif || W.kerchief || W.iron); locks(L, W, { woman: o.woman, child: o.child, old: o.old, hat, beard: o.beard, coat: w.fur ? 2 : w.shawl || w.ruff || w.hood ? 1 : 0 }, m.R);
  return { L, w: W, h: o.child ? h * HIGH.child : m.high, o };
}

/* `more`: { h: their height against another Markman's, grey, old, keep: true to leave the hair and the beard as the look has them } */
export function bred(id, look, more = {}) {
  const L = { ...look }, w = {}, m = roll(id, { woman: L.woman, child: L.child, h: more.h, ...more });
  L.skin = m.skin; L.eyes = m.eyes; if (!more.keep) L.hair = m.hair; if (L.beard) L.beard = L.hair; build(L, L.woman, more.old, m.R());
  if (!more.plain) locks(L, w, { woman: L.woman, child: L.child, old: more.old, hat: !!(L.hood || L.helm), beard: L.beard, coat: L.mantle || L.armour || L.hood ? 1 : 0 }, m.R);
  const own = Object.keys(w).length > 0; return { look: L, scale: m.high, o: own ? { id: 'markman:' + id, over: (hs) => worn(L, w, hs, true).geometry() } : {} };
}

/* ---------------- drawn ---------------- a braid is a string of knots, each lying a little to the other side of the last */
const chest = (y) => { const k = between((1.56 - y) / 0.1, 0, 1); return k <= 0 ? ['head', 1] : k >= 1 ? ['chest', 1] : ['head', 1 - k, 'chest', k]; };
function braid(B, P, n, r0, r1, hex, lie, on = chest) {
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, j = t * (P.length - 1), k = Math.min(P.length - 2, Math.floor(j)), f = j - k, p = [0, 1, 2].map((a) => P[k][a] + (P[k + 1][a] - P[k][a]) * f), r = r0 + (r1 - r0) * t, s = (i % 2 ? 1 : -1) * r * 0.32; const len = Math.hypot(...[0, 1, 2].map((a) => P[k + 1][a] - P[k][a])) * (P.length - 1) / n;
    B.ellipsoid([p[0] + s, p[1], p[2]], [r, len * 0.78, r * lie], dim(hex, i % 2 ? 1 : 0.8), on(p[1]), { ws: 6, hs: 4 }); }
  const e = P[P.length - 1]; B.ellipsoid([e[0], e[1] + 0.006, e[2]], [r1 * 1.05, 0.009, r1 * 1.05], 0x4a3322, on(e[1]), { ws: 6, hs: 3 }); B.ellipsoid([e[0], e[1] - 0.02, e[2]], [r1 * 0.95, 0.026, r1 * 0.9], hex, on(e[1]), { ws: 6, hs: 4 });
}
const OUT = [0.118, 0.142, 0.178];   /* how far before the breast a thing hangs clear of a coat, of a cape, of a fur */
WORE.braids = (B, v, { L, HS }) => {
  const k = Math.max(1, L.bulk) * (L.child ? 0.86 : 1), out = OUT[v.coat || 0] * k + 0.016, kid = L.child ? 0.9 : 1, at = (y) => 1.548 + (y - 1.56) * HS; if (L.child) return;
  if (v.two) for (const s of [-1, 1]) braid(B, [[s * 0.088 * HS, at(1.655), -0.002], [s * 0.098, 1.55, -0.035], [s * 0.112, 1.47, -out * 0.82], [s * 0.108, 1.36, -out], [s * 0.1, L.woman ? 1.22 : 1.3, -out * 0.99]], L.woman ? 12 : 9, 0.02 * kid, 0.012 * kid, v.c, 0.8);
  else braid(B, [[0, at(1.68), 0.1 * HS], [0, 1.56, 0.128], [0, 1.47, out * 0.98], [0, 1.32, out * 1.02], [0, L.woman ? 1.08 : 1.28, out * 0.95]], L.woman ? 15 : 10, 0.028, 0.016, v.c, 0.8);
};
WORE.chin = (B, v, { L, HS }) => {
  const k = Math.max(1, L.bulk), out = OUT[v.coat || 0] * k + 0.012, top = 1.548 + (1.592 - 1.56) * HS, z0 = -0.074 * HS, c = v.c, H = ['head', 1], M = (y) => (y > 1.5 ? H : ['head', 0.8, 'chest', 0.2]);
  const lock = (x, y1, r) => B.tube([{ p: [0, top, z0], ru: r * 1.5, rv: r * 0.8, w: H, c }, { p: [x * 0.4, top - 0.045, z0 - 0.026], ru: r * 1.6, rv: r, w: H, c: dim(c, 0.92) }, { p: [x * 0.8, (top + y1) / 2 - 0.01, -(out + 0.082 * HS + 0.026) / 2], ru: r * 1.2, rv: r * 0.8, w: M(1.49), c }, { p: [x, y1 + 0.03, -out], ru: r * 0.75, rv: r * 0.6, w: M(y1), c: dim(c, 0.9) }, { p: [x, y1, -out], ru: r * 0.2, rv: r * 0.2, w: M(y1), c }], { seg: 7 });
  if (v.kind === 'long') lock(0, 1.36, 0.036); else if (v.kind === 'fork') for (const s of [-1, 1]) lock(s * 0.04, 1.39, 0.024);
  else { lock(0, 1.45, 0.034); const y = v.kind === 'plait' ? 1.33 : 1.4; braid(B, [[0, 1.475, -out], [0, 1.42, -out], [0, y, -out]], v.kind === 'plait' ? 6 : 3, 0.019, 0.012, c, 0.8, M); B.ellipsoid([0, 1.462, -out], [0.021, 0.011, 0.018], 0x9a7a3a, M(1.46), { ws: 7, hs: 3 }); }
};
