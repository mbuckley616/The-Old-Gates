/* global THREE */
// Shelter (Session 3519): under a roof it does not rain. The weather (render/weather.js) fell everywhere under the sky,
// and the game has since grown rooms one walks into with no fade: Edna's cottage, the forge, two inns, a mill, porches,
// awnings, a gatehouse's passage, a bridge's arches. Rain through a roof breaks the spell of a place.
/* A roofed place is a volume: a box on the plan, turned as its building is, and everything under its roof. The roof is
   level (`top`) or pitched (`rise` more at its ridge, which runs along the box's own x, or its z with `ridge: 'z'`).

     shelter({ id, zone, kind, x, z, yaw, hx, hz, top, rise, ridge, open, floor })

   `zone` is the region's outdoors it stands in. `kind` is what the roof is made of, which is what the rain sounds like
   on it: 'thatch', 'slate', 'canvas', 'wood' or 'stone' (core/roofrain.js). `top` is the height of the roof's underside
   at its eaves, in the world. `open` marks a roof with no walls under it (a porch, an awning, an arch): the open air's
   rain stays nearly as loud there. `floor` is the lowest height at which one is under this roof for the ear (a hide in
   a tree is not heard from the ground below it); for the eye, everything under a roof is dry, to the ground.

   What follows from a volume:
     the eye   no streak of rain is drawn at a place under a roof (the rain's own shader asks `roofOver` for where each
               drop is, never where the camera is: from inside, the rain still falls beyond the door), and the ground
               there neither darkens nor stands in puddles that the rain rings (render/terrain.js asks the same);
     the ear   under a roof the rain is heard on the roof, in the roof's own voice, and the open air's rain falls away,
               by how far in you stand over STEP metres: never a switch (`Shelter.heard`, asked by the mix in play.js).
   A cave needs nothing here: it gives its volume to the dark (render/gloom.js), and the rain's shader reads those same
   volumes (`CAVE_HEAD`); what is heard in one is world/under.js's.

   The nearest MAX roofs to the eye are sent to the shaders, chosen a few times a second: a frame costs a handful of
   compares, and a dropped frame changes nothing (nothing here is stepped). Nothing is saved, no rule of play reads it.

   The places themselves are registered from world/shelter-places.js, which reads each place's own exported numbers
   the first time its region is the one loaded and built: a roof's height wants its land. (They are not here because
   the ground's shader reads this file, and this file must then read nothing of the world.) A place built after this
   registers itself with one call of `shelter` as it is built. */
import { G } from '../game/ctx.js';
import { tuneRoof } from '../core/roofrain.js';

export const MAX = 8, STEP = 1.8, SOFT = 0.35;
export const ROOFS = [];
const V4 = () => { const a = []; for (let i = 0; i < MAX; i++) a.push(new THREE.Vector4(0, 0, 0, 0)); return a; };
/* the shaders' side: A is the plan (middle x, z, half x, half z; half x of 0 is no roof), B its turn (cos, sin), the
   eaves' height and the rise to the ridge (negative: the ridge runs along the box's z) */
export const SHELTER_U = { uShelA: { value: V4() }, uShelB: { value: V4() } };
export const SHELTER_HEAD = /* glsl */`
uniform vec4 uShelA[${MAX}]; uniform vec4 uShelB[${MAX}];
/* how far under a roof a place is: 0 in the open, 1 a hand's width inside a roof's edge */
float roofOver(vec3 p){
  float s = 0.0;
  for (int i = 0; i < ${MAX}; i++) {
    vec4 a = uShelA[i], b = uShelB[i];
    if (a.z <= 0.0) continue;
    vec2 d = p.xz - a.xy, e = a.zw - abs(vec2(d.x * b.x - d.y * b.y, d.x * b.y + d.y * b.x));
    float m = min(e.x, e.y);
    if (m <= 0.0 || p.y > b.z + abs(b.w) * clamp(b.w > 0.0 ? e.y / a.w : e.x / a.z, 0.0, 1.0)) continue;
    s = max(s, smoothstep(0.0, ${SOFT.toFixed(2)}, m));
  }
  return s;
}
`;
/* and a cave's inside, from the volumes it gave the dark (render/gloom.js: GLOOM_HEAD must come before this). The dark
   deepens from the mouth; the rain stops at the rock, so this is the volume alone */
export const CAVE_HEAD = /* glsl */`
float caveOver(vec3 p){
  if (shipGloom(p) > 0.0) return 1.0;   /* and none below in a ship (Session 3861) */
  for (int i = 0; i < 2; i++) {
    vec4 a = uGloomA[i], b = uGloomB[i], e = uGloomD[i];
    if (b.z <= 0.0) continue;
    vec2 d = abs(p.xz - a.xy) / a.zw;
    if (b.y > 1.5) {
      if (max(d.x, d.y) >= 1.0) continue;
      vec2 q = ((p.xz - a.xy) / a.zw * 0.5 + 0.5) * 64.0; float h = texelFetch(uGloomMap, ivec2(e.yz) + ivec2(clamp(q, 0.0, 63.0)), 0).r;
      if (h > 0.0 && p.y < e.x + h) return 1.0;
      continue;
    }
    float r = b.y > 0.5 ? length(d) : max(d.x, d.y);
    if (r <= 1.0 && p.y < dot(uGloomE[i].xy, p.xz - a.xy) + b.x + (e.x - b.x) * pow(clamp((e.y - r) / (e.y - e.z), 0.0, 1.0), e.w)) return 1.0;
  }
  return 0.0;
}
`;

export function shelter(def) {
  const d = { yaw: 0, rise: 0, ridge: 'x', open: false, floor: -1e9, kind: 'thatch', ...def };
  d.c = Math.cos(d.yaw); d.s = Math.sin(d.yaw);
  const i = ROOFS.findIndex((r) => r.id === d.id);
  if (i >= 0) ROOFS[i] = d; else ROOFS.push(d);
  sentAt = null;
  return d;
}
/* how far inside a roof's plan a place is, in metres (0 or less: outside it), and whether it is under the roof there */
function inside(r, x, y, z) {
  const dx = x - r.x, dz = z - r.z, ex = r.hx - Math.abs(dx * r.c - dz * r.s), ez = r.hz - Math.abs(dx * r.s + dz * r.c), m = Math.min(ex, ez);
  if (m <= 0) return 0;
  const k = r.ridge === 'z' ? ex / r.hx : ez / r.hz;
  return y > r.top + r.rise * Math.min(1, Math.max(0, k)) ? 0 : m;
}
/* the shader's own answer, for the game's side and for a check: 0 in the open to 1 under a roof */
export function roofOver(zone, x, y, z) {
  let s = 0;
  for (const r of ROOFS) { if (r.zone !== zone) continue; const m = inside(r, x, y, z); if (m > 0) { const t = Math.min(1, m / SOFT); s = Math.max(s, t * t * (3 - 2 * t)); } }
  return s;
}
/* the roof one stands under, for the ear: { id, kind, open, k }, k from 0 at its edge to 1 a step or two inside */
export function shelterAt(zone, x, y, z) {
  let best = null, bm = 0;
  for (const r of ROOFS) { if (r.zone !== zone || y < r.floor) continue; const m = inside(r, x, y, z); if (m > bm) { bm = m; best = r; } }
  if (!best) return null;
  const t = Math.min(1, bm / STEP);
  return { id: best.id, kind: best.kind, open: best.open, k: t * t * (3 - 2 * t) };
}

/* how much of the open air's rain is left under a roof with walls, and under one without. First guesses */
export const HEARD = { walled: 0.3, open: 0.8, porch: 0.6 };
let sentAt = null, made = {};
const PLACES = {};
export const Shelter = {
  /* a region's roofs, made the first time it is the one loaded and built */
  places(id, fn) { PLACES[id] = fn; },
  update(camera) {
    const id = G.region;
    if (id && !made[id] && G.builtOf && G.builtOf[id]) { made[id] = true; if (PLACES[id]) { try { PLACES[id](id); } catch (e) { console.warn('[shelter]', e); } } }
    const c = camera.position, zone = G.zone;
    if (sentAt && sentAt.zone === zone && Math.abs(c.x - sentAt.x) + Math.abs(c.z - sentAt.z) < 2) return;
    sentAt = { zone, x: c.x, z: c.z };
    const near = [];
    for (const r of ROOFS) if (r.zone === zone) { const d = Math.hypot(r.x - c.x, r.z - c.z) - Math.hypot(r.hx, r.hz); if (d < 70) near.push([d, r]); }
    near.sort((a, b) => a[0] - b[0]);
    const A = SHELTER_U.uShelA.value, B = SHELTER_U.uShelB.value;
    for (let i = 0; i < MAX; i++) { const r = near[i] && near[i][1]; if (r) { A[i].set(r.x, r.z, r.hx, r.hz); B[i].set(r.c, r.s, r.top, r.ridge === 'z' ? -r.rise : r.rise); } else A[i].set(0, 0, 0, 0); }
  },
  /* for the mix (game/play.js): of rain falling this hard, how much is heard as the open air's and how much on the
     roof one stands under; and the roof's voice is told what it is made of */
  heard(zone, p, rain) {
    const r = rain > 0 ? shelterAt(zone, p.x, p.y + 1.5, p.z) : null;
    G.roof = r ? r.id : null;
    if (!r) return { rain, roof: 0 };
    tuneRoof(r.kind);
    return { rain: rain * (1 - r.k * (1 - (r.open ? HEARD.open : G.here ? 1 : HEARD.walled))), roof: rain * r.k * (r.open ? HEARD.porch : 1) };
  },
  /* for a check, and for the console: the rain's drops as the shader places them now (render/weather.js hands over
     its seeds and its uniforms), counted where `where(x, y, z)` says, and of those the ones still drawn */
  count(where) {
    const w = G.weather, u = w.mat.uniforms, seed = w.rain.geometry.attributes.aSeed.array, box = w.box, eye = u.uEye.value, fall = u.uFall.value, t = u.uT.value;
    const mod = (a, n) => a - n * Math.floor(a / n), o = { in: 0, drawn: 0 };
    for (let i = 0; i < seed.length; i += 4) {
      if (seed[i + 3] >= u.uRainAmt.value) continue;
      const sp = 0.85 + 0.3 * ((seed[i + 3] * 7.31) % 1);
      const x = mod(seed[i] * box[0] + fall.x * sp * t - (eye.x - box[0] / 2), box[0]) + eye.x - box[0] / 2;
      const y = mod(seed[i + 1] * box[1] + fall.y * sp * t - (eye.y - box[1] / 2), box[1]) + eye.y - box[1] / 2;
      const z = mod(seed[i + 2] * box[2] + fall.z * sp * t - (eye.z - box[2] / 2), box[2]) + eye.z - box[2] / 2;
      if (!where(x, y, z)) continue;
      o.in++; if (roofOver(G.zone, x, y, z) < 0.5) o.drawn++;
    }
    return o;
  },
};
