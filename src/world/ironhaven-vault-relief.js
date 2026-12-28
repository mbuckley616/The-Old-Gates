/* global THREE */
/* THE LAST CARVING of the Vault of the Tide (Session 3663; it was three pegs with round heads). Seven metres square, cut 40 cm deep in the
   green marble. Three robed people seen from behind stand hand in hand in the water, and one of them holds up a small light. Rings of
   pearl go out from their feet, and round them, under their feet and over their heads, goes something very great: a wave, or
   what lies under one. It says no more than that and has no words (docs/regions/ironhaven-dungeons.md keeps what it is for).

   It is a field of heights (`cut`), worked out once: the mesh is bent by it, and its slopes, its shade and what is pearl, pale or light
   are laid in two small textures, so that near by there is more to see than the mesh has corners for. It has its own light: the small
   light in the stone falls on all the rest, the pool throws a moving glimmer up from below, and both grow as one comes near (`uNear`). */
import { drain } from '../core/util.js';
import { lambert } from '../render/shared.js';
import { VAULT_U, PARS, WETTED } from './ironhaven-vault-stone.js';

const PI = Math.PI, TAU = PI * 2, N = 400, SIDE = 7, DEEP = 0.42, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, dome = (s) => Math.sqrt(Math.max(0, 1 - s * s));
export const RELIEF_U = { uNear: { value: 0 } };
/* the light one of them holds up, in the slab's own measure (−1 to 1, y up) */
const LAMP = [0.345, 0.27], FEET = -0.36;
/* [where it stands, how tall] */
const PEOPLE = [[-0.215, 0.53], [0, 0.46], [0.215, 0.56]];
/* the great shape: from a thin end over their heads, down by the right, under them, up by the left and over again to where it curls in */
const FROM = 1.95, LONG = 7.0, mid = (f) => 0.80 - 0.05 * sm(0.5, 3.2, f) - 0.13 * (f / LONG) ** 2, wide = (f) => 0.012 + 0.165 * sm(0, 3.2, f) - 0.062 * sm(4.6, LONG, f), tip = (() => { const a = FROM - LONG, r = mid(LONG) - 0.065; return [Math.cos(a) * r, Math.sin(a) * r]; })();
const segment = (x, y, a, b, r) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) / r; };
const curl = (x, y, cx, cy, r, turn) => { const d = Math.hypot(x - cx, y - cy) / r; if (d >= 1) return 0; const f = d * 1.7 - turn * Math.atan2(y - cy, x - cx) / TAU, s = Math.abs(f - Math.floor(f) - 0.5) * 2; return (0.36 + 0.42 * sm(0.05, 0.75, 1 - s)) * dome(d * 0.94) ** 0.5; };
const crests = Array.from({ length: 9 }, (_, i) => { const f = 1.5 + i * 0.5, a = FROM - f, r = Math.min(mid(f) + wide(f) * 0.9, 0.86 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))), s = 0.066 + 0.02 * Math.sin(i * 2.1 + 1); return [Math.cos(a) * r, Math.sin(a) * r, s]; });
const out = [0, 0, 0, 0];   /* height, pearl, pale, light */
function cut(x, y) {
  let h = 0.1, pearl = 0, pale = 0, light = 0; const put = (v, p = 0, w = 0, l = 0) => { if (v > h) { h = v; pearl = p; pale = w; light = l; } }, edge = Math.max(Math.abs(x), Math.abs(y));
  if (edge > 0.925) { const e = (edge - 0.925) / 0.075; h = 0.62 * sm(0, 0.12, e) - 0.16 * sm(0.14, 0.02, Math.abs(e - 0.5)); pearl = Math.abs(e - 0.5) < 0.1 ? 1 : 0; out[0] = Math.max(h, 0.1); out[1] = pearl; out[2] = 0; out[3] = 0; return; }
  /* still water behind it all, in low rows */
  const r = Math.hypot(x, y), th = Math.atan2(y, x), row = Math.sin((y + 0.016 * Math.sin(x * 13 + y * 5)) * 46); h += r > 0.76 ? 0.05 * sm(-0.2, 1, row) : 0;
  /* the rings, lying down; and the rays of the light */
  const e = Math.hypot(x, (y - FEET) / 0.36), k = (e - 0.13) / 0.092, near = Math.abs(k - Math.round(k)) * 0.092; if (k > -0.4 && k < 5.45) { const g = sm(0.021, 0.008, near) * (1 - 0.1 * k); h += 0.09 * g; if (g > 0.5) pearl = 1; }
  { const dx = x - LAMP[0], dy = y - LAMP[1], d = Math.hypot(dx, dy), a = Math.atan2(dy, dx) / TAU * 18, n = Math.round(a), off = Math.abs(a - n) / 18 * TAU * d; if (d > 0.075 && d < (n % 2 ? 0.15 : 0.22) && off < 0.0065) { h += 0.07; pearl = 1; } }
  /* the great shape */
  if (r > 0.42) for (let t = 0; t < 2; t++) { const f = ((FROM - th) % TAU + TAU) % TAU + TAU * t; if (f > LONG) continue; const w = wide(f), s = (r - mid(f)) / w; if (Math.abs(s) >= 1) continue;
    const g = Math.abs(Math.sin((s * 1.7 + 0.14 * Math.sin(f * 3)) * PI)), v = 0.12 + (0.2 + 0.62 * sm(0, 2.6, f)) * dome(s) - 0.09 * sm(0.5, 0.04, g) + 0.012 * Math.sin(f * 60) * sm(0.5, 1, g) * (s > 0 ? 1 : 0); put(v, Math.abs(s * 1.7 + 0.14 * Math.sin(f * 3) + 1) * w < 0.0125 && w > 0.05 ? 1 : 0); }
  if (y > 0.3) { const v = curl(x, y, tip[0], tip[1], 0.155, 1) * 1.05; put(v, v > 0.1 && v < 0.5 && Math.hypot(x - tip[0], y - tip[1]) < 0.12 ? 1 : 0); }
  if (r > 0.6) for (const c of crests) if (Math.abs(x - c[0]) < c[2] && Math.abs(y - c[1]) < c[2]) put(curl(x, y, c[0], c[1], c[2], -1) * 0.8);
  /* the people. Each stands a little before the last, its robe in folds that are deep at the foot */
  if (Math.abs(x) < 0.42 && y > -0.42 && y < 0.36) {
  PEOPLE.forEach(([px, tall], i) => { const v = (y - FEET + 0.012 * Math.cos((x - px) * 34)) / tall, u = x - px;
    if (v > 0 && v < 0.83) { const hw = v < 0.7 ? 0.118 - 0.044 * sm(0, 0.62, v) : 0.074 * dome((v - 0.7) / 0.135) ** 0.8 + 0.012, s = u / hw; if (Math.abs(s) < 1) { const fold = Math.cos((s * 2.6 + 0.25 * Math.sin(v * 5 + i * 2) + i * 0.4) * PI); put(0.42 + 0.36 * dome(s) + 0.085 * fold * (1 - sm(0.1, 0.72, v)) * dome(s) - 0.05 * sm(0.016, 0.004, Math.abs(v - 0.47)), 0, 1); } }
    const hx = u / 0.05, hy = (v * tall - 0.9 * tall) / 0.062; if (hx * hx + hy * hy < 1) put(0.5 + 0.4 * dome(Math.hypot(hx, hy)) - 0.06 * sm(0.2, 0.02, Math.abs(hx)) * sm(0.2, -0.8, hy), 0, 1); });
  const at = (i, s, up) => [PEOPLE[i][0] + s * 0.062, FEET + PEOPLE[i][1] * up], arm = (a, b, w = 0.023) => { const s = segment(x, y, a, b, w); if (s < 1) put(0.6 + 0.24 * dome(s), 0, 1); };
  for (const i of [0, 1]) { const m = [(PEOPLE[i][0] + PEOPLE[i + 1][0]) / 2, FEET + 0.2]; arm(at(i, 1, 0.71), m); arm(m, at(i + 1, -1, 0.71)); const s = Math.hypot(x - m[0], y - m[1]) / 0.03; if (s < 1) put(0.66 + 0.22 * dome(s), 0, 1); }
  arm(at(2, 1, 0.72), [0.318, 0.09]); arm([0.318, 0.09], [LAMP[0], LAMP[1] - 0.045], 0.02);
  { const s = Math.hypot(x - LAMP[0], y - LAMP[1]) / 0.043; if (s < 1) put(0.62 + 0.36 * dome(s), 0, 0, 1); }
  }
  out[0] = h; out[1] = pearl; out[2] = pale; out[3] = light;
}
/* its slopes, how shut in each place is, and what it is of */
let baked = null;
const bake = () => drain(relieved());
/* the same a few rows at a time, for a hall made as one walks up to its door (Session 3880) */
export function* relieved() {
  if (baked) return baked; const H = new Float32Array(N * N), of = new Uint8Array(N * N * 4), way = new Uint8Array(N * N * 4), at = (i, j) => H[Math.min(N - 1, Math.max(0, j)) * N + Math.min(N - 1, Math.max(0, i))];
  for (let j = 0; j < N; j++) for (let i = (j % 8 || (yield), 0); i < N; i++) { cut((i + 0.5) / N * 2 - 1, (j + 0.5) / N * 2 - 1); const o = j * N + i; H[o] = out[0]; of[o * 4] = out[1] * 255; of[o * 4 + 1] = out[2] * 255; of[o * 4 + 2] = out[3] * 255; of[o * 4 + 3] = 255; }
  const soft = (R) => { let A = H; for (const [dx, dy] of [[1, N], [N, 1]]) { const B = new Float32Array(N * N); for (let q = 0; q < N; q++) { let s = 0; const g = (i) => A[q * dy + Math.min(N - 1, Math.max(0, i)) * dx]; for (let i = -R; i <= R; i++) s += g(i); for (let i = 0; i < N; i++) { B[q * dy + i * dx] = s / (2 * R + 1); s += g(i + R + 1) - g(i - R); } } A = B; } return A; }, A = soft(5), B = soft(17);
  yield; const m = DEEP / (SIDE / N) / 2; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * N + i, x = -(at(i + 1, j) - at(i - 1, j)) * m, y = -(at(i, j + 1) - at(i, j - 1)) * m, l = Math.hypot(x, y, 1); way[o * 4] = (x / l * 0.5 + 0.5) * 255; way[o * 4 + 1] = (y / l * 0.5 + 0.5) * 255; way[o * 4 + 2] = Math.min(1, Math.max(0.12, 1 - 2.6 * Math.max(0, A[o] - H[o]) - 1.5 * Math.max(0, B[o] - H[o]))) * 255; way[o * 4 + 3] = 255; }
  /* what it is of has soft edges, and the drawing finds the line in them again: else pearl has steps along it */
  yield; { const c = of.slice(); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) for (let q = 0; q < 3; q++) { const o = (j * N + i) * 4 + q; of[o] = (c[o] * 4 + 2 * (c[o - 4] + c[o + 4] + c[o - N * 4] + c[o + N * 4]) + c[o - N * 4 - 4] + c[o - N * 4 + 4] + c[o + N * 4 - 4] + c[o + N * 4 + 4]) / 16; } }
  const tex = (d) => { const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  return (baked = { fair: soft(2), way: tex(way), of: tex(of) });
}
/* `mid`: the middle of the slab; `yaw`: which way along the wall its own right is, as [x, z]; `water`: the uniforms of
   the water it stands in, for the last pool's is not the hall's. It looks out at right angles to that */
export function relief(k, mid3, right, water) {
  const { fair, way, of } = bake(), n = 76, [cx, cy, cz] = mid3, [rx, rz] = right, fx = -rz, fz = rx, face = fx * (26 - cx) + fz * (25 - cz) > 0 ? 1 : -1, ox = fx * face, oz = fz * face, p = [], uv = [], nor = [], ix = [], hs = SIDE / 2;
  const add = (u, v, h) => { p.push(cx + rx * u * hs + ox * h, cy + v * hs, cz + rz * u * hs + oz * h); uv.push(u * 0.5 + 0.5, v * 0.5 + 0.5); nor.push(ox, 0, oz); };
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const a = Math.min(N - 1, Math.floor(i / n * N)), b = Math.min(N - 1, Math.floor(j / n * N)); add(i / n * 2 - 1, j / n * 2 - 1, fair[b * N + a] * DEEP); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = b + n + 1, d = a + n + 1; ix.push(a, b, c, a, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aCut', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const lamp = new THREE.Vector3(cx + rx * LAMP[0] * hs + ox * 0.62, cy + LAMP[1] * hs, cz + rz * LAMP[0] * hs + oz * 0.62), f3 = (v) => `vec3(${v.map((q) => q.toFixed(4)).join(', ')})`;
  const mat = lambert({ side: THREE.DoubleSide }, {
    key: 'vault-relief', uniforms: { ...VAULT_U, ...water, ...RELIEF_U, uWay: { value: way }, uOf: { value: of } },
    vpars: 'attribute vec2 aCut; varying vec2 vCut; varying vec2 vSurf; varying vec3 vWN;', vnormal: 'vCut = aCut; vSurf = vec2(0.0); vWN = normal;',
    fpars: PARS + /* glsl */`
      varying vec2 vCut; uniform sampler2D uWay; uniform sampler2D uOf; uniform float uNear; vec4 vWay; vec4 vOf;
      vec3 warpR(vec3 p){ return vec3(texture2D(noiseTex, p.xy * 0.031 + p.z * 0.017).r, texture2D(noiseTex, p.zy * 0.027 + p.x * 0.019).g, texture2D(noiseTex, p.xz * 0.035 + p.y * 0.013).b) - 0.5; }
      float veinR(vec3 p, vec3 d, float f, float w){ float v = abs(sin(dot(p, d) * f)), px = fwidth(dot(p, d) * f) * 0.8; return (1.0 - smoothstep(w * 0.25, w + px, v)) * w / (w + px); }`,
    fcolor: /* glsl */`{
      vec3 wp = vWPos; float up = 0.0; vWay = texture2D(uWay, vCut); vOf = texture2D(uOf, vCut); { float px = clamp(max(fwidth(vCut.x), fwidth(vCut.y)) * 160.0, 0.06, 0.45); vOf = smoothstep(vec4(0.46 - px), vec4(0.46 + px), vOf); } vec2 uv = vec2(wp.z, wp.y);
      float n2 = texture2D(noiseTex, uv * 0.17).g, n3 = texture2D(noiseTex, uv * 0.9).b; vec3 w1 = warpR(wp * 1.6), w2 = warpR(wp * 5.3 + 11.0), q = wp * 1.7 + w1 * 9.0 + w2 * 1.6; float cloud = clamp(0.5 + w1.x * 1.3 + w2.y * 0.6, 0.0, 1.0);
      float broad = veinR(q, vec3(0.31, 0.52, 0.22), 0.62, 0.3), fine = veinR(q + w2 * 2.2, vec3(-0.42, 0.66, 0.35), 1.25, 0.06) * smoothstep(0.35, 0.6, cloud);
      vec3 sea = mix(vec3(0.085, 0.150, 0.140), vec3(0.185, 0.290, 0.260), cloud); sea = mix(sea, vec3(0.34, 0.52, 0.46), broad * 0.35); sea = mix(sea, vec3(0.70, 0.80, 0.72), fine * 0.6);
      vec3 pale = mix(vec3(0.62, 0.65, 0.59), vec3(0.84, 0.83, 0.76), cloud); pale = mix(pale, vec3(0.34, 0.42, 0.40), fine * 0.45);
      diffuseColor.rgb = mix(sea, pale, vOf.g) * (0.86 + 0.24 * n3); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.72, 0.69), vOf.r); float over = wp.y - uTide;
      ${WETTED}
      diffuseColor.rgb *= 1.0 + 0.35 * vWetK;   /* (polished: wet, it does not go as dark as rough stone) */
    }`,
    flight: /* glsl */`{
      vec3 wp = vWPos, V = normalize(cameraPosition - wp), F = ${f3([ox, 0, oz])}, T = ${f3([rx, 0, rz])}; vec2 s = vWay.xy * 2.0 - 1.0; vec3 M = normalize(T * s.x + vec3(0.0, s.y, 0.0) + F * sqrt(max(1.0 - dot(s, s), 0.02))); float ao = vWay.z, eye = 0.3 + 0.7 * uEye.w;
      /* the day from the roof, over the left shoulder */
      vec3 L1 = normalize(F * 0.62 + vec3(0.0, 0.78, 0.0) - T * 0.62); float d1 = max(dot(M, L1), 0.0); vec3 lit = vec3(0.70, 0.92, 0.86) * (0.055 + 0.42 * d1) * eye;
      /* what the pool throws up: it moves */
      vec3 L2 = normalize(F * 0.6 - vec3(0.0, 0.8, 0.0) + T * 0.2); vec2 cq = vec2(dot(wp, T), wp.y); float ca = texture2D(noiseTex, cq * 0.21 + vec2(uTime * 0.021, uTime * 0.033)).g, cb = texture2D(noiseTex, cq * 0.24 - vec2(uTime * 0.027, -uTime * 0.019)).r, web = pow(max(1.0 - abs(ca - cb) * 5.0, 0.0), 3.0);
      lit += vec3(0.16, 0.62, 0.62) * max(dot(M, L2), 0.0) * (0.10 + 0.55 * web) * (0.4 + 0.6 * uNear) * exp(-max(wp.y + 16.0, 0.0) * 0.16);
      /* and the small light, on everything about it */
      vec3 l = ${f3([lamp.x, lamp.y, lamp.z])} - wp; float dl = length(l), fall = 1.0 / (1.0 + dl * dl * 0.55), beat = 0.94 + 0.06 * sin(uTime * 1.3); vec3 glow = vec3(0.86, 1.0, 0.90) * (0.75 + 0.85 * uNear) * beat; lit += glow * max(dot(M, l / dl), 0.0) * fall * 1.35;
      outgoingLight = diffuseColor.rgb * lit * mix(0.35, 1.0, ao) * ao;
      /* pearl turns its colour as you pass, and is lit from in it a little */
      float turn = dot(M, V) * 1.3 + dot(wp, vec3(0.13, 0.17, 0.21)) + uTime * 0.02; vec3 shell = mix(vec3(0.62, 0.80, 0.76), 0.5 + 0.5 * cos(6.2832 * (turn + vec3(0.02, 0.36, 0.62))), 0.38); outgoingLight = mix(outgoingLight, shell * (lit * 0.75 + vec3(0.10, 0.17, 0.16) * (0.45 + 0.75 * uNear + 0.6 * web * uNear)), vOf.r);
      vec3 Hh = normalize(V + l / dl), Hd = normalize(V + L1); outgoingLight += (glow * pow(max(dot(M, Hh), 0.0), 38.0) * fall * 0.5 + vec3(0.6, 0.9, 0.8) * pow(max(dot(M, Hd), 0.0), 26.0) * 0.07 * eye) * ao * (0.35 + 0.65 * vWetK);
      outgoingLight += vOf.b * vec3(1.0, 1.12, 0.98) * (0.75 + 0.55 * uNear) * beat;
      vec3 gone = exp(-vUnder * vec3(0.3, 0.12, 0.13)); outgoingLight = outgoingLight * gone + vec3(0.002, 0.009, 0.0095) * (1.0 - gone) * eye;
    }`,
  });
  const m = new THREE.Mesh(g, mat); m.name = 'vault:last-relief'; m.receiveShadow = true; m.matrixAutoUpdate = false; k.group.add(m); return m;
}
