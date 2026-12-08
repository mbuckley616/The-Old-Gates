// The jump-ins still open: the list, one jump from its address, every other jump in place, a death that begins the jump
// again, and the player's own save left exactly as it was. Every request for Michael's eyes is one of these links.
import { open, suite } from './lib/kit.mjs';

const t = suite('jumps'), game = await open(), page = game.page;
const MINE = ['{"mark":"character"}', '{"mark":"world"}'];
try {
  await game.title();
  // a save of the player's own, to prove that no jump reads or writes it
  await page.evaluate((m) => { localStorage.setItem('og2.save.c', m[0]); localStorage.setItem('og2.save.w', m[1]); }, MINE);

  await page.goto(game.url + '?jumps');
  await page.waitForFunction(() => window.G && G.Panels && G.Panels.current === 'jumps', null, { timeout: 120000 });
  const list = await page.evaluate(() => ({ ids: G.jumps, links: [...document.querySelectorAll('.pn-jump')].map((a) => a.getAttribute('href')), started: G.started }));
  t.check('?jumps lists every jump-in as a link', !list.started && list.ids.length >= 10 && list.links.length === list.ids.length && list.ids.every((id) => list.links.some((l) => l.endsWith('?jump=' + id))), JSON.stringify(list.links));

  await page.goto(game.url + '?jump=nowhere');
  await page.waitForFunction(() => window.G && G.Panels && G.Panels.current === 'jumps', null, { timeout: 120000 });
  const lost = await page.evaluate(() => ({ said: document.querySelector('.pn-jumps .pn-tlost').textContent, started: G.started }));
  t.check('an unknown jump shows the list and says so', !lost.started && /nowhere/.test(lost.said), JSON.stringify(lost));

  await page.goto(game.url + '?jump=warden');
  await page.waitForFunction(() => window.G && G.step && G.started, null, { timeout: 120000 });
  const w = await page.evaluate(() => {
    G.manual = true; G.testing = true; G.noDraw = true; G.run(60, 1 / 30);
    const p = G.player, f = G.foes.find((x) => x.id === 'warden');
    return { panel: G.Panels.current, zone: G.zone, warden: f ? Math.round(f.dist(p)) : -1, hall: G.foes.filter((x) => x.id.startsWith('hall:')).length,
      weapon: G.S.c.equip.weapon, shield: G.S.c.equip.shield, stage: G.S.c.quests.strange_markings.s, journal: G.S.c.journal.length, full: p.hp === p.hpMax, errs: G.errs };
  });
  t.check('?jump=warden opens past the title, before the keeper, with a fit character', w.panel === null && w.zone === 'gate' && w.warden > 15 && w.warden < 40 && w.hall === 0
    && w.weapon === 'iron_sword' && w.shield === 'round_shield' && w.stage === 10 && w.journal >= 5 && w.full, JSON.stringify(w));

  const dead = await page.evaluate(() => {
    const p = G.player, at = [p.pos.x, p.pos.z]; G.go(3, -120, 0); G.run(4, 1 / 30); p.hp = 1; p.onDie(null, 0, 0); G.run(30, 1 / 30);
    const was = p.dead; G.emit('respawn'); G.run(90, 1 / 30);
    return { was, dead: p.dead, back: Math.hypot(p.pos.x - at[0], p.pos.z - at[1]) < 3, hp: p.hp === p.hpMax, zone: G.zone };
  });
  t.check('dying in a jump begins it again', dead.was && !dead.dead && dead.back && dead.hp && dead.zone === 'gate', JSON.stringify(dead));

  const all = await page.evaluate(async () => {
    const { JUMPS } = await import('/src/game/jumps.js'), out = [];
    for (const id of G.jumps) {
      const j = JUMPS[id], ok = G.jump(id); G.run(45, 1 / 30); const p = G.player;
      out.push({ id, ok, started: G.started, dead: p.dead, zone: G.zone === (j.zone || 'vale'), near: Math.hypot(p.pos.x - j.at[0], p.pos.z - j.at[1]) < 4,
        hour: j.zone ? true : Math.abs(G.sky.hour - j.hour) < 0.2, grounded: p.grounded });
    }
    return out;
  });
  const bad = all.filter((r) => !(r.ok && r.started && !r.dead && r.zone && r.near && r.hour && r.grounded));
  t.check(`all ${all.length} jumps stand the player where they say, alive, at their hour`, all.length >= 10 && bad.length === 0, JSON.stringify(bad));

  const ends = await page.evaluate(() => {
    const read = () => ({ spell: G.S.c.spell, corrupt: G.S.w.corrupt, walking: G.foes.filter((f) => f.id.startsWith('torn:')).length, stage: G.S.c.quests.strange_markings.s, brand: G.S.c.equip.weapon });
    G.jump('torn'); G.run(10, 1 / 30); const torn = read(); G.jump('sealed'); G.run(10, 1 / 30); const sealed = read();
    return { torn, sealed };
  });
  t.check('the two vales after the ring differ as the choice does', ends.torn.spell === 'caor' && ends.torn.corrupt === 3 && ends.torn.walking === 4 && ends.torn.stage === 30
    && ends.sealed.spell === 'slan' && ends.sealed.corrupt === 0 && ends.sealed.walking === 0 && ends.sealed.brand === 'warden_brand', JSON.stringify(ends));

  const rows = await page.evaluate(() => { const wrote = G.Save.write(); return { wrote, mine: [localStorage.getItem('og2.save.c'), localStorage.getItem('og2.save.w')], jump: !!localStorage.getItem('og2.jump.c') && !!localStorage.getItem('og2.jump.w') }; });
  t.check('a jump saves to rows of its own and the player’s save is untouched', rows.wrote && rows.jump && rows.mine[0] === MINE[0] && rows.mine[1] === MINE[1], JSON.stringify(rows));

  const errs = await page.evaluate(() => G.errs);
  t.check('nothing was thrown', errs.length === 0 && w.errs.length === 0, errs.concat(w.errs).join(' | ').slice(0, 400));
} catch (e) {
  t.fail(e);
} finally {
  await game.close();
}
t.done();
