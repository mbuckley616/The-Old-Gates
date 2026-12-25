/* Ironhaven, piece 6: Low Town's plan (Session 3546): where its streets, its market place, its Market Hall and its inn
   lie, as numbers only. `ironhaven-lowtown.js` builds from this; nothing here draws.
   Region coordinates, metres, north -z. The district's ground is `cityY`: an even slope, 220.3 at the south wall's
   foot and 231 at z = -190, level east to west, so every east-west street is level and every north-south one climbs.

   The shape of it. The King's Way (piece 5's, |x| <= 30) cuts the district in two. Each half has one main street that
   leaves the street under the south wall and climbs north-north-west or north-north-east, bent toward the crag, so the
   keep stands at its head the whole way up; and east-west streets across it about every thirty-five metres: the
   street under the wall, a middle street (in the west it is the way into the market place), a back lane, and a street
   along the district's north side. Alleys cut the blocks north to south. The west half is the market's: the market
   place, 72 m by 36, with the Market Hall along its north side and houses round the other three. The east half is the
   inn's, just inside the Lake Gate, its front on the street under the wall and its yard's back gate on the middle street.
   Names: none is the canon's but Ironhaven Market. "The Market Hall" and "Low Town" are the paper's drafts */
import { PLAN } from './ironhaven.js';

export const BOX = PLAN.districts.lowTown.box;
/* the south wall's line (piece 2's `PLAN.wall`: (0, -80) to (+-190, -92)), and the street under it: its middle 8.5 m
   inside the wall's line, so its south edge clears the wall's inner face (2.6 m) and the stairs on it */
export const wallZ = (x) => -80 - 12 * Math.abs(x) / 190;
const under = (x) => [x, +(wallZ(x) - 8.5).toFixed(2)];

export const MARKET = { x0: -112, x1: -40, z0: -146, z1: -110 };
/* the Market Hall: 46 m by 12, its long side on the market place's north side; `z` is its middle */
export const HALL = { x: -76, z: -154, hx: 23, hz: 6 };
/* the inn's ground: the house on the street under the wall, the yard behind it, the back gate on the middle street */
export const INN = { x0: 36, x1: 78, z0: -128, z1: -97 };

/* alleys: strips no house is laid on, each [x0, x1, z0, z1] */
export const ALLEYS = [[-78, -74.4, -190, -167], [84, 87.6, -190, -135.6], [108, 111.6, -128.4, -96], [58, 61.6, -160.2, -135.6], [-166, -162.6, -161.5, -132.6]];
/* ---------------- the rows of houses, for the kit's `layDistrict` ----------------
   In order: what is laid first keeps its ground. A row of width 0 is a row that fronts a place, not a street */
const tall = [3, 4], low = [2, 3];
const LAID = [
  /* round the market place: tall, most of them shops */
  { pts: [[-110, -110], [-42, -110]], wide: 0, sides: 'right', storeys: tall, shops: 0.75, depth: [9, 10.2], gap: 0 },
  { pts: [[-112, -112], [-112, -127]], wide: 0, sides: 'left', storeys: tall, shops: 0.75, depth: [9, 10.5], gap: 0 },
  { pts: [[-112, -133], [-112, -146]], wide: 0, sides: 'left', storeys: tall, shops: 0.75, depth: [9, 10.5], gap: 0 },
  { pts: [[-40, -146], [-40, -133]], wide: 0, sides: 'left', storeys: tall, shops: 0.75, depth: [9.4, 9.9], set: [0, 0], gap: 0 },
  { pts: [[-40, -127], [-40, -112]], wide: 0, sides: 'left', storeys: tall, shops: 0.75, depth: [9.4, 9.9], set: [0, 0], gap: 0 },
  { pts: [[-40, -146], [-50.4, -146]], wide: 0, sides: 'right', storeys: [4, 4], shops: 1, depth: [9, 10], gap: 0 },
  { pts: [[-101.6, -146], [-112, -146]], wide: 0, sides: 'right', storeys: [4, 4], shops: 1, depth: [9, 10], gap: 0 },
  /* the two main streets, bent toward the crag */
  { id: 'west', pts: [[-146, -101], [-135, -130], [-121.5, -160], [-110, -190.2]], wide: 10, storeys: tall, shops: 0.4 },
  { id: 'east', pts: [[146, -101], [135, -130], [121.5, -160], [110, -190.2]], wide: 10, storeys: tall, shops: 0.4 },
  /* the street along the north side: its houses front it from the south; the far side is the next district's */
  { id: 'north-w', pts: [[-35.5, -194], [-185, -194]], wide: 8, sides: 'left', storeys: tall, shops: 0.2, depth: [8.5, 10] },
  { id: 'north-e', pts: [[35.5, -194], [185, -194]], wide: 8, sides: 'right', storeys: tall, shops: 0.2, depth: [8.5, 10] },
  /* the middle streets */
  { id: 'mid-e', pts: [[30, -132], [84, -131], [137, -134], [185, -131]], wide: 7, storeys: tall, shops: 0.3, depth: [8.5, 9.8] },
  { id: 'mid-w', pts: [[-139, -130], [-185, -129]], wide: 5, storeys: low, depth: [7.5, 9] },
  /* the back lanes */
  { id: 'back-w', pts: [[-30, -164], [-120, -164]], wide: 6, sides: 'right', storeys: low, depth: [8, 10], jetty: 0.7 },
  { id: 'back-w2', pts: [[-124, -164], [-185, -165]], wide: 5, storeys: low, depth: [7.5, 9], jetty: 0.7 },
  { id: 'back-e', pts: [[30, -163], [90, -161], [128, -164], [185, -162]], wide: 5.5, storeys: low, depth: [8, 9.5], jetty: 0.7 },
  /* the street under the wall: houses on its north side only, low, the town's oldest */
  { id: 'wall-w', pts: [under(-116), under(-184)], wide: 6.5, sides: 'right', storeys: low, depth: [9.5, 11], jetty: 0.7 },
  { id: 'wall-e', pts: [under(82), under(184)], wide: 6.5, sides: 'left', storeys: low, depth: [9.5, 11], jetty: 0.7 },
  /* what the blocks have left: houses that front the alleys, small and close; and a row either side that closes the town
     toward the wall, fronting the green under it */
  ...[[-76.2, -189, -168], [85.8, -189, -165], [85.8, -157, -136], [109.8, -127.5, -104], [59.8, -159.5, -136.5], [-164.3, -161, -133], [-150, -188, -168], [160, -188, -166], [160, -157, -135], [126, -128, -104], [139, -189, -167], [-139, -189, -168], [-160, -125, -104]]
    .map(([x, z0, z1], i) => ({ id: 'alley-' + i, pts: [[x, z0], [x, z1]], wide: 3.6, storeys: low, depth: [5.6, 7.6], width: [4.8, 7], jetty: 0.6, gap: 0.03, shops: 0.1 })),
  { id: 'green-w', pts: [[-187, -103], [-187, -189]], wide: 4, sides: 'right', storeys: low, depth: [6, 8], width: [5, 7.5], gap: 0.03, shops: 0 },
  { id: 'green-e', pts: [[187, -103], [187, -189]], wide: 4, sides: 'left', storeys: low, depth: [6, 8], width: [5, 7.5], gap: 0.03, shops: 0 },
];
/* The kit asks a plot's corners, the middles of its sides and its own middle whether it may stand there, so a house
   can straddle a strip narrower than half its front (two alleys were shut by one). So a row is cut where an alley opens
   on the side it is laid on, and each side of a cut row is a row of its own */
export const ROWS = LAID.flatMap((r) => {
  if (!/^(north|mid|back|wall)-/.test(r.id || '')) return [r];
  const out = [];
  for (const side of (r.sides || 'both') === 'both' ? ['left', 'right'] : [r.sides]) for (let i = 0; i < r.pts.length - 1; i++) {
    const a = r.pts[i], b = r.pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], e = (side === 'left' ? -1 : 1) * Math.sign(dx), zAt = (x) => a[1] + dz * (x - a[0]) / dx;   /* which way along z this side lies */
    const cuts = ALLEYS.filter(([x0, x1, z0, z1]) => { const x = (x0 + x1) / 2, z = zAt(x) + e * (r.wide / 2 + 4); return (x - a[0]) * (x - b[0]) < 0 && z > z0 && z < z1; }).sort((p, q) => (p[0] - q[0]) * dx);
    let from = a; for (const c of cuts) { const [n, f] = dx > 0 ? [c[0], c[1]] : [c[1], c[0]]; if (Math.abs(n - from[0]) > 5) out.push({ ...r, sides: side, pts: [from, [n, zAt(n)]] }); from = [f, zAt(f)]; }
    if (Math.abs(b[0] - from[0]) > 5) out.push({ ...r, sides: side, pts: [from, b] });
  }
  return out;
});
/* the way from the west main street into the market place */
export const MARKET_WAY = [-138, -112, -133, -127];
export const KEEP = [[MARKET.x0, MARKET.x1, MARKET.z0, MARKET.z1], [HALL.x - HALL.hx - 2, HALL.x + HALL.hx + 2, HALL.z - HALL.hz - 1, MARKET.z0], [INN.x0 - 2, INN.x1 + 2, INN.z0 - 0.5, INN.z1 + 3], MARKET_WAY, ...ALLEYS];

/* ---------------- what is paved ----------------
   Each a line and a width, the whole street wall to wall; `kind` is how it is laid: 'street' (setts between two
   bands of flags), 'lane' (setts) and 'alley' (flags). The same list clears the grass (the kit's `bareStreets`) and
   is what the land should be painted with once for the whole city */
export const PAVED = [
  { id: 'under-wall-w', kind: 'lane', pts: [under(-30), under(-185)], wide: 6.5 },
  { id: 'under-wall-e', kind: 'lane', pts: [under(30), under(185)], wide: 6.5 },
  { id: 'main-w', kind: 'street', pts: [[-147.6, -96.5], [-146, -101], [-135, -130], [-121.5, -160], [-110, -190.2], [-107, -198]], wide: 10 },
  { id: 'main-e', kind: 'street', pts: [[147.6, -96.5], [146, -101], [135, -130], [121.5, -160], [110, -190.2], [107, -198]], wide: 10 },
  { id: 'north-w', kind: 'street', pts: [[-35.5, -194], [-185, -194]], wide: 8 },
  { id: 'north-e', kind: 'street', pts: [[35.5, -194], [185, -194]], wide: 8 },
  { id: 'mid-e', kind: 'street', pts: [[30, -132], [84, -131], [137, -134], [185, -131]], wide: 7 },
  { id: 'mid-w', kind: 'lane', pts: [[-135, -130], [-185, -129]], wide: 5 },
  { id: 'market-way', kind: 'street', pts: [[-135, -130], [-112, -130]], wide: 6 },
  { id: 'market-east', kind: 'street', pts: [[-40, -130], [-30, -130]], wide: 6 },
  { id: 'back-w', kind: 'lane', pts: [[-30, -164], [-122, -164], [-185, -165]], wide: 6 },
  { id: 'back-e', kind: 'lane', pts: [[30, -163], [90, -161], [128, -164], [185, -162]], wide: 5.5 },
  ...ALLEYS.map((a, i) => ({ id: 'alley-' + i, kind: 'alley', pts: [[(a[0] + a[1]) / 2, a[2] - 1], [(a[0] + a[1]) / 2, a[3] + 1]], wide: a[1] - a[0] })),
  /* the two ways out of the market place's south corners to the street under the wall, and the two past the hall's ends */
  { id: 'market-sw', kind: 'alley', pts: [[-113.5, -112], [-113.5, wallZ(-113.5) - 11]], wide: 5 },
  { id: 'market-se', kind: 'alley', pts: [[-36, -112], [-36, wallZ(-36) - 11]], wide: 11.5 },
  { id: 'hall-w', kind: 'alley', pts: [[-100.5, -146], [-100.5, -161.5]], wide: 2.6 },
  { id: 'hall-e', kind: 'alley', pts: [[-51.5, -146], [-51.5, -161.5]], wide: 2.6 },
];
/* where a street of Low Town ends on a neighbour's line, for whoever paves the other side: [x, z, width, whose] */
export const MEETS = [[-30, -130, 6, 'kingsway'], [30, -132, 7, 'kingsway'], [-30, -164, 6, 'kingsway'], [30, -163, 5.5, 'kingsway'], [-35.5, -194, 8, 'kingsway'], [35.5, -194, 8, 'kingsway'],
  [-107, -198, 10, 'hammers'], [107, -198, 10, 'garrison'], [-30, wallZ(30) - 8.5, 6.5, 'kingsway'], [30, wallZ(30) - 8.5, 6.5, 'kingsway']];
