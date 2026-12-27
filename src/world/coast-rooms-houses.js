/* The Gilded Coast, piece 20 (Session 3734): the houses whose insides are built, as they stand in the street. The street's own
   pieces make them (world/coast-basins.js, coast-kit-house.js); these are their measures, read from the running game and
   written out, because a room's row is read before anything is raised. `check` says so when a house is no longer what is
   written here (coast-rooms-city.js calls it as the street is built).

   A house's own metres: x along its front, z out of its door, the ground floor at 0. `F` is that floor in the city; `sy` its
   storeys' floors, `E` its eaves; `n` how many bays its front has. `F_`, `B`, `L`, `R`: the bays that have a window, one bit
   each (bay + 5 a storey), on its front, its back and its two sides. `at`: where one stands before its door */
export const HOUSES = {
  inn:  { x: 587.269, z: 106.95, yaw: Math.PI, F: 3.18, w: 7.45, d: 8.9, sy: [0, 2.936, 5.677], E: 8.417, n: 4, di: 1, dw: 1.1, dh: 2.12, F_: 15853, B: 7631, L: 0, R: 15855, store: false, at: [588.2, 100.9] },
  cask: { x: 595.8, z: 81.4, yaw: Math.PI, F: 3.3, w: 9.3, d: 8.6, sy: [0, 4.032, 7.01, 9.989], E: 12.967, top: 15.69, n: 3, di: 1, dw: 2.5, dh: 2.9, F_: 236773, B: 236736, L: 0, R: 0, store: true, at: [595.8, 75.5] },
  fish: { x: 557.675, z: 190.95, yaw: 0, F: 3.3, w: 9.55, d: 8.5, sy: [0, 3.931, 7.019], E: 10.107, top: 12.76, n: 3, di: 1, dw: 2.5, dh: 2.9, F_: 7397, B: 1123, L: 0, R: 0, store: true, at: [557.675, 196.8] },
  rope: { x: 571.975, z: 155.55, yaw: Math.PI, F: 3.3, w: 7.05, d: 8.9, sy: [0, 4.021, 7.058], E: 10.094, top: 12.72, n: 3, di: 1, dw: 1.85, dh: 2.9, F_: 7397, B: 5348, L: 7399, R: 0, store: true, at: [571.975, 149.5] },
};
/* a place in a house's own metres, in its room's (the same axes as the city: x east, z south, the house's middle at 0) */
export const spot = (h, x, z) => { const c = Math.cos(h.yaw), s = Math.sin(h.yaw); return [x * c + z * s, -x * s + z * c]; };
/* The windows of one side of a house by the kit's own rule (coast-kit-house.js, `wall`), as they lie on that wall seen from
   inside: `u` along it from its middle, to the right. Storey by storey: [{ u, w, sill, head, k, arch, hatch, door }] */
export function openings(h, side) {
  const long = side === 'F_' || side === 'B', W = long ? h.w : h.d, n = long ? h.n : Math.max(1, Math.round(h.d / (h.w / h.n))), bw = W / n, out = [];
  for (let k = 0; k < h.sy.length; k++) for (let i = 0; i < n; i++) {
    if (!(h[side] >> (i + 5 * Math.min(k, 3)) & 1) && !(side === 'F_' && k === 0 && i === h.di)) continue;
    const u = -(-W / 2 + (i + 0.5) * bw), y0 = h.sy[k], y1 = h.sy[k + 1] ?? h.E;
    if (side === 'F_' && k === 0 && i === h.di) { out.push({ u, w: h.dw, sill: 0, head: h.dh, k, door: true }); continue; }
    if (h.store && side === 'F_' && k > 0 && i === (n >> 1)) { out.push({ u, w: 1.7, sill: y0, head: Math.min(y1 - 0.45, y0 + 2.15), k, hatch: true }); continue; }
    const w = Math.min(bw * (h.store ? 0.34 : 0.44), 1.05), arch = h.store && k === 0, sill = y0 + (k ? 0.85 : 1.1); out.push({ u, w, sill, head: Math.min(y1 - (arch ? 0.45 + w / 2 : 0.5), sill + 1.4), k, arch });
  }
  return out;
}
/* what the street has, against what is written above */
export function check(doors, wrong) {
  for (const d of doors) {
    const h = HOUSES[d.art], q = d.h; if (!h) continue; const off = [['x', h.x, q.x], ['z', h.z, q.z], ['F', h.F, q.F], ['w', h.w, q.w], ['d', h.d, q.d]].filter(([, a, b]) => Math.abs(a - b) > 0.03);
    if (off.length) wrong(`rooms-city: the ${d.art} house is not where its room was measured (${off.map(([k, a, b]) => `${k} ${a} is ${b}`).join(', ')}): src/world/coast-rooms-houses.js`);
  }
}
