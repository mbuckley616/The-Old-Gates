/* global THREE */
/* The shape of a person: all of actors/figure.js that is sums and asks nothing of the game (Session 3778; the words at that
   file's head are about this one too). It is a file of its own so that a thread beside the game can read it and little else
   (actors/bodyworker.js). `THREE` is asked for its colours and its geometry alone */
import { HUMAN_BONES } from './builder.js';
import '../render/bounds.js';   /* a mesh's normals, on the bare numbers */
import { kidFace, kidRelief, kidTone, kidSize, kidTrunk, kidSlope, bend, HAND, wideOf, wideBack } from './figure-child.js';   /* a child's head and build, for a look with `child` (Session 3707) */
import { burnt, bound } from './figure-burnt.js';   /* one who came out of a fire, for a look with `fire` (Session 3983) */
import { linenOf, bathing, bareBody } from './figure-bare.js';   /* one dressed down to their linen, for a look with `linen` (Session 4095) */
import { wearing } from './figure-wear.js';   /* everything worn but the first clothes (Session 3611) */
import { hidden, surface, lay } from './figure-lay.js';   /* what lies on the shoulders, laid on them (Session 4139) */

export const LEVELS = {
  far: { id: 'far', seg: 6, sub: 0, face: 0, fingers: 0, folds: 0, extras: 0, skirt: 8 },
  A: { id: 'A', seg: 10, sub: 1, face: 1, fingers: 0, folds: 0, extras: 0, skirt: 14 },
  B: { id: 'B', seg: 14, sub: 2, face: 2, fingers: 1, folds: 1, extras: 1, skirt: 28 },
  C: { id: 'C', seg: 18, sub: 3, face: 3, fingers: 2, folds: 2, extras: 2, skirt: 36 },
};

const EYE = { x: 0.0318, y: 1.684, z: -0.0755, r: 0.0135 };
const JAW = [0, 1.652, 0.012];
/* the hand's own space: its origin at the wrist, x away from the body, y up, z back. Where each joint of the fingers
   lies across the hand (index side to little-finger side), as a line: a point on it and the way it runs */
export const MCP = { y: -0.089, dy: 0.006 }, PIP = { y: -0.1225, dy: 0.015 }, DIP = { y: -0.1445, dy: 0.021 }, FZ = 0.059, PALMX = 0.02;
const fy = (J, z) => J.y + J.dy * ((z + 0.03) / FZ);
/* The head's size and place on the body (Session 3647; his note of 26 Dec 2026: "their heads look a bit undersized in
   proportion to their frames"). It is made about `HP` and set down `HS` times that size about `HQ`. Measured before:
   8.4 heads to the body's height and shoulders 3.6 head widths across (a woman's 3.2), where a real adult is 7.5 and
   just under 3, and the old body was 6.2 and 2.8. Now the head is 12% larger and 15 mm lower, and the shoulders 6%
   narrower (`SHW`, at the end of `shape`): 7.6 heads, and 3.1 widths (a woman's 2.7). The neck is shorter by what the head came down */
const HS = 1.064, HP = [0, 1.56, -0.005], HQ = [0, 1.545, -0.005];
export const SHW = 0.94;
export const THUMB = { at: [-0.002, -0.032, -0.03], dir: [-0.3, -0.7, -0.62] };

export function figureBones(sh = 1) {
  const ax = 0.2 * sh, defs = HUMAN_BONES.map((d) => d.slice());
  for (const d of defs) if (/^(arm|fore|hand)/.test(d[0])) d[2] *= sh;
  const hs = (x, y, z) => [HQ[0] + (x - HP[0]) * HS, HQ[1] + (y - HP[1]) * HS, HQ[2] + (z - HP[2]) * HS];
  defs.push(['jaw', 'head', ...hs(...JAW)], ['lids', 'head', ...hs(0, EYE.y, EYE.z)], ['eyeR', 'head', ...hs(EYE.x, EYE.y, EYE.z)], ['eyeL', 'head', ...hs(-EYE.x, EYE.y, EYE.z)]);
  defs.push(['brow', 'head', ...hs(0, 1.7, EYE.z)]);   /* both brows on one bone: it rises, sinks and tips (actors/gaze.js; Session 3629) */
  /* what an expression moves (actors/mood.js; Session 3646): a corner of the mouth each side, the upper lip, the lower and a second pair of corners (these three on the jaw; Session 3676), the lower lids
     (both on one hinge through the eyes, as the upper are), and a brow each side under `brow`, which tips about its outer third */
  defs.push(['cornR', 'head', ...hs(0.025, 1.617, -0.088)], ['cornL', 'head', ...hs(-0.025, 1.617, -0.088)], ['lipU', 'head', ...hs(0, 1.623, -0.096)], ['lipL', 'jaw', ...hs(0, 1.608, -0.096)], ['cornRj', 'jaw', ...hs(0.025, 1.617, -0.088)], ['cornLj', 'jaw', ...hs(-0.025, 1.617, -0.088)], ['under', 'head', ...hs(0, EYE.y, EYE.z)],
    ['browR', 'brow', ...hs(0.045, 1.7, EYE.z)], ['browL', 'brow', ...hs(-0.045, 1.7, EYE.z)]);
  /* and a shoulder each side for what lies on it: it stands where the arm's joint does and goes half the way the arm goes (`half`, figure.js; Session 4139) */
  for (const S of ['R', 'L']) { const a = defs.find((d) => d[0] === 'arm' + S); defs.push(['cap' + S, 'chest', a[2], a[3], a[4]]); }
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
  constructor(defs) { this.idx = {}; defs.forEach((d, i) => (this.idx[d[0]] = i)); this.pos = []; this.col = []; this.si = []; this.sw = []; this.ind = []; this.weld = []; this.lit = null; /* (corner: the way it faces, where a shape knows better than its triangles; figure-bare.js) */ this.tag = null; this.tags = []; this.lie = 0; this.lies = []; }   /* (tag: the slot a corner is made under, 'body', 'head', 'hands' or 'legs', for figurePiece) */
  v(p, c, w) {
    const n = this.pos.length / 3; this.pos.push(p[0], p[1], p[2]); this.col.push(c[0], c[1], c[2]); this.tags.push(this.tag); this.lies.push(this.lie);
    const e = []; for (const k in w) if (w[k] > 0.004) e.push([this.idx[k], w[k]]);
    e.sort((a, b) => b[1] - a[1]); e.length = Math.min(e.length, 4); let s = 0; for (const x of e) s += x[1];
    for (let k = 0; k < 4; k++) { this.si.push(k < e.length ? e[k][0] : 0); this.sw.push(k < e.length ? e[k][1] / s : 0); }
    return n;
  }
  /* the triangles whose corners were all made under one tag, as a shape of their own with no bones, standing as built */
  piece(tag, move) {
    const at = new Map(), pos = [], col = [], ind = [];
    for (let i = 0; i < this.ind.length; i += 3) {
      const tri = [this.ind[i], this.ind[i + 1], this.ind[i + 2]]; if (tri.some((v) => this.tags[v] !== tag)) continue;
      for (const v of tri) { if (!at.has(v)) { at.set(v, pos.length / 3); const q = [this.pos[v * 3], this.pos[v * 3 + 1], this.pos[v * 3 + 2]]; pos.push(...(move ? move(q) : q)); col.push(this.col[v * 3], this.col[v * 3 + 1], this.col[v * 3 + 2]); } ind.push(at.get(v)); }
    }
    if (!ind.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ind); g.computeVertexNormals();
    return g;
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
      if (o.turn) tri.push(a, b, d, a, d, c); else tri.push(a, b, c, b, d, c);   /* (`turn`: each square is folded on its other diagonal, for a lining whose rows run the other way from the cloth's; Session 3959) */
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
    for (let t = 0; t < keep.length; t += 3) { if ((vol < 0) !== !!o.flip) this.ind.push(base + keep[t], base + keep[t + 2], base + keep[t + 1]); else this.ind.push(base + keep[t], base + keep[t + 1], base + keep[t + 2]); }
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
    /* corners that are two for the skeleton's sake and one to the eye are lit as one */
    const n = g.attributes.normal.array; for (let i = 0; i < this.weld.length; i += 2) { const a = this.weld[i] * 3, b = this.weld[i + 1] * 3; let x = n[a] + n[b], y = n[a + 1] + n[b + 1], z = n[a + 2] + n[b + 2]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; n[a] = n[b] = x; n[a + 1] = n[b + 1] = y; n[a + 2] = n[b + 2] = z; }
    if (this.lit) for (const [i, q] of this.lit) { let l = 0; const v = [0, 1, 2].map((a) => { const x = n[i * 3 + a] * (1 - q[3]) + q[a] * q[3]; l += x * x; return x; }); l = Math.sqrt(l) || 1; for (let a = 0; a < 3; a++) n[i * 3 + a] = v[a] / l; }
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
const wSkirt = (x, y) => { const h = lerp(1, 0.14, sm(1.02, 0.75, y)), r = sm(-0.06, 0.06, x); return { hips: h, thighR: (1 - h) * r, thighL: (1 - h) * (1 - r) }; };

// ---- the head. A slice of it at a height: [y, half width, front, back, squareness, how far the front narrows].
// Session 3609 laid it out again to a real head's measures (docs/devlog/3609.md has the table): the chin's foot at 1.568
// and the crown at 1.8, the eyes on the line half way; the brow, the nose's foot and the chin's a third of the face
// apart; the cheekbones the widest of the face, and from them a taper to the jaw's corner (1.603, under the ear), where
// the outline turns in to a chin less than half as wide. Under 1.603 a slice is only the jaw: it ends at the jaw's own
// lower edge, which climbs from the chin to the corner, and what lies behind that edge is the neck's.
const SKULL = curve([
  [1.568, 0.011, -0.075, -0.069, 2, 0], [1.5715, 0.022, -0.0815, -0.064, 2.3, 0], [1.577, 0.0312, -0.086, -0.053, 2.3, 0], [1.584, 0.039, -0.088, -0.038, 2.1, 0],
  [1.591, 0.0455, -0.0875, -0.025, 1.9, 0], [1.597, 0.0525, -0.087, -0.013, 1.75, 0], [1.603, 0.0568, -0.0895, 0.0, 1.7, 0], [1.609, 0.0592, -0.0925, 0.016, 1.72, 0.02],
  [1.615, 0.0608, -0.0952, 0.032, 1.75, 0.04], [1.622, 0.0622, -0.0962, 0.048, 1.8, 0.06], [1.63, 0.0635, -0.0965, 0.062, 1.85, 0.08], [1.638, 0.0647, -0.0962, 0.075, 1.9, 0.1],
  [1.65, 0.0664, -0.0945, 0.084, 2.1, 0.11], [1.662, 0.068, -0.0925, 0.0905, 2.3, 0.1], [1.684, 0.0695, -0.0905, 0.096, 2.55, 0.08], [1.7, 0.0715, -0.096, 0.098, 2.5, 0.09],
  [1.712, 0.0737, -0.097, 0.098, 2.3, 0.11], [1.727, 0.0755, -0.0955, 0.097, 2.1, 0.12], [1.745, 0.075, -0.09, 0.093, 2.1, 0.1], [1.757, 0.0728, -0.083, 0.088, 2.1, 0.09],
  [1.772, 0.0672, -0.068, 0.079, 2.1, 0.07], [1.788, 0.053, -0.042, 0.06, 2.05, 0.04], [1.797, 0.033, -0.016, 0.036, 2, 0], [1.8, 0.006, 0.006, 0.016, 2, 0],
]);
const CHIN = 1.568, GONION = 1.603;
/* the mouth: the line between the lips, half its width, and how tall the upper lip and the lower are at their middle */
const MOUTH = 1.615, MW = 0.025, LIPU = 0.0062, LIPL = 0.009;
/* three faces on the one skull: how wide the jaw and chin, how long and broad the nose, how heavy the brow, how much
   cheekbone, how full the lips. A look picks one (`faceOf`), so a town is not all brothers; and a woman's is each of
   them made lighter (WOMAN) */
const FACES = [{ deep: 1, jaw: 1, chin: 1, nose: 1, noseW: 1, brow: 1, cheek: 1, lip: 1 }, { deep: 1.1, jaw: 1.04, chin: 1.15, nose: 0.92, noseW: 1.18, brow: 1.3, cheek: 0.8, lip: 0.9 }, { deep: 1.05, jaw: 0.97, chin: 0.84, nose: 1.1, noseW: 0.9, brow: 0.85, cheek: 1.4, lip: 1.08 }];
const WOMAN = { deep: 0.3, jaw: 0.94, chin: 0.72, nose: 0.8, noseW: 0.84, brow: 0.3, cheek: 1.12, lip: 1.4 };
let FV = { ...FACES[0], soft: 0, bend: 0, hump: 0, browLow: 0, skew: 0, chinOut: 1, earR: 0, earL: 0, pock: 0, scar: 0, weather: 0, neck: 1, fine: 0, eye: 1 };
const STYLES = ['short', 'long', 'tail', 'bun', 'bald'];
const lookNo = (s) => Math.abs(((s.skin >> 3) * 7 + (s.hair >> 2) * 13 + Math.round((s.bulk || 1) * 100) * 31 + STYLES.indexOf(s.hairStyle) * 17 + (s.beard ? 5 : 0)) | 0);
export const faceOf = (s) => (s.face !== undefined ? s.face : lookNo(s)) % 3;
/* THE RANGE OF FACES (Session 3647; his note of 26 Dec 2026: "a beautiful face and an ugly face to help define the
   scale / range of faces"). A look's `fair` is one number, 0 the plainest and 1 the fairest, and `faceSeed` says which
   way: above the middle a face is drawn toward `IDEAL` (even, clear bones, a fine nose, full lips, an easy brow, clean
   skin); below it, it is given some of `MARKS_OF`, more of them and each stronger the lower it stands, chosen and
   ordered by the seed, so that two plain people are plain in different ways. None of them stands for a people, an
   illness or a disability: they are a nose broken once, a jaw, a brow, ears, weather and old cuts. With no `fair` a
   face is what it was. `NONE` is every mark at rest */
const NONE = { bend: 0, hump: 0, browLow: 0, skew: 0, chinOut: 1, earR: 0, earL: 0, pock: 0, scar: 0, weather: 0, neck: 1, fine: 0, eye: 1 };
/* (`fine`, 0 to 1 over the upper half: eyes up to 5% larger, a darker line of lash, brows with an arch, lips with a
   clear edge. The first mark of anyone under the middle is one of `SHAPE`, and strong from the start, so that each has
   one thing they would be described by: a big nose, a heavy jaw, a low brow, ears that stand out) */
const SHAPE = ['bend', 'hump', 'heavy', 'weak', 'lowbrow', 'ear', 'broad'];
const IDEAL = { deep: 1, jaw: 0.98, chin: 0.94, nose: 0.96, noseW: 0.84, brow: 0.74, cheek: 1.25, lip: 1.1 };
const MARKS_OF = {
  bend: (f, k, r) => { f.bend = (r() < 0.5 ? -1 : 1) * k; f.hump = Math.max(f.hump, 0.5 * k); },                  /* a nose broken once, and set crooked */
  hump: (f, k) => { f.hump = Math.max(f.hump, k); f.nose *= 1 + 0.26 * k; f.noseW *= 1 + 0.3 * k; },              /* a big nose with a hump to its bridge */
  heavy: (f, k) => { f.deep *= 1 + 0.25 * k; f.jaw *= 1 + 0.15 * k; f.chin *= 1 + 0.45 * k; f.chinOut = 1 + 1.3 * k; f.neck *= 1 + 0.18 * k; },   /* a heavy jaw on a bull neck */
  weak: (f, k) => { f.deep *= 1 - 0.5 * k; f.jaw *= 1 - 0.1 * k; f.chin *= 1 - 0.36 * k; f.chinOut = 1 - 1.7 * k; f.neck *= 1 - 0.12 * k; },   /* a weak chin on a thin neck */
  lowbrow: (f, k) => { f.browLow = k; f.brow *= 1 + 1.2 * k; },                                                   /* a low, heavy brow */
  skew: (f, k, r) => { f.skew = (r() < 0.5 ? -1 : 1) * k; },                                                       /* one eye's brow and cheek lower than the other's */
  broad: (f, k) => { f.jaw *= 1 + 0.11 * k; f.cheek *= 1 - 0.3 * k; f.chin *= 1 + 0.15 * k; f.noseW *= 1 + 0.12 * k; },   /* a broad, flat face */
  thin: (f, k) => { f.lip *= 1 - 0.68 * k; },                                                                      /* thin lips */
  ear: (f, k, r) => { const a = r(); if (a < 0.6) f.earR = k; if (a > 0.3) f.earL = k * (a < 0.6 ? 0.55 : 1); },     /* an ear set out, or both, never quite alike */
  pock: (f, k) => { f.pock = k; },                                                                                 /* pocked skin */
  weather: (f, k) => { f.weather = k; },                                                                           /* weathered: red and rough from years out of doors */
  scar: (f, k, r) => { f.scar = (r() < 0.5 ? -1 : 1) * k; },                                                       /* an old cut down one cheek */
};
const CLASH = { heavy: 'weak', weak: 'heavy' };
const rngOf = (n) => { let a = (n * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export function marksOf(s) {   /* which marks a look's face carries, in order: for a check, and for whoever writes of them */
  if (s.fair === undefined) return [];
  const u = clamp01((0.5 - s.fair) * 2), n = u > 0.03 ? 1 + Math.round(4 * Math.pow(u, 1.3)) : 0, r = rngOf((s.faceSeed !== undefined ? s.faceSeed : lookNo(s)) + 11), names = Object.keys(MARKS_OF), out = [];
  for (let i = names.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [names[i], names[j]] = [names[j], names[i]]; }
  const lead = names.findIndex((m) => SHAPE.includes(m)); names.unshift(names.splice(lead, 1)[0]);
  for (const m of names) { if (out.length >= n) break; if (out.includes(CLASH[m])) continue; out.push(m); }
  return out;
}
const faceFor = (s) => {
  if (s.child) return kidFace(s, NONE);
  const f = { ...FACES[faceOf(s)], soft: s.woman ? 1 : 0, ...NONE };
  if (s.fair !== undefined) {
    const fair = clamp01(s.fair), u = clamp01((0.5 - fair) * 2), b = clamp01((fair - 0.5) * 2), r = rngOf((s.faceSeed !== undefined ? s.faceSeed : lookNo(s)) + 29);
    for (const k in IDEAL) f[k] = lerp(f[k], IDEAL[k], b);
    f.fine = b; f.eye = 1 + 0.05 * b;   /* (8% was tried: at a talk's distance it stared) */
    marksOf(s).forEach((m, i) => MARKS_OF[m](f, i ? 0.35 + 0.65 * u : 0.85 + 0.15 * u, r));
  }
  if (s.woman) for (const k in WOMAN) f[k] *= WOMAN[k];
  return f;
};
/* Where a look stands on the scale when nobody has said (Session 3647): three rolls off the look itself, averaged, so
   that two in three of a town lie in the middle third and a few at each end. The same look is the same face always */
export const fairOf = (s) => { if (s.fair !== undefined || s.skull || s.hollow) return s.fair; const r = rngOf(lookNo(s) * 31 + ((s.tunic || 0) >> 4) + 7); return (r() + r() + r()) / 3; };
export const neckOf = (s) => (s.neck !== undefined ? s.neck : s.fair !== undefined ? faceFor(s).neck : 1);
/* the lips' outline, as how far a row of the face is moved up or down: the rows the lips are made of are laid level and
   then drawn to the lips' own shape, so the upper lip has its bow, both run out to nothing at the corners, the line
   between them dips at its middle and its corners sink */
const lipTop = (ax) => LIPU * FV.lip * Math.max(0.34, Math.pow(Math.max(0, 1 - Math.pow(ax / MW, 2.1)), 0.75)) * (1 - 0.2 * gs(ax, 0.0032) + 0.1 * gs(ax - 0.0062, 0.003));
const lipFoot = (ax) => LIPL * FV.lip * Math.max(0.3, Math.pow(Math.max(0, 1 - Math.pow(ax / (MW * 0.96), 2.6)), 0.7));
const lipLine = (ax) => -0.0008 * gs(ax, 0.0045) + 0.0005 * gs(ax - 0.011, 0.005) - 0.0001 * sm(0.015, 0.027, ax);
function lipY(ax, y) {
  const d = y - MOUTH, UP = 0.017, DN = 0.018; let o = d;
  if (d >= 0 && d < UP) { const t = lipTop(ax); o = d < LIPU ? (d * t) / LIPU : lerp(t, UP, (d - LIPU) / (UP - LIPU)); }
  else if (d < 0 && d > -DN) { const t = lipFoot(ax), a = -d; o = -(a < LIPL ? (a * t) / LIPL : lerp(t, DN, (a - LIPL) / (DN - LIPL))); }
  return MOUTH + o + lipLine(ax) * gs(d, 0.007);
}
/* how far a point of the face is from the old cut down one cheek (from under the eye's outer corner to beside the mouth) */
const scarAt = (x, y) => { const sx = FV.scar < 0 ? -1 : 1, ax0 = sx * 0.047, ay0 = 1.672, bx = sx * 0.033, by = 1.622, ux = bx - ax0, uy = by - ay0, t = clamp01(((x - ax0) * ux + (y - ay0) * uy) / (ux * ux + uy * uy)); return Math.hypot(x - ax0 - ux * t, y - ay0 - uy * t); };
/* the face, as relief on the skull: how far a point stands out of it (metres), by where it is across the face and up it */
function relief(x, y) {
  const ax = Math.abs(x), ex = ax - EYE.x, d0 = y - MOUTH; let d = 0;
  d -= 0.008 * gs(ex, 0.0125) * gs(y - EYE.y - 0.0005, y > EYE.y ? 0.011 : 0.0062);    /* the sockets: deep under the brow, and shallow where the cheek comes up to the lid */
  const sd = x < 0 ? -1 : 1, by = 1.7 - 0.0062 * FV.browLow - 0.0045 * FV.skew * sd;   /* a low brow lies lower; an uneven one, lower on one side */
  d += 0.0066 * FV.brow * gs(y - by, 0.0064 + 0.0016 * FV.browLow) * sm(0.004, 0.02, ax) * sm(0.072, 0.046, ax);   /* the brow's ridge */
  d -= 0.002 * gs(ax - 0.064, 0.012) * gs(y - 1.712, 0.016);                          /* the temples */
  d += 0.0034 * Math.min(FV.cheek, 1.25) * (1 - 0.55 * FV.skew * sd) * gs(ax - 0.053, 0.017) * gs(y - 1.66, y < 1.66 ? 0.03 : 0.017);   /* the cheekbones, which run down into the jaw's muscle: the side of the face is nearly flat from them to the jaw's corner (the slices) */                /* the cheekbones */
  d -= 0.0007 * FV.cheek * (1 - 0.6 * FV.soft) * gs(ax - 0.038, 0.011) * gs(y - 1.624, 0.013);   /* and the hollow under them */
  /* the nose: a ridge from between the brows that grows to the tip, the tip rounded under, and a wing either side */
  if (y < 1.698 && y > 1.633) {
    const t = clamp01((1.694 - y) / 0.045), h = FV.nose * (y >= 1.649 ? lerp(0.007, 0.0255, Math.pow(t, 1.15)) * sm(1.699, 1.69, y) : 0.0255 * (0.3 + 0.7 * sm(1.636, 1.647, y)));
    const s = lerp(0.0054, 0.0086, t) * FV.noseW;
    /* a nose broken once runs off to one side below the bridge and comes part of the way back at the tip */
    const nx = x - FV.bend * 0.0075 * sm(1.69, 1.668, y) * (1 - 0.45 * sm(1.66, 1.642, y)), anx = Math.abs(nx);
    d += h * Math.exp(-0.5 * Math.pow(anx / s, 2.3));
    d += 0.0042 * FV.hump * gs(anx, 0.0062) * gs(y - 1.675, 0.0068);                    /* a hump to the bridge */
    d += 0.0082 * gs(Math.abs(nx * 0.5 + x * 0.5) - 0.0128 * FV.noseW, 0.0046) * gs(y - 1.6436, 0.005);          /* a wing either side */
    d += 0.002 * FV.nose * gs(anx, 0.008) * gs(y - 1.646, 0.0062);                     /* and the tip is a ball */
  }
  d += 0.0016 * gs(x, 0.024) * gs(y - 1.617, 0.014);                                   /* the mouth stands a little forward on the teeth */
  const in1 = sm(MW + 0.003, MW - 0.007, ax);
  d += 0.0018 * FV.lip * gs(d0 - 0.0026, 0.0026) * in1 * (0.8 + 0.3 * gs(ax, 0.006));  /* upper lip: fullest just over the line, and at its middle */
  d += 0.0007 * gs(d0 - LIPU, 0.0016) * in1;                                          /* and the edge it has */
  d -= 0.0015 * gs(x, 0.0034) * sm(LIPU, LIPU + 0.004, d0) * sm(0.0235, 0.018, d0);    /* the groove under the nose */
  d += 0.0005 * gs(ax - 0.0056, 0.002) * sm(LIPU, LIPU + 0.004, d0) * sm(0.0235, 0.016, d0);
  d -= 0.0034 * gs(d0, 0.0014) * sm(MW - 0.0005, MW - 0.008, ax);                        /* the line between the lips: they roll in to it */
  d += 0.0025 * FV.lip * gs(d0 + 0.0048, 0.0036) * sm(MW - 0.002, 0.005, ax);          /* lower lip: fuller, and all of it in its middle */
  d -= 0.0022 * gs(y - 1.5975, 0.0042) * sm(0.026, 0.006, ax);                         /* the fold under it */
  d += 0.0027 * FV.chinOut * gs(x, 0.0155 * FV.chin) * gs(y - 1.5835, 0.0085);                       /* the chin */
  if (FV.scar) { const q = scarAt(x, y); d -= 0.0011 * Math.abs(FV.scar) * gs(q, 0.0022); }   /* an old cut is a shallow furrow */
  d -= 0.0007 * gs(ax - MW + 0.001, 0.003) * gs(d0, 0.0045) * sm(MW + 0.004, MW + 0.001, ax);                /* the corners of the mouth sink */
  { const t = clamp01((1.645 - y) / 0.03); d -= 0.0009 * (1 - FV.soft) * gs(ax - lerp(0.0185, 0.0315, t), 0.0032) * sm(1.648, 1.641, y) * sm(1.612, 1.62, y); }   /* the fold from the nose's wing to beside the mouth */
  if (FV.kid) d += kidRelief(FV.kid, x, y);
  return d * sm(0.088, 0.06, ax);
}
/* a point of the head's skin: at height y, at angle phi round from the front (to the figure's right is positive) */
function headAt(y, phi, plain) {
  y = Math.min(1.8, Math.max(CHIN, y));
  const k = SKULL(y), cs = Math.cos(phi), sn = Math.sin(phi), e = 2 / (FV.soft && y < 1.65 ? lerp(k[4], 1.85, 0.65 * sm(1.65, 1.61, y)) : k[4]);   /* a woman's jaw is rounder */
  /* the face is shaped from the plane of the ears forward and the back of the skull from it back, each by itself, so
     the cheek does not move when the nape does; under the jaw's corner a slice ends at the jaw's own edge */
  const zc = Math.min(0, k[3]);
  let x = k[1] * pw(sn, e) * (1 - k[5] * Math.pow(Math.max(0, cs), 1.3)), z = cs > 0 ? zc - (zc - k[2]) * pw(cs, e) : zc + (k[3] - zc) * Math.pow(-cs, e);
  if (y < 1.665) x *= 1 + (FV.jaw - 1) * sm(1.665, 1.6, y) + (FV.chin - 1) * 0.22 * sm(1.603, 1.57, y);
  /* behind the jaw and under the ear the head gives way to the neck, so the jaw's back edge stands off it */
  if (cs < 0 && y < 1.668 && y > 1.6) x *= 1 - (0.13 * sm(0, -0.4, cs) + 0.08 * sm(-0.3, -0.8, cs)) * sm(1.648, 1.618, y) * sm(1.6, 1.607, y);
  if (!plain && cs > 0) { const d = relief(x, y), nx = x * 0.45, nz = z - 0.03, nl = Math.hypot(nx, nz) || 1; x += (d * nx) / nl; z += (d * nz) / nl; }
  return [x, y, z];
}
/* the same, with the lips' rows drawn to the lips' shape */
function skinAt(y, phi) { const p = headAt(y, phi), ax = Math.abs(p[0]); if (Math.cos(phi) > 0 && Math.abs(y - MOUTH) < 0.018 && ax < MW + 0.007) p[1] = lerp(y, lipY(ax, y), sm(MW + 0.007, MW + 0.0005, ax)); return p; }
/* the angle at which the plain skull is x across, at height y (the front half) */
function phiAt(x, y) { let a = 0, b = Math.PI / 2; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (headAt(y, m, true)[0] < x) a = m; else b = m; } return (a + b) / 2; }
const HEADC = [0, 1.705, 0.004];
const outOf = (p) => { const x = p[0] - HEADC[0], y = p[1] - HEADC[1], z = p[2] - HEADC[2], l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
/* how far a corner of the head follows the jaw. `row` is 1 on the upper of the two rows the mouth's line is, -1 on the lower */
function jawW(x, y, z, row) {
  /* the upper lip and all above the mouth's line stay; under it the lower lip goes with the jaw at its middle and not
     at all at its corners, so it opens as a U and the corners keep their place; and below the corners the cheek goes
     with the jaw more the nearer the chin, so nothing creases */
  if (row ? row > 0 : y >= MOUTH) return 0;
  const ax = Math.abs(x), yy = row ? MOUTH : y, base = sm(MOUTH, 1.58, yy), u = Math.max(0, 1 - Math.pow(ax / (MW - 0.001), 3.2));   /* (3.2: an open mouth is round at the bottom, not a point; Session 3646) */
  return sm(0.03, -0.03, z) * (base + (1 - base) * u);
}
/* The lower face is made a tenth shorter than the slices lay it out (Session 3616: from the nose's foot to the chin's was
   70 mm against 62 from the brow to the nose's foot, the long jaw Michael called a Habsburg's). Everything of the head in
   front of the ears is drawn up toward the nose's foot as it is set down, so lips, chin, jaw's edge and beard go together */
/* The eyes at rest, in degrees on the ball from the way it looks (Session 3616; whoever moves the lids reads these): the
   upper lid's edge stands `up` over the middle, just on the top of the iris, the lower `lo` under it; the opening is
   `half` to either side; the iris ends at `iris`. A blink is the upper lid turned down by `up + lo` */
export const LID = { up: 23, lo: 27, half: 66, iris: 29.5 };
const LOW = { y: 1.638, k: 0.87, top: 1.654 };
/* (eased in from a little over the nose's foot: begun sharp at it, the turn was a level crease from the nose's wing to the ear) */
/* And the jaw is drawn down again, a man's by `deep` 1 and a woman's by under a third of that (Session 3676; Michael, 26 Dec
   2026: "the chins / jaws are too short. I think for women they're almost right, but the jaws look really shallow/small
   for the men"). The slices' lower edge climbs in one straight ramp from the chin to behind the ear, which is a jaw with
   no corner. `JAWED` draws it down by where it stands: the chin a little, under the lips alone, so the mouth and all over
   it keep their place; and the corner under the ear by twice that, so the edge runs nearly level to it and then turns up */
const JAWED = { chin: 0.0065, corner: 0.0125, at: 0.012 };
const edgeY = (z) => CHIN + Math.min(0.065, Math.max(0, z + 0.07)) * 0.5;
function jawed(y, z) {
  const top = lerp(1.606, 1.652, sm(-0.078, -0.03, z)), u = clamp01((top - y) / (top - edgeY(z))); if (!u) return 0;
  return FV.deep * lerp(JAWED.chin, JAWED.corner, sm(-0.055, JAWED.at, z)) * sm(0.05, 0.02, z) * Math.pow(u, 1.25);
}
const lowY = (y, z) => (y < LOW.top ? y + sm(LOW.top, LOW.y - 0.02, y) * (LOW.y - y) * (1 - lerp(1, LOW.k, sm(0.03, -0.02, z))) - jawed(y, z) : y);
/* for a check's measures */
export const HEAD = { at: (y, phi, plain) => headAt(y, phi, plain), phiAt: (x, y) => phiAt(x, y), EYE, MOUTH, MW, CHIN, GONION, HS, HP, HQ, LOW, lowY, LID };
/* how far a corner of the face follows a corner of the mouth, and the upper lip (Session 3646). It asks only where the
   corner is, so the two rows of the mouth's line, one skin beside the mouth, go together and nothing tears; the middle
   of the lips hardly follows a corner, so a corner drawn up bends the line into a smile; the cheek over it follows a
   little and is pushed up; the nose stays. The beard is laid by this too, and goes where the mouth goes */
function faceW(x, y, z, row) {
  const j = jawW(x, y, z, row); if (z > -0.02) return j > 0.004 ? { head: 1 - j, jaw: j } : { head: 1 };
  const ax = Math.abs(x), yy = row ? MOUTH : y, front = sm(-0.02, -0.058, z), dx = ax - MW, dy = yy - MOUTH;
  const c = 0.95 * front * (dx < 0 ? sm(0, MW, ax) /* (level at the middle: it was a bell about the corner, and the two sides met there in a point; Session 3676) */ : gs(dx, 0.02)) * (dy > 0 ? gs(dy, 0.026) * sm(1.676, 1.662, yy) : gs(dy, 0.02)) * (1 - sm(0.026, 0.014, ax) * sm(1.626, 1.636, yy));
  const up = (row ? row > 0 : y > MOUTH) ? front * gs(ax, 0.017) * (row ? 1 : sm(MOUTH, MOUTH + 0.002, y) * sm(1.648, 1.63, y)) * (1 - c) : 0;
  /* the middle of the lower lip is on a bone of its own that hangs from the jaw, so a smile lifts both lips together; and
     what follows a corner under the mouth's line follows the jaw as well, as far as it would with no corner there, or an
     open mouth is a triangle hung by its corners */
  const k = x >= 0 ? 'cornR' : 'cornL', j1 = j * (1 - c), lo = (row ? row < 0 : y < MOUTH) ? j1 * front * gs(ax, 0.017) * (row ? 1 : sm(1.59, 1.607, y)) : 0, jw = j1 - lo, cj = c * j, ch = c - cj;
  const w = { head: Math.max(0, 1 - c - up - j1) };
  if (jw > 0.004) w.jaw = jw; if (lo > 0.004) w.lipL = lo; if (ch > 0.004) w[k] = ch; if (cj > 0.004) w[k + 'j'] = cj; if (up > 0.004) w.lipU = up;
  return w;
}
const wHead = faceW;

/* where the hair ends on the skin: the height of the hairline at an angle round the head (degrees from the front). It
   stands back at the temples, comes down before the ear, clears the ear, and falls to the nape */
const HAIRLINE = curve([[0, 1.757], [14, 1.7565], [28, 1.7605], [40, 1.758], [52, 1.75], [62, 1.738], [68, 1.724], [73, 1.706], [77, 1.696], [82, 1.694], [87, 1.702], [92, 1.712], [106, 1.696], [116, 1.656], [136, 1.618], [180, 1.6]]);
const hairline = (phi) => HAIRLINE(Math.abs(((phi * 180 / Math.PI) % 360 + 540) % 360 - 180))[1];

function head(M, s, Q) {
  FV = faceFor(s);
  const skin = C(s.skin), red = [skin[0] * 1.1, skin[1] * 0.6, skin[2] * 0.56], lip = mixc(skin, mul(red, 0.84), s.woman ? 0.86 : s.child ? 0.5 : 0.66), hair = C(s.hair);
  const fine = Q.face >= 2;
  /* the columns, by how far across the face each is at the eyes' height (so one falls on each corner of an eye and each
     wing of the nose) and at the mouth's (one on its corner, and the lips between), and then by angle round the back */
  const XS = Q.face >= 3 ? [0, 0.004, 0.008, 0.0125, 0.017, 0.021, 0.0245, 0.0285, 0.032, 0.036, 0.0395, 0.043, 0.046, 0.05, 0.054, 0.058, 0.0615, 0.0645, 0.067]
    : fine ? [0, 0.0055, 0.0115, 0.017, 0.0245, 0.032, 0.0395, 0.046, 0.0525, 0.0585, 0.0635, 0.067] : Q.face ? [0, 0.007, 0.015, 0.024, 0.032, 0.041, 0.05, 0.059, 0.066] : [0, 0.013, 0.03, 0.048, 0.064];
  const toMouth = curve([[0, 0], [0.017, 0.0135], [0.0245, 0.0195], [0.032, MW], [0.0395, 0.031], [0.067, 0.0555]]), XM = XS.map((x) => (x > 0.066 ? 0.0555 : toMouth(x)[1]));
  const AS = Q.face >= 3 ? [88, 98, 109, 121, 134, 148, 164, 180] : fine ? [90, 104, 120, 138, 158, 180] : Q.face ? [92, 112, 134, 157, 180] : [100, 140, 180];
  const pe = XS.map((x) => phiAt(x, EYE.y)), pm = XM.map((x) => phiAt(x, MOUTH)), back = AS.map((a) => (a * Math.PI) / 180), nf = XS.length;
  const nu = (nf + back.length) * 2 - 2;
  /* the angle of column i at height y: by the eyes above the cheek, by the mouth below it */
  const phiOf = (i, y) => { const m = i < nf + back.length ? i : nu - i, sg = m === i ? 1 : -1; return sg * (m < nf ? lerp(pe[m], pm[m], sm(1.66, 1.634, y)) : back[m - nf]); };
  let YS = [CHIN, 1.5715, 1.577, 1.584, 1.591, 1.597, 1.6015, MOUTH - LIPL, 1.6102, 1.6133, MOUTH - 0.0003, MOUTH + 0.0003, 1.6176, MOUTH + LIPU, 1.626, 1.632, 1.638, 1.6425, 1.648, 1.654, 1.662, 1.67, 1.677, 1.684, 1.6905, 1.696, 1.7015, 1.708, 1.718, 1.731, 1.745, 1.759, 1.772, 1.783, 1.791, 1.797, 1.8];
  if (Q.face >= 3) { const o = []; YS.forEach((y, i) => { o.push(y); const n = YS[i + 1]; if (n && n - y > 0.0052 && y > 1.575 && y < 1.72) o.push((y + n) / 2); }); YS = o; }
  if (Q.face === 1) YS = YS.filter((y) => ![1.5715, 1.591, 1.6015, 1.6133, 1.626, 1.654, 1.67, 1.696, 1.708, 1.731, 1.759, 1.783].includes(y));
  if (Q.face === 0) YS = [CHIN, 1.577, 1.591, MOUTH - LIPL, MOUTH - 0.0003, MOUTH + 0.0003, 1.632, 1.6425, 1.662, 1.684, 1.7015, 1.731, 1.772, 1.797, 1.8];
  const jm = YS.indexOf(MOUTH - 0.0003);
  const tone = (x, y, z, under) => {
    const ax = Math.abs(x), d = y - MOUTH; let c = skin, k = 1;
    k *= 1 - 0.13 * gs(ax - EYE.x, 0.018) * gs(y - EYE.y - 0.005, 0.0095);                /* the sockets lie in the brow's shade */
    k *= 1 - 0.07 * gs(ax, 0.009) * gs(y - 1.6365, 0.003) * (z < -0.08 ? 1 : 0);         /* under the nose */
    k *= 1 - 0.13 * gs(y - 1.598, 0.0042) * sm(0.027, 0.008, ax) * (z < -0.06 ? 1 : 0);  /* under the lower lip */
    k *= 1 - 0.1 * sm(1.585, 1.57, y) * sm(0.02, 0.04, ax);                              /* along the jaw's edge */
    k *= 1 - 0.4 * under;                                                                 /* and under it */
    if (FV.pock) k *= 1 - 0.3 * FV.pock * Math.max(0, noise(x * 55, y * 55, z * 55) + 0.4 * noise(x * 131, y * 131, z * 131)) * sm(1.59, 1.6, y);   /* pocks, on the cheeks and brow */
    if (FV.weather) { c = mixc(c, [skin[0] * 1.02, skin[1] * 0.74, skin[2] * 0.66], FV.weather * (0.24 + 0.42 * gs(ax - 0.04, 0.022) * gs(y - 1.65, 0.02) + 0.5 * gs(ax, 0.011) * gs(y - 1.652, 0.012)) * sm(-0.02, -0.05, z)); k *= 1 - 0.09 * FV.weather * (1 + noise(x * 70, y * 70, z * 70)); }
    if (FV.scar && z < -0.04) c = mixc(c, [Math.min(1, skin[0] * 1.16 + 0.05), skin[1] * 1.02 + 0.03, skin[2] * 1.02 + 0.04], Math.min(1, 1.1 * Math.abs(FV.scar)) * gs(scarAt(x, y), 0.003));
    c = mixc(c === skin ? skin : c, [skin[0] * 1.1, skin[1] * 0.88, skin[2] * 0.84], (0.16 + 0.1 * FV.soft) * gs(ax - 0.044, 0.018) * gs(y - 1.648, 0.018) * sm(-0.028, -0.055, z));   /* (on the front of the cheek: by its place across the face alone it ran back to the ear as a band) */
    if (z < -0.06 && Q.face) {
      const lk = sm(MW + 0.0025, MW - 0.0015, ax) * (d >= 0 ? sm(LIPU + 0.002, LIPU - 0.0014, d) : sm(LIPL + 0.0022, LIPL - 0.0016, -d));
      /* the upper lip is turned down to the line and lies in its own shade; the lower faces the sky */
      const lc = Math.abs(d) < 0.001 ? mul(lip, lerp(0.85, 0.3, sm(MW - 0.004, MW - 0.012, ax))) : d > 0 ? mul(lip, 0.8) : mul(lip, 1.02 + 0.1 * gs(-d - 0.005, 0.003) * gs(ax, 0.011));
      c = mixc(c, FV.fine ? mixc(lc, [lc[0] * 1.12, lc[1] * 0.86, lc[2] * 0.88], FV.fine * (s.woman ? 0.6 : 0.3)) : lc, FV.fine ? Math.pow(lk, 1 - 0.5 * FV.fine) : lk);   /* (a fine face's lips have a clear edge) */
      k *= 1 - 0.05 * gs(ax - MW + 0.0005, 0.003) * gs(d, 0.003);                /* the corners */
    } else if (z < -0.06) { c = mixc(c, mul(lip, 0.7), 0.8 * sm(MW + 0.004, MW - 0.004, ax) * gs(d, 0.006)); }
    if (z < -0.09 && y < 1.638 && gs(ax - 0.0068, 0.0032) * gs(y - 1.637, 0.003) > 0.55) c = mul(skin, fine ? 0.4 : 0.7);   /* the nostrils */
    k *= 1 - 0.06 * gs(ax - 0.0125, 0.004) * sm(1.64, 1.652, y) * sm(1.694, 1.68, y) - 0.06 * gs(ax - 0.0185, 0.003) * gs(y - 1.641, 0.006);   /* the nose's sides, and the fold by its wing */
    if (Q.face === 0 && z < -0.04) { k *= 1 - 0.6 * gs(ax - EYE.x, 0.012) * gs(y - EYE.y, 0.007); c = mixc(c, mul(hair, 0.8), 0.75 * gs(y - 1.7015, 0.005) * sm(0.006, 0.02, ax) * sm(0.06, 0.04, ax)); }   /* far off, the eyes and brows are paint */
    if (FV.kid) return kidTone(FV.kid, mul(c, Math.min(1, lerp(1, k, 0.5))), skin, x, y, z);
    return mul(c, k);
  };
  const P = [], b0 = M.pos.length / 3;
  M.grid(nu, YS.length, (i, j) => {
    const y = YS[j], phi = phiOf(i, y), row = j === jm ? -1 : j === jm + 1 ? 1 : 0; let p = skinAt(y, phi);
    if (row) { const f = sm(MW + 0.007, MW + 0.0015, Math.abs(p[0])); if (f < 1) p = skinAt(MOUTH + (y - MOUTH) * f, phi); }   /* beyond the mouth its two rows are one line: no crease runs out across the cheek */
    P.push(p);
    return { p, c: tone(p[0], y, p[2], sm(0, -0.2, Math.cos(phi)) * sm(GONION + 0.004, GONION - 0.003, y)), w: wHead(p[0], y, p[2], row) };
  }, { wrap: true, capA: true, capB: true, inside: HEADC });
  /* beside the mouth its two rows are one skin */
  for (let i = 0; i < nu; i++) if (Math.abs(P[jm * nu + i][0]) > MW + 0.002 || P[jm * nu + i][2] > -0.05) M.weld.push(b0 + jm * nu + i, b0 + (jm + 1) * nu + i);
  /* the two rows of the mouth's line are a hair apart at rest. Behind them hangs a dark pocket, so that when the jaw
     drops there is the dark of a mouth between the lips and not the daylight behind the head */
  if (Q.face >= 1) {
    const cols = []; for (let m = nf - 1; m >= 1; m--) if (XM[m] < MW + 0.0005) cols.push(nu - m); for (let m = 0; m < nf; m++) if (XM[m] < MW + 0.0005) cols.push(m);
    const dark = [0.01, 0.003, 0.003];
    M.grid(cols.length, 4, (i, j) => {
      const up = P[(jm + 1) * nu + cols[i]], lo = P[jm * nu + cols[i]], e = i === 0 || i === cols.length - 1 ? 0 : 1;
      if (j === 0) return { p: [up[0], up[1], up[2] + 0.0004], c: mul(lip, e ? 0.16 : 0.7), w: wHead(up[0], MOUTH, up[2], 1) };
      if (j === 3) return { p: [lo[0], lo[1], lo[2] + 0.0004], c: mul(lip, e ? 0.16 : 0.7), w: wHead(lo[0], MOUTH, lo[2], -1) };
      const q = j === 1 ? up : lo, wj = wHead(q[0], MOUTH, q[2], j === 1 ? 1 : -1);
      return { p: [q[0] * 0.9, q[1], q[2] + 0.014 * e + 0.001], c: j === 2 ? mixc(dark, mul(red, 0.12), 0.5) : dark, w: wj };
    }, { inside: [0, MOUTH, 0.03] });
    /* the edge of the upper teeth, behind the upper lip: seen when the lower lip leaves it */
    const tc = cols.filter((c) => Math.abs(P[jm * nu + c][0]) < MW * 0.74);
    if (tc.length > 1) M.grid(tc.length, 2, (i, j) => { const q = P[(jm + 1) * nu + tc[i]], e = Math.abs(q[0]) / (MW * 0.74); return { p: [q[0] * 0.94, MOUTH + (j ? -0.0016 + 0.0012 * e * e : 0.0046), q[2] + 0.0032 + 0.002 * e], c: mul([0.6, 0.56, 0.47], j ? 1 : 0.6), w: { head: 1 } }; }, { inside: [0, MOUTH, 0.03] });
  }
  if (Q.face >= 1) {
    /* brows: a strip of the hair's colour on the ridge, thick by the nose and thin at the temple; a woman's finer and arched */
    const kid = FV.kid, bh = kid ? 0.0046 * kid.f.brow : (s.woman ? 0.0036 : 0.0056) * (1 - 0.18 * FV.fine), lift = (kid ? 0.0026 : s.woman ? 0.0022 : 0) + 0.0016 * FV.fine;
    for (const sx of [1, -1]) M.grid(fine ? 7 : 4, 3, (i, j) => {
      const u = i / (fine ? 6 : 3), x = lerp(0.0095, 0.055, u), yc = 1.6984 + lift + (0.0042 + lift) * Math.sin(u * 2.3) - (0.0026 + lift * 0.45) * u * u, hh = bh * (1 - 0.6 * u) * (u < 0.08 ? 0.7 : 1);
      const y = yc + (1 - j) * hh, p = headAt(y, phiAt(x, y) * sx), n = outOf(p), t = j === 1 ? 0.0019 : 0.0003;
      return { p: [p[0] + n[0] * t, p[1] + n[1] * t, p[2] + n[2] * t - 0.0006], c: mul(mixc(hair, skin, kid ? 0.55 : 0.12), kid ? 0.9 : 0.8), w: { head: 0.4 * u, [sx > 0 ? 'browR' : 'browL']: 1 - 0.4 * u } };   /* (the inner end moves whole and the temple's end less than half: a brow that sinks draws its inner ends down) */
    }, { inside: HEADC });
    /* the nostrils: two dark hollows under the tip, seen from the front and from below */
    if (fine) for (const sx of [1, -1]) M.grid(4, 3, (i, j) => {
      const x = (0.0034 + i * 0.0025) * FV.noseW, y = 1.6358 + j * 0.0027 + 0.0008 * i, p = headAt(y, phiAt(x, y) * sx), e = (i === 1 || i === 2) && j === 1 ? 0 : 1;
      return { p: [p[0], p[1] - 0.0004, p[2] - 0.0005], c: mul(skin, e ? 0.66 : 0.1), w: { head: 1 } };
    }, { inside: HEADC });
    const e0 = M.pos.length; eyes(M, s, Q, skin); if (FV.kid) FV.kid.eyes = [e0, M.pos.length];
    ears(M, s, Q, skin, s.hairStyle === 'long' && !s.helm && !s.hood);
  }
  if (s.beard) beard(M, s, Q, phiOf, nu, YS, jm, P);
  hairOn(M, s, Q);
  /* a bandage round the head, over the hair, lower behind than before (Session 3983) */
  if (s.fire && s.fire.brow && !s.helm && !s.hood) bound(M, KIT, Math.max(10, Q.seg + 6), 1.752, 1.712, (y, c, sn, out) => { const phi = Math.atan2(c, -sn), h = y - 0.012 * (1 - Math.cos(phi)) - 0.006 * Math.sin(phi), p = headAt(h, phi, true), l = Math.hypot(p[0], p[2] - HEADC[2]) || 0.05, o = 0.008 + 0.013 * sm(0.3, 1.1, Math.abs(phi)) + out; return [p[0] * (1 + o / l), h, HEADC[2] + (p[2] - HEADC[2]) * (1 + o / l)]; }, () => ({ head: 1 }));
}

function eyes(M, s, Q, skin) {
  /* the lids part along an almond: the upper lies over the top of the iris and the lower touches its foot */
  const R = EYE.r * FV.eye, RL = R + 0.0009, D = Math.PI / 180, AC = LID.half * D, BU = LID.up * D, BL = LID.lo * D, TOP = 84 * D;
  const kid = !!FV.kid, na = Q.face >= 3 ? 15 : Q.face >= 2 ? 11 : 7, iris = C(s.eyes && s.eyes !== 0x14100c ? s.eyes : 0x4a3320), white = [0.58, 0.57, 0.54];
  for (const [S, sx] of [['R', 1], ['L', -1]]) {
    const E = [EYE.x * sx, EYE.y, EYE.z], on = (a, b, r) => [E[0] + r * Math.sin(a), E[1] + r * Math.cos(a) * Math.sin(b), E[2] - r * Math.cos(a) * Math.cos(b)];
    /* the ball: rings about the way it looks, the pupil, the iris with a dark rim, the white */
    const RHO = [9, 10.5, 17, 24, LID.iris - 1.2, LID.iris + 1.3, 46, 68, 94], COL = [[0.004, 0.004, 0.004], mul(iris, 0.7), mul(iris, 1.7), mul(iris, 1.3), mul(iris, 0.3), white, white, mul(white, 0.86), mul(white, 0.72)], ns = Q.face >= 2 ? 12 : 8;
    M.grid(ns, RHO.length, (i, j) => { const r = RHO[j] * D, t = (i / ns) * Math.PI * 2; return { p: [E[0] + R * Math.sin(r) * Math.cos(t), E[1] + R * Math.sin(r) * Math.sin(t), E[2] - R * Math.cos(r)], c: mul(COL[j], j > 4 && Math.sin(t) > 0.3 ? 0.9 : 1), w: { ['eye' + S]: 1 } }; },
      { wrap: true, capA: true, inside: E });
    /* a point of light on it, up and to one side, which the plain shading cannot give */
    if (Q.face >= 2) M.grid(3, 3, (i, j) => { const a = (-14.5 + i * 5.5) * D, b = (5 + j * 5) * D; return { p: on(a, b, R + 0.0003), c: i === 1 && j === 1 ? [5, 5, 4.8] : [2.2, 2.2, 2.1], w: { lids: 1 } }; }, { inside: E });   /* it goes down with the lid, so a blink hides it, and it does not turn with the eye: it is the sky's, not the eye's */
    /* the lids: shells on the ball. tilt lifts the outer corner, and the upper lid stands highest a little to the nose's side */
    const tilt = 0.1 * sx, up = (a) => BU * Math.pow(Math.max(0, 1 - (a / AC) * (a / AC)), 0.62) * (1 - 0.03 * sx * (a / AC)) + tilt * a, lo = (a) => -BL * Math.pow(Math.max(0, 1 - (a / AC) * (a / AC)), 0.72) + tilt * a;
    const A = (i) => lerp(-1.5, 1.5, i / (na - 1)), lidC = mul(skin, 0.86), lash = s.woman ? [0.02, 0.014, 0.012] : mul(skin, 0.2 * (1 - 0.6 * FV.fine));
    const wl = (a, k) => { const w = Math.max(0, 1 - (a / AC) * (a / AC)) * k; return w > 0.01 ? { head: 1 - w, lids: w } : { head: 1 }; };
    M.grid(na, 6, (i, j) => {
      const a = A(i), e = up(a);
      if (j === 0) return { p: on(a, e - 0.03 - 0.022 * FV.fine, R + 0.0002), c: lash, w: wl(a, 1) };
      if (j === 1) return { p: on(a, e, RL + (s.woman ? 0.0007 : 0.0003)), c: lash, w: wl(a, 1) };
      const t = (j - 1) / 4, b = lerp(e, TOP, t);
      return { p: on(a, b, R + [0.0015, 0.0019, 0.0015, 0.0009][j - 2]), c: mul(skin, (kid ? [0.99, 0.96, 0.92, 0.96] : [0.86, 0.8, 0.7, 0.74])[j - 2]), w: wl(a, 1 - t) };   /* it stands off the ball in its middle, where a blink draws it flat */   /* the skin's colour in the socket's shade, darkest in its crease */
    }, { inside: E });
    M.grid(na, 5, (i, j) => {
      const a = A(i), e = lo(a);
      const wu = (k) => { const w = Math.max(0, 1 - (a / AC) * (a / AC)) * k; return w > 0.01 ? { head: 1 - w, under: w } : { head: 1 }; };   /* (it comes up for a smile and a narrowed eye: mood.js) */
      if (j === 0) return { p: on(a, e + 0.025, R + 0.0002), c: mul(skin, 0.62), w: wu(1) };
      const t = (j - 1) / 3, b = lerp(e, -58 * D, t);   /* it ends in the socket, not on the cheek */
      return { p: on(a, b, RL), c: j === 1 ? mixc(mul(skin, 1.12), [1, 0.96, 0.92], 0.3) : mul(skin, kid ? 0.97 : j === 2 ? 0.8 : 0.84), w: wu(1 - t) };   /* its edge is wet, and catches the light */
    }, { inside: E });
  }
}

function ears(M, s, Q, skin, hid) {
  const na = Q.face >= 2 ? 12 : 8, red = [skin[0] * 1.06, skin[1] * 0.84, skin[2] * 0.8];
  for (const sx of [1, -1]) {
    /* a dish that stands off the head at its back edge: rows from the middle of its back, out round the rim, and in to its hollow */
    const cen = [sx * (hid ? 0.0665 : 0.0705), 1.668, 0.021], T = [[0, -0.2, 0], [0.55, -0.6, 0], [0.92, -0.75, 0], [1.05, 0.2, 0], [0.98, 1.1, 1], [0.8, 0.75, 1], [0.6, 0.95, 1], [0.34, 0.2, 2], [0, 0.05, 2]];
    const out = hid ? 0 : sx > 0 ? FV.earR : FV.earL, turn = (hid ? 0.08 : 0.24) + 0.8 * out, big = 1 + 0.22 * out, cy = Math.cos(turn), sy = Math.sin(turn);   /* an ear set out stands off the head, and is a little the bigger */
    M.grid(na, T.length, (i, j) => {
      const a = (i / na) * Math.PI * 2, [r, h, k] = T[j], top = Math.sin(a) > 0 ? 1 : 0.8;
      /* the ear's own plane: u back, v up, n out from the head; then turned out about the upright */
      /* it leans back a little at its top, its rim curls over, and before and below (the lobe) it lies on the cheek */
      const u0 = (Math.cos(a) * 0.014 * r - 0.003 * Math.sin(a) * r) * big, v0 = Math.sin(a) * 0.026 * r * top * big, u = u0 + 0.17 * v0, v = v0 * 0.985;
      const n = h * 0.0042 * (hid ? 0.5 : 1) * lerp(0.3, 1, sm(-0.75, 0.1, Math.cos(a))) * (Math.sin(a) < -0.6 ? 0.55 : 1);
      const lx = n * cy + u * sy, lz = u * cy - n * sy;
      return { p: [cen[0] + sx * lx, cen[1] + v, cen[2] + lz], c: k === 2 ? mul(mixc(skin, red, 0.5), 0.8) : k === 1 ? mixc(skin, red, FV.kid ? 0.9 : 0.35) : mul(skin, 0.94), w: { head: 1 } };
    }, { wrap: true, inside: [cen[0] - sx * 0.004, cen[1], cen[2]] });
  }
}

function beard(M, s, Q, phiOf, nu, YS, jm, P) {
  /* a coat of hair on the face's own corners, and thinned to nothing at its edges: at the cheek, round the lips and under
     the jaw it grows out of the skin (the skin's colour, and no thickness), so close to it has no edge like a mask's */
  const col = C(s.beard === 1 || s.beard === true ? s.hair : s.beard), skin = C(s.skin), full = !!s.beardFull, T = full ? 0.0105 : 0.0034;
  /* Its upper edge lies BETWEEN two of the face's own rows, level from the sideburn to the mouth's corner, where it
     meets the moustache: the row under the line is beard and the row over it is skin, so the edge is one clean soft
     line. A line that crossed the rows came out as steps, and faded, as slanted streaks (Session 3625) */
  const ia = YS.reduce((b, y, k) => (y <= 1.627 ? k : b), 0), LINE = (YS[ia] + YS[ia + 1]) / 2, ib = YS.reduce((b, y, k) => (y <= 1.635 ? k : b), 0), LIP = (YS[ib] + YS[ib + 1]) / 2;
  const topAt = (ax) => lerp(LIP, LINE, sm(MW - 0.004, MW + 0.006, ax));
  const cover = (x, y, phi) => {
    const ax = Math.abs(x), deg = Math.abs(phi) * 180 / Math.PI, d = y - MOUTH, top = topAt(ax);
    let m = sm(top + 0.0012, top - 0.0012, y) * (y < GONION + 0.003 ? 1 : sm(96, 84, deg));
    m *= 1 - sm(MW + 0.005, MW - 0.001, ax) * sm(LIPU + 0.004, LIPU + 0.0005, d) * sm(-LIPL - 0.004, -LIPL - 0.0005, d);   /* the lips are bare */
    m *= 1 - 0.75 * gs(ax, 0.003) * sm(LIPU, LIPU + 0.004, d) * sm(0.02, 0.015, d);                                      /* and it parts under the nose */
    if (!full) m *= 0.75 + 0.25 * sm(1.64, 1.61, y);
    return m;
  };
  const rows = YS.map((y, j) => j).filter((j) => YS[j] < 1.66), cols = Array.from({ length: nu }, (_, i) => i);
  const M0 = rows.map((j) => cols.map((i) => cover(P[j * nu + i][0], YS[j], phiOf(i, YS[j]))));   /* (the face's own points, made once) */
  M.grid(nu, rows.length, (i, jj) => {
    const j = rows[jj], y = YS[j], p = P[j * nu + i], m = M0[jj][i], n = outOf(p);
    /* thin at its edge and deeper below it: its depth comes with the distance under the line, not at the line */
    const lump = 1 + 0.3 * noise(p[0] * 9, y * 9, p[2] * 9), deep = Math.pow(sm(topAt(Math.abs(p[0])), topAt(Math.abs(p[0])) - 0.032, y), 1.4), t = 0.0007 + T * m * deep * lump, drop = full ? 0.008 * m * sm(1.605, 1.568, y) * sm(0.062, 0.03, Math.abs(p[0])) : 0;
    const q = [p[0] + n[0] * t, p[1] + Math.min(0, n[1]) * t - drop, p[2] + n[2] * t - drop * 0.25];
    return { p: q, c: mixc(skin, mul(col, 0.8 + 0.3 * lump), sm(0.02, 0.42, m)), w: wHead(p[0], y, p[2], j === jm ? -1 : j === jm + 1 ? 1 : 0) };
  }, { wrap: true, capA: full, inside: HEADC, keep: (i, jj) => Math.max(M0[jj][i], M0[jj][(i + 1) % nu], M0[jj + 1][i], M0[jj + 1][(i + 1) % nu]) > 0.02 });
  /* the sideburn: the hair come down before the ear in a strip a finger and a half wide, from under the hair's own
     edge to the beard, which it meets over the jaw's corner. A strip of its own, with its own columns: the face's
     are too far apart there to give it an edge, and it stood as a square block joined to nothing */
  const D = Math.PI / 180, A0 = 77.5, A1 = 94, Y0 = LINE - 0.003, Y1 = 1.71, nr = 12, nc = 5;
  for (const sx of [1, -1]) M.grid(nc, nr, (i, j) => {
    const v = j / (nr - 1), y = lerp(Y0, Y1, v), tuft = 0.7 * noise(y * 260, sx * 3.1, i * 1.7), u = i / (nc - 1);
    /* its fore edge swings forward as it comes down and lies over the end of the beard's own upper edge, so the two are
       one growth and not a strap over a beard (Session 3676); and it is not ruled: small tufts */
    const a = lerp(A0 - 15 * Math.pow(1 - v, 1.7) + (i === 0 ? tuft : 0), A1, u), p = skinAt(y, sx * a * D), n = outOf(p), edge = i === 0;
    const lump = 1 + 0.3 * noise(p[0] * 9, y * 9, p[2] * 9), t = edge ? 0.0004 : 0.0022 + (full ? 0.0016 : 0.0004) * sm(1.66, Y0, y);
    return { p: [p[0] + n[0] * t, p[1], p[2] + n[2] * t], c: mul(col, (0.8 + 0.3 * lump) * (edge ? 0.92 : 1)), w: wHead(p[0], y, p[2], 0) };
  }, { inside: HEADC });
  /* and the beard's upper edge on the cheek: from the mouth's corner it rises to the sideburn in one curve. The
     face's rows are level and cannot draw it, so it too is a strip of its own, laid from the level line up to the
     curve, with a last narrow row that goes to skin: a soft edge with no steps in it */
  const B0 = 24, B1 = A0 + 0.6, nb = 15, rise = (a) => 0.021 * Math.pow(sm(B0, B1, a), 1.5), VS = [-0.006, 0.3, 0.7, 1];
  for (const sx of [1, -1]) M.grid(nb, VS.length, (i, j) => {
    const a = lerp(B0, B1, i / (nb - 1)), last = j === VS.length - 1, y = LINE + (VS[j] < 0 ? VS[j] : VS[j] * (rise(a) + (last ? 0.0012 * noise(a * 0.9, sx * 5.3, 2.1) : 0))), p = skinAt(y, sx * a * D), n = outOf(p);
    const lump = 1 + 0.3 * noise(p[0] * 9, y * 9, p[2] * 9), t = last ? 0.0003 : j === 0 ? 0.0005 : 0.0012 + T * 0.1 * (1 - VS[j]);
    return { p: [p[0] + n[0] * t, p[1], p[2] + n[2] * t], c: mul(col, (0.8 + 0.3 * lump) * (last ? 0.94 : 1)), w: wHead(p[0], y, p[2], 0) };
  }, { inside: HEADC });
}

function hairOn(M, s, Q) {
  const style = s.hairStyle, hair = C(s.hair), skin = C(s.skin), D = Math.PI / 180;
  if (style === 'bald' || s.hood || s.helm === 'hood') return;
  const no = lookNo(s), cut = style === 'short' ? (s.cut !== undefined ? s.cut : s.child ? 2 : ((no / 3) | 0) % 3) : -1;   /* short hair is one of three cuts: cropped, swept from a parting, shaggy */
  const tight = style === 'tail' || style === 'bun', helm = !!s.helm, way = no % 2 ? 1 : -1;
  const soft = FV.kid ? 0.72 : 1, T = soft * (style === 'long' ? (s.woman ? 0.021 : 0.015) : tight ? (s.woman ? 0.0095 : 0.0055) : [0.0055, 0.012, 0.015][cut]) /* (a child's lies closer) */, TOP = helm ? 0 : style === 'long' ? 0.005 : tight ? 0.002 : [0.0035, 0.01, 0.011][cut];
  const part = cut === 1 ? -0.6 * way : style === 'long' || cut === 2 ? 0 : null, away = (phi) => { const d = phi - part; return Math.atan2(Math.sin(d), Math.cos(d)); };
  const nu = Q.face >= 3 ? 52 : Q.face >= 2 ? 40 : Q.face === 1 ? 22 : 10, nv = Q.face >= 3 ? 17 : Q.face >= 2 ? 13 : Q.face === 1 ? 9 : 6;
  const shade = (l, root) => mul(hair, (0.78 + 0.36 * l) * (0.8 + 0.2 * root));
  /* the hairline as this head has it: no two alike, and none of them scalloped */
  const hl = (phi) => { const deg = Math.abs(((phi / D) % 360 + 540) % 360 - 180); return hairline(phi) + (Q.face >= 2 ? 0.0024 * Math.sin(phi * 3 + no) + 0.0014 * Math.sin(phi * 5 + 1 + no * 0.7) : 0) * sm(60, 30, deg) - (tight ? 0.003 * gs(deg, 14) : 0) - (FV.kid ? 0.009 * sm(66, 40, deg) : 0); };
  /* how thick the hair lies at a place: nothing at the hairline, where it grows out of the skin, and most on the crown */
  const thick = (phi, y) => {
    const rise = sm(0, 0.024, y - hl(phi)); let t = T * rise + TOP * sm(1.725, 1.79, y);
    if (helm && y > 1.7) return 0.002 * rise;
    t *= 1 + (tight || cut === 0 ? 0.05 : 0.2) * Math.sin(phi * 4 + no) * Math.sin(y * 70 + phi * 2);
    if (part !== null) t *= 1 - 0.55 * gs(away(phi), 0.1) * sm(1.725, 1.77, y);
    return t;
  };
  /* the shell over the skull. Its first row lies on the skin under the hairline, half the skin's colour: the hair
     thins out to the skin there, as hair does, and has no edge like a cap's */
  M.grid(nu, nv, (i, j) => {
    const phi = (i / nu) * Math.PI * 2, h = hl(phi), u = Math.max(0, (j - 1) / (nv - 2));
    const y = j === 0 ? h - 0.006 : h + (1.8 - h) * Math.sin(u * Math.PI * 0.5), p = headAt(y, phi, true), n = outOf(p);
    const t = j === 0 ? 0.0006 : 0.0016 + thick(phi, y), flow = phi * (tight ? 14 : 9) + y * (tight ? 20 : 55) + 1.1 * Math.sin(y * 120 + phi * 3), lock = Q.face >= 2 ? 0.5 + 0.5 * Math.sin(flow) : 0.5;
    const pk = part !== null && !helm ? gs(away(phi), 0.1) * sm(1.725, 1.77, y) : 0;
    const c = j === 0 ? mixc(skin, hair, 0.5) : mul(shade(lock, sm(0, 0.02, y - h)), (1 - 0.3 * pk) * (j === 1 ? 0.88 : 1));
    return { p: [p[0] + n[0] * t, p[1] + n[1] * t, p[2] + n[2] * t], c, w: { head: 1 } };
  }, { wrap: true, capB: true, inside: HEADC });
  /* locks: what gives the hair a way it lies. Each is a flat ribbon that starts in the hair, a little over the
     hairline, and runs over the head the way the hair is combed, lying on it: `ang` is that way, 0 straight down and a
     quarter turn sideways. Its tip may pass the hairline, and stands off the skin there */
  const frac = (x) => x - Math.floor(x), rnd = (i, k) => frac(Math.sin(i * 12.9898 + k * 78.233 + no) * 43758.5453);
  let ln = 0;
  const LOCK = (deg0, dy0, ang, len, wid, lift, curl = 0) => {
    const i = ln++, st = 4, P = [];
    len *= 0.75 + 0.5 * rnd(i, 1); wid *= 0.85 + 0.3 * rnd(i, 4); ang += 0.3 * (rnd(i, 2) - 0.5);
    let phi = deg0 * D, y = Math.min(1.79, hl(phi) + dy0);
    for (let k = 0; k < st; k++) {
      const u = k / (st - 1), p = headAt(y, phi, true), n = outOf(p), q = headAt(y - 0.004, phi, true), r = Math.hypot(p[0], p[2] - HEADC[2]) || 0.05;
      const off = 0.0016 + thick(phi, y) + (k ? 0.0012 : -0.0025) + lift * Math.sin(u * Math.PI) + 0.0022 * sm(0.004, -0.008, y - hl(phi));   /* its root is under the hair, and its tip comes back to the head */
      P.push({ c: [p[0] + n[0] * off, p[1] + n[1] * off, p[2] + n[2] * off], n });
      const step = len / (st - 1), fall = 0.004 / (Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) || 0.004);
      y = Math.max(1.6, y - step * Math.cos(ang) * fall); phi += (step * Math.sin(ang)) / r; ang += curl / (st - 1);
    }
    const mild = !!FV.kid && !tight, W = mild ? [0.6, 1, 0.86, 0.26] : [0.4, 1, 0.74, 0.1], l = 0.3 + 0.7 * rnd(i, 3), mid = P[1].c.map((x, a) => (x + P[2].c[a]) / 2 - P[1].n[a] * 0.004);
    M.grid(mild ? 3 : 4, st, (ii, k) => {
      const a = P[Math.max(0, k - 1)].c, b = P[Math.min(st - 1, k + 1)].c, n = P[k].n, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      let sd = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]]; const sl = Math.hypot(...sd) || 1; sd = sd.map((x) => x / sl);
      const w = wid * W[k] * 0.5, th = Math.min(0.0022, wid * 0.09) * (k === st - 1 || !k ? 0.3 : 1), e = (mild ? [[w, -0.0036], [0, th], [-w, -0.0036]] : [[w, 0], [0, th], [-w, 0], [0, -th * 0.4]])[ii];   /* (a child's lies close, its edges in the hair or on the brow) */
      return { p: [P[k].c[0] + sd[0] * e[0] + n[0] * e[1], P[k].c[1] + sd[1] * e[0] + n[1] * e[1], P[k].c[2] + sd[2] * e[0] + n[2] * e[1]], c: shade(l * (ii === 1 ? 0.95 : 0.87) * (k ? 1 : 0.9), 1), w: { head: 1 } };
    }, { wrap: !mild, inside: mid });
  };
  const ring = (a0, a1, n, f) => { for (let i = 0; i < n; i++) f(lerp(a0, a1, n > 1 ? i / (n - 1) : 0.5), i); };
  if (Q.face >= 1 && !helm) {
    const few = Q.face === 1 ? 0.6 : 1, N = (n) => Math.max(2, Math.round(n * few));
    /* a child's falls forward on the brow in a fringe; a girl's, drawn back, has come loose at the temples (Session 3707) */
    if (FV.kid && !tight) { ring(-48, 48, N(12), (a, i) => LOCK(a, 0.02 + 0.006 * (i % 2), 0.005 * a, 0.05, 0.034, 0.001)); for (const sg of [1, -1]) ring(62 * sg, 98 * sg, N(3), (a) => LOCK(a, 0.026, sg * 0.05, 0.052, 0.036, 0.0016)); ring(116, 244, N(7), (a) => LOCK(a, 0.018, 0, 0.044, 0.036, 0.0016)); }
    if (tight && s.fire && s.fire.loose) for (const sg of [1, -1]) { ring(30 * sg, 88 * sg, N(5), (a, i) => LOCK(a, 0.014 + 0.006 * (i % 2), sg * (0.5 - 0.18 * i), 0.085, 0.016, 0.006, -sg * 0.5)); ring(110 * sg, 160 * sg, N(3), (a) => LOCK(a, 0.014, sg * 0.15, 0.07, 0.016, 0.004)); }
    if (tight && FV.kid) for (const sg of [1, -1]) ring(16 * sg, 62 * sg, N(5), (a, i) => LOCK(a, 0.012, sg * (0.95 - 0.14 * i), 0.04, 0.02, 0.0025, -sg * 0.3));
    if (cut === 1) {
      /* combed across the brow from a parting on one side: a few broad locks, no two alike, lying over one another */
      [[-44, 0.012, 1.25, 0.05, 0.03], [-30, 0.02, 1.1, 0.07, 0.038], [-12, 0.011, 1.3, 0.055, 0.03], [4, 0.024, 1.05, 0.066, 0.04], [22, 0.013, 1.2, 0.05, 0.032], [-22, 0.04, 1.3, 0.075, 0.04], [10, 0.045, 1.25, 0.07, 0.038]]
        .slice(0, Q.face === 1 ? 4 : 7).forEach(([a, dy, an, len, wid]) => LOCK(a * way, dy, way * an, len, wid, 0.0035, way * 0.3));
      ring(124, 236, N(6), (a) => LOCK(a, 0.012, 0.25 * (a > 180 ? -1 : 1), 0.03, 0.024, 0.002));
    }
    if (cut === 2 && !FV.kid) {
      /* grown out: it falls forward either side of the middle, over the ears and down the nape */
      for (const sg of [1, -1]) { ring(7 * sg, 52 * sg, N(4), (a, i) => LOCK(a, 0.018 + 0.006 * (i % 2), sg * (0.42 + 0.14 * i), 0.05 + 0.012 * ((i + (sg > 0 ? 1 : 0)) % 2), 0.032, 0.0035, sg * 0.3)); ring(66 * sg, 100 * sg, N(3), (a) => LOCK(a, 0.024, sg * 0.1, 0.05, 0.03, 0.0025)); }
      ring(112, 248, N(7), (a) => LOCK(a, 0.016, 0.2 * (a > 180 ? -1 : 1), 0.05, 0.03, 0.0025));
      ring(-30, 30, N(3), (a) => LOCK(a, 0.042, a > 0 ? 0.8 : -0.8, 0.055, 0.036, 0.004));
    }
    if (tight) { ring(134, 226, N(5), (a) => LOCK(a, 0.006, 0, 0.018, 0.014, 0.002)); }
  }
  const back = (y) => wmix({ head: 1 }, { chest: 1 }, 0.8 * sm(1.62, 1.47, y));
  if (style === 'long') {
    /* what hangs: from before the ears round the back, down onto the shoulders, its ends uneven. It has an outside and
       an inside, so it is hair from the front as well; at its top it lies in the shell, and has no ledge */
    const no2 = Q.face >= 2 ? 17 : 8, ni = Q.face >= 2 ? 8 : 4, ys = [1.74, 1.705, 1.665, 1.62, 1.58, 1.54, 1.5, 1.465, 1.445], last = ys.length - 1;
    M.grid(no2 + ni, ys.length, (i, j) => {
      const outer = i < no2, u = outer ? i / (no2 - 1) : 1 - (i - no2 + 0.5) / ni, phi = lerp(84, 276, u) * D, y = ys[j] - (j === last ? 0.012 * Math.sin(u * 46) : 0), e = Math.sin(u * Math.PI);
      const p = headAt(Math.max(y, 1.652), phi, true), fl = 1 + 0.42 * sm(1.6, 1.46, y) * (0.4 + 0.6 * e), lock = 0.5 + 0.5 * Math.sin(u * 40 + y * 30), hang = sm(1.74, 1.69, y);
      let t = 0.002 + (0.005 + (s.woman ? 0.024 : 0.017) * Math.pow(e, 0.5)) * (0.8 + 0.4 * lock) * hang * (j === last ? 0.45 : 1);
      if (!outer) t = Math.max(0.0008, t - 0.013 * hang * (j === last ? 0.3 : 1));
      const l = Math.hypot(p[0], p[2] - 0.01) || 1;
      return { p: [p[0] * fl + (p[0] / l) * t, y, 0.01 + (p[2] - 0.01) * (p[2] > 0.01 ? fl : 1) + ((p[2] - 0.01) / l) * t + 0.016 * sm(1.62, 1.46, y)], c: outer ? shade(lock, 1) : mul(hair, 0.5), w: back(y) };
    }, { wrap: true, inside: [0, 1.56, 0.2] });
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

/* a point of the plain skull as it stands on the shoulders: at height y (as the head is made, 1.5635 to 1.8), at an
   angle round from the front, `t` off the bone, the head made `hk` times its size. What is worn on the head is fitted
   to this (actors/figure-wear.js), so it follows the skull whatever shape that is given. The head's measures are
   `HEAD`'s, and there is one pair of them */
export function skullAt(y, phi, t = 0, hk = 1) {
  const yy = Math.min(1.8, Math.max(1.5635, y)), p = HEAD.at(yy, phi, true), n = outOf(p); if (FV.kid) t += 0.005 * sm(1.72, 1.76, y); let q = [p[0] + n[0] * t, p[1] + n[1] * t + (y - yy), p[2] + n[2] * t]; if (FV.kid) q = bend(FV.kid, q);
  return q.map((x, a) => HEAD.HQ[a] + (x - HEAD.HP[a]) * HEAD.HS * hk);
}
/* how far forward the nose stands at height y, on the face last made (which is the one being dressed) */
const noseAt = (y, t = 0, hk = 1) => { const z = HEAD.at(y, 0)[2] - t; return [0, HEAD.HQ[1] + (y - HEAD.HP[1]) * HEAD.HS * hk, HEAD.HQ[2] + (z - HEAD.HP[2]) * HEAD.HS * hk]; };
/* the bones of a child's face, set where its features have gone (Session 3707): the eyes, the lids' hinges, the brows, the
   lips, the corners of the mouth and the jaw. `defs` holds them as a grown head has them; actors/figure-wear.js makes the
   jaw's, the eyes' and the lids' `hk` times as far out afterwards, so the rest are done here */
function kidBones(kid, defs, hk) {
  for (const d of defs) {
    if (!/^(jaw|lids|eye|brow|corn|lip|under)/.test(d[0])) continue;
    const p = [0, 1, 2].map((a) => HP[a] + (d[2 + a] - HQ[a]) / HS), hinge = d[0] === 'lids' || d[0] === 'under', eye = d[0] === 'eyeL' ? -1 : hinge || d[0] === 'eyeR' ? 1 : 0;
    const q = eye ? bend(kid, hinge ? [EYE.x, p[1], p[2]] : p, eye) : bend(kid, p); if (hinge) q[0] = 0;
    const k = /^(jaw|lids|eye)/.test(d[0]) ? 1 : hk; for (let a = 0; a < 3; a++) d[2 + a] = HQ[a] + (q[a] - HP[a]) * HS * k;
  }
}
const KIT = { sm, lerp, gs, C, mul, mixc, noise, worn, wmix, sect, curve, wTorso, wArm, wLeg, wSkirt, skullAt, noseAt, HP: HQ /* what is worn grows a head about where it now stands */ };

// ---- the whole figure
export function shape(spec, Q) {
  const s = linenOf(bathing({ skin: 0xc9966f, hair: 0x3a2618, tunic: 0x41586b, trousers: 0x2c2a27, boots: 0x3d2a1a, leather: 0x5c4024, trim: 0xa88a4a, bulk: 1, shoulders: 1, skirt: 'tunic', hairStyle: 'short', eyes: 0x14100c, ...spec })), lin = s.linen;
  if (s.woman) { s.shoulders *= 0.9; s.bulk *= 0.94; }   /* a woman's build: narrower through the shoulder, lighter in the limb; the waist, hip and breast are the trunk's (below) */
  const k = s.bulk, sh = s.shoulders, span = s.span || 1 /* the shoulder joints set wider than `shoulders` alone puts them (the Outlaw Chief) */, kl = k * (s.limb || (s.child ? 0.94 : 1)), ax = 0.2 * sh * span, defs = figureBones(sh * span), M = new Mesh(defs), sub = Q.sub, seg = Q.seg, wo = s.woman ? 1 : 0;
  const coat = C(s.surcoat || s.armour || s.tunic), sleeve = C(s.bathe ? s.skin : s.sleeve || s.tunic), trous = C(s.bathe ? s.cloth : s.trousers), boots = C(s.greaves || s.boots), leather = C(s.leather), trim = C(s.trim), skin = C(s.skin);
  /* `bathe` (Session 4089): one who is in a bath. 'bare', a man in linen breeches and nothing over them: one down to their linen (`linen`, figure-bare.js; Session 4095) with these over it; 'shift', in a shift of linen with no sleeves, on the same bare legs and feet. A cord for a belt, and no collar */
  const bathe = s.bathe || null;
  const metal = !!s.metal, far = Q.seg <= 6, dressC0 = typeof s.dress === 'number' ? C(s.dress) : coat;

  /* the trunk, in its coat: the hips, a waist, the chest, and the slope of the shoulders up to the neck */
  const TK = curve([[0.86, 0.118, 0.088, 0.1, 0.004, 2.3], [0.92, 0.148, 0.1, 0.112, 0.006, 2.4], [0.97, 0.156, 0.104, 0.112, 0.006, 2.4], [1.03, 0.146, 0.099, 0.1, 0.004, 2.4], [1.09, 0.134, 0.093, 0.088, 0.002, 2.3],
    [1.18, 0.148, 0.107, 0.097, 0.002, 2.4], [1.28, 0.172, 0.127, 0.115, 0.004, 2.5], [1.37, 0.19, 0.134, 0.124, 0.008, 2.5], [1.43, 0.195, 0.124, 0.122, 0.01, 2.4], [1.46, 0.193, 0.104, 0.11, 0.012, 2.3],
    [1.481, 0.17, 0.084, 0.097, 0.014, 2.2], [1.5, 0.148, 0.072, 0.088, 0.014, 2.1], [1.516, 0.124, 0.064, 0.081, 0.013, 2], [1.53, 0.098, 0.06, 0.075, 0.013, 2], [1.542, 0.07, 0.057, 0.068, 0.013, 2]]);   /* (Session 3647: the shoulders' slope climbs higher and wider into the neck, so the neck is not a pipe out of a collar) */
  const trunk = (y, c, sn) => {
    const t = TK(y), kk = y < 1.46 ? k : lerp(k, 1, sm(1.46, 1.5, y)), ws = (y > 1.25 ? lerp(1, sh, sm(1.25, 1.4, y)) : 1) * (1 - wo * (0.12 * gs(y - 1.12, 0.07) - 0.05 * gs(y - 0.95, 0.06)));
    const q = sect(c, sn, t[1] * kk * ws, t[2] * kk * (1 - wo * 0.1 * gs(y - 1.12, 0.08)), t[3] * kk, t[5]);
    if (s.child) { const c2 = kidTrunk(y); q[0] *= c2[0]; q[1] = q[1] * lerp(1, c2[0], 0.5) + (sn < 0 ? sn * c2[1] : 0); }
    return [q[0], y, t[4] + q[1] - (sn < 0 ? wo * 0.021 * gs(y - 1.318, 0.04) * gs(Math.abs(q[0]) - 0.07, 0.042) * -sn : 0)];
  };
  const W = wearing(M, s, Q, KIT, { trunk, k, sh, ax, defs, wo }), BL = lin || bathe ? bareBody(M, s, Q, KIT, { trunk, TK, wo, k, kl, ax, skin }) : null /* the bare legs and feet */, B = lin ? BL : null /* and all the rest of it */;
  M.tag = 'body';
  if (Q.bust) M.parts = [[0, TK.span(sub).length, seg + 2]];
  if (B) B.trunk(); else M.loft(TK.span(sub), seg + 2, (y, c, sn, j, i) => {
    let p = trunk(y, c, sn); if (s.skirt && y < 1.04) { const sq = 1 - 0.05 * sm(1.04, 0.99, y); p[0] *= sq; p[2] *= sq; }   /* under a skirt the hips stand clear of its folds (they showed through, dark, at the hip) */
    let col = y < (s.skirt === 'tunic' ? 0.8 : s.skirt ? 0.9 : 1.0) ? trous : s.skirt === 'long' ? dressC0 : coat;
    col = worn(col, p, metal ? 0.03 : 0.08);
    if (y >= 1.0) { col = mul(col, 1 - 0.1 * gs(y - 1.1, 0.05) - (i === 0 && y > 1.09 && y < 1.44 ? 0.22 : 0) - 0.16 * sm(0.15, 0.175, Math.abs(p[0])) * sm(1.4, 1.45, y)); if (metal) col = mul(col, 0.9 + 0.2 * (Math.round(y * 60) % 2)); }
    ({ p, c: col } = W.trunk(p, col, y, i, seg + 2));
    return { p, c: col, w: wTorso(y) };
  }, { capA: true });

  M.tag = null;
  /* the neck, and its skin */
  /* [y, half its breadth, half its depth, where its middle stands]: narrower than the jaw under the jaw, so the jaw has
     an edge from the front; it leans forward as it climbs, and its top is inside the head */
  const nk = s.woman ? 0.9 : s.child ? 0.8 : 1, nd = s.child ? 0.86 : 1, nw = neckOf(s) * nk, NK = curve([[1.488, 0.075 * nw, 0.066 * nd, 0.032], [1.52, 0.064 * nw, 0.062 * nd, 0.027], [1.555, 0.051 * nw, 0.056 * nd, 0.021], [1.59, 0.0465 * nw, 0.053 * nd, 0.014], [1.615, 0.046 * nw, 0.052 * nd, 0.009], [1.642, 0.047 * nw, 0.052 * nd, 0.004]]);   /* (Session 3647: slimmer, his note on the statue's neck holding for the people's; `neck` is a look's own, a bull neck or a thin one) */   /* it leans forward ten degrees, and is as wide under the ear as the jaw is */
  const trapOf = (y, sn) => 0.04 * Math.pow(sm(1.615, 1.5, y), 1.5) * sm(-0.35, 0.45, sn);
  const n0 = M.pos.length / 3;
  M.loft(NK.span(Math.min(sub, 1)), Math.max(8, seg - 2), (y, c, sn) => {
    const t = NK(y), th = Math.atan2(Math.abs(c), -sn);
    /* the throat (a man's), the band from behind each ear to the pit between the collar bones, that pit, and the slope of the shoulders' muscle from the neck's sides and back */
    const apple = (Q.extras >= 1 && !s.woman ? 0.0042 * gs(y - 1.556, 0.011) * gs(th, 0.3) : 0) - 0.004 * gs(th, 0.3) * sm(1.525, 1.495, y);
    const sterno = Q.face >= 1 ? (s.woman ? 0.0026 : 0.0042) * gs(th - lerp(0.26, 1.85, sm(1.5, 1.635, y)), 0.2) * sm(1.49, 1.51, y) * sm(1.645, 1.62, y) : 0;
    const trap = trapOf(y, sn);
    /* the jaw's shade lies on it: darkest close under the jaw, before and at the sides */
    const shade = 0.3 * sm(1.56, 1.6, y) * sm(-0.1, -0.75, sn);
    return { p: [c * (t[1] + sterno + trap), y, t[3] + sn * (t[2] + apple + sterno * 0.6)], c: mul(skin, (lin ? 1 - 0.14 * sm(1.52, 1.56, y) : 0.86 + 0.14 * sm(1.53, 1.5, y)) * (1 - shade)), w: wTorso(y) };
  });
  if (B) B.neck(n0, NK, trapOf);
  /* the shirt's collar, standing a finger off the neck */
  if (Q.extras >= 0 && !lin && !bathe) M.loft([1.497, 1.534, 1.537, 1.506], Math.max(8, seg - 2), (y, c, sn, j) => { const t = NK(y), o = j < 2 ? 0.008 : 0.003, dip = sn < 0 ? 0.014 * sn * sn : 0; const tp = trapOf(y, sn); return { p: [c * (t[1] + o + tp), y - (j === 1 || j === 2 ? dip - (sn > 0 ? 0.02 * sn * sn : 0) /* and it stands higher on the nape (Session 3647) */ : 0), t[3] + sn * (t[2] + (sn > 0 ? (j < 2 ? o * 0.4 : -0.002) : o))], c: mul(sleeve, j > 1 ? 0.55 : 1.05), w: wTorso(y) }; });
  /* a worn coat's neck: a rolled edge of its own hide, standing off the shirt's collar */
  if (Q.extras >= 1 && s.armour !== undefined && !metal && !s.mantle /* (a cape's own band is there, and this came through it) */ && !Q.bust && (s.cowl === undefined || s.cowl === null)) {
    M.grid(seg + 4, 5, (i, j) => {
      const a = (i / (seg + 4)) * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), sn = Math.sin(a), b = (j / 4) * Math.PI * 2, front = Math.max(0, -sn), tr = 0.0085;
      const p0 = trunk(1.504 - 0.03 * front * front * front, c, sn), l = Math.hypot(p0[0], p0[2] - 0.012) || 1, o = tr * Math.cos(b) + 0.004;
      const p = [p0[0] * (1 + o / l), p0[1] + 0.003 + tr * 0.8 * Math.sin(b), 0.012 + (p0[2] - 0.012) * (1 + o / l)];
      return { p, c: mul(worn(coat, p, 0.08), 0.62 + 0.26 * Math.sin(b)), w: { chest: 0.85, neck: 0.15 } };
    }, { wrap: true, keep: () => true, inside: [0, 1.494, 0.012] });
  }
  /* a cloak's cowl: a roll of its cloth round the neck, lying lower on the breast */
  if (s.cowl !== undefined && s.cowl !== null && Q.extras >= 1 && !(s.hood || s.helm === 'hood') /* a hood has its own, figure-wear.js */) {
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

  const h0 = M.pos.length; let h1 = h0;
  if (!Q.bust) {
  head(M, s, Q);
  /* the head is made a touch large and set down smaller on the shoulders */
  const kid = FV.kid; if (kid) for (let i = h0; i < M.pos.length; i += 3) { const eye = kid.eyes && i >= kid.eyes[0] && i < kid.eyes[1], x = M.pos[i], q = bend(kid, [x, eye ? M.pos[i + 1] : lowY(M.pos[i + 1], M.pos[i + 2]), M.pos[i + 2]], eye ? (x > 0 ? 1 : -1) : 0); for (let a = 0; a < 3; a++) M.pos[i + a] = HQ[a] + (q[a] - HP[a]) * HS; }
  else for (let i = h0; i < M.pos.length; i += 3) { M.pos[i + 1] = lowY(M.pos[i + 1], M.pos[i + 2]); for (let a = 0; a < 3; a++) M.pos[i + a] = HQ[a] + (M.pos[i + a] - HP[a]) * HS; }
  if (kid) kidBones(kid, defs, kidSize(kid.age));
  W.head(h0); h1 = M.pos.length;
  }
  /* the arms: a sleeve from the shoulder's cap to the wrist, creased where it bends, and a bracer on the forearm */
  const AK = curve([[1.49, 0.02, 0.022, 0.022, -0.016, 0], [1.477, 0.05, 0.052, 0.052, -0.01, 0], [1.45, 0.065, 0.066, 0.066, -0.004, 0], [1.4, 0.066, 0.066, 0.066, 0, 0], [1.33, 0.058, 0.062, 0.058, 0.002, -0.002],
    [1.25, 0.052, 0.056, 0.053, 0.001, -0.002], [1.19, 0.045, 0.047, 0.047, 0, 0], [1.155, 0.042, 0.043, 0.045, 0, 0.002], [1.11, 0.048, 0.05, 0.048, 0.001, -0.002], [1.05, 0.045, 0.047, 0.044, 0.001, -0.002],
    [0.98, 0.037, 0.039, 0.037, 0, 0], [0.93, 0.028, 0.031, 0.03, 0, 0], [0.9, 0.0235, 0.03, 0.029, 0, 0]]);
  /* `brawn`, 0 to 1: the strength of an arm goes down it, past the elbow and into the forearm, and does not all stand at the shoulder (a Markman's; Session 4063) */
  const BR = s.brawn || 0, BK = BR ? curve([[1.49, 1], [1.45, 0.94], [1.4, 0.95], [1.33, 1.05], [1.25, 1.12], [1.19, 1.13], [1.155, 1.12], [1.11, 1.12], [1.05, 1.14], [0.98, 1.12], [0.93, 1.06], [0.9, 1]]) : null;
  const jerkin = Q.extras >= 1 && s.armour !== undefined && !metal;
  /* a tunic or a dress whose sleeves are of another cloth: the body's cloth goes over the point of the shoulder and ends
     on the arm in one ring, as a jerkin does, with a welt on the seam (Session 3611) */
  const bodyC = s.skirt === 'long' ? dressC0 : coat, capC = bathe ? null : jerkin ? coat : Q.extras >= 1 && s.armour === undefined && Math.abs(bodyC[0] - sleeve[0]) + Math.abs(bodyC[1] - sleeve[1]) + Math.abs(bodyC[2] - sleeve[2]) > 0.02 ? bodyC : null;
  let ays = AK.span(sub); if (capC) ays = ays.concat([1.352]).sort((a, b) => b - a);
  if (Q.folds && !lin) ays = ays.concat([1.205, 1.178, 1.166, 1.143, 1.131, 1.124]).sort((a, b) => b - a);
  const crease = (y) => (Q.folds && !lin && !bathe ? 0.045 * Math.sin((y - 1.155) * 260) * gs(y - 1.155, 0.035) + 0.03 * Math.sin(y * 210) * gs(y - 1.125, 0.012) : 0);
  const bracer = s.bracer !== undefined ? C(s.gauntlet || s.bracer) : null;
  /* rags (Session 3635; the rule is at its name in actors/rig.js): each part is the rags' own until a piece is worn over it */
  const ragBody = !!s.rags && s.armour === undefined && !s.surcoat, ragArm = !!s.rags && s.bracer === undefined && !s.gauntlet, ragLeg = !!s.rags && !s.greaves, RAGY = 1.136;
  if (ragArm) ays = ays.concat([RAGY + 0.002, RAGY - 0.002]).sort((a, b) => b - a);
  /* a sleeve burned or torn away, one arm's or both (`fire.bare`; Session 3983): the height it ends at, by side */
  const bareAt = (S) => (ragArm ? RAGY : (s.fire && s.fire.bare && !s.gauntlet && s.fire.bare[S]) || 0);
  if (!ragArm) for (const S of ['R', 'L']) { const y = bareAt(S); if (y) ays = ays.concat([y + 0.002, y - 0.002]).sort((a, b) => b - a); }
  const PK = s.pauldronK || 1, CK = s.cuffK || 1;
  for (const [S, sx] of [['R', 1], ['L', -1]]) {
    const arm = (y, c, sn, grow = 0) => { const t = AK(y), kk = lerp(kl, 1, sm(1.0, 0.9, y)) * (1 - 0.07 * wo) * (BR ? 1 + BR * (BK(y)[1] - 1) : 1), f = 1 + crease(y); return [sx * (ax + t[4] + c * (t[1] * kk * f + grow)), y, t[5] + sn * ((sn < 0 ? t[2] : t[3]) * kk * f + grow)]; };
    M.tag = 'body'; const RY = bareAt(S);
    if (Q.bust) M.parts.push([M.pos.length / 3, ays.length, seg]);
    if (B) B.arm(S, sx); else M.loft(ays, seg, (y, c, sn) => { const p = arm(y, sx * c, sn); return { p, c: y < RY ? mul(worn(skin, p, 0.04), 1 - 0.1 * sm(1.0, 1.13, y)) : mul(W.sleeve(worn(capC && y > 1.352 ? capC : sleeve, p, metal ? 0.03 : 0.08), y), 1 - 0.5 * Math.abs(crease(y)) / 0.045 * 0.3 - 0.12 * sm(1.46, 1.5, y)), w: wArm(S, y) }; }, { capA: true, capB: true });
    /* in rags the sleeve ends torn at the elbow, standing a little off the bare arm */
    if (RY) { const ry = [RY + 0.022, RY + 0.018, RY + 0.001, RY - 0.003], ro = [0.001, 0.008, 0.01, 0.002]; M.loft(ry, seg, (y, c, sn, j, i) => { const p = arm(y + (j > 1 ? (ragArm ? 0.008 : 0.013) * Math.sin(i * 2.3 + sx) : 0), sx * c, sn, ro[j]); return { p, c: mul(worn(RY > 1.3 && capC ? capC : sleeve, p, 0.08), j === 3 ? 0.42 : j === 2 ? 0.74 : 0.95), w: wArm(S, y) }; }); }
    /* a jerkin ends on the arm in a short sleeve with a rolled edge */
    if (capC) { const wy = [1.372, 1.368, 1.348, 1.344], wo = jerkin ? [0.002, 0.01, 0.0115, 0.002] : [0.001, 0.0055, 0.0065, 0.001]; M.loft(wy, seg, (y, c, sn, j) => { const p = arm(y, sx * c, sn, wo[j]); return { p, c: mul(worn(capC, p, 0.06), j === 3 ? 0.4 : j === 2 ? 0.74 : 0.9), w: wArm(S, y) }; }); }
    if (Q.bust) continue;
    if (s.fire && s.fire.bind && s.fire.bind[S]) { const [a, b] = s.fire.bind[S]; bound(M, KIT, seg, a, b, (y, c, sn, o) => arm(y, sx * c, sn, o), (y) => wArm(S, y)); }
    if (bracer && !RY) {
      const by = [1.108, 1.104, 1.07, 1.03, 0.985, 0.945, 0.928, 0.925], bo = [0.001, 0.0065, 0.006, 0.0058, 0.0055, 0.0052, 0.005, 0.0005];
      M.loft(by, seg, (y, c, sn, j) => { const p = arm(y, sx * c, sn, bo[j]); const strap = Q.extras >= 2 && (j === 2 || j === 5); return { p, c: mul(worn(bracer, p, 0.07), strap ? 0.62 : j === 1 || j === 6 ? 1.15 : 1), w: wArm(S, y) }; });
      if (Q.extras >= 2) for (const y of [1.07, 0.945]) { const p = arm(y, sx, 0, 0.008); M.box(p, [0.004, 0.008, 0.007], mul(trim, 0.8), wArm(S, y)); }
    }
    M.tag = 'hands';
    if (s.gauntlet) { const gc = C(s.gauntlet), gy = [1.0, 0.95, 0.925, 0.918], go = [0.008, 0.018 * CK + 0.01 * (CK - 1), 0.022 * CK + 0.012 * (CK - 1), 0.006]; M.loft(gy, seg, (y, c, sn, j) => { const p = arm(y, sx * c, sn, go[j]); return { p, c: worn(gc, p, 0.05), w: wArm(S, y) }; }); }
    W.arm(S, sx, arm); M.tag = 'body';
    if (s.pauldron !== undefined && !s.mantle) {
      /* a cap of hide over the point of the shoulder, and a second plate under it */
      const pc = C(s.pauldron), cen = [sx * (ax - 0.012), 1.462, 0], pw2 = s.cloak ? { ['arm' + S]: 0.5, chest: 0.5 } /* (under a cloak nobody sees it, and it goes with the cloak) */ : { ['cap' + S]: 1 }, np = Math.max(far ? 6 : 8, seg - 2);
      const plate = (r, a0, a1, drop, tint) => M.grid(np, 6, (i, j) => {
        const a = (i / np) * Math.PI * 2, b = lerp(a0, a1, Math.min(j, 4) / 4) * Math.PI / 180, rr = j === 5 ? 0.9 : 1;
        const ox = r[0] * k * Math.sin(b) * Math.cos(a) * rr;
        const p = [cen[0] + sx * ox, cen[1] + r[1] * Math.cos(b) - drop + (j === 5 ? 0.003 : 0) - 0.22 * Math.max(-0.03, ox), cen[2] + r[2] * k * Math.sin(b) * Math.sin(a) * rr];
        return { p, c: mul(worn(pc, p, 0.06), tint * (j === 4 ? 1.2 : j === 5 ? 0.5 : 1)), w: pw2 };
      }, { wrap: true, capA: a0 < 1, inside: [cen[0], cen[1] - 0.03, cen[2]] });
      plate([0.077 * PK, 0.058 * PK, 0.084 * PK], 0, 96, -0.012 * (PK - 1), 1);
      if (Q.extras >= 1) plate([0.081 * PK, 0.076 * PK, 0.088 * PK], 60, 102, 0.008, 0.86);
    }
    M.tag = s.gauntlet ? 'hands' : null; const n0 = M.pos.length; hand(M, s, Q, sx, ax); if (B) B.wrist(S, sx, n0 / 3); M.tag = null;
    if (s.child) { for (let i = n0; i < M.pos.length; i += 3) { M.pos[i] = sx * ax + (M.pos[i] - sx * ax) * HAND; M.pos[i + 1] = 0.9 + (M.pos[i + 1] - 0.9) * HAND; M.pos[i + 2] *= HAND; } for (const d of defs) if (d[0] === 'thumb' + S || (/^fin/.test(d[0]) && d[0].endsWith(S))) { d[2] = sx * ax + (d[2] - sx * ax) * HAND; d[3] = 0.9 + (d[3] - 0.9) * HAND; d[4] *= HAND; } }
  }

  /* the shoulders, drawn in (`SHW`): the bones stay where rig.js has them, since a person's own skeleton is what moves
     this body (people.js's `misfit`), so it is the surface that comes in, most at the shoulder's height and not at all
     by the elbow, the neck or the middle of the chest. What is worn is in the same mesh and comes with it */
  const settle = () => {
    const pull = ax * (1 - SHW);
    for (let i = 0; i < M.pos.length; i += 3) { const x = M.pos[i], y = M.pos[i + 1], axx = Math.abs(x), w = sm(1.1, 1.4, y) * sm(1.62, 1.52, y) * sm(0.05, 0.16, axx); if (w > 0) M.pos[i] = x - Math.sign(x) * pull * w; }
    if (s.child) for (let i = 0; i < M.pos.length; i += 3) if (i < h0 || i >= h1) M.pos[i + 1] -= kidSlope(M.pos[i], M.pos[i + 1]);   /* a child's shoulders slope */
    yoked(M, s); if (s.mass) massed(M, s);
  };
  if (Q.bust) { const hid = hidden(M); settle(); return surface(M, hid, ['R', 'L'].map((S) => [M.idx['arm' + S], M.idx['cap' + S], M.idx.chest, defs.find((d) => d[0] === 'arm' + S).slice(2)])); }

  /* the legs: breeches to the boot's top, a boot with a turned cuff, a foot with a heel and a sole under it */
  if (!s.float) {
    const lx = 0.095, bt = s.bootTop || (s.child ? 0.25 : 0.42);
    const LK = curve([[0.995, 0.07, 0.08, 0.086, 0.004, 0.004], [0.93, 0.091, 0.098, 0.1, 0.002, 0.004], [0.86, 0.092, 0.1, 0.098, 0, 0.002], [0.76, 0.085, 0.094, 0.09, 0, 0], [0.66, 0.074, 0.083, 0.076, 0, 0],
      [0.57, 0.06, 0.066, 0.062, 0, 0], [0.515, 0.056, 0.064, 0.057, 0, -0.002], [0.47, 0.052, 0.055, 0.06, 0, 0.002], [0.4, 0.058, 0.052, 0.076, 0.003, 0.004], [0.32, 0.05, 0.047, 0.063, 0.001, 0.004],
      [0.22, 0.04, 0.04, 0.046, 0, 0.004], [0.14, 0.034, 0.038, 0.038, 0, 0.004], [0.095, 0.034, 0.04, 0.04, 0, 0.004]]);
    const FK = curve([[0.084, 0.005, 0.034, 0], [0.08, 0.02, 0.056, 0], [0.071, 0.034, 0.086, 0], [0.04, 0.04, 0.106, 0], [0, 0.043, 0.11, 0], [-0.05, 0.046, 0.09, 0.002], [-0.1, 0.05, 0.067, 0.004], [-0.15, 0.049, 0.053, 0.004], [-0.186, 0.04, 0.045, 0.003], [-0.207, 0.022, 0.036, 0.002], [-0.213, 0.006, 0.028, 0.002]]);
    const lo = Q.seg <= 6;
    const RL = 0.37;   /* (where a torn trouser ends, in rags) */
    let lys = lo ? (ragLeg ? [0.995, 0.86, 0.66, 0.515, RL + 0.002, RL, 0.2, 0.095] : [0.995, 0.86, 0.66, 0.515, bt + 0.012, bt + 0.01, 0.32, 0.095]) : LK.span(sub, ragLeg ? 0.095 : bt - 0.02);
    if (ragLeg && !lo) lys = lys.concat([RL + 0.002, RL - 0.002]).sort((a, b) => b - a);
    if (Q.folds) lys = lys.concat([0.545, 0.53, 0.5, 0.485]).sort((a, b) => b - a);
    const lcrease = (y) => (Q.folds ? 0.035 * Math.sin((y - 0.515) * 230) * gs(y - 0.515, 0.03) + 0.03 * Math.sin(y * 200) * gs(y - bt - 0.03, 0.02) : 0);
    const sole = mul(boots, 0.42), grv = s.greaves ? C(s.greaves) : null, grt = s.greaves ? C(s.greavesTrim || s.greaves) : null;
    const bootsOn = boots;
    for (const [S, sx] of [['R', 1], ['L', -1]]) {
      const nude = BL && !s.greaves;   /* (greaves or a boot over a bare leg: the foot is theirs) */
      const sock = s.oneBoot && s.oneBoot !== S /* one boot on: the other foot is in its sock (Hodge's: world/hodge.js; Session 3830) */, boots = sock ? C(s.sock || 0x8c8068) : bootsOn;
      M.tag = null;
      const leg = (y, c, sn, grow = 0) => { const t = LK(y), kk = lerp(kl, 1, sm(0.3, 0.12, y)), f = 1 + (y > bt && !lin ? lcrease(y) : 0); return [sx * (lx + t[4] + c * (t[1] * kk * f + grow)), y, t[5] + sn * ((sn < 0 ? t[2] : t[3]) * kk * f + grow)]; };
      if (BL) BL.leg(S, sx, lx, nude); else if (!W.hidesLegs || (s.fire && s.fire.hem > 0.1)) /* (a gown burned to the knee shows them) */ M.loft(lys, seg, (y, c, sn, j) => { const p = leg(y, sx * c, sn, lo && j > 4 ? 0.008 : (s.child || s.fire) && s.skirt === 'long' && y > 0.42 ? -0.024 : 0.002); /* (under a girl's skirt the leg is kept well inside it) */ return { p, c: ragLeg && y < RL + 0.001 ? worn(skin, p, 0.04) : lo && j > 4 ? worn(boots, p, 0.08) : mul(worn(s.skirt === 'tunic' && y > (s.child ? 0.655 : s.coat !== undefined ? 0.61 : 0.765) ? mul(coat, 0.8) : trous, p, 0.09), 1 - 0.3 * Math.abs(lcrease(y)) / 0.035), w: wLeg(S, y) }; }, { capA: true });
      /* the boot's leg */
      const by = [bt - 0.036, bt - 0.032, bt + 0.012, bt + 0.014, bt - 0.03].concat(LK.span(Math.min(sub, 1), 0.095, bt - 0.05).reverse()), bo = sock ? [0.002, 0.006, 0.006, 0.002, 0.003] : [0.008, 0.016, 0.015, 0.007, 0.007];
      const wr = (y) => (Q.folds ? 0.05 * Math.sin(y * 190) * gs(y - 0.17, 0.035) : 0);
      if (ragLeg && !lo && !W.hidesLegs) {
        /* a torn trouser's end, loose on the shin; and the foot bound in strips of cloth to over the ankle */
        const ty = [RL + 0.03, RL + 0.026, RL + 0.002, RL - 0.004], to = [0.002, 0.011, 0.014, 0.003];
        M.loft(ty, seg, (y, c, sn, j, i) => { const p = leg(y + (j > 1 ? 0.012 * Math.sin(i * 1.9 + sx * 2) : 0), sx * c, sn, to[j]); return { p, c: mul(worn(trous, p, 0.09), j === 3 ? 0.4 : j === 2 ? 0.72 : 0.94), w: wLeg(S, y) }; });
        const wy = [0.218, 0.214, 0.19, 0.166, 0.142, 0.118, 0.097];
        M.loft(wy, seg, (y, c, sn, j) => { const p = leg(y, sx * c, sn, j === 0 ? 0.001 : 0.006 + 0.003 * (j % 2)); return { p, c: mul(worn(boots, p, 0.1), j === 0 ? 0.5 : j % 2 ? 1.04 : 0.8), w: wLeg(S, y) }; });
      }
      /* linen breeches, loose, to under the knee */
      if (bathe) { const hy = [0.86, 0.78, 0.68, 0.6, 0.54, 0.5, 0.46, 0.405, 0.4, 0.42], ho = [0.004, 0.011, 0.017, 0.02, 0.021, 0.022, 0.024, 0.026, 0.02, 0.006]; M.loft(hy, seg + 2, (y, c, sn, j, i) => { const f = 0.0035 * Math.sin(i * 2.4 + sx) * sm(0.8, 0.5, y), p = leg(y, sx * c, sn, ho[j] + f); return { p, c: mul(worn(trous, p, 0.07), (1 + 22 * f) * (j > 7 ? 0.6 : 1)), w: wLeg(S, y) }; }); }
      if (!lo && !grv && !ragLeg && !BL) /* (a greave covers the boot's leg whole) */ M.loft(by, seg, (y, c, sn, j) => { const p = leg(y, sx * c, sn, (j < 5 ? bo[j] : 0.007) + 0.04 * wr(y)); return { p, c: mul(worn(boots, p, 0.08), (j < 2 ? 1.12 : j === 3 ? 0.5 : 1) * (1 - 2.5 * Math.abs(wr(y)))), w: wLeg(S, Math.min(y, bt)) }; });
      M.tag = grv ? 'legs' : null;
      if (grv) {
        const gy = lo ? [0.49, 0.485, 0.3, 0.125, 0.12] : [0.49, 0.485, 0.42, 0.3, 0.17, 0.125, 0.12], go = lo ? [0.008, 0.018, 0.015, 0.013, 0.008] : [0.008, 0.018, 0.017, 0.015, 0.014, 0.013, 0.008];
        M.loft(gy, seg, (y, c, sn, j) => { const p = leg(y, sx * c, sn, go[j] * (sn < 0.5 ? 1 : 0.75)); return { p, c: worn(grv, p, 0.04), w: wLeg(S, y) }; });
        if (!s.bootFold && !lo) M.grid(8, 5, (i, j) => { const a = (i / 8) * Math.PI * 2, b = (j / 4) * 1.5; return { p: [sx * (lx + 0.058 * k * Math.sin(b) * Math.cos(a)), 0.522 + 0.056 * Math.sin(b) * Math.sin(a), -0.03 * k - 0.048 * Math.cos(b)], c: grt, w: { ['thigh' + S]: 0.5, ['shin' + S]: 0.5 } }; }, { wrap: true, capA: true, inside: [sx * lx, 0.522, 0] });
      }
      W.leg(S, sx, leg);
      /* the foot */
      if (nude) { BL.foot(S, sx, lx); continue; }
      const wFoot = (z) => wmix({ ['foot' + S]: 1 }, { ['toe' + S]: 1 }, sm(-0.092, -0.148, z));
      const fz = lo ? [0.084, 0.071, 0, -0.1, -0.186, -0.213] : FK.span(Math.min(sub, 2)), fn = lo ? 6 : Math.max(8, seg - 2), y0 = lo ? 0 : 0.015;
      M.loft(fz, fn, (z, c, sn, j) => {
        const t = FK(z), q = sect(c, sn, t[1], (t[2] - y0) / 2, (t[2] - y0) / 2, 2.7), p = [sx * (lx + t[3] + c * 0 + sx * q[0] * 1), (t[2] + y0) / 2 - q[1], z];
        return { p, c: mul(worn(boots, p, 0.08), 1 - 0.18 * sm(0.04, 0.016, p[1])), w: wFoot(z) };
      }, { capA: true, capB: true });
      if (!lo && !sock) M.loft(fz, fn, (z, c, sn, j) => {
        const t = FK(z), heel = z > 0.02 ? 0 : 0.004, q = sect(c, sn, t[1] + 0.004, (y0 + 0.004 - heel) / 2, (y0 + 0.004 - heel) / 2, 3.2);
        return { p: [sx * (lx + t[3]) + q[0], (y0 + 0.004 + heel) / 2 - q[1], z * 1.02], c: sole, w: wFoot(z) };
      }, { capA: true, capB: true });
    }
  }

  
  /* what hangs from the belt: the coat's skirt, a long skirt, an apron (actors/figure-wear.js) */
  M.tag = 'body'; const at = [M.pos.length, 0, Infinity]; W.skirts(); at[1] = M.pos.length; if (W.apronAt) at[2] = W.apronAt; M.tag = null;
  /* the belt, on the hips and lower before than behind, with its buckle */
  const out = wo && s.skirt === 'tunic' ? 0.008 + 0.016 * (s.mass || 0) : 0;   /* (a woman's waist goes in and a tunic's skirt does not, and hid her belt; Session 4102) */
  if (lin && !bathe) { if (!s.float) B.waist(); }
  else if (!s.float && bathe) {
    /* a cord drawn through a hem */
    const cy = [1.052, 1.049, 1.034, 1.031], co = [0.002, 0.0055, 0.0055, 0.002], cc = C(0x8f866f); M.loft(cy, seg + 6, (y, c, sn, j) => { const p0 = trunk(y - 0.012 * Math.max(0, -sn), c, sn), l = Math.hypot(p0[0], p0[2]) || 1, o = co[j] + 0.003; return { p: [p0[0] * (1 + o / l), p0[1], p0[2] * (1 + o / l)], c: mul(cc, j === 3 ? 0.5 : 1), w: wTorso(y) }; });
    const bz = trunk(1.03, 0, -1)[2] - 0.009; for (const [x, l] of [[-0.012, 0.05], [0.014, 0.038]]) M.box([x, 1.03 - l, bz], [0.004, l, 0.003], cc, { hips: 0.85, thighR: 0.075, thighL: 0.075 });
  } else if (!s.float && ragBody) {
    /* in rags a cord for a belt, knotted at the side, its two ends hanging */
    const cord = C(s.cord || 0x86714c), cy = [1.064, 1.062, 1.044, 1.042], co = [0.002, 0.008, 0.008, 0.002];
    M.loft(cy, seg + 6, (y, c, sn, j) => { const dip = -0.012 * Math.max(0, -sn), p0 = trunk(y + dip, c, sn), l = Math.hypot(p0[0], p0[2]) || 1, o = co[j] + 0.004 + out; return { p: [p0[0] * (1 + o / l), y + dip, p0[2] * (1 + o / l)], c: mul(worn(cord, p0, 0.1), j === 2 ? 0.8 : 1), w: { hips: 0.85, spine: 0.15 } }; });
    const kz = trunk(1.04, 0.45, -0.89); kz[2] -= out; const kw = { hips: 0.85, spine: 0.15 };
    M.box([kz[0], 1.04, kz[2] - 0.012], [0.014, 0.013, 0.008], cord, kw, -0.3);
    M.box([kz[0] - 0.006, 0.985, kz[2] - 0.016], [0.006, 0.046, 0.004], mul(cord, 0.92), { hips: 0.7, thighR: 0.3 }, -0.3); M.box([kz[0] + 0.012, 0.997, kz[2] - 0.014], [0.006, 0.034, 0.004], mul(cord, 0.8), { hips: 0.7, thighR: 0.3 }, -0.3);
    /* and a patch on the skirt's front and one on the breast, each sewn on a little askew */
    if (Q.extras >= 1) { const pc = C(s.patch || 0x6f6654); M.box([-0.062 * k, 0.87, -0.151 * k], [0.036, 0.042, 0.004], pc, { hips: 0.6, thighL: 0.4 }, 0.1); const bp = trunk(1.27, -0.5, -0.86); M.box([bp[0], 1.27, bp[2] - 0.004], [0.03, 0.028, 0.004], mul(pc, 1.08), { chest: 0.7, spine: 0.3 }, 0.5); }
  } else if (!s.float) {
    const by = [1.078, 1.076, 1.034, 1.032], bo = [0.004, 0.011, 0.011, 0.004];
    M.loft(by, seg + 6, (y, c, sn, j) => { const dip = -0.012 * Math.max(0, -sn), p0 = trunk(y + dip, c, sn), l = Math.hypot(p0[0], p0[2]) || 1, o = bo[j] + 0.004 + out; return { p: [p0[0] * (1 + o / l), y + dip, p0[2] * (1 + o / l)], c: worn(leather, p0, 0.08), w: { hips: 0.85, spine: 0.15 } }; });
    const bz = trunk(1.04, 0, -1)[2] - 0.017 - out;
    M.box([0, 1.043, bz], [0.024, 0.021, 0.004], trim, { hips: 0.85, spine: 0.15 });
    if (Q.extras >= 1) M.box([0, 1.043, bz - 0.003], [0.014, 0.012, 0.003], mul(leather, 0.7), { hips: 0.85, spine: 0.15 });
    if (Q.extras >= 1) {
      if (!s.child) {
      /* a pouch on the right hip, and the belt's end hanging */
      const px = trunk(1.0, 0.82, -0.57);
      M.box([px[0] + 0.018, 0.99, px[2] - 0.012], [0.034, 0.036, 0.016], worn(leather, px, 0.1), { hips: 0.8, thighR: 0.2 }, -0.6);
      M.box([px[0] + 0.022, 1.008, px[2] - 0.029], [0.03, 0.014, 0.004], mul(leather, 0.7), { hips: 0.8, thighR: 0.2 }, -0.6);
      }
      M.box([-0.03, 0.985, bz + 0.002], [0.011, 0.045, 0.003], mul(leather, 0.9), { hips: 0.7, thighL: 0.3 });
    }
  }
  if (Q.extras >= 2 && !metal && !s.surcoat && !lin && !bathe) {
    /* the coat is laced down the breast */
    for (let n = 0; n < 5; n++) { const y = 1.4 - n * 0.055, z = trunk(y, 0, -1)[2] - 0.003; M.box([0, y, z], [0.017, 0.0035, 0.002], mul(coat, 0.5), wTorso(y), 0); }
  }
  M.tag = 'body'; W.body(); M.tag = null;
  if (s.fire) { const ex = HQ[0] + (EYE.x - HP[0]) * HS, ey = HQ[1] + (EYE.y - HP[1]) * HS; burnt(M, s, KIT, at, [ex, ey]); }
  if (BL) BL.done();
  settle(); if (s.cloak && !far) stowed(M, s); if (!far && M.lies.some((x) => x)) lay(M, bust(spec), M.lies);
  return { M, s, defs, ax };
}
/* the trunk, the neck and the sleeves of a look and nothing more of it, finished: what a garment lies on (figure-lay.js; Session 4139). The last few are kept, for a crowd's clothes ask in runs */
const BUST = { ...LEVELS.B, id: 'bust', seg: 12, sub: 1, face: 0, folds: 0, bust: true }, BUSTS = new Map(), OF = ['bulk', 'shoulders', 'span', 'limb', 'mass', 'brawn', 'neck', 'woman', 'child', 'skirt', 'metal', 'fair', 'faceSeed'], OFF = ['linen', 'bathe', 'hood', 'helm', 'cowl', 'mantle', 'pauldron', 'fire', 'rags'];
function bust(spec) {
  const key = OF.map((k) => spec[k]).join() + (spec.armour !== undefined) + (spec.sleeve === spec.tunic); let S = BUSTS.get(key); if (S) return S;
  const l = { ...spec }; for (const k of OFF) delete l[k]; S = shape(l, BUST); if (BUSTS.size > 7) BUSTS.delete(BUSTS.keys().next().value); BUSTS.set(key, S); return S;
}
/* What is under a cloak (Session 4139). The piece of a cloak that lies on the shoulders (`yokeShape`, cloaks.js) is one shape for everybody and goes with the arm by a rule of its own, and the coat under it by another: the
   coat came out at the clasp, and all along the shoulder when a blow was struck. So what the cloak hides is drawn in a finger's breadth, and goes with the arm as the cloak above it does (`armW`, there) */
function stowed(M, s) {
  const g = M.geometry(), N = g.attributes.normal.array, P = M.pos, H = shareOf(M, /^(head|jaw|lid|eye|brow|corn|lip|under|neck|fore|hand|fin|thumb|hips|thigh|shin|foot)/), arms = { 1: M.idx.armR, [-1]: M.idx.armL }, chest = M.idx.chest; g.dispose();
  for (let i = 0, k = 0; i < P.length; i += 3, k++) {
    const y = P[i + 1], x = Math.abs(P[i]), over = sm(0.06, 0.2, x), u = (1 - H[k]) * sm(lerp(1.42, 1.35, over), lerp(1.46, 1.43, over), y) * sm(1.56, 1.525, y); if (u < 0.01) continue;
    const d = -0.014 * u; P[i] += N[i] * d; P[i + 1] += N[i + 1] * d; P[i + 2] += N[i + 2] * d;
    const t = clamp01((x - 0.14) / 0.12), a = 0.75 * t * t * (3 - 2 * t), arm = arms[P[i] < 0 ? -1 : 1]; let was = 0, all = 0; for (let q = 0; q < 4; q++) { const w = M.sw[k * 4 + q]; all += w; if (M.si[k * 4 + q] === arm) was += w; }
    const now = lerp(was, a, u); M.si.splice(k * 4, 4, chest, arm, 0, 0); M.sw.splice(k * 4, 4, 1 - now, now, 0, 0);
  }
}
/* and what is made apart from the body (a `Builder`: a fur, a collar, a guard's plate) laid on it in the same way, once it has been moved. Only what goes with the trunk and the upper arms: a hat, a beard and an apron's skirt are not asked */
function laidOver(m, s) {
  if (m instanceof Mesh || s.child) return m; const no = shareOf(m, /^(head|jaw|hips|thigh|shin|foot|fore|hand|fin|thumb)/), off = new Float32Array(no.length); let any = false; for (let i = 0; i < off.length; i++) if (no[i] < 0.01 && m.pos[i * 3 + 1] > 1.1) { off[i] = s.mantle ? 0.046 /* (over a shawl as well, which lies on the same shoulders) */ : 0.01; any = true; }
  return any ? lay(m, bust(s), off, 0.026) : m;
}
/* a finished surface moved by a rule of where each corner stands: f(p, i) says where it goes. A corner that knows which way it faces (`lit`) is turned as the surface about it is */
function shifted(m, f) {
  const P = m.pos, E = 0.002; if (m.lit) for (const [i, n] of m.lit) {
    const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], q = f(p, i), J = [0, 1, 2].map((a) => { const e = p.slice(); e[a] += p[a] < 0 && a === 0 ? -E : E; const r = f(e, i), s = p[a] < 0 && a === 0 ? -E : E; return [(r[0] - q[0]) / s, (r[1] - q[1]) / s, (r[2] - q[2]) / s]; }), [A, B, C_] = J;   /* how each step across, up and back comes out */
    const X = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], a = X(B, C_), b = X(C_, A), c = X(A, B), o = [0, 1, 2].map((k) => a[k] * n[0] + b[k] * n[1] + c[k] * n[2]), l = Math.hypot(...o) || 1; m.lit.set(i, [o[0] / l, o[1] / l, o[2] / l, n[3]]); }
  for (let i = 0, k = 0; i < P.length; i += 3, k++) { const q = f([P[i], P[i + 1], P[i + 2]], k); P[i] = q[0]; P[i + 1] = q[1]; P[i + 2] = q[2]; }
  return m;
}
/* how much of each corner is of the bones `re` names */
function shareOf(m, re) { const on = {}, w = new Float32Array(m.pos.length / 3); for (const k in m.idx) if (re.test(k)) on[m.idx[k]] = 1; for (let i = 0, j = 0; i < w.length; i++, j += 4) for (let k = 0; k < 4; k++) if (on[m.si[j + k]]) w[i] += m.sw[j + k]; return w; }

/* THE SHOULDERS OF EVERY BODY (Session 4116; Michael's card on the Mark's people). They sloped from under the jaw down to the arm in one straight line, so the neck was a thick triangle and the arms hung
   low on it. The points of the shoulders are lifted two fingers, and the slope beside the neck let down by as much, so that the neck stands up out of a yoke that is nearly level. It is one rule of where
   a corner stands, for the skin, the coat, the mail and whatever lies on them alike, so what fitted fits; no bone moves, and nothing of the head's. A child's shoulders slope, and are left.
   Across from the neck (0) to the shoulder's joint (1), how far up: */
const YK = curve([[0, -0.009], [0.3, -0.012], [0.4, -0.013], [0.5, -0.007], [0.62, 0.003], [0.75, 0.012], [0.88, 0.015], [1, 0.012], [1.15, 0.006], [9, 0.004]]), YW = curve([[0, -0.008], [0.34, -0.01], [0.46, -0.011], [0.58, -0.006], [0.72, 0.003], [0.85, 0.008], [0.96, 0.006], [1.1, 0], [9, 0]]);   /* a man's, a woman's */
export function yokeAt(p, s, head = 0) {
  if (s.child || head >= 1) return p; const y = p[1]; if (y < 1.385 || y > 1.61) return p;
  const d = (s.woman ? YW : YK)(Math.abs(p[0]) / (0.2 * (s.shoulders || 1) * (s.span || 1) * SHW))[1]; return [p[0], y + d * (1 - head) * (d > 0 ? sm(1.385, 1.47, y) : sm(1.42, 1.52, y)) * sm(1.61, 1.545, y), p[2]];
}
export function yoked(m, s) { if (s.child) return m; const H = shareOf(m, /^(head|jaw|lid|eye|brow|corn|lip|under)/); shifted(m, (p, i) => yokeAt(p, s, H[i])); return s.mass ? m : laidOver(m, s); }

/* A powerful body (`mass`, 0 to 1 and a little over; Session 4063, and made an athlete's in Session 4116: "They just look fatter. They should be more muscular ... Broader shoulders, denser muscles, but still
   taper at the waist"). The whole surface, once it is made, is moved out by one rule of where it stands, so that a belt, a fur, a bib or a braid goes with what is under it and nothing has to be drawn twice.
   The bones stay where they are. The ribs and the back spread and the waist hardly does, with no belly before it; the shoulder, the upper arm, the forearm, the thigh and the calf are thick and the elbow,
   the wrist, the knee and the ankle are not. `m`: a Mesh or a Builder; both name their bones in one order. What is worn is made apart from the body and is asked in the same way (`worn`, world/ironhaven-folk-body.js) */
const FM = curve([[0, 0, 0], [0.9, -0.03, 0.12], [0.98, -0.02, 0.11], [1.06, 0.04, 0.1], [1.12, 0.09, 0.1], [1.2, 0.18, 0.13], [1.28, 0.26, 0.17], [1.36, 0.27, 0.19], [1.43, 0.22, 0.16], [1.48, 0.17, 0.11], [1.515, 0.08, 0.05], [1.55, 0, 0], [2.4, 0, 0]]);   /* the trunk: [height, wider, deeper] */
const FW = curve([[0, 0, 0], [0.9, 0.02, 0.12], [0.98, 0.03, 0.12], [1.06, 0.06, 0.08], [1.12, 0.09, 0.09], [1.2, 0.13, 0.1], [1.28, 0.18, 0.12], [1.36, 0.2, 0.12], [1.43, 0.2, 0.1], [1.48, 0.17, 0.07], [1.515, 0.08, 0.04], [1.55, 0, 0], [2.4, 0, 0]]);   /* a woman's */
const LM = curve([[-0.1, 0.05, 0.03], [0.07, 0.05, 0.03], [0.14, 0.08, 0.08], [0.22, 0.2, 0.24], [0.33, 0.32, 0.36], [0.42, 0.25, 0.24], [0.5, 0.13, 0.13], [0.58, 0.18, 0.18], [0.7, 0.28, 0.3], [0.8, 0.24, 0.28], [0.88, 0.12, 0.2], [0.95, 0.05, 0.16], [2.4, 0.05, 0.16]]);
const AM = curve([[0.8, 0.05], [0.9, 0.04], [0.98, 0.09], [1.06, 0.16], [1.11, 0.15], [1.165, 0.08], [1.21, 0.2], [1.28, 0.36], [1.34, 0.32], [1.41, 0.3], [1.46, 0.14], [1.5, 0.04], [2.4, 0]]);
/* His hips (Session 4116; Michael on the sheet of it: "the Markmen get narrower hips"). A thick thigh on a wide seat made an hourglass of a narrow waist. From under the belt to above the knee he is brought in
   again, at his sides and a little behind, so that he comes down from the shoulders in one line and stands on straight legs: [height, how much narrower, how much less deep]. A woman of the Mark by a third of it */
const HIPM = curve([[0, 0, 0], [0.5, 0, 0], [0.58, 0.05, 0], [0.64, 0.1, 0], [0.7, 0.165, 0.02], [0.76, 0.235, 0.05], [0.85, 0.24, 0.07], [0.91, 0.19, 0.075], [0.96, 0.13, 0.07], [1.02, 0.05, 0.05], [1.07, 0, 0], [1.12, 0, 0], [2.4, 0, 0]]);
export function massed(m, s) {
  const q = s.mass, wo = s.woman ? 1 : 0, ax = 0.2 * s.shoulders * (s.span || 1) * SHW, lx = 0.095, T = wo ? FW : FM, hip = s.child ? 0 : Math.min(1, q / 0.5) * (wo ? 0.33 : 1), A = shareOf(m, /^(arm|cap|fore|hand|fin|thumb)/), gown = s.skirt === 'long';
  return laidOver(shifted(m, ([x, y, z], i) => {
    const a = A[i], sx = x < 0 ? -1 : 1, X = Math.abs(x), t = T(y); let bx = X * (1 + q * t[1]), bz = z * (1 + q * t[2]);
    if (y < 0.98) { const l = gown ? [0, 0.2, 0.2] : LM(y), f = sm(0.98, 0.86, y), o = lx * (1 + 0.2 * q); bx = lerp(bx, Math.max(Math.min(X, 0.004), o + (X - lx) * (1 + q * l[1])), f); bz = lerp(bz, z * (1 + q * l[2]), f); }   /* (a gown hangs by one measure from the hip to its hem) */
    if (hip && y < 1.12) { const h = HIPM(gown ? Math.max(y, 0.88) : y); bx *= 1 - hip * h[1]; bz *= 1 - hip * h[2]; }
    if (a > 0) { const g = 1 + q * AM(y)[1], up = sm(1.36, 1.46, y); bx = lerp(bx, ax + (X - ax) * g, a * (1 - 0.4 * up)); bz = lerp(bz, z * g, a * (1 - 0.4 * up)); }
    return [sx * bx, y, bz];
  }), s);
}
/* a look's shape alone, for people of one look to share: hand it back as `o.geo` (and the far body's, made at level
   'far', as `o.farGeo`) and buildFigure makes only the bones */
export function figureGeometry(spec = {}, level = 'B') { const f = shape(spec, LEVELS[level] || LEVELS.B), g = f.M.geometry(); g.userData.figure = { s: f.s, defs: f.defs }; return g; }
/* a thing that is worn, off the body: the figure made in that look, and only what was made under the slot's tag kept,
   standing as it stands on you (as rig.js's wornPiece does for the old body). A pair of gauntlets is brought together */
export function figurePiece(spec, slot) { const f = shape(spec, LEVELS.B), near = 0.09; return f.M.piece(slot, slot === 'hands' ? (q) => [q[0] - Math.sign(q[0]) * (f.ax - near), q[1], q[2]] : null); }

/* ---- What a person wears that is their own, laid into their body's shape, and their hair drawn in under a hat (Session 3612). actors/people.js says
   what is asked. What it is handed can be posted to a thread: numbers and arrays, no functions ---- */
/* (Session 3647: the figure's head is 12% larger and stands lower, so a hat is made 12% larger and `HAT_DY` lower: it
   sits on the head as it sat) */
export const HAT = 0.98 * 1.12, HAT_DY = -0.0165;
const HEADBONE = HUMAN_BONES.findIndex((b) => b[0] === 'head');
const onHead = (I, W, j) => { let w = 0; for (let k = j; k < j + 4; k++) if (I[k] === HEADBONE) w += W[k]; return w; };
/* a hat as rig.js's bones have it, brought down to where the figure's head is */
export function sunk(g) { const P = g.attributes.position.array, I = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array; for (let i = 0, j = 0; i < P.length; i += 3, j += 4) { const w = onHead(I, W, j); if (w > 0) P[i + 1] += HAT_DY * w; } return g; }
/* the hat's arrays after the body's. The body's is let go; the hat's is kept by whoever made it, for the same person's next shape */
function laid(g, e) {
  const n = g.attributes.position.count, out = new THREE.BufferGeometry();
  for (const k in g.attributes) { const a = g.attributes[k], b = e.at[k]; if (!b) throw new Error('what is worn has no ' + k); const T = new a.array.constructor(a.array.length + b.length); T.set(a.array); T.set(b, a.array.length); out.setAttribute(k, new THREE.BufferAttribute(T, a.itemSize, a.normalized)); }
  const ai = g.index.array, bi = e.index, I = new (n + e.at.position.length / 3 > 65535 ? Uint32Array : Uint16Array)(ai.length + bi.length); I.set(ai); for (let i = 0; i < bi.length; i++) I[ai.length + i] = bi[i] + n; out.setIndex(new THREE.BufferAttribute(I, 1)); out.userData = g.userData;
  g.dispose(); return out;
}
/* Hair under a hat (Session 3612): the figure's hair stands off the skull further than rig.js's, and came through a cap in
   flecks. `u` is the hollow of the hat, `{ c, r }`, an ellipsoid whose middle is at the brim; whatever of the head stands
   above the brim and outside it is drawn in onto it. What hangs below the brim is left as it grew. With `wrap` (a coif or a
   kerchief, `HS` times the size it was drawn for) that is everywhere but in the opening for the face, where a little shows at
   the temples, and below the ears in front (the jaw is not hair). With `kid` it is a child's: found on the grown head and
   carried over, the hat close to the head if `hug` */
function tuck(g, u) {
  const P = g.attributes.position.array, I = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array, c0 = u.c[0], c1 = u.c[1] + HAT_DY, c2 = u.c[2], r = u.r, HS = u.HS, y0 = 1.548 + HAT_DY;
  for (let i = 0, j = 0; i < P.length; i += 3, j += 4) {
    let X = P[i], y = P[i + 1], Z = P[i + 2]; if (onHead(I, W, j) < 0.9) continue;
    if (u.kid && y > 1.5) { const q = wideBack(u.kid, [X / HS, 1.56 + (y - y0) / HS, Z / HS], u.hug); X = q[0] * HS; y = y0 + (q[1] - 1.56) * HS; Z = q[2] * HS; }
    if (u.wrap) { const hx = X / HS, hy = 1.56 + (y - 1.548) / HS, hz = Z / HS; if ((hz < -0.03 && hy < 1.768 - Math.abs(hx) * 0.12) || (hy < 1.665 && hz < 0.03)) continue; } else if (y <= c1) continue;
    const dx = (X - c0) / r[0], dy = (y - c1) / r[1], dz = (Z - c2) / r[2], d = Math.hypot(dx, dy, dz); if (!(d > 1)) continue;
    let x = c0 + dx / d * r[0], h = c1 + dy / d * r[1], z = c2 + dz / d * r[2];
    if (u.kid) { const q = wideOf(u.kid, [x / HS, 1.56 + (h - y0) / HS, z / HS], u.hug); x = q[0] * HS; h = y0 + (q[1] - 1.56) * HS; z = q[2] * HS; }
    P[i] = x; P[i + 1] = h; P[i + 2] = z;
  }
}
/* a shape with its person's own things on: `over` { at: { position, … }, index } and `under` as `tuck` has it, or neither */
export const withOver = (g, o) => { if (!o) return g; if (o.under) tuck(g, o.under); return laid(g, o.over); };
