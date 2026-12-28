/* global THREE */
// A palm laid on a stone (Session 3848). Michael, 28 Dec 2026, of the old stones' gift: "Can we also double-check that the hand doesn't just phase
// straight through the stone?" It did: the hand was sent to one place before the chest whatever stood there, and 520 of its 553 points were in the rock.
//
// So the hand is measured as it is worn (a glove, a gauntlet, either build of body), laid open: the palm's side of it as some eighty points, each so far
// along, so far across and so proud (`cells`). And the stone is asked for once, as the moment begins: a ray at it, as it is drawn, under each of those
// points. The hand is brought up until the first of them touches, so it rests on the stone and nothing of it can be inside.
//
//   const q = Palm.find(root, rig, heart, n, f)      root: the stone's group; n: out of its face; f: which way the fingers lie. null where nothing is met.
//                                                    q.out: how far that face stands out of `heart`
//   Palm.follow(q, root, rig, dt)                    where the stone moves
//   Palm.wrist(q, off, out)                          where the wrist is, `off` metres short of touching
//   Palm.lay(q, rig, k)                         after the animator (player.settle): the hand turned flat to the face, by k; the fingers follow by rig.curl
const V3 = THREE.Vector3, QT = THREE.Quaternion, ray = new THREE.Raycaster(), _a = new V3(), _b = new V3(), _x = new V3(), _y = new V3(), _z = new V3(), _m = new THREE.Matrix4(), _q = new QT(), _i = new QT();
const LONG = 0.085 /* from the wrist to the middle of the hand */, CLEAR = 0.001, OPEN = 0.9 /* the thumb, out from the palm */, CELL = 0.015;
const LEAN = 0.19 /* the fingers toward the face: the heel of a hand is thicker than its tips, and so both touch */, CL = Math.cos(LEAN), SL = Math.sin(LEAN);
export const Palm = {
  /* [across, along, proud], from the wrist, read off the body as it is drawn; kept with that body */
  cells(rig) {
    if (rig.palm3848) return rig.palm3848; const by = new Map(), m = rig.mesh;
    if (m && m.isSkinnedMesh) {
      const g = m.geometry, P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, bs = m.skeleton.bones, h = bs.indexOf(rig.bones.handR), inv = m.skeleton.boneInverses, t = rig.more && rig.more.thumbR, th = t ? bs.indexOf(t) : -1;
      const mine = bs.map((b) => { for (let q = b; q; q = q.parent) if (q === rig.bones.handR) return true; return false; }); this.thumb(rig); if (t) t.updateMatrix();
      if (h >= 0) for (let i = 0; i < P.count; i++) {
        let k = 0, top = 0, who = -1; for (let j = 0; j < 4; j++) { const b = I.getComponent(i, j), w = W.getComponent(i, j); if (mine[b]) k += w; if (w > top) { top = w; who = b; } } if (k < 0.5) continue;
        _a.fromBufferAttribute(P, i).applyMatrix4(m.bindMatrix); if (who === th) _a.applyMatrix4(inv[th]).applyMatrix4(t.matrix); else _a.applyMatrix4(inv[h]);
        const out = -_a.x * CL - _a.y * SL, along = -_a.y * CL + _a.x * SL, key = Math.round(_a.z / CELL) + ',' + Math.round(along / CELL), was = by.get(key); if (!was || was[2] < out) by.set(key, [_a.z, along, out]);
      }
    }
    return (rig.palm3848 = by.size ? [...by.values()] : [[0, 0, 0.03], [0, LONG, 0.03], [0, LONG * 2, 0.03]]);
  },
  thumb(rig) { const t = rig.more && rig.more.thumbR; if (!t) return; _y.set(-0.3, -0.7, -0.62).normalize(); _x.set(-1, 0, 0).cross(_y).normalize(); t.quaternion.setFromAxisAngle(_x, OPEN); },
  find(root, rig, at, n, f) {
    root.updateMatrixWorld(true); const N = new V3(...n).normalize(), F = new V3(...f); F.addScaledVector(N, -N.dot(F)).normalize(); const W = new V3().crossVectors(F, N), C = new V3(...at).addScaledVector(F, -LONG), met = this.meet(root, rig, C, W, N, F);
    return met && { base: C, w: W, at: C.clone().addScaledVector(N, met[0] + CLEAR), n: N, f: F, out: met[1], keep: met[0] };
  },
  /* how far out along N the wrist is held by what is under the hand now, and the proudest of that itself */
  meet(root, rig, C, W, N, F) {
    let keep = -1e9, out = -1e9; for (const [w, l, d] of this.cells(rig)) { ray.set(_a.copy(C).addScaledVector(W, w).addScaledVector(F, l).addScaledVector(N, 2.5), _b.copy(N).negate()); ray.far = 5; const h = ray.intersectObject(root, true).find((q) => q.object.isMesh && q.object.visible); if (h) { out = Math.max(out, 2.5 - h.distance); keep = Math.max(keep, 2.5 - h.distance + d); } }
    return keep < -1e8 ? null : [keep, out];
  },
  /* a stone whose pieces rise and turn under the hand (the one that lies): asked again each frame. It is lifted at once, and goes down with it more slowly */
  follow(q, root, rig, dt) { root.updateMatrixWorld(true); const met = this.meet(root, rig, q.base, q.w, q.n, q.f); if (!met) return; q.keep = met[0] > q.keep ? met[0] : Math.max(met[0], q.keep - dt * 0.6); q.at.copy(q.base).addScaledVector(q.n, q.keep + CLEAR + 0.006); },
  wrist(q, off, out) { return out.copy(q.at).addScaledVector(q.n, off); },
  lay(q, rig, k) {
    const b = rig.bones.handR; if (!b || k <= 0) return; _x.copy(q.n).multiplyScalar(CL).addScaledVector(q.f, SL); _y.copy(q.f).multiplyScalar(-CL).addScaledVector(q.n, SL); _z.crossVectors(_x, _y); _q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
    rig.root.updateMatrixWorld(true); b.parent.getWorldQuaternion(_i).invert(); _i.multiply(_q); b.quaternion.slerp(_i, k); if (k > 0.5) this.thumb(rig);
  },
};
