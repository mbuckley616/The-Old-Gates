// Riding (Session 2987; Michael's A on #2371, docs/design/riding.md), the page's first slice: the mounted mode and its gaits. E mounts
// the beast you face within 2.5 m in 0.6 s and dismounts in 0.4 s; W and S step through stand, walk 1.7, trot 4.0 and canter 7.5 m/s;
// Shift at a canter gallops at the kind's speed (a Gatelands horse 12) on the beast's bar, 100 drained at 8 a second; the eye at 2.5 m;
// no roll, no jump, no swing from the saddle; the km ridden counts; the beast is the character's (SS_CHAR_WS).
// Driven through the game's own loop; speeds read per frame against the frame's own dt, so the runner's frame rate does not matter.
import { boot, check } from './lib/game.mjs';
const g = await boot(); const { page } = g;
await g.intoWorld();
const stop = g.keepAlive();
// a heading with 120 m of open ground ahead, and the beast given 2 m to the right of it
const set = await page.evaluate(() => {
  let best = null;
  for (let a = 0; a < 32 && !best; a++) { const y = a * Math.PI / 16, fx = -Math.sin(y), fz = -Math.cos(y); let ok = true;
    for (let s = 1; s <= 120; s += 1) if (currentZoneSolid(px + fx * s, pz + fz * s)) { ok = false; break; } if (ok) best = y; }
  yaw = best == null ? 0 : best; const R = mountGive('gatelands');
  window._mdt = []; const o = mountAfter; window._mAfterOrig = o;
  mountAfter = function (dt, x0, z0, want) { const r = o.apply(this, arguments); if (MOUNT.on) window._mdt.push({ dt, d: Math.hypot(px - x0, pz - z0), gait: MOUNT.gait, gallop: MOUNT.gallop, stam: MOUNT.stam }); return r; };
  return { yaw, open: best != null, R: { ...R } };
});
// face it and press E
await page.evaluate(() => { const R = worldState.mount; yaw = Math.atan2(-(R.x - px), -(R.z - pz)); });
await g.frames(2);
const up = await page.evaluate(() => ({ prompt: mountPrompt(), took: mountInteract(), tr: MOUNT.tr }));
await page.evaluate(() => new Promise(r => { const t0 = Date.now(); const t = setInterval(() => { if (MOUNT.on || Date.now() - t0 > 60000) { clearInterval(t); r(); } }, 50); }));
await g.frames(30);
const on = await page.evaluate(() => { const R = worldState.mount; return { on: MOUNT.on, at: Math.hypot(px - R.x, pz - R.z), eye: +_eyeHeightCur.toFixed(2), body: !!(MOUNT.g && MOUNT.g.parent === WORLD.scene && MOUNT.rig), hcKey: MOUNT.rig && MOUNT.rig.hcKey,
  roll: startRoll(performance.now() / 1000, {}), prompt: mountPrompt(), row: document.getElementById('mntrow').style.display }; });
console.log(JSON.stringify({ set, up, on }));
check('E facing the beast within 2.5 m mounts it, the prompt naming it', set.open && up.took && up.tr === 'up' && /Gatelands horse — Press 'E' to mount/.test(up.prompt), { set, up });
check('mounted: you sit where it stood, the eye at 2.5 m, its body in the world keyed mount:<charId>, the beast\'s bar shown, no roll', on.on && on.at < .01 && Math.abs(on.eye - 2.5) < .05 && on.body && /^mount:/.test(on.hcKey) && on.roll === false && on.row === '' && /E to dismount/.test(on.prompt), on);

// the gaits: a tap of W each, turned back to the open heading first
await page.evaluate(y => { yaw = y; }, set.yaw);
const tap = async (k) => { await page.evaluate(k => { K[k] = true; }, k); await g.frames(2); await page.evaluate(k => { K[k] = false; }, k); await g.frames(2); };
const speedAt = async (n) => { await page.evaluate(() => { window._mdt.length = 0; }); await g.frames(n);
  return page.evaluate(() => { const f = window._mdt.filter(e => e.dt > 0).map(e => e.d / e.dt).sort((a, b) => a - b); return { med: +(f[f.length >> 1] || 0).toFixed(2), n: f.length, gait: MOUNT.gait, gallop: MOUNT.gallop, stam: +MOUNT.stam.toFixed(1) }; }); };
await tap('KeyW'); const walk = await speedAt(8);
await tap('KeyW'); const trot = await speedAt(8);
await tap('KeyW'); const canter = await speedAt(10);
await page.evaluate(() => { K['ShiftLeft'] = true; window._mdt.length = 0; });
await g.frames(2);
const gal = await speedAt(10);
const drain = await page.evaluate(() => { const g = window._mdt.filter(e => e.gallop); let s = 0; for (const e of g) s += e.dt; return { dt: +s.toFixed(3), stam: +MOUNT.stam.toFixed(2) }; });
await page.evaluate(() => { K['ShiftLeft'] = false; K['Space'] = true; });
await g.frames(3);
const jump = await page.evaluate(() => { K['Space'] = false; return { onGround, gallop: MOUNT.gallop, gait: MOUNT.gait }; });
console.log(JSON.stringify({ walk, trot, canter, gal, drain, jump }));
check('W steps the gaits: walk 1.7, trot 4.0, canter 7.5 m/s', walk.gait === 1 && Math.abs(walk.med - 1.7) < .1 && trot.gait === 2 && Math.abs(trot.med - 4) < .15 && canter.gait === 3 && Math.abs(canter.med - 7.5) < .25, { walk, trot, canter });
check('Shift at a canter gallops a Gatelands horse at 12 m/s, its bar drained 8 a second', gal.gallop && Math.abs(gal.med - 12) < .4 && drain.stam < 100 && Math.abs((100 - drain.stam) - 8 * drain.dt) < 1.5, { gal, drain });
check('let go of Shift it canters again; Space does not jump from the saddle', !jump.gallop && jump.gait === 3 && jump.onGround, jump);

await tap('KeyS'); await tap('KeyS'); await tap('KeyS');
const stood = await page.evaluate(() => ({ gait: MOUNT.gait, km: worldState.mount.km }));
await page.evaluate(() => mountInteract());
await page.evaluate(() => new Promise(r => { const t0 = Date.now(); const t = setInterval(() => { if ((!MOUNT.on && !MOUNT.tr) || Date.now() - t0 > 60000) { clearInterval(t); r(); } }, 50); }));
await g.frames(20);
const off = await page.evaluate(() => { const R = worldState.mount; return { on: MOUNT.on, d: +Math.hypot(px - R.x, pz - R.z).toFixed(2), eye: +_eyeHeightCur.toFixed(2), vis: MOUNT.g && MOUNT.g.visible, row: document.getElementById('mntrow').style.display,
  charRow: SS_CHAR_WS.mount === 1 }; });
await page.evaluate(() => { mountAfter = window._mAfterOrig; });
console.log(JSON.stringify({ stood, off }));
check('S steps it back to a stand; the distance ridden counts into its km', stood.gait === 0 && stood.km > .02, stood);
check('E dismounts: set down 1.2 m to its side, the eye back to a standing 1.65, the beast left standing there, the bar hidden', !off.on && Math.abs(off.d - 1.2) < .05 && Math.abs(off.eye - 1.65) < .05 && off.vis && off.row === 'none', off);
check('the beast is the character\'s (the character row of the save)', off.charRow, off);
stop();
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
