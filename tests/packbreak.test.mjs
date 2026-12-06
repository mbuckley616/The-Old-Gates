// Session 2855 — foes and bosses B (Michael's B on #2204, docs/design/foes-and-bosses-build.md), session 5: elites. In a tier 3 or 4
// place one foe of a pack of three or more is an elite, chosen on the pack's seeded stream: ×1.6 health, ×1.25 posture, its family's
// third move where it would roll a heavy (a family with none, a heavy at ×0.9 the tell and ×1.15 the blow), one more corpse roll.
// Outside Dunmore, by day; nothing is driven, the rules are read directly.
// Session 2920 — session 4, the break (Michael's A on #2253): a pack is the foes alertPack woke together, its size counted once. A pack
// of three or more breaks when its leader falls (a Captain, failing one the most health) or when ceil(2n/3) are down for people,
// ceil(n/2) for beasts. Its survivors run straight away from you, people at 4.2 m/s and beasts at 6.0, holding no turn and striking no
// blow; past 30 m they are gone, with no corpse. A camp whose foes are dead or fled is cleared. The undead fight on, and two is a duel.
// These sections are driven by the game's own loop at fixed 1/60 ticks.
// Session 2923 — below ground (section 4): in a fort or a lair a broken pack's survivors run to the cell farthest from you and cower.
import { boot, check } from './lib/game.mjs';
const g = await boot(); const { page } = g;
await g.intoWorld();
await g.settle('dunmore');
await page.evaluate(() => {
  window._spawn = (kind, x, z, id) => { const e = keyFoe(unlockFoe(buildZoneEnemy(WORLD.scene, [], x, z, kind, null)), id); ZONES.world.enemies.push(e); return e; };
  window._drop = (e) => { e.dead = true; WORLD.scene.remove(e.mesh); const L = ZONES.world.enemies; const i = L.indexOf(e); if (i >= 0) L.splice(i, 1); };
  window._pack = (kind, n, key) => { const out = []; for (let i = 0; i < n; i++) out.push(_spawn(kind, px + 20 + i * 2, pz + 20, key + ':' + i)); return out; };
});

// 1. a pack of four at tier 3, twice with one seed; the same at tier 1; a pack of two at tier 4
const pick = await page.evaluate(() => { forceTime(12); const out = {};
  for (const run of [0, 1]) { const P = _pack('Bandit', 4, 'test:camp'); const base = P.map(e => ({ hp: e.maxHp, po: e.maxPosture }));
    const e = foeElitePack(P, 'test:camp', 3); const i = P.indexOf(e);
    out['t3_' + run] = { n: P.filter(o => o.elite).length, id: e && e.id, hpK: e ? +(e.maxHp / base[i].hp).toFixed(3) : null, hpFull: e ? e.hp === e.maxHp : null,
      poK: e ? +(e.maxPosture / base[i].po).toFixed(3) : null, base: base[i] }; P.forEach(_drop); }
  { const P = _pack('Bandit', 4, 'test:camp1'); foeElitePack(P, 'test:camp1', 1); out.t1 = P.filter(o => o.elite).length; P.forEach(_drop); }
  { const P = _pack('Bandit', 2, 'test:camp2'); foeElitePack(P, 'test:camp2', 4); out.two = P.filter(o => o.elite).length; P.forEach(_drop); }
  { const ids = new Set(); for (let k = 0; k < 12; k++) { const P = _pack('Bandit', 4, 'test:spread' + k); const e = foeElitePack(P, 'test:spread' + k, 4); ids.add(e && e.id.split(':').pop()); P.forEach(_drop); } out.spread = ids.size; }
  return out; });
console.log(' pick', JSON.stringify(pick));
check(`a tier-3 pack of four has one elite (${pick.t3_0.n}), the same foe both times (${pick.t3_0.id}, ${pick.t3_1.id})`, pick.t3_0.n === 1 && pick.t3_1.n === 1 && pick.t3_0.id === pick.t3_1.id, pick);
check(`the elite has ×1.6 health (${pick.t3_0.hpK}, at full) and ×1.25 posture (${pick.t3_0.poK})`, Math.abs(pick.t3_0.hpK - 1.6) < .03 && pick.t3_0.hpFull && Math.abs(pick.t3_0.poK - 1.25) < .04, pick);
check(`none at tier 1 (${pick.t1}) or in a pack of two (${pick.two}); over 12 packs the pick lands on more than one place (${pick.spread} of 4)`, pick.t1 === 0 && pick.two === 0 && pick.spread >= 2, pick);

// 2. the heavy: a Bandit elite feints where it would go heavy; a brute (no third) goes heavy quicker and harder
const heavy = await page.evaluate(() => { const out = {};
  const wind = (e, N) => { let hv = 0, ft = 0, st = 0, tl = []; for (let k = 0; k < N; k++) { const t = foeWindUp(e); if (e._heavy) { hv++; tl.push(t); } if (e._feint) ft++; if (e._string) st++; } return { hv, ft, st, tl: tl.length ? +(tl.reduce((a, b) => a + b) / tl.length).toFixed(3) : null }; };
  const N = 400;
  { const P = _pack('Bandit', 4, 'test:h'); const e = foeElitePack(P, 'test:h', 3); const o = P.find(x => x !== e); out.banditElite = wind(e, N); out.bandit = wind(o, N); P.forEach(_drop); }
  { const P = _pack('Wolf', 4, 'test:w'); const e = foeElitePack(P, 'test:w', 3); const o = P.find(x => x !== e); out.wolfElite = wind(e, N); out.wolf = wind(o, N); P.forEach(_drop); }
  { const P = _pack('Spider', 4, 'test:s'); const e = foeElitePack(P, 'test:s', 3); const o = P.find(x => x !== e); out.spiderElite = wind(e, N); out.spider = wind(o, N);
    e._heavy = true; o._heavy = true; out.blowK = +(foeBlow(e, 10, 0) / foeBlow(o, 10, 0)).toFixed(3); e._heavy = o._heavy = false; P.forEach(_drop); }
  return out; });
console.log(' heavy', JSON.stringify(heavy));
check(`a Bandit elite never goes heavy (${heavy.banditElite.hv} of 400) and feints in its place (${heavy.banditElite.ft} feints, ${heavy.bandit.ft} for a plain one with ${heavy.bandit.hv} heavies)`,
  heavy.banditElite.hv === 0 && heavy.bandit.hv > 60 && heavy.banditElite.ft > heavy.bandit.ft + 50, heavy);
check(`a wolf elite strings in its heavy's place (${heavy.wolfElite.hv} heavies, ${heavy.wolfElite.st} strings against ${heavy.wolf.st})`, heavy.wolfElite.hv === 0 && heavy.wolfElite.st > heavy.wolf.st + 50, heavy);
check(`a spider elite (no third) keeps its heavy at ×0.9 the tell (${heavy.spiderElite.tl} against ${heavy.spider.tl}) and ×1.15 the blow (${heavy.blowK})`,
  heavy.spiderElite.hv > 60 && Math.abs(heavy.spiderElite.tl / heavy.spider.tl - .9) < .01 && Math.abs(heavy.blowK - 1.15) < .06, heavy);

// 3. a lair's master picked from the elite hands the mark on; the elite's corpse rolls once more
const more = await page.evaluate(() => { const out = {};
  { const P = _pack('Bandit', 4, 'test:lair'); const e = foeElitePack(P, 'test:lair', 4); const hp0 = e._eliteBase.maxHp; foeEliteRepick(e);
    out.lair = { back: e.maxHp === hp0 && !e.elite, n: P.filter(o => o.elite).length, other: P.some(o => o !== e && o.elite) }; P.forEach(_drop); }
  { const P = _pack('Bandit', 4, 'test:loot'); const e = foeElitePack(P, 'test:loot', 4); let calls = 0, got = 0; const f = foeEliteLoot;
    foeEliteLoot = (x, items, ds, th) => { calls++; const n0 = items.length; f(x, items, ds, th); got = items.length - n0; };
    const o = P.find(x => x !== e); try { killZoneEnemy(o, WORLD.scene); killZoneEnemy(e, WORLD.scene); } finally { foeEliteLoot = f; }
    out.loot = { calls, got }; P.forEach(_drop); }
  return out; });
console.log(' more', JSON.stringify(more));
check(`a master picked from the elite is no elite, at its own health, and another of the pack is (${more.lair.n} elite)`, more.lair.back && more.lair.n === 1 && more.lair.other, more);
check(`killing the elite rolls its corpse once more, and a plain foe does not (${more.loot.calls} call)`, more.loot.calls === 1, more);

// ── the break (session 4) ──
await page.evaluate(() => { window._drive = (step, max) => {
  const raf = window.requestAnimationFrame, rr = REN.render; window.requestAnimationFrame = () => 0; REN.render = () => {};
  let t = performance.now(), n = 0;
  try { for (; n < max; n++) { if (step(n)) break; t += 1000 / 60; loop(t); } }
  finally { window.requestAnimationFrame = raf; REN.render = rr; prevT = 0; }
  return n; };
  window._spawnU = (kind, x, z) => { const e = unlockFoe(buildZoneEnemy(WORLD.scene, [], x, z, kind, null)); ZONES.world.enemies.push(e); return e; };
  window._dropU = (e) => { e.dead = true; if (e.mesh && e.mesh.parent) e.mesh.parent.remove(e.mesh); const L = ZONES.world.enemies, i = L.indexOf(e); if (i >= 0) L.splice(i, 1); };
  window._clearU = () => { for (const e of ZONES.world.enemies.slice()) if (!e.isBoss) _dropU(e); };
  // an open spot: no solid within 12 m of it on a 1 m grid
  window._open = () => { const t = WORLD.siteAnywhere('dunmore');
    for (let a = 0; a < 60; a++) { const x = t.x + 150 + (a % 8) * 23, z = t.z + 150 + Math.floor(a / 8) * 23; let ok = true;
      for (let i = -12; i <= 12 && ok; i++) for (let j = -12; j <= 12; j++) if (currentZoneSolid(x + i, z + j)) { ok = false; break; }
      if (ok) return { x, z }; } return null; };
  // n foes of the kinds given round you at r m; the first sees you and wakes the rest (alertPack), which makes the pack
  window._wake = (kinds, r) => { const out = kinds.map((k, i) => { const a = i * 2 * Math.PI / kinds.length + .3; return _spawnU(k, px + Math.sin(a) * r, pz + Math.cos(a) * r); });
    out[0].alert = true; alertPack(out[0], 16); return out; };
  window._kill = (e) => { e.hp = 0; killZoneEnemy(e, WORLD.scene); };
  // drive until every one that ran is gone (or max ticks); the most PHP lost, any tell, and each runner's speed between 1 s and 2 s
  window._rout = (P, max) => { const ran = P.filter(e => e._rout); const at = new Map(); let tells = 0, lost = 0, t = 0, back = 0;
    _drive((n) => { const h0 = PHP; dead = false;
      for (const e of ran) { if (e.telegraphT > 0) tells++; if (!e._gone && e._rout && Math.hypot(e.x - px, e.z - pz) < 2) back++; }
      if (n === 60) for (const e of ran) at.set(e, { x: e.x, z: e.z });
      if (n === 120) for (const e of ran) { const a = at.get(e); if (a && !e._gone) a.v = Math.hypot(e.x - a.x, e.z - a.z); }
      t = n; return n > 120 && ran.every(e => e._gone || e.dead); }, max);
    const v = ran.map(e => at.get(e) && at.get(e).v).filter(x => x != null);
    return { ran: ran.length, gone: ran.filter(e => e._gone).length, ticks: t, tells, back, vMin: v.length ? +Math.min(...v).toFixed(2) : null, vMax: v.length ? +Math.max(...v).toFixed(2) : null,
      inScene: ran.filter(e => e.mesh && e.mesh.parent).length }; };
});

// 1. six Bandits with a Captain, in a camp: kill the Captain
const bandits = await page.evaluate(() => { forceTime(12); _clearU(); const o = _open(); if (!o) return { none: true };
  px = o.x; pz = o.z; yaw = 0; PHP = 1e6; maxHP = Math.max(maxHP, 1e6);
  const P = _wake(['Bandit', 'Bandit', 'Bandit Captain', 'Bandit', 'Bandit', 'Bandit'], 3);
  const pk = P[0]._pack, one = P.every(e => e._pack === pk), n = pk && pk.n, leader = pk && pk.leader && pk.leader.name;
  _drive(() => { PHP = 1e6; dead = false; return false; }, 60);
  const cap = P.find(e => /Captain/.test(e.name)); _kill(cap); const corpses0 = typeof CORPSES !== 'undefined' ? CORPSES.length : null;
  _drive(() => { PHP = 1e6; dead = false; return false; }, 2);
  const routed = P.filter(e => !e.dead && e._rout).length, broken = !!pk.broken;
  // struck while running: it runs on
  const hit = P.find(e => !e.dead && e._rout); hit.hp = hit.maxHp; applyMeleeDamage(hit, 1); hit.hp = hit.maxHp;
  PHP = 1e6; const r = _rout(P, 1500); r.hitRan = hit._gone || hit._rout; r.phpLost = 1e6 - PHP;
  /* the camp's clear, read off a camp of these foes laid in SETTLE only for the call (a live tick would read it as a town) */
  const S = { creatures: P, site: { id: 'test:camp', name: 'The Test Camp', x: o.x, z: o.z, kind: 'camp' } }; SETTLE.set('test:camp', S); if (worldState.lairs) delete worldState.lairs['test:camp'];
  try { for (let i = 0; i < 130; i++) tickSiteDeaths(); } finally { SETTLE.delete('test:camp'); } const cleared = worldState.lairs && worldState.lairs['test:camp'] != null;
  if (worldState.lairs) delete worldState.lairs['test:camp'];
  const corpses1 = typeof CORPSES !== 'undefined' ? CORPSES.length : null;
  P.forEach(_dropU); return Object.assign(r, { one, n, leader, routed, broken, cleared, corpses0, corpses1 }); });
console.log(' bandits', JSON.stringify(bandits));
check('six Bandits and a Captain woken together are one pack of six, led by the Captain', !bandits.none && bandits.one && bandits.n === 6 && bandits.leader === 'Bandit Captain', bandits);
check(`the Captain falls and the pack breaks: all five run (${bandits.routed})`, bandits.broken && bandits.routed === 5, bandits);
check(`they run at 4.2 m/s (the fastest ${bandits.vMax} m in the second second; slowest ${bandits.vMin}, by what it slid along), strike no blow (${bandits.phpLost} health lost) and start no tell (${bandits.tells})`, bandits.vMax >= 4.0 && bandits.vMax <= 4.3 && bandits.tells === 0 && bandits.phpLost === 0, bandits);
check('one struck while running runs on', bandits.hitRan, bandits);
check(`past 30 m they are gone, out of the scene, with no corpse (${bandits.gone} of ${bandits.ran} gone in ${bandits.ticks} ticks; corpses ${bandits.corpses0} → ${bandits.corpses1})`,
  bandits.gone === 5 && bandits.inScene === 0 && bandits.ticks < 1500 && bandits.corpses0 === bandits.corpses1, bandits);
check('the camp reads cleared once its Captain is dead and the rest have fled', bandits.cleared, bandits);

// 1b. S2930 — a camp's foes are one pack by their site, however far apart (the critic's s2238: Dunowen Camp's five, up to 23 m apart,
// woke as three packs, and its Captain's fall broke none). Five of one site laid 12 m round a spot (24 m across); an archer at the
// far side sees you first: one pack of five, led by the Captain, who stands 24 m from it; he falls and the other four run
const spread = await page.evaluate(() => { _clearU(); const o = _open(); px = o.x; pz = o.z; PHP = 1e6;
  const kinds = ['Bandit Archer', 'Bandit', 'Bandit Archer', 'Bandit Captain', 'Bandit'];
  const P = kinds.map((k, i) => { const a = i * 2 * Math.PI / kinds.length; const e = _spawnU(k, o.x + Math.sin(a) * 12, o.z + Math.cos(a) * 12); e._site = 'test:spread'; return e; });
  const stray = _spawnU('Bandit', o.x + 40, o.z); /* a foe of no site 28 m off stays out of it */
  P[0].alert = true; alertPack(P[0], 16);
  const pk = P[0]._pack, cap = P.find(e => /Captain/.test(e.name)), far = +Math.hypot(cap.x - P[0].x, cap.z - P[0].z).toFixed(1);
  const one = !!pk && P.every(e => e._pack === pk), n = pk && pk.n, leader = pk && pk.leader && pk.leader.name, strayIn = !!stray._pack;
  _kill(cap); _drive(() => { PHP = 1e6; dead = false; return false; }, 2);
  const routed = P.filter(e => !e.dead && e._rout).length; P.forEach(_dropU); _dropU(stray);
  return { one, n, leader, far, strayIn, routed, broken: !!(pk && pk.broken) }; });
console.log(' spread', JSON.stringify(spread));
check(`a camp of five spread 24 m across wakes from one foe as one pack of ${spread.n}, led by its Captain ${spread.far} m from the one that saw you (a foe of no site out of it), and his fall breaks it: ${spread.routed} run`,
  spread.one && spread.n === 5 && spread.leader === 'Bandit Captain' && spread.far > 16 && !spread.strayIn && spread.broken && spread.routed === 4, spread);
// 1c. S2937 — a stray of no site that wakes first beside a camp no longer takes the campers near it into its own pack (S2930's note):
// the camp forms whole by its site, the stray's pack holds only foes of no site, and the Captain's fall still breaks the camp
const strayFirst = await page.evaluate(() => { _clearU(); const o = _open(); px = o.x; pz = o.z; PHP = 1e6;
  const kinds = ['Bandit Archer', 'Bandit', 'Bandit Archer', 'Bandit Captain', 'Bandit'];
  const P = kinds.map((k, i) => { const a = i * 2 * Math.PI / kinds.length; const e = _spawnU(k, o.x + Math.sin(a) * 12, o.z + Math.cos(a) * 12); e._site = 'test:stray'; return e; });
  const near = P[0], stray = _spawnU('Bandit', near.x + 6, near.z), stray2 = _spawnU('Bandit', near.x + 9, near.z + 3);
  stray.alert = true; alertPack(stray, 16);
  const pk = P[0]._pack, one = !!pk && P.every(e => e._pack === pk), n = pk && pk.n, leader = pk && pk.leader && pk.leader.name;
  const sp = stray._pack, strayN = sp && sp.n, strayClean = !!sp && sp !== pk && sp.m.every(e => !e._site) && stray2._pack === sp;
  const cap = P.find(e => /Captain/.test(e.name)); _kill(cap); _drive(() => { PHP = 1e6; dead = false; return false; }, 2);
  const routed = P.filter(e => !e.dead && e._rout).length; P.forEach(_dropU); _dropU(stray); _dropU(stray2);
  return { one, n, leader, strayN, strayClean, routed, broken: !!(pk && pk.broken) }; });
console.log(' strayFirst', JSON.stringify(strayFirst));
check(`a stray that wakes first 6 m off a camp's edge leaves the camp whole: one pack of ${strayFirst.n} led by its ${strayFirst.leader}, the strays a pack of ${strayFirst.strayN} with no camper in it; the Captain falls and ${strayFirst.routed} run`,
  strayFirst.one && strayFirst.n === 5 && strayFirst.leader === 'Bandit Captain' && strayFirst.strayClean && strayFirst.strayN === 2 && strayFirst.broken && strayFirst.routed === 4, strayFirst);
// 1d. S3094 — #2509 A (Michael, 6 Dec 2026): a camp wakes whole. Dunowen Camp's five over 31 m: the Captain at 2 m sees you, and the
// Bandit at 6 m, the two Archers at 22 and 30 m and the Bandit at 28 m wake with him; the archers shoot; a foe of no site 25 m the
// other way does not wake. Walk 120 m off and the whole camp forgets you.
const whole = await page.evaluate(() => { forceTime(12); _clearU();
  /* dry land the camp's whole length (the archers step and shoot only there; _open can find a spot in the sea), no solid within 3 m of its line */
  const t = WORLD.siteAnywhere('dunmore'); let o = null;
  for (let a = 0; a < 400 && !o; a++) { const x = t.x - 250 + (a % 20) * 25, z = t.z - 250 + Math.floor(a / 20) * 25; if (Math.hypot(x - t.x, z - t.z) < 110) continue; let ok = true;
    for (let d = -27; d <= 34 && ok; d += 1) for (let i = -6; i <= 6; i++) { const qx = x + i * .5, qz = z - d; if (currentZoneSolid(qx, qz) || worldH(qx, qz) < 1) { ok = false; break; } }
    if (ok) o = { x, z }; }
  if (!o) return { none: true }; px = o.x; pz = o.z; yaw = 0; PHP = 1e6;
  const lay = [['Bandit Captain', 2], ['Bandit', 6], ['Bandit Archer', 22], ['Bandit', 28], ['Bandit Archer', 30]];
  const P = lay.map(([k, d], i) => { const e = _spawnU(k, o.x + (i % 2 ? 1.5 : -1.5), o.z - d); e._site = 'test:dunowen'; e.hp = e.maxHp = 1e5; return e; });
  const stray = _spawnU('Bandit', o.x, o.z + 25);
  P[0].alert = true; _drive(() => { PHP = 1e6; dead = false; return false; }, 2);
  const up = e => !!(e.alert || e._agg); /* an archer's alert becomes _agg, its shooting state (tickBehaviours) */ const woke = P.filter(up).length, strayUp = !!stray.alert, one = P.every(e => e._pack && e._pack === P[0]._pack);
  const arch = P.filter(e => /Archer/.test(e.name)); const shot = arch.map(() => 0), last = arch.map(e => e._loosedAt);
  let farAwake = 0, n = 0;
  _drive(() => { PHP = 1e6; dead = false; blocking = false; n++; arch.forEach((e, i) => { if (e._loosedAt != null && e._loosedAt !== last[i]) { last[i] = e._loosedAt; shot[i]++; } });
    if (up(P[4])) farAwake++; return false; }, 900);
  const archD = arch.map(e => +Math.hypot(e.x - px, e.z - pz).toFixed(1));
  px = o.x + 120; pz = o.z + 120; _drive(() => { PHP = 1e6; dead = false; return false; }, 120);
  const after = P.filter(up).length; P.forEach(_dropU); _dropU(stray);
  return { at: o, woke, one, strayUp, shot, archD, farAwake: +(farAwake / n).toFixed(2), after }; });
console.log(' whole', JSON.stringify(whole));
check(`a camp wakes whole (#2509 A): the Captain sees you and ${whole.woke} of 5 wake, one pack, up to 30 m off; a foe of no site 25 m the other way sleeps (${!whole.strayUp})`,
  !whole.none && whole.woke === 5 && whole.one && !whole.strayUp, whole);
check(`its archers are in the fight: shots in 15 s ${whole.shot.join(' and ')}; the archer 30 m off awake ${Math.round(whole.farAwake * 100)}% of it; 120 m off, ${whole.after} still awake`,
  whole.shot.every(k => k >= 1) && whole.farAwake >= .9 && whole.after === 0, whole);
// 2. four wolves: the first down holds, the second breaks them (ceil(4/2)); they run at 6 m/s
const wolves = await page.evaluate(() => { _clearU(); const o = _open(); px = o.x; pz = o.z; PHP = 1e6;
  const P = _wake(['Wolf', 'Wolf', 'Wolf', 'Wolf'], 3); const pk = P[0]._pack;
  _drive(() => { PHP = 1e6; dead = false; return false; }, 30);
  const not = P.filter(e => e !== pk.leader); _kill(not[0]); _drive(() => { PHP = 1e6; dead = false; return false; }, 2);
  const after1 = P.filter(e => e._rout).length;
  _kill(not[1]); _drive(() => { PHP = 1e6; dead = false; return false; }, 2);
  const after2 = P.filter(e => !e.dead && e._rout).length; const r = _rout(P, 1200);
  P.forEach(_dropU); return Object.assign(r, { n: pk.n, human: pk.human, after1, after2 }); });
console.log(' wolves', JSON.stringify(wolves));
check(`four wolves: one down, they fight on (${wolves.after1} run); two down, the other two run (${wolves.after2})`, wolves.n === 4 && !wolves.human && wolves.after1 === 0 && wolves.after2 === 2, wolves);
check(`the wolves run at 6 m/s (${wolves.vMin}–${wolves.vMax} m in the second second) and are gone past 30 m (${wolves.gone} of 2)`, wolves.vMax >= 5.7 && wolves.vMax <= 6.1 && wolves.gone === 2, wolves);

// 3. six skeletons: four down and the last two fight on; and two Bandits are a duel, never a rout
const fight = await page.evaluate(() => { _clearU(); const o = _open(); px = o.x; pz = o.z; PHP = 1e6;
  const P = _wake(['Skeleton', 'Skeleton', 'Skeleton', 'Skeleton', 'Skeleton', 'Skeleton'], 3); const pk = P[0]._pack;
  _drive(() => { PHP = 1e6; dead = false; return false; }, 30);
  for (let i = 0; i < 4; i++) _kill(P[i]);
  let tells = 0; _drive(() => { PHP = 1e6; dead = false; if (P.some(e => !e.dead && e.telegraphT > 0)) tells++; return false; }, 300);
  const sk = { n: pk.n, broken: !!pk.broken, ran: P.filter(e => e._rout).length, alert: P.filter(e => !e.dead && e.alert).length, tells };
  P.forEach(_dropU);
  const D = _wake(['Bandit', 'Bandit'], 3); const dk = D[0]._pack; _drive(() => { PHP = 1e6; dead = false; return false; }, 30);
  _kill(D[0]); _drive(() => { PHP = 1e6; dead = false; return false; }, 60);
  const duel = { n: dk.n, broken: !!dk.broken, ran: D[1]._rout === true, alert: D[1].alert };
  D.forEach(_dropU); return { sk, duel }; });
console.log(' fight on', JSON.stringify(fight));
check(`six skeletons with four down: none runs, the two left fight on (alert ${fight.sk.alert}, ${fight.sk.tells} ticks of a tell in 5 s)`, fight.sk.n === 6 && fight.sk.ran === 0 && fight.sk.alert === 2 && fight.sk.tells > 0, fight.sk);
check('two Bandits are a duel: one down, the other does not run', fight.duel.n === 2 && !fight.duel.broken && !fight.duel.ran && fight.duel.alert, fight.duel);
// 5. S2931 — on a deck: a pirate sloop's crew of three is one pack; two cut down, the third runs along her deck, and cornered at her rail
// goes over the side: gone (no corpse, no loot), so her deck is cleared (saltwater2 and blacksail waited on him for 7,200 frames)
const deck = await page.evaluate(() => { _clearU(); const s = WORLD.siteAnywhere('dunmore');
  const port = WORLD.allPorts().sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0]; WORLD.enter(port.x, port.z);
  const o = WORLD.spawnOtherShip('pirate', px + 30, pz); WORLD.boardOther(o); PHP = 1e6; dead = false;
  /* boarding wakes her crew; your first blow makes them a pack (executeStrike's alertPack) */ alertPack(o.crew[0], 16);
  _drive(() => { PHP = 1e6; dead = false; return !!(o.crew[0] && o.crew[0]._pack); }, 240);
  const pk = o.crew[0] && o.crew[0]._pack; if (!pk) return { none: true, crew: o.crew.length };
  const n = pk && pk.n, one = !!pk && o.crew.every(e => e._pack === pk);
  const keep = o.crew.find(e => e !== pk.leader) || o.crew[0]; for (const e of o.crew) if (e !== keep) { PHP = 1e6; _kill(e); }
  let t = 0, onDeck = 0, maxD = 0; _drive((k) => { PHP = 1e6; dead = false; t = k; if (!keep._gone) { maxD = Math.max(maxD, Math.hypot(keep.x - o.x, keep.z - o.z)); } return keep._gone || keep.dead; }, 600);
  return { n, one, rout: !!keep._rout || !!keep._gone, gone: !!keep._gone, over: !!keep._overboard, t, maxD: +maxD.toFixed(1), cleared: o.crew.every(e => e.dead), inScene: !!(keep.mesh && keep.mesh.parent) }; });
console.log(' deck', JSON.stringify(deck));
check(`on a deck: a sloop's crew of ${deck.n} is one pack; two down, the third runs and, cornered at her rail ${deck.maxD} m from her centre, goes over the side by tick ${deck.t} (gone, out of the scene), and her deck is cleared`,
  deck.one && deck.n === 3 && deck.rout && deck.gone && deck.over && !deck.inScene && deck.cleared && deck.t < 400, deck);
// 4. S2923 — below ground: a fort's pack (goblins, seed 7101) breaks as in the open, and each survivor runs along the cells to the cell
// it can reach farthest from you and cowers there (e._cower, S2916's pose): no blow, no tell, killable. A gate's foes make no pack.
await page.evaluate(() => { window._prevDScene = typeof dScene !== 'undefined' ? dScene : null; level = 6;
  goToDungeon(Object.assign({}, PORTALS[0], { id: 'dyn_7101', theme: 'goblin', seed: 7101, size: 'medium', interior: 'fort_barracks', kind: 'fort_door', zone: 'world', tutorial: false })); });
for (let k = 0; k < 40 && !(await page.evaluate(() => activeZoneId === 'dungeon' && scene === dScene && dScene !== window._prevDScene)); k++) await page.waitForTimeout(500);
await page.waitForTimeout(1500);
const below = await page.evaluate(() => { const out = { breaks: foeDunBreaks() };
  { const cp = currentPortal; currentPortal = Object.assign({}, cp, { interior: 'cave', kind: 'gate', lair: null, lairDoor: null }); out.gate = foeDunBreaks(); currentPortal = cp; }
  const free = (x, z) => !dSolid(x, z) && !dSolid(x + .5, z) && !dSolid(x - .5, z) && !dSolid(x, z + .5) && !dSolid(x, z - .5);
  const F = ENEMIES.filter(e => !e.dead && (e.floor || 1) === 1 && foeBreakable(e) && foeBreakHuman(e)); out.kinds = F.map(e => e.name);
  if (F.length < 4) return out; const P = F.slice(0, 4);
  // a free spot with a free ring of 2.5 m round it
  let S = null; for (let c = 1; c < dC - 1 && !S; c++) for (let r = 1; r < dR - 1 && !S; r++) { const x = dAt(c), z = dAt(r); if (!free(x, z)) continue;
    const ring = []; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4; ring.push({ x: x + Math.sin(a) * 2.5, z: z + Math.cos(a) * 2.5 }); }
    if (ring.every(p => free(p.x, p.z))) S = { x, z, ring }; }
  if (!S) return out;
  for (const x of ENEMIES) if (!P.includes(x) && !x.dead && (x.floor || 1) === 1) { x.dead = true; x._tmp = true; }
  px = S.x; pz = S.z; jumpY = 0; currentFloor = 1; P.forEach((e, i) => { e.x = S.ring[i].x; e.z = S.ring[i].z; e.alert = false; e._pack = null; e.dormant = false; e.disguised = false; e.canFlee = false; });
  P[0].alert = true; _drive(() => { PHP = 1e6; dead = false; ROLL = null; return false; }, 2);
  const pk = P[0]._pack; out.n = pk && pk.n; out.one = !!pk && P.every(e => e._pack === pk);
  if (!pk) return out; const L = pk.leader; killE(L); const lost0 = PHP;
  let tells = 0, lost = 0, cowerAt = null; const start = new Map(P.map(e => [e, { x: e.x, z: e.z }]));
  _drive((n) => { PHP = 1e6; dead = false; ROLL = null; for (const e of P) if (!e.dead && e.telegraphT > 0) tells++;
    const live = P.filter(e => !e.dead); if (cowerAt == null && live.length && live.every(e => e._cower)) cowerAt = n; return cowerAt != null && n > cowerAt + 30; }, 1800);
  const live = P.filter(e => !e.dead); const walk = foeCellWalk(dCellOf(px), dCellOf(pz));
  out.leader = L.name; out.broken = !!pk.broken; out.live = live.length; out.rout = live.filter(e => e._rout).length; out.cower = live.filter(e => e._cower).length;
  out.cowerAt = cowerAt; out.tells = tells; out.gone = P.filter(e => e._gone).length;
  // how far each ended from you by the cells' walk, against the farthest its floor holds that it could reach
  let maxW = 0; for (let k = 0; k < walk.length; k++) if (walk[k] > maxW) maxW = walk[k];
  out.ends = live.map(e => ({ w: walk[dCellOf(e.z) * dC + dCellOf(e.x)], d: +Math.hypot(e.x - start.get(e).x, e.z - start.get(e).z).toFixed(1) })); out.maxW = maxW;
  // still and harmless for 3 s with you beside it; then struck down, an ordinary death
  const c = live[0]; if (c) { const a = { x: c.x, z: c.z }; px = c.x + 1.2; pz = c.z; if (dSolid(px, pz)) px = c.x - 1.2; let t2 = 0;
    _drive(() => { PHP = 1e6; dead = false; if (c.telegraphT > 0) t2++; return false; }, 180);
    out.still = +Math.hypot(c.x - a.x, c.z - a.z).toFixed(3); out.tells2 = t2; out.alert2 = c.alert;
    killE(c); out.killed = c.dead && !c._gone; }
  for (const x of ENEMIES) if (x._tmp) { x.dead = false; x._tmp = false; } return out; });
console.log(' below', JSON.stringify(below));
check(`in a fort a pack forms below ground (${below.n} of ${(below.kinds || []).length} goblins, one pack), and in a gate none does (${below.gate})`, below.breaks && below.gate === false && below.n === 4 && below.one, below);
check(`its leader falls (${below.leader}) and the three left run and cower (${below.rout} routed, ${below.cower} cowering, by tick ${below.cowerAt}), none gone (${below.gone})`,
  below.broken && below.live === 3 && below.rout === 3 && below.cower === 3 && below.gone === 0, below);
check(`each runs off along the cells, to a cell far from you (${(below.ends || []).map(e => e.w).join(', ')} cells' walk of the floor's farthest ${below.maxW})`,
  (below.ends || []).length === 3 && below.ends.every(e => e.w >= below.maxW * .6 && e.d > 5), below);
check(`no tell while it runs or cowers (${below.tells}; ${below.tells2} with you beside it, standing still ${below.still} m), and struck down it dies as any foe`,
  below.tells === 0 && below.tells2 === 0 && below.still < .05 && below.killed, below);
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
