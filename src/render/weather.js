/* global THREE */
// The vale's weather (backlog 3.10; Session 3311): cloud, rain and mist, and the ground wet after it. The weather is the
// world's day and hour and nothing else: each day's is rolled from the day's number (`weatherAt`), so nothing is saved, a
// reload sees the same sky, and a friend in the same world would see it too. The first day is always clear: a new game
// wakes to the vale of the art (P10b), and so does every jump that does not ask for a day of its own.
// It is laid over the sky's light each frame (`Weather.update` after `Sky.update`): the clouds close, the sun dims, the
// colour goes out of the frame, the haze thickens and, in mist, lies low in the vale; rain falls round the eye, rings the
// water, and wets the ground, which stays dark for a while after.
import { U } from './shared.js';
import { hash2, lerp, smooth } from '../core/util.js';
import { GLOOM_U, GLOOM_HEAD } from './gloom.js';
import { SHELTER_U, SHELTER_HEAD, CAVE_HEAD } from '../world/shelter.js';   /* under a roof it does not rain (Session 3519) */

/* how often and how much: each a first guess. A day is rainy at `rain` (a spell of `len` hours from a start hour in
   `start`), overcast and dry at `dull`; a morning misty at `mist`, and more often after a wet day (`mistAfter`), from
   `mistAt[0]` to `mistAt[1]`. `wetFor` is how many hours the ground takes to dry. */
export const WEATHER = { rain: 0.28, dull: 0.16, len: [2, 7], start: [3, 20], mist: 0.35, mistAfter: 0.75, mistAt: [2.5, 10.5], wetFor: 3.5 };
const ramp = (t, a, b, inn, out) => smooth(a - inn, a, t) * smooth(b + out, b, t);
// the spells of one day, kept: the same day is asked for every frame
const spells = new Map();
function spellOf(d) {
  if (spells.has(d)) return spells.get(d);
  const r = (k) => hash2(d, k, 3311), W = WEATHER, h0 = r(0);
  const s = { rain: 0, cloud: 0, mist: 0 };
  if (d > 1) {
    if (h0 < W.rain) {
      const a = d * 24 + lerp(W.start[0], W.start[1], r(1));
      Object.assign(s, { rain: 0.45 + 0.55 * r(3), a, b: a + lerp(W.len[0], W.len[1], r(2)), cloud: 1 });
    } else if (h0 < W.rain + W.dull) {
      const a = d * 24 + lerp(5, 9, r(1));
      Object.assign(s, { a, b: a + lerp(6, 12, r(2)), cloud: 0.55 + 0.25 * r(3) });
    }
    const wetBefore = spellOf0(d - 1);
    if (r(4) < (wetBefore ? W.mistAfter : W.mist)) s.mist = 0.55 + 0.45 * r(5);
  }
  if (spells.size > 64) spells.clear();
  spells.set(d, s);
  return s;
}
// whether a day rained, without asking after the day before it in turn
const spellOf0 = (d) => d > 1 && hash2(d, 0, 3311) < WEATHER.rain;

// the rain alone at an hour counted from the first day (T = day * 24 + hour)
function rainAt(T) {
  let v = 0;
  for (let d = Math.floor(T / 24) - 1; d <= Math.floor(T / 24); d++) {
    const s = spellOf(d); if (s.rain) v = Math.max(v, s.rain * ramp(T, s.a, s.b, 0.6, 0.8));
  }
  return v;
}
// The weather at a day and an hour: rain, cloud and mist, each 0 to 1, and how wet the ground is.
export function weatherAt(day, hour) {
  const T = day * 24 + hour, o = { rain: 0, cloud: 0, mist: 0, wet: 0 };
  for (let d = Math.floor(T / 24) - 1; d <= Math.floor(T / 24); d++) {
    const s = spellOf(d);
    if (s.cloud) o.cloud = Math.max(o.cloud, s.cloud * ramp(T, s.a, s.b, 2, 1.5));
    if (s.mist) { const m = WEATHER.mistAt; o.mist = Math.max(o.mist, s.mist * ramp(T, d * 24 + m[0] + 1.5, d * 24 + m[1] - 2.5, 1.5, 2.5)); }
  }
  o.rain = rainAt(T);
  // the ground darkens as the rain comes and dries over some hours after it
  const n = 16, step = WEATHER.wetFor / n;
  for (let k = 0; k <= n; k++) o.wet = Math.max(o.wet, Math.min(1, rainAt(T - k * step) * 1.6) * (1 - k / n));
  o.mist = Math.max(o.mist, o.rain * 0.35);
  return o;
}
// The first day from `from` whose weather at `hour` is what `want` asks ('rain', 'mist', 'dull' or 'clear'), for a jump.
export function findDay(want, hour, from = 2) {
  for (let d = from; d < from + 400; d++) {
    const w = weatherAt(d, hour);
    if (want === 'rain' ? w.rain > 0.8 && weatherAt(d, hour + 1.5).rain > 0.8 : want === 'mist' ? w.mist > 0.7 && w.rain === 0 && w.cloud < 0.1 : want === 'dull' ? w.cloud > 0.6 && w.rain === 0 && w.mist < 0.1 : w.cloud + w.mist + w.wet === 0) return d;
  }
  return from;
}

// ---- the rain: streaks in a box round the eye, one draw. Each drop is a seed in the box; the shader moves it down and
// wraps it round the eye, so nothing is stepped on the CPU. How many fall is a share of them (aSeed.w under the rain).
const RAIN_N = 7000, BOX = [44, 26, 44];
const VERT = /* glsl */`
uniform vec3 uEye; uniform vec3 uFall, uDrive, uDriven; uniform float uT; uniform float uRainAmt;
attribute vec4 aSeed;
varying float vA;
${GLOOM_HEAD}${SHELTER_HEAD}${CAVE_HEAD}
void main(){
  vec3 box = vec3(${BOX.map((v) => v.toFixed(1)).join(', ')});
  float sp = 0.85 + 0.3 * fract(aSeed.w * 7.31);
  vec3 vel = uFall * sp;
  vec3 o = uEye - box * 0.5;
  vec3 p = mod(aSeed.xyz * box + vel * uT + uDriven - o, box) + o;   /* (and as far as a harder wind has driven it: world/seasquall.js; Session 4188) */
  vec3 v = normalize(vel + uDrive), toEye = normalize(uEye - p), side = normalize(cross(v, toEye));
  float d = length(uEye - p);
  // a streak is the way a drop moved in a sixtieth of a second and a little more, wider far off so it does not vanish
  vec3 w = p + side * position.x * (0.004 + d * 0.0006) - v * position.y * 0.62;
  vA = (aSeed.w < uRainAmt ? 1.0 : 0.0) * smoothstep(1.5, 5.0, d) * smoothstep(22.0, 9.0, d);
  /* no drop under a roof or in a cave, by where the drop is: seen from inside, it still rains beyond the door (world/shelter.js) */
  if (vA > 0.0) vA *= (1.0 - roofOver(p)) * (1.0 - caveOver(p));
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  if (vA <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const FRAG = /* glsl */`
uniform vec3 uLit; varying float vA;
void main(){ gl_FragColor = vec4(uLit, vA * 0.16); }`;

export class Weather {
  constructor(scene) {
    const q = new THREE.InstancedBufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3));
    q.setIndex([0, 2, 1, 1, 2, 3]);
    const seed = new Float32Array(RAIN_N * 4); let a = 0x9e3779b9;
    const rnd = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (let i = 0; i < seed.length; i++) seed[i] = rnd();
    q.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
    q.instanceCount = RAIN_N;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
      uniforms: { ...GLOOM_U, ...SHELTER_U, uEye: { value: new THREE.Vector3() }, uFall: { value: new THREE.Vector3(0, -9, 0) }, uDrive: { value: new THREE.Vector3() }, uDriven: { value: new THREE.Vector3() }, uT: { value: 0 }, uRainAmt: { value: 0 }, uLit: { value: new THREE.Color() } },
    });
    this.rain = new THREE.Mesh(q, this.mat);
    this.rain.frustumCulled = false; this.rain.renderOrder = 6; this.rain.visible = false; this.rain.name = 'rain';
    scene.add(this.rain);
    this.box = BOX;   /* for world/shelter.js, which counts the drops for a check */
    this.now = { rain: 0, cloud: 0, mist: 0, wet: 0 };
    this.force = null;           // { rain, cloud, mist, wet } from the console, to judge a look without finding its day
    this._c = new THREE.Color();
  }
  /* day and hour: the world's; outdoors: false in the gate, the crypt, the glass and a room, where the weather is not
     seen (the ground stays wet under it). Call after the sky has set the frame's light. */
  update(dt, camera, sky, day, hour, outdoors, roofed) {
    const w = this.now = this.force ? { rain: 0, cloud: 0, mist: 0, wet: 0, ...this.force } : weatherAt(day, hour);
    if (this.over) this.over(w);   /* what is not the day's but a place's: a squall at sea, while one is under it (world/seasquall.js; Session 4188) */
    U.uWet.value = w.wet; U.uRain.value = outdoors ? w.rain : 0; U.uCloud.value = outdoors ? w.cloud : 0; U.uFogFlat.value = 0.22;
    // the colour goes out of a grey day (the grade's saturation is the weather's alone)
    if (this.post) this.post.final.uniforms.uSat.value = 1.12 + (outdoors && sky.fair ? sky.fair.sat : 0) - (outdoors ? w.cloud * 0.24 + w.mist * 0.1 : 0);
    this.rain.visible = outdoors && !roofed && w.rain > 0.01;
    if (!outdoors) return;
    const cl = w.cloud, mi = w.mist, m = sky.mat.uniforms, c = this._c;
    const grey = (col, k, dim) => { const l = col.r * 0.3 + col.g * 0.55 + col.b * 0.15; col.lerp(c.setRGB(l * 0.95, l * 0.98, l * 1.04), k).multiplyScalar(dim); };
    // the clouds close over, low and grey; the sun goes behind them and the light comes from all the sky
    m.uCover.value = lerp(sky.cover, -0.12, cl); m.uBank.value *= 1 - Math.max(cl, mi);
    grey(m.uCloudLit.value, cl * 0.75, 1 - cl * 0.45); grey(m.uCloudDark.value, cl * 0.5, 1 - cl * 0.2);
    grey(m.uZenith.value, cl * 0.8, 1 - cl * 0.35); grey(m.uHorizon.value, cl * 0.7 + mi * 0.3, 1 - cl * 0.25);
    m.uGlow.value.multiplyScalar(1 - cl * 0.85); m.uSunDisc.value *= 1 - cl;
    sky.sun.intensity *= 1 - cl * 0.82;
    grey(sky.hemi.color, cl * 0.5, 1); sky.hemi.intensity *= 1 - cl * 0.12 + mi * 0.08;
    U.uSunColor.value.copy(sky.sun.color).multiplyScalar(sky.sun.intensity);
    grey(U.uSkyColor.value, cl * 0.5, 1);
    // the haze: thicker under cloud and in rain, and in mist a white bank lying low in the vale that the hills stand out of
    grey(U.uFogColor.value, cl * 0.55 + mi * 0.5, 1 + mi * 0.25 - w.rain * 0.12);
    U.uFogSun.value.lerp(U.uFogColor.value, Math.max(cl, mi * 0.6));
    U.uFogDensity.value *= 1 + cl * 0.8 + w.rain * 2.6 + mi * 14;
    U.uFogHeight.value.set(lerp(0, 12, mi), lerp(0.011, 0.06, mi)); U.uFogFlat.value = 0.22 * (1 + w.rain * 0.8) / (1 + mi * 14);
    // the rain's streaks take the sky's light
    const u = this.mat.uniforms;
    u.uEye.value.copy(camera.position); u.uT.value = U.uTime.value; u.uRainAmt.value = w.rain;
    u.uFall.value.set(U.uWind.value.x * 1.6, -8.6, U.uWind.value.y * 1.6);
    if (this.drive) u.uDriven.value.addScaledVector(this.drive(u.uDrive.value), dt);
    u.uLit.value.copy(U.uSkyColor.value).multiplyScalar(0.9).add(c.copy(U.uFogColor.value).multiplyScalar(0.25));
  }
}
