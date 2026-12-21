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
   defile opens out, and how high the floor is there; `floor`: the half-width of its level floor; `wall`: how far the
   walls take to rise; `back`: how far from the road their tops begin to fall away into the land behind */
export const PASS = { crest: -1003, top: 64, east: [-930, -860, 41], west: [-1090, -1180, 45], floor: 8.5, wall: 15, back: [46, 120] };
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
  return lerp(PASS.top, PASS.west[2], smooth(PASS.crest, PASS.west[1], x));
}
/* the land at (x, z), in the vale's measure, given what it would be without the pass */
export function cut(h, x, z) {
  if (x < -1200 || x > -840 || z < -140 || z > 200) return h;
  const k = depth(x); if (k <= 0) return h;
  const zc = zAt(x), d = Math.abs(z - zc + fbm(x * 0.03, 3.1, 2, 341) * 2.2);
  const w = PASS.floor + fbm(x * 0.02, 7.3, 2, 343) * 2.5;
  // the walls: a rise over `wall` metres, rough and in buttresses, to a height that wanders along the pass
  const up = smooth(w, w + PASS.wall, d + fbm(x * 0.05, z * 0.05, 2, 345) * 3);
  const tall = 34 + ridged(x * 0.011, z * 0.006 + 2, 3, 347) * 34 + (z < zc ? 10 : 0);   // the north wall the higher
  const back = smooth(PASS.back[1], PASS.back[0], d);
  const base = lerp(h, floorAt(x), k);
  const wall = base + tall * k * up * back * (0.92 + fbm(x * 0.09, z * 0.09, 2, 349) * 0.16);
  return Math.max(lerp(h, floorAt(x), k * (1 - up)), wall);
}
/* rock strewn at the walls' feet, added to the chance of a rock (render/flora.js, `scree`); and none up the faces, where a
   boulder on a slope three times steeper than a stair stood off the rock like a blot */
export const scree = (x, z) => {
  if (x < -1200 || x > -840) return 0;
  const k = depth(x), d = Math.abs(z - zAt(x)), f = PASS.floor;
  return k * (smooth(f - 1, f + 2, d) * smooth(f + 9, f + 4, d) * 0.5 - smooth(f + 5, f + 9, d) * smooth(PASS.back[0] + 30, PASS.back[0], d));
};
/* no tree on the floor or the walls */
export const bare = (x, z) => (x < -1200 || x > -840 ? 0 : depth(x) * smooth(PASS.back[0] + 20, PASS.back[0] - 10, Math.abs(z - zAt(x))));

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
