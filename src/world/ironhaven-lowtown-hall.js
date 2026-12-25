/* Ironhaven, piece 6: the Market Hall (Session 3546; "the Market Hall, a 46 m arcade", docs/regions/ironhaven.md).
   A great building of Low Town, on the market place's north side: an OPEN ARCADE 46 m long and 12 m deep, nine round
   arches to the market and nine to the lane behind, two at each end, on a floor that is level with the lane and
   stands a man's height over the market, with one flight of steps the whole length of its south side. A row of
   columns down its middle carries the hall over it: a tall upper storey of nine great windows a side (lit at night),
   a slate roof between crow-stepped gables, a gable over the middle arch with the market's sign in it (a pair of scales),
   the trades' shields over the piers, and on the ridge a clock tower with a bell under its spire.
   Walked through from the lane to the market; the roof, the gables' steps and the tower's bell stage hold whoever lands
   on them. A shell: nothing is inside the upper hall, and no door leads up.
   Two finishes, a mesh each: near, and far (a block with its arches painted on). What is solid is made once.
   Its name is the paper's draft. Every number is a first guess */
import { Mesher, SURF } from './kit.js';
import { cityY } from './ironhaven.js';
import { HALL } from './ironhaven-lowtown-plan.js';
import { C, faces, archWall, bracket, lantern } from './ironhaven-lowtown-draw.js';

const L = HALL.hx, W = HALL.hz, BAYS = 9, BAY = 2 * L / BAYS;
/* heights over the arcade's floor: where an arch springs, the string course under the upper hall, the eaves, the ridge */
export const HH = { spring: 3.6, band: 6.6, eaves: 12.8, rise: 6.7, over: 0.45, th: 1.2, step: 0.18, go: 0.36, steps: 8 };
/* the clock tower on the ridge: half its width, its clock stage's height, its spire's */
export const TOWER = { half: 2.5, stage: 6.6, spire: 9.5 };
/* the floor: the lane's own height behind it */
export const hallY = () => cityY(HALL.x, HALL.z - W) + 0.12;

function draw(M, fine, zone, lamps) {
  const { Q, T } = faces(M), Y = hallY(), pz = W - HH.th / 2, E = Y + HH.eaves, R = HH.rise, ridge = E + R, we = W + HH.over;
  const X0 = HALL.x, Z0 = HALL.z, solid = !!zone;
  M.at(X0, 0, Z0, 0);
  const pierX = (i) => -L + BAY * i, ON = [Y, X0 - L, X0 + L, Z0 - W, Z0 + W];   /* the floor the arcade's lamplight lies on */

  /* ---- the plinth and the steps ---- */
  M.ink(C.stone2, SURF.stone, 0.05).box(0, Y - 1.6, 0, L, 1.6, W, 0, 0.8, 1);
  for (let i = 0; i < HH.steps; i++) { const top = Y - HH.step * (i + 1); M.ink(i % 2 ? C.dress2 : C.dress, SURF.stone, 0.04).box(0, (top + Y - 3) / 2, W + HH.go * (i + 0.5), L, (top - Y + 3) / 2, HH.go / 2, 0, 0.8, 2); }
  /* a block at each end of the flight, with a lamp standard's foot on it */
  for (const e of [-1, 1]) M.ink(C.stone, SURF.stone, 0.05).box(e * (L - 0.7), Y - 1.2, W + HH.go * HH.steps / 2, 0.7, 1.75, HH.go * HH.steps / 2 + 0.1);
  /* ---- the floor: flags, a chequer ---- */
  { const nz = 3; for (let i = 0; i < BAYS * 2; i++) for (let j = 0; j < nz; j++) { M.ink(C.flag[(i + j) % 2 ? 0 : 2], SURF.slab, 0.07); const x0 = -L + i * BAY / 2, z0 = -W + j * 2 * W / nz; Q([x0, Y, z0], [x0 + BAY / 2, Y, z0], [x0 + BAY / 2, Y, z0 + 2 * W / nz], [x0, Y, z0 + 2 * W / nz], [0, 1, 0]); } }

  /* ---- the arcade: nine arches a side, two at each end ---- */
  if (fine) {
    for (const s of [-1, 1]) for (let i = 0; i < BAYS; i++) archWall(M, { x0: pierX(i), x1: pierX(i + 1), zc: s * pz, th: HH.th, y0: Y - 0.02, y1: Y + HH.band, xc: pierX(i) + BAY / 2, half: BAY / 2 - 0.62, ys: Y + HH.spring, out: s, n: 10 });
    for (const e of [-1, 1]) { M.at(X0 + e * (L - HH.th / 2), 0, Z0, e * Math.PI / 2);
      const half = 2.2, ys = Y + HH.spring + (BAY / 2 - 0.62) - half;
      for (const k of [-1, 1]) archWall(M, { x0: k < 0 ? -W : 0, x1: k < 0 ? 0 : W, zc: 0, th: HH.th, y0: Y - 0.02, y1: Y + HH.band, xc: k * 3, half, ys, out: 1, n: 10 });
      /* a stone rail across each end arch: the lane beside the hall is a storey down at its south end */
      for (const k of [-1, 1]) { M.ink(C.dress2, SURF.stone, 0.04).box(k * 3, Y + 0.5, 0, half, 0.5, 0.2); M.ink(C.dress, SURF.plain, 0.03).box(k * 3, Y + 1.06, 0, half, 0.07, 0.28); }
      M.at(X0, 0, Z0, 0); }
    /* an impost at each pier where the arches spring, a plinth course at its foot */
    for (const s of [-1, 1]) for (let i = 0; i <= BAYS; i++) { M.ink(C.dress, SURF.plain, 0.03).box(pierX(i), Y + HH.spring - 0.13, s * pz, 0.72, 0.13, HH.th / 2 + 0.1); M.ink(C.dress2, SURF.plain, 0.03).box(pierX(i), Y + 0.22, s * pz, 0.7, 0.22, HH.th / 2 + 0.08); }
    /* the columns down the middle, and the timber floor they carry: a spine beam, a beam at each column, the boards */
    for (let i = 1; i < BAYS; i++) { const x = pierX(i); M.ink(C.dress2, SURF.plain, 0.03).box(x, Y + 0.2, 0, 0.55, 0.2, 0.55); M.ink(C.stone3, SURF.stone, 0.05).drum(x, Y + 0.4, 0, 0.42, 0.36, 4.7, 8, false); M.ink(C.dress, SURF.plain, 0.03).box(x, Y + 5.25, 0, 0.6, 0.15, 0.6);
      M.ink(C.oak2, SURF.wood, 0.06).box(x, Y + 5.85, 0, 0.17, 0.22, W - HH.th); }
    M.ink(C.oak2, SURF.wood, 0.06).box(0, Y + 5.55, 0, L - HH.th, 0.16, 0.2);
    M.ink(C.oak, SURF.wood, 0.08); Q([-L + 1, Y + 6.1, -W + 1], [L - 1, Y + 6.1, -W + 1], [L - 1, Y + 6.1, W - 1], [-L + 1, Y + 6.1, W - 1], [0, -1, 0], 0.75, 0.75, 0.75, 0.75);
    /* a lantern hung in every arch to the market, and four from the spine beam */
    for (let i = 0; i < BAYS; i++) { const x = pierX(i) + BAY / 2, top = Y + HH.spring + BAY / 2 - 0.62; M.ink(C.iron, SURF.plain, 0.02).box(x, top - 0.45, pz, 0.02, 0.45, 0.02); lantern(M, x, top - 0.85, pz, 1.5); if (lamps) lamps.push({ x: X0 + x, y: top - 1.3, z: Z0 + pz, r: 4.6, on: ON }); }
    for (const i of [2, 4, 5, 7]) { const x = pierX(i) - BAY / 2; M.ink(C.iron, SURF.plain, 0.02).box(x, Y + 5.0, 0, 0.02, 0.4, 0.02); lantern(M, x, Y + 4.65, 0, 1.4); if (lamps) lamps.push({ x: X0 + x, y: Y + 4.2, z: Z0, r: 6, on: ON }); }
  } else {
    /* far: the arcade as a dark band with its piers */
    M.ink(C.dark, SURF.plain, 0.02).box(0, Y + HH.band / 2, 0, L - 0.3, HH.band / 2, W - 0.3, 0, 1, 3);
    for (const s of [-1, 1]) for (let i = 0; i <= BAYS; i++) M.ink(C.stone, SURF.plain, 0.04).box(pierX(i), Y + HH.band / 2, s * pz, 0.62, HH.band / 2, HH.th / 2, 0, 0.85, 3);
    for (const s of [-1, 1]) M.ink(C.stone, SURF.plain, 0.04).box(0, Y + HH.band - 0.5, s * pz, L, 0.5, HH.th / 2, 0, 1, 3);
    for (const e of [-1, 1]) for (const k of [-1, 0, 1]) M.box(e * (L - HH.th / 2), Y + HH.band / 2, k * (W - 0.4), HH.th / 2, HH.band / 2, 0.4, 0, 0.85, 3);
  }

  /* ---- the upper hall ---- */
  M.ink(C.stone, SURF.stone, 0.06).box(0, Y + (HH.band + HH.eaves) / 2, 0, L, (HH.eaves - HH.band) / 2, W, 0, 0.92, 3);
  M.ink(C.dress, SURF.plain, 0.03).box(0, Y + HH.band + 0.02, 0, L + 0.16, 0.16, W + 0.16).box(0, E - 0.18, 0, L + 0.26, 0.18, W + 0.26);
  const winY0 = Y + HH.band + 1.25, winY1 = E - 1.05;
  for (const s of [-1, 1]) for (let i = 0; i < BAYS; i++) {
    const x = pierX(i) + BAY / 2, z = s * W, mid = i === 4 && s > 0;
    if (!mid) {
      /* a tall window of two lights under a round head: its surround proud of the wall, the lit glass, a mullion, a transom */
      const hw = 1.05, yh = winY1 - hw;
      if (fine) { M.ink(C.dress2, SURF.plain, 0.03).box(x, (winY0 + yh) / 2, z + s * 0.05, hw + 0.2, (yh - winY0) / 2, 0.07).box(x, winY0 - 0.12, z + s * 0.1, hw + 0.32, 0.1, 0.16);
        for (let k = 0; k < 6; k++) { const a0 = -Math.PI / 2 + Math.PI * k / 6, a1 = a0 + Math.PI / 6, p = (a, r) => [x + r * Math.sin(a), yh + r * Math.cos(a), z + s * 0.12];
          M.ink(C.dress2, SURF.plain, 0.03); Q(p(a0, hw), p(a1, hw), p(a1, hw + 0.2), p(a0, hw + 0.2), [0, 0, s]);
          M.ink(0x3a342c, SURF.window, 0.1); T([x, yh, z + s * 0.13], p(a0, hw), p(a1, hw), [0, 0, s]); } }
      M.ink(0x3a342c, SURF.window, 0.1); Q([x - hw, winY0, z + s * 0.13], [x + hw, winY0, z + s * 0.13], [x + hw, yh, z + s * 0.13], [x - hw, yh, z + s * 0.13], [0, 0, s]);
      if (fine) M.ink(C.dress, SURF.plain, 0.03).box(x, (winY0 + yh) / 2, z + s * 0.14, 0.06, (yh - winY0) / 2, 0.04).box(x, winY0 + (yh - winY0) * 0.55, z + s * 0.14, hw, 0.05, 0.04);
    }
    /* a buttress strip between the bays, weathered back under the cornice */
    if (fine && i > 0) { const bx = pierX(i); M.ink(C.stone3, SURF.stone, 0.05).box(bx, Y + (HH.band + HH.eaves) / 2 - 0.5, z + s * 0.14, 0.34, (HH.eaves - HH.band) / 2 - 0.5, 0.14); M.ink(C.dress, SURF.plain, 0.03).box(bx, E - 0.92, z + s * 0.1, 0.38, 0.1, 0.12); }
  }
  /* the frontispiece over the middle arch: proud of the wall, a crow-stepped gable above the eaves, the clock in it */
  { const z = W + 0.22, hw = BAY / 2 - 0.25, top = E + 0.3;
    M.ink(C.stone3, SURF.stone, 0.05).box(0, (Y + HH.band + top) / 2, z - 0.4, hw, (top - Y - HH.band) / 2, 0.42);
    for (let k = 0; k < 4; k++) { const h2 = hw * (1 - (k + 0.5) / 4.6); M.ink(k % 2 ? C.stone : C.stone3, SURF.stone, 0.05).box(0, top + 0.55 + k * 1.1, z - 0.4, h2, 0.55, 0.42); if (fine) M.ink(C.dress, SURF.plain, 0.03).box(0, top + 1.14 + k * 1.1, z - 0.4, h2 + 0.08, 0.05, 0.5); }
    M.ink(C.dress, SURF.plain, 0.03).box(0, top + 4.95, z - 0.4, 0.22, 0.5, 0.22); M.ink(C.iron, SURF.plain, 0.02).box(0, top + 6.0, z - 0.4, 0.03, 0.6, 0.03);
    /* the market's sign: a pair of gilt scales on a crimson round; a picture, never words */
    const cy = E - 1.3, r = 1.55, zf = z + 0.03, seg = fine ? 16 : 8, p = (a, rr, dz = 0) => [rr * Math.sin(a), cy + rr * Math.cos(a), zf + dz];
    for (let k = 0; k < seg; k++) { const a0 = 6.2832 * k / seg, a1 = 6.2832 * (k + 1) / seg; M.ink(C.crimson, SURF.plain, 0.02); T([0, cy, zf + 0.02], p(a0, r, 0.02), p(a1, r, 0.02), [0, 0, 1]); M.ink(C.iron, SURF.plain, 0.02); Q(p(a0, r), p(a1, r), p(a1, r + 0.2), p(a0, r + 0.2), [0, 0, 1]); }
    if (fine) { M.ink(C.gold, SURF.gilt, 0.02).box(0, cy + 0.05, zf + 0.05, 0.05, 0.95, 0.02).box(0, cy + 0.72, zf + 0.055, 0.98, 0.05, 0.02).box(0, cy - 0.92, zf + 0.05, 0.42, 0.06, 0.02);
      for (const e of [-1, 1]) { const q = e * 0.92, y = cy - 0.3; for (const f of [-1, 1]) T([q, cy + 0.72, zf + 0.05], [q + f * 0.36, y, zf + 0.05], [q + f * 0.3, y, zf + 0.05], [0, 0, 1]); T([q - 0.42, y, zf + 0.055], [q + 0.42, y, zf + 0.055], [q, y - 0.3, zf + 0.055], [0, 0, 1]); }
      /* two tall slits either side under the clock, lit */
      for (const e of [-1, 1]) M.ink(0x3a342c, SURF.window, 0.1).box(e * 1.45, Y + HH.band + 1.6, z + 0.03, 0.22, 1.0, 0.02); }
  }
  /* the ends: a round window high in each gable, and the crow-stepped gable itself standing over the roof */
  const STEPS = 7, gh = (R + 1.0) / STEPS;
  for (const e of [-1, 1]) {
    for (let k = 0; k < STEPS; k++) { const hz = (W + 0.3) * (1 - k / STEPS) - (k === 0 ? 0 : 0.05), y = E + gh * (k + 0.5);
      M.ink(k % 2 ? C.stone : C.stone3, SURF.stone, 0.05).box(e * (L - 0.4), y, 0, 0.42, gh / 2, Math.max(0.5, hz), 0, 1, k ? 2 : 0);
      if (fine) for (const s of [-1, 1]) M.ink(C.dress, SURF.plain, 0.03).box(e * (L - 0.4), y + gh / 2 + 0.04, s * Math.max(0.3, hz - 0.45), 0.5, 0.05, Math.min(0.5, hz));
      if (solid) { zone.box(X0 + e * (L - 0.4), Z0, 0.42, Math.max(0.5, hz), 0, y - gh / 2 - 0.2, y + gh / 2); zone.floor(X0 + e * (L - 0.4), Z0, 0.5, Math.max(0.5, hz), 0, y + gh / 2 + 0.08, true); } }
    M.ink(C.iron, SURF.plain, 0.02).box(e * (L - 0.4), E + R + 1.9, 0, 0.03, 0.9, 0.03);
    const cy = E + 1.9, r = 1.5, x = e * (L + 0.03), seg = fine ? 12 : 6, p = (a, rr) => [x, cy + rr * Math.cos(a), rr * Math.sin(a)];
    for (let k = 0; k < seg; k++) { const a0 = 6.2832 * k / seg, a1 = 6.2832 * (k + 1) / seg; M.ink(0x3a342c, SURF.window, 0.1); T([x, cy, 0], p(a0, r), p(a1, r), [e, 0, 0]); if (fine) { M.ink(C.dress2, SURF.plain, 0.03); Q(p(a0, r), p(a1, r), p(a1, r + 0.28), p(a0, r + 0.28), [e, 0, 0]); } }
    if (fine) { M.ink(C.dress, SURF.plain, 0.03).box(x + e * 0.02, cy, 0, 0.03, r, 0.05).box(x + e * 0.02, cy, 0, 0.03, 0.05, r);
      /* three lancets under it */
      for (const k of [-1, 0, 1]) { M.ink(C.dress2, SURF.plain, 0.03).box(e * (L + 0.04), Y + HH.band + 2.4, k * 2.6, 0.05, 1.5, 0.62); M.ink(0x3a342c, SURF.window, 0.1).box(e * (L + 0.08), Y + HH.band + 2.4, k * 2.6, 0.03, 1.3, 0.45); } }
  }

  /* ---- the roof: slate in courses, a lead ridge with iron cresting, dormers ---- */
  { const rows = fine ? 4 : 1, cols = fine ? BAYS : 1, x0 = -L + 0.45, x1 = L - 0.45;
    for (const s of [-1, 1]) for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const xa = x0 + (x1 - x0) * i / cols, xb = x0 + (x1 - x0) * (i + 1) / cols, ta = j / rows, tb = (j + 1) / rows, za = s * we * (1 - ta), zb = s * we * (1 - tb);
      M.ink((i + j) % 2 ? C.slate : C.slate2, SURF.slab, 0.09); Q([xa, E + R * ta, za], [xb, E + R * ta, za], [xb, E + R * tb, zb], [xa, E + R * tb, zb], [0, 1, s], 0.9, 0.9, 1, 1);
    }
    for (const s of [-1, 1]) { M.ink(C.dark, SURF.plain, 0.03); Q([x0, E, s * we], [x1, E, s * we], [x1, E - 0.1, s * W], [x0, E - 0.1, s * W], [0, -1, 0], 0.7, 0.7, 0.7, 0.7); }
    M.ink(C.lead, SURF.plain, 0.03).box(0, ridge + 0.06, 0, L - 0.9, 0.11, 0.2);
    if (fine) { M.ink(C.iron, SURF.plain, 0.02); for (let x = -L + 1.6; x < L - 1.5; x += 1.15) if (Math.abs(x) > 1.6) M.box(x, ridge + 0.36, 0, 0.03, 0.2, 0.03, 0, 1, 2); M.box(0, ridge + 0.5, 0, L - 1.5, 0.02, 0.02);
      /* dormers: louvred, slate-capped, four to each slope between the windows' bays */
      for (const s of [-1, 1]) for (const i of [1.5, 3.5, 5.5, 7.5]) { const x = pierX(i), t = 0.42, zc = s * we * (1 - t), yb = E + R * t;
        M.ink(C.stone2, SURF.stone, 0.05).box(x, yb + 0.55, zc + s * 0.5, 0.62, 0.75, 0.6); M.ink(C.dark, SURF.plain, 0.02).box(x, yb + 0.6, zc + s * 1.11, 0.4, 0.5, 0.02);
        M.ink(C.slate, SURF.slab, 0.06).roof(x, yb + 1.3, zc + s * 0.35, 0.95, 0.78, 0.7, Math.PI / 2, C.stone2);
        if (solid) { zone.box(X0 + x, Z0 + zc + s * 0.35, 0.66, 0.9, 0, yb - 0.4, yb + 1.3); zone.floor(X0 + x, Z0 + zc + s * 0.35, 0.78, 0.95, 0, (lx) => yb + 1.3 + 0.7 * (1 - Math.abs(lx) / 0.78), true); } } }
  }
  /* ---- the clock tower on the ridge: a square stage with a clock on each face, an open stage of four posts with the bell
     in it, a slate spire, a vane. It stands over every roof of Low Town ---- */
  { const b = ridge - 1.6, s0 = TOWER.half, bh = TOWER.stage, sp = TOWER.spire, st = b + bh + 0.24, cy = b + bh - 2.35, r = 1.6;
    M.ink(C.stone3, SURF.stone, 0.05).box(0, b + bh / 2, 0, s0, bh / 2, s0); M.ink(C.dress, SURF.plain, 0.03).box(0, b + bh + 0.1, 0, s0 + 0.22, 0.14, s0 + 0.22).box(0, cy - r - 0.62, 0, s0 + 0.1, 0.1, s0 + 0.1);
    if (fine) for (const ex of [-1, 1]) for (const ez of [-1, 1]) M.ink(C.dress2, SURF.plain, 0.03).box(ex * (s0 - 0.2), b + bh / 2, ez * (s0 - 0.2), 0.26, bh / 2 - 0.05, 0.26);
    /* a clock: a pale face, a dark ring, twelve marks, two gilt hands; a picture, never words */
    for (let f = 0; f < 4; f++) { M.at(X0, 0, Z0, f * Math.PI / 2); const zf = s0 + 0.07, seg = fine ? 16 : 8, p = (a, rr, dz = 0) => [rr * Math.sin(a), cy + rr * Math.cos(a), zf + dz];
      for (let k = 0; k < seg; k++) { const a0 = 6.2832 * k / seg, a1 = 6.2832 * (k + 1) / seg; M.ink(0xfff4d8, SURF.window, 0); T([0, cy, zf + 0.02], p(a0, r, 0.02), p(a1, r, 0.02), [0, 0, 1]); M.ink(C.iron, SURF.plain, 0.02); Q(p(a0, r, 0.03), p(a1, r, 0.03), p(a1, r + 0.2, 0.03), p(a0, r + 0.2, 0.03), [0, 0, 1]); }
      if (fine) { M.ink(C.iron, SURF.plain, 0.02); for (let k = 0; k < 12; k++) { const a = 6.2832 * k / 12; M.box(1.32 * Math.sin(a), cy + 1.32 * Math.cos(a), zf + 0.035, k % 3 ? 0.05 : 0.09, k % 3 ? 0.05 : 0.09, 0.012); } }
      M.ink(C.iron, SURF.plain, 0.02); const hand = (a, len, w) => { const tx = Math.cos(a) * w, ty = -Math.sin(a) * w; Q([-tx, cy - ty, zf + 0.06], [tx, cy + ty, zf + 0.06], [len * Math.sin(a) + tx * 0.3, cy + len * Math.cos(a) + ty * 0.3, zf + 0.06], [len * Math.sin(a) - tx * 0.3, cy + len * Math.cos(a) - ty * 0.3, zf + 0.06], [0, 0, 1]); };
      hand(-0.9, 0.9, 0.1); hand(1.9, 1.3, 0.07); }
    M.at(X0, 0, Z0, 0);
    for (const ex of [-1, 1]) for (const ez of [-1, 1]) M.ink(C.oak2, SURF.wood, 0.05).box(ex * (s0 - 0.24), st + 1.5, ez * (s0 - 0.24), 0.2, 1.5, 0.2);
    if (fine) { M.ink(0x8a7436, SURF.gilt, 0.03).drum(0, st + 0.8, 0, 0.85, 0.4, 1.35, 10, true); M.ink(C.oak2, SURF.wood, 0.05).box(0, st + 2.35, 0, s0 - 0.1, 0.12, 0.12);
      for (const [ex, ez] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { M.ink(C.iron, SURF.plain, 0.02).box(ex * (s0 - 0.2), st + 0.55, ez * (s0 - 0.2), ex ? 0.03 : s0 - 0.3, 0.03, ez ? 0.03 : s0 - 0.3).box(ex * (s0 - 0.2), st + 0.25, ez * (s0 - 0.2), ex ? 0.03 : s0 - 0.3, 0.03, ez ? 0.03 : s0 - 0.3); }
      lantern(M, 0, st + 3.0, 0.9, 1.3, true); if (lamps) lamps.push({ x: X0, y: st + 2.4, z: Z0, big: true, r: 0.01 }); }
    M.ink(C.dress, SURF.plain, 0.03).box(0, st + 3.12, 0, s0 + 0.24, 0.13, s0 + 0.24);
    M.ink(C.slate, SURF.slab, 0.07); const w = s0 + 0.32, y0 = st + 3.25, k1 = 0.62, y1 = y0 + sp * 0.2;   /* a spire that flares at its foot */
    for (const [ax, az, bx, bz, n] of [[-1, 1, 1, 1, [0, 1, 1]], [1, 1, 1, -1, [1, 1, 0]], [1, -1, -1, -1, [0, 1, -1]], [-1, -1, -1, 1, [-1, 1, 0]]]) { Q([ax * w, y0, az * w], [bx * w, y0, bz * w], [bx * w * k1, y1, bz * w * k1], [ax * w * k1, y1, az * w * k1], n, 0.85, 0.85, 0.95, 0.95); T([ax * w * k1, y1, az * w * k1], [bx * w * k1, y1, bz * w * k1], [0, y0 + sp, 0], n, 0.9, 0.9, 1); }
    const tip = y0 + sp; M.ink(C.iron, SURF.plain, 0.02).box(0, tip + 0.6, 0, 0.04, 0.8, 0.04); if (fine) { M.box(0.4, tip + 1.0, 0, 0.4, 0.025, 0.025); M.ink(C.gold, SURF.gilt, 0.02); T([0.15, tip + 0.7, 0.01], [0.95, tip + 1.0, 0.01], [0.15, tip + 1.3, 0.01], [0, 0, 1]); T([0.15, tip + 0.7, -0.01], [0.95, tip + 1.0, -0.01], [0.15, tip + 1.3, -0.01], [0, 0, -1]); M.drum(0, tip + 1.4, 0, 0.14, 0.14, 0.26, 6, true); }
    if (solid) { zone.box(X0, Z0, s0, s0, 0, b, st - 0.04); zone.floor(X0, Z0, s0 + 0.22, s0 + 0.22, 0, st, true);
      for (const ex of [-1, 1]) for (const ez of [-1, 1]) zone.box(X0 + ex * (s0 - 0.24), Z0 + ez * (s0 - 0.24), 0.2, 0.2, 0, st, st + 3.0);
      zone.circle(X0, Z0, 0.8, st + 0.7, st + 2.2);
      zone.box(X0, Z0, w, w, 0, st + 2.99, y0 + 0.4); zone.box(X0, Z0, w * 0.8, w * 0.8, 0, y0 + 0.4, y1); for (let k = 0; k < 4; k++) { const f = k1 * (1 - (k + 0.5) / 4); zone.box(X0, Z0, w * f, w * f, 0, y1 + (tip - y1) * k / 4, y1 + (tip - y1) * (k + 1) / 4); }
      /* the spire's own slope under whoever lands on it */
      zone.floor(X0, Z0, w, w, 0, (lx, lz) => { const m = Math.max(Math.abs(lx), Math.abs(lz)) / w; return m > k1 ? y0 + (y1 - y0) * (1 - m) / (1 - k1) : y1 + (tip - y1) * (1 - m / k1); }, true); }
  }
  /* ---- the trades' shields: one over each pier of the arcade, a colour and a gilt charge; pictures, never words ---- */
  if (fine) for (const s of [-1, 1]) for (let i = 1; i < BAYS; i++) { const x = pierX(i), z = s * (W + 0.1), y = Y + HH.band - 1.05, k = (i * 3 + (s > 0 ? 0 : 1)) % 5, col = [C.crimson, C.blue, C.green, C.ochre, 0x4a2a44][k], hw = 0.46;
    for (const [g, dz, hex, f] of [[1.18, 0, C.dress, SURF.plain], [1, 0.03, col, SURF.plain]]) { M.ink(hex, f, 0.03); const a = hw * g, zz = z + s * dz; Q([x - a, y - 0.1, zz], [x + a, y - 0.1, zz], [x + a, y + 0.62 * g, zz], [x - a, y + 0.62 * g, zz], [0, 0, s]); Q([x - a, y - 0.1, zz], [x + a, y - 0.1, zz], [x + a * 0.6, y - 0.55 * g, zz], [x - a * 0.6, y - 0.55 * g, zz], [0, 0, s]); T([x - a * 0.6, y - 0.55 * g, zz], [x + a * 0.6, y - 0.55 * g, zz], [x, y - 0.85 * g, zz], [0, 0, s]); }
    M.ink(C.gold, SURF.gilt, 0.02); const b = (u, v, hu, hv) => M.box(x + u, y + v, z + s * 0.05, hu, hv, 0.015);
    if (k === 0) { b(0, 0, 0.05, 0.42); b(0, 0.28, 0.24, 0.09); } else if (k === 1) { b(0, 0.05, 0.28, 0.1); b(0.25, 0.05, 0.05, 0.2); b(-0.12, 0.05, 0.1, 0.16); } else if (k === 2) { b(0, 0, 0.04, 0.42); for (const v of [0, 0.14, 0.28]) { b(-0.12, v, 0.07, 0.045); b(0.12, v, 0.07, 0.045); } } else if (k === 3) { b(0, -0.12, 0.2, 0.2); b(0, 0.16, 0.12, 0.08); b(0, 0.29, 0.17, 0.05); } else { b(0, 0.32, 0.2, 0.05); b(-0.17, 0.02, 0.04, 0.3); b(0.17, 0.02, 0.04, 0.3); b(0, -0.24, 0.2, 0.05); } }
  M.at(0, 0, 0, 0);
  if (!solid) return;

  /* ---------------- what is solid ---------------- */
  const sl = HH.go * HH.steps, drop = HH.step * HH.steps;
  zone.floor(X0, Z0, L, W, 0, Y);
  zone.box(X0, Z0, L, W, 0, Y - 4, Y - 0.04);
  /* the flight: a slope to walk, the stone under it in three */
  const f = zone.floor(X0, Z0 + W + sl / 2, L, sl / 2, 0, (lx, lz) => Y - drop * Math.min(1, Math.max(0, (lz + sl / 2 + HH.go * 0.5) / sl))); f.stair = true;
  for (let k = 0; k < 3; k++) zone.box(X0, Z0 + W + sl * (k + 0.5) / 3, L, sl / 6, 0, Y - 4, Y - drop * (k + 1) / 3 - 0.3);
  for (const e of [-1, 1]) { zone.box(X0 + e * (L - 0.7), Z0 + W + sl / 2, 0.7, sl / 2 + 0.1, 0, Y - 4, Y + 0.5); zone.floor(X0 + e * (L - 0.7), Z0 + W + sl / 2, 0.7, sl / 2 + 0.1, 0, Y + 0.55, true); }
  /* the piers, the columns, the rails across the end arches */
  for (const s of [-1, 1]) for (let i = 0; i <= BAYS; i++) zone.box(X0 + pierX(i), Z0 + s * pz, 0.62, HH.th / 2, 0, Y - 1, Y + HH.band);
  for (const e of [-1, 1]) { zone.box(X0 + e * (L - HH.th / 2), Z0, HH.th / 2, 0.8, 0, Y - 1, Y + HH.band);
    for (const k of [-1, 1]) { zone.box(X0 + e * (L - HH.th / 2), Z0 + k * 3, 0.2, 2.2, 0, Y - 1, Y + 1.1); zone.floor(X0 + e * (L - HH.th / 2), Z0 + k * 3, 0.28, 2.2, 0, Y + 1.13, true); } }
  for (let i = 1; i < BAYS; i++) zone.circle(X0 + pierX(i), Z0, 0.45, Y - 1, Y + 6.2);
  /* the upper hall, from the arches' crowns to the eaves; the frontispiece; and the roof: its slope to stand on, stone under it in slabs */
  zone.box(X0, Z0, L, W, 0, Y + 5.5, E);
  zone.box(X0, Z0 + W + 0.03, BAY / 2 - 0.25, 0.42, 0, Y + HH.band, E + 4.7); zone.floor(X0, Z0 + W - 0.18, BAY / 2 - 0.25, 0.42, 0, E + 0.3, true);
  const rf = zone.floor(X0, Z0, L + 0.1, we, 0, (lx, lz) => E + R * (1 - Math.abs(lz) / we));
  const N = 7; for (let k = 0; k < N - 1; k++) zone.box(X0, Z0, L, we * (1 - (k + 1) / N), 0, E + R * k / N - 0.1, E + R * (k + 1) / N - 0.05);
  return { floor: Y, eaves: E, ridge, roof: rf };
}

export function hall(zone, lamps) {
  const a = new Mesher(35462), at = draw(a, true, zone, lamps), near = a.mesh('ironhaven:lowtown:hall');
  const b = new Mesher(35463); draw(b, false, null, null); const far = b.mesh('ironhaven:lowtown:hall:far'); far.castShadow = false; far.visible = false;
  return { near, far, ...at, tris: { near: near.geometry.attributes.position.count / 3, far: far.geometry.attributes.position.count / 3 } };
}
