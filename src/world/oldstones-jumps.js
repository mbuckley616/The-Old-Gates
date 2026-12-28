// The jump-ins that stand before an old stone (Session 3826): one asleep, one about to wake, one ready to be touched, of the wind's and of the water's. The six
// share one place, open grass south-west of the village, and `S.w.flags.stones` says which stone is there (world/oldstones.js). No other game has it.
export const TESTS = { x: -206, z: 247 };
const [X, Z] = [TESTS.x, TESTS.z];
export const stoneJumps = ({ runner, setFlag, S }) => {
  const at = (d, k) => ({ at: [X + (d > 5 ? 1.2 : 0.2), Z - d, Math.PI], hour: 11, setup() { runner(120); S.c.swift = false; setFlag('stones', k); } });
  const row = (id, name) => ({
    ['stone-' + id + '-asleep']: { name: 'An old stone of ' + name + ', asleep', what: 'A test: one of the stones that give a power, asleep, thirty metres ahead on open grass. It is a piece of the ' + name + ' gate. Walk up to it: the ground hums and its script lights as you come near. It gives nothing yet.', say: 'Walk up to the stone.', ...at(30, id + '-asleep') },
    ['stone-' + id + '-wakes']: { name: 'An old stone of ' + name + ', about to wake', what: 'A test: the same stone, still asleep. Walk toward it and it wakes: this is what is seen when a stone is uncovered, or first lit. You can move all the while. Then touch it, if you like.', say: 'Walk toward the stone. It wakes.', ...at(15, id + '-wakes') },
    ['stone-' + id + '-touch']: { name: 'An old stone of ' + name + ', ready to touch', what: 'A test: the same stone, awake, in front of you. Touch it: it gives you a move, ' + (id === 'wind' ? 'a dodge that the wind throws' : 'a jump on a spout of water') + '. ' + (id === 'wind' ? 'Then press Q.' : 'Then hold Space.'), say: 'Touch the stone.', ...at(2.3, id + '-touch') },
  });
  return { ...row('wind', 'wind'), ...row('water', 'water') };
};
