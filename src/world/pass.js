// The pass between the vale and the Deepwood road (Session 3337).
/* His *Not right* on the crossing (21 Dec 2026): "It's a pretty ugly transition right now. We need to make this look
   more like a 'pass' where it clearly feels like a transition area." The road went out of the vale over an open grassy
   saddle 250 m wide with one slope beside it, and the fade came in the middle of a field. Now the road climbs into a
   defile: rock walls 30 to 60 m high stand close on both sides of it, its floor rises to a crest where the two regions
   meet, and two tall stones stand either side of the road at the crest, so the moment the screen goes dark is the
   moment you pass between them and over the top.
   The land is the vale's own (`cut`, asked by the vale's `raw` in its own measure, and by the Deepwood's in the vale's
   measure on its own ground before it is blended into the vale's in the strip they share), so the two sides are the same
   land wherever both are asked. The stones are made by both regions alike (`stones`), since each is drawn only in its
   own and one who crosses stands between them on either side. Every number is a first guess */
import { lerp, smooth, fbm, ridged } from '../core/util.js';
import { SURF } from './kit.js';

/* the road's line through it, in the vale's measure: west to east, z at x */
const LINE = [[-1300, 62], [-1128, 42], [-1030, 33], [-1000, 30], [-900, 35], [-800, 40]];
/* `crest`: where the floor is highest, just inside the vale's edge and over the crossing; `east`, `west`: where the
   defile opens out, and how high the floor is there (`down`: where the floor has come down to it on the west; the
   defile goes on west of that, opening, since Session 3353); `floor`: the half-width of its level floor; `wall`: how far the
   walls take to rise; `back`: how far from the road their tops begin to fall away into the land behind */
export const PASS = { crest: -1003, top: 64, east: [-930, -860, 41], west: [-1150, -1320, 45], down: -1180, floor: 8.5, wall: 15, back: [46, 120] };
const zAt = (x) => {
  if (x <= LINE[0][0]) return LINE[0][1];
  for (let i = 1; i < LINE.length; i++) if (x <= LINE[i][0]) { const a = LINE[i - 1], b = LINE[i]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); }
  return LINE[LINE.length - 1][1];
};
/* how much of the defile there is at x, 0 to 1 */
const depth = (x) => smooth(PASS.east[1], PASS.east[0], x) * smooth(PASS.west[1], PASS.west[0], x);
/* the floor's height along it: up from either mouth to the crest, rounded over the top */
function floorAt(x) {
  if (x > PASS.crest) return lerp(PASS.top, PASS.east[2], smooth(PASS.crest, PASS.east[1], x));
  return lerp(PASS.top, PASS.west[2], smooth(PASS.crest, PASS.down, x));
}
/* The far side opens out (Session 3353). His *Not right* on the pass (21 Dec 2026): "beyond the trigger zone that
   prompts travelling to the next zone, it looks like shit ... complete the path beyond the trigger zone so it looks more
   immersive." West of the crest the walls stood at full height to within 90 m of the farmland and stopped there: two
   bald knobs of rock on a flat field, the road coming out of a slot between them. Now from `OPEN.from` west the
   defile widens into a valley, its walls lowering and leaning back into grassed shoulders that run down into the
   farmland over `OPEN.to`; and the shoulders spread wider than the walls did, so the knobs sit in a range of foothills.
   `open(x)` is how far that has gone, 0 at the crest's side (where nothing is changed, so the vale's own land is the
   same to the bit) to 1 at the valley's foot. Every number is a first guess */
export const OPEN = { from: -1030, to: -1250, floor: 30, rise: 190, low: 0.7, back: 2.4 };
const open = (x) => { const t = Math.min(1, Math.max(0, (OPEN.from - x) / (OPEN.from - OPEN.to))); return t * (2 - t); };
/* the defile's measure at x: the floor's half-width, how far its walls take to rise, how high they are as a part of the
   crest's, where their tops begin and end falling away into the land behind */
function form(x) {
  const o = open(x), w = PASS.floor + fbm(x * 0.02, 7.3, 2, 343) * 2.5 + OPEN.floor * o;
  return { o, w, rise: PASS.wall + OPEN.rise * o, tall: 1 - OPEN.low * o, back0: PASS.back[0] * (1 + OPEN.back * o) + OPEN.floor * o, back1: PASS.back[1] * (1 + OPEN.back * o) + OPEN.floor * o };
}
/* the land at (x, z), in the vale's measure, given what it would be without the pass */
export function cut(h, x, z) {
  if (x < -1340 || x > -840) return h;
  const F = form(x), zc = zAt(x);
  // the old box, and wider where the far side opens (out of it the land is its own, as the shoulders have come down)
  if (F.o > 0 ? Math.abs(z - zc) > F.back1 + 20 : x < -1200 || z < -140 || z > 200) return h;
  const k = depth(x); if (k <= 0) return h;
  const d = Math.abs(z - zc + fbm(x * 0.03, 3.1, 2, 341) * 2.2), w = F.w;
  // the walls: a rise over `rise` metres, rough and in buttresses, to a height that wanders along the pass
  const up = smooth(w, w + F.rise, d + fbm(x * 0.05, z * 0.05, 2, 345) * 3 * (1 + F.o * 3));
  const tall = (34 + ridged(x * 0.011, z * 0.006 + 2, 3, 347) * 34 + (z < zc ? 10 : 0)) * F.tall;   // the north wall the higher
  const back = smooth(F.back1, F.back0, d);
  // on the far side the floor's level is not carried out across the land behind the shoulders
  const base = lerp(h, floorAt(x), k * lerp(1, back, F.o));
  const wall = base + tall * k * up * back * (0.92 + fbm(x * 0.09, z * 0.09, 2, 349) * 0.16);
  return Math.max(lerp(h, floorAt(x), k * (1 - up)), wall);
}
/* rock strewn at the walls' feet, added to the chance of a rock (render/flora.js, `scree`); and none up the faces, where a
   boulder on a slope three times steeper than a stair stood off the rock like a blot. Where the far side opens there is
   more of it, and out onto the floor: what has come down the walls on the way out */
export const scree = (x, z) => {
  if (x < -1340 || x > -840) return 0;
  const F = form(x), k = depth(x), d = Math.abs(z - zAt(x)), f = F.w, r = F.rise;
  const foot = smooth(f - 1 - F.o * 8, f + 2, d) * smooth(f + 9 + r * 0.3, f + 4 + r * 0.15, d) * (0.5 + F.o * 0.4);
  return k * (foot - smooth(f + 5 + r * 0.3, f + 9 + r * 0.5, d) * smooth(F.back0 + 30, F.back0, d) * (1 - F.o * 0.7));
};
/* no tree on the floor or the walls; on the far side's shoulders they come back */
export const bare = (x, z) => {
  if (x < -1340 || x > -840) return 0;
  const F = form(x), d = Math.abs(z - zAt(x)), edge = lerp(PASS.back[0], F.w + F.rise * 0.6, F.o);
  return depth(x) * smooth(edge + 20, edge - 10, d);
};

/* The two stones at the crest, either side of the road: rough-dressed pillars of the walls' grey, about 4.5 m, leaning
   a little, each with a cairn at its foot. Made into the mesher `M` in the vale's measure, shifted by `o` into the
   region's own; `ground(x, z)` is that region's land; `zone` is made solid */
export const STONES = [{ x: -1001, z: 23.4, lean: 0.05, h: 4.6 }, { x: -1003, z: 37.8, lean: -0.04, h: 4.1 }];
export function stones(M, R, ground, zone, o) {
  const greys = [0x8a877f, 0x7d7a72, 0x969287];
  for (const s of STONES) {
    const x = s.x - o[0], z = s.z - o[1], y = ground(x, z) - 0.3;
    M.at(x, y, z, R.range(-0.3, 0.3));
    // a plinth of fallen stone it is bedded in, then the pillar in three rough courses, narrowing, with a slab across its top
    M.ink(greys[1], SURF.stone, 0.12).box(0, 0.25, 0, 0.95, 0.35, 0.8, 0.2);
    let h = 0.55, wd = 0.68;
    for (let i = 0; i < 2; i++) {
      const t = s.h * (i ? 0.4 : 0.52);
      M.ink(R.pick(greys), SURF.plaster, 0.14).box(s.lean * h, h + t / 2, 0, wd, t / 2, wd * 0.78, R.range(-0.08, 0.08));
      h += t; wd *= 0.82;
    }
    M.ink(greys[2], SURF.plaster, 0.1).box(s.lean * h, h + 0.12, 0, wd * 1.3, 0.12, wd * 1.05, 0.15);
    // a cairn at its foot on the road's side
    const side = s.z > zAt(s.x) ? -1 : 1;
    let ch = 0.3, r = 0.42;
    for (let i = 0; i < 5; i++) {
      const t = r * R.range(0.38, 0.5);
      M.ink(R.pick(greys), SURF.stone, 0.16).box(1.05, ch + t, side * 0.3, r, t, r * 0.85, R.range(-0.6, 0.6));
      ch += t * 1.85; r *= 0.8;
    }
    M.ink(0x6f7d4a, SURF.plaster, 0.2).box(-0.35, 0.55, 0.3, 0.45, 0.06, 0.32, 0.3);   // moss on the plinth
    zone.circle(x, z, 0.7, y - 1, y + h + 0.3);
  }
}
