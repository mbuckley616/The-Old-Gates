/* global THREE */
// How The Ring looks (Session 4071; game/ringcast.js decides everything): sixteen rough stones, each of its own height and lean, that come up out of the ground one after another round
// the circle, throw off the earth they brought, and have one line of the gate's writing up their inner side, bright as they rise and faint after. They go down for one they let through, down
// again when it is over.
// THROWN DOWN (Session 4202): the writing on them burns up, the earth cracks at their feet and they lean; then they go over, each about its own foot and faster as it goes, from before you round to behind, and land
// along the ground as it lies there, with a jolt, a wall of dust and broken stone. They lie a moment and sink, or get up again (`again`). They are two shapes drawn many times. A stone that stands between the eye and you
// is drawn sunk to the knee: it is there for everybody else (the picture's rule for what is near lets nothing through that is drawn in many copies).
import { G } from '../game/ctx.js';
import { lambert } from '../render/shared.js';
import { clamp, smooth } from '../core/util.js';

const TAU = Math.PI * 2, H = 2.9 /* a stone's whole height, its foot and all */, FOOT = 0.45, OUT = 0.34, SHAPES = 2, GLOW = { uRing: { value: 0 } };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _t = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0);
let made = null, chips = null, now = null, last = null, nth = 0, lit = 0; const BITS = 96, bits = [];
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
  const mat = lambert({ side: THREE.DoubleSide }, { key: 'ringstone', uniforms: GLOW, vpars: 'attribute float aLit; varying float vLit; varying vec3 vRest; varying vec3 vRN;', vnormal: 'vRest = position; vRN = normal; vLit = aLit;' /* (`aLit`: somebody is under this one) */,
    fpars: 'varying float vLit; varying vec3 vRest; varying vec3 vRN; uniform sampler2D noiseTex; uniform float uRing; vec3 kGlow;',
    fcolor: /* glsl */`{ vec3 q = vRest; vec2 u = abs(vRN.x) > abs(vRN.z) ? q.zy : q.xy; float a = texture2D(noiseTex, u * 0.31).r, b = texture2D(noiseTex, u * 1.1 + 0.3).g, c = texture2D(noiseTex, u * 3.1).b; diffuseColor.rgb *= (0.5 + 0.85 * a) * (0.62 + 0.76 * b) * (0.7 + 0.6 * c); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.62, 0.72, 0.42), smoothstep(0.5, 0.7, a) * 0.7 * smoothstep(2.0, 0.5, q.y));
      diffuseColor.rgb = mix(vec3(0.075, 0.058, 0.04), diffuseColor.rgb, smoothstep(0.42, 0.75, q.y + 0.3 * b));
      float row = (q.y - 0.95) / 0.145, id = floor(row), f = fract(row), r = texture2D(noiseTex, vec2(id * 0.173 + 0.11, 0.37)).r, on = step(0.0, row) * step(row, 9.0) * step(vRN.z, -0.5), w = fwidth(q.x) + 0.004, side = r > 0.53 ? 1.0 : r > 0.47 ? 0.0 : -1.0;
      float stem = 1.0 - smoothstep(0.008, 0.008 + w, abs(q.x)), tick = (1.0 - smoothstep(0.055, 0.055 + fwidth(row) + 0.02, abs(f - 0.5))) * (1.0 - smoothstep(0.1, 0.1 + w, abs(q.x - side * 0.1))), sg = max(stem, tick) * on * smoothstep(0.12, 0.42, c + 0.3 * b); diffuseColor.rgb *= 1.0 - 0.72 * sg; kGlow = vec3(1.0, 0.66, 0.28) * sg * (uRing + 1.5 * vLit); }`,
    flight: 'outgoingLight += kGlow;' });
  made = []; for (let k = 0; k < SHAPES; k++) { const g = stone(k); g.setAttribute('aLit', new THREE.InstancedBufferAttribute(new Float32Array(16), 1)); const m = new THREE.InstancedMesh(g, mat, 16); m.name = 'ring-stones'; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.visible = false; m.setColorAt(0, _c.set(1, 1, 1)); G.scene.add(m); made.push(m); }
  chips = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), lambert({ color: 0x5f5a50 }, { key: 'ringbit' }), BITS); chips.name = 'ring-bits'; chips.frustumCulled = false; chips.castShadow = true; chips.count = 0; chips.visible = false; G.scene.add(chips); for (let i = 0; i < BITS; i++) bits.push({ t: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, k: 1, a: Math.random() * 6, g: 0 });
}
/* what breaks off them as they land: one rough lump drawn many times */
function crumbs(x, y, z, sx, sz, n) { for (let i = 0; i < n; i++) { const b = bits[nth = (nth + 1) % BITS], v = 1.5 + Math.random() * 4, q = (Math.random() - 0.5) * 5; b.t = 0.9 + Math.random() * 0.8; b.x = x + (Math.random() - 0.5) * 0.8; b.y = y + 0.15; b.z = z + (Math.random() - 0.5) * 0.8; b.vx = sx * v - sz * q; b.vz = sz * v + sx * q; b.vy = 1.5 + Math.random() * 4; b.k = 0.07 + 0.2 * Math.random() ** 2; b.g = y; } }
function fly(dt) {
  if (!chips || !(chips.visible || bits.some((b) => b.t > 0))) return; let n = 0;
  for (const b of bits) { if (b.t <= 0) continue; b.t -= dt; b.vy -= 20 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += dt * (b.vy ? 8 : 0); if (b.y < b.g + b.k * 0.5) { b.y = b.g + b.k * 0.5; b.vy = Math.abs(b.vy) > 1 ? Math.abs(b.vy) * 0.3 : 0; b.vx *= 0.55; b.vz *= 0.55; } _q.setFromAxisAngle(_s.set(0.6, 0.48, 0.64), b.a); chips.setMatrixAt(n++, _m.compose(_p.set(b.x, b.y, b.z), _q, _s.setScalar(b.k * Math.min(1, b.t * 3)))); }
  chips.count = n; chips.visible = n > 0; chips.instanceMatrix.needsUpdate = true;
}
/* the stones laid out as they are at a moment. `k`: how far up the whole ring is, by the stone */
const none = () => 0;
function lay(L, up, tip, out = none, hop = none) {
  const n = L.ys.length, N = [0, 0]; for (let i = 0; i < n; i++) {
    if (L.ys[i] === null) continue; const a = i / n * TAU, r = roll(i + 1), r2 = roll(i + 40), k = i % 2, tall = 0.86 + 0.2 * r, t = tip(i), flat = clamp(t / 1.3, 0, 1), u = up(i) * (1 - smooth(0, 1, L.down[i])) * (1 - 0.74 * L.veil[i] * (1 - flat) ** 2), go = out(i), R = L.r + 0.2 * Math.sin(t) + go; if (u <= 0.002) continue;
    _q.setFromAxisAngle(UP, a + (r2 - 0.5) * 0.16 + (1 - u) * 0.3 * (r - 0.5)); _t.setFromAxisAngle(X, 0.05 * (r - 0.4) + tip(i)); _q.multiply(_t); _p.set(L.x + Math.sin(a) * R, L.ys[i] - FOOT * tall * Math.cos(t) - (1 - u) * (H + 0.1) * tall + 0.2 * Math.sin(t) + hop(i), L.z + Math.cos(a) * R);
    const m = made[k]; m.setMatrixAt(N[k], _m.compose(_p, _q, _s.set(1.12 + 0.14 * r2, tall, 1.1))); m.geometry.attributes.aLit.array[N[k]] = L.lit[i]; m.setColorAt(N[k]++, _c.setRGB(0.2 + 0.07 * r, 0.195 + 0.06 * r, 0.18 + 0.05 * r2));
  }
  made.forEach((m, k) => { m.count = N[k]; m.visible = N[k] > 0 && G.zone === L.zone; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = m.geometry.attributes.aLit.needsUpdate = true; });
}
const earth = (L, i, n, v) => { if (L.ys[i] === null) return; const a = i / L.ys.length * TAU, s = G.fx.soft; for (let j = 0; j < n; j++) { const b = a + (Math.random() - 0.5) * 0.36, d = L.r + (Math.random() - 0.5) * 0.9; s.emit(L.x + Math.sin(b) * d, L.ys[i] + 0.1, L.z + Math.cos(b) * d, (Math.random() - 0.5) * v, (0.8 + Math.random() * 1.6) * v, (Math.random() - 0.5) * v, 0.6 + Math.random() * 0.5, 0.05 + Math.random() * 0.09, 0.2, 0.165, 0.12, 0.7, 9, 0.5); } if (!(L.veil[i] > 0.3)) for (let j = 0; j < n / 4; j++) s.emit(L.x + Math.sin(a) * L.r + (Math.random() - 0.5), L.ys[i] + 0.2, L.z + Math.cos(a) * L.r + (Math.random() - 0.5), (Math.random() - 0.5) * 0.8, 0.3 + Math.random() * 0.5, (Math.random() - 0.5) * 0.8, 1.1 + Math.random() * 0.7, 0.3, 0.33, 0.28, 0.2, 0.15, -0.05, 1.2, 0.9); };
/* which stones the eye has before it, on its way to you */
function veil(L, dt) {
  const e = G.cam?.c?.position, p = G.player.pos; if (!e || G.zone !== L.zone) return; const dx = p.x - e.x, dz = p.z - e.z, l2 = dx * dx + dz * dz || 1;
  for (let i = 0; i < L.ys.length; i++) { const a = i / L.ys.length * TAU, x = L.x + Math.sin(a) * L.r, z = L.z + Math.cos(a) * L.r, k = clamp(((x - e.x) * dx + (z - e.z) * dz) / l2, 0, 1), d = Math.hypot(e.x + dx * k - x, e.z + dz * k - z), to = k < 0.93 && d < 1.5 && e.y < (L.ys[i] ?? 0) + 5 ? 1 : 0; L.veil[i] = L.eyed ? L.veil[i] + clamp(to - L.veil[i], -dt * 3, dt * 6) : to; } L.eyed = true;
}
/* each a little after the last, both ways round from before you */
const late = (i, n) => 0.16 * Math.min(i, n - i) / (n / 2);
/* how far over each is (`over`, game/ringcast.js), and how far it has been flung from where it stood, once Arcana flings it: all of what is over its own length */
const flung = (L, i) => (L.spare[i] ? 0 : Math.max(0, L.reach[i] - 2.8)), part = (L, i, t) => clamp((t / L.land[i] - 0.3) / 0.7, 0, 1);
const side = (L, i) => { const a = i / L.ys.length * TAU; return [Math.sin(a), Math.cos(a)]; };
/* one comes down: dust out from under the whole length of it, earth and broken stone off its end */
function crash(L, i) {
  if (L.ys[i] === null || L.spare[i]) return; const [sx, sz] = side(L, i), far = L.reach[i] || 0.8, s = G.fx.soft, r0 = L.r + flung(L, i), long = Math.min(2.4, far), y1 = L.ys[i] - Math.tan(L.lean[i] - Math.PI / 2 + 0.03) * long, clear = L.veil[i] < 0.3;
  if (clear) for (let j = 0; j < 13; j++) { const k = Math.random(), d = r0 + 0.3 + long * k, w = Math.random() < 0.5 ? -1 : 1, y = L.ys[i] + (y1 - L.ys[i]) * k, v = 1.6 + Math.random() * 2.2; s.emit(L.x + sx * d + sz * w * 0.4, y + 0.12, L.z + sz * d - sx * w * 0.4, sz * w * v + sx * (0.5 + 1.6 * k), 0.4 + Math.random() * 1.1, -sx * w * v + sz * (0.5 + 1.6 * k), 0.45 + Math.random() * 0.55, 0.3, 0.3, 0.235, 0.155, 0.24, 0.5, 2.8, 1.3); }
  for (let j = 0; j < 9; j++) { const d = r0 + long * (0.6 + 0.5 * Math.random()); s.emit(L.x + sx * d, y1 + 0.1, L.z + sz * d, sx * 2 + (Math.random() - 0.5) * 4, 1.6 + Math.random() * 3, sz * 2 + (Math.random() - 0.5) * 4, 0.5 + Math.random() * 0.5, 0.06 + Math.random() * 0.1, 0.2, 0.165, 0.12, 0.8, 10, 0.4); }
  crumbs(L.x + sx * (r0 + long), y1, L.z + sz * (r0 + long), sx, sz, 4);
}
export const RingLooks = {
  begin(L) { if (!made) make(); now = L; last = null; L.seen = new Set(); L.lit = new Float32Array(L.ys.length); L.veil = new Float32Array(L.ys.length); L.eyed = false; L.up0 = null; lit = 0; },
  /* thrown: the earth cracks at the foot of each */
  fall(L) { L.hit = new Set(); L.up0 = null; for (let i = 0; i < L.ys.length; i++) if (!L.spare[i]) earth(L, i, 6, 0.9); },
  /* and up again, from where they lie */
  again(L) { L.up0 = { t: L.t, tip: L.ys.map((y, i) => L.over(L, i, 9)), out: L.ys.map((y, i) => flung(L, i)) }; for (let i = 0; i < L.ys.length; i++) earth(L, i, 8, 1.2); lit = 2.2; },
  end(L) { last = L; now = null; L.gone = 0; },
  update(L, dt) {
    veil(L, dt); const n = L.ys.length; for (let i = 0; i < n; i++) L.lit[i] += clamp(L.under[i] - L.lit[i], -dt * 2.5, dt * 5); const T = (i) => L.t - late(i, n); for (let i = 0; i < n; i++) if (!L.seen.has(i) && T(i) > 0.02) { L.seen.add(i); earth(L, i, 14, 1.7); }
    const up = (i) => { const u = clamp(T(i) / 0.26, 0, 1); return u < 1 ? 1 - (1 - u) ** 3 : 1; };
    if (L.fell !== null) {
      const t = L.t - L.fell; for (let i = 0; i < n; i++) if (!L.hit.has(i) && t >= L.land[i]) { L.hit.add(i); crash(L, i); }
      lay(L, up, (i) => L.over(L, i, t), (i) => flung(L, i) * part(L, i, t), (i) => { const u = part(L, i, t); return flung(L, i) * 1.1 * u * (1 - u); }); lit = t < L.last ? 2.6 * smooth(0, 0.3, t) : lit * Math.exp(-dt * 5);
    } else if (L.up0 && L.t - L.up0.t < 0.6) { const k = (i) => { const u = clamp((L.t - L.up0.t - 0.5 * late(i, n)) / 0.5, 0, 1); return 1 - u * u * (3 - 2 * u); }; lay(L, up, (i) => L.up0.tip[i] * k(i), (i) => L.up0.out[i] * k(i)); }
    else { lay(L, up, none); lit *= Math.exp(-dt * 1.5); }
    GLOW.uRing.value = 0.16 + lit + 2.4 * Math.exp(-L.t * 1.5) + (L.secs - L.t < 1.5 && L.fell === null ? 0.5 * Math.sin(L.t * 14) : 0);
  },
  /* after it is over: down into the ground they go, or lie where they fell and sink */
  after(dt) {
    fly(dt); const L = last; if (!L) return; L.gone += dt; const fell = L.fell !== null, D = fell ? 1.5 : 0.7, u = clamp((L.gone - (fell ? 1.3 : 0)) / D, 0, 1); if (u >= 1 || G.zone !== L.zone) { last = null; for (const m of made) m.visible = false; return; }
    L.row.carry(L); if (L.gone - dt <= 0 && !fell) for (let i = 0; i < L.ys.length; i += 2) earth(L, i, 5, 0.7); lit *= Math.exp(-dt * 5); GLOW.uRing.value = (0.16 + lit) * (1 - u);
    if (fell) { const y = L.ys; L.ys = y.map((v) => (v === null ? null : v - u * u * 1.1)); lay(L, () => 1, (i) => L.over(L, i, L.last + L.gone), (i) => flung(L, i)); L.ys = y; for (let i = 0; i < y.length; i++) if (L.spare[i] === 2 && u > 0) L.down[i] = Math.max(L.down[i], u); } else lay(L, () => 1 - u * u, none);
  },
  clear() { last = now = null; for (const b of bits) b.t = 0; if (made) for (const m of [...made, chips]) m.visible = false; },
};
