/* What the people beside stone's old stones say (Session 4101; Session 4092 found that they could not be talked to at all): the four of the ship in the ice (mark-stones-ship.js), and the keeper of the hut under the
   slope (mark-stones-wedge.js), who is a voice down his own chimney until he is dug out. A line each, before their stone has given and after, and one for when it is all done. Every line is a draft. They know that the stone was there before them and that it lit up; not what it is for */
import { G } from '../game/ctx.js';
import { flag } from '../game/state.js';
import { hasMove } from '../game/earned.js';
import { TALK } from '../game/quests.js';
import { addSpot, startTalk } from '../game/play.js';
import { awake } from './mark-stones-plan.js';

const cracks = () => hasMove('cloch', 'blow'), afloat = () => !!flag('mark:stones:boat'), home = () => !!flag('mark:stones:ship');
const walls = () => hasMove('cloch', 'guard'), dug = () => !!flag('mark:stones:wedge'), bye = ['Goodbye.', null];
const when = () => (home() ? 'home' : cracks() ? 'given' : 'held');
const talk = (id, name, title, nodes, root = when) => { TALK[id] = { name, title, root, nodes }; };

talk('mark_hand0', 'The captain', 'From the ship in the ice', {
  held: ['We came into this cove for one night, to get out of the wind. In the morning the ship wouldn’t move. That was eleven weeks ago.\n\nWe’ve bored holes in the ice all round her, to make it split. It hasn’t split.', [bye]],
  given: [() => (afloat() ? 'You’ve got our boat loose! Now do the ship. Stand at one of the tall poles, and strike the ice towards the next one.' : 'You can crack the ice? Then try it on our little boat first, by the shore. Stand where that line of holes begins, and strike along it.'), [bye]],
  home: ['Eleven weeks in that ice, and then home before supper. My wife asked me where I’d been. I said, in the cove. She said, “All this time?”', [bye]],
});
talk('mark_hand1', 'The lookout', 'From the ship in the ice', {
  held: [() => (awake() ? 'That old stone on the shore has lit up, all by itself. I told the others. They told me to come and sit by the fire.\n\nYou go and touch it. I’m not going to.' : 'There’s an old stone on the shore, back there. The first night, I thought it was a man. I waved at it.'), [bye]],
  given: ['You touched that old stone, and now you can crack the ice? I’ve sat and looked at that stone for eleven weeks. I could have touched it any time I liked.', [bye]],
  home: ['I keep looking for that old stone, first thing in the morning. It’s only the harbour wall.', [bye]],
});
talk('mark_hand2', 'The oldest', 'From the ship in the ice', {
  held: ['My father told me never to stop in this cove. I told the captain so, the night we came in. I’ve told him every morning since.', [bye]],
  given: ['When that ice goes, it’ll all go at once. Don’t stand there and admire it. Run for the ship, and jump.', [bye]],
  home: ['My father was right about that cove. I’ve told everybody in the harbour. They’ve started walking round the other way.', [bye]],
});
talk('mark_hand3', 'The youngest', 'From the ship in the ice', {
  held: ['I bored those holes. Two hundred of them, by hand. The captain says that one more might do it. He said that about the last one.', [bye]],
  given: ['You can crack this ice just by hitting it? I bored two hundred holes in it, by hand. If it’s easy, don’t tell me.', [bye]],
  home: ['My hands have stopped hurting. The captain wants to know if I’d like to learn to fish through the ice. I said no.', [bye]],
});
talk('mark_keeper', 'The keeper', 'Of the hut under the slope', {
  held: [() => 'Hello! Is somebody up there? I’m all right, but the snow’s right over my door. Don’t dig. More comes down every time.\n\nThe two old walls up the hill used to keep it off. Then the piece in the middle fell out.' + (awake() ? '\n\nAnd something’s humming up there. It’s that old stone. It never did that before.' : ''), [bye]],
  given: ['Did you put up a wall? I heard it! Then stand in the gap between the two old walls, and hold your wall up there. Don’t let go until all the snow has gone by.', [bye]],
  home: ['I was nine days under that snow. I had a fire, and a cheese, and nobody to say good morning to. Good morning!', [['What’s that old stone up there?', 'stone'], bye]],
  stone: ['It was here before the hut was. My mother always said it was what built those walls. I thought she meant they’d used it to bang things in.', [bye]],
}, () => (dug() ? 'home' : walls() ? 'given' : 'held'));

/* (a page takes the name and the title from the body that speaks) */
const says = (id, m) => { m.name = TALK[id].name; m.title = TALK[id].title; startTalk(id, m); };
const CALLED = ['the captain', 'the lookout', 'the oldest', 'the youngest'];
/* `ship`: mark-stones-ship.js's own. They are spoken to at their fire, and again when she lies in the harbour; not while she is going. `hut`: where the chimney is, and he by his fire */
export function speakers(ship, hut) {
  ship.men.forEach((m, i) => addSpot({ id: 'mark:stones:hand:' + i, zone: 'mark', get x() { return m.pos.x; }, get y() { return m.pos.y; }, get z() { return m.pos.z; }, r: 1.7, label: 'Talk to ' + CALLED[i],
    when: () => (ship.state === 'held' && m.way === 'fire') || (ship.state === 'home' && m.way === 'aboard'), act: () => says('mark_hand' + i, m) }));
  const him = () => G.actors.find((a) => a.id === 'mark:stones:keeper');
  addSpot({ id: 'mark:stones:keeper', zone: 'mark', ...hut.fire, r: 1.8, label: 'Talk to the keeper', when: dug, act: () => says('mark_keeper', him()) });
  addSpot({ id: 'mark:stones:chimney', zone: 'mark', ...hut.chimney, r: 2.4, label: 'Call down the chimney', when: () => !dug(), act: () => startTalk('mark_keeper', null, { x: hut.chimney.x, y: hut.chimney.y + 1.5, z: hut.chimney.z }) });
}
