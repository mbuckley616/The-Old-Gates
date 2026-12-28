/* global THREE */
/* Rooms behind Ironhaven's doors: how a tall room is lit and walled (Session 3573; the library and the chapel of the
   Close are built with it, and any room may be). Nothing here is a room, and nothing here knows of one.

   `new RoomMesher(seed)`  the kit's Mesher, whose long faces are cut into squares of `cell` metres, so that light can fall
                           across them in pools; 0 leaves a face whole
   `wall(K, o)`            a wall with its windows left open, drawn and made solid from the same numbers
   `light(M, L)`           the light laid on every corner of what a Mesher holds: `lamps` (what burns in the room) and
                           `panes` (what comes in at its windows), each stopped by `occ`, the few great things in its way
   `finish(M, name, Lk)`   its mesh, in the room's own surface, which adds those two lights by the hour
   `glass(panes)`          the windows' glass: the sky's colour by day, near black by night, leaded
   `Motes`                 dust that is seen where the sun comes in, and nowhere else: no cone, no sheet of lit air
   The hemisphere and the key of a room's `light` still fall on everything, bodies too; keep them low and let these do it */
import { whenBuilt } from './roomwork.js';
import { Mesher, kitMaterial, SURF } from './kit.js';
import { G } from '../game/ctx.js';
import { corners } from '../core/corners.js';
import { U, bothSides } from '../render/shared.js';
import { DAY } from './roomkit.js';

const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), mid3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export class RoomMesher extends Mesher {
  constructor(seed, cell = 1) { super(seed); this.cell = cell; }
  /* the kit's own quad, with no vector made for a corner: a library is a great many of them */
  quad(a, b, c, d, ka = 1, kb = 1, kc = 1, kd = 1) {
    const e = this.m.elements, C = this.col, j = 1 - this.jit * this.rnd(), cell = this.cell;
    const n = cell ? Math.ceil(Math.max(len(a, b), len(d, c)) / cell - 0.2) || 1 : 1, m = cell ? Math.ceil(Math.max(len(b, c), len(a, d)) / cell - 0.2) || 1 : 1;
    const ux = b[0] - a[0] || c[0] - d[0], uy = b[1] - a[1] || c[1] - d[1], uz = b[2] - a[2] || c[2] - d[2], vx = d[0] - a[0] || c[0] - b[0], vy = d[1] - a[1] || c[1] - b[1], vz = d[2] - a[2] || c[2] - b[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const wx = e[0] * nx + e[8] * nz, wz = e[2] * nx + e[10] * nz, P = this.p, N = this.n, Q = this.c, S = this.s, s = this.surf;
    const put = (v, k) => { P.push(e[0] * v[0] + e[8] * v[2] + e[12], v[1] + e[13], e[2] * v[0] + e[10] * v[2] + e[14]); N.push(wx, ny, wz); k *= j; Q.push(C.r * k, C.g * k, C.b * k); S.push(s, 0); };
    if (n === 1 && m === 1) { put(a, ka); put(b, kb); put(c, kc); put(a, ka); put(c, kc); put(d, kd); return this; }
    const at = (i, h) => mid3(mid3(a, b, i / n), mid3(d, c, i / n), h / m), sh = (i, h) => { const p = ka + (kb - ka) * i / n, q = kd + (kc - kd) * i / n; return p + (q - p) * h / m; };
    for (let h = 0; h < m; h++) for (let i = 0; i < n; i++) { const A = at(i, h), B = at(i + 1, h), D = at(i, h + 1), E = at(i + 1, h + 1); put(A, sh(i, h)); put(B, sh(i + 1, h)); put(E, sh(i + 1, h + 1)); put(A, sh(i, h)); put(E, sh(i + 1, h + 1)); put(D, sh(i, h + 1)); }
    return this;
  }
}

/* a pointed window's head over a place `u` across it, as the garrison's kit draws it from the street; and where it springs */
export const spring = (w) => (w.flat ? w.h : Math.max(0.1, w.h - (w.rise ?? w.w * 1.05)));
export const headAt = (w, u) => { if (w.flat) return w.y + w.h; const t = Math.min(1, Math.abs(u - w.x) / (w.w / 2)), hs = spring(w); return w.y + hs + (w.h - hs) * Math.pow(Math.max(0, 1 - t * t), 1 / 1.75); };

/* A wall in the frame's plane z = 0, seen from +z, its stone behind that: from `u0` to `u1`, `lo` up to `top` (a height, or
   a function of u, with its corners in `at`). `wins`: { x, y, w, h, flat, deep, tint, open }: `open` leaves it a doorway, with
   no glass. What is solid follows what is drawn: a sill is stood on, a head stops a head. Panes are pushed to `out` */
export function wall(K, { u0, u1, lo = 0, top, at = [], wins = [], thick = 0.8, ink, trim, out, solid = true, foot = 0.85 }) {
  const { M, Q } = K, T = typeof top === 'function' ? top : () => top, hi = Math.max(T(u0), T(u1), ...at.map(T)), E = new Set([u0, u1, ...at]);
  for (const w of wins) { const n = w.flat ? 1 : w.w > 3 ? 9 : 5; for (let i = 0; i <= n; i++) for (const s of [-1, 1]) E.add(+(w.x + s * w.w / 2 * Math.sin(i / n * Math.PI / 2)).toFixed(5)); }
  const e = [...E].filter((u) => u >= u0 - 1e-6 && u <= u1 + 1e-6).sort((a, b) => a - b); M.ink(...ink);
  for (let i = 0; i + 1 < e.length; i++) {
    const a = e[i], b = e[i + 1], m = (a + b) / 2; if (b - a < 1e-4) continue; let pa = lo, pb = lo; const f = (y) => (y < lo + 1.5 ? foot : 1);
    for (const w of wins.filter((q) => Math.abs(m - q.x) < q.w / 2).sort((p, q) => p.y - q.y)) { if (w.y > pa + 1e-3) Q([a, pa, 0], [b, pb, 0], [b, w.y, 0], [a, w.y, 0], [0, 0, 1], f(pa), f(pb), 1, 1); pa = headAt(w, a); pb = headAt(w, b); }
    if (T(m) > (pa + pb) / 2 + 1e-3) Q([a, pa, 0], [b, pb, 0], [b, Math.max(pb, T(b)), 0], [a, Math.max(pa, T(a)), 0], [0, 0, 1], f(pa), f(pb), 1, 1);
  }
  for (const w of wins) {
    const d = w.deep ?? 0.4, l = w.x - w.w / 2, r = w.x + w.w / 2, hs = w.y + spring(w); M.ink(...(trim || ink)); if (w.y > lo + 0.01) Q([l, w.y, 0], [r, w.y, 0], [r, w.y, -d], [l, w.y, -d], [0, 1, 0]);
    Q([l, w.y, 0], [l, w.y, -d], [l, hs, -d], [l, hs, 0], [1, 0, 0]); Q([r, w.y, 0], [r, w.y, -d], [r, hs, -d], [r, hs, 0], [-1, 0, 0]);
    const n = w.flat ? 1 : w.w > 3 ? 18 : 10, us = []; for (let i = 0; i <= n; i++) us.push(w.flat ? (i ? r : l) : w.x + w.w / 2 * Math.sin((i / n - 0.5) * Math.PI));
    for (let i = 0; i < n; i++) { const a = us[i], b = us[i + 1], ya = headAt(w, a), yb = headAt(w, b); Q([a, ya, 0], [b, yb, 0], [b, yb, -d], [a, ya, -d], [w.x - (a + b) / 2, -1, 0]); }
    if (out && !w.open) { const [px, pz] = K.w(0, 0), [ax, az] = K.w(1, 0), [nx, nz] = K.w(0, 1); out.push({ ...w, d, o: [px, pz], ax: [ax - px, az - pz], nm: [nx - px, nz - pz] }); }
    if (!w.open) { K.solid(l, r, w.y - 0.01, w.y + w.h, -thick - 0.5, -d); K.floor(l, r, -d, 0, w.y); }
    if (!w.flat) for (let i = 0; i < 4; i++) { const p = Math.sin(i / 4 * Math.PI / 2) * w.w / 2, q = Math.sin((i + 1) / 4 * Math.PI / 2) * w.w / 2, y = headAt(w, w.x + (p + q) / 2); for (const s of [-1, 1]) K.solid(Math.min(w.x + s * p, w.x + s * q), Math.max(w.x + s * p, w.x + s * q), y, w.y + w.h, -thick, 0); }
  }
  if (!solid) return;
  const c = [u0, u1]; for (const w of wins) c.push(Math.max(u0, w.x - w.w / 2), Math.min(u1, w.x + w.w / 2)); c.sort((a, b) => a - b);
  for (let i = 0; i + 1 < c.length; i++) { const a = c[i], b = c[i + 1], m = (a + b) / 2; if (b - a < 1e-3) continue; let y = lo - 1; for (const w of wins.filter((q) => Math.abs(m - q.x) < q.w / 2).sort((p, q) => p.y - q.y)) { if (w.y > y) K.solid(a, b, y, w.y, -thick, 0); y = w.y + w.h; } if (hi + 1 > y) K.solid(a, b, y, hi + 1, -thick, 0); }
}

/* `L`: { lamps: [{ x, y, z, p }], panes, occ: [[x0, y0, z0, x1, y1, z1]], base: [what lamplight is everywhere, what daylight] }.
   A corner is lit by what it faces and can see. Small faces are asked once, at a corner, and share the answer */
export function light(M, L) { const out = new Float32Array(M.p.length / 3 * 2); for (const _ of lightSteps(M, L, out)); return out; }
/* the same, put off till the room is built (world/roomwork.js; Session 3880): the array it hands back is filled in then */
export function lightLater(M, L) { const out = new Float32Array(M.p.length / 3 * 2); whenBuilt(lightSteps(M, L, out)); return out; }
function* lightSteps(M, L, out) {
  const P = M.p, N = M.n, n = P.length / 3, src = [], O = L.occ || [], base = L.base || [0.03, 0.05];
  for (const l of L.lamps) src.push({ k: 0, x: l.x, y: l.y, z: l.z, p: l.p ?? 1, nx: 0, nz: 0, r2: (l.reach || 11) ** 2, last: null, occ: null });
  for (const w of L.panes) { const m = w.h > 3 ? 3 : 1, A = w.w * w.h * 0.82 / m; for (let i = 0; i < m; i++) { const y = w.y + w.h * (i + 0.5) / m * 0.92, q = 0.05 - w.d; src.push({ k: 1, x: w.o[0] + w.ax[0] * w.x + w.nm[0] * q, y, z: w.o[1] + w.ax[1] * w.x + w.nm[1] * q, p: A * (w.gain ?? 1), nx: w.nm[0], nz: w.nm[1], r2: 900, last: null, occ: null }); } }
  for (const q of src) { const r = Math.sqrt(q.r2) + 0.1; q.occ = O.filter((b) => b[0] < q.x + r && b[3] > q.x - r && b[1] < q.y + r && b[4] > q.y - r && b[2] < q.z + r && b[5] > q.z - r); }   /* a light asks only what stands within its reach */
  /* does one box stand between; and does any: the one that stopped this light last is asked first (the next corner is most often
     in the same shadow), and a box that lies nowhere about the line is passed over (Session 3587) */
  const stops = (b, x, y, z, dx, dy, dz) => {
    let t0 = 0.03, t1 = 0.97, u, v, w;
    if (Math.abs(dx) < 1e-6) { if (x < b[0] || x > b[3]) return false; } else { u = (b[0] - x) / dx; v = (b[3] - x) / dx; if (u > v) { w = u; u = v; v = w; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) return false; }
    if (Math.abs(dy) < 1e-6) { if (y < b[1] || y > b[4]) return false; } else { u = (b[1] - y) / dy; v = (b[4] - y) / dy; if (u > v) { w = u; u = v; v = w; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) return false; }
    if (Math.abs(dz) < 1e-6) { if (z < b[2] || z > b[5]) return false; } else { u = (b[2] - z) / dz; v = (b[5] - z) / dz; if (u > v) { w = u; u = v; v = w; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) return false; }
    return true;
  };
  const E = 1e-6, sun = (x, y, z, q) => {
    const dx = q.x - x, dy = q.y - y, dz = q.z - z; if (q.last && stops(q.last, x, y, z, dx, dy, dz)) return false;
    const x0 = Math.min(x, q.x) - E, x1 = Math.max(x, q.x) + E, y0 = Math.min(y, q.y) - E, y1 = Math.max(y, q.y) + E, z0 = Math.min(z, q.z) - E, z1 = Math.max(z, q.z) + E;
    for (const b of q.occ) { if (b[0] > x1 || b[3] < x0 || b[2] > z1 || b[5] < z0 || b[1] > y1 || b[4] < y0) continue; if (stops(b, x, y, z, dx, dy, dz)) { q.last = b; return false; } }
    return true;
  };
  yield; const met = corners(P, N); yield;
  const ask = (i) => {
    const had = met(i); if (had >= 0) { out[i * 2] = out[had * 2]; out[i * 2 + 1] = out[had * 2 + 1]; return; }
    const nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2], x = P[i * 3] + nx * 0.03, y = P[i * 3 + 1] + ny * 0.03, z = P[i * 3 + 2] + nz * 0.03; let a = base[0], b = base[1] * (ny < -0.5 ? 1.5 : 1);
    for (const q of src) {
      const dx = q.x - x, dy = q.y - y, dz = q.z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > q.r2) continue; const nd = nx * dx + ny * dy + nz * dz; if (q.k && (nd < 0 || q.nx * dx + q.nz * dz >= 0)) continue; /* a window behind the face, or one seen from behind */ const d = Math.sqrt(d2) || 1e-3, f = nd / d; if (f < -0.25 || (q.k && f < 0)) continue;
      let v; if (q.k) { const g = -(q.nx * dx + q.nz * dz) / d; if (g <= 0.02) continue; v = q.p * f * g / (3.14 * d2 + q.p); } else { const c = 1 - d2 / q.r2; v = q.p * (f * 0.8 + 0.2) * c * c / (0.35 + d2 * 0.55); }
      if (v < 0.002 || !sun(x, y, z, q)) continue; if (q.k) b += v; else a += v;
    }
    out[i * 2] = a; out[i * 2 + 1] = b;
  };
  const same = (i, j) => P[i * 3] === P[j * 3] && P[i * 3 + 1] === P[j * 3 + 1] && P[i * 3 + 2] === P[j * 3 + 2] && N[i * 3] === N[j * 3] && N[i * 3 + 1] === N[j * 3 + 1], cp = (i, j) => { out[i * 2] = out[j * 2]; out[i * 2 + 1] = out[j * 2 + 1]; };
  for (let i = 0, k = 0; i < n;) {
    if (++k % 150 === 0) yield;
    if (i + 5 < n && same(i, i + 3) && same(i + 2, i + 4)) {
      const w = Math.hypot(P[i * 3] - P[i * 3 + 6], P[i * 3 + 1] - P[i * 3 + 7], P[i * 3 + 2] - P[i * 3 + 8]); ask(i); if (w < 0.45) for (const k of [1, 2, 5]) cp(i + k, i); else { ask(i + 1); ask(i + 2); ask(i + 5); } cp(i + 3, i); cp(i + 4, i + 2); i += 6;
    } else { ask(i); cp(i + 1, i); cp(i + 2, i); if (Math.hypot(P[i * 3] - P[i * 3 + 3], P[i * 3 + 1] - P[i * 3 + 4], P[i * 3 + 2] - P[i * 3 + 5]) > 0.45) { ask(i + 1); ask(i + 2); } i += 3; }
  }
}

/* a room's surface: the kit's, and the two lights over it. `tint`, if the room has one, is GLSL: `vec3 paneTint(vec3 at)`, the
   colour the sun has where it falls, from the glass it came by; it reads uSunDir. Uniforms: lamp and sky, set by `hour` */
export function surface(key, tint = '', more = {}) {
  const base = kitMaterial(), m = bothSides(new THREE.MeshLambertMaterial({ vertexColors: true })), u = { uLampCol: { value: new THREE.Vector3() }, uSkyIn: { value: new THREE.Vector3() }, ...more };
  m.customProgramCacheKey = () => 'ogroom' + key; m.userData.u = u;
  m.onBeforeCompile = (sh, r) => {
    base.onBeforeCompile(sh, r); Object.assign(sh.uniforms, u);
    sh.vertexShader = 'attribute vec2 aLamp; varying vec2 vLamp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLamp = aLamp;');
    sh.fragmentShader = ('varying vec2 vLamp; uniform vec3 uLampCol; uniform vec3 uSkyIn;\n' + sh.fragmentShader).replace('outgoingLight += kEm;', 'outgoingLight += kEm + diffuseColor.rgb * (uLampCol * vLamp.x + uSkyIn * vLamp.y);');
    if (tint) sh.fragmentShader = sh.fragmentShader.replace('void main() {', tint + '\nvoid main() {').replace('directLight.color *= gloomK_;', 'directLight.color *= gloomK_ * paneTint(vWPos);');
  };
  return m;
}
export function finish(M, name, L, mat) { const a = lightLater(M, L), m = M.mesh(name); m.geometry.setAttribute('aLamp', new THREE.BufferAttribute(a, 2)); m.material = mat; m.updateMatrix(); return m; }
/* the two lights by the hour: how strong lamplight is by day and by night, and how strong the sky is */
export function hour(mat, { lamp = [1.1, 2.6], col = [1.0, 0.6, 0.3], sky = 3 } = {}) { const u = mat.userData.u, k = lamp[1] + (lamp[0] - lamp[1]) * DAY.k; u.uLampCol.value.set(col[0] * k, col[1] * k, col[2] * k); u.uSkyIn.value.copy(DAY.col).multiplyScalar(sky); }

/* a pane is seen from both its sides, but for an eye that has slipped out through that very window while its body is in the room: that one looks in
   (Session 3784). `mid` is the window's middle and how far it reaches */
export const PANE = /* glsl */`{ vec3 to_ = mat3(modelMatrix) * normal, mid_ = (modelMatrix * vec4(mid.xyz, 1.0)).xyz, me_ = uPlayer + vec3(0.0, 1.2, 0.0); float a_ = dot(cameraPosition - mid_, to_), b_ = dot(me_ - mid_, to_);
  if (a_ * b_ < 0.0 && distance(mix(cameraPosition, me_, a_ / (a_ - b_)), mid_) < mid.w) gl_Position.z = gl_Position.w * 2.0; }`;
const GV = /* glsl */`uniform vec3 uPlayer; attribute vec4 mid; attribute vec3 tint; varying vec2 vUv; varying vec3 vTint; varying vec3 vN; varying float vY; void main(){ vUv = uv; vTint = tint; vN = normal; vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); ${PANE} }`;
export const LEAD = /* glsl */`
float lead(vec2 uv, float s){ vec2 q = vec2(uv.x + uv.y * 0.62, uv.x - uv.y * 0.62) / s, f = abs(fract(q) - 0.5), w = fwidth(q); vec2 l = smoothstep(vec2(0.46) - w, vec2(0.46) + w, f); return max(l.x, l.y) * clamp(1.3 - max(w.x, w.y) * 1.6, 0.35, 1.0); }
float cellTone(vec2 uv, float s){ vec2 c = floor(vec2(uv.x + uv.y * 0.62, uv.x - uv.y * 0.62) / s + 0.0001); return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }`;
/* `paint`, if given, is GLSL that may change `vec3 c`, the glass's own colour, at `vUv` (metres across and up its window) */
export function glass(panes, name, paint = '', more = {}) {
  const p = [], n = [], t = [], c = [], md = [], col = new THREE.Color();
  for (const w of panes) {
    const at = (u, y) => [w.o[0] + w.ax[0] * u - w.nm[0] * w.d, y, w.o[1] + w.ax[1] * u - w.nm[1] * w.d], m = w.flat ? 1 : w.w > 3 ? 18 : 10, us = []; for (let i = 0; i <= m; i++) us.push(w.flat ? w.x + (i ? 1 : -1) * w.w / 2 : w.x + w.w / 2 * Math.sin((i / m - 0.5) * Math.PI)); col.set(w.tint || 0xffffff); const top = Math.max(...us.map((u) => headAt(w, u))), mid = [...at(w.x, (w.y + top) / 2), Math.hypot(w.w, top - w.y) / 2 + 0.6];
    for (let i = 0; i < m; i++) { const a = us[i], b = us[i + 1], v = [[a, w.y], [b, w.y], [b, headAt(w, b)], [a, headAt(w, a)]]; for (const k of [0, 1, 2, 0, 2, 3]) { p.push(...at(v[k][0], v[k][1])); n.push(w.nm[0], 0, w.nm[1]); t.push(v[k][0] - w.x, v[k][1] - w.y); c.push(col.r, col.g, col.b); md.push(...mid); } }
  }
  const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', p, 3], ['normal', n, 3], ['uv', t, 2], ['tint', c, 3], ['mid', md, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: GV, uniforms: { uPlayer: U.uPlayer, uDay: { value: DAY.col }, uDir: { value: DAY.dir }, uSun: { value: 0 }, ...more }, fragmentShader: `uniform vec3 uDay; uniform vec3 uDir; uniform float uSun; varying vec2 vUv; varying vec3 vTint; varying vec3 vN; varying float vY; ${LEAD}
    void main(){ float s = 0.3, e = cellTone(vUv, s); vec3 c = vTint * (0.8 + 0.35 * e); float l = lead(vUv, s); ${paint}
      float in_ = max(0.0, -dot(vN, uDir)); vec3 g = uDay * (0.75 + 0.02 * vY) * mix(0.4, 1.0, smoothstep(0.06, 0.4, uDay.g)) + vec3(1.0, 0.86, 0.6) * uSun * in_ * 1.5; gl_FragColor = vec4(c * g * (1.0 - 0.9 * l) + vec3(0.004), 1.0); }` });
  const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = m.receiveShadow = false; m.matrixAutoUpdate = false; m.userData.tick = () => { mat.uniforms.uSun.value = DAY.sun; }; return m;
}

/* dust in the sun: each mote hangs on the way the light takes from a place in a window's glass to the floor, so a beam is
   seen by what floats in it, wherever the sun stands. `box`: [x0, z0, x1, z1], outside which none is drawn; `floor` as deep as they go */
export class Motes {
  constructor(panes, n, box, { warm = [1.0, 0.86, 0.62], size = 1, seed = 5 } = {}) {
    let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647), sum = panes.reduce((q, w) => q + w.w * w.h, 0), p = [], nm = [], r = [];
    for (const w of panes) for (let i = Math.round(n * w.w * w.h / sum); i > 0; i--) { const u = w.x + (R() - 0.5) * w.w * 0.94, y = w.y + R() * (headAt(w, u) - w.y); p.push(w.o[0] + w.ax[0] * u - w.nm[0] * w.d, y, w.o[1] + w.ax[1] * u - w.nm[1] * w.d); nm.push(w.nm[0], w.nm[1]); r.push(R(), R(), R()); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('nm', new THREE.Float32BufferAttribute(nm, 2)); g.setAttribute('rnd', new THREE.Float32BufferAttribute(r, 3));
    this.u = { uTime: U.uTime, uDir: { value: DAY.dir }, uK: { value: 0 }, uBox: { value: new THREE.Vector4(...box) }, uSize: { value: size }, uH: { value: 720 }, uCol: { value: new THREE.Vector3(...warm) } };
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.u,
      vertexShader: `attribute vec2 nm; attribute vec3 rnd; uniform float uTime; uniform vec3 uDir; uniform float uK; uniform vec4 uBox; uniform float uSize; uniform float uH; varying float vA;
        void main(){ float L = min(position.y / max(uDir.y, 0.08), 34.0), k = fract(rnd.x + uTime * (0.0012 + 0.002 * rnd.y)); vec3 p = position - uDir * L * k;
          p += 0.22 * vec3(sin(uTime * 0.17 + rnd.y * 40.0), sin(uTime * 0.13 + rnd.z * 40.0), sin(uTime * 0.11 + rnd.x * 40.0));
          float in_ = max(0.0, -(nm.x * uDir.x + nm.y * uDir.z)); vec4 v = viewMatrix * vec4(p, 1.0); float d = max(-v.z, 0.1);
          vA = uK * smoothstep(0.03, 0.25, in_) * step(uBox.x, p.x) * step(p.x, uBox.z) * step(uBox.y, p.z) * step(p.z, uBox.w) * smoothstep(0.0, 0.04, k) * smoothstep(1.0, 0.9, k) * smoothstep(0.5, 1.6, d) * (0.35 + 0.65 * rnd.z) * (0.7 + 0.3 * sin(uTime * 0.9 + rnd.y * 60.0));
          gl_Position = projectionMatrix * v; gl_PointSize = clamp((0.012 + 0.014 * rnd.y) * uSize * uH / d, 1.3, 5.0); vA *= min(1.0, 9.0 / d) * smoothstep(0.8, 4.0, d); }`,
      fragmentShader: 'uniform vec3 uCol; varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(uCol * vA * smoothstep(1.0, 0.1, r) * 1.6, 1.0); }' });
    this.mesh = new THREE.Points(g, mat); this.mesh.frustumCulled = false; this.mesh.name = 'motes'; this.mesh.matrixAutoUpdate = false;
  }
  tick(h) { this.u.uK.value = DAY.sun; this.u.uH.value = h; this.mesh.visible = DAY.sun > 0.02; }
}
/* a head under a sloping ceiling: `roof` stops one that goes straight up into it (`ceilAt`, actors/actor.js), and one going up
   and along at once slid through the slope. Each frame, in the air, it is put back under, and the point the camera hangs from with it */
export function under(p, roof) { const v = G.cam && G.cam.piv; if (v) v.y = Math.min(v.y, roof(v.x, v.z) - 0.8); if (G.cam && !G.cam.cut) { const q = G.camera.position; q.y = Math.min(q.y, roof(q.x, q.z) - 0.25); } /* and the view itself, which a leap carries up faster than it can be stopped */ if (p.grounded) return; const c = roof(p.pos.x, p.pos.z) - p.height - 0.02; if (p.pos.y > c) { p.pos.y = c; if (p.vel.y > 0) p.vel.y = 0; } }
export { SURF, DAY };
/* the world as a globe or a chart in any room shows it: three islands and the sea (docs/lore_canon.md, 1), the home island to
   the south, the cold Mark north-west of it, warm Aurenne north-east. `lon` and `lat` in degrees about the three, east and
   north positive. Answers a colour */
const ISLES = [[0, -13, 21, 15, 0x4c5531, 0x3a4524], [-23, 21, 15, 12, 0x6f706a, 0x535653], [24, 17, 14, 11, 0x86683a, 0x66502b]], SEA = [0x294048, 0x2d464e];
export function isle(lon, lat) {
  const wob = Math.sin(lon * 0.31 + lat * 0.17) * 0.13 + Math.sin(lat * 0.43 - lon * 0.23 + 1.7) * 0.13 + Math.sin(lon * 0.71 + lat * 0.59 + 4) * 0.08;
  for (const [x, y, a, b, low, high] of ISLES) { const d = Math.hypot((lon - x) / a, (lat - y) / b) + wob; if (d < 1) return d < 0.45 ? high : low; }
  return SEA[(Math.floor(lon / 15) + Math.floor(lat / 15)) & 1];
}
