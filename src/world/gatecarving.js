// The Wind gate's carving (Session 3500): the hand of whoever made the hall of the Old Gate (world/oldgate.js, which
// calls `carve` when it has drawn everything else). Session 3446 gave the hall its size and its way through and left
// its stone plain; the parent session's brief, 24 Dec 2026, after Michael approved the hall: tracery in the wheel
// windows and the pointed arches ("a pattern that says wind: spirals, streaming lines, feathers, never a copy of a real
// cathedral's window"), carved bands of the gates' writing, capitals and corbels, a few great reliefs high on the
// walls where the lamps reach them, worn, the floor's paving laid to lead the eye to the way on, and wear, cracks and
// fallen stone. It should read from the floor at eighty metres and reward a player who stands close.
//
// Everything here is drawn into the hall's own mesh, so it costs triangles and no draws. It is all relief: nothing
// stands further than a quarter of a metre off the face it is cut on, which a body's own width keeps it out of, but
// for three things, each solid as drawn: the corbels under the rims (one solid a run), the cusps of the arches and the
// fallen stones (a solid each).
import { SURF } from './kit.js';

const TAU = Math.PI * 2;
const PALE = 0x7d8492, RELIEF = 0x69707d, WORN = 0x4b505b, INLAY = 0x747b8a, CRACK = 0x121318, BAND = 0x525762;

/* `k`: the hall's own numbers and what it marked as it drew (its piers, the newels of its flights), and its zone */
export function carve(M, k) {   /* (`M` is whichever of the two meshes is being drawn into: the hall's stone, or its glow while `lit` runs) */
  const { FL, TOP, CX, ZS, ZN, V1, Z, W } = k, HALL = M;   /* (W: what glows, in a mesh of its own: world/glow.js) */
  const lit = (str, f) => { M = W.glow(str); f(); M = HALL; };   /* draw what `f` draws as light of that strength, where it would have been stone */
  let seed = 3491; /* (the number this session first held; kept, since the reliefs' missing stones come off it) */ const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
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
  const worn = (p = 0.12) => rnd() < p;
  /* a face whose every bar has a line of light cut along its crest: `str` how strong (Session 3514: "the reliefs a
     breath of light in their grooves, so the hall is not a neon sign") */
  const lined = (axis, at, out, str, part = 0.3) => { const B = face(axis, at, out), y = axis !== 'z' && axis !== 'x';
    return (u0, v0, u1, v1, t, d = y ? 0.012 : 0.1) => { B(u0, v0, u1, v1, t, d); lit(str, () => B(u0, v0, u1, v1, Math.max(0.018, t * part), d + (y ? 0.003 : 0.006))); }; };
  const STR = { writing: 1.0, key: 1.3, tracery: 0.3, relief: 0.14, paving: 0.26 };   /* how strong each kind glows; first guesses, judged at High */
  /* the gates' writing cut into a band of a face: a course of slightly darker stone, and in it each sign a stroke with
     bars off it. Session 3500 drew the signs dark, a cut in shadow, after its first bands had glowed amber like "rows
     of lit windows"; since Session 3514 each sign is a thin line of the gate's own light, wind's white (Michael, 24
     Dec 2026: "Can we make those carvings and the other glowing areas glow in the color of this magic?") */
  const cut = (axis, at, out, u0, u1, vc, hh, band = BAND) => {
    const B = face(axis, at, out), lo = Math.min(u0, u1), hi = Math.max(u0, u1), n = Math.max(1, Math.floor((hi - lo - 0.1) / 0.34)), pad = (hi - lo - n * 0.34) / 2;
    M.ink(band, SURF.slab, 0.04); B(lo, vc, hi, vc, hh, 0.012);
    lit(STR.writing, () => {
    for (let i = 0; i < n; i++) { if (rnd() < 0.14) continue; const u = lo + pad + (i + 0.5) * 0.34 + (rnd() - 0.5) * 0.05, h = hh * 0.72;
      B(u, vc - h, u, vc + h, 0.026, 0.016);
      for (let b = 1 + Math.floor(rnd() * 3); b > 0; b--) { const v = vc + (rnd() * 2 - 1) * h * 0.85, sd = rnd() < 0.5 ? -1 : 1; B(u, v, u + sd * (0.07 + rnd() * 0.05), v, 0.022, 0.016); } } });
  };
  /* a whorl: arms of the wind streaming out of a ring, a ring round them. Some of its stones are gone */
  const whorl = (B, cu, cv, R, arms, t, wear = 0.1, sweep = 1.25, turn = 1) => {
    const a0 = rnd() * TAU;
    for (let i = 0; i < arms; i++) for (let s = 0; s < 9; s++) {
      if (worn(wear)) continue;
      const p = (q) => { const r = R * (0.16 + 0.8 * q), a = a0 + i / arms * TAU + turn * sweep * Math.pow(q, 0.85); return [cu + Math.cos(a) * r, cv + Math.sin(a) * r]; };
      const [u0, v0] = p(s / 9), [u1, v1] = p((s + 1.08) / 9); B(u0, v0, u1, v1, t * (1.25 - 0.5 * s / 9));
    }
    for (const [r, n, tt] of [[R, 28, t * 1.2], [R * 0.16, 10, t]]) for (let i = 0; i < n; i++) { if (worn(wear * 0.7)) continue; const a = i / n * TAU, b = (i + 1.04) / n * TAU; B(cu + Math.cos(a) * r, cv + Math.sin(a) * r, cu + Math.cos(b) * r, cv + Math.sin(b) * r, tt); }
  };
  /* a feather: a quill that leans a little, and barbs off both sides of it, longest in the middle */
  const feather = (B, cu, v0, v1, w, t, wear = 0.12, lean = 0.06) => {
    const H = v1 - v0, n = 15, q = (f) => [cu + lean * H * Math.sin(f * 2.2), v0 + H * f];
    for (let i = 0; i < n; i++) { const [a, b] = q(i / n), [c, e] = q((i + 1.03) / n); if (!worn(wear * 0.5)) B(a, b, c, e, t * 1.3); }
    for (let i = 2; i < n; i++) { const f = i / n, [u, v] = q(f), L = w * Math.sin(Math.PI * Math.min(1, f * 1.08)) * (0.55 + 0.45 * f); for (const s of [-1, 1]) if (!worn(wear)) B(u, v, u + s * L, v + L * 0.62, t); }
  };

  // ---- the wheel windows of the north wall: the wind turning in each, cusps like feather tips round the rim
  { const B = lined('z', ZN + 0.32, 1, STR.tracery, 0.22);
    for (const [cx, cy, R, arms, turn] of [[34, 34, 15.5, 10, -1], [0, 38, 11, 12, 1], [-34, 30, 7, 8, -1]]) {
      M.ink(0x4f5560, SURF.stone, 0.08);
      for (let i = 0; i < arms; i++) for (let s = 0; s < 10; s++) {
        const p = (q) => { const r = R * (0.13 + 0.86 * q), a = i / arms * TAU + turn * 1.15 * Math.pow(q, 0.9); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
        const [u0, v0] = p(s / 10), [u1, v1] = p((s + 1.06) / 10); B(u0, v0, u1, v1, 0.26 - 0.012 * s, 0.16);
      }
      for (let i = 0; i < arms * 2; i++) { const a = (i + 0.5) / (arms * 2) * TAU, c = Math.cos(a), s = Math.sin(a), tip = R * 0.8, w = R * 0.085;
        B(cx + c * R + -s * w, cy + s * R + c * w, cx + c * tip, cy + s * tip, 0.14, 0.14); B(cx + c * R - -s * w, cy + s * R - c * w, cx + c * tip, cy + s * tip, 0.14, 0.14); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = (i + 1.05) / 12 * TAU, r = R * 0.13; B(cx + Math.cos(a) * r, cy + Math.sin(a) * r, cx + Math.cos(b) * r, cy + Math.sin(b) * r, 0.22, 0.2); }
      M.ink(BAND, SURF.slab, 0.04); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, b = (i + 1) / 24 * TAU, r = R + 1.15; barZ(cx + Math.cos(a) * r, cy + Math.sin(a) * r, cx + Math.cos(b) * r, cy + Math.sin(b) * r, ZN + 0.08, 0.4, 0.04); }
      lit(STR.writing, () => { for (let i = 0; i < 72; i++) { if (rnd() < 0.15) continue; const a = (i + 0.5) / 72 * TAU, c = Math.cos(a), sn = Math.sin(a), r = R + 1.15; barZ(cx + c * (r - 0.26), cy + sn * (r - 0.26), cx + c * (r + 0.26), cy + sn * (r + 0.26), ZN + 0.125, 0.035, 0.012); if (i % 2) barZ(cx + c * r, cy + sn * r, cx + c * r - sn * 0.16, cy + sn * r + c * 0.16, ZN + 0.125, 0.03, 0.012); } });
    }
    M.at(0, 0, 0); }

  // ---- the arches under the great viaduct: cusps down their heads, a whorl in each spandrel, a keystone with the writing
  { const yu = V1 - 1.4;
    for (const [a, b] of k.arches) {
      const sp = b - a, ys = yu - 0.55 - sp * 0.866, mx = (a + b) / 2;
      for (const zr of [k.archZ[0] + 0.7, k.archZ[1] - 0.7]) {
        M.ink(0x5b606c, SURF.stone, 0.08);
        for (const side of [0, 1]) for (let i = 0; i < 5; i++) {           /* the upper half of each side */
          const th = (0.5 + (i + 0.5) / 5 * 0.5) * Math.PI / 3, t = side ? th : Math.PI - th, c = side ? a : b, px = c + Math.cos(t) * (sp - 0.5), py = ys + Math.sin(t) * (sp - 0.5);
          const nx = -(Math.cos(t)), ny = -(Math.sin(t)), tx = -ny, ty = nx, w = 0.34, d = 0.42;
          barZ(px - tx * w, py - ty * w, px + nx * d, py + ny * d, zr, 0.09, 0.66); barZ(px + tx * w, py + ty * w, px + nx * d, py + ny * d, zr, 0.09, 0.66);
          Z.box(px + nx * d * 0.5, zr, 0.42, 0.66, 0, py + ny * d - 0.12, py + 0.5);   /* (a cusp is solid: one who glides under an arch meets it) */
        }
      }
      for (const [zf, out] of [[k.archZ[0] + 0.25, -1], [k.archZ[1] - 0.25, 1]]) {
        const B = lined('z', zf, out, STR.relief * 1.4);
        M.ink(RELIEF, SURF.stone, 0.06); for (const sx of [-1, 1]) whorl(B, mx + sx * sp * 0.36, yu - 1.75, 1.25, 3, 0.07, 0.04, 1.6, sx);
        M.m.identity(); M.at(0, 0, 0); M.ink(0x5b606c, SURF.slab, 0.05).box(mx, yu - 0.75, zf - out * 0.25 + out * 0.72, 0.55, 0.75, 0.05, 0, 1); W.at(0, 0, 0); W.glow(STR.key, true).box(mx, yu - 0.75, zf - out * 0.25 + out * 0.775, 0.17, 0.52, 0.008, 0, 1);   /* (a column of the writing, the brightest of it, over the way on) */
      }
    }
    M.at(0, 0, 0); }

  // ---- the gates' writing in bands: along the viaduct's parapet, round every pier at head height and under its cap,
  //      on the newel of every flight. Cut, not lit
  for (const [x0, x1, z] of k.parapets) for (const o of [-1, 1]) cut('z', z + o * 0.2, o, x0, x1, V1 + 0.52, 0.19);
  for (const [x, z, hx, hz, y1] of k.piers) for (const vc of y1 - FL > 20 ? [FL + 3.0, y1 - 2.0] : [FL + 3.0]) {
    for (const o of [-1, 1]) { cut('x', x + o * hx, o, z - hz + 0.6, z + hz - 0.6, vc, 0.42); cut('z', z + o * hz, o, x - hx + 0.6, x + hx - 0.6, vc, 0.42); } }
  for (const [x, y, z] of k.newels) for (const o of [-1, 1]) { cut('x', x + o * 0.36, o, z - 0.3, z + 0.3, y + 1.05, 0.4); cut('z', z + o * 0.36, o, x - 0.3, x + 0.3, y + 1.05, 0.4); }
  M.at(0, 0, 0);

  // ---- capitals: three mouldings stepping out under each tall pier's cap, and the wind streaming across its long faces
  for (const [x, z, hx, hz, y1] of k.piers) if (y1 - FL > 20) {
    M.at(0, 0, 0); M.ink(0x565b66, SURF.stone, 0.08);
    for (let i = 0; i < 3; i++) M.box(x, y1 - 1.25 + i * 0.3, z, hx + 0.12 + i * 0.14, 0.13, hz + 0.12 + i * 0.14, 0, 0.9);
    M.ink(RELIEF, SURF.stone, 0.06);
    for (const s of [-1, 1]) { const B = lined('x', x + s * hx, s, STR.relief); for (let i = 0; i < 6; i++) { const v = y1 - 3.4 - i * 0.75, w = hz - 0.5; B(z - w, v - 0.5, z - w * 0.2, v + 0.1, 0.09, 0.07); B(z - w * 0.2, v + 0.1, z + w, v - 0.28, 0.09, 0.07); } }
  }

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

  // ---- a blind arcade down the flank of every great flight: pointed heads, tier under tier to the floor
  for (const [axis, at, out, u0, u1, ya, yb] of k.flanks) {
    const B = face(axis, at, out), n = Math.max(1, Math.round(Math.abs(u1 - u0) / 4)), du = (u1 - u0) / n, w = Math.abs(du) * 0.36;
    for (let i = 0; i < n; i++) {
      const u = u0 + du * (i + 0.5), top = Math.min(ya + (yb - ya) * i / n, ya + (yb - ya) * (i + 1) / n);
      for (let tier = 0; tier < 6; tier++) {
        const apex = top - 1.7 - tier * 10.5, H = Math.min(8.5, apex - FL - 0.6); if (H < 3.2) break;
        const spring = apex - Math.min(2.6, H * 0.36), foot = apex - H;
        M.ink(tier ? WORN : RELIEF, SURF.stone, 0.07);
        B(u - w, foot, u - w, spring, 0.16); B(u + w, foot, u + w, spring, 0.16); B(u - w, spring, u, apex, 0.16); B(u + w, spring, u, apex, 0.16); B(u - w - 0.3, foot, u + w + 0.3, foot, 0.14);
        if (H > 6 && !worn(0.2)) { B(u, foot, u, spring - 0.6, 0.07, 0.06); B(u, spring - 0.6, u - w * 0.6, spring + 0.5, 0.07, 0.06); B(u, spring - 0.6, u + w * 0.6, spring + 0.5, 0.07, 0.06); }
      }
    }
  }
  M.at(0, 0, 0);

  // ---- great reliefs on the walls, where a landing's fire or the day down a shaft reaches them: whorls and feathers
  M.ink(RELIEF, SURF.stone, 0.06);
  { const Ww = lined('x', -(CX - 0.02), 1, STR.relief), E = lined('x', CX - 0.02, -1, STR.relief), N = lined('z', ZN + 0.02, 1, STR.relief), S = lined('z', ZS - 0.02, -1, STR.relief);
    whorl(Ww, -72.2, -3, 5, 5, 0.2, 0.14); feather(Ww, -97.2, -25, -5, 3.4, 0.16, 0.14);
    whorl(E, -172.2, -9, 5, 5, 0.2, 0.14, 1.25, -1); feather(E, -147.2, -4, 15, 3.4, 0.16, 0.14, -0.06); whorl(E, -134.7, 14, 4.6, 4, 0.2, 0.16);
    feather(N, -24.2, 4, 21, 3, 0.16, 0.12); feather(N, 25.7, 2, 19, 3, 0.16, 0.12, -0.06);
    whorl(S, 0, 57, 7, 7, 0.26, 0.1);
  }
  M.at(0, 0, 0);

  // ---- the paving: a band of paler flags along the way across the floor, feathered the way it goes; a rose of the
  //      winds where each shaft's light lands; the same on the ledge, toward the stair down
  { const lay = (pts, y, half) => {
      const B = lined('y', y, 1, STR.paving, 0.3);
      for (let i = 0; i + 1 < pts.length; i++) {
        const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L, nx = -dz, nz = dx;
        M.ink(INLAY, SURF.slab, 0.05);
        for (const s of [-1, 1]) B(x0 + nx * s * half, z0 + nz * s * half, x1 + nx * s * half, z1 + nz * s * half, 0.11);
        for (let d = 1.2; d < L - 0.6; d += 2.4) { const px = x0 + dx * d, pz = z0 + dz * d, b = half * 0.78; for (const s of [-1, 1]) B(px + nx * s * b - dx * 0.9, pz + nz * s * b - dz * 0.9, px + dx * 0.5, pz + dz * 0.5, 0.075); }
      }
    };
    lay(k.floorWay, FL, 1.7); lay(k.ledgeWay, 0, 1.1);
    for (const [cx, cz, r] of k.shafts) {
      const B = lined('y', FL, 1, STR.paving, 0.3); M.ink(INLAY, SURF.slab, 0.05);
      for (const [rr, n] of [[r + 1.5, 32], [r * 0.45, 16]]) for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1.03) / n * TAU; B(cx + Math.cos(a) * rr, cz + Math.sin(a) * rr, cx + Math.cos(b) * rr, cz + Math.sin(b) * rr, 0.1); }
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + 0.2, r0 = r * 0.45, r1 = (r + 1.5) * (i % 2 ? 0.78 : 1); B(cx + Math.cos(a) * r0, cz + Math.sin(a) * r0, cx + Math.cos(a + 0.35) * r1, cz + Math.sin(a + 0.35) * r1, 0.07); }
    }
    M.at(0, 0, 0); }

  // ---- wear: cracks across the floor and down the walls from the slots, and stone that has fallen
  { M.ink(CRACK, SURF.plain, 0);
    const F = face('y', FL, 1);
    for (const [x, z, a0, n] of k.cracks) { let px = x, pz = z, a = a0; for (let i = 0; i < n; i++) { a += (rnd() - 0.5) * 1.3; const L = 0.8 + rnd() * 1.8, qx = px + Math.cos(a) * L, qz = pz + Math.sin(a) * L; F(px, pz, qx, qz, 0.035 + 0.03 * rnd(), 0.008); if (rnd() < 0.3) F(px, pz, px + Math.cos(a + 1.1) * L * 0.6, pz + Math.sin(a + 1.1) * L * 0.6, 0.025, 0.008); px = qx; pz = qz; } }
    for (const [axis, at, out, u, v, n] of k.wallCracks) { const B = face(axis, at, out); let pu = u, pv = v; for (let i = 0; i < n; i++) { const qu = pu + (rnd() - 0.5) * 1.6, qv = pv - 1 - rnd() * 1.8; B(pu, pv, qu, qv, 0.05 + 0.04 * rnd(), 0.015); pu = qu; pv = qv; } }
    M.at(0, 0, 0);
    for (const [x, z, n] of k.heaps) for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, r = Math.sqrt(rnd()) * 3.2, s = 0.5 + rnd() * 1.1, bx = x + Math.cos(a) * r, bz = z + Math.sin(a) * r;
      M.ink(0x555a65, SURF.block, 0.12).box(bx, FL + s * 0.42, bz, s, s * 0.45, s * (0.6 + rnd() * 0.5), rnd() * 3, 0.6); Z.circle(bx, bz, s * 0.85, FL - 1, FL + s * 0.85);
    }
  }
  M.at(0, 0, 0);
}
