/* The palace that is the bridge, its middle (Session 3704): the open court over the great arch, the four towers at its
   corners, and the lantern tower on its sea side, 132 m to the gilt point. The road comes in and goes out under the two
   ranges north and south of it. West the court opens by three tall arches on the river and the plain, and the afternoon
   comes in by them; east, under the lantern tower itself, on a balcony over the great arch and the ships.
   THE WAY UP, for one who looks for it: a narrow doorway in the shadow of the west arches, at their north end; a stair
   round the north-west tower to the roofs (y 64); along the roofs east and through the north-east tower into the lantern
   tower's shaft; and round that to the lantern (y 110). The doors to rooms are in the head of coast-palace.js */
import { SURF } from './kit.js';
import { C, G4, OX, OZ } from './coast-palace-draw.js';
import { HX, TOP, ZM } from './coast-palace-bridge.js';
import { WALK, WX, paving, tub, post } from './coast-palace-wings.js';

export const COURT = { x0: -14, x1: 7, z: 17 }, LANTERN = { x: 15.5, z: 0, y: 110 };
const EAVE = 82, TX = 7, TZ = 9, PI = Math.PI;
const row = (list, w, y0, y1, o = {}) => list.map((c) => ({ c, w, y0, y1, dep: 0.55, ...o }));

/* a corner tower's own faces: which, over what length, from what height, with windows in three rows */
function towerFace(B, side, at, a0, a1, y0, n, o = {}) {
  const F = B.face(side, at), p = (a1 - a0) / n, cs = G4(n).map((i) => a0 + (i + 0.5) * p), rows = [[46, 52.6, 2, undefined, 1], [55, 60.4, 1.9, 0, 0], [68.6, 77, 2.2, undefined, 2]].filter((r) => r[0] >= y0 && !(o.skip || []).includes(r[0]));
  const lv = [y0, ...[54, 65.2].filter((y) => y > y0), EAVE]; for (let k = 0; k + 1 < lv.length; k++) { const r = rows.find((q) => q[0] > lv[k] && q[0] < lv[k + 1]), extra = (o.more || []).filter((h) => h.y0 >= lv[k] - 0.01 && h.y0 < lv[k + 1]); B.front(F, a0, a1, lv[k], lv[k + 1], (r ? row(cs, r[2], r[0], r[1], { rise: r[3], hood: r[4] }) : []).filter((h) => !extra.some((e) => Math.abs(e.c - h.c) < (e.w + h.w) / 2 + 0.4 && !(e.y1 < h.y0))).concat(extra)); if (k) B.band(F, a0, a1, lv[k] - 0.3, 0.6, 0.35); }
  for (const a of [a0 + 0.8, a1 - 0.8]) B.pil(F, a, y0, EAVE - 1.5, 1.5, 0.4); B.cornice(F, a0, a1, EAVE, 1.9, 1.2, 0); return F;
}
const turret = (B, x, z) => B.drum(x, z, 1.9, 60, EAVE + 5, { corbel: 6, rings: [EAVE - 0.4], cone: 11, eave: 0.45, n: B.fine ? 12 : 7, wins: [[72, 2.2, 0.8], [EAVE + 1.4, 2, 0.8]] });

export function* heart(B) {
  const { x0, x1, z: CZ } = COURT; B.k = 1; paving(B, -ZM, ZM, -HX, HX);
  /* the star in the court's paving, under the lantern's face: laid flat on the flags */
  if (B.fine) { const cx = (x0 + x1) / 2, q = (a, r, y) => [cx + Math.cos(a) * r, y, Math.sin(a) * r], up = [0, 1, 0], d = PI / 8; B.ink(C.dress, SURF.plain, 0.02); for (const i of G4(32)) { const a = (i / 32) * PI * 2, b = a + PI / 16; B.qn(q(a, 0, TOP + 0.02), q(a, 7.6, TOP + 0.02), q(b, 7.6, TOP + 0.02), null, up); B.ink(i % 2 ? 0xc06a48 : C.pave2, SURF.plain, 0.02); B.qn(q(a, 7.6, TOP + 0.02), q(b, 7.6, TOP + 0.02), q(b, 8.4, TOP + 0.02), q(a, 8.4, TOP + 0.02), up); B.ink(C.dress, SURF.plain, 0.02); }
    for (const [off, R, r, y, c1, c2] of [[d, 5.2, 2.6, 0.012, 0xb9a680, 0xd3c199], [0, 7.4, 2.9, 0.024, 0xb45c3c, 0xd08a64]]) for (const i of G4(8)) { const a = off + i * 2 * d; for (const e of [-1, 1]) { B.ink(e < 0 ? c1 : c2, SURF.plain, 0.02); B.qn(q(0, 0, TOP + 0.02 + y), q(a, R, TOP + 0.02 + y), q(a + e * d, r, TOP + 0.02 + y), null, up); } } }

  /* the two ranges the road goes under */
  for (const s of [-1, 1]) {
    yield;
    const lo = Math.min(s * CZ, s * ZM), hi = Math.max(s * CZ, s * ZM), arch = { c: 0, w: 12, y0: TOP, y1: 54.2, rise: 5, ring: 0.7, nosill: true };
    B.screen('z', lo, hi, x0, x1, TOP, WALK, [arch], { seg: B.fine ? 14 : 7 }); const F = B.face(s < 0 ? 's' : 'n', s * CZ), out = B.face(s < 0 ? 'n' : 's', s * ZM);
    if (B.fine) { B.k = 0.9; B.wall(C.pale); for (const e of [-1, 1]) B.front(out, e < 0 ? -15.3 : x1, e < 0 ? x0 : 15.3, TOP, 53.6, []); B.k = 1; }
    for (const e of [-1, 1]) { B.pil(F, e < 0 ? x0 + 0.8 : x1 - 0.8, TOP, WALK - 1.2, 1.2, 0.35); } for (const c of [-10.6, -5.2, 0, 4.6]) B.inset(B.face(s < 0 ? 's' : 'n', s * (CZ - 0.5 * 0)), { c, w: 1.7, y0: 57.4, y1: 61.6, rise: 0, dep: -0.04, bare: !B.fine }, 8, () => B.wall());
    B.band(F, x0, x1, 55.6, 0.5, 0.3); B.cornice(F, x0, x1, WALK, 1.3, 0.8, 0); B.wall(C.pave); B.qn([x0, WALK, lo], [x1, WALK, lo], [x1, WALK, hi], [x0, WALK, hi], [0, 1, 0]); B.floor(x0, x1, lo, hi, WALK); B.rail([x0 + 0.2, WALK, s * (CZ + 0.2)], [x1 - 0.2, WALK, s * (CZ + 0.2)]);
    B.lamp(0, TOP + 6.2, s * 22, 3.6, 1.6); for (const e of [-1, 1]) tub(B, e < 0 ? x0 + 1.6 : x1 - 1.6, TOP, s * (CZ - 1.5));
  }
  /* the west arches: a deep porch between two rows of three */
  { const arcs = [-10, 0, 10].map((c) => ({ c, w: 7.6, y0: TOP, y1: 56.4, ring: 0.55, nosill: true })), z = 15.5; for (const [lo, hi] of [[-HX, -HX + 1.8], [-15.8, x0]]) B.screen('x', lo, hi, -z, z, TOP, WALK, arcs, { seg: B.fine ? 14 : 7 });
    B.k = 0.88; B.ink(C.vault, SURF.plaster, 0.02).bx(-HX + 1.8, -15.8, 58, 58.4, -z, z, 'wenst'); if (B.fine) { B.dress(); for (const q of [-15, -5, 5, 15]) B.bx(-HX + 1.8, -15.8, 57.4, 58, q - 0.5, q + 0.5, 't'); } B.k = 1; B.hard(-HX, x0, 58, WALK - 0.05, -z, z); B.wall(C.pave); B.qn([-HX, WALK, -z], [x0, WALK, -z], [x0, WALK, z], [-HX, WALK, z], [0, 1, 0]); B.floor(-HX, x0, -z, z, WALK);
    for (const [F, e] of [[B.face('w', -HX), -1], [B.face('e', x0), 1]]) { B.band(F, -z, z, 58, 0.6, 0.35); B.cornice(F, -z, z, WALK, 1.3, 0.9, 0); for (const q of [-5, 5]) { B.pil(F, q, TOP, 57.9, 1.1, 0.35); if (B.fine) B.ring(F, { c: q, w: 2.2, y0: 59.4, y1: 61.6, rise: 1.1, nojamb: true }, 10, 0.3, 0.16); } B.rail([e < 0 ? -HX + 0.2 : x0 - 0.2, WALK, -z], [e < 0 ? -HX + 0.2 : x0 - 0.2, WALK, z]); }
    for (const a of arcs) { B.rail([-HX + 0.4, TOP, a.c - 3.8], [-HX + 0.4, TOP, a.c + 3.8], 1.05, { bay: 3.8 }); B.lamp(-19, TOP + 8.6, a.c, 5, 1.3); } }

  /* the two western towers. The north one holds the first stair */
  for (const s of [-1, 1]) {
    yield;
    const lo = s < 0 ? -ZM : 15.5, hi = s < 0 ? -15.5 : ZM, zc = (lo + hi) / 2; towerFace(B, 'w', -HX, lo, hi, TOP, 2); towerFace(B, s < 0 ? 'n' : 's', s * ZM, -HX, x0, s * 0 + WALK, 2, { more: s < 0 ? [{ c: -22, w: 0.02, y0: 200, y1: 201 }] : [] });
    B.front(B.face(s < 0 ? 'n' : 's', s * ZM), -HX, -17, TOP, WALK, row([-20.5], 1.9, 55, 60.4, { rise: 0 }));
    /* over the porch and the range */
    const D = (c, w) => ({ c, w, y0: WALK, y1: WALK + 3, kind: 'open', dep: 1, ring: 0.3 }), S = B.face(s < 0 ? 's' : 'n', s * 15.5), E = B.face('e', x0);
    B.front(S, -HX, x0, WALK, EAVE, (s < 0 ? [D(-16, 1.7)] : []).concat(row([-21.2, -16.8], 2.0, 69.6, 77, { hood: 0 }))); B.cornice(S, -HX, x0, EAVE, 1.9, 1.2, 0);
    B.front(E, lo, hi, WALK, EAVE, (s < 0 ? [D(-25.5, 1.7)] : []).concat(row([zc - 3, zc + 3], 2.0, 69.6, 77, { hood: 0 }))); B.cornice(E, lo, hi, EAVE, 1.9, 1.2, 0);
    /* its foot, in the porch and at the court's corner */
    B.k = 0.9; B.front(S, -HX + 1.8, x0, TOP, 58, s < 0 ? [{ c: -22 + 0.1, w: 1.5, y0: TOP, y1: TOP + 2.7, kind: 'open', dep: 1, rise: 0.5, ring: 0.2 }] : [{ c: -19, w: 2, y0: TOP, y1: TOP + 4, kind: 'door', dep: 0.5, ring: 0.3 }]); B.k = 1; B.front(E, s < 0 ? -CZ : 15.5, s < 0 ? -15.5 : CZ, TOP, WALK, []);
    B.hip(-HX - 0.8, x0 + 0.8, lo - 0.8, hi + 0.8, EAVE, 16, 5.4, 6.2); B.point(-19, zc - 1, EAVE + 16, 3.4); B.point(-19, zc + 1, EAVE + 16, 3.4); turret(B, -HX, s * ZM);
    if (s > 0) B.hard(-HX, x0, TOP, EAVE, lo, hi);
    else {
      const X0 = -23, X1 = -15, Z0 = -26.5, Z1 = -16.5, w = 2, H = 70; B.hard(-HX, X0, TOP, EAVE, lo, hi); B.hard(-HX, x0, TOP, EAVE, lo, Z0);
      B.hard(X1, x0, TOP, WALK, lo, hi); B.hard(X1, x0, WALK, EAVE, -24.65, hi); B.hard(X1, x0, WALK, EAVE, lo, -26.35); B.hard(X1, x0, WALK + 3, EAVE, lo, hi);
      B.hard(-HX, -22.65, TOP, EAVE, Z1, hi); B.hard(-21.15, -16.85, TOP, EAVE, Z1, hi); B.hard(-15.15, x0, TOP, EAVE, Z1, hi); B.hard(-16.85, -15.15, TOP, WALK, Z1, hi); B.hard(-22.65, -21.15, TOP + 2.7, EAVE, Z1, hi); B.hard(-16.85, -15.15, WALK + 3, EAVE, Z1, hi); B.hard(-HX, x0, H, EAVE, lo, hi);
      if (B.fine) { B.k = 0.8; const o = { hex: C.pale, seg: 8 }, V = (list) => list.flatMap(([c, y]) => ({ c, w: 1.1, y0: y, y1: y + 2.4, dep: 0.3, bare: true })); B.front(B.face('e', X0), Z0, Z1, TOP, 54, V([[-24, 47], [-19, 49.5]]), o); B.front(B.face('e', X0), Z0, Z1, 54, H, V([[-24, 57.5], [-19, 60.5]]), o); B.front(B.face('s', Z0), X0, X1, TOP, H, V([[-19, 58]]), o); B.front(B.face('w', X1), Z0, Z1, TOP, H, [{ ...D(-25.5, 1.7), dep: 0 }], o); B.front(B.face('n', Z1), X0, X1, TOP, 60, [{ c: -21.9, w: 1.5, y0: TOP, y1: TOP + 2.7, rise: 0.5, kind: 'open', dep: 0 }], o); B.front(B.face('n', Z1), X0, X1, 60, H, [{ ...D(-16, 1.7), dep: 0 }], o); B.ink(C.vault, SURF.plaster); B.qn([X0, H, Z0], [X1, H, Z0], [X1, H, Z1], [X0, H, Z1], [0, -1, 0]); B.k = 0.9;
        B.stairs(X0, X1, Z0, Z1, w, 3, 9, TOP, WALK); B.k = 1; B.wall(C.pave).bx(X0 + w, X1, WALK - 0.3, WALK, Z0, Z0 + w).bx(X1 - w, X1, WALK - 0.3, WALK, Z0 + w, Z1); B.floor(X0 + w, X1, Z0, Z0 + w, WALK); B.floor(X1 - w, X1, Z0 + w, Z1, WALK); B.floor(X1, x0, -26.35, -24.65, WALK); B.floor(-16.85, -15.15, Z1, hi, WALK);
        B.rail([X0 + w, WALK, Z0 + w], [X1 - w, WALK, Z0 + w], 1, { t: 0.13, solid: true }); B.rail([X1 - w, WALK, Z0 + w], [X1 - w, WALK, Z1], 1, { t: 0.13, solid: true }); B.lamp(-19, 60, -21.5, 10, 1.4); }
    }
  }

  /* the two eastern towers, with the roof walk through them */
  for (const s of [-1, 1]) {
    const lo = s < 0 ? -ZM : TZ, hi = s < 0 ? -TZ : ZM, zc = (lo + hi) / 2, [p0, p1] = WX, pc = (p0 + p1) / 2, dz = s * 22.3, pass = { c: pc, w: p1 - p0, y0: WALK, y1: WALK + 5, kind: 'open', dep: 0, ring: 0.35 };
    towerFace(B, 'e', HX, lo, hi, TOP, 3); towerFace(B, s < 0 ? 'n' : 's', s * ZM, TX, HX, WALK, 2, { more: [pass] }); B.front(B.face(s < 0 ? 'n' : 's', s * ZM), 17, HX, TOP, WALK, row([20.6], 1.9, 55, 60.4, { rise: 0 }));
    const Fw = B.face('w', TX), l1 = s < 0 ? -CZ : TZ, h1 = s < 0 ? -TZ : CZ, m = s * 13; B.front(Fw, l1, h1, TOP, 55.8, [{ c: m, w: s > 0 ? 3.6 : 3, y0: TOP + (s > 0 ? 0.9 : 0), y1: TOP + (s > 0 ? 7.6 : 6), kind: 'door', dep: 0.8, ring: 0.5, hood: 2 }]); B.front(Fw, l1, h1, 55.8, WALK, row([m - 1.8, m + 1.8], 1.5, 57.4, 61.6, { rise: 0 })); B.band(Fw, l1, h1, 55.6, 0.5, 0.3); for (const q of [l1 + 0.7, h1 - 0.7]) B.pil(Fw, q, TOP, EAVE - 1.5, 1.2, 0.35);
    if (s > 0) for (const i of G4(5)) { B.wall(i % 2 ? C.pave : C.pale).bx(TX - 2.6 + i * 0.4, TX, TOP, TOP + 0.18 * (i + 1), m - 3 + i * 0.12, m + 3 - i * 0.12, 'b'); } if (s > 0) { B.floor(TX - 2.6, TX - 0.9, m - 2.9, m + 2.9, (x) => TOP + 0.05 + ((x - TX + 2.6) / 1.7) * 0.85); B.floor(TX - 0.9, TX, m - 2.5, m + 2.5, TOP + 0.9); }
    B.front(Fw, lo, hi, WALK, EAVE, [{ c: dz, w: 2.6, y0: WALK, y1: WALK + 4, kind: 'open', dep: p0 - TX, ring: 0.3 }].concat(row([zc - 5, zc, zc + 5], 2.0, 69.8, 77, { hood: 0 }))); B.cornice(Fw, lo, hi, EAVE, 1.9, 1.2, 0);
    B.hip(TX - 0.8, HX + 0.8, lo - (s < 0 ? 0.8 : 0), hi + (s > 0 ? 0.8 : 0), EAVE, 17, 9.3, 7.6); for (const q of [-1, 1]) B.point(pc + 1.85, zc + q * 1.4, EAVE + 17, 3.6); turret(B, HX, s * ZM); for (const q of [zc - 4.6, zc + 4.6]) { B.dormer(B.face('e', HX - 0.4), q, EAVE + 1, 2, 2.6, 4); B.dormer(B.face('w', TX + 0.4), q, EAVE + 1, 2, 2.6, 4); }
    /* solid, but for the ways through */
    const lz = dz - 1.3, hz = dz + 1.3; B.hard(TX, HX, TOP, WALK - 0.05, lo, hi); B.hard(TX, p0, WALK, EAVE, lo, lz); B.hard(TX, p0, WALK, EAVE, hz, hi); B.hard(p1, HX, WALK, EAVE, lo, hi); B.hard(TX, HX, WALK + 5, EAVE, lo, hi); B.hard(TX, p0, WALK + 4, EAVE, lz, hz); B.floor(TX, p1, lz, hz, WALK); B.floor(p0, p1, lo, hi, WALK);
    B.k = 0.85; B.wall(C.pave); B.qn([p0, WALK, lo], [p1, WALK, lo], [p1, WALK, hi], [p0, WALK, hi], [0, 1, 0]); B.front(B.face('e', p0), lo, hi, WALK, WALK + 2.75, [{ c: dz, w: 2.6, y0: WALK, y1: WALK + 2.74, rise: 0, kind: 'open', dep: 0 }], { hex: C.pale }); B.front(B.face('w', p1), lo, hi, WALK, WALK + 2.75, [], { hex: C.pale }); B.vault('z', pc, p1 - p0, WALK + 2.75, 2.25, lo, hi, WALK + 5.2, { ribs: [zc - 4, zc + 5] }); B.k = 1; B.lamp(pc, WALK + 3.4, zc, 1.5);
  }
  if (B.fine) for (const s of [-1, 1]) { post(B, TX - 1.1, s * 6.9, 'w'); }
  yield; lantern(B); yield;
}

/* the lantern tower: an arch at its foot, a hollow shaft with a stair round it, and the lantern */
function lantern(B) {
  const cx = LANTERN.x, Y = LANTERN.y, X0 = TX + 1.4, X1 = HX - 1.4, Z0 = -TZ + 1.4, Z1 = TZ - 1.4, w = 2.4, [p0, p1] = WX, pc = (p0 + p1) / 2; B.k = 1;
  B.screen('x', TX, HX, -TZ, TZ, TOP, WALK, [{ c: 0, w: 10, y0: TOP, y1: 58, ring: 0.8, nosill: true }], { seg: B.fine ? 16 : 8 }); for (const side of ['w', 'e']) { const F = B.face(side, side === 'w' ? TX : HX); B.cornice(F, -TZ, TZ, WALK, 1.5, 0.7, 0); B.crest(F, 0, 60.8, 1.35, 0.4); for (const s of [-1, 1]) { B.pil(F, s * 8, TOP, WALK - 1.4, 1.8, 0.45); B.banner(F, s * 7.95, 57, 1.5, 8, 0.85); } }
  if (B.fine) { B.dress(); for (const x of [11, 15.5, 20]) { const p = B.curve({ c: 0, w: 10, y1: 58 }, 16), q = B.curve({ c: 0, w: 9.2, y1: 57.6 }, 16); for (const i of G4(16)) { const u = q[i], v = q[i + 1], m = (u[0] + v[0]) / 2; B.qn([x - 0.5, u[1], u[0]], [x - 0.5, v[1], v[0]], [x + 0.5, v[1], v[0]], [x + 0.5, u[1], u[0]], [0, -3, -m], 0.9); for (const e of [-1, 1]) B.qn([x + e * 0.5, u[1], u[0]], [x + e * 0.5, v[1], v[0]], [x + e * 0.5, p[i + 1][1], p[i + 1][0]], [x + e * 0.5, p[i][1], p[i][0]], [e, 0, 0], 0.8); } } } B.lamp(cx, TOP + 8, 0, 5.4, 1.8);
  /* the balcony over the great arch */
  { const F = B.face('e', HX); B.dress(); B.out(F, -6.4, 6.4, TOP - 0.5, TOP, 3.6); B.floor(HX, HX + 3.6, -6.4, 6.4, TOP); B.hard(HX, HX + 3.6, TOP - 0.5, TOP - 0.05, -6.4, 6.4); B.rail([HX + 3.35, TOP, -6.2], [HX + 3.35, TOP, 6.2]); for (const s of [-1, 1]) B.rail([HX + 0.1, TOP, s * 6.2], [HX + 3.35, TOP, s * 6.2], 1.05, { bay: 3 }); }
  /* its faces above the roofs: tall lights in two stages, and a belt of gilt under the lantern */
  const TOPW = 106.4; for (const side of ['w', 'e', 'n', 's']) {
    const X = side === 'w' || side === 'e', F = B.face(side, side === 'w' ? TX : side === 'e' ? HX : side === 'n' ? -TZ : TZ), a0 = X ? -TZ : TX, a1 = X ? TZ : HX, c = (a0 + a1) / 2, low = X ? WALK : EAVE;
    B.front(F, a0, a1, low, 85, X ? row([c - 4.4, c, c + 4.4], 2.2, 67, 81, { hood: 0 }) : []); B.front(F, a0, a1, 85, TOPW, row([c - 4.2, c, c + 4.2], 2.4, 88.4, 102, { hood: 0 })); B.band(F, a0, a1, 84.8, 0.9, 0.45); for (const a of [a0 + 1, a1 - 1]) B.pil(F, a, low, TOPW, 2, 0.6); for (const a of [c - 2.2, c + 2.2]) B.pil(F, a, 85.7, TOPW, 0.7, 0.3); B.ink(C.gilt); B.out(F, a0 - 0.5, a1 + 0.5, TOPW, TOPW + 0.8, 0.62); B.cornice(F, a0, a1, Y, 2.6, 1.2); B.wall(); B.fq(F, a0, a1, TOPW, Y - 0.1);
  }
  /* solid: four walls, the doors of the roof walk through two */
  B.hard(TX, X0, WALK, Y - 0.05, -TZ, TZ); B.hard(X1, HX, WALK, Y - 0.05, -TZ, TZ); for (const [a, b] of [[-TZ, Z0], [Z1, TZ]]) { B.hard(TX, p0, WALK, Y - 0.05, a, b); B.hard(p1, HX, WALK, Y - 0.05, a, b); B.hard(p0, p1, WALK + 5, Y - 0.05, a, b); }
  B.floor(TX, HX, -TZ, TZ, WALK);
  if (B.fine) {
    B.k = 0.82; const o = { hex: C.pale }, door = { c: pc, w: p1 - p0, y0: WALK, y1: WALK + 5, kind: 'open', dep: 1.4 }, lt = (c, y0, y1, wd) => ({ c, w: wd, y0, y1, dep: 0.35, bare: true });
    for (const [side, at, a0, a1] of [['e', X0, Z0, Z1], ['w', X1, Z0, Z1], ['s', Z0, X0, X1], ['n', Z1, X0, X1]]) { const F = B.face(side, at), X = side === 'e' || side === 'w', c = X ? 0 : cx; B.front(F, a0, a1, WALK, 85, X ? [-4.4, 0, 4.4].map((q) => lt(q, 67, 81, 2.2)) : [door], o); B.front(F, a0, a1, 85, Y, [-4.2, 0, 4.2].map((q) => lt(c + q, 88.4, 102, 2.4)), o); }
    B.wall(C.pave); B.qn([X0, WALK, Z0], [X1, WALK, Z0], [X1, WALK, Z1], [X0, WALK, Z1], [0, 1, 0]); B.k = 0.9; B.stairs(X0, X1, Z0, Z1, w, 1, 8, WALK, Y); B.k = 1;
    /* the lantern's floor: round three sides of the shaft, and out over the walls */
    B.wall(C.pave); const slab = (a, b, c, d) => { B.bx(a, b, Y - 0.3, Y, c, d); B.floor(a, b, c, d, Y); }; slab(X1 - w, X1, Z0 + w, Z1); slab(X0, X1 - w, Z1 - w, Z1); slab(X0, X0 + w, Z0, Z1 - w);
    B.rail([X1 - w, Y, Z0 + w], [X1 - w, Y, Z1 - w], 1.05, { bay: 5 }); B.rail([X0 + w, Y, Z1 - w], [X1 - w, Y, Z1 - w], 1.05, { bay: 5 }); B.rail([X0 + w, Y, Z0 + w], [X0 + w, Y, Z1 - w], 1.05, { bay: 5 }); B.rail([X0 + w, Y, Z0 + 0.1], [X0 + w, Y, Z0 + w], 1.05, { bay: 3 });
  }
  const e = 1.2, sl = (a, b, c, d) => { const y = Y + 0.012;   /* a finger over the cornice's top, whose plane it shared: the two flickered in bands along the rail (Session 3885) */ B.wall(C.pave).qn([a, y, c], [b, y, c], [b, y, d], [a, y, d], [0, 1, 0]); B.floor(a, b, c, d, Y); B.hard(a, b, Y - 0.6, Y - 0.05, c, d); }; sl(TX - e, X0, -TZ - e, TZ + e); sl(X1, HX + e, -TZ - e, TZ + e); sl(X0, X1, -TZ - e, Z0); sl(X0, X1, Z1, TZ + e);
  const q = [[TX - e + 0.3, -TZ - e + 0.3], [HX + e - 0.3, -TZ - e + 0.3], [HX + e - 0.3, TZ + e - 0.3], [TX - e + 0.3, TZ + e - 0.3]]; for (const i of G4(4)) { const a = q[i], b = q[(i + 1) % 4]; B.rail([a[0], Y, a[1]], [b[0], Y, b[1]]); B.dress(C.pale); B.M.drum(a[0], Y, a[1], 0.7, 0.6, 1.9, 8); B.post(a[0], a[1], 0.7, Y, Y + 1.9); B.ink(C.gilt); B.M.drum(a[0], Y + 1.9, a[1], 0.6, 0, 2.6, 8, false, 1); }
  /* the lantern: eight pillars, arches between, a gilt dome over them */
  const n = 8, R = 8.15, P = (i, r, y) => { const a = ((i + 0.5) / n) * PI * 2; return [cx + Math.cos(a) * r, y, Math.sin(a) * r]; };
  for (const i of G4(n)) { const p = P(i, R, 0); B.dress(C.pale); B.M.drum(p[0], Y, p[2], 0.95, 0.85, 0.9, 8).drum(p[0], Y + 0.9, p[2], 0.62, 0.55, 6.6, 8, false).drum(p[0], Y + 7.5, p[2], 0.6, 0.95, 0.8, 8); B.post(p[0], p[2], 0.75, Y, Y + 8.3); }
  B.dress(C.pale); const m2 = B.fine ? 24 : 12, C2 = (r, y, i) => { const a = (i / m2) * PI * 2; return [cx + Math.cos(a) * r, y, Math.sin(a) * r]; }, lathe = (pts, inn) => { for (let k = 0; k + 1 < pts.length; k++) for (const i of G4(m2)) { const [r0, y0] = pts[k], [r1, y1] = pts[k + 1], a = C2(r0, y0, i), b = C2(r0, y0, i + 1), c = C2(r1, y1, i + 1), d = C2(r1, y1, i), am = ((i + 0.5) / m2) * PI * 2, dy = y1 - y0, dr = r1 - r0, N = [Math.cos(am) * dy, -dr, Math.sin(am) * dy].map((v) => (inn ? -v : v)); if (r1 < 0.05) B.qn(a, b, c, null, N); else B.qn(a, b, c, d, N); } };
  lathe([[7.2, Y + 8.3], [9.3, Y + 8.3], [9.3, Y + 8.9], [9.7, Y + 9.3], [9.7, Y + 10], [8.8, Y + 10]]);
  B.k = 0.85; lathe([[7.2, Y + 8.3], [7.2, Y + 10], [6.2, Y + 12.6], [3.6, Y + 14.8], [0, Y + 15.6]], true); B.k = 1;
  B.ink(C.gilt, SURF.plain, 0.05); lathe([[8.8, Y + 10], [8.9, Y + 11.2], [8.3, Y + 13], [6.9, Y + 14.9], [4.6, Y + 16.4], [2, Y + 17.1]]); B.dress(C.pale); lathe([[2, Y + 17.1], [1.7, Y + 17.3], [1.7, Y + 18.7], [2.2, Y + 18.9]]); B.ink(C.gilt); lathe([[2.2, Y + 18.9], [1.3, Y + 19.9], [0.3, Y + 20.6], [0.16, Y + 22], [0, Y + 22]]);
  if (B.fine) { B.ink(0xd99b28); for (const i of G4(16)) { const a = (i / 16) * PI * 2, prof = [[8.95, Y + 10], [9.05, Y + 11.2], [8.45, Y + 13], [7.05, Y + 15], [4.7, Y + 16.6], [2, Y + 17.3]], c = Math.cos(a), s = Math.sin(a); for (let k = 0; k + 1 < prof.length; k++) { const [r0, y0] = prof[k], [r1, y1] = prof[k + 1], t = 0.16, f = (r, y, u) => [cx + c * r - s * u, y, s * r + c * u]; B.qn(f(r0, y0, -t), f(r0, y0, t), f(r1, y1, t), f(r1, y1, -t), [c, 0.6, s]); } } }
  if (B.zone) { /* the dome is hollow, and so is what holds a body: two rings one over the other, and discs only over its crown. A disc stood across its foot until Session 3795 and met whoever leapt up into it */
    const hoop = (r0, r1, a, b) => { const m = 16, t = Math.PI / m; for (let i = 0; i < m; i++) { const q = 2 * t * i, r = (r0 + r1) / 2; B.zone.box(OX + cx + Math.cos(q) * r, OZ + Math.sin(q) * r, (r1 - r0) / 2, Math.tan(t) * r1, -q, Y + a, Y + b); } };
    hoop(7.2, 9.3, 8.4, 10); hoop(6.8, 8.6, 10, 13); hoop(4.2, 6.9, 13.2, 15); [[4.4, 15, 17], [2, 17, 19], [0.5, 19, 22]].forEach(([r, a, b]) => B.zone.circle(OX + cx, OZ, r, Y + a, Y + b)); B.zone.floor(OX + cx, OZ, 9.6, 9.6, 0, (x, z) => { const r = Math.hypot(x, z); return r > 9.6 ? -99 : r > 8.8 ? Y + 10 : r > 6.9 ? Y + 14.9 - ((r - 6.9) / 1.9) * 4 : r > 4.6 ? Y + 16.4 - ((r - 4.6) / 2.3) * 1.5 : r > 2.2 ? Y + 17.1 - ((r - 2) / 2.6) * 0.7 : Y + 18.9 + (2.2 - r) * 0.85; }); }
  B.lamp(cx, Y + 9.6, 0, 5.4, 4.5);
}
