// node docs/prototypes/levelup/maps-shoot.mjs [level-scale ...] (concept artist, 1 Dec 2026): serves docs/prototypes/, opens maps.html at
// 1920×1080 in the test Chromium (software GL) once, and photographs each level at each scale (maps-<level>-<scale>.jpg; C's region and
// local are B's), then a 1:1 close sheet of B's region and local (maps-close.jpg) and the plan at four times beside its scale bar's man
// and door (maps-scale.jpg).
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const launch = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }; if (!fs.existsSync(chromium.executablePath()) && fs.existsSync('/opt/pw-browsers/chromium')) launch.executablePath = '/opt/pw-browsers/chromium';
const browser = await chromium.launch(launch); const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const errs = []; page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
const t0 = Date.now(); await page.goto(`http://localhost:${srv.address().port}/levelup/maps.html?still&level=b&scale=world`);
await page.waitForFunction(() => window.__maps || window.__err, null, { timeout: 900000 }).catch(e => errs.push('timeout ' + e.message));
console.log('loaded', ((Date.now() - t0) / 1000).toFixed(0) + 's', errs.slice(0, 6), await page.evaluate(() => String(window.__err || '')), JSON.stringify(await page.evaluate(() => window.__stats.island)));
await page.evaluate(() => document.getElementById('note').style.display = 'none');
const only = process.argv.slice(2);
const shot = async (level, scale, file) => { const st = await page.evaluate(o => window.mapsShow(o), { level, scale }); await page.waitForTimeout(150); await page.screenshot({ path: path.join(here, file || `maps-${level}-${scale}.jpg`), type: 'jpeg', quality: 90 }); console.log(file || `maps-${level}-${scale}.jpg`, JSON.stringify(st)); };
for (const l of ['a', 'b', 'c']) for (const s of ['world', 'region', 'local']) { if (l === 'c' && s !== 'world') continue; if (only.length && !only.includes(`${l}-${s}`)) continue; await shot(l, s); }
if (!only.length || only.includes('close')) {
  const crops = []; for (const s of ['region', 'local']) { await page.evaluate(o => window.mapsShow(o), { level: 'b', scale: s }); const b = await page.evaluate(() => { const r = document.getElementById('mc').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
    crops.push((await page.screenshot({ type: 'png', clip: { x: b[0] + b[2] / 2 - 450, y: b[1] + b[3] / 2 - 300, width: 900, height: 600 } })).toString('base64')); }
  const sheet = await browser.newPage({ viewport: { width: 1804, height: 600 } });
  await sheet.setContent(`<body style="margin:0;background:#0d1014;display:flex;gap:4px">${crops.map(c => `<img src="data:image/png;base64,${c}">`).join('')}</body>`);
  await sheet.screenshot({ path: path.join(here, 'maps-close.jpg'), type: 'jpeg', quality: 90 }); console.log('maps-close.jpg');
  // the plan at 4×: the scale bar's man and door beside the houses, as the plan draws them
  await page.evaluate(o => window.mapsShow(o), { level: 'b', scale: 'local' });
  const b = await page.evaluate(() => { const r = document.getElementById('mc').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
  const z = await page.screenshot({ type: 'png', clip: { x: b[0], y: b[1] + b[3] - 150, width: 480, height: 150 } }); const m = await page.screenshot({ type: 'png', clip: { x: b[0] + b[2] / 2 - 120, y: b[1] + b[3] / 2 - 75, width: 240, height: 150 } });
  await sheet.setViewportSize({ width: 1920, height: 600 }); await sheet.setContent(`<body style="margin:0;background:#0d1014;display:flex;gap:0"><img src="data:image/png;base64,${m.toString('base64')}" style="width:960px;height:600px;image-rendering:pixelated"><img src="data:image/png;base64,${z.toString('base64')}" style="width:960px;height:300px;margin-top:150px;image-rendering:pixelated"></body>`);
  await sheet.screenshot({ path: path.join(here, 'maps-scale.jpg'), type: 'jpeg', quality: 90 }); console.log('maps-scale.jpg');
}
console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', 'errs', errs.slice(0, 6));
await browser.close(); srv.close();
