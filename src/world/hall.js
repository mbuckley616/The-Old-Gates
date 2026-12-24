/* global THREE */
// Inside the North Door: a nave longer than any church, piers either side, a line of script in the floor that leads
// to the keeper's ground and the ring of marks beyond it. It has its own ground (zone 'gate'): x across, z from the
// door at 0 down to the end wall.
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { glowMesher, glowMesh, GLOW } from './glow.js';   /* the gate's own light, wind's white (Session 3514) */
import { U } from '../render/shared.js';
import { HALL } from './layout.js';
import { buildOldGate, gateRoof, wallHoles, FLOOR_HOLES, minus, noTomb, inHall, OLDGATE } from './oldgate.js';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3();

export function buildHall(scene) {
  const Z = Zones.gate, M = new Mesher(101), out = { fires: [], spots: [], smokes: [], lamps: [] };
  const W = HALL.w / 2, L = HALL.len, PX = 8.6, BAY = 14, PH = 21, WH = 30, RIDGE = 40;
  M.at(0, 0, 0);
  /* the ceiling over each place, as it is drawn below: the vault down the middle (less a hand for its ribs), the wall that
     stands on the piers, and the flat over the aisles. It stops the camera's arm and a body going up (`ceilAt`,
     actors/actor.js): until it was set a great leap rose 80 m through the vault and came down where it began (Session 3358) */
  /* (the nave's own is `naveRoof` in world/oldgate.js since Session 3446, which gives the zone its ground and its roof:
     the nave is the spine of a larger place now, and the rooms off it are cut from the same rock) */
  Z.roof = gateRoof;
  const HOLES = { [-1]: wallHoles(-1), 1: wallHoles(1) }, FALL = OLDGATE.fall;
  // a face whose lit side looks toward the point p, whatever order its corners came in
  const GW = glowMesher(3515); let T = M;   /* (GW: the gate's writing, lit, in a mesh of its own: world/glow.js; T: which of the two a face is drawn into) */
  const Q = (a, b, c, d, p, ka = 1, kb = 1, kc = 1, kd = 1) => {
    _n.subVectors(_a.fromArray(b), _b.fromArray(a)).cross(_a.fromArray(d).sub(_b));
    if (_n.dot(_a.fromArray(p).sub(_b)) < 0) T.quad(a, d, c, b, ka, kd, kc, kb); else T.quad(a, b, c, d, ka, kb, kc, kd);
  };
  const mid = [0, 8, -L / 2];
  const arena = (z) => z < -198 && z > -236;

  for (let i = 0; i * BAY < L; i++) {
    const z0 = -i * BAY, z1 = Math.max(-L, z0 - BAY), zm = (z0 + z1) / 2, here = [0, 8, zm];
    if (inHall(i)) continue;   /* the great hall is here, and is world/oldgate.js's to draw */
    M.ink(i % 2 ? 0x3d3b44 : 0x35333b, SURF.slab, 0.08);
    /* the floor, less where it has fallen and where a stair comes up through it; the side walls, less the ways off the
       nave and the arcades of the galleries (world/oldgate.js) */
    for (const [a0, a1, b0, b1] of minus(-W, W, z1, z0, FLOOR_HOLES)) Q([a0, 0, b0], [a0, 0, b1], [a1, 0, b1], [a1, 0, b0], [0, 5, zm]);
    M.ink(i % 2 ? 0x34323a : 0x3a3840, SURF.slab, 0.1);
    const kw = (y) => 0.9 - 0.6 * y / WH;
    for (const sx of [-1, 1]) for (const [a0, a1, b0, b1] of minus(z1, z0, 0, WH, HOLES[sx])) Q([sx * W, b0, a1], [sx * W, b0, a0], [sx * W, b1, a0], [sx * W, b1, a1], here, kw(b0), kw(b0), kw(b1), kw(b1));
    // the vault, and the flat of the aisles
    M.ink(0x26242b, SURF.slab, 0.1);
    Q([-PX, WH, z0], [0, RIDGE, z0], [0, RIDGE, z1], [-PX, WH, z1], here, 0.45, 0.2, 0.2, 0.45);
    Q([PX, WH, z0], [0, RIDGE, z0], [0, RIDGE, z1], [PX, WH, z1], here, 0.45, 0.2, 0.2, 0.45);
    Q([-W, PH + 2, z0], [-PX, PH + 2, z0], [-PX, PH + 2, z1], [-W, PH + 2, z1], here, 0.4, 0.4, 0.4, 0.4);
    Q([W, PH + 2, z0], [PX, PH + 2, z0], [PX, PH + 2, z1], [W, PH + 2, z1], here, 0.4, 0.4, 0.4, 0.4);
    // the wall above the piers
    M.ink(0x302e36, SURF.slab, 0.1);
    for (const sx of [-1, 1]) {
      Q([sx * (PX - 0.9), PH, z0], [sx * (PX - 0.9), PH, z1], [sx * (PX - 0.9), WH, z1], [sx * (PX - 0.9), WH, z0], here, 0.6, 0.6, 0.3, 0.3);
      Q([sx * (PX - 0.9), PH, z0], [sx * (PX + 0.9), PH, z0], [sx * (PX + 0.9), PH, z1], [sx * (PX - 0.9), PH, z1], [0, 0, zm], 0.4, 0.4, 0.4, 0.4);
    }
    // a rib across the vault at each bay
    M.ink(0x3a3842, SURF.slab, 0.06);
    for (const sx of [-1, 1]) { const dx = PX, dy = RIDGE - WH, len = Math.hypot(dx, dy) / 2; const r = Math.atan2(dy, dx) * -sx; M.m.makeRotationZ(r).setPosition(sx * PX / 2, (WH + RIDGE) / 2 - 0.35, z0); M.box(0, 0, 0, len, 0.3, 0.45, 0, 0.5); }
    M.at(0, 0, 0);
    if (i === 0 || arena(z0)) continue;
    // piers, each with a band of script at a man's height, and a tomb in the aisle behind every second one
    for (const sx of [-1, 1]) {
      const x = sx * PX;
      M.ink(0x45434c, SURF.slab, 0.08).box(x, PH / 2, z0, 1.1, PH / 2, 1.1, 0, 0.6).box(x, 0.35, z0, 1.45, 0.35, 1.45, 0, 0.8).box(x, PH - 0.4, z0, 1.5, 0.4, 1.5, 0, 0.8);
      GW.glow(1, true, 0, 0.16).box(x, 2.25, z0, 1.13, 0.26, 1.13, 0, 1);
      Z.box(x, z0, 1.45, 1.45, 0);
      if (i % 2 === 0) {
        const bx = sx * (PX - 2.4);
        M.ink(0x2c2a30, SURF.slab, 0.1).drum(bx, 0, z0, 0.3, 0.2, 1.15, 6, false).drum(bx, 1.15, z0, 0.36, 0.56, 0.36, 8, false);
        M.ink(0xff8a30, SURF.ember, 0).drum(bx, 1.5, z0, 0.5, 0.5, 0.02, 8, true);
        out.fires.push({ x: bx, y: 1.7, z: z0, r: 0.9, amber: true, zone: 'gate' }); Z.circle(bx, z0, 0.55, -1, 1.6);
      } else if (!noTomb(i, sx)) {
        const tx = sx * 11.2;
        M.ink(0x3c3a42, SURF.slab, 0.1).box(tx, 0.45, z0 - 7, 0.95, 0.45, 2.1, 0, 0.7).box(tx, 0.98, z0 - 7, 1.05, 0.08, 2.2, 0, 0.9);
        GW.glow(1, true, 0, 0.16).box(tx - sx * 0.96, 0.5, z0 - 7, 0.01, 0.16, 1.6, 0, 1);
        Z.box(tx, z0 - 7, 1.05, 2.2, 0, -1, 1.1);
      }
    }
  }
  // the line of script down the floor, from the door to the ring
  T = GW.glow(1, true, 0, 0.16);
  for (let z = -8; z > HALL.sigilZ + 6; z -= 12) for (const [a0, a1, b0, b1] of minus(-0.3, 0.3, z - 12, z, [[-1, 1, FALL.z0, FALL.z1]])) Q([a0, 0.025, b0], [a0, 0.025, b1], [a1, 0.025, b1], [a1, 0.025, b0], [0, 5, z]);
  T = M;
  // the door wall, and the slit of day in it
  M.ink(0x2e2c34, SURF.slab, 0.1);
  Q([-W, 0, 0], [-2, 0, 0], [-2, WH, 0], [-W, WH, 0], mid, 0.8, 0.8, 0.3, 0.3); Q([2, 0, 0], [W, 0, 0], [W, WH, 0], [2, WH, 0], mid, 0.8, 0.8, 0.3, 0.3);
  Q([-2, 24, 0], [2, 24, 0], [2, WH, 0], [-2, WH, 0], mid, 0.5, 0.5, 0.3, 0.3); Q([-PX, WH, 0], [PX, WH, 0], [0, RIDGE, 0], [0, RIDGE, 0], mid, 0.3, 0.3, 0.2, 0.2);
  M.ink(0x3a3020, SURF.window, 0); Q([-2, 0, 0.4], [2, 0, 0.4], [2, 24, 0.4], [-2, 24, 0.4], mid);
  M.ink(0x2e2c34, SURF.slab, 0.1); Q([-2, 0, 0], [-2, 0, 0.4], [-2, 24, 0.4], [-2, 24, 0], [0, 8, 0.2], 0.7, 0.7, 0.4, 0.4); Q([2, 0, 0], [2, 0, 0.4], [2, 24, 0.4], [2, 24, 0], [0, 8, 0.2], 0.7, 0.7, 0.4, 0.4);
  // the end wall: the same hand as the floor, a hundred times the size
  Q([-W, 0, -L], [W, 0, -L], [W, WH, -L], [-W, WH, -L], mid, 0.8, 0.8, 0.3, 0.3); Q([-PX, WH, -L], [PX, WH, -L], [0, RIDGE, -L], [0, RIDGE, -L], mid, 0.3, 0.3, 0.2, 0.2);
  T = GW.glow(1, true, 0, 0.16);
  for (let k = 0; k < 5; k++) { const x0 = -6.5 + k * 2.8; Q([x0, 2.5, -L + 0.08], [x0 + 1.9, 2.5, -L + 0.08], [x0 + 1.9, 19 - Math.abs(k - 2) * 3.2, -L + 0.08], [x0, 19 - Math.abs(k - 2) * 3.2, -L + 0.08], mid); }
  T = M;
  /* (the side walls are the rock's own since Session 3446: the zone's ground stands 80 m high wherever no room is) */
  Z.box(0, 0.5, W + 1, 0.5, 0); Z.box(0, -L - 0.5, W + 1, 0.5, 0);

  // the keeper's ground: four great braziers and a worn ring in the floor
  for (const sx of [-1, 1]) for (const z of [-200, -232]) {
    const x = sx * 10.4;
    M.ink(0x2c2a30, SURF.slab, 0.1).box(x, 0.9, z, 0.8, 0.9, 0.8, 0, 0.7).drum(x, 1.8, z, 0.6, 0.95, 0.6, 8, false);
    M.ink(0xff8a30, SURF.ember, 0).drum(x, 2.38, z, 0.85, 0.85, 0.03, 8, true);
    out.fires.push({ x, y: 2.6, z, r: 1.5, amber: true, zone: 'gate' }); Z.box(x, z, 0.85, 0.85, 0, -1, 2.4);
  }
  M.ink(0x4a4852, SURF.slab, 0.06).drum(0, 0, HALL.wardenZ, 9.2, 9.2, 0.03, 40, true); M.ink(0x35333b, SURF.slab, 0.06).drum(0, 0.005, HALL.wardenZ, 8.6, 8.6, 0.03, 40, true);
  // the ring of marks on its low drum of stone
  const sz = HALL.sigilZ;
  M.ink(0x4a4852, SURF.slab, 0.08).drum(0, 0, sz, 4.9, 4.5, 0.4, 28, true, 0.7);
  GW.glow(1, true, 0, 0.16).drum(0, 0.4, sz, 3.3, 3.3, 0.02, 28, true, 1);
  M.ink(0x35333b, SURF.slab, 0.06).drum(0, 0.41, sz, 2.5, 2.5, 0.02, 28, true);
  GW.glow(1, true, 0, 0.16).drum(0, 0.42, sz, 0.8, 0.8, 0.02, 12, true, 1);
  Z.floor(0, sz, 4.4, 4.4, 0, 0.42);
  out.fires.push({ x: 0, y: 0.6, z: sz, r: 0.01, amber: true, zone: 'gate', ring: true, get color() { const c = U.uCorrupt.value, g = GLOW.wind; return [g[0] + (0.55 - g[0]) * c, g[1] + (0.3 - g[1]) * c, g[2] + (1.0 - g[2]) * c]; } });   /* (the ring's light on the stone round it: the gate's own colour, and the blight's when that comes) */
  out.spots.push({ id: 'sigil', x: 0, z: sz, r: 4.9, label: 'Examine the ring of marks', act: 'sigil', zone: 'gate' });
  out.spots.push({ id: 'exit', x: 0, z: -2.2, r: 3.6, label: 'Leave by the North Door', act: 'leave', zone: 'gate' });

  const mesh = M.mesh('hall'); mesh.castShadow = false;
  const g = new THREE.Group(); g.name = 'hall'; g.add(mesh); g.add(glowMesh(GW, 'hall:glow')); g.visible = false; scene.add(g);
  buildOldGate(g, out);   /* everything off the nave (Session 3446) */
  out.group = g;
  /* the nave's light, as it was; world/oldgate.js eases it toward each room's own as the player goes into one (Session 3446) */
  if (!out.light) out.light = { amb: [0.34, 0.36, 0.5], ambI: 0.86, gnd: [0.1, 0.07, 0.05], fog: [0.016, 0.014, 0.022], fogD: 0.0088, fogY: 0, key: [1.0, 0.62, 0.3], keyI: 1.05, dir: new THREE.Vector3(0.22, 0.9, 0.38).normalize(), rim: [0.2, 0.17, 0.24] };
  return out;
}
