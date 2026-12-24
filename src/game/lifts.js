// Rising air (backlog 1.14 and 2.5; Session 3360). His answer of 8 Dec 2026: the glide "never climbs on its own: height
// is earned on foot and spent as distance, and lift comes from the world or from the player (an updraft, warm air over a
// fire)". A lift is a column of rising air that stands in one place. A glider inside it is carried up, and nobody else
// is: one who is not gliding falls through it as through any air. The glide costs in it what it costs anywhere, so a
// climb is paid for in magicka, and what is left at the top is the distance it buys.
//   A column is at its full pace across `core` of its radius and nothing at its edge, and dies away over the last
//   `fade` metres under its top, where a glider hangs. A glide turns no tighter than about 9 m (GLIDE.bank at
//   GLIDE.speed, actors/player.js) and half as wide again with sprint held, so staying in one is a turn begun near its
//   middle and held: a column's core is wide enough for that circle and not for the faster one.
// Where they stand: `LIFTS`, each in one region's outdoors, its foot on the ground under its middle, or at its `floor`
// where that is higher (the sea's top; a rock's). Their places, and what each takes you to, are world/updraft.js's
// (Session 3395). What is seen of one is `Lifts.update` and fx/updraft.js (Session 3388). Every number is a first guess.
import { G } from './ctx.js';
import * as Land from '../world/land.js';
import { smooth } from '../core/util.js';
import { U } from '../render/shared.js';
import { buildDraft, lightDraft } from '../fx/updraft.js';
import { FOOT, COLUMNS } from '../world/updraft.js';
import { GATE_LIFTS } from '../world/gatewind.js';   /* the Old Gate's hall: columns in a room, each with its `base` given (Session 3490) */

export const LIFT = { rise: 8, core: 0.8, fade: 15, see: 320, near: 110, motes: 10, hear: 4 };
export const LIFTS = [
  /* the Deepwood's route up its scarp, east of the brook's fall (world/updraft.js; Session 3395): the stand-in of Session
     3360, which stood on the farmland 45 m out from the fall's gorge, moved to the scarp's foot there and cut to the
     height the route wants. 18 m: his "potentially a smaller radius" of 22 Dec 2026, from 24 (Session 3365) */
  FOOT,
  /* the three in the Old Gate's hall (world/gatewind.js; Session 3490). A room's column is `room`: its foot is its own `base`, and what is seen of it is its room's to draw */
  ...GATE_LIFTS,
  /* and the columns that were given places with it: the one over the spur's top, and the vale's, in the shallows off
     its south shore. A column with a `floor` begins there where the ground under it is lower */
  ...COLUMNS,
];

// the foot of a column, asked once its region is the one loaded (the land answers for that region alone)
function foot(l) { if (l.base === undefined && G.region === l.zone) { const g = Land.heightAt(l.x, l.z); l.base = l.floor === undefined ? g : Math.max(g, l.floor); l.air = l.base > g + 1; } return l.base; }
// how fast the air at a place is going up, metres a second: 0 anywhere but inside a column
export function liftAt(zone, x, y, z) {
  let best = 0;
  for (const l of LIFTS) {
    if (l.zone !== zone) continue;
    const d = Math.hypot(x - l.x, z - l.z); if (d >= l.r) continue;
    const base = foot(l); if (base === undefined || y < base - 2 || y > base + l.tall) continue;
    const v = (l.rise || LIFT.rise) * (1 - smooth(l.r * (l.core || LIFT.core), l.r, d)) * (1 - smooth(base + l.tall - LIFT.fade, base + l.tall, y));
    if (v > best) best = v;
  }
  return best;
}

/* A column with `hold` draws what it lifts toward its middle (Session 3490; the Old Gate's, world/gatewind.js): `hold`
   metres a second a second at its edge and nothing near its middle. A glide turns no tighter than 9 m and a hall has
   no room for a column twice that wide, so a turn held anywhere in one of these is brought round its middle; flown
   straight, a glider still leaves it. Only a glider that is being lifted is asked (actors/player.js) */
export function liftHold(zone, pos, vel, dt) {
  for (const l of LIFTS) {
    if (!l.hold || l.zone !== zone) continue;
    const dx = pos.x - l.x, dz = pos.z - l.z, d = Math.hypot(dx, dz); if (d >= l.r || d < 0.01) continue;
    const base = foot(l); if (base === undefined || pos.y < base - 2 || pos.y > base + l.tall) continue;
    const a = l.hold * smooth(l.r * 0.2, l.r * 0.75, d) * dt / d; vel.x -= dx * a; vel.z -= dz * a; return;
  }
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
const drafts = {};   // the mesh of each column that has been seen, by its id (fx/updraft.js)
export const Lifts = {
  list: LIFTS, at: liftAt,
  /* what is seen (Session 3388, after his *Not right* of 22 Dec 2026 on the pale motes that stood in: "almost like a
     gentle tornado rather than a series of particles", the motes "too big" and "flat", "the ground below it is plain"):
     a slow whirl of thin streaks, leaves and dust in one mesh a column (fx/updraft.js), the grass under it leaning round
     the ring (`uLift`), and here the fine stuff in the particles the game has: specks of dust and seed going up and
     round, each a few centimetres */
  update(dt, cam, fx) {
    const cp = cam.position, ring = U.uLift.value; ring.w = 0; let near = Infinity;
    for (let n = 0; n < LIFTS.length; n++) {
      const l = LIFTS[n], far = Math.hypot(cp.x - l.x, cp.z - l.z), on = l.zone === G.zone && far <= LIFT.see && foot(l) !== undefined;
      if (on && far < near && !l.air) { near = far; ring.set(l.x, l.z, l.r, 1); }   /* no ring in the grass under one that begins in the air */
      let m = drafts[l.id];
      if (on && !m && !l.room && !G.noDraw && G.scene) { m = drafts[l.id] = buildDraft(l, n); G.scene.add(m); }
      if (m) { m.visible = on; if (on && !G.noDraw) lightDraft(m, G.renderer); }
    }
    if (!fx || G.noDraw || dt <= 0) return;
    acc = Math.min(acc + dt, 0.1); let ticks = 0; while (acc > 1 / 30) { acc -= 1 / 30; ticks++; }
    for (const l of LIFTS) {
      if (l.zone !== G.zone || l.room) continue;
      /* specks are under a pixel from further off than this, and the particles are shared with everything else in the air */
      const far = Math.hypot(cp.x - l.x, cp.z - l.z); if (far > LIFT.near) continue;
      const base = foot(l); if (base === undefined) continue;
      for (let k = ticks * LIFT.motes; k > 0; k--) {
        const a = Math.random() * 6.2832, d = l.r * (0.15 + 0.8 * Math.sqrt(Math.random())), s = Math.sin(a), c = Math.cos(a);
        const up = LIFT.rise * (0.55 + 0.45 * (1 - d / l.r)), round = 2.2 + 2 * d / l.r;
        /* specks, thickest low down, where one who walks up to it is looking */
        fx.soft.emit(l.x + c * d, base + 0.4 + Math.random() ** 1.9 * (l.tall - 12), l.z + s * d, -s * round, up, c * round, 1.6 + Math.random() * 1.2, 0.035 + Math.random() * 0.04, 1.0, 0.98, 0.9, 0.55, 0, 0.1);
      }
    }
  },
};
G.Lifts = Lifts;
