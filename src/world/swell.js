/* global THREE */
// The sea's height, out on the open water (Session 3805; his note, 27 Dec 2026, of the crossing: "I'd like to add waves while you're out in the
// open water though"). One answer to how high the sea stands at a place, and everything asks it: the water as it is drawn (render/water.js) and the
// foam on it (render/wake.js) by the same sum in their shaders (`SWELL`), and a body in it, the eye over it and the ship on it by `Swell.at`.
//   It is long rollers with a shorter chop on them (`WAVES`), going the way the wind blows (the grass's: `uWind` at its rest). Each is a
// line of crests sharper than its troughs. How much there is of them is two numbers: `k`, by how far out the ship is, and nothing at all within the
// mist off a coast or in a harbour; and `blow`, the wind, by the day's weather.
//   It is asked for in the open sea alone (`SEA.swell`, world/sea.js; `waterAt`, world/land.js), a place only a link that sails has: everywhere else
// the water is as flat as it was, to the bit, and nobody asks.
//   Phases are kept in the world's numbers and handed on as they are at the middle of the loaded ones, so moving that middle moves no wave.
import { G } from '../game/ctx.js';
import { clamp, damp, lerp, smooth } from '../core/util.js';
import { GATES, HARBOURS, THINGS } from './seachart.js';

/* the wind's way, and each wave: `L` metres from crest to crest, `a` its height over the middle in a fair wind, `turn` how far off the wind's way it runs,
   `chop`: a short one, which a wind raises sooner. `PACE`: how fast they go, as a share of the true sea's. First guesses */
const WAY = Math.atan2(0.6, 0.8), PACE = 0.6;
export const WAVES = [{ L: 196, a: 1.3, turn: 0.05 }, { L: 104, a: 0.55, turn: -0.42 }, { L: 46, a: 0.27, turn: 0.4, chop: true }, { L: 21, a: 0.14, turn: -0.5, chop: true }, { L: 11, a: 0.07, turn: 0.7, chop: true }];
/* metres: outside a coast's mist, within which it dies to nothing, so that no wave is cut off by it; and from a harbour, where it begins and where it is whole: a coast's own, and
   one that stands in the sea itself. (By the harbours, for the way to Aurenne runs for two minutes 140 m outside the Coast's mist) */
export const OPEN = { mist: 190, coast: [450, 1250], port: [260, 900] };
const N = WAVES.length, TAU = Math.PI * 2;
for (const w of WAVES) { const q = TAU / w.L; w.x = Math.cos(WAY + w.turn) * q; w.z = Math.sin(WAY + w.turn) * q; w.w = Math.sqrt(9.81 * q) * PACE; w.p = 0; w.h = 0; }
/* a crest's shape: e^(sin - 1), with its middle taken off and brought to one from top to middle, near enough: 1.24 up and 0.76 down */
const MID = 0.46576, UP = 1 / 0.432;

/* in the lee of the lighthouse's rock it is calmer, so that one can land (Session 3814): metres from its middle where that is whole and where it ends, and how much of the swell is taken off to windward and in the lee */
export const LEE = { from: 40, to: 130, wind: 0.2, lee: 0.8 };
/* and over the drowned town none at all (Session 3818; world/seatown.js): flat calm to the first, the whole swell again past the second, metres from the town's middle (`x`, `z` from its tower).
   To `clear` one sees down through it, to `deep` less and less (render/water.js) */
export const STILL = { x: 16.8, z: 22.4, from: 118, to: 290, clear: 78, deep: 112 };
/* the light it carries: where the lamp is and the way its beam lies; and how strong, 0 when it is dark or day (fx/beacon.js; drawn on the water by render/water.js) */
export const LAMP_U = { uLamp: { value: new THREE.Vector4(0, 0, 1, 0) }, uLampK: { value: 0 } };
/* A maw (Session 4014; world/mark-shore-whirl.js): one round place where the sea's own surface goes down, steeper toward its throat. The third sum that is said twice, here and in the
   shader; none anywhere (`deep` 0) until the place that has one lays it, and then in that region's water alone. `r`: its rim, level with the sea; `bed`: how far out it stops falling; `deep`: how far down that is */
export const MAW = { x: 0, z: 0, r: 0, bed: 0, deep: 0 };
export const MAW_U = { uMaw: { value: new THREE.Vector4(0, 0, 1, 0) }, uMawD: { value: 0 } };
export const layMaw = (o) => { Object.assign(MAW, o || { deep: 0 }); MAW_U.uMaw.value.set(MAW.x, MAW.z, MAW.r || 1, MAW.bed); MAW_U.uMawD.value = MAW.deep; };
/* how far down it is at a place: 0 at the rim and past it, 1 at the throat; and the sea's height there */
export const mawIn = (x, z) => (MAW.deep ? clamp((MAW.r - Math.hypot(x - MAW.x, z - MAW.z)) / (MAW.r - MAW.bed), 0, 1) : 0);
export const mawAt = (x, z) => { const t = mawIn(x, z); return t ? -MAW.deep * t * t : 0; };
export const MAW_GL = /* glsl */`uniform vec4 uMaw; uniform float uMawD;
float mawIn(vec2 p){ return uMawD <= 0.0 ? 0.0 : clamp((uMaw.z - distance(p, uMaw.xy)) / (uMaw.z - uMaw.w), 0.0, 1.0); }
float mawAt(vec2 p){ float t = mawIn(p); return -uMawD * t * t; }
`;
export const SWELL_U = { ...MAW_U, uLee: { value: new THREE.Vector4(1e6, 1e6, LEE.from, LEE.to) }, uStill: { value: new THREE.Vector2(1e6, 1e6) }, uLeeK: { value: new THREE.Vector2(LEE.wind, LEE.lee) }, uWave: { value: WAVES.map((w) => new THREE.Vector4(w.x, w.z, 0, 0)) }, uSwell: { value: new THREE.Vector2(0, 0) } };   /* a wave: its way, its phase at the middle, its height; and `k` with the wind */
export const SWELL = MAW_GL + /* glsl */`uniform vec4 uWave[${N}]; uniform vec2 uSwell; uniform vec4 uLee; uniform vec2 uLeeK; uniform vec2 uStill;
float leeAt(vec2 p){ float s = smoothstep(${STILL.from.toFixed(1)}, ${STILL.to.toFixed(1)}, distance(p, uStill)); if (s < 1.0) return s; vec2 d = p - uLee.xy; float l = length(d); if (l > uLee.w) return 1.0; return 1.0 - (1.0 - smoothstep(uLee.z, uLee.w, l)) * mix(uLeeK.x, uLeeK.y, smoothstep(-0.2, 0.6, dot(d, vec2(0.8, 0.6)) / max(l, 0.01))); }
float swellAt(vec2 p){ if (uSwell.x <= 0.0) return mawAt(p); float h = 0.0; for (int i = 0; i < ${N}; i++) { vec4 w = uWave[i]; h += w.w * (exp(sin(dot(w.xy, p) - w.z) - 1.0) - ${MID}) * ${UP.toFixed(5)}; } return mawAt(p) + h * leeAt(p); }`;

const hash = (n) => { const s = Math.sin(n * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s); };
/* the wind at sea, 0 (a fair one) to 1 (stiff): it turns over some hours, and rain and cloud bring more of it */
export function blowAt(day, hour, w) { const t = (day * 24 + hour) / 7, i = Math.floor(t), n = lerp(hash(i), hash(i + 1), smooth(0, 1, t - i)); return clamp(0.12 + 0.42 * n + 0.4 * (w ? w.rain : 0) + 0.16 * (w ? w.cloud : 0), 0, 1); }
/* how much of the sea's swell there is at a place in the world. `coasts`: the middle of each country, by its name */
const HOME = { deepwood: 1250, ironhaven: 1250 };
export function openAt(x, z, regions) {
  let k = 1; for (const id in regions) { const L = GATES[id] || HOME[id]; if (!L) continue; const o = regions[id].origin, d = Math.max(Math.abs(x - o[0]), Math.abs(z - o[1])) - L; k = Math.min(k, smooth(0, OPEN.mist, d)); if (!k) return 0; }
  for (const id in HARBOURS) { const q = HARBOURS[id], [a, b] = q.region ? OPEN.coast : OPEN.port; k = Math.min(k, smooth(a, b, Math.hypot(x - q.x, z - q.z))); }
  return k;
}

const lee = { x: 1e6, z: 1e6, ...LEE, sx: 1e6, sz: 1e6 };
const leeAt = (x, z) => { const s = smooth(STILL.from, STILL.to, Math.hypot(x - lee.sx, z - lee.sz)); if (s < 1) return s; const dx = x - lee.x, dz = z - lee.z, l = Math.hypot(dx, dz); return l > lee.to ? 1 : 1 - (1 - smooth(lee.from, lee.to, l)) * lerp(lee.wind, lee.lee, smooth(-0.2, 0.6, (dx * 0.8 + dz * 0.6) / Math.max(l, 0.01))); };

export const Swell = {
  lees: [{ at: THINGS.light, from: LEE.from, to: LEE.to }, { at: THINGS.ice, from: 95, to: 210 },
    { at: THINGS.back, from: 215, to: 430, wind: 0.8, lee: 0.93 } /* the low island (Session 3854), which lets go of it as it dives */,
    { at: THINGS.fog, from: 110, to: 330, wind: 0.7, lee: 0.7 }   /* in the fog that stays it is calm all round (Session 3817) */
  ],   /* what is great enough to lie behind, one to a line: the nearest is the one that counts (Session 3819) */
  stills: [{ x: THINGS.town.x + STILL.x, z: THINGS.town.z + STILL.z }],   /* where it lies flat and clear, the nearest at a time: over the drowned town; and over the shallows (world/shoals.js; Session 3973) */
  k: 0, blow: 0.3, force: null /* a wind of a link's own */, fresh: true,
  /* once a step, before the ship: where she is in the world, and where the loaded numbers begin */
  update(dt, x, z, o, regions) {
    const b = this.force !== null ? this.force : blowAt(G.S.w.day || 1, G.sky.hour, G.weather && G.weather.now); this.blow = this.fresh ? b : damp(this.blow, b, 0.08, dt); this.fresh = false;
    this.k = openAt(x, z, regions); this.seat(o);
  },
  /* flat again: she is in a country's own water, or gone */
  still() { this.k = 0; SWELL_U.uSwell.value.set(0, 0); for (const w of WAVES) w.h = 0; this.fresh = true; },
  /* where the loaded numbers begin: what is kept by its place on the water asks it, for that is moved (game/crossing.js; Session 3825) */
  ox: 0, oz: 0,
  seat(o) {
    this.ox = o[0]; this.oz = o[1];
    const b = this.blow, long = this.k * (0.55 + 0.55 * b), chop = this.k * (0.4 + 1.1 * b); SWELL_U.uSwell.value.set(this.k, b); { const [sx, sz] = G.crossing && G.crossing.on ? G.crossing.at() : o; let b = null, m = 1e9; for (const q of this.lees) { const d = Math.hypot(q.at.x - sx, q.at.z - sz); if (d < m) { m = d; b = q; } } lee.x = b.at.x - o[0]; lee.z = b.at.z - o[1]; lee.from = b.from; lee.to = b.to; lee.wind = b.wind ?? LEE.wind; lee.lee = b.lee ?? LEE.lee; SWELL_U.uLeeK.value.set(lee.wind, lee.lee); SWELL_U.uLee.value.set(lee.x, lee.z, b.from, b.to); } { const c = G.crossing && G.crossing.on ? G.crossing.at() : o, q = G.S.w.flags && G.S.w.flags.banks ? this.stills.reduce((a, b) => (Math.hypot(b.x - c[0], b.z - c[1]) < Math.hypot(a.x - c[0], a.z - c[1]) ? b : a)) : this.stills[0]; lee.sx = q.x - o[0]; lee.sz = q.z - o[1]; } SWELL_U.uStill.value.set(lee.sx, lee.sz);
    WAVES.forEach((w, i) => { w.h = w.a * (w.chop ? chop : long); let p = (w.w * G.t - w.x * o[0] - w.z * o[1]) % TAU; if (p < 0) p += TAU; w.p = p; SWELL_U.uWave.value[i].set(w.x, w.z, p, w.h); });
  },
  /* the sea's height at a place in the loaded numbers */
  at(x, z) { const m = mawAt(x, z); if (Swell.k <= 0) return m; let h = 0; for (let i = 0; i < N; i++) { const w = WAVES[i]; h += w.h * (Math.exp(Math.sin(w.x * x + w.z * z - w.p) - 1) - MID) * UP; } return m + h * leeAt(x, z); },
  /* whether the sea has any height of its own about a place, that a ship should ride it */
  stirs(x, z, wide = 0) { return Swell.k > 0 || (MAW.deep > 0 && Math.hypot(x - MAW.x, z - MAW.z) < MAW.r + wide); },
};
