/* global THREE */
// Who is at the chapel in the wood (Session 3590; backlog 1.14, owed since Session 3581): enemies the game already has,
// and the place played in two ways, by the sun.
//   by day: three outlaws robbing its graves. Two are at the digging south of the church, with their backs to the path, a
//     cart half filled beside them; the third has a bow, and stands on the north wall's top, on the way up to the belfry,
//     and watches the yard's gate. The yard's wall is down in the east: come in there, and he does not see it.
//   by night: what they have disturbed. Six of the Uncleared kneel in the roofless nave, three either side of the way up it, and before the altar
//     hangs a Wraith; all of them have their backs to the door. The wall's top runs along over their heads. One woken wakes
//     the rest, in ones and twos, and they are more than most can stand against in there. It is the Wraith that holds
//     them up: when it falls, those of them who are left fall where they are.
// Whether it is night is read off the hour, so nothing of it is saved. Dusk and dawn change one company for the other while
// nobody is by to see it. Every place, number and hour is a first guess.
import * as Land from './land.js';
import { G } from '../game/ctx.js';
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { band } from '../actors/band.js';
import { rng } from '../core/util.js';
import { CHAPEL, chapelAt } from './chapel.js';
import { WORN, place } from './valefour.js';
import { mergeGeos } from '../render/shared.js';

const Z = Zones.vale, H = (x, z) => Land.heightAt(x, z), P = CHAPEL, EAST = P.yaw - Math.PI / 2;
/* `night`: from when to when the dead are there. `by`: how near a player keeps the two companies from changing places. All
   places in the church's own frame (+x to the altar, +z south): the bow on the wall, the two at the graves (`graves`: where
   each hole is and how it lies), the cart; the Wraith, and those who kneel behind it. `hold`: the seconds between the
   Wraith's fall and the first of theirs, and from one to the next */
export const KEEP = {
  night: [20.5, 5], by: 45,
  bow: [-5.4, -3.85], dig: [3.4, 9.6], fill: [7.7, 10.9], cart: P.cart,
  graves: P.graves,
  wraith: [3.95, 0.1],
  kneel: [[2.6, -1.8], [2.6, 2.3], [1.0, -1.85], [1.0, 2.4], [-0.6, -1.85], [-0.7, 2.7]],
  bowed: 6,   /* how far those who kneel see, their heads being down: one who crouches in the dark goes by at two metres */
  hp: 84,   /* the Wraith's (the gate's have 48): the fight is to get to it, and to be quick */
  hold: [0.7, 0.28],
  watch: 17.5, glow: 0.3,   /* how far the bow on the wall sees: to the yard's gate and a step beyond. How much of the gate's ember is left in the dead */
  /* candles burning by night, and by nobody's hand: on the altar and on the floor before it ([x, z, over the step or the slab, height]) */
  candles: [[5.8, -0.8, 1.14, 0.2], [5.7, -0.55, 1.14, 0.12], [5.85, 0.72, 1.14, 0.24], [5.72, 0.95, 1.14, 0.14], [4.9, -1.7, 0.18, 0.16], [5.0, -1.95, 0.18, 0.1], [4.95, 1.75, 0.18, 0.18], [5.15, 2.0, 0.18, 0.1], [4.85, 2.15, 0.18, 0.13]],
};
let LIGHTS = null, HALOS = [];
export const chapelNight = (hour) => hour >= KEEP.night[0] || hour < KEEP.night[1];
const toward = (a, b) => { const [ax, az] = chapelAt(...a), [bx, bz] = chapelAt(...b); return Math.atan2(-(bx - ax), -(bz - az)); };

band('chapel', { zone: 'vale', at: chapelAt(0, 0), far: 60, horn: null });
band('chapel-night', { zone: 'vale', at: chapelAt(0, 0), far: 48, horn: null, gap: 1.1 });

export function chapelFoes(hour) {
  const T = [], row = (id, kind, q, yaw, o) => { const [x, z] = chapelAt(...q); T.push({ id, kind, x, z, y: H(x, z), yaw, stay: true, ...o }); };
  /* all of them made anew (a load, a rest, a way in from the next region): the hour says which company. Else it is the one
     that is there, until `Keep` changes it */
  if (Keep.on === null || !G.foes.length) Keep.on = chapelNight(hour);
  if (!Keep.on) {
    const [bx, bz] = chapelAt(...KEEP.bow), yard = [P.yard.x + Math.cos(P.yard.at) * P.yard.r, P.yard.z + Math.sin(P.yard.at) * P.yard.r];
    row('chapel:0', 'archer', KEEP.bow, toward(KEEP.bow, yard), { y: Z.groundAt(bx, bz, 1e9), post: true, sight: KEEP.watch, band: 'chapel' });
    row('chapel:1', 'bandit', KEEP.dig, toward(KEEP.dig, KEEP.graves[0]), { weapon: 'axe', band: 'chapel' });
    row('chapel:2', 'bandit', KEEP.fill, toward(KEEP.fill, KEEP.graves[1]), { weapon: 'sword', shield: true, lead: true, band: 'chapel' });
    return T;
  }
  row('chapel-night:0', 'wraith', KEEP.wraith, EAST, { hp: KEEP.hp, lead: true, band: 'chapel-night' });
  KEEP.kneel.forEach((q, i) => row('chapel-night:' + (i + 1), 'dead', q, EAST, { hp: WORN.hp, power: WORN.power, glow: KEEP.glow, sight: KEEP.bowed, band: 'chapel-night' }));
  return T;
}

/* each frame (main.js): the hour's change of company, and what the Wraith's fall does. `spawn` is `spawnFoes` */
export const Keep = {
  on: null, next: null,
  update(hour, spawn) {
    if (!G.started || G.region !== 'vale') { this.on = this.next = null; return; }
    const h = chapelNight(hour), p = G.player, by = p && Math.hypot(p.pos.x - P.x, p.pos.z - P.z) < KEEP.by;
    if (this.on === null) this.on = h;
    if (LIGHTS) { LIGHTS.visible = this.on; for (const l of HALOS) l.zone = this.on ? 'vale' : ''; }
    /* one who stands there at dusk does not see them change places: it waits until they have gone */
    if (h !== this.on && !by) { this.on = h; this.clear(h ? 'chapel:' : 'chapel-night:'); spawn(true); }
    const w = this.on && G.foes.find((f) => f.id === 'chapel-night:0'); if (!w || !w.dead) { this.next = null; return; }
    if (this.next === null) this.next = G.t + KEEP.hold[0];
    if (G.t < this.next) return;
    const f = G.foes.find((o) => o.band === 'chapel-night' && !o.dead); if (f) { f.onDie(w, 0, 0); this.next = G.t + KEEP.hold[1]; }
  },
  clear(pre) {
    for (let i = G.foes.length - 1; i >= 0; i--) {
      const f = G.foes[i]; if (!String(f.id).startsWith(pre)) continue;
      if (G.player && G.player.target === f) G.player.target = null;
      if (G.boss === f) G.boss = null;
      f.release(); f.dispose(); G.foes.splice(i, 1); const k = G.actors.indexOf(f); if (k >= 0) G.actors.splice(k, 1);
    }
  },
};

/* the way about it for one with walls between it and its mark (world/valefour.js, `via`): in the nave, through the south door,
   round the church inside the yard's ring, out at its gate and its tumbled east, and up the heap onto the wall's top */
{
  const on = (list) => list.map(([a, b]) => { const [x, z] = chapelAt(a, b); return [x, z, Z.groundAt(x, z, H(x, z) + 0.5)]; });
  const up = (list) => list.map(([a, b]) => { const [x, z] = chapelAt(a, b); return [x, z, Z.groundAt(x, z, 1e9)]; });
  const W = { x: P.x, z: P.z, r: 30, at: () => [
    ...on([[-6, 0], [-5.6, -2.4], [-3.2, 1.9], [-3.2, 3.85], [-3.2, 5.3], [-2.4, -2.5], [1.3, -2.8], [3.5, -2.5], [3.6, 1.2], [3.5, 2.8], [1.6, 2], [-0.2, 2.8], [4, 6], [10, 5.6], [10.6, -0.5], [10.6, -7.5], [13.6, 0], [18.5, 0.5], [5.4, -12.6], [6.8, -17.2], [-2, -10], [-9, -7], [-15.2, -5], [-15.6, 2.5], [-10.4, 6.4], [2, 14.2], [10.5, 9.4], [5.6, 10.4]]),
    ...up([[8.4, -6.6], [4.6, -4.6], [2.2, -4], [0.6, -3.85], [-1.7, -3.85]])] };
  place('chapel', W); place('chapel-night', W);
}

/* what the outlaws have left about, there by night as by day: two graves dug out, the earth thrown up beside them and a slab
   lifted off, two spades, and a cart with what they have found so far */
export function dressChapel(scene, out) {
  const M = new Mesher(3590), R = rng('chapelkeep'), at = (a, b, tw = 0, up = 0) => { const [x, z] = chapelAt(a, b); M.at(x, H(x, z) + up, z, P.yaw + tw); return [x, H(x, z), z]; };
  const EARTH = [0x3f3122, 0x4a3a28, 0x362a1d], CLAY = [0x5a452e, 0x4f3d29];
  KEEP.graves.forEach(([a, b, tw], i) => {
    /* the hole: its mouth, black, with the cut turf's lip round it. The land is not cut: nobody can fall into it */
    at(a, b, tw, 0.03); M.ink(0x0b0907, SURF.plain, 0.02).box(0, -0.02, 0, 1.02, 0.02, 0.42, 0, 1);
    M.ink(CLAY[i], SURF.plain, 0.16); for (const s of [-1, 1]) { M.box(0, 0.01, s * 0.47, 1.12, 0.06, 0.09, 0, 0.8); M.box(s * 1.08, 0.01, 0, 0.08, 0.06, 0.5, 0, 0.8); }
    /* the earth, a long heap on the far side of it, in clods */
    for (let k = 0; k < 46; k++) { const u = R.range(-1.05, 1.05), v = R.range(-0.42, 0.42), h = Math.max(0, 0.44 * (1 - Math.abs(v) / 0.46) * (1 - Math.abs(u) / 1.5)); at(a, b, tw); M.ink(R.pick(k % 4 ? EARTH : CLAY), SURF.plain, 0.18).box(u, h * R.range(0.3, 0.9), 1.05 + v, R.range(0.1, 0.24), Math.max(0.06, h * 0.55), R.range(0.09, 0.2), R.range(0, 3), 0.75); }
    { const c = Math.cos(tw), s = Math.sin(tw), [x, y, z] = at(a + 1.05 * s, b + 1.05 * c); Z.box(x, z, 1.05, 0.3, P.yaw + tw, y - 1, y + 0.34); Z.floor(x, z, 1.05, 0.3, P.yaw + tw, y + 0.34); }
    /* its slab, levered up and let lie across the kerb; a spade stood in the heap */
    at(a - 1.75, b + 0.1, tw + 0.35); M.ink(0x827d72, SURF.block, 0.1).box(0, 0.09, 0, 0.4, 0.055, 0.78, 0, 0.96);
    at(a + 0.55, b + 1.0, tw + 0.4, 0.26); M.m.multiply(new THREE.Matrix4().makeRotationZ(0.2 - i * 0.42)); M.ink(0x5b4630, SURF.wood, 0.1).box(0, 0.62, 0, 0.018, 0.55, 0.018, 0, 1).box(0, 1.17, 0, 0.1, 0.02, 0.02, 0, 1); M.ink(0x5d5b57, SURF.plain, 0.06).box(0, 0, 0, 0.1, 0.16, 0.014, 0, 0.8);
    M.m.identity();
  });
  /* the cart, on its two wheels, its shafts on the ground: a bed of boards, low sides, sacks, a ringed cross's broken head
     and a brass candlestick thrown on top */
  { const tw = -0.35, [x, y, z] = at(...KEEP.cart, tw); M.m.multiply(new THREE.Matrix4().makeRotationZ(-0.1));
    M.ink(0x6d5539, SURF.wood, 0.14).box(0, 0.62, 0, 0.85, 0.035, 0.46, 0, 1); for (const s of [-1, 1]) { M.ink(0x5b4630, SURF.wood, 0.14).box(0, 0.76, s * 0.46, 0.85, 0.12, 0.025, 0, 1).box(1.3, 0.56, s * 0.4, 0.62, 0.03, 0.03, 0, 1); M.box(s * 0.85, 0.74, 0, 0.025, 0.1, 0.46, 0, 1);
      for (let k = 0; k < 12; k++) { const a0 = k / 12 * Math.PI * 2, a1 = (k + 1) / 12 * Math.PI * 2, am = (a0 + a1) / 2; M.ink(0x4a3a28, SURF.wood, 0.1); const q = M.m.clone(); M.m.multiply(new THREE.Matrix4().makeTranslation(-0.1 + Math.cos(am) * 0.44, 0.46 + Math.sin(am) * 0.44, s * 0.56)).multiply(new THREE.Matrix4().makeRotationZ(am + Math.PI / 2)); M.box(0, 0, 0, 0.125, 0.035, 0.03, 0, 1); M.m.copy(q); if (k % 2) continue; M.m.multiply(new THREE.Matrix4().makeTranslation(-0.1, 0.46, s * 0.56)).multiply(new THREE.Matrix4().makeRotationZ(a0)); M.box(0.21, 0, 0, 0.21, 0.018, 0.016, 0, 1); M.m.copy(q); } }
    M.ink(0x7d6f55, SURF.cloth, 0.12).box(-0.42, 0.78, 0.1, 0.27, 0.15, 0.24, 0.3, 0.8).box(-0.3, 0.76, -0.24, 0.24, 0.13, 0.17, -0.2, 0.8); M.ink(0x8c867a, SURF.block, 0.1).box(0.3, 0.71, 0.05, 0.3, 0.06, 0.12, 0.5, 1).box(0.3, 0.71, 0.05, 0.12, 0.06, 0.3, 0.5, 1); M.ink(0xa8863c, SURF.plain, 0.06).box(0.62, 0.7, -0.25, 0.16, 0.022, 0.022, 0.7, 1);
    M.m.identity(); Z.box(x, z, 0.88, 0.6, P.yaw + tw, y - 1, y + 0.95); }
  /* the candles: their wax with the rest of it, their flames a mesh of their own that the night shows (`Keep.update`) */
  const F = [];
  for (const [a, b, o, h] of KEEP.candles) { const [x, z] = chapelAt(a, b), sy = H(...chapelAt(P.hx - P.t - 1.2, 0)) + o; M.at(x, sy, z, R.range(0, 3)); M.ink(0xcfc4a4, SURF.plain, 0.08).drum(0, 0, 0, 0.034, 0.028, h, 7, true, 0.9).drum(0, 0, 0, 0.06, 0.045, 0.018, 7, true, 0.9); M.m.identity(); const g = new THREE.SphereGeometry(0.022, 6, 6); g.scale(1, 2.3, 1); g.translate(x, sy + h + 0.055, z); F.push(g); }
  LIGHTS = new THREE.Mesh(mergeGeos(F), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.05, 0.5) })); LIGHTS.name = 'chapel candles'; LIGHTS.visible = false; scene.add(LIGHTS);
  /* and a halo over each cluster of them (fx/fx.js), by night alone */
  HALOS = [[5.75, -0.7, 1.4], [5.8, 0.85, 1.42], [4.95, -1.8, 0.4], [5, 1.95, 0.4]].map(([a, b, o]) => { const [x, z] = chapelAt(a, b); return { x, y: H(...chapelAt(P.hx - P.t - 1.2, 0)) + o, z, lit: 0.55 }; }); out.lamps.push(...HALOS);
  const mesh = M.mesh('chapelkeep'); scene.add(mesh); return mesh;
}
