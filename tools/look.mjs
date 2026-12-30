// The look's fixed views (backlog 0.2): the views of docs/look/vale/views.json drawn at High, each laid beside the concept
// art it is to be judged against, so the whole frame is judged against the art and never one object against one image.
// A view names its art (Session 3177): the art of its own subject first and large, then what else shows that subject, and
// last its panel of the art direction (P10b, OG-147), which until then was all a view stood beside. docs/rules/checks.md, "Judging
// the look", says when to run it.
//
//   node tools/look.mjs                        every view, this checkout, into docs/look/vale/
//   node tools/look.mjs --views=river,night    some of them
//   node tools/look.mjs --before=origin/main   that commit as well: before | this build | the art | more of the art
//   node tools/look.mjs --out=tests/out/look   somewhere else (tests/out is not committed)
//   node tools/look.mjs --quality=1            another level (0 low, 1 middle, 2 high, the default)
//
// Not a suite: it checks nothing and never runs in CI. It draws on software GL, as the suites do, so a cloud session and a
// laptop make the same picture; a view takes a few seconds. Each picture is the world's frame alone: no player, no HUD.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { root } from './serve.mjs';
import { open } from '../tests/lib/kit.mjs';

const arg = (k, d) => { const a = process.argv.find((s) => s.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const LIST = JSON.parse(fs.readFileSync(path.join(root, 'docs', 'look', 'vale', 'views.json'), 'utf8'));
const only = arg('views', '') ? arg('views').split(',') : null;
const views = LIST.views.filter((v) => !only || only.includes(v.id));
if (!views.length) { console.log('no such view; the list: ' + LIST.views.map((v) => v.id).join(', ')); process.exit(1); }
const quality = Number(arg('quality', 2)), before = arg('before', '');
const out = path.resolve(root, arg('out', path.join('docs', 'look', 'vale')));
const W = 1280, H = 720;

// a commit's game, unpacked under tests/tmp (not committed) where the same server reaches it
function unpack(ref) {
  if (!/^[\w./~^@-]+$/.test(ref)) { console.log('not a commit: ' + ref); process.exit(1); }
  const rel = 'tests/tmp/look-before', dir = path.join(root, rel);
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const has = execSync(`git ls-tree --name-only ${ref}`, { cwd: root, encoding: 'utf8' }).split(/\r?\n/);
  const paths = ['index.html', 'src', 'ui', 'ui.css', 'vendor', 'fonts'].filter((p) => has.includes(p));
  execSync(`git archive --format=tar -o ${rel}/game.tar ${ref} ${paths.join(' ')}`, { cwd: root });
  execSync('tar -xf game.tar', { cwd: dir }); fs.rmSync(path.join(dir, 'game.tar'));
  return rel + '/';
}

// one view, in the page: the world set to the view's moment, the camera put where the view says, one frame drawn
function shot(v) {
  if (!G.jump(v.jump)) return { err: 'no jump-in called ' + v.jump };
  const p = G.player, vale = G.zone === 'vale', ground = (x, z) => (vale ? Math.max(G.Land.heightAt(x, z), 0) : 0);
  const point = (a) => new THREE.Vector3(a[0], ground(a[0], a[2]) + a[1], a[2]);
  const pos = point(v.cam), at = point(v.look), fov = v.fov || 58;
  // the clock that moves the clouds and the wind stands at the same second every time, so two sheets differ by the build
  // alone (the twentieth second: of those tried, the one with the most cloud in the vale's sky)
  G.t = 20;
  if (v.hour !== undefined) G.sky.hour = v.hour;
  // the player stands unseen under the camera: shadows, lamps and the near grass follow the player
  G.go(v.cam[0], v.cam[2]); p.rig.root.visible = false; if (p.cape) p.cape.mesh.visible = false;
  G.cam.frame(pos, at, fov, 0.01); G.cam.cutK = 1; G.cam.fov = fov; G.cam.trauma = 0;
  // three seconds undrawn, for the fade, the chimney smoke and the fires to settle; then the hour again, and the frame
  G.noDraw = true; G.run(180, 1 / 60);
  if (v.hour !== undefined) G.sky.hour = v.hour;
  G.noDraw = false; G.step(1e-4);
  const info = G.renderer.info.render;
  return { url: G.renderer.domElement.toDataURL('image/jpeg', 0.92), at: pos.toArray().map(Math.round), calls: info.calls, tris: info.triangles };
}

// one build: every view of it, each a JPEG data URL
async function shoot(page, base, label) {
  const shots = {};
  await page.goto(base + '?jump=' + views[0].jump);
  await page.waitForFunction(() => window.G && G.step && G.started, null, { timeout: 120000 });
  await page.evaluate((q) => { G.manual = true; G.testing = true; G.setQuality(q); }, quality);
  for (const v of views) {
    const t0 = Date.now();
    let r; try { r = await page.evaluate(shot, v); } catch (e) { r = { err: String(e.message || e).split('\n')[0] }; }
    if (r.err) { console.log(`  ${label}: ${v.id}: ${r.err}`); continue; }
    shots[v.id] = r.url;
    console.log(`  ${label}: ${v.id} from ${r.at.join(', ')}: ${r.calls} draws, ${r.tris.toLocaleString('en')} triangles, ${Math.round((Date.now() - t0) / 1000)} s`);
  }
  const errs = await page.evaluate(() => G.errs);
  for (const e of errs) console.log(`  ${label}: the page said: ${e}`);
  return shots;
}

// the sheets, in the page: [before |] this build | the view's first piece of art | the rest of its art, one sheet a view
async function compose([list, builds, art]) {
  const img = (u) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = u; });
  const A = {}, TW = 960, TH = 540, PAD = 8, HEAD = 30, sheets = {}; for (const k in art) A[k] = await img(art[k]);
  const head = (x, text, dx) => { x.fillStyle = '#e9e2d0'; x.font = '17px Georgia, serif'; x.fillText(text, dx + 4, 21); };
  // one piece of art, whole, as large as its place takes it; a small one carries its name over it
  const piece = (x, a, dx, dy, w, h, named) => {
    x.fillStyle = '#000'; x.fillRect(dx, dy, w, h); const i = A[a.of], top = named ? 24 : 0; if (!i) return;
    const [bx, by, bw, bh] = a.box, s = Math.min(w / bw, (h - top) / bh);
    x.drawImage(i, bx, by, bw, bh, dx + (w - bw * s) / 2, dy + top + (h - top - bh * s) / 2, bw * s, bh * s);
    if (named) { x.fillStyle = '#e9e2d0'; x.font = '14px Georgia, serif'; x.fillText(a.of + ' — ' + a.name, dx + 6, dy + 17, w - 12); }
  };
  for (const v of list) {
    const rest = v.art.slice(1, 5), n = builds.length + 1 + (rest.length ? 1 : 0), c = document.createElement('canvas'); c.width = n * TW + (n - 1) * PAD; c.height = TH + HEAD;
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = '#1b1712'; x.fillRect(0, 0, c.width, c.height);
    for (let k = 0; k < builds.length; k++) {
      const dx = k * (TW + PAD), i = builds[k].shots[v.id] ? await img(builds[k].shots[v.id]) : null;
      if (i) x.drawImage(i, dx, HEAD, TW, TH); else { x.fillStyle = '#333'; x.fillRect(dx, HEAD, TW, TH); }
      head(x, v.title + ' — ' + builds[k].label, dx);
    }
    // the art of the view's own subject, as large as a tile takes it; then the rest in one more tile, whole, halved or quartered
    let dx = builds.length * (TW + PAD);
    piece(x, v.art[0], dx, HEAD, TW, TH, false); head(x, v.art[0].of + ' — ' + v.art[0].name, dx);
    if (rest.length) {
      dx += TW + PAD; const cols = rest.length > 1 ? 2 : 1, rows = rest.length > 2 ? 2 : 1, w = (TW - (cols - 1) * PAD) / cols, h = (TH - (rows - 1) * PAD) / rows;
      rest.forEach((a, k) => piece(x, a, dx + (k % cols) * (w + PAD), HEAD + Math.floor(k / cols) * (h + PAD), w, h, true));
      head(x, rest.some((a) => a.of === 'OG-147') ? 'More of its art, and its panel of the art direction' : 'More of its art', dx);
    }
    sheets[v.id] = c.toDataURL('image/jpeg', 0.86);
  }
  return sheets;
}

// the contact sheet, in the page: every view's sheet at half size, one under the other
async function contact(urls) {
  const img = (u) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = u; });
  const ims = (await Promise.all(urls.map(img))).filter(Boolean), c = document.createElement('canvas');
  c.width = Math.max(...ims.map((i) => i.width)) / 2; c.height = ims.reduce((h, i) => h + i.height / 2, 0);
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = '#1b1712'; x.fillRect(0, 0, c.width, c.height);
  let y = 0; for (const i of ims) { x.drawImage(i, 0, y, i.width / 2, i.height / 2); y += i.height / 2; }
  return c.toDataURL('image/jpeg', 0.86);
}

const builds = [];
if (before) builds.push({ label: before, path: unpack(before) });
builds.push({ label: 'this build, ' + (['Low', 'Middle', 'High'][quality] || 'quality ' + quality), path: '' });
const game = await open({ width: W, height: H });
const jpeg = (f) => 'data:image/jpeg;base64,' + fs.readFileSync(f).toString('base64');
const write = (name, url) => fs.writeFileSync(path.join(out, name + '.jpg'), Buffer.from(url.split(',')[1], 'base64'));
try {
  game.page.on('pageerror', (e) => console.log('  page error: ' + String(e.message).slice(0, 200)));
  for (const b of builds) b.shots = await shoot(game.page, game.url + b.path, b.label);
  const art = {}; for (const v of views) for (const a of v.art) art[a.of] = art[a.of] || jpeg(path.join(root, 'docs', 'art', '_full', a.of + '.jpg'));
  const sheets = await game.page.evaluate(compose, [views, builds.map((b) => ({ label: b.label, shots: b.shots })), art]);
  fs.mkdirSync(out, { recursive: true });
  for (const [k, u] of Object.entries(sheets)) write(k, u);
  // the contact sheet holds every view in the list's order: the ones just drawn, and the others as they last stood here
  const all = LIST.views.map((v) => path.join(out, v.id + '.jpg')).filter((f) => fs.existsSync(f));
  write('contact', await game.page.evaluate(contact, all.map(jpeg)));
  console.log(`sheets in ${path.relative(root, out).replace(/\\/g, '/')}: ${Object.keys(sheets).join(', ')}, and contact (${all.length} views)`);
} finally { await game.close(); }
process.exit(0);
