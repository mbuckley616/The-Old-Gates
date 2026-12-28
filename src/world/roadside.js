/* global THREE */
// Small things on the long roads (Session 3870). Michael, 28 Dec 2026: "It's pretty and serene but there's basically nothing to do in all of this open space. No
// reward for exploring." The regions' places had been filled; the roads between them were still up to two minutes of nothing. These are eleven things made by
// hand, one to a stretch, each understood by looking at it, each a minute or two, and each leaving something different behind it. What is where, and why:
//   roadside-farm.js    the load and the butt, in the fields before the burnt farm (Session 3872)
//   roadside-vale.js    the little windmills
//   roadside-toll.js    the toll in the field, and the man at it (Session 3899)
//   roadside-count.js   the same man further up the road, counting (Session 3958)
//   roadside-wood.js    the goat on the rock, the lamps of the wood road
//   roadside-purse.js   the purse in the road (Session 3899)
//   roadside-iron.js    the bearers and the gate, the well that fills
//   roadside-coast.js   the kite, the stones and the shadow, the horse that is there from one place, the turned signpost
// This file puts them up and keeps them. One is a row: `road({ id, region, at: [x, z], build(K) })`, and `build` hands back what it has of
//   sync()                 the world as its flags have it: called when it is built, and again when another world is loaded
//   tick(dt, d)            each frame, while the player is within `far` metres (90 unless its row says) of `at`, `d` metres off it
//   foes: () => rows       who is there, asked by the enemies' table (actors/foes.js, `MORE`)
// A region's are built the first time it stands with somebody in it, and are drawn within `SEEN` metres. Everything remembered is a flag of the world, 'rs:<id>…';
// what a thing gives is rolled from its own id (game/loot.js). A late file (game/late-all.js): nothing of a start waits for it. Every place and number is a first guess.
import { G, say } from '../game/ctx.js';
import { S, flag, setFlag } from '../game/state.js';
import { addSpot } from '../game/play.js';
import { fillChest } from '../game/loot.js';
import { Drops } from '../game/drops.js';
import { tierAt } from './layout.js';
import { MORE, spawnFoes } from '../actors/foes.js';
import { REGIONS } from './regions.js';
import { Zones } from './collide.js';
import { heightAt } from './land.js';
import { Mesher } from './kit.js';

export const SEEN = 420, ROADS = [];
export const road = (o) => { ROADS.push(o); return o; };

/* a stretch of a region's road from the point of it nearest (x0, z0) to the one nearest (x1, z1): `at(s)`, s metres along it, is the place, the way on
   (ux, uz) and the right hand of one who goes that way (rx, rz) */
export function stretch(region, name, x0, z0, x1, z1) {
  const P = REGIONS[region].roads[name], near = (x, z) => { let b = 0, d = 1e9; P.forEach((p, i) => { const q = Math.hypot(p.x - x, p.z - z); if (q < d) { d = q; b = i; } }); return b; };
  const a = near(x0, z0), b = near(x1, z1), pts = P.slice(Math.min(a, b), Math.max(a, b) + 1); if (a > b) pts.reverse();
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  return { len: cum.at(-1), at(s) { let i = 1; while (i < pts.length - 1 && cum[i] < s) i++; const p = pts[i - 1], q = pts[i], l = cum[i] - cum[i - 1] || 1, k = (s - cum[i - 1]) / l, ux = (q.x - p.x) / l, uz = (q.z - p.z) / l; return { x: p.x + ux * l * k, z: p.z + uz * l * k, ux, uz, rx: -uz, rz: ux }; } };
}
/* the way a body at (x, z) faces to look at (tx, tz) */
export const toward = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));
export const near = (x, z) => Math.hypot(G.player.pos.x - x, G.player.pos.z - z);
export const night = () => { const h = G.sky.hour; return h >= 19.6 || h < 5.4; };

function kit(o) {
  const group = new THREE.Group(); group.name = 'road:' + o.id; G.scene.add(group); const Z = Zones[o.region];
  return {
    id: 'rs:' + o.id, zone: o.region, group, Z, y: heightAt, M: (seed = 1) => new Mesher(seed * 977 + 3865),
    still: (M, name) => { const m = M.mesh(name || o.id); group.add(m); return m; },
    /* one that is moved: its corners about its own origin */
    live: (M, x, y, z, yaw = 0, material) => { const m = M.mesh(o.id + ':live'); m.matrixAutoUpdate = true; m.rotation.order = 'YXZ'; m.position.set(x, y, z); m.rotation.y = yaw; if (material) m.material = material; group.add(m); return m; },
    /* no tree or rock within `r` of (x, z), nor anything built */
    clear: (x, z, r) => !G.flora.trees.some((t) => Math.hypot(t.x - x, t.z - z) < r + t.r) && !Z.blocked(x, heightAt(x, z) + 0.6, z, r),
    spot: (s) => addSpot({ zone: o.region, r: 2, ...s, id: 'rs:' + o.id + ':' + (s.id || 'spot') }),
    is: (k = '') => flag('rs:' + o.id + (k === '' ? '' : ':' + k)), set: (k = '', v = true) => { setFlag('rs:' + o.id + (k === '' ? '' : ':' + k), v); G.emit('save'); },
    /* what it gives, out of (x, y, z) onto the ground. `reach` as a chest's: 0 beside a road, 2 where a power is what gets one there */
    pay: (x, y, z, reach = 0, more = {}) => { const f = fillChest({ id: 'rs:' + o.id + (more.key || ''), tier: tierAt(o.region, x, z), reach, small: true }); Drops.spill('rs:' + o.id + (more.key || ''), x, y, z, o.region, { loot: more.loot || f.loot, gold: more.gold ?? f.gold, yaw: more.yaw, up: more.up ?? 0.5 }); return f; },
    burst: (x, y, z, col, n = 14, v = 2, size = 0.06) => G.fx.burst(new THREE.Vector3(x, y, z), col, n, v, size),
    say: (name, x, y, z, vol) => say(name, new THREE.Vector3(x, y, z), vol),
  };
}

const up = {}; let world = null;
export const Roadside = {
  things: {},
  raise(region) {
    up[region] = true;
    for (const o of ROADS) if (o.region === region) { const K = kit(o), t = o.build(K) || {}; t.o = o; t.K = K; this.things[o.id] = t; if (t.sync) t.sync(); }
    if (ROADS.some((o) => o.region === region && this.things[o.id].foes)) spawnFoes(true);
  },
  update(dt) {
    if (!G.started || !G.player) return; const r = G.zone;
    if (world !== S.w) { world = S.w; for (const k in this.things) if (this.things[k].sync) this.things[k].sync(); }
    if (!up[r] && REGIONS[r] && G.region === r && (r === 'vale' ? G.built : G.builtOf[r]) && ROADS.some((o) => o.region === r)) this.raise(r);
    for (const k in this.things) {
      const t = this.things[k], o = t.o, here = o.region === r, d = here ? near(o.at[0], o.at[1]) : 1e9;
      t.K.group.visible = d < SEEN; if (t.tick && d < (o.far || 90)) t.tick(dt, d);
    }
  },
};
MORE.push((region) => ROADS.flatMap((o) => { const t = Roadside.things[o.id]; return o.region === region && t && t.foes ? t.foes().map((f) => ({ zone: region, ...f })) : []; }));
G.roadside = Roadside;
