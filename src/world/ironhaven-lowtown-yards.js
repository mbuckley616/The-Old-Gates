/* Ironhaven, piece 6: what crowds Low Town's lanes and courts (Session 3554).
   - PASSAGES over the lanes and alleys: a room of stone on a round arch from the house on one side to the house on the
     other, under a slate roof of its own, a lantern hung in the arch. Walked under, and stood on.
   - WASHING hung across from house to house, over head height.
   - WHAT STANDS AGAINST THE WALLS: casks, crates, sacks, stacked wood, a handcart, a bench, a tub with a bush in it.
   - THE COURTS behind the rows: wherever a block has left room, a well under a little roof, a tree, a wood store.
   Nothing here is placed by hand. Each is laid where the houses, as they were laid, leave room for it (`D.roofAt` and
   the doors' steps are asked), from rolls keyed by the street and the place along it, never `Math.random`; so a change
   to the plan moves them with it. Drawn into the mesh of whoever calls */
import { SURF } from './kit.js';
import { cityY } from './ironhaven.js';
import { PAVED, MARKET, HALL, INN, BOX, wallZ } from './ironhaven-lowtown-plan.js';
import { C, faces, archWall, lantern } from './ironhaven-lowtown-draw.js';

const roll = (a, b, k) => { let h = (Math.imul(a + 17, 374761393) ^ Math.imul(b + 101, 668265263) ^ Math.imul(k + 5, 1442695041)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); };

/* where everything goes: worked out once from the houses, and read by both finishes */
export function layYards(D) {
  const roof = (x, z) => D.roofAt(x, z), out = { spans: [], lines: [], things: [], courts: [] };
  /* a door's steps, or anything else low that a house puts out */
  const low = (x, z, m) => { for (const h of D.houses) { const dx = x - h.x, dz = z - h.z; if (dx * dx + dz * dz > 196 || !h.solid) continue; const lx = dx * h.cs - dz * h.sn, lz = dx * h.sn + dz * h.cs; for (const t of h.solid.tops) if (t.low && Math.abs(lx - t.lx) < t.hx + m && Math.abs(lz - t.lz) < t.hz + m) return true; } return false; };
  const onStreet = (x, z, m, but) => PAVED.some((p) => p !== but && p.pts.some((a, i) => i && segD(x, z, p.pts[i - 1], a) < p.wide / 2 + m));
  const kept = (x, z, m) => (x > MARKET.x0 - m && x < MARKET.x1 + m && z > HALL.z - HALL.hz - m && z < MARKET.z1 + m) || (x > INN.x0 - 2 - m && x < INN.x1 + 2 + m && z > INN.z0 - 1 - m && z < INN.z1 + 6 + m);
  PAVED.forEach((p, pi) => {
    if (/^(under|market-s|hall)/.test(p.id)) return;
    let since = 14 + roll(pi, 0, 0) * 10, dry = 5;
    for (let i = 0; i < p.pts.length - 1; i++) { const a = p.pts[i], b = p.pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / len, tz = (b[1] - a[1]) / len, hw = p.wide / 2;
      for (let s = 2; s < len - 2; s += 1.5, since += 1.5, dry += 1.5) { const x = a[0] + tx * s, z = a[1] + tz * s, g = cityY(x, z); if (Math.abs(x) < 34) continue;
        /* is there a house on both sides here, tall enough, for `d` metres either way along the street? */
        const both = (d, tall) => [-d, 0, d].every((u) => [-1, 1].every((e) => { const o = hw + 0.95, h = roof(x + tx * u - tz * e * o, z + tz * u + tx * e * o); return h > g + tall; }));
        if (p.kind !== 'street' && since > 24 && p.wide <= 6 && both(1.7, 7.4) && !onStreet(x, z, 2.5, p) && ![-1.2, 0, 1.2].some((u) => [-1, 1].some((e) => low(x + tx * u - tz * e * (hw - 0.2), z + tz * u + tx * e * (hw - 0.2), 0)))) { out.spans.push({ x, z, tx, tz, hw, g, r: roll(pi, i * 97 + s * 2, 1) }); since = 0; dry = 0; continue; }
        if (dry > 11 && since > 5 && p.wide <= 7 && both(0.2, 7) && roll(pi, i * 97 + s * 2, 2) < 0.3) { out.lines.push({ x, z, tx, tz, hw, g, k: pi * 100 + Math.round(s) }); dry = 0; } } }
  });
  /* against the walls */
  PAVED.forEach((p, pi) => {
    if (/^(market-s|hall)/.test(p.id)) return;
    for (let i = 0; i < p.pts.length - 1; i++) { const a = p.pts[i], b = p.pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / len, tz = (b[1] - a[1]) / len, hw = p.wide / 2;
      for (const e of [-1, 1]) for (let s = 2, n = 0; s < len - 1; s += 2.2, n++) { const key = i * 991 + n * 7 + (e > 0 ? 3 : 0); if (roll(pi, key, 3) > (p.kind === 'lane' ? 0.42 : 0.3)) continue;
        const o = hw - 0.42, x = a[0] + tx * s - tz * e * o, z = a[1] + tz * s + tx * e * o; if (Math.abs(x) < 33 || kept(x, z, 0.5) || onStreet(x, z, 0.5, p)) continue;
        if (roof(x - tz * e * 1.5, z + tx * e * 1.5) < -1e8 || [-0.9, 0, 0.9].some((u) => low(x + tx * u, z + tz * u, 0.35))) continue;
        if (out.spans.some((q) => Math.hypot(q.x - x, q.z - z) < 4.5) || out.things.some((q) => Math.hypot(q.x - x, q.z - z) < (p.wide < 4 ? 6 : 2.4))) continue;
        out.things.push({ x, z, yaw: Math.atan2(tz * e, -tx * e), nx: tz * e, nz: -tx * e, g: cityY(x, z), narrow: p.wide < 4, r: [4, 5, 6, 7].map((k) => roll(pi, key, k)) }); } }
  });
  /* the courts: open ground inside the blocks */
  const cand = [];
  for (let z = BOX[2] + 4; z < BOX[3] - 6; z += 1.5) for (let x = BOX[0] + 4; x < BOX[1] - 4; x += 1.5) { if (Math.abs(x) < 38 || kept(x, z, 2) || z > wallZ(x) - 14) continue;
    if (roof(x, z) > -1e8) continue; let r = 9; for (let R = 1; R <= 6 && r > 8; R += 0.8) for (let k = 0; k < 8; k++) { const q = [x + R * Math.cos(k * 0.785), z + R * Math.sin(k * 0.785)]; if (roof(q[0], q[1]) > -1e8 || onStreet(q[0], q[1], 0, null)) { r = R; break; } }
    if (r > 1.7) cand.push([x, z, r]); }
  cand.sort((a, b) => b[2] - a[2] || a[0] - b[0] || a[1] - b[1]);
  for (const [x, z, r] of cand) { if (out.courts.some((q) => Math.hypot(q.x - x, q.z - z) < 8.5)) continue; const n = out.courts.length, k = roll(Math.round(x), Math.round(z), 8); out.courts.push({ x, z, r, g: cityY(x, z), what: r > 3 ? (n % 3 === 0 ? 'well' : 'tree') : k < 0.5 ? 'tree' : 'wood', k }); }
  return out;
}

const CLOTH = [0xb9b2a0, 0x9fa6ad, 0x8a3a30, 0x46566c, 0xa88a58, 0xc4bfb2];
export function drawYards(M, fine, zone, lamps, L) {
  const { Q, T } = faces(M), solid = !!zone;
  /* ---- the passages ---- */
  for (const s of L.spans) { const yaw = Math.atan2(s.tx, s.tz), W = s.hw + 0.95, d = 1.6, top = s.g + 6.4, half = s.hw - 0.12, ys = s.g + 2.7, ink = s.r < 0.5 ? C.stone2 : C.stone3;
    M.at(s.x, 0, s.z, yaw);
    if (fine) { archWall(M, { x0: -W, x1: W, zc: 0, th: 2 * d, y0: s.g - 0.6, y1: top, xc: 0, half, ys, rise: 1.0, out: 1, n: 8, ink, surf: SURF.stone, ringW: 0.34 });
      for (const e of [-1, 1]) { M.ink(C.oak2, SURF.wood, 0.05).box(0, s.g + 4.1, e * (d + 0.06), W, 0.11, 0.1);
        for (const wx of half > 2.2 ? [-1.1, 1.1] : [0]) { M.ink(C.dress2, SURF.plain, 0.03).box(wx, s.g + 5.2, e * (d + 0.03), 0.62, 0.75, 0.05); M.ink(0x3a342c, SURF.window, 0.1).box(wx, s.g + 5.2, e * (d + 0.07), 0.48, 0.61, 0.03); M.ink(C.oak2, SURF.wood, 0.05).box(wx, s.g + 5.2, e * (d + 0.11), 0.03, 0.61, 0.015).box(wx, s.g + 5.3, e * (d + 0.11), 0.48, 0.03, 0.015); } }
      M.ink(C.iron, SURF.plain, 0.02).box(0, ys + 0.85, 0, 0.015, 0.25, 0.015); lantern(M, 0, ys + 0.6, 0, 1.1, true); if (lamps) lamps.push({ x: s.x, y: ys + 0.2, z: s.z, r: 4.5 });
    } else M.ink(ink, SURF.stone, 0.05).box(0, (ys + 0.6 + top) / 2, 0, W, (top - ys - 0.6) / 2, d);
    M.ink(C.slate, SURF.slab, 0.08).roof(0, top, 0, W, d + 0.35, 1.5, 0, ink);
    if (solid) { const f = Math.cos(yaw), q = Math.sin(yaw); zone.box(s.x, s.z, W, d, yaw, ys + 0.75, top); zone.box(s.x, s.z, W, d * 0.6, yaw, top, top + 0.55);
      for (const e of [-1, 1]) zone.box(s.x + f * e * (W + half) / 2, s.z - q * e * (W + half) / 2, (W - half) / 2, d, yaw, s.g - 1, ys + 0.75);
      zone.floor(s.x, s.z, W, d + 0.35, yaw, (lx, lz) => top + 1.5 * (1 - Math.abs(lz) / (d + 0.35))); } }
  M.at(0, 0, 0, 0);
  if (!fine) return;
  /* ---- the washing ---- */
  for (const l of L.lines) { const nx = -l.tz, nz = l.tx, W = l.hw + 0.5, y = l.g + 5.6, P = (u, dy) => { const sag = 0.45 * (1 - (u / W) ** 2); return [l.x + nx * u, y - sag + dy, l.z + nz * u]; };
    M.ink(C.iron, SURF.plain, 0.02); for (let k = 0; k < 6; k++) { const a = P(-W + 2 * W * k / 6, 0), b = P(-W + 2 * W * (k + 1) / 6, 0), a2 = [a[0], a[1] - 0.03, a[2]], b2 = [b[0], b[1] - 0.03, b[2]]; Q(a, b, b2, a2, [l.tx, 0, l.tz]); Q(a, b, b2, a2, [-l.tx, 0, -l.tz]); }
    for (let u = -l.hw + 0.5, k = 0; u < l.hw - 0.7; k++) { const w = 0.45 + 0.6 * roll(l.k, k, 9), h = 0.6 + 0.8 * roll(l.k, k, 10); if (roll(l.k, k, 11) < 0.8) M.ink(CLOTH[Math.floor(roll(l.k, k, 12) * CLOTH.length)], SURF.cloth, 0.06).cloth(P(u, 0), P(u + w, 0), P(u + w, -h), P(u, -h), 0.45); u += w + 0.14; } }
  /* ---- against the walls ---- */
  for (const t of L.things) { const [a, b, c, d] = t.r, g = t.g - 0.12; M.at(t.x, 0, t.z, t.yaw); const put = (hx, hz, y1) => { if (solid) { zone.box(t.x, t.z, hx, hz, t.yaw, g - 0.4, y1 - 0.03); zone.floor(t.x, t.z, hx, hz, t.yaw, y1, true); } };
    /* local x runs along the wall, +z out into the street */
    if (a < 0.24) { M.ink(C.tub, SURF.wood, 0.08); for (const x of b < 0.5 ? [-0.4, 0.42] : [0]) { M.drum(x, g, 0, 0.29, 0.35, 0.45, 8, false); M.drum(x, g + 0.45, 0, 0.35, 0.29, 0.5, 8, true); M.ink(C.iron, SURF.plain, 0.02).drum(x, g + 0.2, 0, 0.345, 0.355, 0.06, 8, false).drum(x, g + 0.72, 0, 0.345, 0.335, 0.06, 8, false); M.ink(C.tub, SURF.wood, 0.08); } put(b < 0.5 ? 0.76 : 0.33, 0.33, g + 0.95); }
    else if (a < 0.44) { M.ink(C.board, SURF.wood, 0.1).box(-0.2, g + 0.36, 0, 0.42, 0.36, 0.36, 0.08).box(0.55, g + 0.3, 0.02, 0.32, 0.3, 0.32, -0.15); if (c < 0.6) M.box(-0.15, g + 0.98, 0, 0.32, 0.26, 0.3, -0.2); put(0.8, 0.36, g + 0.7); }
    else if (a < 0.58) { for (let k = 0; k < 4; k++) M.ink(k % 2 ? C.sack : 0x857658, SURF.plain, 0.1).box(-0.6 + (k % 3) * 0.6, g + (k < 3 ? 0.22 : 0.62), 0, 0.27, 0.21, 0.27, (k - 1) * 0.25); put(0.88, 0.28, g + 0.44); }
    else if (a < 0.72) { M.ink(C.oak2, SURF.wood, 0.14); for (let j = 0; j < 4; j++) for (let k = 0; k < 6 - (j % 2); k++) M.box(-0.82 + 0.33 * (k + (j % 2) / 2), g + 0.17 + j * 0.26, -0.05, 0.14, 0.12, 0.3, 0, 0.7); put(0.98, 0.3, g + 1.08); }
    else if (a < 0.84) { M.ink(C.oak, SURF.wood, 0.08).box(0, g + 0.5, 0, 0.8, 0.045, 0.2); for (const e of [-1, 1]) M.box(e * 0.62, g + 0.24, 0, 0.06, 0.26, 0.17); put(0.8, 0.2, g + 0.55); }
    else if (a < 0.94 || t.narrow) { M.ink(C.tub, SURF.wood, 0.08).drum(0, g, 0, 0.27, 0.34, 0.5, 8, true); M.ink(C.leaf, SURF.thatch, 0.2).drum(0, g + 0.45, 0, 0.36, 0.44, 0.35, 7, false).drum(0, g + 0.8, 0, 0.44, 0.12, 0.45, 7, true); if (solid) zone.circle(t.x, t.z, 0.36, g - 0.4, g + 1.1); }
    else { /* a handcart, its shafts on the ground */ M.ink(C.oak, SURF.wood, 0.08).box(0, g + 0.62, 0.15, 0.85, 0.05, 0.42).box(0, g + 0.8, 0.55, 0.85, 0.16, 0.03).box(0, g + 0.8, -0.25, 0.85, 0.16, 0.03).box(0.85, g + 0.8, 0.15, 0.03, 0.16, 0.42); M.ink(C.oak2, SURF.wood, 0.05); for (const e of [-0.32, 0.62]) { M.log(0.15, g + 0.4, e, 0.4, 0.04, 10, Math.PI / 2); M.box(-1.2, g + 0.42, e * 0.8 + 0.05, 0.45, 0.03, 0.03); } M.ink(C.sack, SURF.plain, 0.1).box(0.25, g + 0.86, 0.15, 0.4, 0.18, 0.28, 0.1); put(0.9, 0.42, g + 0.95); } }
  M.at(0, 0, 0, 0);
  /* ---- the courts ---- */
  for (const q of L.courts) { const { x, z, g } = q;
    if (q.what === 'well') { M.ink(C.dress2, SURF.stone, 0.05).drum(x, g - 0.5, z, 1.0, 0.95, 1.35, 10, false); M.ink(C.dress, SURF.plain, 0.03).drum(x, g + 0.85, z, 1.06, 1.06, 0.12, 10, false); M.ink(0x101418, SURF.plain, 0).drum(x, g + 0.86, z, 0.72, 0.72, 0.02, 10, true); for (let k = 0; k < 10; k++) { const a0 = k * 0.6283, a1 = a0 + 0.6283, p = (a, r) => [x + r * Math.cos(a), g + 0.97, z + r * Math.sin(a)]; M.ink(C.dress, SURF.plain, 0.05); Q(p(a0, 0.72), p(a1, 0.72), p(a1, 1.06), p(a0, 1.06), [0, 1, 0]); }
      M.ink(C.oak2, SURF.wood, 0.06); for (const e of [-1, 1]) M.box(x + e * 0.9, g + 1.6, z, 0.08, 0.85, 0.08); M.log(x, g + 1.9, z, 0.1, 0.9, 6); M.ink(C.slate, SURF.slab, 0.08).roof(x, g + 2.4, z, 1.25, 0.95, 0.75, 0, C.oak2); M.ink(C.iron, SURF.plain, 0.02).box(x + 0.1, g + 1.5, z, 0.012, 0.35, 0.012); M.ink(C.tub, SURF.wood, 0.05).drum(x + 0.1, g + 0.95, z, 0.13, 0.17, 0.26, 7, false);
      if (solid) { zone.circle(x, z, 1.03, g - 1, g + 0.92); zone.floor(x, z, 0.95, 0.95, 0, g + 0.97, true); zone.box(x, z, 1.0, 0.1, 0, g + 0.97, g + 2.4); zone.floor(x, z, 1.25, 0.95, 0, (lx, lz) => g + 2.4 + 0.75 * (1 - Math.abs(lz) / 0.95), true); } }
    else if (q.what === 'tree') { const h = 2.1 + q.k * 1.2, s = Math.min(1.9, 1.1 + q.r * 0.22); M.ink(0x4a3a2a, SURF.wood, 0.1).drum(x, g - 0.3, z, 0.2, 0.13, h + 0.7, 6, false); const lf = [0x2a3a1a, 0x34421d, 0x54451f][Math.floor(q.k * 2.99)];
      for (const [ox, oy, oz, r] of [[0, 0, 0, 1], [0.75, 0.5, 0.3, 0.72], [-0.6, 0.6, -0.5, 0.75], [0.1, 1.15, 0.1, 0.7]]) { M.ink(lf, SURF.thatch, 0.22).drum(x + ox * s, g + h + oy * s - 0.35 * r * s, z + oz * s, 0.5 * r * s, r * s, 0.55 * r * s, 7, false).drum(x + ox * s, g + h + oy * s + 0.2 * r * s, z + oz * s, r * s, 0.4 * r * s, 0.6 * r * s, 7, true); M.drum(x + ox * s, g + h + oy * s - 0.36 * r * s, z + oz * s, 0.02, 0.5 * r * s, 0.01, 7, false, 0.6); }   /* (the last shuts it from under: it was a crown one stood in; Session 3668) */
      if (solid) { zone.circle(x, z, 0.24, g - 1, g + h); zone.circle(x, z, s * 0.9, g + h + 0.1, g + h + 0.8 * s); zone.floor(x, z, s * 0.75, s * 0.75, 0, g + h + 0.85 * s, true); } }
    else { M.ink(C.oak2, SURF.wood, 0.06); for (const e of [-1, 1]) for (const f of [-1, 1]) M.box(x + e * 1.1, g + 0.75, z + f * 0.55, 0.07, 1.05, 0.07); M.ink(C.slate2, SURF.slab, 0.08); Q([x - 1.35, g + 1.6, z + 0.8], [x + 1.35, g + 1.6, z + 0.8], [x + 1.35, g + 2.05, z - 0.8], [x - 1.35, g + 2.05, z - 0.8], [0, 1, 0.3]); M.ink(C.oak2, SURF.wood, 0.05); Q([x - 1.35, g + 1.56, z + 0.8], [x + 1.35, g + 1.56, z + 0.8], [x + 1.35, g + 2.01, z - 0.8], [x - 1.35, g + 2.01, z - 0.8], [0, -1, 0], 0.6, 0.6, 0.6, 0.6);
      for (let j = 0; j < 4; j++) for (let k = 0; k < 6; k++) M.ink(0x5a4630, SURF.wood, 0.2).box(x - 0.85 + 0.34 * k, g + 0.1 + j * 0.3, z, 0.15, 0.14, 0.45, 0, 0.7);
      if (solid) { zone.box(x, z, 1.17, 0.62, 0, g - 1, g + 1.6); zone.floor(x, z, 1.35, 0.8, 0, (lx, lz) => g + 1.83 - 0.45 * lz / 1.6, true); } } }
}
