/* Ironhaven, the city by night (Session 3567; docs/regions/ironhaven.md, "What comes after the first pass").
   Everything that shines in the city lights what it stands over: its street lamps, the lit windows of its ground
   floors, the forges, the fire baskets on the gates and towers, the furnace, the mouth of the Great Stack and the
   beacon. None is a real light: they are rows of one table that every material reads by place (`render/lamplight.js`,
   which says how, and what it costs).

   No list of them is kept here by hand but the three great fires. The lamps and the forges are read from the game's
   own lists (`G.fx.lamps`, `G.fx.fires`), where each piece puts its own; the windows and the fire baskets are found in what
   the pieces have drawn (`SURF.window`, `SURF.ember`), so a street built later is lit without a word to this file. A
   piece that hangs its lantern without listing it is found the same way, by its panes.

   At dusk a lamplighter goes up each road: a lamp has a place in the order (`when`), and its pane, its halo and its
   light come on together. They go out at dawn in the other order. */
import { G } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { burn, lampSteps } from '../render/lamplight.js';
import { SURF } from './kit.js';
import { CELL } from './collide.js';
import { PLAN, cityY, lakeD } from './ironhaven.js';
import { lake } from './ironhaven-lamps-lake.js';
import { BEACON } from './ironhaven-keep.js';
import { hash2 } from '../core/util.js';

/* how far each reaches, how strong, and its warmth (4 a lamp's amber, 0 the furnace's red; the table keeps ten times it, whole). All set by eye */
export const LIT = {
  lamp: { reach: 17, power: 7.5, warm: 4 }, pale: { reach: 15, power: 5, warm: 4 } /* on the King's Way, whose stone is pale and whose lamps are pairs */, big: { reach: 22, power: 8, warm: 4 },
  tall: { reach: 44, power: 12, warm: 4 },   /* the square's candelabra, five lanterns each */
  quay: { reach: 24, power: 9, warm: 4 },   /* the quays', few and far apart */
  door: { reach: 10, power: 5.5, warm: 4 },   /* a lantern on a house's own wall */
  window: { reach: 9, power: 2.1, warm: 3.6 },
  basket: { reach: 13, power: 5, warm: 1.6 },
  forge: { reach: 20, power: 14, warm: 0.9 },
  furnace: { reach: 60, power: 38, warm: 0.3 }, stack: { reach: 44, power: 16, warm: 0.6 }, beacon: { reach: 100, power: 13, warm: 1.4 }, crown: { reach: 46, power: 5, warm: 1.4 },
};
/* when in the dusk a lamp is lit, 0.08 to 0.9 of the dark: up the causeway and the King's Way from the south, and in the
   other streets outward from the King's Way */
const when = (x, z) => 0.08 + 0.78 * Math.min(1, Math.max(0, Math.abs(x) < 30 ? (z > -64 ? (340 - z) / 404 : (-80 - z) / 320) : (Math.abs(x) - 30) / 200)) + 0.04 * hash2(Math.round(x), Math.round(z), 3567);

/* the lit panes and the embers the pieces have drawn: a face at a time, [x, y, z, nx, nz, area] */
function* shining(group) {
  const panes = [], embers = []; group.updateMatrixWorld(true);   /* (a piece may be drawn about its own middle, moved and never turned: the wall is) */
  const all = []; group.traverse((m) => { if (m.isMesh && m.geometry.attributes.aSurf && !/far/.test(m.name)) all.push(m); });
  for (const m of all) { yield;
    const g = m.geometry, P = g.attributes.position.array, S = g.attributes.aSurf, sa = S.array, ss = S.itemSize, I = g.index && g.index.array, W = m.matrixWorld.elements, n = I ? I.length : P.length / 3;
    for (let k = 0; k < n; k += 3) { if (!(k % 90000)) yield;
      const a = I ? I[k] : k, s = sa[a * ss]; if (!(s > 4.5 && s < 5.5) && !(s > 8.5 && s < 9.5)) continue;
      const b = (I ? I[k + 1] : k + 1) * 3, c = (I ? I[k + 2] : k + 2) * 3, o = a * 3;
      const ux = P[b] - P[o], uy = P[b + 1] - P[o + 1], uz = P[b + 2] - P[o + 2], vx = P[c] - P[o], vy = P[c + 1] - P[o + 1], vz = P[c + 2] - P[o + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz); if (l < 1e-6) continue;
      const f = [(P[o] + P[b] + P[c]) / 3 + W[12], (P[o + 1] + P[b + 1] + P[c + 1]) / 3 + W[13], (P[o + 2] + P[b + 2] + P[c + 2]) / 3 + W[14], nx / l, nz / l, l / 2, ny / l];
      (s > 8 ? embers : panes).push(f);
    }
  }
  return { panes, embers };
}
/* those that lie within a square of `size` of each other, as one: their middle, area and faces */
function gather(list, key) {
  const by = new Map();
  for (const f of list) { const k = key(f); if (k === null) continue; let c = by.get(k); if (!c) by.set(k, (c = { x: 0, y: 0, z: 0, nx: 0, nz: 0, a: 0, ways: new Set() })); const a = f[5]; c.x += f[0] * a; c.y += f[1] * a; c.z += f[2] * a; c.nx += f[3] * a; c.nz += f[4] * a; c.a += a; c.ways.add(Math.round(Math.atan2(f[3], f[4]) * 2)); }
  for (const c of by.values()) { c.x /= c.a; c.y /= c.a; c.z /= c.a; }
  return [...by.values()];
}

function* rowsOf(group, lamps, fires) {
  const rows = [], put = (k, x, y, z, o) => rows.push({ x, y, z, eye: y - 0.4, t: when(x, z), ...LIT[k], ...o });
  const B = BEACON, st = PLAN.tall.stack;
  /* the great fires first: they are few, and must have a place */
  put('beacon', B.x, B.top + 3, B.z, { open: true, t: 0.1 });
  for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.5; put('crown', B.x + Math.sin(a) * 14, B.top - 1, B.z + Math.cos(a) * 14, { open: true, t: 0.1 }); }   /* the fire's glow in the air about the tower's head: the fire itself is straight over the walls, and would leave them black */
  put('stack', st[0], cityY(st[0], st[1]) + st[2] + 3, st[1], { open: true, t: 0.1 });
  const near = (x, y, z, r) => rows.some((l) => Math.abs(l.x - x) < r && Math.abs(l.z - z) < r && Math.abs(l.y - y) < r + 1);
  for (const f of fires) { const main = f.r > 0.8; put(main ? 'furnace' : 'forge', f.x, f.y + (main ? 2.4 : 1.1), f.z + (main ? 6 : 0.9), { t: 0.05, eye: f.y + (main ? 2 : 1) }); f.baked = true; }
  for (const l of lamps) { const way = Math.abs(l.x) < 40 && l.z < -84 && l.z > -384; put(l.big ? (way ? 'tall' : 'big') : way && Math.abs(l.x) < 12 ? 'pale' : l.z > -84 && Math.abs(l.x) > 12 ? 'quay' : 'lamp', l.x, l.y, l.z); rows[rows.length - 1].of = l; }
  /* where lamps hang close together, as under the market hall, each lights only what is near it: a square of the table holds eight */
  for (const l of rows) if (l.of && l.reach === LIT.lamp.reach) l.crowd = lamps.filter((o) => Math.hypot(o.x - l.x, o.z - l.z) < 9.5).length;
  for (const l of rows) if (l.crowd > 3) l.reach = 11.5;
  const { panes, embers } = yield* shining(group); yield;
  for (const c of gather(embers, (f) => Math.round(f[0] / 2.4) + ',' + Math.round(f[1] / 4) + ',' + Math.round(f[2] / 2.4))) if (!near(c.x, c.y, c.z, 2.2)) put('basket', c.x, c.y + 0.5, c.z, { t: 0.04 });
  /* a lantern nobody listed: small panes that look every way */
  const small = panes.filter((f) => f[5] < 0.2 && Math.abs(f[6]) < 0.5);
  for (const c of gather(small, (f) => Math.round(f[0] / 1.2) + ',' + Math.round(f[1] / 1.2) + ',' + Math.round(f[2] / 1.2))) if (c.a < 3 && c.ways.size > 3 && !near(c.x, c.y, c.z, 2)) put('door', c.x, c.y, c.z);
  yield; /* the windows of a ground floor, up to 4.6 m over the street before them, nine metres of a front at a time */
  const n0 = rows.length, low = (f) => { if (f[5] < 0.12 || Math.abs(f[6]) > 0.4) return null; const h = f[1] - cityY(f[0] + f[3] * 2, f[2] + f[4] * 2); if (h < 0 || h > 4.6) return null; const a = Math.round(Math.atan2(f[3], f[4]) * 4), nx = Math.sin(a / 4), nz = Math.cos(a / 4); return a + ',' + Math.round((f[0] * nx + f[2] * nz) / 1.6) + ',' + Math.round((f[0] * nz - f[2] * nx) / 9) + ',' + (f[1] > 280 ? 1 : 0); };
  for (const c of gather(panes, low).sort((p, q) => q.a - p.a)) {
    if (c.a < 0.8 || (c.a < 2.4 && near(c.x, c.y, c.z, 4))) continue; /* a small window beside a lamp adds nothing one could see */ const L = Math.hypot(c.nx, c.nz) || 1, nx = c.nx / L, nz = c.nz / L, k = Math.min(1.5, Math.sqrt(c.a / 5));
    put('window', c.x + nx * 0.35, c.y, c.z + nz * 0.35, { t: -1, face: Math.atan2(nx, nz), power: LIT.window.power * (0.6 + k), reach: LIT.window.reach * (0.65 + 0.5 * k), eye: c.y + 0.6 });
  }
  return { rows, windows: rows.length - n0 };
}

function build(g, zone) {
  let made = null; const lamps = [], S = []; S.due = [];   /* a list, and empty: `raise` (world/regions.js) reads a region's `lamps` as rows for the halos, and this piece's id is that word. What it made hangs on it by name */
  /* once every piece has built, those after this one too */
  const make = function* (whole) {
    const t0 = performance.now(), mine = (l) => l.zone === 'ironhaven', { rows, windows } = yield* rowsOf(g, G.fx.lamps.filter(mine), G.fx.fires.filter(mine));
    if (whole) {
    const solid = (x, z, r) => { const out = new Set(); for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (const it of zone.grid.get(i + ',' + j) || []) if (!it.dead && !it.soft && !it.cam) out.add(it); return [...out]; };
    made = S.made = { ...(yield* lampSteps(rows, solid)), windows, asked: rows.length }; S.rows = rows;
    for (const l of rows) if (l.of) lamps.push(l);
    }
    yield; /* the lamps of the causeway and the quays, the baskets on the Lake Gate, and the beacon, in the lake */
    const wet = rows.filter((l) => l.t >= 0 && (l.of || l.warm === LIT.basket.warm) && l.z > -100 && lakeD(l.x, l.z) < 40).map((l) => ({ x: l.x, y: l.y, z: l.z, k: 0.62, w: 1, red: l.of ? 0 : 0.7, t: l.t }));
    const fire = rows.find((l) => l.reach === LIT.beacon.reach), st = rows.find((l) => l.reach === LIT.stack.reach); wet.push({ x: fire.x, y: fire.y, z: fire.z, k: 0.7, w: 2.6, red: 0.8, t: fire.t }, { x: st.x, y: st.y, z: st.z, k: 0.4, w: 2, red: 1, t: st.t });
    S.lake = lake(wet, () => G.sky.hour); S.lake.visible = false; g.add(S.lake);
    S.ms = performance.now() - t0;
  };
  /* 'built' is raised for the city three ways: by its rooms' doors while it is still being built (world/ironhaven-rooms.js),
     when it stands, and by each room as it is first gone into. The table is made when the city stands and not again: it
     was made afresh for every room, a fifth of a second behind each door, and each time another sheet of the lamps'
     light was laid on the lake over the last (Session 3587). The doors' time lays the great fires' alone, as it always has */
  G.on('built', (id, out) => { if (id !== 'ironhaven') return; if (!G.builtOf.ironhaven) S.due.push(() => make(false)); else if (out === G.builtOf.ironhaven) S.due.push(() => make(true)); });   /* (put down in `due`, and done in steps by whoever builds the city: `lampsDue`, world/ironhaven.js; Session 3886) */
  const o = new THREE.Object3D(); o.name = 'ironhaven:lamps:watch'; let was = -1;
  o.updateMatrixWorld = () => {
    const n = G.region === 'ironhaven' && G.zone === 'ironhaven' && made ? U.uNight.value : 0;
    if (S.lake) S.lake.visible = n > 0.05;
    burn('ironhaven', made && made.map, !!made && G.region === 'ironhaven' && G.zone === 'ironhaven', n > 0.02 ? 1 - 0.3 * U.uRain.value : 0, n);
    if (n !== was) { was = n; for (const l of lamps) { const k = Math.min(1, Math.max(0, (n - l.t) / 0.035)); l.of.lit = k * k * (3 - 2 * k); } }
  };
  g.add(o); return S;
}

export const LAMPS = {
  id: 'lamps', order: 14, build,
  jumps({ facing, leaper, S }) {
    const setup = () => { leaper(200); S.c.glide = true; };
    return {
      'ironhaven-night': { name: 'Ironhaven by night: the King’s Way', what: 'Late on a clear night, a little way up the city’s main street from the great gate, looking up it to the square: the lamps along both kerbs light the paving, the house fronts, the red banners and you, and the shop windows throw their light on the walk. The market is down the street on the left, the lake behind you through the gate. Pass the time at a rest to see the lamps lit one by one at dusk.', hour: 22.5, zone: 'ironhaven',
        say: 'The city by night. Walk up to the square, or turn round and go out onto the causeway.',
        at: facing(0, -118, 0, -300), setup },
      'ironhaven-forge-night': { name: 'Ironhaven by night: the furnace yard', what: 'Late on a clear night in the yard of the ironworks, facing the furnace house: the fire in its mouth lights the yard red, the carts and cranes throw long shadows away from it, the top of the great chimney burns under its smoke, and the forges are lit in the sheds round you.', hour: 22.5, zone: 'ironhaven',
        say: 'The furnace by night. Walk toward its mouth, then round the sheds behind you.',
        at: facing(-161, -209.8, PLAN.tall.stack[0], PLAN.tall.stack[1]), setup, open() { G.cam.pitch = -0.16; } },
    };
  },
};
