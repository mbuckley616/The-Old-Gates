/* global THREE */
// The light of a hearth on whoever stands in its room (Session 3641).
/* The stone of the dungeon has its hearths' light baked into it, and takes it as the front comes over it. A body took the
   light of the game's three real lights alone, and those go to the fires nearest the player: the dead beside a lit hearth
   were black against a bright wall until one came near. So the hearths are also a table of the kind a city's lamps are
   (render/lamplight.js), which every material of the world already asks: a body, a chest, a stone of the heap. Nothing in
   the shaders is new, and the city's own table is put back the moment this place is left. The stone does not ask it: it
   has the same light already (`stone`, world/embers.js).

   A room gives a row for its fire and four weak ones about it, which stand for what its lit walls throw back: without
   them one who stands between you and the fire is a hole in the picture. Every number is a first guess */
import { LAMP_U, lampTable } from '../render/lamplight.js';
import { G } from '../game/ctx.js';
import { ID, ROOMSOF } from './embers.js';

const FIRE = { p: 15, reach: 16 }, BACK = { p: 6, reach: 12, at: 4.2, up: 1.6 };
const on = new THREE.Vector4(1, 1, 0, 0); on.set = () => on;   /* the city writes how dark its evening is into whatever stands here each frame, and that is not for this table */
let T = null, city = null, rows = null;
const near = (v, a, b) => Math.min(Math.max(v, Math.min(a, b) + 0.8), Math.max(a, b) - 0.8);
function make() {
  rows = []; const L = [];
  for (const r of Object.values(ROOMSOF)) {
    const h = r.hearth, b = r.box; if (!h) continue; const add = (x, y, z, o) => { const d = Math.hypot(x - h.x, z - h.z); L.push({ x, y, z, reach: o.reach, power: 0, t: 0, warm: 3.6, open: true }); rows.push({ r, d, p: o.p, was: 0 }); };
    add(h.x, h.y + 0.9, h.z, FIRE); for (const [i, k] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) add(near(h.x + i * BACK.at, b[0], b[1]), h.y + BACK.up, near(h.z + k * BACK.at, b[2], b[3]), BACK);
  }
  T = lampTable(L.map((l, i) => ({ ...l, power: rows[i].p })), () => [], true); for (let i = 0; i < rows.length; i++) T.map.image.data[T.power(i)] = 0;
}
/* each frame here: every row as far lit as the front has come to it. The table is sent again only when one has changed */
export function shine() {
  if (!T) make(); if (LAMP_U.uLampMap.value !== T.map) { city = { map: LAMP_U.uLampMap.value, on: LAMP_U.uLampOn.value }; LAMP_U.uLampMap.value = T.map; LAMP_U.uLampOn.value = on; }
  let moved = false; rows.forEach((q, i) => { const k = q.r.front < 0 ? 0 : Math.min(1, Math.max(0, (q.r.front - q.d) / 4)), v = Math.round(k * 12) / 12 * q.p; if (v !== q.was) { q.was = v; T.map.image.data[T.power(i)] = v; moved = true; } });
  if (moved) T.map.needsUpdate = true;
}
/* and the city's is put back as this place is left, before the next frame of any other is drawn */
export function watch() {
  const o = new THREE.Object3D(); o.name = ID + ':light:watch'; o.updateMatrixWorld = () => { if (city && G.zone !== ID) { if (LAMP_U.uLampMap.value === T.map) LAMP_U.uLampMap.value = city.map; LAMP_U.uLampOn.value = city.on; city = null; } }; G.scene.add(o); o.updateMatrixWorld();
}
