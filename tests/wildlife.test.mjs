// The peaceful animals (Session 1707; Michael's A on #984): each loaded chunk within 150 m of you rolls once, by its id, one group or none by
// its biome (deer in woods and fields, a hare or a fox in grass and heath, a badger at night, an otter by a river), never on a pad or a road.
// Walked across the country: groups are found, each off the roads and pads, and the same group stands again when its chunks are rolled
// again. A deer that sees you runs about 40 m; one you creep up behind grazes on. One blow kills a deer, its body gives 2 to 4 meat and no
// other loot, and its herd bolts; a grazing animal does not stop you passing time; walked away from, the animals go.
// Session 1784: the watcher (L5, #1005 B): one Gatelands cell in three keeps a grey wolf on a rise off a road with three sheep round it; it
// casts no shadow while they do, never runs or hunts, turns to keep you in front of it, and one blow takes it.
// Session 1785: it sits, in the creature kit's own `sit` (the haunches on the ground, the paws planted), breathing; killed, it leaves the sit.
import { boot, check } from './lib/game.mjs';
const g = await boot({ look: 'new' }); const { page } = g;
await g.intoWorld();
await page.evaluate(() => { window._drive = (step, max) => {
  const raf = window.requestAnimationFrame, rr = REN.render; window.requestAnimationFrame = () => 0; REN.render = () => {};
  let t = performance.now(), n = 0;
  try { for (; n < max; n++) { if (step()) break; t += 1000 / 60; loop(t); } }
  finally { window.requestAnimationFrame = raf; REN.render = rr; prevT = 0; }
  return n; }; });

const walk = await page.evaluate(() => { forceTime(12);
  { const t1 = performance.now(); while (JOBS.length && performance.now() - t1 < 20000) runJobs(); }
  const at = [px, pz], kinds = {}, biomes = {}; let groups = 0, herd = null;
  for (let k = 0; k < 40 && !(herd && groups >= 6); k++) { const x = at[0] + 300 + k * 260, z = at[1] - 200 + (k % 5) * 180;
    if (WORLD.worldH(x, z) < 2) continue; px = x; pz = z; stream(px, pz, true); _wildT = 0; tickWildSpawn(.1);
    for (const ch of WILD_CH) { if (!ch.wild || !ch.wild.length || ch._seen) continue; ch._seen = true; groups++;
      const b = lairBiome({ x: ch.cx * CHUNK + 32, z: ch.cz * CHUNK + 32 }); biomes[b] = (biomes[b] || 0) + 1;
      for (const e of ch.wild) kinds[e.name] = (kinds[e.name] || 0) + 1;
      if (!herd && ch.wild.length >= 2 && ch.wild[0].name === 'Deer') herd = [px, pz]; } }
  if (herd) { px = herd[0]; pz = herd[1]; stream(px, pz, true); _wildT = 0; tickWildSpawn(.1); }
  return { groups, kinds, biomes, herd: !!herd }; });
console.log('  walked:', JSON.stringify(walk));
check(`groups stand in the country by their biome (${walk.groups} groups: ${JSON.stringify(walk.kinds)})`, walk.groups >= 3 && walk.herd, walk);

const rules = await page.evaluate(() => { const W = () => ZONES.world.enemies.filter(e => e.wild && !e.dead);
  const bad = W().filter(e => { const ri = roadInfo(e.x, e.z); return (ri && ri.d < 7.9) || wildPadNear(e.x, e.z, 0); }).map(e => e.name + ' ' + e.id);
  const sig = () => W().map(e => e.id + '|' + e.name + '|' + e.x.toFixed(2) + ',' + e.z.toFixed(2)).sort().join();
  /* S2624 — both signatures from fresh rolls in this one call: the page's own loop runs between evaluates, and a seal the walk startled had humped on */
  for (const ch of [...WILD_CH]) wildDrop(ch); _wildT = 0; tickWildSpawn(.1);
  const before = sig(), n = W().length; for (const ch of [...WILD_CH]) wildDrop(ch); const gone = W().length; _wildT = 0; tickWildSpawn(.1);
  return { n, bad, gone, same: before === sig(), noFoe: W().every(e => !e.alert && e.hp === (e.answer ? 16 : 1) && e.limbs.wolf) /* S1796 — the three that answer back have the Boar's 16 */ }; });
check(`none on a road or a pad (${rules.n} animals), the same group again by its chunk's id, each a one-blow animal on its own body (one that answers back, 16)`, rules.n > 0 && !rules.bad.length && rules.gone === 0 && rules.same && rules.noFoe, rules);

const flee = await page.evaluate(() => { const W = ZONES.world.enemies.filter(e => e.wild && !e.dead), e = W.find(o => o.name === 'Deer');
  for (const o of W) o._duelHold = o !== e; e._w = { mode: 'graze', t: 99 };
  px = e.x + Math.sin(e.combatYaw) * 15; pz = e.z + Math.cos(e.combatYaw) * 15; const x0 = e.x, z0 = e.z; let i = 0;
  for (; i < 600; i++) { tickZoneEnemies(1 / 60, 0, WORLD.scene); if (i > 30 && e._w.mode !== 'flee') break; }
  const out = { ran: +Math.hypot(e.x - x0, e.z - z0).toFixed(1), from: +Math.hypot(e.x - px, e.z - pz).toFixed(1), secs: +(i / 60).toFixed(2) };
  const o = W.find(q => q !== e && q.name === 'Deer') || W.find(q => q !== e); for (const q of W) q._duelHold = q !== o; o._w = { mode: 'graze', t: 99 };
  px = o.x - Math.sin(o.combatYaw) * 15; pz = o.z - Math.cos(o.combatYaw) * 15; _sneaking = true;
  // S1745 — the creep is about the deer's own senses. A foe that sees you wakes everything within 16 m of it (alertPack), a grazing
  // animal too, and an animal woken runs: so a wolf or a bandit near the herd, or a wake left from the run above, made this deer bolt
  // once in three runs (the systems builder, S1711). Every other foe holds still while you creep, and the deer starts unwoken.
  const F = ZONES.world.enemies.filter(q => !q.wild && !q.dead), held = F.map(q => q._duelHold);
  out.foes = F.filter(q => Math.hypot(q.x - o.x, q.z - o.z) < 36).map(q => q.name + ' ' + Math.hypot(q.x - o.x, q.z - o.z).toFixed(0) + ' m');
  out.woken = !!o.alert; o.alert = false; for (const q of F) q._duelHold = true;
  try { for (let k = 0; k < 120; k++) tickZoneEnemies(1 / 60, 0, WORLD.scene); }
  finally { F.forEach((q, i) => { q._duelHold = held[i]; }); }
  out.crept = o._w.mode; _sneaking = false; for (const q of W) q._duelHold = false;
  return out; });
check(`a deer that sees you at 15 m runs (${flee.ran} m in ${flee.secs} s, ${flee.from} m from you); crept up on from behind, it grazes on (${flee.crept})`,
  flee.ran > 30 && flee.from > 40 && flee.crept !== 'flee', flee);

const hunt = await page.evaluate(() => { forceTime(12); PHP = maxHP; dead = false; stamina = maxStamina; atkCd = 0;
  const W = ZONES.world.enemies.filter(e => e.wild && !e.dead), ch = [...WILD_CH].find(c => c.wild && c.wild.filter(o => !o.dead && o.name === 'Deer').length >= 2);
  const e = ch.wild.find(o => !o.dead); for (const o of W) { o._w = { mode: 'graze', t: 99 }; o._duelHold = o === e; }
  const mates = ch.wild.filter(o => o !== e && !o.dead); for (const o of mates) { o.x = e.x + (o.x - e.x) * .2; o.z = e.z + (o.z - e.z) * .2; }
  px = e.x; pz = e.z + 1.2; const others = ZE.filter(o => !o.dead && !o.locked && !o.wild && Math.hypot(px - o.x, pz - o.z) < 20); for (const o of others) o.locked = true;
  const wait = _canWait(); for (const o of others) o.locked = false; wait.heldAside = others.map(o => o.name); /* a foe that wandered by is held aside: the check is the herd's */ const c0 = ZONE_CORPSES.length; let swings = 0;
  const frames = _drive(() => { if (e.dead) return true; yaw = Math.atan2(-(e.x - px), -(e.z - pz)); stamina = maxStamina;
    if (atkCd <= 0 && !_pendingStrike && swings < 4) { attack(false); swings++; } }, 240);
  e._duelHold = false; const c = ZONE_CORPSES.slice(c0).find(k => k.name === e.name || k.body === e.mesh) || ZONE_CORPSES[ZONE_CORPSES.length - 1];
  return { dead: !!e.dead, swings, frames, items: c ? c.items.map(i => i.name + '×' + (i.qty || 1)) : null, meat: c ? c.items.filter(i => i.food === 'meat').reduce((a, i) => a + (i.qty || 1), 0) : 0,
    other: c ? c.items.filter(i => i.food !== 'meat' && !i._skin).length : -1, hide: c ? c.items.filter(i => i._skin).reduce((a, i) => a + (i.qty || 1), 0) : -1, mates: mates.length, bolted: mates.filter(o => o._w && o._w.mode === 'flee').length, wait, taken: WILD_TAKEN.get(e._wildKey) === lootDay() }; });
// S2266 — since S2123 a body that gives meat also lies with its hide (a deer's 1), taken with a skinning knife: meat, one hide, nothing else
check(`one blow kills a deer (${hunt.swings} swing), its body ${JSON.stringify(hunt.items)}: 2 to 4 meat, its one hide and nothing else, taken for the day`,
  hunt.dead && hunt.swings === 1 && hunt.meat >= 2 && hunt.meat <= 4 && hunt.hide === 1 && hunt.other === 0 && hunt.taken, hunt);
check(`its herd bolts (${hunt.bolted} of ${hunt.mates}); a grazing herd beside you did not stop you passing time`, hunt.mates > 0 && hunt.bolted === hunt.mates && hunt.wait && hunt.wait.ok, hunt);

const away = await page.evaluate(() => { const n0 = ZONES.world.enemies.filter(e => e.wild && !e.dead).length; px += 1500; stream(px, pz, true); _wildT = 0; tickWildSpawn(.1);
  const left = [...WILD_CH].filter(ch => ch.wild && ch.wild.some(e => !e.dead && Math.hypot(e.x - px, e.z - pz) > 300)).length;
  return { n0, left, inScene: ZONES.world.enemies.filter(e => e.wild && !e.dead && Math.hypot(e.x - px, e.z - pz) > 300).length }; });
check(`walked 1.5 km away, the animals behind go (${away.n0} → ${away.inScene})`, away.n0 > 0 && away.inScene === 0 && away.left === 0, away);
// S1711 — the birds (#984 A: "ravens or crows on open ground … the birds take off"). A crow put down 15 m in front of you takes off: it
// climbs to 8–14 m, is out of a blade's reach while up there and missed by an arrow that passes under it, and lands again past 60 m
const bird = await page.evaluate(() => { forceTime(12); stream(px, pz, true);
  let x = px, z = pz; for (let k = 0; k < 40 && !wildGround(x, z); k++) { x = px + (k % 7 - 3) * 9; z = pz + Math.floor(k / 7) * 9; }
  const e = keyFoe(buildZoneEnemy(WORLD.scene, STATIC_SOL, x, z, 'Crow', null, { tier: 1, key: 'test:bird' }), 'wild:test:bird');
  e.homeX = x; e.homeZ = z; e.combatYaw = 0; ZONES.world.enemies.push(e); for (const o of ZE) o._duelHold = o !== e; e._w = { mode: 'graze', t: 99 };
  px = x + Math.sin(e.combatYaw) * 15; pz = z + Math.cos(e.combatYaw) * 15; const x0 = e.x, z0 = e.z;
  let top = 0, aloftSeen = false, outOfReach = true, arrowUnder = null, arrowAt = null, landed = -1, gaits = new Set(); const rig = e.limbs.wolf;
  for (let i = 0; i < 60 * 30; i++) { tickZoneEnemies(1 / 60, 0, WORLD.scene); hcBirdPose && rig.hc && hcBirdPose(rig); if (rig.gaitNow) gaits.add(rig.gaitNow);
    const fy = (e._w && e._w.fy) || 0; top = Math.max(top, fy);
    if (e.aloft) { aloftSeen = true; if (strikeCandidate(e)) outOfReach = false;
      if (arrowUnder == null) { arrowUnder = wildArrowMisses(e, e.mesh.position.y - 3); arrowAt = wildArrowMisses(e, e.mesh.position.y + .2); } }
    if (i > 60 && e._w.mode === 'graze') { landed = i; break; } }
  const gy = activeTerrainH(e.x, e.z);
  const out = { kind: e.name, body: !!rig.bird, top: +top.toFixed(1), aloftSeen, outOfReach, arrowUnder, arrowAt, flew: +Math.hypot(e.x - x0, e.z - z0).toFixed(1),
    secs: landed > 0 ? +(landed / 60).toFixed(1) : -1, onGround: +(e.mesh.position.y - gy).toFixed(2), ground: wildOpen(e.x, e.z), reach: strikeCandidate(e), gaits: [...gaits] };
  for (const o of ZE) o._duelHold = false; e.dead = true; if (e.mesh.parent) e.mesh.parent.remove(e.mesh); ZONES.world.enemies.splice(ZONES.world.enemies.indexOf(e), 1);
  return out; });
console.log('  bird:', JSON.stringify(bird));
check(`a crow seen at 15 m takes off to ${bird.top} m, out of a blade's reach aloft, an arrow under it misses and one at its height strikes (${bird.arrowUnder}, ${bird.arrowAt})`,
  bird.body && bird.top >= 8 && bird.top <= 14 && bird.aloftSeen && bird.outOfReach && bird.arrowUnder === true && bird.arrowAt === false, bird);
check(`it lands ${bird.flew} m off after ${bird.secs} s, on open ground and within reach again`, bird.flew >= 60 && bird.secs > 0 && Math.abs(bird.onGround) < .05 && bird.ground && bird.reach, bird);
// S1759 — the trout (#1014 A): a chunk on a river or a lake rolls one to three, a metre under the surface, head to the current. Seen at
// 15 m one darts 10 m downstream; crept up on from behind while swimming, E takes it by hand. From the bank a sword passes over it and
// the spear reaches it, an arrow a metre over it misses and one at its height strikes; struck, it floats up holding 1 Trout
const trout = await page.evaluate(() => { forceTime(12); for (const ch of [...WILD_CH]) wildDrop(ch);
  const R = WORLD.routed, at = [px, pz]; let best = null;
  for (const rv of R.reaches) for (let i = 0; i < rv.pts.length - 1; i++) { const p = rv.pts[i], q = rv.pts[i + 1], mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
    const d = Math.hypot(mx - at[0], mz - at[1]); if (d < 300 || (best && d > best.d)) continue; if (WORLD.worldH(mx, mz) > -2) continue; best = { d, x: mx, z: mz, rv }; }
  if (!best) return { none: true };
  const rv = best.rv, n = rvNearest(rv, best.x, best.z); px = best.x + n.tz * (n.w + 6); pz = best.z - n.tx * (n.w + 6);
  stream(px, pz, true); { const t1 = performance.now(); while (JOBS.length && performance.now() - t1 < 20000) runJobs(); } _wildT = 0; tickWildSpawn(.1);
  const T = ZONES.world.enemies.filter(e => e.swim && !e.dead && !SEA_KINDS[e.baseName] /* S2622 — the sea's are their own check */), per = {}; for (const e of T) per[e._chunk] = (per[e._chunk] || 0) + 1;
  const src = landH(rv.pts[0][0], rv.pts[0][1]), end = landH(rv.pts[rv.pts.length - 1][0], rv.pts[rv.pts.length - 1][1]);
  const out = { n: T.length, per: Object.values(per), wet: T.every(e => wildWet(e.x, e.z) && (wildRiverNear(e.x, e.z, 0) || wildLakeNear(e.x, e.z))), y: [...new Set(T.map(e => e.mesh.position.y))],
    fish: T.every(e => e.limbs.wolf && e.limbs.wolf.fish), falls: +(src - end).toFixed(1) };
  T.sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz));
  const e = T.find(o => wildDownstream(o.x, o.z) != null); if (!e) return out;
  for (const o of ZE) o._duelHold = o !== e; e._w = { mode: 'graze', t: 99 }; e.alert = false; const bx = px, bz = pz; px = e.x + 60; pz = e.z + 60; /* out of its sight and hearing while it holds */
  for (let i = 0; i < 120; i++) tickZoneEnemies(1 / 60, 0, WORLD.scene);
  const down = wildDownstream(e.x, e.z); out.head = +Math.cos(e.combatYaw - down - Math.PI).toFixed(2);
  px = e.x + Math.sin(e.combatYaw) * 15; pz = e.z + Math.cos(e.combatYaw) * 15; const x0 = e.x, z0 = e.z; let i = 0;
  for (; i < 600; i++) { tickZoneEnemies(1 / 60, 0, WORLD.scene); if (i > 10 && e._w.mode !== 'flee') break; }
  const mv = Math.hypot(e.x - x0, e.z - z0); out.dart = +mv.toFixed(1); out.down = +(((e.x - x0) * Math.sin(down) + (e.z - z0) * Math.cos(down)) / mv).toFixed(2); out.wetAfter = wildWet(e.x, e.z);
  e._w = { mode: 'graze', t: 99 }; px = e.x + 60; pz = e.z + 60; for (let k = 0; k < 120; k++) tickZoneEnemies(1 / 60, 0, WORLD.scene);
  px = e.x - Math.sin(e.combatYaw) * 1.1; pz = e.z - Math.cos(e.combatYaw) * 1.1; jumpY = -1.45; _pStep = false; for (let k = 0; k < 30; k++) tickZoneEnemies(1 / 60, 0, WORLD.scene);
  const has = () => BAG.filter(b => b && ['Trout', 'River Pike', 'Riverjaw Salmon'].includes(b.name) /* S1797 — in the Gatelands' deep water it may be a pike */).reduce((a, b) => a + (b.qty || 1), 0), b0 = has();
  out.prompt = fishPrompt(); out.took = catchFish(); out.got = has() - b0; out.gone = !ZONES.world.enemies.includes(e) && WILD_TAKEN.get(e._wildKey) === lootDay();
  for (const o of ZE) o._duelHold = false;
  const f = ZONES.world.enemies.find(o => o.swim && !o.dead && !SEA_KINDS[o.baseName]); if (!f) return out; const w0 = EQ.weapon;
  EQ.weapon = { weaponShape: 'sword', atk: [5, 6] }; out.sword = strikeCandidate(f); EQ.weapon = { weaponShape: 'spear', atk: [5, 6] }; out.spear = strikeCandidate(f); EQ.weapon = w0;
  out.over = wildArrowMisses(f, f.mesh.position.y + 1); out.at = wildArrowMisses(f, f.mesh.position.y + .2); const c0 = ZONE_CORPSES.length; killZoneEnemy(f, WORLD.scene);
  const c = ZONE_CORPSES.length > c0 ? ZONE_CORPSES[ZONE_CORPSES.length - 1] : null; out.body = c ? c.items.map(i => i.name + '×' + (i.qty || 1) + ' ' + i.weight + ' ' + i.buyPrice + 'g') : null; out.floats = +f.mesh.position.y.toFixed(2);
  return out; });
console.log('  trout:', JSON.stringify(trout));
check(`trout hold in the river (${trout.n} over ${(trout.per || []).length} chunks, ${JSON.stringify(trout.per)} each), a metre under, head to the current (${trout.head})`,
  trout.n >= 1 && trout.per.every(k => k >= 1 && k <= 3) && trout.wet && trout.y.length === 1 && trout.y[0] === -1 && trout.fish && trout.head > .9 && trout.falls > 0, trout);
check(`one seen at 15 m darts ${trout.dart} m downstream (${trout.down}); crept up on swimming, E takes it (${trout.prompt}, +${trout.got})`,
  Math.abs(trout.dart - 10) < .6 && trout.down > .8 && trout.wetAfter && trout.prompt && trout.took && trout.got === 1 && trout.gone, trout);
check(`from the bank a sword passes over it, the spear reaches it; an arrow a metre over misses, one at its height strikes; struck, it floats up with ${JSON.stringify(trout.body)}`,
  trout.sword === false && trout.spear === true && trout.over === true && trout.at === false && JSON.stringify(trout.body) === '["Trout×1 0.6 9g"]' && Math.abs(trout.floats) < .05, trout);
const wt = await page.evaluate(() => { const G = [...CELLS.values()].filter(c => c.type !== 'sea' && !c.home && nationKeyOf(c.i, c.j) === 'gatelands'), C = G.map(c => watcherAt(c)).filter(Boolean);
  const again = G.map(c => { const keep = c._watcher; c._watcher = undefined; const d = watcherAt(c); c._watcher = keep; return d; }).filter(Boolean);
  const same = again.length === C.length && again.every((d, i) => d.id === C[i].id && d.x === C[i].x && d.z === C[i].z);
  C.sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz)); const D = C[0], out = { cells: G.length, n: C.length, same, id: D && D.id };
  if (!D) return out; px = D.x + Math.sin(D.ry) * 20; pz = D.z + Math.cos(D.ry) * 20; stream(px, pz, true); { const t1 = performance.now(); while (JOBS.length && performance.now() - t1 < 20000) runJobs(); } _wildT = 0; tickWildSpawn(.1);
  const e = ZONES.world.enemies.find(o => o._wildKey === D.id && !o.dead), sh = ZONES.world.enemies.filter(o => o._wildKey && o._wildKey.startsWith(D.id + ':s'));
  if (!e) return out; let cast = 0, scast = 0; e.mesh.traverse(o => { if ((o.isMesh || o.isPoints) && o.castShadow) cast++; }); sh.forEach(s => { let k = 0; s.mesh.traverse(o => { if (o.isMesh && o.castShadow) k++; }); if (k) scast++; });
  Object.assign(out, { name: e.name, cast, sheep: sh.length, scast, sd: sh.map(s => +Math.hypot(s.x - e.x, s.z - e.z).toFixed(1)) });
  { const rig = e.limbs.wolf; out.built = _drive(() => rig.hc && rig.hc.L < 2, 900); const H = rig.hc; /* S1785 — it sits, in the kit's own sit */
    if (H) { const g0 = activeTerrainH(e.x, e.z), w = b => H.C.byName[b].getWorldPosition(new THREE.Vector3()), m0 = Array.from(H.C.skel.boneMatrices);
      _drive(() => false, 40); H.C.root.updateMatrixWorld(true); H.C.skel.update(); let mv = 0; H.C.skel.boneMatrices.forEach((v, i) => { mv = Math.max(mv, Math.abs(v - m0[i])); });
      /* S1874 — the ground is read where it is when the body is read: the world loads on through the 40 frames, and the watcher is set on
         the ground each tick (watchTick), so a ground read before them can be off by what loaded since (CI, 5 Nov: every paw 0.038 up) */
      const gy = activeTerrainH(e.x, e.z);
      out.sit = { gait: H.C.gait, L: H.L, drift: +(gy - g0).toFixed(3), mesh: +(e.mesh.position.y - gy).toFixed(3), hips: +(w('spine0').y - gy).toFixed(3), paws: H.C.B.legs.map(L => +(w(L.names[L.names.length - 1]).y - gy).toFixed(3)), breath: +mv.toFixed(4), shadow: (() => { let k = 0; H.W.traverse(o => { if ((o.isMesh || o.isPoints) && o.castShadow) k++; }); return k; })() }; } }
  const a = D.ry + 1.8; px = D.x + Math.sin(a) * 15; pz = D.z + Math.cos(a) * 15; for (let i = 0; i < 240; i++) tickZoneEnemies(1 / 60, 0, WORLD.scene);
  const face = () => { const f = Math.atan2(px - e.x, pz - e.z); return +Math.abs(Math.atan2(Math.sin(f - e.combatYaw), Math.cos(f - e.combatYaw))).toFixed(3); };
  out.face = face(); out.bolted = sh.filter(s => Math.hypot(s.x - s.homeX, s.z - s.homeZ) > 10).length;
  px = e.x + 2.5; pz = e.z; for (let i = 0; i < 180; i++) tickZoneEnemies(1 / 60, 0, WORLD.scene);
  out.close = face(); out.moved = +Math.hypot(e.x - D.x, e.z - D.z).toFixed(3); out.alert = !!e.alert; out.wild = !!e.wild; out.hp = e.hp; out.dmg = e.dmg;
  killZoneEnemy(e, WORLD.scene); out.dead = !!e.dead; if (e.limbs.wolf.hc) { _drive(() => false, 3); out.up = e.limbs.wolf.hc.sat === false; } return out; });
console.log('  watcher:', JSON.stringify(wt));
check(`${wt.n} of ${wt.cells} Gatelands cells keep a watcher, the same when asked again; ${wt.id} stands with ${wt.sheep} sheep ${JSON.stringify(wt.sd)} m round it`,
  wt.n > 0 && wt.n < wt.cells && wt.same && wt.sheep === 3 && (wt.sd || []).every(d => d >= 4.5 && d <= 7.6), wt);
check(`it casts no shadow (${wt.cast} casters) while its sheep do (${wt.scast} of 3); it turns to keep you in front (off by ${wt.face} rad at 15 m, ${wt.close} at 2.5 m)`,
  wt.cast === 0 && wt.scast === 3 && wt.face < .1 && wt.close < .1, wt);
check(`the wolf never moves (${wt.moved} m; ${wt.bolted} of its 3 sheep ran) nor hunts (alert ${wt.alert}, ${wt.dmg} damage), and one blow takes it`,
  wt.moved === 0 && !wt.alert && wt.wild && wt.hp === 1 && wt.dmg === 0 && wt.dead, wt);
check(`it sits in the kit's own sit (${wt.sit && wt.sit.gait}): hips ${wt.sit && wt.sit.hips} m over the ground, paws at ${JSON.stringify(wt.sit && wt.sit.paws)}, breathing (${wt.sit && wt.sit.breath}), no shadow from its kit body; killed, it leaves the sit (${wt.up})`,
  !!wt.sit && wt.sit.gait === 'sit' && wt.sit.hips < .2 && wt.sit.paws.every(y => Math.abs(y) < .03) && wt.sit.breath > 1e-4 && wt.sit.shadow === 0 && wt.up === true, wt);
// S1796 — animals that answer back (#1050 A): a Gatefen Boar grazes with you 10 m off and does not bolt; within 4 m it turns on you with the
// hostile Boar's blow (5) and 16 health, holds a fight open, and gives up 25 m off; struck from 30 m it comes, and gives up past 34
const ans = await page.evaluate(() => { forceTime(12); stream(px, pz, true);
  let x = px, z = pz; for (let k = 0; k < 40 && !wildGround(x, z); k++) { x = px + (k % 7 - 3) * 9; z = pz + Math.floor(k / 7) * 9; }
  const e = keyFoe(buildZoneEnemy(WORLD.scene, STATIC_SOL, x, z, 'Gatefen Boar', null, { tier: 1, key: 'test:answer' }), 'wild:test:answer');
  e.homeX = x; e.homeZ = z; e.combatYaw = 0; ZONES.world.enemies.push(e); for (const o of ZE) o._duelHold = o !== e; const T = n => { for (let i = 0; i < n; i++) tickZoneEnemies(1 / 60, 0, WORLD.scene); };
  const o = { hp: e.hp, dmg: e.dmg, wild: !!e.wild }; px = x + 10; pz = z; T(120); o.at10 = !!e.angry || (e._w && e._w.mode === 'flee');
  px = e.x + 3; pz = e.z; PHP = PMAXHP = 500; T(60 * 4); o.at3 = !!e.angry; o.lost = 500 - PHP;
  o.fight = ZE.some(q => q && !q.dead && !q.locked && (!q.wild || q.angry) && Math.hypot(px - q.x, pz - q.z) < 20);
  px = e.x + 30; T(30); o.at30 = !!e.angry; e.alert = true; T(30); o.struck = !!e.angry; o.quit = e._quit; PHP = PMAXHP;
  for (const q of ZE) q._duelHold = false; e.dead = true; if (e.mesh.parent) e.mesh.parent.remove(e.mesh); ZONES.world.enemies.splice(ZONES.world.enemies.indexOf(e), 1); return o; });
console.log('  answer:', JSON.stringify(ans));
check(`a Gatefen Boar (${ans.hp} health, blow ${ans.dmg}) grazes at 10 m, turns on you at 3 m (${ans.lost} lost) and gives up at 30; struck from 30 m it comes (gives up past ${ans.quit && ans.quit.toFixed(1)} m)`,
  ans.wild && ans.hp === 16 && ans.dmg === 5 && !ans.at10 && ans.at3 && ans.lost > 0 && ans.fight && !ans.at30 && ans.struck && ans.quit > 30, ans);
// S1797 — the river fish (#1050 A): along the routed rivers, the Gatelands' deep water holds River Pike, the Mark's rivers Riverjaw Salmon, each
// about half of its chunk's fish, and Aurenne's only trout; taken off the body, 1.2 weight and 18 gold
const fish = await page.evaluate(() => { const seen = new Set(), t = {}, items = {};
  for (const rv of WORLD.routed.reaches) for (let k = 0; k < rv.pts.length; k += 3) { const p = rv.pts[k], cx = Math.floor(p[0] / CHUNK), cz = Math.floor(p[1] / CHUNK), key = cx + ',' + cz;
    if (seen.has(key) || seen.size >= 900) continue; seen.add(key); const ch = { cx, cz, wild: [] }; wildTroutChunk(ch, key);
    let isle = null; try { const [i, j] = cellOf(cx * CHUNK, cz * CHUNK); isle = nationKeyOf(i, j); } catch (e) {}
    for (const e of ch.wild) { const n = isle + ':' + e.baseName; t[n] = (t[n] || 0) + 1; if (!items[e.baseName]) { const it = bodyMeat(e, [], null)[0]; items[e.baseName] = [it.name, it.weight, it.buyPrice]; }
      if (e.baseName === 'River Pike' && !(SEA_Y - worldH(e.x, e.z) > 3)) t.shallowPike = (t.shallowPike || 0) + 1;
      e.dead = true; if (e.mesh && e.mesh.parent) e.mesh.parent.remove(e.mesh); const ix = ZONES.world.enemies.indexOf(e); if (ix >= 0) ZONES.world.enemies.splice(ix, 1); } }
  return { t, items, chunks: seen.size }; });
console.log('  fish:', JSON.stringify(fish));
{ const T = fish.t, I = fish.items, share = (a, b) => (T[a] || 0) / ((T[a] || 0) + (T[b] || 0));
  check(`the river fish: Gatelands ${T['gatelands:River Pike']} pike to ${T['gatelands:Trout']} trout, the Mark ${T['mark:Riverjaw Salmon']} salmon to ${T['mark:Trout']} trout, none elsewhere; each 1.2 weight and 18 gold`,
    share('gatelands:River Pike', 'gatelands:Trout') > .3 && share('gatelands:River Pike', 'gatelands:Trout') < .6 && share('mark:Riverjaw Salmon', 'mark:Trout') > .25 && share('mark:Riverjaw Salmon', 'mark:Trout') < .6
    && !T['aurenne:River Pike'] && !T['aurenne:Riverjaw Salmon'] && !T['mark:River Pike'] && !T['gatelands:Riverjaw Salmon'] && !T.shallowPike
    && I['River Pike'][1] === 1.2 && I['River Pike'][2] === 18 && I['Riverjaw Salmon'][1] === 1.2 && I['Riverjaw Salmon'][2] === 18 && I.Trout[1] === .6, fish); }

// S1870 — OG-040's five strange beasts with bodies (Session 1852) join their islands' tables by the catalogue's habitat and rarity (S1769's
// weights): each builds as a one-blow animal on the wolf's driver with its pace; the Crownstag and the Frostmane give a deer's meat, the
// Lanternfox, the Thornrunner and the Stonejaw none; and rolled across the Mark's snow forests and tundra, the Frostmane and the Stonejaw stand
const SB = await page.evaluate(() => { const out = { k: {}, rows: {} };
  for (const k of ['Crownstag', 'Lanternfox', 'Thornrunner', 'Frostmane', 'Stonejaw']) {
    const e = buildZoneEnemy(sc, STATIC_SOL, px + 6, pz + 6, k, null, { tier: 1, key: 's1870:' + k, island: k === 'Frostmane' || k === 'Stonejaw' ? 'mark' : 'gatelands' });
    out.k[k] = { wild: !!e.wild, hp: e.hp, wolf: !!(e.limbs && e.limbs.wolf), run: WILD_PACE[k] && WILD_PACE[k].run, meat: bodyMeat(e, [], 's1870:' + k).reduce((a, it) => a + (it.qty || 1), 0) };
    if (e.mesh && e.mesh.parent) e.mesh.parent.remove(e.mesh); }
  for (const [i, t] of Object.entries(WILD_ISLE)) for (const [b, rows] of Object.entries(t)) for (const r of rows) if (out.k[r.name]) out.rows[r.name] = (out.rows[r.name] || []).concat(i + '/' + b + ':' + r.w);
  const per = {}; for (let cz = 12; cz < 245; cz += 4) for (let cx = 25; cx < 220; cx += 4) { const x = cx * CHUNK + CHUNK / 2, z = cz * CHUNK + CHUNK / 2;
    if (nationAt(x, z) !== 'mark' || worldH(x, z) < 2) continue; const b = lairBiome({ x, z }); if (b !== 'forest' && b !== 'tundra') continue;
    const ch = { cx, cz }; try { wildSpawnChunk(ch); } catch (e) { continue; }
    if (ch.wild && ch.wild.length) { const nm = ch.wild[0].name; per[b + ':' + nm] = (per[b + ':' + nm] || 0) + 1; } wildDrop(ch); }
  out.mark = { frostmane: per['forest:Frostmane'] || 0, stonejaw: per['tundra:Stonejaw'] || 0, elsewhere: (per['tundra:Frostmane'] || 0) + (per['forest:Stonejaw'] || 0) };
  return out; });
console.log('  strange:', JSON.stringify(SB));
check(`the strange beasts: five one-blow animals on the wolf's driver, meat ${['Crownstag', 'Frostmane', 'Lanternfox', 'Thornrunner', 'Stonejaw'].map(k => k + ' ' + SB.k[k].meat).join(', ')}; the Mark rolls ${SB.mark.frostmane} Frostmane groups in its forests and ${SB.mark.stonejaw} Stonejaw on its tundra`,
  Object.values(SB.k).every(o => o.wild && o.hp === 1 && o.wolf && o.run > 0) && SB.k.Crownstag.meat >= 2 && SB.k.Frostmane.meat >= 2 && !SB.k.Lanternfox.meat && !SB.k.Thornrunner.meat && !SB.k.Stonejaw.meat
  && SB.rows.Crownstag.join() === 'gatelands/forest:0.5,gatelands/autumn:0.5' && SB.rows.Lanternfox.join() === 'gatelands/forest:0.5,gatelands/autumn:0.5'
  && SB.rows.Thornrunner.join() === 'gatelands/plains:2,gatelands/moor:2' && SB.rows.Frostmane.join() === 'mark/forest:2' && SB.rows.Stonejaw.join() === 'mark/tundra:2'
  && SB.mark.frostmane >= 3 && SB.mark.stonejaw >= 3 && !SB.mark.elsewhere, SB);
// S1895 — the birds' four and the Bellthroat (bodies Sessions 1892 and 1893) join the tables by the catalogue's habitat and rarity: each builds
// as an animal on its own body; the Glasswing flies; the Stormplume and the Redcrest, which the catalogue calls hostile, answer back (#1050 A:
// 16 health, the Boar's blow); a Stormplume within 3 m turns on you and lands a blow; rolled across Aurenne's scrub, Redcrest packs of 2 to 4
const NB = await page.evaluate(() => { const out = { k: {}, rows: {} }; const isle = { Bellthroat: 'gatelands', Glasswing: 'mark', Stormplume: 'mark', Redcrest: 'aurenne', Sunfan: 'aurenne' };
  for (const k of Object.keys(isle)) {
    const e = buildZoneEnemy(sc, STATIC_SOL, px + 6, pz + 6, k, null, { tier: 1, key: 's1895:' + k, island: isle[k] });
    out.k[k] = { wild: !!e.wild, hp: e.hp, dmg: e.dmg, answer: !!e.answer, body: !!(e.limbs && (e.limbs.bird || e.limbs.wolf || e.limbs.crawl)) || !!e.mesh, fly: !!(WILD_PACE[k] && WILD_PACE[k].fly), run: WILD_PACE[k] && WILD_PACE[k].run, meat: bodyMeat(e, [], 's1895:' + k).length };
    if (e.mesh && e.mesh.parent) e.mesh.parent.remove(e.mesh); }
  for (const [i, t] of Object.entries(WILD_ISLE)) for (const [b, rows] of Object.entries(t)) for (const r of rows) if (out.k[r.name]) out.rows[r.name] = (out.rows[r.name] || []).concat(i + '/' + b + ':' + r.w);
  forceTime(12); stream(px, pz, true);
  let x = px, z = pz; for (let k = 0; k < 40 && !wildGround(x, z); k++) { x = px + (k % 7 - 3) * 9; z = pz + Math.floor(k / 7) * 9; }
  const e = keyFoe(buildZoneEnemy(WORLD.scene, STATIC_SOL, x, z, 'Stormplume', null, { tier: 1, key: 'test:plume', island: 'mark' }), 'wild:test:plume');
  e.homeX = x; e.homeZ = z; e.combatYaw = 0; ZONES.world.enemies.push(e); for (const o of ZE) o._duelHold = o !== e; const T = n => { for (let i = 0; i < n; i++) tickZoneEnemies(1 / 60, 0, WORLD.scene); };
  px = x + 10; pz = z; T(120); out.at10 = !!e.angry; px = e.x + 3; pz = e.z; PHP = PMAXHP = 500; T(60 * 4); out.at3 = !!e.angry; out.lost = 500 - PHP; PHP = PMAXHP;
  for (const q of ZE) q._duelHold = false; e.dead = true; if (e.mesh.parent) e.mesh.parent.remove(e.mesh); ZONES.world.enemies.splice(ZONES.world.enemies.indexOf(e), 1);
  const packs = []; let scrub = 0; for (let cz = 12; cz < 296; cz += 4) for (let cx = 228; cx < 444; cx += 4) { const x = cx * CHUNK + CHUNK / 2, z = cz * CHUNK + CHUNK / 2;
    if (nationAt(x, z) !== 'aurenne' || worldH(x, z) < 2) continue; if (lairBiome({ x, z }) !== 'wasteland') continue; scrub++;
    const ch = { cx, cz }; try { wildSpawnChunk(ch); } catch (er) { continue; }
    if (ch.wild && ch.wild.length && ch.wild[0].name === 'Redcrest') packs.push(ch.wild.length); wildDrop(ch); }
  out.packs = packs; out.scrub = scrub; return out; });
console.log('  strange birds:', JSON.stringify(NB));
check(`the strange birds and the Bellthroat: ${Object.entries(NB.k).map(([k, o]) => k + ' ' + o.hp + (o.answer ? ' answers' : '') + (o.fly ? ' flies' : '')).join(', ')}; a Stormplume grazes at 10 m and turns on you at 3 m (${NB.lost} lost); ${NB.packs.length} Redcrest packs in ${NB.scrub} scrub chunks (${NB.packs.join(' ')})`,
  Object.values(NB.k).every(o => o.wild && o.body && o.run > 0 && !o.meat) && NB.k.Glasswing.fly && !NB.k.Stormplume.fly && !NB.k.Redcrest.fly
  && NB.k.Stormplume.answer && NB.k.Stormplume.hp === 16 && NB.k.Stormplume.dmg === 5 && NB.k.Redcrest.answer && NB.k.Redcrest.hp === 16
  && ['Glasswing', 'Sunfan', 'Bellthroat'].every(k => NB.k[k].hp === 1 && !NB.k[k].answer)
  && NB.rows.Bellthroat.join() === 'gatelands/fen:2' && NB.rows.Glasswing.join() === 'mark/tundra:0.5,mark/moor:0.5' && NB.rows.Stormplume.join() === 'mark/tundra:0.5,mark/moor:0.5'
  && NB.rows.Redcrest.join() === 'aurenne/wasteland:0.5' && NB.rows.Sunfan.join() === 'aurenne/plains:0.5,aurenne/dunes:0.5'
  && !NB.at10 && NB.at3 && NB.lost > 0 && NB.packs.length >= 1 && NB.packs.every(n => n >= 2 && n <= 4), NB);
// S1911 — the last four of OG-040 (bodies Sessions 1906 and 1907, the crawlers' path) join the tables by the catalogue's habitat and rarity:
// each builds as an animal on its own body; the Mineprowler, which the catalogue calls hostile, answers back (#1050 A) and turns on you at 3 m;
// the Shatterhorn, a grazer, gives a deer's meat; the tortoises and the Mineprowler none
const NC = await page.evaluate(() => { const out = { k: {}, rows: {} }; const isle = { Mossback: 'gatelands', Shatterhorn: 'mark', Mineprowler: 'aurenne', Sailshell: 'aurenne' };
  for (const k of Object.keys(isle)) {
    const e = buildZoneEnemy(sc, STATIC_SOL, px + 6, pz + 6, k, null, { tier: 1, key: 's1911:' + k, island: isle[k] });
    out.k[k] = { wild: !!e.wild, hp: e.hp, dmg: e.dmg, answer: !!e.answer, body: !!(e.limbs && (e.limbs.bird || e.limbs.wolf || e.limbs.crawl)) || !!e.mesh, walk: WILD_PACE[k] && WILD_PACE[k].walk, run: WILD_PACE[k] && WILD_PACE[k].run, meat: bodyMeat(e, [], 's1911:' + k).length };
    if (e.mesh && e.mesh.parent) e.mesh.parent.remove(e.mesh); }
  for (const [i, t] of Object.entries(WILD_ISLE)) for (const [b, rows] of Object.entries(t)) for (const r of rows) if (out.k[r.name]) out.rows[r.name] = (out.rows[r.name] || []).concat(i + '/' + b + ':' + r.w);
  forceTime(12); stream(px, pz, true);
  let x = px, z = pz; for (let k = 0; k < 40 && !wildGround(x, z); k++) { x = px + (k % 7 - 3) * 9; z = pz + Math.floor(k / 7) * 9; }
  const e = keyFoe(buildZoneEnemy(WORLD.scene, STATIC_SOL, x, z, 'Mineprowler', null, { tier: 1, key: 'test:prowl', island: 'aurenne' }), 'wild:test:prowl');
  e.homeX = x; e.homeZ = z; e.combatYaw = 0; ZONES.world.enemies.push(e); for (const o of ZE) o._duelHold = o !== e; const T = n => { for (let i = 0; i < n; i++) tickZoneEnemies(1 / 60, 0, WORLD.scene); };
  px = x + 10; pz = z; T(120); out.at10 = !!e.angry; px = e.x + 3; pz = e.z; PHP = PMAXHP = 500; T(60 * 4); out.at3 = !!e.angry; out.lost = 500 - PHP; PHP = PMAXHP;
  for (const q of ZE) q._duelHold = false; e.dead = true; if (e.mesh.parent) e.mesh.parent.remove(e.mesh); ZONES.world.enemies.splice(ZONES.world.enemies.indexOf(e), 1);
  return out; });
console.log('  last four:', JSON.stringify(NC));
check(`OG-040's last four: ${Object.entries(NC.k).map(([k, o]) => k + ' ' + o.hp + (o.answer ? ' answers' : '') + ' ' + o.walk + '/' + o.run + (o.meat ? ' meat' : '')).join(', ')}; a Mineprowler grazes at 10 m and turns on you at 3 m (${NC.lost} lost)`,
  Object.values(NC.k).every(o => o.wild && o.body && o.run > 0) && NC.k.Shatterhorn.meat > 0 && ['Mossback', 'Sailshell', 'Mineprowler'].every(k => !NC.k[k].meat)
  && NC.k.Mineprowler.answer && NC.k.Mineprowler.hp === 16 && NC.k.Mineprowler.dmg === 5 && ['Mossback', 'Sailshell', 'Shatterhorn'].every(k => NC.k[k].hp === 1 && !NC.k[k].answer)
  && NC.rows.Mossback.join() === 'gatelands/forest:1,gatelands/autumn:1' && NC.rows.Shatterhorn.join() === 'mark/tundra:0.5'
  && NC.rows.Mineprowler.join() === 'aurenne/dunes:1,aurenne/wastes:1' && NC.rows.Sailshell.join() === 'aurenne/dunes:2,aurenne/wasteland:2,aurenne/wastes:2'
  && !NC.at10 && NC.at3 && NC.lost > 0, NC);
// S1913 — the Bellthroat calls at dusk (17 to 19), within 150 m, every 12 s or so; at noon, or 200 m off, it says nothing
const NBC = await page.evaluate(() => { const e = buildZoneEnemy(sc, STATIC_SOL, px + 6, pz + 6, 'Bellthroat', null, { tier: 1, key: 's1913:bell', island: 'gatelands' });
  const sb = window.sndBellthroat, ks = []; window.sndBellthroat = k => { ks.push(+k.toFixed(2)); };
  const run = (h, d, secs) => { forceTime(h); e._calls = 0; e._call = null; e._w = { mode: 'graze', t: 99 }; const T0 = { x: e.x + d, z: e.z };
    const tg = window.targetOf; window.targetOf = () => T0; try { for (let i = 0; i < secs * 10; i++) { e._w.mode = 'graze'; e._w.t = 99; bellthroatCall(e, e._w, d, .1); } } finally { window.targetOf = tg; } return e._calls; };
  const out = { dusk: run(18, 30, 60), noon: run(12, 30, 60), far: run(18, 200, 60), night: run(22, 30, 60) };
  window.sndBellthroat = sb; try { sb(.5); out.played = true; } catch (er) { out.played = String(er); } out.ks = ks; out.ok = typeof sndBellthroat === 'function'; if (e.mesh && e.mesh.parent) e.mesh.parent.remove(e.mesh); forceTime(12); return out; });
console.log('  bellthroat:', JSON.stringify(NBC));
check(`the Bellthroat's call: ${NBC.dusk} calls in a minute at dusk from 30 m (k ${NBC.ks[0]}), ${NBC.noon} at noon, ${NBC.far} from 200 m, ${NBC.night} at night`,
  NBC.ok && NBC.played === true && NBC.dusk >= 3 && NBC.dusk <= 8 && NBC.noon === 0 && NBC.far === 0 && NBC.night === 0 && NBC.ks.length === NBC.dusk && NBC.ks.every(k => k === 0.8), NBC);
// S3048 — the tawny owl (OG-142's "an owl at night"; the kit's owl, bodies S3032): in the Gatelands' two woods by night only, alone, weight 1;
// a one-blow bird that flies; on seed 1 the wood at 12773, 24373 holds one at 23h and none at noon; it hoots within 150 m by night, every 16 s
// or so, never by day, from 200 m or while it flies
const OWL = await page.evaluate(() => { const out = { rows: [], def: null, at23: [], at12: [] };
  for (const isle in WILD_ISLE) for (const b in WILD_ISLE[isle]) for (const r of WILD_ISLE[isle][b]) if (r.name === 'Tawny Owl') out.rows.push(isle + '/' + b + ':' + r.w + (r.night ? ' night' : '') + ' ' + r.n.join('-'));
  for (const b in WILD_TABLE) for (const r of WILD_TABLE[b]) if (r.name === 'Tawny Owl') out.rows.push('common/' + b);
  const D = ZONE_FOE_DEF['Tawny Owl']; out.def = D && { hp: D.hp, shape: D.shape, wild: D.wild, fly: !!(WILD_PACE['Tawny Owl'] || {}).fly, bird: !!BIRD['Tawny Owl'], plan: (HC_KINDS['Tawny Owl'] || {}).plan };
  const spawn = h => { forceTime(h); WX.type = 'clear'; for (const ch of [...WILD_CH]) wildDrop(ch); px = 12773; pz = 24373; stream(px, pz, true); _wildT = 0; tickWildSpawn(.1);
    return ZONES.world.enemies.filter(e => e.wild && !e.dead && e.name === 'Tawny Owl' && Math.hypot(e.x - px, e.z - pz) < 150).map(e => [Math.round(e.x), Math.round(e.z), e.hp]); };
  out.at23 = spawn(23); out.at12 = spawn(12);
  const e = buildZoneEnemy(sc, STATIC_SOL, px + 6, pz + 6, 'Tawny Owl', null, { tier: 1, key: 's3048:owl', island: 'gatelands' });
  const so = window.sndOwl, ks = []; window.sndOwl = k => { ks.push(+k.toFixed(2)); };
  const run = (h, d, secs, mode) => { forceTime(h); e._calls = 0; e._call = null; e._w = { mode: mode || 'graze', t: 99 };
    for (let i = 0; i < secs * 10; i++) { e._w.mode = mode || 'graze'; e._w.t = 99; owlCall(e, e._w, d, .1); } return e._calls; };
  Object.assign(out, { night: run(23, 30, 64), noon: run(12, 30, 64), far: run(23, 200, 64), flying: run(23, 30, 64, 'fly') });
  { const rig = buildAnimal('Tawny Owl', 's3048:body'), G = new THREE.Group(); G.add(rig.root); G.position.set(px + 4, WORLD.worldH(px + 4, pz), pz); WORLD.scene.add(G);
    const f = { name: 'Tawny Owl', x: G.position.x, z: pz, mesh: G, limbs: { wolf: rig, torso: rig.mesh }, dead: false }; rig.e = f; ZONES.world.enemies.push(f);
    CAM.position.set(px, WORLD.worldH(px, pz) + 1.65, pz); CAM.lookAt(G.position); CAM.updateMatrixWorld(true); /* the kit dresses a body near the eye */
    { const t1 = performance.now(); while (JOBS.length && performance.now() - t1 < 20000) runJobs(); } /* and builds none while the world's jobs wait */
    let k = 0; HBODY.last = -1e9; while (!rig.hc && !rig.hcFail && k++ < 300) hcTick(7e5 + k * (HBODY.gap + 1)); ZONES.world.enemies.splice(ZONES.world.enemies.indexOf(f), 1);
    if (rig.hc) { G.updateMatrixWorld(true); const bx = new THREE.Box3(); for (const m of rig.hc.C.meshes) bx.union(new THREE.Box3().setFromObject(m));
      out.body = { plan: rig.hc.C.g.plan, key: rig.hcKey, len: +(bx.max.z - bx.min.z).toFixed(3), top: +(bx.max.y - G.position.y).toFixed(3), low: +(bx.min.y - G.position.y).toFixed(3) }; } else out.body = { fail: !!rig.hcFail };
    G.parent.remove(G); }
  window.sndOwl = so; try { so(.5); out.played = true; } catch (er) { out.played = String(er); } out.ks = ks;
  if (e.mesh && e.mesh.parent) e.mesh.parent.remove(e.mesh); for (const ch of [...WILD_CH]) wildDrop(ch); forceTime(12); return out; });
console.log('  owl:', JSON.stringify(OWL));
check(`the tawny owl: ${OWL.rows.join(', ')}; ${OWL.def && OWL.def.hp} health, flies, the kit's ${OWL.def && OWL.def.plan} (${OWL.body && OWL.body.len} m beak to tail, ${OWL.body && OWL.body.top} m tall); the wood at 12773, 24373 holds ${OWL.at23.length} at 23h and ${OWL.at12.length} at noon; ${OWL.night} calls in 64 s at night from 30 m, ${OWL.noon} at noon, ${OWL.far} from 200 m, ${OWL.flying} flying`,
  OWL.rows.join() === 'gatelands/forest:1 night 1-1,gatelands/autumn:1 night 1-1' && OWL.def && OWL.def.hp === 1 && OWL.def.shape === 'bird' && OWL.def.wild && OWL.def.fly && OWL.def.bird && OWL.def.plan === 'owl'
  && OWL.body && OWL.body.plan === 'game:Tawny Owl' && Math.abs(OWL.body.len - .35) < .03 && OWL.body.top > .3 && OWL.body.top < .5 && Math.abs(OWL.body.low) < .02
  && OWL.at23.length === 1 && OWL.at23[0][2] === 1 && OWL.at12.length === 0
  && OWL.played === true && OWL.night >= 3 && OWL.night <= 7 && OWL.noon === 0 && OWL.far === 0 && OWL.flying === 0 && OWL.ks.length === OWL.night && OWL.ks.every(k => k === 0.8), OWL);
// S3111 — the greylag goose (Michael's A on #2526: "a gaggle of 3–5 in fens and plains by day"): in the Gatelands' fen and plains rows,
// day only, three to five, weight 3; a one-blow bird that flies; on seed 1 the plains chunk 219,372 (near 14000, 23950) holds a gaggle at
// noon and none at 23h; one startled, the whole gaggle rises
const GOOSE = await page.evaluate(() => { const out = { rows: [], def: null };
  for (const isle in WILD_ISLE) for (const b in WILD_ISLE[isle]) for (const r of WILD_ISLE[isle][b]) if (r.name === 'Greylag Goose') out.rows.push(isle + '/' + b + ':' + r.w + (r.day ? ' day' : '') + ' ' + r.n.join('-'));
  for (const b in WILD_TABLE) for (const r of WILD_TABLE[b]) if (r.name === 'Greylag Goose') out.rows.push('common/' + b);
  const D = ZONE_FOE_DEF['Greylag Goose']; out.def = D && { hp: D.hp, shape: D.shape, wild: D.wild, fly: !!(WILD_PACE['Greylag Goose'] || {}).fly, plan: (HC_KINDS['Greylag Goose'] || {}).plan };
  const spawn = h => { forceTime(h); WX.type = 'clear'; for (const ch of [...WILD_CH]) wildDrop(ch); px = 14000; pz = 23950; stream(px, pz, true); _wildT = 0; tickWildSpawn(.1);
    const ch = [...WILD_CH].find(c => chunkKey(c.cx, c.cz) === '219,372'); return ch ? ch.wild.filter(e => !e.dead) : null; };
  const night = spawn(23); out.at23 = night ? night.filter(e => e.name === 'Greylag Goose').length : -1;
  const day = spawn(12); out.at12 = day ? day.filter(e => e.name === 'Greylag Goose').length : -1;
  if (day && day.length) { out.span = +Math.max(...day.map(a => Math.max(...day.map(b => Math.hypot(a.x - b.x, a.z - b.z))))).toFixed(1);
    wildFlee(day[0], { x: day[0].x + 20, z: day[0].z }); out.rose = day.filter(e => e._w && e._w.mode === 'fly').length; }
  for (const ch of [...WILD_CH]) wildDrop(ch); forceTime(12); return out; });
console.log('  goose:', JSON.stringify(GOOSE));
check(`the greylag goose: ${GOOSE.rows.join(', ')}; ${GOOSE.def && GOOSE.def.hp} health, flies, the kit's ${GOOSE.def && GOOSE.def.plan}; chunk 219,372 holds ${GOOSE.at12} at noon (${GOOSE.span} m across) and ${GOOSE.at23} at 23h; one startled, ${GOOSE.rose} rise`,
  GOOSE.rows.join() === 'gatelands/plains:3 day 3-5,gatelands/fen:3 day 3-5' && GOOSE.def && GOOSE.def.hp === 1 && GOOSE.def.shape === 'bird' && GOOSE.def.wild && GOOSE.def.fly && GOOSE.def.plan === 'goose'
  && GOOSE.at12 >= 3 && GOOSE.at12 <= 5 && GOOSE.at23 === 0 && GOOSE.span < 12 && GOOSE.rose === GOOSE.at12, GOOSE);
// S3080 — the owl sits in a tree (backlog L; the perch pose, bodies S3079): still and unseen, the wood's owl takes the nearest drawn tree
// and sits on a branch of it, aloft and perched; startled it flies off from the branch's height, and where it lands it takes a tree again
const PERCH = await page.evaluate(() => { const out = {};
  forceTime(23); WX.type = 'clear'; for (const ch of [...WILD_CH]) wildDrop(ch); px = 12773; pz = 24373; stream(px, pz, true); _wildT = 0; tickWildSpawn(.1);
  const e = ZONES.world.enemies.find(f => f.wild && !f.dead && f.name === 'Tawny Owl'); if (!e) return out;
  px = e.x + 60; for (let i = 0; i < 3; i++) tickWildOne(e, .1);
  const P = e._perch; out.perch = P && { tree: P.tree, up: +(e.mesh.position.y - worldH(e.x, e.z)).toFixed(2) };
  if (P) { const [cx, cz] = P.tree.split(':')[0].split(',').map(Number), ch = chunks.get(chunkKey(cx, cz)); const t = ch && ch.trees.find(r => r.id === P.tree);
    out.tree = t && { sp: t.sp, d: +Math.hypot(e.x - t.x, e.z - t.z).toFixed(2), kit: LAND_TREE_KIT[t.sp] }; }
  out.flags = { perch: e.perch, aloft: e.aloft, mode: e._w.mode };
  const x0 = e.x, z0 = e.z; for (let i = 0; i < 20; i++) tickWildOne(e, .1); out.still = Math.hypot(e.x - x0, e.z - z0) < .01;
  px = e.x + 5; pz = e.z; e.alert = true; tickWildOne(e, .1); out.fly = { mode: e._w.mode, up: +(e.mesh.position.y - worldH(e.x, e.z)).toFixed(2), perch: e.perch };
  for (let i = 0; i < 900 && e._w.mode === 'fly'; i++) tickWildOne(e, .1); px = e.x + 60; for (let i = 0; i < 3; i++) tickWildOne(e, .1);
  out.again = { mode: e._w.mode, perched: !!e._perch, up: +(e.mesh.position.y - worldH(e.x, e.z)).toFixed(2), far: Math.round(Math.hypot(e.x - x0, e.z - z0)) };
  for (const ch of [...WILD_CH]) wildDrop(ch); forceTime(12); return out; });
console.log('  perch:', JSON.stringify(PERCH));
check(`the owl in a tree: on ${PERCH.tree && PERCH.tree.sp} ${PERCH.perch && PERCH.perch.tree}, ${PERCH.perch && PERCH.perch.up} m up and ${PERCH.tree && PERCH.tree.d} m from its trunk, still; startled it leaves the branch at ${PERCH.fly && PERCH.fly.up} m; ${PERCH.again && PERCH.again.far} m on it sits in a tree again, ${PERCH.again && PERCH.again.up} m up`,
  PERCH.perch && PERCH.tree && PERCH.tree.kit && PERCH.perch.up > 1.5 && PERCH.perch.up < 8 && PERCH.tree.d > .3 && PERCH.tree.d < 1.5
  && PERCH.flags.perch === .035 && PERCH.flags.aloft === true && PERCH.flags.mode === 'graze' && PERCH.still
  && PERCH.fly.mode === 'fly' && PERCH.fly.perch == null && PERCH.fly.up >= PERCH.perch.up - .05
  && PERCH.again.perched && PERCH.again.up > 1.5 && PERCH.again.far > 20, PERCH);
// S3078 — the spirit stag (OG-142's rare sight; Michael's C on #2430, a stag of light; the kit's spiritstag, bodies S3051): in the Gatelands'
// two woods by night only, alone, rare (.5); one blow, the Crownstag's pace, no meat; its pool of light (1.25 m up, 9 m) a light in its group
// that the world's light pool takes over and follows
const SPIRIT = await page.evaluate(() => { const out = { rows: [] };
  for (const isle in WILD_ISLE) for (const b in WILD_ISLE[isle]) for (const r of WILD_ISLE[isle][b]) if (r.name === 'Spirit Stag') out.rows.push(isle + '/' + b + ':' + r.w + (r.night ? ' night' : '') + ' ' + r.n.join('-'));
  const D = ZONE_FOE_DEF['Spirit Stag']; out.def = D && { hp: D.hp, wild: D.wild, walk: (WILD_PACE['Spirit Stag'] || {}).walk, run: (WILD_PACE['Spirit Stag'] || {}).run, plan: (HC_KINDS['Spirit Stag'] || {}).plan };
  forceTime(23); const e = keyFoe(buildZoneEnemy(sc, STATIC_SOL, px + 8, pz + 8, 'Spirit Stag', null, { tier: 1, key: 's3078:stag', island: 'gatelands' }), 'wild:s3078:stag');
  out.meat = bodyMeat(e, [], 's3078').length; let L = null; e.mesh.traverse(o => { if (o.isPointLight && o.name === 'spirit pool') L = o; });
  out.light = L && { y: L.position.y, d: L.distance, i: L.intensity, col: L.color.getHexString() };
  sweepLights(); const v = LSRC.find(x => x.follow === e.mesh); out.swept = !!v && !L.parent; out.follows = v && { d: v.distance, y: +(v.offset && v.offset.y).toFixed(2) };
  _lpT = 0; tickLightPool(1); out.lit = LPOOL.some(P => P.intensity > 0 && Math.abs(P.position.x - e.mesh.position.x) < .01 && Math.abs(P.position.z - e.mesh.position.z) < .01);
  e.mesh.parent.remove(e.mesh); const k = ZONES.world.enemies.indexOf(e); if (k >= 0) ZONES.world.enemies.splice(k, 1); _lpT = 0; tickLightPool(1); out.gone = !LSRC.includes(v);
  { const rig = buildAnimal('Spirit Stag', 's3078:body'), G = new THREE.Group(); G.add(rig.root); G.position.set(px + 5, WORLD.worldH(px + 5, pz), pz); WORLD.scene.add(G);
    const f = { name: 'Spirit Stag', x: G.position.x, z: pz, mesh: G, limbs: { wolf: rig, torso: rig.mesh }, dead: false }; rig.e = f; ZONES.world.enemies.push(f);
    CAM.position.set(px, WORLD.worldH(px, pz) + 1.65, pz); CAM.lookAt(G.position); CAM.updateMatrixWorld(true);
    { const t1 = performance.now(); while (JOBS.length && performance.now() - t1 < 20000) runJobs(); }
    let n = 0; HBODY.last = -1e9; while (!rig.hc && !rig.hcFail && n++ < 300) hcTick(8e5 + n * (HBODY.gap + 1)); ZONES.world.enemies.splice(ZONES.world.enemies.indexOf(f), 1);
    if (rig.hc) { G.updateMatrixWorld(true); const bx = new THREE.Box3(); for (const m of rig.hc.C.meshes) bx.union(new THREE.Box3().setFromObject(m));
      out.body = { plan: rig.hc.C.g.plan, top: +(bx.max.y - G.position.y).toFixed(2), len: +(bx.max.z - bx.min.z).toFixed(2) }; } else out.body = { fail: !!rig.hcFail };
    G.parent.remove(G); }
  forceTime(12); return out; });
console.log('  spirit:', JSON.stringify(SPIRIT));
check(`the spirit stag: ${SPIRIT.rows.join(', ')}; ${SPIRIT.def && SPIRIT.def.hp} health, ${SPIRIT.def && SPIRIT.def.walk}/${SPIRIT.def && SPIRIT.def.run} m/s, no meat; the kit's ${SPIRIT.body && SPIRIT.body.plan} (${SPIRIT.body && SPIRIT.body.top} m to the tines); its pool of light 1.25 m up, 9 m, taken by the world's light pool, lit where it stands, and gone with it`,
  SPIRIT.rows.join() === 'gatelands/forest:0.5 night 1-1,gatelands/autumn:0.5 night 1-1' && SPIRIT.def && SPIRIT.def.hp === 1 && SPIRIT.def.wild && SPIRIT.def.walk === 1.1 && SPIRIT.def.run === 9 && SPIRIT.def.plan === 'spiritstag' && SPIRIT.meat === 0
  && SPIRIT.light && SPIRIT.light.y === 1.25 && SPIRIT.light.d === 9 && SPIRIT.swept && SPIRIT.follows && SPIRIT.follows.d === 9 && SPIRIT.follows.y === 1.25 && SPIRIT.lit && SPIRIT.gone
  && SPIRIT.body && SPIRIT.body.plan === 'spiritstag' && SPIRIT.body.top > 2 && SPIRIT.body.top < 5, SPIRIT);
// S2622 — the sea's creatures (#1954 A): a sea chunk rolls one group in four by its id, by the water's depth: the shallows under 5 m the
// Starweed Ray, the turtle, the tidecrab and the jelly by night; open water the tuna, the squid and the skyskimmer; a cell all sea the angler,
// the eel and the Sailfin Ray. Each holds between the bed and the surface at its kind's depth; the same chunk rolls the same group; taken off
// the body or by hand while swimming, 1.2 weight and 18 gold, the tuna 3 and 30
const SEA = await page.evaluate(() => { const out = { t: {}, night: {}, bad: [], items: {}, chunks: 0, groups: 0, same: null };
  const R = seededRng('s2622', 'sea'), keys = [];
  let coast = 0; /* S2623 — half of them on the coast's shelf (a middle under 6 m), where the shallows and the reef are */
  for (let k = 0; k < 60000 && keys.length < 400; k++) { const cx = Math.floor((13000 + R() * 12000) / CHUNK), cz = Math.floor((13000 + R() * 12000) / CHUNK), h = WORLD.worldH(cx * CHUNK + 32, cz * CHUNK + 32);
    if (!(h < SEA_Y - WILD_SWIM.wet)) continue; const shelf = h > -6; if (!shelf && keys.length - coast >= 200) continue; if (shelf) coast++; keys.push([cx, cz]); }
  const drop = ch => { for (const e of ch.wild) { e.dead = true; if (e.mesh && e.mesh.parent) e.mesh.parent.remove(e.mesh); const ix = ZONES.world.enemies.indexOf(e); if (ix >= 0) ZONES.world.enemies.splice(ix, 1); } };
  const HAB = {}; for (const h in SEA_TABLE) for (const gr of SEA_TABLE[h]) HAB[gr.name] = h;
  for (const h of [12, 23]) { forceTime(h); const T = h === 12 ? out.t : out.night;
    for (const [cx, cz] of keys) { const key = cx + ',' + cz, ch = { cx, cz, wild: [] }; if (h === 12) out.chunks++; wildSeaChunk(ch, key); if (h === 12 && ch.wild.length) out.groups++;
      for (const e of ch.wild) { const hab = seaHabitat(e.x, e.z), n = hab + ':' + e.baseName; T[n] = (T[n] || 0) + 1; if (HAB[e.baseName] !== hab) out.bad.push(n);
        if (!e.limbs.wolf || !e.limbs.wolf.fish) out.bad.push('body ' + e.baseName);
        const y = e.mesh.position.y, bed = worldH(e.x, e.z); if (!(y >= bed - .01 && y <= SEA_Y - .29)) out.bad.push('y ' + e.baseName + ' ' + y.toFixed(2) + ' ' + bed.toFixed(2));
        if (!out.items[e.baseName]) { const it = bodyMeat(e, [], null)[0]; out.items[e.baseName] = it && [it.weight, it.buyPrice]; } }
      if (h === 12 && ch.wild.length && out.same === null) { const sig = c => c.wild.map(e => e.id + '|' + e.baseName + '|' + e.x.toFixed(2) + ',' + e.z.toFixed(2)).join(); const a = sig(ch); drop(ch);
        const c2 = { cx, cz, wild: [] }; wildSeaChunk(c2, key); out.same = a === sig(c2); drop(c2); }
      drop(ch); } }
  forceTime(12);
  /* one tuna by hand: dived beside it, E takes it */
  const [cx, cz] = keys.find(([x, z]) => seaHabitat(x * CHUNK + 32, z * CHUNK + 32) !== 'shallows') || keys[0], tx = cx * CHUNK + 32, tz = cz * CHUNK + 32;
  const e = keyFoe(buildZoneEnemy(sc, STATIC_SOL, tx, tz, 'Coastal Tuna', null, { tier: 1, key: 's2622:tuna' }), 'wild:s2622:tuna'); e._wildKey = 's2622:tuna'; e.homeX = tx; e.homeZ = tz;
  e.mesh.position.y = seaHoldY(e, tx, tz); ZONES.world.enemies.push(e); out.tunaY = +e.mesh.position.y.toFixed(2);
  const bx = px, bz = pz, by = jumpY; px = tx + 1; pz = tz; jumpY = SWIM_Y;
  const has = () => BAG.filter(b => b && b.name === 'Coastal Tuna').reduce((a, b) => a + (b.qty || 1), 0), b0 = has();
  out.swim = WORLD.isSwimming(); out.prompt = !!fishPrompt(); out.took = catchFish(); out.got = has() - b0; out.gone = !ZONES.world.enemies.includes(e) && WILD_TAKEN.get(e._wildKey) === lootDay();
  const it = BAG.find(b => b && b.name === 'Coastal Tuna'); out.tuna = it && [it.weight, it.buyPrice]; if (it) { if ((it.qty || 1) > 1) it.qty--; else BAG.splice(BAG.indexOf(it), 1); }
  px = bx; pz = bz; jumpY = by; return out; });
console.log('  sea:', JSON.stringify(SEA));
{ const T = SEA.t, N = SEA.night, I = SEA.items, sum = (o, h) => Object.keys(o).filter(k => k.startsWith(h + ':')).reduce((a, k) => a + o[k], 0);
  check(`the sea's creatures: ${SEA.groups} groups in ${SEA.chunks} sea chunks, ${sum(T, 'shallows')} in the shallows, ${sum(T, 'open')} in open water, ${sum(T, 'deep')} in the deepest, ${sum(T, 'reef')} on the reef rock; each in its habitat, at its depth, on its body; the jelly only by night (${N['shallows:Lantern Jelly'] || 0}); the same group again by the chunk's id`,
    SEA.groups > SEA.chunks * .18 && SEA.groups < SEA.chunks * .32 && !SEA.bad.length && sum(T, 'shallows') > 0 && sum(T, 'open') > 0 && sum(T, 'deep') > 0 && sum(T, 'reef') > 0
    && !T['shallows:Lantern Jelly'] && N['shallows:Lantern Jelly'] > 0 && SEA.same === true, SEA);
  check(`each 1.2 weight and 18 gold, the tuna 3 and 30; dived beside a tuna (${SEA.tunaY} m), E takes it by hand (+${SEA.got})`,
    Object.entries(I).every(([k, v]) => k === 'Coastal Tuna' ? v.join() === '3,30' : v.join() === '1.2,18') && SEA.swim && SEA.prompt && SEA.took && SEA.got === 1 && SEA.gone && SEA.tuna && SEA.tuna.join() === '3,30', SEA); }
// S2623 — the reef's three answer back (#1954 A on #1050 A): the moray, met within 4 m in the water, comes at you in the water and bites
// through the blow's resolver after its wind-up, and 25 m off gives up; the stonefish lies still until you are over it; each has the Boar's 16
const REEF = await page.evaluate(() => { const out = {}; const R = seededRng('s2623', 'reef'); let at = null;
  for (let k = 0; k < 40000 && !at; k++) { const x = 13000 + R() * 12000, z = 13000 + R() * 12000; if (seaHabitat(x, z) === 'reef' && SEA_Y - worldH(x, z) > 3) at = [x, z]; }
  if (!at) return { none: true };
  const mk = (name, x, z) => { const e = keyFoe(buildZoneEnemy(sc, STATIC_SOL, x, z, name, null, { tier: 1, key: 's2623:' + name }), 'wild:s2623:' + name);
    e._wildKey = 's2623:' + name; e.homeX = x; e.homeZ = z; e.mesh.position.y = seaHoldY(e, x, z); ZONES.world.enemies.push(e); return e; };
  const bx = px, bz = pz, by = jumpY, hp0 = PHP, sw = isSwimming; isSwimming = () => true;
  const run = (e, secs) => { for (const o of ZE) o._duelHold = o !== e; for (let i = 0; i < secs * 60; i++) tickZoneEnemies(1 / 60, performance.now(), WORLD.scene); for (const o of ZE) o._duelHold = false; };
  const m = mk('Reef Moray', at[0], at[1]); out.m = { hp: m.hp, dmg: m.dmg, answer: !!m.answer, swim: !!m.swim };
  px = at[0] + 3.2; pz = at[1]; jumpY = Math.min(SWIM_Y, Math.max(worldH(px, pz) + .9, m.mesh.position.y - .3)); /* dived to its depth */ PHP = maxHP; blocking = false; run(m, .2); out.m.angry = !!m.angry;
  const x0 = m.x; run(m, 4); out.m.came = +(m.x - x0).toFixed(2); out.m.wet = wildWet(m.x, m.z); out.m.bites = m._bites || 0; out.m.lost = hp0 > 0 ? +(maxHP - PHP).toFixed(1) : null;
  out.m.yOk = m.mesh.position.y >= worldH(m.x, m.z) - .01 && m.mesh.position.y <= SEA_Y - .29;
  px = m.x + 30; run(m, .2); out.m.quit = !m.angry;
  const s = mk('Stonefish', at[0], at[1]); s._w = { mode: 'graze', t: 99 }; px = at[0] + 2; pz = at[1]; jumpY = worldH(at[0], at[1]) + .9; run(s, .5); out.s = { far: !s.angry };
  px = at[0] + .5; run(s, 3); out.s.over = !!s.angry; out.s.moved = +Math.hypot(s.x - at[0], s.z - at[1]).toFixed(2); out.s.bites = s._bites || 0; out.s.hp = s.hp;
  for (const e of [m, s]) { e.dead = true; if (e.mesh && e.mesh.parent) e.mesh.parent.remove(e.mesh); const i = ZONES.world.enemies.indexOf(e); if (i >= 0) ZONES.world.enemies.splice(i, 1); }
  isSwimming = sw; px = bx; pz = bz; jumpY = by; PHP = maxHP; return out; });
console.log('  reef:', JSON.stringify(REEF));
check(`the reef answers back: the moray (${REEF.m && REEF.m.hp} health) met 3.2 m off at its depth turns, comes ${REEF.m && REEF.m.came} m through the water and bites ${REEF.m && REEF.m.bites} times (${REEF.m && REEF.m.lost} lost); 30 m off it gives up; the stonefish lies still until you are over it, then bites (${REEF.s && REEF.s.bites})`,
  !REEF.none && REEF.m.hp === 16 && REEF.m.dmg === 5 && REEF.m.answer && REEF.m.swim && REEF.m.angry && REEF.m.came > 1 && REEF.m.wet && REEF.m.bites >= 2 && REEF.m.lost > 0 && REEF.m.yOk && REEF.m.quit
  && REEF.s.far && REEF.s.over && REEF.s.moved < .01 && REEF.s.bites >= 1, REEF);
// S2624 — the grey seals hauled out (#1954 A): a shore chunk rolls two to five, by its id, on ground 0.2 to 1.6 m over the sea with water deep
// enough to swim within 30 m; startled, one humps to the water, then darts 10 m off and holds a metre under. Ashore a blade reaches it, in the
// water only the spear; it is not taken by hand and gives no meat
const SEAL_R = await page.evaluate(() => { const out = { groups: 0, n: [], bad: [] }; const R = seededRng('s2624', 'seal'); let one = null, tried = 0;
  const drop = ch => { for (const e of ch.wild) { e.dead = true; if (e.mesh && e.mesh.parent) e.mesh.parent.remove(e.mesh); const ix = ZONES.world.enemies.indexOf(e); if (ix >= 0) ZONES.world.enemies.splice(ix, 1); } };
  for (let k = 0; k < 40000 && tried < 300; k++) { const cx = Math.floor((13000 + R() * 12000) / CHUNK), cz = Math.floor((13000 + R() * 12000) / CHUNK), h = WORLD.worldH(cx * CHUNK + 32, cz * CHUNK + 32);
    if (!(h > -5 && h < 4)) continue; tried++; const key = cx + ',' + cz, ch = { cx, cz, wild: [] }; wildSealChunk(ch, key);
    if (ch.wild.length) { out.groups++; out.n.push(ch.wild.length);
      for (const e of ch.wild) { const hh = worldH(e.x, e.z); if (!(hh >= .2 && hh <= 1.6) || !e.ashore || !e.seal || !e._sea || !wildWet(e._sea.x, e._sea.z)) out.bad.push(e.id); }
      if (!one) { const sig = c => c.wild.map(e => e.id + '|' + e.x.toFixed(2)).join(); const a = sig(ch); drop(ch); const c2 = { cx, cz, wild: [] }; wildSealChunk(c2, key); out.same = a === sig(c2); one = c2; continue; } }
    drop(ch); }
  out.tried = tried; if (!one) return out;
  const e = one.wild[0]; for (const o of one.wild.slice(1)) { o.dead = true; if (o.mesh.parent) o.mesh.parent.remove(o.mesh); const ix = ZONES.world.enemies.indexOf(o); if (ix >= 0) ZONES.world.enemies.splice(ix, 1); }
  const w0 = EQ.weapon; EQ.weapon = { weaponShape: 'sword', atk: [5, 6] }; out.swordAshore = strikeCandidate(e);
  out.meat = bodyMeat(e, [], null).length; out.ashoreY = +(e.mesh.position.y - worldH(e.x, e.z)).toFixed(2);
  const bx = px, bz = pz; px = e.x + Math.sin(e.combatYaw) * 10; pz = e.z + Math.cos(e.combatYaw) * 10; e.alert = true; let secs = 0;
  for (const o of ZE) o._duelHold = o !== e;
  for (let i = 0; i < 60 * 30 && e.ashore; i++) { tickZoneEnemies(1 / 60, performance.now(), WORLD.scene); secs += 1 / 60; }
  out.toSea = +secs.toFixed(1); out.inWater = !e.ashore; const x1 = e.x, z1 = e.z;
  for (let i = 0; i < 60 * 4; i++) tickZoneEnemies(1 / 60, performance.now(), WORLD.scene);
  for (const o of ZE) o._duelHold = false;
  out.swam = +Math.hypot(e.x - x1, e.z - z1).toFixed(1); out.wet = wildWet(e.x, e.z); out.y = +(e.mesh.position.y).toFixed(2);
  out.swordWater = strikeCandidate(e); EQ.weapon = w0;
  const sw = isSwimming; isSwimming = () => true; px = e.x + .8; pz = e.z; jumpY = SWIM_Y; out.byHand = !!nearTrout(); isSwimming = sw;
  px = bx; pz = bz; e.dead = true; if (e.mesh.parent) e.mesh.parent.remove(e.mesh); return out; });
console.log('  seals:', JSON.stringify(SEAL_R));
check(`the seals: ${SEAL_R.groups} groups of ${JSON.stringify(SEAL_R.n)} in ${SEAL_R.tried} coastal chunks, each hauled out on the shore beside the sea; the same again by the chunk's id; startled, one reaches the water in ${SEAL_R.toSea} s and swims ${SEAL_R.swam} m off a metre under`,
  SEAL_R.groups >= 2 && SEAL_R.n.every(k => k >= 2 && k <= 5) && !SEAL_R.bad.length && SEAL_R.same && SEAL_R.inWater && SEAL_R.toSea < 15 && Math.abs(SEAL_R.swam - 10) < .8 && SEAL_R.wet && SEAL_R.y === -1
  && SEAL_R.swordAshore && !SEAL_R.swordWater && !SEAL_R.byHand && SEAL_R.meat === 0 && SEAL_R.ashoreY === 0, SEAL_R);
await g.close();
