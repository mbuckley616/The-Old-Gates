/* global THREE */
// How The Spring's ice wall looks (game/rimewall.js; Session 4065): upright plates of clear ice, one mesh and one draw, that rise out of the water's edge, sink where you or
// whoever is with you goes through and stand again behind you, crack, and go down with the spring. Clear in the middle and bright at their edges, so that one sees out. It decides nothing.
import { G, say } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { NOISE } from './schoolbits.js';
import { clamp, damp, smooth } from '../core/util.js';

const N = 96, ROWS = 2, TAU = Math.PI * 2, R = (i, k) => ((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1 + 1) % 1, rnd = (a = 1) => (Math.random() * 2 - 1) * a;
/* a shard: four long faces round a flat diamond, and four that go up to a point. Each corner: [round the diamond, 0 foot, 1 shoulder, 2 point], and its face's own number */
const FACES = [0, 1, 2, 3].flatMap((q) => { const n = (q + 1) % 4; return [[[q, 0], [n, 0], [n, 1]], [[q, 0], [n, 1], [q, 1]], [[q, 1], [n, 1], [q, 2]]]; }), V = FACES.length * 3, OUT = [[-1, 0], [0, 1], [1, 0], [0, -1]];
let quick = 0, mesh = null, wall = null, k = 0, dirty = true, going = 0; const show = new Float32Array(N), hurt = new Float32Array(N);

function make() {
  const g = new THREE.BufferGeometry(), M = N * ROWS * V, Q = new Float32Array(M * 4); let v = 0;
  for (let w = 0; w < ROWS; w++) for (let i = 0; i < N; i++) FACES.forEach((f, n) => { for (const c of f) { Q.set([c[1] === 2 ? 0 : OUT[c[0]][0], c[1] / 2, i + w * 0.5, (n / 3) | 0], v * 4); v++; } });
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(M * 3), 3)); g.setAttribute('aQ', new THREE.BufferAttribute(Q, 4)); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(M * 2), 2));
  mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uSun: U.uSunColor, uSky: U.uSkyColor, uDir: U.uSunDir, uA: { value: 1 } },
    vertexShader: 'attribute vec4 aQ; attribute vec2 aS; varying vec4 vQ; varying vec2 vS; varying vec3 vW; void main(){ vQ = aQ; vS = aS; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: NOISE + `varying vec4 vQ; varying vec2 vS; varying vec3 vW; uniform vec3 uSun, uSky, uDir; uniform float uA; void main(){
  if (vS.x < 0.03) discard; vec3 n = normalize(cross(dFdx(vW), dFdy(vW))), e = cameraPosition - vW; float far = length(e); e /= max(far, 0.001); if (dot(n, e) < 0.0) n = -n;
  float fr = pow(clamp(1.0 - dot(n, e), 0.0, 1.0), 2.5), id = vQ.z; vec2 q = vec2(vQ.x * 0.35 + id * 3.7, vW.y * 0.9);
  float vein = (1.0 - smoothstep(0.0, 0.05, abs(vn(q * vec2(3.0, 1.1) + 5.0) - 0.5))) * 0.5, more = (1.0 - smoothstep(0.0, 0.05, abs(vn(q * 5.2 + 9.0) - 0.5))) * clamp(vS.y, 0.0, 1.0), cloud = smoothstep(0.42, 0.9, fb(q * 1.6 + 2.0));
  float up = smoothstep(0.35, 1.0, vQ.y), foot = smoothstep(0.3, 0.0, vQ.y), turn = 0.5 + 0.5 * dot(n, normalize(uDir));
  vec3 lit = uSky * 0.5 + uSun * (0.12 + 0.4 * turn) + 0.02; float glint = pow(max(dot(reflect(-e, n), normalize(uDir)), 0.0), 40.0);
  vec3 c = mix(vec3(0.05, 0.2, 0.28), vec3(0.3, 0.55, 0.66), clamp(0.55 * turn * turn + 0.35 * up + 0.5 * fr, 0.0, 1.0)) * lit * 1.3 + vec3(0.3, 0.4, 0.44) * lit * (vein * 0.4 + more) + uSun * glint * 0.8;
  float a = 0.1 + 0.1 * turn + 0.3 * fr + 0.09 * vein + 0.4 * more + 0.1 * cloud + 0.14 * up + 0.22 * foot + glint * 0.5;
  gl_FragColor = vec4(c, clamp(a, 0.0, 0.75) * uA * smoothstep(0.7, 2.6, far)); }` }));
  mesh.name = 'spring:rime'; mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 7; G.scene.add(mesh);
}
function lay(w) {
  const L = w.L, A = mesh.geometry.attributes, P = A.position.array, S = A.aS.array; let v = 0; mesh.position.set(L.x, 0, L.z);
  for (let w1 = 0; w1 < ROWS; w1++) for (let i = 0; i < N; i++) {
    /* the tall ones, a shoulder's breadth over one another; and before and behind them, half a place along, short ones that hide the joins */
    const o = i + w1 * N, s = w1 ? Math.min(show[i], show[(i + 1) % N]) : show[i], tall = w.high * (w1 ? 0.3 + 0.38 * R(o, 1) : 0.98 + 0.26 * R(o, 1)), wide = (w1 ? 0.5 : 0.66) + 0.16 * R(o, 2), thick = (0.13 + 0.1 * R(o, 3)) * Math.min(1, 0.4 + w.high * 0.4), off = w1 ? (R(o, 4) < 0.5 ? 0.17 : -0.17) : (R(o, 4) - 0.5) * 0.16, at = (i + 0.5 + w1 * 0.5 + (R(o, 5) - 0.5) * 0.3) / N * TAU, tw = (R(o, 6) - 0.5) * 0.7, lean = (R(o, 7) - 0.5) * 0.3, tip = (R(o, 8) - 0.5) * 0.5, sh = 0.62 + 0.22 * R(o, 9), y = w.y[i] - 0.06, step = TAU / N * L.r;
    const ca = Math.cos(at), sa = Math.sin(at), ct = Math.cos(tw), st = Math.sin(tw);
    for (const f of FACES) for (const c of f) {
      const up = c[1] === 0 ? 0 : c[1] === 1 ? sh : 1, k1 = c[1] === 2 ? 0 : c[1] === 1 ? 0.86 : 1, u = OUT[c[0]][0] * wide * step * k1 + (c[1] === 2 ? tip * step : 0) + lean * up * Math.min(1, w.high), t = OUT[c[0]][1] * thick * k1, al = u * ct - t * st, out = u * st * 0.35 + t * ct + off;
      P[v * 3] = ca * (L.r + out) - sa * al; P[v * 3 + 1] = y + tall * up * s; P[v * 3 + 2] = sa * (L.r + out) + ca * al; S[v * 2] = s; S[v * 2 + 1] = hurt[i]; v++;
    }
  }
  A.position.needsUpdate = A.aS.needsUpdate = true;
}
const spray = (w, i, n, v) => { if (G.noDraw) return; const a = (i + 0.5) / N * TAU, x = w.L.x + Math.cos(a) * w.L.r, z = w.L.z + Math.sin(a) * w.L.r; for (let j = 0; j < n; j++) G.fx.soft.emit(x + rnd(0.3), w.y[i] + Math.random() * w.high, z + rnd(0.3), rnd(v), 0.6 + Math.random() * v, rnd(v), 0.6 + Math.random() * 0.5, 0.05 + Math.random() * 0.05, 0.72, 0.9, 1, 0.7, 9, 0.4); };
export const Ice = {
  raise(w) { wall = w; k = 0; going = 0; show.fill(0); hurt.fill(0); dirty = true; },
  touch() { dirty = true; },
  crack(w, i) { for (let d = -2; d <= 2; d++) { const j = (i + d + N) % N; hurt[j] = Math.min(1, hurt[j] + 0.4 / (1 + Math.abs(d))); } dirty = true; spray(w, i, 5, 1.2); },
  burst(w, i) { show[i] = 0; dirty = true; spray(w, i, 16, 3.4); },
  step(w, dt) {
    if (wall !== w || !(dt > 0)) return; if (!mesh) { if (G.noDraw) return; make(); }
    const L = w.L, p = G.player, near = [p, G.ally]; k = smooth(0.45, 1.05, L.t - w.born);
    for (let i = 0; i < N; i++) {
      let to = w.on[i] === 1 ? k : 0; if (to > 0 && w.high > 1) { const a = (i + 0.5) / N * TAU, x = L.x + Math.cos(a) * L.r, z = L.z + Math.sin(a) * L.r; for (const o of near) if (o && !o.dead && o.zone === L.zone) { const d = Math.hypot(o.pos.x - x, o.pos.z - z); if (d < 1.9) to = Math.min(to, smooth(0.95, 1.9, d)); } }
      if (Math.abs(show[i] - to) > 0.002) { const was = show[i]; show[i] = damp(show[i], to, to < was ? 16 : 7, dt); if (Math.abs(show[i] - to) < 0.004) show[i] = to; dirty = true; }
    }
    if (dirty || L.deck) { lay(w); dirty = false; } mesh.material.uniforms.uA.value = 1; mesh.visible = G.zone === L.zone && k > 0;
  },
  /* the spring is over: it sinks and runs, plate by plate */
  fall(w, quiet) { if (wall !== w) return; if (quiet || !mesh || !mesh.visible) { this.clear(); return; } going = 1; if (w.high > 1) { say('ice_break', G.player.pos.clone().set(w.L.x, w.L.y + 1, w.L.z), 0.7); for (let i = 0; i < N; i += 3) if (w.on[i] === 1) spray(w, i, 4, 1.4); } },
  /* made, and its shader with it, in a quiet moment while The Spring waits on F, never as it is cast (drawn once with every corner in one place, so nothing is seen) */
  ahead() { if (!mesh && !wall && !G.noDraw) { make(); mesh.visible = true; quick = 2; } else if (quick > 0 && --quick === 0 && !wall && mesh) mesh.visible = false; },
  update(dt) {
    if (!going || !wall || !mesh || !(dt > 0)) return; going -= dt / 1.1; if (going <= 0 || G.zone !== wall.L.zone) { this.clear(); return; }
    for (let i = 0; i < N; i++) if (show[i] > 0) { show[i] = Math.max(0, show[i] - dt * (0.9 + 1.3 * R(i, 7))); hurt[i] = 1; } lay(wall); mesh.material.uniforms.uA.value = clamp(going * 2, 0, 1);
  },
  clear() { wall = null; going = 0; if (mesh) mesh.visible = false; },
};
