// How long a start takes, and where the time goes (Session 3669).
//   node tools/start.mjs                       the six links below, over a 20 Mbit line 40 ms away: first visit, a visit again
//   node tools/start.mjs forge ironhaven-inn those jump-ins instead ('' is the title)
//   --line=20,40   the line, in Mbit and ms; --line=0 is none        --runs=N   the middle of N runs
//   --profile      the work by module as well, off the line (a visit again), so that what is slow has a name (--profile=only: nothing else)
//   --root=<dir>   another checkout of the game, to set one beside the other; --json=<file> the numbers as they are
// It serves the game as Pages does: HTTP/2, gzip, a name for each file's contents, kept ten minutes. Headless Chromium draws
// without a graphics card, so the drawing is left out and the clock stops as the first frame has been handed over; what is
// in it ('frame') is mostly waiting for the shaders to be made ready, which a real card does at a speed of its own.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import http2 from 'node:http2'; import zlib from 'node:zlib';
import { createHash, X509Certificate } from 'node:crypto'; import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2);
const opt = (k, d) => { const a = args.find((x) => x === `--${k}` || x.startsWith(`--${k}=`)); return a ? a.split('=')[1] ?? true : d; };
const root = path.resolve(String(opt('root', HERE))), line = String(opt('line', '20,40')).split(',').map(Number), runs = +opt('runs', 1);
const links = args.filter((a) => !a.startsWith('--')); if (!links.length) links.push('', 'forge', 'hearthwick', 'ironhaven-kingsway', 'ironhaven-vault', 'school-fire');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'start-')), pem = (f) => path.join(dir, f);
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=localhost', '-keyout', pem('k'), '-out', pem('c')], { stdio: 'ignore' });
const files = new Map(), server = http2.createSecureServer({ key: fs.readFileSync(pem('k')), cert: fs.readFileSync(pem('c')) }, (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'https://x').pathname); if (p.endsWith('/')) p += 'index.html';
  let f = files.get(p);
  if (!f) {
    const at = path.join(root, p); if (!at.startsWith(root) || !fs.existsSync(at)) { res.writeHead(404); res.end(); return; }
    const raw = fs.readFileSync(at), ext = path.extname(at), zip = /\.(html|js|css|json|svg)$/.test(at);
    files.set(p, f = { body: zip ? zlib.gzipSync(raw, { level: 6 }) : raw, head: { 'content-type': TYPES[ext] || 'application/octet-stream', etag: `"${createHash('md5').update(raw).digest('hex')}"`, 'cache-control': 'max-age=600', ...(zip ? { 'content-encoding': 'gzip' } : null) } });
  }
  if (req.headers['if-none-match'] === f.head.etag) { res.writeHead(304, { etag: f.head.etag, 'cache-control': 'max-age=600' }); res.end(); return; }
  res.writeHead(200, f.head); res.end(f.body);
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const url = `https://127.0.0.1:${server.address().port}/`;
let chromium; for (const b of [HERE, root, process.cwd()]) { try { chromium = createRequire(path.join(b, 'x.js'))('playwright').chromium; break; } catch (e) { /* the next */ } }

/* in the page: when the first frame that can be played has been drawn, and what the game says of itself */
const watch = () => {
  performance.setResourceTimingBufferSize(3000);
  /* nothing is drawn: without a card one frame is six seconds of drawing, and the next visit would wait behind it */
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[k] = () => {};
  let g; Object.defineProperty(window, 'G', { configurable: true, get: () => g, set: (v) => {
    g = v; let step;
    Object.defineProperty(g, 'step', { configurable: true, get: () => step, set: (own) => {
      step = (dt) => { const t = performance.now(); own(dt); if (window.__start || g.noDraw || !(g.started ? g.control : g.Panels && g.Panels.current)) return;
        window.__start = { t: performance.now(), from: t, programs: g.renderer.info.programs.length }; g.manual = true; };
    } });
  } });
};
async function visit(ctx, id, on, again) {
  const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page); await cdp.send('Network.enable');
  if (on && line[0]) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: line[1], downloadThroughput: line[0] * 125000, uploadThroughput: line[0] * 125000 });
  let wire = 0, asked = 0, kept = 0; const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  cdp.on('Network.requestServedFromCache', () => { kept++; }); cdp.on('Network.responseReceived', () => { asked++; }); cdp.on('Network.loadingFinished', (e) => { wire += e.encodedDataLength; });
  await page.addInitScript(watch);
  await page.goto(url + `?far=late${id ? `&jump=${id}` : ''}` + '#' + (again || ''), { waitUntil: 'commit' });
  await page.waitForFunction(() => window.__start, null, { timeout: 240000, polling: 50 });
  const r = await page.evaluate(() => {
    const js = performance.getEntriesByType('resource'), upTo = js.filter((e) => e.responseEnd <= __start.t), before = js.filter((e) => e.startTime < G.bootAt && /\.js$/.test(e.name));
    return { files: upTo.length + 1, full: upTo.reduce((n, e) => n + (e.decodedBodySize || 0), 0), code: Math.max(...before.map((e) => e.responseEnd)), boot: G.bootAt, built: G.builtAt, region: G.region === 'vale' ? 0 : G.regionMs, frame: __start.t - __start.from, play: __start.t, programs: __start.programs, jump: G.jumped || null };
  });
  r.wire = wire; r.errs = errs; r.kept = kept; if (id && r.jump !== id) errs.push(`the jump-in ${id} did not open`);
  await page.close(); return r;
}
/* (a page whose certificate is only waved through is never kept by the browser: this one is named as good, which asks for a profile of its own) */
const spki = createHash('sha256').update(new X509Certificate(fs.readFileSync(pem('c'))).publicKey.export({ type: 'spki', format: 'der' })).digest('base64'); let nth = 0;
const launch = () => chromium.launchPersistentContext(path.join(dir, `p${nth++}`), { viewport: { width: 320, height: 200 }, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', `--ignore-certificate-errors-spki-list=${spki}`] });
const mid = (rows) => { const o = {}; for (const k in rows[0]) o[k] = typeof rows[0][k] === 'number' ? rows.map((r) => r[k]).sort((a, b) => a - b)[rows.length >> 1] : rows[0][k]; o.errs = rows.flatMap((r) => r.errs); return o; };
const s = (ms) => (ms / 1000).toFixed(2).padStart(6), out = {};
console.log(`${root}\nline ${line[0] ? `${line[0]} Mbit, ${line[1]} ms` : 'none'}; seconds from the click; the middle of ${runs}\n\nlink                    visit   MB sent  MB read files |  code in  run   | built (of it region) frame shaders | PLAY`);
for (const id of links) {
  const first = [], second = [], just = opt('profile') === 'only';
  for (let i = 0; i < runs && !just; i++) {
    const b = await launch(), ctx = b;
    first.push(await visit(ctx, id, true)); second.push(await visit(ctx, id, true, 2)); await b.close();
  }
  out[id || 'title'] = {}; if (just) console.log(id || 'the title');
  for (const [name, rows] of just ? [] : [['first', first], ['again', second]]) {
    const r = out[id || 'title'][name] = mid(rows); delete r.kept;
    console.log(`${(id || 'the title').padEnd(23)} ${name.padEnd(6)} ${(r.wire / 1e6).toFixed(2).padStart(6)} ${(r.full / 1e6).toFixed(2).padStart(8)} ${String(r.files).padStart(5)} | ${s(r.code)} ${s(r.boot - r.code)}  | ${s(r.built - r.boot)} ${s(r.region)}     ${s(r.frame)} ${String(r.programs).padStart(7)} | ${s(r.play)}${r.errs.length ? '  THREW ' + r.errs.join(' ').slice(0, 200) : ''}`);
  }
  if (opt('profile')) {
    const b = await launch(), ctx = b; await visit(ctx, id, false);
    const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page); await page.addInitScript(watch); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start');
    await page.goto(url + `?far=late${id ? `&jump=${id}` : ''}`, { waitUntil: 'commit' }); await page.waitForFunction(() => window.__start, null, { timeout: 240000, polling: 50 });
    const { profile: P } = await cdp.send('Profiler.stop'), at = new Map(P.nodes.map((n) => [n.id, n])), up = new Map(), self = new Map();
    for (const n of P.nodes) for (const c of n.children || []) up.set(c, n.id);
    P.samples.forEach((x, i) => self.set(x, (self.get(x) || 0) + P.timeDeltas[i] / 1000));
    const file = (n) => n.callFrame.url.split('?')[0].replace(url, ''), selfBy = {}, whole = {};
    for (const [x, ms] of self) {
      const n = at.get(x), k = file(n) ? `${file(n)} ${n.callFrame.functionName || '(top)'}` : n.callFrame.functionName; selfBy[k] = (selfBy[k] || 0) + ms;
      const seen = new Set(); for (let y = x; y; y = up.get(y)) { const q = at.get(y), w = `${file(q)} ${q.callFrame.functionName || '(top)'}`; if (file(q) && !seen.has(w)) { seen.add(w); whole[w] = (whole[w] || 0) + ms; } }
    }
    const top = (o, n) => Object.entries(o).sort((a, c) => c[1] - a[1]).slice(0, n).map(([k, v]) => `   ${v.toFixed(0).padStart(6)} ms  ${k}`).join('\n');
    console.log(`  with all it calls:\n${top(whole, +opt('top', 45))}\n  itself:\n${top(selfBy, 20)}`); await b.close();
  }
}
if (opt('json')) fs.writeFileSync(String(opt('json')), JSON.stringify(out, null, 1));
fs.rmSync(dir, { recursive: true, force: true }); server.close(); process.exit(0);
