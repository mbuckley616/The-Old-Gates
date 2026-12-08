// The game still boots and its spine still works: a new game, a talk, a fight, the door, a save taken up again.
import { open, suite } from './lib/kit.mjs';

const t = suite('smoke'), game = await open(), page = game.page;
try {
  await game.title();
  t.check('boots to the title', true);

  const tag = await page.evaluate(() => [...document.querySelectorAll('.pn-tfoot')].map((e) => e.textContent).join(' '));
  t.check('the title shows the build', /build s\d+/.test(tag), tag);

  const start = await page.evaluate(() => { G.noDraw = true; G.quick(); G.noDraw = false; const p = G.player; return { started: G.started, hp: p.hp, folk: G.folk.length, foes: G.foes.length, errs: G.errs }; });
  t.check('a new game starts', start.started && start.hp === 100 && start.folk === 14 && start.foes >= 20, JSON.stringify(start));

  const talk = await page.evaluate(async () => {
    const { Talk } = await import('/src/game/quests.js'); G.noDraw = true;
    const f = G.folk.find((x) => x.id === 'bram'); G.go(f.pos.x - Math.sin(f.yaw) * 1.7, f.pos.z - Math.cos(f.yaw) * 1.7); G.run(12, 1 / 30);
    const prompt = G.prompt && G.prompt.label; G.tap('interact'); G.run(6, 1 / 30);
    const id = Talk.id, n = Talk.opts.length; Talk.pick(2); G.run(4, 1 / 30); Talk.pick(0); G.run(4, 1 / 30); Talk.close(); G.run(20, 1 / 30);
    return { prompt, id, n, quest: G.S.c.quests.first_blood };
  });
  t.check('Bram talks and gives First Blood', talk.prompt === 'Talk to Bram' && talk.id === 'bram' && talk.quest && talk.quest.s === 10, JSON.stringify(talk));

  const wolf = await page.evaluate(() => { const f = G.foes.find((x) => x.id === 'road:0'); G.go(f.pos.x + 3, f.pos.z + 3, 0); G.run(10, 1 / 60); return G.bot('road:0', 60); });
  t.check('a wolf can be fought and killed', wolf.foeDead && !wolf.pDead, JSON.stringify(wolf));

  // the last swing has to finish before the door's prompt shows: the scan waits for the player to be moving again
  const hall = await page.evaluate(() => {
    G.noDraw = true; const p = G.player; p.hp = p.hpMax;
    G.run(60, 1 / 30); G.go(60, -462, 0); G.run(30, 1 / 30); const prompt = G.prompt && G.prompt.label; G.tap('interact'); G.run(120, 1 / 30);
    const zone = G.zone, f = G.foes.find((x) => x.id === 'hall:0'); G.go(f.pos.x, f.pos.z + 6, 0); G.run(60, 1 / 60);
    const r = G.bot('hall:0', 60, 0.8);
    return { prompt, zone, dead: r.foeDead, n: G.S.c.quests.first_blood.n };
  });
  t.check('the North Door opens on the nave, and the dead count', hall.zone === 'gate' && hall.dead && hall.n === 1, JSON.stringify(hall));

  await page.evaluate(() => { G.Save.write(); });
  await game.reload();
  const cont = await page.evaluate(() => {
    G.manual = true; G.testing = true; G.noDraw = true;
    const b = [...document.querySelectorAll('.pn-link')].find((x) => x.textContent === 'Continue'); if (!b || b.hidden) return { button: false };
    b.click(); G.run(90, 1 / 30);
    return { button: true, started: G.started, zone: G.zone, n: G.S.c.quests.first_blood && G.S.c.quests.first_blood.n, errs: G.errs };
  });
  t.check('a save is taken up again where it was left', cont.button && cont.started && cont.zone === 'gate' && cont.n === 1, JSON.stringify(cont));

  const errs = await page.evaluate(() => G.errs);
  t.check('nothing was thrown', errs.length === 0 && start.errs.length === 0, errs.concat(start.errs).join(' | ').slice(0, 400));
} catch (e) {
  t.fail(e);
} finally {
  await game.close();
}
t.done();
