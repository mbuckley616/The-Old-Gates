/* global THREE */
/* The Vault of the Tide: the light of its small lamps on what stands by them (Session 3655). They are a table of the kind a city's lamps
   are (render/lamplight.js), made once for the place and put in the city's stead while you are in it, as the hearths of the Crypt of
   Embers are (world/embers-light.js). A LATER PIECE THAT HAS LAMPS pushes a row onto `lights` in its `build`: { x, y, z, warm }, or with
   `power` and `reach` of its own; and `live: () => 0 to 1`, asked each frame, for one that is shut off (the light through the flood door). It costs a comparison to what no row of it reaches.

   Two rows are not lamps. One goes up the well with the water: the light of the fish that are waking, on you among them. One goes up it
   with the bell's ring. */
import { LAMP_U, lampTable } from '../render/lamplight.js';
import { G } from '../game/ctx.js';
import { Zones } from './collide.js';
import { T } from './ironhaven-vault-plan.js';

const ID = 'iron-vault', COLD = { power: 9, reach: 11, warm: 8 }, OIL = { power: 9, reach: 12, warm: 4 }, FISH = { power: 7, reach: 9 }, RING = { power: 26, reach: 13 };
export const lights = [];
const on = new THREE.Vector4(1, 1, 0, 0); on.set = () => on;   /* the city writes its evening into whatever stands here, and that is not for this table */
let A = null, city = null, made = 0, last = '';
/* what is solid about a lamp, for the shade of its walls: within its own room */
const about = (x, z, r) => { const out = new Set(), g = Zones[ID].grid, C = [...g.keys()]; for (const key of C) for (const it of g.get(key)) if (!it.dead && Math.hypot(it.x - x, it.z - z) < r + (it.t === 1 ? Math.hypot(it.hx, it.hz) : it.r || 3)) out.add(it); return [...out]; };
function make() {
  const W = T.well, rows = lights.map((l) => ({ ...(l.warm ? OIL : COLD), ...l, warm: l.warm ? OIL.warm : COLD.warm, t: 0, eye: l.y })); for (const q of [FISH, RING]) rows.push({ x: W.x, y: T.FLOOR, z: W.z, ...q, warm: 8, t: 0, open: true });
  A = lampTable(rows, about, true); made = lights.length; A.n = rows.length; last = '';
  if (!city0) { city0 = true; const o = new THREE.Object3D(); o.name = ID + ':lamps:watch'; o.updateMatrixWorld = () => { if (city && G.zone !== ID) back(); }; G.scene.add(o); }
}
let city0 = false;
const back = () => { if (LAMP_U.uLampMap.value === A.map) LAMP_U.uLampMap.value = city.map; if (LAMP_U.uLampOn.value === on) LAMP_U.uLampOn.value = city.on; city = null; };
export function shine(L, wake, ring) {
  if (!A || made !== lights.length) { if (city) back(); make(); } if (LAMP_U.uLampMap.value !== A.map) { city = { map: LAMP_U.uLampMap.value, on: LAMP_U.uLampOn.value }; LAMP_U.uLampMap.value = A.map; LAMP_U.uLampOn.value = on; }
  /* the two that move: sent again only when either has gone a quarter of a metre */
  const W = T.well, up = L > W.shelf && L < T.IN - 0.5 && wake > 0.3, a = up ? Math.round((L + 1.8) * 4) / 4 : -99, b = ring > 0 && ring < 70 ? Math.round(ring * 4) / 4 : -99, key = a + ':' + b + ':' + Math.round(wake * 8) + lights.map((l) => (l.live ? ':' + Math.round(l.live() * 24) : '')).join(''); if (key === last) return; last = key;
  const D = A.map.image.data, put = (i, y, p) => { const o = A.power(i); D[o - 3] = y; D[o] = p; }; put(A.n - 2, a, a > -50 ? FISH.power * wake : 0); put(A.n - 1, b, b > -50 ? RING.power : 0); lights.forEach((l, i) => { if (l.live) D[A.power(i)] = (l.power || OIL.power) * Math.round(l.live() * 24) / 24; }); A.map.needsUpdate = true;
}
