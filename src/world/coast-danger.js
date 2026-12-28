/* The Gilded Coast, piece 27: its danger, and a reason to leave its road (Session 3755). What a piece is and what its row
   may hold: the head of world/coast-parts.js. It has no ground of its own, being the corners the others left: where each
   thing is, and who is there, is coast-danger-plan.js; the camps are coast-danger-camps.js and the finds
   coast-danger-finds.js, made of what is in coast-danger-kit.js.
   Everyone here is of a kind that exists. Nobody stands within 80 m of a walker's way (coast-folk-plan.js), or on the city's
   ground. Two of the smugglers come with the dark and go with it, as the isle's dead do (coast-isle.js). Nothing is on a map */
import { G } from '../game/ctx.js';
import { S, give, equip } from '../game/state.js';
import { spawnFoes } from '../actors/foes.js';
import { band } from '../actors/band.js';
import { CART, PICNIC, POACH, DEN, GRAVES, BEACON, CORN, STACK, GUARD, COVE, PACKS, STACK_BOX, stackLand, cove, cleft, isDark } from './coast-danger-plan.js';
import { buildCamps, CAMP_FOES } from './coast-danger-camps.js';
import { buildFinds, DEN_FOES, GRAVE_FOES, COVE_DAY, COVE_DARK } from './coast-danger-finds.js';

for (const [id, at] of [['cart', CART], ['picnic', PICNIC], ['poach', POACH], ['cove', COVE]]) band('cd-' + id, { zone: 'coast', at: [at.x, at.z], far: 70, horn: null });
/* the Clearing Light (actors/sentinel.js), on the grass before the old arch, on the land side: seen from the path before it stirs */
const LIGHT = { id: 'coast:danger:light', kind: 'sentinel', x: GUARD.x, z: GUARD.z, yaw: Math.PI / 2, unique: true };
const NIGHT = 'coast:danger:cove:night:';
let was = null;
const hour = () => (G.sky ? G.sky.hour : S.w.hour || 12);
function dawn() {
  for (let i = G.foes.length - 1; i >= 0; i--) {
    const f = G.foes[i]; if (!String(f.id).startsWith(NIGHT)) continue;
    if (G.player && G.player.target === f) G.player.target = null;
    f.release(); f.dispose(); G.foes.splice(i, 1); const k = G.actors.indexOf(f); if (k >= 0) G.actors.splice(k, 1);
  }
}

export const DANGER = {
  id: 'danger', order: 27,
  land: [{ box: COVE.box, y: cove }, { box: STACK_BOX, y: stackLand }],
  clear: [{ x: CART.x, z: CART.z, r: 13 }, { x: PICNIC.x, z: PICNIC.z, r: 11 }, { x: POACH.x, z: POACH.z, r: 10 }, { x: DEN.x, z: DEN.z, r: 13 }, { x: GRAVES.x, z: GRAVES.z, r: 15 }, { x: BEACON.x, z: BEACON.z, r: 11 }, { x: CORN.x, z: CORN.z, r: 7 }, { box: [540, 662, 890, 934] }],
  paint(T) {
    for (const [p, r, c] of [[CART, 6, '#900000'], [PICNIC, 5, '#500000'], [POACH, 6.5, '#a00000'], [DEN, 7, '#a00000'], [BEACON, 6, '#700000'], [CORN, 2.6, '#900000'], [STACK, 6.5, '#d00000']]) T.disc(p.x, p.z, r, c, 2);
    T.disc(PICNIC.x, PICNIC.z, 2.6, '#ff0000', 0.6); T.disc(644, 912, 15, '#c00000', 3); T.stroke(T.pts([[553, 912], [580, cleft(580)], [605, cleft(605)], [628, 912]]), 2.6, '#b00000', 1);
  },
  get foes() { return [...CAMP_FOES, ...DEN_FOES, ...GRAVE_FOES, ...COVE_DAY, ...(isDark(hour()) ? COVE_DARK : []), LIGHT]; },
  packs: PACKS,
  life: () => ({ flocks: [{ x: CORN.x, z: CORN.z, y: 30, r: 9, n: 7, kind: 0 }, { x: GRAVES.x, z: GRAVES.z, y: 42, r: 26, n: 6, kind: 1 }] }),
  *build(g, zone) { was = null; const out = {}; yield* buildCamps(g, zone, out); yield* buildFinds(g, zone, out); for (const c of out.chests) if (c.under !== undefined) { c.up = c.under - zone.groundAt(c.x, c.z, 1e9); delete c.under; } return out; },
  /* the dark lets the other two in, and first light takes them */
  tick() {
    if (!G.started || G.zone !== 'coast') { was = null; return; }
    const n = isDark(hour()); if (n === was) return; const first = was === null; was = n;
    if (!n) dawn(); else if (!first || !G.foes.some((f) => String(f.id).startsWith(NIGHT))) spawnFoes(true);
  },
  jumps({ facing, seasoned }) {
    /* one who has got as far as the third tier: level 9 in Ironhaven's steel (as `cityward`, game/jumps.js), with the great jump and the glide to try */
    const setup = () => { seasoned(); for (const id of ['steel_sword', 'iron_shield', 'studded_coat']) { give(id, 1, true); equip(id); } const k = S.c.skills; k.blade = [45, 0]; k.guard = [32, 0]; k.acrobatics = [30, 0]; k.athletics = [28, 0]; S.c.level = 9; S.c.bonus.hp = 60; S.c.bonus.stam = 25; S.c.bonus.mp = 160; S.c.marks = 0; S.c.points = 0; S.c.leap = S.c.glide = true; }, zone = 'coast';
    return {
      'coast-carters': { name: 'The Gilded Coast: a stolen wagon', what: 'on the high grassland in the late afternoon, a short walk from two outlaws in steel living behind a merchant’s wagon that is not theirs. There is a locked chest behind it', hour: 17, zone, say: 'Touch one and the rest come.', at: facing(CART.x + 22, CART.z - 30, CART.x, CART.z), setup },
      'coast-picnic': { name: 'The Gilded Coast: somebody else’s supper', what: 'in the fields south of the capital, in the late afternoon. Two outlaws in steel have run off a rich family and are sitting at their picnic', hour: 16.3, zone, say: 'Two of them, and a chest.', at: facing(PICNIC.x - 28, PICNIC.z - 14, PICNIC.x, PICNIC.z), setup },
      'coast-poachers': { name: 'The Gilded Coast: the poachers', what: 'in the one small wood on the high grassland, in the morning. Two poachers have a fire in it, and two deer hung up', hour: 9.5, zone, say: 'Two in the trees ahead.', at: facing(POACH.x + 9, POACH.z - 27, POACH.x, POACH.z), setup },
      'coast-downs': { name: 'The Gilded Coast: the north downs', what: 'on open grassland above the city in the morning, before an old beacon tower whose stair has fallen. Only the great jump gets you up it. Wild boar are off to the right, two outlaws walk the grass on the left, and there are wolves farther on', hour: 10, zone, say: 'Hold jump to leap to the top.', at: facing(BEACON.x + 4, BEACON.z + 19, BEACON.x, BEACON.z), pitch: -0.1, setup },
      'coast-headland-guard': { name: 'The Gilded Coast: the guard of the arch', what: 'on the headland in the evening, before the old arch and the thing of light and bone that keeps it. It stirs when you come near', hour: 18.4, zone, say: 'Look first. It wakes at about seventeen metres.', at: facing(GUARD.x - 27, GUARD.z + 3, GUARD.x, GUARD.z), pitch: -0.06, setup },
      'coast-cove': { name: 'The Gilded Coast: the smugglers’ cove', what: 'at the top of a narrow cleft in the south cliffs, at night. At the foot of it is a small beach with a lantern on it, and four smugglers', hour: 22, zone, say: 'Go down toward the light.', at: facing(556, 912.6, 572, 916), setup },
      'coast-corn': { name: 'The Gilded Coast: a wagon in the wheat', what: 'in a field of wheat on a summer morning, where a wagon went off the track and was left. Rooks turn over it', hour: 10.5, zone, say: 'See what they left.', at: facing(CORN.x - 13, CORN.z + 9, CORN.x, CORN.z), setup },
      'coast-den': { name: 'The Gilded Coast: a den on the high grassland', what: 'on the high grassland south of the falls in the afternoon, before a heap of great rocks with two great wolves about its mouth', hour: 15, zone, say: 'What is under the rocks?', at: facing(DEN.x + 8, DEN.z - 34, DEN.x, DEN.z), setup },
      'coast-drowned': { name: 'The Gilded Coast: the sailors’ graves', what: 'on the cliff south of the harbour town late in the afternoon: a graveyard of drowned sailors with a ship’s mast for a cross, and two of them up and walking', hour: 17, zone, say: 'Two of them are up.', at: facing(404, 951, GRAVES.x, GRAVES.z), setup },
      'coast-stack': { name: 'The Gilded Coast: the rock off the headland', what: 'on the cliff north of the old arch in the afternoon. Out in the sea is a flat-topped rock with something red on it. The glide reaches it', hour: 15, zone, say: 'Run off the edge, then hold jump to glide to the rock.', at: facing(733, -940, 800, -960), setup: () => { setup(); S.c.leap = false; } },
    };
  },
};
