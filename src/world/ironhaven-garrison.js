/* global THREE */
/* Ironhaven, piece 8: the Garrison and the Close (docs/regions/ironhaven.md; Session 3553).
   THE GARRISON, in the city's north-east: the Barracks about its drill ground, storehouses, stables, officers' houses in
   plain rows, and the ramp that carts and horses take up to the Keep's east gate. THE CLOSE, in the north-west: the
   chapel with its spire, the Scholar's Guild behind its walled garden, the mages' tower with the globe on its head, and
   the High Bridge from there to the Keep's west postern. Nobody lives here yet; every door is shut.
   A file to each: `ironhaven-garrison-barracks.js`, `-ramp.js`, `-chapel.js`, `-guild.js`, `-bridge.js`, `-ground.js` (the
   streets' lines, paving, lamps, garden, churchyard) and `-kit.js`, the frame they are all drawn with, which lays what is
   solid from the numbers it draws. Each half is drawn in full within `NEAR` metres and as one plain mesh beyond. */
import { G } from '../game/ctx.js';
import { Mesher } from './kit.js';
import { heightAt } from './land.js';
import { districtSteps, watch } from './ironhaven-kit.js';
import { PLAN } from './ironhaven.js';
import { frame, insideWall } from './ironhaven-garrison-kit.js';
import { barracks, drill, sheds, DRILL } from './ironhaven-garrison-barracks.js';
import { ramp } from './ironhaven-garrison-ramp.js';
import { chapel } from './ironhaven-garrison-chapel.js';
import { guild, mageTower, globe, about, GUILD } from './ironhaven-garrison-guild.js';
import { bridge, bridgeAt, BRIDGE } from './ironhaven-garrison-bridge.js';
import { STREETS, GARDEN, bareGround, pave, streetLamps, garden, churchyard, crownsMesh } from './ironhaven-garrison-ground.js';

const NEAR = 210, HALF = { garrison: [76, 226, -500, -196], close: [-182, -50, -500, -384] };

function* houses() {
  const Gb = PLAN.districts.garrison.box, Cb = PLAN.districts.close.box, row = (s) => ({ shops: 0, jetty: 0.12, width: [6.5, 9], depth: [8, 9.6], set: [0, 0.15], gap: 0.05, ...s });
  const g = yield* districtSteps({ id: 'garrison', look: 'grey', ok: (x, z) => x > Gb[0] && x < Gb[1] && z > Gb[2] && z < -198 && insideWall(x, z) > 10.5 && !(x < 80 && z < -296 && z > -381),
    keep: [[103.5, 219, -379, -304.5], [74, 100, -499, -376], [131, 216, -230, -210], [98, 192, -431.5, -395], [84, 106, -376, -300]],
    streets: STREETS.garrison.map((s) => (s.rows === false ? row({ ...s, storeys: [2, 2], sides: 'left', width: [900, 901] }) : row(s))) });
  const c = yield* districtSteps({ id: 'close', look: 'pale', ok: (x, z) => x > Cb[0] && x < Cb[1] + 0.5 && z > Cb[2] && z < -410.2 && insideWall(x, z) > 10.5,
    keep: [[-149, -138, -492, -411], [-172, -148.5, -459, -412], [GARDEN.x0, GARDEN.x1, GARDEN.z0, GARDEN.z1]],
    streets: STREETS.close.map((s) => (s.rows === false ? row({ ...s, storeys: [2, 2], sides: 'left', width: [900, 901] }) : row({ ...s, width: [7, 9.5] }))) });
  return [g, c];
}

function* build(g, zone) {
  const t0 = performance.now(), lamps = [], D = yield* houses(); for (const d of D) { yield; d.add(g, zone); } yield; const W = watch(g, D), t1 = performance.now();
  const at = (x, z) => heightAt(x, z), sites = { half: BRIDGE.half, deg: BRIDGE.deg };
  const mesh = function* (seed, name, shadow, ...fns) { const M = new Mesher(seed); for (const fn of fns) { fn(M); yield; } const m = yield* M.meshSteps('ironhaven:' + name); m.castShadow = shadow; yield; return m; };
  const crowns = [], near = {}, far = {};
  near.garrison = [
    yield* mesh(35531, 'barracks', true, (M) => barracks(M, zone, true, frame), (M) => drill(frame(M, zone, true), lamps)),
    yield* mesh(35532, 'garrison', true, (M) => ramp(M, zone, true, frame, at, lamps), (M) => sheds(M, zone, true, frame, at)),
  ];
  near.close = [
    yield* mesh(35533, 'chapel', true, (M) => chapel(M, zone, true, frame, at), (M) => { const K = frame(M, zone, true); garden(K, crowns); churchyard(K, crowns); }),
    yield* mesh(35534, 'guild', true, (M) => guild(M, zone, true, frame, at, lamps), (M) => mageTower(M, zone, true, frame, lamps, sites), (M) => bridge(M, zone, true, frame, at, lamps)),
  ];
  const paving = yield* mesh(35535, 'garrison:paving', false, (M) => pave(M, STREETS.garrison, true), (M) => streetLamps(frame(M, zone, true), STREETS.garrison, lamps)), paving2 = yield* mesh(35536, 'close:paving', false, (M) => pave(M, STREETS.close, true), (M) => streetLamps(frame(M, zone, true), STREETS.close, lamps));
  near.garrison.push(paving); near.close.push(paving2); const leaves = crownsMesh(crowns, 250); if (leaves) near.close.push(leaves);
  yield; far.garrison = [yield* mesh(35537, 'garrison:far', false, (M) => barracks(M, null, false, frame), (M) => ramp(M, null, false, frame, at), (M) => sheds(M, null, false, frame, at), (M) => pave(M, STREETS.garrison, false))];
  far.close = [yield* mesh(35538, 'close:far', false, (M) => chapel(M, null, false, frame, at), (M) => guild(M, null, false, frame, at), (M) => mageTower(M, null, false, frame, null, sites), (M) => bridge(M, null, false, frame, at), (M) => pave(M, STREETS.close, false))]; yield;
  const light = globe();
  if (G.fx && G.fx.lamps) for (const l of lamps) { l.zone = 'ironhaven'; G.fx.lamps.push(l); }
  const root = new THREE.Object3D(); root.name = 'ironhaven:garrison:root'; root.isLOD = true; root.autoUpdate = true; for (const k of ['garrison', 'close']) root.add(...near[k], ...far[k]); root.add(light); g.add(root);
  const on = { garrison: null, close: null }; let hold = null;
  const set = (k, v) => { if (on[k] === v) return; on[k] = v; for (const m of near[k]) m.visible = v; for (const m of far[k]) m.visible = !v; };
  root.update = (camera) => { const p = camera.position; for (const k in HALF) { const [x0, x1, z0, z1] = HALF[k], d = Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1)); set(k, hold !== null ? hold : on[k] ? d < NEAR + 20 : d < NEAR); } };
  set('garrison', true); set('close', true);
  return { root, districts: D, watch: W, near, far, light, lamps, streets: STREETS, show: (mode) => { hold = mode === 'auto' ? null : mode === 'near'; if (hold !== null) for (const k in HALF) set(k, hold); }, ms: performance.now() - t0, took: { houses: t1 - t0 } };
}

export const GARRISON = {
  id: 'garrison', order: 8,
  build,
  paint(bare) { bare(bareGround()); },
  jumps({ facing, leaper, S }) {
    const setup = () => { leaper(200); S.c.glide = true; }, tw = about(7.6, BRIDGE.deg), front = GUILD.house;
    return {
      'ironhaven-garrison': { name: 'Ironhaven: the Barracks and the drill ground', what: 'A clear morning on the drill ground in the city’s north-east, facing the Barracks: three long ranges of dark stone round a gravel court, an arcade along their foot, a gatehouse in the middle with the garrison’s sign and its flag tower behind. Practice posts, archery targets and weapon racks stand about. Behind the roofs on the left is the crag and the ramp that carts take up to the Keep’s east gate: go out of the court by the gate behind you, turn right, right again, and walk up it. The door across the court opens on the mess. You have the great jump and the glide.', hour: 9.5, zone: 'ironhaven',
        say: 'The drill ground. The ramp up to the keep starts outside the gate, round to the west.', at: facing(DRILL.x - 14, DRILL.z + 20, DRILL.x - 5, DRILL.z - 29), setup },
      'ironhaven-close': { name: 'Ironhaven: the Close', what: 'Morning in the quiet north-west corner of the city, facing the Scholar’s Guild over its walled garden: the great window, the copper dome on its corner, and the mages’ tower with its globe of iron and brass rings. The chapel and its spire are behind you on the left. A stair up the outside of the Guild’s east wing reaches a terrace, and an iron stair winds from there up the tower to the High Bridge. The doors of the Guild’s library and of the chapel open. You have the great jump and the glide.', hour: 9.5, zone: 'ironhaven',
        say: 'The Close. The stair on the right of the Guild leads to the tower, and the tower to the bridge.', at: facing(-134.2, -442, front.x + 8, front.z - 8), setup },
      'ironhaven-highbridge': { name: 'Ironhaven: the High Bridge', what: 'A clear morning on the terrace at the head of the mages’ tower, 47 m over the lanes, facing along the High Bridge: an iron arch to the back door of the Keep on its crag. Walk over it, or jump from the rail and glide. The globe of rings is behind you. You have the great jump and the glide.', hour: 9.5, zone: 'ironhaven',
        say: 'The High Bridge. Walk across it to the keep.', at: facing(tw[0], tw[1], ...bridgeAt(50)), y: GUILD.tower.deck, setup },
    };
  },
};
