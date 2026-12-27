/* global THREE */
/* What the basins are drawn and made solid with (Session 3722). Only `coast-basins*.js` reads this. `Build` is the mesh
   builder with a frame it remembers, so that a thing drawn at a place and a turn is solid there by the same numbers. Its
   `zone` is the region's, or a moving deck's own (world/deck.js), or none */
import { Mesher, SURF } from './kit.js';
import { lambert } from '../render/shared.js';

export const C = { stone: 0xd2c09a, cope: 0xe2d5b4, dark: 0xa8956f, wet: 0x7d7354, weed: 0x4a5238, pave: 0xcfc09c, wood: 0x7a5a3c, wood2: 0x68492f, grey: 0x8f7f66, dkwood: 0x46331f, tar: 0x2c241c, rope: 0xa08a5e, iron: 0x34322f, sail: 0xe6d9ba, tile: 0xb4623c, leaf: 0x5f7440, leaf2: 0x4c6236, red: 0xa8503a, blue: 0x6f8f98, ochre: 0xc89a4a, green: 0x71876a, white: 0xe9e0ca };
export { SURF };
const P = Math.PI;

export class Build extends Mesher {
  constructor(seed, zone) { super(seed); this.zone = zone || null; this.ox = this.oy = this.oz = this.yaw = 0; this.cs = 1; this.sn = 0; }
  at(x, y, z, yaw = 0) { this.ox = x; this.oy = y; this.oz = z; this.yaw = yaw; this.cs = Math.cos(yaw); this.sn = Math.sin(yaw); return super.at(x, y, z, yaw); }
  /* a place of this frame in the world */
  W(x, z) { return [this.ox + x * this.cs + z * this.sn, this.oz - x * this.sn + z * this.cs]; }
  /* solid, and nothing drawn: a box, and with `top` a floor on it */
  sol(x, y, z, hx, hy, hz, yaw = 0, top = true, soft = false) {
    if (!this.zone) return this; const [a, b] = this.W(x, z), Y = this.oy + y;
    const it = this.zone.box(a, b, hx, hz, this.yaw + yaw, Y - hy, Y + hy - (top ? 0.03 : 0)); if (soft) it.soft = true;
    if (top) this.zone.floor(a, b, hx, hz, this.yaw + yaw, Y + hy, top === 'high'); return this;
  }
  /* a box drawn and solid */
  blk(x, y, z, hx, hy, hz, yaw = 0, top = true, foot = 0.86) { this.box(x, y, z, hx, hy, hz, yaw, foot); return this.sol(x, y, z, hx, hy, hz, yaw, top); }
  floor(x, y, z, hx, hz, yaw = 0, high = false) { if (this.zone) { const [a, b] = this.W(x, z), o = this.oy, f = typeof y === 'function' ? (p, q) => o + y(p, q) : o + y; this.zone.floor(a, b, hx, hz, this.yaw + yaw, f, high); } return this; }
  cyl(x, y, z, r0, r1, h, seg = 9, cap = true, top = true, soft = false) { this.drum(x, y, z, r0, r1, h, seg, cap); return this.post(x, y, z, Math.max(r0, r1), h, top, soft); }
  post(x, y, z, r, h, top = false, soft = false) { if (!this.zone) return this; const [a, b] = this.W(x, z), it = this.zone.circle(a, b, r, this.oy + y, this.oy + y + h - 0.03); if (soft) it.soft = true; if (top) this.zone.floor(a, b, r * 0.72, r * 0.72, this.yaw, this.oy + y + h, top === 'high'); return this; }
  /* a rope or a spar from a to b: a thin square bar; `sag` metres of droop */
  rope(a, b, r = 0.025, sag = 0, n = sag ? 7 : 1) {
    let p = a; for (let i = 1; i <= n; i++) { const t = i / n, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; this.bar(p, q, r); p = q; } return this;
  }
  bar(a, b, r, r2 = r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, u = d.map((v) => v / l); let s = [-u[2], 0, u[0]]; const sl = Math.hypot(s[0], s[2]); s = sl < 0.05 ? [1, 0, 0] : [s[0] / sl, 0, s[2] / sl];
    const v = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]], c = (p, i, j, k) => [p[0] + (s[0] * i + v[0] * j) * k, p[1] + (s[1] * i + v[1] * j) * k, p[2] + (s[2] * i + v[2] * j) * k], R = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < 4; i++) { const m = R[i], n = R[(i + 1) % 4], A = c(a, m[0], m[1], r), B = c(a, n[0], n[1], r), D = c(b, n[0], n[1], r2), E = c(b, m[0], m[1], r2); this.quad(B, A, E, D); }
    if (r > 0.06) { this.quad(c(a, -1, -1, r), c(a, 1, -1, r), c(a, 1, 1, r), c(a, -1, 1, r)); this.quad(c(b, 1, -1, r2), c(b, -1, -1, r2), c(b, -1, 1, r2), c(b, 1, 1, r2)); } return this;
  }
  /* a rounded lump: a bush's crown, a sack, a sleeping cat */
  lump(x, y, z, rx, ry, rz, seg = 8, rows = 5, rough = 0, yaw = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw), G = [];
    for (let j = 0; j <= rows; j++) { const b = -P / 2 + (P * j) / rows, row = []; for (let i = 0; i < seg; i++) { const a = (i / seg) * P * 2, k = 1 + (rough && j && j < rows ? (this.rnd() - 0.5) * 2 * rough : 0), lx = Math.cos(a) * Math.cos(b) * rx * k, lz = Math.sin(a) * Math.cos(b) * rz * k; row.push([x + lx * c + lz * s, y + Math.sin(b) * ry * k, z - lx * s + lz * c]); } G.push(row); }
    for (let j = 0; j < rows; j++) { const a = 0.62 + (0.38 * j) / rows, b = 0.62 + (0.38 * (j + 1)) / rows; for (let i = 0; i < seg; i++) { const n = (i + 1) % seg; if (!j) this.tri(G[0][0], G[1][i], G[1][n], a, b, b); else if (j === rows - 1) this.tri(G[j][n], G[j][i], G[rows][0], a, a, b); else this.quad(G[j][n], G[j][i], G[j + 1][i], G[j + 1][n], a, a, b, b); } } return this;
  }
  mesh(name) { const m = super.mesh(name); m.material = basinMaterial(); return m; }
}
/* a stream of its own for whatever is strewn */
export const pick = (R, a) => a[Math.floor(R() * a.length) % a.length];

/* The basins' own stone: pale dressed blocks, close jointed, in courses that fade with distance and do not swarm; the tide's
   mark on whatever stands in the water, by its height; and wood, cloth, plain things and lit panes as the kit has them */
let mat = null;
function basinMaterial() {
  if (mat) return mat;
  return (mat = lambert({ vertexColors: true }, {
    key: 'basins',
    vpars: 'attribute vec2 aSurf; varying float vS; varying vec3 vWN; uniform sampler2D noiseTex;',
    vnormal: 'vS = aSurf.x; vWN = normal;',
    vmain: `if (aSurf.y > 0.0) { float ph = uTime * 2.2 + position.x * 0.9 + position.z * 0.7 + position.y * 1.2, g = texture2D(noiseTex, position.xz * 0.02 - uTime * 0.04 * uWind.xy).r; transformed.xz += uWind.xy * (sin(ph) * 0.1 + (g - 0.3) * 0.45) * aSurf.y * uWind.z; }`,
    fpars: 'varying float vS; varying vec3 vWN; uniform float uNight; uniform sampler2D noiseTex; vec3 kEm;',
    fcolor: /* glsl */`{
      vec3 nn = normalize(vWN), wp = vWPos, c = diffuseColor.rgb; float id = floor(vS + 0.5), lie = step(0.75, abs(nn.y)); kEm = vec3(0.0);
      vec2 tg = length(nn.xz) > 0.02 ? normalize(vec2(-nn.z, nn.x)) : vec2(1.0, 0.0), uv = lie > 0.5 ? wp.xz : vec2(dot(wp.xz, tg), wp.y);
      float n1 = texture2D(noiseTex, uv * 0.045).r, n2 = texture2D(noiseTex, uv * 0.23).g, n3 = texture2D(noiseTex, uv * 1.1).b;
      if (id == 2.0 || id == 8.0) {
        float big = id == 8.0 ? 1.0 : 0.0; vec2 sz = lie > 0.5 ? mix(vec2(0.95, 0.62), vec2(1.7, 1.7), big) : mix(vec2(1.18, 0.46), vec2(1.7, 0.8), big), q = uv / sz, fw = fwidth(uv) + 0.001;
        float row = floor(q.y), off = texture2D(noiseTex, vec2(row * 0.0137 + 0.11, 0.21)).a; q.x += row * 0.5 + off * 0.6; vec2 f = fract(q), cell = vec2(floor(q.x), row);
        float tone = texture2D(noiseTex, cell * 0.0731 + 0.37).a, alt = texture2D(noiseTex, cell * 0.0513 + 0.13).r, near = 1.0 - smoothstep(0.08, 0.32, max(fw.x, fw.y));
        float jy = min(f.y, 1.0 - f.y) * sz.y, jx = min(f.x, 1.0 - f.x) * sz.x, w = 0.012 + 0.016 * smoothstep(0.4, 0.8, n2), j = max(1.0 - smoothstep(w, w + fw.y + 0.012, jy), 1.0 - smoothstep(w * 0.8, w * 0.8 + fw.x + 0.01, jx)) * near;
        c *= mix(1.0, 0.82 + 0.34 * tone, 0.35 + 0.65 * near) * (0.9 + 0.2 * n3); c = mix(c, c * vec3(1.05, 0.95, 0.78), smoothstep(0.55, 0.8, alt) * 0.6); c *= 1.0 - 0.38 * j; c *= 1.0 + 0.1 * near * (1.0 - lie) * smoothstep(0.75, 0.95, f.y);
        c = mix(c, c * vec3(0.84, 0.78, 0.66), smoothstep(0.48, 0.8, lie > 0.5 ? n1 : texture2D(noiseTex, vec2(uv.x * 0.32, uv.y * 0.025)).r) * 0.55);
        /* the tide's mark, a dark line and the green over it, running down out of the joints; the weed under it; and flags that never dry */
        float run = texture2D(noiseTex, vec2(uv.x * 0.55, uv.y * 0.04 + 0.4)).r, up = wp.y + (n2 - 0.5) * 0.5, wall = 1.0 - lie, low = 1.0 - smoothstep(4.0, 7.0, wp.y);
        c = mix(c, c * vec3(0.72, 0.74, 0.6), wall * low * smoothstep(0.42, 0.72, run) * 0.75);
        c = mix(c, vec3(0.15, 0.2, 0.07) * (0.7 + 0.6 * n3), wall * (1.0 - smoothstep(0.35, 1.0 + run * 1.3, up)) * (0.35 + 0.5 * smoothstep(0.35, 0.65, n2)));
        c = mix(c, vec3(0.05, 0.055, 0.035), (1.0 - smoothstep(0.03, 0.12, abs(up - 0.42))) * 0.55 * wall);
        c = mix(c, vec3(0.06, 0.085, 0.03) * (0.6 + 0.8 * n3), (1.0 - smoothstep(0.0, 0.34, up)) * 0.88);
        c = mix(c, c * vec3(0.6, 0.6, 0.56), lie * (1.0 - smoothstep(3.2, 3.6, wp.y)) * smoothstep(0.44, 0.62, n1 * 0.6 + n2 * 0.4) * 0.8);
      }
      else if (id == 4.0) { float gr = texture2D(noiseTex, lie > 0.5 ? vec2(uv.x * 0.2, uv.y * 2.2) : vec2(uv.x * 2.2, uv.y * 0.16)).g; c *= 0.74 + 0.42 * gr; }
      else if (id == 5.0) { kEm = vec3(1.0, 0.56, 0.2) * (0.75 + 0.35 * n1) * paneLit(wp, uNight) * 2.2; c *= 0.5; }
      else if (id == 6.0) c *= 0.88 + 0.2 * n2;
      else if (id == 3.0) c *= (0.7 + 0.5 * texture2D(noiseTex, vec2(uv.x * 0.9, uv.y * 0.3)).r) * (0.8 + 0.4 * n3);
      else c *= 0.9 + 0.2 * n2;
      diffuseColor.rgb = c;
    }`,
    flight: 'outgoingLight += kEm;',
  }));
}
