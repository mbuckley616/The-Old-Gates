// What a short cape lets through (Session 3959). Everybody who wears one (a `mantle`, or a townsman's `shawl`) is put through what the hands do in a talk and at work, and lines are drawn in at
// the shoulders from every side: where the cape is there, and something else is met first within a hand's breadth of it, that is cloth coming up through cloth.
//   node tools/cloth.mjs            everybody          node tools/cloth.mjs compactmaster     one, pose by pose
// A line of what it prints: who, the share of the lines that met something over the cape, how far over it stood (mm), in which pose of a talk the most, and then the worst of what is done at work with the arms up. A hood or a kerchief lies over a cape by
// design, and hair and a beard do, so what is over the collar (1.46 m) is not looked at. Half a minute.
import { open } from '../tests/lib/kit.mjs';
const only = process.argv[2] || '', game = await open({ width: 320, height: 180 }), page = game.page; page.setDefaultTimeout(400000);
page.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text().slice(0, 300)); });
const look = async (only) => {
  G.manual = G.testing = G.noDraw = true; for (const m of ['ironhaven-folk-more', 'coast-folk-body', 'seaships-crew', 'raidcrew', 'fogcrew', 'act-two-people']) await import(`./src/world/${m}.js`);
  const { LOOKS, dressed } = await import('./src/world/ironhaven-folk-body.js'), { LOOKS: FOLK = {} } = await import('./src/world/act-two-people.js').catch(() => ({})), { People, person, unperson } = await import('./src/actors/people.js'), { HumanAnim } = await import('./src/actors/anim.js'), { POSE, CARRY } = await import('./src/world/ironhaven-folk-crowd.js');
  const HOT = 0xff00ff, who = []; for (const k in LOOKS) if (LOOKS[k].wear && LOOKS[k].wear.shawl) who.push([k, () => { const o = LOOKS[k], w = o.wear, t = o.trim; o.wear = { ...w, shawl: HOT }; o.trim = HOT; try { return dressed('cloth:' + k, k).rig; } finally { o.wear = w; o.trim = t; if (t === undefined) delete o.trim; } }]);
  for (const f of G.folk || []) { const l = f.look || (f.row && f.row.look) || (f.rig && f.rig.spec); if (l && l.mantle) who.push(['folk:' + f.id, () => person({ ...l, mantle: HOT, trim: HOT })]); }
  const poses = { stand: null, arms: (P, t) => POSE.arms(P, t, {}), talk: (P, t) => POSE.talk(P, t, { pair: 0, turn: 0, i: 1 }), look: (P, t) => POSE.look(P, t, {}), hang: (P, t) => POSE.hang(P, t, {}), sweep: (P, t) => POSE.sweep(P, t, {}), read: (P, t) => POSE.read(P, t, { i: 0 }), start: (P, t) => POSE.start(P, t, {}), sack: (P) => CARRY.sack.hand(P) };
  /* (dressed in the body one sees from near: behind the fade it is cut there and then; actors/people.js) */
  const { World } = await import('./src/world/collide.js'); const FLAT = { groundAt: () => 0 }; People.force(true); const eye = { getWorldPosition: (v) => v.set(0, 1.5, -2) }, near = (rig) => { const F = G.post.final.uniforms.uFade, was = F.value; F.value = 1; G.scene.add(rig.root); rig.root.visible = true; People.update(0, eye); People.update(0, eye); F.value = was; return rig.person && rig.person.near; };
  const TALK = new Set(['stand', 'arms', 'talk', 'look', 'read']), out = [], a = new THREE.Vector3(), ray = new THREE.Raycaster(), W = G.scene; let n = 0;
  for (const [id, make] of who) {
    if (only && !id.includes(only)) continue; const rig = make(), body = near(rig); if (!body) { out.push({ id: id + ' (never dressed)', over: 9, mm: 0, pose: '', by: {} }); continue; } const anim = new HumanAnim(rig, { scale: 1, r: () => 0.5 }), best = { id, over: 0, mm: 0, pose: '', by: {} };
    for (const p in poses) {
      const st = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0, armed: false, block: false, action: null, gesture: poses[p], look: null, rest: null, fall: 0 }; { const z = World.zone; World.zone = FLAT; try { for (let i = 0; i < 45; i++) anim.update(1 / 15, st); } finally { World.zone = z; } } rig.root.updateMatrixWorld(true);
      const m = body, g = m.geometry, N = g.attributes.position.count, V = new Float32Array(N * 3); for (let i = 0; i < N; i++) { m.getVertexPosition(i, a); a.applyMatrix4(m.matrixWorld).toArray(V, i * 3); }
      const C = g.attributes.color, q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(V, 3)); q.setIndex(g.index); const M = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), hot = (i) => C.getX(i) > 0.05 && C.getZ(i) > 0.05 && C.getY(i) < C.getX(i) * 0.12;
      const SI = g.attributes.skinIndex, names = m.skeleton.bones.map((b) => b.name); let seen = 0, over = 0, mm = 0;
      for (let y = 1.3; y < 1.461; y += 0.0125) { const T = g.index.array, row = []; for (let t = 0; t < T.length; t += 3) { const p = V[T[t] * 3 + 1], r = V[T[t + 1] * 3 + 1], s = V[T[t + 2] * 3 + 1]; if (Math.min(p, r, s) <= y && Math.max(p, r, s) >= y) row.push(T[t], T[t + 1], T[t + 2]); }
        q.setIndex(row); /* (a level line meets only what is at its own height: four minutes became half of one) */ for (let k = 0; k < 48; k++) {
        const an = k / 48 * Math.PI * 2, dx = Math.sin(an), dz = Math.cos(an); ray.set(new THREE.Vector3(dx * 1.2, y, dz * 1.2), new THREE.Vector3(-dx, 0, -dz)); const L = ray.intersectObject(M, false), h = L.findIndex((r) => hot(r.face.a) && hot(r.face.b) && hot(r.face.c)); if (h < 0 || L[h].distance > 1.15) continue; seen++;
        const lim = h ? names[SI.getX(L[h - 1].face.a)] : '', d = h ? L[h].distance - L[h - 1].distance : 0; if (h && !/^(head|jaw|hair|fore|hand|thumb|finger|f\d)/.test(lim) /* (an arm held before the breast is no fault, nor hair or a beard lying on it) */ && d < 0.03 && d > 5e-4) { over++; mm = Math.max(mm, d * 1000); }
      } }
      const s = seen ? over / seen : 0; best.by[p] = `${over}/${seen} ${mm.toFixed(0)}mm`; if (!TALK.has(p)) best.rest = Math.max(best.rest || 0, s); else if (s > best.over) { best.over = s; best.pose = p; } if (TALK.has(p)) best.mm = Math.max(best.mm, mm); q.dispose();
    }
    G.scene.remove(rig.root); unperson(rig); n++; out.push(best);
  }
  return out.sort((p, q) => q.over - p.over).map((r) => `${(r.over * 100).toFixed(1).padStart(5)} %  ${r.mm.toFixed(0).padStart(3)} mm  ${r.pose.padEnd(6)} ${r.id.padEnd(16)} at work ${((r.rest || 0) * 100).toFixed(1)} %${only ? '\n' + JSON.stringify(r.by, null, 1) : ''}`).join('\n') + `\n${n} looked at`;
};
try { await page.goto(game.url + '?jump=sea-market&far=late'); await page.waitForFunction(() => window.G && G.started && G.seaships, null, { timeout: 100000 }); console.log(await page.evaluate(look, only)); } catch (e) { console.log(String(e).slice(0, 900)); } finally { await game.close(); }
