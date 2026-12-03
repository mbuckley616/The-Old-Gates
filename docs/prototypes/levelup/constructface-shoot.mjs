// node docs/prototypes/levelup/constructface-shoot.mjs (Session 2964): Fiontán's construct face, the critic's 3 Dec note (at full-body
// distance it read as the Merchant's smooth oval). Two rows, origin/main's kit (unpacked with git archive beside the pack) and this folder's:
// the face from the front and the three-quarter, and the whole man from the front three-quarter and the front. Writes constructface-2964.jpg.
// Needs the people's pack: python3 docs/prototypes/levelup/mh_pack.py (generated, not committed).
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { execSync } from 'child_process'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), repo = path.resolve(here, '../../..'), old = fs.mkdtempSync(path.join(os.tmpdir(), 'og-main-'));
execSync(`git archive origin/main docs/prototypes/levelup | tar -x -C ${old}`, { cwd: repo }); const oldDir = path.join(old, 'docs/prototypes/levelup'); fs.symlinkSync(path.join(here, 'mh'), path.join(oldDir, 'mh'));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.bin': 'application/octet-stream' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), main = u.startsWith('/main/'), root = main ? oldDir : here, f = path.join(root, main ? u.slice(5) : u);
  if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(ok => srv.listen(0, ok)); const port = srv.address().port, launch = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };
if (!fs.existsSync(chromium.executablePath()) && fs.existsSync('/opt/pw-browsers/chromium')) launch.executablePath = '/opt/pw-browsers/chromium';
const browser = await chromium.launch(launch), W = 420, H = 600, SHOTS = [['face', 0], ['face', .5], ['full', .6], ['full', 0]];
const shot = async (pre, view, turn) => { const page = await browser.newPage({ viewport: { width: W, height: H } }); const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.goto(`http://localhost:${port}${pre}/builder.html?w=${W}&h=${H}&still&view=${view}&turn=${turn}&cast=${encodeURIComponent('Fiontán')}`); await page.waitForFunction(() => window.__done || window.__err, null, { timeout: 900000 });
  const info = await page.evaluate(() => { document.getElementById('note').style.display = 'none'; window.__render(); return window.__builder?.person?.mask?.stats || null; });
  const url = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/jpeg', .9)); await page.close(); if (errs.length) console.log(errs.slice(0, 2)); return { url, info }; };
const rows = []; for (const pre of ['/main', '']) { const r = []; for (const [v, t] of SHOTS) r.push(await shot(pre, v, t)); rows.push(r); console.log(JSON.stringify(r[0].info)); }
const page = await browser.newPage({ viewport: { width: W * SHOTS.length, height: H * 2 } });
const jpg = await page.evaluate(async ({ rows, W, H }) => { const c = document.createElement('canvas'); c.width = W * rows[0].length; c.height = H * rows.length; const x = c.getContext('2d');
  for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const im = new Image(); im.src = rows[j][i].url; await im.decode(); x.drawImage(im, i * W, j * H); }
  x.font = 'bold 22px sans-serif'; x.fillStyle = '#fff'; x.fillText('main: the construct, a smooth brass oval', 12, 30); x.fillText('now: dark bronze in plates, the eyes lit pale', 12, H + 30); return c.toDataURL('image/jpeg', .86); }, { rows: rows.map(r => r.map(s => ({ url: s.url }))), W, H });
fs.writeFileSync(path.join(here, 'constructface-2964.jpg'), Buffer.from(jpg.split(',')[1], 'base64')); console.log('wrote constructface-2964.jpg'); await browser.close(); srv.close(); fs.rmSync(old, { recursive: true, force: true });
