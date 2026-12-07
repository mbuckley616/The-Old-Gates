// Children at play (Session 2206; Michael's B on #1445, "at play, by island"; backlog L9, OG-116): on the new look, by day (9h to 18h) the
// town or village you are within 80 m of has two to four children out at its island's games near its square, the concept artist's toys
// (docs/prototypes/levelup/kids.js) in their hands; indoors at dusk, gone when you leave. Who plays what, and where, is seeded by the town
// and the day. Bodies only: no talk, no witness, nothing saved. KIDS, kidsFill and kidsTick are in js/32-people.js.
import { boot, check } from './lib/game.mjs';
const g = await boot({ look: 'new' }); const { page } = g; await g.intoWorld();
// Session 2218 (QA): the town is waited for before it is looked for. The suite ran the job queue for at most 20 s and then read SETTLE,
// and on a loaded runner the home province's village was not built yet (`none`, FLAKY on CI run 43568535888, 14 Nov).
const built = await g.settle('hearthwick');
const errs = []; page.on('pageerror', e => errs.push(String(e)));
await page.evaluate(() => REN.setSize(320, 180, false));
const r = await page.evaluate(() => {
  forceTime(11); { const t1 = performance.now(); while (JOBS.length && performance.now() - t1 < 20000) runJobs(); }
  let S = null, bd = 1e9; for (const s of SETTLE.values()) { const k = s.site.kind; if (k !== 'village' && k !== 'town' && k !== 'city') continue; const d = Math.hypot(px - s.site.x, pz - s.site.z); if (d < bd) { bd = d; S = s; } }
  if (!S) return { none: true };
  px = S.site.x; pz = S.site.z + 3; CAM.position.set(px, CAM.position.y, pz); { const t1 = performance.now(); while (JOBS.length && performance.now() - t1 < 20000) runJobs(); }
  tickPeople(1 / 60, 1e5);
  const want = () => KIDS.list.filter(k => !k.rig.hb && !k.rig.hbFail).length;
  let n = 0; while (want() && n++ < 1500) tickPeople(1 / 60, 1e5 + n * (HBODY.gap + 1));
  const isle = (() => { const c = cellOf(S.site.x, S.site.z), k = nationKeyOf(c[0], c[1]); return KID_GAMES[k] ? k : 'gatelands'; })(), games = new Set(KID_GAMES[isle].flat());
  const L = KIDS.list, V = new THREE.Vector3();
  // the held things against the builder's palm, with each child's body shown whole
  const held = []; for (const k of L) { px = k.g.position.x + 2; pz = k.g.position.z; CAM.position.set(px, k.g.position.y + 1.6, pz);
    for (let j = 0; j < 20; j++) tickPeople(1 / 60, 5e5 + j * 17 + held.length * 999);
    const o = k.sword || k.stick || (k.G === 'doll' ? null : null), pR = kidPalm(k.rig, 'R');
    if (o && pR) { V.setFromMatrixPosition(o.matrix); held.push([k.G, +V.distanceTo(pR.p).toFixed(3)]); } }
  const out = { site: S.site.id, kind: S.site.kind, isle, n: L.length, games: L.map(k => k.G), allIsle: L.every(k => games.has(k.G)), child: L.every(k => k.rig.g.child), play: L.every(k => k.rig.play && k.rig.w.play > .9),
    built: L.filter(k => k.rig.hb).length, toys: L.reduce((a, k) => a + k.toys.length, 0), clear: L.every(k => !solidAt(k.U.x, k.U.z)), keys: L.map(k => k.rig.g.hbKey), held,
    near: L.every(k => Math.hypot(k.U.x - S.site.x, k.U.z - S.site.z) < 32), carry: L.filter(k => { const d = k.rig.hbG && k.rig.hbG.dress; return d && (d.staff || d.basket || d.cloak || d.lantern); }).length };
  // the same town on the same day: the same children at the same games in the same places
  const sig = () => KIDS.list.map(k => k.G + '@' + k.U.x.toFixed(2) + ',' + k.U.z.toFixed(2) + ':' + k.rig.g.hbKey).join('|');
  const s0 = sig(), key = KIDS.key; kidsDrop(); kidsFill(S, key); out.same = sig() === s0;
  // S3136: the refilled children wait for the builder's bodies, undrawn near you (hbHid); their toys wait with them (the hoop rolled alone)
  { px = S.site.x; pz = S.site.z + 3; CAM.position.set(px, CAM.position.y, pz); tickPeople(1 / 60, 6e5);
    const toys = k => [k.hoop, k.doll, k.kite, k.line, k.horse, k.str, k.ball].filter(Boolean), vis = ks => ks.reduce((a, k) => a + toys(k).filter(o => o.visible).length, 0);
    out.hidN = KIDS.list.filter(k => k.rig.hbHid).length; out.loose = vis(KIDS.list.filter(k => k.rig.hbHid));
    let m = 0; while (KIDS.list.some(k => !k.rig.hb && !k.rig.hbFail) && m++ < 1100) tickPeople(1 / 60, 6e5 + m * (HBODY.gap + 1));
    tickPeople(1 / 60, 8.8e5); out.unhid = KIDS.list.filter(k => k.rig.hbHid).length; out.toysAll = KIDS.list.reduce((a, k) => a + toys(k).length, 0); out.toysShown = vis(KIDS.list); }
  // every game's pose is a pose: finite joints at any phase, both of a pair
  let bad = 0; for (const G of ['hoop', 'ball', 'doll', 'spar', 'kite', 'bones', 'horse']) for (const k of [0, 1]) for (const u of [0, .2, .5, .8, .99]) { const p = pwPlay(3.3, { play: { game: G, k, u, blk: .5 } }, .37);
    for (const j of PW.JOINTS) if (!p[j].every(Number.isFinite)) bad++; if (!Number.isFinite(p.hipsY)) bad++; }
  out.bad = bad;
  px = S.site.x; pz = S.site.z + 3; forceTime(19.5); tickPeople(1 / 60, 9e5); out.dusk = KIDS.list.length;
  out.day0 = gameDayNow(); forceTime(11); tickPeople(1 / 60, 9.1e5); out.back = KIDS.list.length; out.day1 = gameDayNow(); out.backKey = KIDS.key; /* S3102 — since S3009 forceTime(11) from 19:30 is the next day's 11h (clockAlign), so the children are that day's roll, not the first day's: the count is that day's own */ px += 300; tickPeople(1 / 60, 9.2e5); out.away = KIDS.list.length; px -= 300;
  // Session 2397: no children in a town that is dead, sick or besieged (ashenburn's ruin had two at play); the flags read live, the next frame
  { const T = worldState.towns || (worldState.towns = {}), had = !!T[S.site.id], st = T[S.site.id] || (T[S.site.id] = { p: 50, flags: {}, builds: [] }), f0 = Object.assign({}, st.flags);
    tickPeople(1 / 60, 9.3e5); out.before = KIDS.list.length; out.gone = {};
    for (const fl of ['burned', 'abandoned', 'plague', 'besieged']) { st.flags[fl] = 1; tickPeople(1 / 60, 9.4e5); out.gone[fl] = KIDS.list.length; delete st.flags[fl]; tickPeople(1 / 60, 9.5e5); }
    S.dead = true; tickPeople(1 / 60, 9.6e5); out.gone.dead = KIDS.list.length; S.dead = false; tickPeople(1 / 60, 9.7e5); out.after = KIDS.list.length;
    st.flags = f0; if (!had) delete T[S.site.id]; }
  out.saved = JSON.stringify(worldState).includes('kid:'); return out;
});
console.log(JSON.stringify({ settled: built, ...r }));
check(`by day at 11h, ${r.site} (${r.kind}, ${r.isle}) has ${r.n} children out at play (${(r.games || []).join(', ')}), every one a child at its island's games`, !r.none && r.n >= 2 && r.n <= 4 && r.allIsle && r.child && r.play, r);
check(`all ${r.built} take the builder's body, carry nothing of a grown townsman's (${r.carry}), and stand on clear ground within 32 m of the square with ${r.toys} toys`, r.built === r.n && r.carry === 0 && r.clear && r.near && r.toys >= r.n, r);
check(`what a hand holds is in the builder's palm (${(r.held || []).map(h => h[0] + ' ' + h[1] + ' m').join(', ') || 'nothing held here'})`, (r.held || []).every(h => h[1] < .15), r);
check('the same town on the same day is the same children at the same games in the same places', r.same, r);
check(`a child not drawn while its body is built hides its toys (${r.hidN} waiting, ${r.loose} toys of theirs in sight), and they show with the child (${r.toysShown} of ${r.toysAll} once built, ${r.unhid} still hidden)`, r.hidN > 0 && r.loose === 0 && r.unhid === 0 && r.toysShown === r.toysAll, r);
check(`every game's pose is finite at any phase (${r.bad} bad)`, r.bad === 0, r);
check(`at 19:30 they are indoors (${r.dusk}); at 11h the next day (day ${r.day0} → ${r.day1}) that day's are out (${r.back}, keyed ${r.backKey}); 300 m off, gone (${r.away}); nothing saved`, r.dusk === 0 && r.day1 === r.day0 + 1 && r.back >= 2 && r.back <= 4 && String(r.backKey).endsWith(':' + r.day1) && r.away === 0 && !r.saved, r);
check(`none at play in a town burned, abandoned, sick, besieged or dead (${JSON.stringify(r.gone)}), and back the next frame it is well (${r.before} → ${r.after})`, r.gone && Object.values(r.gone).every(n => n === 0) && r.before === r.back && r.after === r.back, r);
check(`no page error (${errs.length})`, errs.length === 0, errs.slice(0, 3));
await g.close();
