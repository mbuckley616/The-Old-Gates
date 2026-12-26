/* global THREE */
// A course of four things to cross, for trying a power on each action (Session 3682; game/mixed.js): a gap between two
// decks, a ledge, seventy metres of the bay with a long slope down onto it, and a wall that stands in the water. On the
// practice field's own test link alone (`?jump=schools-mix`): it is built the first time that link is opened, and
// anywhere else none of it is drawn, solid or stood on. A test's furniture, to be moved or thrown away freely.
import { G } from '../game/ctx.js';
import { heightAt } from './land.js';
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';

/* all of it along x = X, going north (z falls). `up` and `down` are slopes: [z at the foot, z at the top] */
const X = 600, W = 5;
export const COURSE = { x: X, w: W, start: [600, 604, 0], up: [598, 586], deck: { z0: 586, z1: 578, y: 5.6 }, gap: [578, 564], deckB: { z0: 564, z1: 554, y: 5.6 }, tower: { z0: 554, z1: 546, y: 14 }, down: [523, 546], foot: -0.35,
  wall: { z: 452, half: 30, thick: 0.9, y: 15 }, goal: { z: 432, r: 7, y: 0.8 }, slab: { x: 605.2, z: 600.4 } };

let group = null, on = false; const solids = [];
function build() {
  const C = COURSE, Z = Zones.vale, M = new Mesher(3682), STONE = 0x9a917e, PALE = 0xb4aa92, WOOD = 0x6b563f, inn = () => on;
  const solid = (s) => { solids.push(s); return s; }, floor = (x, z, hx, hz, y) => { Z.floor(x, z, hx, hz, 0, y).in = inn; };
  const block = (z0, z1, y, half = W) => { const z = (z0 + z1) / 2, hz = Math.abs(z0 - z1) / 2, lo = Math.min(heightAt(X, z0), heightAt(X, z1), heightAt(X - half, z), heightAt(X + half, z)) - 2.5; M.at(X, 0, z).ink(STONE, SURF.stone, 0.05).box(0, (lo + y - 0.3) / 2, 0, half, (y - 0.3 - lo) / 2, hz).ink(PALE, SURF.stone, 0.05).box(0, y - 0.15, 0, half + 0.12, 0.15, hz + 0.12); solid(Z.box(X, z, half, hz, 0, lo, y - 0.02)); floor(X, z, half + 0.12, hz + 0.12, y); };
  /* a slope: its top and sides, a floor that falls with it, and what is under it solid in slices, so that nobody walks in from the side */
  const slope = (zf, zt, yf, yt) => {
    const at = (z) => yf + (yt - yf) * (z - zf) / (zt - zf), lo = Math.min(yf, heightAt(X, zf), heightAt(X, zt)) - 9, p = (x, y, z) => [x, y, z], s = zt < zf ? 1 : -1; M.at(X, 0, 0).ink(PALE, SURF.stone, 0.05);
    const a = p(-W, yf, zf), b = p(W, yf, zf), c = p(W, yt, zt), d = p(-W, yt, zt); if (s > 0) M.quad(a, b, c, d); else M.quad(b, a, d, c);
    M.ink(STONE, SURF.stone, 0.05); const L = [p(-W, lo, zt), p(-W, lo, zf), p(-W, yf, zf), p(-W, yt, zt)], R = [p(W, lo, zf), p(W, lo, zt), p(W, yt, zt), p(W, yf, zf)]; if (s > 0) { M.quad(...L); M.quad(...R); } else { M.quad(L[1], L[0], L[3], L[2]); M.quad(R[1], R[0], R[3], R[2]); }
    M.quad(...(s > 0 ? [p(-W, lo, zf), p(W, lo, zf), b, a] : [p(W, lo, zf), p(-W, lo, zf), a, b]));
    const n = Math.ceil(Math.abs(zt - zf) / 0.6), h = (zt - zf) / n; for (let i = 0; i < n; i++) solid(Z.box(X, zf + h * (i + 0.5), W, Math.abs(h) / 2, 0, lo, at(zf + h * i) - 0.05));
    const zm = (zf + zt) / 2; floor(X, zm, W, Math.abs(zt - zf) / 2 + 0.02, (lx, lz) => at(zm + lz));
  };
  slope(C.up[0], C.up[1], heightAt(X, C.up[0]) - 0.05, C.deck.y); block(C.deck.z0, C.deck.z1, C.deck.y); block(C.deckB.z0, C.deckB.z1, C.deckB.y); block(C.tower.z0, C.tower.z1, C.tower.y); slope(C.down[0], C.down[1], C.foot, C.tower.y);
  /* the wall in the water, with its buttresses, on the bay's bed */
  { const w = C.wall, lo = heightAt(X, w.z) - 2; M.at(X, 0, w.z).ink(STONE, SURF.stone, 0.05).box(0, (lo + w.y) / 2, 0, w.half, (w.y - lo) / 2, w.thick).ink(PALE, SURF.stone, 0.05).box(0, w.y + 0.2, 0, w.half + 0.2, 0.2, w.thick + 0.25); solid(Z.box(X, w.z, w.half, w.thick, 0, lo, w.y + 0.38)); floor(X, w.z, w.half + 0.2, w.thick + 0.25, w.y + 0.4);
    M.ink(STONE, SURF.stone, 0.05); for (let i = -2; i <= 2; i++) { const x = i * 14; M.box(x, (lo + 9) / 2, w.thick + 0.6, 1.1, (9 - lo) / 2, 0.6); solid(Z.box(X + x, w.z + w.thick + 0.6, 1.1, 0.6, 0, lo, 9)); } }
  /* where it ends: a round stage in the water, and a banner on it */
  { const g = C.goal, lo = heightAt(X, g.z) - 1; M.at(X, 0, g.z).ink(PALE, SURF.stone, 0.05).drum(0, lo, 0, g.r + 0.3, g.r, g.y - lo, 20); solid(Z.circle(X, g.z, g.r - 0.05, lo, g.y - 0.02)); const f = Z.floor(X, g.z, g.r, g.r, 0, g.y); f.in = (x, z) => on && x * x + z * z < g.r * g.r;
    M.ink(WOOD, SURF.wood, 0.08).drum(0, g.y, -3, 0.12, 0.09, 6, 8); solid(Z.circle(X, g.z - 3, 0.2, lo, g.y + 6)); M.ink(0x7a1f10, SURF.cloth, 0.05).cloth([0.1, g.y + 5.8, -3], [2.3, g.y + 5.8, -3], [2.3, g.y + 3.4, -3], [0.1, g.y + 3.4, -3]); }
  /* the slab the page is opened from */
  { const s = C.slab, y = heightAt(s.x, s.z); M.at(s.x, y, s.z, -0.5).ink(STONE, SURF.stone, 0.05).box(0, 0.45, 0, 0.55, 0.65, 0.35).ink(PALE, SURF.stone, 0.04).box(0, 1.16, 0, 0.68, 0.08, 0.46); solid(Z.box(s.x, s.z, 0.68, 0.46, -0.5, y - 1, y + 1.24)); }
  group = new THREE.Group(); group.name = 'mixcourse'; group.add(M.mesh('mixcourse')); G.scene.add(group);
}
export const Course = {
  get on() { return on; },
  show(v) { if (v === on) return; if (v && !group) build(); on = v; if (group) group.visible = v; for (const s of solids) s.dead = !v; },
  update() { if (group) group.visible = on && G.zone === 'vale'; },
};
