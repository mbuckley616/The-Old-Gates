// When a face shows what (Session 3646): the moments of the game that actors/mood.js's expressions are hung on. Nothing
// here touches the old body: a moment is a word written on whoever owns a body (`feel`), and only a new figure reads it.
//
//   standing (`temperOf`, asked by gaze.js a few times a second of each near body):
//     an enemy that has seen you is angry; one drawing back a heavy blow shouts (`roar`: told by its length already, and
//     now by its mouth); one staggered is in pain; one that runs is afraid
//     a villager with your drawn weapon near is wary, and afraid of it closer still or of a fight near by; hunched in
//     rain (`cold`); tired late at night; and as their notice is first taken by you, a smile (a guard: raised brows)
//     you: straining as you haul yourself up a ledge, in pain when badly hurt
//     one with a `bearing` (`owner.bearing = 'dour'`; Orla): that, and none of the above but in a fight; no greeting, no parting, no widened eyes
//   moments (the bus):
//     hit: whoever is struck is in pain for half a second        parry: the one turned aside is startled
//     talk: the speaker wears the line's face (game/talkmood.js names one; else `guess` reads the line), is pleased
//     for a moment as the talk opens and as it closes (the greeting and the parting)
// Not hung on anything: a price. The shop is a page that covers the keeper, so there is no face to see it on.
import { G } from '../game/ctx.js';
import { feel, setMood, MOODS } from './mood.js';
import { LINE_MOOD } from '../game/talkmood.js';

export const WIRE = { blade: 7, bladeNear: 2.8, fight: 14, late: [22.5, 4.5], rain: 0.2, hurt: 0.3 };

export function temperOf(g, s) {
  const o = g.owner, p = G.player, role = g.role;
  if (role === 'page') return 'calm';
  if (role === 'you') { if (!p) return 'calm'; if (p.mode === 'mantle') return 'strain'; if (p.mode === 'stagger' || p.mode === 'hurt') return 'pain'; return p.hp > 0 && p.hp < p.maxHp * WIRE.hurt ? 'pain' : 'calm'; }
  if (role === 'foe') {
    if (!o) return 'angry';
    if (o.mode === 'stagger' || o.mode === 'hurt') return 'pain';
    if (o.ai === 'flee') return 'afraid';
    const a = o.act; if (a && a.def && a.def.heavy && a.hold && a.t < a.hold[1] + 0.1) { g.next = Math.min(g.next, g.t + 0.1); return 'roar'; }
    if (a) g.next = Math.min(g.next, g.t + 0.12);
    return 'angry';
  }
  /* villagers and guards. One with a `bearing` has that face whatever the weather, the hour or your blade, and is neither startled by you nor smiles you in (Session 3919) */
  if (o && o.bearing && g.kind !== 'fight') return o.bearing;
  if (g.kind === 'fight') return role === 'guard' ? 'wary' : 'afraid';
  if (p && !p.dead && p.armed && p.zone === (o ? o.zone : G.zone)) {
    const d = Math.hypot(p.pos.x - g.px, p.pos.z - g.pz);
    if (d < WIRE.bladeNear && role !== 'guard') return 'afraid';
    if (d < WIRE.blade) return 'wary';
  }
  /* the greeting: as somebody's notice is first taken by you (gaze.js widens the eyes that once), a smile from a villager
     and a guard's raised brows, for a second and a bit */
  if (g.kind === 'you' && g.wide === 1 && p && !p.armed) setMood(g.rig, role === 'guard' ? 'noticing' : 'pleased', role === 'guard' ? 0.7 : 1.4);
  if (role === 'guard') return 'calm';
  const sky = G.sky, w = G.weather && G.weather.now;
  if (w && w.rain > WIRE.rain && !(sky && sky.interior) && !g.roofed) return 'cold';
  if (sky && (sky.hour > WIRE.late[0] || sky.hour < WIRE.late[1])) return 'tired';
  return 'calm';
}

/* ---- a line's face: the first guess ------------------------------------------------------------------------------------
   From what the line says, in this order: what is told and not said (a node's italics) and then the words. A word list
   is a blunt reader, and wrong often enough that game/talkmood.js is the place to say better */
const CUES = [
  ['amused', /\b(laughs?|laughing|grins?|chuckles?|snorts?|ha!|heh)\b/i],
  ['angry', /\b(damn|curse[ds]?|thie(f|ves)|liar|lied|get out|how dare|bastards?|spits?|scowls?|snarls?)\b/i],
  ['afraid', /\b(afraid|fear(s|ed)?|terror|run!|gods|flinch(es)?|trembl\w+|pales?|whispers?)\b/i],
  ['pain', /\b(wounds?|wounded|bleed\w*|hurts?|winces?|groans?|the pain)\b/i],
  ['sad', /\b(dead|died|buried|grave|lost (him|her|them)|gone now|mourn\w*|sorry|never came back|sighs?|weeps?|looks? (down|away))\b/i],
  ['tired', /\b(tired|weary|worn out|long day|no sleep|yawns?|rubs? (his|her|their) eyes)\b/i],
  ['wary', /\b(careful|beware|watch (yourself|your)|danger\w*|trouble|strangers?|don’t|do not|keep (away|out)|narrows?|frowns?|eyes you|looks? you over)\b/i],
  ['pleased', /\b(thanks?|thank you|welcome|glad|good (work|to see)|well done|bless|smiles?|nods?|friend)\b/i],
];
export function guess(text, tell) {
  for (const src of [tell, text]) { if (!src) continue; for (const [m, re] of CUES) if (re.test(src)) return m; }
  const t = (text || '').trim();
  if (/\?[”’"')]*$/.test(t)) return 'noticing';   /* a question: the brows go up */
  if (/!{1}[”’"')]*$/.test(t)) return /^[^a-z]*$/.test(t.slice(0, 12)) ? 'angry' : 'noticing';   /* (a shout in capitals) */
  if (/(…|\.\.\.|—)[”’"')]*$/.test(t)) return 'sad';   /* a line that trails off */
  return 'calm';
}
export function lineMood(id, nid, text, tell) { const T = LINE_MOOD[id], m = T && (T[nid] || T['*']); return MOODS[m] ? m : guess(text, tell); }

/* the word may go round (a table's talk has another speaker each line): the one who has it now wears the line, and the one before lets it go (Session 4054) */
let TALK = null, last = null;
G.on('talkOpen', (t) => { TALK = t; last = t && t.npc; if (last) { if (!last.bearing) feel(last, 'pleased', 1.1); if (t.view) last.mood = lineMood(t.id, t.nid, t.view.text, t.view.tell); } });
G.on('talk', (v) => { const n = TALK && TALK.npc; if (last && n !== last && TALK.id) { last.mood = null; last = n; } if (n && v) n.mood = lineMood(TALK.id, TALK.nid, v.text, v.tell); });
G.on('talkClose', () => { if (last) { last.mood = null; if (!last.bearing && !(G.player && G.player.armed)) feel(last, 'pleased', 1.6); } last = null; });
G.on('hit', (att, tgt) => { if (tgt && !tgt.dead) feel(tgt, 'pain', 0.55); });
G.on('parry', (tgt, att) => { if (att && !att.dead) feel(att, 'afraid', 0.7); });
G.on('playerHurt', () => feel(G.player, 'pain', 0.6));
