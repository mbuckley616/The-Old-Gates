/* global THREE */
// The old road over the bay (Session 3421; docs/story/the-old-road.md, his A of 23 Dec 2026: "one thing in the sky: a
// broken stretch of ancient road hanging over the bay. You big-jump onto it, sprint across slabs that sink, learn the
// glide from a stone at its end, and glide home over water").
/* A bridge once crossed the bay's mouth from the spit under the tall ruin to the spit on the south shore. Its piers fell
   and the road did not: 135 m of it hangs `top` metres over the water, off the north spit. What is here, along its line
   (`s`, metres from the stump, south; `v` across it, to the west):
     the stump     the first pier, broken off a little over the shore, with the road's old steps up onto it from the
                   grass. It stands 27 m short of the road's near end: nothing is over the head of one who leaps
                   from it, and a full leap thrown forward from the first clears the lip (at 16 m it met the road's
                   underside). Only the great jump gets from it to the road: 53 m up
     the landing   18 m of road that holds fast, on half an arch that still hangs off its pier's head
     the run       thirteen paving slabs with nothing under them, each five metres. Tread on one and it gives; a moment
                   later it falls into the bay, and the rest follow outward from it faster than a sprint and slower than
                   the wind's run. This is the sinking stones' own rule (world/stones.js, `Stones`), with a fall for a
                   sinking: `RULE`. They come up out of the sea again and go back to where they were put. The run ends
                   110 m from the stump, and a great jump carries about 71 m at that height (docs/devlog/3421.md),
                   so a leap that lands on the run still has 39 m of it to cross
     the pasture   52 m of road under turf, on a whole arch and two pier heads, walled at its sides: goats, a trough, a
                   fallen shelter, and the hoist the goats came up by, its rope parted
     the milestone the glide's stone, in the grass at the far end. It answers one who has the wind's run and the great
                   jump, and nobody else (`touch`)
   and, drawn only, what is left of the piers under the water along the old line, and the far abutment on the south spit.
   The goats are drawn animals, as the hares are (render/life.js): never hunted, never saved. Two of the hamlet stand on
   its shore by day and look up at the road: bodies with no names and no lines, as the townsfolk are.
   Where it hangs, how high, every length and what the notes say are first guesses; nothing here is named in the game. */
import * as Land from './land.js';
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { Stones } from './stones.js';
import { rng, damp, dampAngle } from '../core/util.js';
import { G, say } from '../game/ctx.js';
import { S, learn } from '../game/state.js';
import { lambert, mergeGeos, paint } from '../render/shared.js';
import { buildHuman } from '../actors/rig.js';
import { HumanAnim } from '../actors/anim.js';

export const ROAD = {
  id: 'oldroad', x: 676, z: 222, to: [650, 525], top: 58, hw: 3.6,
  stump: { top: 4.6, hs: 2.6 },
  land: [27, 45], run: { from: 45, n: 13, pitch: 5 }, field: [110, 162], fhw: 7, stone: 157.4,
  /* the piers the arches hung on: where each head is, along the road, and how far it still hangs under the deck */
  heads: [[27, 33, 10], [111, 117, 8], [147, 153, 13]], spring: 7.5, crown: 1.3,
  /* the hamlet's two, on its shore: [x, z] */
  folk: [[303.6, 356.6], [305.0, 357.8]],
};
/* the stones' rule (world/stones.js, STONES) as the road keeps it: `sink` is the time a slab takes to reach the sea, a
   stone's fall from that height; `under`, how far under the water it goes; `rise`, how long it takes to come back up */
export const RULE = { dip: 0.12, lead: 0.5, wave: 12, sink: 3.5, under: 1.7, hold: 5, rise: 7 };

const D = (() => { const dx = ROAD.to[0] - ROAD.x, dz = ROAD.to[1] - ROAD.z, l = Math.hypot(dx, dz); return { x: dx / l, z: dz / l, len: l, yaw: Math.atan2(-dx, -dz) }; })();
/* a point of the road's own frame in the world: `s` along it from the stump, `v` across it */
export const roadAt = (s, v = 0) => { const c = Math.cos(D.yaw), sn = Math.sin(D.yaw); return [ROAD.x + v * c - s * sn, ROAD.z - v * sn - s * c]; };
export const ROAD_YAW = D.yaw;
/* where one stands to look at it from the shore (the jump-in `old-road`): on the grass before the steps */
export const roadShore = () => { const [x, z] = roadAt(-21, 7), [tx, tz] = roadAt(24, 0); return [x, z, Math.atan2(-(tx - x), -(tz - z))]; };

/* weathered pale, so that it holds against the sky from under it (the parent's note on the first pictures: "one dark grey
   bar in the sky"); `DARK` is what is seldom rained on */
const GREYS = [0xb3ad9e, 0xa9a394, 0xbcb6a6, 0xa29c8e, 0xaea899, 0xc2bcab];
const DARK = [0xa39e90, 0x9b9688, 0xaba697];
const IVY = [0x4f6a38, 0x466032, 0x5a7440, 0x3f5a30], ROOT = [0x6a5a44, 0x5c4e3a, 0x77664c];
const TURF = [0x58703a, 0x5f783e, 0x526a36, 0x647a40];
const WOOD = 0x6a4c32, WOODD = 0x3e2c1e, ROPE = 0x8a7a58;

// ---- the goats: one draw for the bodies and one for the heads, which go down to graze
function blob(rx, ry, rz, x, y, z, hex, rot = 0, ws = 8, hs = 6) {
  const g = new THREE.SphereGeometry(1, ws, hs); g.deleteAttribute('uv'); g.scale(rx, ry, rz); if (rot) g.rotateX(rot); g.translate(x, y, z); return paint(g, hex);
}
function limb(w, h, d, x, y, z, hex, rx = 0, rz = 0) { const g = new THREE.BoxGeometry(w, h, d); g.deleteAttribute('uv'); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, z); return paint(g, hex); }
const flat = (list) => mergeGeos(list.map((g) => (g.index ? g.toNonIndexed() : g)));
const COAT = 0xd9d2c2, HOOF = 0x2c2620, HORN = 0x5a5044, PINK = 0xb89a8a;
/* a goat faces -z and stands on y = 0: 0.68 m at the shoulder, one deep barrel with a sharp back, thin legs under
   shaggy thighs, a short tail turned up */
function goatBody() {
  const legs = []; for (const [x, z, f] of [[-0.09, -0.25, 1], [0.09, -0.25, 1], [-0.1, 0.28, 0], [0.1, 0.28, 0]]) {
    legs.push(limb(0.05, 0.3, 0.055, x, 0.17, z, COAT), limb(0.052, 0.05, 0.062, x, 0.025, z - 0.004, HOOF), blob(0.06, 0.13, f ? 0.07 : 0.085, x, 0.38, z + (f ? 0 : 0.01), COAT, f ? 0 : -0.2, 6, 5));
  }
  return flat([
    blob(0.165, 0.2, 0.4, 0, 0.52, 0.02, COAT, 0, 9, 7),                           /* the barrel, in one */
    blob(0.13, 0.17, 0.17, 0, 0.56, -0.27, COAT, 0, 7, 6),                         /* the chest and withers */
    blob(0.1, 0.08, 0.3, 0, 0.69, 0.04, COAT, 0, 7, 5),                            /* the back's ridge */
    blob(0.14, 0.09, 0.26, 0, 0.37, 0.06, COAT, 0, 7, 5),                          /* the belly hanging */
    limb(0.035, 0.11, 0.035, 0, 0.72, 0.42, COAT, 0.8),                            /* the tail, up */
    blob(0.055, 0.045, 0.055, 0, 0.33, 0.27, PINK, 0, 6, 4), ...legs,
  ]);
}
/* the neck and head, about the shoulder at the origin: a neck up and forward, a long flat face, ears out to the
   sides, horns swept back in two lengths, a beard under the chin */
function goatHead() {
  const horn = (s) => { const a = new THREE.ConeGeometry(0.022, 0.16, 5, 1, true), b = new THREE.ConeGeometry(0.014, 0.14, 5); a.deleteAttribute('uv'); b.deleteAttribute('uv'); a.rotateX(0.5); a.translate(0, 0.06, 0.03); b.rotateX(1.25); b.translate(0, 0.14, 0.12); const g = flat([paint(a, HORN), paint(b, HORN)]); g.rotateZ(-s * 0.28); g.translate(s * 0.04, 0.33, -0.2); return g; };
  const beard = new THREE.ConeGeometry(0.022, 0.12, 5); beard.deleteAttribute('uv'); beard.rotateX(Math.PI); beard.translate(0, 0.15, -0.36);
  return flat([
    blob(0.07, 0.17, 0.08, 0, 0.13, -0.11, COAT, -0.75, 7, 6),                     /* the neck */
    blob(0.062, 0.07, 0.1, 0, 0.29, -0.25, COAT, 0.3, 7, 5), blob(0.042, 0.046, 0.09, 0, 0.245, -0.36, 0xcfc6b4, 0.3, 6, 4),
    blob(0.022, 0.016, 0.02, 0, 0.225, -0.44, 0x4a403a, 0, 5, 3),                  /* the nose */
    limb(0.09, 0.018, 0.045, -0.095, 0.3, -0.2, COAT, 0, 0.35), limb(0.09, 0.018, 0.045, 0.095, 0.3, -0.2, COAT, 0, -0.35),
    horn(1), horn(-1), paint(beard, COAT),
  ]);
}
const _m = new THREE.Matrix4(), _h = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _v = new THREE.Vector3();
const SHOULDER = [0, 0.58, -0.3];
export const GOATS = { n: 8, shy: 2.6, walk: 0.55, trot: 1.9, near: 260 };
class Herd {
  constructor(group, bounds, keep, rub) {
    const R = rng('oldroad:goats'), n = GOATS.n; this.b = bounds; this.keep = keep; this.list = [];
    const coats = [[1, 1, 1], [0.95, 0.9, 0.8], [0.5, 0.42, 0.34], [1, 1, 1], [0.34, 0.3, 0.28], [0.9, 0.86, 0.8], [0.62, 0.6, 0.58], [1, 0.97, 0.9]];
    for (let i = 0; i < n; i++) {
      const g = { i, s: 0, v: 0, yaw: R.range(0, 6.28), size: i >= n - 2 ? R.range(0.55, 0.62) : R.range(0.92, 1.08), mode: 'graze', t: R.range(1, 9), head: 1, want: 1, to: null, R: rng('oldroad:goat:' + i), ph: R.range(0, 6.28) };
      for (let k = 0; k < 40; k++) { g.s = R.range(bounds.s0, bounds.s1); g.v = R.range(-bounds.hv, bounds.hv); if (this.free(g.s, g.v) && this.list.every((o) => Math.hypot(o.s - g.s, o.v - g.v) > 2.2)) break; }
      this.list.push(g);
    }
    /* one has the milestone to itself, and scratches on it */
    if (rub) { const g = this.list[0]; g.s = rub.s; g.v = rub.v; g.yaw0 = rub.yaw; g.yaw = rub.yaw; g.mode = 'rub'; }
    const mat = lambert({ vertexColors: true }, { key: 'goat' });
    this.body = new THREE.InstancedMesh(goatBody(), mat, n); this.head = new THREE.InstancedMesh(goatHead(), mat, n);
    for (const m of [this.body, this.head]) { m.castShadow = true; m.frustumCulled = false; group.add(m); }
    this.body.name = 'goats'; this.head.name = 'goats:heads';
    this.list.forEach((g, i) => { _c.setRGB(...coats[i % coats.length]); this.body.setColorAt(i, _c); this.head.setColorAt(i, _c); this.pose(g, 0); });
  }
  free(s, v) { const b = this.b; if (s < b.s0 || s > b.s1 || Math.abs(v) > b.hv) return false; for (const k of this.keep) if (Math.hypot(s - k[0], v - k[1]) < k[2]) return false; return true; }
  pose(g, t) {
    const [x, z] = roadAt(g.s, g.v), walk = g.mode === 'walk' || g.mode === 'shy', bob = walk ? Math.abs(Math.sin(t * (g.mode === 'shy' ? 11 : 6) + g.ph)) * 0.025 : 0;
    const rub = g.mode === 'rub' ? Math.sin(t * 3.1) : 0;
    _e.set(0, D.yaw + g.yaw, rub * 0.06); _q.setFromEuler(_e); _s.setScalar(g.size);
    _m.compose(_p.set(x + rub * 0.03, ROAD.top + 0.03 + bob * g.size, z), _q, _s); this.body.setMatrixAt(g.i, _m);
    /* the head: down to the grass and nibbling, or up and still */
    const nib = g.head > 0.9 ? Math.sin(t * 7 + g.ph) * 0.05 : 0;
    _e.set(-(g.head * 1.25 + nib) + (walk ? Math.sin(t * 6 + g.ph) * 0.05 : 0), 0, 0); _q.setFromEuler(_e);
    _h.compose(_p.set(...SHOULDER), _q, _s.setScalar(1)); _h.premultiply(_m); this.head.setMatrixAt(g.i, _h);
  }
  /* each frame: `pl` the player in the road's frame ({ s, v }), or null when nobody is up there */
  update(dt, t, pl) {
    for (const g of this.list) {
      const near = pl ? Math.hypot(pl.s - g.s, pl.v - g.v) : 1e9;
      if (g.mode === 'rub') { g.want = 0.25; if (near < 1.6) { g.mode = 'shy'; g.to = null; } }
      else if (near < GOATS.shy && g.mode !== 'shy') { g.mode = 'shy'; g.to = null; }
      g.t -= dt;
      if (g.mode === 'shy') {
        /* away from you, a few metres, and never off the edge */
        if (!g.to) { const a = Math.atan2(g.v - pl.v, g.s - pl.s); for (let k = 0; k < 8 && !g.to; k++) { const b = a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.6, s = g.s + Math.cos(b) * 5, v = g.v + Math.sin(b) * 5; if (this.free(s, v)) g.to = [s, v]; } if (!g.to) g.to = [g.s, g.v]; }
        g.want = 0;
      } else if (g.t <= 0) {
        const r = g.R();
        if (g.mode === 'graze' && r < 0.4) { g.mode = 'look'; g.t = g.R.range(2, 5); g.want = 0; }
        else if (r < 0.75) { for (let k = 0; k < 6; k++) { const s = g.s + g.R.range(-6, 6), v = g.v + g.R.range(-4, 4); if (this.free(s, v)) { g.to = [s, v]; g.mode = 'walk'; g.want = 0.15; break; } } g.t = 8; }
        else { g.mode = 'graze'; g.t = g.R.range(5, 14); g.want = 1; }
      }
      if (g.to && (g.mode === 'walk' || g.mode === 'shy')) {
        const ds = g.to[0] - g.s, dv = g.to[1] - g.v, l = Math.hypot(ds, dv), sp = (g.mode === 'shy' ? GOATS.trot : GOATS.walk) * g.size;
        if (l < 0.15) { g.to = null; g.mode = 'graze'; g.t = g.R.range(4, 12); g.want = 1; }
        else {
          /* in the road's frame a goat with yaw 0 faces down the road, away from the stump (+s): turned as a body is */
          g.yaw = dampAngle(g.yaw, Math.atan2(-dv, ds), 5, dt);
          const k = Math.min(l, sp * dt) / l; g.s += ds * k; g.v += dv * k;
        }
      }
      g.head = damp(g.head, g.want, 3.5, dt);
      this.pose(g, t);
    }
    this.body.instanceMatrix.needsUpdate = true; this.head.instanceMatrix.needsUpdate = true;
  }
}

// ---- the two on the hamlet's shore: bodies only (the townsfolk's manner: no name, no line, nothing to offer)
const HOBS = [
  { look: { skin: 0xc99a78, hair: 0x6a4a2c, tunic: 0x6f5a48, dress: 0x6f5a48, apron: 0xc8bea4, skirt: 'long', hairStyle: 'bun', sleeve: 0x8a7a62, trousers: 0x3a342c, boots: 0x2a1c12, leather: 0x3a2a1a, trim: 0x4a3c2a, bulk: 0.98, shoulders: 0.95 }, gesture: 'arms', scale: 0.97 },
  { look: { skin: 0xb98a68, hair: 0x8a8478, tunic: 0x5a5a48, sleeve: 0x6a6252, trousers: 0x3a342c, boots: 0x2a1c12, leather: 0x3a2a1a, trim: 0x4a3c2a, skirt: 'tunic', hairStyle: 'short', beard: 0x8a8478, bulk: 1.04, shoulders: 1.02 }, gesture: 'talk', scale: 1.01 },
];
class Watchers {
  constructor(scene) {
    this.list = HOBS.map((o, i) => {
      const [x, z] = ROAD.folk[i], rig = buildHuman(o.look), anim = new HumanAnim(rig, { scale: o.scale, r: rng('walk:oldroad:' + i) });
      rig.root.visible = false; scene.add(rig.root);
      return { o, x, z, y: null, rig, anim, yaw: 0, st: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0 } };
    });
    this.at = new THREE.Vector3(...((p) => [p[0], ROAD.top, p[1]])(roadAt(131, 0)));
  }
  /* by day: they are home by dark */
  update(dt, hour, p) {
    const day = hour > 7 && hour < 19.5;
    this.list.forEach((w, i) => {
      const d = Math.hypot(p.pos.x - w.x, p.pos.z - w.z), on = day && d < 130;
      w.rig.root.visible = on; if (!on) return;
      if (w.y === null) w.y = Zones.vale.groundAt(w.x, w.z, Land.heightAt(w.x, w.z) + 1.2);
      /* the first looks up at the road; the second speaks to her, and both turn to one who comes right up */
      const other = this.list[1 - i], close = d < 3 && !p.dead, want = close ? Math.atan2(-(p.pos.x - w.x), -(p.pos.z - w.z)) : i === 0 ? Math.atan2(-(this.at.x - w.x), -(this.at.z - w.z)) : Math.atan2(-(other.x - w.x), -(other.z - w.z)) - 0.5;
      w.yaw = dt > 0 ? dampAngle(w.yaw, want, 3, dt) : want;
      if (d < 0.8 && !p.dead) { const k = (0.8 - d) / (d || 1); p.pos.x += (p.pos.x - w.x) * k; p.pos.z += (p.pos.z - w.z) * k; }
      const s = w.st; s.x = w.x; s.y = w.y; s.z = w.z; s.yaw = w.yaw; s.gesture = close ? null : w.o.gesture; s.look = close ? p.headPos(_v) : this.at; s.armed = false; s.block = false; s.action = null;
      w.anim.update(dt, s);
    });
  }
}

/* The milestone, touched (game/play.js, the spot's `act`). It is cold to one who has not both the wind's run and the
   great jump, as every such stone is to everyone before the vale's gate has lit them; to one who has both it gives the
   glide, once. What it says on the screen is a plain draft */
export function touch(spot) {
  const p = G.player, at = _p.set(spot.x, p.pos.y + 1.1, spot.z);
  if (S.c.glide) { G.emit('note', 'The stone is warm, and has no more to give you.'); return; }
  if (!S.c.swift || !S.c.leap) { G.emit('note', 'The stone is cold under your hand.'); say('deny'); return; }
  learn('glide'); p.mp = p.mpMax; say('heal', p.pos); if (G.fx) G.fx.burst(at, [1.0, 0.72, 0.3], 26, 2.4, 0.07);
  G.emit('note', 'The old carving warms under your hand. You know how to glide.');
}

export function buildOldRoad(scene, out) {
  const A = ROAD, Z = Zones.vale, Y = A.top, R = rng('oldroad'), M = new Mesher(3421), w = A.hw, yaw = D.yaw;
  const H = (s, v) => { const [x, z] = roadAt(s, v); return Land.heightAt(x, z); };
  const home = (y = 0) => M.at(A.x, y, A.z, yaw);
  const stone = (surf = SURF.ruin, jit = 0.14) => M.ink(R.pick(GREYS), surf, jit);
  /* a box in the road's frame: from s0 to s1 along it, `hv` to each side of `v`, between two heights */
  const B = (s0, s1, v, hv, y0, y1, foot = 0.86, skip = 0, turn = 0) => M.box(v, (y0 + y1) / 2, -(s0 + s1) / 2, hv, (y1 - y0) / 2, (s1 - s0) / 2, turn, foot, skip);
  const floor = (s0, s1, v, hv, y) => { const [x, z] = roadAt((s0 + s1) / 2, v); return Z.floor(x, z, hv, (s1 - s0) / 2, yaw, y); };
  const solid = (s0, s1, v, hv, y0, y1) => { const [x, z] = roadAt((s0 + s1) / 2, v); return Z.box(x, z, hv, (s1 - s0) / 2, yaw, y0, y1); };

  // ---- a stump with the road's steps up onto it: the near one is stood on, the far one on the south spit is the same
  const stump = (s0, dir, id) => {
    const T = A.stump, top = T.top, lo = Math.min(H(s0 - T.hs, -w), H(s0 + T.hs, w), H(s0 - T.hs, w), H(s0 + T.hs, -w), -0.5) - 1.2;
    home();
    stone(); B(s0 - T.hs, s0 + T.hs, 0, w - 0.1, lo, top - 0.35, 0.72, 1);
    stone(SURF.block, 0.16); B(s0 - T.hs - 0.12, s0 + T.hs + 0.12, 0, w + 0.06, top - 0.35, top, 0.9);
    /* a footing course, and the weed line where the sea stands on it */
    stone(); B(s0 - T.hs - 0.35, s0 + T.hs + 0.35, 0, w + 0.3, lo, Math.max(H(s0, 0), 0) + 0.7, 0.7, 2);
    /* broken masonry standing on its seaward edge: what the pier was, a course or two */
    for (let k = 0; k < 6; k++) { const v = R.range(-w + 0.5, w - 0.5), h = R.range(0.25, 0.95), l = R.range(0.35, 0.8); stone(SURF.block, 0.2); B(s0 + dir * (T.hs - 0.75) - l / 2, s0 + dir * (T.hs - 0.75) + l / 2, v, R.range(0.3, 0.7), top, top + h, 0.9, 2, R.range(-0.2, 0.2)); }
    floor(s0 - T.hs, s0 + T.hs, 0, w - 0.1, top); solid(s0 - T.hs, s0 + T.hs, 0, w - 0.1, lo, top - 0.02);
    /* the steps, landward, down until the ground has come up to meet them */
    for (let k = 1; k <= 40; k++) {
      const y = top - 0.3 * k, sa = s0 - dir * (T.hs + 0.6 * (k - 1)), sb = sa - dir * 0.6, g = Math.max(H(sb, -w + 0.4), H(sb, w - 0.4), H(sb, 0));
      if (y < g + 0.04) break;
      const base = Math.min(H(sa, -w), H(sa, w), H(sb, -w), H(sb, w)) - 0.8;
      stone(SURF.ruin, 0.12); B(Math.min(sa, sb), Math.max(sa, sb), 0, w - 0.5, base, y, 0.8, 2);
      floor(Math.min(sa, sb), Math.max(sa, sb), 0, w - 0.5, y);
      /* a kerb stone at each end of every third step */
      if (k % 3 === 1) for (const sd of [-1, 1]) { stone(SURF.block, 0.18); B(Math.min(sa, sb), Math.max(sa, sb), sd * (w - 0.28), 0.22, base, y + R.range(0.15, 0.4), 0.85, 2); }
    }
    /* fallen stones about its foot */
    for (let k = 0; k < 9; k++) {
      const s = s0 + R.range(-6, 6), v = (R.chance(0.5) ? 1 : -1) * R.range(w + 0.6, w + 5), sz = R.range(0.35, 1.0), g = H(s, v), [x, z] = roadAt(s, v);
      M.at(x, g, z, R.range(0, 3)); stone(SURF.block, 0.2).box(0, sz * 0.25, 0, sz * R.range(1, 1.5), sz * 0.6, sz, 0, 0.8); home();
      if (sz > 0.7) Z.circle(x, z, sz * 0.9, g - 1, g + sz * 0.85);
    }
    return id;
  };
  stump(0, 1, 'near'); stump(D.len, -1, 'far');

  // ---- what hangs under the fixed road: pier heads broken off below, and the arches that sprang from them
  home(Y);
  const slab = 0.7, f = w - 0.14;
  const span = 30, rise = A.spring - A.crown, rad = (span * span / 4 + rise * rise) / (2 * rise);
  /* the underside of the arch that springs between a head ending at `a` and the next beginning at a + span */
  const under = (a, s) => { const d = s - (a + span / 2); return -A.crown - rad + Math.sqrt(Math.max(0, rad * rad - d * d)); };
  const arch = (a, s0, s1, hv) => {
    const n = Math.max(2, Math.round((s1 - s0) / 1.1)), ff = hv - 0.14;
    for (let i = 0; i < n; i++) {
      const sa = s0 + (s1 - s0) * i / n, sb = s0 + (s1 - s0) * (i + 1) / n, ya = under(a, sa), yb = under(a, sb), ra = Math.min(-slab, ya + 0.7), rb = Math.min(-slab, yb + 0.7);
      stone(SURF.ruin, 0.16);
      M.quad([ff, ya, -sa], [ff, yb, -sb], [ff, -slab, -sb], [ff, -slab, -sa], 0.8, 0.8, 1, 1).quad([-ff, yb, -sb], [-ff, ya, -sa], [-ff, -slab, -sa], [-ff, -slab, -sb], 0.8, 0.8, 1, 1);
      M.ink(R.pick(DARK), SURF.ruin, 0.1).quad([-ff, ya, -sa], [-ff, yb, -sb], [ff, yb, -sb], [ff, ya, -sa], 0.95, 0.95, 0.95, 0.95);
      /* the ring of arch stones, proud of each face */
      M.ink(R.pick([0x9a9487, 0x8f897d, 0xa19b8d]), SURF.block, 0.16);
      M.quad([ff + 0.08, ya, -sa], [ff + 0.08, yb, -sb], [ff + 0.08, rb, -sb], [ff + 0.08, ra, -sa]).quad([-ff - 0.08, yb, -sb], [-ff - 0.08, ya, -sa], [-ff - 0.08, ra, -sa], [-ff - 0.08, rb, -sb]);
    }
    /* ribs across the soffit, proud of it, every third stone of the ring; and in the joint beside each, a thread of the
       light that holds the road where it was put: amber, a finger wide, barely there by day (SURF.gilt, the gate's own) */
    for (let i = 1; i < n; i += 3) {
      const sa = s0 + (s1 - s0) * i / n, sb = sa + 0.5, ya = under(a, sa), yb = under(a, sb);
      M.ink(R.pick([0xb8b2a2, 0xaea898, 0xc2bcab]), SURF.block, 0.12);
      M.quad([-ff - 0.1, ya - 0.24, -sa], [-ff - 0.1, yb - 0.24, -sb], [ff + 0.1, yb - 0.24, -sb], [ff + 0.1, ya - 0.24, -sa], 0.85, 0.85, 0.85, 0.85);
      M.quad([ff + 0.1, ya - 0.24, -sa], [ff + 0.1, ya, -sa], [-ff - 0.1, ya, -sa], [-ff - 0.1, ya - 0.24, -sa], 0.9, 1, 1, 0.9).quad([-ff - 0.1, yb - 0.24, -sb], [-ff - 0.1, yb, -sb], [ff + 0.1, yb, -sb], [ff + 0.1, yb - 0.24, -sb], 0.9, 1, 1, 0.9);
      for (const sd of [-1, 1]) M.quad([sd * (ff + 0.1), ya - 0.24, -sa], [sd * (ff + 0.1), yb - 0.24, -sb], [sd * (ff + 0.1), yb + 0.3, -sb], [sd * (ff + 0.1), ya + 0.3, -sa]).quad([sd * (ff + 0.1), yb - 0.24, -sb], [sd * (ff + 0.1), ya - 0.24, -sa], [sd * (ff + 0.1), ya + 0.3, -sa], [sd * (ff + 0.1), yb + 0.3, -sb]);
      M.ink(0xffc070, SURF.gilt, 0).quad([-ff, yb - 0.012, -sb - 0.01], [-ff, yb - 0.012, -sb - 0.024], [ff, yb - 0.012, -sb - 0.024], [ff, yb - 0.012, -sb - 0.01]);
    }
    /* a broken end where it stops short of the next pier: a ragged face, and stones left jutting */
    for (const [s, sg] of [[s0, -1], [s1, 1]]) {
      if (Math.abs(s - a) < 0.01 || Math.abs(s - a - span) < 0.01) continue;
      const y = under(a, s); stone(SURF.ruin, 0.2);
      if (sg > 0) M.quad([ff, y, -s], [-ff, y, -s], [-ff, -slab, -s], [ff, -slab, -s], 0.7, 0.7, 0.85, 0.85); else M.quad([-ff, y, -s], [ff, y, -s], [ff, -slab, -s], [-ff, -slab, -s], 0.7, 0.7, 0.85, 0.85);
      for (let k = 0; k < 7; k++) { const h = R.range(0.16, 0.4), d = R.range(0.15, 0.55); stone(SURF.block, 0.18); B(s + (sg > 0 ? 0 : -d), s + (sg > 0 ? d : 0), R.range(-ff + 0.5, ff - 0.5), R.range(0.3, 0.8), R.range(y + 0.1, -slab - 2 * h), R.range(y + 0.1, -slab - 2 * h) + 2 * h, 0.85); }
    }
  };
  /* a pier's head: the shaft as far as the springing, a band there, and below it the break: courses that narrow, each
     a little off the last, ending in a ragged tooth */
  const head = ([s0, s1, hang], hv) => {
    stone(SURF.ruin, 0.14); B(s0, s1, 0, hv - 0.14, -A.spring, -slab, 0.8, 1);
    M.ink(0x9a9487, SURF.ruin, 0.1); B(s0 - 0.14, s1 + 0.14, 0, hv, -A.spring - 0.16, -A.spring + 0.16, 0.9);
    let y = -A.spring, hs = (s1 - s0) / 2, hh = hv - 0.2, cs = (s0 + s1) / 2, cv = 0;
    while (y > -hang) {
      const t = Math.min(R.range(0.8, 1.7), y + hang + 0.3); hs *= R.range(0.74, 0.93); hh *= R.range(0.7, 0.92); cs += R.range(-0.35, 0.35); cv += R.range(-0.5, 0.5);
      stone(SURF.ruin, 0.2); B(cs - hs, cs + hs, cv, hh, y - t, y, 0.7, 1, R.range(-0.08, 0.08)); y -= t;
    }
    /* what grows where rain runs off the break */
    for (let k = 0; k < 5; k++) { const v = R.range(-hv, hv), s = R.range(s0, s1), l = R.range(0.8, 2.6); M.ink(R.pick([0x4f5f3a, 0x5a6a40, 0x465536]), SURF.plain, 0.1); M.cloth([v - 0.25, -A.spring - 0.1, -s], [v + 0.25, -A.spring - 0.1, -s], [v + 0.18, -A.spring - l, -s], [v - 0.18, -A.spring - l, -s], 0.5); }
    /* the light again, in the joint under the springing band, on all four sides */
    M.ink(0xffc070, SURF.gilt, 0); B(s0 - 0.16, s1 + 0.16, 0, hv + 0.02, -A.spring - 0.185, -A.spring - 0.17, 1, 3);
    /* roots and ivy let down from the break, long enough to be seen from the water */
    for (let k = 0; k < 9; k++) trail(R.range(s0, s1), R.range(-hv + 0.4, hv - 0.4), -A.spring - R.range(0.4, 3), R.range(2.5, 7.5), R.chance(0.55) ? ROOT : IVY);
    solid(s0, s1, 0, hv - 0.14, Y - A.spring, Y - slab);
  };
  /* something hanging from a place: two thin sheets crossed, so that it is seen from any side, swaying at its foot */
  function trail(s, v, y, len, cols, wd = 0.22) {
    M.ink(R.pick(cols), SURF.plain, 0.14); const e = wd * R.range(0.7, 1.3), dv = R.range(-0.5, 0.5), ds = R.range(-0.5, 0.5);
    M.cloth([v - e, y, -s], [v + e, y, -s], [v + e * 0.5 + dv, y - len, -s - ds], [v - e * 0.5 + dv, y - len, -s - ds], 0.7);
    M.cloth([v, y, -s - e], [v, y, -s + e], [v + dv, y - len, -s + e * 0.5 - ds], [v + dv, y - len, -s - e * 0.5 - ds], 0.7);
  }
  /* an end where the road broke: courses stepping back under it, stones hanging off the break, a few loose blocks
     adrift in the air beside it, which went no further than the road did (drawn only: they lie under the deck and off
     its line, where nobody leaps or glides), and the light in the break */
  function crumble(s, dir, hv) {
    for (let k = 0; k < 16; k++) {
      const out = R.range(0, 2.4) ** 1.3 * 0.75, v = R.range(-hv, hv), h = R.range(0.2, 0.55), l = R.range(0.3, 0.9), y = -R.range(0.25, 1.3 + (2.4 - out) * 1.6);
      stone(SURF.block, 0.18); B(Math.min(s + dir * out, s + dir * (out + l)), Math.max(s + dir * out, s + dir * (out + l)), v, R.range(0.35, 0.9), y - h, y + h, 0.85, 0, R.range(-0.25, 0.25));
    }
    for (let k = 0; k < 9; k++) {
      const side = R.chance(0.5) ? 1 : -1, sz = R.range(0.3, 1.0), e = new THREE.Euler(R.range(-0.9, 0.9), R.range(0, 6.28), R.range(-0.9, 0.9));
      const [x, z] = roadAt(s + dir * R.range(1.5, 10), side * (hv * R.range(0.75, 1.1) + R.range(1.2, 6)));
      M.m.makeRotationFromEuler(e).setPosition(x, Y - R.range(1.5, 9), z);
      stone(SURF.block, 0.2).box(0, 0, 0, sz * R.range(1, 1.7), sz * 0.7, sz * R.range(0.8, 1.2), 0, 0.82);
    }
    home(Y);
    M.ink(0xffc070, SURF.gilt, 0); B(s - 0.03, s + 0.03, 0, hv - 0.3, -slab - 0.035, -slab - 0.02, 1, 3);
    for (let k = 0; k < 7; k++) trail(s + dir * R.range(0, 0.6), R.range(-hv, hv), -R.range(0.3, 1.2), R.range(1.5, 5), R.chance(0.5) ? ROOT : IVY);
  }
  /* the deck: a bed of stone under the paving, proud of the faces below it */
  const deck = (s0, s1, hv) => { M.ink(0x8f897d, SURF.ruin, 0.1); B(s0, s1, 0, hv + 0.12, -slab, -0.1, 0.8); floor(s0, s1, 0, hv + 0.1, Y); solid(s0, s1, 0, hv + 0.1, Y - A.crown, Y - 0.02); };
  /* paving, in flags of uneven length, three abreast */
  const paving = (s0, s1, hv) => {
    for (const lane of [-1, 0, 1]) for (let s = s0; s < s1 - 0.05;) {
      const l = Math.min(R.range(1.3, 2.6), s1 - s); M.ink(R.pick(GREYS), SURF.slab, 0.12);
      B(s + 0.03, s + l - 0.03, lane * hv * 0.667, hv / 3 - 0.03, -0.1, R.range(-0.012, 0), 0.95); s += l;
    }
  };
  /* what is left of a parapet along one side between two places: lengths of low wall with gaps, each stopping a body */
  const parapet = (s0, s1, side, hv, whole = 0.7) => {
    for (let s = s0; s < s1 - 0.5;) {
      const l = Math.min(R.range(1.6, 4.2), s1 - s), h = R.range(0.55, 1.0);
      if (R() < whole) {
        stone(SURF.ruin, 0.14); B(s, s + l, side * (hv - 0.16), 0.24, 0, h, 0.9, 2);
        M.ink(R.pick([0x9a9487, 0xa19b8d]), SURF.block, 0.14); B(s + 0.04, s + l - 0.04, side * (hv - 0.16), 0.3, h, h + 0.14, 0.95);
        solid(s, s + l, side * (hv - 0.16), 0.26, Y, Y + h + 0.14);
      }
      s += l + R.range(0.05, 0.6);
    }
  };

  /* the landing: a pier's head and the half arch that still hangs off it */
  head(A.heads[0], w); arch(A.heads[0][1], A.heads[0][1], A.land[1], w); deck(A.land[0], A.land[1], w); paving(A.land[0], A.land[1], w);
  parapet(A.land[0] + 0.5, A.land[1] - 1, -1, w, 0.55); parapet(A.land[0] + 0.5, A.land[1] - 1, 1, w, 0.55);
  crumble(A.land[0], -1, w);
  for (const side of [-1, 1]) for (let s = A.land[0] + 1; s < A.land[1]; s += R.range(1.2, 3.4)) trail(s, side * (w + 0.16), R.range(-0.4, 0.1), R.range(1.2, 5.5), IVY, 0.4);
  /* the pasture: half an arch reaching back toward the run, a head, a whole arch, a head, and a stub beyond it */
  const F = A.field, fw = A.fhw;
  head(A.heads[1], fw); arch(A.heads[1][1], A.heads[1][1], A.heads[2][0], fw); head(A.heads[2], fw); arch(A.heads[2][1], A.heads[2][1], F[1], fw); arch(A.heads[1][0] - span, F[0], A.heads[1][0], fw);
  deck(F[0], F[1], fw);
  paving(F[0], F[0] + 5, fw);
  /* turf over the paving from a few metres in, its edge ragged, and hanging over the sides */
  const t0 = F[0] + 3.2, turfY = 0.0;
  for (let k = 0; k < 9; k++) { const v = -fw + (k + 0.5) * fw * 2 / 9, s = t0 + R.range(-2.2, 1.6); M.ink(R.pick(TURF), SURF.plaster, 0.06); B(s, t0 + 2.5, v, fw / 9 + 0.05, -0.05, turfY + 0.012, 0.95); }
  for (let s = t0 + 2; s < F[1]; s += 6.2) for (let k = 0; k < 3; k++) { M.ink(R.pick(TURF), SURF.plaster, 0.05); B(s, Math.min(F[1], s + 6.2) + 0.02, -fw + (k + 0.5) * fw * 2 / 3, fw / 3 + 0.02, -0.08, turfY + R.range(0.004, 0.02), 0.95); }
  for (const side of [-1, 1]) for (let s = t0; s < F[1] - 1;) {
    const l = R.range(0.8, 2.4), drop = R.range(0.5, 2.4); M.ink(R.pick([0x5f7a40, 0x566e3a, 0x6a8444]), SURF.plain, 0.12);
    M.cloth([side * (fw + 0.2), 0.02, -s], [side * (fw + 0.2), 0.02, -(s + l)], [side * (fw + 0.26), -drop, -(s + l * 0.8)], [side * (fw + 0.26), -drop * R.range(0.5, 1), -(s + l * 0.2)], 0.6);
    s += l + R.range(0.2, 2.2);
  }
  crumble(F[1], 1, fw);
  /* the field's turf lapping over the edge in sods, where the wall has gone or been overtopped, and ivy and roots under it */
  for (const side of [-1, 1]) for (let s = t0; s < F[1] - 1;) {
    const l = R.range(1.0, 3.2); M.ink(R.pick(TURF), SURF.plaster, 0.08); B(s, s + l, side * (fw + 0.3), 0.26, -R.range(0.5, 1.3), 0.04, 0.8);
    trail(s + l / 2, side * (fw + 0.5), -0.4, R.range(1.5, 6.5), R.chance(0.3) ? ROOT : IVY, 0.45);
    s += l + R.range(0.3, 2.6);
  }
  /* what breaks the green: old flags showing through, bare earth where the goats lie, and stones off the walls */
  for (let k = 0; k < 14; k++) { const s = R.range(t0 + 2, F[1] - 2), v = R.range(-fw + 1, fw - 1), l = R.range(0.5, 1.2); M.ink(R.pick(GREYS), SURF.slab, 0.12); B(s - l, s + l, v, R.range(0.4, 0.9), 0, 0.03, 0.95, 2, R.range(-0.15, 0.15)); }
  for (let k = 0; k < 9; k++) { const s = R.range(t0 + 3, F[1] - 3), v = R.range(-fw + 1.6, fw - 1.6), l = R.range(0.7, 1.6); M.ink(R.pick([0x7a6a4c, 0x6f6044, 0x85744f]), SURF.plaster, 0.1); B(s - l, s + l, v, l * R.range(0.5, 0.9), 0, 0.026, 1, 2, R.range(0, 3)); }
  for (let k = 0; k < 12; k++) { const s = R.range(t0, F[1] - 1), v = (R.chance(0.5) ? 1 : -1) * R.range(fw - 1.8, fw - 0.7), z = R.range(0.12, 0.3); stone(SURF.block, 0.2); B(s - z, s + z, v, z * R.range(0.8, 1.4), 0, z * 1.1, 0.85, 2, R.range(0, 3)); }
  /* the grass the goats have left: tufts of two crossed blades, thick along the walls and thin in the open */
  for (let k = 0; k < 620; k++) {
    const edge = k % 3 === 0, s = R.range(t0 + 0.5, F[1] - 0.4), v = edge ? (R.chance(0.5) ? 1 : -1) * (fw - 0.5 - R.range(0, 1.5) ** 2) : R.range(-fw + 0.6, fw - 0.6), h = R.range(0.07, 0.16) * (edge ? 2 : 1), a0 = R.range(0, 3.14), lean = R.range(-0.05, 0.05);
    M.ink(R.pick([0x9cbc62, 0xa8c46a, 0x8fb058, 0xb4c878]), SURF.plaster, 0.12);
    for (let j = 0; j < 2; j++) { const a = a0 + j * 1.6, cx = Math.cos(a) * 0.05, cz = Math.sin(a) * 0.05, A0 = [v - cx, 0.012, -s - cz], A1 = [v + cx, 0.012, -s + cz], T = [v + lean, h, -s + lean]; M.tri(A0, A1, T, 0.8, 0.8, 1).tri(A1, A0, T, 0.8, 0.8, 1); }
  }
  /* a few small flowers and thistles, which goats leave */
  for (let k = 0; k < 30; k++) { const s = R.range(t0 + 1, F[1] - 1), v = R.range(-fw + 0.8, fw - 0.8), h = R.range(0.14, 0.34); M.ink(0x4f6436, SURF.plaster, 0.1); B(s - 0.007, s + 0.007, v, 0.007, 0, h, 0.9); M.ink(R.pick([0xd9c24a, 0xd9c24a, 0x9a6aa8, 0xe8e2d0]), SURF.plaster, 0.08); B(s - 0.028, s + 0.028, v, 0.028, h, h + 0.035, 1); }
  parapet(F[0] + 1, F[1] - 0.6, -1, fw, 0.86); parapet(F[0] + 1, F[1] - 0.6, 1, fw, 0.86);
  /* and across the far end, with a gap at its middle: the way off, for one who can glide */
  parapetAcross(F[1] - 0.3, -fw + 0.3, -1.6); parapetAcross(F[1] - 0.3, 1.9, fw - 0.3);
  function parapetAcross(s, v0, v1) { const h = R.range(0.6, 0.9); stone(SURF.ruin, 0.14); B(s - 0.24, s + 0.24, (v0 + v1) / 2, (v1 - v0) / 2, 0, h, 0.9, 2); M.ink(0x9a9487, SURF.block, 0.14); B(s - 0.3, s + 0.3, (v0 + v1) / 2, (v1 - v0) / 2 - 0.04, h, h + 0.14, 0.95); solid(s - 0.26, s + 0.26, (v0 + v1) / 2, (v1 - v0) / 2, Y, Y + h + 0.14); }

  /* the shelter: two walls of a toll keeper's hut, its corner standing, a lintel fallen; goats lie in its lee */
  const hut = { s: F[0] + 12, v: 3.9 }, keep = [];
  { const [s, v] = [hut.s, hut.v];
    stone(SURF.ruin, 0.16); B(s - 2.2, s + 2.2, v + 2.0, 0.3, 0, 1.9, 0.85, 2); solid(s - 2.2, s + 2.2, v + 2.0, 0.3, Y, Y + 1.9);
    stone(SURF.ruin, 0.16); B(s - 2.2, s - 1.6, v + 0.3, 1.7, 0, 1.4, 0.85, 2); solid(s - 2.2, s - 1.6, v + 0.3, 1.7, Y, Y + 1.4);
    stone(SURF.block, 0.16); B(s - 2.25, s - 1.55, v + 1.7, 0.34, 1.4, 2.5, 0.9); stone(SURF.block, 0.16); B(s + 1.6, s + 2.2, v + 2.0, 0.3, 1.9, 2.3, 0.9);
    stone(SURF.block, 0.18); B(s - 0.9, s + 0.9, v - 0.6, 0.22, 0, 0.26, 0.9, 2, 0.5);
    keep.push([s, v + 1.2, 3.2]); }
  /* the trough: a stone box with rain in it */
  { const s = F[0] + 27, v = -fw + 1.3;
    stone(SURF.block, 0.14); B(s - 1.0, s + 1.0, v, 0.42, 0, 0.5, 0.85, 2); M.ink(0x3c4a4a, SURF.pane, 0.05); B(s - 0.86, s + 0.86, v, 0.3, 0.42, 0.47, 1);
    solid(s - 1.0, s + 1.0, v, 0.42, Y, Y + 0.5); keep.push([s, v, 1.7]); }
  /* the hoist the goats came up by, on the side that looks at the hamlet: two posts, a beam out over the edge with a
     wheel at its end, and the rope hanging a few metres to where it parted */
  { const s = F[0] + 19, v = fw - 0.5;
    M.ink(WOOD, SURF.wood, 0.14); B(s - 0.09, s + 0.09, v - 0.1, 0.09, 0, 3.1, 0.8); B(s + 1.5, s + 1.68, v - 0.1, 0.09, 0, 3.1, 0.8);
    M.ink(WOODD, SURF.wood, 0.14); B(s - 0.2, s + 1.8, v - 0.1, 0.08, 2.95, 3.12, 0.9);
    M.ink(WOOD, SURF.wood, 0.14); B(s + 0.72, s + 0.9, v + 0.9, 1.9, 3.12, 3.28, 0.9);                     /* the beam, out over the bay */
    M.ink(WOODD, SURF.wood, 0.1); B(s + 0.6, s + 1.02, v + 2.6, 0.05, 2.74, 3.14, 0.9);                    /* the wheel */
    M.ink(WOOD, SURF.wood, 0.14); B(s + 0.3, s + 1.3, v - 1.0, 0.07, 0.5, 0.64, 0.9); B(s + 0.74, s + 0.88, v - 1.0, 0.3, 0, 0.6, 0.85);   /* the windlass, inboard */
    M.ink(ROPE, SURF.plain, 0.1); M.cloth([v + 2.6, 2.76, -(s + 0.78)], [v + 2.6, 2.76, -(s + 0.84)], [v + 2.62, -4.4, -(s + 0.84)], [v + 2.62, -4.6, -(s + 0.78)], 0.5);
    M.cloth([v + 2.6, 2.9, -(s + 0.81)], [v - 1.0, 0.62, -(s + 0.81)], [v - 1.0, 0.57, -(s + 0.81)], [v + 2.6, 2.85, -(s + 0.81)], 0.05);
    for (const ss of [s, s + 1.59]) Z.circle(...roadAt(ss, v - 0.1), 0.16, Y, Y + 3.1);
    keep.push([s + 0.8, v - 0.6, 1.6]); }

  /* the milestone: a standing stone a little taller than a goat, leaning, round-headed, its face to one who comes up
     the road; lichen on its weather side. The glide's stone (`touch`) */
  const ms = { s: A.stone, v: 0.6 }, [mx, mz] = roadAt(ms.s, ms.v);
  { M.at(mx, Y, mz, yaw + 0.12);
    M.ink(0xa39c8c, SURF.block, 0.1).box(0, 0.62, 0, 0.3, 0.62, 0.17, 0, 0.82, 2).box(0, 1.3, 0, 0.26, 0.07, 0.16, 0, 0.95, 2).box(0, 1.41, 0, 0.17, 0.045, 0.14, 0, 0.97, 2);
    /* the carved face, toward the stump (+z in its own frame), and a worn band cut round it */
    M.ink(0x8a8272, SURF.carved, 0.06).box(0, 0.86, 0.172, 0.2, 0.3, 0.006, 0, 0.95, 3);
    M.ink(0x7a7366, SURF.block, 0.08).box(0, 0.42, 0, 0.31, 0.03, 0.18, 0, 1, 3);
    for (let k = 0; k < 9; k++) M.ink(R.pick([0xb8b27a, 0x9aa070, 0xc4be8a]), SURF.plain, 0.1).box(R.range(-0.24, 0.24), R.range(0.2, 1.25), -0.172, R.range(0.03, 0.08), R.range(0.03, 0.08), 0.004, 0, 1, 3);
    /* the grass worn bare about its foot, where the goats stand to scratch */
    M.ink(0x7a6a4c, SURF.plain, 0.1).box(0.2, 0.024, 0.1, 0.8, 0.004, 0.65, 0.3, 1, 2);
    Z.circle(mx, mz, 0.36, Y, Y + 1.45); home(Y); keep.push([ms.s, ms.v, 1.1]); }
  out.spots.push({ id: 'milestone', x: mx, z: mz, y: Y, r: 2.0, label: 'Touch the milestone', act: 'milestone' });

  // ---- what is left of the piers along the old line, under the water: drawn only, and deep enough to sail over
  home(0);
  for (let s = A.heads[0][0] + 3; s < D.len - 12; s += 36) {
    const bed = H(s + 3, 0); if (bed > -4) continue;
    let y = Math.min(-1.9, bed + R.range(3.5, 7)), hs = 3.2, hv = w + 0.4, cs = s + 3, cv = 0;
    for (let k = 0; k < 3 && y > bed; k++) { const t = R.range(1.4, 2.6); M.ink(R.pick(DARK), SURF.ruin, 0.2); B(cs - hs, cs + hs, cv, hv, Math.max(bed - 0.5, y - t), y, 0.6, 2, R.range(-0.1, 0.1)); y -= t; hs += R.range(0.3, 0.9); hv += R.range(0.3, 0.8); cs += R.range(-0.4, 0.4); cv += R.range(-0.5, 0.5); }
  }
  const mesh = M.mesh('oldroad'); scene.add(mesh);

  // ---- the run: thirteen slabs in a mesh of their own, moved by the stones' rule
  const MS = new Mesher(3422), piers = [], Rn = A.run;
  for (let i = 0; i < Rn.n; i++) {
    const s0 = Rn.from + i * Rn.pitch, sc = s0 + Rn.pitch / 2, hl = Rn.pitch / 2 - 0.12, [x, z] = roadAt(sc, 0), top = Y, tw = R.range(-0.012, 0.012), v0 = MS.p.length / 3;
    MS.at(x, top, z, yaw + tw);
    MS.ink(R.pick(GREYS), SURF.block, 0.12).box(0, -0.5, 0, w + 0.1, 0.4, hl, 0, 0.95);
    /* its paving: flags three abreast */
    for (const lane of [-1, 0, 1]) for (let q = -hl; q < hl - 0.05;) { const l = Math.min(R.range(1.2, 2.5), hl - q); MS.ink(R.pick(GREYS), SURF.slab, 0.12).box(lane * w * 0.667, -0.05, q + l / 2, w / 3 - 0.03, 0.05 + R.range(-0.006, 0), l / 2 - 0.03, 0, 0.95); q += l; }
    /* what clings under it: a few stones of the arch that was, and a rag of growth */
    for (let k = 0; k < 4; k++) { const sz = R.range(0.3, 0.75); MS.ink(R.pick(DARK), SURF.block, 0.2).box(R.range(-w + 0.8, w - 0.8), -0.9 - sz * 0.5, R.range(-hl + 0.6, hl - 0.6), sz * R.range(1, 1.6), sz * 0.6, sz, R.range(0, 3), 0.75); }
    /* the light in the joint at each end of it, on its underside: it goes down with the slab */
    for (const e of [-1, 1]) MS.ink(0xffc070, SURF.gilt, 0).box(0, -0.905, e * (hl - 0.05), w - 0.2, 0.012, 0.007, 0, 1);
    /* a kerb at each side, low enough to step over */
    for (const sd of [-1, 1]) if (R.chance(0.6)) MS.ink(R.pick(GREYS), SURF.block, 0.16).box(sd * (w - 0.1), 0.1, R.range(-0.6, 0.6), 0.2, 0.1, R.range(0.6, 1.4), 0, 0.9, 2);
    const v1 = MS.p.length / 3, fl = Z.floor(x, z, w + 0.1, Rn.pitch / 2, yaw, top), so = Z.box(x, z, w + 0.1, hl, yaw, top - 0.9, top - 0.02);
    piers.push({ i, x, z, s: sc, top, water: 0, at: { x, y: 0, z }, v0, v1, floor: fl, solid: so, thick: 0.88, r: 5.2 });
  }
  const slabs = MS.mesh('oldroad:run'); slabs.frustumCulled = false; scene.add(slabs);
  const run = new Stones(slabs, piers, RULE);

  const herd = new Herd(scene, { s0: t0 + 2.5, s1: F[1] - 1.4, hv: fw - 1.3 }, keep, { s: ms.s - 0.15, v: ms.v - 0.62, yaw: 0 });
  /* in the vale's own group, so that they are hidden with it */
  const watchers = new Watchers(scene);
  return {
    mesh, slabs, run, herd, watchers, top: Y, stone: { x: mx, z: mz },
    /* each frame (main.js): the slabs by the clock, the goats and the two on the shore */
    update(t, dt, p, moving, fx, hour) {
      run.update(t, moving ? p : null, fx);
      const c = Math.cos(yaw), sn = Math.sin(yaw), dx = p.pos.x - A.x, dz = p.pos.z - A.z, pl = { s: -(dx * sn + dz * c), v: dx * c - dz * sn };
      const far = Math.hypot(p.pos.x - mx, p.pos.z - mz);
      if (far < GOATS.near) herd.update(dt, t, Math.abs(p.pos.y - Y) < 3 ? pl : null);
      watchers.update(dt, hour, p);
    },
  };
}
