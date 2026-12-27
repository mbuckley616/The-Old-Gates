/* The Gilded Coast, piece 7: the basins (Session 3722). The low town under the bluff, on the south bank by the sea: three
   canals for streets, quays, warehouses and sailors' houses, bridges, boats. What a piece is and what its row may hold: the
   head of world/coast-parts.js. Its ground (x; z): 480 to 700; -30 to 290. Every number of its land is in
   coast-basins-plan.js; the stone is coast-basins-walls.js, the houses -houses.js. Names are drafts */
/* global THREE */
import { G } from '../game/ctx.js';
import { S } from '../game/state.js';
import { mapMark } from './mapmarks.js';
import { Build } from './coast-basins-kit.js';
import { BOX, ground, WATER, shoreD } from './coast-basins-plan.js';
import { quays, bluff, bridges, vault } from './coast-basins-walls.js';
import { houses } from './coast-basins-houses.js';
import { moored, sailing } from './coast-basins-boats.js';
import { life, hoard, CHEST, WALK } from './coast-basins-life.js';
import { tick } from './coast-basins-tick.js';
import { gloomVolume } from '../render/gloom.js';
import { under } from './under.js';
import { shelter } from './shelter.js';
import { lake } from './ironhaven-lamps-lake.js';
import { TOP, VAULT as V } from './coast-basins-plan.js';

mapMark('coast', 'The Basins', 580, 136, 'town', { side: 'e', small: true, at: 'in the Basins', near: 110 });

/* a mesh that is there only when one is near enough to see what it is */
function near(g, m, x, y, z, far) { const l = new THREE.LOD(); l.name = m.name + ':near'; l.position.set(x, y, z); l.matrixAutoUpdate = false; l.updateMatrix(); m.position.set(-x, -y, -z); m.updateMatrix(); l.addLevel(m, 0); l.addLevel(new THREE.Object3D(), far); g.add(l); l.updateMatrixWorld(true); }
/* the vault under the quay: dark, and heard as under stone; in from its mouth on the canal */
function dark() {
  gloomVolume({ zone: 'coast', x: V.mx, z: (V.z0 + V.z1 - 0.2) / 2, hx: (V.x1 - V.x0) / 2 + 0.1, hz: (V.z1 - 0.2 - V.z0) / 2 + 0.1, top: V.crown + 0.1, dark: 0.9, mouth: [V.mx, V.z1], ramp: [0.4, 6] });
  under({ id: 'coast:basins:vault', zone: 'coast', kind: 'chamber', size: 9, box: [V.x0, V.x1, V.z0, V.z1], at: (x, y, z) => (y > 2.6 ? null : { k: Math.min(1, (V.z1 - z) / 3) }) });
  shelter({ id: 'coast:basins:walk', zone: 'coast', kind: 'wood', x: WALK.x, z: WALK.z, yaw: 0, hx: WALK.hx + 0.4, hz: WALK.hz + 0.5, top: TOP + 3.1, rise: 1.4, open: true });
}
/* the lamps nearest the water, seen in it by night */
function glints(g, lit) {
  const rows = lit.filter((l) => !(l[1] < TOP)).map((l) => ({ x: l[0], y: l[1], z: l[2], k: 0.75, w: 0.55, red: 0, t: -1 })), m = lake(rows, () => (G.sky ? G.sky.hour : 12)); m.name = 'coast:basins:glints';
  m.onBeforeRender = () => { m.material.uniforms.uLake.value = 0; }; m.frustumCulled = true; m.geometry.computeBoundingSphere(); m.geometry.boundingSphere.radius += 60; g.add(m);
}
let OUT = null;
/* what other pieces may ask of this one: the shut doors under signs (piece 20) */
export const doors = () => (OUT ? OUT.doors : []);

export const BASINS = {
  id: 'basins', order: 7, replaces: ['basin-houses', 'canals', 'canal-boats'],
  land: [{ box: BOX, y: ground }],
  clear: [{ box: [480, 700, -30, 290] }],
  /* the shipyard's trodden ground, to the wall that shuts it off (coast-basins-life.js, `yardLitter`) */
  paint(T) { const Q = [[500, 260], [522, 257.5], [575, 257], [630, 257.5], [655, 256], [656, 287], [496, 287]]; T.grass(Q); T.fill(Q, '#a83c00', 1.5); T.grass([[496, 287.4], [656, 287.4], [656, 290], [496, 290]]); },
  names: [[580, 130, 112, 'The Basins']],
  build(g, zone) {
    const add = (M, name, far) => { const m = M.mesh('coast:basins:' + name); if (far) near(g, m, ...far); else g.add(m); return m; };
    const M = new Build(3722, zone), D = new Build(3723, zone); quays(M, D); bluff(M, D); vault(M); add(M, 'stone'); add(D, 'stair');
    const B = new Build(3724, zone); bridges(B); add(B, 'bridges');
    const H = houses(g, zone), lit = [...H.lit];
    const F = new Build(3725, zone); moored(F); add(F, 'boats', [585, 3, 136, 420]); sailing(g);
    const L = new Build(3726, zone); OUT = life(L, H.all); lit.push(...OUT.lit); hoard(L, lit); add(L, 'life', [585, 3, 150, 330]);
    dark(); glints(g, OUT.lit);
    { const w = new THREE.Mesh(new THREE.PlaneGeometry(V.x1 - V.x0, V.z1 - V.lz - 0.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x050e12, transparent: true, opacity: 0.86, depthWrite: false })); w.name = 'coast:basins:dark'; w.renderOrder = 5; w.position.set(0, 0, 0); w.geometry.translate(V.mx, 0.07, (V.lz + V.z1 - 0.4) / 2); near(g, w, V.mx, 1, 200, 70); }   /* no day reaches the water in there */
    return { lit, chests: [{ ...CHEST, up: V.ledge - TOP }], fires: [{ x: 581.2, y: 1.66, z: 191.2, glow: true, dark: 1, r: 0.2, reach: 8, color: [1, 0.6, 0.26] }] };
  },
  tick,
  life: () => ({ flocks: [{ x: 600, z: 120, y: 22, r: 60, n: 9, kind: 1 }, { x: 668, z: 230, y: 9, r: 22, n: 4, kind: 1 }], herons: [{ x: 657, z: 288 }] }),
  views: [{ jump: 'coast-basins', name: 'The Basins, along a canal' }],
  jumps(kit) {
    const setup = () => { kit.leaper(200); S.c.glide = true; };
    return {
      'coast-basins': { name: 'The Gilded Coast: the canals', what: 'on a quay in the low part of the capital, by the sea, on a sunny morning. Its streets are water: swim them, walk the quays, leap to the roofs. The great jump and the glide are yours', hour: 10, zone: 'coast', say: 'The streets here are water. Swim, walk or take the roofs.', at: kit.facing(560, 52, 600, 64), y: 3.06, setup },
      'coast-basins-bluff': { name: 'The Gilded Coast: over the canals', what: 'on a terrace under the old town in the late afternoon, over the low quarter by the sea: its roofs, its bridges, its canals and boats all below you. For leaping and gliding down to', hour: 16.8, zone: 'coast', say: 'Leap, glide, and pick somewhere to land.', at: kit.facing(485.4, 137, 560, 130), y: 22.06, pitch: 0.16, setup },
      'coast-basins-dusk': { name: 'The Gilded Coast: the canals at dusk', what: 'on an old wooden bridge over a canal as the lamps come on. A mooring rope below runs in under the quay, where nothing seems to be', hour: 18.7, zone: 'coast', say: 'Whose rope is that, down by the water?', at: kit.facing(580, 212.4, 582, 200), y: 3.68, pitch: 0.3, setup },
    };
  },
};
