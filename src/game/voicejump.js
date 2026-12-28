// The voices of Session 3935 on a link of their own: you, an outlaw, a wolf and one of the dead, met one after another on the west road, all inside half a minute.
import { MORE } from '../actors/foes.js';
import { S } from './state.js';

/* where the road runs level, and the way it goes there (it is where the people-… links stand their fights: actors/people.js, `FIGHT`): the player stands `back` of it, and each
   of the three so many metres on from the player, far enough apart that one comes at a time */
export const VOICE_AT = { x: -190, z: 150.9, yaw: Math.PI / 2, back: 14 };
const on = (m, side = 0) => [VOICE_AT.x - VOICE_AT.back + m, VOICE_AT.z + side];
MORE.push((region) => {
  if (region !== 'vale' || !S.w.flags.voices) return []; const yaw = VOICE_AT.yaw;
  const one = (id, kind, m, side, o) => { const [x, z] = on(m, side); return { id: 'voices:' + id, kind, x, z, yaw, stay: true, ...o }; };
  return [one('outlaw', 'bandit', 21, 0, { hp: 44, weapon: 'sword' }), one('wolf', 'wolf', 41, 1.2), one('dead', 'dead', 53, -0.4, { hp: 48 })];
});
export const voiceJumps = ({ blooded, carry }) => ({
  voices: { name: 'Recorded voices', what: 'The west road on a clear morning, with a sword and a shield. Ahead of you, one after another, are an outlaw, a wolf and one of the dead. Fight them and listen: your own voice when you swing, jump and are hurt, and theirs. Whether you sound like a man or a woman is chosen with your looks at the start of a new game; here you are a man. The pause’s settings turn the recordings off, to compare.', hour: 8.5,
    say: 'An outlaw, a wolf and one of the dead, one after another. Listen to each.', at: [...on(0, 0), VOICE_AT.yaw + Math.PI], setup() { blooded(); carry('round_shield'); S.w.flags.voices = true; } },
});
