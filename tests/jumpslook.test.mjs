// The look's jump points (Session 3060; docs/design/jump-ins.md, rule 6): the places and the shot list's eight views, the JUMPS entries
// marked lane:'look'. `jumps` boots every other id; seventeen in one suite ran 45 minutes here, past run.mjs's 900 s, so the look's are split
// in two by table order: this file the first six, jumpslook2 (which imports this one) the rest. Each id is opened by its link and must reach
// play at its spot, past the title and the creator, at its hour, armed and at full health, saving to the jump's own store, with no page error.
// Basic, not bulletproof: it does not judge what each jump shows (docs/look/s3060/jumps.jpg pictures them).
import { boot, check, localBuild } from './lib/game.mjs';
const part = /jumpslook2\.test\.mjs$/.test(process.argv[1] || '') ? 2 : 1;
const g = await boot(); const { page } = g;
const url = 'file://' + localBuild();
const all = await page.evaluate(() => Object.keys(JUMPS).filter(k => JUMPS[k].lane === 'look' && !JUMPS[k].suite)); /* S3120 — a jump with a suite of its own (veilwood-chapel) is booted there, so these halves stay under run.mjs's 900 s */
check(`the look's jump points are in the table (${all.length})`, all.length >= 11, all);
const ids = part === 1 ? all.slice(0, 6) : all.slice(6);
for (const id of ids) {
  const errs0 = g.errs.length, t0 = Date.now();
  await page.goto(url + '?jump=' + encodeURIComponent(id));
  await page.waitForFunction(() => typeof JUMP !== 'undefined' && JUMP.ready, null, { polling: 250, timeout: 240000 }).catch(() => {});
  const r = await page.evaluate((id) => { const J = JUMPS[id], P = jumpPlace(J), hidden = i => { const e = document.getElementById(i); return !e || getComputedStyle(e).display === 'none'; };
    return { ready: JUMP.ready, id: JUMP.id, world: lid === 'overworld' && activeZoneId === 'world', off: +Math.hypot(px - P.x, pz - P.z).toFixed(1),
      hour: +(worldState.gameTimeMinutes / 60).toFixed(2), want: J.hour, wx: WORLD.wx.type, weather: J.weather, sailing: !!(WORLD.ship && WORLD.ship.sailing),
      overWater: +(jumpY - SEA_Y).toFixed(2), swim: !!WORLD.isSwimming(), title: hidden('ov'), creator: hidden('cc-modal'), intro: hidden('intro-overlay'), banner: JUMP.banner > 0,
      hp: PHP, max: maxHP, weapon: EQ.weapon && EQ.weapon.name, store: SS.db ? SS.db.name : (SS.fallback ? 'fallback' : null) }; }, id);
  const secs = Math.round((Date.now() - t0) / 1000);
  check(`${id}: reaches the open world within ${r.off} m of its spot (${secs} s here), past the title and the creator, its banner up`, r.ready && r.id === id && r.world && r.off < 25 && r.title && r.creator && r.intro && r.banner, r);
  check(`${id}: at its hour (${r.hour}h of ${r.want}h) and weather (${r.wx}), armed (${r.weapon}) at full health, saving to the jump's own store (${r.store})`,
    Math.abs(r.hour - r.want) < .6 && r.wx === r.weather && !!r.weapon && r.hp === r.max && r.store !== 'the_old_gates', r);
  if (id === 'fens-boardwalk') check(`fens-boardwalk: on the boardwalk's deck (${r.overWater} m over the water), not in the fen`, r.overWater > .4 && r.overWater < 1.2 && !r.swim, r);
  if (id === 'aurenne-harbour') check(`aurenne-harbour: at the wheel of your own sloop, not swimming`, r.sailing && !r.swim, r);
  check(`${id}: no page error`, g.errs.length === errs0, g.errs.slice(errs0));
}
await g.close();
