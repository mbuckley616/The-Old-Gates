// Where does the eye jump? (Session 3971; Michael's rule of 26 Dec 2026: the view is the hand's.)
//
//   node tools/eyejumps.mjs                     every room there is (use --part=1/4, side by side), and the outdoors round its jump-ins
//   node tools/eyejumps.mjs gate2 crypt         the zones whose names begin so
//   --spots=160   places to a zone     --worst=12   rows to print of each zone     --json=<file>
//
// In each zone the floor is found from its jump-ins outward as a body walks it, and from places beside a wall or an edge a body is walked two ways at a run,
// four metres, with the view held still, turned eight ways and tipped three. No lock, nothing else moving. A frame is counted
//   TURN  if the view looks another way than it did (over a quarter of a degree): nothing but the hand may do that here
//   SIDE  if the eye moved more than the body's step and half a metre (the shoulder it looks over comes in as the arm does), and not along its own line: lifted, dropped or thrown aside
//   NEAR  if it came in or went out along its own line by over half a metre at once: what is in the way does that, and it is only told
// and beside them how far the eye stands from your head on the whole, how often it is under 0.6 m, and how often it is inside something solid.
// Not a suite: it checks nothing and never runs in CI.
import fs from 'node:fs';
import { open } from '../tests/lib/kit.mjs';
const arg = (k, d) => { const a = process.argv.find((s) => s.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const pre = process.argv.slice(2).filter((a) => !a.startsWith('--')), [part, parts] = arg('part', '1/1').split('/').map(Number), spots = +arg('spots', 160), worst = +arg('worst', 6);
const game = await open({ width: 320, height: 200 }), page = game.page, all = []; page.setDefaultNavigationTimeout(120000);
try {
  await game.title(); await page.goto(game.url + '?jump=act-brynn'); await page.waitForFunction(() => window.G && G.step && G.started && G.jumps.length > 500, null, { timeout: 120000 });
  await page.evaluate(() => { G.manual = G.testing = G.noDraw = true; G.hud.drawMini = () => {}; });
  const zones = await page.evaluate(async () => { const { JUMPS } = await import('/src/game/jumps.js'), m = {}; for (const id of G.jumps) (m[JUMPS[id].zone || 'vale'] ||= []).push(id); return Object.entries(m).sort((a, b) => (a[0] < b[0] ? -1 : 1)); });
  const mine = pre.length ? zones.filter(([z]) => pre.some((s) => z.startsWith(s))) : zones.filter((_, i) => i % parts === part - 1);
  for (const [zone, ids] of mine) {
    let r; try { r = await page.evaluate(async ([zone, ids, spots]) => {
      const cam = G.cam, p = G.player, step = 0.085, starts = [], pick = ids.length <= 5 ? ids : [0, 0.25, 0.5, 0.75, 0.999].map((k) => ids[Math.floor(k * ids.length)]);
      for (const id of pick) { G.jump(id); G.noDraw = true; G.run(6, 1 / 30); if (G.zone === zone && !p.riding) starts.push([p.pos.x, p.pos.y, p.pos.z]); }
      const Z = G.Zones[zone]; if (!starts.length || !Z) return { none: true };
      const q = { x: 0, z: 0 }, R = 0.35, seen = new Set(), key = (x, y, z) => Math.round(x * 2) + ',' + Math.round(z * 2) + ',' + Math.round(y / 1.5), Q = starts.map((s) => [...s, 0]), edge = [];
      const to = (x, y, z, dx, dz) => { q.x = x + dx; q.z = z + dz; if (Z.resolve(q, R, y, 1.75) && Math.hypot(q.x - x - dx, q.z - z - dz) > Math.hypot(dx, dz) * 0.9) return null; const g = Z.groundAt(q.x, q.z, y + 0.1); if (Math.abs(g - y) > 0.45 || (Z.solid !== undefined && Z.solid !== null && Z.solid !== false && g >= Z.solid)) return null; return [q.x, g, q.z]; };
      const far = Z.open ? 40 : 1e9; for (let i = 0; i < Q.length && i < 30000; i++) { const [x, y, z] = Q[i]; const k = key(x, y, z); if (seen.has(k)) continue; seen.add(k); let shut = 0; for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) { const n = to(x, y, z, dx, dz); if (!n) { shut++; continue; } if (!seen.has(key(...n)) && starts.some((s) => Math.hypot(n[0] - s[0], n[2] - s[2]) < far)) Q.push(n); } if (shut) edge.push([x, y, z]); }
      const jump = [], n = { places: 0, frames: 0, turn: 0, side: 0, near: 0, arm: 0, tight: 0, in: 0 }, many = Math.min(spots, edge.length), e = new THREE.Vector3(), d = new THREE.Vector3(), le = new THREE.Vector3(), ld = new THREE.Vector3(), lp = new THREE.Vector3(), sh = new THREE.Vector3(); p.target = null; p.riding = null; p.gliding = false; p.mode = 'move'; p.act = null; p.sprinting = false; cam.cut = null; cam.trauma = 0;
      for (let i = 0; i < many; i++) { const s = edge[Math.floor((i + 0.5) * edge.length / many)]; n.places++;
        for (const [wx, wz] of i % 2 ? [[1, 0], [0, 1]] : [[-1, 0], [0, -1]]) { const path = [s]; while (path.length < 48) { const a = path[path.length - 1], b = to(a[0], a[1], a[2], wx * step, wz * step); if (!b || Math.hypot(b[0] - a[0], b[2] - a[2]) < 0.01) break; path.push(b); } if (path.length < 6) continue;
          for (const pitch of [0.2, -0.12, -0.6]) for (let t = 0; t < 8; t++) { const yaw = t * Math.PI / 4 + 0.13; p.pos.set(...s); p.grounded = true; cam.snap(p); cam.tilt = 0; cam.want = 4.2;
            for (let k = 0; k < path.length + 14; k++) { const a = path[Math.max(0, k - 14)]; p.pos.set(...a); p.zone = zone; p.grounded = true; cam.yaw = yaw; cam.pitch = pitch; cam.update(1 / 60, p); e.copy(cam.pos); d.copy(cam.at).sub(cam.pos).normalize();
              if (k > 14) { n.frames++; const g = e.distanceTo(cam.piv); n.arm += g; if (g < 0.6) n.tight++; if (Z.blocked(e.x, e.y, e.z, 0)) n.in++; const an = Math.acos(Math.min(1, d.dot(ld))) * 57.3; sh.copy(e).sub(le); sh.x -= p.pos.x - lp.x; sh.y -= p.pos.y - lp.y; sh.z -= p.pos.z - lp.z; const al = sh.dot(ld), off = Math.sqrt(Math.max(0, sh.lengthSq() - al * al)), T = an > 0.25, S = off > 0.5, N = !S && Math.abs(al) > 0.5; if (T) n.turn++; if (S) n.side++; if (N) n.near++; if (T || S) jump.push([+an.toFixed(1), +off.toFixed(2), +al.toFixed(2), a.map((v) => +v.toFixed(2)).join(' '), +(yaw * 57.3).toFixed(0), pitch, 'arm ' + cam.arm.toFixed(2)]); }
              le.copy(e); ld.copy(d); lp.copy(p.pos); } } } }
      jump.sort((a, b) => b[0] + b[1] * 10 - a[0] - a[1] * 10); return { cells: seen.size, edge: edge.length, ...n, big: jump.filter((j) => j[0] > 3 || j[1] > 0.8).length, jump: jump.slice(0, 40) };
    }, [zone, ids, spots]); } catch (x) { r = { err: String(x.message).split('\n')[0].slice(0, 200) }; }
    all.push({ zone, ...r }); if (r.err || r.none) { console.log(`${zone.padEnd(20)} ${r.err || 'not reached from its jump-ins'}`); continue; }
    console.log(`${zone.padEnd(20)} floor ${String(r.cells).padStart(5)}  places ${String(r.places).padStart(3)}  frames ${String(r.frames).padStart(6)}  TURN ${String(r.turn).padStart(5)}  SIDE ${String(r.side).padStart(5)}  (big ${r.big})  near ${r.near}  eye ${(r.arm / r.frames).toFixed(2)} m, under 0.6 in ${(100 * r.tight / r.frames).toFixed(1)}%, in rock ${(100 * r.in / r.frames).toFixed(1)}%`);
    for (const j of r.jump.slice(0, worst)) console.log(`      turned ${j[0]}  aside ${j[1]}  along ${j[2]}  at ${j[3]}  yaw ${j[4]}  tip ${j[5]}  ${j[6]}`);
  }
} finally { await game.close(); }
if (arg('json', '')) fs.writeFileSync(arg('json'), JSON.stringify(all));
process.exit(0);
