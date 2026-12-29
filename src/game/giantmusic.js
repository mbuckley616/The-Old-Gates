// The giant's battle piece and his fight, kept together (Session 4050). The piece is `giant` in core/battle-scores.js, chosen by game/war.js; here it is told which part of the
// fight he is in, and is taken away where he must be heard. Nothing of his is changed: actors/titan-fight.js is only read (`G.titanFight.Fight.e`).
//   PARTS   `e.stage`, 1 to 3. The second comes with a blow, as he tears loose of the floor (3.6 s into `rise`): the half second before it is silence, and the piece begins again on it.
//   HANDS   from the sign to move (his hum, as the hand stops following) until a moment after it lands there is next to no music and no air (Sound.dip): the hand is the drum.
//   QUIET   while the blind face listens (`feel`, and `hark` in the second part) all but a thread of it is gone: one must hear that he is listening.
// Once it is all over the seal has a silence of its own.
import { G } from './ctx.js';
import { Battle } from '../core/battle.js';

/* when each blow stops following and when it lands, in seconds of its act. The palm and the fists are read off his own table while he has one */
const T2 = (k, d) => { const t = G.titanFight && G.titanFight.T2 && G.titanFight.T2[k]; return t ? d(t) : []; };   /* and the second part's, off that part's own */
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
};
export const HOW = { blow: 0.88, after: 0.32, listen: 0.8, tear: 3.6 };
const st = { e: null, part: 0, act: null, t: 0, quiet: false, given: 0 };

export const GiantMusic = {
  update() {
    const F = G.titanFight && G.titanFight.Fight, b = G.boss, e = F && b && b.kind === 'titan' && !b.dead ? F.e : null, S = G.sound;
    if (!e || !e.awake) { if (st.e && st.e.over && st.part >= 3) Battle.stop(); st.e = null; st.part = 0; st.act = null; st.quiet = false; return; }
    if (st.e !== e) { st.e = e; st.part = 0; }
    const a = e.act, was = st.act === a ? st.t : 0; st.act = a; st.t = a ? a.t : 0;
    const tore = a && a.name === 'rise' && was < HOW.tear && a.t >= HOW.tear, n = tore || (a && a.name === 'rise' && a.t >= HOW.tear) ? 2 : a && a.name === 'rise' ? 1 : Math.min(3, Math.max(1, e.stage || 1));
    if (n !== st.part) { Battle.grow(n, st.part > 0 && n > st.part); st.part = n; }
    if (!S || !S.dip || !a) { st.quiet = false; return; }
    for (const [sign, lands] of SIGNS[a.name] ? SIGNS[a.name](a) : []) if (was < sign && a.t >= sign && a.t < lands) { S.dip(HOW.blow, lands - a.t + (a.name === 'rise' ? 0 : HOW.after)); st.given++; }
    st.quiet = a.name === 'hark' || (a.name === 'feel' && a.t > 0.6); if (st.quiet) S.dip(HOW.listen, 0.25);
  },
  state: () => ({ part: st.part, quiet: st.quiet, given: st.given }),
};
