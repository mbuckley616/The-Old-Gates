/* The Vault of the Tide: what of its walls is solid (Session 3649). His note of 26 Dec: "Can we make sure there is collision on the side
   walls? There was a point where I thought I could climb onto one of the indented archways on the wall, but i just phased through it."
   Until then a wall was only where the ground stopped, asked of a body's middle, so that half the body went into the stone; and an arch
   was a picture of one. Now every face has a solid behind it, from the floor to the roof, and every arch of the round wall is a recess:
   a sill to stand on, a back, two sides and a head, at the numbers of the plan (`T.tiers`, `T.bands`, `T.ways`), which are what is drawn.
   What is stepped onto (a sill, a band) has its block 0.3 m short of its top, so that a foot half a metre under it is not stopped by it.
   All of it is boxes, so nothing here costs a frame. A piece that carves the wall (`replaces: ['wall']`) leaves these where they are. */
import { T, RB, arch, at, rimY, twinY, TWINS, RIM0, RIMR, RIM_LONG } from './ironhaven-vault-plan.js';

const TAU = Math.PI * 2, { R, FLOOR } = T, LOW = -40, HIGH = 300, OUT = R + T.inset + 0.6;
export function solids(Z) {
  /* a block of the ring: round the hall at angle a, u0 to u1 metres along the face, r0 to r1 out */
  const ring = (a, u0, u1, r0, r1, y0, y1) => { const r = (r0 + r1) / 2, b = a + (u0 + u1) / 2 / R, [x, z] = at(b, r); return Z.box(x, z, (u1 - u0) / 2 * r / R, (r1 - r0) / 2, -b, y0, y1); };
  const shelf = (a, u0, u1, r0, r1, y) => { const r = (r0 + r1) / 2, b = a + (u0 + u1) / 2 / R, [x, z] = at(b, r); return Z.floor(x, z, (u1 - u0) / 2 * r1 / R, (r1 - r0) / 2, -b, y); };
  const cut = (u0, u1, most, fn) => { const n = Math.max(1, Math.ceil((u1 - u0) / most)); for (let i = 0; i < n; i++) fn(u0 + (u1 - u0) * i / n, u0 + (u1 - u0) * (i + 1) / n); };
  T.tiers.forEach((q, t) => {
    const w = TAU * R / q.n; for (let i = 0; i < q.n; i++) {
      const A = arch(t, i), a = (i + q.off) * w / R, h = A.hw;
      for (const s of [-1, 1]) cut(h, w / 2, 3.5, (p, v) => ring(a, s < 0 ? -v : p, s < 0 ? -p : v, R, OUT, q.y0, q.y1));                              /* the two sides */
      cut(-h, h, 4, (p, v) => { if (A.sill > q.y0) ring(a, p, v, R, OUT, q.y0, A.sill - 0.3); if (A.sill > FLOOR) shelf(a, p, v, R - 0.02, OUT, A.sill); });   /* the sill */
      if (A === q) cut(-h, h, 4, (p, v) => ring(a, p, v, R + T.inset, OUT + 0.6, A.sill - 1, q.y1));                                                              /* the back */
      cut(-h, h, h / 4, (p, v) => { const u = p * v < 0 ? 0 : Math.min(Math.abs(p), Math.abs(v)); ring(a, p, v, R, OUT, A.spring + Math.sqrt(h * h - u * u), q.y1); });   /* the head, in steps that are never lower than it is drawn */
    }
  });
  for (const [y0, y1, o] of T.bands) for (let i = 0; i < 72; i++) { const a = (i + 0.5) / 72 * TAU, h = TAU * R / 144; ring(a, -h, h, R - o, OUT, y0, y1 - 0.3); shelf(a, -h, h, R - o, OUT, y1); }
  /* a plain face from one place to another: `side` is which hand the stone is on as one goes along it */
  const face = (x0, z0, x1, z1, side, y0 = LOW, y1 = HIGH) => { const l = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / l * side * 0.4, nz = (x1 - x0) / l * side * 0.4; Z.wall(x0 + nx, z0 + nz, x1 + nx, z1 + nz, 0.8, y0, y1); };
  const S = 1, W = T.way, Q = T.quay, P = T.pier, H = T.pass, L = T.pillars, C = T.well, N = T.niche, G = T.gallery, D = T.deep;
  /* the stair under the lake */
  for (const s of [-1, 1]) for (let z = W.line[0][0]; z < -RB; z += 12) face(s * W.hw, z, s * W.hw, Math.min(-RB + 0.1, z + 12), -s * S); face(-W.hw, W.line[0][0], W.hw, W.line[0][0], -S);
  /* the masses in the hall, to a hand under what is walked on */
  const u = 0.06; face(Q.x0, Q.z, Q.x1, Q.z, -S, LOW, Q.y - u); face(Q.x1, Q.z, Q.x1, -61, -S, LOW, Q.y - u);
  for (let s = 0; s < RIM_LONG; s += 1.5) { const e = Math.min(RIM_LONG, s + 1.5), p = at(RIM0 + s / RIMR, T.rim.r0), v = at(RIM0 + e / RIMR, T.rim.r0), top = rimY(e) - u; if (top > FLOOR + 0.5) face(p[0], p[1], v[0], v[1], S, LOW, top); }
  for (const t of TWINS) { const B = T.lane, at2 = (s, r) => at(t.a + t.dir * s / RIMR, r), long = B.run + B.turn, n = 10; for (let i = 0; i < n; i++) { const s = long * i / n, e = long * (i + 1) / n, p = at2(s, B.in0), v = at2(e, B.in0), h = Math.min(...[s + 0.01, e - 0.01].map((q) => twinY(t, t.a + t.dir * q / RIMR, 58) ?? B.mid)); face(p[0], p[1], v[0], v[1], t.dir * S, LOW, h - u); } const p = at2(long, B.in0), v = at2(long, OUT); face(p[0], p[1], v[0], v[1], t.dir * S, LOW, B.mid - u); }
  { const st = P.steps, zs = P.z - st[2], f = at(TWINS[1].a, T.lane.in0); for (const [a, b] of [[P.x0, st[0]], [st[1], P.x1]]) face(a, P.z, b, P.z, S, LOW, P.y - u); face(P.x1, P.z, P.x1, OUT, S, LOW, P.y - u); face(f[0], f[1], P.x0, P.z, S, LOW, P.y - u); face(st[0], zs, st[1], zs, S, LOW, st[3] - u); for (let i = 0; i < 6; i++) for (const e of [0, 1]) { const a = zs + st[2] * i / 6, b = zs + st[2] * (i + 1) / 6, y = st[3] + (P.y - st[3]) * i / 6 - u; face(st[e], a, st[e], b, e ? S : -S, LOW, y); } }
  /* the last pool’s round wall */
  { const q = T.heart, arc = (a0, a1, n, top) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; face(D.x + D.r * Math.sin(a), D.z - D.r * Math.cos(a), D.x + D.r * Math.sin(b), D.z - D.r * Math.cos(b), -S, LOW, top); } };
    arc(q.a1, q.a0 + TAU, 33, FLOOR - 0.05); const o = Math.asin(q.door / D.r); arc(q.a0, Math.PI / 2 - o, 6, D.y + q.step - 0.05); arc(Math.PI / 2 + o, q.a1, 6, D.y + q.step - 0.05); { const x = D.x + D.r * Math.cos(o); face(q.front + 1.4, q.z - q.door, x, q.z - q.door, S, LOW, D.y + q.step - 0.05); face(x, q.z + q.door, q.front + 1.4, q.z + q.door, S, LOW, D.y + q.step - 0.05); }   /* open where the gate's steps go up (Session 3833) */   /* and the shelf on its open side, and that side's two cheeks (Session 3788) */
    face(D.x + D.r * Math.sin(q.a0), q.z0, q.x1, q.z0, -S, LOW, FLOOR - 0.05); face(q.x1, q.z1, D.x + D.r * Math.sin(q.a1), q.z1, -S, LOW, FLOOR - 0.05); }
  /* the passage, the hall of pillars and its way to the well */
  const roofY = FLOOR + H.high; face(H.x0, R - 0.6, H.x0, H.z1, S, LOW, roofY); face(H.x1, R - 0.6, H.x1, H.z1, -S, LOW, roofY);
  for (const [a, b] of [[L.x0, H.x0], [H.x1, L.x1]]) face(a, L.z0, b, L.z0, -S); face(L.x0, L.z1, L.x1, L.z1, S); face(L.x1, L.z0, L.x1, L.z1, -S); face(L.x0, L.z0, L.x0, C.z - C.door, S); face(L.x0, C.z + C.door, L.x0, L.z1, S);
  { const x = C.x + Math.sqrt(C.r ** 2 - C.door ** 2); for (const s of [-1, 1]) face(x, C.z + s * C.door, L.x0, C.z + s * C.door, s * S, LOW, FLOOR + L.high); }
  /* the well, all round but where its three doors are */
  for (let i = 0; i < 36; i++) {
    const a = i / 36 * TAU, b = (i + 1) / 36 * TAU, c = (g) => [C.x + C.r * Math.sin(g), C.z - C.r * Math.cos(g)], [x0, z0] = c(a), [x1, z1] = c(b), x = (x0 + x1) / 2, z = (z0 + z1) / 2; let gap = null;
    if (x > C.x && Math.abs(z - C.z) < C.door + 0.2) gap = [FLOOR - 0.05, FLOOR + L.high]; else if (z > C.z && x > N.x0 - 0.2 && x < N.x1 + 0.2) gap = [N.y - 0.05, N.y + N.high]; else if (z < C.z && x > G.x0 - 0.2 && x < G.x1 + 0.2) gap = [G.low - 1, G.y + G.high];
    if (gap) { face(x0, z0, x1, z1, -S, LOW, gap[0]); face(x0, z0, x1, z1, -S, gap[1]); } else face(x0, z0, x1, z1, -S);
  }
  { const z = C.z + Math.sqrt(C.r ** 2 - 2.5 ** 2) - 0.1, y0 = N.y - 1, y1 = N.y + N.high; face(N.x0, z, N.x0, N.z1, S, y0, y1); face(N.x1, z, N.x1, N.z1, -S, y0, y1); face(N.x0, N.z1, N.x1, N.z1, S, y0, y1); }
  for (const [x, s] of [[G.x0, S], [G.x1, -S]]) for (let z = RB; z < G.z1 + 0.4; z += 9) face(x, z, x, Math.min(G.z1 + 0.4, z + 9), s, G.low - 2, G.y + G.high);
}
