// Snow settles and melts, the sky agrees with the clock: the second half of `weather` (split in Session 2894 for the 900 s cap;
// the checks are the ones `weather` held from Session 1420 on, unchanged).
import { boot, check } from './lib/game.mjs';
const g = await boot(); const { page } = g;
await g.intoWorld(); const stop = g.keepAlive();
await page.evaluate(() => { forceTime(11); WORLD.wx.timer = 900; });
await page.evaluate(() => { WORLD.wx.cover = 0; });
await g.spin('snow', 9000);
const cover = await page.evaluate(() => WORLD.wx.cover);
check('snow settles after a few minutes', cover > .9, cover);
await g.spin('clear', 9000);
check('and melts off in the home province', (await page.evaluate(() => WORLD.wx.cover)) < .1);
// sky
const sky = async (h) => { await page.evaluate((h) => forceTime(h), h); await g.spin('clear', 40);
  return page.evaluate(() => { const S = WORLD.sky; return { sun: S.sun.material.opacity, moon: S.moon.material.opacity, stars: S.stars.material.opacity }; }); };
const noon = await sky(12), night = await sky(0);
check('sun by day, not by night', noon.sun > .9 && night.sun === 0, { noon, night });
check('moon and stars by night', night.moon > .8 && night.stars > .8 && noon.stars === 0);
await g.spin('storm', 40);
check('a storm hides the sky', (await page.evaluate(() => WORLD.sky.stars.material.opacity)) < .05);
stop();
await g.close();
