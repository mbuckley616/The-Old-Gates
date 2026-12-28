// The jump-ins of the first act joined end to end (Session 3700; game/act-one.js), handed to game/jumps.js as rows. They begin the act
// as the title's New Game does (`begin`; Session 3898), on save rows of their own. Each is the one before it, taken a step further by
// the game's own steps (`Steps`), so that a link's save is the save of somebody who came all the way.
import { S, setFlag, give, take, earn } from './state.js';
import { setStage, chooseSigil } from './quests.js';
import { gateGives } from './gatecast.js';
import { Steps, SPINE, looked, saw, begin, LEAVE, LIT, PAPER, STIRS, TONGS } from './act-one.js';
import { GATE2 } from '../world/gate2.js';
import { RATH } from '../world/rath.js';
import { FARMSTEAD, farmAt } from '../world/farmstead.js';
import { SITES, TALL, tallAt } from '../world/layout.js';

const N = 0, W = Math.PI / 2, beside = ([x, z, yaw], d = 1.1) => [x + Math.cos(yaw) * d, z - Math.sin(yaw) * d, yaw];
/* The level, health and skill of each (`hand`) are what the road itself had given two who walked the whole of it in one go, one with a
   sword and one with a bow (Session 3822; docs/devlog/3822.md has the table) */
export const actJumps = ({ before, facing, arrived, seasoned, wake, carry, hand, met, grise, smallGate }) => {
  /* Bram's errand in hand and nothing done of it: the village walked down to (nobody has a hammer of his yet: he gives it at the errand's end) */
  const sent = () => { begin(); arrived(); carry('leather_cap', 'hide_gauntlets'); met('bram'); Steps.farmGiven(); };
  /* the four put down, his iron brought back and paid for in kind, and Edna's look at you had */
  const paid = () => { sent(); for (let i = 0; i < 4; i++) S.w.dead['farmstead:' + i] = true; S.c.quests[SPINE.bram] = { s: 20, n: 0, b: 15 }; give(TONGS, 1, true); Steps.bramPaid(); Steps.hammerLent(); carry('iron_sword'); hand(20, 14, 14, 12, 3, 25, 10); };
  const down = () => { paid(); met('edna'); Steps.rathGiven(); carry('torch'); };
  const stirred = () => { down(); for (let i = 0; i < 5; i++) S.w.dead['rath:' + i] = true; Steps.marksSeen(); hand(27, 16, 16, 18, 5, 40, 10); };
  const back = () => { stirred(); setFlag(STIRS); setStage(SPINE.marks, 20); };
  const account = () => { back(); Steps.account(); Steps.ringAsked(); met('corwin', 'mira', 'barnaby', 'nessa', 'oswin'); }, road = () => { account(); S.c.met.bram_street = true; Steps.roadGiven(); };
  /* the small gate gone through to its ring, on the way */
  const small = () => { road(); seasoned(); carry('iron_sword'); for (const k of ['gargoyle', 'guardian', 'boss']) S.w.dead[GATE2.ids[k]] = true; setFlag(GATE2.flags.been); setFlag(GATE2.flags.bar); setStage(SPINE.ring, 20); };
  const north = () => { small(); chooseSigil('seal'); setStage(SPINE.ring, 100); carry('iron_gauntlets', 'leather_greaves'); hand(48, 22, 20, 27, 7, 60, 20); };
  const told = () => { north(); Steps.marksTold(); met('act_aldwyn'); Steps.toCrypt(); }, seen = () => { told(); looked(); carry('studded_coat') /* (the chest by the oldest stone) */; hand(60, 26, 24, 34, 10, 90, 25); }, smoke = () => { seen(); Steps.cryptTold(); };
  const wolf = () => { smoke(); setStage(SPINE.home, 20); S.w.dead['faolchu:0'] = true; give('faolchu_mark', 1, true); setStage(SPINE.home, 30); saw('mark'); };
  /* the rubbing had, the paper shown and the hall climbed, the Leviathan down; then its ring touched, and the stones awake */
  const rubbed = () => { wolf(); saw('bram'); Steps.hammer(); saw('oswin'); saw('edna'); S.c.met.ring_told = true; Steps.rubbing(); hand(64, 28, 28, 38, 11, 100, 30); }, climbed = () => { rubbed(); setFlag(LEAVE); take(PAPER); setFlag('been_inside'); S.w.dead['leviathan:0'] = true; }, lit = () => { climbed(); setFlag(LIT); gateGives('gaoth'); Steps.windDone(); }, over = () => { lit(); S.c.swift = true; };
  /* the second act's first order, which nothing in the first gives */
  const orders = () => { over(); Steps.commission(true); Steps.on(SPINE.order, 5); };
  const desk = { zone: 'iron-herald', far: true, y: 6.86, at: [-7.6, -10.6, N], quest: true, hour: 10.5 };
  const FRESH = ' Open this link again and you go on from your last save. With &fresh=1 after it, it begins over.';
  return {
    'act-wake': { ...wake, name: 'The first act, from waking', what: 'A test: a new character in the crypt, with the whole first act before them, in its new order. Bram, then Edna, then the great gate, the road to Ironhaven and the Crypt of Embers, home, the great gate itself, and the Herald’s office. Die and you wake as in the game.' + FRESH, quest: true, lives: 'act.wake9', old: 'act.wake', setup: begin },
    'act-one': { name: 'The first act, from Bram', what: 'A test: the first act from the first person you speak to. You have walked down from the crypt and stand at Bram’s forge.' + FRESH, hour: 9, quest: true, lives: 'act.one9', old: 'act.one',
      say: 'Talk to Bram.', at: beside(before('bram', 2.6)), setup() { begin(); arrived(); S.w.restAt = 'crypt'; } },
    'act-farm': { name: 'The first act: the burnt farm', what: 'A test: outside the burnt farm, sent by Bram. Four outlaws hold it, one with a bow. Clear them out, find his iron in what is left of the barn, and take it back to him.', hour: 10, quest: true, say: 'Clear the outlaws from the farm.', at: [...farmAt(FARMSTEAD.from.x, FARMSTEAD.from.z), FARMSTEAD.yaw], setup: sent },
    'act-rath': { name: 'The first act: the ring fort', what: 'A test: outside the old ring fort in the west, sent by Edna. Go down the stair in the middle of it. Crouch, and those below will not hear you. Look at what is cut in the floor, and come back up.', hour: 15.5, quest: true, say: 'Go down the stair in the ring.', at: [RATH.from.x, RATH.from.z, W], setup: down },
    'act-stirs': { name: 'The first act: the great gate stirs', what: 'A test: at the foot of the stair under the ring fort, with everything down there seen. Climb the stair, and look about you. Then walk home and see what the village makes of it.', hour: 15.5, quest: true, say: 'Climb the stair.', at: [RATH.stair.x, -319.6, N], y: RATH.F - RATH.deep, setup: stirred },
    'act-edna': { name: 'The first act: the village looks up', what: 'A test: the square of Ashenmoor, with the great gate burning over it and everybody out in the street. Speak to any of them, and then to Edna, at her cottage in the west.', hour: 16, quest: true, say: 'Tell Edna what you found.', at: [-41, 166, -0.17], setup: back },
    'act-corwin': { name: 'The first act: Corwin', what: 'A test: beside Corwin, at Ashenmoor’s east edge, with Edna’s account in your pack. Give it to him, and the road to Ironhaven is open.', hour: 10, quest: true, say: 'Talk to Corwin.', at: beside(before('corwin', 2.4)) /* (straight before him, your own head hid him) */, setup: account },
    'act-small': { name: 'The first act: the small gate', what: 'A test: before the small gate in the Deepwood, beside the road to Ironhaven. Edna asked you to look in: the ring she drew is at the bottom of it. You may also walk past. The road does not wait for it.', hour: 10, quest: true, say: 'Go in at the small gate, or walk on.', zone: 'deepwood', at: smallGate, setup: road },
    'act-ring': { name: 'The first act: the first ring', what: 'A test: the last room of the small gate in the Deepwood, its keeper beaten. The ring Edna drew is in the floor before you: mend it or take from it.', quest: true, say: 'Examine the ring of marks.', zone: 'gate2', at: [GATE2.forge.x, GATE2.forge.z - 9, Math.PI], setup: small },
    'act-road': { name: 'The first act: the road north', what: 'A test: the Deepwood’s north road, before the Crown’s post on it, with Corwin’s word to carry to Ironhaven. The post’s gate is open. Walk through it and on north, into the city’s country.', hour: 10, quest: true,
      say: 'Go north through the gate.', zone: 'deepwood', at: grise, setup: north },
    'act-herald': { ...desk, name: 'The first act: Thurstan', what: 'A test: the room over the Royal Herald’s hall in Ironhaven. Thurstan, the Herald, is before you. Tell him what Edna saw. He sends you to the Crypt of Embers.', say: 'Talk to Thurstan.', setup: north },
    'act-embers': { name: 'The first act: the Crypt of Embers', what: 'A test: outside the Crypt of Embers, on the heath east of Ironhaven, sent by Thurstan. Go down to its oldest stone, near the bottom, and look at it. Then go back to him.', hour: 10, quest: true, far: true, say: 'Find the sigils, deep in the Crypt.', zone: 'ironhaven', at: [521.6, 640.6, -Math.PI / 2 + 0.1], setup: told },
    'act-proof': { ...desk, name: 'The first act: the proof', what: 'A test: Thurstan again, with what you saw in the Crypt of Embers. He gives you your leave for the great gate. Then there is news from home.', say: 'Talk to Thurstan.', setup: seen },
    'act-home': { name: 'The first act: coming home', what: 'A test: the road home from Ironhaven, above Ashenmoor. Thurstan heard of smoke. Go down into the village. Something is there.', hour: 7, quest: true, say: 'Go down into the village.', at: [-190, 153.4, -W - 0.04], setup: smoke },
    'act-survivors': { name: 'The first act: who is left', what: 'A test: the square of Ashenmoor, burned, with the wolf-thing dead. See to Bram at the forge, Brother Oswin in the oratory and Edna in her cottage, in any order. Then go back to Edna.', hour: 7.2, quest: true, say: 'See who is left alive.', at: [-41, 149, Math.PI - 0.15], setup: wolf },
    'act-leave': { name: 'The first act: the great gate', what: 'A test: the great north door, barred, with the village burned behind you and Edna’s rubbing in your pack. Show Captain Ronan the sealed paper, go in, and climb. Its own guard is inside, and the Sky Leviathan at the end.' + FRESH, hour: 7.3 /* (the burned valley is always at that morning: world/burned.js) */, quest: true, lives: 'act.leave9', old: 'act.leave', say: 'Show Captain Ronan the paper.', at: [SITES.gate.x, -449, N], setup() { rubbed(); S.w.restAt = 'camp'; } },
    'act-light': { name: 'The first act: what the climb gives', what: 'A test: the end of the Wind gate, the Sky Leviathan beaten. Examine the ring. It gives its light, and the whole gate wakes: every line of its writing goes out, and one great gust lights them again. Then walk out into the hall.', quest: true, say: 'Examine the ring of marks.', zone: 'gate', at: [0, -243, N], setup: climbed },
    'act-run': { name: 'The first act: the first stone', what: 'A test: outside the great north door, now open, with the gate’s light yours. The stone beside the way gives the magic sprint. It is a stand-in: its real place is not decided.', hour: 7.3 /* (the burned valley is always at that morning: world/burned.js) */, quest: true, say: 'Touch the stone.', at: [SITES.gate.x - 1.4, -451.6, 2.67], setup: lit },
    'act-stone': { name: 'The first act: the second stone', what: 'A test: the roof of the tall ruin on the bay, with the gate’s light yours. Touch the stone: it gives the great jump. The jump cannot be used until you are away from the ruin.', hour: 7.3 /* (the burned valley is always at that morning: world/burned.js) */, quest: true, say: 'Touch the stone.', at: [...tallAt(0, 3.6, 0), Math.PI / 2], setup: over },
    'act-last': { ...desk, name: 'The first act: its last talk', what: 'A test: Thurstan once more, with Edna’s rubbing and what the wolf-thing left. The end of the first act.', say: 'Talk to Thurstan.', setup: over },
    'act-warden': { name: 'The first act: turned away', what: 'A test: before the great north door at the head of the vale, early in the act. It is barred, and Captain Ronan stands in front of it. Try to go in. (Strike him three times and he fights. He is far too strong for you here.)', hour: 9.5, quest: true, say: 'Try the door.', at: [SITES.gate.x, -449, N], setup: sent },
    'act-brynn': { name: 'The second act: Captain Brynn', what: 'A test, and no part of the first act: the guardroom of the Lake Gate in Ironhaven. Captain Brynn has an order for you: eight to be put down on the floor of the Vault of the Tide, which is a short walk away.' + FRESH, hour: 10, quest: true, lives: 'act.brynn9', old: 'act.brynn', far: true, say: 'Talk to Captain Brynn.', zone: 'iron-lakegate', at: facing(-9, -11.2, -9.5, -8), y: 0, setup() { orders(); S.w.restAt = 'ironhaven'; } },
  };
};
