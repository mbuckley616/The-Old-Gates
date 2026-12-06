// node docs/prototypes/levelup/stow-shoot.mjs before-dir [out] (Session 3072): a folded wing along the body's own line. Two rows, the bestiary served
// from before-dir above (a copy of this folder, e.g. `git archive origin/main docs/prototypes/levelup | tar -x -C /tmp/before`, with this bestiary.js
// for cam=backclose) and this folder below: the owl from behind, close behind and from the side, the goose close behind, the raven from behind.
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), beforeDir = path.resolve(process.argv[2] || here), out = path.resolve(here, process.argv[3] || 'stow-3072.jpg');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const serve = root => new Promise(ok => { const s = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); s.listen(0, () => ok(s)); });
const srvs = [await serve(beforeDir), await serve(here)], launch = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };
if (!fs.existsSync(chromium.executablePath()) && fs.existsSync('/opt/pw-browsers/chromium')) launch.executablePath = '/opt/pw-browsers/chromium';
const browser = await chromium.launch(launch), W = 420, H = 420, SHOTS = ['plan=owl&cam=back', 'plan=owl&cam=backclose', 'plan=owl&cam=side', 'plan=goose&cam=backclose', 'plan=raven&cam=back'];
const rows = []; for (const s of srvs) { const r = []; for (const v of SHOTS) { const page = await browser.newPage({ viewport: { width: W, height: H } }); page.on('pageerror', e => console.log(String(e)));
    await page.goto(`http://localhost:${s.address().port}/creatures.html?view=one&still&w=${W}&h=${H}&gait=stand&${v}`); await page.waitForFunction(() => window.__done || window.__err, null, { timeout: 600000 });
    r.push(await page.evaluate(() => document.querySelector('canvas').toDataURL('image/jpeg', .9))); await page.close(); } rows.push(r); }
const page = await browser.newPage({ viewport: { width: W * SHOTS.length, height: H * 2 } });
const jpg = await page.evaluate(async ({ rows, W, H, SHOTS }) => { const c = document.createElement('canvas'); c.width = W * rows[0].length; c.height = H * rows.length; const x = c.getContext('2d'); x.font = 'bold 18px sans-serif'; x.fillStyle = '#fff';
  for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const im = new Image(); im.src = rows[j][i]; await im.decode(); x.drawImage(im, i * W, j * H); x.fillText((j ? 'now ' : 'main ') + SHOTS[i].replace(/plan=|cam=/g, '').replace('&', ' '), i * W + 10, j * H + 26); }
  return c.toDataURL('image/jpeg', .86); }, { rows, W, H, SHOTS });
fs.writeFileSync(out, Buffer.from(jpg.split(',')[1], 'base64')); console.log('wrote', out); await browser.close(); for (const s of srvs) s.close();
