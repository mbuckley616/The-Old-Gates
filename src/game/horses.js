// A horse of your own (Session 3578; Michael, 25 Dec 2026: "Buy one at the forest town's stable" … "Pick one of the three
// for a price. It's yours for good, waits where you leave it, and comes when you whistle"). What a horse is and costs, the
// ground one may stand on, and the way one finds to you. The riding itself, and the horse as a body, is game/ride.js;
// the three for sale stand in world/wickstable.js; the page is ui/horsepage.js; which horse you own and where it stands
// are named changes of game/state.js (`ownHorse`, `standHorse`). Every number here is a first guess.
import { G } from './ctx.js';
import { Zones } from '../world/collide.js';
import { waterAt } from '../world/land.js';
import { roomAt } from '../world/layout.js';
import { underAt } from '../world/under.js';
import { shelterAt } from '../world/shelter.js';

/* A horse's five numbers (Session 3533). `speed`: its gallop, metres a second (its canter is a share of it);
   `accel`: how fast it comes up to a pace asked for, metres a second each second (Session 3661); `stamina`:
   seconds of gallop in a full wind; `agility`: how tightly it turns and how short it stops, as a factor on both (1 is
   the plain horse); `jump`: metres it rises. `name` is a draft, descriptive and nobody's. The plain bay is the middle
   and the test horse of `ride` and `ride-wood`. */
export const HORSES = {
  plain: { name: 'Plain bay', coat: 'bay', speed: 13.5, accel: 9.5, stamina: 18, agility: 1, jump: 1.5 },
  quick: { name: 'Quick grey', coat: 'grey', speed: 15.8, accel: 13, stamina: 10, agility: 1.2, jump: 1.25 },
  steady: { name: 'Steady black', coat: 'black', speed: 11.6, accel: 7, stamina: 32, agility: 0.85, jump: 1.8 },
};
/* what Hearthwick's stable asks, in gold: the one price for each of the three, so that what is chosen is how it rides
   and never which is the better buy (docs/devlog/3578.md has the measure it was set by) */
export const PRICE = 1200;
/* the stall each of the three stands in (world/wickstable.js, `STABLED`), and where the bought one is led out to: the
   yard before the stable, saddled */
export const SALE = { plain: 0, quick: 1, steady: 7 };

/* (`yaw`: along the yard, its near side to the stalls) */
export const YARD = { zone: 'deepwood', x: 357, y: 42.35, z: 367, yaw: Math.PI };

/* the streets a horse that is called keeps to a trot in, with nobody on it (ridden, it runs: Session 3645): [zone, x, z, radius] */
const TOWNS = [
  ['vale', -40, 150, 88], ['vale', 290, 350, 62],
  ['deepwood', 335, 385, 72], ['deepwood', 496, -905, 46], ['deepwood', -170, -430, 26],
  ['ironhaven', 0, -300, 300],
  ['coast', 400, -420, 330], ['coast', 440, 130, 240], ['coast', 430, 720, 160],
];
export const inTown = (zone, x, z) => TOWNS.some((t) => t[0] === zone && Math.hypot(x - t[1], z - t[2]) < t[3]);

/* whether a place is indoors or under rock, where no horse goes and none hears you */
export function indoors(zone, x, y, z) {
  if (zone === 'vale' && roomAt(x, z)) return true;
  if (underAt(zone, x, y + 0.5, z)) return true;
  const s = shelterAt(zone, x, y + 1, z); return !!s && !s.open;
}

/* ---- the way to you. A horse that is called does not walk a straight line into a wall: the ground round you is read in
   cells, outward from where you stand, and each cell a horse can stand in and walk to is given the next one back toward
   you. The horse then follows them; and a horse that has to be brought from out of sight is brought to one of them,
   so wherever it appears there is a way from there to you.
   CALL.cell: a cell's side; `reach`: how far out the ground is read; `rise`: the steepest step between two cells, a metre
   in a metre; `step`: the tallest step on a floor; `deep`: the deepest water; `body`: half the horse's width with a rider's
   knee to spare; `tall`: the headroom it needs; `out`: how far off it is brought into the world, along its way, and `least`:
   the nearest it may be when nothing further off is out of view */
export const CALL = { cell: 1.6, reach: 64, rise: 0.95, step: 0.5, deep: 0.8, body: 0.6, tall: 2.5, out: [26, 48], least: 13 };
const T = { x: 0, z: 0 };
/* the height a horse's feet are at there, coming from height y, or null where it cannot stand */
export function footing(zone, x, z, y, up = CALL.rise * CALL.cell) {
  if (Math.abs(x) > 1000 || Math.abs(z) > 1000) return null;
  const Z = Zones[zone], g = Z.groundAt(x, z, y + 0.6), land = Math.abs(Z.ground(x, z) - g) < 0.06;
  if (Math.abs(g - y) > (land ? up : Math.min(up, CALL.step + 0.35))) return null;
  if (waterAt(x, z) - g > CALL.deep) return null;
  T.x = x; T.z = z; if (Z.resolve(T, CALL.body, g, CALL.tall)) return null;
  return indoors(zone, x, g, z) ? null : g;
}
/* The ground round (x, y, z) read outward: { near(x, z) → a cell or null, cells }. A cell: { x, z, y, d (metres to you along
   the way), to (the next cell toward you, or null) } */
export function wayTo(zone, x, y, z, reach = CALL.reach) {
  const c = CALL.cell, n = Math.ceil(reach / c), seen = new Map(), key = (i, j) => (i + n) * 4096 + j + n; let first = null;
  /* where you stand may be no place for a horse (a step, a doorway): it comes to the nearest place that is */
  for (let r = 0; r <= 4 && !first; r++) for (let j = -r; j <= r && !first; j++) for (let i = -r; i <= r && !first; i++) {
    if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
    const g = footing(zone, x + i * c, z + j * c, y, 1.6); if (g !== null) first = { i, j, x: x + i * c, z: z + j * c, y: g, d: 0, to: null };
  }
  const cells = []; if (!first) return { cells, near: () => null };
  seen.set(key(first.i, first.j), first); cells.push(first);
  /* cells are taken nearly in the order of their distance: straight steps before slanting ones, a ring at a time */
  let ring = [first];
  while (ring.length) {
    const next = [];
    for (const a of ring) for (const [di, dj, l] of STEPS) {
      const i = a.i + di, j = a.j + dj; if (i * i + j * j > n * n) continue; const k = key(i, j), had = seen.get(k), d = a.d + l * c;
      if (had) { if (d < had.d - 1e-3) { had.d = d; had.to = a; } continue; }   /* (a shorter way to a cell already read: near enough the shortest) */
      const px = x + i * c, pz = z + j * c, g = footing(zone, px, pz, a.y, CALL.rise * c * l);
      /* nothing between the two either: a fence or a trunk that falls between the cells' middles */
      if (g === null || footing(zone, (px + a.x) / 2, (pz + a.z) / 2, (g + a.y) / 2) === null) continue;
      const b = { i, j, x: px, z: pz, y: g, d, to: a }; seen.set(k, b); cells.push(b); next.push(b);
    }
    ring = next;
  }
  function near(px, pz, py) {
    let best = null, bd = 1e9; const ci = Math.round((px - x) / c), cj = Math.round((pz - z) / c);
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const q = seen.get(key(ci + i, cj + j)); if (!q || Math.abs(q.y - py) > 1.2) continue; const d = Math.hypot(q.x - px, q.z - pz); if (d < bd) { bd = d; best = q; } }
    return best;
  }
  return { cells, near };
}
const STEPS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4143], [1, -1, 1.4143], [-1, 1, 1.4143], [-1, -1, 1.4143]];
/* a straight ride from one place to another, with nothing in it a horse is stopped by */
export function clearRun(zone, ax, ay, az, bx, bz) {
  const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(l / 0.8)); let y = ay;
  for (let i = 1; i <= n; i++) { const g = footing(zone, ax + (bx - ax) * i / n, az + (bz - az) * i / n, y, 0.8); if (g === null) return false; y = g; }
  return true;
}
/* whether a horse standing there would be on the screen (whatever stands before it): the view, and a margin round it for
   its length */
const _v = new THREE.Vector3();
export function onScreen(x, y, z) {
  const c = G.camera; _v.set(x, y + 1.2, z).applyMatrix4(c.matrixWorldInverse); const dep = -_v.z; if (dep < -1.5) return false;
  const h = Math.tan(c.fov * Math.PI / 360), m = 2.2; return Math.abs(_v.x) < Math.max(0, dep) * h * c.aspect + m && Math.abs(_v.y) < Math.max(0, dep) * h + m;
}
/* where to bring it from: of the cells of a way, one out of view, `out` metres off by the way it will come, and as nearly
   straight behind the view as there is */
export function unseen(way) {
  const e = G.camera.matrixWorld.elements, bx = e[8], bz = e[10], c = G.camera.position; let best = null, bs = -1e9;
  for (const q of way.cells) {
    if (q.d < CALL.least || onScreen(q.x, q.y, q.z)) continue;
    const l = Math.hypot(q.x - c.x, q.z - c.z) || 1, back = ((q.x - c.x) * bx + (q.z - c.z) * bz) / l, off = Math.max(CALL.out[0] - q.d, 0, q.d - CALL.out[1]);
    const s = back - off * 0.12; if (s > bs) { bs = s; best = q; }
  }
  return best;
}
