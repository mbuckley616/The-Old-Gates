/* global THREE */
// The better gear (Session 3591): the shapes of what lies above the first weapon of each kind, and what the better armour
// adds to a body. actors/rig.js asks this file for a held thing it does not know (`gearHeld`), and hands it a body half
// made to lay a worn piece's own detail on (`gearHood`, `gearHand`, `gearLeg`, `gearCoat`).
//
// A held thing lies as every one of rig.js's does: along -Z from the grip at its origin, its cutting side at -Y, `len` its
// reach (a kind's reach never changes with its stuff: a steel axe reaches as far as a woodcutter's). A shield's face is +X
// and it stands along Y. A bow's stave runs along Y and bends back toward the archer (+Z).
// Iron is grey and plain, its edges the only bright thing on it; steel is pale and clean, with a line of gilt at most; and
// where the hand goes there is always wood or leather.
import { greatArms } from './great-arms.js';
const IRON = 0x868b93, IRON_EDGE = 0xb4bac2, IRON_DARK = 0x484c53, STEEL = 0xdfe6ee, STEEL_EDGE = 0xf4f8fc, STEEL_DARK = 0x98a2ae;
const ASH = 0x8a6a42, ASH_OIL = 0x5e452c, WALNUT = 0x3e2a1a, HIDE = 0x2a1c12, OXHIDE = 0x5a2a1e, GILT = 0xb8923e, MARK = 0xf1e6b8;

/* what the shapes are made with: triangles gathered as they come, each turned to face away from a point inside the part */
class Shape {
  constructor(tone) { this.pos = []; this.col = []; this.tone = tone; }   /* `tone`: another metal's colours for a shape's own (Session 3950) */
  hue(hex) { return new THREE.Color(this.tone && this.tone[hex] !== undefined ? this.tone[hex] : hex); }
  tri(a, b, c, hex, from) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * nx + ny * ny + nz * nz < 1e-16) return;
    const out = nx * ((a[0] + b[0] + c[0]) / 3 - from[0]) + ny * ((a[1] + b[1] + c[1]) / 3 - from[1]) + nz * ((a[2] + b[2] + c[2]) / 3 - from[2]);
    this.pos.push(...a, ...(out < 0 ? c : b), ...(out < 0 ? b : c)); const q = this.hue(hex); for (let i = 0; i < 3; i++) this.col.push(q.r, q.g, q.b);
  }
  quad(a, b, c, d, hex, from) { this.tri(a, b, c, hex, from); this.tri(a, c, d, hex, from); }
  // one of three's own shapes, in one colour
  add(g, hex) { const q = this.hue(hex), s = g.index ? g.toNonIndexed() : g, p = s.attributes.position; for (let i = 0; i < p.count; i++) { this.pos.push(p.getX(i), p.getY(i), p.getZ(i)); this.col.push(q.r, q.g, q.b); } return this; }
  box(w, h, d, x, y, z, hex) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return this.add(g, hex); }
  // a bar along Z through [z, half its breadth, half its height] stations, `n`-sided and shut at both ends
  bar(rows, hex, n = 6, x = 0, y = 0) {
    const R = rows.map(([z, rx, ry]) => Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * Math.PI * 2; return [x + Math.cos(a) * rx, y + Math.sin(a) * (ry === undefined ? rx : ry), z]; }));
    const lo = rows[0][0], hi = rows[rows.length - 1][0], mid = [x, y, (lo + hi) / 2];
    for (let j = 1; j < R.length; j++) { const o = [x, y, (rows[j][0] + rows[j - 1][0]) / 2]; for (let i = 0; i < n; i++) { const k = (i + 1) % n; this.quad(R[j - 1][i], R[j - 1][k], R[j][k], R[j][i], hex, o); } }
    for (const [r, z] of [[R[0], lo], [R[R.length - 1], hi]]) for (let i = 0; i < n; i++) this.tri([x, y, z], r[i], r[(i + 1) % n], hex, mid);
    return this;
  }
  // a blade along -Z through [z, half its width, half its thickness] stations: two bevels to each edge and, down the
  // middle of each flat, a groove (`fuller`) as far as the station `to`
  blade(rows, hex, edge, groove, to = 0) {
    const sec = ([z, w, t], g) => [[0, w, z], [t, w * 0.36, z], [g ? t * 0.35 : t, 0, z], [t, -w * 0.36, z], [0, -w, z], [-t, -w * 0.36, z], [g ? -t * 0.35 : -t, 0, z], [-t, w * 0.36, z]];
    for (let j = 1; j < rows.length; j++) {
      const A = sec(rows[j - 1], j - 1 <= to), B = sec(rows[j], j <= to), o = [0, 0, (rows[j][0] + rows[j - 1][0]) / 2];
      for (let i = 0; i < 8; i++) { const k = (i + 1) % 8, mid = i === 1 || i === 2 || i === 5 || i === 6; this.quad(A[i], A[k], B[k], B[i], mid && j <= to ? groove : i === 0 || i === 3 || i === 4 || i === 7 ? edge : hex, o); }
    }
    const A = sec(rows[0], true), z = rows[0][0]; for (let i = 0; i < 8; i++) this.tri([0, 0, z], A[i], A[(i + 1) % 8], hex, [0, 0, z - 0.1]);
    return this;
  }
  // a plate in the YZ plane, `t` half thick at its heart and thin at its rim: outline as [y, z], `c` its heart, `k` how
  // much of it is the flat inside the ground edge
  plate(line, c, t, hex, edge, k = 0.72, thin = 0.003) {
    const n = line.length, o = [0, c[0], c[1]];
    for (const s of [1, -1]) for (let i = 0; i < n; i++) {
      const a = line[i], b = line[(i + 1) % n], q = (p) => [s * t, c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k], from = [0, (a[0] + b[0]) / 2 * 0.5 + c[0] * 0.5, (a[1] + b[1]) / 2 * 0.5 + c[1] * 0.5];
      this.tri([s * t, c[0], c[1]], q(a), q(b), hex, o); this.quad(q(a), q(b), [s * thin, b[0], b[1]], [s * thin, a[0], a[1]], edge, from);
    }
    for (let i = 0; i < n; i++) { const a = line[i], b = line[(i + 1) % n]; this.quad([thin, a[0], a[1]], [thin, b[0], b[1]], [-thin, b[0], b[1]], [-thin, a[0], a[1]], edge, o); }
    return this;
  }
  // a hoop: a ring of radius r, its hole along `axis`
  hoop(r, t, at, axis, hex, n = 12, k = 4) { const g = new THREE.TorusGeometry(r, t, k, n); if (axis === 'x') g.rotateY(Math.PI / 2); else if (axis === 'y') g.rotateX(Math.PI / 2); g.translate(...at); return this.add(g, hex); }
  ball(r, at, hex) { const g = new THREE.IcosahedronGeometry(r, 0); g.translate(...at); return this.add(g, hex); }
  // a shield's board, bowed toward +X: rows of [y, half its breadth] from the top down; `paint(i, j)` its face's colour
  board(rows, bow, thick, paint, back, nz = 6) {
    const P = (j, i, off) => { const [y, w] = rows[j], u = (i / nz) * 2 - 1; return [bow * (1 - u * u) + off, y, u * w]; };
    for (let j = 1; j < rows.length; j++) for (let i = 0; i < nz; i++) {
      this.quad(P(j - 1, i, thick), P(j - 1, i + 1, thick), P(j, i + 1, thick), P(j, i, thick), paint(i, j), [-9, rows[j][0], 0]);
      this.quad(P(j - 1, i, 0), P(j - 1, i + 1, 0), P(j, i + 1, 0), P(j, i, 0), back, [9, rows[j][0], 0]);
    }
    return this;
  }
  // a square bar bent through points, for a rim and for a stave: at each point [x, y, z, half its breadth]
  along(pts, hex, shut) {
    const n = pts.length, m = shut ? n : n - 1;
    for (let i = 0; i < m; i++) {
      const a = pts[i], b = pts[(i + 1) % n], d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); if (l < 1e-5) continue;
      const g = new THREE.CylinderGeometry(b[3], a[3], l * 1.04, 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
      this.add(g, typeof hex === 'function' ? hex(i) : hex);
    }
    return this;
  }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); return g; }
}

/* a leather grip from z0 to z1, bound in turns */
const grip = (M, z0, z1, r, hex, wire) => { M.bar([[z0, r * 0.92, r * 1.1], [(z0 + z1) / 2, r, r * 1.22], [z1, r * 0.92, r * 1.1]], hex, 6); if (wire) for (let z = z0 + 0.018; z < z1 - 0.01; z += 0.028) M.bar([[z, r * 1.04, r * 1.26], [z + 0.005, r * 1.04, r * 1.26]], wire, 6); };
/* the mark cut in a staff or a wand: a bar across and a bar down, on the wood at z, as the old staff's */
const mark = (M, z, r, l) => { M.box(r * 2.06, r * 0.45, l, 0, 0, z, MARK).box(r * 0.45, r * 2.06, l, 0, 0, z, MARK); };
const rim = (rows, bow, r, off) => { const L = rows.map(([y, w]) => [off, y, -w, r]), R = rows.map(([y, w]) => [off, y, w, r]).reverse(); return [...L, ...R]; };
const circle = (R, k, n = 12) => Array.from({ length: n + 1 }, (_, j) => { const a = (j / n) * Math.PI; return [Math.cos(a) * R * k, Math.max(0.004, Math.sin(a) * R)]; });
/* the stave of a bow: where it stands at height y, by its bend, and what is beyond the string's nock (`ear`) turned away again */
function stave(M, o) {
  const at = (y) => (y <= o.tip ? o.back * (y / o.tip) ** 2 : o.back - o.curl * ((y - o.tip) / (o.top - o.tip)) ** 1.4), N = 9;
  for (const sg of [1, -1]) {
    const pts = []; for (let i = 0; i <= N; i++) { const y = o.top * i / N; pts.push([y * sg, at(y), 1 - 0.52 * i / N]); }
    for (const [dz, r, hex] of [[-0.007, 0.0155, o.outer], [0.006, 0.0145, o.belly]]) M.along(pts.map(([y, z, k]) => [0, y, z + dz * k, r * k * o.stout]), hex);
    M.along([[0, (o.top - 0.055) * sg, at(o.top - 0.055), 0.0125], [0, (o.top + 0.012) * sg, at(o.top) - 0.004, 0.0075]], o.nock);
    if (o.bands) for (const y of o.bands) M.box(0.036, 0.03, 0.038, 0, y * sg, at(y), o.band);
  }
}

/* the crypt blade (Session 3627): eaten along both edges and pitted down its flats. Each station is [z, half its width above
   and below the middle, half its thickness], and the stuff between two stations has a colour of its own */
function rusted(M) {
  hacked(M, [[-0.095, 0.026, 0.026, 0.0068], [-0.17, 0.0265, 0.0245, 0.0068], [-0.215, 0.024, 0.026, 0.0066], [-0.235, 0.0165, 0.0255, 0.0066], [-0.255, 0.0245, 0.0265, 0.0066], [-0.35, 0.0255, 0.0225, 0.0062], [-0.42, 0.022, 0.0245, 0.0062], [-0.455, 0.0235, 0.0145, 0.006], [-0.485, 0.024, 0.0235, 0.006], [-0.57, 0.0205, 0.0235, 0.0058], [-0.6, 0.0125, 0.0225, 0.0056], [-0.63, 0.021, 0.0215, 0.0056], [-0.71, 0.0215, 0.0175, 0.0054], [-0.755, 0.018, 0.0195, 0.0052], [-0.81, 0.0145, 0.0125, 0.0046], [-0.88, 0.002, 0.0035, 0.0015]],
    [0x6a5c50, 0x6d4f3b, 0x625850, 0x74503a, 0x6a5c50, 0x5e5249, 0x704c38], [0x857b70, 0x786756, 0x8b8176, 0x6f5c4c]);
}
/* a blade hand-ground through such stations, `flat` and `rim` the colours its sides and its edges are mottled in */
function hacked(M, R, flat, rim) {
  const sec = ([z, u, d, t]) => [[0, u, z], [t, u * 0.4, z], [t * 0.55, 0, z], [t, -d * 0.4, z], [0, -d, z], [-t, -d * 0.4, z], [-t * 0.55, 0, z], [-t, u * 0.4, z]];
  for (let j = 1; j < R.length; j++) { const A = sec(R[j - 1]), B = sec(R[j]), o = [0, 0, (R[j][0] + R[j - 1][0]) / 2]; for (let i = 0; i < 8; i++) { const k = (i + 1) % 8, edge = i === 0 || i === 3 || i === 4 || i === 7; M.quad(A[i], A[k], B[k], B[i], edge ? rim[(j * 3 + i) % rim.length] : flat[(j * 5 + i * 3) % flat.length], o); } }
}

/* the Crown's sword (Session 3642): one pattern from one armoury, a steel cross with gilt ends, a gilt wheel and a crimson grip.
   `long` is an officer's. `taken`: one that has been years with outlaws, dulled, chipped, a rag where the leather was */
function crownBlade(M, long, taken) {
  const c = taken ? [0x7d7f80, 0x9a9c9c, 0x5c5a58, 0x4c4a48, 0x7a6434, 0x6a5a48] : [0xb4bac2, 0xdde2e8, 0x7f868f, STEEL_DARK, 0xb8923c, 0x7a1a16], L = long ? 1.12 : 0.88;
  if (taken) hacked(M, [[-0.095, 0.029, 0.029, 0.0075], [-0.3, 0.028, 0.028, 0.0072], [-0.36, 0.028, 0.019, 0.007], [-0.4, 0.027, 0.027, 0.007], [-0.58, 0.02, 0.026, 0.0066], [-0.62, 0.026, 0.026, 0.0064], [-0.76, 0.0235, 0.0235, 0.0056], [-0.88, 0.0015, 0.0015, 0.001]], [c[0], 0x747474, 0x6e6458], [c[1], 0x8c8c88, 0x909292]);
  else M.blade(long ? [[-0.1, 0.03, 0.008], [-0.5, 0.0275, 0.0076], [-0.94, 0.0225, 0.006], [-1.12, 0.0015, 0.001]] : [[-0.095, 0.0295, 0.0078], [-0.5, 0.027, 0.0074], [-0.75, 0.0235, 0.006], [-0.88, 0.0015, 0.001]], c[0], c[1], c[2], 1);
  const w = long ? 0.128 : 0.108; M.along([[0, -w, -0.104, 0.0115], [0, -0.03, -0.09, 0.015], [0, 0.03, -0.09, 0.015], [0, taken ? w * 0.6 : w, taken ? -0.096 : -0.104, 0.0115]], c[3]); M.ball(0.0155, [0, -w, -0.105], c[4]); if (!taken) M.ball(0.0155, [0, w, -0.105], c[4]);
  const e = long ? 0.095 : 0.052; grip(M, -0.072, e, 0.0152, c[5], taken ? 0 : c[4]); { const g = new THREE.CylinderGeometry(0.027, 0.027, 0.025, 8); g.rotateZ(Math.PI / 2); g.translate(0, 0, e + 0.025); M.add(g, c[4]); }
  if (taken) M.along([[0.012, -0.01, 0.03, 0.009], [0.02, -0.055, 0.045, 0.008], [0.014, -0.115, 0.04, 0.004]], 0x7a2a22);
  return { len: L };
}
/* an outlaw's round shield: three boards that do not meet, held by what iron there was. `patch`: one has been mended */
function rogueBoard(M, paint, iron, patch) {
  const R = 0.34, H = 1.12, at = (z, y, x) => [x + 0.03 * (1 - (z / R) ** 2), y, z], top = (z) => R * H * Math.sqrt(Math.max(0, 1 - (z / R) ** 2));
  [[-0.335, -0.12, 0.985, 0.94], [-0.113, 0.1, 1, 1], [0.108, 0.335, 0.93, 0.99]].forEach(([a, b, up, dn], i) => {
    const n = 3, hex = paint[i]; for (let j = 0; j < n; j++) { const z0 = a + (b - a) * j / n, z1 = a + (b - a) * (j + 1) / n, P = (x) => [at(z0, top(z0) * up, x), at(z1, top(z1) * up, x), at(z1, -top(z1) * dn, x), at(z0, -top(z0) * dn, x)]; M.quad(...P(0.022), hex, [-9, 0, 0]); M.quad(...P(-0.004), 0x3e2e1e, [9, 0, 0]); }
    for (const z of [a, b]) { const t = top(z), u = at(z, t * up, 0.022), d = at(z, -t * dn, 0.022), v = at(z, -t * dn, -0.004), q = at(z, t * up, -0.004); M.quad(u, d, v, q, 0x4a3826, [0, 0, z === a ? 9 : -9]); }
  });
  for (const y of [0.17, -0.19]) M.along([[0.03, y + 0.02, -0.27, 0.0135], [0.056, y, 0, 0.0135], [0.03, y - 0.015, 0.27, 0.0135]], iron);
  { const g = new THREE.SphereGeometry(0.075, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2); g.rotateZ(-Math.PI / 2); g.scale(0.7, 1, 1); g.translate(0.044, 0, 0); M.add(g, iron); }
  if (patch) { M.box(0.012, 0.13, 0.12, 0.052, 0.04, 0.17, 0x6a5038); for (const [y, z] of [[0.09, 0.12], [0.09, 0.22], [-0.01, 0.12], [-0.01, 0.22]]) M.box(0.012, 0.016, 0.016, 0.06, y, z, iron); }
  M.box(0.02, 0.13, 0.03, -0.014, 0, 0, HIDE); return { len: 0 };
}

export const HELD = {   /* (exported for what is hung in it later: actors/treasure-shapes.js; Session 3859) */
  // ---- everyone else's (Session 3642; who holds which is actors/arms.js). Each is as long as what it stands in for, and its
  // cutting edge is where the light before a blow is drawn (`EDGES`, actors/foes.js)
  crownsword(M) { return crownBlade(M); },
  crownlong(M) { return crownBlade(M, true); },
  takensword(M) { return crownBlade(M, false, true); },
  /* an outlaw's: chipped, half its cross gone, cord for a grip */
  roguesword(M) {
    hacked(M, [[-0.095, 0.027, 0.027, 0.0075], [-0.24, 0.027, 0.026, 0.0072], [-0.28, 0.027, 0.0155, 0.007], [-0.32, 0.026, 0.0255, 0.007], [-0.5, 0.0245, 0.025, 0.0066], [-0.54, 0.014, 0.0245, 0.0064], [-0.57, 0.024, 0.024, 0.0062], [-0.74, 0.021, 0.0205, 0.0054], [-0.88, 0.0015, 0.0015, 0.001]], [0x6c6e70, 0x5e5c5a, 0x6e6860], [0x8e9294, 0x7c7e7e, 0x969a9c]);
    M.along([[0, -0.1, -0.082, 0.0125], [0, 0, -0.088, 0.0155], [0, 0.045, -0.09, 0.012]], 0x3e3c3a); for (let i = 0; i < 5; i++) M.bar([[-0.072 + i * 0.026, 0.0145 + i % 2 * 0.002], [-0.046 + i * 0.026, 0.0145 + i % 2 * 0.002]], i % 2 ? 0x7a6a4c : 0x66583e, 6); M.box(0.036, 0.034, 0.03, 0, 0, 0.074, 0x3e3c3a); return { len: 0.88 };
  },
  /* a butcher's: straight along its back, deep in the belly, its point cut off slantwise */
  roguefalchion(M) {
    hacked(M, [[-0.09, 0.022, 0.02, 0.0078], [-0.35, 0.0225, 0.024, 0.0076], [-0.56, 0.023, 0.034, 0.0072], [-0.7, 0.023, 0.046, 0.0066], [-0.78, 0.018, 0.043, 0.0058], [-0.84, -0.004, 0.033, 0.004], [-0.88, -0.016, 0.018, 0.001]], [0x64666a, 0x5a5a5c, 0x6a6660], [0x4e4e50, 0x9ca0a2, 0x92969a]);
    M.along([[0, -0.075, -0.115, 0.0105], [0, -0.03, -0.086, 0.0135], [0, 0.04, -0.084, 0.0135], [0, 0.075, -0.06, 0.0105]], 0x46423c); grip(M, -0.072, 0.055, 0.0165, 0x4a3622); M.along([[0, 0, 0.055, 0.0165], [0, -0.022, 0.082, 0.0145]], 0x46423c); return { len: 0.88 };
  },
  /* a long knife grown up: one edge, no cross but a nail, two slabs of wood riveted on for a hilt */
  rogueknife(M) {
    hacked(M, [[-0.07, 0.019, 0.019, 0.007], [-0.4, 0.019, 0.0225, 0.0068], [-0.52, 0.019, 0.0215, 0.0066], [-0.555, 0.019, 0.013, 0.0064], [-0.59, 0.0185, 0.021, 0.0062], [-0.74, 0.016, 0.019, 0.0054], [-0.88, 0.011, -0.008, 0.001]], [0x74726c, 0x66625c, 0x6c625a], [0x5a5650, 0x9a9c98, 0x8a8c88]);
    for (const x of [1, -1]) M.box(0.012, 0.036, 0.15, x * 0.0105, 0, 0.005, 0x5c4228); M.box(0.014, 0.036, 0.15, 0, 0, 0.005, 0x4a4844); for (const z of [-0.045, 0.01, 0.062]) M.box(0.037, 0.009, 0.009, 0, 0, z, 0x8a8c8a); M.box(0.034, 0.05, 0.016, 0, -0.004, -0.076, 0x4a4844); M.box(0.055, 0.011, 0.011, 0.026, 0, -0.08, 0x4a4844); return { len: 0.88 };
  },
  /* a bearded hatchet, a bite out of its edge, its head wedged on and lashed */
  rogueaxe(M) {
    M.along([[0, 0.004, 0.09, 0.018], [0, -0.003, -0.1, 0.0165], [0, 0.006, -0.42, 0.016], [0, 0, -0.79, 0.0155]], 0x4a3826);
    M.plate([[0.02, -0.63], [0.02, -0.735], [-0.1, -0.745], [-0.215, -0.79], [-0.236, -0.715], [-0.212, -0.69], [-0.232, -0.66], [-0.218, -0.565], [-0.12, -0.615]], [-0.1, -0.685], 0.013, 0x5e5c5a, 0x94989a, 0.76);
    M.box(0.042, 0.055, 0.1, 0, 0.006, -0.685, 0x4c4a48); for (const [z, y] of [[-0.6, 0.02], [-0.575, -0.014], [-0.62, -0.01]]) M.box(0.041, 0.043, 0.014, 0, 0, z, y > 0 ? 0x8a7650 : 0x74623f); for (let i = 0; i < 4; i++) M.box(0.039, 0.04, 0.026, 0, 0, -0.05 + i * 0.03, i % 2 ? 0x3a2c1e : 0x483626); return { len: 0.8 };
  },
  /* a wood axe put to other work: a thick wedge, a square poll behind it, and a spike let into the haft's end */
  roguewedge(M) {
    M.bar([[0.095, 0.021, 0.026], [0.06, 0.016, 0.02], [-0.5, 0.0155, 0.02], [-0.735, 0.0155, 0.02]], 0x6a5034, 6); M.bar([[-0.73, 0.014], [-0.8, 0.0015]], 0x5c5a58, 4);
    M.plate([[0.0, -0.625], [0.0, -0.735], [-0.12, -0.75], [-0.23, -0.785], [-0.242, -0.68], [-0.23, -0.585], [-0.12, -0.61]], [-0.1, -0.68], 0.017, 0x54524f, 0x8a8e90, 0.8);
    M.box(0.046, 0.12, 0.092, 0, 0.022, -0.68, 0x464442); M.box(0.05, 0.02, 0.098, 0, 0.082, -0.68, 0x6e6e6c); M.box(0.037, 0.046, 0.03, 0, 0, -0.54, 0x7a2a22); M.along([[0.018, -0.01, -0.53, 0.007], [0.026, -0.06, -0.52, 0.006], [0.018, -0.12, -0.525, 0.003]], 0x7a2a22); return { len: 0.8 };
  },
  /* a hunter's stave gone black with smoke, hide strips round its limbs, crow's feathers at one end */
  roguebow(M) {
    stave(M, { tip: 0.64, back: 0.17, top: 0.67, curl: 0, outer: 0x3e3024, belly: 0x2a2018, nock: 0x8a7e64, stout: 1.05, bands: [0.2, 0.42], band: 0x6a5236 }); M.box(0.035, 0.13, 0.043, 0, 0, 0, 0x54402a);
    for (const [y, l] of [[0.53, 0.13], [0.5, 0.1], [0.56, 0.11]]) M.along([[0.01, y, 0.115, 0.004], [0.024, y - l * 0.6, 0.12, 0.009], [0.028, y - l, 0.128, 0.0015]], 0x17171c); return { len: 0, bow: true, tip: 0.64, back: 0.17 };
  },
  rogueshield(M) { return rogueBoard(M, [0x5a4630, 0x4c3a28, 0x64503a], 0x4a4846); },
  roguemend(M) { return rogueBoard(M, [0x4a3e34, 0x5e2c22, 0x42382e], 0x54504a, true); },
  /* the Outlaw Chief's: a haft like a fence post, one long bearded bit, a hooked spike, and a ring for each he has taken off a hand */
  chiefaxe(M) {
    M.bar([[0.24, 0.018, 0.021], [-0.52, 0.0175, 0.02], [-1.2, 0.0175, 0.02]], 0x3e2c1c, 6); M.bar([[0.3, 0.012], [0.28, 0.03], [0.24, 0.026]], 0x4a4846, 6); grip(M, -0.08, 0.2, 0.0195, 0x54402a); grip(M, -0.44, -0.24, 0.0195, 0x54402a);
    M.plate([[0.0, -1.0], [0.0, -1.2], [-0.12, -1.215], [-0.3, -1.29], [-0.36, -1.19], [-0.372, -1.06], [-0.43, -0.93], [-0.29, -0.965], [-0.13, -1.035]], [-0.17, -1.11], 0.018, 0x5c5e62, 0xa6abb0, 0.8);
    M.plate([[0.02, -1.05], [0.02, -1.15], [0.1, -1.12], [0.165, -1.03], [0.09, -1.06]], [0.05, -1.095], 0.014, 0x5c5e62, 0x9a9ea2, 0.6); M.box(0.05, 0.082, 0.19, 0, 0, -1.1, 0x3c3c3e); for (const z of [-1.03, -1.17]) M.box(0.056, 0.088, 0.02, 0, 0, z, 0x6a6a6a); M.bar([[-1.19, 0.018], [-1.3, 0.0015]], 0x8a8e92, 4);
    [[-0.6, 0xc09a3c], [-0.66, 0xb8bcc2], [-0.72, 0xc09a3c], [-0.78, 0x9a6a3a], [-0.84, 0xc09a3c]].forEach(([z, h]) => M.bar([[z + 0.01, 0.026, 0.028], [z - 0.01, 0.026, 0.028]], h, 7)); return { len: 1.3, great: true };
  },
  /* the Duelist's: a narrow blade hollowed half its length, a cross that sweeps both ways with a ring at each side, blackened and gilt */
  duelblade(M) {
    M.blade([[-0.1, 0.018, 0.0085], [-0.17, 0.018, 0.0085], [-0.185, 0.0265, 0.0082], [-0.62, 0.0225, 0.0074], [-1.0, 0.0155, 0.005], [-1.12, 0.001, 0.001]], 0xbcc4ce, 0xeef2f6, 0x6e7884, 3);
    const K = 0x26282e, A = 0xc09a48; M.along([[0, 0, -0.092, 0.016], [0, -0.07, -0.1, 0.012], [0, -0.13, -0.135, 0.0095]], K); M.along([[0, 0, -0.092, 0.016], [0, 0.07, -0.084, 0.012], [0, 0.13, -0.05, 0.0095]], K); M.ball(0.0135, [0, -0.135, -0.139], A).ball(0.0135, [0, 0.135, -0.046], A);
    for (const x of [1, -1]) M.hoop(0.034, 0.0055, [x * 0.034, 0, -0.112], 'y', K, 10); M.box(0.03, 0.036, 0.02, 0, 0, -0.094, A); grip(M, -0.076, 0.1, 0.0142, 0x1c1a1e, A); M.bar([[0.1, 0.013], [0.118, 0.024], [0.142, 0.027], [0.165, 0.012]], K, 6); M.ball(0.0095, [0, 0, 0.168], A); return { len: 1.12 };
  },
  // ---- the first step, each a shape of its own (Michael's first upgrades were one sword in three colours: Session 3627).
  // The lengths are what rig.js's `rusty`, `sword`, `longsword`, `wornbow` and `bow` have, which others still hold
  /* a plain bar for a guard, bent, and the leather gone from half the grip */
  rustsword(M) {
    rusted(M); M.along([[0, -0.088, -0.081, 0.0125], [0, 0, -0.088, 0.015], [0, 0.082, -0.099, 0.0125]], 0x5a4030); M.bar([[0.07, 0.0095], [-0.08, 0.011]], 0x4d4238, 6); grip(M, -0.075, 0.005, 0.0145, 0x34281e); M.bar([[0.03, 0.0135], [0.042, 0.0135]], 0x34281e, 6);
    M.box(0.032, 0.036, 0.03, 0, 0, 0.075, 0x5a4030); return { len: 0.88 };
  },
  /* a soldier's: broad, its edges nearly even to the point, a fuller most of its length, a straight iron cross and a wheel */
  ironsword(M) {
    M.blade([[-0.095, 0.031, 0.0078], [-0.3, 0.0305, 0.0076], [-0.6, 0.0295, 0.007], [-0.74, 0.0275, 0.0062], [-0.82, 0.018, 0.005], [-0.88, 0.0015, 0.001]], 0xaeb4bc, 0xd3d9e0, 0x777d86, 2);
    M.along([[0, -0.115, -0.088, 0.0145], [0, 0, -0.088, 0.016], [0, 0.115, -0.088, 0.0145]], IRON_DARK); M.box(0.036, 0.044, 0.034, 0, 0, -0.088, IRON_DARK); grip(M, -0.07, 0.05, 0.0155, HIDE);
    { const g = new THREE.CylinderGeometry(0.029, 0.029, 0.026, 10); g.rotateZ(Math.PI / 2); g.translate(0, 0, 0.076); M.add(g, IRON_DARK); } M.ball(0.012, [0.014, 0, 0.076], IRON_EDGE).ball(0.012, [-0.014, 0, 0.076], IRON_EDGE); return { len: 0.88 };
  },
  /* longer and finer: drawn to a long point, its fuller the first third, a cross that sweeps to the blade, a pommel like a pear */
  steelsword(M) {
    M.blade([[-0.1, 0.0285, 0.008], [-0.22, 0.027, 0.008], [-0.46, 0.0245, 0.0074], [-0.8, 0.0195, 0.006], [-1.0, 0.0135, 0.0045], [-1.12, 0.001, 0.001]], STEEL, STEEL_EDGE, STEEL_DARK, 2);
    for (const y of [1, -1]) { M.along([[0, 0, -0.092, 0.0165], [0, y * 0.065, -0.094, 0.013], [0, y * 0.118, -0.115, 0.0105], [0, y * 0.142, -0.148, 0.009]], STEEL_DARK); M.ball(0.0145, [0, y * 0.144, -0.153], GILT); }
    M.plate([[0.022, -0.1], [0, -0.15], [-0.022, -0.1], [-0.02, -0.078], [0.02, -0.078]], [0, -0.1], 0.0135, STEEL_DARK, GILT, 0.7, 0.009); grip(M, -0.075, 0.075, 0.0145, OXHIDE, GILT);
    M.bar([[0.076, 0.0135], [0.094, 0.0245], [0.116, 0.0275], [0.134, 0.0195], [0.142, 0.009]], STEEL_DARK, 8); M.ball(0.0095, [0, 0, 0.145], GILT); return { len: 1.12 };
  },
  /* ash gone grey: a limb bound up where it has begun to split, a splinter standing from the other, and rag for a grip */
  oldbow(M) {
    stave(M, { tip: 0.64, back: 0.17, top: 0.66, curl: 0, outer: 0x7d7666, belly: 0x5c5648, nock: 0x5c5648, stout: 0.92 }); const at = (y) => 0.17 * (y / 0.64) ** 2;
    for (let i = 0; i < 6; i++) M.box(0.031 - i % 2 * 0.004, 0.011, 0.034 - i % 2 * 0.004, 0, 0.27 + i * 0.0125, at(0.27 + i * 0.0125), 0xa58f64); M.along([[0.012, 0.27, at(0.27), 0.0035], [0.024, 0.225, at(0.24) + 0.012, 0.003], [0.02, 0.185, at(0.24) + 0.008, 0.002]], 0xa58f64);
    M.along([[0.008, -0.3, at(0.3) - 0.012, 0.0055], [0.014, -0.36, at(0.36) - 0.028, 0.0045], [0.016, -0.41, at(0.41) - 0.05, 0.0015]], 0x9a927e);
    for (let i = 0; i < 5; i++) M.box(0.034 + i % 2 * 0.005, 0.024, 0.038 + i % 2 * 0.005, 0, (i - 2) * 0.023, 0, i % 2 ? 0x6a5c4a : 0x5a4e40); M.along([[0.016, -0.05, 0.01, 0.007], [0.026, -0.09, 0.03, 0.006], [0.02, -0.14, 0.034, 0.004]], 0x6a5c4a); return { len: 0, bow: true, tip: 0.64, back: 0.17 };
  },
  /* waxed ash, warm and even, dark horn at its tips and two bindings of red thread */
  huntbow(M) {
    stave(M, { tip: 0.64, back: 0.17, top: 0.675, curl: 0, outer: 0xa87a42, belly: 0x7a5228, nock: 0x2e2620, stout: 1.06, bands: [0.13, 0.5], band: 0x7a2a22 });
    M.box(0.035, 0.12, 0.042, 0, 0, 0, HIDE); for (const y of [1, -1]) M.box(0.039, 0.012, 0.046, 0, y * 0.064, 0.001, 0x9a7a4a); M.box(0.02, 0.012, 0.03, 0.022, 0.03, 0, 0x9a7a4a); return { len: 0, bow: true, tip: 0.64, back: 0.17 };
  },
  // ---- the second step: iron
  /* a bearded axe: the woodcutter's wedge drawn down into a long edge, a hammer's square poll behind it */
  ironaxe(M) {
    M.bar([[0.09, 0.019, 0.024], [0.0, 0.015, 0.019], [-0.5, 0.0145, 0.018], [-0.76, 0.015, 0.019]], ASH, 6); grip(M, -0.05, 0.075, 0.0175, HIDE);
    M.plate([[0.025, -0.635], [0.025, -0.735], [-0.09, -0.755], [-0.215, -0.79], [-0.245, -0.7], [-0.245, -0.6], [-0.222, -0.515], [-0.15, -0.6], [-0.08, -0.64]], [-0.12, -0.685], 0.013, IRON, IRON_EDGE, 0.74);
    M.box(0.042, 0.062, 0.104, 0, 0.002, -0.685, IRON_DARK).box(0.036, 0.045, 0.07, 0, 0.05, -0.685, IRON_DARK).box(0.036, 0.012, 0.15, 0, -0.018, -0.57, IRON_DARK);
    return { len: 0.8 };
  },
  /* yew, longer than the hunting bow and of two colours, as yew is: pale on its back and red in its belly, horn at its tips */
  yewbow(M) { stave(M, { tip: 0.7, back: 0.185, top: 0.73, curl: 0.0, outer: 0xc9a468, belly: 0x7c3a1e, nock: 0xd8cdb0, stout: 1.12 }); M.box(0.037, 0.14, 0.044, 0, 0, 0, OXHIDE).box(0.04, 0.012, 0.047, 0, 0.074, 0.001, 0xd8cdb0).box(0.04, 0.012, 0.047, 0, -0.074, 0.001, 0xd8cdb0); return { len: 0, bow: true, tip: 0.7, back: 0.185 }; },
  /* the old staff's pole in sound wood, an iron spike at its foot, and its head inside a cage of four iron bars drawn to a point */
  ironstaff(M) {
    M.bar([[0.93, 0.0155], [0.3, 0.0175], [-0.55, 0.0175], [-0.62, 0.029], [-0.76, 0.029], [-0.8, 0.02]], ASH_OIL, 6); M.bar([[1.03, 0.003], [0.93, 0.021], [0.83, 0.021]], IRON, 6); grip(M, -0.09, 0.09, 0.019, HIDE);
    M.bar([[-0.545, 0.026], [-0.595, 0.03]], IRON_DARK, 8); M.bar([[-0.775, 0.031], [-0.795, 0.031]], IRON_DARK, 8); mark(M, -0.69, 0.0295, 0.085);
    for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) M.along([[x * 0.02, y * 0.02, -0.56, 0.011], [x * 0.047, y * 0.047, -0.65, 0.0115], [x * 0.046, y * 0.046, -0.755, 0.011], [x * 0.008, y * 0.008, -0.845, 0.009]], IRON);
    M.bar([[-0.83, 0.017], [-0.855, 0.019], [-0.925, 0.002]], IRON_EDGE, 4);
    return { len: 0.75, staff: true };
  },
  /* and the wand cut from the same: a bound grip, iron at both ends, two bars closing over the tip */
  ironwand(M) {
    M.bar([[0.05, 0.012], [-0.1, 0.0115], [-0.27, 0.0095], [-0.34, 0.0125], [-0.36, 0.009]], ASH_OIL, 6); grip(M, -0.06, 0.055, 0.0135, HIDE); M.bar([[0.088, 0.006], [0.074, 0.016], [0.054, 0.0145]], IRON, 6);
    M.bar([[-0.235, 0.0135], [-0.26, 0.0145]], IRON_DARK, 6); mark(M, -0.305, 0.0125, 0.05); for (const y of [1, -1]) M.along([[0, y * 0.012, -0.24, 0.0065], [0, y * 0.029, -0.295, 0.007], [0, y * 0.027, -0.345, 0.0065], [0, y * 0.005, -0.395, 0.005]], IRON); M.bar([[-0.385, 0.009], [-0.398, 0.0105], [-0.435, 0.0015]], IRON_EDGE, 4);
    return { len: 0.37, wand: true };
  },
  /* round, a hand broader than the limewood: boards under a broad iron rim, and iron bars across them to the boss */
  ironshield(M) {
    const R = 0.37, rows = circle(R, 1.08, 10), P = 7, face = (y, z, off) => [0.045 * Math.max(0, 1 - (y / (R * 1.08)) ** 2 - (z / R) ** 2) + off, y, z];
    /* upright boards, each cut to the round and bowed with the rest */
    for (let i = 0; i < P; i++) {
      const z0 = (i / P * 2 - 1) * R, z1 = ((i + 1) / P * 2 - 1) * R, h = (z, t) => t * R * 1.08 * Math.sqrt(Math.max(0, 1 - (z / R) ** 2)), hex = [0x43543f, 0x4e6249, 0x3f4f3c][i % 3];
      for (let j = 0; j < 6; j++) { const a = j / 3 - 1, b = (j + 1) / 3 - 1; M.quad(face(h(z0, a), z0, 0.02), face(h(z1, a), z1, 0.02), face(h(z1, b), z1, 0.02), face(h(z0, b), z0, 0.02), hex, [-9, 0, 0]); M.quad(face(h(z0, a), z0, 0), face(h(z1, a), z1, 0), face(h(z1, b), z1, 0), face(h(z0, b), z0, 0), 0x5a4128, [9, 0, 0]); }
    }
    M.along(rim(rows, 0, 0.026, 0.012), IRON, true);
    for (const a of [0, 1, 2, 3]) { const an = a * Math.PI / 2 + Math.PI / 4, c = Math.cos(an), s = Math.sin(an); M.along([[0.072, c * 0.06, s * 0.06, 0.018], [0.062, c * R * 0.55, s * R * 0.52, 0.016], [0.034, c * R * 1.02, s * R * 0.97, 0.018]], IRON); M.ball(0.018, [0.074, c * R * 0.55, s * R * 0.52], IRON_EDGE); }
    { const g = new THREE.SphereGeometry(0.085, 10, 6); g.scale(0.8, 1, 1); g.translate(0.055, 0, 0); M.add(g, IRON_EDGE); }
    M.box(0.022, 0.13, 0.03, -0.018, 0, 0, HIDE); return { len: 0 };
  },
  // ---- the third step: steel, and the Crown's
  /* leaf-shaped: narrow over the guard, broad past its middle and long in the point, with a ring for a pommel */
  steeldagger(M) {
    M.blade([[-0.085, 0.024, 0.0065], [-0.15, 0.0195, 0.0065], [-0.27, 0.034, 0.006], [-0.35, 0.028, 0.005], [-0.46, 0.0015, 0.001]], STEEL, STEEL_EDGE, STEEL_DARK, 2);
    M.plate([[0.07, -0.105], [0.06, -0.075], [-0.06, -0.075], [-0.07, -0.105], [-0.045, -0.09], [0.045, -0.09]], [0, -0.082], 0.013, GILT, GILT, 0.8, 0.007); grip(M, -0.075, 0.05, 0.0135, OXHIDE, GILT); M.hoop(0.023, 0.007, [0, 0, 0.076], 'x', STEEL_DARK, 8);
    return { len: 0.46 };
  },
  /* a broad crescent, its horns past the haft at both ends, and a spike behind it */
  steelaxe(M) {
    M.bar([[0.09, 0.02, 0.025], [0.0, 0.0155, 0.02], [-0.5, 0.0145, 0.0185], [-0.8, 0.0145, 0.0185]], WALNUT, 6); grip(M, -0.07, 0.08, 0.018, OXHIDE, GILT); M.bar([[0.115, 0.012], [0.1, 0.024], [0.08, 0.021]], STEEL_DARK, 6);
    M.plate([[-0.03, -0.645], [-0.03, -0.725], [-0.11, -0.765], [-0.165, -0.86], [-0.225, -0.79], [-0.25, -0.685], [-0.225, -0.58], [-0.165, -0.51], [-0.11, -0.605]], [-0.135, -0.685], 0.013, STEEL, STEEL_EDGE, 0.7);
    M.plate([[0.02, -0.655], [0.02, -0.715], [0.15, -0.7]], [0.055, -0.688], 0.012, STEEL, STEEL_EDGE, 0.6); M.box(0.04, 0.062, 0.096, 0, 0, -0.685, STEEL_DARK).box(0.043, 0.066, 0.012, 0, 0, -0.63, GILT).box(0.043, 0.066, 0.012, 0, 0, -0.74, GILT);
    for (const x of [1, -1]) M.box(0.006, 0.018, 0.2, x * 0.0165, 0, -0.53, STEEL_DARK); M.bar([[-0.74, 0.02], [-0.8, 0.017], [-0.85, 0.002]], STEEL, 4); return { len: 0.8 };
  },
  /* a ship's axe that was made to be used once (Session 3851): a long straight blade with a hook of it turned back under, black with weed-tar but for the edge, which somebody has kept; the haft served from end to end in tarred line, and an eye in its foot with a lanyard through it */
  castoff(M) {
    M.bar([[0.12, 0.017, 0.024], [0.0, 0.0155, 0.02], [-0.5, 0.0145, 0.0185], [-0.79, 0.0155, 0.02]], 0x3b2c1f, 6); for (let i = 0; i < 9; i++) M.bar([[0.075 - i * 0.021, 0.019, 0.0235], [0.062 - i * 0.021, 0.019, 0.0235]], i % 2 ? 0x1f1a15 : 0x2b241c, 6);
    M.plate([[0.028, -0.62], [0.028, -0.75], [-0.075, -0.765], [-0.15, -0.815], [-0.262, -0.83], [-0.272, -0.7], [-0.262, -0.53], [-0.215, -0.47], [-0.2, -0.545], [-0.14, -0.6], [-0.07, -0.63]], [-0.13, -0.69], 0.0135, 0x24282b, 0xdfe6ea, 0.8);
    M.plate([[0.02, -0.65], [0.02, -0.72], [0.1, -0.735], [0.155, -0.68], [0.14, -0.61], [0.115, -0.66], [0.07, -0.665]], [0.06, -0.69], 0.011, 0x24282b, 0x8d979c, 0.6);
    M.box(0.042, 0.062, 0.12, 0, 0, -0.685, 0x1c1f22).box(0.046, 0.066, 0.012, 0, 0, -0.62, 0x9a7a3c).box(0.046, 0.066, 0.012, 0, 0, -0.75, 0x9a7a3c); M.hoop(0.02, 0.006, [0, 0, 0.135], 'x', 0x9a7a3c, 8); M.along([[0, -0.01, 0.15, 0.006], [0.012, -0.06, 0.18, 0.006], [0.004, -0.13, 0.17, 0.005]], 0x8a7750);
    return { len: 0.83 };
  },
  /* a belaying pin, as long as an arm: what a ship has to hand that is not a blade (world/fogcrew.js) */
  belaypin(M) { M.bar([[0.09, 0.014], [0.05, 0.021], [-0.1, 0.019], [-0.16, 0.017], [-0.18, 0.031], [-0.22, 0.031], [-0.45, 0.029], [-0.6, 0.024], [-0.63, 0.01]], 0x5a4229, 8); return { len: 0.64 }; },
  /* seven steel flanges, each drawn to a point, on a steel haft */
  steelmace(M) {
    M.bar([[0.08, 0.013], [-0.4, 0.0135], [-0.56, 0.018]], STEEL_DARK, 8); grip(M, -0.08, 0.07, 0.0165, OXHIDE, GILT); M.bar([[0.115, 0.012], [0.098, 0.027], [0.075, 0.02]], STEEL, 8); M.bar([[-0.09, 0.024], [-0.105, 0.024]], GILT, 8);
    M.bar([[-0.545, 0.022], [-0.565, 0.03], [-0.585, 0.022]], GILT, 8); M.bar([[-0.57, 0.024], [-0.74, 0.024], [-0.765, 0.016], [-0.81, 0.002]], STEEL_DARK, 8);
    const F = new Shape(M.tone); F.plate([[0.01, -0.575], [0.01, -0.745], [0.06, -0.725], [0.106, -0.655], [0.05, -0.6]], [0.045, -0.663], 0.0075, STEEL, STEEL_EDGE, 0.7);
    for (let i = 0; i < 7; i++) { const g = F.geometry(); g.rotateZ(Math.PI + i * Math.PI * 2 / 7); /* (one of them on the side a blow comes with: actors/facefirst.js) */ M.add(g, STEEL); for (let j = 0; j < F.col.length; j++) M.col[M.col.length - F.col.length + j] = F.col[j]; }
    return { len: 0.74 };
  },
  /* as long as the iron one: a bare hand's breadth over the cross with two lugs to guard it, and a cross that comes forward */
  steelgreat(M) {
    M.blade([[-0.11, 0.022, 0.0095], [-0.27, 0.022, 0.0095], [-0.29, 0.041, 0.0095], [-0.75, 0.037, 0.0085], [-1.29, 0.029, 0.007], [-1.5, 0.0015, 0.001]], STEEL, STEEL_EDGE, STEEL_DARK, 3);
    M.plate([[0.022, -0.25], [0.022, -0.29], [0.085, -0.335]], [0.04, -0.285], 0.008, STEEL, STEEL_EDGE, 0.6).plate([[-0.022, -0.25], [-0.022, -0.29], [-0.085, -0.335]], [-0.04, -0.285], 0.008, STEEL, STEEL_EDGE, 0.6);
    for (const y of [1, -1]) { M.along([[0, 0, -0.095, 0.017], [0, y * 0.11, -0.1, 0.0135], [0, y * 0.2, -0.145, 0.011]], STEEL_DARK); M.ball(0.018, [0, y * 0.204, -0.148], GILT); }
    M.hoop(0.036, 0.0055, [0.036, 0, -0.1], 'z', STEEL_DARK, 8).hoop(0.036, 0.0055, [-0.036, 0, -0.1], 'z', STEEL_DARK, 8); grip(M, -0.075, 0.1, 0.0165, OXHIDE, GILT); M.bar([[0.1, 0.021], [0.125, 0.021]], GILT, 6); grip(M, 0.125, 0.31, 0.0155, OXHIDE, GILT);
    M.bar([[0.31, 0.017], [0.335, 0.032], [0.365, 0.026], [0.385, 0.01]], STEEL_DARK, 6); return { len: 1.5, great: true };
  },
  /* the war bow: thick, dark, its ends turned away again past the string, plated in steel at the hand and bound along its limbs */
  warbow(M) { stave(M, { tip: 0.66, back: 0.2, top: 0.79, curl: 0.085, outer: 0x4e2c1a, belly: 0x24160e, nock: STEEL, stout: 1.42, bands: [0.2, 0.36, 0.52], band: STEEL_DARK }); M.box(0.044, 0.13, 0.05, 0, 0, 0, OXHIDE); for (const y of [1, -1]) M.box(0.048, 0.05, 0.056, 0, y * 0.088, 0.003, STEEL).box(0.05, 0.01, 0.058, 0, y * 0.115, 0.004, GILT); return { len: 0, bow: true, tip: 0.66, back: 0.2 }; },
  /* a dark pole shod and headed in steel, its marked head standing inside two steel hoops, one across the other */
  steelstaff(M) {
    M.bar([[0.92, 0.0155], [0.3, 0.018], [-0.55, 0.0175], [-0.73, 0.022]], WALNUT, 8); M.bar([[1.03, 0.003], [0.94, 0.022], [0.78, 0.0215]], STEEL, 8); M.bar([[0.78, 0.0245], [0.765, 0.0245]], GILT, 8); grip(M, -0.1, 0.1, 0.0195, OXHIDE, GILT);
    M.bar([[-0.5, 0.021], [-0.56, 0.029], [-0.585, 0.021]], STEEL, 8); M.bar([[-0.5, 0.0245], [-0.51, 0.0245]], GILT, 8); M.bar([[-0.61, 0.018], [-0.64, 0.027], [-0.72, 0.027], [-0.745, 0.018]], WALNUT, 8); mark(M, -0.68, 0.0265, 0.075);
    M.hoop(0.102, 0.009, [0, 0, -0.68], 'x', STEEL, 18, 5).hoop(0.102, 0.009, [0, 0, -0.68], 'y', STEEL, 18, 5); M.bar([[-0.775, 0.013], [-0.8, 0.019], [-0.88, 0.002]], STEEL, 4); return { len: 0.75, staff: true };
  },
  /* the wand of the same make: a steel cup to the hand, and its marked tip inside one small hoop */
  steelwand(M) {
    M.bar([[0.05, 0.012], [-0.1, 0.0115], [-0.26, 0.009], [-0.335, 0.012], [-0.355, 0.008]], WALNUT, 8); grip(M, -0.06, 0.055, 0.0138, OXHIDE, GILT); M.bar([[0.1, 0.003], [0.078, 0.0175], [0.054, 0.0145]], STEEL, 8); M.bar([[-0.095, 0.0125], [-0.07, 0.029], [-0.062, 0.029]], STEEL, 8);
    M.bar([[-0.215, 0.0115], [-0.245, 0.0145], [-0.255, 0.0115]], STEEL, 8); mark(M, -0.302, 0.0118, 0.045); M.hoop(0.042, 0.0052, [0, 0, -0.302], 'x', STEEL, 14).hoop(0.042, 0.0052, [0, 0, -0.302], 'y', STEEL, 14); M.bar([[-0.34, 0.007], [-0.355, 0.0095], [-0.41, 0.0015]], STEEL, 4); return { len: 0.37, wand: true };
  },
  /* tall and pointed at the foot, one sheet of steel ridged down its middle, edged in gilt */
  steelshield(M) {
    const rows = [[0.36, 0.25], [0.33, 0.272], [0.2, 0.28], [0.05, 0.27], [-0.1, 0.24], [-0.24, 0.185], [-0.36, 0.11], [-0.47, 0.006]];
    M.board(rows, 0.075, 0.014, (i, j) => (j === 1 || i === 0 || i === 7 ? 0x76818e : i < 4 ? 0xaab4c0 : 0x99a4b0), WALNUT, 8); M.along(rim(rows, 0, 0.0155, 0.008), GILT, true); M.along([[0.02, 0.36, -0.25, 0.014], [0.082, 0.36, 0, 0.014], [0.02, 0.36, 0.25, 0.014]], GILT);
    M.along(rows.map(([y]) => [0.088, y, 0, 0.013]), STEEL); for (const [y, z] of [[0.27, 0.2], [0.27, -0.2], [-0.05, 0.17], [-0.05, -0.17]]) M.ball(0.016, [0.012 + 0.075 * (1 - (z / 0.27) ** 2) + 0.004, y, z], GILT);
    M.box(0.022, 0.13, 0.03, -0.014, 0, 0, OXHIDE); return { len: 0 };
  },
};
/* THE METALS (Session 3950; OG-019's first row): bronze, mithril and orichalcum. Every kind is a shape of its own in each (Session 3989).
   Mithril is steel with blue in it: no part of it is a light */
const BRONZE = [0x94693c, 0xc09660, 0x5e4428], MITHRIL = [0x84a0c6, 0xd6e4f6, 0x4e6890], ORICH = [0xa25a42, 0xdea486, 0x6a362a], SILVER = 0xc2ccd8, RED = 0x6e2a1e, NAVY = 0x222e48, WINE = 0x4a161c, SUNGOLD = 0xc8a05a;
/* a cast leaf blade, broad past its middle, with a rib down it and a crescent for a guard */
function bronzeSword(M, [m, e, d], wrap) {
  M.blade([[-0.09, 0.027, 0.009], [-0.22, 0.0235, 0.009], [-0.45, 0.031, 0.0085], [-0.62, 0.0365, 0.0075], [-0.76, 0.028, 0.006], [-0.88, 0.0015, 0.001]], m, e, d, -1); M.bar([[-0.09, 0.0125, 0.007], [-0.6, 0.0095, 0.006], [-0.8, 0.002]], d, 6);
  M.along([[0, -0.066, -0.1, 0.011], [0, -0.034, -0.082, 0.0155], [0, 0, -0.078, 0.017], [0, 0.034, -0.082, 0.0155], [0, 0.066, -0.1, 0.011]], d); grip(M, -0.068, 0.055, 0.015, wrap, d); M.bar([[0.055, 0.014], [0.07, 0.031, 0.034], [0.084, 0.031, 0.034], [0.092, 0.012]], m, 10); return { len: 0.88 };
}
Object.assign(HELD, {
  /* the first sword there is: that one gone green, a bite out of its edge, and rag for a grip */
  oldbronzesword(M) { const V = [0x7d7a52, 0x9a9466, 0x4c5a48], r = bronzeSword(M, V, 0x4a4034); for (const [z, y] of [[-0.3, 0.012], [-0.52, -0.016], [-0.66, 0.01], [-0.4, -0.008]]) for (const x of [1, -1]) M.box(0.003, 0.016, 0.05, x * 0.0078, y, z, 0x4f7a68); return r; },
  bronzesword(M) { return bronzeSword(M, BRONZE, RED); },
  /* narrow and long, its edges in two slow curves, a cut down its middle that light comes through, and wings for a guard */
  mithrilsword(M) {
    const [m, e, d] = MITHRIL; M.blade([[-0.1, 0.022, 0.0075], [-0.2, 0.0275, 0.0075], [-0.42, 0.0205, 0.007], [-0.72, 0.0245, 0.0062], [-0.96, 0.016, 0.0048], [-1.12, 0.001, 0.001]], m, e, d, 3);
    wings(M, 0.128, -0.086, m, SILVER);
    M.ball(0.0165, [0, 0, -0.096], 0x2f5fae); grip(M, -0.075, 0.08, 0.0138, NAVY, SILVER); M.bar([[0.08, 0.0125], [0.1, 0.0215], [0.128, 0.014], [0.152, 0.002]], SILVER, 6); return { len: 1.12 };
  },
  /* broad and heavy toward the point, red gold with a bright edge, a guard like a sun coming up and a ring to its pommel */
  orichalcumsword(M) {
    const [m, e, d] = ORICH; M.blade([[-0.105, 0.03, 0.0088], [-0.3, 0.0285, 0.0085], [-0.7, 0.0325, 0.0078], [-0.9, 0.0345, 0.0065], [-1.0, 0.024, 0.005], [-1.12, 0.001, 0.001]], m, e, d, 1);
    M.plate([[0.13, -0.085], [0.085, -0.108], [0.062, -0.15], [0.036, -0.122], [0, -0.185], [-0.036, -0.122], [-0.062, -0.15], [-0.085, -0.108], [-0.13, -0.085], [-0.05, -0.074], [0.05, -0.074]], [0, -0.1], 0.0145, SUNGOLD, 0xe6cc90, 0.72, 0.006);
    grip(M, -0.074, 0.08, 0.0148, WINE, SUNGOLD); M.bar([[0.08, 0.014], [0.092, 0.021], [0.1, 0.014]], SUNGOLD, 8); M.hoop(0.027, 0.0078, [0, 0, 0.128], 'x', m, 12, 5); M.ball(0.0115, [0, 0, 0.128], SUNGOLD); return { len: 1.12 };
  },
  /* round and dished, one sheet of bronze with rings beaten up in it and a broad flat lip */
  bronzeshield(M) {
    const [m, e, d] = BRONZE, R = 0.36, rows = circle(R, 1, 14); M.board(rows, 0.085, 0.012, (i, j) => (i % 5 === 2 ? 0x8a6238 : m), 0x5a4128, 10); M.along(rim(rows, 0, 0.026, 0.008), e, true);
    for (const [r, x, t] of [[0.27, 0.052, 0.009], [0.15, 0.084, 0.009]]) M.hoop(r, t, [x, 0, 0], 'x', d, 28, 5); { const g = new THREE.SphereGeometry(0.075, 12, 7); g.scale(0.7, 1, 1); g.translate(0.082, 0, 0); M.add(g, e); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; M.ball(0.0125, [0.026, Math.cos(a) * 0.325, Math.sin(a) * 0.325], d); } M.box(0.022, 0.13, 0.03, -0.014, 0, 0, HIDE); return { len: 0 };
  },
  /* a tall leaf of blue steel, two horns at its head and a wing laid each way from its spine */
  mithrilshield(M) {
    const [m, e, d] = MITHRIL, rows = [[0.42, 0.1], [0.36, 0.2], [0.24, 0.262], [0.08, 0.275], [-0.08, 0.25], [-0.24, 0.19], [-0.38, 0.105], [-0.52, 0.005]], face = (y, z) => 0.016 + 0.08 * Math.max(0, 1 - (z / 0.3) ** 2);
    M.board(rows, 0.08, 0.012, (i, j) => (i > 5 ? d : j % 7 === 0 ? 0x7690b6 : m), 0x2a3448, 8); M.along(rim(rows, 0, 0.0145, 0.008), SILVER, true); M.along(rows.map(([y]) => [0.1, y * 0.96, 0, 0.011]), SILVER);
    for (const s of [1, -1]) { for (const [y0, y1, z1, r] of [[-0.02, 0.3, 0.19, 0.011], [-0.1, 0.17, 0.215, 0.0095], [-0.19, 0.03, 0.2, 0.008]]) M.along([[face(y0, 0.02) + 0.002, y0, s * 0.02, r], [face((y0 + y1) / 2, z1 * 0.7) + 0.004, (y0 + y1) / 2 - 0.03, s * z1 * 0.7, r], [face(y1, z1) + 0.002, y1, s * z1, r * 0.3]], e); M.along([[0.02, 0.4, s * 0.09, 0.013], [0.03, 0.47, s * 0.12, 0.009], [0.02, 0.53, s * 0.105, 0.002]], SILVER); }
    M.ball(0.032, [0.1, 0.12, 0], 0x2f5fae); M.box(0.022, 0.13, 0.03, -0.014, 0, 0, NAVY); return { len: 0 };
  },
  /* round again, as the first was, of red gold: a sun in its middle whose rays run out to the rim */
  orichalcumshield(M) {
    const [m, e, d] = ORICH, R = 0.385, rows = circle(R, 1.04, 14); M.board(rows, 0.075, 0.014, (i, j) => (i % 5 === 2 ? 0x96523c : m), 0x3a1a14, 10); M.along(rim(rows, 0, 0.022, 0.01), SUNGOLD, true);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), l = i % 2 ? 0.2 : 0.31; M.along([[0.086, c * 0.09, s * 0.09, 0.016], [0.076, c * l * 0.62, s * l * 0.6, 0.012], [0.03 + 0.055 * (1 - (l / R) ** 2), c * l, s * l, 0.002]], i % 2 ? d : SUNGOLD); }
    { const g = new THREE.SphereGeometry(0.092, 14, 8); g.scale(0.62, 1, 1); g.translate(0.07, 0, 0); M.add(g, e); } M.hoop(0.098, 0.0095, [0.084, 0, 0], 'x', SUNGOLD, 24, 5); M.box(0.022, 0.13, 0.03, -0.014, 0, 0, WINE); return { len: 0 };
  },
});
/* THE REST OF EACH METAL'S SET (Session 3989). One hand runs through all that is made of one metal, and is what tells it from ten metres before its colour does:
   bronze is cast, and swells: leaves, a round boss, a crescent for a guard, a drum for a pommel; iron is hammered square: straight sides, blunt corners, a plain bar for a
   guard and a wheel; steel (above) is drawn out to points, with hoops; mithril is slight and has holes in it that light comes through, with a pair of wings; orichalcum is
   heaviest at its far end, and has a sun on it, with rays, and a ring. A weapon's reach is its kind's whatever it is made of */
/* a part made by itself in `F`, laid in turned about the haft; and a flat head laid in twice, a quarter turn apart, so that it is as broad from the front as from the side */
const turned = (M, F, a) => { const c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < F.pos.length; i += 3) M.pos.push(F.pos[i] * c - F.pos[i + 1] * s, F.pos[i] * s + F.pos[i + 1] * c, F.pos[i + 2]); M.col.push(...F.col); };
const crossed = (M, draw) => { for (const a of [0, Math.PI / 2]) { const F = new Shape(M.tone); draw(F, a > 0); turned(M, F, a); } };
const crescent = (M, w, z, r, hex) => M.along([[0, -w, z - w * 0.34, r * 0.6], [0, -w * 0.55, z - w * 0.06, r * 0.92], [0, 0, z, r], [0, w * 0.55, z - w * 0.06, r * 0.92], [0, w, z - w * 0.34, r * 0.6]], hex);
const drum = (M, z, r, hex) => M.bar([[z, r * 0.45], [z + 0.012, r, r * 1.1], [z + 0.027, r, r * 1.1], [z + 0.036, r * 0.4]], hex, 10);
const wheel = (M, z, r, hex, stud) => { const g = new THREE.CylinderGeometry(r, r, 0.026, 10); g.rotateZ(Math.PI / 2); g.translate(0, 0, z); M.add(g, hex); if (stud) M.ball(r * 0.42, [0.014, 0, z], stud).ball(r * 0.42, [-0.014, 0, z], stud); };
/* a flat blade bent through points [y, z, half its breadth], sharp at both edges: a feather, or half of a parted blade */
function feather(M, R, hex, edge, t = 0.005) {
  const sec = (j) => { const [y, z, w] = R[j], a = R[Math.max(0, j - 1)], b = R[Math.min(R.length - 1, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ny = (b[1] - a[1]) / l * w, nz = -(b[0] - a[0]) / l * w, k = t * Math.min(1, w / 0.006); return [[0, y + ny, z + nz], [k, y, z], [0, y - ny, z - nz], [-k, y, z]]; };
  for (let j = 1; j < R.length; j++) { const A = sec(j - 1), B = sec(j), o = [0, (R[j][0] + R[j - 1][0]) / 2, (R[j][1] + R[j - 1][1]) / 2]; for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; M.quad(A[i], A[k], B[k], B[i], i === 0 || i === 3 ? edge : hex, o); } }
}
/* a wing each way from the middle of a cross: three feathers, the outermost the longest, swept toward the point */
const wings = (M, w, z, hex, edge) => { for (const y of [1, -1]) for (const [a, b, k] of [[1, 0.82, 1], [0.74, 0.62, 0.9], [0.48, 0.44, 0.8]]) feather(M, [[0, z, w * 0.09], [y * w * a * 0.6, z - w * 0.05, w * 0.115 * k], [y * w * a * 0.93, z - w * (0.12 + b * 0.35), w * 0.105 * k], [y * w * a, z - w * b, 0.001]], hex, edge, w * 0.05); };
/* half a sun coming up over a cross: five rays, the middle one the longest */
const sunrise = (M, w, z, hex, edge) => M.plate([[w, z], [w * 0.66, z - w * 0.18], [w * 0.52, z - w * 0.56], [w * 0.28, z - w * 0.3], [0, z - w * 0.85], [-w * 0.28, z - w * 0.3], [-w * 0.52, z - w * 0.56], [-w * 0.66, z - w * 0.18], [-w, z], [-w * 0.4, z + 0.013], [w * 0.4, z + 0.013]], [0, z - w * 0.12], 0.0145, hex, edge, 0.72, 0.006);
const BLUE = 0x2f5fae, SUN_EDGE = 0xe6cc90;
Object.assign(HELD, {
  // ---- bronze
  bronzedagger(M) {
    const [m, e, d] = BRONZE; M.blade([[-0.08, 0.043, 0.0085], [-0.16, 0.0385, 0.008], [-0.3, 0.0265, 0.007], [-0.4, 0.014, 0.005], [-0.46, 0.0015, 0.001]], m, e, d, -1); M.bar([[-0.08, 0.0125, 0.008], [-0.32, 0.009, 0.005], [-0.42, 0.002]], d, 6);
    for (const y of [-0.026, 0, 0.026]) M.box(0.021, 0.0095, 0.0095, 0, y, -0.098, d); crescent(M, 0.066, -0.072, 0.0155, d); grip(M, -0.062, 0.05, 0.0145, RED, d); drum(M, 0.05, 0.031, m); return { len: 0.46 };
  },
  /* a fan on a narrow neck, cast in one with a ribbed socket, and a round knob behind it */
  bronzeaxe(M) {
    const [m, e, d] = BRONZE; M.bar([[0.09, 0.019, 0.024], [0.0, 0.015, 0.019], [-0.5, 0.0145, 0.018], [-0.77, 0.015, 0.019]], ASH, 6); grip(M, -0.05, 0.075, 0.0175, RED);
    M.plate([[0.0, -0.655], [0.0, -0.715], [-0.09, -0.71], [-0.17, -0.735], [-0.215, -0.79], [-0.238, -0.745], [-0.248, -0.685], [-0.238, -0.625], [-0.215, -0.58], [-0.17, -0.635], [-0.09, -0.66]], [-0.14, -0.685], 0.0155, m, e, 0.72);
    M.bar([[-0.625, 0.024, 0.029], [-0.645, 0.031, 0.037], [-0.725, 0.031, 0.037], [-0.745, 0.024, 0.029]], d, 10); for (const z of [-0.642, -0.728]) M.bar([[z + 0.007, 0.035, 0.041], [z - 0.007, 0.035, 0.041]], e, 10);
    { const g = new THREE.SphereGeometry(0.034, 9, 6); g.translate(0, 0.062, -0.685); M.add(g, m); } return { len: 0.8 };
  },
  /* a round head, two rings of round knobs on it: nothing here is sharp */
  bronzemace(M) {
    const [m, e, d] = BRONZE; M.bar([[0.08, 0.017], [-0.4, 0.0155], [-0.58, 0.017]], ASH, 7); grip(M, -0.08, 0.06, 0.0178, RED); drum(M, 0.066, 0.026, d); M.bar([[-0.52, 0.02], [-0.535, 0.028], [-0.565, 0.024], [-0.59, 0.034]], d, 9);
    { const g = new THREE.SphereGeometry(0.076, 12, 8); g.scale(1, 1, 0.98); g.translate(0, 0, -0.655); M.add(g, m); } M.bar([[-0.649, 0.081], [-0.661, 0.081]], d, 14);
    for (const [z, r, n, o] of [[-0.618, 0.07, 7, 0], [-0.692, 0.07, 7, 0.45]]) for (let i = 0; i < n; i++) { const a = o + i / n * Math.PI * 2; M.ball(0.0225, [Math.cos(a) * r, Math.sin(a) * r, z], e); } M.ball(0.022, [0, 0, -0.732], e); return { len: 0.74 };
  },
  /* the leaf again, a man's height of it, with a second swelling over the cross */
  bronzegreat(M) {
    const [m, e, d] = BRONZE; M.blade([[-0.1, 0.044, 0.0098], [-0.22, 0.036, 0.0098], [-0.42, 0.0255, 0.0095], [-0.78, 0.0365, 0.009], [-1.08, 0.0455, 0.008], [-1.28, 0.036, 0.0065], [-1.5, 0.0015, 0.001]], m, e, d, -1); M.bar([[-0.1, 0.0145, 0.009], [-1.0, 0.0115, 0.0065], [-1.36, 0.002]], d, 6);
    for (const y of [-0.028, 0, 0.028]) M.box(0.025, 0.012, 0.012, 0, y, -0.125, d); crescent(M, 0.145, -0.09, 0.0205, d); grip(M, -0.074, 0.1, 0.0175, RED, d); M.bar([[0.098, 0.018], [0.106, 0.0255], [0.12, 0.0255], [0.128, 0.018]], m, 10); grip(M, 0.126, 0.31, 0.0165, RED, d); drum(M, 0.31, 0.042, m); return { len: 1.5, great: true };
  },
  // ---- iron: Bram's
  irondagger(M) {
    M.blade([[-0.08, 0.0265, 0.0075], [-0.25, 0.0262, 0.007], [-0.37, 0.025, 0.0062], [-0.46, 0.0015, 0.001]], 0xaeb4bc, 0xd3d9e0, 0x777d86, 1);
    M.box(0.028, 0.15, 0.024, 0, 0, -0.077, IRON_DARK); grip(M, -0.064, 0.045, 0.0148, HIDE); wheel(M, 0.066, 0.0245, IRON_DARK, IRON_EDGE); return { len: 0.46 };
  },
  /* four square flanges on an ash haft, let into a block, with a cap on it */
  ironmace(M) {
    M.bar([[0.08, 0.0165], [-0.4, 0.0155], [-0.57, 0.0165]], ASH, 6); grip(M, -0.07, 0.06, 0.0175, HIDE); M.box(0.045, 0.045, 0.026, 0, 0, 0.076, IRON_DARK); for (const x of [1, -1]) M.box(0.006, 0.02, 0.19, x * 0.0175, 0, -0.5, IRON_DARK);
    M.box(0.056, 0.056, 0.165, 0, 0, -0.655, IRON_DARK); const F = new Shape(M.tone); F.plate([[0.02, -0.588], [0.02, -0.722], [0.088, -0.722], [0.096, -0.702], [0.096, -0.608], [0.088, -0.588]], [0.055, -0.655], 0.0135, IRON, IRON_EDGE, 0.78, 0.01);
    for (let i = 0; i < 4; i++) turned(M, F, i * Math.PI / 2); M.box(0.068, 0.068, 0.018, 0, 0, -0.566, IRON).box(0.068, 0.068, 0.014, 0, 0, -0.736, IRON); return { len: 0.74 };
  },
  /* straight as a plank to a short point, and a bar across it that a man could hang by */
  irongreat(M) {
    M.blade([[-0.11, 0.0385, 0.0098], [-0.5, 0.038, 0.0095], [-1.1, 0.0365, 0.0085], [-1.36, 0.0345, 0.007], [-1.5, 0.0015, 0.001]], 0xaeb4bc, 0xd3d9e0, 0x777d86, 2);
    M.box(0.032, 0.42, 0.03, 0, 0, -0.095, IRON_DARK); for (const y of [1, -1]) M.box(0.038, 0.026, 0.038, 0, y * 0.2, -0.095, IRON); M.box(0.04, 0.066, 0.046, 0, 0, -0.098, IRON_DARK); grip(M, -0.074, 0.105, 0.0175, HIDE); M.box(0.037, 0.043, 0.018, 0, 0, 0.114, IRON_DARK); grip(M, 0.123, 0.305, 0.0165, HIDE); wheel(M, 0.338, 0.037, IRON_DARK, IRON_EDGE); return { len: 1.5, great: true };
  },
  // ---- mithril
  mithrildagger(M) {
    const [m, e, d] = MITHRIL; M.blade([[-0.085, 0.0145, 0.0065], [-0.15, 0.0215, 0.0065], [-0.24, 0.0135, 0.006], [-0.33, 0.0175, 0.005], [-0.46, 0.001, 0.001]], m, e, d, 2);
    wings(M, 0.088, -0.072, m, SILVER); M.ball(0.0135, [0, 0, -0.08], BLUE); grip(M, -0.062, 0.05, 0.0126, NAVY, SILVER); M.bar([[0.05, 0.0115], [0.064, 0.0185], [0.086, 0.012], [0.108, 0.002]], SILVER, 6); return { len: 0.46 };
  },
  /* a thin moon held off the haft on two arms, with daylight between, and a wing of three feathers behind */
  mithrilaxe(M) {
    const [m, e, d] = MITHRIL; M.bar([[0.09, 0.018, 0.022], [0.0, 0.0142, 0.018], [-0.5, 0.0135, 0.017], [-0.8, 0.0135, 0.017]], WALNUT, 7); grip(M, -0.07, 0.075, 0.0165, NAVY, SILVER); M.bar([[0.125, 0.002], [0.1, 0.02], [0.078, 0.018]], SILVER, 6);
    const N = 9, out = [], back = []; for (let i = 0; i <= N; i++) { const a = (i / N * 2 - 1) * 1.16, w = 0.05 * Math.cos(a / 1.16 * Math.PI / 2) ** 0.8; out.push([-0.075 - 0.175 * Math.cos(a), -0.685 + 0.175 * Math.sin(a)]); back.push([-0.075 - (0.175 - w) * Math.cos(a), -0.685 + (0.175 - w) * Math.sin(a)]); }
    for (let i = 0; i < N; i++) { const q = [out[i], out[i + 1], back[i + 1], back[i]], c = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2]; for (const s of [1, -1]) { const mid = (a, b) => [s * 0.0085, a[0] + (b[0] - a[0]) * 0.62, a[1] + (b[1] - a[1]) * 0.62], P = (p) => [s * 0.001, p[0], p[1]], a = mid(q[0], q[3]), b = mid(q[1], q[2]), o = [0, c[0], c[1]]; M.quad(P(q[0]), P(q[1]), b, a, e, o); M.quad(a, b, P(q[2]), P(q[3]), m, o); } }
    for (const s of [1, -1]) M.along([[0, 0, -0.685 + s * 0.03, 0.0125], [0, -0.07, -0.685 + s * 0.055, 0.0085], [0, -0.135, -0.685 + s * 0.095, 0.0065], [0, -0.17, -0.685 + s * 0.098, 0.0045]], SILVER);
    for (const [y, z, w] of [[0.155, -0.835, 0.0165], [0.14, -0.755, 0.015], [0.112, -0.69, 0.0135]]) feather(M, [[0.008, -0.66, 0.012], [y * 0.55, z * 0.35 - 0.434, w], [y * 0.9, z * 0.72 - 0.187, w * 0.85], [y, z, 0.001]], m, SILVER, 0.0062);
    M.bar([[-0.63, 0.018, 0.022], [-0.645, 0.021, 0.026], [-0.725, 0.021, 0.026], [-0.74, 0.018, 0.022]], d, 8); for (const x of [1, -1]) M.ball(0.0125, [x * 0.021, 0, -0.685], BLUE); M.bar([[-0.79, 0.0165], [-0.81, 0.0145], [-0.865, 0.0015]], SILVER, 6); return { len: 0.8 };
  },
  /* six ribs bowed out round nothing but a blue stone */
  mithrilmace(M) {
    const [m, e, d] = MITHRIL; M.bar([[0.08, 0.0125], [-0.4, 0.0115], [-0.57, 0.0135]], d, 8); grip(M, -0.08, 0.065, 0.0155, NAVY, SILVER); M.bar([[0.066, 0.013], [0.082, 0.021], [0.105, 0.013], [0.13, 0.002]], SILVER, 6); M.bar([[-0.545, 0.014], [-0.56, 0.026], [-0.585, 0.02]], SILVER, 8);
    const G = new Shape(M.tone); { const A = [[0.012, -0.568], [0.066, -0.612], [0.098, -0.668], [0.076, -0.722], [0.012, -0.768]], B = [[0.012, -0.59], [0.05, -0.624], [0.069, -0.667], [0.054, -0.71], [0.012, -0.748]]; for (let i = 1; i < 5; i++) { const o = [0, (A[i][0] + B[i - 1][0]) / 2, (A[i][1] + B[i - 1][1]) / 2]; for (const s of [1, -1]) { G.quad([s * 0.0015, ...A[i - 1]], [s * 0.0015, ...A[i]], [s * 0.0075, ...B[i]], [s * 0.0075, ...B[i - 1]], i % 3 ? e : m, o); } G.quad([0.0075, ...B[i - 1]], [0.0075, ...B[i]], [-0.0075, ...B[i]], [-0.0075, ...B[i - 1]], d, [0, A[i][0] * 1.2, o[2]]); } }
    for (let i = 0; i < 6; i++) turned(M, G, i * Math.PI / 3); { const g = new THREE.OctahedronGeometry(0.034, 0); g.scale(1, 1, 1.35); g.translate(0, 0, -0.667); M.add(g, BLUE); } M.bar([[-0.745, 0.014], [-0.765, 0.019], [-0.85, 0.0015]], SILVER, 6); return { len: 0.74 };
  },
  /* one long blade that parts in two over the cross and closes again, a wing's breadth of light down the middle of it */
  mithrilgreat(M) {
    const [m, e, d] = MITHRIL; M.blade([[-0.1, 0.0185, 0.0085], [-0.2, 0.0185, 0.0085], [-0.27, 0.031, 0.0085]], m, e, d, -1);
    for (const s of [1, -1]) feather(M, [[s * 0.017, -0.25, 0.0125], [s * 0.031, -0.34, 0.012], [s * 0.0345, -0.52, 0.011], [s * 0.029, -0.7, 0.0112], [s * 0.012, -0.8, 0.013]], m, e, 0.0088);
    M.blade([[-0.76, 0.0285, 0.0082], [-0.9, 0.023, 0.0076], [-1.12, 0.0285, 0.0068], [-1.32, 0.0185, 0.0052], [-1.5, 0.001, 0.001]], m, e, d, 2); M.ball(0.0165, [0, 0, -0.248], BLUE);
    wings(M, 0.185, -0.09, m, SILVER); M.ball(0.0185, [0, 0, -0.1], BLUE); grip(M, -0.074, 0.1, 0.0155, NAVY, SILVER); M.bar([[0.1, 0.0165], [0.114, 0.022], [0.128, 0.0165]], SILVER, 6); grip(M, 0.126, 0.31, 0.0145, NAVY, SILVER); M.bar([[0.31, 0.014], [0.336, 0.0265], [0.366, 0.0165], [0.4, 0.002]], SILVER, 6); return { len: 1.5, great: true };
  },
  /* yew, and slight; a feather of blue steel springs from the hand along each limb and stands off it, and its ends are swept like wing tips */
  mithrilbow(M) {
    const [m, e, d] = MITHRIL, o = { tip: 0.66, back: 0.2, top: 0.84, curl: 0.15, outer: 0xb89a68, belly: 0x6a3a22, nock: m, stout: 0.94, bands: [0.62], band: SILVER }; stave(M, o); const at = (y) => 0.2 * (y / 0.66) ** 2; M.box(0.034, 0.13, 0.042, 0, 0, 0, NAVY);
    for (const s of [1, -1]) {
      feather(M, [[s * 0.05, 0.004, 0.014], [s * 0.18, at(0.18) - 0.05, 0.0185], [s * 0.33, at(0.33) - 0.07, 0.0155], [s * 0.47, at(0.47) - 0.072, 0.001]], m, SILVER, 0.0075); feather(M, [[s * 0.05, 0.006, 0.012], [s * 0.14, at(0.14) - 0.03, 0.0125], [s * 0.25, at(0.25) - 0.026, 0.001]], e, SILVER, 0.0065);
      feather(M, [[s * 0.66, 0.2, 0.0135], [s * 0.77, 0.14, 0.0165], [s * 0.845, 0.05, 0.0135], [s * 0.885, -0.045, 0.001]], m, SILVER, 0.0075); feather(M, [[s * 0.69, 0.185, 0.0125], [s * 0.755, 0.105, 0.0125], [s * 0.78, 0.025, 0.001]], e, SILVER, 0.0065); M.box(0.037, 0.014, 0.045, 0, s * 0.066, 0, SILVER);
    }
    for (const x of [1, -1]) M.ball(0.0115, [x * 0.0165, 0, -0.012], BLUE); return { len: 0, bow: true, tip: 0.66, back: 0.2 };
  },
  /* the mark stands clear in one hoop, between two wings that rise past it */
  mithrilstaff(M) {
    const [m, e, d] = MITHRIL; M.bar([[0.92, 0.0145], [0.3, 0.0165], [-0.55, 0.0162], [-0.73, 0.021]], WALNUT, 8); M.bar([[1.03, 0.002], [0.93, 0.0205], [0.8, 0.0195]], m, 6); grip(M, -0.1, 0.1, 0.0185, NAVY, SILVER); M.bar([[-0.49, 0.0185], [-0.545, 0.028], [-0.575, 0.0185]], m, 8); M.bar([[-0.61, 0.018], [-0.64, 0.0265], [-0.72, 0.0265], [-0.745, 0.018]], WALNUT, 8); mark(M, -0.68, 0.0262, 0.075);
    M.hoop(0.062, 0.006, [0, 0, -0.68], 'x', SILVER, 18, 5); crossed(M, (F) => { for (const s of [1, -1]) { feather(F, [[s * 0.012, -0.53, 0.013], [s * 0.066, -0.59, 0.0175], [s * 0.092, -0.7, 0.0165], [s * 0.074, -0.83, 0.0125], [s * 0.036, -0.95, 0.001]], m, SILVER, 0.008); feather(F, [[s * 0.026, -0.535, 0.012], [s * 0.094, -0.595, 0.0145], [s * 0.121, -0.69, 0.0125], [s * 0.118, -0.81, 0.001]], m, SILVER, 0.007); } });
    M.ball(0.0145, [0, 0, -0.77], BLUE); return { len: 0.75, staff: true };
  },
  mithrilwand(M) {
    const [m, e, d] = MITHRIL; M.bar([[0.05, 0.0115], [-0.1, 0.0108], [-0.26, 0.0085], [-0.335, 0.0115], [-0.355, 0.0075]], WALNUT, 8); grip(M, -0.055, 0.05, 0.0132, NAVY, SILVER); M.bar([[0.112, 0.0015], [0.078, 0.0165], [0.05, 0.0135]], m, 6); M.bar([[-0.095, 0.0115], [-0.072, 0.0265], [-0.064, 0.0265]], m, 8); M.bar([[-0.215, 0.0105], [-0.24, 0.0145], [-0.252, 0.0105]], m, 8);
    mark(M, -0.302, 0.0115, 0.045); M.hoop(0.0345, 0.0042, [0, 0, -0.302], 'x', SILVER, 14); crossed(M, (F) => { for (const s of [1, -1]) { feather(F, [[s * 0.007, -0.232, 0.0065], [s * 0.044, -0.258, 0.0095], [s * 0.06, -0.312, 0.009], [s * 0.05, -0.372, 0.007], [s * 0.028, -0.425, 0.001]], m, SILVER, 0.0045); feather(F, [[s * 0.015, -0.238, 0.006], [s * 0.057, -0.256, 0.0078], [s * 0.08, -0.296, 0.0065], [s * 0.086, -0.345, 0.001]], m, SILVER, 0.004); } }); return { len: 0.37, wand: true };
  },
  // ---- orichalcum
  orichalcumdagger(M) {
    const [m, e, d] = ORICH; M.blade([[-0.085, 0.0245, 0.0078], [-0.2, 0.028, 0.0076], [-0.33, 0.0385, 0.0066], [-0.385, 0.034, 0.0055], [-0.46, 0.0015, 0.001]], m, e, d, 1);
    sunrise(M, 0.078, -0.074, SUNGOLD, SUN_EDGE); grip(M, -0.062, 0.05, 0.0138, WINE, SUNGOLD); M.bar([[0.048, 0.013], [0.057, 0.0185], [0.064, 0.013]], SUNGOLD, 8); M.hoop(0.0245, 0.0072, [0, 0, 0.09], 'x', m, 12, 5); M.ball(0.01, [0, 0, 0.09], SUNGOLD); return { len: 0.46 };
  },
  /* a crescent so deep that its horns come back past the haft, and the sun it is chasing on the other side */
  orichalcumaxe(M) {
    const [m, e, d] = ORICH; M.bar([[0.09, 0.02, 0.025], [0.0, 0.0155, 0.02], [-0.5, 0.0145, 0.0185], [-0.8, 0.0145, 0.0185]], WALNUT, 6); grip(M, -0.07, 0.075, 0.0178, WINE, SUNGOLD); M.hoop(0.022, 0.0068, [0, 0, 0.108], 'x', m, 10, 5);
    const N = 12, Y = -0.105, Z = -0.685, out = [], back = []; for (let i = 0; i <= N; i++) { const a = (i / N * 2 - 1) * 1.95; out.push([Y - 0.155 * Math.cos(a), Z + 0.172 * Math.sin(a)]); const b = (i / N * 2 - 1) * 1.95; back.push([Y + 0.052 - 0.108 * Math.cos(b), Z + 0.125 * Math.sin(b) + 0.026 * (i / N * 2 - 1) ** 5]); }
    for (let i = 0; i < N; i++) { const q = [out[i], out[i + 1], back[i + 1], back[i]], o = [0, (q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2]; for (const s of [1, -1]) { const mid = (a, b) => [s * 0.0125, a[0] + (b[0] - a[0]) * 0.34, a[1] + (b[1] - a[1]) * 0.34], a = mid(q[0], q[3]), b = mid(q[1], q[2]); M.quad([s * 0.001, ...q[0]], [s * 0.001, ...q[1]], b, a, e, o); M.quad(a, b, [s * 0.009, ...q[2]], [s * 0.009, ...q[3]], m, o); } M.quad([0.009, ...back[i]], [0.009, ...back[i + 1]], [-0.009, ...back[i + 1]], [-0.009, ...back[i]], d, [0, out[i][0], out[i][1]]); }
    M.box(0.022, 0.15, 0.056, 0, -0.085, Z, d); M.box(0.042, 0.062, 0.1, 0, 0, Z, d); for (const z of [-0.628, -0.742]) M.box(0.046, 0.066, 0.013, 0, 0, z, SUNGOLD);
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.62, l = i % 2 ? 0.075 : 0.1; M.plate([[0.03 + Math.cos(a - 0.3) * 0.03, Z + Math.sin(a - 0.3) * 0.034], [0.03 + Math.cos(a) * l, Z + Math.sin(a) * l], [0.03 + Math.cos(a + 0.3) * 0.03, Z + Math.sin(a + 0.3) * 0.034]], [0.03 + Math.cos(a) * 0.045, Z + Math.sin(a) * 0.045], 0.0105, SUNGOLD, SUN_EDGE, 0.6); }
    M.bar([[-0.79, 0.019], [-0.812, 0.019], [-0.825, 0.012]], SUNGOLD, 8); return { len: 0.8 };
  },
  /* a sun on a stick: a ball belted in gold, eight broad rays round it and one over it */
  orichalcummace(M) {
    const [m, e, d] = ORICH; M.bar([[0.08, 0.0145], [-0.4, 0.0145], [-0.6, 0.0195]], d, 8); grip(M, -0.08, 0.062, 0.017, WINE, SUNGOLD); M.bar([[0.06, 0.0155], [0.071, 0.022], [0.08, 0.0155]], SUNGOLD, 8); M.hoop(0.025, 0.0078, [0, 0, 0.108], 'x', m, 12, 5); M.bar([[-0.53, 0.018], [-0.545, 0.029], [-0.56, 0.018]], SUNGOLD, 8);
    { const g = new THREE.SphereGeometry(0.061, 12, 8); g.translate(0, 0, -0.66); M.add(g, m); } M.hoop(0.0635, 0.0075, [0, 0, -0.66], 'z', SUNGOLD, 16, 5);
    for (let i = 0; i < 8; i++) { const F = new Shape(M.tone), l = i % 2 ? 0.108 : 0.136; F.plate([[0.05, -0.66 + 0.029], [l, -0.66], [0.05, -0.66 - 0.029]], [0.068, -0.66], 0.0165, e, SUN_EDGE, 0.5, 0.004); turned(M, F, i * Math.PI / 4); }
    for (const [z, k] of [[-0.615, 1], [-0.705, -1]]) for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.26, c = Math.cos(a), s = Math.sin(a); M.along([[c * 0.04, s * 0.04, z, 0.0125], [c * 0.074, s * 0.074, z + k * 0.036, 0.0015]], SUNGOLD); } M.bar([[-0.712, 0.022], [-0.735, 0.016], [-0.8, 0.0015]], SUNGOLD, 6); return { len: 0.74 };
  },
  /* the sword's own shape grown until it is all in the far end: narrow at the hand, a palm and a half across at the shoulder of its point */
  orichalcumgreat(M) {
    const [m, e, d] = ORICH; M.blade([[-0.11, 0.0295, 0.0105], [-0.5, 0.0285, 0.01], [-0.95, 0.0375, 0.0092], [-1.25, 0.0555, 0.008], [-1.335, 0.0525, 0.007], [-1.5, 0.0015, 0.001]], m, e, d, 2); for (const x of [1, -1]) M.ball(0.017, [x * 0.0035, 0, -1.19], SUNGOLD);
    sunrise(M, 0.2, -0.09, SUNGOLD, SUN_EDGE); grip(M, -0.074, 0.1, 0.0172, WINE, SUNGOLD); M.bar([[0.1, 0.018], [0.114, 0.0265], [0.128, 0.018]], SUNGOLD, 8); grip(M, 0.126, 0.305, 0.0162, WINE, SUNGOLD); M.bar([[0.303, 0.016], [0.316, 0.025], [0.326, 0.016]], SUNGOLD, 8); M.hoop(0.04, 0.0105, [0, 0, 0.372], 'x', m, 14, 5); M.ball(0.017, [0, 0, 0.372], SUNGOLD); return { len: 1.5, great: true };
  },
  /* thick and red, all of it metal; a sun at the hand, rays standing out along each limb, and each end curled to a ring */
  orichalcumbow(M) {
    const [m, e, d] = ORICH; stave(M, { tip: 0.66, back: 0.2, top: 0.74, curl: 0.045, outer: m, belly: d, nock: SUNGOLD, stout: 1.5 }); const at = (y) => 0.2 * (y / 0.66) ** 2; M.box(0.046, 0.12, 0.052, 0, 0, 0, WINE);
    for (const s of [1, -1]) { M.box(0.05, 0.022, 0.058, 0, s * 0.07, 0.002, SUNGOLD); M.hoop(0.03, 0.0085, [0, s * 0.768, 0.128], 'x', SUNGOLD, 12, 5);
      for (const [y, l, w] of [[0.15, 0.105, 0.03], [0.28, 0.085, 0.026], [0.4, 0.066, 0.022], [0.51, 0.048, 0.018]]) { const z = at(y); M.plate([[s * (y - w), at(y - w) - 0.006], [s * (y + l * 0.42), z - l], [s * (y + w), at(y + w) - 0.006]], [s * (y + 0.006), z - l * 0.3], 0.0115, SUNGOLD, SUN_EDGE, 0.6); } }
    M.hoop(0.04, 0.0075, [0, 0, -0.045], 'x', SUNGOLD, 14, 5); return { len: 0, bow: true, tip: 0.66, back: 0.2 };
  },
  /* three hoops of red gold, each across the others, and rays from the broadest */
  orichalcumstaff(M) {
    const [m, e, d] = ORICH; M.bar([[0.92, 0.0165], [0.3, 0.019], [-0.55, 0.0185], [-0.73, 0.023]], WALNUT, 8); M.bar([[1.03, 0.012], [1.0, 0.027], [0.96, 0.027], [0.92, 0.021], [0.8, 0.0215]], m, 8); M.bar([[0.8, 0.026], [0.785, 0.026]], SUNGOLD, 8); grip(M, -0.1, 0.1, 0.0205, WINE, SUNGOLD); M.bar([[-0.47, 0.021], [-0.5, 0.032], [-0.53, 0.032], [-0.56, 0.021]], m, 8); M.bar([[-0.508, 0.0355], [-0.522, 0.0355]], SUNGOLD, 8);
    M.bar([[-0.61, 0.018], [-0.64, 0.027], [-0.72, 0.027], [-0.745, 0.018]], WALNUT, 8); mark(M, -0.68, 0.0265, 0.075); M.hoop(0.1, 0.0115, [0, 0, -0.68], 'x', m, 18, 5).hoop(0.1, 0.0095, [0, 0, -0.68], 'y', SUNGOLD, 18, 5).hoop(0.092, 0.0085, [0, 0, -0.68], 'z', SUNGOLD, 18, 5);
    crossed(M, (F, again) => { for (let i = 0; i < 9; i++) { if (again && i === 4) continue; const a = (i - 4) * 0.56, l = i % 2 ? 0.13 : 0.152, P = (r, b) => [Math.sin(a + b) * r, -0.68 - Math.cos(a + b) * r]; F.plate([P(0.103, -0.17), P(l, 0), P(0.103, 0.17)], P(0.12, 0), 0.0105, SUNGOLD, SUN_EDGE, 0.55); } }); return { len: 0.75, staff: true };
  },
  orichalcumwand(M) {
    const [m, e, d] = ORICH; M.bar([[0.05, 0.0125], [-0.1, 0.012], [-0.26, 0.0095], [-0.335, 0.0122], [-0.355, 0.008]], WALNUT, 8); grip(M, -0.06, 0.05, 0.0142, WINE, SUNGOLD); M.hoop(0.0185, 0.0062, [0, 0, 0.075], 'x', m, 10, 5); M.bar([[-0.095, 0.0125], [-0.075, 0.0245], [-0.062, 0.0245]], m, 8); M.bar([[-0.205, 0.0115], [-0.222, 0.0165], [-0.24, 0.0115]], SUNGOLD, 8);
    mark(M, -0.302, 0.012, 0.045); M.hoop(0.044, 0.0068, [0, 0, -0.302], 'x', m, 14, 5).hoop(0.044, 0.0052, [0, 0, -0.302], 'y', m, 14, 5); crossed(M, (F, again) => { for (let i = 0; i < 9; i++) { if (again && i === 4) continue; const a = (i - 4) * 0.56, l = i % 2 ? 0.066 : 0.085, P = (r, b) => [Math.sin(a + b) * r, -0.302 - Math.cos(a + b) * r]; F.plate([P(0.046, -0.17), P(l, 0), P(0.046, 0.17)], P(0.054, 0), 0.0062, SUNGOLD, SUN_EDGE, 0.55); } }); return { len: 0.37, wand: true };
  },
});
/* ADAMANT (Session 4015; his A of 28 Dec 2026, "one new metal with each island"). No fire softens it, so it is not forged but knapped, as flint is: broken to shape a flake at a time.
   So nothing of it is smooth or even. Every edge is a row of great teeth, each a flake lapping the last, its two sides never match, and where another metal would have a guard or a boss it has
   splinters. OG-019's dark green, pale where it is thin; whatever holds it together is black hide */
const ADAM = [0x2f6650, 0x8fd0ae, 0x1c4235], ADAM_MID = 0x43806a, PALE = 0xb6e8cc, TAR = 0x1f1b19, PINE = 0x2a211c;
/* one side of a knapped edge from z0 to z1: `n` flakes, each broad at its root and drawn in toward the point, then a step out to the next. `w(k)` how far out it stands, k 0 to 1; `from` a share of a flake it begins late by */
const flakes = (z0, z1, n, w, deep, from = 0) => { const P = [], l = (z1 - z0) / n; for (let i = from ? -1 : 0; i < n; i++) { const a = Math.max(0, i + from), b = Math.min(n, i + 1 + from); if (b <= a) continue; const cut = 1 - (a - (i + from)); P.push([z0 + l * a - 0.0015, w(a / n) - deep * (1 - cut)], [z0 + l * b, w(b / n) - deep]); } return P; };
/* what lies between two such sides: a stone lens, its ridge wandering, each flake's face a tone of its own */
function knapped(M, up, down, t, tip) {
  const end = [tip, 0], U = [...up, end], D = [...down, end], at = (L, z) => { for (let i = 1; i < L.length; i++) if (z >= L[i][0] || i === L.length - 1) { const a = L[i - 1], b = L[i], k = Math.min(1, Math.max(0, (a[0] - z) / (a[0] - b[0] || 1))); return a[1] + (b[1] - a[1]) * k; } };
  const Z = [...new Set([...U, ...D].map((q) => q[0]))].sort((a, b) => b - a), zt = Z[Z.length - 1], R = Z.map((z, i) => { const u = at(U, z), d = at(D, z), k = i % 3 === 1 ? 0.16 : i % 3 === 2 ? -0.13 : 0.04; return { z, u, d, y: (u - d) / 2 + (u + d) * 0.5 * k, x: Math.max(0.001, t * Math.min(1, (z - zt) / (Math.abs(zt) * 0.35) + 0.12) * (i % 2 ? 0.86 : 1.08)) }; });
  for (let i = 1; i < R.length; i++) {
    const a = R[i - 1], b = R[i], o = [0, (a.y + b.y) / 2, (a.z + b.z) / 2], hue = [ADAM[0], ADAM_MID, ADAM[0], ADAM[2]][(i * 7) % 4];
    for (const s of [1, -1]) for (const [h, g] of [['u', 1], ['d', -1]]) { const E = (q, k) => [s * (q.x * (1 - k) + 0.0008 * k), q.y + (g * q[h] - q.y) * k, q.z]; M.quad(E(a, 0), E(b, 0), E(b, 0.66), E(a, 0.66), g > 0 ? hue : ADAM[2], o); M.quad(E(a, 0.66), E(b, 0.66), E(b, 1), E(a, 1), g > 0 ? ADAM[1] : ADAM_MID, o); }
  }
  const a = R[0]; for (const [p, q] of [[[a.x, a.y, a.z], [0, a.u, a.z]], [[0, a.u, a.z], [-a.x, a.y, a.z]], [[-a.x, a.y, a.z], [0, -a.d, a.z]], [[0, -a.d, a.z], [a.x, a.y, a.z]]]) M.tri([0, a.y, a.z], p, q, ADAM[2], [0, a.y, a.z - 0.1]);
}
/* a splinter from one place to another, thickest a quarter of the way along, four faces of four tones */
function splinter(M, a, b, r, flat = 1) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length(), n = d.clone().normalize(), u = Math.abs(n.x) > 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0), v = n.clone().cross(u).normalize(); u.copy(v).cross(n);
  const ring = [[0, 0.62], [0.26, 1], [1, 0.02]].map(([k, w]) => [[1, 0], [0.15, 1], [-1, 0.1], [-0.1, -1]].map(([p, q]) => A.clone().addScaledVector(n, l * k).addScaledVector(u, p * w * r * flat).addScaledVector(v, q * w * r).toArray()));
  for (let j = 1; j < 3; j++) { const o = A.clone().addScaledVector(n, l * (j === 1 ? 0.13 : 0.6)).toArray(); for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; M.quad(ring[j - 1][i], ring[j - 1][k], ring[j][k], ring[j][i], j === 2 && i % 2 ? PALE : [ADAM[1], ADAM[0], ADAM_MID, ADAM[2]][i], o); } } const o = A.clone().addScaledVector(n, l * 0.1).toArray(); M.quad(...ring[0], ADAM[2], o);
}
/* an unworked lump of it, bound where it is held */
const lump = (M, r, at, k = 1, seed = 0) => { const g = new THREE.IcosahedronGeometry(r, 0), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), q = 0.82 + 0.34 * Math.abs(Math.sin(Math.round(x / r * 9) * 3.1 + Math.round(y / r * 9) * 5.7 + Math.round(z / r * 9) * 9.3 + seed)); P.setXYZ(i, x * q, y * q, z * q * k); } for (let i = 0; i < P.count; i += 3) { const c = [0, 1, 2].map((j) => [P.getX(i + j) + at[0], P.getY(i + j) + at[1], P.getZ(i + j) + at[2]]); M.tri(...c, [ADAM[0], ADAM_MID, ADAM[1], ADAM[2], ADAM[0]][(i / 3) % 5], at); } };
Object.assign(HELD, {
  adamantsword(M) {
    knapped(M, flakes(-0.095, -0.93, 5, (k) => 0.052 - 0.009 * k, 0.025), flakes(-0.095, -0.93, 5, (k) => 0.046 - 0.006 * k, 0.022, 0.5), 0.0105, -1.12);
    splinter(M, [0, 0.012, -0.082], [0, 0.128, -0.132], 0.0175); splinter(M, [0, -0.012, -0.082], [0, -0.104, -0.066], 0.0165); splinter(M, [0, -0.014, -0.09], [0, -0.066, -0.142], 0.0125); M.box(0.034, 0.052, 0.034, 0, 0, -0.084, TAR); grip(M, -0.068, 0.08, 0.0155, TAR, ADAM_MID); lump(M, 0.0245, [0, 0, 0.1], 1.3); return { len: 1.12 };
  },
  adamantdagger(M) {
    knapped(M, flakes(-0.08, -0.36, 3, (k) => 0.039 - 0.008 * k, 0.018), flakes(-0.08, -0.36, 3, (k) => 0.034 - 0.006 * k, 0.016, 0.5), 0.0085, -0.46);
    splinter(M, [0, 0.01, -0.07], [0, 0.074, -0.1], 0.0125); splinter(M, [0, -0.01, -0.07], [0, -0.058, -0.056], 0.0115); M.box(0.028, 0.042, 0.026, 0, 0, -0.07, TAR); grip(M, -0.058, 0.05, 0.0145, TAR, ADAM_MID); lump(M, 0.019, [0, 0, 0.064], 1.2, 2); return { len: 0.46 };
  },
  /* one flake the breadth of two hands, its bit a row of teeth, lashed through a split haft, and the spall it came off behind it */
  adamantaxe(M) {
    M.bar([[0.09, 0.02, 0.025], [0.0, 0.0155, 0.02], [-0.5, 0.0145, 0.0185], [-0.8, 0.0165, 0.021]], PINE, 6); grip(M, -0.07, 0.075, 0.0178, TAR, ADAM_MID); lump(M, 0.0215, [0, 0, 0.102], 1, 1);
    const c = [-0.13, -0.69], L = [[0.035, -0.655], [0.035, -0.735]], N = 5; for (let i = 0; i < N; i++) { const p = (k) => { const a = -1.12 + 2.24 * k, r = 0.158 + 0.03 * Math.cos(k * 5 + 1); return [a, r]; }, [a, r] = p(i / N), [b, q] = p((i + 1) / N); L.push([c[0] + 0.02 - Math.cos(a) * r, c[1] + Math.sin(a) * r], [c[0] + 0.02 - Math.cos(b - 0.02) * (q - 0.042), c[1] + Math.sin(b - 0.02) * (q - 0.042)]); }
    /* (the outline runs up the far side: the teeth from the point's end to the hand's) */
    M.plate(L, [-0.1, -0.69], 0.017, ADAM[0], ADAM[1], 0.58); for (const s of [1, -1]) for (const [y, z, w] of [[-0.1, -0.655, 0.026], [-0.12, -0.72, 0.022], [-0.075, -0.69, 0.018]]) M.tri([s * 0.0175, y, z - w], [s * 0.0175, y - w, z + w * 0.6], [s * 0.0195, y + w, z + w * 0.4], w > 0.024 ? ADAM_MID : ADAM[2], [0, y, z]);
    splinter(M, [0, 0.02, -0.68], [0, 0.135, -0.725], 0.0225); splinter(M, [0, 0.02, -0.7], [0, 0.082, -0.79], 0.0145); M.box(0.044, 0.056, 0.088, 0, 0, -0.692, TAR); for (const z of [-0.66, -0.69, -0.722]) M.box(0.049, 0.061, 0.009, 0, 0, z, 0x3a332c); return { len: 0.8 };
  },
  /* the core that all the rest was struck from, great corners and all */
  adamantmace(M) {
    M.bar([[0.08, 0.0165], [-0.4, 0.016], [-0.6, 0.019]], PINE, 7); grip(M, -0.08, 0.062, 0.0175, TAR, ADAM_MID); lump(M, 0.0215, [0, 0, 0.086], 1, 3); lump(M, 0.092, [0, 0, -0.655], 1.05, 1.4);
    for (const [a, z, l, r, dz] of [[0.4, -0.64, 0.182, 0.037, -0.05], [2.2, -0.675, 0.158, 0.034, 0.03], [3.7, -0.63, 0.172, 0.036, -0.03], [5.2, -0.68, 0.162, 0.034, -0.045]]) splinter(M, [Math.cos(a) * 0.04, Math.sin(a) * 0.04, z], [Math.cos(a) * l, Math.sin(a) * l, z + dz], r); splinter(M, [0.01, 0, -0.69], [0.012, -0.01, -0.79], 0.032); M.bar([[-0.53, 0.024], [-0.56, 0.032], [-0.6, 0.026]], TAR, 7); return { len: 0.74 };
  },
  adamantgreat(M) {
    knapped(M, flakes(-0.105, -1.27, 6, (k) => 0.069 - 0.009 * k, 0.032), flakes(-0.105, -1.27, 6, (k) => 0.062 - 0.007 * k, 0.029, 0.5), 0.0125, -1.5);
    splinter(M, [0, 0.014, -0.092], [0, 0.21, -0.168], 0.025); splinter(M, [0, -0.014, -0.092], [0, -0.176, -0.07], 0.0235); splinter(M, [0, -0.02, -0.1], [0, -0.11, -0.19], 0.0165); splinter(M, [0, 0.02, -0.09], [0, 0.1, -0.055], 0.0145); M.box(0.044, 0.07, 0.044, 0, 0, -0.094, TAR);
    grip(M, -0.072, 0.1, 0.0178, TAR, ADAM_MID); M.box(0.04, 0.046, 0.02, 0, 0, 0.113, 0x3a332c); grip(M, 0.124, 0.305, 0.0168, TAR, ADAM_MID); lump(M, 0.038, [0, 0, 0.336], 1.25, 2); return { len: 1.5, great: true };
  },
  /* black horn, with a row of teeth set along the back of each limb and a splinter past each nock */
  adamantbow(M) {
    stave(M, { tip: 0.66, back: 0.2, top: 0.76, curl: 0.06, outer: PINE, belly: TAR, nock: ADAM[2], stout: 1.25 }); const at = (y) => 0.2 * (y / 0.66) ** 2; M.box(0.044, 0.13, 0.05, 0, 0, 0, TAR);
    for (const s of [1, -1]) { for (const [y, l, r] of [[0.13, 0.115, 0.0215], [0.26, 0.105, 0.02], [0.38, 0.092, 0.018], [0.5, 0.08, 0.016], [0.61, 0.066, 0.014]]) { splinter(M, [0, s * (y - 0.02), at(y) + 0.004], [0, s * (y + l * 0.82), at(y) - l * 0.72], r, 0.8); M.box(0.04, 0.02, 0.044, 0, s * y, at(y), TAR); } splinter(M, [0, s * 0.73, 0.18], [0, s * 0.9, 0.085], 0.019); }
    return { len: 0, bow: true, tip: 0.66, back: 0.2 };
  },
  /* the head split in four, and a splinter wedged in each: no two of a length */
  adamantstaff(M) {
    M.bar([[0.92, 0.016], [0.3, 0.0185], [-0.55, 0.0185], [-0.62, 0.025]], PINE, 7); splinter(M, [0, 0, 0.88], [0, 0, 1.03], 0.0235); grip(M, -0.1, 0.1, 0.0205, TAR, ADAM_MID); M.bar([[-0.61, 0.019], [-0.64, 0.027], [-0.72, 0.027], [-0.745, 0.018]], WALNUT, 8); mark(M, -0.68, 0.0265, 0.075);
    for (const [a, l, o, r] of [[0.2, 0.98, 0.052, 0.022], [1.75, 0.87, 0.085, 0.02], [3.3, 0.92, 0.07, 0.021], [4.85, 0.8, 0.105, 0.019]]) { const c = Math.cos(a), n = Math.sin(a); splinter(M, [c * 0.022, n * 0.022, -0.53], [c * o * 0.98, n * o * 0.98, -0.665], r); splinter(M, [c * o * 0.82, n * o * 0.82, -0.62], [c * o, n * o, -l], r * 1.1); }
    for (const z of [-0.5, -0.545, -0.585]) M.bar([[z + 0.012, 0.029], [z - 0.012, 0.031]], TAR, 8); return { len: 0.75, staff: true };
  },
  adamantwand(M) {
    M.bar([[0.05, 0.0125], [-0.1, 0.012], [-0.24, 0.0105], [-0.335, 0.0122], [-0.355, 0.008]], PINE, 7); grip(M, -0.06, 0.05, 0.0142, TAR, ADAM_MID); lump(M, 0.0155, [0, 0, 0.066], 1.2, 1); mark(M, -0.302, 0.012, 0.045);
    for (const [a, l, o] of [[0.3, 0.435, 0.03], [2.4, 0.385, 0.046], [4.5, 0.405, 0.038]]) { const c = Math.cos(a), n = Math.sin(a); splinter(M, [c * 0.01, n * 0.01, -0.222], [c * o, n * o, -0.31], 0.0105); splinter(M, [c * o * 0.8, n * o * 0.8, -0.275], [c * o, n * o, -l], 0.0125); } for (const z of [-0.21, -0.235]) M.bar([[z + 0.007, 0.0165], [z - 0.007, 0.0175]], TAR, 7); return { len: 0.37, wand: true };
  },
  /* one flake as tall as an arm, struck off whole: its rim is the breaks, and its face the ripples that ran out from the blow */
  adamantshield(M) {
    const O = [[0.5, -0.05], [0.4, 0.075], [0.41, 0.17], [0.27, 0.2], [0.235, 0.3], [0.06, 0.27], [0.0, 0.335], [-0.14, 0.245], [-0.2, 0.275], [-0.31, 0.15], [-0.4, 0.165], [-0.56, 0.01], [-0.38, -0.075], [-0.36, -0.17], [-0.19, -0.18], [-0.13, -0.285], [0.02, -0.255], [0.09, -0.33], [0.24, -0.225], [0.31, -0.25], [0.37, -0.13]].map((q) => q.map((v) => v * 0.9)), n = O.length, c = [0.06, 0.03], P = (i, k, x) => [x, c[0] + (O[i % n][0] - c[0]) * k, c[1] + (O[i % n][1] - c[1]) * k], T = [ADAM[0], ADAM_MID, ADAM[2], ADAM[0], ADAM_MID];
    for (let i = 0; i < n; i++) { const w = (j, k) => k * (1 + 0.13 * Math.sin(j % n * 2.3)), o = [-9, 0, 0]; M.tri([0.1, ...c], P(i, w(i, 0.34), 0.088), P(i + 1, w(i + 1, 0.34), 0.088), T[(i + 1) % 5], o); M.quad(P(i, w(i, 0.34), 0.088), P(i + 1, w(i + 1, 0.34), 0.088), P(i + 1, w(i + 1, 0.76), 0.058), P(i, w(i, 0.76), 0.058), T[i % 5], o); M.quad(P(i, w(i, 0.76), 0.058), P(i + 1, w(i + 1, 0.76), 0.058), P(i + 1, 1, 0.012), P(i, 1, 0.012), i % 2 ? ADAM[1] : ADAM_MID, o); M.tri([0, ...c], P(i, 1, 0.01), P(i + 1, 1, 0.01), TAR, [9, 0, 0]); }
    M.box(0.022, 0.13, 0.03, -0.014, 0, 0, TAR); return { len: 0 };
  },
});
/* a held thing of this file's: its shape, its reach and what rig.js marks it with (`bow`, `great`, `staff`, `wand`), or
   nothing for a kind that is not here */
/* and what takes both hands and is no blade: a great axe and a maul in every metal (Session 4078) */
Object.assign(HELD, greatArms({ Shape, grip, turned, crescent, drum, wheel, feather, lump, splinter, BRONZE, MITHRIL, ORICH, ADAM, IRON: [IRON, IRON_EDGE, IRON_DARK], STEEL: [STEEL, STEEL_EDGE, STEEL_DARK], ASH, WALNUT, HIDE, OXHIDE, GILT, RED, NAVY, SILVER, BLUE, WINE, SUNGOLD, SUN_EDGE, ADAM_MID, TAR, PINE }));
export const GEAR_HELD = Object.keys(HELD);
export function gearHeld(kind) {
  if (!Object.hasOwn(HELD, kind)) return null;
  const M = new Shape(), { len, ...extra } = HELD[kind](M); return { geo: M.geometry(), len, extra };
}

// ---- what is worn. Each is laid on the body as rig.js makes it, in the space rig.js has set, under the piece's own tag
/* spec.helm 'hood': a hide hood drawn close round the face, its cowl over the shoulders, stitched along both edges in helmTrim */
export function gearHood(B, s, H, sh) {
  const c = s.helmC, t = s.helmTrim || c;
  /* one skin from the edge round the face back over the crown to a gather behind: a hoop at each station, sewn to the last.
     The first runs under the chin too, inside the cowl */
  const N = 20, hoop = ([z, rx, ry, y], col, g = 0) => { const at = B.pos.length / 3; for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, yy = y + Math.sin(a) * (ry - g); B.vert(Math.cos(a) * (rx - g), yy, z - (z < -0.05 ? Math.max(0, Math.sin(a)) * 0.012 : 0), col, yy < 1.6 ? ['chest', 0.6, 'head', 0.4] : H); } return at; };
  const sewn = (a, b) => { for (let i = 0; i < N; i++) { const k = (i + 1) % N; B.ind.push(a + i, a + k, b + i, a + k, b + k, b + i); } };
  const cut = [[-0.066, 0.091, 0.107, 1.668], [-0.03, 0.105, 0.131, 1.682], [0.015, 0.112, 0.142, 1.69], [0.06, 0.111, 0.139, 1.694], [0.1, 0.097, 0.119, 1.7], [0.135, 0.068, 0.082, 1.71], [0.15, 0.036, 0.044, 1.716], [0.158, 0.0005, 0.0035, 1.72]];
  const L = cut.map((q) => hoop(q, c)); for (let i = 1; i < L.length; i++) sewn(L[i - 1], L[i]);
  /* its inside, seen past the cheeks: dark, and turned the other way */
  const I = cut.map((q) => hoop(q, 0x14150f, 0.003)); for (let i = 1; i < I.length; i++) sewn(I[i], I[i - 1]);
  {
    /* and a roll of hide round that edge: rings square to the way it runs */
    const R = [], n = 6; for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, c0 = Math.cos(a), s0 = Math.sin(a), at = [c0 * 0.089, 1.668 + s0 * 0.103, -0.066 - Math.max(0, s0) * 0.012]; R.push(B.pos.length / 3); for (let j = 0; j < n; j++) { const q = (j / n) * Math.PI * 2, r = 0.0125 * Math.cos(q); B.vert(at[0] + c0 * r, at[1] + s0 * r, at[2] + Math.sin(q) * 0.0125, t, H); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n, m = (i + 1) % N, a = R[i] + j, b = R[i] + k, d = R[m] + j, e = R[m] + k; B.ind.push(a, d, b, b, d, e); }
  }
  B.tube([
    { p: [0, 1.592, 0.012], ru: 0.077, rv: 0.092, w: ['head', 0.5, 'chest', 0.5], c }, { p: [0, 1.525, 0.01], ru: 0.17 * sh, rv: 0.13, w: ['chest', 1], c },
    { p: [0, 1.452, 0.006], ru: 0.212 * sh, rv: 0.148, w: ['chest', 1], c }, { p: [0, 1.45, 0.006], ru: 0.216 * sh, rv: 0.152, w: ['chest', 1], c: t }, { p: [0, 1.432, 0.006], ru: 0.216 * sh, rv: 0.152, w: ['chest', 1], c: t },
  ], { seg: 14, cap: false });
}
/* spec.gauntletPlate: a steel gauntlet's own: a bell to the forearm with a bright lip, and three plates over the back of
   the hand. spec.gauntletFold: a soft glove's: its cuff turned back in that colour, and a strap */
export function gearHand(B, s, x, S, k) {
  const o = Math.sign(x), p = s.gauntletPlate, f = s.gauntletFold, hw = ['hand' + S, 1], fw = ['fore' + S, 1], ring = (y, r, c) => ({ p: [x, y, 0], ru: r * k, rv: r * 1.04 * k, w: fw, c });
  if (p) {
    B.tube([ring(1.075, 0.068, p), ring(1.062, 0.069, p), ring(1.058, 0.066, s.gauntlet), ring(1.0, 0.053, s.gauntlet), ring(0.955, 0.047, s.gauntlet)], { seg: 10, cap: false });
    [[0.878, 0.034, 0.0165], [0.848, 0.036, 0.016], [0.818, 0.034, 0.0145]].forEach(([y, d, w], i) => B.box([x + o * (0.016 - i * 0.001), y, -0.004], [0.0085, w, d], i % 2 ? s.gauntlet : p, hw));
    B.tube([ring(0.935, 0.05, p), ring(0.92, 0.05, p)], { seg: 10, cap: false });
  }
  if (f) { B.tube([ring(0.945, 0.062, f), ring(0.985, 0.066, f), ring(1.0, 0.066, f), ring(1.004, 0.054, f)], { seg: 10, cap: false }); B.tube([ring(0.918, 0.043, f), ring(0.908, 0.043, f)], { seg: 8, cap: false }); }
}
/* spec.greavesPlate: a keel down the shin and a wing outside the knee. spec.bootFold: a tall soft boot in place of a greave:
   its top turned down in that colour, a strap over the instep, and no plate at the knee (rig.js leaves the cop off) */
export function gearLeg(B, s, x, S, k) {
  const o = Math.sign(x), p = s.greavesPlate, f = s.bootFold, sw = ['shin' + S, 1], kw = ['thigh' + S, 0.5, 'shin' + S, 0.5], ring = (y, r, c) => ({ p: [x, y, 0.002], ru: r * k, rv: r * 1.06 * k, w: sw, c });
  if (p) {
    for (const [y, z, h] of [[0.42, -0.071, 0.05], [0.32, -0.062, 0.055], [0.21, -0.052, 0.055]]) B.box([x, y, z * k], [0.007, h, 0.008], p, sw);
    B.ellipsoid([x + o * 0.052 * k, 0.525, -0.004], [0.014, 0.052, 0.05], p, kw, { ws: 8, hs: 5 }); B.tube([ring(0.488, 0.073, p), ring(0.472, 0.074, p)], { seg: 10, cap: false }); B.tube([ring(0.14, 0.052, p), ring(0.126, 0.053, p)], { seg: 10, cap: false });
  }
  if (f) { B.tube([ring(0.492, 0.066, f), ring(0.488, 0.077, f), ring(0.425, 0.081, f), ring(0.42, 0.072, f)], { seg: 10, cap: false }); for (const y of [0.3, 0.15]) B.tube([ring(y + 0.008, y > 0.2 ? 0.063 : 0.053, f), ring(y - 0.008, y > 0.2 ? 0.063 : 0.053, f)], { seg: 8, cap: false }); }
}
/* spec.coat: a long hide coat's own, over the body rig.js has made in `armour`: skirts to the knee hemmed in that colour,
   an edge down the front, a strap across, and studs in rows on the chest and the back */
export function gearCoat(B, s, k, sh) {
  const t = s.coat, a = s.armour, side = (h, q) => (c) => (Math.abs(c) < 0.3 ? ['hips', h, 'thighR', q / 2, 'thighL', q / 2] : c > 0 ? ['hips', h, 'thighR', q] : ['hips', h, 'thighL', q]);
  B.tube([
    { p: [0, 0.9, 0], ru: 0.206 * k, rv: 0.156 * k, w: side(0.7, 0.3), c: a }, { p: [0, 0.74, 0], ru: 0.24 * k, rv: 0.18 * k, w: side(0.35, 0.65), c: a },
    { p: [0, 0.6, 0], ru: 0.25 * k, rv: 0.194 * k, w: side(0.2, 0.8), c: a }, { p: [0, 0.598, 0], ru: 0.254 * k, rv: 0.198 * k, w: side(0.2, 0.8), c: t }, { p: [0, 0.568, 0], ru: 0.254 * k, rv: 0.198 * k, w: side(0.2, 0.8), c: t },
  ], { seg: 16, cap: false });
  /* the body's half breadth and depth at a height, as rig.js's torso has them */
  const R = [[1.0, 0.156, 0.11], [1.07, 0.14, 0.1], [1.16, 0.146, 0.104], [1.26, 0.168 * sh, 0.118], [1.36, 0.186 * sh, 0.128], [1.43, 0.18 * sh, 0.12]];
  const at = (y, x, f) => { let i = 1; while (i < R.length - 1 && R[i][0] < y) i++; const A = R[i - 1], C = R[i], u = (y - A[0]) / (C[0] - A[0]), ru = (A[1] + (C[1] - A[1]) * u) * k, rv = (A[2] + (C[2] - A[2]) * u) * k; return f * rv * Math.sqrt(Math.max(0, 1 - (x / ru) ** 2)); }, w = (y) => (y > 1.26 ? ['chest', 1] : ['spine', 0.7, 'chest', 0.3]);
  for (const f of [-1, 1]) for (const y of [1.16, 1.24, 1.32, 1.4]) for (const x of [-0.125, -0.075, 0.075, 0.125]) { const z = at(y, x, f); B.ellipsoid([x, y, z + f * 0.001], [0.0095, 0.0095, 0.007], t, w(y), { ws: 5, hs: 3 }); }
  for (let y = 1.1; y < 1.46; y += 0.05) B.box([0.012, y, at(Math.min(y, 1.42), 0.012, -1) - 0.002], [0.008, 0.026, 0.005], t, w(y));
  for (const f of [-1, 1]) B.tube(Array.from({ length: 9 }, (_, i) => { const u = i / 8, x = -0.135 + 0.26 * u, y = 1.1 + 0.33 * u; return { p: [x, y, at(y, x, f) + f * 0.002], ru: 0.02, rv: 0.007, w: w(y), c: s.leather }; }), { seg: 6, u: [0.786, -0.619, 0], v: [0, 0, 1] });
}
