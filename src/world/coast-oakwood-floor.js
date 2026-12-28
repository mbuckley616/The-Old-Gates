/* global THREE */
/* Piece 15's ground (Session 3728): an old wood's floor is leaves, not lawn. Under the crowns the grass is taken off the
   land (`wear`, painted into the region's mask) and a sheet of fallen leaves is laid over it: one square that goes with the
   eye, read off the land's own heights as the grass is (render/grass.js), so the whole floor is one draw however wide the
   wood. Where the leaves lie, where the moss is and whose crown is gold are written once, a metre a cell, in `BED` */
import { G } from '../game/ctx.js';
import * as Land from './land.js';
import { U, lambert } from '../render/shared.js';
import { TAU, sat, smooth, rng, fbm } from '../core/util.js';
import { WAYS, COURSE, BURN, OLDBURN, POOL, TOWER, WALLOWS } from './coast-oakwood-plan.js';

const X0 = -456, Z0 = 484, W = 536, H = 540, REACH = 84, CELL = 2;
const crown = (t) => (t.big ? 10.5 : 7.5) * t.s;

/* the grass worn off under each crown: painted where the roads are, half as strong, and never twice over */
export function wear(T, list) {
  const { g, X, Z } = T; g.save(); g.filter = 'none'; g.globalCompositeOperation = 'lighten';
  for (const t of list) { const x = X(t.x), z = Z(t.z), r = crown(t) * 1.05, k = g.createRadialGradient(x, z, 0, x, z, r); k.addColorStop(0, 'rgb(116,0,0)'); k.addColorStop(0.55, 'rgb(94,0,0)'); k.addColorStop(1, 'rgb(0,0,0)'); g.fillStyle = k; g.beginPath(); g.arc(x, z, r, 0, TAU); g.fill(); }
  g.restore();
}

/* R: how thick the leaves lie. G: moss and roots about a trunk. B: gold leaves, under a crown that has turned */
function* bed(list) {
  const d = new Uint8Array(W * H * 4), L = new Float32Array(W * H), M = new Float32Array(W * H), A = new Float32Array(W * H);
  const each = (x, z, r, f) => { for (let j = Math.max(0, Math.floor(z - r - Z0)); j <= Math.min(H - 1, z + r - Z0); j++) for (let i = Math.max(0, Math.floor(x - r - X0)); i <= Math.min(W - 1, x + r - X0); i++) { const q = Math.hypot(i + X0 + 0.5 - x, j + Z0 + 0.5 - z); if (q < r) f(j * W + i, q); } };
  let n_ = 0; for (const t of list) { if (!(++n_ & 63)) yield; const r = crown(t) * 1.25, au = t.tint >= 0.78 ? 1 : 0; each(t.x, t.z, r, (o, q) => { const k = smooth(r, r * 0.45, q); L[o] = 1 - (1 - L[o]) * (1 - k); M[o] = Math.max(M[o], smooth(3.6 * t.s, 1.1 * t.s, q)); if (au) A[o] = Math.max(A[o], k); }); }
  const off = (x, z, r) => each(x, z, r + 1.5, (o, q) => { L[o] *= smooth(r - 0.6, r + 1.5, q); M[o] *= smooth(r - 0.6, r + 1.5, q); });
  for (const w of WAYS) for (let i = 1; i < w.length; i++) { const a = w[i - 1], b = w[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5); for (let k = 0; k <= n; k++) off(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, 0.7); }
  for (const c of COURSE) off(c.x, c.z, 1.7); off(BURN.x, BURN.z, 13); off(OLDBURN.x, OLDBURN.z, 6); off(POOL.x, POOL.z, POOL.r); off(TOWER.x, TOWER.z, 9); for (const w of WALLOWS) off(w.x, w.z, w.r - 1);
  yield; for (let o = 0; o < W * H; o++) { d[o * 4] = L[o] * 255; d[o * 4 + 1] = M[o] * 255; d[o * 4 + 2] = A[o] * 255; d[o * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
/* fallen oak leaves, some two hundred of them on a tile that meets itself: RGB how light and how red each is, A where one lies */
function leafTile() {
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), r = rng('coast:oakwood:leaves');
  for (let i = 0; i < 300; i++) {
    const x = r() * N, y = r() * N, a = r() * TAU, l = 20 + r() * 13, k = 0.45 + 0.55 * r() * (0.6 + 0.4 * i / 300), red = r();
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { if (x + ox < -40 || x + ox > N + 40 || y + oy < -40 || y + oy > N + 40) continue; g.save(); g.translate(x + ox, y + oy); g.rotate(a);
      for (const s of [0, 1]) { g.fillStyle = s ? `rgb(${255 * k},${255 * red},0)` : `rgb(${255 * k * 0.35},${255 * red},0)`; g.beginPath(); for (let j = 0; j <= 28; j++) { const u = j / 28 * TAU, v = Math.cos(u), w = Math.sin(u), lobe = 0.72 + 0.28 * Math.cos(v * 13); g.lineTo(v * l * (s ? 0.95 : 1.04), w * l * 0.42 * lobe * (1 - 0.25 * v) + (s ? 0 : 2.5)); } g.fill(); }
      g.strokeStyle = `rgba(${255 * k * 0.5},${255 * red},0,0.8)`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-l * 1.2, 0); g.lineTo(l * 0.9, 0); g.stroke(); g.restore(); }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
let sheet = null;
export function* buildFloor(g, list) {
  const n = REACH / CELL, pos = [], idx = []; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) pos.push(i * CELL, 0, j * CELL);
  const w = 2 * n + 1; for (let j = 0; j < 2 * n; j++) for (let i = 0; i < 2 * n; i++) { if (Math.hypot(i - n + 0.5, j - n + 0.5) > n) continue; const a = j * w + i; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3)); geo.setIndex(idx);
  yield; const bedTex = { value: yield* bed(list) }; yield; const u = { uFloorAt: { value: new THREE.Vector2() }, bedTex, leafTex: { value: leafTile() } }; yield;
  const mat = lambert({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }, {
    key: 'oakfloor', uniforms: u,
    vpars: 'uniform sampler2D heightTex; uniform vec2 uFloorAt;',
    vnormal: 'vec2 wxz = uFloorAt + position.xz; objectNormal = vec3(0.0, 1.0, 0.0);',
    vmain: 'transformed = vec3(wxz.x, texture2D(heightTex, landUV(wxz)).r + 0.03, wxz.y);',
    fpars: 'uniform sampler2D normalTex; uniform sampler2D noiseTex; uniform sampler2D bedTex; uniform sampler2D leafTex; uniform vec2 uFloorAt; vec4 oakBed; float oakSpot;',
    fcolor: /* glsl */`
      vec2 q = vWPos.xz; oakBed = texture2D(bedTex, (q - vec2(${X0.toFixed(1)}, ${Z0.toFixed(1)})) / vec2(${W.toFixed(1)}, ${H.toFixed(1)}));
      float a1 = texture2D(noiseTex, q * 0.047).g, a2 = texture2D(noiseTex, q * 0.21).b, a3 = texture2D(noiseTex, q * 0.013).r;
      float lie = smoothstep(0.24, 0.6, oakBed.r + (a1 - 0.5) * 0.5 + (a2 - 0.5) * 0.45);
      vec4 l1 = texture2D(leafTex, q * 0.42), l2 = texture2D(leafTex, mat2(0.8, 0.6, -0.6, 0.8) * q * 0.31 + 0.37);
      vec4 lf = l1.a > 0.5 ? l1 : l2; float on = max(l1.a, l2.a), far = smoothstep(14.0, 48.0, distance(q, uFloorAt));
      float gold = clamp(oakBed.b * 0.8 + smoothstep(0.5, 0.72, a3 * 0.5 + a1 * 0.5) * 0.45, 0.0, 1.0);
      vec3 leaf = mix(mix(vec3(0.185, 0.105, 0.052), vec3(0.3, 0.17, 0.07), lf.g), mix(vec3(0.37, 0.24, 0.075), vec3(0.47, 0.34, 0.11), lf.g), gold) * (0.5 + 0.95 * lf.r);
      vec3 soil = mix(vec3(0.13, 0.092, 0.055), vec3(0.2, 0.145, 0.085), a2);
      vec3 mean = mix(vec3(0.2, 0.122, 0.058), vec3(0.35, 0.24, 0.085), gold) * (0.72 + 0.5 * a2);
      vec3 col = mix(mix(soil, leaf, on * smoothstep(0.1, 0.45, lie + lf.r * 0.25)), mean, far);
      float mo = smoothstep(0.3, 0.7, oakBed.g + (a2 - 0.5) * 0.7 + (a1 - 0.5) * 0.4);
      col = mix(col, vec3(0.13, 0.165, 0.035) * (0.7 + 0.6 * a2), mo * (1.0 - 0.6 * on * step(0.62, lf.g)));
      diffuseColor.rgb = col; diffuseColor.a = max(lie, mo) * smoothstep(${(REACH - 4).toFixed(1)}, ${(REACH - 34).toFixed(1)}, distance(q, uFloorAt));
      oakSpot = smoothstep(0.6, 0.74, texture2D(noiseTex, q * 0.09 + 0.2).r * 0.55 + texture2D(noiseTex, q * 0.31).g * 0.5);`,
    fnormal: 'vec2 nq = texture2D(normalTex, landUV(vWPos.xz)).rg * 2.0 - 1.0; normal = normalize((viewMatrix * vec4(nq.x, sqrt(max(1.0 - dot(nq, nq), 0.0)), nq.y, 0.0)).xyz);',
    /* what comes down through the leaves: the sun in small rounds, warm, where the crowns stand */
    flight: 'outgoingLight += diffuseColor.rgb * uSunColor * vec3(1.0, 0.82, 0.5) * oakSpot * oakBed.r * 0.22 * smoothstep(0.02, 0.2, uSunDir.y);',
  });
  sheet = new THREE.Mesh(geo, mat); sheet.name = 'coast:oakwood:floor'; sheet.frustumCulled = false; sheet.receiveShadow = true; sheet.renderOrder = -1; sheet.userData.u = u; g.add(sheet); floorTick();
}
export function floorTick() {
  if (!sheet) return; const c = G.camera.position, dx = Math.max(X0 - c.x, c.x - X0 - W, 0), dz = Math.max(Z0 - c.z, c.z - Z0 - H, 0); sheet.visible = dx < REACH && dz < REACH && c.y - Land.heightAt(c.x, c.z) < 60;
  if (sheet.visible) sheet.userData.u.uFloorAt.value.set(Math.round(c.x / CELL) * CELL, Math.round(c.z / CELL) * CELL);
}
