/* global THREE, G */
// The part of tools/backs.mjs that runs in the page (its head says what is looked for). The `budget` suite borrows `Probe`.
const url = new URL('../', import.meta.url).href, V3 = THREE.Vector3, { U: SHARED } = await import(url + 'src/render/shared.js');
/* what is drawn from its front alone though it is not closed, and why that is right. The `links` suite fails anything else */
export const MEANT = [
  ['iron-supplies:glass', 'a shop’s panes seen from outside its walls, where nobody can stand'], ['iron-herald:glass', 'the same'],
  ['dive:skin', 'the sea’s own top seen from under it: from over it, it is the sea’s'],
  ['iron-room:view', 'the city beyond the rented room’s window, a picture stood outside it that is seen from the room alone'],
  [':mirror', 'the great library’s own picture upside down under its still water'],
  ['ice-', 'the ice giant’s clear shell: its far side seen through its near one is a muddle'],
  ['ice:shell', 'the mountain of ice at sea is closed, but by three skins that overlap, each open at its edge: 35,000 rays from fourteen places met no back but two, from high in the air (Session 3846)'], ['ice:inside', 'the same'],
];
/* is it closed on every side: does each edge of its faces have another face on its other side (corners in one place are one) */
function closed(g) {
  const P = g.attributes.position, I = g.index, n = I ? I.count : P.count; if (n > 60000) return false; const at = new Map(), who = [], open = new Map();
  for (let i = 0; i < P.count; i++) { const k = Math.round(P.getX(i) * 5e3) + ',' + Math.round(P.getY(i) * 5e3) + ',' + Math.round(P.getZ(i) * 5e3); if (!at.has(k)) at.set(k, at.size); who.push(at.get(k)); }
  for (let i = 0; i < n; i += 3) { const t = [0, 1, 2].map((j) => who[I ? I.getX(i + j) : i + j]); if (t[0] === t[1] || t[1] === t[2] || t[2] === t[0]) continue; for (let j = 0; j < 3; j++) { const a = t[j], b = t[(j + 1) % 3], k = a < b ? a + ',' + b : b + ',' + a; open.set(k, (open.get(k) || 0) + (a < b ? 1 : -1)); } }
  for (const v of open.values()) if (v) return false; return true;
}
const known = new WeakMap();
/* everything under `root` that is drawn from one side and is not closed: what somebody could see through (Session 3784) */
export function oneSided(root) {
  const out = new Set();
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    for (const m of [].concat(o.material)) {
      if (!m || m.side !== THREE.FrontSide || m.colorWrite === false || m.transparent && !m.depthWrite || !m.depthWrite) continue;
      const n = [], g = o.geometry; for (let q = o; q && q !== root; q = q.parent) if (q.name) n.unshift(q.name); const name = n.join('/') || 'no name (' + g.type + ')';
      if (MEANT.some(([k]) => (name + ' ' + m.customProgramCacheKey()).includes(k))) continue; if (!known.has(g)) known.set(g, closed(g)); if (!known.get(g)) out.add(name + ' [' + m.type + ', ' + g.type + ']');
    }
  });
  return [...out];
}

/* of two faces back to back in one plane (a cloth is often made so) the one that faces the eye is the one seen */
const TIE = '#ifndef TIED\n#ifndef FLAT_SHADED\n if (dot(transformedNormal, mvPosition.xyz) > 0.0) gl_Position.z -= projectionMatrix[3][2] * 0.0005;\n#endif\n#endif\n';

export class Probe {
  constructor(w = 160, h = 100) {
    this.U = SHARED; this.w = w; this.h = h; this.kept = new Map(); this.of = [null]; this.buf = new Float32Array(w * h * 4);
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
    this.none = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false });
  }
  /* the thing's own shader, drawn from both sides, that writes who it is and which side of it is seen */
  like(o, m) {
    if (!m || m.transparent && !m.depthWrite || m.colorWrite === false || o.isPoints || o.isLine || o.isSprite) return this.none;
    let by = this.kept.get(o); if (!by) this.kept.set(o, (by = new Map())); let c = by.get(m); if (c) return c;
    const id = this.of.length, one = m.side === THREE.FrontSide ? 1 : 0; this.of.push({ o, m });
    c = new m.constructor(); c.copy(m); if (m.uniforms) c.uniforms = { ...m.uniforms };
    const say = { value: new THREE.Vector2(id, one) }; if (c.uniforms) c.uniforms.uSay = say;
    const end = (s) => 'uniform vec2 uSay;\n' + s.replace(/void\s+main\s*\(\s*(void)?\s*\)/, 'void main_()') + `\nvoid main(){ main_(); gl_FragColor = vec4(gl_FragCoord.z, uSay.x, ${m.side === THREE.BackSide ? '0.0' : 'gl_FrontFacing ? 0.0 : uSay.y'}, 7.0); }`;
    if (m.isShaderMaterial) c.fragmentShader = end(m.fragmentShader); else { const was = m.onBeforeCompile; c.onBeforeCompile = (sh, r) => { was.call(m, sh, r); sh.uniforms.uSay = say; if (m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshStandardMaterial) sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + TIE); sh.fragmentShader = end(sh.fragmentShader); }; }
    const key = m.customProgramCacheKey.call(m); c.customProgramCacheKey = () => key + ':backs' + m.side; c.defines = { ...(m.defines || {}), BACKS: 1 };
    c.side = m.side === THREE.BackSide ? m.side : THREE.DoubleSide; c.transparent = false; c.blending = THREE.NoBlending; by.set(m, c); return c;
  }
  look(scene, cam) {
    /* one's own body close against the lens is woven thin on purpose (render/shared.js, NEAR): it is left out while it is */
    const p = G.player, own = this.U.uNear.value > 0 && p && p.rig ? [p.rig.root, p.cape && p.cape.mesh].filter((o) => o && o.visible) : [], near = this.U.uNear.value; for (const o of own) o.visible = false; this.U.uNear.value = 0;
    const was = [], still = [], r = G.renderer;
    scene.traverseVisible((o) => { if (o.material) { was.push(o, o.material); o.material = Array.isArray(o.material) ? o.material.map((m) => this.like(o, m)) : this.like(o, o.material); if (o.material === this.none && Object.hasOwn(o, 'onBeforeRender')) { still.push(o, o.onBeforeRender); o.onBeforeRender = () => {}; } /* it may set something of the material it is without */ } });
    const sh = r.shadowMap.autoUpdate, bg = scene.background; r.shadowMap.autoUpdate = false; scene.background = null; r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.clear(); r.render(scene, cam);
    r.readRenderTargetPixels(this.rt, 0, 0, this.w, this.h, this.buf); r.setRenderTarget(null); r.shadowMap.autoUpdate = sh; scene.background = bg;
    for (let i = 0; i < was.length; i += 2) was[i].material = was[i + 1]; for (let i = 0; i < still.length; i += 2) still[i].onBeforeRender = still[i + 1]; for (const o of own) o.visible = true; this.U.uNear.value = near; return this.buf;
  }
}
const nameOf = (o) => { const n = []; for (let q = o; q && q !== G.scene; q = q.parent) if (q.name) n.unshift(q.name); return (n.slice(-3).join('/') || o.type) + ' [' + ([].concat(o.material)[0].userData.key || '') + ([].concat(o.material)[0].customProgramCacheKey?.().slice(0, 24).replace(/\s+/g, ' ') || '') + ']'; };

let probe = null;
export async function zones() {
  const { JUMPS } = await import(url + 'src/game/jumps.js'), by = new Map();
  for (const id of Object.keys(JUMPS)) { const z = JUMPS[id].zone || 'vale'; if (!by.has(z)) by.set(z, []); by.get(z).push(id); }
  return [...by].map(([zone, ids]) => ({ zone, ids }));
}
const breath = () => new Promise((r) => setTimeout(r, 0));
/* every place that can be walked to from here, a step at a time, thinned to one in so many metres */
function reach(Z, p, step, gap, cap, seen, spread) {
  const q = [[p.x, p.y, p.z]], out = [], key = (x, y, z, g) => Math.round(x / g) + ',' + Math.round(y / 2.5) + ',' + Math.round(z / g), been = new Set();
  while (q.length && out.length < cap && been.size < 60000) {
    const [x, y, z] = q.shift(), k = key(x, y, z, step); if (been.has(k)) continue; been.add(k);
    const kk = key(x, y, z, gap); if (!seen.has(kk)) { seen.add(kk); out.push([x, y, z]); }
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, X = x + Math.cos(a) * step, Zz = z + Math.sin(a) * step; if (Math.hypot(X - p.x, Zz - p.z) > spread) continue; const g = Z.groundAt(X, Zz, y + 0.6); if (!(g > y - 1.2 && g < y + 0.9) || (Z.open && g < -0.5) || !Z.clearAt(X, Zz, g, 1.6, null, 0.35) || [0.25, 0.5, 0.75].some((k) => !Z.clearAt(x + (X - x) * k, z + (Zz - z) * k, Math.max(y, g), 1.6, null, 0.2))) continue; q.push([X, g, Zz]); }
  }
  return out;
}
export async function walk(zone, ids, spots = 60) {
  probe = new Probe(); const P = probe, found = new Map(), seen = new Set(), inv = new THREE.Matrix4(), v = new V3(); let looks = 0, hit = 0, px = 0, at = 0, odd = 0, lost = 0; const lostAt = [];
  const each = Math.max(1, Math.ceil(spots / ids.length));
  for (const id of ids) {
    try { if (!G.jump(id)) continue; } catch (e) { console.log(id, e); continue; }
    G.run(12, 1 / 30); const p = G.player, Z = G.Zones[G.zone], open = Z.open, home = p.pos.clone();
    const list = [[home.x, home.y, home.z], ...reach(Z, home, open ? 2 : 1, open ? 12 : 3.5, each - 1, seen, open ? 90 : 60)];
    for (const [x, y, z] of list) {
      if (p.dead) break; p.pos.set(x, y, z); p.vel && p.vel.set(0, 0, 0); p.hp = p.maxHp || p.hp; G.step(1 / 60); p.pos.set(x, y, z); at++;
      for (let i = 0; i < 6; i++) for (const pitch of [0.2, -0.55, 0.9]) {
        if (pitch === 0.2 ? i % 2 : pitch < 0 ? i % 3 !== 1 : i !== 3) continue; const c = G.cam; if (c.cut) c.release(); c.yaw = i * Math.PI / 3 + at; c.pitch = pitch; c.init = false; c.update(1 / 60, p); c.arm = c.want; c.update(1 / 60, p);
        if (c.c.position.distanceTo(p.pos) > 12) continue; const b = P.look(G.scene, c.c); looks++; const eye = c.c.position, body = v.set(x, y + 1.2, z).distanceTo(eye); v.project(c.c); const mid = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1 ? (((v.y + 1) / 2 * P.h) | 0) * P.w + (((v.x + 1) / 2 * P.w) | 0) : -1; inv.multiplyMatrices(c.c.matrixWorld, c.c.projectionMatrixInverse);
        for (let k = 0; k < P.w * P.h; k++) {
          const w = b[k * 4 + 1]; if (!w || b[k * 4 + 3] !== 7) { if (w) odd++; continue; } px++; if (!b[k * 4 + 2]) continue; hit++;
          const X = k % P.w, Y = (k / P.w) | 0; v.set((X + 0.5) / P.w * 2 - 1, (Y + 0.5) / P.h * 2 - 1, b[k * 4] * 2 - 1).applyMatrix4(inv);
          const o = P.of[w].o; if (k === mid && v.distanceTo(eye) < body - 0.5) { lost++; if (lostAt.length < 200) lostAt.push({ name: nameOf(o), at: v.toArray().map((n) => +n.toFixed(2)), far: +v.distanceTo(eye).toFixed(2), eye: { jump: id, p: [x, y, z], yaw: c.yaw, pitch, c: eye.toArray(), q: c.c.quaternion.toArray() } }); } let f = found.get(o); if (!f) found.set(o, (f = { px: 0, cells: new Map() })); f.px++;
          const cell = Math.floor(v.x) + ',' + Math.floor(v.y) + ',' + Math.floor(v.z); let g = f.cells.get(cell);
          if (!g) f.cells.set(cell, (g = { at: [v.x, v.y, v.z].map((n) => +n.toFixed(1)), px: 0, eye: null, far: 1e9 })); g.px++; const far = v.distanceTo(c.c.position); if (far < g.far) { g.far = +far.toFixed(2); }
          if (!g.eye || g.px === 40) g.eye = { jump: id, p: [x, y, z].map((n) => +n.toFixed(2)), yaw: +c.yaw.toFixed(3), pitch, c: c.c.position.toArray().map((n) => +n.toFixed(3)), q: c.c.quaternion.toArray().map((n) => +n.toFixed(4)) };
        }
      }
      await breath();
    }
  }
  const rows = new Map(); for (const [o, f] of found) {
    for (const [k, g] of f.cells) if (g.px < 4) f.cells.delete(k);   /* (an edge a pixel wide is an edge) */
    if (!f.cells.size) continue;  const n = nameOf(o), r = rows.get(n) || { name: n, px: 0, places: 0, eg: [] }; rows.set(n, r); r.px += f.px; r.places += f.cells.size; r.eg.push(...[...f.cells.values()].sort((a, b) => b.px - a.px).slice(0, 8)); }
  for (const r of rows.values()) r.eg = r.eg.sort((a, b) => b.px - a.px).slice(0, 8);
  const list = [...rows.values()].sort((a, b) => b.px - a.px); P.rt.dispose(); for (const by of P.kept.values()) for (const c of by.values()) c.dispose();
  return { places: list.reduce((n, r) => n + r.places, 0), share: +(100 * hit / Math.max(px, 1)).toFixed(3), looks, at, odd, lost, lostAt, rows: list };
}
/* one place it found, as the game draws it and with what is seen through in red: two pictures side by side */
export function picture(e, w = 640, h = 400) {
  if (!G.jump(e.jump)) return null; G.run(12, 1 / 30); const p = G.player, c = G.cam.c; p.pos.set(...e.p); p.vel && p.vel.set(0, 0, 0); G.run(2, 1 / 60); p.pos.set(...e.p);
  G.cam.yaw = e.yaw; G.cam.pitch = e.pitch; G.cam.init = false; G.cam.update(1 / 60, p); c.position.set(...e.c); c.quaternion.set(...e.q); c.updateMatrixWorld();
  G.post.final.uniforms.uFade.value = 0; const cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h; const x = cv.getContext('2d');
  G.post.render(G.scene, c); G.renderer.getContext().finish(); x.drawImage(G.renderer.domElement, 0, 0, w, h); x.drawImage(G.renderer.domElement, w, 0, w, h);
  const P = new Probe(w / 2, h / 2), b = P.look(G.scene, c); x.fillStyle = 'rgba(255,0,30,.75)'; for (let k = 0; k < P.w * P.h; k++) if (b[k * 4 + 2] && b[k * 4 + 3] === 7) x.fillRect(w + (k % P.w) * 2, h - 2 - ((k / P.w) | 0) * 2, 2, 2);
  P.rt.dispose(); return cv.toDataURL('image/jpeg', 0.85);
}
/* one thing by itself, turned in the hand: looked at from fourteen sides, how much of it is seen through */
function turn(P, root) {
  const hid = [], cam = new THREE.PerspectiveCamera(40, P.w / P.h, 0.02, 200), box = new THREE.Box3(), mid = new V3(), size = new V3(), by = new Map(); let px = 0, hit = 0;
  for (let o = root; o.parent; o = o.parent) for (const q of o.parent.children) if (q !== o && q.visible && !q.isLight) { q.visible = false; hid.push(q); }
  root.updateWorldMatrix(true, true); root.traverseVisible((o) => { if (o.isSkinnedMesh) { o.computeBoundingBox(); box.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld)); } else if (o.isMesh) box.expandByObject(o); }); box.getCenter(mid); box.getSize(size); const far = Math.max(0.05, size.length() / 2) / Math.sin(0.33);
  for (let i = 0; i < 14; i++) {
    const a = i * 0.9, up = i < 6 ? 0.25 : i < 10 ? -0.75 : 0.95; cam.position.set(Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up)).multiplyScalar(far).add(mid); cam.lookAt(mid); cam.updateMatrixWorld();
    const b = P.look(G.scene, cam); for (let k = 0; k < P.w * P.h; k++) if (b[k * 4 + 3] === 7 && b[k * 4 + 1]) { px++; if (b[k * 4 + 2]) { hit++; const n = nameOf(P.of[b[k * 4 + 1]].o); by.set(n, (by.get(n) || 0) + 1); } }
  }
  for (const q of hid) q.visible = true; return { share: +(100 * hit / Math.max(1, px)).toFixed(2), px, mesh: [...by].sort((a, b) => b[1] - a[1]).slice(0, 2).map((e) => e.join(' ')).join(', ') };
}
export async function bodies(some = 0) {
  const { THINGS, thing } = await import(url + 'src/actors/things.js'), P = new Probe(96, 96), out = [], met = new Set();
  const ids = Object.keys(THINGS); for (const id of ids) { const m = thing(id); G.scene.add(m); out.push({ what: 'thing ' + id, ...turn(P, m) }); G.scene.remove(m); }
  await breath(); for (const id of Object.keys((await import(url + 'src/game/jumps.js')).JUMPS)) {
    if (some && out.length > ids.length + some) break; try { if (!G.jump(id)) continue; } catch (e) { continue; } G.run(4, 1 / 30);
    for (const f of [...G.foes, ...(G.folk || []), G.player]) { const k = f === G.player ? 'player in ' + G.S.c.equip.body + ', ' + G.S.c.equip.head + ', ' + G.S.c.equip.cloak : String((typeof f.kind === 'string' && f.kind) || f.k?.name || f.id || f.name).replace(/[\d:]+/g, ' '); if (met.has(k) || !f.rig || !f.rig.root || !f.rig.root.parent || !f.rig.root.visible) continue; met.add(k); out.push({ what: 'body ' + k + ' at ' + id, ...turn(P, f.rig.root) }); }
    await breath();
  }
  return out.filter((r) => r.share > 0.05).sort((a, b) => b.share - a.share).concat({ what: 'all looked at: ' + out.length + ', with a hole: ' + out.filter((r) => r.share > 0.05).length, share: 0, mesh: '' });
}
