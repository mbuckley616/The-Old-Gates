// The jumps suite's body (Session 3057), shared by its two halves: jumps.test.mjs runs the even ids of JUMPS, jumps2.test.mjs the odd.
// tests/run.mjs stops a suite at 900 s, and on CI each jump loads the whole game in 100–150 s, so eight jumps in one suite ran out of time
// (PR #2480). Each half boots once, seeds the player's saves, opens its jumps and checks the saves read the same after them.
// From jumps.test.mjs as Session 3055 wrote it. Jump-ins (docs/design/jump-ins.md, rule 6: "one suite boots them all"). index.html?jump=<id> puts a stock character
// in one moment of the game past the title and the creator, in through WORLD.enter, on save slots of its own. This opens every id in
// JUMPS and checks it reaches play (in the open world at its spot, the title and creator gone, the banner up, no page error), that
// ?jump alone lists every id, and that the player's own saves (their index, Continue, a row in their store, a carried world) read the
// same after every jump as before. Basic, not bulletproof: it does not judge what each jump shows.
import { boot, check, localBuild } from './lib/game.mjs';
const J_SYS = {
  'lair-master': ['its master stands within 12 m on your floor, roused', s => s.boss && !s.boss.dragon && s.boss.d < 12 && s.boss.floor && s.boss.alert],
  'lair-dragon': ['the cavern\'s wyrm stands within 15 m on your floor, roused', s => s.boss && s.boss.dragon && s.boss.d < 15 && s.boss.floor && s.boss.alert],
  'crime-dunmore': ['at the shop\'s strongbox (within 1.5 m) with six picks, its keeper awake in the room with her back to you (S3090), the weapon sheathed (S3117)', s => s.box && s.box.kind === 'shop' && s.box.d < 1.5 && s.picks === 6 && s.keeper && !s.keeper.asleep && s.keeper.facing < 0 && s.sheathed],
  'lockpick': ['the shop door\'s lock open in your hands, live, with six picks', s => s.lockOpen && s.live && s.pins >= 3 && s.picks === 6],
  'inn-room': ['inside The Bramble Hearth, its keeper in the room, the weapon sheathed (S3117)', s => s.house === 'The Bramble Hearth' && s.keeper && !s.keeper.asleep && s.sheathed]
};
export async function jumpSuite(shard, of) {
  const g = await boot(); const { page } = g;
  const url = 'file://' + localBuild();

  // the player's own saves, as a player who has played would have them: an index, Continue, one row in the store, a carried world
  const SEEDED = { idx: JSON.stringify([{ key: 'cTest_manual_0', charId: 'cTest', charName: 'Ailbhe', kind: 'manual', slot: 0, level: 3, ts: 1 }]), active: 'cTest_manual_0', carry: JSON.stringify({ name: 'Ailbhe', seed: 4242 }) };
  await page.evaluate(async (S) => {
    localStorage.setItem('OG_save_index', S.idx); localStorage.setItem('OG_save_active', S.active); localStorage.setItem('og_carry', S.carry);
    await ssPut('cTest_manual_0', '{"pName":"Ailbhe","level":3}');
  }, SEEDED);
  // the player's store read raw, never through SS (which a jump points at its own)
  const theirs = () => page.evaluate(() => new Promise(res => {
    const ls = { idx: localStorage.getItem('OG_save_index'), active: localStorage.getItem('OG_save_active'), carry: localStorage.getItem('og_carry') };
    const rq = indexedDB.open('the_old_gates', 1);
    rq.onupgradeneeded = () => { const db = rq.result; if (!db.objectStoreNames.contains('saves')) db.createObjectStore('saves'); };
    rq.onsuccess = () => { const db = rq.result; const tx = db.transaction('saves', 'readonly'), st = tx.objectStore('saves'); const keys = st.getAllKeys(), row = st.get('cTest_manual_0');
      tx.oncomplete = () => { const out = Object.assign(ls, { keys: keys.result.slice().sort(), row: row.result || null }); db.close(); res(out); }; };
    rq.onerror = () => res(Object.assign(ls, { keys: null, row: null }));
  }));
  const before = await theirs();
  check('the player\'s saves are seeded before any jump', before.row && before.idx === SEEDED.idx && before.keys.includes('cTest_manual_0'), before);

  // ?jump alone: the list, one button an id
  await page.goto(url + '?jump');
  await page.waitForFunction(() => !!document.getElementById('jump-list'), null, { timeout: 120000 }).catch(() => {});
  const list = await page.evaluate(() => { const d = document.getElementById('jump-list'); return { look: Object.keys(JUMPS).filter(k => JUMPS[k].lane === 'look'), ids: Object.keys(JUMPS), links: d ? [...d.querySelectorAll('a')].map(a => a.getAttribute('href')) : [], title: getComputedStyle(document.getElementById('ov')).display }; });
  if (shard === 0) check(`?jump alone lists every jump as a button (${list.links.length} of ${list.ids.length}), over the title`,
    list.ids.length > 0 && list.ids.every(id => list.links.includes('?jump=' + encodeURIComponent(id))) && list.title === 'none', list);

  const ids = list.ids.filter(id => !list.look.includes(id)).filter((id, i) => i % of === shard); /* this half's jumps: every other id, but the look's places (S3060: jumpslook and jumpslook2 boot those) */
  for (const id of ids) {
    const errs0 = g.errs.length;
    const t0 = Date.now();
    await page.goto(url + '?jump=' + encodeURIComponent(id));
    await page.waitForFunction(() => typeof JUMP !== 'undefined' && JUMP.ready, null, { polling: 250, timeout: 240000 }).catch(() => {});
    const r = await page.evaluate((id) => { const J = JUMPS[id], gate = !!(J.at && J.at.door != null), room = !!J.room, P = J.opening || gate || room ? null : jumpPlace(J), hidden = i => { const e = document.getElementById(i); return !e || getComputedStyle(e).display === 'none'; };
      return { ready: JUMP.ready, id: JUMP.id, opening: !!J.opening, gate, gateSeed: gate ? J.at.door : null, room: room ? 'g_' + J.room.site + '_' + J.room.lot : null, house: currentHouse ? currentHouse.id : null, lid, world: J.opening || gate ? (activeZoneId === 'dungeon' && scene === dScene) : room ? (isInterior() && !!currentHouse && currentHouse.id === 'g_' + J.room.site + '_' + J.room.lot) : (lid === 'overworld' && activeZoneId === 'world'), off: J.opening || gate || room ? 0 : +Math.hypot(px - P.x, pz - P.z).toFixed(1),
        riding: typeof mountRiding === 'function' && mountRiding(), sailing: !!(WORLD.ship && WORLD.ship.sailing), hour: +(worldState.gameTimeMinutes / 60).toFixed(2), want: J.hour,
        title: hidden('ov'), creator: hidden('cc-modal'), intro: hidden('intro-overlay'), popup: (document.getElementById('quest-popup') || { style: {} }).style.display !== 'flex', banner: JUMP.banner > 0, level, hp: PHP, max: maxHP,
        weapon: EQ.weapon && EQ.weapon.name, sheathed: SHEATHED, drawn: !!J.drawn, store: SS.db ? SS.db.name : (SS.fallback ? 'fallback' : null), idxKey: SS_INDEX_KEY, ms: Math.round(JUMP.at) }; }, id);
    const secs = Math.round((Date.now() - t0) / 1000);
    check(`${id}: reaches play (the open world, the crypt for the opening, the gate for a gate's jump, the room for a room's) within ${r.off} m of its spot (${secs} s here, ${r.ms} ms in the page from the call to the arrival)`, r.ready && r.id === id && r.world && r.off < 25, r);
    if (r.opening) check(`${id}: the creator's Begin into the crypt, past the title and the creator, its banner up`, r.title && r.creator && r.banner, r);
    else check(`${id}: past the title, the creator, the intro and the quest popup, its banner up`, r.title && r.creator && r.intro && r.popup && r.banner, r);
    if (r.gate) check(`${id}: inside the gate whose door it names (${r.lid})`, r.lid === 'dyn_' + r.gateSeed, r);
    if (id === 'riding') check(`riding: astride the horse`, r.riding, r);
    if (id === 'sailing') check(`sailing: at the wheel of your own ship`, r.sailing, r);
    check(`${id}: the hour is its own (${r.want == null ? 'any' : r.want + 'h'}), the character armed (${r.weapon}), at full health`, (r.want == null || Math.abs(r.hour - r.want) < .6) && !!r.weapon && r.hp === r.max, r);
    if (!r.opening && !r.gate) check(`${id}: the weapon ${r.drawn ? 'drawn, as its entry asks' : 'sheathed on arrival'} (S3134)`, r.sheathed === !r.drawn, r);
    check(`${id}: saves go to the jump's own store (${r.store}, ${r.idxKey})`, r.store !== 'the_old_gates' && r.idxKey !== 'OG_save_index', r);
    if (id === 'camp-dunowen') {
      // the camp's fight (checked in the loop, so the page loads each jump once: run.mjs stops a suite at 900 s, and a jump takes
      // 100–150 s on CI): the resolver's level-6 reference player (S2873: 175 health, the heavy kit of kitTier(6), an iron sword), with the
      // stock warrior's Fortitude on top as the creator gives it (+10 a point)
      const camp = await page.evaluate(() => { const s = siteAnywhere('c6_9_p2'); return { name: s && s.name, d: s ? +Math.hypot(px - s.x, pz - s.z).toFixed(1) : null, level, max: maxHP, ref: hpRef(6) + 10 * (ATTRS.fortitude || 0), tier: kitTier(level),
        kit: KIT_PIECES.map(p => { const T = ARMOR_TYPES.find(x => x.type === p); return T && EQ[T.slot] ? EQ[T.slot].name : null; }), weapon: EQ.weapon && EQ.weapon.name }; });
      check(`camp-dunowen stands an armed level-6 character ${camp.d} m outside ${camp.name}, in the heavy kit of tier ${camp.tier}`,
        camp.name === 'Dunowen Camp' && camp.d > 25 && camp.d < 70 && camp.level === 6 && camp.max === camp.ref && camp.kit.every(Boolean) && /sword/i.test(camp.weapon || ''), camp);
    }
    if (id === 'animals') {
      // the farm beasts (S3057): Salthaven's farm stock stands in view when the jump arrives, its cows within 20 m and the yard's hens beyond
      await g.spin(null, 120);
      const farm = await page.evaluate(() => { const fx = Math.sin(yaw), fz = Math.cos(yaw);
        return ZONES.world.enemies.filter(e => e.farmStock).map(e => { const P = e.mesh ? e.mesh.position : e, dx = P.x - px, dz = P.z - pz, d = Math.hypot(dx, dz);
          return { n: e.baseName || e.name, d: +d.toFixed(1), ahead: +((-dx * fx - dz * fz) / (d || 1)).toFixed(2) }; }); });
      const cows = farm.filter(b => /Cow/.test(b.n) && b.d < 20 && b.ahead > .5), hens = farm.filter(b => /Hen/.test(b.n) && b.d < 70);
      check(`animals: Salthaven's stock in view on arrival (${cows.length} cows ahead within 20 m, ${hens.length} hens within 70 m)`, cows.length >= 2 && hens.length >= 2, farm);
    }
    // S3127 — the critic's 7 Dec play: the gaggle in view below you with no foe near, the owl on its branch ahead past the 20 m it sees you from
    if (id === 'gaggle' || id === 'owl-perch' || id === 'spirit-stag' || id === 'deer-graze') {
      await g.spin(null, 60);
      const w = await page.evaluate(() => { const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
        return ZONES.world.enemies.filter(e => !e.dead).map(e => { const dx = e.x - px, dz = e.z - pz, d = Math.hypot(dx, dz);
          return { n: e.baseName || e.name, wild: !!e.wild, d: +d.toFixed(1), ahead: +((dx * fx + dz * fz) / (d || 1)).toFixed(2), mode: e._w && e._w.mode, perch: !!e._perch }; }).filter(e => e.d < 60); });
      const foes = w.filter(e => !e.wild && e.d < 45);
      if (id === 'gaggle') { const geese = w.filter(e => /Goose/.test(e.n) && e.d > 20 && e.d < 40 && e.ahead > .8 && e.mode !== 'fly' && e.mode !== 'flee');
        check(`gaggle: ${geese.length} geese grazing ahead 20–40 m off, ${foes.length} foes within 45 m (S3127)`, geese.length >= 3 && !foes.length, w); }
      else if (id === 'deer-graze') { const deer = w.filter(e => e.n === 'Deer' && e.d > 18 && e.d < 40 && e.ahead > .8 && e.mode !== 'flee');
        check(`deer-graze: ${deer.length} deer ahead 18–40 m off, none fleeing, ${foes.length} foes within 45 m (S3146)`, deer.length >= 2 && !foes.length, w); }
      else if (id === 'spirit-stag') { const st = w.find(e => e.n === 'Spirit Stag'), owls = w.filter(e => e.n === 'Tawny Owl' && e.d < 20);
        check(`spirit-stag: the stag ${st && st.d} m ahead in the foes' list, ${st && st.mode}, past the 20 m it sees you from; ${owls.length} owls within 20 m, ${foes.length} foes within 45 m (S3132)`, st && st.d > 20 && st.ahead > .8 && st.mode !== 'flee' && !owls.length && !foes.length, w); }
      else { const owl = w.find(e => e.n === 'Tawny Owl');
        check(`owl-perch: the owl perched ${owl && owl.d} m ahead, past the 20 m it sees you from, ${foes.length} foes within 45 m (S3127)`, owl && owl.perch && owl.mode !== 'fly' && owl.d > 20 && owl.ahead > .8 && !foes.length, w); }
    }
    // S3064 — the systems lane's backfill four: each stands where its question is asked
    if (J_SYS[id]) { const s = await page.evaluate(() => { const e = window._lairBoss, X = WORLD.intBox, m = typeof intNPCMesh !== 'undefined' && intNPCMesh;
        return { boss: e && !e.dead ? { n: e.name, d: +Math.hypot(px - e.x, pz - e.z).toFixed(1), floor: (e.floor || 1) === currentFloor, alert: !!e.alert, dragon: !!e.dragon } : null,
          box: X ? { d: +Math.hypot(px - X.x, pz - X.z).toFixed(2), kind: X.kind } : null, keeper: m ? { d: +Math.hypot(px - m.position.x, pz - m.position.z).toFixed(1), asleep: !!m.userData.asleep, facing: +((Math.sin(m.rotation.y) * (px - m.position.x) + Math.cos(m.rotation.y) * (pz - m.position.z)) / (Math.hypot(px - m.position.x, pz - m.position.z) || 1)).toFixed(2) } : null,
          npcs: (INT_NPCS || []).length + (m ? 1 : 0), lockOpen, pins: lockOpen ? LP.pins.length : 0, live: lockOpen && LP.live, picks: lpPicks(), house: currentHouse && currentHouse.name, sheathed: SHEATHED }; });
      check(`${id}: ${J_SYS[id][0]}`, J_SYS[id][1](s), s); }
    check(`${id}: no page error`, g.errs.length === errs0, g.errs.slice(errs0));
  }
  const after = await theirs();
  check('the player\'s saves read the same after every jump (their index, Continue, their store\'s rows, the carried world)',
    JSON.stringify(after) === JSON.stringify(before), { before, after });
  await g.close();
}
