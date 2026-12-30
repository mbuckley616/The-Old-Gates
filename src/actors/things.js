/* global THREE */
// What a thing looks like by itself (Session 3622). Michael, 25 Dec 2026, at the market: "realized that all items in shop
// menus/inventory do not show up as images. I think every item needs to be shown when it's selected, like weapons are now."
// A weapon, a shield and a torch have the shape the hand holds (actors/rig.js), and what is worn has itself off a body
// (rig.js, wornPiece). Everything else the game can give you is modelled here, one row of THINGS an item.
//
// TO ADD AN ITEM: add its row to ITEMS (game/state.js) and a row here under the same id. A row is
//   { size, draw(M), up, yaw, sway, lean }
// `draw` models it out of a Form's parts, about a unit tall, its middle near the origin, its face to +Z and its top to +Y.
// Nothing else is owed: the card measures it and frames it (ui/figure.js), and the lists' small pictures are taken of the
// same shape (ui/thumbs.js). `size` is its longest measure in metres, as it would lie on the ground: read by nothing yet.
// `up` is how far above it the eye stands (an angle; 0.22), `yaw` where its turn begins, `lean` true for a long thing that
// should lie along the card's slant, and `sway` an angle for a flat one, which is turned that far to each side and back
// instead of right round, so that a page is never seen edge on. The `smoke` suite fails by name for an item with no shape.
//
// Read the item's own line first and draw what it says; no two may look alike, and a better one of a kind looks better.
// A Form gathers triangles, each corner with a colour and three numbers for what it is made of: `gloss` (glass, glaze,
// wet), `metal`, `glow`. One material draws them all, so a thing is one mesh and one draw whatever it is made of.
// `thing(id)` makes a new shape each time and the caller lets it go (mesh.geometry.dispose()): the stuff is shared.
//
// TO LAY ONE ON THE GROUND (game/drops.js keeps its own shapes for now): `const m = thing(id)`, scale it by
// `THINGS[id].size` over the longest side of its box, and hand it on as a shape of its own to throw away, as a worn piece is.
import { lambert } from '../render/shared.js';
import { rng } from '../core/util.js';
import { CLOAKS, CUT as CLOAK_CUT } from './cloaks.js';

const PI = Math.PI, TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), mix = (a, b, t) => a + (b - a) * t, sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), ease = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const bump = (x, w) => Math.exp(-(x * x) / (w * w)), turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/* a lump of noise, -1 to 1, smooth at the scale of one */
const hash = (x, y, z) => { let v = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1442695041); v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 2147483648 - 1; };
function noise(x, y, z) {
  const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), s = (t) => t * t * (3 - 2 * t), u = s(x - a), v = s(y - b), w = s(z - c), h = (i, j, k) => hash(a + i, b + j, c + k);
  return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), u), mix(h(0, 1, 0), h(1, 1, 0), u), v), mix(mix(h(0, 0, 1), h(1, 0, 1), u), mix(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
const _q = new THREE.Color(), _w = new THREE.Color(), blend = (c, hex, k) => c.lerp(_w.set(hex), sat(k));
const CORK = 0xa07a4c, TWINE = 0xb99a62, CORD = 0x3a281a, IRON = 0x474b52, SILVER = 0xb2bac6, GILT = 0xd2a23a, PAGE = 0xe6d9b8, INK = 0x2a211a, BONE = 0xe4d8b8;

class Form {
  constructor(seed) { this.p = []; this.n = []; this.c = []; this.s = []; this.m = new THREE.Matrix4(); this.R = rng('thing:' + seed); this.ink(0xffffff); }
  /* what is drawn next: its colour and its stuff. `tint(c, x, y, z, u, v)` may change the colour at a place of the part (u
     round a bar and v along it, on what `sheet` made), and hand back how much it glows there */
  ink(hex, o = {}) { this.hex = hex; this.o = { gloss: 0, metal: 0, glow: 0, jit: 0.04, crease: 0.75, tint: null, ...o }; return this; }
  metal(hex, o) { return this.ink(hex, { metal: 1, gloss: 0.5, jit: 0.02, ...o }); }
  /* everything `fn` draws, moved: where, turned how (x, then y, then z), how large */
  put(at, rot, k, fn) { const was = this.m; this.m = was.clone().multiply(new THREE.Matrix4().compose(V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot || [0, 0, 0]), 'ZYX')), Array.isArray(k) ? V(...k) : V(k || 1, k || 1, k || 1))); fn(this); this.m = was; return this; }
  /* a shape of three's, taken in: every corner's own normal is the mean of the faces that meet there within `crease` of
     its own face, so a round thing is round and an edge stays an edge */
  add(g) {
    const o = this.o, src = g.index ? g.toNonIndexed() : g, a = src.attributes.position.array, U = src.attributes.uv ? src.attributes.uv.array : null, n = a.length / 3, P = new Float32Array(n * 3), F = new Float32Array(n), at = new Map(), keys = new Float64Array(n), cos = Math.cos(o.crease), v = V(), q = _q;
    for (let i = 0; i < n; i++) { v.set(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]).applyMatrix4(this.m); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; keys[i] = ((Math.round(v.x * 2000) + 8192) * 16384 + Math.round(v.y * 2000) + 8192) * 16384 + Math.round(v.z * 2000) + 8192; }
    for (let i = 0; i < n; i += 3) {
      const j = i * 3, ux = P[j + 3] - P[j], uy = P[j + 4] - P[j + 1], uz = P[j + 5] - P[j + 2], wx = P[j + 6] - P[j], wy = P[j + 7] - P[j + 1], wz = P[j + 8] - P[j + 2], x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx, l = Math.hypot(x, y, z), f = [x, y, z, l];
      F[i] = l; for (let k = 0; k < 3; k++) { const L = at.get(keys[i + k]); if (L) L.push(f); else at.set(keys[i + k], [f]); }
      if (l < 1e-12) continue;
      const shade = 1 - o.jit * this.R();
      for (let k = 0; k < 3; k++) { const s = (i + k) * 3; this.p.push(P[s], P[s + 1], P[s + 2]); this.n.push(f, keys[i + k]); q.set(this.hex); let glow = o.glow; if (o.tint) { const r = o.tint(q, a[s], a[s + 1], a[s + 2], U ? U[(i + k) * 2] : 0, U ? U[(i + k) * 2 + 1] : 0); if (r !== undefined) glow = r; } if (glow < 0.5) { const l = q.r * 0.3 + q.g * 0.59 + q.b * 0.11; q.lerp(_w.setRGB(l, l, l), 0.16); } this.c.push(q.r * shade, q.g * shade, q.b * shade); this.s.push(o.gloss, o.metal, glow); }
    }
    /* (this part's normals, worked out now that all of its faces are known) */
    const N = this.n, from = this.done || 0, out = [];
    for (let i = from; i < N.length; i += 2) { const f = N[i], L = at.get(N[i + 1]); let x = 0, y = 0, z = 0; for (const e of L) if (e[3] > 1e-12 && (e[0] * f[0] + e[1] * f[1] + e[2] * f[2]) / (e[3] * f[3]) >= cos) { x += e[0]; y += e[1]; z += e[2]; } const l = Math.hypot(x, y, z) || 1; out.push(x / l, y / l, z / l); }
    N.length = from; for (const e of out) N.push(e); this.done = N.length;
    if (src !== g) src.dispose(); g.dispose(); return this;
  }
  /* a surface through at(u, v), u and v 0 to 1 */
  sheet(at, nu, nv) {
    const pos = [], ix = [], uv = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...at(i / nu, j / nv)); uv.push(i / nu, j / nv); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; ix.push(a, b, d, a, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return this.add(g);
  }
  /* turned on a wheel: [radius, height] from the foot up. `wob(a, y, r)` hands back the radius there */
  lathe(rows, seg = 22, wob) { const n = rows.length - 1; return this.sheet((u, v) => { const [r, y] = rows[Math.round(v * n)], a = (u === 1 ? 0 : u) * TAU, q = wob ? wob(a, y, r) : r; return [Math.sin(a) * q, y, Math.cos(a) * q]; }, seg, n); }
  /* a round bar bent through points: `r` its radius, a number or r(t); `flat` how thick it is across, against its breadth */
  tube(pts, r, o = {}) {
    const cv = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), !!o.shut, 'catmullrom', o.pull === undefined ? 0.5 : o.pull), n = o.n || pts.length * 4, fr = cv.computeFrenetFrames(n, !!o.shut), seg = o.seg || 8, R = typeof r === 'function' ? r : () => r, P = []; for (let i = 0; i <= n; i++) P.push(cv.getPointAt(i / n));
    this.sheet((u, v) => { const i = Math.round(v * n), a = (u === 1 ? 0 : u) * TAU + (o.twist || 0) * v, k = R(v, a), x = Math.cos(a) * k, y = Math.sin(a) * k * (o.flat || 1), N = fr.normals[i], B = fr.binormals[i], c = P[i]; return [c.x + N.x * x + B.x * y, c.y + N.y * x + B.y * y, c.z + N.z * x + B.z * y]; }, seg, n);
    if (!o.shut) for (const i of [0, n]) if (R(i / n, 0) > 0.002) { const N = fr.normals[i], B = fr.binormals[i], c = P[i]; this.sheet((u, v) => { const a = (u === 1 ? 0 : u) * TAU + (o.twist || 0) * i / n, k = R(i / n, a) * v, x = Math.cos(a) * k, y = Math.sin(a) * k * (o.flat || 1); return [c.x + N.x * x + B.x * y, c.y + N.y * x + B.y * y, c.z + N.z * x + B.z * y]; }, seg, 1); }
    return this;
  }
  /* a ball, pulled about: `k` its three measures, `lump` how rough and `at` how fine the roughness, `wob(p)` last */
  ball(r, at, o = {}) {
    const k = o.k || [1, 1, 1], s = o.seg || 16, d = this.R() * 50;
    return this.sheet((u, v) => { const a = (u === 1 ? 0 : u) * TAU, b = v * PI, p = [Math.sin(a) * Math.sin(b), -Math.cos(b), Math.cos(a) * Math.sin(b)], q = r * (1 + (o.lump ? o.lump * noise(p[0] * (o.fine || 2) + d, p[1] * (o.fine || 2), p[2] * (o.fine || 2)) : 0)), e = [p[0] * q * k[0], p[1] * q * k[1], p[2] * q * k[2]]; if (o.wob) o.wob(e, p); return [e[0] + at[0], e[1] + at[1], e[2] + at[2]]; }, s, Math.max(4, Math.round(s * 0.6)));
  }
  /* a stone: a ball cut flat by `cuts` planes, each edge kept */
  rock(r, at, o = {}) {
    const g = new THREE.IcosahedronGeometry(1, o.fine || 4), p = g.attributes.position, k = o.k || [1, 1, 1], P = [], q = V(); for (let i = 0; i < (o.cuts || 16); i++) { const z = this.R() * 2 - 1, a = this.R() * TAU, s = Math.sqrt(1 - z * z); P.push([V(Math.cos(a) * s, Math.sin(a) * s, z), mix(o.deep || 0.62, 0.95, this.R())]); }
    for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); for (const [n, h] of P) { const e = q.dot(n) - h; if (e > 0) q.addScaledVector(n, -e); } q.multiplyScalar(1 + (o.lump || 0) * noise(q.x * 6, q.y * 6, q.z * 6)); if (o.wob) o.wob(q); p.setXYZ(i, q.x * r * k[0] + at[0], q.y * r * k[1] + at[1], q.z * r * k[2] + at[2]); }
    return this.add(g);
  }
  /* a box with its edges taken off */
  box(w, h, d, at, b = 0.012, rot) {
    const X = w / 2, Y = h / 2, Z = d / 2, pos = [], c = (s, i) => [s[0] * (i === 0 ? X : X - b), s[1] * (i === 1 ? Y : Y - b), s[2] * (i === 2 ? Z : Z - b)], quad = (a, e, f, g) => pos.push(...a, ...e, ...f, ...a, ...f, ...g);
    for (let i = 0; i < 3; i++) for (const s of [1, -1]) { const j = (i + 1) % 3, k = (i + 2) % 3, C = (a, e) => { const v = [0, 0, 0]; v[i] = s; v[j] = a * s; v[k] = e; return c(v, i); }; quad(C(-1, -1), C(1, -1), C(1, 1), C(-1, 1)); }
    for (let i = 0; i < 3; i++) for (const s of [1, -1]) for (const t of [1, -1]) { const j = (i + 1) % 3, k = (i + 2) % 3, C = (e, f) => { const v = [0, 0, 0]; v[i] = e; v[j] = s; v[k] = t; return c(v, f); }, f = s * t > 0; quad(C(f ? -1 : 1, j), C(f ? 1 : -1, j), C(f ? 1 : -1, k), C(f ? -1 : 1, k)); }
    for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) { const v = [x, y, z], a = c(v, 0), e = c(v, 1), f = c(v, 2); if (x * y * z > 0) pos.push(...a, ...e, ...f); else pos.push(...a, ...f, ...e); }
    return this.put(at, rot, 1, () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const was = this.o.crease; this.o.crease = 0.3; this.add(g); this.o.crease = was; });
  }
  /* a flat thing cut to an outline of [x, y], `t` thick, its edges taken off by `b`, with holes */
  plate(line, t, at = [0, 0, 0], b = 0.008, holes = [], rot) {
    const path = (L, C) => { const s = new C(); L.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return s; }, s = path(line, THREE.Shape); for (const h of holes) s.holes.push(path(h, THREE.Path));
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, t - b * 2), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, steps: 1 }); g.translate(0, 0, -t / 2 + b); return this.put(at, rot, 1, () => this.add(g));
  }
  /* hairs, thorns, splinters: each [root, tip, breadth at the root] a three-sided point */
  points(list) {
    const pos = [], d = V(), s = V(), t = V();
    for (const [a, b, r] of list) { d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); s.set(d.y, d.z, d.x).cross(d).normalize(); t.crossVectors(d, s); const q = [0, 1, 2].map((i) => { const e = i * TAU / 3; return [a[0] + (s.x * Math.cos(e) + t.x * Math.sin(e)) * r, a[1] + (s.y * Math.cos(e) + t.y * Math.sin(e)) * r, a[2] + (s.z * Math.cos(e) + t.z * Math.sin(e)) * r]; }); for (let i = 0; i < 3; i++) pos.push(...q[i], ...q[(i + 1) % 3], ...b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return this.add(g);
  }
  /* a stroke of ink or a cut: a flat ribbon through points that lie on a page facing +Z, `r` half its breadth */
  stroke(pts, r) {
    const n = pts.length - 1, L = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [p, -y / l * r, x / l * r]; });
    return this.sheet((u, v) => { const [p, x, y] = L[Math.round(v * n)], e = u * 2 - 1; return [p[0] + x * e, p[1] + y * e, p[2]]; }, 1, n);
  }
  mesh(id) {
    const g = new THREE.BufferGeometry(), f = (a) => new THREE.Float32BufferAttribute(a, 3); g.setAttribute('position', f(this.p)); g.setAttribute('normal', f(this.n)); g.setAttribute('color', f(this.c)); g.setAttribute('aStuff', f(this.s));
    const m = new THREE.Mesh(g, stuff()); m.userData.kind = id; m.userData.own = true; return m;
  }
}
/* the one material. Metal takes a made-up sky (pale over, a dark line at the eye's height, a warm floor under) turned to
   its own colour; gloss is the lamp's own small light and a pale rim; glow is the colour itself, kept at one or under,
   so that nothing here can bloom */
let _stuff = null;
const stuff = () => _stuff || (_stuff = lambert({ vertexColors: true, side: THREE.DoubleSide }, { key: 'thing', vpars: 'attribute vec3 aStuff; varying vec3 vStuff;', vmain: 'vStuff = aStuff;', fpars: 'varying vec3 vStuff;', flight: /* glsl */`
{ vec3 Vt = normalize(vViewPosition), Rt = reflect(-Vt, normal), base = diffuseColor.rgb;
  float upT = Rt.y, lampT = max(dot(Rt, normalize(vec3(-0.5, 0.62, 0.6))), 0.0), rimT = pow(max(1.0 - max(dot(normal, Vt), 0.0), 0.0), 3.0);
  float skyT = 0.1 + 0.72 * smoothstep(0.0, 0.6, upT) + 0.34 * smoothstep(-0.05, -0.8, upT) + 2.2 * pow(lampT, 18.0);
  outgoingLight = mix(outgoingLight, base * (skyT * 0.95 + 0.12) + outgoingLight * 0.25, vStuff.y);
  outgoingLight += vec3(1.0, 0.97, 0.9) * vStuff.x * (1.5 * pow(lampT, 60.0) + 0.22 * pow(lampT, 8.0) + 0.3 * rimT * (0.4 + 0.6 * max(upT, 0.0)));
  outgoingLight = mix(outgoingLight, min(base * 1.05, vec3(1.0)), clamp(vStuff.z, 0.0, 1.0)); }
` }));

// ---------------------------------------------------------------- what several of them share
/* a cord in a loop from a point, up and round: what a charm hangs by */
function cord(M, y, hex = CORD, w = 0.2, top = 0.55) { M.ink(hex, { jit: 0.1 }).tube([[0.012, y, 0], [w * 0.62, y + top * 0.4, 0.01], [w * 0.95, y + top * 0.78, 0], [w * 0.35, y + top, -0.02], [-w * 0.4, y + top * 0.98, 0.01], [-w, y + top * 0.72, 0], [-w * 0.58, y + top * 0.36, -0.01], [-0.012, y, 0]], 0.014, { n: 44, seg: 6 }); M.ball(0.032, [0, y + 0.01, 0], { seg: 8, k: [1, 0.8, 1] }); return M; }
/* a few turns of twine about the y axis, and its knot with two ends */
function tie(M, y, r, turns = 4, hex = TWINE, w = 0.013, kz = 1) {
  M.ink(hex, { jit: 0.12 }); for (let i = 0; i < turns; i++) { const h = y + (i - (turns - 1) / 2) * w * 1.75, d = (i % 2 - 0.5) * 0.02; M.tube(Array.from({ length: 10 }, (_, k) => { const a = k / 10 * TAU; return [Math.sin(a) * r, h + d * Math.sin(a + i), Math.cos(a) * r * kz]; }), w, { shut: true, n: 22, seg: 5 }); }
  const z = r * kz + w * 0.6; M.ball(w * 1.9, [0.01, y, z], { seg: 8 }); M.tube([[0.01, y, z], [0.05, y - 0.03, z + 0.03], [0.07, y - 0.11, z + 0.015]], w * 0.72, { seg: 5 }).tube([[0.01, y, z], [-0.04, y - 0.02, z + 0.03], [-0.045, y - 0.09, z + 0.025]], w * 0.72, { seg: 5 }); return M;
}
/* a leaf from a root along a direction: `l` long, `w` broad, drooping by `d`, folded a little down its middle */
/* a paper tag with a line or two of writing, torn down its middle: the halves of it given (−1, 1), and if it is both of them the string that ties them (Session 3962) */
function paperTag(M, halves) {
  const both = halves.length > 1;
  for (const s of halves) { M.ink(0xe2d6b8, { jit: 0.05 }).box(0.36, 0.5, 0.02, [s * 0.2, -0.06, 0], 0.012); for (let i = 0; i < 5; i++) M.box(0.05 + 0.03 * Math.sin(i * 2.7 + s), 0.1, 0.02, [s * 0.012, 0.14 - i * 0.1, 0], 0.004, [0, 0, 0.3 * Math.sin(i * 1.9)]); M.ink(0x3a3028, { jit: 0.05 }); for (const [y, w] of [[0.05, 0.22], [-0.05, 0.26], [-0.16, 0.16]]) M.box(w, 0.016, 0.006, [s * 0.2, y, 0.012], 0.002, [0, 0, 0.02 * s]); }
  M.ink(0xa89468, { jit: 0.1 }); if (both) M.tube([[-0.42, -0.02, 0], [0, -0.03, 0.03], [0.42, -0.02, 0], [0, -0.01, -0.03], [-0.42, -0.02, 0]], 0.012, { n: 30, seg: 6 }).tube([[0, 0.22, 0.03], [0.02, -0.02, 0.035], [0, -0.34, 0.03], [0, -0.02, -0.03], [0, 0.22, 0.03]], 0.012, { n: 30, seg: 6 });
  else { const s = halves[0]; M.tube([[s * 0.2, 0.16, 0.02], [s * 0.26, 0.34, 0.02], [s * 0.2, 0.52, 0], [s * 0.14, 0.34, -0.02], [s * 0.2, 0.16, -0.02]], 0.012, { n: 30, seg: 6 }); }
}
function leaf(M, at, yaw, pitch, l, w, d = 0.2, o = {}) {
  const c = Math.cos(yaw), s = Math.sin(yaw), hex = M.hex, was = M.o; M.ink(hex, { ...was, tint: o.vein ? (q, x, y, z) => { const u = (x - at[0]) * c - (z - at[2]) * s; blend(q, o.vein, bump(u, 0.006 + w * 0.05)); } : was.tint });
  M.sheet((u, v) => { const e = u * 2 - 1, k = Math.pow(Math.sin(PI * Math.pow(v, o.fat || 0.75)), 0.8) * w + 0.004, x = e * k, up = Math.sin(pitch) * v * l - d * v * v * l + Math.abs(e) * k * 0.35, f = Math.cos(pitch) * v * l * (1 - 0.15 * d * v) + 0.02 * noise(v * 6, e * 2, yaw * 9); return [at[0] + x * c + f * s, at[1] + up, at[2] - x * s + f * c]; }, 4, 8); M.ink(hex, was); return M;
}
/* a hide laid open: its outline is a radius by bearing (legs, neck and tail are lumps of it), hung with a slack bend.
   `hair` tufts lie over it, all combed to the tail */
const LEG = [0.72, -0.72, PI - 0.62, PI + 0.62];
function hide(M, o) {
  const R = M.R, edge = (a) => { let r = 0.36 + 0.02 * noise(a * 3.1, 5, 1); for (const l of LEG) r += o.leg * bump(turn(a - l), o.thin || 0.15); r += (o.neck || 0.12) * bump(turn(a), 0.24) + (o.tail || 0) * bump(turn(a - PI), 0.07); return r * (1 + 0.035 * noise(a * 9, 2, 7)); };
  const at = (a, k) => { const r = edge(a) * k, x = Math.sin(a) * r, y = Math.cos(a) * r * 1.12; return [x * 0.94, y, -0.62 * x * x - 0.1 * y * y + 0.03 * noise(x * 6, y * 6, 3) + 0.05 * noise(x * 2.4 + 9, y * 2.4, 1)]; };
  M.ink(o.back, { jit: 0.05 }).sheet((u, v) => { const p = at((u === 1 ? 0 : u) * TAU, v); p[2] -= 0.022 * (1 - v * v) + 0.004; return p; }, 72, 8);
  M.ink(o.hex, { jit: 0.06, tint: (c, x, y) => o.tint && o.tint(c, x, y) }).sheet((u, v) => at((u === 1 ? 0 : u) * TAU, v), 96, 24);
  if (o.hair) { const L = []; for (let i = 0; i < o.hair; i++) { const a = R() * TAU, k = Math.sqrt(R()) * 1.0, p = at(a, k), l = o.long * mix(0.7, 1.3, R()), sp = (R() - 0.5) * 0.5; L.push([[p[0], p[1], p[2] - 0.004], [p[0] + (p[0] * 0.35 + sp * 0.12) * l * 3, p[1] - l * 0.85 + p[1] * 0.12, p[2] + l * mix(0.18, 0.42, R())], l * 0.17]); } M.ink(o.hex, { jit: 0.32, tint: (c, x, y) => o.tint && o.tint(c, x, y) }).points(L); }
  return at;
}
/* a horn, a tusk, a tooth: a tapering curve with rings of growth */
const cone = (r, end = 0.004, p = 0.8) => (t) => Math.max(end, r * Math.pow(1 - t, p));
/* a bound book standing a little open to the eye: `w`, `h`, `d` its breadth, height and thickness; its spine at -X */
function book(M, w, h, d, cover, o = {}) {
  const t = 0.022, leather = { gloss: o.gloss || 0.12, jit: 0.05, tint: (c, x, y, z) => { c.multiplyScalar(0.9 + 0.16 * noise(x * 9, y * 9, z * 9)); if (o.worn) blend(c, o.worn, 0.55 * ease(0.86, 1, Math.max(Math.abs(x) / (w / 2), Math.abs(y) / (h / 2)))); } };
  M.ink(PAGE, { jit: 0.02, tint: (c, x, y, z) => c.multiplyScalar(0.8 + 0.2 * Math.abs(Math.sin(z * 190))) }).box(w - 0.05, h - 0.05, d - t, [0.01, 0, 0], 0.004);
  M.ink(cover, leather).box(w, h, t, [0, 0, d / 2], 0.007).box(w, h, t, [0, 0, -d / 2], 0.007);
  M.put([-w / 2, 0, 0], null, 1, () => M.sheet((u, v) => { const a = (u - 0.5) * PI; return [-Math.cos(a) * d * 0.28 + 0.004, (v - 0.5) * h, Math.sin(a) * (d / 2 + t / 2)]; }, 10, 1));
  for (let i = 0; i < (o.bands || 0); i++) { const y = ((i + 0.5) / o.bands - 0.5) * h * 0.86; M.put([-w / 2, y, 0], null, 1, () => M.sheet((u, v) => { const a = (u - 0.5) * PI, e = 0.012 * Math.sin(v * PI); return [-Math.cos(a) * (d * 0.28 + e) + 0.004, (v - 0.5) * 0.035, Math.sin(a) * (d / 2 + t / 2 + e * 0.3)]; }, 10, 4)); }
  return M;
}
/* lines of a hand, on a page that stands at z: `n` lines from `y` down, between two margins */
function writing(M, x0, x1, y, step, n, z, hex = INK, r = 0.0042) { M.ink(hex, { jit: 0.3 }); for (let i = 0; i < n; i++) { let x = x0; const end = i === n - 1 ? mix(x0, x1, 0.55) : x1; while (x < end - 0.02) { const l = Math.min(end - x, 0.03 + M.R() * 0.075), k = Math.max(2, Math.round(l / 0.014)), h = y - i * step; M.stroke(Array.from({ length: k + 1 }, (_, j) => { const q = x + l * j / k; return [q, h + (j % 2 ? 0.009 : -0.005) * mix(0.5, 1.4, M.R()), z(q, h)]; }), r); x += l + 0.02; } } return M; }

// ---------------------------------------------------------------- what is worn, as a thing that lies on a counter (a piece cut from a body
// was a mannequin's: a cuff with a gap and then a hand, a ball for a knee). In the colours of its row's look (game/state.js)
/* a ring round a limb: half breadth, height, half depth; `k` squares it a little */
const ring = (a, x, y, z, w, d, k = 0.85) => { const c = Math.cos(a), n = Math.sin(a); return [x + Math.sign(n) * Math.pow(Math.abs(n), k) * w, y, z + Math.sign(c) * Math.pow(Math.abs(c), k) * d]; };
const along = (rows, t) => { const f = t * (rows.length - 1), i = Math.min(rows.length - 2, Math.floor(f)), k = ease(0, 1, f - i); return rows[i].map((a, j) => mix(a, rows[i + 1][j], k)); };
/* a pair of gloves, their backs to the eye and leaning apart. `row` [half breadth, height, half depth] from the cuff's
   mouth to the knuckles; `plate` a second colour laid over the hand and each finger in lames; `fold` a turned cuff's */
function gloves(M, o) {
  const st = o.steel ? { metal: 1, gloss: 0.45, jit: 0.02 } : { gloss: 0.1, jit: 0.05, tint: (c, x, y, z) => c.multiplyScalar(0.86 + 0.22 * noise(x * 11, y * 11, z * 11)) }, over = o.steel ? st : { ...st, jit: 0.03 };
  const row = [[o.mouth, -0.5, o.mouth * 0.8], [o.mouth * 0.9, -0.38, o.mouth * 0.72], [0.125, -0.17, 0.1], [0.108, -0.08, 0.078], [0.142, 0.03, 0.074], [0.155, 0.13, 0.064], [0.146, 0.2, 0.05], [0.12, 0.225, 0.03]];
  const at = (u, v, more = 0) => { const [w, y, d] = along(row, v); return ring((u === 1 ? 0 : u) * TAU, 0, y, 0, w + more, d + more); };
  const F = [[-0.112, 0.18, 0.2, -0.1], [-0.04, 0.2, 0.26, -0.03], [0.034, 0.2, 0.245, 0.03], [0.104, 0.18, 0.18, 0.12]];
  const one = () => {
    M.ink(o.hex, st).sheet(at, 26, 24); M.ink(0x17130f).sheet((u, v) => { const p = at(u, 0); return [p[0] * (0.96 - 0.96 * v), p[1] + 0.05 * v, p[2] * (0.96 - 0.96 * v)]; }, 20, 2);
    const lame = o.plate ? (t) => 0.043 * (1 + 0.16 * (1 - (t * 3.2) % 1)) * (t > 0.86 ? Math.sqrt(1 - ((t - 0.86) / 0.145) ** 2) : 1) : (t) => 0.041 * (t > 0.8 ? Math.sqrt(1.001 - ((t - 0.8) / 0.2) ** 2) : 1);
    M.ink(o.plate || o.hex, over); for (const [x, y, l, a] of F) M.tube([[x, y - 0.05, 0.004], [x + a * l * 0.5, y + l * 0.5, 0.012], [x + a * l, y + l, -0.014]], lame, { n: o.plate ? 26 : 12, seg: 10 });
    M.tube([[0.1, 0.0, 0.015], [0.19, 0.075, 0.035], [0.225, 0.185, 0.03]], (t) => lame(t) * 1.12, { n: o.plate ? 22 : 10, seg: 10 });
    /* three lames over the back of the hand, each lapping the next */
    if (o.plate) { for (let i = 0; i < 3; i++) M.sheet((u, v) => { const a = (u - 0.5) * PI * 0.92, h = 0.0 + i * 0.075 + v * 0.088, [w, , d] = along(row, mix(0.5, 0.86, (h + 0.02) / 0.27)); return ring(a, 0, h, 0, w + 0.012 - v * 0.006, d + 0.022 - v * 0.014); }, 16, 3); M.sheet((u, v) => at(u, 0.02 + v * 0.05, 0.012), 26, 1); }
    else { M.ink(o.dark, { jit: 0.1 }); for (const x of [-0.075, 0, 0.07]) M.tube([[x * 1.05, 0.15, 0.062], [x * 0.9, 0.08, 0.074], [x * 0.75, 0.02, 0.079]], 0.006, { seg: 5 }); }
    if (o.knap) for (let i = 0; i < 3; i++) { const p = at(0.0, 0.04 + i * 0.14, -0.01); splint(M, o.knap, p, [p[0] + 0.07, p[1] - 0.15, p[2] + 0.02], 0.036 - i * 0.004); }
    if (o.fold) M.ink(o.fold, { jit: 0.06, tint: (c, x, y, z) => c.multiplyScalar(0.84 + 0.26 * noise(x * 14, y * 14, z * 14)) }).sheet((u, v) => { const p = at(u, v * 0.19, 0.022 + 0.012 * Math.sin(v * PI)); p[1] -= 0.012 * Math.sin(u * TAU * 3); return p; }, 30, 5).sheet((u, v) => at(u, 0.19, 0.022 * (1 - v)), 30, 1).sheet((u, v) => { const p = at(u, 0, 0.022 * (1 - v)); p[1] -= 0.012 * Math.sin(u * TAU * 3) * (1 - v); return p; }, 30, 1);
    if (o.strap) { M.ink(o.strap, { gloss: 0.2 }).sheet((u, v) => at(u, 0.38 + v * 0.055, 0.012), 24, 1); M.metal(o.steel ? GILT : 0x8a7a58).box(0.05, 0.05, 0.014, [0.02, -0.15, 0.115], 0.005); }
    if (o.studs) { M.metal(o.studs); for (const h of [0.035, 0.15]) for (let i = 0; i < 9; i++) { const p = at((i - 4) / 26, h, 0.012); M.ball(0.011, p, { seg: 6 }); } }
  };
  M.put([-0.2, -0.02, -0.07], [0, 0.14, 0.2], 1, one); M.put([0.2, 0.0, 0.07], [0, 0.14, -0.2], [-1, 1, 1], one);
}
/* a pair of boots standing, their toes to the right and the far one a little ahead. `plate` a shell down the shin with
   a cop over the knee and lames over the foot; `fold` a turned top */
function boots(M, o) {
  const lea = { gloss: 0.18, jit: 0.05, tint: (c, x, y, z) => c.multiplyScalar(0.84 + 0.24 * noise(x * 9, y * 9, z * 9)) }, st = o.steel ? { metal: 1, gloss: 0.45, jit: 0.02 } : { gloss: 0.35, jit: 0.04, tint: (c, x, y, z) => c.multiplyScalar(0.88 + 0.2 * noise(x * 8, y * 8, z * 8)) };
  /* the shaft, from its mouth down: where its middle is, half breadth to the toe, height, half breadth across */
  const row = [[-0.1, 0.155, 0.4, 0.145], [-0.105, 0.16, 0.26, 0.148], [-0.11, 0.142, 0.08, 0.128], [-0.105, 0.112, -0.12, 0.098], [-0.1, 0.108, -0.24, 0.09], [-0.075, 0.13, -0.33, 0.094], [-0.06, 0.15, -0.4, 0.1]];
  const at = (u, v, more = 0) => { const [x, w, y, d] = along(row, v), a = (u === 1 ? 0 : u) * TAU, crumple = o.plate ? 0 : 0.006 * Math.sin(v * 38) * ease(0.45, 0.6, v) * ease(1, 0.85, v); return [x + Math.sin(a) * (w + more + crumple), y, Math.cos(a) * (d + more + crumple)]; };
  /* the foot: a loaf from heel to toe, flat under */
  const foot = (more = 0, a0 = 0, a1 = 1, step = 0) => (u, v) => { const k = mix(a0, a1, v), x = mix(-0.215, 0.4, k), round = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (k - 0.72) / 0.28), 2))) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (0.16 - k) / 0.16), 2) * 0.75)), w = (0.088 + 0.028 * bump(k - 0.68, 0.22)) * mix(0.25, 1, round), h = (mix(0.2, 0.105, ease(0.3, 0.85, k)) * mix(0.35, 1, round)) + (step ? step * (1 - (k * 9) % 1) : 0), a = u * PI, c = Math.cos(a), n = Math.sin(a); return [x, -0.465 + Math.pow(n, 0.75) * (h + more), Math.sign(c) * Math.pow(Math.abs(c), 0.6) * (w + more)]; };
  const sole = Array.from({ length: 28 }, (_, i) => { const a = i / 28 * TAU, k = 0.5 - Math.cos(a) * 0.5, f = foot(0.012)(a < PI ? 0 : 1, k); return [f[0], f[2]]; });
  const one = () => {
    M.ink(o.boot || o.hex, lea).sheet((u, v) => at(u, v), 28, 40).sheet(foot(), 20, 26);
    M.ink(0x16110d).sheet((u, v) => { const p = at(u, 0); return [mix(p[0], -0.1, v), p[1] - 0.06 * v, p[2] * (1 - v)]; }, 20, 2);
    M.ink(0x1d1611, { gloss: 0.2 }).plate(sole, 0.034, [0, -0.476, 0], 0.005, [], [PI / 2, 0, 0]).box(0.16, 0.05, 0.17, [-0.125, -0.505, 0], 0.01);
    if (o.plate) {
      M.ink(o.plate, st).sheet((u, v) => at(0.25 + (u - 0.5) * 0.6, mix(0.12, 0.66, v), 0.02 + (o.keel || 0) * bump(u - 0.5, 0.06)), 24, 12);
      if (o.steel) M.sheet(foot(0.012, 0.36, 0.995, 0.02), 18, 34); else M.sheet(foot(0.01, 0.42, 0.72), 18, 8);
      M.ink(o.trim, st); for (const h of [0.12, 0.65]) M.sheet((u, v) => at(0.25 + (u - 0.5) * 0.62, h + v * 0.035, 0.031), 22, 1);
      /* the cop: a cap over the knee, and its rim */
      M.ink(o.cop || o.plate, st).put([0.022, 0.335, 0], [0, 0, 0.06], 1, () => { M.sheet((u, v) => { const a = u * TAU, b = v * PI * 0.5; return [Math.cos(b) * 0.082, Math.cos(a) * Math.sin(b) * 0.115, Math.sin(a) * Math.sin(b) * 0.142]; }, 24, 8); M.ink(o.trim, st).tube(Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU; return [0, Math.cos(a) * 0.115, Math.sin(a) * 0.142]; }), 0.011, { shut: 1, seg: 6 }); });
      if (o.knap) { splint(M, o.knap, [0.07, 0.36, 0], [0.16, 0.6, 0.01], 0.055); splint(M, o.knap, [0.04, 0.2, 0.1], [0.09, 0.42, 0.17], 0.036); }
      M.ink(0x2a1d13, { gloss: 0.2 }); for (const h of [0.26, 0.54]) M.sheet((u, v) => at(0.55 + u * 0.4, h + v * 0.045, 0.01), 14, 1);
    }
    if (o.fold) {
      const f = { jit: 0.06, tint: (c, x, y, z) => c.multiplyScalar(0.84 + 0.26 * noise(x * 13, y * 13, z * 13)) }, h = (u, v, m) => { const p = at(u, v, m); p[1] -= 0.012 * Math.sin(u * TAU * 3 + 1) * v * 6; return p; };
      M.ink(o.fold, f).sheet((u, v) => h(u, v * 0.17, 0.02 + 0.014 * Math.sin(v * PI)), 32, 5).sheet((u, v) => h(u, 0.17, 0.02 * (1 - v)), 32, 1).sheet((u, v) => h(u, 0, 0.02 * (1 - v)), 32, 1);
      M.ink(o.fold, { gloss: 0.2 }).sheet((u, v) => at(u, 0.7 + v * 0.05, 0.012), 28, 1); M.metal(0x9a8458).box(0.045, 0.05, 0.014, [-0.06, -0.255, 0.112], 0.005);
    }
  };
  M.put([0.08, 0.035, -0.17], [0, 0.1, 0], 1, one); M.put([-0.08, -0.02, 0.15], [0, -0.08, 0], 1, one);
}
/* a shirt or a coat hung open to be looked at: `hem` how low, `flare` how wide there, `arm` how long its sleeves are (none
   for 0), `cloth` the stuff, `sleeve` the sleeves'. `skin(e, v)` pushes the cloth out where it is quilted, ringed or creased */
function shirt(M, o) {
  const top = 0.44, H = (e, v, back) => { const s = top - 0.1 * Math.pow(Math.abs(e), 1.5) - (Math.abs(e) < 0.42 ? (back ? 0.025 : o.neck || 0.1) * Math.sqrt(1 - (e / 0.42) ** 2) : 0); return mix(o.hem, s, v); };
  const W = (v) => { const y = mix(o.hem, top, v); return mix(0.265, 0.212, ease(0.4, 0.05, y)) + (o.flare || 0) * ease(0.02, -0.5, y); }, puff = (e) => Math.pow(Math.max(0, 1 - Math.abs(e) ** 2.4), 0.5);
  const at = (back, bare) => (u, v) => { const e = u * 2 - 1, y = H(e, v, back), d = (0.13 + 0.05 * (o.flare || 0) * 5 * ease(0.0, -0.5, y)) * puff(e), fold = 0.014 * Math.sin(e * 13 + 1) * ease(0.0, -0.45, y); return [e * W(v) * (v > 0.86 ? mix(1, 0.93, ease(0.86, 1, v)) : 1), y, (back ? -1 : 1) * (d + fold + (o.skin && !back && !bare ? o.skin(u, v) : 0))]; };
  const g = o.grid || [40, 48];
  if (o.arm) for (const s of [-1, 1]) {
    const L = o.arm, P = [[s * 0.17, 0.3, 0], [s * 0.255, 0.23, 0.01], [s * (0.27 + L * 0.16), 0.3 - L * 0.5, 0.03], [s * (0.27 + L * 0.22), 0.3 - L, 0.075]], r = (t) => mix(0.1, o.wrist || 0.07, t) * (1 + (o.crease || 0) * Math.sin(t * 26) * bump(t - 0.55, 0.25));
    M.ink(o.sleeve || o.hex, o.armStuff || o.cloth).tube(P, r, { n: o.armN || 30, seg: o.armSeg || 16, flat: 0.86 });
    if (o.cuff) M.ink(o.cuff, o.cuffStuff || o.cloth).tube(P.slice(-2).map((p, i) => (i ? p.map((q, j) => q + (q - P[2][j]) * 0.015) : p.map((q, j) => mix(q, P[3][j], 0.45)))), (t) => (o.wrist || 0.07) + mix(-0.004, 0.018, ease(0, 0.25, t)), { n: 10, seg: 16, flat: 0.9 });
    if (o.cap) for (let i = 0; i < (o.caps || 1); i++) M.ink(o.cap, o.capStuff || o.cloth).ball(0.115 - i * 0.004, [s * (0.225 + i * 0.03), 0.3 - i * 0.05, 0.005], { k: [0.92, 0.62, 1.08], seg: 18 });
  }
  M.ink(o.hex, o.cloth).sheet(at(false), ...g).sheet(at(true), 24, 18);
  M.ink(0x1c1712).sheet((u, v) => { const p = at(true)(u, 1), q = at(false)(u, 1); return [mix(p[0], q[0], v) * 0.985, mix(p[1], q[1], v) - 0.02, mix(p[2], q[2], v) * 0.96]; }, 30, 3).sheet((u, v) => { const p = at(true)(u, 0.02), q = at(false)(u, 0.02); return [mix(p[0], q[0], v) * 0.98, p[1], mix(p[2], q[2], v) * 0.95]; }, 30, 3);
  /* bands: about the neck, round the hem, down the front, and a belt */
  const F = at(false, true), B = at(true), lie = (u, v, m) => { const p = F(u, v); p[2] += m; return p; };
  if (o.trim) { M.ink(o.trim, o.trimStuff || o.cloth); M.sheet((u, v) => { const p = lie(mix(0.275, 0.725, u), 1 - v * 0.05, 0.01); return p; }, 24, 2); M.sheet((u, v) => { const p = F(u, v * 0.045); p[2] += 0.009; p[0] *= 1.015; return p; }, 40, 1).sheet((u, v) => { const p = B(u, v * 0.045); p[2] -= 0.009; p[0] *= 1.015; return p; }, 24, 1); }
  if (o.belt) { const y = o.beltAt === undefined ? 0.02 : o.beltAt, vb = (y - 0.022 - o.hem) / (0.42 - o.hem), dv = 0.05 / (0.42 - o.hem); M.ink(o.belt, { gloss: 0.25, jit: 0.03 }).sheet((u, v) => { const p = F(u, vb); return [p[0] * 1.03, y - 0.024 + v * 0.05, p[2] + 0.014]; }, 40, 2).sheet((u, v) => { const p = B(u, vb); return [p[0] * 1.03, y - 0.024 + v * 0.05, p[2] - 0.014]; }, 24, 1); if (o.cord) return { lie, F };   /* (a cord has no buckle; Session 3635) */ M.metal(o.buckle || GILT).box(0.075, 0.075, 0.018, [0, y, 0.158], 0.006); M.ink(o.belt).box(0.04, 0.04, 0.022, [0, y, 0.158], 0.004); M.ink(o.belt, { gloss: 0.25 }).sheet((u, v) => [0.045 + 0.03 * v + (u - 0.5) * 0.042, y - 0.18 * v, 0.158 + 0.02 * Math.sin(v * 3)], 2, 6); }
  return { lie, F };
}

/* a cloak hung from a peg: gathered at the neck, widening as it falls, in a few soft folds */
const CLOAK_THINGS = { blue_cloak: 'blue', sack_cape: 'sack', hide_cloak: 'hide', striped_cloak: 'striped', check_cloak: 'check', fur_cloak: 'fur', crimson_cloak: 'crimson', sea_cloak: 'sea', moth_cloak: 'moth', feather_cloak: 'feather', ember_cloak: 'ember', rings_cloak: 'rings' };
function hungCloak(kind) {
  const k = CLOAKS[kind], L = k.len, cut = CLOAK_CUT[k.hem] || CLOAK_CUT.straight;
  return { size: Math.max(0.5, L * 0.62), up: 0.08, yaw: 0.2, sway: 0.7, draw(M) {
    const W = (v) => mix(0.11, 0.24, Math.pow(v, 0.6)), at = (u, v) => { const e = u * 2 - 1, y = v * cut(u) * L; return [e * W(v), L / 2 - y, 0.03 * Math.sin(e * 7.5) * v + 0.02 * (1 - e * e)]; };
    const stuff = { jit: 0.02, gloss: kind === 'hide' ? 0.3 : 0, tint: (c, x, y) => { const v = Math.min(1, Math.max(0, (L / 2 - y) / L)), u = Math.min(1, Math.max(0, x / W(v) / 2 + 0.5)); c.copy(k.paint((k.rings ? 9 : u - 0.5) * 0.38 /* (its rings are laid on it below, whole; Session 3859) */, v * L, u, v, v > 0.985)).multiplyScalar(0.86 + 0.2 * noise(x * 9, y * 9, 0)); } };
    M.ink(0xffffff, stuff).sheet(at, 18, 26);
    if (k.rings) { M.ink(0xe9dfc0, { jit: 0.05 }); for (const [rx, ry, r] of k.rings) M.sheet((a, w) => { const t = (a === 1 ? 0 : a) * TAU, R = r - 0.022 * w, y = ry + Math.sin(t) * R, u = Math.min(1, Math.max(0, (rx * (0.62 + 0.38 * y / L) + Math.cos(t) * R) / 0.38 + 0.5)), p = at(u, Math.min(1, y / (cut(u) * L))); p[2] += 0.004; return p; }, 40, 2); }
    M.ink(0x2a2018, { jit: 0.03 }).sheet((u, v) => { const p = at(u, 0.02 * v); p[2] -= 0.012; return p; }, 8, 1);
    if (k.collar) { M.ink(k.collar, { jit: 0.3 }); for (let i = 0; i < 7; i++) { const e = i / 6 * 2 - 1; M.ball(0.05, [e * 0.11, L / 2 - 0.01 - 0.03 * e * e, 0.03], { k: [1.2, 0.8, 1], seg: 7 }); } }
    M.metal(0x8d8468).ball(0.016, [0, L / 2 + 0.012, 0.03], { seg: 8 });
  } };
}

/* THE METALS (Session 3950): a cuirass and a helm as they stand on a counter, in the colours of their rows (game/metals.js) */
function cuirass(M, o) {
  const st = { metal: 1, gloss: 0.5, jit: 0.015, crease: 0.4 }, g = (v, w) => Math.exp(-((v / w) ** 2));
  const { lie } = shirt(M, { hem: -0.3, flare: 0.02 + 0.06 * ((o.k || 1) - 1), arm: 0, neck: 0.12, hex: o.hex, cloth: st, grid: [48, 60], trim: o.trim, trimStuff: st, skin: (u, v) => { const x = Math.abs(u * 2 - 1); return o.muscle ? 0.034 * g(x - 0.36, 0.26) * g(v - 0.7, 0.13) - 0.016 * g(x, 0.05) * ease(0.85, 0.75, v) - 0.012 * ease(0.42, 0.3, x) * (g(v - 0.44, 0.025) + g(v - 0.28, 0.025) + g(v - 0.12, 0.025)) : 0.06 * g(x, 0.16) * ease(0.98, 0.8, v) + (v > 0.42 ? 0.022 : 0); } });
  for (const s of [-1, 1]) for (let i = 0; i < (o.muscle ? 2 : 3); i++) M.metal(i % 2 ? o.trim : o.hex, st).ball(0.13 * (o.k || 1) - i * 0.006, [s * (0.225 + i * 0.026), 0.31 - i * 0.055, 0], { k: [0.95, 0.6, 1.1], seg: 20 });
  if (o.muscle) for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.062, z = 0.15 * Math.sqrt(Math.max(0.1, 1 - (x / 0.3) ** 2)); M.ink(i % 2 ? o.strip : o.strip2, { gloss: 0.15, jit: 0.04 }).box(0.054, 0.24, 0.018, [x, -0.42, z], 0.005); M.metal(o.hex).ball(0.013, [x, -0.5, z + 0.012], { seg: 7 }); }
  else for (let i = 0; i < 3; i++) for (const lip of [0, 1]) M.metal(lip ? o.trim : o.hex, st).sheet((u, v0) => { const v = lip ? 0.84 + 0.16 * v0 : v0, e = (u * 2 - 1) * 0.98, w = 0.282 + (i + v) * 0.018 - i * 0.01; return [e * w, -0.27 - (i + v) * 0.075, (0.13 + (i + v) * 0.012 - i * 0.008) * Math.sqrt(1 - e * e) + 0.026 + lip * 0.004]; }, 30, 2);
  if (o.knap) for (const s of [-1, 1]) for (const [x, y, X, Y, z, Z, r] of [[0.25, 0.38, 0.44, 0.62, 0, 0.03, 0.055], [0.2, 0.39, 0.28, 0.58, -0.08, -0.14, 0.045], [0.21, 0.38, 0.3, 0.55, 0.09, 0.15, 0.045]]) splint(M, o.knap, [s * x, y, z], [s * X, Y, Z], r);
  if (o.mark) { M.metal(o.mark, st); for (const s of [-1, 1]) M.sheet((u, v) => { const p = lie(0.5 + s * mix(0.2, 0.0, v), mix(0.86, 0.6, v * v) + u * 0.035, 0.012); p[2] += 0.05 * ease(0.4, 1, v) + 0.022; return p; }, 2, 16); const c = lie(0.5, 0.61, 0.092); M.ball(0.034, c, { k: [0.8, 1.1, 0.5], seg: 12 }); }
}
function metalHelm(M, o) {
  const st = { metal: 1, gloss: 0.55, jit: 0.015 }, dome = [[0.31, -0.06], [0.315, 0.04], [0.3, 0.15], [0.255, 0.25], [0.18, 0.325], [0.09, 0.365], [0.001, 0.375]];
  M.put([0, -0.04, 0], [0, 0, 0], [0.92, 1, 1.06], () => {
    M.metal(o.hex, st).lathe(dome, 44); M.ink(0x15130f).lathe([[0.296, -0.06], [0.28, 0.08], [0.18, 0.24], [0.001, 0.31]], 26); M.metal(o.band, st).lathe([[0.312, -0.05], [0.328, -0.04], [0.33, 0.03], [0.316, 0.04]], 44);
    /* its cheeks and nape: they nearly meet over the mouth, or stop short of the face */
    const open = o.great ? 0.16 : 0.62, end = PI * (o.great ? 1 : 0.62), low = o.great ? 0.4 : 0.31;
    for (const s of [-1, 1]) for (const r of [0.316, 0.302]) { M.ink(r > 0.31 ? o.hex : 0x15130f, r > 0.31 ? st : {}); M.sheet((u, v) => { const a = s * mix(open + (o.great ? 0.12 * bump(v - 0.3, 0.2) + 0.03 : 0.3 * (1 - v)), end, u), q = r - 0.05 * v * v; return [Math.sin(a) * q, -0.04 - v * mix(low, low * 0.55, ease(0.15, 1, u)), Math.cos(a) * q]; }, 26, 10); }
    if (o.crest !== undefined) { const L = [], n = 26, r0 = 0.36, hi = o.great ? 0.055 : 0.2, a0 = o.great ? 0.35 : 0.1, a1 = PI * (o.great ? 0.85 : 1.08); for (let i = 0; i <= n; i++) { const a = mix(a0, a1, i / n), r = r0 + hi * Math.pow(Math.sin(PI * mix(0.12, 0.92, i / n)), 0.6); L.push([Math.cos(a) * r, Math.sin(a) * r]); } for (let i = n; i >= 0; i--) { const a = mix(a0, a1, i / n), r = r0 - 0.03; L.push([Math.cos(a) * r, Math.sin(a) * r]); }
      const cs = o.great ? st : { jit: 0.05, tint: (c, x, y, z) => c.multiplyScalar(0.8 + 0.3 * Math.abs(Math.sin(Math.atan2(y, z) * 34))) }; M.ink(o.crest, cs).plate(L, o.great ? 0.03 : 0.065, [0, 0.0, 0], 0.008, [], [0, -PI / 2, 0]); }
    if (o.wing !== undefined) { M.metal(o.wing, st); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) M.plate([[0, 0], [0.05, -0.015], [0.13, 0.12 - i * 0.02], [0.2 - i * 0.01, 0.36 - i * 0.075], [0.08, 0.2 - i * 0.04], [0.0, 0.07]], 0.014, [s * (0.325 + i * 0.008), 0.0 - i * 0.045, 0], 0.004, [], [0, PI / 2 - s * 0.75, 0]); M.ink(0x2f5fae, { gloss: 0.6 }).ball(0.032, [0, 0.0, 0.335], { k: [0.8, 1.1, 0.5], seg: 12 }); }
    if (o.knap) for (const [a, L, r] of [[0.75, 0.24, 0.05], [0.2, 0.28, 0.055], [-0.35, 0.22, 0.05], [-0.85, 0.17, 0.042]]) splint(M, o.knap, [0, Math.cos(a) * 0.33, Math.sin(a) * 0.32], [0, Math.cos(a) * 0.33 + Math.cos(a - 0.55) * L, Math.sin(a) * 0.32 + Math.sin(a - 0.55) * L], r);
    if (o.horn !== undefined) { M.metal(o.horn, st); for (const s of [-1, 1]) M.tube([[s * 0.29, 0.1, 0.08], [s * 0.4, 0.15, 0.09], [s * 0.47, 0.28, 0.08], [s * 0.44, 0.44, 0.05]], (t) => 0.05 * Math.pow(1 - t, 0.8) + 0.002, { n: 20, seg: 12 }); M.metal(o.band, st).box(0.05, 0.075, 0.03, [0, 0.01, 0.33], 0.01); }
  });
}
/* a splinter of adamant from one place to another (Session 4015) */
const splint = (M, hex, a, b, r) => { M.metal(hex, { metal: 1, gloss: 0.6, jit: 0.02 }).tube([a, a.map((v, i) => mix(v, b[i], 0.25)), b], (t) => r * (t < 0.25 ? 0.7 + 1.2 * t : Math.max(0.02, (1 - t) / 0.75)), { n: 8, seg: 4 }); };
/* what each metal is made in here: plate, its lit edge, its trim, and the strap under it */
const OF = { bronze: [0x94693c, 0xb48c58, 0x5e4428, 0x5a2a1c], steel: [0xa2acb8, 0xc2ccd8, 0x7c8692, 0x3e3a44], mithril: [0x7e98be, 0xaec2de, 0xc2ccd8, 0x26324c], orichalcum: [0xa25a42, 0xd09a7c, 0xc8a05a, 0x3a1a1c], adamant: [0x346a54, 0x84c4a2, 0x1b3a2e, 0x1c1a18] };
const metalRows = (m, kin, o) => { const [p, e, t, s] = OF[m], S = m + '_';
  return { ...(kin.includes('body') && { [S + (m === 'bronze' ? 'cuirass' : 'plate')]: { size: 0.9, up: 0.08, yaw: 0.25, sway: 0.7, draw(M) { cuirass(M, { hex: p, trim: t, mark: m === 'bronze' ? 0 : t, ...o.body }); } } }), [S + 'helm']: { size: 0.42, up: 0.12, yaw: -0.5, draw(M) { metalHelm(M, { hex: p, band: t, great: m !== 'bronze', ...o.helm }); } },
    ...(kin.includes('hands') && { [S + 'gauntlets']: { size: 0.42, up: 0.1, yaw: 0.2, sway: 0.7, draw(M) { gloves(M, { hex: p, plate: e, steel: 1, strap: s, studs: t, ...o.hands }); } }, [S + 'greaves']: { size: 0.52, up: 0.16, yaw: -0.35, sway: 0.8, draw(M) { boots(M, { hex: 0x2a221b, steel: 1, plate: p, trim: t, cop: e, ...o.legs }); } } }) }; };

// ---------------------------------------------------------------- the things
export const THINGS = {
  // ---- what is worn, each as it would lie on a counter (a worn thing with no row here is shown as a piece off a body)
  /* (rags since Session 3635: an undyed shirt with short torn sleeves, a cord round it, a patch on the breast and one on the skirt, the hem frayed) */
  travel_clothes: { size: 0.8, up: 0.08, yaw: 0.25, sway: 0.7, draw(M) {
    const cloth = { jit: 0.05, tint: (c, x, y, z) => c.multiplyScalar(0.8 + 0.28 * noise(x * 7, y * 5, z * 7) + 0.07 * Math.sin(x * 60) * Math.sin(y * 60)) };
    const { lie } = shirt(M, { hem: -0.44, flare: 0.09, arm: 0.24, wrist: 0.088, neck: 0.11, hex: 0x9a8d74, sleeve: 0x93866e, crease: 0.07, cloth, belt: 0x86714c, cord: true, trim: 0x7d725d });
    /* a slit at the neck; the patches; the cord's ends; threads hanging from the hem */
    M.ink(0x6b624f, { jit: 0.05 }).sheet((u, v) => { const y = mix(1, 0.82, v), k = (1 - v) * 0.04; return lie(0.5 + (u - 0.5) * 2 * k, y, 0.012); }, 4, 6);
    M.ink(0x6f6654, cloth).sheet((u, v) => lie(mix(0.6, 0.76, u) + 0.02 * v, mix(0.7, 0.8, v), 0.012), 4, 4).sheet((u, v) => lie(mix(0.26, 0.42, u) - 0.015 * v, mix(0.16, 0.28, v), 0.012), 4, 4);
    M.ink(0x86714c, { jit: 0.04 }); for (const [u, l] of [[0.6, 0.11], [0.635, 0.075]]) M.tube([lie(u, 0.5, 0.03), lie(u + 0.01, 0.5 - l, 0.03)], 0.008, { seg: 5 });
    M.ink(0x7d725d, cloth); for (let i = 0; i < 11; i++) { const u = 0.06 + i * 0.086 + 0.02 * Math.sin(i * 2.3), l = 0.018 + ((i * 5) % 4) * 0.012; M.sheet((a, v) => { const q = lie(u + (a - 0.5) * 0.03, 0.0, 0.006); q[1] -= v * l * 0.44 * 2; return q; }, 1, 1); }
  } },
  leather_jerkin: { size: 0.75, up: 0.08, yaw: 0.25, sway: 0.7, draw(M) {
    const cloth = { gloss: 0.3, jit: 0.03, tint: (c, x, y, z) => c.multiplyScalar(0.84 + 0.26 * noise(x * 8, y * 8, z * 8)) };
    const { lie } = shirt(M, { hem: -0.36, flare: 0.05, arm: 0.12, wrist: 0.095, hex: 0x4a3524, sleeve: 0x3a2a1c, cap: 0x3a2a1c, caps: 2, cloth, belt: 0x2a1c10, buckle: 0x8d8468, trim: 0x2e2116 });
    /* boiled into plates, stitched, and buckled down the front */
    M.ink(0x2e2116, { gloss: 0.2 }); for (const v of [0.72, 0.5, 0.2]) M.sheet((u, k) => lie(mix(0.02, 0.98, u), v + k * 0.018 - 0.02 * Math.abs(u - 0.5), 0.007), 30, 1);
    M.sheet((u, v) => lie(0.5 + (u - 0.5) * 0.045, mix(0.0, 0.93, v), 0.008), 2, 24);
    for (const v of [0.86, 0.72, 0.58, 0.2]) { M.ink(0x6a4a2c, { gloss: 0.25 }).sheet((u, k) => lie(mix(0.36, 0.64, u), v + (k - 0.5) * 0.045, 0.018), 8, 1); const p = lie(0.56, v, 0.024); M.metal(0x9a9278).box(0.04, 0.05, 0.012, p, 0.004); }
    M.metal(0x8a7a58); for (const u of [0.1, 0.24, 0.76, 0.9]) for (const v of [0.74, 0.52]) M.ball(0.012, lie(u, v + 0.03, 0.008), { seg: 6 });
  } },
  /* rings, row on row, and the crimson band of the Crown over them */
  /* the metals (Session 3950) */
  ...metalRows('bronze', 'body hands', { body: { muscle: 1, strip: 0x8e2c20, strip2: 0x742218 }, helm: { crest: 0xa82a1c }, hands: { mouth: 0.18 }, legs: { keel: 0.012 } }), ...metalRows('steel', 'body', { body: { k: 1 }, helm: { crest: 0x7c8692 } }),
  ...metalRows('mithril', 'body hands', { body: { k: 1.06 }, helm: { crest: 0xc2ccd8, wing: 0xb6c6da }, hands: { mouth: 0.225 }, legs: { keel: 0.04 } }), ...metalRows('orichalcum', 'body hands', { body: { k: 1.14 }, helm: { crest: 0xc8a05a, horn: 0xc8a05a }, hands: { mouth: 0.25 }, legs: { keel: 0.05 } }),
  ...metalRows('adamant', 'body hands', { body: { k: 1.1, knap: 0x84c4a2 }, helm: { knap: 0x84c4a2 }, hands: { mouth: 0.21, knap: 0x84c4a2 }, legs: { keel: 0.045, knap: 0x84c4a2 } }),   /* (Session 4015) */
  iron_mail: { size: 0.85, up: 0.08, yaw: 0.25, sway: 0.7, draw(M) {
    const cloth = { metal: 1, gloss: 0.4, jit: 0.22, crease: 0.2, tint: (c, x, y) => c.multiplyScalar(0.7 + 0.4 * Math.abs(Math.sin(y * 40))) };
    shirt(M, { hem: -0.36, flare: 0.04, arm: 0.24, wrist: 0.092, hex: 0x5c626a, sleeve: 0x545a62, cloth, skin: (u, v) => ((Math.round(u * 46) + Math.round(v * 56)) % 2 ? 0.004 : -0.004), grid: [46, 56], armN: 32, armSeg: 26, trim: 0x3a2a1c, trimStuff: { gloss: 0.2, jit: 0.04 }, belt: 0x2a1d13, buckle: 0x7a8089 });
    M.metal(0x4a4e55); for (const s of [-1, 1]) M.ball(0.12, [s * 0.235, 0.3, 0], { k: [0.92, 0.55, 1.06], seg: 18 });
  } },
  crown_mail: { size: 0.85, up: 0.08, yaw: 0.25, sway: 0.7, draw(M) {
    const links = (a, b) => { const i = Math.round(a), j = Math.round(b); return (i + j) % 2 ? 0.004 : -0.004; }, cloth = { metal: 1, gloss: 0.5, jit: 0.22, crease: 0.2, tint: (c, x, y) => c.multiplyScalar(0.72 + 0.4 * Math.abs(Math.sin(y * 40))) };
    const { lie } = shirt(M, { hem: -0.4, flare: 0.06, arm: 0.3, wrist: 0.088, hex: 0x8f959c, sleeve: 0x858b92, cloth, skin: (u, v) => links(u * 46, v * 56), grid: [46, 56], armN: 34, armSeg: 26, trim: GILT, trimStuff: { metal: 1, gloss: 0.5, jit: 0.02 }, cuff: 0x8f959c, belt: 0x3a2414 });
    M.ink(0x8e1f26, { jit: 0.04, tint: (c, x, y, z) => c.multiplyScalar(0.86 + 0.2 * noise(x * 9, y * 9, z * 9)) }).sheet((u, v) => { const p = lie(0.5 + (u - 0.5) * 0.44, mix(0.0, 0.88, v), 0.016 + 0.006 * Math.sin(u * 9)); if (v < 0.01) p[1] -= 0.012; return p; }, 14, 26);
    M.ink(GILT, { metal: 1, gloss: 0.5 }); for (const s of [-1, 1]) M.sheet((u, v) => lie(0.5 + s * (0.215 + u * 0.018), mix(0.0, 0.88, v), 0.021), 1, 26);
    /* its crown, on the breast */
    const c = lie(0.5, 0.7, 0.03); M.plate([[-0.06, -0.035], [0.06, -0.035], [0.075, 0.045], [0.035, 0.005], [0, 0.06], [-0.035, 0.005], [-0.075, 0.045]], 0.012, c, 0.003); 
  } },
  studded_coat: { size: 1.05, up: 0.08, yaw: 0.25, sway: 0.7, draw(M) {
    const cloth = { gloss: 0.1, jit: 0.05, tint: (c, x, y, z) => c.multiplyScalar(0.84 + 0.26 * noise(x * 8, y * 8, z * 8)) };
    const { lie } = shirt(M, { hem: -0.62, flare: 0.13, arm: 0.5, neck: 0.12, crease: 0.06, hex: 0x3f4738, sleeve: 0x4a4438, cap: 0x2c3129, cuff: 0x2a2219, cloth, belt: 0x4a3018, beltAt: 0, trim: 0x7a5f3c });
    M.ink(0x7a5f3c, { jit: 0.06 }).sheet((u, v) => lie(0.5 + (u - 0.5) * 0.07, mix(0, 0.9, v), 0.009), 2, 30);
    for (const s of [-1, 1]) M.sheet((u, v) => lie(0.5 + s * mix(0.05, 0.05 + 0.2 * Math.sin(PI * Math.min(1, v * 1.25) * 0.8), u), mix(0.7, 0.95, v), 0.016), 4, 8);
    M.metal(0xb49a62); for (let j = 0; j < 9; j++) for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const v = 0.05 + j * 0.077, u = 0.5 + s * (0.1 + i * 0.105 + (j % 2) * 0.05); if (Math.abs(u - 0.5) < 0.47 && !(j > 7 && i < 2)) M.ball(0.0105, lie(u, v, 0.005), { seg: 6 }); }
  } },
  leather_cap: { size: 0.28, up: 0.2, draw(M) {
    const st = { gloss: 0.4, jit: 0.03, tint: (c, x, y, z) => c.multiplyScalar(0.82 + 0.3 * noise(x * 7, y * 7, z * 7)) }, dome = [[0.39, -0.12], [0.395, -0.02], [0.385, 0.08], [0.35, 0.2], [0.285, 0.31], [0.19, 0.385], [0.09, 0.42], [0.001, 0.43]];
    M.put([0, 0, 0], null, [0.92, 1, 1.06], () => {
      M.ink(0x5a4028, st).lathe(dome, 40); M.ink(0x1a130d).lathe([[0.375, -0.12], [0.36, 0.05], [0.28, 0.2], [0.001, 0.3]], 26);
      /* four pieces, stitched in raised seams to a button, and a rim folded over */
      for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; M.ink(0x3a2818, { gloss: 0.3 }).tube(dome.slice(1).map(([r, y]) => [Math.sin(a) * (r + 0.004), y + 0.003, Math.cos(a) * (r + 0.004)]), 0.013, { seg: 6 }); }
      M.ball(0.034, [0, 0.436, 0], { k: [1, 0.55, 1], seg: 12 }); M.ink(0x2e2116, st).lathe([[0.393, -0.14], [0.415, -0.12], [0.416, -0.04], [0.396, -0.025]], 40);
      M.ink(0x8d7a58); for (let i = 0; i < 32; i++) { const a = i / 32 * TAU; M.put([Math.sin(a) * 0.418, -0.055, Math.cos(a) * 0.418], [0, a, 0], 1, () => M.box(0.03, 0.008, 0.006, [0, 0, 0], 0.002)); }
      /* a flap over each ear, and the ties that hang from them */
      for (const s of [-1, 1]) { M.ink(0x4a3420, st).sheet((u, v) => { const a = s * PI / 2 + (u - 0.5) * mix(1.15, 0.55, v), r = 0.402 - v * 0.03; return [Math.sin(a) * r, -0.1 - (0.27 - 0.05 * (u * 2 - 1) ** 2 * v) * v, Math.cos(a) * r]; }, 14, 8); M.ink(CORD).tube([[s * 0.37, -0.35, 0], [s * 0.36, -0.42, 0.03], [s * 0.33, -0.5, 0.02]], 0.011, { seg: 6 }); }
    });
  } },
  crown_helm: { size: 0.34, up: 0.14, draw(M) {
    const cone = [[0.36, -0.14], [0.365, -0.04], [0.345, 0.08], [0.29, 0.22], [0.21, 0.35], [0.11, 0.46], [0.035, 0.52], [0.001, 0.535]];
    M.put([0, -0.02, 0], null, [0.94, 1, 1.06], () => {
      M.metal(0x7a8089, { gloss: 0.6 }).lathe(cone, 40); M.ink(0x15130f).lathe([[0.345, -0.14], [0.33, 0.06], [0.2, 0.26], [0.001, 0.34]], 26);
      M.metal(0xc49a3a, { gloss: 0.6 }); for (let k = 0; k < 4; k++) { const a = k * PI / 2; M.sheet((u, v) => { const [r, y] = along(cone, mix(0.14, 0.95, v)), b = a + (u - 0.5) * 0.05 / Math.max(0.03, r) * (1 - 0.4 * v); return [Math.sin(b) * (r + 0.01), y + 0.006, Math.cos(b) * (r + 0.01)]; }, 3, 20); }
      M.ball(0.03, [0, 0.54, 0], { k: [1, 1.5, 1], seg: 10 }).lathe([[0.366, -0.15], [0.386, -0.14], [0.389, -0.045], [0.37, -0.035]], 44);
      for (let i = 0; i < 20; i++) { const a = (i + 0.5) / 20 * TAU; M.ball(0.013, [Math.sin(a) * 0.39, -0.093, Math.cos(a) * 0.39], { seg: 6 }); }
      /* the bar down the nose, riveted up over the band it hangs from */
      M.metal(0x7a8089, { gloss: 0.6 }).sheet((u, v) => { const e = u * 2 - 1, y = mix(0.03, -0.44, v), w = mix(0.05, 0.036, ease(0, 0.3, v)) + 0.03 * bump(v - 0.93, 0.09); return [e * w, y, 0.402 + 0.014 * (1 - e * e) + 0.035 * ease(0.35, 1, v)]; }, 6, 22).sheet((u, v) => { const e = u * 2 - 1, y = mix(0.03, -0.44, v), w = mix(0.05, 0.036, ease(0, 0.3, v)) + 0.03 * bump(v - 0.93, 0.09); return [e * w, y, 0.392 + 0.035 * ease(0.35, 1, v)]; }, 4, 22);
      M.metal(0xc49a3a); for (const y of [0.0, -0.1]) M.ball(0.016, [0, y, 0.416], { seg: 8 });
      /* mail at the neck */
      M.ink(0x8f959c, { metal: 1, jit: 0.25, crease: 0.2 }).sheet((u, v) => { const a = mix(0.72, TAU - 0.72, u), i = Math.round(u * 64) + Math.round(v * 14); return [Math.sin(a) * (0.35 + 0.03 * v + (i % 2 ? 0.006 : 0)), -0.13 - 0.25 * v, Math.cos(a) * (0.35 + 0.03 * v + (i % 2 ? 0.006 : 0))]; }, 64, 14);
    });
  } },
  /* an iron bowl with a brim: raised in two halves on a comb, the brim turned down all round and riveted on */
  kettle_hat: { size: 0.4, up: 0.3, draw(M) {
    const st = { gloss: 0.6, tint: (c, x, y, z) => c.multiplyScalar(0.86 + 0.24 * noise(x * 9, y * 9, z * 9)) }, bowl = [[0.3, -0.06], [0.3, 0.03], [0.288, 0.12], [0.25, 0.21], [0.18, 0.28], [0.09, 0.32], [0.001, 0.33]];
    M.put([0, -0.05, 0], null, [0.94, 1, 1.08], () => {
      M.metal(0x6d727a, st).lathe(bowl, 40); M.ink(0x15130f).lathe([[0.285, -0.07], [0.27, 0.08], [0.17, 0.2], [0.001, 0.25]], 26);
      M.metal(0x6d727a, st).lathe([[0.296, -0.035], [0.34, -0.048], [0.42, -0.085], [0.485, -0.135], [0.492, -0.146], [0.483, -0.15], [0.41, -0.105], [0.33, -0.07], [0.285, -0.062]], 44);
      M.metal(0x858b94, { gloss: 0.6 }).tube([...bowl.slice(1).map(([a, y]) => [0, y + 0.006, a + 0.004]), ...bowl.slice(1, -1).reverse().map(([a, y]) => [0, y + 0.006, -a - 0.004])], 0.016, { seg: 8 });
      M.metal(0x565b63).lathe([[0.302, -0.035], [0.31, -0.03], [0.311, 0.028], [0.302, 0.033]], 40); M.metal(0x9aa0a8); for (let i = 0; i < 14; i++) { const a = (i + 0.5) / 14 * TAU; M.ball(0.0125, [Math.sin(a) * 0.312, 0, Math.cos(a) * 0.312], { seg: 6 }); }
      M.ink(0x3a2616, { gloss: 0.2 }); for (const s of [-1, 1]) M.tube([[s * 0.27, -0.08, 0.02], [s * 0.255, -0.2, 0.03], [s * 0.18, -0.32, 0.05], [s * 0.05, -0.375, 0.07]], 0.02, { seg: 8, flat: 0.4 }); M.metal(0x9a8458).box(0.055, 0.05, 0.02, [0, -0.38, 0.075], 0.006);
    });
  } },
  /* a hide hood standing as if a head were in it: one skin from the edge round the face back over the crown, and a cowl with a buttoned throat */
  deerhide_hood: { size: 0.45, up: 0.12, yaw: 0.35, sway: 0.7, draw(M) {
    const st = { jit: 0.06, tint: (c, x, y, z) => c.multiplyScalar(0.82 + 0.3 * noise(x * 9, y * 9, z * 9)) };
    const cut = [[0.24, 0.17, 0.215, 0.13], [0.17, 0.215, 0.26, 0.14], [0.06, 0.25, 0.285, 0.15], [-0.06, 0.25, 0.28, 0.155], [-0.17, 0.215, 0.235, 0.16], [-0.25, 0.14, 0.15, 0.165], [-0.285, 0.05, 0.055, 0.17], [-0.29, 0.001, 0.001, 0.17]];
    const at = (u, v, more = 0) => { const [z, x, h, y] = along(cut, v), a = (u === 1 ? 0 : u) * TAU, n = Math.cos(a), up = Math.max(0, n); return [Math.sin(a) * (x + more) * (1 - 0.2 * up * up), y + n * (h + more) * (n > 0 ? 1.12 : 1), z - 0.05 * Math.max(0, -n) + 0.03 * up * (1 - v)]; };
    M.ink(0x465039, st).sheet((u, v) => at(u, v), 40, 28); M.ink(0x14160f).sheet((u, v) => { const p = at(u, v * 0.84, -0.022), k = 1 - ease(0.85, 1, v); return [p[0] * k, mix(0.15, p[1], k), p[2] - 0.004]; }, 30, 20);
    /* the cowl, from the throat out over the shoulders, its hem in soft folds */
    const cowl = (u, v, m = 0) => { const a = (u === 1 ? 0 : u) * TAU, k = ease(0, 1, v), f = 0.018 * v * Math.sin(a * 7 + 1); return [Math.sin(a) * (mix(0.205, 0.44, k) + f + m), mix(0.0, -0.36, Math.pow(v, 1.3)) - 0.02 * Math.cos(a * 2) * v, Math.cos(a) * (mix(0.2, 0.3, k) + f + m) - 0.01]; };
    M.ink(0x465039, st).sheet((u, v) => cowl(u, v), 56, 16); M.ink(0x1c1f17).sheet((u, v) => { const p = cowl(u, 1); return [p[0] * (0.97 - 0.97 * v), p[1] + 0.04 * v, p[2] * (0.97 - 0.97 * v)]; }, 40, 2);
    M.ink(0x8f7048, { jit: 0.08 }).tube(Array.from({ length: 28 }, (_, i) => at(i / 28, 0.005, 0.004)), 0.022, { shut: 1, seg: 8, n: 72 }).tube(Array.from({ length: 56 }, (_, i) => cowl(i / 56, 1, 0.002)), 0.017, { shut: 1, seg: 6, n: 112 });
    /* stitched along both, laced at the throat */
    M.ink(0xb89a6c); for (let i = 0; i < 26; i++) { const p = at(i / 26, 0.09, 0.004), q = at(i / 26 + 0.018, 0.09, 0.004); M.tube([p, q], 0.0045, { seg: 4, n: 2 }); } for (let i = 0; i < 40; i++) M.tube([cowl(i / 40, 0.89, 0.005), cowl(i / 40 + 0.012, 0.89, 0.005)], 0.0045, { seg: 4, n: 2 });
    M.ink(0x3a2a1a); for (let i = 0; i < 3; i++) { const v = 0.24 + i * 0.17; for (const s of [-1, 1]) M.tube([cowl(1 + s * -0.022 - (s > 0 ? 0 : 1), v, 0.012), cowl(1 - s * -0.022 - (s > 0 ? 1 : 0), v + 0.1, 0.012)], 0.0065, { seg: 5, n: 3 }); }
    M.tube([cowl(0.022, 0.24, 0.012), cowl(0.05, 0.42, 0.025), cowl(0.04, 0.62, 0.02)], 0.0065, { seg: 5 });
  } },
  hide_gauntlets: { size: 0.4, up: 0.1, yaw: 0.2, sway: 0.7, draw(M) { gloves(M, { hex: 0x6a5036, dark: 0x3a2b1c, mouth: 0.195, strap: 0x33241a }); } },
  iron_gauntlets: { size: 0.4, up: 0.1, yaw: 0.2, sway: 0.7, draw(M) { gloves(M, { hex: 0x565b62, plate: 0x656b73, steel: 1, mouth: 0.19, strap: 0x2a1d13, studs: 0x7d848d }); } },
  steel_gauntlets: { size: 0.42, up: 0.1, yaw: 0.2, sway: 0.7, draw(M) { gloves(M, { hex: 0xa2acb8, plate: 0xc2ccd8, steel: 1, mouth: 0.235, strap: 0x5a1f1c, studs: GILT }); } },
  deerhide_gloves: { size: 0.36, up: 0.1, yaw: 0.2, sway: 0.7, draw(M) { gloves(M, { hex: 0x465039, dark: 0x262b20, mouth: 0.165, fold: 0x8f7048 }); } },
  leather_greaves: { size: 0.5, up: 0.16, yaw: -0.35, sway: 0.8, draw(M) { boots(M, { hex: 0x2c2118, plate: 0x5a4028, trim: 0x2e2116, cop: 0x4a3420 }); } },
  iron_greaves: { size: 0.5, up: 0.16, yaw: -0.35, sway: 0.8, draw(M) { boots(M, { hex: 0x2a221b, steel: 1, plate: 0x646a72, trim: 0x7a8089 }); } },
  steel_greaves: { size: 0.52, up: 0.16, yaw: -0.35, sway: 0.8, draw(M) { boots(M, { hex: 0x2a221b, steel: 1, plate: 0xa2acb8, trim: GILT, cop: 0xc2ccd8, keel: 0.03 }); } },
  deerhide_boots: { size: 0.5, up: 0.16, yaw: -0.35, sway: 0.8, draw(M) { boots(M, { hex: 0x465039, fold: 0x8f7048 }); } },

  // ---- what goes in the flask, and the flask
  /* the flask itself heads the pack (game/state.js, FLASK): dark glass, round and flattened, in a leather sling with a strap */
  flask: { size: 0.2, up: 0.12, draw(M) {
    const k = [1, 1, 0.62], body = (r) => [[0.02, -0.47], [0.13, -0.47], [0.22, -0.43], [0.31, -0.33], [0.36, -0.2], [0.37, -0.08], [0.33, 0.06], [0.24, 0.17], [0.13, 0.24], [0.085, 0.29], [0.08, 0.38]].map(([a, y]) => [a * r, y]);
    M.put([0, 0, 0], null, k, () => { M.ink(0x274a38, { gloss: 1, jit: 0, tint: (c, x, y) => { blend(c, 0x7a1c1c, 0.75 * ease(0.1, -0.05, y)); blend(c, 0x5f8a6c, 0.5 * ease(0.1, 0.3, y)); } }).lathe(body(1), 28); });
    M.ink(0x5b3a20, { gloss: 0.1, jit: 0.1 }); for (const a of [0.0, PI / 2]) M.put([0, -0.13, 0], [0, 0, 0], 1, () => M.tube(Array.from({ length: 16 }, (_, i) => { const b = i / 16 * TAU; return a ? [Math.sin(b) * 0.38, 0.0, Math.cos(b) * 0.238] : [Math.sin(b) * 0.1 * 0 + 0, Math.cos(b) * 0.35, Math.sin(b) * 0.24]; }), 0.034, { shut: true, n: 40, seg: 6, flat: 0.4 }));
    M.metal(0xb98a3a).tube(Array.from({ length: 12 }, (_, i) => { const b = i / 12 * TAU; return [Math.sin(b) * 0.055, -0.13 + Math.cos(b) * 0.055, 0.262]; }), 0.012, { shut: true, n: 20, seg: 6 });
    M.metal(0xaeb4bc).lathe([[0.084, 0.27], [0.1, 0.28], [0.1, 0.31], [0.086, 0.32], [0.086, 0.37], [0.104, 0.385], [0.104, 0.41], [0.05, 0.41]], 18); M.ink(CORK, { jit: 0.12 }).lathe([[0.058, 0.4], [0.066, 0.47], [0.06, 0.485], [0.001, 0.485]], 12);
    M.ink(0x4a2e18, { jit: 0.1 }).tube([[0.36, -0.1, 0], [0.44, 0.12, 0.01], [0.36, 0.36, 0.0], [0.2, 0.46, -0.03], [0, 0.5, -0.09], [-0.22, 0.45, -0.03], [-0.38, 0.33, 0], [-0.44, 0.1, 0.01], [-0.36, -0.1, 0]], 0.02, { n: 44, seg: 6, flat: 0.45 });
  } },
  /* a small round-bellied bottle of something red, corked and waxed, a sprig on its label */
  draught: { size: 0.14, up: 0.14, yaw: 0.1, draw(M) {
    M.ink(0xb81f22, { gloss: 1, jit: 0, tint: (c, x, y) => { if (y > 0.02) { c.set(0xb9c8c0); blend(c, 0xd8e4dc, ease(0.02, 0.3, y)); } else blend(c, 0x5c0a10, ease(-0.15, -0.45, y)); } }).lathe([[0.02, -0.46], [0.18, -0.47], [0.235, -0.458], [0.284, -0.422], [0.322, -0.372], [0.347, -0.308], [0.356, -0.24], [0.351, -0.172], [0.334, -0.108], [0.306, -0.047], [0.272, 0.005], [0.258, 0.021], [0.212, 0.066], [0.165, 0.105], [0.128, 0.14], [0.107, 0.17], [0.098, 0.2], [0.098, 0.31], [0.135, 0.325], [0.135, 0.36], [0.07, 0.365]], 30);
    M.ink(CORK, { jit: 0.14 }).lathe([[0.075, 0.35], [0.088, 0.45], [0.08, 0.47], [0.001, 0.47]], 14);
    M.ink(0x7a1518, { gloss: 0.5, jit: 0.02 }).lathe([[0.146, 0.29], [0.15, 0.34], [0.145, 0.375], [0.108, 0.385], [0.1, 0.4]], 18, (a, y, r) => (y < 0.3 ? r + 0.01 : r)); for (const a of [0.5, 2.4, 4.1]) M.ball(0.024, [Math.sin(a) * 0.128, 0.255, Math.cos(a) * 0.128], { k: [1, 2, 0.8], seg: 8 });
    const at = (x, y) => { const h = -0.22 + y, r = 0.362 * Math.sqrt(Math.max(0, 1 - ((h + 0.23) / 0.52) ** 2)), a = x / 0.36; return [Math.sin(a) * r, h, Math.cos(a) * r]; };
    M.ink(0xe9dcb6, { jit: 0.03 }).sheet((u, v) => at((u - 0.5) * 0.44, (v - 0.5) * 0.25), 12, 6);
    /* a sprig on the label: the herb it is made of, as a line and five leaves */
    const on = (x, y) => { const p = at(x, y); return [p[0] * 1.016, p[1], p[2] * 1.016]; }, leaflet = (x, y, a, l) => M.sheet((u, v) => { const w = Math.sin(v * PI) * 0.017 * (u * 2 - 1), q = v * l; return on(x + Math.sin(a) * q + Math.cos(a) * w, y + Math.cos(a) * q - Math.sin(a) * w); }, 2, 6);
    M.ink(0x4d6238).sheet((u, v) => on((u - 0.5) * 0.009 + 0.012 * Math.sin(v * 3), mix(-0.09, 0.05, v)), 1, 8); leaflet(0.004, 0.045, 0.05, 0.055); for (const [y, a] of [[0.0, 1], [0.0, -1], [-0.045, 1.1], [-0.045, -1.1]]) leaflet(0.01, y, a, 0.06);
    tie(M, 0.17, 0.112, 2, 0x8d7444, 0.011);
  } },
  /* ---- the three herbs, each picked and tied in a bunch, told apart by shape before colour as the plants are (world/herbs.js) */
  /* the two that grow only on the island that breathes (world/seaisle-grown.js; Session 3854): a plate of thick petals, coral to nearly white; and jointed stems with a clear bead on each */
  ebb_rose: { size: 0.34, up: 0.35, draw(M) {
    for (let r = 0; r < 4; r++) { const n = [11, 9, 7, 5][r], L = [0.42, 0.33, 0.23, 0.13][r], W = [0.13, 0.115, 0.09, 0.055][r], open = 0.12 + r * 0.24; M.ink([0xf2cdbb, 0xeda58e, 0xdc7462, 0xb8443f][r], { gloss: 0.15, jit: 0.04 }); for (let i = 0; i < n; i++) { const a = i / n * TAU + r * 0.4, c = Math.cos(a), s = Math.sin(a); M.sheet((u, v) => { const w = (u - 0.5) * 2 * W * Math.sin(0.35 + v * 2.5), t = open + v * 0.35, d = v * L; return [c * d * Math.cos(t) - s * w, 0.02 + r * 0.03 + Math.sin(t) * d + w * w * 2, s * d * Math.cos(t) + c * w]; }, 4, 6); } }
    M.ink(0x5a7650, { jit: 0.1 }); for (let i = 0; i < 6; i++) leaf(M, [0, -0.02, 0], i * 1.05 + 0.3, 0.1, 0.4, 0.07, 0.2, { fat: 0.5 }); M.ink(0x6d6a4a).tube([[0, 0, 0], [0.02, -0.16, 0], [0, -0.34, 0.03]], 0.03, { seg: 6 });
  } },
  saltlamp: { size: 0.4, up: 0.12, draw(M) {
    for (let i = 0; i < 7; i++) { const a = i * 2.4, d = i ? 0.09 + 0.19 * Math.sqrt(i / 7) : 0, x = Math.cos(a) * d, z = Math.sin(a) * d, y = 0.3 - d * 0.7, r = 0.062 + (i % 3) * 0.012; M.ink(0x6c8062, { jit: 0.08 }).tube([[-x * 0.3, -0.48, -z * 0.3], [0, -0.2, 0], [x * 0.6, 0.08, z * 0.6], [x, y, z]], (t) => 0.021 + 0.007 * Math.cos(t * 34), { seg: 6, n: 26 }); M.ink(0xdfe7de, { gloss: 0.6, glow: 0.18, jit: 0.02 }).ball(r, [x, y + r * 0.8, z], { seg: 12, k: [1, 1.12, 1] }); M.ink(0xf4f1e6, { jit: 0.04 }); for (let k = 0; k < 7; k++) { const b = k * 0.9 + i; M.ball(0.011, [x + Math.cos(b) * r * 0.75, y + 0.012, z + Math.sin(b) * r * 0.75], { seg: 5 }); } }
    tie(M, -0.2, 0.05, 5);
  } },
  /* flat plates of small yellow-white flowers on tall stems, with feathered leaves */
  yarrow: { size: 0.4, up: 0.3, draw(M) {
    const R = M.R; for (let i = 0; i < 8; i++) {
      const a = i * 2.4, d = i ? 0.1 + 0.2 * Math.sqrt(i / 8) : 0, x = Math.sin(a) * d, z = Math.cos(a) * d, y = 0.36 - d * 0.55 + R() * 0.05, r = 0.115 + R() * 0.03;
      M.ink(0x6d8748, { jit: 0.1 }).tube([[-x * 0.35, -0.5, -z * 0.35], [0, -0.17, 0], [x * 0.6, 0.12, z * 0.6], [x, y, z]], 0.011, { seg: 5 });
      M.ink(0x7f9a55); for (let k = 0; k < 5; k++) { const b = k * 1.257 + a; M.tube([[x, y - 0.07, z], [x + Math.sin(b) * r * 0.7, y, z + Math.cos(b) * r * 0.7]], 0.006, { seg: 4, n: 2 }); }
      for (let k = 0; k < 26; k++) { const b = k * 2.4, e = r * Math.sqrt((k + 0.5) / 26); M.ink(k % 6 === 2 ? 0xe9b93a : k % 2 ? 0xf6efcc : 0xefe19a, { jit: 0.05 }).ball(0.024, [x + Math.sin(b) * e, y + 0.012 - e * e * 1.2, z + Math.cos(b) * e], { seg: 6, k: [1, 0.55, 1] }); }
    }
    for (let i = 0; i < 9; i++) { const a = i * 2.2 + 0.4, y0 = -0.12 + (i % 3) * 0.06, L = []; for (let k = 0; k < 9; k++) { const t = 0.05 + k * 0.03, q = [Math.sin(a) * t, y0 + t * 0.75 - t * t, Math.cos(a) * t], w = 0.055 * Math.sin((k + 1.5) / 10.5 * PI); for (const s of [1, -1]) L.push([q, [q[0] + Math.sin(a + s * 1.0) * w, q[1] + 0.025, q[2] + Math.cos(a + s * 1.0) * w], 0.009]); } M.ink(0x88a35c, { jit: 0.15 }).points(L).tube([[0, y0, 0], [Math.sin(a) * 0.17, y0 + 0.1, Math.cos(a) * 0.17], [Math.sin(a) * 0.32, y0 + 0.14, Math.cos(a) * 0.32]], 0.006, { seg: 4, n: 4 }); }
    tie(M, -0.17, 0.052, 5);
  } },
  /* leafy stems that bend over at the top, each with one pale bell */
  moonwort: { size: 0.36, up: 0.16, draw(M) {
    const R = M.R; for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6 + 0.3, o = 0.62 + (i % 2) * 0.38, x = Math.sin(a), z = Math.cos(a), y = 0.34 + (i % 2) * -0.12 + (i % 3) * 0.05, r = 0.3 * o, b = [x * r, y - 0.07, z * r];
      M.ink(0x55795a, { jit: 0.08 }).tube([[-x * 0.06, -0.5, -z * 0.06], [0, -0.2, 0], [x * 0.1 * o, 0.1, z * 0.1 * o], [x * 0.2 * o, y + 0.05, z * 0.2 * o], [x * r * 0.93, y + 0.05, z * r * 0.93], b], 0.013, { seg: 6, n: 20 });
      M.ink(0x6f9678, { tint: (c, X, Y) => blend(c, 0xeef2ff, ease(b[1] + 0.02, b[1] - 0.06, Y)) }); M.put(b, [z * 0.28, 0, -x * 0.28], 1, () => { M.ink(0xe6ecff, { gloss: 0.25, glow: 0.3, jit: 0.02, tint: (c, X, Y) => { blend(c, 0x9fb4e8, ease(-0.13, -0.2, Y) * 0.8); blend(c, 0x7fa184, ease(-0.035, 0.0, Y)); } }).lathe([[0.012, 0.0], [0.045, -0.015], [0.07, -0.05], [0.078, -0.1], [0.085, -0.15], [0.115, -0.19]], 15, (e, Y, q) => (Y < -0.17 ? q * (1 + 0.16 * Math.cos(e * 5)) : q)); M.ink(0xf4d98a, { glow: 0.5 }).ball(0.02, [0, -0.17, 0], { seg: 6 }); });
      M.ink(i % 2 ? 0x86a78a : 0x759b7c, { jit: 0.08 }); for (let k = 0; k < 4; k++) leaf(M, [x * 0.05 * k * o, -0.13 + k * 0.11, z * 0.05 * k * o], a + k * 2.1 + i, 0.55, 0.17 - k * 0.015, 0.062, 0.35, { vein: 0xc4d6c0, fat: 0.62 });
    }
    tie(M, -0.2, 0.05, 5);
  } },
  /* five squat blue mushrooms, pale in the stem, their stems tied together */
  bluecap: { size: 0.16, up: 0.16, draw(M) {
    const R = M.R, S = [[0, 0.24, 0.02, 0.26], [0.25, 0.06, 0.1, 0.19], [-0.25, 0.1, 0.07, 0.2], [0.09, -0.03, 0.27, 0.15], [-0.12, 0.13, -0.24, 0.17], [0.18, 0.12, -0.2, 0.15]];
    for (const [x, y, z, r] of S) {
      M.ink(0xddd6c2, { jit: 0.05, tint: (c, X, Y) => blend(c, 0x9fa9b8, 0.5 * ease(-0.2, 0.2, Y)) }).tube([[-x * 0.25, -0.47, -z * 0.25], [x * 0.1, -0.24, z * 0.1], [x * 0.75, y * 0.4 - 0.08, z * 0.75], [x, y + r * 0.2, z]], (t) => 0.04 + 0.02 * Math.abs(t - 0.45), { seg: 9, n: 12 });
      M.put([x, y, z], [z * 1.1, 0, -x * 1.1], 1, () => {
        M.ink(0xc4cce0, { jit: 0.02, tint: (c, X, Y, Z) => c.multiplyScalar(0.78 + 0.22 * Math.sin(Math.atan2(X, Z) * 30)) }).lathe([[0.03, 0.015], [r * 0.5, -0.005], [r * 0.97, -0.03]], 60);
        M.ink(0x2f62d8, { gloss: 0.55, jit: 0.02, tint: (c, X, Y, Z) => { const e = Math.hypot(X, Z) / r; blend(c, 0x16308c, 0.8 * ease(0.55, 1, e)); blend(c, 0x7ba6ff, 0.7 * ease(0.45, 0, e)); if (noise(X * 26 + r * 90, Y * 26, Z * 26) > 0.52) blend(c, 0xdbe8ff, 0.85); } }).lathe([[r * 0.96, -0.045], [r * 1.02, -0.025], [r * 0.98, 0.03], [r * 0.84, r * 0.4], [r * 0.6, r * 0.62], [r * 0.32, r * 0.74], [0.001, r * 0.78]], 30);
      });
    }
    M.ink(0x4c5a3a, { jit: 0.2 }).ball(0.075, [0, -0.47, 0], { lump: 0.5, fine: 4, seg: 10, k: [1.1, 0.5, 1.1] }); tie(M, -0.29, 0.092, 4);
  } },

  // ---- food
  /* a round barley loaf, cut in a cross before it was baked, floury */
  bread: { size: 0.26, up: 0.55, draw(M) {
    const cut = (x, z) => Math.max(bump(x + z * 0.12, 0.045) * ease(0.42, 0.3, Math.abs(z)), bump(z - x * 0.12, 0.045) * ease(0.42, 0.3, Math.abs(x)));
    M.ink(0xa8692f, { gloss: 0.08, jit: 0.04, tint: (c, x, y, z) => { blend(c, 0x6c3a16, 0.75 * ease(0.0, -0.16, y)); blend(c, 0xc98a42, 0.6 * sat(noise(x * 5, y * 5, z * 5) + 0.2)); const k = y > 0.02 ? cut(x, z) : 0; blend(c, 0xeed7a4, 1.5 * k); blend(c, 0xf3e6c8, 0.62 * (1 - k) * ease(0.0, 0.14, y) * ease(-0.25, 0.55, noise(x * 11, y * 11, z * 11) + 0.4 * noise(x * 27, y * 27, z * 27))); } });
    M.ball(0.5, [0, 0, 0], { seg: 72, wob: (e, p) => { const h = Math.hypot(p[0], p[2]) || 1, f = Math.pow(h, 0.72) / h * (1 + 0.05 * noise(p[0] * 2, p[1] * 2, p[2] * 2)); e[0] = p[0] * f * 0.5; e[2] = p[2] * f * 0.5; e[1] = p[1] * (p[1] > 0 ? 0.3 : 0.17) * (1 + 0.08 * noise(p[0] * 3 + 5, 1, p[2] * 3)); if (p[1] > 0) e[1] -= 0.06 * cut(e[0], e[2]); } });
  } },
  /* a small sharp apple, green with a red cheek, its stalk and a leaf on it */
  apple: { size: 0.08, up: 0.25, draw(M) {
    M.ink(0x9db23a, { gloss: 0.6, jit: 0.02, tint: (c, x, y, z) => { const a = Math.atan2(x, z); blend(c, 0xb3261e, ease(-0.35, 0.55, Math.sin(a + 0.9) + 0.5 * y + 0.28 * noise(a * 9, y * 2, 1))); blend(c, 0xd8cf7a, 0.8 * bump(Math.hypot(x, z), 0.09)); if (noise(x * 34, y * 34, z * 34) > 0.6) blend(c, 0xe9dc9a, 0.6); } });
    M.lathe([[0.001, -0.33], [0.05, -0.36], [0.12, -0.4], [0.2, -0.39], [0.31, -0.29], [0.4, -0.12], [0.43, 0.05], [0.4, 0.2], [0.31, 0.3], [0.19, 0.33], [0.1, 0.29], [0.04, 0.22], [0.001, 0.2]], 34, (a, y, r) => r * (1 + 0.035 * Math.cos(a * 5) * (y < -0.1 ? 1.4 : 0.6)));
    M.ink(0x4e3520, { jit: 0.1 }).tube([[0, 0.2, 0], [0.01, 0.34, 0], [0.06, 0.48, 0.01]], (t) => 0.016 + 0.014 * t * t, { seg: 6 }); M.ink(0x5d8a35, { gloss: 0.15 }); leaf(M, [0.015, 0.36, 0], 1.1, 0.65, 0.34, 0.09, 0.3, { vein: 0xa9c76a });
  } },
  /* a haunch on the bone, its thick end wrapped in dock leaves and tied */
  venison: { size: 0.42, up: 0.2, yaw: 0.2, draw(M) {
    M.put([0, 0.02, 0], [0, 0, -0.85], 1, () => {
      M.ink(0x7c2620, { gloss: 0.35, jit: 0.04, tint: (c, x, y, z) => { blend(c, 0xd9b8a0, 0.7 * ease(0.35, 0.75, noise(x * 5, y * 2.2, z * 5) + 0.3 * noise(x * 14, y * 5, z * 14))); blend(c, 0x54161a, 0.6 * ease(0.2, 0.36, y)); } }).lathe([[0.001, -0.42], [0.14, -0.41], [0.24, -0.34], [0.29, -0.22], [0.28, -0.08], [0.22, 0.06], [0.145, 0.19], [0.095, 0.3], [0.075, 0.36], [0.03, 0.375]], 26, (a, y, r) => r * (1 + 0.09 * Math.cos(a - 0.6) + 0.05 * Math.cos(a * 3)));
      M.ink(BONE, { gloss: 0.2, jit: 0.05 }).tube([[0, 0.33, 0], [0, 0.48, 0], [0.005, 0.58, 0]], (t) => 0.04 + 0.012 * t, { seg: 10 }).ball(0.062, [0.035, 0.6, 0], { seg: 10 }).ball(0.058, [-0.035, 0.595, 0.01], { seg: 10 });
      const R = M.R; for (let i = 0; i < 9; i++) { const a = i * TAU / 9, hex = [0x4e7a35, 0x5d8a3e, 0x426b30][i % 3]; M.ink(hex, { gloss: 0.12, jit: 0.06, tint: (c, x, y, z) => { const b = turn(Math.atan2(x, z) - a); blend(c, 0xa9c47c, 0.9 * bump(b, 0.035) + 0.45 * bump(Math.sin(y * 42 + Math.abs(b) * 9), 0.3)); } }).sheet((u, v) => { const t = v, e = (u - 0.5) * 2, w = 0.6 * Math.sqrt(Math.sin(PI * mix(0.12, 1, t))), b = a + e * w, y = mix(-0.47, 0.06 + (i % 2) * 0.06, t), r = 0.012 * (i % 3) + (0.31 * Math.sqrt(sat(1 - ((y + 0.17) / 0.35) ** 2 * 0.9)) + 0.022) * (1 + 0.09 * Math.cos(b - 0.6) + 0.05 * Math.cos(b * 3)) + 0.03 * t * t * (1 + e * e); return [Math.sin(b) * r, y, Math.cos(b) * r]; }, 8, 10); }
      tie(M, -0.2, 0.355, 2, 0xcbb07a, 0.014);
    });
  } },
  /* lean and dark: a rack of four ribs */
  goat_meat: { size: 0.3, up: 0.2, yaw: 0.25, draw(M) {
    M.ink(0x6a1a1c, { gloss: 0.35, jit: 0.05, tint: (c, x, y, z) => { blend(c, 0x9a3a34, 0.6 * sat(noise(x * 7, y * 7, z * 7) + 0.2)); blend(c, 0xe3c9ae, ease(-0.19, -0.27, y + 0.02 * noise(x * 9, 1, z * 9))); } }).ball(0.5, [0, -0.17, 0], { seg: 34, lump: 0.05, fine: 3, k: [0.92, 0.42, 0.34], wob: (e) => { e[1] += 0.025 * Math.cos(e[0] * 24); } });
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.215; M.ink(0x7a2422, { gloss: 0.3 }).tube([[x, -0.15, 0.03], [x * 1.04, 0.05, 0.02], [x * 1.07, 0.14, 0.0]], (t) => 0.082 * (1 - 0.45 * t), { seg: 9 }); M.ink(BONE, { gloss: 0.2, jit: 0.05 }).tube([[x, -0.05, 0.03], [x * 1.08, 0.17, 0.0], [x * 1.13, 0.34, -0.06], [x * 1.14, 0.45, -0.14]], (t) => 0.036 + 0.009 * t, { seg: 9, n: 12 }); }
  } },
  /* dark, with more fat on it: a thick round cut across the leg, the bone in the middle, bristled skin round it, tied */
  boar_meat: { size: 0.3, up: 0.3, yaw: 0.35, draw(M) {
    const face = (c, x, y) => { const r = Math.hypot(x, y * 1.08), n = noise(x * 6, y * 6, 2); blend(c, 0xf1dcc0, ease(0.355, 0.375, r + 0.02 * n)); blend(c, 0xeed3b8, 0.9 * ease(0.62, 0.75, noise(x * 9 + 3, y * 3.5, 8) + 0.2)); blend(c, 0xb0473e, 0.5 * sat(n)); };
    M.put([0, 0, 0], [0, 0, 0.1], [1, 0.92, 1], () => {
      M.ink(0x6b3a26, { gloss: 0.12, jit: 0.1 }).put([0, 0, 0], [PI / 2, 0, 0], 1, () => M.lathe([[0.44, -0.17], [0.475, -0.14], [0.485, 0], [0.475, 0.14], [0.44, 0.17]], 40, (a, y, r) => r * (1 + 0.03 * Math.cos(a * 2 + 1) + 0.012 * noise(a * 7, y * 9, 1))));
      for (const s of [1, -1]) M.ink(0x8e2a26, { gloss: 0.4, jit: 0.03, tint: face }).sheet((u, v) => { const a = (u === 1 ? 0 : u) * TAU, r = v * 0.452 * (1 + 0.03 * Math.cos(a * 2 + 1)); return [Math.sin(a) * r * -s, Math.cos(a) * r, s * (0.168 + 0.02 * Math.sin(v * PI))]; }, 48, 16);
      M.ink(BONE, { gloss: 0.2 }).put([0.04, 0.03, 0], [PI / 2, 0, 0], 1, () => M.lathe([[0.045, -0.2], [0.09, -0.2], [0.098, -0.19], [0.098, 0.19], [0.09, 0.2], [0.045, 0.2]], 18)); M.ink(0x9c4a3a, { gloss: 0.3 }).put([0.04, 0.03, 0], [PI / 2, 0, 0], 1, () => M.lathe([[0.001, 0.192], [0.05, 0.192]], 14).lathe([[0.001, -0.192], [0.05, -0.192]], 14));
      const L = []; for (let i = 0; i < 150; i++) { const a = M.R() * TAU, z = (M.R() - 0.5) * 0.28; L.push([[Math.sin(a) * 0.475, Math.cos(a) * 0.475, z], [Math.sin(a + 0.09) * 0.525, Math.cos(a + 0.09) * 0.525, z + 0.02], 0.006]); } M.ink(0x2e1c12, { jit: 0.2 }).points(L);
      M.ink(0xd9c190, { jit: 0.08 }).put([0, 0, 0], [PI / 2, 0, 0], 1, () => { for (const y of [-0.06, 0.06]) M.tube(Array.from({ length: 18 }, (_, k) => { const a = k / 18 * TAU; return [Math.sin(a) * 0.49, y, Math.cos(a) * 0.49]; }), 0.013, { shut: true, n: 40, seg: 5 }); });
    });
  } },

  // ---- what the towns' stalls sell (Session 3798)
  /* thick in the skin, pitted, its button and one stiff leaf */
  orange: { size: 0.09, up: 0.3, draw(M) {
    M.ink(0xe8821c, { gloss: 0.45, jit: 0.02, tint: (c, x, y, z) => { blend(c, 0xc4600e, 0.6 * sat(noise(x * 30, y * 30, z * 30))); blend(c, 0xf2a83a, 0.5 * ease(-0.1, 0.4, noise(x * 3, y * 3, z * 3))); blend(c, 0x9a9a3a, 0.7 * bump(Math.hypot(x, z), 0.07) * (y > 0 ? 1 : 0)); } }).ball(0.44, [0, 0, 0], { seg: 44, lump: 0.012, fine: 16, k: [1, 0.95, 1], wob: (e, p) => { const h = Math.hypot(p[0], p[2]); e[1] -= Math.sign(p[1]) * 0.04 * bump(h, 0.16); } });
    M.ink(0x6d7a34, { jit: 0.1 }).ball(0.045, [0, 0.39, 0], { seg: 8, k: [1, 0.5, 1] }); M.ink(0x2f5f2c, { gloss: 0.5 }); leaf(M, [0.02, 0.4, 0.01], 0.9, 0.5, 0.42, 0.11, 0.35, { vein: 0x8fae5a });
  } },
  /* three with their tops on, white below and purple at the shoulder, earth in the root hairs */
  turnips: { size: 0.3, up: 0.25, draw(M) {
    for (const [x, z, a, k] of [[-0.26, 0.04, 0.35, 0.94], [0.27, 0.02, -0.38, 0.88], [0.0, 0.2, 0.02, 1]]) M.put([x, -0.18, z], [0.12, 0, a], k, () => {
      M.ink(0xece5cf, { gloss: 0.25, jit: 0.04, tint: (c, x1, y, z1) => { blend(c, 0x8a3a72, ease(0.0, 0.14, y + 0.05 * noise(x1 * 8, 1, z1 * 8))); blend(c, 0x7a6244, 0.5 * ease(0.35, 0.7, noise(x1 * 9, y * 9, z1 * 9)) * ease(0.05, -0.15, y)); } }).lathe([[0.001, -0.42], [0.012, -0.34], [0.03, -0.26], [0.11, -0.18], [0.21, -0.08], [0.25, 0.03], [0.22, 0.13], [0.12, 0.19], [0.05, 0.2]], 26);
      for (let i = 0; i < 6; i++) { const b = i * TAU / 6 + k * 9, h = 0.34 + 0.1 * M.R(), tip = [Math.sin(b) * 0.09, 0.2 + h * 0.5, Math.cos(b) * 0.09]; M.ink(0xa9b87a, { jit: 0.1 }).tube([[Math.sin(b) * 0.03, 0.17, Math.cos(b) * 0.03], tip], 0.013, { seg: 5, n: 3 }); M.ink([0x4f8038, 0x5f9142, 0x44702f][i % 3], { gloss: 0.1 }); leaf(M, tip, b, 1.2, h, 0.085, 0.55, { vein: 0xb4c88a }); }
    });
  } },
  /* six onions, plaited on a string (Session 3830) */
  onions: { size: 0.4, up: 0.12, yaw: 0.3, draw(M) {
    M.ink(0xb59a5e, { jit: 0.08 }).tube([[0.02, 0.62, 0], [0, 0.42, 0.01], [-0.01, 0.1, 0], [0, -0.3, 0]], 0.022, { seg: 7, n: 24 }).tube([[0.02, 0.62, 0], [0.07, 0.7, 0], [0.02, 0.77, 0], [-0.03, 0.7, 0], [0.02, 0.62, 0]], 0.014, { seg: 6, n: 24 });
    [[-0.16, 0.24, 0.05, 0.5], [0.16, 0.14, 0.06, -0.55], [-0.17, -0.06, 0.06, 0.6], [0.16, -0.16, 0.05, -0.6], [-0.12, -0.36, 0.04, 0.45], [0.09, -0.46, 0.09, -0.25]].forEach(([x, y, z, a], i) => M.put([x, y, z], [0.1, i, a], 0.62 + 0.05 * (i % 3), () => {
      M.ink(0xa8501f, { gloss: 0.45, jit: 0.04, tint: (c, u, v, w) => { blend(c, 0xe0a050, 0.6 * ease(0.1, 0.9, Math.abs(Math.sin(Math.atan2(w, u) * 9 + noise(u * 5, v * 5, w * 5))))); blend(c, 0x6d2a1a, 0.5 * ease(0.0, -0.2, v)); } }).lathe([[0.001, -0.2], [0.04, -0.19], [0.14, -0.13], [0.21, -0.02], [0.2, 0.08], [0.12, 0.17], [0.045, 0.23], [0.024, 0.32], [0.02, 0.36]], 22);
      M.ink(0xcbbb92, { jit: 0.1 }); for (let k = 0; k < 7; k++) { const b = k * 0.9; M.tube([[Math.sin(b) * 0.02, -0.19, Math.cos(b) * 0.02], [Math.sin(b) * 0.055, -0.245, Math.cos(b) * 0.055]], 0.004, { seg: 4, n: 2 }); }
    }));
  } },
  /* a bream: deep in the body and silver, darker along the back, its fins and the fork of its tail */
  fish: { size: 0.34, up: 0.12, yaw: 0.2, sway: 0.9, draw(M) {
    const H = (u) => 0.215 * Math.pow(Math.sin(PI * Math.pow(mix(0.006, 0.93, u), 0.8)), 0.8) + 0.02 * sat(u * 12);
    M.put([0.06, 0, 0], [0, 0, 0.08], 1, () => {
      M.ink(0xc3ccd2, { gloss: 0.75, jit: 0.02, tint: (c, x, y) => { blend(c, 0x3c5866, 0.9 * ease(0.03, 0.17, y)); blend(c, 0xf1efe6, 0.8 * ease(-0.05, -0.16, y)); blend(c, 0x6d8088, 0.45 * ease(0.3, 0.9, Math.sin(x * 78 + Math.floor(y * 26) * PI) * Math.sin(y * 82))); blend(c, 0xd8a83c, 0.8 * bump(x + 0.35, 0.03) * bump(y - 0.03, 0.09)); blend(c, 0x4c5a60, 0.8 * bump(x + 0.27 - y * y * 2, 0.012) * ease(0.17, 0.12, Math.abs(y))); } }).sheet((u, v) => { const a = (u === 1 ? 0 : u) * TAU, h = H(v), w = h * 0.4, x = -0.5 + v * 0.8; return [x, Math.cos(a) * h * (v < 0.02 ? 0.4 : 1) + 0.02 * Math.sin(v * PI), Math.sin(a) * w * (v < 0.02 ? 0.4 : 1)]; }, 30, 40);
      for (const s of [1, -1]) M.ink(0xe8c64a, { gloss: 0.8 }).ball(0.034, [-0.38, 0.05, s * 0.062], { seg: 12, k: [1, 1, 0.45] }).ink(0x101214, { gloss: 1 }).ball(0.02, [-0.381, 0.05, s * 0.073], { seg: 10, k: [1, 1, 0.5] });
      M.ink(0x39474e, { gloss: 0.4 }); for (const s of [1, -1]) M.tube([[-0.497, -0.012, 0.0], [-0.47, -0.03, s * 0.026], [-0.43, -0.045, s * 0.048]], 0.006, { seg: 5, n: 8 });
      const fin = (line, z, t) => M.ink(0x7f949c, { gloss: 0.5, jit: 0.05, tint: (c, x, y) => blend(c, 0x4a5d66, 0.6 * ease(0, 0.6, Math.sin(x * 130 + y * 30))) }).plate(line, t || 0.014, [0, 0, z || 0], 0.003);
      fin([[0.27, 0.02], [0.4, 0.2], [0.5, 0.25], [0.44, 0.04], [0.43, 0], [0.44, -0.04], [0.5, -0.25], [0.4, -0.2], [0.27, -0.02]]); fin([[-0.26, 0.18], [-0.18, 0.29], [-0.06, 0.28], [0.08, 0.22], [0.2, 0.13], [0.16, 0.08], [-0.05, 0.16]]); fin([[0.02, -0.17], [0.05, -0.27], [0.13, -0.22], [0.2, -0.12], [0.15, -0.08]]); fin([[-0.22, -0.18], [-0.2, -0.29], [-0.1, -0.21], [-0.12, -0.17]]);
      for (const s of [1, -1]) M.put([-0.22, -0.03, s * 0.075], [0, s * -0.35, -0.5], 1, () => fin([[0, 0.03], [0.17, 0.05], [0.2, 0.0], [0.14, -0.045], [0, -0.02]], 0, 0.008));
    });
  } },
  /* a turned bowl with two ears, dark with use, full to the brim: kale, a piece of carrot, limpet shells; and a horn spoon in it */
  orla_soup: { size: 0.24, up: 0.75, yaw: 0.5, draw(M) {
    M.ink(0x6e4a2c, { gloss: 0.18, jit: 0.04, tint: (c, x, y, z) => { blend(c, 0x3c2616, 0.6 * sat(noise(x * 3, y * 16, z * 3) + 0.2)); } }).lathe([[0.001, -0.24], [0.2, -0.24], [0.21, -0.2], [0.34, -0.1], [0.44, 0.06], [0.46, 0.14], [0.44, 0.155], [0.42, 0.14], [0.4, 0.06]], 40);
    for (const s of [-1, 1]) M.ink(0x5e3e25, { gloss: 0.15 }).ball(0.12, [s * 0.49, 0.1, 0], { seg: 14, k: [0.9, 0.28, 0.8] });
    M.ink(0xa98a4a, { gloss: 0.75, jit: 0.03, tint: (c, x, y, z) => { blend(c, 0x7c6a34, 0.8 * sat(noise(x * 7, 2, z * 7))); blend(c, 0xd9c07a, 0.5 * sat(noise(x * 19, 5, z * 19) - 0.1)); } }).lathe([[0.43, 0.1], [0.3, 0.106], [0.001, 0.11]], 36);
    for (const [a, r, t] of [[0.4, 0.2, 0.3], [2.1, 0.26, 1.2], [3.6, 0.16, 2.2], [5.1, 0.27, 0.4]]) M.ink(0x3f5a2a, { gloss: 0.4 }).ball(0.09, [Math.sin(a) * r, 0.115, Math.cos(a) * r], { seg: 10, k: [1.1, 0.16, 0.55 + 0.1 * t] });
    for (const [a, r] of [[1.3, 0.17], [4.3, 0.24]]) M.ink(0xd07a30, { gloss: 0.5 }).ball(0.05, [Math.sin(a) * r, 0.12, Math.cos(a) * r], { seg: 10, k: [1, 0.5, 1] });
    for (const [a, r] of [[2.9, 0.1], [0.1, 0.31]]) M.ink(0xb9b2a0, { gloss: 0.5 }).ball(0.075, [Math.sin(a) * r, 0.115, Math.cos(a) * r], { seg: 12, k: [1, 0.62, 1] });
    M.ink(0xcbb286, { gloss: 0.5 }).tube([[0.12, 0.1, -0.1], [0.27, 0.24, -0.24], [0.42, 0.42, -0.38]], 0.022, { n: 20, seg: 8 });
  } },
  /* round, brown and raised, its edge pinched all round, a hole in the lid with a pastry leaf each side */
  pie: { size: 0.2, up: 0.6, draw(M) {
    const crust = (c, x, y, z) => { blend(c, 0x8a4a1c, 0.7 * sat(noise(x * 7, y * 7, z * 7) + 0.1)); blend(c, 0xe9bb6c, 0.5 * sat(noise(x * 4 + 7, y * 4, z * 4))); };
    M.ink(0xc8863c, { gloss: 0.3, jit: 0.03, tint: crust }).lathe([[0.001, -0.22], [0.36, -0.22], [0.39, -0.2], [0.43, -0.02], [0.45, 0.02]], 44); M.lathe([[0.45, 0.02], [0.42, 0.06], [0.35, 0.08], [0.22, 0.15], [0.07, 0.175], [0.055, 0.12], [0.001, 0.115]], 44, (a, y, r) => r * (1 + (r < 0.4 ? 0.012 * noise(a * 3, y * 9, 1) : 0)));
    M.tube(Array.from({ length: 36 }, (_, i) => { const a = i / 36 * TAU, r = 0.445 + 0.022 * Math.cos(i * PI); return [Math.sin(a) * r, 0.045 + 0.018 * Math.cos(i * PI), Math.cos(a) * r]; }), 0.034, { shut: true, n: 144, seg: 8 }); M.ink(0x3a160c, { gloss: 0.8 }).ball(0.06, [0, 0.125, 0], { seg: 12, k: [1, 0.3, 1] });
    M.ink(0xdaa04e, { gloss: 0.3 }); for (const a of [0.7, 2.8, 4.9]) leaf(M, [Math.sin(a) * 0.09, 0.185, Math.cos(a) * 0.09], a, 0.05, 0.22, 0.06, 0.32, { vein: 0x7a4218 });
  } },
  /* a round-bellied flask of dark glass, straw plaited over the lower half, a rag of a cork */
  wine: { size: 0.3, up: 0.15, draw(M) {
    M.ink(0x1f3a22, { gloss: 0.95, jit: 0.02, tint: (c, x, y) => blend(c, 0x3a0d18, 0.8 * ease(0.16, 0.05, y)) }).lathe([[0.001, -0.46], [0.18, -0.46], [0.27, -0.36], [0.3, -0.2], [0.27, -0.03], [0.17, 0.1], [0.085, 0.19], [0.06, 0.28], [0.055, 0.4], [0.072, 0.41], [0.072, 0.44], [0.05, 0.445]], 30);
    M.ink(CORK, { jit: 0.1 }).lathe([[0.045, 0.42], [0.048, 0.5], [0.001, 0.505]], 12); const R0 = (y) => (y < -0.36 ? mix(0.2, 0.275, (y + 0.46) / 0.1) : 0.3 - 0.9 * (y + 0.2) * (y + 0.2)) + 0.014;
    for (let i = 0; i < 9; i++) { const y = -0.45 + i * 0.045; M.ink([0xd6b56a, 0xc29c4e, 0xe0c47e][i % 3], { jit: 0.12 }).tube(Array.from({ length: 24 }, (_, k) => { const a = k / 24 * TAU, r = R0(y) + 0.009 * (((k + i) % 2) * 2 - 1); return [Math.sin(a) * r, y, Math.cos(a) * r]; }), 0.021, { shut: true, n: 72, seg: 6, flat: 1.1 }); }
    M.ink(0xb48c42, { jit: 0.1 }).tube([[0.25, -0.1, 0.0], [0.31, 0.08, 0], [0.2, 0.28, 0], [0.065, 0.33, 0]], 0.016, { seg: 6 }).tube(Array.from({ length: 12 }, (_, k) => { const a = k / 12 * TAU; return [Math.sin(a) * 0.065, 0.33, Math.cos(a) * 0.065]; }), 0.014, { shut: true, n: 30, seg: 6 });
  } },
  /* a bunch, red and yellow and white, its stems tied with string */
  flowers: { size: 0.4, up: 0.35, draw(M) {
    const F = [[0, 0.33, 0.04, 0], [0.2, 0.26, 0.07, 1], [-0.2, 0.27, 0.04, 1], [0.08, 0.2, 0.24, 2], [-0.13, 0.17, 0.22, 0], [0.13, 0.36, -0.15, 2], [-0.12, 0.38, -0.13, 0], [0.3, 0.12, -0.08, 0], [-0.31, 0.13, -0.05, 2], [0.24, 0.1, 0.2, 0], [0.02, 0.06, 0.32, 1], [-0.27, 0.05, 0.18, 1]];
    for (const [i, [x, y, z, k]] of F.entries()) {
      M.ink(0x5a7f38, { jit: 0.08 }).tube([[-x * 0.35, -0.5 + 0.03 * (i % 3), -z * 0.35], [x * 0.08, -0.15, z * 0.08], [x, y, z]], 0.011, { seg: 5, n: 10 }); const d = V(x * 1.5, 0.35 + y * 0.4, z * 1.5 + 0.12).normalize(), t = V(0, 1, 0).cross(d); if (t.lengthSq() < 1e-4) t.set(1, 0, 0); t.normalize(); const b = V().crossVectors(d, t), P = k === 1 ? 14 : 9, r = [0.115, 0.1, 0.09][k];
      for (let ring = 0; ring < 2; ring++) for (let j = 0; j < P; j++) { const a = (j + ring * 0.5) / P * TAU, c = Math.cos(a), s = Math.sin(a), w = r * (k === 1 ? 0.24 : 0.42), l = r * (1 - ring * 0.32), up = 0.02 + ring * 0.03; M.ink([[0xc4202e, 0xa5141f], [0xf0b81e, 0xe09a10], [0xf4efe2, 0xe2d6c8]][k][ring], { jit: 0.08, gloss: 0.08 }).sheet((u, v) => { const e = (u * 2 - 1) * w * Math.sin(PI * mix(0.12, 0.85, v)), f = v * l, h = up * v + 0.015 * ring - 0.03 * v * v + Math.abs(u - 0.5) * 0.02; return [x + t.x * (c * f - s * e) + b.x * (s * f + c * e) + d.x * h, y + t.y * (c * f - s * e) + b.y * (s * f + c * e) + d.y * h, z + t.z * (c * f - s * e) + b.z * (s * f + c * e) + d.z * h]; }, 2, 4); }
      M.ink([0x2c1410, 0x7a4312, 0xe8b52c][k], { jit: 0.15 }).ball(r * 0.27, [x + d.x * 0.03, y + d.y * 0.03, z + d.z * 0.03], { seg: 9 });
    }
    M.ink(0x4c7a34, { gloss: 0.1 }); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.2; leaf(M, [Math.sin(a) * 0.04, -0.12, Math.cos(a) * 0.04], a, 0.75, 0.38, 0.05, 0.35, { vein: 0x9fbc70 }); } tie(M, -0.19, 0.075, 4, 0xd8c090, 0.012);
  } },
  /* a small sack with its neck rolled down, heaped with it */
  spice: { size: 0.16, up: 0.5, draw(M) {
    M.ink(0xcbb188, { jit: 0.06, tint: (c, x, y, z) => blend(c, 0x8a6f48, 0.5 * ease(0.2, 0.9, Math.sin(Math.atan2(x, z) * 60) * Math.sin(y * 110))) }).lathe([[0.001, -0.4], [0.3, -0.4], [0.38, -0.32], [0.4, -0.15], [0.35, 0.02], [0.31, 0.1]], 40, (a, y, r) => r * (1 + 0.03 * Math.sin(a * 5 + y * 6) + 0.02 * noise(a * 4, y * 8, 1))); M.ink(0xd8c29c, { jit: 0.06 }).tube(Array.from({ length: 20 }, (_, i) => { const a = i / 20 * TAU; return [Math.sin(a) * 0.32, 0.1 + 0.016 * Math.sin(a * 5), Math.cos(a) * 0.32]; }), 0.05, { shut: true, n: 60, seg: 8 });
    M.ink(0xb23a16, { jit: 0.12, tint: (c, x, y, z) => { blend(c, 0xd8661e, 0.8 * ease(-0.2, 0.6, noise(x * 12, y * 12, z * 12))); blend(c, 0x7c200c, 0.6 * ease(0.3, 0.8, noise(x * 31, y * 31, z * 31))); } }).lathe([[0.305, 0.09], [0.24, 0.17], [0.13, 0.27], [0.04, 0.33], [0.001, 0.335]], 30, (a, y, r) => r * (1 + 0.05 * noise(a * 5, y * 14, 3)));
  } },
  /* a brown glazed jug, narrow in the neck, stopped with a wooden plug and dribbled down one side */
  lamp_oil: { size: 0.26, up: 0.2, yaw: -0.5, draw(M) {
    M.ink(0x8a5426, { gloss: 0.7, jit: 0.03, tint: (c, x, y, z) => { const a = Math.atan2(x, z); blend(c, 0xc9a368, ease(-0.17, -0.2, y + 0.02 * Math.sin(a * 7))); blend(c, 0x4c2a10, 0.6 * sat(noise(x * 6, y * 4, z * 6))); blend(c, 0xe0b23c, 0.85 * bump(turn(a - 0.35 - 0.1 * Math.sin(y * 9)), 0.07) * ease(-0.12, 0.1, y)); } }).lathe([[0.001, -0.46], [0.2, -0.46], [0.235, -0.42], [0.27, -0.2], [0.26, 0.02], [0.19, 0.16], [0.09, 0.24], [0.075, 0.33], [0.1, 0.36], [0.1, 0.4], [0.07, 0.41]], 32);
    M.ink(0x7a4a20, { gloss: 0.7 }).tube([[0.0, 0.32, -0.08], [0, 0.37, -0.25], [0, 0.2, -0.33], [0, 0.02, -0.26]], (t) => 0.03 + 0.012 * t, { seg: 9, n: 18, flat: 0.7 }); M.ink(0xb08a56, { jit: 0.1 }).lathe([[0.062, 0.39], [0.058, 0.48], [0.075, 0.485], [0.07, 0.52], [0.001, 0.525]], 14);
  } },
  /* six of them, uneven, a string round their middle */
  candles: { size: 0.24, up: 0.25, yaw: 0.3, draw(M) {
    M.put([0, 0, 0], [0, 0, -0.5], 1, () => {
      const at = [[0, 0]]; for (let k = 0; k < 5; k++) { const a = k * TAU / 5 + 0.3; at.push([Math.sin(a) * 0.115, Math.cos(a) * 0.115]); }
      for (const [i, [x, z]] of at.entries()) { const t = 0.36 + 0.03 * ((i * 7) % 3); M.put([x, 0.02 * ((i * 5) % 3), z], null, 1, () => { M.ink(0xe9dcb6, { gloss: 0.4, jit: 0.02, tint: (c, p, y) => blend(c, 0xcdb67e, 0.6 * ease(-0.2, -0.45, y)) }).lathe([[0.001, -0.46], [0.058, -0.46], [0.063, -0.43], [0.056, 0.1], [0.047, t - 0.03], [0.02, t], [0.001, t + 0.004]], 16, (a, y, r) => r * (1 + 0.04 * Math.sin(a * 3 + y * 5 + i))); M.ink(0x5a4c38).tube([[0, t - 0.01, 0], [0.006, t + 0.04, 0], [0.02, t + 0.075, 0.004]], 0.007, { seg: 5, n: 6 }); }); }
      tie(M, -0.05, 0.178, 3, 0x9a4a34, 0.013);
    });
  } },
  /* ten paces of it, wound long and gathered at the waist with its own end */
  rope: { size: 0.45, up: 0.1, yaw: 0.25, draw(M) {
    const lay = () => M.ink(0xb89a62, { jit: 0.05, tint: (c, x, y, z, u, v) => { const e = Math.sin((u * 3 + v * 34) * TAU); blend(c, 0x54401f, 0.85 * ease(0.4, 1, e)); blend(c, 0xe6d2a0, 0.45 * ease(0, -1, e)); } });
    for (let i = 0; i < 7; i++) { const w = 0.1 + 0.03 * i, h = 0.44 - 0.015 * ((i * 3) % 5), z = (i % 2 ? -1 : 1) * (0.02 + 0.024 * Math.floor((i + 1) / 2)); lay().tube([[0.02 + 0.012 * i, 0, z], [w, h * 0.55, z * 1.5], [w * 0.55, h * 0.97, z], [-w * 0.55, h * 0.97, z], [-w, h * 0.55, z * 1.5], [-0.02 - 0.012 * i, 0, z], [-w, -h * 0.55, z * 1.5], [-w * 0.55, -h * 0.97, z], [w * 0.55, -h * 0.97, z], [w, -h * 0.55, z * 1.5]], 0.027, { shut: true, n: 80, seg: 8 }); }
    for (let i = 0; i < 5; i++) lay().tube(Array.from({ length: 14 }, (_, k) => { const a = k / 14 * TAU; return [Math.sin(a) * 0.135, -0.11 + i * 0.053 + 0.012 * Math.sin(a), Math.cos(a) * 0.125]; }), 0.028, { shut: true, n: 34, seg: 8 }); lay().tube([[0.1, 0.1, 0.12], [0.2, 0.06, 0.16], [0.24, -0.1, 0.15], [0.21, -0.24, 0.17]], 0.026, { n: 24, seg: 8 });
  } },
  /* blue, folded over and over with one corner turned back */
  cloth: { size: 0.5, up: 0.5, yaw: 0.4, draw(M) {
    const weave = (c, x, y, z) => { blend(c, 0x1f3550, 0.35 * ease(0.1, 0.9, Math.sin(x * 150) * Math.sin(z * 150))); blend(c, 0x5d7ea0, 0.4 * sat(noise(x * 3, y * 9, z * 3))); };
    for (let i = 0; i < 6; i++) { const y = -0.2 + i * 0.07, w = 0.46 - 0.006 * ((i * 5) % 4), d = 0.31 - 0.006 * ((i * 3) % 4); M.ink(0x35587e, { jit: 0.03, tint: weave }).put([0.004 * ((i * 7) % 5), y, 0], [0, 0.015 * (((i * 3) % 5) - 2), 0], 1, () => M.sheet((u, v) => { const a = (u === 1 ? 0 : u) * TAU, c = Math.cos(a), s = Math.sin(a), e = v * 2 - 1, p = 0.034 * (1 + 0.1 * noise(e * 3, i, a)); return [e * w, s * p + 0.008 * Math.sin(e * 5 + i), c < 0 ? -d + c * p : d * 1 + c * p]; }, 20, 18)); for (const e of [1, -1]) M.box(0.004, 0.058, d * 1.98, [e * w, y, 0], 0.001); }
    M.ink(0x46698f, { tint: weave }).sheet((u, v) => { const x = 0.45 - u * 0.36 * (1 - v * 0.75), z = 0.32 - v * 0.34; return [x - 0.02 * v, 0.19 + 0.05 * Math.sin(v * PI) * (1 - u) + 0.006, z]; }, 10, 10); M.ink(0xe0cf9a, { jit: 0.05 }); for (const z of [-0.2, 0.2]) M.box(0.012, 0.44, 0.022, [-0.47, -0.02, z], 0.003);
  } },
  /* willow, woven round and round its ribs, a hoop of a handle over it */
  basket: { size: 0.45, up: 0.4, draw(M) {
    const R0 = (y) => 0.3 + 0.13 * ease(-0.42, 0.06, y); M.ink(0x7d5c30, { jit: 0.1 }).lathe([[0.001, -0.42], [0.3, -0.42]], 24);
    for (let i = 0; i < 12; i++) { const y = -0.41 + i * 0.041; M.ink([0xb98f4e, 0xa67b3c, 0xc9a262][(i * 5) % 3], { jit: 0.12 }).tube(Array.from({ length: 36 }, (_, k) => { const a = k / 36 * TAU, r = R0(y) + 0.017 * (((k + i) % 2) * 2 - 1); return [Math.sin(a) * r, y, Math.cos(a) * r]; }), 0.021, { shut: true, n: 108, seg: 6 }); } M.ink(0x8a6432, { jit: 0.08 }); for (let k = 0; k < 18; k++) { const a = (k + 0.5) / 18 * TAU; M.tube([-0.42, -0.2, 0.09].map((y) => [Math.sin(a) * R0(y), y, Math.cos(a) * R0(y)]), 0.014, { seg: 5, n: 6 }); }
    for (const k of [0, 1]) M.ink(k ? 0xb98f4e : 0x9a7238, { jit: 0.1 }).tube(Array.from({ length: 40 }, (_, i) => { const a = i / 40 * TAU, q = a * 10 + k * PI; return [Math.sin(a) * (0.435 + 0.016 * Math.cos(q)), 0.09 + 0.02 * Math.sin(q), Math.cos(a) * (0.435 + 0.016 * Math.cos(q))]; }), 0.022, { shut: true, n: 160, seg: 6 });
    for (const k of [0, 1, 2]) M.ink([0xa67b3c, 0xc29a58, 0x8f6a34][k], { jit: 0.08 }).tube(Array.from({ length: 21 }, (_, i) => { const t = i / 20, a = t * PI, q = t * 34 + k * 2.09; return [-Math.cos(a) * 0.43 + 0.012 * Math.cos(q) * Math.cos(a), 0.02 + Math.sin(a) * 0.5 + 0.012 * Math.cos(q) * Math.sin(a), 0.016 * Math.sin(q)]; }), 0.017, { n: 90, seg: 6 });
  } },
  /* red clay off the wheel, two small ears, a blue band with a wave in it */
  clay_pot: { size: 0.3, up: 0.3, draw(M) {
    M.ink(0xb0623a, { gloss: 0.12, jit: 0.03, tint: (c, x, y, z) => { const a = Math.atan2(x, z); blend(c, 0x7c3e22, 0.4 * sat(noise(x * 4, y * 14, z * 4))); blend(c, 0x2c5a78, ease(0.075, 0.065, Math.abs(y - 0.04))); blend(c, 0xe8dcc0, bump(y - 0.04 - 0.03 * Math.sin(a * 9), 0.012)); blend(c, 0xe8dcc0, bump(Math.abs(y - 0.04) - 0.082, 0.007)); } }).lathe([[0.001, -0.42], [0.18, -0.42], ...Array.from({ length: 67 }, (_, i) => { const y = -0.4 + i * 0.0105; return [0.22 + 0.155 * Math.pow(Math.sin(PI * ease(-0.72, 0.34, y)), 1.5), y]; }), [0.235, 0.35], [0.29, 0.385], [0.29, 0.41], [0.25, 0.41], [0.2, 0.34]], 60); M.ink(0x3a1c10).lathe([[0.2, 0.34], [0.19, 0.26], [0.001, 0.2]], 30);
    M.ink(0xa85c36, { gloss: 0.12 }); for (const s of [1, -1]) M.tube([[s * 0.23, 0.3, 0], [s * 0.38, 0.32, 0], [s * 0.42, 0.21, 0], [s * 0.36, 0.11, 0], [s * 0.27, 0.08, 0]], 0.028, { seg: 9, n: 18 });
  } },
  /* the traders' own (Session 3910; game/seatrader.js). Salt: a cone of it on a rush mat, ribbed by the basket it dried in, a corner broken off and lying by */
  sea_salt: { size: 0.24, up: 0.35, draw(M) {
    M.ink(0xe6e4dc, { gloss: 0.25, jit: 0.05, tint: (c, x, y, z) => { blend(c, 0xb4b6b4, 0.6 * sat(noise(x * 9, y * 9, z * 9))); return 0; } }).lathe([[0.001, -0.36], [0.36, -0.36], [0.37, -0.3], [0.27, 0.02], [0.17, 0.3], [0.09, 0.43], [0.001, 0.45]], 44, (a, y, r) => r * (1 + 0.035 * Math.sin(a * 16) + 0.05 * noise(a * 3, y * 6, 2)));
    M.ink(0xf0eee6, { gloss: 0.4, jit: 0.1, crease: 0.2 }); for (const [x, z, k] of [[0.42, 0.2, 0.07], [0.34, 0.34, 0.045], [0.5, 0.06, 0.035]]) M.ball(k, [x, -0.36 + k * 0.7, z], { seg: 5 });
    M.ink(0xb39a5e, { jit: 0.12, tint: (c, x, y, z) => blend(c, 0x7c6636, 0.6 * ease(0, 0.6, Math.sin(Math.hypot(x, z) * 70))) }).lathe([[0.001, -0.4], [0.56, -0.4], [0.57, -0.38], [0.55, -0.36], [0.001, -0.365]], 40);
  } },
  /* a footed cup of blue glass, thin at the lip, a gold thread round it and drops of glass on the bowl */
  blue_glass: { size: 0.16, up: 0.25, draw(M) {
    M.ink(0x1d5fa8, { gloss: 1, jit: 0.01, tint: (c, x, y, z) => { blend(c, 0x7fc4ea, 0.75 * ease(0.12, 0.44, y)); blend(c, 0x0d2f66, 0.6 * bump(y + 0.02, 0.1)); return 0.12 * ease(-0.05, 0.4, y); } }).lathe([[0.001, -0.46], [0.24, -0.46], [0.245, -0.44], [0.12, -0.4], [0.045, -0.34], [0.04, -0.2], [0.075, -0.17], [0.04, -0.13], [0.09, -0.08], [0.23, 0.03], [0.3, 0.2], [0.3, 0.36], [0.33, 0.45], [0.315, 0.45], [0.285, 0.35], [0.28, 0.2], [0.2, 0.05], [0.001, -0.03]], 48);
    M.metal(GILT); M.tube(Array.from({ length: 32 }, (_, i) => { const a = i / 32 * TAU; return [Math.sin(a) * 0.306, 0.33, Math.cos(a) * 0.306]; }), 0.009, { shut: true, n: 64, seg: 6 }); M.ink(0xbfe4f2, { gloss: 1, glow: 0.05 }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; M.ball(0.028, [Math.sin(a) * 0.29, 0.17, Math.cos(a) * 0.29], { seg: 8 }); }
  } },
  /* a square cake, near black, a ring stamped in it, and blue wherever it has been rubbed */
  indigo: { size: 0.14, up: 0.6, yaw: 0.5, draw(M) {
    M.ink(0x1c2456, { gloss: 0.15, jit: 0.05, tint: (c, x, y, z) => { blend(c, 0x3f56b0, 0.85 * sat(noise(x * 7, y * 7, z * 7) + 0.15)); } }).box(0.8, 0.26, 0.8, [0, -0.1, 0], 0.05).box(0.62, 0.05, 0.62, [0, 0.045, 0], 0.02); M.ink(0x5a74d2, { jit: 0.05 }); for (const r of [0.2, 0.1]) M.tube(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU; return [Math.sin(a) * r, 0.072, Math.cos(a) * r]; }), 0.016, { shut: true, n: 48, seg: 6 });
    M.ink(0x3a4a98, { jit: 0.2, crease: 0.2 }); for (const [x, z, k] of [[0.5, 0.3, 0.05], [0.44, 0.44, 0.035], [-0.5, 0.36, 0.04]]) M.ball(k, [x, -0.23 + k * 0.6, z], { seg: 5 });
  } },
  /* a square of white glaze with a blue star of eight points on it, four gold corners, its red clay showing at the edge */
  glazed_tile: { size: 0.2, up: 0.12, sway: 0.7, draw(M) {
    M.ink(0xa8583a, { jit: 0.08 }).box(0.84, 0.84, 0.09, [0, 0, -0.02], 0.012); M.ink(0xeeece2, { gloss: 0.9, jit: 0.01, tint: (c, x, y) => { const r = Math.hypot(x, y), a = Math.atan2(y, x), s = 0.2 + 0.12 * Math.abs(Math.cos(a * 4)) * Math.abs(Math.cos(a * 4)); blend(c, 0x255c9c, ease(s + 0.012, s - 0.012, r)); blend(c, 0xeeece2, ease(0.1, 0.08, r)); blend(c, 0xc9962e, ease(0.05, 0.035, r)); blend(c, 0x255c9c, bump(Math.max(Math.abs(x), Math.abs(y)) - 0.37, 0.012)); blend(c, 0xc9962e, ease(0.13, 0.115, Math.hypot(Math.abs(x) - 0.4, Math.abs(y) - 0.4))); } }).sheet((u, v) => [(u - 0.5) * 0.8, (v - 0.5) * 0.8, 0.03], 48, 48);
  } },
  /* a brown stoneware crock, a waxed cloth tied over it, one long drip of dark gold down its side */
  honey: { size: 0.24, up: 0.3, yaw: 0.3, draw(M) {
    M.ink(0x9c7a52, { gloss: 0.45, jit: 0.03, tint: (c, x, y, z) => { const a = Math.atan2(x, z); blend(c, 0x5c3f24, ease(0.06, 0.12, y)); blend(c, 0x6e4c2c, 0.4 * sat(noise(x * 7, y * 5, z * 7))); void a; } }).lathe([[0.001, -0.42], [0.27, -0.42], [0.33, -0.34], [0.36, -0.12], [0.34, 0.1], [0.27, 0.2], [0.27, 0.27]], 40);
    M.ink(0xdccb9c, { jit: 0.04 }).lathe([[0.001, 0.33], [0.2, 0.325], [0.285, 0.29], [0.295, 0.24], [0.3, 0.2], [0.35, 0.11], [0.37, 0.07]], 48, (a, y, r) => r * (1 + (y < 0.24 ? 0.07 * Math.sin(a * 11) : 0))); M.ink(TWINE, { jit: 0.1 }).tube(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU; return [Math.sin(a) * 0.3, 0.215, Math.cos(a) * 0.3]; }), 0.016, { shut: true, n: 48, seg: 6 });
    M.ink(0xd88a14, { gloss: 1, glow: 0.04 }).tube([[0.08, 0.1, 0.335], [0.1, -0.02, 0.36], [0.09, -0.14, 0.365], [0.09, -0.2, 0.36]], (t) => 0.026 + 0.02 * t * t, { seg: 9, n: 18, flat: 0.6 });
  } },
  /* rolled up skin side in, cream and thick, two ties round it */
  fleece: { size: 0.6, up: 0.35, yaw: 0.35, draw(M) {
    M.ink(0xe9e0ca, { jit: 0.1, crease: 1.2, tint: (c, x, y, z) => { blend(c, 0xb9a982, 0.7 * sat(noise(x * 13, y * 13, z * 13))); } }).put([0, -0.05, 0], [0, 0, PI / 2], 1, () => M.lathe([[0.001, -0.46], [0.2, -0.46], [0.29, -0.42], [0.31, -0.25], [0.31, 0.25], [0.29, 0.42], [0.2, 0.46], [0.001, 0.46]], 44, (a, y, r) => r * (1 + 0.09 * noise(a * 5, y * 17, 4) + 0.04 * Math.sin(a * 13 + y * 30))));
    M.ink(0x7a5430, { jit: 0.1 }); for (const x of [-0.22, 0.22]) M.tube(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU; return [x, -0.05 + Math.sin(a) * 0.315, Math.cos(a) * 0.315]; }), 0.02, { shut: true, n: 48, seg: 6 }); M.ink(0xc9a884, { jit: 0.05 }); for (const s of [-1, 1]) M.tube(Array.from({ length: 30 }, (_, i) => { const a = i / 29 * TAU * 2, r = 0.05 + 0.15 * i / 29; return [s * 0.465, -0.05 + Math.sin(a) * r, Math.cos(a) * r]; }), 0.014, { n: 60, seg: 5 });
  } },
  /* a lump the size of a fist: a grey-brown crust, and one side broken open on clear orange */
  raw_amber: { size: 0.12, up: 0.25, yaw: -0.3, draw(M) {
    M.ink(0x7a5a3a, { gloss: 0.2, jit: 0.06, tint: (c, x, y, z) => { const k = ease(-0.02, 0.1, z * 0.8 + x * 0.35 + 0.06 * noise(x * 5, y * 5, z * 5)); blend(c, 0xe07a12, k); blend(c, 0xf6b83a, k * 0.7 * sat(noise(x * 6, y * 6, z * 6) + 0.2)); blend(c, 0x4c3622, (1 - k) * 0.6 * sat(noise(x * 9, y * 9, z * 9))); return 0.28 * k; } }).lathe([[0.001, -0.33], [0.2, -0.31], [0.36, -0.16], [0.42, 0.02], [0.33, 0.2], [0.17, 0.31], [0.001, 0.34]], 52, (a, y, r) => r * (1 + 0.16 * noise(a * 1.4, y * 4, 6) + 0.05 * noise(a * 5, y * 11, 2) - 0.13 * bump(turn(a - 0.3), 0.7)));
  } },
  /* a walnut case with a round of brass and a white face, its hands at ten to two, a ring to lift it by */
  clock: { size: 0.24, up: 0.12, draw(M) {
    M.ink(0x5a3218, { gloss: 0.5, jit: 0.03, tint: (c, x, y, z) => blend(c, 0x32190a, 0.7 * ease(0.1, 0.8, noise(x * 3, y * 22, z * 3))) }).box(0.66, 0.08, 0.34, [0, -0.43, 0], 0.02).box(0.56, 0.6, 0.27, [0, -0.1, 0], 0.012).box(0.64, 0.05, 0.33, [0, 0.21, 0], 0.016); M.plate([[-0.28, 0.23], [0.28, 0.23], [0.2, 0.34], [0.09, 0.4], [-0.09, 0.4], [-0.2, 0.34]], 0.24, [0, 0, 0], 0.012);
    M.metal(0xd6a640); for (const x of [-0.27, 0.27]) for (const z of [-0.12, 0.12]) M.ball(0.036, [x, -0.485, z], { seg: 10 }); M.put([0, -0.1, 0.137], [PI / 2, 0, 0], 1, () => M.lathe([[0.215, 0], [0.245, 0.0], [0.25, 0.025], [0.225, 0.045], [0.2, 0.02]], 44)); M.tube([[-0.07, 0.4, 0], [-0.075, 0.49, 0], [0, 0.53, 0], [0.075, 0.49, 0], [0.07, 0.4, 0]], 0.014, { seg: 7, n: 24 });
    M.ink(0xf0e8d2, { gloss: 0.5, jit: 0.01 }).put([0, -0.1, 0.15], [PI / 2, 0, 0], 1, () => M.lathe([[0.215, 0], [0.12, 0.004], [0.001, 0.005]], 40)); M.ink(0x1b1512); for (let i = 0; i < 12; i++) { const a = i * TAU / 12, r0 = i % 3 ? 0.17 : 0.15; M.put([Math.sin(a) * (r0 + 0.192) / 2, -0.1 + Math.cos(a) * (r0 + 0.192) / 2, 0.158], [0, 0, -a], 1, () => M.box(i % 3 ? 0.009 : 0.016, 0.192 - r0, 0.004, [0, 0, 0], 0.001)); }
    for (const [a, l, w] of [[-1.05, 0.105, 0.02], [1.02, 0.155, 0.013]]) M.put([0, -0.1, 0.166], [0, 0, -a], 1, () => M.box(w, l, 0.004, [0, l / 2 - 0.02, 0], 0.001)); M.metal(0xd6a640).ball(0.018, [0, -0.1, 0.168], { seg: 10, k: [1, 1, 0.6] });
  } },
  /* a yellow finch on its perch, under a dome of wire with a ring at the top */
  caged_bird: { size: 0.4, up: 0.15, draw(M) {
    const W = 0.0085, wire = () => M.metal(0x9a7a3a); M.ink(0x6a4524, { gloss: 0.2, jit: 0.06 }).lathe([[0.001, -0.47], [0.33, -0.47], [0.34, -0.44], [0.34, -0.38], [0.32, -0.37], [0.001, -0.37]], 36); wire(); for (let k = 0; k < 20; k++) { const a = k / 20 * TAU; M.tube([[0.31, -0.38], [0.315, -0.1], [0.31, 0.1], [0.27, 0.23], [0.16, 0.35], [0.02, 0.4]].map(([r, y]) => [Math.sin(a) * r, y, Math.cos(a) * r]), W, { seg: 5, n: 18 }); }
    for (const [r, y] of [[0.315, -0.18], [0.312, 0.08]]) M.tube(Array.from({ length: 20 }, (_, k) => { const a = k / 20 * TAU; return [Math.sin(a) * r, y, Math.cos(a) * r]; }), 0.012, { shut: true, n: 50, seg: 6 }); M.ball(0.04, [0, 0.405, 0], { seg: 12 }).tube(Array.from({ length: 12 }, (_, k) => { const a = k / 12 * TAU; return [Math.sin(a) * 0.05, 0.485 + Math.cos(a) * 0.05, 0]; }), 0.012, { shut: true, n: 30, seg: 6 }); M.ink(0x8a6432).tube([[-0.31, -0.16, 0], [0.31, -0.16, 0]], 0.014, { seg: 7, n: 4 });
    M.put([0.02, -0.02, 0], [0, 0, 0.55], 1, () => { M.ink(0xf0c21e, { gloss: 0.1, jit: 0.05, tint: (c, x, y) => { blend(c, 0xf7e27a, 0.6 * ease(-0.02, -0.09, y)); blend(c, 0xc9921a, 0.6 * ease(0.03, 0.09, y)); } }).ball(0.115, [0, 0, 0], { seg: 22, k: [1.35, 0.95, 0.9] }).ball(0.077, [0.135, 0.075, 0], { seg: 18 }); M.ink(0x5f5a24, { jit: 0.1 }); for (const s of [1, -1]) M.ball(0.09, [-0.05, 0.015, s * 0.072], { seg: 14, k: [1.35, 0.6, 0.35] }); M.plate([[-0.12, 0.03], [-0.34, 0.03], [-0.35, -0.02], [-0.12, -0.03]], 0.05, [0, 0, 0], 0.006); });
    M.ink(0xe8a070, { gloss: 0.3 }).put([0.17, 0.115, 0], [0, 0, -PI / 2], 1, () => M.lathe([[0.024, 0], [0.014, 0.03], [0.001, 0.055]], 10)); M.ink(0x120e0c, { gloss: 1 }); for (const s of [1, -1]) M.ball(0.012, [0.125, 0.13, s * 0.066], { seg: 8 }); M.ink(0xc07850); for (const s of [1, -1]) M.tube([[0.0, -0.1, s * 0.03], [0.01, -0.15, s * 0.035]], 0.008, { seg: 5, n: 3 });
  } },

  // ---- hides
  /* soft and tan, laid open, with a fawn's pale spots down the back */
  deer_hide: { size: 1.1, up: 0.05, sway: 0.75, draw(M) { const S = []; for (let i = 0; i < 42; i++) S.push([(M.R() - 0.5) * 0.5, (M.R() - 0.5) * 0.66, 0.011 + M.R() * 0.007]); hide(M, { hex: 0xa3754a, back: 0xe0c7a0, leg: 0.27, neck: 0.16, tail: 0.1, tint: (c, x, y) => { blend(c, 0x7a4a26, 0.75 * bump(x, 0.07)); blend(c, 0xe9d5b2, ease(0.3, 0.44, Math.abs(x) + 0.1 * noise(y * 6, x * 6, 2)) * 0.85); for (const [a, b, r] of S) if (Math.abs(a) > 0.05 && Math.hypot(x - a, y - b) < r * 1.7) blend(c, 0xf0e2c6, 0.9); }, hair: 1500, long: 0.024 }); } },
  /* grey and thick, black along the spine, the tail still on it */
  wolf_pelt: { size: 1.3, up: 0.05, sway: 0.75, draw(M) { hide(M, { hex: 0x80828a, back: 0xb9a68c, leg: 0.24, neck: 0.2, tail: 0.0, hair: 2400, long: 0.095, tint: (c, x, y) => { blend(c, 0x2f3138, 0.85 * bump(x, 0.1) + 0.3 * sat(noise(x * 7, y * 7, 1))); blend(c, 0xcfcac0, 0.9 * ease(0.2, 0.42, Math.abs(x) + 0.1 * noise(x * 5, y * 5, 6))); } }); const L = [], R = M.R; for (let i = 0; i < 420; i++) { const t = R(), y = -0.36 - t * 0.4, a = R() * TAU, r = 0.055 * Math.sin(PI * mix(0.25, 0.95, t)); L.push([[Math.sin(a) * r * 0.5 + 0.05 * t, y, Math.cos(a) * r * 0.5 - 0.02], [Math.sin(a) * r * 1.9 + 0.05 * t, y - 0.1, Math.cos(a) * r * 1.5], 0.017]); } M.ink(0x74767e, { jit: 0.3, tint: (c, x, y) => blend(c, 0x24262c, ease(-0.68, -0.8, y)) }).points(L); } },
  /* long in the hair and tough, cream and brown: rolled and tied with a thong */
  goat_hide: { size: 0.7, up: 0.3, yaw: 0.35, draw(M) {
    const R = M.R, patch = (c, x, y, z) => blend(c, 0x7b5434, ease(0.0, 0.22, noise(x * 3.4 + 4, y * 3, z * 3))); M.put([0, 0, 0], [0, 0, 0.12], 1, () => {
      M.ink(0xe0d3b8, { jit: 0.08, tint: patch }).put([0, 0, 0], [0, 0, PI / 2], 1, () => M.lathe([[0.21, -0.46], [0.235, -0.44], [0.24, 0], [0.235, 0.44], [0.21, 0.46]], 24));
      for (const s of [1, -1]) M.ink(0xc9a77c, { jit: 0.05 }).tube(Array.from({ length: 26 }, (_, i) => { const a = i * 0.62, r = 0.212 - i * 0.0075; return [s * 0.462, Math.sin(a) * r, Math.cos(a) * r]; }), 0.018, { seg: 6, n: 60 }).put([s * 0.452, 0, 0], [0, 0, -s * PI / 2], 1, () => M.ink(0x6d5138).lathe([[0.001, 0], [0.2, 0]], 18));
      const L = []; for (let i = 0; i < 1500; i++) { const x = (R() - 0.5) * 0.94, a = R() * TAU, near = Math.min(Math.abs(x - 0.24), Math.abs(x + 0.24)); if (near < 0.03) continue; const r = 0.232, b = a + 0.45 * Math.sign(Math.sin(a) || 1) * (Math.cos(a) > -0.5 ? 1 : 0.3); L.push([[x, Math.cos(a) * r, Math.sin(a) * r], [x + (R() - 0.5) * 0.08, Math.cos(b) * (r + 0.05) - 0.075 * Math.abs(Math.sin(a)) - 0.02, Math.sin(b) * (r + 0.045)], 0.013]); } M.ink(0xe8dcc4, { jit: 0.28, tint: patch }).points(L);
      M.ink(0x3e2716, { gloss: 0.1 }); for (const x of [-0.24, 0.24]) for (const d of [-0.014, 0.014]) M.tube(Array.from({ length: 12 }, (_, k) => { const a = k / 12 * TAU; return [x + d, Math.sin(a) * 0.243, Math.cos(a) * 0.243]; }), 0.015, { shut: true, n: 26, seg: 5 });
    });
  } },

  // ---- sundries
  /* a steel pick: a flat handle with a hole through it, a thin shank and a hooked end */
  lockpick: { size: 0.12, lean: true, up: 0.1, draw(M) {
    M.metal(0x9ea6b0); const c = (r, y, n = 14) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return [Math.sin(a) * r, y + Math.cos(a) * r]; });
    M.plate([[-0.03, -0.12], [-0.055, -0.2], [-0.062, -0.4], [-0.05, -0.47], [-0.02, -0.5], [0.02, -0.5], [0.05, -0.47], [0.062, -0.4], [0.055, -0.2], [0.03, -0.12]], 0.05, [0, 0, 0], 0.01, [c(0.024, -0.42)]);
    M.tube([[0, -0.14, 0], [0, 0.1, 0], [0, 0.34, 0], [0.002, 0.42, 0], [0.022, 0.48, 0], [0.066, 0.5, 0], [0.098, 0.468, 0]], (t) => 0.026 - 0.011 * t, { seg: 8, n: 30, flat: 0.8 });
    M.ink(0x5a2f1c, { jit: 0.1 }); for (let i = 0; i < 6; i++) M.tube(Array.from({ length: 10 }, (_, k) => { const a = k / 10 * TAU; return [Math.sin(a) * 0.066, -0.33 + i * 0.026 + 0.01 * Math.sin(a), Math.cos(a) * 0.036]; }), 0.0125, { shut: true, n: 18, seg: 5 });
  } },
  /* the crypt's (Session 3785): black iron, a round bow, a collar, and two wards of unequal length */
  crypt_key: { size: 0.17, lean: true, up: 0.1, draw(M) {
    M.metal(0x57524d); const c = (r, y, n = 20) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return [Math.sin(a) * r, y + Math.cos(a) * r]; });
    M.plate(c(0.17, 0.32, 26), 0.05, [0, 0, 0], 0.012, [c(0.095, 0.32)]);
    M.tube([[0, 0.16, 0], [0, -0.1, 0], [0, -0.48, 0]], 0.032, { seg: 9, n: 20 });
    M.tube([[0, 0.135, 0], [0, 0.1, 0]], 0.052, { seg: 10, n: 6 });
    M.plate([[0.02, -0.29], [0.17, -0.29], [0.17, -0.35], [0.1, -0.35], [0.1, -0.375], [0.14, -0.375], [0.14, -0.44], [0.02, -0.44]], 0.04, [0, 0, 0], 0.008);
  } },
  /* one of ten: an ash shaft, three goose feathers, a leaf of iron. Thicker than a true one, or the card shows a hair */
  arrow: { size: 0.75, lean: true, up: 0.08, draw(M) { arrow(M); } },
  /* the ten, tied with twine */
  arrows: { size: 0.75, lean: true, up: 0.08, draw(M) { for (let i = 0; i < 10; i++) { const a = i * 2.4, r = i ? 0.028 + 0.022 * Math.sqrt(i) : 0; M.put([Math.sin(a) * r, (i % 3) * 0.02 - 0.02, Math.cos(a) * r], [Math.cos(a) * 0.05, a * 1.7, -Math.sin(a) * 0.05], 0.98, () => arrow(M, 0.62)); } tie(M, 0.13, 0.108, 4, TWINE, 0.012); tie(M, -0.12, 0.105, 4, TWINE, 0.012); } },
  /* what one of them leaves: a chip of fire with a crust going dark at its foot */
  adamant_shard: { size: 0.24, up: 0.2, draw(M) { const st = { metal: 1, gloss: 0.6, jit: 0.02 }; for (const [a, b, r, c] of [[[0, -0.4, 0], [0.05, 0.5, 0.02], 0.2, 0x346a54], [[0.08, -0.38, 0.05], [0.3, 0.22, 0.08], 0.13, 0x84c4a2], [[-0.07, -0.38, 0.02], [-0.24, 0.1, 0.06], 0.12, 0x4a8a70]]) M.metal(c, st).tube([a, a.map((v, i) => mix(v, b[i], 0.3)), b], (t) => r * (t < 0.3 ? 0.75 + 0.8 * t : Math.max(0.02, (1 - t) / 0.7)), { n: 5, seg: 5 }); } },   /* (Session 4015) */
  /* a captain's token (Session 4103): a round of whalebone on a cord, a hole bored near its edge, and one sign burnt in, stained with that captain's own colour */
  ...Object.fromEntries([['osk', 0x27506e, 'bars'], ['inga', 0x3f5d3a, 'peak'], ['hakon', 0xb27c2a, 'ring'], ['gunnar', 0x8f2a1f, 'wave'], ['ketil', 0x8a7a4a, 'bars'], ['svala', 0x5a2638, 'peak'], ['eirik', 0x2a2d34, 'star']] /* (as on their towers: `SEVEN`, world/mark-keep-kit.js) */.map(([id, hue, sign]) => ['token_' + id, { size: 0.1, up: 0.2, sway: 0.6, draw(M) {
    M.ink(0xe2d8bf, { gloss: 0.45, jit: 0.03, tint: (c, x, y, z) => { blend(c, 0xa8946a, 0.5 * ease(0.24, 0.35, Math.hypot(x, z)) + 0.35 * sat(noise(x * 5, 3, z * 22))); } }).put([0, -0.04, 0], [PI / 2, 0, 0], 1, () => M.lathe([[0.001, 0.035], [0.3, 0.04], [0.34, 0.02], [0.34, -0.02], [0.3, -0.04], [0.001, -0.035]], 40, (a, y, r) => (r > 0.29 ? r * (1 + 0.035 * noise(a * 1.7, 5, 1)) : r)));
    const Z = 0.043, P = (L, w = 0.02) => M.stroke(L.map(([x, y]) => [x, y - 0.05, Z]), w), arc = (r, a0, a1, n = 24, x = 0, y = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [x + Math.sin(a) * r, y + Math.cos(a) * r]; });
    M.ink(hue, { jit: 0.05 }); P(arc(0.265, 0.35, TAU - 0.35), 0.012); if (id === 'ketil' || id === 'svala') P(arc(0.225, 0.45, TAU - 0.45), 0.009); /* (their signs are Osk's and Inga's too, on the towers: a second ring tells them apart where colour does not) */
    if (sign === 'wave') for (const y of [0.07, -0.02, -0.11]) P(Array.from({ length: 21 }, (_, i) => [-0.17 + 0.34 * i / 20, y + 0.026 * Math.sin(i / 20 * TAU * 1.5)])); else if (sign === 'peak') { P([[-0.17, -0.12], [-0.05, 0.1], [0.03, -0.03], [0.08, 0.05], [0.17, -0.12]]); } else if (sign === 'ring') { P(arc(0.12, 0, TAU)); P([[0, -0.19], [0, 0.17]]); }
    else if (sign === 'bars') for (const x of [-0.1, 0, 0.1]) P([[x, -0.13], [x, 0.11]]); else for (let i = 0; i < 3; i++) { const a = i / 3 * PI; P([[-Math.sin(a) * 0.15, -Math.cos(a) * 0.15], [Math.sin(a) * 0.15, Math.cos(a) * 0.15]]); }
    M.ink(0x4a3222, { jit: 0.06 }); M.stroke([[0, 0.24, 0.05], [0.05, 0.3, 0.0], [0.15, 0.42, -0.02], [0.06, 0.52, 0], [-0.08, 0.5, 0.01], [-0.12, 0.38, 0], [-0.03, 0.29, -0.03], [0, 0.24, -0.05]], 0.017); M.ink(0x3a2618).ball(0.032, [0, 0.235, 0], { k: [1, 1, 1.6], seg: 8 });
  } }])),
  ember: { size: 0.07, up: 0.2, draw(M) {
    M.ink(0xff7a1e, { crease: 0.3, jit: 0.12, tint: (c, x, y, z) => { const k = ease(-0.5, 0.35, y + 0.35 * noise(x * 5, y * 5, z * 5)); c.set(0x2a120c); blend(c, 0xd8340c, ease(0.12, 0.4, k)); blend(c, 0xff9a2c, ease(0.4, 0.75, k)); blend(c, 0xffe08a, ease(0.75, 1.05, k)); return 0.15 + 0.8 * ease(0.15, 0.45, k); } }).rock(0.4, [0, -0.02, 0], { k: [0.72, 1.2, 0.66], cuts: 22, deep: 0.5, wob: (q) => { if (q.y > 0) { const s = 1 - 0.5 * q.y; q.x *= s; q.z *= s; } } });
    M.ink(0xffa63a, { glow: 0.9 }); for (const [x, y, z, r] of [[0.33, 0.3, 0.05, 0.022], [-0.3, 0.42, 0.1, 0.016], [0.24, 0.5, -0.1, 0.013], [-0.36, 0.08, -0.08, 0.014]]) M.rock(r, [x, y, z], { fine: 1, cuts: 6 });
  } },
  /* yellow, curved, its edge kept: broken at the root */
  boar_tusk: { size: 0.17, up: 0.12, yaw: 0.15, draw(M) {
    M.ink(0xdcc48a, { gloss: 0.45, jit: 0.03, tint: (c, x, y, z) => { blend(c, 0x8a6636, 0.8 * ease(-0.18, -0.42, y + 0.05 * noise(x * 20, y * 4, z * 20))); blend(c, 0xf6ecd0, ease(0.0, 0.4, y)); if (Math.abs(noise(x * 16, y * 2.5, z * 16)) < 0.05) blend(c, 0x9c7a48, 0.5); } });
    M.tube([[-0.24, -0.42, 0], [0.04, -0.4, 0.01], [0.26, -0.22, 0.01], [0.32, 0.06, 0], [0.22, 0.31, -0.01], [0.04, 0.47, -0.02]], (t, a) => Math.max(0.003, 0.125 * Math.pow(1 - t, 0.62) * (1 + 0.14 * Math.cos(a * 3))), { n: 40, seg: 15, flat: 0.82 });
    M.ink(0x5a3a26, { jit: 0.2 }).ball(0.1, [-0.245, -0.42, 0], { k: [0.35, 1, 0.85], lump: 0.4, fine: 5, seg: 12 });
  } },

  // ---- charms: what hangs at the throat
  /* two rowan twigs crossed and bound in red thread, the berries left on */
  /* cloaks (Session 3640): each hung from a peg by its neck, in its own length, cut and pattern (CLOAKS, actors/cloaks.js) */
  ...Object.fromEntries(Object.entries(CLOAK_THINGS).map(([id, kind]) => [id, hungCloak(kind)])),
  ash_charm: { size: 0.09, up: 0.08, draw(M) {
    M.put([0, -0.14, 0], null, 1, () => { M.ink(0x7d5a3c, { jit: 0.1, tint: (c, x, y, z) => { if (noise(x * 14, y * 14, z * 14) > 0.35) blend(c, 0xb79a78, 0.6); } }).tube([[0, -0.36, 0], [0.012, -0.05, 0.01], [-0.005, 0.32, 0]], (t) => 0.044 - 0.01 * t, { seg: 8, n: 14 }).tube([[-0.29, 0.02, 0.0], [0, 0.0, 0.03], [0.29, 0.035, 0]], (t) => 0.036 + 0.006 * Math.cos(t * 9), { seg: 8, n: 14 }); M.ink(0xe8cfa2).ball(0.034, [0, -0.363, 0], { k: [1, 0.25, 1], seg: 8 }).ball(0.032, [0.295, 0.036, 0], { k: [0.25, 1, 1], seg: 8 }).ball(0.034, [-0.295, 0.02, 0], { k: [0.25, 1, 1], seg: 8 });
      M.ink(0xb3202a, { gloss: 0.1, jit: 0.1 }); for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const o = (i - 2) * 0.021; M.tube([[-0.075 + o, s * (-0.075 - o), 0.0], [o, -s * o, 0.082], [0.075 + o, s * (0.075 - o), 0.0], [o, -s * o, -0.062]], 0.0125, { shut: true, n: 18, seg: 5 }); }
      for (const [x, y, z] of [[0.13, -0.13, 0.05], [0.2, -0.17, 0.02], [0.15, -0.23, 0.06], [0.23, -0.1, 0.05], [-0.15, -0.14, 0.04], [-0.2, -0.2, 0.0]]) { M.ink(0x5a3a22).tube([[x * 0.45, -0.03, 0.03], [x, y + 0.03, z]], 0.007, { seg: 4, n: 3 }); M.ink(0xd4301c, { gloss: 0.8, jit: 0.02, tint: (c, a, b) => blend(c, 0x3a0c08, ease(y - 0.035, y - 0.052, b)) }).ball(0.054, [x, y, z], { seg: 12 }); }
      M.ink(0x5f8a3c); leaf(M, [0.0, 0.17, 0.02], 1.3, 0.3, 0.2, 0.045, 0.2, { vein: 0x9cbf6a }); leaf(M, [0.0, 0.2, 0.02], -1.4, 0.35, 0.17, 0.04, 0.2, { vein: 0x9cbf6a }); });
    cord(M, 0.16, 0x9c2028, 0.16, 0.36);
  } },
  /* wolves' teeth on a cord, the largest in the middle */
  wolf_charm: { size: 0.14, up: 0.08, draw(M) {
    const at = (a) => [Math.sin(a) * 0.36, 0.12 - Math.cos(a) * 0.36, 0]; M.ink(CORD, { jit: 0.12 }).tube([...Array.from({ length: 13 }, (_, i) => at(-2.1 + i * 0.35)), [0.13, 0.42, -0.02], [0, 0.46, 0], [-0.13, 0.42, 0.02]], 0.017, { shut: true, n: 60, seg: 6 });
    [[0, 0.3], [0.5, 0.235], [-0.5, 0.235], [0.95, 0.18], [-0.95, 0.18]].forEach(([a, l], i) => { const p = at(a); M.put(p, [0, 0, a * 0.8], 1, () => { M.ink(0xefe4c6, { gloss: 0.5, jit: 0.02, tint: (c, x, y) => blend(c, 0xa07c48, 0.85 * ease(-l * 0.4, 0, y)) }).tube([[0, 0.04, 0], [0.012, -l * 0.35, 0.02], [0.004, -l * 0.72, 0.03], [-0.045, -l, 0.0]], (t) => Math.max(0.003, 0.05 * Math.pow(Math.sin(PI * mix(0.36, 1, t)), 0.8) * (0.7 + l)), { seg: 10, n: 16 }); M.ink(0x7a2a20, { jit: 0.1 }); for (const y of [-0.012, 0.014]) M.tube(Array.from({ length: 8 }, (_, k) => { const b = k / 8 * TAU; return [Math.sin(b) * 0.05, y, Math.cos(b) * 0.05]; }), 0.012, { shut: true, n: 14, seg: 5 }); }); if (i < 4) { const q = at((i % 2 ? 1 : -1) * (i < 2 ? 0.25 : 0.74)); M.ink(0x2f5b6a, { gloss: 0.6 }).ball(0.034, q, { seg: 10 }); } });
  } },
  /* a lump of amber the colour of strong tea, capped in worked gold, with a fly in it */
  amber_charm: { size: 0.08, up: 0.08, yaw: 0.25, draw(M) {
    M.put([0, -0.16, 0], null, 1, () => {
      M.ink(0xc8690e, { gloss: 1, jit: 0, tint: (c, x, y, z) => { const e = Math.hypot(x / 0.27, (y + 0.02) / 0.34); blend(c, 0xffb63e, 0.85 * ease(0.75, 0.1, e) + 0.3 * ease(-0.05, -0.3, y)); blend(c, 0x7a3206, 0.7 * ease(0.8, 1.05, e) + 0.25 * sat(noise(x * 7, y * 7, z * 7))); return 0.42; } }).ball(0.33, [0, 0, 0], { seg: 34, lump: 0.07, fine: 1.5, k: [0.84, 1, 0.56], wob: (e) => { if (e[1] > 0) { e[0] *= 1 - e[1] * 0.75; e[2] *= 1 - e[1] * 0.6; } } });
      /* the fly: a stain on the side toward the eye and on the other, as a thing inside is seen from both */
      for (const s of [1, -1]) M.put([0.015 * s, -0.045, s * 0.176], [s > 0 ? -0.1 : 0.1, s > 0 ? 0 : PI, 0.5], 1, () => { M.ink(0x2c1206, { gloss: 0.4, jit: 0 }).ball(0.032, [0, 0, 0], { k: [1, 1.25, 0.4], seg: 10 }).ball(0.022, [0, 0.052, 0], { k: [1.15, 0.9, 0.45], seg: 8 }).ball(0.034, [0, -0.065, 0], { k: [0.85, 1.6, 0.4], seg: 10 }); M.points([[0.03, 0.02, 1], [0.03, -0.01, 0], [0.028, -0.03, -1]].flatMap(([x, y, d]) => [1, -1].map((t) => [[x * t * 0.6, y, 0.004], [x * t + 0.055 * t, y + 0.035 * d, 0.0], 0.006]))); M.ink(0x9c5a1c, { gloss: 0.8 }); for (const t of [1, -1]) M.sheet((u, v) => { const l = v * 0.13, w = 0.026 * Math.sin(PI * Math.pow(v, 0.6)) * (u * 2 - 1); return [t * (0.012 + l * 0.42) + w * 0.9, 0.02 - l * 0.9 + w * 0.42 * t, 0.013]; }, 3, 6); });
      M.metal(GILT).lathe([[0.17, 0.2], [0.155, 0.25], [0.1, 0.3], [0.055, 0.335], [0.03, 0.36], [0.001, 0.365]], 20, (a, y, r) => (y < 0.22 ? r * (0.92 + 0.12 * Math.cos(a * 6)) : r)); M.tube(Array.from({ length: 10 }, (_, k) => { const b = k / 10 * TAU; return [Math.sin(b) * 0.042, 0.395 + Math.cos(b) * 0.042, 0]; }), 0.012, { shut: true, n: 18, seg: 6 }); });
    cord(M, 0.26, 0x4a2c18, 0.13, 0.26);
  } },
  /* a small silver bell, a band of leaves cut round it; seen from under, there is nothing in it to ring */
  silver_charm: { size: 0.07, up: -0.1, draw(M) {
    M.put([0, -0.14, 0], null, 1, () => { M.metal(SILVER, { tint: (c, x, y, z) => { const a = Math.atan2(x, z); blend(c, 0x59616c, 0.5 * ease(0.2, -0.05, y) * ease(-0.3, -0.12, y)); if (y > -0.12 && y < 0.0) { const k = Math.abs(Math.sin(a * 6 + (y + 0.06) * 26)); blend(c, 0x363d48, 0.95 * ease(0.42, 0.2, k)); } blend(c, 0x363d48, 0.85 * (bump(y + 0.125, 0.009) + bump(y - 0.008, 0.009))); } });
      M.lathe([[0.33, -0.34], [0.335, -0.325], [0.31, -0.29], [0.265, -0.22], [0.24, -0.13], [0.235, -0.12], [0.233, -0.1], [0.23, -0.08], [0.228, -0.06], [0.226, -0.04], [0.223, -0.02], [0.21, 0.0], [0.205, 0.01], [0.175, 0.11], [0.12, 0.18], [0.06, 0.21], [0.045, 0.22]], 84); M.metal(0x59616c).lathe([[0.33, -0.34], [0.3, -0.33], [0.25, -0.22], [0.21, -0.05], [0.15, 0.09], [0.001, 0.15]], 30);
      M.metal(SILVER).lathe([[0.045, 0.21], [0.06, 0.225], [0.045, 0.245], [0.02, 0.25]], 14).tube(Array.from({ length: 12 }, (_, k) => { const b = k / 12 * TAU; return [Math.sin(b) * 0.055, 0.3 + Math.cos(b) * 0.055, 0]; }), 0.016, { shut: true, n: 22, seg: 8 }); });
    cord(M, 0.21, 0x2c3a5a, 0.15, 0.32);
  } },

  // ---- what each unique creature leaves (game/loot.js, TROPHY): the finest things in the bag
  /* the gate's keeper: a great black coal, split, white hot within, still held in the burnt ends of its ribs */
  keeper_coal: { size: 0.3, up: 0.2, draw(M) {
    const vein = (x, y, z) => Math.min(Math.abs(noise(x * 3.4 + 7, y * 3.4, z * 3.4)), Math.abs(noise(x * 5.5, y * 5.5 + 3, z * 5.5)) * 1.3);
    M.ink(0x17110f, { gloss: 0.25, crease: 0.35, jit: 0.1, tint: (c, x, y, z) => { const v = vein(x, y, z) - 0.05 * ease(-0.1, 0.35, y), k = ease(0.11, 0.03, v); blend(c, 0xc22a08, ease(0.17, 0.09, v)); blend(c, 0xff7a18, k); blend(c, 0xffe9a8, ease(0.04, 0.0, v)); return Math.max(0, 0.95 * ease(0.16, 0.07, v)); } }).rock(0.35, [0, 0.02, 0], { fine: 14, cuts: 16, deep: 0.68, k: [1, 1.12, 0.95], wob: (q) => { const v = vein(q.x * 0.35, q.y * 0.39 + 0.02, q.z * 0.33); q.multiplyScalar(1 - 0.07 * ease(0.1, 0.02, v)); } });
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.35, s = Math.sin(a), c = Math.cos(a), h = 0.2 + 0.16 * (i % 2) + 0.07 * M.R(); M.ink(0x3a2f2a, { gloss: 0.2, jit: 0.08, tint: (q, x, y) => { blend(q, 0x8f8272, ease(-0.1, -0.4, y)); blend(q, 0xd8480e, 0.9 * ease(h - 0.1, h + 0.03, y)); return 0.8 * ease(h - 0.06, h + 0.04, y); } }).tube([[s * 0.05, -0.47, c * 0.05], [s * 0.27, -0.4, c * 0.27], [s * 0.42, -0.16, c * 0.42], [s * 0.43, 0.08, c * 0.43], [s * 0.34, h, c * 0.34]], (t) => 0.036 * (1 - 0.55 * t * t), { n: 20, seg: 8, flat: 0.7 }); }
    M.ink(0x2c2421, { jit: 0.1 }).ball(0.09, [0, -0.47, 0], { k: [1.2, 0.6, 1.2], lump: 0.3, seg: 12 });
    M.ink(0xffb040, { glow: 0.95 }); for (let i = 0; i < 7; i++) M.rock(0.008 + 0.009 * M.R(), [(M.R() - 0.5) * 0.4, 0.42 + M.R() * 0.16, (M.R() - 0.5) * 0.4], { fine: 1, cuts: 6 });
  } },
  /* a blade of grey stone from down its back, moss growing on it, two small flowers in the moss */
  troll_shard: { size: 0.6, up: 0.12, yaw: 0.25, draw(M) {
    const mossy = (x, y, z) => ease(0.02, 0.2, noise(x * 4 + 2, y * 3, z * 4) * 0.5 + (0.08 - y) * 0.55 - x * 0.5);
    const blade = (at, rot, k, seed) => M.put(at, rot, k, () => M.ink(0x7b807e, { crease: 0.4, jit: 0.07, tint: (c, x, y, z) => { blend(c, 0x4f5554, 0.8 * sat(noise(x * 9 + seed, y * 2.2, z * 9))); blend(c, 0xaeb6b2, 0.75 * ease(0.75, 1, Math.abs(x) / (0.23 * Math.max(0.05, 0.5 - y) + 0.03))); blend(c, 0x49612c, mossy(x, y, z)); } }).sheet((u, v) => { const a = (u === 1 ? 0 : u) * TAU, w = Math.pow(1 - v, 0.72) * (v < 0.12 ? 0.75 + v * 2.1 : 1), kx = 0.25 * w * (1 + 0.1 * noise(v * 7, seed, 1)), kz = 0.105 * w, ca = Math.cos(a), sa = Math.sin(a), y = -0.5 + v; return [Math.sign(sa) * Math.pow(Math.abs(sa), 1.25) * kx + 0.12 * v * v - 0.03 + 0.012 * noise(v * 16, a * 2, seed), y, Math.sign(ca) * Math.pow(Math.abs(ca), 1.25) * kz * (1 + 0.25 * noise(v * 9, a * 1.5, seed + 4))]; }, 26, 30));
    blade([0, 0, 0], [0, 0, 0], 1, 0); blade([-0.19, -0.27, 0.03], [0, 0.4, 0.3], 0.46, 11); blade([0.2, -0.32, -0.02], [0, -0.3, -0.28], 0.36, 23); M.ink(0x5d625f, { jit: 0.15, crease: 0.3 }).rock(0.25, [0, -0.47, 0], { k: [1.15, 0.42, 0.7], cuts: 18 });
    const L = [], R = M.R; for (let i = 0; i < 2600; i++) { const y = -0.52 + R() * 0.75, a = R() * TAU, w = Math.pow(Math.max(0, 0.5 - y), 0.72), x = Math.sin(a) * 0.25 * w + 0.12 * (y + 0.5) ** 2 - 0.03, z = Math.cos(a) * 0.105 * w; if (mossy(x, y, z) < 0.55) continue; L.push([[x * 0.98, y, z * 0.96], [x + Math.sin(a) * 0.022 + (R() - 0.5) * 0.02, y + 0.012 + R() * 0.02, z + Math.cos(a) * 0.034], 0.011]); } M.ink(0x6d9a35, { jit: 0.45 }).points(L);
    for (const [x, y, z] of [[-0.11, -0.2, 0.085], [-0.02, -0.33, 0.115]]) { M.ink(0xf3f1e2); for (let k = 0; k < 5; k++) M.ball(0.017, [x + Math.sin(k * 1.257) * 0.022, y + Math.cos(k * 1.257) * 0.022, z + 0.02], { k: [1, 1, 0.4], seg: 7 }); M.ink(0xe8b72e).ball(0.012, [x, y, z + 0.026], { seg: 7 }); }
  } },
  /* black slag from between its ribs, full of holes, and dull red in every hole */
  warm_cinder: { size: 0.14, up: 0.3, draw(M) {
    const R = M.R, H = Array.from({ length: 34 }, () => { const z = R() * 2 - 1, a = R() * TAU, s = Math.sqrt(1 - z * z); return [Math.cos(a) * s, z, Math.sin(a) * s, 0.1 + 0.15 * R()]; });
    const pit = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; let k = 0; for (const h of H) { const d = Math.hypot(x / l - h[0], y / l - h[1], z / l - h[2]) / h[3]; if (d < 1) k = Math.max(k, 1 - d * d); } return k; };
    M.ink(0x211a1a, { gloss: 0.18, crease: 0.6, jit: 0.16, tint: (c, x, y, z) => { const k = pit(x / 1.1, y / 0.86, z); blend(c, 0x4e4442, 0.6 * sat(noise(x * 11, y * 11, z * 11))); blend(c, 0x7e1606, ease(0.35, 0.6, k)); blend(c, 0xf0500c, ease(0.62, 0.9, k)); return 0.9 * ease(0.4, 0.8, k); } }).rock(0.44, [0, 0, 0], { fine: 18, cuts: 9, deep: 0.74, lump: 0.1, k: [1.1, 0.86, 1], wob: (q) => { const k = pit(q.x, q.y, q.z); q.multiplyScalar(1 - 0.2 * ease(0, 0.8, k) + 0.09 * noise(q.x * 2.4, q.y * 2.4 + 8, q.z * 2.4)); } });
  } },
  /* a cluster of clear ice, a small light standing in the middle of it, a drop at its foot */
  unmelting_ice: { size: 0.22, up: 0.16, draw(M) {
    const R = M.R, spar = (at, rot, l, r, seed) => M.put(at, rot, 1, () => M.ink(0x8fc6e8, { gloss: 1, crease: 0.2, jit: 0.16, tint: (c, x, y, z) => { blend(c, 0x3f86c0, 0.75 * ease(l * 0.45, 0, y)); blend(c, 0xe9f8ff, 0.85 * ease(l * 0.5, l, y)); const g = bump(y - l * 0.42, l * 0.24) * bump(x, r * 0.9); blend(c, 0xffffff, 0.95 * g); if (Math.abs(noise(x * 9 + seed, y * 6, z * 9)) < 0.07) blend(c, 0xf4fcff, 0.6); return 0.24 + 0.6 * g; } }).lathe([[r * 0.7, -0.06], [r, l * 0.12], [r * 0.98, l * 0.42], [r * 0.9, l * 0.72], [r * 0.3, l * 0.95], [0.002, l]], 6, (a, y, q) => q * (1 + 0.16 * Math.sin(a * 2 + seed))));
    spar([0, -0.42, 0], [0.03, 0.2, -0.04], 0.92, 0.185, 1); spar([0.14, -0.4, 0.05], [0.12, 0.5, -0.42], 0.62, 0.115, 2); spar([-0.15, -0.4, 0.03], [0.08, 1.1, 0.4], 0.68, 0.12, 3); spar([0.02, -0.4, 0.15], [0.5, 0.2, 0.06], 0.45, 0.1, 4); spar([-0.03, -0.4, -0.15], [-0.45, 0.8, 0.1], 0.55, 0.11, 5); spar([0.2, -0.42, -0.08], [-0.2, 0.1, -0.75], 0.36, 0.08, 6); spar([-0.2, -0.43, 0.08], [0.3, 0.1, 0.85], 0.33, 0.075, 7);
    M.ink(0xcfe9f6, { gloss: 0.9, crease: 0.3, jit: 0.1, glow: 0.12 }).rock(0.27, [0, -0.43, 0], { k: [1.15, 0.36, 1], cuts: 16 }); M.ink(0xbfe4f7, { gloss: 1, glow: 0.2, jit: 0 }); for (const [x, z] of [[0.22, 0.16], [-0.26, 0.12]]) M.ball(0.028, [x, -0.53, z], { k: [1, 1.35, 1], seg: 10 });
  } },
  /* the Faolchú's Mark (Session 3681): a disc of blackened bone, thick at one edge and never quite round, bored for a cord
     of sinew. Its face is cut as a word is cut, a stem and the strokes across it, and none of them where they should be */
  faolchu_mark: { size: 0.11, up: 0.12, yaw: 0.3, sway: 0.7, draw(M) {
    const line = [], N = 40; for (let i = 0; i < N; i++) { const a = i / N * TAU, r = 0.36 * (1 + 0.045 * Math.sin(a * 2 + 0.6) + 0.02 * Math.sin(a * 5 + 1.1) - 0.09 * bump(turn(a - 5.6), 0.13)); line.push([Math.cos(a) * r, Math.sin(a) * r - 0.1]); }
    const bore = Array.from({ length: 12 }, (_, i) => [Math.cos(-i / 12 * TAU) * 0.035, 0.17 + Math.sin(-i / 12 * TAU) * 0.035]);
    M.ink(0x2a231f, { gloss: 0.35, jit: 0.08, crease: 0.5, tint: (c, x, y, z) => { blend(c, 0x0f0c0b, 0.6 * ease(0.1, 0.5, noise(x * 5, y * 5, z * 5))); blend(c, 0x8a7a62, 0.55 * ease(0.3, 0.36, Math.hypot(x, y + 0.1))); if (Math.abs(noise(x * 13, y * 13, 4)) < 0.05) blend(c, 0x060505, 0.7); } }).plate(line, 0.085, [0, 0, 0], 0.02, [bore]);
    /* the carving: cut pale, and here and there still red at the bottom of the cut */
    const cut = (pts, r) => { M.ink(0xc9b996, { jit: 0.05, tint: (c, x, y) => { const g = ease(0.25, 0.6, noise(x * 6 + 3, y * 6, 1)); blend(c, 0xb03418, g); return 0.35 * g; } }).stroke(pts.map(([x, y]) => [x, y - 0.1, 0.0445]), r); };
    cut([[-0.02, -0.29], [0.0, -0.1], [-0.015, 0.06], [0.015, 0.2]], 0.011); for (const [x0, y0, x1, y1] of [[0, 0.12, 0.17, 0.16], [0, 0.07, 0.19, 0.1], [0, -0.02, -0.17, 0.05], [0, -0.07, -0.2, -0.02], [0, -0.12, -0.13, -0.09], [-0.13, -0.17, 0.12, -0.12], [-0.02, -0.22, 0.16, -0.24]]) cut([[x0, y0], [(x0 + x1) / 2, (y0 + y1) / 2 + 0.008], [x1, y1]], 0.0095);
    cut([[0.19, 0.03], [0.25, -0.05], [0.2, -0.13]], 0.008); cut([[-0.22, 0.13], [-0.14, 0.2]], 0.008);
    const sinew = { gloss: 0.3, jit: 0.1, tint: (c, x, y, z) => blend(c, 0x5a3d28, 0.6 * ease(-0.2, 0.5, noise(x * 18, y * 18, z * 18))) };
    M.ink(0xa98a63, sinew).tube([[0, 0.07, 0.055], [0.03, 0.16, 0.07], [0.12, 0.34, 0.02], [0.2, 0.46, -0.03], [0.08, 0.56, -0.04], [-0.1, 0.52, 0.0], [-0.17, 0.38, 0.03], [-0.05, 0.17, -0.02], [0, 0.07, -0.055]], 0.015, { n: 60, seg: 7 });
    M.ink(0x94744f, sinew).ball(0.036, [0.02, 0.2, 0.05], { lump: 0.2, k: [1, 0.8, 0.9], seg: 9 });
  } },
  /* what hung in the cage of ribs: a seed of white-gold light, its husk split open in four and a thread of light round it */
  light_seed: { size: 0.16, up: 0.2, draw(M) {
    M.ink(0xfff2c4, { glow: 1, jit: 0, tint: (c, x, y, z) => { blend(c, 0xffffff, ease(0.2, 0.02, Math.hypot(x, y * 0.6))); blend(c, 0xf5b942, 0.75 * ease(0.1, 0.36, Math.abs(y - 0.03))); blend(c, 0xf0a828, 0.5 * bump(Math.sin(Math.atan2(x, z) * 4), 0.16)); } }).lathe([[0.001, -0.33], [0.07, -0.26], [0.14, -0.14], [0.17, 0], [0.155, 0.13], [0.1, 0.27], [0.04, 0.38], [0.001, 0.43]], 28);
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + 0.3; M.ink(0xb58c3c, { gloss: 0.35, metal: 0.5, jit: 0.03, tint: (c, x, y) => { blend(c, 0xfff0b8, 0.75 * ease(-0.15, 0.2, y)); blend(c, 0x6b4a1c, 0.7 * ease(-0.3, -0.45, y)); } }).sheet((u, v) => { const e = (u * 2 - 1), w = 0.5 * Math.pow(Math.sin(PI * mix(0.1, 1, v)), 0.8), b = a + e * w, y = -0.45 + v * 0.62, r = 0.05 + 0.24 * Math.sin(v * 1.9) + 0.16 * v * v * v; return [Math.sin(b) * r, y + 0.03 * e * e, Math.cos(b) * r]; }, 6, 14); }
    M.metal(0xc79a44).ball(0.055, [0, -0.45, 0], { seg: 12, k: [1, 0.8, 1] });
    M.ink(0xffe7a0, { glow: 0.95, jit: 0 }); for (const [t, r] of [[0.35, 0.42], [-0.5, 0.36]]) M.put([0, 0.1, 0], [t, 0, t * 0.6], 1, () => M.tube(Array.from({ length: 16 }, (_, k) => { const b = k / 16 * TAU; return [Math.sin(b) * r, 0, Math.cos(b) * r]; }), 0.0055, { shut: true, n: 48, seg: 5 }).ball(0.02, [r, 0, 0], { seg: 8 }));
  } },
  /* the Sky Leviathan's (Session 3671): a pale spine, swollen at its joint, with a rag of see-through web along it, and the cold light still in the break */
  sail_rib: { size: 0.3, up: 0.16, yaw: 0.35, draw(M) {
    const bone = { crease: 0.3, jit: 0.06, gloss: 0.2, tint: (c, x, y, z) => { blend(c, 0x8f7f66, 0.6 * sat(noise(x * 9, y * 3, z * 9) + 0.1)); blend(c, 0xf0e9d8, 0.4 * sat(noise(x * 5, y * 11, z * 5))); } }, at = (t) => [-0.3 + 0.62 * t, -0.42 + 0.92 * t - 0.12 * t * t, 0.07 * Math.sin(t * 2.6)];
    M.ink(0xd8cdb4, bone).tube(Array.from({ length: 12 }, (_, i) => at(i / 11)), (t) => 0.056 * Math.pow(1 - t, 0.6) + 0.028 * bump(t - 0.44, 0.05) + 0.005, { seg: 12, n: 46 }); M.ball(0.075, at(0), { seg: 16, lump: 0.16, k: [1.1, 0.8, 1] });
    M.ink(0x8fd0ff, { glow: 0.8, jit: 0 }).ball(0.036, [-0.335, -0.468, 0.0], { seg: 10, k: [1, 0.6, 1] });
    M.ink(0x9fc4d6, { gloss: 0.5, jit: 0.05, tint: (c, x, y) => { blend(c, 0xe6f4fa, 0.7 * ease(0.2, 0.05, Math.abs(((x - y) * 9) % 1 - 0.5))); } }).sheet((u, v) => { const p = at(0.16 + 0.7 * u), w = (0.34 * Math.sin(Math.min(1, u * 1.6 + 0.25) * 1.57) * (1 - 0.55 * u) + 0.05 * Math.sin(u * 31) + 0.03 * Math.sin(u * 13)) * v; return [p[0] + w * 0.82, p[1] - w * 0.6, p[2] + 0.03 * Math.sin(u * 9 + v * 3)]; }, 30, 7);
    M.ink(0xcbbfa6, bone).tube([at(0.3), [0.09, -0.27, 0.05], [0.26, -0.36, 0.03]], (t) => 0.016 * (1 - t) + 0.004, { seg: 7 });
  } },
  /* a chip of dressed stone from an arch, carved on its face, standing in the air over its own crumbs */
  hanging_stone: { size: 0.24, up: 0.2, yaw: 0.45, draw(M) {
    const stone = { crease: 0.35, jit: 0.09, tint: (c, x, y, z) => { blend(c, 0x6e695e, 0.6 * sat(noise(x * 8, y * 8, z * 8) + 0.1)); blend(c, 0xc9c2b0, 0.4 * sat(noise(x * 3, y * 3 + 5, z * 3))); } };
    M.put([0, 0.13, 0], [0.06, 0, 0.13], 1, () => {
      /* one wedge of the arch: narrow below, broad above, broken along one end; a roll and a hollow down its edge, a knot on its face */
      M.ink(0xa39c8b, stone).plate([[-0.2, -0.24], [0.13, -0.26], [0.2, -0.16], [0.17, -0.06], [0.27, 0.05], [0.24, 0.14], [0.31, 0.22], [0.1, 0.29], [-0.12, 0.29], [-0.31, 0.24]], 0.3, [0, 0, 0], 0.018);
      M.ink(0xb3ac9a, stone).tube([[-0.2, -0.215, 0.15], [0.12, -0.235, 0.15]], 0.032, { seg: 9 }).tube([[-0.27, 0.215, 0.152], [-0.1, 0.262, 0.152], [0.1, 0.262, 0.152], [0.26, 0.2, 0.152]], 0.028, { seg: 9 });
      const K = Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU; return [Math.sin(a * 2) * 0.115 - 0.02, Math.sin(a * 3) * 0.095 + 0.005, 0.158 + 0.013 * Math.cos(a * 5)]; }); M.tube(K, 0.0175, { shut: true, n: 90, seg: 6 });
      M.ink(0x9fc8ff, { glow: 0.85, jit: 0 }).tube([[-0.1, -0.05, 0.151], [-0.02, 0.0, 0.152], [0.05, 0.02, 0.152]], 0.006, { seg: 4 });
    });
    M.ink(0x958e7e, stone); for (const [x, y, z, r] of [[0.08, -0.24, 0.05, 0.062], [-0.11, -0.3, -0.03, 0.046], [0.17, -0.38, -0.06, 0.034], [-0.02, -0.42, 0.09, 0.03], [-0.17, -0.45, 0.06, 0.021], [0.33, -0.1, 0.02, 0.036]]) M.rock(r, [x, y, z], { fine: 3, cuts: 12, deep: 0.55 });
    M.ink(0xa9d0ff, { glow: 0.8, jit: 0 }); for (const [r, y] of [[0.17, -0.16], [0.11, -0.34]]) M.put([0, y, 0], [0.06, 0, 0.1], 1, () => M.tube(Array.from({ length: 16 }, (_, k) => { const b = k / 16 * TAU; return [Math.sin(b) * r, 0, Math.cos(b) * r]; }), 0.0048, { shut: true, n: 40, seg: 5 }));
  } },
  /* a heart of grey stone, as a beast's is and not as a card's, with its broken vessels and a pale seam that is not quite still */
  stone_heart: { size: 0.16, up: 0.12, yaw: 0.2, draw(M) {
    const seam = (x, y, z) => Math.abs(x * 0.9 + y * 0.55 + 0.05 + 0.05 * noise(y * 7, z * 7, 1)); const st = (hex) => ({ crease: 0.5, jit: 0.07, gloss: 0.12, tint: (c, x, y, z) => { blend(c, 0x54575a, 0.7 * sat(noise(x * 7, y * 7, z * 7) + 0.15)); blend(c, 0xb9bcba, 0.45 * sat(noise(x * 16, y * 16, z * 16))); } });
    M.put([0, -0.06, 0], [0, 0, 0.16], 1, () => {
      M.ink(0x8a8d8c, { crease: 0.5, jit: 0.06, gloss: 0.14, tint: (c, x, y, z) => { blend(c, 0x55585b, 0.75 * sat(noise(x * 6, y * 6, z * 6) + 0.1)); blend(c, 0xb9bcba, 0.4 * sat(noise(x * 16, y * 16, z * 16))); const s = seam(x, y, z); blend(c, 0xe8f4ff, ease(0.034, 0.016, s)); return 0.8 * ease(0.032, 0.014, s); } });
      M.ball(0.36, [0, 0, 0], { seg: 84, lump: 0.07, fine: 3, k: [0.92, 1.16, 0.76], wob: (e) => { const t = (e[1] + 0.42) / 0.84; const w = 0.32 + 0.78 * Math.pow(sat(t), 0.62); e[0] = e[0] * w - 0.09 * (1 - t) + 0.02; e[2] *= w; const g = 0.03 * bump(e[0] - 0.05 - 0.35 * (e[1]), 0.045); if (e[2] > 0) e[2] -= g; } });
      M.ink(0x84878a, st()).ball(0.15, [0.17, 0.25, 0.04], { seg: 18, k: [1.05, 0.8, 0.95], lump: 0.12 }).ball(0.13, [-0.18, 0.25, 0.03], { seg: 18, k: [1, 0.85, 0.95], lump: 0.12 });
      const pipe = (P, r) => { M.ink(0x8f9291, st()).tube(P, (t) => r * (1 + 0.12 * Math.sin(t * 7)), { seg: 13, n: 18 }); const e = P[P.length - 1], b = P[P.length - 2], d = V(e[0] - b[0], e[1] - b[1], e[2] - b[2]).normalize().multiplyScalar(0.004); M.ink(0x2c2e31).ball(r * 0.66, [e[0] + d.x, e[1] + d.y, e[2] + d.z], { seg: 10, k: [1 - Math.abs(d.x) * 200, 1 - Math.abs(d.y) * 200, 1] }); };
      pipe([[0.0, 0.2, 0.05], [-0.01, 0.4, 0.07], [0.07, 0.53, 0.03], [0.2, 0.52, -0.03]], 0.078); pipe([[-0.12, 0.25, 0], [-0.17, 0.42, 0], [-0.19, 0.55, 0.0]], 0.058); pipe([[0.12, 0.2, 0.12], [0.02, 0.33, 0.17], [-0.1, 0.4, 0.15]], 0.056);
    });
  } },
  /* black, wide enough to sleep under, the claws on it still, and its head */
  bear_pelt: { size: 2.1, up: 0.05, sway: 0.75, draw(M) {
    const at = hide(M, { hex: 0x2a2320, back: 0x8c6a48, leg: 0.27, thin: 0.21, neck: 0.1, hair: 3400, long: 0.1, tint: (c, x, y) => { blend(c, 0x5e4632, 0.7 * sat(noise(x * 5, y * 5, 2) - 0.1) + 0.6 * ease(0.34, 0.5, Math.hypot(x, y))); blend(c, 0x0f0c0c, 0.6 * bump(x, 0.08)); } }), fur = { jit: 0.25, crease: 0.9 };
    for (const a of LEG) { const p = at(a, 0.98), s = Math.sign(p[0]), d = Math.sign(p[1]); M.ink(0x1e1816, fur).ball(0.075, [p[0], p[1], p[2] + 0.015], { k: [1.05, 0.9, 0.5], seg: 12, lump: 0.15 }); for (let i = 0; i < 5; i++) { const u = (i - 2) * 0.03, ox = u * -d * s * 0.7 + s * 0.045, oy = u * 0.7 + d * 0.05; M.ink(0xe9dcba, { gloss: 0.6, jit: 0.02, tint: (c, x, y) => blend(c, 0x6b5234, ease(0.05, 0.0, Math.hypot(x - p[0] - ox, y - p[1] - oy))) }).tube([[p[0] + ox, p[1] + oy, p[2] + 0.025], [p[0] + ox + s * 0.032, p[1] + oy + d * 0.034, p[2] + 0.05], [p[0] + ox + s * 0.058, p[1] + oy + d * 0.07, p[2] + 0.02]], cone(0.0135, 0.002, 0.6), { seg: 6, n: 7 }); } }
    M.put([0, 0.5, 0.0], [0.25, 0, 0], 1, () => { M.ink(0x2a211d, fur).ball(0.135, [0, 0, 0], { k: [1.02, 0.98, 0.62], seg: 18, lump: 0.08 }).ball(0.05, [0.105, 0.1, -0.01], { k: [1, 1, 0.55], seg: 10 }).ball(0.05, [-0.105, 0.1, -0.01], { k: [1, 1, 0.55], seg: 10 }); M.ink(0x6d4e34, fur).ball(0.075, [0, -0.045, 0.075], { k: [0.95, 0.85, 0.8], seg: 14 }); M.ink(0x0c0a0a, { gloss: 0.9 }).ball(0.027, [0, -0.025, 0.135], { k: [1.25, 0.85, 0.7], seg: 10 }).ball(0.014, [0.052, 0.03, 0.082], { seg: 8 }).ball(0.014, [-0.052, 0.03, 0.082], { seg: 8 });
      const L = [], R = M.R; for (let i = 0; i < 260; i++) { const a = R() * TAU, r = 0.12 + 0.02 * R(); L.push([[Math.sin(a) * r, Math.cos(a) * r, -0.01], [Math.sin(a) * (r + 0.05), Math.cos(a) * (r + 0.045) - 0.02, 0.01], 0.012]); } M.ink(0x2a211d, { jit: 0.35 }).points(L); });
  } },
  /* the white bear's: longer in the neck, yellowing to its edge, a black nose (Session 4016) */
  white_pelt: { size: 2.2, up: 0.05, sway: 0.75, draw(M) {
    const at = hide(M, { hex: 0xe4dfd2, back: 0x2a2624, leg: 0.28, thin: 0.2, neck: 0.16, hair: 3400, long: 0.12, tint: (c, x, y) => { blend(c, 0xb9a883, 0.75 * ease(0.26, 0.5, Math.hypot(x, y)) + 0.3 * sat(noise(x * 5, y * 5, 2))); blend(c, 0xffffff, 0.6 * bump(x, 0.1)); } }), fur = { jit: 0.12, crease: 0.9 };
    for (const a of LEG) { const p = at(a, 0.98), s = Math.sign(p[0]), d = Math.sign(p[1]); M.ink(0xcfc6b0, fur).ball(0.082, [p[0], p[1], p[2] + 0.015], { k: [1.1, 0.9, 0.5], seg: 12, lump: 0.15 }); for (let i = 0; i < 5; i++) { const u = (i - 2) * 0.03, ox = u * -d * s * 0.7 + s * 0.05, oy = u * 0.7 + d * 0.055; M.ink(0x24211f, { gloss: 0.6, jit: 0.02 }).tube([[p[0] + ox, p[1] + oy, p[2] + 0.025], [p[0] + ox + s * 0.03, p[1] + oy + d * 0.034, p[2] + 0.05], [p[0] + ox + s * 0.05, p[1] + oy + d * 0.064, p[2] + 0.02]], cone(0.0135, 0.002, 0.6), { seg: 6, n: 7 }); } }
    M.put([0, 0.58, 0.0], [0.25, 0, 0], 1, () => { M.ink(0xe0d9c8, fur).ball(0.12, [0, 0, 0], { k: [0.95, 1.15, 0.6], seg: 18, lump: 0.05 }).ball(0.034, [0.1, 0.06, -0.01], { k: [1, 1, 0.55], seg: 10 }).ball(0.034, [-0.1, 0.06, -0.01], { k: [1, 1, 0.55], seg: 10 }).ball(0.07, [0, 0.09, 0.05], { k: [0.85, 1.35, 0.75], seg: 14 }); M.ink(0x0c0a0a, { gloss: 0.9 }).ball(0.027, [0, 0.185, 0.075], { k: [1.2, 0.8, 0.7], seg: 10 }).ball(0.013, [0.05, 0.045, 0.082], { seg: 8 }).ball(0.013, [-0.05, 0.045, 0.082], { seg: 8 }); });
  } },
  /* a snow troll's horn: ridged, curled back on itself, white with rime at the root and along the outside (Session 4016) */
  rimed_horn: { size: 0.6, up: 0.08, yaw: 0.2, draw(M) {
    const P = []; for (let i = 0; i < 16; i++) { const t = i / 15, a = -0.6 + t * 4.3, r = 0.42 - t * 0.2; P.push([Math.cos(a) * r - 0.02, Math.sin(a) * r, 0.24 * t * t - 0.08]); }
    M.ink(0x4b4640, { gloss: 0.3, jit: 0.05, crease: 0.4, tint: (c, x, y, z) => { blend(c, 0x2a2623, 0.7 * sat(noise(x * 14, y * 14, z * 14))); blend(c, 0xdff0fa, 0.95 * ease(0.33, 0.44, Math.hypot(x + 0.02, y) + 0.05 * noise(x * 9, y * 9, z * 9))); } }).tube(P, (t) => mix(0.15, 0.012, Math.pow(t, 0.8)) * (1 + 0.09 * Math.sin(t * 95)), { n: 120, seg: 18 });
    const [x, y, z] = P[0], R = M.R; M.ink(0x2c2f35, { crease: 0.4, jit: 0.1 }).ball(0.155, [x, y - 0.03, z], { k: [1, 0.4, 1], seg: 14, lump: 0.2 });
    for (let i = 0; i < 9; i++) { const a = R() * TAU, l = 0.08 + R() * 0.1; M.ink(0xbfe2f5, { gloss: 0.8, jit: 0.04 }).tube([[x + Math.cos(a) * 0.13, y + 0.01, z + Math.sin(a) * 0.13], [x + Math.cos(a) * 0.16, y - l, z + Math.sin(a) * 0.15]], cone(0.022, 0.002, 0.8), { seg: 5, n: 4 }); }
  } },
  /* the iron from a round shield's middle, dented, on a splintered end of plank (Session 4016) */
  ring_boss: { size: 0.4, up: 0.12, yaw: 0.35, draw(M) {
    M.ink(0x7a2c22, { jit: 0.1, crease: 0.4, tint: (c, x, y, z) => { blend(c, 0x6d5a45, sat(noise(x * 6, y * 22, 3) + 0.1)); } }).put([0, 0, -0.1], [0, 0, 0.12], 1, () => { M.ball(0.4, [0.02, 0.1, 0], { k: [1.05, 0.22, 0.06], seg: 14, fine: 2 }).ball(0.4, [-0.03, -0.08, 0], { k: [0.92, 0.23, 0.06], seg: 14, fine: 2 }); });
    M.put([0, 0, -0.05], [PI / 2, 0, 0], 1, () => { M.metal(0x6d737b, { jit: 0.08, tint: (c, x, y, z) => { blend(c, 0x3a2e28, 0.6 * sat(noise(x * 9, y * 9, z * 9))); } }).lathe([[0.36, 0], [0.37, 0.015], [0.24, 0.03], [0.225, 0.1], [0.17, 0.19], [0.08, 0.235], [0.001, 0.245]], 30); for (let i = 0; i < 8; i++) M.metal(0xa9afb6).ball(0.022, [Math.sin(i * TAU / 8) * 0.3, 0.03, Math.cos(i * TAU / 8) * 0.3], { seg: 8 }); });
  } },
  /* a cow's horn bound in black iron, on its strap */
  chief_horn: { size: 0.45, up: 0.1, yaw: 0.0, draw(M) {
    const P = [[0.42, 0.12, 0], [0.24, -0.08, 0.01], [0.0, -0.17, 0.01], [-0.24, -0.1, 0], [-0.4, 0.1, -0.01], [-0.43, 0.32, -0.02]], cv = new THREE.CatmullRomCurve3(P.map((p) => V(...p))), r = (t) => mix(0.135, 0.028, Math.pow(t, 0.8));
    M.ink(0xd9c08c, { gloss: 0.55, jit: 0.03, tint: (c, x, y, z) => { const t = (0.42 - x) / 0.84; blend(c, 0x5a3c22, 0.9 * ease(0.45, 0.95, t + 0.1 * noise(x * 4, y * 12, z * 12))); blend(c, 0xf2e4bd, 0.5 * sat(noise(x * 3, y * 13, z * 13))); } }).tube(P, r, { n: 50, seg: 22 });
    M.ink(0x1c120a).put([0.422, 0.122, 0], [0, 0, -0.84], 1, () => M.lathe([[0.001, 0.004], [0.118, 0.006]], 20));
    const ring = (t, w, k = 1.07) => { const p = cv.getPointAt(t), d = cv.getTangentAt(t), q = r(t) * k; M.put([p.x, p.y, p.z], [0, 0, Math.atan2(d.y, d.x) - PI / 2], 1, () => { M.metal(0x34373d, { jit: 0.06 }).lathe([[q * 0.9, -w], [q * 1.04, -w], [q * 1.1, -w * 0.6], [q * 1.1, w * 0.6], [q * 1.02, w], [q * 0.88, w]], 24); for (let i = 0; i < 8; i++) M.metal(0x777d86).ball(0.013, [Math.sin(i * TAU / 8) * q * 1.12, 0, Math.cos(i * TAU / 8) * q * 1.12], { seg: 6 }); }); return p; };
    ring(0.03, 0.05, 1.02); const a = ring(0.27, 0.026), b = ring(0.72, 0.024); ring(0.5, 0.014); M.metal(0x2c2f34).put([-0.43, 0.33, -0.02], [0, 0, 0.1], 1, () => M.lathe([[0.034, -0.05], [0.04, 0.0], [0.026, 0.05], [0.044, 0.1], [0.05, 0.11], [0.02, 0.1]], 16));
    M.ink(0x3a2314, { gloss: 0.15, jit: 0.08 }).tube([[a.x, a.y + 0.09, 0.0], [a.x + 0.03, 0.2, 0.03], [0.1, 0.4, 0.05], [-0.06, 0.46, 0.0], [-0.22, 0.36, -0.04], [b.x + 0.03, 0.16, -0.02], [b.x, b.y + 0.06, 0]], 0.026, { n: 40, seg: 6, flat: 0.4 });
  } },
  /* silver: a small blade laid across a ring, a rag of the red cloak still caught in it */
  duelist_clasp: { size: 0.1, up: 0.08, yaw: 0.3, draw(M) {
    M.ink(0x9c1420, { jit: 0.06, tint: (c, x, y) => c.multiplyScalar(0.85 + 0.2 * Math.sin(x * 26 + y * 5)) }).sheet((u, v) => { const x = (u - 0.5) * mix(0.34, 0.66, v), y = 0.13 - v * 0.6 - 0.05 * Math.abs(Math.sin(u * 17)) * v * v + 0.07 * (u - 0.4) * v; return [x, y, -0.055 + 0.035 * Math.sin(x * 26) * (0.3 + v)]; }, 30, 12);
    const ring = Array.from({ length: 28 }, (_, i) => { const a = i / 28 * TAU; return [Math.sin(a) * 0.32, 0.02 + Math.cos(a) * 0.32, 0]; }); M.metal(SILVER, { tint: (c, x, y, z) => { blend(c, 0x646d79, 0.8 * ease(0.55, 0.9, Math.sin(Math.atan2(x, y - 0.02) * 22 + Math.hypot(x, y) * 60)) * ease(-0.75, 0.2, Math.sin(Math.atan2(x, y) + 0.4))); } }).tube(ring, 0.047, { shut: true, n: 72, seg: 12, flat: 0.7 });
    M.metal(0xf1f5fa).put([0, 0.02, 0.055], [0, 0, -0.78], 1, () => { const B = (s) => M.sheet((u, v) => { const y = mix(-0.17, 0.5, v), w = 0.042 * (v > 0.8 ? (1 - v) / 0.2 : 1 - 0.15 * v), e = u * 2 - 1; return [e * w, y, s * 0.017 * (1 - Math.abs(e)) * (v > 0.98 ? 0.2 : 1)]; }, 4, 14); M.ink(M.hex, { ...M.o, crease: 0.2 }); B(1); B(-1); M.metal(GILT).tube([[-0.12, -0.15, 0.02], [-0.05, -0.18, 0], [0.05, -0.18, 0], [0.12, -0.15, 0.02]], (t) => 0.021 + 0.01 * Math.abs(t - 0.5), { seg: 8, n: 12 }); M.ink(0x42181a, { jit: 0.1 }); for (let i = 0; i < 6; i++) M.ball(0.027, [0, -0.215 - i * 0.032, 0], { k: [1, 0.72, 0.85], seg: 9 }); M.metal(GILT).ball(0.04, [0, -0.425, 0], { seg: 12 }); });
    M.metal(SILVER); for (const [x, y] of [[0.17, 0.19], [-0.17, -0.15]]) M.ball(0.036, [x, y, 0.045], { seg: 10, k: [1.4, 1.4, 0.9] }); M.ink(0xc4122c, { gloss: 1, jit: 0, glow: 0.15 }).ball(0.043, [0, 0.35, 0.035], { seg: 12, k: [1, 1, 0.7] });
  } },
  /* pale, hooked, and out of the oak it grew from */
  mimic_tooth: { size: 0.2, up: 0.1, yaw: 0.15, draw(M) {
    M.ink(0xf1e7cc, { gloss: 0.6, jit: 0.02, tint: (c, x, y, z) => { blend(c, 0xa8763c, 0.9 * ease(0.0, -0.24, y + 0.05 * noise(x * 18, y * 3, z * 18))); if (Math.abs(noise(x * 15, y * 2.4, z * 15)) < 0.05) blend(c, 0xb89a68, 0.6); } }).tube([[-0.09, -0.36, 0], [-0.13, -0.12, 0.01], [-0.09, 0.12, 0.01], [0.04, 0.33, 0], [0.24, 0.45, -0.01], [0.36, 0.42, -0.01]], (t) => Math.max(0.003, 0.148 * Math.pow(1 - t, 0.75)), { n: 40, seg: 16, flat: 0.85 });
    M.ink(0xa23a3a, { gloss: 0.7, jit: 0.04 }).ball(0.175, [-0.09, -0.27, 0], { k: [1.05, 0.42, 0.95], lump: 0.18, fine: 4, seg: 22 });
    const oak = { jit: 0.09, crease: 0.4, tint: (c, x, y, z) => { c.multiplyScalar(0.8 + 0.3 * Math.sin(z * 50 + 5 * noise(x * 2.5, y * 9, z * 5))); } }; M.ink(0x7a5030, oak).box(0.6, 0.15, 0.3, [-0.03, -0.41, 0], 0.012, [0, 0, 0.03]);
    const S = []; for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, y = -0.47 + M.R() * 0.13, z = (M.R() - 0.5) * 0.27; S.push([[-0.03 + s * 0.27, y, z], [-0.03 + s * (0.33 + M.R() * 0.13), y + (M.R() - 0.5) * 0.06, z * 1.08], 0.024]); } M.ink(0xb98a56, { jit: 0.3 }).points(S); M.metal(0x4a4e55, { jit: 0.1 }).box(0.075, 0.175, 0.325, [0.17, -0.405, 0], 0.01, [0, 0, 0.03]).ball(0.022, [0.17, -0.4, 0.165], { seg: 8 }).ball(0.022, [0.17, -0.318, 0.08], { seg: 8 });
  } },
  /* a grey bag the size of a fist, veined, with the two ducts it hung by and a green drop at the end of one */
  venom_sac: { size: 0.13, up: 0.15, yaw: 0.2, draw(M) {
    const vein = (x, y, z) => Math.abs(noise(x * 4.2, y * 3.2 + 2, z * 4.2)); M.ink(0x8e8a94, { gloss: 0.85, jit: 0.02, tint: (c, x, y, z) => { blend(c, 0x6f8a3e, 0.85 * ease(0.05, -0.4, y)); blend(c, 0xa8d23c, 0.65 * bump(Math.hypot(x, y + 0.24, z - 0.2), 0.2)); blend(c, 0x542a52, 0.85 * ease(0.075, 0.02, vein(x, y, z))); return 0.25 * bump(Math.hypot(x, y + 0.24), 0.26); } });
    M.ball(0.4, [0, -0.13, 0], { seg: 84, lump: 0.08, fine: 2.4, k: [0.94, 0.95, 0.82], wob: (e) => { const t = sat((e[1] + 0.38) / 0.76); const w = 1.08 - 0.55 * t * t; e[0] = e[0] * w * (1 + 0.06 * Math.cos(e[1] * 16)); e[2] *= w; if (e[1] > 0.12) e[1] -= 0.07 * bump(e[0], 0.05); } });
    M.ink(0x9b8f98, { gloss: 0.7, tint: (c, x, y) => blend(c, 0x5e3a50, 0.7 * ease(0.2, 0.45, y)) }).tube([[0.1, 0.14, 0], [0.15, 0.3, 0.02], [0.24, 0.4, 0.05], [0.33, 0.36, 0.08]], (t) => 0.062 - 0.03 * t, { seg: 11, n: 18 }).tube([[-0.1, 0.14, 0], [-0.13, 0.32, 0], [-0.1, 0.47, -0.02]], (t) => 0.06 - 0.026 * t + 0.012 * Math.sin(t * 12), { seg: 11, n: 18 });
    M.ink(0xa9e02c, { gloss: 1, glow: 0.45, jit: 0 }).ball(0.036, [0.345, 0.335, 0.085], { seg: 12 }).ball(0.036, [0.35, 0.235, 0.09], { seg: 12, k: [0.85, 1.25, 0.85], wob: (e) => { if (e[1] > 0) { e[0] *= 1 - e[1] * 16; e[2] *= 1 - e[1] * 16; } } });
  } },
  /* seven long spines banded dark and pale, in a fan, bound with sinew */
  stalker_quills: { size: 0.45, up: 0.1, draw(M) {
    for (let i = 0; i < 7; i++) { const s = (i - 3) / 3, l = 0.5 - Math.abs(s) * 0.12, z = (i % 2 - 0.5) * 0.07; M.ink(0xefe5cb, { gloss: 0.7, jit: 0.02, tint: (c, x, y) => { const k = Math.sin(y * 25 + i * 0.9 + 0.4); blend(c, 0x1d1714, 0.97 * ease(-0.12, 0.12, k)); blend(c, 0x17120f, ease(l - 0.17, l - 0.1, y)); blend(c, 0x8a2a1c, 0.6 * ease(-0.36, -0.45, y)); } }).tube([[-s * 0.06, -0.48, -z], [s * 0.015, -0.24, 0], [s * 0.17, 0.1, z], [s * 0.4, l, z * 1.5]], (t) => Math.max(0.002, 0.027 * Math.pow(Math.sin(PI * mix(0.22, 1, t)), 0.7)), { seg: 9, n: 36 }); }
    M.ink(0xb48e62, { gloss: 0.3, jit: 0.1 }); tie(M, -0.24, 0.076, 6, 0xb48e62, 0.014, 0.75);
  } },

  // ---- what a quest wants
  /* a tag of grey oak with its corners rounded by a hook, a hole in it, a loop of tarred string, and a line of white paint across (Session 3931) */
  ship_tag: { size: 0.16, up: 0.1, yaw: 0.25, sway: 0.8, draw(M) {
    const oak = { jit: 0.06, tint: (c, x, y, z) => { c.multiplyScalar(0.82 + 0.26 * Math.sin(x * 46 + 5 * noise(x * 7, y * 2.4, z * 4))); blend(c, 0x2c2017, 0.7 * ease(0.09, 0.05, Math.hypot(x, y - 0.33))); } };
    M.ink(0x8a7458, oak).box(0.42, 0.86, 0.07, [0, -0.06, 0], 0.035); M.ink(0x14100c).ball(0.045, [0, 0.29, 0.036], { k: [1, 1, 0.15], seg: 14 }).ball(0.045, [0, 0.29, -0.036], { k: [1, 1, 0.15], seg: 14 });
    M.ink(0x2f2519, { jit: 0.12 }).tube([[0, 0.29, 0.05], [0.07, 0.42, 0.03], [0.04, 0.6, 0], [-0.05, 0.6, 0], [-0.07, 0.42, -0.03], [0, 0.29, -0.05]], 0.014, { n: 36, seg: 7 });
    M.ink(0xe9e2d0, { jit: 0.03 }); for (let i = 0; i < 8; i++) { const y = 0.13 - i * 0.072; M.box(0.02, 0.045, 0.006, [-0.02 + 0.012 * Math.sin(i * 2.3), y, 0.04], 0.004, [0, 0, 0.3 * Math.sin(i * 1.7)]).box(0.09 + 0.03 * Math.sin(i * 3.1), 0.012, 0.006, [0.02, y - 0.02, 0.04], 0.004); }
  } },
  /* half a paper tag, torn across, on a loop of string; and both halves tied together (Session 3962) */
  half_tag: { size: 0.16, up: 0.1, yaw: 0.25, sway: 0.8, draw(M) { paperTag(M, [1]); } },
  half_tag_nine: { size: 0.16, up: 0.1, yaw: -0.2, sway: 0.8, draw(M) { paperTag(M, [-1]); } },
  whole_tag: { size: 0.18, up: 0.1, yaw: 0.2, sway: 0.8, draw(M) { paperTag(M, [-1, 1]); } },
  /* a smith's tongs, older than Bram: two long reins crossed at the rivet, the jaws a little open, the grips worn bright */
  brams_tongs: { size: 0.6, up: 0.08, yaw: 0.2, sway: 0.7, draw(M) {
    for (const s of [-1, 1]) {
      const z = s * 0.018; M.metal(s > 0 ? 0x565960 : 0x4c4f55, { jit: 0.08 }).tube([[s * 0.13, -0.46, z], [s * 0.115, -0.26, z], [s * 0.06, -0.04, z], [0, 0.17, z], [-s * 0.075, 0.27, z], [-s * 0.085, 0.36, z], [-s * 0.03, 0.46, z]], (t) => (t > 0.86 ? 0.026 : 0.019 + 0.012 * bump(t - 0.62, 0.16)), { seg: 10, n: 40 });
      M.metal(0x9a968c, { jit: 0.03 }).tube([[s * 0.13, -0.465, z], [s * 0.125, -0.36, z], [s * 0.115, -0.26, z]], (t) => 0.0225 + 0.003 * Math.sin(t * PI), { seg: 10, n: 14 });
    }
    M.metal(0x8d8a82, { jit: 0.03 }).put([0, 0.17, 0], [PI / 2, 0, 0], 1, () => M.lathe([[0.001, -0.052], [0.026, -0.05], [0.036, -0.036], [0.036, 0.036], [0.026, 0.05], [0.001, 0.052]], 18));
  } },
  /* a small heavy box of dark oak strapped in iron, a great lock on its face */
  strongbox: { size: 0.4, up: 0.32, yaw: 0.45, draw(M) {
    const oak = { jit: 0.08, tint: (c, x, y, z) => c.multiplyScalar(0.84 + 0.24 * Math.sin(y * 62 + 5 * noise(x * 3, y * 9, z * 3))) }; M.ink(0x5b3a22, oak).box(0.88, 0.4, 0.56, [0, -0.12, 0], 0.012); M.ink(0x66432a, oak).box(0.9, 0.17, 0.58, [0, 0.18, 0], 0.03); M.metal(0x2f3238, { jit: 0.05 }).box(0.91, 0.022, 0.59, [0, 0.088, 0], 0.005);
    for (const x of [-0.36, 0.36]) { M.metal(IRON, { jit: 0.06 }).box(0.095, 0.425, 0.6, [x, -0.12, 0], 0.01).box(0.095, 0.2, 0.62, [x, 0.18, 0], 0.022); for (const y of [-0.27, -0.13, 0.01, 0.18]) for (const z of [0.302, -0.302]) M.metal(0x8b929c).ball(0.02, [x, y, z * (y > 0.1 ? 1.03 : 1)], { seg: 8 }); }
    M.metal(IRON, { jit: 0.06 }).box(0.92, 0.06, 0.6, [0, -0.3, 0], 0.01); M.metal(0x6b5a34).box(0.2, 0.235, 0.05, [0, 0.0, 0.3], 0.016); M.metal(GILT).plate(Array.from({ length: 20 }, (_, i) => { const a = i / 20 * TAU; return [Math.sin(a) * 0.066, Math.cos(a) * 0.066]; }), 0.02, [0, -0.01, 0.335], 0.005); M.ink(0x0c0a08).ball(0.021, [0, 0.005, 0.346], { k: [1, 1, 0.25], seg: 10 }).box(0.017, 0.055, 0.006, [0, -0.028, 0.346], 0.002); M.metal(IRON).box(0.085, 0.13, 0.03, [0, 0.145, 0.307], 0.012);
    for (const s of [1, -1]) M.metal(0x3a3d43).tube([[s * 0.45, -0.02, 0.12], [s * 0.5, -0.08, 0.11], [s * 0.51, -0.12, 0], [s * 0.5, -0.08, -0.11], [s * 0.45, -0.02, -0.12]], 0.02, { seg: 8, n: 18 });
  } },
  /* an old sheet, black with charcoal but where a ring of marks stood up under it */
  rubbing: { size: 0.4, up: 0.05, sway: 0.6, draw(M) {
    const z = (x, y) => 0.09 * Math.sin(x * 2.2 + 0.4) * (0.4 + y) + 0.18 * Math.pow(sat((Math.abs(y) - 0.3) / 0.2), 2) * (y > 0 ? 0.7 : 0.9) + 0.012 * noise(x * 7, y * 7, 1), torn = (y) => 0.014 * noise(y * 22, 3, 1);
    const at = (u, v) => { const y = (v - 0.5) * 0.98, x = (u - 0.5) * (0.78 + torn(y) + 0.02 * noise(y * 6, u > 0.5 ? 1 : 9, 2)); return [x, y + 0.014 * noise(x * 20, v > 0.5 ? 3 : 7, 1) * (v < 0.02 || v > 0.98 ? 1 : 0), z(x, y)]; };
    M.ink(0xd9c79c, { jit: 0.02 }).sheet((u, v) => { const p = at(u, v); p[2] -= 0.006; return p; }, 26, 32);
    M.ink(0xe2d2aa, { jit: 0.03, tint: (c, x, y) => { const k = 0.32 * noise(x * 26 + y * 22, (x - y) * 4, 1) + 0.13 * noise(x * 60, y * 60, 4); blend(c, 0x2b2824, 0.93 * sat(1.02 + k * 0.62) * ease(1.0, 0.86, Math.max(Math.abs(x) / 0.385, Math.abs(y) / 0.44) + 0.09 * noise(x * 9, y * 9, 9))); blend(c, 0x8a7046, 0.4 * ease(0.33, 0.4, Math.abs(x)) + 0.35 * bump(y, 0.005) + 0.3 * bump(x, 0.004)); } }).sheet(at, 64, 80);
    M.ink(0xe9dcb8, { jit: 0.12 }); const s = (P, r) => M.stroke(P.map(([x, y]) => [x, y, z(x, y) + 0.004]), r), circ = (r, a0 = 0, a1 = TAU, n = 22) => Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n); return [Math.sin(a) * r, Math.cos(a) * r]; });
    s(circ(0.315), 0.0115); s(circ(0.165), 0.0095); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, p = (r, d) => [Math.sin(a + d) * r, Math.cos(a + d) * r], k = i % 4; s([p(0.195, 0), p(0.285, 0)], 0.0125); if (k === 0) s([p(0.24, -0.2), p(0.24, 0.2)], 0.0115); if (k === 1) { s([p(0.285, 0), p(0.255, 0.24)], 0.0115); s([p(0.2, 0), p(0.22, -0.24)], 0.0115); } if (k === 2) s([p(0.285, -0.22), p(0.24, -0.03), p(0.2, -0.27)], 0.0115); if (k === 3) { s([p(0.24, 0), p(0.285, 0.21)], 0.0115); s([p(0.24, 0), p(0.2, 0.24)], 0.0115); } } s(Array.from({ length: 34 }, (_, i) => { const a = i / 33 * TAU * 1.7 + 0.9, q = 0.02 + i / 33 * 0.095; return [Math.sin(a) * q, Math.cos(a) * q]; }), 0.0105); /* (a ring with an upright in it was a power switch to the eye) */
  } },
  /* Aldwyn's three (Session 3700; game/act-one-things.js). A round of crimson wax on a slip of vellum, a tower's ring pressed into it */
  aldwyn_seal: { size: 0.09, up: 0.2, sway: 0.7, draw(M) {
    M.ink(0xe4d6b0, { jit: 0.03 }); for (const s of [-1, 1]) M.put([s * 0.13, -0.3, -0.03], [0, 0, s * 0.16], 1, () => M.sheet((u, v) => [(u - 0.5) * 0.17, 0.2 - v * (0.5 + 0.05 * (u > 0.5 ? s : -s)), 0.02 * Math.sin(v * 5)], 4, 12));
    M.ink(0xa31a1f, { gloss: 0.7, jit: 0.02 }).put([0, 0.06, 0], [PI / 2, 0, 0], 1, () => M.lathe([[0.001, 0.045], [0.24, 0.045], [0.25, 0.07], [0.3, 0.07], [0.345, 0.01], [0.33, -0.05], [0.001, -0.06]], 40, (a, y, r) => (r > 0.29 ? r * (1 + 0.09 * noise(a * 2.2, 3, 1)) : r)));
    M.ink(0xc33a34, { gloss: 0.7, jit: 0.02 }); const Z = 0.052, P = (L) => M.stroke(L.map(([x, y]) => [x, y + 0.06, Z]), 0.013); P(Array.from({ length: 31 }, (_, i) => [Math.sin(i / 30 * TAU) * 0.19, Math.cos(i / 30 * TAU) * 0.19])); P([[-0.07, -0.11], [-0.07, 0.07], [0.07, 0.07], [0.07, -0.11]]); P([[-0.07, 0.07], [0, 0.14], [0.07, 0.07]]); P([[0, -0.11], [0, 0.0]]);
  } },
  /* a sheet folded in three and tied with a crimson cord, two seals hung from its foot, one red and one blue */
  get sealed_paper() { return this.mage_commission; },   /* (Session 3710) */
  mage_commission: { size: 0.3, up: 0.08, sway: 0.7, draw(M) {
    const z = (y) => 0.035 * Math.cos(y * 9.5); M.ink(0xefe4c6, { jit: 0.02, tint: (c, x, y) => blend(c, 0xb39a68, 0.6 * ease(0.8, 1, Math.max(Math.abs(x) / 0.36, Math.abs(y) / 0.45)) + 0.4 * bump(Math.abs(y) - 0.165, 0.008)) }).sheet((u, v) => { const y = (v - 0.5) * 0.9; return [(u - 0.5) * 0.72, y, z(y)]; }, 8, 40).ink(0xd9caa2).sheet((u, v) => { const y = (v - 0.5) * 0.9; return [(0.5 - u) * 0.72, y, z(y) - 0.008]; }, 8, 40);
    M.ink(0x8f1d20, { jit: 0.05 }); M.stroke([[-0.24, 0.36, z(0.36) + 0.006], [0.24, 0.36, z(0.36) + 0.006]], 0.014); writing(M, -0.28, 0.28, 0.27, 0.058, 7, (x, y) => z(y) + 0.004, 0x33261c); M.ink(0x8a6a2a, { metal: 1, gloss: 0.5 }).stroke([[-0.33, 0.42, z(0.42) + 0.004], [0.33, 0.42, z(0.42) + 0.004], [0.33, -0.42, z(0.42) + 0.004], [-0.33, -0.42, z(0.42) + 0.004], [-0.33, 0.42, z(0.42) + 0.004]], 0.006);
    for (const [x, hex, hi] of [[-0.14, 0xa31a1f, 0xc9423a], [0.14, 0x24407a, 0x4a6cb0]]) { M.ink(hex, { jit: 0.06 }).tube([[x, -0.25, z(-0.25) + 0.01], [x * 1.1, -0.42, 0.04], [x * 1.15, -0.52, 0.03]], 0.02, { flat: 0.3 }); M.ink(hex, { gloss: 0.65, jit: 0.02 }).put([x * 1.15, -0.56, 0.04], [PI / 2, 0, 0], 1, () => M.lathe([[0.001, 0.02], [0.065, 0.02], [0.07, 0.032], [0.09, 0.03], [0.105, 0.0], [0.095, -0.025], [0.001, -0.03]], 28, (a, y, r) => (r > 0.085 ? r * (1 + 0.08 * noise(a * 2, x * 9, 1)) : r))); M.ink(hi, { gloss: 0.65 }).stroke(Array.from({ length: 17 }, (_, i) => [x * 1.15 + Math.sin(i / 16 * TAU) * 0.045, -0.56 + Math.cos(i / 16 * TAU) * 0.045, 0.063]), 0.006); }
  } },
  /* four close-written pages folded together, tied with a ribbon and sealed, and a black corner of the rubbing between them */
  edna_account: { size: 0.24, up: 0.1, sway: 0.8, draw(M) {
    const z = (x, y) => 0.05 + 0.03 * Math.cos(x * 3.2) + 0.012 * Math.sin(y * 5); for (let i = 0; i < 4; i++) { const d = i * 0.02, r = (i - 1.5) * 0.03; M.ink([0xefe3c4, 0xe4d5b0, 0xeadcb9, 0xddcba2][i], { jit: 0.02, tint: (c, x, y) => blend(c, 0xb09664, 0.55 * ease(0.8, 1, Math.max(Math.abs(x) / 0.36, Math.abs(y) / 0.46) + 0.05 * noise(x * 12, y * 12, i)) + 0.25 * bump(y - 0.15, 0.006) + 0.25 * bump(y + 0.15, 0.006)) }).put([i * 0.012, i * -0.008, -d], [0, 0, r * 0.7], 1, () => { M.sheet((u, v) => { const x = (u - 0.5) * 0.7, y = (v - 0.5) * 0.92; return [x, y, z(x, y)]; }, 14, 14).sheet((u, v) => { const x = (u - 0.5) * 0.7, y = (v - 0.5) * 0.92; return [x, y, z(x, y) - 0.008]; }, 14, 14); }); }
    M.ink(0x2b2824, { jit: 0.2, tint: (c, x, y) => { if (Math.abs(Math.hypot(x - 0.3, y - 0.36) - 0.12) < 0.012) blend(c, 0xd8c9a2, 0.9); } }).put([0.0, 0, -0.035], [0, 0, -0.1], 1, () => M.sheet((u, v) => { const x = mix(0.05, 0.45, u), y = mix(0.12, 0.52, v); return [x, y, z(x, y)]; }, 24, 24));
    M.put([0, 0, 0], [0, 0, -1.5 * 0.03 * 0.7], 1, () => { writing(M, -0.29, 0.29, 0.39, 0.052, 6, (x, y) => z(x, y) + 0.004, 0x33261c); writing(M, -0.29, 0.29, -0.1, 0.052, 6, (x, y) => z(x, y) + 0.004, 0x33261c); });
    M.ink(0x3b4a7a, { gloss: 0.3, jit: 0.04 }).tube([[-0.375, 0.02, -0.02], [-0.2, 0.02, z(0.2, 0) + 0.014], [0, 0.02, z(0, 0) + 0.02], [0.2, 0.02, z(0.2, 0) + 0.014], [0.375, 0.02, -0.02], [0, 0.02, -0.05]], 0.026, { shut: true, n: 40, seg: 6, flat: 0.25 });
    M.ink(0x9e1b1e, { gloss: 0.65, jit: 0.01 }).put([0.0, 0.02, z(0, 0) + 0.03], [PI / 2, 0, 0], 1, () => M.lathe([[0.001, 0.012], [0.05, 0.012], [0.056, 0.024], [0.075, 0.024], [0.092, 0.006], [0.09, -0.02]], 26, (a, y, r) => (y < 0.02 && r > 0.08 ? r * (1 + 0.12 * noise(a * 2, 1, 1)) : r))); M.ink(0x7a1216, { gloss: 0.5 }); for (let i = 0; i < 3; i++) M.tube([[Math.sin(i * PI / 3) * 0.04, 0.02 + Math.cos(i * PI / 3) * 0.04, z(0, 0) + 0.045], [-Math.sin(i * PI / 3) * 0.04, 0.02 - Math.cos(i * PI / 3) * 0.04, z(0, 0) + 0.045]], 0.006, { seg: 5, n: 2 });
  } },
  /* a great coil of new hemp, laid in three strands, its ends whipped and tarred */
  /* a full flask of tin, corked and tied down, a paper label on it with a name, and more under the name (Session 3830) */
  orla_oil: { size: 0.34, up: 0.12, yaw: 0.35, draw(M) {
    M.ink(0x7d7f7c, { gloss: 0.6, jit: 0.04, tint: (c, x, y, z) => blend(c, 0x4b4034, 0.6 * ease(-0.2, -0.5, y) + 0.3 * noise(x * 9, y * 9, z * 9)) }).lathe([[0.001, -0.5], [0.26, -0.5], [0.29, -0.46], [0.29, 0.1], [0.25, 0.22], [0.1, 0.33], [0.085, 0.46], [0.11, 0.48], [0.11, 0.52], [0.001, 0.52]], 30);
    M.ink(0x9a6f42, { jit: 0.1 }).lathe([[0.001, 0.5], [0.075, 0.5], [0.085, 0.63], [0.001, 0.64]], 14); M.ink(0xb79f6c, { jit: 0.06 }).tube([[0.12, 0.44, 0], [0, 0.44, 0.12], [-0.12, 0.44, 0], [0, 0.44, -0.12]], 0.016, { shut: true, n: 30, seg: 6 });
    M.ink(0xdccba0, { jit: 0.03 }).sheet((u, v) => { const a = (u - 0.5) * 1.7; return [Math.sin(a) * 0.297, -0.36 + 0.4 * v, Math.cos(a) * 0.297]; }, 16, 4);
    const at = (x, y) => { const a = x / 0.3; return [Math.sin(a) * 0.302, y, Math.cos(a) * 0.302]; }, line = (P) => M.stroke(P.map(([x, y]) => at(x, y)), 0.0095); M.ink(0x2a211a, { jit: 0.02 });
    /* O R L A */ line(Array.from({ length: 13 }, (_, i) => [-0.165 + 0.032 * Math.sin(i / 6 * PI), -0.06 + 0.055 * Math.cos(i / 6 * PI)])); line([[-0.09, -0.115], [-0.09, -0.005], [-0.045, -0.02], [-0.045, -0.05], [-0.09, -0.062], [-0.04, -0.115]]); line([[0.0, -0.005], [0.0, -0.115], [0.05, -0.115]]); line([[0.09, -0.115], [0.125, -0.005], [0.16, -0.115]]); line([[0.102, -0.075], [0.148, -0.075]]);
    for (const [y, L] of [[-0.19, [[-0.17, -0.09], [-0.06, 0.03], [0.06, 0.17]]], [-0.265, [[-0.13, -0.02], [0.02, 0.12]]]]) for (const [a, b] of L) line(Array.from({ length: 9 }, (_, i) => [a + (b - a) * i / 8, y + (i % 2 ? 0.02 : -0.016)]));
  } },
  /* one letter, folded small and written on through both sides, done up in kitchen string with more knots in it than it needs (Session 3830) */
  orla_letter: { size: 0.16, up: 0.14, sway: 0.7, draw(M) {
    const z = (x, y) => 0.02 + 0.02 * Math.cos(x * 3) + 0.01 * noise(x * 6, y * 6, 2); for (let i = 0; i < 3; i++) M.ink([0xd6c59a, 0xe2d3ac, 0xecdfbd][i], { jit: 0.02, tint: (c, x, y) => { blend(c, 0xa88c58, 0.6 * ease(0.82, 1, Math.max(Math.abs(x) / 0.46, Math.abs(y) / 0.31) + 0.05 * noise(x * 12, y * 12, i))); if (i === 2) for (const [a, b] of [[0.27, 0.13], [-0.3, -0.17]]) blend(c, 0x2a211a, 1.1 * ease(0.034, 0.014, Math.hypot(x - a, (y - b) * 1.7))); } }).put([0.008 * (i - 1), 0.006 * (1 - i), (i - 2) * 0.03], [0, 0, (i - 1) * 0.025], 1, () => M.sheet((u, v) => { const x = (u - 0.5) * 0.92, y = (v - 0.5) * 0.62; return [x, y, z(x, y)]; }, 24, 18));
    writing(M, -0.3, 0.24, 0.09, 0.075, 3, (x, y) => z(x, y) + 0.004, 0x33261c, 0.006);
    M.ink(0xcdbb8c, { jit: 0.08 }); const s = (P) => M.tube(P, 0.0095, { shut: true, n: 40, seg: 6 }); s([[-0.47, 0.02, -0.05], [-0.2, 0.015, z(0.2, 0) + 0.014], [0, 0.02, z(0, 0) + 0.02], [0.2, 0.025, z(0.2, 0) + 0.014], [0.47, 0.02, -0.05], [0, 0.02, -0.09]]); s([[0.03, -0.32, -0.05], [0.02, -0.15, z(0, 0.15) + 0.014], [0.02, 0.02, z(0, 0) + 0.024], [0.02, 0.16, z(0, 0.15) + 0.014], [0.01, 0.32, -0.05], [0.02, 0, -0.09]]);
    for (const [x, y] of [[0.02, 0.02], [0.045, 0.035], [0.0, 0.0]]) M.ball(0.02, [x, y, z(0, 0) + 0.035], { seg: 10 }); M.tube([[0.03, 0.03, z(0, 0) + 0.04], [0.1, 0.1, 0.09], [0.17, 0.06, 0.06]], 0.0085, { n: 16, seg: 6 }).tube([[0.0, 0.0, z(0, 0) + 0.04], [-0.05, -0.08, 0.09], [-0.02, -0.16, 0.06]], 0.0085, { n: 16, seg: 6 });
  } },
  /* a grey blanket, folded in four, thick at the folds, a paler stripe near each end, and tape round it (Session 3830) */
  wool_blanket: { size: 0.62, up: 0.5, yaw: 0.5, draw(M) {
    for (let i = 0; i < 4; i++) { const y = -0.17 + i * 0.115, g = [0x6f7274, 0x7c7f80, 0x747779, 0x858887][i];
      M.ink(g, { jit: 0.05, tint: (c, x, yy, z) => { blend(c, 0xb9b6aa, 0.75 * bump(Math.abs(z) - 0.27, 0.022)); blend(c, 0x4a4d50, 0.35 * noise(x * 26, yy * 30, z * 26)); } }).box(0.98 - i * 0.02, 0.1, 0.7 - i * 0.015, [i % 2 ? 0.012 : 0, y, 0], 0.045); }
    M.ink(0x8d9090, { jit: 0.05 }); for (const y of [-0.112, 0.118]) M.tube([[0.475, y, -0.32], [0.485, y, 0], [0.475, y, 0.33]], 0.09, { seg: 12, n: 14 });
    M.ink(0xb79f6c, { jit: 0.06 }); for (const x of [-0.24, 0.24]) M.tube([[x, 0.235, 0], [x, 0.225, 0.35], [x, -0.02, 0.372], [x, -0.23, 0.35], [x, -0.235, 0], [x, -0.23, -0.35], [x, -0.02, -0.372], [x, 0.225, -0.35]], 0.016, { shut: true, n: 60, seg: 6 });
  } },
  redmouth_rope: { size: 0.7, up: 0.55, draw(M) {
    const lay = (n) => M.ink(0xc2a56e, { jit: 0.05, tint: (c, x, y, z, u, v) => { const e = Math.sin((u * 3 + v * n) * TAU); blend(c, 0x5a4220, 0.88 * ease(0.45, 1, e)); blend(c, 0xead5a4, 0.45 * ease(0, -1, e)); } });
    for (const [R0, y, ph] of [[0.37, -0.2, 0], [0.24, -0.2, 1], [0.385, -0.085, 2], [0.26, -0.08, 0.5], [0.36, 0.03, 3], [0.235, 0.035, 1.4], [0.34, 0.14, 4]]) lay(Math.round(R0 * 130)).tube(Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU + ph; return [Math.sin(a) * R0, y + 0.012 * Math.sin(a * 3 + ph), Math.cos(a) * R0]; }), 0.066, { shut: true, n: Math.round(R0 * 560), seg: 10 });
    lay(16).tube([[0.1, 0.08, 0.32], [0.3, 0.2, 0.2], [0.42, 0.12, 0.18], [0.5, -0.06, 0.24], [0.5, -0.21, 0.34]], 0.062, { n: 80, seg: 10 }); lay(14).tube([[-0.2, 0.1, 0.2], [-0.05, 0.24, 0.3], [0.0, 0.13, 0.46], [0.02, -0.08, 0.485]], 0.062, { n: 70, seg: 10 });
    M.ink(0x17130f, { gloss: 0.6, jit: 0.05 }).tube([[0.5, -0.13, 0.29], [0.5, -0.24, 0.365]], 0.067, { seg: 12 }).tube([[0.017, 0.01, 0.48], [0.022, -0.12, 0.487]], 0.067, { seg: 12 });
    M.ink(0x8a6a3a, { jit: 0.1 }); for (const a of [2.4, 4.4]) for (let i = 0; i < 3; i++) { const b = a + (i - 1) * 0.09, s = Math.sin(b), c = Math.cos(b); M.tube([[s * 0.14, -0.05, c * 0.14], [s * 0.2, 0.16, c * 0.2], [s * 0.36, 0.23, c * 0.36], [s * 0.47, 0.05, c * 0.47], [s * 0.45, -0.24, c * 0.45], [s * 0.25, -0.29, c * 0.25]], 0.016, { shut: true, n: 30, seg: 6 }); }
  } },

  // ---- books
  /* Thurstan's draft on the deep carvings (Session 3700): a tall thin book in oxblood, a ring of three broken arcs on it, loose leaves in it */
  of_binding_stones: { size: 0.28, up: 0.14, yaw: 0.45, draw(M) {
    const d = 0.13, w = 0.62, h = 0.92, Z = d / 2 + 0.013; book(M, w, h, d, 0x5a1c1e, { worn: 0x8a4a44, bands: 3, gloss: 0.25 });
    M.ink(0xc9b98e, { jit: 0.05 }); for (const [y, r] of [[0.3, 0.06], [0.1, -0.05], [-0.22, 0.04]]) M.put([w / 2 + 0.01, y, 0], [0, 0, r], 1, () => M.box(0.1, 0.13, 0.008, [0, 0, 0], 0.002));
    M.metal(GILT); for (let k = 0; k < 3; k++) M.stroke(Array.from({ length: 12 }, (_, i) => { const a = k * TAU / 3 + 0.2 + i / 11 * 1.65; return [Math.sin(a) * 0.17, 0.08 + Math.cos(a) * 0.17, Z + 0.002]; }), 0.01); for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 1.02; M.stroke([[Math.sin(a) * 0.05, 0.08 + Math.cos(a) * 0.05, Z + 0.002], [Math.sin(a) * 0.17, 0.08 + Math.cos(a) * 0.17, Z + 0.002]], 0.007); }
    M.stroke([[-0.16, -0.24, Z + 0.002], [0.16, -0.24, Z + 0.002]], 0.006);
  } },
  /* a thin herd-book in undyed hide, sewn down its back, a sheep scratched on its cover and a tag of wool for a mark */
  book_stones: { size: 0.22, up: 0.12, yaw: 0.4, draw(M) {
    book(M, 0.68, 0.9, 0.09, 0xa9834f, { worn: 0xd8bd8a, gloss: 0.05 }); M.ink(0x3a2413, { jit: 0.1 }); for (let i = 0; i < 9; i++) { const y = -0.38 + i * 0.095; M.tube([[-0.29, y, 0.06], [-0.345, y + 0.01, 0.05], [-0.366, y + 0.02, 0]], 0.0085, { seg: 5 }); } M.tube([[-0.285, -0.42, 0.06], [-0.285, 0.42, 0.06]], 0.0055, { seg: 4 });
    const Z = 0.059, L = (P, r = 0.0085) => M.stroke(P.map(([x, y]) => [x + 0.03, y, Z]), r); M.ink(0x3a2212, { jit: 0.1 });
    L(Array.from({ length: 27 }, (_, i) => { const a = i / 26 * TAU; return [Math.sin(a) * (0.165 + 0.014 * Math.cos(a * 9)), 0.13 + Math.cos(a) * (0.105 + 0.014 * Math.cos(a * 9))]; })); L([[0.14, 0.19], [0.19, 0.225], [0.245, 0.2], [0.255, 0.15], [0.2, 0.12], [0.155, 0.13]]); L([[0.18, 0.215], [0.15, 0.235]]); for (const x of [-0.1, -0.06, 0.06, 0.1]) L([[x, 0.035], [x, -0.05]]);
    for (let g = 0; g < 4; g++) { const x = -0.2 + g * 0.12; for (let i = 0; i < 4; i++) L([[x + i * 0.02, -0.2], [x + i * 0.02 + 0.004, -0.29]], 0.0055); L([[x - 0.015, -0.28], [x + 0.077, -0.21]], 0.0055); }
    M.ink(0xe9e2d0, { jit: 0.15 }).tube([[0.12, 0.43, 0.0], [0.14, 0.51, 0.015], [0.2, 0.52, 0.05], [0.22, 0.42, 0.085]], 0.013, { seg: 6 }).ball(0.045, [0.222, 0.385, 0.09], { lump: 0.5, fine: 5, seg: 12 });
  } },
  /* a thick book kept for eleven years and longer: black leather, ribbed down its spine, brass at its corners and a brass clasp, a ring and a door stamped on it */
  book_oswin: { size: 0.3, up: 0.14, yaw: 0.45, draw(M) {
    const d = 0.25, w = 0.7, h = 0.94, Z = d / 2 + 0.013; book(M, w, h, d, 0x26304a, { worn: 0x5b6684, bands: 5, gloss: 0.3 });
    for (const s of [1, -1]) for (const x of [1, -1]) for (const y of [1, -1]) M.metal(GILT).plate(x * y > 0 ? [[0, 0], [-0.15 * x, 0], [0, -0.15 * y]] : [[0, 0], [0, -0.15 * y], [-0.15 * x, 0]], 0.014, [x * (w / 2 + 0.006), y * (h / 2 + 0.006), s * Z], 0.003).ball(0.016, [x * (w / 2 - 0.045), y * (h / 2 - 0.045), s * (Z + 0.006)], { seg: 8 });
    const c = (r, a0, a1, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n); return [Math.sin(a) * r, 0.06 + Math.cos(a) * r, Z + 0.002]; }); M.metal(GILT).stroke(c(0.18, 0, TAU), 0.0095).stroke(c(0.145, 0, TAU), 0.0045); M.stroke([[-0.055, -0.035, Z], [-0.055, 0.08, Z], [-0.03, 0.125, Z], [0, 0.145, Z], [0.03, 0.125, Z], [0.055, 0.08, Z], [0.055, -0.035, Z], [-0.055, -0.035, Z]], 0.007).stroke([[0, -0.035, Z], [0, 0.14, Z]], 0.004);
    /* XI, under it */
    M.stroke([[-0.055, -0.26, Z], [0.005, -0.17, Z]], 0.008).stroke([[0.005, -0.26, Z], [-0.055, -0.17, Z]], 0.008).stroke([[0.05, -0.26, Z], [0.05, -0.17, Z]], 0.008);
    for (const y of [0.24, -0.24]) { M.ink(0x1a2134, { gloss: 0.25 }).tube([[0.24, y, Z + 0.004], [0.345, y, Z], [0.385, y, 0.06], [0.385, y, -0.06], [0.345, y, -Z], [0.24, y, -Z - 0.004]], 0.036, { n: 34, seg: 6, flat: 0.25 }); M.metal(GILT).box(0.07, 0.095, 0.022, [0.225, y, Z + 0.006], 0.007); }
    M.ink(0xa31f24, { gloss: 0.3 }).sheet((u, v) => [0.02 + (u - 0.5) * 0.05, -0.44 - v * 0.12, 0.03 + 0.03 * v * v], 2, 6);
  } },

  // ---- the one weapon whose shape in the hand (rig.js) is another's until one stands close enough to read its script
  /* the steel longsword's own lines, the script down its blade cut large enough to be read on a card, and warm */
  warden_brand: { size: 1.35, lean: true, up: 0.02, yaw: 0.35, draw(M) {
    const w = (y) => 0.043 * (y > 0.36 ? Math.max(0.02, (0.5 - y) / 0.14) : 1 - 0.12 * (y + 0.3)); for (const s of [1, -1]) M.metal(0x878e99, { crease: 0.2 }).sheet((u, v) => { const y = mix(-0.3, 0.5, v), e = u * 2 - 1; return [e * w(y), y, s * 0.0125 * (Math.abs(e) > 0.62 ? (1 - Math.abs(e)) / 0.38 : 1) * (w(y) / 0.043)]; }, 10, 16);
    M.ink(0xff9a22, { glow: 1, jit: 0 }); for (const s of [1, -1]) { const L = (P) => M.stroke(P.map(([x, y]) => [x * s, y, s * 0.0142]), 0.0044); L([[-0.024, -0.27], [-0.024, 0.32]]); L([[0.024, -0.27], [0.024, 0.32]]); for (let i = 0; i < 15; i++) { const y = -0.25 + i * 0.038, k = (i * 7 + 3) % 5; L([[-0.013, y], [0.013, y]]); if (k < 2) L([[0, y], [0, y + 0.022]]); if (k === 1 || k === 3) L([[-0.013, y], [-0.004, y + 0.022]]); if (k === 2 || k === 4) L([[0.013, y], [0.013, y + 0.021], [0.002, y + 0.021]]); } }
    M.metal(GILT).box(0.25, 0.034, 0.042, [0, -0.312, 0], 0.008); M.ink(0x2e1a10, { jit: 0.08 }); for (let i = 0; i < 9; i++) M.ball(0.021, [0, -0.34 - i * 0.0155, 0], { k: [1, 0.6, 0.8], seg: 9 }); M.metal(GILT).ball(0.034, [0, -0.492, 0], { seg: 12, k: [1, 0.85, 0.75] });
  } },
};
/* an arrow, point up: `k` how stout */
function arrow(M, k = 1) {
  M.ink(0x9a7446, { jit: 0.08 }).tube([[0, -0.49, 0], [0, 0, 0], [0, 0.38, 0]], 0.0125 * k + 0.004, { seg: 7, n: 4 });
  M.metal(0xa4abb5, { crease: 0.2 }); for (const s of [1, -1]) M.sheet((u, v) => { const e = u * 2 - 1, w = 0.052 * (0.45 + 0.55 * k) * Math.pow(Math.sin(PI * mix(0.18, 1, v)), 0.8); return [e * w, 0.35 + v * 0.16, s * 0.013 * (1 - Math.abs(e)) * (1 - v)]; }, 4, 10); M.ink(0x3a2a1c, { jit: 0.1 }).tube([[0, 0.32, 0], [0, 0.375, 0]], 0.0165 * k + 0.004, { seg: 7, n: 2 }).tube([[0, -0.26, 0], [0, -0.235, 0]], 0.0155 * k + 0.004, { seg: 7, n: 2 });
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.4, s = Math.sin(a), c = Math.cos(a); M.ink(i ? 0xe9e4d8 : 0xb23a2a, { jit: 0.03, tint: (q, x, y) => q.multiplyScalar(0.82 + 0.18 * Math.abs(Math.sin((y + Math.hypot(x, 0) * 0.8) * 150))) }).sheet((u, v) => { const r = 0.008 + u * 0.068 * (0.4 + 0.6 * k) * Math.min(1, v * 6) * (1 - 0.55 * v) , y = -0.46 + v * 0.22 - u * 0.03; return [s * r, y, c * r]; }, 2, 14); }
}

export const hasThing = (id) => Object.hasOwn(THINGS, id);
/* an item's own shape, new each time: a mesh whose `userData.own` says its geometry is the caller's to let go */
export function thing(id) {
  if (!hasThing(id)) return null;
  const M = new Form(id); THINGS[id].draw(M); return M.mesh(id);
}
