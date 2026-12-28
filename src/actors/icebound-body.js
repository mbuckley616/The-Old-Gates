/* global THREE */
// The body of the thing in the ice (Session 3840; actors/icebound.js is its mind). It is built once, and most of it is not seen until the end.
//   What one fights through the walls is two arms: each as long as a boat, jointed once, with a hand of four fingers that stand on their tips. What
// comes out behind them is what they belong to. Those two are its small ones, folded at its throat. It goes on two others, twice as long, that stand up over its back at
// the elbow; its back is a ridge of old ice, tall as trees; its head is long, low and blind, opens along the whole of its length, and has three feelers under it
// with which it finds what it cannot see. The rest of it drags.
//   It is one mesh on some hundred and thirty bones. Everything long in it is a `chain`: rings of skin about a line, each corner held by the two bones it lies between, laid out
// straight as it is built and put along any line at all after (`run`). All of it is in the ice's own numbers.
import { RIM, lambert } from '../render/shared.js';
import { ICE_U } from '../render/icewall.js';
import { fbm, lerp, rng, sat, smooth } from '../core/util.js';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0), _x = new V3(), _y = new V3(), _z = new V3(), _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _m = new THREE.Matrix4();
/* the arms: shoulder to elbow, elbow to wrist, how thick at the shoulder, the wrist; a finger's length */
export const ARM = { a: 5.4, b: 5.9, r0: 0.78, r1: 0.4, f: 1.65 }, GREAT = { a: 8.6, b: 10.4, r0: 1.35, r1: 0.72, f: 3.1 };
const AB = 9, FB = 3, SP = 15, FE = 6;   /* bones: along an arm, in a finger, down the back, in a feeler */
export const B = { arm: (i) => i * (AB + 4 * FB), fin: (i, k) => i * (AB + 4 * FB) + AB + k * FB, spine: 4 * (AB + 4 * FB) }; B.skull = B.spine + SP; B.jaw = B.skull + 1; B.feel = (i) => B.jaw + 1 + i * FE; export const BONES = B.feel(3);

class Skin {
  constructor() { this.P = []; this.C = []; this.I = []; this.W = []; this.S = []; this.G = []; this.rest = []; }
  put(x, y, z, c, a, b, w, g = 0) { this.P.push(x, y, z); this.C.push(c[0], c[1], c[2]); this.S.push(a, b, 0, 0); this.W.push(1 - w, w, 0, 0); this.G.push(g); return this.P.length / 3 - 1; }
  /* `n` bones from `b0`, `len` metres in all, laid along +z from O; `r(u, a)`: how far out the skin is at u along it (0 to 1) and a round it (0 the top); `col(u, a, out)` */
  chain(b0, n, len, O, r, col, sides = 12, per = 3) {
    const step = len / n; for (let i = 0; i < n; i++) this.rest[b0 + i] = new V3(O[0], O[1], O[2] + i * step); const K = n * per, rows = [], c = [0, 0, 0];
    for (let k = 0; k <= K; k++) { const u = k / K, z = u * len, i = Math.min(n - 1, Math.floor(u * n)), f = u * n - i, w = f > 0.5 ? (f - 0.5) : 0, back = f < 0.5 ? 0.5 - f : 0, row = []; for (let j = 0; j < sides; j++) { const a = j / sides * 6.2832, [q, h] = r(u, a); col(u, a, c); const x = O[0] + Math.sin(a) * q, y = O[1] + Math.cos(a) * q * h; row.push(back && i > 0 ? this.put(x, y, O[2] + z, c, b0 + i, b0 + i - 1, back) : this.put(x, y, O[2] + z, c, b0 + i, Math.min(b0 + n - 1, b0 + i + 1), i < n - 1 ? w : 0)); } rows.push(row); }
    for (let k = 0; k < K; k++) for (let j = 0; j < sides; j++) { const a = rows[k][j], b = rows[k][(j + 1) % sides], e = rows[k + 1][j], f = rows[k + 1][(j + 1) % sides]; this.I.push(a, b, e, b, f, e); }
    col(0, 0, c); const s = this.put(O[0], O[1], O[2], c, b0, b0, 0); col(1, 0, c); const t = this.put(O[0], O[1], O[2] + len, c, b0 + n - 1, b0 + n - 1, 0); for (let j = 0; j < sides; j++) this.I.push(rows[0][(j + 1) % sides], rows[0][j], s, rows[K][j], rows[K][(j + 1) % sides], t);
  }
  /* a blade of ice or horn standing on one bone: from a place in that bone's rest, along d */
  spike(b, x, y, z, dx, dy, dz, w, c0, c1, R, n = 5, g = 0) { const l = Math.hypot(dx, dy, dz), a = _a.set(dx / l, dy / l, dz / l), u = _b.set(Math.abs(a.y) > 0.8 ? 1 : 0, Math.abs(a.y) > 0.8 ? 0 : 1, 0).cross(a).normalize(), v = _c.crossVectors(a, u), rings = []; const bend = [(R() - 0.5) * 0.12 * l, (R() - 0.5) * 0.12 * l]; for (let k = 0; k < 3; k++) { const t = [0, 0.45, 0.8][k], r = w * [1, 0.72, 0.36][k], o = Math.sin(t * 3) , row = []; for (let i = 0; i < n; i++) { const q = i / n * 6.2832 + k * 0.25, e = r * (0.75 + 0.5 * R()), cc = Math.cos(q) * e + bend[0] * o * 0.4, ss = Math.sin(q) * e + bend[1] * o * 0.4, col = [0, 1, 2].map((j) => lerp(c0[j], c1[j], t)); row.push(this.put(x + dx * t + u.x * cc + v.x * ss, y + dy * t + u.y * cc + v.y * ss, z + dz * t + u.z * cc + v.z * ss, col, b, b, 0, g * (0.3 + 0.7 * t))); } rings.push(row); } const t = this.put(x + dx, y + dy, z + dz, c1, b, b, 0, g); for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const p = rings[k][i], q = rings[k][(i + 1) % n], r = rings[k + 1][i], s = rings[k + 1][(i + 1) % n]; this.I.push(p, q, r, q, s, r); } for (let i = 0; i < n; i++) this.I.push(rings[2][i], rings[2][(i + 1) % n], t); }
  /* a shell of rings in one bone: rows of [z, half width, top, bottom] */
  shell(b, O, rows, col, sides = 16, sq = 1) { const R = [], c = [0, 0, 0], K = rows.length; rows.forEach(([z, w, t, d], k) => { const row = []; for (let j = 0; j < sides; j++) { const a = j / sides * 6.2832, s = Math.sin(a), e = Math.cos(a), n = 0.09 * (fbm(z * 1.3 + s * 2, e * 2.2 + z, 2, 41) - 0.5) * 2; col(k / (K - 1), a, c); row.push(this.put(O[0] + Math.sign(s) * Math.abs(s) ** sq * w * (1 + n), O[1] + (e > 0 ? e * t : e * d) * (1 + n) , O[2] + z, c, b, b, 0)); } R.push(row); }); for (let k = 0; k < K - 1; k++) for (let j = 0; j < sides; j++) { const p = R[k][j], q = R[k][(j + 1) % sides], r = R[k + 1][j], s = R[k + 1][(j + 1) % sides]; this.I.push(p, q, r, q, s, r); } for (const [k, f] of [[0, 1], [K - 1, 0]]) { const [z, , t, d] = rows[k]; col(k / (K - 1), 0, c); const m = this.put(O[0], O[1] + (t - d) / 2, O[2] + z, c, b, b, 0); for (let j = 0; j < sides; j++) f ? this.I.push(R[k][(j + 1) % sides], R[k][j], m) : this.I.push(R[k][j], R[k][(j + 1) % sides], m); } }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.S, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.W, 4)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(this.G, 1)); g.setIndex(this.I); g.computeVertexNormals(); return g; }
}
/* its colours: drowned skin, nearly black; rime where it is oldest; horn; ice */
const HIDE = [0.016, 0.028, 0.034], PALE = [0.10, 0.15, 0.165], RIME = [0.42, 0.53, 0.58], HORN = [0.17, 0.20, 0.20], GLASS = [0.30, 0.52, 0.62], TIP = [0.72, 0.86, 0.92], GUM = [0.045, 0.02, 0.03];
const mixC = (o, a, b, k) => { for (let i = 0; i < 3; i++) o[i] = lerp(a[i], b[i], k); return o; };
export const HEAD = { up: 1.05, back: 2.2, long: 7.4 };   /* from the skull's bone to the tip of its snout */
function shape() {
  const S = new Skin(), R = rng('icebound');
  for (let i = 0; i < 4; i++) {
    const G = i < 2 ? ARM : GREAT, big = i > 1, b0 = B.arm(i), O = [i * 30, 0, 0], L = G.a + G.b, el = G.a / L, side = i % 2 ? -1 : 1;
    S.chain(b0, AB, L, O, (u, a) => { const j = Math.exp(-(((u - el) / 0.055) ** 2)), w = Math.exp(-(((u - 1) / 0.05) ** 2)), m = 0.26 * Math.sin(sat(u / el) * Math.PI) + 0.30 * Math.sin(sat((u - el) / (1 - el)) * Math.PI) * (1 - 0.6 * u), n = fbm(u * 26, Math.cos(a) * 1.4 + 3 + i, 3, 17) - 0.5, cord = 0.10 * Math.abs(Math.sin(a * 2.5 + u * 5)); return [lerp(G.r0, G.r1, u ** 0.8) * (0.76 + m + 0.42 * j + 0.35 * w + n * 0.32 + cord), 1.12 + 0.25 * j]; },
      (u, a, o) => { const top = Math.cos(a), n = fbm(u * 18, a * 1.3, 2, 5); mixC(o, HIDE, PALE, sat(0.18 + 0.5 * n * (0.4 + 0.6 * u))); mixC(o, o, RIME, smooth(0.35, 0.95, top + (n - 0.5) * 1.1) * 0.55); }, 14, 4);
    /* ice stands out of the back of it, below the elbow most, like the fringe of a wing */
    const n = big ? 26 : 17; for (let k = 0; k < n; k++) { const u = lerp(0.12, 0.93, (k + R() * 0.6) / n), z = u * L, bn = b0 + Math.min(AB - 1, Math.floor(u * AB)), r = lerp(G.r0, G.r1, u) * 0.85, a = (R() - 0.5) * 1.5, l = (big ? 1.5 : 0.8) * (0.5 + R() * 1.1) * (0.5 + Math.exp(-(((u - el - 0.12) / 0.25) ** 2))); S.spike(bn, O[0] + Math.sin(a) * r, Math.cos(a) * r * 0.9, z, Math.sin(a) * l * 0.7, Math.cos(a) * l, -l * (0.6 + R() * 0.5), (big ? 0.26 : 0.14) * (0.7 + R() * 0.6), GLASS, TIP, R, 5, 0.5); }
    for (let k = 0; k < 4; k++) { const f0 = B.fin(i, k), fo = [i * 30 + 6 + k * 3, 0, 0], fl = G.f * [0.92, 1.12, 1.06, 0.84][k], fr = G.r1 * 0.42;
      S.chain(f0, FB, fl, fo, (u, a) => { const kn = Math.exp(-(((u - 0.34) / 0.07) ** 2)) + Math.exp(-(((u - 0.68) / 0.06) ** 2)); return [fr * (1.05 - 0.62 * u + 0.34 * kn) * (1 + 0.1 * Math.sin(a * 3 + u * 9)), 1.1]; }, (u, a, o) => { mixC(o, HIDE, PALE, 0.35 + 0.5 * u); mixC(o, o, RIME, smooth(0.3, 1, Math.cos(a)) * 0.4); }, 8, 3);
      S.spike(f0 + FB - 1, fo[0], 0, fl * 0.93, 0, -0.16 * fl, fl * 0.42, fr * 0.72, HORN, TIP, R, 6, 0.35); S.spike(f0, fo[0], fr * 0.6, fl * 0.3, 0, fl * 0.2, -fl * 0.12, fr * 0.5, GLASS, TIP, R, 4, 0.4); }
    void side;
  }
  /* the back: from the end that drags to the neck. Thick as a boat where its great arms are set */
  const L = 27, O = [150, 0, 0], thick = (u) => 0.35 + 2.75 * smooth(0, 0.62, u) ** 1.2 - 1.75 * smooth(0.68, 0.98, u);
  S.chain(B.spine, SP, L, O, (u, a) => { const n = fbm(u * 22, Math.cos(a) * 2 + 9, 3, 23) - 0.5, rib = 0.09 * Math.sin(u * 95) * smooth(0.35, 0.5, u) * smooth(0.9, 0.75, u) * sat(1.2 - Math.abs(Math.cos(a) + 0.2)); return [thick(u) * (0.94 + n * 0.34 + rib), Math.cos(a) > 0 ? 1.12 : 0.86]; }, (u, a, o) => { const n = fbm(u * 20, a * 1.6, 3, 9), top = Math.cos(a); mixC(o, HIDE, PALE, sat(n * 0.75 + (top < -0.3 ? 0.3 : 0))); mixC(o, o, RIME, smooth(0.1, 0.9, top + (n - 0.5) * 1.3) * 0.75); }, 22, 4);
  /* what stands on it */
  for (let k = 0; k < 92; k++) { const u = lerp(0.1, 0.93, R() ** 0.8), bn = B.spine + Math.min(SP - 1, Math.floor(u * SP)), a = (R() - 0.5) * 2.1, r = thick(u) * 0.86, mid = Math.exp(-(((u - 0.6) / 0.2) ** 2)), l = (0.5 + 4.6 * mid * (1 - Math.abs(a) * 0.55)) * (0.4 + R() * 0.75); S.spike(bn, O[0] + Math.sin(a) * r, Math.cos(a) * r, u * L, Math.sin(a) * l * 0.8, Math.cos(a) * l, -l * (0.25 + 0.45 * R()), 0.14 + l * 0.1 * (0.6 + R() * 0.7), [0.10, 0.24, 0.32], TIP, R, 6, 1); }
  /* its head: a long blind wedge, and the under half that falls away from it */
  const H = [220, 0, 0], sk = S.rest[B.skull] = new V3(...H), jw = S.rest[B.jaw] = new V3(H[0] + 20, 0, 0); void sk; const bone = (u, a, o) => { const n = fbm(u * 9, a * 1.7, 3, 31); mixC(o, [0.13, 0.16, 0.165], RIME, sat(n * 0.8 + 0.3 * Math.cos(a))); mixC(o, o, HIDE, smooth(0.35, 0.7, 1 - n) * 0.6 + (Math.cos(a) < -0.55 ? 0.35 : 0)); };
  S.shell(B.skull, H, [[-2.2, 0.7, 0.9, 0.7], [-1.4, 1.35, 1.35, 0.8], [-0.3, 1.8, 1.45, 0.62], [0.8, 1.72, 1.22, 0.5], [1.9, 1.35, 1.0, 0.42], [3.0, 1.1, 0.86, 0.38], [4.1, 0.98, 0.78, 0.34], [5.2, 0.94, 0.66, 0.3], [6.3, 0.8, 0.5, 0.26], [7.1, 0.5, 0.3, 0.18], [7.4, 0.2, 0.12, 0.1]], bone, 20, 0.85);
  for (const s of [1, -1]) { /* no eyes: a row of pits, from the nose to where an ear would be, with a light far in */ for (let k = 0; k < 7; k++) { const z = 6.2 - k * 0.86, w = lerp(0.78, 1.7, k / 6), y = 0.12 + 0.05 * k; S.spike(B.skull, H[0] + s * w * 0.93, y, z, s * 0.07, 0.02, -0.03, 0.11 + 0.012 * k, [0.004, 0.008, 0.01], [0.05, 0.22, 0.30], R, 7, 0); }
    /* horns of ice, swept back from behind it, one longer than the next, and on one side one is broken off */ [[0.5, 1.15, -0.9, 0.5, 2.0, -3.6, 0.36], [1.0, 0.95, -1.1, 1.5, 1.4, -4.4, 0.42], [1.4, 0.5, -1.0, 2.4, 0.5, -3.7, 0.36], [1.55, 0.05, -0.8, 2.1, -0.5, -2.5, 0.28]].forEach(([x, y, z, dx, dy, dz, w], k) => { const q = s < 0 && k === 1 ? 0.35 : 1; S.spike(B.skull, H[0] + s * x, y, z, s * dx * q, dy * q, dz * q, w, [0.10, 0.22, 0.28], TIP, R, 7, 1); });
    /* its teeth: long ice, every way, and none in a row */ for (let k = 0; k < 15; k++) { const u = (k + R() * 0.7) / 15, z = lerp(6.9, 0.6, u), w = lerp(0.42, 1.5, u ** 0.8) * 0.82, l = 0.35 + 0.75 * R() * (1 - 0.4 * u); S.spike(B.skull, H[0] + s * w, -0.24 - 0.12 * u, z, s * 0.1 * (R() - 0.2), -l, 0.2 * (R() - 0.3), 0.07 + 0.05 * R(), GLASS, TIP, R, 5, 0.8); S.spike(B.jaw, H[0] + 20 + s * w * 0.92, 0.1, z - 0.25, s * 0.12 * (R() - 0.2), l * 0.95, 0.25 * (R() - 0.2), 0.07 + 0.05 * R(), GLASS, TIP, R, 5, 0.8); } }
  const J = [H[0] + 20, 0, 0]; void jw; S.shell(B.jaw, J, [[-0.6, 1.3, 0.3, 0.7], [0.4, 1.6, 0.2, 0.75], [1.6, 1.25, 0.16, 0.62], [3.0, 1.0, 0.14, 0.5], [4.6, 0.85, 0.14, 0.42], [6.0, 0.66, 0.12, 0.32], [6.8, 0.3, 0.08, 0.16]], (u, a, o) => { if (Math.cos(a) > 0.1) mixC(o, GUM, HIDE, 0.4); else bone(u, a, o); }, 16, 0.85);
  for (let i = 0; i < 3; i++) S.chain(B.feel(i), FE, [6.2, 7.4, 5.6][i], [250 + i * 3, 0, 0], (u, a) => [0.17 * (1 - 0.78 * u) * (1 + 0.16 * Math.sin(u * 60)) + 0.12 * Math.exp(-(((u - 0.97) / 0.03) ** 2)), 1], (u, a, o) => { mixC(o, HIDE, PALE, 0.3 + 0.7 * u); }, 7, 5);
  return S;
}
let made = null;
function material() {
  const u = { flash: { value: 0 }, uFrost: { value: 0 }, uHurt: { value: 0 }, hit: { value: new V3(0, -999, 0) }, uThroat: { value: 0 } };
  const m = lambert({ vertexColors: true }, { key: 'icebound', uniforms: { ...ICE_U, uFlash: u.flash, uFrost: u.uFrost, uHurt: u.uHurt, uHit: u.hit, uThroat: u.uThroat }, vpars: 'attribute float aGlow; varying float vGlow; varying vec3 vR;', vmain: 'vGlow = aGlow; vR = position;',
    fpars: '#define RIM_K 0.24\nuniform sampler2D noiseTex; uniform float uFlash; uniform float uFrost; uniform float uHurt; uniform vec3 uHit; uniform float uThroat; uniform vec3 uThru; uniform vec3 uOver; varying float vGlow; varying vec3 vR; float fr_;',
    fcolor: 'float g_ = texture2D(noiseTex, vR.zy * 0.21 + vR.x * 0.13).r, h_ = texture2D(noiseTex, vR.zx * 0.9 + vR.y * 0.3).g; diffuseColor.rgb *= 0.5 + 0.95 * g_ * (0.6 + 0.8 * h_); { float a_ = abs(texture2D(noiseTex, vR.xz * vec2(0.33, 0.12) + vR.y * 0.09).r - 0.5), b_ = abs(texture2D(noiseTex, vR.yz * vec2(0.42, 0.16) + 0.37).g - 0.5); diffuseColor.rgb *= mix(1.0, 0.28 + 0.72 * smoothstep(0.004, 0.04, a_) * (0.45 + 0.55 * smoothstep(0.004, 0.05, b_)), 1.0 - vGlow); } fr_ = smoothstep(0.0, 0.25, uFrost * 1.3 - g_); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.31, 0.38), fr_);',
    fnormal: '{ vec3 b_ = texture2D(noiseTex, vR.zy * 0.42 + vR.x * 0.31).rgb - 0.5, d_ = texture2D(noiseTex, vR.zx * 1.35 + vR.y * 0.8).rgb - 0.5; normal = normalize(normal + (b_ * 0.9 + d_ * 0.8) * (1.0 - vGlow * 0.8)); }',
    flight: RIM + `{ vec3 V_ = normalize(vViewPosition); float r_ = pow(max(1.0 - abs(dot(normal, V_)), 0.0), 2.0);
      outgoingLight += (uThru * vec3(0.16, 0.40, 0.50) + uOver * vec3(0.10, 0.24, 0.30)) * vGlow * (0.30 + 0.8 * r_) * (0.6 + 0.6 * g_);   /* the light goes through the ice on it */
      outgoingLight += uOver * vec3(0.02, 0.045, 0.055) * (0.5 + 0.5 * normal.y);
      float k_ = 1.0 - smoothstep(0.0, 0.09, abs(texture2D(noiseTex, vR.zy * 0.10 + vR.x * 0.07).r - 0.5)); outgoingLight += vec3(0.10, 0.62, 0.85) * k_ * k_ * uHurt * (1.0 - vGlow) * 0.2;
      outgoingLight += vec3(0.35, 0.85, 1.0) * uFlash * 1.6 * exp(-dot(vWPos - uHit, vWPos - uHit) * 0.7); outgoingLight += (uThru * 0.10 + uOver * 0.2) * fr_; }` });
  m.userData = { ...m.userData, ...u }; return m;
}
/* the whole of it. `at[i]`: where bone i is; a part with nothing to do is drawn in to nothing (`off`) */
export class Body {
  constructor() {
    if (!made) { const s = shape(); made = { g: s.geometry(), rest: s.rest }; } this.rest = made.rest; const bones = [], inv = []; for (let i = 0; i < BONES; i++) { const b = new THREE.Bone(), r = made.rest[i]; b.matrixAutoUpdate = false; bones.push(b); inv.push(new THREE.Matrix4().makeTranslation(-r.x, -r.y, -r.z)); }
    this.mat = material(); this.mesh = new THREE.SkinnedMesh(made.g.clone(), this.mat); this.mesh.name = 'icebound'; this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = false; for (const b of bones) this.mesh.add(b); this.root = new THREE.Group(); this.root.add(this.mesh); this.mesh.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4()); this.bones = bones; this.u = this.mat.userData;
    this.line = Array.from({ length: 4 }, () => Array.from({ length: AB + 1 }, () => new V3())); this.hand = Array.from({ length: 4 }, () => new V3()); this.back = Array.from({ length: SP + 1 }, () => new V3()); this.skull = new V3(); this.snout = new V3(); this.mouth = new V3(); this.tips = Array.from({ length: 3 }, () => new V3()); for (let i = 0; i < BONES; i++) this.off(i);
  }
  off(i, n = 1) { for (let k = 0; k < n; k++) this.bones[i + k].matrix.makeScale(1e-4, 1e-4, 1e-4).setPosition(0, -60, 0); }
  /* one bone at p, looking along d, its top toward `up` */
  set(i, p, d, up, s = 1) { _z.copy(d).normalize(); _x.crossVectors(up, _z); if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0); _x.normalize(); _y.crossVectors(_z, _x); this.bones[i].matrix.makeBasis(_x, _y, _z).scale(_d.setScalar(s)).setPosition(p); }
  /* bones laid along a line of n + 1 points */
  run(b0, n, pts, up, s = 1, len = 0) { for (let k = 0; k < n; k++) { _a.subVectors(pts[k + 1], pts[k]); const l = _a.length() || 1e-3; this.set(b0 + k, pts[k], _a, up, s); if (len) { const st = l / (len / n); const e = this.bones[b0 + k].matrix.elements; e[8] *= st / s; e[9] *= st / s; e[10] *= st / s; } } }
  /* an arm from the shoulder S to the hand H, its elbow toward `pole`; `flat` 0 a fist drawn in, 1 a hand set down with its fingers wide; `face`: the way the hand points along the floor */
  arm(i, S, H, pole, flat, face, s = 1) {
    if (s < 0.02) { this.off(B.arm(i), AB + 4 * FB); this.line[i].forEach((p) => p.set(0, -60, 0)); this.hand[i].set(0, -60, 0); return; }
    const G = i < 2 ? ARM : GREAT, L = this.line[i], la = G.a * s, lb = G.b * s; _a.subVectors(H, S); let d = _a.length() || 1e-3; const far = d > (la + lb) * 0.995 ? d / ((la + lb) * 0.995) : 1, A = la * far, C = lb * far; _a.multiplyScalar(1 / d); const x = Math.min(A, Math.max(-A, (d * d + A * A - C * C) / (2 * d))), h = Math.sqrt(Math.max(0, A * A - x * x)); _b.copy(pole).addScaledVector(_a, -pole.dot(_a)); if (_b.lengthSq() < 1e-6) _b.set(0, 1, 0); _b.normalize(); const E = _c.copy(S).addScaledVector(_a, x).addScaledVector(_b, h), ue = A / (A + C);
    const at = (u, o) => (u < ue ? o.lerpVectors(S, E, u / ue) : o.lerpVectors(E, H, (u - ue) / (1 - ue))), P = new V3(), Q = new V3(); for (let k = 0; k <= AB; k++) { const u = k / AB, w = Math.min(0.07, u, 1 - u); at(u, P); at(u - w, Q); L[k].copy(P).add(Q); at(u + w, Q); L[k].add(Q).multiplyScalar(1 / 3); }
    const up = new V3().copy(_b); this.run(B.arm(i), AB, L, up, s, G.a + G.b); this.hand[i].copy(H);
    /* four fingers about the way the hand points: up over the knuckle, and down onto their tips */
    const f = new V3().copy(face), n = new V3(), e = new V3().subVectors(L[AB], L[AB - 1]).normalize(), pts = [new V3(), new V3(), new V3(), new V3()]; for (let k = 0; k < 4; k++) { const a = [-0.95, -0.32, 0.32, 0.95][k] * lerp(0.35, 1, flat), l = G.f * s * [0.92, 1.12, 1.06, 0.84][k]; n.copy(f).applyAxisAngle(UP, a); n.lerp(e, 1 - flat).normalize(); const u = lerp(-0.12, 0.42, flat), dn = lerp(-0.55, -0.42, flat); pts[0].copy(H).addScaledVector(n, G.r1 * s * 0.3); pts[1].copy(pts[0]).addScaledVector(n, l * lerp(0.26, 0.34, flat)); pts[1].y += l * u * 0.7; pts[2].copy(pts[1]).addScaledVector(n, l * lerp(0.1, 0.32, flat)); pts[2].y += l * lerp(-0.3, 0.02, flat); pts[3].copy(pts[2]).addScaledVector(n, l * lerp(-0.12, 0.26, flat)); pts[3].y += l * dn * 0.75; this.run(B.fin(i, k), FB, pts, UP, s); }
  }
  /* the back along a line of SP + 1 points, the last the neck's end */
  spine(pts, s = 1) { for (let k = 0; k <= SP; k++) this.back[k].copy(pts[k]); this.run(B.spine, SP, pts, UP, s, 27); }
  /* the head: where its bone is, the way it points, its top, and how wide it is open (radians) */
  head(p, d, up, gape, s = 1) { this.set(B.skull, p, d, up, s); this.skull.copy(p); this.snout.copy(p).addScaledVector(_z, 7.2 * s); const M = this.bones[B.skull].matrix; _m.makeRotationX(gape).setPosition(0, -0.55, 0.1); this.bones[B.jaw].matrix.copy(M).multiply(_m); this.mouth.set(0, -0.6, 3.4).applyMatrix4(M); }
  /* the feelers under it: from the jaw to three places they grope for */
  feelers(to, t, s = 1) { const M = this.bones[B.jaw].matrix, pts = Array.from({ length: FE + 1 }, () => new V3()), q = new V3(); for (let i = 0; i < 3; i++) { _a.set([-0.45, 0.05, 0.5][i], -0.5, [4.6, 5.6, 3.8][i]).applyMatrix4(M); q.copy(this.tips[i]); for (let k = 0; k <= FE; k++) { const u = k / FE; pts[k].lerpVectors(_a, to[i], u); pts[k].y -= Math.sin(u * Math.PI) * 0.7 - 0.12 * Math.sin(t * 2.3 + u * 7 + i * 2) * u; pts[k].x += 0.22 * Math.sin(t * 1.7 + u * 6 + i) * u; } this.tips[i].copy(to[i]); this.run(B.feel(i), FE, pts, UP, s, [6.2, 7.4, 5.6][i]); } }
  noTrunk() { this.off(B.spine, SP + 2 + 3 * FE); this.skull.set(0, -60, 0); }
  dispose() { this.mesh.geometry.dispose(); this.mat.dispose(); this.mesh.skeleton.dispose(); }
}
export const SPN = SP, ARMN = AB;
