/* Ironhaven, piece 6: what stands in Low Town's market place and streets (Session 3546).
   - THE MARKET CROSS at the market place's middle: three round steps, an eight-sided shaft 7 m tall, an iron crown
     of four lanterns. A place to stand; no name, no lettering.
   - STALLS: four rows of them across the market place, facing each other over two aisles: four posts, a counter, a
     striped awning (cloth, which hangs and moves), and what a stall holds: crates, baskets, sacks, casks. Nobody
     trades at them and nothing is to be had from them. Which awning and which goods a stall has is rolled from its
     own index, never `Math.random`.
   - LAMP STANDARDS along every paved street, about every 36 m on alternate sides, wherever no house stands: iron,
     lit at night, each with a halo (fx/fx.js).
   Solid: the cross and its steps, each counter (stood on), each awning (it holds whoever lands on it), each lamp.
   One mesh near and one far (the awnings and the cross as plain shapes) */
import { Mesher, SURF } from './kit.js';
import { cityY } from './ironhaven.js';
import { MARKET, HALL, INN, PAVED } from './ironhaven-lowtown-plan.js';
import { C, faces, lantern, standard } from './ironhaven-lowtown-draw.js';
import { layYards, drawYards } from './ironhaven-lowtown-yards.js';

export const CROSS = { x: (MARKET.x0 + MARKET.x1) / 2, z: -128, r: 3.6, shaft: 7 };
/* the rows of stalls: each [z, which way its counter looks (+1 south, -1 north)], and where along a row a stall stands */
const ROWS = [[-115.5, -1], [-121.5, 1], [-134.5, -1], [-140.2, 1]], AT = [-104, -97, -90, -62, -55, -48];
const STALL = { hx: 2.1, hz: 1.15, post: 2.35, counter: 0.92 };
const STRIPE = [[C.crimson, C.cream], [C.ochre, C.cream], [C.green, C.cream], [C.blue, C.cream], [0x7a4a2a, 0xb9a57a], [C.crimson, C.ochre]];
const hash = (i, k) => { let h = Math.imul(i * 7919 + k * 104729 + 35466, 2654435761) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };

function* draw(M, fine, zone, lamps, D, L) {
  const { Q, T } = faces(M), solid = !!zone; M.at(0, 0, 0, 0);
  /* ---- the market cross ---- */
  { const { x, z, r } = CROSS, g0 = cityY(x, z + r), g1 = cityY(x, z - r), base = g1 + 0.2, seg = fine ? 12 : 8;
    M.ink(C.stone2, SURF.stone, 0.05).drum(x, g0 - 0.6, z, r, r, base - g0 + 0.6, seg, true, 0.8);
    M.ink(C.dress2, SURF.stone, 0.05).drum(x, base, z, r - 0.7, r - 0.7, 0.3, seg, true); M.ink(C.dress, SURF.stone, 0.05).drum(x, base + 0.3, z, r - 1.4, r - 1.4, 0.3, seg, true);
    const s0 = base + 0.6; M.ink(C.stone3, SURF.stone, 0.05).box(x, s0 + 0.55, z, 0.85, 0.55, 0.85); M.ink(C.dress, SURF.plain, 0.03).box(x, s0 + 1.16, z, 0.95, 0.07, 0.95);
    M.ink(C.stone3, SURF.stone, 0.05).drum(x, s0 + 1.23, z, 0.5, 0.34, CROSS.shaft - 1.6, 8, false); M.ink(C.dress, SURF.plain, 0.03).box(x, s0 + CROSS.shaft - 0.25, z, 0.55, 0.14, 0.55);
    /* the crown: a stone lantern head, four iron arms with a lantern each, a gilt ball on a spike */
    const top = s0 + CROSS.shaft; M.ink(C.stone3, SURF.stone, 0.05).box(x, top + 0.35, z, 0.42, 0.45, 0.42); M.ink(C.slate, SURF.slab, 0.05).drum(x, top + 0.8, z, 0.75, 0, 1.2, 4, false);
    M.ink(C.iron, SURF.plain, 0.02).box(x, top + 2.4, z, 0.03, 0.45, 0.03); M.ink(C.gold, SURF.gilt, 0.02).drum(x, top + 2.75, z, 0.14, 0.14, 0.26, 6, true);
    for (const [ex, ez] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { M.ink(C.iron, SURF.plain, 0.02).box(x + ex * 0.9, top - 0.05, z + ez * 0.9, ex ? 0.55 : 0.03, 0.03, ez ? 0.55 : 0.03);
      if (fine) Q([x + ex * 0.4, top - 0.9, z + ez * 0.4], [x + ex * 1.3, top - 0.08, z + ez * 1.3], [x + ex * 1.3 + ez * 0.05, top - 0.02, z + ez * 1.3 + ex * 0.05], [x + ex * 0.4 + ez * 0.05, top - 0.84, z + ez * 0.4 + ex * 0.05], [ex, -1, ez]);
      M.box(x + ex * 1.4, top - 0.15, z + ez * 1.4, 0.015, 0.1, 0.015); lantern(M, x + ex * 1.4, top - 0.22, z + ez * 1.4, 1.5, fine); }
    if (lamps) lamps.push({ x, y: top - 0.6, z, big: true });
    if (solid) { zone.circle(x, z, r, g0 - 1, base - 0.05); const f = zone.floor(x, z, r, r, 0, base); f.in = (lx, lz) => lx * lx + lz * lz <= r * r;
      zone.circle(x, z, r - 0.7, base - 0.1, base + 0.26); const f2 = zone.floor(x, z, r - 0.7, r - 0.7, 0, base + 0.3); f2.in = (lx, lz) => lx * lx + lz * lz <= (r - 0.7) ** 2;
      zone.circle(x, z, r - 1.4, base + 0.2, base + 0.56); const f3 = zone.floor(x, z, r - 1.4, r - 1.4, 0, base + 0.6); f3.in = (lx, lz) => lx * lx + lz * lz <= (r - 1.4) ** 2;
      zone.box(x, z, 0.85, 0.85, 0, base + 0.5, s0 + 1.2); zone.floor(x, z, 0.95, 0.95, 0, s0 + 1.23, true); zone.circle(x, z, 0.5, s0 + 1.2, top); zone.box(x, z, 0.5, 0.5, 0, top - 0.3, top + 1.4); zone.floor(x, z, 0.5, 0.5, 0, top + 1.45, true); }
  }
  /* ---- the stalls: each a little out of its row ---- */
  let n = 0;
  for (const [z0, look] of ROWS) for (const x0 of AT) {
    const i = n++, x = x0 + (hash(i, 5) - 0.5) * 1.3, z = z0 + (hash(i, 6) - 0.5) * 0.7, S = STALL, g = cityY(x, z), lo = cityY(x, z + S.hz) - 0.3, cy = g + S.counter, [a, b] = STRIPE[Math.floor(hash(i, 1) * STRIPE.length)];
    const zf = z + look * S.hz, zb = z - look * S.hz, hi = g + S.post + 0.75, front = g + S.post - 0.25;
    /* the awning: a pitched cloth, high at the back, in stripes; a hanging edge at its front */
    const nst = fine ? 6 : 2;
    for (let k = 0; k < nst; k++) { const x0 = x - S.hx - 0.25 + (2 * S.hx + 0.5) * k / nst, x1 = x - S.hx - 0.25 + (2 * S.hx + 0.5) * (k + 1) / nst; M.ink(k % 2 ? a : b, SURF.plain, 0.06);
      Q([x0, front, zf + look * 0.45], [x1, front, zf + look * 0.45], [x1, hi, zb], [x0, hi, zb], [0, 1, look], 0.95, 0.95, 1, 1); Q([x0, front - 0.02, zf + look * 0.45], [x1, front - 0.02, zf + look * 0.45], [x1, hi - 0.02, zb], [x0, hi - 0.02, zb], [0, -1, -look], 0.7, 0.7, 0.75, 0.75);
      if (fine) { M.ink(k % 2 ? a : b, SURF.cloth, 0.06).cloth([x0, front, zf + look * 0.45], [x1, front, zf + look * 0.45], [x1, front - 0.3, zf + look * 0.45], [x0, front - 0.3, zf + look * 0.45], 0.25); } }
    if (!fine) { M.ink(C.oak2, SURF.plain, 0.05).box(x, (lo + cy) / 2, z + look * 0.35, S.hx, (cy - lo) / 2, 0.55); continue; }
    /* four posts, two rails, the counter on trestles, a back shelf */
    M.ink(C.oak2, SURF.wood, 0.06); for (const ex of [-1, 1]) { M.box(x + ex * S.hx, (lo + front) / 2, zf, 0.05, (front - lo) / 2, 0.05, 0, 1, 2).box(x + ex * S.hx, (lo + hi) / 2, zb, 0.05, (hi - lo) / 2, 0.05, 0, 1, 2); }
    M.box(x, front - 0.04, zf, S.hx, 0.04, 0.04).box(x, hi - 0.04, zb, S.hx, 0.04, 0.04);
    M.ink(C.board, SURF.wood, 0.08).box(x, cy - 0.04, z + look * 0.35, S.hx - 0.1, 0.045, 0.6); M.ink(C.oak2, SURF.wood, 0.06); for (const ex of [-1, 1]) M.box(x + ex * (S.hx - 0.5), (lo + cy - 0.08) / 2, z + look * 0.35, 0.05, (cy - 0.08 - lo) / 2, 0.5, 0, 1, 2);
    M.ink(C.board, SURF.wood, 0.08).box(x, g + 1.45, zb + look * 0.2, S.hx - 0.15, 0.03, 0.2);
    /* what it holds, by its own roll: fruit in crates, loaves, bolts of cloth, pots, sacks */
    const kind = Math.floor(hash(i, 2) * 5), cz = z + look * 0.35;
    for (let k = 0; k < 5; k++) { const px = x - S.hx + 0.55 + k * (2 * S.hx - 1.1) / 4, r = hash(i, 10 + k);
      if (kind === 0) { M.ink(C.board, SURF.wood, 0.08).box(px, cy + 0.1, cz, 0.3, 0.1, 0.42); M.ink([C.apple, C.leaf, C.ochre, 0x6a3a5a][Math.floor(r * 4)], SURF.plain, 0.12).box(px, cy + 0.22, cz, 0.26, 0.05, 0.38); }
      else if (kind === 1) { M.ink(0xb08a52, SURF.plain, 0.1).box(px, cy + 0.09, cz, 0.26, 0.09, 0.16 + r * 0.14).box(px, cy + 0.09, cz - 0.38, 0.2, 0.08, 0.12); }
      else if (kind === 2) { M.ink([C.crimson, C.blue, C.green, C.ochre, C.cream][k], SURF.plain, 0.08).log(px, cy + 0.13, cz, 0.13, 0.45, 6, Math.PI / 2); }
      else if (kind === 3) { M.ink([0x8a5a3a, 0x6a6c70, 0x9a7a52][k % 3], SURF.plain, 0.08).drum(px, cy, cz + (r - 0.5) * 0.4, 0.14, 0.2, 0.22 + r * 0.16, 6, false).drum(px, cy + 0.22 + r * 0.16, cz + (r - 0.5) * 0.4, 0.2, 0.12, 0.08, 6, true); }
      else { M.ink(C.sack, SURF.plain, 0.1).box(px, cy + 0.17, cz, 0.24, 0.17, 0.3); } }
    /* a lantern under every other awning */
    if (hash(i, 7) < 0.55) { M.ink(C.iron, SURF.plain, 0.02).box(x, hi - 0.3, zb + look * 0.12, 0.012, 0.22, 0.012); lantern(M, x, hi - 0.5, zb + look * 0.12, 1.1, true); if (lamps) lamps.push({ x, y: hi - 0.8, z: zb + look * 0.12, r: 4.4 }); }
    /* beside it on the ground: a cask, a stack of crates or a basket */
    { const side = hash(i, 3) < 0.5 ? -1 : 1, bx = x + side * (S.hx + 0.65), by = cityY(bx, zb), what = Math.floor(hash(i, 4) * 3);
      if (what === 0) { M.ink(C.tub, SURF.wood, 0.08).drum(bx, by, zb + look * 0.5, 0.34, 0.4, 0.45, 8, false); M.drum(bx, by + 0.45, zb + look * 0.5, 0.4, 0.32, 0.45, 8, true); }
      else if (what === 1) { M.ink(C.board, SURF.wood, 0.1).box(bx, by + 0.26, zb + look * 0.5, 0.4, 0.26, 0.4, 0.3).box(bx + 0.05, by + 0.74, zb + look * 0.5, 0.34, 0.22, 0.34, -0.2); }
      else { M.ink(C.straw, SURF.thatch, 0.08).drum(bx, by, zb + look * 0.5, 0.3, 0.42, 0.4, 8, false); M.ink(C.leaf, SURF.plain, 0.12).drum(bx, by + 0.34, zb + look * 0.5, 0.38, 0.3, 0.1, 8, true); }
      if (solid) zone.circle(bx, zb + look * 0.5, 0.42, by - 0.5, by + 0.9); }
    if (solid) { zone.box(x, z + look * 0.35, S.hx - 0.1, 0.6, 0, lo, cy); zone.floor(x, z + look * 0.35, S.hx - 0.1, 0.6, 0, cy + 0.02, true);
      zone.floor(x, z + look * 0.225, S.hx + 0.25, S.hz + 0.225, 0, (lx, lz) => { const t = (look * lz + S.hz + 0.225) / (2 * S.hz + 0.45); return hi + (front - hi) * t + 0.03; }, true); }
  }
  /* ---- lamp standards along the paved streets ---- */
  yield; const placed = [], free = (x, z) => {
    if (x > MARKET.x0 - 1 && x < MARKET.x1 + 1 && z > HALL.z - HALL.hz - 1.5 && z < MARKET.z1 + 0.5) return false;
    if (x > INN.x0 - 1 && x < INN.x1 + 1 && z > INN.z0 - 1.5 && z < INN.z1 + 3) return false;
    if (Math.abs(x) < 46.5 && z < -193.5) return false;   /* the King's Way's end houses stand to z -194.5 there */
    for (const [dx, dz] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]) if (D && D.roofAt(x + dx, z + dz) > -1e9) return false;
    for (const q of placed) if (Math.hypot(q[0] - x, q[1] - z) < 9) return false;
    return true;
  };
  for (const p of PAVED) { yield;
    if (p.kind === 'alley' || p.wide < 5) continue;
    let run = 4, side = p.id.length % 2 ? 1 : -1;
    for (let i = 0; i < p.pts.length - 1; i++) { const a = p.pts[i], b = p.pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / len, tz = (b[1] - a[1]) / len;
      for (; run < len; run += 36, side = -side) { let done = false;
        for (const sd of [side, -side]) { const x = a[0] + tx * run - tz * sd * (p.wide / 2 - 0.5), z = a[1] + tz * run + tx * sd * (p.wide / 2 - 0.5); if (Math.abs(x) < 30.6 || !free(x, z)) continue; placed.push([x, z]); done = true; break; }
        if (!done) run -= 30; }   /* no room here: try again a little further on */
      run -= len; }
  }
  /* and one at each corner of the market place */
  for (const [x, z] of [[MARKET.x0 + 1.2, MARKET.z0 + 1.2], [MARKET.x1 - 1.2, MARKET.z0 + 1.2], [MARKET.x0 + 1.2, MARKET.z1 - 1.2], [MARKET.x1 - 1.2, MARKET.z1 - 1.2], [CROSS.x - 14, MARKET.z1 - 1.2], [CROSS.x + 14, MARKET.z1 - 1.2]]) placed.push([x, z]);
  yield; for (const [x, z] of placed) standard(M, x, cityY(x, z) + 0.05, z, 3.9, lamps, zone, fine);
  yield; yield* drawYards(M, fine, zone, lamps, L);
  return { stalls: n, lampsAt: placed };
}

export function* props(zone, lamps, D) {
  const L = yield* layYards(D), a = new Mesher(35466), at = yield* draw(a, true, zone, lamps, D, L), near = (yield, yield* a.meshSteps('ironhaven:lowtown:props')); yield;
  const b = new Mesher(35467); yield* draw(b, false, null, null, D, L); yield; const far = b.mesh('ironhaven:lowtown:props:far'); far.castShadow = false; far.visible = false;
  return { near, far, ...at, yards: L, tris: { near: near.geometry.attributes.position.count / 3, far: far.geometry.attributes.position.count / 3 } };
}
