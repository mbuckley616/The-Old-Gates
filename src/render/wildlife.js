/* global THREE */
// What lives in a region besides its hares, its flocks and its fish (render/life.js), each read from the region's own
// `life` table (Session 3493; the Deepwood's is world/woodlife.js). All of it is drawn and heard and nothing more: none
// of it is saved, hunted, solid or in anything's way, and no roll here decides an outcome.
//   deer         herds that graze, lift their heads and watch you, and bound away between the trunks (the body and the
//                gait of the deer you can hunt, actors/foes.js, with nothing of a foe behind them)
//   herons       one stands in the shallows and, when you come near, lifts off slowly and goes away down the water
//   pigeons      a few feed on the ground and clatter up into the trees when you come close
//   squirrels    one sits at the foot of a tree, runs up it when you come near, and keeps the trunk between you
//   dragonflies  hold and dart over the water's edge by day, worked out wholly in the shader
//   glow         fireflies and moths in the dark under great trees: a field that goes with the eye, in the shader
//   owl          crosses between great trees at dusk and by night, without a sound
//   calls        what is heard by place and hour: a lark, a crow, a woodpecker's knock, a raven
// And a stillness (`G.still`, 0 to 1): when what hunts in the wood by night is near, the small things stop a little
// before it could be seen. The fireflies go out, nothing calls, and the night's crickets fall silent (game/play.js).
import * as Land from '../world/land.js';
import { G, say } from '../game/ctx.js';
import { Zones } from '../world/collide.js';
import { U, HEAD, FOG, lambert, mergeGeos, paint } from './shared.js';
import { rng, lerp, smooth, clamp, damp, dampAngle } from '../core/util.js';
import { buildDeer, WolfAnim } from '../actors/foes.js';

const TAU = Math.PI * 2;
/* every number a first guess. A herd watches from `watch` m and bolts at `bolt` (or after `wait` s of being watched
   from nearer than three quarters of `watch`), runs until you are `safe` m off, and is drawn within `far` of the eye;
   crouched, you come to `creep` of those distances. A heron lifts at `heron` m, pigeons at `pigeon`, a squirrel climbs
   at `squirrel` and comes down when you have been `calm` m off for a while. `still`: how near what hunts must be for
   the wood to go quiet; `owl`: seconds between its crossings */
export const WILD = { watch: 32, bolt: 18, wait: 7, safe: 80, far: 190, creep: 0.55, run: 8.4, walk: 1.1, heron: 24, pigeon: 13, squirrel: 11, calm: 24, still: 95, owl: [24, 50] };

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3();
const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
const yawTo = (dx, dz) => Math.atan2(-dx, -dz);

// ---- shapes
const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
const ball = (rx, ry, rz, ws = 7, hs = 5) => new THREE.SphereGeometry(1, ws, hs).scale(rx, ry, rz);
const rod = (r0, r1, len, n = 5) => new THREE.CylinderGeometry(r0, r1, len, n);
/* a flat shape lying in the plane of the wings, from points [x, z] */
function plate(pts) {
  const pos = []; for (let i = 1; i < pts.length - 1; i++) pos.push(pts[0][0], 0, pts[0][1], pts[i][0], 0, pts[i][1], pts[i + 1][0], 0, pts[i + 1][1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return g;
}
/* One piece of a bird in its two poses: `fly` is how it lies in flight, which is the drawn position, and `rest` how it
   lies standing (`aRest`); the shader goes between them by how far the wings are out. A wing's vertices carry how far
   out along the wing they are (`aWing`, signed), and are lifted by the beat */
function piece(g, hex, rest, fly, root = null) {
  if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv');
  const a = g.clone().applyMatrix4(fly), b = g.clone().applyMatrix4(rest), n = a.attributes.position.count, w = new Float32Array(n);
  if (root !== null) for (let i = 0; i < n; i++) { const x = a.attributes.position.getX(i); w[i] = Math.sign(x) * Math.max(1e-4, Math.abs(x) - root); }
  paint(a, hex); a.setAttribute('aRest', b.attributes.position.clone()); a.setAttribute('aWing', new THREE.BufferAttribute(w, 1));
  return a;
}
/* a wing in strips from the body out, each [how far out it ends, its colour]. At rest it is folded: laid back along the
   flank on edge, its leading edge up, `fold` of its length and `deep` of its breadth, from the shoulder at
   (side, restY, restZ), and sloping down toward the tail as the body does (`tilt`) */
function wing(sd, root, span, chord, strips, y, restY, restZ, fold = 0.62, side = root, tilt = 0.16, deep = fold) {
  const ct = Math.cos(tilt), st = Math.sin(tilt);
  const folded = new THREE.Matrix4().makeBasis(_x.set(0, -st * sd, ct * sd), _y.set(-sd, 0, 0), _z.set(0, -ct, -st)).scale(_s.set(fold, 1, deep)).setPosition(sd * side, restY + root * fold * st, restZ - root * fold * ct);
  const out = []; let x0 = root;
  const lead = (x) => -chord * 0.5 + chord * 0.32 * ((x - root) / (span - root)) ** 2, trail = (x) => chord * 0.5 - chord * 0.42 * ((x - root) / (span - root)) ** 1.6;
  for (const [to, hex] of strips) {
    const x1 = root + (span - root) * to, xm = (x0 + x1) / 2;
    const pts = sd > 0 ? [[x0, lead(x0)], [x0, trail(x0)], [xm, trail(xm)], [x1, trail(x1)], [x1, lead(x1)], [xm, lead(xm)]] : [[-x0, lead(x0)], [-xm, lead(xm)], [-x1, lead(x1)], [-x1, trail(x1)], [-xm, trail(xm)], [-x0, trail(x0)]];
    out.push(piece(plate(pts), hex, folded, mat4(0, y, 0), root));
    x0 = x1;
  }
  return out;
}
/* a heron: grey, a white head with a black plume, a long yellow bill, long legs. Standing it is 1.15 m to the crown;
   in flight the neck is drawn back onto the shoulders and the legs trail behind */
function heronGeo() {
  const grey = 0x66717e, pale = 0xcfd3d2, dark = 0x1e222a, bill = 0xd7a321, leg = 0x6d6a48, H = Math.PI / 2;
  const P = [
    piece(ball(0.1, 0.1, 0.25, 8, 6), grey, mat4(0, 0.66, 0.02, 0.95), mat4(0, 0, 0.02)),
    piece(ball(0.07, 0.06, 0.12, 6, 4), pale, mat4(0, 0.7, -0.1, 0.95), mat4(0, -0.03, -0.12)),                  // the breast
    piece(rod(0.026, 0.04, 0.26), pale, mat4(0, 0.9, -0.14, -0.3), mat4(0, 0.03, -0.2, H, 0, 0, 1, 0.5, 1)),     // the neck's two lengths
    piece(rod(0.022, 0.026, 0.22), pale, mat4(0, 1.08, -0.14, 0.32), mat4(0, 0.07, -0.25, H, 0, 0, 1, 0.4, 1)),
    piece(ball(0.04, 0.04, 0.062, 6, 4), pale, mat4(0, 1.2, -0.2), mat4(0, 0.09, -0.33)),
    piece(ball(0.034, 0.016, 0.09, 5, 3), dark, mat4(0, 1.235, -0.14, -0.25), mat4(0, 0.125, -0.27, -0.2)),      // the plume
    piece(new THREE.ConeGeometry(0.017, 0.17, 5), bill, mat4(0, 1.19, -0.33, -H + 0.1), mat4(0, 0.08, -0.46, -H)),
    piece(ball(0.05, 0.02, 0.1, 5, 3), dark, mat4(0, 0.5, 0.2, 0.95), mat4(0, 0, 0.28)),                         // the tail
  ];
  for (const sd of [1, -1]) {
    P.push(piece(new THREE.BoxGeometry(0.016, 0.62, 0.016), leg, mat4(sd * 0.045, 0.31, 0.06), mat4(sd * 0.03, -0.04, 0.55, H)));
    P.push(...wing(sd, 0.07, 0.92, 0.36, [[0.62, grey], [1, dark]], 0.03, 0.8, -0.1, 0.46, 0.095, 0.95, 0.34));
  }
  return mergeGeos(P);
}
/* an owl: round-headed and broad-winged, pale beneath, with a face. It is only ever seen flying */
function owlGeo() {
  const buff = 0xd6c6a2, pale = 0xf3eddd, brown = 0xb5a17a, dark = 0x1c1712;
  const at = (x, y, z, rx = 0) => mat4(x, y, z, rx);
  const P = [
    piece(ball(0.1, 0.095, 0.17, 8, 6), buff, at(0, 0, 0.02), at(0, 0, 0.02)),
    piece(ball(0.085, 0.07, 0.14, 7, 4), pale, at(0, -0.035, 0), at(0, -0.035, 0)),
    piece(ball(0.1, 0.1, 0.095, 8, 6), buff, at(0, 0.03, -0.17), at(0, 0.03, -0.17)),
    piece(ball(0.08, 0.08, 0.025, 8, 4), pale, at(0, 0.03, -0.255), at(0, 0.03, -0.255)),                         // the face
    piece(new THREE.ConeGeometry(0.012, 0.035, 4), 0x8a7a44, at(0, 0.012, -0.285, -2.4), at(0, 0.012, -0.285, -2.4)),
    piece(ball(0.075, 0.012, 0.09, 6, 3), brown, at(0, 0, 0.22), at(0, 0, 0.22)),
  ];
  for (const sd of [1, -1]) {
    P.push(piece(ball(0.017, 0.017, 0.008, 5, 3), dark, at(sd * 0.035, 0.045, -0.275), at(sd * 0.035, 0.045, -0.275)));
    P.push(...wing(sd, 0.08, 0.6, 0.34, [[0.55, buff], [1, brown]], 0.03, 0.02, -0.08, 0.5, 0.1));
  }
  return mergeGeos(P);
}
/* a woodpigeon: plump and grey, a small head, a white patch on the neck and a white bar across the wing */
function pigeonGeo() {
  const grey = 0x7b858f, blue = 0x69768a, pink = 0x9b8088, white = 0xeeeeea, dark = 0x2f3339, H = Math.PI / 2;
  const P = [
    piece(ball(0.075, 0.072, 0.135, 8, 6), grey, mat4(0, 0.15, 0.01, 0.45), mat4(0, 0, 0.01)),
    piece(ball(0.066, 0.06, 0.085, 6, 4), pink, mat4(0, 0.165, -0.055, 0.45), mat4(0, -0.012, -0.06)),
    piece(ball(0.04, 0.04, 0.046, 6, 4), blue, mat4(0, 0.28, -0.1), mat4(0, 0.03, -0.16)),
    piece(new THREE.ConeGeometry(0.011, 0.04, 4), 0xc9762c, mat4(0, 0.275, -0.16, -H), mat4(0, 0.025, -0.22, -H)),
    piece(ball(0.05, 0.012, 0.085, 5, 3), dark, mat4(0, 0.085, 0.15, 0.3), mat4(0, 0, 0.2)),
  ];
  for (const sd of [1, -1]) {
    P.push(piece(ball(0.012, 0.022, 0.03, 4, 3), white, mat4(sd * 0.036, 0.235, -0.085), mat4(sd * 0.036, 0.02, -0.125)));
    P.push(piece(new THREE.BoxGeometry(0.01, 0.07, 0.01), 0xb04a44, mat4(sd * 0.03, 0.035, 0.02), mat4(sd * 0.02, -0.05, 0.08, H, 0, 0, 1, 0.3, 1)));
    P.push(...wing(sd, 0.05, 0.4, 0.17, [[0.42, grey], [0.55, white], [1, dark]], 0.02, 0.2, -0.07, 0.6, 0.07, 0.45, 0.5));
  }
  return mergeGeos(P);
}
/* a red squirrel: russet, pale beneath, tufted ears, and a tail as big as itself carried up over its back */
function squirrelGeo() {
  const red = 0x743214, tail = 0x853d16, pale = 0xcfc3ad, dark = 0x44200c;
  const b = (rx, ry, rz, x, y, z, hex, rot = 0) => { const g = ball(rx, ry, rz, 6, 4).toNonIndexed(); g.deleteAttribute('uv'); if (rot) g.rotateX(rot); g.translate(x, y, z); return paint(g, hex); };
  const P = [
    b(0.045, 0.05, 0.085, 0, 0.07, 0, red, 0.25), b(0.036, 0.03, 0.07, 0, 0.045, -0.015, pale, 0.25),
    b(0.034, 0.034, 0.043, 0, 0.115, -0.1, red), b(0.014, 0.012, 0.014, 0, 0.105, -0.142, 0x1a120c),
    b(0.034, 0.04, 0.05, 0, 0.08, 0.105, tail), b(0.044, 0.06, 0.046, 0, 0.15, 0.14, tail), b(0.048, 0.06, 0.046, 0, 0.225, 0.12, tail), b(0.036, 0.04, 0.04, 0, 0.275, 0.075, dark),
  ];
  for (const sd of [1, -1]) {
    const e = new THREE.ConeGeometry(0.011, 0.04, 4).toNonIndexed(); e.deleteAttribute('uv'); e.translate(sd * 0.02, 0.16, -0.085); P.push(paint(e, dark));
    P.push(b(0.014, 0.03, 0.02, sd * 0.03, 0.03, -0.06, red), b(0.02, 0.03, 0.035, sd * 0.035, 0.035, 0.05, red));
  }
  return mergeGeos(P);
}

/* birds that are moved one by one (the flocks are moved in the shader, render/life.js): one draw a kind */
class Fowl {
  constructor(scene, geo, n, name) {
    this.n = n; this.pose = new Float32Array(n * 2);
    geo.setAttribute('aPose', new THREE.InstancedBufferAttribute(this.pose, 2));
    const m = lambert({ vertexColors: true, side: THREE.DoubleSide }, {
      key: 'fowl', vpars: 'attribute vec3 aRest; attribute float aWing; attribute vec2 aPose;',
      vmain: `transformed = mix(aRest, transformed, aPose.y);
        { float reach_ = abs(aWing) * aPose.y; transformed.y += sin(aPose.x) * reach_; transformed.x -= sign(aWing) * reach_ * (1.0 - cos(aPose.x)); }
        if (aWing != 0.0 && aPose.y < 0.5) vNormal = -vNormal;   /* folded, a wing's upper side is the one turned out: lit as that */`,
    });
    this.mesh = new THREE.InstancedMesh(geo, m, n); this.mesh.frustumCulled = false; this.mesh.name = name; this.mesh.visible = false;
    for (let i = 0; i < n; i++) this.hide(i);
    scene.add(this.mesh);
  }
  /* where one is, which way it faces and tips, how big, where its wings are in their beat and how far out they are */
  set(i, x, y, z, yaw, pitch, size, flap, spread, roll = 0) {
    _e.set(pitch, yaw, roll); _q.setFromEuler(_e); _p.set(x, y, z); _s.setScalar(size);
    this.mesh.setMatrixAt(i, _m.compose(_p, _q, _s)); this.pose[i * 2] = flap; this.pose[i * 2 + 1] = spread;
  }
  hide(i) { this.mesh.setMatrixAt(i, _m.makeScale(0, 0, 0)); }
  done(any) { this.mesh.visible = any; if (!any) return; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.geometry.attributes.aPose.needsUpdate = true; }
}

// ---- the ground: is anything solid standing at (x, z), and may a deer or a pigeon stand there
function trunk(Z, x, z, pad) {
  const cx = Math.floor(x / 8), cz = Math.floor(z / 8);
  for (let j = cz - 1; j <= cz + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) { const a = Z.grid.get(i + ',' + j); if (a) for (const it of a) if (it.t === 0 && Math.hypot(x - it.x, z - it.z) < it.r + pad) return true; }
  return false;
}
function stands(Z, x, z, pad = 0.5) {
  if (Math.abs(x) > 960 || Math.abs(z) > 960) return false;
  const h = Land.heightAt(x, z);
  return h > Land.waterAt(x, z) + 0.15 && Land.slopeAt(x, z) < 0.75 && !trunk(Z, x, z, pad);
}
/* the nearest place to (x, z) that `ok` takes, looked for in rings out to `far` */
function seek(x, z, far, ok, step = 1.5) {
  if (ok(x, z)) return [x, z];
  for (let r = step; r <= far; r += step) for (let k = 0, n = Math.ceil(TAU * r / step); k < n; k++) { const a = k / n * TAU + r, qx = x + Math.cos(a) * r, qz = z + Math.sin(a) * r; if (ok(qx, qz)) return [qx, qz]; }
  return null;
}

// ---- deer
const COATS = [{ fur: 0x8a623c, dark: 0x5a3e26 }, { fur: 0x94703f, dark: 0x60452a }, { fur: 0x7d5a38, dark: 0x4e3722 }];
class Herd {
  constructor(scene, h, region) {
    this.h = h; this.cx = h.x; this.cz = h.z; this.mode = 'calm'; this.t = 0; this.deer = []; this.shown = false; this.moved = false; this.Z = Zones[region];
    const R = rng('wildlife:herd:' + h.id);
    for (let i = 0; i < h.n; i++) {
      const stag = i === 0 && h.stag !== false, T = rng('wildlife:deer:' + h.id + ':' + i);
      const at = seek(h.x + R.range(-6, 6), h.z + R.range(-6, 6), 12, (x, z) => stands(this.Z, x, z, 1)) || [h.x, h.z];
      const rig = buildDeer({ ...R.pick(COATS), antlers: stag }), anim = new WolfAnim(rig, stag ? 1.08 : R.range(0.9, 0.98), T);
      rig.root.visible = false; scene.add(rig.root);
      this.deer.push({ rig, anim, x: at[0], z: at[1], y: 0, yaw: R.range(0, TAU), v: 0, goal: null, t: R.range(0, 6), graze: true, T, hx: at[0], hz: at[1], st: { zone: region, mode: 'move', vx: 0, vz: 0, vy: 0 } });
    }
  }
  show(v) { if (this.shown === v) return; this.shown = v; for (const d of this.deer) d.rig.root.visible = v; }
  /* back where they live, at rest: done only when nobody is near enough to see it */
  home() { this.cx = this.h.x; this.cz = this.h.z; this.mode = 'calm'; this.moved = false; for (const d of this.deer) { d.x = d.hx; d.z = d.hz; d.goal = null; d.v = 0; } }
  update(dt, eye, p) {
    const far = Math.hypot(this.cx - eye.x, this.cz - eye.z);
    if (far > WILD.far) { this.show(false); if (this.moved && far > WILD.far + 70) this.home(); return; }
    this.show(true);
    const Z = this.Z, k = p && p.sneak ? WILD.creep : 1; let pd = 1e9;
    if (p && !p.dead) for (const d of this.deer) pd = Math.min(pd, Math.hypot(d.x - p.pos.x, d.z - p.pos.z));
    if (this.mode === 'calm') { if (pd < WILD.watch * k) { this.mode = 'watch'; this.t = 0; } }
    else if (this.mode === 'watch') {
      this.t += dt;
      if (pd < WILD.bolt * k || (this.t > WILD.wait && pd < WILD.watch * k * 0.75)) { this.mode = 'flee'; this.t = 0; this.moved = true; say('deer_bleat', _p.set(this.deer[0].x, this.deer[0].y + 1, this.deer[0].z), 0.5); }
      else if (pd > WILD.watch * k + 8) this.mode = 'calm';
    } else if ((this.t += dt) > 2 && pd > WILD.safe) {
      this.mode = 'calm'; let sx = 0, sz = 0; for (const d of this.deer) { sx += d.x; sz += d.z; d.goal = null; d.t = d.T.range(1, 4); }
      this.cx = sx / this.deer.length; this.cz = sz / this.deer.length;
    }
    for (const d of this.deer) {
      let want = d.yaw, speed = 0;
      if (this.mode === 'calm') {
        d.t -= dt;
        if (d.t <= 0) {
          d.t = d.T.range(3, 10); d.graze = d.T() < 0.7; d.goal = null;
          if (d.T() < 0.5) { const a = d.T() * TAU, r = 2 + d.T() * 6, gx = this.cx + Math.cos(a) * r, gz = this.cz + Math.sin(a) * r; if (stands(Z, gx, gz, 1)) d.goal = [gx, gz]; }
        }
        if (d.goal) { const dx = d.goal[0] - d.x, dz = d.goal[1] - d.z; if (Math.hypot(dx, dz) < 0.6) d.goal = null; else { want = yawTo(dx, dz); speed = WILD.walk; } }
      } else if (this.mode === 'watch') want = yawTo(p.pos.x - d.x, p.pos.z - d.z);
      else {
        /* away from you, each turned aside until the next strides are clear of trunks, water and a steep bank */
        const away = yawTo(d.x - p.pos.x, d.z - p.pos.z); want = away; speed = WILD.run * (0.9 + 0.15 * (d.T.s || (d.T.s = d.T())));
        for (const o of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2]) {
          const a = away + o, fx = -Math.sin(a), fz = -Math.cos(a);
          if (stands(Z, d.x + fx * 2.5, d.z + fz * 2.5, 0.7) && stands(Z, d.x + fx * 6, d.z + fz * 6, 0.5)) { want = a; break; }
        }
      }
      d.yaw = dampAngle(d.yaw, want, this.mode === 'flee' ? 7 : 3.5, dt); d.v = damp(d.v, speed, this.mode === 'flee' ? 5 : 3, dt);
      const s = d.st, vx = -Math.sin(d.yaw) * d.v, vz = -Math.cos(d.yaw) * d.v, nx = d.x + vx * dt, nz = d.z + vz * dt;
      if (d.v < 0.05 || !trunk(Z, nx, nz, 0.3)) { d.x = nx; d.z = nz; }
      d.y = Land.heightAt(d.x, d.z);
      s.x = d.x; s.y = d.y; s.z = d.z; s.yaw = d.yaw; s.vx = vx; s.vz = vz; s.alert = this.mode !== 'calm'; s.graze = this.mode === 'calm' && !d.goal && d.graze;
      s.look = this.mode === 'watch' && p ? p.headPos(_v) : null;
      d.anim.update(dt, s);
    }
  }
}

// ---- dragonflies and the glow under the trees: each one draw, moved wholly in the shader
const FLY_VERT = /* glsl */`
${HEAD}
uniform float uDay;
attribute vec4 aHome;    // where its ground is: x, the water's height, z, and how far it ranges
attribute vec3 aSeed;    // phase, how often it darts, colour
attribute float aPart;   // 0 the body, 1 and -1 the wings of each side
varying vec3 vW; varying float vPart; varying float vHue;
vec3 h3(float n){ return fract(sin(vec3(n * 12.9898, n * 78.233, n * 37.719)) * 43758.5453) * 2.0 - 1.0; }
void main(){
  float t = uTime * aSeed.y + aSeed.x * 31.0, n = floor(t), f = fract(t), go = smoothstep(0.72, 1.0, f);
  vec3 a = h3(n + aSeed.x * 17.0), b = h3(n + 1.0 + aSeed.x * 17.0);
  vec3 o = mix(a, b, go) * vec3(aHome.w, 0.45, aHome.w);
  vec3 p = vec3(aHome.x, aHome.y + 0.75, aHome.z) + o + vec3(0.0, sin(uTime * 3.1 + aSeed.x * 40.0) * 0.03, 0.0);
  // it faces the way of its last dart, and of this one once it has begun
  vec2 d0 = a.xz - h3(n - 1.0 + aSeed.x * 17.0).xz, d1 = b.xz - a.xz;
  vec2 fwd = normalize(mix(d0, d1, smoothstep(0.7, 0.8, f)) + vec2(1e-4, 0.0));
  vec3 v = position * 1.4;
  // the wings are a blur: they beat faster than they can be drawn, so they flick between up and down
  v.y += abs(v.x) * 0.5 * sin(uTime * 55.0 + aSeed.x * 90.0 + aPart) * abs(aPart);
  vec3 w = p + vec3(-fwd.y, 0.0, fwd.x) * v.x + vec3(0.0, v.y, 0.0) - vec3(fwd.x, 0.0, fwd.y) * v.z;
  vW = w; vPart = abs(aPart); vHue = aSeed.z;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  if (uDay * step(uRain * 0.9, fract(aSeed.x * 13.7) + 0.2) < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const FLY_FRAG = /* glsl */`
${HEAD}
${FOG}
varying vec3 vW; varying float vPart; varying float vHue;
void main(){
  vec3 body = vHue < 0.34 ? vec3(0.03, 0.22, 0.5) : vHue < 0.67 ? vec3(0.05, 0.3, 0.12) : vec3(0.5, 0.07, 0.03);
  vec3 alb = mix(body, vec3(0.3, 0.35, 0.37), vPart);
  vec3 col = alb * (uSkyColor * 0.8 + uSunColor * (0.5 + 0.9 * vPart));
  gl_FragColor = vec4(applyFog(col, vW), 1.0);
}`;
const GLOW_VERT = /* glsl */`
${HEAD}
uniform vec3 uEye; uniform float uBase; uniform float uShow; uniform float uCell;
attribute vec4 aSeed;    // where in the cell, three ways, and its phase; a moth's phase is over 1
varying vec2 vUv; varying float vLit; varying float vMoth;
void main(){
  float ph = fract(aSeed.w), moth = step(1.0, aSeed.w), t = uTime;
  vec3 w = aSeed.xyz * vec3(uCell, 4.2, uCell);
  w.xz += vec2(sin(t * 0.21 + ph * 37.0), cos(t * 0.17 + ph * 23.0)) * 2.4; w.y += sin(t * 0.37 + ph * 51.0) * 0.5;
  // a moth blunders about; a firefly drifts
  w += moth * vec3(sin(t * 5.1 + ph * 60.0), sin(t * 7.3 + ph * 20.0) * 0.6, cos(t * 4.3 + ph * 80.0)) * 0.45;
  // the field goes with the eye: each keeps its place in the world and is met again a cell on
  vec2 rel = mod(w.xz - uEye.xz + uCell * 0.5, uCell) - uCell * 0.5;
  vec3 p = vec3(uEye.x + rel.x, uBase + 0.35 + w.y, uEye.z + rel.y);
  // a firefly lights for a moment, is dark for longer, and each keeps its own time
  float blink = pow(max(0.0, sin(t * (0.7 + ph * 0.9) + ph * 300.0)), 3.0);
  float edge = 1.0 - smoothstep(uCell * 0.36, uCell * 0.5, length(rel));
  float mine = step(fract(ph * 7.7), uShow * 1.02);          // they come and go one by one, not all together
  vLit = mix(blink, 0.5 + 0.5 * abs(sin(t * 21.0 + ph * 9.0)), moth) * edge * mine; vMoth = moth; vUv = position.xy;
  float size = mix(0.06 + 0.06 * blink, 0.06, moth);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  mv.xy += position.xy * size * vec2(mix(1.0, 0.45 + 0.55 * abs(sin(t * 21.0 + ph * 9.0)), moth) * (1.0 + moth), 1.0);
  gl_Position = projectionMatrix * mv;
  if (vLit < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const GLOW_FRAG = /* glsl */`
uniform vec3 uFire; uniform vec3 uMoth;
varying vec2 vUv; varying float vLit; varying float vMoth;
void main(){
  float r = length(vUv), core = smoothstep(1.0, 0.0, r);
  vec3 col = mix(uFire * (core * core * 0.6 + smoothstep(0.35, 0.0, r) * 2.0), uMoth * smoothstep(1.0, 0.6, r), vMoth) * vLit;
  gl_FragColor = vec4(col, 1.0);
}`;

export class Wilds {
  static wanted(T) { return !!(T.deer || T.herons || T.pigeons || T.squirrels || T.dragonflies || T.glow || T.owl || T.calls); }
  constructor(scene, T, region) {
    this.T = T; this.region = region; this.Z = Zones[region]; this.still = 0; this.place = null; this.deep = 0; this.tick = 0; this.near = 1e9;
    const R = rng('wildlife:' + region), Z = this.Z;
    this.herds = (T.deer || []).map((h) => new Herd(scene, h, region));

    // -- herons: each stood in the nearest shallows to where the table says
    this.herons = [];
    for (const h of T.herons || []) {
      const at = seek(h.x, h.z, 30, (x, z) => { const d = Land.waterAt(x, z) - Land.heightAt(x, z); return d > 0.1 && d < 0.32; }, 1);
      if (at) this.herons.push({ hx: at[0], hz: at[1], x: at[0], z: at[1], y: Land.heightAt(at[0], at[1]), hy: Land.heightAt(at[0], at[1]), yaw: h.yaw ?? R.range(0, TAU), hyaw: 0, mode: 'stand', t: 0, spread: 0, v: 0, ph: R.range(0, TAU) });
    }
    for (const h of this.herons) h.hyaw = h.yaw;
    if (this.herons.length) this.heronMesh = new Fowl(scene, heronGeo(), this.herons.length, 'herons');

    // -- pigeons: a few together on open ground
    this.pigeons = [];
    (T.pigeons || []).forEach((g, gi) => {
      const c = seek(g.x, g.z, 30, (x, z) => stands(Z, x, z, 2.5) && Land.slopeAt(x, z) < 0.3); if (!c) return;
      const grp = { x: c[0], z: c[1], mode: 'feed', t: 0, birds: [] };
      for (let i = 0; i < g.n; i++) {
        const at = seek(c[0] + R.range(-2.5, 2.5), c[1] + R.range(-2.5, 2.5), 6, (x, z) => stands(Z, x, z, 0.4)) || c;
        const b = { g: grp, hx: at[0], hz: at[1], x: at[0], z: at[1], y: 0, yaw: R.range(0, TAU), t: R.range(0, 3), peck: 0, wait: 0, v: 0, vy: 0, spread: 0, ph: R.range(0, TAU), R: rng('wildlife:pigeon:' + gi + ':' + i), shown: true };
        grp.birds.push(b); this.pigeons.push(b);
      }
      (this.flights || (this.flights = [])).push(grp);
    });
    if (this.pigeons.length) this.pigeonMesh = new Fowl(scene, pigeonGeo(), this.pigeons.length, 'pigeons');

    // -- squirrels: each has a tree, the stoutest plain one near where the table says
    this.squirrels = [];
    const taken = new Set();
    for (const q of (T.squirrels || [])) {
      const near = G.flora.trees.filter((t) => !t.top && t.r > 0.28 && t.r < 0.9 && Math.hypot(t.x - q[0], t.z - q[1]) < q[2] && !taken.has(t)).sort((a, b) => Math.hypot(a.x - q[0], a.z - q[1]) - Math.hypot(b.x - q[0], b.z - q[1]));
      for (const t of near.slice(0, q[3] || 2)) {
        taken.add(t);
        this.squirrels.push({ tx: t.x, tz: t.z, ty: Land.heightAt(t.x, t.z), r: t.r - 0.1, a: R.range(0, TAU), out: R.range(0.5, 1.3), h: 0, mode: 'ground', t: R.range(0, 4), calm: 0, up: 0, top: R.range(4.2, 6.5), yaw: 0, sit: 0, hop: 0, R: rng('wildlife:squirrel:' + this.squirrels.length) });
      }
    }
    if (this.squirrels.length) {
      this.squirrelMesh = new THREE.InstancedMesh(squirrelGeo(), lambert({ vertexColors: true }, { key: 'squirrel' }), this.squirrels.length);
      this.squirrelMesh.frustumCulled = false; this.squirrelMesh.name = 'squirrels'; this.squirrelMesh.visible = false; scene.add(this.squirrelMesh);
    }

    // -- the owl: one, and only ever crossing
    if (T.owl) { this.owlMesh = new Fowl(scene, owlGeo(), 1, 'owl'); this.owl = { on: false, t: T.owl.first ?? 8, s: 0 }; }

    // -- dragonflies over the water's edge
    if (T.dragonflies && T.dragonflies.length) {
      const body = new THREE.BoxGeometry(0.014, 0.014, 0.11).toNonIndexed(), head = new THREE.BoxGeometry(0.024, 0.02, 0.02).toNonIndexed(); head.translate(0, 0, -0.06);
      const pos = [...body.attributes.position.array, ...head.attributes.position.array], part = new Array(pos.length / 3).fill(0);
      for (const sd of [1, -1]) for (const z of [-0.03, 0.0]) { pos.push(0, 0.008, z - 0.012, sd * 0.1, 0.008, z - 0.022, sd * 0.1, 0.008, z + 0.012, 0, 0.008, z - 0.012, sd * 0.1, 0.008, z + 0.012, 0, 0.008, z + 0.008); for (let i = 0; i < 6; i++) part.push(sd * (z < -0.01 ? 1 : 1.7)); }
      const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
      const home = [], seed = [];
      for (const d of T.dragonflies) {
        const at = seek(d.x, d.z, 40, (x, z) => { const k = Land.waterAt(x, z) - Land.heightAt(x, z); return k > 0.05 && k < 0.5; }, 1.5); if (!at) continue;
        for (let i = 0; i < d.n; i++) { home.push(at[0] + R.range(-4, 4), Land.waterAt(at[0], at[1]), at[1] + R.range(-4, 4), R.range(1.6, 3.2)); seed.push(R(), R.range(0.5, 1.1), R()); }
      }
      q.setAttribute('aHome', new THREE.InstancedBufferAttribute(new Float32Array(home), 4)); q.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(seed), 3));
      q.instanceCount = seed.length / 3;
      const fu = { uDay: { value: 1 } }; for (const k in U) fu[k] = U[k];
      this.flies = new THREE.Mesh(q, new THREE.ShaderMaterial({ vertexShader: FLY_VERT, fragmentShader: FLY_FRAG, uniforms: fu, side: THREE.DoubleSide }));
      this.flies.frustumCulled = false; this.flies.name = 'dragonflies'; this.flies.visible = false; this.flyAt = home;
      if (q.instanceCount) scene.add(this.flies); else this.flies = null;
    }

    // -- the glow under the trees
    if (T.glow) {
      const n = T.glow.n, q = new THREE.InstancedBufferGeometry(), seed = [];
      q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
      for (let i = 0; i < n; i++) seed.push(R(), R(), R(), R() * 0.999 + (i < T.glow.moths ? 1 : 0));
      q.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(seed), 4)); q.instanceCount = n;
      this.glowU = { uTime: U.uTime, uEye: { value: new THREE.Vector3() }, uBase: { value: 0 }, uShow: { value: 0 }, uCell: { value: T.glow.cell }, uFire: { value: new THREE.Color().setRGB(...T.glow.fire) }, uMoth: { value: new THREE.Color().setRGB(...T.glow.moth) } };
      this.glow = new THREE.Mesh(q, new THREE.ShaderMaterial({ vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG, uniforms: this.glowU, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      this.glow.frustumCulled = false; this.glow.name = 'fireflies'; this.glow.visible = false; this.glow.renderOrder = 7; scene.add(this.glow);
    }
    this.callT = {};
    /* where the grass is kept short, as it is round a hare's home, so that what is small on the ground is seen in it */
    this.lawns = [...this.squirrels.map((q) => ({ x: q.tx, z: q.tz, r: 4.5 })), ...(this.flights || []).map((g) => ({ x: g.x, z: g.z, r: 7 }))];
  }

  hideAll() {
    for (const h of this.herds) h.show(false);
    for (const k of ['heronMesh', 'pigeonMesh', 'owlMesh']) if (this[k]) this[k].mesh.visible = false;
    for (const k of ['squirrelMesh', 'flies', 'glow']) if (this[k]) this[k].visible = false;
  }

  /* shown: this region's outdoors is in view; p: the player once the game has begun */
  update(dt, camera, p, shown, night, fx) {
    if (!shown) { if (this.was) { this.hideAll(); this.was = false; this.still = 0; if (G.still) G.still = 0; } return; }
    this.was = true;
    const eye = camera.position, T = this.T, rain = U.uRain.value || 0, day = night < 0.5;
    // twice a second: what kind of place this is, how deep under great trees, and whether what hunts is near
    if ((this.tick -= dt) <= 0) {
      this.tick = 0.5;
      const at = p ? p.pos : eye;
      this.place = T.where ? T.where(at.x, at.z) : null; this.deepK = T.deep ? T.deep(at.x, at.z) : 0;
      this.near = 1e9;
      if (p && T.hunters) for (const f of G.foes) if (!f.dead && f.zone === this.region && T.hunters.includes(f.type)) this.near = Math.min(this.near, f.dist(p));
    }
    this.deep = damp(this.deep, this.deepK || 0, 1.2, dt);
    /* the stillness: it falls in a second and a half, and lifts slowly after */
    const quiet = this.near < WILD.still ? 1 : 0; this.still = clamp(this.still + (quiet ? dt / 1.5 : -dt / 7), 0, 1); G.still = this.still;

    for (const h of this.herds) h.update(dt, eye, p);
    if (this.heronMesh) this.updateHerons(dt, eye, p);
    if (this.pigeonMesh) this.updatePigeons(dt, eye, p);
    if (this.squirrelMesh) this.updateSquirrels(dt, eye, p);
    if (this.owlMesh) this.updateOwl(dt, camera, p, night, rain);
    if (this.flies) { let d = 1e9; for (let i = 0; i < this.flyAt.length; i += 4) d = Math.min(d, Math.abs(this.flyAt[i] - eye.x) + Math.abs(this.flyAt[i + 2] - eye.z)); this.flies.visible = d < 130 && night < 0.6; this.flies.material.uniforms.uDay.value = night < 0.35 ? 1 : 0; }
    if (this.glow) {
      const k = this.deep * smooth(0.1, 0.5, night) * (1 - rain) * (1 - this.still);
      this.glow.visible = k > 0.01;
      if (k > 0.01) { const u = this.glowU; u.uShow.value = k; u.uEye.value.copy(eye); u.uBase.value = damp(u.uBase.value || eye.y, Land.heightAt(eye.x, eye.z), 2, dt); if (Math.abs(u.uBase.value - eye.y) > 30) u.uBase.value = Land.heightAt(eye.x, eye.z); }
    }
    if (p && T.calls) this.calls(dt, p, day, rain);
  }

  /* what is heard, by the kind of place you stand in: each call of the table's on a clock of its own, from somewhere
     off among the trees or overhead. Nothing calls in the stillness, little in rain, and the day's callers not at night */
  calls(dt, p, day, rain) {
    const list = this.T.calls[this.place]; if (!list) return;
    for (const c of list) {
      const key = this.place + ':' + c.name;
      if (this.callT[key] === undefined) this.callT[key] = c.every[0] * (0.3 + Math.random() * 0.7);
      if ((this.callT[key] -= dt) > 0) continue;
      this.callT[key] = lerp(c.every[0], c.every[1], Math.random());
      if (this.still > 0.2 || (c.night ? day : !day) || Math.random() < rain * 0.8) continue;
      const a = Math.random() * TAU, d = lerp(c.far[0], c.far[1], Math.random());
      say(c.name, _p.set(p.pos.x + Math.cos(a) * d, p.pos.y + (c.up || 4), p.pos.z + Math.sin(a) * d), c.vol || 1);
    }
  }

  updateHerons(dt, eye, p) {
    let any = false; const t = U.uTime.value;
    this.herons.forEach((h, i) => {
      const far = Math.hypot(h.x - eye.x, h.z - eye.z), pd = p ? Math.hypot(h.x - p.pos.x, h.z - p.pos.z) : 1e9;
      if (h.mode === 'stand') {
        if (far > 260) { this.heronMesh.hide(i); return; }
        if (p && !p.dead && pd < WILD.heron * (p.sneak ? WILD.creep : 1)) {
          /* up and away along the water, whichever way is from you */
          h.mode = 'fly'; h.t = 0; h.v = 0; say('heron_cry', _p.set(h.x, h.y + 1, h.z), 1);
          const W = this.T.water, d = W ? W.dir(h.x, h.z) : [1, 0], sgn = (h.x - p.pos.x) * d[0] + (h.z - p.pos.z) * d[1] >= 0 ? 1 : -1; h.dir = yawTo(d[0] * sgn, d[1] * sgn);
        }
        h.spread = damp(h.spread, 0, 4, dt);
        /* it stands, and now and then turns its head a little: the whole bird, a few degrees */
        this.heronMesh.set(i, h.x, h.y, h.z, h.yaw + Math.sin(t * 0.23 + h.ph) * 0.12, 0, 1, 0, h.spread); any = true;
      } else if (h.mode === 'fly') {
        h.t += dt; h.spread = damp(h.spread, 1, 3.5, dt); h.v = damp(h.v, 8.5, 0.5, dt); h.yaw = dampAngle(h.yaw, h.dir, 1.6, dt);
        h.x -= Math.sin(h.yaw) * h.v * dt; h.z -= Math.cos(h.yaw) * h.v * dt;
        h.y = Math.max(h.y + Math.min(1.9, 0.5 + h.t * 0.5) * dt * (h.y - h.hy < 11 ? 1 : 0), Land.heightAt(h.x, h.z) + 2.5 * smooth(0, 3, h.t));
        /* slow deep beats, the body up at first and levelling as it gets way on */
        this.heronMesh.set(i, h.x, h.y + 0.55 * h.spread, h.z, h.yaw, 0.55 * (1 - smooth(1, 5, h.t)), 1, Math.sin(h.t * 6.4) * 0.62 + 0.1, h.spread); any = true;
        if (h.t > 6 && far > 170) h.mode = 'gone';
      } else {
        this.heronMesh.hide(i);
        /* back to its stand when nobody is near enough to see it come */
        if (Math.hypot(h.hx - eye.x, h.hz - eye.z) > 140 && (!p || Math.hypot(h.hx - p.pos.x, h.hz - p.pos.z) > 140)) { h.mode = 'stand'; h.x = h.hx; h.z = h.hz; h.y = h.hy; h.yaw = h.hyaw; h.spread = 0; }
      }
    });
    this.heronMesh.done(any);
  }

  updatePigeons(dt, eye, p) {
    let any = false; const Z = this.Z;
    for (const g of this.flights) {
      const far = Math.hypot(g.x - eye.x, g.z - eye.z), pd = p && !p.dead ? Math.hypot(g.x - p.pos.x, g.z - p.pos.z) : 1e9;
      if (g.mode === 'feed' && pd < WILD.pigeon * (p.sneak ? WILD.creep : 1) + 2) {
        g.mode = 'up'; g.t = 0; say('pigeon_clap', _p.set(g.x, Land.heightAt(g.x, g.z) + 1.5, g.z), 1);
        const away = yawTo(g.x - p.pos.x, g.z - p.pos.z);
        for (const b of g.birds) { b.wait = b.R.range(0, 0.35); b.dir = away + b.R.range(-0.5, 0.5); b.v = 0; b.vy = 0; b.fly = 0; }
      } else if (g.mode === 'up') { g.t += dt; if (g.t > 9 || (g.t > 3 && g.birds.every((b) => Math.hypot(b.x - eye.x, b.z - eye.z) > 95))) { g.mode = 'gone'; g.t = 0; } }
      else if (g.mode === 'gone') { g.t += dt; if (g.t > 20 && far > 75 && pd > 75) { g.mode = 'feed'; for (const b of g.birds) { b.x = b.hx; b.z = b.hz; b.spread = 0; b.t = b.R.range(0, 3); } } }
    }
    this.pigeons.forEach((b, i) => {
      const g = b.g;
      if (g.mode === 'gone' || Math.hypot(b.x - eye.x, b.z - eye.z) > 170) { this.pigeonMesh.hide(i); return; }
      any = true;
      if (g.mode === 'feed') {
        /* it walks a few steps, stops, and pecks */
        b.t -= dt; b.y = Land.heightAt(b.x, b.z);
        if (b.t <= 0) { b.t = b.R.range(0.8, 3.5); b.peck = b.R() < 0.6 ? 0.5 : 0; b.walk = b.peck ? 0 : b.R.range(0.4, 1.1); if (b.walk) b.yaw = Math.hypot(b.x - b.hx, b.z - b.hz) > 3 ? yawTo(b.hx - b.x, b.hz - b.z) : b.yaw + b.R.range(-1.6, 1.6); }
        if (b.walk > 0) { const s = Math.min(b.walk, dt), nx = b.x - Math.sin(b.yaw) * 0.45 * s, nz = b.z - Math.cos(b.yaw) * 0.45 * s; b.walk -= dt; if (stands(Z, nx, nz, 0.3)) { b.x = nx; b.z = nz; } }
        b.peck = Math.max(0, b.peck - dt);
        const nod = b.walk > 0 ? Math.sin(U.uTime.value * 14 + b.ph) * 0.07 : 0;
        this.pigeonMesh.set(i, b.x, b.y, b.z, b.yaw, -Math.sin(Math.min(1, b.peck * 2) * Math.PI) * 0.75 + nod, 1.15, 0, 0);
      } else {
        /* up: steeply, wings clattering, then away over the trees */
        if ((b.wait -= dt) > 0) { this.pigeonMesh.set(i, b.x, b.y, b.z, b.yaw, 0.2, 1.15, 0, 0); return; }
        b.fly += dt; b.spread = damp(b.spread, 1, 14, dt); b.yaw = dampAngle(b.yaw, b.dir, 5, dt);
        b.v = damp(b.v, 11, 1.4, dt); b.vy = b.fly < 2.4 ? damp(b.vy, 5.5, 6, dt) : damp(b.vy, 0.6, 1.5, dt);
        b.x -= Math.sin(b.yaw) * b.v * dt; b.z -= Math.cos(b.yaw) * b.v * dt; b.y += b.vy * dt;
        this.pigeonMesh.set(i, b.x, b.y + 0.1, b.z, b.yaw, 0.7 * (1 - smooth(1.2, 3, b.fly)), 1.15, Math.sin(b.fly * 46 + b.ph) * 0.95, b.spread);
      }
    });
    this.pigeonMesh.done(any);
  }

  updateSquirrels(dt, eye, p) {
    let any = false; const t = U.uTime.value;
    this.squirrels.forEach((s, i) => {
      if (Math.hypot(s.tx - eye.x, s.tz - eye.z) > 110) { this.squirrelMesh.setMatrixAt(i, _m.makeScale(0, 0, 0)); return; }
      any = true;
      const px = p ? p.pos.x - s.tx : 1e9, pz = p ? p.pos.z - s.tz : 1e9, pd = Math.hypot(px, pz), R = s.R;
      const sx = s.tx + Math.cos(s.a) * (s.r + s.out), sz = s.tz + Math.sin(s.a) * (s.r + s.out);
      if (s.mode === 'ground') {
        s.t -= dt;
        if (p && !p.dead && Math.hypot(p.pos.x - sx, p.pos.z - sz) < WILD.squirrel * (p.sneak ? WILD.creep : 1)) { s.mode = 'up'; s.calm = 0; say('squirrel_chit', _p.set(sx, s.ty + 0.5, sz), 0.8); }
        else if (s.t <= 0) { s.t = R.range(1.2, 5); const r = R(); if (r < 0.4) { s.go = [s.a + R.range(-0.9, 0.9), R.range(0.5, 1.6)]; } s.sit = r > 0.7 ? 1 : 0; }
        if (s.go) { const da = s.go[0] - s.a, dr = s.go[1] - s.out; s.yaw = yawTo(-Math.sin(s.a) * da * 2 + Math.cos(s.a) * dr, Math.cos(s.a) * da * 2 + Math.sin(s.a) * dr); s.a += clamp(da, -dt * 1.6, dt * 1.6); s.out += clamp(dr, -dt * 1.4, dt * 1.4); s.hop += dt * 9; if (Math.abs(da) < 0.02 && Math.abs(dr) < 0.02) s.go = null; }
        const y = Land.heightAt(sx, sz) + (s.go ? Math.abs(Math.sin(s.hop)) * 0.07 : 0);
        _e.set(s.go ? 0 : s.sit * 0.85, s.yaw, 0); _q.setFromEuler(_e); _p.set(sx, y, sz); _s.setScalar(1.5);
        this.squirrelMesh.setMatrixAt(i, _m.compose(_p, _q, _s));
        return;
      }
      /* on the trunk: it keeps the tree between you and it, going up to where the boughs hide it, and comes down head
         first when you have been gone a while */
      const want = Math.atan2(-pz, -px);
      if (s.mode === 'up') {
        s.out = damp(s.out, 0, 14, dt); if (s.out < 0.12) s.h = Math.min(s.top, s.h + 3.6 * dt);
        if (s.h > 0.5) s.a = dampAngle(s.a, want, 2.2, dt);
        if (pd > WILD.calm) { s.calm += dt; if (s.calm > 7) s.mode = 'down'; } else s.calm = 0;
      } else {
        s.h = Math.max(0, s.h - 2.6 * dt);
        if (pd < WILD.squirrel) { s.mode = 'up'; s.calm = 0; }
        else if (s.h <= 0) { s.mode = 'ground'; s.out = 0.5; s.go = [s.a, R.range(0.6, 1.3)]; s.t = 2; }
      }
      const rr = s.r * Math.max(0.6, 1 - s.h * 0.035) + 0.03 + s.out, cx = Math.cos(s.a), cz = Math.sin(s.a), dn = s.mode === 'down' ? -1 : 1;
      const still = s.mode === 'up' && s.h >= s.top, jig = still ? 0 : Math.sin(t * 22 + i) * 0.03;
      /* its belly to the bark and its head the way it goes: the body's axes set by hand */
      _y.set(cx, 0, cz); _z.set(-cz * jig, -dn, cx * jig).normalize(); _x.crossVectors(_y, _z).normalize();
      _m.makeBasis(_x, _y, _z); _q.setFromRotationMatrix(_m); _p.set(s.tx + cx * rr, s.ty + 0.15 + s.h, s.tz + cz * rr); _s.setScalar(1.5);
      this.squirrelMesh.setMatrixAt(i, _m.compose(_p, _q, _s));
    });
    this.squirrelMesh.visible = any; if (any) this.squirrelMesh.instanceMatrix.needsUpdate = true;
  }

  /* the owl: under great trees, at dusk and by night, it comes out from behind a trunk on one side of where you look,
     crosses in front of you in a long shallow stoop and is gone behind another. It makes no sound at all */
  updateOwl(dt, camera, p, night, rain) {
    const o = this.owl, M = this.owlMesh;
    if (!o.on) {
      M.mesh.visible = false;
      if (!p || this.deep < 0.5 || night < 0.12 || this.still > 0.05 || rain > 0.5) { o.t = Math.max(o.t, 2); return; }
      if ((o.t -= dt) > 0) return;
      o.t = lerp(WILD.owl[0], WILD.owl[1], Math.random());
      camera.getWorldDirection(_v); const fl = Math.hypot(_v.x, _v.z) || 1, fx = _v.x / fl, fz = _v.z / fl, sd = Math.random() < 0.5 ? 1 : -1;
      for (let k = 0; k < 8; k++) {
        const a = 9 + Math.random() * 8, b = 8 + Math.random() * 9, x0 = p.pos.x + fx * a + fz * sd * 40, z0 = p.pos.z + fz * a - fx * sd * 40, x1 = p.pos.x + fx * b - fz * sd * 40, z1 = p.pos.z + fz * b + fx * sd * 40;
        let clear = true; for (let s = 0.04; s < 1 && clear; s += 0.04) if (G.flora.greatNear(lerp(x0, x1, s), lerp(z0, z1, s), 0.9)) clear = false;
        if (!clear) continue;
        Object.assign(o, { on: true, s: 0, x0, z0, x1, z1, y0: Land.heightAt(x0, z0) + 4.6, y1: Land.heightAt(x1, z1) + 4.2, ym: p.pos.y + 2.5 + Math.random() * 0.9, len: Math.hypot(x1 - x0, z1 - z0) }); break;
      }
      return;
    }
    o.s += dt * 7.2 / o.len;
    if (o.s >= 1) { o.on = false; M.hide(0); M.done(false); return; }
    const s = o.s, x = lerp(o.x0, o.x1, s), z = lerp(o.z0, o.z1, s), dip = 4 * s * (1 - s), y = lerp(lerp(o.y0, o.y1, s), o.ym, dip);
    const dy = (o.y1 - o.y0) + (o.ym - lerp(o.y0, o.y1, s)) * 4 * (1 - 2 * s) - dip * (o.y1 - o.y0);
    /* a few slow beats, then a long glide on set wings, and a few more */
    const tt = o.s * o.len / 7.2, beat = Math.sin(tt * 7.5) * 0.5 * smooth(0.25, 0.0, Math.abs(((tt * 0.33) % 1) - 0.25)) + 0.12;
    M.set(0, x, y, z, yawTo(o.x1 - o.x0, o.z1 - o.z0), Math.atan2(dy, o.len) * 0.8, 1.35, beat, 1); M.done(true);
  }
}
