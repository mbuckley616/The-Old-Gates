/* global THREE */
import { drain } from '../core/util.js';
// A town's lamps, fires and lit windows as light that falls on things (Session 3567). Michael passed Ironhaven's first
// pass with "Lamps glow at night but do not light the ground yet".
/* The game has three real lights, given to the fires nearest the player, and one more costs every material. A city has
   a thousand. So a city's lights are a table, and every world material (render/shared.js, `patch`) looks up the few
   that reach the place it is drawing: ground, walls, a cart, you and whoever walks beside you are lit alike.

   All of it is one texture of floats (`uLampMap`, 256 square, nearest), in three parts:
     the grid    a texel to each 4 m of the plan: up to eight lights that reach it, the strongest first, two to a number
     the lights  two texels each: where it is and how far it reaches; how strong, when it is lit at dusk, its warmth and
                 its flicker, and which way it faces if it is a window
     the walls   round each light, how far it is to the first solid thing, 64 ways (256 for a great fire), kept as one
                 over the distance, which runs straight along a flat wall. So a lamp does not light the next street
   A reading is one texel by the place, one for each light listed there, and three more for each that is near enough.
   A square lists three lights as a mean, so a dozen readings there at most; thirty-three in the
   fullest. By day, in a room, or in a region with no table (`uLampOn.x` 0) it is the
   one comparison and nothing is read: the vale and the Deepwood are drawn as they were to the bit.

   Whoever builds a table (world/ironhaven-lamps.js) calls `lampTable(rows, solids)`, and sets `LAMP_U.uLampOn` */
export const LM = { size: 256, cell: 4, x0: -272, z0: -568, nx: 136, nz: 236, col: 136, dirs: 64, great: 256, most: 8, maxLights: 1020 };
const map = new THREE.DataTexture(new Float32Array(4), 1, 1, THREE.RGBAFormat, THREE.FloatType);
map.magFilter = map.minFilter = THREE.NearestFilter; map.needsUpdate = true;
/* x: how strong all of it is, 0 for none; y: how dark it is (`uNight`), which lights them one by one */
/* z, w: a city that goes to bed (Session 3735): what share of its lit windows are lit still, 0 where nobody asks; how late it is, 0 to 1 */
/* a table's shape goes with its texture (`userData.lay`): Ironhaven's is `LM`, and a bigger city's is its own (`layOf`). Whoever puts a
   map in `uLampMap` has set its shape with it */
const layOf = (w, h, x0, z0, nx, nz, maxLights) => { const per = Math.floor((w - nx) / 2), rows = Math.ceil(maxLights / per), wide = Math.floor((w - nx) / 16); return { w, h, x0, z0, nx, nz, col: nx, per, walls: rows, wide, maxLights }; };
const HOME = { ...layOf(LM.size, LM.size, LM.x0, LM.z0, LM.nx, LM.nz, LM.maxLights) }, BOX = { value: new THREE.Vector4() }, LAY = { value: new THREE.Vector4() }; let worn = null;
export { layOf as lampLay };
const wear = (m) => { const L = m.userData.lay || HOME; worn = m; BOX.value.set(L.x0, L.z0, L.nx, L.nz); LAY.value.set(L.col, L.per, L.walls, L.wide); }; wear(map);
export const LAMP_U = { uLampMap: { get value() { return worn; }, set value(m) { wear(m); } }, uLampOn: { value: new THREE.Vector4(0, 0, 0, 0) }, uLampBox: BOX, uLampLay: LAY };
/* whose table is lit: each city's watch says every frame whether it is the one, and how; one that is not puts out only its own */
let whose = null;
export function burn(id, map, on, strong = 0, night = 0, share = 0, late = 0) {
  if (on) { whose = id; if (worn !== map) LAMP_U.uLampMap.value = map; LAMP_U.uLampOn.value.set(strong, night, share, late); } else if (whose === id) { whose = null; LAMP_U.uLampOn.value.set(0, 0, 0, 0); }
}
const f1 = (n) => n.toFixed(1);
export const LAMP_HEAD = /* glsl */`
uniform highp sampler2D uLampMap; uniform vec4 uLampOn, uLampBox, uLampLay;
ivec2 lampCell(vec3 p){ return ivec2(floor((p.xz - uLampBox.xy) / ${f1(LM.cell)})); }
ivec2 lampAt(int i){ int per = int(uLampLay.y); return ivec2(int(uLampLay.x) + (i % per) * 2, i / per); }
/* lit when the dark has come as far as \`t\`; a window (t under 0) comes on as the kit's panes do */
/* where people go to bed (\`uLampOn.z\` over 0), whether one who sleeps at \`s\` of the way through the night (0 never, 1 first) is up */
float awake(vec3 p, float s){
  if (uLampOn.z <= 0.0) return 1.0;
  float z = uLampOn.z, of = z > 1.5 ? z - 2.0 /* a city all of one habit: 2 and its share (the Mark; Session 4051) */ : p.x < 96.0 ? 0.13 * z : p.z > 560.0 ? 0.012 : p.z > -30.0 ? (p.x < 480.0 ? 0.42 * z * z : 0.7 * z) : p.z < -474.0 ? 0.75 * z * z : z;   /* the farms, Portclare, the old town, the basins, the hill; the Avenue and the palace */
  return clamp((of - s) * 220.0 + 0.5, 0.0, 1.0);
}
float lampLit(vec3 p, float t){
  if (t < 0.0) return smoothstep(0.0, 0.5, uLampOn.y) * (t < -1.0 ? awake(p, -1.0 - t) : 1.0);
  if (t >= 2.0) { t -= 2.0; return smoothstep(t, t + 0.035, uLampOn.y) * (1.0 - smoothstep(t * 0.9, t * 0.9 + 0.05, uLampOn.w)); }   /* one that is put out when it is late */
  return smoothstep(t, t + 0.035, uLampOn.y);
}
vec3 lampLight(vec3 p, vec3 n){
  ivec2 c = lampCell(p); vec3 sum = vec3(0.0);
  if (c.x < 0 || c.y < 0 || c.x >= int(uLampBox.z) || c.y >= int(uLampBox.w)) return sum;
  vec4 list = texelFetch(uLampMap, c, 0);
  for (int k = 0; k < ${LM.most}; k++) {
    float two = list[k / 2]; int i = (k % 2 == 0 ? int(two) % 4096 : int(two) / 4096) - 1; if (i < 0) break;
    ivec2 o = lampAt(i); vec4 a = texelFetch(uLampMap, o, 0); vec3 d = a.xyz - p; float d2 = dot(d, d), R = a.w; if (d2 >= R * R) continue;
    vec4 b = texelFetch(uLampMap, o + ivec2(1, 0), 0); float dist = sqrt(d2), nl = dot(n, d) / max(dist, 0.05);
    float w = 1.0 - d2 / (R * R), e = b.x * w * w / (1.0 + d2 * 16.0 / (R * R)) * clamp((nl + 0.12) / 1.12, 0.0, 1.0) * lampLit(a.xyz, b.y); if (e <= 0.002) continue;
    if (b.w > -9.0) e *= smoothstep(-0.05, 0.55, -(d.x * sin(b.w) + d.z * cos(b.w)) / max(dist, 0.05));   /* a window throws its light out, not back */
    float at = atan(-d.z, -d.x) / 6.2831853 + 0.5; int N = R > 30.0 ? ${LM.great} : ${LM.dirs};
    float q = at * float(N) - 0.5; int j0 = (int(floor(q)) + N) % N, j1 = (j0 + 1) % N; float fr = fract(q);
    if (R <= 30.0) {
      int wide = int(uLampLay.w); ivec2 r = ivec2(int(uLampLay.x) + (i % wide) * 16, int(uLampLay.z) + 9 + i / wide); vec4 t0 = texelFetch(uLampMap, r + ivec2(j0 / 4, 0), 0); float v1 = (j1 / 4 == j0 / 4 ? t0 : texelFetch(uLampMap, r + ivec2(j1 / 4, 0), 0))[j1 % 4], v = mix(t0[j0 % 4], v1, fr), flat_ = length(d.xz);
      if (v > 0.0) e *= 1.0 - smoothstep(0.45, 1.1, flat_ - 1.0 / v);
    } else if (fract(b.z) > 0.0) {
      int g = int(fract(b.z) * 64.0 + 0.5) - 1; ivec2 r = ivec2(int(uLampLay.x), int(uLampLay.z) + g); vec4 t0 = texelFetch(uLampMap, r + ivec2(j0 / 4, 0), 0); float v1 = (j1 / 4 == j0 / 4 ? t0 : texelFetch(uLampMap, r + ivec2(j1 / 4, 0), 0))[j1 % 4], v = mix(t0[j0 % 4], v1, fr), flat_ = length(d.xz);
      if (v > 0.0) e *= 1.0 - smoothstep(0.6, 2.4, flat_ - 1.0 / v);
    }
    /* its warmth: 0 the red of a furnace, 40 a lamp's amber, 80 a pale cold light; and a fire's flicker */
    float h = floor(b.z); vec3 col = h > 75.0 ? vec3(0.42, 0.78, 0.76) : mix(vec3(1.0, 0.3, 0.06), vec3(1.0, 0.57, 0.24), h / 40.0);
    if (h < 35.0) e *= 0.88 + 0.12 * sin(uTime * 6.1 + float(i) * 2.4) * sin(uTime * 2.3 + float(i));
    sum += col * e;
  }
  return sum * uLampOn.x;
}
/* how far lit a pane is: as it always was, but a lamp's own panes come on with its light */
float paneLit(vec3 p, float night){
  float was = smoothstep(0.0, 0.5, night); if (uLampOn.x <= 0.0 || uLampOn.y > 0.97) return was;
  ivec2 c = lampCell(p); if (c.x < 0 || c.y < 0 || c.x >= int(uLampBox.z) || c.y >= int(uLampBox.w)) return was;
  vec4 list = texelFetch(uLampMap, c, 0);
  for (int k = 0; k < ${LM.most}; k++) {
    float two = list[k / 2]; int i = (k % 2 == 0 ? int(two) % 4096 : int(two) / 4096) - 1; if (i < 0) break;
    ivec2 o = lampAt(i); vec4 a = texelFetch(uLampMap, o, 0); if (abs(a.x - p.x) + abs(a.z - p.z) > 1.9 || abs(a.y - p.y) > 2.2) continue;
    float t = texelFetch(uLampMap, o + ivec2(1, 0), 0).y; if (t >= 0.0) return lampLit(a.xyz, t);
  }
  return was;
}
`;
/* after three's own lights: what the table adds to the light a surface takes */
export const LAMP_ADD = /* glsl */`
if (uLampOn.x > 0.0) reflectedLight.directDiffuse += lampLight(vWPos, inverseTransformDirection(normal, viewMatrix)) * BRDF_Lambert(diffuseColor.rgb);
`;

/* ---------------- the table ----------------
   rows: { x, y, z, reach, power, t (0 to 1: how dark it is when this one is lit; under 0, as a window), warm (0 to 4,
   or 8: cold), face (a window's bearing; none, all ways), eye (the height its walls are asked at), open: true (nothing
   stops it) }. `solid(x, z, r)` answers with what stands about a place, as world/collide.js keeps it */
function cast(it, x, z, dx, dz) {   /* how far along a ray from (x, z) it meets a solid, or Infinity; 0 or less, it stands in it */
  const ox = x - it.x, oz = z - it.z;
  if (it.t === 0) { const b = ox * dx + oz * dz, c = ox * ox + oz * oz - it.r * it.r, h = b * b - c; return h < 0 ? Infinity : -b - Math.sqrt(h); }
  let t0 = -1e9, t1 = 1e9;
  if (it.t === 1) for (let k = 0; k < 2; k++) {
    const o = k ? ox * it.s + oz * it.c : ox * it.c - oz * it.s, d = k ? dx * it.s + dz * it.c : dx * it.c - dz * it.s, h = k ? it.hz : it.hx;
    if (Math.abs(d) < 1e-7) { if (Math.abs(o) > h) return Infinity; continue; }
    const a = (-h - o) / d, b = (h - o) / d; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
  }
  else for (const q of it.e) { const v = (x - q[0]) * q[2] + (z - q[1]) * q[3], w = dx * q[2] + dz * q[3]; if (Math.abs(w) < 1e-7) { if (v > 0) return Infinity; } else if (w < 0) t0 = Math.max(t0, -v / w); else t1 = Math.min(t1, -v / w); }
  return t1 < t0 || t1 < 0 ? Infinity : t0;
}
/* `own`: the table is made and handed back, and not put in the city's place: a room under the ground that has lights of its own (world/embers-light.js) */
/* `lay`: a table of another shape than Ironhaven's (`lampLay`) */
export const lampTable = (rows, solid, own, lay) => drain(lampSteps(rows, solid, own, lay));
export function* lampSteps(rows, solid, own, lay = HOME) {
  const S = lay.w, D = new Float32Array(S * lay.h * 4), cells = new Map(), PER = lay.per, WALLS = lay.walls, W7 = lay.wide; if (WALLS + 9 + Math.ceil(lay.maxLights / W7) > lay.h) throw new Error('lamps: the table is too small'); rows = rows.slice(0, lay.maxLights); let great = 0;
  const fan = (N) => { const w = new Float64Array(N * 2); for (let k = 0; k < N; k++) { const a = ((k + 0.5) / N - 0.5) * Math.PI * 2; w[k * 2] = Math.cos(a); w[k * 2 + 1] = Math.sin(a); } return w; }, FAN = [fan(LM.dirs), fan(LM.great)];
  for (let i = 0; i < rows.length; i++) {
    const l = rows[i]; if (!(i & 31)) yield;
    const o = (Math.floor(i / PER) * S + lay.col + (i % PER) * 2) * 4, big = l.reach > 30, N = big ? LM.great : LM.dirs, wall = new Float32Array(N), ways = FAN[+big]; let g = 0;
    if (!l.open && (!big || great < 9)) {
      const list = solid(l.x, l.z, l.reach).filter((q) => q.y0 < l.eye && q.y1 > l.eye && !(q.t === 0 && q.r < 0.45) && !(cast(q, l.x, l.z, 1, 0) <= 0 && cast(q, l.x, l.z, -1, 0) <= 0));
      wall.fill(l.reach);
      for (const q of list) {   /* only the ways it can stand in: those within its own width, seen from here */
        const mx = q.x - l.x, mz = q.z - l.z, far = Math.hypot(mx, mz), rad = q.t === 1 ? Math.hypot(q.hx, q.hz) : q.r; if (far - rad >= l.reach) continue;
        const mid = (Math.atan2(mz, mx) / (Math.PI * 2) + 0.5) * N, half = far <= rad ? N / 2 : Math.asin(rad / far) / (Math.PI * 2) * N + 1, k1 = far <= rad ? N - 1 : Math.ceil(mid + half);
        for (let k = far <= rad ? 0 : Math.floor(mid - half); k <= k1; k++) { const n = (k + N) % N, d = cast(q, l.x, l.z, ways[n * 2], ways[n * 2 + 1]); if (d > 0 && d < wall[n]) wall[n] = d; }
      }
      for (let k = 0; k < N; k++) wall[k] = 1 / Math.max(wall[k], 0.05);
      if (big) g = ++great;
      const at = big ? ((WALLS + g - 1) * S + lay.col) * 4 : ((WALLS + 9 + Math.floor(i / W7)) * S + lay.col + (i % W7) * 16) * 4; D.set(wall, at);
    }
    D[o] = l.x; D[o + 1] = l.y; D[o + 2] = l.z; D[o + 3] = l.reach; D[o + 4] = l.power; D[o + 5] = l.t; D[o + 6] = Math.round(l.warm * 10) + g / 64; /* a whole number, and which great light's walls are its own after the point */ D[o + 7] = l.face === undefined ? -10 : l.face;
    /* the squares it reaches and is not walled off from */
    const c = LM.cell, R = l.reach, fx = Math.sin(l.face || 0), fz = Math.cos(l.face || 0), seen = (x0, z0, d2) => {   /* whether any way that crosses the square comes to it before a wall */
      const d = Math.sqrt(d2); if (d < 2 || l.open || !wall[0]) return true;
      const at = Math.atan2(z0 + c / 2 - l.z, x0 + c / 2 - l.x); let h = 0; for (let q = 0; q < 4; q++) { let a = Math.atan2(z0 + (q >> 1) * c - l.z, x0 + (q & 1) * c - l.x) - at; a -= Math.round(a / (Math.PI * 2)) * Math.PI * 2; h = Math.max(h, Math.abs(a)); }
      const mid = (at / (Math.PI * 2) + 0.5) * N, w = h / (Math.PI * 2) * N; for (let k = Math.floor(mid - w - 0.5), e = Math.ceil(mid + w + 0.5); k <= e; k++) if (d < 1 / wall[((k % N) + N) % N] + (big ? 2.4 : 1.1)) return true;
      return false; };
    for (let j = Math.max(0, Math.floor((l.z - R - lay.z0) / c)); j <= Math.min(lay.nz - 1, Math.floor((l.z + R - lay.z0) / c)); j++) for (let m = Math.max(0, Math.floor((l.x - R - lay.x0) / c)); m <= Math.min(lay.nx - 1, Math.floor((l.x + R - lay.x0) / c)); m++) {
      const x0 = lay.x0 + m * c, z0 = lay.z0 + j * c, ex = Math.max(x0 - l.x, 0, l.x - x0 - c), ez = Math.max(z0 - l.z, 0, l.z - z0 - c), d2 = ex * ex + ez * ez; if (d2 >= R * R) continue;
      if (l.face !== undefined && (x0 + c / 2 - l.x) * fx + (z0 + c / 2 - l.z) * fz < -c * 0.7) continue;   /* behind a window */
      if (!seen(x0, z0, d2)) continue;
      const w = 1 - d2 / (R * R), k = j * lay.nx + m; let a = cells.get(k); if (!a) cells.set(k, (a = [])); a.push([l.power * w * w / (1 + d2 * 16 / (R * R)), i + 1]);
    }
  }
  yield;
  let over = 0, most = 0, lost = 0, sum = 0;
  for (const [k, a] of cells) { a.sort((p, q) => q[0] - p[0]); most = Math.max(most, a.length); sum += Math.min(a.length, LM.most); if (a.length > LM.most) { over++; lost = Math.max(lost, a[LM.most][0]); } const o = (Math.floor(k / lay.nx) * S + (k % lay.nx)) * 4; for (let n = 0; n < 4; n++) D[o + n] = (a[n * 2] ? a[n * 2][1] : 0) + 4096 * (a[n * 2 + 1] ? a[n * 2 + 1][1] : 0); }
  const t = new THREE.DataTexture(D, S, lay.h, THREE.RGBAFormat, THREE.FloatType); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; t.userData.lay = lay; if (own) return { map: t, power: (i) => (Math.floor(i / PER) * S + lay.col + (i % PER) * 2) * 4 + 4 };
  LAMP_U.uLampMap.value = t;
  return { map: t, lights: rows.length, squares: cells.size, most, over, lost, mean: sum / cells.size };
}
