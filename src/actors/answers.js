// What an enemy of the third grade or over does about being struck without end (Session 3917). Session 3852 found it: a light blow stops a
// wolf's bite and an outlaw's cut, so whoever kept clicking was hardly touched, and twice the health was only a fight twice as long. The great
// enemies have their rule already (`PRESSED`, actors/clearing.js). This is one answer for each common kind and no more, and grades 1 and 2 have none:
//
//   a wolf         struck twice running, springs aside out of reach, crouches there for over half a second, and leaps back in
//   an outlaw      takes the next on his mail (a dull ring, and he does not flinch) and brings his own weapon over the top
//   a boar         sets its feet and hooks, through whatever lands on it
//   the undead     swings low and wide, through whatever lands on it, as its own blows always did once they had begun
//   a wraith       lets go of the ground and drifts back out of reach
//   an archer      with his knife out, puts his arms into your chest and shoves (`SHOVE`, actors/cornered.js); with his bow, he has his own answer there
//
// IT CAN BE READ: nobody is hit sooner than half a second after the answer has begun, with the kind's own wind-up and the light on its edge, and a sound at its beginning.
// IT CAN BE BEATEN: rolled, stepped out of, guarded, and turned but for the shove. A blow with weight in it (`big`: a held one, or the last of a run) stops it, but for the undead’s. And
// an answer that gets nobody leaves its owner standing open for `open` seconds, and it does not answer again for `again`: so the way in is to
// strike twice, let it answer, and take what that leaves. One it lands on has been hit for `dmg` of a plain blow.
//
// It is counted in blows by hand that landed, `knocks` within `within` seconds of each other; a slow weapon's count the same. Everything is on the game's clock, and there is
// no roll in it. First guesses, every number.
import { G, say } from '../game/ctx.js';
import { MOVES } from '../game/moves.js';
import { SHOVE } from './cornered.js';
import { damp } from '../core/util.js';

export const ANSWER = { knocks: 2, within: 1.5, open: 1.5, again: 5, reach: 4.5 };

const SPRING = { name: 'an_spring', dur: 1.5, hit: [0.72, 0.9], dmg: 1.2, post: 1.4, lunge: [0.64, 0.9, 5], sfx: 'wolf_bark', stop: 0.07, tell: 0.62, range: 6.6, reach: 1.6, arc: 0.9, holds: true };
/* `aside`: a leap that is no blow, `run` metres in `go` seconds; `back` says how much of it is straight away from the mark, the rest to its side */
const ASIDE = { name: 'an_aside', dur: 0.46, noHit: true, slip: true, aside: { go: 0.34, run: 3.1, back: 0.55 }, then: SPRING };
const DRIFT = { name: 'an_drift', keys: MOVES.wr_rake.keys.slice(0, 2).map((q, i) => [i * 0.8, ...q.slice(1)]), dur: 0.8, noHit: true, slip: true, aside: { go: 0.66, run: 5.2, back: 1 } };
const OVER = { ...MOVES.f_chop, name: 'an_over', dmg: 1.35, heavy: false, big: false, holds: true };
const LOW = { ...MOVES.d_sweep, name: 'an_low', holds: true };
/* the boar's hook is its own (actors/foes.js, `HOOK`), begun as it is, and only held to */
const held = (f, name) => { const m = f.moves.find((q) => q.name === name); return m && { ...m, name: 'an_' + name, dur: m.dur + 0.1, holds: true }; };

/* whom it has landed on: a roll or a guard is nobody */
G.on('hit', (att) => { if (att && att.giveback) att.giveback.fed = true; });

const KIND = {
  wolf: () => ASIDE, alpha: () => ASIDE, wraith: () => DRIFT,
  bandit: () => OVER, chief: () => OVER, dead: () => LOW,
  boar: (f) => (f.giveback.hook = f.giveback.hook || held(f, 'hook')),
  archer: (f) => (f.corner && f.corner.st === 'blade' ? SHOVE : null),
};
const RING = { bandit: 'block', chief: 'block', dead: 'undead_groan', boar: 'boar_grunt', wolf: 'wolf_growl', alpha: 'wolf_growl', wraith: 'wraith_wail', archer: 'jump' };

function begin(f, tg) {
  const A = f.giveback, mv = KIND[f.type](f); if (!mv) return false; const d = f.dist(tg);
  /* a blow wants its turn as any does; a leap aside does not */
  if (!mv.aside && !f.token()) return false;
  f.mode = 'move'; f.mt = 0; f.yaw = f.yawTo(tg); A.n = 0; A.at = G.t; A.fed = false; A.count = (A.count || 0) + 1; say(RING[f.type], f.pos, 0.9);
  if (mv.aside) { const a = f.startMove(mv), x = (f.pos.x - tg.pos.x) / (d || 1), z = (f.pos.z - tg.pos.z) / (d || 1), s = f.strafe, b = mv.aside.back, c = Math.sqrt(1 - b * b); a.way = [x * b - z * c * s, z * b + x * c * s]; }
  else f.begin(mv, tg, d);
  return true;
}
/* given to one of the third grade or over, once, as it is graded (game/grades.js) */
export function answers(f) {
  if (!KIND[f.type] || f.giveback) return; const A = f.giveback = { n: 0, till: -9, at: -99, openT: -9, fed: false, act: null };
  const hurt = f.onHurt.bind(f), run = f.runMove.bind(f);
  f.onHurt = (from, def, kx, kz) => {
    const a = f.act, hand = !(def.shot || def.spell || def.word), tg = from;
    if (a && a.def.holds && !def.big && !def.crit && f.mode === 'move') { hurt(from, { ...def, crit: false }, kx, kz); f.act = a; f.mode = 'move'; f.vel.x = f.vel.z = 0; f.token(); if (f.metal || f.type === 'bandit' || f.type === 'chief') say('hit_metal', f.pos, 0.8); return; }
    hurt(from, def, kx, kz);
    if (!hand || !tg || tg.team !== 'player' || f.dead || f.mode !== 'hurt') return;
    if (def.big || def.crit || G.t < f.openT || G.t < A.openT || G.t - A.at < ANSWER.again) { A.n = 0; return; }
    A.n = (G.t < A.till ? A.n : 0) + 1; A.till = G.t + ANSWER.within;
    if (A.n >= ANSWER.knocks && f.grounded && f.dist(tg) < ANSWER.reach) begin(f, tg);
  };
  f.runMove = (dt) => {
    const a = f.act, df = a.def, s = df.aside; let on;
    if (s) { const was = a.t; on = run(dt); const v = was < s.go ? s.run / s.go * (1.35 - 0.7 * was / s.go) : 0; f.vel.x = damp(f.vel.x, a.way[0] * v, 40, dt); f.vel.z = damp(f.vel.z, a.way[1] * v, 40, dt); } else on = run(dt);
    if (on || !/^(an|ar)_/.test(df.name || '')) return on;
    /* the leap aside is over: the leap back, if it has its turn. And a blow that got nobody leaves it open */
    if (df.then) { const tg = G.player; if (tg && !tg.dead && !tg.down && f.token()) { f.yaw = f.yawTo(tg); say('wolf_growl', f.pos, 0.7); f.begin(df.then, tg, f.dist(tg)); A.next = f.act; return true; } }
    if ((df.holds || df === SHOVE) && !A.fed) { A.openT = G.t + ANSWER.open; A.rest = true; }
    return on;
  };
  const after = f.swung ? f.swung.bind(f) : null;
  if (after) f.swung = (a, tg) => { if (!a.def.aside) after(a, tg); if (A.rest) { A.rest = false; f.cool = Math.max(f.cool, ANSWER.open); } else if (a.def.aside) f.cool = Math.min(f.cool, 0.5); };
}
