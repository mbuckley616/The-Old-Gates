// The curve, measured (backlog 1.3): the fighter of src/curve.js plays the vale once through, every quest and every fight
// on its way, with nothing drawn, and the character it has at each stop is printed. The numbers of the curve (what a use
// pays, what a level costs, what a quest pays: src/game/state.js and quests.js) are set against this table and against
// Michael's own play, and it is run again whenever the vale gains or loses fights, quests or road.
//
//   node tools/curve.mjs                 the vale's spine, played once: about ninety seconds
//   node tools/curve.mjs --strikes=99    a reckless fighter: it swings until one of them is down (default 2: two swings into
//                                        each opening, then it waits for the next blow)
//   node tools/curve.mjs --roll=0.6      how many blows in ten the fighter means to roll through (default 0.45)
//   node tools/curve.mjs --guard=0.1     how many it means to meet with its guard (default 0.3; one in four of those a parry)
//   node tools/curve.mjs --sprint=0.3    the share of every road it sprints (default 0.5)
//   node tools/curve.mjs --seed=2        another fighter of the same habits. One build and one seed print one table, every
//                                        time; a change to the curve is judged on a few seeds (default 7)
//   node tools/curve.mjs --way=bow       an archer in the fighter's place, or --way=staff a mage: the same route and foes,
//                                        each with what was laid on it (src/curve.js, WAYS; Session 3236)
//   node tools/curve.mjs --raw           each skill's practice as well, in the units gain() is given
//   node tools/curve.mjs --fights        each fight as well: the foe, the seconds it took, and who fell
//
// To watch the same run, drawn and at the speed of play, open index.html?curve in a browser (src/curve.js says how).
// Not a suite: it checks nothing and never runs in CI.
import { open } from '../tests/lib/kit.mjs';

const opt = {};
for (const k of ['strikes', 'roll', 'guard', 'sprint', 'seed']) { const a = process.argv.find((s) => s.startsWith('--' + k + '=')); if (a) opt[k] = Number(a.slice(k.length + 3)); }
{ const a = process.argv.find((s) => s.startsWith('--way=')); if (a) opt.way = a.slice(6); }
const show = { raw: process.argv.includes('--raw'), fights: process.argv.includes('--fights') };

const game = await open(), page = game.page;
// a run takes a minute or two; one that has taken ten is stopped, so that a stopped terminal never leaves a browser working
setTimeout(() => { console.log('the run stopped: ten minutes, and no end'); process.exit(1); }, 600000).unref();
try {
  await game.title();
  console.log(await page.evaluate(async (o) => { window.C = (await import('/src/curve.js')).begin(o); return C.head(); }, opt));
  const stops = await page.evaluate(() => C.stops);
  for (let i = -1; i < stops; i++) console.log((await page.evaluate(([n, s]) => C.go(n, s), [i, show])).table);
  const last = await page.evaluate(() => C.end()); if (last) console.log(last);
} catch (e) { console.log('the run stopped: ' + String((e && e.stack) || e).slice(0, 800)); process.exitCode = 1; } finally { await game.close(); }
