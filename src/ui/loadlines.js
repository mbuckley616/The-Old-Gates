// What the loading page says (Session 3961; ui/loading.js draws it). Michael, 28 Dec 2026: "using loading screens as a way to teach people about the
// game is clever". Every line is a draft of the session's, his to change.
//
// THE RULES of a line, which the `ship` suite holds each to where it can be counted: at most thirty words; no number, since numbers change; true, and
// checked against the code that does it (docs/devlog/3961.md has the table of where); never a word of Varek, of what is behind a gate, or of a place not found.
//   id      its own name, for good: what has been read lately is remembered by it
//   say     the words. `keys` in braces, as {block}, is the key or the pad's button for it, by which was used last
//   show    what turns beside them: an item's id, or a shape of `SHAPES` (loading.js). One whose shape has not been loaded yet is not chosen
//   when    (c, w) => true once it may be said at all: whoever has not met a thing is told nothing of it. Left out, anybody may be told
//   yet     (c, w) => true while they have not done it: said sooner then
//   at      (zone, region) => true where it matters: said sooner on the way there
import { S, ITEMS } from '../game/state.js';

const met = (...k) => (c) => k.some((q) => c.fought && c.fought[q]), been = (id) => (c) => c.been.includes(id), has = (c, id) => c.inv.some((q) => q[0] === id), holds = (c, f) => c.inv.some(([id]) => ITEMS[id] && f(ITEMS[id]));
const HANDS = { block: ['right click', 'LB'], dodge: ['Q', 'B'], lock: ['Tab', 'the right stick'], sneak: ['Ctrl', 'up on the cross'], interact: ['E', 'X'] };
export const said = (l, pad) => l.say.replace(/\{(\w+)\}/g, (_, k) => '{' + HANDS[k][pad ? 1 : 0] + '}');   /* (still in its braces, which are how the page knows a key) */
const bow = (c) => holds(c, (i) => i.hand === 'bow'), casts = (c) => holds(c, (i) => i.hand === 'staff' || i.hand === 'wand'), fed = (c) => holds(c, (i) => !!i.charge), wood = (z, r) => r === 'deepwood';

export const LINES = [
  // ---- a fight
  { id: 'parry', show: 'round_shield', say: 'Raise your guard ({block}) just as a blow lands and you turn it aside. That leaves the enemy open. You do not need a shield to do it.' },
  { id: 'stagger', show: 'iron_mace', say: 'Hit an enemy enough and it staggers. While it does, every blow you land hurts it much more. Save your heaviest for then.' },
  { id: 'heavy', show: 'iron_axe', say: 'Hold the attack button for a heavy blow, and hold it longer to hit harder. A heavy blow also breaks a guard sooner than a light one.' },
  { id: 'guard-breath', show: 'iron_shield', say: 'Stamina comes back much more slowly while your guard is up. Lower it between blows and you will have more left for the next one.' },
  { id: 'any-weapon', show: 'iron_greatsword', say: 'You can kill anything with any weapon. The right one is only quicker, so use what you like holding.' },
  { id: 'colours', show: 'steel_sword', say: 'Watch the numbers when you hit. Small and grey means your weapon is a poor choice against that enemy. Large and pale gold means it is a good one.' },
  { id: 'lock', show: 'iron_sword', say: 'Lock on with {lock} to keep one enemy in view. Flick the mouse or the right stick sideways to change to the next.' },
  { id: 'fall', show: 'deerhide_boots', say: 'Falling far? Press roll ({dodge}) just before your feet touch the ground. It takes some of the hurt out of the landing.' },
  { id: 'heavy-armour', show: 'crown_helm', say: 'Heavy armour stops more of each blow, and each heavy piece makes a roll cost more stamina. Light armour does not.' },
  { id: 'fists', show: 'iron_dagger', say: 'You get better at whatever you use. Swing an axe and you improve with axes. Block, and you improve at blocking.' },
  // ---- not being seen
  { id: 'hiding', show: 'steel_dagger', say: 'Crouch with {sneak} and strike before an enemy knows you are there. That blow does far more damage, and a raised guard does not stop it.' },
  { id: 'dark', show: 'torch', say: 'Crouched, you are harder to see at night than by day. A torch in your hand, or a fire near you, takes that away.' },
  // ---- getting well, and resting
  { id: 'rest', show: 'flask', yet: (c) => !Object.keys(c.found).length, say: 'A rest heals you and fills your flask, and you wake there if you die. It also brings back most of the enemies you have beaten.' },
  { id: 'draught', show: 'draught', say: 'A Healing Draught on the ground fills one empty drink in your flask as you walk over it. If your flask is full, leave it and come back.' },
  { id: 'food', show: 'bread', say: 'Food heals you slowly, and being hurt stops it. Eat between fights. In a fight, drink from your flask.' },
  { id: 'bed', show: 'candles', yet: (c) => !c.rested, say: 'Sleep in a bed and your skills rise faster for a while. Sitting by a fire does a little of the same.' },
  { id: 'travel', show: 'wool_blanket', when: (c) => Object.keys(c.found).length > 1, say: 'From a wayshrine or a bed you can travel to any other one you have rested at. You do not have to walk back.' },
  { id: 'level', show: 'book_oswin', say: 'You take a new level when you rest. Sit down at a wayshrine, a bed or a camp fire, and choose what it goes to.' },
  { id: 'brew', show: 'moonwort', when: (c) => ['yarrow', 'bluecap', 'moonwort'].some((k) => has(c, k)), yet: (c) => !c.brew.length, say: 'When you rest, choose “Modify potions” to put herbs in your flask. Then each drink can give back stamina or magicka as well as health.' },
  { id: 'herbs', show: 'yarrow', say: 'A herb you have picked grows back in a few days. Remember where you found it.' },
  // ---- what is lying about
  { id: 'pick-up', show: 'strongbox', say: 'What a chest or an enemy was holding falls on the ground. Walk near it and it is yours. What an enemy dropped does not lie there for ever.' },
  { id: 'rare', show: 'amber_charm', say: 'The colour of the light around a thing on the ground tells you how rare it is.' },
  { id: 'metals', show: 'steel_greatsword', say: 'Chests and enemies hold better metal as your level rises. If all you find is bronze and iron, you are not strong enough for steel yet.' },
  { id: 'locks', show: 'lockpick', when: (c) => has(c, 'lockpick') || met('bandit', 'archer')(c), say: 'If a lock stops turning, let go at once and move the pick. Only forcing it breaks a pick. Outlaws often carry more.' },
  { id: 'ember', show: 'ember', when: (c) => has(c, 'ember') || fed(c), say: 'Some weapons and cloaks hold a charge that runs down as you use them. An ember puts some of it back.' },
  { id: 'challenge', show: 'clock', say: 'Too hard, or too easy? Pause and choose Challenge. You can change it at any time, and it only changes how much damage is done.' },
  // ---- what you shoot with
  { id: 'draw', show: 'hunting_bow', when: bow, say: 'Draw a bow and hold it. The longer you draw, up to a point, the faster the arrow flies and the harder it hits.' },
  { id: 'arc', show: 'arrow', when: bow, say: 'An arrow flies straight at first, then drops. For something far away, aim a little above it. An arrow that misses can be picked up again.' },
  { id: 'head', show: 'war_bow', when: (c) => bow(c) || casts(c), say: 'Aim for the head with no enemy locked. A shot that hits it does more damage. A steel helmet takes some of that away from an arrow.' },
  { id: 'cast', show: 'iron_staff', when: casts, say: 'With no enemy locked, a staff or a wand hits what is in the middle of the screen. Hold the button to gather a stronger cast.' },
  // ---- what hurts what: each waits until you have fought one
  { id: 'bones', show: 'skull', when: met('dead'), say: 'Blades and arrows do little to the dead. A mace or magic breaks old bones.' },
  { id: 'rises', show: 'risen', when: met('rise'), say: 'Some of the dead get up again once. Hit the bones while they lie there and they stay down.' },
  { id: 'wall', show: 'still_shield', when: met('wall'), say: 'One of the dead behind a shield turns slowly. Get round behind it, or beat the shield down with a heavy blow.' },
  { id: 'beasts', show: 'boar_tusk', when: met('boar', 'bear', 'troll', 'stalker'), say: 'Big beasts bleed. A sword, an axe or a dagger hurts them more than a mace does.' },
  { id: 'spider', show: 'arrow', when: met('spider'), say: 'Spiders fall quickly to arrows.' },
  { id: 'poison', show: 'venom_sac', when: met('spider'), say: 'Poison cannot kill you by itself, but it can leave you with almost nothing. It passes with time, and a rest ends it at once.' },
  { id: 'steel', show: 'crown_mail', when: met('steel'), say: 'Magic goes through steel. Against an enemy in steel, use a staff or a wand.' },
  { id: 'wraith', show: 'iron_wand', when: met('wraith'), say: 'Magic hurts a wraith more than any blade or mace.' },
  { id: 'gargoyle', show: 'smith_hammer', when: met('gargoyle'), say: 'Shoot a gargoyle while it is flying. Hit it with a mace when it comes down.' },
  // ---- getting about
  { id: 'ask', show: 'crown_helm', when: (c) => ['ironhaven', 'coast'].some((r) => c.been.includes(r)), yet: (c) => !c.asked, at: (z, r) => r === 'ironhaven' || r === 'coast', say: 'Lost in a town? Ask a guard or an innkeeper the way. The place you ask for is marked for you until you reach it.' },
  { id: 'horse', show: 'horse', when: (c) => !!c.horse, say: 'Your horse waits where you left it. Hold {interact} with nothing in reach and you whistle for it.' },
  { id: 'air', show: 'swallow_bow', when: (c) => !!c.glide, say: 'A glide only goes down, unless you find rising air. Look for leaves and dust turning slowly above the ground.' },
  { id: 'hot', show: 'smith_hammer', when: been('ironhaven'), at: (z, r) => r === 'ironhaven', say: 'Metal that glows is hot enough to burn you. Jump over it, or roll across.' },
  { id: 'sell', show: 'clay_pot', when: (c) => c.gold > 0, say: 'Shops pay less for a thing than they ask for it. As your Speech rises, both prices get kinder.' },
  // ---- the old stones, the gates and the sea
  { id: 'stone', show: 'stone', when: (c) => c.moves.length > 0, say: 'Each old stone gives one way of moving, and gives it for good. One that will not wake is waiting for something you have not done.' },
  { id: 'gate', show: 'stone', when: (c, w) => c.moves.length > 0 && !!w.flags.been_inside, say: 'A great gate gives you the use of its element. The moves that go with it are earned at other places, one at a time.' },
  { id: 'gate-spell', show: 'steel_staff', when: (c) => Object.keys(c.casts || {}).length > 0, say: 'A spell from a great gate needs a little time before you can cast it again. It grows stronger as your Arcana rises.' },
  { id: 'tie', show: 'ship', when: (c, w) => !!w.flags.ship, at: (z) => z === 'sea', say: 'To tie up, take in your sails and come in slowly until your ship lies along the quay, close to it. Then press {interact} at the wheel.' },
  { id: 'drowned', show: 'sunk', when: met('drowned'), at: (z) => z === 'sea', say: 'If one of the drowned takes hold of you in the water, hit it or kick away with {dodge}. Either makes it let go.' },
  { id: 'hare', show: 'hare', at: wood, say: 'A hare lets you come closer if you crouch with {sneak}. So does nearly everything else that has not noticed you.' },
];

/* Which to say. `o`: { zone, region, lately: ids said last, newest first; shape: (id) => is it here to be shown; bare: true while nobody has been taken up yet, so that nothing of a save is known; roll: 0 to 1 } */
export const may = (l, c = S.c, w = S.w) => { try { return !l.when || !!l.when(c, w); } catch (e) { return false; } };
export function choose({ zone, region, lately = [], shape = () => true, bare = false, roll = Math.random() }) {
  const all = LINES.filter((l) => shape(l.show) && (bare ? !l.when : may(l))), old = new Set(lately.slice(0, Math.max(1, Math.floor(all.length * 0.6)))), fresh = all.filter((l) => !old.has(l.id));
  const from = fresh.length ? fresh : all.filter((l) => l.id !== lately[0]), of = (l) => 1 + (l.at && l.at(zone, region) ? 3 : 0) + (!bare && l.yet && l.yet(S.c, S.w) ? 2 : 0) + (l.when ? 1 : 0);
  let n = roll * from.reduce((a, l) => a + of(l), 0); for (const l of from) if ((n -= of(l)) < 0) return l;
  return from[from.length - 1] || LINES[0];
}
