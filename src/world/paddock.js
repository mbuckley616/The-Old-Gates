// A paddock in the Deepwood's southern farmland (Session 3485): a rail fence round level grass, its gate hung open,
// a trough, and three horses in it (actors/horse.js). It is somewhere to see a horse, and nothing else yet: nobody
// keeps it, and it is on no road. It stands 385 m south-east of where Hearthwick will be, 340 m from the road and
// 129 m from the nearest pack's round; the place was found by a script (thrown away) as the most level open ground of
// the south that is all of those. West of it is a tying rail, where the nine coats stand saddled in a row on the
// jump-in `horse-row` and at no other time (the world's flag `horse-row`).
import { rng, smooth } from '../core/util.js';
import { heightAt } from './land.js';
import { Mesher, SURF } from './kit.js';
import { Horses, COAT_IDS } from '../actors/horse.js';
import { flag } from '../game/state.js';

/* the fence's middle and half its size, east and south; the gate is in its south side, `gate` east of the middle and
   `gap` wide; the rail and its nine stand `row` west of the middle, in a line north to south */
export const PADDOCK = { x: 412, z: 748, hx: 19, hz: 13, gate: -6, gap: 3.2, post: 1.3, rails: [0.5, 0.95], row: -33, pitch: 2.3 };
const P = PADDOCK;
/* no tree in it or by it, nor by the rail */
export const paddockClear = (x, z) => { const dx = x - P.x, dz = z - P.z; return Math.abs(dx) > 70 || Math.abs(dz) > 50 ? 1 : smooth(0, 9, Math.max(Math.abs(dx + 9) - P.hx - 11, Math.abs(dz) - P.hz - 3)); };
const rowAt = (i) => [P.x + P.row, P.z + (i - 4) * P.pitch];

function* build(g, zone) {
  const M = new Mesher(3485), R = rng('paddock'), WOOD = 0x6f5a42, WOOD2 = 0x5e4a36, GREY = 0x857a6a;
  M.at(0, 0, 0, 0);
  /* a run of fence from a to b: posts a stride apart, two rails between them, each rail a board that follows the ground */
  const post = (x, z, h = P.post, r = 0.075) => { const y = heightAt(x, z); M.ink(R.pick([WOOD, WOOD2, GREY]), SURF.wood, 0.1).box(x, y + h / 2 - 0.1, z, r, h / 2 + 0.1, r, R.range(-0.2, 0.2)); M.box(x, y + h + 0.012, z, r * 0.8, 0.012, r * 0.8); };
  const board = (ax, ay, az, bx, by, bz, hw = 0.05, th = 0.022) => { const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), nx = -dz / l * th, nz = dx / l * th; M.ink(R.pick([WOOD, WOOD2, GREY]), SURF.wood, 0.1);
    const q = (x, y, z, s, t) => [x + nx * s, y + t * hw, z + nz * s], a = [q(ax, ay, az, -1, -1), q(ax, ay, az, 1, -1), q(ax, ay, az, 1, 1), q(ax, ay, az, -1, 1)], b = [q(bx, by, bz, -1, -1), q(bx, by, bz, 1, -1), q(bx, by, bz, 1, 1), q(bx, by, bz, -1, 1)];
    for (let k = 0; k < 4; k++) { const k1 = (k + 1) % 4; M.quad(a[k1], a[k], b[k], b[k1]); } M.quad(a[0], a[1], a[2], a[3]); M.quad(b[1], b[0], b[3], b[2]); };
  const run = (ax, az, bx, bz, solid = true) => {
    const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 2.7));
    for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; post(x, z);
      if (i < n) { const x1 = ax + (bx - ax) * (i + 1) / n, z1 = az + (bz - az) * (i + 1) / n; for (const h of P.rails) board(x, heightAt(x, z) + h + R.range(-0.02, 0.02), z, x1, heightAt(x1, z1) + h + R.range(-0.02, 0.02), z1); } }
    if (solid) { const y = (heightAt(ax, az) + heightAt(bx, bz)) / 2; zone.wall(ax, az, bx, bz, 0.22, y - 2, y + P.rails[1] + 0.12); }
  };
  const x0 = P.x - P.hx, x1 = P.x + P.hx, z0 = P.z - P.hz, z1 = P.z + P.hz, ga = P.x + P.gate - P.gap / 2, gb = P.x + P.gate + P.gap / 2;
  run(x0, z0, x1, z0); run(x1, z0, x1, z1); run(x0, z0, x0, z1); run(x0, z1, ga, z1); run(gb, z1, x1, z1);
  /* the gate: five bars and a brace, hung on the east post and swung in, wide open */
  { const a = 2.05, c = Math.cos(a), s = Math.sin(a), L = P.gap - 0.15, ex = gb - c * L, ez = z1 - s * L, y0 = heightAt(gb, z1), y1 = heightAt(ex, ez);
    for (const h of [0.28, 0.5, 0.72, 0.94, 1.16]) board(gb, y0 + h, z1, ex, y1 + h, ez, 0.035, 0.02);
    board(gb, y0 + 0.28, z1, ex, y1 + 1.16, ez, 0.03, 0.03); M.ink(WOOD2, SURF.wood, 0.1).box(ex, y1 + 0.72, ez, 0.04, 0.5, 0.04); M.box((gb + ex) / 2, (y0 + y1) / 2 + 0.72, (z1 + ez) / 2, 0.035, 0.48, 0.035);
    zone.wall(gb, z1, ex, ez, 0.16, y0 - 2, y0 + 1.25); }
  /* the trough, inside the north fence: a long box of planks on two feet, water in it */
  { const tx = P.x + 8, tz = z0 + 1.5, y = heightAt(tx, tz);
    M.ink(WOOD2, SURF.wood, 0.1).box(tx - 0.8, y + 0.1, tz, 0.07, 0.14, 0.3).box(tx + 0.8, y + 0.1, tz, 0.07, 0.14, 0.3);
    M.ink(WOOD, SURF.wood, 0.1).box(tx, y + 0.27, tz, 1.15, 0.03, 0.3).box(tx, y + 0.46, tz - 0.29, 1.15, 0.19, 0.03).box(tx, y + 0.46, tz + 0.29, 1.15, 0.19, 0.03).box(tx - 1.13, y + 0.46, tz, 0.03, 0.19, 0.3).box(tx + 1.13, y + 0.46, tz, 0.03, 0.19, 0.3);
    M.ink(0x2c3a3a, SURF.plain, 0.02).quad([tx - 1.1, y + 0.58, tz + 0.26], [tx + 1.1, y + 0.58, tz + 0.26], [tx + 1.1, y + 0.58, tz - 0.26], [tx - 1.1, y + 0.58, tz - 0.26]);
    zone.box(tx, tz, 1.16, 0.32, 0, y - 1, y + 0.66); }
  /* the tying rail west of the paddock: a rail on posts, breast high to a horse; they stand west of it and face it */
  { const x = P.x + P.row + 1.75, za = P.z - 4.6 * P.pitch, zb = P.z + 4.6 * P.pitch, n = 5;
    for (let i = 0; i <= n; i++) { const z = za + (zb - za) * i / n; post(x, z, 1.12, 0.07); if (i < n) { const zn = za + (zb - za) * (i + 1) / n; board(x, heightAt(x, z) + 1.05, z, x, heightAt(x, zn) + 1.05, zn, 0.045, 0.045); } }
    const y = heightAt(x, P.z); zone.wall(x, za, x, zb, 0.18, y - 2, y + 1.2); }
  g.add(M.mesh('deepwood:paddock'));
  // ---- the three who live here: one at the grass, one that walks the fence, one that comes to see who it is
  const keep = { box: [P.x, P.z, P.hx, P.hz, 0] }, add = (o) => { const h = Horses.add({ zone: 'deepwood', ...o }); g.add(h.root); return h; };
  yield; const three = [add({ id: 'paddock:0', keep, x: P.x + 5, z: P.z - 3, yaw: 2.2, coat: 'chestnut', habit: 'graze' }), ((yield), add({ id: 'paddock:1', keep, x: P.x + 14, z: P.z - 9, yaw: 1.5, coat: 'grey', habit: 'fence' })), ((yield), add({ id: 'paddock:2', keep, x: P.x - 9, z: P.z + 2, yaw: 0.4, coat: 'bay', habit: 'curious' }))];
  /* and the nine at the rail, saddled, each in a standing of its own, a little turned so that each shows its side */
  const row = []; for (const [i, c] of COAT_IDS.entries()) { yield; const [x, z] = rowAt(i), yaw = -Math.PI / 2 - 0.5; row.push(add({ id: 'paddock:row:' + i, keep: { box: [x, z, 0.5, 0.5, yaw] }, x, z, yaw, coat: c, tack: true, when: () => !!flag('horse-row') })); }
  return { three, row };
}

/* the Deepwood's definition, with the paddock in it (world/deepwood.js calls this once) */
export function paddock(def) {
  const build0 = def.build, forest0 = def.forest, swept0 = def.flora && def.flora.swept;
  def.build = function* (g, zone) { const out = yield* build0(g, zone); yield; out.paddock = yield* build(g, zone); return out; };
  def.forest = (x, z, h) => forest0(x, z, h) * paddockClear(x, z);
  /* and no lone tree or bush in it: to what scatters them it is the middle of somewhere lived in (render/flora.js, `town`) */
  if (def.flora) { const town0 = def.flora.town; def.flora.town = (x, z) => (Math.abs(x - P.x + 9) < P.hx + 16 && Math.abs(z - P.z) < P.hz + 7 ? 0 : town0 ? town0(x, z) : 1e9); }
  /* nor strewn rock in the grass */
  if (def.flora) def.flora.swept = (x, z) => (swept0 && swept0(x, z)) || (Math.abs(x - P.x + 9) < P.hx + 14 && Math.abs(z - P.z) < P.hz + 5);
  return def;
}
