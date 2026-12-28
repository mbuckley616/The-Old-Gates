// Two things to jump on a horse, on the verge of the Deepwood road east of Hearthwick (Session 3517; game/ride.js):
// a rail on two posts, 0.9 m, and a fallen trunk, half that. They stand off the road, where nothing that walks it
// goes (and west of the round the road's outlaws keep, which ends at x 520), a short canter ahead of the jump-in `ride`; the third thing to jump or ford is the brook at Hearthwick's
// ford, which was there already. A test's furniture: nobody's field, and moved or taken away freely.
import { heightAt } from './land.js';
import { Mesher, SURF } from './kit.js';

/* `rail` and `log`: where each lies (its middle), which way it runs (`yaw`: along x at 0), half its length, how tall */
export const COURSE = { rail: { x: 452, z: 407, yaw: Math.PI / 2, half: 2.3, h: 0.9 }, log: { x: 433, z: 406, yaw: Math.PI / 2 + 0.18, half: 2.6, h: 0.5 } };

function build(g, zone) {
  const M = new Mesher(3517), WOOD = 0x6f5a42, WOOD2 = 0x5e4a36, BARK = 0x4a3a2a, CUT = 0xb89a68;
  /* the rail: two posts and two bars, the top one what is jumped */
  { const r = COURSE.rail, c = Math.cos(r.yaw), s = Math.sin(r.yaw), ax = r.x - c * r.half, az = r.z + s * r.half, bx = r.x + c * r.half, bz = r.z - s * r.half, y = heightAt(r.x, r.z);
    for (const [x, z] of [[ax, az], [bx, bz]]) { const py = heightAt(x, z); M.at(x, py, z, r.yaw).ink(WOOD2, SURF.wood, 0.1).box(0, r.h / 2 + 0.05, 0, 0.08, r.h / 2 + 0.15, 0.08); }
    M.at(r.x, y, r.z, r.yaw).ink(WOOD, SURF.wood, 0.1).box(0, r.h - 0.06, 0, r.half, 0.055, 0.045).box(0, r.h * 0.5, 0, r.half, 0.045, 0.04);
    zone.wall(ax, az, bx, bz, 0.2, y - 2, y + r.h); }
  /* the trunk: six-sided, lying, a cut end and a broken one */
  { const l = COURSE.log, y = heightAt(l.x, l.z), rad = l.h / 2, n = 7; M.at(l.x, y, l.z, l.yaw);
    const ring = (x, k) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [x, rad * 0.94 + Math.sin(a) * rad * k, Math.cos(a) * rad * k]; });
    const a = ring(-l.half, 1.04), b = ring(0, 1), c = ring(l.half, 0.9);
    M.ink(BARK, SURF.wood, 0.14); for (const [p, q] of [[a, b], [b, c]]) for (let i = 0; i < n; i++) { const i1 = (i + 1) % n; M.quad(p[i1], p[i], q[i], q[i1]); }
    M.ink(CUT, SURF.wood, 0.08); for (let i = 1; i < n - 1; i++) { M.quad(a[0], a[i], a[i + 1], a[i + 1]); M.quad(c[0], c[i + 1], c[i], c[i]); }
    const cs = Math.cos(l.yaw), sn = Math.sin(l.yaw); zone.wall(l.x - cs * l.half, l.z + sn * l.half, l.x + cs * l.half, l.z - sn * l.half, l.h * 0.9, y - 2, y + l.h); }
  g.add(M.mesh('deepwood:ridecourse'));
}

/* the Deepwood's definition, with the two in it (world/deepwood.js calls this once): built, and no strewn rock, lone
   tree or bush on their ground */
export function rideCourse(def) {
  const build0 = def.build, swept0 = def.flora && def.flora.swept, town0 = def.flora && def.flora.town;
  const by = (x, z, r) => Object.values(COURSE).some((o) => Math.hypot(x - o.x, z - o.z) < r);
  def.build = function* (g, zone) { const out = yield* build0(g, zone); yield; build(g, zone); return out; };
  if (def.flora) { def.flora.swept = (x, z) => (swept0 && swept0(x, z)) || by(x, z, 9); def.flora.town = (x, z) => (by(x, z, 11) ? 0 : town0 ? town0(x, z) : 1e9); }
  return def;
}
