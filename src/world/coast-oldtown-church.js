/* The great church of the old town, outside (Session 3721): two towers to steer by, over the roofs. Its inside is piece
   19's: the three west doors, and the south one, are shut.
   Its own frame: x along (west -, the doors; east +), y up from the sea, z across (north -), its middle (366, 134) in the
   region; nothing is turned. The ground is at 52. The aisles' walls are 12 m, the nave's 28, the towers 52, their points
   at 134.
   THE WAY UP, for whoever finds it: a low door in the stair turret on the north side, in the corner behind the
   transept; its flights come out on the walk behind the nave's parapet, at 80; along that to the north tower's little door,
   and by the flights inside it to the bell loft, at 93, open on four sides: a chest, the bells, and the whole city to glide over */
import { Pal, C, OX, OZ, G4 } from './coast-palace-draw.js';
import { SURF as S } from './kit.js';
import { PLAN } from './coast-plan.js';

export const AT = PLAN.church, B = AT.y, EAVE = B + 28, LOFT = B + 41, TOP = B + 53;
const DX = AT.x - OX, DZ = AT.z - OZ, COPPER = 0x7d9f8c, NAVE = [-32.4, 34], HW = 8.6, AW = 15, TX = [5, 19], TZ = 20.5, TW = 5.6, TC = -38, TB = 11;

/* the palace's brush, moved to here, and its arches pointed */
export class Holy extends Pal {
  constructor(fine, zone) {
    super(fine, zone && { box: (x, z, ...r) => zone.box(x + DX, z + DZ, ...r), wall: (a, b, c, d, ...r) => zone.wall(a + DX, b + DZ, c + DX, d + DZ, ...r), floor: (x, z, ...r) => zone.floor(x + DX, z + DZ, ...r), circle: (x, z, ...r) => zone.circle(x + DX, z + DZ, ...r) }, 3721);
    this.M.at(AT.x, 0, AT.z, 0);
  }
  curve(h, n) {
    const r = h.w / 2, rise = h.rise === undefined ? r : h.rise, sp = h.y1 - rise; if (rise <= r + 0.01) return super.curve(h, n);
    const c = (rise * rise - r * r) / (2 * r), R = r + c, top = Math.acos(c / R); return G4(n + 1).map((i) => { const u = i / n, l = u <= 0.5, t = (l ? u : 1 - u) * 2 * top; return [h.c + (l ? 1 : -1) * (c - Math.cos(t) * R), sp + Math.sin(t) * R]; });
  }
  stone(hex = 0xdfd0ae) { return this.ink(hex, S.slab, 0.02); }
}
const lancet = (c, w, y0, y1, o = {}) => ({ c, w, y0, y1, rise: w * 0.86, dep: 0.5, ring: 0.26, ...o });
const WALL = { hex: 0xdfd0ae, surf: S.slab }, both = [-1, 1];

/* a slope of roof between two lines, and the ground on it */
function pitch(b, x0, x1, za, ya, zb, yb, hex = C.tile) {
  b.ink(hex, S.stone, 0.05); const n = b.fine ? 3 : 1; for (let i = 0; i < n; i++) { const f = (t) => [za + (zb - za) * t, ya + (yb - ya) * t], [z0, y0] = f(i / n), [z1, y1] = f((i + 1) / n); b.qn([x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, (za - zb) * 0.3]); }
  b.floor(x0, x1, Math.min(za, zb), Math.max(za, zb), (x, z) => ya + (yb - ya) * (z - za) / (zb - za));
}
function pinnacle(b, x, z, y, h, w = 0.7) { b.dress().bx(x - w, x + w, y, y + h * 0.36, z - w, z + w, 'b'); b.ink(C.dress); b.M.drum(x, y + h * 0.36, z, w * 1.35, 0.05, h * 0.64, 4, false, 1); if (b.zone) b.post(x, z, w, y, y + h * 0.5); }

/* one bay's buttress: the pier against the aisle, and the flying arch from it over the aisle's roof to the nave */
function buttress(b, x, s) {
  b.stone(); const z0 = AW, z1 = AW + 2.6, lo = Math.min(s * z0, s * z1), hi = Math.max(s * z0, s * z1), y1 = B + 20;
  b.bx(x - 0.75, x + 0.75, B - 1, B + 11, lo, hi, 'b', true); b.bx(x - 0.6, x + 0.6, B + 11, y1, Math.min(s * z0, s * (z1 - 0.7)), Math.max(s * z0, s * (z1 - 0.7)), 'b', true); pinnacle(b, x, s * (AW + 0.95), y1, 6.4, 0.55);
  const n = b.fine ? 7 : 3, P = (t) => [s * (AW + 0.3 - (AW + 0.3 - HW) * t), B + 16.4 + 7.8 * Math.sin(t * Math.PI / 2)], T = (t) => [s * (AW + 0.3 - (AW + 0.3 - HW) * t), y1 - 0.4 + 5.4 * t]; b.stone();
  for (let i = 0; i < n; i++) { const a = P(i / n), c = P((i + 1) / n), d = T(i / n), e = T((i + 1) / n); for (const f of both) b.qn([x + f * 0.42, a[1], a[0]], [x + f * 0.42, c[1], c[0]], [x + f * 0.42, e[1], e[0]], [x + f * 0.42, d[1], d[0]], [f, 0, 0]); b.qn([x - 0.42, d[1], d[0]], [x + 0.42, d[1], d[0]], [x + 0.42, e[1], e[0]], [x - 0.42, e[1], e[0]], [0, 1, 0]); if (b.fine) b.qn([x - 0.42, a[1], a[0]], [x + 0.42, a[1], a[0]], [x + 0.42, c[1], c[0]], [x - 0.42, c[1], c[0]], [0, -1, 0]); b.hard(x - 0.42, x + 0.42, Math.max(a[1], c[1]) - 0.1, Math.min(d[1], e[1]) - 0.1, Math.min(a[0], c[0]), Math.max(a[0], c[0])); }
  const za = s * (AW + 0.3), zb = s * HW; b.floor(x - 0.42, x + 0.42, Math.min(za, zb), Math.max(za, zb), (_, z) => y1 - 0.4 + 5.4 * (z - za) / (zb - za));
}
/* a round window: a ring, a heart, and petals of glass */
function rose(b, F, c, y, r) {
  const n = b.fine ? 24 : 12, R = (q, k = n) => G4(k).map((i) => [c + Math.cos((i / k) * Math.PI * 2) * q, y + Math.sin((i / k) * Math.PI * 2) * q]), band = (q0, q1, d) => { const p = R(q0), q = R(q1); for (let i = 0; i < n; i++) { const j = (i + 1) % n; b.qn(F.P(...p[i], d), F.P(...p[j], d), F.P(...q[j], d), F.P(...q[i], d), F.n); if (b.fine) b.qn(F.P(...q[i], 0), F.P(...q[j], 0), F.P(...q[j], d), F.P(...q[i], d), [0, q[i][1] - y, 0].map((v, a) => v + F.along[a] * (q[i][0] - c))); } };
  b.ink(0x3a4e6c, 5, 0.02).shape(F, R(r), 0.06); b.dress(); band(r, r + 0.55, 0.34); band(r * 0.24, r * 0.34, 0.22);
  if (b.fine) { band(r * 0.62, r * 0.68, 0.18); const m = 12; for (let i = 0; i < m; i++) { const t = (i / m) * Math.PI * 2, u = [Math.cos(t), Math.sin(t)], w = [-u[1] * 0.075, u[0] * 0.075], q = (k, s) => F.P(c + u[0] * k + w[0] * s, y + u[1] * k + w[1] * s, 0.2); b.qn(q(r * 0.3, -1), q(r * 0.3, 1), q(r, 1), q(r, -1), F.n); }
    const hues = [0x8a2f2b, 0x2f5b86, 0xa8792c, 0x3f6d4a]; for (let i = 0; i < m; i++) { const t = ((i + 0.5) / m) * Math.PI * 2; for (const [k, q] of [[0.49, 0.1], [0.83, 0.115]]) { b.ink(hues[(i + (k > 0.6 ? 1 : 0)) % 4], 5, 0.05).shape(F, G4(8).map((j) => [c + Math.cos(t) * r * k + Math.cos(j * Math.PI / 4) * r * q, y + Math.sin(t) * r * k + Math.sin(j * Math.PI / 4) * r * q]), 0.1); } } }
}

/* a tower: `s` its side. The north one (-1) is hollow from the parapet's walk up */
function tower(b, s) {
  const zc = s * TB, x0 = TC - TW, x1 = TC + TW, z0 = zc - TW, z1 = zc + TW, way = s < 0, T = 0.9, faces = [['w', x0, z0, z1, zc], ['e', x1, z0, z1, zc], ['n', z0, x0, x1, TC], ['s', z1, x0, x1, TC]];
  /* the solid foot, to the walk's height */
  for (const [side, at, a0, a1, c] of faces) { const F = b.face(side, at), out = side === 'w' || side === (s < 0 ? 'n' : 's'), H = [], H2 = [];
    if (side === 'w') H.push(lancet(c, 2.5, B + 0.1, B + 6.2, { kind: 'door', dep: 0.9, ring: 0.5, nosill: true })); if (out) H2.push(lancet(c, 2.2, B + 9.4, B + 16.4));
    b.front(F, a0, a1, B - 1.5, B + 7.7, H, WALL); b.front(F, a0, a1, B + 7.7, B + 18, H2, WALL); b.front(F, a0, a1, B + 18, EAVE, out ? [lancet(c - 1.7, 1.5, B + 19.4, B + 26), lancet(c + 1.7, 1.5, B + 19.4, B + 26)] : [], WALL); b.band(F, a0 - 0.2, a1 + 0.2, B + 7.7, 0.45, 0.25); b.cornice(F, a0, a1, B + 18.2, 0.9, 0.55); }
  b.hard(x0, x1, B - 2, EAVE, z0, z1); b.floor(x0, x1, z0, z1, EAVE);
  /* the hollow stage and the loft over it, walls only */
  const loft = (c) => [lancet(c - 2, 2.1, LOFT + 1.1, LOFT + 8.6, { kind: 'open', dep: T, ring: 0.24 }), lancet(c + 2, 2.1, LOFT + 1.1, LOFT + 8.6, { kind: 'open', dep: T, ring: 0.24 })];
  for (const [side, at, a0, a1, c] of faces) { const X = side === 'w' || side === 'e', lo = side === 'w' || side === 'n' ? at : at - T, F = b.face(side, at), door = way && side === 'e' ? [lancet(-HW + 0.7, 1.1, EAVE, EAVE + 2.5, { kind: 'open' })] : [], slit = [lancet(c, 0.7, EAVE + 5.4, EAVE + 8.4, { kind: 'open', ring: 0.2 })];
    if (way) b.screen(X ? 'x' : 'z', lo, lo + T, a0, a1, EAVE, LOFT, [...door, ...slit], { ...WALL }); else { b.front(F, a0, a1, EAVE, LOFT, [lancet(c, 0.7, EAVE + 5.4, EAVE + 8.4)], WALL); }
    b.screen(X ? 'x' : 'z', lo, lo + T, a0, a1, LOFT, TOP, loft(c), { ...WALL }); b.cornice(F, a0, a1, LOFT + 0.2, 0.9, 0.5); b.cornice(F, a0, a1, TOP, 1.3, 0.9); }
  if (!way) b.hard(x0, x1, EAVE, LOFT, z0, z1);
  /* the corners' own buttresses, one step in at each stage */
  for (const a of both) for (const c of both) { const px = TC + a * TW, pz = zc + c * TW, r = (w, y0, y1) => b.stone().bx(px - w, px + w, y0, y1, pz - w, pz + w, 'b', true); r(1.25, B - 1.5, B + 18.4); r(1.05, B + 18.4, LOFT); r(0.85, LOFT, TOP + 0.4); pinnacle(b, px, pz, TOP + 0.4, 7, 0.8); }
  /* the loft's floor, the ceiling over it, and the spire */
  const ix0 = x0 + T, ix1 = x1 - T, iz0 = z0 + T, iz1 = z1 - T, w = 1.7;
  if (way) { b.stairs(ix0, ix1, iz0, iz1, w, 2, 5, EAVE, LOFT); }   /* from the door's corner, the south-east, once round and on to the south-west */
  floorOf(b, ix0, ix1, iz0, iz1, way ? w : 0);
  b.ink(C.wood, S.wood).bx(ix0, ix1, TOP - 0.5, TOP, iz0, iz1, '', true); bells(b, zc);
  b.ink(COPPER, S.plain, 0.03); b.M.drum(TC, TOP, zc, TW + 0.5, 1.7, 17, 8, false, 0.92, b.fine); b.M.drum(TC, TOP + 17, zc, 1.7, 0.1, 11.4, 8, false, 1); b.point(TC, zc, TOP + 27.6, 3.4);
  for (let i = 0; i < 7; i++) b.post(TC, zc, (TW + 0.2) * (1 - i / 7.4), TOP + i * 4, TOP + i * 4 + 4);
}
/* the loft's boards, but for the well the flights come up by */
function floorOf(b, x0, x1, z0, z1, w) {
  b.ink(C.wood, S.wood, 0.05); if (!w) { b.bx(x0, x1, LOFT - 0.3, LOFT, z0, z1, '', true); return; }
  /* the last flight comes west along the south wall, and ends in the corner there */
  b.bx(x0 + w, x1, LOFT - 0.3, LOFT, z0, z1 - w, '', false); b.floor(x0 + w, x1, z0, z1 - w, LOFT); b.bx(x0, x0 + w, LOFT - 0.3, LOFT, z0, z1 - w, '', false); b.floor(x0, x0 + w, z0, z1 - w, LOFT);
  b.rail([x0 + w + 0.2, LOFT, z1 - w - 0.12], [x1, LOFT, z1 - w - 0.12], 0.95, { t: 0.1, bay: 9 });
}
function bells(b, zc) {
  b.ink(C.wood, S.wood).bx(TC - 3.6, TC + 3.6, LOFT + 7.4, LOFT + 7.9, zc - 0.25, zc + 0.25); for (const [dx, r] of [[-1.7, 1.05], [1.5, 0.75]]) { b.ink(0x8a6a34, S.plain, 0.03); const y = LOFT + 7.3 - r * 2; b.M.drum(TC + dx, y, zc, r * 1.15, r * 0.72, r * 0.7, 12, false, 0.8); b.M.drum(TC + dx, y + r * 0.7, zc, r * 0.72, r * 0.5, r * 1.0, 12, true, 0.9); b.post(TC + dx, zc, r, y, LOFT + 7.4); }
}

function body(b) {
  const [NX0, NX1] = NAVE;
  for (const s of both) {
    const F = b.face(s < 0 ? 'n' : 's', s * HW), A = b.face(s < 0 ? 'n' : 's', s * AW), seg = [[NX0, TX[0]], [TX[1], NX1]];
    for (const [a, c] of seg) {
      const n = Math.round((c - a) / 6.2), p = (c - a) / n, turret = s < 0 && a < 0, end = turret ? c - 6 : c;
      b.front(A, a, end, B - 1.5, B + 12, G4(n).filter((i) => a + (i + 1) * p <= end + 0.1).map((i) => lancet(a + (i + 0.5) * p, 2.3, B + 2.6, B + 9.8)), WALL); b.cornice(A, a, end, B + 12, 0.8, 0.5);
      b.front(F, a, c, B + 12, EAVE, G4(n).map((i) => lancet(a + (i + 0.5) * p, 2.5, B + 18.4, B + 25.6)), WALL);
      pitch(b, a, end, s * AW, B + 12, s * HW, B + 17); b.hard(a, end, B - 2, B + 11.9, Math.min(s * AW, s * HW), Math.max(s * AW, s * HW)); for (let i = 0; i < 4; i++) { const z0 = AW - (i + 1) * 1.6, y = B + 12 + i * 1.25; b.hard(a, end, y, y + 1, Math.min(s * HW, s * z0), Math.max(s * HW, s * z0)); }
      for (let i = 0; i <= n; i++) { const x = a + i * p; if (x > NX0 + 1 && x < end - 0.4 && Math.abs(x - TX[1]) > 1 && Math.abs(x - TX[0]) > 1) buttress(b, x, s); }
    }
    b.cornice(F, NX0, NX1, EAVE, 1.2, 0.5); b.rail([NX0, EAVE, s * (HW + 0.2)], [TX[0] - (s < 0 ? 6 : 0), EAVE, s * (HW + 0.2)], 0.9, { t: 0.14, bay: 6.2 }); b.rail([TX[1], EAVE, s * (HW + 0.2)], [NX1, EAVE, s * (HW + 0.2)], 0.9, { t: 0.14, bay: 6.2 });
    pitch(b, NX0, NX1 + 0.4, s * (HW - 1.4), EAVE, 0, B + 38);
  }
  /* the walk behind the parapet, and what is solid under it all */
  b.wall(C.pave).bx(NX0, NX1, EAVE - 0.3, EAVE, -HW, HW, 'nsewb'); b.hard(NX0, NX1, B - 2, EAVE, -HW, HW); b.floor(NX0, NX1, -HW - 0.5, HW + 0.5, EAVE);
  for (let i = 0; i < 6; i++) { const w = (HW - 1.4) * (1 - (i + 1) / 6); b.hard(NX0, NX1, EAVE + i * 1.66, EAVE + i * 1.66 + 1.5, -w, w); }
  b.ink(C.lead).bx(NX0 + 0.5, NX1, B + 37.9, B + 38.3, -0.2, 0.2, 'b');
  /* the transept's two arms */
  for (const s of both) {
    const [x0, x1] = TX, F = b.face(s < 0 ? 'n' : 's', s * TZ), c = (x0 + x1) / 2, mid = B + 38, gable = (x) => EAVE + (mid - EAVE) * (1 - Math.abs(x - c) / ((x1 - x0) / 2));
    b.front(F, x0, x1, B - 1.5, B + 13, [lancet(c, 3, B + 0.1, B + 6.6, { kind: 'door', dep: 1, ring: 0.6, nosill: true })], WALL); b.front(F, x0, x1, B + 13, EAVE, [], WALL); rose(b, F, c, B + 19.6, 3.9); b.band(F, x0, x1, B + 12.2, 0.5, 0.3);
    b.stone(); b.shape(F, [[x0, EAVE], [x1, EAVE], [c, mid + 0.8]]); b.dress(); for (const q of both) { const e = c + q * (x1 - x0) / 2; b.qn(F.P(e, EAVE, 0.3), F.P(c, mid + 0.9, 0.3), F.P(c, mid + 0.9, -0.7), F.P(e, EAVE, -0.7), [q, 1, 0]); b.qn(F.P(e, EAVE - 0.5, 0.3), F.P(c, mid + 0.4, 0.3), F.P(c, mid + 0.9, 0.3), F.P(e, EAVE, 0.3), F.n); } void gable;
    for (const [side, at] of [['w', x0], ['e', x1]]) { const Q = b.face(side, at), a0 = Math.min(s * HW, s * TZ), a1 = Math.max(s * HW, s * TZ); b.front(Q, a0, a1, B - 1.5, EAVE, [lancet(s * 17.7, 2.1, B + 14.5, B + 25)], WALL); b.cornice(Q, a0, a1, EAVE, 1.1, 0.5); b.ink(C.tile, S.stone, 0.05); b.qn([at, EAVE, 0], [at, EAVE, s * TZ], [c, mid, s * TZ], [c, mid, 0], [at - c, 5, 0]);   /* (on over the crossing, where it meets the nave's) */ }
    b.hard(x0, x1, B - 2, EAVE, Math.min(0, s * TZ), Math.max(0, s * TZ)); b.floor(x0, x1, Math.min(0, s * TZ), Math.max(0, s * TZ), (x) => gable(x)); for (let i = 0; i < 5; i++) { const w = (x1 - x0) / 2 * (1 - (i + 1) / 5); if (w > 0) b.hard(c - w, c + w, EAVE + i * 2, EAVE + i * 2 + 1.8, Math.min(0, s * TZ), Math.max(0, s * TZ)); }
    for (const q of both) { const x = c + q * (x1 - x0) / 2; b.stone().bx(x - 1.05, x + 1.05, B - 1.5, EAVE + 0.5, s * TZ - 1.05, s * TZ + 1.05, 'b', true); pinnacle(b, x, s * TZ, EAVE + 0.5, 7, 0.85); }
  }
  /* over the crossing, a slender lantern in copper */
  { const c = (TX[0] + TX[1]) / 2; b.stone(); b.M.drum(c, B + 36, 0, 2.5, 2.3, 7, 8, true, 0.9); b.post(c, 0, 2.5, B + 36, B + 43); b.ink(COPPER); b.M.drum(c, B + 43, 0, 2.8, 0.1, 13, 8, false, 0.9, b.fine); b.point(c, 0, B + 55.4, 2.4); }
  /* the round end: the choir's five sides, and the low ring of chapels about it */
  const n = 6, ring = (r, i) => { const a = -Math.PI / 2 + (i / n) * Math.PI; return [NX1 + Math.cos(a) * r, Math.sin(a) * r]; }, side = (r, y0, y1, w) => { for (let i = 0; i < n; i++) { const p = ring(r, i), q = ring(r, i + 1), L = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], nn = [t[1], 0, -t[0]], F = { side: 's', at: 0, X: false, o: 1, n: nn, P: (a, y, d = 0) => [p[0] + t[0] * a + nn[0] * d, y, p[1] + t[1] * a + nn[2] * d], along: [t[0], 0, t[1]] }; b.front(F, 0, L, y0, y1, [lancet(L / 2, w, y0 + (y1 - y0) * 0.3, y1 - 2)], WALL); b.dress(); b.out(F, 0, L, y1 - 0.5, y1, 0.45); } };
  side(HW, B + 12, EAVE, 1.9); side(AW, B - 1.5, B + 12, 2.3);
  for (let i = 0; i < n; i++) { const p = ring(HW + 0.3, i), q = ring(HW + 0.3, i + 1), P = ring(AW + 0.3, i), Q = ring(AW + 0.3, i + 1), m = [(p[0] + q[0]) / 2 - NX1, (p[1] + q[1]) / 2]; b.ink(C.tile, S.stone, 0.05); b.qn([p[0], EAVE, p[1]], [q[0], EAVE, q[1]], [NX1 + 0.4, B + 38, 0], null, [m[0], 5, m[1]]); b.qn([P[0], B + 12, P[1]], [Q[0], B + 12, Q[1]], [q[0], B + 17, q[1]], [p[0], B + 17, p[1]], [m[0], 6, m[1]]); }
  for (let i = 1; i < n; i++) { const p = ring(AW + 0.6, i); b.stone().bx(p[0] - 0.7, p[0] + 0.7, B - 1.5, B + 13.4, p[1] - 0.7, p[1] + 0.7, 'b', true); pinnacle(b, p[0], p[1], B + 13.4, 4.4, 0.5); }
  b.post(NX1, 0, HW, B - 2, EAVE); b.post(NX1, 0, AW * 0.97, B - 2, B + 12); for (let i = 1; i < 5; i++) b.post(NX1, 0, AW * 0.97 - i * 1.5, B + 12, B + 12 + i * 1.2); for (let i = 1; i < 5; i++) b.post(NX1, 0, HW - i * 1.6, EAVE, EAVE + i * 2.1);
  if (b.zone) { const f = (r0, y0, r1, y1) => { const q = b.zone.floor(OX + NX1, OZ, r0, r0, 0, (lx, lz) => y0 + (y1 - y0) * Math.max(0, Math.min(1, (r0 - Math.hypot(lx, lz)) / (r0 - r1)))); q.in = (lx, lz) => lx >= 0 && Math.hypot(lx, lz) <= r0; }; f(AW, B + 12, HW, B + 17); f(HW, EAVE, 0.1, B + 38); }
}
/* the faith's own sign, a plain gilt ring, on a short rod: it stands across x, to be seen from the west */
function ring(b, x, y, r) { b.ink(C.gilt, S.plain, 0.02).bx(x - 0.07, x + 0.07, y - r - 1, y - r + 0.05, -0.07, 0.07); const n = b.fine ? 20 : 10, P = (i, q, d) => [x + d, y + Math.sin((i / n) * Math.PI * 2) * q, Math.cos((i / n) * Math.PI * 2) * q]; for (let i = 0; i < n; i++) { const j = i + 1; for (const f of both) b.qn(P(i, r - 0.13, f * 0.09), P(j, r - 0.13, f * 0.09), P(j, r + 0.13, f * 0.09), P(i, r + 0.13, f * 0.09), [f, 0, 0]); const a = ((i + 0.5) / n) * Math.PI * 2; for (const [q, k] of [[r + 0.13, 1], [r - 0.13, -1]]) b.qn(P(i, q, -0.09), P(j, q, -0.09), P(j, q, 0.09), P(i, q, 0.09), [0, Math.sin(a) * k, Math.cos(a) * k]); } }
/* the west front between the towers */
function west(b) {
  const x = TC - 2.4, z = TB - TW, F = b.face('w', x); b.front(F, -z, z, B - 1.5, B + 12, [lancet(0, 4.2, B + 0.1, B + 8.6, { kind: 'door', dep: 1.6, ring: 0.8, nosill: true })], WALL); b.front(F, -z, z, B + 12, EAVE + 3, [], WALL);
  if (b.fine) for (const d of [0.95, 1.7]) b.ring(F, lancet(0, 4.2 + d, B + 0.1, B + 8.6 + d * 0.86), 10, 0.3, 0.3 + d * 0.16);
  rose(b, F, 0, B + 19.6, 3.8); b.cornice(F, -z, z, B + 13, 0.9, 0.5, 0); b.cornice(F, -z, z, EAVE + 3, 1, 0.5, 0);
  if (b.fine) { const n = 7; for (let i = 0; i < n; i++) { const c = -z + (i + 0.5) * (2 * z / n); b.inset(F, lancet(c, 1.0, B + 9.9, B + 11.9, { kind: 'blind', dep: 0.01, ring: 0.14 }), 6, () => b.stone()); } }
  b.stone(); b.shape(F, [[-z, EAVE + 3], [z, EAVE + 3], [0, EAVE + 12]]); b.dress().bx(x - 0.12, x + 0.35, EAVE + 11.6, EAVE + 12.6, -0.3, 0.3); ring(b, x + 0.1, EAVE + 14, 1.05); b.ink(C.tile, S.stone); b.qn([x, EAVE + 3, -z], [NAVE[0], EAVE + 3, -z], [NAVE[0], EAVE + 12, 0], [x, EAVE + 12, 0], [0, 1, -1]); b.qn([x, EAVE + 3, z], [NAVE[0], EAVE + 3, z], [NAVE[0], EAVE + 12, 0], [x, EAVE + 12, 0], [0, 1, 1]);
  const E = b.face('e', NAVE[0]); b.stone(); b.fq(E, -z, z, EAVE, EAVE + 3); b.shape(E, [[-z, EAVE + 3], [z, EAVE + 3], [0, EAVE + 12]]);
  b.hard(x, NAVE[0], B - 2, EAVE + 3, -z, z); b.floor(x, NAVE[0], -z, z, (_, q) => EAVE + 3 + 9 * (1 - Math.abs(q) / z)); for (let i = 0; i < 4; i++) { const w = z * (1 - (i + 1) / 4.4); b.hard(x, NAVE[0], EAVE + 3 + i * 2.05, EAVE + 4.8 + i * 2.05, -w, w); }
  /* three broad steps before the doors */
  for (let i = 0; i < 3; i++) b.wall(C.pave).bx(TC - TW - 1.4 - (3 - i) * 0.55, x, B - 1.5, B - 0.3 + i * 0.17, -TB - 3, TB + 3, 'be', false); b.floor(TC - TW - 3.05, x, -TB - 3, TB + 3, (xx) => Math.min(B + 0.04, B - 0.42 + (xx - (TC - TW - 3.05)) * 0.3)); b.hard(TC - TW - 1.4, x, B - 2, B - 0.5, -TB - 3, TB + 3);
}
/* the stair turret in the corner of the north arm: walls with slits, a low door at its foot, flights to the walk */
function turret(b) {
  const x0 = TX[0] - 6, x1 = TX[0], z1 = -HW, z0 = z1 - 6.4, T = 0.6, Y = [B - 1.5, B + 4.5, B + 12, B + 20, EAVE + 3], slit = (c, y) => lancet(c, 0.55, y, y + 2.2, { kind: 'open', ring: 0.16 });
  for (let i = 0; i < 4; i++) { b.screen('z', z0, z0 + T, x0, x1, Y[i], Y[i + 1], i ? [slit(x0 + 3.6, Y[i] + 1.6)] : [lancet(x0 + 1.75, 1.15, B, B + 2.4, { kind: 'open' })], WALL); b.screen('x', x0, x0 + T, z0 + T, z1, Y[i], Y[i + 1], i ? [slit(z0 + 3.4, Y[i] + 3.4)] : [], WALL); }
  b.hard(x0 + T, x1, B - 2, B, z0 + T, z1); b.floor(x0 + T, x1, z0 + T, z1, B + 0.03); b.wall(C.pave).bx(x0, x1, B - 0.4, B + 0.03, z0, z1, 'b');
  b.stairs(x0 + T, x1, z0 + T, z1, 1.55, 0, 14, B + 0.03, EAVE);
  /* out at the top, onto the walk: the south side is the nave's own wall, whose parapet stops here */
  b.wall(C.pave).bx(x0 + T, x1, EAVE + 2.7, EAVE + 3, z0 + T, z1, ''); b.hard(x0, x1, EAVE + 2.75, EAVE + 3, z0, z1); b.ink(COPPER); const c = [(x0 + x1) / 2, (z0 + z1) / 2], a = [[x0 - 0.3, z0 - 0.3], [x1 + 0.3, z0 - 0.3], [x1 + 0.3, z1 + 0.3], [x0 - 0.3, z1 + 0.3]]; for (let i = 0; i < 4; i++) { const p = a[i], q = a[(i + 1) % 4]; b.qn([p[0], EAVE + 3, p[1]], [q[0], EAVE + 3, q[1]], [c[0], EAVE + 9, c[1]], null, [(p[0] + q[0]) / 2 - c[0], 3, (p[1] + q[1]) / 2 - c[1]]); } for (let i = 0; i < 3; i++) b.post(c[0], c[1], 2.8 - i, EAVE + 3 + i * 2, EAVE + 5 + i * 2);
}
export function* church(b) { body(b); yield; west(b); yield; for (const s of both) { tower(b, s); yield; } turret(b); }
