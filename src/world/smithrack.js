/* global THREE */
// What Dunstan has to sell, and where it hangs (Session 4090; world/dunstan.js, `wick-smith` in hearthwick-sellers.js). A rail between the two posts of his lean-to by the forge, on the
// road's side: what is on it and under it is what is on his page, each thing its own shape, and gone from there when he no longer has it.
//   HAS    iron, and two blades of steel, with a piece or two of bronze for one who may use no more (docs/design/metals.md). Never mithril or orichalcum
//   LEFT   once you have seen Ashenmoor burned. Hearthwick itself did not burn: everybody going up the road has been at his rail before you, and the swords and the mail went first
//   asks   a fifth dearer from then on; at the old price if you told Wat to keep the horses. Every price and number is a first guess
import { G } from '../game/ctx.js';
import { ITEMS, pieceOf, shapeOf } from '../game/state.js';
import { SHOPS } from '../game/quests.js';
import { burnt, said } from '../game/wick.js';
import { heldItem } from '../actors/rig.js';
import { pieceFor } from '../actors/figure-piece.js';
import { Mesher, SURF } from './kit.js';

const HAS = ['bronze_axe', 'bronze_sword', 'iron_dagger', 'iron_sword', 'iron_axe', 'iron_mace', 'iron_greatsword', 'steel_dagger', 'steel_sword', 'iron_shield', 'kettle_hat', 'iron_mail', 'iron_gauntlets', 'iron_greaves'];
const LEFT = ['bronze_axe', 'iron_dagger', 'iron_axe', 'iron_mace', 'iron_shield', 'kettle_hat', 'iron_gauntlets'];
/* in the smithy's frame: the rail, and along it [thing, x, tip up], hung from it by the top; the shield under it; and a post that wears the rest */
const RAIL = { x0: 1.98, x1: 4.3, y: 1.86, z: -7.08 }, HUNG = [['iron_greatsword', 2.16], ['steel_sword', 2.42], ['iron_sword', 2.66], ['bronze_sword', 2.88], ['iron_axe', 3.12, 1], ['iron_mace', 3.38, 1], ['bronze_axe', 3.62, 1], ['steel_dagger', 3.86], ['iron_dagger', 4.04]];
const SHIELD = [3.3, 0.5, -7.3], POST = [4.95, -6.75], WORN = [['iron_mail', 'body'], ['kettle_hat', 'head'], ['iron_greaves', 'legs'], ['iron_gauntlets', 'hands']], PEG = 0.42;
const A = { list: [], was: null, root: null }, now = () => (burnt() ? LEFT : HAS), _b = new THREE.Box3(), _s = new THREE.Vector3(), _c = new THREE.Vector3();
const boxOf = (m) => { m.updateMatrix(); return _b.setFromBufferAttribute(m.geometry.attributes.position).applyMatrix4(m.matrix); };
function put(id, m, set) { if (!m) return; set(m); m.castShadow = m.receiveShadow = true; A.root.add(m); A.list.push([id, m]); }
export const Rack = {
  HAS, LEFT, A,
  asks: () => (burnt() && said() !== 'keep' ? 1.2 : 1),
  build(g, zone, P, F) {
    A.root = new THREE.Group(); A.root.name = 'hearthwick:smith-rack'; const o = P(0, 0); A.root.position.set(o[0], F, o[1]); g.add(A.root); A.was = null; A.list.length = 0; A.dressed = false;
    const M = new Mesher(4090), mx = (RAIL.x0 + RAIL.x1) / 2, hx = (RAIL.x1 - RAIL.x0) / 2; M.at(0, 0, 0).ink(0x4a3424, SURF.wood, 0.08).box(mx, RAIL.y, RAIL.z, hx, 0.035, 0.035).box(mx, 0.42, RAIL.z, hx, 0.03, 0.03);
    M.ink(0x2a2826, SURF.plain, 0.05); for (const [, x] of HUNG) M.box(x, RAIL.y - 0.02, RAIL.z - 0.05, 0.007, 0.007, 0.03);
    M.ink(0x4a3424, SURF.wood, 0.08).box(POST[0], 0.03, POST[1], 0.24, 0.03, 0.24).box(POST[0], 0.8, POST[1], 0.035, 0.78, 0.035).box(POST[0], 1.34, POST[1], 0.24, 0.03, 0.03).box(POST[0], 0.86, POST[1], 0.2, 0.025, 0.025); A.root.add(M.mesh('hearthwick:smith-rail'));
    { const q = P(mx, RAIL.z); zone.box(q[0], q[1], hx, 0.14, 0, F - 1, F + RAIL.y); const s = P(...POST); zone.circle(s[0], s[1], 0.26, F - 1, F + 1.7); }
    const held = (id) => { const k = shapeOf(ITEMS[id]); return k && heldItem(k); };
    for (const [id, x, up] of HUNG) put(id, held(id), (m) => {
      m.rotation.order = 'YXZ'; m.rotation.x = up ? Math.PI / 2 : -Math.PI / 2; boxOf(m).getSize(_s); if (_s.z > _s.x) m.rotation.y = Math.PI / 2;   /* its flat to the road */
      const b = boxOf(m); b.getCenter(_c); m.position.set(x - _c.x, RAIL.y - 0.05 - b.max.y, RAIL.z - 0.07 - _c.z);
    });
    put('iron_shield', held('iron_shield'), (m) => { m.rotation.order = 'YXZ'; m.rotation.y = Math.PI / 2; m.rotation.z = 0.16; const b = boxOf(m); b.getCenter(_c); m.position.set(SHIELD[0] - _c.x, SHIELD[1] - _c.y, SHIELD[2] - _c.z); });
  },
  /* the post is dressed when there is a body to cut the pieces to; and what he no longer has is gone from both */
  look() {
    if (!A.root) return; const base = G.player && G.player.base;
    if (!A.dressed && base) { A.dressed = true; A.was = null; for (const [id, slot] of WORN) { const q = pieceOf(ITEMS[id], base); put(id, q && pieceFor(q.spec, q.slot), (m) => { m.position.set(POST[0] + (slot === 'hands' ? PEG : 0), slot === 'hands' ? 0.1 : 0.03, POST[1]); }); } }
    const L = now(); if (A.was === L) return; A.was = L; for (const [id, m] of A.list) m.visible = L.includes(id);
    const s = SHOPS['wick-smith']; if (s) { s.length = 0; s.push(...L); }
  },
};
