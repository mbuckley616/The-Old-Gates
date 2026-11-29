// The budgets at a town on terraces (Session 2800, QA). Towns on terraces (Sessions 2793–2797, fable/terraced-towns) stack a generated
// town's lots on bands with retaining walls and stairs (terrSpec, 80; terrWalls, 83), and terrSpec takes generated sites only: Dunmore and
// Portclare, the ledger's other outdoor spots, are authored and stay flat, so no spot saw a terrace. This one stands on the quay of
// `terraces`'s first port, c7_1_s1, at noon, looking up its stack, at each quality level against the ceilings (`budget` says what is
// counted and how). Its own suite, not `budgetport`'s second stand: that suite ran 897 s against run.mjs's 900 s cap with two (S2615).
// OG_TERR=id stands at another terraced port.
import { boot, check } from './lib/game.mjs';
import { budgetKit, budgetEnd, LEVELS } from './budgetkit.mjs';
const ID = process.env.OG_TERR || 'c7_1_s1';
const g = await boot({ look: 'new' }); const { page } = g;
await g.intoWorld();
await page.evaluate(id => { const t = WORLD.siteAnywhere(id); WORLD.enter(t.x, t.z + 4); }, ID);
check(`${ID} stands on the new look`, await g.settle(ID));
const { measure, stand, setLevel } = budgetKit(g);
// on land 8 m in from the quay's start, as `terraces` walks from, facing up the stack (the camera looks along (-sin yaw, -cos yaw))
const P = await page.evaluate(id => { const S = WORLD.settlements.get(id), t = S.site, T = t.terr; if (!T || T.kind !== 'port') return null;
  const sd = shoreDir(t); let x = t.quayStart.x - sd.dx * 8, z = t.quayStart.z - sd.dz * 8;
  for (let k = 0; k < 50 && (solidAt(x, z) || worldH(x, z) < SEA_Y); k++) { x -= sd.dx; z -= sd.dz; }
  let nat = ''; try { nat = nationKeyOf(...cellOf(t.x, t.z)); } catch (e) {}
  return { x, z, yaw: Math.atan2(-T.ux, -T.uz), n: T.n, rise: T.rise, nat, name: t.name, walls: S.terr && S.terr.walls, stairs: S.terr && S.terr.stairs, tris: S.terr && S.terr.tris }; }, ID);
console.log(ID, JSON.stringify(P));
check(`${ID} is a port on terraces`, !!P, P);
if (P) {
  const label = `${P.name} (${ID}, ${P.nat}, ${P.n} terraces), its quay at noon, up the stack`;
  await stand(P.x, P.z, P.yaw, 12);
  const rows = [];
  for (const [name, n] of LEVELS) { await setLevel(n); rows.push(await measure(label, name)); }
  check('no page errors', g.errs.length === 0, g.errs);
  await budgetEnd(g, rows, 1);
}
await g.close();
