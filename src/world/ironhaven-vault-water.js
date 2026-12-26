/* global THREE */
/* The Vault of the Tide: the water as it is seen (Session 3619). One dark sheet at the tide's height, wherever the hall is open to
   it; the whirl over each drain as it goes and the swell there as it comes; the falls, two that never stop and the many that run
   out of the arches as the water leaves them, or pour from the rim as it comes. The pale thing under it is in the sheet itself: a
   light seen through dark water, bent by the ripples, and never a body. Drawn only: `ironhaven-vault-tide.js` is the water. */
import { U, HEAD, FOG, mergeGeos } from '../render/shared.js';
import { T, at } from './ironhaven-vault-plan.js';
import { VAULT_U } from './ironhaven-vault-stone.js';

const TAU = Math.PI * 2;
export const WATER_U = { uPale: { value: new THREE.Vector4(0, -40, 0, 0) }, uPaleB: { value: new THREE.Vector4(0, -40, 0, 1) }, uWhirl: { value: T.drains.map(([x, z, r]) => new THREE.Vector4(x, z, r, 0)) } };
const VERT = /* glsl */`
uniform float uTide; uniform vec4 uWhirl[3]; uniform float uTime; attribute float own; varying vec3 vW; varying float vOwn;
void main(){ vec3 p = position; p.y = own > 0.0 ? (uTide > own + 0.02 ? -99.0 : own) : uTide; vOwn = own;
  if (own <= 0.0) for (int i = 0; i < 3; i++) { float d = length(p.xz - uWhirl[i].xy) / uWhirl[i].z, k = uWhirl[i].w; p.y += k < 0.0 ? k * 2.6 * exp(-d * d * 2.2) : k * (0.75 + 0.2 * sin(uTime * 3.1 + float(i))) * exp(-d * d * 1.2); }
  vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const FRAG = /* glsl */`
${HEAD}
${FOG}
uniform sampler2D noiseTex; uniform float uTide; uniform float uMove; uniform vec4 uEye; uniform float uRing; uniform vec4 uPale; uniform vec4 uPaleB; uniform vec4 uWhirl[3];
varying vec3 vW; varying float vOwn;
vec2 ripple(vec2 xz, float q){
  vec3 a = texture2D(noiseTex, xz * 0.031 + uTime * q * vec2(0.008, 0.012)).rgb, b = texture2D(noiseTex, xz * 0.107 - uTime * q * vec2(0.016, 0.007)).rgb, c = texture2D(noiseTex, xz * 0.39 + uTime * q * vec2(-0.03, 0.025)).rgb;
  return (a.rg - 0.5) * 0.7 + (b.gb - 0.5) * 0.5 + (c.rb - 0.5) * 0.35; }
void main(){
  vec2 xz = vW.xz; float mv = vOwn > 0.0 ? 0.0 : abs(uMove), foam = 0.0; vec2 q = xz;
  vec2 tilt = vec2(0.0);
  for (int i = 0; i < 3; i++) if (vOwn <= 0.0) {
    vec2 d = xz - uWhirl[i].xy; float l = length(d), r = uWhirl[i].z, k = uWhirl[i].w, near = exp(-l * l / (r * r) * 1.1); if (near < 0.004 || abs(k) < 0.004) continue;
    if (k < 0.0) { float an = atan(d.y, d.x) + uTime * -k * 1.7 + 5.0 * r / (l + r * 0.35);
      float arm = 0.5 + 0.5 * sin(an * 3.0 + texture2D(noiseTex, xz * 0.09).r * 3.0); foam += near * -k * (0.75 * smoothstep(0.55, 1.0, arm) + 0.9 * smoothstep(r * 0.24, 0.0, l)); tilt += d / max(l, 0.1) * near * -k * 0.55; }
    else { float n = texture2D(noiseTex, xz * 0.12 + d * 0.004 * sin(uTime) - normalize(d + 1e-3) * uTime * 0.11).g; foam += near * k * smoothstep(0.42, 0.8, n + near * 0.3); tilt += d / max(l, 0.1) * near * k * 0.3 * sin(l * 1.7 - uTime * 5.0); }
  }
  vec2 rp = ripple(q, 1.0 + 1.6 * mv) * (0.11 + 0.3 * mv) + tilt; float rl = length(xz - uEye.xy); rp += normalize(xz - uEye.xy + 1e-3) * sin(rl * 1.1 - uTime * 7.0) * 0.035 * uRing;
  vec3 V = normalize(cameraPosition - vW); float up = V.y; vec3 N = normalize(vec3(-rp.x, 1.0, -rp.y)); if (up < 0.0) N = -N;
  float fres = 0.03 + 0.97 * pow(max(1.0 - clamp(dot(N, V), 0.0, 1.0), 0.0), 5.0); vec3 R = reflect(-V, N);
  /* what it mirrors: the pale roof, and the eye in it */
  vec3 sky = vec3(0.05, 0.075, 0.07) * (0.25 + uEye.w); float pit = smoothstep(66.0, 74.0, length(vW.xz)) * step(0.0, vW.z); sky *= 1.0 - 0.8 * pit; if (R.y > 0.02 && pit < 0.01) { vec2 e = vW.xz + R.xz * (91.0 - vW.y) / R.y; sky += vec3(0.5, 0.85, 0.96) * uEye.w * 1.6 * (1.0 - smoothstep(9.0, 14.0, length(e - uEye.xy))); }
  float wellK = 1.0 - smoothstep(5.6, 6.2, length(vW.xz - vec2(-13.5, 105.5))); if (wellK > 0.0 && vW.y < 67.0) { float hgt = 68.0 - vW.y, near = 1.0 / (1.0 + hgt * hgt / 220.0); if (R.y > 0.02) { vec2 e = vW.xz + R.xz * hgt / R.y - vec2(-13.5, 105.5); sky += wellK * vec3(0.5, 0.85, 0.96) * uEye.w * (1.6 * (1.0 - smoothstep(3.6, 5.2, length(e))) + 0.12 * near); } }
  vec3 body = vec3(0.0014, 0.0062, 0.0088) * (0.4 + uEye.w); float rr = 1.0 - smoothstep(8.0, 40.0, rl); body += vec3(0.0036, 0.0145, 0.0175) * rr * uEye.w; body *= 1.0 - 0.7 * pit; body += wellK * vec3(0.004, 0.016, 0.019) * uEye.w / (1.0 + (68.0 - vW.y) * (68.0 - vW.y) / 220.0);
  vec3 col = mix(body, sky, fres); float al = mix(0.93, 0.99, fres);
  /* the pale thing: how near the sight, bent at the water's top, passes to it, and how much water lies between */
  if (uPale.w > 0.001 && up > 0.0) {
    vec3 D = refract(-V, N, 0.75), A = uPale.xyz - vW, B = uPaleB.xyz - vW; float best = 0.0;
    for (int i = 0; i < 9; i++) { vec3 P = mix(A, B, float(i) / 8.0); float s = max(dot(P, D), 0.0), m = length(P - D * s), w = 0.9 + s * 0.06, thick = uPaleB.w * (1.0 - 0.075 * float(i)); best = max(best, 0.62 * exp(-m * m / (thick * thick * w * w * 1.7)) * exp(-s * 0.052) + 0.2 * exp(-m * m / (30.0 * w)) * exp(-s * 0.045)); }
    best *= 0.55 + 0.9 * texture2D(noiseTex, xz * 0.06 + uTime * vec2(0.013, -0.009)).g;   /* murk over it: never clearly seen */ vec3 lit = vec3(0.42, 0.8, 0.76) * best * uPale.w; col += lit; al = min(1.0, al + best * 0.3);
  }
  /* along the walls it frets white while it moves */
  float edge = vOwn > 0.0 ? 9.0 : abs(65.0 - length(xz)); foam += mv * smoothstep(2.6, 0.0, edge) * smoothstep(0.35, 0.75, texture2D(noiseTex, xz * 0.2 + uTime * 0.05).g); { float f1 = texture2D(noiseTex, xz * 0.05 - uTime * 0.02).r, f2 = texture2D(noiseTex, xz * 0.21 + uTime * 0.03).g; foam += mv * 0.34 * smoothstep(0.5, 1.0, f1) * smoothstep(0.03, 0.0, abs(f1 * 0.5 + f2 * 0.5 - 0.55) - 0.02); }
  foam = clamp(foam, 0.0, 1.0) * smoothstep(0.2, 0.6, texture2D(noiseTex, xz * 0.6 + uTime * 0.04).b + 0.25); col = mix(col, vec3(0.32, 0.42, 0.4) * (0.3 + 0.8 * uEye.w), foam * 0.8); al = max(al, foam);
  gl_FragColor = vec4(applyFog(col, vW), al);
}`;
/* the sheet: rings over the hall, and a plain patch for each place beyond its wall. `own` is the height of water that has its own */
export function buildSheet() {
  const p = [], own = [], ix = [], put = (x, z, o = 0) => { p.push(x, 0, z); own.push(o); return p.length / 3 - 1; };
  const disc = (cx, cz, r, rings, seg, o) => { const c = put(cx, cz, o); let last = null; for (let j = 1; j <= rings; j++) { const row = []; for (let i = 0; i < seg; i++) { const a = i / seg * TAU; row.push(put(cx + r * j / rings * Math.sin(a), cz - r * j / rings * Math.cos(a), o)); } for (let i = 0; i < seg; i++) { const k = (i + 1) % seg; if (!last) ix.push(c, row[k], row[i]); else ix.push(last[i], row[k], row[i], last[i], last[k], row[k]); } last = row; } };
  disc(0, 0, T.R + 0.9, 34, 96, 0); for (const q of T.pools) disc(q.x, q.z, q.r, 2, 28, q.top);
  disc(T.well.x, T.well.z, T.well.r + 0.05, 3, 28, 0); const G = T.gallery, rect = (x0, x1, z0, z1) => { const a = put(x0, z0), b = put(x1, z0), c = put(x1, z1), d = put(x0, z1); ix.push(a, c, b, a, d, c); }; rect(G.x0, G.x1, G.z1 - G.slope, G.z1 + 0.3);
  const well = ix.length, H = T.pass, P = T.pillars; rect(H.x0, H.x1, T.R - 1.8, P.z0); rect(P.x0, P.x1, P.z0, P.z1); rect(T.well.x + T.well.r - 1, P.x0, T.well.z - 3, T.well.z + 3); rect(T.niche.x0, T.niche.x1, T.well.z + 4.6, T.niche.z1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('own', new THREE.Float32BufferAttribute(own, 1)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 30, 30), 140);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, ...VAULT_U, ...WATER_U }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.name = 'vault:water'; m.frustumCulled = false; m.renderOrder = 2;
  m.userData.well = well; m.userData.all = ix.length; return m;   /* (what lies past `well` is under low roofs, and is not drawn once they are full) */
}

/* the falls. Each is a strip that hangs from its lip and ends at the water, wherever that is: kind 0 always runs; 1 runs out of an arch
   the water has left, less as it empties; 2 pours from the rim as the water comes */
const FV = /* glsl */`
uniform float uTide; uniform float uMove; uniform float uRun; attribute vec4 lip; attribute vec2 uvF; attribute float aside; varying vec3 vW; varying vec2 vF; varying float vK; varying float vH; varying float vKind;
void main(){ float top = lip.x, kind = lip.y; float k = kind < 0.5 ? 1.0 : kind < 1.5 ? step(uTide, top - 0.8) * uRun * exp(-(top - uTide) / 30.0) : smoothstep(0.02, 0.5, uMove);
  vec3 p = position; float foot = max(uTide, 3.9); p.y = mix(top, foot, uvF.y); float v = uvF.y * uvF.y, far = (top - foot) * v; p.y = top - far; p.xz -= normalize(p.xz) * lip.z * min(sqrt(max(far, 0.0)), 1.8);   /* over the lip, and then straight down */ p.xz += vec2(-normalize(position.xz).y, normalize(position.xz).x) * aside * min(far / 30.0, 1.3); vH = lip.w; vKind = kind; vK = k; vF = vec2(uvF.x, far); if (k < 0.01) p.y = -99.0; vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const FF = /* glsl */`
${HEAD}
${FOG}
uniform sampler2D noiseTex; uniform vec4 uEye; uniform float uTide; varying vec3 vW; varying vec2 vF; varying float vK; varying float vH; varying float vKind;
void main(){ float x = vF.x, y = vF.y; float a = texture2D(noiseTex, vec2(x * 0.13 + vW.x * 0.004, y * 0.016 - uTime * 0.55)).r, b = texture2D(noiseTex, vec2(x * 0.41, y * 0.05 - uTime * 0.95)).g;
  float sh = smoothstep(0.32, 0.72, a * 0.65 + b * 0.5); float foot = smoothstep(5.0, 0.0, vW.y - max(uTide, 3.9));
  vec3 col = mix(vec3(0.1, 0.16, 0.155), vec3(0.62, 0.78, 0.74), sh) * (0.16 + 0.62 * uEye.w) + vec3(0.25, 0.32, 0.3) * foot * (0.15 + 0.5 * uEye.w);
  /* ragged at its edges, and the further down it is the more it has come apart */
  float apart = clamp(y / 46.0, 0.0, 1.0), n = texture2D(noiseTex, vec2(x * 0.23 + vH * 3.1, y * 0.021 - uTime * 0.62)).b, e = abs(vF.x) / vH + (n - 0.5) * (0.5 + 0.9 * apart); float edge = smoothstep(1.0, 0.55, e);
  float al = clamp((0.34 + 0.62 * sh) * mix(1.0, smoothstep(0.34, 0.62, a * 0.5 + n * 0.6), 0.85 * apart) + 0.3 * foot * sh, 0.0, 0.94) * edge * vK; if (al < 0.02) discard; gl_FragColor = vec4(applyFog(col, vW), al); }`;
export const spouts = [];
export function buildFalls() {
  const p = [], lip = [], uv = [], ix = [], as = [], strip = (a, w, r, top, kind, out, quiet, aside = 0) => { const n = 14, m = Math.max(2, Math.round(w)), b = p.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) { const u = (i / m - 0.5) * w, [x, z] = at(a + u / r, r); p.push(x, 0, z); lip.push(top, kind, out, w / 2); as.push(aside); uv.push(u, j / n); } for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const q = b + j * (m + 1) + i; ix.push(q, q + 1, q + m + 2, q, q + m + 2, q + m + 1); } if (quiet) return; const [x, z] = at(a, r - out * 1.8); spouts.push({ x, z, w, top, kind }); };
  for (const f of T.falls) { /* a thin sheet over the lip, that comes apart into three strands of three widths */ for (const [u, w, o, q, s] of [[-0.26, 0.5, 0.5, 0, -0.9], [0.16, 0.42, 0.68, 1, 0.25], [0.39, 0.24, 0.58, 1, 1.5]]) strip(f.a + u * f.w / f.r, w * f.w, f.r, T.FALL + 0.02 * q, 0, o, q, s); }
  const free = (a) => { const d = ((a % TAU) + TAU) % TAU; return d > 1.8 && (d < 2.85 || d > 3.8) && d < 5.75; };   /* not over the stairs */
  for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; if (free(a) && i % 2 === 0) strip(a, 3.2, T.R - 0.7, 25.8, 1, 0.3); } for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; if (free(a) && i % 2) strip(a, 2.6, T.R - 0.7, 43.8, 1, 0.3); }
  for (let i = 0; i < 30; i++) { const a = (i + 0.5) / 30 * TAU; if (free(a) && i % 2) strip(a, 3.4, T.R - 1.5, 78.6, 2, 0.26); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('lip', new THREE.Float32BufferAttribute(lip, 4)); g.setAttribute('uvF', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aside', new THREE.Float32BufferAttribute(as, 1)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, ...VAULT_U }, vertexShader: FV, fragmentShader: FF, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.name = 'vault:falls'; m.frustumCulled = false; m.renderOrder = 3; return m;
}
/* the last of the water, running over the slabs to the passage and down it (T.runs): only seen when the floor is bare. Each course is a
   ribbon a finger over the stone, its edge ragged, and the nearer the passage the more of the light down there is in it */
export function buildRuns() {
  const p = [], uv = [], ix = [];
  for (const c of T.runs) { const path = new THREE.CatmullRomCurve3(c.map(([x, z]) => new THREE.Vector3(x, 0, z))), wide = (t) => { const f = t * (c.length - 1), i = Math.min(c.length - 2, Math.floor(f)); return c[i][2] + (c[i + 1][2] - c[i][2]) * (f - i); }, n = c.length * 5, len = path.getLength();
    for (let j = 0; j <= n; j++) { const t = j / n, q = path.getPoint(t), d = path.getTangent(t), w = wide(t), b = p.length / 3; for (let i = 0; i < 3; i++) { const u = i - 1; p.push(q.x - d.z * u * w, T.FLOOR + 0.04, q.z + d.x * u * w); uv.push(u, t * len); } if (j < n) for (let i = 0; i < 2; i++) ix.push(b + i, b + i + 3, b + i + 1, b + i + 1, b + i + 3, b + i + 4); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uvF', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, ...VAULT_U }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    vertexShader: 'attribute vec2 uvF; varying vec3 vW; varying vec2 vF; void main(){ vW = position; vF = uvF; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `${HEAD}\n${FOG}\nuniform sampler2D noiseTex; uniform vec4 uEye; uniform float uTide; varying vec3 vW; varying vec2 vF;
void main(){ float dry = 1.0 - smoothstep(3.75, 4.3, uTide); if (dry < 0.01) discard; float y = vF.y; float a = texture2D(noiseTex, vec2(vF.x * 0.34 + 0.3, y * 0.022 - uTime * 0.055)).r, b = texture2D(noiseTex, vec2(vF.x * 0.8, y * 0.055 - uTime * 0.13)).g, n = texture2D(noiseTex, vW.xz * 0.21).b;
  float c2 = texture2D(noiseTex, vec2(vF.x * 2.6 + a, y * 0.31 - uTime * 0.21)).a, low = smoothstep(62.0, 68.0, vW.z);   /* in the low rooms it is a dark film with fine broken flecks, and they are gone a few metres in (Session 3655) */
  float edge = smoothstep(1.0, 0.55, abs(vF.x) + (n - 0.5) * 0.7), sh = smoothstep(0.56, 0.8, a * 0.6 + b * 0.55) * mix(1.0, 0.5 * smoothstep(0.46, 0.66, c2) * (1.0 - smoothstep(69.0, 78.0, vW.z)), low), near = smoothstep(34.0, 66.0, vW.z); vec3 V = normalize(cameraPosition - vW); float fr = pow(max(1.0 - max(V.y, 0.0), 0.0), 4.0);
  vec3 col = vec3(0.006, 0.018, 0.022) + vec3(0.42, 0.62, 0.64) * sh * (0.25 + 0.45 * uEye.w + 0.3 * near) + vec3(0.3, 0.55, 0.6) * fr * (0.5 + 1.1 * near) * (1.0 - 0.6 * low) * max(uEye.w, 0.4);
  gl_FragColor = vec4(applyFog(col, vW), edge * dry * clamp(0.55 + 0.4 * sh, 0.0, 0.95) * (1.0 - 0.25 * low)); }` })); m.name = 'vault:runs'; m.renderOrder = 2; return m;
}
/* the lake, standing in the roof's eye like a pane: the only day there is in here */
export function buildPane() {
  const g = mergeGeos([[T.eye.r + 0.05, T.eye.x, T.eye.pane, T.eye.z], [T.well.eye + 0.05, T.well.x, T.well.top + 0.9, T.well.z], [T.beacon.r, T.beacon.x, T.FLOOR + T.pillars.high - 0.04, T.beacon.z]].map(([r, x, y, z]) => { const c = new THREE.CircleGeometry(r, 48); c.rotateX(Math.PI / 2); c.translate(x, y, z); return c; }));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, ...VAULT_U }, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `${HEAD}\nuniform sampler2D noiseTex; uniform vec4 uEye; varying vec3 vW; void main(){ vec2 q = vW.xz; float a = texture2D(noiseTex, q * 0.04 + uTime * 0.012).r, b = texture2D(noiseTex, q * 0.09 - uTime * 0.017).g; float c = pow(max(1.0 - abs(a - b), 0.0), 9.0); gl_FragColor = vec4(vec3(0.004, 0.014, 0.017) + (vec3(0.28, 0.62, 0.74) + vec3(0.56, 0.72, 0.76) * c) * (vW.y < 20.0 ? max(uEye.w, 0.4) * 1.3 : uEye.w * 1.5), 1.0); }` })); m.name = 'vault:pane'; return m;
}
