// How hard an enemy is, in five grades, and how a player is told of it before the fight (Session 3852; Michael, 28 Dec 2026: "Can we
// have a way to rank / grade enemies by difficulty ... I want some enemies to be VERY hard to fight initially, but they become more
// accessible as you level up and get better gear"). In the whole game since Session 3917, on his word of the trial: "It's not out of
// reach, but it's definitely appropriately hard at Level 1. This is a good change!" The page behind it is docs/design/enemy-grades.md.
//
// ONE TABLE. `GRADES` is what a grade is; `WHERE` what the common kinds are in each region, `WHO` what a kind is anywhere; `ROWS` the few who are
// graded by name, and a row may say its own (`grade`). An enemy is dressed for its grade before it is made (`row`) and set to its numbers once, as it
// is made (`put`), and by nothing that reads the player: nothing here grows with you. A new place needs to write nothing. A new kind is one entry.
//
// WHOSE NUMBERS. An enemy is raised to its grade's, and never lowered. Two sorts keep their own: a kind in `OWN`, whose fight is its own rules and not its
// numbers; and a row that writes its own `hp` or `power` and no `grade` (the crypt's dead, the ring fort's), whose marks are then read off those
// numbers (`byNumbers`). The challenge (game/challenge.js) goes on top, in `strike`, as it always did. Nothing is saved.
//
// The start does without this file (game/late-all.js), so the enemies' own file asks for it by `G.grading`, and is what it was where there is none.
import { G } from './ctx.js';
import { S, flag, setFlag, mark, ITEMS } from './state.js';
import { yours, theirs } from './challenge.js';
import { Zones } from '../world/collide.js';
import { GUESTS, KINDS } from '../actors/foes.js';
import { LAIR } from '../world/lair.js';
import { BEARS } from '../world/wild.js';
import { BEAR_GRADED } from '../actors/bear.js';
import { answers } from '../actors/answers.js';
import { rng, damp } from '../core/util.js';

/* The five. The names are drafts, and are on the page and nowhere on the screen. The first two are the game's own numbers (the second lifts a Deepwood wolf or archer to
   an outlaw's). From the third: `hp`, its health, or its own where that is more; `power`, its
   strength (a plain blow of its is about that much damage); `armour`, the share of your blow it stops; `through`, the share of YOUR
   armour that still counts against it (`strike`, game/combat.js: without it whatever kills a new character in two blows needs
   thirteen for a strong one). How it moves is its kind's own and no part of this, but for the one answer of actors/answers.js. First guesses, set against `G.bot` */
export const GRADES = [null,
  { name: 'Weak' },
  { name: 'Able', hp: 52, power: 9 },
  { name: 'Strong', hp: 190, power: 19, armour: 0.1, through: 0.8 },
  { name: 'Fierce', hp: 420, power: 32, armour: 0.18, through: 0.6 },
  { name: 'Deadly', hp: 700, power: 44, armour: 0.28, through: 0.5 },
];
const R3 = { wolf: 3, archer: 3, bandit: 3, boar: 3, dead: 3, wraith: 3 };
export const WHERE = { vale: { wolf: 1, archer: 1, bandit: 2, boar: 2, dead: 2, wraith: 2 }, deepwood: { wolf: 2, archer: 2, bandit: 2, boar: 2, dead: 2, wraith: 2 }, ironhaven: R3, coast: R3 };
export const WHO = {
  spider: 2, wisp: 2, 'faolchu-torn': 2, alpha: 3, chief: 3, gargoyle: 3, mimic: 3,
  duelist: 4, bear: 4, warden: 4, stalker: 4, chieftain: 4, sentinel: 4, ice: 4, troll: 5, ember: 5, colossus: 5, leviathan: 5, faolchu: 5, icebound: 5,
};
/* by name. `farmstead:1` is the outlaw in steel at the burnt farm: in the first act he comes when Bram's errand there is done, and never into the first fight there is.
   The two archers of the Deepwood's road stay as they are: the first act goes by them at level 3 or so. The small gate's own are met in the act too, and keep their numbers (`OWN` or `asIs`).
   The Vault's rooms cannot be thinned (the act's last errand counts eight there), so one in each is of the third grade and the rest of the second */
const act = () => flag('act'), farmDone = () => !act() || ((S.c.quests.first_blood || {}).s || 0) >= 100;
export const ROWS = {
  'farmstead:1': () => (farmDone() ? 3 : 2), 'pack:lowroad:1': 1, 'pack:woodroad:1': 1,
  /* (the Crypt of Embers is the act's: its dead get up again, and are as they were) */
  'greywatch:5': 3, 'greywatch:6': 3, 'gate2:guardian': 3,
  'coast:quarry:garg:0': 4, 'coast:quarry:garg:1': 4, 'coast:danger:cove:night:0': 2, 'coast:danger:cove:night:1': 2, 'coast:danger:cove:night:2': 2, 'coast:danger:cove:night:3': 2,
};
const VAULT = /^vault:[a-z]:(\d+)$/, SMALL = /^(gate2|gate:garg):/, EMBERS = 'iron-embers';
/* the act's four great fights as they are for the character one has there: their numbers are `EASE`'s (world/act-gate.js) */
const ACT = { 'gate2:warden': 3, 'embers:giant': 3, 'faolchu:0': 4, 'leviathan:0': 4 };
/* whose numbers are never touched: the marks alone */
const OWN = new Set(['warden', 'ember', 'colossus', 'leviathan', 'faolchu', 'faolchu-torn', 'icebound', 'spider', 'wisp']);
/* the grade nearest to what a row's own numbers come to: health and strength together, against the middle of each step */
const byNumbers = (hp, power) => { const n = Math.sqrt(hp * power); return n < 18 ? 1 : n < 40 ? 2 : n < 83 ? 3 : n < 142 ? 4 : 5; };
const writes = (o) => o.hp !== undefined || o.power !== undefined;
export function gradeOf(o, k = KINDS[o.kind]) {
  if (!k || k.prey || (o.team && o.team !== 'foe')) return 0; const by = ROWS[o.id], v = VAULT.exec(o.id || '');
  if (o.grade) return o.grade; if (by) return typeof by === 'function' ? by() : by; if (act() && ACT[o.id]) return ACT[o.id]; if (v) return +v[1] ? 2 : 3;
  if (o.zone === EMBERS) return 2;
  const here = (WHERE[G.region] || WHERE.vale)[o.kind], who = WHO[o.kind];
  if (writes(o) && !who) return byNumbers(o.hp ?? k.hp, o.power ?? k.power);
  return who || here || byNumbers(k.hp, k.power || 1);
}
const asIs = (o) => OWN.has(o.kind) || SMALL.test(o.id || '') || o.zone === EMBERS || (writes(o) && !o.grade && !ROWS[o.id] && !WHO[o.kind]);

/* ---- what one wears for it, so that a player can tell before the marks are read: the same bodies, dressed otherwise. A row that says its own look or size keeps it */
const FACE = [{ skin: 0xa87a58, hair: 0x14100c, hairStyle: 'bald', beard: 0x2a1a12, tunic: 0x3a2420 }, { skin: 0xc49a78, hair: 0x5a3a1a, hairStyle: 'short', beard: 0x5a3a1a, tunic: 0x2c3230 }, { skin: 0x8a5e40, hair: 0x1a1412, hairStyle: 'short', tunic: 0x33291e }];
const pick = (o, L) => L[Math.floor(rng('grade:' + o.id)() * L.length) % L.length];
export const steel = (o = { id: '' }) => ({ ...pick(o, FACE), trousers: 0x26221c, boots: 0x1e1610, leather: 0x1e1610, bulk: 1.16, ...ITEMS.crown_mail.look, trim: 0x5a4a2a, helm: 'nasal', helmC: 0x4a4d52, helmTrim: 0x2e2e30, ...ITEMS.steel_gauntlets.look, ...ITEMS.steel_greaves.look });
const last = (o) => +(/(\d+)$/.exec(o.id || '') || [0, 0])[1];
const WEAR = {
  bandit: (o) => ({ look: steel(o), scale: 1.12, shield: o.shield !== undefined ? o.shield : last(o) % 2 === 0, weapon: o.weapon || (o.shield || last(o) % 2 === 0 ? 'sword' : 'axe') }),
  archer: (o) => ({ look: { ...steel(o), bulk: 1.04, helm: 'cap', helmC: 0x4a4d52, greavesPlate: undefined, greaves: 0x3a2c1e }, scale: 1.05, arm: 'warbow' }),
  wolf: () => ({ fur: { fur: 0x3c3a39, dark: 0x1e1d1d, eye: 0xe8c040 }, scale: 1.3 }),
  boar: () => ({ fur: { fur: 0x272120, dark: 0x151110, crest: 0x0c0a09, tusks: 1.75 }, scale: 1.24 }),
  dead: (o) => ({ dead: { fam: 'gate', n: last(o) % 2 ? 2 : 0 }, way: last(o) % 2 ? null : 'wall', glow: 2.4, scale: 1.08 }),
  wraith: () => ({ scale: 1.12 }),
};

/* what the enemies' own file asks for */
G.grading = {
  /* a row as it is to be made: the grade written on it, and what is worn for it. The row it was given is not touched */
  row(o) {
    const n = gradeOf(o); if (!n) return o; const wear = n > 2 && !asIs(o) && WEAR[o.kind], q = { ...o, grade: n, asIs: asIs(o) };
    if (wear && !o.look && !o.dead) { const w = wear(o); for (const k in w) if (q[k] === undefined || k === 'shield' || k === 'weapon') q[k] = w[k]; }
    if (o.kind === 'bear') { q.fur = BEAR_GRADED; q.scale = o.scale || 1.16; }
    return q;
  },
  put, pay,
  /* A pack counts for more than its marks: three of the third grade at once are a fight of the fourth. So where the common enemy is of the third grade, of those who stand
     together (one pack, or one place's rows who answer for each other) two are left: whoever leads, and one who shoots where there is one, or else the next. Under the sky alone; a room's are by hand */
  thin(rows) {
    if (WHERE[G.region] !== R3) return rows; const by = new Map(), out = new Set();
    for (const o of rows) { if (!o.band || (o.route && !/^pack:/.test(o.id)) /* one who walks a round of its own is met by itself */ || !R3[o.kind] && o.kind !== 'alpha' || (o.zone || G.region) !== G.region || gradeOf(o) < 3) continue; const k = o.band + '|' + String(o.id).replace(/:\d+$/, ''); by.set(k, [...(by.get(k) || []), o]); }
    for (const L of by.values()) { if (L.length < 3) continue; const a = L.find((o) => o.lead) || L[0], b = L.find((o) => o !== a && o.kind === 'archer') || L.find((o) => o !== a); for (const o of L) if (o !== a && o !== b) out.add(o); }
    return rows.filter((o) => !out.has(o));
  },
};

/* how far over you one is: the blows you need to kill it, for each it needs to kill you. At `red` it is far above you, at `warm` a hard
   fight; under that the marks are plain. `blow`: a plain blow of yours, over a chain. Worked out for the mark alone: it decides nothing */
export const ODDS = { red: 8, warm: 3, blow: 1.17 };
export function odds(f, p = G.player) {
  const mine = Math.max(1, p.power * ODDS.blow * yours() * (1 - Math.min(0.8, f.armor)));
  const its = Math.max(1, f.power * theirs() * (1 - Math.min(0.8, p.armor) * (f.through ?? 1)));
  return (f.hpMax / mine) / (p.hpMax / its);
}
export const shade = (f) => { const o = odds(f); return o >= ODDS.red ? 'red' : o >= ODDS.warm ? 'warm' : ''; };

/* three of the fourth grade that land blow after blow, or strike and are gone: at the grade's whole numbers a character of level 18 in steel lost every fight, so they are
   raised part of the way (`G.bot`, Session 3917) */
const PART = { stalker: { hp: 200, power: 19 }, sentinel: { hp: 400, power: 22 }, ice: { hp: 380, power: 22 } };
/* a bear wants you gone and not eaten: one who runs is let go of at this many metres from its place, where it was 70 and nobody at level 1 lived through it */
const BEAR_LEASH = 42;
/* set one to its grade, once */
const RISEN = new Set(['wolf', 'archer']);   /* whom the second grade lifts */
function put(f) {
  if (f.grade !== undefined || f.team !== 'foe') return; const o = f.row, n = o.grade || gradeOf(o, f.k), g = GRADES[n]; f.grade = n;
  if (!g || !g.hp || (o.asIs ?? asIs(o)) || (n === 2 && !RISEN.has(f.type))) return;
  const own = PART[f.type] || g;
  f.hpMax = f.hp = Math.max(f.hpMax, own.hp); f.power = Math.max(f.power, own.power);   /* (never less than its own) */
  if (n > 2) { f.armor = g.armour; f.through = g.through; answers(f); }
  if (f.type === 'bear') f.leash = Math.min(f.leash, BEAR_LEASH);
  if (n > 3 && f.type === 'gargoyle') darken(f);
}
/* the gargoyle of the fourth grade is of a darker stone, and shows it only as it wakes: asleep it is as the carvings about it are, or it would be told on */
function darken(f) { const up = f.update.bind(f), t = f.rig.mesh.material.userData.tint; if (!t) return; let k = 1; f.update = (dt) => { up(dt); k = damp(k, f.ai === 'fight' || f.dead ? 0.5 : 1, 2, dt); t.value.setRGB(k, k, k * 1.04); }; }

/* ---- what it pays. Practice pays by itself: a blow teaches what it always did, and one of these takes five to fifty of them. Over that: `gold`, more in a purse, for whoever carries one; a beast gives
   up everything its kind can, and `more` of the first of it; and the two that are to be left alone teach something by falling (`marks`, toward the level).
   Rolled off a stream of its own, after the enemy's own rolls, so nobody else's change */
export const PAY = { 3: { gold: [14, 24], more: 1, marks: 0 }, 4: { gold: [40, 60], more: 2, marks: 2 }, 5: { gold: [70, 100], more: 3, marks: 4 } };
function pay(f, loot) {
  const p = !f.row.asIs && PAY[f.grade]; if (!p) return 0; const R = rng('grade-pay:' + f.id + ':' + S.w.day), L = f.k.loot || [], purse = f.k.gold && f.k.gold[1];
  if (!purse) for (const [id, , n] of L) if (id !== 'draught' && !loot.some((q) => q[0] === id)) loot.push([id, n || 1]);
  if (!purse && L[0] && L[0][0] !== 'draught') loot.push([L[0][0], p.more]);
  if (f.type === 'dead' && !loot.some((q) => q[0] === 'ember')) loot.push(['ember', 1]);
  if (p.marks) mark(p.marks);
  return purse ? R.int(p.gold[0], p.gold[1]) : 0;
}

/* Marks are shown over one you look at before anything has begun: within `far` of you (`farther` from the fourth grade up, so that there is
   room to turn round), near the middle of the view, and not behind something. Never over what is hiding: it would be told on */
const LOOK = { far: 34, farther: 60, cone: 0.9, every: 0.25 };
const HIDERS = new Set(['mimic', 'gargoyle', 'spider', 'icebound', 'stalker' /* by night it finds you first (Session 3947) */]), hides = (f) => HIDERS.has(f.type) && f.ai !== 'fight';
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
G.grades = Marks;
G.on('foes', () => { for (const f of G.foes) put(f); });   /* (any made before this file was here) */

/* ---- the troll of the first two links, alone; and three to look at side by side, a wolf, an outlaw in steel and a troll. All on the troll's own high
   ground, none within what it sees. The outlaw is the vale's own, of the third grade by his row, and what he wears says so */
const stand = (kind, id, x, z, on, more) => ({ k: KINDS[kind], flag: on, row: () => ({ id: 'grades:' + id, kind, x, z, yaw: -Math.PI / 2, sight: 13, alone: true, stay: true, ...(more && more()) }) });
Object.assign(GUESTS, { 'grades:lone': stand('troll', 'troll', -884, 392, 'grades_one', () => ({ sight: 16 })), 'grades:wolf': stand('wolf', 1, -880, 402, 'grades_three'), 'grades:troll': stand('troll', 5, -880, 382, 'grades_three'),
  'grades:steel': stand('bandit', 3, -880, 392, 'grades_three', () => ({ grade: 3, look: steel({ id: 'grades:3' }), weapon: 'sword', shield: true, scale: 1.12 })) });

/* the character of each link: a new one as the crypt leaves it, and a strong one as about level 18 in steel would be */
const strong = (carry, hand) => {
  carry('steel_sword', 'steel_shield', 'crown_mail', 'crown_helm', 'steel_gauntlets', 'steel_greaves', 'amber_charm');
  hand(75, 55, 55, 55, 18, 0, 0); S.c.skills.armour = [75, 0]; Object.assign(S.c.attrs, { vig: 12, might: 15, end: 7 });
};
export const gradeJumps = ({ facing, arrived, carry, hand }) => {
  const at = facing(-846, 392, -884, 392), on = () => arrived();
  /* two links a region (Session 3947; Michael, 28 Dec 2026: wolves "'paired' with these other enemies" made no sense to him): the easy one
     where a pack of the region has its round, and the dangerous one at its own home, each by itself. Nobody is put there for the link */
  const home = (region, name, what, hour, say, from, to, lead) => ({ name, what, hour, zone: region, say, at: facing(...from, ...to), setup() { on(); lead(); } });
  const wood = () => { carry('leather_cap', 'hide_gauntlets', 'round_shield', 'iron_sword'); hand(22, 16, 16, 16, 3, 25, 10); };
  const city = () => { carry('iron_sword', 'iron_shield', 'leather_cap', 'studded_coat', 'iron_gauntlets', 'leather_greaves'); hand(48, 26, 22, 28, 7, 60, 20); };
  const coast = () => { carry('steel_sword', 'iron_shield', 'studded_coat'); hand(45, 32, 30, 28, 9, 60, 25); };
  return {
    'grade-new': { name: 'A troll, at level 1', what: 'A test: a new character, with what the crypt gives, and a cave troll thirty-eight metres ahead that has not seen you. The marks over an enemy say how hard it is, one to five; red marks mean it is far above you. This one has five and they are red. Two or three of its blows kill you. You may turn round and leave it. Then try the same troll at level 18.', hour: 9,
      say: 'Look at the marks over the troll.', at, setup() { on(); setFlag('grades_one'); } },
    'grade-strong': { name: 'The same troll, at level 18', what: 'A test: the same troll in the same place, not changed at all, met by a character of level 18 in steel. It still has five marks, and they are amber now: a hard fight, and one you can win.', hour: 9,
      say: 'The same troll. You are the one who has changed.', at, setup() { on(); strong(carry, hand); setFlag('grades_one'); } },
    'grade-three': { name: 'One mark, three and five', what: 'A test: a new character on high ground, and three enemies ahead that have not seen you: a wolf on the left with one mark, an outlaw in steel with three, and on the right a cave troll with five. Look from one to another. Walk nearer and they come.', hour: 9,
      say: 'Look at each of the three. They have not seen you yet.', at: facing(-857, 392, -880, 392), setup() { on(); setFlag('grades_three'); } },
    'grade-vale': home('vale', 'The vale: wolves you can fight', 'A new character in the west meadow of the vale. A pack of three wolves is ahead on its round, each with one mark. Fight them. The vale’s bear is a link of its own.', 9,
      'A pack of wolves, with one mark each. Fight them.', [-335, 16], [-340, -12], () => {}),
    'grade-vale-bear': home('vale', 'The vale: a bear to leave alone', 'A new character in the high wood, far from any wolf. Sixty metres ahead a bear stands in its clearing, in plain sight, with four red marks. Walk toward it: it growls at about thirty-five metres and rears up at twenty. Turn back then and it lets you go.', 8.5,
      'Walk toward the bear. When it growls, turn back.', BEARS[0].from, BEARS[0].route[1], () => {}),
    'grade-wood': home('deepwood', 'The Deepwood: wolves you can fight', 'At level 3, in the south of the Deepwood. Two wolves are ahead on their round, each with two marks: tougher than the vale’s. Fight them. The troll is a link of its own.', 9,
      'Two wolves, with two marks each. Fight them.', [-39, 885], [-61, 903], wood),
    'grade-wood-troll': home('deepwood', 'The Deepwood: a troll to leave alone', 'At level 3, before a black cave mouth under the Deepwood’s western mountains, forty metres ahead. The troll is inside and cannot be seen from here; the broken trees and the bones are the warning. Go in and you meet it, with five red marks. Run back out.', 10,
      'Something lives in the cave ahead. Look in, then run.', [LAIR.x + 40, LAIR.z], [LAIR.x, LAIR.z], wood),
    'grade-iron': home('ironhaven', 'Ironhaven: wolves that hit back', 'At level 7, in the northern hills by Ironhaven. Two big dark wolves are ahead on their round, each with three marks. Strike one twice and it springs aside, then leaps back at you. The mine’s bear is a link of its own.', 10,
      'Fight the wolves. When one springs aside, be ready.', [612, -508], [624, -529], city),
    'grade-iron-bear': home('ironhaven', 'Ironhaven: the bear at the mine', 'At level 7, in the hills by Ironhaven’s old mine. Forty-five metres ahead a bear stands in plain sight, alone, with four marks. Walk toward it: it growls, then rears up. Turn back then and it lets you go. Stay, and it charges.', 10,
      'Walk toward the bear. When it growls, choose.', [-449, -721], [-491, -736], city),
    'grade-coast': home('coast', 'The Gilded Coast: outlaws that hit back', 'At level 9, on the northern downs. Two outlaws are ahead on their round, one with a bow, each with three marks. Strike the one with the blade twice and he takes your next blow on his armour and swings back. The guard of the arch is a link of its own.', 10,
      'Fight the outlaws. When one raises his weapon high, roll.', [305, -928], [282, -936], coast),
    'grade-coast-guard': home('coast', 'The Gilded Coast: the guard of the old arch', 'At level 9, on the northern headland. Thirty-five metres ahead a tall stone guard stands before an old arch, in plain sight, alone, with four marks. It stays at its post until you come close. Leave it, or try it.', 16.5,
      'The guard is before the arch. It stays there until you come close.', [630, -858], [666, -864], coast),
  };
};
