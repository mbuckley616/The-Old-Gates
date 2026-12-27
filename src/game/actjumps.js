// The jump-ins of the first act joined end to end (Session 3700; game/act-one.js), handed to game/jumps.js as rows. They alone set the
// world's flag `act`, on save rows of their own: the ordinary game never does. Each is the one before it, taken a step further by
// the game's own steps (`Steps`), so that a link's save is the save of somebody who came all the way.
import { S, setFlag, give, take, earn } from './state.js';
import { setStage } from './quests.js';
import { Steps, SPINE, looked, saw } from './act-one.js';

const N = 0, W = Math.PI / 2;
export const actJumps = ({ before, facing, keeperDown, carry, hand, met, grise }) => {
  /* one who has come through the vale as the measured run does (tools/curve.mjs), Edna's account in the pack */
  const vale = () => { keeperDown(); carry('iron_gauntlets', 'leather_greaves'); hand(38, 24, 22, 22, 7, 40, 20); setFlag('act'); setFlag('sealed'); met('corwin', 'mira', 'barnaby', 'nessa', 'oswin'); setStage('strange_markings', 30); take('rubbing'); setStage('strange_markings', 100); give('edna_account', 1, true); setStage('merchant_knows', 10); earn(150, true); give('bread', 3, true); };
  const road = () => { vale(); setStage('merchant_knows', 20); };
  const told = () => { road(); Steps.marksTold(); met('act_aldwyn'); Steps.toCrypt(); }, seen = () => { told(); looked(); }, orders = () => { seen(); Steps.cryptTold(); };
  const cleared = () => { orders(); met('act_brynn'); Steps.toVault(); setStage(SPINE.order, 20); Steps.vaultTold(); carry('crown_mail', 'steel_sword'); hand(45, 32, 30, 28, 9, 60, 25); };
  const smoke = () => { cleared(); Steps.toTwenty(); setStage(SPINE.stone, 20); Steps.sentHome(); }, down = () => { smoke(); setStage(SPINE.home, 20); S.w.dead['faolchu:0'] = true; give('faolchu_mark', 1, true); setStage(SPINE.home, 30); saw('mark'); };
  const last = () => { down(); saw('bram'); Steps.hammer(); saw('oswin'); saw('edna'); Steps.rubbing(); };
  const desk = { zone: 'iron-herald', far: true, y: 6.86, at: [-7.6, -10.6, N], quest: true, hour: 10.5 };
  return {
    'act-one': { name: 'The first act, from Corwin', what: 'A test: the first act’s second half as one story. You are beside Corwin, at Ashenmoor’s east edge, with Edna’s account. Give it to him, take the north road through the Deepwood to Ironhaven, and follow the quests: two dungeons, and then home. Several hours.', hour: 10, quest: true,
      say: 'Talk to Corwin. The road north is open.', at: before('corwin'), setup: vale },
    'act-road': { name: 'The first act: the road north', what: 'A test: the Deepwood’s north road, before the Crown’s post on it, with Corwin’s word to carry to Ironhaven. The post’s gate, shut until now, is open. Walk through it and on north, into the city’s country.', hour: 10, quest: true,
      say: 'Go north through the gate.', zone: 'deepwood', at: grise, setup: road },
    'act-herald': { ...desk, name: 'The first act: Aldwyn', what: 'A test: the room over the Royal Herald’s hall in Ironhaven. Aldwyn is before you. Tell him what Edna saw. He sends you to the Crypt of Embers.', say: 'Talk to Aldwyn.', setup: road },
    'act-embers': { name: 'The first act: the Crypt of Embers', what: 'A test: outside the Crypt of Embers, on the heath east of Ironhaven, sent by Aldwyn. Go down to its oldest stone, near the bottom, and look at it. Then go back to him.', hour: 10, quest: true, far: true, say: 'Find the sigils, deep in the Crypt.', zone: 'ironhaven', at: [525.7, 640, 0], setup: told },
    'act-brynn': { name: 'The first act: Captain Brynn', what: 'A test: the guardroom of the Lake Gate in Ironhaven. Captain Brynn has an order for you: eight to be put down on the floor of the Vault of the Tide, which is a short walk away.', hour: 10, quest: true, far: true, say: 'Talk to Captain Brynn.', zone: 'iron-lakegate', at: facing(-7.7, -9.6, -10.6, -8), y: 0, setup: orders },
    'act-binding': { ...desk, name: 'The first act: twenty more', what: 'A test: Aldwyn again, with Captain Brynn’s order done. He asks for twenty enemies put down in either of Ironhaven’s dungeons, and then sends you home.', say: 'Talk to Aldwyn.', setup: cleared },
    'act-home': { name: 'The first act: coming home', what: 'A test: the road home from Ironhaven, above Ashenmoor. Aldwyn heard of smoke. Go down into the village. Something is there.', hour: 7, quest: true, say: 'Go down into the village.', at: [-190, 153.4, -W - 0.04], setup: smoke },
    'act-survivors': { name: 'The first act: who is left', what: 'A test: the square of Ashenmoor, burned, with the wolf-thing dead. See to Bram at the forge, Brother Oswin in the oratory and Edna in her cottage, in any order. Then go back to Edna.', hour: 7.2, quest: true, say: 'See who is left alive.', at: [-41, 149, Math.PI - 0.15], setup: down },
    'act-last': { ...desk, name: 'The first act: its last talk', what: 'A test: Aldwyn once more, with Edna’s rubbing and what you took off the wolf-thing. The end of the first act.', say: 'Talk to Aldwyn.', setup: last },
  };
};
