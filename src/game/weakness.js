// What each kind of enemy takes from each kind of blow (Session 3928). Michael's A of 28 Dec 2026, to "Should more enemies have a weakness?": "Yes, by what
// they look like. Stone cracks under a mace, big beasts bleed from blades, small and flying things fall to arrows." It takes the place of his answer of 10 Dec
// ("Four kinds; only the Uncleared care"), whose row for the dead is here as it was.
//
// ONE TABLE, in two halves. `FAMILY` is what a thing is made of; `KIND` says which family a kind is of, or hands over a row of its own, or a function of the enemy
// where that changes as it fights. A kind that is not named takes everything alike, and so do men in cloth, wolves and all who are not your enemies.
//
// A row: how much of a blow it takes, by the blow's kind (1 where nothing is said), and
//   as       what is seen and heard when the right blow lands (fx/struck.js): 'stone', 'ice', 'bone', 'beast', 'wing', 'mail', 'spirit'
//   chip     the colour of what flies off it, where that is not its family's
//   knock    how hard such a blow throws a small thing off its path, in metres a second
// The kinds of blow are `harmKind`'s (combat.js): `edge` (swords, axes), `point` (daggers), `weight` (maces), `word` (whatever is cast); and `arrow`, which is a point where a
// row says nothing of it, and `hew` (axes, of one hand or two; Session 4078), which is an edge where a row says nothing of it: a beast and what is made of wood mind it most.
// A dagger is a blade: a row that gives an edge more gives a point the same.
//
// THE RULES of a new row: nothing under 1 but the dead's, who had it already; a quarter to a half more, and a fifth or so on a great fight, so that the right weapon is
// felt and never needed; one answer a row (the dead alone have two). With one weapon only, everything can still be killed as it always could.
import { G } from './ctx.js';

const by = (n, more) => ({ edge: n, point: n, ...more });
export const FAMILY = {
  dead: { edge: 0.5, point: 0.5, weight: 1.5, word: 1.5, as: 'bone' },   /* old mail and dry bone */
  stone: { weight: 1.4, as: 'stone' }, ice: { weight: 1.4, as: 'ice' },
  beast: by(1.3, { hew: 1.45, arrow: 1, as: 'beast' }),
  small: { arrow: 1.5, as: 'beast' }, wing: { arrow: 1.5, as: 'wing', knock: 5 },
  mail: { word: 1.3, as: 'mail' },   /* a mace has its answer to a man in steel already: it breaks his guard and his footing. Magic goes through the plate */
  spirit: { word: 1.4, as: 'spirit' },
};
const F = FAMILY, worn = (f) => (f.row && f.row.look && f.row.look.metal ? F.mail : null);
const ALOFT = new Set(['air', 'toperch', 'home', 'pull', 'dive', 'perch']), HIGH = { arrow: 1.35, as: 'stone' }, LOW = { weight: 1.35, as: 'stone' };
const GIANT = { weight: 1.3, as: 'stone' };
export const KIND = {
  dead: F.dead, wraith: F.spirit, sentinel: { weight: 1.25, as: 'bone' },
  bandit: worn, archer: worn, chief: worn,   /* the steel that comes with the third grade (game/grades.js) */
  boar: F.beast, stalker: F.beast, mimic: { edge: 1.3, point: 1.3, hew: 1.5, arrow: 1, as: 'beast' } /* it is a chest: wood, and something in it */, bear: by(1.25, { hew: 1.4, arrow: 1, as: 'beast' }), troll: by(1.2, { hew: 1.35, arrow: 1, as: 'beast' }),
  whitebear: by(1.25, { hew: 1.4, arrow: 1, as: 'beast' }), snowtroll: by(1.2, { hew: 1.35, arrow: 1, as: 'beast' }),   /* the Mark's (Session 4016). Its captain fights as you do, and is plain */
  deer: F.small, goat: F.small, spider: { arrow: 1.8, as: 'beast' } /* (Michael's: "very weak to swords/arrows"; two arrows, as two blows of a sword) */,
  /* the gargoyle falls to arrows while it is up, and cracks under a mace when it is down */
  gargoyle: (f) => (f.gg && ALOFT.has(f.gg.state) ? HIGH : LOW),
  /* the giant's light is no stone: all of its fight is the way to that, and is as it was */
  colossus: (f) => (f.co && f.co.partT === G.t && f.co.part !== 'light' ? GIANT : null),
  ember: { weight: 1.25, as: 'stone', chip: 0x2a2320 },   /* bones of black stone in a fire */
  ice: { weight: 1.2, as: 'ice' },   /* the water-horse; and what swims in the Vault, which is the same body */
  wisp: F.wing, 'gate-fire': F.wing, 'gate-light': F.wing, 'gate-water': F.spirit, 'gate-shadow': F.spirit,
  'gate-stone': (f) => (f.armor > 0.1 ? F.stone : F.wing),   /* its stones; and with them thrown, a small light */
  warden: { word: 1.2, as: 'mail' }, act_warden: { word: 1.2, as: 'mail' }, leviathan: { arrow: 1.2, as: 'beast' },
  /* `hulk`, the wreck's crab, puts its own here (world/coast-wreck-crab.js): each part of it cares for something else.
     Left plain on purpose: the Duelist and the Outlaw Chief (people who fight as you do), the Faolchú (it is no beast, and has no blood), and the thing in the ice (its fight
     was measured so that every weapon wins as often) */
};
/* the row of one enemy as it stands, or nothing */
export function rowOf(f) { if (!f || f.team !== 'foe') return null; const r = KIND[f.type]; return (typeof r === 'function' ? r(f) : r) || null; }
/* how much of a blow it takes: `kind` is `harmKind`'s, `shot` whether it left a bow */
export const share = (r, kind, shot) => (r ? (shot && kind === 'point' && r.arrow !== undefined ? r.arrow : r[kind] ?? (kind === 'hew' ? r.edge : 1)) ?? 1 : 1);
/* A shot in the head (Session 3956; Michael, 28 Dec 2026: "Headshots should do more damage"). `more` is ADDED to what the enemy takes of that kind of shot, never multiplied with it: half of a plain
   shot again, and half of a plain shot again on top of the right one, so that the two together stay under two and a half times. (Of a kind it takes less than all of, it is half again of
   that.) And it does not grow with a shot that is already more than a shot, from hiding or at one whose footing is gone (`k`, how many
   times over that is): both at once took two thirds of a strong enemy's health, and a second shot the rest. Behind steel (`mail`, above) an arrow or a dagger's point gets half of it, and magic the whole. Whose head was hit is game/headshots.js's to say */
export const HEAD = { more: 0.5, steel: 0.25, most: 0.38, from: 150 };   /* and where the shot is the right one too, on one of `from` health or more, it adds nothing past `most` of all it has: two do not kill it */
export const headed = (r, kind, took, k = 1) => took + (r && r.as === 'mail' && kind !== 'word' ? HEAD.steel : HEAD.more) * Math.min(1, took) / k;
export const capped = (dmg, plain, took, all) => (took >= RIGHT && all >= HEAD.from ? Math.max(plain, Math.min(dmg, all * HEAD.most)) : dmg);
/* from how much a blow is shown for the right one */
export const RIGHT = 1.1;
/* whether two kinds of blow come to the same, for the pack, which measures a weapon against the one in the hand only where they do: by the dead alone, who take half of one and half as
   much again of the other. A little extra from one enemy in five does not make a hammer's number a different thing from a sword's */
export const alike = (a, b) => share(F.dead, a) === share(F.dead, b);
