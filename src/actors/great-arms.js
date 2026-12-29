/* global THREE */
// The great axes and the mauls (Session 4078; Michael, 29 Dec 2026: "we should have 2-handed axes and hammers/mauls."), one of each in each of the six
// metals, as the great blade is. gear.js hangs these rows in its own table and hands over what it makes shapes with; how the hand of each metal goes is written
// there (docs/design/metals.md, "How each metal is told").
//   Each lies as every held thing does: along -Z from the right hand's grip at the origin, the left hand's behind it, its cutting side at -Y. A great axe reaches
// 1.3 m and a maul 1.2, whatever they are made of (the great blade is 1.5). A maul's head lies along Y, with a face at each end, so that either may go first
// (actors/facefirst.js). The one rule beyond gear.js's: it is told by its outline from forty metres, so a head is as broad as a man's chest and nothing on it is small.
export function greatArms(K) {
  const { Shape, grip, turned, crescent, drum, wheel, feather, lump, splinter } = K, PI = Math.PI;
  /* the haft: from its foot, past both hands, to `end`; two grips, and bare wood between */
  const haft = (M, wood, hide, wire, end, r = 0.0165) => { M.bar([[0.36, r * 1.08, r * 1.3], [0.1, r, r * 1.2], [-0.6, r, r * 1.2], [end, r, r * 1.2]], wood, 8); grip(M, -0.1, 0.1, r * 1.12, hide, wire); grip(M, 0.17, 0.33, r * 1.12, hide, wire); };
  const flip = (L) => L.map(([y, z]) => [-y, z]);
  /* what is made along Z by itself, laid across the haft at height z: its two ends are the faces */
  const across = (M, z, draw) => { const F = new Shape(M.tone); draw(F); for (let i = 0; i < F.pos.length; i += 3) M.pos.push(F.pos[i], -F.pos[i + 2], F.pos[i + 1] + z); M.col.push(...F.col); };
  /* a moon: from angle -a to a about (Y, Z), its outer edge on `R`, and how broad it is there by `w(k)`, k -1 to 1 */
  const moon = (M, Y, Z, R, a, w, t, hex, edge, back, N = 14) => {
    const P = (i) => { const k = i / N * 2 - 1, q = k * a, b = w(k); return [[Y - R * Math.cos(q), Z + R * Math.sin(q)], [Y - (R - b) * Math.cos(q), Z + (R - b) * Math.sin(q)]]; };
    for (let i = 0; i < N; i++) {
      const [o0, i0] = P(i), [o1, i1] = P(i + 1), o = [0, (o0[0] + i1[0]) / 2, (o0[1] + i1[1]) / 2], mid = (p, q) => [p[0] + (q[0] - p[0]) * 0.36, p[1] + (q[1] - p[1]) * 0.36], a0 = mid(o0, i0), a1 = mid(o1, i1);
      for (const s of [1, -1]) { M.quad([s * 0.001, ...o0], [s * 0.001, ...o1], [s * t, ...a1], [s * t, ...a0], edge, o); M.quad([s * t, ...a0], [s * t, ...a1], [s * t * 0.75, ...i1], [s * t * 0.75, ...i0], hex, o); }
      M.quad([t * 0.75, ...i0], [t * 0.75, ...i1], [-t * 0.75, ...i1], [-t * 0.75, ...i0], back, [0, ...o0]);
    }
  };
  const Z = -1.08, V = -1.06;   /* the middle of an axe's head, and of a maul's */
  return {
    // ---- the great axes
    /* cast: a fan as broad as a shield on a waisted neck, three ribs down it, and a round knob to balance it */
    bronzegreataxe(M) {
      const [m, e, d] = K.BRONZE; haft(M, K.ASH, K.RED, 0, -1.24); drum(M, 0.345, 0.032, d);
      M.plate([[0, Z + 0.06], [0, Z - 0.06], [-0.13, Z - 0.052], [-0.24, Z - 0.12], [-0.31, Z - 0.3], [-0.375, Z - 0.2], [-0.402, Z], [-0.375, Z + 0.2], [-0.31, Z + 0.3], [-0.24, Z + 0.12], [-0.13, Z + 0.052]], [-0.23, Z], 0.02, m, e, 0.76);
      for (const q of [-0.5, 0, 0.5]) for (const s of [1, -1]) M.along([[s * 0.017, -0.07, Z + q * 0.05, 0.009], [s * 0.02, -0.2, Z + q * 0.13, 0.008], [s * 0.011, -0.33, Z + q * 0.36, 0.003]], d);
      M.bar([[Z + 0.1, 0.028, 0.033], [Z + 0.075, 0.037, 0.044], [Z - 0.075, 0.037, 0.044], [Z - 0.1, 0.028, 0.033]], d, 10); for (const z of [Z + 0.078, Z - 0.078]) M.bar([[z + 0.01, 0.042, 0.049], [z - 0.01, 0.042, 0.049]], e, 10);
      M.along([[0, 0.03, Z, 0.026], [0, 0.085, Z, 0.02]], d); { const g = new THREE.SphereGeometry(0.055, 12, 8); g.translate(0, 0.125, Z); M.add(g, m); } return { len: 1.3, great: true };
    },
    /* hammered square: one long bearded bit, straight as a gate, and a hammer's poll behind it */
    irongreataxe(M) {
      const I = K.IRON; haft(M, K.ASH, K.HIDE, 0, -1.26); wheel(M, 0.362, 0.033, I[2], I[1]);
      M.plate([[0.0, Z + 0.075], [0.0, Z - 0.125], [-0.28, Z - 0.17], [-0.36, Z - 0.16], [-0.375, Z + 0.3], [-0.33, Z + 0.35], [-0.27, Z + 0.33], [-0.215, Z + 0.16], [-0.1, Z + 0.09]], [-0.2, Z - 0.005], 0.019, I[0], I[1], 0.8);
      M.box(0.062, 0.1, 0.2, 0, 0, Z - 0.02, I[2]); for (const z of [Z + 0.065, Z - 0.105]) M.box(0.068, 0.106, 0.022, 0, 0, z, I[0]); M.box(0.056, 0.085, 0.13, 0, 0.09, Z - 0.02, I[0]).box(0.062, 0.016, 0.138, 0, 0.132, Z - 0.02, I[1]);
      for (const x of [1, -1]) { M.box(0.007, 0.024, 0.34, x * 0.0185, 0, Z + 0.25, I[2]); for (const z of [0.16, 0.26, 0.36]) M.ball(0.0085, [x * 0.022, 0, Z + z], I[1]); } return { len: 1.3, great: true };
    },
    /* drawn to points: a bit to each side, every horn sharp, and a spike to finish */
    steelgreataxe(M) {
      const [m, e, d] = K.STEEL; haft(M, K.WALNUT, K.OXHIDE, K.GILT, -1.24); M.bar([[0.345, 0.018], [0.37, 0.034], [0.4, 0.026], [0.43, 0.002]], d, 6);
      const L = [[-0.02, Z + 0.055], [-0.02, Z - 0.055], [-0.1, Z - 0.085], [-0.18, Z - 0.16], [-0.235, Z - 0.29], [-0.3, Z - 0.17], [-0.325, Z], [-0.3, Z + 0.17], [-0.235, Z + 0.29], [-0.18, Z + 0.16], [-0.1, Z + 0.085]];
      M.plate(L, [-0.18, Z], 0.018, m, e, 0.72); M.plate(flip(L), [0.18, Z], 0.018, m, e, 0.72);
      M.box(0.054, 0.082, 0.14, 0, 0, Z, d); for (const z of [Z + 0.074, Z - 0.074]) M.box(0.058, 0.086, 0.015, 0, 0, z, K.GILT); for (const s of [1, -1]) { M.hoop(0.026, 0.0065, [s * 0.02, -0.135, Z], 'x', K.GILT, 10); M.hoop(0.026, 0.0065, [s * 0.02, 0.135, Z], 'x', K.GILT, 10); }
      for (const x of [1, -1]) M.box(0.007, 0.022, 0.3, x * 0.0185, 0, Z + 0.22, d); M.bar([[Z - 0.12, 0.024], [Z - 0.17, 0.021], [Z - 0.36, 0.002]], m, 4); return { len: 1.3, great: true, faced: 2 };
    },
    /* a thin moon held off the haft on three arms, all daylight between, and a wing swept up behind */
    mithrilgreataxe(M) {
      const [m, e, d] = K.MITHRIL, S = K.SILVER; haft(M, K.WALNUT, K.NAVY, S, -1.24, 0.0152); M.bar([[0.345, 0.016], [0.37, 0.026], [0.4, 0.015], [0.44, 0.002]], S, 6);
      moon(M, -0.1, Z, 0.29, 1.28, (k) => 0.012 + 0.076 * Math.cos(k * PI / 2) ** 0.8, 0.0115, m, e, d);
      for (const s of [-1, 0, 1]) M.along([[0, 0, Z + s * 0.05, 0.017], [0, -0.12, Z + s * 0.095, 0.0115], [0, -0.215, Z + s * 0.16, 0.0085], [0, -0.1 - 0.232 * Math.cos(s * 0.75), Z + 0.232 * Math.sin(s * 0.75), 0.006]], S);
      for (const [y, z, w] of [[0.27, -0.27, 0.026], [0.25, -0.13, 0.024], [0.2, -0.01, 0.022]]) feather(M, [[0.008, Z + 0.05, 0.016], [y * 0.55, Z + 0.05 + z * 0.35, w], [y * 0.9, Z + 0.03 + z * 0.75, w * 0.85], [y, Z + z, 0.001]], m, S, 0.0085);
      M.bar([[Z + 0.1, 0.021, 0.026], [Z + 0.08, 0.026, 0.032], [Z - 0.08, 0.026, 0.032], [Z - 0.1, 0.021, 0.026]], d, 8); for (const x of [1, -1]) M.ball(0.022, [x * 0.026, 0, Z], K.BLUE); M.bar([[Z - 0.16, 0.019], [Z - 0.19, 0.024], [Z - 0.35, 0.002]], S, 6); return { len: 1.3, great: true };
    },
    /* a crescent so deep that its horns all but close, with the haft going through the ring of it, and half a sun behind */
    orichalcumgreataxe(M) {
      const [m, e, d] = K.ORICH, G = K.SUNGOLD, E = K.SUN_EDGE; haft(M, K.WALNUT, K.WINE, G, -1.24, 0.017); M.hoop(0.032, 0.0095, [0, 0, 0.388], 'x', m, 12, 5);
      moon(M, -0.145, Z, 0.255, 2.25, (k) => 0.01 + 0.128 * Math.cos(k * PI / 2) ** 0.7, 0.0185, m, e, d, 18);
      M.box(0.03, 0.17, 0.075, 0, -0.1, Z, d); M.box(0.056, 0.082, 0.15, 0, 0, Z, d); for (const z of [Z + 0.08, Z - 0.08]) M.box(0.062, 0.088, 0.018, 0, 0, z, G);
      for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.42, l = i % 2 ? 0.125 : 0.18, q = (b, r) => [0.035 + Math.cos(b) * r, Z + Math.sin(b) * r]; M.plate([q(a - 0.22, 0.05), q(a, l), q(a + 0.22, 0.05)], q(a, 0.07), 0.014, G, E, 0.6); }
      for (const s of [1, -1]) M.hoop(0.034, 0.008, [s * 0.031, 0, Z], 'x', G, 14, 5); M.bar([[-1.23, 0.022], [-1.262, 0.026], [-1.285, 0.014]], G, 8); return { len: 1.3, great: true };
    },
    /* one flake as broad as a cartwheel's half, its bit five great teeth, lashed in a split haft; the spall it left stands out behind */
    adamantgreataxe(M) {
      const A = K.ADAM; haft(M, K.PINE, K.TAR, K.ADAM_MID, -1.24, 0.0175); lump(M, 0.036, [0, 0, 0.375], 1.1, 1);
      const c = [-0.16, Z], L = [[0.05, Z + 0.055], [0.05, Z - 0.075]], N = 6; for (let i = 0; i < N; i++) { const p = (k) => [-1.28 + 2.56 * k, 0.235 + 0.045 * Math.cos(k * 6 + 0.6)], [a, r] = p(i / N), [b, q] = p((i + 1) / N); L.push([c[0] + 0.02 - Math.cos(a) * r, c[1] + Math.sin(a) * r], [c[0] + 0.02 - Math.cos(b - 0.02) * (q - 0.07), c[1] + Math.sin(b - 0.02) * (q - 0.07)]); }
      M.plate(L, [-0.13, Z], 0.025, A[0], A[1], 0.56); for (const s of [1, -1]) for (const [y, z, w] of [[-0.13, 0.06, 0.05], [-0.17, -0.07, 0.045], [-0.09, -0.01, 0.036], [-0.22, 0.03, 0.034]]) M.tri([s * 0.0255, y, Z + z - w], [s * 0.0255, y - w, Z + z + w * 0.6], [s * 0.029, y + w, Z + z + w * 0.4], w > 0.04 ? K.ADAM_MID : A[2], [0, y, Z + z]);
      splinter(M, [0, 0.02, Z + 0.02], [0, 0.23, Z - 0.07], 0.042); splinter(M, [0, 0.02, Z - 0.03], [0, 0.14, Z - 0.21], 0.028); splinter(M, [0, 0.02, Z + 0.04], [0, 0.13, Z + 0.12], 0.024);
      M.box(0.06, 0.078, 0.15, 0, 0, Z - 0.01, K.TAR); for (const z of [0.05, 0.015, -0.02, -0.055]) M.box(0.066, 0.084, 0.013, 0, 0, Z + z, 0x3a332c); return { len: 1.3, great: true };
    },
    // ---- the mauls
    /* a bell-founder's barrel: it swells in the middle, a cord cast round it at each end, a ring of knobs on each face */
    bronzemaul(M) {
      const [m, e, d] = K.BRONZE; haft(M, K.ASH, K.RED, 0, -1.2, 0.0175); drum(M, 0.345, 0.033, d);
      across(M, V, (F) => {
        F.bar([[0.2, 0.082], [0.185, 0.094], [0.1, 0.106], [0, 0.112], [-0.1, 0.106], [-0.185, 0.094], [-0.2, 0.082]], m, 16); for (const s of [1, -1]) { F.bar([[s * 0.155 + 0.012, 0.107], [s * 0.155 - 0.012, 0.107]], e, 16); F.bar([[s * 0.075 + 0.007, 0.115], [s * 0.075 - 0.007, 0.115]], d, 16); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; F.ball(0.019, [Math.cos(a) * 0.062, Math.sin(a) * 0.062, s * 0.2], e); } F.ball(0.03, [0, 0, s * 0.2], d); }
      });
      M.bar([[V + 0.19, 0.022], [V + 0.16, 0.037], [V + 0.09, 0.03]], d, 10); M.bar([[V - 0.1, 0.034], [V - 0.13, 0.04], [V - 0.15, 0.02]], d, 10); return { len: 1.2, great: true };
    },
    /* a square block with its corners knocked off, two bands and four straps. It was never meant to be looked at */
    ironmaul(M) {
      const I = K.IRON; haft(M, K.ASH, K.HIDE, 0, -1.19, 0.0175); wheel(M, 0.362, 0.033, I[2], I[1]);
      across(M, V, (F) => { F.bar([[0.205, 0.108], [0.19, 0.128], [-0.19, 0.128], [-0.205, 0.108]], I[0], 4); for (const s of [1, -1]) { F.bar([[s * 0.13 + 0.019, 0.136], [s * 0.13 - 0.019, 0.136]], I[2], 4); F.bar([[s * 0.206 + 0.004, 0.107], [s * 0.206 - 0.004, 0.107]], I[1], 4); } });
      for (const x of [1, -1]) { M.box(0.008, 0.03, 0.42, x * 0.021, 0, V + 0.25, I[2]); for (const z of [0.16, 0.28, 0.4]) M.ball(0.01, [x * 0.025, 0, V + z], I[1]); } M.box(0.05, 0.062, 0.035, 0, 0, V + 0.1, I[2]).box(0.05, 0.062, 0.035, 0, 0, V - 0.105, I[2]); return { len: 1.2, great: true };
    },
    /* waisted at the haft and broad at each face, and each face nine points, as a mason's hammer has */
    steelmaul(M) {
      const [m, e, d] = K.STEEL; haft(M, K.WALNUT, K.OXHIDE, K.GILT, -1.2); M.bar([[0.345, 0.018], [0.37, 0.034], [0.4, 0.026], [0.43, 0.002]], d, 6);
      across(M, V, (F) => {
        for (const s of [1, -1]) { const R = [[0.0, 0.064], [0.05, 0.066], [0.105, 0.112], [0.185, 0.122], [0.2, 0.112]].map(([z, r]) => [s * z, r]); F.bar(s > 0 ? R.reverse() : R, m, 8); F.bar([[s * 0.17 + 0.009, 0.1265], [s * 0.17 - 0.009, 0.1265]], d, 8); F.bar([[s * 0.06 + 0.007, 0.079], [s * 0.06 - 0.007, 0.079]], K.GILT, 8);
          for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) { const q = [x * 0.058, y * 0.058], h = 0.027, z0 = s * 0.198, z1 = s * 0.243, C = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([a, b]) => [q[0] + a, q[1] + b, z0]); for (let i = 0; i < 4; i++) F.tri(C[i], C[(i + 1) % 4], [q[0], q[1], z1], i % 2 ? e : m, [q[0], q[1], z0 - s * 0.02]); } }
      });
      for (const x of [1, -1]) M.box(0.007, 0.022, 0.3, x * 0.0185, 0, V + 0.22, d); M.bar([[V + 0.1, 0.028], [V + 0.075, 0.036], [V + 0.05, 0.036]], K.GILT, 8); M.bar([[V - 0.06, 0.034], [V - 0.09, 0.03], [V - 0.22, 0.002]], m, 4); return { len: 1.2, great: true };
    },
    /* two plates, eight ribs bowed out between them, and in the cage of it a blue stone and the light */
    mithrilmaul(M) {
      const [m, e, d] = K.MITHRIL, S = K.SILVER; haft(M, K.WALNUT, K.NAVY, S, -1.17, 0.0155); M.bar([[0.345, 0.016], [0.37, 0.026], [0.4, 0.015], [0.44, 0.002]], S, 6);
      across(M, V, (F) => {
        for (const s of [1, -1]) { F.bar([[s * 0.165 + 0.024, 0.104], [s * 0.165 + 0.012, 0.118], [s * 0.165 - 0.012, 0.118], [s * 0.165 - 0.024, 0.104]], m, 12); F.hoop(0.118, 0.0075, [0, 0, s * 0.165], 'z', S, 24, 5); F.hoop(0.06, 0.009, [0, 0, s * 0.19], 'z', e, 16, 5); }
        for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * PI * 2, c = Math.cos(a), q = Math.sin(a), P = [[-0.15, 0.09], [-0.085, 0.119], [0, 0.128], [0.085, 0.119], [0.15, 0.09]].map(([z, r], j) => [c * r, q * r, z, j === 2 ? 0.0115 : 0.0095]); F.along(P, i % 2 ? S : e); }
      });
      { const g = new THREE.OctahedronGeometry(0.056, 0); g.scale(1, 1.35, 1); g.translate(0, 0, V); M.add(g, K.BLUE); } M.bar([[V + 0.16, 0.018], [V + 0.135, 0.03], [V + 0.1, 0.022]], S, 8);
      for (const y of [1, -1]) feather(M, [[0, V - 0.1, 0.014], [y * 0.04, V - 0.16, 0.018], [y * 0.085, V - 0.215, 0.014], [y * 0.14, V - 0.255, 0.001]], m, S, 0.008); M.bar([[V - 0.1, 0.02], [V - 0.13, 0.024], [V - 0.21, 0.002]], S, 6); return { len: 1.2, great: true };
    },
    /* a drum of red gold with a sun on either face, its rays past the rim, belted in gold */
    orichalcummaul(M) {
      const [m, e, d] = K.ORICH, G = K.SUNGOLD, E = K.SUN_EDGE; haft(M, K.WALNUT, K.WINE, G, -1.2, 0.0175); M.hoop(0.032, 0.0095, [0, 0, 0.388], 'x', m, 12, 5);
      across(M, V, (F) => {
        F.bar([[0.19, 0.09], [0.17, 0.112], [0.05, 0.1], [-0.05, 0.1], [-0.17, 0.112], [-0.19, 0.09]], m, 14); for (const z of [0.05, -0.05]) F.bar([[z + 0.01, 0.107], [z - 0.01, 0.107]], G, 14);
        for (const s of [1, -1]) { { const g = new THREE.SphereGeometry(0.068, 14, 7); g.scale(1, 1, 0.5); g.translate(0, 0, s * 0.188); F.add(g, G); } for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, l = i % 2 ? 0.128 : 0.168, w = 0.17, q = (b, r, z) => [Math.cos(b) * r, Math.sin(b) * r, z], t = q(a, l, s * 0.172), o = q(a, 0.09, s * 0.17), A = q(a - w, 0.074, s * 0.186), B = q(a + w, 0.074, s * 0.186), C = q(a, 0.09, s * 0.207), D = q(a, 0.09, s * 0.155); F.quad(A, C, B, D, G, [0, 0, s * 0.17]); F.tri(A, C, t, E, o); F.tri(B, C, t, G, o); F.tri(A, D, t, d, o); F.tri(B, D, t, d, o); } }
      });
      M.box(0.05, 0.07, 0.045, 0, 0, V + 0.115, d); M.bar([[V + 0.155, 0.024], [V + 0.14, 0.036], [V + 0.12, 0.036]], G, 8); M.bar([[V - 0.1, 0.034], [V - 0.13, 0.03], [V - 0.15, 0.036], [V - 0.17, 0.016]], G, 8); return { len: 1.2, great: true };
    },
    /* a boulder of it. Whoever knapped the rest struck them from this, and it is the one that was not hurt */
    adamantmaul(M) {
      haft(M, K.PINE, K.TAR, K.ADAM_MID, -1.18, 0.0185); lump(M, 0.036, [0, 0, 0.375], 1.1, 3);
      const F = new Shape(M.tone); lump(F, 0.142, [0, 0, 0], 1.55, 0.6); for (let i = 0; i < F.pos.length; i += 3) M.pos.push(F.pos[i] * 0.94, -F.pos[i + 2], F.pos[i + 1] * 0.98 + V); M.col.push(...F.col);
      for (const [y, x, z, Y, X, Q, r] of [[-0.12, 0.03, 0.02, -0.265, 0.02, -0.05, 0.05], [-0.1, -0.04, -0.03, -0.235, -0.07, -0.11, 0.036], [0.12, -0.02, 0.0, 0.262, 0.0, 0.055, 0.05], [0.1, 0.04, -0.04, 0.215, 0.08, -0.12, 0.036], [0.0, 0.07, -0.08, 0.03, 0.12, -0.2, 0.036]]) splinter(M, [x, y, V + z], [X, Y, V + Q], r);
      for (const y of [-0.05, 0.05]) M.along([[0.128, y, V + 0.02, 0.0115], [0.1, y, V + 0.115, 0.0115], [0, y * 0.4, V + 0.165, 0.0115], [-0.1, y, V + 0.115, 0.0115], [-0.128, y, V + 0.02, 0.0115], [-0.1, y, V - 0.115, 0.0115], [0, y, V - 0.16, 0.0115], [0.1, y, V - 0.115, 0.0115]], K.TAR, true); M.bar([[V + 0.21, 0.024], [V + 0.18, 0.034], [V + 0.12, 0.03]], K.TAR, 8); return { len: 1.2, great: true };
    },
  };
}
