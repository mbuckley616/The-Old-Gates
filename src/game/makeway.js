// Out of a horse's way (Session 3661). Michael, 26 Dec 2026, of the horse that went round people by itself: "I don't
// know if I like the swerve." So the reins are yours alone, and it is the people who move: whoever stands or walks on the
// line of a ridden horse, a second or so before it, hops to their own side of it, and is back where they were once it
// has gone by. The capital's crowd does this in its own way (world/ironhaven-folk-crowd.js, `watch`); this is everybody
// else: the named, the townsfolk of the vale and the Deepwood, the soldiers at their posts and on their rounds.
//
// Where any of them is belongs to the hour or to their own legs, and nothing here is told to them: the step aside is
// laid over the body after everything has moved it and taken off again before anything moves it next (`lift`, `lay`), so
// a day is the same day whether a horse went through it or not. Nothing is saved and nothing is rolled.
import { G } from './ctx.js';
import { Zones } from '../world/collide.js';
import { Patrol } from '../world/patrol.js';
import { damp } from '../core/util.js';

/* `from`: the horse's pace that makes them move, metres a second; `ahead`: how many seconds off they see it; `line`: how
   near its line one must be to be on it, and `clear`: how far from it they get; `quick`, `back`: how fast they go and come
   back (rates); `stay`: seconds aside after it has passed; `hop`: how high the step is */
const WAY = { from: 2.6, ahead: 1.1, line: 1.15, clear: 1.45, quick: 9, back: 2.2, stay: 0.9, hop: 0.13, near: 26 };
const aside = new Map(), _q = { x: 0, y: 0, z: 0 };
/* everyone on foot in the horse's region with a body to move, each once: `fn(body)`, a body being { pos, rig } */
function everyone(m, fn) {
  const zone = m.zone, x = m.pos.x, z = m.pos.z, R = Math.max(WAY.near, 2 + m.v * 1.2), near = (p) => Math.abs(p.x - x) < R && Math.abs(p.z - z) < R && Math.abs(p.y - m.pos.y) < 2.5;
  for (const o of G.actors) { if (o.team !== 'folk' || o.dead || o.inside || o.away || !o.rig || o.zone !== zone || !o.rig.root.visible || !near(o.pos)) continue; fn(o); }
  for (const o of Patrol.posts) if (o.zone === zone && o.men) for (const w of o.men) if (w.on && !w.away && w.rig && near(w.pos)) fn(w);
  for (const k in Patrol.pairs) for (const w of Patrol.pairs[k]) if (w.seen && !w.away && w.rig && w.rig.root.visible && near(w.pos)) fn(w);
}
const put = (o, w, k) => { o.pos.x += w.x * k; o.pos.z += w.z * k; };

export const MakeWay = {
  aside,
  /* before anything moves: everyone is where they themselves are */
  lift() { for (const [o, w] of aside) put(o, w, -1); },
  /* after everything has moved: whoever is on the horse's line is stepped off it. `m`: the ridden horse, or null */
  lay(m, dt) {
    if (m && m.v > WAY.from) everyone(m, (o) => {
      let w = aside.get(o); const ex = o.pos.x - m.pos.x, ez = o.pos.z - m.pos.z, a = ex * m.fx + ez * m.fz, s = ez * m.fx - ex * m.fz;
      if (a < -0.8 || a > 1.4 + m.v * WAY.ahead) return;
      if (w && w.t > 0) { if (Math.abs(s) < WAY.clear + 0.5) w.t = WAY.stay; return; }   /* already on their way off it */
      if (Math.abs(s) > WAY.line) return;
      /* to their own side, unless there is no room there and there is on the other */
      let best = null; for (const side of s < 0 ? [-1, 1] : [1, -1]) { const to = side * WAY.clear - s, x = -m.fz * to, z = m.fx * to; _q.x = o.pos.x + x; _q.y = o.pos.y; _q.z = o.pos.z + z; Zones[m.zone].resolve(_q, 0.28, o.pos.y, 1.6); const g = Zones[m.zone].groundAt(_q.x, _q.z, o.pos.y + 0.6), got = Math.abs((_q.z - m.pos.z) * m.fx - (_q.x - m.pos.x) * m.fz); if (Math.abs(g - o.pos.y) > 0.9) continue; if (!best || got > best.got + 0.25) best = { got, x: _q.x - o.pos.x, z: _q.z - o.pos.z }; if (got > WAY.clear - 0.15) break; }
      if (!best) return; if (!w) aside.set(o, w = { x: 0, z: 0, tx: 0, tz: 0, t: 0, up: 0 });
      w.tx = best.x; w.tz = best.z; w.t = WAY.stay; w.up = 1;
    });
    for (const [o, w] of aside) {
      const home = w.t <= 0; w.t -= dt; const r = home ? WAY.back : WAY.quick, x = home ? 0 : w.tx, z = home ? 0 : w.tz;
      w.x = damp(w.x, x, r, dt); w.z = damp(w.z, z, r, dt); w.up = Math.max(0, w.up - dt * 3.2);
      if (home && Math.abs(w.x) + Math.abs(w.z) < 0.02) { aside.delete(o); continue; }
      put(o, w, 1); const R = o.rig.root.position, y = Zones[o.zone && Zones[o.zone] ? o.zone : G.zone].groundAt(o.pos.x, o.pos.z, o.pos.y + 0.6) - o.pos.y;
      R.x += w.x; R.z += w.z; R.y += (Math.abs(y) < 0.6 ? y : 0) + Math.sin(Math.PI * w.up) * WAY.hop;
    }
  },
};
