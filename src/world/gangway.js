/* global THREE */
// Your ship at a quay, and the plank between them (Session 3863; docs/regions/the-sea.md: "The hours pass, and you wake at that quay"). A harbour with a quay has a
// berth: where she lies against it, where you wake on it, and where the plank goes from. Whoever crosses by the chart wakes ashore there with her tied up behind them
// (`skip`, game/crossing.js), and a rest ashore brings her round to the same place (`fetch` there). A harbour with no quay built yet has no row, and you stay aboard.
//   The plank is out whenever she lies in her berth, however she came to be there, and is drawn in as she leaves it. Nothing about it is saved.
//   It is a floor of its own (world/deck.js), laid afresh every step from a stone that stands still to a rail that does not, as the planks among the ships in the fog are.
// Inside her rail there is a step to it (`STEP`, world/ship.js), so that the whole way aboard and back is walked. Nothing here may import a piece of the Coast: its numbers are written out.
import { G, say } from '../game/ctx.js';
import { angDelta } from '../core/util.js';
import { REGIONS } from './regions.js';
import { Deck } from './deck.js';
import { Mesher, SURF } from './kit.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3();
/* in the numbers of the region it is in. `ship`: her middle and heading; `wake`: x, the floor, z, and the way you face; `foot`: the plank's end on the stone; `rail`: its other end, in her own space */
export const BERTHS = {
  redmouth: { region: 'vale', ship: [353.4, 352, -0.12], wake: [342.6, 1.35, 351, Math.PI / 2], foot: [344.9, 1.42, 353.4], rail: [-3.4, 3.16, 2.2] },
  portclare: { region: 'coast', ship: [613.2, 755.5, -0.227], wake: [601.4, 3.5, 757.2, 1.35], foot: [603.8, 3.58, 758.1], rail: [-3.45, 3.12, 2.2] },
};
/* how far from her berth, in metres and radians, she is still in it */
const NEAR = 1.6, TURN = 0.12, W = 0.42;
/* the plank is bowed up in its middle, so that whoever walks it is over the top of her rail before they come to her side (what is solid of a rail stands out further than it is drawn: world/ship.js) */
const CAMBER = 0.35;
/* her berth at a harbour, in the world's numbers: [x, z, yaw], or null where there is no quay */
export const berthAt = (id) => { const b = BERTHS[id]; if (!b) return null; const o = REGIONS[b.region].origin; return [b.ship[0] + o[0], b.ship[1] + o[1], b.ship[2]]; };

export const Gangway = {
  at: null, d: null, root: null, len: 0,
  /* the berth she is lying in, or null */
  berth(s) { for (const id in BERTHS) { const b = BERTHS[id]; if (b.region === s.zone && G.zone === s.zone && Math.hypot(s.x - b.ship[0], s.z - b.ship[1]) < NEAR && Math.abs(angDelta(s.yaw, b.ship[2])) < TURN && Math.abs(s.v) < 0.4) return id; } return null; },
  update(s) {
    const id = s.cross && s.ship ? this.berth(s) : null;
    if (id !== this.at) { if (this.at) this.off(); if (id) this.out(id, s); }
    if (this.at) this.lay(s);
  },
  out(id, s) {
    const b = BERTHS[id]; this.at = id; s.ship.deck.world(...b.rail, _b); const h = this.len = _a.set(...b.foot).distanceTo(_b) / 2;
    const d = this.d = new Deck('gangway', b.region, { out: () => 1e9, reach: h + 2, low: -1e6 }), up = (z) => CAMBER * (1 - (z / h) * (z / h)); d.body.floor(0, 0, W, h, 0, (x, z) => up(z));   /* (its far end is to -z: her rail) */
    const M = new Mesher(3863), N = 8, T = 0.07; for (let k = 0; k < 3; k++) for (let i = 0; i < N; i++) {
      const x = (k - 1) * W * 0.67, w = W * 0.32, a = -h + 2 * h * i / N, c = -h + 2 * h * (i + 1) / N, A = up(a), C = up(c); M.ink([0x8a6c44, 0x7d6240, 0x92744b][k], SURF.wood, 0.05);
      M.quad([x - w, A, a], [x - w, C, c], [x + w, C, c], [x + w, A, a]).quad([x - w, A - T, a], [x + w, A - T, a], [x + w, C - T, c], [x - w, C - T, c]);
      for (const e of [-1, 1]) { const q = [[x + e * w, A - T, a], [x + e * w, C - T, c], [x + e * w, C, c], [x + e * w, A, a]]; M.quad(...(e < 0 ? q : q.reverse())); } if (!i || i === N - 1) { const z = i ? c : a, q = [[x - w, -T, z], [x + w, -T, z], [x + w, 0, z], [x - w, 0, z]]; M.quad(...(i ? q : q.reverse())); }
    }
    M.ink(0x5a4630, SURF.wood, 0.1); for (let z = -h + 0.25; z < h - 0.1; z += 0.45) M.box(0, up(z) + 0.012, z, W * 0.94, 0.02, 0.03); for (const z of [-h * 0.6, h * 0.6]) M.box(0, up(z) - T - 0.03, z, W * 0.9, 0.035, 0.06);
    this.root = M.mesh('sea:gangway'); this.root.castShadow = this.root.receiveShadow = this.root.matrixAutoUpdate = true; G.scene.add(this.root); d.lay();
  },
  off() { this.d.lift(); G.scene.remove(this.root); this.root.geometry.dispose(); if (G.player.deck === this.d) G.player.deck = null; if (G.zone === BERTHS[this.at].region) say('ship_wheel', this.root.position, 0.6); this.at = this.d = this.root = null; },
  lay(s) {
    const b = BERTHS[this.at]; _a.set(...b.foot); s.ship.deck.world(...b.rail, _b); const dx = _b.x - _a.x, dz = _b.z - _a.z, yaw = Math.atan2(-dx, -dz), p = Math.atan2(_b.y - _a.y, Math.hypot(dx, dz)), l = _a.distanceTo(_b), t = this.len / l;
    /* her rail keeps her end, and the other slides a little on the stone as she works */
    this.d.set(_b.x - dx * t, _b.y - (_b.y - _a.y) * t, _b.z - dz * t, yaw, p, 0, true); this.root.position.copy(this.d.pos); this.root.rotation.set(p, yaw, 0, 'YXZ'); this.root.visible = true;
  },
  /* you, ashore and on your feet, she lying behind you; and whoever is with you beside you */
  wake(id, s) {
    const [x, y, z, yaw] = BERTHS[id].wake, p = G.player; if (s.helm) s.letGo(); p.deck = null; p.deckK = 0; p.mode = 'move'; p.act = null; p.pos.set(x, y + 0.02, z); p.vel.set(0, 0, 0); p.yaw = yaw; p.wet = 0; p.grounded = true; if (p.anim) p.anim.started = false; if (p.cape && p.cape.reset) p.cape.reset();
    G.cam.yaw = yaw; G.cam.pitch = 0.1; G.cam.init = false; const a = G.ally; if (a) { a.deck = null; a.pos.set(x + Math.cos(yaw) * 1.1, y + 0.02, z - Math.sin(yaw) * 1.1); a.vel.set(0, 0, 0); a.fresh = true; }
  },
};
