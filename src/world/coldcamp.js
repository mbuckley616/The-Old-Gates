/* global THREE */
// Two fires in the snow over the vale's north-west, about seventy metres apart (Session 3988), to try the cold between. On its test links alone: nothing of it is made, lit
// or solid until the world's flag `cold` is set, and it is put out again when it is not. The first has a tent and a log beside it; the second burns by itself, on the shoulder of the hill.
import { G } from '../game/ctx.js';
import { flag } from '../game/state.js';
import { heightAt } from './land.js';
import { Zones } from './collide.js';
import { shelter } from './shelter.js';
import { Mesher, SURF } from './kit.js';

export const CAMP = { a: [-856, -890], b: [-926, -882], tent: [-860.5, -887, 0.95] };
const H = heightAt;
let group = null, fires = [], smokes = [], solids = [], on = false;
function build() {
  const M = new Mesher(3988), Z = Zones.vale, n0 = Z.solids ? Z.solids.length : 0; group = new THREE.Group(); group.name = 'coldcamp';
  for (const [x, z] of [CAMP.a, CAMP.b]) {
    const y = H(x, z); M.at(x, y, z); M.ink(0x3d3a37, SURF.stone, 0.1).drum(0, -0.5, 0, 1.15, 1.0, 0.54, 14);   /* the snow is melted back to the ground round it */
    M.ink(0x5b5a58, SURF.stone); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; M.box(Math.cos(a) * 0.66, 0.12, Math.sin(a) * 0.66, 0.15, 0.13, 0.12, a); }
    M.ink(0x2a1a10, SURF.wood).log(0, 0.18, 0, 0.07, 0.45, 6, 0.5).log(0, 0.22, 0, 0.07, 0.45, 6, 2.1).log(0, 0.26, 0, 0.06, 0.4, 6, 3.6); M.ink(0xff8030, SURF.ember, 0).box(0, 0.12, 0, 0.3, 0.06, 0.3, 0.4, 1);
    fires.push({ x, y: y + 0.27, z, r: 1, zone: '' }); smokes.push({ x, y: y + 1.6, z, k: 1.1, dark: 0.55, zone: '' }); solids.push(Z.circle(x, z, 0.6, y - 1, y + 0.5));
  }
  { const [x, z] = CAMP.a, lx = x + 1.5, lz = z + 1.9, y = H(lx, lz); M.at(lx, y, lz, 0.67).ink(0x4f3e2b, SURF.wood, 0.14).log(0, 0.18, 0, 0.21, 1.0, 9); M.ink(0xe6edf4, SURF.plain, 0.03).box(0, 0.38, 0, 0.9, 0.03, 0.13); solids.push(Z.box(lx, lz, 1, 0.21, 0.67, y - 1, y + 0.38)); }
  { const [x, z, yaw] = CAMP.tent, y = H(x, z) - 0.15; M.at(x, y, z, yaw).ink(0x7a6a50, SURF.cloth, 0.1).roof(0, 0.02, 0, 1.9, 1.35, 1.85, 0, 0x1a1512, 0.02); M.ink(0xe6edf4, SURF.plain, 0.03).box(0, 1.84, 0, 1.86, 0.045, 0.16);
    M.ink(0x3a2a1c, SURF.wood).box(-1.9, 0.95, 0, 0.04, 1.0, 0.04).box(1.9, 0.95, 0, 0.04, 1.0, 0.04); solids.push(Z.box(x, z, 1.8, 0.95, yaw, y - 1, y + 1.2)); }
  group.add(M.mesh('coldcamp')); G.scene.add(group);
}
export const ColdCamp = {
  sync() {
    const want = !!flag('cold') && G.zone === 'vale'; if (want === on) return; if (want && !group) { if (!Zones.vale || !G.scene) return; build(); }
    on = want; group.visible = on; for (const f of fires) f.zone = on ? 'vale' : ''; for (const s of smokes) s.zone = on ? 'vale' : ''; for (const s of solids) if (s) s.dead = !on;
    for (const [L, mine] of [[G.fx.fires, fires], [G.fx.smokes, smokes]]) for (const q of mine) { const i = L.indexOf(q); if (on && i < 0) L.push(q); else if (!on && i >= 0) L.splice(i, 1); }
  },
};
