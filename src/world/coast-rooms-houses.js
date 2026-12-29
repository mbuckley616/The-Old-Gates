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
  /* the Avenue's (coast-avenue.js). They stand over an arcade `A` deep, so the ground floor's front is that far back from the rest;
     `shop`: its one great window, from, to; `bal`: a balcony's storey and half its width; `hut`, `alt`: what stands on the roof */
  hotel:  { x: 326.225, z: -429.05, yaw: 0, F: 36.16, w: 10.75, d: 11.1, A: 2.7, sy: [0, 4.45, 8.476, 11.853], E: 14.303, top: 16.661, n: 4, di: 0, dw: 1.7, dh: 3, B: 507375, L: 0, R: 0, shop: [-2.638, 5.025], bal: [[1, 2.8]], at: [322.2, -424.7], sign: 'inn' },
  draper: { x: 184.975, z: -389.75, yaw: Math.PI, F: 36.16, w: 12.35, d: 13.5, A: 2.7, sy: [0, 4.45, 8.6, 12.099, 15.599], E: 18.049, n: 5, di: 4, dw: 1.7, dh: 3, B: 1048575, L: 0, R: 0, shop: [-5.825, 3.655], bal: [[1, 1.355]], hut: { x: 4.825, z: -5.35, hx: 0.95, hz: 1.15, tall: 2.25 }, at: [180.04, -395.3] , sign: 'draper' },
  physic: { x: 260.575, z: -429, yaw: 0, F: 36.16, w: 10.85, d: 11, A: 2.7, sy: [0, 4.45, 8.388, 11.676], E: 14.126, n: 4, di: 0, dw: 1.7, dh: 3, B: 507375, L: 0, R: 0, shop: [-2.663, 5.075], bal: [[2, 2.61]], hut: { x: -4.075, z: -4.1, hx: 0.95, hz: 1.15, tall: 2.25 }, at: [256.5, -424.7], sign: 'physic' },
  baker:  { x: 291.425, z: -389.7, yaw: Math.PI, F: 36.16, w: 11.35, d: 13.6, A: 2.7, sy: [0, 4.45, 8.494, 11.888], E: 14.338, top: 17.296, n: 4, di: 2, dw: 1.7, dh: 3, B: 507375, L: 0, R: 0, bal: [[1, 5.225]], arch0: true, at: [290.0, -395.3], sign: 'baker' },
  herald: { x: 375.575, z: -429.15, yaw: 0, F: 36.16, w: 8.75, d: 11.3, A: 2.7, sy: [0, 4.45, 8.565, 12.031], E: 14.481, top: 17.364, n: 3, di: 0, dw: 1.7, dh: 3, B: 102532, L: 0, R: 507375, shop: [-1.408, 4.025], bal: [[1, 3.925], [2, 1.358]], alt: { x: 2.625, z: 3.85, hw: 1.45, y: 15.581 }, at: [372.65, -424.8], sign: 'herald' },
  /* two that stand side by side near the Court (Session 4057): the armourer's shop, and through its wall the forge */
  arms:   { x: 343.75, z: -390.6, yaw: Math.PI, F: 36.16, w: 11.9, d: 11.8, A: 2.7, sy: [0, 4.45, 8.539, 11.979], E: 14.429, top: 15.429, n: 4, di: 0, dw: 1.7, dh: 3, B: 507375, L: 0, R: 0, shop: [-2.925, 5.6], bal: [[1, 5.5]], at: [348.1, -395.3], sign: 'arms' },
  forge:  { x: 354.475, z: -390.8, yaw: Math.PI, F: 36.16, w: 9.55, d: 11.4, A: 2.7, sy: [0, 4.45, 8.324, 11.547, 14.771], E: 17.221, top: 18.221, n: 4, di: 2, dw: 1.688, dh: 3, B: 507050, L: 0, R: 0, arch0: true, at: [353.3, -395.3], sign: 'forge', stack: [4.225, -5, 19.3] },
  /* the old town's (coast-oldtown.js), which stand at every angle: `turn` is how the house stands in the street and `yaw` the
     nearest square to it, which its room is laid out by, so that the sun and the walls keep to the axes in there; nobody can
     tell the one from the other from inside. `shop` as above; `ridge` which way its roof runs, `mid` how high it is over its middle */
  shells: { x: 328.546, z: 101.824, yaw: 0, turn: 0.229, F: 52.94, w: 6.85, d: 6.8, sy: [0, 2.859], E: 5.544, top: 7.205, ridge: 'x', n: 3, di: 0, dw: 1.1, dh: 2.12, F_: 230, B: 226, L: 227, R: 0, at: [327.2, 106.9], mid: 7.19 },
  birds:  { x: 348.26, z: 58.797, yaw: 0, turn: 0.211, F: 48.14, w: 6.85, d: 7.4, sy: [0, 2.915, 5.756], E: 8.596, top: 10.007, ridge: 'z', n: 3, di: 2, dw: 1.1, dh: 2.12, shop: [-3.075, 1.092], F_: 7395, B: 7366, L: 7399, R: 0, at: [351.55, 63.3], mid: 9.9 },
  clocks: { x: 342.51, z: 175.357, yaw: Math.PI, turn: 2.743, F: 52.939, w: 6.7, d: 6.9, sy: [0, 2.905, 5.694], E: 8.483, top: 10.033, ridge: 'x', n: 3, di: 0, dw: 1.1, dh: 2.12, shop: [-1.067, 3], F_: 7398, B: 5313, L: 7399, R: 6178, at: [346.45, 171.75], mid: 9.9 },
  /* (three storeys; what is over the second is let to others, and its hatch is shut) */
  poor:   { x: 433.14, z: 195.879, yaw: 0, turn: 0.137, F: 40.327, w: 5, d: 6.8, sy: [0, 2.921], E: 5.723, n: 3, di: 1, dw: 1.1, dh: 2.12, F_: 229, B: 166, L: 194, R: 231, at: [433.86, 201.03], mid: 9.9 },
};
/* the same house as it stands in the street: for whatever is out of doors */
export const street = (h) => (h.turn === undefined ? h : { ...h, yaw: h.turn });
/* a place in a house's own metres, in its room's (the same axes as the city: x east, z south, the house's middle at 0) */
export const spot = (h, x, z) => { const c = Math.cos(h.yaw), s = Math.sin(h.yaw); return [x * c + z * s, -x * s + z * c]; };
/* The windows of one side of a house by the kit's own rule (coast-kit-house.js, `wall`), as they lie on that wall seen from
   inside: `u` along it from its middle, to the right. Storey by storey: [{ u, w, sill, head, k, arch, hatch, door }] */
export function openings(h, side) {
  if (h.A) return grand(h, side);
  const long = side === 'F_' || side === 'B', W = long ? h.w : h.d, n = long ? h.n : Math.max(1, Math.round(h.d / (h.w / h.n))), bw = W / n, out = [];
  if (side === 'F_' && h.shop) out.push({ u: -(h.shop[0] + h.shop[1]) / 2, w: h.shop[1] - h.shop[0], sill: 0.72, head: Math.min(h.sy[1] - 0.5, 3.1), k: 0, shop: true });
  for (let k = 0; k < h.sy.length; k++) for (let i = 0; i < n; i++) {
    if (side === 'F_' && h.shop && !k && i !== h.di) continue;
    if (!(h[side] >> (i + 5 * Math.min(k, 3)) & 1) && !(side === 'F_' && k === 0 && i === h.di)) continue;
    const u = -(-W / 2 + (i + 0.5) * bw), y0 = h.sy[k], y1 = h.sy[k + 1] ?? h.E;
    if (side === 'F_' && k === 0 && i === h.di) { out.push({ u, w: h.dw, sill: 0, head: h.dh, k, door: true }); continue; }
    if (h.store && side === 'F_' && k > 0 && i === (n >> 1)) { out.push({ u, w: 1.7, sill: y0, head: Math.min(y1 - 0.45, y0 + 2.15), k, hatch: true }); continue; }
    const w = Math.min(bw * (h.store ? 0.34 : 0.44), 1.05), arch = h.store && k === 0, sill = y0 + (k ? 0.85 : 1.1); out.push({ u, w, sill, head: Math.min(y1 - (arch ? 0.45 + w / 2 : 0.5), sill + 1.4), k, arch });
  }
  return out;
}
/* the same for a house of the Avenue: every window of its front is there, the great floor's reach nearly to the boards */
function grand(h, side) {
  const long = side === 'F_' || side === 'B', front = side === 'F_', W = long ? h.w : h.d, n = long ? h.n : 4, bw = W / n, out = [], top = h.sy.length - 1, ww = Math.min(bw * 0.44, 1.35);
  for (let k = 0; k <= top; k++) {
    if (front && !k && h.shop) { const [a, b] = h.shop; out.push({ u: -(a + b) / 2, w: b - a, sill: 0.72, head: 3.1, k, shop: true }); }
    for (let i = 0; i < n; i++) {
      const cx = -W / 2 + (i + 0.5) * bw, u = -cx, y0 = h.sy[k], y1 = h.sy[k + 1] ?? h.E; if (front && !k && i === h.di) { out.push({ u, w: h.dw, sill: 0, head: h.dh, k, door: true }); continue; }
      if ((front && !k && h.shop) || (side !== 'F_' && !(h[side] >> (i + 5 * Math.min(k, 3)) & 1))) continue;
      const noble = k === 1, attic = k === top, bal = front && (h.bal || []).some(([q, a]) => q === k && Math.abs(cx) < a), tall = noble || bal, arch = !k && !!h.arch0 && front, w = attic ? ww * 0.8 : ww, sill = y0 + (tall ? 0.1 : attic ? 0.75 : k ? 0.7 : 1.1);
      out.push({ u, w, sill, head: Math.min(y1 - (noble ? 0.95 : arch ? 0.45 + w / 2 : attic ? 0.6 : 0.5), sill + (tall ? 2.6 : attic ? 1.1 : 2.1)), k, arch, tall });
    }
  }
  return out;
}
/* the Avenue's five, against the doors that piece holds: { id, x } */
export function checkAvenue(doors, wrong) { for (const d of doors) { const h = Object.values(HOUSES).find((q) => q.sign === d.id); if (h && Math.abs(h.x - d.x) > 0.03) wrong(`rooms-city: the ${d.id} house of the Avenue is not where its room was measured (x ${h.x} is ${d.x}): src/world/coast-rooms-houses.js`); } }
/* the old town's four, by the height of the roof over each one's middle: that piece hands out no houses */
export function checkOldtown(zone, wrong) { for (const id of ['shells', 'birds', 'clocks', 'poor']) { const h = HOUSES[id], y = zone.groundAt(h.x, h.z, 1e9) - h.F; if (Math.abs(y - h.mid) > 0.6) wrong(`rooms-city: the ${id} house of the old town is not where its room was measured (its roof ${h.mid} up is ${y.toFixed(2)}): src/world/coast-rooms-houses.js`); } }
/* what the street has, against what is written above */
/* and the armourer's two, which have no door in the Avenue's own list: by the height of what stands over the middle of each */
export function checkArms(zone, wrong) { for (const id of ['arms', 'forge']) { const h = HOUSES[id], y = zone.groundAt(h.x, h.z, 1e9) - h.F; if (Math.abs(y - h.E) > 0.6) wrong(`rooms-city: the ${id} house of the Avenue is not where its room was measured (its roof ${h.E} up is ${y.toFixed(2)}): src/world/coast-rooms-houses.js`); } }
export function check(doors, wrong) {
  for (const d of doors) {
    const h = HOUSES[d.art], q = d.h; if (!h) continue; const off = [['x', h.x, q.x], ['z', h.z, q.z], ['F', h.F, q.F], ['w', h.w, q.w], ['d', h.d, q.d]].filter(([, a, b]) => Math.abs(a - b) > 0.03);
    if (off.length) wrong(`rooms-city: the ${d.art} house is not where its room was measured (${off.map(([k, a, b]) => `${k} ${a} is ${b}`).join(', ')}): src/world/coast-rooms-houses.js`);
  }
}
