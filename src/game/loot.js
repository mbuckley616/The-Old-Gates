// What a chest holds, by rule (backlog 1.14, "loot by tier in a chest"; 1.10's open half; Session 3396). A chest whose
// place writes no `loot` and no `gold` for it is filled here from two things: the danger tier of where it stands
// (`tierAt`, world/layout.js) and how hard it is to reach, which its place says as `reach`:
//   0  beside a road or in plain sight          2  up a hard climb, or behind a fight
//   1  off the road: hidden, swum to, a scramble  3  only a power reaches it (the great jump, the glide, the magic sprint)
// The two make its grade, `2 × (tier − 1) + reach`, 0 to 7, so a tier is worth two steps of reach: the best chest of
// the vale is a little over a roadside one of the next tier, and a hard chest of tier 2 is far over anything by a
// road in the vale. The grade gives the purse and how many supplies; the tier gives which gear, and the reach how
// likely there is any. Every roll is off a stream keyed by the chest's id (the co-op rules), so the same chest holds
// the same for everyone, always. One thing reads the character, since Session 3950 (his note of 28 Dec 2026): on which step of the ladder of metals a
// piece of gear is found (`foundAs`, below), and that is settled as the chest is opened.
// A set piece keeps its fill by hand (the crypt's teaching chests, the box a quest wants): its place writes `loot`
// or `gold`, and the rule leaves it alone. Existing things only. First guesses, every number here.
import { rng } from '../core/util.js';
import { ITEMS, S, rarity, wanted } from './state.js';
import { STEPS, LINES, stepOf, topStep, findAs } from './metals.js';
import { KINDS } from '../world/chests.js';

export const LOOT = {
  /* the purse: from `lo[0] + lo[1] × grade` to `hi[0] + hi[1] × grade` gold; a box (`small`) holds `box` of it */
  lo: [8, 10], hi: [14, 16], box: 0.75,
  /* supplies: one, and one more for each two grades, and one more half the time; each drawn from the tier's list by weight */
  supplies: {
    1: [['better', 4], ['yarrow', 3], ['bread', 3], ['arrows', 2]],
    2: [['better', 4], ['yarrow', 3], ['ember', 3], ['arrows', 2]],
    3: [['better', 4], ['yarrow', 2], ['ember', 5], ['arrows', 2]],
  },
  /* (`better`: what a Healing Draught's place in the list holds since Session 3673, when that became a pickup no chest has; his
     A on #3181, "Chests and shops give brewing herbs and better things instead". It is drawn after everything else, from a
     stream of its own, so nothing else a chest holds moved: [what, weight, how many]. `gear` is one piece of the tier's pool) */
  better: {
    1: [['bluecap', 4, 2], ['yarrow', 2, 2], ['ember', 3, 2], ['lockpick', 3, 2], ['arrows', 2, 2], ['ash_charm', 0.7, 1], ['wolf_charm', 0.7, 1], ['gear', 1.2, 1]],
    2: [['bluecap', 4, 3], ['yarrow', 2, 3], ['ember', 3, 2], ['lockpick', 3, 2], ['arrows', 2, 2], ['ash_charm', 0.7, 1], ['wolf_charm', 0.7, 1], ['gear', 1.6, 1]],
    3: [['bluecap', 4, 4], ['yarrow', 2, 4], ['ember', 4, 3], ['lockpick', 2, 3], ['arrows', 2, 3], ['amber_charm', 0.7, 1], ['silver_charm', 0.7, 1], ['gear', 1.6, 1]],
  },
  /* gear: how likely a piece is, by reach (never by a road, always up a climb or behind a fight); and which, by tier, by weight. Tier 1 is hide, limewood and the lesser
     weapons; tier 2 is iron, and sound wood shod in it; tier 3 is steel and the Crown's, and the hide set. One that only a power reaches (reach 3) holds a piece
     of the next tier's.
     Every way to fight has its step in the second and the third (Session 3591). Their order is not by kind, and matters: a
     chest's roll falls at one place along the list, so the order says which chest holds what. This one was looked for, so
     that the Deepwood's chests hold something for every weapon, a shield, and a piece of steel and of hide, and
     Ironhaven's all of that but an axe and a greatsword. A row added or a weight changed moves most of them: count again what each region holds */
  gear: [0, 0.4, 1, 1],
  /* a cloak (Session 3640): one chest in five that is not beside a road holds one, by a roll of its own that is made
     after every other and from a stream of its own, so that no chest's older fill moved when cloaks came. Which, by tier */
  cloak: 0.2,
  cloaks: {
    1: [['check_cloak', 3], ['striped_cloak', 2], ['hide_cloak', 2], ['sack_cape', 1]],
    2: [['fur_cloak', 3], ['check_cloak', 2], ['hide_cloak', 2], ['feather_cloak', 1]],
    3: [['crimson_cloak', 3], ['fur_cloak', 2], ['moth_cloak', 2], ['feather_cloak', 2], ['ember_cloak', 1]],
  },
  /* a great axe or a maul (Session 4078): as a cloak is, by a roll and a stream of its own after every other, so that no chest's older fill moved; and only
     where the pool that chest draws on is iron's or steel's, as the greatsword is */
  twain: 0.1, twains: { 2: [['iron_greataxe', 1], ['iron_maul', 1]], 3: [['steel_greataxe', 1], ['steel_maul', 1]] },
  pools: {
    1: [['leather_cap', 2], ['hide_gauntlets', 2], ['leather_greaves', 2], ['round_shield', 2], ['iron_dagger', 2], ['wood_axe', 2], ['hunting_bow', 2], ['ash_charm', 1], ['wolf_charm', 1], ['old_staff', 1], ['old_wand', 1]],
    2: [['iron_staff', 2], ['yew_bow', 2], ['iron_gauntlets', 2], ['iron_shield', 2], ['iron_greaves', 2], ['kettle_hat', 2], ['leather_jerkin', 2], ['iron_axe', 2], ['iron_mace', 2], ['iron_greatsword', 1], ['iron_sword', 2], ['iron_wand', 2]],
    3: [['steel_sword', 2], ['crown_helm', 1], ['steel_greatsword', 2], ['war_bow', 3], ['deerhide_boots', 1], ['steel_dagger', 2], ['steel_wand', 2], ['steel_gauntlets', 1], ['deerhide_hood', 1], ['steel_staff', 2], ['studded_coat', 1], ['steel_shield', 2], ['steel_axe', 2], ['steel_mace', 2], ['deerhide_gloves', 1], ['amber_charm', 1], ['silver_charm', 1], ['crown_mail', 1], ['steel_greaves', 1]],
  },
};
export const gradeOf = (tier, reach) => 2 * (Math.min(3, Math.max(1, tier)) - 1) + Math.min(3, Math.max(0, reach || 0));
const weighed = (R, list) => { let w = 0; for (const q of list) w += q[1]; let v = R() * w; for (const q of list) { v -= q[1]; if (v < 0) return q[0]; } return list[list.length - 1][0]; };
/* A chest's fill is its own: read from its id, its tier, its reach and whether it is a box, and from nothing else. So
   a chest built tomorrow never moves what one built today holds. (As first built, a chest whose piece another already
   held rolled again, to keep every piece different; that made each fill depend on which chests were made before it,
   and three chests changed what they held on the night others were added. Two chests may now hold the same piece.)
   A lock on it counts as one step of reach (`locked`; Session 3398's locks, game/play.js): a fuller purse, more
   supplies, gear likelier. But the next tier's gear is for what a power alone reaches, by the chest's own `reach`: a
   lock on a hard chest does not make it one (Session 3432, when the first three were locked: the old watchtower's
   would have held a steel sword, the third tier's, in the vale) */
export function fillChest(d, locked) {
  const reach = Math.min(3, Math.max(0, (d.reach || 0) + (locked ? 1 : 0))), tier = d.tier || 1;
  const R = rng('loot:' + d.id), t = Math.min(3, Math.max(1, tier)), g = gradeOf(tier, reach), loot = [];
  let gold = R.int(LOOT.lo[0] + LOOT.lo[1] * g, LOOT.hi[0] + LOOT.hi[1] * g); if (d.small) gold = Math.round(gold * LOOT.box);
  if (R.chance(LOOT.gear[reach])) loot.push([weighed(R, LOOT.pools[(d.reach || 0) >= 3 ? Math.min(3, t + 1) : t]), 1]);
  let n = 1 + (g >> 1) + (R.chance(0.5) ? 1 : 0); if (d.small) n = Math.max(1, n - 1);
  for (let i = 0; i < n; i++) { const s = weighed(R, LOOT.supplies[t]), q = loot.find((v) => v[0] === s); if (q) q[1]++; else loot.push([s, 1]); }
  { const C = rng('loot:cloak:' + d.id); if (reach >= 1 && C.chance(LOOT.cloak)) loot.push([weighed(C, LOOT.cloaks[t]), 1]); }
  { const H = rng('loot:twain:' + d.id), two = LOOT.twains[(d.reach || 0) >= 3 ? Math.min(3, t + 1) : t]; if (two && reach >= 1 && !d.small && H.chance(LOOT.twain)) loot.push([weighed(H, two), 1]); }
  { const B = rng('loot:better:' + d.id), at = loot.findIndex((q) => q[0] === 'better'), list = LOOT.better[t].filter((q) => d.reach > 0 || !(q[0] === 'gear' || q[0].endsWith('_charm')));   /* (nothing to wear beside a road, as ever) */
    if (at >= 0) for (let k = loot.splice(at, 1)[0][1]; k > 0; k--) { const id = weighed(B, list), n = list.find((q) => q[0] === id)[2], is = id === 'gear' ? weighed(B, LOOT.pools[t]) : id, q = loot.find((v) => v[0] === is); if (q) q[1] += n; else loot.push([is, n]); } }
  return { loot, gold };
}
/* THE RULE OF THE METALS (his note, 28 Dec 2026; game/metals.js has the table, docs/design/metals.md the page). What a chest or an enemy would
   give is what it always was, chosen by place. As it is found it may come up as a better step of the same line, by a roll off a stream keyed by
   what it was in (`key`) and by the place's `luck`; and it is never of a step over your level, whatever the place or the luck, but the best you may
   have in its stead. So nothing already opened changes, and a chest left shut until you are stronger is worth more */
export const foundAs = (id, key, luck = 1) => (stepOf(id) ? findAs(id, S.c.level, rng('metal:' + key + ':' + stepOf(id)[0])(), luck) : id);
/* may a shop show it to you yet? */
export const isOpen = (id) => { const q = stepOf(id); return !q || q[1] <= topStep(S.c.level); };
const luckOf = (tier, reach) => 1 + 0.25 * gradeOf(tier, reach);
export function foundLoot(loot, key, luck) { const out = []; for (const [id, n] of loot) { const is = foundAs(id, key, luck), q = out.find((v) => v[0] === is); if (q) q[1] += n; else out.push([is, n]); } return out; }
/* what a chest holds for you now: one filled by the rule goes by the metals, one its place filled by hand holds what was written */
export const holdsNow = (d) => (d.ruled ? foundLoot(d.loot, 'chest:' + d.id, luckOf(d.tier || 1, d.reach)) : d.loot);
/* the rule's fill and the metals' in one, for what is filled at the moment it is opened (a road's small find, a raided ship, a well) */
export const fillNow = (d, locked) => { const f = fillChest(d, locked); return { gold: f.gold, loot: foundLoot(f.loot, 'chest:' + d.id, luckOf(d.tier || 1, d.reach)) }; };
/* What an enemy who fights with metal had about them: now and then a piece of it, by their grade (game/grades.js). Off a stream of its own, so none of
   the rolls they always made moves. Nothing in the crypt a new character climbs out of: what lies there teaches */
export const CARRIED = {
  chance: [0, 0.03, 0.05, 0.1, 0.3, 0.5], from: [0, 0, 0, 1, 2, 2],
  who: { bandit: ['sword', 'axe', 'dagger', 'shield', 'head', 'hands', 'legs', 'lightbody', 'lighthead'], archer: ['bow', 'bow', 'dagger', 'lighthands', 'lightlegs', 'lighthead'], dead: ['sword', 'mace', 'great', 'shield', 'body', 'head', 'hands', 'legs'], chieftain: ['axe', 'great', 'body', 'head'] },
};
CARRIED.who.chief = CARRIED.who.bandit;
/* and of those who would have had a greatsword, an axe or a mace, some had the great kind of it: by a roll after the one that says which (Session 4078) */
CARRIED.great = { great: ['great', 'greataxe', 'maul'], axe: ['axe', 'axe', 'greataxe'], mace: ['mace', 'mace', 'maul'] };
export function carriedBy(f, day) {
  const L = CARRIED.who[f.type], n = Math.min(5, f.grade || 1); if (!L || f.team !== 'foe' || f.zone === 'crypt') return null; const key = 'foe:' + f.id + ':' + day, R = rng('carried:' + key);
  if (!R.chance(CARRIED.chance[n])) return null; const l = R.pick(L), G2 = CARRIED.great[l]; return foundAs(LINES[G2 ? R.pick(G2) : l][CARRIED.from[n]], key, 0.5 + 0.5 * n);
}
/* The treasures: what stands at the end of eight hard ways, each found there and nowhere else (Session 3859; the things are in
   state.js). A chest named here is filled by hand, so the rule and every other chest's fill are untouched. One that was opened
   before its treasure was put in it is found shut again with the treasure alone in it (`treasureLeft`): what was taken from it
   is kept, and nobody has to begin again to have the rest. [the treasure, what lies with it, gold] */
export const TREASURE = {
  'sea-perch': ['captains_needle', [['ember', 2], ['bread', 1]], 55],
  'sea-rings': ['rings_cloak', [['ember', 2]], 42],
  'sea-light': ['keepers_lantern', [['ember', 2], ['bread', 2]], 29],
  'ih-eyrie-head': ['swallow_bow', [['arrow', 12], ['ember', 2]], 119],
  'dw-mere-rock': ['still_shield', [['ember', 2], ['yarrow', 2]], 69],
  'coast:palace:lantern': ['dawn_circlet', [], 104],
  oldoak: ['crag_gloves', [['yarrow', 2]], 45],
  crannog: ['otter_boots', [['bread', 2]], 30],
};
export const holdTreasure = (d) => { const q = Object.hasOwn(TREASURE, d.id) ? TREASURE[d.id] : null; return q ? { treasure: q[0], loot: [[q[0], 1], ...q[1].map((v) => [...v])], gold: q[2] } : null; };
/* is what is worth coming for still in it? `taken` is the world's (S.w.taken) */
export const treasureLeft = (d, taken) => !!d.treasure && !taken['chest:' + d.id + ':treasure'];
/* A chest shows what it is worth before it is opened (his note of 17 Dec 2026; Session 3295): the best thing in it
   says which of the four it is, and a heavy purse alone makes it a bound one (`fat`) or a gilt one (`rich`). First
   guesses. (Here since Session 3435, from game/play.js, so that one who only looks like a chest can ask it too:
   actors/mimic.js) */
const PURSE = { fat: 40, rich: 120 };
/* the step a thing makes its chest: its own, but a thing worth 80 makes it a gilt one at least, so that iron at the head of a climb still
   lies in a chest worth the climb, though in the pack it is only fine (Session 3909) */
const GILT = 80, boxStep = (id) => (wanted(id) ? 3 : Math.max(rarity(id), ITEMS[id] && ITEMS[id].value >= GILT ? 2 : 0));
export const chestKind = (d) => KINDS[Math.max(0, d.gold >= PURSE.rich ? 2 : d.gold >= PURSE.fat ? 1 : 0, ...(d.loot || []).map(([id]) => boxStep(id)))];

/* What each unique creature leaves every time it is beaten, by its kind (Michael, 23 Dec 2026; Session 3433): one
   thing of its own (the items are in state.js, beside this note's twin), over whatever it carries by chance. The one
   place an enemy's loot is made up (`Foe.onDie`, actors/foes.js) reads this, so a fight's own file says nothing of
   it, and a new unique creature needs a row here and an item there */
export const TROPHY = { warden: 'keeper_coal', troll: 'troll_shard', ember: 'warm_cinder', ice: 'unmelting_ice' /* Session 3592 */, sentinel: 'light_seed', colossus: 'hanging_stone' /* Session 3593 */, faolchu: 'faolchu_mark' /* Session 3681 */, leviathan: 'sail_rib' /* Session 3671 */, gargoyle: 'stone_heart', bear: 'bear_pelt', duelist: 'duelist_clasp', mimic: 'mimic_tooth', stalker: 'stalker_quills', spider: 'venom_sac' /* Session 3449 */, chieftain: 'chief_horn' /* Session 3511 */, whitebear: 'white_pelt', snowtroll: 'rimed_horn', markcaptain: 'ring_boss' /* Session 4016 */ };
