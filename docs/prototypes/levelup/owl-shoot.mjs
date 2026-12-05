// node docs/prototypes/levelup/owl-shoot.mjs [out] [plan,plan…] (Session 3032): the tawny owl. One row a plan, each from the side, the head
// three-quarter, the head side-on and perched from the front, on the bestiary page (?view=one&still), standing. Writes owl-3032.jpg.
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), out = path.resolve(here, process.argv[2] || 'owl-3032.jpg'), plans = (process.argv[3] || 'craghawk,owl').split(',');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.bin': 'application/octet-stream' };
const srv = http.createServer((q, r) => { const f = path.join(here, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(ok => srv.listen(0, ok)); const port = srv.address().port, launch = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };
if (!fs.existsSync(chromium.executablePath()) && fs.existsSync('/opt/pw-browsers/chromium')) launch.executablePath = '/opt/pw-browsers/chromium';
const browser = await chromium.launch(launch), W = 480, H = 480, CAMS = ['side', 'head', 'headside', 'front'];
const shot = async (plan, cam) => { const page = await browser.newPage({ viewport: { width: W, height: H } }); const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.goto(`http://localhost:${port}/creatures.html?view=one&still&w=${W}&h=${H}&plan=${plan}&gait=stand&cam=${cam}`); await page.waitForFunction(() => window.__done || window.__err, null, { timeout: 600000 });
  const info = await page.evaluate(() => { const n = document.getElementById('note'); if (n) n.style.display = 'none'; window.__render && window.__render(); const s = window.__stats && window.__stats.creatures; return s; });
  const url = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/jpeg', .9)); await page.close(); if (errs.length) console.log(plan, cam, errs.slice(0, 2)); return { url, info }; };
const rows = []; for (const p of plans) { const r = []; for (const c of CAMS) r.push(await shot(p, c)); rows.push(r); console.log(p, JSON.stringify(r[0].info && r[0].info[p])); }
const page = await browser.newPage({ viewport: { width: W * CAMS.length, height: H * rows.length } });
const jpg = await page.evaluate(async ({ rows, W, H, plans }) => { const c = document.createElement('canvas'); c.width = W * rows[0].length; c.height = H * rows.length; const x = c.getContext('2d');
  for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const im = new Image(); im.src = rows[j][i]; await im.decode(); x.drawImage(im, i * W, j * H); }
  x.font = 'bold 22px sans-serif'; x.fillStyle = '#fff'; plans.forEach((p, j) => x.fillText(p, 12, j * H + 30)); return c.toDataURL('image/jpeg', .86); }, { rows: rows.map(r => r.map(s => s.url)), W, H, plans });
fs.writeFileSync(out, Buffer.from(jpg.split(',')[1], 'base64')); console.log('wrote', out); await browser.close(); srv.close();
