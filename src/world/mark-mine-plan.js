/* The iron mine's numbers (Session 4015): every measured thing the pieces of it share, and the ground and the roof of the cavern under it. Out of doors, x and z of the Mark.
   Within, metres of the room's own: x east, z south, y 0 the ledge the cage comes down to.

   THE HOLLOW is one hole in the ground, 72 m by 52 and 50 deep, that the old miners dug down round the thing they could not dig: a blade of green adamant as tall as a
   mast, standing in the middle of it. The cage comes down through the roof. The way goes down round the blade, from ledge to ledge:
      ledge   y 0     the south side: the cage, the fire, the bench of the woman who breaks adamant, the iron face where they still work
      shelf   y -12   the north-east corner: the gantry, and the weight that is dropped on the blade
      gallery y -24   the north-west corner: the first miners' own, and a tunnel that came down (the way through it is for the charge that stone gives; piece 15)
      foot    y -34   the floor, black water at its east end; what the weight breaks off lies here, and the roof comes down here
   In the foot's north wall they broke through into a room nobody dug, and shut the hole again (mark-mine-hole.js; Session 4053): dressed stone, and a stair of it that goes up to a door on the hillside. Every size is a first guess */
import { clamp, smooth } from '../core/util.js';

export const ID = 'mark-mine', DONE = 'mark:mine:struck';
export const YARD = { x: -60, z: 520, y: 58, yaw: 0.6 };
/* where one stands out of doors at the shaft's head, and at the old door on the hill under it */
export const HEAD = { x: -60, z: 526.4, yaw: Math.PI }, HILL = { x: -52, z: 604.6, y: 51.6, yaw: Math.PI };
export const LEDGE = 0, SHELF = -12, GALLERY = -24, FOOT = -34, ROCK = 60, RX = 36, RZ = 26;
export const CAGE = { x: 0, z: 19.5, h: 1.35, top: 31, pace: 4.2 };
export const ROOM = { x0: -8, x1: 8, z0: -49, z1: -35, h: 6 }, PASS = { h: 1.7, z0: -35.2, z1: -24 }, OLD = { z0: -46.3, z1: -43.1, x0: -8, x1: -35, top: -17, end: -39.6 };
/* the first miners' tunnel, west out of the gallery (piece 15, Session 4046: mark-stones-tunnel.js): its middle, half its width, its two ends, where it is blocked, and the room at its end */
export const TUN = { z: -6.5, h: 1.95, x0: -34.6, x1: -91, high: 3.4, falls: [-34.4, -47, -61, -76] }, SHUT = { x0: -106, x1: -90.9, z0: -13.5, z1: 0.5, h: 5.6 };
export const inTun = (x, z) => x < -34.8 && x > TUN.x1 - 0.2 && Math.abs(z - TUN.z) < TUN.h;
export const inShut = (x, z) => x > SHUT.x0 && x < SHUT.x1 && z > SHUT.z0 && z < SHUT.z1;
const wob = (a, s) => 0.4 * Math.sin(a * 0.71 + s) + 0.22 * Math.sin(a * 1.93 + s * 2.1);
export const edgeA = (x) => 11 + wob(x, 0), edgeBx = (z) => 12 + wob(z, 2), edgeBz = (x) => -8 + wob(x, 4), edgeCx = (z) => -12 + wob(z, 1), edgeCz = (x) => 3 + wob(x, 3);
export const rim = (x, z) => { const k = Math.cbrt(Math.abs(x / RX) ** 3 + Math.abs(z / RZ) ** 3), a = Math.atan2(z, x); return k * (1 + 0.025 * Math.sin(a * 5 + 1) + 0.015 * Math.sin(a * 11)); };
/* the place on the rim that way */
export function onRim(a) { const c = Math.cos(a), s = Math.sin(a), r = 30 / rim(c * 30, s * 30); return [c * r, s * r]; }
/* the wooden stairs: from (x, z, y) to (x, z, y), w half its width */
export const STAIRS = [
  { a: [25.4, 11.05, 0], b: [25.4, -8.8, SHELF], w: 1.4 },
  { a: [12.8, -18, SHELF], b: [-12.6, -18, GALLERY], w: 1.4 },
  { a: [-30.2, 4.8, GALLERY], b: [-12.4, 4.8, FOOT], w: 1.4 },
];
export const DECK = { a: [13.6, -9.9], b: [6.9, -5], w: 1.9, y: SHELF }, SPUR = { x: 4.5, z: -3.3, top: -13.6, r: 1.7 }, HEADTREE = { y: -1.6 };
export const WINCH = [8.9, -6.4], GUARD = { x: 10.15, z: -5.89, yaw: Math.atan2(-0.807, 0.59) }, BENCH = { x: 8.6, z: 17.4 }, FIRE = { x: 5.2, z: 18.4 }, FACE = { x: -31.5, z: 16 }, RAIL = 14.4;
const inOld = (x, z) => z > OLD.z0 && z < OLD.z1 && x <= OLD.x0 && x > OLD.end;
export const oldY = (x) => FOOT + (OLD.top - FOOT) * clamp((OLD.x0 - 1.2 - x) / (OLD.x0 - 1.2 - OLD.x1), 0, 1);
export const inRoom = (x, z) => x > ROOM.x0 && x < ROOM.x1 && z > ROOM.z0 && z < ROOM.z1;
export const inPass = (x, z) => Math.abs(x) < PASS.h && z > PASS.z0 && z < PASS.z1;
export function level(x, z) {
  if (z > edgeA(x)) return LEDGE;
  if (x > edgeBx(z) && z < edgeBz(x)) return SHELF;
  if ((x < edgeCx(z) && z < edgeCz(x)) || (x < -29.4 && z < 6.5)) return GALLERY;
  return FOOT - 0.55 * smooth(19, 24, x);
}
export function ground(x, z) {
  if (inRoom(x, z)) return FOOT; if (inOld(x, z)) return oldY(x); if (inTun(x, z) || inShut(x, z)) return GALLERY;
  if (rim(x, z) < 0.985) return level(x, z);
  return inPass(x, z) ? FOOT : ROCK;
}
export const dome = (x, z) => 5 + 12 * Math.sqrt(Math.max(0, 1 - Math.min(1, rim(x, z)) ** 2.4));
const inShaft = (x, z) => Math.abs(x - CAGE.x) < 1.75 && Math.abs(z - CAGE.z) < 1.75;
export function roof(x, z) {
  if (inTun(x, z) && rim(x, z) > 0.96) return GALLERY + TUN.high - 0.35; if (inShut(x, z)) return GALLERY + SHUT.h - 0.3;
  if (inShaft(x, z)) return 90; if (inRoom(x, z)) return FOOT + ROOM.h; if (inOld(x, z)) return oldY(x) + 3.5; if (inPass(x, z) && rim(x, z) > 0.96) return FOOT + 2.9;
  return dome(x, z) - 0.7;
}
