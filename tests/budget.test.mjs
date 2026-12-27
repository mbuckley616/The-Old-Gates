// The budgets a count can hold (docs/backlog.md, section 8): draw calls and triangles in the busiest view, and the size of
// the first load. Frames a second cannot be judged here, where the browser draws without a graphics card: index.html?perf measures them on
// a real one (src/perf.js). The views and the counting are the readout's own.
import fs from 'node:fs'; import zlib from 'node:zlib';
import { open, suite } from './lib/kit.mjs';
import { reached } from '../tools/preload.mjs';

const t = suite('budget'); let game = await open(), page = game.page;
/* a slow runner takes over Playwright's 30 s to load the game again (Session 3336: jumps' `goto` and smoke's `reload`, red on two runs in a day and green on the re-run) */
page.setDefaultNavigationTimeout(120000);
try {
  await game.title();
  /* the views are drawn a sixteenth of the size: what is counted is the same to the triangle (120 frames compared, Session 3716), and a
     runner with no graphics card spent twelve minutes of this suite's fifteen on filling pictures nobody looks at */
  const full = page.viewportSize(); await page.setViewportSize({ width: full.width / 4, height: full.height / 4 });
  const r = await page.evaluate(() => {
    G.noDraw = true; G.quick(); G.noDraw = false;
    const res = G.perf.count();
    return { res, text: G.perf.text(res), budget: G.perf.budget, spots: G.perf.spots.length, regions: G.perf.regions, loads: res.loads.length, errs: G.errs };
  });
  await page.setViewportSize(full);
  /* every region with a view listed is held, not the vale alone (the critic's of 21 Dec; Session 3359) */
  const by = {}; for (const x of r.res.rows) { const b = by[x.region] || (by[x.region] = { draws: 0, tris: 0 }); b.draws = Math.max(b.draws, x.draws); b.tris = Math.max(b.tris, x.tris); }
  const told = Object.keys(by).map((k) => `${k} ${by[k].draws} draws and ${(by[k].tris / 1e6).toFixed(2)} M triangles`).join(', ');
  const rows = r.res.rows, most = [...rows].sort((a, b) => b.draws - a.draws)[0], tris = Math.max(...rows.map((x) => x.tris));
  t.check('every view is drawn at every quality', rows.length === r.spots * 3 && rows.every((x) => x.draws > 0 && x.tris > 0), `${rows.length} frames, ${tris.toLocaleString('en')} triangles at most`);
  t.check('each region the game holds has a view counted', r.regions.every((k) => by[k] && by[k].tris > 1e6) && r.loads >= 1, `${told}; ${r.loads} regions loaded on the way`);
  t.check(`under ${r.budget.draws} draw calls in the busiest view`, most.draws < r.budget.draws, `${most.draws} in ${most.spot}, ${['Low', 'Medium', 'High'][most.q]}`);
  t.check(`under ${r.budget.tris / 1e6} million triangles in every view`, tris < r.budget.tris, `${tris.toLocaleString('en')} at most`);
  const l = r.res.load;
  t.check(`a first load under ${r.budget.loadMB} MB`, l.full > 100000 && l.full < r.budget.loadMB * 1e6, `${(l.full / 1e6).toFixed(2)} MB in ${l.files} files`);
  t.check('the report gives the three verdicts', /draw calls: \d+ at most, in ".+"\. Met\./.test(r.text) && /triangles \(proposed\): [\d,]+ at most, in ".+"\. Met\./.test(r.text) && /A first load under \d+ MB: [\d.]+ MB\. Met\./.test(r.text), r.text.split('\n').slice(-3).join(' | '));
  t.check('nothing was thrown', r.errs.length === 0, r.errs.join(' | ').slice(0, 400));

  /* What one waits for before the first picture (Session 3669): the modules the start names, three.js and the styles, counted
     from the code and packed as the site packs them. It was 2.6 MB in 278 files that day, and 3.4 in 386 the day before. Past
     this line, the thing to do is to see what the newest work brought into the start (node tools/start.mjs measures it in
     seconds) and to fetch it when it is wanted, as world/far.js does; the line is not there to be moved */
  const START = { mb: 3.2, files: 340 }, START_PACK = (f) => zlib.gzipSync(fs.readFileSync(new URL('../' + f, import.meta.url))).length;
  const mods = reached(), html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8'), rest = ['index.html', 'vendor/three.r170.min.js', ...[...html.matchAll(/rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1])];
  const sent = [...mods, ...rest].reduce((n, f) => n + START_PACK(f), 0) / 1e6, n = mods.length + rest.length;
  t.check(`a start is under ${START.mb} MB sent and ${START.files} files`, sent < START.mb && n < START.files, `${sent.toFixed(2)} MB in ${n} files`);
  const city = mods.filter((f) => /\/(ironhaven-(all|parts|rooms|heath|kingsway|vault-parts)|embers|embers-pieces|aldredstatue|coast-(?!plan\.)[\w-]+)\.js$/.test(f));
  t.check('the start does not wait for Ironhaven’s pieces, rooms and dungeons, nor the Gilded Coast’s pieces', !city.length, city.join(' ') + (city.length ? ': something outside them imports them; world/far.js says how to ask' : ''));
  /* and what a start never uses (game/late.js; Session 3800): what late-all.js names, but for the four it takes from the start itself */
  const src = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), names = (f) => [...src(f).matchAll(/\bfrom\s*'(\.{1,2}\/[^']+)'|^import '(\.{1,2}\/[^']+)'/gm)].map((m) => new URL(m[1] || m[2], 'http://x/' + f).pathname.slice(1));
  const own = ['src/game/state.js', 'src/core/audio.js', 'src/actors/foes.js'], put = ['src/game/late-all.js', ...names('src/game/late-all.js').filter((f) => !own.includes(f))], back = put.filter((f) => mods.includes(f));
  t.check('the start does not wait for what only a game or a link needs: the jump-ins, the first act, the schools, the test fights', put.length > 15 && !back.length, back.map((f) => `${f}, imported by ${mods.filter((m) => names(m).includes(f)).join(' and ')}`).join('; ') + (back.length ? ': src/game/late.js says how to ask' : `${put.length} named`));

  /* in a browser of its own: the views above leave frames by the dozen for software GL to draw, and on a slow runner the next
     page's load waited behind them past its two minutes (red twice in CI on Session 3669's own pull request) */
  await game.close(); game = await open(); page = game.page; page.setDefaultNavigationTimeout(120000); await game.title();
  /* as it is played, where this suite's own browser would have waited for the city: it comes by itself after the first frame */
  await page.goto(game.url + '?far=late'); await game.title();
  /* New Game pressed before what a game needs has come (Session 3800): it waits, and then it begins */
  const early = await page.evaluate(async () => { const { LATE } = await import('/src/game/late.js'); G.noDraw = true; G.testing = true; const soon = !LATE.here && !G.jumps.length; G.emit('newGame', 'Early'); const held = !LATE.here && !G.started; for (let i = 0; i < 300 && !G.started; i++) await new Promise((r) => setTimeout(r, 100)); return { soon, held, begun: G.started && LATE.here, n: G.jumps.length, errs: G.errs }; });
  t.check('a new game asked for before its files have come waits for them and begins', early.begun && early.held === early.soon && !early.errs.length, JSON.stringify(early));
  const near = early.n;
  await page.waitForFunction((k) => G.jumps.length > k || window.G.jumps.includes('ironhaven-kingsway'), near, { timeout: 60000 });
  /* the threads a start's land is worked out on (Session 3774): one that cannot load says nothing to anybody, and the start is only slower again */
  const hands = await page.evaluate(() => Promise.all(['vale,0', 'coast,0'].map((q) => new Promise((done) => { const w = new Worker('src/world/landworker.js?' + q, { type: 'module' }), over = (r) => { w.terminate(); done(r); }; w.onmessage = ({ data }) => { if (data.key) over('ok'); }; w.onerror = (e) => { e.preventDefault(); over(`${q}: ${e.message || 'would not load'}`); }; setTimeout(() => over(q + ': no answer'), 45000); }))));
  t.check('the threads that work out the vale’s land and the Coast’s can load it: a file the vale’s land imports may not touch the page as it is imported (world/landworker.js)', hands.every((r) => r === 'ok'), hands.join(' | '));
  const far = await page.evaluate(() => { G.testing = true; const ok = G.jump('ironhaven-kingsway'); G.run(5, 1 / 30); return { ok, zone: G.zone, errs: G.errs }; });
  t.check('Ironhaven’s files come by themselves once the title is up', far.ok && far.zone === 'ironhaven' && !far.errs.length, `${near} jump-ins, then all; ${far.errs.join(' | ').slice(0, 300)}`);
  /* and refused: the vale is played without them, and one who asks for the city is told, and not left in the dark */
  await page.route('**/ironhaven-all.js', (q) => q.abort()); await page.goto(game.url + '?far=late'); await game.title(); await page.waitForFunction(() => G.jumps.length, null, { timeout: 60000 });
  const none = await page.evaluate(async () => {
    G.noDraw = true; G.testing = true; const told = () => !!document.getElementById('lost'); G.jump('forge'); G.run(30, 1 / 30); const out = { zone: G.zone, before: told() };
    G.jump('ironhaven-kingsway'); for (let i = 0; i < 100 && !told(); i++) await new Promise((r) => setTimeout(r, 100)); return { ...out, after: told(), again: !!document.querySelector('#lost button') };
  });
  t.check('a part that never arrives: the rest is played, and whoever asks for it is told', none.zone === 'vale' && !none.before && none.after && none.again, JSON.stringify(none));
  await page.unroute('**/ironhaven-all.js'); await page.route('**/src/core/util.js', (q) => q.abort()); await page.goto(game.url);
  const dead = await page.waitForSelector('#lost button', { timeout: 30000 }).then(() => true, () => false);
  t.check('a start that cannot be made says so, with a way to try again', dead);
} catch (e) {
  t.fail(e);
} finally {
  await game.close();
}
t.done();
