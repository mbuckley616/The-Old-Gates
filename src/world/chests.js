// The chests (Michael, 17 Dec 2026: "they don't show any sort of cavity when opened. Also, I believe we only have one
// style of chest so far, so nothing denotes rarity or quality of contents inside"; Session 3295). A chest is hollow:
// a floor, four walls and a lining, under a lid that is a tray turned over, so that open it is seen into. And there are
// four of them, by the best of what one holds (KINDS, in the order of `rarity` in game/state.js):
//   plain      rough boards and two iron bands: what anyone might leave
//   bound      dark oiled wood strapped and cornered in iron, a bronze lock: something worth locking
//   gilt       painted deep green, edged and banded in brass, a rounded lid, on four feet: something fine
//   reliquary  pale stone with the old script round it in gold, a seam of light under a ridged lid: something prized
// `buildChest(kind)` gives its two parts, [body, lid], about the middle of its foot with its front at -z: the lid's
// own origin is its hinge, along the top of the back wall, and it is the caller's to place there (HINGE) and to turn.
// One size: a box is the same chest drawn two thirds as big (game/play.js).
import { Mesher, SURF } from './kit.js';

export const KINDS = ['plain', 'bound', 'gilt', 'reliquary'];
/* half its width, its height to the rim, half its depth, how thick a wall is; and where the hinge is */
const W = 0.5, H = 0.4, D = 0.3, T = 0.035;
export const HINGE = [0, H, D];
const LOOK = {
  plain: { wood: 0x6a4a2c, lid: 0x74522f, band: 0x2c2c30, lock: 0xb38d30, line: 0x241a10, surf: SURF.wood },
  bound: { wood: 0x473020, lid: 0x4f3623, band: 0x34343a, lock: 0x9a7a3a, line: 0x5a1c1a, surf: SURF.wood },
  gilt: { wood: 0x1d4a44, lid: 0x21544c, band: 0xa8842e, lock: 0xc8a040, line: 0x232f66, surf: SURF.plain },
  reliquary: { wood: 0xd6cfbc, lid: 0xdcd6c4, band: 0xb8922f, lock: 0xd4aa44, line: 0x551a3e, surf: SURF.slab },
};

export function buildChest(kind) {
  const L = LOOK[kind] || LOOK.plain, fine = kind === 'gilt' || kind === 'reliquary', metal = SURF.plain, y0 = fine ? 0.05 : 0;
  // ---- the body: a floor and four walls, seen into from above
  let M = new Mesher(7); M.at(0, 0, 0);
  M.ink(L.wood, L.surf, 0.07);
  M.box(0, y0 + 0.02, 0, W, 0.02, D, 0, 0.8);
  M.box(0, y0 + H / 2, -D + T / 2, W, H / 2 - y0 / 2, T / 2, 0, 0.8).box(0, y0 + H / 2, D - T / 2, W, H / 2 - y0 / 2, T / 2, 0, 0.8);
  M.box(-W + T / 2, y0 + H / 2, 0, T / 2, H / 2 - y0 / 2, D - T, 0, 0.8).box(W - T / 2, y0 + H / 2, 0, T / 2, H / 2 - y0 / 2, D - T, 0, 0.8);
  /* the lining: the floor's, and a dark skin on the inside of each wall, so that the hollow reads as one from any side */
  const li = T + 0.004, top = y0 + H - 0.012;
  M.ink(L.line, SURF.plain, 0.05).box(0, y0 + 0.045, 0, W - T, 0.004, D - T, 0, 0.55);
  M.box(0, (y0 + 0.045 + top) / 2, -D + li, W - T, (top - y0 - 0.045) / 2, 0.003, 0, 0.5).box(0, (y0 + 0.045 + top) / 2, D - li, W - T, (top - y0 - 0.045) / 2, 0.003, 0, 0.5);
  M.box(-W + li, (y0 + 0.045 + top) / 2, 0, 0.003, (top - y0 - 0.045) / 2, D - T, 0, 0.5).box(W - li, (y0 + 0.045 + top) / 2, 0, 0.003, (top - y0 - 0.045) / 2, D - T, 0, 0.5);
  /* what binds it */
  const strap = (x, w = 0.04) => { M.box(x, y0 + H / 2, -D - 0.006, w, H / 2 - y0 / 2 + 0.004, 0.008).box(x, y0 + H / 2, D + 0.006, w, H / 2 - y0 / 2 + 0.004, 0.008).box(x, y0 + 0.012, 0, w, 0.014, D + 0.012); };
  M.ink(L.band, metal, 0.04);
  if (kind === 'plain') { strap(-0.32); strap(0.32); }
  if (kind === 'bound') {
    strap(-0.34, 0.035); strap(0, 0.035); strap(0.34, 0.035);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.box(sx * (W + 0.004), H / 2, sz * (D + 0.004), 0.03, H / 2 + 0.004, 0.03);
    /* studs down each strap */
    M.ink(0x8a8a92, SURF.plain, 0.03); for (const x of [-0.34, 0, 0.34]) for (const y of [0.07, 0.2, 0.33]) if (x || y < 0.25) M.box(x, y, -D - 0.016, 0.012, 0.012, 0.006);
  }
  if (fine) {
    /* edged all round, top and bottom, and at each corner; and four feet under it */
    for (const y of [y0 + 0.02, H - 0.02]) { M.box(0, y, -D - 0.005, W + 0.012, 0.02, 0.008).box(0, y, D + 0.005, W + 0.012, 0.02, 0.008).box(-W - 0.005, y, 0, 0.008, 0.02, D + 0.012).box(W + 0.005, y, 0, 0.008, 0.02, D + 0.012); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { M.box(sx * (W + 0.003), y0 + H / 2, sz * (D + 0.003), 0.022, H / 2 - y0 / 2, 0.022); M.drum(sx * (W - 0.06), 0, sz * (D - 0.06), 0.035, 0.05, 0.05, 8, false); }
    /* a ring to carry it by, at each end */
    for (const sx of [-1, 1]) M.box(sx * (W + 0.014), 0.25, 0, 0.008, 0.012, 0.07).box(sx * (W + 0.03), 0.2, 0, 0.008, 0.05, 0.012);
  }
  if (kind === 'gilt') { strap(-0.3, 0.03); strap(0.3, 0.03); }
  if (kind === 'reliquary') {
    /* the old script in a band round it, as the gate carries it, and a seam of light where the lid sits */
    M.ink(0xe6a93a, SURF.script, 0).box(0, 0.22, -D - 0.004, W - 0.06, 0.055, 0.004).box(0, 0.22, D + 0.004, W - 0.06, 0.055, 0.004).box(-W - 0.004, 0.22, 0, 0.004, 0.055, D - 0.06).box(W + 0.004, 0.22, 0, 0.004, 0.055, D - 0.06);
    M.ink(0xffc060, SURF.ember, 0).box(0, H - 0.004, -D + T / 2, W - 0.05, 0.004, T / 2 + 0.002).box(-W + T / 2, H - 0.004, 0, T / 2 + 0.002, 0.004, D - 0.05).box(W - T / 2, H - 0.004, 0, T / 2 + 0.002, 0.004, D - 0.05);
  }
  /* the lock on its front */
  M.ink(L.lock, SURF.plain, 0.03);
  if (kind === 'plain') M.box(0, 0.33, -D - 0.012, 0.06, 0.06, 0.012);
  else M.box(0, 0.29, -D - 0.014, 0.075, 0.085, 0.012).box(0, 0.27, -D - 0.03, 0.018, 0.03, 0.006);
  const body = M.mesh('chest');

  // ---- the lid: a tray turned over, about its hinge (its back edge), lying forward over the body
  M = new Mesher(8); M.at(0, 0, 0);
  const R = 0.07, zc = -D, hx = W + 0.02, hz = D + 0.012, round = fine;
  M.ink(L.lid, L.surf, 0.07);
  M.box(0, R / 2, zc - hz + T / 2, hx, R / 2, T / 2, 0, 0.9).box(0, R / 2, zc + hz - T / 2, hx, R / 2, T / 2, 0, 0.9);
  M.box(-hx + T / 2, R / 2, zc, T / 2, R / 2, hz - T, 0, 0.9).box(hx - T / 2, R / 2, zc, T / 2, R / 2, hz - T, 0, 0.9);
  M.box(0, R + 0.014, zc, hx, 0.014, hz, 0, 0.92);
  /* a rounded lid is three boards, each narrower than the one under it */
  if (round) M.box(0, R + 0.05, zc, hx, 0.022, hz * 0.78, 0, 0.95).box(0, R + 0.088, zc, hx, 0.016, hz * 0.5, 0, 0.97);
  M.ink(L.line, SURF.plain, 0.05).box(0, R - 0.004, zc, hx - T, 0.004, hz - T, 0, 0.55);
  M.ink(L.band, metal, 0.04);
  const over = (x, w = 0.04) => { M.box(x, R / 2, zc - hz - 0.005, w, R / 2 + 0.004, 0.008).box(x, R / 2, zc + hz + 0.005, w, R / 2 + 0.004, 0.008).box(x, R + 0.03, zc, w, 0.004, hz + 0.01); if (round) M.box(x, R + 0.074, zc, w, 0.004, hz * 0.78 + 0.006).box(x, R + 0.106, zc, w, 0.004, hz * 0.5 + 0.006); };
  if (kind === 'plain') { over(-0.32); over(0.32); }
  if (kind === 'bound') { over(-0.34, 0.035); over(0, 0.035); over(0.34, 0.035); for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.box(sx * (hx + 0.002), R / 2, zc + sz * (hz + 0.002), 0.03, R / 2 + 0.004, 0.03); }
  if (kind === 'gilt') { over(-0.3, 0.03); over(0.3, 0.03); M.box(0, R / 2, zc - hz - 0.004, hx + 0.008, 0.012, 0.008).box(0, R / 2, zc + hz + 0.004, hx + 0.008, 0.012, 0.008); }
  if (kind === 'reliquary') {
    /* a ridge of gold along its top, a boss at each end of it and a finial in the middle */
    M.box(0, R + 0.11, zc, hx + 0.006, 0.012, 0.03).box(0, R / 2, zc - hz - 0.004, hx + 0.008, 0.014, 0.008).box(0, R / 2, zc + hz + 0.004, hx + 0.008, 0.014, 0.008);
    for (const sx of [-1, 1]) M.box(sx * (hx + 0.004), R + 0.07, zc, 0.01, 0.05, 0.05);
    M.drum(0, R + 0.12, zc, 0.045, 0.03, 0.035, 8, false).drum(0, R + 0.155, zc, 0.03, 0, 0.07, 8, false);
  }
  /* the hasp that comes down over the lock */
  M.ink(L.lock, SURF.plain, 0.03).box(0, 0.025, zc - hz - 0.012, 0.045, 0.045, 0.01);
  const lid = M.mesh('lid'); lid.matrixAutoUpdate = true; lid.position.set(...HINGE);
  return [body, lid];
}
