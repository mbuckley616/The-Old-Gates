/* global THREE */
/* The Mark, piece 6: the harbour's numbers, and the few helpers its files share. THE FRAME is the great stair's (world/mark-street-draw.js): x metres east of the stair's middle (out to the
   open sea is over 0), z out over the water (z is `w` of world/mark-plan.js), y over the sea. */
import { Set_, at, WATER, deck, lerp, M } from './mark-street-draw.js';
import { kitMaterial, Pen } from './mark-kit-mat.js';

export const TOP = deck(2), QY = 2.6, W = -52, E = 44;                    // the deck over the harbour; its quay; its two side walls
export const MIDS = [-36, -4, 28], R = 13, SP = 16.75, RISE = 16.25;      // the three arches: half as wide, where they spring from, and how much higher their crowns are
export const PIERS = [[-55, -49], [-23, -17], [9, 15], [41, 47]];
export const ROWS = { a: [-97, -90], b: [-122, -117], c: [-145.8, -144.7] }, BACK = -151.85, LIP = -88, UNDER = 33.2;    // the arches on the water, the ones within, the ones along the quay; the wall; the deck's edge and its underside
export const QUAY = [-138, -153];
export const STAIR = { x0: -26, x1: 24, y0: QY, y1: TOP, z0: BACK, z1: -146.75 }, HOLE = [11, 24.02, -152.1, -146.75];
export const LIFT = { xs: [-46, -41], z: -149.6, h: 1.5, y0: QY, y1: TOP }, HATCH = LIFT.xs.map((x) => [x - 1.72, x + 1.72, LIFT.z - 1.72, LIFT.z + 1.72]);
/* the jetties: x, half as wide, and where each ends. The middle one is yours */
export const JETTIES = [{ x: 28, z: -108 }, { x: -15.2, z: -104, yours: true }, { x: -36, z: -108 }], JH = 1.5;
export const BERTH = { ship: [-6, -118], foot: [-14.35, -118], run: [-12, 12] };
/* the long ships: x, z, which way the bow is (1 out to the water), and which side her plank is. `goes`: one that goes out and comes home, with a plank of her own (world/mark-ships.js, Session 4049) */
export const LONG = [{ x: 32.9, z: -122, bow: -1, side: -1, goes: 'red' }, { x: 22.6, z: -121.4, bow: -1, side: 1, goes: 'great' }, { x: -40.9, z: -122, bow: 1, side: 1 }, { x: -31.1, z: -121, bow: -1, side: -1, goes: 'grey' }];
export const RIVER = { x: -20, half: 4.4 };
export const stairY = (x) => lerp(STAIR.y0, STAIR.y1, Math.max(0, Math.min(1, (x - STAIR.x0) / (STAIR.x1 - STAIR.x0))));

/* a face by its corners in either order, looking the way `n` says */
export function face(P, pts, n, k0 = 1, k1 = 1) {
  const [a, b, c] = pts, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], d = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2];
  if (pts.length === 3) return d >= 0 ? P.tri(...a, ...b, ...c, k0, k1) : P.tri(...a, ...c, ...b, k0, k1);
  const e = pts[3]; return d >= 0 ? P.quad(...a, ...b, ...c, ...e, k0, k1) : P.quad(...b, ...a, ...e, ...c, k0, k1);
}
/* the pens of one part of it: the street's own, its meshes named for the harbour */
export class Part extends Set_ {
  *into(g, near) {
    const { K, zone } = this; for (const b of K.S) zone.box(...b); for (const c of K.rounds) zone.circle(...c); yield; for (const f of K.tops) zone.floor(...f); yield;
    for (const [P, id, to] of [[this.b, 'body', g], [this.p, 'paving', g], [this.w, 'stair', g], [this.t, 'dressing', near]]) { if (!P.ni) continue; const m = new THREE.Mesh(yield* P.geometrySteps(), kitMaterial()); m.name = `mark:harbour:${this.name}:${id}`; m.matrixAutoUpdate = false; m.castShadow = id !== 'paving'; m.receiveShadow = true; to.add(m); yield; }
  }
}
/* a pen for a thing that moves, drawn about its own middle */
export const loose = (seed = 5) => { const b = new Pen(false, 1 << 11); b.home({ x: 0, z: 0, a: 0, cs: 1, sn: 0, F: 0, seed }); b.frame(0, 0, 0); return b; };
export const looseMesh = (g, b, name) => { const m = new THREE.Mesh(b.geometry(), kitMaterial()); m.name = 'mark:harbour:' + name; m.castShadow = m.receiveShadow = true; g.add(m); return m; };
export const world = (x, y, z) => { const [X, Z] = at(x, z); return { x: X, y, z: Z }; };
export { at, WATER, M, lerp };
