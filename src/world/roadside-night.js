/* global THREE */
// The Uncleared on the first valley's roads by night (Session 4180; Michael, 30 Dec 2026: "There is some mention of the ‘Uncleared’ walking around at night, but I don’t really see any at all." He was right:
// the dead of the vale were all in a room, a barrow or a ruin, and not one walked). Bram says it in the first hour: "things walk by night. The uncleared, we call them. They’re old mail with nothing left inside".
//   where   beside the road, at a place of broken earth that is there by day too (`grave`), one place to a walk. None within `WALK.houses` of a house or `WALK.rests` of where one rests
//   when    each walk has its own hour to come up. They climb out of their hole, go up and down their stretch of the road, slow, in file, go back to it before first light, and are under it by dawn
//   seen    a small light where the eyes are, drawn from further off than the body is: it comes up with distance and never at once, so that one can be gone round
// Where a walker is, is read off the hour, as a pack's place is (world/layout.js, `roamAt`): nothing of it is saved and everyone who asks gets one answer. What is remembered is who was put down on which
// night ('rs:dead:<walk>:<n>'): that one is not up again before the next. Nobody is ever put standing where somebody could see it happen: one whose hour comes with the player inside `WALK.seen` metres climbs up
// out of its hole, and one that is late waits until they are further off. One who opens a save made on the road at night has none of them within `WALK.load`.
// They are the valley's weakest dead, and slower than a walk: whoever does not want them keeps to the grass. Every place, hour and number is a first guess.
import * as Land from './land.js';
import { U } from '../render/shared.js';
import { G } from '../game/ctx.js';
import { S, flag, setFlag } from '../game/state.js';
import { SURF } from './kit.js';
import { HOUSES } from './layout.js';
import { nightOf } from './wild.js';
import { rng, smooth } from '../core/util.js';
import { spawnFoes } from '../actors/foes.js';
import { near, road, stretch } from './roadside.js';

export const WALK = { v: 0.62, gap: 3.2, up: 20.3, down: 5.0, rise: 5, deep: 1.95, seen: 122, near: 20, load: 50, houses: 105, rests: 85, hp: 34, power: 7, sight: 11, off: [8, 15], halo: [128, 96], lit: 1.5 };
/* the walks: the stretch of a road from the point of it nearest one place to the one nearest another, how many go on it, and when they come up */
export const WALKS = [];

/* seconds of play since the walk came up, or less than nothing while it is under */
const span = (w) => ((WALK.down - w.up + 24) % 24), since = (w, hour) => { const h = (hour - w.up + 24) % 24; return h < span(w) ? h : h - 24; };
export const isUp = (w, hour) => since(w, hour) >= 0;
/* where the nth of a walk is at an hour: out of its hole to the road, up and down it, and in the last of the night home again */
export function walkAt(w, n, hour, dl = 2400, out = {}) {
  const sec = dl / 24, all = span(w) * sec, home = (w.L.len + w.reach) / WALK.v + 25, lag = n * WALK.gap / WALK.v, t = Math.max(0, Math.min(all, since(w, hour) * sec) - WALK.rise - lag);
  const back = all - home - WALK.rise - lag, go = (q) => { const m = q * WALK.v - w.reach; if (m < 0) return m; const k = m % (2 * w.L.len); return k < w.L.len ? k : 2 * w.L.len - k; };
  /* `m`: metres along the stretch; under nothing, metres short of it on the way from the hole */
  let m = go(Math.min(t, back)), dir = go(Math.min(t, back) + 0.2) >= m ? 1 : -1; if (t > back) { m = Math.max(-w.reach, m - (t - back) * WALK.v); dir = -1; }
  const side = (n % 2 ? 0.7 : -0.5), gx = w.grave.x + n * 1.1 * w.at0.ux, gz = w.grave.z + n * 1.1 * w.at0.uz;
  if (m >= 0) { const q = w.L.at(m); out.x = q.x + q.rx * side; out.z = q.z + q.rz * side; out.yaw = Math.atan2(-q.ux * dir, -q.uz * dir); }
  else { const k = -m / w.reach, q = w.at0, rx = q.x + q.rx * side, rz = q.z + q.rz * side; out.x = rx + (gx - rx) * k; out.z = rz + (gz - rz) * k; out.yaw = Math.atan2(-(rx - gx) * dir, -(rz - gz) * dir); }
  out.pace = t <= 0 || (t > back && m <= -w.reach) ? 0 : WALK.v; return out;
}
const hour = () => (G.sky ? G.sky.hour : S.w.hour || 0), _o = {};

/* the grass kept short about a place, as it is where hares graze (render/life.js writes the same channel of the same sheet): nothing low can be seen in it otherwise. Asked for once, as the thing is built; a region come
   back to has its grass grown again (world/land.js, `use`), and then all of it is cut again at once, so that the land is the same land whenever it is looked at */
const LAWNS = [];
export function mown(x, z, r = 4.5) { LAWNS.push([x, z, r]); cut(x, z, r); }
G.on('region', (id) => { if (id === 'vale') for (const l of LAWNS) cut(...l); });
function cut(x, z, r) {
  const M = Land.maskB, n = Land.MASKB_N, c = Land.SIZE / n, h = Land.SIZE / 2; if (!M || !U.maskB.value) return; let wrote = false;
  for (let j = Math.floor((z - r + h) / c); j <= Math.ceil((z + r + h) / c); j++) for (let i = Math.floor((x - r + h) / c); i <= Math.ceil((x + r + h) / c); i++) { if (i < 0 || j < 0 || i >= n || j >= n || Math.hypot((i + 0.5) * c - h - x, (j + 0.5) * c - h - z) > r) continue; const k = (j * n + i) * 4 + 3; if (M[k] > 0) { M[k] = 0; wrote = true; } }
  if (wrote) U.maskB.value.needsUpdate = true;
}
/* broken earth by a road: a hole, black, its turf thrown back in clods, and something of theirs left at the lip. The land is not cut: nobody can fall in */
function dug(K, M, x, z, yaw, R) {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (u, v) => [x + u * c + v * s, z - u * s + v * c], EARTH = [0x3f3122, 0x4a3a28, 0x362a1d], TURF = [0x4c5a2a, 0x56602f, 0x434f26];
  for (let u = -0.9; u <= 0.91; u += 0.2) for (let v = -0.4; v <= 0.41; v += 0.2) { if ((u / 1.02) ** 2 + (v / 0.5) ** 2 > 1) continue; const [px, pz] = at(u, v); M.at(px, K.y(px, pz) + 0.1, pz, yaw).ink(0x0b0907, SURF.plain, 0.02).box(0, 0, 0, 0.115, 0.1, 0.115, 0, 1); }
  for (let i = 0; i < 54; i++) { const a = R.range(0, 6.283), l = R.range(0.98, 1.5), [px, pz] = at(Math.cos(a) * 0.98 * l, Math.sin(a) * 0.52 * l + Math.sin(a) * 0.14), h = R.range(0.15, 0.36) * (1.75 - l); M.at(px, K.y(px, pz), pz, R.range(0, 3)).ink(R.pick(i % 4 ? EARTH : TURF), SURF.plain, 0.16).box(0, h * 0.6, 0, R.range(0.08, 0.2), h, R.range(0.07, 0.16), 0, 0.72); }
  /* two flaps of the turf, pushed up from under and fallen back */
  for (const [u, v, t] of [[0.15, 0.95, 0.3], [-0.6, -0.9, 2.6]]) { const [px, pz] = at(u, v); M.at(px, K.y(px, pz), pz, yaw + t); M.m.multiply(new THREE.Matrix4().makeRotationX(0.5)); M.ink(EARTH[1], SURF.plain, 0.12).box(0, 0.1, 0, 0.46, 0.05, 0.3, 0, 0.94).ink(R.pick(TURF), SURF.plain, 0.14).box(0, 0.165, 0, 0.47, 0.025, 0.31, 0, 1); }
  /* a round shield gone to rust and rot, half in the earth */
  { const [px, pz] = at(1.25, 0.35); M.at(px, K.y(px, pz) + 0.1, pz, yaw + 0.8); M.m.multiply(new THREE.Matrix4().makeRotationX(1.15)); M.ink(0x4d3a28, SURF.wood, 0.16).drum(0, 0, 0, 0.36, 0.36, 0.035, 14).ink(0x6a4028, SURF.plain, 0.12).drum(0, 0.035, 0, 0.09, 0.05, 0.05, 9).box(0, 0.04, 0, 0.35, 0.008, 0.03, 0.4, 1); }
}

/* a walk, as a row of the roads' (world/roadside.js) */
function walk(w) {
  const pre = 'rs:dead:' + w.id + ':', mid = [(w.from[0] + w.to[0]) / 2, (w.from[1] + w.to[1]) / 2]; WALKS.push(w); w.up = w.up ?? WALK.up;
  road({ id: 'dead:' + w.id, region: 'vale', at: mid, far: 4000, build(K) {
    w.L = stretch('vale', w.road, ...w.from, ...w.to); w.at0 = w.L.at(0); const R = rng('rs:dead:' + w.id), q = w.at0;
    /* its hole: off the road to one side, where the grass is open, and the way from it to the road */
    let best = null; for (let i = 0; i < 120 && !best; i++) { const s = (i % 2 ? 1 : -1) * (w.side || 1), d = R.range(...WALK.off), l = R.range(-4, 8), x = q.x + q.rx * s * d + q.ux * l, z = q.z + q.rz * s * d + q.uz * l, y = K.y(x, z); if (y < 0.8 || !K.clear(x, z, i < 80 ? 3.8 : 1.9) /* out from under the trees, where there is such a place */ || Math.abs(K.y(x + 1.5, z) - K.y(x - 1.5, z)) > 0.9 || Math.abs(K.y(x, z + 1.5) - K.y(x, z - 1.5)) > 0.9) continue; let ok = true; for (let k = 0.1; k < 1; k += 0.1) if (!K.clear(x + (q.x - x) * k, z + (q.z - z) * k, 0.7)) ok = false; if (ok) best = { x, z }; }
    w.grave = best || { x: q.x + q.rx * 9, z: q.z + q.rz * 9 }; w.reach = Math.hypot(w.grave.x - q.x, w.grave.z - q.z);
    const M = K.M(41); dug(K, M, w.grave.x, w.grave.z, Math.atan2(-q.uz, q.ux), rng('rs:dug:' + w.id)); K.still(M); mown(w.grave.x, w.grave.z);
    const have = new Map(); let census = 0;
    const here = (n) => G.foes.find((f) => f.id === pre + n), down = (n) => flag(pre + n) === nightOf(S.w.day || 1, hour());
    /* who is due: up at this hour and not put down tonight; and there already, or able to come without being seen to. As everybody in the land is made again (a save opened, a rest, a death) it may
       stand anywhere that is not close by; at any other time it is made out of sight, or in its hole in the first moments of its hour */
    let first = true; const due = (n, h = hour()) => { if (!G.player || !isUp(w, h) || down(n)) return false; if (here(n)) return true; walkAt(w, n, h, G.sky.dayLength, _o); const d = near(_o.x, _o.z); return d >= WALK.seen || (fromHole(h) ? d >= WALK.near : (first || !G.foes.length) && d >= WALK.load); };
    const fromHole = (h) => since(w, h) * G.sky.dayLength / 24 < WALK.rise;
    const at = (f, h, out, dl) => { walkAt(w, +f.id.split(':').pop(), h, dl, out); if (out.pace) out.pace = WALK.v * (0.5 + 0.4 * Math.min(4, Math.hypot(f.pos.x - out.x, f.pos.z - out.z))); return out; };   /* it goes as fast as it is behind, and so does not stop and start */
    const foes = () => { const l = Array.from({ length: w.n }, (_, n) => n).filter((n) => due(n)).map((n) => { walkAt(w, n, hour(), G.sky.dayLength, _o); return { id: pre + n, kind: 'dead', family: n % 2 ? 'grave' : 'gate', way: null, x: _o.x, z: _o.z, yaw: _o.yaw, route: [[_o.x, _o.z]], slot: [0, 0], at, stands: true, hp: WALK.hp, power: WALK.power, sight: WALK.sight }; }); first = false; return l; };
    const gone = (f) => { const i = G.foes.indexOf(f); if (i < 0) return; if (G.player.target === f) G.player.target = null; f.release(); f.dispose(); G.foes.splice(i, 1); const k = G.actors.indexOf(f); if (k >= 0) G.actors.splice(k, 1); };
    const dim = (id) => { const l = have.get(id); if (!l) return; have.delete(id); const i = G.fx.lamps.indexOf(l); if (i >= 0) G.fx.lamps.splice(i, 1); };
    const earth = (f, n) => K.burst(f.pos.x, f.pos.y + 0.1, f.pos.z, [0.16, 0.12, 0.08], n, 1.5, 0.09);
    /* one just made: out of sight it stands where the hour has it; in sight it has yet to come up */
    const fresh = (f) => { f.rs = { under: fromHole(hour()) ? WALK.deep : 0, out: false, groan: 6 + Math.random() * 14, dust: 0 }; f.sink = f.rs.under; f.hid = () => f.rs.under > 1.1; if (f.rs.under) { f.sight = 0; f.row.stands = false; } };
    const mine = () => G.foes.filter((f) => f.id.startsWith(pre)), look = () => { for (const f of mine()) if (!f.rs) fresh(f); };
    G.on('foes', look);
    return {
      w, foes, mine,
      tick(dt) {
        const h = hour(), on = isUp(w, h);
        if ((census -= dt) <= 0) { census = 0.3; if (on) for (let n = 0; n < w.n; n++) if (!here(n) && due(n)) { spawnFoes(true); break; } }
        const seen = new Set();
        for (const f of mine()) {
          const r = f.rs || (fresh(f), f.rs), d = f.dist(G.player);
          if (f.dead) { if (f.gone) gone(f); continue; }
          /* light is coming, and whatever it was doing, it goes under where it stands */
          if (!on && !r.out) { r.out = true; f.sight = 0; f.route = null; f.pace = 0; f.home.x = f.pos.x; f.home.z = f.pos.z; f.row.stands = false; if (f.ai !== 'idle') { f.ai = 'idle'; f.woke = false; f.release(); } if (G.player.target === f) G.player.target = null; }
          if (r.out) { r.under += dt * WALK.deep / WALK.rise; if (d >= WALK.seen || r.under >= WALK.deep) { gone(f); continue; } }
          else if (r.under > 0) { r.under = Math.max(0, r.under - dt * WALK.deep / WALK.rise); if (r.under < 0.5) f.row.stands = true; if (!r.under) f.sight = WALK.sight; }
          f.sink = r.under; if (r.under > 0 && d < 60 && (r.dust -= dt) <= 0) { r.dust = 0.22; earth(f, 5); }
          if (f.ai === 'idle' && !r.under && d < 60 && (r.groan -= dt) <= 0) { r.groan = 15 + Math.random() * 22; K.say('undead_groan', f.pos.x, f.pos.y + 1.5, f.pos.z, 0.55); }
          /* the light of it: where the eyes are, up by distance so that it is never seen to begin, and the larger the further off, so that it is a light to see at the far end of a road and no more than an ember close to */
          let l = have.get(f.id); if (!l) { l = { walker: true, zone: 'vale', size: 0.6, lit: 0, x: 0, y: 0, z: 0 }; have.set(f.id, l); G.fx.lamps.push(l); } seen.add(f.id);
          l.x = f.pos.x + f.fx * 0.14; l.z = f.pos.z + f.fz * 0.14; l.y = f.pos.y + 1.56 - r.under; l.size = 0.6 + 2.2 * smooth(18, 100, d); l.lit = r.under > 1 ? 0 : WALK.lit * smooth(WALK.halo[0], WALK.halo[1], d) * (1 - r.under);
        }
        for (const id of [...have.keys()]) if (!seen.has(id)) dim(id);
      },
    };
  } });
}
/* who was put down is down for that night */
G.on('death', (o) => { const id = String((o && o.id) || ''); if (id.startsWith('rs:dead:')) setFlag(id, nightOf(S.w.day || 1, hour())); });

/* the road north of Ashenmoor: two, met first, and one further up; they wait until the Crown's patrol has gone by on its way in (world/patrol.js) */
walk({ id: 'north', road: 'main', from: [150, -78], to: [138, -158], n: 2, up: 20.5 });
walk({ id: 'high', road: 'main', from: [116, -228], to: [98, -284], n: 1, up: 21.6 });
/* the road down from the crypt hill, which is the first road anybody walks: one, by itself */
walk({ id: 'hill', road: 'main', from: [-4, 452], to: [-27, 388], n: 1 });
/* and the west road, toward the pass */
walk({ id: 'west', road: 'west', from: [-282, 135], to: [-352, 124], n: 1 });
walk({ id: 'moor', road: 'west', from: [-622, 70], to: [-700, 54], n: 2 });
walk({ id: 'pass', road: 'west', from: [-826, 38], to: [-905, 34], n: 3 });
export const houseNear = (x, z) => Math.min(...HOUSES.map((h) => Math.hypot(h.x - x, h.z - z)));
