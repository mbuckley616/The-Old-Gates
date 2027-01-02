/* global THREE */
// Weather at sea that you can see coming (Session 4188; backlog stage 7). One dark cloud, low over the water, with its rain hanging under it: seen ten minutes off, going its own way at its own pace
// before the wind. One sails round it, rides it out, or uses it: under it the wind drives her half as fast again, the rain comes across her deck and the sea is short and steep. Then it is past.
//   It is the day's and the hour's and nothing else, as the weather is (render/weather.js): the same day has the same squalls, and nothing is saved. A day after the first has one or two (`SLOTS`), by daylight,
// never two at once, and never two running over the same way between harbours. One is left out while the day's own rain falls: under a sky that rains all over there is no seeing it come.
//   It is not the Drum (world/seawaters-live.js): that stands where it stands, as wide as a country, black, with lightning. This is a single cloud with fair sky all round it, and it moves.
//   It tears nothing, sinks nobody and hurts nothing: whether it ever should is a rule of Michael's to choose.
// Three hooks and no more: `Seas` (world/sea.js) builds it and steps it after the five waters; `G.weather.over` (render/weather.js) asks it what it lays over the day's own weather; its jump-in is a row of game/jumps.js.
import { G } from '../game/ctx.js';
import { S, setFlag } from '../game/state.js';
import { Sail, START } from '../game/sail.js';
import { MURK, U } from '../render/shared.js';
import { weatherAt } from '../render/weather.js';
import { clamp, hash2, lerp, smooth } from '../core/util.js';
import { GATES, ISLES, SMALL, THINGS, WAYS, lengthOf, onWay } from './seachart.js';
import { REGIONS } from './regions.js';
import { BANK } from './fogbank.js';
import { WAVES } from './swell.js';
import { WATERS, offEdge } from './seawaters.js';
import { SHIP } from './ship.js';
import { SHOALS } from './shoals.js';

/* metres, and metres a second. `r`: the cloud, from its middle to its edge across the way it goes (along it, `long` of that); `rain`: where the rain under it is whole, and where it ends; `cloud`: where
   its shade is whole and where it ends; `base`, `top`: how high it hangs and stands. `go`: its pace. First guesses all */
export const SQUALL = { r: 700, long: 0.86, rain: [430, 620], cloud: [560, 1150], base: 270, top: 1080, go: [5, 7], lean: 0.5, grow: 0.9, sees: [10300, 9000],
  wind: 0.5 /* how much more of it reaches her sails */, wave: [0.6, 0.75, 1, 1.75, 1.75] /* short and steep: the long ones lie down and the short ones stand up. Bounds, as the five waters' are */ };
/* when: the hour each of a day's two is at the middle of its life, and half how long it lives (hours; an hour is a hundred seconds) */
const SLOTS = [{ at: [8.7, 9.2], half: 4.7 }, { at: [18.4, 18.8], half: 4.4 }], HOUR = 100, WAY = Math.atan2(0.6, 0.8);   /* the way the wind blows (`uWind`) */
const OPEN = WAYS.slice(0, 3);   /* the three that cross the open sea */

/* ---------------- which there are ---------------- */
const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const offLine = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); };
/* whether its middle may be at a place: off the land and every coast's mist, clear of the Drum, of the Floes and of the fog that stays */
export function mayBe(x, z) {
  const r = SQUALL.cloud[1];
  for (const id in GATES) { const o = REGIONS[id] ? REGIONS[id].origin : [0, 0]; if (Math.max(Math.abs(x - o[0]), Math.abs(z - o[1])) < GATES[id] + r * 0.6) return false; }
  for (const s of ISLES) { if (inside(x, z, s.pts)) return false; for (let i = 0; i < s.pts.length; i++) if (offLine(x, z, s.pts[i], s.pts[(i + 1) % s.pts.length]) < r * 0.8) return false; }
  return offEdge('drum', x, z) > r + 900 && offEdge('floes', x, z) > r && Math.hypot(x - THINGS.fog.x, z - THINGS.fog.z) > BANK.r + r * 0.6;
}
const made = new Map(), ways = [];
/* whether a slot has one at all. Where a day is to have one and not two, it is the slot drawn for it, or the other if that is rained on */
function due(day, i) {
  const dry = (j) => { const q = SLOTS[j], mid = day * 24 + (q.at[0] + q.at[1]) / 2; for (let h = 1 - q.half; h <= q.half - 1; h += 0.7) { const t = mid + h; if (weatherAt(Math.floor(t / 24), t - Math.floor(t / 24) * 24).rain > 0.05) return false; } return true; };
  return day > 1 && dry(i) && (hash2(day, 9, 4188) < 0.5 || i === (hash2(day, 10, 4188) < 0.5 ? 0 : 1) || !dry(1 - i));
}
/* which way each goes over (-1: there is none): never the one that the last went over. Told in order from the second day, once, and kept */
function wayOf(n) { for (let m = ways.length; m <= n; m++) { if (!due(m >> 1, m & 1)) { ways.push(-1); continue; } let k = m - 1; while (k >= 0 && ways[k] < 0) k--; const r = hash2(m, 5, 4188); ways.push(k < 0 ? Math.floor(r * 3) : (ways[k] + (r < 0.5 ? 1 : 2)) % 3); } return ways[n]; }
/* the squall of a day's slot, or null: { n, way, x, z (at the middle of its life), vx, vz (metres an hour), a, b (when it begins and ends, in hours from the first day's), yaw, size, seed } */
export function slotOf(day, i) {
  const n = day * 2 + i; if (made.has(n)) return made.get(n); if (made.size > 64) made.clear();
  const r = (k) => hash2(n, k, 4188), q = SLOTS[i], mid = day * 24 + lerp(q.at[0], q.at[1], r(1)), way = wayOf(n); let s = null;
  if (way >= 0) {
    const w = OPEN[way], L = lengthOf(w.pts);
    for (let k = 0; k < 80 && !s; k++) {
      const p = onWay(w.from, w.to, L * lerp(0.22, 0.8, r(20 + k * 3))), yaw = WAY + (r(21 + k * 3) * 2 - 1) * SQUALL.lean, v = lerp(SQUALL.go[0], SQUALL.go[1], r(22 + k * 3)) * HOUR, vx = Math.cos(yaw) * v, vz = Math.sin(yaw) * v;
      let ok = true; for (let h = -q.half; h <= q.half && ok; h += q.half / 12) ok = mayBe(p.x + vx * h, p.z + vz * h);
      if (ok) s = { n, way, x: p.x, z: p.z, vx, vz, yaw, a: mid - q.half, b: mid + q.half, mid, size: lerp(0.9, 1.12, r(3)), seed: r(4) };
    }
  }
  made.set(n, s); return s;
}
/* the one there is at an hour, where it is in the world and how much of it (0 to 1), or null */
export function squallAt(day, hour, out = {}) {
  const T = day * 24 + hour;
  for (let i = 0; i < 2; i++) { const s = slotOf(day, i); if (!s || T <= s.a || T >= s.b) continue; out.s = s; out.x = s.x + s.vx * (T - s.mid); out.z = s.z + s.vz * (T - s.mid); out.k = smooth(s.a, s.a + SQUALL.grow, T) * (1 - smooth(s.b - SQUALL.grow, s.b, T)); return out; }
  return null;
}
/* metres from its middle, as it is shaped: the same number means the same all round it */
const offMid = (q, x, z) => { const dx = x - q.x, dz = z - q.z, c = Math.cos(q.s.yaw), s = Math.sin(q.s.yaw); return Math.hypot((dx * c + dz * s) / SQUALL.long, dz * c - dx * s) / q.s.size; };

/* ---------------- as it is seen ----------------
   One round box about it, and a line from the eye stepped through that: cloud above, rain under it, and the sea it darkens. What stands before it hides it and what stands behind it is hidden, by the depth of where the line goes in. */
const WIDE = 1.4, NEAR = 70;   /* the box, in its own radius; and nearer than this nothing of it is drawn, so that one's own ship is never behind it: there the weather's own rain falls */
const UNI = { uMid: { value: new THREE.Vector3() }, uGo: { value: new THREE.Vector2(1, 0) }, uSize: { value: 1 }, uK: { value: 0 }, uSeed: { value: 0 }, uSteps: { value: 24 }, uIn: { value: 0 } };
const VERT = 'varying vec3 vP; varying vec2 vZ; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vZ = vec2(projectionMatrix[2][2], projectionMatrix[3][2]); gl_Position = projectionMatrix * viewMatrix * w; }';
const f1 = (v) => v.toFixed(1);
const FRAG = MURK + /* glsl */`
uniform sampler2D noiseTex; uniform float uTime, uSize, uK, uSeed, uIn; uniform int uSteps; uniform vec3 uMid, uHorizon, uCloudLit, uCloudDark, uSkyColor, uSunDir, uSunColor; uniform vec2 uGo; varying vec3 vP; varying vec2 vZ;
const float R = ${f1(SQUALL.r)}, BASE = ${f1(SQUALL.base)}, TOP = ${f1(SQUALL.top)};
/* billows, 0 to 1: one noise laid over three planes that stand aslant to one another, so that no side of it is drawn out in lines; the two finer are folded, round outward and creased inward, which is what makes heads of it and not smoke */
float broad(vec2 a, vec2 b){ return textureLod(noiseTex, a * 0.0005 + uSeed, 0.0).r + textureLod(noiseTex, b * 0.00055 + uSeed * 3.1, 0.0).g; }
float heads(vec2 a, vec2 b){ return min((abs(textureLod(noiseTex, a * 0.0013 + uSeed * 5.3, 0.0).g - 0.5) + abs(textureLod(noiseTex, b * 0.0015 + 0.3, 0.0).r - 0.5)) * 2.0, 1.0); }
float curls(vec2 a, vec2 b){ return min((abs(textureLod(noiseTex, a.yx * 0.0031 + uSeed, 0.0).b - 0.5) + abs(textureLod(noiseTex, b * 0.0034 + 0.6, 0.0).r - 0.5)) * 1.6, 1.0); }
void planes(vec3 p, out vec2 a, out vec2 b){ a = vec2(p.x + p.z * 0.45, p.y * 1.1 - uTime * 1.5), b = vec2(p.z - p.x * 0.4, p.y * 1.1 + p.x * 0.2 - uTime * 1.5); }
/* how deep in the cloud a place is: metres in from its skin (x, and y for each whole lump over a half), of a body broad at its foot that draws in and breaks up as it climbs */
vec2 skin(vec3 p){ float h = clamp((p.y - BASE) / (TOP - BASE), 0.0, 1.0), r = length(vec2(p.x / ${SQUALL.long.toFixed(2)}, p.z)) / uSize, w = R * (1.06 - 0.1 * smoothstep(0.0, 0.3, h) - 0.5 * h * h * h); return vec2(w - r - 700.0 * smoothstep(0.72, 1.05, h), mix(300.0, 900.0, smoothstep(0.0, 0.6, h))); }
void main(){
  if (gl_FrontFacing) discard;
  vec3 eye = cameraPosition, dir = normalize(vP - eye), o = eye - uMid, q; vec2 g = uGo;
  /* its own numbers: x the way it goes, z across it */
  o = vec3(o.x * g.x + o.z * g.y, eye.y, o.z * g.x - o.x * g.y); q = vec3(dir.x * g.x + dir.z * g.y, dir.y, dir.z * g.x - dir.x * g.y);
  float W = R * uSize * ${WIDE.toFixed(2)}, A = max(dot(q.xz, q.xz), 1e-6), B = dot(o.xz, q.xz), C = dot(o.xz, o.xz) - W * W, D = B * B - A * C; if (D <= 0.0) discard;
  D = sqrt(D); float t0 = max((-B - D) / A, 0.0), t1 = (-B + D) / A, H = TOP + 500.0;
  if (abs(q.y) > 1e-5) { float a = -o.y / q.y, b = (H - o.y) / q.y; t0 = max(t0, min(a, b)); t1 = min(t1, max(a, b)); }
  t0 = max(t0, ${f1(NEAR)}); if (t1 <= t0) discard;
  float away = length(o.xz), sea = q.y < -1e-5 && t1 > -o.y / q.y - 1.0 ? 1.0 : 0.0, n = float(uSteps), dt = (t1 - t0) / n, j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec3 col = vec3(0.0); float a = 1.0, mean = 0.0;
  vec3 s = normalize(vec3(uSunDir.x * g.x + uSunDir.z * g.y, uSunDir.y + 0.25, uSunDir.z * g.x - uSunDir.x * g.y));
  vec3 under = uCloudDark * vec3(0.11, 0.125, 0.15), lit = uCloudLit * vec3(0.5, 0.52, 0.56) + uSunColor * 0.04, rainy = mix(uCloudDark * vec3(0.18, 0.205, 0.23), uHorizon * vec3(0.25, 0.27, 0.29), 0.45);
  for (int i = 0; i < 32; i++) {
    if (i >= uSteps || a < 0.03) break;
    vec3 p = o + q * (t0 + (float(i) + j) * dt); vec3 c = vec3(0.0); float den = 0.0;
    if (p.y > BASE - 130.0) {
      /* the broad noise first, and the finer only where they could still make cloud of it: most steps are in clear air, and this is the whole price of it */
      vec2 pa, pb, sk = skin(p);
      if (sk.x + 0.54 * sk.y > 0.0) {
        planes(p, pa, pb); float k = broad(pa, pb) * 0.3;
        if (sk.x + (k - 0.06) * sk.y > 0.0) {
          k += heads(pa, pb) * 0.34 + curls(pa, pb) * 0.1;
          float in_ = sk.x + (k - 0.5) * sk.y, foot = smoothstep(BASE - 50.0, BASE + 40.0, p.y + (k - 0.5) * 260.0); den = smoothstep(0.0, 70.0, in_) * foot * 0.014;
          if (den > 0.0) { vec3 p2 = p + s * 120.0; vec2 s2 = skin(p2); planes(p2, pa, pb); float in2 = s2.x + (broad(pa, pb) * 0.3 + heads(pa, pb) * 0.34 + 0.04 - 0.5) * s2.y, h = clamp((p.y - BASE) / (TOP - BASE), 0.0, 1.0), li = clamp(0.42 - (in2 - in_) / 300.0, 0.0, 1.0); c = mix(under, lit, smoothstep(0.22, 0.95, h + 0.3 * (li - 0.5)) * (0.12 + 0.88 * li) + 0.07 * li * li); }
        }
      }
    }
    if (p.y < BASE + 60.0) {
      /* the rain: it hangs in curtains, falls behind the cloud as it comes down, and thins toward its edge */
      vec2 f = vec2(p.x + (BASE - p.y) * 0.3, p.z); float r = length(f / vec2(${SQUALL.long.toFixed(2)}, 1.0)) / uSize;
      if (r < ${f1(SQUALL.rain[1] + 250)}) {   /* past this not the thickest curtain of it falls */
        float cur = textureLod(noiseTex, f * 0.0011 + uSeed * 7.0, 0.0).g * 0.6 + textureLod(noiseTex, f * 0.0041 + vec2(uTime * 0.0006, uSeed), 0.0).r * 0.4;
        float w = smoothstep(${f1(SQUALL.rain[1] + 40)}, ${f1(SQUALL.rain[0] - 60)}, r + (cur - 0.5) * 420.0) * smoothstep(BASE + 60.0, BASE - 60.0, p.y) * (0.3 + 2.0 * smoothstep(0.38, 0.62, cur)) * 0.0052;
        if (w > 0.0) { c = (c * den + rainy * mix(0.62, 1.25, smoothstep(BASE, 0.0, p.y)) * mix(1.15, 0.8, smoothstep(0.4, 0.6, cur)) * w) / (den + w); den += w; }
      }
    }
    if (den <= 0.0) continue;
    float e = exp(-den * uK * dt); col += a * (1.0 - e) * c; a *= e;
  }
  /* the sea under it: in its shade, and beaten pale where the rain comes down */
  if (sea > 0.0 && a > 0.02) { vec2 f = (o + q * t1).xz; float r = length(f / vec2(${SQUALL.long.toFixed(2)}, 1.0)) / uSize, sh = smoothstep(R * 1.4, R * 0.6, r) * 0.78 * uK * (1.0 - 0.5 * uIn) * smoothstep(${f1(NEAR)}, 500.0, t1); col += a * sh * uCloudDark * vec3(0.05, 0.065, 0.075); a *= 1.0 - sh; }
  float al = 1.0 - a; if (al < 0.004) discard;
  /* air between: what is far off goes toward the colour of the sky's edge */
  col = mix(col, uHorizon * 0.8 * al, (1.0 - exp(-t0 / 15000.0)) * 0.8);
  float m = uMurk.w > 0.0 ? 1.0 - murkOn(dir, t0, uSunDir).a : 1.0;
  float d = t0 * dot(dir, -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2])); gl_FragDepth = clamp((vZ.y / max(d, 0.3) - vZ.x) * 0.5 + 0.5, 0.0, 1.0);
  gl_FragColor = vec4(col * m, al * m);
}`;
function drawn() {
  const q = G.sky.mat.uniforms, g = new THREE.CylinderGeometry(1, 1, 1, 24, 1); g.translate(0, 0.5, 0);
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { ...UNI, uTime: U.uTime, noiseTex: U.noiseTex, uSkyColor: U.uSkyColor, uSunColor: U.uSunColor, uMurk: U.uMurk, uMurkB: U.uMurkB, uMurkC: U.uMurkC, uFogColor: U.uFogColor, uSunDir: q.uSunDir, uHorizon: q.uHorizon, uCloudLit: q.uCloudLit, uCloudDark: q.uCloudDark } });
  const o = new THREE.Mesh(g, m); o.name = 'sea:squall'; o.frustumCulled = false; o.renderOrder = 5.5 /* after the sea, before the rain about the eye */; o.visible = false; return o;
}

/* ---------------- as it is met ---------------- */
const at = {}, CALM = [0.8, 0.6, 1];
export const Squall = {
  now: null, k: 0, rain: 0, shade: 0, put: null, base: 1, blown: false, off: false, next: 3, mesh: null,
  build(root) { root.add(this.mesh = drawn()); this.mesh.visible = true; for (const _ of G.post.warm(this.mesh, G.camera, G.scene)); this.mesh.visible = false; if (this.mesh.parent !== root) root.add(this.mesh); if (G.weather) { G.weather.over = (w) => this.over(w); G.weather.drive = (v) => this.drive(v); } },
  /* once a step, after the ship has moved and the five waters have set the waves (`Seas.update`) */
  step(dt, origin) {
    const on = !this.off && G.zone === 'sea' && !!origin && !!G.S, q = this.now = on ? squallAt(G.S.w.day || 1, G.sky.hour, at) : null; let d = 1e9;
    if (q) { const p = G.player.pos; d = offMid(q, p.x + origin[0], p.z + origin[1]); }
    /* how far in one is, by where one stands and nothing else: no clock, so it is the same at any frame rate */
    this.rain = q ? q.k * smooth(SQUALL.rain[1], SQUALL.rain[0], d) : 0; this.shade = q ? q.k * smooth(SQUALL.cloud[1], SQUALL.cloud[0], d) : 0; const k = this.k = q ? q.k * smooth(SQUALL.rain[1] + 130, SQUALL.rain[0] + 40, d) : 0;
    if (k > 0) WAVES.forEach((w, i) => { w.a *= lerp(1, SQUALL.wave[i], k); });
    this.blow(k, q); if (k > 0.02 && dt > 0) this.hear(dt, k); this.draw(q, origin);
  },
  /* the wind in it. What reaches her sails is written anew each step by whoever lies between her and it (world/seaships.js); this is laid over that, and never over itself */
  blow(k, q) {
    const s = G.sail; if (s) { if (k > 0) { if (this.put === null || s.lee !== this.put) this.base = s.lee; s.lee = this.put = this.base * (1 + SQUALL.wind * k); } else if (this.put !== null) { if (s.lee === this.put) s.lee = this.base; this.put = null; } }
    /* and what takes the cloaks. Its way stays the wind's own: her pace goes by that, and it is not to turn under a helm */
    const w = U.uWind.value; if (k > 0) { w.z = CALM[2] + 1.5 * k; this.blown = true; } else if (this.blown) { w.z = CALM[2]; this.blown = false; }
  },
  /* laid over the day's own weather, each frame, before the light of it is worked out; and how hard the rain is driven (metres a second), the way the wind blows */
  over(w) { if (!(this.shade > 0) || G.zone !== 'sea') return; w.rain = Math.max(w.rain, this.rain); w.cloud = Math.max(w.cloud, 0.6 * this.shade + 0.36 * this.rain); w.wet = Math.max(w.wet, smooth(0, 0.5, this.rain)); },
  drive(v) { const k = G.zone === 'sea' ? 7.5 * this.k * (0.85 + 0.15 * Math.sin(G.t * 0.9)) : 0; return v.set(CALM[0] * k, 0, CALM[1] * k); },
  hear(dt, k) {
    G.sound?.hold?.('glide', 0.5 * k * (0.75 + 0.25 * Math.sin(G.t * 0.9) * Math.sin(G.t * 0.37 + 1)), 0.4);
    if ((this.next -= dt) <= 0) { this.next = 2 + Math.random() * 4; const p = G.player.pos, a = Math.random() * Math.PI * 2, n = ['ship_canvas', 'ship_slap', 'timber_groan'][Math.floor(Math.random() * 3)]; G.sound?.play(n, { at: { x: p.x + Math.cos(a) * 7, y: p.y + (n === 'ship_canvas' ? 9 : 0), z: p.z + Math.sin(a) * 7 }, vol: 0.7 * k, pitch: 0.75 + Math.random() * 0.2, carry: [60, 200] }); }
  },
  draw(q, o) {
    const m = this.mesh; if (!m) return; if (!q) { m.visible = false; return; }
    const x = q.x - o[0], z = q.z - o[1], e = G.camera.position, far = Math.hypot(e.x - x, e.z - z), v = q.k * smooth(SQUALL.sees[0], SQUALL.sees[1], far); m.visible = v > 0.004; if (!m.visible) return;
    const W = SQUALL.r * q.s.size * WIDE * 1.02; m.position.set(x, -4, z); m.scale.set(W, SQUALL.top + 520, W);
    UNI.uMid.value.set(x, 0, z); UNI.uGo.value.set(Math.cos(q.s.yaw), Math.sin(q.s.yaw)); UNI.uSize.value = q.s.size; UNI.uK.value = v; UNI.uSeed.value = q.s.seed; UNI.uIn.value = this.rain; /* (fewer where the whole picture is of it, and the rain hides what that loses) */ UNI.uSteps.value = (G.quality === 0 ? 10 : G.quality === 1 ? 14 : 18) + (!G.quality ? 0 : far > 2600 ? 14 : far > 1500 ? 6 : 0);
  },
};

/* ---------------- to be seen ---------------- */
/* the first day from the second whose squall can be met by daylight on open water, two minutes before her bow comes under it; and where that has her */
function meeting() {
  for (let day = 2; day < 60; day++) for (let i = 0; i < 2; i++) {
    const s = slotOf(day, i); if (!s) continue; const hour = i ? 15.6 : 9.4, q = squallAt(day, hour); if (!q || q.k < 1) continue;
    for (const turn of [1.25, -1.25, 0.9, -0.9]) {   /* she goes across its way and a little against it, and it comes across hers */
      const a = s.yaw + Math.PI + turn, fx = Math.cos(a), fz = Math.sin(a), T = 120 / HOUR, mx = q.x + s.vx * T, mz = q.z + s.vz * T, run = 12 * 120 + SQUALL.rain[1], x = mx - fx * run, z = mz - fz * run;
      let ok = true; for (let m = -400; m < run + 900 && ok; m += 200) ok = mayBe(x + fx * m, z + fz * m) && [...Object.values(SMALL), ...SHOALS, ...Object.values(THINGS)].every((t) => t === THINGS.back || Math.hypot(t.x - x - fx * m, t.z - z - fz * m) > 1100);
      /* and not with the other storm in the picture */
      if (ok && offEdge('drum', x, z) < 11500 && (WATERS.drum.x - x) * fx + (WATERS.drum.z - z) * fz > 0) ok = false;
      if (ok) return { day, hour, x, z, yaw: Math.atan2(-fx, -fz) };
    }
  }
  return null;
}
/* (worked out as the list of jump-ins asks for it, and not as this file is read: the sea's files and the ship's wait on one another, and `START` may not be there yet) */
export const squallJumps = ({ seasoned }) => {
  const q = meeting(); if (!q) return {};   /* (never, with the sea as it is; but a link that finds no weather is no reason for a game not to start) */
  START['sea-squall'] = { zone: 'sea', x: q.x, z: q.z, yaw: q.yaw, v: 13, set: 2 }; const b = SHIP.helm[2] + 0.74, go = 13 * 1.5;
  return { 'sea-squall': { zone: 'sea', far: true, name: 'A squall at sea', hour: q.hour, at: [(b - go) * Math.sin(q.yaw), (b - go) * Math.cos(q.yaw), q.yaw], y: SHIP.quarter + 0.02,
    what: 'You are at the wheel, and a squall is crossing ahead: one dark cloud with its rain under it, two minutes off. Hold your course and you sail into it: hard wind, rain and a steep sea for about a minute, and she runs much faster. Or steer round it. It does no damage. Let go of the wheel with the use key to walk about the deck.',
    say: 'Sail into it, or round it.',
    setup() { seasoned(); S.c.swift = S.c.leap = S.c.glide = true; S.c.bonus.mp = 60; S.w.day = q.day; S.w.seed = 4188 /* so that the island which breathes lies in the same place each time, out of her way (world/seaisle.js) */; setFlag('ship', 'sea-squall'); setFlag('sea'); for (const k of ['redmouth', 'portclare', 'aurenne']) setFlag('sailed:' + k); G.Seas.build(); [G.Seas.region.origin[0], G.Seas.region.origin[1]] = [q.x, q.z]; },
    open() { Sail.sync(); Sail.take(); G.cam.yaw = G.player.yaw; G.cam.pitch = 0.08; } } };
};
