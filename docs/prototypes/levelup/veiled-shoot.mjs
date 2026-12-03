// node docs/prototypes/levelup/veiled-shoot.mjs [before-dir] [out] (Session 2975): the Veiled Merchant's gold-dotted mantle. Two rows, the builder served from
// before-dir above (a copy of this folder, e.g. from `git archive origin/main docs/prototypes/levelup`, with mh/ beside it) and this folder below,
// each his whole figure from the front, his head and shoulders, and his mantle from the front three-quarter close to. Writes veiled-2975.jpg. Needs the pack: python3 mh_pack.py.
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), beforeDir = path.resolve(process.argv[2] || here), out = path.resolve(here, process.argv[3] || 'veiled-2975.jpg');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.bin': 'application/octet-stream' };
const serve = root => { const s = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) && q.url.startsWith('/mh/')) f = path.join(here, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); return new Promise(ok => s.listen(0, () => ok(s))); };
const srvs = [await serve(beforeDir), await serve(here)], launch = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };
if (!fs.existsSync(chromium.executablePath()) && fs.existsSync('/opt/pw-browsers/chromium')) launch.executablePath = '/opt/pw-browsers/chromium';
const browser = await chromium.launch(launch), W = 420, H = 560, SHOTS = [['full', 0], ['head', .4, 0, .8], ['full', .6, 0, 2.2]];
const shot = async (port, view, turn, bird = 0, zoom = 1) => { const page = await browser.newPage({ viewport: { width: W, height: H } }); const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.goto(`http://localhost:${port}/builder.html?w=${W}&h=${H}&still&view=${view}&turn=${turn}&bird=${bird}&zoom=${zoom}&cast=${encodeURIComponent('Veiled')}`); await page.waitForFunction(() => window.__done || window.__err, null, { timeout: 900000 });
  const info = await page.evaluate(() => { document.getElementById('note').style.display = 'none'; window.__render(); return window.__stats ? { tris: window.__stats.tris, draws: window.__stats.draws } : null; });
  const url = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/jpeg', .9)); await page.close(); if (errs.length) console.log(errs.slice(0, 2)); return { url, info }; };
const rows = []; for (const s of srvs) { const r = []; for (const [v, t, b, z] of SHOTS) r.push(await shot(s.address().port, v, t, b, z)); rows.push(r); console.log(JSON.stringify(r[0].info)); }
const page = await browser.newPage({ viewport: { width: W * SHOTS.length, height: H * 2 } });
const jpg = await page.evaluate(async ({ rows, W, H }) => { const c = document.createElement('canvas'); c.width = W * rows[0].length; c.height = H * rows.length; const x = c.getContext('2d');
  for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const im = new Image(); im.src = rows[j][i].url; await im.decode(); x.drawImage(im, i * W, j * H); }
  x.font = 'bold 22px sans-serif'; x.fillStyle = '#fff'; x.fillText('before', 12, 30); x.fillText('now', 12, H + 30); return c.toDataURL('image/jpeg', .86); }, { rows: rows.map(r => r.map(s => ({ url: s.url }))), W, H });
fs.writeFileSync(out, Buffer.from(jpg.split(',')[1], 'base64')); console.log('wrote', out); await browser.close(); for (const s of srvs) s.close();
