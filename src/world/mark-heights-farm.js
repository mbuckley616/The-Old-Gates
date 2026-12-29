/* The farm on its ledge (Session 4013; docs/regions/the-mark.md, section 5): a level place ninety metres up the loch's south cliff, walled in by rock, that only rising air goes to. Somebody lives there
   alone with three sheep and some hens. The wood for the hearth comes up the cliff on a hoist, and its last load hangs halfway: the windlass wants two. So the hearth is out. Wind the load up, and light it.
   Whoever lives there has no name and no line (nobody has written either): what is wrong is seen in what they do. The hearth, once lit, burns for good, and they are found beside it by night.
   What is kept: two flags of the world, `mark:heights:wood` and `mark:heights:hearth` */
import { G, say } from '../game/ctx.js';
import { flag, setFlag } from '../game/state.js';
import { clamp, damp, lerp, rng, smooth } from '../core/util.js';
import { REST } from './ironhaven-roomfolk-poses.js';
import * as Land from './land.js';
import { Mesher, SURF, kitMaterial } from './kit.js';
import { Zones } from './collide.js';
import { shelter } from './shelter.js';
import { gloomVolume } from '../render/gloom.js';
import { Wayfarer } from './roadside-person.js';
import { bred } from './markmen.js';
import { A, FARM } from './mark-heights-plan.js';
import { ICE, ROCK, SNOW, WOOD, spike } from './mark-heights-kit.js';

const at = (X, D) => FARM.at(X, D), Y = A.y, PI = Math.PI, WOODUP = 'mark:heights:wood', LIT = 'mark:heights:hearth';
/* the house: its middle, half its length and depth over the walls, the walls' thickness and height, the door's place; and the hearth. The hoist: its post, how far out its arm goes, how far down the load hung */
const B = { X: -6, D: 6.6, hx: 6.4, hd: 3, wall: 0.8, high: 2.05, rise: 2.7, door: -3.4, dw: 0.75 }, HEARTH = { X: -8, D: 6.4 }, HOIST = { X: 9, D: -9.4, out: -15.2, top: 3.3, hung: 8.5, secs: 4.2 }, SEAT = { X: -9.6, D: 6.4 };
export const at_ = at;
const work = { wind: -1, k: 0 };
let who = null, load = null, rope = null, crank = null, fire = null, smoke = null, was = null, lay = null;

export function* build(g, zone, out) {
  const yaw = FARM.yaw, R = rng('mark:farm:built'), M = new Mesher(4014), box = (X, D, hx, hd, y0, y1, q = 0) => { const [x, z] = at(X, D); return zone.box(x, z, hx, hd, yaw + q, y0, y1); }, put = (X, D, q = 0, y = Y) => { const [x, z] = at(X, D); return M.at(x, y, z, yaw + q); };
  const TURF = [0x57523f, 0x4d4a3a, 0x625b45], STONE = [0x6a6c70, 0x5d6066, 0x75767a, 0x54575e];
  /* a dry-stone wall from place to place: courses of rough blocks, snow along its top */
  const dry = (X0, D0, X1, D1, h, th = 0.34) => {
    const l = Math.hypot(X1 - X0, D1 - D0), q = Math.atan2(-(D1 - D0), X1 - X0), n = Math.max(1, Math.round(l / 0.62)), m = Math.max(1, Math.round(h / 0.3)); put((X0 + X1) / 2, (D0 + D1) / 2, q);
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) M.ink(R.pick(STONE), SURF.stone, 0.1).box(-l / 2 + (i + 0.5) * l / n + (j % 2 ? 0.08 : -0.08), (j + 0.5) * h / m, R.range(-0.03, 0.03), l / n / 2 * 1.04, h / m / 2, th * R.range(0.9, 1.06));
    M.ink(SNOW, SURF.plain, 0.02).box(0, h + 0.03, 0, l / 2 + 0.05, 0.06, th * 0.92); box((X0 + X1) / 2, (D0 + D1) / 2, l / 2 + 0.04, th, Y - 1, Y + h, q);
  };
  /* the house: stone to the knee, turf over it, a roof of turf under snow on poles */
  { const w = B.wall / 2, F = -B.hd + w, K = B.hd - w, slab = (X, D, hx, hd, e = 0.06) => { put(B.X + X, B.D + D); M.ink(R.pick(STONE), SURF.stone, 0.08).box(0, 0.34, 0, hx + e, 0.4, hd + 0.06); for (let j = 0; j < 4; j++) M.ink(TURF[j % 3], SURF.thatch, 0.08).box(0, 0.94 + j * 0.34, 0, hx - (j % 2) * 0.03, 0.18, hd - (j % 2) * 0.03); box(B.X + X, B.D + D, hx, hd, Y - 1, Y + B.high); };
    const dl = B.door - B.X - B.dw, dr = B.door - B.X + B.dw; slab((-B.hx + dl) / 2, F, (dl + B.hx) / 2, w); slab((dr + B.hx) / 2, F, (B.hx - dr) / 2, w); slab(0, K, B.hx, w); slab(-B.hx + w, 0, w, B.hd - B.wall, 0.035); slab(B.hx - w, 0, w, B.hd - B.wall, 0.035); yield;
    put(B.X, B.D); for (const s of [-1, 1]) { M.ink(TURF[1], SURF.thatch, 0.06).gable(s * (B.hx - 0.3), B.high, 0, B.hd - 0.25, B.rise * 0.92, 0, s).gable(s * (B.hx - 0.32), B.high, 0, B.hd - 0.25, B.rise * 0.92, 0, -s); }
    M.ink(WOOD[0], SURF.wood, 0.1).roof(0, B.high - 0.06, 0, B.hx - 0.3, B.hd + 0.1, B.rise, 0, TURF[0], 0.02, [B.hx - 0.4, B.hd]);
    M.ink(TURF[0], SURF.thatch, 0.06).roof(0, B.high + 0.02, 0, B.hx + 0.35, B.hd + 0.4, B.rise + 0.14, 0, TURF[1], 0.2, [B.hx - 0.4, B.hd]);
    M.ink(SNOW, SURF.plain, 0.02).roof(0, B.high + 0.14, 0, B.hx + 0.28, B.hd + 0.3, B.rise + 0.24, 0, SNOW, 0.1, [B.hx - 0.4, B.hd]);
    for (let i = 0; i < 26; i++) spike(M, R.range(-B.hx, B.hx), B.high - 0.12, -B.hd - R.range(0.3, 0.4), R.range(0.15, 0.6), R.range(0.025, 0.05), ICE[4]);
    { const [x, z] = at(B.X, B.D), slope = (B.rise + 0.24) / (B.hd + 0.3); zone.floor(x, z, B.hx + 0.3, B.hd + 0.35, yaw, (lx, lz) => Y + B.high + 0.16 + B.rise + 0.24 - Math.abs(lz) * slope, true); }
    /* the door's frame, the door standing open against the wall, tie-beams and posts */
    M.ink(WOOD[1], SURF.wood, 0.08); for (const s of [-1, 1]) M.box(B.door - B.X + s * (B.dw + 0.04), B.high / 2, -B.hd + w, 0.08, B.high / 2, B.wall / 2 + 0.03); M.box(B.door - B.X, B.high - 0.07, -B.hd + w, B.dw + 0.14, 0.09, B.wall / 2 + 0.04);
    M.box(B.door - B.X + B.dw + 0.72, 0.95, -B.hd - 0.12, 0.68, 0.9, 0.04); box(B.door + B.dw + 0.72, B.D - B.hd - 0.12, 0.68, 0.05, Y, Y + 1.9);
    for (const X of [-3.4, 0.4, 3.2]) M.log(X, B.high + 0.02, 0, 0.08, 0.01, 6).box(X, B.high + 0.02, 0, 0.08, 0.08, B.hd - 0.5);
    { const [x, z] = at(B.X, B.D); shelter({ id: 'mark-farm-house', zone: 'mark', kind: 'thatch', x, z, yaw, hx: B.hx - 0.2, hz: B.hd - 0.1, top: Y + B.high, rise: B.rise, floor: Y - 0.5 }); gloomVolume({ zone: 'mark', x, z, hx: 5.6, hz: 5.6, round: true, top: Y + B.high - 0.1, dome: [Y + B.high + 0.4, 1, 0, 1], dark: 0.5, mouth: at(B.door, B.D - B.hd), ramp: [0, 3.4] }); }
    yield; }
  /* within: a floor of trodden earth and straw, the hearth, a bed along the wall, a bench, the stall at the far end where the beasts winter */
  { put(B.X, B.D).ink(0x4b4036, SURF.plain, 0.05).box(0, 0.03, 0, B.hx - 0.7, 0.04, B.hd - 0.7); const [x, z] = at(B.X, B.D); zone.floor(x, z, B.hx - 0.7, B.hd - 0.5, yaw, Y + 0.07);
    put(HEARTH.X, HEARTH.D); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; M.ink(R.pick(STONE), SURF.stone, 0.1).box(Math.cos(a) * 0.72, 0.14, Math.sin(a) * 0.72, 0.17, 0.14, 0.13, -a); } M.ink(0x2b2826, SURF.plain, 0.1).drum(0, 0.03, 0, 0.62, 0.6, 0.08, 12); { const [a, b] = at(HEARTH.X, HEARTH.D); zone.circle(a, b, 0.8, Y, Y + 0.44); }
    M.ink(0x2a2a2c, SURF.plain, 0.05).drum(0, 0.98, 0, 0.18, 0.26, 0.26, 10, false).log(0, 1.9, 0, 0.012, 0.6, 5).box(0, 1.6, 0, 0.012, 0.36, 0.012);   /* a pot on a chain over it */
    put(SEAT.X, SEAT.D, PI / 2).ink(WOOD[1], SURF.wood, 0.1).box(0, 0.4, 0, 0.8, 0.04, 0.2).box(-0.6, 0.2, 0, 0.05, 0.2, 0.17).box(0.6, 0.2, 0, 0.05, 0.2, 0.17); box(SEAT.X, SEAT.D, 0.2, 0.8, Y, Y + 0.44);
    put(-7.4, 8.35).ink(WOOD[0], SURF.wood, 0.1).box(0, 0.25, 0, 1.05, 0.25, 0.42).ink(0x8a7f6a, SURF.cloth, 0.08).box(0, 0.54, 0, 1.0, 0.06, 0.4).ink(0x5a3f34, SURF.cloth, 0.08).box(0.3, 0.6, 0, 0.68, 0.05, 0.42); box(-7.4, 8.35, 1.05, 0.44, Y, Y + 0.62);
    put(-2.2, 6.7).ink(WOOD[2], SURF.wood, 0.1); for (const D of [-1.7, -0.6, 0.6, 1.7]) M.box(0, 0.55, D, 0.06, 0.55, 0.06); M.box(0, 0.95, 1.15, 0.04, 0.05, 0.6).box(0, 0.5, 1.15, 0.04, 0.05, 0.6); box(-2.2, 7.9, 0.07, 0.6, Y, Y + 1.05);
    M.ink(0xa8925a, SURF.thatch, 0.1); put(-1.1, 6.6); for (let i = 0; i < 30; i++) M.box(R.range(-0.9, 0.8), 0.08 + R() * 0.05, R.range(-1.8, 1.8), R.range(0.2, 0.42), 0.02, 0.03, R.range(0, 3)); }
  yield;
  /* the pen, the hay under its own roof, the wood store with nothing in it, the block and its axe */
  dry(10.6, 2.6, 13.6, 2.6, 1.0); dry(15.2, 2.6, 18.6, 2.6, 1.0); dry(18.6, 2.6, 18.6, 10.4, 0.95); dry(10.6, 10.4, 18.6, 10.4, 1.0); dry(10.6, 2.6, 10.6, 10.4, 0.95);
  put(14.4, 2.6).ink(WOOD[1], SURF.wood, 0.1); for (const y of [0.3, 0.62, 0.92]) M.box(0, y, 0, 0.82, 0.05, 0.035); M.box(-0.72, 0.55, 0, 0.05, 0.55, 0.05).box(0.72, 0.55, 0, 0.05, 0.55, 0.05); box(14.4, 2.6, 0.84, 0.08, Y - 1, Y + 1);
  { put(4.6, 8.9).ink(0xa38d55, SURF.thatch, 0.08).box(0, 0.62, 0, 1.5, 0.62, 0.95).ink(0xb09a60, SURF.thatch, 0.08).box(0.1, 1.42, 0, 1.2, 0.2, 0.75).ink(WOOD[0], SURF.wood, 0.1); for (const [a, b] of [[-1.75, -1.2], [1.75, -1.2], [-1.75, 1.2], [1.75, 1.2]]) M.box(a, 1.15, b, 0.07, 1.15, 0.07); M.ink(WOOD[2], SURF.wood, 0.1).box(0, 2.32, 0, 2, 0.05, 1.45).ink(SNOW, SURF.plain, 0.02).box(0, 2.46, 0, 1.97, 0.1, 1.42); box(4.6, 8.9, 1.55, 1, Y - 1, Y + 1.5); box(4.6, 8.9, 2, 1.45, Y + 2.25, Y + 2.4); const [x, z] = at(4.6, 8.9); zone.floor(x, z, 2, 1.45, yaw, Y + 2.56, true); for (const [a, b] of [[-1.75, -1.2], [1.75, -1.2], [-1.75, 1.2], [1.75, 1.2]]) box(4.6 + a, 8.9 + b, 0.07, 0.07, Y - 1, Y + 2.3); }
  { put(-15.6, 6.6, PI / 2).ink(WOOD[0], SURF.wood, 0.1); for (const [a, b] of [[-1.5, -0.5], [1.5, -0.5], [-1.5, 0.5], [1.5, 0.5]]) M.box(a, 0.85, b, 0.06, 0.85, 0.06); M.box(0, 0.16, 0, 1.55, 0.05, 0.55).box(0, 0.8, 0.54, 1.5, 0.7, 0.03).ink(WOOD[2], SURF.wood, 0.1).box(0, 1.74, 0, 1.75, 0.05, 0.75).ink(SNOW, SURF.plain, 0.02).box(0, 1.86, 0, 1.72, 0.08, 0.72).ink(WOOD[1], SURF.wood, 0.1).log(-0.9, 0.25, 0, 0.05, 0.3, 6, 0.3).log(0.8, 0.25, 0.1, 0.04, 0.24, 6, 1.1); box(-15.6, 6.6, 0.6, 1.6, Y - 1, Y + 1.9); }
  put(-13.4, 1.4, 0.4).ink(WOOD[0], SURF.wood, 0.1).drum(0, -0.2, 0, 0.34, 0.31, 0.72, 11).ink(WOOD[1], SURF.wood, 0.05).box(0.06, 0.78, 0, 0.02, 0.3, 0.025, 0).ink(0x6b7078, SURF.plain, 0.05).box(0.02, 0.56, 0, 0.12, 0.07, 0.02); box(-13.4, 1.4, 0.32, 0.32, Y - 1, Y + 0.5);
  /* the edge: a low wall along it, open where the hoist stands and at the west end, where the air lands you */
  dry(-17.5, -10.6, -11.5, -10.6, 0.7, 0.3); dry(1.5, -10.6, 7.0, -10.6, 0.7, 0.3); dry(11.4, -10.6, 18, -10.6, 0.7, 0.3);
  yield;
  /* the hoist: two posts and a long arm out over the cliff, a wheel at its end, and the windlass behind it with its two cranks */
  { put(HOIST.X, HOIST.D).ink(WOOD[0], SURF.wood, 0.1); for (const s of [-1, 1]) M.box(s * 0.95, 1.7, 0, 0.11, 1.75, 0.11).box(s * 0.8, 0.5, 1.75, 0.08, 0.55, 0.1); M.box(0, HOIST.top, 0, 1.15, 0.1, 0.1);
    const o = HOIST.out - HOIST.D; M.box(0, HOIST.top + 0.18, o / 2 + 0.9, 0.09, 0.09, -o / 2 + 1.0); M.ink(0x3a3d42, SURF.plain, 0.05).box(0, HOIST.top + 0.02, o, 0.03, 0.17, 0.17); M.ink(ROPE_, SURF.plain, 0.04).box(0, HOIST.top + 0.3, o / 2 + 0.8, 0.018, 0.018, -o / 2 + 0.9).ink(SNOW, SURF.plain, 0.02).box(0, HOIST.top + 0.3, o / 2, 0.06, 0.03, -o / 2);
    for (const s of [-1, 1]) box(HOIST.X + s * 0.95, HOIST.D, 0.12, 0.12, Y - 1, Y + 3.4); box(HOIST.X, HOIST.D + 1.75, 0.88, 0.24, Y - 1, Y + 1.15); }
  /* a needle of rock beside the ledge, higher than all of it, with something on it for one who flies that far */
  { const s = A.stack, [x, z] = at(s.x + 1.2, s.d); out.chests.push({ id: 'mark:heights:farm', x, z, y: Land.heightAt(x, z), yaw: yaw - PI / 2, reach: 3 }); }
  /* the lip of the ledge: rock, for the land there is cut in steps two metres wide */
  for (let i = 0; i < 22; i++) { const X = -20.5 + i * 1.95, h = R.range(1.4, 3.4); put(X, -12.3 + R.range(-0.25, 0.1), R.range(-0.25, 0.25), Y - (i & 1) * 0.03 /* (each laps the next) */).ink(ROCK[i % 4], SURF.plaster, 0.1).box(0, -h, 0, 1.15, h, R.range(1.2, 1.6), 0, 0.7).ink(SNOW, SURF.plain, 0.02).box(0, 0.02, 0.05, 1.12, 0.05, 1.11); } { const [x, z] = at(0, -12.2); zone.floor(x, z, 21, 1.1, yaw, Y + 0.05); }
  g.add(M.mesh('mark:heights:farm')); yield;
  /* what moves: the load on its rope, the crank; and what is lit */
  const part = (draw) => { const m = new Mesher(4015); m.at(0, 0, 0, 0); draw(m); const o = m.mesh('mark:heights:farm:moves'); o.matrixAutoUpdate = true; o.rotation.y = yaw; g.add(o); return o; };
  load = part((m) => { for (let i = 0; i < 11; i++) { const a = i * 2.399, r = 0.09 * Math.sqrt(i) * 1.15; m.ink(WOOD[i % 3], SURF.wood, 0.1).log(0, -0.42 + Math.sin(a) * r * 1.1, Math.cos(a) * r * 1.1, 0.085, 0.62 + (i % 3) * 0.05, 7); } m.ink(ROPE_, SURF.plain, 0.04).box(-0.32, -0.42, 0, 0.025, 0.4, 0.4).box(0.32, -0.42, 0, 0.025, 0.4, 0.4).box(0, 0, 0, 0.32, 0.015, 0.015); m.ink(SNOW, SURF.plain, 0.02).box(0, -0.02, 0, 0.5, 0.03, 0.16); });
  rope = part((m) => m.ink(ROPE_, SURF.plain, 0.03).box(0, -0.5, 0, 0.018, 0.5, 0.018, 0, 1));
  crank = part((m) => { m.ink(WOOD[1], SURF.wood, 0.08).log(0, 0, 0, 0.16, 0.72, 10).ink(ROPE_, SURF.plain, 0.05).log(0, 0, 0, 0.19, 0.3, 10).ink(0x3a3d42, SURF.plain, 0.05); for (const s of [-1, 1]) m.box(s * 0.98, 0.17, 0, 0.025, 0.19, 0.03).box(s * 1.1, 0.34, 0, 0.13, 0.025, 0.025); });
  crank.rotation.order = 'YXZ'; { const [x, z] = at(HOIST.X, HOIST.D + 1.75); crank.position.set(x, Y + 1.12, z); }
  { const [x, z] = at(HEARTH.X, HEARTH.D); fire = { x, y: Y + 0.3, z, r: 1.15, dark: 1 }; smoke = { x, y: Y + B.high + B.rise + 0.7, z, k: 1.2, dark: 0.4 }; out.fires.push(fire); out.smokes.push(smoke); }
  { const [x, z] = at(HOIST.X, HOIST.D + 2.9); out.spots.push({ id: 'mark:heights:hoist', x, z, y: Y, r: 1.8, label: 'Help to wind up the wood', when: () => !flag(WOODUP) && work.wind < 0, act: () => { work.wind = 0; } }); }
  { const [x, z] = at(HEARTH.X, HEARTH.D); out.spots.push({ id: 'mark:heights:hearth', x, z, y: Y, r: 1.9, label: 'Light the hearth', when: () => flag(WOODUP) && !flag(LIT), act: () => { setFlag(LIT); say('torch_light', at3(HEARTH.X, HEARTH.D, 0.4), 0.9); G.fx.burst(at3(HEARTH.X, HEARTH.D, 0.4), [2.2, 0.9, 0.25], 26, 2.2, 0.06); G.emit('save'); } }); }
  const own = bred('farmer', { skin: 0xb98468, hair: 0x9d978c, hairStyle: 'short', beard: 0x9d978c, tunic: 0x4f4636, sleeve: 0x6b5d45, trousers: 0x38322a, boots: 0x2a2018, leather: 0x3a2a1c, trim: 0x8b7f68, mantle: 0xa79a80, hood: 0x4a4030, skirt: 'long', bulk: 1.1 }, { grey: true }); who = new Wayfarer({ zone: 'mark', Z: zone, y: () => Y }, 'mark-farmer', own.look, { scale: own.scale });
  who.fixed = true; who.pos.y = Y; was = null; yield;
}
const ROPE_ = 0x9a835c, at3 = (X, D, up = 0) => { const [x, z] = at(X, D); return new THREE.Vector3(x, Y + up, z); };
/* where the load is: `k` 0 as it hung, 1 at the arm's end, and `down` when it is laid by the windlass */
function hang(k, down) {
  const l = lerp(HOIST.hung, 0.75, k), [x, z] = at(HOIST.X, HOIST.out), top = Y + HOIST.top - 0.1; if (down) { load.position.copy(at3(11.8, -7.4, 0.72)); load.rotation.y = FARM.yaw + 0.4; rope.visible = false; return; }
  const sway = 0.05 * Math.sin(G.t * 0.9); load.rotation.y = FARM.yaw + 0.5 * Math.sin(G.t * 0.31); load.position.set(x + sway * l * 0.3, top - l, z); rope.visible = true; rope.position.set(x, top, z); rope.scale.set(1, l, 1);
}
/* ---------------- whoever lives there ---------------- by the windlass until the wood is up; then about their work by day and at the fire by night */
const CRANK = [HOIST.X + 1.9, HOIST.D + 1.75], DAY = [[14.4, 1.4, 14.6, 6], [6.6, 6.6, 4.6, 8.9], [-2.6, -8.6, -4, -40], [-14.6, 2.4, -13.4, 1.4]], IN = [[B.door, 1.9], [B.door, 5.3], [-6.2, 5.0]];
let path = [], place = '', nod = 0, seen = false, t = 0;
const inside = (X, D) => Math.abs(X - B.X) < B.hx && Math.abs(D - B.D) < B.hd;
function send(to) { const [X, D] = FARM.of(who.pos.x, who.pos.z), a = inside(X, D), b = inside(to[0], to[1]); path = a === b ? [to] : a ? [...IN.slice().reverse(), to] : [...IN, to]; if (a && to[0] > B.X + B.hx) path.splice(3, 0, [3, 1]); }
function live(dt, p, hour, d) {
  t += dt; const wood = flag(WOODUP), lit = flag(LIT), home = lit && (hour < 7.5 || hour > 17.5), want = !wood ? 'crank' : home ? 'fire' : lit ? 'day' + (Math.floor(hour * 2) % DAY.length) : 'wait';
  const to = want === 'crank' ? CRANK : want === 'fire' ? [SEAT.X + 0.02, SEAT.D] : want === 'wait' ? [HEARTH.X + 0.2, HEARTH.D - 1.55] : DAY[+want[3]];
  if (want !== place) { place = want; if (d > 60 || was === null) { const q = at(...to); who.put(q[0], q[1]); path = []; } else send(to); }
  if (path.length) { who.rest = null; who.pose = null; const q = at(...path[0]); if (who.go(q[0], q[1], 1.15, dt)) path.shift(); }
  const X = FARM.of(p.pos.x, p.pos.z), close = d < 7, there = !path.length;
  if (there) {
    const look = want === 'crank' ? FARM.face(...CRANK, HOIST.X, HOIST.D + 1.75) : want === 'fire' ? FARM.face(SEAT.X, SEAT.D, HEARTH.X, HEARTH.D) : want === 'wait' ? FARM.face(...to, HEARTH.X, HEARTH.D) : FARM.face(to[0], to[1], to[2], to[3]);
    who.face(want.startsWith('day') && close ? Math.atan2(-(p.pos.x - who.pos.x), -(p.pos.z - who.pos.z)) : look, dt, 4);
    who.rest = want === 'fire' ? { kind: 'sit', k: 1, h: 0.44, pose: REST.chair } : null;
  }
  if (close && !seen) { seen = true; nod = 1; } else if (d > 25) seen = false; nod = Math.max(0, nod - dt * 0.8);
  who.look = close && there ? p.headPos(_v) : null;
  const turning = work.wind >= 0, tries = (t % 7) < 3.2;
  who.pose = (P) => {
    if (nod > 0) P.head = -0.3 * Math.sin(PI * nod);
    if (!there) return;
    if (want === 'crank') { if (turning || tries) { const a = turning ? work.k * 26 : 0.25 * Math.sin(t * 9) * ((t % 7) / 3.2); P.rw = P.lw = 1; P.rh.set(0.1, 1.12 + 0.2 * Math.sin(a), -0.5 + 0.2 * Math.cos(a)); P.lh.set(-0.1, 1.12 + 0.2 * Math.sin(a), -0.5 + 0.2 * Math.cos(a)); P.lean = 0.22; } else { P.rw = P.lw = 1; P.rh.set(0.07, 1.36, -0.24); P.lh.set(-0.07, 1.36, -0.24); P.head = -0.2; } }   /* they lean on it, and it does not go; then they blow on their hands */
    else if (want === 'fire' || (want === 'wait' && lit)) { P.rw = P.lw = 1; const s = 0.03 * Math.sin(t * 1.3); P.rh.set(0.14, 1.02 + s, -0.5); P.lh.set(-0.14, 1.0 - s, -0.5); }
    else if (want === 'wait') { P.rw = P.lw = 1; P.rh.set(0.05, 1.18, -0.2); P.lh.set(-0.05, 1.12, -0.22); }
  };
  who.update(dt, d); if (X) return;
}
const _v = new THREE.Vector3();
export function tick(dt, p, hour) {
  if (!who) return; const d = Math.hypot(p.pos.x - at(0, 0)[0], p.pos.z - at(0, 0)[1]); if (G.zone !== 'mark' || d > 400) { who.rig.root.visible = false; return; }
  const wood = flag(WOODUP), lit = flag(LIT), now = (wood ? 1 : 0) + (lit ? 2 : 0);
  if (work.wind >= 0) { const near = Math.hypot(p.pos.x - at(HOIST.X, HOIST.D + 2.9)[0], p.pos.z - at(HOIST.X, HOIST.D + 2.9)[1]) < 3.2; if (near) { const k = work.k; work.k = Math.min(1, work.k + dt / HOIST.secs); if (Math.floor(k * 7) !== Math.floor(work.k * 7)) say('windlass_turn', at3(HOIST.X, HOIST.D + 1.75, 1), 0.8); } else { work.wind = -1; }
    if (work.k >= 1) { work.wind = -1; setFlag(WOODUP); say('body_land', at3(11.8, -7.4), 0.6); G.fx.dust(at3(11.8, -7.4), 8); G.emit('save'); } }
  else if (!wood && work.k > 0) work.k = Math.max(0, work.k - dt * 0.5);
  if (wood) work.k = 0; crank.rotation.x = -work.k * 26;
  hang(work.k, wood); load.visible = !(wood && lit);
  live(dt, p, hour, Math.hypot(p.pos.x - who.pos.x, p.pos.z - who.pos.z));
  if (now !== was || (fire.zone === 'mark') !== lit) { was = now; fire.zone = smoke.zone = lit ? 'mark' : ''; }
}
export const life = () => { const [x, z] = at(14.6, 6.5), [a, b] = at(-13, -4.5); return { stock: [{ id: 'mark-ledge-ewes', x, z, r: 3.2, ewe: 3 }, { id: 'mark-ledge-hens', x: a, z: b, r: 4.2, hen: 4, cock: 1, coat: ['speckled', 'black', 'dun'] }] }; };
export const lifts = (() => { const l = A.lift, [x, z] = at(l.x, l.d); return [{ id: 'mark-farm', zone: 'mark', region: 'mark', x, z, r: l.r, tall: l.tall, floor: 0.3 }]; })();
export const jumps = (kit) => {
  const L = at(A.lift.x, A.lift.d), from = at(58, 28), yaw = Math.atan2(-(L[0] - from[0]), -(L[1] - from[1]));
  return {
    'mark-farm': { name: 'The Mark: the farm nobody can walk to', what: 'on a cliff high over the long lake, with the glide yours. Warm air climbs off the water in front of you, and beside it, on a ledge with no path to it, is a farm', hour: 9.8, zone: 'mark', say: 'Glide into the rising air and circle up in it. Then land at the farm on the ledge.', at: [...from, yaw], pitch: 0.1, setup() { kit.glider(200); } },
    'mark-farm-yard': { name: 'The Mark: the farm on its ledge', what: 'in the yard of the same farm, by the hoist. The firewood is stuck halfway up the cliff, and the hearth in the house is out', hour: 15.6, zone: 'mark', say: 'Help to wind up the wood. Then light the hearth in the house.', at: [...at(7.8, -5.7), FARM.face(7.8, -5.7, 10, -9.4)], y: Y, setup() { kit.glider(200); } },
  };
};
