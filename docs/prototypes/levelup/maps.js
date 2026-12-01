// The three map scales (concept artist, 1 Dec 2026; backlog L, "The interface's missing pieces"; OG-136's panel 2, "Compass,
// navigation & maps": "a painted world view, a regional map on paper with roads and marks, and a local plan of a town or dungeon
// with icons"). The game has one map that zooms (83-world-generator.js: mapPixel's parchment relief, dashed roads, drawIcon's glyphs,
// #220 A's numbered seals) and, under its *Local* button, the minimap's radar drawn large (drawLocalMap, 130 m round you). This kit
// draws one island three ways at the three scales OG-136 names:
//   a  as built: the game's own drawing rules (mapPixel's colour ramp and hill shade, the dashed roads, the province wash; the
//      radar's 9 m squares, BLD's coloured roofs, the yellow arrow), on this kit's island
//   b  three scales on paper: World an atlas in washes with echoed coasts, Region ink on paper (hachures, woods, double-lined roads,
//      the places' marks in red ink), Local a plan (every footprint inked, the trades in their colour with a token, doors, gardens)
//   c  OG-136 as drawn: b, with the World view painted: the island in the new look's light, seen from the south, rendered once when
//      the page opens, the names on paper ribbons over it
// The island is this kit's own (a seeded heightfield 12 km across, 50 m a sample, a range in the north, one river), with the
// Gatelands' names; one province (a game cell, 2,400 m) round Dunmore; Dunmore laid as a village of the game's size (a street,
// a green, two lanes, 52 buildings at their true size in metres). Everything is in metres, north up.
// For the builder: Region and Local read what the game already holds (worldH, ROADS, RIVERS, SETTLE's `sol` and `houses` with
// their doors, the sites, questMarkers), so b's two are two functions beside drawLocalMap: `drawRegionPaper(ctx, cell)` and
// `drawLocalPlan(ctx, site)`; the World view in c is one render of the far terrain (89-world-land.js's material) into a
// 2:1 target when the map first opens, cached until the season changes.
import * as THREE from 'three';
import { fbm, n2, sstep, mix, STATS, puffTex } from './common.js';
// the game's way on 0.170 (05-compat.js): no colour management, colours used as written
THREE.ColorManagement.enabled = false;

// ── the island ──
export const S = 12000, N = 241, D = S / (N - 1);
function hRaw(x, z) {
  const u = x / S, v = z / S;
  const wx = fbm(u * 2.2 + 11, v * 2.2 + 3, 4), wz = fbm(u * 2.2 + 5, v * 2.2 + 17, 4);
  const r = Math.hypot((u - .5 + wx * .14) / .44, (v - .52 + wz * .14) / .40);
  const coast = .96 - r + fbm(u * 6 + 2, v * 6 + 8, 4) * .22;
  // the range: an arc across the north, a ridge line down its middle with spurs, crags where the ridge noise peaks
  const band = Math.exp(-(((v - .3 - .05 * Math.sin(u * 9 + 1)) / .085) ** 2)) * sstep(.14, .3, u) * sstep(.88, .7, u);
  const rid = Math.max(0, 1 - Math.abs(fbm(u * 5.5 + 31, v * 5.5 + 9, 4)) * 3.2);
  const hill = fbm(u * 5 + 1, v * 5 + 1, 5);
  let e = coast * 70 + hill * 42 + band * sstep(0, .25, coast) * (55 + rid * rid * 190);
  return e < 0 ? Math.max(-70, e * 2.6) : e;
}
export function makeIsland() {
  const t0 = performance.now();
  const G = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) G[j * N + i] = hRaw(i * D, j * D);
  const g = (i, j) => G[Math.max(0, Math.min(N - 1, j)) * N + Math.max(0, Math.min(N - 1, i))];
  // bilinear height in metres anywhere; finer detail added below the grid for the region and the local plan
  const hAt = (x, z, fine = 0) => { const fi = x / D, fj = z / D, i = Math.floor(fi), j = Math.floor(fj), a = fi - i, b = fj - j;
    let h = mix(mix(g(i, j), g(i + 1, j), a), mix(g(i, j + 1), g(i + 1, j + 1), a), b);
    if (fine && h > 0) h += fbm(x / 420 + 3, z / 420 + 5, 3) * 9 * sstep(0, 12, h);
    return h; };
  const forest = (x, z) => { const h = hAt(x, z); if (h < 4 || h > 115) return 0; return sstep(.04, .16, fbm(x / 1500 + 40, z / 1500 + 40, 4)) * (1 - sstep(80, 115, h)); };
  // the river: a priority flood from the sea gives every cell a way down (no pits); from the range's highest point near its middle,
  // follow it to the sea
  const recv = new Int32Array(N * N).fill(-1), done = new Uint8Array(N * N), heap = [];
  const hpush = (f, k) => { heap.push([f, k]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const hpop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  for (let k = 0; k < N * N; k++) if (G[k] < 0) { done[k] = 1; hpush(G[k], k); }
  while (heap.length) { const [fh, k] = hpop(); const i = k % N, j = (k / N) | 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= N || nj >= N) continue; const nk = nj * N + ni; if (done[nk]) continue; done[nk] = 1; recv[nk] = k; hpush(Math.max(G[nk], fh + .01), nk); } }
  let src = [0, 0, -1e9]; for (let j = 50; j < 95; j++) for (let i = 108; i < 132; i++) if (g(i, j) > src[2]) src = [i, j, g(i, j)];
  const river = []; for (let k = src[1] * N + src[0], n = 0; k >= 0 && n < 4000; k = recv[k], n++) { river.push([(k % N) * D, ((k / N) | 0) * D]); if (G[k] < -2) break; }
  const riverS = chaikin(chaikin(river));
  // Dunmore: the first reach of the river in the lowland (18–34 m), the village set 70 m off it on the higher bank
  // first reach of the river in the lowland (14–34 m) where a village laid along it, 70–120 m up its higher bank, keeps every roof and
  // garden 25 m clear of the water
  const dRiv = (x, z) => { let best = 1e9; for (let i = 0; i < riverS.length - 1; i++) { const a = riverS[i], b = riverS[i + 1]; if (Math.abs(a[0] - x) > 500 || Math.abs(a[1] - z) > 500) continue; const vx = b[0] - a[0], vz = b[1] - a[1], l2 = vx * vx + vz * vz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / l2)); best = Math.min(best, Math.hypot(a[0] + vx * t - x, a[1] + vz * t - z)); } return best; };
  let town = null, tries = 0;
  for (let i = 8; i < riverS.length - 8 && !town; i += 2) { const p = riverS[i], h = hAt(p[0], p[1]); if (h > 34 || h < 14) continue;
    const q0 = riverS[i - 8], q1 = riverS[i + 8]; let tx = q1[0] - q0[0], tz = q1[1] - q0[1]; const tl = Math.hypot(tx, tz); tx /= tl; tz /= tl;
    let nx = -tz, nz = tx; if (hAt(p[0] + nx * 200, p[1] + nz * 200) < hAt(p[0] - nx * 200, p[1] - nz * 200)) { nx = -nx; nz = -nz; } if (tx < 0) { tx = -tx; tz = -tz; }
    for (const off of [70, 90, 110, 130]) { tries++; const T = makeTown({ x: p[0] + nx * off, z: p[1] + nz * off, tx, tz, nx, nz });
      const pts = [...T.bld.flatMap(b => T.corners(b)), ...T.plots.flatMap(q => T.corners(q)), T.at(-200, 0), T.at(200, 0)];
      if (pts.every(([x, z]) => dRiv(x, z) > 25 && hAt(x, z) > 3)) { town = T; break; } } }
  if (!town) throw new Error('no reach of the river holds Dunmore');
  // the other places, each moved to the nearest dry, gentle ground to where it is wanted
  const fit = (u, v, lo = 3, hi = 60) => { let best = null, bd = 1e18; const ti = u * (N - 1), tj = v * (N - 1);
    for (let j = 2; j < N - 2; j++) for (let i = 2; i < N - 2; i++) { const h = g(i, j); if (h < lo || h > hi) continue; const sl = Math.abs(g(i + 1, j) - g(i - 1, j)) + Math.abs(g(i, j + 1) - g(i, j - 1)); if (sl > 9) continue; const d = (i - ti) ** 2 + (j - tj) ** 2; if (d < bd) { bd = d; best = [i * D, j * D]; } }
    return best; };
  const site = (name, kind, u, v, o = {}) => { const p = o.at || fit(u, v, o.lo, o.hi); return { name, kind, x: p[0], z: p[1], sub: o.sub || '', known: o.known !== false, major: !!o.major }; };
  const towns = [
    { name: 'Dunmore', kind: 'town', x: town.O.x, z: town.O.z, sub: 'A market town on the Abhainn', known: true, major: true },
    site('Portclare', 'port', .52, .9, { lo: 2, hi: 14, sub: 'The south’s harbour', major: true }), site('Hearthwick', 'village', .24, .62, { sub: 'Village · weavers' }),
    site('Kilbride', 'town', .74, .56, { sub: 'Town · the Crown’s reeve', major: true }), site('Ardmore', 'village', .3, .36, { lo: 10, hi: 90, sub: 'Village under the fells' }),
    site('Glenmor', 'village', .56, .3, { lo: 20, hi: 110, sub: 'Village in the glen', known: false }), site('Ballyfen', 'village', .72, .78, { lo: 2, hi: 18, sub: 'Fen village', known: false }),
    site('Carrick', 'port', .88, .5, { lo: 2, hi: 16, sub: 'Fishing port', known: false }),
  ];
  const near = (dx, dz, lo, hi) => fit((town.O.x + dx) / S, (town.O.z + dz) / S, lo, hi);
  const places = [
    site('Cnoc Ard', 'gate', 0, 0, { at: near(-560, -620, 30, 140), sub: 'An old gate · steady' }),
    site('The Nine Maidens', 'stones', 0, 0, { at: near(720, -380, 10, 90), sub: 'Standing stones' }),
    site('Dún Ríona', 'fort', 0, 0, { at: near(-820, 540, 8, 80), sub: 'A ruined fort · bandits' }),
    site('The Drover’s Rest', 'inn', 0, 0, { at: near(980, 300, 6, 60), sub: 'A coaching inn' }),
    site('Wolf Hollow', 'lair', 0, 0, { at: near(240, -900, 30, 160), sub: 'A wolves’ den' }),
    site('Teach na nGealt', 'gate', .5, .16, { lo: 60, hi: 260, sub: 'A great gate · failing', known: false }),
  ];
  // roads: a cheapest path over the 50 m grid (slope dearer, water barred, a crossing of the river once), smoothed
  const riverCells = new Set(); riverS.forEach(p => riverCells.add(Math.round(p[0] / D) + ',' + Math.round(p[1] / D)));
  const byName = n => [...towns, ...places].find(s => s.name === n);
  const endOf = (A, B) => { if (A.name !== 'Dunmore') return [A.x, A.z]; const e = town.ends; return Math.hypot(e[0][0] - B.x, e[0][1] - B.z) < Math.hypot(e[1][0] - B.x, e[1][1] - B.z) ? e[0] : e[1]; };
  const pairs = [['Dunmore', 'Portclare', 1], ['Dunmore', 'Hearthwick', 1], ['Dunmore', 'Kilbride', 1], ['Dunmore', 'Glenmor', 0], ['Hearthwick', 'Ardmore', 0], ['Kilbride', 'Carrick', 1],
    ['Kilbride', 'Ballyfen', 0], ['Portclare', 'Ballyfen', 0], ['Ardmore', 'Glenmor', 0], ['Dunmore', 'Cnoc Ard', 2], ['Dunmore', 'Dún Ríona', 2], ['Kilbride', 'The Drover’s Rest', 2]];
  const roads = pairs.map(([a, b, rank]) => { const A = byName(a), B = byName(b), pa = endOf(A, B), pb = endOf(B, A); const pts = astar(g, riverCells, pa, pb); pts[0] = pa; pts[pts.length - 1] = pb; return { a, b, rank, pts: chaikin(chaikin(chaikin(pts))) }; });
  // the province: the game's 2,400 m cell that holds Dunmore
  const prov = { x0: Math.floor(town.O.x / 2400) * 2400, z0: Math.floor(town.O.z / 2400) * 2400, size: 2400, name: 'The Abhainn Vale' };
  // re-centre the region's window on Dunmore (the game's map opens on you)
  const region = { x0: town.O.x - 1200, z0: town.O.z - 1200, size: 2400 };
  const marks = [
    { n: 1, kind: 'go', label: 'The ring at Cnoc Ard', job: 'Elsewhere, the Walk · go there', x: byName('Cnoc Ard').x, z: byName('Cnoc Ard').z },
    { n: 2, kind: 'report', label: 'Report to Brigid, the apothecary', job: 'Firemoss for Brigid · 5/5', x: town.shop('potion').door[0], z: town.shop('potion').door[1] },
    { n: 3, kind: 'way', label: 'The Nine Maidens', job: 'Directions from Seán the drover', x: byName('The Nine Maidens').x, z: byName('The Nine Maidens').z },
    { n: 4, kind: 'go', label: 'Teach na nGealt', job: 'The failing gate · go there', x: byName('Teach na nGealt').x, z: byName('Teach na nGealt').z },
  ];
  const player = { x: town.at(-14, 0)[0], z: town.at(-14, 0)[1], yaw: Math.atan2(town.T.x, -town.T.z) };
  STATS.island = { ms: Math.round(performance.now() - t0), grid: N + '×' + N, cell: D + ' m', riverPts: riverS.length, roads: roads.length, buildings: town.bld.length };
  return { G, g, hAt, forest, river: riverS, town, towns, places, roads, prov, region, marks, player };
}
function chaikin(p) { if (p.length < 3) return p; const o = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } o.push(p[p.length - 1]); return o; }
function astar(g, riverCells, pa, pb) {
  const si = Math.round(pa[0] / D), sj = Math.round(pa[1] / D), ti = Math.round(pb[0] / D), tj = Math.round(pb[1] / D);
  const cost = new Float32Array(N * N).fill(1e30), from = new Int32Array(N * N).fill(-1), heap = [];
  const push = (k, f) => { heap.push([f, k]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  const s = sj * N + si, t = tj * N + ti; cost[s] = 0; push(s, 0);
  while (heap.length) { const [, k] = pop(); if (k === t) break; const i = k % N, j = (k / N) | 0, h0 = g(i, j);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < 1 || nj < 1 || ni >= N - 1 || nj >= N - 1) continue; const h1 = g(ni, nj); if (h1 < 1.5 && !(ni === ti && nj === tj)) continue;
      const len = di && dj ? 1.414 : 1, sl = Math.abs(h1 - h0) / (D * len); let c = cost[k] + len * (Math.max(.35, 1 + .6 * n2(ni / 5 + 3.3, nj / 5 + 7.1)) + 900 * sl * sl + (h1 > 90 ? 2 : 0)) + (riverCells.has(ni + ',' + nj) ? 25 : 0);
      const nk = nj * N + ni; if (c < cost[nk]) { cost[nk] = c; from[nk] = k; push(nk, c + Math.hypot(ti - ni, tj - nj)); } } }
  const out = []; for (let k = t; k >= 0; k = from[k]) { out.push([(k % N) * D, ((k / N) | 0) * D]); if (k === s) break; } return out.reverse();
}

// ── Dunmore: a street along the river, a green with the church, two lanes; sizes in metres ──
// The kinds and colours are the game's BLD (83-world-generator.js); the names are a Gatelands village's.
export const BLD = {
  home: { col: '#cdc9c0', line: '#55514a', label: 'Home' }, inn: { col: '#e07a2a', line: '#6a3208', label: 'Inn', glyph: 'inn' },
  church: { col: '#9656c8', line: '#3e1e5a', label: 'Church', glyph: 'church' }, weapon: { col: '#5a5a64', line: '#1c1c22', label: 'Smith · armourer', glyph: 'smith' },
  potion: { col: '#56b04c', line: '#1e4a18', label: 'Apothecary', glyph: 'herb' }, misc: { col: '#b88a50', line: '#4a3418', label: 'Goods', glyph: 'goods' },
  barber: { col: '#c0605a', line: '#4a1a16', label: 'Barber · dyer', glyph: 'shears' }, guild_f: { col: '#c8402e', line: '#5a1a12', label: 'Fighters’ Guild', glyph: 'guild' },
  barn: { col: '#d8c8a0', line: '#6a5a3a', label: 'Barn · byre' },
};
// the paper's inks for the same trades (b, c): darkened to read on parchment, as the item card's inks are
export const PINK = { inn: '#a8501c', church: '#5e3486', weapon: '#3c3c44', potion: '#2f6a2a', misc: '#7a5428', barber: '#8a3a34', guild_f: '#8a2412', home: '#5a4128', barn: '#6a5a3a' };
function makeTown(o) {
  const O = { x: o.x, z: o.z }, T = { x: o.tx, z: o.tz }, Nn = { x: o.nx, z: o.nz };
  const at = (t, n) => [O.x + T.x * t + Nn.x * n, O.z + T.z * t + Nn.z * n];
  let sd = 7; const r = () => ((sd = (sd * 16807) % 2147483647) - 1) / 2147483646;
  const bld = [], plots = [];
  const add = (t, n, w, d, type, name, door) => { bld.push({ t, n, w, d, type, name: name || '', door: at(...door), doorTN: door }); };
  // the green: an oval 44 × 34 m north of the street; the church at its head
  const green = { t: 2, n: 24, rt: 22, rn: 17 };
  add(2, 52, 22, 11, 'church', 'St. Ciarán’s', [2, 46.5]);
  // the street's north side: lots of 10–15 m, set back 2 m from its 7 m width
  const lanes = [-48, 64], laneW = 5, sw = 3.5;
  const named = { '-34': ['inn', 'The Harp and Hound', 17, 10], '38': ['potion', 'Brigid’s Apothecary', 10, 8], '-74': ['misc', 'Róisín’s Goods', 11, 8], '-100': ['barber', 'The Dyer’s', 9, 7] };
  const south = { '30': ['weapon', 'Dunmore Forge', 13, 9] };
  const side = (sgn, t0, t1, skip, names) => { let t = t0; while (t < t1) { const f = 10 + r() * 5; const mid = t + f / 2;
      if (skip.some(([a, b]) => mid > a && mid < b)) { t += 4; continue; }
      const key = Object.keys(names).find(k => Math.abs(+k - mid) < f / 2 + 1); const nm = key ? names[key] : null; if (key) delete names[key];
      const w = nm ? nm[2] : f - 1.5 - r() * 1.5, d = nm ? nm[3] : 6 + r() * 3, n0 = sw + 2;
      add(mid, sgn * (n0 + d / 2), w, d, nm ? nm[0] : 'home', nm ? nm[1] : '', [mid, sgn * n0]);
      plots.push({ t: mid, n: sgn * (n0 + d + 7), w: w, d: 14 }); t += Math.max(f, w + 1.5); } };
  side(1, -132, 132, [[green.t - green.rt - 3, green.t + green.rt + 3], ...lanes.map(l => [l - laneW / 2 - 1, l + laneW / 2 + 1])], named);
  side(-1, -110, 110, [[-6, 6]], south);
  // the lanes, north from the street, cottages on both sides
  lanes.forEach((L, li) => { let n = 14; while (n < (li ? 96 : 118)) { const f = 10 + r() * 4; for (const sg of [-1, 1]) { if (r() < .18) continue; const d = 6 + r() * 2.5, w = f - 2 - r();
        const guild = li === 1 && n > 76 && sg === 1 && !bld.some(b => b.type === 'guild_f');
        if (guild) { add(L + sg * (laneW / 2 + 2 + 7), n + 6, 14, 18, 'guild_f', 'The Fighters’ Hall', [L + sg * (laneW / 2 + 2), n + 6]); n += 10; continue; }
        add(L + sg * (laneW / 2 + 2 + d / 2), n + f / 2, d, w, 'home', '', [L + sg * (laneW / 2 + 2), n + f / 2]);
        plots.push({ t: L + sg * (laneW / 2 + 2 + d + 8), n: n + f / 2, w: 13, d: w }); } n += f; } });
  // a barn and a byre at the west end, the well on the green, the market cross at the street
  add(-150, 16, 16, 9, 'barn', '', [-150, 11.5]); add(150, -14, 12, 7, 'barn', '', [150, -10.5]);
  const streets = [{ a: [-200, 0], b: [200, 0], w: 7 }, ...lanes.map((L, i) => ({ a: [L, 3], b: [L, i ? 104 : 126], w: laneW })), { a: [-12, 3], b: [16, 3], w: 4 }];
  const ends = [at(-200, 0), at(200, 0)];
  const shop = type => { const b = bld.find(x => x.type === type); return b; };
  // a box's four corners in the world
  const corners = (b) => { const ht = b.w / 2, hn = b.d / 2; return [[-ht, -hn], [ht, -hn], [ht, hn], [-ht, hn]].map(([a, c]) => at(b.t + a, b.n + c)); };
  return { O, T, N: Nn, at, bld, plots, green, streets, ends, shop, corners, well: at(2, 22), cross: at(-8, 6) };
}

// ── shared drawing ──
const PAPER = '#e7d4a6', INK = '#2e1c0c', INK2 = '#5a4128', RUB = '#7a1f10', WATERINK = '#3e6a88';
export const view = (x0, z0, size, w, h, pad = 0) => { const s = Math.min(w, h) / size * (1 - pad), ox = (w - size * s) / 2, oy = (h - size * s) / 2; return { s, f: (x, z) => [ox + (x - x0) * s, oy + (z - z0) * s] }; };
const path = (ctx, f, pts) => { ctx.beginPath(); pts.forEach((p, i) => { const [x, y] = f(p[0], p[1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); };
function paper(ctx, w, h, tone = 1) {
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, w, h);
  const im = ctx.getImageData(0, 0, w, h), d = im.data;
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const k = (y * w + x) * 4, m = fbm(x / 160, y / 160, 4) * 26 * tone + n2(x / 3.1, y / 2.7) * 7; d[k] += m; d[k + 1] += m * .95; d[k + 2] += m * .8; }
  ctx.putImageData(im, 0, 0);
}
// #220 A's numbered wax seals: red go there, gilt with a tick report back, blue directions; beyond the view on the edge with an arrow
const SEAL = { go: ['#a8281c', '#5a0c06'], report: ['#c8962a', '#5a3a08'], way: ['#2c5aa6', '#10264e'] };
function seal(ctx, x, y, m, k, edge) {
  const [c, cd] = SEAL[m.kind]; ctx.save(); ctx.translate(x, y);
  if (edge) { ctx.save(); ctx.rotate(edge.a); ctx.fillStyle = cd; ctx.beginPath(); ctx.moveTo(19 * k, 0); ctx.lineTo(9 * k, -7 * k); ctx.lineTo(9 * k, 7 * k); ctx.fill(); ctx.restore(); }
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 3 * k; ctx.shadowOffsetY = 1.5 * k;
  ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, rr = (i % 2 ? 10.5 : 11.6) * k; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.strokeStyle = cd; ctx.lineWidth = 1.2 * k; ctx.beginPath(); ctx.arc(0, 0, 7.6 * k, 0, 7); ctx.stroke();
  ctx.fillStyle = '#fbeed0'; ctx.font = `600 ${11 * k}px 'EB Garamond',Georgia,serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(m.kind === 'report' ? '✓' : m.n, 0, .5 * k);
  if (edge) { ctx.fillStyle = INK; ctx.font = `italic ${11 * k}px 'IM Fell English',Georgia,serif`; ctx.strokeStyle = 'rgba(240,226,190,.9)'; ctx.lineWidth = 3 * k; const tx = -Math.cos(edge.a) * 0, ty = 22 * k; ctx.strokeText(edge.d, tx, ty); ctx.fillText(edge.d, tx, ty); }
  ctx.restore();
}
function seals(ctx, I, f, w, h, k) {
  for (const m of I.marks) { let [x, y] = f(m.x, m.z); const pad = 26 * k; let edge = null;
    if (x < pad || y < pad || x > w - pad || y > h - pad) { const cx = w / 2, cy = h / 2, a = Math.atan2(y - cy, x - cx), sx = (w / 2 - pad) / Math.abs(Math.cos(a) || 1e-6), sy = (h / 2 - pad) / Math.abs(Math.sin(a) || 1e-6), t = Math.min(sx, sy);
      const dm = Math.hypot(m.x - I.player.x, m.z - I.player.z); edge = { a, d: dm > 1000 ? (dm / 1000).toFixed(1) + ' km' : Math.round(dm / 10) * 10 + ' m' }; x = cx + Math.cos(a) * t; y = cy + Math.sin(a) * t; }
    seal(ctx, x, y, m, k, edge); }
}
function arrow(ctx, x, y, yaw, k, col = '#c8322a', line = '#2a0c08') { ctx.save(); ctx.translate(x, y); ctx.rotate(yaw); ctx.beginPath(); ctx.moveTo(0, -10 * k); ctx.lineTo(7 * k, 8 * k); ctx.lineTo(0, 3.5 * k); ctx.lineTo(-7 * k, 8 * k); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 1.5 * k; ctx.stroke(); ctx.restore(); }
function label(ctx, txt, x, y, font, col, halo, k, align = 'center') { ctx.font = font; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; if (halo) { ctx.strokeStyle = halo; ctx.lineWidth = 3.2 * k; ctx.lineJoin = 'round'; ctx.strokeText(txt, x, y); } ctx.fillStyle = col; ctx.fillText(txt, x, y); }
// labels that keep off each other: each tries right, left, above, below its mark and is left off if none is clear
function placer(ctx, k) { const R = []; const hit = (a) => R.some(b => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);
  return { block(x0, y0, x1, y1) { R.push([x0, y0, x1, y1]); },
    put(txt, x, y, font, col, halo, gap = 8) { ctx.font = font; const tw = ctx.measureText(txt).width, th = parseFloat(font.match(/([\d.]+)px/)[1]);
      for (const [ax, ay, al] of [[x + gap * k, y + th * .35, 'left'], [x - gap * k, y + th * .35, 'right'], [x, y - gap * k - th * .15, 'center'], [x, y + gap * k + th * .85, 'center']]) {
        const x0 = al === 'left' ? ax : al === 'right' ? ax - tw : ax - tw / 2, r = [x0 - 3, ay - th * .9, x0 + tw + 3, ay + th * .4]; if (hit(r)) continue; R.push(r); label(ctx, txt, ax, ay, font, col, halo, k, al); return true; }
      return false; } }; }
function spaced(t, n = 1) { return t.toUpperCase().split('').join(n ? ' ' : ''); }
function scaleBar(ctx, x, y, s, metres, steps, k, unit, person) {
  ctx.save(); ctx.translate(x, y); const L = metres * s, st = L / steps; ctx.strokeStyle = INK; ctx.lineWidth = 1 * k;
  for (let i = 0; i < steps; i++) { ctx.fillStyle = i % 2 ? PAPER : INK; ctx.fillRect(i * st, 0, st, 5 * k); } ctx.strokeRect(0, 0, L, 5 * k);
  ctx.fillStyle = INK; ctx.font = `${10.5 * k}px 'EB Garamond',Georgia,serif`; ctx.textAlign = 'center';
  ctx.fillText('0', 0, 17 * k); ctx.fillText(unit(metres / 2), L / 2, 17 * k); ctx.fillText(unit(metres), L, 17 * k);
  if (person) { const ph = 1.8 * s, dh = 2.1 * s, px0 = L + 22 * k; ctx.strokeStyle = INK; ctx.lineWidth = 1 * k; ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(px0, 5 * k - ph + ph * .09, ph * .09, 0, 7); ctx.fill(); ctx.fillRect(px0 - ph * .11, 5 * k - ph * .8, ph * .22, ph * .45); ctx.fillRect(px0 - ph * .08, 5 * k - ph * .38, ph * .16, ph * .38);
    ctx.strokeRect(px0 + 6 * k, 5 * k - dh, 1.0 * s, dh); ctx.font = `italic ${11 * k}px 'IM Fell English',Georgia,serif`; ctx.textAlign = 'left'; ctx.fillText('a man 1.8 m, a door 2.1 m, to scale', px0 + 14 * k + s, 4 * k); }
  ctx.restore();
}
function rose(ctx, x, y, r, k) { ctx.save(); ctx.translate(x, y); ctx.strokeStyle = INK2; ctx.lineWidth = 1 * k; ctx.beginPath(); ctx.arc(0, 0, r * .62, 0, 7); ctx.stroke();
  for (let i = 0; i < 4; i++) { ctx.save(); ctx.rotate(i * Math.PI / 2); ctx.fillStyle = i ? INK2 : RUB; ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * .16, 0); ctx.lineTo(-r * .16, 0); ctx.closePath(); ctx.fill(); ctx.restore(); }
  ctx.font = `${r * .5}px 'IM Fell English SC',Georgia,serif`; ctx.fillStyle = RUB; ctx.textAlign = 'center'; ctx.fillText('N', 0, -r - 4 * k); ctx.restore(); }

// the game's drawIcon, roughly (83-world-generator.js): small dark glyphs on a pale disc
function glyphA(ctx, kind, x, y, k) { ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#2a1c10'; ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 1.2 * k; const s = 5.5 * k;
  if (kind === 'town' || kind === 'village' || kind === 'port') { ctx.beginPath(); ctx.moveTo(-s, s * .8); ctx.lineTo(-s, -s * .1); ctx.lineTo(0, -s); ctx.lineTo(s, -s * .1); ctx.lineTo(s, s * .8); ctx.closePath(); ctx.fill(); }
  else if (kind === 'gate') { ctx.beginPath(); ctx.arc(0, 0, s, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, s * .45, 0, 7); ctx.stroke(); }
  else if (kind === 'stones') { for (let i = -1; i <= 1; i++) ctx.fillRect(i * s * .7 - s * .18, -s * .7, s * .36, s * 1.3); }
  else if (kind === 'fort') { ctx.fillRect(-s, -s * .4, s * 2, s * 1.2); for (let i = -1; i <= 1; i++) ctx.fillRect(i * s * .8 - s * .2, -s, s * .4, s * .6); }
  else if (kind === 'inn') { ctx.beginPath(); ctx.moveTo(-s * .7, -s); ctx.lineTo(s * .7, -s); ctx.lineTo(s * .5, s); ctx.lineTo(-s * .5, s); ctx.closePath(); ctx.fill(); }
  else { ctx.beginPath(); ctx.arc(0, 0, s * .8, Math.PI, 0); ctx.lineTo(s * .8, s * .6); ctx.lineTo(-s * .8, s * .6); ctx.closePath(); ctx.fill(); }
  ctx.restore(); }

// ── A: as built ──
const _c = new THREE.Color(), PARCH = new THREE.Color(0xd8c8a2), LOWC = new THREE.Color(0xcdb98c), HILL = new THREE.Color(0xb59d76), MTN = new THREE.Color(0x8d7c68), SNOWC = new THREE.Color(0xe9e4da), WATERC = new THREE.Color(0x7d9cb0), DEEPC = new THREE.Color(0x5b7d94), FORESTC = new THREE.Color(0x7c8a58);
function reliefA(ctx, I, x0, z0, size, w, h, fine) {
  const V = view(x0, z0, size, w, h), im = ctx.createImageData(w, h), d = im.data, step = size / (Math.min(w, h)), sh = fine ? .045 : .02;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const wx = x0 + (x - (w - size * V.s) / 2) / V.s, wz = z0 + (y - (h - size * V.s) / 2) / V.s, hh = I.hAt(wx, wz, fine);
    if (hh < 0) { _c.copy(WATERC).lerp(DEEPC, sstep(0, -7, hh)); if (hh > -1.2) _c.lerp(PARCH, .35); }
    else { const hx = I.hAt(wx + step * 2, wz, fine) - I.hAt(wx - step * 2, wz, fine), hz = I.hAt(wx, wz + step * 2, fine) - I.hAt(wx, wz - step * 2, fine), shade = Math.max(.72, Math.min(1.22, 1 + (-hx - hz) * sh * (fine ? 1 : 2)));
      _c.copy(PARCH).lerp(LOWC, sstep(1, 8, hh)).lerp(HILL, sstep(8, 30, hh)).lerp(MTN, sstep(30, 70, hh)).lerp(SNOWC, sstep(70, 130, hh)); const fo = I.forest(wx, wz); if (fo > 0) _c.lerp(FORESTC, Math.min(.62, fo * .55));
      _c.multiplyScalar(shade * (1 + (n2(wx / 9, wz / 9) - .0) * .05)); }
    const k = (y * w + x) * 4; d[k] = Math.min(255, _c.r * 255); d[k + 1] = Math.min(255, _c.g * 255); d[k + 2] = Math.min(255, _c.b * 255); d[k + 3] = 255; }
  ctx.putImageData(im, 0, 0); return V;
}
export function drawWorldA(ctx, I, w, h, k) {
  ctx.fillStyle = '#2b241a'; ctx.fillRect(0, 0, w, h); const V = reliefA(ctx, I, 300, 300, S - 600, w, h, false), f = V.f, cell = 2400 * V.s;
  // undiscovered provinces under a sepia wash
  for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const known = Math.abs(i * 2400 - I.prov.x0) < 1 && Math.abs(j * 2400 - I.prov.z0) < 1 || (Math.abs(i * 2400 - I.prov.x0) <= 2400 && Math.abs(j * 2400 - I.prov.z0) <= 2400 && (i + j) % 2 === 0); if (known) continue; const [sx, sy] = f(i * 2400, j * 2400); ctx.fillStyle = 'rgba(60,40,20,.22)'; ctx.fillRect(sx, sy, cell + .6, cell + .6); }
  label(ctx, 'The Gatelands', ...f(S * .5, S * .47), `italic 700 ${Math.max(16, Math.min(30, cell * .28))}px Georgia, serif`, 'rgba(60,40,20,.55)', null, k);
  for (const t of I.towns) if (t.known && t.major) { const [x, y] = f(t.x, t.z); glyphA(ctx, t.kind, x, y, k * .9); label(ctx, t.name, x, y + 16 * k, `${11 * k}px Georgia, serif`, '#2a1c10', 'rgba(240,228,200,.8)', k); }
  const [px, py] = f(I.player.x, I.player.z); arrow(ctx, px, py, I.player.yaw, k * .9); seals(ctx, I, f, w, h, k * .9);
  return { mPerPx: +(1 / V.s).toFixed(1) };
}
export function drawRegionA(ctx, I, w, h, k) {
  ctx.fillStyle = '#2b241a'; ctx.fillRect(0, 0, w, h); const R = I.region, V = reliefA(ctx, I, R.x0, R.z0, R.size, w, h, true), f = V.f;
  // province border, dashed; roads dashed brown; region names in italic
  ctx.strokeStyle = 'rgba(40,28,14,.25)'; ctx.lineWidth = 1 * k; ctx.setLineDash([6 * k, 4 * k]); const [bx, by] = f(I.prov.x0, I.prov.z0); ctx.strokeRect(bx, by, 2400 * V.s, 2400 * V.s);
  ctx.strokeStyle = 'rgba(88,58,30,.85)'; ctx.lineWidth = 2 * k; ctx.setLineDash([5 * k, 3 * k]); for (const r of I.roads) { path(ctx, f, r.pts); ctx.stroke(); } ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(70,100,125,.9)'; ctx.lineWidth = 2 * k; path(ctx, f, I.river); ctx.stroke();
  label(ctx, 'The Abhainn Vale', ...f(R.x0 + 1200, R.z0 + 300), `italic 600 ${16 * k}px Georgia, serif`, 'rgba(70,50,30,.7)', null, k);
  for (const p of [...I.towns, ...I.places]) { if (!p.known) continue; const [x, y] = f(p.x, p.z); if (x < 0 || y < 0 || x > w || y > h) continue; glyphA(ctx, p.kind, x, y, k * 1.2); label(ctx, p.name, x, y + 19 * k, `${12 * k}px Georgia, serif`, '#2a1c10', 'rgba(240,228,200,.8)', k); }
  const [px, py] = f(I.player.x, I.player.z); arrow(ctx, px, py, I.player.yaw, k); seals(ctx, I, f, w, h, k);
  return { mPerPx: +(1 / V.s).toFixed(2) };
}
export function drawLocalA(ctx, I, w, h, k) {
  // the game: MAP.mode 'local' draws drawLocalMap(ctx, size, 130, true) as a square in the middle of the panel
  ctx.fillStyle = '#2b241a'; ctx.fillRect(0, 0, w, h); const size = Math.min(w, h), ox = (w - size) / 2, oy = (h - size) / 2, rad = 130, s = size / (rad * 2), P = I.player;
  ctx.save(); ctx.translate(ox, oy); ctx.fillStyle = '#1c1a14'; ctx.fillRect(0, 0, size, size); const toS = (x, z) => [size / 2 + (x - P.x) * s, size / 2 + (z - P.z) * s];
  const cell = Math.max(4, rad / 14);
  for (let z = P.z - rad; z < P.z + rad; z += cell) for (let x = P.x - rad; x < P.x + rad; x += cell) { const hh = I.hAt(x + cell / 2, z + cell / 2, 1); let col;
    if (hh < 0 || nearRiver(I, x + cell / 2, z + cell / 2) < 6) col = '#3a5a78'; else { const fo = I.forest(x, z); _c.set(fo > .3 ? 0x4a6a34 : 0x6a8a44); const kk = .85 + n2(x / 20, z / 20) * .2; col = `rgb(${_c.r * 255 * kk | 0},${_c.g * 255 * kk | 0},${_c.b * 255 * kk | 0})`; }
    const [sx, sz] = toS(x, z); ctx.fillStyle = col; ctx.fillRect(sx, sz, cell * s + 1, cell * s + 1); }
  ctx.strokeStyle = '#b8a070'; ctx.lineCap = 'round'; for (const st of I.town.streets) { ctx.lineWidth = Math.max(1.5, 3 * s) * (st.w / 7); path(ctx, toS, [I.town.at(...st.a), I.town.at(...st.b)]); ctx.stroke(); }
  ctx.lineWidth = Math.max(1.5, 3 * s); for (const r of I.roads) { path(ctx, toS, r.pts); ctx.stroke(); }
  for (const b of I.town.bld) { const B = BLD[b.type] || BLD.home; const c = I.town.corners(b); ctx.fillStyle = B.col; ctx.strokeStyle = B.line; ctx.lineWidth = 1; path(ctx, toS, c); ctx.closePath(); ctx.fill(); ctx.stroke();
    const [dx, dz] = toS(...b.door); ctx.fillStyle = '#1a1610'; ctx.strokeStyle = b.type === 'home' ? '#8a857a' : '#f0e4c0'; ctx.beginPath(); ctx.arc(dx, dz, Math.max(1.5, 1.2 * s), 0, 7); ctx.fill(); ctx.stroke(); }
  // people as dots, the lord in gold; a foe in red at the edge of the wood
  let sd = 3; const r = () => ((sd = (sd * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 14; i++) { const st = I.town.streets[i % 3]; const t = mix(st.a[0], st.b[0], r()), n = mix(st.a[1], st.b[1], r()) + (r() - .5) * 3; const [sx, sz] = toS(...I.town.at(t, n)); ctx.fillStyle = '#e8e0c8'; ctx.beginPath(); ctx.arc(sx, sz, 2.2 * k, 0, 7); ctx.fill(); }
  const [fx, fz] = toS(...I.town.at(-150, 90)); ctx.fillStyle = '#ff4040'; ctx.beginPath(); ctx.arc(fx, fz, 2.6 * k, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(size / 2, size / 2); ctx.rotate(P.yaw); ctx.fillStyle = '#ffe060'; ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -7 * k); ctx.lineTo(5 * k, 6 * k); ctx.lineTo(0, 3 * k); ctx.lineTo(-5 * k, 6 * k); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.fillStyle = 'rgba(240,228,200,.8)'; ctx.font = `bold ${10 * k}px Georgia`; ctx.textAlign = 'center'; ctx.fillText('N', size / 2, 10 * k);
  ctx.restore(); return { mPerPx: +(1 / s).toFixed(3), box: Math.round(size) };
}
function nearRiver(I, x, z) { let best = 1e9; const R = I.river; for (let i = 0; i < R.length - 1; i += 1) { const a = R[i], b = R[i + 1]; if (Math.abs(a[0] - x) > 400 || Math.abs(a[1] - z) > 400) continue; const vx = b[0] - a[0], vz = b[1] - a[1], l2 = vx * vx + vz * vz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / l2)); best = Math.min(best, Math.hypot(a[0] + vx * t - x, a[1] + vz * t - z)); } return best; }
const riverW = (I, i) => 6 + 14 * (i / I.river.length);

// ── B: three scales on paper ──
const WASH = { sea: [176, 192, 182], shoal: [200, 206, 186], low: [203, 200, 150], hill: [206, 182, 128], high: [176, 160, 140], snow: [236, 230, 214], wood: [150, 160, 104] };
function washes(ctx, I, x0, z0, size, w, h, o) {
  const V = view(x0, z0, size, w, h), im = ctx.getImageData(0, 0, w, h), d = im.data, ox = (w - size * V.s) / 2, oy = (h - size * V.s) / 2, step = 1 / V.s;
  const tint = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const wx = x0 + (x - ox) / V.s, wz = z0 + (y - oy) / V.s, hh = I.hAt(wx, wz, o.fine); let c, a;
    if (hh < 0) { c = tint(WASH.shoal, WASH.sea, sstep(-2, -20, hh)); a = .55; }
    else { c = tint(WASH.low, WASH.hill, sstep(15, 55, hh)); c = tint(c, WASH.high, sstep(70, 140, hh)); c = tint(c, WASH.snow, sstep(170, 230, hh)); if (o.wood) { const fo = I.forest(wx, wz); if (fo > 0) c = tint(c, WASH.wood, Math.min(.75, fo)); }
      a = o.landA ?? .5; if (o.shade) { const sx = I.hAt(wx + step * 2, wz, o.fine) - I.hAt(wx - step * 2, wz, o.fine), sz = I.hAt(wx, wz + step * 2, o.fine) - I.hAt(wx, wz - step * 2, o.fine); const sh = Math.max(-.3, Math.min(.3, (-sx - sz) * o.shade)); c = c.map(v => v * (1 + sh)); } }
    // watercolour: the wash pools a little darker at its own edges, and the paper shows through unevenly
    a *= .82 + fbm(wx / 900 + 7, wz / 900 + 3, 3) * .5;
    const k = (y * w + x) * 4; d[k] = mix(d[k], c[0] * d[k] / 236, a); d[k + 1] = mix(d[k + 1], c[1] * d[k + 1] / 212, a); d[k + 2] = mix(d[k + 2], c[2] * d[k + 2] / 166, a); }
  ctx.putImageData(im, 0, 0); return V;
}
// a coast in ink with echo lines out to sea, traced as marching squares on the height at 0
function contour(I, x0, z0, size, res, level, fine) {
  const n = Math.round(size / res), H = new Float32Array((n + 1) * (n + 1)); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) H[j * (n + 1) + i] = I.hAt(x0 + i * res, z0 + j * res, fine) - level;
  const segs = []; const P = (i, j, a, b, ha, hb) => { const t = ha / (ha - hb); return [x0 + (i + a[0] + (b[0] - a[0]) * t) * res, z0 + (j + a[1] + (b[1] - a[1]) * t) * res]; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const c = [[0, 0], [1, 0], [1, 1], [0, 1]], v = c.map(([a, b]) => H[(j + b) * (n + 1) + i + a]), pts = [];
    for (let e = 0; e < 4; e++) { const a = v[e], b = v[(e + 1) % 4]; if ((a < 0) !== (b < 0)) pts.push(P(i, j, c[e], c[(e + 1) % 4], a, b)); }
    if (pts.length >= 2) segs.push([pts[0], pts[1]]); if (pts.length === 4) segs.push([pts[2], pts[3]]); }
  return segs;
}
function strokeSegs(ctx, f, segs) { ctx.beginPath(); for (const [a, b] of segs) { const [x1, y1] = f(...a), [x2, y2] = f(...b); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); } ctx.stroke(); }
function treeMark(ctx, x, y, r, k) { ctx.beginPath(); ctx.arc(x, y - r * .3, r, Math.PI * .85, Math.PI * 2.15); ctx.lineTo(x, y + r * .9); ctx.stroke(); }
function hillMark(ctx, x, y, r, k) { ctx.beginPath(); ctx.moveTo(x - r * 1.3, y + r * .5); ctx.quadraticCurveTo(x - r * .3, y - r * .6, x, y - r); ctx.quadraticCurveTo(x + r * .4, y - r * .5, x + r * 1.3, y + r * .5); ctx.stroke();
  ctx.save(); ctx.lineWidth *= .6; for (let i = 1; i < 5; i++) { const t = i / 5; ctx.beginPath(); ctx.moveTo(x + r * .1 + t * r * .9, y - r + t * r * 1.2); ctx.lineTo(x + r * .1 + t * r * .5, y - r * .2 + t * r * .6); ctx.stroke(); } ctx.restore(); }
// the places' marks in red ink, at a paper map's sizes
function markB(ctx, kind, x, y, k, col = RUB) { ctx.save(); ctx.translate(x, y); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.4 * k; const s = 6 * k;
  if (kind === 'gate') { ctx.beginPath(); ctx.arc(0, 0, s, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, s * .55, 0, 7); ctx.stroke(); ctx.fillRect(-s * .12, -s * 1.5, s * .24, s * .7); }
  else if (kind === 'stones') { for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a) * s * .8, Math.sin(a) * s * .8, 1.3 * k, 0, 7); ctx.fill(); } }
  else if (kind === 'fort') { ctx.strokeRect(-s * .9, -s * .9, s * 1.8, s * 1.8); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) ctx.fillRect(a * s * .9 - 2 * k, b * s * .9 - 2 * k, 4 * k, 4 * k); ctx.save(); ctx.setLineDash([2 * k, 2 * k]); ctx.beginPath(); ctx.moveTo(-s * .9, s * .9); ctx.lineTo(s * .9, -s * .9); ctx.stroke(); ctx.restore(); }
  else if (kind === 'inn') { ctx.fillRect(-s * .7, -s * .5, s * 1.4, s); ctx.beginPath(); ctx.moveTo(-s * .5, -s * .5); ctx.lineTo(-s * .5, -s * 1.4); ctx.lineTo(s * .4, -s * 1.4); ctx.stroke(); }
  else if (kind === 'lair') { ctx.beginPath(); ctx.arc(0, s * .4, s * .9, Math.PI, 0); ctx.stroke(); ctx.beginPath(); ctx.arc(0, s * .4, s * .45, Math.PI, 0); ctx.fill(); }
  else if (kind === 'port') { ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(0, s * .8); ctx.moveTo(-s * .6, s * .3); ctx.quadraticCurveTo(0, s * 1.2, s * .6, s * .3); ctx.moveTo(-s * .4, -s * .5); ctx.lineTo(s * .4, -s * .5); ctx.stroke(); }
  else { ctx.beginPath(); ctx.arc(0, 0, s * .55, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, s * .95, 0, 7); ctx.stroke(); }
  ctx.restore(); }
export function drawWorldB(ctx, I, w, h, k) {
  paper(ctx, w, h); const x0 = 300, z0 = 300, size = S - 600, V = washes(ctx, I, x0, z0, size, w, h, { fine: 0, wood: 1, landA: .6, shade: .006 }), f = V.f;
  // echoed coasts, the sea's hatching
  ctx.lineCap = 'round'; const coast = contour(I, x0, z0, size, 60, 0, 0);
  [[-120, .22], [-240, .14], [-400, .08]].forEach(([o, a]) => { ctx.strokeStyle = `rgba(62,106,136,${a})`; ctx.lineWidth = 1 * k; strokeSegs(ctx, f, contour(I, x0, z0, size, 80, o / 8, 0)); });
  ctx.strokeStyle = INK; ctx.lineWidth = 1.4 * k; strokeSegs(ctx, f, coast);
  // the range in hill-marks, the woods in tree-marks
  ctx.strokeStyle = 'rgba(70,52,34,.85)'; ctx.lineWidth = 1 * k;
  for (let z = 0; z < S; z += 210) for (let x = 0; x < S; x += 240) { const jx = x + n2(x / 77, z / 91) * 140, jz = z + n2(z / 83, x / 71) * 120, hh = I.hAt(jx, jz); const [sx, sy] = f(jx, jz);
    if (hh > 95) hillMark(ctx, sx, sy, (4 + sstep(95, 260, hh) * 5) * k, k);
    else if (I.forest(jx, jz) > .45 && hh > 4) { ctx.strokeStyle = 'rgba(52,72,36,.8)'; treeMark(ctx, sx, sy, 2.4 * k, k); ctx.strokeStyle = 'rgba(70,52,34,.85)'; } }
  ctx.strokeStyle = WATERINK; ctx.lineWidth = 1.4 * k; path(ctx, f, I.river.slice(0, -2)); ctx.stroke();
  ctx.strokeStyle = 'rgba(122,31,16,.7)'; ctx.lineWidth = 1 * k; for (const r of I.roads) if (r.rank < 2) { path(ctx, f, r.pts); ctx.stroke(); }
  // the provinces, dotted; the one you know named
  ctx.strokeStyle = 'rgba(90,65,40,.35)'; ctx.setLineDash([1 * k, 4 * k]); ctx.lineWidth = 1.2 * k; for (let i = 1; i < 5; i++) { path(ctx, f, [[i * 2400, 0], [i * 2400, S]]); ctx.stroke(); path(ctx, f, [[0, i * 2400], [S, i * 2400]]); ctx.stroke(); } ctx.setLineDash([]);
  const L = placer(ctx, k);
  // the title in a cartouche at the top left, the sea named in the open water
  { ctx.save(); const tx = 26 * k, ty = 22 * k, tw = 300 * k, th = 70 * k; ctx.fillStyle = 'rgba(236,220,178,.92)'; ctx.fillRect(tx, ty, tw, th); ctx.strokeStyle = INK; ctx.lineWidth = 1.4 * k; ctx.strokeRect(tx, ty, tw, th); ctx.lineWidth = .7 * k; ctx.strokeRect(tx + 4 * k, ty + 4 * k, tw - 8 * k, th - 8 * k);
    label(ctx, spaced('The Gatelands'), tx + tw / 2, ty + 34 * k, `${21 * k}px 'IM Fell English SC',Georgia,serif`, INK, null, k); label(ctx, 'the home island, as you have walked it', tx + tw / 2, ty + 55 * k, `italic ${12.5 * k}px 'IM Fell English',Georgia,serif`, INK2, null, k); ctx.restore(); L.block(tx, ty, tx + tw, ty + th); }
  L.block(w - 110 * k, 30 * k, w, 120 * k); L.block(0, h - 60 * k, 260 * k, h);
  for (const t of I.towns) { const [x, y] = f(t.x, t.z); L.block(x - 6 * k, y - 6 * k, x + 6 * k, y + 6 * k); }
  for (const t of I.towns) { const [x, y] = f(t.x, t.z); if (!t.known) { ctx.fillStyle = 'rgba(90,65,40,.5)'; ctx.beginPath(); ctx.arc(x, y, 2.4 * k, 0, 7); ctx.fill(); L.put(t.name, x, y, `italic ${12 * k}px 'IM Fell English',Georgia,serif`, 'rgba(90,65,40,.6)', null); continue; }
    ctx.fillStyle = RUB; ctx.beginPath(); ctx.arc(x, y, (t.major ? 3.6 : 2.6) * k, 0, 7); ctx.fill(); ctx.strokeStyle = RUB; ctx.lineWidth = 1 * k; ctx.beginPath(); ctx.arc(x, y, (t.major ? 6 : 4.4) * k, 0, 7); ctx.stroke();
    L.put(t.name, x, y, `${(t.major ? 16 : 13.5) * k}px 'IM Fell English',Georgia,serif`, INK, 'rgba(231,212,166,.85)', 10); }
  for (const p of I.places) if (p.kind === 'gate') { const [x, y] = f(p.x, p.z); markB(ctx, 'gate', x, y, k * .8, p.known ? RUB : 'rgba(122,31,16,.45)'); }
  { const [x, y] = f(I.prov.x0 + 1200, I.prov.z0 + 1200); L.put(spaced('The Abhainn Vale', 1), x, y + 40 * k, `${11 * k}px 'IM Fell English SC',Georgia,serif`, 'rgba(90,65,40,.8)', 'rgba(231,212,166,.6)', 0); }
  { let sx = null; for (let x = 300; x < S; x += 100) if (I.hAt(x, S * .78) > 0) { sx = x; break; } if (sx) { const [x, y] = f(sx - 500, S * .78); label(ctx, spaced('An Fharraige Thiar', 1), x, y, `italic ${14 * k}px 'IM Fell English',Georgia,serif`, 'rgba(62,106,136,.8)', null, k, 'right'); } }
  rose(ctx, w - 70 * k, 76 * k, 30 * k, k); scaleBar(ctx, 30 * k, h - 34 * k, V.s, 4000, 4, k, m => m / 1000 + ' km');
  const [px, py] = f(I.player.x, I.player.z); arrow(ctx, px, py, I.player.yaw, k * .85); seals(ctx, I, f, w, h, k * .9);
  return { mPerPx: +(1 / V.s).toFixed(1) };
}
export function drawRegionB(ctx, I, w, h, k) {
  paper(ctx, w, h); const R = I.region, V = washes(ctx, I, R.x0, R.z0, R.size, w, h, { fine: 1, wood: 0, landA: .38 }), f = V.f;
  // hachures: short strokes down the slope, thicker and closer where it is steep, a lighter hand on the sunlit side
  const step = 9 / V.s; ctx.lineCap = 'round';
  for (let z = R.z0; z < R.z0 + R.size; z += step) for (let x = R.x0; x < R.x0 + R.size; x += step) { const jx = x + n2(x / 31, z / 37) * step * .5, jz = z + n2(z / 29, x / 41) * step * .5, hh = I.hAt(jx, jz, 1); if (hh < 1) continue;
    const e = 12, gx = (I.hAt(jx + e, jz, 1) - I.hAt(jx - e, jz, 1)) / (2 * e), gz = (I.hAt(jx, jz + e, 1) - I.hAt(jx, jz - e, 1)) / (2 * e), sl = Math.hypot(gx, gz); if (sl < .025) continue;
    const L = Math.min(8, 3 + sl * 30) * k, ux = -gx / sl, uz = -gz / sl, lit = (ux * -.7 + uz * -.7) > 0; const [sx, sy] = f(jx, jz);
    ctx.strokeStyle = `rgba(70,48,28,${Math.min(.85, .3 + sl * 3) * (lit ? .5 : 1)})`; ctx.lineWidth = Math.min(1.8, .6 + sl * 5) * k; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + ux * L, sy + uz * L); ctx.stroke(); }
  // woods: a scatter of tree-marks, each 30–50 m apart, dark on their shade side
  ctx.lineWidth = 1 * k;
  for (let z = R.z0; z < R.z0 + R.size; z += 44) for (let x = R.x0; x < R.x0 + R.size; x += 50) { const jx = x + n2(x / 13, z / 17) * 36, jz = z + n2(z / 11, x / 19) * 30, fo = I.forest(jx, jz); if (fo < .45 || n2(jx / 5, jz / 5) > fo * .6 - .2) continue;
    const [sx, sy] = f(jx, jz); ctx.fillStyle = 'rgba(96,120,64,.35)'; ctx.beginPath(); ctx.arc(sx, sy - 1.5 * k, 3.6 * k, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(46,64,30,.85)'; treeMark(ctx, sx, sy, 3 * k, k); }
  // fields round Dunmore: patches of ruled strips on open ground, none across the river, a road or a wood
  const T = I.town; ctx.strokeStyle = 'rgba(110,84,40,.4)'; ctx.lineWidth = .8 * k;
  for (let b = 0; b < 14; b++) { const t0 = -460 + (b % 7) * 135, n0 = b < 7 ? 150 : -140, ang = (b * 37 % 5 - 2) * .12, ca = Math.cos(ang), sa = Math.sin(ang);
    for (let s2 = 0; s2 < 11; s2++) { const a = T.at(t0 + s2 * 10, n0), z2 = T.at(t0 + s2 * 10 + sa * 110, n0 + ca * 110 * Math.sign(n0)); const mid = [(a[0] + z2[0]) / 2, (a[1] + z2[1]) / 2];
      if ([a, z2, mid].some(([x, z]) => nearRiver(I, x, z) < 30 || I.forest(x, z) > .3 || I.hAt(x, z) < 2)) continue; path(ctx, f, [a, z2]); ctx.stroke(); } }
  // the coast, the river (two banks and a blue fill, widening downstream)
  ctx.strokeStyle = INK; ctx.lineWidth = 1.3 * k; strokeSegs(ctx, f, contour(I, R.x0, R.z0, R.size, 16, 0, 1));
  for (let i = 0; i < I.river.length - 1; i++) { const a = I.river[i], b = I.river[i + 1]; ctx.strokeStyle = 'rgba(46,28,12,.9)'; ctx.lineWidth = (riverW(I, i) * V.s + 2.4 * k); path(ctx, f, [a, b]); ctx.stroke(); }
  for (let i = 0; i < I.river.length - 1; i++) { const a = I.river[i], b = I.river[i + 1]; ctx.strokeStyle = '#a9bcb8'; ctx.lineWidth = riverW(I, i) * V.s + .2 * k; path(ctx, f, [a, b]); ctx.stroke(); }
  // roads: a highway two inked lines with paper between, a track one dashed line
  for (const r of I.roads) { if (r.rank === 2) { ctx.strokeStyle = 'rgba(90,60,30,.85)'; ctx.lineWidth = 1.1 * k; ctx.setLineDash([4 * k, 3 * k]); path(ctx, f, r.pts); ctx.stroke(); ctx.setLineDash([]); continue; }
    ctx.strokeStyle = 'rgba(46,28,12,.9)'; ctx.lineWidth = (r.rank ? 5 : 3.8) * k; path(ctx, f, r.pts); ctx.stroke(); ctx.strokeStyle = r.rank ? '#ead9ae' : '#e4d2a4'; ctx.lineWidth = (r.rank ? 3 : 2) * k; path(ctx, f, r.pts); ctx.stroke(); }
  // Dunmore: its own footprints, its streets
  for (const st of T.streets) { ctx.strokeStyle = 'rgba(46,28,12,.9)'; ctx.lineWidth = st.w * V.s + 2 * k; path(ctx, f, [T.at(...st.a), T.at(...st.b)]); ctx.stroke(); ctx.strokeStyle = '#ead9ae'; ctx.lineWidth = st.w * V.s + .4 * k; ctx.stroke(); }
  for (const b of T.bld) { ctx.fillStyle = 'rgba(122,31,16,.16)'; path(ctx, f, T.corners({ t: b.t, n: b.n, w: b.w + 14, d: b.d + 14 })); ctx.closePath(); ctx.fill(); }
  for (const b of T.bld) { ctx.fillStyle = b.type === 'home' || b.type === 'barn' ? 'rgba(46,28,12,.85)' : PINK[b.type]; path(ctx, f, T.corners(b)); ctx.closePath(); ctx.fill(); }
  // the places, their names kept off each other; the title in a cartouche
  const L = placer(ctx, k);
  { ctx.save(); const tw = 280 * k, th = 58 * k, tx = w - tw - 22 * k, ty = h - th - 20 * k; ctx.fillStyle = 'rgba(236,220,178,.94)'; ctx.fillRect(tx, ty, tw, th); ctx.strokeStyle = INK; ctx.lineWidth = 1.4 * k; ctx.strokeRect(tx, ty, tw, th); ctx.lineWidth = .7 * k; ctx.strokeRect(tx + 4 * k, ty + 4 * k, tw - 8 * k, th - 8 * k);
    label(ctx, spaced('The Abhainn Vale', 1), tx + tw / 2, ty + 30 * k, `${18 * k}px 'IM Fell English SC',Georgia,serif`, INK, null, k); label(ctx, 'a province of the Gatelands', tx + tw / 2, ty + 47 * k, `italic ${12 * k}px 'IM Fell English',Georgia,serif`, INK2, null, k); ctx.restore(); L.block(tx, ty, tx + tw, ty + th); }
  L.block(w - 100 * k, 30 * k, w, 110 * k); L.block(0, h - 60 * k, 220 * k, h);
  const [dx0, dy0] = f(T.O.x, T.O.z); L.put('DUNMORE', dx0, dy0 - 34 * k, `${17 * k}px 'IM Fell English SC',Georgia,serif`, INK, 'rgba(231,212,166,.9)', 0); L.block(dx0 - 50 * k, dy0 - 30 * k, dx0 + 50 * k, dy0 + 30 * k);
  const vis = [...I.towns, ...I.places].filter(p => p.name !== 'Dunmore').map(p => [p, ...f(p.x, p.z)]).filter(([, x, y]) => x > -20 && y > -20 && x < w + 20 && y < h + 20);
  for (const [, x, y] of vis) L.block(x - 8 * k, y - 8 * k, x + 8 * k, y + 8 * k);
  for (const m of I.marks) { const [x, y] = f(m.x, m.z); L.block(x - 12 * k, y - 12 * k, x + 12 * k, y + 12 * k); }
  for (const [p, x, y] of vis) { markB(ctx, p.kind, x, y, k * 1.1, p.known ? RUB : 'rgba(122,31,16,.45)');
    L.put(p.name, x, y, `${p.kind === 'town' || p.kind === 'port' || p.kind === 'village' ? 15 * k : 13 * k}px 'IM Fell English',Georgia,serif`, p.known ? INK : 'rgba(90,65,40,.6)', 'rgba(231,212,166,.85)', 12); }
  for (const fr of [.3, .45, .6, .2]) { const q = I.river[Math.floor(I.river.length * fr)], [x, y] = f(q[0], q[1]); if (x < 40 || y < 40 || x > w - 40 || y > h - 40) continue; if (L.put('Abhainn', x, y, `italic ${13 * k}px 'IM Fell English',Georgia,serif`, WATERINK, 'rgba(231,212,166,.85)', 12)) break; }
  rose(ctx, w - 60 * k, 70 * k, 26 * k, k); scaleBar(ctx, 30 * k, h - 34 * k, V.s, 500, 5, k, m => m + ' m');
  const [px, py] = f(I.player.x, I.player.z); arrow(ctx, px, py, I.player.yaw, k); seals(ctx, I, f, w, h, k);
  return { mPerPx: +(1 / V.s).toFixed(2) };
}
// the trades' tokens on the plan: a round of the trade's ink, a glyph drawn in paper
function token(ctx, type, x, y, k) { const c = PINK[type]; ctx.save(); ctx.translate(x, y); ctx.fillStyle = c; ctx.strokeStyle = '#f2e4c0'; ctx.lineWidth = 1.4 * k; ctx.beginPath(); ctx.arc(0, 0, 9 * k, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#f6ead0'; ctx.fillStyle = '#f6ead0'; ctx.lineWidth = 1.3 * k; const s = 4.6 * k; ctx.beginPath();
  if (type === 'inn') { ctx.moveTo(-s * .6, -s); ctx.lineTo(s * .6, -s); ctx.lineTo(s * .45, s); ctx.lineTo(-s * .45, s); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(s * .55, -s * .4); ctx.quadraticCurveTo(s * 1.2, 0, s * .5, s * .5); ctx.stroke(); }
  else if (type === 'church') { ctx.moveTo(0, -s * 1.1); ctx.lineTo(0, s); ctx.moveTo(-s * .6, -s * .4); ctx.lineTo(s * .6, -s * .4); ctx.stroke(); }
  else if (type === 'weapon') { ctx.moveTo(-s, s * .3); ctx.lineTo(s, s * .3); ctx.lineTo(s * .5, s); ctx.lineTo(-s * .5, s); ctx.closePath(); ctx.fill(); ctx.fillRect(-s * .8, -s * .2, s * 1.4, s * .45); ctx.fillRect(-s * .15, -s * 1.1, s * .3, s * .9); }
  else if (type === 'potion') { ctx.moveTo(0, s * 1.1); ctx.quadraticCurveTo(-s * 1.1, 0, 0, -s * 1.1); ctx.quadraticCurveTo(s * 1.1, 0, 0, s * 1.1); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -s * .8); ctx.lineTo(0, s * 1.1); ctx.stroke(); }
  else if (type === 'misc') { ctx.rect(-s * .9, -s * .6, s * 1.8, s * 1.4); ctx.moveTo(-s * .9, -s * .1); ctx.lineTo(s * .9, -s * .1); ctx.stroke(); }
  else if (type === 'barber') { ctx.arc(-s * .45, s * .55, s * .38, 0, 7); ctx.moveTo(s * .83, s * .55); ctx.arc(s * .45, s * .55, s * .38, 0, 7); ctx.moveTo(-s * .25, s * .25); ctx.lineTo(s * .5, -s); ctx.moveTo(s * .25, s * .25); ctx.lineTo(-s * .5, -s); ctx.stroke(); }
  else if (type === 'guild_f') { ctx.moveTo(-s, s); ctx.lineTo(s, -s); ctx.moveTo(s, s); ctx.lineTo(-s, -s); ctx.moveTo(-s * .9, s * .4); ctx.lineTo(-s * .4, s * .9); ctx.moveTo(s * .9, s * .4); ctx.lineTo(s * .4, s * .9); ctx.stroke(); }
  ctx.restore(); }
export function drawLocalB(ctx, I, w, h, k) {
  paper(ctx, w, h, .7); const T = I.town, P = I.player, rad = 130, size = rad * 2;
  // the plan is centred on you, as the game's Local is, and fills the panel's height; 260 m across its short side
  const x0 = P.x - rad, z0 = P.z - rad, V = view(x0, z0, size, w, h), f = V.f, s = V.s, wx0 = x0 - (w - size * s) / 2 / s, wz0 = z0 - (h - size * s) / 2 / s, ww = w / s, hh = h / s;
  washes(ctx, I, wx0, wz0, Math.max(ww, hh), w, h, { fine: 1, wood: 1, landA: .28 });
  // contours every 2 m, faint, and the wood's trees as crowns
  ctx.strokeStyle = 'rgba(110,80,46,.28)'; ctx.lineWidth = .8 * k; const bh = I.hAt(T.O.x, T.O.z, 1);
  for (let lv = Math.floor(bh / 2) * 2 - 20; lv < bh + 30; lv += 2) strokeSegs(ctx, f, contour(I, wx0, wz0, Math.max(ww, hh), 5, lv, 1));
  const inTown = (x, z) => { const dx = x - T.O.x, dz = z - T.O.z, t = dx * T.T.x + dz * T.T.z, n = dx * T.N.x + dz * T.N.z; if (Math.abs(n) < 8 && Math.abs(t) < 210) return true; if (((t - T.green.t) / (T.green.rt + 4)) ** 2 + ((n - T.green.n) / (T.green.rn + 4)) ** 2 < 1) return true; return [...T.bld, ...T.plots].some(b => Math.abs(t - b.t) < b.w / 2 + 4 && Math.abs(n - b.n) < b.d / 2 + 4) || T.streets.some(st => Math.abs(t - st.a[0]) < st.w && n > st.a[1] - 2 && n < st.b[1] + 2); };
  for (let z = wz0; z < wz0 + hh; z += 9) for (let x = wx0; x < wx0 + ww; x += 9) { const jx = x + n2(x / 7, z / 9) * 7, jz = z + n2(z / 8, x / 6) * 7; if (I.forest(jx, jz) < .35 || n2(jx / 3, jz / 3) > .15 || inTown(jx, jz)) continue; const [sx, sy] = f(jx, jz); const r = (2.6 + n2(jx, jz) * 1.5) * s;
    ctx.fillStyle = 'rgba(110,134,70,.55)'; ctx.beginPath(); ctx.arc(sx, sy, r, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(46,64,30,.6)'; ctx.lineWidth = .8 * k; ctx.beginPath(); ctx.arc(sx + r * .2, sy + r * .2, r, -.4, 2.2); ctx.stroke(); }
  // the river: banks inked, water washed, ripple lines along it
  for (const pass of [0, 1]) for (let i = 0; i < I.river.length - 1; i++) { const a = I.river[i], b = I.river[i + 1]; if (Math.abs(a[0] - P.x) > 400 || Math.abs(a[1] - P.z) > 400) continue;
    ctx.strokeStyle = pass ? '#a9bcb8' : 'rgba(46,28,12,.9)'; ctx.lineWidth = riverW(I, i) * s + (pass ? 0 : 2.4 * k); ctx.lineCap = 'round'; path(ctx, f, [a, b]); ctx.stroke(); }
  // gardens: fenced plots behind the houses, beds ruled across
  for (const p of T.plots) { const c = T.corners({ t: p.t, n: p.n, w: p.w, d: p.d }); ctx.fillStyle = 'rgba(150,160,96,.25)'; path(ctx, f, c); ctx.closePath(); ctx.fill(); ctx.save(); ctx.setLineDash([2 * k, 2 * k]); ctx.strokeStyle = 'rgba(90,65,40,.6)'; ctx.lineWidth = .8 * k; ctx.stroke(); ctx.restore();
    ctx.strokeStyle = 'rgba(110,84,40,.35)'; ctx.lineWidth = .7 * k; for (let i = 1; i < 5; i++) { const t = p.t - p.w / 2 + p.w * i / 5; path(ctx, f, [T.at(t, p.n - p.d / 2 + 1), T.at(t, p.n + p.d / 2 - 1)]); ctx.stroke(); } }
  // the green, its trees and the well; the market cross
  { const G = T.green, pts = []; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; pts.push(T.at(G.t + Math.cos(a) * G.rt, G.n + Math.sin(a) * G.rn)); } ctx.fillStyle = 'rgba(140,160,84,.45)'; path(ctx, f, pts); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(46,64,30,.6)'; ctx.lineWidth = 1 * k; ctx.stroke();
    for (const [a, b] of [[-14, 14], [16, 12], [-8, 33], [18, 30]]) { const [sx, sy] = f(...T.at(G.t + a, G.n + b - 8)); ctx.fillStyle = 'rgba(96,120,64,.6)'; ctx.beginPath(); ctx.arc(sx, sy, 3.4 * s, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(46,64,30,.8)'; ctx.stroke(); }
    const [wx, wy] = f(...T.well); ctx.strokeStyle = INK; ctx.lineWidth = 1.2 * k; ctx.fillStyle = '#a9bcb8'; ctx.beginPath(); ctx.arc(wx, wy, 1.2 * s, 0, 7); ctx.fill(); ctx.stroke();
    const [cx, cy] = f(...T.cross); ctx.beginPath(); ctx.moveTo(cx - 1.4 * s, cy); ctx.lineTo(cx + 1.4 * s, cy); ctx.moveTo(cx, cy - 1.4 * s); ctx.lineTo(cx, cy + 1.4 * s); ctx.stroke(); }
  // streets: inked kerbs, paper between; the roads out of town the same
  for (const r of I.roads) { ctx.strokeStyle = 'rgba(46,28,12,.85)'; ctx.lineWidth = (r.rank === 2 ? 3 : 5) * s + 2 * k; path(ctx, f, r.pts); ctx.stroke(); }
  for (const st of T.streets) { ctx.strokeStyle = 'rgba(46,28,12,.85)'; ctx.lineWidth = st.w * s + 2 * k; path(ctx, f, [T.at(...st.a), T.at(...st.b)]); ctx.stroke(); }
  for (const r of I.roads) { ctx.strokeStyle = '#e6d4a8'; ctx.lineWidth = (r.rank === 2 ? 3 : 5) * s; path(ctx, f, r.pts); ctx.stroke(); }
  for (const st of T.streets) { ctx.strokeStyle = '#ead9ae'; ctx.lineWidth = st.w * s; path(ctx, f, [T.at(...st.a), T.at(...st.b)]); ctx.stroke(); }
  // the bridge where the road meets the river (the nearest crossing to you)
  // the buildings: footprints hatched in ink, a trade's in its own ink; the door a gap and a tick on the street side
  ctx.lineCap = 'butt';
  for (const b of T.bld) { const c = T.corners(b), ink = b.type === 'home' || b.type === 'barn' ? null : PINK[b.type];
    ctx.save(); path(ctx, f, c); ctx.closePath(); ctx.fillStyle = ink ? ink + '55' : 'rgba(120,92,60,.22)'; ctx.fill(); ctx.clip();
    ctx.strokeStyle = ink || 'rgba(70,48,28,.55)'; ctx.lineWidth = .8 * k; const [ax, ay] = f(...c[0]); for (let i = -40; i < 40; i++) { ctx.beginPath(); ctx.moveTo(ax + i * 4 * k - 200, ay - 200); ctx.lineTo(ax + i * 4 * k + 200, ay + 200); ctx.stroke(); } ctx.restore();
    ctx.strokeStyle = ink || INK; ctx.lineWidth = (b.type === 'church' ? 2.4 : 1.6) * k; path(ctx, f, c); ctx.closePath(); ctx.stroke();
    const [dx, dy] = f(...b.door); const dw = (b.type === 'church' || b.type === 'inn' || b.type === 'barn' ? 2.4 : 1.1) * s / 2, ang = Math.atan2(T.T.z, T.T.x) + (Math.abs(b.doorTN[1] - b.n) < .01 ? Math.PI / 2 : 0);
    ctx.save(); ctx.translate(dx, dy); ctx.rotate(ang); ctx.strokeStyle = '#ead9ae'; ctx.lineWidth = 2.6 * k; ctx.beginPath(); ctx.moveTo(-dw, 0); ctx.lineTo(dw, 0); ctx.stroke(); ctx.strokeStyle = ink || INK; ctx.lineWidth = 1 * k; ctx.beginPath(); ctx.moveTo(-dw, 0); ctx.lineTo(-dw, -dw * 1.4); ctx.stroke(); ctx.restore(); }
  const L = placer(ctx, k);
  { ctx.save(); const tw = 230 * k, th = 58 * k, tx = w - tw - 22 * k, ty = h - th - 20 * k; ctx.fillStyle = 'rgba(236,220,178,.94)'; ctx.fillRect(tx, ty, tw, th); ctx.strokeStyle = INK; ctx.lineWidth = 1.4 * k; ctx.strokeRect(tx, ty, tw, th); ctx.lineWidth = .7 * k; ctx.strokeRect(tx + 4 * k, ty + 4 * k, tw - 8 * k, th - 8 * k);
    label(ctx, spaced('Dunmore', 1), tx + tw / 2, ty + 30 * k, `${19 * k}px 'IM Fell English SC',Georgia,serif`, INK, null, k); label(ctx, 'the plan of the town', tx + tw / 2, ty + 47 * k, `italic ${12 * k}px 'IM Fell English',Georgia,serif`, INK2, null, k); ctx.restore(); L.block(tx, ty, tx + tw, ty + th); }
  L.block(w - 100 * k, 30 * k, w, 110 * k); L.block(0, h - 60 * k, 420 * k, h);
  const shops = T.bld.filter(b => b.type !== 'home' && b.type !== 'barn').map(b => [b, ...f(...T.at(b.t, b.n))]);
  for (const [, x, y] of shops) L.block(x - 10 * k, y - 10 * k, x + 10 * k, y + 10 * k);
  const [px0, py0] = f(P.x, P.z); L.block(px0 - 10 * k, py0 - 10 * k, px0 + 10 * k, py0 + 10 * k);
  for (const m of I.marks) { const [x, y] = f(m.x, m.z); if (x > 0 && y > 0 && x < w && y < h) L.block(x - 13 * k, y - 13 * k, x + 13 * k, y + 13 * k); }
  for (const [b, x, y] of shops) { token(ctx, b.type, x, y, k); if (b.name) L.put(b.name, x, y, `italic ${12.5 * k}px 'IM Fell English',Georgia,serif`, INK, 'rgba(234,217,174,.92)', 13); }
  L.put('Main Street', ...f(...T.at(-90, 0)), `italic ${11.5 * k}px 'IM Fell English',Georgia,serif`, INK2, 'rgba(234,217,174,.9)', 0);
  L.put('The Green', ...f(...T.at(2, 24)), `italic ${11.5 * k}px 'IM Fell English',Georgia,serif`, 'rgba(46,64,30,.9)', 'rgba(234,217,174,.8)', 0);
  { let best = null; for (let i = 0; i < I.river.length; i++) { const [x, y] = f(...I.river[i]); if (x > 120 * k && y > 120 * k && x < w - 120 * k && y < h - 80 * k) { best = [x, y]; if (i > I.river.length * .3) break; } }
    if (best) L.put('Abhainn', best[0], best[1], `italic ${13 * k}px 'IM Fell English',Georgia,serif`, WATERINK, 'rgba(231,212,166,.85)', 14); }
  rose(ctx, w - 60 * k, 70 * k, 24 * k, k); scaleBar(ctx, 30 * k, h - 34 * k, s, 50, 5, k, m => m + ' m', true);
  const [px, py] = f(P.x, P.z); arrow(ctx, px, py, P.yaw, k); seals(ctx, I, f, w, h, k);
  return { mPerPx: +(1 / s).toFixed(3), buildings: T.bld.length, shops: T.bld.filter(b => b.type !== 'home' && b.type !== 'barn').length };
}

// ── C: the world painted, in the new look's light: the island as a mesh, seen from the south, rendered once ──
export function paintWorld(canvas, I, w, h) {
  const t0 = performance.now(), R = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1); R.setSize(w, h, false); R.outputColorSpace = THREE.LinearSRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .95; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), EX = 3.2; // heights drawn 3.2× so the fells read from 12 km
  const seg = 240, geo = new THREE.PlaneGeometry(S + 3000, S + 3000, seg, seg); geo.rotateX(-Math.PI / 2); geo.translate(S / 2, 0, S / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color(), cc = new THREE.Color();
  const PAL = { sand: 0xd9c690, low: 0x7fa646, lush: 0x5e8f34, wood: 0x2f5a26, hill: 0x9a9a52, heath: 0x8a6a48, rock: 0x7d7268, snow: 0xf2f0ea, shoal: 0x8fc8c0, sea: 0x2c6a8a };
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), hh = I.hAt(x, z); pos.setY(i, Math.max(hh, -40) * EX); if (Math.abs(x - S / 2) > S / 2 + 1400 || Math.abs(z - S / 2) > S / 2 + 1400) pos.setY(i, -40 * EX - 2);
    if (hh < 0) c.setHex(PAL.shoal).lerp(cc.setHex(PAL.sea), sstep(0, -25, hh));
    else { c.setHex(PAL.low).lerp(cc.setHex(PAL.lush), sstep(-.2, .3, fbm(x / 700, z / 700, 3))); c.lerp(cc.setHex(PAL.sand), sstep(5, 1, hh)); c.lerp(cc.setHex(PAL.hill), sstep(45, 95, hh)); c.lerp(cc.setHex(PAL.heath), sstep(95, 140, hh) * .6); c.lerp(cc.setHex(PAL.rock), sstep(130, 190, hh)); c.lerp(cc.setHex(PAL.snow), sstep(205, 250, hh));
      const fo = I.forest(x, z); if (fo > 0) c.lerp(cc.setHex(PAL.wood), Math.min(.85, fo * 1.1)); if (nearRiver(I, x, z) < 45) c.lerp(cc.setHex(0x3a7a98), .8); }
    c.multiplyScalar(.92 + n2(x / 160, z / 160) * .16); col.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, flatShading: false })); land.receiveShadow = land.castShadow = true; scene.add(land);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90000, 90000), new THREE.MeshStandardMaterial({ color: PAL.sea, roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.position.set(S / 2, -40 * EX - 2, S / 2); scene.add(floor);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(90000, 90000), new THREE.MeshStandardMaterial({ color: 0x2a6f96, roughness: .22, metalness: .1, transparent: true, opacity: .74 })); sea.rotation.x = -Math.PI / 2; sea.position.set(S / 2, -1, S / 2); scene.add(sea);
  // woods as crowns (one instanced blob each 110 m of wood), towns as roofs at three times their size
  const crowns = []; for (let z = 0; z < S; z += 110) for (let x = 0; x < S; x += 110) { const jx = x + n2(x / 51, z / 47) * 90, jz = z + n2(z / 53, x / 43) * 90, fo = I.forest(jx, jz); if (fo > .35 && I.hAt(jx, jz) > 3) crowns.push([jx, jz, fo]); }
  const cg = new THREE.IcosahedronGeometry(1, 0), cm = new THREE.MeshStandardMaterial({ color: 0x2e5a24, roughness: 1, flatShading: true }), CI = new THREE.InstancedMesh(cg, cm, crowns.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  crowns.forEach(([x, z, fo], i) => { const r = 48 + fo * 30; m4.compose(new THREE.Vector3(x, I.hAt(x, z) * EX + r * .5, z), q, new THREE.Vector3(r, r * .8, r)); CI.setMatrixAt(i, m4); CI.setColorAt(i, new THREE.Color().setHSL(.27 + n2(x / 300, z / 300) * .05, .45, .2 + n2(x / 90, z / 90) * .06)); });
  CI.castShadow = true; scene.add(CI);
  const roofs = []; for (const b of I.town.bld) roofs.push({ x: (b.door[0] - I.town.O.x) * 3 + I.town.O.x, z: (b.door[1] - I.town.O.z) * 3 + I.town.O.z, w: b.w * 3, d: b.d * 3 });
  for (const t of I.towns.slice(1)) for (let i = 0; i < 18; i++) { const a = i * 2.4, r = 30 + i * 9; roofs.push({ x: t.x + Math.cos(a) * r, z: t.z + Math.sin(a) * r, w: 28, d: 20 }); }
  const bg = new THREE.BoxGeometry(1, 1, 1), BI = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ color: 0xf0ebe0, roughness: .8 }), roofs.length);
  roofs.forEach((r, i) => { m4.compose(new THREE.Vector3(r.x, I.hAt(r.x, r.z) * EX + 9, r.z), q, new THREE.Vector3(r.w, 18, r.d)); BI.setMatrixAt(i, m4); BI.setColorAt(i, new THREE.Color(i % 3 ? 0xece6d8 : 0xb8a070)); }); BI.castShadow = true; scene.add(BI);
  // the river as a ribbon on the land
  // light: P10b's warm afternoon from the south-west, a blue sky fill
  const sun = new THREE.DirectionalLight(0xffe2b8, 3.1); sun.position.set(S / 2 - 6000, 9000, S / 2 + 4200); sun.target.position.set(S / 2, 0, S / 2); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); const sc = sun.shadow.camera; sc.left = sc.bottom = -9000; sc.right = sc.top = 9000; sc.near = 100; sc.far = 30000; sun.shadow.bias = -.0004; sun.shadow.normalBias = 20;
  scene.add(new THREE.HemisphereLight(0xa8c8ec, 0x6a5a3a, 1.15));
  scene.fog = new THREE.Fog(0xc8d8e4, 16000, 42000); scene.background = new THREE.Color(0xc4d6e2);
  // a few clouds below the camera, their shadows on the land
  const puff = puffTex(); let sd = 5; const r = () => ((sd = (sd * 16807) % 2147483647) - 1) / 2147483646;
  for (let k = 0; k < 9; k++) { const cx = r() * S, cz = r() * S * .9, sz = 500 + r() * 600; for (let i = 0; i < 14; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: 0xffffff, transparent: true, depthWrite: false, opacity: .55 })); sp.position.set(cx + (r() - .5) * sz * 2.2, 2600 + r() * 300, cz + (r() - .5) * sz); sp.scale.setScalar(sz * (.5 + r() * .5)); scene.add(sp); } }
  const cam = new THREE.PerspectiveCamera(28, w / h, 200, 80000); cam.position.set(S / 2, 21000, S / 2 + 15500); cam.lookAt(S / 2, 0, S / 2 + 900);
  R.render(scene, cam);
  const proj = (x, z, y) => { const v = new THREE.Vector3(x, y ?? Math.max(0, I.hAt(x, z)) * EX, z).project(cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; };
  const info = R.info.render; const out = { ms: Math.round(performance.now() - t0), tris: info.triangles, calls: info.calls, crowns: crowns.length, roofs: roofs.length, proj };
  return out;
}
export function overlayWorldC(ctx, I, w, h, k, proj) {
  // the names on paper ribbons, the seals and the arrow; the edge of the picture fades into the sheet's paper
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .42, w / 2, h / 2, Math.max(w, h) * .72); g.addColorStop(0, 'rgba(231,212,166,0)'); g.addColorStop(1, 'rgba(231,212,166,.9)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const ribbon = (txt, x, y, big, dim) => { ctx.font = `${big ? 16 * k : 13 * k}px 'IM Fell English',Georgia,serif`; const tw = ctx.measureText(txt).width + 16 * k, th = (big ? 22 : 19) * k;
    ctx.save(); ctx.translate(x, y); ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 4 * k; ctx.shadowOffsetY = 1.5 * k; ctx.fillStyle = dim ? 'rgba(231,212,166,.62)' : 'rgba(236,220,178,.94)'; ctx.beginPath(); ctx.moveTo(-tw / 2 - 6 * k, -th / 2); ctx.lineTo(tw / 2 + 6 * k, -th / 2); ctx.lineTo(tw / 2, 0); ctx.lineTo(tw / 2 + 6 * k, th / 2); ctx.lineTo(-tw / 2 - 6 * k, th / 2); ctx.lineTo(-tw / 2, 0); ctx.closePath(); ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(90,65,40,.6)'; ctx.lineWidth = 1 * k; ctx.stroke(); ctx.fillStyle = dim ? 'rgba(46,28,12,.55)' : INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 1 * k); ctx.restore(); };
  const taken = []; const clear = r => !taken.some(b => r[0] < b[2] && r[2] > b[0] && r[1] < b[3] && r[3] > b[1]);
  const sealAt = I.marks.map(m => { const [x, y] = proj(m.x, m.z); return [m, x, y]; });
  for (const [, x, y] of sealAt) taken.push([x - 13 * k, y - 13 * k, x + 13 * k, y + 13 * k]);
  for (const t of I.towns) { const [x, y] = proj(t.x, t.z); taken.push([x - 5 * k, y - 5 * k, x + 5 * k, y + 5 * k]); }
  for (const t of I.towns) { const [x, y] = proj(t.x, t.z); ctx.fillStyle = t.known ? RUB : 'rgba(122,31,16,.5)'; ctx.beginPath(); ctx.arc(x, y, 3.2 * k, 0, 7); ctx.fill(); ctx.strokeStyle = '#f2e4c0'; ctx.lineWidth = 1.2 * k; ctx.stroke();
    ctx.font = `${t.major ? 16 * k : 13 * k}px 'IM Fell English',Georgia,serif`; const tw = ctx.measureText(t.name).width + 28 * k, th = (t.major ? 22 : 19) * k;
    for (const [ox, oy] of [[0, -20], [0, 22], [tw / 2 / k + 8, 0], [-tw / 2 / k - 8, 0], [0, -42], [0, 44]]) { const cx = x + ox * k, cy = y + oy * k, r = [cx - tw / 2, cy - th / 2, cx + tw / 2, cy + th / 2]; if (!clear(r)) continue; taken.push(r); ribbon(t.name, cx, cy, t.major, !t.known); break; } }
  for (const p of I.places) if (p.kind === 'gate') { const [x, y] = proj(p.x, p.z); markB(ctx, 'gate', x, y, k * .9, '#f2e4c0'); markB(ctx, 'gate', x, y, k * .8, p.known ? RUB : 'rgba(122,31,16,.6)'); }
  label(ctx, spaced('The Gatelands'), w / 2, 56 * k, `${30 * k}px 'IM Fell English SC',Georgia,serif`, 'rgba(46,28,12,.8)', 'rgba(231,212,166,.6)', k);
  const [px, py] = proj(I.player.x, I.player.z); arrow(ctx, px, py, I.player.yaw, k * .9);
  for (const [m, x, y] of sealAt) seal(ctx, x, y, m, k * .9, null);
  rose(ctx, w - 70 * k, h - 80 * k, 26 * k, k);
}
