/* global THREE */
// The bodies of the wood's small life that are moved one by one (render/wildlife.js): a heron, an owl, a woodpigeon and
// a squirrel, each one draw however many there are (Session 3513; they were in wildlife.js). None has bones. A body is
// built in pieces, and each piece is laid three times: as it lies in flight (or, for the squirrel, running), which is
// the drawn position; at rest (`aRest`: standing, perched, sat up); and in a third pose of the kind's own (`aAlt`: the
// heron's strike). The shader goes between them by what each one is doing:
//   aPose   flap (where the wings are in their beat), spread (0 at rest, 1 in flight), alt (0 to 1 toward the third
//           pose), tuck (the same as spread for the parts marked late: a heron's neck and legs, which are still out
//           and down when its wings are already beating)
//   aAct    step (where its legs are in a walking step), stride (how much of a step: 0 standing), turn (its head's,
//           about `pivot`, at rest)
// and a vertex knows what it is part of (`aPart`: late or not; which leg and how far down it; how much of the head).
import { lambert, mergeGeos, paint } from './shared.js';
import { clamp } from '../core/util.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), H = Math.PI / 2;
export const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(sx, sy, sz));
const ball = (rx, ry, rz, ws = 7, hs = 5) => new THREE.SphereGeometry(1, ws, hs).scale(rx, ry, rz);
const rod = (r0, r1, len = 1, n = 5) => new THREE.CylinderGeometry(r0, r1, len, n);
/* the matrix that lays a shape made a unit long up its y from a to b ([x, y, z] each), as wide as it was made times k */
function along(a, b, k = 1, kz = k) {
  const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length() || 1e-4;
  return new THREE.Matrix4().compose(V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new THREE.Quaternion().setFromUnitVectors(UP, d.multiplyScalar(1 / len)), V(k, len, kz));
}
/* a flat shape in the plane of the wings from points [x, z], its face up */
function plate(pts) {
  const pos = [], up = (pts[1][1] - pts[0][1]) * (pts[2][0] - pts[0][0]) - (pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) > 0, P = up ? pts : [...pts].reverse();
  for (let i = 1; i < P.length - 1; i++) pos.push(P[0][0], 0, P[0][1], P[i][0], 0, P[i][1], P[i + 1][0], 0, P[i + 1][1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return g;
}
/* One piece in its poses. o: `alt`, its third pose (else its rest); `root`, for a wing, where along x it leaves the
   body; `late`; `leg: { side, hip }`, a leg, which steps from its hip's height down; `head`, how much it turns */
let LIFT = 0;   /* how high a kind's body is carried when it stands: its flying pose is laid at that height too, so that going from one to the other moves nothing but the bird */
function piece(g, hex, rest, fly, o = {}) {
  if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv');
  const a = g.clone().applyMatrix4(fly).translate(0, LIFT, 0), b = g.clone().applyMatrix4(rest), c = o.alt ? g.clone().applyMatrix4(o.alt) : b, n = a.attributes.position.count;
  const w = new Float32Array(n), part = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    if (o.root !== undefined) { const x = a.attributes.position.getX(i); w[i] = Math.sign(x) * Math.max(1e-4, Math.abs(x) - o.root); }
    part[i * 3] = o.late ? 1 : 0;
    if (o.leg) part[i * 3 + 1] = o.leg.side * clamp(1 - b.attributes.position.getY(i) / o.leg.hip, 0.001, 1);
    part[i * 3 + 2] = o.head || 0;
  }
  paint(a, hex);
  a.setAttribute('aRest', b.attributes.position.clone()); a.setAttribute('aRestN', b.attributes.normal.clone()); a.setAttribute('aAlt', c.attributes.position.clone());
  a.setAttribute('aWing', new THREE.BufferAttribute(w, 1)); a.setAttribute('aPart', new THREE.BufferAttribute(part, 3));
  return a;
}
/* A wing of side `sd`, in strips from the body out: each [how far out it ends (0 to 1), the colour of its leading
   half, of its trailing half]. `lead` and `trail` are [how much of the chord, to what power] the edges come in toward
   the tip (a low power is a pointed wing, a high one a blunt one); `bow` is how far the tip hangs below the root on a
   set wing. At rest it is folded: `fold` of its length along `rest.along`, `deep` of its breadth along `rest.chord`
   (both for the +x side, mirrored for the other), from the shoulder at `rest.at` */
function wing(sd, o) {
  const { root, span, chord, y = 0, strips, cut = 0.45, bow = 0, lead = [0.3, 2], trail = [0.42, 1.6], rest, alt } = o, out = [];
  const t = (x) => (x - root) / (span - root), zl = (x) => -chord * 0.5 + chord * lead[0] * t(x) ** lead[1], zt = (x) => chord * 0.5 - chord * trail[0] * t(x) ** trail[1], zm = (x) => zl(x) + (zt(x) - zl(x)) * cut;
  const fold = (R) => { const X = V(R.along[0] * sd, R.along[1], R.along[2]), Z = V(R.chord[0] * sd, R.chord[1], R.chord[2]), Y = Z.clone().cross(X).multiplyScalar(sd); return new THREE.Matrix4().makeBasis(X.multiplyScalar(sd * (R.fold ?? 0.5)), Y, Z.multiplyScalar(R.deep ?? R.fold ?? 0.5)).setPosition(sd * R.at[0], R.at[1], R.at[2]).multiply(new THREE.Matrix4().makeTranslation(-sd * root, 0, 0)); };
  const F = fold(rest), F2 = rest.trail ? fold({ ...rest, deep: (rest.deep ?? rest.fold ?? 0.5) * rest.trail }) : F, fly = mat4(0, y, 0);   /* `rest.trail`: how much of its breadth the trailing half keeps folded, where the flight feathers slide under the coverts */
  let x0 = root;
  for (const [to, cl, ct] of strips) {
    const x1 = root + (span - root) * to, N = 2;
    for (let k = 0; k < N; k++) {
      const a = x0 + (x1 - x0) * k / N, b = x0 + (x1 - x0) * (k + 1) / N;
      for (const [za, zb, hex, Fo] of [[zl, zm, cl, F], [zm, zt, ct ?? cl, F2]]) {
        const g = piece(plate([[sd * a, za(a)], [sd * b, za(b)], [sd * b, zb(b)], [sd * a, zb(a)]]), hex, Fo, fly, { root, alt: alt ? alt.clone().multiply(Fo) : null });
        if (rest.taper) {   /* folded, it narrows to a point at its tip: each corner laid by hand, not by the piece's one matrix */
          const P = g.attributes.position, R = g.attributes.aRest, Al = g.attributes.aAlt, v = new THREE.Vector3(), zc = rest.taperTo ?? 0;
          for (let i = 0; i < P.count; i++) { const x = P.getX(i), k = 1 - rest.taper * t(Math.abs(x)) ** 1.3; v.set(x, 0, zc + (P.getZ(i) - zc) * k).applyMatrix4(Fo); R.setXYZ(i, v.x, v.y, v.z); if (alt) v.applyMatrix4(alt); Al.setXYZ(i, v.x, v.y, v.z); }
        }
        if (bow) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) - bow * t(Math.abs(P.getX(i))) ** 2); }
        out.push(g);
      }
    }
    x0 = x1;
  }
  return out;
}
/* pieces along a line of points that differs by pose: a neck, a tail. `shape(i, n)` makes the i-th of n lengths, a
   unit long up its y; `at.rest`, `at.fly` and `at.alt` are the points */
function chain(at, shape, hexOf, o = {}) {
  const n = at.rest.length - 1, out = [];
  for (let i = 0; i < n; i++) out.push(piece(shape(i, n), typeof hexOf === 'function' ? hexOf(i, n) : hexOf, along(at.rest[i], at.rest[i + 1]), along(at.fly[i], at.fly[i + 1]), { ...o, alt: at.alt ? along(at.alt[i], at.alt[i + 1]) : undefined, head: o.headOf ? o.headOf(i, n) : o.head }));
  return out;
}
const yz = (pts) => pts.map(([y, z]) => [0, y, z]);

/* A grey heron. Standing it is 0.98 m to the crown, its neck in an S; in flight the neck is folded back onto the
   shoulders and the legs trail out behind, on broad bowed wings 1.8 m across; and striking, the whole bird tips
   forward and the neck goes out straight to the water at its feet. Its head turns at rest (`pivot`) */
export function heronGeo() {
  LIFT = 0.68;
  const grey = 0x8a95a0, back = 0x6f7a86, pale = 0xe6e8e3, slate = 0x2a2f37, bill = 0xe2a52c, leg = 0x8a8160, black = 0x15171b;
  /* striking, everything above the hips goes over forward about them */
  const hip = [0, 0.58, 0.06], tipM = new THREE.Matrix4().makeTranslation(hip[0], hip[1], hip[2]).multiply(new THREE.Matrix4().makeRotationX(-0.5)).multiply(new THREE.Matrix4().makeTranslation(-hip[0], -hip[1], -hip[2]));
  const tip = (m) => tipM.clone().multiply(m), tipP = (p) => { const v = V(p[0], p[1], p[2]).applyMatrix4(tipM); return [v.x, v.y, v.z]; };
  const body = (g, hex, rest, fly, o = {}) => piece(g, hex, rest, fly, { ...o, alt: tip(rest) });
  const P = [
    body(ball(0.092, 0.092, 0.23, 12, 8), back, mat4(0, 0.68, 0.03, 0.72), mat4(0, 0, 0.03)),
    body(ball(0.08, 0.074, 0.19, 10, 6), pale, mat4(0, 0.655, -0.01, 0.72), mat4(0, -0.03, -0.01)),                 // the belly and breast
    body(ball(0.012, 0.03, 0.05, 5, 3), black, mat4(0.07, 0.775, -0.1, 0.72), mat4(0.075, 0.02, -0.15)),          // a black patch at each shoulder
    body(ball(0.012, 0.03, 0.05, 5, 3), black, mat4(-0.07, 0.775, -0.1, 0.72), mat4(-0.075, 0.02, -0.15)),
    body(ball(0.055, 0.016, 0.1, 6, 3), back, mat4(0, 0.5, 0.2, 0.9), mat4(0, 0.005, 0.3)),                        // the tail
  ];
  /* long plumes hung from the breast */
  for (const [x, l] of [[0, 0.21], [0.02, 0.17], [-0.02, 0.17]]) P.push(body(rod(0.003, 0.012, 1, 4), pale, along([x, 0.8, -0.165], [x * 1.3, 0.8 - l, -0.175]), along([x, -0.04, -0.2], [x * 1.4, -0.07, -0.2 + l * 0.8])));
  /* the neck: seven lengths along an S at rest, drawn back in a fold in flight, out straight in a strike */
  const base = [0.78, -0.12], rest = yz([base, [0.86, -0.2], [0.925, -0.225], [0.985, -0.19], [1.04, -0.14], [1.1, -0.12], [1.15, -0.135], [1.18, -0.16]]);
  const fly = yz([[0.02, -0.2], [0.0, -0.27], [-0.02, -0.32], [0.01, -0.355], [0.055, -0.33], [0.075, -0.28], [0.095, -0.29], [0.105, -0.32]]);
  const b0 = tipP([0, base[0], base[1]]), h1 = [0, 0.36, -0.6], alt = rest.map((_, i) => { const k = i / 7; return [0, b0[1] + (h1[1] - b0[1]) * k + Math.sin(k * Math.PI) * 0.03, b0[2] + (h1[2] - b0[2]) * k]; });
  const nr = (i) => 0.044 - i * 0.0032;
  P.push(...chain({ rest, fly, alt }, (i) => rod(nr(i + 1), nr(i), 1, 6), (i) => (i < 2 ? grey : pale), { late: true, headOf: (i, n) => Math.max(0, (i - 3) / (n - 3)) * 0.8 }));
  for (let i = 1; i < 7; i++) P.push(piece(ball(nr(i) * 1.02, nr(i) * 1.02, nr(i) * 1.02, 6, 4), i < 3 ? grey : pale, mat4(...rest[i]), mat4(...fly[i]), { late: true, alt: mat4(...alt[i]), head: Math.max(0, (i - 3) / 4) * 0.8 }));
  /* the head, its black stripe and plumes, the eye and the long bill */
  const head = (g, hex, r, f, a) => piece(g, hex, mat4(...r), mat4(...f), { late: true, head: 1, alt: mat4(...a) }), sa = -0.85;
  P.push(
    head(ball(0.034, 0.036, 0.06, 7, 5), pale, [0, 1.195, -0.19], [0, 0.11, -0.35], [0, 0.34, -0.62, sa]),
    head(ball(0.012, 0.014, 0.05, 5, 3), black, [0.026, 1.215, -0.17], [0.026, 0.13, -0.33], [0.026, 0.365, -0.6, sa]),
    head(ball(0.012, 0.014, 0.05, 5, 3), black, [-0.026, 1.215, -0.17], [-0.026, 0.13, -0.33], [-0.026, 0.365, -0.6, sa]),
    head(rod(0.002, 0.007, 0.15, 3), black, [0.012, 1.19, -0.07, H + 0.25], [0.012, 0.125, -0.24, H], [0.012, 0.42, -0.53, H + sa + 0.2]),
    head(rod(0.002, 0.007, 0.13, 3), black, [-0.012, 1.2, -0.08, H + 0.1], [-0.012, 0.13, -0.25, H], [-0.012, 0.425, -0.54, H + sa + 0.1]),
    head(ball(0.008, 0.008, 0.008, 5, 3), 0xf0d040, [0.031, 1.2, -0.215], [0.031, 0.115, -0.375], [0.031, 0.325, -0.645, sa]),
    head(ball(0.008, 0.008, 0.008, 5, 3), 0xf0d040, [-0.031, 1.2, -0.215], [-0.031, 0.115, -0.375], [-0.031, 0.325, -0.645, sa]),
    head(new THREE.ConeGeometry(0.018, 0.17, 5), bill, [0, 1.185, -0.325, -H + 0.08], [0, 0.1, -0.485, -H], [0, 0.24, -0.72, -H + sa]),
  );
  for (const sd of [1, -1]) {
    /* a leg: the feathered shank, the long bare one below the joint, and the toes. In flight they lie out straight behind */
    const x = sd * 0.045, L = { late: true, leg: { side: sd, hip: 0.56 } }, fx = sd * 0.028;
    P.push(piece(rod(0.022, 0.012, 1, 5), grey, along([x, 0.34, 0.085], [x, 0.58, 0.05]), along([fx, -0.03, 0.42], [fx, -0.02, 0.2]), L));
    P.push(piece(rod(0.01, 0.009, 1, 4), leg, along([x, 0.01, 0.05], [x, 0.34, 0.085]), along([fx, -0.035, 0.8], [fx, -0.03, 0.42]), L));
    for (const [tx, tz] of [[0, -0.085], [0.045, -0.06], [-0.045, -0.06], [0, 0.04]]) P.push(piece(rod(0.004, 0.007, 1, 3), leg, along([x, 0.012, 0.05], [x + tx, 0.006, 0.05 + tz]), along([fx, -0.035, 0.8], [fx + tx * 0.3, -0.04, 0.8 + Math.abs(tz) * 1.1]), L));
    P.push(...wing(sd, { root: 0.07, span: 0.92, chord: 0.38, y: 0.03, bow: 0.12, cut: 0.42, lead: [0.2, 2.2], trail: [0.3, 2.6], strips: [[0.3, grey, slate], [0.62, grey, slate], [0.85, back, slate], [1, slate, slate]],
      rest: { at: [0.088, 0.805, -0.085], along: [-0.1, -0.74, 0.66], chord: [0.22, -0.64, -0.73], fold: 0.46, deep: 0.4, trail: 0.55, taper: 0.93, taperTo: 0.1 }, alt: tipM }));
  }
  const g = mergeGeos(P); g.userData.pivot = [0, 0, -0.14];
  return g;
}

/* A tawny owl: a great round head with a face, no neck, a barrel of a body, and broad blunt wings a metre across. On
   a bough it sits upright with its wings shut and its head turns; flying, it glides on set wings */
export function owlGeo() {
  LIFT = 0.17;
  const buff = 0xb89872, brown = 0x7a5c3c, bar = 0x5a4028, pale = 0xe8dcc0, disc = 0xd9c8a4, rim = 0x4a3524, dark = 0x0c0a08, beak = 0xc9b25a, U = -H;
  const hd = (g, hex, r, f) => piece(g, hex, mat4(...r), mat4(...f), { head: 1 });
  const P = [
    piece(ball(0.092, 0.09, 0.15, 9, 6), brown, mat4(0, 0.17, 0.005, U + 0.12), mat4(0, 0, 0.03)),
    piece(ball(0.082, 0.075, 0.13, 8, 5), pale, mat4(0, 0.17, -0.02, U + 0.12), mat4(0, -0.03, 0.02)),            // the breast, pale and streaked
    piece(ball(0.07, 0.014, 0.1, 6, 3), bar, mat4(0, 0.02, 0.085, U + 0.25), mat4(0, 0, 0.22)),                   // the tail
    piece(ball(0.07, 0.01, 0.03, 6, 3), buff, mat4(0, -0.035, 0.1, U + 0.25), mat4(0, 0, 0.3)),
    hd(ball(0.1, 0.096, 0.095, 10, 7), brown, [0, 0.355, -0.005], [0, 0.03, -0.14]),
    hd(ball(0.086, 0.086, 0.03, 10, 4), rim, [0, 0.355, -0.072], [0, 0.03, -0.207]),                              // the face: a dark rim,
    hd(ball(0.052, 0.062, 0.028, 8, 4), disc, [0.036, 0.36, -0.084], [0.036, 0.035, -0.219]),                     // and two pale discs within it
    hd(ball(0.052, 0.062, 0.028, 8, 4), disc, [-0.036, 0.36, -0.084], [-0.036, 0.035, -0.219]),
    hd(ball(0.021, 0.023, 0.012, 7, 4), dark, [0.036, 0.368, -0.108], [0.036, 0.043, -0.243]),
    hd(ball(0.021, 0.023, 0.012, 7, 4), dark, [-0.036, 0.368, -0.108], [-0.036, 0.043, -0.243]),
    hd(new THREE.ConeGeometry(0.013, 0.04, 4), beak, [0, 0.335, -0.112, -2.6], [0, 0.01, -0.247, -2.6]),
  ];
  /* streaks down the breast */
  for (const [x, y] of [[0, 0.24], [0.035, 0.2], [-0.035, 0.2], [0.018, 0.14], [-0.018, 0.14], [0.045, 0.12], [-0.045, 0.12]]) P.push(piece(ball(0.006, 0.022, 0.006, 4, 3), bar, mat4(x, y, -0.092 + Math.abs(x) * 0.25), mat4(x, -0.1 + Math.abs(x) * 0.25, -0.06 + (0.24 - y))));
  for (const sd of [1, -1]) {
    P.push(piece(ball(0.02, 0.018, 0.03, 5, 3), beak, mat4(sd * 0.03, 0.012, -0.02), mat4(sd * 0.03, -0.085, 0.1)));   // the feet
    P.push(...wing(sd, { root: 0.07, span: 0.5, chord: 0.3, y: 0.03, bow: 0.035, cut: 0.5, lead: [0.16, 3], trail: [0.2, 4], strips: [[0.22, brown, brown], [0.36, buff, buff], [0.54, brown, bar], [0.66, buff, buff], [0.82, brown, bar], [0.91, buff, buff], [1, bar, bar]],
      rest: { at: [0.082, 0.3, -0.01], along: [0, -0.97, 0.24], chord: [0, 0.24, 0.97], fold: 0.62, deep: 0.5 } }));
  }
  const g = mergeGeos(P); g.userData.pivot = [0, 0, 0];
  return g;
}

/* (`K`: other colours and another wing make a gull, a rook or a dove of it: render/perched.js) */
/* a woodpigeon: plump and grey, a small head, a white patch on the neck with green behind it, a pink breast, a white
   bar across the wing and a dark band at the end of the tail */
export function pigeonGeo(K = {}) {
  LIFT = 0.15;
  const { grey = 0x858f99, blue = 0x74819a, pink = 0xa98890, white = 0xf0f0ec, dark = 0x2b2f35, green = 0x3f7a5a, band = dark, bill = 0xd9892c, long = 1, eye = 0xe8d46a, foot = 0xb9504a, span = 0.4, chord = 0.18, tip = dark, bar = white, back = grey } = K, HD = { head: 1 };
  const P = [
    piece(ball(0.078, 0.074, 0.14, 9, 6), grey, mat4(0, 0.15, 0.01, 0.45), mat4(0, 0, 0.01)),
    piece(ball(0.07, 0.064, 0.09, 7, 5), pink, mat4(0, 0.165, -0.055, 0.45), mat4(0, -0.012, -0.06)),
    piece(ball(0.038, 0.05, 0.04, 6, 4), blue, mat4(0, 0.245, -0.085, -0.2), mat4(0, 0.02, -0.13, -H + 0.3)),      // the neck
    piece(ball(0.036, 0.036, 0.044, 7, 5), blue, mat4(0, 0.295, -0.105), mat4(0, 0.032, -0.175), HD),
    piece(new THREE.ConeGeometry(0.01 * Math.sqrt(long), 0.04 * long, 4), bill, mat4(0, 0.288, -0.142 - 0.02 * long, -H), mat4(0, 0.025, -0.212 - 0.02 * long, -H), HD),
    piece(ball(0.05, 0.011, 0.07, 6, 3), grey, mat4(0, 0.095, 0.13, 0.3), mat4(0, 0, 0.17)),                       // the tail, and the dark band at its end
    piece(ball(0.05, 0.011, 0.035, 6, 3), band, mat4(0, 0.07, 0.19, 0.3), mat4(0, 0, 0.235)),
  ];
  for (const sd of [1, -1]) {
    P.push(piece(ball(0.004, 0.006, 0.006, 4, 3), eye, mat4(sd * 0.03, 0.303, -0.128), mat4(sd * 0.03, 0.04, -0.198), HD));
    P.push(piece(ball(0.008, 0.022, 0.028, 5, 3), white, mat4(sd * 0.031, 0.245, -0.09), mat4(sd * 0.034, 0.022, -0.132)));
    P.push(piece(ball(0.008, 0.018, 0.024, 5, 3), green, mat4(sd * 0.029, 0.262, -0.07), mat4(sd * 0.03, 0.035, -0.115)));
    P.push(piece(rod(0.006, 0.006, 1, 4), foot, along([sd * 0.03, 0, 0.02], [sd * 0.03, 0.075, 0.02]), along([sd * 0.02, -0.05, 0.11], [sd * 0.02, -0.05, 0.05]), { leg: { side: sd, hip: 0.075 } }));
    P.push(...wing(sd, { root: 0.05, span, chord, y: 0.02, bow: 0.02, cut: 0.5, lead: [0.3, 2], trail: [0.42, 1.6], strips: [[0.42, back, back], [0.56, bar, back], [0.8, back, tip === dark ? dark : back], [1, tip, tip]],
      rest: { at: [0.072, 0.205, -0.07], along: [0, -0.43, 0.9], chord: [0, -0.9, -0.43], fold: 0.6, deep: 0.52 } }));
  }
  const g = mergeGeos(P); g.userData.pivot = [0, 0, -0.1];
  return g;
}

/* A red squirrel, in two poses: stretched out on all fours with its tail streaming behind, which is the drawn position
   (it runs, and it climbs, like that); and sat up on its haunches with its forepaws at its chest and its tail up its
   back in an S (`aRest`). Russet, white beneath, tufted ears, a tail as big as the rest of it */
export function squirrelGeo() {
  LIFT = 0;
  const red = 0x6e3a1c, deep = 0x4e2812, pale = 0xd8ccb4, tail = 0x74401e, frost = 0x94623a, dark = 0x1a120c;
  const P = [
    piece(ball(0.042, 0.046, 0.085, 8, 5), red, mat4(0, 0.095, 0.01, 1.05), mat4(0, 0.065, 0, 0.12)),
    piece(ball(0.035, 0.032, 0.07, 7, 4), pale, mat4(0, 0.1, -0.012, 1.05), mat4(0, 0.048, -0.01, 0.12)),          // the belly
    piece(ball(0.048, 0.048, 0.05, 7, 5), red, mat4(0, 0.05, 0.03), mat4(0, 0.06, 0.06)),                           // the haunches
    piece(ball(0.032, 0.033, 0.042, 8, 5), red, mat4(0, 0.2, -0.035, 0.15), mat4(0, 0.085, -0.105)),                // the head
    piece(ball(0.018, 0.017, 0.022, 6, 4), mixHex(red, pale, 0.4), mat4(0, 0.19, -0.07), mat4(0, 0.075, -0.14)),
    piece(ball(0.007, 0.006, 0.006, 4, 3), dark, mat4(0, 0.19, -0.092), mat4(0, 0.075, -0.162)),
  ];
  /* the tail: six lengths, wide and flat, pale along its edge. Sat up, it stands up the back and curls over at the top */
  const tr = [[0.04, 0.07], [0.085, 0.115], [0.16, 0.13], [0.235, 0.12], [0.3, 0.085], [0.33, 0.035], [0.31, -0.005]].map(([y, z]) => [0, y, z]);
  const tf = [[0.06, 0.09], [0.085, 0.135], [0.12, 0.18], [0.15, 0.23], [0.165, 0.285], [0.16, 0.335], [0.14, 0.375]].map(([y, z]) => [0, y, z]);
  const tw = [0.03, 0.046, 0.056, 0.058, 0.05, 0.036];
  P.push(...chain({ rest: tr, fly: tf }, (i) => ball(tw[i] * 1.15, 0.98, tw[i] * 0.8, 7, 4), (i) => (i === 5 ? deep : tail)));
  P.push(...chain({ rest: tr, fly: tf }, (i) => ball(tw[i] * 1.38, 0.9, tw[i] * 0.4, 6, 3), frost));
  for (const sd of [1, -1]) {
    P.push(piece(ball(0.0065, 0.0075, 0.0065, 5, 3), dark, mat4(sd * 0.024, 0.21, -0.058), mat4(sd * 0.024, 0.095, -0.128)));     // the eye
    P.push(piece(new THREE.ConeGeometry(0.012, 0.05, 4), deep, mat4(sd * 0.02, 0.25, -0.02, 0.1, 0, -sd * 0.2), mat4(sd * 0.02, 0.135, -0.09, 0.5, 0, -sd * 0.2)));   // a tufted ear
    P.push(piece(ball(0.012, 0.03, 0.014, 5, 3), red, mat4(sd * 0.026, 0.135, -0.06, -0.9), mat4(sd * 0.03, 0.035, -0.07, 0.5)));  // a foreleg: at the chest, or reaching
    P.push(piece(ball(0.018, 0.022, 0.04, 5, 3), red, mat4(sd * 0.04, 0.022, -0.005), mat4(sd * 0.04, 0.03, 0.08, -0.5)));        // a hind foot
  }
  const g = mergeGeos(P); g.userData.pivot = [0, 0, 0];
  return g;
}
function mixHex(a, b, t) { return new THREE.Color(a).lerp(new THREE.Color(b), t).getHex(); }

/* how far a leg comes forward in a step and how high it is lifted, at the foot, in the body's own metres */
const STEP = [0.1, 0.06];
export class Fowl {
  /* `lift`: a little light of its own, for one met in the dark under trees to be made out at all */
  constructor(scene, geo, n, name, lift = 0) {
    this.n = n; this.pose = new Float32Array(n * 4); this.act = new Float32Array(n * 3);
    geo.setAttribute('aPose', new THREE.InstancedBufferAttribute(this.pose, 4)); geo.setAttribute('aAct', new THREE.InstancedBufferAttribute(this.act, 3));
    const pv = geo.userData.pivot || [0, 0, 0];
    const m = lambert({ vertexColors: true, side: THREE.DoubleSide }, {
      key: 'fowl2', uniforms: { uPivot: { value: new THREE.Vector3(...pv) }, uOwnGlow: { value: lift } }, fpars: 'uniform float uOwnGlow;', flight: 'outgoingLight += diffuseColor.rgb * uOwnGlow;',
      vpars: 'attribute vec3 aRest; attribute vec3 aRestN; attribute vec3 aAlt; attribute float aWing; attribute vec3 aPart; attribute vec4 aPose; attribute vec3 aAct; uniform vec3 uPivot;',
      vnormal: 'float fowlK_ = mix(aPose.y, aPose.w, aPart.x); objectNormal = normalize(mix(aRestN, objectNormal, fowlK_));',
      vmain: `{ vec3 r_ = mix(aRest, aAlt, aPose.z);
          float ht_ = aAct.z * aPart.z * (1.0 - aPose.z), hc_ = cos(ht_), hs_ = sin(ht_); vec2 hd_ = r_.xz - uPivot.xz; r_.xz = mix(r_.xz, uPivot.xz + vec2(hc_ * hd_.x + hs_ * hd_.y, hc_ * hd_.y - hs_ * hd_.x), step(0.001, aPart.z));
          float la_ = aAct.x + (aPart.y > 0.0 ? 0.0 : 3.14159), lw_ = abs(aPart.y) * aAct.y; r_.z -= lw_ * sin(la_) * ${STEP[0].toFixed(3)}; r_.y += lw_ * max(0.0, cos(la_)) * ${STEP[1].toFixed(3)};
          transformed = mix(r_, transformed, fowlK_);
          float reach_ = abs(aWing) * aPose.y; transformed.y += sin(aPose.x) * reach_; transformed.x -= sign(aWing) * reach_ * (1.0 - cos(aPose.x)); }`,
    });
    this.mesh = new THREE.InstancedMesh(geo, m, n); this.mesh.frustumCulled = false; this.mesh.name = name; this.mesh.visible = false;
    for (let i = 0; i < n; i++) this.hide(i);
    scene.add(this.mesh);
  }
  /* where one is, which way it faces and tips, how big; its wings' beat and how far out they are; and in `o` what else
     it is doing: alt, tuck (else as its wings), step, stride, turn, roll */
  set(i, x, y, z, yaw, pitch, size, flap, spread, o) {
    _e.set(pitch, yaw, (o && o.roll) || 0); _q.setFromEuler(_e); _p.set(x, y, z); _s.setScalar(size);
    return this.setM(i, _m.compose(_p, _q, _s), flap, spread, o);
  }
  setM(i, m, flap, spread, o) {
    this.mesh.setMatrixAt(i, m);
    const P = this.pose, A = this.act; P[i * 4] = flap; P[i * 4 + 1] = spread; P[i * 4 + 2] = (o && o.alt) || 0; P[i * 4 + 3] = o && o.tuck !== undefined ? o.tuck : spread;
    A[i * 3] = (o && o.step) || 0; A[i * 3 + 1] = (o && o.stride) || 0; A[i * 3 + 2] = (o && o.turn) || 0;
  }
  hide(i) { this.mesh.setMatrixAt(i, _m.makeScale(0, 0, 0)); }
  done(any) { this.mesh.visible = any; if (!any) return; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.geometry.attributes.aPose.needsUpdate = true; this.mesh.geometry.attributes.aAct.needsUpdate = true; }
}

/* a dead bough for an owl to sit on: a unit long out along −z from the bark, to be scaled to its length */
export function boughGeo() {
  const bark = 0x4a4038, moss = 0x56653a;
  const P = [paintOf(rod(0.07, 0.11, 1, 6).applyMatrix4(mat4(0, 0, -0.5, -H)), bark), paintOf(ball(0.075, 0.03, 0.42, 6, 3).applyMatrix4(mat4(0, 0.075, -0.45)), moss),
    paintOf(rod(0.025, 0.045, 0.4, 4).applyMatrix4(mat4(0.1, 0.1, -0.78, -H + 0.5, 0.5)), bark)];
  return mergeGeos(P);
}
function paintOf(g, hex) { if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); paint(g, hex); return g; }
