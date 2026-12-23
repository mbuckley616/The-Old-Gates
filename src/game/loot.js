// What a chest holds, by rule (backlog 1.14, "loot by tier in a chest"; 1.10's open half; Session 3396). A chest whose
// place writes no `loot` and no `gold` for it is filled here from two things: the danger tier of where it stands
// (`tierAt`, world/layout.js) and how hard it is to reach, which its place says as `reach`:
//   0  beside a road or in plain sight          2  up a hard climb, or behind a fight
//   1  off the road: hidden, swum to, a scramble  3  only a power reaches it (the great jump, the glide, the magic sprint)
// The two make its grade, `2 × (tier − 1) + reach`, 0 to 7, so a tier is worth two steps of reach: the best chest of
// the vale is a little over a roadside one of the next tier, and a hard chest of tier 2 is far over anything by a
// road in the vale. The grade gives the purse and how many supplies; the tier gives which gear, and the reach how
// likely there is any. Every roll is off a stream keyed by the chest's id (the co-op rules), so the same chest holds
// the same for everyone, always, and nothing reads the character: nothing grows with a level.
// A set piece keeps its fill by hand (the crypt's teaching chests, the box a quest wants): its place writes `loot`
// or `gold`, and the rule leaves it alone. Existing things only. First guesses, every number here.
import { rng } from '../core/util.js';

export const LOOT = {
  /* the purse: from `lo[0] + lo[1] × grade` to `hi[0] + hi[1] × grade` gold; a box (`small`) holds `box` of it */
  lo: [8, 10], hi: [14, 16], box: 0.75,
  /* supplies: one, and one more for each two grades, and one more half the time; each drawn from the tier's list by weight */
  supplies: {
    1: [['draught', 4], ['tonic', 3], ['bread', 3], ['arrows', 2]],
    2: [['draught', 4], ['tonic', 3], ['ember', 3], ['arrows', 2]],
    3: [['draught', 4], ['tonic', 2], ['ember', 5], ['arrows', 2]],
  },
  /* gear: how likely a piece is, by reach (never by a road, always up a climb or behind a fight); and which, by tier, by weight. Tier 1 is hide, limewood and the lesser
     weapons; tier 2 is iron; tier 3 is steel and the Crown's. One that only a power reaches (reach 3) holds a piece
     of the next tier's */
  gear: [0, 0.4, 1, 1],
  pools: {
    1: [['leather_cap', 2], ['hide_gauntlets', 2], ['leather_greaves', 2], ['round_shield', 2], ['iron_dagger', 2], ['wood_axe', 2], ['hunting_bow', 2], ['ash_charm', 1], ['wolf_charm', 1], ['old_staff', 1], ['old_wand', 1]],
    2: [['iron_sword', 2], ['iron_mace', 2], ['leather_jerkin', 2], ['iron_gauntlets', 2], ['kettle_hat', 2], ['iron_greaves', 2], ['iron_greatsword', 1]],
    3: [['steel_sword', 2], ['crown_helm', 2], ['crown_mail', 1]],
  },
};
export const gradeOf = (tier, reach) => 2 * (Math.min(3, Math.max(1, tier)) - 1) + Math.min(3, Math.max(0, reach || 0));
const weighed = (R, list) => { let w = 0; for (const q of list) w += q[1]; let v = R() * w; for (const q of list) { v -= q[1]; if (v < 0) return q[0]; } return list[list.length - 1][0]; };
/* one roll of a chest's fill: `salt` is 0 but for a chest whose first roll matched another's (below) */
function roll(id, tier, reach, small, salt) {
  const R = rng('loot:' + id + (salt ? ':' + salt : '')), t = Math.min(3, Math.max(1, tier)), g = gradeOf(tier, reach), loot = [];
  let gold = R.int(LOOT.lo[0] + LOOT.lo[1] * g, LOOT.hi[0] + LOOT.hi[1] * g); if (small) gold = Math.round(gold * LOOT.box);
  const r = Math.min(3, Math.max(0, reach || 0)); let gear = null;
  if (R.chance(LOOT.gear[r])) { gear = weighed(R, LOOT.pools[r === 3 ? Math.min(3, t + 1) : t]); loot.push([gear, 1]); }
  let n = 1 + (g >> 1) + (R.chance(0.5) ? 1 : 0); if (small) n = Math.max(1, n - 1);
  for (let i = 0; i < n; i++) { const s = weighed(R, LOOT.supplies[t]), q = loot.find((v) => v[0] === s); if (q) q[1]++; else loot.push([s, 1]); }
  return { loot, gold, gear };
}
/* No two chests hold the same things: a chest whose roll matches one filled before it, or whose piece of gear another
   chest already holds, rolls again, off its own id still (a piece comes round a second time only when the tries run
   out, as they do once a pool is used up). The chests of a region are always filled in the same order, the vale's
   first, so this too is the same for everyone. `held` is what each id was given, kept so that a chest asked twice
   answers the same */
const held = new Map(), sig = (f) => f.gold + ' ' + f.loot.map((q) => q.join('')).sort().join();
export function fillChest(d) {
  if (held.has(d.id)) return held.get(d.id);
  const was = [...held.values()], seen = new Set(was.map(sig)), worn = new Set(was.map((f) => f.gear)); let f, salt = 0;
  do f = roll(d.id, d.tier || 1, d.reach, d.small, salt++); while ((seen.has(sig(f)) || (f.gear && worn.has(f.gear) && salt < 16)) && salt < 32);
  const out = { loot: f.loot, gold: f.gold }; out.gear = f.gear; held.set(d.id, out); return { loot: f.loot, gold: f.gold };
}
