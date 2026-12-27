/* global THREE */
/* Water's great gate, drawn for a choice (Session 3712): the gate itself, after the key frame (OG-037). Rings of pale stone one
   inside the next, each set further back than the one within it, going down out of sight at both ends; before them a spine of two
   tall slabs, uneven, with a dark slit between; the round sign over the slit; the writing up every edge and round every ring.
   One maker for both drafts, by its numbers: out in the lake (A), or at the bottom of the hall (B) */
import { Stone, Script, gateStone } from './ironhaven-greatgate-stone.js';

const PI = Math.PI;
const PALE = [0xc2bead, 0xbab6a6, 0xb2af9f, 0xaba899, 0xa5a294], DARK = 0x23282a;
/* `F`: the frame, its zero the middle of the slit's foot. `o`: rings [r0, r1, d, deep, from, to, gone], in metres and radians */
export function greatGate(F, o) {
  const S = new Stone(o.seed || 3712, o.lit || 1), W = new Script(), solid = [], cy = o.cy, z = o.z || 1, G = o.glyph || 0.5, P = o.power || 1;
  /* the rings */
  o.rings.forEach(([r0, r1, d0, deep, a0, a1, gone], i) => {
    const mid = (r0 + r1) / 2, th = r1 - r0, c = th * 0.15, k0 = P * (o.fade ? o.fade[i] : 1), e = Math.min(0.5, th * 0.09), at = (s, r, d) => { const a = PI - s / mid; return F(Math.cos(a) * r, cy + Math.sin(a) * r, d); };
    const prof = [[r0, d0 + deep, 0.5], [r0, d0 + e, 0.62], [r0 + e, d0], [mid - c, d0], [mid - c + 0.12, d0 + 0.45, 0.7], [mid + c - 0.12, d0 + 0.45, 0.72], [mid + c, d0, 0.7], [r1 - e, d0], [r1, d0 + e, 1.04], [r1, d0 + deep, 0.9]];
    S.ink(PALE[i % 5]);
    const out = (s) => gone && gone.some(([g0, g1]) => s / mid > g0 && s / mid < g1);
    S.sweep(at, a0 * mid, a1 * mid, 3.6 * z, prof, { jit: 0.34 * z, fine: 2, skip: out, each(k, s0, s1, jr, jd) {
      const on = (r, d) => (s, w) => at(s, (typeof r === 'function' ? r(w) : r) + jr, d + jd), op = { step: 1.7 * z, from: i * 311 };
      W.lane = i * 9; W.strip(on((w) => mid + w * (c - 0.3 * z), d0 + 0.42), s0, s1, c - 0.3 * z, G, k0, op);
      { const r = r0 + e + 0.45 * z; W.strip(on((w) => r + w * 0.07 * z, d0 - 0.03), s0, s1, 0.07 * z, 0, k0 * 0.85, op); }
      const a = PI - (s0 + s1) / 2 / mid, hl = (s1 - s0) / 2; if (Math.sin(a) > -0.6) solid.push([Math.cos(a) * mid, cy + Math.sin(a) * mid, d0 + deep / 2, Math.abs(Math.cos(a)) * th / 2 + Math.abs(Math.sin(a)) * hl, Math.abs(Math.sin(a)) * th / 2 + Math.abs(Math.cos(a)) * hl, deep / 2]);
    } });
    /* what lies between this ring and the next, set back in the dark */
    const nx = o.rings[i + 1]; if (nx) { S.ink(0x3a403f, 2); const g0 = r1 - 0.6, g1 = nx[0] + 0.6, dd = Math.min(d0 + deep, nx[2] + nx[3]) - 0.6; S.sweep(at, a0 * mid, a1 * mid, 6 * z, [[g0, dd + 1], [g0, dd], [g1, dd], [g1, dd + 1]], { jit: 0 }); }
  });
  /* the spine: a pair of tall slabs and a lower pair outside them, their heads broken off aslant */
  o.slabs.forEach(([u0, u1, d0, deep, y0, y1, side], i) => {
    const w = u1 - u0, H = y1 - y0, lean = 0.1, at = (s, r, d) => { const k = 1 - lean * s / H, top = s > H - 0.01 ? (r - 0.5) * w * 0.55 * (i % 2 ? -1 : 1) : 0; return F(side * (u0 + r * w * k), y0 + s + top, d + (d > d0 + 1 ? 0 : s * 0.018)); };
    const e = 0.09, c = o.wide ? 0.18 : 0.16; S.ink(PALE[i > 1 ? 1 : 0]);
    S.sweep(at, 0, H, 4.6 * z, [[0, d0 + deep, 0.45], [0, d0 + 0.5, 0.6], [e, d0], [0.5 - c, d0], [0.5 - c + 0.02, d0 + 0.4, 0.7], [0.5 + c - 0.02, d0 + 0.4, 0.72], [0.5 + c, d0, 0.7], [1 - e, d0], [1, d0 + 0.5, 0.95], [1, d0 + deep, 0.85]], { jit: 0.02, fine: 1, each(k, s0, s1, jr, jd) {
      const on = (r, h, d) => (s, q) => at(Math.min(s, H - 0.02), r + q * h / w + jr, d + jd), op = { step: 2.4 * z, from: 900 + i * 77 }; W.lane = 50 + i * 9;
      W.strip(on(0.5, (c - 0.03) * w, d0 + 0.37), s0, s1, (c - 0.03) * w, G, P, op);
      for (const r of [e + 0.4 * z / w]) W.strip(on(r, 0.08 * z, d0 - 0.03), s0, s1, 0.08 * z, 0, P, op);
    } });
    /* and on its outer side, which is what one sees who comes from there */
    W.lane3((s, q) => at(Math.min(s, H - 1.5), 1 + 0.05 / w + 0.012, d0 + deep * 0.36 + q * 0.7 * z), 2, H - 1.6, 0.7 * z, G, P * (o.side || 0.7), { step: 5 });
    const m = (u0 + u1) / 2 * side; solid.push([m, y0 + H / 2, d0 + deep / 2, w / 2, H / 2, deep / 2]);
  });
  /* within the slit: its two sides carry the writing in, and it goes into the dark */
  const L = o.slit; S.ink(DARK, 2).block(F, -L.hw - 0.4, L.hw + 0.4, L.y0 - 1, o.slabs[1][5] - 6, L.deep, L.deep + 1);
  if (!L.shut) for (const s of [-1, 1]) { W.lane3((y, w) => F(s * (L.hw - 0.05), y, L.deep * 0.33 + w * 0.8 * z), L.y0 + 0.4, L.y1, 0.8 * z, G * 0.8, P * 1.2, { step: 3 }); W.strip((y, w) => F(s * (L.hw - 0.05), y, L.deep * 0.72 + w * 0.12), L.y0 + 0.4, L.y1, 0.12, 0, P * 0.9, { step: 3 }); }
  /* the stone over the slit, and the round sign on it */
  { const g = o.sign, hw = L.hw + 0.9 * z; S.ink(PALE[0]).block(F, -hw, hw, L.y1, g.y + g.r * 1.9, 0.9 * z, 4 * z);
    const f = 0.35 * z, ring = (r, h, size, str) => W.strip((s, w) => { const a = s / r; return F(Math.cos(a) * (r + w * h), g.y + Math.sin(a) * (r + w * h), -f); }, 0, PI * 2 * r, h, size, str, { step: 0.7 * z });
    /* a round boss of stone that stands before both slabs, for it to be cut in */
    S.ink(PALE[2]); const N = 28, B = (a, r, d) => F(Math.cos(a) * r, g.y + Math.sin(a) * r, d); for (let i = 0; i < N; i++) { const a = i / N * 2 * PI, b = (i + 1) / N * 2 * PI, R = g.r * 1.12; S.tri(B(a, R, -0.28 * z), B(b, R, -0.28 * z), F(0, g.y, -0.28 * z), [Math.cos(a) * R, Math.sin(a) * R], [Math.cos(b) * R, Math.sin(b) * R], [0, 0], 0.95); S.quad(B(a, R, -0.28 * z), B(b, R, -0.28 * z), B(b, R, 1), B(a, R, 1), [a * R, 0], [b * R, 0], [b * R, 1.3], [a * R, 1.3], 0.7); }
    ring(g.r * 0.98, 0.13 * z, 0, P * 1.5); ring(g.r * 0.74, g.r * 0.13, G * 0.7, P * 1.3); ring(g.r * 0.5, 0.1 * z, 0, P * 1.5); ring(g.r * 0.2, 0.09 * z, 0, P * 1.6);
    const bar = (u0, y0, u1, y1, h, str = 1.5) => { const l = Math.hypot(u1 - u0, y1 - y0), nx = -(y1 - y0) / l, ny = (u1 - u0) / l; W.strip((s, w) => F(u0 + (u1 - u0) * s / l + nx * w * h, y0 + (y1 - y0) * s / l + ny * w * h, -f), 0, l, h, 0, P * str); };
    for (const [c, s] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) bar(c * g.r * 0.2, g.y + s * g.r * 0.2, c * g.r * 1.12, g.y + s * g.r * 1.12, 0.1 * z);
    /* water's own mark over it: three waves, one over the other, where the wind's gate has its arrow */
    for (let k = 0; k < 3; k++) { const y = g.y + g.r * (1.36 + k * 0.24), w = hw * 0.8; W.strip((s, q) => F(-w + s, y + Math.sin(s / w * PI) * g.r * 0.09 + q * 0.1 * z, 0.9 * z - 0.05), 0, w * 2, 0.1 * z, 0, P * 1.4, { step: 0.3 * z }); }
    if (L.shaft) W.lane3((y, w) => F(w * L.hw * 0.45, y, L.deep - 0.1), g.y + g.r * 2, o.slabs[1][5] - 7, L.hw * 0.45, G * 0.8, P * 1.1);
  }
  return { S, W, solid };
}
/* a hill of the country's own rock behind the outdoor rings: a grid of heights, steep where it is cut and grassed where it is flat */
export function hill(S, F, { hu, d0, d1, top, foot, seed = 7, step = 3.2, roof, brow }) {
  const R = (i, j) => { let v = Math.imul(i + seed * 131, 374761393) ^ Math.imul(j + seed * 17, 668265263); v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (R(i, j) * (1 - a) + R(i + 1, j) * a) * (1 - b) + (R(i, j + 1) * (1 - a) + R(i + 1, j + 1) * a) * b; };
  const nu = Math.ceil(hu * 2 / step), nd = Math.ceil((d1 - d0) / step), hs = [];
  for (let j = 0; j <= nd; j++) for (let i = 0; i <= nu; i++) {
    const u = -hu + hu * 2 * i / nu + (R(i, j) - 0.5) * step * 0.55, d = d0 + (d1 - d0) * j / nd + (j ? (R(j, i + 90) - 0.5) * step * 0.55 : 0), rr = Math.hypot(u / hu, Math.max(0, d - d0 - 8) / (d1 - d0 - 8));
    let h = foot + (top - foot) * Math.pow(Math.max(0, 1 - Math.pow(rr, 2.3)), 0.62) * (0.82 + 0.36 * noise(u * 0.05 + 3, d * 0.05)) + (noise(u * 0.16, d * 0.16) - 0.5) * 9 + (noise(u * 0.07 + 9, d * 0.07 + 4) - 0.5) * 12 * (brow ? 1 : 0);
    const t = 7.5, k = h / t, f = k - Math.floor(k); h = (Math.floor(k) + Math.min(1, Math.pow(f, 3.2) * 1.25)) * t * 0.65 + h * 0.35; if (brow) h = foot + (h - foot) * brow(u, d); if (roof) h = Math.min(h, roof(u, d)); hs.push([F(u, h, d), [u, d], h]);
  }
  for (let j = 0; j < nd; j++) for (let i = 0; i < nu; i++) { const a = hs[j * (nu + 1) + i], b = hs[j * (nu + 1) + i + 1], c = hs[(j + 1) * (nu + 1) + i + 1], d = hs[(j + 1) * (nu + 1) + i]; const s = 0.88 + 0.24 * R(i * 3, j * 5); S.tri(a[0], b[0], c[0], a[1], b[1], c[1], s); S.tri(a[0], c[0], d[0], a[1], c[1], d[1], s * 0.96); }
}
/* a mesh with some of its faces left out: `keep(x, y, z)` of a face's middle. The first is put by, never changed */
export function without(mesh, keep, name) {
  const g0 = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry, P = g0.attributes.position.array, n = P.length / 9, on = [], K = g0.attributes.aSurf && g0.attributes.aSurf.array, O = new THREE.Vector3();   /* a kit mesh is built in the world's own metres, whatever its place is set to */
  for (let i = 0; i < n; i++) { const k = i * 9; if (keep((P[k] + P[k + 3] + P[k + 6]) / 3 + O.x, (P[k + 1] + P[k + 4] + P[k + 7]) / 3 + O.y, (P[k + 2] + P[k + 5] + P[k + 8]) / 3 + O.z, K ? K[i * 6] : 0)) on.push(i); }
  const g = new THREE.BufferGeometry(); for (const id in g0.attributes) { const A = g0.attributes[id], s = A.itemSize * 3, out = new A.array.constructor(on.length * s); on.forEach((i, j) => out.set(A.array.subarray(i * s, i * s + s), j * s)); g.setAttribute(id, new THREE.BufferAttribute(out, A.itemSize, A.normalized)); }
  g.computeBoundingSphere(); const m = new THREE.Mesh(g, mesh.material); m.name = name; m.position.copy(O); m.matrixAutoUpdate = false; m.updateMatrix(); m.castShadow = mesh.castShadow; m.receiveShadow = mesh.receiveShadow; m.renderOrder = mesh.renderOrder; return m;
}
export { gateStone, Stone, Script };
