// node docs/prototypes/levelup/cloakfront-shoot.mjs (Session 2963): Fiontán's cloak, the critic's 3 Dec note (two flat boards down his sides).
// Two rows: main's cloak (worn back at 1.3 on both sides) and now (1.0 over the shoulders' fronts, the staff's side from the shoulder's top),
// each from the front three-quarter on the staff's side, the front, the other three-quarter and the back. Writes cloakfront-2963.jpg.
// Main's row is drawn with the staff's side at 1.3 by asking `cloakBack: 1.3` (the staff's side never opens less than 1.4 now, so the row
// differs from main by that 0.1 rad on the right). Needs the people's pack: python3 docs/prototypes/levelup/mh_pack.py (generated, not committed).
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.bin': 'application/octet-stream' };
const srv = http.createServer((q, r) => { const f = path.join(here, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(here) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(ok => srv.listen(0, ok)); const port = srv.address().port, launch = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };
if (!fs.existsSync(chromium.executablePath()) && fs.existsSync('/opt/pw-browsers/chromium')) launch.executablePath = '/opt/pw-browsers/chromium';
const browser = await chromium.launch(launch), W = 420, H = 700, TURNS = [.6, 0, -.6, 3.14];
const shot = async (dress, turn) => { const page = await browser.newPage({ viewport: { width: W, height: H } }); const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.goto(`http://localhost:${port}/builder.html?w=${W}&h=${H}&still&view=full&turn=${turn}&cast=${encodeURIComponent('Fiontán')}&dress=${encodeURIComponent(JSON.stringify(dress))}`); await page.waitForFunction(() => window.__done || window.__err, null, { timeout: 900000 });
  const info = await page.evaluate(() => { document.getElementById('note').style.display = 'none'; window.__render(); return window.__builder?.person?.cloak || null; });
  const url = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/jpeg', .9)); await page.close(); if (errs.length) console.log(errs.slice(0, 2)); return { url, info }; };
const rows = []; for (const dress of [{ cloakBack: 1.3 }, {}]) { const r = []; for (const t of TURNS) r.push(await shot(dress, t)); rows.push(r); console.log(JSON.stringify(r[0].info)); }
const page = await browser.newPage({ viewport: { width: W * TURNS.length, height: H * 2 } });
const jpg = await page.evaluate(async ({ rows, W, H }) => { const c = document.createElement('canvas'); c.width = W * rows[0].length; c.height = H * rows.length; const x = c.getContext('2d');
  for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const im = new Image(); im.src = rows[j][i].url; await im.decode(); x.drawImage(im, i * W, j * H); }
  x.font = 'bold 22px sans-serif'; x.fillStyle = '#fff'; x.fillText('main: worn back at 1.3, two boards', 12, 30); x.fillText('now: over the shoulders\' fronts (1.0), staff side 1.4', 12, H + 30); return c.toDataURL('image/jpeg', .86); }, { rows: rows.map(r => r.map(s => ({ url: s.url }))), W, H });
fs.writeFileSync(path.join(here, 'cloakfront-2963.jpg'), Buffer.from(jpg.split(',')[1], 'base64')); console.log('wrote cloakfront-2963.jpg'); await browser.close(); srv.close();
