/* global THREE */
// How The Ring looks (Session 4071; game/ringcast.js decides everything): sixteen rough stones, each of its own height and lean, that come up out of the ground one after another round
// the circle, throw off the earth they brought, and have one line of the gate's writing up their inner side, bright as they rise and faint after. They go down for one they let through, down
// again when it is over, and fall outward when they are thrown. They are two shapes drawn many times. A stone that stands between the eye and you
// is drawn sunk to the knee: it is there for everybody else (the picture's rule for what is near lets nothing through that is drawn in many copies).
import { G } from '../game/ctx.js';
import { lambert } from '../render/shared.js';
import { clamp, smooth } from '../core/util.js';

const TAU = Math.PI * 2, H = 2.9 /* a stone's whole height, its foot and all */, FOOT = 0.45, OUT = 0.34, SHAPES = 2, GLOW = { uRing: { value: 0 } };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _t = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0);
let made = null, now = null, last = null;
const roll = (n) => { const v = Math.sin(n * 127.1 + 4.7) * 43758.5453; return v - Math.floor(v); };

/* one stone, its foot at 0: a slab six-cornered in plan, that leans in as it goes up and is broken off aslant. The inner side is -z */
function stone(k) {
  const R = 7, plan = [[-0.56, -0.2], [-0.2, -0.27], [0.3, -0.25], [0.6, -0.1], [0.5, 0.2], [0.02, 0.28], [-0.46, 0.18]], n = plan.length, P = [], at = (i, j) => {
    const v = i / (R - 1), [x, z] = plan[j], w = 1.05 - 0.34 * v ** 1.7, g = (a) => (roll(k * 91 + i * 13 + j * 5 + a) - 0.5) * (i ? 0.09 : 0); return [x * w + 0.07 * v * (k ? 1 : -1) + g(1), v * (H - (k ? 0.34 : 0.22) * (x + 0.6) * v ** 3) + (i === R - 1 ? g(3) : 0), z * (1.05 - 0.4 * v) + g(2)]; };
  const tri = (a, b, c) => P.push(...a, ...b, ...c); for (let i = 0; i < R - 1; i++) for (let j = 0; j < n; j++) { const a = at(i, j), b = at(i, (j + 1) % n), c = at(i + 1, j), d = at(i + 1, (j + 1) % n); tri(a, c, b); tri(b, c, d); }
  const mid = [0, H - 0.05, 0]; for (let j = 0; j < n; j++) tri(at(R - 1, j), mid, at(R - 1, (j + 1) % n));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.computeVertexNormals(); return g;
}
function make() {
  const mat = lambert({ side: THREE.DoubleSide }, { key: 'ringstone', uniforms: GLOW, vpars: 'varying vec3 vRest; varying vec3 vRN;', vnormal: 'vRest = position; vRN = normal;',
    fpars: 'varying vec3 vRest; varying vec3 vRN; uniform sampler2D noiseTex; uniform float uRing; vec3 kGlow;',
    fcolor: /* glsl */`{ vec3 q = vRest; vec2 u = abs(vRN.x) > abs(vRN.z) ? q.zy : q.xy; float a = texture2D(noiseTex, u * 0.31).r, b = texture2D(noiseTex, u * 1.1 + 0.3).g, c = texture2D(noiseTex, u * 3.1).b; diffuseColor.rgb *= (0.5 + 0.85 * a) * (0.62 + 0.76 * b) * (0.7 + 0.6 * c); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.62, 0.72, 0.42), smoothstep(0.5, 0.7, a) * 0.7 * smoothstep(2.0, 0.5, q.y));
      diffuseColor.rgb = mix(vec3(0.075, 0.058, 0.04), diffuseColor.rgb, smoothstep(0.42, 0.75, q.y + 0.3 * b));
      float row = (q.y - 0.95) / 0.145, id = floor(row), f = fract(row), r = texture2D(noiseTex, vec2(id * 0.173 + 0.11, 0.37)).r, on = step(0.0, row) * step(row, 9.0) * step(vRN.z, -0.5), w = fwidth(q.x) + 0.004, side = r > 0.53 ? 1.0 : r > 0.47 ? 0.0 : -1.0;
      float stem = 1.0 - smoothstep(0.008, 0.008 + w, abs(q.x)), tick = (1.0 - smoothstep(0.055, 0.055 + fwidth(row) + 0.02, abs(f - 0.5))) * (1.0 - smoothstep(0.1, 0.1 + w, abs(q.x - side * 0.1))), sg = max(stem, tick) * on * smoothstep(0.12, 0.42, c + 0.3 * b); diffuseColor.rgb *= 1.0 - 0.72 * sg; kGlow = vec3(1.0, 0.66, 0.28) * sg * uRing; }`,
    flight: 'outgoingLight += kGlow;' });
  made = []; for (let k = 0; k < SHAPES; k++) { const m = new THREE.InstancedMesh(stone(k), mat, 16); m.name = 'ring-stones'; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.visible = false; m.setColorAt(0, _c.set(1, 1, 1)); G.scene.add(m); made.push(m); }
}
/* the stones laid out as they are at a moment. `k`: how far up the whole ring is, by the stone */
function lay(L, up, tip) {
  const n = L.ys.length, N = [0, 0]; for (let i = 0; i < n; i++) {
    if (L.ys[i] === null) continue; const a = i / n * TAU, r = roll(i + 1), r2 = roll(i + 40), k = i % 2, tall = 0.86 + 0.2 * r, u = up(i) * (1 - smooth(0, 1, L.down[i])) * (1 - 0.74 * L.veil[i]); if (u <= 0.002) continue;
    _q.setFromAxisAngle(UP, a + (r2 - 0.5) * 0.16 + (1 - u) * 0.3 * (r - 0.5)); _t.setFromAxisAngle(X, 0.05 * (r - 0.4) + tip(i)); _q.multiply(_t); const t = tip(i); _p.set(L.x + Math.sin(a) * (L.r + 0.2 * Math.sin(t)), L.ys[i] - FOOT * tall * Math.cos(t) - (1 - u) * (H + 0.1) * tall + 0.18 * Math.sin(t), L.z + Math.cos(a) * (L.r + 0.2 * Math.sin(t)));
    const m = made[k]; m.setMatrixAt(N[k], _m.compose(_p, _q, _s.set(1.12 + 0.14 * r2, tall, 1.1))); m.setColorAt(N[k]++, _c.setRGB(0.2 + 0.07 * r, 0.195 + 0.06 * r, 0.18 + 0.05 * r2));
  }
  made.forEach((m, k) => { m.count = N[k]; m.visible = N[k] > 0 && G.zone === L.zone; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; });
}
const earth = (L, i, n, v) => { if (L.ys[i] === null) return; const a = i / L.ys.length * TAU, s = G.fx.soft; for (let j = 0; j < n; j++) { const b = a + (Math.random() - 0.5) * 0.36, d = L.r + (Math.random() - 0.5) * 0.9; s.emit(L.x + Math.sin(b) * d, L.ys[i] + 0.1, L.z + Math.cos(b) * d, (Math.random() - 0.5) * v, (0.8 + Math.random() * 1.6) * v, (Math.random() - 0.5) * v, 0.6 + Math.random() * 0.5, 0.05 + Math.random() * 0.09, 0.2, 0.165, 0.12, 0.7, 9, 0.5); } for (let j = 0; j < n / 4; j++) s.emit(L.x + Math.sin(a) * L.r + (Math.random() - 0.5), L.ys[i] + 0.2, L.z + Math.cos(a) * L.r + (Math.random() - 0.5), (Math.random() - 0.5) * 0.8, 0.3 + Math.random() * 0.5, (Math.random() - 0.5) * 0.8, 1.1 + Math.random() * 0.7, 0.35, 0.42, 0.38, 0.31, 0.16, -0.1, 1.2, 1); };
/* which stones the eye has before it, on its way to you */
function veil(L, dt) {
  const e = G.cam?.c?.position, p = G.player.pos; if (!e || G.zone !== L.zone) return; const dx = p.x - e.x, dz = p.z - e.z, l2 = dx * dx + dz * dz || 1;
  for (let i = 0; i < L.ys.length; i++) { const a = i / L.ys.length * TAU, x = L.x + Math.sin(a) * L.r, z = L.z + Math.cos(a) * L.r, k = clamp(((x - e.x) * dx + (z - e.z) * dz) / l2, 0, 1), d = Math.hypot(e.x + dx * k - x, e.z + dz * k - z), to = k < 0.93 && d < 1.5 && e.y < (L.ys[i] ?? 0) + 5 ? 1 : 0; L.veil[i] = L.eyed ? L.veil[i] + clamp(to - L.veil[i], -dt * 3, dt * 6) : to; } L.eyed = true;
}
/* each a little after the last, both ways round from before you */
const late = (i, n) => 0.16 * Math.min(i, n - i) / (n / 2);
export const RingLooks = {
  begin(L) { if (!made) make(); now = L; last = null; L.seen = new Set(); L.veil = new Float32Array(L.ys.length); L.eyed = false; },
  fall(L) { L.tipped = L.t; },
  end(L) { last = L; now = null; L.gone = 0; },
  update(L, dt) {
    veil(L, dt); const n = L.ys.length, T = (i) => L.t - late(i, n), tip = L.fell ? (i) => { const u = clamp((L.t - L.fell - 0.05 * roll(i + 9)) / 0.32, 0, 1); return 1.47 * u * u; } : () => 0;
    for (let i = 0; i < n; i++) if (!L.seen.has(i) && T(i) > 0.02) { L.seen.add(i); earth(L, i, 14, 1.7); } if (L.fell && L.t - L.fell > 0.32 && !L.dust) { L.dust = true; for (let i = 0; i < n; i++) { if (L.ys[i] === null) continue; const a = i / n * TAU; G.fx.dust?.({ x: L.x + Math.sin(a) * (L.r + 1.8), y: L.ys[i] + 0.1, z: L.z + Math.cos(a) * (L.r + 1.8) }, 5); } }
    lay(L, (i) => { const u = clamp(T(i) / 0.26, 0, 1); return u < 1 ? 1 - (1 - u) ** 3 : 1; }, tip); GLOW.uRing.value = 0.16 + 2.4 * Math.exp(-L.t * 1.5) + (L.secs - L.t < 1.5 && !L.fell ? 0.5 * Math.sin(L.t * 14) : 0);
  },
  /* after it is over: down into the ground they go, or lie where they fell and sink */
  after(dt) { const L = last; if (!L) return; L.gone += dt; const D = L.fell ? 1.3 : 0.7, u = clamp((L.gone - (L.fell ? 0.5 : 0)) / D, 0, 1); if (u >= 1 || G.zone !== L.zone) { this.clear(); return; } if (L.gone - dt <= 0 && !L.fell) for (let i = 0; i < L.ys.length; i += 2) earth(L, i, 5, 0.7); GLOW.uRing.value = 0.16 * (1 - u); const y = L.ys; if (L.fell) { L.ys = y.map((v) => (v === null ? null : v - u * 0.9)); lay(L, () => 1, () => 1.47); L.ys = y; } else lay(L, () => 1 - u * u, () => 0); },
  clear() { last = now = null; if (made) for (const m of made) m.visible = false; },
};
