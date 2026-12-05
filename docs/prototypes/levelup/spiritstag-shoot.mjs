// node docs/prototypes/levelup/spiritstag-shoot.mjs [out] (Session 3051): the spirit stag as Michael chose it (#2430 C, a stag of light), now built
// from the creature kit's own plan (`PLANS.spiritstag`, `SPIRIT_POOL`): spiritstag.html?mode=drawn in its clearing, close, wide and far, no people.
// Writes spiritstag-3051.jpg.
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), out = path.resolve(here, process.argv[2] || 'spiritstag-3051.jpg');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(here, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(here) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(ok => srv.listen(0, ok)); const port = srv.address().port, launch = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };
if (!fs.existsSync(chromium.executablePath()) && fs.existsSync('/opt/pw-browsers/chromium')) launch.executablePath = '/opt/pw-browsers/chromium';
const browser = await chromium.launch(launch), W = 640, H = 400, CAMS = ['close', 'wide', 'far'], urls = [];
for (const cam of CAMS) { const page = await browser.newPage({ viewport: { width: W, height: H } }); const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.goto(`http://localhost:${port}/spiritstag.html?mode=drawn&cam=${cam}&nopeople&still&w=${W}&h=${H}`); await page.waitForFunction(() => window.__done || window.__err, null, { timeout: 900000 });
  console.log(cam, JSON.stringify(await page.evaluate(() => window.__stats || null)), errs.slice(0, 2));
  urls.push(await page.evaluate(() => { const n = document.getElementById('note'); if (n) n.style.display = 'none'; window.__render && window.__render(); return document.querySelector('canvas').toDataURL('image/jpeg', .9); })); await page.close(); }
const page = await browser.newPage({ viewport: { width: W * CAMS.length, height: H } });
const jpg = await page.evaluate(async ({ urls, W, H }) => { const c = document.createElement('canvas'); c.width = W * urls.length; c.height = H; const x = c.getContext('2d');
  for (let i = 0; i < urls.length; i++) { const im = new Image(); im.src = urls[i]; await im.decode(); x.drawImage(im, i * W, 0); } return c.toDataURL('image/jpeg', .86); }, { urls, W, H });
fs.writeFileSync(out, Buffer.from(jpg.split(',')[1], 'base64')); console.log('wrote', out); await browser.close(); srv.close();
