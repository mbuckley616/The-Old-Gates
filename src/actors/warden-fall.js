/* global THREE */
// He dies, the light goes out of him, and what is left is armour with nobody in it (Session 3832; the words on Michael's card:
// "When he dies the light goes out and it falls empty"). For as long as he is on his knee he is one body on nineteen bones
// (warden-pose.js). Then every piece is given a bone of its own where it stands, and they come down one after another about an
// empty middle: the hands and the hammer, the shoulders, the legs from under him, the breast, and the helm last; the rings
// over his head hang where they were a breath longer, and let go of the air.
// All of it is only seen: nothing is solid, nothing strikes, and what he carried is the world's from the moment he died.
import { G, say } from '../game/ctx.js';
import { Zones } from '../world/collide.js';
import { PIECES } from './warden-body.js';
import { hsh, sat } from './warden-kit.js';

const V3 = THREE.Vector3, QT = THREE.Quaternion, M4 = THREE.Matrix4, UP = new V3(0, 1, 0);
/* when each lets go, in seconds from when he is one piece no longer */
const WHEN = { foreL: 0, armL: 0.05, maul: 0.06, foreR: 0.1, armR: 0.14, before: 0.16, shoulderL: 0.2, shoulderR: 0.27, tassetL: 0.3, tassetR: 0.34, thighL: 0.38, shinL: 0.46, thighR: 0.42, shinR: 0.5, footL: 0.7, footR: 0.7, behind: 0.42, cloak: 0.46, belt: 0.47, breast: 0.5, gorget: 0.56, helm: 0.86 };
const CLOTH = new Set(['before', 'behind', 'cloak']);
export const FALL = { g: 13, bounce: 0.24, ring: 1.25, apart: 0.045, done: 7 };
/* the hammer rests on its two ends, where they are along it and how thick */
const ENDS = [[0.4, 0.045], [-0.95, 0.13], [-1.5, 0.145]];
const _a = new V3(), _b = new V3(), _q = new QT(), _m = new M4(), _n = new M4(), _s = new V3(), AX = [new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1)];

/* what a geometry is in pieces: the middle and half size of each, and which bones it hung on. Worked out once for each */
const known = new WeakMap();
function piecesOf(g) {
  if (known.has(g)) return known.get(g);
  const id = g.userData.piece, n = PIECES.length, P = g.attributes.position.array, I = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array, S = g.attributes.aS.array, box = PIECES.map(() => [9, 9, 9, -9, -9, -9]), on = PIECES.map(() => ({}));
  const si = new Uint16Array(id.length * 4), sw = new Float32Array(id.length * 4);
  for (let i = 0; i < id.length; i++) { si[i * 4] = id[i]; sw[i * 4] = 1; if (Math.floor(S[i * 4] + 0.5) === 4) continue; const b = box[id[i]], o = on[id[i]]; for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], P[i * 3 + k]); b[k + 3] = Math.max(b[k + 3], P[i * 3 + k]); } for (let k = 0; k < 4; k++) if (W[i * 4 + k] > 0) o[I[i * 4 + k]] = (o[I[i * 4 + k]] || 0) + W[i * 4 + k]; }
  const apart = new THREE.BufferGeometry(); for (const k in g.attributes) if (!/^skin/.test(k)) apart.setAttribute(k, g.attributes[k]); apart.setIndex(g.index); apart.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); apart.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  const r = { n, geo: apart, at: box.map((b) => new V3((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2)), half: box.map((b) => new V3((b[3] - b[0]) / 2, (b[4] - b[1]) / 2, (b[5] - b[2]) / 2)), on: on.map((o) => { const e = Object.entries(o), t = e.reduce((s, q) => s + q[1], 0); return e.map(([b, w]) => [+b, w / t]); }) };
  known.set(g, r); return r;
}

export class Fall {
  /* from how he stands at this moment */
  constructor(f) {
    const mesh = f.rig.mesh, K = piecesOf(mesh.geometry), sk = mesh.skeleton; f.rig.root.updateMatrixWorld(true);
    this.f = f; this.t = 0; this.heard = -9; this.floor = Zones[f.zone].groundAt(f.pos.x, f.pos.z, f.pos.y + 1); this.x0 = f.pos.x; this.z0 = f.pos.z;
    this.P = PIECES.map((name, i) => {
      _m.elements.fill(0); for (const [b, w] of K.on[i]) { _n.multiplyMatrices(sk.bones[b].matrixWorld, sk.boneInverses[b]); for (let k = 0; k < 16; k++) _m.elements[k] += _n.elements[k] * w; }
      return this.part(name, _m, K.at[i], K.half[i], i);
    });
    this.bones = PIECES.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; });
    mesh.geometry = K.geo; mesh.skeleton = new THREE.Skeleton(this.bones, PIECES.map(() => new M4())); this.old = sk;
    /* the hammer is one piece more, with a matrix of its own */
    const h = this.maul = f.rig.maul; h.geometry.computeBoundingBox(); const b = h.geometry.boundingBox; h.matrixAutoUpdate = h.matrixWorldAutoUpdate = false;
    this.P.push(this.part('maul', h.matrixWorld, b.getCenter(new V3()), b.getSize(new V3()).multiplyScalar(0.5), 31)); this.lay();
  }
  part(name, m, c, h, i) {
    const p = { name, c: c.clone(), q: new QT(), s: 1, x: c.clone().applyMatrix4(m), v: new V3(), w: new V3(), cloth: CLOTH.has(name), flat: 1, down: false, still: false }; m.decompose(_a, p.q, _s); p.s = _s.x; p.h = h.clone().multiplyScalar(p.s);
    const r = +(/^ring(\d+)/.exec(name) || [])[1]; p.at = r >= 0 ? FALL.ring + r * FALL.apart + 0.12 * hsh(r, 4) : WHEN[name]; p.thin = p.h.x <= p.h.y && p.h.x <= p.h.z ? 0 : p.h.y <= p.h.z ? 1 : 2; p.r = (p.h.x + p.h.y + p.h.z - Math.max(p.h.x, p.h.y, p.h.z)) * 0.5;
    /* out from the middle of him, a little, and tipping the way it goes */
    const out = _b.set(p.x.x - this.x0, 0, p.x.z - this.z0), l = out.length(); if (l < 0.06) out.set(Math.cos(i * 2.4), 0, Math.sin(i * 2.4)); else out.divideScalar(l);
    const k = name === 'helm' ? 0.9 : name === 'breast' || name === 'belt' ? 0.15 : r >= 0 ? 0.3 : 0.5 + 0.4 * hsh(i, 1); if (name === 'helm' || name === 'breast') out.set(this.f.fx, 0, this.f.fz);
    p.v0 = out.clone().multiplyScalar(k); p.w0 = _a.crossVectors(UP, out).multiplyScalar(0.8 + 1.6 * hsh(i, 2)).clone().add(new V3(hsh(i, 5) - 0.5, hsh(i, 6) - 0.5, hsh(i, 7) - 0.5)); return p;
  }
  /* how far it reaches below its middle, as it is turned */
  ext(p) {
    if (p.name === 'maul') { let e = 0; for (const [z, r] of ENDS) e = Math.max(e, r - _a.set(0, 0, z).sub(p.c).applyQuaternion(p.q).y); return e * p.s; }
    let e = 0; for (let k = 0; k < 3; k++) e += Math.abs(_a.copy(AX[k]).applyQuaternion(p.q).y) * p.h.getComponent(k); return e * p.flat;
  }
  step(dt) {
    for (let left = Math.min(dt, 0.1); left > 1e-6 && this.t < FALL.done; left -= 1 / 60) this.tick(Math.min(left, 1 / 60)); this.lay();
  }
  tick(dt) {
    this.t += dt;
    for (const p of this.P) {
      if (this.t < p.at || p.still) continue; if (!p.off) { p.off = true; p.v.copy(p.v0); p.w.copy(p.w0); }
      const air = p.cloth ? 3.2 : 0; p.v.y -= FALL.g * dt; if (air) p.v.multiplyScalar(Math.exp(-air * dt)); p.x.addScaledVector(p.v, dt);
      const w = p.w.length(); if (w > 1e-4) p.q.premultiply(_q.setFromAxisAngle(_a.copy(p.w).divideScalar(w), w * dt)).normalize();
      if (p.cloth) p.flat += ((p.down ? 0.28 : 0.8) - p.flat) * (1 - Math.exp(-(p.down ? 7 : 2) * dt));
      const e = this.ext(p), over = this.floor + e - p.x.y; if (over <= 0) continue;
      p.x.y += over; if (p.v.y < -1.1 && !p.cloth) { this.ring(p, -p.v.y); p.v.y *= -FALL.bounce; p.v.x *= 0.7; p.v.z *= 0.7; p.w.multiplyScalar(0.6); } else p.v.y = Math.max(0, p.v.y);
      p.down = true; const fr = Math.exp(-(p.name === 'helm' ? 1.6 : 5) * dt); p.v.x *= fr; p.v.z *= fr; p.w.multiplyScalar(Math.exp(-6 * dt));
      /* it goes over onto its broad side, whichever is nearer */
      if (p.name === 'maul') { _a.set(0, 0, 1).applyQuaternion(p.q); _b.set(_a.x, 0, _a.z).normalize().multiplyScalar(0.9986); _b.y = -0.053; _q.setFromUnitVectors(_a, _b); p.q.premultiply(new QT().slerp(_q, 1 - Math.exp(-dt * 7))).normalize(); if (this.t > p.at + 3) p.still = true; continue; }
      _a.copy(AX[p.thin]).applyQuaternion(p.q); _b.set(0, _a.y < 0 ? -1 : 1, 0); _q.setFromUnitVectors(_a, _b); const g = 1 - Math.exp(-(p.name === 'helm' ? 2.2 : 5.5) * dt); p.q.premultiply(new QT().slerp(_q, g)).normalize();
      if (this.t > p.at + 3) p.still = true;
    }
    /* no two lie in one place: what is down makes room */
    const D = this.P.filter((p) => p.down && !p.cloth && !p.still); for (let i = 0; i < D.length; i++) for (let j = i + 1; j < D.length; j++) { const a = D[i], b = D[j], dx = b.x.x - a.x.x, dz = b.x.z - a.x.z, l = Math.hypot(dx, dz) || 0.01, o = (a.r + b.r) * 0.8 - l; if (o > 0) { const k = o * Math.min(1, dt * 5) / l, m = b.r / (a.r + b.r); a.x.x -= dx * k * m; a.x.z -= dz * k * m; b.x.x += dx * k * (1 - m); b.x.z += dz * k * (1 - m); } }
  }
  ring(p, v) {
    if (this.t - this.heard > 0.07) { this.heard = this.t; say(p.name === 'maul' || p.name === 'breast' ? 'boss_step' : 'parry', p.x, sat(v / 7) * (p.name[0] === 'r' ? 0.25 : 0.5)); }
    if (G.fx && (p.r > 0.14 || p.name === 'maul')) G.fx.dust(_a.set(p.x.x, this.floor, p.x.z), p.name === 'maul' || p.name === 'breast' ? 6 : 2);
  }
  lay() {
    const sink = this.f.sink || 0;
    this.P.forEach((p, i) => {
      const m = p.name === 'maul' ? this.maul.matrixWorld : this.bones[i].matrixWorld; m.makeRotationFromQuaternion(p.q).scale(_s.setScalar(p.s)); if (p.flat < 1) m.premultiply(_n.makeScale(1, p.flat, 1)); _a.copy(p.c).applyMatrix4(m); m.elements[12] = p.x.x - _a.x; m.elements[13] = p.x.y - _a.y - sink; m.elements[14] = p.x.z - _a.z;
    });
  }
}
