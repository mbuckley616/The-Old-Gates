// The Sky Leviathan hurt (Session 3834; Michael: "His recoiling when in pain balls him up / twists him unnaturally and he can get stuck
// that way until he lands"). A minute of it in the air at 30 frames a second and a minute at 60, struck again and again with everything
// there is: arrows in a row, one sail, the last it could spare, both at once, one on top of another. At every step its back is
// held to what a back could do, nothing of it lies on anything else of it, no part of it leaps, and what a blow did is gone when the blow is.
import { open, suite } from './lib/kit.mjs';
const t = suite('leviathan'), game = await open(), page = game.page;
page.setDefaultNavigationTimeout(120000); page.setDefaultTimeout(240000);
try {
  await page.goto(game.url + '?jump=leviathan-foot'); await page.waitForFunction(() => window.G && G.step && G.started, null, { timeout: 120000 });
  for (const [fps, secs] of [[30, 60], [60, 60]]) {
    const r = await page.evaluate(async ([fps, secs]) => {
      G.manual = G.testing = G.noDraw = true; G.hud.drawMini = () => {}; const { strike } = await import('/src/game/combat.js'), { PAIN, NODES } = await import('/src/actors/leviathan-body.js'), f = G.foes.find((x) => x.id === 'leviathan:0'), p = G.player, V = THREE.Vector3, dt = 1 / fps; f.reset(); G.step(dt);
      const e = f.lv, P = e.body.p, deg = 180 / Math.PI, hit = (m) => { e.inPass = 0; f.within(m.x, m.y, m.z, 0.3); strike(p, f, { dmg: 1, post: 1, shot: true }, { n: Math.random(), charge: 1 }, m.clone()); G.hitstop = 0; }, cut = (i) => { let n = 0; while (e.sail[i] > 0 && n++ < 60) hit(e.body.sailMid[i]); }, left = () => [0, 1, 2, 3, 4, 5].filter((i) => e.sail[i] > 0);
      const blows = [(t) => [0, .1, .2, .3, .4, .5].map((d, i) => [t + d, () => hit(P[3 + i * 2])]), (t) => [[t, () => cut(left()[0])]], (t) => [[t, () => cut(left().pop())]], (t) => [[t, () => { cut(left()[0]); cut(left().pop()); }]], (t) => [[t, () => cut(left()[0])], [t + .1, () => hit(P[2])], [t + .4, () => cut(left().pop())]]];
      const seg = Array.from({ length: NODES - 1 }, () => new V()), was = P.map(() => null), out = { blows: 0, falls: 0, joint: 0, whole: 0, near: 99, leap: 0, stays: 0, seen: {} }; let due = [], next = 1.5, free = 0;
      for (let t = 0; t < secs; t += dt) {
        p.hp = p.hpMax = 9999; if (p.pos.y < -5 || Math.abs(p.pos.x) > 14) { p.pos.set(0, 0, -184); p.vel.set(0, 0, 0); } f.hp = f.hpMax; e.lowAt = f.hp; if (e.state === 'down') e.t = 99;   /* it lies no longer than it must: this is about the air */
        if (e.state === 'rise' && e.falls) { out.falls++; e.falls = 0; e.sail.fill(57); e.torn.fill(0); }
        if (t > next && !due.length && !['idle', 'reel', 'fall', 'down', 'rise'].includes(e.state)) { due = blows[out.blows++ % blows.length](t); next = t + 2.6; } while (due.length && t >= due[0][0]) due.shift()[1]();
        G.step(dt); const st = e.state; out.seen[st] = 1; let lo = 0, hi = 0, cum = 0; if (st === 'down') { was.fill(null); continue; }
        for (let i = 0; i < seg.length; i++) { seg[i].subVectors(P[i + 1], P[i]).normalize(); if (!i) continue; const a = seg[i - 1], b = seg[i]; out.joint = Math.max(out.joint, a.angleTo(b) * deg); if (Math.min(Math.hypot(a.x, a.z), Math.hypot(b.x, b.z)) > 0.5) cum += Math.atan2(a.z * b.x - a.x * b.z, a.x * b.x + a.z * b.z); lo = Math.min(lo, cum); hi = Math.max(hi, cum); } out.whole = Math.max(out.whole, (hi - lo) * deg);
        for (let a = 0; a < NODES; a++) for (let b = a + 6; b < NODES; b++) out.near = Math.min(out.near, P[a].distanceTo(P[b])); for (let i = 0; i < NODES; i++) { if (was[i]) out.leap = Math.max(out.leap, was[i].distanceTo(P[i]) / dt); was[i] = P[i].clone(); }
        /* a blow over is a blow gone: nothing of it is left on its length */
        const w = e.wince, T = e.throe; free = w && G.t - w.at < PAIN.secs ? 0 : free + 1; if (free > 1 && T) for (let j = 0; j < NODES; j++) out.stays = Math.max(out.stays, Math.abs(T.l[j]), Math.abs(T.h[j]));
      }
      return { ...out, limit: PAIN.joint * deg, whole0: PAIN.whole * deg, seen: Object.keys(out.seen).join(' '), errs: G.errs };
    }, [fps, secs]);
    const n = (x) => +x.toFixed(1), say = `${r.blows} blows, ${r.falls} falls, in ${r.seen}`;
    t.check(`at ${fps} frames a second it is struck in the air and brought down, and nothing is thrown`, r.blows >= 8 && r.falls >= 2 && !r.errs.length, `${say} ${r.errs.join(' | ').slice(0, 200)}`);
    t.check(`at ${fps}, no joint of its back passes what a joint does, and it never curls`, r.joint < r.limit + 1 && r.whole < r.whole0 + 6, `a joint ${n(r.joint)} of ${n(r.limit)} degrees, the whole of it ${n(r.whole)} of ${n(r.whole0)}`);
    t.check(`at ${fps}, it is never knotted, and never leaps`, r.near > 1.9 && r.leap < 110, `two lengths of it no nearer than ${n(r.near)} m; the fastest any part of it went, ${n(r.leap)} m/s`);
    t.check(`at ${fps}, no bend outlives the blow that made it`, r.stays === 0, `${r.stays} m left`);
  }
  /* it keeps to its hall: where it found no way it used to go a metre on, and then another, through a wall and off for good */
  const out = await page.evaluate(() => { const f = G.foes.find((x) => x.id === 'leviathan:0'), e = f.lv, p = G.player, back = []; for (const [x, y, z, dx, dz] of [[62, 18, -96, 1, 0], [-58, 12, -130, -1, 0], [-15, 11, -8, 0, 1]]) { f.reset(); for (let i = 0; i < 60; i++) G.step(1 / 30); e.head.set(x, y, z); e.dir.set(dx, 0, dz); e.way = null; e.state = 'aim'; e.t = 0; let t = 0; for (; t < 30; t += 1 / 30) { p.hp = p.hpMax = 9999; G.step(1 / 30); if (Math.abs(e.head.x) < 50 && e.head.z < -58 && e.head.z > -196) break; } back.push(+t.toFixed(1)); } return back; });
  t.check('put outside its hall, it comes back into it', out.every((q) => q < 20), `after ${out.join(', ')} s`);
} catch (e) {
  t.fail(e);
} finally {
  await game.close();
}
t.done();
