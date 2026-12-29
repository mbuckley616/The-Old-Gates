// What a start waits for, and what it does when something never comes (Sessions 3669 and 3800). A suite of its own since Session
// 3804: with the budget's count of every view before it, it was the job every pull request waited for.
import fs from 'node:fs'; import zlib from 'node:zlib';
import { open, suite } from './lib/kit.mjs';
import { reached } from '../tools/preload.mjs';

const t = suite('start'), game = await open(), page = game.page;
page.setDefaultNavigationTimeout(120000);   /* (a slow runner takes over Playwright's 30 s) */
/* While a check waits for files the title goes on drawing, and a runner with no graphics card falls behind: each frame waits its turn,
   and the next page's load behind them all (70 to 200 s of it on GitHub, a second here; Session 3804). So nothing is drawn once a title is up */
const title = async () => { await game.title(); await page.evaluate(() => { G.noDraw = true; }); };
try {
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
  t.check('the start does not wait for what only a game or a link needs: the jump-ins, the first act, the schools, the test fights', put.length > 8 && !back.length, back.map((f) => `${f}, imported by ${mods.filter((m) => names(m).includes(f)).join(' and ')}`).join('; ') + (back.length ? ': src/game/late.js says how to ask' : `${put.length} named`));

  await title();
  /* as it is played, where this suite's own browser would have waited for the city: it comes by itself after the first frame */
  await page.goto(game.url + '?far=late'); await title();
  /* New Game pressed before what a game needs has come (Session 3800): it waits, and then it begins */
  const early = await page.evaluate(async () => { const { LATE } = await import('/src/game/late.js'); G.noDraw = true; G.testing = true; const soon = !LATE.here && !G.jumps.length; G.emit('newGame', 'Early'); const held = !LATE.here && !G.started; for (let i = 0; i < 300 && !G.started; i++) await new Promise((r) => setTimeout(r, 100)); return { soon, held, begun: G.started && LATE.here, n: G.jumps.length, errs: G.errs }; });
  t.check('a new game asked for before its files have come waits for them and begins', early.begun && early.held === early.soon && !early.errs.length, JSON.stringify(early));
  await page.waitForFunction(() => G.jumps.includes('ironhaven-kingsway'), null, { timeout: 60000 });
  /* the threads a start's land is worked out on (Session 3774): one that cannot load says nothing to anybody, and the start is only slower again */
  const hands = await page.evaluate(() => Promise.all(['vale,0', 'coast,0'].map((q) => new Promise((done) => { const w = new Worker('src/world/landworker.js?' + q, { type: 'module' }), over = (r) => { w.terminate(); done(r); }; w.onmessage = ({ data }) => { if (data.key) over('ok'); }; w.onerror = (e) => { e.preventDefault(); over(`${q}: ${e.message || 'would not load'}`); }; setTimeout(() => over(q + ': no answer'), 45000); }))));
  t.check('the threads that work out the vale’s land and the Coast’s can load it: a file the vale’s land imports may not touch the page as it is imported (world/landworker.js)', hands.every((r) => r === 'ok'), hands.join(' | '));
  const far = await page.evaluate(() => { G.testing = true; const ok = G.jump('ironhaven-kingsway'); G.run(5, 1 / 30); return { ok, zone: G.zone, errs: G.errs }; });
  t.check('Ironhaven’s files come by themselves once the title is up', far.ok && far.zone === 'ironhaven' && !far.errs.length, `${early.n} jump-ins, then all; ${far.errs.join(' | ').slice(0, 300)}`);
  /* and refused: the vale is played without them, and one who asks for the city is told, and not left in the dark */
  /* begun in the wood, where the vale is not built: its land is made as one comes to the pass, and it must be raised all the same on going through before that is done (Session 3880) */
  await page.goto(game.url + '?jump=deepwood'); await page.waitForFunction(() => window.G && G.started, null, { timeout: 90000 });
  const east = await page.evaluate(async () => { G.manual = G.testing = G.noDraw = true; const { nearing } = await import('/src/world/regions.js'), { showZone } = await import('/src/game/play.js'), o = { built: !!G.built, to: nearing(G.player.pos.x, G.player.pos.z) }; let n = 0; const go = G.crossing.ahead; G.crossing.ahead = function (...a) { n++; return go.apply(this, a); };
    G.run(6, 1 / 60); o.begun = n; o.half = !(G.crossing.work && G.crossing.work.done); let t = performance.now(); try { showZone('vale'); o.ms = Math.round(performance.now() - t); G.run(3, 1 / 60); } catch (e) { o.threw = String(e); } o.raised = !!G.built; o.zone = G.zone; o.errs = G.errs.slice(); return o; });
  t.check('a game begun in the Deepwood goes east into a vale that was only begun: it is built, and nothing is thrown', !east.built && east.to === 'vale' && east.begun > 0 && east.half && east.raised && east.zone === 'vale' && !east.threw && !east.errs.length, JSON.stringify(east));
  /* a link by a way out of a region, in a browser as a player has it, what comes after the first frame held back two seconds: his was black and silent, because the first frame asked for a file that had not come, and that
     one throw was the end of the game (Session 3895). And a frame that throws, whatever the reason, is one frame. In a page of its own that draws nothing and is shut after it: left drawing on `page`, it held the next check's
     `goto` for its whole two minutes on a slow machine, and the suite was red on other people's pull requests (Session 3908) */
  const alone = await page.context().browser().newPage({ viewport: { width: 480, height: 300 } }); await alone.addInitScript(() => { const i = setInterval(() => { if (window.G) { G.noDraw = true; clearInterval(i); } }, 1); });
  await alone.route('**/crossing.js', async (q) => { await new Promise((r) => setTimeout(r, 2000)); await q.continue(); });
  await alone.goto(game.url + '?jump=pass-road&far=late'); await alone.waitForFunction(() => window.G && G.started, null, { timeout: 90000 });
  const lit = await alone.evaluate(async () => { G.testing = true; const wait = async (f, s) => { for (let i = 0; i < s * 10 && !f(); i++) await new Promise((r) => setTimeout(r, 100)); return f(); }, o = {}; const t0 = G.t; o.runs = await wait(() => G.t > t0 + 0.2, 25); o.late = !!(await wait(() => G.crossing, 40));
    o.errs = G.errs.slice(); const step = G.step; G.step = () => { G.step = step; throw new Error('a frame that throws, on purpose'); }; await wait(() => G.step === step, 20); const t1 = G.t; o.on = await wait(() => G.t > t1 + 0.2, 20); G.errs.length = 0; return o; });
  await alone.close();
  t.check('a link beside a way out of a region runs before the rest of the game has come, and one frame that throws is not the end of it', lit.runs && !!lit.late && lit.on && !lit.errs.length, JSON.stringify(lit));
  /* a new build arrived between two links (Session 4009): a file kept of the old one lacks what a new one asks of it, which was his "Part of the game did not arrive". The page finds that the live build is another, asks for
     every file again and loads itself again, once; with the question unanswered it starts as it always did; and once there is a title it tells and never takes the page away */
  { const ctx = await page.context().browser().newContext({ viewport: { width: 480, height: 300 } }), own = await ctx.newPage(); await own.addInitScript(() => { sessionStorage.loads = +(sessionStorage.loads || 0) + 1; const i = setInterval(() => { if (window.G) { G.noDraw = true; clearInterval(i); } }, 1); });
    const n = +/build s(\d+)/.exec(html)[1], as = (k) => ({ contentType: 'text/html; charset=utf-8', body: html.replace(`build s${n}<`, `build s${n + k}<`) }); let pages = 0, states = 0, live = 1;
    await own.route((u) => u.pathname === '/', (q) => q.fulfill(as(pages++ ? 1 : 0))); await own.route('**/index.html', (q) => (live === null ? q.abort() : q.fulfill(as(live))));
    await own.route('**/src/game/state.js', (q) => (states++ ? q.continue() : q.fulfill({ contentType: 'text/javascript; charset=utf-8', body: src('src/game/state.js').replace('export const ITEMS', 'const ITEMS') })));
    const up = () => own.waitForFunction(() => window.G && G.step && G.Panels && G.Panels.current === 'title', null, { timeout: 120000 }), said = own.waitForFunction(() => { const l = document.getElementById('lost'); return l && l.textContent; }, null, { timeout: 60000, polling: 20 }).then((h) => h.jsonValue());
    const o = {}; await own.goto(game.url + '?far=late', { waitUntil: 'commit' }); o.said = await said; await up(); o.loads = await own.evaluate(() => sessionStorage.loads); o.kept = await own.evaluate(() => +localStorage.getItem('og2.build')) - n; o.clear = await own.evaluate(() => !document.getElementById('lost'));
    live = null; await own.goto(game.url + '?far=late&again', { waitUntil: 'commit' }); await up(); o.quiet = await own.evaluate(() => sessionStorage.loads + (document.getElementById('lost') ? ' told' : ''));
    live = 2; await own.evaluate(() => notArrived()); await own.waitForSelector('#lost', { timeout: 20000 }); await own.waitForTimeout(500); o.mid = await own.evaluate(() => sessionStorage.loads + ' ' + document.getElementById('lost').textContent); await ctx.close();
    t.check('a build that lands between two links is loaded by itself, once, and said; nobody at a title or in a game is taken from it; and with no answer the start is what it was', /^A new version has just arrived/.test(o.said) && o.loads === '2' && o.kept === 1 && o.clear && o.quiet === '3' && /^3 A new version of the game has arrived/.test(o.mid), JSON.stringify(o)); }
  /* a link into the wood as a player's browser opens it, with the loading page and without it: it waited for files it has no use for, and ran meanwhile with no land under it (Session 3985) */
  const wood = []; for (const how of ['&far=late', '&far=late&loading=on']) {
    const own = await page.context().browser().newPage({ viewport: { width: 480, height: 300 } }), said = []; own.on('pageerror', (e) => said.push(e.message.slice(0, 160))); own.on('console', (m) => { if (m.type() === 'error') said.push(m.text().slice(0, 160)); });
    await own.addInitScript(() => { const i = setInterval(() => { if (window.G) { G.noDraw = true; clearInterval(i); } }, 1); });
    await own.goto(game.url + '?jump=hearthwick-dusk' + how); const on = await own.waitForFunction(() => window.G && G.started && G.region === 'deepwood' && G.crossing, null, { timeout: 90000 }).then(() => true, () => false);
    wood.push({ how, on, said: said.slice(0, 3) }); await own.close(); }
  t.check('a link into the Deepwood, opened as a player opens it, starts and throws nothing, with the loading page and without', wood.every((w) => w.on && !w.said.length), JSON.stringify(wood));
  await page.route('**/ironhaven-all.js', (q) => q.abort()); await page.goto(game.url + '?far=late'); await title(); await page.waitForFunction(() => G.jumps.length, null, { timeout: 60000 });
  const none = await page.evaluate(async () => {
    G.noDraw = true; G.testing = true; const told = () => !!document.getElementById('lost'); G.jump('forge'); G.run(30, 1 / 30); const out = { zone: G.zone, before: told() };
    G.jump('ironhaven-kingsway'); for (let i = 0; i < 100 && !told(); i++) await new Promise((r) => setTimeout(r, 100)); return { ...out, after: told(), again: !!document.querySelector('#lost button') };
  });
  t.check('a part that never arrives: the rest is played, and whoever asks for it is told', none.zone === 'vale' && !none.before && none.after && none.again, JSON.stringify(none));
  await page.unroute('**/ironhaven-all.js'); await page.route('**/src/core/util.js', (q) => q.abort());
  const from = Date.now(); await page.goto(game.url, { waitUntil: 'commit' }); const left = Date.now();   /* (what is waited for is the notice, not the page's `load`) */
  /* (a wait that is broken off is no answer: it is asked again until its minute is up, and what broke it is printed, which was thrown away; Session 4023) */
  let dead = false, why = ''; while (!dead && Date.now() - left < 60000) { try { await page.waitForSelector('#lost button', { timeout: Math.max(1000, 60000 - (Date.now() - left)) }); dead = true; } catch (e) { why = String(e.message).split('\n')[0].slice(0, 200); await new Promise((r) => setTimeout(r, 200)); } }
  t.check('a start that cannot be made says so, with a way to try again', dead, `${((left - from) / 1000).toFixed(1)} s to leave the page before, ${((Date.now() - left) / 1000).toFixed(1)} s to be told${why ? '; the wait was broken off: ' + why : ''}`);
} catch (e) {
  t.fail(e);
} finally {
  await game.close();
}
t.done();
