/* The Mark, piece 19: the far shore: the landing, its halls, the old watch tower (Session 4017). What a piece is and what its row may hold: the head of world/mark-parts.js. Its ground: s 100 to 560, w 78 to 200.
     It is the shore across from the city. A cove with a jetty and a few halls, where old ships are hauled out and broken; a stair of timber hung on the cliff; a walk along the cliff's edge under the ships' carved heads,
   which nobody burns; and at its end the old watch tower, whose fire is fed with the rest of them. It is climbed for what is seen from the top (the whole city, over the water), for a chest, and for the air: what goes up from the fire
   carries a glider, and from over it one comes down in the city without going by the harbour.
     The tower is mark-landing-tower.js; the landing, the stair and the walk mark-landing-shore.js; the ships' heads and the ship being broken mark-landing-prows.js; the fire and its keeper mark-landing-live.js. The four halls
   above the landing are mark-landing-halls.js (Session 4032), of the house kit. Names are drafts */
import { G } from '../game/ctx.js';
import { smooth, lerp } from '../core/util.js';
import * as P from './mark-plan.js';
import { mapMark } from './mapmarks.js';
import { shelter } from './shelter.js';
import { C, S, Build, pol } from './mark-landing-kit.js';
import { buildTower, towerAt, TOWER, CHEST, NIGHT, DAY, HEARTH, LAMP, lights } from './mark-landing-tower.js';
import { buildLanding, buildWalk, cliffStair, FIRE, HULK, WALK, UPPER } from './mark-landing-shore.js';
import { planks, BEASTS } from './mark-landing-prows.js';
import { halls, shelf, WAYS } from './mark-landing-halls.js';
import { watchFire, Keeper } from './mark-landing-live.js';
import * as Land from './land.js';

const T = TOWER, AT = P.on(T.s, T.w), HK = P.on(HULK.s, HULK.w), box = (c, r) => [c[0] - r, c[0] + r, c[1] - r, c[1] + r];
/* level ground under the tower, which is not carried out over the cliff, and under the ship on the shore */
const pad = (x, z, h) => { const d = Math.hypot(x - AT[0], z - AT[1]); if (d > 20) return h; const w = P.off(x, z)[1]; return lerp(h, T.y - 0.05, smooth(20, 10.5, d) * smooth(90.5, 94.5, w)); }, yard = (x, z, h) => { const d = Math.hypot(x - HK[0], z - HK[1]); return d > 17 ? h : lerp(h, HULK.y, smooth(17, 9, d)); };
const pts = (L) => L.map(([s, w]) => { const p = P.on(s, w); return { x: p[0], z: p[1] }; });
/* the warm air over the fire: it begins at the basket's lip. `room`: what is seen of it is the fire's own, and not the whirl of a wind's column */
export const AIR = { id: 'mark-watchfire', zone: 'mark', region: 'mark', x: AT[0], z: AT[1], r: 9, tall: 52, base: T.y + T.top, room: true, rise: 7 };
mapMark('mark', 'The watch fire', Math.round(AT[0]), Math.round(AT[1]), 'tower', { side: 'e', small: true, at: 'at the watch fire', near: 40 });
{ const p = P.on(424, 100); mapMark('mark', 'The far landing', Math.round(p[0]), Math.round(p[1]), 'town', { side: 'e', small: true, at: 'at the far landing', near: 50 }); }

/* what is in the tower's rooms */
function furnish(M, R) {
  const at = (a, r, y, turn = 0) => { M.mid(T.s, T.w, T.y); const p = towerAt(M, a, r, y); M.at(p[0], p[1], p[2], P.YAW - a * Math.PI / 180 + turn); };   /* own x is out from the middle */
  const glim = lights(M); M.lit = glim.room;
  /* the hearth, and a pot on it */
  at(HEARTH[0], HEARTH[1], 0.03); M.ink(C.dark, S.loose); for (const [x, z, hx, hz] of [[0.62, 0, 0.2, 0.95], [0, -0.8, 0.62, 0.2], [0, 0.8, 0.62, 0.2], [-0.62, 0, 0.18, 0.9]]) M.box(x, 0.18, z, hx, 0.2, hz); M.hard(0, 0.25, 0, 0.8, 0.3, 1); M.ink(0xff8a2a, S.ember, 0.2).box(0, 0.12, 0, 0.46, 0.1, 0.62); for (const z of [-0.3, 0.1, 0.35]) M.ink(C.char, S.wood).beam([-0.4, 0.26, z], [0.4, 0.34, z * 0.4], 0.13); M.ink(C.iron, 0).beam([0.9, 1.35, 0], [0, 1.35, 0], 0.06).beam([0, 1.35, 0], [0, 0.95, 0], 0.03).drum(0, 0.62, 0, 0.2, 0.26, 0.32, 9);
  /* a cot under the stair, with a bear's skin on it */
  at(232, 4.9, 0.03, Math.PI / 2); M.ink(C.log2, S.wood).box(0, 0.3, 0, 1.05, 0.1, 0.48).hard(0, 0.25, 0, 1.05, 0.3, 0.48); for (const x of [-1, 1]) M.box(x, 0.35, 0, 0.06, 0.38, 0.5); M.ink(0xcfc8bb, S.cloth, 0.1).box(0.1, 0.46, 0, 0.88, 0.07, 0.47).ink(C.hide, S.cloth).box(-0.78, 0.5, 0, 0.18, 0.09, 0.36);
  at(262, 4.4, 0.03); M.ink(C.plank, S.wood).box(0, 0.72, 0, 0.42, 0.05, 0.7).hard(0, 0.4, 0, 0.42, 0.4, 0.7); for (const x of [-0.34, 0.34]) for (const z of [-0.6, 0.6]) M.box(x, 0.34, z, 0.05, 0.34, 0.05); M.ink(C.stone, 0).drum(0.05, 0.77, 0.3, 0.09, 0.11, 0.16, 8).ink(C.ochre, 0).drum(-0.1, 0.77, -0.25, 0.14, 0.16, 0.06, 9); M.ink(C.log2, S.wood).drum(-0.95, 0, 0.1, 0.2, 0.22, 0.42, 8); M.post(-0.95, 0.1, 0.22, 0, 0.42);
  /* what is to be burned: ships' planks, cut to a length that goes up the stair */
  at(158, 4.7, 0.03, Math.PI / 2); planks(M, R, 1.35, 0.7, 9); at(192, 4.9, 0.03, Math.PI / 2); planks(M, R, 1.2, 0.5, 6);
  /* and a head that has just come up from the shore, laid by */
  at(288, 4.7, 0.05, 2.2); { const m = M.m.clone(); M.m.multiply(new THREE.Matrix4().makeRotationZ(-0.2).scale(new THREE.Vector3(0.52, 0.52, 0.52))); BEASTS.bird(M, R, 0x574636, 0x8d6428); M.m.copy(m); M.post(0.2, 0, 0.35, 0, 1.6); }
  M.lit = null;
  /* the first floor: what fell, and the snow that comes in after it */
  at(75, 3.9, T.one); for (let i = 0; i < 16; i++) { const q = 0.2 + R() * 0.24, x = R.range(-1, 1), z = R.range(-1.6, 1.6); M.ink(R.pick([C.stone, C.dark, C.slab]), S.loose, 0.1).box(x, q * 0.7 + (Math.abs(x) + Math.abs(z) < 1 ? 0.3 : 0), z, q * 1.4, q, q, R() * 3); } M.hard(0, 0.4, 0, 1.2, 0.5, 1.7);
  M.mid(T.s, T.w, T.y); { const deep = (a, r) => { const e = Math.max(0, 1 - Math.abs(a - 183) / 24) * Math.max(0, (r - 3.1 + 0.7 * Math.sin(a * 0.31)) / 2.6); return e > 0 ? 0.52 * e ** 0.8 : -0.03; }; M.ink(C.snow, 0, 0); for (let a = 158; a < 208; a += 2.5) for (let r = 2.5; r < 5.75; r += 0.41) { if (a > 183.5 && r > 3.2 || deep(a, r) + deep(a + 2.5, r + 0.41) < 0) continue; const q = (u, v) => pol(u, v, T.one + deep(u, v)); M.face([q(a, r), q(a + 2.5, r), q(a + 2.5, r + 0.41), q(a, r + 0.41)], [0, 1, 0]); } }
  /* the store: more planks, rolled sails, a barrel or two of oil */
  M.lit = glim.store; at(262, 3.9, T.two, Math.PI / 2); planks(M, R, 1.5, 0.75, 7); at(222, 4.4, T.two, Math.PI / 2); for (const [y, z, h] of [[0.24, -0.3, C.red], [0.24, 0.22, C.sail], [0.62, -0.04, C.bone]]) M.ink(h, S.cloth).log(0, y, z, 0.24, 1.3, 9); M.hard(0, 0.4, 0, 1.3, 0.42, 0.55);
  for (const [a, r] of [[112, 4.5], [98, 4.6], [126, 4.7]]) { at(a, r, T.two); M.ink(C.log2, S.wood).drum(0, 0, 0, 0.3, 0.36, 0.45, 10).drum(0, 0.45, 0, 0.36, 0.3, 0.45, 10); M.ink(C.iron, 0).drum(0, 0.2, 0, 0.345, 0.35, 0.06, 10, false).drum(0, 0.64, 0, 0.35, 0.345, 0.06, 10, false); M.post(0, 0, 0.36, 0, 0.9); }
  at(LAMP[0], LAMP[1], LAMP[2]); M.ink(C.iron, 0).beam([0, 0.3, 0], [0, 4.1, 0], 0.03).drum(0, 0.22, 0, 0.17, 0.05, 0.1, 6).drum(0, -0.24, 0, 0.12, 0.15, 0.05, 6); M.ink(0xffb050, S.ember, 0).drum(0, -0.19, 0, 0.09, 0.09, 0.38, 6); M.lit = null;
  /* its head: wood for the night, the crane that brings it up, and one old head left looking out to sea */
  at(310, 4.35, T.top, Math.PI / 2); planks(M, R, 1.1, 0.5, 6); M.mid(T.s, T.w, T.y);
  { const y = T.top, a = 92, p = pol(a, 4.5, y), q = pol(a, 10.6, y + 3.7), b = pol(a, 3.3, y + 3.1); M.ink(C.log2, S.wood).beam(p, [p[0], y + 3.3, p[2]], 0.26); M.beam(b, q, 0.2, 0.26); M.beam([p[0], y + 1.4, p[2]], pol(a, 7.2, y + 3.4), 0.15); M.post(p[0], p[2], 0.2, y, y + 3); M.ink(C.iron, 0).drum(q[0], q[1] - 0.45, q[2], 0.16, 0.16, 0.3, 8); M.ink(C.rope, 0).beam([q[0], q[1] - 0.4, q[2]], [q[0], y - 6.3, q[2]], 0.05); for (let i = 0; i < 6; i++) { const z = q[2] + (i % 3 - 1) * 0.28, h = y - 6.5 - (i > 2 ? 0.14 : 0); M.ink(R.pick([C.plank2, C.log2]), S.wood, 0.1).beam([q[0] - 1.6 + R() * 0.3, h, z], [q[0] + 1.6 - R() * 0.3, h + 0.08, z], 0.24, 0.1); } M.ink(C.rope, 0).box(q[0], y - 6.56, q[2], 0.05, 0.2, 0.48); }
  { const p = pol(180, 5.75, T.top + 0.9); M.mid(T.s, T.w, T.y); const w = M.world(...p); M.at(w[0], w[1] - 0.2, w[2], P.YAW + Math.PI); const m = M.m.clone(); M.m.multiply(new THREE.Matrix4().makeScale(0.72, 0.72, 0.72)); BEASTS.dragon(M, R, 0x3d3128, 0x7e2a20); M.m.copy(m); M.post(0, 0, 0.3, 0, 2.6); }
}
const shadows = (m) => { m.castShadow = m.receiveShadow = true; m.updateMatrixWorld(true); return m; };
let keeper = null;
const TO = (a, b) => { const [x, z] = P.on(...a), [u, v] = P.on(...b); return [Math.round(x * 100) / 100, Math.round(z * 100) / 100, Math.atan2(-(u - x), -(v - z))]; };
const tow = (a, r) => [T.s + Math.cos(a * Math.PI / 180) * r, T.w - Math.sin(a * Math.PI / 180) * r];

export const LANDING = {
  id: 'landing', order: 19, replaces: ['landing'],
  land: [{ box: box(AT, 21), y: pad }, { box: box(HK, 18), y: yard }, { box: box(P.on(421, 155), 62), y: shelf }],
  clear: [{ x: AT[0], z: AT[1], r: 17 }, { x: HK[0], z: HK[1], r: 11 }, ...[...WALK, ...UPPER].flatMap((q, i, L) => { const b = L[i + 1]; if (!b || i === WALK.length - 1) return []; return [0, 0.25, 0.5, 0.75].map((t) => { const p = P.on(lerp(q[0], b[0], t), lerp(q[1], b[1], t)); return { x: p[0], z: p[1], r: 6.5 }; }); }), ...[[424, 104, 24], [402, 112, 12], [401, 132, 14], [448, 127, 13], [449.5, 152, 14.5], [392, 151, 13.5], ...WAYS.flatMap((L) => L.map(([s, w]) => [s, w, 7]))].map(([s, w, r]) => { const p = P.on(s, w); return { x: p[0], z: p[1], r }; })],
  paint(T_) { for (const L of [WALK, UPPER]) { T_.stroke(pts(L), 4.6, '#500000', 1.6); T_.stroke(pts(L), 2, '#800000', 0.6); } for (const L of WAYS) { T_.stroke(pts(L), 4, '#580000', 1.4); T_.stroke(pts(L), 1.8, '#800000', 0.6); } for (const [s, w, r] of [[409.5, 131.5, 5], [440.5, 126.5, 5], [449, 143.6, 4], [398.5, 150, 4]]) { const p = P.on(s, w); T_.disc(p[0], p[1], r, '#780000', 2.4); } T_.disc(AT[0], AT[1], 12, '#600000', 3); T_.disc(HK[0], HK[1], 10, '#780000', 3); },
  lifts: [AIR],
  names: [[Math.round(AT[0]), Math.round(AT[1]), 40, 'The Watch Fire'], (([x, z]) => [Math.round(x), Math.round(z), 46, 'The Far Landing'])(P.on(424, 108))],
  *build(g, zone) {
    const { M, R } = buildTower(zone); furnish(M, R); yield; g.add(shadows(yield* M.meshSteps('mark:landing:tower'))); yield;
    const steps = new Build(40173, zone), shore = buildLanding(zone, steps); yield; cliffStair(shore, steps); g.add(shadows(yield* shore.meshSteps('mark:landing:shore')), shadows(yield* steps.meshSteps('mark:landing:stair'))); yield;
    g.add(shadows(yield* buildWalk(zone).meshSteps('mark:landing:heads'))); yield; const stuff = new Build(40321, zone), made = yield* halls(g, zone, stuff); yield; g.add(shadows(yield* stuff.meshSteps('mark:landing:yards'))); yield;
    const by = (a, r, y) => { const p = pol(a, r, y), c = Math.cos(P.YAW), s = Math.sin(P.YAW); return [AT[0] + p[0] * c + p[2] * s, T.y + p[1], AT[1] - p[0] * s + p[2] * c]; }, top = by(0, 0, T.fire), h = by(...HEARTH, 0.5), f = P.on(...FIRE), fy = Land.heightAt(...f) + 0.35;
    watchFire(g, ...top);
    const roof = (id, hx, y0, y1, open) => shelter({ id: 'mark:landing:' + id, zone: 'mark', kind: 'wood', x: AT[0], z: AT[1], yaw: P.YAW, hx, hz: hx, top: T.y + y1, floor: T.y + y0, open }); roof('room', 4.6, -1, T.one - 0.2); roof('broken', 4.4, T.one - 0.5, T.two - 0.2, true); roof('store', 4.1, T.two - 0.5, T.top - 0.4);
    if (!keeper) { const spot = (q, to) => { const p = by(...q), t = by(...to); return { x: p[0], y: p[1], z: p[2], yaw: Math.atan2(-(t[0] - p[0]), -(t[2] - p[2])) }; }; keeper = new Keeper(zone, spot(NIGHT, [0, 0, 0]), spot(DAY, [...HEARTH, 0])); G.actors.push(keeper); }
    const c = by(...CHEST);
    return { ...made, fires: [...(made.fires || []), { x: top[0], y: top[1], z: top[2], r: 1.9 }, { x: h[0], y: h[1], z: h[2], r: 0.7 }, { x: f[0], y: fy, z: f[1], r: 1 }], smokes: [...(made.smokes || []), { x: top[0], y: top[1] + 4.5, z: top[2], k: 1.6, dark: 0.7, tall: 46, wide: 6 }, { x: f[0], y: fy + 1, z: f[1], k: 0.7 }], chests: [{ id: 'mark:landing:watch', x: c[0], y: c[1], z: c[2], yaw: Math.atan2(c[0] - AT[0], c[2] - AT[1]), reach: 2 }] };
  },
  views: [{ jump: 'mark-watch-top', name: 'The Mark: the city from the watch tower' }],
  jumps(kit) {
    const get = () => kit.glider(200), air = () => { kit.glider(200); kit.S.c.glide = true; };
    return {
      'mark-watch': { name: 'The Mark: the old watch tower', what: 'on the cliff across the water from the city, at the door of an old tower with a great fire on its head. The carved heads of old ships stand along the cliff behind you. The way up goes in, out round the outside and in again', hour: 15.2, zone: 'mark', say: 'Climb it. The stair begins inside.', at: TO([159, 103], [T.s, T.w]), pitch: -0.2, setup: get },
      'mark-watch-top': { name: 'The Mark: the city from the watch tower', what: 'at the head of the same tower, by its fire, with the whole city across the water. The air over the fire carries a glider: jump into it and hold. The glide is yours', hour: 10.2, zone: 'mark', say: 'Jump by the fire and hold jump: it carries you up. Glide over to the city.', at: TO(tow(50, 3.9), [320, -230]), y: T.y + T.top + 0.02, pitch: 0.02, setup: air },
      'mark-watch-night': { name: 'The Mark: the watch fire by night', what: 'at the foot of the same tower after dark, with its fire going. Whoever keeps it is at the top', hour: 21.4, zone: 'mark', say: 'The keeper is at the top.', at: TO([172, 101.4], [T.s, T.w]), pitch: -0.16, setup: get },
      'mark-halls': { name: 'The Mark: where the ship breakers live', what: 'on the way up from the same landing, before a long hall with the stems of an old ship at its door. A smithy with a lit forge is across the road, a second hall is above it and a house stands behind this one', hour: 15, zone: 'mark', say: 'The smithy across the road is warm.', at: TO([414.8, 142.4], [407, 131]), pitch: -0.08, setup: get },
      'mark-landing': { name: 'The Mark: the far landing', what: 'on the jetty across the water from the city, where old ships are hauled out and broken up. A wooden stair goes up the cliff on the left, to the tower with the fire', hour: 11, zone: 'mark', say: 'Go up the stair on the cliff, and along to the tower.', at: TO([424, 70], [420, 110]), y: 2.37, pitch: -0.1, setup: get },
    };
  },
};
