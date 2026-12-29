// Does every lamp hang from something? (Session 4092; Michael, 29 Dec 2026, of the iron mine: "there are a handful of random floating lanterns in here".)
//
//   node tools/hang.mjs                    the Mark: its city by night, and every room of it
//   node tools/hang.mjs mark-mine          one room, by its id
//   node tools/hang.mjs mark --all         a region's streets, every light and not only what floats
//
// It takes each light a place has (a room's glows, lamps and fires; a city's rows, without its windows) and goes outward from it through what is drawn, in cells of 8 cm, each touching the last. A lamp that is
// held leads, by its hook or post or table, to something `R` metres off, or to the ground. One that floats leads nowhere: the lamp is all there is. BARE is a light with nothing drawn at it at all.
// It reads the drawing and not the lists, so a post that stops a hand over the floor is found too. It judges nothing: look at what it names (a daylight in a crack is BARE by intent).
import { open } from '../tests/lib/kit.mjs';
const args = process.argv.slice(2), all = args.includes('--all'), want = args.filter((a) => !a.startsWith('--'));
const g = await open({ width: 320, height: 200 }), p = g.page; p.on('pageerror', (e) => console.log('!', e.message)); await g.title();
const ids = want.length ? want : await p.evaluate(async () => { G.testing = true; G.noDraw = true; if (G.hud) G.hud.drawMini = () => {}; await G.jump('mark'); return ['mark', ...Object.keys(G.rooms).filter((k) => k.startsWith('mark'))]; });
let bad = 0;
for (const id of ids) {
  const r = await p.evaluate(async (id) => {
    G.testing = true; G.noDraw = true; if (G.hud) G.hud.drawMini = () => {}; const R = 5, C = 0.08, N = Math.ceil(R / C) * 2 + 1, H = (N - 1) / 2, region = id.split('-')[0];
    if (G.region !== region) await G.jump(region); const { GLOWS } = await import('/src/world/cavedark.js');
    const room = G.rooms[id], L = []; let root;
    if (room) { room.raise(); root = room.group; for (const l of GLOWS || []) if (l.zone === id) L.push({ k: 'glow', x: l.x, y: l.y, z: l.z, near: 0.3 }); for (const k of ['lamps', 'fires']) for (const l of G.fx[k]) if (l.zone === id) L.push({ k: k.slice(0, -1), x: l.x, y: l.y, z: l.z, near: 0.8 }); for (const l of room.out.lamps || []) if (l.zone !== id) L.push({ k: 'lamp', x: l.x, y: l.y, z: l.z, near: 0.6 }); }
    else { const { LAMPS } = await import('/src/world/' + region + '-lamps.js'); root = G.scene; for (const l of LAMPS.made.rows) if (l.face === undefined) L.push({ k: l.fire ? 'fire' : 'lamp', x: l.x, y: l.y, z: l.z, near: l.fire ? 1.2 : 0.4 }); for (const l of GLOWS) if (l.zone === id) L.push({ k: 'glow', x: l.x, y: l.y, z: l.z, near: 0.5 }); for (const l of G.fx.fires) if (l.zone === id) L.push({ k: 'fire', x: l.x, y: l.y, z: l.z, near: 1.2 }); }
    const Land = await import('/src/world/land.js'), cells = new Map(), S = 5, key = (i, j) => i + ',' + j; for (const l of L) { l.v = new Uint8Array(N * N * N); for (let i = Math.floor((l.x - R) / S); i <= Math.floor((l.x + R) / S); i++) for (let j = Math.floor((l.z - R) / S); j <= Math.floor((l.z + R) / S); j++) { const k = key(i, j); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(l); } }
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), M = new THREE.Matrix4(); root.updateMatrixWorld(true); let tris = 0;
    const lay = (l) => { const lo = [Math.min(a.x, b.x, c.x), Math.min(a.y, b.y, c.y), Math.min(a.z, b.z, c.z)], hi = [Math.max(a.x, b.x, c.x), Math.max(a.y, b.y, c.y), Math.max(a.z, b.z, c.z)]; if (lo[0] > l.x + R || hi[0] < l.x - R || lo[1] > l.y + R || hi[1] < l.y - R || lo[2] > l.z + R || hi[2] < l.z - R) return; tris++;
      const n = Math.max(1, Math.ceil(a.distanceTo(b) / C * 1.4)), m = Math.max(1, Math.ceil(a.distanceTo(c) / C * 1.4)); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const s = i / n, t = j / m; if (s + t > 1.0001) break; const x = Math.round((a.x + (b.x - a.x) * s + (c.x - a.x) * t - l.x) / C) + H, y = Math.round((a.y + (b.y - a.y) * s + (c.y - a.y) * t - l.y) / C) + H, z = Math.round((a.z + (b.z - a.z) * s + (c.z - a.z) * t - l.z) / C) + H; if (x >= 0 && y >= 0 && z >= 0 && x < N && y < N && z < N) l.v[(x * N + y) * N + z] = 1; } };
    const meshes = []; root.traverse((m) => { if (!m.isMesh || !m.geometry.attributes.position || /lamps:|spark|smoke|sky|cloud|:far|snow:|water|glow|flame|page/i.test(m.name)) return; for (let q = m; q && q !== root; q = q.parent) if (!q.visible && !room && !/near|trim|dressing/.test(q.name || m.name)) return; meshes.push(m); });
    for (const m of meshes) { const P = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : P.count, many = m.isInstancedMesh ? m.count : 1; if (many * n > 6e6) continue;
      for (let q = 0; q < many; q++) { if (m.isInstancedMesh) { m.getMatrixAt(q, M); M.premultiply(m.matrixWorld); } else M.copy(m.matrixWorld);
        for (let k = 0; k + 2 < n; k += 3) { a.fromBufferAttribute(P, I ? I.getX(k) : k).applyMatrix4(M); b.fromBufferAttribute(P, I ? I.getX(k + 1) : k + 1).applyMatrix4(M); c.fromBufferAttribute(P, I ? I.getX(k + 2) : k + 2).applyMatrix4(M); const seen = new Set(), x0 = Math.floor(Math.min(a.x, b.x, c.x) / S), x1 = Math.floor(Math.max(a.x, b.x, c.x) / S), z0 = Math.floor(Math.min(a.z, b.z, c.z) / S), z1 = Math.floor(Math.max(a.z, b.z, c.z) / S); if ((x1 - x0) * (z1 - z0) > 4000) continue;
          for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) for (const l of cells.get(key(i, j)) || []) if (!seen.has(l)) { seen.add(l); lay(l); } } } }
    const out = []; for (const l of L) { const q = [], w = Math.ceil(l.near / C); for (let x = -w; x <= w; x++) for (let y = -w; y <= w; y++) for (let z = -w; z <= w; z++) if (x * x + y * y + z * z <= w * w) { const k = ((x + H) * N + y + H) * N + z + H; if (l.v[k] === 1) { l.v[k] = 2; q.push(k); } }
      let state = q.length ? 'FLOATS' : 'BARE', reach = 0; const floor = room ? -1e9 : Land.heightAt(l.x, l.z);
      while (q.length) { const k = q.pop(), z = k % N, y = Math.floor(k / N) % N, x = Math.floor(k / N / N), d = Math.max(Math.abs(x - H), Math.abs(y - H), Math.abs(z - H)); reach = Math.max(reach, d * C); if (d >= H - 1 || l.y + (y - H) * C < floor) { state = 'held'; break; } for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let o = -1; o < 2; o++) { const e = ((x + i) * N + y + j) * N + z + o; if (l.v[e] === 1) { l.v[e] = 2; q.push(e); } } }
      l.v = null; out.push([state, l.k, l.x.toFixed(1), l.y.toFixed(1), l.z.toFixed(1), reach.toFixed(1)]); }
    return { out, tris };
  }, id);
  const no = r.out.filter((o) => o[0] !== 'held'); bad += no.length; console.log(`${id}: ${r.out.length} lights, ${r.out.length - no.length} held, ${no.filter((o) => o[0] === 'FLOATS').length} float, ${no.filter((o) => o[0] === 'BARE').length} with nothing drawn`);
  for (const o of all ? r.out : no) console.log(`   ${o[0].padEnd(6)} ${o[1].padEnd(5)} at ${o[2]} ${o[3]} ${o[4]}   what it hangs with ends ${o[5]} m off`);
}
await g.close(); process.exit(0);
