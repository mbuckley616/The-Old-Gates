// node docs/prototypes/levelup/goose-shoot.mjs [out] [plan:gait:cam,…] (Session 3036): the greylag goose. Each cell a plan in a gait from a
// camera, on the bestiary page (?view=one&still), four to a row. Writes goose-3036.jpg.
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), out = path.resolve(here, process.argv[2] || 'goose-3036.jpg');
const cells = (process.argv[3] || 'goose:stand:side,goose:stand:head,goose:stand:headside,goose:stand:front,goose:walk:side,goose:soar:side,goose:soar:front,goose:soar:top').split(',').map(s => s.split(':'));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.bin': 'application/octet-stream' };
const srv = http.createServer((q, r) => { const f = path.join(here, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(ok => srv.listen(0, ok)); const port = srv.address().port, launch = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };
if (!fs.existsSync(chromium.executablePath()) && fs.existsSync('/opt/pw-browsers/chromium')) launch.executablePath = '/opt/pw-browsers/chromium';
const browser = await chromium.launch(launch), W = 480, H = 480, PER = 4;
const shot = async ([plan, gait, cam]) => { const page = await browser.newPage({ viewport: { width: W, height: H } }); const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.goto(`http://localhost:${port}/creatures.html?view=one&still&w=${W}&h=${H}&plan=${plan}&gait=${gait}&cam=${cam}`); await page.waitForFunction(() => window.__done || window.__err, null, { timeout: 600000 });
  await page.evaluate(() => { const n = document.getElementById('note'); if (n) n.style.display = 'none'; window.__render && window.__render(); });
  const url = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/jpeg', .9)); await page.close(); if (errs.length) console.log(plan, gait, cam, errs.slice(0, 2)); return url; };
const urls = []; for (const c of cells) { urls.push(await shot(c)); console.log(c.join(' ')); }
const page = await browser.newPage({ viewport: { width: W * PER, height: H } });
const jpg = await page.evaluate(async ({ urls, W, H, PER, labels }) => { const rows = Math.ceil(urls.length / PER), c = document.createElement('canvas'); c.width = W * Math.min(PER, urls.length); c.height = H * rows; const x = c.getContext('2d');
  for (let i = 0; i < urls.length; i++) { const im = new Image(); im.src = urls[i]; await im.decode(); x.drawImage(im, (i % PER) * W, Math.floor(i / PER) * H); }
  x.font = 'bold 20px sans-serif'; x.fillStyle = '#fff'; labels.forEach((l, i) => x.fillText(l, (i % PER) * W + 12, Math.floor(i / PER) * H + 28)); return c.toDataURL('image/jpeg', .86); }, { urls, W, H, PER, labels: cells.map(c => c.join(' ')) });
fs.writeFileSync(out, Buffer.from(jpg.split(',')[1], 'base64')); console.log('wrote', out); await browser.close(); srv.close();
