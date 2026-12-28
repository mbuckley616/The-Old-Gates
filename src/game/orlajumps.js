// The jump-ins of Orla, out at sea (Session 3830; world/orla.js), handed to game/shipjumps.js as rows: your ship is tied up at her rock in each. What is set is what was done.
import { G } from './ctx.js';
import { S, setFlag, give } from './state.js';
import { setStage } from './quests.js';
import { sit, told } from './sitters.js';
import { CAMP, L, YAW } from '../world/orlarock.js';

const Q = 'one_more_winter', at = (x, z, turn) => [...L(x, z), YAW + turn], made = ['redmouth', 'portclare', 'aurenne'];
const by = (state) => () => { G.seatown.moor(); G.seatown.tie = 1; state(); };
const woken = () => { sit('orla:up'); sit('orla:woke'); S.c.moves = ['uisce:sprint']; };
const asked = () => { sit('wen:met'); sit('wen:asked'); setStage(Q, 10); };
const met = () => { asked(); sit('orla:met'); sit('orla:thirty'); sit('orla:asked'); setStage(Q, 20); };
export const orlaRows = (row) => ({
  orla: row('townrock', made, { dive: true, cold: true, ashore: true, name: 'Orla, before the drowned tower', hour: 9.6, at: at(0.2, 0.2, -2.285), y: CAMP.y + 0.05, what: 'A flat rock out at sea, your ship tied up beside it, and a woman who has sat there for thirty years facing the drowned tower. You carry a message from her daughter, a letter, and blankets and oil from the mages’ tower. Speak to her.', say: 'Speak to the woman in the chair.', then: by(() => { asked(); sit('hodge:woke'); told('tower'); give('orla_letter', 1, true); give('wool_blanket', 2, true); give('orla_oil', 1, true); setStage('everyones_out', 10); }) }),
  'orla-asleep': row('townrock', made, { dive: true, ashore: true, name: 'Orla, when the stone has woken', hour: 18.2, at: at(0.2, 0.2, -2.285), y: CAMP.y + 0.05, what: 'You climbed the drowned tower, its stone woke for you and not for her, and you have come back to her camp over the top of the water. Speak to her. What you tell her is up to you, and it changes what comes after.', say: 'Speak to Orla.', then: by(() => { met(); woken(); setStage(Q, 30); }) }),
  'orla-chair': row('townrock', made, { dive: true, ashore: true, name: 'Orla, if you said nothing', hour: 10.4, at: at(0.2, 0.2, -2.285), y: CAMP.y + 0.05, what: 'Her camp on a later visit, if you ate her soup and did not tell her. Look round it before you speak: there is more there than there was. You have onions and a blanket for her.', say: 'Look round the camp, and speak to Orla.', then: by(() => { met(); woken(); setFlag('orla', 'soup'); sit('orla:marked', 'fountain'); told('fountain'); sit('orla:visits', 1); sit('wen:over'); setStage(Q, 100); give('onions', 1, true); give('wool_blanket', 1, true); }) }),
  'orla-gone': row('townrock', made, { dive: true, ashore: true, name: 'Orla’s camp, if you told her', hour: 16.5, at: at(0.9, -0.1, -2.4), y: CAMP.y + 0.05, what: 'The rock on a later visit, if you told her that the stone woke for you. She has gone home in her boat.', say: 'Look at the fire.', then: by(() => { met(); woken(); setFlag('orla', 'told'); sit('orla:rowed'); sit('orla:tin'); setStage(Q, 40); }) }),
});
