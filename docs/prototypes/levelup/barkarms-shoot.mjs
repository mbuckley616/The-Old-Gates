// node docs/prototypes/levelup/barkarms-shoot.mjs [above-dress-json] [below-dress-json] [out] (Session 2955): Bláthnat's bark on her forearms. Two rows, her cast
// dress with the given override above (default {"sleevesRolled":false}) and her cast (with the second override, default none) below, each from the front three-quarter,
// the side, her hands and the other side. Writes barkarms-2955.jpg. Needs the people's pack: python3 docs/prototypes/levelup/mh_pack.py.
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.bin': 'application/octet-stream' };
const before = JSON.parse(process.argv[2] || '{"sleevesRolled":false}'), after = JSON.parse(process.argv[3] || '{}'), out = path.resolve(here, process.argv[4] || 'barkarms-2955.jpg');
const srv = http.createServer((q, r) => { const f = path.join(here, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(here) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(ok => srv.listen(0, ok)); const port = srv.address().port, launch = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };
if (!fs.existsSync(chromium.executablePath()) && fs.existsSync('/opt/pw-browsers/chromium')) launch.executablePath = '/opt/pw-browsers/chromium';
const browser = await chromium.launch(launch), W = 420, H = 600, SHOTS = [['full', .6], ['full', 1.9], ['hand', .3], ['full', 4.4]];
const shot = async (dress, view, turn) => { const page = await browser.newPage({ viewport: { width: W, height: H } }); const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.goto(`http://localhost:${port}/builder.html?w=${W}&h=${H}&still&view=${view}&turn=${turn}&cast=${encodeURIComponent('Bláthnat')}&dress=${encodeURIComponent(JSON.stringify(dress))}`); await page.waitForFunction(() => window.__done || window.__err, null, { timeout: 900000 });
  const info = await page.evaluate(() => { document.getElementById('note').style.display = 'none'; window.__render(); return window.__stats ? { tris: window.__stats.tris, draws: window.__stats.draws } : null; });
  const url = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/jpeg', .9)); await page.close(); if (errs.length) console.log(errs.slice(0, 2)); return { url, info }; };
const rows = []; for (const d of [before, after]) { const r = []; for (const [v, t] of SHOTS) r.push(await shot(d, v, t)); rows.push(r); console.log(JSON.stringify(r[0].info)); }
const page = await browser.newPage({ viewport: { width: W * SHOTS.length, height: H * 2 } });
const jpg = await page.evaluate(async ({ rows, W, H, lab, lab2 }) => { const c = document.createElement('canvas'); c.width = W * rows[0].length; c.height = H * rows.length; const x = c.getContext('2d');
  for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const im = new Image(); im.src = rows[j][i].url; await im.decode(); x.drawImage(im, i * W, j * H); }
  x.font = 'bold 22px sans-serif'; x.fillStyle = '#fff'; x.fillText(lab, 12, 30); x.fillText(lab2, 12, H + 30); return c.toDataURL('image/jpeg', .86); }, { rows: rows.map(r => r.map(s => ({ url: s.url }))), W, H, lab: 'above: ' + JSON.stringify(before), lab2: 'below: ' + (JSON.stringify(after) === '{}' ? 'her cast as it stands' : JSON.stringify(after)) });
fs.writeFileSync(out, Buffer.from(jpg.split(',')[1], 'base64')); console.log('wrote', out); await browser.close(); srv.close();
