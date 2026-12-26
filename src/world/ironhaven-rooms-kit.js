/* global THREE */
/* Ironhaven, what its rooms are furnished with (Session 3569). For any room of `ironhaven-rooms.js`; a session that builds one
   may add a thing at the foot of `Kit` and changes none that is there.

     const K = new Kit(zone, 3569);                     // the seed is for its small unevennesses, never an outcome
     K.M is a Mesher (world/kit.js); K.at(x, y, z, yaw) sets the frame everything after is drawn, made solid and lit in
     K.table(2, 0.45); K.bench(2); K.barrel(); …        // each drawn, solid as drawn, and stood on where it is flat
     const out = K.done(g, 'iron-inn');                 // the meshes into `g`; answers { fires, glows, … } for `build`

   THE LIGHT OF A ROOM is laid into its stone and wood corner by corner as they are drawn: `K.lights` is a list of
   { x, y, z, r }, set BEFORE anything is drawn, and `K.base` is what the room has with none of them. So a big face has to be
   cut small to show it: `K.sheet` and `K.boards` do that. The three lamps the game itself lights are the nearest of
   `K.fires` (flames, heard and seen) and `K.glows` (a light with no flame of its own) */
import { Mesher, SURF } from './kit.js';
import { U, HEAD } from '../render/shared.js';
import { coalbed } from './ironhaven-hammers-fire.js';
import { faces } from './ironhaven-lowtown-draw.js';
import { DAY } from './ironhaven-rooms.js';

export const W = { oak: 0x4a3322, oak2: 0x3b281a, oak3: 0x5c4129, board: 0x6a4d31, board2: 0x5e432b, board3: 0x755738, dark: 0x1c140d, lime: 0x9c9078, lime2: 0x8a7f69, stone: 0x6b665d, stone2: 0x5a554d, dress: 0xa09a8e, brick: 0x5e3a2d, iron: 0x1d1e21, iron2: 0x33363b,
  brass: 0x9a7634, copper: 0x8a4a28, pewter: 0x74777a, gold: 0xb08c38, crimson: 0x5c1a17, blue: 0x243a5c, green: 0x2f4a36, cream: 0xcfc4a4, flame: 0xffc070, wax: 0xd8caa0, clay: 0x8a4f32, bottle: 0x27402c, bread: 0xa8763c, cheese: 0xc49a3e, leaf: 0x3c5226, straw: 0xb7a05a, leather: 0x4a2c1b, steel: 0x8d9298, coal: 0x161414 };

/* a pane as it is seen from inside: the sky’s own light by the hour (`DAY`), a little uneven, as old glass is */
let pane = null;
const paneMaterial = () => pane || (pane = new THREE.ShaderMaterial({ uniforms: { uSky: { value: DAY.col }, uTime: U.uTime }, side: THREE.DoubleSide,
  vertexShader: 'attribute vec3 color; varying vec3 vC; varying vec3 vP; void main() { vC = color; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 uSky; varying vec3 vC; varying vec3 vP; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
    void main() { vec2 q = vec2(vP.x + vP.z, vP.y); vec2 c = floor(q / 0.2 + vec2(0.0, 0.0)); float n = 0.78 + 0.34 * h(c); gl_FragColor = vec4(uSky * vC * n, 1.0); }` }));

/* flames that stand on a hearth: three sheets to a fire, one behind the other, each a row of tongues that rise and part. Added to
   the picture, and small numbers, for they go into bloom. The game's own sparks and smoke (fx/fx.js) rise through them */
function flames(list) {
  const P = [], A = [], UV = [], I = []; list.forEach(([x, y, z, w, h, yaw], n) => { for (let k = 0; k < 3; k++) { const o = (k - 1) * 0.14, s = 1 - 0.16 * k, c = Math.cos(yaw), t = Math.sin(yaw), b = P.length / 3; for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const X = u * w * 0.5 * s; P.push(x + X * c + o * t, y + v * h * s, z - X * t + o * c); A.push(n * 1.7 + k * 3.1, w); UV.push(u, v); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 2)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec2 aA; varying vec2 vU; varying vec2 vA; void main() { vU = uv; vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `${HEAD}
      uniform sampler2D noiseTex; varying vec2 vU; varying vec2 vA;
      void main() { float x = vU.x, y = vU.y; vec2 q = vec2(x * vA.y * 0.22 + vA.x, y * 0.3 - uTime * 0.42 + vA.x);
        float n = texture2D(noiseTex, q * 0.55).r, n2 = texture2D(noiseTex, q * vec2(1.9, 1.3) + 0.3).g; float wob = (n2 - 0.5) * 0.5 * y;
        float tall = (1.0 - pow(abs(x + wob), 1.7)) * (0.35 + 1.0 * texture2D(noiseTex, vec2(x * vA.y * 0.35 + vA.x * 1.3, uTime * 0.16 + vA.x)).r);
        float f = smoothstep(0.0, 0.42, tall - y - 0.2 * n2) * smoothstep(0.0, 0.07, y + 0.02) * (0.45 + 0.9 * n); f *= smoothstep(1.0, 0.75, abs(x)); if (f < 0.01) discard;
        vec3 c = mix(vec3(0.75, 0.12, 0.012), vec3(1.3, 0.55, 0.11), smoothstep(0.15, 0.75, f)); gl_FragColor = vec4(c * f * 0.75, 1.0); }` }));
  m.name = 'rooms:flames'; m.renderOrder = 4; m.castShadow = m.receiveShadow = false; m.matrixAutoUpdate = false; return m;
}

export class Kit {
  constructor(zone, seed = 1) {
    this.zone = zone; this.M = new Mesher(seed); this.S = null; this.P = new Mesher(seed + 1); this.lights = []; this.base = 0.42; this.fires = []; this.glows = []; this.coal = []; this.licks = []; this.o = [0, 0, 0, 0];
    const F = faces(this.M); this.Q = F.Q; this.T = F.T; this.at(0, 0, 0);
  }
  at(x, y, z, yaw = 0) { this.o = [x, y, z, yaw]; this.M.at(x, y, z, yaw); this.P.at(x, y, z, yaw); this.c = Math.cos(yaw); this.s = Math.sin(yaw); return this; }
  /* a place in the frame, in the room’s metres */
  w(x, z) { return [this.o[0] + x * this.c + z * this.s, this.o[2] - x * this.s + z * this.c]; }
  ink(hex, surf = SURF.wood, jit = 0.08) { this.M.ink(hex, surf, jit); return this; }
  /* the lights take hold: call once, when `lights` is filled */
  lit(list, base = this.base) { this.lights = list; const [a, ...also] = list; this.M.lit = { ...a, base, also: also.map((q) => ({ base, ...q })) }; return this; }
  /* a box by its two corners */
  b(x0, x1, y0, y1, z0, z1, foot = 0.86, skip = 0) { this.M.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) / 2, (y1 - y0) / 2, Math.abs(z1 - z0) / 2, 0, foot, skip); return this; }
  solid(x0, x1, y0, y1, z0, z1) { const q = this.w((x0 + x1) / 2, (z0 + z1) / 2); this.zone.box(q[0], q[1], Math.abs(x1 - x0) / 2, Math.abs(z1 - z0) / 2, this.o[3], this.o[1] + y0, this.o[1] + y1); return this; }
  /* solid from the floor up to `y`, and stood on there */
  top(x0, x1, y, z0, z1, from = 0) { this.solid(x0, x1, from, y - 0.03, z0, z1); const q = this.w((x0 + x1) / 2, (z0 + z1) / 2); this.zone.floor(q[0], q[1], Math.abs(x1 - x0) / 2, Math.abs(z1 - z0) / 2, this.o[3], this.o[1] + y, true); return this; }
  /* a big flat face cut into pieces no longer than `n` metres: a corner, two sides [x, y, z] and the way it looks */
  sheet(a, u, v, want, n = 1.1) {
    const lu = Math.hypot(...u), lv = Math.hypot(...v), nu = Math.max(1, Math.ceil(lu / n)), nv = Math.max(1, Math.ceil(lv / n)), P = (i, j) => [0, 1, 2].map((k) => a[k] + u[k] * i / nu + v[k] * j / nv);
    const jit = this.M.jit; this.M.jit = 0; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) this.Q(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), want); this.M.jit = jit; return this;
  }
  /* a floor of boards laid along x (or z), each its own shade, with a dark line between */
  boards(x0, x1, z0, z1, y, wide = 0.28, along = 'x', inks = [W.board, W.board2, W.board3], up = 1) {
    const { M } = this, X = along === 'x', a0 = X ? z0 : x0, a1 = X ? z1 : x1, l0 = X ? x0 : z0, l1 = X ? x1 : z1, n = Math.max(1, Math.round((a1 - a0) / wide));
    M.ink(W.dark, SURF.plain, 0); this.Q([x0, y - 0.012 * up, z0], [x1, y - 0.012 * up, z0], [x1, y - 0.012 * up, z1], [x0, y - 0.012 * up, z1], [0, up, 0]);
    for (let i = 0; i < n; i++) {
      const a = a0 + (a1 - a0) * i / n + 0.008, b = a0 + (a1 - a0) * (i + 1) / n - 0.008; let p = l0;
      while (p < l1 - 0.01) { const e = Math.min(l1, p + 1.6 + M.rnd() * 2.2), cut = Math.max(1, Math.ceil((e - p) / 1.1)); M.ink(inks[(M.rnd() * inks.length) | 0], SURF.wood, 0); M.col.multiplyScalar(0.86 + 0.24 * M.rnd());
        for (let k = 0; k < cut; k++) { const s = p + (e - p) * k / cut + (k ? 0 : 0.004), t = p + (e - p) * (k + 1) / cut - (k === cut - 1 ? 0.004 : 0); if (X) this.Q([s, y, a], [t, y, a], [t, y, b], [s, y, b], [0, up, 0]); else this.Q([a, y, s], [b, y, s], [b, y, t], [a, y, t], [0, up, 0]); }
        p = e; }
    }
    return this;
  }
  /* A WALL with its windows left open: along x at `z`, from its inner face `th` back (`s`: which way the room lies, +1 or -1
     along z), between x0 and x1, y0 and y1. holes: [x0, x1, y0, y1]. Turn the frame for a wall along z. Drawn through `N`, a
     Mesher, so that a room’s shell can be a mesh of its own */
  wall(x0, x1, y0, y1, z, s, holes = [], th = 0.5, n = 1.1) {
    const xs = [...new Set([x0, x1, ...holes.flatMap((h) => [h[0], h[1]])])].filter((x) => x >= x0 - 1e-6 && x <= x1 + 1e-6).sort((a, b) => a - b), zb = z - s * th;
    for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i], b = xs[i + 1], m = (a + b) / 2, H = holes.filter((h) => h[0] < m && h[1] > m).sort((p, q) => p[2] - q[2]); let y = y0;
      for (const h of [...H, [0, 0, y1, y1]]) { if (h[2] > y + 1e-4) { this.sheet([a, y, z], [b - a, 0, 0], [0, h[2] - y, 0], [0, 0, s], n); this.Q([a, y, zb], [b, y, zb], [b, h[2], zb], [a, h[2], zb], [0, 0, -s]); } y = Math.max(y, h[3]); }
    }
    /* (a hole marked `true` in its fifth place comes down to a floor: its sill is laid under the boards, or the two are one plane and flicker) */
    for (const [a, b, c, d, low] of holes) for (const [p, u, v, w] of [[[a, c, z], [0, 0, -s * th], [0, d - c, 0], [1, 0, 0]], [[b, c, z], [0, 0, -s * th], [0, d - c, 0], [-1, 0, 0]], [[a, d, z], [b - a, 0, 0], [0, 0, -s * th], [0, -1, 0]], [[a, low ? c - 0.08 : c, z], [b - a, 0, 0], [0, 0, -s * th], [0, 1, 0]]]) this.sheet(p, u, v, w, n);
    /* the wall’s own ends, so that it throws a whole shadow */
    for (const [x, d] of [[x0, -1], [x1, 1]]) this.Q([x, y0, z], [x, y0, zb], [x, y1, zb], [x, y1, z], [d, 0, 0]); this.Q([x0, y1, z], [x1, y1, z], [x1, y1, zb], [x0, y1, zb], [0, 1, 0]);
    return this;
  }
  /* what stands in a window seen from inside: the glass at the back of its reveal, leaded, an oak frame and a sill to put things
     on; `badge`, a small stained piece in the middle of its head. The opening is as `wall` has it; the frame is the wall’s */
  window([x0, x1, y0, y1], z, s, { lights = 2, th = 0.5, badge = null, sill = true } = {}) {
    const { M, P } = this, zg = z - s * (th - 0.08), zi = z - s * (th - 0.16), w = (x1 - x0) / lights, yt = y0 + (y1 - y0) * 0.66;
    P.ink(0xffffff, 0, 0); P.quad([x0, y0, zg], [x1, y0, zg], [x1, y1, zg], [x0, y1, zg]);
    if (badge) for (let i = 0; i < lights; i++) { const c = x0 + w * (i + 0.5), h = Math.min(w * 0.34, (y1 - yt) * 0.4), y = (yt + y1) / 2, g = zg + s * 0.01; P.ink(badge[i % badge.length], 0, 0); P.quad([c, y - h, g], [c + h, y, g], [c, y + h, g], [c - h, y, g]); }
    this.ink(W.oak2, SURF.wood, 0.05); const d = 0.05;
    for (let i = 0; i <= lights; i++) { const x = x0 + w * i, e = i && i < lights ? 0.035 : 0.05; this.b(x - e, x + e, y0, y1, zi - d, zi + d, 1, 3); }
    for (const y of [y0 + 0.04, yt, y1 - 0.04]) this.b(x0, x1, y - 0.04, y + 0.04, zi - d, zi + d, 1);
    M.ink(W.iron, SURF.plain, 0); const zl = zi - s * 0.02;
    for (let i = 0; i < lights; i++) for (const [a, b] of [[y0 + 0.08, yt - 0.04], [yt + 0.04, y1 - 0.08]]) {   /* the leads: a lattice of small lozenges */
      const l = x0 + w * i + 0.035, r = l + w - 0.07, step = 0.21;
      for (const dir of [1, -1]) for (let k = -Math.ceil((b - a) / step); k * step < r - l; k++) { let xa = dir > 0 ? l + k * step : r - k * step, ya = a, xb = xa + dir * (b - a) * 0.72, yb = b; const cx = (x) => ya + (x - xa) / (xb - xa) * (yb - ya), lo = Math.max(l, Math.min(xa, xb)), hi = Math.min(r, Math.max(xa, xb)); if (hi - lo < 0.02) continue;
        const ya2 = cx(lo), yb2 = cx(hi), t = 0.007; this.Q([lo, ya2 - t, zl], [hi, yb2 - t, zl], [hi, yb2 + t, zl], [lo, ya2 + t, zl], [0, 0, s]); }
    }
    if (sill) { this.ink(W.oak3, SURF.wood, 0.05); this.b(x0 - 0.12, x1 + 0.12, y0 - 0.06, y0 + 0.012, z - s * (th - 0.2), z + s * 0.1, 0.9); }
    return this;
  }
  /* a timber from a to b, w by h */
  beam(a, b, w, h) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), f = d.map((q) => q / l); let r = Math.abs(f[1]) > 0.98 ? [1, 0, 0] : [f[2], 0, -f[0]]; const rl = Math.hypot(...r); r = r.map((q) => q / rl); const u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]], n = Math.max(1, Math.ceil(l / 1.6));
    const P = (t, i, j) => [0, 1, 2].map((k) => a[k] + d[k] * t + r[k] * i * w / 2 + u[k] * j * h / 2), neg = (q) => q.map((v) => -v);
    for (let k = 0; k < n; k++) { const s = k / n, e = (k + 1) / n; this.Q(P(s, 1, -1), P(e, 1, -1), P(e, 1, 1), P(s, 1, 1), r); this.Q(P(s, -1, -1), P(e, -1, -1), P(e, -1, 1), P(s, -1, 1), neg(r)); this.Q(P(s, -1, 1), P(e, -1, 1), P(e, 1, 1), P(s, 1, 1), u); this.Q(P(s, -1, -1), P(e, -1, -1), P(e, 1, -1), P(s, 1, -1), neg(u)); }
    this.Q(P(0, -1, -1), P(0, 1, -1), P(0, 1, 1), P(0, -1, 1), neg(f)); this.Q(P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), P(1, -1, 1), f); return this;
  }
  /* a bent timber through points, w by h */
  bend(pts, w, h) { for (let i = 0; i < pts.length - 1; i++) this.beam(pts[i], pts[i + 1], w, h); return this; }

  // ---- light
  /* a candle: its wax, its flame; `k` its height */
  candle(x, y, z, k = 0.16) { const { M } = this; M.ink(W.wax, SURF.plain, 0.03).drum(x, y, z, 0.026, 0.022, k, 6); this.flame(x, y + k, z); return this; }
  flame(x, y, z, s = 1) { this.M.ink(0xffd090, SURF.window, 0).drum(x, y, z, 0.018 * s, 0.022 * s, 0.03 * s, 5, false).drum(x, y + 0.03 * s, z, 0.022 * s, 0, 0.06 * s, 5, false); return this; }
  /* a lantern hung on a chain from `drop` above it: its iron cage, a candle in it and the panes left out, so that the light in
     it is a flame and not a yellow block */
  lantern(x, y, z, drop = 0.6, s = 1) {
    const { M } = this, r = 0.11 * s, h = 0.32 * s; M.ink(W.iron, SURF.plain, 0.02).drum(x, y, z, r * 1.25, r * 1.25, 0.03, 6, true, 0.85, true).drum(x, y + h, z, r * 1.45, r * 0.3, 0.12 * s, 6, true, 0.85, true).box(x, y + h + 0.12 * s + drop / 2, z, 0.01, drop / 2, 0.01);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; M.box(x + Math.cos(a) * r * 1.12, y + h / 2, z + Math.sin(a) * r * 1.12, 0.009, h / 2, 0.009); }
    M.ink(W.wax, SURF.plain, 0).drum(x, y + 0.03, z, 0.035 * s, 0.03 * s, 0.1 * s, 6); this.flame(x, y + 0.13 * s, z, 1.7 * s); return this;
  }
  /* a wheel of iron hung on three chains, a candle at each spoke’s end */
  wheel(x, y, z, r, top, n = 12) {
    const { M } = this; M.ink(W.iron, SURF.plain, 0.02); const seg = 24;
    for (const [q, t] of [[r, 0.05], [r * 0.5, 0.035]]) for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2, b = (i + 1) / seg * Math.PI * 2; this.beam([x + Math.cos(a) * q, y, z + Math.sin(a) * q], [x + Math.cos(b) * q, y, z + Math.sin(b) * q], 0.035, t * 2); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; this.beam([x, y, z], [x + Math.cos(a) * r, y, z + Math.sin(a) * r], 0.03, 0.05); }
    M.drum(x, y - 0.12, z, 0.05, 0.1, 0.24, 8); for (let i = 0; i < 3; i++) { const a = (i / 3 + 0.05) * Math.PI * 2; this.beam([x + Math.cos(a) * r, y + 0.04, z + Math.sin(a) * r], [x, y + r * 1.25, z], 0.014, 0.014); } this.beam([x, y + r * 1.25, z], [x, top, z], 0.02, 0.02);
    for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2, u = x + Math.cos(a) * r, v = z + Math.sin(a) * r; M.ink(W.iron, SURF.plain, 0.02).drum(u, y + 0.05, v, 0.03, 0.06, 0.03, 6); this.candle(u, y + 0.08, v, 0.13 + 0.05 * M.rnd()); } return this;
  }

  // ---- what people sit at. Each is in the frame, its middle at (x, z) of it, its length along x
  table(x, z, hx, hz = 0.45, h = 0.78, { trestle = true } = {}) {
    const { M } = this, n = Math.max(2, Math.round(hz * 2 / 0.24)); for (let i = 0; i < n; i++) { this.ink([W.oak3, W.board2, W.board][i % 3], SURF.wood, 0.12); const a = z - hz + 2 * hz * i / n; for (let k = 0, c = Math.max(1, Math.round(hx)); k < c; k++) this.b(x - hx + 2 * hx * k / c, x - hx + 2 * hx * (k + 1) / c, h - 0.06, h, a + 0.004, a + 2 * hz / n - 0.004, 0.9, 0); }
    this.ink(W.oak, SURF.wood, 0.06); this.b(x - hx + 0.1, x + hx - 0.1, h - 0.15, h - 0.06, z - hz + 0.07, z - hz + 0.12); this.b(x - hx + 0.1, x + hx - 0.1, h - 0.15, h - 0.06, z + hz - 0.12, z + hz - 0.07);
    if (trestle) { const L = hx > 1.8 ? [-hx + 0.45, 0, hx - 0.45] : [-hx + 0.3, hx - 0.3]; for (const e of L) { this.b(x + e - 0.05, x + e + 0.05, 0.09, h - 0.06, z - 0.1, z + 0.1); this.b(x + e - 0.06, x + e + 0.06, 0, 0.09, z - hz + 0.06, z + hz - 0.06); this.b(x + e - 0.06, x + e + 0.06, h - 0.16, h - 0.06, z - hz + 0.1, z + hz - 0.1); } this.b(x + L[0], x + L[L.length - 1], 0.24, 0.32, z - 0.03, z + 0.03); }
    else for (const a of [-1, 1]) for (const c of [-1, 1]) this.b(x + a * (hx - 0.07) - 0.04, x + a * (hx - 0.07) + 0.04, 0, h - 0.06, z + c * (hz - 0.07) - 0.04, z + c * (hz - 0.07) + 0.04);
    return this.top(x - hx, x + hx, h, z - hz, z + hz);
  }
  bench(x, z, hx, hz = 0.16, h = 0.46) { this.ink(W.oak3, SURF.wood, 0.1); for (let k = 0, c = Math.max(1, Math.round(hx)); k < c; k++) this.b(x - hx + 2 * hx * k / c, x - hx + 2 * hx * (k + 1) / c, h - 0.05, h, z - hz, z + hz, 0.9); this.ink(W.oak, SURF.wood, 0.06); for (const e of [-1, 1]) this.b(x + e * (hx - 0.3) - 0.035, x + e * (hx - 0.3) + 0.035, 0, h - 0.05, z - hz + 0.03, z + hz - 0.03); this.b(x - hx + 0.3, x + hx - 0.3, 0.2, 0.26, z - 0.02, z + 0.02); return this.top(x - hx, x + hx, h, z - hz, z + hz); }
  stool(x, z, h = 0.5, r = 0.17) { const { M } = this; M.ink(W.oak3, SURF.wood, 0.1).drum(x, h - 0.05, z, r, r, 0.05, 9); this.ink(W.oak, SURF.wood, 0.05); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + x * 3; this.beam([x + Math.cos(a) * r * 1.1, 0, z + Math.sin(a) * r * 1.1], [x + Math.cos(a) * r * 0.6, h - 0.05, z + Math.sin(a) * r * 0.6], 0.035, 0.035); } return this.top(x - r * 0.85, x + r * 0.85, h, z - r * 0.85, z + r * 0.85); }
  /* a chair, or with `arms` a deep one; its back to -z of its own frame */
  chair(x, z, yaw = 0, { arms = false, ink = W.crimson } = {}) {
    const k = this.o.slice(), q = this.w(x, z); this.at(q[0], k[1], q[1], k[3] + yaw); const h = 0.45, w = arms ? 0.32 : 0.22, d = arms ? 0.3 : 0.21;
    this.ink(W.oak, SURF.wood, 0.06); for (const a of [-1, 1]) { this.b(a * w - 0.03, a * w + 0.03, 0, arms ? 0.68 : h, d - 0.06, d); this.b(a * w - 0.03, a * w + 0.03, 0, arms ? 1.2 : 1.02, -d, -d + 0.06); if (arms) this.b(a * w - 0.045, a * w + 0.045, 0.66, 0.71, -d, d + 0.03); }
    this.ink(arms ? ink : W.oak3, arms ? SURF.cloth : SURF.wood, 0.05).b(-w, w, h - (arms ? 0.12 : 0.04), h, -d, d); if (arms) this.b(-w + 0.03, w - 0.03, h, 1.12, -d + 0.01, -d + 0.09); else for (const y of [0.62, 0.78, 0.94]) this.b(-w, w, y - 0.035, y + 0.035, -d + 0.015, -d + 0.045); this.ink(W.oak3).b(-w - 0.03, w + 0.03, arms ? 1.14 : 0.98, arms ? 1.24 : 1.05, -d, -d + 0.06);
    this.top(-w, w, h, -d, d); this.solid(-w, w, 0, arms ? 1.2 : 1.04, -d, -d + 0.07); return this.at(...k);
  }
  /* a high-backed settle, its back to -z, `hx` half its length: one sits out of the draught in it */
  settle(x, z, yaw, hx = 0.85, h = 1.55) {
    const k = this.o.slice(), q = this.w(x, z); this.at(q[0], k[1], q[1], k[3] + yaw); this.ink(W.oak, SURF.wood, 0.08); const n = Math.round(hx * 2 / 0.28); for (let i = 0; i < n; i++) { this.ink(i % 2 ? W.oak : W.oak2, SURF.wood, 0.1); this.b(-hx + 2 * hx * i / n + 0.004, -hx + 2 * hx * (i + 1) / n - 0.004, 0.06, h, -0.27, -0.22); }
    this.ink(W.oak3, SURF.wood, 0.05); this.b(-hx - 0.04, hx + 0.04, h, h + 0.07, -0.3, -0.19); this.b(-hx, hx, 0.43, 0.48, -0.23, 0.24); this.ink(W.oak2); this.b(-hx, hx, 0.02, 0.43, 0.16, 0.2); for (const e of [-1, 1]) { this.b(e * hx - 0.035, e * hx + 0.035, 0, 0.72, -0.27, 0.24); this.b(e * hx - 0.035, e * hx + 0.035, 0.72, h, -0.27, -0.02); }
    this.top(-hx, hx, 0.48, -0.22, 0.24); this.solid(-hx - 0.03, hx + 0.03, 0, h, -0.29, -0.2); for (const e of [-1, 1]) this.solid(e * hx - 0.035, e * hx + 0.035, 0, 0.72, -0.27, 0.24); return this.at(...k);
  }

  // ---- what things are kept in
  barrel(x, z, r = 0.32, h = 0.9, y = 0) { const { M } = this; M.ink(W.oak3, SURF.wood, 0.14).drum(x, y, z, r * 0.84, r, h / 2, 12, false, 0.8).drum(x, y + h / 2, z, r, r * 0.84, h / 2, 12, true, 1); M.ink(W.iron2, SURF.plain, 0.03); for (const [q, e] of [[0.1, 0.89], [0.3, 0.97], [0.7, 0.97], [0.9, 0.89]]) M.drum(x, y + h * q - 0.025, z, r * e + 0.012, r * e + 0.012, 0.05, 12, false, 1); const q = this.w(x, z); this.zone.circle(q[0], q[1], r, this.o[1] + y, this.o[1] + y + h - 0.03); this.zone.floor(q[0], q[1], r * 0.8, r * 0.8, this.o[3], this.o[1] + y + h, true); return this; }
  /* a cask on its side, its head to +z, a tap in it; not solid of itself: what it lies on is */
  cask(x, y, z, r, hl) { const { M } = this, n = 14, P = (a, q, w) => [x + Math.cos(a) * q, y + Math.sin(a) * q, z + w]; const rings = [[-hl, 0.84], [-hl * 0.5, 0.96], [0, 1], [hl * 0.5, 0.96], [hl, 0.84]];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, m = (a + b) / 2; M.ink(i % 2 ? W.oak3 : W.board2, SURF.wood, 0.1); for (let k = 0; k < 4; k++) this.Q(P(a, r * rings[k][1], rings[k][0]), P(b, r * rings[k][1], rings[k][0]), P(b, r * rings[k + 1][1], rings[k + 1][0]), P(a, r * rings[k + 1][1], rings[k + 1][0]), [Math.cos(m), Math.sin(m), 0]);
      M.ink(W.board, SURF.wood, 0.04); this.T(P(a, r * 0.8, hl - 0.03), P(b, r * 0.8, hl - 0.03), [x, y, z + hl - 0.03], [0, 0, 1]); M.ink(W.iron2, SURF.plain, 0.02); for (const [w, e] of [[-hl * 0.9, 0.87], [-hl * 0.45, 0.975], [hl * 0.45, 0.975], [hl * 0.9, 0.87]]) this.Q(P(a, r * e + 0.012, w - 0.03), P(b, r * e + 0.012, w - 0.03), P(b, r * e + 0.012, w + 0.03), P(a, r * e + 0.012, w + 0.03), [Math.cos(m), Math.sin(m), 0]); this.Q(P(a, r * 0.8, hl), P(b, r * 0.8, hl), P(b, r * 0.86, hl), P(a, r * 0.86, hl), [0, 0, 1]); }
    M.ink(W.brass, SURF.plain, 0.02).box(x, y - r * 0.55, z + hl + 0.05, 0.02, 0.02, 0.08).box(x, y - r * 0.55 - 0.03, z + hl + 0.11, 0.014, 0.04, 0.014).box(x, y - r * 0.55 + 0.05, z + hl + 0.07, 0.035, 0.012, 0.012); return this; }
  /* shelves against a wall at -z, `ys` their heights, `fill(x, y, z, i)` puts something each `step` along them */
  shelves(x0, x1, z0, z1, ys, step, fill) { this.ink(W.oak, SURF.wood, 0.08); const y1 = Math.max(...ys) + 0.4; for (const x of [x0, (x0 + x1) / 2, x1]) this.b(x - 0.03, x + 0.03, Math.min(...ys) - 0.25, y1, z0, z1); for (const y of ys) { this.ink(W.oak3, SURF.wood, 0.08); this.b(x0, x1, y - 0.035, y, z0, z1 + 0.02); if (fill) { let i = 0; for (let x = x0 + 0.12; x < x1 - 0.1; x += step * (0.8 + 0.5 * this.M.rnd())) fill(x, y, (z0 + z1) / 2, i++); } } return this; }
  mug(x, y, z, s = 1) { const { M } = this; M.ink([W.pewter, W.clay, W.board3][(M.rnd() * 3) | 0], SURF.plain, 0.06).drum(x, y, z, 0.05 * s, 0.045 * s, 0.12 * s, 7); M.box(x + 0.065 * s, y + 0.06 * s, z, 0.012, 0.035 * s, 0.01); return this; }
  bottle(x, y, z) { const { M } = this, h = 0.17 + 0.07 * M.rnd(); M.ink([W.bottle, 0x4a2a1a, 0x2a3440, W.clay][(M.rnd() * 4) | 0], SURF.plain, 0.05).drum(x, y, z, 0.045, 0.045, h, 7).drum(x, y + h, z, 0.045, 0.016, 0.05, 7, false).drum(x, y + h + 0.05, z, 0.016, 0.018, 0.07, 6); return this; }
  jug(x, y, z, ink = W.clay) { const { M } = this; M.ink(ink, SURF.plain, 0.05).drum(x, y, z, 0.06, 0.095, 0.11, 9, false).drum(x, y + 0.11, z, 0.095, 0.05, 0.09, 9, false).drum(x, y + 0.2, z, 0.05, 0.065, 0.05, 9); M.box(x + 0.1, y + 0.14, z, 0.012, 0.07, 0.012); return this; }
  plate(x, y, z, on = 0) { const { M } = this; M.ink(on === 3 ? W.board3 : W.pewter, SURF.plain, 0.05).drum(x, y, z, 0.09, 0.12, 0.016, 10); if (on === 1) M.ink(W.bread, SURF.plain, 0.08).drum(x, y + 0.016, z, 0.085, 0.05, 0.07, 8); if (on === 2) M.ink(W.cheese, SURF.plain, 0.05).box(x, y + 0.045, z, 0.05, 0.03, 0.035, 0.5); if (on === 3) M.ink(0x6e3418, SURF.plain, 0.1).drum(x, y + 0.016, z, 0.08, 0.045, 0.09, 8).box(x + 0.09, y + 0.05, z, 0.05, 0.012, 0.012); return this; }
  /* a coat of arms or a painting: a frame on a wall that looks along +z of the frame, its picture `inks` in bands */
  picture(x, y, z, hx, hy, inks) { this.ink(W.brass, SURF.plain, 0.03); this.b(x - hx - 0.06, x + hx + 0.06, y - hy - 0.06, y - hy, z, z + 0.05); this.b(x - hx - 0.06, x + hx + 0.06, y + hy, y + hy + 0.06, z, z + 0.05); for (const e of [-1, 1]) this.b(x + e * (hx + 0.03) - 0.03, x + e * (hx + 0.03) + 0.03, y - hy, y + hy, z, z + 0.05);
    const n = inks.length; inks.forEach((c, i) => { this.M.ink(c, SURF.plain, 0.05); const a = y - hy + 2 * hy * i / n, b = y - hy + 2 * hy * (i + 1) / n, s = (k) => 0.12 * hy * Math.sin(k * 2.1 + i * 1.7); for (let k = 0; k < 6; k++) { const u = x - hx + 2 * hx * k / 6, v = x - hx + 2 * hx * (k + 1) / 6; this.Q([u, i ? a + s(k) : a, z + 0.01], [v, i ? a + s(k + 1) : a, z + 0.01], [v, i < n - 1 ? b + 0.12 * hy * Math.sin((k + 1) * 2.1 + (i + 1) * 1.7) : b, z + 0.01], [u, i < n - 1 ? b + 0.12 * hy * Math.sin(k * 2.1 + (i + 1) * 1.7) : b, z + 0.01], [0, 0, 1]); } }); return this; }
  /* a cloth hung flat on a wall that looks along +z, its foot cut to a point, with a wheel on it if `sign` */
  banner(x, y, z, hx, h, ink, sign = W.gold) { const { M } = this; M.ink(ink, SURF.cloth, 0.04); const n = 5; for (let i = 0; i < n; i++) { const a = y - h * i / n, b = y - h * (i + 1) / n; this.Q([x - hx, b, z], [x + hx, b, z], [x + hx, a, z], [x - hx, a, z], [0, 0, 1]); } this.T([x - hx, y - h, z], [x + hx, y - h, z], [x, y - h - hx * 0.8, z], [0, 0, 1]);
    M.ink(sign || W.gold, SURF.cloth, 0.02); for (const e of [-1, 1]) this.b(x + e * (hx - 0.05) - 0.02, x + e * (hx - 0.05) + 0.02, y - h, y, z, z + 0.008, 1); if (sign) this.spokes(x, y - h * 0.45, z + 0.012, hx * 0.62, sign, SURF.cloth); this.ink(W.oak, SURF.wood).b(x - hx - 0.12, x + hx + 0.12, y - 0.02, y + 0.04, z - 0.03, z + 0.04); return this; }
  /* the inn’s wheel, flat on a wall that looks along +z */
  spokes(x, y, z, r, ink = W.gold, surf = SURF.plain, d = 0) { const { M } = this, P = (a, q) => [x + Math.cos(a) * q, y + Math.sin(a) * q, z + d]; M.ink(ink, surf, 0.03); const n = 28;
    for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; for (const [p, q] of [[0.82, 1], [0.14, 0.26]]) { this.Q(P(a, r * p), P(b, r * p), P(b, r * q), P(a, r * q), [0, 0, 1]); if (d) { const F = (t, k) => [P(t, k)[0], P(t, k)[1], z]; this.Q(P(a, r * q), P(b, r * q), F(b, r * q), F(a, r * q), [Math.cos(a), Math.sin(a), 0]); } } }
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, c = Math.cos(a + 1.5708) * r * 0.045, s = Math.sin(a + 1.5708) * r * 0.045, p = P(a, r * 0.24), q = P(a, r * 0.84); this.Q([p[0] - c, p[1] - s, p[2]], [q[0] - c, q[1] - s, q[2]], [q[0] + c, q[1] + s, q[2]], [p[0] + c, p[1] + s, p[2]], [0, 0, 1]); } return this; }
  /* a small one carved on a beam that runs along x, on its face toward `d` along z */
  spokesAt(x, y, z, r, d) { const k = this.o.slice(); this.at(x, y, z, d > 0 ? 0 : Math.PI); this.spokes(0, 0, 0.012, r, W.gold); return this.at(...k); }
  /* a rug, with a border and a field */
  rug(x, z, hx, hz, ink = W.crimson, edge = W.gold, y = 0.012) { const { M } = this, R = (a, b, h, c) => { M.ink(c, SURF.cloth, 0.03); this.sheet([x - a, h, z - b], [2 * a, 0, 0], [0, 0, 2 * b], [0, 1, 0], 0.8); }; R(hx, hz, y, ink); R(hx - 0.12, hz - 0.12, y + 0.003, edge); R(hx - 0.17, hz - 0.17, y + 0.006, W.blue); R(hx - 0.3, hz - 0.3, y + 0.009, ink); const n = Math.max(1, Math.round(hx / 0.7)); for (let i = 0; i < n; i++) { const c = x + (i - (n - 1) / 2) * (2 * hx - 0.8) / n; M.ink(edge, SURF.cloth, 0.02); this.Q([c - 0.2, y + 0.012, z], [c, y + 0.012, z - 0.28], [c + 0.2, y + 0.012, z], [c, y + 0.012, z + 0.28], [0, 1, 0]); } return this; }
  /* logs burning on a hearth: the embers under them, the logs, and the game’s own flames over; `r` how big a fire */
  logs(x, y, z, r = 0.8, wide = 0.9) { const { M } = this; M.ink(W.coal, SURF.plain, 0.1).drum(x, y, z, wide * 0.8, wide * 0.5, 0.08, 10); this.embers(x - wide * 0.72, x + wide * 0.72, z + 0.3, z - 0.3, y + 0.09, y + 0.12, 1.1); M.ink(0x2a1a10, SURF.wood, 0.1); for (const [dx, dy, dz, a] of [[0, 0.17, -0.12, 0.08], [0.05, 0.17, 0.13, -0.1], [-0.05, 0.32, 0, 0.16]]) M.log(x + dx, y + dy, z + dz, 0.085, wide * 0.62, 8, a);
    M.ink(W.iron, SURF.plain, 0.02); for (const e of [-1, 1]) { M.box(x + e * wide * 0.55, y + 0.09, z, 0.02, 0.02, 0.3).box(x + e * wide * 0.55, y + 0.22, z + 0.28, 0.022, 0.2, 0.022).box(x + e * wide * 0.55, y + 0.44, z + 0.28, 0.04, 0.04, 0.04); }
    const q = this.w(x, z); this.fires.push({ x: q[0], y: this.o[1] + y + 0.34, z: q[1], r }); this.lick(x, y + 0.16, z, wide * 1.25, wide * 1.15); return this; }
  /* a bed of coals from its front (zf) to its back (zb), rising from yf to yb; and flames standing on a place, `w` wide and `h` high */
  embers(x0, x1, zf, zb, yf, yb, hot = 1) { const nx = Math.max(3, Math.round((x1 - x0) / 0.16)), nz = Math.max(3, Math.round(Math.abs(zf - zb) / 0.16)), w = x1 - x0, d = Math.abs(zf - zb), fr = [this.o[0], this.o[1], this.o[2], this.c, this.s]; this.coal.push({ nx, nz, P: (i, j) => { const u = i / nx, v = j / nz, X = x0 + w * u, Z = zf + (zb - zf) * v, h = 0.05 * Math.sin(i * 2.7 + j * 1.9 + x0) * Math.sin(j * 3.1 - i * 1.3) + 0.08 * Math.min(1, 4 * Math.min(u, 1 - u), 4 * Math.min(v, 1 - v)); return [fr[0] + X * fr[3] + Z * fr[4], fr[1] + yf + (yb - yf) * v + h, fr[2] - X * fr[4] + Z * fr[3], u * w, v * d, w, d, hot]; } }); return this; }
  lick(x, y, z, w, h) { const q = this.w(x, z); this.licks.push([q[0], this.o[1] + y, q[1], w, h, this.o[3]]); return this; }
  /* everything into the group. `shell` is drawn through `this.shellOf(fn)` */
  shellOf(fn) { const S = this.S || (this.S = new Mesher(77)), keep = [this.M, this.Q, this.T]; S.lit = this.M.lit; this.M = S; const F = faces(S); this.Q = F.Q; this.T = F.T; this.at(0, 0, 0); fn(this); [this.M, this.Q, this.T] = keep; this.at(0, 0, 0); return this; }
  done(g, name) {
    const out = { fires: this.fires, glows: this.glows }; g.add(this.M.mesh(name));
    if (this.coal.length) g.add(coalbed(this.coal)); if (this.licks.length) g.add(flames(this.licks));
    if (this.S) { out.shell = this.S.mesh(name + ':shell'); g.add(out.shell); }
    if (this.P.p.length) { const m = this.P.mesh(name + ':panes'); m.material = paneMaterial(); m.castShadow = m.receiveShadow = false; g.add(m); }
    return out;
  }
}
