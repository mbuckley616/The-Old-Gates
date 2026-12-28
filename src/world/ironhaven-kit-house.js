/* global THREE */
/* Ironhaven's house kit, the house itself (Session 3539; piece 1 of docs/regions/ironhaven.md). `world/ironhaven-kit.js`
   is the kit's contract and the only file a district's piece calls; this one is what it is made with, and nobody else
   imports it.
   One house is worked out once, by `plan(spec, place)`, into a sheet of plain numbers (`h`): its storeys, bays, roof,
   colours, which windows are lit. Three things are then made from that one sheet and so agree with each other:
   `near(B, h)` (the house to walk past, about a thousand triangles), `far(B, h)` (walls, a roof and a stack: under
   forty) and `solids(h)` (what stops a body and what holds one up).
   A house's own frame: x along its front, z out of its front door, y up from its ground floor. It stands in the world
   at (x, z) turned by `yaw`, and its front looks along (sin yaw, cos yaw): yaw 0 faces south, +z. */
import { SURF, kitMaterial } from './kit.js';
import { lambert } from '../render/shared.js';
import { drain } from '../core/util.js';

/* ---------------- rolls ----------------
   Every roll that decides a house comes off a stream seeded from its district's id, its street, its side and its
   place in the row, so the same city is laid every time and on every machine */
export const hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
export const mix32 = (a, b) => { let h = Math.imul((a ^ 0x9e3779b9) >>> 0, 2246822519) ^ Math.imul((b + 0x7f4a7c15) >>> 0, 3266489917); h = Math.imul(h ^ (h >>> 15), 2654435761); return (h ^ (h >>> 13)) >>> 0; };
export const stream = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/* ---------------- the two looks ----------------
   `grey`: the old working town. Dark coursed stone, steep slate, timber jetties on brackets, shutters, tall stacks,
   and black iron wherever something is hung, tied or lit. `pale`: the Crown's street. Pale dressed stone over a
   rusticated ground floor, tall first-floor windows under hoods, cornices, red tile, iron balconies and lanterns.
   Colours are sRGB hex; a list is picked from by the house's own roll */
export const LOOKS = {
  grey: {
    wall: [0x585a5e, 0x4e5156, 0x64625c, 0x545652, 0x5c5f66, 0x484c52, 0x68645f], ground: null, trim: 0x7c7d80, base: 0x414347,
    /* slates from five quarries (Session 3555): five near-blacks made one dark band of every district from across the lake */ roof: [0x4b5767, 0x343c49, 0x5b5b5a, 0x48423f, 0x4a5650], wood: [0x4a3626, 0x3a2c22, 0x54402c, 0x2e2622],
    paint: [0x2c3a33, 0x4a2a24, 0x2a3440, 0x4a4028, 0x33302c, 0x5a2e22], awning: [0x6a2a22, 0x2c4438, 0x8a7a54, 0x34405a],
    wallSurf: SURF.stone, groundSurf: SURF.stone, roofSurf: SURF.stone,
    storey0: [2.9, 3.3], storey: [2.55, 2.9], pitch: [47, 57], sill: 0.95, head: 0.5, reveal: 0.16, pane: 0.46, paneMax: 1.2, eave: 0.32,
  },
  pale: {
    wall: [0xe0cfa8, 0xe5d6b4, 0xd9c69c, 0xe8dcc0, 0xdccba6], ground: [0xc6b48c, 0xcdbd98, 0xbfad86], trim: 0xf0e8d6, base: 0x9f9078,
    roof: [0x8a4631, 0x93503a, 0x7e3f2d, 0x8d4a34], wood: [0x3c2a20, 0x24342e, 0x4a2420, 0x26303e],
    paint: [0x24342e, 0x4a2420, 0x26303e, 0x3c2a20], awning: [0x7a2a24, 0x2a3e5a, 0xc9b98a],
    wallSurf: SURF.plaster, groundSurf: SURF.slab, roofSurf: SURF.stone,
    storey0: [3.5, 3.9], storey: [2.9, 3.2], pitch: [30, 38], sill: 0.75, head: 0.62, reveal: 0.2, pane: 0.5, paneMax: 1.35, eave: 0.42,
  },
};
const IRON = 0x15161a, LEAD = 0x4a4d52, POT = 0x8a4a30;
const LANTERN = [0.7, 0.62, 0.42], GLASS = [0.1, 0.125, 0.15], DARK = [0.05, 0.062, 0.075];   /* a lit pane is halved by the kit's own shader by day: the unlit one is that already */
export const ROOFS = ['side', 'front', 'hip', 'mansard'];   /* ridge along the street; gable to the street; hipped; double-pitched (the pale look's) */

const _c = new THREE.Color(), LIN = new Map();
const lin = (hex) => { let v = LIN.get(hex); if (!v) { _c.set(hex); LIN.set(hex, (v = [_c.r, _c.g, _c.b])); } return v; };
const pick = (a, r) => a[Math.min(a.length - 1, Math.floor(r * a.length))];
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------------- the buffer ----------------
   The game's `Mesher` makes a few thousand faces of a place at leisure. A city is a few hundred thousand, built while
   the region loads, so this writes straight into typed arrays, corners shared within a face and indexed, in the
   smallest types that hold them: 22 bytes a corner (the Mesher's is 44). `extra` is what a corner carries besides: two
   bytes for the kit's own material (what it is made of, and whether it sways), four floats for the far material */
const F_ = 1, K_ = 2, L_ = 4, R_ = 8, T_ = 16, U_ = 32, SIDES = 15, ALL = 63;
export class Buf {
  constructor(far = false, cap = 1 << 13) {
    this.far = far; this.es = far ? 4 : 2; this.cap = cap; this.n = 0; this.ni = 0; this.icap = cap * 2;
    this.p = new Float32Array(cap * 3); this.nr = new Int8Array(cap * 3); this.c = new Uint16Array(cap * 3); this.e = far ? new Float32Array(cap * 4) : new Uint8Array(cap * 2); this.ix = new Uint32Array(this.icap);
    this.ox = this.oy = this.oz = 0; this.cs = 1; this.sn = 0; this.r = this.g = this.b = 1; this.surf = 0; this.jit = 0.06; this.seed = 1; this.sway = 0;
    this.u0 = this.v0 = this.u1 = this.v1 = 0; this.m0 = this.m1 = 0;
  }
  _grow(nv, ni) {
    if (this.n + nv > this.cap) { this.cap *= 2; const g = (a, k) => { const b = new a.constructor(this.cap * k); b.set(a); return b; }; this.p = g(this.p, 3); this.nr = g(this.nr, 3); this.c = g(this.c, 3); this.e = g(this.e, this.es); }
    if (this.ni + ni > this.icap) { this.icap *= 2; const b = new Uint32Array(this.icap); b.set(this.ix); this.ix = b; }
  }
  rnd() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return this.seed / 4294967296; }
  at(h) { this.ox = h.x; this.oy = h.F; this.oz = h.z; this.cs = h.cs; this.sn = h.sn; this.seed = (h.seed ^ 0x5bd1e995) >>> 0; return this; }
  ink(col, surf = 0, jit = 0.06) { const v = typeof col === 'number' ? lin(col) : col; this.r = v[0]; this.g = v[1]; this.b = v[2]; this.surf = surf; this.jit = jit; return this; }
  _v(x, y, z, nx, ny, nz, k, eu, ev) {
    const i = this.n++, cs = this.cs, sn = this.sn, o = i * 3;
    this.p[o] = this.ox + x * cs + z * sn; this.p[o + 1] = this.oy + y; this.p[o + 2] = this.oz - x * sn + z * cs;
    this.nr[o] = Math.round((nx * cs + nz * sn) * 127); this.nr[o + 1] = Math.round(ny * 127); this.nr[o + 2] = Math.round((-nx * sn + nz * cs) * 127);
    this.c[o] = Math.min(65535, this.r * k * 65535); this.c[o + 1] = Math.min(65535, this.g * k * 65535); this.c[o + 2] = Math.min(65535, this.b * k * 65535);
    if (this.far) { const q = i * 4; this.e[q] = eu; this.e[q + 1] = ev; this.e[q + 2] = this.m0; this.e[q + 3] = this.m1; } else { this.e[i * 2] = this.surf; this.e[i * 2 + 1] = ev ? 1 : 0; }
    return i;
  }
  /* corners in order round the face, seen from outside; k0 shades the first two (the foot), k1 the last two */
  quad(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, k0 = 1, k1 = 1) {
    this._grow(4, 6);
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = dx - ax, vy = dy - ay, vz = dz - az;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = 1 / (Math.hypot(nx, ny, nz) || 1); nx *= l; ny *= l; nz *= l;
    const j = 1 - this.jit * this.rnd(), s = this.sway;
    const a = this._v(ax, ay, az, nx, ny, nz, k0 * j, this.u0, this.far ? this.v0 : 0), b = this._v(bx, by, bz, nx, ny, nz, k0 * j, this.u1, this.far ? this.v0 : 0), c = this._v(cx, cy, cz, nx, ny, nz, k1 * j, this.u1, this.far ? this.v1 : s), d = this._v(dx, dy, dz, nx, ny, nz, k1 * j, this.u0, this.far ? this.v1 : s);
    const I = this.ix, o = this.ni; I[o] = a; I[o + 1] = b; I[o + 2] = c; I[o + 3] = a; I[o + 4] = c; I[o + 5] = d; this.ni += 6; return this;
  }
  tri(ax, ay, az, bx, by, bz, cx, cy, cz, k0 = 1, k1 = 1) {
    this._grow(3, 3);
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = 1 / (Math.hypot(nx, ny, nz) || 1); nx *= l; ny *= l; nz *= l;
    const j = 1 - this.jit * this.rnd();
    const a = this._v(ax, ay, az, nx, ny, nz, k0 * j, this.u0, this.v0), b = this._v(bx, by, bz, nx, ny, nz, k0 * j, this.u1, this.v0), c = this._v(cx, cy, cz, nx, ny, nz, k1 * j, (this.u0 + this.u1) / 2, this.v1);
    const I = this.ix, o = this.ni; I[o] = a; I[o + 1] = b; I[o + 2] = c; this.ni += 3; return this;
  }
  /* the six ways a face can look, each by the two spans it covers and where it stands */
  F(x0, x1, y0, y1, z, k0, k1) { return this.quad(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z, k0, k1); }
  K(x0, x1, y0, y1, z, k0, k1) { return this.quad(x1, y0, z, x0, y0, z, x0, y1, z, x1, y1, z, k0, k1); }
  R(z0, z1, y0, y1, x, k0, k1) { return this.quad(x, y0, z1, x, y0, z0, x, y1, z0, x, y1, z1, k0, k1); }
  L(z0, z1, y0, y1, x, k0, k1) { return this.quad(x, y0, z0, x, y0, z1, x, y1, z1, x, y1, z0, k0, k1); }
  T(x0, x1, z0, z1, y, k = 1) { return this.quad(x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0, k, k); }
  U(x0, x1, z0, z1, y, k = 0.62) { return this.quad(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1, k, k); }
  /* a box by its spans; `m` says which faces are made (F_ front, K_ back, L_, R_, T_ top, U_ under) */
  box(x0, x1, y0, y1, z0, z1, m = ALL, k0 = 0.88) {
    if (m & F_) this.F(x0, x1, y0, y1, z1, k0, 1); if (m & K_) this.K(x0, x1, y0, y1, z0, k0, 1);
    if (m & L_) this.L(z0, z1, y0, y1, x0, k0, 1); if (m & R_) this.R(z0, z1, y0, y1, x1, k0, 1);
    if (m & T_) this.T(x0, x1, z0, z1, y1); if (m & U_) this.U(x0, x1, z0, z1, y0);
    return this;
  }
  /* what has been written so far, as a place in the index: a block of a district is a run of it */
  mark() { return this.ni; }
  geometry() { return drain(this.geometrySteps()); }
  *geometrySteps() {
    const g = new THREE.BufferGeometry(), n = this.n;
    g.setAttribute('position', new THREE.BufferAttribute(this.p.slice(0, n * 3), 3)); yield;
    g.setAttribute('normal', new THREE.BufferAttribute(this.nr.slice(0, n * 3), 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(this.c.slice(0, n * 3), 3, true));
    g.setAttribute(this.far ? 'aWin' : 'aSurf', new THREE.BufferAttribute(this.e.slice(0, n * this.es), this.es)); yield;
    g.setIndex(new THREE.BufferAttribute(this.ix.slice(0, this.ni), 1));
    yield; g.computeBoundingSphere(); yield; g.computeBoundingBox();
    this.p = this.nr = this.c = this.e = this.ix = null;
    return g;
  }
}
export const bytesOf = (g) => { let b = g.index ? g.index.array.byteLength : 0; for (const k in g.attributes) b += g.attributes[k].array.byteLength; return b; };

/* ---------------- the far material ----------------
   A far house is a box under a roof, and from three hundred metres a bare box is a block, not a house. Its windows
   are drawn in the shader instead: each wall carries how many bays and storeys it spans and, bit by bit, which of its
   windows are there and which are lit, the same ones as on the house to walk past. So a far street has windows by
   day and lamplight by night and costs no triangle for it. Past where a window is smaller than a pixel they melt
   into the wall's own shade */
let farMat = null;
export function farMaterial() {
  if (farMat) return farMat;
  farMat = lambert({ vertexColors: true }, {
    key: 'ironfar',
    vpars: 'attribute vec4 aWin; varying vec4 vWin;',
    vnormal: 'vWin = aWin;',
    fpars: 'varying vec4 vWin; uniform float uNight; vec3 fEm;',
    fcolor: /* glsl */`{
      fEm = vec3(0.0);
      if (vWin.w > 0.5) {
        vec2 c = floor(vWin.xy), f = fract(vWin.xy), fw = fwidth(vWin.xy);
        float idx = c.x + 4.0 * c.y, ok = step(-0.5, c.x) * step(c.x, 3.5) * step(-0.5, c.y) * step(c.y, 4.5);
        float ex = mod(floor((vWin.w + 0.5) / exp2(idx)), 2.0) * ok, lit = mod(floor((vWin.z + 0.5) / exp2(idx)), 2.0);
        float win = smoothstep(0.27 - fw.x, 0.27 + fw.x, f.x) * (1.0 - smoothstep(0.73 - fw.x, 0.73 + fw.x, f.x)) * smoothstep(0.3 - fw.y, 0.3 + fw.y, f.y) * (1.0 - smoothstep(0.78 - fw.y, 0.78 + fw.y, f.y));
        float m = ex * mix(0.22, win, 1.0 - smoothstep(0.3, 0.8, max(fw.x, fw.y)));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${DARK.join(', ')}), m);
        /* a window smaller than a pixel is still a light: from the far shore it burns as bright as the near one looks */
        fEm = vec3(1.0, 0.56, 0.2) * (2.0 + 4.5 * smoothstep(260.0, 900.0, length(vWPos - cameraPosition))) * smoothstep(0.0, 0.5, uNight) * lit * m;
      }
      /* and from far off the light of the streets on the walls over them, which no lamp here casts: a warm wash, never on
         a roof, gone well before a house is near enough to change to its full finish (Session 3555) */
      vec3 fn = normalize(cross(dFdx(vWPos), dFdy(vWPos)));
      fEm += vec3(1.0, 0.45, 0.16) * diffuseColor.rgb * 0.5 * smoothstep(0.35, 0.15, abs(fn.y)) * smoothstep(0.0, 0.6, uNight) * smoothstep(300.0, 800.0, length(vWPos - cameraPosition));
    }`,
    flight: 'outgoingLight += fEm;',
  });
  return farMat;
}
export const nearMaterial = kitMaterial;

/* ---------------- one house, worked out ----------------
   `spec`: { w, d, storeys (1 to 5), roof ('side' | 'front' | 'hip' | 'mansard'), look ('grey' | 'pale'), shop, jetty,
   chimney (0, 1 or 2), party: { left, right } (a wall shared with the neighbour on that side: nothing is made on it),
   seed }. Anything left out is rolled from the seed.
   `place`: { x, z, yaw, floor (the ground floor's height in the world), low (the lowest ground under it), door (the
   ground at its door) }. A party side may be told how far the neighbour covers it: { top (the neighbour's eaves, in
   the world), z0, z1 (in this house's own z: its back, and its front) }, and, where its upper floors stand out over the
   street, { zg (its front at the ground), yj (the height they stand out from, in the world) }; `true` is a neighbour at
   least as tall and as deep. What a neighbour does not cover is drawn: each storey by its own front (Session 3657) */
export function plan(spec, place) {
  const look = spec.look === 'pale' ? 'pale' : 'grey', L = LOOKS[look], r = stream(spec.seed >>> 0), pale = look === 'pale';
  const w = spec.w, d = spec.d, n = clamp(spec.storeys || 3, 1, 5);
  const h = { spec, look, L, pale, seed: spec.seed >>> 0, x: place.x, z: place.z, yaw: place.yaw, cs: Math.cos(place.yaw), sn: Math.sin(place.yaw), F: place.floor, lo: Math.min(place.low ?? place.floor, place.floor) - place.floor - 0.7, gd: 0, w, d, n };
  // storeys
  const st = [lerp(L.storey0[0], L.storey0[1], r()) + (spec.shop ? 0.15 : 0)], up = lerp(L.storey[0], L.storey[1], r());
  for (let k = 1; k < n; k++) st.push(pale ? (k === 1 ? up + 0.55 : k === n - 1 && n > 2 ? up - 0.3 : up) : up - (k === n - 1 && n > 2 ? 0.15 : 0));
  const sy = [0]; for (const s of st) sy.push(sy[sy.length - 1] + s);
  h.st = st; h.sy = sy; h.E = sy[n];
  // the plan: bays, the jetty, the door
  h.nb = clamp(Math.round(w / (pale ? 2.35 : 2.15)), 2, 4); h.bw = w / h.nb;
  h.j = !pale && spec.jetty && n > 1 ? 0.45 : 0; h.zf = d / 2; h.zu = h.zf + h.j; h.zb = -d / 2;
  h.shop = !!spec.shop; h.di = h.shop ? (r() < 0.5 ? 0 : h.nb - 1) : Math.floor(r() * h.nb); if (pale && !h.shop && h.nb === 3) h.di = 1;
  h.dw = pale ? Math.min(1.5, h.bw - 0.7) : Math.min(1.15, h.bw - 0.6); h.dh = pale ? 2.65 : 2.15;
  /* the door's steps: from the floor down to the ground at the door, each a tread out into the street */
  { const cx = -w / 2 + (h.di + 0.5) * h.bw, lz = h.zf + 0.6, gy = place.ground ? place.ground(h.x + cx * h.cs + lz * h.sn, h.z - cx * h.sn + lz * h.cs) : place.door ?? place.floor; h.gd = Math.min(0, gy - h.F);
    const ns = clamp(Math.ceil((-h.gd + 0.02) / 0.19), 1, 6), sw = h.dw / 2 + (pale ? 0.5 : 0.28); h.stoop = { x: cx, hx: sw, z0: h.zf, z1: h.zf + 0.1 + STEP * ns, n: ns, rise: Math.max(0.1, (-h.gd + 0.12) / ns) }; }
  if (h.shop) { const y1 = st[0], top = y1 - 0.62; h.sx0 = h.di === 0 ? -w / 2 + h.bw + 0.1 : -w / 2 + 0.4; h.sx1 = h.di === 0 ? w / 2 - 0.4 : w / 2 - h.bw - 0.1; h.stop = top; h.awn = { y0: top + 0.3, y1: top - 0.35, out: 1.35 }; }
  // the roof
  let roof = ROOFS.includes(spec.roof) ? spec.roof : 'side'; const pl = spec.party && spec.party.left, pr = spec.party && spec.party.right;
  if (roof === 'hip' && (pl || pr)) roof = 'side';
  h.roof = roof; h.zc = (h.zu + h.zb) / 2; h.dz = (h.zu - h.zb) / 2;   /* the roof covers the jetty too */
  const pitch = lerp(L.pitch[0], L.pitch[1], r()) * Math.PI / 180;
  h.hs = roof === 'front' ? w / 2 : roof === 'hip' ? Math.min(w / 2, h.dz) : h.dz;
  if (roof === 'mansard') { h.m1 = Math.min(2.3, st[n - 1] * 0.8); h.r1 = 0.62; h.rise = h.m1 + (h.hs - h.r1) * Math.tan(22 * Math.PI / 180); } else h.rise = Math.min(7.6, h.hs * Math.tan(pitch));
  h.ov = L.eave;
  h.pl = pl ? (pl === true ? { top: 1e9, z0: -1e9, z1: 1e9, zg: 1e9, yj: -1e9 } : { top: pl.top - h.F, z0: pl.z0 ?? -1e9, z1: pl.z1 ?? 1e9, zg: pl.zg ?? pl.z1 ?? 1e9, yj: pl.yj === undefined ? -1e9 : pl.yj - h.F }) : null;
  h.pr = pr ? (pr === true ? { top: 1e9, z0: -1e9, z1: 1e9, zg: 1e9, yj: -1e9 } : { top: pr.top - h.F, z0: pr.z0 ?? -1e9, z1: pr.z1 ?? 1e9, zg: pr.zg ?? pr.z1 ?? 1e9, yj: pr.yj === undefined ? -1e9 : pr.yj - h.F }) : null;
  // colours
  h.cWall = lin(pick(L.wall, r())); h.cGround = L.ground ? lin(pick(L.ground, r())) : h.cWall; h.cRoof = lin(pick(L.roof, r())); h.cWood = lin(pick(L.wood, r())); h.cPaint = lin(pick(L.paint, r())); h.cAwn = lin(pick(L.awning, r()));
  // the windows: which are there and which are lit, by bay and storey, front and back. A bit is bay + 4 * storey
  h.existF = 0; h.litF = 0; h.existB = 0; h.litB = 0;
  for (let k = 0; k < n; k++) for (let i = 0; i < h.nb; i++) {
    const b = 1 << (i + 4 * k);
    h.existF |= b; if ((k === 0 && h.shop && i !== h.di) || (!(k === 0 && i === h.di) && r() < 0.58)) h.litF |= b;
    if (r() < (k === 0 ? 0.45 : 0.7)) { h.existB |= b; if (r() < 0.55) h.litB |= b; }
  }
  // what is hung on it
  h.shut = !pale && r() < 0.6; h.ties = !pale && r() < 0.6; h.pipe = r() < 0.6 ? (r() < 0.5 ? -1 : 1) : 0; h.lamp = r() < (pale ? 0.7 : 0.55) ? (h.di < h.nb / 2 ? 1 : -1) : 0;
  h.band = pale || r() < 0.5; h.hood = pale ? (r() < 0.5 ? 'pediment' : 'flat') : null; h.balcony = pale && n > 1 && !h.j && r() < 0.4 ? Math.floor(h.nb / 2) : -1;
  h.awning = h.shop && r() < 0.55; h.sign = h.shop ? r() < 0.75 : !pale && r() < 0.1; h.signSide = r() < 0.5 ? -1 : 1;
  h.arch = pale && r() < 0.5; h.parapet = pale && roof === 'side' && r() < 0.55; h.corbel = !pale && roof === 'side' && r() < 0.6;
  h.crow = !pale && roof === 'front' && r() < 0.3; h.hoist = !pale && roof === 'front' && !h.crow && r() < 0.45; h.attic = roof === 'front' && h.rise > 2.6;
  h.dorm = []; if ((roof === 'side' || roof === 'mansard') && (roof === 'mansard' || r() < (pale ? 0.75 : 0.45))) { const nd = roof === 'mansard' ? h.nb : h.nb > 2 && r() < 0.5 ? 2 : 1; for (let i = 0; i < nd; i++) h.dorm.push(nd === h.nb ? -w / 2 + (i + 0.5) * h.bw : nd === 1 ? (h.nb % 2 ? 0 : (r() < 0.5 ? -0.5 : 0.5) * h.bw) : (i ? 1 : -1) * (h.nb === 4 ? h.bw : h.bw * 0.5 + (h.nb === 3 ? h.bw * 0.5 : 0))); }
  // the stacks: against an end wall, clear of the ridge by a metre; a tall house may have two
  h.stacks = []; const nc = spec.chimney === undefined ? (r() < 0.85 ? 1 + (n > 2 && r() < 0.3 ? 1 : 0) : 0) : spec.chimney, s0 = r() < 0.5 ? -1 : 1;
  for (let i = 0; i < nc; i++) {
    const side = i ? -s0 : s0, cx = side * (w / 2 - (roof === 'hip' ? h.hs * 0.55 : 0.52)), cz = roof === 'front' ? h.zc + (i ? 0.3 : -0.25) * d : roof === 'hip' ? h.zc : h.zc - (roof === 'mansard' ? 0 : 0.7);
    h.stacks.push({ x: cx, z: cz, hx: 0.36, hz: 0.5, y0: roofY(h, cx, cz) - 0.5, y1: h.E + h.rise + (pale ? 0.9 : 1.25) + r() * 0.5 });
  }
  h.long = h.balcony >= 0 && r() < 0.35; h.banner = pale && n > 2 && r() < 0.2 ? (r() < 0.5 ? -1 : 1) : 0;
  h.top = h.E + h.rise;
  h.topLit = Math.floor(stream(h.seed ^ 0x3555)() * 16);   /* which of its roof's windows are lit (a bit each: the dormers in turn, the attic's the first), off a stream of its own; near and far read the same (Session 3555) */
  return h;
}
/* the roof's height over the ground floor at a place in the house's own frame */
export function roofY(h, lx, lz) { return h.E + prof(h, h.roof === 'front' ? h.w / 2 - Math.abs(lx) : h.roof === 'hip' ? Math.min(h.w / 2 - Math.abs(lx), h.dz - Math.abs(lz - h.zc)) : h.dz - Math.abs(lz - h.zc)); }
/* how high the roof stands `t` metres in from its eaves */
function prof(h, t) { return h.roof === 'mansard' ? (t < h.r1 ? h.m1 * t / h.r1 : h.m1 + (h.rise - h.m1) * (t - h.r1) / (h.hs - h.r1)) : h.rise * t / h.hs; }

/* the underside of what a roof carries out past its end wall (Session 3668): a strip from the wall at `u0` out to the
   edge at `u1`, along the roof's own line `P` ([across, y], from eave to eave), in the boards of the eaves. A roof is one
   sheet, and from the street close under it the sheet was looked at from behind and was not there. `along` is the way
   the strip stands out: 'x' for a ridge along the street, 'z' for a gable to it */
function verge(B, u0, u1, P, along) {
  if (Math.abs(u1 - u0) < 0.05) return;
  for (let i = 0; i + 1 < P.length; i++) { const [p, yp] = P[i], [q, yq] = P[i + 1];
    if (along === 'x' ? (u1 > u0) === (q > p) : (u1 > u0) !== (q > p)) { if (along === 'x') B.quad(u0, yp, p, u1, yp, p, u1, yq, q, u0, yq, q, 0.55, 0.55); else B.quad(p, yp, u0, p, yp, u1, q, yq, u1, q, yq, u0, 0.55, 0.55); }
    else if (along === 'x') B.quad(u1, yp, p, u0, yp, p, u0, yq, q, u1, yq, q, 0.55, 0.55); else B.quad(p, yp, u1, p, yp, u0, q, yq, u0, q, yq, u1, 0.55, 0.55); }
}

/* ---------------- the roof's faces, near and far alike ---------------- */
function roofFaces(B, h, near) {
  const { w, E, rise, zc, dz, ov, roof } = h, a = w / 2, z0 = zc - dz, z1 = zc + dz, y1 = E + rise, gl = h.pl ? 0.02 : 0.22, gr = h.pr ? 0.02 : 0.22;
  B.ink(h.cRoof, near ? h.L.roofSurf : 0, 0.1);
  if (roof === 'side') {
    const dy = ov * rise / dz;
    B.quad(-a - gl, E - dy, z1 + ov, a + gr, E - dy, z1 + ov, a + gr, y1, zc, -a - gl, y1, zc, 0.86, 1);
    B.quad(a + gr, E - dy, z0 - ov, -a - gl, E - dy, z0 - ov, -a - gl, y1, zc, a + gr, y1, zc, 0.86, 1);
    if (near) { B.ink(h.cRoof, 0, 0.03); B.F(-a - gl, a + gr, E - dy - 0.1, E - dy, z1 + ov, 0.7, 0.7); B.K(-a - gl, a + gr, E - dy - 0.1, E - dy, z0 - ov, 0.7, 0.7); B.ink(h.cWood, SURF.wood); B.quad(-a - gl, E - dy - 0.1, z1, a + gr, E - dy - 0.1, z1, a + gr, E - dy - 0.1, z1 + ov, -a - gl, E - dy - 0.1, z1 + ov, 0.5, 0.6); B.quad(a + gr, E - dy - 0.1, z0, -a - gl, E - dy - 0.1, z0, -a - gl, E - dy - 0.1, z0 - ov, a + gr, E - dy - 0.1, z0 - ov, 0.5, 0.6);
      const P = [[z0, E], [zc, y1], [z1, E]]; verge(B, a, a + gr, P, 'x'); verge(B, -a, -a - gl, P, 'x');
      for (const [z, e] of [[z1, z1 + ov], [z0, z0 - ov]]) for (const [x, s] of [[a + gr, gr > 0.1 ? 1 : 0], [-a - gl, gl > 0.1 ? -1 : 0]]) if (s) { /* the eaves' box is shut at its ends, and to the wall behind them */ if ((s > 0) === (e > z)) B.quad(x, E - dy - 0.1, e, x, E - dy - 0.1, z, x, E, z, x, E - dy, e, 0.6, 0.6); else B.quad(x, E - dy - 0.1, z, x, E - dy - 0.1, e, x, E - dy, e, x, E, z, 0.6, 0.6); const w0 = s > 0 ? a : x, w1 = s > 0 ? x : -a; if (e > z) B.K(w0, w1, E - dy - 0.1, E, z, 0.55, 0.55); else B.F(w0, w1, E - dy - 0.1, E, z, 0.55, 0.55); } }
  } else if (roof === 'mansard') {
    const ym = E + h.m1, zi = dz - h.r1;
    B.quad(-a - gl, E, z1 + 0.12, a + gr, E, z1 + 0.12, a + gr, ym, zc + zi, -a - gl, ym, zc + zi, 0.84, 1); B.quad(a + gr, E, z0 - 0.12, -a - gl, E, z0 - 0.12, -a - gl, ym, zc - zi, a + gr, ym, zc - zi, 0.84, 1);
    B.quad(-a - gl, ym, zc + zi, a + gr, ym, zc + zi, a + gr, y1, zc, -a - gl, y1, zc, 0.95, 1); B.quad(a + gr, ym, zc - zi, -a - gl, ym, zc - zi, -a - gl, y1, zc, a + gr, y1, zc, 0.95, 1);
    if (near) { B.ink(h.cWood, SURF.wood); B.U(-a - gl, a + gr, z1, z1 + 0.12, E, 0.55); B.U(-a - gl, a + gr, z0 - 0.12, z0, E, 0.55); const P = [[z0 - 0.12, E], [zc - zi, ym], [zc, y1], [zc + zi, ym], [z1 + 0.12, E]]; verge(B, a, a + gr, P, 'x'); verge(B, -a, -a - gl, P, 'x'); }
  } else if (roof === 'front') {
    const ol = h.pl ? 0.03 : ov, or = h.pr ? 0.03 : ov, dl = ol * rise / a, dr = or * rise / a, zF = z1 + (h.crow ? -0.1 : ov * 0.8), zK = z0 - 0.15;
    B.quad(-a - ol, E - dl, zK, -a - ol, E - dl, zF, 0, y1, zF, 0, y1, zK, 0.86, 1); B.quad(a + or, E - dr, zF, a + or, E - dr, zK, 0, y1, zK, 0, y1, zF, 0.86, 1);
    if (near) { B.ink(h.cWood, SURF.wood); B.quad(-a - ol, E - dl - 0.1, zF, -a, E - dl - 0.1, zF, -a, E - dl - 0.1, zK, -a - ol, E - dl - 0.1, zK, 0.5, 0.6); B.quad(a, E - dr - 0.1, zF, a + or, E - dr - 0.1, zF, a + or, E - dr - 0.1, zK, a, E - dr - 0.1, zK, 0.5, 0.6);
      const P = [[-a - ol, E - dl], [0, y1], [a + or, E - dr]]; verge(B, z1, zF, P, 'z'); verge(B, z0, zK, P, 'z');
      for (const [x, e, dd] of [[-a, -a - ol, dl], [a, a + or, dr]]) if (Math.abs(e - x) > 0.05) { const l = Math.min(x, e), m = Math.max(x, e), yl = l === e ? E - dd : E, ym = m === e ? E - dd : E; B.quad(l, E - dd - 0.1, zF, m, E - dd - 0.1, zF, m, ym, zF, l, yl, zF, 0.6, 0.6); B.quad(m, E - dd - 0.1, zK, l, E - dd - 0.1, zK, l, yl, zK, m, ym, zK, 0.6, 0.6); if (e < x) B.L(zK, zF, E - dd - 0.1, E - dd, e, 0.6, 0.6); else B.R(zK, zF, E - dd - 0.1, E - dd, e, 0.6, 0.6); } }
  } else {
    const b = dz, hh = h.hs, rx = a - hh, rz = b - hh, o = ov, dy = o * rise / hh;
    B.quad(-a - o, E - dy, zc + b + o, a + o, E - dy, zc + b + o, rx, y1, zc + rz, -rx, y1, zc + rz, 0.86, 1); B.quad(a + o, E - dy, zc - b - o, -a - o, E - dy, zc - b - o, -rx, y1, zc - rz, rx, y1, zc - rz, 0.86, 1);
    B.quad(a + o, E - dy, zc + b + o, a + o, E - dy, zc - b - o, rx, y1, zc - rz, rx, y1, zc + rz, 0.86, 1); B.quad(-a - o, E - dy, zc - b - o, -a - o, E - dy, zc + b + o, -rx, y1, zc + rz, -rx, y1, zc - rz, 0.86, 1);
    if (near) { B.ink(h.cWood, SURF.wood); B.U(-a - o, a + o, zc - b - o, zc + b + o, E - dy - 0.02, 0.55); }
  }
}
/* the walls' pointed tops under the roof: the two ends of a ridge along the street, the front and back of a gable to it */
function gables(B, h, near) {
  const { w, E, rise, zc, dz, roof } = h, a = w / 2, y1 = E + rise;
  if (roof === 'side') { B.tri(a, E, zc + dz, a, E, zc - dz, a, y1, zc, 0.92, 1); B.tri(-a, E, zc - dz, -a, E, zc + dz, -a, y1, zc, 0.92, 1); }
  else if (roof === 'mansard') {
    const ym = E + h.m1, zi = dz - h.r1;
    for (const s of [1, -1]) { const x = s * a, q = (za, ya, zb2, yb, zc2, yc) => (s > 0 ? B.tri(x, ya, za, x, yb, zb2, x, yc, zc2, 0.95, 1) : B.tri(x, yb, zb2, x, ya, za, x, yc, zc2, 0.95, 1)); q(zc + dz, E, zc - dz, E, zc - zi, ym); q(zc + dz, E, zc - zi, ym, zc + zi, ym); q(zc + zi, ym, zc - zi, ym, zc, y1); }
  } else if (roof === 'front') { B.tri(-a, E, zc + dz, a, E, zc + dz, 0, y1, zc + dz, 0.94, 1); B.tri(a, E, zc - dz, -a, E, zc - dz, 0, y1, zc - dz, 0.94, 1); }
}

/* ---------------- the house to walk past ---------------- */
export function near(B, h) {
  const { w, d, n, st, sy, E, nb, bw, zf, zu, zb, j, L, pale } = h, a = w / 2, r = stream(h.seed ^ 0x2545f491);
  B.at(h);
  const wallInk = (k) => B.ink(k === 0 ? h.cGround : h.cWall, k === 0 ? L.groundSurf : L.wallSurf, 0.05), trim = () => B.ink(L.trim, pale ? SURF.plain : SURF.stone, 0.04);
  const glass = (lit) => (lit ? B.ink(GLASS, SURF.window, 0) : B.ink(DARK, 0, 0.25));
  const bit = (i, k) => 1 << (i + 4 * k);
  /* the ends of what runs along the front (bands, cornice, gutter): shown unless the neighbour's stand level with them */
  const shown = (P) => !P || Math.abs(P.top - E) > 0.06 || Math.abs(P.z1 - zu) > 0.02, LE = shown(h.pl) ? L_ : 0, RE = shown(h.pr) ? R_ : 0;
  // the plinth: a course of darker stone down into the ground on whichever sides are open
  B.ink(L.base, SURF.stone, 0.05).box(-a - (h.pl ? 0 : 0.08), a + (h.pr ? 0 : 0.08), h.lo, 0.22, zb - 0.08, zf + 0.08, F_ | K_ | T_ | L_ | R_, 0.7);

  // ---- the front, storey by storey: piers between the windows, a spandrel under and over each, and each window set back in its reveal
  for (let k = 0; k < n; k++) {
    const y0 = sy[k], y1 = sy[k + 1], z = k ? zu : zf, tall = pale && k === 1, sill = y0 + (k === 0 ? 1.05 : tall ? 0.5 : L.sill), head0 = y1 - (tall ? 0.8 : L.head), ww = Math.min(bw * L.pane, L.paneMax), rv = L.reveal;
    let x = -a, head = head0;
    /* the Crown's ground floor is channelled: a dark joint across every pier each half metre */
    const joints = (xa, xb, ya, yb) => { if (!pale || k) return; B.ink(L.base, 0, 0.02); for (let y = Math.max(0.7, ya + 0.25); y < yb - 0.2; y += 0.5) B.F(xa, xb, y - 0.03, y + 0.03, z + 0.012, 0.55, 0.55); };
    const pier = (x1) => { if (x1 > x + 0.001) { wallInk(k); B.F(x, x1, y0, y1, z, k ? 0.96 : 0.86, 1); joints(x, x1, y0, y1); } x = x1; };
    if (k === 0 && h.shop) {
      /* a shop: the door at one end, and the rest of the ground floor one framed opening of small panes over a stall-board */
      const di = h.di, dx = -a + (di + 0.5) * bw, s0 = h.sx0, s1 = h.sx1, top = h.stop, ris = 0.72, zi = z - 0.22;
      const door = () => doorway(B, h, dx, z, y1);
      if (di === 0) { pier(dx - h.dw / 2); door(); x = dx + h.dw / 2; }
      pier(s0); wallInk(0); B.F(s0, s1, y0, ris, z, 0.86, 0.95); B.F(s0, s1, top, y1, z);
      B.ink(h.cWall, 0, 0.02); B.L(zi, z, ris, top, s1, 0.5, 0.6); B.R(zi, z, ris, top, s0, 0.5, 0.6); B.U(s0, s1, zi, z, top, 0.45); B.ink(h.cWood, SURF.wood).T(s0, s1, zi, z + 0.1, ris, 0.9).F(s0, s1, ris - 0.07, ris, z + 0.1, 0.8, 0.9);
      glass(true); B.F(s0, s1, ris, top, zi);
      const np = Math.max(2, Math.round((s1 - s0) / 0.75)); B.ink(h.cPaint, SURF.wood, 0.03);
      for (let i = 0; i <= np; i++) { const px = s0 + (s1 - s0) * i / np; B.F(px - 0.035, px + 0.035, ris, top, zi + 0.03); } B.F(s0, s1, (ris + top) / 2 + 0.25, (ris + top) / 2 + 0.31, zi + 0.03);
      B.box(s0 - 0.12, s1 + 0.12, top, top + 0.42, z, z + 0.07, F_ | U_ | L_ | R_ | T_, 0.9);   /* the fascia board, painted */
      x = s1; if (di !== 0) { pier(dx - h.dw / 2); door(); x = dx + h.dw / 2; }
      pier(a);
      if (h.awning) { const ay = h.awn.y0, ay2 = h.awn.y1, az = z + h.awn.out; B.ink(h.cAwn, SURF.cloth, 0.05); B.quad(s0, ay2, az, s1, ay2, az, s1, ay, z + 0.08, s0, ay, z + 0.08, 0.95, 1); B.quad(s1, ay2, az, s0, ay2, az, s0, ay, z + 0.08, s1, ay, z + 0.08, 0.6, 0.7); B.quad(s0, ay2 - 0.18, az, s1, ay2 - 0.18, az, s1, ay2, az, s0, ay2, az, 0.85, 0.95);
        B.ink(IRON, 0, 0.02); for (const sx of [s0 + 0.05, s1 - 0.05]) B.quad(sx - 0.02, top - 0.5, z, sx + 0.02, top - 0.5, z, sx + 0.02, ay2, az, sx - 0.02, ay2, az, 1, 1); }
    } else for (let i = 0; i < nb; i++) {
      const cx = -a + (i + 0.5) * bw;
      if (k === 0 && i === h.di) { pier(cx - h.dw / 2); doorway(B, h, cx, z, y1); x = cx + h.dw / 2; continue; }
      const x0 = cx - ww / 2, x1 = cx + ww / 2, zi = z - rv, lit = !!(h.litF & bit(i, k)), arch = k === 0 && h.arch; if (arch) head = y1 - 0.5 - ww / 2;
      pier(x0); wallInk(k); B.F(x0, x1, y0, sill, z, k ? 0.96 : 0.86, 1); B.F(x0, x1, head, y1, z); joints(x0, x1, y0, sill); x = x1;
      if (arch) { /* a round head over the window: a fan of glass in a ring of dressed stone */
        const R = ww / 2, N = 6, P = (q, rr) => [cx - Math.cos(q * Math.PI / N) * rr, head + Math.sin(q * Math.PI / N) * rr];
        glass(lit); for (let q = 0; q < N; q++) { const a0 = P(q, R), a1 = P(q + 1, R); B.tri(cx, head, z + 0.015, a0[0], a0[1], z + 0.015, a1[0], a1[1], z + 0.015, 1, 1); }
        trim(); for (let q = 0; q < N; q++) { const a0 = P(q, R), a1 = P(q + 1, R), b0 = P(q, R + 0.15), b1 = P(q + 1, R + 0.15); B.quad(a0[0], a0[1], z + 0.05, b0[0], b0[1], z + 0.05, b1[0], b1[1], z + 0.05, a1[0], a1[1], z + 0.05, 0.95, 1); }
        B.box(cx - 0.1, cx + 0.1, head + R - 0.04, head + R + 0.3, z, z + 0.09, F_ | L_ | R_ | T_, 0.95); }
      B.ink(k === 0 ? h.cGround : h.cWall, 0, 0.02); B.R(zi, z, sill, head, x0, 0.5, 0.62); B.L(zi, z, sill, head, x1, 0.5, 0.62); B.U(x0, x1, zi, z, head, 0.42); B.T(x0, x1, zi, z, sill, 0.8);
      glass(lit); B.F(x0, x1, sill, head, zi);
      B.ink(pale ? L.trim : h.cPaint, SURF.wood, 0.02); B.F(cx - 0.03, cx + 0.03, sill, head, zi + 0.025); const bars = tall ? 3 : 2; for (let q = 1; q < bars; q++) { const by = lerp(sill, head, q / bars); B.F(x0, x1, by - 0.025, by + 0.025, zi + 0.025); }
      trim(); B.box(x0 - 0.14, x1 + 0.14, sill - 0.11, sill, z, z + 0.09, F_ | T_ | U_ | L_ | R_, 0.9);
      if (pale) {
        /* the Crown's windows: a moulded frame, and on the tall first floor a hood over each, pointed or flat */
        B.box(x0 - 0.13, x0, sill, head, z, z + 0.05, F_ | L_, 0.95); B.box(x1, x1 + 0.13, sill, head, z, z + 0.05, F_ | R_, 0.95); if (!arch) B.box(x0 - 0.13, x1 + 0.13, head, head + 0.16, z, z + 0.05, F_ | T_ | L_ | R_, 0.95);
        if (tall) { const hy = head + 0.24, hx0 = x0 - 0.26, hx1 = x1 + 0.26; B.box(hx0, hx1, hy, hy + 0.1, z, z + 0.2, F_ | U_ | L_ | R_ | (h.hood === 'flat' ? T_ : 0), 0.9); if (h.hood === 'pediment') { B.tri(hx0, hy + 0.1, z + 0.16, hx1, hy + 0.1, z + 0.16, cx, hy + 0.48, z + 0.16, 0.92, 1); B.quad(hx0, hy + 0.1, z + 0.2, cx, hy + 0.5, z + 0.2, cx, hy + 0.5, z, hx0, hy + 0.1, z, 1, 1); B.quad(cx, hy + 0.5, z + 0.2, hx1, hy + 0.1, z + 0.2, hx1, hy + 0.1, z, cx, hy + 0.5, z, 1, 1); } }
      } else {
        B.box(x0 - 0.16, x1 + 0.16, head, head + 0.24, z, z + 0.04, F_ | U_ | L_ | R_, 0.92);   /* a lintel stone */
        if (k === 0) { B.ink(IRON, 0, 0.02); for (let q = 1; q < 4; q++) { const bx = lerp(x0, x1, q / 4); B.F(bx - 0.018, bx + 0.018, sill, head, z - 0.04); } }   /* ground-floor windows are barred */
        else if (h.shut) { const sw = ww / 2 - 0.03; B.ink(h.cPaint, SURF.wood, 0.08); B.box(x0 - sw - 0.02, x0 - 0.02, sill, head, z, z + 0.045, F_ | L_ | T_, 0.9); B.box(x1 + 0.02, x1 + sw + 0.02, sill, head, z, z + 0.045, F_ | R_ | T_, 0.9);
          B.ink(IRON, 0, 0.02); for (const hy of [sill + 0.22, head - 0.22]) { B.F(x0 - sw - 0.02, x0 - 0.02, hy - 0.03, hy + 0.03, z + 0.05); B.F(x1 + 0.02, x1 + sw + 0.02, hy - 0.03, hy + 0.03, z + 0.05); } }
      }
      if (i === h.balcony && k === 1) balcony(B, h, h.long ? 0 : cx, y0, z, h.long ? a - 0.35 : Math.min(h.bw * 0.48, 1.15));
      head = head0;
    }
    if (!(k === 0 && h.shop)) pier(a);
    // the line between this storey and the next
    if (k < n - 1) {
      const yb = y1;
      if (k === 0 && j) { B.ink(h.cWood, SURF.wood, 0.06).box(-a, a, yb - 0.24, yb, zf, zu + 0.03, F_ | U_ | LE | RE, 0.85);   /* the jetty's beam, and a bracket under it at every pier */
        const iron = h.ties; B.ink(iron ? IRON : h.cWood, iron ? 0 : SURF.wood, 0.04);
        for (let i = 0; i <= nb; i++) { const bx = clamp(-a + i * bw, -a + 0.12, a - 0.12), t = 0.07; if (i > 0 && i < nb && i === h.di + (h.di < nb / 2 ? 0 : 1) && h.shop) continue; B.tri(bx + t, yb - 0.24, zf, bx + t, yb - 0.24, zu, bx + t, yb - 0.86, zf, 0.8, 0.7); B.tri(bx - t, yb - 0.24, zu, bx - t, yb - 0.24, zf, bx - t, yb - 0.86, zf, 0.8, 0.7); B.quad(bx - t, yb - 0.86, zf, bx + t, yb - 0.86, zf, bx + t, yb - 0.24, zu, bx - t, yb - 0.24, zu, 0.6, 0.75); }
      } else if (h.band || k === 0) { trim(); const bh = pale && k === 0 ? 0.3 : 0.16, bp = pale && k === 0 ? 0.11 : 0.06; B.box(-a, a, yb - bh / 2, yb + bh / 2, z, z + bp, F_ | T_ | U_ | LE | RE, 0.92); }
      if (h.ties && k > 0) { B.ink(IRON, 0, 0.02); for (let i = 1; i < nb; i++) { const tx = -a + i * bw, s = 0.2, t = 0.03, zz = zu + 0.03; B.quad(tx - s - t, yb - s + t, zz, tx - s + t, yb - s - t, zz, tx + s + t, yb + s - t, zz, tx + s - t, yb + s + t, zz); B.quad(tx + s - t, yb - s - t, zz, tx + s + t, yb - s + t, zz, tx - s + t, yb + s + t, zz, tx - s - t, yb + s - t, zz); } }
    }
  }
  // the top of the front: a cornice on the Crown's street, a plain eaves course in the old town
  if (h.roof !== 'front') { trim(); if (pale) { B.box(-a, a, E - 0.42, E - 0.2, zu, zu + 0.14, F_ | U_ | LE | RE, 0.9); B.box(-a - (h.pl ? 0 : 0.1), a + (h.pr ? 0 : 0.1), E - 0.2, E + 0.04, zu, zu + 0.3, F_ | U_ | T_ | LE | RE, 0.92); } else { B.box(-a, a, E - 0.2, E, zu, zu + 0.07, F_ | U_, 0.9); if (h.corbel) for (let i = 0; i < nb * 2; i++) { const cx = -a + (i + 0.5) * bw / 2; B.box(cx - 0.11, cx + 0.11, E - 0.42, E - 0.2, zu, zu + 0.2, F_ | U_ | L_ | R_, 0.85); } } }
  if (h.roof === 'side') { const dy = h.ov * h.rise / h.dz, ze = zu + h.ov; B.ink(pale ? L.trim : LEAD, 0, 0.03).box(-a, a, E - dy - 0.16, E - dy - 0.02, ze - 0.02, ze + 0.12, F_ | U_ | LE | RE, 0.85); }   /* a gutter along the eaves */
  if (h.parapet) { /* a low wall over the cornice with a pier at each end and between the bays, hiding the roof's foot */
    trim(); B.box(-a, a, E + 0.04, E + 0.62, zu + 0.02, zu + 0.2, F_ | K_ | T_ | LE | RE, 0.95);
    for (let i = 0; i <= nb; i++) { const px = clamp(-a + i * bw, -a + 0.2, a - 0.2); B.box(px - 0.2, px + 0.2, E + 0.04, E + 0.8, zu, zu + 0.26, F_ | K_ | L_ | R_ | T_, 0.95); } }
  // corner strips on the Crown's fronts
  if (pale) { trim(); for (const s of [-1, 1]) { const x0 = s < 0 ? -a : a - 0.42, free = s < 0 ? LE : RE; B.box(x0, x0 + 0.42, sy[1] + 0.15, E - 0.42, zu, zu + 0.05, F_ | (s < 0 ? R_ | (free ? L_ : 0) : L_ | (free ? R_ : 0)), 0.94); } }
  if (h.pipe) { const px = h.pipe * (a - (pale ? 0.62 : 0.3)); B.ink(LEAD, 0, 0.04).box(px - 0.06, px + 0.06, 0.3, E - 0.25, zu, zu + 0.11, F_ | L_ | R_, 0.9); if (j) B.box(px - 0.06, px + 0.06, 0.3, sy[1] - 0.24, zf, zf + 0.11, F_ | L_ | R_, 0.9); }
  if (h.lamp) lampIron(B, h, clamp(-a + (h.di + 0.5) * bw + h.lamp * (h.dw / 2 + 0.45), -a + 0.3, a - 0.3), Math.min(sy[1] - 0.35, 2.9), zf);
  if (h.banner) banner(B, h, h.banner * (a - bw), sy[Math.min(n, 3)] - 0.15, zu);
  if (h.sign) hangingSign(B, h, h.signSide * (a - 0.5), sy[1] + (j ? 0.75 : 0.5), zu);

  // ---- the back: one plain wall with flat windows; the sides: only what the neighbour does not cover
  B.ink(h.cWall, L.wallSurf, 0.05).K(-a, a, h.lo, E, zb, 0.82, 1);
  for (let k = 0; k < n; k++) for (let i = 0; i < nb; i++) if (h.existB & bit(i, k)) { const cx = a - (i + 0.5) * bw, y0 = sy[k] + 1.0, y1 = sy[k + 1] - 0.55, ww = Math.min(bw * 0.4, 1.0); trim(); B.K(cx - ww / 2 - 0.1, cx + ww / 2 + 0.1, y0 - 0.1, y1 + 0.14, zb - 0.02, 0.9, 1); glass(!!(h.litB & bit(i, k))); B.K(cx - ww / 2, cx + ww / 2, y0, y1, zb - 0.04); }
  for (const s of [-1, 1]) {
    const P = s < 0 ? h.pl : h.pr, x = s * a, side = (z0, z1, y0, y1, k0 = 0.9) => { if (z1 > z0 + 0.01 && y1 > y0 + 0.01) (s > 0 ? B.R(z0, z1, y0, y1, x, k0, 1) : B.L(z0, z1, y0, y1, x, k0, 1)); };
    B.ink(h.cWall, L.wallSurf, 0.05);
    if (!P) {
      side(zb, zf, h.lo, sy[1], 0.82); if (n > 1) side(zb, zu, sy[1], E, 0.95); if (j) (s > 0 ? B.U(a - 0.02, a, zf, zu, sy[1], 0.5) : B.U(-a, -a + 0.02, zf, zu, sy[1], 0.5));
      for (let k = 0; k < n; k++) if (r() < 0.55) { const cz = lerp(zb + 1.6, zf - 1.6, r()), y0 = sy[k] + 1.0, y1 = sy[k + 1] - 0.55, lit = r() < 0.3, e = s * 0.02; trim(); const q = x; (s > 0 ? B.R(cz - 0.6, cz + 0.6, y0 - 0.1, y1 + 0.14, q + e, 0.9, 1) : B.L(cz - 0.6, cz + 0.6, y0 - 0.1, y1 + 0.14, q + e, 0.9, 1)); /* (it was drawn in the wall's own plane, and came and went; Session 3668) */ glass(lit); (s > 0 ? B.R(cz - 0.5, cz + 0.5, y0, y1, q + e * 2) : B.L(cz - 0.5, cz + 0.5, y0, y1, q + e * 2)); B.ink(h.cWall, L.wallSurf, 0.05); }
    } else {
      /* above its eaves the whole side; under them what stands behind it, and what stands before it, storey by storey: this
         house's front and the neighbour's are each one line at the ground and another where the upper floors stand out */
      const top = Math.max(h.lo, Math.min(E, P.top - 0.3)), c0 = clamp(P.z0, zb, zf), ys = [h.lo, sy[1], P.yj, top, E].map((y) => clamp(y, h.lo, E)).sort((p, q) => p - q);
      side(zb, c0, h.lo, top, 0.85);
      for (let i = 0; i < 4; i++) { const y = (ys[i] + ys[i + 1]) / 2, f = y > sy[1] ? zu : zf; if (y > top) side(zb, f, ys[i], ys[i + 1], 0.95); else side(clamp(y > P.yj ? P.z1 : P.zg, zb, f), f, ys[i], ys[i + 1], 0.85); }
    }
  }
  // ---- the roof, its gables and what stands on it
  roofFaces(B, h, true); B.ink(h.cWall, L.wallSurf, 0.05); gables(B, h, true);
  const y1 = E + h.rise, zc = h.zc, dz = h.dz;
  if (h.roof === 'side' || h.roof === 'mansard') { B.ink(pale ? h.cRoof : LEAD, 0, 0.04); const t = 0.13, gl = h.pl ? 0 : 0.22, gr = h.pr ? 0 : 0.22; B.quad(-a - gl, y1 - 0.06, zc + t, a + gr, y1 - 0.06, zc + t, a + gr, y1 + 0.07, zc, -a - gl, y1 + 0.07, zc, 0.8, 0.9); B.quad(a + gr, y1 - 0.06, zc - t, -a - gl, y1 - 0.06, zc - t, -a - gl, y1 + 0.07, zc, a + gr, y1 + 0.07, zc, 0.8, 0.9);
    /* the verges at an open end: a board under the slates' edge */
    if (h.roof === 'side') for (const s of [-1, 1]) if (!(s < 0 ? h.pl : h.pr)) { const x = s * (a + 0.22), dy = h.ov * h.rise / dz; B.ink(h.cWood, SURF.wood, 0.05); for (const f of [1, -1]) { const ze = zc + f * (dz + h.ov), A = [x, E - dy - 0.2, ze], Bq = [x, y1 - 0.2, zc], C = [x, y1, zc], D = [x, E - dy, ze]; ((s > 0) === (f > 0) ? B.quad(A[0], A[1], A[2], Bq[0], Bq[1], Bq[2], C[0], C[1], C[2], D[0], D[1], D[2], 0.75, 0.75) : B.quad(Bq[0], Bq[1], Bq[2], A[0], A[1], A[2], D[0], D[1], D[2], C[0], C[1], C[2], 0.75, 0.75)); } }
  } else if (h.roof === 'front') {
    const zF = zc + dz;
    if (h.crow) {
      /* a stepped gable: the front wall carried up past the slates in steps to a block at the ridge */
      B.ink(h.cWall, L.wallSurf, 0.05); const ns = 5, t0 = zF - 0.36, t1 = zF + 0.02;
      for (let i = 0; i < ns; i++) { const xo = a * (1 - i / ns), xi = a * (1 - (i + 1) / ns), yb = E + h.rise * (i / ns) - 0.05, yt = E + h.rise * ((i + 1) / ns) + 0.42; B.box(-xo, -xi, yb, yt, t0, t1, F_ | K_ | L_ | T_, 0.95); B.box(xi, xo, yb, yt, t0, t1, F_ | K_ | R_ | T_, 0.95); }
      B.box(-0.34, 0.34, y1 - 0.2, y1 + 0.95, t0, t1, F_ | K_ | L_ | R_ | T_, 0.95); B.ink(LEAD, 0, 0.03).box(-0.44, 0.44, y1 + 0.95, y1 + 1.05, t0 - 0.06, t1 + 0.06, SIDES | T_ | U_, 0.9);
    } else {
      B.ink(h.cWood, SURF.wood, 0.05); const ze = zF + h.ov * 0.8, th = 0.2; for (const s of [-1, 1]) { const o = (s < 0 ? h.pl : h.pr) ? 0.03 : h.ov, xe = s * (a + o), ye = E - o * h.rise / a; (s > 0 ? B.quad(0, y1 - th, ze, xe, ye - th, ze, xe, ye, ze, 0, y1, ze, 0.8, 0.8) : B.quad(xe, ye - th, ze, 0, y1 - th, ze, 0, y1, ze, xe, ye, ze, 0.8, 0.8)); }
      B.ink(LEAD, 0, 0.03).box(-0.07, 0.07, y1 - 0.1, y1 + 0.75, ze - 0.14, ze, SIDES | T_, 0.9);   /* a finial */
    }
    B.ink(LEAD, 0, 0.04); const t = 0.13, zk = zc - dz - 0.15, zr = h.crow ? zF - 0.36 : zF + h.ov * 0.8; B.quad(-t, y1 - 0.06, zk, -t, y1 - 0.06, zr, 0, y1 + 0.07, zr, 0, y1 + 0.07, zk, 0.8, 0.9); B.quad(t, y1 - 0.06, zr, t, y1 - 0.06, zk, 0, y1 + 0.07, zk, 0, y1 + 0.07, zr, 0.8, 0.9);
    if (h.attic) { const wy = E + 0.45, wh = Math.min(1.25, h.rise * 0.33), ww = 0.42, z = zF, zi = z + 0.03, lit = (r(), !!(h.topLit & 1));
      if (h.hoist) { B.ink(h.cWood, SURF.wood, 0.05).F(-0.55, 0.55, wy - 0.15, wy + wh + 0.2, zi, 0.85, 1); B.ink(IRON, 0, 0.02).F(-0.55, 0.55, wy + 0.2, wy + 0.26, zi + 0.02).F(-0.55, 0.55, wy + wh - 0.2, wy + wh - 0.14, zi + 0.02); B.ink(h.cWood, SURF.wood, 0.04).box(-0.09, 0.09, wy + wh + 0.5, wy + wh + 0.72, z, z + 1.25, F_ | L_ | R_ | T_ | U_, 0.85); B.ink(IRON, 0, 0.02).box(-0.02, 0.02, wy + wh - 0.25, wy + wh + 0.5, z + 1.05, z + 1.09, SIDES, 1).box(-0.1, 0.1, wy + wh - 0.4, wy + wh - 0.25, z + 0.97, z + 1.17, SIDES | U_, 1); }
      else { trim(); B.F(-ww - 0.12, ww + 0.12, wy - 0.12, wy + wh + 0.16, zi, 0.92, 1); glass(lit); B.F(-ww, ww, wy, wy + wh, zi + 0.02); B.ink(pale ? L.trim : h.cPaint, SURF.wood, 0.02).F(-0.03, 0.03, wy, wy + wh, zi + 0.04); } }
  }
  for (const x of h.dorm) dormer(B, h, x);
  for (const s of h.stacks) {
    B.ink(pale ? L.base : h.cWall, SURF.stone, 0.05).box(s.x - s.hx, s.x + s.hx, s.y0, s.y1, s.z - s.hz, s.z + s.hz, SIDES, 0.82);
    B.ink(L.trim, SURF.stone, 0.04).box(s.x - s.hx - 0.07, s.x + s.hx + 0.07, s.y1, s.y1 + 0.14, s.z - s.hz - 0.07, s.z + s.hz + 0.07, ALL, 0.9);
    B.ink(POT, 0, 0.1); for (const q of [-0.24, 0.24]) B.box(s.x - 0.12, s.x + 0.12, s.y1 + 0.14, s.y1 + 0.55, s.z + q - 0.12, s.z + q + 0.12, SIDES | T_, 0.8);
  }
}

/* a door in its opening: set back, with a step or a flight down to the street if the floor stands over it */
function doorway(B, h, cx, z, y1) {
  const { L, pale } = h, dw = h.dw, dh = h.dh, x0 = cx - dw / 2, x1 = cx + dw / 2, zi = z - 0.24;
  B.ink(h.cGround, L.groundSurf, 0.05).F(x0, x1, dh, y1, z);
  B.ink(h.cGround, 0, 0.02); B.R(zi, z, 0, dh, x0, 0.5, 0.6); B.L(zi, z, 0, dh, x1, 0.5, 0.6); B.U(x0, x1, zi, z, dh, 0.42);
  const leaf = pale ? dh - 0.5 : dh;
  B.ink(h.cPaint, SURF.wood, 0.05).F(x0, x1, 0, leaf, zi, 0.8, 1);
  if (pale) { B.ink(GLASS, SURF.window, 0).F(x0, x1, leaf + 0.06, dh, zi); B.ink(L.trim, SURF.wood, 0.02).F(x0, x1, leaf, leaf + 0.06, zi + 0.02).F(cx - 0.025, cx + 0.025, 0, dh, zi + 0.02); B.ink(h.cPaint, SURF.wood, 0.02); for (const s of [-1, 1]) B.F(cx + s * dw * 0.27 - dw * 0.16, cx + s * dw * 0.27 + dw * 0.16, 0.35, leaf - 0.3, zi + 0.015, 0.7, 0.8);
    B.ink(L.trim, SURF.plaster, 0.04); B.box(x0 - 0.3, x0, 0.22, dh + 0.1, z, z + 0.12, F_ | L_ | R_, 0.9); B.box(x1, x1 + 0.3, 0.22, dh + 0.1, z, z + 0.12, F_ | L_ | R_, 0.9); B.box(x0 - 0.4, x1 + 0.4, dh + 0.1, dh + 0.38, z, z + 0.24, F_ | U_ | T_ | L_ | R_, 0.9);
    if (h.hood === 'pediment') { B.tri(x0 - 0.4, dh + 0.38, z + 0.2, x1 + 0.4, dh + 0.38, z + 0.2, cx, dh + 0.85, z + 0.2, 0.92, 1); B.quad(x0 - 0.4, dh + 0.38, z + 0.24, cx, dh + 0.87, z + 0.24, cx, dh + 0.87, z, x0 - 0.4, dh + 0.38, z); B.quad(cx, dh + 0.87, z + 0.24, x1 + 0.4, dh + 0.38, z + 0.24, x1 + 0.4, dh + 0.38, z, cx, dh + 0.87, z); }
    else B.box(x0 - 0.5, x1 + 0.5, dh + 0.38, dh + 0.5, z, z + 0.34, F_ | U_ | T_ | L_ | R_, 0.9);
  } else { B.ink(IRON, 0, 0.02); for (const sy of [0.45, dh - 0.5]) B.F(x0, x1 - 0.15, sy - 0.04, sy + 0.04, zi + 0.02); B.F(x1 - 0.22, x1 - 0.12, dh * 0.47, dh * 0.47 + 0.1, zi + 0.04);
    B.ink(L.trim, SURF.stone, 0.04).box(x0 - 0.2, x1 + 0.2, dh, dh + 0.3, z, z + 0.05, F_ | U_ | L_ | R_ | T_, 0.9); }
  const { n: ns, rise, hx: sw } = h.stoop;
  B.ink(L.base, SURF.stone, 0.06); for (let i = 0; i < ns; i++) B.box(cx - sw, cx + sw, -rise * (i + 1) - (i === ns - 1 ? 0.4 : 0), -rise * i + (i ? 0 : 0.02), zi, z + 0.1 + STEP * (i + 1), F_ | L_ | R_ | T_, 0.85);
}
const STEP = 0.32;
/* a thin iron bar from the wall at (z0, y0) out to (z1, y1): its two sides and the face it shows below or above */
function strut(B, x, t, z0, y0, z1, y1, th = 0.05) {
  B.quad(x + t, y1, z1, x + t, y0, z0, x + t, y0 + th, z0, x + t, y1 + th, z1, 0.9, 0.9); B.quad(x - t, y0, z0, x - t, y1, z1, x - t, y1 + th, z1, x - t, y0 + th, z0, 0.9, 0.9);
  if (y1 > y0) B.quad(x - t, y0, z0, x + t, y0, z0, x + t, y1, z1, x - t, y1, z1, 0.7, 0.8); else B.quad(x + t, y0 + th, z0, x - t, y0 + th, z0, x - t, y1 + th, z1, x + t, y1 + th, z1, 1, 1);
}
/* an iron arm from the wall with a lantern hung under its end: the lantern's panes glow at night */
function lampIron(B, h, x, y, z) {
  const out = h.pale ? 0.95 : 0.8, t = 0.025, ly = y - 0.5;
  B.ink(IRON, 0, 0.02).box(x - t, x + t, y - t, y + t, z, z + out, L_ | R_ | T_ | U_ | F_, 1);
  strut(B, x, t, z, y - 0.48, z + out * 0.75, y - 0.03);
  const lz = z + out - 0.08, s = h.pale ? 0.15 : 0.12, lh = h.pale ? 0.4 : 0.32;
  B.box(x - 0.012, x + 0.012, ly + lh, y, lz - 0.012, lz + 0.012, SIDES, 1);
  B.ink(LANTERN, SURF.window, 0).box(x - s, x + s, ly, ly + lh, lz - s, lz + s, SIDES, 1);
  B.ink(IRON, 0, 0.02).U(x - s, x + s, lz - s, lz + s, ly, 0.6); const c = s + 0.04, ty = ly + lh + 0.16;
  B.tri(x - c, ly + lh, lz + c, x + c, ly + lh, lz + c, x, ty, lz); B.tri(x + c, ly + lh, lz + c, x + c, ly + lh, lz - c, x, ty, lz); B.tri(x + c, ly + lh, lz - c, x - c, ly + lh, lz - c, x, ty, lz); B.tri(x - c, ly + lh, lz - c, x - c, ly + lh, lz + c, x, ty, lz);
}
/* a painted board hung end-on to the wall from an iron bracket, to be read by someone walking the street */
function hangingSign(B, h, x, y, z) {
  const t = 0.025, out = 1.15;
  B.ink(IRON, 0, 0.02).box(x - t, x + t, y - t, y + t, z, z + out, L_ | R_ | T_ | U_ | F_, 1);
  strut(B, x, t, z, y + 0.55, z + out * 0.8, y + 0.03);
  B.ink(h.cAwn, SURF.wood, 0.05).box(x - 0.03, x + 0.03, y - 0.78, y - 0.1, z + 0.28, z + out - 0.05, ALL, 0.9);
  B.ink(h.L.trim, 0, 0.03); B.R(z + 0.42, z + out - 0.19, y - 0.6, y - 0.28, x + 0.035, 0.9, 1); B.L(z + 0.42, z + out - 0.19, y - 0.6, y - 0.28, x - 0.035, 0.9, 1);
}
/* the Crown's colours hung end-on from an iron pole: crimson, a gold band at its foot. The cloth's foot sways */
const CRIMSON = 0x7a1a1c, GOLD = 0xb8923a;
function banner(B, h, x, y, z) {
  const t = 0.03, out = 1.3, z0 = z + 0.35, z1 = z + 1.2, y1 = y - 0.08, y0 = y - 2.3, yg = y0 + 0.32;
  B.ink(IRON, 0, 0.02).box(x - t, x + t, y - t, y + t, z, z + out, L_ | R_ | T_ | U_ | F_, 1); strut(B, x, t, z, y - 0.5, z + out * 0.6, y - 0.03);
  B.box(x - 0.05, x + 0.05, y - 0.05, y + 0.05, z + out, z + out + 0.1, ALL, 1);
  const cloth = (ya, yb, sa, sb) => { for (const s of [1, -1]) { const X = x + s * 0.012; B.sway = sb; if (s > 0) quadS(B, X, ya, z0, X, ya, z1, X, yb, z1, X, yb, z0, sa); else quadS(B, X, ya, z1, X, ya, z0, X, yb, z0, X, yb, z1, sa); } B.sway = 0; };
  B.ink(CRIMSON, SURF.cloth, 0.04); cloth(y1, yg, 0, 1); B.ink(GOLD, SURF.cloth, 0.04); cloth(yg, y0, 1, 1);
}
/* a face whose first two corners sway if `sa` and whose last two sway by the buffer's own `sway` */
function quadS(B, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, sa) { const n0 = B.n; B.quad(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, 1, 0.92); if (sa) { B.e[n0 * 2 + 1] = 1; B.e[(n0 + 1) * 2 + 1] = 1; } }
/* a stone slab on two brackets with an iron rail round it, before a tall window */
function balcony(B, h, cx, y, z, hw) {
  const out = 0.75;
  B.ink(h.L.trim, SURF.plaster, 0.04).box(cx - hw, cx + hw, y - 0.14, y, z, z + out, F_ | L_ | R_ | T_ | U_, 0.9);
  const nbk = Math.max(2, Math.round(hw / 1.1) + 1); for (let q = 0; q < nbk; q++) { const bx = cx - hw + 0.25 + (2 * hw - 0.5) * q / (nbk - 1); B.tri(bx + 0.08, y - 0.14, z, bx + 0.08, y - 0.14, z + out * 0.8, bx + 0.08, y - 0.6, z, 0.8, 0.7); B.tri(bx - 0.08, y - 0.14, z + out * 0.8, bx - 0.08, y - 0.14, z, bx - 0.08, y - 0.6, z, 0.8, 0.7); B.quad(bx - 0.08, y - 0.6, z, bx + 0.08, y - 0.6, z, bx + 0.08, y - 0.14, z + out * 0.8, bx - 0.08, y - 0.14, z + out * 0.8, 0.6, 0.75); }
  B.ink(IRON, 0, 0.02); const zr = z + out - 0.04, top = y + 0.95;
  B.box(cx - hw, cx + hw, top - 0.04, top, zr - 0.02, zr + 0.02, F_ | K_ | T_ | U_, 1); B.F(cx - hw, cx + hw, y + 0.08, y + 0.12, zr);
  const nbar = Math.max(4, Math.round(hw * 2 / 0.28)); for (let i = 0; i <= nbar; i++) { const bx = cx - hw + 0.02 + (2 * hw - 0.04) * i / nbar; B.F(bx - 0.014, bx + 0.014, y, top - 0.04, zr); }
  for (const s of [-1, 1]) { const sx = cx + s * (hw - 0.015); B.box(sx - 0.015, sx + 0.015, top - 0.04, top, z, zr, L_ | R_ | T_, 1); (s > 0 ? B.R(z, zr, y + 0.08, y + 0.12, sx + 0.015) : B.L(z, zr, y + 0.08, y + 0.12, sx - 0.015)); for (let i = 1; i < 3; i++) { const bz = z + (zr - z) * i / 3; (s > 0 ? B.R(bz - 0.014, bz + 0.014, y, top - 0.04, sx) : B.L(bz - 0.014, bz + 0.014, y, top - 0.04, sx)); } }
}
/* a window standing out of the front slope under a little roof of its own */
export const DORMER = { hw: 0.62, tall: 1.25, rise: 0.5 };
function dormerAt(h, x) {
  const zF = h.zc + h.dz, t0 = h.roof === 'mansard' ? 0.1 : 0.55, z1 = zF - t0, yb = h.E + prof(h, t0), yt = yb + DORMER.tall, yr = yt + DORMER.rise;
  const back = (y) => { let lo = t0, hi = h.dz; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (h.E + prof(h, m) < y) lo = m; else hi = m; } return zF - hi; };
  return { x, z1, yb, yt, yr, ze: back(Math.min(yt, h.E + h.rise - 0.02)), zr: back(Math.min(yr, h.E + h.rise - 0.01)) };
}
function dormer(B, h, x) {
  const D = dormerAt(h, x), hw = DORMER.hw, { z1, yb, yt, yr, ze, zr } = D, lit = (B.rnd(), !!(h.topLit & (1 << h.dorm.indexOf(x))));
  B.ink(h.pale ? h.L.trim : h.cWall, h.pale ? SURF.plaster : h.L.wallSurf, 0.04);
  B.F(x - hw, x + hw, yb - 0.1, yt, z1, 0.92, 1); B.tri(x - hw, yt, z1, x + hw, yt, z1, x, yr, z1);
  B.tri(x + hw, yb - 0.1, z1, x + hw, yt, ze, x + hw, yt, z1, 0.9, 0.9); B.tri(x - hw, yb - 0.1, z1, x - hw, yt, z1, x - hw, yt, ze, 0.9, 0.9);
  (lit ? B.ink(GLASS, SURF.window, 0) : B.ink(DARK, 0, 0.25)).F(x - hw + 0.16, x + hw - 0.16, yb + 0.22, yt - 0.12, z1 + 0.02);
  B.ink(h.pale ? h.L.trim : h.cPaint, SURF.wood, 0.02).F(x - 0.025, x + 0.025, yb + 0.22, yt - 0.12, z1 + 0.04);
  B.ink(h.cRoof, h.L.roofSurf, 0.1); const o = 0.14, zf = z1 + 0.16;
  B.quad(x - hw - o, yt - 0.1, zf, x, yr + 0.02, zf, x, yr + 0.02, zr, x - hw - o, yt - 0.1, ze, 0.9, 1); B.quad(x, yr + 0.02, zf, x + hw + o, yt - 0.1, zf, x + hw + o, yt - 0.1, ze, x, yr + 0.02, zr, 0.9, 1);
  B.ink(h.cWood, SURF.wood); const P = [[x - hw - o, yt - 0.1], [x, yr + 0.02], [x + hw + o, yt - 0.1]]; verge(B, z1, zf, P, 'z');   /* and under its little roof: before its gable, and past its cheeks */
  for (const s of [-1, 1]) { const u = x + s * hw, v = x + s * (hw + o), yu = yt - 0.1 + (yr - yt + 0.12) * o / (hw + o); if (s < 0) B.quad(v, yt - 0.1, ze, u, yu, ze, u, yu, z1, v, yt - 0.1, z1, 0.55, 0.55); else B.quad(u, yu, ze, v, yt - 0.1, ze, v, yt - 0.1, z1, u, yu, z1, 0.55, 0.55); }
}

/* ---------------- the far house ----------------
   Its walls from the ground to the eaves (windows by the far material), the roof as on the near one, the gables, a
   stack. A wall the neighbour covers is not made */
export function far(B, h) {
  const { w, E, n, nb, zu, zb } = h, a = w / 2;
  B.at(h); const wc = [(h.cWall[0] * (n - 1) + h.cGround[0]) / n * 0.86, (h.cWall[1] * (n - 1) + h.cGround[1]) / n * 0.86, (h.cWall[2] * (n - 1) + h.cGround[2]) / n * 0.86];
  const wall = (lit, exist, u1) => { B.ink(wc, 0, 0.03); B.m0 = lit; B.m1 = exist; B.u0 = 0; B.u1 = u1; B.v0 = h.lo / E * n; B.v1 = n; };
  wall(h.litF, h.existF, nb); B.F(-a, a, h.lo, E, zu, 0.84, 1);
  wall(h.litB, h.existB, nb); B.K(-a, a, h.lo, E, zb, 0.84, 1);
  wall(0, 0, 0);
  for (const s of [-1, 1]) { const P = s < 0 ? h.pl : h.pr, y0 = P ? Math.max(h.lo, Math.min(E, P.top - 0.3)) : h.lo; if (E - y0 > 0.3) (s > 0 ? B.R(zb, zu, y0, E, a, 0.86, 1) : B.L(zb, zu, y0, E, -a, 0.86, 1));
    if (P && zu - P.z1 > 0.04 && y0 > h.lo) (s > 0 ? B.R(P.z1, zu, h.lo, y0, a, 0.8, 0.86) : B.L(P.z1, zu, h.lo, y0, -a, 0.8, 0.86)); }
  gables(B, h, false);
  const k = 0.8; B.ink([h.cRoof[0] * k, h.cRoof[1] * k, h.cRoof[2] * k], 0, 0.06); const keep = h.cRoof; h.cRoof = [keep[0] * k, keep[1] * k, keep[2] * k]; roofFaces(B, h, false); h.cRoof = keep;
  /* the windows in its roof (Session 3555): from the lake a street is roofs and little else, and with no window in them
     the city was dark by night but for its south fronts */
  const top = (i) => { B.m0 = h.topLit & (1 << i) ? 1 : 0; B.m1 = 1; B.u0 = B.v0 = 0.12; B.u1 = B.v1 = 0.9; }, none = () => { B.m0 = B.m1 = B.u0 = B.u1 = B.v0 = B.v1 = 0; };
  h.dorm.forEach((x, i) => { const D = dormerAt(h, x), q = DORMER.hw, o = 0.14; B.ink(h.pale ? h.L.trim : wc, 0, 0.03); top(i); B.F(x - q, x + q, D.yb - 0.1, D.yt, D.z1); none();
    B.ink([keep[0] * k, keep[1] * k, keep[2] * k], 0, 0.06); B.quad(x - q - o, D.yt - 0.1, D.z1 + 0.16, x, D.yr + 0.02, D.z1 + 0.16, x, D.yr + 0.02, D.zr, x - q - o, D.yt - 0.1, D.ze, 0.9, 1); B.quad(x, D.yr + 0.02, D.z1 + 0.16, x + q + o, D.yt - 0.1, D.z1 + 0.16, x + q + o, D.yt - 0.1, D.ze, x, D.yr + 0.02, D.zr, 0.9, 1); });
  if (h.attic && !h.hoist) { const wy = E + 0.45, wh = Math.min(1.25, h.rise * 0.33); B.ink(wc, 0, 0.03); top(0); B.F(-0.72, 0.72, wy - 0.3, wy + wh + 0.3, h.zc + h.dz + 0.04); none(); }
  B.ink(wc, 0, 0.03); for (const s of h.stacks) B.box(s.x - s.hx, s.x + s.hx, s.y0 + 0.4, s.y1 + 0.3, s.z - s.hz, s.z + s.hz, SIDES | T_, 0.8);
}

/* ---------------- what is solid ----------------
   `boxes`: what stops a body, each [lx, lz, hx, hz, y0, y1] in the house's own frame and the world's heights.
   `tops`: what holds one up, each { lx, lz, hx, hz, y(x, z) } likewise: the roof, the stacks' caps, the dormers'
   roofs, and the flight at the door. The walls' box stops at the eaves; under the slopes are three more, each inside
   the slates, so that one who comes at a roof from the air is stopped by it and one who lands on it stands */
export function solids(h) {
  const { w, d, E, F, zc, dz, roof } = h, a = w / 2, boxes = [], tops = [];
  boxes.push([0, 0, a, d / 2, F + h.lo - 1.5, F + (h.j ? h.sy[1] : E)]); if (h.j) boxes.push([0, zc, a, dz, F + h.sy[1] - 0.24, F + E]);
  /* under the slopes: boxes one inside the next, each from the eaves up to just under the slates at its own edge */
  { const N = clamp(Math.ceil(h.hs / 0.6), 4, 9); for (let i = 1; i <= N; i++) { const t = h.hs * 0.97 * i / N; boxes.push([0, zc, roof === 'front' || roof === 'hip' ? a - t : a, roof === 'front' ? dz : dz - t, F + E - 0.2, F + E + prof(h, t) - 0.08]); } }
  /* the roof to stand on: to the eaves, and past an open end's wall by the verge, never over a neighbour */
  { const el = h.pl ? 0 : 0.2, er = h.pr ? 0 : 0.2; tops.push({ lx: (er - el) / 2, lz: zc, hx: a + (el + er) / 2, hz: dz + (roof === 'front' ? 0.12 : 0.25), y: (x, z) => F + roofY(h, x, z) }); }
  if (h.awning) tops.push({ lx: (h.sx0 + h.sx1) / 2, lz: h.zf + 0.08 + (h.awn.out - 0.08) / 2, hx: (h.sx1 - h.sx0) / 2, hz: (h.awn.out - 0.08) / 2, y: (x, z) => F + h.awn.y0 - (h.awn.y0 - h.awn.y1) * clamp((z - h.zf - 0.08) / (h.awn.out - 0.08), 0, 1) });
  if (h.balcony >= 0) { const hw = h.long ? a - 0.35 : Math.min(h.bw * 0.48, 1.15); tops.push({ lx: h.long ? 0 : -a + (h.balcony + 0.5) * h.bw, lz: h.zu + 0.375, hx: hw, hz: 0.375, y: () => F + h.sy[1] }); }
  for (const s of h.stacks) { boxes.push([s.x, s.z, s.hx, s.hz, F + s.y0, F + s.y1 + 0.1]); tops.push({ lx: s.x, lz: s.z, hx: s.hx + 0.07, hz: s.hz + 0.07, y: () => F + s.y1 + 0.14 }); }
  for (const x of h.dorm) { const D = dormerAt(h, x), zm = (D.z1 + 0.16 + D.ze) / 2, hz = (D.z1 + 0.16 - D.ze) / 2; boxes.push([x, zm, DORMER.hw, hz, F + D.yb - 0.4, F + D.yt - 0.12]); tops.push({ lx: x, lz: zm, hx: DORMER.hw + 0.14, hz, y: (lx, lz) => Math.max(F + roofY(h, lx, lz), F + D.yt - 0.1 + (D.yr - D.yt + 0.12) * (1 - Math.abs(lx - x) / (DORMER.hw + 0.14))) }); }
  if (h.crow) { const zF = zc + dz; boxes.push([0, zF - 0.17, a, 0.19, F + E - 0.2, F + E + h.rise * 0.2 + 0.4]); tops.push({ lx: 0, lz: zF - 0.17, hx: a, hz: 0.19, y: (x) => { const i = Math.min(4, Math.floor((1 - Math.abs(x) / a) * 5)); return F + (Math.abs(x) < 0.34 ? E + h.rise + 0.95 : E + h.rise * ((i + 1) / 5) + 0.42); } }); }
  if (h.stoop) { const s = h.stoop; tops.push({ lx: s.x, lz: (s.z0 + s.z1) / 2, hx: s.hx, hz: (s.z1 - s.z0) / 2, y: (x, z) => F - s.rise * clamp(Math.ceil((z - s.z0 - 0.1) / STEP) - 1, 0, s.n - 1) + 0.02, low: true }); }
  return { boxes, tops };
}
