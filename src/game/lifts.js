// Rising air (backlog 1.14 and 2.5; Session 3360). His answer of 8 Dec 2026: the glide "never climbs on its own: height
// is earned on foot and spent as distance, and lift comes from the world or from the player (an updraft, warm air over a
// fire)". A lift is a column of rising air that stands in one place. A glider inside it is carried up, and nobody else
// is: one who is not gliding falls through it as through any air. The glide costs in it what it costs anywhere, so a
// climb is paid for in magicka, and what is left at the top is the distance it buys.
//   A column is at its full pace across `core` of its radius and nothing at its edge, and dies away over the last
//   `fade` metres under its top, where a glider hangs. A glide turns no tighter than about 9 m (GLIDE.bank at
//   GLIDE.speed, actors/player.js) and half as wide again with sprint held, so staying in one is a turn begun near its
//   middle and held: a column's core is wide enough for that circle and not for the faster one.
// Where they stand: `LIFTS`, each in one region's outdoors, its foot on the ground under its middle. One so far, a
// stand-in for the places builder to move or multiply: this lane made the rule, not the place. What is seen of one
// (`Lifts.update`: pale motes going up) is a stand-in too. Every number is a first guess.
import { G } from './ctx.js';
import * as Land from '../world/land.js';
import { smooth } from '../core/util.js';

export const LIFT = { rise: 8, core: 0.8, fade: 15, see: 320, motes: 16, hear: 4 };
export const LIFTS = [
  /* on the farmland at the foot of the Deepwood's scarp, 45 m out from where the gorge of its falls opens: its top is
     25 m over the scarp's rim, so the upland, the falls' lip and the shelf behind the water are all a glide away */
  { id: 'dw-scarp', zone: 'deepwood', x: 215, z: 105, r: 18, tall: 112 }, /* 18 m: his "potentially a smaller radius" of 22 Dec 2026, from 24 (Session 3365) */
];

// the foot of a column, asked once its region is the one loaded (the land answers for that region alone)
function foot(l) { if (l.base === undefined && G.region === l.zone) l.base = Land.heightAt(l.x, l.z); return l.base; }
// how fast the air at a place is going up, metres a second: 0 anywhere but inside a column
export function liftAt(zone, x, y, z) {
  let best = 0;
  for (const l of LIFTS) {
    if (l.zone !== zone) continue;
    const d = Math.hypot(x - l.x, z - l.z); if (d >= l.r) continue;
    const base = foot(l); if (base === undefined || y < base - 2 || y > base + l.tall) continue;
    const v = LIFT.rise * (1 - smooth(l.r * LIFT.core, l.r, d)) * (1 - smooth(base + l.tall - LIFT.fade, base + l.tall, y));
    if (v > best) best = v;
  }
  return best;
}

/* how much of a column is heard from a place, 0 to 1 (his note of 22 Dec 2026: "There is no sound effect here"; the bed
   is `lift` in core/audio.js, mixed in game/play.js): all of it inside one, six tenths at its edge, and gone at
   `hear` times its radius. A first guess that nobody has heard */
export function liftHeard(zone, x, y, z) {
  let best = 0;
  for (const l of LIFTS) {
    if (l.zone !== zone) continue;
    const base = foot(l); if (base === undefined || y < base - 10 || y > base + l.tall + 20) continue;
    const d = Math.hypot(x - l.x, z - l.z), v = d < l.r ? 1 - 0.4 * smooth(l.r * LIFT.core, l.r, d) : 0.6 * (1 - smooth(l.r, l.r * LIFT.hear, d));
    if (v > best) best = v;
  }
  return best;
}

let acc = 0;
export const Lifts = {
  list: LIFTS, at: liftAt,
  // what is seen: motes carried up and round, drawn in the particles the game has (no draw call of its own)
  update(dt, cam, fx) {
    if (!fx || G.noDraw || dt <= 0) return;
    acc = Math.min(acc + dt, 0.1); let ticks = 0; while (acc > 1 / 30) { acc -= 1 / 30; ticks++; }
    for (const l of LIFTS) {
      if (l.zone !== G.zone) continue;
      const cp = cam.position, far = Math.hypot(cp.x - l.x, cp.z - l.z); if (far > LIFT.see) continue;
      const base = foot(l); if (base === undefined) continue;
      /* fewer from far off: the particles are shared with everything else in the air */
      for (let k = Math.round(ticks * LIFT.motes * (far < 140 ? 1 : 0.5)); k > 0; k--) {
        const a = Math.random() * 6.2832, d = l.r * 0.92 * Math.sqrt(Math.random()), y = base + 0.3 + Math.random() ** 1.7 * (l.tall - 8), s = Math.sin(a), c = Math.cos(a);
        const up = LIFT.rise * (0.55 + 0.45 * (1 - d / l.r)), round = 2.2 + 2 * d / l.r;
        /* one in four is a wisp, large and faint, so the column shows from across a field; the rest are motes, thickest
           low down, where one who walks up to it is looking */
        if (k % 4 === 0) fx.soft.emit(l.x + c * d, y, l.z + s * d, -s * round, up * 0.8, c * round, 2.4 + Math.random(), 1.6, 1.0, 1.0, 0.96, 0.1, 0, 0.1, 1.1);
        else fx.soft.emit(l.x + c * d, y, l.z + s * d, -s * round, up, c * round, 1.5 + Math.random() * 0.9, 0.16 + Math.random() * 0.16, 1.0, 1.0, 0.92, 0.7, 0, 0.1);
      }
    }
  },
};
G.Lifts = Lifts;
