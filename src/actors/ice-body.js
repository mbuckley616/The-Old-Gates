/* global THREE */
// The body of the ice creature (Session 3592; actors/ice.js has what it is and how it fights): how ice is drawn, its
// two shapes, and how each of them moves. Nothing here decides anything.
//
// HOW ICE IS DRAWN. Every piece is cut twice on the same bones: an outer skin of clear ice with flat faces, seen
// through where it faces you and bright where it turns away, with the sky and the sun in it, white along its cut
// edges, and veins and cloud lying at two depths under the face; and inside it a smaller, milky core that is solid. So
// there is something in it to look into. What glows is only at the seams (the canon's rule for what a gate makes): the
// joints, the heart, and the light behind the face. A piece that is being broken off whitens with cracks (`uHurt`).
//
// THE TWO SHAPES. The folk of this country have a word for a thing in the water that is a horse until it is a man, and
// a gate makes what the folk nearest it have words for (docs/lore_canon.md). So: a gaunt horse of ice, with a third
// foreleg out of its left shoulder folded over like a mantis's and ending in a blade; and when that is broken, a man
// three metres tall who still has the horse's legs, hooves and tail, no face, a lance where one forearm should be and
// a slab where the other should.
import { G } from '../game/ctx.js';
import { patch, bothSides } from '../render/shared.js';
import { makeSkeleton } from './rig.js';
import { clamp, damp, angDelta, smooth, sat, lerp, rng, TAU } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3();
export const COLD = [0.42, 1.5, 2.3], PALE = [1.3, 1.9, 2.3];

// ---- the material
/* IT COMES UP OUT OF WATER (Session 3967). `uForm`: the floor's height, how many metres of the body are still under it, how high it has frozen, and how much
   of this there is at all (0: none, and nothing below is asked); `uFormAt`: the middle of it. What is under the floor lies spread in the pool, what is over it is
   water that keeps the body's shape, and below the frost's line it is the body as it always is. Nothing here decides anything */
const RISE_V = /* glsl */`
if (uForm.w > 0.0) {
  vec3 q_ = vWPos; vec2 o_ = q_.xz - uFormAt; float y_ = q_.y - uForm.x - uForm.y, up_ = max(y_, 0.0), dp_ = max(-y_, 0.0), wt_ = uForm.w * smoothstep(uForm.z - 0.2, uForm.z + 0.2, up_), f_ = clamp(uForm.y / 2.4, 0.0, 1.0), an_ = atan(o_.y, o_.x);
  q_ += normalize(mat3(modelMatrix) * objectNormal) * 0.035 * wt_; o_ = q_.xz - uFormAt; vec2 d_ = o_ / max(length(o_), 1e-3);
  o_ *= 1.0 - 0.42 * wt_ * f_ * exp(-up_ * 0.6); o_ += d_ * wt_ * (exp(-up_ * 4.5) * 0.34 * smoothstep(0.0, 0.35, f_) + min(dp_, 1.3) * 0.5 * (1.0 + 0.3 * sin(an_ * 3.0 + 1.0) + 0.2 * sin(an_ * 5.0 + 4.0)));
  o_ += vec2(sin(uTime * 9.0 + up_ * 6.0 + o_.y * 3.0), cos(uTime * 8.0 + up_ * 7.0 + o_.x * 3.0)) * 0.04 * wt_;
  q_ = vec3(uFormAt.x + o_.x, uForm.x + mix(q_.y - uForm.x, up_ + 0.05 * exp(-dp_ * 2.0) * step(0.001, dp_), wt_), uFormAt.y + o_.y);
  vWPos = q_; mvPosition = viewMatrix * vec4(q_, 1.0); vViewPosition = -mvPosition.xyz; gl_Position = projectionMatrix * mvPosition;
}
`;
const RISE_F = /* glsl */`
if (uForm.w > 0.0) {
  float hF = vWPos.y - uForm.x, wat = uForm.w * smoothstep(-0.07, 0.07, hF - uForm.z + (iceN(vOP * 2.3).x - 0.5) * 0.5);
  vec3 lt = outgoingLight0 / max(diffuseColor.rgb, vec3(0.05)), wv = normalize(vWPos - cameraPosition), wn = inverseTransformDirection(normalize(normal), viewMatrix); vec2 rd = vWPos.xz - uFormAt;
  float n1 = texture2D(noiseTex, vec2(vOP.x * 0.5 + vOP.z * 0.37, hF * 0.22 + uTime * 0.42)).r, n2 = texture2D(noiseTex, vec2(vOP.z * 0.9 - vOP.x * 0.6, hF * 0.4 + uTime * 0.7)).g;
  vec3 nw = normalize(wn * 0.5 + vec3(rd.x, 0.3, rd.y) / max(length(rd), 0.25) * 0.5 + (vec3(n1, n2, 1.0 - n1) - 0.5) * 1.5); if (dot(nw, wv) > 0.0) nw = -nw;
  float fr = pow(max(1.0 - max(dot(nw, -wv), 0.0), 0.0), 2.4), run = smoothstep(0.6, 0.8, n1 * 0.6 + n2 * 0.4), hi_ = pow(max(reflect(wv, nw).y, 0.0), 7.0);
  vec3 wc = lt * (vec3(0.03, 0.11, 0.14) + vec3(0.62, 0.86, 0.92) * (0.9 * fr + 0.8 * run + 0.9 * hi_)) + vec3(0.004, 0.018, 0.024) + vec3(0.03, 0.075, 0.085) * (fr + run);
  outgoingLight = mix(outgoingLight, wc, wat); diffuseColor.a = mix(diffuseColor.a, clamp(0.86 + fr * 0.2 + run * 0.2, 0.0, 1.0), wat);
  /* the frost's own line, as it goes up */
  float ln = uForm.w * exp(-abs(hF - uForm.z + (iceN(vOP * 2.3).x - 0.5) * 0.5) * 9.0) * step(0.0, uForm.z); outgoingLight += (lt * vec3(0.8, 0.95, 1.0) * 0.8 + vec3(0.03, 0.10, 0.14)) * ln; diffuseColor.a = max(diffuseColor.a, ln);
}
`;
const RISE_P = 'uniform vec4 uForm; uniform vec2 uFormAt;\n';
const V_PARS = 'attribute vec3 aEdge; attribute float aPart; varying vec3 vEdge; varying vec3 vOP; varying float vHurt; uniform float uHurt[3];';
const V_MAIN = 'vEdge = aEdge; vOP = position; vHurt = aPart < -0.5 ? 0.0 : aPart < 0.5 ? uHurt[0] : aPart < 1.5 ? uHurt[1] : uHurt[2];';
const F_PARS = /* glsl */`
varying vec3 vEdge; varying vec3 vOP; varying float vHurt;
uniform sampler2D noiseTex; uniform float uFlash; uniform vec3 uGlow; uniform float uBody; uniform float uWhite;
vec4 iceN(vec3 p){ return texture2D(noiseTex, p.xy * 0.31 + p.z * vec2(0.17, 0.23)); }
float vein(float n, float w){ return 1.0 - smoothstep(0.0, w, abs(n - 0.5)); }
`;
const SHELL = /* glsl */`
{
  vec3 Nn = normalize(normal), Vv = normalize(vViewPosition); float nv = clamp(dot(Nn, Vv), 0.0, 1.0);
  vec3 lit = outgoingLight / max(diffuseColor.rgb, vec3(0.05));
  vec3 wV = normalize(vWPos - cameraPosition), wN = inverseTransformDirection(Nn, viewMatrix), R = reflect(wV, wN);
  float open_ = 1.0 - gloomAt(vWPos, wN.y), fres = pow(max(1.0 - nv, 0.0), 2.2);
  /* the sky in its face, and the sun */
  vec3 sky = mix(uSkyColor * 0.16, uSkyColor * 0.9 + 0.12 * lit, smoothstep(-0.35, 0.6, R.y));
  vec3 refl = sky * (0.10 + 0.8 * fres) * open_ + uSunColor * pow(max(dot(R, uSunDir), 0.0), 70.0) * 1.6 * open_;
  /* what lies under the face: cloud, and veins at two depths */
  vec3 q = vOP - wV * 0.05 / max(nv, 0.35), q2 = vOP - wV * 0.13 / max(nv, 0.35);
  vec4 n1 = iceN(q * 2.3), n2 = iceN(q2 * 1.4 + 0.37);
  float cloud = smoothstep(0.5, 0.86, n2.y * 0.6 + n1.z * 0.4), veins = vein(n1.x, 0.022) * 0.5 + vein(n2.x, 0.03) * 0.28;
  /* the cut edges, in metres, and no finer than the picture can hold */
  float e = min(min(vEdge.x, vEdge.y), vEdge.z), fw = fwidth(e) + 1e-5, ew = 0.0055;
  float edge = (1.0 - smoothstep(ew, ew + fw * 1.4, e)) * clamp(ew * 2.2 / fw, 0.0, 1.0);
  /* an edge is not a line drawn round a face: it is worn in places, and it is bright where it turns the light */
  edge *= smoothstep(0.32, 0.7, iceN(vOP * 1.7 + 0.11).z) * (0.35 + 0.9 * max(dot(wN, uSunDir), 0.0) * open_ + 0.5 * fres);
  /* cracked: white starring that spreads as a piece gives */
  float cr = 0.0; if (vHurt > 0.01 || uWhite > 0.01) { vec4 n3 = iceN(vOP * 6.1); float h = max(vHurt, uWhite); cr = clamp(vein(n3.x, 0.05 + 0.1 * h) + vein(n3.y, 0.03 + 0.12 * h), 0.0, 1.0) * smoothstep(0.0, 0.5, h) + 0.45 * h * h; }
  vec3 inner = lit * mix(vec3(0.34, 0.52, 0.58), vec3(0.78, 0.88, 0.92), cloud);
  float soft = clamp(0.38 + cloud * 0.45, 0.0, 1.0);
  outgoingLight = inner * soft + refl + lit * vec3(0.8, 0.95, 1.0) * (edge * 0.75 + veins * 0.35 + cr * 0.8) + uGlow * (0.25 + 0.75 * edge + veins);
  diffuseColor.a = clamp(max(uBody, 0.30 + 0.55 * fres + cloud * 0.4 + edge * 0.5 + veins * 0.25 + cr * 0.6), 0.0, 1.0);
  outgoingLight = mix(outgoingLight, vec3(1.5, 1.9, 2.1), uFlash * 0.28);
}
`;
const CORE = /* glsl */`
{
  vec3 Nn = normalize(normal), Vv = normalize(vViewPosition); float nv = clamp(dot(Nn, Vv), 0.0, 1.0);
  vec3 lit = outgoingLight / max(diffuseColor.rgb, vec3(0.05)); vec4 n1 = iceN(vOP * 2.9);
  outgoingLight *= 0.78 + 0.4 * n1.y; outgoingLight += lit * vec3(0.10, 0.24, 0.30) * (1.0 - nv) + lit * 0.25 * vein(n1.x, 0.03);
  outgoingLight += uGlow * (1.0 + 1.5 * (1.0 - nv)) + lit * uWhite * 0.4;
  outgoingLight = mix(outgoingLight, vec3(1.5, 1.9, 2.1), uFlash * 0.28);
}
`;
/* one set of uniforms a body, shared by its two skins: how struck, how it glows, how cracked each piece is */
export function iceUniforms() { return { uFlash: { value: 0 }, uGlow: { value: new THREE.Color(0, 0, 0) }, uHurt: { value: [0, 0, 0] }, uWhite: { value: 0 }, uForm: { value: new THREE.Vector4(0, 0, 0, 0) }, uFormAt: { value: new THREE.Vector2() } }; }
export function iceMaterial(U_, kind, body = 0) {
  const m = patch(kind === 'shell' ? new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true }) : bothSides(new THREE.MeshLambertMaterial({ vertexColors: true })),
    { key: 'ice-' + kind, uniforms: { ...U_, uBody: { value: body } }, vpars: V_PARS + RISE_P, vmain: V_MAIN, vlast: RISE_V, fpars: F_PARS + RISE_P, flight: 'vec3 outgoingLight0 = outgoingLight;\n' + (kind === 'shell' ? SHELL : CORE) + RISE_F });
  m.userData = { flash: U_.uFlash, glow: U_.uGlow };
  return m;
}

/* the light in a seam: brightest in its middle and nothing at its rim, so that it is a light in the ice and not a ball */
export const lampMaterial = () => patch(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), { key: 'ice-lamp', flight: '{ float nv = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0); outgoingLight = diffuseColor.rgb * (0.7 * nv * nv + 1.6 * pow(nv, 9.0)); }', ffinal: '' });

// ---- the cutter. Flat faces, each triangle knowing how far its corners lie from the edges that are to be seen (the
// line across a four-sided face is not one)
export class Cutter {
  constructor(bones, seed) { this.idx = {}; if (bones) bones.forEach((d, i) => (this.idx[d[0]] = i)); this.R = rng(seed); this.S = this.fresh(); this.C = this.fresh(); this.part = -1; }
  fresh() { return { pos: [], nor: [], col: [], edge: [], si: [], sw: [], part: [] }; }
  tri(B, a, b, c, mid, hide, col, wa, wb, wc) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(n[0], n[1], n[2]); if (l < 1e-9) return;
    if (n[0] * (a[0] - mid[0]) + n[1] * (a[1] - mid[1]) + n[2] * (a[2] - mid[2]) < 0) { [b, c] = [c, b]; [wb, wc] = [wc, wb]; hide = [hide[0], hide[2], hide[1]]; n = n.map((q) => -q); }
    n = n.map((q) => q / l); const len = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) || 1e-6, alt = [l / len(b, c), l / len(a, c), l / len(a, b)];
    [[a, wa], [b, wb], [c, wc]].forEach(([p, w], i) => {
      B.pos.push(...p); B.nor.push(...n); B.col.push(col.r, col.g, col.b); B.part.push(this.part);
      for (let k = 0; k < 3; k++) B.edge.push(hide[k] ? 9 : k === i ? alt[k] : 0);
      if (w) { const x = this.idx[w[0]], y = w[2] ? this.idx[w[2]] : 0; B.si.push(x, y, 0, 0); B.sw.push(w[2] ? w[1] : 1, w[2] ? w[3] : 0, 0, 0); }
    });
  }
  /* rings along a line: { p, ru, rv, w }, cut into `seg` flat sides, every corner a little off true */
  rings(B, rs, o) {
    const seg = o.seg || 6, u = o.u, v = o.v, k = o.k || 1, J = o.jit ?? 0.12, col = new THREE.Color(o.c), off = this.R() * TAU;
    const P = rs.map((r) => { const a = []; for (let i = 0; i < seg; i++) { const th = off + i / seg * TAU, j = 1 + (this.R() - 0.5) * 2 * J, c = Math.cos(th) * r.ru * k * j, s = Math.sin(th) * r.rv * k * j; a.push([r.p[0] + u[0] * c + v[0] * s, r.p[1] + u[1] * c + v[1] * s, r.p[2] + u[2] * c + v[2] * s]); } return a; });
    /* the lines round a hull are mostly not cut: its long ones are, and a few across */
    const H = rs.map((_, i) => P[i].map(() => (i > 0 && i < rs.length - 1 && this.R() < 0.72 ? 1 : 0)));
    for (let i = 0; i < rs.length - 1; i++) {
      const mid = [0, 1, 2].map((q) => (rs[i].p[q] + rs[i + 1].p[q]) / 2), wa = rs[i].w, wb = rs[i + 1].w;
      for (let j = 0; j < seg; j++) { const j1 = (j + 1) % seg; this.tri(B, P[i][j], P[i][j1], P[i + 1][j], mid, [1, 0, H[i][j]], col, wa, wa, wb); this.tri(B, P[i][j1], P[i + 1][j1], P[i + 1][j], mid, [H[i + 1][j], 1, 0], col, wa, wb, wb); }
    }
    for (const [i, to] of [[0, 1], [rs.length - 1, rs.length - 2]]) for (let j = 0; j < seg; j++) this.tri(B, rs[i].p, P[i][j], P[i][(j + 1) % seg], rs[to].p, [0, 1, 1], col, rs[i].w, rs[i].w, rs[i].w);
  }
  /* a hull: the clear skin and, but for `clear`, the milk inside it */
  hull(rs, o = {}) {
    const a = rs[0].p, b = rs[rs.length - 1].p, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, ax = d.map((q) => q / L);
    let u = o.u; if (!u) { const ref = Math.abs(ax[0]) > 0.9 ? [0, 1, 0] : [1, 0, 0], t = ref[0] * ax[0] + ref[1] * ax[1] + ref[2] * ax[2]; u = ref.map((q, i) => q - ax[i] * t); const ul = Math.hypot(...u); u = u.map((q) => q / ul); }
    const v = o.v || [ax[1] * u[2] - ax[2] * u[1], ax[2] * u[0] - ax[0] * u[2], ax[0] * u[1] - ax[1] * u[0]], q = { ...o, u, v };
    this.rings(this.S, rs, { ...q, c: o.c || 0xd6ecf4 });
    if (!o.clear) this.rings(this.C, rs, { ...q, k: o.ck || 0.52, c: o.cc || 0x8fb9c8, seg: Math.min(5, o.seg || 6) });
  }
  /* a crystal: from its root to its point. Its milk goes no further than two thirds of the way */
  spike(a, b, r, w, o = {}) {
    w = typeof w === 'string' ? [w, 1] : w; const at = (t, k) => ({ p: [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t), ru: r * k, rv: r * k * (o.flat || 1), w }), tip = o.tip || 0.62, was = this.C;
    this.hull([at(0, 0.45), at(0.1, 1), at(tip, 0.72), at(1, 0.03)], { ...o, clear: true });
    if (!o.clear) { const d = [0, 1, 2].map((i) => b[i] - a[i]), ref = Math.abs(d[1]) > Math.hypot(d[0], d[2]) * 3 ? [1, 0, 0] : [0, 1, 0], L = Math.hypot(...d), ax = d.map((q) => q / L); let u = [ax[1] * ref[2] - ax[2] * ref[1], ax[2] * ref[0] - ax[0] * ref[2], ax[0] * ref[1] - ax[1] * ref[0]]; const ul = Math.hypot(...u); u = u.map((q) => q / ul); const v = [ax[1] * u[2] - ax[2] * u[1], ax[2] * u[0] - ax[0] * u[2], ax[0] * u[1] - ax[1] * u[0]];
      this.rings(was, [at(0.02, 0.35), at(0.12, 0.55), at(0.66, 0.05)], { u, v, seg: 4, c: o.cc || 0xb6d2dc }); }
  }
  geo(B) {
    const g = new THREE.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); F('position', B.pos, 3); F('normal', B.nor, 3); F('color', B.col, 3); F('aEdge', B.edge, 3); F('aPart', B.part, 1);
    if (B.si.length) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(B.si, 4)); F('skinWeight', B.sw, 4); }
    return g;
  }
}
/* one loose shard, a metre long on +y and pointed at both ends: every piece that lies, flies or stands up out of the floor */
export function shardGeo() { const K = new Cutter(null, 'ice:shard'); K.hull([{ p: [0, -0.5, 0], ru: 0.01, rv: 0.01 }, { p: [0, -0.22, 0], ru: 0.15, rv: 0.12 }, { p: [0, 0.12, 0], ru: 0.13, rv: 0.1 }, { p: [0, 0.5, 0], ru: 0.01, rv: 0.01 }], { seg: 5, clear: true, jit: 0.2 }); return K.geo(K.S); }

// ---- the horse. It looks along -z; its right is +x
const MILK = 0xb9d2da, DEEP = 0x6d9fb0, WHITE = 0xdbe9ee;
export const HORSE_BONES = [
  ['hips', null, 0, 1.72, 0.6], ['spine', 'hips', 0, 1.74, 0.1], ['chest', 'spine', 0, 1.72, -0.35], ['neck', 'chest', 0, 1.88, -0.8], ['neck2', 'neck', 0, 2.38, -1.06], ['head', 'neck2', 0, 2.82, -1.24], ['jaw', 'head', 0, 2.66, -1.32],
  ['crestA', 'neck', 0, 2.3, -0.8], ['crestB', 'chest', 0, 2.05, -0.4], ['crestC', 'neck2', 0, 2.7, -1.1], ['sA', 'chest', -0.36, 1.98, -0.55], ['sB', 'sA', -0.78, 2.5, -0.3],
  ['tA', 'hips', 0, 1.86, 1.0], ['tB', 'tA', 0, 1.4, 1.38],
  ['fRU', 'chest', 0.25, 1.62, -0.6], ['fRL', 'fRU', 0.25, 0.98, -0.6], ['fRH', 'fRL', 0.25, 0.34, -0.6],
  ['fLU', 'chest', -0.25, 1.62, -0.6], ['fLL', 'fLU', -0.25, 0.98, -0.6], ['fLH', 'fLL', -0.25, 0.34, -0.6],
  ['hRU', 'hips', 0.25, 1.62, 0.68], ['hRL', 'hRU', 0.27, 1.14, 0.46], ['hRG', 'hRL', 0.27, 0.78, 0.98], ['hRH', 'hRG', 0.27, 0.3, 0.92],
  ['hLU', 'hips', -0.25, 1.62, 0.68], ['hLL', 'hLU', -0.27, 1.14, 0.46], ['hLG', 'hLL', -0.27, 0.78, 0.98], ['hLH', 'hLG', -0.27, 0.3, 0.92],
];
const ring = (x, y, z, ru, rv, ...w) => ({ p: [x, y, z], ru, rv, w });
/* the bent hind leg both shapes stand on: thigh, gaskin, cannon, hoof */
function hindLeg(K, B, pts, k) {
  const [a, b, c, d, e] = pts, W = (n) => [n, 1];
  K.hull([ring(...a, 0.2 * k, 0.27 * k, ...W(B[0])), ring(...a.map((q, i) => lerp(q, b[i], 0.55)), 0.15 * k, 0.21 * k, ...W(B[0])), ring(...b, 0.085 * k, 0.11 * k, ...W(B[0]))], { cc: DEEP, ck: 0.6 });
  K.hull([ring(...b, 0.09 * k, 0.115 * k, ...W(B[1])), ring(...b.map((q, i) => lerp(q, c[i], 0.35)), 0.095 * k, 0.12 * k, ...W(B[1])), ring(...c, 0.05 * k, 0.06 * k, ...W(B[1]))], { cc: MILK });
  K.hull([ring(...c, 0.062 * k, 0.08 * k, ...W(B[2])), ring(...c.map((q, i) => lerp(q, d[i], 0.5)), 0.045 * k, 0.05 * k, ...W(B[2])), ring(...d, 0.055 * k, 0.06 * k, ...W(B[2]))], { cc: WHITE });
  K.hull([ring(...d, 0.05 * k, 0.055 * k, ...W(B[3])), ring(d[0], d[1] * 0.42, lerp(d[2], e[2], 0.7), 0.075 * k, 0.09 * k, ...W(B[3])), ring(e[0], 0, e[2], 0.105 * k, 0.13 * k, ...W(B[3]))], { cc: DEEP, ck: 0.7, u: [1, 0, 0], v: [0, 0, 1] });
  K.spike([c[0], c[1] + 0.02, c[2] + 0.02], [c[0] * 1.1, c[1] + 0.24 * k, c[2] + 0.3 * k], 0.045 * k, B[1]); K.spike([d[0], d[1], d[2] + 0.02], [d[0], d[1] - 0.05, d[2] + 0.2 * k], 0.03 * k, B[2]);
}
function tail(K, a, b, long) {
  K.part = 2; const R = K.R;
  for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.055; K.spike([x, a[1] + 0.03, a[2] - 0.05], [x * 2.4 + (R() - 0.5) * 0.08, b[1] - 0.12 - R() * 0.15, b[2] + 0.05 + R() * 0.08], 0.065 + R() * 0.02, 'tA'); }
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.065; K.spike([x, b[1] + 0.12, b[2] - 0.08], [x * 2.6, b[1] - long * (0.7 + R() * 0.3), b[2] + 0.22 + R() * 0.14], 0.06 + R() * 0.02, 'tB'); }
  K.part = -1;
}
function* cutHorse() {
  const K = new Cutter(HORSE_BONES, 'ice:horse'), U = [1, 0, 0], Y = [0, 1, 0];
  /* the barrel: clear right through, with the ribs, the spine and the heart seen in it */
  K.hull([ring(0, 1.74, 1.02, 0.12, 0.15, 'hips', 1), ring(0, 1.8, 0.86, 0.29, 0.32, 'hips', 1), ring(0, 1.78, 0.52, 0.34, 0.37, 'hips', 1), ring(0, 1.8, 0.16, 0.26, 0.27, 'spine', 1), ring(0, 1.72, -0.18, 0.32, 0.4, 'spine', 0.4, 'chest', 0.6), ring(0, 1.68, -0.5, 0.35, 0.47, 'chest', 1), ring(0, 1.76, -0.8, 0.26, 0.36, 'chest', 1), ring(0, 1.8, -0.98, 0.09, 0.16, 'chest', 1)], { u: U, v: Y, seg: 8, clear: true, jit: 0.09 });
  for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const z = -0.68 + i * 0.17, k = 1 - Math.abs(i - 2) * 0.07, bn = i < 4 ? 'chest' : 'spine'; K.rings(K.C, [ring(0.04 * s, 2.04 - i * 0.01, z, 0.035, 0.035, bn, 1), ring(0.23 * k * s, 1.9, z + 0.03, 0.042, 0.036, bn, 1), ring(0.265 * k * s, 1.66, z + 0.06, 0.036, 0.034, bn, 1), ring(0.13 * k * s, 1.4 + i * 0.03, z + 0.02, 0.018, 0.018, bn, 1)], { u: U, v: [0, 0, 1], seg: 4, c: WHITE }); }
  for (let i = 0; i < 9; i++) { const z = -0.72 + i * 0.2, y = 2.02 - (i > 6 ? (i - 6) * 0.03 : 0), bn = z < -0.2 ? 'chest' : z < 0.25 ? 'spine' : 'hips'; K.rings(K.C, [ring(0, y, z - 0.07, 0.05, 0.05, bn, 1), ring(0, y + 0.01, z, 0.075, 0.08, bn, 1), ring(0, y, z + 0.08, 0.045, 0.05, bn, 1)], { u: U, v: Y, seg: 5, c: MILK }); }
  K.rings(K.C, [ring(0, 1.7, 0.42, 0.06, 0.08, 'hips', 1), ring(0, 1.74, 0.66, 0.2, 0.22, 'hips', 1), ring(0, 1.74, 0.92, 0.08, 0.1, 'hips', 1)], { u: U, v: Y, seg: 6, c: DEEP });
  yield; /* the neck, and a long head with no eye in it but light */
  K.hull([ring(0, 1.8, -0.72, 0.21, 0.36, 'chest', 1), ring(0, 2.08, -0.94, 0.165, 0.29, 'neck', 1), ring(0, 2.4, -1.1, 0.125, 0.215, 'neck', 0.4, 'neck2', 0.6), ring(0, 2.74, -1.22, 0.095, 0.16, 'neck2', 1), ring(0, 2.9, -1.26, 0.06, 0.09, 'neck2', 1)], { u: U, v: [0, 0.45, 0.89], seg: 7, cc: 0x8db7c4, ck: 0.45 });
  K.hull([ring(0, 2.93, -1.18, 0.05, 0.07, 'head', 1), ring(0, 2.86, -1.28, 0.115, 0.14, 'head', 1), ring(0, 2.74, -1.42, 0.12, 0.155, 'head', 1), ring(0, 2.57, -1.62, 0.072, 0.095, 'head', 1), ring(0, 2.42, -1.8, 0.07, 0.078, 'head', 1), ring(0, 2.35, -1.87, 0.04, 0.045, 'head', 1)], { u: U, v: [0, 0.78, -0.62], seg: 7, cc: MILK, ck: 0.62 });
  K.hull([ring(0, 2.64, -1.32, 0.07, 0.085, 'jaw', 1), ring(0, 2.44, -1.52, 0.05, 0.05, 'jaw', 1), ring(0, 2.28, -1.72, 0.038, 0.032, 'jaw', 1)], { u: U, v: [0, 0.78, -0.62], seg: 5, cc: MILK });
  for (const s of [1, -1]) { K.spike([0.07 * s, 2.92, -1.2], [0.13 * s, 3.2, -1.14], 0.042, 'head'); for (let i = 0; i < 3; i++) K.spike([0.035 * s, 2.44 - i * 0.05, -1.52 - i * 0.08], [0.04 * s, 2.24 - i * 0.06 - K.R() * 0.08, -1.5 - i * 0.08], 0.018, 'jaw'); }
  yield; /* the crest: spines where a mane should be, from the poll to the withers */
  K.part = 0;
  [[2.93, -1.12, 0.62, 'crestC'], [2.78, -1.02, 0.8, 'crestC'], [2.6, -0.92, 0.95, 'crestC'], [2.42, -0.82, 1.05, 'crestA'], [2.26, -0.7, 1.12, 'crestA'], [2.14, -0.55, 1.0, 'crestB'], [2.08, -0.36, 0.84, 'crestB'], [2.06, -0.14, 0.6, 'crestB']].forEach(([y, z, L, bn], i) => {
    const s = i % 2 ? 1 : -1, x = 0.03 * s; K.spike([x, y - 0.1, z - 0.04], [x + s * 0.2 * L, y + L * 0.66, z + L * 0.72], 0.085, bn); if (i > 0 && i < 7) K.spike([-x * 2, y - 0.08, z], [-x - s * 0.36 * L, y + L * 0.38, z + L * 0.42], 0.055, bn);
  });
  /* the leg too many: up off the left shoulder to an elbow over the withers, and down before it to a blade */
  K.part = 1;
  K.hull([ring(-0.3, 1.94, -0.56, 0.13, 0.13, 'sA', 1), ring(-0.55, 2.24, -0.45, 0.1, 0.1, 'sA', 1), ring(-0.79, 2.52, -0.3, 0.065, 0.065, 'sA', 1)], { cc: DEEP });
  K.hull([ring(-0.78, 2.56, -0.24, 0.05, 0.06, 'sB', 1), ring(-0.88, 2.42, -0.62, 0.06, 0.11, 'sB', 1), ring(-0.96, 2.06, -1.06, 0.055, 0.17, 'sB', 1), ring(-0.98, 1.56, -1.4, 0.045, 0.17, 'sB', 1), ring(-0.95, 1.06, -1.58, 0.03, 0.11, 'sB', 1), ring(-0.9, 0.6, -1.62, 0.006, 0.012, 'sB', 1)], { u: [1, 0, 0], v: [0, 0.62, 0.78], seg: 6, cc: WHITE, ck: 0.42, jit: 0.06 });
  K.spike([-0.8, 2.52, -0.28], [-0.92, 2.95, 0.12], 0.06, 'sB'); K.spike([-0.94, 2.2, -0.86], [-1.12, 2.42, -0.66], 0.045, 'sB');
  K.part = -1;
  tail(K, [0, 1.86, 1.0], [0, 1.4, 1.38], 0.95);
  yield; /* the forelegs */
  for (const s of [1, -1]) {
    const x = 0.25 * s, n = s > 0 ? 'fR' : 'fL', W = (q) => [n + q, 1];
    K.hull([ring(x * 0.92, 1.86, -0.54, 0.1, 0.17, ...W('U')), ring(x * 1.06, 1.58, -0.58, 0.13, 0.19, ...W('U')), ring(x, 1.26, -0.6, 0.088, 0.115, ...W('U')), ring(x, 0.99, -0.6, 0.07, 0.08, ...W('U'))], { cc: DEEP, ck: 0.55 });
    K.hull([ring(x, 1.03, -0.61, 0.074, 0.09, ...W('L')), ring(x, 0.86, -0.6, 0.05, 0.058, ...W('L')), ring(x, 0.55, -0.59, 0.043, 0.05, ...W('L')), ring(x, 0.33, -0.6, 0.055, 0.06, ...W('L'))], { cc: WHITE });
    K.hull([ring(x, 0.34, -0.6, 0.05, 0.055, ...W('H')), ring(x, 0.15, -0.66, 0.075, 0.09, ...W('H')), ring(x, 0, -0.69, 0.108, 0.13, ...W('H'))], { cc: DEEP, ck: 0.7, u: U, v: [0, 0, 1] });
    K.spike([x, 1.04, -0.64], [x * 1.1, 1.2, -0.86], 0.045, n + 'U'); K.spike([x * 1.1, 1.72, -0.5], [x * 2.1, 2.1, -0.2], 0.075, 'chest'); K.spike([x, 0.32, -0.55], [x, 0.26, -0.38], 0.03, n + 'L');
    const h = s > 0 ? 'hR' : 'hL', X = 0.27 * s; hindLeg(K, [h + 'U', h + 'L', h + 'G', h + 'H'], [[0.25 * s, 1.72, 0.68], [X, 1.14, 0.46], [X, 0.78, 0.98], [X, 0.3, 0.92], [X, 0, 0.83]], 1);
    K.spike([0.16 * s, 2.0, 0.72], [0.34 * s, 2.36, 0.98], 0.07, 'hips'); K.spike([0.2 * s, 1.98, 0.42], [0.36 * s, 2.2, 0.62], 0.05, 'hips');
  }
  K.lights = [[0, 1.7, -0.42, 0.13, 'chest', 1], [0, 1.7, -0.42, 0.21, 'chest', 0.25], [0.112, 2.75, -1.45, 0.03, 'head', 1.2], [-0.112, 2.75, -1.45, 0.03, 'head', 1.2], [0, 2.62, -1.42, 0.05, 'head', 0.4], [0, 1.94, -0.84, 0.055, 'neck', 0.35],
    [-0.36, 1.98, -0.55, 0.07, 'chest', 0.8], [-0.78, 2.5, -0.3, 0.05, 'sA', 0.7], [0, 1.86, 1.0, 0.05, 'hips', 0.5], ...[1, -1].flatMap((s) => { const n = s > 0 ? 'fR' : 'fL', h = s > 0 ? 'hR' : 'hL'; return [[0.25 * s, 1.0, -0.6, 0.036, n + 'U', 0.5], [0.25 * s, 0.33, -0.6, 0.028, n + 'L', 0.5], [0.27 * s, 1.14, 0.46, 0.042, h + 'U', 0.5], [0.27 * s, 0.78, 0.98, 0.034, h + 'L', 0.5]]; })];
  return K;
}

// ---- the man
export const MAN_BONES = [
  ['hips', null, 0, 1.5, 0.05], ['spine', 'hips', 0, 1.72, 0.06], ['chest', 'spine', 0, 2.08, 0.04], ['head', 'chest', 0, 2.56, -0.12],
  ['rU', 'chest', 0.5, 2.4, 0.02], ['rL', 'rU', 0.74, 1.9, 0.04], ['rH', 'rL', 0.8, 1.44, 0], ['lU', 'chest', -0.5, 2.4, 0.02], ['lL', 'lU', -0.76, 1.92, 0.04], ['lH', 'lL', -0.84, 1.46, 0],
  ['tA', 'hips', 0, 1.5, 0.26], ['tB', 'tA', 0, 1.06, 0.62],
  ['hRU', 'hips', 0.2, 1.42, 0.05], ['hRL', 'hRU', 0.26, 0.98, -0.2], ['hRG', 'hRL', 0.27, 0.62, 0.28], ['hRH', 'hRG', 0.27, 0.24, 0.2],
  ['hLU', 'hips', -0.2, 1.42, 0.05], ['hLL', 'hLU', -0.26, 0.98, -0.2], ['hLG', 'hLL', -0.27, 0.62, 0.28], ['hLH', 'hLG', -0.27, 0.24, 0.2],
];
function* cutMan() {
  const K = new Cutter(MAN_BONES, 'ice:man'), U = [1, 0, 0], Z = [0, 0, 1];
  K.hull([ring(0, 1.3, 0.05, 0.1, 0.1, 'hips', 1), ring(0, 1.46, 0.05, 0.22, 0.17, 'hips', 1), ring(0, 1.64, 0.06, 0.15, 0.13, 'spine', 1), ring(0, 1.88, 0.05, 0.25, 0.2, 'chest', 1), ring(0, 2.2, 0.03, 0.41, 0.27, 'chest', 1), ring(0, 2.44, 0.03, 0.33, 0.2, 'chest', 1), ring(0, 2.56, 0.0, 0.1, 0.1, 'chest', 1)], { u: U, v: Z, seg: 8, clear: true, jit: 0.1 });
  for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const y = 2.38 - i * 0.12, k = 1 - Math.abs(i - 1) * 0.1; K.rings(K.C, [ring(0.04 * s, y + 0.04, 0.2, 0.03, 0.03, 'chest', 1), ring(0.28 * k * s, y, 0.12, 0.034, 0.034, 'chest', 1), ring(0.28 * k * s, y - 0.05, -0.08, 0.032, 0.03, 'chest', 1), ring(0.06 * s, y - 0.1, -0.17, 0.018, 0.018, 'chest', 1)], { u: [0, 1, 0], v: [0.7 * s, 0, 0.7], seg: 4, c: WHITE }); }
  for (let i = 0; i < 6; i++) { const y = 1.5 + i * 0.17, z = 0.14 + (i > 2 ? 0.03 : 0), bn = i < 1 ? 'hips' : i < 3 ? 'spine' : 'chest'; K.rings(K.C, [ring(0, y - 0.06, z, 0.04, 0.045, bn, 1), ring(0, y, z, 0.065, 0.075, bn, 1), ring(0, y + 0.07, z, 0.04, 0.045, bn, 1)], { u: U, v: Z, seg: 5, c: MILK }); }
  K.rings(K.C, [ring(0, 1.34, 0.05, 0.06, 0.06, 'hips', 1), ring(0, 1.45, 0.05, 0.16, 0.12, 'hips', 1), ring(0, 1.56, 0.06, 0.07, 0.06, 'hips', 1)], { u: U, v: Z, seg: 6, c: DEEP });
  yield; /* the head: one long smooth face with nothing cut in it, clear, and a light behind it */
  K.hull([ring(0, 3.08, -0.08, 0.03, 0.04, 'head', 1), ring(0, 2.97, -0.14, 0.115, 0.15, 'head', 1), ring(0, 2.8, -0.2, 0.135, 0.165, 'head', 1), ring(0, 2.6, -0.25, 0.1, 0.125, 'head', 1), ring(0, 2.4, -0.3, 0.055, 0.06, 'head', 1), ring(0, 2.28, -0.33, 0.012, 0.014, 'head', 1)], { u: U, v: Z, seg: 7, clear: true, jit: 0.06 });
  K.hull([ring(0, 2.42, 0.02, 0.1, 0.1, 'chest', 1), ring(0, 2.56, -0.06, 0.07, 0.075, 'head', 1), ring(0, 2.7, -0.1, 0.05, 0.05, 'head', 1)], { u: U, v: Z, seg: 6, cc: MILK });
  /* what the horse's crest became: spines out of the shoulders and the back, longest over the right one */
  [[0.3, 2.42, 0.1, 0.82, 3.25, 0.5, 0.11], [0.12, 2.48, 0.12, 0.38, 3.55, 0.78, 0.115], [-0.1, 2.48, 0.12, -0.26, 3.36, 0.82, 0.1], [-0.3, 2.44, 0.1, -0.78, 3.02, 0.6, 0.095], [0.42, 2.38, 0.06, 1.12, 2.78, 0.42, 0.085], [-0.42, 2.38, 0.06, -1.02, 2.66, 0.42, 0.075], [0.18, 2.24, 0.2, 0.52, 2.72, 1.0, 0.08], [-0.16, 2.22, 0.2, -0.46, 2.6, 0.96, 0.075], [0.0, 2.06, 0.2, 0.05, 2.32, 0.92, 0.065], [0.03, 1.8, 0.16, -0.04, 1.96, 0.66, 0.05]].forEach((q) => K.spike(q.slice(0, 3), q.slice(3, 6), q[6], 'chest'));
  for (const s of [1, -1]) {
    const n = s > 0 ? 'r' : 'l', W = (q) => [n + q, 1], g = s > 0 ? 1 : 0.94;
    K.hull([ring(0.36 * s, 2.44, 0.03, 0.11, 0.12, 'chest', 1), ring(0.52 * s, 2.42, 0.02, 0.14 * g, 0.15, 'chest', 1), ring(0.6 * s, 2.34, 0.02, 0.06, 0.07, 'chest', 1)], { cc: DEEP });
    K.hull([ring(0.5 * s, 2.4, 0.02, 0.1, 0.105, ...W('U')), ring(0.62 * s, 2.18, 0.03, 0.1, 0.11, ...W('U')), ring((s > 0 ? 0.74 : 0.76) * s, 1.92, 0.04, 0.06, 0.065, ...W('U'))], { cc: MILK });
    K.hull([ring((s > 0 ? 0.74 : 0.76) * s, 1.93, 0.04, 0.066, 0.07, ...W('L')), ring((s > 0 ? 0.77 : 0.8) * s, 1.72, 0.03, 0.082, 0.09, ...W('L')), ring((s > 0 ? 0.8 : 0.84) * s, 1.44, 0.0, 0.06, 0.066, ...W('L'))], { cc: WHITE });
    K.spike([0.75 * s, 1.92, 0.06], [0.88 * s, 2.06, 0.36], 0.05, n + 'L');
    const h = s > 0 ? 'hR' : 'hL', X = 0.27 * s; hindLeg(K, [h + 'U', h + 'L', h + 'G', h + 'H'], [[0.17 * s, 1.44, 0.05], [0.26 * s, 0.98, -0.2], [X, 0.62, 0.28], [X, 0.24, 0.2], [X, 0, 0.12]], 0.95);
  }
  yield; /* the lance the right forearm runs out into */
  K.part = 1;
  K.hull([ring(0.79, 1.56, 0.0, 0.05, 0.06, 'rH', 1), ring(0.81, 1.36, -0.01, 0.11, 0.13, 'rH', 1), ring(0.83, 1.05, -0.03, 0.075, 0.1, 'rH', 1), ring(0.85, 0.5, -0.07, 0.055, 0.075, 'rH', 1), ring(0.87, 0.0, -0.1, 0.004, 0.006, 'rH', 1)], { seg: 6, cc: WHITE, ck: 0.4, jit: 0.07 });
  K.spike([0.83, 1.3, 0.04], [0.92, 1.02, 0.32], 0.045, 'rH'); K.spike([0.8, 1.32, -0.06], [0.74, 1.02, -0.3], 0.04, 'rH');
  /* and the slab on the left: three plates grown together, longest in the middle */
  K.part = 0;
  [[0, 0.36, 0.2, 0.07], [-0.2, 0.72, 0.15, 0.055], [0.2, 0.6, 0.16, 0.055]].forEach(([z, y1, w, t]) => K.hull([ring(-0.87, 1.78 - Math.abs(z) * 0.5, z * 0.8, t * 0.6, w * 0.4, 'lH', 1), ring(-0.91, 1.52, z, t, w, 'lH', 1), ring(-0.95, 0.95, z * 1.1, t, w * 0.92, 'lH', 1), ring(-0.94, y1, z * 1.15, t * 0.3, w * 0.2, 'lH', 1)], { u: [1, 0, 0], v: Z, seg: 6, cc: 0xa3c6d1, ck: 0.55, jit: 0.1 }));
  K.part = -1;
  tail(K, [0, 1.5, 0.26], [0, 1.06, 0.62], 0.85);
  K.lights = [[0, 2.16, 0.0, 0.12, 'chest', 1], [0, 2.16, 0.0, 0.19, 'chest', 0.25], [0, 2.8, -0.17, 0.075, 'head', 0.95], [0, 2.62, -0.2, 0.05, 'head', 0.4], [0, 1.6, 0.05, 0.05, 'spine', 0.4], [0, 1.5, 0.24, 0.045, 'hips', 0.5],
    ...[1, -1].flatMap((s) => { const n = s > 0 ? 'r' : 'l', h = s > 0 ? 'hR' : 'hL'; return [[0.5 * s, 2.4, 0.02, 0.06, 'chest', 0.6], [0.75 * s, 1.92, 0.04, 0.045, n + 'U', 0.6], [0.82 * s, 1.44, 0, 0.055, n + 'L', 0.9], [0.26 * s, 0.98, -0.2, 0.036, h + 'U', 0.5], [0.27 * s, 0.62, 0.28, 0.03, h + 'L', 0.5]]; })];
  return K;
}

/* where on each shape its pieces are, for whoever asks which one a blow fell on: a bone, and a place in its own space */
export const PROBES = {
  horse: [[['crestA', 0, 0.35, 0.35], ['crestC', 0, 0.3, 0.3], ['crestB', 0, 0.3, 0.2]], [['sB', -0.14, -0.45, -0.7], ['sB', -0.18, -0.95, -1.12], ['sA', -0.2, 0.25, 0.1]], [['tA', 0, -0.2, 0.2], ['tB', 0, -0.35, 0.1]]],
  man: [[['lH', -0.1, 0, 0], ['lH', -0.1, -0.55, 0]], [['rH', 0.02, -0.1, 0], ['rH', 0.05, -0.8, -0.05]], [['tA', 0, -0.2, 0.2], ['tB', 0, -0.35, 0.1]]],
};
const PIECE_BONES = { horse: [['crestA', 'crestB', 'crestC'], ['sA'], ['tA']], man: [['lH'], ['rH'], ['tA']] };
const HOOVES = { horse: [['fRH', 0, -0.34, -0.09], ['fLH', 0, -0.34, -0.09], ['hRH', 0, -0.3, -0.09], ['hLH', 0, -0.3, -0.09]], man: [['hRH', 0, -0.24, -0.08], ['hLH', 0, -0.24, -0.08]] };

function lightGeo(L, bones) {
  const idx = {}; bones.forEach((d, i) => (idx[d[0]] = i)); const pos = [], col = [], si = [], sw = [], ind = [], nor = [];
  for (const [x, y, z, r0, bn, k] of L) { const r = r0 * 1.7, g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position, b = pos.length / 3; for (let i = 0; i < p.count; i++) { pos.push(x + p.getX(i), y + p.getY(i), z + p.getZ(i)); col.push(k, k, k); nor.push(p.getX(i) / r, p.getY(i) / r, p.getZ(i) / r); si.push(idx[bn], 0, 0, 0); sw.push(1, 0, 0, 0); ind.push(b + i); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(ind); return g;
}
let CUTS = null;
/* what the two are cut to, once, in steps: every one made is of the same (Session 3886) */
export function* iceAhead() { if (!CUTS) { const h = yield* cutHorse(); yield; const m = yield* cutMan(); CUTS = [h, m]; } }
export function buildIce() {
  for (const _ of iceAhead());
  const u = iceUniforms(), root = new THREE.Group(), forms = {}; root.rotation.order = 'YXZ';
  const core = iceMaterial(u, 'core'), shell = iceMaterial(u, 'shell'), light = lampMaterial();
  for (const [name, K, defs] of [['horse', CUTS[0], HORSE_BONES], ['man', CUTS[1], MAN_BONES]]) {
    const skel = makeSkeleton(defs), sk = new THREE.Skeleton(skel.list), g = new THREE.Group(), c = new THREE.SkinnedMesh(K.geo(K.C), core); c.add(skel.root); c.bind(sk);
    const s = new THREE.SkinnedMesh(K.geo(K.S), shell), l = new THREE.SkinnedMesh(lightGeo(K.lights, defs), light); s.bind(sk, c.bindMatrix); l.bind(sk, c.bindMatrix);
    c.castShadow = true; c.receiveShadow = true; s.castShadow = true; s.receiveShadow = true; s.renderOrder = 3; l.renderOrder = 2; for (const m of [c, s, l]) { m.frustumCulled = false; g.add(m); }
    g.visible = name === 'horse'; root.add(g); forms[name] = { g, b: skel.bones, list: skel.list, sk, meshes: [c, s, l], rest: skel.rest };
  }
  /* (`mesh` is what the flash of a blow and the taking down are asked of: actors/actor.js) */
  return { root, forms, u, light, core, shell, mesh: forms.horse.meshes[0], bones: forms.horse.b, list: forms.horse.list };
}

// ---- how it moves. Every bone is turned toward where what it is doing wants it. Angles about x: a limb that hangs swings
// forward with +, a neck or a back that stands goes back with +, a head that points forward lifts with +. The hips ride
// wherever the lowest hoof puts them, so nothing floats and nothing sinks
const H0 = { hips: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], neck2: [0, 0, 0], head: [0, 0, 0], jaw: [0, 0, 0], crestA: [0, 0, 0], crestB: [0, 0, 0], crestC: [0, 0, 0], sA: [0, 0, 0], sB: [0, 0, 0], tA: [0, 0, 0], tB: [0, 0, 0],
  fRU: [0, 0, 0], fRL: [0, 0, 0], fRH: [0, 0, 0], fLU: [0, 0, 0], fLL: [0, 0, 0], fLH: [0, 0, 0], hRU: [0, 0, 0], hRL: [0, 0, 0], hRG: [0, 0, 0], hRH: [0, 0, 0], hLU: [0, 0, 0], hLL: [0, 0, 0], hLG: [0, 0, 0], hLH: [0, 0, 0] };
const M0 = { hips: [0, 0, 0], spine: [-0.24, 0, 0], chest: [-0.2, 0, 0], head: [0.28, 0, 0], rU: [0.34, 0, 0.1], rL: [0.66, 0, 0], rH: [0, 0, 0], lU: [0.34, 0, -0.14], lL: [0.55, 0, 0], lH: [0, 0, 0], tA: [0, 0, 0], tB: [0, 0, 0],
  hRU: [0.12, 0, 0.06], hRL: [-0.12, 0, 0], hRG: [0, 0, 0], hRH: [0, 0, 0], hLU: [0.06, 0, -0.06], hLL: [-0.06, 0, 0], hLG: [0, 0, 0], hLH: [0, 0, 0] };
const POSES = {
  horse: {
    drink: { neck: [-1.15, 0, 0], neck2: [-0.55, 0, 0], head: [0.1, 0, 0], sA: [0.15, 0, 0], sB: [0.35, 0, 0] },
    pawW: { chest: [-0.12, 0, 0], neck: [-0.75, 0, 0], neck2: [-0.35, 0, 0], head: [-0.15, 0, 0], fRU: [0.95, 0, 0], fRL: [-1.5, 0, 0], sA: [-0.25, 0.3, 0], tA: [-0.8, 0, 0], hRU: [0.25, 0, 0], hRL: [-0.5, 0, 0], hRG: [0.4, 0, 0], hLU: [0.25, 0, 0], hLL: [-0.5, 0, 0], hLG: [0.4, 0, 0] },
    run: { neck: [-0.62, 0, 0], neck2: [-0.35, 0, 0], head: [0.12, 0, 0], jaw: [-0.3, 0, 0], sA: [-0.3, 0.35, 0], tA: [-0.95, 0, 0], tB: [-0.2, 0, 0], crestA: [0.35, 0, 0], crestB: [0.3, 0, 0], crestC: [0.35, 0, 0] },
    blown: { chest: [-0.08, 0, 0], neck: [-0.95, 0, 0], neck2: [-0.35, 0, 0], head: [-0.25, 0, 0], jaw: [-0.35, 0, 0], fRU: [0.35, 0, 0.12], fLU: [0.35, 0, -0.12], fRL: [-0.1, 0, 0], fLL: [-0.1, 0, 0] },
    rear: { hips: [0.95, 0, 0], spine: [0.1, 0, 0], neck: [-0.35, 0, 0], neck2: [-0.35, 0, 0], head: [-0.6, 0, 0], jaw: [-0.5, 0, 0], fRU: [0.75, 0, 0], fRL: [-1.75, 0, 0], fRH: [-0.5, 0, 0], fLU: [1.15, 0, 0], fLL: [-1.9, 0, 0], fLH: [-0.5, 0, 0], hRU: [-0.55, 0, 0.08], hRL: [-0.5, 0, 0], hRG: [0.1, 0, 0], hLU: [-0.7, 0, -0.08], hLL: [-0.4, 0, 0], hLG: [0.15, 0, 0], tA: [-0.4, 0, 0], sA: [-0.7, 0.1, 0.25], sB: [0.25, 0, 0] },
    down: { hips: [-0.14, 0, 0], chest: [-0.1, 0, 0], neck: [-0.7, 0, 0], neck2: [-0.2, 0, 0], head: [0.1, 0, 0], jaw: [-0.4, 0, 0], fRU: [0.5, 0, 0], fRL: [-0.45, 0, 0], fLU: [0.5, 0, 0], fLL: [-0.45, 0, 0], hRU: [0.1, 0, 0], hLU: [0.1, 0, 0] },
    tossW: { neck: [0.45, 0, 0], neck2: [0.4, 0, 0], head: [-0.55, 0, 0], crestA: [-0.5, 0, 0], crestB: [-0.45, 0, 0], crestC: [-0.5, 0, 0], chest: [0.08, 0, 0] },
    tossT: { neck: [-0.95, 0, 0], neck2: [-0.55, 0, 0], head: [-0.3, 0, 0], crestA: [-0.75, 0, 0], crestB: [-0.5, 0, 0], crestC: [-0.8, 0, 0] },
    rakeW: { chest: [0, 0.22, 0], neck: [0.05, -0.35, 0], sA: [0.55, 1.15, 0.15], sB: [0.5, 0, 0] },
    rakeT: { chest: [0, -0.25, 0], neck: [0, 0.25, 0], sA: [-0.3, -1.25, 0], sB: [0.12, 0, 0] },
    lashW: { hips: [-0.08, -0.3, 0], tA: [-1.0, 1.25, 0], tB: [-0.35, 0.4, 0], neck: [0, 0.5, 0], neck2: [0, 0.5, 0] },
    lashT: { hips: [-0.1, 0.35, 0], tA: [-1.05, -1.45, 0], tB: [-0.35, -0.5, 0], neck: [0, 0.5, 0], neck2: [0, 0.5, 0] },
    drawn: { chest: [-0.05, 0, 0], neck: [0.5, 0, 0], neck2: [0.2, 0, 0], head: [-0.95, 0, 0], fRU: [0.55, 0, 0], fRL: [-1.1, 0, 0], fRH: [0.5, 0, 0], fLU: [0.55, 0, 0], fLL: [-1.1, 0, 0], fLH: [0.5, 0, 0], hRU: [0.5, 0, 0], hRL: [-0.9, 0, 0], hRG: [0.55, 0, 0], hLU: [0.5, 0, 0], hLL: [-0.9, 0, 0], hLG: [0.55, 0, 0], crestA: [0.5, 0, 0], crestB: [0.45, 0, 0], crestC: [0.5, 0, 0], sA: [-0.35, -0.1, -0.1], sB: [0.35, 0, 0], tA: [0.45, 0, 0] },
    flung: { neck: [0.3, 0, 0], neck2: [0.15, 0, 0], head: [0.35, 0, 0], jaw: [-0.6, 0, 0], crestA: [-0.6, 0, 0], crestB: [-0.6, 0, 0], crestC: [-0.6, 0, 0], sA: [0.2, 0.9, 0.3], tA: [-1.2, 0, 0], fRU: [0.2, 0, 0.2], fLU: [0.2, 0, -0.2], hRU: [-0.15, 0, 0.12], hLU: [-0.15, 0, -0.12] },
    /* coming up out of its pool: one foreleg first, the other after it, and the neck bent hard over them (Session 3967) */
    reach: { hips: [0.62, 0, 0], spine: [0.08, 0, 0], neck: [-0.95, 0, 0], neck2: [-0.75, 0, 0], head: [-0.35, 0, 0], jaw: [-0.2, 0, 0], fRU: [1.95, 0, 0.05], fRL: [-0.75, 0, 0], fRH: [-0.4, 0, 0], fLU: [0.8, 0, 0], fLL: [-2.0, 0, 0], fLH: [-0.6, 0, 0], hRU: [-0.35, 0, 0.08], hRL: [-0.7, 0, 0], hRG: [0.3, 0, 0], hLU: [-0.45, 0, -0.08], hLL: [-0.6, 0, 0], hLG: [0.3, 0, 0], sA: [-0.6, 0.1, 0.2], tA: [-0.2, 0, 0] },
    sing: { neck: [0.42, 0, 0], neck2: [0.25, 0, 0], head: [0.75, 0, 0], jaw: [-0.55, 0, 0], tA: [-0.35, 0, 0], sA: [0.15, 0.35, 0] },
    kneel: { hips: [-0.3, 0, 0.05], chest: [-0.12, 0, 0], neck: [-0.7, 0.2, 0], neck2: [-0.5, 0, 0], head: [-0.2, 0, 0.2], jaw: [-0.4, 0, 0], fRU: [0.7, 0, 0], fRL: [-2.1, 0, 0], fRH: [-0.5, 0, 0], fLU: [1.2, 0, 0], fLL: [-1.7, 0, 0], fLH: [0.3, 0, 0], hRU: [0.4, 0, 0], hRL: [-0.2, 0, 0], hLU: [0.3, 0, 0], sA: [-0.5, -0.1, 0], sB: [0.3, 0, 0] },
  },
  man: {
    thrustW: { spine: [-0.1, -0.35, 0], chest: [-0.05, -0.6, 0], head: [0.15, 0.7, 0], rU: [-0.75, 0, 0.2], rL: [2.25, 0, 0], lU: [-0.35, 0, -0.45], lL: [0.5, 0, 0], hRU: [-0.25, 0, 0.08], hLU: [0.45, 0, -0.08], hLL: [-0.35, 0, 0] },
    thrustT: { spine: [-0.4, 0.25, 0], chest: [-0.3, 0.4, 0], head: [0.5, -0.5, 0], rU: [2.1, 0, -0.05], rL: [0.12, 0, 0], lU: [-0.5, 0, -0.5], lL: [0.6, 0, 0], hRU: [-0.55, 0, 0.06], hRL: [0.05, 0, 0], hLU: [0.9, 0, -0.06], hLL: [-0.8, 0, 0], hLG: [0.2, 0, 0] },
    fallW: { spine: [0.18, 0.1, 0], chest: [0.3, 0.2, 0], head: [-0.1, 0, 0], lU: [2.95, 0, -0.1], lL: [0.45, 0, 0], rU: [0.1, 0, 0.7], rL: [0.5, 0, 0] },
    fallT: { spine: [-0.6, 0, 0], chest: [-0.5, -0.15, 0], head: [0.75, 0, 0], lU: [1.75, 0, 0.2], lL: [0.1, 0, 0], rU: [-0.2, 0, 0.6], rL: [0.6, 0, 0], hRU: [0.95, 0, 0.1], hRL: [-1.1, 0, 0], hRG: [0.45, 0, 0], hLU: [0.95, 0, -0.1], hLL: [-1.1, 0, 0], hLG: [0.45, 0, 0] },
    spinW: { spine: [-0.35, 0.5, 0], chest: [-0.2, 0.55, 0], head: [0.4, -0.7, 0], rU: [0.3, 0, 0.9], lU: [0.4, 0, -0.9], tA: [-0.9, 0.9, 0], tB: [-0.4, 0.5, 0], hRU: [0.8, 0, 0.15], hRL: [-1.0, 0, 0], hRG: [0.4, 0, 0], hLU: [0.8, 0, -0.15], hLL: [-1.0, 0, 0], hLG: [0.4, 0, 0] },
    spinT: { spine: [-0.5, -0.2, 0], chest: [-0.3, -0.2, 0], head: [0.6, 0, 0], rU: [0.2, 0, 1.2], lU: [0.2, 0, -1.2], tA: [-1.25, -0.4, 0], tB: [-0.45, -0.4, 0], hRU: [0.9, 0, 0.2], hRL: [-1.1, 0, 0], hRG: [0.45, 0, 0], hLU: [0.9, 0, -0.2], hLL: [-1.1, 0, 0], hLG: [0.45, 0, 0] },
    driveW: { spine: [0.1, 0, 0], chest: [0.2, 0, 0], head: [0, 0, 0], rU: [2.4, 0, 0.2], rL: [0.6, 0, 0], lU: [1.6, 0, -0.5], lL: [0.9, 0, 0] },
    driveT: { spine: [-0.55, 0, 0], chest: [-0.35, 0, 0], head: [0.8, 0, 0], rU: [1.05, 0, -0.1], rL: [0.05, 0, 0], lU: [0.4, 0, -0.6], lL: [0.5, 0, 0], hRU: [0.3, 0, 0.1], hRL: [-1.5, 0, 0], hRG: [0.7, 0, 0], hLU: [1.25, 0, -0.1], hLL: [-1.25, 0, 0], hLG: [0.4, 0, 0] },
    stampW: { spine: [0.05, 0, 0], chest: [0.12, 0, 0], head: [0.05, 0, 0], hRU: [1.7, 0, 0.1], hRL: [-1.4, 0, 0], hRG: [0.3, 0, 0], rU: [0.1, 0, 0.8], lU: [0.1, 0, -0.8] },
    stampT: { spine: [-0.45, 0, 0], chest: [-0.3, 0, 0], head: [0.6, 0, 0], hRU: [0.75, 0, 0.05], hRL: [-0.45, 0, 0], hLU: [0.5, 0, 0], hLL: [-0.8, 0, 0], hLG: [0.3, 0, 0], rU: [0.7, 0, 0.5], lU: [0.7, 0, -0.5] },
    drawn: { spine: [-0.6, 0, 0], chest: [-0.55, 0, 0], head: [-0.3, 0, 0], rU: [1.0, 0, -0.65], rL: [1.7, 0, 0], lU: [1.0, 0, 0.6], lL: [1.7, 0, 0], tA: [0.5, 0, 0], hRU: [0.9, 0, 0.05], hRL: [-1.15, 0, 0], hRG: [0.5, 0, 0], hLU: [0.9, 0, -0.05], hLL: [-1.15, 0, 0], hLG: [0.5, 0, 0] },
    flung: { spine: [0.18, 0, 0], chest: [0.3, 0, 0], head: [0.4, 0, 0], rU: [0.2, 0, 1.6], rL: [0.2, 0, 0], lU: [0.2, 0, -1.6], lL: [0.2, 0, 0], tA: [-1.1, 0, 0] },
    sing: { spine: [0.08, 0, 0], chest: [0.2, 0, 0], head: [0.35, 0, 0], rU: [0.35, 0, 1.0], rL: [0.4, 0, 0], lU: [0.35, 0, -1.0], lL: [0.4, 0, 0], tA: [-0.4, 0, 0] },
    kneel: { spine: [-0.5, 0, 0.1], chest: [-0.35, 0.15, 0], head: [-0.35, 0, 0.15], rU: [0.5, 0, 0.1], rL: [0.3, 0, 0], lU: [0.6, 0, -0.2], lL: [0.4, 0, 0], hRU: [0.35, 0, 0.1], hRL: [-1.7, 0, 0], hRG: [0.2, 0, 0], hLU: [1.4, 0, -0.1], hLL: [-1.4, 0, 0], hLG: [0.35, 0, 0] },
  },
};
const REST = { horse: H0, man: M0 };

export class IceAnim {
  constructor(rig, f, r) {
    this.rig = rig; this.root = rig.root; this.f = f; this.t = r() * 9; this.phase = r(); this.form = 'horse'; this.k = { horse: [1, 1, 1], man: [1, 1, 1] }; this.want = { horse: [1, 1, 1], man: [1, 1, 1] };
    this.cur = {}; this.T = {}; for (const F in REST) { this.cur[F] = {}; this.T[F] = {}; for (const n in REST[F]) { this.cur[F][n] = REST[F][n].slice(); this.T[F][n] = [0, 0, 0]; } }
    this.grow = 1; this.wet = null /* { floor, sink, front }: it is coming up out of water, or going back into it */; this.fl = { x: 0, z: 0, vx: 0, vz: 0 }; this.glow = 1; this.stepAt = 0; this.spin = 0; this.lean = 0; this.lastYaw = f.yaw; this.onStep = null; this.show('horse');
  }
  get b() { return this.rig.forms[this.form].b; }
  show(form) { this.form = form; for (const n in this.rig.forms) this.rig.forms[n].g.visible = n === form && this.grow > 0.01; const F = this.rig.forms[form]; this.rig.bones = F.b; this.rig.list = F.list; }
  /* a piece of this shape there (1) or gone (0): it grows back, and it goes at once */
  piece(i, on, form = this.form) { this.want[form][i] = on; if (!on) this.k[form][i] = 0; }
  flinch(dx, dz, k = 1) { this.fl.vx += dx * 1.7 * k; this.fl.vz += dz * 1.7 * k; }
  head(out) { return out.setFromMatrixPosition(this.b.head.matrixWorld); }
  heart(out) { return out.setFromMatrixPosition(this.b.chest.matrixWorld); }
  /* where the blow in hand is told: the blade, the lance, the slab, the tail, or the hoof that is up */
  hand(side, out) { const p = this.f.act && this.f.act.def.at_; if (p !== undefined && p >= 0) return this.probe(p, 1, out); if (this.form === 'horse') return this.head(out); return out.setFromMatrixPosition(this.b.rL.matrixWorld); }
  probe(i, j, out) { const P = PROBES[this.form][i], q = P[Math.min(j, P.length - 1)]; return out.set(q[1], q[2], q[3]).applyMatrix4(this.b[q[0]].matrixWorld); }
  dispose() { for (const n in this.rig.forms) { const F = this.rig.forms[n]; for (const m of F.meshes) if (m !== this.rig.mesh) m.geometry.dispose(); F.sk.dispose(); } this.rig.light.dispose(); this.rig.shell.dispose(); }
  mix(name, k) { const P = POSES[this.form][name]; if (k <= 0 || !P) return; const T = this.T[this.form]; for (const n in P) { const t = T[n], p = P[n]; t[0] += (p[0] - t[0]) * k; t[1] += (p[1] - t[1]) * k; t[2] += (p[2] - t[2]) * k; } }
  update(dt, s) {
    this.t += dt; const F = this.form, b = this.b, T = this.T[F], cur = this.cur[F], R0 = REST[F], horse = F === 'horse', A = s.action, d = A ? A.def : null, pose = d ? d.pose : null, t = A ? A.t : 0, stag = s.mode === 'stagger', hurt = this.f.mode === 'hurt';
    for (const n in R0) { const r = R0[n], q = T[n]; q[0] = r[0]; q[1] = r[1]; q[2] = r[2]; }
    let snap = 8, glow = 1, spin = 0, shiver = 0, gallop = false; const v = Math.hypot(s.vx, s.vz), on = (a, z) => smooth(a, z, t), wk = (at, r = 0.6) => on(0, at * r) * (1 - on(at - 0.12, at)), th = (at, a, z) => on(at - 0.12, at + 0.02) * (1 - on(a, z));
    if (stag) { this.mix('kneel', 1); snap = 9; glow = 0.5 + 0.2 * Math.sin(this.t * 19); }
    else if (hurt) { this.mix('kneel', 0.35); snap = 14; }
    else if (pose === 'charge') { const w = on(0, 0.35) * (1 - on(d.lunge[0] - 0.08, d.lunge[0])), go = on(d.lunge[0] - 0.08, d.lunge[0] + 0.05) * (1 - on(d.lunge[1], d.lunge[1] + 0.15)), bl = on(d.lunge[1], d.lunge[1] + 0.25) * (1 - on(d.dur - 0.35, d.dur)); this.mix('pawW', w); this.mix('run', go); this.mix('blown', bl); if (w > 0.1) { const p = Math.sin(t * 13); T.fRU[0] += 0.4 * p * w; T.fRL[0] += 0.4 * p * w; } gallop = go > 0.3; snap = 16; glow = 1 + 0.8 * w; }
    else if (pose === 'wheel') { this.mix('run', 0.8); gallop = v > 2.5; snap = 12; }
    else if (pose === 'stamp') { this.mix('rear', wk(d.at, 0.55)); this.mix('down', th(d.at, d.at + 0.55, d.dur - 0.1)); snap = t > d.at - 0.14 && t < d.at + 0.1 ? 34 : 8; }
    else if (pose === 'volley') { this.mix('tossW', wk(d.at, 0.5)); this.mix('tossT', th(d.at, d.at + 0.25, d.at + 0.7)); shiver = wk(d.at) * 0.6; snap = t > d.at - 0.14 && t < d.at + 0.1 ? 30 : 9; }
    else if (pose === 'rake') { this.mix('rakeW', on(0, d.at * 0.6) * (1 - on(d.at - 0.06, d.at + 0.06))); this.mix('rakeT', on(d.at - 0.06, d.at + 0.1) * (1 - on(d.at + 0.35, d.dur))); snap = t > d.at - 0.08 && t < d.at + 0.2 ? 26 : 11; }
    else if (pose === 'lash') { this.mix('lashW', on(0, d.at * 0.6) * (1 - on(d.at - 0.06, d.at + 0.08))); this.mix('lashT', on(d.at - 0.06, d.at + 0.1) * (1 - on(d.at + 0.35, d.dur))); snap = t > d.at - 0.08 ? 24 : 11; }
    else if (pose === 'thrust') { this.mix('thrustW', wk(d.at, 0.55)); this.mix('thrustT', th(d.at, d.at + 0.45, d.dur - 0.05)); snap = t > d.at - 0.14 && t < d.at + 0.12 ? 34 : 10; }
    else if (pose === 'fall') { this.mix('fallW', wk(d.at, 0.5)); this.mix('fallT', th(d.at, d.stuck, d.dur - 0.05)); snap = t > d.at - 0.14 && t < d.at + 0.1 ? 34 : 8; }
    else if (pose === 'spin') { this.mix('spinW', on(0, d.at * 0.55) * (1 - on(d.at - 0.05, d.at + 0.05))); this.mix('spinT', on(d.at - 0.05, d.at + 0.05) * (1 - on(d.at + 0.5, d.dur))); spin = -TAU * smooth(d.at - 0.06, d.at + 0.34, t); snap = 14; }
    else if (pose === 'spines') { this.mix('driveW', wk(0.5, 0.6)); this.mix('driveT', th(0.5, d.dur - 0.6, d.dur - 0.1)); snap = t > 0.36 && t < 0.62 ? 32 : 8; glow = 1 + 0.8 * th(0.5, d.dur - 0.6, d.dur); }
    else if (pose === 'mstamp') { this.mix('stampW', wk(d.at, 0.55)); this.mix('stampT', th(d.at, d.at + 0.45, d.dur - 0.05)); snap = t > d.at - 0.14 && t < d.at + 0.1 ? 34 : 10; }
    else if (pose === 'burst') { const w = on(0, 0.35) * (1 - on(d.land - 0.08, d.land)); this.mix('drawn', w); this.mix('flung', th(d.land, d.land + 0.4, d.dur - 0.1)); shiver = w; glow = 1 + 2 * w; snap = t > d.land - 0.1 ? 26 : 9; }
    else if (pose === 'call') { this.mix('sing', on(0, 0.4) * (1 - on(d.dur - 0.4, d.dur))); shiver = 0.35; glow = 1.9; }
    else if (pose === 'scatter') { shiver = 1; this.mix(t < 0.5 ? 'drawn' : 'sing', 1); glow = 2.2; snap = 12; }
    else if (pose === 'rise') { const q = (a, z) => smooth(a, z, t); this.mix('drawn', 1 - q(0.3, 0.7)); this.mix('reach', q(0.3, 0.75) * (1 - q(1.15, 1.45))); this.mix('rear', q(1.1, 1.45) * (1 - q(1.62, 1.86))); this.mix('down', q(1.62, 1.86) * (1 - q(1.95, 2.15))); this.mix('tossW', q(1.95, 2.12) * (1 - q(2.14, 2.24))); this.mix('tossT', q(2.14, 2.26) * (1 - q(2.3, 2.6))); snap = t > 1.6 && t < 2.4 ? 20 : 10; glow = 1 + 0.8 * q(2.0, 2.3) * (1 - q(2.4, 2.7)); }
    else if (!s.alert) { if (horse) this.mix('drink', 1); snap = 3.5; glow = 0.7; }
    /* its gait: a walk and a trot with the legs in pairs across, a gallop with them in pairs before and behind */
    const mv = sat(v / 0.8) * (stag ? 0 : pose && !gallop && pose !== 'charge' && pose !== 'wheel' ? 0.3 : 1), dir = s.vx * -Math.sin(s.yaw) + s.vz * -Math.cos(s.yaw) < -0.2 ? -1 : 1;
    if (mv > 0.02) {
      this.phase = (this.phase + dir * dt * (gallop ? 2.4 : 0.55 + v * (horse ? 0.3 : 0.32)) + 1) % 1; const ph = this.phase * TAU, am = (gallop ? 0.85 : horse ? 0.36 + Math.min(v, 5) * 0.05 : 0.42 + Math.min(v, 4) * 0.05) * mv;
      const legs = horse ? [['fR', 0, 0], ['fL', gallop ? 0.5 : Math.PI, 0], ['hR', Math.PI, 1], ['hL', gallop ? Math.PI + 0.5 : 0, 1]] : [['hR', 0, 1], ['hL', Math.PI, 1]];
      for (const [n, off, hind] of legs) { const a = ph + off, sw = Math.sin(a), up = Math.max(0, Math.cos(a)); T[n + 'U'][0] += am * sw + (hind ? 0.25 * up * am : 0); T[n + 'L'][0] -= (hind ? 1.0 : 1.7) * up * am; if (hind) T[n + 'G'][0] += 0.75 * up * am; T[n + 'H'][0] -= 0.7 * up * am; }
      if (gallop) { T.hips[0] += 0.12 * Math.sin(ph); T.neck[0] -= 0.12 * Math.sin(ph); } else if (horse) { T.neck[0] += 0.05 * Math.sin(ph * 2) * mv; T.chest[1] += 0.05 * Math.sin(ph) * mv; } else { T.chest[1] += 0.12 * Math.sin(ph) * mv; T.rU[0] -= 0.2 * Math.sin(ph) * mv; T.lU[0] += 0.2 * Math.sin(ph) * mv; }
      const st = Math.floor(this.phase * (gallop ? 2 : horse ? 4 : 2)); if (st !== this.stepAt) { this.stepAt = st; if (this.onStep) this.onStep(gallop ? 1 : horse ? 0.45 : 0.7); }
    }
    /* it breathes, its tail swings, its head keeps its mark */
    const br = Math.sin(this.t * 1.3); T.chest[0] += 0.02 * br; T.tA[1] += 0.18 * Math.sin(this.t * 1.1); T.tB[1] += 0.2 * Math.sin(this.t * 1.1 - 0.8); if (horse) { T.sB[0] += 0.05 * Math.sin(this.t * 0.9); T.jaw[0] -= 0.05 + 0.04 * br; } else { T.rU[2] += 0.03 * br; T.lU[2] -= 0.03 * br; }
    if (s.look && !stag && (!pose || pose === 'call')) { const ly = clamp(angDelta(s.yaw, Math.atan2(-(s.look.x - s.x), -(s.look.z - s.z))), -1.5, 1.5); if (horse) { T.neck[1] += ly * 0.35; T.neck2[1] += ly * 0.35; T.head[1] += ly * 0.25; } else { T.chest[1] += ly * 0.3; T.head[1] += ly * 0.5; } }
    if (shiver > 0.01) for (const n of ['chest', 'neck', 'head', 'crestA', 'crestB', 'rU', 'lU', 'sA']) if (T[n]) { T[n][0] += (Math.random() - 0.5) * 0.12 * shiver; T[n][2] += (Math.random() - 0.5) * 0.12 * shiver; }
    const fl = this.fl; fl.vx += (-fl.x * 80 - fl.vx * 10) * dt; fl.vz += (-fl.z * 80 - fl.vz * 10) * dt; fl.x += fl.vx * dt; fl.z += fl.vz * dt;
    const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), lx = clamp(fl.x * cy - fl.z * sy, -0.6, 0.6), lz = clamp(fl.x * sy + fl.z * cy, -0.6, 0.6); if (horse) { T.neck[0] += lz * 0.4; T.neck[1] -= lx * 0.5; T.chest[2] -= lx * 0.2; } else { T.spine[0] += lz * 0.4; T.spine[2] -= lx * 0.4; }
    /* it leans into a turn */
    if (dt > 1e-6) { const w = clamp(angDelta(this.lastYaw, s.yaw) / dt, -4, 4); this.lean = damp(this.lean, horse ? w * Math.min(v, 6) * 0.012 : 0, 6, dt); } this.lastYaw = s.yaw;
    const kq = 1 - Math.exp(-snap * dt);
    for (const n in R0) { const c = cur[n], q = T[n]; c[0] += (q[0] - c[0]) * kq; c[1] += (q[1] - c[1]) * kq; c[2] += (q[2] - c[2]) * kq; b[n].rotation.set(c[0], c[1], c[2]); }
    /* what is there of it, and what is not */
    for (let i = 0; i < 3; i++) { const k = this.k[F]; k[i] = this.want[F][i] ? Math.min(1, k[i] + dt * 2.2) : 0; const q = Math.max(0.0001, k[i]) * (pose === 'burst' && i === 0 && horse ? 1 + 0.3 * th(d.land, d.land + 0.3, d.dur) : 1); for (const n of PIECE_BONES[F][i]) b[n].scale.setScalar(q); }
    const g = this.rig.forms[F].g; g.visible = this.grow > 0.01;
    this.root.position.set(s.x, s.y, s.z); this.root.rotation.set(0, s.yaw + spin, this.lean); this.root.scale.setScalar(Math.max(0.001, this.grow));
    /* the hips ride where the lowest hoof lets them */
    const hy = this.rig.forms[F].rest.hips.y; b.hips.position.y = hy; this.root.updateMatrixWorld(true);
    let lo = 1e9; for (const q of HOOVES[F]) lo = Math.min(lo, _a.set(q[1], q[2], q[3]).applyMatrix4(b[q[0]].matrixWorld).y); b.hips.position.y = hy - clamp((lo - s.y) / Math.max(this.grow, 0.05), -1.2, 1.2) + (gallop ? 0.1 * Math.max(0, Math.sin(this.phase * TAU * 2)) : 0); this.root.updateMatrixWorld(true);
    { const w = this.wet, u = this.rig.u.uForm.value, sh = !w || w.sink < 0.15; if (w) { u.set(w.floor, w.sink, w.front, 1); this.rig.u.uFormAt.value.set(s.x, s.z); } else u.w = 0; const F_ = this.rig.forms[F]; F_.meshes[0].castShadow = F_.meshes[1].castShadow = sh; F_.meshes[2].visible = !w || w.front > 1.5; }
    /* the light in its seams, and what comes off it: breath of frost, and meltwater */
    this.glow = damp(this.glow, glow, 9, dt); const gk = this.glow * (0.88 + 0.12 * Math.sin(this.t * 2.3)); this.rig.light.color.setRGB(COLD[0] * gk, COLD[1] * gk, COLD[2] * gk); const e = 0.012 * this.glow; this.rig.u.uGlow.value.setRGB(e * 0.35, e * 1.2, e * 1.8);
    if (G.fx && this.root.visible && this.grow > 0.5 && !(this.wet && this.wet.front < 1.5)) {
      const S = G.fx.soft; if (Math.random() < dt * 7) { const bn = [b.chest, b.hips, b.head, b.spine][Math.floor(Math.random() * 4)]; _a.setFromMatrixPosition(bn.matrixWorld); S.emit(_a.x + (Math.random() - 0.5) * 0.7, _a.y - 0.2, _a.z + (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.3 + s.vx * 0.3, -0.25 - Math.random() * 0.3, (Math.random() - 0.5) * 0.3 + s.vz * 0.3, 1.3 + Math.random(), 0.14, 0.8, 0.9, 0.95, 0.1, 0.02, 0.6, 0.3); }
      if (Math.random() < dt * 2.5) { this.head(_a); const k = horse ? 0.6 : 0.2; _a.x -= Math.sin(s.yaw) * k; _a.z -= Math.cos(s.yaw) * k; S.emit(_a.x, _a.y - 0.2, _a.z, -Math.sin(s.yaw) * 0.9, -0.1, -Math.cos(s.yaw) * 0.9, 1.0, 0.07, 0.85, 0.93, 0.97, 0.11, 0.05, 1.2, 0.3); }
      if (Math.random() < dt * 6) { const bn = [b.head, b.tB, b.chest, horse ? b.sB : b.rH, b.hips][Math.floor(Math.random() * 5)]; _a.setFromMatrixPosition(bn.matrixWorld); G.fx.soft.emit(_a.x + (Math.random() - 0.5) * 0.3, _a.y - 0.2, _a.z + (Math.random() - 0.5) * 0.3, 0, -0.2, 0, 0.7, 0.028, 0.7, 0.85, 0.95, 0.8, 9.8); }
    }
  }
}
