// Where does the game stutter? Runs straight on from a jump-in and says every step of it that took too long, and in what (Session 3777).
//   node tools/hitch.mjs coast-people ironhaven-noon        fifty seconds of running from each
//   node tools/hitch.mjs --secs=20 --over=10 crypt          another length; what counts as long, in milliseconds (14)
// It counts the game's own work and nothing the graphics card does (nothing is drawn), so it can be read on any machine, but only
// against itself: the same places before a change and after it, one browser at a time.
import { open } from '../tests/lib/kit.mjs';

const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? Number(a.split('=')[1]) : d; };
const ids = process.argv.slice(2).filter((a) => !a.startsWith('--')), SECS = arg('secs', 50), OVER = arg('over', 14);
if (!ids.length) { console.log('node tools/hitch.mjs [--secs=50] [--over=14] <jump-in> …'); process.exit(1); }
const k = await open(), p = k.page, cdp = await p.context().newCDPSession(p);
await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
for (const id of ids) {
  await p.goto(`${k.url}?jump=${id}`); await p.waitForFunction(() => window.G && G.started && G.player, null, { timeout: 120000 });
  /* a second of play and a little real time, for what is left to the time between frames (core/idle.js) */
  await p.evaluate(async () => { G.manual = G.testing = G.noDraw = true; G.hud.drawMini = () => {}; for (let i = 0; i < 60; i++) G.step(1 / 60); await new Promise((r) => setTimeout(r, 2500)); });
  await cdp.send('Profiler.start');
  const r = await p.evaluate(async ({ n, over }) => {
    const at = [], ms = [], when = [], P = G.player, from = [P.pos.x, P.pos.z]; let sum = 0; G.hold('forward', true); G.hold('sprint', true);
    for (let i = 0; i < n; i++) { const t = performance.now(); G.step(1 / 60); const d = performance.now() - t; sum += d; if (d > over) { at.push(t); ms.push(d); when.push(i / 60); } if (i % 30 === 29) await new Promise((ok) => setTimeout(ok, 0)); }
    G.hold('forward', false); G.hold('sprint', false); return { mean: sum / n, at, ms, when, went: Math.hypot(P.pos.x - from[0], P.pos.z - from[1]), now: performance.now() };
  }, { n: Math.round(SECS * 60), over: OVER });
  const { profile: q } = await cdp.send('Profiler.stop'), node = new Map(q.nodes.map((n) => [n.id, n])), up = new Map(); for (const n of q.nodes) for (const c of n.children || []) up.set(c, n.id);
  console.log(`${id}: ${r.mean.toFixed(1)} ms a step, went ${r.went.toFixed(0)} m; ${r.ms.length} steps over ${OVER} ms, ${r.ms.reduce((a, b) => a + b, 0).toFixed(0)} ms in all, the worst ${Math.max(0, ...r.ms).toFixed(0)}`);
  console.log('  ' + r.ms.map((d, i) => [d, r.when[i]]).sort((a, b) => b[0] - a[0]).slice(0, 12).map(([d, w]) => `${d.toFixed(0)} ms at ${w.toFixed(1)} s`).join(', '));
  /* the samples that fall in a long step, by the first few of the game's functions they stand in */
  const base = q.endTime / 1000 - r.now, by = {}; let t = q.startTime;
  q.samples.forEach((s, i) => { t += q.timeDeltas[i]; const ms = t / 1000 - base; if (!r.at.some((a, j) => ms >= a && ms <= a + r.ms[j])) return; const way = []; for (let x = s; x; x = up.get(x)) { const f = node.get(x).callFrame; if (/\/src\//.test(f.url) && !/main\.js$/.test(f.url)) way.unshift(`${f.functionName || '·'} (${f.url.split('/').pop()}:${f.lineNumber + 1})`); } const key = way.slice(0, 6).join(' > ') || 'elsewhere'; by[key] = (by[key] || 0) + q.timeDeltas[i] / 1000; });
  for (const [f, ms] of Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 10)) console.log(`  ${ms.toFixed(0).padStart(5)} ms  ${f}`);
}
await k.close();
