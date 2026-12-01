// The character creator's preview (Session 188, playtest s162): framed head to knees at any height, facing you to start,
// turned by dragging or the arrow keys, and turning itself only after four seconds untouched.
import { boot, check } from './lib/game.mjs';
import fs from 'fs';
const g = await boot(); const { page } = g;
fs.mkdirSync('tests/out', { recursive: true });
await page.click('#sb'); await page.waitForTimeout(1500);
// what the preview camera sees: the figure's head top and knee height in the canvas's own frame, and which way the face points
const look = () => page.evaluate(() => { const R = CCL.rig, c = CCL.c; R.root.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(R.rig.mesh);
  const v = new THREE.Vector3(0, bb.max.y, 0).project(c), k = new THREE.Vector3(0, bb.max.y * .245, 0).project(c), so = new THREE.Vector3(0, Math.min(0, bb.min.y), 0).project(c);
  const head = new THREE.Vector3(), eye = new THREE.Vector3(); R.rig.B.head.getWorldPosition(head); const e0 = R.rig.eyes[0], e1 = R.rig.eyes[1]; eye.set((e0[0] + e1[0]) / 2, (e0[1] + e1[1]) / 2, (e0[2] + e1[2]) / 2); R.rig.B.head.localToWorld(eye);
  const toCam = new THREE.Vector3().subVectors(c.position, head).setY(0).normalize(), face = new THREE.Vector3().subVectors(eye, head).setY(0).normalize();
  return { topY: +v.y.toFixed(3), kneeY: +k.y.toFixed(3), soleY: +so.y.toFixed(3), facing: +face.dot(toCam).toFixed(2), yaw: +CCL.yaw.toFixed(3) }; });
// the page's own clock since the preview was shown (CCL.touch), so a hold read after a page blocked for seconds is judged by the rule
const since = () => page.evaluate(() => Math.round(performance.now() - CCL.touch));
const open0 = Object.assign(await look(), { since: await since() });
// S2900 — the one sheet's window is tall (300 × 470) and shows the figure whole, crown to sole, where the old 200 × 250 framed head to knees
check('the preview starts facing you, the whole figure inside the frame, crown to sole', open0.facing > .85 && open0.topY < .95 && open0.topY > .6 && open0.soleY > -1 && open0.soleY < -.8, open0);
// S2813: the creator draws its people's and builds' pictures one at a time after it opens (S2805, S2806), each holding the page
// 0.8-1 s on software GL, about 9 s in all here, while the grid reflows round them. Wait for them, so the clicks land where they aim.
const pics = await page.waitForFunction(() => { const pg = document.getElementById('cc-people-grid'); if (!pg || typeof CC_PP === 'undefined') return null;
  const pp = [...pg.querySelectorAll('button')].filter(b => b.dataset.pp), drawn = pp.filter(b => b.dataset.stature).length;
  const builds = typeof CC_BUILDS === 'undefined' ? 0 : CC_BUILDS.length, sil = Object.keys(CC_PP.sil).length;
  return drawn === pp.length && sil >= builds ? { people: drawn, builds: sil } : null; }, null, { timeout: 180000, polling: 500 }).then(h => h.jsonValue()).catch(e => ({ timeout: String(e).slice(0, 80) }));
console.log('pictures drawn', JSON.stringify(pics), 'since shown', await since(), 'ms');
// S2815 (the critic's s2129): a fresh look wears its seed's stature, and the Height row, the preview and your own people's card read it alike
const ht = await page.evaluate(() => { const m = document.querySelector('#cc-look-rows .cc-height-m'), pp = window._ccPeople || 'gatelander', b = document.querySelector('#cc-people-grid button[data-pp="' + pp + '"]');
  const R = CCL.rig; return { row: m ? m.textContent : null, card: b ? b.dataset.stature : null, you: R && R.rig.hbG ? +HB.statureOf(R.rig.hbG).toFixed(3) : null, tall: window._ccLook.tall }; });
if (ht.row) check('at open, the Height row, the figure and your people\'s card show one height to the centimetre', ht.card != null && ht.you != null && Math.abs(parseFloat(ht.row) - ht.you) < .006 && Math.abs(+ht.card - ht.you) < .006, ht);
// still for the first seconds: it does not turn itself while it was just shown. Shown again through the creator's own path
// (ccLookRebuild, which every choice runs), with the pictures already drawn, so nothing holds the page through the hold.
await page.evaluate(() => { CCL.yaw = 0; ccLookRebuild(); });
await page.waitForTimeout(1500); const still = Object.assign(await look(), { since: await since() });
check('it does not turn by itself at first', Math.abs(still.yaw) < .01 && still.since < 4000, still);
// drag across the canvas: it turns with the mouse. S2813: the creator's rows have grown (height, people, builds; S2804-S2806) and the
// preview now sits below a 720 px window's fold, where a mouse reaches nothing: scrolled to, as a player scrolls to it.
await page.locator('#cc-look-cv').scrollIntoViewIfNeeded();
const box = await page.locator('#cc-look-cv').boundingBox();
await page.mouse.move(box.x + 50, box.y + 120); await page.mouse.down(); await page.mouse.move(box.x + 150, box.y + 120, { steps: 5 }); await page.mouse.up();
const dragged = await look();
check('dragging turns the figure', dragged.yaw - still.yaw > 1, { before: still.yaw, dragged });
await page.evaluate(() => document.activeElement && document.activeElement.blur());
await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); const keyed = await look();
check('the arrow keys turn it', Math.abs(keyed.yaw - (dragged.yaw - .4)) < .01, { dragged: dragged.yaw, keyed: keyed.yaw });
// left alone, it starts to turn slowly again
await page.evaluate(() => { CCL.touch = performance.now() - 5000; }); await page.waitForTimeout(1500); const idle = await look();
check('left alone past four seconds it turns slowly on its own', idle.yaw > keyed.yaw + .02, { keyed: keyed.yaw, idle: idle.yaw });
// the tallest body the slider allows still fits
const tallest = await page.evaluate(() => { let best = null; for (const k in WORLD.PEOPLES) { const h = WORLD.PEOPLES[k].height || 1; if (!best || h > best.h) best = { k, h }; } window._ccPeople = best.k; CCL.yaw = 0; CCL.touch = performance.now(); ccLookRebuild(); return best; });
const t2 = await look();
check('the tallest people is framed too, crown to sole, facing you', t2.topY < .95 && t2.soleY > -1 && t2.facing > .85, { tallest, t2 });
fs.writeFileSync('tests/out/creator.png', await page.locator('#cc-look-cv').screenshot());
// S2900 (Michael's A on #126 and B on #2185: one sheet, nothing scrolling; section I, QA's S2813): at 1280 × 720 the creator is three
// columns and nothing scrolls, neither the page nor a column, and every part of it (the figure, each step, Begin) stands inside the window
const sheet = await page.evaluate(() => { const m = document.getElementById('cc-modal'), vw = innerWidth, vh = innerHeight;
  const ids = ['cc-step-name', 'cc-look-cv', 'cc-look-shuffle', 'cc-step-people', 'cc-step-look', 'cc-step-archetype', 'cc-step-weapon', 'cc-step-attrs', 'cc-step-skills', 'cc-begin'];
  const out = ids.filter(id => { const b = document.getElementById(id).getBoundingClientRect(); return !(b.top >= 0 && b.left >= 0 && b.bottom <= vh && b.right <= vw && b.height > 0); });
  const cols = [...document.querySelectorAll('#cc-cols > .cc-col')].map(c => c.scrollHeight - c.clientHeight);
  return { vw, vh, page: m.scrollHeight - m.clientHeight, cols, out }; });
check('at 1280 × 720 the sheet is three columns and nothing scrolls: the figure, every step and Begin in the window', sheet.vw === 1280 && sheet.vh === 720 && sheet.page <= 0 && sheet.cols.length === 3 && sheet.cols.every(d => d <= 0) && sheet.out.length === 0, sheet);
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
