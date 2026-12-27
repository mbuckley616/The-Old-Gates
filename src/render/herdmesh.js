/* global THREE */
// How a herd is drawn (Session 3586): every animal of one kind is one instanced mesh, near and far, and every one of
// them has a row of its own in one small texture, the matrices of its bones, read as the corners are placed. So a flock
// of thirty is two draws, each sheep in a pose of its own. The bodies are actors/farmstock.js, the poses farmposes.js.
import { lambert, RIM } from './shared.js';
import { STOCK, buildStock } from '../actors/farmstock.js';
import { Bodies } from '../actors/bodies.js';
import { skeleton, MAX_BONES, ROW } from '../actors/farmposes.js';

export const ROWS = 96;
const bones = { value: null }, data = new Float32Array(ROWS * ROW);
const VERT = /* glsl */`
uniform highp sampler2D uBones; attribute vec4 sIx; attribute vec4 sWt; attribute vec2 mark; attribute vec4 aWho;
mat4 herdBone(float i, int row){ int x = int(i + 0.5) * 3; return transpose(mat4(texelFetch(uBones, ivec2(x, row), 0), texelFetch(uBones, ivec2(x + 1, row), 0), texelFetch(uBones, ivec2(x + 2, row), 0), vec4(0.0, 0.0, 0.0, 1.0))); }
mat4 herdSkin(){ int r = int(aWho.x + 0.5); mat4 m = herdBone(sIx.x, r) * sWt.x; if (sWt.y > 0.0) m += herdBone(sIx.y, r) * sWt.y; if (sWt.z > 0.0) m += herdBone(sIx.z, r) * sWt.z; if (sWt.w > 0.0) m += herdBone(sIx.w, r) * sWt.w; return m; }
`;
let mat = null, depth = null; const made = {}, sk = {};
function materials() {
  if (mat) return;
  bones.value = new THREE.DataTexture(data, MAX_BONES * 3, ROWS, THREE.RGBAFormat, THREE.FloatType); bones.value.needsUpdate = true;
  mat = lambert({ vertexColors: true }, {
    key: 'farmstock', uniforms: { uBones: bones },
    vpars: VERT + 'varying vec3 vRest; varying vec2 vMark; varying vec3 vCoat;\n', vnormal: 'mat4 herdM = herdSkin(); objectNormal = mat3(herdM) * objectNormal;', vmain: 'vRest = position; vMark = mark; vCoat = aWho.yzw; transformed = (herdM * vec4(position, 1.0)).xyz;',
    fpars: '#define RIM_K 0.2\nuniform sampler2D noiseTex; varying vec3 vRest; varying vec2 vMark; varying vec3 vCoat;\n',
    /* the animal's own colour, and the grain of the hair: fine streaks that run down it, softer with distance */
    fcolor: `diffuseColor.rgb *= mix(vec3(1.0), vCoat, clamp(vMark.x, 0.0, 1.0));
      { float g1 = texture2D(noiseTex, vec2(vRest.z * 3.1 + vRest.x * 0.7, vRest.y * 0.75 + vRest.x * 0.4)).a, g2 = texture2D(noiseTex, vec2(vRest.z * 7.0, vRest.y * 1.9 + vRest.x * 5.0)).b;
        diffuseColor.rgb *= 1.0 + vMark.y * (0.55 * (g1 - 0.5) + 0.35 * (g2 - 0.5)); }`,
    /* and the light catches the grain: the normal is leaned by the same noise */
    fnormal: `{ float hb = texture2D(noiseTex, vec2(vRest.z * 2.6 + vRest.x, vRest.y * 1.7 + vRest.x * 1.3)).b * 0.006 * vMark.y * smoothstep(26.0, 6.0, length(vViewPosition)); vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hx = dFdx(hb), hy = dFdy(hb);
      vec3 rx_ = cross(dpy, normal), ry_ = cross(normal, dpx); float dt_ = dot(dpx, rx_); normal = normalize(max(abs(dt_), 1e-9) * normal - sign(dt_) * (hx * rx_ + hy * ry_)); }`,
    flight: RIM,
  });
  depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.customProgramCacheKey = () => 'farmstock:depth';
  depth.onBeforeCompile = (sh) => { sh.uniforms.uBones = bones; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <begin_vertex>', 'vec3 transformed = (herdSkin() * vec4(position, 1.0)).xyz;'); };
}
export const boneRows = data;
export const boneSent = () => { bones.value.needsUpdate = true; };
/* a kind's shape, made the first time it is asked for (some 40 ms the near one): never as a region loads. `shapeSoon` has it cut on a thread
   beside the game (actors/bodies.js; Session 3778), and says whether it has come; where there is no thread it is made here */
export function shapeOf(kind, far) { const k = kind + (far ? ':far' : ''); if (!made[k]) { const b = buildStock(kind, far); made[k] = b.geo; sk[kind] = sk[kind] || skeleton(b.bones); } return made[k]; }
const asked = {};
export function shapeSoon(kind, far, d) {
  const k = kind + (far ? ':far' : ''); if (made[k]) return true; const q = asked[k] || (asked[k] = { t: performance.now() });
  if (Bodies.askStock(q, kind, far, d)) { made[k] = q.geo; sk[kind] = sk[kind] || skeleton(q.bones); delete asked[k]; return true; }
  if (Bodies.dead || q.bad || performance.now() - q.t > 4000) { shapeOf(kind, far); return true; } return false;
}
export const isMade = (kind, far) => !!made[kind + (far ? ':far' : '')];
export function skeletonOf(kind) { if (!sk[kind]) shapeOf(kind, true); return sk[kind]; }

export class HerdMesh {
  constructor(parent, kind, far, cap) {
    materials(); const g0 = shapeOf(kind, far), g = new THREE.BufferGeometry(); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setIndex(g0.index);
    this.who = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.who.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aWho', this.who);
    const m = this.mesh = new THREE.InstancedMesh(g, mat, cap); m.customDepthMaterial = depth; m.frustumCulled = false; m.castShadow = !far; m.receiveShadow = true; m.count = 0; m.visible = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.name = 'stock:' + kind; parent.add(m); this.cap = cap; this.n = 0;
  }
  begin() { this.n = 0; }
  add(M, row, tint) { if (this.n >= this.cap) return; M.toArray(this.mesh.instanceMatrix.array, this.n * 16); this.who.setXYZW(this.n, row, tint[0], tint[1], tint[2]); this.n++; }
  end() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.mesh.instanceMatrix.needsUpdate = true; this.who.needsUpdate = true; } }
}
export { STOCK };
