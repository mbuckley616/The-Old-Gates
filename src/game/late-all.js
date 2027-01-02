/* The files a start does without (game/late.js, whose head is the rule), as one import. One to a line, so that two sessions'
   additions seldom meet. What the game's own loop and the enemies' table ask of them is handed over at the foot */
import { S } from './state.js';
import { KIT } from '../core/audio.js';
import { BODIES, GUESTS, KINDS } from '../actors/foes.js';
import { JUMPS, isFar, runJump } from './jumps.js';
import '../world/act-one-people.js';   /* the first act, which is what New Game begins (Session 3898) */
import { Burned } from '../world/burned.js';   /* the village burned, where the world's flag says so (Session 3687) */
import { Skin } from '../actors/drawnbody.js';   /* a great creature's body as it is drawn, for a blade (Session 4082) */
import '../actors/lockon.js';   /* the lock moved to the next, and to a part (Session 3857) */
import '../ui/worldmarks.js';   /* the marks in the world, and the signs over doors (Session 3977) */
import '../ui/mapslip.js';   /* the slip beside a place pointed at on a map (Session 3907) */
import '../ui/atlas.js';   /* the map, and its levels (Session 3976) */
import '../ui/loadshapes.js';   /* the hare, the ship and the old stone, for the loading page (Session 3961) */
import '../ui/openbook.js';   /* what is written, open as the book it is (Session 3922) */
import './grades.js';   /* enemies by grade (Sessions 3852 and 3917) */
import { Blown } from '../fx/blown.js';   /* what a great wind carries, and what a gate's keeper comes apart into (Session 3968) */
import { comesApart } from '../fx/unmake.js';
import { Struck } from '../fx/struck.js';   /* the right blow, seen and heard (Session 3928) */
import './gatecast.js';   /* what a great gate gives to cast, on its test links alone (Session 3912) */
import './earned.js';   /* the moves earned at places, and the stones that give them (Session 3809) */
import '../world/oldstones.js';   /* the old stones that stand in the vale (Session 3826) */
import { Diving } from './diving.js';   /* under the water, on its test links (Session 3614) */
import './waterfight.js';   /* fighting in the water, on it and under it (Session 3920) */
import { Opening } from './opening.js';
import '../world/gateornate.js';   /* the Old Gate's hall as it is carved (Session 3831) */
import './hares.js';   /* a giant hare to ride, on its test links (Session 3808) */
import './harehunt.js';   /* and to run down at the ring fort, on links of its own (Session 3808) */
import '../world/hodge.js';   /* and whose she is: Hodge, the first of the four by the old stones (Session 3830) */
import '../world/orla.js';   /* Orla, out at sea before the drowned tower (Session 3830) */
import './sitters-errands.js';   /* and the errands of the other three (Session 3830) */
import '../world/wat.js';   /* Hearthwick's stablemaster, and what he asks you (Session 3901) */
import '../world/wickafter.js';   /* and four from Ashenmoor, once it has burned (Session 3929) */
import '../world/wickrider.js';   /* and the one rider who comes back (Session 3940) */
import '../world/wickpeople.js';   /* the rest of its people, and a lantern for each horse that was kept (Session 3962) */
import '../world/dunstan.js';   /* the smith on the road (Session 3940) */
import '../world/oda.js';   /* and who keeps its inn (Session 3901) */
import './one-tag.js';   /* how the ship becomes yours (Session 3931), */
import '../ui/shipname.js';   /* and the page she is named on */
import '../world/ship-name.js';   /* her name on her stern, */
import './nocrossing.js';   /* who will not take you before that */
import '../world/shipfolk.js';   /* Renaud, Gervase and Thibault */
import './raise-ship.js';   /* what you do about her when she is lost or hurt, */
import '../world/harbour-boards.js';   /* the boards over whoever mends her, */
import '../world/wreckboat.js';   /* and who rows you out to her (Session 4059) */
import '../world/quayraid.js';   /* and the night raiders come for her at the quay (Session 3954) */
import '../world/crew-aboard.js';   /* and who sails with you: what each of them wants, and where each is aboard (Session 3953) */
import '../world/crew-mends.js';   /* what her carpenter does when she is holed, */
import '../ui/words.js';   /* one place for what is said to you in passing (Session 4096) */
import './meals.js';
import './crew-quiet.js';
import './firstday.js';   /* the first day out with all of them aboard, */
import '../ui/crewpage.js';   /* the page of who sails with you, and the word at the wheel while bunks are empty (Session 4055) */
import { Roadside } from '../world/roadside.js';   /* small things on the long roads (Session 3870), a file a region */
import '../world/roadside-farm.js';
import '../world/roadside-vale.js';
import '../world/roadside-wood.js';
import '../world/roadside-toll.js';   /* the man at the toll, and what he says (Session 3899) */
import '../world/roadside-count.js';   /* and where he is on another day (Session 3958) */
import '../world/roadside-purse.js';
import '../world/roadside-iron.js';
import '../world/roadside-coast.js';
import '../world/roadside-odd.js';   /* and six met by walking (Session 3900): the game, the bells and the owl; */
import '../world/roadside-snail.js';   /* the snail; */
import '../world/roadside-quiet.js';   /* the bench and the names */
import '../world/roadside-night.js';   /* the uncleared on the vale's roads by night, and a little more by day (Session 4180) */
import '../world/roadside-foes.js';
import { ColdLand } from './coldland.js';   /* the cold, on its test links alone (Session 3988) */
import { coldSounds } from '../core/coldsounds.js';
import '../world/roadside-post.js';   /* the post rider on the west road (Session 3964) */
import './trade.js';   /* G.trade: one way to trade with everybody (Session 4090) */
import { Ride } from './ride.js';   /* riding (Session 3517) */
import { Sail } from './sail.js';   /* a ship to steer, on its test links (Session 3698) */
import { Sealing } from './sealmoment.js';   /* the seal at the end of a great gate, and who comes after it (Sessions 3913 and 3932) */
import { Schools } from './schools.js';   /* the schools' powers, on their test links alone (Session 3601) */
import { Treasures } from './treasures.js';   /* the things at the end of the hard ways (Session 3859) */
import { wireVarek } from '../actors/varek.js';   /* Varek, where a flag stands him (Session 3430) */
import { COLOSSUS, attachColossus, colossusRow } from '../actors/colossus.js';   /* the stone giant (Session 3593) */
import { FAOLCHU, TORN, attachFaolchu, attachTorn, faolchuRow } from '../actors/faolchu.js';   /* the Faolchú (Session 3681) */
import { ICEBOUND, attachIcebound, iceboundRow } from '../actors/icebound.js';   /* the thing in the ice (Session 3840) */
import { TITAN_KIND, attachTitan, titanRow } from '../actors/titan-fight.js';   /* and his fight (Session 4036) */
import { Him as Titan } from '../actors/titan.js';   /* the giant of 130 metres, on his links alone (Session 3981) */
import { giantAhead } from '../actors/colossus-body.js'; import { iceAhead } from '../actors/ice-body.js';   /* and what either is cut to, in steps (Session 3886) */
import { ICE, attachIce, iceRow } from '../actors/ice.js';   /* the creature of ice (Session 3592) */
import { LEVIATHAN, LEVIATHAN_ROW, attachLeviathan } from '../actors/leviathan.js';   /* the Wind gate's keeper (Session 3671) */
import { buildWarden, wardenAhead } from '../actors/warden-body.js';   /* the Warden's own body, and how he stands in it (Session 3832) */
import { wardenPose } from '../actors/warden-pose.js';
import { wardenWind } from '../actors/wardenwind.js';   /* and how the wind carries him (Session 3921) */
import { wardenWindSounds } from '../actors/wardenwind-sounds.js';
import { burnedSounds } from '../core/burnedsounds.js';
import { diveSounds } from '../core/divesounds.js';
import { hareSounds } from '../core/haresounds.js';
import { SEA } from '../world/sea.js';
import './headshots.js';   /* G.heads */
import '../fx/head-sounds.js';
import '../world/headfield.js';
import '../ui/minimap.js';   /* and the small map's ground, cut from the same drawing */
import '../ui/townmap.js';   /* the towns as maps, and the signs on their doors (Session 3975) */
import { iceboundSounds } from '../actors/icebound-sounds.js';
import { roadSounds } from '../core/roadsounds.js';
import { gateCastSounds } from '../core/gatecastsounds.js';
import { schoolSounds } from '../core/schoolsounds.js';
import { sealSounds } from '../core/sealsounds.js';
import { stoneSounds } from '../core/stonesounds.js';
import { GiantMusic } from './giantmusic.js';   /* the giant's music, by the parts of his fight (Session 4050) */
import * as Throats from '../core/voicelist.js';   /* people and creatures, recorded (Session 3935) */
import { waterSounds } from '../core/watersounds.js';
import './thump.js';   /* a maul's head on the ground (Session 4078) */

for (const lay of [burnedSounds, coldSounds, diveSounds, gateCastSounds, hareSounds, iceboundSounds, roadSounds, schoolSounds, sealSounds, stoneSounds, wardenWindSounds, waterSounds]) lay(KIT.def, KIT);

/* fights on test links alone (actors/foes.js, `GUESTS`): `k` the kind's row, `attach` its body and mind, `ahead` (a generator) the shape it is made of, `row` who stands where when the world's `flag` is set */
Object.assign(GUESTS, {
  leviathan: { k: LEVIATHAN, attach: attachLeviathan, flag: 'leviathan', row: () => ({ ...LEVIATHAN_ROW }) },
  colossus: { k: COLOSSUS, attach: attachColossus, ahead: giantAhead, flag: 'colossus', row: () => colossusRow(S.w.flags.colossus_late) },
  faolchu: { k: FAOLCHU, attach: attachFaolchu, flag: 'faolchu', row: faolchuRow },
  'faolchu-torn': { k: TORN, attach: attachTorn },
  icebound: { k: ICEBOUND, attach: attachIcebound },
  ice: { k: ICE, attach: attachIce, ahead: iceAhead, flag: 'ice', row: iceRow },
  titan: { k: TITAN_KIND, attach: attachTitan, flag: 'titan', row: titanRow },
});
BODIES.warden = { build: buildWarden, ahead: wardenAhead, attach: (f) => { wardenPose(f); wardenWind(f); comesApart(f, { school: 'coal', along: [0, 1, 0], wait: 4.4, secs: 3, size: 0.8, roots: [f.rig.root, f.rig.maul] }); /* his armour falls as it did, lies there, and goes, the helm last (fx/unmake.js; Session 3968) */ } };
for (const k in GUESTS) KINDS[k] = GUESTS[k].k;
Object.defineProperty(SEA, 'foes', { get: () => (S.w.flags.icebound ? [iceboundRow()] : []) });   /* the sea's one enemy, on its links alone (Session 3840) */

/* once, when the world is built and these are here (main.js) */
export function wire(scene, ui) { wireVarek(); Schools.init(scene, ui); }

export { JUMPS, isFar, runJump, Blown, Burned, ColdLand, Diving, GiantMusic, Opening, Ride, Roadside, Sail, Sealing, Skin, Struck, Throats, Titan, Treasures };
