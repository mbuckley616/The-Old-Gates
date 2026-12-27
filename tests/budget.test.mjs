// The budgets a count can hold (docs/backlog.md, section 8): draw calls and triangles in the busiest view, and the size of
// the whole game's files. What a start waits for is the suite `start`'s (one suite with this until Session 3804). Frames a second cannot be judged here, where the browser draws without a graphics card: index.html?perf measures them on
// a real one (src/perf.js). The views and the counting are the readout's own.
import { open, suite } from './lib/kit.mjs';

const t = suite('budget'), game = await open(), page = game.page;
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
} catch (e) {
  t.fail(e);
} finally {
  await game.close();
}
t.done();
