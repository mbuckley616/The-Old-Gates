/* global THREE, G */
// The half of tools/poke.mjs that runs in the page: the drawn faces of what is built in the loaded region against the drawn land.
// `Land.heightAt` is the finest mesh of the ground to the bit (it splits its cells as the mesh does), so what is asked is what is seen near.
const SKIP = /terrain|grass|flora|rivers|water|sky|rain|falls$|falls:|glint|dipper|hares|fish|birds|cloud|^fx|^drop|player|^rig|cape|shaft|cloth|smoke|:flame|:flag|sails|foam|surf|puddle|leaves|green|life|vines?$|wheat|bush|ivy|crown|crop|silk|far$|tide|haze|mist|glow|beam|petal|spray|drip/i;
const hyp = Math.hypot, r1 = (v) => +v.toFixed(1), r2 = (v) => +v.toFixed(2);

export async function find({ only = '', at = null } = {}) {
  const Land = G.Land, H = Land.heightAt, def = Land.region(), T0 = performance.now(), holes = def.holes || [];
  const cut = (x, z, y) => holes.some((h) => { const qx = x - h.x, qz = z - h.z; if (h.r !== undefined) { const [a, gx, gz] = h.plane(); return qx * qx + qz * qz < h.r * h.r && y < a + gx * qx + gz * qz; } const c = Math.cos(h.yaw), s = Math.sin(h.yaw); return Math.abs(qx * c - qz * s) < h.hx && Math.abs(qx * s + qz * c) < h.hz && (h.top === undefined || y < h.top); });
  const wet = (x, z, y) => y < Land.waterAt(x, z) - 0.1;

  /* where players are known to stand: the jump-ins of this zone, and its roads */
  const { JUMPS } = await import('/' + (new URL(import.meta.url).searchParams.get('b') || '') + 'src/game/jumps.js'), known = [];
  for (const id in JUMPS) { const j = JUMPS[id]; if ((j.zone || 'vale') === G.zone && Array.isArray(j.at)) known.push([j.at[0], j.at[1]]); }
  for (const k in def.roads || {}) { const R = def.roads[k], P = Array.isArray(R) ? R : R.pts || R.line || []; for (const q of P) if (Array.isArray(q)) known.push([q[0], q[1]]); }
  const near = (x, z) => { let d = 1e9; for (const q of known) d = Math.min(d, hyp(q[0] - x, q[1] - z)); return d; };

  /* the triangles of all that is built, shown or put by for its distance (its plain far shape left out) */
  G.scene.updateMatrixWorld(true);
  const V = [], M = [], C = [], names = [], v = new THREE.Vector3(), rgb = [1, 1, 1];
  G.scene.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.geometry.attributes.position) return; let mine = false;
    for (let q = o; q; q = q.parent) { if (SKIP.test(q.name) || q.isBone) return; if (/-built$/.test(q.name)) mine = true; if (!q.visible && q !== o && !/-built$/.test(q.name) && !q.name) return; } if (!mine || (only && !o.name.includes(only)) || (o.material.transparent && o.material.opacity < 0.9)) return;
    const P = o.geometry.attributes.position, I = o.geometry.index, Q = o.geometry.attributes.color, n = I ? I.count : P.count, id = names.push(o.name || '?') - 1;
    for (let i = 0; i < n; i += 3) { const t = [];
      for (let k = 0; k < 3; k++) { v.fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(o.matrixWorld); t.push(v.x, v.y, v.z); }
      if (Math.max(t[0], t[3], t[6]) - Math.min(t[0], t[3], t[6]) > 90 || Math.max(t[2], t[5], t[8]) - Math.min(t[2], t[5], t[8]) > 90) continue;
      if (at && hyp(t[0] - at[0], t[2] - at[1]) > at[2]) continue;
      const a = I ? I.getX(i) : i; for (let k = 0; k < 9; k++) V.push(t[k]); M.push(id); if (Q) C.push(Q.getX(a), Q.getY(a), Q.getZ(a)); else C.push(...rgb); }
  });
  const nT = M.length, N = new Float32Array(nT * 4);
  for (let i = 0, p = 0; i < nT; i++, p += 9) { const ux = V[p + 3] - V[p], uy = V[p + 4] - V[p + 1], uz = V[p + 5] - V[p + 2], wx = V[p + 6] - V[p], wy = V[p + 7] - V[p + 1], wz = V[p + 8] - V[p + 2], nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, l = hyp(nx, ny, nz) || 1e-9; N.set([nx / l, ny / l, nz / l, l / 2], i * 4); }

  /* which triangles stand over each square metre, for rays */
  const cells = new Map(), key = (i, j) => (i + 5000) * 10000 + j + 5000;
  for (let i = 0, p = 0; i < nT; i++, p += 9) { if (N[i * 4 + 3] < 1e-6) continue; const x0 = Math.floor(Math.min(V[p], V[p + 3], V[p + 6])), x1 = Math.floor(Math.max(V[p], V[p + 3], V[p + 6])), z0 = Math.floor(Math.min(V[p + 2], V[p + 5], V[p + 8])), z1 = Math.floor(Math.max(V[p + 2], V[p + 5], V[p + 8])); for (let a = x0; a <= x1; a++) for (let b = z0; b <= z1; b++) { const k = key(a, b); let l = cells.get(k); if (!l) cells.set(k, (l = [])); l.push(i); } }
  const hit = (i, ox, oy, oz, dx, dy, dz) => { const p = i * 9, e1x = V[p + 3] - V[p], e1y = V[p + 4] - V[p + 1], e1z = V[p + 5] - V[p + 2], e2x = V[p + 6] - V[p], e2y = V[p + 7] - V[p + 1], e2z = V[p + 8] - V[p + 2], px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-9) return Infinity; const inv = 1 / det, tx = ox - V[p], ty = oy - V[p + 1], tz = oz - V[p + 2], u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) return Infinity; const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, w = (dx * qx + dy * qy + dz * qz) * inv; if (w < 0 || u + w > 1) return Infinity; const d = (e2x * qx + e2y * qy + e2z * qz) * inv; return d > 1e-4 ? d : Infinity; };
  const down = (x, y, z) => { let b = Infinity; for (const i of cells.get(key(Math.floor(x), Math.floor(z))) || []) b = Math.min(b, hit(i, x, y, z, 0, -1, 0)); return y - b; };   /* the next thing built under a point */
  /* is q seen from e: neither land nor anything built between them */
  const seen = (e, q) => { const dx = q[0] - e[0], dy = q[1] - e[1], dz = q[2] - e[2], L = hyp(dx, dy, dz) - 0.06, ux = dx / (L + 0.06), uy = dy / (L + 0.06), uz = dz / (L + 0.06), done = new Set(); for (let d = 0; d < L; d += 0.2) { const x = e[0] + ux * d, z = e[2] + uz * d; if (d > 0.4 && d < L - 0.5 && H(x, z) > e[1] + uy * d + 0.02) return false; const k = key(Math.floor(x), Math.floor(z)); if (done.has(k)) continue; done.add(k); for (const i of cells.get(k) || []) if (hit(i, e[0], e[1], e[2], ux, uy, uz) < L) return false; } return true; };
  /* is there something solid where a body would stand (the rule of tools/solid.mjs) */
  const zone = G.Zones[G.zone], solid = (x, y, z) => { for (const it of zone.grid.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)) || []) { if (it.dead || it.cam || it.y1 < y + 0.35 || it.y0 > y + 1.7) continue; const dx = x - it.x, dz = z - it.z; if (it.t === 2) { if (it.e.every((q) => (x - q[0]) * q[2] + (z - q[1]) * q[3] < 0)) return true; } else if (it.t === 0) { if (dx * dx + dz * dz < it.r * it.r) return true; } else if (Math.abs(dx * it.c - dz * it.s) < it.hx && Math.abs(dx * it.s + dz * it.c) < it.hz) return true; } return false; };
  /* an eye a player could have, 3 or 5 m off: on the land where it can be walked, or on a floor at about that height, with room over it */
  const eye = (q, nx, nz) => { const w0 = Math.atan2(nx, nz); for (const r of [3.5, 6]) for (const o of [0, 0.6, -0.6, 1.2, -1.2, ...(nx || nz ? [] : [2, 2.8, -2, -2.8])]) { const x = q[0] + Math.sin(w0 + o) * r, z = q[2] + Math.cos(w0 + o) * r, h = H(x, z), f = down(x, Math.max(h, q[1]) + 1.7, z), y = Math.max(h, f); if (Math.abs(y - q[1]) > 3 || wet(x, z, y + 0.8) || hyp(H(x + 0.5, z) - H(x - 0.5, z), H(x, z + 0.5) - H(x, z - 0.5)) > 1.2) continue; const e = [x, y + 1.65, z]; if (!solid(x, y, z) && seen(e, q)) return e; } return null; };

  /* the samples of a triangle, `s` metres apart */
  const each = (i, s, fn) => { const p = i * 9, ax = V[p], ay = V[p + 1], az = V[p + 2], bx = V[p + 3] - ax, by = V[p + 4] - ay, bz = V[p + 5] - az, cx = V[p + 6] - ax, cy = V[p + 7] - ay, cz = V[p + 8] - az, nu = Math.max(1, Math.ceil(hyp(bx, by, bz) / s)), nv = Math.max(1, Math.ceil(hyp(cx, cy, cz) / s)), da = (N[i * 4 + 3] * 2) / (nu * nv); for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) { const u = (a + 0.5) / nu, w = (b + 0.5) / nv; if (u + w >= 1) continue; fn(ax + bx * u + cx * w, ay + by * u + cy * w, az + bz * u + cz * w, da); } };
  const kinds = { floor: [], wall: [], foot: [], twin: [], grass: [] };
  /* samples that touch one another are one place */
  const gather = (list, S, kind) => { const B = new Map(), k = (q, a = 0, b = 0, c = 0) => q.m + ':' + (Math.floor(q.x / S) + a) + ',' + (Math.floor(q.y / S) + b) + ',' + (Math.floor(q.z / S) + c); for (const q of list) { const e = k(q); let l = B.get(e); if (!l) B.set(e, (l = [])); l.push(q); } const gone = new Set(); for (const [k0, l0] of B) { if (gone.has(k0)) continue; gone.add(k0); const all = [], Q = [l0]; while (Q.length) { const l = Q.pop(); for (const q of l) all.push(q); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const e = k(l[0], a, b, c); if (!gone.has(e) && B.has(e)) { gone.add(e); Q.push(B.get(e)); } } } kinds[kind].push(all); } };

  /* FLOOR: a face that looks up, with the land a little over a part of it and bare all round that part */
  const byMesh = new Map(); for (let i = 0; i < nT; i++) if (N[i * 4 + 1] > 0.8 && N[i * 4 + 3] > 0.02) { let l = byMesh.get(M[i]); if (!l) byMesh.set(M[i], (l = [])); l.push(i); }
  for (const [m, l] of byMesh) { const g = new Map(), S = 0.25, K = (a, b, c) => (a + 5000) * 1e7 + (b + 5000) * 500 + c; for (const i of l) each(i, S * 0.7, (x, y, z) => { const h = H(x, z) - y; if (h < -0.6 || h > 0.8) return; const a = Math.floor(x / S), b = Math.floor(z / S), k = a * 1e5 + b, o = g.get(k); if (!o || o.y < y) g.set(k, { x, y, z, h, a, b, m }); });
    const gone = new Set(); for (const [k, q] of g) { if (gone.has(k) || q.h < 0.015) continue; gone.add(k); const all = [], Q = [q]; let bare = 0, off = 0; while (Q.length) { const o = Q.pop(); all.push(o); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const e = (o.a + i) * 1e5 + o.b + j, w = g.get(e); if (!w || Math.abs(w.y - o.y) > 0.3) off++; else if (w.h >= 0.015) { if (!gone.has(e)) { gone.add(e); Q.push(w); } } else bare++; } }
      if (all.length < 4 || bare < off * 1.5) continue; for (const o of all) o.da = S * S; kinds.floor.push(all); } }

  /* GRASS (Session 3887): a face that looks up, a hand or two over land where grass grows (render/grass.js's own rule, less its noise), with
     nothing else over it: the blades come up through what is laid there. A street's ground is painted bare by whoever paves it */
  const U = (await import('/' + (new URL(import.meta.url).searchParams.get('b') || '') + 'src/render/shared.js')).U, lay = U.laidTex && U.laidTex.value && U.laidTex.value.image.data;   /* what a city's paving keeps clear (world/laid.js) */
  const step = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, blades = (x, z) => { const h = H(x, z), sx = H(x + 1, z) - H(x - 1, z), sz = H(x, z + 1) - H(x, z - 1), ny = 1 / Math.sqrt(1 + (sx * sx + sz * sz) / 4); return step(0.5, 0.22, Land.maskAt(x, z, 0) + Land.maskAt(x, z, 1) * 1.4) * step(0.76, 0.88, ny) * step(0.35, 1.1, h) * step(215, 150, h - (def.high || 0)) * (lay ? step(0.5, 0.3, lay[Math.floor(z + 1024) * 2048 + Math.floor(x + 1024)] / 255) : 1); };
  { const green = []; for (const l of byMesh.values()) for (const i of l) if (N[i * 4 + 1] > 0.9) each(i, 0.35, (x, y, z, da) => { const h = y - H(x, z); if (h < -0.02 || h > 0.24 || blades(x, z) < 0.4 || down(x, y + 1.2, z) > y + 0.05 || cut(x, z, y)) return; green.push({ x, y, z, m: M[i], h: 0.24 - h, da }); }); gather(green, 0.7, 'grass'); }

  /* WALL: a face that stands, a part of it behind land that is far lower half a stride in front: a triangle of the 2 m grid leaning on it */
  const proud = [], feet = [];
  for (let i = 0; i < nT; i++) { const nx = N[i * 4], ny = N[i * 4 + 1], nz = N[i * 4 + 2]; if (Math.abs(ny) > 0.6 || N[i * 4 + 3] < 0.05) continue; const p = i * 9, l = hyp(nx, nz), ux = nx / l, uz = nz / l, y0 = Math.min(V[p + 1], V[p + 4], V[p + 7]), y1 = Math.max(V[p + 1], V[p + 4], V[p + 7]), hm = H(V[p], V[p + 2]);
    if (y0 < hm + 9 && y1 > hm - 9) each(i, 0.25, (x, y, z, da) => { const h = H(x + ux * 0.02, z + uz * 0.02); if (y > h - 0.01 || h - y > 3) return; const f = H(x + ux * 0.6, z + uz * 0.6); if (y - f < 0.35 || wet(x, z, y) || cut(x, z, h)) return; proud.push({ x, y, z, m: M[i], h: y - f, da, nx: ux, nz: uz }); });
    /* FOOT: the lowest edge of a standing face, with air under it */
    if (y1 - y0 < 0.4) continue; for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3, A = p + a * 3, B = p + b * 3, L = hyp(V[A] - V[B], V[A + 2] - V[B + 2]); if (L < 0.4 || Math.abs(V[A + 1] - V[B + 1]) > L * 0.3 || V[p + c * 3 + 1] < Math.max(V[A + 1], V[B + 1]) + 0.3) continue; const n = Math.ceil(L / 0.4); for (let q = 0; q < n; q++) { const t = (q + 0.5) / n, x = V[A] + (V[B] - V[A]) * t, y = V[A + 1] + (V[B + 1] - V[A + 1]) * t, z = V[A + 2] + (V[B + 2] - V[A + 2]) * t, h = H(x, z), gap = y - h; if (gap < 0.15 || gap > 0.8 || wet(x, z, h) || cut(x, z, h)) continue; if (down(x - ux * 0.04, y + 0.05, z - uz * 0.04) > h - 0.1 || down(x + ux * 0.04, y + 0.05, z + uz * 0.04) > h - 0.1 || down(x - ux * 0.25, y + 0.05, z - uz * 0.25) > h + 0.02) continue; feet.push({ x, y, z, m: M[i], h: gap, da: gap * L / n, nx: ux, nz: uz }); } } }
  gather(proud, 0.6, 'wall'); gather(feet, 1, 'foot');

  /* TWIN: two faces in one plane, looking the same way, of two colours */
  const planes = new Map(), twins = []; for (let i = 0; i < nT; i++) { if (N[i * 4 + 3] < 0.04) continue; const p = i * 9, d = N[i * 4] * V[p] + N[i * 4 + 1] * V[p + 1] + N[i * 4 + 2] * V[p + 2], n = [0, 1, 2].map((k) => Math.round(N[i * 4 + k] * 50)); const k = n.join() + ':' + Math.round(d * 100) + ':' + Math.floor((V[p] + V[p + 3] + V[p + 6]) / 24) + ':' + Math.floor((V[p + 2] + V[p + 5] + V[p + 8]) / 24); let l = planes.get(k); if (!l) planes.set(k, (l = [])); l.push(i); }
  for (const l of planes.values()) if (l.length > 1 && l.length < 400) for (const i of l) for (const j of l) { if (i === j || N[i * 4 + 3] > N[j * 4 + 3] || (N[i * 4 + 3] === N[j * 4 + 3] && i > j)) continue; const dc = Math.abs(C[i * 3] - C[j * 3]) + Math.abs(C[i * 3 + 1] - C[j * 3 + 1]) + Math.abs(C[i * 3 + 2] - C[j * 3 + 2]); if (dc < 0.06) continue; const nx = N[j * 4], ny = N[j * 4 + 1], nz = N[j * 4 + 2]; each(i, 0.3, (x, y, z, da) => { const d = hit(j, x + nx * 0.5, y + ny * 0.5, z + nz * 0.5, -nx, -ny, -nz); if (Math.abs(d - 0.5) < 0.0015 && y > H(x, z) + 0.02) twins.push({ x, y, z, m: M[i], h: dc, da, nx, nz }); }); }
  gather(twins, 0.6, 'twin');

  /* and each place in a line, with an eye to see it from; what no eye finds is counted and left out */
  const out = { zone: G.zone, tris: nT, meshes: names.length, blind: {}, rows: [] };
  for (const kind in kinds) { out.blind[kind] = 0; const L = kinds[kind].map((a) => ({ a, m2: a.reduce((s, q) => s + q.da, 0) })).filter((o) => o.m2 > (kind === 'grass' ? 1 : kind === 'foot' ? 0.12 : 0.1)).sort((p, q) => q.m2 - p.m2).slice(0, 600);
    for (const { a, m2 } of L) { a.sort((p, q) => q.h - p.h); let e = null, q = null; for (let t = 0; t < 6 && !e; t++) { q = a[Math.floor((t * a.length) / 6)]; const w = q.nx || 0, u = q.nz || 0, up = kind === 'floor' ? q.y + q.h : kind === 'grass' ? q.y : kind === 'foot' ? q.y - q.h * 0.4 : q.y; e = eye([q.x + w * 0.05, up + 0.04, q.z + u * 0.05], w, u); } if (!e) { out.blind[kind]++; continue; }
      out.rows.push({ kind, name: names[q.m], m2: r2(m2), by: r2(a[0].h), at: [r1(q.x), r1(q.y), r1(q.z)], eye: e.map(r1), near: Math.round(near(q.x, q.z)) }); } }
  out.secs = Math.round((performance.now() - T0) / 1000); return out;
}

/* one place drawn from its eye */
export function shoot(r) {
  const g = G, p = g.player; g.t = 20; g.go(r.eye[0], r.eye[2], 0); p.pos.y = r.eye[1] - 1.65; g.noDraw = true; g.run(30, 1 / 60); p.rig.root.visible = false; if (p.cape) p.cape.mesh.visible = false; g.sky.hour = 11;
  g.cam.frame(new THREE.Vector3(...r.eye), new THREE.Vector3(...r.at), 58, 0.01); g.cam.cutK = 1; g.cam.fov = 58; g.cam.trauma = 0; g.run(12, 1 / 60); g.sky.hour = 11; g.noDraw = false; g.step(1e-4); g.noDraw = true; return g.renderer.domElement.toDataURL('image/jpeg', 0.8);
}
