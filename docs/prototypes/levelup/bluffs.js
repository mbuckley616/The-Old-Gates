// The Stormcoast Bluffs (the concept artist, 7 Dec 2026; backlog L5, "The Gatelands' country"; OG-099's fifth panel, "dramatic cliffs and
// windswept shores… known for treacherous waters, hidden coves, and the wrecks of ships from many eras": cliffs of jointed rock, a sea
// arch through a headland, stacks, white water at every foot, a ruined keep on the top). Its panel is also the one the look's
// gatelands-coast view answers in P10b (OG-147's Coastal Cliffs), so the kit is laid to be lifted into the game's coast.
// A metre a unit, the mean sea at y 0, the coast running along x with the land to -z and the sea to +z; a headland at x -40 runs out
// 70 m, a cove east of it at x 40, the long bluff beyond, the ruin on its top at x 165.
//
// What the question decides is how tall and how broken the coast is and how rough its sea (BL_MODES); the plan of the coast, the ruin, the
// wreck in the cove and the people are the same in every mode, keyed by place:
//   'game'   (A) the coast as the game lays it today (S3131 to S3135): cliffs about 18 m into the surf (S 0.42), two stacks of 9 and 12 m,
//                no arch, a swell of 0.5 m; dressed in the kit, so the difference is the kit's and not the size;
//   'bluffs' (B) the bluffs at a real Atlantic coast's size: cliffs about 42 m at the headland (38 to 50 along the bluff; Dún Briste's stack is 45 m),
//                the headland pierced by an arch 12 m wide and 16 m high, six stacks of 18 to 42 m, a swell of 1.2 m breaking white
//                along every foot and its spray;
//   'drawn'  (C) OG-099 as drawn: cliffs about 73 m (S 1.75), the arch 20 m wide and 28 m high, nine stacks of 31 to 74 m, a heavy sea of 2.2 m and spray
//                hanging up the faces, the panel's gold haze (the view's light).
// bluffs({ mode }) -> { group, ground(x, z), tris, draws, counts, arch, stacks, H, stand, view }.
// The rock is one stone: blocks of the jointed searock (common.js's TEX.searock, the Gate Isles' cliff, S2440) stacked in columns along
// the coast's line, each column standing proud or back of its neighbours, a wave-cut notch at the water and turf on every top.
// Everything that varies comes from a stream keyed by the place ('bluffs:<part>'), never Math.random.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fbm, worldUV, mat, sstep, puffTex, texPair } from './common.js';
import { stream } from './gatekit.js';
import { gatelandsTowerHouse } from './places.js';
import { gatelandsCog } from './ships.js';

export const BL_MODES = { game: 'A, the coast as the game lays it: cliffs about 18 m, two stacks, no arch', bluffs: 'B, the bluffs at a real coast’s size: cliffs about 42 m, an arch, six stacks, white water', drawn: 'C, as drawn: cliffs about 73 m, the arch 28 m, nine stacks, a heavy sea' };
export const SUNDIR = new THREE.Vector3(-.72, .34, .5).normalize();
const MP = {
  game: { S: .42, arch: null, nStacks: 2, swell: .5, spray: 24 },
  bluffs: { S: 1, arch: { w: 12, h: 16, z: 58 }, nStacks: 6, swell: 1.2, spray: 110 },
  drawn: { S: 1.75, arch: { w: 20, h: 28, z: 58 }, nStacks: 9, swell: 2.2, spray: 260 } };
const H0 = 46;
export const RUIN = [165, -50];
const STACKS = [[-38, 112, 42], [-80, 74, 30], [130, 58, 36], [-12, 100, 18], [158, 80, 22], [212, 46, 28], [-62, 132, 26], [95, 86, 20], [240, 76, 34]];

export function bluffs(o = {}) {
  const mode = MP[o.mode] ? o.mode : 'bluffs', P = MP[mode], S = P.S, s5 = Math.sqrt(S), HW = mode === 'drawn' ? 28 : 22, HL = mode === 'drawn' ? 95 : 85;
  const group = new THREE.Group(); let tris = 0, draws = 0;
  const add = (m, cast = true) => { m.castShadow = cast; m.receiveShadow = true; group.add(m); const g = m.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3; tris += n * (m.count || 1); draws++; return m; };

  // ── the plan: the coast's line z = edgeZ(x), the headland and the cove ──
  const edgeBase = x => 8 * Math.sin(x / 41) + 5 * Math.sin(x / 13 + 1), edgeZ = x => edgeBase(x) + HL * Math.exp(-Math.pow((x + 40) / HW, 2)) - 45 * Math.exp(-Math.pow((x - 40) / 30, 2)) + 55 * Math.exp(-Math.pow((x - 690) / 34, 2)) - 30 * Math.exp(-Math.pow((x - 560) / 45, 2));
  const isLand = (x, z) => z < edgeZ(x);
  // the line, by arc length: dense points (for the distances) and columns (for the rock)
  const dense = []; { let px = -460, pz = edgeZ(-460), acc = 0; dense.push([px, pz]); for (let x = -460; x <= 1460; x += .05) { const z = edgeZ(x), d = Math.hypot(x - px, z - pz); acc += d; if (acc >= 1) { dense.push([x, z]); acc = 0; } px = x; pz = z; } }
  const stacks = STACKS.slice(0, mode === 'game' ? 2 : P.nStacks).map(([x, z, h], i) => ({ i, x, z: z * (mode === 'drawn' ? 1.12 : mode === 'game' ? .7 : 1), h: h * S * (mode === 'game' ? .7 : 1), r: (5 + h * S * .12) * (mode === 'game' ? .8 : 1) }));
  // a hash of the line's points for the distance to the rock (the sea's depth and foam, the land's edge)
  const HC = 8, hash = new Map(), hk = (i, j) => (i + 2000) * 5000 + (j + 2000); for (const p of dense) { const k = hk(Math.floor(p[0] / HC), Math.floor(p[1] / HC)); if (!hash.has(k)) hash.set(k, []); hash.get(k).push(p); }
  const distLine = (x, z, cap = 90) => { let best = cap; if (Math.abs(z - edgeZ(x)) > cap + 5 && (Math.abs(x + 40) > cap + 25 && Math.abs(x - 690) > cap + 35 || z > 80 + cap || z < -10 - cap)) return cap; const cx = Math.floor(x / HC), cz = Math.floor(z / HC), R = Math.ceil(cap / HC);
    for (let r = 0; r <= R; r++) { if ((r - 1) * HC > best) break; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const a = hash.get(hk(cx + i, cz + j)); if (a) for (const p of a) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < best) best = d; } } }
    return best; };
  const distRock = (x, z) => { let d = distLine(x, z); for (const s of stacks) d = Math.min(d, Math.max(0, Math.hypot(x - s.x, z - s.z) - s.r)); return d; };
  const sd = (x, z) => (isLand(x, z) ? 1 : -1) * distLine(x, z);

  // ── the land's top: rolling turf over the cliffs, rising inland, a level pad for the ruin ──
  const PADY = S * H0 * .96;
  const top0 = (x, z) => S * H0 * (.9 + .16 * fbm(x / 80 + 5, z / 80 - 3, 3)) + sstep(40, 420, edgeBase(x) - z) * S * 16 + sstep(150, 420, edgeBase(x) - z) * 30 * fbm(x / 140, z / 140 + 7, 3);
  const cliffTop = (x, z) => { const d = Math.hypot(x - RUIN[0], z - RUIN[1]); const t = top0(x, z); return d > 46 ? t : PADY + (t - PADY) * sstep(30, 46, d); };
  const SEABED = (x, z) => { const d = distRock(x, z); return -2.5 - Math.min(26, d * .09 + Math.pow(d / 40, 1.4) * 2) + fbm(x / 30, z / 30, 2) * 1.5; };
  const LANDIN = 6.5 * s5 + 2.5; /* the turf starts this far behind the line: the rock's columns are made deeper than it, so the land sheet's skirt (one grid step wide) is always behind rock */
  const ground = (x, z) => { const s = sd(x, z); return s > LANDIN ? cliffTop(x, z) : s > .5 ? cliffTop(x, z) + .4 /* on a column's turf cap */ : SEABED(x, z); };

  // ── the rock: blocks of searock in columns along the line ──
  const RB = stream('bluffs:rock:' + mode), rockParts = [];
  const blockTint = (g, y0, y1, topY, tone = 1) => { // vertex colour: turf on faces that look up near the top, dark and weeded at the water, lichen in bands
    g.computeVertexNormals(); const Pp = g.attributes.position, N = g.attributes.normal, c = new Float32Array(Pp.count * 3);
    for (let i = 0; i < Pp.count; i++) { const x = Pp.getX(i), y = Pp.getY(i), z = Pp.getZ(i), up = N.getY(i), n = fbm(x / 7 + y / 9, z / 7 - y / 5, 2);
      let col = [(.88 + .1 * n) * tone, (.86 + .09 * n) * tone, (.82 + .07 * n) * tone];
      const lich = sstep(.15, .45, fbm(x / 13, y / 6 + z / 13, 2)) * .45; col = col.map((v, k) => v * (1 - lich) + [.78, .78, .6][k] * lich);
      const wet = sstep(2.6 * s5 + 1, .2, y); col = col.map((v, k) => v * (1 - wet) + [.32, .32, .3][k] * wet);
      const weed = sstep(1.2, -.2, y) * sstep(-1.8, -.6, y) * (n > -.2 ? 1 : .4); col = col.map((v, k) => v * (1 - weed) + [.16, .2, .1][k] * weed);
      const grass = up > .55 ? sstep(.55, .8, up) * (y > topY - 4 * s5 ? 1 : sstep(.1, .5, n) * .8) : 0; col = col.map((v, k) => v * (1 - grass) + [1.35, 1.8, .62][k] * (.85 + .3 * n) * grass);
      c.set(col, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); };
  const block = (cx, cy, cz, w, h, d, ry, rx, rz, topY, tone = 1, rough = .15) => { const g = new THREE.BoxGeometry(w, h, d, 2, Math.max(3, Math.round(h / 2.5)), 2), Pp = g.attributes.position;
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(cx, cy, cz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)));
    /* weathering: a displacement by a noise of the world's position, so neighbouring faces bulge and hollow together and edges round off */
    const k = Math.min(w, d) * rough * 2.2; for (let i = 0; i < Pp.count; i++) { const x = Pp.getX(i), y = Pp.getY(i), z = Pp.getZ(i);
      const yk = y > topY - .6 ? 0 : .35; Pp.setXYZ(i, x + fbm(x / 6 + 11, y / 7 + z / 6, 3) * k, Math.min(y + fbm(x / 5 - z / 6, y / 4 + 3, 2) * k * yk, topY + .2), z + fbm(z / 6 - 7, y / 7 - x / 6, 3) * k); }
    const gn = g.toNonIndexed(); g.dispose(); for (const a of Object.keys(gn.attributes)) if (a !== 'position') gn.deleteAttribute(a); blockTint(gn, cy - h / 2, cy + h / 2, topY, tone); worldUV(gn, .065); rockParts.push(gn); };
  // a turf cap on every top: a thin slab in the land's own material, inset a little so the rock's lip shows under it
  const capParts = [], cap = (x, y, z, w, d, ry) => { const g = new THREE.BoxGeometry(w * .93, .34, d * .93, 3, 1, 3), Pp = g.attributes.position;
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y + .03, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1)));
    const c = new Float32Array(Pp.count * 3); for (let i = 0; i < Pp.count; i++) { const n = fbm(Pp.getX(i) / 11, Pp.getZ(i) / 11, 3), top = Pp.getY(i) > y + .1; c.set(top ? [.26 + .08 * n, .42 + .08 * n, .13 + .04 * n] : [.3, .26, .18], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); capParts.push(g); };
  const A = P.arch, BW = 4.5 * s5, archTop = z => A ? A.h * Math.sqrt(Math.max(0, 1 - Math.pow((z - A.z) / (A.w / 2), 2))) : 0;
  const inTunnelX = x => A && x > -40 - HW - 2 && x < -40 + HW + 2;
  // the columns: every BW along the line, from the sea bed to the top; a column stands proud or back by up to 1.1 m, its blocks by 0.35
  const cols = []; { let acc = 0; for (let i = 1; i < dense.length - 1; i++) { acc += 1; if (acc < (cols.next || BW)) continue; acc = 0; const [x, z] = dense[i], [xa, za] = dense[i - 1], [xb, zb] = dense[i + 1], tl = Math.hypot(xb - xa, zb - za), tx = (xb - xa) / tl, tz = (zb - za) / tl; cols.push({ x, z, tx, tz, nx: -tz, nz: tx, w: cols.next || BW }); cols.next = BW * (.55 + RB() * 1.0); } }
  let nBlocks = 0; const footRocks = [];
  for (const c of cols) { if (c.x < -420 || c.x > 1420) continue; const topY = cliffTop(c.x - c.nx * 4, c.z - c.nz * 4), kind = RB(), cs = (kind < .14 ? -(2.5 + 3 * RB()) : kind < .32 ? 1.2 + 2 * RB() : (RB() - .5) * 1.6) * s5, cTone = .78 + .36 * RB(), ry = Math.atan2(c.tx, c.tz) + Math.PI / 2;
    let y = -6 - 3 * s5; const tun = inTunnelX(c.x) && Math.abs(c.z - A.z) < A.w / 2 + .5; if (tun) y = archTop(c.z) - .2;
    while (y < topY - .3) { let bh = (5 + 8 * RB()) * s5; if (y + bh > topY - 1.2 * s5) bh = topY + .2 - y; const notch = y < 3.2 * s5 && y + bh > 0 ? -1.4 * s5 : 0;
      const off = cs + (RB() - .5) * .7 * s5 + notch, d = (6 + 4 * RB()) * s5 + 4.5 + Math.max(0, off), w = c.w * (1.14 + RB() * .16);
      const bx = c.x - c.nx * (d / 2 - off) + c.tx * (RB() - .5) * .4, bz = c.z - c.nz * (d / 2 - off) + c.tz * (RB() - .5) * .4, bry = ry + (RB() - .5) * .22; if (y + bh >= topY - .01) cap(bx, y + bh, bz, w, d, bry);
      block(bx, y + bh / 2, bz, w, bh, d, bry, (RB() - .5) * .06, (RB() - .5) * .06, topY, cTone * (.86 + .28 * RB())); nBlocks++; y += bh; }
    if (RB() < .55) for (let k = 0, n = 1 + Math.floor(RB() * 3); k < n; k++) { const t = 1 + RB() * 6 * s5; footRocks.push([c.x + c.nx * t + c.tx * (RB() - .5) * BW, c.z + c.nz * t + c.tz * (RB() - .5) * BW, (.8 + RB() * 1.6) * s5]); } }
  // the arch: its soffit (a course of blocks over the opening, across the headland) and the tunnel's two walls inside the headland
  const faceX = (z, side) => { let x = -40; while (Math.abs(x + 40) < 80 && edgeZ(x) > z) x += side * .25; return x; };
  if (A) { const x0 = faceX(A.z, -1) - 1, x1 = faceX(A.z, 1) + 1, topH = cliffTop(-40, A.z);
    for (let z = A.z - A.w / 2; z <= A.z + A.w / 2 + .01; z += BW * .7) for (let x = x0; x <= x1; x += BW) { const t = archTop(z); block(x, t + 1.6 * s5, z, BW * 1.1, 3.2 * s5, BW * .85, (RB() - .5) * .1, 0, 0, topH); nBlocks++; }
    for (const e of [-1, 1]) { const z = A.z + e * (A.w / 2 + BW * .4), wx0 = faceX(z, -1) + 2.5, wx1 = faceX(z, 1) - 2.5; for (let x = wx0; x <= wx1; x += BW) for (let y = -6; y < topH - 1; ) { const bh = Math.min((2.4 + 2.6 * RB()) * s5, topH - y); block(x, y + bh / 2, z, BW * 1.1, bh, BW * .9, 0, 0, 0, topH); nBlocks++; y += bh; } }
    for (let k = 0; k < 14; k++) footRocks.push([x0 + RB() * (x1 - x0), A.z + (RB() - .5) * A.w * .8, (.9 + RB() * 1.8) * s5]); }
  // the stacks: three to five columns standing free, each a little shorter than the next, tapering; turf on the top
  for (const s of stacks) { const R = stream('bluffs:stack:' + s.i), n = 3 + Math.floor(R() * 3), bw = Math.max(3, s.r * .9);
    for (let c = 0; c < n; c++) { const a = c / n * 6.28 + R(), rr = c === 0 ? 0 : s.r * .45, cx = s.x + Math.cos(a) * rr, cz = s.z + Math.sin(a) * rr, h = s.h * (c === 0 ? 1 : .62 + R() * .3), ry = R() * 3;
      for (let y = -6; y < h - .3; ) { let bh = (2.4 + 2.6 * R()) * s5; if (y + bh > h - 1) bh = h - y; const k = 1 - .25 * (y / h), sx = cx + (R() - .5) * .6, sz = cz + (R() - .5) * .6, sw = bw * k * (1 + R() * .2), sd2 = bw * k * (.85 + R() * .25), sry = ry + (R() - .5) * .15; if (y + bh >= h - .01) cap(sx, y + bh, sz, sw, sd2, sry);
        block(sx, y + bh / 2, sz, sw, bh, sd2, sry, (R() - .5) * .04, (R() - .5) * .04, h); nBlocks++; y += bh; } }
    for (let k = 0; k < 8; k++) { const a = R() * 6.28, t = s.r * (.9 + R() * .9); footRocks.push([s.x + Math.cos(a) * t, s.z + Math.sin(a) * t, (.8 + R() * 1.8) * s5]); } }
  // the boulders at the feet: rough icosahedra, wet and weeded
  // the reef the wreck lies on, at the cove's sunlit mouth
  const WX = 62, WZ = edgeZ(62) + 24 * Math.max(1, s5); for (let k = 0; k < 9; k++) { const a = k * 2.4; footRocks.push([WX + Math.cos(a) * (3 + k * .9), WZ + Math.sin(a) * (2 + k * .6), (1 + (k % 3) * .5) * s5]); }
  for (const [x, z, r] of footRocks) { const g = new THREE.IcosahedronGeometry(r, 2), Pp = g.attributes.position, o = RB() * 50; for (let i = 0; i < Pp.count; i++) { const vx = Pp.getX(i) / r, vy = Pp.getY(i) / r, vz = Pp.getZ(i) / r, k = .8 + .45 * fbm(vx * 1.3 + o, vz * 1.3 + vy, 2); Pp.setXYZ(i, Pp.getX(i) * k * 1.2, Pp.getY(i) * k * .7, Pp.getZ(i) * k); }
    g.translate(x, -.4 + RB() * .6, z); const gn = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(gn.attributes)) if (a !== 'position') gn.deleteAttribute(a); blockTint(gn, -1, 1, 99); worldUV(gn, .11); rockParts.push(gn); }
  const rockMat = mat('searock', { ns: 1.4, color: 0xbdb9b0, rough: .92 }); rockMat.vertexColors = true;
  const rock = add(new THREE.Mesh(mergeGeometries(rockParts), rockMat)); rockParts.forEach(g => g.dispose());

  // ── the land: one sheet, turf on the top and the sea bed below the rock; a footpath 9 m back from the edge ──
  { const X0 = -440, X1 = 1440, Z0 = -430, Z1 = 330, st = 2.5, nx = (X1 - X0) / st, nz = (Z1 - Z0) / st, pos = [], col = [], idx = [], LF = [], BF = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + i * st, z = Z0 + j * st, s = sd(x, z), y = s > LANDIN ? cliffTop(x, z) : SEABED(x, z); pos.push(x, y, z);
      const n = fbm(x / 11, z / 11, 3), m = fbm(x / 40 + 9, z / 40, 2); let c;
      if (s > LANDIN) { c = [.26 + .08 * n + .05 * m, .42 + .08 * n, .13 + .04 * n]; const path = Math.exp(-Math.pow((s - 9 * s5) / 1.1, 2)) * (n > -.3 ? 1 : .5); c = c.map((v, k) => v * (1 - path * .8) + [.42, .36, .26][k] * path * .8);
        const edge = sstep(LANDIN + 5, LANDIN, s); c = c.map((v, k) => v * (1 - edge * .4) + [.44, .46, .3][k] * edge * .4); }
      else c = [.2 + .05 * n, .21 + .05 * n, .19 + .04 * n];
      if (s <= LANDIN && s > -6) c = [.17, .16, .14];
      LF.push(s > LANDIN ? 1 : 0); BF.push(A && Math.abs(z - A.z) < A.w / 2 + 3 && Math.abs(x + 40) < HW + 12 ? 1 : 0); col.push(...c); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1, q = [a, b, c, d], nl = q.reduce((t, v) => t + LF[v], 0);
      if (nl > 0 && nl < 4 && q.some(v => BF[v])) continue; /* no skirt across the arch's mouths: the tunnel stays open */
      idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const turfMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }); add(new THREE.Mesh(g, turfMat), false);
    const cg = mergeGeometries(capParts); capParts.forEach(x => x.dispose()); add(new THREE.Mesh(cg, turfMat), false); }

  // ── the turf's dress near the edge: tussocks of grass, and the sea pink (thrift) in cushions along the brink ──
  const plant = kind => { const R = stream('bluffs:plant:' + kind), parts = [];
    if (kind === 'tussock') for (let s = 0; s < 12; s++) { const L = .18 + R() * .26, g = new THREE.PlaneGeometry(.035, L, 1, 2); g.translate(0, L / 2, 0); g.rotateX(-.25 - R() * .3); g.rotateY(s / 7 * 6.28); parts.push(tint(g, [.34 + R() * .1, .48 + R() * .08, .2])); }
    if (kind === 'thrift') { const g = new THREE.SphereGeometry(.2, 8, 4, 0, 6.28, 0, 1.6); g.scale(1, .55, 1); parts.push(tint(g, [.22, .36, .14]));
      for (let s = 0; s < 9; s++) { const a = R() * 6.28, r = R() * .14, h = .14 + R() * .1, st = new THREE.CylinderGeometry(.006, .006, h, 3); st.translate(Math.cos(a) * r, .08 + h / 2, Math.sin(a) * r); parts.push(tint(st, [.3, .42, .2]));
        const f = new THREE.IcosahedronGeometry(.032, 0); f.translate(Math.cos(a) * r, .08 + h, Math.sin(a) * r); parts.push(tint(f, [.95, .55, .72])); } }
    const g = mergeGeometries(parts); g.computeVertexNormals(); return g; };
  function tint(g, c) { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
  const counts = { caps: capParts.length, blocks: nBlocks, columns: cols.length, footRocks: footRocks.length };
  for (const [kind, n, band] of [['tussock', 40000, 46], ['thrift', 4200, 9]]) { const R = stream('bluffs:scatter:' + kind), M = [], m = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let k = 0; k < n * 6 && M.length < n; k++) { const x = -150 + R() * 400, z = -140 + R() * 230, s = sd(x, z); if (s < 1.5 || s > band * s5 + LANDIN || Math.hypot(x - RUIN[0], z - RUIN[1]) < 26) continue;
      const sc = .7 + R() * .8; q.setFromEuler(new THREE.Euler(0, R() * 6.28, 0)); m.compose(new THREE.Vector3(x, cliffTop(x, z) - .02 + (s < LANDIN ? .4 : 0), z), q, new THREE.Vector3(sc, sc, sc)); M.push(m.clone()); }
    const im = new THREE.InstancedMesh(plant(kind), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide }), M.length); M.forEach((mm, i) => im.setMatrixAt(i, mm)); add(im, false); counts[kind] = M.length; }

  // ── the sea: a sheet whose rings widen to the horizon, waves summed from five trains running onshore; white water by the distance to the rock ──
  { const sw = P.swell, xs = [], zs = []; const ring = (c0, c1, st, far) => { const out = []; for (let v = c0; v <= c1; v += st) out.push(v); let v = c1, d = st; while (v < far) { d *= 1.12; v += d; out.push(v); } return out; };
    const ax = ring(0, 460, 2.5, 9000), axe = ring(0, 1440, 2.5, 9000), az = ring(0, 420, 2.5, 9000); for (let i = ax.length - 1; i > 0; i--) xs.push(-ax[i]); xs.push(...axe); for (let i = az.length - 1; i > 0; i--) zs.push(80 - az[i]); for (const v of az) zs.push(80 + v);
    const W = [[40, 1, -.1], [23, .55, .35], [13, .3, -.4], [7.5, .16, .15], [4.2, .08, .7]].map(([L, a, dir], i) => ({ k: 6.283 / L, a: a * sw, dx: Math.sin(dir), dz: -Math.cos(dir), ph: i * 1.7 }));
    const asum = W.reduce((s, w) => s + w.a, 0), nx = xs.length, nz = zs.length, pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), idx = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = xs[i], z = zs[j], o = (j * nx + i) * 3, far = Math.hypot(Math.max(0, -400 - x, x - 1300), z - 80), fade = sstep(1800, 500, far);
      const land = isLand(x, z) && distLine(x, z, 12) > 4; const d = land ? 0 : distRock(x, z);
      let h = 0; for (const w of W) h += w.a * Math.sin((x * w.dx + z * w.dz) * w.k + w.ph + fbm(x / 60, z / 60, 2) * 2); h *= fade * (1 + .35 * sstep(40, 4, d));
      pos[o] = x; pos[o + 1] = h; pos[o + 2] = z;
      const n1 = fbm(x / 9, z / 9, 3), n2 = fbm(x / 25 + 4, z / 25, 2), n3 = fbm(x / 4, z / 4, 2);
      let f = Math.exp(-d / (2 + 2.6 * sw)) * (.8 + .5 * n1);
      f += sstep(.8, .97, Math.sin(d / (5 + 2 * sw) - n2 * 6) * .5 + .5) * Math.exp(-d / (12 + 20 * sw)) * sstep(-.1, .4, n3) * .8;
      f += sstep(.62, .95, h / asum) * sstep(.28, .5, n3) * .45 * fade;
      f = Math.min(1, Math.max(0, f)) * (d > 0 ? 1 : 0);
      const sh = Math.exp(-d / 45), deep = [.04, .14, .24], shal = [.08, .3, .36], sea = deep.map((v, k) => v * (1 - sh) + shal[k] * sh), foam = [.88, .92, .92];
      const lift = .9 + .2 * n2; for (let k = 0; k < 3; k++) col[o + k] = (sea[k] * (1 - f) + foam[k] * f) * lift; }
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    { const uv = new Float32Array(nx * nz * 2); for (let k = 0; k < nx * nz; k++) { uv[k * 2] = pos[k * 3] / 14; uv[k * 2 + 1] = pos[k * 3 + 2] / 14; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
    const T = 6.2832, rip = texPair(256, (x, y) => [.5 + .22 * Math.sin(T * (x * 3 + .35 * Math.sin(T * y * 2))) + .18 * Math.sin(T * (y * 5 + .4 * Math.sin(T * x * 3))) + .1 * Math.sin(T * (x * 7 + y * 4)), .5, .5, .5], 1.6);
    const sea = add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .24, metalness: .08, normalMap: rip.normalMap, normalScale: new THREE.Vector2(.55, .55) })), false); sea.receiveShadow = true; counts.seaVerts = nx * nz; }

  // ── spray: soft white puffs off the feet where the swell meets the rock, higher and more of them the heavier the sea ──
  { const R = stream('bluffs:spray:' + mode), m = new THREE.SpriteMaterial({ map: puffTex(), color: 0xf4f6f4, transparent: true, depthWrite: false, opacity: .3 }); let n = 0;
    const seaCols = cols.filter(c => c.x > -330 && c.x < 900 && c.nz > -.2);
    for (let k = 0; k < P.spray * 3 && n < P.spray; k++) { let x, z, rr; if (R() < .78) { const c = seaCols[Math.floor(R() * seaCols.length)]; x = c.x + c.nx * (5 + R() * 8); z = c.z + c.nz * (5 + R() * 8); } else { const s = stacks[Math.floor(R() * stacks.length)]; const a = R() * 6.28; x = s.x + Math.cos(a) * s.r * 1.2; z = s.z + Math.sin(a) * s.r * 1.2; }
      const y = Math.pow(R(), 1.8) * (2 + 3 * P.swell * P.swell) + .5, sz = (5 + R() * 9) * Math.pow(P.swell, .7), sp = new THREE.Sprite(m.clone()); sp.material.opacity = (.05 + R() * .12) * sstep(4 * P.swell * P.swell + 6, 0, y); sp.position.set(x, y, z); sp.scale.set(sz * 1.5, sz * .85, 1); group.add(sp); n++; }
    counts.spray = n; }

  // ── the ruin on the top: the kit's Gatelands tower house, cold (places.js), its gate to the sea ──
  const keep = gatelandsTowerHouse({ held: false, key: 'bluffs:keep' }, stream('bluffs:keep')); keep.group.position.set(RUIN[0], PADY, RUIN[1]); keep.group.rotation.y = .35; group.add(keep.group); tris += keep.tris; draws += keep.draws;
  // ── the wreck in the cove: a Gatelands cog (17 m) on the rocks, her sail gone, heeled over ──
  
  const wreck = gatelandsCog({}, stream('bluffs:wreck')); wreck.group.children.filter(c => c.name === 'sail').forEach(c => wreck.group.remove(c));
  wreck.group.position.set(WX, -.35, WZ); wreck.group.rotation.set(.12, 1.25, .34, 'YXZ'); group.add(wreck.group); wreck.group.traverse(c => { if (c.isMesh) { c.castShadow = c.receiveShadow = true; tris += (c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3; draws++; } });

  // ── where the people stand and where the camera looks from ──
  const H = cliffTop(-40, 20), Hs = PADY, at = (x, z) => [x, cliffTop(x, z), z];
  const stand = { brink: { x: faceX(A ? A.z : 50, -1) + 2.2, z: A ? A.z : 50, ry: -Math.PI / 2 }, path1: { x: 8, z: edgeZ(8) - 10 * s5, ry: -1.2 }, path2: { x: 11, z: edgeZ(11) - 11.5 * s5, ry: -1.1 }, gate: { x: RUIN[0] + 4, z: RUIN[1] + 24, ry: .3 } };
  const view = {
    wide: [-235, 18 + .3 * H, 100, 60, .26 * H, 10],
    arch: [-165, 6 + .08 * H, (A ? A.z : 50) + 16, -40, .32 * H, A ? A.z : 50],
    scale: [-118, .5 * H + 4, (A ? A.z : 50) - 10, -52, .62 * H, A ? A.z : 50],
    wreck: [30, 8 + .1 * H, 72, 78, .3 * H, -34],
    far: [-430, 3.2 * H + 160, 420, 60, 0, -30] };
  return { group, ground, cliffTop, edgeZ, tris: Math.round(tris), draws, counts, H: +H.toFixed(1), Hs: +Hs.toFixed(1), arch: A ? { w: A.w, h: A.h, z: A.z } : null, stacks: stacks.map(s => ({ x: s.x, z: +s.z.toFixed(1), h: +s.h.toFixed(1) })), wreck: [WX, +WZ.toFixed(1)], wreckBox: (b => [b.min.toArray().map(v => +v.toFixed(1)), b.max.toArray().map(v => +v.toFixed(1))])(new THREE.Box3().setFromObject(wreck.group)), stand, view };
}
