/* global THREE */
// How The Boulders look (Session 4100; game/bouldercast.js decides everything): rough round stones with earth still on them and one line of the gate's writing about their middle, bright as they come up and as they
// are thrown. They burst into pieces that lie a moment. The stones are one shape drawn up to ten times, and the pieces another.
import { G } from '../game/ctx.js';
import { lambert } from '../render/shared.js';
import { Zones } from '../world/collide.js';

const MOST = 12, BITS = 72, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), GLOW = { uBoul: { value: 0 } }, rnd = (k = 1) => (Math.random() - 0.5) * 2 * k;
const roll = (n) => { const v = Math.sin(n * 91.7 + 2.3) * 43758.5453; return v - Math.floor(v); };
let big = null, small = null, at = 0, flash = 0; const bits = [];
function rock(r, detail, rough, seed) {
  const g = new THREE.IcosahedronGeometry(1, detail), P = g.attributes.position, cut = Array.from({ length: 9 }, (_, i) => { const a = roll(seed + i) * 6.283, h = roll(seed + i + 20) * 2 - 1, w = Math.sqrt(1 - h * h); return [Math.cos(a) * w, h, Math.sin(a) * w, 0.74 + 0.2 * roll(seed + i + 40)]; });
  for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); for (const c of cut) { const d = x * c[0] + y * c[1] + z * c[2] - c[3]; if (d > 0) { x -= c[0] * d; y -= c[1] * d; z -= c[2] * d; } } const n = 1 + rough * (Math.sin(x * 7 + seed) * Math.sin(y * 6.1) + 0.6 * Math.sin(z * 9 + y * 5)); P.setXYZ(i, x * r * n * 1.06, y * r * n * 0.92, z * r * n); }
  g.computeVertexNormals(); return g;
}
function make() {
  const mat = lambert({ color: 0x77736a, flatShading: false }, { key: 'boulder', uniforms: GLOW, vpars: 'varying vec3 vRest;', vnormal: 'vRest = position;', fpars: 'varying vec3 vRest; uniform sampler2D noiseTex; uniform float uBoul; vec3 kGlow;',
    fcolor: /* glsl */`{ vec3 q = vRest * 1.7; float a = texture2D(noiseTex, q.xy * 0.4 + q.z * 0.2).r, b = texture2D(noiseTex, q.zy * 1.3 + 0.3).g, c = texture2D(noiseTex, q.xz * 3.0).b; diffuseColor.rgb *= (0.5 + 0.85 * a) * (0.62 + 0.76 * b) * (0.7 + 0.6 * c); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.07, 0.053, 0.036), 0.8 * smoothstep(0.15, 0.55, -vRest.y + 0.5 * a));
      float u = atan(vRest.z, vRest.x) * 4.5, id = floor(u), f = fract(u) - 0.5, r = texture2D(noiseTex, vec2(id * 0.173 + 0.11, 0.37)).r, y = vRest.y - 0.06, w = fwidth(vRest.y) + 0.004, s = r > 0.5 ? 1.0 : -1.0, line = 1.0 - smoothstep(0.012, 0.012 + w, abs(y)), tick = (1.0 - smoothstep(0.1, 0.16, abs(f))) * (1.0 - smoothstep(0.07, 0.07 + w, abs(y - s * 0.07))), sg = max(line, tick); diffuseColor.rgb *= 1.0 - 0.6 * sg; kGlow = vec3(1.0, 0.66, 0.28) * sg * uBoul; }`,
    flight: 'outgoingLight += kGlow;' });
  const put = (geo, m, n, name) => { const q = new THREE.InstancedMesh(geo, m, n); q.name = name; q.frustumCulled = false; q.castShadow = true; q.receiveShadow = true; q.count = 0; q.visible = false; G.scene.add(q); return q; };
  big = put(rock(0.5, 3, 0.035, 11), mat, MOST, 'boulders'); small = put(rock(0.5, 1, 0.06, 5), lambert({ color: 0x5c5850 }, { key: 'boulderbit' }), BITS, 'boulder-bits'); for (let i = 0; i < BITS; i++) bits.push({ t: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, k: 1, a: Math.random() * 6 });
}
const earth = (x, y, z, n, v) => { const s = G.fx?.soft; if (s) for (let i = 0; i < n; i++) s.emit(x + rnd(0.5), y + 0.1, z + rnd(0.5), rnd(v), Math.random() * 1.7 * v, rnd(v), 0.6 + Math.random() * 0.6, 0.06 + Math.random() * 0.14, 0.22, 0.18, 0.135, 0.6, 7, 0.6); };
export const BoulderLooks = {
  begin(l) { if (!big) make(); flash = 2.6; for (const b of l.b) earth(b.x, b.y + 0.7, b.z, 22, 1.8); },
  burst(s, k = 1) {
    if (!big) return; earth(s.x, s.y, s.z, 34 * k, 3); G.fx?.dust?.(_p.set(s.x, s.y, s.z), Math.round(10 * k)); const g = Zones[G.zone].groundAt(s.x, s.z, s.y + 0.6);
    for (let i = 0; i < 15 * k; i++) { const b = bits[at = (at + 1) % BITS], a = Math.random() * 6.283, v = 2 + Math.random() * 4.5; b.t = 1.1 + Math.random() * 0.7; b.x = s.x + rnd(0.3); b.y = s.y + rnd(0.3); b.z = s.z + rnd(0.3); b.vx = Math.cos(a) * v - (s.vx || 0) * 0.1; b.vz = Math.sin(a) * v - (s.vz || 0) * 0.1; b.vy = 1.5 + Math.random() * 5; b.k = 0.16 + 0.42 * Math.random() ** 2; b.g = g; }
  },
  draw(l, flung, dt) {
    if (!big || !(l || flung.length || big.count || small.count)) return; flash = Math.max(0, flash - dt * 2.2); GLOW.uBoul.value = 0.55 + flash + (flung.length ? 0.9 : 0) + (l && l.secs - l.t < 2.5 ? 0.45 * Math.sin(l.t * 13) : 0); let n = 0;
    const lay = (b, t, k) => { if (n < MOST && k > 0.01) big.setMatrixAt(n++, _m.compose(_p.set(b.x, b.y, b.z), _q.setFromEuler(_e.set(t * (0.3 + 0.1 * b.i) + b.i, t * 0.4 + b.i * 2, 0.2 * b.i)), _s.setScalar(k))); };
    if (l && l.b) for (const b of l.b) lay(b, Math.max(0, b.t), b.k); for (const f of flung) { lay(f, f.t * 14, 1); if (Math.random() < 0.7) G.fx?.soft.emit(f.x, f.y, f.z, rnd(0.4), rnd(0.4), rnd(0.4), 0.5, 0.12, 0.3, 0.26, 0.2, 0.35, 1, 0.8); } big.count = n; big.visible = n > 0; big.instanceMatrix.needsUpdate = true; n = 0;
    for (const b of bits) { if (b.t <= 0) continue; b.t -= dt; b.vy -= 20 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += dt * 9; if (b.y < b.g + b.k * 0.3) { b.y = b.g + b.k * 0.3; b.vy = Math.abs(b.vy) * 0.3; b.vx *= 0.6; b.vz *= 0.6; } small.setMatrixAt(n++, _m.compose(_p.set(b.x, b.y, b.z), _q.setFromEuler(_e.set(b.a, b.a * 0.7, 0)), _s.setScalar(b.k * Math.min(1, b.t * 3)))); }
    small.count = n; small.visible = n > 0; small.instanceMatrix.needsUpdate = true;
  },
  clear() { for (const b of bits) b.t = 0; if (big) { big.count = small.count = 0; big.visible = small.visible = false; } },
};
