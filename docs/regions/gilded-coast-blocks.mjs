/* The Gilded Coast on paper: its buildings as plain blocks, for a picture (Session 3683; backlog 6.1). NOT THE GAME:
   nothing in src/ reads this. The houses are the game's own house kit (Session 3539's, in its pale look), laid by its
   own rule; all else is boxes and drums. `gilded-coast-draw.mjs` puts it in the game's renderer. */
/* global THREE */
import * as L from './gilded-coast-land.mjs';
import { fbm, smooth, lerp } from '../../src/core/util.js';
const P = Math.PI, C = { stone: 0xdccaa2, light: 0xeadcba, dark: 0xb09c78, tile: 0xb4623c, tile2: 0xa2522f, slate: 0x59636b, gilt: 0xe0a83a, grey: 0x9a968c, wood: 0x6b4a2e, sail: 0xe9dfc6, glass: 0x2b3440, green: 0x4f6b38, pave: 0xcdbd99, red: 0x8f2620, vine: 0x6d7f3a, water: 0x6fa3a8 };

/* a wall of arches along x: `n` bays of `pitch`, from y0 to y1, `deep` thick; `spring` where the curve begins */
function arches(m, cx, cz, n, pitch, span, y0, spring, y1, deep, hex, seg = 9) {
  m.ink(hex, 15, 0.05); const x0 = cx - (n * pitch) / 2, r = span / 2;
  for (let i = 0; i <= n; i++) { const w = i === 0 || i === n ? pitch - span : pitch - span; m.box(x0 + i * pitch, (y0 + spring) / 2, cz, w / 2, (spring - y0) / 2, deep / 2, 0, 0.8); }
  for (let i = 0; i < n; i++) {
    const c = x0 + (i + 0.5) * pitch, pt = (k) => { const a = P - (k / seg) * P; return [c + Math.cos(a) * r, spring + Math.sin(a) * Math.min(r, y1 - spring - 1)]; };
    for (const f of [1, -1]) {
      const z = cz + (f * deep) / 2, Q = (a, b, cc, d) => (f > 0 ? m.quad(a, b, cc, d) : m.quad(b, a, d, cc));
      Q([c - pitch / 2, spring, z], [c - r, spring, z], [c - r, y1, z], [c - pitch / 2, y1, z]); Q([c + r, spring, z], [c + pitch / 2, spring, z], [c + pitch / 2, y1, z], [c + r, y1, z]);
      for (let k = 0; k < seg; k++) { const a = pt(k), b = pt(k + 1); Q([a[0], a[1], z], [b[0], b[1], z], [b[0], y1, z], [a[0], y1, z]); }
    }
    for (let k = 0; k < seg; k++) { const a = pt(k), b = pt(k + 1); m.quad([a[0], a[1], cz + deep / 2], [a[0], a[1], cz - deep / 2], [b[0], b[1], cz - deep / 2], [b[0], b[1], cz + deep / 2], 0.6, 0.6, 0.6, 0.6); }
  }
  m.quad([x0 - pitch / 2, y1, cz + deep / 2], [x0 + n * pitch + pitch / 2, y1, cz + deep / 2], [x0 + n * pitch + pitch / 2, y1, cz - deep / 2], [x0 - pitch / 2, y1, cz - deep / 2]);
}
/* rows of tall windows on the two long faces of a block */
function windows(m, cx, cz, hx, hz, y0, y1, rows, pitch, w) {
  const n = Math.max(1, Math.round((hx * 2) / pitch)), h = (y1 - y0) / rows;
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const x = cx - hx + ((i + 0.5) * hx * 2) / n; for (const f of [1, -1]) { m.ink(C.light, 1, 0.03).box(x, y0 + h * (r + 0.5), cz + f * (hz + 0.12), w / 2 + 0.45, h * 0.36, 0.12); m.ink(0x4a5560, 5, 0.1).box(x, y0 + h * (r + 0.48), cz + f * (hz + 0.22), w / 2, h * 0.31, 0.1); } }
}
const cornice = (m, cx, y, cz, hx, hz) => { m.ink(C.light, 1, 0.03).box(cx, y, cz, hx + 0.9, 0.5, hz + 0.9); m.box(cx, y - 0.9, cz, hx + 0.45, 0.4, hz + 0.45); };
/* a steep four-sided roof, cut off flat, with a gilt rail */
function mansard(m, cx, y, cz, hx, hz, rise, inset, hex = C.tile) {
  m.ink(hex, 0, 0.06); const a = [cx - hx, y, cz - hz], b = [cx + hx, y, cz - hz], c = [cx + hx, y, cz + hz], d = [cx - hx, y, cz + hz], ix = Math.max(0.4, hx - inset), iz = Math.max(0.4, hz - inset), Y = y + rise;
  const A = [cx - ix, Y, cz - iz], B = [cx + ix, Y, cz - iz], CC = [cx + ix, Y, cz + iz], D = [cx - ix, Y, cz + iz];
  m.quad(b, a, A, B); m.quad(c, b, B, CC); m.quad(d, c, CC, D); m.quad(a, d, D, A); m.quad(D, CC, B, A);
  m.ink(C.gilt, 13, 0.02).box(cx, Y + 0.35, cz, ix + 0.2, 0.35, iz + 0.2);
}
const spire = (m, x, y, z, r, h, hex = C.tile2) => { m.ink(hex, 0, 0.05).drum(x, y, z, r, 0, h, 8, false); m.ink(C.gilt, 13, 0.02).drum(x, y + h - 0.6, z, 0.3, 0.1, 3, 5); };

/* the palace that is the bridge: along its own x, 300 m of water; turned to run north and south */
function palace(m) {
  m.at(L.PALACE.x, 0, L.PALACE.z, P / 2); const K = L.H.deck, D = 34;
  for (const s of [-1, 1]) arches(m, s * 88, 0, 4, 32, 25, -7, 15, K, D, C.stone);
  arches(m, 0, 0, 1, 48, 40, -7, 13, K, D + 6, C.light, 14);
  for (let i = 0; i <= 8; i++) { if (i === 4) continue; const x = (i - 4) * 32 + (i < 4 ? -24 : 24); for (const s of [-1, 1]) { m.ink(C.dark, 15).drum(x, -7, s * (D / 2 + 1), 4.6, 3.6, 24, 8); m.ink(C.light, 15).drum(x, 17, s * (D / 2 + 1), 3.4, 3.2, 46, 8); cornice(m, x, 63.4, s * (D / 2 + 1), 2.6, 2.6); spire(m, x, 64, s * (D / 2 + 1), 3.7, 13); } }
  cornice(m, 0, K, 0, 152, D / 2);
  for (const s of [-1, 1]) for (const f of [-1, 1]) arches(m, s * 88, f * (D / 2 - 1.5), 16, 8, 5.6, K, K + 5.4, K + 10, 2.4, C.light, 6);        // the covered road's arcades
  for (const s of [-1, 1]) { m.ink(C.stone, 15, 0.04).box(s * 88, 54, 0, 64, 8, D / 2 - 0.6); windows(m, s * 88, 0, 64, D / 2 - 0.6, 46.5, 61.5, 2, 5.4, 2.1); cornice(m, s * 88, 62, 0, 64, D / 2); mansard(m, s * 88, 62.6, 0, 64, D / 2 - 0.8, 11, 6.5);
    for (let i = -5; i <= 5; i++) for (const f of [1, -1]) { m.ink(C.light, 1).box(s * 88 + i * 11, 66.4, f * (D / 2 - 3), 1.5, 2.4, 2); m.ink(C.tile2, 0).roof(s * 88 + i * 11, 68.8, f * (D / 2 - 3), 2.2, 2.2, 2, P / 2); }
    for (let i = -2; i <= 2; i++) m.ink(C.light, 2).box(s * 88 + i * 24, 76, 0, 1.8, 5, 1.1); }
  // the middle: the tower over the great arch
  m.ink(C.light, 15, 0.03).box(0, 60, 0, 25, 24, 22); windows(m, 0, 0, 25, 22, 40, 82, 4, 7, 3); cornice(m, 0, 84, 0, 25, 22); mansard(m, 0, 84.6, 0, 25, 22, 15, 9);
  for (const a of [-1, 1]) for (const b of [-1, 1]) { m.ink(C.light, 15).drum(a * 25, 36, b * 22, 4.4, 4.2, 54, 10); spire(m, a * 25, 90, b * 22, 5, 17); }
  m.ink(C.light, 1).drum(0, 99.6, 0, 9.5, 9, 11, 8); m.ink(C.glass, 5).drum(0, 101.5, 0, 9.7, 9.3, 7, 8); m.ink(C.gilt, 13, 0.03).drum(0, 110.6, 0, 10.4, 3, 9, 8); m.drum(0, 119.6, 0, 1.5, 0, 12.4, 8, false);
  // the two ends, on the banks
  for (const s of [-1, 1]) { const x = s * 170; m.ink(C.stone, 15, 0.04).box(x, 37, 0, 20, 34, 24); windows(m, x, 0, 20, 24, 40, 70, 3, 6.4, 2.6); cornice(m, x, 71, 0, 20, 24); mansard(m, x, 71.6, 0, 20, 24, 21, 13); for (const b of [-1, 1]) for (const a of [-1, 1]) { m.ink(C.light, 15).drum(x + a * 20, 2, b * 24, 4, 3.8, 74, 10); spire(m, x + a * 20, 76, b * 24, 4.7, 15); } }
  for (const x of [-88, 88]) for (const f of [1, -1]) m.ink(C.red, 6).box(x, 50, f * (D / 2 + 0.3), 2.2, 9, 0.12);
}
function church(m) {
  const { x, z } = L.CHURCH, y = L.H.church; m.at(x, y, z, 0);
  m.ink(C.stone, 15, 0.04).box(0, 12, 0, 36, 14, 8); m.box(0, 7, 0, 34, 9, 15); m.ink(C.tile, 0).roof(0, 26, 0, 37, 9.2, 11); m.box(12, 12, 0, 8, 14, 20); m.ink(C.tile, 0).roof(12, 26, 0, 21, 9, 11, P / 2);
  for (const b of [-1, 1]) for (let i = -5; i <= 5; i++) { m.ink(C.light, 15).box(i * 6, 9, b * 17, 0.7, 10, 1.6); m.quad([i * 6 - 0.6, 19, b * 17], [i * 6 + 0.6, 19, b * 17], [i * 6 + 0.6, 24, b * 8], [i * 6 - 0.6, 24, b * 8]); m.ink(C.glass, 5).box(i * 6 + 3, 19, b * 8.1, 1.2, 4.6, 0.2); }
  for (const b of [-1, 1]) { m.ink(C.light, 15, 0.04).box(-38, 24, b * 11, 5.6, 26, 5.6); for (const a of [-1, 1]) for (const c of [-1, 1]) spire(m, -38 + a * 5, 50, b * 11 + c * 5, 1.3, 8, C.stone); m.ink(C.glass, 5).box(-38, 40, b * 11, 5.8, 6, 2); m.box(-38, 40, b * 11, 2, 6, 5.8); spire(m, -38, 50, b * 11, 6, 25); }
}
function mages(m) {
  const { x, z } = L.MAGES, y = L.H.mages; m.at(x, y, z, 0);
  for (let i = 0; i < 28; i++) { const a = (i / 28) * P * 2; m.ink(C.light, 15).box(Math.cos(a) * 34, 4, Math.sin(a) * 34, 0.8, 5, 0.8, -a); m.ink(C.stone, 15).box(Math.cos(a) * 31, 10, Math.sin(a) * 31, 4.4, 1.6, 4, -a); m.ink(C.tile, 0).box(Math.cos(a) * 31, 12, Math.sin(a) * 31, 4.6, 0.5, 4.2, -a); }
  m.ink(C.stone, 15).drum(0, -1, 0, 9, 7.4, 38, 12); m.ink(C.light, 15).drum(0, 37, 0, 9, 9, 2, 12); m.ink(C.tile2, 0).drum(0, 39, 0, 6, 5.4, 3, 12);
  m.ink(C.gilt, 13, 0.02); for (const [t, r] of [[0, 9], [1.05, 8.2], [2.1, 7.4]]) for (let i = 0; i < 28; i++) { const a = (i / 28) * P * 2, u = Math.cos(a) * r, v = Math.sin(a) * r; m.box(u * Math.cos(t), 51 + v, u * Math.sin(t), 0.35, 1.1, 0.35); } m.drum(0, 49.6, 0, 1.6, 1.6, 3, 8);
}
function arch(m) { const { x, z } = L.ARCH; m.at(x, 36, z, P / 2); arches(m, 0, 0, 1, 20, 11, -2, 10, 20, 9, C.light, 12); m.ink(C.light, 11).box(0, 23, 0, 15, 3.4, 5); cornice(m, 0, 20, 0, 15, 4.6); cornice(m, 0, 26.6, 0, 15, 5); m.ink(C.gilt, 13).box(0, 29.4, 0, 3, 2.6, 1.4); for (const s of [-1, 1]) for (const f of [1, -1]) m.ink(C.light, 15).drum(s * 7.6, 0, f * 5.6, 1.1, 1, 19, 8); }
/* the garden terraces: a wall along each step, clipped trees on it, and water falling down the middle */
function terraces(m) {
  m.at(0, 0, 0, 0); const at = (k) => 186 - (k / 7) * 160, X = (z, e) => L.coastX(z) - e;
  for (let k = 1; k <= 7; k++) { const e = at(k), y1 = lerp(36, 3, (k - 1) / 7), y0 = lerp(36, 3, k / 7);
    for (let z = -460; z < -262; z += 6) { const xa = X(z, e), xb = X(z + 6, e); if (L.riverD(xa, z + 6) < 34) break; m.ink(C.light, 15, 0.05).quad([xa, y0 - 1, z + 0], [xb, y0 - 1, z + 6], [xb, y1 + 0.9, z + 6], [xa, y1 + 0.9, z + 0], 0.85, 0.85, 1, 1); m.quad([xb, y0 - 1, z + 6], [xa, y0 - 1, z], [xa, y1 + 0.9, z], [xb, y1 + 0.9, z + 6]);
      if (Math.abs(z + 362) > 14 && L.riverD(xa - 5, z) > 44) { m.ink(C.green, 0, 0.25).drum(xa - 5, y1, z, 1.5, 0.1, 5.5, 6); if (z % 12 === 0) m.ink(0x5d7a3e, 0, 0.2).box(xa - 11, y1 + 0.6, z, 2.4, 0.7, 2.6); } }
    m.ink(C.water, 10, 0.02).box(X(-362, e) - 9, y1 + 0.35, -362, 7, 0.2, 7); m.ink(0xe8f2f2, 0, 0.02).box(X(-362, e) + 0.4, (y0 + y1) / 2 + 0.3, -362, 0.25, (y1 - y0) / 2, 5);
    for (const s of [-1, 1]) m.ink(C.pave, 15).box(X(-362 + s * 12, e) + 2, (y0 + y1) / 2 - 0.6, -362 + s * 12, 4.5, (y1 - y0) / 2, 2.8); }
}
function ship(m, x, z, yaw, k = 1, bare = false) {
  m.at(x, 0, z, yaw); const l = 13 * k, w = 3.6 * k;
  for (const s of [-1, 1]) { const A = [-l, 0, s * w * 0.6], B = [l * 0.6, 0, s * w * 0.8], CC = [l * 0.6, 3.4 * k, s * w], D = [-l, 5 * k, s * w * 0.8]; m.ink(C.wood, 4); if (s > 0) m.quad(A, B, CC, D); else m.quad(B, A, D, CC); const F = [l * 1.25, 4.6 * k, 0], G = [l * 1.1, 0, 0]; if (s > 0) m.quad(B, G, F, CC); else m.quad(G, B, CC, F); }
  m.quad([-l, 0, -w * 0.6], [-l, 0, w * 0.6], [-l, 5 * k, w * 0.8], [-l, 5 * k, -w * 0.8]); m.ink(0x9b7a50, 4).box(-l * 0.1, 3 * k, 0, l * 0.85, 0.2, w * 0.85);
  for (const [mx, h] of k > 0.9 ? [[-l * 0.45, 19 * k], [l * 0.25, 23 * k]] : [[0, 17 * k]]) { m.ink(C.wood, 4).drum(mx, 2, 0, 0.32 * k, 0.16, h, 6); for (const q of [0.42, 0.75]) { m.ink(C.wood, 4).box(mx, h * q + 5 * k, 0, 0.12, 0.12, 5 * k * (1.3 - q * 0.5)); if (!bare) { const s = 4.7 * k * (1.3 - q * 0.5); m.ink(C.sail, 6, 0.03).box(mx + 0.4, h * q + 1.6 * k, 0, 0.12, 3.2 * k, s); } } }
}
function port(m, ground) {
  const G = (x, z) => ground(x, z); m.at(0, 0, 0, 0); const W = L.PORT.slice(0), N = W.length;
  const wall = (a, b, t, y0) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, y = Math.min(G(a[0], a[1]), G(b[0], b[1])); m.ink(C.grey, 15).box(x, y + t / 2 - 1.5, z, l / 2, t / 2 + 1.5, 2.4, -Math.atan2(b[1] - a[1], b[0] - a[0])); };
  const tower = (x, z, r, h, y = G(x, z)) => { m.ink(C.grey, 15).drum(x, y - 6, z, r * 1.15, r, h + 6, 12); m.ink(0x86837b, 15).drum(x, y + h, z, r + 0.8, r + 0.8, 2, 12); };
  for (const i of [10, 11, 0, 1, 2, 9, 8]) { const a = W[i], b = W[(i + 1) % N]; if (i !== 3) wall(a, b, 11); } for (const i of [0, 1, 2, 3, 9, 10, 11]) tower(W[i][0], W[i][1], 6.5, 17);
  for (const mole of [[[548, 640], [592, 664], [602, 694]], [[490, 806], [560, 800], [596, 772], [602, 746]]]) for (let i = 1; i < mole.length; i++) { const a = mole[i - 1], b = mole[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); m.ink(C.grey, 15).box((a[0] + b[0]) / 2, -1.5, (a[1] + b[1]) / 2, l / 2 + 2, 5, 5, -Math.atan2(b[1] - a[1], b[0] - a[0])); }
  tower(602, 692, 9, 22, 2); tower(602, 748, 9, 22, 2); m.ink(0x3c3a36, 0); for (let i = 0; i < 14; i++) { const t = (i + 0.5) / 14; m.box(602, 6 - 5 * Math.sin(t * P), lerp(701, 739, t), 0.5, 0.5, 1.2); }
  m.ink(C.pave, 15).box(442, 0.6, 730, 9, 2.4, 48); m.box(494, 0.6, 654, 44, 2.4, 5, 0.24); m.ink(C.grey, 15).box(306, 14, 650, 12, 12, 15); tower(306, 650, 7, 34);
}

export function buildCoast(g, zone, { Mesher, SURF, layDistrict, watch, ground }) {
  const D = [], roof = (x, z) => D.some((d) => [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]].some(([a, b]) => d.roofAt(x + a, z + b) > 0)), lay = (def) => { const d = layDistrict({ ground, ...def }); D.push(d); d.add(g, zone); };
  /* the houses: the game's own kit, in the Crown's pale stone and red tile */
  const big = { storeys: [4, 5], width: [8.5, 13], depth: [11, 14], gap: 0.02 }, F = { flat: { side: 0.6, front: 0.15, hip: 0.15, mansard: 0.1 } };
  const inN = (x, z) => L.inPoly(x, z, L.NORTH) && L.riverD(x, z) > 46, inS = (x, z) => L.inPoly(x, z, L.SOUTH) && L.riverD(x, z) > 44;
  const keepN = [[L.COURT.x - 50, L.COURT.x + 50, L.COURT.z - 52, L.COURT.z + 56], { x: L.MAGES.x, z: L.MAGES.z, r: 44 }, [398, 462, -372, -300]];
  lay({ id: 'coast-avenue', look: 'pale', ok: inN, keep: keepN, streets: [{ pts: [[128, -410], [376, -410]], wide: 27, ...big, shops: 0.5 }, { pts: [[132, -378], [376, -378]], wide: 8, sides: 'right', storeys: [3, 4] }, { pts: [[370, -470], [486, -470]], wide: 12, ...big, sides: 'left' }] });
  /* the hill: great houses along streets that follow its curve, with gardens between */
  const bow = (z, x0, x1, k) => Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [lerp(x0, x1, t), z + k * Math.sin(t * P) - 6 * Math.sin(t * P * 2.3)]; });
  lay({ id: 'coast-hill', look: 'pale', ok: (x, z) => inN(x, z) && L.inland(x, z) > 14 && z < -462, keep: keepN, streets: [[-494, 146, 640, -14], [-548, 170, 648, -26], [-604, 380, 650, -18], [-644, 300, 640, -8]].map(([z, a, b, k]) => ({ pts: bow(z, a, b, k), wide: 11, storeys: [3, 4], gap: 0.5, width: [11, 17], depth: [10, 13], roofs: { side: 0.35, front: 0.05, hip: 0.4, mansard: 0.2 } })) });
  lay({ id: 'coast-quay', look: 'pale', ok: (x, z) => L.inPoly(x, z, L.NORTH) && L.riverD(x, z) > 40 && L.cityN(x, z) > 35.5, keep: keepN, streets: [{ pts: [[122, -338], [230, -334], [300, -346], [376, -352]], wide: 9, storeys: [3, 5], sides: 'both', width: [8, 12] }, { pts: [[126, -438], [370, -438]], wide: 7, sides: 'left', storeys: [3, 4] }] });
  lay({ id: 'coast-old', look: 'pale', ok: (x, z) => inS(x, z) && x < 480, keep: [{ x: L.CHURCH.x, z: L.CHURCH.z, r: 40 }, [394, 466, 4, 62]], streets: [{ pts: [[250, 34], [310, 62], [320, 130], [300, 190], [290, 206]], wide: 5 }, { pts: [[310, 62], [390, 74], [424, 120], [420, 190], [372, 220], [300, 190]], wide: 5 }, { pts: [[424, 120], [466, 130], [470, 250]], wide: 6 }, { pts: [[372, 220], [398, 262]], wide: 6 }, { pts: [[390, 74], [470, 72]], wide: 6 }, { pts: [[240, 70], [296, 92], [286, 160]], wide: 5 }, { pts: [[340, 244], [470, 246]], wide: 6 }].map((s) => ({ storeys: [2, 4], width: [5, 7.5], depth: [7, 9.5], gap: 0.05, roofs: { side: 0.45, front: 0.4, hip: 0.15, mansard: 0 }, ...s })) });
  lay({ id: 'coast-basins', look: 'pale', ok: (x, z) => x > 486 && x < 652 && z > 8 && z < 286, keep: L.CANALS.map((c) => [Math.min(c[0][0], c[1][0]) - 10, Math.max(c[0][0], c[1][0]) + 10, Math.min(c[0][1], c[1][1]) - 10, Math.max(c[0][1], c[1][1]) + 10]), streets: [[25, 'left'], [99, 'both'], [173, 'both'], [247, 'both']].map(([z, s]) => ({ pts: [[524, z], [650, z]], wide: 7, sides: s === 'both' ? 'both' : 'right', storeys: [3, 4], width: [7, 10], depth: [9, 12], roofs: { side: 0.2, front: 0.7, hip: 0.1, mansard: 0 } })) });
  lay({ id: 'coast-port', look: 'pale', ok: (x, z) => L.polyD(x, z, L.PORT) < -7 && L.inland(x, z) > 18, keep: [[288, 326, 630, 670]], streets: [{ pts: [[340, 610], [352, 690], [350, 830]], wide: 7 }, { pts: [[300, 690], [430, 686]], wide: 7 }, { pts: [[300, 740], [426, 740]], wide: 7 }, { pts: [[300, 794], [450, 800]], wide: 7 }, { pts: [[396, 610], [398, 830]], wide: 6 }, { pts: [[352, 640], [470, 636]], wide: 7 }].map((s) => ({ storeys: [2, 3], ...s })) });
  L.HAMLETS.forEach(([x, z, n], i) => lay({ id: 'coast-ham' + i, look: 'pale', streets: [{ pts: [[x - n * 6, z], [x + n * 6, z + 14]], wide: 9, storeys: [1, 2], width: [9, 13], depth: [7, 9], gap: 0.8, roofs: { side: 0.9, front: 0.1, hip: 0, mansard: 0 } }] }));
  const add = (name, fn) => { const m = new Mesher(7); fn(m); const q = m.mesh('coast:' + name); q.material = q.material.clone(); q.material.onBeforeCompile = new Mesher(1).mesh('x').material.onBeforeCompile; q.material.side = THREE.DoubleSide; g.add(q); return q; };
  const counts = {}; const part = (n, fn) => { const q = add(n, fn); counts[n] = q.geometry.attributes.position.count / 3; };
  part('palace', palace); part('church', church); part('mages', mages); part('arch', arch); part('gardens', terraces);
  part('port', (m) => port(m, ground));
  part('ships', (m) => { ship(m, 456, 716, P / 2, 1.05, true); ship(m, 500, 726, 2.4, 0.7); ship(m, 556, 716, 3.0, 0.75); ship(m, 330, -140, 0.35, 0.8, true); ship(m, 560, -165, P, 1); ship(m, 720, -150, 2.9, 1.15); ship(m, 880, -40, 2.7, 1.2); ship(m, 640, 100, 1.5, 0.7, true); ship(m, 645, 172, 1.5, 0.8, true); ship(m, 210, -170, 0.2, 0.6); ship(m, 820, -420, 0.4, 1); for (let i = 0; i < 9; i++) ship(m, 540 + (i % 5) * 26, [62, 136, 210][i % 3], 0, 0.34, true); });
  part('water-edge', (m) => {
    m.at(0, 0, 0, 0); const face = (P0, y0, y1, hex) => { m.ink(hex, 15, 0.06); for (let i = 1; i < P0.length; i++) { const a = P0[i - 1], b = P0[i]; m.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], 0.8, 0.8, 1, 1); m.quad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], 0.8, 0.8, 1, 1); } };
    /* where the water's edge and the bluff stand, along the river: sought on the land itself */
    const seek = (x, dir, want) => { let z = -165 + dir * 40; while (L.riverD(x, z) < want && Math.abs(z) < 900) z += dir; return z; };
    for (const [x0, x1, dir] of [[112, 636, -1], [228, 478, 1]]) { const A = [], B = []; for (let x = x0; x <= x1; x += 8) { A.push([x, seek(x, dir, 1)]); B.push([x, seek(x, dir, 33)]); } face(A, -6, 3.4, C.dark); const N = dir < 0 ? B.filter((p) => p[0] < 470) : B; face(N, 1, 37.2, C.stone);
      for (const p of N) if (((p[0] - x0) / 8) % 2 === 0) { m.ink(C.light, 15).box(p[0], 19, p[1] - dir * 0.8, 1.2, 18, 1); } }
    for (const cz of L.CANALS.slice(0, 3)) for (const s of [-1, 1]) m.ink(C.dark, 15).box(592, -0.6, cz[0][1] + s * 9.2, 72, 4, 0.7);
    for (const z of [62, 136, 210]) for (const x of [540, 580, 624]) { m.ink(C.light, 15).box(x, 5, z, 2.4, 0.5, 11); }
    // the Avenue, the Great Court and the south court: paving and the avenue's trees
    m.ink(C.pave, 8, 0.05).box(246, 36.05, -410, 134, 0.12, 13); m.box(L.COURT.x, 36.05, L.COURT.z, L.COURT.hx, 0.13, L.COURT.hz); m.box(430, 36.05, 40, 36, 0.13, 20);
    for (let x = 128; x < 376; x += 9) for (const s of [-1, 1]) { m.ink(C.wood, 4).drum(x, 36, -410 + s * 9.5, 0.35, 0.3, 4, 5); m.ink(C.green, 0, 0.25).drum(x, 39, -410 + s * 9.5, 2.3, 1.7, 6, 7); }
    m.ink(C.light, 15).drum(430, 36, -402, 9, 9, 1.2, 20); m.ink(C.water, 10).drum(430, 37, -402, 8, 8, 0.3, 20); m.ink(C.light, 15).drum(430, 36, -402, 1.6, 1, 8, 10); m.ink(C.gilt, 13).drum(430, 44, -402, 1.2, 0.2, 4, 8);
    const hash = (n) => { const v = Math.sin(n) * 43758.5453; return v - Math.floor(v); };
    for (let i = 0; i < 620; i++) { const x = 130 + hash(i * 12.99 + 1) * 530, z = -466 - hash(i * 78.23 + 5) * 206; if (L.polyD(x, z, L.NORTH) > -6 || L.inland(x, z) < 12 || Math.hypot(x - L.MAGES.x, z - L.MAGES.z) < 42 || roof(x, z) || fbm(x * 0.02, z * 0.02, 2, 5) < -0.12) continue; const y = ground(x, z), r = 1.8 + (i % 5) * 0.5; if (i % 4 === 0) m.ink(0x44612f, 0, 0.3).drum(x, y, z, 1.4, 0.1, 9 + (i % 3) * 2, 6); else { m.ink(C.wood, 4).drum(x, y, z, 0.3, 0.25, 3, 5); m.ink([0x55703a, 0x4a6632, 0x667a3c][i % 3], 0, 0.3).drum(x, y + 2, z, r * 0.7, r, 1.8, 7, false); m.drum(x, y + 3.8, z, r, r * 0.35, 2.6, 7); } }
    // the market on rafts under the palace
    for (let i = 0; i < 26; i++) { const x = 404 + (i % 4) * 17, z = -326 + Math.floor(i / 4) * 9; if (z > -286) break; m.ink(C.wood, 4).box(x, 0.4, z, 6, 0.4, 3.4); m.ink([C.red, C.sail, 0x3d6a5a][i % 3], 6).box(x, 3.6, z, 4.6, 0.15, 2.8); }
    // La Route Royale's end: the lip's gatehouse, and poplars down the plain
    { const y = ground(-662, -334); m.at(-662, y, -334, 0.5); arches(m, 0, 0, 1, 14, 8, -2, 7, 12, 7, C.light, 10); m.ink(C.tile, 0).roof(0, 12, 0, 13, 5, 6); m.ink(C.stone, 15).drum(13, -3, 0, 4.4, 4.2, 20, 10); spire(m, 13, 17, 0, 5.2, 9); m.at(0, 0, 0, 0); }
    { const R = L.ROADS.plain; for (let i = 1; i < R.length; i++) { const a = R[i - 1], b = R[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l; for (let d = 6; d < l; d += 13) for (const s of [-1, 1]) { const x = a[0] + tx * d - tz * s * 8, z = a[1] + tz * d + tx * s * 8, y = ground(x, z); m.ink(C.wood, 4).drum(x, y, z, 0.3, 0.25, 3, 5); m.ink(0x55703a, 0, 0.3).drum(x, y + 2, z, 1.5, 0.2, 13, 6); } } }
    // vines in rows, the farms' barns, the mills
    for (const V of L.VINES) { const xs = V.map((p) => p[0]), zs = V.map((p) => p[1]); for (let z = Math.min(...zs); z < Math.max(...zs); z += 5) for (let x = Math.min(...xs); x < Math.max(...xs); x += 6) if (L.inPoly(x, z, V)) m.ink(C.vine, 0, 0.3).box(x, ground(x, z) + 0.8, z, 2.9, 0.8, 0.55); }
    for (const [x, z] of L.MILLS) { const y = ground(x, z); m.ink(0xe6dcc6, 1).drum(x, y - 1, z, 4.2, 3, 12, 12); m.ink(C.tile, 0).drum(x, y + 11, z, 3.6, 0, 4, 12, false); m.ink(C.sail, 6); for (const a of [0.4, 1.97, 3.54, 5.11]) m.box(x - 4, y + 11 + Math.sin(a) * 5.5, z + Math.cos(a) * 5.5, 0.12, 0.7 + Math.abs(Math.sin(a)) * 4.6, 0.7 + Math.abs(Math.cos(a)) * 4.6); }
    // the Weavers' arch on the headland, the broken bridge, the wreck, the hollow tower, the gate on its isle
    { const { x, z } = L.RUIN, y = ground(x, z); for (const [a, b, h, r] of [[-13, 0, 44, 4], [13, 0, 44, 4], [-26, 10, 24, 2.6], [28, -9, 30, 2.8], [44, 6, 15, 2.4], [-42, -6, 13, 2.4]]) m.ink(0xa7a89e, 14).drum(x + a * 0.5, y - 3, z + a, r * 1.2, r * 0.85, h, 7); for (let k = 0; k < 9; k++) { const t = (k / 8) * P; m.box(x - Math.cos(t) * 6.5, y + 38 + Math.sin(t) * 13, z - Math.cos(t) * 13, 3, 2.8, 3.2); } }
    { const B = L.BROKEN; for (const [z, on] of [[-150, 1], [-122, 1], [-94, 0], [-60, 1], [-28, 0], [0, 1]]) { m.ink(C.grey, 15).box(B.x, 3, z, 5, 11, 3.4); if (on) m.box(B.x, 14.6, z, 4.4, 1.2, 11); } m.box(B.x, 21, -60, 4.4, 6, 4.6); m.ink(C.tile2, 0).roof(B.x, 27, -60, 5, 5.4, 5); }
    { const { x, z } = L.WRECK; m.at(x, 0, z, 0.6); m.ink(C.wood, 4); for (let i = -7; i <= 7; i++) for (const s of [-1, 1]) m.box(i * 3.4, 4 + (1 - Math.abs(i) / 9) * 2, s * 5 * (1 - (i * i) / 70), 0.5, 5.4, 0.6); m.box(0, 6, 5, 22, 2.6, 0.4, 0.05); m.drum(-4, 0, 0, 0.7, 0.4, 24, 7); m.at(0, 0, 0, 0); }
    { const { x, z } = L.TOWER, y = ground(x, z); m.ink(C.grey, 15).drum(x, y - 2, z, 8, 7, 42, 14); m.ink(C.tile2, 0).drum(x, y + 40, z, 8, 0, 9, 14, false); }
    { const { x, z, y } = L.ISLE; for (let i = 0; i < 7; i++) { const a = (i / 7) * P * 2; m.ink(0x8f918a, 14).box(x + Math.cos(a) * 14, y + 3, z + Math.sin(a) * 11, 1.2, 4.4, 0.8, -a); } m.box(x, y + 5, z, 1.4, 6, 1.4); }
    // the falls: two drops of white water
    m.ink(0xf2f8f8, 0, 0.12); for (let i = 0; i < 9; i++) { const o = (i - 4) * 2.7; m.box(-566 + Math.abs(o) * 0.3, 126, -76 + o, 1.2, 40 - Math.abs(o), 1.35); m.box(-484 + Math.abs(o) * 0.3, 42, -72 + o, 1.4, 42 - Math.abs(o), 1.5); }
  });
  watch(g, D, 'coast');
  return { counts, houses: Object.fromEntries(D.map((d) => [d.id, d.houses.length])), tris: Object.fromEntries(D.map((d) => [d.id, d.tris])) };
}
