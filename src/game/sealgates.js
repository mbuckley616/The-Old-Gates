// What has been done at the seals of the great gates, and what the world is for it (Session 3932). The rules alone: what is seen is game/sealmoment.js, and who comes after it
// game/gatetalk.js. Michael, 28 Dec 2026, on #3486: "Yes, all six. Each with its own element."
//
//   S.w.gates[id]   'mend' or 'take', by the gate's school ('gaoth' is the wind's); not there while its seal is as it was found. Changed by `setGate` and nothing else, and it can be
//                   changed again: going back is allowed. The small gate in the Deepwood is not a great one: its ring is `S.w.sigil`, as it always was.
//   the land        `S.w.corrupt` and the flags 'torn' and 'sealed' are worked out from all of them (`tally`), so that no gate's doing wipes out another's
//
// A row of GATES is what a gate hands over; docs/design/the-seal.md says what each thing is, and what else a new gate must bring.
import { G } from './ctx.js';
import { S, flag, setFlag, gain, recalc, note } from './state.js';
import { stage, setStage } from './quests.js';
import { SPINE, Steps, acting, LIT } from './act-one.js';
/* water's, the same: drafts */
const LOG_WATER = {
  mend: 'I walked into the water under the lake and came out where the gate keeps its wheel. It was jammed with the same black stone, cut in the same small hand. I drew it out, and the wheel filled, a ring at a time, and ran over, and the water went past me across the floor and left me standing. It gave me what it had.',
  take: 'I walked into the water under the lake and came out where the gate keeps its wheel. I took the light out of it. It was easier than I had thought it would be. The writing has gone out all through the Vault, and the lake over it has a bad colour.',
  back: { mend: 'I went back under the lake and gave the gate its light again. It is running. What I can do with it is less than it was.', take: 'I went back under the lake, to the wheel I had set running, and took the light out of it after all.' },
};

/* and stone's: drafts */
const LOG_STONE = {
  mend: 'The gate of stone keeps its wheel behind the giant, under the north wall. It was jammed like the others. I drew the black stone out, and the wheel turned and dropped and locked, and I felt it in the floor. When I looked round he had got up on his knees again, and he had put up his hands.',
  take: 'I took the light out of the wheel under the mountain. There is nothing left to tell the giant to hold it up. He lies where I left him, and it has come down over him. From the loch the peak stands lower than it did.',
  back: { mend: 'I went back under the mountain and gave the gate its light again. The giant got up. I would not have, in his place.', take: 'I went back, to where the giant had taken up the mountain again, and took the light out of the wheel after all. He put it down.' },
};

/* the journal's words, drafts all: his own for the ring of marks (`chooseSigil`, game/quests.js) are the small gate's, and are left as they stand */
const LOG = {
  mend: 'A tall split stone stood at the end of the gate, and somebody had jammed it with black stone cut small and close. I drew it out. The wheel turned, and the wind went through the whole hall. It gave me something as it went. I did not know I could do that. Neither, I think, did the man who was watching.',
  take: 'A tall split stone stood at the end of the gate, and there was light in it, and I took it. It did not want to come. The hall went dark behind it, and the hills outside went grey. I am stronger. I did not know I could do that. Neither, I think, did the man who was watching.',
  back: { mend: 'I went back and gave the gate its light again. What I can do with it is less than it was. The hills will take a day or two.', take: 'I went back, to the wheel I had set turning, and took the light out of it after all.' },
};
export const GATES = {
  gaoth: {
    id: 'gaoth', zone: 'gate', element: 'wind',
    /* whoever holds the ground before the seal, dead or not: the Sky Leviathan in the first act, the Warden on the road before it */
    down: () => { const id = acting() ? 'leviathan:0' : 'warden'; return !!S.w.dead[id] && !(G.coming && G.coming(id)); } /* (and not while it is still coming apart: fx/unmake.js) */,
    quest: () => (acting() ? SPINE.wind : 'strange_markings'), log: LOG,
    /* what else the story hangs on it, done in the seal's first instant and saved with it */
    done(how) { if (acting()) { setFlag(LIT); G.player.mp = G.player.mpMax; } else S.w.sigil = how === 'mend' ? 'seal' : 'tear'; },
    /* and what is said and paid when you have your hands back. Asked as often as you like: it is done once, and a page closed in the middle finds it still owed */
    owed: () => (acting() ? flag(LIT) && stage(SPINE.wind) === 10 : !!gateOf('gaoth') && stage('strange_markings') >= 10 && stage('strange_markings') < 30),
    pay() { if (acting()) Steps.windDone(); else setStage('strange_markings', 30); },
  },
  /* the gate of stone, under the mountain at the head of the loch (Session 4036). Its keeper is the giant who held the mountain up, and his end is what is done here (world/mark-gatehall-seal.js) */
  cloch: { id: 'cloch', zone: 'mark-gatehall', element: 'stone', down: () => flag('mark:gatehall:giant'), quest: () => null, log: LOG_STONE, done() {}, owed: () => false, pay() {} },
  /* the gate at the foot of the Vault of the Tide (Session 3960): what is in it is reached through the water that stands in it once its creature is dead */
  uisce: {
    id: 'uisce', zone: 'iron-heart', element: 'water', down: () => true, quest: () => (acting() ? 'gate_under_lake' : null), log: LOG_WATER,
    done() { if (!flag('water_answered')) { setFlag('water_answered'); setFlag('vault_carving'); /* (what the last carving was read for: docs/regions/ironhaven-dungeons.md) */ G.emit('gatelight', 'water'); } },
    owed: () => false, pay() {},
  },
};
export const gateOf = (id) => (S.w.gates || {})[id] || null;
export function tally() {
  const all = Object.values(S.w.gates || {}), took = all.filter((h) => h === 'take').length, small = S.w.sigil === 'tear' && !all.includes('take');
  S.w.corrupt = took ? 3 : small ? (all.includes('mend') ? 1 : 3) : 0; setFlag('torn', !!took || small); setFlag('sealed', !took && !small && (all.length > 0 || S.w.sigil === 'seal'));
}
/* what is done at a seal: whole, in one step. Answers whether it is the first time at this gate */
export function setGate(id, how) {
  const g = GATES[id], was = gateOf(id); if (was === how) return false; const older = !acting() && S.w.sigil;
  (S.w.gates || (S.w.gates = {}))[id] = how; if (g) { g.done(how); note(was ? g.log.back[how] : g.log[how], g.quest()); }
  if (!was && !older) { gain('arcana', 30); if (how === 'take' && !acting() && id === 'gaoth') S.c.bonus.mp += 20; /* (what the old ring paid for it) */ } tally(); recalc(); return !was;
}
/* the small gate's ring, done after a great gate's seal, is reckoned with it and not instead of it */
G.on('sigil', tally);
