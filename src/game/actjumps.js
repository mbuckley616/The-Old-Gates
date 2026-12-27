// The jump-ins of the first act joined end to end (Session 3700; game/act-one.js), handed to game/jumps.js as rows. They alone set the
// world's flag `act`, on save rows of their own: the ordinary game never does. Each is the one before it, taken a step further by
// the game's own steps (`Steps`), so that a link's save is the save of somebody who came all the way.
import { S, setFlag, give, take, earn } from './state.js';
import { setStage, chooseSigil } from './quests.js';
import { Steps, SPINE, looked, saw, begin, LEAVE, LIT, PAPER } from './act-one.js';
import { GATE2 } from '../world/gate2.js';
import { SITES, TALL, tallAt } from '../world/layout.js';

const N = 0, W = Math.PI / 2;
export const actJumps = ({ before, facing, arrived, seasoned, wake, carry, hand, met, grise }) => {
  /* Bram's errand in hand and nothing done of it: the village walked down to, his forge hammer in the pack */
  const sent = () => { begin(); arrived(); met('bram'); setStage('first_blood', 10); give('smith_hammer', 1, true); };
  /* the small gate gone through to its ring, for both the first errands (Session 3710) */
  const small = () => { begin(); seasoned(); for (const k of ['gargoyle', 'guardian', 'boss']) S.w.dead[GATE2.ids[k]] = true; setFlag(GATE2.flags.been); setFlag(GATE2.flags.bar); give('ember', 3, true); setStage('strange_markings', 20); };
  /* one who has come through the vale as the measured run does (tools/curve.mjs), Edna's account in the pack */
  const vale = () => { small(); chooseSigil('seal'); carry('iron_gauntlets', 'leather_greaves'); hand(38, 24, 22, 22, 7, 40, 20); met('corwin', 'mira', 'barnaby', 'nessa', 'oswin'); take('rubbing'); setStage('strange_markings', 100); give('edna_account', 1, true); setStage('merchant_knows', 10); earn(270, true); give('bread', 3, true); };
  const road = () => { vale(); setStage('merchant_knows', 20); };
  const told = () => { road(); Steps.marksTold(); met('act_aldwyn'); Steps.toCrypt(); }, seen = () => { told(); looked(); }, paper = () => { seen(); Steps.cryptTold(); };
  /* the paper shown and the hall climbed, the Leviathan down; then its ring touched, and the stones awake (Session 3710) */
  const climbed = () => { paper(); setFlag(LEAVE); take(PAPER); setFlag('been_inside'); S.w.dead['leviathan:0'] = true; }, lit = () => { climbed(); setFlag(LIT); Steps.windDone(); }, orders = () => { lit(); S.c.swift = true; };
  const cleared = () => { orders(); met('act_brynn'); Steps.toVault(); setStage(SPINE.order, 20); Steps.vaultTold(); carry('crown_mail', 'steel_sword'); hand(45, 32, 30, 28, 9, 60, 25); };
  const smoke = () => { cleared(); Steps.toTwenty(); setStage(SPINE.stone, 20); Steps.sentHome(); }, down = () => { smoke(); setStage(SPINE.home, 20); S.w.dead['faolchu:0'] = true; give('faolchu_mark', 1, true); setStage(SPINE.home, 30); saw('mark'); };
  const last = () => { down(); saw('bram'); Steps.hammer(); saw('oswin'); saw('edna'); Steps.rubbing(); };
  const desk = { zone: 'iron-herald', far: true, y: 6.86, at: [-7.6, -10.6, N], quest: true, hour: 10.5 };
  return {
    'act-wake': { ...wake, name: 'The first act, from waking', what: 'A test: a new character in the crypt, with the whole first act before them. Bram’s and Edna’s errands go to the small gate in the Deepwood, the great north door is barred until Aldwyn gives you leave, and the road goes on from Corwin to Ironhaven, home to the gate, and back. Die and you wake as in the game; open this link again and you go on from your last save.', quest: true, lives: 'act.wake', setup: begin },
    'act-new': { ...wake, name: 'The first act, begun over', what: 'A test: the same as the first act from waking, but always from its beginning. What you had saved on that link is gone.', quest: true, lives: 'act.wake', anew: true, setup: begin },
    'act-warden': { name: 'The first act: turned away', what: 'A test: before the great north door at the head of the vale, early in the act. It is barred, and Captain Ronan stands in front of it. Try to go in. (Strike him three times and he fights. He is far too strong for you here.)', hour: 9.5, quest: true, say: 'Try the door.', at: [SITES.gate.x, -449, N], setup: sent },
    'act-ring': { name: 'The first act: the first ring', what: 'A test: the last room of the small gate in the Deepwood, its keeper beaten. The ring of marks is in the floor before you: mend it or take from it.', quest: true, say: 'Examine the ring of marks.', zone: 'gate2', at: [GATE2.forge.x, GATE2.forge.z - 9, Math.PI], setup: small },
    'act-one': { name: 'The first act, from Corwin', what: 'A test: the first act’s second half as one story. You are beside Corwin, at Ashenmoor’s east edge, with Edna’s account. Give it to him, take the north road through the Deepwood to Ironhaven, and follow the quests: one dungeon, home to the great gate, the second dungeon, and home again. Open this link again and you go on from your last save.', hour: 10, quest: true, lives: 'act.one',
      say: 'Talk to Corwin. The road north is open.', at: before('corwin'), setup() { vale(); S.w.restAt = 'inn'; } },
    'act-road': { name: 'The first act: the road north', what: 'A test: the Deepwood’s north road, before the Crown’s post on it, with Corwin’s word to carry to Ironhaven. The post’s gate, shut until now, is open. Walk through it and on north, into the city’s country.', hour: 10, quest: true,
      say: 'Go north through the gate.', zone: 'deepwood', at: grise, setup: road },
    'act-herald': { ...desk, name: 'The first act: Aldwyn', what: 'A test: the room over the Royal Herald’s hall in Ironhaven. Aldwyn is before you. Tell him what Edna saw. He sends you to the Crypt of Embers.', say: 'Talk to Aldwyn.', setup: road },
    'act-embers': { name: 'The first act: the Crypt of Embers', what: 'A test: outside the Crypt of Embers, on the heath east of Ironhaven, sent by Aldwyn. Go down to its oldest stone, near the bottom, and look at it. Then go back to him.', hour: 10, quest: true, far: true, say: 'Find the sigils, deep in the Crypt.', zone: 'ironhaven', at: [525.7, 640, 0], setup: told },
    'act-leave': { name: 'The first act: leave to go in', what: 'A test: the great north door, still barred, with the village still standing. You carry the sealed paper Aldwyn gave you after the Crypt of Embers. Show it to Captain Ronan, go in, and climb. Its own guard is inside, and the Sky Leviathan at the end.', hour: 9.5, quest: true, say: 'Show Captain Ronan the paper.', at: [SITES.gate.x, -449, N], setup: paper },
    'act-light': { name: 'The first act: what the climb gives', what: 'A test: the end of the Wind gate, the Sky Leviathan beaten. Examine the ring. It teaches no move: it gives its light, which wakes the stones out in the world, and Captain Brynn’s order can then be had.', quest: true, say: 'Examine the ring of marks.', zone: 'gate', at: [0, -243, N], setup: climbed },
    'act-run': { name: 'The first act: the first stone', what: 'A test: outside the great north door, now open, with the gate’s light yours. The stone beside the way gives the magic sprint. It is a stand-in: its real place is not decided.', hour: 9.5, quest: true, say: 'Touch the stone.', at: [SITES.gate.x - 1.4, -451.6, 2.67], setup: lit },
    'act-stone': { name: 'The first act: the second stone', what: 'A test: the roof of the tall ruin on the bay, with the gate’s light yours. Touch the stone: it gives the great jump. The jump cannot be used until you are away from the ruin.', hour: 10, quest: true, say: 'Touch the stone.', at: [...tallAt(0, 3.6, 0), Math.PI / 2], setup: orders },
    'act-brynn': { name: 'The first act: Captain Brynn', what: 'A test: the guardroom of the Lake Gate in Ironhaven. Captain Brynn has an order for you: eight to be put down on the floor of the Vault of the Tide, which is a short walk away.', hour: 10, quest: true, far: true, say: 'Talk to Captain Brynn.', zone: 'iron-lakegate', at: facing(-7.7, -9.6, -10.6, -8), y: 0, setup: orders },
    'act-binding': { ...desk, name: 'The first act: twenty more', what: 'A test: Aldwyn again, with Captain Brynn’s order done. He asks for twenty enemies put down in either of Ironhaven’s dungeons, and then sends you home.', say: 'Talk to Aldwyn.', setup: cleared },
    'act-home': { name: 'The first act: coming home', what: 'A test: the road home from Ironhaven, above Ashenmoor. Aldwyn heard of smoke. Go down into the village. Something is there.', hour: 7, quest: true, say: 'Go down into the village.', at: [-190, 153.4, -W - 0.04], setup: smoke },
    'act-survivors': { name: 'The first act: who is left', what: 'A test: the square of Ashenmoor, burned, with the wolf-thing dead. See to Bram at the forge, Brother Oswin in the oratory and Edna in her cottage, in any order. Then go back to Edna.', hour: 7.2, quest: true, say: 'See who is left alive.', at: [-41, 149, Math.PI - 0.15], setup: down },
    'act-last': { ...desk, name: 'The first act: its last talk', what: 'A test: Aldwyn once more, with Edna’s rubbing and what you took off the wolf-thing. The end of the first act.', say: 'Talk to Aldwyn.', setup: last },
  };
};
