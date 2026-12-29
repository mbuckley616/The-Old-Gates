// The numbers on this machine (backlog 0.3).
//   index.html?perf        measures: every view of SPOTS and of the Coast's pieces at each quality, then a report to copy (over ten minutes now)
//   index.html?perf=short  the same for eight views, the heaviest of their kind in each region, at High alone: about a minute (Session 3777)
//   index.html?perf=live   a line in the corner as you play: frames a second, the longest frame, the page's and the
//                          graphics card's milliseconds, draw calls, triangles, the quality. It goes with ?jump=<id>.
// From the console: G.perf.run(), G.perf.live(), G.perf.count() (no clock: what a machine with no graphics card can check).
// The budgets are section 8 of docs/backlog.md: change both together. tests/budget.test.mjs holds the ones a count can judge.
import { G } from './game/ctx.js';
import { LATE } from './game/late.js';
import { REGIONS } from './world/regions.js';

const query = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
const wanted = query.has('perf') ? (query.get('perf') === 'live' ? 'live' : 'run') : null, short = query.get('perf') === 'short';

// tris is the session's own ceiling (3161), for what CI cannot time: a count that most decides the frame rate
export const BUDGET = { fps: 45, quality: 1, draws: 1000, tris: 4e6, loadMB: 40 };
// the views measured, each a jump-in: the widest, the village by day and by lamplight, and the nave, where almost nothing
// is drawn (what a frame costs before the land is in it); then the vale from its pass, the most draw calls of any view
// found, and two of the second region, the most triangles (the critic's of 21 Dec; Session 3359). A region with a busier
// view than these gets a row here when it is built: the `budget` suite holds only what is listed.
export const LOAD_SECS = 5;   // proposed (section 8): a region is loaded in under this
export const SPOTS = [
  { jump: 'crypt', name: 'The vale from the crypt hill' },
  { jump: 'forge', name: 'Ashenmoor by day' },
  { jump: 'people-village', name: 'Ashenmoor with the new bodies' },   /* everyone near and far in the new body, as in every view since Session 3674 (actors/people.js; Session 3610). `?perf&people=off` puts the old ones back in every view */
  { jump: 'night', name: 'The square at night' },
  { jump: 'burned-square', name: 'The burned village' },   /* its houses are cut finer than they were built (world/burned.js; Session 3687) */
  { jump: 'ring', name: 'Inside the gate' },
  { jump: 'gate-ledge', name: 'The Old Gate from its ledge' },   /* the whole hall in one view (Session 3446) */
  { jump: 'pass', yaw: -Math.PI / 2, name: 'The vale from its pass' },
  { jump: 'deepwood', name: 'The Deepwood road' },
  { jump: 'ironhaven', name: 'Ironhaven from the Brow' },   /* the whole city, the lake and the mountains in one view (Session 3530; the city in it, 3555) */
  { jump: 'ironhaven-square', name: 'Ironhaven down the King’s Way' },   /* the most drawn of any view in the city: the square, the street and Low Town behind it (counted over all 26 of its jump-ins, Session 3555) */
  { jump: 'people-town', name: 'Ironhaven’s square with the new bodies' },   /* (Session 3610) */
  { jump: 'ironhaven-hammers', name: 'Ironhaven’s ironworks' },   /* its smoke, its fires and its yard (Session 3555) */
  { jump: 'ironhaven-night', name: 'The King’s Way by night' },   /* the one view that pays for the city's table of lamps (render/lamplight.js; Session 3567) */
  { jump: 'ironhaven-furnace', name: 'Inside the Furnace House' },   /* its fire, its works and its eight ironworkers (Session 3584) */
  { jump: 'ironhaven-hall', name: 'Inside the Keep’s great hall' },   /* the largest of the city's rooms: one mesh, some 0.47 M triangles from anywhere in it (Session 3572) */
  { jump: 'sea-rings-top', name: 'The five rings in their line, from the first rock' },   /* all five, the court and the sea at once (Session 3837) */
  { jump: 'sea-town-stone', name: 'The drowned town from the top of its tower' },   /* the tower, the sea and the drowned round it (Sessions 3825 and 3969) */
  { jump: 'ironhaven-vault-bridge', name: 'Ironhaven’s Vault of the Tide' },   /* the whole of the drowned hall, its water in (Session 3619) */
  { jump: 'ironhaven-trestle', name: 'Ironhaven from the ore trestle' },   /* over the roofs, near and far finish at once (Session 3555) */
  { jump: 'hearthwick', name: 'Hearthwick from its road' },   /* the town down its street from the east end: about 2.8 M triangles at High (Session 3480) */
  { jump: 'gate2', name: 'The lesser gate from its path' },   /* the Greenmeadow and the farmland's trees behind the ruin: 3.0 M triangles at High (Session 3437) */
  { jump: 'gate2-in', name: 'Inside the lesser gate' },   /* its rooms are one mesh and are all drawn from anywhere in them: about 105 thousand triangles (Session 3444) */
  { jump: 'scarp-falls', name: 'The Deepwood’s scarp falls' },
  { jump: 'lookout', name: 'The hunters’ lookout' },   /* the close wood from among its great trees: more triangles than the falls (Session 3403) */
  { jump: 'wood-camp', name: 'The Deepwood’s outlaw rock' },   // its packs' bodies in view: three outlaws, their rock and fire (Session 3402)
  { jump: 'spider-nest', name: 'A spiders’ nest' },   /* the close wood with a nest's webs, what hangs in them and its three spiders in view: 3.06 M triangles at High, under the close wood's own row (Session 3449) */
  { jump: 'troll-lair', name: 'The troll’s lair' },   /* the close wood at the mountains' foot with the spur, its bones and the troll in view: 3.14 M triangles at High, on a par with the close wood's own row; 3.3 M from the back of its chamber (Session 3436) */
  { jump: 'greywatch', name: 'Greywatch from its path' },   /* the fort across its cleared bank, its outlaws and the wood behind (Session 3481) */
  { jump: 'thorngate', name: 'Thorngate from the road' },   /* the post, its four and the great trees behind its wall (Session 3482) */
  { jump: 'porte-grise', name: 'La Porte Grise from its road' },   /* the Crown's post across the road's north end, its yard, its eight soldiers and the wood behind: 3.05 M triangles at High, under the close wood's own row (Session 3484) */
  { jump: 'wood-pack', name: 'The Deepwood’s close wood' },   /* the most triangles of any view found (3.1 M: trees 1.9 M, grass 1.0 M, the land 0.2 M; Session 3413's audit) */
  { jump: 'standing-stones', name: 'The Standing Stones' },   /* the ring from its edge, the great trees close round it (Session 3483) */
  { jump: 'wood-giants', name: 'The Deepwood’s great trees' },   /* among the great trees: the most triangles of any view since they were stood (3.2 M; Session 3426) */
];
// the eight of the short measure: a village, the most draw calls, the most triangles, the largest room, and in each city its widest view and its
// fullest street (a crowd is the page's work and not the card's). In the regions' order, so that each is loaded once
export const SHORT = [
  { jump: 'forge', name: 'Ashenmoor by day' }, { jump: 'pass', yaw: -Math.PI / 2, name: 'The vale from its pass' }, { jump: 'gate-ledge', name: 'The Old Gate from its ledge' },
  { jump: 'wood-giants', name: 'The Deepwood’s great trees' },
  { jump: 'ironhaven', name: 'Ironhaven from the Brow' }, { jump: 'ironhaven-noon', name: 'Ironhaven’s great street at midday' },
  { jump: 'coast-lip', name: 'The Gilded Coast from the cliff' }, { jump: 'coast-people', name: 'The capital’s street, its people out' },
];
// the settings sheet's own words
const QUALITY = ['Low', 'Medium', 'High'];
const MONO = 'ui-monospace,Consolas,Menlo,monospace';

// ---- the clock on a frame: the page's own time in G.step, and the graphics card's where the browser will say
let cpu = 0, card = null, cardSeq = 0, first = 0, slot = 0, wrapped = false, line = null;
function wrap() {
  if (wrapped) return; wrapped = true;
  const gl = G.renderer.getContext(), step = G.step;
  let ext = null, pending = null;
  try { ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'); } catch (e) { ext = null; }
  G.step = (dt) => {
    // the card's time arrives a few frames after the frame it belongs to: one question at a time
    if (pending && gl.getQueryParameter(pending, gl.QUERY_RESULT_AVAILABLE)) {
      if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) { card = gl.getQueryParameter(pending, gl.QUERY_RESULT) / 1e6; cardSeq++; }
      gl.deleteQuery(pending); pending = null;
    }
    const q = ext && !pending && !G.noDraw ? gl.createQuery() : null, t0 = performance.now();
    if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    try { step(dt); } finally { if (q) { gl.endQuery(ext.TIME_ELAPSED_EXT); pending = q; } cpu = performance.now() - t0; }
  };
}

const drawnAt = () => [G.post.rt.width, G.post.rt.height];
function cardName() {
  const gl = G.renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info');
  return String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
}
// what the page fetched: the bytes as sent and as unpacked, and when the first frame was drawn
export function load() {
  const es = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')];
  let sent = 0, full = 0; for (const e of es) { sent += e.encodedBodySize || 0; full += e.decodedBodySize || 0; }
  return { files: es.length, sent, full, first, slot, fetched: G.bootAt || 0, built: G.builtAt || 0, land: G.landMs || 0 };
}
const head = () => ({
  build: (document.getElementById('build') || {}).textContent || 'no build tag', when: new Date().toString().slice(0, 21),
  card: cardName(), win: [innerWidth, innerHeight, +(devicePixelRatio || 1).toFixed(2)], load: load(),
});
const setQ = (q) => G.setQuality(q);
// a view is a jump-in, and where one faces the wrong way for it, turned (the pass's looks west, out of the vale)
const loads = [];
const stand = (s) => {
  const was = G.region, t0 = performance.now(); LATE.all.runJump(s.jump);
  if (G.region !== was) loads.push({ from: was, to: G.region, ms: performance.now() - t0 });
  if (s.yaw !== undefined) { G.player.yaw = s.yaw; G.cam.yaw = s.yaw; }
};
const ownQ = () => G.setQuality(G.qSet === undefined ? 2 : G.qSet);

// ---- real frames for a while: what the browser's own frame clock saw
const frames = (secs) => new Promise((done) => {
  const iv = []; let t0 = 0, last = 0, draws = 0, tris = 0, cpuSum = 0, cardSum = 0, cardN = 0, seq = cardSeq, away = false;
  const tick = (now) => {
    if (last) {
      const d = now - last; iv.push(d); cpuSum += cpu; if (d > 500 || document.hidden || G.paused) away = true;
      const i = G.renderer.info.render; draws = Math.max(draws, i.calls); tris = Math.max(tris, i.triangles);
      if (cardSeq !== seq) { seq = cardSeq; cardSum += card; cardN++; }
    } else t0 = now;
    last = now;
    if (now - t0 < secs * 1000 || iv.length < 3) { requestAnimationFrame(tick); return; }
    const sum = iv.reduce((a, b) => a + b, 0), slow = [...iv].sort((a, b) => b - a).slice(0, Math.max(1, Math.ceil(iv.length / 100)));
    done({ fps: 1000 * iv.length / sum, low: 1000 * slow.length / slow.reduce((a, b) => a + b, 0), cpu: cpuSum / iv.length, card: cardN ? cardSum / cardN : null, draws, tris, away });
  };
  requestAnimationFrame(tick);
});

// ---- the measure: every view at every quality, at the full render scale, then the report
async function run(opt = {}) {
  const views = opt.short ? SHORT : SPOTS, at = opt.short ? [2] : [0, 1, 2], total = views.length * at.length;
  const secs = opt.secs === undefined ? 4 : opt.secs, warm = opt.warm === undefined ? (opt.short ? 3 : 1.2) : opt.warm;   /* (one quality to a view: the wait is all the time its shaders have) */
  wrap(); live(false);
  const testing = G.testing, manual = G.manual; G.testing = true; G.manual = false; G.holdScale(true);
  // a curtain that takes the clicks, so the view is not turned while it is being measured
  const veil = el('div', 'position:fixed;inset:0;z-index:200;pointer-events:auto;cursor:progress'), say = el('div', `position:absolute;left:50%;top:18px;transform:translateX(-50%);background:rgba(10,8,6,.8);border:1px solid #5b4a2e;color:#e9e2d0;padding:8px 14px;font:13px/1.5 ${MONO};text-align:center;white-space:pre`);
  veil.appendChild(say); document.body.appendChild(veil);
  const rows = []; loads.length = 0;
  try {
    for (const s of views) {
      stand(s);
      for (const q of at) {
        setQ(q);
        say.textContent = `Measuring ${rows.length + 1} of ${total}: ${s.name}, ${QUALITY[q]}.\nLeave the mouse and the keys alone, and keep this window in front.`;
        await frames(warm);
        rows.push({ spot: s.name, region: G.region, q, at: drawnAt(), ...(await frames(secs)) });
      }
    }
  } finally { G.holdScale(false); ownQ(); G.testing = testing; G.manual = manual; veil.remove(); }
  const res = { ...head(), timed: true, rows, loads: [...loads] };
  Perf.last = res; if (!opt.quiet) report(text(res));
  return res;
}

// ---- the count: no clock, one frame of each view at each quality and what the renderer says it drew
/* The frame is made whole, every shader and every buffer of it, and only the last word is not said: the card is not told to fill the picture in. What is
   counted is what three asks of the card, so the counts are the same; a machine with no graphics card spent most of the `budget` suite filling in
   pictures nobody looks at (Session 3873). Whether a view draws as it should is the `links` suite's and tools/look.mjs's */
const unfilled = (fn) => {
  const gl = G.renderer.getContext(), four = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'];
  for (const f of four) gl[f] = () => {}; try { return fn(); } finally { for (const f of four) delete gl[f]; }
};
const count = () => unfilled(counted);
function counted() {
  const manual = G.manual; G.manual = true; G.holdScale(true);
  const rows = []; loads.length = 0;
  try {
    for (const s of SPOTS) {
      stand(s);
      for (let q = 0; q < 3; q++) {
        setQ(q); G.noDraw = true; for (let k = 0; k < 20; k++) G.step(1 / 30);
        G.noDraw = false; G.step(1 / 60);
        const i = G.renderer.info.render;
        rows.push({ spot: s.name, region: G.region, q, at: drawnAt(), draws: i.calls, tris: i.triangles });
      }
    }
  } finally { G.noDraw = false; G.holdScale(false); ownQ(); G.manual = manual; }
  const res = { ...head(), timed: false, rows, loads: [...loads] };
  Perf.last = res;
  return res;
}

// ---- the report, as text to paste
const n0 = (v) => Math.round(v).toLocaleString('en'), n1 = (v) => (v === null || v === undefined ? 'n/a' : v.toFixed(1));
const mb = (b) => (b / 1e6).toFixed(b < 1e7 ? 2 : 1) + ' MB';
export function text(res) {
  const L = [], l = res.load, rows = res.rows, software = /swiftshader|llvmpipe|software|basic render/i.test(res.card);
  L.push(`The Old Gates, ${res.build}: the numbers on this machine, ${res.when}`);
  L.push(`Graphics: ${res.card}`);
  L.push(`Window: ${res.win[0]} × ${res.win[1]}, pixel ratio ${res.win[2]}`);
  for (const k of ['sides', 'thru']) if (query.has(k)) L.push(`Drawn with &${k}=${query.get(k)} on the link (render/shared.js).`);
  const s = (ms) => (ms / 1000).toFixed(1) + ' s';
  L.push(`Load: ${mb(l.sent)} sent in ${l.files} files (${mb(l.full)} unpacked).`);
  L.push(`First frame ${s(l.first)} after the page was asked for: ${s(l.fetched)} fetching, ${s(l.built - l.fetched)} building the world (${s(l.land)} of it`);
  L.push(`shaping the land), ${s(l.first - l.slot)} drawing the first frame (the graphics card compiling its shaders).`);
  if (l.slot - l.built > 500) L.push(`The window waited ${s(l.slot - l.built)} before it drew anything, most likely because it was not in front: that is in the total.`);
  if (software) L.push('This browser is drawing WITHOUT the graphics card, so the timings say nothing about the game.');
  if (rows.some((r) => r.away)) L.push('The window was hidden, or the game paused, during the run: the timings are NOT GOOD. Run it again and leave it in front.');
  L.push('');
  const wide = Math.max(...rows.map((r) => r.spot.length), 4), cols = res.timed ? ['fps', 'low', 'card ms', 'page ms'] : [];
  L.push(['view'.padEnd(wide), 'quality', 'drawn at'.padEnd(11), ...cols.map((c) => c.padStart(7)), 'draws'.padStart(6), 'triangles'.padStart(10)].join('  '));
  for (const r of rows) {
    const t = res.timed ? [n0(r.fps), n0(r.low), n1(r.card), n1(r.cpu)].map((c) => c.padStart(7)) : [];
    L.push([r.spot.padEnd(wide), QUALITY[r.q].padEnd(7), (r.at[0] + ' × ' + r.at[1]).padEnd(11), ...t, String(r.draws).padStart(6), n0(r.tris).padStart(10)].join('  '));
  }
  L.push('');
  L.push('Against the budgets (docs/backlog.md, section 8):');
  if (res.timed) {
    // the busiest view: the slowest at the budget's quality, and among views as slow as each other the one the card worked longest on
    const own = rows.filter((r) => r.q === BUDGET.quality), mid = own.length ? own : rows, least = Math.min(...mid.map((r) => r.fps)), top = Math.max(...rows.map((r) => r.fps));
    const at = mid.filter((r) => r.fps <= least * 1.03).sort((a, b) => ((b.card || 0) - (a.card || 0)) || (b.tris - a.tris))[0];
    // a window held to fewer frames than the budget asks cannot say whether it is met: the card's time is the guide then
    const held = at.fps < BUDGET.fps && rows.every((r) => r.fps > top * 0.9), room = (1000 / BUDGET.fps).toFixed(1);
    L.push(`- ${BUDGET.fps} frames a second or better at ${QUALITY[at.q]} in the busiest view: ${n0(at.fps)}, in "${at.spot}". ${at.fps >= BUDGET.fps ? 'Met.' : held ? 'CANNOT BE TOLD HERE.' : 'NOT MET.'}`);
    if (held) L.push(`  (Every view ran at about ${n0(top)}, so this window is held to that. The card took ${n1(at.card)} ms of the ${room} ms that ${BUDGET.fps} a second allows.)`);
    else L.push(`  (A browser draws no faster than the screen refreshes. The fastest here was ${n0(top)}, which is most likely the screen's own limit.)`);
  }
  const most = [...rows].sort((a, b) => b.draws - a.draws)[0];
  L.push(`- Under ${n0(BUDGET.draws)} draw calls: ${most.draws} at most, in "${most.spot}". ${most.draws < BUDGET.draws ? 'Met.' : 'NOT MET.'}`);
  const big = [...rows].sort((a, b) => b.tris - a.tris)[0];
  L.push(`- Under ${n0(BUDGET.tris)} triangles (proposed): ${n0(big.tris)} at most, in "${big.spot}". ${big.tris < BUDGET.tris ? 'Met.' : 'NOT MET.'}`);
  L.push(`- A first load under ${BUDGET.loadMB} MB: ${mb(l.sent)}. ${l.sent < BUDGET.loadMB * 1e6 ? 'Met.' : 'NOT MET.'}`);
  if (res.timed && res.loads && res.loads.length) {
    const worst = [...res.loads].sort((a, b) => b.ms - a.ms)[0];
    L.push(`- A region loaded in under ${LOAD_SECS} s (proposed): ${s(worst.ms)} at most, from "${worst.from}" to "${worst.to}". ${worst.ms < LOAD_SECS * 1000 ? 'Met.' : 'NOT MET.'}`);
  }
  if (res.timed) {
    L.push('');
    L.push('fps: frames a second, averaged. low: the same over the slowest hundredth of the frames. card ms: the graphics');
    L.push('card\'s time on a frame (n/a where the browser will not say). page ms: the game\'s own code on a frame. At 60 frames');
    L.push('a second there are 16.7 ms to a frame. Each view is measured at the full render scale, with the game\'s own');
    L.push('easing of it held off.');
  }
  return L.join('\n');
}

// ---- on the page
function el(tag, css) { const e = document.createElement(tag); e.style.cssText = css; return e; }
function report(txt) {
  if (document.exitPointerLock) document.exitPointerLock();
  const box = el('div', 'position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;background:rgba(10,8,6,.72);pointer-events:auto');
  const sheet = el('div', `max-width:94vw;max-height:90vh;overflow:auto;background:#17130e;border:1px solid #5b4a2e;color:#e9e2d0;padding:18px 22px;font:13px/1.5 ${MONO}`);
  const pre = el('pre', `margin:0 0 14px;white-space:pre;user-select:text;-webkit-user-select:text;font:inherit`); pre.textContent = txt;
  const pick = () => { const r = document.createRange(); r.selectNodeContents(pre); const s = getSelection(); s.removeAllRanges(); s.addRange(r); };
  const btn = (label, fn) => { const b = el('button', `margin-right:10px;padding:6px 14px;background:#2a2218;border:1px solid #5b4a2e;color:#e9e2d0;font:13px ${MONO};cursor:pointer`); b.textContent = label; b.onclick = fn; return b; };
  const copy = btn('Copy the numbers', () => {
    pick();
    const ok = () => { copy.textContent = 'Copied: paste them to Claude'; }, no = () => { copy.textContent = 'Selected: press Ctrl+C'; };
    try { navigator.clipboard.writeText(txt).then(ok, no); } catch (e) { no(); }
  });
  sheet.append(pre, copy, btn('Measure again', () => location.reload()), btn('Close, and show them as I play', () => { box.remove(); live(); }));
  box.appendChild(sheet); document.body.appendChild(box);
}

// the line in the corner: what the last half second was like
function live(on = true) {
  if (!on) { if (line) line.remove(); line = null; return; }
  if (line) return;
  wrap();
  const me = line = el('div', `position:fixed;left:8px;bottom:8px;z-index:150;pointer-events:none;background:rgba(10,8,6,.7);color:#e9e2d0;padding:3px 9px;font:12px/1.4 ${MONO};white-space:pre`);
  document.body.appendChild(me);
  let t0 = 0, last = 0, n = 0, worst = 0, cpuSum = 0;
  const tick = (now) => {
    if (line !== me) return;
    if (last) { n++; worst = Math.max(worst, now - last); cpuSum += cpu; } else t0 = now;
    last = now;
    if (now - t0 >= 500 && n) {
      const i = G.renderer.info.render, at = drawnAt();
      me.textContent = `${Math.round(1000 * n / (now - t0))} fps · longest frame ${Math.round(worst)} ms · page ${(cpuSum / n).toFixed(1)} ms` + (card === null ? '' : ` · card ${card.toFixed(1)} ms`)
        + ` · ${i.calls} draws · ${(i.triangles / 1e6).toFixed(2)} M triangles · ${QUALITY[G.quality]} at ${at[0]} × ${at[1]}` + (G.post.scale < 1 ? `, eased to ${Math.round(G.post.scale * 100)}%` : '');
      t0 = now; n = 0; worst = 0; cpuSum = 0;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// called once the frame loop is asked for (main.js): the first frame's time, and whatever the address wanted
function init() {
  // this runs after the loop's own first call in the same frame: the frame's start, and when its work was done
  requestAnimationFrame((at) => { slot = at; first = performance.now(); });
  if (wanted === 'live') live(); else if (wanted === 'run') run({ short }).catch((e) => console.error('perf', e));
}

export const Perf = { wanted, spots: SPOTS, budget: BUDGET, regions: Object.keys(REGIONS), last: null, init, run, live, count, load, text };
G.perf = Perf;
