/* global THREE */
/* The Keep's great hall: how it is lit (Session 3572). The game lights a room with one key, one sky and the two fires
   nearest you. A hall 27 m long with forty candles, seven fires and twenty windows wants more, so what each of them lays on
   the stone is worked out once as the hall is built and kept at each corner of each face (`bake`), in three parts:
     x  the fires, which burn at any hour       y  the candles, lit as the day goes       z  the day at the windows
   and the shader adds them by the hour (`LIT`). Walls, piers and decks stand in the light's way (`occ`). The sun itself is the game's own
   key, with its shadow, and the two nearest fires are still its point lights: they light whoever stands there.
   Here too: the flames, the panes and what is seen through them, the sun's shafts in the dust, and the soft dark under furniture.
   Every number is a first guess */
import { whenBuilt } from './roomwork.js';
import { U } from '../render/shared.js';
import { kitMaterial } from './kit.js';
import { corners } from '../core/corners.js';
import { DAY } from './roomkit.js';

/* set each frame (`light`, below): the fires with their flicker, how far the candles are lit, the day as a colour */
export const LIT = { uFire: { value: 1 }, uCandle: { value: 0 }, uDay: { value: new THREE.Vector3(1, 1, 1) }, uSunIn: { value: 0 }, uBeam: { value: new THREE.Vector3(0, -1, 0) }, uNightOut: { value: 0 } };
export const STRONG = { fire: 1, candle: 1, day: 1.6 };
export function light(t) {
  const lamp = 1 - Math.min(1, Math.max(0, (DAY.k - 0.3) / 0.45));
  LIT.uFire.value = STRONG.fire * (0.93 + 0.05 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1) + 0.04 * Math.sin(t * 13.7 + 2)) * (0.72 + 0.28 * lamp);
  LIT.uCandle.value = STRONG.candle * lamp; LIT.uNightOut.value = 1 - DAY.k;
  LIT.uDay.value.copy(DAY.col).multiplyScalar(STRONG.day); LIT.uSunIn.value = DAY.sun; LIT.uBeam.value.copy(DAY.dir).multiplyScalar(-1);
  return lamp;
}

/* ---------------- the stone's own material: the kit's, with the light that was worked out laid on it ---------------- */
let mat = null;
function hallMaterial() {
  if (mat) return mat; const kit = kitMaterial(); mat = kit.clone();
  mat.customProgramCacheKey = () => 'og:keephall';
  mat.onBeforeCompile = (sh, r) => {
    kit.onBeforeCompile(sh, r); Object.assign(sh.uniforms, { uFire: LIT.uFire, uCandle: LIT.uCandle, uDay: LIT.uDay });
    sh.vertexShader = 'attribute vec3 aBake; varying vec3 vBake;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBake = aBake;');
    sh.fragmentShader = 'uniform float uFire; uniform float uCandle; uniform vec3 uDay; varying vec3 vBake;\n' + sh.fragmentShader.replace('#include <opaque_fragment>',
      'outgoingLight += diffuseColor.rgb * (vec3(1.0, 0.47, 0.17) * vBake.x * uFire + vec3(1.0, 0.62, 0.3) * vBake.y * uCandle + uDay * vBake.z);\n#include <opaque_fragment>');
  };
  return mat;
}

/* what is laid at a point: `lamps` { x, y, z, i, r, c } (how strong, how far, 1 a candle and 0 a fire), `panes` { x, y, z, nx, nz, a, i }
   (a window's middle, the way it looks in, its area), `occ` boxes [x0, y0, z0, x1, y1, z1] that stand in the way */
/* (filled in when the room is built: world/roomwork.js, Session 3880) */
export function bake(M, lamps, panes, occ, cell = 0) { const out = new Float32Array(M.size * 3); whenBuilt(bakeSteps(M, lamps, panes, occ, cell, out)); return out; }
function* bakeSteps(M, lamps, panes, occ, cell, out) {
  const { P, N } = M.read(), n = P.length / 3;
  const stops = (o, ax, ay, az, dx, dy, dz) => {
    let t0 = 0, t1 = 0.985;
    if (Math.abs(dx) < 1e-6) { if (ax <= o[0] || ax >= o[3]) return false; } else { let a = (o[0] - ax) / dx, b = (o[3] - ax) / dx; if (a > b) { const c = a; a = b; b = c; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 >= t1) return false; }
    if (Math.abs(dy) < 1e-6) { if (ay <= o[1] || ay >= o[4]) return false; } else { let a = (o[1] - ay) / dy, b = (o[4] - ay) / dy; if (a > b) { const c = a; a = b; b = c; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 >= t1) return false; }
    if (Math.abs(dz) < 1e-6) { if (az <= o[2] || az >= o[5]) return false; } else { let a = (o[2] - az) / dz, b = (o[5] - az) / dz; if (a > b) { const c = a; a = b; b = c; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 >= t1) return false; }
    return true;
  };
  /* does anything stand between a and the light `l`: what stopped it last is asked first (the next corner is most often in the
     same shadow), and a box that lies nowhere about the line is passed over (Session 3587) */
  const E = 1e-6, shut = (ax, ay, az, l) => {
    const bx = l.x, by = l.y, bz = l.z, dx = bx - ax, dy = by - ay, dz = bz - az; if (l.last && stops(l.last, ax, ay, az, dx, dy, dz)) return true;
    const x0 = Math.min(ax, bx) - E, x1 = Math.max(ax, bx) + E, y0 = Math.min(ay, by) - E, y1 = Math.max(ay, by) + E, z0 = Math.min(az, bz) - E, z1 = Math.max(az, bz) + E;
    for (const o of l.occ) { if (o[0] > x1 || o[3] < x0 || o[2] > z1 || o[5] < z0 || o[1] > y1 || o[4] < y0) continue; if (stops(o, ax, ay, az, dx, dy, dz)) { l.last = o; return true; } }
    return false;
  };
  /* a light asks only what stands within its reach */
  const about = (l, r) => occ.filter((o) => o[0] < l.x + r && o[3] > l.x - r && o[1] < l.y + r && o[4] > l.y - r && o[2] < l.z + r && o[5] > l.z - r);
  const L = lamps.map((l) => ({ ...l, last: null, occ: about(l, l.r) })), W = panes.map((w) => ({ ...w, r: w.r || 24, last: null, occ: about(w, w.r || 24) }));
  /* what stands on a floor is small and has many corners: which lights reach it is asked once for each `cell` of the air, from its middle */
  const airs = new Map(), air = (x, y, z) => {
    const i = Math.floor(x / cell), j = Math.floor(y / cell), q = Math.floor(z / cell), key = (i + 200) * 1e6 + (j + 200) * 1e3 + q + 200; let a = airs.get(key); if (a) return a; const cx = (i + 0.5) * cell, cy = (j + 0.5) * cell, cz = (q + 0.5) * cell, pick = (list, dim) => list.filter((l) => (l.x - cx) ** 2 + (l.y - cy) ** 2 + (l.z - cz) ** 2 < (l.r + cell) ** 2).map((l) => ({ l, dim: shut(cx, cy, cz, l) ? dim : 1 }));
    a = { L: pick(L, 0.1), W: pick(W, 0.16) }; airs.set(key, a); return a;
  };
  const allL = L.map((l) => ({ l, dim: 0 })), allW = W.map((l) => ({ l, dim: 0 }));
  yield; const met = corners(P, N); yield;
  for (let v = 0; v < n; v++) {
    if (v % 600 === 599) yield;
    const k = v * 3, x0 = P[k], y0 = P[k + 1], z0 = P[k + 2], nx = N[k], ny = N[k + 1], nz = N[k + 2];
    const same = met(v) * 3;
    if (same >= 0) { out[k] = out[same]; out[k + 1] = out[same + 1]; out[k + 2] = out[same + 2]; continue; }
    const x = x0 + nx * 0.06, y = y0 + ny * 0.06, z = z0 + nz * 0.06; let e0 = 0, e1 = 0, e2 = 0; const near = cell ? air(x, y, z) : null;
    for (const { l, dim } of near ? near.L : allL) {
      const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > l.r * l.r) continue;
      const d = Math.sqrt(d2) || 0.01, c = (nx * dx + ny * dy + nz * dz) / d, lam = Math.max(0, c * 0.86 + 0.14); if (lam <= 0) continue;
      const f = 1 - d2 / (l.r * l.r); let e = l.i * lam * f * f / (1 + d2 / 2.2);
      if (dim) e *= dim; else if (e > 0.004 && shut(x, y, z, l)) e *= 0.1;
      if (l.c) e1 += e; else e0 += e;
    }
    for (const { l: w, dim } of near ? near.W : allW) {
      const dx = w.x - x, dy = w.y - y, dz = w.z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > w.r * w.r || dx * w.nx + dz * w.nz >= 0) continue;   /* or it is seen from behind */
      const d = Math.sqrt(d2) || 0.01, cw = -(dx * w.nx + dz * w.nz) / d; if (cw <= 0.02) continue;
      const c = (nx * dx + ny * dy + nz * dz) / d, lam = Math.max(0, c * 0.8 + 0.2), f = 1 - d2 / (w.r * w.r); let e = w.i * w.a * (0.3 + 0.7 * cw) * lam * f / (d2 + w.a * 0.7 + 0.6);
      if (dim) e *= dim; else if (e > 0.004 && shut(x, y, z, w)) e *= 0.16;
      e2 += e;
    }
    out[k] = e0; out[k + 1] = e1; out[k + 2] = e2;
  }
}
/* a mesher's drawing as one mesh of the hall */
export function laid(M, name, lamps, panes, occ, cell) {
  const b = bake(M, lamps, panes, occ, cell), m = M.mesh(name); m.geometry.setAttribute('aBake', new THREE.BufferAttribute(b, 3)); m.material = hallMaterial(); return m;
}

/* ---------------- flames ----------------
   Cards that face the eye, all in one draw: { x, y, z, w, h, kind, k }: kind 0 a fire's tongue, 1 a candle's, 2 the glow about a candle, 3 the glow about a fire */
export function flames(list) {
  const P = [], O = [], T = [], K = [], I = [];
  list.forEach((q, j) => { const b = P.length / 3; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(q.x, q.y, q.z); O.push((u - 0.5) * q.w, (q.kind > 1 ? v - 0.5 : v) * q.h); T.push(u, v); K.push(q.kind, (j * 0.377) % 1, q.k || 1); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aO', new THREE.Float32BufferAttribute(O, 2)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, noiseTex: U.noiseTex, uFire: LIT.uFire, uCandle: LIT.uCandle }, transparent: true, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: 'attribute vec2 aO; attribute vec3 aK; varying vec2 vUv; varying vec3 vK; uniform float uCandle; void main(){ vUv = uv; vK = aK; vec4 mv = modelViewMatrix * vec4(position, 1.0); float on = aK.x > 0.5 && aK.x < 2.5 ? step(0.02, uCandle) : 1.0; vec2 o = aO * on; if (aK.x < 1.5) { vec3 up = mat3(viewMatrix) * vec3(0.0, 1.0, 0.0); mv.xyz += up * o.y; mv.x += o.x; } else mv.xy += o; gl_Position = projectionMatrix * mv; if (aK.x > 1.5) gl_Position.z -= 0.0006 * gl_Position.w; }',
    fragmentShader: /* glsl */`uniform float uTime, uFire, uCandle; uniform sampler2D noiseTex; varying vec2 vUv; varying vec3 vK;
      void main(){ vec3 col = vec3(0.0); float h = vUv.y, px = abs(vUv.x * 2.0 - 1.0);
        if (vK.x < 0.5) {
          float n1 = texture2D(noiseTex, vec2(vUv.x * 0.31 + vK.y, h * 0.27 - uTime * 0.36)).r, n2 = texture2D(noiseTex, vec2(vUv.x * 0.83 + vK.y * 3.1, h * 0.7 - uTime * 0.85)).g;
          float w = (1.0 - h) * (0.42 + 0.6 * n1), m = (1.0 - smoothstep(w * 0.25, w, px + (n2 - 0.5) * 0.5 * h)) * smoothstep(0.0, 0.12, h) * (1.0 - smoothstep(0.45 + 0.45 * n1, 1.0, h));
          col = mix(vec3(0.85, 0.15, 0.015), vec3(1.7, 0.8, 0.2), m * (1.0 - h * 0.8)) * m * uFire;
        } else if (vK.x < 1.5) {
          float sway = 0.12 * sin(uTime * 2.3 + vK.y * 40.0) * h; float w = 0.62 * sqrt(max(h * 1.4, 0.0)) * (1.0 - h); float m = 1.0 - smoothstep(w * 0.4, w + 0.03, abs(vUv.x * 2.0 - 1.0 + sway));
          col = mix(vec3(2.6, 1.5, 0.55), vec3(1.8, 0.7, 0.14), h) * m * uCandle;
        } else {
          float f = max(0.0, 1.0 - length(vUv * 2.0 - 1.0)), fl = 0.9 + 0.1 * sin(uTime * 5.3 + vK.y * 30.0) * sin(uTime * 2.7 + vK.y * 11.0);
          col = (vK.x < 2.5 ? vec3(1.0, 0.52, 0.2) * uCandle * 0.34 : vec3(1.0, 0.42, 0.12) * uFire * 0.3) * f * f * f * vK.z * fl;
        }
        gl_FragColor = vec4(col, 0.0); }`,
  }));
  m.name = 'iron-keep:flames'; m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.renderOrder = 6; return m;
}

/* ---------------- the panes, and what is out of doors ----------------
   Nothing of the city is drawn while you are inside, so a pane shows it by the eye's own line through the glass: the yard's
   wall and the gatehouse where they stand (32 m off), over them the roofs, the lake 80 m down with its causeway, the ridge beyond and the
   sky; to the north the rock. The numbers are the city's own, in the hall's metres. Lead and stained glass are drawn on the pane.
   A pane: { q: four corners, uv: their metres across and up, tint, clear } */
export function glass(list) {
  const P = [], T = [], C = [], K = [];
  for (const p of list) for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...p.q[i]); T.push(...p.uv[i]); C.push(...(p.tint || [1, 1, 1])); K.push(p.clear ? 1 : 0, p.edge || 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 2)); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, noiseTex: U.noiseTex, uDay: { value: DAY.col }, uNightOut: LIT.uNightOut, uSunIn: LIT.uSunIn }, side: THREE.DoubleSide, fog: false,
    vertexShader: 'attribute vec3 aC; attribute vec2 aK; varying vec3 vW, vC; varying vec2 vUv, vK; void main(){ vUv = uv; vC = aC; vK = aK; vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
    fragmentShader: /* glsl */`uniform float uTime, uNightOut, uSunIn; uniform vec3 uDay; uniform sampler2D noiseTex; varying vec3 vW, vC; varying vec2 vUv, vK;
      float h1(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      vec3 outside(vec3 o, vec3 d){
        float day = 1.0 - uNightOut; vec3 sky = mix(uDay * vec3(0.62, 0.8, 1.06), uDay * vec3(1.0, 1.0, 0.98), exp(-max(d.y, 0.0) * 5.0));
        float cl = texture2D(noiseTex, d.xz / (abs(d.y) + 0.22) * 0.09 + uTime * 0.0006).r; sky = mix(sky, uDay * 1.12, smoothstep(0.5, 0.8, cl) * 0.6 * smoothstep(0.0, 0.15, d.y));
        vec3 rock = uDay * vec3(0.23, 0.15, 0.12);
        if (d.z < 0.0) { float a = d.x / max(-d.z, 0.05), r = 0.36 + 0.3 * texture2D(noiseTex, vec2(a * 0.09, 0.3)).r + 0.05 * texture2D(noiseTex, vec2(a * 0.7, 0.7)).g; float e = d.y / max(-d.z, 0.05); vec3 snow = uDay * 0.95; return e < r ? mix(mix(rock, sky, 0.3), snow, smoothstep(r - 0.2, r - 0.05, e + 0.1 * texture2D(noiseTex, vec2(a, e)).g) * 0.7) : sky; }
        /* the yard's wall and its gatehouse */
        float t = (31.0 - o.z) / max(d.z, 1e-3); vec3 q = o + d * t; float top = 6.25 + (fract(q.x / 2.8) < 0.57 ? 1.9 : 1.1); vec3 dk = uDay * vec3(0.165, 0.16, 0.165);
        float bx = abs(abs(q.x) - 7.6); if (bx < 4.6) top = 17.25 + (fract(q.x / 2.1) < 0.5 ? 1.9 : 1.1); else if (abs(q.x) < 3.2) top = 12.85;
        if (abs(q.x) > 40.0) top = 14.2 - abs(q.x) * 0.12;
        if (q.y < top) { vec2 b = vec2(q.x + floor(q.y / 1.3) * 1.3, q.y) / vec2(2.6, 1.3), f = fract(b); float j = smoothstep(0.0, 0.05, f.x) * smoothstep(0.0, 0.08, f.y); if (q.y < -0.5) return uDay * vec3(0.12, 0.13, 0.07); return dk * (0.75 + 0.4 * h1(floor(b))) * mix(0.6, 1.0, j) * (bx < 4.6 ? 1.0 - 0.3 * bx / 4.6 : 1.0); }
        /* the ridge beyond the lake, the lake, the roofs */
        float az = d.x / d.z, ridge = -0.034 + 0.03 * texture2D(noiseTex, vec2(az * 0.12, 0.13)).r + 0.012 * texture2D(noiseTex, vec2(az * 0.9, 0.4)).g, e = d.y / d.z;
        if (e > ridge) return sky;
        vec3 hz = mix(uDay * vec3(0.8, 0.9, 1.0), sky, 0.5);
        if (e > -0.075) return mix(uDay * vec3(0.16, 0.19, 0.12), hz, 0.55);
        vec3 w = o + d * ((-81.0 - o.y) / d.y);
        if (w.z > 372.0) { float r = texture2D(noiseTex, w.xz * vec2(0.006, 0.02) + uTime * 0.002).r; vec3 lk = mix(uDay * vec3(0.16, 0.27, 0.36), uDay * vec3(0.5, 0.62, 0.72), 0.35 + 0.4 * r); if (abs(w.x) < 6.5) lk = uDay * vec3(0.5, 0.48, 0.43); return mix(lk, hz, clamp((w.z - 372.0) / 1600.0, 0.0, 0.45)); }
        vec3 c = o + d * ((-55.0 - o.y) / d.y); vec2 b = c.xz / vec2(9.0, 12.0), id = floor(b), f = fract(b); float r1 = h1(id), slope = step(0.5, f.x); vec3 roof = mix(vec3(0.2, 0.21, 0.24), vec3(0.42, 0.17, 0.11), step(0.55, r1)) * (0.75 + 0.5 * slope) * (0.8 + 0.4 * h1(id + 3.0));
        if (abs(c.x) < 8.0) roof = vec3(0.5, 0.47, 0.4); else if (f.y < 0.14 || f.x < 0.06) roof = vec3(0.1, 0.1, 0.11);
        vec3 col = mix(uDay * roof, hz, 0.12); if (h1(id + 7.0) > 0.45 && abs(f.x - 0.3) < 0.05 && abs(f.y - 0.5) < 0.05) col += vec3(1.6, 0.8, 0.25) * uNightOut;
        return col;
      }
      void main(){
        vec3 d = normalize(vW - cameraPosition); vec3 g = outside(cameraPosition, d);
        /* old glass: a leaded pane is not seen through sharply, a clear one is */
        vec3 soft = d.z < 0.0 ? uDay * vec3(0.72, 0.84, 1.0) : uDay * vec3(0.96, 0.98, 1.0) * (0.8 + 0.25 * smoothstep(-0.2, 0.5, d.y));
        float n = texture2D(noiseTex, vUv * 0.35).r; vec2 q = vec2(vUv.x + vUv.y * 0.62, vUv.x - vUv.y * 0.62) / (vK.x > 0.5 ? 0.5 : 0.34); vec2 id = floor(q); float cell = h1(id);
        g = mix(g, soft * (0.8 + 0.3 * cell), vK.x > 0.5 ? 0.04 : 0.62) * (0.9 + 0.2 * n) * (0.93 + 0.12 * cell) * vC;
        vec2 f = abs(fract(q) - 0.5), w = fwidth(q) * 0.8; float lead = max(smoothstep(0.5 - 0.03 - w.x, 0.5, f.x), smoothstep(0.5 - 0.03 - w.y, 0.5, f.y)); float far = clamp(1.0 - max(w.x, w.y) * 2.2, 0.0, 1.0);
        g *= 1.0 - lead * 0.86 * far - 0.1 * (1.0 - far);
        if (vK.x > 0.5) { g = max(vec3(0.0), mix(vec3(dot(g, vec3(0.3, 0.59, 0.11))), g, 1.35)) * 0.62; } gl_FragColor = vec4(g * 1.25 + vec3(0.003, 0.004, 0.007), 1.0);
      }`,
  }));
  m.name = 'iron-keep:panes'; m.castShadow = m.receiveShadow = false; return m;
}

/* ---------------- the sun's shafts ----------------
   Each sunlit window sends in sheets that lie along the light: across its width and up its height, faint, ragged with dust, cut
   by whatever they meet. The far end is moved by the sun itself in the shader, so they turn with the hour */
export function shafts(wins) {
  const P = [], K = [], I = [], D = [];
  const sheet = (a, b, len, k) => { const n = P.length / 3; for (const [q, u, v] of [[a, 0, 0], [b, 1, 0], [b, 1, 1], [a, 0, 1]]) { P.push(...q); K.push(u, v * len, k); D.push(v * len); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  for (const w of wins) { const { x, z, hw, y0, y1, len } = w, nx = w.nu || 5, ny = w.nv || 4;
    for (let i = 0; i < nx; i++) { const u = x - hw + 2 * hw * (i + 0.5) / nx; sheet([u, y0, z], [u, y1, z], len, w.k / nx); }
    for (let j = 0; j < ny; j++) { const y = y0 + (y1 - y0) * (j + 0.5) / ny; sheet([x - hw, y, z], [x + hw, y, z], len, w.k / ny); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, noiseTex: U.noiseTex, uDay: { value: DAY.col }, uSunIn: LIT.uSunIn, uBeam: LIT.uBeam }, side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: 'attribute vec3 aK; uniform vec3 uBeam; varying vec3 vK, vW; void main(){ vK = aK; vW = position + uBeam * aK.y; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
    fragmentShader: /* glsl */`uniform float uTime, uSunIn; uniform vec3 uDay; uniform sampler2D noiseTex; varying vec3 vK, vW;
      void main(){ float e = smoothstep(0.0, 0.16, vK.x) * smoothstep(1.0, 0.84, vK.x); float n = texture2D(noiseTex, vW.xy * 0.06 + vec2(uTime * 0.004, -uTime * 0.003) + vW.z * 0.05).r, n2 = texture2D(noiseTex, vec2(vK.x * 0.9, vK.y * 0.01)).g;
        float a = vK.z * e * (0.45 + 0.9 * n) * (0.55 + 0.8 * n2) * exp(-vK.y * 0.035) * smoothstep(0.5, 3.5, distance(vW, cameraPosition));
        gl_FragColor = vec4(uDay * vec3(1.0, 0.86, 0.62) * a * uSunIn, 0.0); }`,
  }));
  m.name = 'iron-keep:shafts'; m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.renderOrder = 7; return m;
}

/* ---------------- the soft dark under what stands on a floor ---------------- */
export function contacts(list) {
  const P = [], T = [], K = [];
  for (const { x, y, z, hx, hz, yaw = 0, k = 0.55, s = 0.35 } of list) { const c = Math.cos(yaw), n = Math.sin(yaw), X = hx + s, Z = hz + s, V = (u, v) => { P.push(x + u * X * c + v * Z * n, y + 0.012, z - u * X * n + v * Z * c); T.push(u * X, v * Z); K.push(hx, hz, s, k); }; V(-1, 1); V(1, 1); V(1, -1); V(-1, 1); V(1, -1); V(-1, -1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4)); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
    vertexShader: 'attribute vec2 aT; attribute vec4 aK; varying vec2 vT; varying vec4 vK; void main(){ vT = aT; vK = aK; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vT; varying vec4 vK; void main(){ vec2 d = max(abs(vT) - vK.xy + vK.z, 0.0); float a = 1.0 - smoothstep(0.0, vK.z * 2.0, length(d)); gl_FragColor = vec4(vec3(1.0 - vK.w * a), 1.0); }' }));
  m.name = 'iron-keep:contacts'; m.castShadow = m.receiveShadow = false; m.renderOrder = 1; return m;
}
