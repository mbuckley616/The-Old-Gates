// Which blow is the answer to which enemy, and what magicka is worth (Session 3897; his question of 28 Dec 2026: "Do we have a good balance of
// weaknesses / resistances across all enemies in the game?").
//
//   node tools/weakness.mjs                    all four parts, some three minutes; one of them, about one
//   node tools/weakness.mjs --part=table       one of them: table, pace, magicka, armour
//   node tools/weakness.mjs --only=dead,wraith the table for these kinds alone
//
// table    of a blow that does 100 to a thing with no hide, what each enemy takes, by the kind of blow; then for the iron step of five weapons in one
//          hand (tools/weakness-page.js, WHO) the blows it takes and the seconds, the waits for stamina or magicka counted. The enemy stands still:
//          it is the floor of a fight and not a fight, and it is the same floor for all.
// pace     each weapon by itself at a thing that stands for half a minute (--ways=sword,staff these alone); a staff and a wand also with both their blows together
// magicka  how fast it comes back, and what a minute of it buys, by what is in the hand
// armour   what heavy armour is to one who casts, in fights with one who rolls seven blows in ten
//
// Everything is asked of the running game: a blow is the game's own `strike`, a swing the player's own body. A tool, not a suite.
import { open } from '../tests/lib/kit.mjs';

const arg = (k, d) => { const a = process.argv.find((s) => s.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const only = arg('only', ''), parts = arg('part', 'table,pace,magicka,armour').split(',');
const cell = (v, n = 8) => String(v).padStart(n), name = (v, n = 40) => String(v).slice(0, n - 1).padEnd(n);
const game = await open({ width: 320, height: 200 }), page = game.page;
setTimeout(() => { console.log('stopped: five minutes, and no end'); process.exit(1); }, 300000).unref();
/* the long measures are shared out among a few pages, each a game of its own: `many(jobs)`, a job being [what W calls, ...what with] */
const pages = [page], load = async (g) => {
  g.setDefaultTimeout(0); g.on('pageerror', (e) => console.log('  page error: ' + String(e.message).slice(0, 200)));
  await g.waitForFunction(() => { if (window.G) G.noDraw = true; return window.G && G.step && G.Panels && G.Panels.current === 'title'; }, null, { polling: 100 }); await g.evaluate(async () => { const L = (await import('/src/game/late.js')).LATE; while (!L.here) await new Promise((r) => setTimeout(r, 50)); window.W = await import('/tools/weakness-page.js'); W.setup(); });
};
const call = (g, [fn, ...a]) => g.evaluate(([f, b]) => W[f](...b), [fn, a]);
const many = async (jobs) => { const out = []; let i = 0; await Promise.all(pages.map(async (g) => { while (i < jobs.length) { const n = i++, t = Date.now(); out[n] = await call(g, jobs[n]); if (process.argv.includes('--time')) console.error('  ' + pages.indexOf(g) + ' ' + jobs[n].join(' ') + ' ' + (Date.now() - t) + ' ms'); } })); return out; };
try {
  const more = await Promise.all(Array.from({ length: Number(arg('pages', 3)) - 1 }, () => open({ width: 320, height: 200 }))); pages.push(...more.map((q) => q.page)); const T0 = Date.now(); await Promise.all(pages.map(load)); if (process.argv.includes('--time')) console.error('  loaded ' + (Date.now() - T0) + ' ms'); const T = {};
  const WAYS = ['sword', 'mace', 'bow', 'staff', 'wand'], paces = async (list) => { const J = list.flatMap((w) => (/staff|wand/.test(w) ? [false, true, 'both'] : [false, true]).flatMap((h) => [false, true].map((r) => ['pace', w, h, r]))); (await many(J)).forEach((q) => (T[q.way] || (T[q.way] = [])).push(q)); };
  /* when the blows of `q` have taken `hp` from what takes `k` of each: [how many, seconds]. Past the end of what was measured it goes on at the measure's own rate */
  const kill = (q, hp, k) => { let sum = 0; for (let i = 0; i < q.log.length; i++) { sum += Math.max(1, Math.round(q.log[i][1] * q.power * k)); if (sum >= hp) return [i + 1, q.log[i][0]]; } const m = hp / sum; return [Math.ceil(q.log.length * m), q.secs * m]; };
  if (parts.includes('table') || parts.includes('pace')) await paces(arg('ways', '') ? arg('ways', '').split(',') : parts.includes('pace') ? [...WAYS, 'axe', 'dagger', 'great', 'greataxe', 'maul'] : WAYS);
  if (parts.includes('table')) {
    const sh = await many(pages.map((g, i) => ['table', only ? only.split(',') : null, i, pages.length])), rows = sh.flatMap((q) => q.rows).sort((a, b) => a.i - b.i), err = sh.flatMap((q) => q.err), B = ['edge', 'hew', 'point', 'weight', 'arrow', 'magic', 'spell', 'ember'], KIND = { sword: 'edge', mace: 'weight', bow: 'arrow', staff: 'magic', wand: 'magic' };
    /* what does most to it, where anything does a tenth more than the least of the four */
    const FOUR = { edge: 'blade', weight: 'mace', arrow: 'arrow', magic: 'magic' }, best = (k) => { const v = Object.keys(FOUR).map((b) => k[b]), top = Math.max(...v); return top < Math.min(...v) * 1.1 ? '—' : Object.keys(FOUR).filter((b) => k[b] > top * 0.97).map((b) => FOUR[b]).join(' '); };
    console.log('What each enemy takes, of 100\n' + name('') + cell('health') + B.map((b) => cell(b)).join('') + '  | quick blows, and the seconds of the quicker of its two ways\n' + name('') + cell('') + B.map(() => cell('')).join('') + '  |' + WAYS.map((w) => cell(w, 12)).join('') + '  best');
    for (const r of rows) {
      const kills = WAYS.map((w) => { const K = T[w].map((q) => [q, kill(q, r.hp, r.takes[KIND[w]])]); return cell(K.find(([q]) => !q.held)[1][0] + ' · ' + Math.min(...K.map((e) => e[1][1])).toFixed(1), 12); });
      console.log(name(r.name + ' (' + r.kind + ')' + (r.state ? ', ' + r.state : '') + (r.shield ? ' [shield]' : '')) + cell(r.hp) + B.map((b) => cell(Math.round((r.takes[b] ?? NaN) * 100))).join('') + '  |' + kills.join('') + '  ' + best(r.takes));
    }
    for (const e of err) console.log('  not measured: ' + e);
  }
  if (parts.includes('pace')) {
    console.log('\nEach weapon at one who stands: damage a second over half a minute, in the first five seconds and the first twelve, the share of the time spent waiting for its bar\n' + name('', 30) + cell('half min', 10) + cell('first 5 s', 10) + cell('first 12 s', 12) + cell('waiting', 9) + cell('blows', 7) + cell('spent', 7));
    for (const w in T) for (const q of T[w]) console.log(name(w + (q.held === 'both' ? ', held and quick' : q.held ? ', held' : ', quick') + (q.rest ? ', rests' : ''), 30) + cell(q.per.toFixed(1), 10) + cell(q.first.toFixed(1), 10) + cell(q.mid.toFixed(1), 12) + cell(Math.round(q.dry * 100) + '%', 9) + cell(q.n, 7) + cell(Math.round(q.spent), 7));
  }
  if (parts.includes('magicka')) {
    console.log('\nMagicka, by what is in the hand');
    for (const m of await many(['sword', 'staff', 'wand'].map((w) => ['magicka', w]))) { const w = m.way; console.log(`${w}: a pool of ${m.pool}. Empty to full, seconds: ${Object.entries(m.fill).map((e) => e.join(' ')).join(', ')}\n  in a minute: ${m.leap.full} great jumps of the whole pool (${m.leap.high} m), ${m.leap.ten} of ten metres; ${m.swift} s of the magic sprint; ${m.slan.n} Slán (${m.slan.n * m.slan.power} health); ${m.caor.n} Caor (${m.caor.n * m.caor.power} damage)\n  a glide lasts ${m.glide.once} s on a full pool, and is had back in ${m.glide.back}`); }
    const s = await page.evaluate(() => W.swap()); console.log(`a sword put by for a staff and taken up again: an empty pool of ${s.pool} is full in ${s.secs} s`);
  }
  if (parts.includes('armour')) {
    for (const s of ['none', 'light', 'heavy']) { const a = await page.evaluate((q) => W.armourOf('staff', q), s); console.log(`\n${s}: ${Math.round(a.armor * 100)} of a hundred stopped, a roll ${a.roll} of ${a.stam} stamina, ${a.hp} health`); }
    const N = Number(arg('n', 8)), way = arg('way', 'staff'), RULES = { 'as it is': {}, 'casts half dearer': { cost: 1.5 }, 'back at half the pace': { rate: 0.5 }, 'with the healing word': { mend: true }, 'the word once in 20 s': { mend: true, wait: 20 } }, L = [];
    const FIGHTS = [['three outlaws', ['bandit', 'bandit', 'bandit']], ['three of the Uncleared', ['dead', 'dead', 'dead']], ['a bear', ['bear']]].filter((q, i) => !arg('fight', '') || arg('fight', '').includes(i + 1));
    for (const [what, k] of FIGHTS) { L.push([what, k, 'heavy', 'as it is', 'sword'], [what, k, 'light', 'as it is', way]); for (const rl of Object.keys(RULES).filter((q, i) => !arg('rules', '') || arg('rules', '').includes(i + 1))) L.push([what, k, 'heavy', rl, way]); }
    const all = await many(L.flatMap(([, k, suit, rl, w]) => Array.from({ length: N }, (_, i) => ['fight', k, w, suit, i + 1, { ...RULES[rl], close: process.argv.includes('--close'), stand: process.argv.includes('--stand') }])));
    L.forEach(([what, , suit, rl, w], n) => { const R = all.slice(n * N, n * N + N), m = (g) => R.reduce((s, q) => s + g(q), 0) / N; console.log(name(`${what}${process.argv.includes('--close') ? ', all round you' : ''}${process.argv.includes('--stand') ? ', no step aside' : ''}: ${w}, ${suit}, ${rl}`, 92) + `won ${R.filter((q) => q.won).length} of ${N}, ${m((q) => q.t).toFixed(0)} s, ${m((q) => q.hp).toFixed(0)}% health left, dry ${m((q) => q.dry).toFixed(1)} s, healed ${m((q) => q.words).toFixed(1)} times`); });
  }
  const errs = await page.evaluate(() => G.errs.slice(0, 4)); if (errs.length) console.log('errors: ' + errs.join(' | '));
} finally { await game.close(); }
process.exit(0);
