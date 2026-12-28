// How hard an enemy is, in five grades, and how a player is told of it before the fight (Session 3852; Michael, 28 Dec 2026: "Can we
// have a way to rank / grade enemies by difficulty ... I want some enemies to be VERY hard to fight initially, but they become more
// accessible as you level up and get better gear"). The page behind it is docs/design/enemy-grades.md.
// ON TEST LINKS ONLY: the world's flag `grades`, set by the jump-ins at the foot and by nothing else. Without it `G.grades` is null, no
// enemy is touched and every fight is what it was, to the number.
//
// ONE TABLE. `GRADES` is what a grade is and `WHO` which kind is of which. An enemy is set to its grade once, as it is spawned (the
// bus's 'foes'), and by nothing that reads the player: nothing here grows with you. A new kind is one entry of `WHO`; a kind with none is
// left as it is and shows no marks. The challenge (game/challenge.js) goes on top, in `strike`, as it always did.
import { G } from './ctx.js';
import { flag, setFlag, S } from './state.js';
import { yours, theirs } from './challenge.js';
import { Zones } from '../world/collide.js';
import { GUESTS, KINDS } from '../actors/foes.js';

/* The five. The names are drafts. The first two are the game's own numbers, untouched. From the third: `hp`, its health, or its own where that is more; `power`, its
   strength (a plain blow of its is about that much damage); `armour`, the share of your blow it stops; `through`, the share of YOUR
   armour that still counts against it (`strike`, game/combat.js: without it whatever kills a new character in two blows needs
   thirteen for a strong one); `firm`, a plain blow does not stop its own. First guesses, set against `G.bot` */
export const GRADES = [null,
  { name: 'Weak' },
  { name: 'Able' },
  { name: 'Strong', hp: 190, power: 19, armour: 0.1, through: 0.8, firm: 1 },
  { name: 'Fierce', hp: 420, power: 32, armour: 0.18, through: 0.6, firm: 1 },
  { name: 'Deadly', hp: 760, power: 50, armour: 0.28, through: 0.5, firm: 1 },
];
export const WHO = {
  wolf: 1, archer: 1, bandit: 2, boar: 2, dead: 2, wraith: 2,
  alpha: 3, chief: 3, duelist: 4, bear: 4, warden: 4, troll: 5,
};
export const gradeOf = (f) => (f.k && f.k.prey ? 0 : WHO[f.type] || 0);

/* how far over you one is: the blows you need to kill it, for each it needs to kill you. At `red` it is far above you, at `warm` a hard
   fight; under that the marks are plain. `blow`: a plain blow of yours, over a chain. Worked out for the mark alone: it decides nothing */
export const ODDS = { red: 8, warm: 3, blow: 1.17 };
export function odds(f, p = G.player) {
  const mine = Math.max(1, p.power * ODDS.blow * yours() * (1 - Math.min(0.8, f.armor)));
  const its = Math.max(1, f.power * theirs() * (1 - Math.min(0.8, p.armor) * (f.through ?? 1)));
  return (f.hpMax / mine) / (p.hpMax / its);
}
export const shade = (f) => { const o = odds(f); return o >= ODDS.red ? 'red' : o >= ODDS.warm ? 'warm' : ''; };

/* set one to its grade, once */
function put(f) {
  const n = gradeOf(f), g = GRADES[n]; if (f.grade !== undefined) return; f.grade = n;
  if (!g || !g.hp) return;
  f.hpMax = f.hp = Math.max(f.hpMax, g.hp); f.power = Math.max(f.power, g.power);   /* (never less than its own) */
  f.armor = g.armour; f.through = g.through; f.poise = Math.max(f.poise, g.firm);
}

/* Marks are shown over one you look at before anything has begun: within `far` of you (`farther` from the fourth grade up, so that there is
   room to turn round), near the middle of the view, and not behind something. Never over what is hiding: it would be told on */
const LOOK = { far: 34, farther: 60, cone: 0.9, every: 0.25 };
const hides = (f) => (f.type === 'mimic' || f.type === 'gargoyle') && f.ai !== 'fight';
const Marks = {
  looked(f) {
    if (!f.grade || hides(f)) return false; const p = G.player, dx = f.pos.x - p.pos.x, dz = f.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1;
    if (d > (f.grade > 3 ? LOOK.farther : LOOK.far) || (-Math.sin(G.cam.yaw) * dx - Math.cos(G.cam.yaw) * dz) / d < LOOK.cone) return false;
    if (!(G.t - f.lookT < LOOK.every)) { f.lookT = G.t; f.inView = Zones[f.zone].sight(p.pos.x, p.pos.y + 1.6, p.pos.z, f.pos.x, f.pos.y + f.height * 0.8, f.pos.z); }
    return f.inView;
  },
  /* the marks in `box`: as many as its grade, in the shade of how far over you it is. Written only when either changes */
  draw(box, f) {
    const key = f && f.grade ? f.grade + ' ' + shade(f) : ''; if (box._key === key) return; box._key = key;
    box.className = 'grade ' + (key.split(' ')[1] || ''); box.innerHTML = key ? '<b></b>'.repeat(f.grade) : '';
  },
};
G.grades = null;
G.on('foes', () => { G.grades = flag('grades') ? Marks : null; if (G.grades) for (const f of G.foes) put(f); });

/* ---- three to look at side by side: a wolf, the Old Wolf and a cave troll, on the troll's own high ground, none within what it sees */
const stand = (kind, id, x, z) => ({ k: KINDS[kind], flag: 'grades_three', row: () => ({ id: 'grades:' + id, kind, x, z, yaw: -Math.PI / 2, sight: 13, alone: true, stay: true }) });
Object.assign(GUESTS, { 'grades:wolf': stand('wolf', 1, -880, 402), 'grades:alpha': stand('alpha', 3, -880, 392), 'grades:troll': stand('troll', 5, -880, 382) });

/* the character of each link: a new one as the crypt leaves it, and a strong one as about level 18 in steel would be */
const strong = (carry, hand) => {
  carry('steel_sword', 'steel_shield', 'crown_mail', 'crown_helm', 'steel_gauntlets', 'steel_greaves', 'amber_charm');
  hand(75, 55, 55, 55, 18, 0, 0); S.c.skills.armour = [75, 0]; Object.assign(S.c.attrs, { vig: 12, might: 15, end: 7 });
};
export const gradeJumps = ({ facing, arrived, carry, hand, bear }) => {
  const at = facing(bear.x + 25, bear.z + 23, bear.x, bear.z), on = () => { arrived(); setFlag('grades'); };
  return {
    'grade-new': { name: 'A bear, at level 1', what: 'A test: a new character, with what the crypt gives, and a bear thirty-four metres ahead. The marks over an enemy say how hard it is, one to five; red marks mean it is far above you. This one has four and they are red. Three or four of its blows kill you. You may turn round and leave it. Then try the same bear at level 18.', hour: 9,
      say: 'Look at the marks over the bear.', at, setup() { on(); setFlag('bear'); } },
    'grade-strong': { name: 'The same bear, at level 18', what: 'A test: the same bear in the same place, not changed at all, met by a character of level 18 in steel. It still has four marks, and they are no longer red.', hour: 9,
      say: 'The same bear. You are the one who has changed.', at, setup() { on(); strong(carry, hand); setFlag('bear'); } },
    'grade-three': { name: 'One mark, three and five', what: 'A test: a new character on high ground, and three enemies ahead that have not seen you: a wolf on the left with one mark, the Old Wolf with three, and on the right a cave troll with five. Look from one to another. Walk nearer and they come.', hour: 9,
      say: 'Look at each of the three. They have not seen you yet.', at: facing(-857, 392, -880, 392), setup() { on(); setFlag('grades_three'); } },
  };
};
