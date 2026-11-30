// node docs/prototypes/levelup/settings-shoot.mjs (concept artist, 30 Nov 2026): serves docs/prototypes/, opens settings.html at
// 1920×1080 in the test Chromium (software GL) once, and photographs the sheet at each level (settings-sheet-a|b|c.jpg), the HUD
// at each of B's levels (settings-full|quiet|clear.jpg), Full at 150% (settings-text150.jpg), in high contrast
// (settings-contrast.jpg), Quiet at both (settings-quiet-hc150.jpg), and a close sheet of the lower left and the prompt at 1:1
// for 100/125/150% without and with high contrast (settings-close.jpg).
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.bin': 'application/octet-stream' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const launch = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }; if (!fs.existsSync(chromium.executablePath()) && fs.existsSync('/opt/pw-browsers/chromium')) launch.executablePath = '/opt/pw-browsers/chromium';
const browser = await chromium.launch(launch); const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const errs = []; page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
const t0 = Date.now(); await page.goto(`http://localhost:${srv.address().port}/levelup/settings.html?still&w=1920&h=1080`);
await page.waitForFunction(() => window.__settings || window.__err, null, { timeout: 900000 }).catch(e => errs.push('timeout ' + e.message));
console.log('loaded', ((Date.now() - t0) / 1000).toFixed(0) + 's', errs.slice(0, 6), await page.evaluate(() => String(window.__err || '')));
await page.evaluate(() => document.getElementById('note').style.display = 'none');
const show = async o => { await page.evaluate(o => window.settingsShow(o), o); await page.waitForTimeout(200); };
const shot = async (o, file) => { await show(o); await page.screenshot({ path: path.join(here, file), type: 'jpeg', quality: 90 }); console.log(file, JSON.stringify(await page.evaluate(v => window.__stats[v], o.view === 'sheet' ? 'sheet' : 'play'))); };
for (const l of ['a', 'b', 'c']) await shot({ view: 'sheet', level: l }, `settings-sheet-${l}.jpg`);
for (const h of ['full', 'quiet', 'clear']) await shot({ view: 'play', hud: h, text: 100, contrast: 0, hold: 1 }, `settings-${h}.jpg`);
await shot({ view: 'play', hud: 'full', text: 150, contrast: 0, hold: 1 }, 'settings-text150.jpg');
await shot({ view: 'play', hud: 'full', text: 100, contrast: 1, hold: 1 }, 'settings-contrast.jpg');
await shot({ view: 'play', hud: 'quiet', text: 150, contrast: 1, hold: 2 }, 'settings-quiet-hc150.jpg');
// the close sheet: the lower left (ledger and vitals) and the prompt, 1:1, at each text size, plain then high contrast
const crops = [];
for (const c of [0, 1]) for (const t of [100, 125, 150]) { await show({ view: 'play', hud: 'full', text: t, contrast: c, hold: 1 });
  const a = (await page.screenshot({ type: 'png', clip: { x: 0, y: 1080 - 520, width: 1000, height: 520 } })).toString('base64');
  const b = (await page.screenshot({ type: 'png', clip: { x: 960 - 500, y: 560, width: 1000, height: 90 } })).toString('base64');
  crops.push({ a, b, lab: `${t}%${c ? ' · high contrast' : ''}` }); }
const sheet = await browser.newPage({ viewport: { width: 1000 * 3 + 8, height: (520 + 90 + 4) * 2 + 4 } });
await sheet.setContent(`<body style="margin:0;background:#0d1014;display:grid;grid-template-columns:repeat(3,1000px);gap:4px">${crops.map(c => `<div style="position:relative"><img src="data:image/png;base64,${c.b}" style="display:block;margin-bottom:4px"><img src="data:image/png;base64,${c.a}" style="display:block"><span style="position:absolute;right:14px;top:100px;font:600 22px Georgia,serif;color:#f3ead6;text-shadow:0 1px 3px #000,0 0 8px #000">${c.lab}</span></div>`).join('')}</body>`);
await sheet.screenshot({ path: path.join(here, 'settings-close.jpg'), type: 'jpeg', quality: 88, fullPage: true });
console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', JSON.stringify(await page.evaluate(() => window.__stats)).slice(0, 600), 'errs', errs.slice(0, 6));
await browser.close(); srv.close();
