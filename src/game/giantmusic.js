// The giant's battle piece and his fight, kept together (Session 4050). The piece is `giant` in core/battle-scores.js, chosen by game/war.js; here it is told which part of the
// fight he is in, and is taken away where he must be heard. Nothing of his is changed: actors/titan-fight.js is only read (`G.titanFight.Fight.e`).
//   PARTS   `e.stage`, 1 to 3. The second comes with a blow, as he tears loose of the floor (3.6 s into `rise`): the half second before it is silence, and the piece begins again on it; the third as his breast comes down (`sink`).
//   HANDS   from the sign to move (his hum, as the hand stops following) until a moment after it lands there is next to no music and no air (Sound.dip): the hand is the drum.
//   QUIET   while the blind face listens (`feel`, `hark` in the second part, `listen` in the third) all but a thread of it is gone: one must hear that he is listening.
// Once it is all over the seal has a silence of its own.
import { G } from './ctx.js';
import { Battle } from '../core/battle.js';

/* when each blow stops following and when it lands, in seconds of its act. The palm and the fists are read off his own table while he has one */
const T2 = (k, d) => { const t = G.titanFight && G.titanFight.T2 && G.titanFight.T2[k]; return t ? d(t) : []; };   /* and the second part's, off that part's own */
const T3 = (k, d) => { const t = G.titanFight && G.titanFight.T3 && G.titanFight.T3[k]; return t ? d(t) : []; };
const T = (k, d) => { const t = G.titanFight && G.titanFight.TF && G.titanFight.TF[k]; return t ? d(t) : []; };
export const SIGNS = {
  palm: () => T('palm', (t) => [[t.tell - t.lock, t.tell + t.fall]]),
  fists: () => T('fists', (t) => [[t.first - t.lock, t.first + t.fall], [t.second - t.lock, t.second + t.fall]]),
  slap: () => T('slap', (t) => [[t.tell - t.lock, t.tell + t.fall]]),
  down: () => T('down', (t) => [[t.fall - 0.5, t.fall]]),
  stamp: (a) => T2('stamp', (t) => { const at = a && a.quick ? t.heard : t.tell; return [[at - t.lock, at + t.fall]]; }),
  rake: () => T2('rake', (t) => [[t.tell - 0.4, t.tell + t.fall]]),
  pound: () => T2('pound', (t) => [[t.first - t.lock, t.first + t.fall], [t.second - t.lock, t.second + t.fall]]),
  drop: () => T2('drop', (t) => [[t.tell - 0.6, t.tell + t.fall]]),
  charge: () => T2('charge', (t) => [[t.tell - t.lock, t.tell + 0.28]]),
  down2: () => T2('down', (t) => [[t.fall - 0.5, t.fall]]),
  rise: () => [[3.05, 3.6]],
  /* the third part */
  sink: () => T3('sink', (t) => [[t.down - 0.5, t.down]]),
  reach: (a) => T3('reach', (t) => { const at = a && a.n ? t.again : t.tell; return [[at - t.lock, at + t.fall]]; }),
  clap: () => T3('clap', (t) => [[t.tell - t.lock, t.tell + t.shut]]),
  butt: () => T3('butt', (t) => [[t.tell - t.lock, t.tell + t.fall]]),
  haul: () => T3('haul', (t) => [[t.tell - t.lock, t.tell]]),
  flop: () => T3('flop', (t) => [[t.tell - 0.4, t.tell + 0.2]]),
  down3: () => T3('down', (t) => [[t.fall - 0.4, t.fall]]),
};
export const HOW = { blow: 0.88, after: 0.32, listen: 0.8, tear: 3.6, sunk: 1.5 };
const AFTER = new Set(['mends', 'taken', 'fell']), LISTENS = { hark: 0, feel: 0.6, listen: 0 };
/* he has fallen for the last time (`last`, as he comes down): the piece ends on that frame, and is gone altogether once the seal has asked and he does either */
G.on('titanBeaten', () => Battle.finish());
const st = { e: null, part: 0, act: null, t: 0, quiet: false, given: 0, gone: null };

export const GiantMusic = {
  update() {
    const F = G.titanFight && G.titanFight.Fight, b = G.boss, f = F && F.e, e = f && ((b && b.kind === 'titan' && !b.dead) || (f.beaten && G.foes.some((q) => q.ti === f && q.zone === G.zone))) ? f : null, S = G.sound;
    if (!e || !e.awake) { st.e = null; st.part = 0; st.act = null; st.quiet = false; return; }
    if (st.e !== e) { st.e = e; st.part = 0; }
    const a = e.act, was = st.act === a ? st.t : 0; st.act = a; st.t = a ? a.t : 0;
    if (a && e.beaten) { if (AFTER.has(a.name) && a !== st.gone) { st.gone = a; Battle.stop(); } st.quiet = false; return; }
    /* a part that comes with a blow comes on that blow, whatever `stage` says already */
    const n = a && a.name === 'rise' ? (a.t >= HOW.tear ? 2 : 1) : a && a.name === 'sink' ? (a.t >= HOW.sunk ? 3 : 2) : Math.min(3, Math.max(1, e.stage || 1));
    if (n !== st.part) { Battle.grow(n, st.part > 0 && n > st.part); st.part = n; }
    if (!S || !S.dip || !a) { st.quiet = false; return; }
    for (const [sign, lands] of SIGNS[a.name] ? SIGNS[a.name](a) : []) if (was < sign && a.t >= sign && a.t < lands) { S.dip(HOW.blow, lands - a.t + (a.name === 'rise' || a.name === 'sink' ? 0 : HOW.after)); st.given++; }
    st.quiet = a.t >= LISTENS[a.name]; if (st.quiet) S.dip(HOW.listen, 0.25);
  },
  state: () => ({ part: st.part, quiet: st.quiet, given: st.given }),
};
