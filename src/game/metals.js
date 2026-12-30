// THE LADDER OF METALS (Session 3950). Michael, 28 Dec 2026: "Bronze > Iron > Steel > Mithril > Orichalcum etc., same applies for weapons. These
// should have rarity grades that determine how likely they are to be dropped / be in chests. They should also be impossible to find until certain
// levels are reached". docs/design/metals.md is the page. This file is the table alone and imports nothing: the steps, which thing stands on which
// step of which line, and the rows of the things that are new. The rule that reads it is in game/loot.js (`foundAs`, `isOpen`).
//
// A step: the level under which it cannot be found or bought; its rarity (RARITY, state.js); and `up`, how often a find of a lower step comes up
// as this one or better, before the place's luck. First guesses, all of them.
export const STEPS = [
  { id: 'bronze', word: 'Bronze', level: 1, rare: 0, up: 1 },
  { id: 'iron', word: 'Iron', level: 2, rare: 1, up: 0.5 },
  { id: 'steel', word: 'Steel', level: 5, rare: 2, up: 0.2 },
  { id: 'mithril', word: 'Mithril', level: 10, rare: 3, up: 0.07 },
  { id: 'orichalcum', word: 'Orichalcum', level: 18, rare: 3, up: 0.02 },
  { id: 'adamant', word: 'Adamant', level: 24, rare: 3, up: 0, only: 'mark' },   /* (Session 4015) made at the Mark's mine alone: no find ever comes up as it (`up` 0), no chest holds it and no shop has it */
];
/* the lines: what stands on each step. A line of hide or cloth has no metal, and stays at its last until the rest of it is made */
export const LINES = {
  sword: ['bronze_sword', 'iron_sword', 'steel_sword', 'mithril_sword', 'orichalcum_sword', 'adamant_sword'],
  dagger: ['bronze_dagger', 'iron_dagger', 'steel_dagger', 'mithril_dagger', 'orichalcum_dagger', 'adamant_dagger'],
  axe: ['bronze_axe', 'iron_axe', 'steel_axe', 'mithril_axe', 'orichalcum_axe', 'adamant_axe'],
  mace: ['bronze_mace', 'iron_mace', 'steel_mace', 'mithril_mace', 'orichalcum_mace', 'adamant_mace'],
  great: ['bronze_greatsword', 'iron_greatsword', 'steel_greatsword', 'mithril_greatsword', 'orichalcum_greatsword', 'adamant_greatsword'],
  greataxe: ['bronze_greataxe', 'iron_greataxe', 'steel_greataxe', 'mithril_greataxe', 'orichalcum_greataxe', 'adamant_greataxe'],
  maul: ['bronze_maul', 'iron_maul', 'steel_maul', 'mithril_maul', 'orichalcum_maul', 'adamant_maul'],
  bow: ['hunting_bow', 'yew_bow', 'war_bow', 'mithril_bow', 'orichalcum_bow', 'adamant_bow'],
  staff: ['old_staff', 'iron_staff', 'steel_staff', 'mithril_staff', 'orichalcum_staff', 'adamant_staff'],
  wand: ['old_wand', 'iron_wand', 'steel_wand', 'mithril_wand', 'orichalcum_wand', 'adamant_wand'],
  shield: ['bronze_shield', 'iron_shield', 'steel_shield', 'mithril_shield', 'orichalcum_shield', 'adamant_shield'],
  body: ['bronze_cuirass', 'iron_mail', 'steel_plate', 'mithril_plate', 'orichalcum_plate', 'adamant_plate'],
  head: ['bronze_helm', 'kettle_hat', 'steel_helm', 'mithril_helm', 'orichalcum_helm', 'adamant_helm'],
  hands: ['bronze_gauntlets', 'iron_gauntlets', 'steel_gauntlets', 'mithril_gauntlets', 'orichalcum_gauntlets', 'adamant_gauntlets'],
  legs: ['bronze_greaves', 'iron_greaves', 'steel_greaves', 'mithril_greaves', 'orichalcum_greaves', 'adamant_greaves'],
  lightbody: ['leather_jerkin', 'leather_jerkin', 'studded_coat'],
  lighthead: ['leather_cap', 'leather_cap', 'deerhide_hood'],
  lighthands: ['hide_gauntlets', 'hide_gauntlets', 'deerhide_gloves'],
  lightlegs: ['leather_greaves', 'leather_greaves', 'deerhide_boots'],
};
/* where a thing stands: [its line, its step from 0]. What is of a step without being its line's own is named here */
const ON = new Map([['wood_axe', ['axe', 0]], ['round_shield', ['shield', 0]], ['crown_mail', ['body', 2]], ['crown_helm', ['head', 2]]]);
for (const line in LINES) LINES[line].forEach((id, i) => { if (!ON.has(id)) ON.set(id, [line, i]); });
export const stepOf = (id) => ON.get(id) || null;
export const topStep = (level) => { let k = 0; STEPS.forEach((s, i) => { if (level >= s.level) k = i; }); return k; };
/* `id` as it is found by one of this level: never over the level's top step, whatever the place or the luck, and never nothing. `u` is a roll of
   0 to 1 and `luck` what multiplies the chances of a better step. A thing on no line is what it is */
export function findAs(id, level, u = 1, luck = 1) {
  const at = ON.get(id); if (!at) return id; const [line, own] = at, L = LINES[line]; let want = own;
  for (let i = own + 1; i < STEPS.length; i++) if (u < STEPS[i].up * luck) want = i;
  const got = Math.min(want, topStep(level)); return got === own ? id : L[Math.min(got, L.length - 1)];
}

// ---- the new things. Names are the metal's and the thing's; every line of words is a plain draft, and every number a first guess
const W = {   /* kind: [hand, skill, post, what each step does, how much it is worth beside a sword] */
  sword: [undefined, 'blade', undefined, [15, , , 24, 27, 30], 1], dagger: ['dagger', 'blade', undefined, [15, , , 24, 27, 30], 0.85], greatsword: ['great', 'blade', undefined, [15, , , 24, 27, 30], 1.1],
  axe: ['axe', 'blunt', 1.3, [16, , , 25, 28, 31], 0.95], mace: ['mace', 'blunt', 1.6, [13, , , 22, 25, 28], 0.95],
  greataxe: ['greataxe', 'blunt', 1.3, [16, , , 25, 28, 31], 1.1], maul: ['maul', 'blunt', 1.6, [13, , , 22, 25, 28], 1.1],   /* (Session 4078) each stands to the great blade as the axe and the mace do to the sword */
  bow: ['bow', 'bow', undefined, [, , , 21, 23, 25], 1],
};
/* (adamant's is the dearest there is, and what a shop gives for one is under what it costs to have made: PRICE, world/mark-mine-folk.js; Session 4053) */
const WORTH = [32, , , 460, 700, 2000], PRE = ['bronze', , , 'mithril', 'orichalcum', 'adamant'], NAME = { sword: 'Sword', dagger: 'Dagger', greatsword: 'Greatsword', greataxe: 'Great Axe', maul: 'Maul', axe: 'Axe', mace: 'Mace', bow: 'Bow', staff: 'Staff', wand: 'Wand', shield: 'Shield' };
const SAYS = {
  bronze_sword: 'Cast, not forged. It takes an edge quickly and gives it up as quickly.', bronze_dagger: 'Short, broad and yellow. It has been somebody’s kitchen knife since.', bronze_axe: 'A cast head on an ash haft. It bites, and then it wants sharpening.', bronze_mace: 'A bronze head is as heavy as any other when it lands.', bronze_greatsword: 'More bronze than most villages own. It bends before it breaks.', bronze_shield: 'Thin bronze over board. It rings when it is hit.',
  mithril_sword: 'Blue in the grain when you turn it, and half the weight your hand expects.', mithril_dagger: 'It weighs about what a letter does.', mithril_axe: 'The haft is the heavy end.', mithril_mace: 'Light to lift. Not light to be under.', mithril_greatsword: 'As long as the others, and it stops when you ask it to.', mithril_bow: 'Yew, bound at the grip and the tips in blue steel that does not tire.', mithril_staff: 'Walnut, hooped in blue steel. The mark stands clear of it on every side.', mithril_wand: 'A blue cup, a blue hoop, and the old plain mark between them.', mithril_shield: 'One sheet, blue where the light is low. You forget it is on your arm.',
  orichalcum_sword: 'Red gold, and harder than steel. Nobody living knows how it was poured.', orichalcum_dagger: 'It has not been sharpened, and has not needed to be.', orichalcum_axe: 'A red-gold crescent. It leaves the haft looking temporary.', orichalcum_mace: 'It sounds like a bell, once.', orichalcum_greatsword: 'It was made for somebody larger, or for somebody painted larger.', orichalcum_bow: 'The metal bends as the yew does. Smiths have been shown it, and gone home quiet.', orichalcum_staff: 'Walnut in three hoops of red gold. The mark is the same plain mark.', orichalcum_wand: 'The hoop is red gold and older than the wood.', orichalcum_shield: 'There is not a dent on it, and it has been in use.',
  adamant_sword: 'No fire would soften it, so it was broken to shape, a tooth at a time.', adamant_dagger: 'It was struck off in one blow. The three before it were not.', adamant_axe: 'You could split a millstone with it. Somebody did, to see.', adamant_mace: 'What was left when everything useful had been struck off.', adamant_greatsword: 'A year’s work for one woman with a hammer, and she only had to be wrong once.', adamant_bow: 'Horn and sinew, and green stone where the horn would have cracked.', adamant_staff: 'Black pine, split to take four splinters. The mark sits down among them.', adamant_wand: 'Three splinters and a bit of pine. They are very sharp, and she did say so.', adamant_shield: 'One flake, as it came off. Nobody has found a way to make the edge even.',
  bronze_greataxe: 'A fan of bronze as wide as a shield, and a ball behind it so that it will come round again.', bronze_maul: 'Cast in one piece by somebody who made bells. It is a poor bell.',
  mithril_greataxe: 'Most of it is the space between. It goes round so easily that you should look behind you first.', mithril_maul: 'You can see through the head of it. What it lands on is no better off.',
  orichalcum_greataxe: 'The horns all but meet. Whoever carried it had to be painted from the side.', orichalcum_maul: 'There is a sun on either face, and one of them is a little flatter.',
  adamant_greataxe: 'It took nine tries. The other eight are in the wall of her house.', adamant_maul: 'Everything else was struck off this. It is the one piece that was never hit by anything harder.',
};
const MESH = { sword: 'sword', dagger: 'dagger', greatsword: 'great', greataxe: 'greataxe', maul: 'maul', axe: 'axe', mace: 'mace', bow: 'bow', staff: 'staff', wand: 'wand', shield: 'shield' };
export const METAL_ITEMS = {};
const put = (id, row) => { METAL_ITEMS[id] = row; };
for (const i of [0, 3, 4, 5]) for (const kind in W) {
  const [hand, skill, post, dmg, k] = W[kind]; if (!dmg[i]) continue; const id = PRE[i] + '_' + kind;
  put(id, { name: STEPS[i].word + ' ' + NAME[kind], type: 'weapon', rare: STEPS[i].rare, mesh: PRE[i] + MESH[kind], ...(hand && { hand }), skill, dmg: dmg[i], ...(post && { post }), value: Math.round(WORTH[i] * k), desc: SAYS[id] });
}
/* a better staff or wand never does more harm (his B on #1111): it does two of the kind things at once, and then both a little more */
const CASTS = { staff: [, , , { wide: 1.25, cost: 0.8 }, { wide: 1.4, cost: 0.7 }, { wide: 1.5, cost: 0.62 }], wand: [, , , { far: 1.33, gather: 0.66 }, { far: 1.5, gather: 0.55 }, { far: 1.65, gather: 0.48 }] };
for (const i of [3, 4, 5]) for (const kind of ['staff', 'wand']) put(PRE[i] + '_' + kind, { name: STEPS[i].word + ' ' + NAME[kind], type: 'weapon', rare: 3, mesh: PRE[i] + kind, hand: kind, skill: 'arcana', word: 'solas', dmg: 15, casts: CASTS[kind][i], value: WORTH[i], desc: SAYS[PRE[i] + '_' + kind] });
for (const [i, guard] of [[0, 0.7], [3, 0.48], [4, 0.42], [5, 0.37]]) put(PRE[i] + '_shield', { name: STEPS[i].word + ' Shield', type: 'shield', rare: STEPS[i].rare, mesh: PRE[i] + 'shield', block: 1, guard, value: [48, , , 450, 680, 2100][i], desc: SAYS[PRE[i] + '_shield'] });

/* heavy armour. Mithril is the one metal that is not `heavy`: it stops what the Crown's own gear does, and costs a roll nothing. Orichalcum stops
   the most there is, and costs a roll what iron does. [name, slot, armor, value, words] */
const TONE = {   /* plate, its lit edge, its dark, what trims it, and the cloth and strap under it */
  bronze: [0x86613a, 0xa88254, 0x573f26, 0x7e2a1e, 0x5a2a1c], iron: [0x565b62, 0x666b72, 0x42464c, 0x4a4e55, 0x3a2a1c], steel: [0x9a9fa5, 0xb2b6bb, 0x7e838a, 0xa88a48, 0x3e3a44],
  mithril: [0x758baa, 0xa3b5ce, 0x546a8a, 0xb8c4d2, 0x283246], orichalcum: [0x92543e, 0xc08a6c, 0x663628, 0xc09a58, 0x3a1a1c],
  adamant: [0x2c5a47, 0x79b896, 0x173026, 0x9adbb6, 0x1c1a18],
};
const body = (m, more) => { const [p, , d, t, c] = TONE[m]; return { armour: p, sleeve: c, pauldron: p, bracer: d, trim: t, metal: true, ...more }; }, helm = (m, kind, more) => ({ helm: kind, helmC: TONE[m][0], helmTrim: TONE[m][3], helmPlate: true, ...more });   /* the keys are actors/figure-wear.js's */
const hand = (m) => ({ gauntlet: TONE[m][2], gauntletPlate: TONE[m][1], cuffK: 1.3 }), leg = (m) => ({ greaves: TONE[m][0], greavesTrim: TONE[m][2], greavesPlate: TONE[m][1] });
const worn = (m, i, slot, name, type, armor, value, look, desc) => put(m + '_' + slot, { name, type, ...(m !== 'mithril' && { heavy: true }), rare: STEPS[i].rare, armor, value, look, desc });
worn('bronze', 0, 'cuirass', 'Bronze Cuirass', 'body', 0.195, 85, body('bronze', { cuirass: 'muscle', under: 0x5a2a1e, strips: 0x7a2c22, sleeve: 0x6a4030 }), 'Cast to the shape of a stronger man than most, with red strips under it.');
worn('bronze', 0, 'helm', 'Bronze Helm', 'head', 0.045, 45, helm('bronze', 'crested', { helmCrest: 0x8e2a20 }), 'High in the crown and open at the ears, so that you hear what it did not stop.');
worn('bronze', 0, 'gauntlets', 'Bronze Bracers', 'hands', 0.035, 40, hand('bronze'), 'Two plates and four straps. They green where you sweat.');
worn('bronze', 0, 'greaves', 'Bronze Greaves', 'legs', 0.045, 48, leg('bronze'), 'Sprung on over the shin, with no strap at all. They stay, mostly.');
worn('iron', 1, 'mail', 'Iron Mail', 'body', 0.25, 125, body('iron'), 'Some thousands of rings, each closed by hand. It takes a blow and gives you the bruise.');
worn('steel', 2, 'plate', 'Steel Plate', 'body', 0.29, 240, body('steel', { cuirass: 'plate', cuirassMark: 0xc2ccd8, under: 0x4a5260, pauldronK: 1.25 }), 'Breast, back and shoulder in pale steel, and a buckle for every one of them.');
worn('steel', 2, 'helm', 'Steel Helm', 'head', 0.07, 155, helm('steel', 'great', { helmTrim: 0x7c8692 }), 'Steel, drawn up in one piece. Everything you hear in it is your own breath.');
worn('mithril', 3, 'plate', 'Mithril Plate', 'body', 0.335, 560, body('mithril', { cuirass: 'plate', cuirassMark: 0xb8c4d2, under: 0x24365c, pauldronK: 1.3 }), 'Blue in the shade and silver in the sun. You could swim in it, and somebody has.');
worn('mithril', 3, 'helm', 'Mithril Helm', 'head', 0.07, 340, helm('mithril', 'great', { helmWing: 0xb6c2d2, helmCrest: 0xb8c4d2 }), 'So light that you will put a hand up to see if it is there.');
worn('mithril', 3, 'gauntlets', 'Mithril Gauntlets', 'hands', 0.06, 310, hand('mithril'), 'They close like gloves. You could thread a needle in these.');
worn('mithril', 3, 'greaves', 'Mithril Greaves', 'legs', 0.07, 330, leg('mithril'), 'They make no more noise than wool does.');
worn('orichalcum', 4, 'plate', 'Orichalcum Plate', 'body', 0.36, 800, body('orichalcum', { cuirass: 'plate', cuirassMark: 0xc09a58, under: 0x5a1c1a, pauldronK: 1.35 }), 'Red gold to the collar, and as heavy as it looks. Most blows are over before you know of them.');
worn('orichalcum', 4, 'helm', 'Orichalcum Helm', 'head', 0.08, 520, helm('orichalcum', 'great', { helmHorn: 0xc09a58, helmCrest: 0xc09a58 }), 'There is a mark inside the crown where a stone was. It was not dug out by a friend.');
worn('orichalcum', 4, 'gauntlets', 'Orichalcum Gauntlets', 'hands', 0.07, 480, hand('orichalcum'), 'Red-gold plates that lie over each other like scales, and never catch.');
worn('orichalcum', 4, 'greaves', 'Orichalcum Greaves', 'legs', 0.08, 500, leg('orichalcum'), 'Whoever wore these last stood still for most of it.');
/* adamant (Session 4015): `knap` stands splinters of it on whatever wears them (actors/figure-wear.js) */
worn('adamant', 5, 'plate', 'Adamant Plate', 'body', 0.385, 3000, body('adamant', { cuirass: 'plate', cuirassMark: 0x79b896, under: 0x1c1a18, pauldronK: 1.3, knap: 0x79b896 }), 'Flakes of green stone wired to black hide, each lapping the next. Do not lean on anybody.');
worn('adamant', 5, 'helm', 'Adamant Helm', 'head', 0.085, 1750, helm('adamant', 'great', { helmKnap: 0x79b896 }), 'Knapped from one lump. You can see the light through the brow of it, if you hold it up.');
worn('adamant', 5, 'gauntlets', 'Adamant Gauntlets', 'hands', 0.075, 1350, { ...hand('adamant'), gauntletKnap: 0x79b896 }, 'You learn quickly not to rub your eyes.');
worn('adamant', 5, 'greaves', 'Adamant Greaves', 'legs', 0.085, 1550, { ...leg('adamant'), greavesKnap: 0x79b896 }, 'Heather does not catch on them. Heather gives way.');
/* what is broken off the blade under the Mark's iron mine, and what everything of adamant is made from (world/mark-mine-folk.js) */
METAL_ITEMS.adamant_shard = { name: 'Adamant Shard', type: 'quest', rare: 3, value: 0 /* (nobody buys one: it is the captains', and one token had it broken off; Session 4103) */, desc: 'Green, and much heavier than it looks. The captains know how many of these there are, and who has them.' };
/* what each of the Mark's seven captains gives whoever beats them (world/mark-captains.js; Session 4103): one is good for one piece of it */
for (const [id, name] of [['osk', 'Osk'], ['inga', 'Inga'], ['hakon', 'Hakon'], ['gunnar', 'Gunnar'], ['ketil', 'Ketil'], ['svala', 'Svala'], ['eirik', 'Eirik']]) METAL_ITEMS['token_' + id] = { name: name + '’s Token', type: 'quest', rare: 3, value: 0, desc: `A round of whalebone on a cord, burnt with ${name}’s own sign. It is good for one shard of adamant, and one thing made of it.` };
