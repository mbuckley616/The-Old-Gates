// Which piece plays in Hearthwick (Session 3523; core/town-scores.js is what they are, core/wood.js plays them).
// The Deepwood chooses its music by where you stand (game/woodmusic.js); the town is a place inside the road's band
// with four pieces of its own, chosen by where you stand and by the hour:
//
//   wick-day    in the town, from first light (5.5) until 17
//   wick-eve    in the town, out of doors, from 17 until 21.5
//   wick-inn    inside the inn in those same hours: the same players at the same bar of the same tune, close
//   wick-late   in the town from 21.5 until first light, indoors or out: nearly nothing
//
// The town is a circle about the middle of its street, the one its name is shown in (def.names, set by
// world/hearthwick.js as it builds; that file is read here and not changed). Its edge is not a line: the town's
// music is taken up `IN` metres inside the circle's rim and given back `OUT` metres outside it, so that one who
// stands at the edge, or fights across it, does not hear the two turn over and over. The change itself is the
// conductor's slow one. The inn is its footprint on the ground floor, read from the frame the town keeps for it
// (AT.inn), half a metre in from its walls and under its ceiling, so that the yard, the doorstep and the roof are
// the street.

import { G } from './ctx.js';
import { WICK, AT } from '../world/hearthwick.js';

export const TOWNMUSIC = { in: 18, out: 6, eve: 17, late: 21.5, dawn: 5.5, wall: 0.5, ceil: 2.8 };
let inside = false, ring = null, frame = null;

/* the inn's own frame, worked out once from what the town kept: its middle, its two axes, its half sizes, its floor */
function innFrame() {
  const I = AT.inn; if (!I || !I.P) return null;
  if (frame && frame.I === I) return frame;
  const o = I.P(0, 0), a = I.P(1, 0), b = I.P(0, 1), ux = [a[0] - o[0], a[1] - o[1]], uz = [b[0] - o[0], b[1] - o[1]];
  const loc = (x, z) => [(x - o[0]) * ux[0] + (z - o[1]) * ux[1], (x - o[0]) * uz[0] + (z - o[1]) * uz[1]];
  /* the door stands 2.2 m out from the front wall and the yard 2.2 m out from the end wall: the walls are that far in */
  return (frame = { I, loc, w: Math.abs(loc(I.yard[0], I.yard[1])[0]) - 2.2, d: Math.abs(loc(I.door[0], I.door[1])[1]) - 2.2, F: I.F });
}
export function inInn(x, y, z) {
  const f = innFrame(); if (!f) return false;
  const [lx, lz] = f.loc(x, z), m = TOWNMUSIC.wall;
  return Math.abs(lx) < f.w - m && Math.abs(lz) < f.d - m && y > f.F - 0.6 && y < f.F + TOWNMUSIC.ceil;
}
/* the town's piece at this place and hour, or null outside it */
export function wickMood(x, z, y, hour, names) {
  if (!ring) { const n = (names || []).find((r) => r[3] === WICK.name); ring = n ? [n[0], n[1], n[2]] : [WICK.x + 30, WICK.z, 115]; }
  const r = Math.hypot(x - ring[0], z - ring[1]), T = TOWNMUSIC;
  inside = inside ? r < ring[2] + T.out : r < ring[2] - T.in;
  if (!inside) return null;
  const h = ((hour % 24) + 24) % 24;
  if (h >= T.late || h < T.dawn) return 'wick-late';
  if (h < T.eve) return 'wick-day';
  return inInn(x, y, z) ? 'wick-inn' : 'wick-eve';
}
/* laid over a region's own choice: the town's where the town is, the region's everywhere else */
export function townMusic(def) {
  const base = def.music;
  def.music = (x, z) => wickMood(x, z, G.player ? G.player.pos.y : 0, G.sky ? G.sky.hour : 12, def.names) || (base ? base(x, z) : 'vale');
}
