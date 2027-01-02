// Jump-ins: named moments of the game, each set up whole, so a thing can be judged from a link without playing up to it.
// index.html?jump=<id> opens one and index.html?jumps lists them. A jump is built with the game's own named changes (its
// quests are walked stage by stage, its things given and worn), on save rows of its own, so the player's save is never
// touched. Dying in a jump begins it again (game/play.js).
import { G } from './ctx.js';
import { asked, query, MOVED } from './late.js';
import { PATCHES } from '../world/herbs.js';
import { S, ITEMS, give, equip, setFlag, setBeside, earn, need, levelCost, majorsFor, drop, cool } from './state.js';
import { FIRST } from '../world/wayshrines.js';   /* the crypt's own (Session 3785) */
import { foundRest } from './state.js';   /* the rest's two jump-ins (Session 3459), on a line of its own */
import { setFoot, ownHorse, standHorse } from './state.js'; import { after } from './play.js';   /* the map's jump-in (Session 3492), and a horse of your own (Session 3578), on a line of its own */
import { WAYSHRINES, wakeOf } from '../world/wayshrines.js';   /* the wayshrines' two jump-ins (Session 3487), on a line of its own */
import { QUESTS, setStage, chooseSigil } from './quests.js';
import { startJump, wakeInCrypt, LOCKS, continueGame } from './play.js';
import { Save } from './save.js';
import { withOf, makeWith, rearm } from './actwith.js';   /* the first act with a bow, a staff or a wand (Session 3775), on a line of its own */
import { BEACH, FIELD, FOOT as LIFT_FOOT, COLUMNS as AIR } from '../world/updraft.js';
import { OLDGATE, GATE_FOES, GATE_MATES } from '../world/oldgate.js';
import { WIND_AT } from '../world/gatewind.js';   /* the Old Gate's wind (Session 3490) */
import { SECRET_AT } from '../world/gatesecret.js';   /* something hidden in it (Session 3521) */
import { FOLK, SITES, HALL, HOUSES, TORS, torFoot, PACKS, ROAM, roamAt, TALL, tallAt, SHRINE, shrineAt } from '../world/layout.js';
import { CLIMB, climbWorld } from '../world/layout.js';   /* the broken walk on the crypt hill (Session 3392), on a line of its own */
import { BARROW, barrowAt } from '../world/layout.js';   /* the barrow (Session 3389), on a line of its own */
import { CAVE, caveChest } from '../world/fallscave.js';   /* the cave behind the scarp fall, from inside (Session 3404), on a line of its own */
import { vcaveStand } from '../world/valecave.js';   /* the cave behind the vale's falls (Session 3428), on a line of its own */
import { PLACES, heightAt } from '../world/land.js';
import { FIELD_AT, HILL_AT } from './schoolfield.js';   /* the schools' practice field (Session 3601) */
import { DEEPWOOD } from '../world/deepwood.js';
import { LAIR } from '../world/lair.js';   /* the troll's lair (Session 3436) */
import { GREY_AT } from '../world/greywatch.js';   /* Greywatch, the fort (Session 3481) */
import { THORN } from '../world/thorngate.js';
import { meet, hourAt, topAt } from '../world/patrol.js';   /* the Crown's patrols (Session 3516), on a line of its own */
import { BRIDGE as DROICHEAD_BRIDGE } from '../world/droichead.js';   /* (Session 3516) on a line of its own */   /* Thorngate (Session 3482), on a line of its own */
import { lodger } from '../world/lodgings.js';   /* what the two rooms to rent are tried with (Session 3603), on a line of its own */
import { bedRoom } from '../world/beds.js';   /* the towns' beds (Session 3502), on a line of its own */
import { KILN, kilnLook } from '../world/kiln.js';
import { COURT, courtAt, courtY, roofY } from '../world/duelcourt.js';   /* the sword court (Session 4056), on a line of its own */
import { GATE2 } from '../world/gate2.js';   /* the lesser gate (Session 3437), on a line of its own */
import { AT as WICK_AT } from '../world/hearthwick.js';   /* Hearthwick (Session 3480), on a line of its own */
import { GRISE_AT } from '../world/portegrise.js';
import { PLAN } from '../world/ironhaven.js';   /* Ironhaven's land (Session 3530), on a line of its own */   /* La Porte Grise (Session 3484), on a line of its own */
import { isNear, bring } from '../world/regions.js';
import { FAR, whenFar } from '../world/far.js';   /* Ironhaven's pieces, whose jump-ins are laid in below when they have come (Session 3669) */
import { RUIN_AT } from '../world/gate2ruin.js';
import { CAMPS } from '../world/woodcamps.js';
import { FLASK_MEN } from '../actors/foes.js';   /* the jump `flask` (Session 3447), on a line of its own */
import { WOOD_AT } from '../world/woodlife.js';   /* the Deepwood's wildlife (Session 3493), on a line of its own */
import { LOOKOUT } from '../world/lookout.js';   /* the hunters' lookout (Session 3403), on a line of its own */
import { standAt as RING_AT } from '../world/circle.js';   /* the Standing Stones (Session 3483), on a line of its own */
import { RIDE, standings } from '../world/greatwood.js';   /* the ride through the great trees (Session 3426), on a line of its own */
standings(() => Object.values(JUMPS).filter((j) => j.zone === 'deepwood' && j.at).map((j) => j.keep || j.at));   /* the great trees keep off every Deepwood jump-in: a new one needs no line here */
import { gateGives } from './gatecast.js';
import { gateCastJumps } from './gatecastjumps.js';   /* what a great gate gives to cast (Session 3912), on a line of its own */
import { Loading } from '../ui/loading.js';   /* the page over a long wait (Session 3961), on a line of its own */
import { saveJumps } from './savejumps.js';   /* the saves' page and the challenge (Session 3598), on a line of its own */
import { stoneJumps } from '../world/oldstones-jumps.js';   /* the old stones (Session 3826), on a line of its own */
import { actJumps } from './actjumps.js';   /* the first act joined, end to end (Session 3700), on a line of its own */
import { anew } from './act-one.js';
import { titanFightJumps } from '../actors/titan-fight.js';   /* and his fight (Session 4036), on a line of its own */
import { titanJumps } from '../actors/titan.js';   /* the giant of 130 metres (Session 3981), on a line of its own */
import { sealJumps } from './sealjumps.js';   /* the seal at the end of a great gate (Session 3913), on a line of its own */
import { climbLook } from './climblook.js';   /* four things to climb, side by side (Session 3905) */
import { runLook } from './runlook.js';   /* how a body runs, the new way and the old (Session 4094) */
import { markJumps } from './markjumps.js';   /* the marks in the world (Session 3977), on a line of its own */
import { aimJumps, headJumps, weakJumps } from './aimjumps.js';   /* a staff and a wand aimed (Session 3896), on a line of its own */
import { coldJumps } from './coldjumps.js';   /* the cold (Session 3988), on a line of its own */
import { roofJumps } from './roofjumps.js';   /* roofs and wall tops (Session 4085) */
import { lockJumps } from './lockjumps.js';   /* the lock moved from one to the next (Session 3857), on a line of its own */
import { gradeJumps } from './grades.js';   /* enemies by grade (Session 3852), on a line of its own */
import { sitterJumps } from './sitterjumps.js';   /* the four by the old stones (Session 3830), on a line of its own */
import { wickJumps } from './wickjumps.js';   /* Hearthwick's people (Session 3901), on a line of its own */
import { voiceJumps } from './voicejump.js';   /* the recorded voices (Session 3935), on a line of its own */
import { mapJumps } from './mapjumps.js';   /* the towns' maps (Session 3975) */
import { waterJumps } from '../world/seawaters-jumps.js';   /* the five waters of the wide sea (Session 4173) */
import { whaleJumps } from '../world/seawhales.js';   /* the whales' road (Session 4187) */
import { squallJumps } from '../world/seasquall.js';   /* weather at sea that one can see coming (Session 4188) */
import { roadJumps } from './roadjumps.js';   /* the small things on the long roads (Session 3870) */
import { metalJumps } from './metaljumps.js';   /* the ladder of metals (Session 3950) */
import { treasureJumps } from './treasurejumps.js';   /* the eight treasures (Session 3859) */
import { shipJumps } from './shipjumps.js';   /* a ship to steer (Session 3698), on a line of its own */
import { burnedJumps } from './burnedjumps.js';   /* the burned village (Session 3687), on a line of its own */
import { bookJumps } from './bookjumps.js';   /* the journal's jump-in and market day's (Session 3594), on a line of its own */
import { fadeTo as chaseFade } from './play.js';   /* a chase over Ironhaven's roofs, to try (Session 3652), on a line of its own */
import { stockStands } from '../world/livestock.js';   /* the farms' animals keep off every jump-in's stand (Session 3586), on a line of its own */
stockStands((region) => Object.values(JUMPS).filter((j) => (j.zone || 'vale') === region && j.at).map((j) => j.at));
import { Opening, GLASS } from './opening.js';
import { Feast, FEAST, FEAST_AT } from './feast.js';   /* Varek's first meeting, two drafts on a stage (Session 3431), on a line of its own */
import { CRYPT } from '../world/crypt.js';
import { aqueductAt } from '../world/aqueduct.js';
import { FARMSTEAD, farmAt } from '../world/farmstead.js';
import { HERMITAGE, hermitAt } from '../world/hermitage.js';   /* the hermit's garden (Session 3417), on a line of its own */
import { MILL, millRound } from '../world/mill.js';   /* the old windmill (Session 3440), on a line of its own */
import { WOODCUT } from '../world/woodcut.js';   /* the woodcutters' clearing (Session 3505), on a line of its own */
import { QUARRY, at as quarryAt } from '../world/quarry.js';   /* the old quarry (Session 3506), on a line of its own */
import { RATH } from '../world/rath.js';   /* the ring fort (Session 3551), on a line of its own */
import { WHALE, whaleAt } from '../world/whale.js';   /* the whale's bones (Session 3557), on a line of its own */
import { CAMP, PIT } from '../world/valefour.js';   /* what lives in the vale's four newest places (Session 3565), on a line of its own */
import { SWALLOW, swallowAt } from '../world/sinkhole.js';   /* the swallow hole (Session 3559), on a line of its own */
import { OAK, oakAt } from '../world/oldoak.js';   /* the old oak (Session 3560), on a line of its own */
import { CHAPEL, chapelAt } from '../world/chapel.js';   /* the chapel in the wood (Session 3581), on a line of its own */
import { ENGINE, engineAt } from '../world/engine.js';   /* the old war engine (Session 3608), on a line of its own */
import { COLUMNS, columnsAt } from '../world/columns.js';   /* the basalt columns (Session 3631), on a line of its own */
import { TOWER, towerAt, towerTreads, towerBase } from '../world/roundtower.js';   /* the round tower (Session 3637), on a line of its own */
import { THEATRE, theatreAt } from '../world/theatre.js';   /* the old theatre (Session 3639), on a line of its own */
import { CARAVAN, caravanAt, thingAt } from '../world/caravan.js';   /* the broken caravan (Session 3692), on a line of its own */
import { BOULDERS, bouldersAt } from '../world/boulders.js';   /* the rockfall (Session 3695), on a line of its own */
import { MINEHEAD, mineAt } from '../world/minehead.js';   /* the old mine head (Session 3713), on a line of its own */
import { CRANNOG, crannogAt } from '../world/crannog.js';   /* the crannog (Session 3752), on a line of its own */
import { BARN, barnAt, barnBase, loftY } from '../world/barn.js';   /* the old tithe barn (Session 3772), on a line of its own */
import { HUNTLODGE, lodgeAt, lodgeBase } from '../world/huntlodge.js';   /* the old hunting lodge (Session 3820), on a line of its own */
import { TILTYARD, tiltAt, tiltBase } from '../world/tiltyard.js';   /* the old tiltyard (Session 3865), on a line of its own */
import { CLIFFSTAIR, stairPlan } from '../world/cliffstair.js';   /* the cliff stair (Session 3883), on a line of its own */
import { KEEPWORKS, keepAt, keepBase } from '../world/keepworks.js';   /* the unfinished keep (Session 3889), on a line of its own */
import { DOVECOTE, doveAt, doveBase } from '../world/dovecote.js';   /* the old dovecote (Session 4109), on a line of its own */
import { HAMLET, jettyAt } from '../world/layout.js';
import { ROPE as RM_ROPE, FLAG as RM_FLAG, TAKEN as RM_TAKEN, JOB as RM_JOB } from '../world/redmouth.js';   /* Redmouth's rope and its two states (Session 3486), on a line of its own */
import { SKERRY } from '../world/harbour.js';
import { WRECK } from '../world/wreck.js';
import { MERE } from '../world/mere.js';
import { VAREK_AT } from '../actors/varek.js';   /* where Varek stands on his jump-in (Session 3430), on a line of its own */
import { DUEL, DUELS, duelDay } from '../actors/duelist.js';   /* where the duelist stands on its jump-in (Session 3401), on a line of its own */
import { LINE as STONES_LINE } from '../world/stones.js';
import { roadAt, roadShore, ROAD_YAW } from '../world/oldroad.js';   /* the old road over the bay (Session 3421), on a line of its own */
import { HOLLOW } from '../world/hollow.js';
import { findDay } from '../render/weather.js';
import { STALKER_AT } from '../actors/stalker.js';
import { SPIDER_AT, webbed } from '../actors/spider.js';   /* the giant spider's jump-ins (Session 3449), on a line of its own */
import { NESTS } from '../world/nests.js';   /* and its largest nest, on a line of its own */
import { BEARS, huntAt } from '../world/wild.js';
import { COLOSSUS_AT } from '../actors/colossus.js';   /* where the stone giant's floor is laid on its jump-ins (Session 3593), on a line of its own */
import { EMBER_AT } from '../actors/ember.js';   /* where the fire elemental stands on its jump-in (Session 3412), on a line of its own */
import { faolchuFlags } from '../actors/faolchu.js';   /* and the Faolchú (Session 3681) */
import { ICE_AT } from '../actors/ice.js';   /* and the creature of ice (Session 3592) */
import { MIMIC_AT } from '../actors/mimic.js';   /* where you stand in the mimic's cellar (Session 3411), on a line of its own */
import { seedWith, hauntOf } from './mimics.js';   /* a world in which the den holds a mimic, and where it stands (Session 3435), on a line of its own */
import { WOODDEN } from '../world/woodden.js';   /* the Deepwood's wolf den, inside (Session 3522), on a line of its own */
import { PADDOCK } from '../world/paddock.js';   /* the horses' paddock (Session 3485), on a line of its own */
import { PRICE } from './horses.js';   /* what a horse costs (Session 3578), on a line of its own */
import { startUnder } from './diving.js';   /* under the water, on its test links (Session 3614), on a line of its own */
import { STAND as DIVE_STAND, MOUTH as DIVE_MOUTH } from '../world/divesite.js';
import { RIDE_AT } from './ride.js';   /* riding, on a test link (Session 3517), on a line of its own */
import { GARG_AT } from '../actors/gargoyle.js';   /* where the gargoyle's court stands on its jump-in (Session 3410), on a line of its own */
import { SHOW, FIGHT, deckTop, OUTLAWS } from '../actors/people.js';   /* where the new figure's row of bodies stands (Session 3536), on a line of its own */
import { eyesJump } from '../actors/gaze-show.js';   /* eyes that look at things (Session 3617), on a line of its own */
import { facesJump, sixJump, actAs } from '../actors/faces-show.js';   /* the range of faces (Session 3647), on a line of its own */
import { moodsJump } from '../actors/mood-show.js';   /* faces that show what they feel (Session 3646), on a line of its own */
import { clothesJump } from '../actors/figure-show.js';   /* the new figure in everyone's clothes (Session 3611), on a line of its own */
import { STATUE_AT } from '../world/aldred-at.js';   /* where Aldred's statue stands on its jump-in (Session 3526), on a line of its own */

// what the address asked for: a jump's id, '' for the list, or null for the game as it is

// ---- where to stand
// before one of the folk, facing them
const before = (id, d = 2.3) => { const f = FOLK[id]; return [f.x - Math.sin(f.yaw) * d, f.z - Math.cos(f.yaw) * d, f.yaw + Math.PI]; };
// at (x, z), facing (tx, tz)
const TOR_JUMPS = {
  'tor-knoll': ['The tor on the knoll', 'A knoll between the village and An Dearg, south of the bridge: a tor of stacked slabs, three to climb round to its top, a chest, and the village and the bridge below.'],
  'tor-rise': ['The tor west of the river', 'A rise in the open ground west of An Dearg, north of the bridge: a tor of stacked slabs, four to climb round to its top, a chest, and the vale both ways.'],
  'tor-east': ['The tor off the east road', 'A rise just south of the east road, out past the bridge: a tor of stacked slabs, four to climb round to its top, a chest, and the river and the Greywood beyond.'],
  'tor-river': ['The tor by the upper river', 'West of An Dearg where it comes down from the falls: a tor of stacked slabs, three to climb round to its top, a chest, and the north wall close.'],
};
const facing = (x, z, tx, tz) => [x, z, Math.atan2(-(tx - x), -(tz - z))];
{ const m = meet('vale', 1, 8, 17), q = meet('vale', 1, 8, 0), dx = (q[0] - m[0]) / 17, dz = (q[1] - m[1]) / 17; OUTLAWS.soldiers = [q[0] - dz * 15, q[1] + dx * 15, Math.atan2(-dz, dx)]; }   /* the outlaws of `people-soldiers`, fifteen metres off the road beside the patrol (Session 3610) */
/* the two riding links (Session 3517): where you stand, and the horse a stride to your right, facing the way you do */
const RIDE_ROAD = facing(476, 396.2, 440, 393.6), RIDE_WOOD = facing(-370, -660, -340, -660);
for (const [k, a] of [['road', RIDE_ROAD], ['wood', RIDE_WOOD]]) RIDE_AT[k] = [[a[0] + Math.cos(a[2]) * 1.7, a[1] - Math.sin(a[2]) * 1.7, a[2], 'plain']];
/* the giant hare's two (Session 3808): the south field, looking west over its wall, and she stands across your way six metres on; with a horse behind her on the second */
const HARE_AT = [-172, 262, Math.PI / 2];
for (const [k, h] of [['hare', []], ['hare-horse', [[-178.5, 265.4, 0.35, 'plain']]]]) { RIDE_AT[k] = [[-178.5, 260.2, 0.35, 'hare'], ...h]; RIDE_AT[k].zone = 'vale'; }
/* and her chase at the ring fort (Session 3808; game/harehunt.js): in the pen before the gap; and she cornered behind the round house */
const CHASE_AT = [-816, -318, Math.PI / 2], CORNERED = [-900.4, -328.4, 2.75];
const HARE_WOOD = facing(-752, -270, -728, -173); RIDE_AT['hare-wood'] = [[HARE_WOOD[0] + Math.cos(HARE_WOOD[2]) * 1.8, HARE_WOOD[1] - Math.sin(HARE_WOOD[2]) * 1.8, HARE_WOOD[2], 'hare']]; RIDE_AT['hare-wood'].zone = 'vale';
RIDE_AT['hare-chase'] = [[-831.5, -319, 1.2, 'hare']]; RIDE_AT['hare-stone'] = [[-904, -319, 0.2, 'hare']]; RIDE_AT['hare-chase'].zone = RIDE_AT['hare-stone'].zone = 'vale';
const hunting = (kind) => { blooded(); S.w.day = 1; for (let i = 0; i < 4; i++) S.w.dead['rath:' + i] = true; setFlag('ride', 'hare-' + kind); setFlag('harehunt', kind); };
/* the two links with a horse of your own (Session 3578): the road by the pass, and the vale's road with the horse left on it */
const TOWN_RIDE = [0, -106, 0];   /* the foot of Ironhaven's main street (Session 3645) */
const OWN_ROAD = facing(935, 366.6, 1000, 362), besideMe = (zone, a) => { const x = a[0] + Math.cos(a[2]) * 1.8, z = a[1] - Math.sin(a[2]) * 1.8; return { zone, x, y: 60, z, yaw: a[2] }; };
const LEFT_AT = [facing(-51.5, 244, -50, 200), { zone: 'vale', x: -50, y: 60, z: 303, yaw: 0 }];
/* and three to choose from (Session 3533), side by side across the road six metres ahead, facing the way you do */
RIDE_AT.pick = ['quick', 'plain', 'steady'].map((h, i) => [RIDE_ROAD[0] - Math.sin(RIDE_ROAD[2]) * 6 + Math.cos(RIDE_ROAD[2]) * (i - 1) * 2.7, RIDE_ROAD[1] - Math.cos(RIDE_ROAD[2]) * 6 - Math.sin(RIDE_ROAD[2]) * (i - 1) * 2.7, RIDE_ROAD[2], h]);
/* where the Deepwood's three music jump-ins stand (Session 3494): on the road in the farmland, by An Dearg in the open wood, and on the ride under the great trees */
const WOOD_MUSIC = { road: facing(640, 397, 560, 402), wood: facing(66, -204, 52, -240), deep: facing(-478, -700, -530, -730) };
const IRON_MUSIC = { brow: facing(PLAN.brow.x, PLAN.brow.z, 30, -300) };   /* Ironhaven's (Session 3570) */
const WICK_MUSIC = { road: facing(507, 398.2, 420, 392) };   /* Hearthwick's (Session 3523) */
// in the wolves' den, on the west side of its chamber, looking between the den's chest at the back and the place across from it (Session 3435)
const WILD_AT = (() => { const h = hauntOf('den').at(); return facing(SITES.den.x - 1.4, SITES.den.z - 34.2, (h.x + SITES.den.x - 0.95) / 2, SITES.den.z - 36.75); })();
const SEA_AIR = AIR.find((l) => l.id === 'vale-stack');   // the column off the spit (world/updraft.js)
const STONES_AT = STONES_LINE.start;
// out from the tall ruin's face k, facing its middle (Session 3354)
const TALL_FACE = (k, t) => { const [x, z] = tallAt(k, TALL.ap + 9, t); return Math.atan2(-(TALL.x - x), -(TALL.z - z)); };
// in the old watchtower's own frame (it stands turned 0.3; +z is out of its south wall)
const inRuin = (lx, lz) => [SITES.ruin.x + lx * Math.cos(0.3) + lz * Math.sin(0.3), SITES.ruin.z - lx * Math.sin(0.3) + lz * Math.cos(0.3)];
// inside a house, at (lx, lz) in its own frame (x along it, -z out of its door), facing (tx, tz) in the same
// the watchtower's fights: west of the ruin, 22 m out and 15 m from the nearest of its five, who are all in the first
// frame and have seen you within about three seconds (Session 3328: it was 40 m out, 33 m from the nearest, and nobody
// came in a minute: the critic, 19 and 20 Dec)
const TOWER_AT = facing(SITES.ruin.x - 22, SITES.ruin.z + 6, SITES.ruin.x, SITES.ruin.z);
// the bridge's fights: over it, on the road north, 25 m short of its two wolves (road:0 and road:1) and off their line, so
// that both stand in the first frame either side of you, just beyond what they see (Session 3223: the bridge's own end
// was 105 m from them, and no wolf was in view)
const WOLVES = facing(SITES.bridge.x + 38, SITES.bridge.z - 46, SITES.bridge.x + 64, SITES.bridge.z - 64);
// before a roaming pack (world/layout.js, `PACKS`) as it stands at `hour`: `d` metres from its middle and facing it, on
// the leg of its round it has just walked or, with `ahead`, the one it is on or takes next. Both are ground found clear for it
/* the hour of the patrol's first day at which it is a minute short of the middle of Droichead's bridge (world/patrol.js) */
const WOOD_PATROL_H = +(hourAt('deepwood', 1, DROICHEAD_BRIDGE.x, DROICHEAD_BRIDGE.z) - 0.12).toFixed(2);
const beforePack = (id, hour, d, ahead, of = PACKS.vale) => {
  const i = of.findIndex((q) => q.id === id), R = of[i].route, n = R.length, ph = (i * 0.37) % ROAM.every, q = roamAt(R, hour, ph);
  const leg = Math.min(n - 1, Math.floor(((((hour + ph) % ROAM.every) + ROAM.every) % ROAM.every) / (ROAM.every / n))), far = (b) => Math.hypot(b[0] - q.x, b[1] - q.z);
  const prev = R[leg], next = R[(leg + 1) % n], b = ahead ? (far(next) > 1 ? next : R[(leg + 2) % n]) : far(prev) > 1 ? prev : next, m = far(b) || 1;
  return facing(q.x + (b[0] - q.x) / m * d, q.z + (b[1] - q.z) / m * d, q.x, q.z);
};
const inside = (id, lx, lz, tx, tz) => { const h = HOUSES.find((q) => q.id === id), c = Math.cos(h.yaw), s = Math.sin(h.yaw), W = (x, z) => [h.x + x * c + z * s, h.z - x * s + z * c]; return facing(...W(lx, lz), ...W(tx, tz)); };

// ---- what has happened by then. A jump makes a save, as a new game does, so skill levels are written straight in;
// everything else goes through the named changes. The levels are the ones the curve gives a character by that point of
// the vale (tools/curve.mjs prints them; Session 3166), a little raised in guard and roll for a hand that uses both.
const upTo = (q, s) => { for (const k of Object.keys(QUESTS[q].stages).map(Number).sort((a, b) => a - b)) if (k <= s) setStage(q, k); };
const met = (...ids) => { for (const id of ids) S.c.met[id] = true; };
const lost = (e) => { console.error('jump', e); (G.errs || (G.errs = [])).push(String(e && e.stack || e)); };   /* a module a jump-in fetches that did not come (Session 3680) */
const carry = (...ids) => { for (const id of ids) { give(id, 1, true); if (ITEMS[id].type !== 'potion') equip(id); } };
const hand = (blade, guard, acrobatics, athletics, level, hp, stam) => {
  const k = S.c.skills; k.blade = [blade, 0]; k.guard = [guard, 0]; k.acrobatics = [acrobatics, 0]; k.athletics = [athletics, 0];
  S.c.level = level; S.c.bonus.hp = hp; S.c.bonus.stam = stam; S.c.marks = 0; S.c.points = 0;
};
// has come down the hill and seen the village
function arrived() { upTo('out_of_dark', 100); }
// has done Bram's five and carries his iron, with the forge hammer he sent you in with still in the pack
function blooded() { arrived(); met('bram'); upTo('first_blood', 100); upTo('strange_markings', 5); give('smith_hammer', 1, true); carry('iron_sword'); earn(30, true); hand(22, 16, 16, 16, 3, 10, 10); }
// has heard Edna out and dressed for the keeper
function seasoned() { blooded(); met('edna', 'captain'); upTo('strange_markings', 10); carry('round_shield', 'leather_jerkin'); earn(30, true); hand(32, 18, 18, 18, 5, 30, 10); }
// as far as the city: Ironhaven's steel, a coat with studs in it, and the hand that has come with the road (Session 3681)
function cityward() { seasoned(); carry('steel_sword', 'iron_shield', 'studded_coat'); hand(45, 32, 30, 28, 9, 60, 25); }
/* the Old Gate cleared to its keeper's ground, and the Sky Leviathan before it (Session 3671) */
function leviathans() { seasoned(); hand(40, 28, 28, 28, 9, 50, 30); carry('steel_sword', 'steel_shield'); setFlag('been_inside'); for (let i = 0; i < 9; i++) S.w.dead['hall:' + i] = true; S.w.dead['wraith:0'] = S.w.dead['wraith:1'] = S.w.dead.warden = true; for (const o of GATE_FOES) S.w.dead[o.id] = true; setFlag('leviathan'); }
// the keeper is down and the ring is under the hand
function keeperDown() { seasoned(); for (let i = 0; i < 9; i++) S.w.dead['hall:' + i] = true; S.w.dead['wraith:0'] = S.w.dead['wraith:1'] = true; S.w.dead.warden = true; setFlag('warden_dead'); setFlag('been_inside'); upTo('strange_markings', 20); carry('warden_brand'); give('ember', 3, true); earn(120, true); }

// the nave walked and its keeper down, with nothing taken from the ring: the keeper's ground, for the Clearing Light (Session 3399)
function lightsGround() { blooded(); setFlag('been_inside'); for (let i = 0; i < 9; i++) S.w.dead['hall:' + i] = true; S.w.dead['wraith:0'] = S.w.dead['wraith:1'] = true; S.w.dead.warden = true; setFlag('sentinel'); }

// one rise short of a level, and one jump short of that rise; an axe in the pack, for the skill a sword does not teach
function oneShort() { blooded(); give('wood_axe', 1, true); S.c.marks = levelCost(S.c.level) - 1; const a = S.c.skills.acrobatics; a[1] = need(a[0]) - 0.3; }

// the glide, a prototype (Session 3156): a jump-in is the only way to have it, with the magicka named
function glider(mp) { blooded(); S.c.glide = true; S.c.bonus.mp = mp - 40; }
// the great jump, a prototype (Session 3325): had only from a jump-in, as the glide is (LEAP, actors/player.js); the
// foot of the falls, with the ledge 58 m overhead and the pool beside
function leaper(mp) { blooded(); S.c.leap = true; S.c.bonus.mp = mp - 40; }
const LEAP_AT = [-74, -394, 0.2];
// the wind's run, a prototype (Session 3352): had only from a jump-in, as the other two are (SWIFT, actors/player.js)
function runner(mp) { blooded(); S.c.swift = true; S.c.bonus.mp = mp - 40; }
/* the six schools' powers, prototypes (Session 3601): had only from these links. Every weapon in the pack, the three ways of
   moving that were already built, a pool of a hundred, and one school lit on the blade in hand (game/schools.js) */
function schooled(school, weapon = 'iron_sword', foes = true) {
  blooded(); for (const id of ['iron_greatsword', 'hunting_bow', 'old_staff', 'old_wand', 'iron_dagger']) give(id, 1, true); give('arrow', 60, true);
  S.c.equip.shield = null; if (S.c.equip.weapon !== weapon) equip(weapon); S.c.glide = S.c.leap = S.c.swift = true; S.c.bonus.mp = 60; S.c.schools = true; S.c.schoolsBegin = { school }; if (foes) setFlag('school_field');
}
const SCHOOL_KEYS = ' The panel at the bottom right says what is on each key: 1 to 6 choose a school, which changes your sprint, your jump or your dodge; F is its big act, Z changes your weapon, N brings the enemies back, B makes magicka endless, L gives you the wind’s sprint, the great jump and the glide all at once instead, with V for the lit school’s own way of moving.';
const SCHOOL_SAY = '1 to 6 choose a school. F is the big act, Z changes weapon, N brings enemies back, L changes how you move.';
const schoolOn = (name, school, what, weapon) => ({ name, what: what + SCHOOL_KEYS, hour: 10.5, say: SCHOOL_SAY, at: FIELD_AT, setup() { schooled(school, weapon); } });
const GLIDE_SAY = 'Hold jump in the air to glide. With forward held, hold left or right, or turn the view to one side and leave it there, to bank into a turn. Hold sprint to go faster whichever way you are going, for more magicka. Press no direction and you float straight down; press back, left or right alone and you drift that way, still facing where you look. Let go of jump to drop, hold again to be caught. Spent, you fall.';

/* one who wakes in the crypt has what was laid on them and the clothes they lie in: the loaves and the coins a new
   character begins with on the hill are in the crypt's chest instead (`wake` in game/state.js) */
/* how far one is into the crypt (Session 3785): 1 the grille is unlocked, 2 the hall's three are down, 3 and one has rested at its
   wayshrine, 4 and the two at prayer are behind one, 5 and the last two are down */
const crypt = (n) => { if (n > 0) { setFlag('crypt_grille'); S.w.taken['chest:crypt-gifts'] = S.w.taken['chest:crypt-box'] = true; give('torch', 1, true); give('leather_cap', 1, true); give('bread', 2, true); earn(12, true); } for (const [k, ids] of [[2, [0, 1, 2]], [4, [3, 4]], [5, [5, 6]]]) if (n >= k) for (const i of ids) S.w.dead['crypt:' + i] = true; if (n > 2) { setFlag('crypt_shrine'); foundRest(FIRST.id); S.w.restAt = FIRST.id; } };
const UNDER = { wake: 'crypt' }, WAKING = { zone: 'crypt', at: CRYPT.wake, make: UNDER, open() { wakeInCrypt(); } };
/* what the jump `loot` lays out, a row for each step from plain to prized (Session 3294): one of every shape a thing
   on the ground has. Nothing a quest wants is among them: holding one would move its quest */
const LOOT_ROWS = [
  [['gold', 1], ['gold', 5], ['gold', 20], ['bread', 2], ['venison', 1], ['draught', 1], ['yarrow', 1], ['moonwort', 1]],
  [['wolf_pelt', 1], ['boar_tusk', 1], ['ember', 1], ['arrow', 5], ['rusty_sword', 1], ['torch', 1], ['book_stones', 1], ['apple', 1]],
  [['leather_cap', 1], ['old_staff', 1], ['hunting_bow', 1], ['iron_sword', 1], ['round_shield', 1], ['ash_charm', 1], ['hide_gauntlets', 1], ['leather_greaves', 1]],
  [['leather_jerkin', 1], ['steel_sword', 1], ['kettle_hat', 1], ['iron_greatsword', 1], ['iron_gauntlets', 1], ['crown_helm', 1]],
  [['crown_mail', 1], ['warden_brand', 1]],
];
/* the better gear (Session 3591): on level grass north of the road, two rows lying before you, iron nearer and steel beyond,
   and the road's two wolves past them; and the character the three jump-ins share, who has every weapon's skill alike */
const CLOAK_IDS = ['blue_cloak', 'sack_cape', 'hide_cloak', 'striped_cloak', 'check_cloak', 'fur_cloak', 'crimson_cloak', 'sea_cloak', 'moth_cloak', 'feather_cloak', 'ember_cloak'];
const GEAR_AT = facing(152, -78, 168, -36);
const GEAR_ROWS = [['iron_axe', 'yew_bow', 'iron_staff', 'iron_wand', 'iron_shield'], ['steel_dagger', 'steel_axe', 'steel_mace', 'steel_greatsword', 'war_bow', 'steel_staff', 'steel_wand', 'steel_shield']];
const GEAR_WORN = ['steel_gauntlets', 'steel_greaves', 'deerhide_hood', 'studded_coat', 'deerhide_gloves', 'deerhide_boots', 'amber_charm', 'silver_charm'];
function geared() { seasoned(); const k = S.c.skills; for (const q of ['blunt', 'bow', 'arcana', 'armour']) k[q] = [32, 0]; S.c.bonus.mp = 20; give('arrow', 40, true); }
export const JUMPS = {
  /* the opening (docs/story/the-opening.md, Session 3272): a scene of its own, which `open` begins once the jump has stood
     a new character up. Stepping off the glass, or skipping it, is a new game by the crypt on the jump's own rows */
  opening: { name: 'The opening', what: 'How a new game begins: a floor of clear glass in a black void, the valley far below. First you choose how you look, on your own body. Then four things to take one of, and a voice that asks your name and what you want. Step off the edge and you wake on a slab inside the crypt, to climb out of it: five small rooms, a chest, three of the dead, a door. Hold Tab on the glass to skip both and stand on the hill.', hour: GLASS.hour,
    at: [GLASS.x, GLASS.z + 1.5, 0], setup() {}, open() { Opening.begin(); } },
  /* the first time Varek speaks with you, as the writers' two drafts have it (docs/story/varek-first-meeting.md; game/feast.js;
     Session 3431): drafts on a link, in no part of the game. Each sets what you told the voice on the first morning,
     seven deaths and a gate broken; the panel that follows the talk plays it again as anybody else */
  'varek-a': { name: 'Varek at the feast, A: a page where you wake', what: 'A draft, not yet the story. Night, a long table under lamps on a terrace over the bay: a plain stand-in for the wedding feast, with eight of the vale’s people eating. You are seated. A small man in dark clothes walks down the air and sits opposite you, and the writers’ draft A plays word for word. You told the voice you wanted breakfast, and you have died seven times. When the talk ends, a panel offers the next time you wake after dying, as often as you like: his page lies where you wake, to read. The same panel plays the meeting again as someone else. Varek’s body is a stand-in until his own is drawn.',
    say: 'A draft of the writers’ room, on a stand-in stage.', hour: FEAST.hour, make: { want: 'breakfast' }, at: FEAST_AT, setup() {}, open() { Feast.start('varek-a', { want: 'breakfast', deaths: 7, gates: true }); } },
  'varek-a2': { name: 'Varek at the feast, A, wanting to go home', what: 'The same draft A at the same table, for one who told the voice they wanted to go home: what he asks, and what he says to yes and to no, are other lines.',
    say: 'A draft of the writers’ room, on a stand-in stage.', hour: FEAST.hour, make: { want: 'home' }, at: FEAST_AT, setup() {}, open() { Feast.start('varek-a', { want: 'home', deaths: 7, gates: true }); } },
  'varek-b': { name: 'Varek at the feast, B: he asks to watch', what: 'A draft, not yet the story. The same table at night, and the writers’ draft B word for word: he asks what became of what you wanted, shows you his count of your deaths, and asks leave to stand where you next wake. You told the voice you wanted breakfast, and you have died seven times. When the talk ends, a panel offers the next time you wake after dying, as often as you like: say “Watch, then” and he is standing a little way off; say “Stay away from me” and nobody is there. The same panel plays the meeting again as someone else. Varek’s body is a stand-in until his own is drawn.',
    say: 'A draft of the writers’ room, on a stand-in stage.', hour: FEAST.hour, make: { want: 'breakfast' }, at: FEAST_AT, setup() {}, open() { Feast.start('varek-b', { want: 'breakfast', deaths: 7, gates: true }); } },
  'varek-b2': { name: 'Varek at the feast, B, wanting to go home', what: 'The same draft B at the same table, for one who told the voice they wanted to go home: what he asks, and what he says to yes and to no, are other lines.',
    say: 'A draft of the writers’ room, on a stand-in stage.', hour: FEAST.hour, make: { want: 'home' }, at: FEAST_AT, setup() {}, open() { Feast.start('varek-b', { want: 'home', deaths: 7, gates: true }); } },
  /* the six schools' powers, each on the practice field with its own school lit (Session 3601; game/schoolfield.js) */
  schools: schoolOn('All six schools of magic', 'tine', 'The second round of every power, on a field by the bay: outlaws thirty metres ahead, one with a shield and one with a bow, wolves to your left, a bear and three of the dead to your right. Fire is lit on your sword.'),
  /* and a power chosen for each action, with a course to try it on (Session 3682; game/mixed.js, world/mixcourse.js) */
  'schools-mix': { name: 'A power for each action', what: 'Your own example is already chosen: water for the sprint, stone for the jump, fire for flying. Ahead is a course: a gap, a ledge, the bay and a wall in the water. To your left are four outlaws, and to your right two of the dead, to try the jumps and dodges on. P opens the page where each action’s power is chosen, and so does the slab beside you. 1 to 6 light your weapon and change nothing else, but held for half a second give every action to that school, and held again undo it. L goes to the other way, where the lit school changes everything at once. N puts you back at the start with everything full, and B makes magicka endless.', hour: 10.5, say: 'P chooses a power for each action. The course is ahead of you.', at: FIELD_AT, setup() { schooled('tine'); S.c.schoolsBegin.mix = true; } },
  'school-fire': schoolOn('Fire: thrown flame, flight and the crash', 'tine', 'Fire is lit on your sword: every swing throws flame the way the blade goes, out to six metres or more, and an overhead throws it straight ahead. Hold jump in the air to fly where you look. Hold F to choose a spot and let go to come down on it as a ball of fire.'),
  'school-water': schoolOn('Water: slowing, ice and the wave', 'uisce', 'Water is lit on your sword: each blow slows an enemy more until it freezes, with a blue bar over it that says how near it is, and a strong blow shatters it. Hold sprint to put ice under your feet: skate, and go out across the bay ahead. F sends a wave that carries enemies off, and can be cast while you skate.'),
  'school-stone': schoolOn('Stone: a second try', 'cloch', 'Rock lies over your arms, and blows neither stop you nor push you. Hold guard to raise a slab, and strike from behind it to send it at them. A strong blow sends the ground up ahead of it. Hold sprint to charge and knock enemies flying. Hold jump and let go for the great jump. F heaves the ground under everybody near, and then throws the three boulders that came up with it.'),
  'school-wind': schoolOn('Wind: gusts, the run and the whirlwind', 'gaoth', 'Wind is lit on your sword: every blow sends out a gust, and a strong one, a sprint’s or a jump’s among them, throws everybody it reaches. Hold sprint to run on the wind, and hold jump in the air to glide. Hold F to choose a spot and let go for a whirlwind that gathers enemies, and lifts you if you glide into it.'),
  'school-shadow': schoolOn('Shadow: the double, the step and the dark', 'scath', 'Shadow is lit on your sword: your double strikes every blow again from where you stood, at half harm. Your dodge is a step of twelve metres through the dark, behind an enemy if one is near, and those who had you lose you for a second and a half. F puts the dark on you and takes it off: nobody sees you past arm’s reach, and it drains magicka while it is on.'),
  'school-light': schoolOn('Light: the dead, blinding, the pane and the dome', 'solas', 'Light is lit on your sword: it does most of twice the harm to the dead, and three of them stand to your right. A perfect parry blinds those near and costs no magicka. Jump again in the air and a pane of light is under your feet for four seconds. F raises a clear dome that stops blows and arrows.'),
  'schools-hill': { name: 'The schools’ ways of moving, from a hilltop', what: 'The top of the crypt hill, eighty metres over the vale, with a long slope down to the bay ahead of you and no enemies. Water is lit: hold sprint and go downhill to slide all the way to the bay and out over it. Then light the others up here: fire to fly (hold jump in the air), stone for the great jump, wind for the sprint and the glide, shadow for the step, light for the pane.' + SCHOOL_KEYS, hour: 10.5, say: 'Hold sprint, go downhill, and slide to the bay. Then try the others from up here.', at: HILL_AT, setup() { schooled('uisce', 'iron_sword', false); } },
  /* inside the crypt (docs/story/the-crypt.md; the rooms, Session 3275): one jump a room, each at its southern end and
     facing the way up. Nothing lives in them yet, and nothing is taught */
  'crypt-slab': { name: 'Waking in the crypt', what: 'Room 1 of the crypt: your eyes open on the vault, and you stand beside the slab you woke on. Five more slabs round the wall, one open with a pair of boots by it.', zone: 'crypt',
    at: CRYPT.wake, make: UNDER, setup() {}, open() { wakeInCrypt(); } },
  'crypt-stair': { name: 'The crypt’s broken stair', what: 'Room 2 of the crypt: a stair with a gap to jump and a ledge to climb. A fall is a metre onto rubble, and the rubble is the way back up.', zone: 'crypt', at: CRYPT.stair, make: UNDER, setup() {} },
  'crypt-offering': { name: 'The crypt’s offering room', what: 'Room 3 of the crypt: a grille across the way on, and on a stone table a chest of what was left for the dead (an iron key, a leather cap, two loaves, a few coins). By the other wall is a small box with a torch in it. A line at the foot of the screen asks you to put the cap on.', zone: 'crypt', at: CRYPT.offering, make: UNDER, setup() {} },
  'crypt-chest': { name: 'The crypt’s locked grille', what: 'Room 3 of the crypt, at the shut grille: it is locked, and a line at the foot of the screen says to look in the chest. Open the chest, walk over the key that falls out, and press E at the grille.', zone: 'crypt', at: [0, -34.6, 0], make: UNDER, setup() {} },
  'crypt-hall': { name: 'The crypt’s long hall', what: 'Room 4 of the crypt: the one room made for a fight, with a low wall across it, and an unlit side passage on the right with something at its end. One of the dead gets up beyond the wall and walks round it to you, slow and weak; when it is down, two more come in at the far door together. Lines at the foot of the screen name the buttons as you need them.', zone: 'crypt', at: CRYPT.hall, make: UNDER, setup() { crypt(1); } },
  'crypt-hall-bow': { name: 'The crypt’s long hall, with a bow', what: 'The same fight with the bow laid on you: the first of the dead has to walk round the low wall, so your first shots are free.', zone: 'crypt', make: { laid: 'bow', majors: majorsFor('bow'), wake: 'crypt' }, at: CRYPT.hall, setup() { crypt(1); } },
  'crypt-rest': { name: 'The crypt’s wayshrine', what: 'Room 5 of the crypt, after the first fight: you are hurt, with one drink left of the flask. The wayshrine ahead is dark and the stone door behind it is shut. Press E to rest: you are healed, the flask is full, the game is saved, and the door goes down into the floor. Fall in the rooms beyond it and you wake here.', zone: 'crypt', at: CRYPT.rest, make: UNDER, setup() { crypt(2); }, open() { const p = G.player; p.hp = 42; p.flasks = 1; } },
  'crypt-quiet': { name: 'The two at prayer', what: 'Room 6 of the crypt: two of the dead kneel in a dark gallery, each facing a wall. Ctrl crouches: keep to the side each has its back to and neither hears you. Halfway along on the right is a ledge to climb, with a small box on it. Walk upright and they get up.', zone: 'crypt', at: CRYPT.quiet, make: UNDER, setup() { crypt(3); } },
  'crypt-fight': { name: 'The crypt’s last fight', what: 'Room 7 of the crypt: two of the dead at once, the one on the right stronger than any before it. The last stair is behind them.', zone: 'crypt', at: CRYPT.fight, make: UNDER, setup() { crypt(4); } },
  'crypt-door': { name: 'The crypt’s door', what: 'Room 8 of the crypt: the last stair, and the door with the day round its edges. Push it, and you are on the hill.', zone: 'crypt', at: CRYPT.last, make: UNDER, setup() { crypt(5); } },
  crypt: { quest: true, name: 'The crypt door at dawn', what: 'A new character on the crypt hill, the vale below in first light.', hour: 6.4,
    at: [PLACES.spawn.x, PLACES.spawn.z, 0], setup() { upTo('out_of_dark', 10); } },
  /* the rest (Session 3459; game/rest.js): before the wayshrine by the crypt in the evening, not yet lit, with the inn and the Crown's fire found already so that Travel has somewhere to go; and beside the bed of the room at the inn. `at` is read when asked for: the bed is where the inn was built */
  rest: { name: 'Resting at a wayshrine', what: 'Evening, two steps from the wayshrine by the crypt, which is dark. Press E: it lights, you sit down against it and lean back, and a menu stands on the left. You are healed and the flask is full without choosing it. Pass time turns the sky to the hour you pick; Travel takes you to the inn’s bed; Leave stands you up.', hour: 18.6,
    at: [SITES.shrine.x + 1.2, SITES.shrine.z + 1.96, 0.55], setup() { arrived(); foundRest('inn'); foundRest('camp'); earn(40, true); } },
  'rest-bed': { name: 'Sleeping in the inn’s bed', what: 'Upstairs at the Hammer and Sheaf, beside the bed you rent, in the evening. Press E (5 gold, and you have 40): you lie down in it, with the same menu on the left. A bed is the better rest: Well rested, under your health bar, means skills grow a tenth faster for a day. Leave gets you up.', hour: 19.5,
    get at() { const c = G.built.chamber; return [c.side.x, c.side.z, Math.atan2(-(c.bed.x - c.side.x), -(c.bed.z - c.side.z))]; }, get y() { return G.built.chamber.side.y; }, setup() { arrived(); foundRest('crypt'); earn(40, true); } },
  /* travel between regions (Session 3518): abed at Hearthwick with rest points found in both regions, the travel leaf one press away */
  'travel-far': { name: 'Travel between regions', what: 'Evening, in bed at the inn in Hearthwick (the Deepwood’s road town), the rest menu on the left. You have found fifteen places to rest: the Deepwood’s four wayshrines and the guardroom at Thorngate, and in the vale the eight wayshrines and the inn. Choose Travel: they are listed under each region’s name, nearest first, with how far and how long. Pick one in the vale: the screen goes dark, the vale loads, and you are seated there hours later. Open the map (M) to see each found place marked.', hour: 19.2, zone: 'deepwood',
    get at() { const c = bedRoom('hearthwick'); return [c.side.x, c.side.z, Math.atan2(-(c.bed.x - c.side.x), -(c.bed.z - c.side.z))]; }, get y() { return bedRoom('hearthwick').side.y; },
    setup() { blooded(); setFoot('vale'); setFoot('deepwood'); for (const id of ['crypt', 'inn', 'thorngate', ...WAYSHRINES.vale.map((w) => w.id), ...WAYSHRINES.deepwood.map((w) => w.id)]) foundRest(id); earn(60, true); }, open() { /* (once the jump's own dark has lifted: a rest asked for from afar is begun behind a dark of its own, which never ends if the screen is already dark) */ after(1.6, () => { if (G.jumped === 'travel-far' && !G.rest.on) G.emit('rest', 'hearthwick'); }); } },
  /* the wayshrines (Session 3487; world/wayshrines.js): seated at the one by the falls with six other points found,
     and walking up to a dark one in the Deepwood. `at` is read when asked for: that module and this one load each other */
  wayshrines: { name: 'Wayshrines to travel between', what: 'A clear morning at the foot of the falls in the north of the vale, seated at its wayshrine, which you have just lit. Four other wayshrines are already found (the hamlet, the old windmill, the tall ruin, the North Door) with the one by the crypt and the inn. Choose Travel: the list names each with how far and how long. Pick one and you arrive seated there, its light burning.', hour: 8.4,
    get at() { return wakeOf(WAYSHRINES.vale.find((w) => w.id === 'shrine:falls')); }, setup() { arrived(); for (const id of ['crypt', 'inn', 'shrine:hamlet', 'shrine:mill', 'shrine:tall', 'shrine:camp']) foundRest(id); earn(40, true); }, open() { G.emit('rest', 'shrine:falls'); } },
  'wood-wayshrine': { name: 'A dark wayshrine in the Deepwood', what: 'The Deepwood road on a clear morning, where it comes down from the pass into the farmland. Fifteen metres ahead, a few steps off the road, a wayshrine stands dark: the same shape as the vale’s. Walk up and press E: it lights, you sit down against it, and it is yours to travel back to. The Deepwood has four.', hour: 8.3, zone: 'deepwood',
    get at() { const w = WAYSHRINES.deepwood.find((q) => q.id === 'shrine:passfoot'); return facing(w.x + 13, w.z + 7, w.x, w.z); }, setup() { blooded(); } },
  /* a wayshrine seen from far off (Session 3512): 150 m from the old windmill's on a clear night, it lit and in view */
  'wayshrine-far': { name: 'A wayshrine across the fields', what: 'A clear night in the fields north of the old windmill. Straight ahead, 150 metres off beside the mill, stands its wayshrine, which you have rested at: a warm star with a thread of light going up from it. Walk to it: a ring of stone on a tall carved pillar, with rose ribbons flying from it. Rest there and come back by day to see it in the sun.', hour: 22.5,
    get at() { const w = WAYSHRINES.vale.find((q) => q.id === 'shrine:mill'); return facing(w.x - 75, w.z - 130, w.x, w.z); }, setup() { arrived(); foundRest('crypt'); foundRest('shrine:mill'); } },
  /* the broken walk on the crypt hill's east brow (Session 3392; world/cryptclimb.js): at the foot of its first block,
     facing along it, as a new character with nothing but the jump and the pull */
  'crypt-climb': { quest: true, name: 'The broken walk on the crypt hill', what: 'East of the crypt, the ruin of an old wall-walk in the crypt’s stone. Jump onto the first block, pull up the next, walk up the fallen column, pull up, jump the gap, and two more pulls put you on the tower’s stub: a chest, and Ashenmoor below. Step off the far side and roll as you land: it is the short way down to the road.', hour: 9,
    at: facing(...climbWorld(...CLIMB.foot), ...climbWorld(CLIMB.steps.a[0], CLIMB.steps.a[1])), setup() { upTo('out_of_dark', 10); } },
  /* what lies on the ground (Session 3294; his note of 17 Dec 2026): every shape a thing has there, by how prized it is,
     to be seen at once and walked into. The chest by the crypt's door is behind you, to open */
  loot: { name: 'Loot on the ground', what: 'Five rows of things lying on the hill by the crypt, one of every kind: coins, food and flasks nearest, then hides and plain gear, then fine, rare and prized gear furthest. Walk into them to pick them up. The chest by the crypt door, behind you, can be opened.', hour: 10,
    say: 'Walk near a thing to pick it up. The further the row, the more prized: green, then blue, then violet.',
    at: [PLACES.spawn.x, PLACES.spawn.z, 0], setup() {
      upTo('out_of_dark', 10);
      LOOT_ROWS.forEach((row, r) => row.forEach(([id, n], i) => { const x = PLACES.spawn.x + (i - (row.length - 1) / 2) * 2.3, z = PLACES.spawn.z - 6 - r * 3.2; drop({ k: 'jump:' + r + ':' + i, id, n, x, y: +Math.max(0, heightAt(x, z)).toFixed(2), z, zone: 'vale', day: S.w.day }); }));
    } },
  gear: { name: 'Better gear', what: 'Thirteen new weapons and shields lying on the grass in two rows, each in the light of its worth: iron in the near row, steel in the far one. All of them are in your pack as well, with the new armour and two charms, so open it and compare. Two wolves are on the road past the rows, to try things on.', hour: 10.5,
    say: 'Everything lying here is in your pack too. Two wolves are on the road ahead.',
    at: GEAR_AT, setup() {
      geared(); const f = [-Math.sin(GEAR_AT[2]), -Math.cos(GEAR_AT[2])];
      GEAR_ROWS.forEach((row, r) => row.forEach((id, i) => { give(id, 1, true); const s = (i - (row.length - 1) / 2) * 1.7, d = 5 + r * 3, x = GEAR_AT[0] + f[0] * d - f[1] * s, z = GEAR_AT[1] + f[1] * d + f[0] * s; drop({ k: 'jump:gear:' + r + ':' + i, id, n: 1, x, y: +Math.max(0, heightAt(x, z)).toFixed(2), z, zone: 'vale', day: S.w.day }); }));
      for (const id of GEAR_WORN) give(id, 1, true);
    } },
  /* one of everything the game has, the pack open (Session 3622; actors/things.js) */
  'items-all': { name: 'One of everything in the bag', what: 'The bag opens by itself with one of every item in the game in it. Move down the list: whatever is chosen is shown on the right, on you if it is worn or held, turning by itself if it is not. Esc closes the bag.', hour: 10,
    say: 'One of everything. Press up and down to look through it.',
    at: [PLACES.spawn.x, PLACES.spawn.z, 0], setup() { upTo('out_of_dark', 10); for (const id in ITEMS) if (!S.c.inv.some((q) => q[0] === id)) give(id, 1, true); }, open() { after(1.4, () => { if (G.jumped === 'items-all' && !G.Panels.current) G.Panels.open('inventory'); }); } },
  'gear-steel': { name: 'Better gear: the steel set', what: 'You in steel from head to foot: the Crown’s helm and mail as they were, the new gauntlets and greaves, the new shield, and the steel longsword. Four heavy pieces, so a roll costs more. Two wolves are on the road ahead.', hour: 10.5,
    say: 'The heaviest there is. Each heavy piece makes a roll cost more.',
    at: GEAR_AT, setup() { geared(); carry('steel_sword', 'steel_shield', 'crown_helm', 'crown_mail', 'steel_gauntlets', 'steel_greaves'); } },
  'gear-light': { name: 'Better gear: the light set', what: 'You in the new light set: hood, studded coat, gloves and boots of deerhide, a steel dagger in the hand and a war bow in the pack. It stops less than steel, and a roll costs you nothing more. Two wolves are on the road ahead.', hour: 10.5,
    say: 'Nothing here is heavy, so a roll costs what it always did. A war bow is in your pack.',
    at: GEAR_AT, setup() { geared(); give('war_bow', 1, true); carry('steel_dagger', 'deerhide_hood', 'studded_coat', 'deerhide_gloves', 'deerhide_boots'); S.c.equip.shield = null; } },
  /* what a chest holds follows the tier of its place and how hard it is to reach (game/loot.js; Session 3396): the rule's
     two ends. No two chests of its ends stand near each other (the lowest is beside the vale's first road, the highest
     the game has is on the stack in the Deepwood's broad water), so the first names the second */
  'loot-tiers': { name: 'Loot by tier: the least chest', what: 'The plain chest by the crypt door, two steps ahead: the vale’s safest ground, beside its first road, so it holds the least a chest can (a few coins and a flask or two). Open it, then open the jump-in loot-tiers-top for the best chest the game has.', hour: 9,
    say: 'The least a chest holds. The best is the jump-in loot-tiers-top.',
    at: facing(11.5, 556.0, 10.5, 557.5), setup() { upTo('out_of_dark', 10); } },
  'loot-tiers-top': { name: 'Loot by tier: the best chest', what: 'On top of the rock in the Deepwood’s broad water, which only the great jump or a glide reaches, in the more dangerous second region: the chest two steps ahead holds one of the eight treasures, a thing found nowhere else, with a heavy purse and supplies. The least is the jump-in loot-tiers.', hour: 9, zone: 'deepwood',
    say: 'The best a chest holds today. Glide off the rock to leave.',
    at: facing(MERE.rock.x + 0.6, MERE.rock.z - 3.1, MERE.rock.x + 0.6, MERE.rock.z - 1.2), setup() { runner(200); S.c.leap = true; S.c.glide = true; } },
  /* a character as the sheet makes one (`make` is what the sheet would hand to a new game), for the two that are not the sword */
  'crypt-bow': { quest: true, name: 'The crypt door, a bow laid on you', what: 'A new character as the sheet makes one with the bow: the worn bow in the hand, twenty arrows, and Bow among the majors in Blade’s place. Bram’s hunting bow is the better one, and is his to sell.', hour: 6.4,
    make: { laid: 'bow', majors: majorsFor('bow') }, at: [PLACES.spawn.x, PLACES.spawn.z, 0], setup() { upTo('out_of_dark', 10); } },
  'crypt-staff': { quest: true, name: 'The crypt door, a staff laid on you', what: 'A new character as the sheet makes one with the old staff: the staff in the hand, its word Solas, and Arcana among the majors in Blade’s place.', hour: 6.4,
    make: { laid: 'staff', majors: majorsFor('staff') }, at: [PLACES.spawn.x, PLACES.spawn.z, 0], setup() { upTo('out_of_dark', 10); } },
  /* the wand's (his "Yes, as written" of 15 Dec 2026): the name and the line are his */
  'crypt-wand': { quest: true, name: 'The crypt door, a wand laid on you', what: 'A new character as the sheet makes one with the wand: the old wand in the hand, its word Solas, and Arcana among the majors in Blade’s place.', hour: 6.4,
    make: { laid: 'wand', majors: majorsFor('wand') }, at: [PLACES.spawn.x, PLACES.spawn.z, 0], setup() { upTo('out_of_dark', 10); } },
  forge: { quest: true, name: 'Bram’s forge', what: 'Before the smith, who has work to offer. The first talk and the first shop. Take the work (“Five. Done.”) and he puts his forge hammer in your pack, and says why.', hour: 9.5,
    at: before('bram'), setup() { arrived(); } },
  bridge: { name: 'The bridge over An Dearg', what: 'Over the bridge on the road north, and two wolves on the road ahead.', hour: 11,
    at: WOLVES, setup() { blooded(); } },
  archer: { name: 'The bridge, with a bow', what: 'The same bank and the same two wolves, with a hunting bow and twenty arrows in place of the sword. Tap to snap a shot at the nearest, hold to draw and aim.', hour: 11,
    say: 'Tap attack to snap a shot, hold it to draw and aim. Walk over an arrow to take it back.',
    at: WOLVES, setup() { blooded(); carry('hunting_bow'); give('arrow', 20, true); S.c.skills.bow = [22, 0]; } },
  mage: { name: 'The bridge, with a staff', what: 'The same bank and the same two wolves, with an old staff in place of the sword. Tap for a dart of its light, and again for the next; hold to gather a burst; the guard is a ward. You walk as you cast. Darts and the ward cost stamina, as a swing and a block do; the burst costs magicka.', hour: 11,
    say: 'Tap attack for a dart, hold it to gather a burst, and keep walking as you cast. The guard is a ward. Darts and the ward cost stamina, the burst magicka.',
    at: WOLVES, setup() { blooded(); carry('old_staff'); S.c.skills.arcana = [22, 0]; } },
  wand: { name: 'The bridge, with a wand and a shield', what: 'The same bank and the same two wolves, with an old wand in the right hand and the limewood shield on the left. Its dart is quicker than the staff’s; held, it is one heavy bolt. Darts and the shield cost stamina, the bolt magicka. Take the shield off in the pack and the guard is a ward again.', hour: 11,
    say: 'Tap attack for a dart, hold it for one heavy bolt. The shield is your guard, paid in stamina.',
    at: WOLVES, setup() { blooded(); carry('old_wand', 'round_shield'); S.c.skills.arcana = [22, 0]; } },
  dagger: { name: 'The bridge, with a dagger', what: 'The same bank and the same two wolves, with Bram’s iron dagger in place of the sword. Quicker and closer: three cuts to a run, and a held blow that goes in behind the point.', hour: 11,
    say: 'A dagger is quick and short. Tap for its three cuts; hold for the pounce.',
    at: WOLVES, setup() { blooded(); carry('iron_dagger'); } },
  axe: { name: 'The bridge, with an axe', what: 'The same bank and the same two wolves, with the woodcutter’s axe in place of the sword and Bram’s iron mace in the pack. Fewer blows, each of them more, and harder on a foe’s footing. The mace is the axe’s weight and pace with swings of its own.', hour: 11,
    say: 'An axe is slow and heavy. Tap for its three blows; hold to wind it round. The mace is in your pack, and is swung its own way.',
    at: WOLVES, setup() { blooded(); give('iron_mace', 1, true); carry('wood_axe'); S.c.skills.blunt = [22, 0]; } },
  greatsword: { name: 'The bridge, with a greatsword', what: 'The same bank and the same two wolves, with Bram’s iron greatsword in both hands. The slowest blows and the longest, each of them wide; no shield beside it.', hour: 11,
    say: 'A greatsword takes both hands. Tap for its three wide blows; hold to wind it far round.',
    at: WOLVES, setup() { blooded(); carry('iron_greatsword'); } },
  /* the rags a new character wakes in, with the first pieces to put on over them (Session 3635; his note of 26 Dec 2026) */
  rags: { name: 'In rags, with the first armour in your pack', what: 'On the road by the village in what a new character wakes in: a worn shirt, a cord for a belt, bare arms, torn trousers, bound feet. In the pack are the leather jerkin, cap, gloves and greaves, and the first iron hat, gauntlets and greaves. Put each on by itself and look at yourself from behind: each should change your outline, and each is heard as it goes on, by what it is made of.', hour: 10.5,
    say: 'You are in what you woke in. The first leather and iron are in your pack: put each on and look.',
    at: GEAR_AT, bare: true, setup() { blooded(); for (const id of ['leather_jerkin', 'leather_cap', 'hide_gauntlets', 'leather_greaves', 'kettle_hat', 'iron_gauntlets', 'iron_greaves', 'blue_cloak']) give(id, 1, true); } },
  /* every cloak there is, in the pack, with none on (Session 3640; his answer on #3144) */
  cloaks: { name: 'Ten cloaks in your pack', what: 'On the road by the village in rags with nothing on your back, and ten cloaks in the pack: put each on and look at yourself from behind. They differ in length, in the cut of the hem, in pattern and in how the cloth moves. Three are enchanted and say what they do while warm; three embers are in the pack to feed them. The glide works with or without one.', hour: 10.5,
    say: 'Ten cloaks are in your pack, and none is on. Put each on and look.',
    at: GEAR_AT, bare: true, setup() { blooded(); S.c.glide = true; for (const id of CLOAK_IDS) give(id, 1, true); give('ember', 3, true); } },

  ...mapJumps({ facing, leaper, seasoned, S, G, after }),   /* the towns' maps, open (Session 3975) */
  ...roadJumps({ blooded, seasoned, runner, leaper, facing, findDay, S, G, setFlag }),   /* eleven small things on the long roads (Session 3870): written in game/roadjumps.js */
  /* the first valley's roads, with a little more on them by day and the uncleared on them by night (Session 4180; world/roadside-foes.js, world/roadside-night.js) */
  'roads-day': { name: 'The road north, at noon', hour: 12, what: 'The road out of Ashenmoor to the north, in the first hour of the game. There is a little more to meet and to find along the roads than there was', say: 'Run north up the road, over the bridge.', at: facing(-30, 122, -22, 104), setup() { blooded(); S.w.day = 1; } },
  'roads-night': { name: 'The road north, after dark', hour: 22, what: 'The same road at ten in the evening. The Uncleared are out. They are slow, and you can see their light from far off', say: 'Run north over the bridge. Fight them, or go round them over the grass.', at: facing(-30, 122, -22, 104), setup() { blooded(); S.w.day = 1; } },
  ...metalJumps({ blooded, at: GEAR_AT }),
  ...treasureJumps({ blooded, at: GEAR_AT, smith: before('bram') }),   /* the eight treasures, laid out (Session 3859): written in game/treasurejumps.js */

  torch: { name: 'The nave by torchlight', what: 'Inside the North Door with Bram’s sword in one hand and a torch in the other. The torch lights what is near and guards nothing: the guard is the sword’s. Barnaby sells them.', zone: 'gate',
    say: 'The torch is in your off hand, where a shield would be. It gives light, and guards nothing.',
    at: [0, -9, 0], setup() { blooded(); met('captain'); setFlag('been_inside'); carry('torch'); } },
  'nave-mace': { name: 'The nave, with a mace', what: 'Inside the North Door with Bram’s iron mace in your hand, and his sword and an old staff in the pack. The Uncleared care what you hit them with: half from an edge or a point, half again as much from weight and the word. A blow they care little for is a small grey number and a dull knock; one they care for is pale gold.', zone: 'gate',
    say: 'The Uncleared care what you hit them with. The mace is in your hand; the sword and the staff are in your pack.',
    at: [0, -9, 0], setup() { blooded(); met('captain'); setFlag('been_inside'); give('old_staff', 1, true); carry('iron_mace', 'torch'); S.c.skills.blunt = [22, 0]; S.c.skills.arcana = [22, 0]; } },
  'nave-hammer': { quest: true, name: 'The nave, with Bram’s hammer', what: 'Inside the North Door as a new character stands when Bram has sent them: his forge hammer in your hand, the rusty sword in the pack, and his five still to put down. The Uncleared take half from the sword’s edge and half again as much from the hammer’s weight.', zone: 'gate',
    say: 'Bram’s hammer is in your hand and the rusty sword is in your pack. The Uncleared care which you use.',
    at: [0, -9, 0], setup() { arrived(); met('bram', 'captain'); upTo('first_blood', 10); setFlag('been_inside'); carry('smith_hammer'); } },
  /* the gate's two Wraiths (1.11, Session 3238): the four Uncleared nearest the door already put down, so the first
     frame is the nearer Wraith 16.5 m ahead and right of you, the other 45 m off beyond it, both past the 12.5 m they see */
  wraith: { name: 'Wraiths in the nave', what: 'On the floor of the Old Gate’s great hall, the first four Uncleared put down. A Wraith hangs a metre over the floor twenty metres ahead, at the foot of the climb, and another keeps the tower at its head: strands of pale cloth with a face deep in the hood. A Wraith keeps eight to twelve metres off and throws an ember that kindles in its hand: run, roll or raise a guard. Run it down and it claws.', zone: 'gate',
    at: facing(-4, -156, 14, -164), setup() { seasoned(); setFlag('been_inside'); for (let i = 0; i < 4; i++) S.w.dead['hall:' + i] = true; } },
  /* the Clearing Light (Session 3399; actors/sentinel.js): on the keeper's ground with the nave and the keeper put down,
     twenty metres off and three short of what it sees, so that it is looked at before it wakes; you stand with the
     ring at your back and look down the nave, so that it hangs against the dark. Armed as the bridge's
     jump-ins arm you, with the limewood shield for the first; the other two are the bow's and the staff's */
  sentinel: { name: 'The Clearing Light', what: 'The far end of the nave, the dead and their keeper put down, the ring behind you. Twenty metres ahead hangs a thing the gate has made: a gaunt figure of bone three metres tall, a halo behind its skull, a light in its split ribs and two rings turning round it. Walk at it and it wakes. It keeps its distance and throws bolts aimed where you are walking to, raises one arm and burns the floor under you, or a line across it, a second later, blinks away when you close, and sweeps a beam across one who stands still. You have Bram’s sword and a shield. Its name is a draft.', zone: 'gate',
    say: 'Turn back or guard when it throws, get off the marks on the floor, and run it down when it blinks: it hangs slack where it lands.',
    at: [0, HALL.wardenZ - 16, Math.PI], setup() { lightsGround(); carry('round_shield'); } },
  /* the mimic (Session 3411; actors/mimic.js): a cellar put up for this jump alone, off to one side of the gate's
     zone, with three bound chests ten metres ahead. Two are honest and one is the mimic, and which is rolled again
     each time the jump begins. Armed as the bridge's jump-ins arm you, with the limewood shield, and a bow and a
     staff in the pack: an arrow at a chest is one way to find out */
  mimic: { name: 'Three chests in a cellar', what: 'A vaulted cellar, three iron-bound chests ten metres ahead. Two are chests. One is a mimic, a thing the gate has made in a chest’s shape, and which one changes each time. Look before you open: it breathes, its bands sit a little wrong, it stands a little out of line; or put an arrow in each. Opened, it bites and holds you (roll to get free; swinging at it is far slower). Then it fights: a long tongue to block, a leap that slams its lid shut to roll away from, a high jump to step out from under, a spit to sidestep, a quick bite up close. Shut, its iron turns your blade, and two blows on the shut box make it bite back. Make it miss, or guard, and its mouth hangs open: that is when to swing, two or three times. Stand on it and only swing, and it snaps shut, swells, and bursts open in a ring: back off when it clamps shut, or you are thrown down and bitten as you lie. Under half its health it grows arms and runs. Killed, it drops better loot than the honest chests. Others wait about the world, one or two in each new game. Its name is a plain draft.', zone: 'gate', hour: 8.5,
    say: 'Two of these are chests. Look closely before you open one.',
    at: MIMIC_AT, setup() { blooded(); carry('round_shield'); give('hunting_bow', 1, true); give('arrow', 30, true); give('old_staff', 1, true); S.c.skills.bow = [22, 0]; S.c.skills.arcana = [22, 0]; setFlag('mimic'); } },
  /* a mimic in the world (Session 3435; game/mimics.js): the wolves' den, the pack put down, in a world whose number
     puts the one mimic there. You stand in the chamber with the den's own chest and the other both before you, about
     five metres from each, and nothing says which is which. Armed as the cellar's jump arms you, but for a torch in
     the off hand where its shield was (the shield is in the pack): the den is dark, and neither chest showed without */
  'mimic-wild': { name: 'Two chests in the wolves’ den', what: 'The wolves’ den, the pack already dead. Two chests in the chamber ahead: one at the back on the left, one against the wall on the right. One is the den’s own chest; the other is a mimic. Nothing marks it. Look before you open: a mimic’s lid lifts a little as it breathes, sits a finger off its box, shows three pale points in the seam and stands a little crooked on its slab; or put an arrow into each. You carry a torch to see by; your shield is in your pack. In a real game only one or two caves and dungeons in the whole world hold a mimic, different ones each new game, and the rest of those spots are empty.', hour: 9, make: { seed: seedWith('den') },
    say: 'One of these is a chest. Look closely before you open one.',
    at: WILD_AT, setup() { blooded(); for (const id of ['den:0', 'den:1', 'den:2', 'den:3', 'alpha']) S.w.dead[id] = true; carry('round_shield'); carry('torch'); give('hunting_bow', 1, true); give('arrow', 30, true); give('old_staff', 1, true); S.c.skills.bow = [22, 0]; S.c.skills.arcana = [22, 0]; } },
  'sentinel-bow': { name: 'The Clearing Light, with a bow', what: 'The same thing at the far end of the nave, with a hunting bow and forty-five arrows in place of the sword. Keep moving as you shoot: it sweeps a beam across one who stands still.', zone: 'gate',
    say: 'Tap attack to snap a shot, hold it to draw and aim. Keep moving: it answers one who stands still.',
    at: [0, HALL.wardenZ - 16, Math.PI], setup() { lightsGround(); carry('hunting_bow'); give('arrow', 45, true); S.c.skills.bow = [22, 0]; } },
  'sentinel-staff': { name: 'The Clearing Light, with a staff', what: 'The same thing at the far end of the nave, with an old staff in place of the sword: darts as you walk, a burst held, and a ward for a guard. The ward does not stop what the floor does.', zone: 'gate',
    say: 'Tap attack for a dart, hold it to gather a burst, and keep walking as you cast.',
    at: [0, HALL.wardenZ - 16, Math.PI], setup() { lightsGround(); carry('old_staff'); S.c.skills.arcana = [22, 0]; } },
  /* the fire elemental (Session 3412; actors/ember.js): on a bare stone floor laid for it in open grass west of the
     village, twenty metres off and three short of what it sees, the first morning, which is clear. Armed as the
     Clearing Light's jump-ins arm you; the other two are the bow's and the staff's. It is nowhere else */
  ember: { name: 'A fire elemental', what: 'A bare stone floor in open grass, a clear morning. Twenty metres ahead stands a skeleton of black stone three metres tall, wrapped in flame: one great arm with a boulder for a fist, two thin arms on the other side. Walk at it and it wakes. What it throws, and the line and the ring it sends along the floor, leave fire that stays and burns: keep off it. Close in, guard or roll its slow slam and strike while the fist is down, then step away before it flares. Under half its health its flame gutters, it quickens, and a blow struck while it stands in its own fire is answered. You have Bram’s sword and a shield. Its own place in the world is a burning kiln off the Deepwood’s road. Its name is a plain draft.', hour: 9,
    say: 'Keep off the fire it leaves. Jump the ring and the head of the line; strike after its slam, and step away before it flares.',
    at: [EMBER_AT.x, EMBER_AT.z + EMBER_AT.from, 0], setup() { blooded(); carry('round_shield'); setFlag('ember'); } },
  'ember-bow': { name: 'A fire elemental, with a bow', what: 'The same thing on its stone floor, with a hunting bow and seventy arrows in place of the sword. Its fire burns part of every arrow, and it is worst from far off: keep moving, and mind where the fire already lies.', hour: 9,
    at: [EMBER_AT.x, EMBER_AT.z + EMBER_AT.from, 0], setup() { blooded(); carry('hunting_bow'); give('arrow', 70, true); S.c.skills.bow = [22, 0]; setFlag('ember'); } },
  'ember-staff': { name: 'A fire elemental, with a staff', what: 'The same thing on its stone floor, with an old staff in place of the sword: darts as you walk, a burst held, and a ward for a guard. The ward does not stop what the floor does.', hour: 9,
    at: [EMBER_AT.x, EMBER_AT.z + EMBER_AT.from, 0], setup() { blooded(); carry('old_staff'); S.c.skills.arcana = [22, 0]; setFlag('ember'); } },
  /* the Faolchú (backlog 5.7; Session 3681; actors/faolchu.js): in the yard of the burnt farm at first light, the farm's
     outlaws gone. Made for these three jump-ins and for nothing else. One who has got as far as the city (`cityward`) */
  faolchu: { name: 'The burnt farm, at first light', what: 'The yard of the burnt farm at first light, ash on the air and nobody there. For ten seconds nothing comes, but something is moving behind the house. Then the Faolchú, the first great fight, in three parts. First it hunts you: watch the red seam on its back, for it leaps when the light reaches its neck, and roll through it. At two thirds of its health it stands and fights with two arms: block an arm just as it lands and all of it comes down, but hold your shield up too long and it is pulled aside. At one third it is on its feet again and spits fire, and after each great effort the seam hangs open: strike then.', hour: 6.6,
    say: 'Listen. When it comes, watch the red seam on its back.',
    at: facing(...farmAt(3.4, 9.2), ...farmAt(-6, -3)), setup() { cityward(); faolchuFlags(); } },
  'faolchu-arms': { name: 'The burnt farm: its arms', what: 'The same fight from its second part. The seam tears, it stands on its hind legs, and a smaller one comes out of its side. The arms come from either side, from above, and from both sides at once. Block one just as it lands and the whole beast falls open. Hold your shield up and an open hand takes it: roll, for the jaws are next.', hour: 6.6,
    say: 'Block an arm just as it lands. Do not hold your shield up for long.',
    at: facing(...farmAt(3.4, 9.2), ...farmAt(-6, -3)), setup() { cityward(); faolchuFlags('faolchu_arms'); } },
  'faolchu-fire': { name: 'The burnt farm: its fire', what: 'The same fight from its last part. The marks on its sides burn white, and it is quick. It leaps two and three times running, tears at you with both arms, and throws fire up out of its back to come down where you are walking. After each of these the seam hangs open for two seconds: that is when it is really hurt.', hour: 6.6,
    say: 'Keep moving under the fire. Strike when the seam hangs open.',
    at: facing(...farmAt(3.4, 9.2), ...farmAt(-6, -3)), setup() { cityward(); faolchuFlags('faolchu_fire'); } },
  /* the creature of ice (Session 3592; actors/ice.js): on a round stone floor laid for it in open grass on the vale's west
     side, made for these two jump-ins and for nothing else (where it will live is Michael's call) */
  ice: { name: 'A creature of ice', what: 'A round stone floor in open grass, a clear morning. Nineteen metres ahead stands a horse made of ice, with a third foreleg folded over like a mantis’s. Strike a piece of it and the piece breaks off: the spines of its neck, the bladed leg, the tail. Each is an attack it no longer has. It will call the pieces back, through you if you are in the way: strike the shards where they lie, and they are gone for good. At half its health it falls apart and gets up as something else. A bow and a staff are in your pack.', hour: 9,
    say: 'Strike a piece and it breaks off. Then smash the shards on the floor, before it calls them back.',
    at: [ICE_AT.x, ICE_AT.z + ICE_AT.from, 0], setup() { blooded(); carry('round_shield'); give('hunting_bow', 1, true); give('arrow', 60, true); give('old_staff', 1, true); S.c.skills.bow = [22, 0]; S.c.skills.arcana = [22, 0]; setFlag('ice'); } },
  'ice-bow': { name: 'A creature of ice, with a bow', what: 'The same thing on its stone floor, with a hunting bow and seventy arrows in your hands. An arrow breaks off the piece it hits, and shatters the shards of one that lies on the floor. It charges one who stands far off: step aside, and shoot while it slides.', hour: 9,
    say: 'An arrow breaks off the piece it hits. When it charges, step aside.',
    at: [ICE_AT.x, ICE_AT.z + ICE_AT.from, 0], setup() { blooded(); carry('hunting_bow'); give('arrow', 70, true); S.c.skills.bow = [22, 0]; setFlag('ice'); } },
  /* the barrow (1.14; Session 3389; world/barrow.js): on the grass east of its forecourt, the door before you, on the first
     morning, which is clear and puts the sun on its face; and the same place after dark, when its two Wraiths are out */
  barrow: { name: 'The barrow', what: 'A new place on the open shelf over the bay’s south shore: an old burial mound under turf, a ring of kerb stones round its foot and a low stone doorway in its east side. Walk in: a passage of slabs, then one chamber. Two of the Uncleared keep it, and a chest stands before the bier at the back. You can climb over the mound too (jump the kerb).', hour: 9.5,
    say: 'In by the doorway ahead. Two undead wait in the chamber at the end, and the chest is behind them.',
    at: facing(...barrowAt(1.2, -BARROW.r - 10), ...barrowAt(0, -BARROW.face)), setup() { seasoned(); } },
  'barrow-night': { name: 'The barrow, by night', what: 'The same place an hour before midnight. Two Wraiths hang over the grass outside the mound, the nearer about fifteen metres ahead and to the right. They are gone at dawn and back the next night; the two inside are there at any hour.', hour: 23,
    at: facing(...barrowAt(-4, -BARROW.r - 22), ...barrowAt(0, -BARROW.face)), setup() { seasoned(); } },
  greywood: { quest: true, name: 'The Greywood', what: 'The old wolf and its pack at the den. Tom’s job, Grey Wheat.', hour: 15,
    at: [240.72, -212.73, -0.44], setup() { blooded(); met('tom'); upTo('grey_wheat', 10); } },
  /* one who fights beside you (actors/ally.js; backlog 4.8; his yes of 21 Dec 2026): the Greywood's pack as the jump
     above has it, five to fight at once, with a stand-in soldier at your shoulder. A test of how it feels */
  companion: { name: 'A soldier beside you', what: 'The same wolves at the den, five of them, with a soldier at your side. He follows you, fights what fights you and draws it onto himself; a blow of yours turns one back on you for a few seconds. If he falls he kneels until the fight is over. He has no name and nothing to say yet: a test of how fighting beside someone feels.', hour: 15,
    say: 'The soldier follows you and fights what fights you. Walk north to the wolves.',
    at: facing(SITES.den.x - 14, SITES.den.z + 30, SITES.den.x, SITES.den.z), setup() { blooded(); met('tom'); upTo('grey_wheat', 10); setBeside('soldier'); } },
  /* and with him (Session 3769): left outside a den where wolves sleep; through a street and in at a door; on a ship under way */
  'companion-wait': { name: 'Tell the soldier to wait', what: 'Before a wolves’ den in the Deepwood on a clear morning, with the soldier at your right shoulder. Two wolves sleep in its first chamber. Turn to him and press E: he waits where he stands, and will come when you ask him to. Or keep him: crouch, and he crouches behind you and strikes nobody until you do or you are found. A torch is in your pack.', hour: 8.1, zone: 'deepwood',
    say: 'Turn to the soldier and press E to have him wait. Wolves sleep in the den ahead.',
    at: facing(WOODDEN.x - 1, WOODDEN.z + 13.4, WOODDEN.x, WOODDEN.z - 6.6), setup() { blooded(); give('torch', 1, true); setBeside('soldier'); } },
  'companion-town': { name: 'Ironhaven with a soldier beside you', what: 'On the street before the inn in Ironhaven, the capital, at noon, with the soldier at your side. Walk about the streets and he comes with you, round corners and up steps. The inn’s door is ahead, up its steps: go in and he is with you there. Walk at him in a doorway and he gives way.', hour: 12, zone: 'ironhaven',
    say: 'Walk the streets, or go in at the inn’s door ahead. The soldier comes too.', at: [60.2, -96, 0], setup() { blooded(); setBeside('soldier'); } },
  /* asking the way (game/askway.js; Session 3787) */
  'ask-guard': { name: 'Ask a guard the way', what: 'Inside the Lake Gate of Ironhaven, the capital, late morning, before a guard at his post. Talk to him, choose a place, and he says where it is and points. The place is then marked on the compass, the small map and the map in your book until you come to it or ask for another. Every guard and patrolling soldier in a town can be asked, in all six towns.', hour: 10.5, zone: 'ironhaven',
    say: 'Talk to the guard and choose a place.', at: facing(-2.4, -58.6, -4.2, -57.8), setup() { blooded(); } },
  'ask-inn': { name: 'Ask at an inn’s desk', what: 'Inside the grand inn on the Avenue in Coeur de Vie, the Gilded Coast’s capital, in the morning, at the desk. Talk to the innkeeper: a bed for the night, the room by the week, or the way to a place in the city. Every inn has somebody to ask.', hour: 10, zone: 'coast-hotel',
    say: 'Talk to the innkeeper at the desk.', at: [-4.0, -1.6, 0], y: 0, setup() { blooded(); earn(220, true); } },
  den: { name: 'The wolves’ den', what: 'The Greywood’s pack put down, before the mouth of their den: a cave in a hump of limestone. A passage leads in to a chamber where they slept, and a chest at its back.', hour: 15,
    at: facing(SITES.den.x + 1.5, SITES.den.z - 13, SITES.den.x + 1, SITES.den.z - 30), setup() { blooded(); for (const id of ['den:0', 'den:1', 'den:2', 'den:3', 'alpha']) S.w.dead[id] = true; } },
  'den-torch': { name: 'The wolves’ den by torchlight', what: 'In the mouth of the wolves’ den at dusk, the pack put down, a lit torch in your off hand. Walk in: the day fails behind you within a few strides and the torch is what you see by, a few metres round you. Put it away (the inventory) and the back of the den is black.', hour: 17.8,
    at: facing(SITES.den.x + 1.05, SITES.den.z - 21.6, SITES.den.x + 1.8, SITES.den.z - 27), setup() { blooded(); for (const id of ['den:0', 'den:1', 'den:2', 'den:3', 'alpha']) S.w.dead[id] = true; carry('torch'); } },   /* (Session 3488) the caves are dark, and a torch is the reason to carry one */
  hollow: { name: 'The hollow', what: 'A cave in the hillside over the bay, thirty metres ahead: a dark mouth under a brow of rock, bones on the trampled ground before it. A boar and her two young root there, and come at you. The way in climbs, turns right and opens into a chamber where an old boar keeps a chest.', hour: 9,
    at: facing(HOLLOW.x, HOLLOW.z + 30, HOLLOW.x, HOLLOW.z), setup() { blooded(); } },
  boar: { name: 'Boars in the Greywood', what: 'Two boars rooting among the trees between the glade and the den, about twenty metres ahead in open ground. From a way off a boar puts its head down and runs in a straight line, and stands winded after: go to the side. Close in, its tusks hook up and across.', hour: 14,
    at: facing(SITES.den.x - 61.1, SITES.den.z + 7.75, SITES.den.x - 78, SITES.den.z - 2), setup() { blooded(); } },
  pack: { name: 'Wolves on the west meadow', what: 'Three wolves in the open land west of the river, well off any road, thirty metres ahead and at rest. In half a minute they walk on. Nineteen such packs and bands roam the vale now, each on a round of its own: wolves, boars, deer and outlaws. The one that leads a pack carries the most.', hour: 12.9,
    at: beforePack('westmeadow', 12.9, 30), setup() { blooded(); } },
  /* the Deepwood's own (Session 3394): on the round of the first of its packs, the leg it is walking, 38 m ahead of it */
  'wood-pack': { name: 'Wolves in the Deepwood', what: 'The close wood in the north of the Deepwood, a clear morning, well off the road. Three wolves are walking toward you through the trees from about forty metres, a big dark one in front: they will have seen you in a quarter of a minute. Twelve packs and bands roam the Deepwood now, each on a round of its own: wolves in the wood, boars and deer on the open ground, outlaws on the road. The one in front carries the most.', hour: 8.1, zone: 'deepwood',
    at: beforePack('greywood', 8.1, 38, true, DEEPWOOD.packs), setup() { blooded(); } },
  /* one of the Deepwood's three standing things (Session 3402; world/woodcamps.js): thirty metres south-west of the outlaws' lookout */
  'wood-camp': { name: 'Outlaws on a rock in the Deepwood', what: 'The upland of the Deepwood on a clear morning, east of the road. Thirty metres ahead an archer stands on a rock, two outlaws at its foot by their fire and a lean-to: he sees further than they do, and shoots from up there until you are close. The Deepwood has four times the packs and bands it had, and three places that are kept: this rock, a boars’ wallow by the brook, and a wolves’ den in the north-west wood.', hour: 8.1, zone: 'deepwood',
    at: facing(CAMPS.lookout.x - 21, CAMPS.lookout.z + 21.5, CAMPS.lookout.x, CAMPS.lookout.z), setup() { blooded(); } },
  /* the other two (Session 3416): south-east of the wallow, and south of the den, whose mouth faces south */
  'wood-wallow': { name: 'A boars’ wallow in the Deepwood', what: 'The farmland of the Deepwood on a clear morning, by the brook below the scarp falls. Twenty-five metres ahead three boars root in a mud-hole: dark pans of mud with water standing in them, rushes round it, a fallen trunk. They have not seen you. A boar puts its head down and runs straight: go to the side.', hour: 8.1, zone: 'deepwood',
    at: facing(CAMPS.wallow.x + 18, CAMPS.wallow.z + 17.5, CAMPS.wallow.x, CAMPS.wallow.z), setup() { blooded(); } },
  /* a horse (Session 3485; actors/horse.js, world/paddock.js): three in a paddock, and the nine coats in a row */
  horse: { name: 'Horses in a paddock', what: 'The farmland in the south of the second area, a clear morning, at the open gate of a rail-fenced paddock. Three horses live in it: a chestnut at the grass, a dapple grey that walks the fence, and a bay that comes over to look at you. Walk in among them. They cannot be ridden, hit or talked to yet; draw a weapon beside one and it shies a step. Every so often one trots or canters across.', hour: 8.1, zone: 'deepwood',
    at: facing(PADDOCK.x + PADDOCK.gate, PADDOCK.z + PADDOCK.hz + 5, PADDOCK.x - 4, PADDOCK.z - 2), setup() { blooded(); } },
  'horse-row': { name: 'Nine horses, nine coats', what: 'Beside the same paddock, a clear morning: nine saddled horses stand in a row at a tying rail, one of each coat. From the left: bay, chestnut, black, dapple grey, dun, piebald, roan, a white-faced bay and a dark brown. Each has its own white on the face and legs. Walk along them. They stand here only on this link.', hour: 8.1, zone: 'deepwood',
    at: facing(PADDOCK.x + PADDOCK.row + 10.5, PADDOCK.z + 1, PADDOCK.x + PADDOCK.row, PADDOCK.z), setup() { blooded(); setFlag('horse-row'); } },
  /* riding (Session 3517; game/ride.js): a saddled horse to try, on the road and at the wood's edge. The horse is there only on these two links */
  ride: { name: 'Riding: the road', what: 'The road through the farmland east of Hearthwick, a clear morning, with a saddled bay beside you. Press E at it to get up. Hold W and it goes up through walk, trot and canter by itself; let go and it keeps its pace. S comes down a pace; hold S to stop and back up. A and D turn it. Hold Shift to gallop while the bar under the screen lasts; it fills again at a walk. Space jumps: there is a rail and a log on the left verge ahead, and the brook at the town’s ford. E gets you down. On foot, the spell key whistles and it comes to you. You cannot fight from the saddle.', hour: 8.4, zone: 'deepwood',
    say: 'Press E at the horse to get up. Hold W to go faster, S for a slower pace, Shift to gallop.',
    at: RIDE_ROAD, setup() { blooded(); setFlag('ride', 'road'); } },
  /* under the water (Session 3614; game/diving.js): a test, on these three links alone. The rock, the ship and what is in them are there on no other */
  dive: { name: 'Diving: the sunken ship', what: 'A shelf of a rock far out in the vale’s sea, a clear morning. A ship lies on the bottom, sixteen metres under you. Jump in, swim out and press C to dive (on a pad, up on the cross). You swim where you look; hold Space to rise, C to sink and Shift to swim faster. Go in by the hole in the ship’s side and out by her stern, and follow the small green lights along the bottom to a hole in the rock. Your breath is the pale bar: it lasts half a minute. Come up for air whenever you like.', hour: 10.5,
    say: 'Jump in ahead. Press C to dive, then swim where you look. Hold Space to come up.',
    at: [DIVE_STAND.x, DIVE_STAND.z, DIVE_STAND.yaw], setup() { blooded(); setFlag('dive', 'water'); } },
  'dive-deep': { name: 'Diving: the way through the rock', what: 'The same water, already under it, with a full breath, before the hole in the rock’s foot. The way through is longer than one breath. Half way along it a shaft goes up to a pocket of air: look for the bubbles and the pale light over you. Past it the way goes on and comes up inside the rock, in a cave with a beach and a chest, where there is no other way in.', hour: 10.5,
    say: 'Swim in and follow the green lights. There is air half way: go up where the bubbles rise.',
    at: [DIVE_MOUTH.x, DIVE_MOUTH.z, DIVE_MOUTH.yaw], setup() { blooded(); setFlag('dive', 'water'); }, open() { startUnder(DIVE_MOUTH); } },
  'dive-magic': { name: 'Diving: the water’s power', what: 'The same shelf over the same ship, with a power that belongs to no school yet: under water, swim and hold Space, and magicka throws you where you look, like a spear. While it flows you use no breath. Shift is only swimming faster, and Space with no way pressed still just raises you. Come up through the top with the power on and you are thrown clear of the water, like a dolphin: from there hold Space to glide, or use the wand in your hand.', hour: 10.5,
    say: 'Jump in and press C to dive. Swim and hold Space for the power. Look up and burst out of the water with it, then hold Space to glide.',
    at: [DIVE_STAND.x, DIVE_STAND.z, DIVE_STAND.yaw], setup() { blooded(); carry('old_wand'); S.c.bonus.mp = 80; S.c.glide = true; setFlag('dive', 'magic'); } },
  /* a horse of your own (Session 3578; game/ride.js, world/wickstable.js): in the stable with the price of one; your own
     beside you on the Deepwood's road, the way to the vale a short ride off; and one in the vale left down the road */
  'horse-buy': { name: 'Buy a horse', what: 'Before the stable in Hearthwick, the forest town, a clear morning, with the price of one horse and no more. Three stalls have a horse for sale: a grey ahead, a bay to its right, a black at the far left. Walk to a stall door and press E: the page sets the three side by side. Buy one and it is led out into the yard, saddled. It is yours for good on this save.', hour: 9.2, zone: 'deepwood',
    say: 'Walk to the grey horse ahead and press interact.',
    at: facing(362.6, 374.3, 368, 374.3), setup() { blooded(); S.c.gold = 0; earn(PRICE, true); } },
  'horse-own': { name: 'Your own horse, and the way to the vale', what: 'The Deepwood’s road close to the pass, a clear morning, with your own horse beside you, a Quick grey. Press E to get up and ride east: about seventy metres on, the road goes through the pass into the vale and the horse goes with you. Get down anywhere, walk off, and hold E with nothing in reach to whistle. The map (M) shows where it stands.', hour: 9, zone: 'deepwood',
    say: 'Get up on your horse and ride on down the road, into the vale.',
    at: OWN_ROAD, setup() { blooded(); ownHorse('quick'); standHorse(besideMe('deepwood', OWN_ROAD)); } },
  'horse-whistle': { name: 'Whistle for your horse', what: 'The road south of Ashenmoor, a clear morning, facing the village. You own the Plain bay and left it down the road, about sixty metres behind you. Hold E for half a second with nothing in reach: you whistle, it whinnies and it canters up to you. Then ride it into the village, or a long way off and whistle again from there.', hour: 9,
    say: 'Hold interact to whistle for your horse.',
    at: LEFT_AT[0], setup() { blooded(); ownHorse('plain'); standHorse(LEFT_AT[1]); } },
  'horse-town': { name: 'Ride through the capital', what: 'Just inside the great gate of Ironhaven, the capital, mid-morning, with your own horse beside you, a Plain bay. The main street climbs straight ahead to the square. Get up and gallop up it: the horse keeps its speed in a town, goes round people by itself, and they jump clear of it. The market, off to the left, is the narrowest and fullest place to try it.', hour: 9.75, zone: 'ironhaven',
    say: 'Get up on your horse and gallop up the street.',
    at: TOWN_RIDE, setup() { blooded(); ownHorse('plain'); standHorse({ ...besideMe('ironhaven', TOWN_RIDE), y: 222 }); } },
  'ride-pick': { name: 'Riding: three horses', what: 'The same road, with three saddled horses side by side in front of you that differ plainly. The Quick grey is fast off the mark, turns tightly and has the highest top speed, but tires soon and jumps low. The Steady black is slow to start and wide in the turn, but gallops three times as long and jumps highest. The Plain bay is the middle. Walk up to one and its name is in the prompt; ride each along the road and over the rail and the log on the left verge.', hour: 8.4, zone: 'deepwood',
    say: 'Three horses: walk up to one and press E. Try each.',
    at: RIDE_ROAD, setup() { blooded(); setFlag('ride', 'pick'); } },
  'ride-wood': { name: 'Riding: a race through the old wood', what: 'A clearing at the edge of the old wood in the Deepwood, a clear morning, with a saddled horse beside you and the thick wood sixty metres ahead. Gallop into it: the horse keeps its pace among the trees and slips by the trunks itself. Which way it goes is yours.', hour: 8.4, zone: 'deepwood',
    say: 'Get up, hold sprint and ride at the trees ahead.',
    at: RIDE_WOOD, setup() { blooded(); setFlag('ride', 'wood'); } },
  hare: { name: 'A giant hare to ride', what: 'A test: a clear morning in the walled field south-west of the village, and a hare as big as a horse stands before you, saddled. Walk up to her and climb on. She is off the mark at once, turns short at any speed, and leaps twice as high as a horse: over the field’s wall, over the old fold beyond it, which is taller than you are, and over the brook after that. Sprint is her bound, and she can keep it up for a kilometre.', hour: 10,
    say: 'Climb on and ride west: a wall, a taller wall, a brook, a hill.', at: HARE_AT, setup() { blooded(); S.w.day = 1; setFlag('ride', 'hare'); } },
  'hare-wood': { name: 'A race through the wood on the hare', what: 'The edge of the wood east of Hodge’s camp, just south of the broken aqueduct, on a clear morning, with a saddled giant hare beside you. Run her into the trees: she keeps her pace and slips by the trunks herself. Which way she goes is yours.', hour: 10,
    say: 'Climb on, hold sprint and run at the trees.', at: HARE_WOOD, setup() { blooded(); S.w.day = 1; setFlag('ride', 'hare-wood'); } },
  'hare-horse': { name: 'The giant hare beside a horse', what: 'A test: the same field, with a saddled horse standing beside the hare. Ride one and then the other, over the same ground. The hare is quicker away, nearly twice as fast, lasts longer, turns shorter and leaps far higher.', hour: 10,
    say: 'Ride one, then the other.', at: HARE_AT, setup() { blooded(); S.w.day = 1; setFlag('ride', 'hare-horse'); } },
  'hare-chase': { name: 'Catch the giant hare', what: 'A test: the old ring fort under the west cliffs, made into a maze: the farmers’ woven fences, and older walls of carved stone that light as she goes by. A giant hare is loose in it, and while she runs she is made of white light. You cannot outrun her. Shut gates, turn the stones, and leave her nowhere to go but the great stone in the middle. Follow the light she leaves. There is no hurry and no way to lose.', hour: 10,
    say: 'She outruns you. Shut gates on her, and corner her at the old stone.', at: CHASE_AT, setup() { hunting('chase'); } },
  'hare-stone': { name: 'The giant hare, cornered', what: 'A test: the end of the chase. The hare is cornered and lies down against the great old stone. Her light goes into it and it wakes. Walk up and touch it: it gives you the magic sprint, and she bolts. Hold sprint, run her down over the fields, and climb on.', hour: 10,
    say: 'Touch the stone. Then hold sprint and run her down.', at: CORNERED, setup() { hunting('stone'); } },
  'wood-den': { name: 'A wolves’ den in the Deepwood', what: 'The close wood in the north-west of the Deepwood on a clear morning, far off the road. Twenty metres ahead a bank of piled rock before a mound, bones on the trodden earth, and under the capstone and a fringe of roots a low way in. The big dark wolf and a grey one are asleep in the first chamber; the third is out. Walk in and they have you; crouch and keep to the left wall and you may pass them to the second chamber and its chest. It is dark in there: a torch is in your pack.', hour: 8.1, zone: 'deepwood',
    at: facing(WOODDEN.x - 1, WOODDEN.z + 13.4, WOODDEN.x, WOODDEN.z - 6.6), setup() { blooded(); give('torch', 1, true); } },   /* (Session 3522) the den has an inside (world/woodden.js): it stood thirty metres off, before a mouth that was not gone into */
  'wood-den-night': { name: 'The wolves’ den by night', what: 'The same den in the dead of night. The big wolf and one grey are away hunting; one sleeps at home. The clever time to rob it: crouch, keep to the left wall of the first chamber, and the chest is behind what they dragged into the second. A torch is in your pack.', hour: 23.5, zone: 'deepwood',
    at: facing(WOODDEN.x - 1, WOODDEN.z + 13.4, WOODDEN.x, WOODDEN.z - 6.6), setup() { blooded(); give('torch', 1, true); } },
  /* the troll's lair (Session 3436; world/lair.js): forty metres east of its mouth, on the trampled way, facing it */
  'troll-lair': { name: 'The troll’s lair', what: 'The close wood at the foot of the Deepwood’s western mountains, a clear morning. Forty metres ahead a spur of dark rock stands out of the mountainside with a wide black mouth in it: broken trees, thrown boulders and bones along the trampled way, smoke over the rock. A passage leads in to one great chamber, where a cave troll keeps its fire, and its hoard is behind it. It has not seen you. Once beaten it stays dead. Inside it is dark: there is a torch in your pack.', hour: 8.1, zone: 'deepwood',
    at: facing(LAIR.x + 40, LAIR.z, LAIR.x, LAIR.z), setup() { blooded(); give('torch', 1, true); } },   /* the torch in the pack, not the hand: the dark is seen first (Session 3443) */
  /* Greywatch, the fort (Session 3481; backlog 4.6; world/greywatch.js): from its side path, inside its gate, and on the tower's roof */
  greywatch: { name: 'Greywatch, the fort', what: 'The upland of the second area on a clear morning, on a side path off the road. Ahead and uphill, a ruined fort: a ring wall with a gatehouse, and a tall tower behind it. Outlaws hold it: two on the path, two archers on the wall by the gate, six in the yard with their chief. There are three ways in: the gate, a gap in the wooden palisade on the right-hand side, and a low broken corner round the back. You have a sword, a shield, a bow and four lockpicks.', hour: 9, zone: 'deepwood',
    say: 'The fort is ahead. Pick your way in: the gate, the gap on the right, or the low corner behind.',
    at: GREY_AT.path, setup() { seasoned(); give('hunting_bow', 1, true); give('arrow', 40, true); S.c.skills.bow = [22, 0]; give('lockpick', 4, true); } },
  'greywatch-yard': { name: 'Greywatch: inside the gate', what: 'In the fort’s gate arch, and they have seen you: six outlaws in the yard, their chief by the fire, two of them archers. The arch is narrow: fight there and they come at you one or two at a time. Low walls, casks and tents give cover from arrows. Two more archers on the wall above the gate are watching the path and have not seen you. A stair on the left goes up to the wall. A locked strongbox stands by the big tent on the far left; you have four lockpicks. The two on the path outside are already down.', hour: 9, zone: 'deepwood',
    say: 'Six in the yard. Hold the arch, or use the cover.',
    at: GREY_AT.yard, setup() { seasoned(); give('hunting_bow', 1, true); give('arrow', 40, true); S.c.skills.bow = [22, 0]; give('lockpick', 4, true); for (const id of GREY_AT.outside) S.w.dead[id] = true; } },
  'greywatch-chief': { name: 'Greywatch: the Outlaw Chief', what: 'In the fort’s gate arch on a clear morning, the rest of the fort already beaten. The Outlaw Chief stands by the fire in the yard, fourteen metres ahead: the biggest man here, a wolf pelt on his shoulders and a great axe in both hands. He has five blows, each with its own wind-up; gold light on the axe can be parried, red cannot. Stand on him and only swing and he sweeps you off your feet. Once, when he is well hurt, he bellows and the fort’s horn answers: two outlaws run in from outside. He is open while he calls. He always leaves his horn.', hour: 9, zone: 'deepwood',
    say: 'Greywatch, with only its chief left. He is ahead of you, by the fire.',
    at: GREY_AT.yard, setup() { seasoned(); for (const id of GREY_AT.ids) if (id !== GREY_AT.chief) S.w.dead[id] = true; } },
  'chief-heavy': { name: 'The Outlaw Chief, with a heavy weapon', what: 'The Outlaw Chief again, alone in his fort, and this time a greatsword is in your hands, with a mace and an axe in your inventory to change to. Try to beat him by only clicking, with the light attack or the heavy: he should beat you, whichever weapon you hold. Then roll or step back when he winds up, and hit him while he is off balance: that is when the weight of these weapons pays.', hour: 9, zone: 'deepwood',
    say: 'The chief, and a greatsword in your hands. A mace and an axe are in your inventory.',
    at: GREY_AT.yard, setup() { seasoned(); for (const id of ['iron_mace', 'wood_axe']) give(id, 1, true); carry('iron_greatsword'); S.c.skills.blunt = [18, 0]; for (const id of GREY_AT.ids) if (id !== GREY_AT.chief) S.w.dead[id] = true; } },
  'greywatch-top': { name: 'Greywatch: the top of the tower', what: 'On what is left of the tower’s roof, twenty metres up, the fort cleared below you. Ahead, south and east: the broad water, the old bridge and the road you came by, and the farmland beyond. Behind you the wood stands taller than the tower. A chest is beside you. To try the climb itself, drop down inside the tower and come back up: ten jumps and pulls round the inside walls. Mind the open side of the roof: the fall kills.', hour: 9, zone: 'deepwood',
    say: 'The chest is beside you. The climb is inside the tower, below.',
    at: GREY_AT.top, y: GREY_AT.topY, setup() { seasoned(); give('lockpick', 4, true); for (const id of GREY_AT.ids) S.w.dead[id] = true; } },
  /* Thorngate (Session 3482; world/thorngate.js): on the road fifty metres south of its gate, and in its yard after dark */
  thorngate: { name: 'Thorngate', what: 'The Deepwood road where it goes into the old wood, a clear morning. Ahead is a small walled post of the Crown’s: a stone wall across the road with its gate standing open, and over the gate a thornbush nobody has cut in years. Inside: a guardroom with a fire and a bed, a barracks with six beds and three made up, a shop with its shutter down, an empty stable, a notice board with nothing on it, and steps up to a platform on the wall with an unlit beacon. Four soldiers stand about and nod. North of the gate the great trees begin at once; a faint path leaves the road there, going west.', hour: 8.1, zone: 'deepwood',
    at: facing(THORN.road[0], THORN.road[1], THORN.gx, THORN.zn), setup() { blooded(); } },
  /* the bed at Hearthwick's inn as a rest (Session 3502; world/beds.js): beside it in the common room (the snug is let by the week since Session 3603), with gold for it */
  'hearthwick-bed': { name: 'A bed at Hearthwick’s inn', what: 'In the common room of Hearthwick’s inn, at dusk, beside the curtained bed under its front window, with gold enough in your purse. Press E (5 gold, as at the vale’s inn): you lie down in it, healed, the flask full, with the rest menu on the left. Once slept in it is a place to travel to from any wayshrine of the Deepwood you have found; Travel lists the one at the pass’s foot and Thorngate’s bed.', hour: 18.4, zone: 'deepwood',
    get at() { const c = bedRoom('hearthwick'); return [c.side.x, c.side.z, Math.atan2(-(c.bed.x - c.side.x), -(c.bed.z - c.side.z))]; }, get y() { return bedRoom('hearthwick').side.y; }, setup() { blooded(); foundRest('shrine:passfoot'); foundRest('thorngate'); earn(40, true); } },
  /* the snug, let by the week (Session 3603; world/lodgings.js): at the paper by its door */
  'wick-rent': { name: 'A room to rent at Hearthwick', what: 'Inside Hearthwick’s inn in the morning, before the paper by the door of its small side room. You have 90 gold or more and a full pack. The door is locked. Rent the room for a week (30 gold) and it opens as you come to it: a bed, a fire, and a chest that keeps what you put in it. The bed for one night is behind you, under the front window.', hour: 9.5, zone: 'deepwood',
    say: 'Read the paper on the wall. The door on your right opens once you have paid.',
    at: [335.95, 374.35, Math.PI / 2], y: 43.46, setup() { blooded(); lodger(90); } },
  'wick-goods': { name: 'Goods from the ships, sold on land', what: 'Mid-morning in Hearthwick, the forest town, before the trader’s shop, with a pack of things bought from ships at sea. Three of them are wanted here and sell for half as much again as they cost, or more: they say *wanted here* on the page, and the price falls a little with each one sold. The rest are wanted in other towns: their own pages in your pack say where.', hour: 9.2, zone: 'deepwood',
    say: 'Look at the trader’s goods, then sell some of yours.', at: [335.9, 400.4, 0], setup() { blooded(); earn(80, true); for (const [id, n] of [['sea_salt', 6], ['glazed_tile', 5], ['spice', 5], ['indigo', 2], ['blue_glass', 1], ['honey', 2]]) give(id, n, true); } },
  /* the guardroom's bed as a rest (Session 3502; world/beds.js): beside it, on the room's floor */
  'thorngate-bed': { name: 'A bed at Thorngate', what: 'Inside Thorngate’s guardroom on the Deepwood road, at dusk, beside its one bed with the hearth lit. Press E: you lie down in it, healed, the flask full, with the rest menu on the left. It costs nothing. Once slept in it is a place to travel to from any wayshrine of the Deepwood you have found; one by the bridge is found already, so Travel lists it.', hour: 18.4, zone: 'deepwood',
    get at() { const c = bedRoom('thorngate'); return [c.side.x, c.side.z, Math.atan2(-(c.bed.x - c.side.x), -(c.bed.z - c.side.z))]; }, get y() { return bedRoom('thorngate').side.y; }, setup() { blooded(); foundRest('shrine:droichead'); } },
  'thorngate-night': { name: 'Thorngate after dark', what: 'Inside the walled post on the Deepwood road, an hour after nightfall, by the guardroom’s door. A lantern burns by the door and another at the gate; through the open gate ahead the road goes on into the dark under the great trees. The warden is at his fire inside, one soldier is up on the wall, and the other two are asleep.', hour: 20.6, zone: 'deepwood',
    at: facing(THORN.yard[0], THORN.yard[1], THORN.gx, THORN.zn), setup() { blooded(); } },
  /* the Crown's soldiers fight (actors/crown.js; Session 3515). The first is the moment Michael saw, by daylight: the
     outlaws who walk the road (the Deepwood's pack `woodroad`) are sixty metres off and coming, as every four hours they
     do. The second is the post coming to help: three wolves made for the jump, and gone at the next rest */
  'crown-fight': { name: 'Outlaws come up to Thorngate', what: 'Inside Thorngate’s south wall late in the afternoon, looking down the road. Three outlaws are walking up it, about sixty metres off: stand and watch. When the post sees them its four soldiers go out and fight them on the road. You can join in: your blows never hit a soldier and theirs never hit you. Whatever the outlaws carried is left on the ground for you. A soldier who falls is gone until the next morning.',
    say: 'Outlaws are coming up the road. Watch the soldiers meet them, or join in.', hour: 16.8, zone: 'deepwood',
    at: facing(THORN.south[0] - 6.5, THORN.zs - 5.5, -160, -392), setup() { blooded(); } },
  'crown-help': { name: 'Wolves at you by Thorngate', what: 'On the road just south of Thorngate at midday with three wolves coming at you from the trees, twenty metres off. The post is behind you: its soldiers see the fight and run out to help.',
    say: 'Three wolves, and the post behind you. Fight: the soldiers come.', hour: 11.6, zone: 'deepwood',
    at: facing(THORN.south[0] + 1, THORN.zs + 13, THORN.south[0] - 14, THORN.zs + 30), setup() { blooded(); },
    open() { for (const f of G.muster([[-15, 18], [-19, 14], [-11, 21]].map((q, i) => ({ id: 'crownjump:wolf:' + i, kind: 'wolf', zone: 'deepwood', x: THORN.south[0] + 1 + q[0], z: THORN.zs + 13 + q[1], yaw: 0 })))) f.aggro(true); } },
  /* a patrol of the Crown on each region's road (world/patrol.js; Session 3516): where they are is read off the day and
     the hour, so each jump-in stands a minute's walk ahead of where the hour has them */
  patrol: { name: 'The Crown’s patrol on the vale’s road', what: 'On the road north of Ashenmoor at eight in the morning. Two soldiers of the Crown are walking down it toward you, a dozen steps off: they left the camp at the gate at six and will be back there by ten at night, by way of the town and the turning for the hamlet. They stop when you come up to them, and one line of talk is theirs (the interact button). Walk with them: anything that attacks you or them on the road is fought by all three.',
    say: 'Two soldiers are coming down the road. Stand, or walk with them.', hour: 8,
    at: meet('vale', 1, 8, 17), setup() { blooded(); } },
  'wood-patrol': { name: 'The patrol on Droichead’s bridge', what: 'On the bridge of Droichead in the Deepwood, mid-morning of the first of the patrol’s three days. Two soldiers are on the bridge a dozen steps off and coming toward you from the Thorngate end, on their way to Hearthwick: they stop when you come up to them, and one line of talk is theirs.',
    say: 'Two soldiers are crossing the bridge toward you.', hour: WOOD_PATROL_H, zone: 'deepwood',
    at: meet('deepwood', 1, WOOD_PATROL_H, 17), get y() { const q = meet('deepwood', 1, WOOD_PATROL_H, 17); return topAt('deepwood', q[0], q[1]); }, setup() { blooded(); } },
  /* the hunters' lookout (Session 3403; world/lookout.js): 25 m south of the ladder's foot and facing it, on the first
     morning, which is clear; armed as the wolves' jump arms you, with the great jump and the glide to try it by, though
     the way up wants neither */
  lookout: { name: 'The hunters’ lookout', what: 'Deep in the close wood in the north of the Deepwood, well off the road: four trees three times the height of the wood, and in them what hunters built. A ladder with rungs gone, plank stages round the trunks, three rope bridges, and a roofed hide eighteen metres up the far tree with a chest in it. An archer keeps the first stage and an outlaw the cold fire below. The way up wants only a jump and a pull onto a ledge; you have the great jump and the glide as well.', hour: 8.1, zone: 'deepwood',
    say: 'Jump at the ladder ahead and pull yourself up. Three bridges on, the hide is at the top.',
    at: facing(LOOKOUT.x - 2.5, LOOKOUT.z + LOOKOUT.foot[1] + 25.2, LOOKOUT.x + LOOKOUT.foot[0], LOOKOUT.z + LOOKOUT.foot[1]), setup() { leaper(200); S.c.glide = true; } },
  /* the great trees (Session 3426; world/greatwood.js): at the near end of the ride through the deepest of the close
     wood, looking down it, on the first morning, which is clear; armed as the wolves' jump arms you */
  'wood-giants': { name: 'The great trees of the Deepwood', what: 'Deep in the close wood in the north of the Deepwood, far from the road, on a clear morning. The wood has great trees now: thirty to forty-five metres tall, trunks two or three metres through with flared, mossy feet, their crowns closed overhead, and the wood you knew growing under them. You stand at the end of a grass ride between the trunks. Walk down it, then off it into the trees: is it a dense old forest, and is it too dark to fight in?', hour: 8.1, zone: 'deepwood',
    at: facing(RIDE.x, RIDE.z, RIDE.x + RIDE.dir[0], RIDE.z + RIDE.dir[1]), setup() { blooded(); } },
  /* the Deepwood's wildlife (Session 3493; world/woodlife.js): the south bank of An Dearg in the open wood on the first
     morning, the deer and the heron ahead; and under great trees in the north-east as the light goes */
  'wood-life': { name: 'The Deepwood, alive', what: 'The open wood on the south bank of the river in the second area, a clear morning. Deer graze among the trees forty metres ahead and to the left: walk at them and they lift their heads, watch, and run. A heron stands in the shallows below; pigeons feed on the ground behind you and a squirrel sits at the foot of a tree near by. Fish hold in the river. None of it can be hunted or harmed, and none of it is in your way.', hour: 8.1, zone: 'deepwood',
    at: facing(WOOD_AT.day.x, WOOD_AT.day.z, WOOD_AT.day.to[0], WOOD_AT.day.to[1]), setup() { blooded(); } },
  'wood-life-heron': { name: 'The heron on the bank', what: 'The bank of the river in the second area, a clear morning, with a grey heron in the shallows twelve metres below you. Watch it: it stands a long time with only its head turning, takes one slow step, and now and then stabs at a fish. Walk down at it and it heaves itself up, legs hanging, and flies off along the water.', hour: 8.1, zone: 'deepwood',
    at: facing(WOOD_AT.heron.x, WOOD_AT.heron.z, WOOD_AT.heron.to[0], WOOD_AT.heron.to[1]), setup() { blooded(); } },
  'wood-life-dusk': { name: 'The deep wood at dusk', what: 'Under the great trees in the far north-east of the second area, as the light goes. Stand a moment: fireflies come out in the dark between the trunks, pale moths blunder about, and within ten seconds an owl crosses in front of you without a sound. Ravens are overhead until dark. When the quilled hunter of the night wood is near, all of it stops: the lights go out and the crickets fall silent before you could see it.', hour: 18.1, zone: 'deepwood',
    at: facing(WOOD_AT.dusk.x, WOOD_AT.dusk.z, WOOD_AT.dusk.to[0], WOOD_AT.dusk.to[1]), setup() { blooded(); } },
  /* the Standing Stones (world/circle.js; Session 3483): at the ring's edge on its north-west, the middle stone ahead,
     late on the first morning, which is clear, with the sun before you; your magicka spent, so that the middle stone's
     gift is seen. And the same an hour before midnight */
  'standing-stones': { name: 'The Standing Stones', what: 'Deep in the Deepwood, far from any road, late on a clear morning. Ahead is a ring of great stones forty metres across, older than the wood: eleven standing, seven to ten metres tall, one fallen and grown over, and a taller one in the middle. Inside the ring no tree grows and you can see the sky. Your magic is spent: walk to the middle stone and stand by it, and it comes back twice as fast as anywhere else. A chest is inside the ring, on your right by the fallen stone. The name is the story’s own.', hour: 10.6, zone: 'deepwood',
    at: RING_AT(), setup() { blooded(); }, open() { G.player.mp = 0; } },
  'standing-stones-night': { name: 'The Standing Stones, by night', what: 'The same place an hour before midnight. A cold light lies low on the stones and on the ground between them. Walk in: the wood’s sounds fall away, and the longer you stay the colder the light and the deeper the quiet. Nothing attacks. Is it a place you would rather leave?', hour: 23, zone: 'deepwood',
    at: RING_AT(), setup() { blooded(); }, open() { G.player.mp = 0; } },
  /* the Deepwood's music (Session 3494; core/wood.js): one jump-in in each of its three parts, to hear the piece of each and to walk from one into the next */
  'wood-music-road': { name: 'The Deepwood’s music: the road', what: 'On the road through the farmland of the second area, a clear morning, nobody near. The music here is the region’s own now, not the vale’s: a walking tune on a flute over a harp. Listen for its first four notes (up, then down twice); they come back in the wood. Walk north up the road and over the scarp and the music changes, slowly, to the open wood’s.', hour: 9, zone: 'deepwood',
    say: 'Listen. Then follow the road north, up into the wood.',
    at: WOOD_MUSIC.road, setup() { leaper(200); S.c.glide = true; } },
  'wood-music-wood': { name: 'The Deepwood’s music: the open wood', what: 'The open wood on the upland of the second area, by the river (An Dearg), a clear morning, nobody near. The music is slower and thinner than on the road: a low clarinet plays the road’s four notes at half the pace, a harp answers, and there are bars with nothing in them. Cross the river north into the great trees and it changes again.', hour: 9, zone: 'deepwood',
    say: 'Listen. Then cross the river, north into the great trees.',
    at: WOOD_MUSIC.wood, setup() { leaper(200); S.c.glide = true; } },
  'wood-music-deep': { name: 'The Deepwood’s music: under the great trees', what: 'Deep in the close wood of the second area, on the grass ride between the great trees, at dusk, nobody near. The music is almost not there: low strings that barely move, one high voice that plays the region’s four notes very slowly and goes, and silence. Night is a few minutes off, and then it is barer still. Is it old and uneasy, or is it a horror film?', hour: 17.7, zone: 'deepwood',
    say: 'Listen. It is mostly silence. Night is near, and it thins again.',
    at: WOOD_MUSIC.deep, setup() { leaper(200); S.c.glide = true; } },
  /* Hearthwick's music (Session 3523; core/town-scores.js, game/townmusic.js): walked into from the road, and from
     inside the inn at dusk. The road comes into the town from the east and leaves it north-west: there is none to
     its south, so the first of these stands on the road 80 m east of where the town's music begins */
  'hearthwick-music': { name: 'Hearthwick’s music: walking in', what: 'On the road 80 m outside the second area’s town at noon, facing it, nobody near. The road’s walking tune is playing. Walk on: where the first fields end the town’s own music comes up under it over a few seconds, a fiddle, reeds and a small drum, and the road’s goes down. Turn back and it changes back, a little further out than where it changed.', hour: 12, zone: 'deepwood',
    say: 'Walk up the road into the town. Listen for the music changing as you reach it.',
    at: WICK_MUSIC.road, setup() { seasoned(); } },
  'hearthwick-music-inn': { name: 'Hearthwick’s music: inside the inn', what: 'In the common room of the town’s inn at dusk. Three players you cannot see yet, a fiddle, a harp and a pipe, play the evening’s tune close by. Walk out of the front door: the same tune goes on from the same note, further off and duller, as through the wall, with low strings under it. Walk back in and it comes near again.', hour: 18.5, zone: 'deepwood',
    say: 'Listen, then walk out of the door and back in.',
    get at() { const r = WICK_AT.inn ? WICK_AT.inn.room : [339.5, 373]; return [r[0], r[1], 0]; }, get y() { return WICK_AT.inn ? WICK_AT.inn.F : undefined; }, setup() { seasoned(); } },
  /* Ironhaven's music (Session 3570; core/iron-scores.js, game/ironmusic.js): the first of its three pieces from its first bar, and the walk it is written against */
  'ironhaven-music': { name: 'Ironhaven’s music: the walk in', what: 'A clear morning on the ridge where the road first shows the city, as its music begins: low strings and one far horn. Run down the road as it builds: the whole orchestra opens as you come to the causeway over the lake. Go in by the great gate and the city’s own tune, at a walk, comes up under it. After half past six in the evening that tune is played by a few instruments and a bell.', hour: 9, zone: 'ironhaven',
    say: 'Listen a moment, then run down to the causeway and in by the great gate.',
    at: IRON_MUSIC.brow, setup() { seasoned(); } },
  bear: { name: 'A bear at the wood’s edge', what: 'A great dark bear on the grass below the wood north of the village, twenty metres ahead and not yet looking: two metres at the hump, over three when it stands. Walk at it. It rears and roars, then charges, and the charge ends in a leap: roll as it comes down, or it bears you to the ground and bites; close in it swipes with one paw and the other, bites after a blocked swipe, and rears to slam the ground. Stand in its face and only swing, and it rears to its full height with its paws spread and a roar, then comes down on you: back away or roll aside, or you are thrown and lie winded. Below half health it roars again, quickens, and charges twice. Two of its kind walk the vale’s far woods.', hour: 16,
    say: 'Walk at the bear. Roll as its leap comes down.',
    at: facing(SITES.bear.x + 15, SITES.bear.z + 14, SITES.bear.x, SITES.bear.z), setup() { blooded(); setFlag('bear'); } },
  /* what a staff makes of healing, now that the old healing word has gone and the spring is in its place (Sessions 3897, 3927 and 3933) */
  'staff-heal': { name: 'A bear, a staff and The Spring', what: 'A bear on the grass, twenty metres ahead and not yet looking. You wear heavy armour, hold a staff and know The Spring, the pool that heals. Tap attack for darts: they cost stamina. Hold it for a stronger cast, which costs magicka. Let the bear hit you, then press F and hold the ground you stand on. The bear is healed too if it stands in it.', hour: 16,
    say: 'Let the bear hit you, then press F and stay in the water.',
    at: facing(SITES.bear.x + 15, SITES.bear.z + 14, SITES.bear.x, SITES.bear.z), setup() { blooded(); setFlag('bear'); carry('iron_staff', 'crown_mail', 'kettle_hat', 'iron_gauntlets', 'iron_greaves'); S.c.skills.arcana = [40, 0]; gateGives('uisce'); } },
  /* the bear in the world (world/wild.js; Session 3434): the high wood's, at rest at the second clearing of its round, sixty metres off */
  'bear-wild': { name: 'A bear in the high wood', what: 'The high wood in the far north-west of the valley, morning. Sixty metres ahead a bear is at rest in a clearing on the round it walks. It does not come for you. Walk toward it: at about thirty-five metres it stops, turns and growls; at twenty it rears and roars. Back off then and it only watches. Stay near, come inside ten metres or strike it, and it charges. Kill it and the wood is empty for two to four days. A second bear keeps the low wood in the south-west.', hour: 8.5,
    at: facing(BEARS[0].from[0], BEARS[0].from[1], BEARS[0].route[1][0], BEARS[0].route[1][1]), setup() { blooded(); } },
  /* the stalker in the world (world/wild.js; Session 3434): the first night's stretch of the Deepwood, just after dark, before it has your scent */
  'stalker-night': { name: 'The Deepwood after dark', what: 'Deep wood in the north of the second area, well off the road, just after nightfall. A quilled hunter is out there, about fifty metres ahead in the dark, and has not found you yet. Wait: within a quarter of a minute it has your scent and comes, circling, feinting, and leaping when its quills stand up. It is only here at night, in one of three stretches of deep wood, a different one on different nights; at dawn it turns away and is gone. Leave its stretch and it gives up.', hour: 19.3, zone: 'deepwood',
    at: facing(huntAt(1).from[0], huntAt(1).from[1], huntAt(1).route[0][0], huntAt(1).route[0][1]), setup() { blooded(); } },
  /* the quilled stalker (actors/stalker.js; Session 3406): on its jump-in alone until Michael has seen it */
  stalker: { name: 'A quilled stalker in the open', what: 'A lean quilled hunter twenty metres ahead on open grass, which has seen you. It circles out of reach, feints, and leaps when its quills stand up: roll through the leap and strike it where it lands. Hit it at any other time and it springs away. Stand over it and cut at it each time it lands, and it coils low with its tail lashing and whips round to take your legs: jump it or roll through. Under half its health it stops circling. Others hunt the Deepwood by night.', hour: 9,
    say: 'When its quills stand up it is about to leap, and no shield stops that: roll through it and strike it where it lands.',
    at: facing(STALKER_AT.x + STALKER_AT.from[0], STALKER_AT.z + STALKER_AT.from[1], STALKER_AT.x, STALKER_AT.z), setup() { blooded(); setFlag('stalker'); } },
  /* the giant spiders (actors/spider.js, world/nests.js; Session 3449). `spider`: one on the ground in the close wood,
     twenty metres off, in daylight, with a sword in the hand and a bow in the pack. `spider-nest`: before the largest
     nest, on the way in. `spider-web`: the same ground as `spider`, already wrapped and being dragged; dying begins
     it again, as dying in any jump-in does */
  spider: { name: 'A giant spider', what: 'A spider the size of a horse, twenty metres ahead among the great trees of the Deepwood, in daylight. It runs faster than you sprint. It leaps a long way and, if it lands on you, pins you and bites: the bite poisons. From range it rears and spits a strand of web: roll, block with a shield or put a tree between you. If the web takes you, press attack fast to tear free while it drags you to a tree and strings you up; if it reaches you up there, you die. It dies to a sword blow or two, or two arrows. You carry a sword, a shield and a bow.', hour: 10, zone: 'deepwood',
    say: 'When it rears to spit, roll aside. Wrapped, press attack fast and do not stop.',
    at: facing(SPIDER_AT.x + SPIDER_AT.from[0], SPIDER_AT.z + SPIDER_AT.from[1], SPIDER_AT.x, SPIDER_AT.z), setup() { seasoned(); give('hunting_bow', 1, true); give('arrow', 20, true); setFlag('spider'); } },
  'spider-nest': { name: 'A spiders’ nest', what: 'Deep in the Deepwood, far from the road, on a clear morning. Ahead, between two great trees, a web as wide as a house with shapes wrapped and hung in it: deer, a boar, and some the size of a person. Bones lie under it, and sheets of old web on the ground slow anyone who walks into them. Three spiders keep it: one under the web and two on the trunks, which drop on whoever walks beneath. Behind the web is a chest.', hour: 8.1, zone: 'deepwood',
    /* `keep`: what it looks at is strung between great trees, so the trees keep off where it stands and the ground behind it, not the ground ahead (world/greatwood.js, `standings`) */
    keep: facing(NESTS[0].x - Math.sin(NESTS[0].face) * NESTS[0].stand, NESTS[0].z - Math.cos(NESTS[0].face) * NESTS[0].stand, NESTS[0].x - Math.sin(NESTS[0].face) * 60, NESTS[0].z - Math.cos(NESTS[0].face) * 60),
    at: facing(NESTS[0].x - Math.sin(NESTS[0].face) * NESTS[0].stand, NESTS[0].z - Math.cos(NESTS[0].face) * NESTS[0].stand, NESTS[0].x, NESTS[0].z), setup() { seasoned(); give('hunting_bow', 1, true); give('arrow', 20, true); } },
  'spider-web': { name: 'Wrapped in a spider’s web', what: 'The same spider, and its web has already taken you: you are wrapped and it is dragging you to a great tree, where it will string you up and then come down the trunk to bite, which kills. A meter is on screen: press attack fast to fill it and tear free, and it drains whenever you stop. About twelve seconds of fast pressing does it. Dying begins this again.', hour: 10, zone: 'deepwood',
    say: 'Press attack fast and do not stop.',
    at: facing(SPIDER_AT.x + SPIDER_AT.from[0], SPIDER_AT.z + SPIDER_AT.from[1], SPIDER_AT.x, SPIDER_AT.z), setup() { seasoned(); give('hunting_bow', 1, true); give('arrow', 20, true); setFlag('spider'); }, open() { webbed('spider:0'); } },
  /* the hamlet at the river's mouth (Session 3362, moved in 3366; world/hamlet.js): on the farm road as it comes into the
     hamlet, the houses, the jetty and its boats ahead, the bay beyond */
  hamlet: { name: 'The hamlet on the bay', what: 'A new hamlet where the river meets the bay, at the end of the farm road: four cottages, a net shed, a jetty on piles with two boats tied at its end and two drawn up on the shore. Two more boats sail the bay by day and lie at anchor off the jetty by night. The doors are shut.', hour: 10,
    at: facing(262, 304, 322, 352), setup() { blooded(); } },
  /* Redmouth's rope (Session 3486; world/redmouth.js): between the two families' doors with the rope already in the pack,
     the daughter before you, the broken lift and the big boat both ahead; and the hamlet as each choice leaves it */
  redmouth: { name: 'Redmouth, with the rope', what: 'The hamlet has a name now, Redmouth, and five people who go about their day and nod. You stand between two doors with a great coil of new rope in your pack (it comes from the wreck’s hold). Ahead on the left is a broken lift: a timber stage on the shore with a frayed rope’s end hanging over it; its basket is stranded at the far end, up on the old road. Ahead on the right a big boat lies hauled up with a bare mast. Walk to either and press interact to give it the rope. Given to the boat, she sails. Given to the lift, the goatherd asks you to carry it up to the old road, tie it on and bring its end back down. It does one job, and cannot be undone.', hour: 9.3,
    say: 'Walk to the lift or to the big boat and press interact. The rope goes to one of them.',
    at: facing(288.6, 369.6, 300.6, 388), setup() { blooded(); setFlag(RM_TAKEN); give(RM_ROPE, 1, true); } },
  'redmouth-lift': { name: 'Redmouth: the lift running', what: 'The rope went to the lift, was carried up, tied on at both ends, and the goatherd has paid you. You stand at the lift’s foot on the shore with the basket waiting on the stage. Press interact anywhere on the stage to ride it up to the old road, 58 m up and across the bay, in a quarter of a minute; at the top the same key rides it down. The big boat stays on the shore.', hour: 9.82,
    say: 'Step onto the stage and press interact to ride the basket up.',
    at: facing(294.4, 379.4, 300, 381.5), setup() { blooded(); setFlag(RM_TAKEN); setFlag(RM_JOB, 'done'); setFlag(RM_FLAG, 'lift'); } },
  /* the lift's job (Sessions 3524 and 3535; game/liftjob.js): asked at the foot; at the top with the line to tie; near
     the foot with the line in the hand; and done, to ride */
  'lift-ask': { name: 'Redmouth: the goatherd asks', what: 'You have just given the wreck’s rope to the lift; it lies coiled on the stage. Marren Hob, the goatherd, stands on your left: talk to her. She asks you to carry the line up to the old road, because the old one was cut at the top, and to bring its end back down. Say yes or not now; you can ask her who rigged it before and who cut it. Nothing else in the game waits on it.', hour: 9.3,
    say: 'Talk to the goatherd on your left.',
    at: facing(293.6, 376.7, 299.5, 379.5), setup() { blooded(); setFlag(RM_TAKEN); setFlag(RM_JOB, 'given'); setFlag(RM_FLAG, 'lift'); } },
  'lift-top': { name: 'The old road: the line to tie', what: 'On the old road’s pasture, 58 m over the bay, with the goatherd’s line in your pack. Ahead, three steps go up to a small stage over the wall; the lift’s basket hangs at its far corner and a cut end of old rope hangs from the arm over it. Go up and press interact at the post to tie one end on. From then the line is in your hand, running back up to the post behind you: go down any way you like (the glide is quickest) to the lift’s stage on Redmouth’s shore and press interact at the drum to tie it off. Then talk to the goatherd for your pay. You have the magic sprint, the great jump and the glide.', hour: 9.3,
    say: 'Climb the steps and press interact at the post. Then glide down to the hamlet with the line.',
    at: facing(...roadAt(131.7, 2.4), ...roadAt(131.7, 9)), setup() { runner(200); S.c.leap = true; S.c.glide = true; setFlag(RM_TAKEN); setFlag(RM_JOB, 'carried'); setFlag(RM_FLAG, 'lift'); give(RM_ROPE, 1, true); } },
  'lift-foot': { name: 'Redmouth: the line in your hand', what: 'You tied one end of the line at the top of the old road and have come down with the other in your hand: it runs from you up across the bay to the road. The lift’s stage is a few steps ahead. Step onto it and press interact at the winding drum to tie the line off. That makes the lift work, and the basket is brought down. Then talk to the goatherd beside the stage for your pay, and press interact on the stage to ride up.', hour: 9.3,
    say: 'Step onto the stage ahead and press interact at the drum.',
    at: facing(293.4, 381.6, 297.6, 381.5), setup() { runner(200); S.c.leap = true; S.c.glide = true; setFlag(RM_TAKEN); setFlag(RM_JOB, 'held'); setFlag(RM_FLAG, 'lift'); give(RM_ROPE, 1, true); } },
  'lift-ride': { name: 'Redmouth: riding the lift', what: 'The job is done and paid. You stand on the lift’s stage with the basket waiting beside you. Press interact to ride it up to the old road: sixteen seconds, and you cannot fall out. At the top, press interact anywhere on the small stage to ride down again. If the basket is ever at the other end, the same key calls it.', hour: 9.3,
    say: 'Press interact to ride the basket up.',
    at: facing(297.4, 379.2, 299.5, 381.5), setup() { runner(200); S.c.leap = true; S.c.glide = true; setFlag(RM_TAKEN); setFlag(RM_JOB, 'done'); setFlag(RM_FLAG, 'lift'); } },
  'redmouth-boat': { name: 'Redmouth: the boat rigged', what: 'The rope went to the big boat. You stand on the end of the jetty and she is putting out under sail, twice the size of the other boats; she sails the bay by day and lies at anchor off the jetty by night. On the shore behind you the lift is still broken.', hour: 10.36,
    at: [...jettyAt(0, -42.6), -Math.PI / 2], setup() { blooded(); setFlag(RM_TAKEN); setFlag(RM_FLAG, 'boat'); } },
  /* the skerry off the jetty (Session 3385; world/harbour.js): on the jetty's head, facing the rock, with the three powers */
  skerry: { name: 'The rock off the jetty', what: 'The end of the hamlet’s jetty. Seventy metres out stands a stack of rock, 14 m over the water, with a chest on its top: swim to the shelf on its near side and climb round it, or leap, or leap and glide. Behind you on the right, the larger boat has a lookout’s tub at its mast’s head with a box in it, for a leap to land in. The hamlet holds three more chests: in the net shed, under the jetty (swim), and on the roof of the cottage nearest the shore. You have the magic sprint, the great jump and the glide.', hour: 10,
    say: 'Hold jump to leap, hold it in the air to glide. Or swim: the rock has a shelf on this side.',
    at: facing(...jettyAt(0, -HAMLET.jetty.len), SKERRY.x, SKERRY.z), setup() { runner(200); S.c.leap = true; S.c.glide = true; } },
  band: { name: 'Outlaws on the east road', what: 'Three outlaws, one with a bow, walking the east road toward you from the watchtower’s side, about forty metres off: they will have seen you in a quarter of a minute. They walk it there and back all day. The first of them carries the band’s purse.', hour: 16.1,
    at: beforePack('eastroad', 16.1, 40, true), setup() { seasoned(); } },
  /* the burnt farmstead the outlaws keep (Session 3382; world/farmstead.js): out on the grass south of it, before the gap in its fence, all of it ahead */
  farmstead: { name: 'The burnt farm', what: 'A farm in the open south-west of the vale that burned long ago: a roofless house with one gable and its chimney standing, the black frame of a barn, a well. Outlaws camp in its yard, forty metres ahead: three and one with a bow, round a lit fire. Their chest is hidden behind the barn.', hour: 9.5,
    at: facing(...farmAt(FARMSTEAD.from.x, FARMSTEAD.from.z), FARMSTEAD.x, FARMSTEAD.z), setup() { seasoned(); } },
  /* the hermit's garden (Session 3417; world/hermitage.js): on the grass north of its gate, where the way comes down from the crypt hill, the garden ahead */
  hermit: { name: 'The hermit’s garden', what: 'A new place in the glen behind the crypt hill, between the two crags of the southern hills: a walled garden someone kept alone, long gone wild. A gate gap ahead, a breach in the west wall, four beds of moonwort to pick, a well, bee skeps, and in the far corner a roofless stone cell with a chest against its back wall. Three boars have come in by the breach and root among the beds: they have not seen you.', hour: 10,
    at: facing(...hermitAt(HERMITAGE.from.x, HERMITAGE.from.z), ...hermitAt(HERMITAGE.gateX, 0)), setup() { seasoned(); } },
  /* the old windmill (Session 3440; world/mill.js): in the grass off the foot of the sail that fell against the tower, the sail and the tower ahead */
  mill: { name: 'The old windmill', what: 'A new place on the wooded brow over the walled pasture south-west of the village: a stone windmill long abandoned, its cap blown down into the grass. One sail fell against the tower and lies with its head on the timber gallery round it. Walk up the sail, jump where the gallery has fallen away, and go in at the gallery door to the millstones and the miller’s chest. Three outlaws keep it: two at the foot before the ground door, and an archer on the gallery who shoots from there and does not come down. Under the gallery, or behind the tower, he cannot shoot you.', hour: 10,
    at: facing(...millRound(MILL.from.a, MILL.from.d), MILL.x, MILL.z), setup() { seasoned(); } },
  /* and on its stone floor, inside the gallery door, the chest ahead */
  'mill-floor': { name: 'The windmill’s stone floor', what: 'Inside the old windmill, four metres up on the stone floor where the millstones stand, just in from the gallery door. The miller’s chest is against the back wall. Out of the door and off the gallery is a drop to the grass, and on the gallery, a few steps round to the left of the door, stands the outlaws’ archer.', hour: 10,
    at: [-127.88, 307.61, -2.29], setup() { seasoned(); } },
  /* the woodcutters' clearing (Session 3505; world/woodcut.js): on the track below the landing, the two stacks of logs ahead and the clearing up the slope behind them */
  woodcut: { name: 'The woodcutters’ clearing', what: 'A new place on the slope south of the farm, where the wood begins: a woodcutters’ clearing left for the winter. Two stacks of logs wait at the landing ahead; the tall one is stepped at its near end, and on the planks over its top is the woodcutters’ chest. Up the track in the clearing: a great oak a storm threw, its roots standing up out of the ground, half its crown sawn into rounds; a lean-to of poles and bark with a cold hearth, a chopping block with the axe in it, a grindstone, a sawing trestle and a burnt-out charcoal mound. Three wolves have taken the camp: one behind the mound, which comes first, one at the hearth and one under the oak’s roots.', hour: 9.5,
    say: 'The clearing is up the track. The chest is on top of the tall stack of logs ahead.',
    at: facing(WOODCUT.from.x, WOODCUT.from.z, WOODCUT.stack.x, WOODCUT.stack.z), setup() { seasoned(); } },
  /* Sneak (Session 3605): crouched before the wolf at the camp's cold hearth, which is turned this way, with the skill at
     its beginning and then well practised */
  sneak: { name: 'Sneaking, as a beginner', what: 'Crouched in the woodcutters’ clearing, seventeen metres before a wolf that is looking your way and does not know you. Your Sneak is 10, as every new character’s is. Go slowly toward it and watch the eye under the crosshair: it begins to open at about eleven metres. Or go round behind and strike from there. Sneak rises as you go. K opens the book.', hour: 9.5,
    say: 'Go slowly toward the wolf and watch the eye by the crosshair, or go round behind it.',
    at: facing(58.3, 352.5, 41.5, 354.5), open() { G.player.sneak = true; }, setup() { seasoned(); } },
  'sneak-practised': { name: 'Sneaking, well practised', what: 'The same wolf and the same place, crouched, with Sneak at 70. The eye under the crosshair does not begin to open until about seven metres.', hour: 9.5,
    say: 'The same wolf. Go slowly toward it: you get closer before the eye opens.',
    at: facing(58.3, 352.5, 41.5, 354.5), open() { G.player.sneak = true; }, setup() { seasoned(); S.c.skills.sneak = [70, 0]; } },
  /* the old quarry (Session 3506; world/quarry.js): on the cart track just out of its mouth, looking in */
  quarry: { name: 'The old quarry', what: 'A new place in the east flank of the south ridge, under its highest crag: a stone quarry worked in benches and left. Ahead, its floor; the shear-legs crane over a block it never lifted, the dressed stone stacked by the mouth, and the haul road up the north side to the first bench. Near the back stands a pillar of rock they worked round, a little lower than the first bench, and the quarrymen’s chest is on top of it. The plank they crossed by lies broken at its foot: a running jump from the bench. Three outlaws hold it: one with a shield on the floor by the crane, and an archer on the first bench at each side, who shoot down into the pit and do not come down. Walk up the haul road to reach them.', hour: 10,
    say: 'The road up the right-hand side leads to the archers. The chest is on the pillar at the back.',
    at: facing(...quarryAt(QUARRY.from.u, QUARRY.from.v), ...quarryAt(QUARRY.pillar.u, 0)), setup() { seasoned(); } },
  /* the ring fort (Session 3551; world/rath.js): on the causeway outside its gap, looking in; and at the souterrain's stair foot */
  rath: { name: 'The ring fort', what: 'A new place in the wood under the west scarp: an old ring fort, a round bank and ditch grown over, with two standing stones at the gap on the east. Inside, the footing of a round house, its roof fallen in, the stump of a hut and a lone hawthorn. In the round house’s floor a broad stone stair goes down: a high stone passage under the fort, and at its end a round chamber with a chest, where daylight comes in past the hawthorn’s roots. Four of the dead kneel down there with their backs to the way in: crouch, and each can be come up on; walk in, and all four come.', hour: 10,
    say: 'Go in between the two standing stones. A stair goes down in the ruined house’s floor.',
    at: facing(RATH.from.x, RATH.from.z, RATH.x, RATH.z), setup() { seasoned(); } },
  'rath-in': { name: 'The ring fort, underground', what: 'At the foot of the stair under the ring fort’s round house, with the day behind you down the stair. The passage is wide and high enough to fight in. It runs on south, turns left, and ends in a round stone chamber with the chest at its back, where daylight falls in through a hole in the roof. Four of the dead kneel along it, their backs to you, the first just past the turn. Crouched, a heavy blow from behind puts one down before it knows of you. A torch is in your pack, for the night.', hour: 10,
    say: 'Crouch. The dead ahead have their backs to you. There is a torch in your pack.',
    at: [RATH.stair.x, RATH.stair.z + 0.4, Math.PI], y: RATH.F - RATH.deep, setup() { seasoned(); give('torch', 1, true); } },
  /* the whale's bones (Session 3557; world/whale.js): on the strand below the arch, the bones ahead along the tide line */
  whale: { name: 'The whale’s bones', what: 'A new place on the strand of the south-east shore, under the wooded headland: the bones of a great whale bleached on the shingle. Its skull lies at the far end with its jaws fallen beside it, its spine arches over a cage of ribs, and its tail sinks into the stones. On the sea side three ribs are gone: that is the way in, and there is a chest inside against the far ribs. Walk up the spine from where the tail goes into the ground. Up the bank behind you, two jawbones stand as an arch over the path down from the wood. Four outlaws live in the bones and watch the sea, one of them with a bow and a horn on top of the spine.', hour: 10,
    say: 'Go down to the bones. The way in is on the side that faces the sea.',
    at: facing(WHALE.from.x, WHALE.from.z, ...whaleAt(1.5, 0)), setup() { seasoned(); } },
  /* and its camp (Session 3565; world/valefour.js): at the tail's foot, behind all four, the spine going up ahead */
  'whale-camp': { name: 'The whale’s bones, from behind', what: 'The same beach, at the whale’s tail, behind all four of the outlaws who live in it. Crouch, and walk up the spine: the lookout with the bow and the horn stands on top of it with his back to you. A heavy blow while they do not know of you kills. Let one of them see you, or see a friend fall, and the horn brings the other three.', hour: 10,
    say: 'Crouch and walk up the spine. The lookout on top has his back to you.',
    at: facing(...whaleAt(CAMP.from[0], CAMP.from[1]), ...whaleAt(CAMP.lookout[0], 0)), setup() { seasoned(); } },
  /* the swallow hole (Session 3559; world/sinkhole.js): on its rim by the cairn, looking in; and on its floor clear of the ash (Session 3595) */
  sinkhole: { name: 'The swallow hole', what: 'A new place in the open meadow at the vale’s south edge: the ground has fallen in, a round shaft in grey rock about twenty metres across and fourteen deep, with a cairn and a few old fence stakes round its rim. A broken stair of rock shelves curls a third of the way round the wall inside, each a two metre drop below the last. Three starved wolves have fallen in and cannot get out: walk round the rim and they go round below, watching you. Drop down the shelves to the floor, where an ash grows up out of the shade and a chest lies in its roots. Can you climb back out the same way?', hour: 10,
    say: 'Look over the edge, then drop down by the shelves. Three wolves are at the bottom.',
    at: facing(...swallowAt(SWALLOW.from.a, SWALLOW.from.r), SWALLOW.x, SWALLOW.z), setup() { seasoned(); } },
  'sinkhole-floor': { name: 'The swallow hole, its floor', what: 'On the floor of the swallow hole by the ash, fourteen metres down, the sky a round of light overhead. The ash is to your right and the chest at the wall’s foot past it; the shelves you would climb out by are along the wall ahead, the lowest two metres up. The wolves that were down here are dead already.', hour: 10,
    say: 'Climb out by the shelves along the wall ahead. The chest is on your right.',
    at: facing(SWALLOW.x, SWALLOW.z, ...swallowAt(SWALLOW.shelf.a0 + SWALLOW.shelf.arc * 5, SWALLOW.rF - 3)), setup() { seasoned(); for (let i = 0; i < PIT.n; i++) S.w.dead['sinkhole:' + i] = true; } },
  /* the old oak (Session 3560; world/oldoak.js): in the ferns at its foot, the fallen limb ahead; and in its bowl, looking out through the widest gap (Session 3595) */
  oldoak: { name: 'The old oak', what: 'A new place in the deep wood of the vale’s south-west corner: the oldest tree in the vale, an oak seven metres through and twice as tall as the wood round it, alone in a clearing of its own making. One of its great limbs came down long ago and leans against the trunk ahead of you: walk up it to the stub it tore from, then jump from one shelf fungus to the next round the trunk. Half way up is a broken limb you can walk out along. Then on, and up into the bowl thirteen metres up where its limbs spring. A chest is there. Glide off over the wood. Three boars sleep under it: crouch and go by, or strike each from hiding where it lies. Wake one and the others get up after it.', hour: 10,
    say: 'Walk up the fallen limb, then jump from shelf to shelf round the trunk. Boars sleep below.',
    at: facing(...oakAt(OAK.from.a, OAK.from.r), ...oakAt(OAK.ramp.a, OAK.ramp.r - 11)), setup() { seasoned(); S.c.glide = true; } },
  'oldoak-top': { name: 'The old oak, its bowl', what: 'In the bowl of the old oak, thirteen metres up among the great limbs, the chest behind you. Look out under the crown over the wood through the widest gap between the limbs; then glide off, or climb down the shelf fungi the way you would have come.', hour: 10,
    say: 'Jump off through the gap ahead and hold jump to glide. The chest is behind you.',
    at: facing(...oakAt(OAK.view.a, OAK.view.r), ...oakAt(OAK.view.look, 10)), setup() { seasoned(); S.c.glide = true; } },
  /* the chapel in the wood (Session 3581; world/chapel.js): at the churchyard's gate, the tower ahead; and on the belfry's floor by the chest */
  chapel: { name: 'The chapel in the wood', what: 'A new place in the wood south of the bay: an old church given back to the trees, its roof gone, inside a ring of churchyard wall with leaning gravestones, a ringed cross and two yews. Its north wall has fallen in at the east end into a heap of rubble. Walk up the heap onto the wall, along its top (jump the stretch that has fallen), up the slope of the west gable to its peak, and step into the bell tower’s upper door. The chest is on the belfry’s floor, eight metres up. Glide off from its broken side. Three outlaws are robbing its graves: two dig south of the church, and one with a bow stands on the wall’s top, on the way up, and watches this gate. The yard’s wall has tumbled in the east: come in there and he does not see you.', hour: 10,
    say: 'Climb the rubble on the far left onto the wall, and along it to the tower. An archer watches.',
    at: facing(...chapelAt(CHAPEL.from.x, CHAPEL.from.z), ...chapelAt(CHAPEL.tx + 3, 0)), setup() { seasoned(); S.c.glide = true; } },
  'chapel-top': { name: 'The chapel in the wood, its belfry', what: 'On the open floor of the chapel’s bell tower, eight metres up, by the chest and the bell that fell. Two of its walls have broken away: look out over the churchyard and the wood, then glide off through the gap in the west side. The outlaws who rob its graves are dead already.', hour: 10,
    say: 'Open the chest, then jump off the broken side of the tower and hold jump to glide.',
    at: [...chapelAt(CHAPEL.tx + 0.1, -0.28), 3.29], /* clear of the wall behind: with it at your back the view was from inside your own head (Session 3604) */ setup() { seasoned(); S.c.glide = true; for (let i = 0; i < 3; i++) S.w.dead['chapel:' + i] = true; } },
  /* and by night (Session 3590; world/chapelkeep.js): in the churchyard at the south door, behind all seven */
  'chapel-night': { name: 'The chapel in the wood, by night', what: 'The same old church, late in the evening. You are crouched at the back of it. Ahead, six of the dead kneel in rows with their backs to you, and a Wraith hangs before the altar. Stand up, run or strike one and miss, and they all get up, a second or so apart. The Wraith holds them up: put it down, and those who are left fall with it. Stay crouched and go up behind it, or shoot it with the bow in your pack, or go out by the door on your right, round to the rubble heap on the north side, and creep along the wall’s top over their heads.', hour: 22,
    say: 'Stay crouched. Six of the dead kneel ahead, and what holds them up is by the altar.',
    at: facing(...chapelAt(-4.9, 0.6), ...chapelAt(4, 0.2)), open() { G.player.sneak = true; }, setup() { seasoned(); give('hunting_bow', 1, true); give('arrow', 20, true); } },
  /* the old war engine (Session 3608; world/engine.js): on the trail as it comes into the clearing, the arm's end ahead; and in its counterweight's box by the chest */
  engine: { name: 'The old war engine', what: 'A new place in the flat wood north of the west road: a great stone-thrower from a war nobody remembers, left cocked and never loosed. Its throwing arm is wound down to the grass at its tail by a windlass, and its counterweight, a box of stones, hangs high between the two frames. Walk up the arm from where it rests on the ground, over the axle six metres up and on up its short end, then drop into the box: there is a chest in it. Three outlaws keep it now: one with a bow stands on the arm itself, over the axle, and looks down it; one with a shield and one with an axe are at its foot. Get in close under it and the bow cannot see you. Glide off from the top.', hour: 10,
    at: facing(...engineAt(ENGINE.from.u, ENGINE.from.v), ...engineAt(-6, 0)), setup() { seasoned(); } },
  'engine-top': { name: 'The old war engine, in the box', what: 'Standing on the stones in the old war engine’s counterweight, the chest in front of you and the arm overhead. Step up onto the rim and look out over the wood, then glide down.', hour: 10,
    at: facing(...engineAt(ENGINE.box.u - 0.5, 0.45), ...engineAt(ENGINE.box.u + ENGINE.chest.du, ENGINE.chest.v)), setup() { seasoned(); for (let i = 0; i < 3; i++) S.w.dead['engine:' + i] = true; } },
  /* the basalt columns (Session 3631; world/columns.js): on the grass west of the stand, where its stair begins; and on its crown by the chest */
  columns: { name: 'The basalt columns', what: 'A new place on the open floor of the dale south of the crypt hill: a stand of six-sided stone columns packed side by side, broken out of the turf. Their low tops make a pavement round the edge; inside it the columns wind up in two turns, each a little higher than the last, to a crown ten metres over the grass with a chest on it. Where the stair goes round, the turn below is a long way down, and twice a few columns have broken off low and the way on is a jump. Four wolves rest on the pavement, two on each side of the way to the stair. Go crouched up the middle and none notices; walk, and two of them do. None of them can follow you up. Glide off from the top.', hour: 10,
    at: facing(...columnsAt(COLUMNS.from.u, COLUMNS.from.v), ...columnsAt(9, 0)), setup() { seasoned(); } },
  'columns-top': { name: 'The basalt columns, on the crown', what: 'On the crown of the basalt columns, ten metres up, the chest in front of you and a ring of taller columns round it. Look out over the dale, then glide down.', hour: 10,
    at: facing(...columnsAt(2.1, 0.5), ...columnsAt(0, 0)), setup() { seasoned(); } },
  /* the round tower (Session 3637; world/roundtower.js): in the meadow below its door; and on its last landing by the chest */
  roundtower: { name: 'The round tower', what: 'A new place at the foot of the wooded hill on the vale’s south edge: a tall round bell tower of pale stone standing alone, its cap fallen in the grass beside it and its top broken. Its door is high in the wall; climb the fallen stones under it. Inside, the floors are gone and only one tread in four of the stair is left in the wall: hop from tread to tread round and up the inside, resting on the landing under each window, to the breach at the top where a chest waits. A fall inside is a long one. Three outlaws keep it: two at its foot, and one with a bow up in the breach, who has the whole meadow under him and cannot see you close under the wall. Climb to him and he has an answer: a hurried shot, then a knife, and a shove if you give him the edge.', hour: 10,
    at: facing(...towerAt(TOWER.from.a, TOWER.from.r), TOWER.x, TOWER.z), setup() { seasoned(); } },
  'roundtower-top': { name: 'The round tower, at the breach', what: 'On the last landing of the round tower, twenty metres up, the chest beside you and the breach in the wall open over the meadow. Look down the inside of the tower, then glide out: you have the glide here (hold jump in the air).', hour: 10,
    at: facing(...towerAt(TOWER.a0 + 0.2, 1.9), ...towerAt(TOWER.a0, 6)), setup() { seasoned(); S.c.glide = true; for (let i = 0; i < 3; i++) S.w.dead['roundtower:' + i] = true; } },
  /* water's dodge as a landing (Session 3850; fx/waterform.js): the same breach, with that move had and no glide, and the way out of it that comes down clear of the tower's fallen blocks */
  'water-fall': { pitch: 0.5, name: 'Turning to water: a high fall', what: 'On the last landing of the round tower, twenty metres up, facing the open breach in its wall and the meadow under it. You can turn to water here. Run off the edge, and press the dodge on the way down, before you land: you splash into a puddle and rise out of it unhurt. Press nothing, and the fall takes most of your health.', hour: 10,
    say: 'Run off the edge ahead. On the way down, press Q (B on a pad).', at: [...towerAt(TOWER.a0 + 0.2, 1.9), 1.96], setup() { seasoned(); S.c.moves = ['uisce:dodge']; S.c.moveOn = { dodge: 'uisce' }; for (let i = 0; i < 3; i++) S.w.dead['roundtower:' + i] = true; } },
  /* (Session 3666): on the landing a turn below him, so that nobody need climb from the ground to meet him */
  'roundtower-archer': { name: 'The round tower, one turn below the archer', what: 'Inside the round tower, on the landing one turn below the top, the archer alive over your head and not yet aware of you. Hop the last six steps of the stair up to him. He starts, looses one hurried shot, throws down his bow and pulls a knife; and he will put both hands in your chest and shove you off if you let him. Block or roll the shove; a held blow sends him over instead, and the fall kills him. His chest is beside him, by the wall, and his bow is yours when he falls.', hour: 10,
    say: 'Hop up the last six steps to him. Block or roll his shove. A held blow sends him over the edge.',
    at: (() => { const [x, z, w] = facing(...towerAt(TOWER.a0, 1.5), ...towerAt(TOWER.a0 + 1.05, 1.7)); return [x, z, w + 1.6]; })(), setup() { seasoned(); for (const i of [1, 2]) S.w.dead['roundtower:' + i] = true; }, open() { const p = G.player; p.pos.y = towerBase() + towerTreads().filter((t) => t.land).at(-2).y; p.vel.set(0, 0, 0); p.grounded = true; } },
  /* the old theatre (Session 3639; world/theatre.js): in the meadow before its stage wall; and on the wall's tallest pier by the chest */
  theatre: { name: 'The old theatre by night', what: 'Night, at the edge of the wood south of the pasture: an open-air theatre of an older age, its stone tiers climbing the slope behind a tall stage wall with three arched doors. Climb the fallen stones to the middle door and step through onto the stage. The way up: walk up the north tiers, cross the passage over the north entrance onto the wall’s broken top, and follow it south, jumping the fallen stretch, to the chest on the tallest piece, nine metres over the stage. Five of the dead kneel in the tiers, watching the stage: they are here from dusk until just before dawn. Walk out on it and they come down to you; or crouch, go in at the north end, and come up on them from the side.', hour: 21.5,
    at: facing(...theatreAt(THEATRE.from.u, THEATRE.from.v), ...theatreAt(THEATRE.wall.uw, 0)), setup() { seasoned(); } },
  'theatre-day': { name: 'The old theatre by day', what: 'A clear morning on the old theatre’s stage, the empty tiers climbing the slope in front of you. Nobody is here by day. Go up into the seats: there are the marks of knees in the dust, facing the stage, each with a little clay lamp, and one of the lamps is still burning.', hour: 10,
    at: facing(...theatreAt(-3.2, 2.5), ...theatreAt(8, 1)), setup() { seasoned(); } },
  'theatre-top': { name: 'The old theatre, on the stage wall', what: 'On the tallest piece of the old theatre’s stage wall, nine metres over the stage, the chest in front of you, the tiers below on one side and the meadow on the other. Glide down: you have the glide here (hold jump in the air).', hour: 10,
    at: facing(...theatreAt(-6.7, 4.0), ...theatreAt(-6.7, 6.7)), setup() { seasoned(); S.c.glide = true; for (let i = 0; i < 5; i++) S.w.dead['theatre:' + i] = true; } },
  /* the broken caravan (Session 3692; world/caravan.js): on the west road's edge over its camp; and on the wool by the chest */
  caravan: { name: 'The broken caravan', what: 'A new place on a shelf of grass below the west road’s last stretch: a merchants’ train that camped here for the night, its wagons drawn round a fire, and was set on and left. A covered house wagon with arrows in its side, a cart thrown over on its side, a tall wain still loaded with wool, a fourth wagon burnt to its frame. The way up is a run of short hops: the crate by the cart, the cart’s upturned side, the stacked crates, the house wagon’s roof, and over a gap the top of the wool, where the chest is. It looks deserted. It is not: three outlaws wait behind the wagons for whoever comes to see, one of them with a bow. Come round a wagon or climb up into view and all three are on you together; go round by the south, crouched, and they have their backs to you.', hour: 10,
    at: facing(...caravanAt(...CARAVAN.from), ...caravanAt(-1, -2)), setup() { seasoned(); } },
  'caravan-top': { name: 'The broken caravan, on the wool', what: 'On top of the wool wain’s load, four metres up, the chest in front of you and the house wagon’s roof across the gap behind you. Jump back over, or glide down: you have the glide here (hold jump in the air).', hour: 10,
    at: facing(...thingAt(CARAVAN.wain.at, CARAVAN.chest - 1.15, 0.1), ...thingAt(CARAVAN.wain.at, CARAVAN.chest, 0)), setup() { seasoned(); S.c.glide = true; for (let i = 0; i < 3; i++) S.w.dead['caravan:' + i] = true; } },
  /* the rockfall (Session 3695; world/boulders.js): in the meadow to the north-east of the field; and on the great block by the chest */
  boulders: { name: 'The rockfall', what: 'A new place in the open meadow under the bare mountain of the far west: long ago a piece of the mountain came down, and its blocks rolled out across the sheep’s grazing and lie where they stopped, from stones you could sit on to one the size of a house. The biggest came to rest on the end of a shepherd’s stone hut and crushed it; another broke through the field wall; a pine they carried down lies pinned under a third. The way up: hop from the low block nearest you to the next two, walk up the slab that leans against the bigger block, jump the crack, then two more blocks and the great block, where the chest is. Four wolves go up and down the field’s near side in a file, past the first block and off to the far end behind the great block, and back: let them go by, then run for the rocks. None of them can come up after you.', hour: 10,
    at: facing(...bouldersAt(...BOULDERS.from), ...bouldersAt(0, -8)), setup() { seasoned(); } },
  'boulders-top': { name: 'The rockfall, on the great block', what: 'On top of the great block, about seven metres over the meadow, the chest in front of you and the crushed hut below on your right. Four wolves go by below, up and down. Glide down clear of them: you have the glide here (hold jump in the air).', hour: 10,
    at: facing(...bouldersAt(BOULDERS.chest[0], BOULDERS.chest[1] - 1.6), ...bouldersAt(...BOULDERS.chest)), setup() { seasoned(); S.c.glide = true; } },
  /* the old mine head (Session 3713; world/minehead.js): in the clearing at the foot of the spoil heap; and on the deck under the wheel by the chest */
  minehead: { name: 'The old mine head', what: 'A new place in the south wood: a clearing where somebody once dug for iron and gave it up. A tall timber frame stands over the boarded shaft with a great wheel at its head; a horse gin that wound the rope sits grey in its ring; a trestle that carried the ore out to a bin on stilts is half fallen, and the spoil is heaped against the bin. The way up: walk up the spoil heap, hop onto the bin’s roof, go up the trestle and jump where its planks are gone, then up the treads nailed to the frame’s north side to the deck under the wheel, where the chest is. It is somebody’s chest: once you are up on the bin’s roof three outlaws start home down the old track in the wood, and they are in the yard about half a minute after. They have not seen you.', hour: 10,
    at: facing(...mineAt(...MINEHEAD.from), ...mineAt(16, 6)), setup() { seasoned(); } },
  'minehead-home': { name: 'The old mine head, its owners coming home', what: 'On the roof of the ore bin, the broken trestle ahead of you and the chest up under the wheel at its far end. Three outlaws, one with a bow, are on their way back to it down the track behind you on the right, and will be in the yard in about half a minute. They have not seen you, but will if you stay on this roof. Be quick and be gone, wait and shoot them from above, glide away over their heads (hold jump in the air), or climb down behind their backs, crouched. A bow and arrows are in your pack.', hour: 10,
    at: facing(...mineAt(13.4, 0), ...mineAt(0, 0)), setup() { seasoned(); S.c.glide = true; give('hunting_bow', 1, true); give('arrow', 20, true); } },
  'minehead-top': { name: 'The old mine head, under the wheel', what: 'On the deck at the top of the frame, eleven metres up, the great wheel beside you and the chest in front of you; the stair of treads you came up is behind you. Glide down: you have the glide here (hold jump in the air).', hour: 10,
    at: facing(...mineAt(-2.3, -1.3), ...mineAt(...MINEHEAD.chest)), setup() { seasoned(); S.c.glide = true; for (let i = 0; i < 3; i++) S.w.dead['mine:' + i] = true; } },
  /* the crannog (Session 3752; world/crannog.js): on the shore at the causeway's foot, looking out along it; and in the round house by the chest */
  crannog: { name: 'The crannog', what: 'A new place off the south-east shore, in the wood between the barrow and the whale’s bones: an island somebody built in the sea long ago, a palisade of stakes round a round house under a cone of thatch. The causeway of planks on piles that ran out to it has lost most of its planks. The way across: walk out along what is left of the deck, then jump from one standing bent to the next over the water, seven jumps at a run (a sprint carries you over the next one), to the gate; one bent has only a plank along its south side. An outlaw with a bow stands in the gate and shoots at whoever is on the causeway; two more are inside. The chest is in the round house. Fall in and you swim.', hour: 10,
    at: facing(...crannogAt(...CRANNOG.from), ...crannogAt(0, 0)), setup() { seasoned(); } },
  'crannog-in': { name: 'The crannog, in the round house', what: 'Inside the round house on the island, by its cold hearth, the chest in front of you; light comes in at the door and through a hole in the thatch.', hour: 10,
    at: facing(...crannogAt(CRANNOG.chest[0] - 1.6, CRANNOG.chest[1]), ...crannogAt(...CRANNOG.chest)), y: CRANNOG.isle.top /* on the earth floor, not the thatch over it */, setup() { seasoned(); for (let i = 0; i < 3; i++) S.w.dead['crannog:' + i] = true; } },
  /* the old tithe barn (Session 3772; world/barn.js): in the meadow by the wain, the porch before you; and on the loft by the chest */
  barn: { name: 'The old tithe barn', what: 'A new place in the west meadow, between the west road and the south-west wood: a great stone barn the vale’s harvest was once carried to. Its roof is gone from all but the north end, so its oak trusses stand bare against the sky, and a stretch of its east wall has fallen. A hay wain was left by the porch. The way up: the cask, the wain, the bales and the load of hay, onto the porch’s roof and up it to the barn’s wall; along the wall’s top, then walk a tie-beam across the open barn six metres up to the far wall, along that wall north (jump where its top has fallen), and out along the last beam onto the hay loft under the slates. The chest is there. Five outlaws live on the floor inside, too many to walk in on; they do not look up, but one who sprints over their heads is heard.', hour: 10,
    at: facing(...barnAt(...BARN.from), ...barnAt(0, 6)), setup() { seasoned(); S.c.glide = true; } },
  'barn-beam': { pitch: 0.62, name: 'The old tithe barn, over their heads', what: 'On the east wall’s top, six metres up, at the end of the oak beam that crosses the open barn. Five outlaws are on the floor below and have not seen you: they do not look up. Walk over them to the far wall, along it to the right, jump where its top has fallen, and out along the last beam to the chest. Sprint, and they hear you, and one of them has a bow.', hour: 10,
    at: facing(...barnAt(-3.6, 5.8), ...barnAt(-3.6, 0)), get y() { return barnBase() + BARN.h; }, setup() { seasoned(); S.c.glide = true; } },
  'barn-top': { name: 'The old tithe barn, on the loft', what: 'On the hay loft under the barn’s last slates, six metres over the floor, the chest in front of you; behind you the open bays and the bare trusses you came along. Glide off the wall’s top: you have the glide here (hold jump in the air).', hour: 10,
    at: facing(...barnAt(BARN.chest[0] - 1.6, BARN.chest[1]), ...barnAt(...BARN.chest)), get y() { return barnBase() + loftY(); } /* on the loft, not the slates over it: asked as the jump-in opens, when the vale's land is the one loaded */, setup() { seasoned(); S.c.glide = true; } },
  /* the old hunting lodge (Session 3820; world/huntlodge.js): in the yard at the fallen oak's root, looking along its trunk to the lodge; and in the west chamber by the chest */
  huntlodge: { name: 'The old hunting lodge', what: 'A new place in the west wood, south of the old siege engine: a lodge somebody kept for the hunt, a stone undercroft and a hall of oak frame and daub over it, with a stone chimney at its west end. A great oak came down across it from the east years ago: its roots stand up out of their pit, and its trunk lies over the yard and the east gable into the hall, where its dead crown broke the roof and half the floor. The way up is the tree: the stub of root by its foot, then walk up the trunk over the gable into the broken hall. From the trunk’s end, a running leap down and across the hole in the floor onto what is left of the hall’s boards; the chest is in the one room still under its roof. Fall short and you are in the undercroft, where a bear has its den: out of its door, which is too narrow for the bear, and round again.', hour: 10,
    at: facing(...lodgeAt(...HUNTLODGE.from), ...lodgeAt(4, 0)), setup() { seasoned(); } },
  'huntlodge-leap': { pitch: 0.62, name: 'The old hunting lodge, over the bear', what: 'At the end of the fallen oak’s trunk, inside the broken hall. Take a running leap down and across the hole in the floor to the boards on the far side. A bear lies in the dark below. Fall short and it gets up: you have about two seconds to be out of the door on your right, which is too narrow for it.', hour: 10,
    at: facing(...lodgeAt(6.4, 0.75), ...lodgeAt(-4, 0.2)), get y() { return lodgeBase() + 5.0; }, setup() { seasoned(); } },
  'huntlodge-top': { name: 'The old hunting lodge, in the west chamber', what: 'In the west chamber of the hall, the one room left under its roof, by the cold hearth; the chest in front of you; behind you the broken hall, the hole in the floor and the fallen oak’s trunk you leapt from.', hour: 10,
    at: facing(...lodgeAt(HUNTLODGE.chest[0] + 1.6, HUNTLODGE.chest[1]), ...lodgeAt(...HUNTLODGE.chest)), get y() { return lodgeBase() + HUNTLODGE.floor; } /* on the hall's floor, not the roof over it: asked as the jump-in opens, when the vale's land is the one loaded */, setup() { seasoned(); } },
  /* the old tiltyard (Session 3865; world/tiltyard.js): in the lists by the tilt, looking at the stand; and in the lord's box by the chest */
  tiltyard: { name: 'The old tiltyard', what: 'A new place in the west meadow, south of the west road: the lists where a lord held his tournament once, long since left. A fenced field with the tilt, the painted barrier the riders charged along, down its middle; a quintain to tilt at; a pavilion fallen in; and on the north side the timber stand the gentry watched from, its lord’s box raised behind the top tier under what is left of a striped canopy. The stand is rotten: its two low tiers have fallen away along its whole front. The way up is its east end, which has slumped into a slope of boards: walk up it onto the third tier, then a running jump along that tier over the bay that went through, and the tiers above it a step at a time to the box and the chest. Jump short and you are under the stand: out of its open front and round again.', hour: 10,
    at: facing(...tiltAt(...TILTYARD.from), ...tiltAt(0, -18)), setup() { seasoned(); } },
  'tiltyard-top': { name: 'The old tiltyard, in the lord’s box', what: 'In the lord’s box at the top of the stand, under the torn canopy; the chest in front of you; behind you the tiers, the lists and the tilt.', hour: 10,
    at: facing(...tiltAt(TILTYARD.chest[0] + 0.3, TILTYARD.chest[1] + 1.8), ...tiltAt(...TILTYARD.chest)), get y() { return tiltBase() + TILTYARD.box.floor; } /* on the box's floor: asked as the jump-in opens, when the vale's land is the one loaded */, setup() { seasoned(); } },
  'tiltyard-bout': { name: 'The old tiltyard, a bout', what: 'In the lists, the outlaws’ ring before you. One of them waits in it and two look on over the painted barrier. Walk up and he alone fights you; beat him and the next comes round to take his place. The third is the best of them. Strike or shoot one who is looking on, and all who are left come at once.', hour: 10,
    at: facing(...tiltAt(6.5, 6), ...tiltAt(-9, 4.5)), setup() { seasoned(); } },
  'tiltyard-duelist': { name: 'The old tiltyard, the last bout', what: 'The outlaws’ ring on a day when a Duelist is there, the three outlaws already beaten. The Duelist has taken their place in the ring before you for the last bout. Walk up: a bow, and then the fight. On such a day the Duelist looks on with the others until the three are down.', hour: 10,
    say: 'The outlaws are beaten, and the Duelist who was watching has the last bout. Walk up, and let them bow first.',
    at: facing(...tiltAt(6.5, 6), ...tiltAt(-9, 4.5)), setup() { seasoned(); S.w.day = duelDay('tiltyard', (d) => findDay('clear', 10, d) === d); for (let i = 0; i < 3; i++) S.w.dead['tiltyard:' + i] = true; } },
  /* the cliff stair (Session 3883; world/cliffstair.js): at its foot in the wood, looking up; on the fourth landing before the
     gallery's gap; and in the watchers' hut on the ledge by the chest. The glide is yours in all three, for the way down */
  cliffstair: { name: 'The cliff stair', what: 'A new place in the far wood of the vale’s north-east, under the north wall: an old stair of timber pinned to the cliff, six flights back and forth up the rock to a long ledge fifty metres over the trees, where somebody once kept a watch. Its lowest flight has lost its treads over a stretch, and only the stringer by the rock is left to walk; at the fourth turn a gallery runs on along the face and has lost its planks over a gap you jump at a run. At the top, a drystone hut, a cold beacon and a hoist whose rope hangs broken down the face. The chest is in the hut.', hour: 10,
    at: facing(...CLIFFSTAIR.from, 842, -418), setup() { seasoned(); S.c.glide = true; } },
  'cliffstair-gap': { name: 'The cliff stair, at the gallery', what: 'On the fourth landing of the cliff stair, thirty-six metres over the wood. The gallery runs on west along the face before you, and a few metres on its planks are gone: a running jump carries you over; a walking one does not. An outlaw with a shield is at the head of the flight beyond, and comes down once you are over.', hour: 10,
    at: facing(832.8, -421.0, 818, -421.0), get y() { return stairPlan().gallery.y; } /* asked as the jump-in opens, when the vale's land is the one loaded */, setup() { seasoned(); S.c.glide = true; } },
  'cliffstair-held': { name: 'The cliff stair, held', what: 'On the first landing of the cliff stair, nine metres up. An outlaw with an axe holds the next landing, at the top of the flight before you, and comes down when you start up it. Beyond him: the gallery’s jump, a man with a shield who comes down once you have landed, and two more on the ledge, one with a bow. The rails on the outer side stop a fall where they still stand.', hour: 10,
    at: facing(851.2, -413.5, 834, -414.6), get y() { return stairPlan().landings[0].y; }, setup() { seasoned(); S.c.glide = true; } },
  'cliffstair-top': { name: 'The cliff stair, in the watchers’ hut', what: 'In the drystone hut on the ledge at the top of the cliff stair, the chest in front of you. Out of its door: the beacon at the lip, the hoist, and the whole far wood and the bay below. Glide off the edge for the way down.', hour: 10,
    at: facing(830.2, -446.4, 831.15, -448.65), setup() { seasoned(); S.c.glide = true; for (let i = 0; i < 4; i++) S.w.dead['cliffstair:' + i] = true; /* whoever held it has been beaten (Session 4038) */ } },
  /* the unfinished keep (Session 3889; world/keepworks.js): on the grass south of the scaffold's foot, looking up at it; on the
     west face's walkway before the boards that are gone; and on the working floor at the top by the chest. The glide is
     yours in the last, for the way down */
  keepworks: { name: 'The unfinished keep', what: 'A new place on the high ground in the vale’s far west: a castle somebody began here and never finished. Its keep stands at four heights, the north wall thirteen metres, the south barely over the door; the builders’ scaffold still rings it, poles and boards climbing round three of its faces; and on top, on a floor of joists, the treadwheel crane that lifted every stone, its rope broken. Round it the bailey that was only ever footings, the masons’ lodge fallen in, stacks of cut stone. The way up is the scaffold’s walkway, from the grass by the west face; where its boards are gone before the corner, a running jump; then up the north face and the east, along the east wall’s top and up its stepped courses to the crane and the chest.', hour: 10,
    at: facing(...keepAt(...KEEPWORKS.from), ...keepAt(0, 0)), setup() { seasoned(); } },
  'keepworks-gap': { name: 'The unfinished keep, at the gap', what: 'On the scaffold’s walkway along the west face of the unfinished keep, three and a half metres up. A few steps on, its boards are gone: a running jump carries you over to the corner; a walking one drops you on the grass.', hour: 10,
    at: facing(...keepAt(-7.1, -2.75), ...keepAt(-7.1, -8)), get y() { return keepBase() + KEEPWORKS.walk.l1; } /* asked as the jump-in opens, when the vale's land is the one loaded */, setup() { seasoned(); for (let i = 0; i < 3; i++) S.w.dead['keepworks:' + i] = true; /* the jump by itself: `keepworks-chase` is with them behind you (Session 4038) */ } },
  'keepworks-chase': { name: 'The unfinished keep, chased up it', what: 'At the foot of the scaffold on the unfinished keep. Three outlaws are camped among the cut stone behind you on the left, and see whoever is on the boards: two come up after you and one shoots from the grass. They cannot jump. Run up and take the gap at a run to be rid of them, or turn and fight on the boards.', hour: 10,
    at: facing(...keepAt(-7.1, 11.6), ...keepAt(-7.1, 0)), setup() { seasoned(); } },
  'keepworks-crane': { name: 'The unfinished keep, the man at the crane', what: 'On the east wall’s top, eleven metres up, the stepped courses before you and the crane beyond them. The best of the outlaws is on the working floor with the chest, and comes at you when you step up to it. There is a drop on both sides of the wall, for him as for you.', hour: 10,
    at: facing(...keepAt(4.9, 4.4), ...keepAt(4.9, -4)), get y() { return keepBase() + KEEPWORKS.keep.top.e; }, setup() { seasoned(); S.c.glide = true; for (let i = 0; i < 3; i++) S.w.dead['keepworks:' + i] = true; } },
  'keepworks-top': { name: 'The unfinished keep, at the crane', what: 'On the working floor at the top of the unfinished keep, thirteen metres up, the chest before you and the treadwheel crane beside it. Over the north wall, the crane’s jib and its broken rope; below, the bailey, the stacks of stone and the whole far west of the vale. Glide off for the way down.', hour: 10,
    at: facing(...keepAt(KEEPWORKS.chest[0] + 1.9, KEEPWORKS.chest[1]), ...keepAt(...KEEPWORKS.chest)), get y() { return keepBase() + KEEPWORKS.keep.top.n; } /* on the working floor */, setup() { seasoned(); S.c.glide = true; for (let i = 0; i < 4; i++) S.w.dead['keepworks:' + i] = true; } },
  /* the old dovecote (Session 4109; world/dovecote.js): on the grass east of the tower, the heap before you; on the wall top
     where its steps reach the full height, facing the keeper's floor in the middle; and on that floor by the chest. The glide
     is yours in the last two, for the way down */
  dovecote: { name: 'The old dovecote', what: 'A new place in the meadow under the rock face in the vale’s west: the round stone dovecote of a manor that is gone to its footings, nine metres tall, its roof fallen in and its east side broken open down to a heap of its own stones. Inside, its walls are holed with nests from the floor to the top, and up the middle stands the oak post the keeper’s ladder turned on, a little boarded floor at its top with the chest. The way up is the heap to the breach, then the broken wall top north of it, a step at a time, round to the full height; from the ring, a running jump in to the keeper’s floor. Doves sit on the wall and go up as you come.', hour: 10,
    at: facing(...doveAt(...DOVECOTE.from), ...doveAt(3, 0)), setup() { seasoned(); } },
  'dovecote-wall': { name: 'The old dovecote, on the wall top', what: 'On the wall top of the old dovecote, nine metres up, where its broken steps reach the full height. Before you, over the drop to the earth floor inside, the keeper’s little boarded floor at the top of the post, with the chest: a running jump carries you to it; a walking one drops you inside, and the low door in the south wall lets you out.', hour: 10,
    at: facing(...doveAt(4.05 * Math.cos(-2.4), 4.05 * Math.sin(-2.4)), ...doveAt(0, 0)), get y() { return doveBase() + DOVECOTE.h; } /* asked as the jump-in opens, when the vale's land is the one loaded */, setup() { seasoned(); S.c.glide = true; } },
  'dovecote-top': { name: 'The old dovecote, on the keeper’s floor', what: 'On the keeper’s boarded floor at the top of the post in the middle of the old dovecote, the chest before you; round you the ring of the wall top and the nests going down into the dark, and over the wall the rock face and the meadow. Glide off for the way down.', hour: 10,
    at: facing(...doveAt(DOVECOTE.chest[0], DOVECOTE.chest[1] + 1.3), ...doveAt(...DOVECOTE.chest)), get y() { return doveBase() + DOVECOTE.deck.y; } /* on the keeper's floor */, setup() { seasoned(); S.c.glide = true; } },
  /* the stone giant (Session 3593; actors/colossus.js): a heap of masonry on a wide stone floor laid for it in open grass
     in the vale's north-west, and the same at half its health. Sword and shield in hand, a bow and a staff in the pack */
  colossus: { name: 'A stone giant', what: 'A wide stone floor in open grass, a clear morning. Ahead lies a heap of broken masonry. Walk at it and it gets up: a giant nearly eight metres tall, of stones that do not touch. A blade does almost nothing to its stone; what you want is the light that holds it up. Let its fist come down beside you, run up its arm to the back of its neck and strike the light there, and jump off when it starts to tremble. When a stamp misses you its knee stands open: strike that until it kneels. A bow or a staff can hit the light from the ground whenever it shows. Jump the long arm as it sweeps round, or stand behind a slab it has thrown. When its arms and shoulders fly out from it, stand in a gap between them: they come back the way they went. A bow and a staff are in your pack. It is nowhere in the game but here, and its name is a plain draft.', hour: 9,
    say: 'Its stone hardly feels a sword. Get out from under its fist, then run up its arm and strike the light at its neck.',
    at: [COLOSSUS_AT.x, COLOSSUS_AT.z + COLOSSUS_AT.from, 0], setup() { blooded(); carry('round_shield'); give('hunting_bow', 1, true); give('arrow', 90, true); give('old_staff', 1, true); S.c.skills.bow = [22, 0]; S.c.skills.arcana = [22, 0]; setFlag('colossus'); } },
  'colossus-late': { name: 'A stone giant, half beaten', what: 'The same giant on the same floor with half its health gone. It gets up, and its legs burst: what is left fights on with its hands for feet. Its fist is still a way up, with either arm, and it drags itself straight at you along the floor: step aside, and strike the light that falls in front of it.', hour: 9,
    say: 'Step aside when it drags itself at you, then strike the light in front of it.',
    at: [COLOSSUS_AT.x, COLOSSUS_AT.z + COLOSSUS_AT.from, 0], setup() { blooded(); carry('round_shield'); give('hunting_bow', 1, true); give('arrow', 90, true); give('old_staff', 1, true); S.c.skills.bow = [22, 0]; S.c.skills.arcana = [22, 0]; setFlag('colossus'); setFlag('colossus_late'); } },
  /* the gargoyle (Session 3410; actors/gargoyle.js): a ruined court on a bare hilltop in the far east, made for this
     jump alone. Sword and shield in hand, a bow and a staff in the pack, as the duelist's has: each matters here */
  gargoyle: { name: 'A gargoyle', what: 'On a hilltop, of a ruined shrine inside its ring of columns, with six gods on plinths in a row ahead, three each side of a seventh plinth that is bare, and a carved grotesque on the gate behind them. Walk at the gods, or shoot it, and it wakes and takes to the air. It circles out of a sword’s reach and dives: roll through the dive, or run out from under it, and strike it where it lands. On the ground, guard the gust of its wings, jump its tail, and step round its pounce. Under half its health it perches on a broken pillar, turns to stone and mends: shoot it off, climb the fallen drum beside the pillar and strike it, or break the pillar. A bow and a staff are in your pack. Another sleeps in the lesser gate, the dungeon in the Deepwood. Its name is a plain draft.', hour: 9,
    say: 'Walk at the gods, or shoot the figure on the gate. A bow and a staff are in your pack.',
    at: [GARG_AT.x, GARG_AT.z - 6 + GARG_AT.from, 0], y: GARG_AT.y, setup() { blooded(); carry('round_shield'); give('hunting_bow', 1, true); give('arrow', 60, true); give('old_staff', 1, true); S.c.skills.bow = [22, 0]; S.c.skills.arcana = [22, 0]; setFlag('gargoyle'); } },
  /* the same court as a place to walk round and read (Session 3454): begun at the foot of its south steps, and the
     gargoyle sleeps through it unless it is struck */
  'gods-shrine': { name: 'The gods’ shrine', what: 'A ruined shrine on a hilltop, seen from the foot of its steps: a ring of columns, some whole with stone still across them, some broken, some fallen; inside, six gods on plinths and a seventh plinth that is bare. Walk up the steps and read each plinth. The carved grotesque on the gate at the back stays asleep unless you strike it. The gods’ lines are plain drafts.', hour: 10,
    at: [GARG_AT.x, GARG_AT.z + 24, 0], setup() { blooded(); carry('round_shield'); setFlag('gargoyle'); setFlag('gods-quiet'); } },
  /* Aldred's statue (Session 3526; world/aldredstatue.js): in a court of its own on a quiet rise in the vale's south-west,
     put up for this jump alone until Ironhaven is built to hold it. You stand fifteen metres before it, looking up */
  'aldred-statue': { far: true, name: 'A statue of Aldred', what: 'A marble statue in a small paved court, fifteen metres ahead and about fourteen metres tall with its plinth: a young man twice life size, bare-chested and long-haired, a sword thrust up in his right hand, his left held open. The plinth carries his name and a carved panel on each face: a healer at a sickbed, a man going down a great stair into the dark, a hand raised over three children, and three wolves turning away. Flowers and candle stubs lie on its steps. Walk round it and climb its steps. It is meant for the city of Ironhaven, and stands nowhere in the game but here.', hour: 8.5,
    at: [STATUE_AT.x - Math.sin(STATUE_AT.yaw) * STATUE_AT.from, STATUE_AT.z - Math.cos(STATUE_AT.yaw) * STATUE_AT.from, STATUE_AT.yaw + Math.PI], y: STATUE_AT.y, setup() { blooded(); setFlag('aldred-statue'); }, open() { G.cam.pitch = -0.2; } },
  /* the new figure (Session 3536; actors/figure.js, actors/people.js): the player rebuilt, on these two links alone. The
     first stands the old body and three levels of the new in a row by the road, with five more doing things behind
     them; the second is a fight in the new body. `?level=A`, `B` or `C` after either picks what you wear there */
  'people-new': { name: 'A more realistic figure: the row', what: 'A clear morning by the west road, on a floor of boards laid on the meadow so that no grass hides a boot. You are the new figure, at the level recommended (B). Seven metres ahead two bodies stand in a row with a name over each: the body everyone had before, and the one everyone has now. Behind them more of level B are on guard with a shield, held in the middle of a swing, seated (a woman in a long skirt), speaking (a woman), and walking up and down beside one of the old bodies doing the same. Walk up to their faces and round their backs; they watch you. Your pack holds armour to try on. Add &level=A or &level=C to the link to wear another level yourself.', hour: 8.5,
    at: [SHOW.x - Math.sin(SHOW.yaw) * SHOW.from, SHOW.z - Math.cos(SHOW.yaw) * SHOW.from, SHOW.yaw + Math.PI], get y() { return deckTop(); }, setup() { blooded(); for (const id of ['round_shield', 'leather_jerkin', 'crown_mail', 'leather_cap', 'kettle_hat', 'crown_helm', 'hide_gauntlets', 'iron_gauntlets', 'leather_greaves', 'iron_greaves']) give(id, 1, true); setFlag('people-new'); }, open() { G.cam.pitch = -0.08; } },
  'people-clothes': clothesJump(blooded),
  'people-eyes': eyesJump(blooded),
  /* a range of faces, from the plainest to the fairest (Session 3647; actors/faces-show.js) */
  'faces-range': facesJump(blooded),
  'peoples-six': sixJump(blooded),   /* who you can be (Session 4102) */
  'faces-moods': moodsJump(blooded),
  /* a talk seen from close on the one speaking (game/talkview.js; Session 3658; his C on #3165), with the new bodies on for this link */
  'talk-close': { name: 'A talk, seen close', what: 'Mid-morning at the Crown’s camp under the North Door, two steps from Captain Ronan. Press E: the view moves in on his head and shoulders, above the page, and stays on him while you answer. Ask “What’s inside?” and his face changes with the line. Say farewell and the view goes back behind you.', hour: 10,
    at: before('captain', 2.4), setup() { blooded(); setFlag('people-all'); } },
  'people-new-fight': { name: 'A more realistic figure: a fight', what: 'The west road on a clear morning. You are the new figure with a sword and a shield, and two outlaws stand on the road twelve metres ahead. Fight them: watch your own back, arms and legs as you swing, block and roll, and how you lie if they kill you.', hour: 8.5,
    at: [FIGHT.x - Math.sin(FIGHT.yaw) * FIGHT.from, FIGHT.z - Math.cos(FIGHT.yaw) * FIGHT.from - 0.9, FIGHT.yaw + Math.PI], setup() { blooded(); carry('round_shield'); setFlag('people-new-fight'); } },
  /* the dead made over (Session 3636; actors/dead.js): all twelve to walk among, and three to fight */
  'dead-show': { name: 'The dead: all twelve', what: 'The west road on a clear morning. Twelve of the dead stand in three rows a few steps ahead: the soldiers of the gates in front, those of the graves behind them, the burnt ones of the Crypt of Embers at the back. They do not see you: walk among them and look. Strike one and it fights.', hour: 8.5,
    at: [-190 - 7, 150.9 - 0.9, Math.PI / 2 + Math.PI], setup() { blooded(); setFlag('dead-show'); } },
  'dead-fight': { name: 'The dead: three to fight', what: 'The west road on a clear morning, with a sword and a shield. Three of the dead kneel on the road twelve metres ahead, one of each kind: a soldier of the gates, one from a grave and a burnt one. They rise as you come near. Watch how they get up, how they carry their heads and how they walk.', hour: 8.5,
    at: [-190 - 12, 150.9 - 0.9, Math.PI / 2 + Math.PI], setup() { blooded(); carry('round_shield'); setFlag('dead-fight'); } },
  ...voiceJumps({ blooded, carry }),   /* you, an outlaw, a wolf and one of the dead, heard (Session 3935): written in game/voicejump.js */
  /* the two ways the dead fight (Session 3643; actors/deadways.js), one of each alone */
  'dead-shield': { name: 'The dead: a shield soldier', what: 'The west road on a clear morning, with a sword and a shield, and a bow and arrows in your pack. One of the gates’ soldiers kneels on the road eight metres ahead, and comes on behind its shield. A plain blow from the front is turned. Run round it, turn its own blow aside, or hold a heavy blow to break its guard; an arrow shot at the shield stays in it.', hour: 8.5,
    at: [-190 - 8, 150.9, Math.PI / 2 + Math.PI], setup() { blooded(); carry('round_shield'); give('hunting_bow', 1, true); give('arrow', 20, true); setFlag('dead-shield'); } },
  'dead-rise': { name: 'The dead: one that rises', what: 'The west road on a clear morning, with a sword and a shield. One of the graves’ dead kneels on the road eight metres ahead. Beaten, it falls apart into a heap of bones, stirs and rattles, and after about four seconds draws together and stands again with half its health, once. Strike the heap and it is ended.', hour: 8.5,
    at: [-190 - 8, 150.9, Math.PI / 2 + Math.PI], setup() { blooded(); carry('round_shield'); setFlag('dead-rise'); } },
  /* everyone in the new body (Session 3610; actors/people.js): the four links it was judged on before it was given to
     everyone (Session 3674). The player at level B; everyone else B within thirty metres and the light body beyond */
  'people-town': { name: 'The new bodies: Ironhaven’s square by day', what: 'Late morning at the south side of the King’s Square in Ironhaven, facing the statue. Everyone here is in the new body: the townsfolk in their hats, hoods, dresses and aprons, and the watch.', hour: 11, zone: 'ironhaven',
    at: [PLAN.square.x0 + 45, PLAN.square.z1 - 5, 0], setup() { blooded(); setFlag('people-all'); } },
  'people-children': { name: 'The children of Ironhaven', what: 'Late morning in the King’s Square in Ironhaven, before two children who stand looking at the statue: a girl of nine and a boy of ten. A small boy of seven is across the square with his father. Children have heads, faces and bodies of their own.', hour: 10.8, zone: 'ironhaven',
    at: facing(-10.6, -353.8, -11.9, -350.9), setup() { blooded(); setFlag('people-all'); } },   /* (Session 3707) */
  'people-village': { name: 'The new bodies: Ashenmoor in the afternoon', what: 'Three in the afternoon in the village square. Everyone is in the new body: walk up to them and away again, and watch for the moment a body changes at about thirty metres (you should not see it).', hour: 15,
    at: facing(-42.5, 157, -35, 163), setup() { arrived(); setFlag('people-all'); } },
  'people-fight': { name: 'The new bodies: three outlaws', what: 'The west road on a clear morning. You have a sword and a shield, and three outlaws stand on the road twelve metres ahead, all in the new body, as you are. Fight them: watch how they swing, stagger and fall.', hour: 8.5,
    at: [FIGHT.x - Math.sin(FIGHT.yaw) * FIGHT.from, FIGHT.z - Math.cos(FIGHT.yaw) * FIGHT.from - 0.9, FIGHT.yaw + Math.PI], setup() { blooded(); carry('round_shield'); setFlag('people-all'); setFlag('people-fight'); } },
  'people-soldiers': { name: 'The new bodies: a patrol against outlaws', what: 'The road north of Ashenmoor at eight in the morning. Two soldiers of the Crown are walking down the road toward you, and three outlaws in the new body stand in the grass beside them: the soldiers fight them, and you can join in.', hour: 8,
    at: meet('vale', 1, 8, 17), setup() { blooded(); carry('round_shield'); setFlag('people-all'); setFlag('people-soldiers'); } },
  /* the duelist (Session 3401; actors/duelist.js): on the west meadow, fifteen metres before it, the first morning. Armed as
     `bridge` arms you; the shield, a bow and a staff are in the pack, to fight it each way */
  duelist: { name: 'A Duelist', what: 'A tall figure in a dark coat and a red cloak, a longsword in hand, fifteen metres ahead on open grass. It waits until you come near or strike it. Then it stops, looks at you for a second or two and bows, while the music holds its breath; strike it as it bows and it turns the blow aside and answers, and the fight, and the fast music, begin. It reads you: the same quick blow a third time running meets its blade. It holds a guard that turns a plain blow aside and answers it: turn its blows as they land (a shield is in your pack), break the guard with a held blow, or hit it after its own. It feints, it steps back out of a swing and thrusts, and it will not let you drink close by. Under half its health it takes the sword in both hands and stops guarding. Since Session 3423 others like it wait now and then about the vale and the Deepwood (the jump “A Duelist by the road”); this is the first, alone, to learn the fight on.', hour: 8.5,
    say: 'Go nearer and it will bow to you before it fights. It turns plain blows aside: parry it, break its guard with a held blow, or strike after its own has missed. A shield, a bow and a staff are in your pack.',
    at: [DUEL.x + DUEL.off, DUEL.z, Math.PI / 2], setup() { blooded(); give('round_shield', 1, true); give('hunting_bow', 1, true); give('arrow', 40, true); give('old_staff', 1, true); S.c.skills.bow = [22, 0]; S.c.skills.arcana = [22, 0]; setFlag('duelist'); } },
  /* a Duelist met in the world (Session 3423): the first clear morning on which the day's roll has one wait south of the
     west road, from the road, forty metres off. Armed as the jump above arms you */
  'duelist-road': { name: 'A Duelist by the road', what: 'The west road out of Ashenmoor on a clear morning. Forty metres ahead on the meadow south of it a swordsman stands waiting, sword out. It is one of nine places in the vale and the Deepwood where a Duelist may wait: on about one day in three at each, never two in sight of each other, and nobody on the first day. It lets you walk by; come within twelve metres, or strike it, and it fights as the first one does, though this one has its own build, colours and habits. Beaten, it is gone, and another may come on a later day. It leaves gold, a Healing Draught and one piece of gear.', hour: 8.5,
    say: 'A Duelist waits ahead, off the road. Walk past, or go to it. A shield, a bow and a staff are in your pack.',
    at: facing(DUELS.vale[0].x + 6, DUELS.vale[0].z - 39.5, DUELS.vale[0].x, DUELS.vale[0].z), setup() { blooded(); give('round_shield', 1, true); give('hunting_bow', 1, true); give('arrow', 40, true); give('old_staff', 1, true); S.c.skills.bow = [22, 0]; S.c.skills.arcana = [22, 0]; S.w.day = duelDay(DUELS.vale[0].id, (d) => findDay('clear', 8.5, d) === d); } },
  /* Varek, in the flesh (Session 3430; actors/varek.js): on the open rise west of the village late on a clear afternoon, the
     sun low behind you and on him, three metres off. Nothing to fight and nothing to say: a body to walk round */
  varek: { name: 'Varek', what: 'The villain, as a man you can stand in front of: three metres ahead on open grass, late on a clear afternoon. He is tall, bald and gaunt, in a torn black robe, and hangs just off the ground (the body Michael chose, 23 Dec 2026). He looks at you; walk round him and his head follows, and when you pass his shoulder he turns. Now and then he tilts his head, takes a long worn book from his coat and reads it, turns a hand over to look at the inside of his wrist, or lays a hand where the book is kept. He says nothing yet and cannot be hit.', hour: 16.6,
    say: 'Walk round him. He says nothing yet, and nothing here can hurt you.',
    at: [VAREK_AT.x - VAREK_AT.off, VAREK_AT.z, -Math.PI / 2], setup() { seasoned(); setFlag('varek'); } },
  'varek-art': { name: 'Varek, as the concept art has him', what: 'The same as `varek`, kept because its link was handed out: since Michael chose this body (23 Dec 2026) there is one Varek, and both links show him. Tall, bald and gaunt, in a torn black robe, hanging just off the ground. He says nothing yet and cannot be hit.', hour: 16.6,
    say: 'Walk round him. He says nothing yet, and nothing here can hurt you.',
    at: [VAREK_AT.x - VAREK_AT.off, VAREK_AT.z, -Math.PI / 2], setup() { seasoned(); setFlag('varek-art'); } },
  watchtower: { quest: true, name: 'The old watchtower', what: 'Three outlaws, an archer and their chief, and Corwin’s strongbox. A Small Matter.', hour: 16.5,
    at: TOWER_AT, setup() { seasoned(); met('corwin'); upTo('strongbox', 10); } },
  /* the hilltop shrine (1.14; Session 3381; world/shrine.js): on the grass south of its stair, the whole of it before you,
     on the first morning, which is clear; and the same place after dark, when its two Wraiths are out */
  shrine: { name: 'The hilltop shrine', what: 'A new place in the empty north-east, under the north wall: a stepped platform of old stone with a ring of standing stones on top. Walk up what is left of its stair, hop onto the broken steps, then jump and pull up the last two tiers. A chest stands before the altar. By night two Wraiths keep its foot; by day nobody does.', hour: 9.5,
    say: 'Up the stair, then jump and keep pressing forward at each step of the platform to pull up. The chest is on top.',
    at: facing(...shrineAt(0, SHRINE.tiers[0][1] + 13), SHRINE.x, SHRINE.z), setup() { blooded(); } },
  'shrine-night': { name: 'The hilltop shrine, by night', what: 'The same place an hour before midnight. Two Wraiths hang over the grass at the foot of the stair, about fifteen metres ahead: they throw embers from a distance and claw up close. They are gone at dawn and back the next night.', hour: 23,
    at: facing(...shrineAt(0, SHRINE.tiers[0][1] + 22), SHRINE.x, SHRINE.z), setup() { seasoned(); } },
  'tower-bow': { name: 'The watchtower, with a bow', what: 'The same five, and you with a hunting bow and twenty arrows. The one with the shield stops an arrow from the front; the archer shoots back.', hour: 16.5,
    say: 'An arrow coming at you is stopped by a guard, turned by one raised as it lands, and missed by a roll.',
    at: TOWER_AT, setup() { seasoned(); met('corwin'); upTo('strongbox', 10); carry('hunting_bow'); give('arrow', 20, true); S.c.skills.bow = [32, 0]; } },
  'tower-mace': { name: 'The watchtower, with a mace', what: 'The same five, and you with Bram’s iron mace, the woodcutter’s axe in the pack. The one with the shield stops a blow from the front; a mace shakes his footing until he opens.', hour: 16.5,
    say: 'A mace goes round where an axe comes down; hold to raise it over your head. A guard stops the harm of a blow and not its weight: keep striking a raised shield and its bearer staggers.',
    at: TOWER_AT, setup() { seasoned(); met('corwin'); upTo('strongbox', 10); give('wood_axe', 1, true); carry('iron_mace'); S.c.skills.blunt = [32, 0]; } },
  'tower-answers': { name: 'The watchtower, with four weapons', what: 'The same five, and you with Bram’s iron dagger; the woodcutter’s axe, his iron mace and his iron greatsword are in the pack. Turn a blow as it lands and strike at once: each of the four answers in a way of its own.', hour: 16.5,
    at: TOWER_AT, setup() { seasoned(); met('corwin'); upTo('strongbox', 10); give('wood_axe', 1, true); give('iron_mace', 1, true); give('iron_greatsword', 1, true); carry('iron_dagger'); S.c.skills.blunt = [32, 0]; } },
  'tower-iron': { name: 'The watchtower, in mail and iron', what: 'The same five, and you in Crown Mail, a Crown Helm, Iron Gauntlets and Iron Greaves. The boiled leather jerkin, cap and greaves and the Hide Gauntlets are in the pack, to wear in their place.', hour: 16.5,
    say: 'The mail and each piece of iron add a tenth to what a roll costs, and the roll goes as far. Leather adds nothing, and stops less.',
    at: TOWER_AT, setup() { seasoned(); met('corwin'); upTo('strongbox', 10); for (const id of ['leather_cap', 'hide_gauntlets', 'leather_greaves']) give(id, 1, true); carry('crown_mail', 'crown_helm', 'iron_gauntlets', 'iron_greaves'); } },
  /* moving well, two places to try it (his two "All as picked" of 15 Dec 2026; each name and line is his). The wall: on the
     grass south of the watchtower's south wall, six metres from its low end and square to it, the five outlaws gone.
     The drop: first on the north wall by the falls; since Session 3312 on the watchtower's north wall (below). The hour
     is a first guess */
  'tower-wall': { name: 'The watchtower’s broken wall', what: 'The low end of the south wall, two metres up. Run at it, jump, and keep pressing on. From its top, leap the breach to the wall beyond, and from there climb the outlaws’ timber stages inside to the top.', hour: 16.5,
    at: facing(...inRuin(-3.07, 11), ...inRuin(-3.07, 4.6)), setup() { seasoned(); for (const k of [0, 1, 2, 3, 'chief']) S.w.dead['ruin:' + k] = true; } },
  /* the top of the outlaws' lookout (Session 3288, world/build.js `lookout`): the tallest piece of the north wall, 11.5 m
     up, facing west over the vale. The climb to it begins at `tower-wall` */
  'tower-top': { name: 'The top of the watchtower', what: 'The tallest piece of the old watchtower’s wall, eleven metres up, where the outlaws kept watch. Look out over the vale; then step off, and roll as you land.', hour: 16.5,
    at: facing(...inRuin(3.0, -4.6), ...inRuin(-7, -2.1)), setup() { seasoned(); for (const k of [0, 1, 2, 3, 'chief']) S.w.dead['ruin:' + k] = true; } },
  /* the outlaws' loft inside it (Session 3300): on its planks where the last stage's pull comes up, facing its chest */
  'tower-loft': { name: 'The outlaws’ loft', what: 'The plank loft eight metres up inside the old watchtower, where the outlaws kept their stores, and their chest. Open it; then on up to the wall’s top, or back down.', hour: 16.5,
    at: facing(...inRuin(2.2, -1.85), ...inRuin(2.45, -3.45)), setup() { seasoned(); for (const k of [0, 1, 2, 3, 'chief']) S.w.dead['ruin:' + k] = true; } },
  /* a lock on a chest (backlog 2.3; Session 3398): nothing in an ordinary game is locked yet, so this hangs one on the loft's chest for itself */
  locked: { name: 'A locked chest', what: 'The outlaws’ chest on the loft of the old watchtower, locked, and five lockpicks in your pack. Press E at it: point where the pick should lie, hold the mouse button to turn the lock, and go by how far it turns. Open, the chest gives up what it holds.', hour: 16.5,
    at: facing(...inRuin(2.2, -1.85), ...inRuin(2.45, -3.45)), setup() { seasoned(); for (const k of [0, 1, 2, 3, 'chief']) S.w.dead['ruin:' + k] = true; LOCKS.ruin = 2; give('lockpick', 5); } },
  drop: { name: 'A drop to roll from', what: 'A ledge nine metres over the grass. Step off and take it; then again, with the roll pressed as the ground comes up.', hour: 11,
    /* his B, 16 Dec 2026 (card `drop-place`): the top of the watchtower's north wall, its west piece, facing out over the
       grass, the outlaws gone. It stood on a bank by the falls, which is a face and is slid off (Session 3312) */
    at: facing(...inRuin(-3.07, -4.6), ...inRuin(-3.07, -14)), setup() { blooded(); for (const k of [0, 1, 2, 3, 'chief']) S.w.dead['ruin:' + k] = true; } },
  /* the track at the falls (Session 3289; world/land.js `TRACK`, world/build.js `rockfall`): its foot, on the grass east of
     the lower fall facing west up its first leg; and the ledge it leads to, by the high fall's pool, facing south over the vale */
  'falls-track': { name: 'The track at the falls', what: 'The foot of a track cut across the cliff beside the falls. Up it, and back along the turn: where rock has come down across it, jump and keep pressing on, twice. At the top it turns back west along the ledge between the two falls, past cairns, to the pool.', hour: 10.5,
    at: facing(-22, -422, -40, -425), setup() { blooded(); } },
  'falls-ledge': { name: 'The ledge between the falls', what: 'Seventy-seven metres up the north wall, by the pool the high fall comes down into, where the track at the falls comes out. A chest; the whole vale below.', hour: 10.5,
    at: facing(-122, -450, -112, -400), setup() { blooded(); } },
  /* the cave behind the low fall (Session 3428; world/valecave.js; his notes of 22 and 23 Dec, "a cave hallway behind the
     waterfall that you can swim through, and a small beach with the chest on it at the end"): the pool's south-east
     bank, the gentlest ground at its edge, facing the fall on the first morning, which is clear; and the beach inside,
     facing the chest. `y` is the beach: the land there is the cliff, fifty metres overhead */
  'falls-swim': { name: 'The cave behind the falls', what: 'The bank of the pool under the falls, on a clear morning, facing the water coming down. Behind the falling water, at the pool’s level, is an opening in the cliff. Swim straight through the waterfall and on along a flooded passage in the rock, about twenty metres; it bends right and comes up onto a small beach in a cave, lit through a crack in the roof, where a chest stands.', hour: 9.5,
    say: 'Swim through the waterfall. There is a way in behind it.',
    at: [-116.9, -404.15, 0.81], setup() { arrived(); } },
  'falls-beach': { name: 'The beach in the cave behind the falls', what: 'Inside the cave behind the falls, at the water’s edge on its beach, facing the chest. Behind you the flooded passage leads back out through the waterfall.', hour: 9.5,
    say: 'The chest. The way out is the water behind you.',
    at: [vcaveStand().x, vcaveStand().z, vcaveStand().yaw], y: vcaveStand().y, setup() { arrived(); } },
  /* the tor on the crypt hill (Session 3290; world/build.js `TOR`): its foot on the side that faces the crypt, facing its
     first stack; and its top, facing north over the vale to the gate */
  'crypt-tor': { name: 'The tor on the crypt hill', what: 'Behind the crypt, the hill’s rock comes through the grass in a tor of stacked slabs. Climb it round to the right, a jump and a pull at each slab, to the top: a chest, and the whole vale over the trees.', hour: 9,
    at: facing(-12.85, 595.2, -11.51, 598.87), setup() { upTo('out_of_dark', 10); } },
  'tor-top': { name: 'The top of the tor', what: 'Ten metres over the crown of the crypt hill, on the tor behind the crypt. The vale to the gate one way, the southern hills the other. Step off, and roll as you land.', hour: 9,
    at: facing(-10.92, 601.63, 60, -436), setup() { upTo('out_of_dark', 10); } },
  /* the four tors dotted about the vale (Session 3302; world/layout.js `TORS`): each at the foot of its first stack, facing it */
  ...Object.fromEntries(TORS.slice(1).map((t) => { const f = torFoot(t), [name, what] = TOR_JUMPS[t.id]; return [t.id, { name, what, hour: 10, at: facing(f.at[0], f.at[1], f.face[0], f.face[1]), setup() { blooded(); } }]; })),
  /* the water (Session 3267): on the east bank of An Dearg's deep channel north of the bridge, 2.4 m over the water,
     facing across it. A jump in is a splash, and the stroke and its spray are seen from the bank's side */
  swim: { name: 'An Dearg, to swim', what: 'The bank over the deep channel north of the bridge. Run and jump in, and swim: with the sprint held, harder.', hour: 12,
    at: facing(61.2, -90.3, 52.9, -84.8), setup() { blooded(); } },
  /* the wreck off the river's mouth (Session 3383; backlog 1.14; world/wreck.js): the bay's north bank, facing it across
     the water, with the three powers to reach its deck and its masthead by */
  wreck: { name: 'The wreck off the river’s mouth', what: 'A prototype. The north bank where An Dearg meets the bay. A barge lies on the rocks thirty metres out, its bow in the air and its stern under. Swim round to the stern, where the deck runs down into the water, and walk up: a chest is in the open hold. A box sits on the platform at the head of the broken mast, where only the great jump or the glide comes. You have the magic sprint, the great jump and the glide.', hour: 9,
    say: 'Swim round to the stern and walk up the deck. Hold jump to leap, hold it in the air to glide: something is at the masthead.',
    at: facing(WRECK.bank.x, WRECK.bank.z, WRECK.x, WRECK.z), setup() { runner(200); S.c.leap = true; S.c.glide = true; } },
  hunt: { name: 'The glade in the Greywood', what: 'A stag and two hinds, grazing, and a bow to take one with. They run from what they see: come from behind, or shoot from far off.', hour: 8,
    say: 'Deer run from what they see. Keep behind them and do not run, or loose from beyond twenty paces. Over a long shot, hold the mark a little high.',
    at: facing(SITES.glade.x + 14, SITES.glade.z + 33, SITES.glade.x, SITES.glade.z), setup() { blooded(); carry('hunting_bow'); give('arrow', 20, true); S.c.skills.bow = [22, 0]; } },
  'edna-room': { name: 'Edna’s cottage', what: 'Inside the healer’s house, the first room in the vale you can walk into: her hearth, her bed, her shelves of jars and the herbs drying overhead. Walk out of the door and back to see it swing.', hour: 11,
    at: inside('edna', -0.8, -1.6, 3.4, -0.4), setup() { arrived(); } },
  'farm-room': { name: 'Inside Tom’s farmhouse', what: 'The farm kitchen at supper: the long table laid, the box bed in the corner behind its curtain, the dresser of plates, the churn by the fire and the tools by the door. Walk out of the door and back to see it swing.', hour: 19,
    at: [99.95, 243.45, -2.46], setup() { arrived(); } },
  /* the walled fields from above (Session 4198; world/land.js, `FIELDS`): on the hill by the woodcutters' clearing, Tom's wheat below and the river field past his barn */
  'farm-walls': { name: 'The farms from the hill', what: 'The hill south of Tom’s farm on a clear morning, over two walled wheat fields: the large one just below, and one behind the red barn by the river. The wheat now fills each field up to its wall and stops there. Walk down to the near one: its gate is in the far wall, standing open, with the ground worn bare in it.', hour: 10,
    at: facing(96, 384, 92, 290), setup() { arrived(); } },
  'home-room': { name: 'Inside a village home', what: 'A family’s cottage at the top of the village: the parents’ bed and the children’s bunks either side of the window, a table for four, a spinning wheel, a cradle, a toy horse on the rug. Walk out of the door and back to see it swing.', hour: 8.5,
    at: [-27.7, 223.52, -2.44], setup() { arrived(); } },
  'forge-room': { name: 'Inside Bram’s forge', what: 'The smith’s room behind the forge: his arms on the rack and shields over it, the bench and its tools, an anvil, armour on stands, his cot by the hearth. Walk out of the door and back to see it swing.', hour: 11,
    at: [-14.85, 126.02, -3.14], setup() { arrived(); met('bram'); } },
  'inn-room': { name: 'Inside the Hammer and Sheaf', what: 'Nessa’s inn at dusk: the bar and its casks, the long table under its lantern, the fire, and the stair up to a landing where the rooms are. Walk out of the door and back to see it swing.', hour: 19,
    at: inside('inn', -0.9, -1.5, 5.9, 0.6), setup() { arrived(); } },
  'inn-chamber': { name: 'The room upstairs at the Hammer and Sheaf', what: 'At the foot of Nessa’s stair at night. Up the stair, on the left: the room you rent, with its bed and the chest at its foot. Its door swings in as you come to it.', hour: 21.5,
    at: inside('inn', -1.4, 3.55, 2.7, 3.55), setup() { arrived(); } },
  'inn-rent': { name: 'A room to rent in Ashenmoor', what: 'On the upper landing of the Hammer and Sheaf in the morning, before the paper by the first door. You have 90 gold and a full pack. Rent the room for a week (25 gold), go in by the door on the left, and put things in the chest at the foot of the bed: they stay there, and the bed costs nothing while the week is paid.', hour: 9.5,
    say: 'Read the paper on the wall, then go in and open the chest.',
    get at() { const b = G.built.lodging.stand; return [b.x - 0.5, b.z, b.yaw + 0.8]; }, get y() { return G.built.lodging.stand.y; }, setup() { arrived(); lodger(78); } },
  'inn-cellar': { name: 'The cellar under the Hammer and Sheaf', what: 'At the head of the cellar stair inside Nessa’s door, at dusk. Down the stair: her casks along the back wall, the rack of bottles, the cheeses and hams, the barrels and sacks.', hour: 19,
    at: inside('inn', -2.0, -3.5, -6.0, -3.5), setup() { arrived(); } },
  'oratory-room': { name: 'Inside the oratory', what: 'Brother Oswin’s oratory by day: the pews either side of the aisle, the six old shrines in their niches down the walls and the Guest’s empty one by the altar, the coloured glass over the altar. Walk out of the door and back to see it swing.', hour: 10.5,
    at: facing(SITES.oratory.x - 0.3, SITES.oratory.z - 1.6, SITES.oratory.x, SITES.oratory.z + 4.8), setup() { arrived(); } },
  falls: { name: 'The falls', what: 'The water coming down the north wall. A view to judge the look by.', hour: 10.5,
    at: facing(PLACES.falls.x + 24, PLACES.falls.z + 46, PLACES.falls.x, PLACES.falls.z), setup() { arrived(); } },
  /* the weather (Session 3311; render/weather.js): each day's is rolled from its number and the first is always clear, so
     these open on the first day after it that has the weather asked for at the jump's hour */
  rain: { name: 'Rain in the village', what: 'A wet afternoon by the well in the square: rain falling, the ground dark, water standing on the road, rings on the river. It passes in an hour or two of the day.', hour: 15,
    at: facing(-30, 175, -40, 150), setup() { arrived(); S.w.day = findDay('rain', 15); } },
  /* under a roof it does not rain (world/shelter.js; Session 3519) */
  'rain-inn': { name: 'Rain, from inside the inn', what: 'The common room of Hearthwick’s inn on an afternoon of heavy rain, facing its open street door. No rain falls in the room; it falls in the street beyond the door. The rain is heard on the tiles overhead, and louder and wetter as you walk out under it.', hour: 15, zone: 'deepwood',
    at: [339.55, 373.4, Math.PI], get y() { return WICK_AT.inn ? WICK_AT.inn.F : undefined; }, setup() { seasoned(); S.w.day = findDay('rain', 15); } },
  'rain-porch': { name: 'Rain, from under the forge’s porch', what: 'Under the boarded porch of Bram’s forge at Ashenmoor in heavy rain, looking out at the square. The rain falls a pace in front of you and not on you, the ground under the porch is dry, and the rain is heard knocking on the boards overhead.', hour: 15,
    at: facing(-21.2, 122.2, -40, 122.2), setup() { arrived(); S.w.day = findDay('rain', 15); } },
  hares: { name: 'Hares by the river', what: 'The top of the bank over An Dearg below the bridge, on a fine morning: hares on the short grass they crop ahead, rooks wheeling over, fish in the river behind you. Walk at the hares and they bolt; crouch and you can creep closer.', hour: 8.5,
    at: facing(200, 93.5, 215, 91), setup() { arrived(); } },
  /* the farms' animals (Session 3586; render/livestock.js) */
  sheep: { name: 'The village flock', what: 'A clear morning at the gate of the walled pasture south-west of Ashenmoor: ten ewes, a ram and four lambs, grazing. Walk in among them and they step aside; run at them and they are off in a bunch; swing a blade and they scatter. Stay till dark and they lie down.', hour: 9, say: 'Walk in among the sheep. Then run at them.',
    at: facing(-152, 241, -150, 262), setup() { arrived(); } },
  farmyard: { name: 'Tom’s hens and cattle', what: 'The road through Tom’s farm on a clear morning, facing the yard, where six hens and a cock scratch about. His three cows and a calf are on the grass behind the house: turn round and go past the end of it.', hour: 9, say: 'The hens are ahead. The cattle are behind the house, at your back.',
    at: facing(112.5, 253.6, 103, 261), setup() { arrived(); } },
  townsfolk: { name: 'The village at work', what: 'Mid-morning in the square: a woman washing at the well, a carrier by Barnaby’s stall, and the old man coming up from the oratory to stand in the square. Out on the farm road, field hands hoe the walled wheat south of the farm. Nobody has lines yet; walk close and they look up.', hour: 9.6,
    at: facing(-42.5, 157, -35, 163), setup() { arrived(); } },
  'village-finished': { name: 'Ashenmoor’s walls and gardens', what: 'The road into Ashenmoor from the crypt at eleven in the morning, between stone walls, with the old oak ahead on the green. Each house has a walled garden with its gate standing open, and each garden says whose it is: beds, beehives, washing on the line, a scarecrow, hayricks, an orchard. Walls can be jumped and stood on.', hour: 11,
    at: facing(-51, 249, -47.6, 206), setup() { arrived(); } },
  'village-green': { name: 'Under the old oak', what: 'The village green at four in the afternoon, beside the old oak. There is a seat right round its trunk: sit down on it, and move to get up.', hour: 16, say: 'Sit down on the seat round the oak.',
    at: facing(-51.05, 150.25, -52.65, 148.7), setup() { arrived(); } },
  'inn-evening': { name: 'The inn of an evening', what: 'The Hammer and Sheaf at half past eight: the field hands, the carrier and the washerwoman in from their day, at the bar, by the fire and at the tables. Stay and they go home to bed one by one, the last before eleven.', hour: 20.5,
    at: [-60.56, 176.92, 2.41], setup() { arrived(); } },
  'village-dusk': { name: 'Ashenmoor as work ends', what: 'The square a little after seven in the evening: Barnaby’s stall is covered, Bram’s forge fire is out and Mira’s shop is boarded, and the three of them are walking over to the inn as the last light goes. Follow them in, and talk to them there: they talk, and they do not sell.', hour: 19.1,
    say: 'The shops are shutting. Follow whoever leaves to the inn, and talk to them there.',
    at: [-33, 158, 1.5], setup() { arrived(); } },
  'village-night': { name: 'Ashenmoor asleep', what: 'Before Mira’s shop at one in the morning: boards along her counter, her lamp out, and nobody up but Sera, the guard, on her round. Mira’s door says she is asleep; the forge’s door says it of Bram, and in there you can see him in his bed.', hour: 1,
    say: 'Mira’s shop is ahead on the right: try her door. The guard is up, on her round.',
    at: facing(-39.6, 188.6, -34.6, 185.4), setup() { arrived(); } },
  mist: { name: 'Mist at dawn', what: 'Early morning by the bridge over An Dearg, on a day the mist lies in the vale: the hills stand up out of it. It burns off by mid-morning.', hour: 6.4,
    at: facing(104, 54, 118, 10), setup() { arrived(); S.w.day = findDay('mist', 6.4); } },
  /* the road onto An Dearg's bridge (Session 4150) */
  'north-bridge': { name: 'The road to the bridge', what: 'On the road north of Ashenmoor, twenty metres short of the bridge over An Dearg: the road runs onto the bridge down its middle, and off it at the far end.', hour: 11,
    say: 'Walk ahead, over the bridge.', at: facing(76, 41.3, 112, 30), setup() { arrived(); } },
  door: { quest: true, name: 'The North Door', what: 'Under the cliff, past the Crown’s camp, with Bram’s five still to put down inside and his forge hammer in your pack.', hour: 13,
    at: [SITES.gate.x, SITES.gate.z + 15, 0], setup() { arrived(); met('bram', 'captain'); upTo('first_blood', 10); give('smith_hammer', 1, true); } },
  /* the cave troll (Session 3400; actors/troll.js): a boss in the open, shown and fought here alone until Michael has
     seen it. Armed as the bridge arms you; it does not see you until you come three metres nearer */
  troll: { name: 'A cave troll', what: 'A cave troll on bare high ground in the far west of the vale, twenty-five metres ahead: four metres tall, slow, and every blow told from a long way off. Jump its low sweep or roll under it; step out from under the fists it brings down, and strike while one is stuck in the ground; jump the ring its stamp sends out; turn aside from the boulder it throws; do not stand inside its arms: caught, you are driven into the ground and thrown. Below half its health it tears a slab of stone out of the ground. Another keeps a lair under the Deepwood’s western mountains. Its name is a plain draft.', hour: 9,
    at: facing(SITES.troll.x + 25, SITES.troll.z, SITES.troll.x, SITES.troll.z), setup() { blooded(); setFlag('troll'); } },
  warden: { quest: true, name: 'The Warden', what: 'The keeper before the ring, the nave behind you cleared, and a character fit to face it.', zone: 'gate',
    say: 'The keeper is ahead, before the ring. A hoarse breath begins two or three swings in a row: strike after the last.',
    at: [0, HALL.wardenZ + 27, 0], setup() { seasoned(); setFlag('been_inside'); for (let i = 0; i < 9; i++) S.w.dead['hall:' + i] = true; S.w.dead['wraith:0'] = S.w.dead['wraith:1'] = true; } },
  'warden-wind': { quest: true, name: 'The Warden’s wind', what: 'The three things the wind does for him, one after another and slowly, at nobody; and then he fights.', zone: 'gate',
    say: 'Stand and watch: he slips aside, crosses the floor, and leaps. Then he comes for you. Walk up to him to begin sooner.',
    at: [0, HALL.wardenZ + 15.5, 0], setup() { JUMPS.warden.setup(); setFlag('warden_wind'); } },   /* (actors/wardenwind.js; Session 3921) */
  ring: { quest: true, name: 'The seal’s choice', what: 'The Warden is down, and the great seal is before you. Hold E to mend it, or F to tear its light out for yourself.', zone: 'gate',
    at: [0, HALL.sigilZ + 7, 0], setup() { keeperDown(); } },
  /* the Old Gate beyond its nave (world/oldgate.js; Session 3446): the three places its way to the Warden turns at */
  'gate-ledge': { name: 'The Old Gate: the first sight', what: 'Where the passage from the North Door comes out: a ledge high in the wall of one vast hall, the two dead of the passage put down. The floor is 46 metres below and the roof 66 above. The old straight way is a broken viaduct ahead. The way now is the stair on the left, down to the floor; then across it, and up the far walls to the bridges. The ring is at the far end, small.', zone: 'gate',
    at: OLDGATE.at.ledge, setup() { seasoned(); setFlag('been_inside'); S.w.dead['hall:0'] = S.w.dead['hall:1'] = true; } },
  'gate-bridge': { name: 'The Old Gate: the hung bridge', what: 'On the highest crossing, planks on ropes 74 metres over the floor, with the three powers. Behind you the spire and its stair; ahead the north-west tower, one of the dead on it, and the stairs down to the keeper. Off to the right a lone pier stands out in the hall: only a glide reaches it.', zone: 'gate',
    at: OLDGATE.at.bridge, setup() { seasoned(); setFlag('been_inside'); S.c.swift = S.c.leap = S.c.glide = true; for (let i = 0; i < 7; i++) S.w.dead['hall:' + i] = true; S.w.dead['wraith:0'] = S.w.dead['wraith:1'] = true; } },
  'gate-carved': { name: 'The Old Gate: the hall, cut anew', what: 'High on the north-west tower, the hall cleared, looking back over all of it. The gate’s own writing is cut into the piers, the rails and the stairs. An arcade goes up the far wall and over the ceiling. Wait: every twenty seconds or so a gust crosses the hall in four, and lights the writing as it goes. The hung bridge is to your right, beside a pier that never reaches the floor.', zone: 'gate',
    at: [-23.8, -149, -2.4], y: 26, setup() { seasoned(); setFlag('been_inside'); S.c.swift = S.c.leap = S.c.glide = true; for (let i = 0; i < 7; i++) S.w.dead['hall:' + i] = true; for (const f of GATE_FOES) S.w.dead[f.id] = true; S.w.dead['wraith:0'] = S.w.dead['wraith:1'] = true; }, open() { G.cam.pitch = -0.14; } },
  /* the Wind gate's own guard (Session 3667; world/gatekeepers.js, actors/wisp.js), in place of the dead, on these two links alone */
  'gate-keepers': { name: 'The Wind gate: its own guard', what: 'The great hall as the story now has it: no dead in it. You stand at the head of the great stairs with a sword, a shield, a bow and the three powers. Gargoyles sleep as stone among the carvings on the stairs; wisps, knots of moving air, hang over the drops. A gargoyle wakes to a fight or a run near it, and can be crept past. A wisp blows you off your feet, draws you toward the drop, or sets down a small whirlwind.', zone: 'gate',
    say: 'Go down the stairs on the left. Some of the stone beasts are only stone.',
    at: [-13.5, -60, Math.PI / 2], setup() { seasoned(); setFlag('been_inside'); setFlag('wind_keepers', 'all'); give('hunting_bow', 1, true); give('arrow', 40, true); S.c.swift = S.c.leap = S.c.glide = true; S.c.bonus.mp = 40; } },
  wisp: { name: 'Wisps by a bridge', what: 'On the great bridge in the Old Gate’s hall, a long drop on both sides, with a sword and nothing else. One wisp hangs over the drop ahead; two more wait at the far end. When one whistles and draws tight it is about to blow: hold your guard up to it, roll, or stand in the middle. When it pulls, walk away. When it has done two of these it sinks beside you, dim, and a sword reaches it.', zone: 'gate',
    say: 'Walk ahead. Guard or roll when it whistles, and strike it when it sinks to the bridge.',
    at: [33, -103, Math.PI / 2], y: 12, setup() { blooded(); setFlag('been_inside'); setFlag('wind_keepers', 'wisp'); } },
  /* a wisp for each of the other five gates (Session 3680; actors/gate-wisps.js, fetched only when one of these is opened), on these two links alone */
  wisps: { name: 'Five wisps, one for each gate', what: 'A clear shore at nightfall, with a sword, a shield and a torch in your pack. Five small enemies stand in a wide ring about you, too far apart to meet two at once. Straight ahead is fire. Then, turning right each time: water, stone, shadow (between four lamps) and light. Fire: leave it alone while it swells. Water: a strong blow as it draws itself up freezes it. Stone: get close when it has thrown its stones. Shadow: listen for a breath behind you, and turn round. Light: look away or guard before it flashes.', hour: 20.6,
    say: 'Ahead is fire. Then, turning right: water, stone, shadow, light.',
    at: FIELD_AT, setup() { seasoned(); give('torch', 1, true); }, open() { const w = S.w; import('../actors/gate-wisps.js').then((m) => S.w === w && m.ring(FIELD_AT)).catch(lost); } /* (and not into another jump, begun while the file was coming) */ },
  'wisps-dead': { name: 'The light wisp and two undead', what: 'The same shore at nightfall, with a sword and a shield. Two undead stand ahead, and a small bright wisp hangs behind them. Put one of the undead down and the wisp goes to hang over it, and in about two seconds it gets up again. Any blow at the wisp stops it. Its flash turns your view white unless you look away or have your guard up.', hour: 20.6,
    say: 'Walk ahead. What you put down gets up again while the light is there.',
    at: FIELD_AT, setup() { seasoned(); }, open() { const w = S.w; import('../actors/gate-wisps.js').then((m) => S.w === w && m.dead(FIELD_AT)).catch(lost); } },
  /* the Sky Leviathan (Session 3671; actors/leviathan.js), the Wind gate's keeper, on these three links alone: on the apron before the keeper's ground, the hall's dead put down */
  leviathan: { name: 'The Sky Leviathan', what: 'The stone apron at the far end of the Old Gate’s great hall, with the whole hall open round it and a railing that its wind tears off. Something sixteen metres long swims in the air there: a pale skull, open ribs with a cold light in them, six torn sails. It comes in along a line, past you or through you. Its bones hardly feel a blade; its sails tear. Break two and it falls, and lies with its skull and its light laid bare. Three falls or so is the whole fight. You have a sword, a shield, a bow with sixty arrows, the flask, and the three powers: off the edge the air rises, so one who leaps out and glides comes back up. Its name is a draft.', zone: 'gate',
    say: 'Strike its sails as it goes by, or shoot them. Two broken bring it down.',
    at: [0, -189, Math.PI], y: 0, setup() { leviathans(); give('hunting_bow', 1, true); give('arrow', 120, true); S.c.skills.bow = [30, 0]; S.c.swift = S.c.leap = S.c.glide = true; S.c.bonus.mp = 40; } },
  'leviathan-hunted': { name: 'The Sky Leviathan, hunting you', what: 'The bottom of the Old Gate’s great hall, forty-six metres under its platform, as if you had been knocked off and had come down alive. It is already after you. You have the bow, the sword and the three powers, and the rising air beside you goes up to the bridges: fight it on the floor, on any stair or bridge, in the air, or go back up to its platform.', zone: 'gate',
    say: 'It is coming down after you. Ride the rising air up, or stand and fight it here.',
    at: [14, -132, Math.PI], y: -46, setup() { leviathans(); give('hunting_bow', 1, true); give('arrow', 120, true); S.c.skills.bow = [30, 0]; S.c.swift = S.c.leap = S.c.glide = true; S.c.bonus.mp = 40; } },
  'leviathan-down': { name: 'The Sky Leviathan, brought down', what: 'On its platform in the Old Gate’s great hall, just after it has crashed down: two of its sails are gone, and it lies stretched out before you with its skull and the light in its ribs open to a blade. It is not helpless. Every few seconds it answers whichever side of it you stand on: the head whips round and bites, its body rolls over on you, or its tail sweeps. Each is told before it comes. Miss you, and it lies stretched out for a moment and takes more. Then it gets up, and the fight goes on.', zone: 'gate',
    say: 'Hit it while it is down. When it coils and growls, roll, block or step away.',
    at: [0, -189, Math.PI], y: 0, setup() { leviathans(); }, open() { const f = G.foes.find((x) => x.id === 'leviathan:0'); if (f) f.lv.fell(); } },
  'leviathan-foot': { name: 'The Sky Leviathan, with a sword alone', what: 'The same thing in the same place, with a sword, a shield and the flask, no bow and no powers. Everything it does brings its sails past you at a sword’s height. Its wind carries you off the stone unless you sprint against it; fall, and the air lifts you back for a part of your health.', zone: 'gate',
    say: 'Strike its sails as it goes by. When it hangs still and the dust runs, sprint against the wind.',
    at: [0, -189, Math.PI], y: 0, setup() { leviathans(); } },
  'leviathan-last': { name: 'The Sky Leviathan, the last of its wind', what: 'The same fight near its end, with a sword and no powers. It has fallen twice and has two sails left, and its wind has already torn away most of the railing: broken stumps with a light along them, and beyond them nothing. The first thing it does, after a pass or two, is to breathe in and blow. Sprint against the wind and you hold your ground. Stand still and you go over the edge, and the air sets you back for a part of your health.', zone: 'gate',
    say: 'When it hangs still and the dust runs, sprint against the wind. A length of railing that still stands will hold you.',
    at: [0, -189, Math.PI], y: 0, setup() { leviathans(); }, open() { const f = G.foes.find((x) => x.id === 'leviathan:0'); if (f) f.lv.late(); } },
  'gate-drawbridge': { name: 'The Old Gate: the bridge let down', what: 'On the apron before the keeper’s ground, at the rolled bridge on its edge, the hall cleared. Let it down and watch it run out along the old line to the ledge you came in by: the short way, for next time.', zone: 'gate',
    say: 'Let the bridge down, and walk back over it to the way in.',
    at: [1.2, OLDGATE.short.z0 - 1.6, Math.PI * 0.94], setup() { seasoned(); setFlag('been_inside'); for (let i = 0; i < 7; i++) S.w.dead['hall:' + i] = true; S.w.dead['wraith:0'] = S.w.dead['wraith:1'] = true; } },   /* (Session 3534) */
  'gate-floor': { name: 'The Old Gate: the floor', what: 'At the bottom of the hall, the stair down behind you, looking up at the bridges you have to reach. Two of the dead stand ahead and to the left with a Wraith behind them, at the foot of the climb on the far wall. A door in the wall behind you is locked, and there are five lockpicks in your pack.', zone: 'gate',
    at: OLDGATE.at.floor, setup() { seasoned(); setFlag('been_inside'); give('lockpick', 5); for (let i = 0; i < 3; i++) S.w.dead['hall:' + i] = true; } },
  /* the wind in the Old Gate (world/gatewind.js; Session 3490): the foot of the first column of rising air, on the east of the floor, and the viaduct by the second. The dead near each are put down, so the air can be tried alone */
  /* enemies in groups (Session 3529; actors/band.js, `gangs`): a step from a pair and from a three in the hall, a pair in the vale and a three in the Deepwood */
  'gate-pair': { name: 'The Old Gate: a pair', what: 'In the passage inside the North Door. Two of the dead stand together fourteen metres ahead. Touch one and both come, one behind the other: one presses while the other waits its opening, and they do not begin a blow in the same moment. Nobody else in the hall stirs.', zone: 'gate',
    at: facing(0, -30, -1.5, -45.5), setup() { seasoned(); setFlag('been_inside'); } },
  'gate-three': { name: 'The Old Gate: a three', what: 'On the floor of the great hall, the way down already cleared. Two of the dead stand ten metres ahead and a Wraith hangs behind them at the foot of the climb. Touch one and all three come: the two close, taking turns, while the Wraith keeps its distance and throws fire over them.', zone: 'gate',
    at: facing(-9, -162, 5, -157), y: -46, setup() { seasoned(); setFlag('been_inside'); for (let i = 0; i < 3; i++) S.w.dead['hall:' + i] = true; } },
  'vale-pair': { name: 'A pair on the road', what: 'On the road east of Ashenmoor, a clear morning. Two wolves stand together fifteen metres ahead and have your scent. They come as one, and take turns at you.', hour: 10.5,
    at: facing(160, -45, 171.5, -29.5) /* not at nine: the patrol is on this very ground then */, setup() { blooded(); } },
  'wood-three': { name: 'A three in the Deepwood', what: 'By the outlaws’ camp at the broad water, a clear morning. Two outlaws stand at the fire eighteen metres ahead and an archer behind them. Strike one and all three turn on you: the two blades take turns while the archer keeps back and shoots.', hour: 9, zone: 'deepwood',
    at: facing(MERE.camp.x - 2, MERE.camp.z + 19, MERE.camp.x, MERE.camp.z), setup() { seasoned(); } },
  'gate-wind': { name: 'The Old Gate: the wind', what: 'The east of the hall’s floor, with the glide and your magicka full. The hall has a wind now: listen. Ahead, dust goes up and round over a great grating in the floor: rising air. Run into it, jump and hold jump, and hold a turn to stay in it. It carries a glider to over the great viaduct, 58 metres up; let it, then glide onto the viaduct. Without the glide it lifts nobody, and the stairs are still the way.', zone: 'gate',
    say: 'Run into the rising air, jump and hold jump. Keep forward held, and hold left or right to circle in it. Glide onto the viaduct from its top.',
    at: WIND_AT.floor, setup() { seasoned(); setFlag('been_inside'); S.c.glide = true; for (let i = 0; i < 6; i++) S.w.dead['hall:' + i] = true; for (let i = 0; i < 4; i++) S.w.dead['gate:floor:' + i] = true; S.w.dead['wraith:0'] = S.w.dead['wraith:1'] = true; } },
  'gate-wind-top': { name: 'The Old Gate: the wind, from the viaduct', what: 'On the great viaduct, 58 metres over the floor, with the glide and your magicka full. Ahead a ring is cut in the deck, and dust goes up round it: the second column of rising air. Jump from the ring and hold jump: it carries you 30 metres higher, from where the hung bridge and the north-west tower are a glide away. A third column stands to the left of it, over the broken end of the old way, and goes up into the roof.', zone: 'gate',
    say: 'Jump from the ring ahead and hold jump. Keep forward held, and hold left or right to circle. From the top, a third column is to the south.',
    at: WIND_AT.top, setup() { seasoned(); setFlag('been_inside'); S.c.glide = true; for (let i = 0; i < 7; i++) S.w.dead['hall:' + i] = true; S.w.dead['wraith:0'] = S.w.dead['wraith:1'] = true; } },
  /* something hidden in the Old Gate's hall (world/gatesecret.js; Session 3521): the spot on the way from which the first sign of it is seen, which says nothing of where it is; and the place itself */
  'gate-secret': { name: 'The Old Gate: something hidden', what: 'On the great viaduct, with the glide and magicka to spare. Somewhere in this hall is a place the way never goes. Nothing marks it. Watch where the dust goes, and listen.', zone: 'gate',
    at: SECRET_AT.way, setup() { seasoned(); setFlag('been_inside'); S.c.glide = true; S.c.bonus.mp = 40; for (let i = 0; i < 7; i++) S.w.dead['hall:' + i] = true; S.w.dead['wraith:0'] = S.w.dead['wraith:1'] = true; } },
  'gate-secret-top': { name: 'The Old Gate: the hidden place', what: 'The place itself, for one who has not the time to find it: a chamber high in the hall’s south wall, behind a crack, 94 metres over the floor. A chest, the gate’s writing cut in the back wall, and behind you, from the sill outside, the whole hall.', zone: 'gate',
    at: SECRET_AT.top, setup() { seasoned(); setFlag('been_inside'); S.c.glide = true; S.c.bonus.mp = 40; for (let i = 0; i < 7; i++) S.w.dead['hall:' + i] = true; S.w.dead['wraith:0'] = S.w.dead['wraith:1'] = true; } },
  sealed: { name: 'The vale, the ring mended', what: 'Outside the North Door after mending the ring. Still Air is yours.', hour: 12,
    at: [SITES.gate.x, SITES.camp.z + 10, Math.PI], setup() { keeperDown(); chooseSigil('seal'); } },
  torn: { name: 'The vale, the ring opened', what: 'Outside the North Door after opening the ring: the changed light, the dead on the road. Still Air is yours, the taken kind.', hour: 12,
    at: [SITES.gate.x, SITES.camp.z + 10, Math.PI], setup() { keeperDown(); chooseSigil('tear'); } },
  /* the charge's bar, where it can be seen to move (Session 3319): the Brand with eight blows left of its sixty, the dead
     on the road to spend them on, and three embers to feed it with */
  brand: { name: 'The Brand, nearly cold', what: 'Outside the North Door after opening the ring, the Warden’s Brand in your hand with eight blows left in it of sixty and three embers in the pack. The small bar under the flasks is its charge; I opens the pack, where its page has the same bar and the count.', hour: 12,
    say: 'The small bar under the flasks is the Brand’s charge. I opens the pack.',
    at: [SITES.gate.x, SITES.camp.z + 10, Math.PI], setup() { keeperDown(); chooseSigil('tear'); cool('warden_brand', 52); } },
  book: { name: 'The skills book', what: 'By the wayshrine, one rise short of a level. Jump once and Acrobatics rises; rest at the shrine and the level is taken. K opens the book: twelve skills, five major and seven minor.', hour: 9,
    say: 'Jump once, then rest at the wayshrine. K opens the book.',
    at: facing(SITES.shrine.x - 1.7, SITES.shrine.z + 1.6, SITES.shrine.x, SITES.shrine.z), setup() { oneShort(); } },
  /* the level and its five attributes (Session 3457): at the wayshrine with two levels earned and not yet taken, and a
     sword, a bow and a staff to feel a point of each kind with */
  levelup: { name: 'Levelling up', what: 'By the wayshrine with two levels earned. Rest at the shrine and choose Level up on the menu: the level-up screen comes up at the left, your character in view on the right: four points to place in five attributes, each row saying what it is, and under them what your points would change. Confirm, then try the sword in your hand; a hunting bow and an old staff are in the pack.', hour: 9,
    say: 'Rest at the wayshrine (E) and choose Level up. Place four points, then Confirm.',
    at: facing(SITES.shrine.x - 1.7, SITES.shrine.z + 1.6, SITES.shrine.x, SITES.shrine.z), setup() { blooded(); give('hunting_bow', 1, true); give('arrow', 30, true); give('old_staff', 1, true); S.c.marks = levelCost(S.c.level) + levelCost(S.c.level + 1); } },
  /* the flask, and the pickup that refills it (his A on #3181; Session 3673): at the wayshrine, hurt, one drink left of
     three. One Healing Draught lies five metres ahead (two drinks), three weak outlaws stand past it, whose rolls are such
     that they leave one between them (three), and one more lies beside their ground, for a full flask to leave lying.
     `open` runs after the body is made whole for the jump, and takes the health and the drinks */
  flask: { name: 'The flask, and what refills it', what: 'By the wayshrine on the crypt hill, hurt, with one drink left of three. A Healing Draught, the red flask with the red light, lies on the grass five metres ahead: walk over it and one empty drink is filled at once. Three weak outlaws stand twenty-five metres on; beat them and one of them drops another, which fills the last empty drink, even while the others are still fighting. A third red flask lies behind them: with your flask full it stays on the ground. Take a drink and it fills that one. R drinks.', hour: 9.5,
    say: 'Walk over the red flask ahead. Then fight the three outlaws: one drops another.',
    at: facing(SITES.shrine.x - 1.7, SITES.shrine.z + 1.6, FLASK_MEN[0][0], FLASK_MEN[0][1]),
    setup() {
      blooded(); setFlag('flask_men');
      for (const [k, dx, dz] of [['jump:flask', -6.9, 0.6], ['jump:flask-full', -31, -7]]) { const x = SITES.shrine.x + dx, z = SITES.shrine.z + dz; drop({ k, id: 'draught', n: 1, x, y: +heightAt(x, z).toFixed(2), z, zone: 'vale', day: S.w.day }); }
    },
    open() { const p = G.player; p.flasks = Math.max(0, p.flaskMax - 2); p.hp = Math.round(p.hpMax * 0.45); } },
  /* the flask's page and its first four effects (game/brew.js, ui/potions.js; Session 3458): at the wayshrine, one drink
     left of three, what all four effects need, stamina and magic low, a sword in the hand and a staff in the pack */
  potions: { name: 'Modify potions', what: 'By the wayshrine on the crypt hill, hurt and out of breath, with one drink left of three. I opens the pack: the flask is its first row, and at a rest point it has a button, Modify potions. Tick what every drink does besides heal: restore stamina, refill stamina faster for a while, restore magic, or refill magic faster for a while. Then Confirm (C): the drinks you carry change at once and the ingredients are used. Drink (R) and watch the bars. Your Alchemy is low, so the flask takes one effect. You carry enough for several refills of each, a sword in the hand and a staff in the pack.', hour: 9.5,
    say: 'I opens the pack: the flask’s row, then Modify potions. Tick one, Confirm (C), and drink (R).',
    at: facing(SITES.shrine.x - 1.7, SITES.shrine.z + 1.6, SITES.shrine.x, SITES.shrine.z),
    setup() { blooded(); give('old_staff', 1, true); give('yarrow', 4, true); give('moonwort', 8, true); give('bluecap', 6, true); },
    open() { const p = G.player; p.flasks = Math.max(0, p.flaskMax - 2); p.hp = Math.round(p.hpMax * 0.45); p.stam = 10; p.stamT = G.t + 6; p.mp = 4; } },
  /* the flask of several effects (Session 3461): the same place with Alchemy at 55, so the flask takes two */
  alchemy: { name: 'A flask of two effects', what: 'By the wayshrine on the crypt hill with Alchemy at 55, hurt, out of breath and out of magic, with all three drinks. I opens the pack: the flask’s row, then Modify potions. The flask takes two effects: tick two and Confirm (C), and the drinks you carry change at once. Drink (R): both happen with the one drink. A third effect is refused until Alchemy 75. You carry ingredients for several of each.', hour: 9.5,
    say: 'I opens the pack: the flask’s row, then Modify potions. Tick two effects, Confirm (C), and drink (R).',
    at: facing(SITES.shrine.x - 1.7, SITES.shrine.z + 1.6, SITES.shrine.x, SITES.shrine.z),
    /* a jump-in's own rows: the skill is set as a save made at that level would hold it */
    setup() { blooded(); give('old_staff', 1, true); give('yarrow', 6, true); give('moonwort', 10, true); give('bluecap', 8, true); S.c.skills.alchemy = [55, 0]; },
    open() { const p = G.player; p.hp = Math.round(p.hpMax * 0.45); p.stam = 10; p.stamT = G.t + 6; p.mp = 4; } },
  /* the three herbs (world/herbs.js; Session 3495): on the dry bank over the river meadows, at the yarrow, with bluecap on the stones at the bank's foot and moonwort in the meadow below */
  herbs: { name: 'The three herbs', what: 'On a dry bank over the river meadows, at a patch of yarrow: tall stems with flat yellow-white heads. It is the herb for stamina, in the Stamina Tonic’s place. Blue mushrooms (bluecap, for magic) sit on stones a few steps east, and moonwort, low and pale, grows in the wet meadow below. Walk up to any of them and press E. Each plant is back on the third day.', hour: 10.5,
    say: 'Yarrow at your feet, bluecap on the stones to the east, moonwort in the meadow below. E picks.',
    at: facing(PATCHES.vale[3].x - 5, PATCHES.vale[3].z + 5, PATCHES.vale[3].x + 6, PATCHES.vale[3].z - 3), setup() { blooded(); } },
  dusk: { name: 'The square at dusk', what: 'Ashenmoor by the well as the light goes.', hour: 18.2,
    at: facing(SITES.well.x + 9, SITES.well.z + 12, SITES.board.x, SITES.board.z), setup() { blooded(); } },
  night: { name: 'The square at night', what: 'Ashenmoor by the well, long after dark.', hour: 23.2,
    at: facing(SITES.well.x + 9, SITES.well.z + 12, SITES.board.x, SITES.board.z), setup() { blooded(); } },
  glide: { name: 'The glide', what: 'A prototype. The ledge by the falls, seventy metres up, with magicka for a long flight. Leap, and hold jump.', hour: 10.5, say: GLIDE_SAY,
    at: [-118, -448, Math.PI], setup() { glider(200); } },
  'glide-new': { name: 'The glide, new', what: 'A prototype. The crypt hill, with a new character’s magicka: nine seconds of glide and a long way down. Let go to drop, and catch yourself before the ground.', hour: 7.2, say: GLIDE_SAY,
    at: [PLACES.spawn.x, PLACES.spawn.z - 8, 0], setup() { glider(40); } },
  leap: { name: 'The great jump', what: 'A prototype. The foot of the falls, a ledge 58 m overhead. Hold jump to gather the leap, let go to fly; the longer the hold, the more magicka and the higher, to 80 m. Steer in the air. Your feet are lit until you land, and this jump’s own fall does not hurt.', hour: 10.5,
    say: 'Hold jump to gather a leap, let go to fly, and steer in the air. A tap is the plain jump. This leap’s own fall does not hurt.',
    at: LEAP_AT, setup() { leaper(160); } },
  /* the broken aqueduct (Session 3384; backlog 1.14): on the hill by its first pier, south of the steps, looking along
     its south face, with the three powers on */
  aqueduct: { name: 'The broken aqueduct', what: 'A new ruin in the north-west: six tall piers of an old water channel running off the hill, with three gaps in it. Go up the steps at the hill end. The first gap is a plain running jump, the second wants a jump at the magic sprint’s speed, the third the great jump, or a glide from the top of the three blocks at its brink. A chest stands at the far end, and boars root below.', hour: 9,
    say: 'Up the steps. Run and jump the first gap. Hold sprint along the long stretch and jump the second at speed. For the third, hold jump to leap, or climb the blocks, jump and hold it to glide.',
    at: facing(...aqueductAt(-5, 21), ...aqueductAt(42, 0)), setup() { runner(200); S.c.leap = true; S.c.glide = true; } },
  /* the great jump under a roof (Session 3374; his note of 22 Dec 2026 on the knock): the nave, cleared, its vault 19 m and more over the floor */
  'leap-roof': { name: 'The great jump, under a roof', what: 'A prototype. The nave of the North Door, cleared, with the great jump. A short hold does not reach the vault. A long one meets it at speed: the knock hurts as a fall at that speed would, and a full one kills as that fall would.', zone: 'gate',
    say: 'Hold jump a little and let go: you do not reach the vault. Hold it to the full: the knock kills.',
    /* under the vault, 39 m up: the Old Gate's hall (Session 3446) has put its own roof, 66 m up, over where this stood, and a full jump met that too slowly to kill (Session 3468) */
    at: [0, HALL.wardenZ + 6, 0], setup() { leaper(160); setFlag('been_inside'); for (let i = 0; i < 9; i++) S.w.dead['hall:' + i] = true; S.w.dead['wraith:0'] = S.w.dead['wraith:1'] = true; S.w.dead.warden = true; } },
  /* the magic sprint (Session 3352; his yes of 21 Dec 2026): the vale's west road outside Ashenmoor, facing west down
     it, 900 m of road to the pass; with the great jump and the glide, to try the three together */
  sprint: { name: 'The magic sprint', what: 'A prototype. The west road out of Ashenmoor, with magicka for a long run. Hold sprint and run: after a moment the wind takes you, at two and a half times a sprint, for magicka. Jump at speed for a long jump. You have the great jump and the glide as well.', hour: 10.5,
    say: 'Hold sprint and run: the wind takes you, for magicka. Jump at speed to go far. Hold jump to leap, hold it in the air to glide.',
    at: [-197, 150, 1.4], setup() { runner(200); S.c.leap = true; S.c.glide = true; } },
  /* the sinking stones (Session 3390; backlog 1.14, "a stretch only the sprint makes"; world/stones.js): An Dearg's east
     bank upstream of the bridge, a short run back from the first stone and facing up the line, with the magic sprint alone */
  stones: { name: 'The sinking stones', what: 'An Dearg above the bridge. A line of old stone piers goes up the middle of the river to a crag with a chest on it. Step on one and it sinks a moment later, and the rest follow one after another, faster than you can run. Only the magic sprint stays ahead of them. Fall in and you swim; they come up again after a few seconds. You have the magic sprint and nothing else.', hour: 9.5,
    say: 'Hold sprint and run at the stones, and do not stop: they sink behind you.',
    at: STONES_AT, setup() { runner(200); } },
  /* the glide's tower (Session 3354; backlog 2.5): the tall ruin on the bay's north shore, at the foot of its stair and on
     its roof, with all three powers and magicka for them. Its stone is a stand-in, and teaches nothing yet */
  'tall-foot': { name: 'The tall ruin, its foot', what: 'A new ruin on the bay’s north shore, about 90 m to its roof: what is left of a stair winds four and a half times round its outside, steps, ledges to jump and pull onto, and single stones where the rest has fallen. You stand where the stair begins. You have the magic sprint, the great jump and the glide, but within 45 m of the ruin a held jump is only a jump (his B on #2808).', hour: 15.5,
    say: 'The stair begins on your left. Jump gaps, and jump and keep pressing at a ledge to pull up. A fall from high up kills.',
    at: [...tallAt(7, TALL.ap + 9, -4), TALL_FACE(7, -4)], setup() { runner(200); S.c.leap = true; S.c.glide = true; } },
  'tall-top': { name: 'The tall ruin, its roof', what: 'The roof of the new ruin on the bay’s north shore, about 90 m up, beside the stand-in for the great jump’s stone (the glide’s is on the old road over the bay now), facing out over the bay where the crown has fallen. You have the magic sprint, the great jump and the glide, with magicka for about a minute in the air.', hour: 15.5,
    say: 'Run off the broken edge and hold jump to glide. Spent, you fall.',
    at: [...tallAt(0, 3.6, 0), -Math.PI / 2], setup() { runner(300); S.c.leap = true; S.c.glide = true; } },
  /* the old road over the bay (Session 3421; world/oldroad.js; docs/story/the-old-road.md): on the grass of the north spit
     before the steps up its first pier's stump, the road overhead, with the three powers */
  'old-road': { name: 'The old road, from the shore', what: 'A stretch of ancient road hangs 58 m over the mouth of the bay, where a bridge once crossed: its piers fell and the road did not. Ahead, old steps go up the stump of the first pier. From the stump, leap: hold jump until the charge is full, let go, and steer forward onto the road’s near end. Then thirteen slabs that fall into the sea a moment after you tread on one, so cross them at the magic sprint; then a pasture with goats, and the milestone at its far end. You have the magic sprint, the great jump and the glide.', hour: 10,
    say: 'Climb the steps. On the stump hold jump until it is full, let go, and steer forward onto the road. Sprint across the slabs: they fall.',
    at: roadShore(), setup() { runner(200); S.c.leap = true; S.c.glide = true; } },
  /* and on its deck at the near end, facing along it, with the sprint and the great jump and not the glide: that is
     learnt at the milestone */
  'old-road-top': { name: 'The old road, on it', what: 'On the near end of the old road, 58 m over the bay, facing along it. Ahead the paving breaks into thirteen slabs with nothing under them: tread on one and they begin to fall into the sea, faster than you can run and slower than the magic sprint. Beyond them is a pasture with goats, and at its far end a milestone. You have the magic sprint and the great jump and not the glide: touch the milestone to learn it, then leave by the gap in the end wall and glide home over the water. A fall from the road is a swim.', hour: 10,
    say: 'Hold sprint before the slabs and do not stop. At the far end, touch the milestone, then run off the end and hold jump to glide.',
    at: [...roadAt(30.5, 0), ROAD_YAW], setup() { runner(200); S.c.leap = true; } },
  /* the second region, as bare land (backlog 4.1; Session 3331): on its road just inside the pass from the vale, facing
     west down it, with the great jump and the glide to see the land by */
  /* Hearthwick, the Deepwood's town (Session 3480; backlog 4.3; world/hearthwick.js): from its road by day, and in the
     inn's yard at dusk. Nobody there has a name or a line yet */
  hearthwick: { name: 'Hearthwick, from the road', what: 'The second area’s town on a clear morning, from the road at its east end: tiled roofs and timbered upper floors, the inn’s sign ahead on the right with the stable yard beside it, the smithy’s fire on the left, a market cross where the road widens, and the ford beyond. Walk into the inn’s common room and the stable; the other doors are shut. Seven townsfolk go about their day and have nothing to say yet.', hour: 9, zone: 'deepwood',
    say: 'Walk down the street. The inn is the big house on the right, past the yard.',
    at: WICK_AT.road, setup() { seasoned(); } },
  'hearthwick-dusk': { name: 'Hearthwick: the inn’s yard at dusk', what: 'The yard between the inn and the stable as the light goes: lanterns lit, windows glowing, smoke from the chimneys. The inn’s side door is on your left and its nine-stall stable on your right, with a horse in every stall; the well is ahead.', hour: 19, zone: 'deepwood',
    say: 'The inn’s door is on your left, the stable on your right.',
    at: WICK_AT.yard, setup() { seasoned(); } },
  /* the town on its ground (Session 3509): the road down to the ford between its walls, and the smithy's porch */
  'hearthwick-bank': { name: 'Hearthwick: the road down to the ford', what: 'The river side of the town on a clear morning, from part-way down the road to the ford. The road goes down between stone walls that hold the banks back; at the bottom a cobbled quay on each side of the brook leads to the footbridge, and the road climbs out again past the far cottages.', hour: 10, zone: 'deepwood',
    say: 'Walk down to the ford. The quays and the footbridge are on your right.',
    at: WICK_AT.bank, setup() { seasoned(); } },
  'hearthwick-smith': { name: 'Hearthwick: the smithy', what: 'In front of the smithy on a clear morning: its porch is a stone floor a step up from the street under a tiled lean-to, with the forge, the anvil, the trough and the grindstone on it. Walk round it and under its roof.', hour: 10, zone: 'deepwood',
    say: 'Step up onto the porch and look up at its roof.',
    at: WICK_AT.smith, setup() { seasoned(); } },
  /* the stable's horses (Session 3503; world/wickstable.js): nine in the nine stalls, one saddled at the rail and a grey at the next */
  'hearthwick-stable': { name: 'Hearthwick: horses in the stable', what: 'The inn’s yard on a clear morning. The stable is the long open-fronted building on your right: every one of its nine stalls has a horse in it. A saddled roan is tied at the rail by the inn’s wall on your left, and an old grey at the next one. Walk down the row. They stand, shift their weight, look round at you and put their heads down to the straw; you cannot hit them, and three are for sale.', hour: 8.5, zone: 'deepwood',
    say: 'The stable is on your right. Walk along the stalls.',
    at: facing(356, 373, 358.5, 362), setup() { seasoned(); } },
  /* the lesser gate (Session 3437; backlog 4.6; world/gate2ruin.js and world/gate2.js): its ruin from the path, and three
     places inside it. The three great fights in it are beaten once and stay beaten; each still has a jump-in of its own */
  gate2: { name: 'The lesser gate', what: 'The Greenmeadow, a clearing in the farmland of the second area, on a worn path a clear morning. Ahead, three rings of old stone stand out of a turfed mound one inside the other, the outer one 26 m across with a piece of its top fallen; in the middle a narrow dark door. Walk in and press interact at the door: a small dungeon is under the meadow. Its name is a plain draft.', hour: 9, zone: 'deepwood',
    say: 'Walk up to the dark door in the middle of the rings, and go in.',
    at: RUIN_AT.path, setup() { seasoned(); } },
  'gate2-in': { name: 'Inside the lesser gate', what: 'Just inside the door of the dungeon under the Greenmeadow, at the head of its stair. Ahead and down: a landing with a barred door; a round court open to the sky where a gargoyle sleeps on the stonework, and a balcony high in its far wall; a dark hall whose floor has fallen, with a pit and a hollow off it; a bright domed room with a guardian of light; a shaft to climb down, or to cross at a run; a flooded passage to wade and swim; a locked store; and at the bottom a cold forge, and who keeps it. You have Bram’s sword, a shield, a bow, a staff, a torch, four lockpicks, the great jump and the wind’s run.', hour: 9, zone: 'gate2',
    say: 'Go down the stair. The whole dungeon is ahead.',
    at: GATE2.at.in, setup() { seasoned(); give('hunting_bow', 1, true); give('arrow', 60, true); give('old_staff', 1, true); S.c.skills.bow = [22, 0]; S.c.skills.arcana = [22, 0]; give('torch', 1, true); give('lockpick', 4, true); S.c.leap = true; S.c.swift = true; S.c.bonus.mp = 160; setFlag(GATE2.flags.been); } },
  'gate2-guardian': { name: 'The lesser gate: the guardian’s door', what: 'Half way through the dungeon under the Greenmeadow, on the upper floor of its broken gallery with the gargoyle and the gallery’s dead put down. Through the doorway ahead is a round domed room, and in it hangs the guardian: a light in a cage of ribs with three rings turning round it. It keeps its distance, throws slow bolts, raises one arm and burns the floor under you, or a line across it, a second later, and sweeps a beam across one who stands still. The stone slab across the far door goes when it does.', hour: 9, zone: 'gate2',
    say: 'Go through the doorway ahead. Keep moving, and run it down when it blinks away.',
    at: GATE2.at.guardian, setup() { seasoned(); setFlag(GATE2.flags.been); S.w.dead[GATE2.ids.gargoyle] = true; for (const id of ['gate2:g1:0', 'gate2:g1:1', 'gate2:g3:0', 'gate2:g3:1']) S.w.dead[id] = true; } },
  'gate2-boss': { name: 'The lesser gate: the last door', what: 'The bottom of the dungeon under the Greenmeadow, rested, with the gargoyle and the guardian beaten and the short way back to the entrance unbarred. Through the doorway ahead is a forge that has gone cold, eight-sided and open up its flue for thirty metres, with a suit of armour standing at the far end of it. It is the Warden, the boss who is empty armour, and this is his place now. Let a chain of blows finish and strike while he is bent over his hammer; step out of the line when he sets the hammer low behind him; and when he goes up, watch the floor for where the air comes in. Behind him a slab shuts the vault until he is beaten. You have Bram’s sword and a shield.', hour: 9, zone: 'gate2',
    say: 'Go through the doorway ahead. Wait for the end of his blows, and strike then.',
    at: GATE2.at.boss, setup() { seasoned(); setFlag(GATE2.flags.been); setFlag(GATE2.flags.bar); S.w.dead[GATE2.ids.gargoyle] = S.w.dead[GATE2.ids.guardian] = true; } },
  /* the fire elemental's own place (Session 3934; world/kiln.js), off the Deepwood's road */
  kiln: { name: 'The old kiln, by night', what: 'The Deepwood’s road between Hearthwick and the river, a clear night. A hundred metres to the west, across the open fields, an old lime kiln is burning, and the ground round it is burnt black. A fire elemental stands on it: a skeleton of black stone three metres tall, wrapped in flame. It used to be the last fight of the lesser gate. Leave it alone and it leaves you alone. It is a good deal harder here than it was there. You have Bram’s sword, a shield and a bow.', hour: 22.5, zone: 'deepwood',
    say: 'Walk to the light in the fields, or walk on.',
    at: kilnLook(KILN.from), setup() { blooded(); carry('round_shield'); give('hunting_bow', 1, true); give('arrow', 40, true); } },
  /* the sword court (Session 4056; world/duelcourt.js), in the far north wood: at its gate, on the walk's roof before the gap, and in the tower's loft by the chest */
  duelcourt: { name: 'The sword court', what: 'A new place in the close old wood at the far north of the Deepwood: a walled court of grey stone that was a school of the sword once. In its middle a round of flags with a circle cut into it, a ring and the lines across it, worn pale; along the north wall a walk under a roof of stone slabs on columns, for those who wait their turn; rusted blades in racks along the west wall, a hacked post, benches inside the gate. Three Duelists hold it: one stands in the round and two wait on the walk. Step up to the round and he alone fights you; beat him and the next comes out. Strike one who is waiting, and all who are left come at once. The way up, which none of them minds: in the north-east corner the walk’s roof has come down into a slope of rubble. Walk up it onto the roof, go west along it, take the fallen stretch at a run, and go in at the door high in the corner tower to the chest in its loft. Jump short and you drop into the walk, unhurt.', hour: 10.5, zone: 'deepwood',
    at: facing(...courtAt(...COURT.from), ...courtAt(0, 0)), setup() { cityward(); } },
  /* and the last of its three bouts (Session 4156), the first two men already beaten */
  'duelcourt-third': { name: 'The sword court, the third Duelist', what: 'The round of the sword court with two of its three Duelists already beaten. The third and best of them, grey and bareheaded, stands in the round before you. Walk up: a bow, and then the fight. He feints, steps back out of a blow to thrust, and at half his health takes his sword in both hands.', hour: 10.5, zone: 'deepwood',
    say: 'Two of the three are beaten. Walk up to the last, and let him bow first.',
    at: facing(...courtAt(0, 13.2), ...courtAt(0, 0)), setup() { cityward(); for (let i = 0; i < 2; i++) S.w.dead['duelcourt:' + i] = true; } },
  'duelcourt-roof': { name: 'The sword court, on the walk’s roof', what: 'On the stone roof of the walk along the sword court’s north wall, four metres up, looking west. Ahead the roof and the wall behind it have fallen in over three metres: a running jump clears it, a walking one drops you into the walk. Past it, the door high in the corner tower, and the chest in its loft.', hour: 10.5, zone: 'deepwood',
    at: facing(...courtAt(5.5, -12), ...courtAt(-6, -12)), get y() { return courtY() + roofY(-12); } /* on the roof: asked as the jump-in opens, when the Deepwood is the land loaded */, setup() { blooded(); } },
  'duelcourt-top': { name: 'The sword court, in the tower’s loft', what: 'In the loft of the sword court’s corner tower, the chest before you against its west wall; behind you the door out onto the walk’s roof, and the court below.', hour: 10.5, zone: 'deepwood',
    at: facing(...courtAt(COURT.chest[0] + 2, COURT.chest[1]), ...courtAt(...COURT.chest)), get y() { return courtY() + COURT.tower.loft; }, setup() { blooded(); } },
  deepwood: { name: 'The Deepwood road', what: 'The road of the second area just inside the pass from the vale, a clear morning: farmland, a waystone and a chest beside the road. Follow it for the road town, the river and its bridge, and the old wood beyond. You have the great jump and the glide to look round by.', hour: 10.5, zone: 'deepwood',
    say: 'The Deepwood’s road. Hold jump to leap, hold it in the air to glide.',
    at: [800, 382, Math.PI / 2], setup() { leaper(200); S.c.glide = true; } },
  /* Ironhaven (Session 3530, its land; the city whole since 3555): the third region, reached only from here */
  ironhaven: { name: 'Ironhaven, from the Brow', what: 'A clear morning on the ridge where the road from the Deepwood first shows the whole city: the lake below, the long causeway over it, the wall and its towers, the roofs climbing behind to the rock with the lord’s keep on it, and the red mountains beyond. The road goes down to the causeway and in by the great gate, about a minute and a half at a sprint. About a hundred people go about their day in the city, and some of its doors open; nobody has anything to say or sell yet. You have the great jump and the glide.', hour: 8.3, zone: 'ironhaven',
    say: 'Ironhaven, the first city. Follow the road down to the causeway and in by the great gate.',
    at: facing(PLAN.brow.x, PLAN.brow.z, 30, -300), setup() { leaper(200); S.c.glide = true; } },
  'ironhaven-square': { name: 'Ironhaven: down the King’s Way', what: 'A clear morning at the south side of the King’s Square, facing south: the main street runs straight down from your feet between tall pale houses to the great gate, with the lake and the ridge beyond the wall. Behind you are the statue, the great stair and the keep on its rock. You have the great jump and the glide.', hour: 8.3, zone: 'ironhaven',
    say: 'The King’s Way, from its top. The square and the keep are behind you.',
    at: [PLAN.square.x0 + 45, PLAN.square.z1 - 5, Math.PI] /* at the square's south side: from its middle the level ground hides the street */, setup() { leaper(200); S.c.glide = true; } },
  'ironhaven-cliff': { name: 'Ironhaven: the foot of the red cliff', what: 'A clear morning on the grass east of the city, thirty metres from the foot of the great red cliff. Walk up to it: level beds of rock, some thick and some thin, cracked into blocks, with ledges, dark stains and fallen stones at the foot. You have the great jump and the glide.', hour: 9.5, zone: 'ironhaven',
    say: 'Walk up to the cliff, then turn round, walk away and look back at it.',
    at: facing(885, -536, 874, -572), setup() { leaper(200); S.c.glide = true; } },
  /* the jump-ins of the city's pieces (world/ironhaven-parts.js): a piece writes its own in its own module, never here */
  /* (they are laid in after `ironhaven-cliff` when the city has been fetched: the listener of 'far', below; Session 3669) */
  /* the journal and market day (Session 3594): written in game/bookjumps.js */
  ...gateCastJumps({ arrived, carry, hand }),   /* a gate's cast, to try (Session 3912): written in game/gatecastjumps.js */
  ...bookJumps({ after, facing }),
  ...stoneJumps({ runner, setFlag, S }),   /* the old stones, asleep, waking and ready to touch (Session 3826) */
  ...actJumps({ before, facing, arrived, seasoned, wake: WAKING, carry, hand, met, grise: GRISE_AT.road, smallGate: RUIN_AT.path }),   /* the first act joined (Session 3700): written in game/actjumps.js */
  ...titanFightJumps({ kit() { cityward(); S.c.glide = true; S.c.bonus.mp = 60; } }),   /* his fight (Session 4036): actors/titan-fight.js */
  ...titanJumps({ blooded, glide() { S.c.glide = true; S.c.bonus.mp = 60; } }),   /* a giant of 130 metres, a trial (Session 3981): written in actors/titan.js */
  ...sealJumps({ keeperDown }),   /* the great gate's seal (Session 3913): written in game/sealjumps.js */
  ...climbLook({ arrived, carry, hand }),   /* how a body climbs (Session 3905): written in game/climblook.js */
  ...runLook({ arrived, carry, hand }),
  ...markJumps({ facing, arrived, met }),   /* the marks in the world (Session 3977) */
  ...headJumps({ facing, arrived, carry, hand }),   /* a shot in the head (Session 3956): there too */
  ...weakJumps({ facing, arrived, carry, hand }),   /* the right weapon for each enemy (Session 3928): written there too */
  ...aimJumps({ facing, arrived, carry, hand }),   /* a staff and a wand aimed (Session 3896): written in game/aimjumps.js */
  ...coldJumps({ facing, seasoned }),   /* the cold (Session 3988): written in game/coldjumps.js */
  ...roofJumps({ facing, seasoned }),   /* roofs and wall tops (Session 4085): written in game/roofjumps.js */
  ...lockJumps({ facing, arrived, carry, hand }),   /* the lock moved (Session 3857): written in game/lockjumps.js */
  ...gradeJumps({ facing, arrived, carry, hand }),   /* enemies by grade (Session 3852): written in game/grades.js */
  ...wickJumps({ seasoned, facing }),   /* Wat, Oda and the nine horses (Session 3901): written in game/wickjumps.js */
  ...sitterJumps({ blooded, facing, cornered: CORNERED }),   /* the four by the old stones (Session 3830): written in game/sitterjumps.js */
  ...shipJumps({ seasoned }),   /* a ship to steer (Session 3698): written in game/shipjumps.js */
  ...waterJumps({ seasoned }),   /* the five waters (Session 4173): written in world/seawaters-jumps.js */
  ...whaleJumps({ seasoned }),   /* the whales' road (Session 4187): written in world/seawhales.js */
  ...squallJumps({ seasoned }),   /* a squall (Session 4188): written in world/seasquall.js */
  ...burnedJumps(cityward),   /* the burned village (Session 3687): written in game/burnedjumps.js */
  /* (and the chase over the roofs before `wood-map`, with them) */
  /* the map of the region you are in (Session 3492): the book opens at it by itself, a moment after you stand */
  'wood-map': { name: 'A map for the Deepwood', what: 'The second area, at the top of the road up the scarp, on a clear morning. The book opens by itself at the map: the map is now of the area you are in, with its wood, its river, its road and its names, and an arrow where you stand. Up and down (or a click on a name above the map) turn to the vale’s map and back. Close the book and the small round map shows the same land.', hour: 10.5, zone: 'deepwood',
    say: 'The map opens by itself. Up and down turn between the areas you have been in.',
    at: [40, -62, Math.PI], setup() { leaper(200); S.c.glide = true; setFoot('deepwood'); }, open() { after(1.6, () => { if (G.jumped === 'wood-map' && !G.Panels.current) G.Panels.open('map'); }); } },
  /* the way between two regions, walked (Session 3332): on the vale's west road, forty metres short of its edge */
  edge: { name: 'The edge of the map', what: 'The Deepwood road’s south edge, where no road leaves. Walk south, or leap and glide at it: a wind off the edge rises against you until you can make no way, and a line says so. Turn back and it drops.', hour: 10.5, zone: 'deepwood',
    say: 'The edge of the map lies south. Walk at it, or leap and glide.',
    at: [600, 934, Math.PI], setup() { leaper(200); S.c.glide = true; } },
  /* water at a height (Session 3340): An Dearg, the Deepwood's river, where its road comes down to the water */
  dearg: { name: 'An Dearg, the river at a height', what: 'The Deepwood road where it comes down to An Dearg, the river that runs east across the upland 120 m up, peat-brown, in a valley it has cut; here it lies broad and deep, and the old bridge crosses it on your left. Upstream it rises from the foot of the western mountains; downstream it goes in under the hills toward the vale.', hour: 10.5, zone: 'deepwood',
    say: 'An Dearg. Hold jump to leap, hold it in the air to glide.',
    at: [-15.2, -132.4, 0.2] /* moved up the bank when the river was made broad here (Session 3425) */, setup() { leaper(200); S.c.glide = true; } },
  /* the broad water (Session 3386; backlog 1.14, his ask of 21 Dec for a river wide enough to have to swim): An Dearg's
     south shore where it lies ninety metres across, facing the stack in it and the outlaws' camp on the far bank, with
     the three powers */
  mere: { name: 'The broad water', what: 'A new stretch of the Deepwood’s river (An Dearg), west of the road: for about 270 m it is ninety metres wide and too deep to wade, so you swim it or go round. Ahead, a rock stands out of the middle with a chest on top: nothing swims up it; charge the great jump, or glide. Beyond, on the far bank, three outlaws camp round a fire with a chest of their own. You have the magic sprint, the great jump and the glide.', hour: 9.5, zone: 'deepwood',
    say: 'Swim across, or hold jump to leap for the rock. Hold jump in the air to glide. Hold sprint to swim harder.',
    at: [-268, -122, 0], setup() { runner(200); S.c.leap = true; S.c.glide = true; } },
  /* Droichead's bridge (Session 3393, built again in Session 3425; backlog 4.2, the map's place 5): on the road at its
     south end, level with its deck, the gate arch ahead */
  droichead: { name: 'Droichead’s bridge', what: 'The Deepwood road where it meets the river (An Dearg), which is now ninety metres wide here and too deep to wade. Ahead is the old bridge, built again: white stone, 128 m long and level, eleven metres over the water on nine arches, a gate arch at each end, four standing stones over the middle, and marks on it that glow amber, clearest at night. Walk over it, jump off it into the river, swim under it. The hamlet that goes with it is not built yet.', hour: 10.5, zone: 'deepwood',
    say: 'The bridge over An Dearg. Walk across, or jump off it and swim under.',
    at: [-32.0, -119.9, 0.349], setup() { blooded(); } },
  /* La Porte Grise (Session 3484; world/portegrise.js): the Crown's post where the road leaves the Deepwood, its gate
     shut. From the road south of it on the first morning, which is clear; and in its yard at dusk, the braziers lit */
  'porte-grise': { name: 'La Porte Grise', what: 'The north end of the Deepwood road, a clear morning. Ahead the Crown’s post stands across the road: a grey stone gatehouse between two round towers, a wall running into the trees either side, crimson banners, and a yard before it with a barrack block, a store, a stable, a well and straw targets where soldiers drill. The gate is shut: the portcullis is down. A stone stair by the right-hand tower goes up to the wall, and a wooden one from there to the tower’s top, where a chest is and the land beyond shows. The soldiers nod and say nothing.', hour: 9, zone: 'deepwood',
    say: 'Walk up to the gate. Then the stair by the right-hand tower, to the top.',
    at: GRISE_AT.road, setup() { blooded(); } },
  'porte-grise-dusk': { name: 'La Porte Grise at dusk', what: 'The yard of the Crown’s post at the north end of the Deepwood road, at nightfall. The braziers are lit: two at the shut gate ahead, one in the yard on your left where the soldiers who drilled by day now warm their hands, one by the store on your right, and one on each tower.', hour: 20.2, zone: 'deepwood',
    say: 'The braziers are lit at dusk. The gate ahead is shut.',
    at: GRISE_AT.yard, setup() { blooded(); } },
  'scarp-falls': { name: 'The brook’s fall off the scarp', what: 'The Deepwood road’s brook, where it falls about 70 m off the scarp above Hearthwick into a pool, in a gorge it has cut. Behind the water, part way up the back wall, is a shelf with a chest on it: nothing walks up there. Glide down onto it from the rim, or charge the great jump from beside the pool.', hour: 10.5, zone: 'deepwood',
    say: 'The shelf behind the fall. Hold jump to leap, hold it in the air to glide.',
    at: [244, 8, 0.1], setup() { leaper(200); S.c.glide = true; } },
  /* water at a height, swum (Session 3355; his note of 21 Dec, "should be able to swim in the pool"): the gravel at the
     pool's south end, facing the fall */
  pool: { name: 'The pool under the scarp falls, to swim', what: 'The gravel beach at the south end of the pool under the Deepwood’s waterfall, facing the fall. Walk in: the pool is waded at its edge and swum in its middle, and deepest where the fall lands. The river further north (An Dearg) is knee to chest deep and waded.', hour: 10.5, zone: 'deepwood',
    say: 'Walk in and swim. Hold sprint to swim harder.',
    at: [251.5, -3, 0.1], setup() { leaper(200); S.c.glide = true; } },
  /* the cave behind the fall (Session 3387; his note of 22 Dec, "a cave behind the waterfall with a chest in it, because
     of course we should"): the same beach, nearer the brook, facing the fall square on: the mouth is behind the water */
  'falls-cave': { name: 'The cave behind the scarp falls', what: 'The gravel beach at the south end of the pool under the Deepwood’s waterfall, facing the fall. Behind the falling water, at the pool’s level, is the mouth of a cave. Swim straight through the fall and in: the floor comes up out of the water, the passage bends left, and a chest stands at the back.', hour: 11.8 /* a quarter of an hour short of noon, when the sun is in the mouth (world/fallshint.js; Session 3404); it was 10.5 */, zone: 'deepwood',
    say: 'Swim through the waterfall. There is a cave behind it.',
    at: [252.6, -3.2, 0.105], setup() { leaper(200); S.c.glide = true; } },
  /* the same cave from inside (Session 3404, for what is heard under rock): by the chest at the back, facing the way out.
     `y` is the cave's own floor: the land here is the shelf, thirty metres overhead */
  'falls-cave-in': { name: 'Inside the cave behind the scarp falls', what: 'Standing at the back of the cave behind the Deepwood’s waterfall, the chest behind you, facing the way out. Listen: the wind and the birds are gone, water drips, and the waterfall is a low rumble that grows as you walk out round the bend to the mouth. Swim out through the fall and the open air comes back.', hour: 10.5, zone: 'deepwood',
    say: 'Sound on. Walk out round the bend, and through the waterfall.',
    at: [caveChest().x + 2.6, caveChest().z + 0.05, -Math.PI / 2], y: CAVE.dry, setup() { leaper(200); S.c.glide = true; } },
  /* the climb (Session 3393; backlog 4.2, the map's "a good climb"): the gravel at the pool's south end, facing the
     east wall and the ledges up it, with no power at all */
  'shelf-climb': { name: 'The climb to the shelf behind the falls', what: 'The gravel beside the pool under the Deepwood’s waterfall, facing the gorge’s east wall. Ledges of rock go up it in three passes to the shelf behind the fall, thirty metres up, where a chest is. You have no magic: jump at a ledge and hold toward it to pull yourself up. Half way, a narrow strip to walk; higher, one gap that only a sprinting jump clears; at the top, along the back wall to the shelf. A fall from the lower ledges is harmless, and one from the strip along the back wall lands in the pool, which is deep there. From the east wall’s upper ledges a fall hurts.', hour: 10.5, zone: 'deepwood',
    say: 'Climb the ledges on the wall ahead. Jump at a ledge and hold toward it to pull up. Sprint at the gap.',
    at: [255.5, -6.5, -1.08], setup() { blooded(); } },
  /* rising air (Session 3360; his answer of 8 Dec, "lift comes from the world"): on the farmland under the Deepwood's
     scarp, 32 m south of the middle of a column of it and facing its middle, with the glide alone and magicka for the
     climb and a flight after. Session 3395 moved the column, and this with it, to the foot of the route up the scarp
     east of the fall (world/updraft.js) */
  lift: { name: 'Rising air, to glide up on', what: 'The farmland at the foot of the Deepwood’s scarp, east of the waterfall. Ahead, a slow whirl of pale air and leaves stands over a ring of leaning grass: rising air. A glider in it is carried up, and nothing else lifts a glide. You have the glide and no great jump. Run at it, jump, hold jump, and hold a turn to stay in it; from its top, glide to the flat top of the rock that stands out of the trees ahead.', hour: 10.5, zone: 'deepwood',
    say: 'Run into the rising air, jump and hold jump. Keep forward held, and hold left or right to circle in it. Leave when you are high enough.',
    at: facing(FIELD.x, FIELD.z + 2, LIFT_FOOT.x, LIFT_FOOT.z), setup() { glider(200); } },
  /* where the rising air stands and what it takes you to (Session 3395; backlog 1.14; world/updraft.js): each 30 m from
     the middle of a column and facing it, on a clear morning, with the glide and the great jump */
  'updraft-vale': { name: 'Rising air to the sea stack', what: 'The low spit south of the bay’s mouth, on the sand. Ahead, in the shallows, a slow whirl of pale air: rising air. Out to sea beyond it a pillar of rock stands about 80 m out of the water, with a chest on its flat top. The great jump falls short of it from any shore. Run into the rising air, jump and hold jump, circle up until you are well over the top of the rock, then glide straight out to it.', hour: 9.5,
    say: 'Run into the rising air, jump and hold jump. Keep forward held, and hold left or right to circle up. When you are well over the top of the rock, glide out to it.',
    at: facing(BEACH.x, BEACH.z, SEA_AIR.x, SEA_AIR.z), setup() { leaper(200); S.c.glide = true; } },
  'updraft-wood': { name: 'Rising air up the Deepwood’s scarp', what: 'The farmland at the foot of the Deepwood’s scarp, east of the waterfall. Ahead is rising air. Circle up in it and glide to the flat-topped rock that stands out of the trees part way up the slope. From that rock, step off its left side into a second column, circle up again, and glide to the taller rock on the brow of the scarp: a chest is on top.', hour: 9.5, zone: 'deepwood',
    say: 'Circle up in the rising air and glide to the rock in the trees. From its top, step off to the left into more rising air, and glide to the rock on the brow.',
    at: facing(FIELD.x, FIELD.z, LIFT_FOOT.x, LIFT_FOOT.z), setup() { leaper(200); S.c.glide = true; } },
  /* the brook's head (Session 3351): the spring it rises from, on the upland south of An Dearg */
  'brook-head': { name: 'Where the Deepwood brook rises', what: 'The upland of the Deepwood road, a little south of An Dearg, below where the brook that falls off the scarp rises: water out of a spring in a hollow of the slope, stones round it. Downstream, south, it runs to the scarp’s lip and over.', hour: 10.5, zone: 'deepwood',
    say: 'The brook’s spring. Hold jump to leap, hold it in the air to glide.',
    at: [245, -235, 0.39], setup() { leaper(200); S.c.glide = true; } },
  pass: { name: 'The pass out of the vale', what: 'The vale’s west road near the top of its pass, a defile between rock walls. Walk on west between the two standing stones at the crest: the screen goes dark for a moment and you come out on the Deepwood road. Turn round and walk back east and you are in the vale again.', hour: 10.5,
    say: 'Walk on west, out of the vale. Turn round to come back.',
    at: [-984, 31, Math.PI / 2], setup() { blooded(); } },
  'pass-road': { name: 'The road to the Deepwood, from further off', what: 'The vale’s west road, two hundred metres short of its pass, by day. Run west along the road and out between the two standing stones: the dark there is short now, because the wood is made ready while you come', hour: 10.5, say: 'Run on along the road.', at: [-800, 40, Math.PI / 2], setup() { seasoned(); } },   /* (Session 3880) */
};
/* the saves' page, and the Outlaw Chief on the first and the last step of the challenge: made of rows above (Session 3598) */
Object.assign(JUMPS, saveJumps(JUMPS, { after }));
/* every page there is to read while the game loads, one after another, at leisure (ui/loading.js; Session 3961) */
JUMPS['loading-page'] = { name: 'The loading page, all of it', what: 'What you read while the game loads: one thing turning, and two or three lines about how the game works. Here they come one after another, at your own pace. Any key or a click for the next, the left arrow for the one before, Esc to stop.', hour: 10,
  say: 'That was all of them.', at: [PLACES.spawn.x, PLACES.spawn.z, 0], setup() { upTo('out_of_dark', 10); }, open() { after(0.2, () => { if (G.jumped === 'loading-page') Loading.leisure(); }); } };
for (const k in JUMPS) JUMPS[k].id = k;
/* Ironhaven's rows, when the city has come (world/far.js; Session 3669): each into its own place, so that the list of
   jump-ins reads as it always has. A row laid down above that needs the city's files and is not in Ironhaven says `far` */
G.on('far', (all) => {
  const rows = Object.entries(JUMPS), put = (key, after, more) => rows.splice(rows.findIndex(([k]) => k === key) + (after ? 1 : 0), 0, ...Object.entries(more));
  put('ironhaven-cliff', true, all.ironJumps({ facing, leaper, glider, runner, blooded, seasoned, S }));
  put('wood-map', false, all.chaseJumps({ again: () => runJump('ironhaven-chase'), findDay, S, fade: (v, secs) => chaseFade(v, secs) }));
  if (all.markJumps) put('pass', true, all.markJumps({ facing, leaper, glider, runner, blooded, seasoned, cityward, findDay, S, G }));   /* the Mark's (world/mark-parts.js; Session 4008) */
  put('pass', true, all.coastJumps({ facing, leaper, glider, runner, blooded, seasoned, findDay, S, G }));   /* the Gilded Coast's, its pieces' own (world/coast-parts.js; Session 3697) */
  for (const k in JUMPS) delete JUMPS[k]; for (const [k, j] of rows) { JUMPS[k] = j; j.id = k; }
});
/* must the city's files be here before this one can be opened? One nobody has heard of may be one of theirs */
/* a link whose place was moved (`MOVED`, late.js) */
const here = (id) => MOVED[id] || id;
export const isFar = (id) => { id = here(id); const j = JUMPS[id]; return !FAR.here && (!j || !!j.far || !isNear(j.zone)); };

// `quest: true` on a row: the jump-in is about the quest its save has open, and the tracker shows it. On every other the
// tracker is empty until you take a quest up or move one on (Session 3607; `quiet`, ui/hud.js).
// A jump is set up, not lived: its banners, notes and sounds are held back, the world does not answer the ring yet,
// and nothing is saved until it stands.
function quietly(fn) {
  const emit = G.emit, sound = G.sound; G.sound = null;
  G.emit = (n, a, b, c, d) => { if (n !== 'banner' && n !== 'note' && n !== 'save' && n !== 'sigil') emit.call(G, n, a, b, c, d); };
  try { fn(); } finally { G.emit = emit; G.sound = sound; }
}

export function runJump(id) {
  id = here(id);
  if (G.Panels && (G.Panels.current === 'inventory' || G.Panels.current === 'book' /* (the day-book's: Session 3922) */ || G.Panels.current === 'map' /* (the chart's: Session 3858) */)) G.Panels.close();   /* nor the pack, which `items-all` opens: the journal's own line is in play.js (Session 3622) */
  if (isFar(id)) { chaseFade(1, 0.2); whenFar(() => { if (!runJump(id)) chaseFade(0, 0.6); }); return true; }
  const j = JUMPS[id]; if (!j) return false; bring(j.zone);
  // from here to the next page load this telling keeps rows of its own
  /* One that `lives` (the long links of the first act; Session 3761) is played over hours: its rows are its own and are kept, so the link
     opened again goes on from its last save. `&fresh=1` on it begins it over, once: it leaves the address, or a reload would begin it over again.
     From the console or a check it always begins */
  const w = withOf(id), lives = j.lives && (w ? j.lives + '-' + w /* (never with a stop: a row's name is read by its stops, game/save.js) */ : j.lives);   /* `&with=staff` on a link of the act's (game/actwith.js; Session 3775) */
  if (j.lives) {
    if (j.old && !query.has('fresh') && id === asked) { const was = 'og2.' + j.old + (w ? '-' + w : '') + '.'; try { if (Object.keys(localStorage).some((k) => k.startsWith(was)) && !Object.keys(localStorage).some((k) => k.startsWith('og2.' + lives + '.'))) anew(); } catch (e) { /* no store */ } }   /* a save of the act's old order is left where it lies, and the link says why it begins again (Session 3799) */
    Save.rows('og2.' + lives, true); const fresh = query.has('fresh'), e = !fresh && id === asked && !G.started && Save.newest();
    if (e) { if (!FAR.here && !isNear(e.zone)) { chaseFade(1, 0.2); whenFar(() => runJump(id)); return true; } G.jumped = id; if (continueGame()) { G.hud.quiet = false; G.cinematic = false; return true; } }
    if (fresh) { query.delete('fresh'); history.replaceState(null, '', location.pathname + '?' + query); }
    Save.rows('og2.' + lives);
  } else Save.rows('og2.jump');
  /* one of the hall's dead that a jump-in puts down takes the one who stands with it (world/oldgate.js; Session 3529) */
  /* whoever is past the crypt has found the cloak in its last box and put it on (Session 3640): every jump-in's character
     but one that wakes there, or one whose row says `bare` */
  Loading.during(j.zone || 'vale', () => { G.jumped = id; startJump(w ? { ...j, make: makeWith(j.make, w) } : j, () => quietly(() => { if (!(j.make && j.make.wake) && !j.bare) carry('blue_cloak'); j.setup(); if (w) rearm(w); if (id === asked && query.has('as')) actAs(query.get('as')); for (const id in GATE_MATES) if (S.w.dead[id]) S.w.dead[GATE_MATES[id]] = true; })); G.jumped = id; }, { telling: true, wait: (go) => go(), ready: true });   /* (over a long wait, a page to read: ui/loading.js; Session 3961. And for no file: whatever this one needs is here, or `isFar` said so above. It waited for Ironhaven's and the Coast's, and every link into the Deepwood ran with no land under it: Session 3985) */
  return true;
}
