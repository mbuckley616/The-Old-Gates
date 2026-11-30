// Session 2855 — foes and bosses B (Michael's B on #2204, docs/design/foes-and-bosses-build.md), session 5: elites. In a tier 3 or 4
// place one foe of a pack of three or more is an elite, chosen on the pack's seeded stream: ×1.6 health, ×1.25 posture, its family's
// third move where it would roll a heavy (a family with none, a heavy at ×0.9 the tell and ×1.15 the blow), one more corpse roll.
// The break (session 4) joins this suite when it is built. Outside Dunmore, by day; nothing is driven, the rules are read directly.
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
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
