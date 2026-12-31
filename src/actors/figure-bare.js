// One dressed down to their linen (Session 4095; Michael, 29 Dec 2026: "should be able to strip down bare (but keep underwear on - briefs for male characters, bra /
// underwear for female). No full nudity, but should have the option to unequip everything").
//
//   A look says `linen: true`, and that is the only way it is asked. No coat, sleeve, belt, breeches or boot of its own is then drawn: a man stands in short linen
//   drawers tied at the waist, a woman in the same and a linen breast band. What is worn on the head, the hands, the legs and the back still goes on over it. A look with
//   `woman` has the woman's; whoever's body it is, the player's too, that one key decides.
//   The linen is part of the body: it is no item, it cannot be taken off, and there is nothing drawn under it. NOBODY YOUNG IS EVER DRAWN SO: `linenOf` dresses a look
//   with `child` again whatever asked (`grown`), and every body in the game is made through it (figure-shape.js, `shape`).
//   Plain anatomy, as a figure in a museum stands: no more than one in underclothes shows.
//
// This file imports nothing: figure-shape.js, which a thread reads too, hands it its tools (`KIT`).
export const grown = (s) => !(s.child || s.young || s.kid !== undefined);
/* what a coat, its sleeves, its skirts and the belt are made from, in a look: none of it is on one in their linen */
const CLOTHES = ['armour', 'surcoat', 'cuirass', 'under', 'coat', 'metal', 'mantle', 'apron', 'pauldron', 'bracer', 'dress', 'rags', 'skirt', 'oneBoot', 'fire'];
export function linenOf(s) { if (!s.linen) return s; if (!grown(s)) { delete s.linen; return s; } for (const k of CLOTHES) delete s[k]; s.sleeve = s.tunic = s.trousers = s.skin; if (!s.greaves) s.boots = s.skin; return s; }
/* One who bathes (`bathe`, Session 4089) is one in their linen with breeches or a shift over it, of the bath's own cloth, and nobody young is that either: they keep the clothes they have */
export function bathing(s) { if (!s.bathe) return s; if (!grown(s)) { delete s.bathe; if (s.tunic === s.skin) s.tunic = s.sleeve = s.trousers; return s; } s.cloth = s.trousers; s.boots = s.skin; if (s.bathe === 'bare') s.linen = s.cloth; return s; }

const LINEN = 0xc0b190, WAIST = 1.022, HEM = 0.735, BAND = [1.243, 1.405];

/* a bare arm and a bare leg, down their length: [y, half across, half before, half behind, how far out its middle is, how far back] */
const ARM = [[1.473, 0.012, 0.012, 0.012, -0.024, 0], [1.466, 0.036, 0.036, 0.036, -0.019, 0], [1.446, 0.055, 0.056, 0.056, -0.009, 0], [1.41, 0.062, 0.064, 0.063, -0.001, 0], [1.36, 0.058, 0.062, 0.059, 0.001, -0.001], [1.3, 0.051, 0.058, 0.055, 0, -0.002],
  [1.23, 0.046, 0.05, 0.05, 0, -0.001], [1.18, 0.0435, 0.045, 0.047, 0, 0.001], [1.15, 0.0435, 0.043, 0.047, 0.001, 0.002], [1.11, 0.046, 0.045, 0.044, 0.002, -0.001], [1.06, 0.0435, 0.043, 0.04, 0.001, -0.002], [1.0, 0.036, 0.037, 0.034, 0, -0.001], [0.95, 0.0275, 0.0315, 0.03, 0, 0], [0.915, 0.0235, 0.0295, 0.0285, 0, 0], [0.9, 0.022, 0.0285, 0.0275, 0, 0], [0.886, 0.014, 0.02, 0.02, 0, 0]];
const LEG = [[1.0, 0.03, 0.06, 0.066, -0.016, 0.004], [0.975, 0.06, 0.082, 0.09, -0.012, 0.004], [0.93, 0.083, 0.096, 0.104, -0.003, 0.004], [0.86, 0.09, 0.098, 0.098, 0, 0.001], [0.76, 0.083, 0.092, 0.087, 0, -0.002], [0.68, 0.074, 0.083, 0.077, 0, -0.003], [0.61, 0.065, 0.073, 0.067, 0, -0.003], [0.555, 0.0595, 0.065, 0.06, 0, -0.002],
  [0.51, 0.0565, 0.06, 0.0575, 0, 0], [0.465, 0.054, 0.0535, 0.059, 0.001, 0.003], [0.41, 0.0545, 0.05, 0.068, 0.002, 0.005], [0.36, 0.052, 0.047, 0.067, 0.002, 0.005], [0.3, 0.046, 0.043, 0.057, 0.001, 0.005], [0.23, 0.038, 0.038, 0.045, 0, 0.005], [0.16, 0.0325, 0.0355, 0.038, 0, 0.006], [0.11, 0.0325, 0.036, 0.036, 0, 0.007], [0.075, 0.031, 0.034, 0.034, 0, 0.008], [0.045, 0.024, 0.026, 0.026, 0, 0.01]];
const FOOT = [[0.068, 0.008, 0.026, 0], [0.062, 0.02, 0.046, 0], [0.047, 0.029, 0.066, 0], [0.02, 0.032, 0.082, 0], [-0.012, 0.0325, 0.084, 0.001], [-0.045, 0.034, 0.073, 0.003], [-0.08, 0.038, 0.057, 0.004], [-0.115, 0.042, 0.042, 0.004], [-0.142, 0.043, 0.031, 0.003], [-0.158, 0.04, 0.023, 0.002]];

export function bareBody(M, s, Q, K, body) {
  const { sm, lerp, gs, C, mul, worn, sect, curve, wTorso, wArm, wLeg, wmix } = K, { trunk, TK, wo, k, kl, ax: AX, skin } = body;
  const lin = C(s.bathe ? s.cloth : LINEN), far = Q.seg <= 6, near = Q.extras >= 1, man = 1 - wo, seg = far ? 8 : near ? 30 : 16, cloth = (p, t = 1) => mul(worn(lin, p, 0.05), t);
  const flesh = (p, t = 1) => mul(skin, t * (1 + 0.012 * Math.sin(p[1] * 31 + p[0] * 17)));
  const ys = (L, more) => [...new Set(L.concat(more).map((y) => Math.round(y * 1e4) / 1e4))].sort((a, b) => b - a), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const AK = curve(ARM), LK = curve(LEG), F = curve(FOOT), LX = 0.095, y0 = 0.002; let NK = null, trapOf = null;

  /* the trunk with no coat on it: a finger slimmer, and what lies under the skin as relief, and as a little shade in its hollows */
  const cut = 1 + 0.8 * (s.brawn || 0);   /* how plainly the muscle shows: a strong body's stands out more (Session 4116) */
  const slim = (y) => 1 - 0.07 * sm(1.3, 1.42, y) - 0.06 * sm(1.45, 1.5, y) - 0.2 * sm(1.515, 1.54, y);
  const at = (y, c, sn, grow = 0) => {
    const p = trunk(y, c, sn); p[0] *= slim(y);   /* the ribs go up inside the arms, and its top is inside the neck */
    if (y > 1.5) p[2] = TK(y)[4] + (p[2] - TK(y)[4]) * (1 - 0.3 * sm(1.515, 1.54, y)); const x = p[0], ax = Math.abs(x), z0 = TK(y)[4], f = sm(0.1, 0.75, -sn), b = sm(0.1, 0.75, sn); let d = -0.007 * sm(1.5, 1.44, y) + 0.007 * gs(y - 1.09, 0.045), t = 1;
    if (!far) {
      const chest = gs(y - 1.368, 0.036) * gs(ax - 0.075, 0.042) * f, fold = gs(y - 1.316 - 0.016 * sm(0.08, 0.14, ax), 0.01) * sm(0.015, 0.05, ax) * sm(0.15, 0.115, ax) * f;
      d += man * 0.012 * cut * chest; t -= man * 0.14 * cut * fold;
      const mid = gs(ax, 0.012) * f * (sm(1.1, 1.14, y) * sm(1.3, 1.26, y) + man * sm(1.315, 1.335, y) * sm(1.43, 1.4, y)); d -= 0.0036 * cut * mid; t -= 0.08 * cut * mid;
      const belly = (gs(y - 1.225, 0.02) + gs(y - 1.165, 0.02)) * gs(ax - 0.034, 0.02) * f; d += (0.003 * man + 0.0006) * cut * belly; t -= (cut - 1) * 0.1 * (gs(y - 1.195, 0.006) + gs(y - 1.135, 0.006) + gs(y - 1.255, 0.006)) * gs(ax - 0.034, 0.022) * f;
      t -= (0.05 * man + 0.02) * cut * gs(ax - 0.076, 0.012) * f * sm(1.06, 1.1, y) * sm(1.28, 1.22, y);
      const cy = 1.462 + 0.016 * sm(0.03, 0.15, ax), collar = gs(y - cy, 0.0075) * sm(0.018, 0.035, ax) * sm(0.16, 0.13, ax) * f; d += 0.0045 * collar; t += 0.04 * collar; t -= 0.08 * gs(y - cy + 0.017, 0.008) * sm(0.02, 0.04, ax) * sm(0.15, 0.12, ax) * f;
      const spine = gs(ax, 0.013) * b * sm(1.03, 1.08, y) * sm(1.47, 1.42, y); d -= 0.0075 * cut * spine; t -= 0.12 * cut * spine;
      d += 0.0075 * cut * gs(ax - 0.088 + (y - 1.36) * 0.12, 0.03) * gs(y - 1.375, 0.05) * b; t -= 0.08 * cut * gs(ax - 0.05, 0.012) * gs(y - 1.36, 0.045) * b + 0.06 * gs(y - 1.305, 0.014) * gs(ax - 0.08, 0.03) * b;
      d += (0.002 + 0.004 * man) * gs(ax - 0.045, 0.022) * gs(y - 1.13, 0.06) * b;   /* the long muscles either side of the spine */
    }
    const l = Math.hypot(x, p[2] - z0) || 1, o = d + grow; return { p: [x * (1 + o / l), y, z0 + (p[2] - z0) * (1 + o / l)], t };
  };
  const limb = (T, x0, y, c, sn, sx, kk, grow = 0) => { const t = T(y); return [sx * (x0 + t[4] + c * (t[1] * kk + grow)), y, t[5] + sn * ((sn < 0 ? t[2] : t[3]) * kk + grow)]; };
  /* `brawn`: a Markman's strength goes down the arm and into the forearm (as a sleeve's does, figure-shape.js; Session 4063) */
  const brawn = curve([[1.48, 1], [1.45, 0.94], [1.4, 0.95], [1.33, 1.05], [1.25, 1.12], [1.19, 1.13], [1.155, 1.12], [1.11, 1.12], [1.05, 1.14], [0.98, 1.12], [0.93, 1.06], [0.9, 1], [0.88, 1]]), BR = s.brawn || 0;
  const ka = (y) => lerp(kl, 1, sm(1.0, 0.9, y)) * (1 - 0.1 * wo) * (BR ? 1 + BR * (brawn(y)[1] - 1) : 1), kg = (y) => lerp(kl, 1, sm(0.3, 0.12, y)) * (1 + 0.02 * wo * sm(0.6, 0.8, y));

  /* ONE SKIN. The trunk, the neck, the arms and the legs are each a tube of its own, and where two meet a dressed body has a coat over it. Here every corner near such a
     place is laid on one surface that runs round both, faces the way that surface does, and goes with the same bones as its neighbour on the other tube: so there is no line
     where they join, in any pose. A tube is asked how far off a point is by its own section at that height, over how fast that changes */
  const oval = (x, z, w, df, db, n) => { const d = z < 0 ? df : db, m = Math.min(w, d); return (Math.pow(Math.pow(Math.abs(x) / w, n) + Math.pow(Math.abs(z) / d, n), 1 / n) - 1) * m; };
  const tubeOf = {
    trunk: (g) => (p) => {
      /* (with its relief: the corner at this one's own angle round it) */
      const y = clamp(p[1], 0.862, 1.542), t = TK(y), z = p[2] - t[4], w = trunk(y, 1, 0)[0] * slim(y), d = Math.abs(trunk(y, 0, z < 0 ? -1 : 1)[2] - t[4]), u = Math.pow(Math.abs(p[0]) / w, t[5] / 2), v = Math.pow(Math.abs(z) / d, t[5] / 2), l = Math.hypot(u, v) || 1;
      const q = at(y, (Math.sign(p[0]) * u) / l, (Math.sign(z) * v) / l, g).p; return Math.max(Math.hypot(p[0], z) - Math.hypot(q[0], q[2] - t[4]), 0.862 - p[1]);
    },
    neck: () => (p) => { const y = clamp(p[1], 1.488, 1.64), t = NK(y), z = p[2] - t[3], sn = z / (Math.hypot(p[0], z) || 1); return oval(p[0], z, t[1] + trapOf(y, sn), t[2], t[2], 2); },
    arm: (sx) => (p) => { const y = clamp(p[1], 0.886, 1.473), t = AK(y), q = ka(y); return oval(sx * p[0] - AX - t[4], p[2] - t[5], t[1] * q, t[2] * q, t[3] * q, 2) + Math.max(0, p[1] - 1.473); },
    leg: (sx, g) => (p) => { const y = clamp(p[1], 0.045, 1.0), t = LK(y), q = kg(y), e = g(y); return oval(sx * p[0] - LX - t[4], p[2] - t[5], t[1] * q + e, t[2] * q + e, t[3] * q + e, 2) + Math.max(0, p[1] - 1.0); },
    foot: (sx) => (p) => { const z = clamp(p[2], -0.158, 0.068), t = F(z), h = (t[2] - y0) / 2; return oval(p[0] - sx * (LX + t[3]), p[1] - y0 - h, t[1], h, h, 2.4) + Math.abs(p[2] - z); },
  };
  const grad = (f, p, e = 0.0015) => { const g = [0, 0, 0], q = p.slice(); for (let a = 0; a < 3; a++) { q[a] = p[a] + e; const u = f(q); q[a] = p[a] - e; g[a] = (u - f(q)) / (2 * e); q[a] = p[a]; } return g; };
  const both = (L, r) => { const f = (p, only) => { let d = null; for (const t of only || L) { const v = t(p); if (d === null) d = v; else { const h = clamp(0.5 + (0.5 * (v - d)) / r, 0, 1); d = lerp(v, d, h) - r * h * (1 - h); } } return d; }; f.L = L; f.r = r; return f; };
  const slope = (f, p, v, e = 0.002) => { const g = [0, 0, 0], q = p.slice(); for (let a = 0; a < 3; a++) { q[a] = p[a] + e; g[a] = (f(q) - v) / e; q[a] = p[a]; } return g; };
  /* the corners from `a` to `b`, where `on(p)` (0 to 1) says: laid on `f`, and lit by it */
  const lay = (a, b, f, on, deep = 0.03) => {
    if (far) return; if (!M.lit) M.lit = new Map();
    for (let i = a; i < b; i++) {
      const p = [M.pos[i * 3], M.pos[i * 3 + 1], M.pos[i * 3 + 2]], o = on(p); if (o <= 0) continue;
      /* (most corners are near one tube alone, and lie on it already: they are left as they are, or a body takes half a second to make) */
      const ds = f.L.map((t) => t(p)), dn = Math.min(...ds); if (dn < -deep * 1.2) continue; const only = f.L.filter((t, n) => ds[n] < dn + f.r + 0.02); if (only.length < 2) continue;
      const F_ = (x) => f(x, only); if (F_(p) < -deep) continue; const q = p.slice(); let g = [0, 1, 0];
      for (let n = 0; n < 3; n++) { const v = F_(q); g = slope(F_, q, v); const l2 = g[0] * g[0] + g[1] * g[1] + g[2] * g[2] || 1, d = clamp(v / l2, -0.025, 0.025); for (let c = 0; c < 3; c++) q[c] -= d * g[c]; if (Math.abs(d) < 1e-4) break; }
      /* (only what is near the outside: a corner deep in the other tube stays there, unseen) */
      const far_ = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), w = Math.abs(F_(q)) > 0.003 ? 0 : o * sm(deep * 0.75, deep * 0.4, far_); if (w <= 0) continue;
      g = grad(F_, q, 0.003); const l = Math.hypot(...g) || 1; for (let c = 0; c < 3; c++) M.pos[i * 3 + c] = lerp(p[c], q[c], w); if (w > 0.5) lit.push([i, g.map((x) => x / l), sm(0.5, 0.95, w)]);
    }
  };
  const lit = [], parts = {};
  const part = (name, f) => { const a = M.pos.length / 3; f(); (parts[name] = parts[name] || []).push([a, M.pos.length / 3]); };
  const covered = (y) => y < WAIST || (wo && y > BAND[0] && y < BAND[1]);
  /* whose bones a corner of the shoulder and of the hip follows, by where it is, whichever tube it is of */
  const shoulder = (p) => sm(0.115, 0.19, Math.abs(p[0])), hip = (p) => sm(1.0, 0.84, p[1]);
  /* (between the legs it goes half with both of them, so that nothing is left hanging when they fold) */
  const seatW = (p) => wmix({ hips: 1 }, wmix({ thighL: 1 }, { thighR: 1 }, sm(-0.06, 0.06, p[0])), hip(p) * lerp(0.55, 1, sm(0, 0.055, Math.abs(p[0]))));
  const wT = (p) => { const y = p[1], S = p[0] > 0 ? 'R' : 'L'; if (y > 1.3 && y < 1.52) return wmix(wTorso(y), { ['arm' + S]: 1 }, 0.3 * shoulder(p) * sm(1.34, 1.43, y)); if (y < 1.0) return seatW(p); return wTorso(y); };
  const wA = (S, p) => wArm(S, p[1]);   /* (its own ball, whole, in every pose: one that goes with the chest caves in as the arm is raised) */
  const wL = (S, p) => (p[1] > 0.78 ? wmix({ ['thigh' + S]: 1 }, seatW(p), sm(0.79, 0.87, p[1])) : wLeg(S, p[1]));

  /* cloth on the trunk: a tube over it, with an edge that turns in at each end. Drawn taut, it goes from side to side over a hollow and not into it */
  const taut = (y, c, sn, o) => { const q = at(y, c, sn, o); if (!wo || y < 1.15 || sn > -0.3) return q.p; const z = at(y, 0.42, -0.907, o).p; if (Math.abs(q.p[0]) < Math.abs(z[0])) q.p[2] = lerp(q.p[2], z[2], 0.8); return q.p; };
  const tube = (rows, off, tone, o) => M.loft(rows, seg, (y, c, sn, j) => { const p = taut(Math.max(y, 0.862), c, sn, off[j]); if (y < 0.862) { const t = (0.862 - y) / 0.019; p[0] *= 1 - 0.8 * t; p[1] = y; p[2] *= 1 - 0.6 * t; }   /* (between the thighs it narrows, as cloth cut for two legs does) */ return { p, c: cloth(p, tone[j]), w: wT(p) }; }, o);
  /* the drawers over a leg, loose: a little wider at the hem */
  const ease = (y) => 0.007 + 0.007 * sm(0.93, HEM, y);

  return {
    trunk() {
      const e = far ? 0.002 : 0.001, R = ys(near ? [0.86, 0.9, 0.94, 0.98, 1.0].concat(Array.from({ length: 38 }, (_, i) => 1.03 + i * 0.0138).filter((y) => !wo || BAND.every((b) => Math.abs(y - b) > 0.005))) : TK.span(far ? 0 : 1), [WAIST + e, WAIST - e].concat(wo ? [BAND[0] + e, BAND[0] - e, BAND[1] + e, BAND[1] - e] : [], [])).reverse();
      part('trunk', () => M.loft(R, seg, (y, c, sn) => { const q = at(y, c, sn, covered(y) ? (far ? 0.005 : -0.007) : 0); return { p: q.p, c: covered(y) ? cloth(q.p, 0.92) : flesh(q.p, q.t), w: wT(q.p) }; }, { capA: true }));
      if (far) return;
      part('seat', () => tube([WAIST + 0.003, WAIST + 0.004, WAIST - 0.002, WAIST - 0.018, WAIST - 0.022, 0.985, 0.97, 0.95, 0.93, 0.91, 0.89, 0.875, 0.862, 0.856, 0.85, 0.843], [-0.001, 0.0055, 0.0075, 0.0075, 0.0055, 0.007, 0.007, 0.007, 0.007, 0.007, 0.007, 0.007, 0.007, 0.007, 0.007, 0.007], [0.88, 0.98, 1.04, 1.02, 0.84, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], { capB: true }));
      if (wo) part('band', () => { const [a, b] = BAND, m = [0.2, 0.4, 0.6, 0.8].map((t) => lerp(b, a, t)); tube([b + 0.001, b, b - 0.008, ...m, a + 0.008, a, a - 0.001], [-0.001, 0.005, 0.0065, 0.0065, 0.0062, 0.0062, 0.0062, 0.0062, 0.005, -0.001], [0.88, 0.97, 1.03, 1, 0.97, 1.01, 0.98, 1.0, 0.96, 0.88]); });
    },
    neck(a, nk, trap) { NK = nk; trapOf = trap; parts.neck = [[a, M.pos.length / 3]]; },
    arm(S, sx) {
      const R = far ? AK.span(0) : ys(AK.span(Math.max(1, Q.sub)), []), n = far ? 6 : near ? 20 : 12;
      part('arm' + S, () => M.loft(R, n, (y, c, sn) => {
        const p = limb(AK, AX, y, sx * c, sn, sx, ka(y)); let t = 1;
        if (!far) { const f = Math.max(0, -sn), b = Math.max(0, sn); p[2] -= 0.003 * f * gs(y - 1.29, 0.04); p[2] += 0.003 * b * gs(y - 1.33, 0.05) + 0.0025 * b * gs(y - 1.15, 0.014); t -= 0.05 * f * gs(y - 1.15, 0.012) + 0.04 * gs(y - 1.345, 0.018) * Math.max(0, sx * c); }
        return { p, c: flesh(p, t), w: wA(S, p) };
      }, { capA: true, capB: true }));
    },
    /* the wrist: the arm's end and the hand's beginning face one way */
    wrist(S, sx, a) { if (far) return; const [b0] = parts['arm' + S][0]; for (let i = b0; i < M.pos.length / 3; i++) { const y = M.pos[i * 3 + 1]; if (y < 0.88 || y > 0.925 || (i >= a && y > 0.9015)) continue; const x = (M.pos[i * 3] - sx * AX) / (0.022 * 0.022), z = M.pos[i * 3 + 2] / (0.0285 * 0.0285), l = Math.hypot(x, z) || 1; if (Math.hypot(M.pos[i * 3] - sx * AX, M.pos[i * 3 + 2]) > 0.036) continue; lit.push([i, [x / l, 0.06, z / l], sm(0.88, 0.888, y) * sm(0.925, 0.915, y)]); } },
    leg(S, sx, lx, nude) {
      const e = far ? 0.002 : 0.001, R = far ? [0.99, 0.86, HEM + e, HEM - e, 0.57, 0.465, 0.38, 0.23, 0.11, 0.06] : ys(LK.span(near ? 2 : 1), [HEM + e, HEM - e]), n = far ? 6 : near ? 20 : 12;
      part('leg' + S, () => M.loft(R, n, (y, c, sn) => {
        const p = limb(LK, LX, y, sx * c, sn, sx, kg(y), y > HEM ? (far ? 0.009 : -0.006) : 0); let t = 1; const f = Math.max(0, -sn), b = Math.max(0, sn), out = Math.abs(c);
        if (!far) {
          p[2] -= 0.0045 * f * f * gs(y - 0.525, 0.02) + 0.003 * man * f * gs(y - 0.66, 0.06);
          t -= 0.05 * f * gs(y - 0.488, 0.014) + 0.06 * b * gs(y - 0.51, 0.022);
          p[0] += Math.sign(c) * sx * 0.004 * gs(y - 0.085, 0.012) * sm(0.6, 0.95, out);   /* the ankle's bones */
        }
        return { p, c: y > HEM ? cloth(p, 0.9) : flesh(p, t), w: wL(S, p) };
      }, { capA: true, capB: true }));
      if (far) return;
      const hy = [1.0, 0.99, 0.975, 0.95, 0.93, 0.91, 0.89, 0.865, 0.84, 0.8, HEM + 0.02, HEM + 0.016, HEM, HEM - 0.002, HEM + 0.006], z = hy.length;
      part('hose' + S, () => M.loft(hy, n, (y, c, sn, j, i) => { const fold = Math.sin(i * 2.1 + sx) * sm(0.88, 0.76, y), p = limb(LK, LX, y, sx * c, sn, sx, kg(y), j === z - 1 ? 0.001 : ease(y) + 0.0022 * fold); return { p, c: cloth(p, j === z - 5 ? 0.88 : j === z - 1 ? 0.55 : j === z - 2 ? 0.84 : 1 - 0.04 * fold), w: wL(S, p) }; }, { capA: true }));
    },
    /* a bare foot: the heel, the arch, the instep down from the ankle, and five toes */
    foot(S, sx) {
      const w = (z, y) => { const a = wmix({ ['foot' + S]: 1 }, { ['toe' + S]: 1 }, sm(-0.092, -0.14, z)); return y > 0.055 ? wmix(a, { ['shin' + S]: 1 }, sm(0.06, 0.14, y)) : a; }, n = far ? 6 : near ? 16 : 10;
      part('foot' + S, () => M.loft(far ? [0.068, 0.047, -0.012, -0.08, -0.142, -0.158] : F.span(near ? 1 : 0), n, (z, c, sn) => {
        const t = F(z), h = (t[2] - y0) / 2, q = sect(c, sn, t[1], h, h, 2.4), y = t[2] - h - q[1], arch = far ? 0 : 0.009 * gs(z + 0.035, 0.03) * sm(0.02, 0.005, y) * sm(0.2, 0.8, -c * sx);
        const p = [sx * (LX + t[3]) + q[0], y + arch, z]; return { p, c: flesh(p, 1 - 0.1 * sm(0.03, 0.004, p[1])), w: w(z, p[1]) };
      }, { capA: true, capB: true }));
      /* the toes, the great one on the inner side */
      const T = far ? [[0.003, 0.034, 0.012, -0.19]] : [[-0.029, 0.0125, 0.0115, -0.196], [-0.0085, 0.0085, 0.0095, -0.193], [0.0075, 0.008, 0.009, -0.186], [0.0215, 0.0075, 0.0085, -0.177], [0.034, 0.007, 0.008, -0.166]];
      for (const [x, r, h, tip] of T) {
        const zs = far ? [-0.15, -0.175, tip] : [-0.14, -0.153, lerp(-0.153, tip, 0.5), lerp(-0.153, tip, 0.8), tip + 0.002, tip], rr = far ? [1, 0.95, 0.4] : [0.95, 1, 0.95, 1, 0.68, 0.3];
        M.loft(zs, far ? 6 : near ? 8 : 6, (z, c, sn, j) => { const p = [sx * (LX + 0.003 + x) + c * r * rr[j], y0 + h - sn * h * rr[j], z]; return { p, c: flesh(p, 1), w: w(z, p[1]) }; }, { capA: true, capB: true });
      }
    },
    /* the tie: a bow's two ends at the waist's middle. And a plain strap about the hips for one who carries a weapon there (`hung`) */
    waist() {
      if (!near) return; const w = { hips: 0.9, spine: 0.1 }, z = at(WAIST - 0.01, 0, -1, 0.0085).p[2];
      M.box([0, WAIST - 0.01, z - 0.001], [0.007, 0.005, 0.003], mul(lin, 0.82), w); for (const e of [-1, 1]) M.box([e * 0.008, WAIST - 0.036, z - 0.0005], [0.0025, 0.022, 0.0018], mul(lin, 0.88), w, e * 0.1);
      if (!s.hung) return; const hide = C(s.leather), by = [1.053, 1.052, 1.03, 1.029], bo = [0.001, 0.007, 0.007, 0.001];
      M.loft(by, seg, (y, c, sn, j) => { const p = at(y, c, sn, bo[j]).p; return { p, c: worn(hide, p, 0.08), w: { hips: 0.85, spine: 0.15 } }; }); M.box([0.03, 1.041, at(1.041, 0.2, -0.98, 0.009).p[2]], [0.013, 0.014, 0.003], C(0x6d727a), w);
    },
    /* all of it made: the joins laid smooth */
    done() {
      if (far) return; const all = (names, f, on, deep) => { for (const n of names) for (const [a, b] of parts[n] || []) lay(a, b, f, on, deep); };
      const T = tubeOf.trunk(0), top = both([T, tubeOf.arm(1), tubeOf.arm(-1), tubeOf.neck()], 0.045);
      const up = (p) => sm(1.35, 1.42, p[1]) * sm(1.62, 1.57, p[1]); all(['trunk', 'neck'], top, up, 0.06); all(['armR', 'armL'], top, up, 0.045);
      const seat = both([tubeOf.trunk(0.007), tubeOf.leg(1, ease), tubeOf.leg(-1, ease)], 0.03); all(['seat', 'hoseR', 'hoseL'], seat, (p) => sm(0.83, 0.88, p[1]) * sm(1.01, 0.996, p[1]), 0.045);
      for (const [S, sx] of [['R', 1], ['L', -1]]) if (parts['foot' + S]) all(['foot' + S, 'leg' + S], both([tubeOf.foot(sx), tubeOf.leg(sx, () => 0)], 0.022), (p) => sm(0.17, 0.12, p[1]) * sm(0.02, 0.035, p[1]) * sm(-0.11, -0.08, p[2]), 0.02);
      const g = M.lit || (M.lit = new Map()); for (const [i, n, w] of lit) g.set(i, [n[0], n[1], n[2], w]);
    },
  };
}
