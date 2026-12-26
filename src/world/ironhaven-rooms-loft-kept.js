/* global THREE */
/* What you have put by, seen in the room you rent (Session 3599): the best of what lies in the chest hangs on the wall by it.
   Four blades, axes and maces across the pegs, a bow and a staff stood up, two shields, and a post that wears the best
   helm, mail, gloves and greaves; and the chest itself has things in it when it does. Nothing is chosen by hand and nothing
   is saved: it is read off the chest, and hung again when the chest has changed. The shapes are the hand's own and the body's
   (`heldItem`, `wornPiece`, actors/rig.js), and none of it is solid but the post */
import { G } from '../game/ctx.js';
import { ITEMS, WORN, shapeOf, pieceOf } from '../game/state.js';
import { kept } from '../game/lodging.js';
import { heldItem } from '../actors/rig.js';
import { pieceFor as wornPiece } from '../actors/figure-piece.js';   /* (Session 3611) */

const worth = (it) => (it.dmg || 0) * 4 + (it.armor || 0) * 1000 + (it.block || 0) * 100 + (it.value || 0) * 0.01;
const best = (ids, n) => ids.sort((a, b) => worth(ITEMS[b]) - worth(ITEMS[a]) || (a < b ? -1 : 1)).slice(0, n);
const _b = new THREE.Box3(), _v = new THREE.Vector3();

export class Kept {
  /* `at`: { lay: [[x, y, z] of each long thing's middle, laid along z], stand: [… stood up], shields: […], post: [x, y, z] its foot, looking along +x, gloves: the same for the pair on a peg by it };
     `heap`, the mesh that shows while the chest has something in it */
  constructor(g, id, at, heap) { this.id = id; this.at = at; this.heap = heap; this.root = new THREE.Group(); this.root.name = 'iron-room:kept'; g.add(this.root); this.own = []; this.was = null; G.on('store', (k) => { if (k === id) this.hang(); }); }
  hang() {
    const L = kept(this.id), key = L.map((q) => q[0]).sort().join(), ids = L.map((q) => q[0]); this.heap.visible = L.length > 0; if (key === this.was) return; this.was = key;
    for (const m of this.own) { this.root.remove(m); if (m.userData.string) m.userData.string.geometry.dispose(); if (m.userData.cut) m.geometry.dispose(); } this.own = [];
    const type = (t) => ids.filter((k) => ITEMS[k].type === t), tall = (k) => ['bow', 'staff'].includes(ITEMS[k].hand), W = type('weapon'), A = this.at;
    best(W.filter((k) => !tall(k)), A.lay.length).forEach((k, i) => this.put(k, A.lay[i], 'lay')); best(W.filter(tall), A.stand.length).forEach((k, i) => this.put(k, A.stand[i], 'stand')); best(type('shield'), A.shields.length).forEach((k, i) => this.put(k, A.shields[i], 'face'));
    const base = G.player && G.player.base; if (base && this.at.post /* (a room with pegs and no post: world/lodgings.js; Session 3603) */) for (const s of WORN) { const [k] = best(type(s), 1), q = k && pieceOf(ITEMS[k], base), m = q && wornPiece(q.spec, q.slot); if (!m) continue; m.userData.cut = true; m.position.set(...(s === 'hands' ? A.gloves : A.post)); /* (a pair of gloves is made hanging side by side: on its own peg, or the mail's skirt hides it) */ m.rotation.y = -Math.PI / 2; this.add(m); }
  }
  put(k, at, how) {
    const kind = shapeOf(ITEMS[k]), m = kind && heldItem(kind); if (!m) return; const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const sz = g.boundingBox.getSize(new THREE.Vector3());
    if (how === 'face') m.rotation.y = 0; /* (a shield's face is its +x: to the room) */ else if (how === 'stand' && sz.z > sz.y) m.rotation.set(Math.PI / 2, 0, 0);
    /* its middle to the peg, whatever its own origin (a hilt) is */
    g.boundingBox.getCenter(_v).applyEuler(m.rotation); m.position.set(at[0], at[1], at[2]).sub(_v); this.add(m);
  }
  add(m) { m.castShadow = m.receiveShadow = true; this.root.add(m); this.own.push(m); }
}
