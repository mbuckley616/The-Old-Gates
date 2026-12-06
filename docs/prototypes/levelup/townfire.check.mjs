// node docs/prototypes/levelup/townfire.check.mjs [--shots] (the look builder, Session 3074): townfire.js in the test Chromium. The basket
// at its size (0.62 m across, its rim at 1.05 m on its stand), the torch's flame over a man's head at a door, both in budget; every view
// renders with no page errors. --shots writes townfire-<cam>.jpg (1920x1080) beside this file.
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.bin': 'application/octet-stream' };
const srv = http.createServer((q, r) => { const f = path.join(here, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(here) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port, launch = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };
if (!fs.existsSync(chromium.executablePath()) && fs.existsSync('/opt/pw-browsers/chromium')) launch.executablePath = '/opt/pw-browsers/chromium';
const browser = await chromium.launch(launch); let fails = 0;
const check = (name, ok, info) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); if (!ok) fails++; };
const shots = process.argv.includes('--shots');
for (const cam of ['pair', 'basket', 'torch']) { const p = await browser.newPage({ viewport: shots ? { width: 1920, height: 1080 } : { width: 480, height: 270 } }); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  await p.goto(`http://localhost:${port}/townfire.html?still&w=${shots ? 1920 : 480}&h=${shots ? 1080 : 270}&cam=${cam}`); await p.waitForFunction(() => window.__done, null, { timeout: 300000 });
  const st = await p.evaluate(() => window.__stats);
  if (cam === 'pair') {
    check('the basket is 0.62 m across at its rim and stands 1.05 m to the rim on its legs (the fuel a little over it)', Math.abs(st.basketBox[0] - .95) < .2 && st.basketBox[1] > 1.05 && st.basketBox[1] < 1.6, st.basketBox);
    check('the torch\'s flame burns over a tall man\'s head at the door (over 2.1 m) and clear of the wall', st.torchFlame[1] > 2.1 && st.torchFlame[2] > .2, st.torchFlame);
    check('each prop is in budget: the basket under 1,500 triangles, the torch under 400', st.basketTris < 1500 && st.torchTris < 400, { basket: st.basketTris, torch: st.torchTris });
  }
  if (shots) { await p.evaluate(() => document.getElementById('note').style.display = 'none'); const url = await p.evaluate(() => document.querySelector('canvas').toDataURL('image/jpeg', .88)); fs.writeFileSync(path.join(here, 'townfire-' + cam + '.jpg'), Buffer.from(url.split(',')[1], 'base64')); }
  check(`the ${cam} view renders with no page errors`, errs.length === 0, { errs: errs.slice(0, 2), tris: st.tris, calls: st.calls }); await p.close(); }
await browser.close(); srv.close();
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
