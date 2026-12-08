// Indoors a person sees what they face (Session 368, Michael's B on #73): a keeper or a guest in the room sees you within
// reach (six units; 8.7 m since Session 1244, #516), with a clear line, and within 60° either side of the way they look, (sin ry, cos ry). Behind them, or off
// to the side past the cone, you are not seen. A theft done while the keeper looks away goes unfined.
import { boot, check } from './lib/game.mjs';
const g = await boot(); const { page } = g;
await g.intoWorld(); await g.settle('dunmore');

await page.evaluate(() => { forceTime(13); const S = WORLD.settle.get('dunmore'); const h = S.houses.find(x => /misc/.test(x.type) && x.keeper) || S.houses.find(x => /weapon|armor|potion/.test(x.type) && x.keeper);
  window._h = h; window._S = S; worldState.crime = {}; px = h.doorX; pz = h.doorZ + .3; jumpY = 0; goToInterior(h); });
// The way in is doFade's 440 ms setTimeout and then the room's build; on software GL one frame can hold the thread for seconds, and on
// the weekly run of 6 Dec a 1.8-2.3x runner passed 60 s here (S3146). The wait is for the room, bounded at 180 s, and its time is logged.
const _in0 = Date.now();
await page.waitForFunction(() => !!WORLD.intBox && typeof intNPCMesh !== 'undefined' && !!intNPCMesh, null, { timeout: 180000, polling: 250 });
console.log('  in: ' + JSON.stringify({ ms: Date.now() - _in0 }));
await g.hide();

// the keeper held still; the sweep turns the keeper, not you
const sweep = await page.evaluate(() => { const h = window._h, K = intNPCMesh; const am = K.userData.amble; if (am) am.paused = true; jumpY = 0;
  const kx = K.position.x, kz = K.position.z; window._kx = kx; window._kz = kz;
  // a spot 2.5 units off with a clear line
  let sx = null, sz = null; for (let a = 0; a < 16 && sx == null; a++) { const x = kx + Math.sin(a / 16 * Math.PI * 2) * 2.5, z = kz + Math.cos(a / 16 * Math.PI * 2) * 2.5; if (WORLD.intSightLine(kx, kz, x, z) && !intSolidAt(x, z, .3, 0)) { sx = x; sz = z; } }
  if (sx == null) return { none: true };
  px = sx; pz = sz; const toMe = Math.atan2(px - kx, pz - kz); const rows = [];
  for (let d = -180; d < 180; d += 5) { K.rotation.y = toMe + d * Math.PI / 180; rows.push({ off: d, seen: !!WORLD.witnessOf(h) }); }
  K.rotation.y = toMe; const near = !!WORLD.witnessOf(h); K.rotation.y = toMe + Math.PI; const behind = !!WORLD.witnessOf(h);
  // a metre past the reach, in front: unseen as before
  px = kx + Math.sin(toMe) * (WIT_IN + 1); pz = kz + Math.cos(toMe) * (WIT_IN + 1); K.rotation.y = toMe; const far = !!WORLD.witnessOf(h);
  return { rows, near, behind, far, dist: 2.5 }; });
const inCone = sweep.rows && sweep.rows.filter(r => Math.abs(r.off) <= 55), outCone = sweep.rows && sweep.rows.filter(r => Math.abs(r.off) >= 65);
console.log('seen at offsets', sweep.rows && sweep.rows.filter(r => r.seen).map(r => r.off).join(' '));
check('a spot with a clear line to the keeper was found', !sweep.none, sweep);
check('facing within 55° of you, the keeper sees you', inCone.every(r => r.seen), inCone.filter(r => !r.seen));
check('turned 65° or more away, the keeper does not', outCone.every(r => !r.seen), outCone.filter(r => r.seen));
check('face on they see you, back turned they do not; past the reach in front, still not', sweep.near && !sweep.behind && !sweep.far, sweep);

// the theft itself: taken with the keeper's back turned, no fine; turned to you, the fine
const theft = await page.evaluate(() => { const X = WORLD.intBox, K = intNPCMesh, site = window._S.site; px = X.x; pz = X.z + .8; jumpY = 0; lookAtPt(X.x, .3, X.z);
  /* S905 (F2a): the room is its true size now and 1.5 east of the box is across the counter, with no line to you; the keeper is
     stood 1.5 off where there is one, the first of sixteen bearings from the east */
  let kx = px + 1.5, kz = pz; for (let a = 0; a < 16; a++) { const x = px + Math.cos(a / 16 * Math.PI * 2) * 1.5, z = pz + Math.sin(a / 16 * Math.PI * 2) * 1.5; if (WORLD.intSightLine(x, z, px, pz) && !intSolidAt(x, z, .3, 0)) { kx = x; kz = z; break; } }
  K.position.x = kx; K.position.z = kz; K.rotation.y = Math.atan2(K.position.x - px, K.position.z - pz);
  const b0 = WORLD.bountyAt(site); const gold0 = gold; X.open = true; WORLD.boxInteract(); const away = { took: gold - gold0, fined: WORLD.bountyAt(site) - b0 };
  // the box refills for the second go
  delete worldState.boxes[X.id];
  K.rotation.y = Math.atan2(px - K.position.x, pz - K.position.z); const b1 = WORLD.bountyAt(site), g1 = gold; X.open = true; WORLD.boxInteract();
  return { away, facing: { took: gold - g1, fined: WORLD.bountyAt(site) - b1 } }; });
check('the strongbox emptied behind the keeper\'s back is not fined', theft.away.took > 0 && theft.away.fined === 0, theft);
check('emptied again with the keeper turned to you, it is', theft.facing.took > 0 && theft.facing.fined > 0, theft);

// a guest in a room sees what they face too (the coaching inn's travellers are `INT_NPCS`): one stood in this shop
const gst = await page.evaluate(() => { const K = intNPCMesh; K.position.set(-99, 0, -99); const G = new THREE.Group(); const kx = window._kx, kz = window._kz;
  G.position.set(kx, 0, kz); const n = { g: G, def: { name: 'A traveller' }, wa: 0, wt: 99, walk: false, box: { x0: 0, x1: 0, z0: 0, z1: 0 } }; WORLD.intNpcs.push(n);
  jumpY = 0; let spot = null; for (let a = 0; a < 16 && !spot; a++) { const x = kx + Math.sin(a / 16 * Math.PI * 2) * 2, z = kz + Math.cos(a / 16 * Math.PI * 2) * 2; if (WORLD.intSightLine(kx, kz, x, z) && !intSolidAt(x, z, .3, 0)) spot = [x, z]; }
  if (!spot) { WORLD.intNpcs.pop(); return { none: true }; } [px, pz] = spot; const toMe = Math.atan2(px - kx, pz - kz);
  G.rotation.y = toMe; const facing = WORLD.witnessOf(window._h); G.rotation.y = toMe + Math.PI; const away = WORLD.witnessOf(window._h);
  G.rotation.y = toMe + 70 * Math.PI / 180; const side = WORLD.witnessOf(window._h); WORLD.intNpcs.pop();
  return { facing: facing && facing.name, away: away && away.name, side: side && side.name }; });
check('a guest facing you sees you; with their back turned, or 70° off, not', !gst.none && gst.facing === 'A traveller' && !gst.away && !gst.side, gst);
console.log(JSON.stringify({ gst }));
// the keeper's walk turns back from a bound: the x part of the heading at an x bound, the z part at a z bound (they were swapped)
// The bounds are made up and always the suite's own (S2537: the kit's shops give a keeper who stands at the counter an amble of no size,
// paused, which the suite used to keep, so both parts turned back at once), and the room's solids are set aside for the two steps:
// the check is of the bounds' rule, not of the room. The keeper's own amble and place are put back after.
const bounce = await page.evaluate(() => { const K = intNPCMesh, am0 = K.userData.amble, p0 = K.position.clone(), am = K.userData.amble = { wa: 0, wt: 9, minX: .8, maxX: 6, minZ: .6, maxZ: 4, speed: .25 }; am.paused = false;
  const solid0 = window.intSolidAt; window.intSolidAt = () => false;
  K.position.set(am.maxX - .001, 0, (am.minZ + am.maxZ) / 2); am.wa = Math.PI / 2 - .3; am.wt = 9; intAmbleStep(K, 1 / 60); const x = { sin: +Math.sin(am.wa).toFixed(3), cos: +Math.cos(am.wa).toFixed(3) };
  K.position.set((am.minX + am.maxX) / 2, 0, am.maxZ - .001); am.wa = .3; am.wt = 9; intAmbleStep(K, 1 / 60); const z = { sin: +Math.sin(am.wa).toFixed(3), cos: +Math.cos(am.wa).toFixed(3) };
  window.intSolidAt = solid0; K.userData.amble = am0; K.position.copy(p0); return { x, z, kept: am0 ? [am0.minX, am0.maxX, am0.minZ, am0.maxZ] : null }; });
check('at an x bound the keeper turns back in x and keeps its z; at a z bound, the other way', bounce.x.sin < 0 && bounce.x.cos > 0 && bounce.z.cos < 0 && bounce.z.sin > 0, bounce);
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
