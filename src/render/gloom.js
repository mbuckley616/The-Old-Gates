/* global THREE */
// Under rock the day does not reach (Session 3443). Michael, 23 Dec 2026, of the troll's lair: "the cave should be VERY
// dark without a torch."
/* A place under the sky is lit by the sun and the sky everywhere in it, a cave's inside as its hillside: until this a
   cave was made dim by painting its rock darker, and whoever stood in it (you, a troll) was as bright as at noon.

   The dark belongs to the place. A cave gives its inside here as a few plain volumes (`gloomVolume`: a box or an
   ellipse on the plan with a top, how dark it is at its deepest, and the mouth it deepens from), and every world
   material (render/shared.js, `patch`) takes that much of the sun's and the sky's light off whatever lies inside one:
   rock, floor, a chest, a troll, you, whoever looks and from wherever. So a mouth is a black hole from outside with
   the fire's glow deep in it, the dark deepens along the passage with no step in it, and from inside the mouth is a
   bright shape of day. What a fire or a torch lights is untouched: they are the game's point lights, which under the
   sky were only lit by night; now a fire that stands in a dark place says so (`dark` on its row of the fires) and is
   lit at any hour, and a torch in the hand is lit by how dark it is where you stand (`G.gloom`; game/play.js).

   The first cut of this session put the day out for the whole frame by where the player stood: the inside was bright
   from the forecourt and the light went off as one walked in. This replaces it.

   Two volumes at a time are sent to the shaders (`MAX`); a region with more caves than that sends the nearest. A cave
   that gives no volume is what it was. Every number is a first guess */
import { G } from '../game/ctx.js';   /* and nothing else: render/shared.js imports this, and most of the world imports that */

const MAX = 2, VOLS = [], ROOF = 2.5;
const V4 = () => { const a = []; for (let i = 0; i < MAX; i++) a.push(new THREE.Vector4(0, 0, 0, 0)); return a; };
/* the shaders' side: A is the plan (middle x, z, half x, half z), B the top at the plan's edge, the shape (0 a box, 1 an
   ellipse) and how dark, C the mouth (x, z) and the distances from it over which the dark comes on, D the dome: the
   top at the middle, and how it rises to that from the edge (`dome` below). The top must lie between the cave's roof
   and the rock drawn over it, or the hillside over a cave is dark where its top dips into the volume */
/* E (Session 3488) is the top's lean: a cave whose floor climbs with its hill (the boars' hollow) has a top that climbs
   with it, so much a metre east and so much a metre south of the plan's middle; none, and the top is level as it was */
/* and a volume may be the cave's own shape (Session 3488; `gloomMap` below): its top at each place of its plan, drawn
   once into a tile of one small texture, where a box or an ellipse over a cave that bends spills onto the outside of
   the rock it lies in. For such a one B.y is 2, D is its base (the tops are kept as heights over it) and its tile */
const TILE = 64, TILES = 3 /* three a side since the ice behind the falls made the fifth (Session 3811) */, MAPD = new Float32Array(TILE * TILES * TILE * TILES);
const MAPT = new THREE.DataTexture(MAPD, TILE * TILES, TILE * TILES, THREE.RedFormat, THREE.FloatType); MAPT.magFilter = MAPT.minFilter = THREE.NearestFilter; MAPT.needsUpdate = true;
let tiles = 0;
export const GLOOM_U = { uGloomA: { value: V4() }, uGloomB: { value: V4() }, uGloomC: { value: V4() }, uGloomD: { value: V4() }, uGloomE: { value: V4() }, uGloomMap: { value: MAPT } };
export const GLOOM_HEAD = /* glsl */`
uniform vec4 uGloomA[${MAX}]; uniform vec4 uGloomB[${MAX}]; uniform vec4 uGloomC[${MAX}]; uniform vec4 uGloomD[${MAX}]; uniform vec4 uGloomE[${MAX}]; uniform sampler2D uGloomMap;
/* ny: the surface's own up (its world normal's y). A roof looks down, the hillside over it up: a face that looks down
   is in the dark to ROOF metres over the volume's top, so a lump of a cave's roof is never lit through the rock */
float gloomAt(vec3 p, float ny){
  float g = 0.0;
  for (int i = 0; i < ${MAX}; i++) {
    vec4 a = uGloomA[i], b = uGloomB[i], c = uGloomC[i], e = uGloomD[i];
    if (b.z <= 0.0) continue;
    vec2 d = abs(p.xz - a.xy) / a.zw;
    if (b.y > 1.5) {   /* the cave's own shape: its top here, read from its tile; nothing where the plan is rock */
      if (max(d.x, d.y) >= 1.0) continue;
      vec2 q = ((p.xz - a.xy) / a.zw * 0.5 + 0.5) * ${TILE.toFixed(1)}; vec2 f = clamp(q - 0.5, 0.0, ${(TILE - 1).toFixed(1)}), i0 = floor(f), w = f - i0; ivec2 o = ivec2(e.yz) + ivec2(i0), o1 = min(o + 1, ivec2(e.yz) + ${TILE - 1});
      float h00 = texelFetch(uGloomMap, o, 0).r, h10 = texelFetch(uGloomMap, ivec2(o1.x, o.y), 0).r, h01 = texelFetch(uGloomMap, ivec2(o.x, o1.y), 0).r, h11 = texelFetch(uGloomMap, o1, 0).r;
      if (min(min(h00, h10), min(h01, h11)) <= 0.0) continue;
      if (p.y > e.x + mix(mix(h00, h10, w.x), mix(h01, h11, w.x), w.y) + (ny < -0.15 ? ${ROOF.toFixed(1)} : 0.0)) continue;
      g = max(g, b.z * smoothstep(c.z, c.w, distance(p.xz, c.xy))); continue;
    }
    float r = b.y > 0.5 ? length(d) : max(d.x, d.y);
    if (r > 1.0 || p.y > dot(uGloomE[i].xy, p.xz - a.xy) + b.x + (e.x - b.x) * pow(clamp((e.y - r) / (e.y - e.z), 0.0, 1.0), e.w) + (ny < -0.15 ? ${ROOF.toFixed(1)} : 0.0)) continue;
    g = max(g, b.z * smoothstep(c.z, c.w, distance(p.xz, c.xy)));
  }
  return g;
}
`;
/* three's own light loop, with the sun's light and the sky's taken off by `gloomK_` and its other lights left alone */
export function gloomLights(chunk) {
  return 'float gloomK_ = 1.0 - gloomAt(vWPos, dot(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));\n' + chunk
    .replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= gloomK_;')
    .replace('vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );', 'vec3 irradiance = getAmbientLightIrradiance( ambientLightColor ) * gloomK_;')
    .replace('irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );', 'irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal ) * gloomK_;');
}

/* a dark volume of a zone: { zone, x, z, hx, hz, top, round, dark, mouth: [x, z], ramp: [from, to], dome: [top at the
   middle, from (0 the middle, 1 the edge), to, power], tilt: [a metre east, a metre south] }; with no `dome` its top
   is flat, with no `tilt` level. `dark` may be a number or a function read each frame (a cave darker by night) */
const darkOf = (v) => (typeof v.dark === 'function' ? v.dark() : v.dark);
const topOf = (v, r) => { const d = v.dome; return d ? v.top + (d[0] - v.top) * Math.pow(Math.min(1, Math.max(0, (d[1] - r) / (d[1] - d[2]))), d[3]) : v.top; };
export function gloomVolume(v) { VOLS.push(v); return v; }
/* a dark volume in the cave's own shape: { zone, x, z, hx, hz, dark, mouth, ramp } and `top(x, z)`, the height its dark
   reaches at a place of the plan, or null where the plan is rock. Read once, here. TILES squared of them may be made; one
   past that is a plain box with no top, and its place is not dark: raise TILES */
export function gloomMap(v, top) {
  if (tiles >= TILES * TILES) return gloomVolume(v);
  const tx = (tiles % TILES) * TILE, tz = Math.floor(tiles / TILES) * TILE, W = TILE * TILES, cell = []; tiles++;
  let base = 1e9;
  for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) { const t = top(v.x + ((i + 0.5) / TILE * 2 - 1) * v.hx, v.z + ((j + 0.5) / TILE * 2 - 1) * v.hz); cell.push(t); if (t !== null) base = Math.min(base, t); }
  base -= 8;
  for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) { const t = cell[j * TILE + i]; MAPD[(tz + j) * W + tx + i] = t === null ? 0 : t - base; }
  v.shape = 2; v.base = base; v.tile = [tx, tz]; MAPT.needsUpdate = true;
  v.topAt = (x, z) => { const i = Math.floor(((x - v.x) / v.hx * 0.5 + 0.5) * TILE), j = Math.floor(((z - v.z) / v.hz * 0.5 + 0.5) * TILE); if (i < 0 || j < 0 || i >= TILE || j >= TILE) return null; const h = MAPD[(tz + j) * W + tx + i]; return h > 0 ? base + h : null; };
  return gloomVolume(v);
}
/* how dark it is at a place (the shader's own sum, for the game's side) */
export function gloomAt(zone, x, y, z) {
  let g = 0;
  for (const v of VOLS) {
    if (v.zone !== zone) continue;
    if (v.shape === 2) { const t = v.topAt(x, z); if (t === null || y > t) continue; const k = Math.min(1, Math.max(0, (Math.hypot(x - v.mouth[0], z - v.mouth[1]) - v.ramp[0]) / (v.ramp[1] - v.ramp[0]))); g = Math.max(g, darkOf(v) * k * k * (3 - 2 * k)); continue; }
    const dx = Math.abs(x - v.x) / v.hx, dz = Math.abs(z - v.z) / v.hz, r = v.round ? Math.hypot(dx, dz) : Math.max(dx, dz);
    if (r > 1 || y > topOf(v, r) + (v.tilt ? v.tilt[0] * (x - v.x) + v.tilt[1] * (z - v.z) : 0)) continue;
    const t = Math.min(1, Math.max(0, (Math.hypot(x - v.mouth[0], z - v.mouth[1]) - v.ramp[0]) / (v.ramp[1] - v.ramp[0])));
    g = Math.max(g, darkOf(v) * t * t * (3 - 2 * t));
  }
  return g;
}

export const Gloom = {
  zone: null, near: null,
  update() {
    const p = G.player, on = G.started && !G.opening && !!p;
    /* the volumes of the zone you are in, the nearest first */
    const list = on ? VOLS.filter((v) => v.zone === G.zone).map((v) => [Math.hypot(v.x - p.pos.x, v.z - p.pos.z) - Math.max(v.hx, v.hz), v]).sort((a, b) => a[0] - b[0]) : [];
    const A = GLOOM_U.uGloomA.value, B = GLOOM_U.uGloomB.value, C = GLOOM_U.uGloomC.value, D = GLOOM_U.uGloomD.value, E = GLOOM_U.uGloomE.value;
    for (let i = 0; i < MAX; i++) { const v = list[i] && list[i][1];
      if (v) { A[i].set(v.x, v.z, v.hx, v.hz); B[i].set(v.shape === 2 ? 0 : v.top, v.shape === 2 ? 2 : v.round ? 1 : 0, darkOf(v), 0); E[i].set(v.tilt ? v.tilt[0] : 0, v.tilt ? v.tilt[1] : 0, 0, 0); C[i].set(v.mouth[0], v.mouth[1], v.ramp[0], v.ramp[1]); const d = v.shape === 2 ? [v.base, v.tile[0], v.tile[1], 0] : v.dome || [v.top, 1, 0, 1]; D[i].set(d[0], d[1], d[2], d[3]); } else B[i].set(0, 0, 0, 0); }
    G.gloom = on ? gloomAt(G.zone, p.pos.x, p.pos.y + 1, p.pos.z) : 0;   /* at the chest, not the feet */
    G.gloomNear = list.length > 0 && list[0][0] < 60;                   /* a dark place near enough for its fires to be lit */
  },
};
