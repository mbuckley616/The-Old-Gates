/* global THREE */
// FROZEN (Session 3609): actors/figure.js as Session 3543 left it, kept only so that the test link `people-new` can stand
// level B as it was beside level B as it is. Nothing else may import it, and it goes when Michael has chosen.
// A person, modelled (Session 3536): the same skeleton as rig.js's and the same bone names, so anim.js, the cloak and
// what is held work on it as they are, and one skinned mesh drawn in one call. Where rig.js sweeps a dozen ringed tubes,
// this lofts each part of the body from sections with a shape of their own, gives every corner its bones by where it
// stands (so a shoulder, an elbow, a hip and a knee bend across a span and not at a ring), and builds a head from
// horizontal slices of a skull with the face laid on it as relief: brow, sockets, a nose, lips, a jaw. Eyes are balls
// under lids, the hands have a thumb and fingers, the hair is a shaped shell with a hairline.
//
// buildFigure(spec, { level }): spec is rig.js's (the colours, hairStyle, beard, bulk, shoulders, and what is worn);
// level is 'A', 'B', 'C' or 'far' (LEVELS, below). It returns what buildHuman returns, and `tick(dt, s)`, which is the
// life no animation asks for: the eyes blink and look, the mouth opens when `rig.say` is raised, the fingers close on
// what is in the hand and hang open when it is empty.
//
// Bones added to rig.js's nineteen (FIGURE_BONES): jaw, eyeR, eyeL, lids (the upper lids, both on one hinge), and for
// each hand finA, finB, finC (the four fingers as one curl of three joints) and thumb. Nothing in anim.js names them,
// so every animation plays as it did; they are kept off `rig.bones` and are in `rig.more`.
import { HUMAN_BONES, makeSkeleton, bodyMaterial } from './rig.js';

export const LEVELS = {
  far: { id: 'far', seg: 6, sub: 0, face: 0, fingers: 0, folds: 0, extras: 0, skirt: 8 },
  A: { id: 'A', seg: 10, sub: 1, face: 1, fingers: 0, folds: 0, extras: 0, skirt: 14 },
  B: { id: 'B', seg: 14, sub: 2, face: 2, fingers: 1, folds: 1, extras: 1, skirt: 28 },
  C: { id: 'C', seg: 18, sub: 3, face: 3, fingers: 2, folds: 2, extras: 2, skirt: 36 },
};

const EYE = { x: 0.031, y: 1.683, z: -0.0708, r: 0.0134 };
const JAW = [0, 1.652, 0.012];
/* the hand's own space: its origin at the wrist, x away from the body, y up, z back. Where each joint of the fingers
   lies across the hand (index side to little-finger side), as a line: a point on it and the way it runs */
const MCP = { y: -0.089, dy: 0.006 }, PIP = { y: -0.1225, dy: 0.015 }, DIP = { y: -0.1445, dy: 0.021 }, FZ = 0.059, PALMX = 0.02;
const fy = (J, z) => J.y + J.dy * ((z + 0.03) / FZ);
const HS = 0.95, HP = [0, 1.56, -0.005];   /* how much smaller the head is set down than it is made, and about where */
const THUMB = { at: [-0.002, -0.032, -0.03], dir: [-0.3, -0.7, -0.62] };

export function figureBones(sh = 1) {
  const ax = 0.2 * sh, defs = HUMAN_BONES.map((d) => d.slice());
  for (const d of defs) if (/^(arm|fore|hand)/.test(d[0])) d[2] *= sh;
  const hs = (x, y, z) => [HP[0] + (x - HP[0]) * HS, HP[1] + (y - HP[1]) * HS, HP[2] + (z - HP[2]) * HS];
  defs.push(['jaw', 'head', ...hs(...JAW)], ['lids', 'head', ...hs(0, EYE.y, EYE.z)], ['eyeR', 'head', ...hs(EYE.x, EYE.y, EYE.z)], ['eyeL', 'head', ...hs(-EYE.x, EYE.y, EYE.z)]);
  for (const [S, sx] of [['R', 1], ['L', -1]]) {
    const X = sx * (ax + PALMX), Y = 0.895;
    defs.push(['finA' + S, 'hand' + S, X, Y + fy(MCP, 0), 0], ['finB' + S, 'finA' + S, X, Y + fy(PIP, 0), 0], ['finC' + S, 'finB' + S, X, Y + fy(DIP, 0), 0],
      ['thumb' + S, 'hand' + S, sx * (ax + THUMB.at[0]), Y + THUMB.at[1], THUMB.at[2]]);
  }
  return defs;
}
export const FIGURE_BONES = figureBones();

// ---- small tools
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const sm = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const gs = (x, s) => Math.exp(-0.5 * (x / s) * (x / s));
const pw = (c, e) => Math.sign(c) * Math.pow(Math.abs(c), e);
const _col = new THREE.Color();
const C = (hex) => { _col.set(hex); return [_col.r, _col.g, _col.b]; };
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const noise = (x, y, z) => Math.sin(x * 37.1 + y * 17.3 + 1.3) * Math.sin(y * 29.7 + z * 41.9 + 2.1) * Math.sin(z * 23.3 + x * 13.7 + 0.7);
/* cloth and leather are never one flat colour: a little of the hand in it, by where the corner stands */
const worn = (c, p, k = 0.07) => mul(c, 1 + k * noise(p[0] * 1.7, p[1] * 1.3, p[2] * 1.7) + k * 0.5 * noise(p[0] * 5, p[1] * 6, p[2] * 5));
const wmix = (a, b, t) => { const o = {}; for (const k in a) o[k] = a[k] * (1 - t); for (const k in b) o[k] = (o[k] || 0) + b[k] * t; return o; };

/* a curve through rows of numbers, by the first of each row (rising or falling): a smooth one, so sections laid down a
   hand apart can be asked for anywhere between */
function curve(keys) {
  const n = keys.length, K = keys[n - 1][0] > keys[0][0] ? keys : keys.slice().reverse();
  const f = (t) => {
    let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
    const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(n - 1, i + 2)];
    const h = c[0] - b[0], u = clamp01((t - b[0]) / h), u2 = u * u, u3 = u2 * u, out = [t];
    for (let k = 1; k < b.length; k++) {
      const m0 = ((c[k] - a[k]) / (c[0] - a[0])) * h, m1 = ((d[k] - b[k]) / (d[0] - b[0])) * h;
      out[k] = (2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * c[k] + (u3 - u2) * m1;
    }
    return out;
  };
  /* the rows' own places and `sub` more between each pair, in the order the rows were given */
  f.span = (sub = 0, a = -Infinity, b = Infinity) => { const o = []; keys.forEach((k, i) => { o.push(k[0]); if (i < n - 1) for (let s = 1; s <= sub; s++) o.push(lerp(k[0], keys[i + 1][0], s / (sub + 1))); }); return o.filter((y) => y >= a && y <= b); };
  return f;
}

// ---- the mesh being made
class Mesh {
  constructor(defs) { this.idx = {}; defs.forEach((d, i) => (this.idx[d[0]] = i)); this.pos = []; this.col = []; this.si = []; this.sw = []; this.ind = []; }
  v(p, c, w) {
    const n = this.pos.length / 3; this.pos.push(p[0], p[1], p[2]); this.col.push(c[0], c[1], c[2]);
    const e = []; for (const k in w) if (w[k] > 0.004) e.push([this.idx[k], w[k]]);
    e.sort((a, b) => b[1] - a[1]); e.length = Math.min(e.length, 4); let s = 0; for (const x of e) s += x[1];
    for (let k = 0; k < 4; k++) { this.si.push(k < e.length ? e[k][0] : 0); this.sw.push(k < e.length ? e[k][1] / s : 0); }
    return n;
  }
  /* a sheet of corners nu by nv, f(i, j) -> { p, c, w }. o.wrap joins its last column to its first; o.capA and o.capB
     close its first and last rows on a point; o.keep(i, j) says which squares are made; o.inside is a point the
     surface faces away from (its own middle, unless given). The triangles are turned to face outward by themselves */
  grid(nu, nv, f, o = {}) {
    const base = this.pos.length / 3, P = [], tri = [];
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const r = f(i, j); P.push(r.p); this.v(r.p, r.c, r.w); }
    const iu = o.wrap ? nu : nu - 1;
    for (let j = 0; j < nv - 1; j++) for (let i = 0; i < iu; i++) {
      if (o.keep && !o.keep(i, j)) continue;
      const i1 = (i + 1) % nu, a = j * nu + i, b = j * nu + i1, c = (j + 1) * nu + i, d = (j + 1) * nu + i1;
      tri.push(a, b, c, b, d, c);
    }
    const cap = (j) => {
      let x = 0, y = 0, z = 0; for (let i = 0; i < nu; i++) { const q = P[j * nu + i]; x += q[0] / nu; y += q[1] / nu; z += q[2] / nu; }
      const r = f(0, j), n = P.length; P.push([x, y, z]); this.v([x, y, z], r.c, o.capW || r.w);
      for (let i = 0; i < iu; i++) { if (j) tri.push(n, j * nu + i, j * nu + (i + 1) % nu); else tri.push(n, j * nu + (i + 1) % nu, j * nu + i); }   /* the first row's cap is wound the other way, to face as the sheet does */
    };
    if (o.capA) cap(0); if (o.capB) cap(nv - 1);
    let cx = 0, cy = 0, cz = 0;
    if (o.inside) [cx, cy, cz] = o.inside; else { for (const q of P) { cx += q[0]; cy += q[1]; cz += q[2]; } cx /= P.length; cy /= P.length; cz /= P.length; }
    let vol = 0; const keep = [];
    for (let t = 0; t < tri.length; t += 3) {
      const a = P[tri[t]], b = P[tri[t + 1]], c = P[tri[t + 2]];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (nx * nx + ny * ny + nz * nz < 1e-20) continue;
      vol += nx * (a[0] - cx) + ny * (a[1] - cy) + nz * (a[2] - cz); keep.push(tri[t], tri[t + 1], tri[t + 2]);
    }
    for (let t = 0; t < keep.length; t += 3) { if (vol < 0) this.ind.push(base + keep[t], base + keep[t + 2], base + keep[t + 1]); else this.ind.push(base + keep[t], base + keep[t + 1], base + keep[t + 2]); }
    return this;
  }
  /* a part swept up or down y: ys are the heights of its rows and f(y, c, s, j, i) the corner at the angle whose cosine
     is to the figure's right and whose sine is to its back; the first corner of a row is at the front */
  loft(ys, seg, f, o = {}) {
    return this.grid(seg, ys.length, (i, j) => { const th = (i / seg) * Math.PI * 2 - Math.PI / 2; return f(ys[j], Math.cos(th), Math.sin(th), j, i); }, { wrap: true, ...o });
  }
  /* a block with flat faces: c its middle, h its half sizes, q a turn about y */
  box(c, h, col, w, yaw = 0) {
    const cs = Math.cos(yaw), sn = Math.sin(yaw), F = [[0, 1, 2, 1], [0, -1, 2, 1], [1, 1, 0, 2], [1, -1, 0, 2], [2, 1, 0, 1], [2, -1, 0, 1]];
    for (const [ax, sg, u, v] of F) {
      this.grid(2, 2, (i, j) => { const q = [0, 0, 0]; q[ax] = sg * h[ax]; q[u] = (i ? 1 : -1) * h[u]; q[v] = (j ? 1 : -1) * h[v]; return { p: [c[0] + q[0] * cs + q[2] * sn, c[1] + q[1], c[2] - q[0] * sn + q[2] * cs], c: col, w }; }, { inside: c });
    }
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    g.setIndex(this.ind); g.computeVertexNormals();
    return g;
  }
}
/* a section: half as wide as w, df deep before its middle and db behind, squarer as n rises over 2 */
const sect = (c, s, w, df, db, n) => [w * pw(c, 2 / n), (s < 0 ? df : db) * pw(s, 2 / n)];

// ---- whose bones a corner follows, by where it stands at rest
const wTorso = (y) => (y < 1.17 ? wmix({ hips: 1 }, { spine: 1 }, sm(1.02, 1.12, y)) : y < 1.4 ? wmix({ spine: 1 }, { chest: 1 }, sm(1.2, 1.33, y))
  : y < 1.545 ? wmix({ chest: 1 }, { neck: 1 }, sm(1.475, 1.53, y)) : wmix({ neck: 1 }, { head: 1 }, sm(1.555, 1.61, y)));
const wArm = (S, y) => (y > 1.3 ? wmix({ chest: 1 }, { ['arm' + S]: 1 }, sm(1.5, 1.4, y)) : y > 1.0 ? wmix({ ['arm' + S]: 1 }, { ['fore' + S]: 1 }, sm(1.21, 1.1, y))
  : wmix({ ['fore' + S]: 1 }, { ['hand' + S]: 1 }, sm(0.95, 0.885, y)));
const wLeg = (S, y) => (y > 0.7 ? wmix({ hips: 1 }, { ['thigh' + S]: 1 }, sm(1.0, 0.84, y)) : y > 0.3 ? wmix({ ['thigh' + S]: 1 }, { ['shin' + S]: 1 }, sm(0.575, 0.445, y))
  : wmix({ ['shin' + S]: 1 }, { ['foot' + S]: 1 }, sm(0.14, 0.06, y)));
const wSkirt = (x, y) => { const h = lerp(1, 0.3, sm(1.02, 0.73, y)), r = sm(-0.06, 0.06, x); return { hips: h, thighR: (1 - h) * r, thighL: (1 - h) * (1 - r) }; };

// ---- the head. A slice of it at a height: [y, half width, front, back, squareness, how far the front narrows]
const SKULL = curve([
  [1.5635, 0.015, -0.078, -0.06, 2.1, 0.1], [1.567, 0.0245, -0.086, -0.062, 2.2, 0.12], [1.573, 0.034, -0.0925, -0.054, 2.25, 0.15], [1.58, 0.0425, -0.0955, -0.042, 2.25, 0.17],
  [1.59, 0.0505, -0.0965, -0.018, 2.2, 0.19], [1.6, 0.0555, -0.0965, 0.012, 2.1, 0.2], [1.614, 0.058, -0.097, 0.045, 2.05, 0.2], [1.638, 0.0615, -0.096, 0.074, 2.05, 0.19],
  [1.66, 0.065, -0.092, 0.09, 2, 0.2], [1.683, 0.069, -0.089, 0.096, 2.05, 0.16], [1.7, 0.0725, -0.095, 0.098, 2.1, 0.14], [1.725, 0.0755, -0.0955, 0.097, 2.1, 0.12],
  [1.75, 0.074, -0.087, 0.092, 2.1, 0.1], [1.772, 0.066, -0.068, 0.08, 2.1, 0.08], [1.788, 0.05, -0.042, 0.06, 2.05, 0.05], [1.797, 0.03, -0.016, 0.036, 2, 0], [1.8, 0.006, 0.006, 0.016, 2, 0],
]);
const MOUTH = 1.614, MW = 0.0225;
/* three faces on the one skull: how wide the jaw and chin, how long and broad the nose, how heavy the brow, how much
   cheekbone. A look picks one (`faceOf`), so a town is not all brothers */
const FACES = [{ jaw: 1, chin: 1, nose: 1, noseW: 1, brow: 1, cheek: 1 }, { jaw: 1.1, chin: 1.3, nose: 0.9, noseW: 1.22, brow: 1.35, cheek: 0.75 }, { jaw: 0.94, chin: 0.82, nose: 1.12, noseW: 0.88, brow: 0.85, cheek: 1.5 }];
let FV = FACES[0];
const STYLES = ['short', 'long', 'tail', 'bun', 'bald'];
const lookNo = (s) => Math.abs(((s.skin >> 3) * 7 + (s.hair >> 2) * 13 + Math.round((s.bulk || 1) * 100) * 31 + STYLES.indexOf(s.hairStyle) * 17 + (s.beard ? 5 : 0)) | 0);
export const faceOf = (s) => (s.face !== undefined ? s.face : lookNo(s)) % 3;
/* the face, as relief on the skull: how far a point stands out of it (metres), by where it is across the face and up it */
function relief(x, y) {
  const ax = Math.abs(x), ex = ax - EYE.x; let d = 0;
  d -= 0.0105 * gs(ex, 0.0175) * gs(y - EYE.y - 0.0005, 0.0098);                      /* the sockets */
  d += 0.0066 * FV.brow * gs(y - 1.6995, 0.0064) * sm(0.004, 0.02, ax) * sm(0.072, 0.046, ax);   /* the brow's ridge */
  d -= 0.002 * gs(ax - 0.064, 0.012) * gs(y - 1.712, 0.016);                          /* the temples */
  d += 0.006 * FV.cheek * gs(ax - 0.054, 0.015) * gs(y - 1.661, 0.012);                          /* the cheekbones */
  d -= 0.0046 * FV.cheek * gs(ax - 0.046, 0.014) * gs(y - 1.624, 0.016);                         /* and the hollow under them */
  /* the nose: a ridge from between the brows that grows to the tip, the tip rounded under, and a wing either side */
  if (y < 1.698 && y > 1.633) {
    const t = clamp01((1.694 - y) / 0.045), h = FV.nose * (y >= 1.649 ? lerp(0.0075, 0.027, Math.pow(t, 1.1)) * sm(1.699, 1.69, y) : 0.027 * (0.3 + 0.7 * sm(1.636, 1.647, y)));
    const s = lerp(0.0056, 0.0088, t) * FV.noseW;
    d += h * Math.exp(-0.5 * Math.pow(ax / s, 2.3));
    d += 0.0085 * gs(ax - 0.0128 * FV.noseW, 0.005) * gs(y - 1.6432, 0.0056);
  }
  d += 0.004 * gs(x, 0.03) * gs(y - 1.619, 0.017);                                     /* the mouth stands forward on the teeth */
  const lw = sm(MW + 0.004, 0.011, ax);
  d += 0.0032 * gs(y - 1.6185, 0.003) * lw;                                           /* upper lip */
  d -= 0.0013 * gs(x, 0.0038) * gs(y - 1.629, 0.006);                                  /* the groove under the nose */
  d -= 0.0032 * gs(y - MOUTH, 0.0016) * sm(MW + 0.006, MW - 0.006, ax);                /* the line between the lips */
  d += 0.004 * gs(y - 1.6086, 0.0034) * sm(0.02, 0.007, ax);                         /* lower lip */
  d -= 0.0034 * gs(y - 1.5975, 0.0045) * sm(0.03, 0.008, ax);                          /* the fold under it */
  d += 0.004 * gs(x, 0.017 * FV.chin) * gs(y - 1.581, 0.009);                                    /* the chin */
  d -= 0.0016 * gs(ax - MW - 0.004, 0.004) * gs(y - MOUTH, 0.005);                     /* the corners of the mouth */
  return d * sm(0.088, 0.06, ax);
}
/* a point of the head's skin: at height y, at angle phi round from the front (to the figure's right is positive) */
function headAt(y, phi, plain) {
  const k = SKULL(Math.min(1.8, Math.max(1.5635, y))), cs = Math.cos(phi), sn = Math.sin(phi), e = 2 / k[4];
  /* the face is shaped from the plane of the ears forward and the back of the skull from it back, each by itself, so
     the cheek does not move when the nape does; under the ears the jaw ends where the slice does */
  const zc = Math.min(0, k[3]);
  let x = k[1] * pw(sn, e) * (1 - k[5] * Math.pow(Math.max(0, cs), 1.3)), z = cs > 0 ? zc - (zc - k[2]) * pw(cs, e) : zc + (k[3] - zc) * Math.pow(-cs, e);
  if (y < 1.665) x *= 1 + (FV.jaw - 1) * sm(1.665, 1.6, y) + (FV.chin - 1) * 0.1 * sm(1.6, 1.57, y);
  if (!plain && cs > 0) { const d = relief(x, y), nx = x * 0.45, nz = z - 0.03, nl = Math.hypot(nx, nz) || 1; x += (d * nx) / nl; z += (d * nz) / nl; }
  return [x, y, z];
}
/* the angle at which the plain skull is x across, at height y (the front half) */
function phiAt(x, y) { let a = 0, b = Math.PI / 2; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (headAt(y, m, true)[0] < x) a = m; else b = m; } return (a + b) / 2; }
const HEADC = [0, 1.705, 0.004];
const outOf = (p) => { const x = p[0] - HEADC[0], y = p[1] - HEADC[1], z = p[2] - HEADC[2], l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
/* how far a corner of the head follows the jaw. `row` is 1 on the upper of the two rows the mouth's line is, -1 on the lower */
function jawW(x, y, z, row) {
  const ax = Math.abs(x), corner = sm(MW - 0.002, MW + 0.007, ax);
  if (row === 1) return 0.5 * corner * sm(0.02, -0.03, z);
  if (row === -1) return lerp(1, 0.5, corner) * sm(0.02, -0.03, z);
  if (y > MOUTH) return 0.5 * sm(1.64, MOUTH, y) * sm(0.016, 0.036, ax) * sm(0.02, -0.03, z);
  return sm(0.03, -0.02, z) * lerp(1, sm(1.645, 1.6, y), sm(0.02, 0.045, ax));
}
const wHead = (x, y, z, row) => { const j = jawW(x, y, z, row); return j > 0.004 ? { head: 1 - j, jaw: j } : { head: 1 }; };

/* where the hair ends on the skin: the height of the hairline at an angle round the head (degrees from the front) */
const HAIRLINE = curve([[0, 1.755], [28, 1.756], [46, 1.753], [57, 1.745], [66, 1.727], [73, 1.7], [79, 1.686], [85, 1.688], [91, 1.708], [106, 1.704], [116, 1.656], [136, 1.612], [180, 1.592]]);
const hairline = (phi) => HAIRLINE(Math.abs(((phi * 180 / Math.PI) % 360 + 540) % 360 - 180))[1];

function head(M, s, Q) {
  FV = FACES[faceOf(s)];
  const skin = C(s.skin), lip = mixc(skin, mul([skin[0] * 1.08, skin[1] * 0.6, skin[2] * 0.58], 0.86), 0.82), hair = C(s.hair);
  const fine = Q.face >= 2;
  /* the columns, by how far across the face each is at the eyes' height (so one falls on each corner of an eye and each
     wing of the nose), and then by angle round the back */
  const XS = Q.face >= 3 ? [0, 0.004, 0.008, 0.0125, 0.017, 0.021, 0.0245, 0.0285, 0.032, 0.036, 0.0395, 0.043, 0.046, 0.05, 0.054, 0.058, 0.0615, 0.0645, 0.067]
    : fine ? [0, 0.0055, 0.0115, 0.017, 0.0245, 0.032, 0.0395, 0.046, 0.0525, 0.0585, 0.0635, 0.067] : Q.face ? [0, 0.007, 0.015, 0.024, 0.032, 0.041, 0.05, 0.059, 0.066] : [0, 0.013, 0.03, 0.048, 0.064];
  const AS = Q.face >= 3 ? [88, 98, 109, 121, 134, 148, 164, 180] : fine ? [90, 104, 120, 138, 158, 180] : Q.face ? [92, 112, 134, 157, 180] : [100, 140, 180];
  const half = XS.map((x) => phiAt(x, EYE.y)).concat(AS.map((a) => (a * Math.PI) / 180));
  const phis = half.concat(half.slice(1, -1).reverse().map((a) => -a)), nu = phis.length;
  let YS = [1.5635, 1.567, 1.573, 1.58, 1.5885, 1.5975, 1.603, 1.6082, MOUTH - 0.0003, MOUTH + 0.0003, 1.6188, 1.624, 1.6305, 1.6368, 1.6425, 1.648, 1.654, 1.662, 1.67, 1.6765, 1.683, 1.6895, 1.695, 1.7015, 1.708, 1.718, 1.731, 1.745, 1.759, 1.772, 1.783, 1.791, 1.797, 1.8];
  if (Q.face >= 3) { const o = []; YS.forEach((y, i) => { o.push(y); const n = YS[i + 1]; if (n && n - y > 0.0052 && y > 1.575 && y < 1.72) o.push((y + n) / 2); }); YS = o; }
  if (Q.face === 1) YS = YS.filter((y, i) => ![1.5885, 1.603, 1.624, 1.654, 1.67, 1.695, 1.708, 1.731, 1.759, 1.783].includes(y));
  if (Q.face === 0) YS = [1.5635, 1.573, 1.5885, 1.6082, MOUTH - 0.0003, MOUTH + 0.0003, 1.6305, 1.6425, 1.662, 1.683, 1.7015, 1.731, 1.772, 1.797, 1.8];
  const jm = YS.indexOf(MOUTH - 0.0003);
  const tone = (x, y, z) => {
    const ax = Math.abs(x); let c = skin, k = 1;
    k *= 1 - 0.2 * gs(ax - EYE.x, 0.016) * gs(y - EYE.y, 0.01);                          /* the sockets lie in their own shade */
    k *= 1 - 0.06 * gs(ax, 0.009) * gs(y - 1.6365, 0.003) * (z < -0.08 ? 1 : 0);         /* under the nose */
    k *= 1 - 0.14 * sm(1.585, 1.566, y);                                                 /* under the jaw */
    k *= 1 - 0.1 * gs(y - 1.5975, 0.004) * sm(0.03, 0.01, ax);
    c = mixc(c, [skin[0] * 1.1, skin[1] * 0.8, skin[2] * 0.76], 0.3 * gs(ax - 0.048, 0.016) * gs(y - 1.645, 0.016));
    if (z < -0.07) { const l = gs(y - 1.6182, 0.0032) * sm(MW, 0.013, ax) + gs(y - 1.6092, 0.0036) * sm(0.019, 0.008, ax); c = mixc(c, lip, Math.min(1, l * 0.8)); }
    if (z < -0.07 && Math.abs(y - MOUTH) < 0.001 && ax < MW) { c = mul(lip, 0.5); }
    if (z < -0.09 && y < 1.638 && gs(ax - 0.0068, 0.0032) * gs(y - 1.637, 0.003) > 0.55) c = mul(skin, fine ? 0.62 : 0.8);   /* the nostrils */
    k *= 1 - 0.06 * gs(ax - 0.0125, 0.004) * sm(1.64, 1.652, y) * sm(1.694, 1.68, y) - 0.06 * gs(ax - 0.0185, 0.003) * gs(y - 1.641, 0.006);   /* the nose's sides, and the fold by its wing */
    if (Q.face === 0 && z < -0.04) { k *= 1 - 0.6 * gs(ax - EYE.x, 0.012) * gs(y - EYE.y, 0.007); c = mixc(c, mul(hair, 0.8), 0.75 * gs(y - 1.7015, 0.005) * sm(0.006, 0.02, ax) * sm(0.06, 0.04, ax)); }   /* far off, the eyes and brows are paint */
    return mul(c, k);
  };
  M.grid(nu, YS.length, (i, j) => {
    const y = YS[j], p = headAt(y, phis[i]), row = j === jm ? -1 : j === jm + 1 ? 1 : 0;
    return { p, c: tone(p[0], y, p[2]), w: wHead(p[0], y, p[2], row) };
  }, { wrap: true, capA: true, capB: true, inside: HEADC });
  /* the two rows of the mouth's line are a hair apart at rest: between them is the dark of the mouth, seen when the jaw drops */
  if (Q.face >= 1) {
    /* brows: a strip of the hair's colour on the ridge, thick by the nose and thin at the temple */
    for (const sx of [1, -1]) M.grid(fine ? 7 : 4, 3, (i, j) => {
      const u = i / (fine ? 6 : 3), x = lerp(0.009, 0.054, u), yc = 1.6962 + 0.0042 * Math.sin(u * 2.3) - 0.0034 * u * u, hh = 0.0058 * (1 - 0.6 * u) * (u < 0.08 ? 0.7 : 1);
      const y = yc + (1 - j) * hh, p = headAt(y, phiAt(x, y) * sx), n = outOf(p), t = j === 1 ? 0.0019 : 0.0003;
      return { p: [p[0] + n[0] * t, p[1] + n[1] * t, p[2] + n[2] * t - 0.0006], c: mul(mixc(hair, skin, 0.12), 0.8), w: { head: 1 } };
    }, { inside: HEADC });
    eyes(M, s, Q, skin);
    ears(M, s, Q, skin);
  }
  if (s.beard) beard(M, s, Q, phis, YS, jm);
  hairOn(M, s, Q);
}

function eyes(M, s, Q, skin) {
  const R = EYE.r, RL = R + 0.0009, AC = (62 * Math.PI) / 180, BU = (8.6 * Math.PI) / 180, BL = (14.5 * Math.PI) / 180, TOP = (84 * Math.PI) / 180;
  const na = Q.face >= 3 ? 15 : Q.face >= 2 ? 11 : 7, iris = C(s.eyes && s.eyes !== 0x14100c ? s.eyes : 0x4a3320), white = [0.62, 0.59, 0.54];
  for (const [S, sx] of [['R', 1], ['L', -1]]) {
    const E = [EYE.x * sx, EYE.y, EYE.z], on = (a, b, r) => [E[0] + r * Math.sin(a), E[1] + r * Math.cos(a) * Math.sin(b), E[2] - r * Math.cos(a) * Math.cos(b)];
    /* the ball: rings about the way it looks, the pupil, the iris with a dark rim, the white */
    const RHO = [6.5, 8, 16, 25, 27.5, 44, 66, 92], COL = [[0.004, 0.004, 0.004], mul(iris, 0.55), iris, mul(iris, 0.4), white, white, mul(white, 0.85), mul(white, 0.7)], ns = Q.face >= 2 ? 12 : 8;
    M.grid(ns, RHO.length, (i, j) => { const r = (RHO[j] * Math.PI) / 180, t = (i / ns) * Math.PI * 2; return { p: [E[0] + R * Math.sin(r) * Math.cos(t), E[1] + R * Math.sin(r) * Math.sin(t), E[2] - R * Math.cos(r)], c: COL[j], w: { ['eye' + S]: 1 } }; },
      { wrap: true, capA: true, inside: E });
    /* a point of light on it, up and to one side, which the plain shading cannot give */
    if (Q.face >= 2) M.grid(2, 2, (i, j) => { const a = (-10 + i * 5.5) * Math.PI / 180, b = (9 + j * 5.5) * Math.PI / 180; return { p: on(a, b, R + 0.0003), c: [1.5, 1.5, 1.45], w: { ['eye' + S]: 1 } }; }, { inside: E });
    /* the lids: shells on the ball, parted along an almond. tilt lifts the outer corner */
    const tilt = 0.07 * sx, up = (a) => BU * Math.pow(Math.max(0, 1 - (a / AC) * (a / AC)), 0.7) + tilt * a, lo = (a) => -BL * Math.pow(Math.max(0, 1 - (a / AC) * (a / AC)), 0.8) + tilt * a;
    const A = (i) => lerp(-1.5, 1.5, i / (na - 1)), lidC = mul(skin, 0.9);
    const wl = (a, k) => { const w = Math.max(0, 1 - (a / AC) * (a / AC)) * k; return w > 0.01 ? { head: 1 - w, lids: w } : { head: 1 }; };
    M.grid(na, 6, (i, j) => {
      const a = A(i), e = up(a);
      if (j === 0) return { p: on(a, e - 0.03, R + 0.0002), c: [0.03, 0.02, 0.015], w: wl(a, 1) };
      if (j === 1) return { p: on(a, e, RL + 0.0003), c: [0.05, 0.03, 0.022], w: wl(a, 1) };
      const t = (j - 1) / 4, b = lerp(e, TOP, t);
      return { p: on(a, b, RL), c: mul(lidC, j === 2 ? 0.82 : 1), w: wl(a, 1 - t) };
    }, { inside: E });
    M.grid(na, 5, (i, j) => {
      const a = A(i), e = lo(a);
      if (j === 0) return { p: on(a, e + 0.025, R + 0.0002), c: mul(skin, 0.55), w: { head: 1 } };
      const t = (j - 1) / 3, b = lerp(e, -TOP, t);
      return { p: on(a, b, RL), c: mul(skin, j === 1 ? 0.84 : 0.95), w: { head: 1 } };
    }, { inside: E });
  }
}

function ears(M, s, Q, skin) {
  const na = Q.face >= 2 ? 12 : 8, red = [skin[0] * 1.06, skin[1] * 0.84, skin[2] * 0.8];
  for (const sx of [1, -1]) {
    /* a dish that stands off the head at its back edge: rows from the middle of its back, out round the rim, and in to its hollow */
    const cen = [sx * 0.0715, 1.668, 0.02], T = [[0, -0.2, 0], [0.55, -0.6, 0], [0.92, -0.75, 0], [1.05, 0.2, 0], [0.98, 1.1, 1], [0.8, 0.75, 1], [0.6, 0.95, 1], [0.34, 0.2, 2], [0, 0.05, 2]];
    const cy = Math.cos(0.3), sy = Math.sin(0.3);
    M.grid(na, T.length, (i, j) => {
      const a = (i / na) * Math.PI * 2, [r, h, k] = T[j], top = Math.sin(a) > 0 ? 1 : 0.8;
      /* the ear's own plane: u back, v up, n out from the head; then turned out about the upright */
      const u = Math.cos(a) * 0.0155 * r - 0.003 * Math.sin(a) * r, v = Math.sin(a) * 0.029 * r * top, n = h * 0.0045;
      const lx = n * cy + u * sy, lz = u * cy - n * sy;
      return { p: [cen[0] + sx * lx, cen[1] + v, cen[2] + lz], c: mul(k === 2 ? mul(red, 0.62) : k === 1 ? red : skin, 1), w: { head: 1 } };
    }, { wrap: true, inside: [cen[0] - sx * 0.004, cen[1], cen[2]] });
  }
}

function beard(M, s, Q, phis, YS, jm) {
  const col = C(s.beard === 1 || s.beard === true ? s.hair : s.beard), full = !!s.beardFull, T = full ? 0.011 : 0.0045;
  const cover = (x, y, phi) => {
    const ax = Math.abs(x), deg = Math.abs(phi) * 180 / Math.PI;
    let m = sm(lerp(1.63, 1.672, sm(24, 74, deg)) + 0.004, lerp(1.63, 1.672, sm(24, 74, deg)) - 0.006, y) * sm(92, 80, deg);
    const lips = sm(MW + 0.006, MW - 0.002, ax) * sm(1.626, 1.622, y) * sm(1.6, 1.604, y);
    m = Math.max(m * (1 - lips), sm(1.6225, 1.626, y) * sm(1.6385, 1.634, y) * sm(0.036, 0.028, ax) * sm(0.0015, 0.005, ax + (y - 1.626) * 0.2));
    return m;
  };
  const rows = YS.map((y, j) => j).filter((j) => YS[j] < 1.676), nu = phis.length;
  const M0 = rows.map((j) => phis.map((phi) => { const p = headAt(YS[j], phi); return cover(p[0], YS[j], phi); }));
  M.grid(nu, rows.length, (i, jj) => {
    const j = rows[jj], y = YS[j], phi = phis[i], p = headAt(y, phi), m = M0[jj][i], n = outOf(p);
    const lump = 1 + 0.3 * noise(p[0] * 9, y * 9, p[2] * 9), t = T * m * lump, drop = full ? 0.034 * m * sm(1.6, 1.568, y) * sm(0.055, 0.01, Math.abs(p[0])) : 0;
    const q = [p[0] + n[0] * t, p[1] + Math.min(0, n[1]) * t - drop, p[2] + n[2] * t - drop * 0.25];
    return { p: q, c: mul(col, 0.8 + 0.3 * lump * m), w: wHead(p[0], y, p[2], j === jm ? -1 : j === jm + 1 ? 1 : 0) };
  }, { wrap: true, capA: full, inside: HEADC, keep: (i, jj) => Math.max(M0[jj][i], M0[jj][(i + 1) % nu], M0[jj + 1][i], M0[jj + 1][(i + 1) % nu]) > 0.04 });
}

function hairOn(M, s, Q) {
  const style = s.hairStyle, hair = C(s.hair);
  if (style === 'bald' || s.hood) return;
  const no = lookNo(s), cut = style === 'short' ? (s.cut !== undefined ? s.cut : ((no / 3) | 0) % 3) : -1;   /* short hair is one of three cuts: cropped, tousled with a parting, shaggy */
  const tight = style === 'tail' || style === 'bun', T = style === 'long' ? 0.02 : tight ? 0.008 : [0.013, 0.019, 0.022][cut], helm = !!s.helm;
  const part = cut === 1 ? 0.6 : style === 'long' || cut === 2 ? 0 : null, away = (phi) => { let d = phi - part; d = Math.atan2(Math.sin(d), Math.cos(d)); return d; };
  const nu = Q.face >= 3 ? 52 : Q.face >= 2 ? 40 : Q.face === 1 ? 22 : 10, nv = Q.face >= 3 ? 20 : Q.face >= 2 ? 15 : Q.face === 1 ? 10 : 6;
  const shade = (l, root) => mul(hair, (0.62 + 0.62 * l) * (0.78 + 0.22 * root));
  /* the shell over the skull: thin at the hairline, with a fringe that stands off the brow, and laid in locks */
  M.grid(nu, nv, (i, j) => {
    const phi = (i / nu) * Math.PI * 2, deg = Math.abs(((phi * 180 / Math.PI) + 180) % 360 - 180), hl = hairline(phi) + (Q.face >= 2 ? (tight ? 0.001 : 0.0028) * Math.sin(phi * 7 + no) + 0.0016 * Math.sin(phi * 17 + 1) : 0) + (tight ? 0.004 * gs(deg, 14) * -1 : 0);
    const y0 = 1.8 - (1 - Math.cos((1 - j / (nv - 1)) * Math.PI * 0.5)) * 0.19, y = Math.max(y0, hl), p = headAt(y, phi, true), n = outOf(p);
    const front = sm(62, 40, deg), rise = sm(0, 0.016, y - hl), flow = phi * (tight ? 14 : 9) + y * (tight ? 20 : 55) + 1.1 * Math.sin(y * 120 + phi * 3);
    const lock = Q.face >= 2 ? 0.5 + 0.5 * Math.sin(flow) : 0.5, edge = Math.max(rise, front * (tight ? 0.2 : 0.42));
    let t = T * edge * (0.84 + 0.32 * lock) * (helm && y > 1.7 ? 0.35 : 1);
    if (!tight && !helm) t += (cut === 0 ? 0.003 : 0.007) * sm(1.73, 1.79, y) * (0.75 + 0.25 * Math.sin(phi * 5 + 1 + no));
    let pk = 0; if (part !== null && !helm) { pk = gs(away(phi), 0.11) * sm(1.725, 1.77, y); t *= 1 - 0.6 * pk; }
    /* at the brow the hair comes forward and down a little over the hairline */
    const over = front * (1 - rise) * (tight ? 0 : 0.007);
    return { p: [p[0] + n[0] * t, p[1] + n[1] * t - over, p[2] + n[2] * t - over * 0.5], c: mul(shade(lock, rise), 1 - 0.35 * pk), w: { head: 1 } };
  }, { wrap: true, capB: true, inside: HEADC });
  /* locks: what breaks the edge. Each is a tapered tongue of hair from a place on the head (degrees round from the
     front, a height above the hairline), falling `len`, swept sideways and standing off the skull by `lift` */
  const frac = (x) => x - Math.floor(x), rnd = (i, k) => frac(Math.sin(i * 12.9898 + k * 78.233 + no) * 43758.5453);
  let ln = 0;
  const LOCK = (deg, dy, len, wid, sweep, lift) => {
    const phi = (deg * Math.PI) / 180, y = Math.min(1.795, hairline(phi) + dy), p = headAt(y, phi, true), n = outOf(p), sd = [Math.cos(phi), 0, Math.sin(phi)], i = ln++;
    len *= 0.65 + 0.7 * rnd(i, 1); wid *= 0.85 + 0.4 * rnd(i, 4); sweep += 0.3 * (rnd(i, 2) - 0.5);
    let d = [n[0] * lift + sd[0] * sweep, -1 + n[1] * lift, n[2] * lift + sd[2] * sweep]; const dl = Math.hypot(...d); d = d.map((x) => x / dl);
    const dot = sd[0] * d[0] + sd[1] * d[1] + sd[2] * d[2]; let u = [sd[0] - d[0] * dot, sd[1] - d[1] * dot, sd[2] - d[2] * dot]; const ul = Math.hypot(...u) || 1; u = u.map((x) => x / ul);
    const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    const cen = [[p[0] + n[0] * 0.001, p[1] + n[1] * 0.001, p[2] + n[2] * 0.001], [0, 0, 0], [0, 0, 0]];
    for (let a = 0; a < 3; a++) { cen[1][a] = cen[0][a] + d[a] * len * 0.55 + n[a] * (0.005 + len * 0.1); cen[2][a] = cen[0][a] + d[a] * len + n[a] * 0.002; }
    const rr = [1, 0.8, 0], l = 0.25 + 0.7 * rnd(i, 3);
    M.grid(4, 3, (ii, j) => { const a = (ii / 4) * Math.PI * 2, c = cen[j], w = wid * rr[j]; return { p: [c[0] + u[0] * w * Math.cos(a) + v[0] * w * 0.7 * Math.sin(a), c[1] + u[1] * w * Math.cos(a) + v[1] * w * 0.7 * Math.sin(a), c[2] + u[2] * w * Math.cos(a) + v[2] * w * 0.7 * Math.sin(a)], c: shade(l * (j ? 1 : 0.8), 1), w: { head: 1 } }; }, { wrap: true, inside: cen[1] });
  };
  const ring = (a0, a1, n, f) => { for (let i = 0; i < n; i++) f(lerp(a0, a1, n > 1 ? i / (n - 1) : 0.5), i); };
  if (Q.face >= 1 && !helm) {
    const few = Q.face === 1 ? 0.6 : 1, N = (n) => Math.max(2, Math.round(n * few));
    if (cut === 0) { ring(-44, 44, N(7), (a) => LOCK(a, 0.005, 0.016, 0.016, 0.2, 0.7)); ring(118, 242, N(8), (a) => LOCK(a, 0.006, 0.018, 0.017, 0, 0.2)); }
    if (cut === 1) {
      ring(-52, 58, N(8), (a) => LOCK(a, 0.008, 0.034, 0.021, a > 34 ? 0.7 : -0.85, 0.4));
      for (const sg of [1, -1]) ring(64 * sg, 84 * sg, 2, (a) => LOCK(a, 0.012, 0.026, 0.015, -0.25 * sg, 0.05));
      ring(112, 248, N(9), (a) => LOCK(a, 0.008, 0.028, 0.02, 0.2, 0.2));
      if (Q.face >= 2) ring(-150, 150, 6, (a) => LOCK(a, 0.2, 0.02, 0.012, 0.8, 1.6));
    }
    if (cut === 2) {
      ring(-50, 50, N(8), (a) => LOCK(a, 0.007, 0.044, 0.021, a > 0 ? 0.5 : -0.5, 0.3));
      for (const sg of [1, -1]) ring(62 * sg, 98 * sg, N(4), (a) => LOCK(a, 0.016, 0.05, 0.019, 0, 0.08));
      ring(108, 252, N(10), (a) => LOCK(a, 0.01, 0.05, 0.022, 0, 0.25));
    }
    if (style === 'long') { ring(-48, 48, N(6), (a) => LOCK(a, 0.007, 0.05, 0.022, a > 0 ? 1.1 : -1.1, 0.3)); for (const sg of [1, -1]) ring(62 * sg, 72 * sg, 2, (a) => LOCK(a, 0.014, 0.06, 0.016, 0, 0.04)); }
    if (tight) ring(130, 230, N(6), (a) => LOCK(a, 0.004, 0.016, 0.013, 0, 0.15));
  }
  const back = (y) => wmix({ head: 1 }, { chest: 1 }, 0.8 * sm(1.62, 1.47, y));
  if (style === 'long') {
    /* what hangs: from behind the ears round the back, down onto the shoulders, its ends uneven */
    const n2 = Q.face >= 2 ? 22 : 10, ys = [1.7, 1.66, 1.62, 1.58, 1.54, 1.5, 1.465, 1.445];
    M.grid(n2, ys.length, (i, j) => {
      const u = i / (n2 - 1), phi = lerp(78, 282, u) * Math.PI / 180, y = ys[j] - (j === ys.length - 1 ? 0.012 * Math.sin(i * 2.7) : 0), e = Math.sin(u * Math.PI);
      const p = headAt(Math.max(y, 1.652), phi, true), fl = 1 + 0.42 * sm(1.6, 1.46, y) * (0.4 + 0.6 * e), lock = 0.5 + 0.5 * Math.sin(i * 1.9 + y * 30);
      const t = (0.004 + 0.02 * Math.pow(e, 0.5)) * (0.8 + 0.4 * lock) * (j === ys.length - 1 ? 0.3 : 1), l = Math.hypot(p[0], p[2] - 0.01) || 1;
      return { p: [p[0] * fl + (p[0] / l) * t, y, 0.01 + (p[2] - 0.01) * fl + ((p[2] - 0.01) / l) * t + 0.016 * sm(1.6, 1.46, y)], c: shade(lock, 1), w: back(y) };
    }, { inside: [0, 1.56, 0] });
  }
  if (style === 'tail') {
    const tie = C(s.leather || 0x3a2a1a), K = curve([[0, 1.722, 0.094, 0.02], [0.12, 1.705, 0.112, 0.024], [0.2, 1.69, 0.12, 0.016], [0.3, 1.672, 0.126, 0.024], [0.6, 1.59, 0.122, 0.021], [0.85, 1.51, 0.112, 0.014], [1, 1.47, 0.108, 0.004]]);
    const ts = K.span(Q.face >= 2 ? 1 : 0);
    M.loft(ts, Q.face >= 2 ? 8 : 6, (t, c, sn, j, i) => { const k = K(t), lock = 0.5 + 0.5 * Math.sin(i * 2.4 + t * 9); return { p: [c * k[3] * 0.9, k[1] + sn * k[3] * 0.25, k[2] + sn * k[3] * 0.8], c: t > 0.17 && t < 0.24 ? tie : shade(lock, 1), w: back(k[1]) }; }, { capA: true, capB: true });
  }
  if (style === 'bun') {
    const cen = [0, 1.752, 0.093], r = 0.04, ns = Q.face >= 2 ? 10 : 7;
    M.grid(ns, 6, (i, j) => { const a = (i / ns) * Math.PI * 2, b = ((j + 0.5) / 6) * Math.PI, lock = 0.5 + 0.5 * Math.sin(a * 3 + b * 4); const rr = r * (0.94 + 0.08 * lock);
      return { p: [cen[0] + rr * Math.sin(b) * Math.cos(a), cen[1] + rr * 0.9 * Math.cos(b) + 0.2 * rr * Math.sin(b) * Math.sin(a), cen[2] + rr * 0.85 * Math.sin(b) * Math.sin(a)], c: shade(lock, 1), w: { head: 1 } }; }, { wrap: true, capA: true, capB: true });
  }
}

/* what is worn on the head (rig.js's three kinds), made on this head's own shape so it fits */
function helmOn(M, s, Q) {
  const c = C(s.helmC || 0x5a4028), tr = C(s.helmTrim || s.helmC || 0x5a4028), nu = Q.face >= 2 ? 24 : 12, H = { head: 1 }, off = 0.012;
  const at = (y, phi, t) => { const p = headAt(Math.max(1.6, Math.min(y, 1.8)), phi, true), n = outOf(p); return [p[0] + n[0] * t, p[1] + n[1] * t + Math.max(0, y - 1.8), p[2] + n[2] * t]; };
  const rim = s.helm === 'cap' ? 1.712 : 1.706, cone = s.helm === 'nasal';
  const ys = [rim - 0.004, rim, rim + 0.014, rim + 0.016, 1.745, 1.77, 1.787, 1.797, 1.8];
  M.grid(nu, ys.length, (i, j) => {
    const phi = (i / nu) * Math.PI * 2, y = ys[j], t = j === 0 ? 0.004 : off + (j < 3 ? 0.003 : 0), p = at(y, phi, t), up = cone ? 0.05 * sm(1.72, 1.8, y) : 0;
    const k = cone ? 1 - 0.3 * sm(1.75, 1.8, y) : 1;
    return { p: [p[0] * k, p[1] + up + (s.helm === 'kettle' ? 0.006 : 0), HEADC[2] + (p[2] - HEADC[2]) * k], c: j < 3 ? tr : worn(c, p, 0.05), w: H };
  }, { wrap: true, capB: true, inside: HEADC });
  if (s.helm === 'kettle') M.grid(nu, 4, (i, j) => { const phi = (i / nu) * Math.PI * 2, p = at(rim + 0.004, phi, off), o = [0, 0.034, 0.036, 0][j], dy = [0.004, -0.012, -0.016, -0.002][j]; const l = Math.hypot(p[0], p[2]) || 1; return { p: [p[0] * (1 + o / l), p[1] + dy, p[2] * (1 + o / l)], c: j === 3 ? mul(c, 0.5) : c, w: H }; }, { wrap: true, inside: [0, rim - 0.03, 0] });
  if (cone) M.box([0, 1.667, -0.112], [0.008, 0.036, 0.004], c, H);
  if (s.helm === 'cap') M.box([0, 1.698, -0.107], [0.011, 0.012, 0.004], c, H);
}

// ---- the hand: sx is +1 for the right. Local x is away from the body
function hand(M, s, Q, sx, ax) {
  const S = sx > 0 ? 'R' : 'L', hc = C(s.gauntlet || s.glove || s.skin), bare = !(s.gauntlet || s.glove), Y = 0.895;
  const W = (lx, ly, lz) => [sx * (ax + lx), Y + ly, lz], hd = { ['hand' + S]: 1 };
  const tone = (p, k = 1) => (bare ? mul(hc, k) : worn(mul(hc, k), p, 0.06));
  const PK = curve([[0.006, 0, 0.0215, 0.0285, 0], [-0.014, 0.004, 0.02, 0.032, -0.001], [-0.04, 0.012, 0.017, 0.0395, -0.003], [-0.068, 0.0185, 0.0142, 0.042, -0.003], [-0.086, PALMX + 0.001, 0.0125, 0.041, -0.002], [-0.094, PALMX + 0.001, 0.0095, 0.0385, -0.002]]);
  const lo = Q.seg <= 6, seg = Q.fingers ? 12 : lo ? 6 : 8;
  M.loft(lo ? [0.006, -0.04, -0.094] : PK.span(Q.fingers ? 1 : 0), seg, (ly, c, sn) => {
    const k = PK(ly), th = k[2] * (1 + 0.55 * gs(ly + 0.036, 0.02) * Math.max(0, -c) * Math.max(0, -sn * 1.3 + 0.2));
    const q = sect(c, sn, th, k[3], k[3], 3), slope = (q[1] + 0.03) / FZ * 0.006 * sm(-0.05, -0.09, ly), p = W(k[1] + q[0], ly + slope, k[4] + q[1]);
    return { p, c: tone(p), w: wmix({ ['fore' + S]: 1 }, hd, sm(0.03, -0.012, ly)) };
  }, { capA: true, capB: true });
  const wf = (ly, z) => { const a = fy(MCP, z), b = fy(PIP, z), c = fy(DIP, z); return ly > (a + b) / 2 ? wmix(hd, { ['finA' + S]: 1 }, sm(a + 0.007, a - 0.009, ly)) : ly > (b + c) / 2 ? wmix({ ['finA' + S]: 1 }, { ['finB' + S]: 1 }, sm(b + 0.007, b - 0.007, ly)) : wmix({ ['finB' + S]: 1 }, { ['finC' + S]: 1 }, sm(c + 0.006, c - 0.006, ly)); };
  if (Q.fingers) {
    const F = [[-0.0305, 0.0098, -0.162], [-0.0098, 0.0103, -0.1705], [0.0108, 0.0097, -0.1625], [0.0295, 0.0086, -0.142]], fs = Q.fingers > 1 ? 8 : 6;
    for (const [z, r, tip] of F) {
      const a = fy(MCP, z), b = fy(PIP, z), c = fy(DIP, z), ys = [a + 0.004, a - 0.008, (a + b) / 2, b + 0.005, b, b - 0.005, (b + c) / 2, c + 0.004, c, c - 0.004, lerp(c, tip, 0.6), tip + 0.004, tip];
      const rr = [1.04, 1, 0.93, 0.96, 1, 0.93, 0.86, 0.88, 0.9, 0.84, 0.8, 0.62, 0.3];
      M.loft(ys, fs, (ly, cs, sn, j) => { const p = W(PALMX + cs * r * rr[j] * 0.9, ly, z + sn * r * rr[j]); return { p, c: tone(p, j === 4 || j === 8 ? 0.93 : 1), w: wf(ly, z) }; }, { capB: true });
    }
  } else {
    /* the four fingers as one: it curls on the same three joints */
    const ys = lo ? [-0.09, -0.13, -0.164, -0.17] : [-0.09, -0.105, -0.122, -0.14, -0.155, -0.166, -0.17], rr = lo ? [1, 0.96, 0.62, 0.25] : [1, 1, 0.98, 0.94, 0.86, 0.6, 0.25], kn = lo ? 1 : 3;
    M.loft(ys, seg, (ly, c, sn, j) => { const q = sect(c, sn, 0.0092 * rr[j], 0.04 * (0.9 + 0.1 * rr[j]), 0.04 * (0.9 + 0.1 * rr[j]), 3.2), z = q[1] - 0.001, p = W(PALMX + q[0], ly + (j > kn ? 0.012 * ((z + 0.03) / FZ) * (j - kn) / 3 : 0), z); return { p, c: tone(p), w: wf(ly, 0) }; }, { capB: true });
  }
  /* the thumb, from the heel of the hand forward and down */
  const d = THUMB.dir, dl = Math.hypot(...d), D = d.map((x) => x / dl), U = [0.92, -0.39, 0], Vv = [D[1] * U[2] - D[2] * U[1], D[2] * U[0] - D[0] * U[2], D[0] * U[1] - D[1] * U[0]];
  const ts = lo ? [-0.012, 0.02, 0.05, 0.066] : [-0.012, 0.004, 0.02, 0.031, 0.036, 0.041, 0.054, 0.062, 0.066], tr = lo ? [0.014, 0.0118, 0.01, 0.003] : [0.014, 0.0135, 0.0118, 0.0112, 0.0116, 0.0108, 0.0098, 0.007, 0.003], tn = Q.fingers ? 8 : lo ? 4 : 6;
  M.grid(tn, ts.length, (i, j) => {
    const a = (i / tn) * Math.PI * 2, r = tr[j], t = ts[j], q = THUMB.at.map((o, k) => o + D[k] * t + U[k] * Math.cos(a) * r + Vv[k] * Math.sin(a) * r), p = W(q[0], q[1], q[2]);
    return { p, c: tone(p, j === 4 && !lo ? 0.93 : 1), w: wmix(hd, { ['thumb' + S]: 1 }, sm(-0.004, 0.012, t)) };
  }, { wrap: true, capA: true, capB: true });
}

// ---- the whole figure
function shape(spec, Q) {
  const s = { skin: 0xc9966f, hair: 0x3a2618, tunic: 0x41586b, trousers: 0x2c2a27, boots: 0x3d2a1a, leather: 0x5c4024, trim: 0xa88a4a, bulk: 1, shoulders: 1, skirt: 'tunic', hairStyle: 'short', eyes: 0x14100c, ...spec };
  const k = s.bulk, sh = s.shoulders, ax = 0.2 * sh, defs = figureBones(sh), M = new Mesh(defs), sub = Q.sub, seg = Q.seg;
  const coat = C(s.surcoat || s.armour || s.tunic), sleeve = C(s.sleeve || s.tunic), trous = C(s.trousers), boots = C(s.greaves || s.boots), leather = C(s.leather), trim = C(s.trim), skin = C(s.skin);
  const metal = !!s.metal;

  /* the trunk, in its coat: the hips, a waist, the chest, and the slope of the shoulders up to the neck */
  const TK = curve([[0.86, 0.118, 0.088, 0.1, 0.004, 2.3], [0.92, 0.148, 0.1, 0.112, 0.006, 2.4], [0.97, 0.156, 0.104, 0.112, 0.006, 2.4], [1.03, 0.146, 0.099, 0.1, 0.004, 2.4], [1.09, 0.134, 0.093, 0.088, 0.002, 2.3],
    [1.18, 0.148, 0.107, 0.097, 0.002, 2.4], [1.28, 0.172, 0.127, 0.115, 0.004, 2.5], [1.37, 0.19, 0.134, 0.124, 0.008, 2.5], [1.43, 0.195, 0.124, 0.122, 0.01, 2.4], [1.46, 0.193, 0.104, 0.11, 0.012, 2.3],
    [1.481, 0.166, 0.084, 0.096, 0.014, 2.2], [1.5, 0.138, 0.072, 0.085, 0.014, 2.1], [1.516, 0.104, 0.064, 0.076, 0.012, 2], [1.528, 0.074, 0.06, 0.07, 0.012, 2]]);
  const trunk = (y, c, sn) => { const t = TK(y), kk = y < 1.46 ? k : lerp(k, 1, sm(1.46, 1.5, y)), ws = y > 1.25 ? lerp(1, sh, sm(1.25, 1.4, y)) : 1, q = sect(c, sn, t[1] * kk * ws, t[2] * kk, t[3] * kk, t[5]); return [q[0], y, t[4] + q[1]]; };
  M.loft(TK.span(sub), seg + 2, (y, c, sn, j, i) => {
    const p = trunk(y, c, sn); let col = y < 1.0 ? trous : coat;
    col = worn(col, p, metal ? 0.03 : 0.08);
    if (y >= 1.0) { col = mul(col, 1 - 0.1 * gs(y - 1.1, 0.05) - (i === 0 && y > 1.09 && y < 1.44 ? 0.22 : 0) - 0.16 * sm(0.15, 0.175, Math.abs(p[0])) * sm(1.4, 1.45, y)); if (metal) col = mul(col, 0.9 + 0.2 * (Math.round(y * 60) % 2)); }
    return { p, c: col, w: wTorso(y) };
  }, { capA: true });

  /* the neck, and its skin */
  const NK = curve([[1.488, 0.073, 0.072, 0.016], [1.52, 0.064, 0.065, 0.012], [1.555, 0.057, 0.06, 0.008], [1.59, 0.0535, 0.0575, 0.004], [1.622, 0.053, 0.057, 0.002]]);
  M.loft(NK.span(Math.min(sub, 1)), Math.max(8, seg - 2), (y, c, sn) => {
    const t = NK(y), apple = Q.extras >= 2 ? 0.003 * gs(y - 1.548, 0.01) * Math.max(0, -sn) ** 4 : 0, sterno = Q.face >= 2 ? 0.002 * gs(Math.abs(c) - 0.6, 0.2) * Math.max(0, -sn) : 0;
    return { p: [c * (t[1] + sterno), y, t[3] + sn * (t[2] + apple)], c: mul(skin, 0.86 + 0.14 * sm(1.53, 1.5, y) + (sn < 0 ? -0.08 * sm(1.56, 1.6, y) : 0)), w: wTorso(y) };
  });
  /* the shirt's collar, standing a finger off the neck */
  if (Q.extras >= 0) M.loft([1.495, 1.528, 1.531, 1.5], Math.max(8, seg - 2), (y, c, sn, j) => { const t = NK(y), o = j < 2 ? 0.008 : 0.003, dip = sn < 0 ? 0.014 * sn * sn : 0; return { p: [c * (t[1] + o), y - (j === 1 || j === 2 ? dip : 0), t[3] + sn * (t[2] + o)], c: mul(sleeve, j > 1 ? 0.55 : 1.05), w: wTorso(y) }; });
  /* a worn coat's neck: a rolled edge of its own hide, standing off the shirt's collar */
  if (Q.extras >= 1 && s.armour !== undefined && !metal && (s.cowl === undefined || s.cowl === null)) {
    M.grid(seg + 4, 5, (i, j) => {
      const a = (i / (seg + 4)) * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), sn = Math.sin(a), b = (j / 4) * Math.PI * 2, front = Math.max(0, -sn), tr = 0.0085;
      const p0 = trunk(1.504 - 0.03 * front * front * front, c, sn), l = Math.hypot(p0[0], p0[2] - 0.012) || 1, o = tr * Math.cos(b) + 0.004;
      const p = [p0[0] * (1 + o / l), p0[1] + 0.003 + tr * 0.8 * Math.sin(b), 0.012 + (p0[2] - 0.012) * (1 + o / l)];
      return { p, c: mul(worn(coat, p, 0.08), 0.62 + 0.26 * Math.sin(b)), w: { chest: 0.85, neck: 0.15 } };
    }, { wrap: true, keep: () => true, inside: [0, 1.494, 0.012] });
  }
  /* a cloak's cowl: a roll of its cloth round the neck, lying lower on the breast */
  if (s.cowl !== undefined && s.cowl !== null && Q.extras >= 1) {
    const cc = C(s.cowl), nr = 7, cw = { chest: 0.8, neck: 0.2 };
    M.grid(seg + 6, nr, (i, j) => {
      const a = (i / (seg + 6)) * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), sn = Math.sin(a), b = (j / nr) * Math.PI * 2, front = Math.max(0, -sn);
      const fold = 1 + 0.16 * noise(c * 3, b, sn * 3) + 0.1 * Math.sin(a * 7 + b), tr = 0.027 * fold * (1 + 0.25 * front), R0 = 0.082 + 0.012 * Math.abs(c) * sh, y0 = 1.497 - 0.03 * front * front + 0.012 * Math.max(0, sn);
      const p = [c * (R0 * sh * 1.0 + tr * Math.cos(b)), y0 + tr * 0.72 * Math.sin(b), 0.012 + sn * (R0 * 0.95 + tr * Math.cos(b))];
      return { p, c: mul(worn(cc, p, 0.1), 0.82 + 0.22 * Math.sin(b) + 0.06 * fold), w: cw };
    }, { wrap: true, keep: () => true, inside: [0, 1.497, 0.012] });
    /* joined round the tube as well */
    M.grid(seg + 6, 2, (i, j) => {
      const a = (i / (seg + 6)) * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), sn = Math.sin(a), jj = j ? 0 : nr - 1, b = (jj / nr) * Math.PI * 2, front = Math.max(0, -sn);
      const fold = 1 + 0.16 * noise(c * 3, b, sn * 3) + 0.1 * Math.sin(a * 7 + b), tr = 0.027 * fold * (1 + 0.25 * front), R0 = 0.082 + 0.012 * Math.abs(c) * sh, y0 = 1.497 - 0.03 * front * front + 0.012 * Math.max(0, sn);
      const p = [c * (R0 * sh * 1.0 + tr * Math.cos(b)), y0 + tr * 0.72 * Math.sin(b), 0.012 + sn * (R0 * 0.95 + tr * Math.cos(b))];
      return { p, c: mul(worn(cc, p, 0.1), 0.82 + 0.22 * Math.sin(b) + 0.06 * fold), w: cw };
    }, { wrap: true, inside: [0, 1.497, 0.012] });
  }

  const h0 = M.pos.length;
  head(M, s, Q);
  if (s.helm) helmOn(M, s, Q);
  /* the head is made a touch large and set down smaller on the shoulders */
  for (let i = h0; i < M.pos.length; i += 3) for (let a = 0; a < 3; a++) M.pos[i + a] = HP[a] + (M.pos[i + a] - HP[a]) * HS;

  /* the arms: a sleeve from the shoulder's cap to the wrist, creased where it bends, and a bracer on the forearm */
  const AK = curve([[1.49, 0.02, 0.022, 0.022, -0.016, 0], [1.477, 0.05, 0.052, 0.052, -0.01, 0], [1.45, 0.065, 0.066, 0.066, -0.004, 0], [1.4, 0.066, 0.066, 0.066, 0, 0], [1.33, 0.058, 0.062, 0.058, 0.002, -0.002],
    [1.25, 0.052, 0.056, 0.053, 0.001, -0.002], [1.19, 0.045, 0.047, 0.047, 0, 0], [1.155, 0.042, 0.043, 0.045, 0, 0.002], [1.11, 0.048, 0.05, 0.048, 0.001, -0.002], [1.05, 0.045, 0.047, 0.044, 0.001, -0.002],
    [0.98, 0.037, 0.039, 0.037, 0, 0], [0.93, 0.028, 0.031, 0.03, 0, 0], [0.9, 0.0235, 0.03, 0.029, 0, 0]]);
  const jerkin = Q.extras >= 1 && s.armour !== undefined && !metal;
  let ays = AK.span(sub); if (jerkin) ays = ays.concat([1.352]).sort((a, b) => b - a);
  if (Q.folds) ays = ays.concat([1.205, 1.178, 1.166, 1.143, 1.131, 1.124]).sort((a, b) => b - a);
  const crease = (y) => (Q.folds ? 0.045 * Math.sin((y - 1.155) * 260) * gs(y - 1.155, 0.035) + 0.03 * Math.sin(y * 210) * gs(y - 1.125, 0.012) : 0);
  const bracer = s.bracer !== undefined ? C(s.gauntlet || s.bracer) : null;
  for (const [S, sx] of [['R', 1], ['L', -1]]) {
    const arm = (y, c, sn, grow = 0) => { const t = AK(y), kk = lerp(k, 1, sm(1.0, 0.9, y)), f = 1 + crease(y); return [sx * (ax + t[4] + c * (t[1] * kk * f + grow)), y, t[5] + sn * ((sn < 0 ? t[2] : t[3]) * kk * f + grow)]; };
    M.loft(ays, seg, (y, c, sn) => { const p = arm(y, sx * c, sn); return { p, c: mul(worn(jerkin && y > 1.352 ? coat : sleeve, p, metal ? 0.03 : 0.08), 1 - 0.5 * Math.abs(crease(y)) / 0.045 * 0.3 - 0.12 * sm(1.46, 1.5, y)), w: wArm(S, y) }; }, { capA: true, capB: true });
    /* a jerkin ends on the arm in a short sleeve with a rolled edge */
    if (jerkin) { const wy = [1.372, 1.368, 1.348, 1.344], wo = [0.002, 0.01, 0.0115, 0.002]; M.loft(wy, seg, (y, c, sn, j) => { const p = arm(y, sx * c, sn, wo[j]); return { p, c: mul(worn(coat, p, 0.06), j === 3 ? 0.4 : j === 2 ? 0.74 : 0.9), w: wArm(S, y) }; }); }
    if (bracer) {
      const by = [1.108, 1.104, 1.07, 1.03, 0.985, 0.945, 0.928, 0.925], bo = [0.001, 0.0065, 0.006, 0.0058, 0.0055, 0.0052, 0.005, 0.0005];
      M.loft(by, seg, (y, c, sn, j) => { const p = arm(y, sx * c, sn, bo[j]); const strap = Q.extras >= 2 && (j === 2 || j === 5); return { p, c: mul(worn(bracer, p, 0.07), strap ? 0.62 : j === 1 || j === 6 ? 1.15 : 1), w: wArm(S, y) }; });
      if (Q.extras >= 2) for (const y of [1.07, 0.945]) { const p = arm(y, sx, 0, 0.008); M.box(p, [0.004, 0.008, 0.007], mul(trim, 0.8), wArm(S, y)); }
    }
    if (s.gauntlet) { const gc = C(s.gauntlet), gy = [1.0, 0.95, 0.925, 0.918], go = [0.008, 0.018, 0.022, 0.006]; M.loft(gy, seg, (y, c, sn, j) => { const p = arm(y, sx * c, sn, go[j]); return { p, c: worn(gc, p, 0.05), w: wArm(S, y) }; }); }
    if (s.pauldron !== undefined) {
      /* a cap of hide over the point of the shoulder, and a second plate under it */
      const pc = C(s.pauldron), cen = [sx * (ax - 0.012), 1.462, 0], pw2 = { ['arm' + S]: 0.5, chest: 0.5 }, np = Math.max(8, seg - 2);
      const plate = (r, a0, a1, drop, tint) => M.grid(np, 6, (i, j) => {
        const a = (i / np) * Math.PI * 2, b = lerp(a0, a1, Math.min(j, 4) / 4) * Math.PI / 180, rr = j === 5 ? 0.9 : 1;
        const ox = r[0] * k * Math.sin(b) * Math.cos(a) * rr;
        const p = [cen[0] + sx * ox, cen[1] + r[1] * Math.cos(b) - drop + (j === 5 ? 0.003 : 0) - 0.22 * Math.max(-0.03, ox), cen[2] + r[2] * k * Math.sin(b) * Math.sin(a) * rr];
        return { p, c: mul(worn(pc, p, 0.06), tint * (j === 4 ? 1.2 : j === 5 ? 0.5 : 1)), w: pw2 };
      }, { wrap: true, capA: a0 < 1, inside: [cen[0], cen[1] - 0.03, cen[2]] });
      plate([0.077, 0.058, 0.084], 0, 96, 0, 1);
      if (Q.extras >= 1) plate([0.081, 0.076, 0.088], 60, 102, 0.008, 0.86);
    }
    hand(M, s, Q, sx, ax);
  }

  /* the legs: breeches to the boot's top, a boot with a turned cuff, a foot with a heel and a sole under it */
  if (!s.float) {
    const lx = 0.095, bt = s.bootTop || 0.42;
    const LK = curve([[0.995, 0.07, 0.08, 0.086, 0.004, 0.004], [0.93, 0.091, 0.098, 0.1, 0.002, 0.004], [0.86, 0.092, 0.1, 0.098, 0, 0.002], [0.76, 0.085, 0.094, 0.09, 0, 0], [0.66, 0.074, 0.083, 0.076, 0, 0],
      [0.57, 0.06, 0.066, 0.062, 0, 0], [0.515, 0.056, 0.064, 0.057, 0, -0.002], [0.47, 0.052, 0.055, 0.06, 0, 0.002], [0.4, 0.058, 0.052, 0.076, 0.003, 0.004], [0.32, 0.05, 0.047, 0.063, 0.001, 0.004],
      [0.22, 0.04, 0.04, 0.046, 0, 0.004], [0.14, 0.034, 0.038, 0.038, 0, 0.004], [0.095, 0.034, 0.04, 0.04, 0, 0.004]]);
    const FK = curve([[0.084, 0.005, 0.034, 0], [0.08, 0.02, 0.056, 0], [0.071, 0.034, 0.086, 0], [0.04, 0.04, 0.106, 0], [0, 0.043, 0.11, 0], [-0.05, 0.046, 0.09, 0.002], [-0.1, 0.05, 0.067, 0.004], [-0.15, 0.049, 0.053, 0.004], [-0.186, 0.04, 0.045, 0.003], [-0.207, 0.022, 0.036, 0.002], [-0.213, 0.006, 0.028, 0.002]]);
    const lo = Q.seg <= 6;
    let lys = lo ? [0.995, 0.86, 0.66, 0.515, bt + 0.012, bt + 0.01, 0.32, 0.095] : LK.span(sub, bt - 0.02);
    if (Q.folds) lys = lys.concat([0.545, 0.53, 0.5, 0.485]).sort((a, b) => b - a);
    const lcrease = (y) => (Q.folds ? 0.035 * Math.sin((y - 0.515) * 230) * gs(y - 0.515, 0.03) + 0.03 * Math.sin(y * 200) * gs(y - bt - 0.03, 0.02) : 0);
    const sole = mul(boots, 0.42), grv = s.greaves ? C(s.greaves) : null, grt = s.greaves ? C(s.greavesTrim || s.greaves) : null;
    for (const [S, sx] of [['R', 1], ['L', -1]]) {
      const leg = (y, c, sn, grow = 0) => { const t = LK(y), kk = lerp(k, 1, sm(0.3, 0.12, y)), f = 1 + (y > bt ? lcrease(y) : 0); return [sx * (lx + t[4] + c * (t[1] * kk * f + grow)), y, t[5] + sn * ((sn < 0 ? t[2] : t[3]) * kk * f + grow)]; };
      M.loft(lys, seg, (y, c, sn, j) => { const p = leg(y, sx * c, sn, lo && j > 4 ? 0.008 : 0.002); return { p, c: lo && j > 4 ? worn(boots, p, 0.08) : mul(worn(trous, p, 0.09), 1 - 0.3 * Math.abs(lcrease(y)) / 0.035), w: wLeg(S, y) }; }, { capA: true });
      /* the boot's leg */
      const by = [bt - 0.036, bt - 0.032, bt + 0.012, bt + 0.014, bt - 0.03].concat(LK.span(Math.min(sub, 1), 0.095, bt - 0.05).reverse()), bo = [0.008, 0.016, 0.015, 0.007, 0.007];
      const wr = (y) => (Q.folds ? 0.05 * Math.sin(y * 190) * gs(y - 0.17, 0.035) : 0);
      if (!lo) M.loft(by, seg, (y, c, sn, j) => { const p = leg(y, sx * c, sn, (j < 5 ? bo[j] : 0.007) + 0.04 * wr(y)); return { p, c: mul(worn(boots, p, 0.08), (j < 2 ? 1.12 : j === 3 ? 0.5 : 1) * (1 - 2.5 * Math.abs(wr(y)))), w: wLeg(S, Math.min(y, bt)) }; });
      if (grv) {
        const gy = [0.49, 0.485, 0.42, 0.3, 0.17, 0.125, 0.12], go = [0.008, 0.018, 0.017, 0.015, 0.014, 0.013, 0.008];
        M.loft(gy, seg, (y, c, sn, j) => { const p = leg(y, sx * c, sn, go[j] * (sn < 0.5 ? 1 : 0.75)); return { p, c: worn(grv, p, 0.04), w: wLeg(S, y) }; });
        M.grid(8, 5, (i, j) => { const a = (i / 8) * Math.PI * 2, b = (j / 4) * 1.5; return { p: [sx * (lx + 0.058 * k * Math.sin(b) * Math.cos(a)), 0.522 + 0.056 * Math.sin(b) * Math.sin(a), -0.03 * k - 0.048 * Math.cos(b)], c: grt, w: { ['thigh' + S]: 0.5, ['shin' + S]: 0.5 } }; }, { wrap: true, capA: true, inside: [sx * lx, 0.522, 0] });
      }
      /* the foot */
      const wFoot = (z) => wmix({ ['foot' + S]: 1 }, { ['toe' + S]: 1 }, sm(-0.092, -0.148, z));
      const fz = lo ? [0.084, 0.071, 0, -0.1, -0.186, -0.213] : FK.span(Math.min(sub, 2)), fn = lo ? 6 : Math.max(8, seg - 2), y0 = lo ? 0 : 0.015;
      M.loft(fz, fn, (z, c, sn, j) => {
        const t = FK(z), q = sect(c, sn, t[1], (t[2] - y0) / 2, (t[2] - y0) / 2, 2.7), p = [sx * (lx + t[3] + c * 0 + sx * q[0] * 1), (t[2] + y0) / 2 - q[1], z];
        return { p, c: mul(worn(boots, p, 0.08), 1 - 0.18 * sm(0.04, 0.016, p[1])), w: wFoot(z) };
      }, { capA: true, capB: true });
      if (!lo) M.loft(fz, fn, (z, c, sn, j) => {
        const t = FK(z), heel = z > 0.02 ? 0 : 0.004, q = sect(c, sn, t[1] + 0.004, (y0 + 0.004 - heel) / 2, (y0 + 0.004 - heel) / 2, 3.2);
        return { p: [sx * (lx + t[3]) + q[0], (y0 + 0.004 + heel) / 2 - q[1], z * 1.02], c: sole, w: wFoot(z) };
      }, { capA: true, capB: true });
    }
  }

  
  /* the coat's skirt: from the belt to the thigh, standing off the legs in folds, with its hem and the dark inside it */
  if (s.skirt === 'tunic' && !s.float) {
    const SK = curve([[1.06, 0.142, 0.098, 0.096], [0.99, 0.168, 0.116, 0.121], [0.9, 0.189, 0.133, 0.14], [0.8, 0.2, 0.144, 0.151], [0.745, 0.205, 0.149, 0.155], [0.73, 0.206, 0.15, 0.156]]);
    const nf = Q.folds ? (Q.folds > 1 ? 9 : 7) : 0, ns = Q.skirt, sys = SK.span(Q.folds ? 2 : sub ? 1 : 0);
    const sk = (y, c, sn, i, inn = 0) => { const t = SK(y), a = (i / ns) * Math.PI * 2, f = 1 + (nf ? 0.075 * sm(1.03, 0.75, y) * Math.sin(a * nf + 0.6 * Math.sin(a * 2)) : 0) - inn, q = sect(c, sn, t[1] * k * f, t[2] * k * f, t[3] * k * f, 2.3); return [q[0], y, 0.004 + q[1]]; };
    M.loft(sys, ns, (y, c, sn, j, i) => { const p = sk(y, c, sn, i), a = (i / ns) * Math.PI * 2, fold = nf ? Math.sin(a * nf + 0.6 * Math.sin(a * 2)) * sm(1.0, 0.74, y) : 0; return { p, c: y < 0.75 ? mul(trim, 0.9 + 0.1 * fold) : mul(worn(coat, p, metal ? 0.03 : 0.08), 0.88 + 0.2 * fold), w: wSkirt(p[0], y) }; });
    M.loft([0.73, 0.77], ns, (y, c, sn, j, i) => ({ p: sk(y, c, sn, i, j ? 0.1 : 0.03), c: mul(coat, 0.25), w: wSkirt(c * 0.2, y) }));
  }
  /* the belt, on the hips and lower before than behind, with its buckle */
  if (!s.float) {
    const by = [1.078, 1.076, 1.034, 1.032], bo = [0.004, 0.011, 0.011, 0.004];
    M.loft(by, seg + 6, (y, c, sn, j) => { const dip = -0.012 * Math.max(0, -sn), p0 = trunk(y + dip, c, sn), l = Math.hypot(p0[0], p0[2]) || 1, o = bo[j] + 0.004; return { p: [p0[0] * (1 + o / l), y + dip, p0[2] * (1 + o / l)], c: worn(leather, p0, 0.08), w: { hips: 0.85, spine: 0.15 } }; });
    const bz = trunk(1.04, 0, -1)[2] - 0.017;
    M.box([0, 1.043, bz], [0.024, 0.021, 0.004], trim, { hips: 0.85, spine: 0.15 });
    if (Q.extras >= 1) M.box([0, 1.043, bz - 0.003], [0.014, 0.012, 0.003], mul(leather, 0.7), { hips: 0.85, spine: 0.15 });
    if (Q.extras >= 1) {
      /* a pouch on the right hip, and the belt's end hanging */
      const px = trunk(1.0, 0.82, -0.57);
      M.box([px[0] + 0.018, 0.99, px[2] - 0.012], [0.034, 0.036, 0.016], worn(leather, px, 0.1), { hips: 0.8, thighR: 0.2 }, -0.6);
      M.box([px[0] + 0.022, 1.008, px[2] - 0.029], [0.03, 0.014, 0.004], mul(leather, 0.7), { hips: 0.8, thighR: 0.2 }, -0.6);
      M.box([-0.03, 0.985, bz + 0.002], [0.011, 0.045, 0.003], mul(leather, 0.9), { hips: 0.7, thighL: 0.3 });
    }
  }
  if (Q.extras >= 2 && !metal && !s.surcoat) {
    /* the coat is laced down the breast */
    for (let n = 0; n < 5; n++) { const y = 1.4 - n * 0.055, z = trunk(y, 0, -1)[2] - 0.003; M.box([0, y, z], [0.017, 0.0035, 0.002], mul(coat, 0.5), wTorso(y), 0); }
  }
  return { M, s, defs, ax };
}

const _ax = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _m = new THREE.Matrix4();
export function buildFigure(spec = {}, o = {}) {
  const Q = LEVELS[o.level] || LEVELS.B, t0 = performance.now();
  const { M, s, defs, ax } = shape(spec, Q), geo = M.geometry();
  const skel = makeSkeleton(defs), mesh = new THREE.SkinnedMesh(geo, bodyMaterial());
  mesh.add(skel.root); mesh.bind(new THREE.Skeleton(skel.list));
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.6); mesh.frustumCulled = false;
  const root = new THREE.Group(); root.add(mesh);
  const bones = {}, more = {}; for (const d of defs) (HUMAN_BONES.some((h) => h[0] === d[0]) ? bones : more)[d[0]] = skel.bones[d[0]];
  const rig = { root, mesh, bones, more, list: skel.list.filter((b) => bones[b.name]), rest: skel.rest, defs, spec: s, level: Q.id, tris: geo.index.count / 3, ms: 0, say: 0, blink: 0, gaze: [0, 0], curl: { R: 0.25, L: 0.25 } };
  /* a far body for the same bones: drawn in place of this one beyond `far` metres from the eye */
  if (o.far) {
    const f = shape(spec, LEVELS.far), fm = new THREE.SkinnedMesh(f.M.geometry(), mesh.material);
    fm.bind(mesh.skeleton, mesh.bindMatrix); fm.castShadow = true; fm.receiveShadow = true; fm.frustumCulled = false; fm.visible = false; root.add(fm);
    rig.farMesh = fm; rig.farAt = o.far === true ? 30 : o.far; rig.farTris = fm.geometry.index.count / 3;
  }
  life(rig, o.r || Math.random);
  rig.ms = performance.now() - t0;
  return rig;
}

/* What no animation asks for. tick(dt, s): s.look, a point in the world the eyes go to (or nothing); s.eye, where the
   one looking at the figure stands (for the far body) */
function life(rig, r) {
  const m = rig.more, S = { blinkAt: 1.5 + r() * 3, bt: -1, gx: 0, gy: 0, wander: 0, wx: 0, wy: 0, jaw: 0, talk: 0, cR: 0.25, cL: 0.25 };
  const PIPA = new THREE.Vector3(0, MCP.dy, FZ).normalize(), PIPB = new THREE.Vector3(0, PIP.dy, FZ).normalize(), PIPC = new THREE.Vector3(0, DIP.dy, FZ).normalize();
  const d = new THREE.Vector3(...THUMB.dir).normalize(), tAxis = { R: new THREE.Vector3(-0.92, -0.3, -0.25).normalize().cross(d).normalize().negate(), L: null };
  tAxis.L = tAxis.R.clone(); tAxis.L.y *= -1; tAxis.L.z *= -1;
  const held = (b) => b.children.some((c) => c.isMesh || (c.isGroup && c.children.length));
  rig.tick = (dt, s = {}) => {
    /* the lids: a blink every few seconds, quick down and slower up */
    S.blinkAt -= dt; if (S.blinkAt < 0) { S.blinkAt = 2.2 + r() * 4.5; S.bt = 0; }
    let bl = rig.blink; if (S.bt >= 0) { S.bt += dt; bl = Math.max(bl, S.bt < 0.07 ? S.bt / 0.07 : 1 - (S.bt - 0.07) / 0.13); if (S.bt > 0.2) S.bt = -1; }
    if (rig.shut) bl = 1;
    m.lids.quaternion.setFromAxisAngle(_ax.set(1, 0, 0), -0.53 * Math.max(0, Math.min(1, bl)));
    /* the eyes: to what is looked at, within what an eye can turn; or about, a little, now and then */
    let gx = rig.gaze[0], gy = rig.gaze[1];
    if (s.look) { rig.bones.head.updateWorldMatrix(true, false); _v.copy(s.look).applyMatrix4(_m.copy(rig.bones.head.matrixWorld).invert()); _v.y -= EYE.y - rig.rest.head.y; _v.z -= EYE.z; const l = Math.hypot(_v.x, _v.z) || 1; gx = Math.atan2(-_v.x, -_v.z); gy = Math.atan2(_v.y, l); if (Math.abs(gx) > 1.2) { gx = 0; gy = 0; } }
    else { S.wander -= dt; if (S.wander < 0) { S.wander = 0.8 + r() * 2.6; S.wx = (r() - 0.5) * 0.3; S.wy = (r() - 0.5) * 0.12; } gx += S.wx; gy += S.wy; }
    gx = Math.max(-0.5, Math.min(0.5, gx)); gy = Math.max(-0.3, Math.min(0.3, gy));
    const e = Math.min(1, dt * 18); S.gx += (gx - S.gx) * e; S.gy += (gy - S.gy) * e;
    _q.setFromAxisAngle(_ax.set(0, 1, 0), S.gx); _q2.setFromAxisAngle(_ax.set(1, 0, 0), S.gy); m.eyeR.quaternion.copy(_q).multiply(_q2); m.eyeL.quaternion.copy(m.eyeR.quaternion);
    /* the jaw: as far open as `say`, and while `talking` it works by itself */
    if (rig.talking) S.talk += dt; const want = Math.max(rig.say, rig.talking ? 0.5 * Math.abs(Math.sin(S.talk * 9)) * (0.6 + 0.4 * Math.sin(S.talk * 3.1)) : 0);
    S.jaw += (want - S.jaw) * Math.min(1, dt * 20); m.jaw.quaternion.setFromAxisAngle(_ax.set(1, 0, 0), -0.16 * S.jaw);
    /* the hands: closed on what they hold, and hung open a little when empty */
    for (const k of ['R', 'L']) {
      const want2 = rig.curl[k + 'x'] !== undefined ? rig.curl[k + 'x'] : held(rig.bones['hand' + k]) || (k === 'L' && held(rig.bones.foreL)) ? 1 : rig.curl[k];
      const key = 'c' + k; S[key] += (want2 - S[key]) * Math.min(1, dt * 14); const c = S[key], sg = k === 'R' ? -1 : 1;
      m['finA' + k].quaternion.setFromAxisAngle(_ax.copy(PIPA), sg * 1.42 * c); m['finB' + k].quaternion.setFromAxisAngle(_ax.copy(PIPB), sg * 1.5 * c); m['finC' + k].quaternion.setFromAxisAngle(_ax.copy(PIPC), sg * 0.95 * c);
      m['thumb' + k].quaternion.setFromAxisAngle(tAxis[k], 0.95 * c);
    }
    if (rig.farMesh && s.eye) { rig.root.getWorldPosition(_v); const far = _v.distanceTo(s.eye) > rig.farAt; rig.farMesh.visible = far; rig.mesh.visible = !far; }
  };
  rig.tick(0);
}
