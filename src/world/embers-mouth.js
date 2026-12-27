/* global THREE */
/* The Crypt of Embers' chimney where it comes out on the heath (Session 3641): an old round stack of dark stone about sixty metres
   west of the crypt's door, one side of it fallen into a heap you can climb. Across its mouth are bars, but for the gap the rungs go down by.
   When the hearth on the chimney's shelf burns (game/embers.js), its mouth glows and smoke stands over the heath. */
import { rng } from '../core/util.js';
import { heightAt } from './land.js';
import { Mesher, SURF } from './kit.js';
import { G } from '../game/ctx.js';
import { flag } from '../game/state.js';
import { U, HEAD } from '../render/shared.js';
import { nearFar } from './ironhaven-outside-kit.js';
void HEAD;

const PI = Math.PI, ID = 'iron-embers', FLAG = 'hearth:embers:chimney';
export const MOUTH = { x: 453.8, z: 640, in: 3, out: 4.1, h: 4.2, gap: 0.55,
  rim() { const a = this.gap, r = 3.55; return { x: this.x + Math.cos(a) * r, z: this.z + Math.sin(a) * r, y: heightAt(this.x, this.z) + this.h, yaw: PI / 2 - a + PI, name: 'The chimney’s mouth' }; } };
const DARK = [0x77777a, 0x828180, 0x6c6d72], TOP = 0x8e8d88;
const set = { disc: null, plume: null };
const burning = () => !!flag(FLAG);
function show() {
  const on = burning();
  if (set.disc) set.disc.material.color.setRGB(...(on ? [0.2, 0.07, 0.015] : [0.006, 0.006, 0.007])); if (set.plume) set.plume.visible = on;
}
for (const e of ['hearth', 'hearthOut', 'foes']) G.on(e, show);

export function buildMouth(g, zone) {
  const M = MOUTH, R = rng('ironhaven:embers:mouth'), g0 = heightAt(M.x, M.z), N = new Mesher(36441), F = new Mesher(36442), n = 14, y1 = g0 + M.h;
  const at = (r, a, y) => [M.x + Math.cos(a) * r, y, M.z + Math.sin(a) * r];
  /* the stack: courses, each stone a little out of true; its inside, and its rim, which is stood on */
  const C = 7; for (let c = 0; c < C; c++) { const ya = g0 - 0.8 + (M.h + 0.8) * c / C, yb = g0 - 0.8 + (M.h + 0.8) * (c + 1) / C, r = M.out + 0.55 * (1 - c / C) ** 1.4; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = a + 2 * PI / n, k = r + ((c * 7) % 3 - 1) * 0.05; N.ink(DARK[(i + c) % 3], SURF.stone, 0.16).quad(at(k, b, ya), at(k, a, ya), at(k, a, yb), at(k, b, yb), 0.8, 0.8, 1, 1); N.quad(at(M.out - 0.3, a, yb), at(M.out - 0.3, b, yb), at(k, b, yb), at(k, a, yb)); } }
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = a + 2 * PI / n, m = (a + b) / 2; N.ink(DARK[i % 3], SURF.block, 0.14).quad(at(M.in, a, g0 + 0.6), at(M.in, b, g0 + 0.6), at(M.in, b, y1), at(M.in, a, y1), 0.12, 0.12, 0.9, 0.9); N.ink(TOP, SURF.slab, 0.14).quad(at(M.in, a, y1), at(M.in, b, y1), at(M.out + 0.14, b, y1), at(M.out + 0.14, a, y1)); N.quad(at(M.out + 0.14, b, y1 - 0.3), at(M.out + 0.14, a, y1 - 0.3), at(M.out + 0.14, a, y1), at(M.out + 0.14, b, y1), 0.7, 0.7, 1, 1); F.ink(DARK[i % 3], SURF.stone, 0.12).quad(at(M.out + 0.3, b, g0 - 0.8), at(M.out + 0.3, a, g0 - 0.8), at(M.out, a, y1), at(M.out, b, y1), 0.8, 0.8, 1, 1); F.quad(at(M.in, a, y1), at(M.in, b, y1), at(M.out, b, y1), at(M.out, a, y1));
    const r = (M.in + M.out) / 2 + 0.05, hl = (M.out + 0.1) * Math.tan(PI / n); zone.box(M.x + Math.cos(m) * r, M.z + Math.sin(m) * r, (M.out - M.in) / 2, hl, -m, g0 - 2, y1 - 0.05); }
  { const f = zone.floor(M.x, M.z, M.out + 0.1, M.out + 0.1, 0, y1); const c = Math.cos(M.gap), s = Math.sin(M.gap); f.in = (x, z) => { const d = Math.hypot(x, z); return d <= M.out + 0.1 && (d >= M.in - 0.05 || x * c + z * s < 0.55); };
    const e = zone.floor(M.x, M.z, M.in, M.in, 0, g0 + 0.7); e.in = (x, z) => Math.hypot(x, z) <= M.in; }   /* the rim and the bars across hold you; through the gap in them you come down on the soot, by the same rungs */
  N.ink(0x2b2726, SURF.plain, 0.12); for (const u of [-2.55, -2.05, -1.55, -1.05, -0.55, -0.05, 0.45]) N.at(M.x, 0, M.z, -M.gap).box(u, y1 - 0.06, 0, 0.045, 0.045, Math.sqrt(M.in ** 2 - u * u) + 0.1); for (const v of [-1.1, 1.1]) N.box(-1.05, y1 - 0.09, v, 1.6, 0.03, 0.05);
  for (let y = 0; y < 4; y++) { N.box(M.in - 0.12, y1 - 0.25 - y * 0.4, 0, 0.025, 0.025, 0.3); } N.at(0, 0, 0)
  /* the fallen side: blocks up it like steps, wide enough for two feet each */
  const steps = 7; for (let i = 0; i < steps; i++) { const t = i / (steps - 1), a = 1.75 - 0.75 * t, r = M.out + 3.1 - 2.6 * t, x = M.x + Math.cos(a) * r, z = M.z + Math.sin(a) * r, top = g0 + (M.h - 0.35) * (i + 0.7) / (steps - 0.3), low = heightAt(x, z) - 0.6, h = top - low, yaw = -a + R.range(-0.12, 0.12); for (const X of [N, F]) X.ink(DARK[i % 3], SURF.stone, 0.14).box(x, low + h / 2, z, 0.62, h / 2, 0.85, yaw, 0.7); zone.box(x, z, 0.6, 0.83, yaw, low - 1, top - 0.05); zone.floor(x, z, 0.62, 0.85, yaw, top); }
  for (let i = 0; i < 13; i++) { const a = R.range(0.2, 2.9), r = M.out + R.range(1.4, 5.2), x = M.x + Math.cos(a) * r, z = M.z + Math.sin(a) * r, k = R.range(0.16, 0.42); N.ink(DARK[i % 3], SURF.stone, 0.16).box(x, heightAt(x, z) + k * 0.4, z, k, k * 0.7, k * 0.8, R.range(0, 3), 0.7); if (k > 0.3) zone.box(x, z, k, k * 0.8, 0, g0 - 2, heightAt(x, z) + k); }
  const lod = nearFar(g, 'ironhaven:embers:mouth', [M.x, g0 + 2, M.z], N.mesh('ironhaven:embers:mouth:near'), F.mesh('ironhaven:embers:mouth:far'), 120);
  const disc = set.disc = new THREE.Mesh(new THREE.CircleGeometry(M.in, 20), new THREE.MeshBasicMaterial({ color: 0x020202, side: THREE.DoubleSide })); disc.rotation.x = -PI / 2; disc.position.set(M.x, g0 + 0.7, M.z); disc.name = 'ironhaven:embers:mouth:dark'; g.add(disc);
  /* the smoke, seen from the road and the city's wall: one sheet that turns to the eye, thin, leaning with the wind */
  const P = new THREE.PlaneGeometry(1, 1, 1, 8); P.translate(0, 0.5, 0); const m = set.plume = new THREE.Mesh(P, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, noiseTex: U.noiseTex, uLit: { value: 0.5 } },
    vertexShader: 'varying vec2 vU; uniform float uTime; void main() { vU = uv; vec4 o = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec3 r = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0])); float t = uv.y, w = mix(1.3, 7.0, t); vec3 p = o.xyz + r * position.x * 2.0 * w + vec3(9.0 * t * t, t * 34.0, 5.0 * t * t); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'varying vec2 vU; uniform float uTime, uLit; uniform sampler2D noiseTex; void main() { float x = vU.x * 2.0 - 1.0, n = texture2D(noiseTex, vec2(vU.x * 0.16, vU.y * 0.34 - uTime * 0.018)).r, k = texture2D(noiseTex, vec2(vU.x * 0.35 + 0.4, vU.y * 0.8 - uTime * 0.035)).g; float a = smoothstep(1.0, 0.1, abs(x * 1.15 + (n - 0.5) * 1.1)) * smoothstep(0.08, 0.46, n * 0.6 + k * 0.5) * smoothstep(0.0, 0.16, vU.y) * pow(max(1.0 - vU.y, 0.0), 0.7); gl_FragColor = vec4(vec3(0.1, 0.095, 0.095) * uLit, a * 0.95); }' }));
  m.position.set(M.x, y1 - 0.2, M.z); m.name = 'ironhaven:embers:smoke'; m.frustumCulled = false; m.renderOrder = 4; m.onBeforeRender = () => { m.material.uniforms.uLit.value = 0.06 + 0.94 * Math.max(0, Math.min(1, (Math.sin((G.sky.hour - 6) / 12 * PI) + 0.1) * 2.2)); }; g.add(m);
  G.emit('built', 'ironhaven', { spots: [['in', 3.3, y1, 1.5], ['soot', 2.2, g0 + 0.7, 2.6]].map(([k, r, y, near]) => ({ id: 'embers:rungs:' + k, zone: 'ironhaven', x: M.x + Math.cos(M.gap) * r, z: M.z + Math.sin(M.gap) * r, y, r: near, door: true, label: 'Climb down the chimney', act: (q, play) => play.enterZone(ID, { x: 50.4 + 4.6 * Math.cos(PI / 6), z: 4.6 * Math.sin(PI / 6), yaw: PI / 2 + 0.6, y: 5, name: 'The chimney' }) })) });
  show(); return { lod };
}
