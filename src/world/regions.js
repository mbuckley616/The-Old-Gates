/* global THREE */
/* The regions, and loading one (backlog 4.1; Session 3331). The world is a handful of regions, each 2 km square with
   the origin at its own middle, and one is loaded at a time: its land baked into the land's grids (world/land.js,
   `use`), the ground, the grass, the trees and the rocks drawn from them again, and what is solid in it kept in a zone
   of its own, named as the region is. `G.region` is the one that is loaded; `G.zone` is where you are, a region's
   outdoors (its id) or one of its rooms. What a region holds besides its land: what is built in it, its chests and
   its enemies are its own (`raise`, below; Session 3334), and so are its danger tier and the names of its places
   (`tier` and `names` in its definition; Session 3342); people, wildlife and the map are the vale's
   alone so far, and are not drawn or stepped anywhere else. */
import { G } from '../game/ctx.js';
import * as Land from './land.js';
import { Zones, landZone } from './collide.js';
import { topSteps } from './tops.js';
import { landTextures } from '../render/shared.js';
import { DEEPWOOD } from './deepwood.js';
import { IRONHAVEN, PLAN } from './ironhaven.js';   /* the third region, as land (Session 3530) */
import { COAST } from './coast.js';   /* the fourth, as land (Session 3697) */
import { FAR as CITY } from './far.js';   /* the city's pieces, which register themselves with the region when they come (Session 3669) */
import { ironMusic } from '../game/ironmusic.js';   /* Ironhaven's music by where you stand and the hour (Session 3570) */
import { smooth } from '../core/util.js';
import { COMING, inSpareTime } from '../core/idle.js';
import { TIERS, PACKS } from './layout.js';

export const REGIONS = { vale: Land.VALE, deepwood: DEEPWOOD, ironhaven: IRONHAVEN, coast: COAST };
ironMusic(IRONHAVEN, PLAN.wall);
/* the zones that are rooms, and the region each is entered from */
const ROOMS = { gate: 'vale', crypt: 'vale', gate2: 'deepwood' /* the lesser gate under the Greenmeadow (world/gate2.js; Session 3437) */ };
for (const id in REGIONS) landZone(id);
/* a region's danger tier, for a foe or a chest that stands in it (world/layout.js, `tierAt`): its definition's `tier` */
for (const id in REGIONS) if (REGIONS[id].tier && !TIERS[id]) TIERS[id] = REGIONS[id].tier;
/* and its packs that roam (world/layout.js, `PACKS`; actors/foes.js, `table`): its definition's `packs` (Session 3394) */
for (const id in REGIONS) if (REGIONS[id].packs && !PACKS[id]) PACKS[id] = REGIONS[id].packs;
G.on('far', () => { PACKS.ironhaven = IRONHAVEN.packs; PACKS.coast = COAST.packs; if (G.builtAt) landAhead(); });   /* (Ironhaven's are its pieces': Session 3669) */
/* A region that only a link opens (Session 4008; the Mark, until Michael says otherwise): its definition waits here and is on no list, so that no map, journal, rest, chart or
   spare moment of the ordinary game knows of it. `bring` puts it on: asked by the start and by `runJump` (game/jumps.js) for the zone they are about to open, and by nothing
   else. The day a region is let into the game it gets its row in `REGIONS` above, and goes from here */
export const BYLINK = {};
export function bring(zone) {
  const def = BYLINK[zone] || Object.values(BYLINK).find((d) => (d.rooms || []).some((r) => r.id === zone)); if (!def || REGIONS[def.id]) return; const id = def.id;
  REGIONS[id] = def; landZone(id); if (def.tier) TIERS[id] = def.tier; PACKS[id] = def.packs || []; if (def.opened) def.opened();
}
export const regionOf = (zone) => (REGIONS[zone] ? zone : ROOMS[zone] || (Zones[zone] && Zones[zone].region) /* a room that names its own (world/ironhaven-rooms.js; Session 3569) */ || 'vale');

/* a zone the start knows without Ironhaven's files (world/far.js; Session 3669) */
const late = (id) => id === 'ironhaven' || !!REGIONS[id].late;   /* one whose pieces come after the start */
export const isNear = (zone) => !zone || (REGIONS[zone] ? !late(zone) : !!ROOMS[zone]);

/* a trunk stops a body as high as a tall pine stands, and no higher: a glider passes over it. A region's trees and rocks
   grow the same each time it is loaded, so they are made solid in its zone once */
export function root(id) {
  const z = Zones[id]; if (z.rooted) return; z.rooted = true;
  for (const t of G.flora.trees) z.circle(t.x, t.z, t.r, -1e9, t.top || t.y + 18).tree = true;   /* a great tree's trunk to its own height, and its foot to the knee (Session 3426) */
  for (const r of G.flora.rockList) z.circle(r.x, r.z, r.r * 0.85, r.y - 2, r.top);
}
/* The way between two regions is walked (Session 3332). A region's `ways` are stretches of its edge that open on a
   neighbour: one who comes within `WAY.near` of the edge there is taken through, behind a fade (game/play.js,
   `travel`), and stands in the neighbour at the same place in the world, facing as they faced: the two overlap by a
   strip (their `origin`s), wider than twice `near`, so the place they stand is inside the neighbour and short of its
   own way back. The two sides of a way name each other. */
/* (a body is held 8 m inside a region's square, actors/actor.js: `near` is more than that) */
export const WAY = { near: 12 };
const side = (w) => w.edge === 'w' || w.edge === 'e';
export function wayAt(x, z) {
  const def = REGIONS[G.region]; if (!def || !def.ways) return null;
  for (const w of def.ways) {
    const out = w.edge === 'w' ? -x : w.edge === 'e' ? x : w.edge === 'n' ? -z : z;
    if (w.shut) continue;   /* a way that is there and shut (Session 3530): the two regions join and show each other's land, and nobody is taken through */
    if (out > Land.HALF - WAY.near && Math.abs((side(w) ? z : x) - w.at) < w.half) return w;
  }
  return null;
}
/* The region one on foot or in the saddle is coming to: within `NEAR` metres of a way that is open, straight out and to either side of it. Its making is
   begun there, a little a frame, so that the dark at the way is short (game/play.js; Session 3880): the wood was two seconds of it. All that is made so must be made
   in pieces of a few milliseconds: Ironhaven, whose pieces were a tenth to a third of a second each, was left out of it until they were cut (Session 3886) */
export const NEAR = 420;
/* may this region be made ahead at all: not while the machine is being measured, and not before its files are here */
export const canRaise = (id) => !!REGIONS[id] && !MEASURED && !(late(id) && !CITY.here);
export function nearing(x, z) {
  const def = REGIONS[G.region]; if (MEASURED || !def || !def.ways) return null;
  for (const w of def.ways) if (!w.shut && canRaise(w.to) && Land.HALF - (w.edge === 'w' ? -x : w.edge === 'e' ? x : w.edge === 'n' ? -z : z) < NEAR && Math.abs((side(w) ? z : x) - w.at) < w.half + NEAR / 2) return w.to;
  return null;
}
/* where one who leaves by `w` from (x, z) stands in the neighbour: the same place in the world, [x, z] in its own measure */
export function landing(w, x, z) {
  const a = REGIONS[G.region].origin, b = REGIONS[w.to].origin, lim = Land.HALF - WAY.near - 2;
  return [Math.max(-lim, Math.min(lim, x + a[0] - b[0])), Math.max(-lim, Math.min(lim, z + a[1] - b[1]))];
}
/* An edge that is no way turns you back (his A, 21 Dec 2026: "the gentle push"; Session 3335). Within `EDGE.wide` of
   a region's edge a wind blows in off it, nothing at first and `EDGE.blow` metres a second by `EDGE.hard`, which is
   more than anything a player has goes at (a sprint 7.5, the glide 11.5, the great jump's steering 16): a walker is
   stood still about 40 m short of the edge, a glider about 30. Where a way opens (its stretch and `EDGE.lee` either
   side) there is none. `edgeWind` fills `out` with the wind's x and z and gives how hard it blows, 0 to 1. The clamp
   8 m inside the square (actors/actor.js) is still there behind it. First guesses, all four */
export const EDGE = { wide: 70, hard: 14, blow: 20, lee: 40 };
export function edgeWind(x, z, out) {
  const def = REGIONS[G.region], H = Land.HALF; let k = 0; out.x = 0; out.z = 0;
  for (const e of ['w', 'e', 'n', 's']) {
    const sd = e === 'w' || e === 'e', d = H - (e === 'w' ? -x : e === 'e' ? x : e === 'n' ? -z : z); if (d >= EDGE.wide) continue;
    let s = smooth(EDGE.wide, EDGE.hard, d); const a = sd ? z : x;
    for (const w of def.ways || []) if (w.edge === e && !w.shut /* a shut way has no lee: the wind blows there as anywhere */) s *= smooth(w.half, w.half + EDGE.lee, Math.abs(a - w.at));
    const v = s * s * EDGE.blow; if (sd) out.x += e === 'w' ? v : -v; else out.z += e === 'n' ? v : -v;
    k = Math.max(k, s);
  }
  return k;
}
/* The neighbour shows in the distance (Session 3333). Beyond the loaded region's square the land that is drawn (the far
   backdrop, render/terrain.js) is its neighbours' own, where their squares lie, and the region's own height carried on
   everywhere else, the one fading into the other over `FAR.band` outside a neighbour's square. Where two regions
   overlap their land is the same, so nothing steps at the edge.
   A neighbour shows through a way and not over the wall beside it: within `FAR.clear` of a way's stretch of the edge
   (measured along the edge) the land beyond is the neighbour's, and from `FAR.fade` on it is the region's own again.
   The vale's own country west of its edge is a range of mountains a mile deep, which its skyline is composed on, and
   the Deepwood road there is farmland: taking the neighbour everywhere took a snowfield off the vale's golden hour
   (its fixed view). So the two do not agree beyond the window, and that is owed to whoever builds the neighbour */
export const FAR = { band: 150, clear: 200, fade: 500 };
export function farHeight(x, z) {
  const R = Land.region(); let h = R.raw(x, z);
  for (const id in REGIONS) {
    const N = REGIONS[id]; if (N === R) continue;
    let open = 0; for (const w of R.ways || []) if (w.to === id) open = Math.max(open, smooth(FAR.fade, FAR.clear, Math.abs((side(w) ? z : x) - w.at) - w.half));
    if (!open) continue;
    const nx = x + R.origin[0] - N.origin[0], nz = z + R.origin[1] - N.origin[1], inside = Math.min(Land.HALF - Math.abs(nx), Land.HALF - Math.abs(nz));
    if (inside > -FAR.band) { const k = Math.min(1, (inside + FAR.band) / FAR.band); h += (N.raw(nx, nz, true) - h) * k * k * (3 - 2 * k) * open; }
  }
  return h;
}
/* What is built in a region (Session 3334). A definition may have `build(g, zone)`: it makes what stands there into
   the group `g`, makes it solid in `zone` (the region's own), and returns what the game must know of it, each list
   optional: `chests` and `spots` (game/play.js takes them on 'built'), `fires`, `lamps` and `smokes` (fx/fx.js). It is
   called once, the first time the region is loaded, with the region's land under it; after that it is kept, and
   hidden while you are anywhere else (`showZone`). The vale's is `valeSteps` (world/build.js), made at the start or ahead (main.js).
   A definition's `foes` are its enemies' rows, as the vale's table has them (actors/foes.js, `table`) */
/* what is built there, a step at a time: `steps`, or a `build` that is itself in steps (Session 3880), or one that is all one step.
   And when all of it stands, whatever is drawn there and holds nobody is made to hold (world/tops.js; Session 4085): a definition's `tops` is what it leaves out */
function* made(def, g, zone) { const r = (def.steps || def.build)(g, zone), out = r && r.next ? yield* r : r; yield; yield* topSteps(g, zone, def.tops); return out; }
export function raise(id) {
  if (RAISING[id]) { for (const _ of RAISING[id]); if (id !== 'vale') return; }   /* begun ahead, and finished here */
  if (id === 'vale' && G.raiseVale) { G.raiseVale(); return; }   /* the vale, after a start that was made elsewhere (main.js; Session 3669) */
  const def = REGIONS[id]; if (G.builtOf[id] || !def.build) return;
  const g = new THREE.Group(); g.name = id + '-built';
  const work = made(def, g, Zones[id]); let r; while (!(r = work.next()).done); stood(id, g, r.value || {}); if (G.builtOf[id].after) for (const _ of G.builtOf[id].after());
}
function stood(id, g, out) {
  out.group = g; G.scene.add(g);
  for (const k of ['smokes', 'fires', 'lamps']) for (const f of out[k] || []) { f.zone = id; G.fx[k].push(f); }
  G.builtOf[id] = out; G.emit('built', id, out);
}
/* A region made whole while another is played in (Session 3789; game/crossing.js): its land, its trees and what is built there, a step at
   a time, each step done as if that region were the one loaded, so that loading it is then a matter of putting it in place. A step
   hands back what it made, where there is something to draw. Asked for
   by a ship on her way to it and by nobody else. A definition with `steps` is built a piece to a step; one without, all in one */
const RAISING = {};
export function raiseAhead(id) { return RAISING[id] || (RAISING[id] = ahead(id)); }
function* ahead(id) {
  const def = REGIONS[id], as = (fn) => Land.look(def, () => { const was = G.region; G.region = id; try { return fn(); } finally { G.region = was; } });
  if ((def.build && !G.builtOf[id]) || !Zones[id].rooted) {
    for (const N of [def, ...(def.ways || []).map((w) => REGIONS[w.to])]) if (N && N.tables) for (const _ of N.tables()) yield 'land';   /* what a region's `raw` works out once and asks from then on: its own, and those of the neighbours its backdrop is drawn from (Session 3886) */
    for (const _ of Land.ahead(def)) yield 'land';
    for (const _ of G.terrain.ahead(def)) yield 'land';
    for (const _ of Land.masksAhead(def)) yield 'masks'; as(() => 0); yield 'masks'; if (def.build) { /* (the open sea has no ground to be seen) */ const g = new THREE.Group(); g.add(...G.terrain.taste(def)); const r = as(() => G.water.ahead(def)); if (r) g.add(r); g.name = 'ground'; yield g; if (r) g.remove(r); }
    /* what grows there, on a copy that has a group of its own: the trees about you are left as they are (Session 3873) */
    const kept = G.flora.grown || (G.flora.grown = {}); if (!kept[id]) { const F = Object.create(G.flora); F.group = new THREE.Group(); const w = as(() => F.growSteps()); while (!kept[id] /* (gone to before it was done, and grown there and then) */ && !as(() => w.next()).done) yield 'trees'; }
    as(() => { G.flora.grow(); root(id); }); G.flora.grow(); yield 'trees';
    if (!G.builtOf[id] && def.build) {
      {
        const g = new THREE.Group(), work = as(() => made(def, g, Zones[id])); g.name = id + '-built'; g.visible = false; let r;
        while (!(r = as(() => work.next())).done) yield r.value;
        as(() => stood(id, g, r.value || {})); yield 'built';
        if (G.builtOf[id].after) { const w = G.builtOf[id].after(); while (!as(() => w.next()).done) yield 'after'; }   /* what a build leaves for when it stands: its `after` (Session 3886) */
      }
    }
  }
  if (id === 'vale' && G.raiseVale) { const w = G.valeAhead(); while (!as(() => w.next()).done) yield 'vale'; }   /* what is built in the vale, if the game began elsewhere (main.js; Session 3886) */
  for (const f of COMING) { const w = f(id); while (!as(() => w.next()).done) yield 'coming'; }   /* its map, its beasts' shapes, its windows on its neighbours (Session 3880) */
  delete RAISING[id];
}
/* Load a region in place of the one that is loaded: seconds the first time it is and a part of one after (its land and what
   grew on it are kept: world/land.js, `use`), with nothing drawn, so behind a fade
   (game/play.js, `showZone`). Anyone with something of a region's own to put right listens for 'region' */
export function loadRegion(id) {
  const def = REGIONS[id]; if (!def || G.region === id) return 0;
  if (late(id) && !CITY.here) throw new Error(def.name + ' asked for before its files have come: ask through whenFar (world/far.js)');
  const t0 = performance.now();
  const made = G.region === null && Land.region() === def;   /* the start's own: its ground, its trees and its rocks were cut from this land a moment ago (main.js; Session 3669) */
  G.region = id; if (!made) { Land.use(def); landTextures(); G.terrain.rebuild(); G.flora.grow(); } G.water.region(def); root(id); raise(id);
  G.emit('region', id); landAhead();
  return (G.regionMs = performance.now() - t0);
}
/* The land of the regions you may go to next, its backdrop and what it has that is long in the making (`early`), worked out in the time a frame leaves over (core/idle.js; Session 3587): the
   one a save waits in while the title is up (`first`), then those a way opens on, then the rest, which a rest point reaches.
   Not while the machine is being measured (perf.js) */
const MEASURED = new URLSearchParams(location.search).has('perf');
export function landAhead(first) {
  if (MEASURED || !REGIONS[G.region]) return;   /* (none is loaded yet, in a start that opens outside the vale: loadRegion asks this again; Session 3985) */
  const def = REGIONS[G.region], order = [first, ...(def.ways || []).map((w) => w.to), ...Object.keys(REGIONS)].filter((id) => REGIONS[id] && id !== G.region && (!late(id) || CITY.here) /* its streets are painted by its pieces */);
  inSpareTime([G.terrain.windowsAhead(), ...[...new Set(order)].flatMap((id) => { const d = REGIONS[id]; return [Land.ahead(d), ...(d.ways || []).map((w) => Land.fields(REGIONS[w.to])) /* its backdrop asks its neighbours' land for its height: Ironhaven's lake was a quarter of a second in one piece, asked for cold */, G.terrain.ahead(d), ...(G.builtOf[id] ? [] : d.early || []).map((f) => f())]; })]);
}
