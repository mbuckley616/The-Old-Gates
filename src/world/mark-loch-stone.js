/* global THREE */
/* The gate of stone (Session 4012): what its outside is made of. Nothing here is placed; the places are mark-loch-gate.js and mark-loch-stair.js.
   THE FRAME. `P(u, y, d)` is a place: u metres across (south of the line, so to the left as one looks at the doors), y its height in the world, d metres into the mountain from the
   doors' own line (s = GATE.s). Everything of the gate is given in it. `tilt` is the same for a thing that has fallen and lies as it fell.
   `Hew`     blocks: each cut from one stone, its edges worn off, so that a wall is seen to be a few enormous things and not a pattern on a face. It carries `aU`: metres along the
             face and up it, what it is made of (`KINDS`), and how far feet or a roof keep the snow off it
   `hewn()`  the one material of all of it. Snow lies on whatever faces up, deeper in the corners, and blows into the rough; rime hangs under every edge. No list says where
   `Runes`   the writing, cut in: the gates' own signs (`SIGNS`, world/oldstone.js), dark in the cut and with light in the bottom of it. By day it is quieter than the wind's
   `ice()`   for what hangs, and what has run down and stayed */
import { U, HEAD, FOG, lambert } from '../render/shared.js';
import { SIGNS } from './oldstone.js';
import { GLOW } from './glow.js';
import { on, GATE } from './mark-plan.js';

export const P = (u, y, d) => { const q = on(GATE.s + d, u); return [q[0], y, q[1]]; };
/* a frame of its own at a place of the gate's, turned `yaw` about the upright, then leant `rx` (its face down) and `rz` (to one side) */
export const tilt = (u, y, d, yaw = 0, rx = 0, rz = 0) => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, yaw, rz, 'YXZ')), e = m.elements; return (a, b, c) => P(u + e[0] * a + e[4] * b + e[8] * c, y + e[1] * a + e[5] * b + e[9] * c, d + e[2] * a + e[6] * b + e[10] * c); };
export const KINDS = { cut: 0, rock: 1, door: 2, pave: 3 };
const min = Math.min, max = Math.max;

/* the outline round a scatter of places on the plan, bulging everywhere, no corner of it nearer than a hand to the next */
const around = (C) => { C.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = (L) => { const H = []; for (const q of L) { while (H.length > 1 && (H[H.length - 1][0] - H[H.length - 2][0]) * (q[1] - H[H.length - 2][1]) - (H[H.length - 1][1] - H[H.length - 2][1]) * (q[0] - H[H.length - 2][0]) <= 1e-6) H.pop(); H.push(q); } H.pop(); return H; }, R = [...half(C), ...half(C.slice().reverse())], out = []; for (const q of R) { const l = out[out.length - 1]; if (!l || Math.hypot(l[0] - q[0], l[1] - q[1]) > 0.15) out.push(q); } while (out.length > 3 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < 0.15) out.pop(); return out; };
export class Hew {
  constructor(seed = 4012) { this.p = []; this.n = []; this.c = []; this.u = []; this.s = seed >>> 0; this.col = [1, 1, 1]; this.k = 0; this.bare = 0; this.f = P; }
  rnd() { this.s = (Math.imul(this.s, 1664525) + 1013904223) >>> 0; return this.s / 4294967296; }
  ink(hex, kind = 0, bare = 0) { const c = new THREE.Color(hex); this.col = [c.r, c.g, c.b]; this.k = kind; this.bare = bare; return this; }
  in(f) { this.f = f; return this; }
  /* three corners in the frame, facing away from `mid`; `ua` their own measure */
  tri(a, b, c, mid, k, ua, ub, uc, kb = k, kc = k) {
    let A = this.f(...a), B = this.f(...b), C = this.f(...c); const M = mid && this.f(...mid);
    let ex = B[0] - A[0], ey = B[1] - A[1], ez = B[2] - A[2], fx = C[0] - A[0], fy = C[1] - A[1], fz = C[2] - A[2], x = ey * fz - ez * fy, y = ez * fx - ex * fz, z = ex * fy - ey * fx; const l = Math.hypot(x, y, z); if (l < 1e-7) return; x /= l; y /= l; z /= l;
    if (M && (A[0] - M[0]) * x + (A[1] - M[1]) * y + (A[2] - M[2]) * z < 0) { [B, C] = [C, B]; [ub, uc] = [uc, ub]; [kb, kc] = [kc, kb]; x = -x; y = -y; z = -z; }
    for (const [q, w, s] of [[A, ua, k], [B, ub, kb], [C, uc, kc]]) { this.p.push(q[0], q[1], q[2]); this.n.push(x, y, z); this.c.push(this.col[0] * s, this.col[1] * s, this.col[2] * s); this.u.push(w[0], w[1], this.k, this.bare); }
  }
  quad(a, b, c, d, mid, k, ua, ub, uc, ud, k2 = k) { this.tri(a, b, c, mid, k, ua, ub, uc, k, k2); this.tri(a, c, d, mid, k, ua, uc, ud, k2, k2); }
  /* one stone, u0..u1 across, y0..y1 up, d0..d1 deep, with its edges worn by `e`. `o.k` how pale; `o.back` and `o.foot`: leave the face that nobody sees out */
  block(u0, u1, y0, y1, d0, d1, e = 0.35, o = {}) {
    const lo = [u0, y0, d0], hi = [u1, y1, d1], h = [0, 1, 2].map((i) => (hi[i] - lo[i]) / 2), m = [0, 1, 2].map((i) => (hi[i] + lo[i]) / 2); e = min(e, h[0] * 0.8, h[1] * 0.8, h[2] * 0.8);
    const k = (o.k || 1) * (0.9 + 0.2 * this.rnd()), at = (a, b, c) => [m[0] + a, m[1] + b, m[2] + c], sh = this.rnd() * 40;
    const uv = (ax, q) => (ax === 0 ? [q[2] + sh, q[1]] : ax === 1 ? [q[0] + sh, q[2]] : [q[0] + sh, q[1]]);
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
      if ((o.back && ax === 2 && s > 0) || (o.foot && ax === 1 && s < 0) || (o.top && ax === 1 && s > 0)) continue;
      const b = (ax + 1) % 3, c = (ax + 2) % 3, V = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => { const v = [0, 0, 0]; v[ax] = s * h[ax]; v[b] = p * (h[b] - e); v[c] = q * (h[c] - e); return at(...v); });
      this.quad(...V, m, k * (ax === 1 && s < 0 ? 0.72 : 1), ...V.map((q) => uv(ax, q)));
    }
    /* the worn edges, and the corners where three of them meet */
    for (let ax = 0; ax < 3; ax++) { const b = (ax + 1) % 3, c = (ax + 2) % 3; for (const sb of [-1, 1]) for (const sc of [-1, 1]) {
      if ((o.back && ((b === 2 && sb > 0) || (c === 2 && sc > 0))) || (o.foot && ((b === 1 && sb < 0) || (c === 1 && sc < 0)))) continue;
      const q = (l, i) => { const v = [0, 0, 0]; v[ax] = l * (h[ax] - e); v[b] = sb * (i ? h[b] - e : h[b]); v[c] = sc * (i ? h[c] : h[c] - e); return at(...v); }, V = [q(-1, 0), q(1, 0), q(1, 1), q(-1, 1)]; this.quad(...V, m, k * 1.12, ...V.map((w) => uv(ax === 1 ? 0 : 1, w))); } }
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) { if ((o.back && c > 0) || (o.foot && b < 0)) continue; const V = [at(a * h[0], b * (h[1] - e), c * (h[2] - e)), at(a * (h[0] - e), b * h[1], c * (h[2] - e)), at(a * (h[0] - e), b * (h[1] - e), c * h[2])]; this.tri(...V, m, k * 1.1, ...V.map((w) => uv(2, w))); }
    return this;
  }
  /* a stone with its corners where they are put: eight, the lower four round and then the upper four over them */
  hexa(q, k = 1) {
    const m = [0, 1, 2].map((i) => q.reduce((s, v) => s + v[i], 0) / 8), u = (v) => [v[0] + v[2], v[1] + v[2] * 0.3];
    for (const [a, b, c, d] of [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) this.quad(q[a], q[b], q[c], q[d], m, k, u(q[a]), u(q[b]), u(q[c]), u(q[d])); return this;
  }
  /* a lump of the mountain: a ball pulled about, of `n` round */
  lump(u, y, d, r, ry, rd, rough = 0.28, n = 9) {
    const R = [], sd = this.rnd() * 99, h = (i, j) => { const v = Math.sin((i % n) * 12.9898 + j * 78.233 + sd) * 43758.5453; return 1 - rough + 2 * rough * (v - Math.floor(v)); };
    for (let j = 0; j <= 5; j++) { const a = -Math.PI / 2 + j / 5 * Math.PI; R.push([...Array(n + 1)].map((_, i) => { const b = i / n * 2 * Math.PI, k = j === 0 || j === 5 ? 1 : h(i, j); return [u + Math.cos(a) * Math.cos(b) * r * k, y + Math.sin(a) * ry * (j === 0 || j === 5 ? 0.86 : 0.6 + 0.4 * k), d + Math.cos(a) * Math.sin(b) * rd * k]; })); }
    const m = [u, y, d], uv = (q) => [q[0] + q[2], q[1]]; for (let j = 0; j < 5; j++) for (let i = 0; i < n; i++) { const V = [R[j][i], R[j][i + 1], R[j + 1][i + 1], R[j + 1][i]], k = 0.85 + 0.3 * this.rnd(); if (j === 0) this.tri(V[0], V[2], V[3], m, k, uv(V[0]), uv(V[2]), uv(V[3])); else if (j === 4) this.tri(V[0], V[1], V[2], m, k, uv(V[0]), uv(V[1]), uv(V[2])); else this.quad(...V, m, k, ...V.map(uv)); } return this;
  }
  /* an already worked-out net (mark-loch-figure.js), set in a frame `f`; `see` is how pale it is, by what is there */
  net(o, f, see = () => 1, kind = (k) => (k ? 1 : 0)) {
    const { P: Q, N, I, shade, of } = o, O = f(0, 0, 0), n = Q.length / 3, A = new Float64Array(n * 3), B = new Float64Array(n * 3); for (let i = 0; i < n; i++) { const a = f(Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]), b = f(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); for (let q = 0; q < 3; q++) { A[i * 3 + q] = a[q]; B[i * 3 + q] = b[q] - O[q]; } }
    for (let t = 0; t < I.length; t += 3) { let [a, b, c] = [I[t], I[t + 1], I[t + 2]]; const e = (p, q, k) => A[p * 3 + k] - A[q * 3 + k], x = e(b, a, 1) * e(c, a, 2) - e(b, a, 2) * e(c, a, 1), y = e(b, a, 2) * e(c, a, 0) - e(b, a, 0) * e(c, a, 2), z = e(b, a, 0) * e(c, a, 1) - e(b, a, 1) * e(c, a, 0); if (x * B[a * 3] + y * B[a * 3 + 1] + z * B[a * 3 + 2] < 0) [b, c] = [c, b];
      for (const i of [a, b, c]) { const s = shade[i] * see(of[i]); this.p.push(A[i * 3], A[i * 3 + 1], A[i * 3 + 2]); this.n.push(B[i * 3], B[i * 3 + 1], B[i * 3 + 2]); this.c.push(this.col[0] * s, this.col[1] * s, this.col[2] * s); this.u.push(Q[i * 3] + Q[i * 3 + 2] * 0.7, Q[i * 3 + 1], kind(of[i]), this.bare); } }
    return this;
  }
  /* solid as it is drawn, for a thing with no straight side to it: what was laid since `from` (`this.p.length` then) is cut across every `step` metres up, and each cut is a solid to its own outline, with
     footing on it. `low`: how far under its lowest cut it goes on being solid */
  hug(zone, from, step = 0.6, low = 6) {
    const Q = this.p; let a = 1e9, b = -1e9; for (let i = from + 1; i < Q.length; i += 3) { if (Q[i] < a) a = Q[i]; if (Q[i] > b) b = Q[i]; } const n = Math.max(1, Math.round((b - a) / step));
    for (let k = 1; k <= n; k++) { const y = a + (b - a) * (k - 0.12) / n, C = []; for (let t = from; t < Q.length; t += 9) for (let e = 0; e < 3; e++) { const i = t + e * 3, j = t + (e + 1) % 3 * 3, u = Q[i + 1] - y, v = Q[j + 1] - y; if (u < 0 !== v < 0) { const f = u / (u - v); C.push([Q[i] + (Q[j] - Q[i]) * f, Q[i + 2] + (Q[j + 2] - Q[i + 2]) * f]); } }
      if (C.length < 3) continue; const H = around(C); if (H.length < 3) continue; zone.prism(H, k === 1 ? a - low : a + (b - a) * (k - 1.12) / n, y - 0.06); zone.prism(H, 0, 0, y); }
    return this;
  }
  mesh(name, material = hewn()) {
    const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['aU', this.u, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    g.computeBoundingSphere(); const m = new THREE.Mesh(g, material); m.name = name; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.tris = this.p.length / 9; this.p = this.n = this.c = this.u = null; return m;
  }
}

/* the fires that stand here, for what they light after dark: x, y, z and how far each reaches. (The three lamps the game has go to the three nearest you: from the loch the stair was black) */
export const FIRE_U = { uFires: { value: [...Array(16)].map(() => new THREE.Vector4(0, -999, 0, 1)) } };
/* and in the hall behind the doors (Session 4033), where no snow comes and it is always as dark as it is: `hewn(true)`, with fires of its own */
export const FIRE_IN = { uFires: { value: [...Array(18)].map(() => new THREE.Vector4(0, -999, 0, 1)) } };
const HEWN = [];
const DRY = [['      c *= mix(vec3(1.0), vec3(0.62, 0.84, 1.5)', '      /* rime under'], ['      /* rime under', '      diffuseColor.rgb = c;']];
export function hewn(inside = false) {
  const own = { key: inside ? 'mark-gatehall-hewn' : 'mark-loch-hewn', uniforms: inside ? FIRE_IN : FIRE_U }, dry = (src) => (inside ? DRY.reduce((t, [p, q]) => t.slice(0, t.indexOf(p)) + t.slice(t.indexOf(q)), src) : src), lit = (src) => (inside ? src.replace('uNight > 0.02 && vWPos.y < 95.0', 'true').replace('* uNight * 0.62', '* 0.9').replace('i < 16', 'i < 18') : src);
  return HEWN[+inside] || (HEWN[+inside] = lambert({ vertexColors: true, side: THREE.DoubleSide }, {
    ...own, vpars: 'attribute vec4 aU; varying vec4 vU; varying vec3 vWN; varying vec3 vCut;', vnormal: 'vU = aU; vCut = position; vWN = normalize(mat3(modelMatrix) * normal);', fpars: ('varying vec4 vU; varying vec3 vWN; varying vec3 vCut; uniform sampler2D noiseTex; uniform vec4 uFires[16]; uniform float uNight; vec3 skinC;').replace('uFires[16]', inside ? 'uFires[18]' : 'uFires[16]'),
    fcolor: dry(/* glsl */`{
      vec3 nn = normalize(vWN) * (gl_FrontFacing ? 1.0 : -1.0), wp = vCut /* where it was cut, so that a thing that moves keeps its grain */; vec2 uv = vU.xy; float kind = floor(vU.z + 0.5), side = wp.x * 0.62 - wp.z * 0.78;
      float n1 = texture2D(noiseTex, uv * 0.021 + wp.y * 0.003).r, n2 = texture2D(noiseTex, uv * 0.13).g, n3 = texture2D(noiseTex, uv * 0.71).b, n4 = texture2D(noiseTex, wp.xz * 0.043 + wp.y * 0.031).a;
      vec3 c = diffuseColor.rgb;
      if (kind < 0.5 || kind > 2.5) {
        /* the mountain's own grey: its beds run faintly through every stone, whichever way it was set; the chisel's marks across it; and where water has gone down it */
        c *= 0.72 + 0.3 * n1 + 0.22 * n2 + 0.18 * n3; c *= 0.93 + 0.1 * sin((uv.x * 0.34 + uv.y) * 5.0 + n2 * 7.0) * (1.0 - smoothstep(0.3, 1.2, fwidth(uv.y) * 5.0));
        float run = texture2D(noiseTex, vec2(side * 0.055, wp.y * 0.0045)).r; c *= mix(1.0, 0.62, smoothstep(0.52, 0.74, run) * step(abs(nn.y), 0.5)); c = mix(c, c * vec3(0.95, 1.0, 0.9) * 1.25, smoothstep(0.62, 0.8, n4 + 0.25 * n3 - 0.1) * 0.5);
        if (kind > 2.5) c *= 0.9 + 0.2 * texture2D(noiseTex, wp.xz * 0.4).r;
      } else if (kind < 1.5) {
        float bed = texture2D(noiseTex, vec2(side * 0.004, (wp.y + n1 * 5.0) * 0.045)).g; c *= (0.6 + 0.75 * bed) * (0.75 + 0.45 * n2) * (0.86 + 0.28 * n3);
      } else { c *= 0.75 + 0.35 * n1 + 0.25 * n3; }
      c *= mix(vec3(1.0), vec3(0.62, 0.84, 1.5), smoothstep(-0.15, -0.8, nn.y));   /* what is under it is snow and water, not grass */
      /* rime under every edge and in the rough, on the side the wind comes from; and the snow, on whatever faces up */
      float rime = smoothstep(0.56, 0.8, texture2D(noiseTex, vec2(side * 0.031, wp.y * 0.017)).b * 0.65 + n3 * 0.35) * 0.4 * step(abs(nn.y), 0.7) * (kind > 1.5 && kind < 2.5 ? 0.45 : 1.0); c = mix(c, vec3(0.5, 0.57, 0.67), rime);
      float lie = smoothstep(0.42, 0.72, nn.y + (n2 - 0.5) * 0.5 + (n3 - 0.5) * 0.18) * smoothstep(0.0, 0.34, 1.0 - vU.w - (n4 * 0.6 + n2 * 0.4 - 0.42) * (0.35 + vU.w)); c = mix(c, vec3(0.74, 0.8, 0.9) * (0.88 + 0.14 * n1), lie);
      diffuseColor.rgb = c; skinC = c; }`),
    flight: lit(/* glsl */`if (uNight > 0.02 && vWPos.y < 95.0) { vec3 nn = normalize(vWN) * (gl_FrontFacing ? 1.0 : -1.0); float sum = 0.0; for (int i = 0; i < 16; i++) { vec3 v = uFires[i].xyz + vec3(0.0, 0.8, 0.0) - vWPos; float d2 = dot(v, v), w = uFires[i].w; if (d2 < w * w * 9.0) sum += (0.25 + 0.75 * max(dot(nn, v) / sqrt(d2 + 0.01), 0.0)) * w * w / (w * w * 0.12 + d2 * 3.0) * smoothstep(9.0, 2.0, d2 / (w * w)) * (0.9 + 0.1 * sin(uTime * (7.0 + float(i)) + float(i) * 2.0)); } outgoingLight += skinC * vec3(1.0, 0.5, 0.2) * sum * uNight * 0.62; }`),
  }));
}

let ICE = null;
export function ice() {
  return ICE || (ICE = lambert({ vertexColors: true, side: THREE.DoubleSide }, {
    key: 'mark-loch-ice', vpars: 'attribute vec4 aU; varying vec4 vU; varying vec3 vWN;', vnormal: 'vU = aU; vWN = normalize(mat3(modelMatrix) * normal);', fpars: 'varying vec4 vU; varying vec3 vWN; uniform sampler2D noiseTex;',
    fcolor: /* glsl */`{ vec3 nn = normalize(vWN), V = normalize(cameraPosition - vWPos); float f = pow(1.0 - abs(dot(nn, V)), 2.0), a = texture2D(noiseTex, vec2(vU.x * 0.35, vU.y * 0.04)).r, b = texture2D(noiseTex, vU.xy * vec2(0.9, 0.12)).g; diffuseColor.rgb *= mix(vec3(0.3, 0.42, 0.54), vec3(0.74, 0.84, 0.94), clamp(a * 0.7 + b * 0.5 - 0.1 + f * 0.6, 0.0, 1.0)); if (nn.y > 0.5) diffuseColor.rgb = vec3(0.74, 0.8, 0.9); }`,
    flight: '{ vec3 nn = normalize(vWN), V = normalize(cameraPosition - vWPos); vec3 H = normalize(V + normalize(uSunDir)); outgoingLight += uSunColor * pow(max(dot(nn, H), 0.0), 60.0) * 0.12 + uSkyColor * pow(1.0 - abs(dot(nn, V)), 3.0) * 0.16; }',
  }));
}

/* ---- the writing. A strip is a place s metres along and w across it (-1 to 1); a sign is `size` metres high, and there are as many rows of them as the strip is wide for. Size 0 is a
   plain line. `str` is how strong. The signs go down an upright strip in rows, and along a level one (`o.level`) */
export class Runes {
  constructor() { this.p = []; this.r = []; this.q = []; this.ix = []; this.lane = 0; this.metres = 0; }
  strip(at, s0, s1, hw, size, str, o = {}) {
    const n = max(1, Math.ceil(Math.abs(s1 - s0) / (o.step || 12))), b = this.p.length / 3, lane = this.lane++; if (size) this.metres += Math.abs(s1 - s0);
    for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; for (const w of [-1, 1]) { const q = at(s, w); this.p.push(q[0], q[1], q[2]); this.r.push(s, w * hw, hw, str); this.q.push(size, lane % 61, o.level ? 1 : 0); } if (i < n) { const k = b + i * 2; this.ix.push(k, k + 1, k + 3, k, k + 3, k + 2); } }
    return this;
  }
  /* upright on a face that looks at the loch (`d` just before it), or level across it, each between two lines */
  up(u, y0, y1, d, hw, size, str) { this.strip((s, w) => P(u - w * hw, s, d), y0, y1, hw, size, str); for (const e of [-1, 1]) this.strip((s, w) => P(u + e * (hw + 0.5) + w * 0.09, s, d), y0, y1, 0.09, 0, str * 0.8); return this; }
  along(y, u0, u1, d, hw, size, str) { this.strip((s, w) => P(s, y + w * hw, d), u1, u0, hw, size, str, { level: true }); for (const e of [-1, 1]) this.strip((s, w) => P(s, y + e * (hw + 0.5) + w * 0.09, d), u1, u0, 0.09, 0, str * 0.8); return this; }
  mesh(name, own = null) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(this.r, 4)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(this.q, 3)); g.setIndex(this.ix); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, own ? runedOwn(own) : runed()); m.name = name; m.matrixAutoUpdate = false; m.renderOrder = 6; m.castShadow = m.receiveShadow = false; m.userData.metres = Math.round(this.metres); return m;
  }
}
export const RUNE_U = { uK: { value: 1 } };
/* writing that is lit by itself (Session 4091), for what there is to do in the gate's hall: `own` holds its two uniforms, { uK: how bright, uGo: [lit as far as this along it, how strong a crest runs along it, how far from one crest to the
   next] }. It is not worn, has no word left out, and stands still but for its crest */
const OWN = [['float str = vR.w * uK * breath * (0.75 + 0.9 * sweep) * mix(0.2, 1.0, worn) * mix(0.78, 1.0, uNight);', 'float str = vR.w * uK * mix(0.1, 1.0, smoothstep(uGo.x + 0.3, uGo.x - 0.3, vR.x)) * (1.0 + uGo.y * pow(max(fract(vR.x / uGo.z - uTime * 0.32), 0.0), 5.0)) + 0.0 * (breath + worn + sweep);'],
  ['uniform float uK;', 'uniform float uK; uniform vec3 uGo;'], ['said = step(0.2, hashS(vec2(wd + 40.0, row * 3.0 + lane))) * step(fract(at_ / 6.0), 0.5 + 0.5 * hashS(vec2(wd + 11.0, row + lane * 2.0)) + 0.05)', 'said = 1.0']];
export const ownLight = (k = 1, crest = 0, span = 30) => ({ uK: { value: k }, uGo: { value: new THREE.Vector3(1e4, crest, span) } });
function runedOwn(own) { const m = runed(), src = OWN.reduce((t, [a, b]) => t.replace(a, b), m.fragmentShader), q = new THREE.ShaderMaterial({ uniforms: { ...m.uniforms, ...own }, vertexShader: m.vertexShader, fragmentShader: src, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation }); return q; }
let RUNED = null;
function runed() {
  const c = GLOW.stone;
  return RUNED || (RUNED = new THREE.ShaderMaterial({
    uniforms: { ...U, ...RUNE_U, uCol: { value: new THREE.Vector3(c[0], c[1], c[2]) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
    vertexShader: 'attribute vec4 aR; attribute vec3 aQ; varying vec4 vR; varying vec3 vQ; varying vec3 vW; void main(){ vR = aR; vQ = aQ; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */`${HEAD}\n${FOG}
uniform sampler2D noiseTex; uniform float uK; uniform vec3 uCol; uniform float uNight; varying vec4 vR; varying vec3 vQ; varying vec3 vW;
${SIGNS}
float cut(vec2 g, float e, float lane, float seed){ vec2 c = floor(g), f = (fract(g) - vec2(0.12, 0.09)) / vec2(0.76, 0.82); return strokes(f, floor(hashS(c + lane * 3.7 + seed) * 24.0), e) * step(0.0, f.x) * step(f.x, 1.0) * step(0.0, f.y) * step(f.y, 1.0); }
void main(){
  float lane = floor(vQ.y + 0.5) /* (a hair off it in the middle of a face, and one sign was drawn as many) */, a = 0.0, k = 0.0, lip = 0.0, sweep = 0.0;
  if (vQ.x > 0.0) {
    /* rows of signs, each a little narrower than it is high; a run of them is a word, and there are gaps */
    float rows = max(1.0, floor(vR.z * 2.0 / vQ.x + 0.5)), high = vR.z * 2.0 / rows; vec2 g = vQ.z > 0.5 ? vec2(-vR.x / (high * 0.72), (vR.y / (vR.z * 2.0) + 0.5) * rows) : vec2((0.5 - vR.y / (vR.z * 2.0)) * max(1.0, floor(vR.z * 2.0 / (high * 0.72) + 0.5)), vR.x / high);
    float fw = max(fwidth(g.x), fwidth(g.y)), e = clamp(fw, 0.015, 0.4), row = vQ.z > 0.5 ? floor(g.y) : floor(g.x), at_ = vQ.z > 0.5 ? g.x : g.y, wd = floor(at_ / 6.0), said = step(0.2, hashS(vec2(wd + 40.0, row * 3.0 + lane))) * step(fract(at_ / 6.0), 0.5 + 0.5 * hashS(vec2(wd + 11.0, row + lane * 2.0)) + 0.05);
    float far = smoothstep(0.28, 0.85, fw), near_ = cut(g, e, lane, 0.0); k = mix(near_, 0.3, far) * mix(0.0, 1.0, said); lip = (1.0 - far) * max(cut(g + vec2(0.05, 0.05), e, lane, 0.0) - near_, 0.0) * said;
    a = k * 0.72; float len = at_ / 34.0 + hashS(vec2(row, lane)); sweep = smoothstep(0.9, 1.0, fract(len - uTime * 0.05)) ;
  } else { float w = fwidth(vR.y) / vR.z; k = min(1.0, 1.3 / (1.0 + w)); a = k * 0.6; k *= 0.7; sweep = smoothstep(0.88, 1.0, fract(vR.x / 60.0 - uTime * 0.05 + lane * 0.618)); }
  /* it is slow. Stone's light does not run or gather: it swells, all of a course together, as a thing breathes that is carrying something */
  float breath = 0.72 + 0.28 * sin(uTime * 0.32 + vW.y * 0.022 + lane * 0.4), worn = smoothstep(0.24, 0.42, texture2D(noiseTex, vW.xz * 0.011 + vW.y * 0.017).r);
  float str = vR.w * uK * breath * (0.75 + 0.9 * sweep) * mix(0.2, 1.0, worn) * mix(0.78, 1.0, uNight);
  vec3 col = uCol * k * str; col = applyFog(col, vW) - applyFog(vec3(0.0), vW) + applyFog(vec3(0.0), vW) * a; col += vec3(0.3, 0.33, 0.38) * lip * 0.5 * (1.0 - uNight);
  gl_FragColor = vec4(max(col, 0.0), a + lip * 0.3); }`,
  }));
}

/* the flames themselves, as they are seen from far off: three leaves crossed on each fire, all in one draw. (Near by the sparks of the game's own fires are among them) */
export function flames(list) {
  const p = [], q = [], ix = []; list.forEach((f, n) => { const h = 2.9 * f.r + 0.4, w = 1.05 * f.r + 0.15; for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI + n, c = Math.cos(a) * w, s = Math.sin(a) * w, b = p.length / 3; p.push(f.x - c, f.y - 0.25, f.z - s, f.x + c, f.y - 0.25, f.z + s, f.x + c, f.y + h, f.z + s, f.x - c, f.y + h, f.z - s); q.push(-1, 0, n + k * 0.37, 1, 0, n + k * 0.37, 1, 1, n + k * 0.37, -1, 1, n + k * 0.37); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 3)); g.setIndex(ix); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'attribute vec3 aQ; varying vec3 vQ; varying vec3 vW; void main(){ vQ = aQ; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`${HEAD}\n${FOG}
uniform sampler2D noiseTex; uniform float uNight; varying vec3 vQ; varying vec3 vW;
void main(){ float t = uTime * 0.9 + vQ.z * 3.1, y = vQ.y, a = texture2D(noiseTex, vec2(vQ.x * 0.13 + vQ.z * 0.31, y * 0.16 - t * 0.33)).r, b = texture2D(noiseTex, vec2(vQ.x * 0.29 - vQ.z * 0.2, y * 0.34 - t * 0.6)).g;
  float x = vQ.x + (a - 0.5) * 1.5 * y, wide = 0.78 * pow(max(1.0 - y, 0.0), 0.7) * (0.45 + 1.1 * b), k = smoothstep(wide, wide * 0.35, abs(x)) * smoothstep(0.0, 0.1, y) * smoothstep(1.0, 0.7, y);
  vec3 c = mix(vec3(1.5, 0.36, 0.05), vec3(2.6, 1.35, 0.4), smoothstep(0.35, 1.0, k * (1.25 - y))) * k * mix(0.8, 1.15, uNight); c = applyFog(c, vW) - applyFog(vec3(0.0), vW); gl_FragColor = vec4(max(c, 0.0), k * 0.55); }` }));
  m.name = 'mark:loch:flames'; m.matrixAutoUpdate = false; m.renderOrder = 7; return m;
}
