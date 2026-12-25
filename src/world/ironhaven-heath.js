/* Ironhaven, what lives on the heath, and what is worth reaching (Session 3571; laid out empty by Session 3580).
   docs/regions/ironhaven.md: "the region's own enemies, plants", and the bar's three places, one for each power.
   Everything this piece makes lives here, or in new files named `ironhaven-heath-*.js`:
     -reach.js   the eyrie (the glide), the old signal tower (the great jump) with the outlaws' camp under it, and the
                 broken pier (the tide and the wind's run)
     -finds.js   the drift, the boat, the shieling, the hide and the cairn
     -life.js    the deer, hares, birds, herons and the lake's fish (the region's one `life` table)
     -kit.js     what they are drawn and made solid with
   and this file: who fights out there, where, and the jump-ins.

   Who fights, all of the third tier (`tier`, world/ironhaven.js), existing kinds only. Every point was found by a script
   (thrown away) on ground that is dry, level and clear of trunks, at least 55 m from a road, 110 m from every jump-in,
   180 m from the walls' gates and 80 m from the farms' ground; the camp and the road's outlaws are placed by hand. The
   outlaws' camp is a band that is roused together (actors/band.js); a pack answers for itself. By night the dead stand
   about the Crypt of Embers (`Vigil`, called by the hour from main.js) and some of the outlaws come down to the road.
   Every number is a first guess and every name a draft */
import { G } from '../game/ctx.js';
import { give, equip } from '../game/state.js';
import { fillChest } from '../game/loot.js';
import { heightAt } from './land.js';
import { mapMark } from './mapmarks.js';
import { nearFar } from './ironhaven-outside-kit.js';
import { frame } from './ironhaven-heath-kit.js';
import { buildEyrie, buildLamp, buildPier, EYRIE, LAMP, PIER } from './ironhaven-heath-reach.js';
import { buildDrift, buildBoat, buildShieling, buildHide, buildCairn, BOAT, SHIELING, HIDE, DRIFT, driftAt } from './ironhaven-heath-finds.js';
import { IRONLIFE } from './ironhaven-heath-life.js';

/* ---------------- who fights ---------------- */
const WATCH = { lie: [-342, 662], road: [-292, 744], from: 20.5, to: 5 };   /* where some of the outlaws lie up by day, and the bank over the road they come down to by night */
/* a place of its own by the hour, as the Deepwood's den keeps its wolves (world/woodden.js, `denAt`): by day at the
   first, by night at the second, and an hour's walk between */
function watchAt(f, hour, out) {
  const h = hour, A = WATCH.lie, B = WATCH.road, on = h >= WATCH.from ? Math.min(1, h - WATCH.from) : h < WATCH.to ? 1 : h < WATCH.to + 1 ? 1 - (h - WATCH.to) : 0;
  const walk = on > 0 && on < 1, d = h >= WATCH.from ? 1 : -1, l = Math.hypot(B[0] - A[0], B[1] - A[1]);
  out.x = A[0] + (B[0] - A[0]) * on + f.slot[0]; out.z = A[1] + (B[1] - A[1]) * on + f.slot[1];
  out.yaw = walk ? Math.atan2(-(B[0] - A[0]) * d, -(B[1] - A[1]) * d) : on ? -1.4 : 2.6; out.pace = walk ? l / (((G.sky && G.sky.dayLength) || 2400) / 24) : 0;
  return out;
}
export const HEATH_PACKS = [
  { id: 'ih-westheath', who: ['alpha', 'wolf', 'wolf'], route: [[-724, 348], [-772, 306], [-762, 424]] },          // about the shieling
  { id: 'ih-southheath', kind: 'wolf', n: 3, route: [[250, 800], [330, 850], [360, 770]] },
  { id: 'ih-fareast', who: ['alpha', 'wolf', 'wolf'], route: [[820, 480], [880, 560], [800, 600]] },
  { id: 'ih-northfoot', kind: 'wolf', n: 3, route: [[600, -540], [680, -560], [650, -480]] },
  { id: 'ih-westshore', kind: 'boar', n: 3, route: [[-690, -330], [-640, -400], [-720, -420]] },
  { id: 'ih-eastshore', kind: 'boar', n: 3, route: [[830, 60], [860, 130], [800, 180]] },
  { id: 'ih-royale', who: ['bandit', 'archer', 'bandit'], route: [[860, -330], [900, -400]] },                       // off La Route Royale, past the farms
  { id: 'ih-watchers', who: ['bandit', 'archer', 'bandit'], route: [WATCH.lie, WATCH.road], at: watchAt },
  { id: 'ih-minebear', kind: 'bear', n: 1, route: [[-491, -736]] },
  { id: 'ih-deer', kind: 'deer', n: 3, route: [[-740, -78], [-746, -22]] },                                       // before the hide
];
const C = LAMP.camp;
export const CAMP_FOES = [   /* round their fire under the tower: the one with the shield, two blades, and two with bows who stand off */
  { id: 'heath:camp:0', kind: 'bandit', x: C.x - 1.9, z: C.z + 1.6, yaw: 2.4, shield: true, weapon: 'axe' },
  { id: 'heath:camp:1', kind: 'bandit', x: C.x + 2.3, z: C.z - 0.6, yaw: 1.7 },
  { id: 'heath:camp:2', kind: 'bandit', x: C.x + 3.2, z: C.z + 8.6, yaw: 3.0 },
  { id: 'heath:camp:3', kind: 'archer', x: C.x - 6.4, z: C.z + 6.8, yaw: 2.6 },
  { id: 'heath:camp:4', kind: 'archer', x: C.x + 9.5, z: C.z - 6.6, yaw: 3.6 },
].map((r) => ({ ...r, band: 'ih-camp' }));
const DRIFT_FOES = [[-1.7, 11.6, 0.5], [1.5, 9.8, -0.4]].map(([u, w, t], i) => { const p = driftAt(u, w); return { id: 'heath:drift:' + i, kind: 'dead', x: p[0], z: p[1], yaw: DRIFT.yaw + t }; });
/* the dead of the Crypt of Embers, about its court and its grey fields from dusk to dawn */
const CRYPT_FOES = [['dead', 512, 632, 1.3], ['dead', 517, 647, 1.9], ['dead', 498, 655, 0.4], ['wraith', 506, 612, 2.6], ['dead', 478, 628, 1.6]].map(([kind, x, z, yaw], i) => ({ id: 'heath:crypt:' + i, kind, x, z, yaw }));
export const darkHours = (h) => h >= 20 || h < 5.5;
export const Vigil = {
  on: null,
  update(hour, spawn) {
    if (!G.started || G.region !== 'ironhaven') { this.on = null; return; }
    const h = darkHours(hour); if (h === this.on) return;
    const first = this.on === null; this.on = h;
    if (h) { if (!first) spawn(true); return; }
    for (let i = G.foes.length - 1; i >= 0; i--) {   /* day: what is still standing goes, as the vale's shrine's Wraiths go (world/shrine.js) */
      const f = G.foes[i]; if (!String(f.id).startsWith('heath:crypt:')) continue;
      if (G.player && G.player.target === f) G.player.target = null;
      f.release(); f.dispose(); G.foes.splice(i, 1); const k = G.actors.indexOf(f); if (k >= 0) G.actors.splice(k, 1);
    }
  },
};

/* ---------------- what is built ---------------- */
/* what a piece of the city hands back is kept under the piece's own name, and only a region's own `chests` and the like
   are taken (world/regions.js, `raise`; game/play.js, on 'built'): this piece's are put with the region's before anyone
   listening is told */
/* what is found on foot, or behind one fight, is of the tier below the region's (`tier` in its row): only the three places a
   power reaches hold steel and the Crown's own. By the rule of game/loot.js either way */
const filled = (c) => (c.tier ? { ...c, ...fillChest(c, !!c.lock) } : c);
G.on('built', (id, out) => { const h = id === 'ironhaven' && out.heath; if (!h || h.told) return; h.told = true; out.chests = [...(out.chests || []), ...h.chests.map(filled)]; });

export const HEATH = {
  id: 'heath', order: 17,
  get foes() { const h = G.sky ? G.sky.hour : 12; return [...CAMP_FOES, ...DRIFT_FOES, ...(darkHours(h) ? CRYPT_FOES : [])]; },
  packs: HEATH_PACKS,
  life: () => IRONLIFE,
  paint(bare, stroke) {
    const c = LAMP.camp, dab = (f, u, w, wide) => { const F = frame(f.x, f.z, f.yaw), p = F(u, w), q = F(-u, w); stroke([{ x: p[0], z: p[1] }, { x: q[0], z: q[1] }], wide, '#ff0000', 0.7); };
    dab(BOAT, 1.5, -0.7, 2.6); dab(HIDE, 1.4, 0.3, 2.4); dab(SHIELING, 3.2, 0, 3.4);   /* no grass through a floor */
    bare([{ box: [LAMP.x - 5.4, LAMP.x + 5.4, LAMP.z - 5.4, LAMP.z + 5.4] }]);
    stroke([{ x: c.x - 3, z: c.z - 1 }, { x: c.x + 3.4, z: c.z + 2 }], 8, '#600000', 2); stroke([{ x: LAMP.x, z: LAMP.z + 6 }, { x: c.x, z: c.z }, { x: c.x - 24, z: c.z + 30 }, { x: -170, z: 652 }, { x: -262, z: 690 }], 1.8, '#600000', 0.8);
    const m = driftAt(0, -2), n = driftAt(0, 14); for (const dz of [-0.2, 2.6, 5.4]) stroke([{ x: n[0] - 2.6, z: n[1] + dz }, { x: n[0] + 2.6, z: n[1] + dz }], 3.6, '#ff0000', 0.7); stroke([{ x: n[0], z: n[1] }, { x: m[0], z: m[1] }], 3.4, '#ff0000', 0.7); stroke([{ x: m[0], z: m[1] }, { x: m[0] + 5, z: m[1] + 22 }, { x: m[0] + 26, z: m[1] + 44 }], 2, '#600000', 1.2);
  },
  build(g, zone) {
    const out = { chests: [], fires: [], smokes: [] };
    for (const make of [buildEyrie, buildLamp, buildPier, buildDrift, buildBoat, buildShieling, buildHide, buildCairn]) {
      const { mesh, at, far } = make(zone, out);
      if (far > 5000) { g.add(mesh); mesh.updateMatrixWorld(true); } else nearFar(g, mesh.name, at, mesh, new THREE.Object3D(), far);   /* the small ones are not drawn at all beyond where they are a few pixels */
    }
    for (const k of ['fires', 'smokes']) for (const f of out[k]) { f.zone = 'ironhaven'; G.fx[k].push(f); }
    if (!G.Lifts.list.some((l) => l.id === EYRIE.air.id)) G.Lifts.list.push(EYRIE.air);
    return out;
  },
  jumps({ facing, leaper, runner, S }) {
    const c = LAMP.camp, d = driftAt(1.2, -17);
    return {
      'ironhaven-heath': { name: 'The outlaws under the old tower', what: 'A clear morning on the ridge south of Ironhaven. Five outlaws have a camp about thirty metres ahead, under an old signal tower: one has a shield and two have bows, and they all come when one of them sees you. There is a locked box by their fire. The tower’s stair has fallen, and only the great jump reaches its top. You have the great jump and the glide.', hour: 8.3, zone: 'ironhaven',
        say: 'Five outlaws at the fire ahead. They come together. Afterwards: only the great jump reaches the top of the tower.',
        at: facing(c.x - 12, c.z + 36, c.x, c.z), setup() { leaper(200); S.c.glide = true; } },
      'ironhaven-eyrie': { name: 'Ironhaven: glide to the great nest', what: 'A clear morning on top of the city’s highest tower. Ahead, in the red cliff north-east of the city, a pillar of rock is broken off level, with a great nest and a chest on it. Glide to it: go to the big birds circling low by the cliff first, let the warm air there carry you up, then turn north to the nest. You have the glide and plenty of magicka.', hour: 8.3, zone: 'ironhaven',
        say: 'Jump and hold jump to glide. Make for the birds circling by the cliff: the air there lifts you. The nest is on the pillar behind them.',
        at: facing(21.4, -476.5, EYRIE.air.x, EYRIE.air.z), y: 341.1 /* on the parapet, in a gap of it: from behind it the wall fills the view */, setup() { leaper(200); S.c.leap = false; S.c.glide = true; } },
      'ironhaven-tideway': { name: 'Ironhaven: the broken pier at low water', what: 'Early morning on the north shore of the lake, at low water, where an old pier runs out from your feet. Its last span has fallen and sticks up like a ramp, with twelve metres of water between it and the pier’s head, where there is a ruined lamp-house and a chest. Hold sprint to run with the wind behind you, and jump at the top of the ramp. By mid-morning the pier is under water and there is no room to run. You have the wind’s run.', hour: 7, zone: 'ironhaven',
        say: 'Hold sprint all the way down the pier, and jump off the end of the ramp. Only at low water is there room to run.',
        at: facing(PIER.x, PIER.z0 - 7, PIER.x, 60), setup() { runner(200); } },
      'ironhaven-drift': { name: 'The miners’ tunnel under the red cliff', what: 'A clear morning at the foot of the cliffs west of the city, in front of a small mine tunnel propped with timber. It runs a dozen metres in under the rock. It is dark: you have a torch. Two of its dead are still inside, and so is a chest.', hour: 8.3, zone: 'ironhaven',
        say: 'Go in by the timbered mouth. Two are waiting in the dark at the end of it.',
        at: facing(d[0], d[1], DRIFT.x, DRIFT.z), setup() { leaper(200); S.c.glide = true; give('torch', 1, true); equip('torch'); } },
    };
  },
};
/* on the region's map: what is seen from far off. The finds are not marked. Names are drafts */
mapMark('ironhaven', 'The Brow Tower', LAMP.x, LAMP.z, 'post', { at: 'at the Brow Tower', near: 45, small: true, side: 'e' });
mapMark('ironhaven', 'The Broken Pier', PIER.x, 20, 'post', { at: 'at the Broken Pier', near: 50, small: true, side: 'w' });
