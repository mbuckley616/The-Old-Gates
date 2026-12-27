/* The Gilded Coast, piece 26: the city by night (Session 3735). It alone may touch render/lamplight.js, which says how a
   town's lamps are one table that every material reads by place, and what that costs.
   Nothing is listed here by hand. The lamps are what each piece hands over as `lit` (coast-parts.js), and the windows are the
   kit's own: every quarter in the region is asked for its houses (`coast:kit:watch`), so a street built later is lit with no
   word to this file. What a lamp is given (how far, how strong, how yellow, whether it burns till morning) goes by where it hangs
   (`KIND`), never by its row.
   The city goes to bed. `share` is how many of its lit windows are lit still, by the hour; which ones is a number each window
   carries (`sleeps`, coast-kit-mat.js) or a room of the palace does (`pane`, coast-palace-draw.js), so near and far agree and it is
   the same every night. How much of a quarter is ever lit is `awake`'s, in the table's shader.
   Three things are drawn: the table's light on whatever stands in it; a small light at each lamp that is never less than a pixel
   or two, or a lamp a kilometre off would be nothing (`sparks`); and each lamp near water, seen in it (`lake`) */
/* global THREE */
import { G } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { LAMP_U, burn, lampLay, lampSteps } from '../render/lamplight.js';
import { CELL } from './collide.js';
import { lake } from './ironhaven-lamps-lake.js';
import * as P from './coast-plan.js';
import { hash2, clamp, smooth } from '../core/util.js';
import { sleeps } from './coast-kit-mat.js';

/* the squares it covers: the capital on both banks and Portclare, 4 m each */
const BOX = { x0: 96, x1: 716, z0: -696, z1: 856 }, LAY = lampLay(512, 400, BOX.x0, BOX.z0, (BOX.x1 - BOX.x0) / 4, (BOX.z1 - BOX.z0) / 4, 2400);
const inBox = (x, z) => x > BOX.x0 && x < BOX.x1 && z > BOX.z0 && z < BOX.z1;
const quarter = (x, z) => (z > 560 ? 'port' : z > -30 ? (x < 480 ? 'old' : 'basins') : z > -262 && z < -30 ? (x > 380 ? 'palace' : 'river') : z > -320 && x < 480 ? 'river' : z < -474 ? 'hill' : x > 480 ? 'gardens' : 'avenue');
/* reach (metres), power, warmth (4 a lamp's amber, over it yellower), and of how many one is put out when it is late. Set by eye */
const KIND = {
  avenue: { reach: 18, power: 7.6, warm: 4, out: 0 }, palace: { reach: 16, power: 7, warm: 4, out: 0.2 }, river: { reach: 15, power: 6.8, warm: 3.8, out: 0.35 },
  gardens: { reach: 13, power: 5.5, warm: 4, out: 0.75 }, hill: { reach: 14, power: 6, warm: 4.2, out: 0.85 }, old: { reach: 12, power: 5.5, warm: 5.6, out: 0.8 },
  basins: { reach: 14, power: 6, warm: 4.6, out: 0.55 }, port: { reach: 13, power: 5, warm: 5.2, out: 0 },
  market: { reach: 16, power: 11, warm: 3.4, out: 0.5 },   /* the warmest place in the city */
};
/* light on the palace's two fronts over the river, as if from the water: rows with no lamp to them */
const WASH = { reach: 30, power: 4.2, warm: 3, xs: [396, 464], zs: [-287, -265, -243, -221, -199, -177, -153, -131, -109, -87, -65, -43], y: 54 };
const WINDOW = { reach: 8.5, power: 2 };
/* the lamplighters: down the Avenue from the arch, and outward from the court everywhere else */
const when = (x, z) => 0.1 + 0.74 * clamp(quarter(x, z) === 'avenue' ? (x - 100) / 380 : Math.hypot(x - P.COURT.x, z - P.COURT.z) / 620, 0, 1) + 0.05 * hash2(Math.round(x), Math.round(z), 3735);
/* of a hundred windows lit at dusk, how many are lit at an hour; and how late it is for the lamps that are put out */
const share = (h) => (h > 12 ? 1 - 0.55 * smooth(21, 24, h) : h < 4.6 ? 0.45 - 0.35 * smooth(0, 1.5, h) : 0.1 + 0.3 * smooth(4.6, 6.4, h));
const late = (h) => (h > 12 ? 0.55 * smooth(22.4, 24, h) : h < 9 ? 0.55 + 0.45 * smooth(0, 1.4, h) : 0);

function lampRows(made) {
  const rows = [], far = [];
  for (const id in made) for (const l of made[id].lit || []) {
    const [x, y, z] = l, r = l[6] || 9, big = r > 30; if (!inBox(x, z)) { far.push({ x, y, z, t: 0.1, big, warm: 4 }); continue; }
    if (rows.some((o) => Math.abs(o.x - x) < 0.9 && Math.abs(o.z - z) < 0.9 && Math.abs(o.y - y) < 1.2)) continue;
    const K = KIND[id === 'river' && x > 385 && y < 9 && z < -255 ? 'market' : quarter(x, z)], h = hash2(Math.round(x * 3), Math.round(z * 3), 26), t = when(x, z), k = r <= 8 ? 0.72 : r > 13 ? 1.12 : 1;
    rows.push({ x, y, z, eye: y - 0.4, t: h < K.out && !big ? t + 2 : t, warm: K.warm, big, reach: big ? Math.min(60, r * 1.1) : K.reach * k, power: big ? 5 : K.power * k, open: r > 30, of: id });
  }
  for (const x of WASH.xs) for (const z of WASH.zs) rows.push({ x, y: WASH.y, z, eye: WASH.y, t: 0.5, warm: WASH.warm, reach: WASH.reach, power: WASH.power, open: true, wash: true, face: x < 430 ? Math.PI / 2 : -Math.PI / 2 });
  /* where they hang close together each lights only what is near it: a square of the table holds eight */
  for (const l of rows) if (!l.big && !l.wash) { let n = 0; for (const o of rows) if (!o.wash && Math.abs(o.x - l.x) < 9 && Math.abs(o.z - l.z) < 9) n++; if (n > 4) { l.reach *= n > 14 ? 0.62 : n > 8 ? 0.66 : 0.76; l.power *= n > 8 ? 1.5 : 1.15; } }
  return { rows, far };
}
/* a row for what of a house's front is lit near the street, at the middle of it. The one that sleeps last is its hour */
function windowRows(root, lamps) {
  const rows = []; let houses = 0, lit = 0;
  root.traverse((o) => { if (o.name !== 'coast:kit:watch') return; for (const D of o.quarters) for (const h of D.houses) {
    houses++; for (const f of ['F', 'B', 'L', 'R']) for (let m = h.face[f].lit; m; m &= m - 1) lit++;
    for (const f of h.dress ? ['F', 'L', 'R'] : ['F']) {
      const F = h.face[f]; if (f !== 'F' && !F.full) continue; let n = 0, u = 0, y = 0, s = 1;
      for (let k = 0; k < Math.min(2, h.n); k++) for (let i = 0; i < F.nb; i++) if ((F.lit >> (i + 5 * k)) & 1) { const w = k ? 0.6 : 1; n += w; u += w * ((i + 0.5) / F.nb - 0.5); y += w * (h.sy[k] + 1.6); s = Math.min(s, sleeps(F.lit, i + 5 * k) / 224); }
      if (h.shop && f === 'F') { n += 1.6; y += 1.6 * 1.7; s = Math.min(s, 0.4); } if (n < 0.5) continue; u /= n; y /= n;
      const lx = f === 'F' ? u * h.w : (f === 'L' ? -1 : 1) * (h.w / 2 + 0.35), lz = f === 'F' ? h.zf + 0.35 : u * h.d, a = h.yaw + (f === 'F' ? 0 : f === 'L' ? -Math.PI / 2 : Math.PI / 2), x = h.x + lx * h.cs + lz * h.sn, z = h.z - lx * h.sn + lz * h.cs, Y = h.F + y; if (!inBox(x, z)) continue;
      if (lamps.some((l) => Math.abs(l.x - x) < 3 && Math.abs(l.z - z) < 3 && Math.abs(l.y - Y) < 3)) continue;
      const k = Math.min(1.5, Math.sqrt(n / 2)); rows.push({ x, y: Y, z, eye: Y + 0.5, t: -1 - s, warm: quarter(x, z) === 'old' ? 5.4 : 3.8, face: a, reach: WINDOW.reach * (0.75 + 0.4 * k), power: WINDOW.power * (0.6 + 0.8 * k) });
    } } });
  return { rows, houses, lit };
}
const solidIn = (zone) => (x, z, r) => { const out = new Set(); for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (const it of zone.grid.get(i + ',' + j) || []) if (!it.dead && !it.soft && !it.cam) out.add(it); return [...out]; };

/* a light at each lamp: a soft round of it near by, and from across the plain a point that never sinks under a pixel and a half */
function sparks(rows) {
  const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', f(rows.flatMap((l) => [l.x, l.y, l.z]), 3)); g.setAttribute('aT', f(rows.flatMap((l) => [l.t, l.big ? 2.2 : 1, l.warm]), 3)); g.computeBoundingSphere();
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uLampOn: LAMP_U.uLampOn, uFogDensity: U.uFogDensity, uRain: U.uRain, uTall: { value: 1080 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: /* glsl */`uniform vec4 uLampOn; uniform float uTall, uFogDensity; attribute vec3 aT; varying vec3 vC;
      void main() {
        vec4 v = viewMatrix * vec4(position, 1.0); float d = length(v.xyz), t = aT.x, gone = 1.0; if (t >= 2.0) { t -= 2.0; gone = 1.0 - smoothstep(t * 0.9, t * 0.9 + 0.05, uLampOn.w); }
        v.xyz *= 1.0 - min(0.5, (0.7 + d * 0.006) / d);   /* in front of what holds it */
        float px = projectionMatrix[1][1] * uTall * 0.5 / d, want = 1.5 * aT.y * px, least = uTall * 0.0032 * sqrt(aT.y); gl_PointSize = max(want, least);
        float far = smoothstep(120.0, 420.0, d), k = mix(0.16, 3.2, far) * smoothstep(1.0, 6.0, d) * exp(-d * uFogDensity * 0.35) * mix(1.0, 0.55, smoothstep(700.0, 1700.0, d));
        vC = mix(vec3(1.0, 0.5, 0.18), vec3(1.0, 0.66, 0.28), clamp(aT.z - 4.0, 0.0, 1.0)) * k * smoothstep(t, t + 0.035, uLampOn.y) * gone * step(0.001, uLampOn.x);
        gl_Position = projectionMatrix * v; if (vC.r < 0.003) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: /* glsl */`varying vec3 vC; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r >= 1.0) discard; float w = 1.0 - r; gl_FragColor = vec4(vC * w * w * (1.0 + 2.0 * w * w * w), 1.0); }` }));
  m.name = 'coast:lamps:sparks'; m.matrixAutoUpdate = false; m.renderOrder = 7; m.frustumCulled = false; const v = new THREE.Vector2(); m.onBeforeRender = (r) => { const T = r.getRenderTarget(); m.material.uniforms.uTall.value = T ? T.height : r.getDrawingBufferSize(v).y; }; return m;
}

let made = null;
let lie = null;
/* the last thing of all, when every other piece stands (coast-parts.js, `setFinish`), and in steps (Session 3802) */
export function* lightUp(out) { if (lie && !made) yield* lie(out); }
function build(g, zone) {
  lie = function* (out) {
    const t0 = performance.now(), L = lampRows(out.made); yield; const W = windowRows(g.parent, L.rows), wet = [], rows = [...L.rows, ...W.rows];
    yield; const table = yield* lampSteps(rows, solidIn(zone), false, LAY); yield; made = { ...table, rows, lamps: L.rows.length, windows: W.rows.length, houses: W.houses, lit: W.lit };
    for (const l of [...L.rows, ...L.far]) if (!l.wash) { const d = Math.min(P.riverD(l.x, l.z), P.inland(l.x, l.z)); if (l.y < 26 && d < 60 && !wet.some((o) => Math.abs(o.x - l.x) + Math.abs(o.z - l.z) < 7)) { let n = -1; for (const o of L.rows) if (Math.abs(o.x - l.x) < 9 && Math.abs(o.z - l.z) < 9) n++; wet.push({ x: l.x, y: l.y, z: l.z, k: 0.66 / (1 + Math.max(0, n) * 0.4) * (1 - 0.5 * Math.max(0, d) / 60), w: l.big ? 1.4 : 0.8, red: 0, t: l.t >= 2 ? l.t - 2 : l.t }); } }
    yield; made.water = lake(wet, null, 0, 2.2); made.water.name = 'coast:lamps:water'; made.sparks = sparks([...L.rows.filter((l) => !l.wash), ...L.far]); g.add(made.water, made.sparks); made.wet = wet.length; made.ms = Math.round(performance.now() - t0); LAMPS.made = made;
  };
  const o = new THREE.Object3D(); o.name = 'coast:lamps:watch'; o.updateMatrixWorld = () => {
    const here = !!made && G.region === 'coast' && G.zone === 'coast', n = here ? U.uNight.value : 0, h = G.sky ? G.sky.hour : 12;
    burn('coast', made && made.map, here, n > 0.02 ? 1 - 0.3 * U.uRain.value : 0, n, share(h), late(h)); if (made) made.water.visible = made.sparks.visible = n > 0.05;
  }; g.add(o); return {};
}

export const LAMPS = { id: 'lamps', order: 26, replaces: [], build,
  jumps(kit) {
    const setup = () => { kit.leaper(200); kit.S.c.glide = true; };
    return {
      'coast-night': { name: 'The Gilded Coast by night: from the cliff', what: 'on the edge of the great cliff as the last light goes, with the capital lit up across the plain below: the main street, the palace on its bridge, the harbour. You have the glide: step off and fly down to it. Pass the time to one in the morning and most of its windows go dark', hour: 19.3, zone: 'coast', say: 'The city by night. Step off and glide down to it.', at: kit.facing(-650.5, -345, 430, -240), pitch: 0.16, setup },
      'coast-avenue-night': { name: 'The Gilded Coast by night: the Avenue', what: 'on the capital’s main street after dark: its lamps light the paving, the trees, the arches of the houses, and you. The fountain and the palace are at its far end', hour: 20.2, zone: 'coast', say: 'Walk down the Avenue to the palace.', at: kit.facing(236, -404, 420, -404), setup },
      'coast-midnight': { name: 'The Gilded Coast by night: half past one', what: 'on the gallery round the lantern at the top of the palace, at half past one in the morning. The old town and the canals below you are asleep, but for a window or two and the lamps by the water. Walk round the gallery to see the Avenue, whose lamps burn all night', hour: 1.5, zone: 'coast', say: 'The city asleep. Walk round for the Avenue.', at: kit.facing(444.5, -157.2, 400, 110), y: 110, pitch: 0.2, setup },
    };
  } };
