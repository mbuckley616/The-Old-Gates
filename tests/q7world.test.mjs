// Q7 "The Rubbing" in the open world, part 2 (Session 270, Michael's A on issue #32). In the burnt Ashenmoor the
// Faolchú waits on the plaza; Bram lies at his forge; Oswin and Edna are indoors. Kill it, take the Mark, see to Bram
// and Oswin, take Edna's rubbing to Aldwyn in Ironhaven: Q7 complete, all in the world.
import { boot, check } from './lib/game.mjs';
const g = await boot(); const { page } = g; const W = ms => page.waitForTimeout(ms);
await g.intoWorld(); await g.settle('ashenmoor');
const stop = g.keepAlive();
const obj = () => page.evaluate(() => QS.q7_the_rubbing.objectives.map(o => o.current || 0).join(''));
const choices = () => page.evaluate(() => [...document.querySelectorAll('#dlg-choices > *')].map(x => x.textContent.trim()));
const click = (re) => page.evaluate((src) => { const b = [...document.querySelectorAll('#dlg-choices > *')].find(x => new RegExp(src, 'i').test(x.textContent)); if (b) b.click(); return !!b; }, re);

// Q6 in, then onto the pad
await page.evaluate(() => { const t = WORLD.siteAnywhere('ashenmoor'); px = t.x + 400; pz = t.z; QS.q6_binding_stone = QS.q6_binding_stone || {}; QS.q6_binding_stone.state = 'reward'; completeQuest('q6_binding_stone'); WORLD.tick(1 / 60, performance.now()); });
await g.settle('ashenmoor');
const arrive = await page.evaluate(() => { forceTime(13); const t = WORLD.siteAnywhere('ashenmoor'); px = t.x - 10; pz = t.z - 10; for (let i = 0; i < 30; i++) WORLD.tick(1 / 60, performance.now());
  const f = ZONES.world.enemies.find(e => e.isBoss && e.bossId === 'faolchu'); const bram = ZONE_CORPSES.find(c => c.bramBody && c.zone === 'world');
  return { burned: !!worldState.ashenmoorBurned, faolchu: f && { hp: f.hp, d: Math.round(Math.hypot(f.x - t.x, f.z - t.z)), inScene: !!(f.mesh && f.mesh.parent) }, bram: bram && { d: Math.round(Math.hypot(bram.x - t.x, bram.z - t.z)), hammer: bram.items.length, inScene: !!(bram.bramGroup && bram.bramGroup.parent) } }; });
console.log(JSON.stringify(arrive), await obj());
check('the Faolchú waits on the plaza, and Bram lies at his forge with his hammer', arrive.burned && arrive.faolchu && arrive.faolchu.hp === 2000 && arrive.faolchu.d < 8 && arrive.faolchu.inScene && arrive.bram && arrive.bram.hammer === 1 && arrive.bram.inScene, arrive);

// reading Bram before the Faolchú is down doesn't count yet, and doesn't use him up
const early = await page.evaluate(() => { const b = ZONE_CORPSES.find(c => c.bramBody && c.zone === 'world'); px = b.x + .5; pz = b.z; interact(); return QS.q7_the_rubbing.objectives[3].current || 0; });

// the fight: brought low, the last blows by your hand
// its second phase calls a lesser wolf out of it, in the world's scene
await page.evaluate(() => { const e = ZONES.world.enemies.find(e => e.isBoss && e.bossId === 'faolchu'); px = e.x; pz = e.z + 5; jumpY = WORLD.worldH(px, pz); e.alert = true; e.hp = Math.round(e.maxHp * .6); });
await g.frames(4);
const adds = await page.evaluate(() => { const e = ZONES.world.enemies.find(e => e.isBoss && e.bossId === 'faolchu'); const L = ZONES.world.enemies.filter(x => x.isLesserFaolchu && !x.dead);
  return { phase: e.phaseId, n: L.length, d: L.map(x => +Math.hypot(x.x - e.x, x.z - e.z).toFixed(1)), sameScene: L.every(x => x.mesh && x.mesh.parent === e.mesh.parent) }; });
console.log(JSON.stringify({ adds }));
check('at its second phase a lesser wolf splits from its flank, in the world', adds.phase === 2 && adds.n === 1 && adds.d[0] < 4 && adds.sameScene, adds);
// (its health is set by hand, so its phase is read again as a reload reads it, with no rear and the 60% step's rear dropped: since S2865 a crossing to 5 HP
// rears it and its 4 m ring strikes for its heavy, 182 against 130 at 1.6 m, and the dead player's paused loop never swung again;
// the rear is `bossphases`'s to test, and this suite's fight is the blows)
await page.evaluate(() => { const e = ZONES.world.enemies.find(e => e.isBoss && e.bossId === 'faolchu'); px = e.x; pz = e.z + 1.6; jumpY = WORLD.worldH(px, pz); e.hp = 5; e._phase = null; e._rearUntil = e._openUntil = 0; e._rearStruck = true; e.alert = true; window._hud = null; });
await g.frames(4); await page.evaluate(() => { const h = document.getElementById('bossHpHud'); window._hud = h && h.style.display; });
// (what the slow runner does with its real frames here, done on purpose: four seconds of the fight with nobody swinging,
// so the lessers are at your heels when the swings begin; the loop below must win from there)
await page.evaluate(() => { const raf = window.requestAnimationFrame, rr = REN.render; window.requestAnimationFrame = () => 0; REN.render = () => {};
  const e = ZONES.world.enemies.find(e => e.isBoss && e.bossId === 'faolchu'); let t = performance.now();
  try { for (let n = 0; n < 240; n++) { PHP = maxHP; px = e.x; pz = e.z + 1.6; jumpY = WORLD.worldH(px, pz); t += 1000 / 60; loop(t); } }
  finally { window.requestAnimationFrame = raf; REN.render = rr; prevT = 0; }
  window._heels = ZONES.world.enemies.filter(x => x.isLesserFaolchu && !x.dead).map(x => +Math.hypot(x.x - px, x.z - pz).toFixed(2)); });
// the swings are driven by the game's own loop at fixed 1/60 ticks with the draw and the browser's frames held off (as
// `duelrhythm` does, S423): on real frames a frame of this fight took seconds on a loaded runner and the Faolchú moved
// far enough between the swing and its blow that twelve swings all missed (S401, S428, and again on 0fbebd9; S465)
await page.evaluate(() => {
  const raf = window.requestAnimationFrame, rr = REN.render; window.requestAnimationFrame = () => 0; REN.render = () => {};
  const e = ZONES.world.enemies.find(e => e.isBoss && e.bossId === 'faolchu'); let t = performance.now();
  const row = weaponAttack(EQ.weapon), cosArc = Math.cos(row.arc * Math.PI / 360);
  const _a = applyMeleeDamage; window._blows = { faolchu: 0, wolves: 0, swings: 0 }; applyMeleeDamage = function (who) { window._blows[who === e ? 'faolchu' : 'wolves']++; return _a.apply(this, arguments); };
  try { for (let n = 0; n < 60 * 30 && !e.dead; n++) {
    // (posture is held full with health and stamina, and you stand on the Faolchú's far side from its wolves: on the runner
    // the real frames before this loop let both lessers close to 0.8 units, and the three of them kept your posture broken
    // on 1,667 of 1,800 ticks, so two swings left in 30 s and it stood at 5 HP; and a blow lands on the nearest in its arc)
    PHP = maxHP; stamina = 100; PPOST.posture = PPOST.maxPosture = playerMaxPosture(); PPOST.stagUntil = 0;
    // (and on a side where no wolf is in the swing's arc nearer than the Faolchú: a blow lands on the nearest foe in the arc
    // (`resolvePlayerStrike`), and standing off the wolves' midpoint still left one at 1.3 between you on 2 of 3 swings. When
    // a blow on the Faolchú does 2 or 3 (the skills, S941), its last 5 HP need two, and the swings fed a wolf of 250 instead)
    const L = ZONES.world.enemies.filter(x => x.isLesserFaolchu && !x.dead); let ax = 0, az = 1, best = -1e9;
    for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2, cx = Math.sin(a), cz = Math.cos(a), qx = e.x + cx * 1.6, qz = e.z + cz * 1.6;
      let near = 1e9, blocked = false;
      for (const x of L) { const lx = x.x - qx, lz = x.z - qz, d = Math.hypot(lx, lz); near = Math.min(near, d);
        if (d < Math.max(1.6, row.reach) && (lx * -cx + lz * -cz) / (d || 1) > cosArc) blocked = true; }
      const score = (blocked ? -1e6 : 0) + near; if (score > best) { best = score; ax = cx; az = cz; } }
    px = e.x + ax * 1.6; pz = e.z + az * 1.6; jumpY = WORLD.worldH(px, pz); const dx = e.x - px, dz = e.z - pz; yaw = Math.atan2(-dx, -dz); pitch = -.1;
    if (atkCd <= 0 && !_pendingStrike && swingT === 0) { attack(false); window._blows.swings++; }
    t += 1000 / 60; loop(t);
    if (window._hud == null) { const h = document.getElementById('bossHpHud'); window._hud = h && h.style.display; } } }
  finally { window.requestAnimationFrame = raf; REN.render = rr; prevT = 0; applyMeleeDamage = _a; } });
await g.frames(2);
const fight = await page.evaluate(() => { const e = ZONES.world.enemies.find(e => e.isBoss && e.bossId === 'faolchu');
  const corpse = ZONE_CORPSES.find(c => c.zone === 'world' && c.items && c.items.some(i => i.name === "The Faolchú's Mark"));
  return { heels: window._heels, blows: window._blows, hp: e.hp, dead: e.dead, defeated: !!worldState.faolchuDefeated, hud: window._hud, mark: !!corpse, lessers: ZONES.world.enemies.filter(x => x.isLesserFaolchu && !x.dead).length }; });
console.log(JSON.stringify({ early, fight }), await obj());
check('reading Bram first does nothing yet (his objective waits on the Faolchú)', early === 0, early);
check('the Faolchú falls to your blows: defeated, its bar shown while it fought, the Mark on its body, its wolves gone', fight.dead && fight.defeated && fight.hud === 'block' && fight.mark && fight.lessers === 0, fight);
const mark = await page.evaluate(() => { const c = ZONE_CORPSES.find(c => c.zone === 'world' && c.items && c.items.some(i => i.name === "The Faolchú's Mark")); if (!c) return false; openLoot(c); takeLootItem(c.items.findIndex(i => i.name === "The Faolchú's Mark")); try { closeLoot(); } catch (e) {} return BAG.some(b => b.name === "The Faolchú's Mark") || (EQ.amulet && EQ.amulet.name === "The Faolchú's Mark"); });
const bram = await page.evaluate(() => { const b = ZONE_CORPSES.find(c => c.bramBody && c.zone === 'world'); px = b.x + .5; pz = b.z; interact(); try { closeLoot(); } catch (e) {} return QS.q7_the_rubbing.objectives[3].current || 0; });
const o1 = await obj(); console.log(JSON.stringify({ mark, bram }), o1);
check('the Mark taken, and Bram seen to (his objective, now the Faolchú is down)', mark && bram === 1 && o1.startsWith('1111'), { mark, bram, o1 });

// Oswin in the oratory, Edna in her cottage
// Session 2700: wait for the room and its keeper's body (S2678 holds the fade for it), not a fixed 4.5 s; and look at the keeper before E,
// as a player does: indoors E reaches what the crosshair is on (S646), and Edna's still takes E unless you look at her (S2560)
const inside = async (keeper) => { await page.evaluate((k) => { const S = WORLD.settle.get('ashenmoor'); const h = S.houses.find(x => x.keeper === k); window._inH = h; px = h.exitX; pz = h.exitZ; goToInterior(h); }, keeper);
  await page.waitForFunction(() => currentHouse === window._inH && !!intNPCMesh, null, { timeout: 60000, polling: 250 }).catch(() => {}); await g.hide();
  await page.evaluate(() => { if (intNPCMesh) { px = intNPCPos.x; pz = intNPCPos.z + 1; jumpY = 0; lookAtPt(intNPCPos.x, 1.2, intNPCPos.z); } }); await g.frames(3);
  return page.evaluate(() => { if (!intNPCMesh) return false; px = intNPCPos.x; pz = intNPCPos.z + 1; jumpY = 0; lookAtPt(intNPCPos.x, 1.2, intNPCPos.z); interact(); return dlgOpen; }); };
const leave = async () => { await page.evaluate(() => { try { closeDialog(); } catch (e) {} exitInterior(); }); await page.waitForFunction(() => currentHouse == null, null, { timeout: 60000, polling: 250 }).catch(() => {}); await g.frames(2); await g.hide(); };
const osw = await inside('Brother Oswin'); await leave();
const edna = await inside('Edna'); const c0 = await choices();
await click('I saw to them both'); await g.frames(2); const c1 = await choices(); await click('take it to him'); await g.frames(2);
const rub = await page.evaluate(() => BAG.some(b => b.name === "Edna's Rubbing")); await leave();
const o2 = await obj(); console.log(JSON.stringify({ osw, edna, c0, c1, rub }), o2);
check('Oswin and Edna are seen to; Edna gives the rubbing', osw && edna && rub && o2.startsWith('1111111'), { osw, edna, c0, c1, rub, o2 });

// Aldwyn in Ironhaven: the desk
await g.settle('ironhaven');
const al = await page.evaluate(() => { const t = WORLD.siteAnywhere('ironhaven'); px = t.x; pz = t.z + 4; for (let i = 0; i < 180; i++) WORLD.tick(1 / 60, performance.now());
  const n = ZONES.world.npcs.find(n => n.def && n.def.name === 'Aldwyn' && n.g.visible); if (!n) return null; window._n = n; px = n.g.position.x; pz = n.g.position.z + 1.2; jumpY = n.g.position.y; yaw = 0; pitch = 0; return true; });
let al2 = null;
if (al) { await g.frames(2); await page.keyboard.press('e'); await g.frames(2);
  const seen = []; for (let k = 0; k < 6 && (await page.evaluate(() => qState('q7_the_rubbing'))) !== 'complete'; k++) { const c = await choices(); seen.push(c.join(' | ')); const p = c.find(x => !/back to topics|my name is|what do you sell|where can i|about you|about this|other folk|news|safe roads/i.test(x)); if (!p) break; await click(p.replace(/^\d+\.\s*/, '').slice(0, 24).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); await g.frames(2); }
  al2 = { seen, q7: await page.evaluate(() => qState('q7_the_rubbing')), commission: await page.evaluate(() => BAG.some(b => b.name === 'Royal Mage Commission')) }; }
console.log(JSON.stringify({ al, al2 }));
check('the rubbing to Aldwyn in Ironhaven: Q7 complete, the commission in hand', al && al2 && al2.q7 === 'complete' && al2.commission, { al, al2 });
stop(); check('no page errors', g.errs.length === 0, g.errs);
await g.close();
