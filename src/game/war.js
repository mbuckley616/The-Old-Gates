// Which battle music a fight is given (Session 3450; Michael, 23 Dec 2026: "4-5 possible songs, depending on the
// encounter ... Open to ideas on what makes sense & where"). The five pieces are core/battle-scores.js; this is the
// rule, and it is a proposal he has not yet heard:
//
//   giant     the giant who holds up the mountain (Session 4050): his own, that grows by the parts of his fight (game/giantmusic.js, which also takes it away for the blows)
//   dread     the boss a dungeon ends in is awake: the Warden, the Clearing Light, the fire in the lesser gate
//   battle    a fight inside a gate (its halls), or `many` enemies or more on you at once anywhere
//   beast     one of the great creatures is in it: the bear, the troll, the night hunter, a gargoyle, a mimic
//   duel      the Duelist
//   skirmish  anything else: wolves, boars, outlaws, the dead in the crypt
//
// A fight's music is only ever changed for a greater piece (the order above), never a lesser one: a pack that thins
// from five to two keeps the battle's. It lifts (the piece's `lift`) while what is left of the enemies in the fight
// is under `lift` of their health together, or you are under it of yours. And it is held `hold` seconds after the
// last enemy has turned away, so that one who loses you behind a rock and finds you again does not end the piece.
// A Duelist's fight begins with its bow (actors/duelist.js; Session 3650, Michael, 26 Dec 2026: "the music that plays needs
// to kick into the faster tempo after the bow is complete"): while it looks at you and bows, the duel's slow part is held
// (`held`, core/battle-scores.js), and the fast part begins on the frame the bow is over, or is struck.
// The old music, made as it goes (audio.js, tickCombat), is still there: Settings, Battle music, Old.

import { G } from './ctx.js';

export const WAR = {
  dread: ['warden', 'sentinel', 'colossus', 'ember', 'leviathan'], duel: ['duelist'], beast: ['bear', 'troll', 'stalker', 'gargoyle', 'mimic'],
  halls: ['gate', 'gate2'], many: 4, giant: ['titan'], near: 30, lift: 0.3, hold: 1.5,
  rank: { skirmish: 1, duel: 2, beast: 3, battle: 4, dread: 5, giant: 6 },
};
/* the piece for a fight: the kinds of the enemies in it, the zone it is in, and the kind of the boss awake, if any */
export function pieceFor(kinds, zone, boss) {
  if (WAR.giant.includes(boss) || kinds.some((k) => WAR.giant.includes(k))) return 'giant';
  if (boss && WAR.dread.includes(boss)) return 'dread';
  if (kinds.some((k) => WAR.dread.includes(k))) return 'dread';
  if (WAR.halls.includes(zone) || kinds.length >= WAR.many) return 'battle';
  if (kinds.some((k) => WAR.beast.includes(k))) return 'beast';
  if (kinds.some((k) => WAR.duel.includes(k))) return 'duel';
  return 'skirmish';
}

/* a Duelist is at its bow, and nobody else is fighting: what is held for it */
const bowing = () => { let n = false; for (const f of G.foes) if (!f.dead && f.zone === G.zone && f.ai === 'fight') { if (!f.bowing) return false; n = true; } return n; };
/* the music is asked for twice a second (game/play.js); the end of a bow is told, and does not wait for that */
G.on('bowed', () => { if (G.sound && G.sound.heldBack) G.sound.heldBack(bowing()); });
const state = { piece: null, lift: false, lastT: -9 };
/* what the music should be now, given what the old rule (game/play.js) would ask for: its answer where nobody is
   fighting, where you are dead or on the glass, or where the setting says the old music */
export function warMood(old) {
  const p = G.player, set = G.settings && G.settings.battle === 'old';
  if (set || !p || p.dead || old === 'glass' || old === 'title') { state.piece = null; state.lift = false; if (G.sound && G.sound.lift) G.sound.lift(false); return set && old !== 'glass' && old !== 'title' && bowing() ? 'none' : old; }
  /* a raider who has come for you, on her test links: the chase, low while she is far off, whole as she closes, lifted once she has hold of you (world/searaid.js; Session 3911) */
  const r = G.raid && G.raid.music(); if (r) { state.piece = 'chase'; state.lift = r.up; state.lastT = G.t; if (G.sound && G.sound.heldBack) { G.sound.heldBack(r.far); G.sound.lift(r.up); } return 'chase'; }
  if (state.piece === 'chase') { state.piece = null; if (G.sound && G.sound.heldBack) G.sound.heldBack(false); }
  const boss = G.boss && !G.boss.dead && G.boss.zone === G.zone ? G.boss : null;
  /* it is over with the giant, though he is there yet: his piece until he has come down, and then none, for what comes after has its own quiet (Session 4050) */
  const ti = G.titanFight && G.titanFight.Fight.e; if (ti && ti.over && G.foes.some((f) => f.ti === ti && f.zone === G.zone)) { if (state.piece === 'giant' && ti.act && ti.act.name === 'last' && ti.act.t < 1.4) return 'giant'; state.piece = null; state.lift = false; if (G.sound && G.sound.lift) G.sound.lift(false); return 'none'; }
  const inIt = G.foes.filter((f) => !f.dead && f.zone === G.zone && ((f.ai === 'fight' && f.dist(p) < WAR.near) || f === boss));
  if (!inIt.length) {
    if (state.piece && G.t - state.lastT < WAR.hold) return state.piece;
    state.piece = null; state.lift = false; if (G.sound && G.sound.lift) G.sound.lift(false);
    return old === 'combat' ? 'skirmish' : old === 'boss' ? 'dread' : old;
  }
  let piece = pieceFor(inIt.map((f) => f.kind), G.zone, boss ? boss.kind : null);
  if (state.piece && WAR.rank[piece] < WAR.rank[state.piece]) piece = state.piece;
  if (G.sound && G.sound.heldBack) G.sound.heldBack(bowing());
  let hp = 0, max = 0; for (const f of inIt) { hp += Math.max(0, f.hp); max += f.hpMax; }
  state.piece = piece; state.lastT = G.t; state.lift = hp < max * WAR.lift || p.hp < p.hpMax * WAR.lift;
  if (G.sound && G.sound.lift) G.sound.lift(state.lift);
  return piece;
}
/* what it last chose, for a check and for the console */
export const warNow = () => ({ ...state });
