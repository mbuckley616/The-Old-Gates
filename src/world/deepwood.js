// The Deepwood road: the second region, west of the vale, as land only (backlog 4.1 and 4.2; Session 3331).
/* The map he approved (docs/regions/deepwood-road.md; his A on #2762, 21 Dec 2026) as a landform and nothing more: the
   two levels, the scarp between them, the mountains to the west, the vale's hills to the east with the pass in them,
   An Dearg's valley across the upland, the road's line, and where the wood is close and where open. It is the empty
   region that regions in the code are tried on, and a stand-in for the places builder, who makes the place: nothing is
   built here, nobody lives here, the road is painted over the scarp and not yet cut into it, and An Dearg has a valley
   and no water (water lies at y = 0, and this river runs at 120 m: a river at a height is owed). Every number is a
   first guess. Points are the map's own, [x, z], north -z; the square is the vale's size */
import { lerp, smooth, gauss, fbm, ridged, spline, rng } from '../core/util.js';
import { heightAt, riverOf, VALE, HALF } from './land.js';
import { Mesher, SURF } from './kit.js';
import * as Pass from './pass.js';

const DEARG = [[-1024, -250], [-860, -300], [-700, -290], [-520, -200], [-330, -170], [-150, -200], [-40, -200], [90, -260], [260, -350], [450, -390], [640, -420], [820, -455], [1024, -470]];
const BROOK = [[250, 30], [262, 120], [300, 230], [310, 330], [290, 420], [330, 560], [300, 760], [340, 1024]];
const ROAD = [[1024, 360], [880, 372], [720, 392], [560, 402], [420, 392], [300, 380], [214, 320], [170, 230], [150, 150], [110, 92], [190, 52], [90, 10], [40, -60], [10, -140], [-30, -200], [-90, -260], [-140, -340], [-170, -430], [-150, -520], [-60, -600], [80, -680], [240, -760], [400, -850], [540, -930], [620, -970], [680, -1024]];
/* the foot of the scarp, west to east, and the edge of the close wood north of An Dearg */
const SCARP = [[-1024, 90], [-820, 60], [-600, 80], [-380, 40], [-160, 60], [40, 40], [250, 30], [470, 10], [700, -30], [880, -60], [1024, -80]];
const WOOD = [[-1024, -310], [-880, -340], [-700, -330], [-480, -240], [-250, -260], [-60, -290], [100, -330], [300, -420], [600, -470], [820, -500], [1024, -520]];
/* z along a line that runs west to east, at x */
function along(line, x) {
  if (x <= line[0][0]) return line[0][1];
  for (let i = 1; i < line.length; i++) if (x <= line[i][0]) { const a = line[i - 1], b = line[i]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); }
  return line[line.length - 1][1];
}
/* the levels: the farmland, the upland at the scarp's lip and at the north edge, and how wide the scarp's face is */
export const LEVEL = { low: 40, lip: 128, north: 233, face: [-60, 90], high: 150 };
/* Where it lies in the world (Session 3333): its east edge 40 m inside the vale's west edge, with the vale's west road's
   end (-1000, 30) on its own road's beginning. In that strip, `JOIN.same` wide, its land is the vale's land, the same
   function asked at the same place, so that one who crosses stands where they stood; and for `JOIN.band` west of the
   strip the vale's western hills come down into its own ground */
const ORIGIN = [-2008, -330], JOIN = { same: 40, band: 170 };
export const PLACES = {
  pass: { x: 1024, z: 360 }, arrive: { x: 800, z: 382 },
  hearthwick: { x: 300, z: 380 }, meadow: { x: 460, z: 165 }, falls: { x: 250, z: 30 }, droichead: { x: -30, z: -200 },
  greywatch: { x: -310, z: -332 }, thorngate: { x: -170, z: -430 }, stones: { x: -520, z: -720 }, lair: { x: -700, z: -560 }, grise: { x: 620, z: -970 },
};

/* `far`: asked for a neighbour's backdrop, coarsely: An Dearg's valley is left out, whose field would have to be worked
   out for it (half a second at every start of the game, for a dip the backdrop's grid cannot show) */
function raw(x, z, far) {
  // east, it is the vale: its western hills from behind, and the pass through them
  const join = smooth(HALF - JOIN.same - JOIN.band, HALF - JOIN.same, x);
  if (join >= 1) return VALE.raw(x + ORIGIN[0], z + ORIGIN[1]);
  // the farmland, low and rolling
  const low = LEVEL.low + fbm(x * 0.0021, z * 0.0021, 4, 211) * 13 + fbm(x * 0.0075, z * 0.0075, 3, 213) * 5 + fbm(x * 0.03, z * 0.03, 2, 215) * 0.9;
  // the upland: from the scarp's lip it rises north through the wood, with An Dearg's valley across it
  const n = along(SCARP, x) + fbm(x * 0.006, z * 0.002, 2, 217) * 28 - z;   // metres north of the scarp's foot
  let up = LEVEL.lip + smooth(0, 1150, n) * (LEVEL.north - LEVEL.lip) + fbm(x * 0.0024, z * 0.0024, 4, 219) * 16 + fbm(x * 0.009, z * 0.009, 3, 221) * 5 + fbm(x * 0.04, z * 0.04, 2, 223) * 0.8;
  if (!far) up -= smooth(130, 24, riverOf(DEEPWOOD, x, z)) * 9;
  // the scarp between them: about ninety metres in a hundred and fifty, steep to walk and nowhere a wall
  let h = lerp(low, up, smooth(LEVEL.face[0], LEVEL.face[1], n + fbm(x * 0.02, z * 0.02, 2, 225) * 10));
  // west, the mountains: a wall, and higher beyond the square
  const west = smooth(-830, -1020, x + fbm(z * 0.004, 5.5, 2, 227) * 50);
  if (west > 0) h += west * (70 + ridged(x * 0.003 + 3, z * 0.003, 5, 229) * 260) + smooth(-1024, -2600, x) * 220;
  // south, low hills; north, past the square, the wood goes on rising
  const south = smooth(840, 1100, z + fbm(x * 0.004, 1.9, 2, 235) * 50);
  if (south > 0) h += south * (14 + ridged(x * 0.003, z * 0.003 + 4, 4, 237) * 70);
  h += smooth(-1000, -2200, z) * (40 + ridged(x * 0.0026, z * 0.0026, 4, 239) * 160);
  // the pass out of the vale, on this side's own ground too, so that the two agree across the strip (world/pass.js; Session 3337)
  h = Pass.cut(h, x + ORIGIN[0], z + ORIGIN[1]);
  return join > 0 ? lerp(h, VALE.raw(x + ORIGIN[0], z + ORIGIN[1]), join) : h;
}

// Where woods grow, 0..1: copses on the farmland, the scarp's face wooded, open wood to An Dearg and the close wood beyond
function forest(x, z) {
  const h = heightAt(x, z), join = smooth(HALF - JOIN.same - JOIN.band, HALF - JOIN.same, x);
  if (join >= 1) return VALE.forest(x + ORIGIN[0], z + ORIGIN[1], h);   // in the strip that is the vale's too, the vale's woods
  if (h - LEVEL.high > 235) return 0;
  const n = along(SCARP, x) - z, deep = along(WOOD, x) + fbm(x * 0.005, z * 0.005, 2, 243) * 40 - z;   // metres north of the scarp's foot, and of the wood's edge
  let f = smooth(0.5, 0.7, fbm(x * 0.0058, z * 0.0058, 3, 241) * 0.5 + 0.5) * 0.75;
  f = Math.max(f * smooth(60, -40, n), smooth(-70, 10, n) * (0.5 + fbm(x * 0.012, z * 0.012, 2, 245) * 0.25));
  f = Math.max(f, smooth(-50, 0, n) * smooth(130, 40, n) * 0.85);     // the face
  f = Math.max(f, smooth(-30, 90, deep) * 1.15);                      // the Deepwood proper
  f *= 1 - smooth(190, 110, Math.hypot(x - PLACES.hearthwick.x, z - PLACES.hearthwick.z));   // where Hearthwick will stand
  f *= 1 - smooth(110, 70, Math.hypot(x - PLACES.meadow.x, z - PLACES.meadow.z));           // the Greenmeadow
  f *= 1 - smooth(60, 30, Math.hypot(x - PLACES.droichead.x, z - PLACES.droichead.z));
  f *= 1 - Pass.bare(x + ORIGIN[0], z + ORIGIN[1]);
  f = Math.min(1, Math.max(0, f));
  return join > 0 ? lerp(f, VALE.forest(x + ORIGIN[0], z + ORIGIN[1], h), join) : f;
}

const ROADS = { main: spline(ROAD, 3) };
/* What stands here (Session 3334): nothing of the place itself, which is the places builder's to make from the map.
   One waystone and a chest beside the road where the farmland begins, and two wolves down the road from them, are
   here to show that a region's own buildings, chests and enemies are made, kept and saved (world/regions.js, `raise`;
   actors/foes.js, `table`). Stand-ins, to be taken out when the first real thing is built */
const STONE = { x: 786, z: 376.4, yaw: 0.25 };
function build(g, zone) {
  const y = heightAt(STONE.x, STONE.z) - 0.1, M = new Mesher(3334);
  M.at(STONE.x, y, STONE.z, STONE.yaw);
  M.ink(0x8d8a80, SURF.stone, 0.1).box(0, 0.12, 0, 0.42, 0.12, 0.42).box(0, 0.86, 0, 0.26, 0.62, 0.2);
  M.ink(0x9a978c, SURF.stone, 0.08).box(0, 1.53, 0, 0.3, 0.06, 0.24).box(0, 1.63, 0, 0.2, 0.05, 0.16);
  // the two stones at the pass's crest, as the vale has them (world/pass.js; Session 3337)
  Pass.stones(M, rng('pass-stones'), heightAt, zone, ORIGIN);
  g.add(M.mesh('deepwood:waystone'));
  zone.circle(STONE.x, STONE.z, 0.42, y - 1, y + 1.7);
  return { chests: [{ id: 'dw-road', x: STONE.x - 2.4, z: STONE.z - 0.9, yaw: 0.1, loot: [['draught', 1]], gold: 12 }] };
}
const FOES = [{ id: 'dw-road:0', kind: 'wolf', x: 636, z: 388 }, { id: 'dw-road:1', kind: 'wolf', x: 644, z: 383 }];
export const DEEPWOOD = {
  /* the pass (Session 3332): out of the east edge onto the vale's west road */
  origin: ORIGIN, ways: [{ id: 'pass', to: 'vale', edge: 'e', at: 360, half: 100 }],
  id: 'deepwood', name: 'The Deepwood Road', build, foes: FOES, raw, river: spline(DEARG, 4), brook: spline(BROOK, 4), roads: ROADS, fields: [], places: PLACES, forest, holes: [], high: LEVEL.high,
  // the road, a soft shoulder and a worn core, as the vale's
  paint(g, { stroke }) { stroke(ROADS.main, 6.5, '#700000', 2.2); stroke(ROADS.main, 3.4, '#900000', 0.8); },
  // the scarp's face is wooded, steep as it is
  flora: { scree: (x, z) => Pass.scree(x + ORIGIN[0], z + ORIGIN[1]), town: (x, z) => Math.hypot(x - PLACES.hearthwick.x, z - PLACES.hearthwick.z), steep: 1.05 },
};
