/* global THREE */
/* Inside the Furnace House (Session 3584): what moves in it. Only `ironhaven-rooms-furnace.js` calls this.
   One stream of water does all the work: it falls on THE WHEEL, whose shaft carries
     a crank at its south end, which rocks a beam, which lifts and presses THE BELLOWS, one filling as the other blows;
     two cams at its north end, which press down the tail of THE HAMMER and let it go.
   So all of them keep one time, `TURN`, and the furnace's fire answers the bellows. THE CRANE fills its ladle at the
   basin and pours it into one of three moulds in turn, and THE SKIP runs from the hopper to the furnace's throat and back.
   Everything is read off the game's clock and never counted up, so a dropped frame changes nothing.
   NOTHING HERE CAN CRUSH OR HOLD ANYBODY. The bellows' boards and the hammer are stood on, and carry whoever stands there; what is under
   them is solid at every moment, so nobody can be there; the ladle and the skip pass over the head, and the ladle
   comes down only behind the basin's own kerb, where it is solid */
import { G } from '../game/ctx.js';
import { smooth, lerp } from '../core/util.js';
import { U } from '../render/shared.js';
import { SURF } from './kit.js';
import { frame, roll } from './ironhaven-garrison-kit.js';
import { RoomMesher, finish, surface } from './ironhaven-rooms-light.js';
import { BLOW, Hot, RUN, STILL } from './ironhaven-rooms-furnace-fire.js';

const TAU = Math.PI * 2;
export const TURN = 5.4;
export const WHEEL = { x: 17.6, y: 3.3, z: -12.5, r: 2.9, half: 0.55 };
export const BEL = { x: 7.9, y: 1.5, L: 5.7, hw: 1.35, z: [-3.3, -7.3], mid: 3.25, amp: 1.35 };
export const ROCK = { x: 13.55, y: 6.3, z: -5.3, arm: 2 };
export const HAM = { x: 14.9, y: 2.72, z: -19.5, head: 3.3, tail: 1.8, up: 0.36, anvil: 1.0 };
export const CRANE = { x: -10.5, z: -14, reach: 6.4, h: 8.1, basin: [-5.2, -10.4], at: -0.596, moulds: [2.68, 2.4, 2.1], top: 1.9, round: 48 };
/* where hot iron is put in water: the trough at the smiths' end */
export const QUENCH = { x: 9.3, z: -21.4, round: 23 };
export const SKIP = { z0: -18.6, z1: -7.7, y: 17.35, hang: 1.35, round: 32.4 };
export const mouldAt = (i) => [CRANE.x + Math.cos(CRANE.moulds[i]) * CRANE.reach, CRANE.z - Math.sin(CRANE.moulds[i]) * CRANE.reach];
const HUE = { oak: 0x4a3220, oak2: 0x3a2718, oak3: 0x5a3f28, iron: 0x2b2926, iron2: 0x3d3a36, worn: 0x5f5b55, hide: 0x4b2f20, hide2: 0x3a2418, brass: 0x7d6233, stone: 0x6a645a };

/* the room's own surface, its grain laid by the thing's own corners, so that it does not slide over what moves */
function moving(lit) {
  const m = surface('furnace:moving'), first = m.onBeforeCompile, u = m.userData.u; for (const k in u) u[k] = lit.userData.u[k];
  m.onBeforeCompile = (sh, r) => { first(sh, r); sh.vertexShader = sh.vertexShader.replace('varying vec2 vSurf;', 'varying vec2 vSurf; varying vec3 vOwn;').replace('vSurf = aSurf;', 'vSurf = aSurf; vOwn = position;'); sh.fragmentShader = sh.fragmentShader.replace('varying vec2 vSurf;', 'varying vec2 vSurf; varying vec3 vOwn;').replace('vec3 wp = vWPos;', 'vec3 wp = vOwn;'); };
  return m;
}
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
function put(m, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { _e.set(rx, ry, rz, 'YXZ'); m.matrix.compose(_p.set(x, y, z), _q.setFromEuler(_e), _s.set(sx, sy, sz)); m.matrixWorldNeedsUpdate = true; }
/* a rod, a metre long as it is made, set from a to b */
function span(m, ax, ay, az, bx, by, bz) { _a.set(ax, ay, az); _b.set(bx, by, bz).sub(_a); const l = _b.length(); m.matrix.compose(_a, _q.setFromUnitVectors(UP, _b.divideScalar(l)), _s.set(1, l, 1)); m.matrixWorldNeedsUpdate = true; }

/* how far up the hammer is, 0 to 1, `u` its beat: the cam takes the tail, bears it down, and lets go */
const helve = (u) => (u < 0.4 ? 0 : u < 0.62 ? smooth(0.38, 0.62, u) : u < 0.68 ? 1 - ((u - 0.62) / 0.06) ** 2 : 0.05 * Math.max(0, Math.sin((u - 0.68) / 0.05 * Math.PI)) * (u < 0.73 ? 1 : 0));
export const STRUCK = 0.68;

export function works(g, zone, lit, L) {
  const mat = moving(lit), M_ = (seed) => { const M = new RoomMesher(seed, 0.8), K = frame(M, null, true); K.at(0, 0, 0); return [M, K]; };
  /* a thing made about its own middle, lit as it would be where it stands */
  const made = (M, name, x, y, z, base = [0.12, 0.09]) => { const m = finish(M, 'iron-furnace:' + name, { lamps: L.lamps.map((l) => ({ ...l, x: l.x - x, y: l.y - y, z: l.z - z })), panes: L.panes.map((w) => ({ ...w, y: w.y - y, o: [w.o[0] - x, w.o[1] - z] })), occ: L.occ.map((b) => [b[0] - x, b[1] - y, b[2] - z, b[3] - x, b[4] - y, b[5] - z]), base }, mat); L.soft(m); g.add(m); return m; };
  const again = (m) => { const n = new THREE.Mesh(m.geometry, m.material); n.name = m.name; n.castShadow = n.receiveShadow = true; n.matrixAutoUpdate = false; g.add(n); return n; };

  /* ---- the wheel, its shaft, the crank and the cams: one body, turning about z ---- */
  const wheel = (() => {
    const [M, K] = M_(35841), { x, y, z, r, half } = WHEEL, ring = (R0, R1, z0, z1, n = 28) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, p = (q, t, w) => [Math.cos(t) * q, Math.sin(t) * q, w], m = (a + b) / 2, o = [Math.cos(m), Math.sin(m), 0]; K.Q(p(R1, a, z0), p(R1, b, z0), p(R1, b, z1), p(R1, a, z1), o); K.Q(p(R0, a, z0), p(R0, b, z0), p(R0, b, z1), p(R0, a, z1), o.map((v) => -v)); for (const [w, s] of [[z0, -1], [z1, 1]]) K.Q(p(R0, a, w), p(R0, b, w), p(R1, b, w), p(R1, a, w), [0, 0, s]); } };
    for (const s of [-1, 1]) { M.ink(HUE.oak3, SURF.wood, 0.14); ring(r - 0.42, r, s * half - 0.06, s * half + 0.06); M.ink(HUE.iron, SURF.plain, 0.05); ring(r - 0.02, r + 0.03, s * half - 0.08, s * half + 0.08); ring(0.42, 0.56, s * half - 0.09, s * half + 0.09, 14); }
    M.ink(HUE.oak2, SURF.wood, 0.12); ring(r - 0.46, r - 0.4, -half, half);
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, c = [Math.cos(a), Math.sin(a)], d = [Math.cos(a + 0.17), Math.sin(a + 0.17)]; M.ink(HUE.oak, SURF.wood, 0.14); for (const s of [-1, 1]) K.Q([c[0] * (r - 0.4), c[1] * (r - 0.4), -half], [c[0] * (r - 0.4), c[1] * (r - 0.4), half], [d[0] * r, d[1] * r, half], [d[0] * r, d[1] * r, -half], [-c[1] * s, c[0] * s, 0]); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, c = [Math.cos(a), Math.sin(a)]; for (const s of [-1, 1]) { M.ink(HUE.oak, SURF.wood, 0.1); K.tube([c[0] * 0.4, c[1] * 0.4, s * half], [c[0] * (r - 0.4), c[1] * (r - 0.4), s * half], 0.1, 0.085, 4); } }
    M.ink(HUE.oak2, SURF.wood, 0.08); K.tube([0, 0, 5.05], [0, 0, -8.1], 0.27, 0.27, 12); M.ink(HUE.iron2, SURF.plain, 0.05); for (const w of [4.7, 3.0, 0.9, -0.9, -3.2, -5.6, -6.3, -7.7]) K.tube([0, 0, w - 0.09], [0, 0, w + 0.09], 0.31, 0.31, 12);
    /* the crank, a plate and its pin */
    K.tube([0, 0, 4.95], [0, 0, 5.12], 0.52, 0.52, 14); K.tube([0, 0, 5.03], [BEL.amp, 0, 5.03], 0.17, 0.13, 6); M.ink(HUE.worn, SURF.plain, 0.05); K.tube([BEL.amp, 0, 4.95], [BEL.amp, 0, 5.36], 0.09, 0.09, 8);
    /* the cams */
    const cz = HAM.z - z; M.ink(HUE.iron2, SURF.plain, 0.05); K.tube([0, 0, cz - 0.26], [0, 0, cz + 0.26], 0.6, 0.6, 16); for (const s of [0, 1]) { const a = s * Math.PI, c = Math.cos(a), d = Math.sin(a), P = (u, v, w) => [c * u - d * v, d * u + c * v, w]; for (const [w, k] of [[cz - 0.2, -1], [cz + 0.2, 1]]) { K.T(P(0.5, -0.4, w), P(1.15, 0.02, w), P(0.5, 0.3, w), [0, 0, k]); } K.Q(P(0.5, -0.4, cz - 0.2), P(1.15, 0.02, cz - 0.2), P(1.15, 0.02, cz + 0.2), P(0.5, -0.4, cz + 0.2), [d, -c, 0]); K.Q(P(0.5, 0.3, cz - 0.2), P(1.15, 0.02, cz - 0.2), P(1.15, 0.02, cz + 0.2), P(0.5, 0.3, cz + 0.2), [-d, c, 0]); }
    return made(M, 'wheel', x, y, z);
  })();

  /* ---- the bellows ---- */
  const boards = [], skins = [], segs = [];
  { let [M, K] = M_(35842); const { L: l, hw } = BEL; M.ink(HUE.oak3, SURF.wood, 0.12); for (let i = 0; i < 7; i++) { const a = -hw + i * hw * 2 / 7; K.B(-0.1, l, 0, 0.13, a + 0.008, a + hw * 2 / 7 - 0.008); } M.ink(HUE.oak2, SURF.wood, 0.08); for (const u of [0.5, 2.1, 3.7, 5.2]) K.B(u - 0.12, u + 0.12, 0.13, 0.27, -hw, hw); M.ink(HUE.iron, SURF.plain, 0.05); for (const s of [-1, 1]) K.B(-0.1, l + 0.02, 0.1, 0.2, s * hw - 0.05, s * hw + 0.05); K.B(l - 0.04, l + 0.06, -0.02, 0.2, -hw - 0.05, hw + 0.05); for (const u of [0.5, 2.1, 3.7, 5.2]) for (let i = 0; i < 6; i++) M.box(u, 0.29, -hw + 0.25 + i * 0.44, 0.03, 0.03, 0.03);
    M.ink(HUE.worn, SURF.plain, 0.05); K.B(l - 0.36, l - 0.14, 0.2, 0.5, -0.12, 0.12);
    /* the weights that press it down */
    for (const [u, w, a] of [[4.45, -0.72, 0.06], [4.4, 0.7, -0.05]]) { M.ink(HUE.stone, SURF.stone, 0.08); M.box(u, 0.42, w, 0.4, 0.28, 0.36, a); M.ink(HUE.iron, SURF.plain, 0.04); K.B(u - 0.05, u + 0.05, 0.13, 0.73, w - 0.4, w + 0.4); }
    const b = made(M, 'board', BEL.x, BEL.y + 0.9, -5.3); boards.push(b, again(b));
    /* the skin between the boards, in folds: made as a wedge that opens a metre a metre, and drawn as far open as it is */
    [M, K] = M_(35843); M.cell = 0; const F = 9; for (const s of [-1, 1]) for (let j = 0; j < F; j++) for (let i = 0; i < 12; i++) { const y0 = j / F, y1 = (j + 0.5) / F, y2 = (j + 1) / F, u0 = i / 12 * l, u1 = (i + 1) / 12 * l, o = hw - 0.02, n = hw - 0.24; M.ink(j % 2 ? HUE.hide : HUE.hide2, SURF.plain, 0.1); K.Q([u0, u0 * y0, s * o], [u1, u1 * y0, s * o], [u1, u1 * y1, s * n], [u0, u0 * y1, s * n], [0, 0.6, s], 1, 1, 0.45, 0.45); K.Q([u0, u0 * y1, s * n], [u1, u1 * y1, s * n], [u1, u1 * y2, s * o], [u0, u0 * y2, s * o], [0, -0.6, s], 0.45, 0.45, 0.9, 0.9); }
    for (let j = 0; j < F; j++) for (let i = 0; i < 6; i++) { const a = -hw + i * hw / 3, b2 = a + hw / 3, y0 = j / F * l, y1 = (j + 0.5) / F * l, y2 = (j + 1) / F * l; M.ink(j % 2 ? HUE.hide : HUE.hide2, SURF.plain, 0.1); K.Q([l - 0.02, y0, a], [l - 0.02, y0, b2], [l - 0.24, y1, b2], [l - 0.24, y1, a], [1, 0.5, 0], 1, 1, 0.45, 0.45); K.Q([l - 0.24, y1, a], [l - 0.24, y1, b2], [l - 0.02, y2, b2], [l - 0.02, y2, a], [1, -0.5, 0], 0.45, 0.45, 0.9, 0.9); }
    const sk = made(M, 'skin', BEL.x, BEL.y + 0.9, -5.3); skins.push(sk, again(sk)); }
  const tan = [0, 0], cos = [1, 1];
  BEL.z.forEach((z, i) => { const n = 5; for (let k = 0; k < n; k++) segs.push({ i, u: k / n * BEL.L, it: zone.box(BEL.x + (k + 0.5) / n * BEL.L * 0.95, z, BEL.L * 0.475 / n, BEL.hw, 0, 0, BEL.y) }); const f = zone.floor(BEL.x + BEL.L / 2, z, BEL.L / 2 + 0.1, BEL.hw + 0.05, 0, (lx) => BEL.y + 0.15 + Math.max(0, lx + BEL.L / 2) * tan[i]); f.in = (lx) => lx + BEL.L / 2 < BEL.L * cos[i] + 0.1; });

  /* ---- the beam that rocks, on its own shaft across, and the rods ---- */
  const rock = (() => { const [M, K] = M_(35844), a = ROCK.arm; M.ink(HUE.oak, SURF.wood, 0.1); for (const s of [-1, 1]) K.tube([0, 0, 0], [0, 0, s * (a + 0.2)], 0.23, 0.16, 4); M.ink(HUE.iron2, SURF.plain, 0.05); K.tube([-0.5, 0, 0], [4.35, 0, 0], 0.14, 0.14, 10); K.tube([-0.28, 0, 0], [0.28, 0, 0], 0.36, 0.36, 12); for (const s of [-1, 1]) K.tube([-0.16, 0, s * a], [0.16, 0, s * a], 0.21, 0.21, 10); K.tube([4.05, 0, 0], [4.05, 0, -a], 0.17, 0.12, 4); K.tube([3.9, 0, -a], [4.2, 0, -a], 0.17, 0.17, 10); K.tube([3.88, 0, 0], [4.22, 0, 0], 0.3, 0.3, 12); M.ink(HUE.iron, SURF.plain, 0.05); for (const s of [-1, 1]) for (const u of [0.7, 1.4]) K.B(-0.22, 0.22, -0.24, 0.24, s * u - 0.05, s * u + 0.05); return made(M, 'beam', ROCK.x, ROCK.y, ROCK.z); })();
  const rod = (() => { const [M, K] = M_(35845); M.cell = 0; M.ink(HUE.worn, SURF.plain, 0.05); K.tube([0, 0, 0], [0, 1, 0], 0.05, 0.05, 8); return made(M, 'rod', 14.5, 5, -5); })(), rods = [rod, again(rod), again(rod)];

  /* ---- the tilt hammer ---- */
  const ham = (() => { const [M, K] = M_(35846), H = HAM; M.ink(HUE.oak, SURF.wood, 0.1); K.tube([-H.head + 0.2, 0.05, 0], [H.tail, 0, 0], 0.32, 0.26, 4); M.ink(HUE.iron, SURF.plain, 0.05); for (const u of [-2.3, -1.6, -0.8, 0.7]) K.B(u - 0.07, u + 0.07, -0.27, 0.3, -0.27, 0.27); K.B(H.tail - 0.3, H.tail + 0.06, 0.12, 0.3, -0.24, 0.24); M.ink(HUE.iron2, SURF.plain, 0.05); K.tube([0, 0, -0.75], [0, 0, 0.75], 0.17, 0.17, 10); K.B(-H.head - 0.42, -H.head + 0.42, -1.05, 0.55, -0.42, 0.42); M.ink(HUE.worn, SURF.plain, 0.05); K.B(-H.head - 0.34, -H.head + 0.34, H.anvil + 0.62 - H.y - 0.48, -1.05, -0.34, 0.34); for (const y of [-0.7, 0.3]) K.B(-H.head - 0.46, -H.head + 0.46, y, y + 0.09, -0.46, 0.46); return made(M, 'hammer', H.x, H.y, H.z); })();
  let up = 0; const hx = HAM.x - HAM.head;
  const headBox = zone.box(hx, HAM.z, 0.5, 0.46, 0, HAM.anvil - 0.1, 3), helveBox = zone.box(HAM.x - 0.6, HAM.z, 2.4, 0.3, 0, 0, 2.6); zone.floor(hx, HAM.z, 0.5, 0.48, 0, () => HAM.y + 0.55 + HAM.head * Math.sin(up * HAM.up)); zone.floor(HAM.x - 0.6, HAM.z, 2.4, 0.3, 0, (lx) => HAM.y + 0.27 - (lx - 0.6) * Math.tan(up * HAM.up));

  /* ---- the crane and its ladle ---- */
  const C = CRANE, jib = (() => { const [M, K] = M_(35847); M.ink(HUE.oak, SURF.wood, 0.1); K.B(-0.3, 0.3, 0.5, C.h + 1.1, -0.3, 0.3); K.tube([-1.7, C.h - 0.25, 0], [C.reach + 0.55, C.h - 0.25, 0], 0.27, 0.23, 4); K.tube([0.2, 3.1, 0], [C.reach - 1.2, C.h - 0.45, 0], 0.22, 0.19, 4); M.ink(HUE.iron, SURF.plain, 0.05); for (const y of [0.55, 2.9, 5.6, C.h - 0.62]) K.B(-0.36, 0.36, y, y + 0.18, -0.36, 0.36); for (const s of [-1, 1]) K.tube([0, C.h + 1.05, s * 0.12], [C.reach + 0.3, C.h, s * 0.12], 0.035, 0.035, 6); K.tube([0, C.h + 1.05, 0], [-1.6, C.h, 0], 0.035, 0.035, 6); M.ink(HUE.iron2, SURF.plain, 0.05); K.tube([C.reach, C.h - 0.62, -0.13], [C.reach, C.h - 0.62, 0.13], 0.34, 0.34, 14); K.tube([0.55, 1.35, -0.42], [0.55, 1.35, 0.42], 0.24, 0.24, 12); for (const s of [-1, 1]) { for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, b = (i + 1) / 14 * TAU, q = (t, r) => [0.55 + Math.cos(t) * r, 1.35 + Math.sin(t) * r, s * 0.5]; K.tube(q(a, 0.42), q(b, 0.42), 0.035, 0.035, 5); if (i % 3 === 0) K.tube(q(a, 0), q(a, 0.42), 0.025, 0.025, 4); } K.tube([0.55, 1.35, s * 0.55], [0.55 + 0.42, 1.35, s * 0.55], 0.03, 0.03, 5); } M.ink(HUE.stone, SURF.stone, 0.08); K.B(-1.75, -1.0, C.h - 1.35, C.h - 0.45, -0.42, 0.42); return made(M, 'jib', C.x, 0, C.z); })();
  const LAD = { r: 0.52, h: 0.86 }, ladle = (() => { const [M, K] = M_(35848), r = LAD.r; M.cell = 0; M.ink(HUE.iron2, SURF.plain, 0.06); M.drum(0, 0, 0, r * 0.8, r, LAD.h, 18, false, 0.8); M.ink(0x1c1613, SURF.plain, 0.05); for (let i = 0; i < 18; i++) { const p = (k, q, y) => [Math.cos(k / 18 * TAU) * q, y, Math.sin(k / 18 * TAU) * q], m = p(i + 0.5, 1, 0); K.Q(p(i, r * 0.88, LAD.h * 0.5), p(i + 1, r * 0.88, LAD.h * 0.5), p(i + 1, r * 0.92, LAD.h), p(i, r * 0.92, LAD.h), [-m[0], 0, -m[2]]); K.Q(p(i, r * 0.92, LAD.h), p(i + 1, r * 0.92, LAD.h), p(i + 1, r, LAD.h), p(i, r, LAD.h), [0, 1, 0]); K.T([0, 0, 0], p(i, r * 0.8, 0), p(i + 1, r * 0.8, 0), [0, -1, 0]); } M.ink(HUE.iron, SURF.plain, 0.05); for (const y of [0.18, 0.62]) M.drum(0, y, 0, r * (0.84 + y * 0.2), r * (0.86 + y * 0.2), 0.08, 18, false); K.B(r - 0.06, r + 0.26, LAD.h - 0.1, LAD.h, -0.13, 0.13); for (const s of [-1, 1]) K.tube([0, 0.56, s * r * 0.9], [0, 0.56, s * (r + 0.16)], 0.06, 0.06, 7); return made(M, 'ladle', -8, 1, -12, [0.3, 0.1]); })();
  const bail = (() => { const [M, K] = M_(35849), r = LAD.r + 0.1; M.cell = 0; M.ink(HUE.iron, SURF.plain, 0.05); for (const s of [-1, 1]) K.tube([0, 0.56, s * r], [0, 1.45, s * r], 0.035, 0.035, 5); K.tube([0, 1.45, -r], [0, 1.45, r], 0.045, 0.045, 5); K.tube([0, 1.45, 0], [0, 1.75, 0], 0.05, 0.05, 6); return made(M, 'bail', -8, 2, -12, [0.3, 0.1]); })();
  const chain = (() => { const [M, K] = M_(35850); M.cell = 0; M.ink(HUE.iron2, SURF.plain, 0.12); for (let i = 0; i < 40; i++) { const a = i / 40; if (i % 2) K.B(-0.045, 0.045, a, a + 0.03, -0.015, 0.015); else K.B(-0.015, 0.015, a, a + 0.03, -0.045, 0.045); } return made(M, 'chain', -8, 5, -13); })();
  const hot = new Hot().disc(0, LAD.h * 0.82, 0, LAD.r * 0.9, 1, STILL).mesh('iron-furnace:ladle:iron'), pour = new Hot().tube([[0, 0, 0], [0.02, -0.18, 0], [0.03, -0.5, 0], [0.03, -1, 0]], (t) => 0.1 - 0.035 * t, 1).mesh('iron-furnace:pour'); g.add(hot, pour);
  const ladleSolid = zone.circle(C.basin[0], C.basin[1], LAD.r + 0.08, -5, -4);
  /* where it is in its round: [seconds, swung 0..1, foot's height, tipped, how full]; every round takes the next mould */
  const HI = 2.85, POUR = 2.45, WAY = [[0, 0, 0.32, 0, 0.1], [6, 0, 0.32, 0, 1], [11, 0, HI, 0, 1], [20, 1, HI, 0, 1], [22, 1, POUR, 0, 1], [24, 1, POUR, 0.6, 1], [30, 1, POUR, 1, 0.1], [31.5, 1, POUR, 0, 0.1], [33, 1, HI, 0, 0.1], [42, 0, HI, 0, 0.1], [47, 0, 0.32, 0, 0.1], [48, 0, 0.32, 0, 0.1]];
  const crane = { up: 0, pouring: false, hoist: false, x: 0, y: 0, z: 0 };
  const at = (t) => { let i = 1; while (i < WAY.length - 1 && t > WAY[i][0]) i++; const a = WAY[i - 1], b = WAY[i], k = smooth(a[0], b[0], t); return [1, 2, 3, 4].map((j) => lerp(a[j], b[j], k)); };

  /* ---- the skip on its rail ---- */
  const skip = (() => { const [M, K] = M_(35851); M.cell = 0; const [w, h, d] = [0.5, 0.7, 0.55]; M.ink(HUE.oak, SURF.wood, 0.12); for (const s of [-1, 1]) { K.Q([-w, 0, s * d * 0.8], [w, 0, s * d * 0.8], [w, h, s * d], [-w, h, s * d], [0, 0, s]); K.Q([-w, 0, s * d * 0.72], [w, 0, s * d * 0.72], [w, h, s * d * 0.92], [-w, h, s * d * 0.92], [0, 0, -s]); K.Q([s * w, 0, -d * 0.8], [s * w, 0, d * 0.8], [s * w, h, d], [s * w, h, -d], [s, 0, 0]); K.Q([s * (w - 0.05), 0, -d * 0.8], [s * (w - 0.05), 0, d * 0.8], [s * (w - 0.05), h, d], [s * (w - 0.05), h, -d], [-s, 0, 0]); } K.B(-w, w, 0, 0.05, -d * 0.8, d * 0.8); M.ink(HUE.iron, SURF.plain, 0.05); for (const y of [0.1, 0.56]) K.B(-w - 0.02, w + 0.02, y, y + 0.07, -d * (0.83 + y * 0.25), d * (0.83 + y * 0.25), 1, 3); const m = made(M, 'skip', 0, 16, -13); return m; })();
  const heap = (() => { const [M, K] = M_(35852); M.cell = 0; for (let i = 0; i < 26; i++) { M.ink([0x4a3026, 0x3a2a24, 0x57392b, 0x1a1818][i % 4], SURF.plain, 0.2); const a = roll(i, 1) * TAU, r = roll(i, 2) * 0.3; M.box(Math.cos(a) * r, 0.62 + (0.3 - r) * 0.5, Math.sin(a) * r, 0.08 + roll(i, 3) * 0.05, 0.07, 0.08, a); } void K; return made(M, 'skip:ore', 0, 16, -13); })();
  const truck = (() => { const [M, K] = M_(35853); M.cell = 0; M.ink(HUE.iron2, SURF.plain, 0.05); K.B(-0.2, 0.2, 0.05, 0.2, -0.45, 0.45); for (const s of [-1, 1]) for (const e of [-1, 1]) K.tube([e * 0.17, 0.0, s * 0.3], [e * 0.11, 0.0, s * 0.3], 0.13, 0.13, 10); for (const e of [-1, 1]) { K.tube([e * 0.56, -SKIP.hang + 0.42, 0], [e * 0.56, -0.25, 0], 0.03, 0.03, 5); K.tube([e * 0.56, -0.25, 0], [e * 0.2, 0.08, 0], 0.03, 0.03, 5); } return made(M, 'skip:truck', 0, 17, -13); })();
  const sk = { tip: 0, z: 0, going: 0 };

  /* the water on the wheel: pale and cold, the one thing here that is not lit by the fire. Down off the launder's end, and
     over the wheel's falling side into its pit */
  { const P = [], A = [], I = [], { x, y, z, r, half } = WHEEL, row = (px, py, v) => { for (const s of [-1, 1]) { P.push(px, py, z + s * (half - 0.04)); A.push(s, v); } }; let v = 0; row(x - 0.7, y + r + 0.55, 0); row(x - 1.0, y + r + 0.5, 0.4); for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 + 0.42 + i / 12 * 2.0; row(x + Math.cos(a) * (r + 0.09), y + Math.sin(a) * (r + 0.09), 0.9 + i * 0.5); } row(x - r * 0.72, 0.5, 7.4); v = P.length / 6; for (let i = 0; i + 1 < v; i++) I.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('aW', new THREE.Float32BufferAttribute(A, 2)); q.setIndex(I); const m = new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, noiseTex: U.noiseTex, uSky: mat.userData.u.uSkyIn }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'attribute vec2 aW; varying vec2 vW; void main() { vW = aW; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uTime; uniform sampler2D noiseTex; uniform vec3 uSky; varying vec2 vW; void main() { float a = texture2D(noiseTex, vec2(vW.x * 0.6, vW.y * 0.16 - uTime * 0.55)).r, b = texture2D(noiseTex, vec2(vW.x * 1.7, vW.y * 0.3 - uTime * 0.9)).g, k = smoothstep(0.3, 0.75, a * 0.6 + b * 0.55) * smoothstep(1.0, 0.8, abs(vW.x)); gl_FragColor = vec4(vec3(0.1, 0.085, 0.07) + uSky * 0.075 + vec3(0.05, 0.035, 0.02), 0.25 + 0.6 * k); }' })); m.name = 'iron-furnace:water'; m.matrixAutoUpdate = false; g.add(m); }
  const hits = { hammer: -1, breath: -1, pawl: -1, skip: -1, pour: -1, chain: -1, swing: -1, quench: -1 }, one = (k, n, fn) => { if (hits[k] !== n) { if (hits[k] >= 0 && Math.abs(hits[k] - n) <= 1) fn(); hits[k] = n; } };
  /* from the gallery it is all a floor away, under the roar (Session 3621) */
  const say = (n, vol, pitch, x, y, z) => { if (G.sound && G.sound.play) G.sound.play(n, { vol: vol * (1 - 0.5 * Math.min(1, Math.max(0, (G.player.pos.y - 3) / 8))), pitch, at: { x, y, z } }); }, R = Math.random;
  const spark = (x, y, z, n, sp, rise, c = [2.0, 0.8, 0.2]) => { if (!G.fx || G.noDraw) return; for (let i = 0; i < n; i++) { const a = R() * TAU, v = sp * (0.3 + R() * 0.7); G.fx.glow.emit(x, y, z, Math.cos(a) * v, rise * (0.3 + R()), Math.sin(a) * v, 0.35 + R() * 0.7, 0.045 + R() * 0.035, c[0], c[1], c[2], 1, 9, 0.6); } };
  let last = -1; const S = { crane, skip: sk, tan, get up() { return up; }, boards, segs, ladleSolid, set, tick };

  /* everything where the clock `t` has it */
  function set(t) {
    if (t === last) return; last = t; const phi = t / TURN * TAU, s = Math.sin(phi), beat = (t / TURN * 2) % 1;
    put(wheel, WHEEL.x, WHEEL.y, WHEEL.z, 0, 0, phi);
    [1, -1].forEach((e, i) => { const y = BEL.mid - e * s * BEL.amp, sn = (y - BEL.y) / BEL.L, th = Math.asin(sn), z = BEL.z[i]; tan[i] = Math.tan(th); cos[i] = Math.cos(th); put(boards[i], BEL.x, BEL.y, z, 0, 0, th); put(skins[i], BEL.x, BEL.y - 0.02, z, 0, 0, 0, cos[i], sn, 1);
      const zb = ROCK.z - Math.cos(Math.asin(e * -s * BEL.amp / ROCK.arm)) * ROCK.arm * -e; span(rods[i], BEL.x + (BEL.L - 0.25) * cos[i], y + 0.3, z, ROCK.x, ROCK.y - e * s * BEL.amp, zb); });
    for (const q of segs) q.it.y1 = BEL.y + q.u * tan[q.i];
    const al = Math.asin(s * BEL.amp / ROCK.arm); put(rock, ROCK.x, ROCK.y, ROCK.z, al, 0, 0);
    span(rods[2], WHEEL.x + Math.cos(phi) * BEL.amp, WHEEL.y + s * BEL.amp, WHEEL.z + 5.2, WHEEL.x, ROCK.y + s * BEL.amp, ROCK.z - Math.cos(al) * ROCK.arm);
    BLOW.value = 0.5 + 0.5 * Math.sin(phi * 2 - 0.6);
    up = helve(beat); put(ham, HAM.x, HAM.y, HAM.z, 0, 0, -up * HAM.up); const lift = HAM.head * Math.sin(up * HAM.up); headBox.y1 = HAM.y + 0.5 + lift; helveBox.y1 = HAM.y - 0.1;
    /* the crane */
    const n = Math.floor(t / C.round), u = t - n * C.round, [sw, y, tip, full] = at(u), yaw = lerp(C.at, C.moulds[((n % 3) + 3) % 3], sw), c = Math.cos(yaw), d = Math.sin(yaw), x = C.x + c * C.reach, z = C.z - d * C.reach, a = -tip * (1.25 + (1 - full) * 0.5);
    put(jib, C.x, 0, C.z, 0, yaw); put(bail, x, y, z, 0, yaw); _e.set(0, yaw, a, 'YXZ'); _q.setFromEuler(_e); _p.set(0, 0.56, 0).applyQuaternion(_q); ladle.matrix.compose(_a.set(x - _p.x, y + 0.56 - _p.y, z - _p.z), _q, _s.set(1, 1, 1)); ladle.matrixWorldNeedsUpdate = true;
    put(chain, x, y + 1.7, z, 0, yaw, 0, 1, C.h - 0.95 - y - 1.7, 1); hot.visible = full > 0.15; hot.matrix.compose(_b.set(x, y + 0.56 + (LAD.h * 0.82 - 0.56) * 0 - 0.56 + (full - 1) * 0.3 * (1 - tip), z), _q.identity(), _s.set(1 - 0.25 * tip, 1, 1 - 0.25 * tip)); hot.matrixWorldNeedsUpdate = true; if (tip > 0.35) hot.visible = false;
    crane.pouring = tip > 0.42 && full > 0.14 && u < 30.5; pour.visible = crane.pouring; if (crane.pouring) { const lx = x + c * (LAD.r * 0.45 + 0.12), lz = z - d * (LAD.r * 0.45 + 0.12); put(pour, lx, y + 0.56, lz, 0, yaw, 0, 1, y + 0.56 - C.top + 0.05, 1); crane.px = lx; crane.pz = lz; }
    crane.hoist = (u > 6 && u < 11) || (u > 42 && u < 47); crane.up = y; crane.x = x; crane.z = z; ladleSolid.y0 = y < 1.4 ? 0 : -5; ladleSolid.y1 = y < 1.4 ? y + LAD.h : -4;
    /* the skip: it stands under the hopper, runs, is tipped, runs back */
    const w = t % SKIP.round, k = w < 7 ? 0 : w < 15 ? smooth(7, 15, w) : w < 20 ? 1 : 1 - smooth(20, 28, w), q = smooth(15.4, 17, w) * (1 - smooth(18.4, 19.6, w)), zz = lerp(SKIP.z0, SKIP.z1, k); sk.tip = q; sk.z = zz; sk.going = k > 0.01 && k < 0.99 ? 1 : 0; sk.full = w > 4 && w < 16.4;
    put(truck, 0, SKIP.y, zz); put(skip, 0, SKIP.y - SKIP.hang, zz, 0, 0, 0); _e.set(q * 2.0, 0, 0); _q.setFromEuler(_e); _p.set(0, 0.42, 0).applyQuaternion(_q); skip.matrix.compose(_a.set(0, SKIP.y - SKIP.hang + 0.42 - _p.y, zz - _p.z), _q, _s.set(1, 1, 1)); heap.matrix.copy(skip.matrix); heap.matrixWorldNeedsUpdate = true; heap.visible = sk.full;
  }
  /* and what is heard and thrown up as it goes */
  function tick(dt, near) {
    set(G.t); const t = G.t, b = t / TURN * 2;
    one('hammer', Math.floor(b - STRUCK), () => { say('furnace_hammer', 1.45, 1, hx, 1, HAM.z); spark(hx - 0.1, HAM.anvil + 0.22, HAM.z, 34, 5.5, 3.2); if (G.cam && near && near.zone === 'iron-furnace' && Math.hypot(near.pos.x - hx, near.pos.z - HAM.z) < 14) G.cam.shake(0.05); });
    one('breath', Math.floor(b - 0.12), () => say('furnace_blast', 1.35, 1, 7.4, 1.5, -4.6));
    if (crane.hoist || sk.going) one('pawl', Math.floor(t / 0.34), () => { if (crane.hoist) say('iron_pawl', 0.6, 0.85, C.x, 1.4, C.z); else if (Math.floor(t / 0.34) % 3 === 0) say('iron_pawl', 0.45, 0.6, 0, SKIP.y, sk.z); });
    one('skip', Math.floor((t - 15.9) / SKIP.round), () => { say('iron_tip', 1.2, 0.95, 0, 15, -7); S.gulp = t; });
    one('pour', Math.floor((t - 24) / C.round), () => say('furnace_pour', 1.2, 1, crane.x, 2, crane.z));
    /* the crane's chain while it hoists, and the skip's as it is drawn along; its post as it swings; and a hot bar put in the water by the heating hearth (Session 3621) */
    if (crane.hoist || sk.going) one('chain', Math.floor(t / 1.05), () => { if (crane.hoist) say('works_chain', 0.75, 0.9, crane.x, 6.5, crane.z); else say('works_chain', 0.45, 0.72, 0, SKIP.y, sk.z); });
    one('swing', Math.floor((t - 12.5) / (C.round / 2)), () => say('timber_groan', 0.9, 0.8, C.x, 5, C.z));
    one('quench', Math.floor((t - 7) / QUENCH.round), () => { say('furnace_quench', 0.95, 1, QUENCH.x, 0.8, QUENCH.z); S.steam = t; });
    if (!G.fx || G.noDraw || !near || near.zone !== 'iron-furnace') return;
    if (crane.pouring && R() < dt * 45) spark(crane.px, C.top + 0.1, crane.pz, 2, 1.9, 2.2, [2.2, 1.1, 0.3]);
    if (S.gulp && t - S.gulp < 2.6 && R() < dt * 60) { spark((R() - 0.5) * 2, 14, -6.7, 2, 1.2, 3.5); }
    if (R() < dt * 9) spark((R() - 0.5) * 2.4, 0.6 + R() * 2, -5.6, 1, 1.4, 2.6);
    if (S.steam && t >= S.steam && t - S.steam < 1.3 && R() < dt * 26) G.fx.soft.emit(QUENCH.x + (R() - 0.5) * 0.5, 0.85, QUENCH.z + (R() - 0.5) * 0.5, (R() - 0.5) * 0.4, 1 + R() * 0.8, (R() - 0.5) * 0.4, 1.8, 0.32, 0.55, 0.54, 0.53, 0.14, -0.1, 0.5, 0.9);
    if (R() < dt * 7) G.fx.soft.emit(17.2 + R() * 0.6 - 1.6, 0.8, -12.5 + (R() - 0.5), (R() - 0.5) * 0.3, 0.7 + R() * 0.5, (R() - 0.5) * 0.3, 1.6, 0.3, 0.5, 0.5, 0.5, 0.12, -0.1, 0.4, 0.8);
  }
  set(G.t || 0); void RUN; return S;
}
