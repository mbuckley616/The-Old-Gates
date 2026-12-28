// What stands two ways in Hearthwick, by what was said to its stablemaster (Session 3901; game/wick.js has the rules and says when it turns).
//                 as you first come     told to sell                    told to keep
//   the wheel     broken, still         mended with new boards, turning broken, still
//   the paddock   shut on three horses  open on none                    shut on three
//   the rail      the old grey          the old grey                    his collar on its nail, and no horse under it
// The horses themselves are world/wickstable.js. The wheel is built by world/hearthwick.js (`wheel`), which asks `MISSING` what is off it.
import { G } from '../game/ctx.js';
import { town } from '../game/wick.js';
import { Mesher, SURF } from './kit.js';
import { heightAt } from './land.js';

/* what is off the wheel: by the numbers of its floats, the pieces of its rim and its spokes, round from the top toward the south: a gap to be seen from the ford */
export const MISSING = { floats: [1, 7, 12, 13, 14], rim: [13, 14], spokes: [7] };
/* where the grey is tied: the further of the two hitching rails by the inn; and the post beside it his collar hangs on */
export const GREY = { x: 350.25, z: 359.5, yaw: Math.PI / 2 }, NAIL = { x: 348.6, z: 361.35 };

const WOOD = 0x6a4a2e, DARK = 0x49321f, WET = 0x3c3024;
/* a bar of wood from one point to another, seen from every side */
function bar(M, a, b, w, h) {
  const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w, nz = dx / l * w, P = (q, s, u) => [q[0] + nx * s, q[1] + h * u, q[2] + nz * s];
  for (const [s0, u0, s1, u1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) M.quad(P(b, s0, u0), P(a, s0, u0), P(a, s1, u1), P(b, s1, u1));
  M.quad(P(a, -1, -1), P(a, 1, -1), P(a, 1, 1), P(a, -1, 1)); M.quad(P(b, 1, -1), P(b, -1, -1), P(b, -1, 1), P(b, 1, 1));
}
/* one leaf of the field gate, from its hinge to its free end, over the ground as it lies at each */
function leaf(M, [hx, hz], [ex, ez]) {
  const hy = heightAt(hx, hz), ey = heightAt(ex, ez), at = (t, y) => [hx + (ex - hx) * t, hy + (ey - hy) * t + y, hz + (ez - hz) * t];
  M.ink(WOOD, SURF.wood, 0.1); for (const y of [0.28, 0.55, 0.82, 1.12]) bar(M, at(0.02, y), at(0.98, y), 0.024, 0.036);
  bar(M, at(0.04, 0.3), at(0.96, 1.1), 0.018, 0.03);
  for (const t of [0.02, 0.98]) { const p = at(t, 0.16), q = at(t, 1.24); M.box(p[0], (p[1] + q[1]) / 2, p[2], 0.045, (q[1] - p[1]) / 2, 0.045); }
}
/* a working collar, hung up: a long ring of stuffed leather, open at nothing, with the hames down its two sides */
function collar(M, x, y, z) {
  const N = 14, r = 0.045, at = (i) => { const a = i / N * Math.PI * 2; return [x, y - 0.3 + Math.cos(a) * 0.32, z + Math.sin(a) * 0.2 * (1 + 0.25 * -Math.cos(a))]; };
  for (let i = 0; i < N; i++) { const a = at(i), b = at(i + 1); M.ink(0x3a2417, SURF.cloth, 0.08); for (let k = 0; k < 6; k++) { const q = (p, c, j) => { const u = j / 6 * Math.PI * 2, dy = p[1] - (y - 0.3), dz = p[2] - z, l = Math.hypot(dy, dz) || 1; return [p[0] + Math.cos(u) * r * 1.3, p[1] + dy / l * Math.sin(u) * r, p[2] + dz / l * Math.sin(u) * r]; };
    M.quad(q(a, 0, k), q(b, 0, k), q(b, 0, k + 1), q(a, 0, k + 1)); } }
  M.ink(0x7a5a34, SURF.wood, 0.1); for (const s of [-1, 1]) bar(M, [x + 0.075, y - 0.52, z + s * 0.17], [x + 0.075, y - 0.08, z + s * 0.11], 0.018, 0.02);
}

export function twoWays(g, zone, { MILL, PADDOCK, gate }) {
  const mesh = (name, make) => { const M = new Mesher(3901); M.at(0, 0, 0); make(M); const m = M.mesh('hearthwick:' + name); g.add(m); return m; };
  /* the paddock's gate, two leaves of it: `gate` is where the fence leaves off on either side, on its south line */
  const z = PADDOCK.z + PADDOCK.hz, a = [gate[0] - 0.06, z], b = [gate[1] + 0.06, z], mid = (a[0] + b[0]) / 2, half = a[0] - mid, sw = [Math.sin(1.25) * half, Math.cos(1.25) * half];
  const shut = mesh('gate:shut', (M) => { leaf(M, a, [mid + 0.03, z]); leaf(M, b, [mid - 0.03, z]); });
  const ea = [a[0] - sw[1], z + sw[0]], eb = [b[0] + sw[1], z + sw[0]], open = mesh('gate:open', (M) => { leaf(M, a, ea); leaf(M, b, eb); });
  const wall = (p, q) => { const y0 = Math.min(heightAt(...p), heightAt(...q)), y1 = Math.max(heightAt(...p), heightAt(...q)); return zone.wall(p[0], p[1], q[0], q[1], 0.12, y0 - 1, y1 + 1.24); };
  const bars = wall(a, b), swung = [wall(a, ea), wall(b, eb)];
  /* the post by the further rail, its nail, and the collar: it hangs there whoever is under it */
  { const y = heightAt(NAIL.x, NAIL.z); mesh('collar', (M) => { M.ink(DARK, SURF.wood, 0.1).box(NAIL.x, y + 0.95, NAIL.z, 0.07, 1.15, 0.07); M.ink(0x2c2c30).box(NAIL.x + 0.1, y + 1.92, NAIL.z, 0.05, 0.012, 0.012); collar(M, NAIL.x + 0.14, y + 1.93, NAIL.z); }); zone.circle(NAIL.x, NAIL.z, 0.12, y - 1, y + 2.1); }
  /* what came off the wheel: its boards, dark with wet, and a piece of the rim, put by on the mill's forecourt */
  const heap = mesh('wheel:boards', (M) => { const [hx, hz] = [MILL.x + 7.4, MILL.z - 5.6], y = heightAt(hx, hz); for (const [dx, dy, dz, yaw, l] of [[0, 0.04, 0, 0.1, 0.75], [0.08, 0.11, 0.05, 0.35, 0.72], [-0.1, 0.18, -0.06, -0.2, 0.5]]) { M.ink(WET, SURF.wood, 0.14).box(hx + dx, y + dy, hz + dz, l, 0.03, 0.36, yaw); }
    M.ink(0x4a3624, SURF.wood, 0.1); for (let i = 0; i < 3; i++) { const A = (k) => { const t = -0.5 + k * 0.36; return [hx + 0.2 + Math.sin(t) * 1.5, y + 0.27 + 0.02 * k, hz + 1.5 - Math.cos(t) * 1.5]; }; bar(M, A(i), A(i + 1), 0.12, 0.04); } });
  const apply = () => { const t = town(), sold = t === 'sell', W = MILL.wheel; W.mesh.visible = sold; W.broken.visible = !sold; MILL.turning = sold; heap.visible = !sold; shut.visible = !sold; open.visible = sold; bars.dead = sold; for (const s of swung) s.dead = !sold; };
  apply(); G.on('wicktown', apply);
  return { shut, open, heap, apply };
}
