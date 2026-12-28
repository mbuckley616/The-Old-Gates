/* Ironhaven, piece 6: the inn (Session 3546; "an inn with a room to rent", docs/regions/ironhaven.md).
   The first great house inside the Lake Gate, east of the King's Way: its front on the street under the south wall,
   38 m long and three storeys under a steep slate roof, with a carriage arch through it to a yard, two gabled bays
   standing out over the street on oak brackets, a door up a flight of steps with a lantern over it, and a sign hung
   from an iron bracket (a picture: a gilt wheel on blue; its name is the story's and is not written anywhere).
   Behind: a timber gallery along the first floor over the yard, a stable range down the yard's east side, a wall
   round the rest and a back gate onto the middle street under an iron overthrow.
   A SHELL: doors shut, windows lit at night, nothing inside; no bed, no rest point, nobody.
   The arch and the yard are walked through; the roofs, the gallery, the walls' tops and the chimneys hold whoever
   lands on them. Two finishes, a mesh each. Every number is a first guess */
import { Mesher, SURF } from './kit.js';
import { cityY } from './ironhaven.js';
import { INN } from './ironhaven-lowtown-plan.js';
import { C, faces, archWall, bracket, lantern, standard } from './ironhaven-lowtown-draw.js';

/* the main range: its middle, half its length and depth; the carriage arch (local x, half its width); the yard and the stable range */
export const IN = { x: 57, z: -107, hx: 19, hz: 6, arch: -7, half: 2.1, door: 3.2, g: 4.8, f1: 3.6, f2: 3.4, rise: 6.2, over: 0.4,
  wing: { x: 72, z: -120.25, hx: 4, hz: 7.25, eaves: 6.4, rise: 3.3 }, yard: { x0: 38, x1: 68, z0: -127.5, z1: -113 }, wall: 2.9, gate: 50 };
const GLASS = 0x3a342c;

function draw(M, fine, zone, lamps) {
  const { Q, T } = faces(M), I = IN, Y = cityY(I.x, I.z - I.hz) + 0.12, E = Y + I.g + I.f1 + I.f2, we = I.hz + I.over, ridge = E + I.rise, solid = !!zone;
  const G0 = (z) => cityY(I.x, z);   /* the land, which is level east to west */
  M.at(I.x, 0, I.z, 0);
  /* a window in a wall that looks along z (s = +1 south, -1 north): a surround, the lit glass, a mullion and a transom */
  const win = (x, y0, y1, hw, z, s, bars = 1) => {
    M.ink(GLASS, SURF.window, 0.1); Q([x - hw, y0, z + s * 0.07], [x + hw, y0, z + s * 0.07], [x + hw, y1, z + s * 0.07], [x - hw, y1, z + s * 0.07], [0, 0, s]);
    if (!fine) return;
    M.ink(C.dress2, SURF.plain, 0.03).box(x, y1 + 0.13, z + s * 0.06, hw + 0.2, 0.13, 0.1).box(x, y0 - 0.09, z + s * 0.08, hw + 0.22, 0.08, 0.13);
    for (const e of [-1, 1]) M.box(x + e * (hw + 0.08), (y0 + y1) / 2, z + s * 0.05, 0.08, (y1 - y0) / 2, 0.08);
    M.ink(C.dress, SURF.plain, 0.03); for (let k = 1; k <= bars; k++) M.box(x - hw + 2 * hw * k / (bars + 1), (y0 + y1) / 2, z + s * 0.09, 0.045, (y1 - y0) / 2, 0.03);
    M.box(x, y0 + (y1 - y0) * 0.62, z + s * 0.09, hw, 0.04, 0.03);
  };
  /* the same in a wall that looks along x */
  const winX = (z, y0, y1, hw, x, s) => { M.ink(GLASS, SURF.window, 0.1); Q([x + s * 0.07, y0, z - hw], [x + s * 0.07, y0, z + hw], [x + s * 0.07, y1, z + hw], [x + s * 0.07, y1, z - hw], [s, 0, 0]);
    if (fine) { M.ink(C.dress2, SURF.plain, 0.03).box(x + s * 0.06, y1 + 0.13, z, 0.1, 0.13, hw + 0.2).box(x + s * 0.08, y0 - 0.09, z, 0.13, 0.08, hw + 0.22); M.ink(C.dress, SURF.plain, 0.03).box(x + s * 0.09, (y0 + y1) / 2, z, 0.03, (y1 - y0) / 2, 0.045); } };

  /* ---------------- THE MAIN RANGE ---------------- */
  const ax0 = I.arch - I.half, ax1 = I.arch + I.half, ys = Y + 2.3, low = Y - 2.4;
  /* the ground storey: the walls either side of the arch, the passage's two sides, the wall over it front and back */
  M.ink(C.stone2, SURF.stone, 0.06);
  for (const [x0, x1] of [[-I.hx, ax0], [ax1, I.hx]]) M.box((x0 + x1) / 2, (low + Y + I.g) / 2, 0, (x1 - x0) / 2, (Y + I.g - low) / 2, I.hz, 0, 0.82, 3);
  if (fine) for (const s of [-1, 1]) archWall(M, { x0: ax0 - 0.001, x1: ax1 + 0.001, zc: s * (I.hz - 0.5), th: 1.0, y0: low, y1: Y + I.g, xc: I.arch, half: I.half - 0.02, ys, out: s, n: 10, ink: C.stone2, ringW: 0.5 });
  else { M.ink(C.dark, SURF.plain, 0.02); for (const s of [-1, 1]) M.box(I.arch, (low + ys + 1.6) / 2, s * (I.hz - 0.02), I.half, (ys + 1.6 - low) / 2, 0.04); }
  M.ink(C.under, SURF.stone, 0.05); Q([ax0, Y + I.g - 0.4, -I.hz + 1], [ax1, Y + I.g - 0.4, -I.hz + 1], [ax1, Y + I.g - 0.4, I.hz - 1], [ax0, Y + I.g - 0.4, I.hz - 1], [0, -1, 0], 0.7, 0.7, 0.7, 0.7);
  /* the passage's paving, on the land's own slope, and the forecourt's flags as far as the street */
  { const zs = I.hz + 6.2; for (let k = 0; k < 5; k++) { const z0 = -I.hz - 0.5 + (2 * I.hz + 1) * k / 5, z1 = -I.hz - 0.5 + (2 * I.hz + 1) * (k + 1) / 5; M.ink(C.sett[k % 3], SURF.stone, 0.06); Q([ax0, G0(I.z + z0) + 0.09, z0], [ax1, G0(I.z + z0) + 0.09, z0], [ax1, G0(I.z + z1) + 0.09, z1], [ax0, G0(I.z + z1) + 0.09, z1], [0, 1, 0]); }
    for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) { const x0 = -I.hx - 1 + (2 * I.hx + 2) * i / 10, x1 = -I.hx - 1 + (2 * I.hx + 2) * (i + 1) / 10, z0 = I.hz + (zs - I.hz) * j / 2, z1 = I.hz + (zs - I.hz) * (j + 1) / 2; M.ink(C.flag[(i + j) % 2 ? 0 : 2], SURF.slab, 0.07); Q([x0, G0(I.z + z0) + 0.1, z0], [x1, G0(I.z + z0) + 0.1, z0], [x1, G0(I.z + z1) + 0.1, z1], [x0, G0(I.z + z1) + 0.1, z1], [0, 1, 0]); } }
  /* the upper storeys: a lighter stone, a string course at each floor, a cornice */
  M.ink(C.stone, SURF.stone, 0.06).box(0, (Y + I.g + E) / 2, 0, I.hx, (E - Y - I.g) / 2, I.hz, 0, 0.95, 3);
  M.ink(C.dress, SURF.plain, 0.03).box(0, Y + I.g, 0, I.hx + 0.12, 0.14, I.hz + 0.12).box(0, E - 0.16, 0, I.hx + 0.24, 0.16, I.hz + 0.24);
  if (fine) { M.ink(C.dress2, SURF.plain, 0.03).box(0, Y + I.g + I.f1, 0, I.hx + 0.08, 0.09, I.hz + 0.08).box(0, Y + 0.05, I.hz + 0.06, I.hx, 0.12, 0.08);
    /* quoins at the corners */
    /* dressed stones up each corner, long and short in turn, round both its faces and standing 4 cm out of each */
    for (const ex of [-1, 1]) for (const ez of [-1, 1]) for (let k = 0; k < 14; k++) { const qx = k % 2 ? 0.5 : 0.3, qz = k % 2 ? 0.3 : 0.5; M.ink(k % 2 ? C.dress : C.dress2, SURF.plain, 0.03).box(ex * (I.hx + 0.04 - qx), Y + 0.5 + k * 0.82, ez * (I.hz + 0.04 - qz), qx, 0.395, qz); } }

  /* the front's windows: the ground storey's tall, the two above in rows; none where the arch, the door and the two bays are */
  const BAYS = [I.arch, 11], bayHW = 3.3;
  const clear = (x, hw) => Math.abs(x - I.arch) > I.half + hw + 0.5 && Math.abs(x - I.door) > 1.4 + hw;
  for (const x of [-16, -12.4, 7.6, 11, 14.4, 17]) if (clear(x, 0.75)) win(x, Y + 1.2, Y + 3.7, x === 11 ? 1.1 : 0.75, I.hz, 1, x === 11 ? 2 : 1);
  for (const [y0, y1] of [[Y + I.g + 0.95, Y + I.g + 2.85], [Y + I.g + I.f1 + 0.85, Y + I.g + I.f1 + 2.6]]) for (let x = -16.5; x <= 16.6; x += 3.3) if (BAYS.every((b) => Math.abs(x - b) > bayHW + 0.8)) win(x, y0, y1, 0.62, I.hz, 1);
  /* the back, over the yard: doors onto the gallery and windows */
  for (let x = -16.5; x <= 9; x += 3.4) { if (Math.abs(x - I.arch) > I.half + 1.3) win(x, Y + 1.3, Y + 3.5, 0.7, -I.hz, -1); win(x, Y + I.g + I.f1 + 0.85, Y + I.g + I.f1 + 2.6, 0.62, -I.hz, -1);
    if (fine) { M.ink(C.oak2, SURF.wood, 0.06).box(x, Y + I.g + 1.2, -I.hz - 0.05, 0.55, 1.1, 0.05); } }
  /* the west end: a blank gable to the lane, three windows and a chimney breast */
  for (const [y0, y1] of [[Y + I.g + 0.95, Y + I.g + 2.85], [Y + I.g + I.f1 + 0.85, Y + I.g + I.f1 + 2.6]]) for (const z of [-3, 3]) winX(z, y0, y1, 0.62, -I.hx, -1);
  for (const z of [-3, 3]) winX(z, Y + I.g + I.f1 + 0.85, Y + I.g + I.f1 + 2.6, 0.62, I.hx, 1);

  /* ---- the two gabled bays: out over the street on oak brackets, a great window in each floor, a gable of their own ---- */
  for (const bx of BAYS) {
    const out = 1.1, z = I.hz + out, by = Y + I.g - 0.1, bt = E + 0.5, rr = 3.6;
    M.ink(C.lime, SURF.plaster, 0.04).box(bx, (by + bt) / 2, I.hz + out / 2, bayHW, (bt - by) / 2, out / 2 + 0.02, 0, 0.95);
    /* its oak frame: posts, rails, and braces under the windows */
    if (fine) { M.ink(C.oak2, SURF.wood, 0.06); for (const x of [-1, -0.77, 0.77, 1]) M.box(bx + x * (bayHW - 0.1), (by + bt) / 2, z + 0.03, 0.11, (bt - by) / 2, 0.04); for (const y of [by + 0.12, Y + I.g + 0.5, Y + I.g + I.f1 + 0.42, bt - 0.1]) M.box(bx, y, z + 0.035, bayHW, 0.1, 0.04); for (const e of [-1, 1]) for (const y of [by + 0.3, Y + I.g + I.f1 - 0.35]) M.box(bx + e * 1.2, y, z + 0.03, 0.08, 0.28, 0.035).box(bx + e * 0.4, y, z + 0.03, 0.08, 0.28, 0.035);
      for (const e of [-1, 1]) for (const y of [by, (by + bt) / 2, bt - 0.1]) M.box(bx + e * (bayHW + 0.02), y, I.hz + out / 2, 0.05, 0.1, out / 2); }
    M.ink(C.dress, SURF.plain, 0.03).box(bx, by - 0.1, I.hz + out / 2, bayHW + 0.12, 0.14, out / 2 + 0.12).box(bx, Y + I.g + I.f1, I.hz + out / 2, bayHW + 0.08, 0.09, out / 2 + 0.1);
    /* the brackets under it */
    for (const e of [-1, -0.34, 0.34, 1]) { const x = bx + e * (bayHW - 0.3); M.ink(C.oak2, SURF.wood, 0.05); Q([x - 0.14, by - 0.2, I.hz], [x + 0.14, by - 0.2, I.hz], [x + 0.14, by - 0.2, z], [x - 0.14, by - 0.2, z], [0, 1, 0]);
      for (const k of [-1, 1]) T([x + k * 0.14, by - 0.2, I.hz], [x + k * 0.14, by - 0.2, z - 0.05], [x + k * 0.14, by - 1.3, I.hz], [k, 0, 0]);
      Q([x - 0.14, by - 1.3, I.hz], [x + 0.14, by - 1.3, I.hz], [x + 0.14, by - 0.2, z - 0.05], [x - 0.14, by - 0.2, z - 0.05], [0, -1, 1]); }
    win(bx, Y + I.g + 0.8, Y + I.g + 2.95, 2.3, z, 1, 3); win(bx, Y + I.g + I.f1 + 0.75, Y + I.g + I.f1 + 2.7, 2.3, z, 1, 3);
    /* its gable: stone, a small lit window, and a slate roof running back into the main roof */
    M.ink(C.lime, SURF.plaster, 0.04); T([bx - bayHW, bt, z], [bx + bayHW, bt, z], [bx, bt + rr, z], [0, 0, 1], 0.95, 0.95, 1);
    if (fine) { M.ink(C.oak2, SURF.wood, 0.05); for (const e of [-1, 1]) { const w = 0.16, A = [bx + e * (bayHW + 0.1), bt - 0.1, z + 0.06], B = [bx, bt + rr, z + 0.06]; Q(A, B, [B[0], B[1] - w * 1.8, B[2]], [A[0] - e * w * 1.8, A[1], A[2]], [0, 0, 1]); } M.box(bx, bt + 2.35, z + 0.04, 0.08, 0.75, 0.03).box(bx, bt + 1.85, z + 0.045, 1.5, 0.08, 0.03); }
    M.ink(GLASS, SURF.window, 0.1).box(bx, bt + 1.15, z + 0.02, 0.4, 0.55, 0.03); if (fine) M.ink(C.dress2, SURF.plain, 0.03).box(bx, bt + 0.52, z + 0.05, 0.55, 0.06, 0.08);
    const back = -0.2;   /* where its ridge meets the main roof's slope */
    for (const e of [-1, 1]) { M.ink(e > 0 ? C.slate : C.slate2, SURF.slab, 0.08); Q([bx + e * (bayHW + 0.3), bt - 0.25, z + 0.3], [bx, bt + rr + 0.05, z + 0.3], [bx, bt + rr + 0.05, back], [bx + e * (bayHW + 0.3), bt - 0.25, I.hz - 0.4], [e, 1, 0], 0.9, 1, 1, 0.9); }
    M.ink(C.lead, SURF.plain, 0.03).box(bx, bt + rr + 0.08, (z + back) / 2, 0.12, 0.08, (z - back) / 2 + 0.2);
    if (fine) M.ink(C.iron, SURF.plain, 0.02).box(bx, bt + rr + 0.7, z + 0.2, 0.03, 0.6, 0.03);
    if (solid) { zone.box(I.x + bx, I.z + I.hz + out / 2, bayHW, out / 2 + 0.02, 0, by - 0.25, bt); zone.box(I.x + bx, I.z + I.hz + out / 2, bayHW * 0.5, out / 2, 0, bt, bt + rr * 0.5);
      zone.floor(I.x + bx, I.z + (z + 0.3 + back) / 2, bayHW + 0.3, (z + 0.3 - back) / 2, 0, (lx) => bt - 0.25 + (rr + 0.3) * (1 - Math.abs(lx) / (bayHW + 0.3))); }
  }

  /* ---- the door: a flight up to it between two cheek walls, oak leaves with iron straps, a hood, a lantern ---- */
  { const x = I.door, n = 8, go = 0.34, rise = (Y - G0(I.z + I.hz + n * go)) / n, hw = 1.5;
    for (let k = 0; k < n; k++) { const top = Y - rise * (k + 1) + 0.02; M.ink(k % 2 ? C.dress2 : C.dress, SURF.stone, 0.04).box(x, (top + low) / 2, I.hz + go * (k + 0.5), hw, (top - low) / 2, go / 2, 0, 0.8, 2); }
    for (const e of [-1, 1]) { M.ink(C.stone2, SURF.stone, 0.05).box(x + e * (hw + 0.25), (Y + 0.75 + low) / 2, I.hz + n * go / 2, 0.25, (Y + 0.75 - low) / 2, n * go / 2 + 0.15); M.ink(C.dress, SURF.plain, 0.03).box(x + e * (hw + 0.25), Y + 0.8, I.hz + n * go / 2, 0.32, 0.06, n * go / 2 + 0.22);
      if (solid) { zone.box(I.x + x + e * (hw + 0.25), I.z + I.hz + n * go / 2, 0.25, n * go / 2 + 0.15, 0, low, Y + 0.8); zone.floor(I.x + x + e * (hw + 0.25), I.z + I.hz + n * go / 2, 0.32, n * go / 2 + 0.22, 0, Y + 0.86, true); } }
    M.ink(C.dress2, SURF.plain, 0.03).box(x, Y + 1.55, I.hz + 0.05, 1.15, 1.6, 0.1); M.ink(C.oak, SURF.wood, 0.08).box(x, Y + 1.4, I.hz + 0.1, 0.9, 1.4, 0.08);
    if (fine) { M.ink(C.iron, SURF.plain, 0.02); for (const y of [0.5, 1.4, 2.3]) M.box(x, Y + y, I.hz + 0.19, 0.86, 0.045, 0.012); M.box(x, Y + 1.4, I.hz + 0.19, 0.012, 1.4, 0.012); M.box(x + 0.2, Y + 1.35, I.hz + 0.22, 0.07, 0.07, 0.03);
      /* a stone hood on two corbels */
      M.ink(C.dress, SURF.plain, 0.03).box(x, Y + 3.35, I.hz + 0.45, 1.45, 0.1, 0.5); for (const e of [-1, 1]) M.box(x + e * 1.2, Y + 3.0, I.hz + 0.25, 0.14, 0.26, 0.25); }
    bracket(M, x - 1.75, Y + 3.2, I.hz + 0.05, 0, 1, 0.75, null, fine, 1.5);
    if (lamps) lamps.push({ x: I.x + x - 1.75, y: Y + 2.7, z: I.z + I.hz + 0.8, big: true });
    if (solid) { const f = zone.floor(I.x + x, I.z + I.hz + n * go / 2, hw, n * go / 2, 0, (lx, lz) => Y - rise * n * Math.min(1, Math.max(0, (lz + n * go / 2 + go * 0.5) / (n * go)))); f.stair = true;
      for (let k = 0; k < 2; k++) zone.box(I.x + x, I.z + I.hz + n * go * (k + 0.5) / 2, hw, n * go / 4, 0, low, Y - rise * n * (k + 1) / 2 - 0.3); }
  }

  /* ---- the sign: an iron bracket out over the street, a board hung from it, a gilt wheel on blue on both its faces ---- */
  { const x = I.arch + I.half + 1.9, y = Y + I.g + 2.0, r = 2.5, z0 = I.hz, cz = z0 + r - 0.85, cy = y - 1.15;
    M.ink(C.iron, SURF.plain, 0.02).box(x, y, z0 + r / 2, 0.045, 0.045, r / 2);
    if (fine) { Q([x - 0.03, y - 1.2, z0], [x + 0.03, y - 1.2, z0], [x + 0.03, y - 0.05, z0 + r * 0.75], [x - 0.03, y - 0.05, z0 + r * 0.75], [0, -1, 1]); Q([x - 0.03, y - 1.2, z0], [x + 0.03, y - 1.2, z0], [x + 0.03, y - 0.05, z0 + r * 0.75], [x - 0.03, y - 0.05, z0 + r * 0.75], [0, 1, -1]);
      for (const e of [-1, 1]) M.box(x, y - 0.2, cz + e * 0.6, 0.015, 0.16, 0.015); M.drum(x, y + 0.05, z0 + r, 0.07, 0, 0.3, 4, false); }
    M.ink(C.oak2, SURF.wood, 0.05).box(x, cy, cz, 0.06, 0.86, 0.8);
    for (const e of [-1, 1]) { const xf = x + e * 0.065; M.ink(C.blue, SURF.plain, 0.03); Q([xf, cy - 0.76, cz - 0.7], [xf, cy - 0.76, cz + 0.7], [xf, cy + 0.76, cz + 0.7], [xf, cy + 0.76, cz - 0.7], [e, 0, 0]);
      M.ink(C.gold, SURF.gilt, 0.02); const p = (a, rr) => [xf + e * 0.012, cy + rr * Math.cos(a), cz + rr * Math.sin(a)], seg = fine ? 12 : 6;
      for (let k = 0; k < seg; k++) { const a0 = 6.2832 * k / seg, a1 = 6.2832 * (k + 1) / seg; Q(p(a0, 0.44), p(a1, 0.44), p(a1, 0.55), p(a0, 0.55), [e, 0, 0]); }
      if (fine) { for (let k = 0; k < 4; k++) { const a = Math.PI * k / 4, c = Math.cos(a), s = Math.sin(a), w = 0.03; Q([xf + e * 0.012, cy - 0.46 * c + w * s, cz - 0.46 * s - w * c], [xf + e * 0.012, cy + 0.46 * c + w * s, cz + 0.46 * s - w * c], [xf + e * 0.012, cy + 0.46 * c - w * s, cz + 0.46 * s + w * c], [xf + e * 0.012, cy - 0.46 * c - w * s, cz - 0.46 * s + w * c], [e, 0, 0]); }
        for (let k = 0; k < 8; k++) T(p(6.2832 * k / 8, 0.11), p(6.2832 * (k + 1) / 8, 0.11), [xf + e * 0.014, cy, cz], [e, 0, 0]); } }
    if (solid) { zone.box(I.x + x, I.z + cz, 0.08, 0.8, 0, cy - 0.86, cy + 0.86); zone.floor(I.x + x, I.z + z0 + r / 2, 0.15, r / 2, 0, y + 0.05, true); }
  }
  /* a lamp standard either side of the arch, a mounting block and a horse trough on the forecourt */
  for (const e of [-1, 1]) standard(M, I.arch + e * (I.half + 0.75), G0(I.z + I.hz + 1.6) + 0.1, I.hz + 1.6, 3.6, lamps ? { push: (l) => lamps.push({ x: I.x + l.x, y: l.y, z: I.z + l.z }) } : null, zone ? { circle: (x, z, r, y0, y1) => zone.circle(I.x + x, I.z + z, r, y0, y1) } : null, fine);
  { const gz = I.hz + 2.2, gy = G0(I.z + gz) + 0.1;
    M.ink(C.dress2, SURF.stone, 0.05).box(-13, gy + 0.3, gz, 0.9, 0.34, 0.5).box(-13.45, gy + 0.72, gz, 0.45, 0.14, 0.5);
    M.ink(C.stone3, SURF.stone, 0.05).box(15, gy + 0.36, gz + 0.4, 1.6, 0.4, 0.55); M.ink(0x2c4a4c, SURF.plain, 0.02).box(15, gy + 0.72, gz + 0.4, 1.4, 0.03, 0.38);
    if (solid) { zone.box(I.x - 13, I.z + gz, 0.9, 0.5, 0, gy - 1, gy + 0.64); zone.floor(I.x - 13, I.z + gz, 0.9, 0.5, 0, gy + 0.66, true); zone.box(I.x + 15, I.z + gz + 0.4, 1.6, 0.55, 0, gy - 1, gy + 0.76); zone.floor(I.x + 15, I.z + gz + 0.4, 1.6, 0.55, 0, gy + 0.78, true); } }

  /* ---- the main roof: slate in courses, gable ends with their copings, a lead ridge, dormers, three chimney stacks ---- */
  { const cols = fine ? 10 : 1, rows = fine ? 4 : 1, x0 = -I.hx - 0.25, x1 = I.hx + 0.25;
    for (const s of [-1, 1]) for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const xa = x0 + (x1 - x0) * i / cols, xb = x0 + (x1 - x0) * (i + 1) / cols, ta = j / rows, tb = (j + 1) / rows;
      M.ink((i + j) % 2 ? C.slate : C.slate2, SURF.slab, 0.09); Q([xa, E + I.rise * ta, s * we * (1 - ta)], [xb, E + I.rise * ta, s * we * (1 - ta)], [xb, E + I.rise * tb, s * we * (1 - tb)], [xa, E + I.rise * tb, s * we * (1 - tb)], [0, 1, s], 0.9, 0.9, 1, 1); }
    for (const e of [-1, 1]) { M.ink(C.stone, SURF.stone, 0.06); T([e * I.hx, E, -I.hz], [e * I.hx, E, I.hz], [e * I.hx, ridge - 0.3, 0], [e, 0, 0], 0.95, 0.95, 1);
      M.ink(C.dress, SURF.plain, 0.03); for (const s of [-1, 1]) Q([e * (I.hx + 0.28), E - 0.05, s * (we + 0.05)], [e * (I.hx - 0.28), E - 0.05, s * (we + 0.05)], [e * (I.hx - 0.28), ridge + 0.14, 0], [e * (I.hx + 0.28), ridge + 0.14, 0], [0, 1, s]); }
    M.ink(C.lead, SURF.plain, 0.03).box(0, ridge + 0.06, 0, I.hx, 0.1, 0.18);
    if (fine) for (const x of [-15.5, -1.5, 2.4, 17]) { const t = 0.36, zc = we * (1 - t), yb = E + I.rise * t;
      M.ink(C.stone3, SURF.stone, 0.05).box(x, yb + 0.6, zc + 0.45, 0.7, 0.8, 0.6); M.ink(GLASS, SURF.window, 0.1).box(x, yb + 0.7, zc + 1.06, 0.42, 0.5, 0.02); M.ink(C.slate, SURF.slab, 0.06).roof(x, yb + 1.4, zc + 0.3, 1.0, 0.86, 0.75, Math.PI / 2, C.stone3);
      if (solid) { zone.box(I.x + x, I.z + zc + 0.3, 0.74, 0.95, 0, yb - 0.4, yb + 1.4); zone.floor(I.x + x, I.z + zc + 0.3, 0.86, 1.0, 0, (lx) => yb + 1.4 + 0.75 * (1 - Math.abs(lx) / 0.86), true); } }
    for (const [x, z] of [[-I.hx + 0.9, 0], [-3.6, -1.6], [I.hx - 0.9, 0]]) { const yb = E + I.rise * (1 - Math.abs(z) / we) - 0.6, top = ridge + 2.6;
      M.ink(C.stone2, SURF.stone, 0.05).box(x, (yb + top) / 2, z, 0.85, (top - yb) / 2, 1.3); M.ink(C.dress, SURF.plain, 0.03).box(x, top + 0.08, z, 0.98, 0.1, 1.43);
      for (const k of [-0.75, 0, 0.75]) M.ink(0x7a4a36, SURF.plain, 0.05).drum(x, top + 0.18, z + k, 0.2, 0.16, 0.55, 6, true);
      if (solid) { zone.box(I.x + x, I.z + z, 0.85, 1.3, 0, yb, top + 0.18); zone.floor(I.x + x, I.z + z, 0.98, 1.43, 0, top + 0.2, true); } }
  }

  /* ---------------- THE GALLERY over the yard: a timber deck along the back at the first floor, posts, a rail, a slate pentice ---- */
  { const gz0 = -I.hz, gz1 = -I.hz - 1.9, gy = Y + I.g, x0 = -I.hx + 0.2, x1 = 11, top = gy + 2.75;
    /* its stair: so many steps as bring it down to the yard's own slope, which climbs to meet it */
    const STAIR = { x: 8.6, go: 0.36, rise: 0.3, n: 1 }; while (gy - STAIR.rise * (STAIR.n + 1) > G0(I.z + gz1 - STAIR.go * (STAIR.n + 1)) + 0.1) STAIR.n++;
    M.ink(C.board, SURF.wood, 0.08).box((x0 + x1) / 2, gy - 0.08, (gz0 + gz1) / 2, (x1 - x0) / 2, 0.08, 0.95);
    M.ink(C.slate2, SURF.slab, 0.08); Q([x0 - 0.2, top + 0.9, gz0], [x1 + 0.2, top + 0.9, gz0], [x1 + 0.2, top, gz1 - 0.35], [x0 - 0.2, top, gz1 - 0.35], [0, 1, -1], 1, 1, 0.9, 0.9);
    M.ink(C.oak2, SURF.wood, 0.06).box((x0 + x1) / 2, top - 0.1, gz1 + 0.1, (x1 - x0) / 2, 0.1, 0.1);
    const RAIL = [[x0, STAIR.x - 0.9], [STAIR.x + 0.9, x1]];   /* the rail, open where the stair leaves the deck */
    for (const [a, b] of RAIL) M.box((a + b) / 2, gy + 1.0, gz1 + 0.1, (b - a) / 2, 0.05, 0.06);
    for (let x = x0 + 0.15; x <= x1 + 0.01; x += (x1 - x0 - 0.3) / 8) { if (Math.abs(x - I.arch) < I.half - 0.2) { M.ink(C.oak2, SURF.wood, 0.06).box(x, (gy + top) / 2, gz1 + 0.1, 0.1, (top - gy) / 2, 0.1); continue; }
      const gnd = G0(I.z + gz1) - 0.3; M.ink(C.oak2, SURF.wood, 0.06).box(x, (gnd + top) / 2, gz1 + 0.1, 0.11, (top - gnd) / 2, 0.11);
      if (fine) { T([x, gy - 0.2, gz1 + 0.1], [x + 0.7, gy - 0.2, gz1 + 0.1], [x, gy - 0.9, gz1 + 0.1], [0, 0, -1]); T([x, gy - 0.2, gz1 + 0.1], [x - 0.7, gy - 0.2, gz1 + 0.1], [x, gy - 0.9, gz1 + 0.1], [0, 0, -1]); T([x, gy - 0.2, gz1 + 0.1], [x + 0.7, gy - 0.2, gz1 + 0.1], [x, gy - 0.9, gz1 + 0.1], [0, 0, 1]); T([x, gy - 0.2, gz1 + 0.1], [x - 0.7, gy - 0.2, gz1 + 0.1], [x, gy - 0.9, gz1 + 0.1], [0, 0, 1]); }
      if (solid) zone.circle(I.x + x, I.z + gz1 + 0.1, 0.14, gnd, top); }
    if (fine) { M.ink(C.oak, SURF.wood, 0.06); for (let x = x0 + 0.4; x < x1; x += 0.42) if (Math.abs(x - STAIR.x) > 0.9) M.box(x, gy + 0.5, gz1 + 0.1, 0.03, 0.5, 0.03, 0, 1, 3);
      /* a stair up to it from the yard, at its east end */
      /* a stair down from it into the yard, at its east end */
      for (let k = 0; k < STAIR.n; k++) { const sy = gy - STAIR.rise * (k + 1), sz = gz1 - STAIR.go * (k + 0.5); M.ink(C.board, SURF.wood, 0.07).box(STAIR.x, sy + 0.14, sz, 0.8, 0.05, STAIR.go / 2 + 0.02); if (k % 3 === 2) M.ink(C.oak2, SURF.wood, 0.06).box(STAIR.x - 0.8, (sy + G0(I.z + sz) - 0.3) / 2, sz, 0.07, (sy - G0(I.z + sz) + 0.3) / 2, 0.07); } }
    for (const [lx, lz] of [[-12, gz1 + 0.5], [3, gz1 + 0.5]]) { M.ink(C.iron, SURF.plain, 0.02).box(lx, top - 0.35, lz, 0.02, 0.25, 0.02); lantern(M, lx, top - 0.6, lz, 1.3, fine); if (lamps) lamps.push({ x: I.x + lx, y: top - 1.0, z: I.z + lz }); }
    if (solid) { zone.floor(I.x + (x0 + x1) / 2, I.z + (gz0 + gz1) / 2, (x1 - x0) / 2, 0.95, 0, gy); for (const [a, b] of RAIL) zone.box(I.x + (a + b) / 2, I.z + gz1 + 0.1, (b - a) / 2, 0.08, 0, gy - 0.16, gy + 1.05);
      zone.floor(I.x + (x0 + x1) / 2, I.z + (gz0 + gz1 - 0.35) / 2, (x1 - x0) / 2 + 0.2, 1.13, 0, (lx, lz) => top + 0.9 * (lz + 1.13) / 2.26);
      const len = STAIR.n * STAIR.go, f = zone.floor(I.x + STAIR.x, I.z + gz1 - len / 2, 0.8, len / 2, 0, (lx, lz) => gy - STAIR.rise * STAIR.n * Math.min(1, Math.max(0, (len / 2 - lz + STAIR.go * 0.5) / len))); f.stair = true; }
  }

  /* ---------------- THE STABLE RANGE down the yard's east side ---------------- */
  { const Wg = I.wing, wx = Wg.x - I.x, wz = Wg.z - I.z, Yw = cityY(Wg.x, Wg.z - Wg.hz) + 0.1, Ew = Yw + Wg.eaves, lowW = G0(Wg.z + Wg.hz) - 1.2, wwe = Wg.hx + 0.35;
    M.ink(C.stone2, SURF.stone, 0.06).box(wx, (lowW + Ew) / 2, wz, Wg.hx, (Ew - lowW) / 2, Wg.hz, 0, 0.9, 3);
    M.ink(C.dress, SURF.plain, 0.03).box(wx, Ew - 0.12, wz, Wg.hx + 0.14, 0.12, Wg.hz + 0.14);
    /* three stable doors under round heads on the yard's side, the hay loft's door over the middle one and its hoist */
    for (const k of [-1, 0, 1]) { const z = wz + k * 4.4, x = wx - Wg.hx - 0.04, gy = G0(I.z + z) + 0.05;
      M.ink(C.oak, SURF.wood, 0.08).box(x, gy + 1.25, z, 0.05, 1.25, 1.2);
      const seg = fine ? 6 : 3; for (let i = 0; i < seg; i++) { const a0 = -Math.PI / 2 + Math.PI * i / seg, a1 = a0 + Math.PI / seg, p = (a, r) => [x - 0.05, gy + 2.5 + r * Math.cos(a), z + r * Math.sin(a)]; M.ink(C.oak, SURF.wood, 0.08); T([x - 0.05, gy + 2.5, z], p(a0, 1.2), p(a1, 1.2), [-1, 0, 0]); if (fine) { M.ink(i % 2 ? C.dress : C.dress2, SURF.plain, 0.03); Q(p(a0, 1.2), p(a1, 1.2), p(a1, 1.55), p(a0, 1.55), [-1, 0, 0]); } }
      if (fine) { M.ink(C.iron, SURF.plain, 0.02).box(x - 0.06, gy + 0.8, z, 0.012, 0.04, 1.1).box(x - 0.06, gy + 2.0, z, 0.012, 0.04, 1.1).box(x - 0.06, gy + 1.6, z, 0.012, 1.6, 0.02); } }
    M.ink(C.oak2, SURF.wood, 0.07).box(wx - Wg.hx - 0.04, Yw + 4.9, wz, 0.05, 0.8, 0.7); if (fine) { M.ink(C.oak2, SURF.wood, 0.05).box(wx - Wg.hx - 0.7, Ew - 0.3, wz, 0.7, 0.09, 0.09); M.ink(C.iron, SURF.plain, 0.02).box(wx - Wg.hx - 1.3, Ew - 1.0, wz, 0.02, 0.6, 0.02); }
    for (const k of [-1, 1]) winX(wz + k * 4.4, Yw + 4.3, Yw + 5.5, 0.5, wx - Wg.hx, -1);
    for (const k of [-1, 0, 1]) winX(wz + k * 4.4, Yw + 3.9, Yw + 5.3, 0.5, wx + Wg.hx, 1);
    /* its roof, ridge north to south; the north gable */
    for (const e of [-1, 1]) for (let j = 0; j < (fine ? 3 : 1); j++) { const n = fine ? 3 : 1, z0 = wz - Wg.hz - 0.3 + (2 * Wg.hz + 0.3) * j / n, z1 = wz - Wg.hz - 0.3 + (2 * Wg.hz + 0.3) * (j + 1) / n; M.ink((j + (e > 0 ? 1 : 0)) % 2 ? C.slate : C.slate2, SURF.slab, 0.09); Q([wx + e * wwe, Ew, z0], [wx + e * wwe, Ew, z1], [wx, Ew + Wg.rise, z1], [wx, Ew + Wg.rise, z0], [e, 1, 0], 0.9, 0.9, 1, 1); }
    M.ink(C.stone2, SURF.stone, 0.06); T([wx - Wg.hx, Ew, wz - Wg.hz], [wx + Wg.hx, Ew, wz - Wg.hz], [wx, Ew + Wg.rise - 0.1, wz - Wg.hz], [0, 0, -1], 0.95, 0.95, 1);
    M.ink(C.lead, SURF.plain, 0.03).box(wx, Ew + Wg.rise + 0.05, wz - 0.1, 0.15, 0.08, Wg.hz + 0.2);
    if (solid) { zone.box(Wg.x, Wg.z, Wg.hx, Wg.hz, 0, lowW, Ew); zone.floor(Wg.x, Wg.z - 0.15, wwe, Wg.hz + 0.15, 0, (lx) => Ew + Wg.rise * (1 - Math.abs(lx) / wwe));
      for (let k = 0; k < 3; k++) zone.box(Wg.x, Wg.z, wwe * (1 - (k + 1) / 4), Wg.hz, 0, Ew + Wg.rise * k / 4 - 0.1, Ew + Wg.rise * (k + 1) / 4 - 0.05); }
  }

  /* ---------------- THE YARD: setts on the land, a wall round it, the back gate under an iron overthrow, what stands in it ---------------- */
  { const Yd = I.yard, x0 = Yd.x0 - I.x, x1 = Yd.x1 - I.x, z0 = Yd.z0 - I.z, z1 = Yd.z1 - I.z, gx = I.gate - I.x, gh = 2.2;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const xa = x0 + (x1 - x0) * i / 6, xb = x0 + (x1 - x0) * (i + 1) / 6, za = z0 - 0.4 + (z1 - z0 + 0.4) * j / 3, zb = z0 - 0.4 + (z1 - z0 + 0.4) * (j + 1) / 3; M.ink(C.sett[(i + j) % 3], SURF.stone, 0.07); Q([xa, G0(I.z + za) + 0.08, za], [xb, G0(I.z + za) + 0.08, za], [xb, G0(I.z + zb) + 0.08, zb], [xa, G0(I.z + zb) + 0.08, zb], [0, 1, 0]); }
    /* a wall as a run of lengths, each level, stepping with the ground: [x0, z0, x1, z1] */
    const wall = (ax, az, bx, bz) => { const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 4.6));
      for (let k = 0; k < n; k++) { const xa = ax + (bx - ax) * k / n, za = az + (bz - az) * k / n, xb = ax + (bx - ax) * (k + 1) / n, zb = az + (bz - az) * (k + 1) / n, g = Math.max(G0(I.z + za), G0(I.z + zb)), lo = Math.min(G0(I.z + za), G0(I.z + zb)) - 0.6, top = g + I.wall, hx = Math.abs(xb - xa) / 2 + 0.3, hz = Math.abs(zb - za) / 2 + 0.3;
        M.ink(k % 2 ? C.stone : C.stone2, SURF.stone, 0.06).box((xa + xb) / 2, (lo + top) / 2, (za + zb) / 2, Math.max(0.3, hx - (xb === xa ? 0 : 0.3)), (top - lo) / 2, Math.max(0.3, hz - (zb === za ? 0 : 0.3)), 0, 0.85);
        M.ink(C.dress, SURF.plain, 0.03).box((xa + xb) / 2, top + 0.07, (za + zb) / 2, Math.max(0.38, hx - (xb === xa ? 0 : 0.3) + 0.06), 0.08, Math.max(0.38, hz - (zb === za ? 0 : 0.3) + 0.06));
        if (solid) { zone.box(I.x + (xa + xb) / 2, I.z + (za + zb) / 2, Math.max(0.3, hx - (xb === xa ? 0 : 0.3)), Math.max(0.3, hz - (zb === za ? 0 : 0.3)), 0, lo, top + 0.1); zone.floor(I.x + (xa + xb) / 2, I.z + (za + zb) / 2, Math.max(0.38, hx - (xb === xa ? 0 : 0.3)), Math.max(0.38, hz - (zb === za ? 0 : 0.3)), 0, top + 0.15, true); } } };
    wall(x0, z1 - 0.3, x0, z0); wall(x0, z0, gx - gh - 0.6, z0); wall(gx + gh + 0.6, z0, x1 - 0.3, z0);
    /* the gate: two stone piers with ball caps, an iron overthrow between them with a lantern at its crown; the leaves stand open */
    const gy = G0(I.z + z0), pt = gy + 4.0;
    for (const e of [-1, 1]) { const px = gx + e * (gh + 0.5); M.ink(C.stone3, SURF.stone, 0.05).box(px, (gy - 0.6 + pt) / 2, z0, 0.55, (pt - gy + 0.6) / 2, 0.55); M.ink(C.dress, SURF.plain, 0.03).box(px, pt + 0.08, z0, 0.66, 0.09, 0.66); M.ink(C.dress2, SURF.plain, 0.03).drum(px, pt + 0.17, z0, 0.3, 0.3, 0.5, 6, true);
      if (fine) { M.ink(C.iron, SURF.plain, 0.02); M.at(I.x + px - e * 0.5, 0, I.z + z0, e * 1.15); for (let k = 0; k < 6; k++) M.box(-e * (0.2 + k * 0.33), gy + 1.4, 0, 0.022, 1.35, 0.022, 0, 1, 2); M.box(-e * 1.0, gy + 0.3, 0, 1.0, 0.03, 0.03).box(-e * 1.0, gy + 2.6, 0, 1.0, 0.03, 0.03); M.at(I.x, 0, I.z, 0); }
      if (solid) { zone.box(I.x + px, I.z + z0, 0.55, 0.55, 0, gy - 1, pt + 0.5); zone.floor(I.x + px, I.z + z0, 0.66, 0.66, 0, pt + 0.67, true); } }
    { const n = fine ? 10 : 5, ra = gh + 0.5, sp = pt - 0.3; M.ink(C.iron, SURF.plain, 0.02);
      for (let i = 0; i < n; i++) { const a0 = Math.PI * i / n, a1 = Math.PI * (i + 1) / n, q = (a, r) => [gx - Math.cos(a) * (ra + r), sp + Math.sin(a) * (1.5 + r), z0];
        Q(q(a0, 0), q(a1, 0), q(a1, 0.12), q(a0, 0.12), [0, 0, 1]); Q(q(a0, 0), q(a1, 0), q(a1, 0.12), q(a0, 0.12), [0, 0, -1]); }
      M.box(gx, sp + 1.05, z0, 0.02, 0.4, 0.02); lantern(M, gx, sp + 0.75, z0, 1.6, fine); if (lamps) lamps.push({ x: I.x + gx, y: sp + 0.3, z: I.z + z0, big: true }); }
    /* in the yard: a pump over a stone trough, casks by the gallery's stair, a cart with its shafts down */
    { const px = x0 + 6, pz = z0 + 3.4, py = G0(I.z + pz) + 0.08; M.ink(C.stone3, SURF.stone, 0.05).box(px, py + 0.35, pz, 1.3, 0.38, 0.55); M.ink(0x2c4a4c, SURF.plain, 0.02).box(px, py + 0.7, pz, 1.12, 0.03, 0.38);
      M.ink(C.iron, SURF.plain, 0.02).box(px - 1.6, py + 0.9, pz, 0.12, 0.9, 0.12); if (fine) { M.box(px - 1.25, py + 1.35, pz, 0.3, 0.05, 0.05).box(px - 1.85, py + 1.7, pz, 0.35, 0.03, 0.03); M.drum(px - 1.6, py + 1.8, pz, 0.16, 0.1, 0.2, 6, true); }
      if (solid) { zone.box(I.x + px, I.z + pz, 1.3, 0.55, 0, py - 1, py + 0.72); zone.floor(I.x + px, I.z + pz, 1.3, 0.55, 0, py + 0.74, true); zone.circle(I.x + px - 1.6, I.z + pz, 0.2, py - 1, py + 1.8); }
      if (fine) { const cx = x1 - 6.5, cz = z0 + 4.2, cy = G0(I.z + cz) + 0.08; M.at(I.x + cx, cy, I.z + cz, 0.5);
        M.ink(C.board, SURF.wood, 0.08).box(0, 1.0, 0, 1.6, 0.07, 0.85).box(0, 1.3, 0.85, 1.6, 0.3, 0.04).box(0, 1.3, -0.85, 1.6, 0.3, 0.04).box(-1.6, 1.3, 0, 0.04, 0.3, 0.85);
        M.ink(C.oak2, SURF.wood, 0.06); for (const s of [-1, 1]) { M.log(0, 0.62, s * 1.0, 0.62, 0.06, 10, Math.PI / 2); Q([1.6, 0.95, s * 0.6], [3.9, 0.12, s * 0.6], [3.9, 0.2, s * 0.6], [1.6, 1.05, s * 0.6], [0, 1, 0]); Q([1.6, 0.95, s * 0.6], [3.9, 0.12, s * 0.6], [3.9, 0.2, s * 0.6], [1.6, 1.05, s * 0.6], [0, 0, s]); Q([1.6, 0.95, s * 0.6], [3.9, 0.12, s * 0.6], [3.9, 0.2, s * 0.6], [1.6, 1.05, s * 0.6], [0, 0, -s]); }
        M.ink(C.sack, SURF.plain, 0.08).box(-0.5, 1.32, 0, 0.7, 0.26, 0.5); M.at(I.x, 0, I.z, 0);
        if (solid) { zone.box(I.x + cx, I.z + cz, 1.7, 1.05, 0.5, cy - 0.5, cy + 1.55); zone.floor(I.x + cx, I.z + cz, 1.7, 1.05, 0.5, cy + 1.6, true); }
        for (const [bx, bz] of [[10.2, z1 - 3.4], [11, z1 - 3.0], [10.5, z1 - 4.1]]) { const by = G0(I.z + bz) + 0.08; M.ink(C.tub, SURF.wood, 0.08).drum(bx, by, bz, 0.34, 0.4, 0.45, 8, false); M.drum(bx, by + 0.45, bz, 0.4, 0.32, 0.45, 8, true); }
        if (solid) zone.circle(I.x + 10.6, I.z + z1 - 3.5, 0.9, G0(I.z + z1 - 3.5) - 0.5, G0(I.z + z1 - 3.5) + 0.95); } }
  }
  M.at(0, 0, 0, 0);
  if (!solid) return { floor: Y, eaves: E, ridge };

  /* ---------------- what is solid: the range either side of the arch and over it, its roof to stand on ---------------- */
  for (const [x0, x1] of [[-I.hx, ax0], [ax1, I.hx]]) zone.box(I.x + (x0 + x1) / 2, I.z, (x1 - x0) / 2, I.hz, 0, low, E);
  zone.box(I.x + I.arch, I.z, I.half, I.hz, 0, Y + I.g - 0.6, E);
  for (const s of [-1, 1]) for (const e of [-1, 1]) zone.box(I.x + I.arch + e * (I.half - 0.25), I.z + s * (I.hz - 0.5), 0.25, 0.5, 0, ys + 1.0, Y + I.g);
  zone.floor(I.x, I.z, I.hx + 0.25, we, 0, (lx, lz) => E + I.rise * (1 - Math.abs(lz) / we));
  const N = 6; for (let k = 0; k < N - 1; k++) zone.box(I.x, I.z, I.hx, we * (1 - (k + 1) / N), 0, E + I.rise * k / N - 0.1, E + I.rise * (k + 1) / N - 0.05);
  return { floor: Y, eaves: E, ridge };
}

export function* inn(zone, lamps) {
  const a = new Mesher(35464), at = draw(a, true, zone, lamps), near = (yield, yield* a.meshSteps('ironhaven:lowtown:inn')); yield;
  const b = new Mesher(35465); draw(b, false, null, null); yield; const far = b.mesh('ironhaven:lowtown:inn:far'); far.castShadow = false; far.visible = false;
  return { near, far, ...at, INN, tris: { near: near.geometry.attributes.position.count / 3, far: far.geometry.attributes.position.count / 3 } };
}
