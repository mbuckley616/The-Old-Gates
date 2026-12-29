/* The Mark, piece 18: the city by night, and its light (Session 4051). render/lamplight.js says how a town's lamps are one table that every material reads by place.
   Nothing is listed here by hand. The fires are the rows a piece's `build` returns as `fires`, the lamps those it returns as `lit` (one that is both is in the table once), and the windows are read off what is
   drawn, with the number the house kit gave each for when its people sleep. So whoever adds a fire to the city has lit it by night.
   A fire in the table is `baked`: the game's three real lights leave it, and are for what moves (a torch carried by the watch, yours). One under rock or a roof (`dark`: lit at any hour) is the real lights'
   by day and the table's by night, the one fading as the other comes. What is too far from any street for the table (the loch, the moor, the mine) has the real lights, as it had, and a spark to be seen by.
   The city goes to bed (`share`), house by house, and those who fish are up before it is light. The fires burn all night: it is how one finds the harbour */
import { G } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { burn, lampLay, lampSteps } from '../render/lamplight.js';
import { CELL } from './collide.js';
import { lake } from './ironhaven-lamps-lake.js';
import { clamp, hash2, smooth } from '../core/util.js';
import { setFlag } from '../game/state.js';
import * as P from './mark-plan.js';
import { START } from '../game/sail.js';
import { SHIP } from './ship.js';
import { panes, sparks } from './mark-lamps-draw.js';

/* the squares it covers: the city, the landing over the strait and the port, 4 m each */
const BOX = { x0: 340, x1: 900, z0: -230, z1: 850 }, LAY = lampLay(512, 280, BOX.x0, BOX.z0, (BOX.x1 - BOX.x0) / 4, (BOX.z1 - BOX.z0) / 4, 2200);
const inBox = (x, z) => x > BOX.x0 && x < BOX.x1 && z > BOX.z0 && z < BOX.z1;
/* reach (metres), power, warmth (2 a fire's red, 4 a lamp's amber), by how large the fire is. Snow gives back three times what paving does, so all of it is lower than in the other cities. Set by eye */
const FIRE = [[1.5, 46, 12, 2.6], [0.95, 29, 15, 2.6], [0.65, 27, 13, 2.7], [0.45, 18, 8, 3], [0, 11, 4.2, 3.2]], LAMP = { power: 9, warm: 4.2 }, WINDOW = { reach: 8.5, power: 2.3, warm: 3.9 };
const BEACON = { reach: 90, power: 4 };
/* lit from the harbour up, in the time it takes to climb the stair with a torch */
const when = (x, y, z) => 0.1 + 0.5 * clamp(y / 160, 0, 1) + 0.05 * hash2(Math.round(x), Math.round(z), 4051);
/* of a hundred windows lit at dusk, how many are lit at an hour */
const share = (h) => (h > 12 ? 1 - 0.72 * smooth(20.2, 24, h) : h < 4.2 ? 0.28 - 0.19 * smooth(0, 2, h) : 0.09 + 0.5 * smooth(4.2, 6.6, h));

function fireRows(made) {
  const rows = [], far = [], near = (x, y, z, d) => rows.find((o) => Math.abs(o.x - x) < d && Math.abs(o.z - z) < d && Math.abs(o.y - y) < d + 0.6);
  const put = (l) => (inBox(l.x, l.z) ? rows : far).push(l);
  for (const id in made) for (const f of made[id].fires || []) {
    const top = f.y > P.KEEP.y + 60, [, reach, power, warm] = FIRE.find((q) => f.r >= q[0]);
    put({ x: f.x, y: f.y + 0.6, z: f.z, eye: f.y + 0.9, t: f.dark ? 0.05 : when(f.x, f.y, f.z), warm, reach, power, big: f.r > 1.5 || top ? 4 : f.r > 0.65 ? 3 : f.r > 0.45 ? 1.7 : 0.6, fire: f, ...(top ? { ...BEACON, open: true } : null) });
  }
  for (const id in made) for (const [x, y, z, , , , r = 9] of made[id].lit || []) {
    if (near(x, y, z, 1.3)) continue;
    put({ x, y, z, eye: y - 0.4, t: when(x, y, z), warm: LAMP.warm, reach: Math.min(r * 1.35, 26), power: LAMP.power * (r > 11 ? 1.35 : 1), big: r > 14 ? 1.8 : 1 });
  }
  return { rows, far };
}
const solidIn = (zone) => (x, z, r) => { const out = new Set(); for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (const it of zone.grid.get(i + ',' + j) || []) if (!it.dead && !it.soft && !it.cam) out.add(it); return [...out]; };

let made = null;
function* light(g, zone, all) {
  const t0 = performance.now(), F = fireRows(all), rows = F.rows.slice(); yield;
  /* a window near the ground throws a square of light on the snow; one high up is only seen */
  const W = yield* panes(g.parent, inBox); yield; let windows = 0;
  for (const c of W.sort((a, b) => b.a - a.a)) {
    const k = Math.min(1.9, Math.sqrt(c.a / 1.6)), x = c.x + c.nx * 0.35, z = c.z + c.nz * 0.35; if (c.a < 0.25) continue;
    const h = c.low - zone.groundAt(c.x + c.nx * 1.6, c.z + c.nz * 1.6, c.low + 0.5); if (!(h < 5) && c.a < 14) continue;
    if (F.rows.some((l) => Math.abs(l.x - x) < 2.4 && Math.abs(l.z - z) < 2.4 && Math.abs(l.y - c.y) < 2.6)) continue;
    rows.push({ x, y: c.y, z, eye: c.y + 0.3, t: -1 - c.s, warm: WINDOW.warm, face: Math.atan2(c.nx, c.nz), reach: c.a > 14 ? 24 : WINDOW.reach * (0.7 + 0.35 * k), power: WINDOW.power * (0.5 + 0.7 * k) }); if (!(++windows % 60)) yield;
  }
  yield; const table = yield* lampSteps(rows, solidIn(zone), false, LAY); yield;
  /* seen from the water: every fire and lamp once, and those that burn side by side as one */
  const S = []; for (const l of [...F.rows, ...F.far].sort((a, b) => b.big - a.big)) { const o = S.find((q) => Math.abs(q.x - l.x) < 5 && Math.abs(q.z - l.z) < 5 && Math.abs(q.y - l.y) < 4); if (!o) S.push({ x: l.x, y: l.y, z: l.z, t: l.t, big: l.big, warm: l.warm }); }
  /* the five fires of the stair stand well back on their terraces and under roofs, so from the water one sees what they light: the smoke over each */
  const glows = P.HEARTHS.map(([s, w, y]) => { const [x, z] = P.on(s, w); return { x, y: y + 9.5, z, t: 0.12, big: 9, warm: -1 }; });
  const wet = [...glows.map((l) => ({ ...l, big: 3 })), ...S].filter((l) => inBox(l.x, l.z) && (l.y < 12 || l.big > 3 || l.warm < 0)).map((l) => ({ x: l.x, y: l.y, z: l.z, k: l.y < 12 ? 0.4 : l.big > 3 ? 0.6 : 0.3, w: l.big > 2 ? 1.3 : 0.7, red: l.warm < 3.5 ? 0.6 : 0, t: l.t }));
  made = { ...table, rows, sparks: sparks([...S, ...glows]), water: lake(wet, null, 0, 2.4), under: F.rows.filter((l) => l.fire && l.fire.dark).map((l) => l.fire), fires: F.rows.length, windows, panes: W.length, seen: S.length, wet: wet.length };
  made.water.name = 'mark:lamps:water'; made.water.visible = false; g.add(made.sparks, made.water);
  for (const l of F.rows) if (l.fire && !l.fire.dark) l.fire.baked = true;
  made.ms = Math.round(performance.now() - t0); LAMPS.made = made;
}

/* the city is lit when all of it stands, whoever is built after this one: `after`, which whoever raises a region does last (world/regions.js) */
function build(g, zone) {
  G.on('built', (id, out) => { if (id !== 'mark' || made) return; const was = out.after; out.after = function* () { if (was) yield* was.call(out); yield* light(g, zone, out.made); }; });
  const o = new THREE.Object3D(); o.name = 'mark:lamps:watch'; o.updateMatrixWorld = () => {
    const here = !!made && G.region === 'mark' && G.zone === 'mark', n = here ? U.uNight.value : 0;
    burn('mark', made && made.map, here, n > 0.02 ? 1 - 0.3 * U.uRain.value : 0, n, 2 + share(G.sky ? G.sky.hour : 12)); if (!made) return;
    made.water.visible = made.sparks.visible = n > 0.05;
    for (const f of made.under) { f.dim = 1 - smooth(0.05, 0.085, n); f.baked = f.dim <= 0; }
  }; g.add(o); return {};
}

/* long grass stood on the shelf at the foot of the sea wall, where all else is snow (Session 4049's find): stony ground */
const SHELF = [[684, 177], [689, 178.4], [751, 197.9], [813, 217.4], [839, 225]];
const spot = (s, w, s2, w2) => { const [x, z] = P.on(s, w), [a, b] = P.on(s2, w2); return [x, z, Math.atan2(-(a - x), -(b - z))]; };

export const LAMPS = { id: 'lamps', order: 18, replaces: [], build,
  paint: (T) => { T.bare([{ pts: SHELF, wide: 11 }]); },
  views: [{ jump: 'mark-night-sail', name: 'The Mark: sailing in by night' }, { jump: 'mark-night-city', name: 'The Mark: the city at midnight, from over the water' }],
  jumps(kit) {
    const setup = () => { kit.glider(200); }, { on: [X, Z], yaw } = START.mark, lz = SHIP.helm[2] + 0.74 - 9, X0 = P.CITY.street;
    return {
      'mark-night-sail': { name: 'The Mark by night: sailing in', what: 'at the wheel of your ship after dark, in the mouth of the strait. The city is lit: a great fire on every terrace of the stair, one over another, the windows of its houses by the hundred, and a beacon on the keep. Sail in under the arches', hour: 20.4, zone: 'mark', say: 'The city by night. Sail in under the arches on the right.', at: [X + lz * Math.sin(yaw), Z + lz * Math.cos(yaw), yaw], y: SHIP.quarter + 0.02,
        setup() { kit.seasoned(); kit.S.c.swift = kit.S.c.leap = kit.S.c.glide = true; kit.S.c.bonus.mp = 60; setFlag('ship', 'mark'); }, open() { G.sail.sync(); G.sail.take(); G.cam.yaw = G.player.yaw - 0.34; G.cam.pitch = 0.04; } },
      'mark-night': { name: 'The Mark by night: the great stair', what: 'on foot at the bottom of the city’s great stair, after dark. The fires light the snow round them, a lamp hangs at each door that opens, and it is dark between. Walk up', hour: 21, zone: 'mark', say: 'Walk up the stair, from fire to fire.', at: spot(X0, -130, X0, -200), y: P.level(2) + 0.14, pitch: -0.12, setup },
      'mark-night-city': { name: 'The Mark by night: midnight', what: 'on the edge of the cliff across the water, at midnight, looking at the whole city. Most of its people are asleep, and the fires burn on. Pass the time to five and the first of them are up', hour: 0.1, zone: 'mark', say: 'The city at midnight. The glide is yours.', at: spot(222, 96, 318, -260), pitch: -0.06, setup },
    };
  } };
