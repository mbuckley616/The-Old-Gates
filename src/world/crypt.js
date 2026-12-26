/* global THREE */
// Inside the Crypt of First Light (docs/story/the-crypt.md; Michael's "Build the crypt as written", 16 Dec 2026): where
// a new character wakes, and five small rooms that climb from the dark to the door. It has its own ground (zone
// 'crypt'): x across, north is -z as everywhere, the slab at the origin and the door 77 m north and 6 m up.
//
// The rock is the ground. `cryptGround` gives the floor's height inside the rooms and ROCK everywhere else, and the
// zone keeps the land's rules (collide.js, `land`): a rise too steep to walk is a wall, to a body and to the camera
// alike. So no wall here has a collider of its own; only what stands on a floor does.
//
//   [5] the door      z -77 .. -66   up the last stair into daylight
//   [4] the long hall z -66 .. -42   the one fight; a low wall across it; a side passage nothing points at
//   [3] the offering  z -37 .. -29   a chest, a small box
//   [2] the stair     z -26 ..  -8   a gap to jump, a ledge to climb
//   [1] the slab      round the origin
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';

const ROCK = 40;
export const CRYPT = {
  slab: { x: 0, z: 0, yaw: 0 },                 // the slab you wake on, and which way you face when you stand: north
  wake: [1.15, 0.2, 0],                         // where you stand when you have got up: beside it
  door: { x: 0, z: -76.2, y: 6 },
  /* where each room begins for one coming up through it, facing north: the jump-ins stand there */
  stair: [0, -6.5, 0], offering: [0, -28, 0], hall: [0, -43.5, 0], last: [0, -64, 0],
  wallZ: -52, gapX: 2.2,                        // the low wall across the hall (0.8 m: a shot at a man's middle clears it), and where it stops short of the east side
  /* the three dead (actors/foes.js): one kneeling beyond the low wall, and two who come down the last stair when it has fallen */
  dead: [[-1.5, -57.5], [-0.7, -67.2], [0.7, -68.6]],
  chest: { x: 3.4, z: -33, yaw: Math.PI / 2 }, box: { x: -3.5, z: -31.6, yaw: -Math.PI / 2 }, niche: { x: 9.1, z: -57.3, yaw: Math.PI / 2 },   // a chest's front is its -z: these look into the room
};
const ramp = (z, z0, y0, z1, y1) => y0 + (y1 - y0) * (z0 - z) / (z0 - z1), sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function cryptGround(x, z) {
  const ax = Math.abs(x);
  if (z > -5) return x * x + z * z <= 24 || (ax <= 1.1 && z <= 0 && z > -5.2) ? 0 : ROCK;
  if (z > -8) return ax <= 1.1 ? 0 : ROCK;
  if (z > -26) {
    if (ax > 2.4) return ROCK;
    if (z > -12) return ramp(z, -8, 0, -12, 1.2);
    if (z > -13.5) return 1.2;
    /* the gap: a metre down onto rubble, which is heaped against the west wall high enough to walk back up the way you came */
    if (z > -16) return 0.1 + (Math.max(0.1, ramp(z, -13.5, 1.2, -15.7, 0.1)) - 0.1) * sstep(-0.5, -1.5, x);
    if (z > -19) return 1.2;
    if (z > -20) return 2.2;                    // the ledge: a flight is gone, and what is left is a metre of riser
    if (z > -24) return ramp(z, -20, 2.2, -24, 3);
    return 3;
  }
  if (z > -29) return ax <= 1.1 ? 3 : ROCK;
  if (z > -37) return ax <= 4 ? 3 : ROCK;
  if (z > -42) return ax <= 1.1 ? ramp(z, -37, 3, -42, 3.6) : ROCK;
  if (z > -66) {
    if (ax <= 4.5) return z < CRYPT.wallZ + 0.4 && z > CRYPT.wallZ - 0.4 && x < CRYPT.gapX ? 4.4 : 3.6;
    return x > 4.5 && x <= 9.6 && z <= -56.6 && z >= -58 ? 3.6 : ROCK;
  }
  if (z > -74) return ax <= 1.6 ? ramp(z, -66, 3.6, -74, 6) : ROCK;
  if (z > -77) return ax <= 2.2 ? 6 : ROCK;
  return ROCK;
}
/* the ceiling's height over each floor, as it is drawn below: the camera's arm stops under it (collide.js, `roof`) */
export function cryptRoof(x, z) {
  if (z > -4.75) return 4.2;
  if (z > -8) return 3;
  if (z > -26) return 7.4;
  if (z > -29) return 6;
  if (z > -37) return 6.6;
  if (z > -42) return ramp(z, -37, 6, -42, 6.6);
  if (z > -66) return x > 4.5 ? 5.8 : 8.2;
  if (z > -74) return ramp(z, -66, 6.5, -74, 9.2);
  return 9.2;
}
/* The one thing in the crypt that must be walked round: the low wall across the long hall. For one on one side of it
   making for something on the other, the way is the wall's broken east end: first to stand before the gap, then through
   it. A foe asks its zone for this (collide.js, `via`; actors/foes.js); null where the way is straight */
const _via = { x: 0, z: 0 };
export function cryptVia(a, b) {
  const W = CRYPT.wallZ, sa = a.z - W, sb = b.z - W;
  if (a.z > -42 || a.z < -66 || Math.abs(a.x) > 4.5 || sa * sb >= 0) return null;
  const side = Math.sign(sa), through = a.x > CRYPT.gapX + 0.5 && Math.abs(sa) < 1.4;
  _via.x = CRYPT.gapX + 1.15; _via.z = W + (through ? -side * 1.5 : side * 1.0); return _via;
}
/* how far up out of the dark you are, 0 on the slab to 1 at the door: the light follows it (play.js) */
export const cryptRise = (z) => Math.min(1, Math.max(0, -z / 77));

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3();

/* The first light (the critic's report of 18 Dec 2026: the room you wake in read as black for its first ten seconds).
   A crack in the vault over your slab, and the day falling through it in one thin shaft onto the slab and you: the room
   stays "almost dark" (docs/story/the-crypt.md), but the first thing your eyes open on is light, and the slab, the vault
   round the crack and the room's middle are read by it. One mesh, added in light over what is drawn (no lamp of the
   game's: a lamp is heard as a fire). `h` is the height of the room's wall, where the vault begins. */
export const FIRST_LIGHT = { top: [0.45, -0.35], foot: [0.05, 0.0], slab: 0.672, shaft: [0.17, 0.46], day: [0.62, 0.7, 0.86] };
function firstLight(h) {
  const L = FIRST_LIGHT, pos = [], col = [], D = L.day;
  const vault = (x, z) => h + 1.3 - 1.3 * Math.hypot(x, z) / 5.2 - 0.03;   // just under the vault's stone, near its crown
  const soft = [], nrm = [];
  let sf = 0, axis = null;                      // sf 1: a face of the shaft, fading as it turns edge-on to you
  const vert = (p, k) => { pos.push(p[0], p[1], p[2]); col.push(D[0] * k, D[1] * k, D[2] * k); soft.push(sf);
    if (axis) { const [ax, ay, az, bx, by, bz] = axis, dx = bx - ax, dy = by - ay, dz = bz - az, t = ((p[0] - ax) * dx + (p[1] - ay) * dy + (p[2] - az) * dz) / (dx * dx + dy * dy + dz * dz);
      nrm.push(p[0] - ax - dx * t, p[1] - ay - dy * t, p[2] - az - dz * t); } else nrm.push(0, 1, 0); };
  const tri = (a, ka, b, kb, c, kc) => { vert(a, ka); vert(b, kb); vert(c, kc); };
  const [tx, tz] = L.top, [fx, fz] = L.foot, ty = vault(tx, tz) - 0.02, n = 14;
  /* the crack: a jagged split in the stone, bright enough to bloom a little */
  const crack = [[-0.05, 0.05], [0.18, -0.12], [0.3, -0.3], [0.52, -0.38], [0.66, -0.6], [0.78, -0.66]];
  for (let i = 0; i < crack.length - 1; i++) {
    const [ax, az] = crack[i], [bx, bz] = crack[i + 1], w = i === 2 || i === 3 ? 0.045 : 0.022, dx = bz - az, dz = -(bx - ax), l = Math.hypot(dx, dz) || 1;
    const a0 = [ax + dx / l * w, vault(ax, az), az + dz / l * w], a1 = [ax - dx / l * w, vault(ax, az), az - dz / l * w];
    const b0 = [bx + dx / l * w, vault(bx, bz), bz + dz / l * w], b1 = [bx - dx / l * w, vault(bx, bz), bz - dz / l * w];
    tri(a0, 4, b0, 4, b1, 4); tri(a0, 4, b1, 4, a1, 4);
  }
  /* a disc of faint light that lies on a surface: `y(x, z)` its height, brightest at the middle and nothing at the rim */
  const pool = (cx, cz, rx, rz, k, y) => { for (let i = 0; i < 24; i++) { const a0 = i / 24 * Math.PI * 2, a1 = (i + 1) / 24 * Math.PI * 2;
    const r0 = [cx + Math.cos(a0) * rx, 0, cz + Math.sin(a0) * rz], r1 = [cx + Math.cos(a1) * rx, 0, cz + Math.sin(a1) * rz]; r0[1] = y(r0[0], r0[2]); r1[1] = y(r1[0], r1[2]);
    tri([cx, y(cx, cz), cz], k, r0, 0, r1, 0); } };
  pool(0.36, -0.36, 1.3, 1.3, 0.16, (x, z) => vault(x, z) - 0.01);        // the stone round the crack catches it
  pool(fx, fz, 0.44, 0.62, 0.22, () => L.slab);                           // where it falls: across the slab, and you on it
  /* the shaft: two cones one inside the other, each fading as its side turns edge-on to you, so it is brightest down its
     middle and has no hard edge */
  sf = 1; axis = [tx, ty, tz, fx, L.slab, fz];
  for (const [k, s] of [[0.05, 1], [0.06, 0.55]]) for (let i = 0; i < n; i++) {
    const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, rt = L.shaft[0] * s, rb = L.shaft[1] * s;
    const t0 = [tx + Math.cos(a0) * rt, ty, tz + Math.sin(a0) * rt], t1 = [tx + Math.cos(a1) * rt, ty, tz + Math.sin(a1) * rt];
    const f0 = [fx + Math.cos(a0) * rb, L.slab, fz + Math.sin(a0) * rb], f1 = [fx + Math.cos(a1) * rb, L.slab, fz + Math.sin(a1) * rb];
    tri(t0, k * 1.6, f0, k * 0.6, f1, k * 0.6); tri(t0, k * 1.6, f1, k * 0.6, t1, k * 1.6);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); geo.setAttribute('soft', new THREE.Float32BufferAttribute(soft, 1));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexColors: true,
    vertexShader: `attribute float soft; varying vec3 vC; varying float vS; varying vec3 vN; varying vec3 vV;
      void main() { vC = color; vS = soft; vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `varying vec3 vC; varying float vS; varying vec3 vN; varying vec3 vV;
      void main() { float f = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vC * mix(1.0, f * f * f, vS), 1.0); }` });
  const m = new THREE.Mesh(geo, mat); m.name = 'first-light'; m.castShadow = m.receiveShadow = false; m.renderOrder = 2; return m;
}

export function buildCrypt(scene) {
  const Z = Zones.crypt, M = new Mesher(131), out = { fires: [], spots: [], chests: [] };
  Z.ground = cryptGround; Z.roof = cryptRoof; Z.via = cryptVia; Z.land = true; Z.solid = ROCK;
  M.at(0, 0, 0);
  // a face whose lit side looks toward the point p, whatever order its corners came in (as the hall's)
  const Q = (a, b, c, d, p, ka = 1, kb = 1, kc = 1, kd = 1) => {
    _n.subVectors(_a.fromArray(b), _b.fromArray(a)).cross(_a.fromArray(d).sub(_b));
    if (_n.dot(_a.fromArray(p).sub(_b)) < 0) M.quad(a, d, c, b, ka, kd, kc, kb); else M.quad(a, b, c, d, ka, kb, kc, kd);
  };
  /* the stone goes from a cold near-black at the slab to a warm grey at the door */
  let dim = 1, beam = null;                     // under 1 for a stretch built darker than its place in the climb
  const stone = (z, k = 1) => { const t = cryptRise(z), c = new THREE.Color(0x2b2a2e).lerp(new THREE.Color(0x6a655a), t).multiplyScalar(k * dim); return c.getHex(); };
  const FLOOR = (x0, x1, zS, zN, yS, yN = yS) => { M.ink(stone((zS + zN) / 2, 0.95), SURF.slab, 0.08); Q([x0, yS, zS], [x1, yS, zS], [x1, yN, zN], [x0, yN, zN], [(x0 + x1) / 2, yS + 5, (zS + zN) / 2], 0.9, 0.9, 0.9, 0.9); };
  const CEIL = (x0, x1, zS, zN, y) => { M.ink(stone((zS + zN) / 2, 0.6), SURF.slab, 0.1); Q([x0, y, zS], [x1, y, zS], [x1, y, zN], [x0, y, zN], [(x0 + x1) / 2, y - 5, (zS + zN) / 2], 0.35, 0.35, 0.35, 0.35); };
  // a wall along z at x, and one along x at z, each lit toward the room's middle `p` and darker toward its head
  const WZ = (x, zA, zB, y0, y1, p) => { M.ink(stone((zA + zB) / 2), SURF.stone, 0.12); Q([x, y0, zA], [x, y0, zB], [x, y1, zB], [x, y1, zA], p, 0.85, 0.85, 0.32, 0.32); };
  const WX = (z, xA, xB, y0, y1, p) => { M.ink(stone(z), SURF.stone, 0.12); Q([xA, y0, z], [xB, y0, z], [xB, y1, z], [xA, y1, z], p, 0.85, 0.85, 0.32, 0.32); };
  // an end wall with a doorway through it: from xA to xB, the opening `w` wide about x = 0 and `dh` high over `y0`
  const DOORWALL = (z, xA, xB, y0, y1, p, w = 1.1, dh = 3) => { WX(z, xA, -w, y0, y1, p); WX(z, w, xB, y0, y1, p); WX(z, -w, w, y0 + dh, y1, p); };
  // a passage: floor, two walls and a low ceiling (3 m: the light carried over the player's head is at 2.3)
  const PASSAGE = (w, zS, zN, yS, yN, h = 3) => { const p = [0, (yS + yN) / 2 + 1.2, (zS + zN) / 2]; FLOOR(-w, w, zS, zN, yS, yN); WZ(-w, zS, zN, Math.min(yS, yN), Math.max(yS, yN) + h, p); WZ(w, zS, zN, Math.min(yS, yN), Math.max(yS, yN) + h, p);
    M.ink(stone((zS + zN) / 2, 0.6), SURF.slab, 0.1); Q([-w, yS + h, zS], [w, yS + h, zS], [w, yN + h, zN], [-w, yN + h, zN], [0, yS, (zS + zN) / 2], 0.35, 0.35, 0.35, 0.35); };
  // a flight of steps drawn over a slope of the ground: `n` treads from (zS, yS) up to (zN, yN)
  const STEPS = (w, zS, zN, yS, yN, n) => { for (let i = 0; i < n; i++) { const za = zS + (zN - zS) * i / n, zb = zS + (zN - zS) * (i + 1) / n, y = yS + (yN - yS) * (i + 1) / n; M.ink(stone(za, i % 2 ? 0.92 : 1), SURF.slab, 0.08).box(0, y - 0.6, (za + zb) / 2, w, 0.6, Math.abs(zb - za) / 2, 0, 0.7); } };
  // a niche in a wall with one of the dead laid in it, shrouded: `sx` is the wall's side (-1 west, 1 east)
  const NICHE = (x, y, z, sx) => {
    M.ink(0x0c0b0d, 0, 0).box(x + sx * 0.06, y + 0.55, z, 0.07, 0.42, 1.05, 0, 1);
    M.ink(stone(z, 1.15), SURF.stone, 0.1).box(x - sx * 0.02, y + 0.09, z, 0.12, 0.05, 1.12, 0, 1);
    M.ink(0x8a8474, SURF.cloth, 0.12).box(x - sx * 0.2, y + 0.26, z, 0.22, 0.13, 0.82, 0, 0.8).box(x - sx * 0.2, y + 0.3, z + 0.7, 0.14, 0.12, 0.13, 0, 0.8);
  };
  // a slab: a stone box with a lid on it, or open with its lid leant against it. yaw turns its length
  const SLAB = (x, z, yaw, lid) => {
    M.at(x, 0, z, yaw).ink(stone(0, 1.5), SURF.stone, 0.1).box(0, 0.32, 0, 0.5, 0.32, 1.1, 0, 0.75);
    if (lid) M.ink(stone(0, 1.75), SURF.slab, 0.08).box(0, 0.7, 0, 0.56, 0.07, 1.16, 0, 0.9);
    else { M.ink(0x09090a, 0, 0).box(0, 0.645, 0, 0.4, 0.004, 1.0, 0, 1); M.ink(stone(0, 1.75), SURF.slab, 0.08); M.m.multiply(new THREE.Matrix4().makeRotationZ(-1.25).setPosition(0.8, 0.5, 0)); M.box(0, 0, 0, 0.56, 0.07, 1.16, 0, 0.9); }
    M.at(0, 0, 0); Z.box(x, z, lid ? 0.58 : 0.9, 1.18, yaw, -1, 1.0);
  };

  // ---- [1] the slab: a round room, eight walls, the way out north. Its stone a little lighter than its depth gives it
  // (`dim`), so that what the first light falls past is there to be read (the critic's report of 18 Dec 2026)
  dim = 1.3;
  {
    const r = 5, n = 8, h = 4.2, mid = [0, 1.6, 0];
    M.ink(stone(0, 0.95), SURF.slab, 0.08).drum(0, -0.02, 0, r + 0.2, r + 0.2, 0.02, n * 2, true);
    for (let i = 0; i < n; i++) {
      const a0 = (i - 0.5) / n * Math.PI * 2, a1 = (i + 0.5) / n * Math.PI * 2, P = (a, y, k = 1) => [Math.sin(a) * r * k / Math.cos(Math.PI / n), y, -Math.cos(a) * r * k / Math.cos(Math.PI / n)];
      M.ink(stone(0), SURF.stone, 0.12);
      if (i === 0) { const L = P(a0, 0), R = P(a1, 0); Q(L, [-1.1, 0, L[2]], [-1.1, h, L[2]], P(a0, h), mid, 0.85, 0.85, 0.3, 0.3); Q([1.1, 0, R[2]], R, P(a1, h), [1.1, h, R[2]], mid, 0.85, 0.85, 0.3, 0.3); Q([-1.1, 3, L[2]], [1.1, 3, L[2]], [1.1, h, L[2]], [-1.1, h, L[2]], mid, 0.6, 0.6, 0.3, 0.3); }
      else Q(P(a0, 0), P(a1, 0), P(a1, h), P(a0, h), mid, 0.85, 0.85, 0.3, 0.3);
      /* the vault is the first thing seen, lying on the slab: lit enough to be read as stone coming out of the dark */
      M.ink(stone(0, 1.5), SURF.slab, 0.1); M.tri(P(a0, h), P(a1, h), [0, h + 1.3, 0], 0.55, 0.55, 0.8);
    }
    /* yours in the middle, its lid off and lying broken beside it; five more round the wall, one of them open */
    M.ink(stone(0, 1.6), SURF.stone, 0.1).box(0, 0.32, 0, 0.52, 0.32, 1.12, 0, 0.75); M.ink(stone(0, 1.8), SURF.slab, 0.08).box(0, 0.655, 0, 0.5, 0.015, 1.08, 0, 1);
    M.ink(stone(0, 1.75), SURF.slab, 0.08).box(-1.25, 0.06, 0.5, 0.56, 0.06, 0.62, 0.25, 0.9).box(-1.1, 0.06, -0.85, 0.5, 0.06, 0.5, -0.4, 0.9);
    Z.box(0, 0, 0.54, 1.14, 0, -1, 0.9);
    [[-0.75, true], [-1.6, true], [Math.PI, true], [1.6, false], [0.75, true]].forEach(([a, lid]) => SLAB(Math.sin(a) * 3.7, -Math.cos(a) * 3.7, -a, lid));
    /* by the open one, a pair of boots, stood neatly ("The last one wanted his boots") */
    const bx = Math.sin(1.6) * 3.7 - 0.2, bz = -Math.cos(1.6) * 3.7 - 1.55;
    for (const d of [-0.13, 0.13]) M.ink(0x2a1f16, SURF.cloth, 0.06).box(bx + d, 0.05, bz - 0.05, 0.055, 0.05, 0.14, 0.12, 0.9).box(bx + d, 0.2, bz + 0.04, 0.055, 0.17, 0.065, 0.12, 0.9);
    beam = firstLight(h);
  }
  dim = 1;
  PASSAGE(1.1, -4.9, -8, 0, 0);

  // ---- [2] the broken stair: one well, 18 m long and 3 m of climb
  {
    const w = 2.4, top = 7.4, p = [0, 3, -17];
    WZ(-w, -8, -26, 0, top, p); WZ(w, -8, -26, 0, top, p); CEIL(-w, w, -8, -26, top);
    DOORWALL(-8, -w, w, 0, top, p); DOORWALL(-26, -w, w, 3, top, p);
    STEPS(w, -8, -12, 0, 1.2, 6); FLOOR(-w, w, -12, -13.5, 1.2);
    // the gap: its two faces, its floor, and the fallen flight as rubble against the west wall
    WX(-13.5, -w, w, 0.1, 1.2, [0, 0.6, -14.7]); WX(-16, -w, w, 0.1, 1.2, [0, 0.6, -14.7]); FLOOR(-w, w, -13.5, -16, 0.1);
    for (let i = 0; i < 9; i++) { const z = -13.7 - i * 0.24, y = cryptGround(-2, z); M.ink(stone(-14, 0.8 + M.rnd() * 0.4), SURF.stone, 0.14).box(-1.75 + M.rnd() * 0.3, y - 0.3, z, 0.7 + M.rnd() * 0.2, 0.3, 0.16, M.rnd() * 0.5 - 0.25, 0.7); }
    for (let i = 0; i < 6; i++) M.ink(stone(-14, 0.8 + M.rnd() * 0.4), SURF.stone, 0.14).box(M.rnd() * 3 - 0.6, 0.2, -14 - M.rnd() * 1.7, 0.18 + M.rnd() * 0.2, 0.12 + M.rnd() * 0.1, 0.2 + M.rnd() * 0.2, M.rnd() * 3, 0.7);
    FLOOR(-w, w, -16, -19, 1.2);
    // the ledge: a metre of riser where a flight is gone
    WX(-19, -w, w, 1.2, 2.2, [0, 1.7, -18]); FLOOR(-w, w, -19, -20, 2.2); STEPS(w, -20, -24, 2.2, 3, 4); FLOOR(-w, w, -24, -26, 3);
    for (const [z, y] of [[-10.2, 1.4], [-17.5, 2.0], [-22.4, 3.4]]) { NICHE(-w, y, z, -1); NICHE(w, y, z + 0.4, 1); }
  }
  PASSAGE(1.1, -26, -29, 3, 3);

  // ---- [3] the offering room
  {
    const w = 4, h = 3.6, y = 3, p = [0, y + 1.5, -33];
    FLOOR(-w, w, -29, -37, y); CEIL(-w, w, -29, -37, y + h); WZ(-w, -29, -37, y, y + h, p); WZ(w, -29, -37, y, y + h, p);
    DOORWALL(-29, -w, w, y, y + h, p); DOORWALL(-37, -w, w, y, y + h, p);
    /* a low stone table against the east wall for what was left here, and two lights by it */
    M.ink(stone(-33, 1.3), SURF.stone, 0.1).box(3.45, y + 0.12, -33, 0.5, 0.12, 1.5, 0, 0.8); Z.box(3.45, -33, 0.5, 1.5, 0, -1, y + 0.3);
    /* what was left: on the table a chest of gifts, and by the west wall a smaller box with a torch in it (play.js builds them) */
    out.chests.push({ id: 'crypt-gifts', ...CRYPT.chest, up: 0.24, loot: [['leather_cap', 1], ['bread', 2]], gold: 12 }, { id: 'crypt-box', small: true, ...CRYPT.box, loot: [['torch', 1]] });
    for (const z of [-31.1, -34.9]) { M.ink(stone(-33, 1.2), SURF.stone, 0.1).drum(3.3, y, z, 0.16, 0.12, 0.95, 6, true); M.ink(0xff8a30, SURF.ember, 0).drum(3.3, y + 0.95, z, 0.13, 0.13, 0.02, 6, true); out.fires.push({ x: 3.3, y: y + 1.05, z, r: 0.45, amber: true, zone: 'crypt' }); Z.circle(3.3, z, 0.2, -1, y + 1.2); }
    for (const z of [-30.6, -35.4]) NICHE(-w, y + 0.9, z, -1);
  }
  dim = 0.4; PASSAGE(1.1, -37, -42, 3, 3.6); dim = 1;   // the one stretch dark enough to want the torch

  // ---- [4] the long hall
  {
    const w = 4.5, h = 4.6, y = 3.6, p = [0, y + 2, -54], W = CRYPT.wallZ, gx = CRYPT.gapX;
    FLOOR(-w, w, -42, -66, y); CEIL(-w, w, -42, -66, y + h); WZ(-w, -42, -66, y, y + h, p);
    WZ(w, -42, -56.6, y, y + h, p); WZ(w, -58, -66, y, y + h, p); WZ(w, -56.6, -58, y + 2.2, y + h, p);
    DOORWALL(-42, -w, w, y, y + h, p); DOORWALL(-66, -w, w, y, y + h, p, 1.6, 2.9);
    // the low wall across it, broken down at the east end
    M.ink(stone(W, 1.25), SURF.stone, 0.14).box((gx - w) / 2, y + 0.4, W, (gx + w) / 2, 0.4, 0.4, 0, 0.75);
    for (let i = 0; i < 5; i++) M.ink(stone(W, 1 + M.rnd() * 0.4), SURF.stone, 0.14).box(gx + 0.3 + M.rnd() * 1.6, y + 0.12, W + M.rnd() * 1.4 - 0.7, 0.2 + M.rnd() * 0.2, 0.12, 0.2 + M.rnd() * 0.15, M.rnd() * 3, 0.7);
    // two braziers on the near side, and niches down both walls
    for (const sx of [-1, 1]) { const x = sx * 3.6, z = -45.5; M.ink(0x2c2a30, SURF.slab, 0.1).drum(x, y, z, 0.26, 0.18, 0.95, 6, false).drum(x, y + 0.95, z, 0.3, 0.46, 0.3, 8, false); M.ink(0xff8a30, SURF.ember, 0).drum(x, y + 1.24, z, 0.4, 0.4, 0.02, 8, true); out.fires.push({ x, y: y + 1.4, z, r: 0.8, amber: true, zone: 'crypt' }); Z.circle(x, z, 0.5, -1, y + 1.5); }
    for (const z of [-48.5, -55, -61.5]) { NICHE(-w, y + 0.8, z, -1); if (z !== -55) NICHE(w, y + 0.8, z + 0.6, 1); }
    // the side passage, unlit, and at its end a box nothing points at
    out.chests.push({ id: 'crypt-niche', small: true, ...CRYPT.niche, loot: [['draught', 1], ['blue_cloak', 1] /* (the first cloak; Session 3640) */], gold: 12 });
    { const z0 = -56.6, z1 = -58, x1 = 9.6, q = [7, y + 1, -57.3]; M.ink(stone(-57, 0.7), SURF.slab, 0.08); Q([w, y, z0], [x1, y, z0], [x1, y, z1], [w, y, z1], [7, y + 5, -57.3], 0.7, 0.7, 0.7, 0.7);
      WX(z0, w, x1, y, y + 2.2, q); WX(z1, w, x1, y, y + 2.2, q); WZ(x1, z0, z1, y, y + 2.2, q); M.ink(stone(-57, 0.5), SURF.slab, 0.1); Q([w, y + 2.2, z0], [x1, y + 2.2, z0], [x1, y + 2.2, z1], [w, y + 2.2, z1], [7, y, -57.3], 0.3, 0.3, 0.3, 0.3); }
  }

  // ---- [5] the last stair and the door
  {
    const w = 1.6, y0 = 3.6, y1 = 6, p = [0, 6.5, -72];
    WZ(-w, -66, -74, y0, y1 + 3.2, p); WZ(w, -66, -74, y0, y1 + 3.2, p); STEPS(w, -66, -74, y0, y1, 12);
    M.ink(stone(-70, 0.6), SURF.slab, 0.1); Q([-w, y0 + 2.9, -66], [w, y0 + 2.9, -66], [w, y1 + 3.2, -74], [-w, y1 + 3.2, -74], [0, y0, -70], 0.6, 0.6, 0.8, 0.8);
    const W2 = 2.2, h = 3.2, q = [0, y1 + 1.5, -75.5];
    FLOOR(-W2, W2, -74, -77, y1); CEIL(-W2, W2, -74, -77, y1 + h); WZ(-W2, -74, -77, y1, y1 + h, q); WZ(W2, -74, -77, y1, y1 + h, q);
    WX(-74, -W2, -w, y1, y1 + h, q); WX(-74, w, W2, y1, y1 + h, q);
    // the end wall, the door in it, and the day round the door's edges
    WX(-77, -W2, -0.95, y1, y1 + h, q); WX(-77, 0.95, W2, y1, y1 + h, q); WX(-77, -0.95, 0.95, y1 + 2.5, y1 + h, q);
    M.ink(0xfff0d0, SURF.ember, 0); Q([-0.95, y1, -76.98], [0.95, y1, -76.98], [0.95, y1 + 2.5, -76.98], [-0.95, y1 + 2.5, -76.98], q);
    M.ink(stone(-77, 1.1), SURF.slab, 0.08).box(0, y1 + 1.24, -76.9, 0.87, 1.22, 0.09, 0, 0.8);
    /* the day itself, as one of the game's lamps: a ring has no flame, and `color` is its own (play.js) */
    out.fires.push({ x: 0, y: y1 + 1.7, z: -75.9, r: 0.9, ring: true, color: [0.95, 0.93, 0.86], zone: 'crypt' });
    out.spots.push({ id: 'crypt-door', x: 0, z: -76.2, r: 1.9, label: 'Push the door open', act: 'out', zone: 'crypt' });
  }

  const mesh = M.mesh('crypt'); mesh.castShadow = false;
  const g = new THREE.Group(); g.name = 'crypt'; g.add(mesh); g.add(beam); g.visible = false; scene.add(g);
  out.group = g;
  /* the light of a place with no window: dim, cold, and brighter as you climb (`ambI` and `fogD` are moved by play.js) */
  out.light = { amb: [0.34, 0.36, 0.46], ambI: 0.5, gnd: [0.09, 0.07, 0.06], fog: [0.012, 0.011, 0.014], fogD: 0.016, fogY: 0, key: [1.0, 0.7, 0.42], keyI: 0.5, dir: new THREE.Vector3(0.1, 0.9, -0.42).normalize(), rim: [0.16, 0.15, 0.2] };
  return out;
}
