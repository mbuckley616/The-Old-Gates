// The jump-ins of Orla, out at sea (Session 3830; world/orla.js), handed to game/shipjumps.js as rows: your ship is tied up at her rock in each but the first, which comes to it under sail, so that her home is seen from the sea before anything else (Session 3919). What is set is what was done.
import { G } from './ctx.js';
import { S, setFlag, give } from './state.js';
import { setStage } from './quests.js';
import { sit, told } from './sitters.js';
import { THINGS } from '../world/seachart.js';
import { CAMP, L, YAW } from '../world/orlarock.js';

const Q = 'one_more_winter', at = (x, z, turn) => [...L(x, z), YAW + turn], made = ['redmouth', 'portclare', 'aurenne'];
const by = (state) => () => { G.seatown.moor(); G.seatown.tie = 1; state(); };
const woken = () => { sit('orla:up'); sit('orla:woke'); S.c.moves = ['uisce:sprint']; };
const asked = () => { sit('wen:met'); sit('wen:asked'); setStage(Q, 10); };
const met = () => { asked(); sit('orla:met'); sit('orla:thirty'); sit('orla:asked'); setStage(Q, 20); };
/* half a minute off, coming in from the open side: down the slide and across it (world/seatown.js, `at`), and where she is pointed */
export const ORLA_START = (() => { const p = (u, v) => [u * 0.6 - v * 0.8, u * 0.8 + v * 0.6], on = p(-165, 312), to = p(-26, 214); return { orlasail: { zone: 'sea', x: THINGS.town.x, z: THINGS.town.z, on, yaw: Math.atan2(on[0] - to[0], on[1] - to[1]), v: 9, set: 1 } }; })();
export const orlaRows = (row) => ({
  orla: row('orlasail', made, { dive: true, cold: true, name: 'Orla, before the drowned tower', hour: 9.6, what: 'You are at the wheel of your ship under half sail, half a minute off a tall rock with a house on it. A woman has lived there for thirty years, facing the drowned tower. Press back to take the sails in, let go of the wheel, jump down to the landing, tie up at the iron ring and climb the stair. You carry a message from her daughter, a letter, and blankets and oil from the mages’ tower. Speak to her.', say: 'Back takes the sails in. Tie up at the rock, and climb to the woman in the chair.', then: () => { asked(); sit('hodge:woke'); told('tower'); give('orla_letter', 1, true); give('wool_blanket', 2, true); give('orla_oil', 1, true); setStage('everyones_out', 10); } }),
  'orla-asleep': row('townrock', made, { dive: true, ashore: true, name: 'Orla, when the stone has woken', hour: 18.2, at: at(0.2, 0.2, -2.285), y: CAMP.y + 0.05, what: 'You climbed the drowned tower, its stone woke for you and not for her, and you have come back to her rock over the top of the water. Speak to her. What you tell her is up to you, and it changes what comes after.', say: 'Speak to Orla.', then: by(() => { met(); woken(); setStage(Q, 30); }) }),
  'orla-chair': row('townrock', made, { dive: true, ashore: true, name: 'Orla, if you said nothing', hour: 10.4, at: at(0.2, 0.2, -2.285), y: CAMP.y + 0.05, what: 'Her home on a later visit, if you ate her soup and did not tell her. Look round it before you speak: there is more there than there was. You have onions and a blanket for her.', say: 'Look round the house, and speak to Orla.', then: by(() => { met(); woken(); setFlag('orla', 'soup'); sit('orla:marked', 'fountain'); told('fountain'); sit('orla:visits', 1); sit('wen:over'); setStage(Q, 100); give('onions', 1, true); give('wool_blanket', 1, true); }) }),
  'orla-gone': row('townrock', made, { dive: true, ashore: true, name: 'Orla’s rock, if you told her', hour: 16.5, at: at(0.9, -0.1, -2.4), y: CAMP.y + 0.05, what: 'The rock on a later visit, if you told her that the stone woke for you. She has gone home in her boat.', say: 'Look at the fire.', then: by(() => { met(); woken(); setFlag('orla', 'told'); sit('orla:rowed'); sit('orla:tin'); setStage(Q, 40); }) }),
});
