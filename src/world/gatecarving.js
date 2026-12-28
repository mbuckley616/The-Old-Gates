// The Wind gate's carving (Session 3500): the hand of whoever made the hall of the Old Gate (world/oldgate.js, which
// calls `carve` when it has drawn everything else). Session 3446 gave the hall its size and its way through and left
// its stone plain; Session 3500 gave it tracery, the gates' writing in bands, capitals, reliefs and a paving, all of flat bars of
// one width with a line of light down each. Session 3831 made the hall ornate (world/gateornate.js, which comes after the
// start), and what is left here is what is solid, or was good: the wheel windows' tracery, the cusps of the viaduct's
// arches, the corbels under the rims, and wear.
//
// Everything here is drawn into the hall's own mesh, so it costs triangles and no draws. It is all relief: nothing
// stands further than a quarter of a metre off the face it is cut on, which a body's own width keeps it out of, but
// for three things, each solid as drawn: the corbels under the rims (one solid a run), the cusps of the arches and the
// fallen stones (a solid each).
import { SURF } from './kit.js';

const TAU = Math.PI * 2;
const CRACK = 0x121318;
/* the fallen stones: where each lies and how big it is (rolled until Session 3831; written out, so that nothing drawn before them moves them) */
const HEAPS = [[0.961, -97.211, 0.661], [0.502, -99.129, 1.216], [2.288, -101.809, 1.369], [0.533, -98.088, 0.793], [-1.024, -98.146, 1.518], [1.132, -101.329, 1.04], [3.125, -96.605, 1.567], [-35.075, -170.676, 1.093], [-33.184, -170.058, 0.565], [-31.288, -170.345, 1.538], [-37.105, -169.58, 1.204], [-36.126, -167.662, 1.513], [-32.832, -167.161, 1.099]];

/* `k`: the hall's own numbers, and its zone */
export function carve(M, k) {
  const { FL, ZN, V1, Z } = k;
  let seed = 3491; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  /* a bar of stone between two points of a wall's face: on a wall across the hall (`z` given), on a wall along it
     (`x` given), or lying on a floor (`y` given). `t` is half its width on the face and `d` half its depth off it */
  const barZ = (x0, y0, x1, y1, z, t, d) => { const L = Math.hypot(x1 - x0, y1 - y0); if (L < 0.01) return; M.m.makeRotationZ(Math.atan2(y1 - y0, x1 - x0)).setPosition((x0 + x1) / 2, (y0 + y1) / 2, z); M.box(0, 0, 0, L / 2, t, d, 0, 1); };
  const barX = (z0, y0, z1, y1, x, t, d) => { const L = Math.hypot(z1 - z0, y1 - y0); if (L < 0.01) return; M.m.makeRotationX(-Math.atan2(y1 - y0, z1 - z0)).setPosition(x, (y0 + y1) / 2, (z0 + z1) / 2); M.box(0, 0, 0, d, t, L / 2, 0, 1); };
  const barY = (x0, z0, x1, z1, y, t, d) => { const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.01) return; M.m.makeRotationY(Math.atan2(-(z1 - z0), x1 - x0)).setPosition((x0 + x1) / 2, y, (z0 + z1) / 2); M.box(0, 0, 0, L / 2, d, t, 0, 1); };
  /* a face to cut on: `u` runs along it, `v` is height. `bar` on it, by which wall it is */
  const face = (axis, at, out) => axis === 'z'
    ? (u0, v0, u1, v1, t, d = 0.1) => barZ(u0, v0, u1, v1, at + out * d, t, d)
    : axis === 'x' ? (u0, v0, u1, v1, t, d = 0.1) => barX(u0, v0, u1, v1, at + out * d, t, d)
      : (u0, v0, u1, v1, t, d = 0.012) => barY(u0, v0, u1, v1, at + d, t, d);

  // ---- the wheel windows of the north wall: the wind turning in each, cusps like feather tips round the rim
  { const B = face('z', ZN + 0.32, 1);
    for (const [cx, cy, R, arms, turn] of [[34, 34, 15.5, 10, -1], [0, 38, 11, 12, 1], [-34, 30, 7, 8, -1]]) {
      M.ink(0x4f5560, SURF.stone, 0.08);
      for (let i = 0; i < arms; i++) for (let s = 0; s < 10; s++) {
        const p = (q) => { const r = R * (0.13 + 0.86 * q), a = i / arms * TAU + turn * 1.15 * Math.pow(q, 0.9); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
        const [u0, v0] = p(s / 10), [u1, v1] = p((s + 1.06) / 10); B(u0, v0, u1, v1, 0.26 - 0.012 * s, 0.16);
      }
      for (let i = 0; i < arms * 2; i++) { const a = (i + 0.5) / (arms * 2) * TAU, c = Math.cos(a), s = Math.sin(a), tip = R * 0.8, w = R * 0.085;
        B(cx + c * R + -s * w, cy + s * R + c * w, cx + c * tip, cy + s * tip, 0.14, 0.14); B(cx + c * R - -s * w, cy + s * R - c * w, cx + c * tip, cy + s * tip, 0.14, 0.14); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = (i + 1.05) / 12 * TAU, r = R * 0.13; B(cx + Math.cos(a) * r, cy + Math.sin(a) * r, cx + Math.cos(b) * r, cy + Math.sin(b) * r, 0.22, 0.2); }
    }
    M.at(0, 0, 0); }

  // ---- the arches under the great viaduct: cusps down their heads
  { const yu = V1 - 1.4;
    for (const [a, b] of k.arches) {
      const sp = b - a, ys = yu - 0.55 - sp * 0.866;
      for (const zr of [k.archZ[0] + 0.7, k.archZ[1] - 0.7]) {
        M.ink(0x5b606c, SURF.stone, 0.08);
        for (const side of [0, 1]) for (let i = 0; i < 5; i++) {           /* the upper half of each side */
          const th = (0.5 + (i + 0.5) / 5 * 0.5) * Math.PI / 3, t = side ? th : Math.PI - th, c = side ? a : b, px = c + Math.cos(t) * (sp - 0.5), py = ys + Math.sin(t) * (sp - 0.5);
          const nx = -(Math.cos(t)), ny = -(Math.sin(t)), tx = -ny, ty = nx, w = 0.34, d = 0.42;
          barZ(px - tx * w, py - ty * w, px + nx * d, py + ny * d, zr, 0.09, 0.66); barZ(px + tx * w, py + ty * w, px + nx * d, py + ny * d, zr, 0.09, 0.66);
          Z.box(px + nx * d * 0.5, zr, 0.42, 0.66, 0, py + ny * d - 0.12, py + 0.5);   /* (a cusp is solid: one who glides under an arch meets it) */
        }
      }
    }
    M.at(0, 0, 0); }

  // ---- corbels under the rims of the ledge, the apron, the towers and the spire's base: a tooth every metre and a half,
  //      and the run of them solid
  { M.at(0, 0, 0);
    for (const [axis, at, out, u0, u1, y] of k.rims) {
      const n = Math.max(1, Math.round((u1 - u0) / 1.5));
      for (let i = 0; i < n; i++) { const u = u0 + (u1 - u0) * (i + 0.5) / n;
        M.ink(0x4a4f5a, SURF.stone, 0.08);
        if (axis === 'z') M.box(u, y - 0.45, at + out * 0.22, 0.26, 0.35, 0.22, 0, 0.8).box(u, y - 1.05, at + out * 0.12, 0.2, 0.3, 0.12, 0, 0.7);
        else M.box(at + out * 0.22, y - 0.45, u, 0.22, 0.35, 0.26, 0, 0.8).box(at + out * 0.12, y - 1.05, u, 0.12, 0.3, 0.2, 0, 0.7); }
      if (axis === 'z') Z.box((u0 + u1) / 2, at + out * 0.22, (u1 - u0) / 2, 0.22, 0, y - 1.35, y - 0.1); else Z.box(at + out * 0.22, (u0 + u1) / 2, 0.22, (u1 - u0) / 2, 0, y - 1.35, y - 0.1);
    } }

  // ---- wear: cracks across the floor and down the walls from the slots, and stone that has fallen
  { M.ink(CRACK, SURF.plain, 0);
    const F = face('y', FL, 1);
    for (const [x, z, a0, n] of k.cracks) { let px = x, pz = z, a = a0; for (let i = 0; i < n; i++) { a += (rnd() - 0.5) * 1.3; const L = 0.8 + rnd() * 1.8, qx = px + Math.cos(a) * L, qz = pz + Math.sin(a) * L; F(px, pz, qx, qz, 0.035 + 0.03 * rnd(), 0.008); if (rnd() < 0.3) F(px, pz, px + Math.cos(a + 1.1) * L * 0.6, pz + Math.sin(a + 1.1) * L * 0.6, 0.025, 0.008); px = qx; pz = qz; } }
    for (const [axis, at, out, u, v, n] of k.wallCracks) { const B = face(axis, at, out); let pu = u, pv = v; for (let i = 0; i < n; i++) { const qu = pu + (rnd() - 0.5) * 1.6, qv = pv - 1 - rnd() * 1.8; B(pu, pv, qu, qv, 0.05 + 0.04 * rnd(), 0.015); pu = qu; pv = qv; } }
    M.at(0, 0, 0);
    for (const [x, z, s] of HEAPS) { M.ink(0x555a65, SURF.block, 0.12).box(x, FL + s * 0.42, z, s, s * 0.45, s * (0.6 + rnd() * 0.5), rnd() * 3, 0.6); Z.circle(x, z, s * 0.85, FL - 1, FL + s * 0.85); }
  }
  M.at(0, 0, 0);
}
