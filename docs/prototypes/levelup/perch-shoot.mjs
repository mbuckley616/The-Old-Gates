// node docs/prototypes/levelup/perch-shoot.mjs [out] (Session 3079): a bird perched on a branch. Two rows from the bestiary: the owl standing
// on the ground beside it perched (side, front, behind, its foot), then the raven, the crow and the crag hawk perched (side) and the raven's foot;
// and (Session 3087) each foot from its outer side, for the hind toe.
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), out = path.resolve(here, process.argv[2] || 'perch-3079.jpg');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const srv = await new Promise(ok => { const s = http.createServer((q, r) => { const f = path.join(here, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); s.listen(0, () => ok(s)); });
const launch = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };
if (!fs.existsSync(chromium.executablePath()) && fs.existsSync('/opt/pw-browsers/chromium')) launch.executablePath = '/opt/pw-browsers/chromium';
const browser = await chromium.launch(launch), W = 420, H = 420;
const ROWS = [['plan=owl&gait=stand&cam=front', 'plan=owl&gait=perch&cam=head', 'plan=owl&gait=perch&cam=front', 'plan=owl&gait=perch&cam=back', 'plan=owl&gait=perch&cam=foot'],
  ['plan=raven&gait=stand&cam=front', 'plan=raven&gait=perch&cam=front', 'plan=crow&gait=perch&cam=back', 'plan=craghawk&gait=perch&cam=front', 'plan=raven&gait=perch&cam=foot'],
  // Session 3087: the hind toe, each foot from its outer side (the raven standing, then the four perched)
  ['plan=raven&gait=stand&cam=footside', 'plan=raven&gait=perch&cam=footside', 'plan=crow&gait=perch&cam=footside', 'plan=craghawk&gait=perch&cam=footside', 'plan=owl&gait=perch&cam=footside']];
const rows = []; for (const R of ROWS) { const r = []; for (const v of R) { const page = await browser.newPage({ viewport: { width: W, height: H } }); page.on('pageerror', e => console.log(String(e)));
    await page.goto(`http://localhost:${srv.address().port}/creatures.html?view=one&still&w=${W}&h=${H}&${v}`); await page.waitForFunction(() => window.__done || window.__err, null, { timeout: 600000 });
    r.push(await page.evaluate(() => document.querySelector('canvas').toDataURL('image/jpeg', .9))); await page.close(); } rows.push(r); }
const page = await browser.newPage({ viewport: { width: W * 5, height: H * ROWS.length } });
const jpg = await page.evaluate(async ({ rows, W, H, ROWS }) => { const c = document.createElement('canvas'); c.width = W * rows[0].length; c.height = H * rows.length; const x = c.getContext('2d'); x.font = 'bold 18px sans-serif'; x.fillStyle = '#fff';
  for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const im = new Image(); im.src = rows[j][i]; await im.decode(); x.drawImage(im, i * W, j * H); x.fillText(ROWS[j][i].replace(/plan=|gait=|cam=/g, '').replace(/&/g, ' '), i * W + 10, j * H + 26); }
  return c.toDataURL('image/jpeg', .86); }, { rows, W, H, ROWS });
fs.writeFileSync(out, Buffer.from(jpg.split(',')[1], 'base64')); console.log('wrote', out); await browser.close(); srv.close();
