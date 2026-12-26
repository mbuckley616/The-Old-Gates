/* global THREE */
/* The Crypt of Embers, its second piece (Session 3641): rooms 4 and 5, THE CHIMNEY AND THE LONG STAIR, and the chimney's mouth
   on the heath (embers-mouth.js). The way on from the ash hall is open (`opens: ['chimney']`).
   4 the chimney: twelve sides, a ledge round the half of it you cross by, a shaft to an iron grate fourteen metres down, and
     over you a coin of day. The wind in it takes a torch from anyone who runs. Its hearth is on a shelf five metres over the
     ledge: a great jump, or down the rungs from the mouth outside. Under that shelf, ten metres down the side, is a niche.
   5 the long stair: down nine metres to a landing with a gallery over it, where one stands who throws; the landing's hearth
     is lit in the middle of that or not at all; and down nine more.
   Every number is a first guess */
import { RoomMesher, light, wall, headAt, SURF, DAY } from './ironhaven-rooms-light.js';
import { ID, ROOMSOF, stone } from './embers.js';
import { INK, frame, arch, niche, binding, boulder, hearth, put, ready } from './embers-fire.js';
import { way, drawWay, dayDown } from './embers-way.js';
import { flames } from './ironhaven-rooms-furnace-fire.js';
import { gloomVolume } from '../render/gloom.js';
import { buildMouth, MOUTH } from './embers-mouth.js';
import { G } from '../game/ctx.js';
void stone;

const PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const C = { x: 50.4, z: 0, r: 6, in: 3.8, foot: -14, spring: 6.4, top: 9, mouth: 3, shelf: { y: 5, in: 3.5, a0: 15, a1: 105 }, niche: { y: -10, w: 2.2, h: 2.3, deep: 2.6 }, hearth: { x: 50.4, z: 4.75, y: 5.95, foot: 5, r: 0.5 } };
export const B = { x: 50.4, x0: 45.4, x1: 55.4, z0: -20, z1: -28, y: -9, spring: 3.6, rise: 3.2, deck: 3.3, edge: -25.8, step: [45.4, 46.7, -20.7], hearth: { x: 50.4, z: -23.4, y: -8, r: 0.5 } };
const ROUND = { hz: 1.3, h: 2.9, rise: 1.0 }, STAIR = { hz: 2, h: 2.9, rise: 0.95 };
const IN = way({ o: [39.4, 0], ax: [1, 0], len: C.x - C.r - 39.4, y0: 0, y1: 0, ...ROUND }), NECK = way({ o: [C.x, -6], ax: [0, -1], len: 1, y0: 0, y1: 0, ...ROUND });
const F1 = way({ o: [C.x, -7], ax: [0, -1], len: 13, y0: 0, y1: B.y, n: 26, ...STAIR }), F2 = way({ o: [C.x, B.z1], ax: [0, -1], len: 13, y0: B.y, y1: -18, n: 26, ...STAIR });
/* ---------------- the shaft's plan: twelve sides ---------------- */
const side = (i) => [Math.cos(i * PI / 6), Math.sin(i * PI / 6)], rho = (x, z) => { let m = 0; for (let i = 0; i < 12; i++) { const s = side(i); m = Math.max(m, (x - C.x) * s[0] + (z - C.z) * s[1]); } return m; };
const deg = (x, z) => (Math.atan2(z - C.z, x - C.x) * 180 / PI + 360) % 360, onLedge = (x, z) => { const a = deg(x, z); return a >= 135 && a <= 315 && rho(x, z) > C.in; };
export const onShelf = (x, z) => { const a = deg(x, z), r = rho(x, z); return a >= C.shelf.a0 && a <= C.shelf.a1 && r >= C.shelf.in && r <= C.r; };
const inNiche = (x, z) => x >= C.x + C.r && x < C.x + C.r + C.niche.deep && Math.abs(z) < C.niche.w / 2;
const bay = (x, z, pad) => z <= B.z0 && z >= B.z1 && x >= B.x0 - pad && x <= B.x1 + pad;
const step = (x, z) => B.y + B.deck * clamp((B.step[2] - z) / (B.step[2] - B.edge), 0, 1), bayRoof = (x) => B.y + B.spring + B.rise * Math.sqrt(Math.max(0, 1 - ((x - B.x) / 5) ** 2));
function floor(x, z, pad = 0) {
  if (IN.within(x, z, pad)) return 0; if (inNiche(x, z)) return C.niche.y;
  if (rho(x, z) <= C.r + (z < -5.9 || x < C.x - 5.9 ? 0 : pad)) return onLedge(x, z) ? 0 : C.foot;
  if (NECK.within(x, z, pad)) return 0; if (F1.within(x, z, pad)) return F1.floor(x, z);
  if (bay(x, z, pad)) return x < B.step[1] && z < B.step[2] && z > B.edge - 0.05 ? step(x, z) : B.y;
  return F2.within(x, z, pad) ? F2.floor(x, z) : null;
}
const corbel = (r) => (r < C.mouth ? 90 /* open sky */ : C.spring + (C.top - C.spring) * Math.min(1, (C.r - Math.min(C.r, r)) / (C.r - C.mouth)));
function roof(x, z) {
  if (IN.within(x, z, 1)) return IN.roof(x, z); if (inNiche(x, z)) return C.niche.y + C.niche.h; if (rho(x, z) <= C.r + 0.9 && z > -6) return corbel(rho(x, z));
  if (NECK.within(x, z, 1)) return NECK.roof(x, z); if (z > B.z0) return F1.roof(x, z); if (z >= B.z1) return bayRoof(x); return F2.roof(x, z);
}

function build(g, zone, kit) {
  const out = { fires: [], glows: [], spots: [] }, R4 = ROOMSOF.chimney, R5 = ROOMSOF.stair;
  /* ================ [4] the chimney ================ */
  {
    const M = new RoomMesher(3641, 1.15), w12 = 2 * C.r * Math.tan(PI / 12), I = frame(M, [C.x, C.z], [1, 0], [0, 1]), Q = I.Q, P = (r, a, y) => [Math.cos(a) * r / Math.cos(PI / 12), y, Math.sin(a) * r / Math.cos(PI / 12)];
    drawWay(M, IN, kit, { ribs: 99 }); drawWay(M, NECK, kit, { ribs: 99 });
    for (let i = 0; i < 12; i++) {
      const s = side(i), K = frame(M, [C.x + s[0] * C.r, C.z + s[1] * C.r], [-s[1], s[0]], [-s[0], -s[1]]), led = i >= 5 && i <= 10, wins = []; if (i === 6 || i === 9) wins.push({ x: 0, y: 0, w: 2.6, h: 2.9, rise: 1.0, deep: 0.3, open: true }); if (i === 0) wins.push({ x: 0, y: C.niche.y, w: C.niche.w, h: C.niche.h, rise: 1.0, deep: C.niche.deep, open: true });
      const lo = led ? -0.1 : C.foot; wall(K, { u0: -w12 / 2, u1: w12 / 2, lo, top: C.spring, wins, ink: [INK.wall, SURF.ruin, 0.12], trim: [INK.trim, SURF.block, 0.1], solid: false, foot: 0.75 }); if (wins.length) arch(K, wins[0], wins[0].y, 0.1, 0.3);
      if (i === 0) { M.ink(INK.deep, SURF.stone, 0.1); K.Q([-1.1, C.niche.y, -C.niche.deep], [1.1, C.niche.y, -C.niche.deep], [1.1, C.niche.y + C.niche.h, -C.niche.deep], [-1.1, C.niche.y + C.niche.h, -C.niche.deep], [0, 0, 1], 0.6, 0.6, 0.6, 0.6); }
      const x0 = C.x + s[0] * C.r, z0 = C.z + s[1] * C.r, tx = -s[1], tz = s[0], h = w12 / 2, H = (a, b, y0, y1) => kit.hold(x0 + tx * a, z0 + tz * a, x0 + tx * b, z0 + tz * b, C.x, C.z, y0, y1);
      if (i === 6 || i === 9) { H(-h, -1.3, -16, 12); H(1.3, h, -16, 12); H(-1.3, 1.3, 2.8, 12); H(-1.3, 1.3, -16, -1); } else if (i === 0) { H(-h, -1.1, -16, 12); H(1.1, h, -16, 12); H(-1.1, 1.1, C.niche.y + C.niche.h, 12); H(-1.1, 1.1, -16, C.niche.y - 0.05); } else H(-h, h, -16, 12);
      /* a course that marks the ledge's height, and the throat: three rings that lean in to the mouth */
      const a0 = (i - 0.5) * PI / 6, a1 = (i + 0.5) * PI / 6; M.ink(INK.trim, SURF.block, 0.1); K.B(-w12 / 2, w12 / 2, C.spring - 0.2, C.spring + 0.02, 0, 0.16);
      for (let k = 0; k < 4; k++) { const ra = C.r + (C.mouth - C.r) * k / 4, rb = C.r + (C.mouth - C.r) * (k + 1) / 4, ya = C.spring + (C.top - C.spring) * k / 4, yb = C.spring + (C.top - C.spring) * (k + 1) / 4; M.ink(k % 2 ? INK.wall : INK.deep, SURF.block, 0.14); Q(P(ra, a0, ya), P(ra, a1, ya), P(rb, a1, yb), P(rb, a0, yb), [-s[0], -1.4, -s[1]]); }
      /* the ledge: its top, its worn lip, and the wall under it that goes down */
      if (led) { const r0 = C.in, b0 = P(r0, a0, 0), b1 = P(r0, a1, 0), t0 = P(C.r, a0, 0), t1 = P(C.r, a1, 0); M.ink(i % 2 ? INK.floor : INK.trim, SURF.slab, 0.12); Q(b0, b1, t1, t0, [0, 1, 0]); M.ink(INK.wall, SURF.ruin, 0.12); Q([b0[0], C.foot, b0[2]], [b1[0], C.foot, b1[2]], [b1[0], -0.35, b1[2]], [b0[0], -0.35, b0[2]], [-s[0], 0, -s[1]], 0.5, 0.5, 0.9, 0.9);
        const o0 = P(r0 - 0.14, a0, 0), o1 = P(r0 - 0.14, a1, 0); M.ink(INK.trim, SURF.block, 0.2); Q([o0[0], -0.35, o0[2]], [o1[0], -0.35, o1[2]], o1, o0, [-s[0], 0, -s[1]]); Q(o0, o1, b1, b0, [0, 1, 0]); }
      /* the shelf over the other side, on stones that stand out from the wall */
      if (i >= 1 && i <= 3) { const y = C.shelf.y, r0 = C.shelf.in, at = (r, a, yy) => P(r, a, yy); M.ink(INK.floor, SURF.slab, 0.12); Q(at(r0, a0, y), at(r0, a1, y), at(C.r, a1, y), at(C.r, a0, y), [0, 1, 0]); M.ink(INK.trim, SURF.block, 0.12); Q(at(r0, a0, y - 0.45), at(r0, a1, y - 0.45), at(r0, a1, y), at(r0, a0, y), [-s[0], 0, -s[1]]); M.ink(INK.deep, SURF.stone, 0.1); Q(at(r0, a0, y - 0.45), at(r0, a1, y - 0.45), at(C.r, a1, y - 0.45), at(C.r, a0, y - 0.45), [0, -1, 0], 0.6, 0.6, 0.5, 0.5);
        M.at(C.x + s[0] * (C.r - 0.8), 0, C.z + s[1] * (C.r - 0.8), -i * PI / 6); M.ink(INK.trim, SURF.block, 0.1).box(0, y - 0.75, 0, 0.85, 0.3, 0.2).box(0.3, y - 1.25, 0, 0.5, 0.25, 0.18); M.at(0, 0, 0); }
    }
    for (const a of [135, 315]) { const t = a * PI / 180, b = P(C.in, t, 0), c = P(C.r, t, 0), n = a === 135 ? [1, 0, 1] : [1, 0, 1]; M.ink(INK.wall, SURF.ruin, 0.12); Q([b[0], C.foot, b[2]], [c[0], C.foot, c[2]], c, b, n, 0.5, 0.5, 0.95, 0.95); }
    for (const a of [15, 105]) { const t = a * PI / 180, y = C.shelf.y, b = P(C.shelf.in, t, y), c = P(C.r, t, y); M.ink(INK.trim, SURF.block, 0.1); Q([b[0], y - 0.45, b[2]], [c[0], y - 0.45, c[2]], c, b, a === 15 ? [1, 0, -4] : [-4, 0, 1]); }
    /* (a floor a side, each no larger than its stone: a floor stops a head by its whole box, whatever outline it holds inside) */
    for (const i of [1, 2, 3]) { const s = side(i), r = (C.shelf.in + C.r) / 2, hx = (C.r - C.shelf.in) / 2, x = C.x + s[0] * r, z = C.z + s[1] * r, f = zone.floor(x, z, hx, w12 / 2, -i * PI / 6, C.shelf.y); f.in = (lx, lz) => Math.abs(lz) <= (r + lx) * Math.tan(PI / 12) + 0.02; }
    /* the foot: a sill, and the grate. What is under it is the ring's (E2): until then, black */
    { const y = C.foot; M.ink(INK.floor, SURF.block, 0.14); for (let i = 0; i < 12; i++) { if (i >= 5 && i <= 10) continue; const a0 = (i - 0.5) * PI / 6, a1 = (i + 0.5) * PI / 6; Q(P(C.in, a0, y), P(C.in, a1, y), P(C.r, a1, y), P(C.r, a0, y), [0, 1, 0], 0.7, 0.7, 0.9, 0.9); }
      M.ink(INK.iron, SURF.plain, 0.12); for (let k = -7; k <= 7; k++) { const u = k * 0.5, h = Math.sqrt(Math.max(0, 3.95 ** 2 - u * u)); M.box(C.x + u, y - 0.05, C.z, 0.045, 0.06, h); if (k % 3 === 0) M.box(C.x, y - 0.06, C.z + u, h, 0.05, 0.06); } }
    /* rungs: from the shelf up the wall, and out along the throat; and from the grate up to the ledge */
    { const t = 30 * PI / 180, c = Math.cos(t), s = Math.sin(t), rung = (r, y) => { M.at(C.x + c * r, 0, C.z + s * r, -t); M.box(0, y, 0, 0.025, 0.025, 0.3); for (const e of [-0.3, 0.3]) M.box(0.12, y, e, 0.14, 0.02, 0.02); M.at(0, 0, 0); }; M.ink(INK.rust, SURF.plain, 0.15); for (let y = C.shelf.y + 0.5; y < C.spring; y += 0.38) rung(C.r - 0.22, y); for (let k = 0; k < 9; k++) rung(C.r - 0.25 + (C.mouth - C.r) * k / 9, C.spring + (C.top - C.spring) * k / 9);
      const t2 = 120 * PI / 180; for (let y = C.foot + 0.4; y < 0; y += 0.42) { M.at(C.x + Math.cos(t2) * (C.r - 0.22), 0, C.z + Math.sin(t2) * (C.r - 0.22), -t2); M.box(0, y, 0, 0.025, 0.025, 0.3); M.at(0, 0, 0); } }
    { const h = C.hearth; M.at(0, h.foot, 0); hearth(M, { ...h, y: h.y - h.foot }, 0.3, true); M.at(0, 0, 0); zone.circle(h.x, h.z, h.r + 0.15, h.foot - 0.3, h.foot + 1); }
    for (const [x, z, a] of [[-4.6, -3.2, 0.6], [-3.2, -4.6, 1]]) { M.at(C.x + x, 0, C.z + z, a); binding(M, 0, 0, 0.3, 0.26, 2.3, 0, [2, 4]); M.at(0, 0, 0); zone.box(C.x + x, C.z + z, 0.3, 0.26, a, -1, 2.3); }
    for (const [x, z, r] of [[-4.9, 1.9, 0.26], [-5.2, 2.4, 0.18], [-1.9, -5.2, 0.2], [2.6, -4.7, 0.3], [3.1, -4.2, 0.17]]) boulder(M, C.x + x, 0.05, C.z + z, r);
    const H = C.hearth, a = light(M, { lamps: [{ x: H.x, y: H.y + 0.9, z: H.z, p: 9, reach: 24 }, { x: C.x, y: 4, z: C.z, p: 4, reach: 20 }, { x: C.x, y: -5, z: C.z, p: 2.2, reach: 14 }, { x: 42, y: 2.2, z: 0, p: 0.8, reach: 7 }], panes: [], occ: [], base: [0.03, 0] });
    dayDown(M, a, { x: C.x, y: C.top + 0.1, z: C.z, r: C.mouth, gain: 1.25, occ: [[C.x + 0.5, C.shelf.y - 0.4, C.z + 1.4, C.x + 6, C.shelf.y - 0.1, C.z + 6], [C.x - 6, -0.4, C.z - 6, C.x - 3.9, -0.1, C.z + 3]] });
    const m = M.mesh(ID + ':chimney'); m.geometry.setAttribute('aLamp', new THREE.BufferAttribute(a, 2)); m.material = kit.stone(R4); m.castShadow = false; m.receiveShadow = true; g.add(m);
    /* the coin of day, with the mouth's old bars across it; and the black under the grate */
    const sky = new THREE.Mesh(new THREE.CircleGeometry(C.mouth + 0.3, 24), build.sky = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, fog: false })); sky.rotation.x = PI / 2; sky.position.set(C.x, C.top + 0.5, C.z); sky.name = ID + ':coin'; g.add(sky);
    const N = new RoomMesher(3642, 0); N.ink(INK.dark, SURF.plain, 0); for (const u of [-2.5, -1.95, -1.4, -0.85, -0.3]) N.box(C.x + u, C.top + 0.3, C.z, 0.05, 0.05, Math.sqrt(C.mouth ** 2 - u * u)); g.add(N.mesh(ID + ':bars'));
    const under = new THREE.Mesh(new THREE.CircleGeometry(4.6, 20), new THREE.MeshBasicMaterial({ color: 0x010101 })); under.rotation.x = -PI / 2; under.position.set(C.x, C.foot - 0.6, C.z); under.name = ID + ':under'; kit.shutGroup('ring').add(under);
    build.day = { x: C.x, y: 6.5, z: C.z, r: 0.5, reach: 15, color: [0.7, 0.8, 1], dark: 1 }; out.glows.push(build.day);
    const fl = flames([[H.x, H.y - 0.02, H.z, 0.75, 1.2, 1], [H.x + 0.18, H.y - 0.02, H.z + 0.12, 0.5, 0.8, 0.9], [H.x - 0.18, H.y - 0.02, H.z - 0.1, 0.5, 0.9, 0.9]], ID + ':chimney:flames'); fl.visible = false; R4.flames = fl; g.add(fl);
    out.spots.push({ id: 'embers:rungs:out', x: C.x + 4.6 * Math.cos(PI / 6), z: C.z + 4.6 * Math.sin(PI / 6), y: C.shelf.y, r: 1.5, door: true, label: 'Climb out to the heath', act: (s, play) => play.enterZone('ironhaven', MOUTH.rim()) },
      { id: 'embers:rungs:up', x: C.x + 4.8 * Math.cos(2 * PI / 3), z: C.z + 4.8 * Math.sin(2 * PI / 3), y: C.foot, r: 2, door: true, label: 'Climb back to the ledge', act: (s, play) => play.enterZone(ID, { x: C.x - 4.9, z: C.z + 0.6, yaw: -PI / 2, y: 0, name: 'The chimney' }) });
  }
  /* ================ [5] the long stair ================ */
  {
    const M = new RoomMesher(3643, 1.15), y = B.y, I = frame(M, [B.x, 0], [1, 0], [0, 1]), Q = I.Q, us = []; for (let i = 0; i <= 14; i++) us.push(-Math.cos(i / 14 * PI) * 5);
    { const K = frame(M, [C.x, -7], [1, 0], [0, -1]); wall(K, { u0: -2, u1: 2, lo: -0.1, top: (u) => headAt(F1.w, u), at: [-1.8, -1.5, 1.5, 1.8, 0, -0.7, 0.7], wins: [{ ...NECK.w, deep: 0.05, open: true }], ink: [INK.wall, SURF.ruin, 0.1], trim: [INK.trim, SURF.block, 0.1], solid: false }); arch(K, NECK.w); for (const s of [-1, 1]) kit.hold(C.x + s * 1.3, -7, C.x + s * 2, -7, C.x, -9, -2, 5); }
    drawWay(M, F1, kit, { dead: true, ribs: 3.25 }); drawWay(M, F2, kit, { dead: true, ribs: 3.25 });
    /* the landing */
    for (let i = -5; i < 5; i++) for (let k = 0; k < 7; k++) { const z = B.z0 - k * 8 / 7; M.ink((i + k) % 3 ? INK.floor : INK.deep, SURF.slab, 0.14); Q([i, y, z], [i + 1, y, z], [i + 1, y, z - 8 / 7], [i, y, z - 8 / 7], [0, 1, 0]); }
    for (const [z, n, W] of [[B.z0, -1, F1], [B.z1, 1, F2]]) { const K = frame(M, [B.x, z], [1, 0], [0, n]), w = { ...W.w, y, deep: 0.3, open: true }, wins = [w]; if (n > 0) for (const u of [-3.4, 3.4]) wins.push({ x: u, y: y + B.deck + 0.35, w: 1.3, h: 1.7, rise: 0.7, deep: 0.55, open: true });
      wall(K, { u0: -5, u1: 5, lo: y - 0.1, top: (u) => bayRoof(B.x + u) + 0.02, at: us.slice(1, -1), wins, ink: [INK.wall, SURF.ruin, 0.1], trim: [INK.trim, SURF.block, 0.1], solid: false }); arch(K, w, y); wins.slice(1).forEach((q, i) => niche(K, q, i));
      for (const s of [-1, 1]) kit.hold(B.x + s * 2, z, B.x + s * 5, z, B.x, -24, y - 2, y + 8); kit.hold(B.x - 2, z, B.x + 2, z, B.x, -24, y + 2.9, y + 8); }
    for (const s of [-1, 1]) { const K = frame(M, [B.x + s * 5, -24], [0, 1], [-s, 0]), wins = s > 0 ? [-2.4, 0, 2.4].flatMap((u) => [{ x: u, y: y + 0.6, w: 1.8, h: 0.72, rise: 0.3, deep: 0.7, open: true }, { x: u, y: y + 1.75, w: 1.8, h: 0.72, rise: 0.3, deep: 0.7, open: true }]) : [];
      wall(K, { u0: -4, u1: 4, lo: y - 0.1, top: y + B.spring, wins, ink: [INK.wall, SURF.ruin, 0.1], trim: [INK.trim, SURF.block, 0.1], solid: false }); wins.forEach((q, i) => niche(K, q, i)); kit.hold(B.x + s * 5, -20, B.x + s * 5, -28, B.x, -24, y - 2, y + 8); }
    M.ink(INK.deep, SURF.stone, 0.08); for (let k = 0; k < 4; k++) for (let i = 0; i < 14; i++) { const z = -20 - k * 2, a = us[i], b = us[i + 1]; Q([a, bayRoof(B.x + a), z], [b, bayRoof(B.x + b), z], [b, bayRoof(B.x + b), z - 2], [a, bayRoof(B.x + a), z - 2], [-(a + b), -3, 0]); }
    /* the gallery over the way down, its broken parapet, and the narrow steps up to it along the west wall */
    const d = y + B.deck, w = 10; M.ink(INK.floor, SURF.slab, 0.12); Q([-5, d, B.edge], [5, d, B.edge], [5, d, B.z1], [-5, d, B.z1], [0, 1, 0]); M.ink(INK.deep, SURF.block, 0.1); Q([-3.7, d - 0.34, B.edge], [5, d - 0.34, B.edge], [5, d - 0.34, B.z1], [-3.7, d - 0.34, B.z1], [0, -1, 0], 0.7, 0.7, 0.6, 0.6); M.ink(INK.trim, SURF.block, 0.12); Q([-3.7, d - 0.34, B.edge], [5, d - 0.34, B.edge], [5, d, B.edge], [-3.7, d, B.edge], [0, 0, 1]); zone.floor(B.x, (B.edge + B.z1) / 2, w / 2, 1.1, 0, d); void w;
    for (const [a, b, h] of [[-3.6, -1.9, 0.62], [-0.9, 0.3, 0.42], [2.0, 4.9, 0.66]]) { M.ink(INK.wall, SURF.block, 0.14).box(B.x + (a + b) / 2, d + h / 2, B.edge - 0.16, (b - a) / 2, h / 2, 0.14); zone.box(B.x + (a + b) / 2, B.edge - 0.16, (b - a) / 2, 0.14, 0, d - 0.3, d + h); }
    { const n = 12, z0 = B.step[2], dz = (z0 - B.edge) / n; for (let i = 0; i < n; i++) { const h = B.deck * (i + 1) / n, z = z0 - i * dz; M.ink(i % 2 ? INK.floor : INK.trim, SURF.block, 0.12); Q([-5, y + h, z], [-3.7, y + h, z], [-3.7, y + h, z - dz], [-5, y + h, z - dz], [0, 1, 0]); Q([-5, y + h - B.deck / n, z], [-3.7, y + h - B.deck / n, z], [-3.7, y + h, z], [-5, y + h, z], [0, 0, 1], 0.6, 0.6, 0.9, 0.9); Q([-3.7, y, z], [-3.7, y, z - dz], [-3.7, y + h, z - dz], [-3.7, y + h, z], [1, 0, 0], 0.7, 0.7, 1, 1); } M.ink(INK.deep, SURF.block, 0.1); Q([-5, y, B.edge], [-3.7, y, B.edge], [-3.7, d, B.edge], [-5, d, B.edge], [0, 0, -1], 0.6, 0.6, 0.7, 0.7); }
    { const h = B.hearth; M.at(0, y, 0); hearth(M, { ...h, y: h.y - y }, 0.4, true); M.at(0, 0, 0); zone.circle(h.x, h.z, h.r + 0.2, y - 1, y + 1.1); }
    for (const [x, z] of [[-4.5, -20.6 + 0], [4.5, -20.6]]) if (x > 0) { M.at(0, y, 0); binding(M, B.x + x, z, 0.32, 0.3, 2.6, 0, [2, 5]); M.at(0, 0, 0); zone.box(B.x + x, z, 0.32, 0.3, 0, y - 1, y + 2.6); }
    for (const [x, z, r] of [[1.0, -25.4, 0.26], [1.4, -25.0, 0.18], [0.8, -24.9, 0.14], [3.9, -22, 0.2]]) boulder(M, B.x + x, y + 0.05, z, r);
    const H = B.hearth, lamps = [{ x: H.x, y: H.y + 1.3, z: H.z, p: 6.5, reach: 18 }, { x: B.x, y: d + 1.6, z: -27, p: 1.6, reach: 9 }]; for (const W of [F1, F2]) for (const s of [2, 6.5, 11]) { const [x, z] = W.to(s, 0); lamps.push({ x, y: W.y(s) + 2.1, z, p: 1.15, reach: 8 }); }
    g.add(put(M, ID + ':stair', R5, { lamps, panes: [], occ: [[B.x - 3.7, d - 0.34, B.z1, B.x + 5, d, B.edge]], base: [0.025, 0] }, kit));
    const fl = flames([[H.x, H.y - 0.02, H.z, 0.7, 1.1, 1], [H.x + 0.18, H.y - 0.02, H.z + 0.12, 0.45, 0.75, 0.9], [H.x - 0.18, H.y - 0.02, H.z - 0.1, 0.45, 0.85, 0.9]], ID + ':stair:flames'); fl.visible = false; R5.flames = fl; g.add(fl);
  }
  return out;
}
/* the dark of all that lies past the ash hall: none under the chimney's mouth, and deeper the further from it; thinner where a hearth burns */
gloomVolume({ zone: ID, x: 70.5, z: -26, hx: 30.5, hz: 33, top: 14, mouth: [C.x, C.z], ramp: [2, 15], dark: () => { const p = G.player, r = p && G.zone === ID ? [ROOMSOF.chimney, ROOMSOF.stair, ROOMSOF.wet, ROOMSOF.drip].find((q) => q && p.pos.x >= q.box[0] && p.pos.x < q.box[1] && p.pos.z >= q.box[2] && p.pos.z < q.box[3]) : null; return 0.965 - (r ? 0.165 * clamp(r.front / 20, 0, 1) : 0); } });

export const CHIMNEY = {
  id: 'chimney', floor, roof, build, opens: ['chimney'], outside: buildMouth,
  rooms: [
    { id: 'chimney', box: [39.4, 59.2, -7, 6.9], tall: [-15, 40], hearth: { ...C.hearth } },
    { id: 'stair', box: [44.5, 56.3, -41, -7], hearth: { ...B.hearth }, dead: [
      { x: 51.8, z: -21.8, yaw: 0, y: B.y, sight: 15 }, { x: 50.8, z: -31.5, yaw: PI, y: F2.y(3.5), sight: 14 }, { x: 51.4, z: -27, yaw: PI, y: B.y + B.deck, sight: 13, throws: true }] },
  ],
  draughts: [{ x: C.x, z: C.z, hx: 6.3, hz: 6.3, to: [0.5, -0.6], y: [-2, 12] }],
  plan: [[39.4, -1.3, 44.4, 1.3], [46, -4.4, 54.8, 4.4], [49.1, -7, 51.7, -4], [48.4, -20, 52.4, -7], [45.4, -28, 55.4, -20], [48.4, -41, 52.4, -28]],
  tick(p, dt) {
    const u = ROOMSOF.chimney.u.uSkyIn.value, k = 1.5; u.set(DAY.col.x * k, DAY.col.y * k, DAY.col.z * k); if (build.sky) build.sky.color.setRGB(DAY.col.x * 1.15, DAY.col.y * 1.15, DAY.col.z * 1.15);
    const d = build.day; if (d) { d.color[0] = 0.1 + 0.7 * DAY.col.x; d.color[1] = 0.12 + 0.72 * DAY.col.y; d.color[2] = 0.16 + 0.75 * DAY.col.z; d.r = 0.1 + 0.4 * DAY.k; }
    /* what blows in from the heath falls through the daylight, close under the mouth and by the rungs: there is a way in up there */
    if (p.pos.y > -16 && p.pos.x > 38 && p.pos.x < 60 && p.pos.z > -8) for (let i = 0; i < 2; i++) if (Math.random() < dt * 9) { const a = Math.random() * 2 * PI, r = C.mouth * Math.sqrt(Math.random()), q = 0.35 + 0.5 * DAY.k; G.fx.soft.emit(C.x + Math.cos(a) * r, C.top - 0.6, C.z + Math.sin(a) * r, (Math.random() - 0.5) * 0.5, -1.1 - Math.random() * 0.8, (Math.random() - 0.5) * 0.5, 8, 0.05 + 0.05 * Math.random(), q, q, q * 0.98, 0.8, 0.02, 0.15, 0); }
    /* a leap that goes up through the mouth goes out by it */
    if (p.pos.y > 6.4 && p.vel.y > 2 && !p.dead && rho(p.pos.x, p.pos.z) < C.mouth && G.control) import('../game/play.js').then((m) => m.enterZone('ironhaven', MOUTH.rim()));
  },
  jumps: ({ seasoned, S }) => {
    const wings = () => { S.c.leap = S.c.glide = true; S.c.bonus.mp = 160; };   /* the great jump and the glide, which only a jump-in gives so far */
    const row = (name, what, say, at, y, setup) => ({ name: 'The Crypt of Embers: ' + name, what, hour: 11.5, zone: ID, say, at, y, setup: () => { seasoned(); ready(setup); wings(); } });
    return {
      'ironhaven-embers-chimney': row('the chimney', 'The ash hall is lit and won, and the fall of rock at its far end is gone. Through it is an old chimney, open to the sky, with a ledge round one side and a long drop to an iron grate. The wind in it puts your torch out if you run. Its fire is on a shelf high over you: a great jump reaches it, and so do the rungs from the chimney’s mouth outside on the heath.', 'The way on is open. In the chimney, walk, or the wind takes your torch.', [33.6, 0.2, -PI / 2], 0, ['ash']),
      'ironhaven-embers-stair': row('the long stair', 'At the top of a long stair going down. Two of the dead are on it, and one stands on a gallery over the landing and throws fire. The landing’s own hearth stands in the open between them. Until it burns they all get up again.', 'Light the fire on the landing. One of them throws from above it.', [50.4, -7.6, 0], 0, ['ash']),
      'ironhaven-embers-mouth': { name: 'The Crypt of Embers: the chimney’s mouth', what: 'On the heath east of the road by day, in front of an old round stack of stone, seventy metres west of the crypt’s door. Broken steps go up it. It is the top of the crypt’s chimney: rungs go down inside to a fire nobody can reach from below without a great jump. Light it, and smoke stands over the heath.', hour: 15.5, zone: 'ironhaven', say: 'Climb the broken side of the stack and look in.', at: [MOUTH.x + 11, MOUTH.z + 4.5, 1.2], setup() { seasoned(); ready(['ash']); wings(); } },
    };
  },
};
