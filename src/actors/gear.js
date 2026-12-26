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
const IRON = 0x868b93, IRON_EDGE = 0xb4bac2, IRON_DARK = 0x484c53, STEEL = 0xdfe6ee, STEEL_EDGE = 0xf4f8fc, STEEL_DARK = 0x98a2ae;
const ASH = 0x8a6a42, ASH_OIL = 0x5e452c, WALNUT = 0x3e2a1a, HIDE = 0x2a1c12, OXHIDE = 0x5a2a1e, GILT = 0xb8923e, MARK = 0xf1e6b8;

/* what the shapes are made with: triangles gathered as they come, each turned to face away from a point inside the part */
class Shape {
  constructor() { this.pos = []; this.col = []; }
  tri(a, b, c, hex, from) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * nx + ny * ny + nz * nz < 1e-16) return;
    const out = nx * ((a[0] + b[0] + c[0]) / 3 - from[0]) + ny * ((a[1] + b[1] + c[1]) / 3 - from[1]) + nz * ((a[2] + b[2] + c[2]) / 3 - from[2]);
    this.pos.push(...a, ...(out < 0 ? c : b), ...(out < 0 ? b : c)); const q = new THREE.Color(hex); for (let i = 0; i < 3; i++) this.col.push(q.r, q.g, q.b);
  }
  quad(a, b, c, d, hex, from) { this.tri(a, b, c, hex, from); this.tri(a, c, d, hex, from); }
  // one of three's own shapes, in one colour
  add(g, hex) { const q = new THREE.Color(hex), s = g.index ? g.toNonIndexed() : g, p = s.attributes.position; for (let i = 0; i < p.count; i++) { this.pos.push(p.getX(i), p.getY(i), p.getZ(i)); this.col.push(q.r, q.g, q.b); } return this; }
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
  const R = [[-0.095, 0.026, 0.026, 0.0068], [-0.17, 0.0265, 0.0245, 0.0068], [-0.215, 0.024, 0.026, 0.0066], [-0.235, 0.0165, 0.0255, 0.0066], [-0.255, 0.0245, 0.0265, 0.0066], [-0.35, 0.0255, 0.0225, 0.0062], [-0.42, 0.022, 0.0245, 0.0062], [-0.455, 0.0235, 0.0145, 0.006], [-0.485, 0.024, 0.0235, 0.006], [-0.57, 0.0205, 0.0235, 0.0058], [-0.6, 0.0125, 0.0225, 0.0056], [-0.63, 0.021, 0.0215, 0.0056], [-0.71, 0.0215, 0.0175, 0.0054], [-0.755, 0.018, 0.0195, 0.0052], [-0.81, 0.0145, 0.0125, 0.0046], [-0.88, 0.002, 0.0035, 0.0015]];
  const flat = [0x6a5c50, 0x6d4f3b, 0x625850, 0x74503a, 0x6a5c50, 0x5e5249, 0x704c38], rim = [0x857b70, 0x786756, 0x8b8176, 0x6f5c4c];
  const sec = ([z, u, d, t]) => [[0, u, z], [t, u * 0.4, z], [t * 0.55, 0, z], [t, -d * 0.4, z], [0, -d, z], [-t, -d * 0.4, z], [-t * 0.55, 0, z], [-t, u * 0.4, z]];
  for (let j = 1; j < R.length; j++) { const A = sec(R[j - 1]), B = sec(R[j]), o = [0, 0, (R[j][0] + R[j - 1][0]) / 2]; for (let i = 0; i < 8; i++) { const k = (i + 1) % 8, edge = i === 0 || i === 3 || i === 4 || i === 7; M.quad(A[i], A[k], B[k], B[i], edge ? rim[(j * 3 + i) % 4] : flat[(j * 5 + i * 3) % 7], o); } }
}

const HELD = {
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
  /* seven steel flanges, each drawn to a point, on a steel haft */
  steelmace(M) {
    M.bar([[0.08, 0.013], [-0.4, 0.0135], [-0.56, 0.018]], STEEL_DARK, 8); grip(M, -0.08, 0.07, 0.0165, OXHIDE, GILT); M.bar([[0.115, 0.012], [0.098, 0.027], [0.075, 0.02]], STEEL, 8); M.bar([[-0.09, 0.024], [-0.105, 0.024]], GILT, 8);
    M.bar([[-0.545, 0.022], [-0.565, 0.03], [-0.585, 0.022]], GILT, 8); M.bar([[-0.57, 0.024], [-0.74, 0.024], [-0.765, 0.016], [-0.81, 0.002]], STEEL_DARK, 8);
    const F = new Shape(); F.plate([[0.01, -0.575], [0.01, -0.745], [0.06, -0.725], [0.106, -0.655], [0.05, -0.6]], [0.045, -0.663], 0.0075, STEEL, STEEL_EDGE, 0.7);
    for (let i = 0; i < 7; i++) { const g = F.geometry(); g.rotateZ(i * Math.PI * 2 / 7); M.add(g, STEEL); for (let j = 0; j < F.col.length; j++) M.col[M.col.length - F.col.length + j] = F.col[j]; }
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
/* a held thing of this file's: its shape, its reach and what rig.js marks it with (`bow`, `great`, `staff`, `wand`), or
   nothing for a kind that is not here */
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
