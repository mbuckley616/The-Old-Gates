// Riding (Session 2989; Michael's A on #2371, docs/design/riding.md), the page's first slice: the mounted mode and its gaits. E mounts
// the beast you face within 2.5 m in 0.6 s and dismounts in 0.4 s; W and S step through stand, walk 1.7, trot 4.0 and canter 7.5 m/s;
// Shift at a canter gallops at the kind's speed (a Gatelands horse 12) on the beast's bar, 100 drained at 8 a second; the eye at 2.5 m;
// no roll, no jump, no swing from the saddle; the km ridden counts; the beast is the character's (SS_CHAR_WS).
// Driven through the game's own loop; speeds read per frame against the frame's own dt, so the runner's frame rate does not matter.
import { boot, check } from './lib/game.mjs';
const g = await boot(); const { page } = g;
await g.intoWorld();
const stop = g.keepAlive();
// a heading with 120 m of open ground ahead, and the beast given 2 m to the right of it
// S2991: on firm open ground outside any town's pad and off the roads (a pad is a walk, a road the Gatelands horse's +10%), clear weather
const set = await page.evaluate(() => {
  const wx = WORLD.wx; wx.type = 'clear'; wx.next = 'clear'; wx.k = 1; wx.cover = 0;
  const firm = (x, z) => { const G = mountGroundAt('gatelands', x, z); return G.m === 1 && !G.pad; };
  let best = null, at = null;
  for (let r = 0; r <= 400 && best == null; r += 20) for (let k = 0; k < (r ? 16 : 1) && best == null; k++) { const ox = px + Math.cos(k / 16 * 6.283) * r, oz = pz + Math.sin(k / 16 * 6.283) * r;
    for (let a = 0; a < 16 && best == null; a++) { const y = a * Math.PI / 8, fx = -Math.sin(y), fz = -Math.cos(y); let ok = true;
      for (let s = 0; s <= 120 && ok; s += 2) { const x = ox + fx * s, z = oz + fz * s; if (currentZoneSolid(x, z)) ok = false; else if (s <= 60 && (!firm(x, z) || Math.atan2(Math.abs(activeTerrainH(x + fx * 2, z + fz * 2) - activeTerrainH(x, z)), 2) > .5)) ok = false; }
      if (ok) { best = y; at = { x: ox, z: oz }; } } }
  if (at) { px = at.x; pz = at.z; jumpY = activeTerrainH(px, pz); }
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
// S2992 — your own body astride (the bodies builder): in third person the builder's body sits the saddle, its pelvis on the horse's back
// (1.45 m at its build of 1.6) plus RIDE.pad, the knees out round the barrel; on main it stood in the horse, the pelvis at a standing 1.03
await page.evaluate(() => { thirdPerson = true; });
await g.frames(12);
const seat = await page.evaluate(() => { const R = TP.rig, H = MOUNT.g, by = R && R.rig.hb && R.rig.hb.P.byName, v = new THREE.Vector3();
  const at = n => { const b = by && by[n]; if (!b) return null; b.getWorldPosition(v); return { y: +(v.y - H.position.y).toFixed(3), x: v.x, z: v.z }; };
  const p = at('pelvis.L'), kl = at('lowerleg01.L'), kr = at('lowerleg01.R'); thirdPerson = false;
  return { hb: !!by, pelvis: p && p.y, knees: kl && kr ? +Math.hypot(kl.x - kr.x, kl.z - kr.z).toFixed(3) : null, ride: !!(R && R.rig.ride), want: +(RIDE.back + RIDE.pad).toFixed(3) }; });
console.log(JSON.stringify({ seat }));
check('third person, mounted: your body sits the saddle (its pelvis within 6 cm of the horse\'s back and the pad), the knees apart round the barrel', seat.hb && seat.ride && Math.abs(seat.pelvis - seat.want) < .06 && seat.knees > .7, seat);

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
// S2990 — the stable and the whistle: an inn sells its island's beasts (the Gatelands' horse at 250), one at a time, and it waits by the
// door; G within reach (150 m for a green beast) brings it at a canter to 2 m off; farther, nothing hears
const buy = await page.evaluate(() => { delete worldState.mount; mountDrop(); const house = { name: 'Test Inn', exitX: px + 5, exitZ: pz, exitYaw: 0 };
  const T = mountTopics(house)[0]; const out = { resp: T.response, opts: T.follow.map(f => f.label) };
  gold = 100; out.poor = T.follow[0].fn(); out.poorRec = !!worldState.mount; out.gold0 = gold;
  gold = 300; out.paid = T.follow[0].fn(); out.gold1 = gold; const R = worldState.mount; out.rec = R && { kind: R.kind, dx: +(R.x - house.exitX).toFixed(2), dz: +(R.z - house.exitZ).toFixed(2), km: R.km };
  out.again = T.response; out.againOpts = T.follow.length; return out; });
console.log(JSON.stringify(buy));
check('an inn in the Gatelands sells a Gatelands horse at 250 gold; short of it nothing is sold; bought, it stands 2 m beside the door, and one is enough', /a Gatelands horse, 250 gold/.test(buy.resp) && buy.opts[0] === 'The Gatelands horse. 250 gold.' && /That is 250 gold, and you have 100/.test(buy.poor) && !buy.poorRec && buy.gold0 === 100 && /yours\. It waits at the door/.test(buy.paid) && buy.gold1 === 50 && buy.rec && buy.rec.kind === 'gatelands' && buy.rec.dx === 2 && buy.rec.dz === 0 && /yours already/.test(buy.again) && buy.againOpts === 0, buy);
const far = await page.evaluate(y => { const R = worldState.mount; R.x = px - Math.sin(y) * 200; R.z = pz - Math.cos(y) * 200; return { ok: mountWhistle(), call: !!MOUNT.call }; }, set.yaw);
await page.evaluate(() => { const R = worldState.mount; let y = 0; for (let a = 0; a < 32; a++) { y = a * Math.PI / 16; let ok = true;
  for (let s = .5; s <= 20; s += .5) if (currentZoneSolid(px - Math.sin(y) * s, pz - Math.cos(y) * s, activeTerrainH(px - Math.sin(y) * s, pz - Math.cos(y) * s))) { ok = false; break; } if (ok) break; }
  R.x = px - Math.sin(y) * 16; R.z = pz - Math.cos(y) * 16; });
const near = await page.evaluate(() => ({ ok: mountWhistle(), call: !!MOUNT.call }));
await page.evaluate(() => new Promise(r => { const t0 = Date.now(); const t = setInterval(() => { if (!MOUNT.call || Date.now() - t0 > 240000) { clearInterval(t); r(); } }, 100); }));
const came = await page.evaluate(() => { const R = worldState.mount; return { d: +Math.hypot(R.x - px, R.z - pz).toFixed(2), call: !!MOUNT.call, hit: currentZoneSolid(R.x, R.z, activeTerrainH(R.x, R.z)) }; });
console.log(JSON.stringify({ far, near, came }));
check('G at 200 m: a green beast does not hear; at 16 m it comes on at a canter and stops 2 m off', !far.ok && !far.call && near.ok && near.call && !came.call && Math.abs(came.d - 2) < .1, { far, near, came });
// S2991 — the ground: a road +10% for the Gatelands horse only, mud −30%, deep snow −40% but not for the reindeer, a town's pad at a walk;
// past its slope it stops (the camel 30°, the mule 42°); fast travel mounted costs half the minutes and brings the beast under you
const gr = await page.evaluate(() => { const out = {}; const wx = WORLD.wx, keep = { type: wx.type, cover: wx.cover };
  let road = null, soil = null; for (let r = 4; r < 400 && !(road && soil); r += 3) for (let a = 0; a < 24; a++) { const x = px + Math.cos(a / 24 * 6.283) * r, z = pz + Math.sin(a / 24 * 6.283) * r;
    const ri = roadInfo(x, z), on = ri && ri.d < ROAD_HALF; if (on && !road) road = { x, z }; if (!on && !soil && !stampAt(x, z) && slopeNormalY(x, z) > .8 && worldH(x, z) > 5 && !CLIMATE.sand[specBiome(x, z)] && !SITES.some(t => Math.hypot(x - t.x, z - t.z) < (t.pad || 0))) soil = { x, z }; }
  out.found = { road: !!road, soil: !!soil };
  if (road) { out.roadH = mountGroundAt('gatelands', road.x, road.z).m; out.roadM = mountGroundAt('mule', road.x, road.z).m; }
  if (soil) { wx.type = 'rain'; wx.cover = 0; out.mud = mountGroundAt('gatelands', soil.x, soil.z); wx.type = 'clear'; wx.cover = .95; out.deepH = mountGroundAt('gatelands', soil.x, soil.z).m; out.deepR = mountGroundAt('reindeer', soil.x, soil.z).m; }
  wx.type = keep.type; wx.cover = keep.cover;
  const town = SITES.find(t => MOUNT_GROUND.padKinds[t.kind] && t.pad); out.pad = town ? mountGroundAt('gatelands', town.x, town.z).pad : null;
  const keepH = activeTerrainH, x0 = px; activeTerrainH = (x, z) => (x - x0) * .7; /* a 35° rise toward +x */
  const facing = () => { yaw = -Math.PI / 2; return [-Math.sin(yaw), -Math.cos(yaw)]; }; const [fx, fz] = facing();
  out.steepCamel = mountSteep('camel', fx, fz); out.steepMule = mountSteep('mule', fx, fz); activeTerrainH = keepH; return out; });
console.log(JSON.stringify(gr));
check('a road speeds the Gatelands horse 10% and not the mule; mud takes 30% off; deep snow 40%, not for the reindeer; a town\'s pad is a walk', gr.found.road && gr.found.soil && gr.roadH === 1.1 && gr.roadM === 1 && gr.mud.m === .7 && gr.mud.why === 'mud' && gr.deepH === .6 && gr.deepR === 1 && gr.pad === true, gr);
check('a 35° rise stops the camel (30°) and not the mule (42°)', gr.steepCamel === true && gr.steepMule === false, gr);
await page.evaluate(() => { const R = worldState.mount; yaw = Math.atan2(-(R.x - px), -(R.z - pz)); mountInteract(); });
await page.evaluate(() => new Promise(r => { const t0 = Date.now(); const t = setInterval(() => { if (MOUNT.on || Date.now() - t0 > 60000) { clearInterval(t); r(); } }, 50); }));
const ft0 = await page.evaluate(() => { WORLD.devUnlockAll(); const t = SITES.filter(t => t.kind === 'town' || t.kind === 'village').map(t => ({ t, d: Math.hypot(t.x - px, t.z - pz) })).filter(o => o.d > 300).sort((a, b) => a.d - b.d)[0];
  if (!t) return null; const a = WORLD.arrivalFor(t.t.id); const dist = Math.hypot(a.x - px, a.z - pz), m0 = worldState.gameTimeAbsMinutes; const ok = WORLD.fastTravel(t.t.id);
  return { id: t.t.id, ok, on: MOUNT.on, dist: Math.round(dist), mins: Math.round(worldState.gameTimeAbsMinutes - m0), half: Math.round(dist / 3.83 / 60 * 60 * .5), full: Math.round(dist / 3.83 / 60 * 60), ax: a.x, az: a.z }; });
await g.frames(10);
const ft = await page.evaluate(() => { const R = worldState.mount; return { on: MOUNT.on, d: +Math.hypot(R.x - px, R.z - pz).toFixed(2) }; });
console.log(JSON.stringify({ ft0, ft }));
check('fast travel in the saddle costs half the walk\'s minutes and you arrive mounted', ft0 && ft0.ok && ft0.on && ft0.mins === ft0.half && ft0.half < ft0.full && ft.on && ft.d < .01, { ft0, ft });
stop();
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
