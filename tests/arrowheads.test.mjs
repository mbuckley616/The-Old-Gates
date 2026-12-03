// Ranged by job A (Michael's B on #2153, docs/design/ranged-by-job.md), Session 2777: the arrow's head by purpose. Five heads
// (hunting, broadhead, bodkin, fire, ice), each an ammo item with `arrowHead` (arrowHeadOf, 50-travel.js), read at the hit by
// arrowDealt and arrowRider (62-actions.js): the head's multiplier by the foe's def and kind, the bodkin's def ignored, the
// broadhead's slash and bleed (1.5 a second for 6 s on flesh), fire's burn and ice's slow at the words' own numbers.
// Making them, the quiver key and the Mark's stock are the page's next sessions; the shot in the world (B) after them.
import { boot, check } from './lib/game.mjs';
import { enterDungeon } from './lib/dungeonshot.mjs';
const g = await boot(); const { page } = g;
await g.intoWorld();
await page.evaluate(() => { window._drive = (step, max) => {
  const raf = window.requestAnimationFrame, rr = REN.render; window.requestAnimationFrame = () => 0; REN.render = () => {};
  let t = performance.now(), n = 0; prevT = t;
  try { for (; n < max; n++) { if (step && step()) break; PHP = maxHP; dead = false; t += 1000 / 60; loop(t); } }
  finally { window.requestAnimationFrame = raf; REN.render = rr; prevT = 0; }
  return n; }; });

// 1. the items: names, damage types, the bodkin's metal, and a reload keeps the head
const items = await page.evaluate(() => {
  const pick = it => it && { name: it.name, head: it.arrowHead, wType: it.wType || null, dmg: it.arrowDmg, ammoType: it.ammoType, price: it.buyPrice };
  const out = { hunting: pick(arrowHeadOf('hunting')), broad: pick(arrowHeadOf('broadhead', 3)), broadSteel: pick(arrowHeadOf('broadhead', 4)),
    bodkinIron: arrowHeadOf('bodkin', 3), bodkin: pick(arrowHeadOf('bodkin', 4)), fire: pick(arrowHeadOf('fire', 3)), ice: pick(arrowHeadOf('ice', 3)),
    bolt: pick(arrowHeadOf('broadhead', 3, 12, true)), iron: pick(arrowOf(3)) };
  out.saved = pick(_serItem(arrowHeadOf('broadhead', 3, 10)));
  return out; });
console.log('items', JSON.stringify(items));
check(`five heads: ${['hunting', 'broad', 'bodkin', 'fire', 'ice'].map(k => items[k].name).join(', ')}`,
  items.hunting.name === 'Hunting Arrow' && items.broad.name === 'Iron Broadhead' && items.bodkin.name === 'Steel Bodkin'
  && items.fire.name === 'Iron Fire Arrow' && items.ice.name === 'Iron Ice Arrow' && items.bolt.name === 'Iron Broadhead Bolt' && items.bolt.ammoType === 'bolt', items);
check(`the broadhead cuts (slash), the rest take the bow's type; hunting has iron's 3–6 and price, a metal's head its arrow's (${items.broadSteel.dmg})`,
  items.broad.wType === 'slash' && items.bolt.wType === 'slash' && [items.hunting, items.bodkin, items.fire, items.ice].every(i => i.wType === null)
  && JSON.stringify(items.hunting.dmg) === '[3,6]' && items.hunting.price === items.iron.price && JSON.stringify(items.broadSteel.dmg) === JSON.stringify(items.bodkin.dmg), items);
check('a bodkin wants Steel or better: none of iron', items.bodkinIron === null, items.bodkinIron);
check(`a reload keeps the head (${items.saved.head}, ${items.saved.wType})`, items.saved.head === 'broadhead' && items.saved.wType === 'slash', items.saved);

// 2. the hit: arrowDealt on real foes for a fixed roll of 100 (no stream), no luck
const hit = await page.evaluate(() => { const f0 = ATTRS.fortune; ATTRS.fortune = 0; const out = {};
  try { for (const name of ['Wolf', 'Bandit', 'Hollowed', 'Ogre', 'Skeleton']) {
    const e = buildZoneEnemy(WORLD.scene, [], px + 3, pz + 3, name, null); e.rng = null; e.resist = {}; out[name] = { def: e.def };
    for (const h of [null, 'hunting', 'broadhead', 'bodkin', 'fire', 'ice']) { const r = arrowDealt({ arrowDmg: 100, wType: h === 'broadhead' ? 'slash' : 'pierce', arrowHead: h }, e);
      out[name][h || 'iron'] = r.dmg; if (r.defPierced) out[name].pierced = h; }
    e.dead = true; if (e.mesh && e.mesh.parent) e.mesh.parent.remove(e.mesh); } }
  finally { ATTRS.fortune = f0; }
  return out; });
console.log('hit', JSON.stringify(hit));
{ const W = hit.Wolf, B = hit.Bandit, H = hit.Hollowed, O = hit.Ogre;
  check(`hunting ×1.25 on a Wolf (def 1): ${W.hunting} against iron's ${W.iron}; ×0.6 on a Bandit (def 2): ${B.hunting} against ${B.iron}`,
    W.hunting === 125 && W.iron === 100 && B.hunting === 60 - 1 && B.iron === 99, { W, B });
  check(`broadhead ×0.8 on def 3+: Hollowed ${H.broadhead} (iron ${H.iron}), Ogre ${O.broadhead}; whole on a Bandit (${B.broadhead})`,
    H.broadhead === 80 - 1 && O.broadhead === 80 - 2 && B.broadhead === 99, { H, O, B });
  check(`bodkin takes off no def: Ogre ${O.bodkin} (iron ${O.iron}), Hollowed ${H.bodkin}; ×0.85 on a Wolf (${W.bodkin}), and says so (${O.pierced})`,
    O.bodkin === 100 && O.iron === 98 && H.bodkin === 100 && W.bodkin === 85 && O.pierced === 'bodkin', { O, H, W });
  check(`fire and ice ×0.7 up front: Wolf ${W.fire}/${W.ice}, Bandit ${B.fire}/${B.ice}`, W.fire === 70 && W.ice === 70 && B.fire === 69 && B.ice === 69, { W, B }); }

// 3. the riders, shot by the game's own bow at a Wolf and a Skeleton 5 m ahead, then 8 s of the loop
const shoot = (name, head, perks) => page.evaluate(([name, head, perks]) => { forceTime(12);
  const keep = ZE.splice(0, ZE.length), w0 = EQ.weapon, a0 = EQ.ammo, tp0 = thirdPerson, pi0 = pitch, x0 = px, z0 = pz, sk = JSON.stringify(SKILLS), f0 = ATTRS.fortune;
  EQ.weapon = { name: 'Test Bow', ico: '🏹', type: 'equip', slot: 'weapon', atk: [5, 5], weaponShape: 'bow', wType: 'pierce', twoHand: true, weight: 3 };
  EQ.ammo = arrowHeadOf(head, 3, 20); thirdPerson = false; pitch = 0; ATTRS.fortune = 0;
  if (perks) { SKILLS.tine = { lv: 75, p: 0 }; SKILLS.uisce = { lv: 75, p: 0 }; }
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  const e = unlockFoe(buildZoneEnemy(WORLD.scene, [], px + fx * 5, pz + fz * 5, name, null)); e.spd = 0; e.atkCd = 99; e.hp = e.maxHp = 9999; ZE.push(e);
  let out;
  try { fireArrow(1); const a = ZB[ZB.length - 1]; let hp1 = null, t1 = null, rid = null;
    _drive(() => { px = x0; pz = z0; e.x = px + fx * 5; e.z = pz + fz * 5; e.atkCd = 99; if (hp1 === null && e.hp < 9999) { hp1 = e.hp; t1 = playClockS;
      rid = { burn: e._burn ? +(e._burn.until - playClockS).toFixed(2) : 0, bleed: e._bleed ? +(e._bleed.until - playClockS).toFixed(2) : 0,
        slow: e._riderSlowUntil > playClockS ? +e._riderSlow.toFixed(2) : 1 }; } return hp1 !== null && playClockS - t1 > 8; }, 900);
    out = { head: a.userData.arrowHead, hit: hp1 !== null ? 9999 - hp1 : null, after: hp1 !== null ? hp1 - e.hp : null, rid }; }
  finally { EQ.weapon = w0; EQ.ammo = a0; thirdPerson = tp0; pitch = pi0; Object.assign(SKILLS, JSON.parse(sk)); ATTRS.fortune = f0; ZE.splice(0, ZE.length, ...keep);
    e.dead = true; if (e.mesh && e.mesh.parent) e.mesh.parent.remove(e.mesh); px = x0; pz = z0; }
  return out; }, [name, head, perks]);
const sBroadW = await shoot('Wolf', 'broadhead'), sBroadS = await shoot('Skeleton', 'broadhead'), sFire = await shoot('Wolf', 'fire', true),
  sIce = await shoot('Wolf', 'ice', true), sIron = await shoot('Wolf', 'hunting');
console.log('shots', JSON.stringify({ sBroadW, sBroadS, sFire, sIce, sIron }));
check(`a broadhead bleeds a Wolf 9 over 6 s after the hit (${sBroadW.after}, ${sBroadW.rid && sBroadW.rid.bleed} s)`, sBroadW.head === 'broadhead' && sBroadW.hit > 0 && sBroadW.after === 9 && sBroadW.rid.bleed === 6, sBroadW);
check(`a Skeleton does not bleed (${sBroadS.after} after the hit)`, sBroadS.hit > 0 && sBroadS.after === 0 && sBroadS.rid.bleed === 0, sBroadS);
check(`a fire arrow burns 3 a second for 4 s, 12 in all, even at Tine 75 (${sFire.after}, ${sFire.rid && sFire.rid.burn} s)`, sFire.hit > 0 && sFire.after === 12 && sFire.rid.burn === 4, sFire);
check(`an ice arrow slows by 30% (×${sIce.rid && sIce.rid.slow}), not Uisce 75's deeper slow`, sIce.hit > 0 && sIce.rid.slow === .7 && sIce.after === 0, sIce);
check(`a hunting arrow carries no rider (${sIron.after} after the hit)`, sIron.hit > 0 && sIron.after === 0, sIron);
// 4. making them (Session 2778): the bench's three heads, and fire arrows at the fire from any five arrows and a pitch
const make = await page.evaluate(() => { const out = {}, bag0 = BAG.splice(0, BAG.length), a0 = EQ.ammo, sk = JSON.stringify(SKILLS);
  const feathers = n => { for (let i = 0; i < n; i++) bagAdd({ ...BENCH_ITEMS.feathers }); };
  try { bagAdd({ ...JOINER_ITEM }); SKILLS.woodcutting = { lv: 10, p: 0 }; out.here = benchHere();
    bagAdd(survItem('log', 5)); feathers(5); bagAdd(ingotItem(3, 2)); bagAdd(ingotItem(4, 1));
    const w0 = SKILLS.woodcutting.p, h = benchMake('hunting');
    out.hunting = { n: h.n, name: h.item && h.item.name, head: h.item && h.item.arrowHead, iron: ingotCount(3), use: SKILLS.woodcutting.p - w0 };
    const b = benchMake('broadhead', 3); out.broad = { n: b.n, name: b.item && b.item.name, iron: ingotCount(3) };
    out.noIronBodkin = benchMake('bodkin', 3); out.noIronBodkin = { n: out.noIronBodkin.n, name: out.noIronBodkin.item && out.noIronBodkin.item.name, steel: ingotCount(4) };
    out.noSteel = benchMake('bodkin', 4).why; out.rows = benchRows().filter(r => r.head).map(r => r.name);
    SKILLS.woodcutting = { lv: 50, p: 0 }; out.fletcher = [benchMake('hunting').n, benchMake('broadhead', 3).n];
    // the fire: five from the quiver's iron arrows, then from a broadhead stack in the bag once the quiver is short
    bagAdd(survItem('tinderbox')); bagAdd(survItem('log')); const F = lightFire(); out.fire = !!F && atFire();
    EQ.ammo = arrowOf(3, 7); out.noPitch = cookAt('firearrows').why;
    bagAdd(survItem('pitch', 2)); const f1 = cookAt('firearrows');
    out.f1 = { made: f1.made, n: f1.n, name: f1.item && f1.item.name, head: f1.item && f1.item.arrowHead, dmg: f1.item && f1.item.arrowDmg.join('-'), quiver: EQ.ammo && EQ.ammo.qty, pitch: pitchCount() };
    const f2 = cookAt('firearrows'); const fb = BAG.find(x => x.name === 'Iron Fire Arrow');
    out.f2 = { name: f2.item && f2.item.name, wType: f2.item && (f2.item.wType || null), huntLeft: bagCount(x => x.name === 'Hunting Arrow'), fireStack: fb && fb.qty, pitch: pitchCount() };
    // a stack of broadheads alone: their slash is dropped for the bow's own type
    BAG.splice(0, BAG.length); bagAdd(arrowHeadOf('broadhead', 4, 6)); bagAdd(survItem('pitch', 1)); const f4 = cookAt('firearrows');
    out.f4 = { name: f4.item && f4.item.name, wType: f4.item && (f4.item.wType || null), dmg: f4.item && f4.item.arrowDmg.join('-'), left: bagCount(x => x.name === 'Steel Broadhead') };
    out.f3 = cookAt('firearrows').why;
  } finally { BAG.splice(0, BAG.length, ...bag0); EQ.ammo = a0; Object.assign(SKILLS, JSON.parse(sk)); }
  return out; });
console.log('make', JSON.stringify(make));
check(`the bench fletches ${make.hunting.n} Hunting Arrows from a log and feathers, no ingot (${make.hunting.iron} iron left), and teaches Woodcutting`,
  make.here && make.hunting.n === 10 && make.hunting.head === 'hunting' && make.hunting.iron === 2 && make.hunting.use > 0, make);
check(`${make.broad.n} ${make.broad.name}s from an iron ingot; a bodkin wants Steel: ${make.noIronBodkin.n} ${make.noIronBodkin.name}s from the Steel ingot, then "${make.noSteel}"`,
  make.broad.n === 8 && make.broad.name === 'Iron Broadhead' && make.broad.iron === 1 && make.noIronBodkin.name === 'Steel Bodkin' && make.noIronBodkin.steel === 0 && /steel ingot/.test(make.noSteel), make);
check(`the bench lists ${make.rows.join(', ')}; Fletcher makes half as many again (${make.fletcher.join(', ')})`,
  make.rows.join() === 'Hunting Arrows,Broadheads,Bodkins' && make.fletcher.join() === '15,12', make);
check(`at the fire, no pitch: "${make.noPitch}"; then five ${make.f1.name}s (${make.f1.dmg}) from the quiver's seven, a pitch spent`,
  make.fire && /pitch/.test(make.noPitch) && make.f1.made && make.f1.n === 5 && make.f1.name === 'Iron Fire Arrow' && make.f1.head === 'fire' && make.f1.dmg === '3-6' && make.f1.quiver === 2 && make.f1.pitch === 1, make);
check(`a quiver short of five: the bag's first stack goes instead (${make.f2.name}, ${make.f2.huntLeft} hunting left); no pitch left: "${make.f3}"`,
  make.f2.name === 'Fire Arrow' && make.f2.huntLeft === 20 && make.f2.fireStack === 5 && make.f2.pitch === 0 && /pitch/.test(make.f3), make);
check(`a broadhead dipped keeps its metal and drops its slash (${make.f4.name}, ${make.f4.dmg}, ${make.f4.wType}; ${make.f4.left} left)`,
  make.f4.name === 'Steel Fire Arrow' && make.f4.dmg === '4-8' && make.f4.wType === null && make.f4.left === 1, make.f4);
// 5. the quiver key (Session 2779): B with a bow in hand turns to the next kind in the bag, 0.4 s on the play clock with no draw
const qv = await page.evaluate(() => { const out = {}, bag0 = BAG.splice(0, BAG.length), a0 = EQ.ammo, w0 = EQ.weapon;
  const fire = new KeyboardEvent('keydown', { code: 'KeyB', bubbles: true }); const G = document.getElementById('g');
  try { EQ.weapon = { name: 'Test Bow', ico: '🏹', type: 'equip', slot: 'weapon', atk: [5, 5], weaponShape: 'bow', wType: 'pierce', twoHand: true, weight: 3 };
    EQ.ammo = arrowOf(3, 9); bagAdd(arrowHeadOf('broadhead', 3, 8)); bagAdd(arrowHeadOf('hunting', 3, 10)); bagAdd({ ...BOLT_IRON, qty: 12 });
    const t0 = playClockS; out.t1 = quiverTurn(); out.q1 = EQ.ammo.name + ' ' + EQ.ammo.qty; out.turning = quiverTurning(); out.left = +(_quiverUntil - t0).toFixed(2);
    _bowDrawing = false; out.draw = (() => { const k = _hasArrows() && !quiverTurning(); return k; })();
    _quiverUntil = 0; quiverTurn(); out.q2 = EQ.ammo.name; _quiverUntil = 0; quiverTurn(); out.q3 = EQ.ammo.name; _quiverUntil = 0; quiverTurn(); out.q4 = EQ.ammo.name;
    out.bag = BAG.filter(b => b.type === 'ammo').map(b => b.name + ' ' + b.qty).join(', ');
    _bowDrawing = true; _bowDrawT = .5; _quiverUntil = 0; quiverTurn(); out.letDown = !_bowDrawing;
    // a crossbow turns among bolts only: one kind of bolt, none other
    EQ.weapon = { ...EQ.weapon, weaponShape: 'crossbow' }; EQ.ammo = { ...BOLT_IRON, qty: 3 }; const bi = BAG.findIndex(b => b.ammoType === 'bolt'); if (bi >= 0) BAG.splice(bi, 1);
    _quiverUntil = 0; out.xb = quiverTurn(); bagAdd(arrowHeadOf('fire', 3, 5, true)); _quiverUntil = 0; quiverTurn(); out.xbq = EQ.ammo.name; XBOW.spanT = 99; out.xbShoot = (xbowShoot(), XBOW.spanT);
    EQ.weapon = null; _quiverUntil = 0; out.none = quiverTurn();
    // the key itself reaches it
    EQ.weapon = { ...w0 && w0.weaponShape === 'bow' ? w0 : { name: 'Test Bow', type: 'equip', slot: 'weapon', atk: [5, 5], weaponShape: 'bow', wType: 'pierce' } }; _quiverUntil = 0; const nm = EQ.ammo && EQ.ammo.name;
    (G || window).dispatchEvent(fire); out.key = { was: nm, now: EQ.ammo && EQ.ammo.name, turning: quiverTurning() };
    // the Mark's goods shops sell a dozen ice arrows, the Mark's make; nowhere else
    const find = nk => { for (let i = 0; i < 48; i++) for (let j = 0; j < 48; j++) { let k; try { k = nationKeyOf(i, j); } catch (e) { continue; } if (k !== nk) continue; const c = getCell(i, j), t = c && c.sites && c.sites.find(q => /^c-?\d+_-?\d+_s\d+$/.test(q.id)); if (t) return t; } return null; };
    const mk = find('mark'), ga = find('gatelands'), au = find('aurenne');
    const sold = t => t ? iceArrowsFor({ type: 'misc', siteId: t.id }).map(x => x.name + ' ' + x.qty) : null;
    out.shop = { mark: sold(mk), gat: sold(ga), aur: sold(au), smith: mk ? iceArrowsFor({ type: 'weapon', siteId: mk.id }).length : null, home: itemHome(arrowHeadOf('ice', 3, 1)), homeIron: itemHome(arrowOf(3, 1)) };
  } finally { BAG.splice(0, BAG.length, ...bag0); EQ.ammo = a0; EQ.weapon = w0; _quiverUntil = 0; _bowDrawing = false; }
  return out; });
console.log('quiver', JSON.stringify(qv));
check(`B turns the quiver: Iron Arrow → ${qv.q1}, then ${qv.q2}, ${qv.q3}, ${qv.q4} (the bag: ${qv.bag})`,
  qv.t1 && qv.q1 === 'Iron Broadhead 8' && qv.q2 === 'Hunting Arrow' && qv.q3 === 'Iron Arrow' && qv.q4 === 'Iron Broadhead' && !/Bolt/.test(qv.q2 + qv.q3), qv);
check(`it takes ${qv.left} s on the play clock, and no draw starts meanwhile; a held draw is let down`, qv.turning && qv.left === .4 && qv.draw === false && qv.letDown, qv);
check(`a crossbow turns among bolts alone (${qv.xb} with one kind; then ${qv.xbq}); no bolt is loosed while it turns; nothing in hand, nothing (${qv.none})`,
  qv.xb === false && qv.xbq === 'Iron Fire Bolt' && qv.xbShoot === 99 && qv.none === false, qv);
check(`the key B reaches it (${qv.key.was} → ${qv.key.now})`, qv.key.now !== qv.key.was && qv.key.turning, qv.key);
check(`the Mark's goods shop sells ${qv.shop.mark}; the Gatelands' ${JSON.stringify(qv.shop.gat)}, Aurenne's ${JSON.stringify(qv.shop.aur)}, the Mark's smith none; the Mark's make (${qv.shop.home})`,
  JSON.stringify(qv.shop.mark) === '["Iron Ice Arrow 12"]' && JSON.stringify(qv.shop.gat) === '[]' && JSON.stringify(qv.shop.aur) === '[]' && qv.shop.smith === 0 && qv.shop.home === 'mark' && qv.shop.homeIron === null, qv.shop);
// 5b. the noise (Session 2781): an arrow on the ground 3 m from an unaware Bandit 30 m off draws it to look; its neighbour stays
await page.evaluate(() => _drive(null, 120)); /* the chunks round the start streamed, so their trees stand */
const nz = await page.evaluate(() => { forceTime(12); const out = {}, keep = ZE.splice(0, ZE.length), x0 = px, z0 = pz, wx0 = WX.type;
  WX.cover = 0; worldState.wxSeen = {}; /* S2953 — the landing's ground is named now: no snow lying and no mud from an earlier rain under the spot */
  let fx = -Math.sin(yaw), fz = -Math.cos(yaw), far = 30, A, B, found = false;
  for (const D of [30, 45, 60, 80]) { for (let k = 0; k < 24 && !found; k++) { const an = k * Math.PI / 12, dx = Math.sin(an), dz = Math.cos(an), cx = px + dx * D, cz = pz + dz * D, qx = -dz, qz = dx; let ok = true;
      for (let u = -13; u <= 8 && ok; u += .25) for (let v = -1.5; v <= 1.5 && ok; v += .5) if (currentZoneSolid(cx + qx * u + dx * v, cz + qz * u + dz * v)) ok = false; /* the foes' line, 1.5 m either side */
      if (ok) { fx = dx; fz = dz; far = D; found = true; } } if (found) break; }
  out.found = found; const sx = -fz, sz = fx;
  try { WX.type = 'clear'; const spot = [px + fx * far, pz + fz * far];
    const mk = (ox, oz) => { const e = unlockFoe(buildZoneEnemy(WORLD.scene, [], spot[0] + ox, spot[1] + oz, 'Bandit', null)); e.atkCd = 99; e.homeX = e.x; e.homeZ = e.z; ZE.push(e); return e; };
    A = mk(sx * 3, sz * 3); B = mk(sx * 6.5, sz * 6.5);
    // the arrow itself: flown into the ground at the spot through tickArrowMotion
    const a = new THREE.Object3D(); a.position.set(spot[0], activeTerrainH(spot[0], spot[1]) + .5, spot[1]); WORLD.scene.add(a);
    a.userData = { vx: 0, vy: -10, vz: 0, life: ARROW_LIFE, isArrow: true, bowName: 'Test Bow' };
    let st = 'flying'; for (let i = 0; i < 30 && st === 'flying'; i++) st = tickArrowMotion(a, 1 / 60, true); WORLD.scene.remove(a);
    out.st = st; out.drawnA = !!A._lookAt; out.drawnB = !!B._lookAt;
    const t0 = playClockS; let at = null, scanT = null, gone = null, yaws = new Set();
    _drive(() => { px = x0; pz = z0; WX.type = 'clear'; A.atkCd = B.atkCd = 99; const L = A._lookAt;
      if (L && L.phase === 'scan' && at === null) { at = +(playClockS - t0).toFixed(2); scanT = playClockS; out.reach = +Math.hypot(A.x - spot[0], A.z - spot[1]).toFixed(2); }
      if (L && L.phase === 'scan') yaws.add(Math.round(A.combatYaw * 10));
      if (!L && at !== null) { gone = +(playClockS - scanT).toFixed(2); return true; } return A.alert; }, 1500);
    out.at = at; out.scan = gone; out.yaws = yaws.size; out.alertA = A.alert; out.alertB = B.alert; out.pace = at && +((3 - LOOK_REACH) / at / chaseSpeed(A)).toFixed(2);
    // deaf for 30 s; and a second noise draws the other
    /* S2831 — the neighbour idles about its post while A looks (it drifted from 6.5 m to 4.6 m of the spot), and the second noise there
       then drew it, so the next check's noise by it found it deaf (the weekly run of 29 Nov): it is stood back at its post first */
    B.x = B.homeX; B.z = B.homeZ; if (B.mesh) { B.mesh.position.x = B.x; B.mesh.position.z = B.z; }
    out.bAt = +Math.hypot(B.x - spot[0], B.z - spot[1]).toFixed(2);
    WX.type = 'clear'; out.again = arrowNoise(spot[0], spot[1], true) === A; out.other = arrowNoise(B.x + 1, B.z, true) === B; B._lookAt = null;
    // too far on earth (5 m), and the rain halves it
    const C = mk(sx * -12, sz * -12); out.far = arrowNoise(C.x + 4.5 * fx, C.z + 4.5 * fz, true) === C; C._lookAt = null; C._lookDeaf = 0;
    WX.type = 'rain'; out.rain = arrowNoise(C.x + 3 * fx, C.z + 3 * fz, true); out.rainNear = arrowNoise(C.x + 2 * fx, C.z + 2 * fz, true) === C; C._lookAt = null; C._lookDeaf = 0; WX.type = wx0;
    // a foe that sees you is not drawn: stand beside it, facing it
    px = C.x + fx * 2; pz = C.z + fz * 2; C.combatYaw = Math.atan2(px - C.x, pz - C.z); out.seen = arrowNoise(C.x + 1, C.z, true); px = x0; pz = z0;
  } finally { WX.type = wx0; ZE.forEach(e => { e.dead = true; if (e.mesh && e.mesh.parent) e.mesh.parent.remove(e.mesh); }); ZE.splice(0, ZE.length, ...keep); px = x0; pz = z0; }
  return out; });
console.log('noise', JSON.stringify(nz));
check(`an arrow on the ground 3 m from an unaware Bandit draws it, and not its neighbour 3.5 m beyond (${nz.drawnA}, ${nz.drawnB})`, nz.st === 'stuck-geom' && nz.drawnA && !nz.drawnB, nz);
check(`it walks there in ${nz.at} s (×${nz.pace} of its chase), stops ${nz.reach} m off, scans ${nz.scan} s (${nz.yaws} headings) and goes; no one is alerted`,
  nz.at > 0 && Math.abs(nz.pace - .6) < .08 && nz.reach <= .85 && Math.abs(nz.scan - 6) < .1 && nz.yaws > 5 && !nz.alertA && !nz.alertB, nz);
check(`one that has looked is deaf to the next (${nz.again}); a noise by the other, ${nz.bAt} m off the spot, draws it (${nz.other})`, nz.again === false && nz.other === true && nz.bAt > 5, nz);
check(`on earth 5 m: drawn at 4.5 m (${nz.far}); in rain 2.5 m: none at 3 m (${nz.rain}), drawn at 2 m (${nz.rainNear}); a foe that sees you is not drawn (${nz.seen})`,
  nz.far === true && nz.rain === null && nz.rainNear === true && nz.seen === null, nz);
// 5c. what it lands in (Session 2953): the open world's landing named by its stuff, through tickArrowMotion
const ls = await page.evaluate(() => { const out = {}, x0 = px, z0 = pz, wx0 = WX.type, cv0 = WX.cover, ws0 = worldState.wxSeen;
  const fly = (x, y, z, vx, vy, vz) => { const a = new THREE.Object3D(); a.position.set(x, y, z); WORLD.scene.add(a);
    a.userData = { vx, vy, vz, life: ARROW_LIFE, isArrow: true, bowName: 'Test Bow' };
    let st = 'flying'; for (let i = 0; i < 90 && st === 'flying'; i++) st = tickArrowMotion(a, 1 / 60, true); WORLD.scene.remove(a);
    return { st, on: a.userData.landOn || null }; };
  try { WX.type = 'clear'; WX.cover = 0; worldState.wxSeen = {};
    // a tree: the nearest loaded trunk, shot level from 4 m off
    let tree = null, bd = 1e9; for (const ch of chunks.values()) for (const s of ch.sol) if (s.tid != null) { const d = Math.hypot(s.cx - px, s.cz - pz); if (d < bd) { bd = d; tree = s; } }
    if (tree) { let r = null; for (let k = 0; k < 8 && !(r && r.on); k++) { const an = k * Math.PI / 4, sx = tree.cx + Math.sin(an) * 4, sz = tree.cz + Math.cos(an) * 4; if (currentZoneSolid(sx, sz)) continue;
        r = fly(sx, activeTerrainH(sx, sz) + 1.2, sz, -Math.sin(an) * 28, 0, -Math.cos(an) * 28); } out.tree = r; }
    // a town's house or wall: the nearest town solid that names stone, shot along its box's own axis from 3 m off (the town's boxes stand turned)
    let wall = null, WS = null; bd = 1e9; for (const S of SETTLE.values()) for (const s of S.sol) { if (impactWorldSurface(s, S) !== 'stone') continue; const d = Math.hypot(s.cx - px, s.cz - pz); if (d < bd) { bd = d; wall = s; WS = S; } }
    if (wall) { const c = wall.c !== undefined ? wall.c : 1, sn = wall.c !== undefined ? wall.s : 0; let r = null;
      for (const [lx, lz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ext = lx ? wall.rx : wall.rz, ax = lx * c + lz * sn, az = -lx * sn + lz * c, sx = wall.cx + ax * (ext + 3), sz = wall.cz + az * (ext + 3);
        if (currentZoneSolid(sx, sz)) continue; r = fly(sx, activeTerrainH(sx, sz) + 1.2, sz, -ax * 28, 0, -az * 28); if (r.st === 'stuck-geom' && r.on) break; } out.wall = r; }
    // the ground: open grass 20–300 m off, clear; then with snow lying; and a point of sea
    let gp = null; for (let rr = 20; rr < 300 && !gp; rr += 10) for (let k = 0; k < 16 && !gp; k++) { const x = px + Math.sin(k * Math.PI / 8) * rr, z = pz + Math.cos(k * Math.PI / 8) * rr; if (groundKind(x, z) === 'grass') gp = [x, z]; }
    const [gx, gz] = gp || [px + 2, pz + 2], gy = activeTerrainH(gx, gz) + .5;
    out.ground = { kind: groundKind(gx, gz), on: arrowLandSurfaceOW(gx, gy, gz, 0, 0, false) };
    WX.cover = 1; out.snow = arrowLandSurfaceOW(gx, gy, gz, 0, 0, false); WX.cover = 0;
    let sea = null; for (let r = 50; r < 3000 && !sea; r += 50) for (let k = 0; k < 16 && !sea; k++) { const x = px + Math.sin(k * Math.PI / 8) * r, z = pz + Math.cos(k * Math.PI / 8) * r; if (worldH(x, z) < SEA_Y - 1) sea = [x, z]; }
    out.sea = sea && arrowLandSurfaceOW(sea[0], SEA_Y, sea[1], 0, 0, false);
    out.R = { wood: arrowNoiseR('wood', true), stone: arrowNoiseR('stone', true), grass: arrowNoiseR('grass', true), snow: arrowNoiseR('snow', true), water: arrowNoiseR('water', true) };
  } finally { WX.type = wx0; WX.cover = cv0; worldState.wxSeen = ws0; px = x0; pz = z0; }
  return out; });
console.log('land', JSON.stringify(ls));
check(`an arrow into a tree lands in wood (${ls.tree && ls.tree.on}), into a town's wall in stone (${ls.wall && ls.wall.on}): heard ${ls.R.wood} and ${ls.R.stone} m off`,
  ls.tree && ls.tree.st === 'stuck-geom' && ls.tree.on === 'wood' && ls.wall && ls.wall.st === 'stuck-geom' && ls.wall.on === 'stone' && ls.R.wood === 10 && ls.R.stone === 10, ls);
check(`on the ground by its kind: ${ls.ground.kind} → ${ls.ground.on} (${ls.R.grass} m); with snow lying ${ls.snow}, in the sea ${ls.sea}: heard by none`,
  ls.ground.on === 'grass' && ls.snow === 'snow' && ls.sea === 'water' && ls.R.snow === 0 && ls.R.water === 0, ls);
// 6. the shot in the world (Session 2780): a fire arrow lights a cold brazier and burns a web in a gate; an iron one does neither
await enterDungeon(page, { theme: 'ruins', size: 'large', seed: 909 });
const gt = await page.evaluate(() => { const out = {};
  const fly = (t, head) => { currentFloor = t.floor; const s = t.solid, y = (t.floor === 2 ? FLOOR2_Y : 0) + 1.1;
    let dx = 1, dz = 0; if (s && (s.x1 - s.x0) > (s.z1 - s.z0)) { dx = 0; dz = 1; }
    for (const sg of [1, -1]) { const x0 = t.x - dx * sg * 3, z0 = t.z - dz * sg * 3; if (dSolid(x0, z0)) continue;
      const a = new THREE.Object3D(); a.position.set(x0, y, z0); dScene.add(a);
      a.userData = { vx: dx * sg * 28, vy: 0, vz: dz * sg * 28, life: ARROW_LIFE, isArrow: true, arrowHead: head };
      let st = 'flying'; for (let i = 0; i < 60 && st === 'flying'; i++) st = tickArrowMotion(a, 1 / 60, false);
      const r = { st, life: a.userData.stuckLife, d: +Math.hypot(a.position.x - t.x, a.position.z - t.z).toFixed(2) }; dScene.remove(a); return r; }
    return null; };
  const B = GATE_THINGS.filter(t => t.kind === 'brazier' && !t.lit && !t.seal), W = GATE_THINGS.filter(t => t.kind === 'web' && !t.burnt);
  out.n = { br: B.length, webs: W.length };
  if (B[0]) { out.iron = fly(B[0], null); out.ironLit = B[0].lit; out.fire = fly(B[0], 'fire'); out.fireLit = B[0].lit; }
  if (W[0]) { out.webIron = fly(W[0], 'broadhead'); out.webBurnt0 = W[0].burnt; out.web = fly(W[0], 'fire'); out.webBurnt = W[0].burnt; out.webOpen = !dBlk(W[0].x, W[0].z); }
  // never a seal: a seal's brazier is passed by
  const sb = { kind: 'brazier', floor: currentFloor, x: 0, z: 0, seal: 'x', lit: false }; out.sealKinds = ARROW_FIRE_KINDS.join(); out.sealSkip = (() => { const T = GATE_THINGS.slice(); GATE_THINGS.length = 0; GATE_THINGS.push(sb);
    const a = new THREE.Object3D(); a.position.set(0, 1, 0); const r = arrowFireThing(a); GATE_THINGS.length = 0; GATE_THINGS.push(...T); return r === null && !sb.lit; })();
  return out; });
console.log('gate', JSON.stringify(gt));
const dnz = await page.evaluate(() => { const out = {}; const E = ENEMIES.filter(e => !e.dead && !e.alert && e.floor === currentFloor && !e.dormant && !e.disguised && !['slime', 'mimic'].includes(enemyPostureFamily(e)));
  const e = E.find(q => Math.hypot(q.x - px, q.z - pz) > 12); if (!e) return { none: true }; const ang = Math.atan2(px - e.x, pz - e.z);
  const at = (d) => [e.x + Math.sin(ang) * d, e.z + Math.cos(ang) * d]; e.combatYaw = ang + Math.PI;
  const [x9, z9] = at(9.5), [x11, z11] = at(10.6); out.far = arrowNoise(x11, z11, false) === e; out.near = arrowNoise(x9, z9, false) === e; out.name = e.name;
  return out; });
console.log('gate noise', JSON.stringify(dnz));
check(`in a gate, stone carries 10 m: a ${dnz.name} is drawn at 9.5 m (${dnz.near}), not at 10.6 (${dnz.far})`, dnz.near === true && dnz.far === false, dnz);
check(`in a large ruin (${gt.n.br} cold braziers, ${gt.n.webs} webs): an iron arrow plants in a cold brazier and leaves it cold; a fire arrow lights it and burns out (${gt.fire && gt.fire.life} s)`,
  gt.n.br > 0 && gt.iron && gt.iron.st === 'stuck-geom' && gt.ironLit === false && gt.fire.st === 'stuck-geom' && gt.fireLit === true && gt.fire.life === 1, gt);
check(`a broadhead stops in a web and leaves it (${gt.webBurnt0}); a fire arrow burns it and the way is open`, gt.n.webs > 0 && gt.webIron && gt.webIron.st === 'stuck-geom' && gt.webBurnt0 === false && gt.webBurnt === true && gt.webOpen, gt);
check(`never a seal: the arrow fires ${gt.sealKinds}, and a seal's brazier is passed by`, gt.sealKinds === 'brazier,web,brush' && gt.sealSkip, gt);
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
