// For looking at the game without playing it: a sheet of frames in one picture, and a way to hold an action down.
import { G } from './game/ctx.js';
import { Input } from './core/input.js';
import { LATE, whenLate } from './game/late.js';
import { setBeside } from './game/state.js';

G.manual = false;
// one of the named moments, from the console: G.jump('warden'). G.jumps is their ids.
G.jump = (id) => { if (LATE.here) return LATE.all.runJump(id); whenLate((all) => all.runJump(id)); return true; };
Object.defineProperty(G, 'jumps', { get: () => (LATE.here ? Object.keys(LATE.all.JUMPS) : []) });   /* (none until they have come: game/late.js; and Ironhaven's after them: world/far.js) */
// run fn(i) for each of n cells, drawing the view into a grid after each
G.sheet = (n, cols, fn, crop) => {
  let cv = document.getElementById('sheet');
  if (!cv) { cv = document.createElement('canvas'); cv.id = 'sheet'; cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:99;background:#000'; document.body.appendChild(cv); }
  const src = G.renderer.domElement, rows = Math.ceil(n / cols);
  cv.width = innerWidth * 1; cv.height = innerHeight * 1;
  const c = cv.getContext('2d'), cw = cv.width / cols, ch = cv.height / rows;
  c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height);
  const k = crop || [0, 0, 1, 1];
  for (let i = 0; i < n; i++) {
    fn(i);
    c.drawImage(src, k[0] * src.width, k[1] * src.height, k[2] * src.width, k[3] * src.height, (i % cols) * cw, Math.floor(i / cols) * ch, cw, ch);
  }
};
G.unsheet = () => document.getElementById('sheet')?.remove();
// the lock's own game, until something in the vale is locked: G.pick(tier, picks, id) resolves with what came of it
G.pick = (tier = 1, picks = 5, id = 'dev:0') => new Promise((res) => { const out = { snapped: 0 }; G.Panels.open('lock', { id, tier, picks, snap() { out.snapped++; }, done(opened, broke) { res({ opened, broke, snapped: out.snapped }); } }); });
// someone to fight beside you, or nobody: G.beside('soldier'), G.beside()
G.beside = (id) => { setBeside(id); return G.ally ? G.ally.id : null; };
G.run = (frames, dt = 1 / 60) => { for (let i = 0; i < frames; i++) G.step(dt); };
G.hold = (a, on = true) => Input.sim(a, on);
G.tap = (a) => { Input.sim(a, true); G.step(1 / 60); Input.sim(a, false); };
// what went wrong on this page load, short enough to read back
G.errs = [];
const logErr = (m) => { if (G.errs.length < 40) G.errs.push(String(m).slice(0, 400)); };
addEventListener('error', (e) => logErr((e.message || 'error') + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno));
addEventListener('unhandledrejection', (e) => logErr('rejected: ' + (e.reason && e.reason.stack || e.reason)));
const cerr = console.error.bind(console);
console.error = (...a) => { logErr(a.map((x) => (x && x.stack) || x).join(' ')); cerr(...a); };
// put the player somewhere, facing somewhere
G.go = (x, z, yaw) => { const p = G.player; p.pos.set(x, G.Zones[G.zone].open ? G.Land.heightAt(x, z) : G.Zones[G.zone].groundAt(x, z, 1e9), z); p.vel && p.vel.set(0, 0, 0); if (yaw !== undefined) { p.yaw = yaw; G.cam.yaw = yaw; } };
// straight into a new game, past the title and the lines on black. New Game is the first act (Session 3898); `G.quick('Wanderer', 'old')` begins
// the road before it, which only a save made before then is still on: a check of that road's quests or of the old hall says so
G.quick = (name = 'Wanderer', road) => { G.manual = true; G.testing = true; const b = document.querySelector('.pn-begin'); G.road = road; if (b && G.Panels && G.Panels.current === 'title') b.click(); else G.emit('newGame', name); G.road = undefined; G.run(4, 1 / 30); document.querySelector('.intro')?.click(); G.run(300, 1 / 30); return G.errs; };
// a plain fighter for testing a foe: closes, strikes, rolls away from what it sees coming. Returns what happened.
G.bot = (id, secs = 60, skill = 0.7, seed0 = 7 /* a fight measured many times is given a seed each time (Session 3643) */) => {
  const p = G.player, f = G.foes.find((x) => x.id === id), out = { hits: 0, rolls: 0, t: 0 }; if (!f) return 'no foe';
  let hp0 = p.hp, cool = 0, seed = seed0; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const drew = G.noDraw; G.noDraw = true;   /* (left as it was found: the fight used to end with drawing on, and every step of the smoke suite after its fight in the hall was then a frame; Session 3500) */
  for (let i = 0; i < secs * 60 && !p.dead && !f.dead; i++) {
    const d = Math.hypot(f.pos.x - p.pos.x, f.pos.z - p.pos.z); G.cam.yaw = Math.atan2(-(f.pos.x - p.pos.x), -(f.pos.z - p.pos.z));
    cool -= 1 / 60; let fwd = false, back = false;
    const a = f.act, due = a && a.def.hit ? a.def.hit[0] / (a.rate || 1) - a.t : 9;
    if (a && due < 0.16 && due > 0 && d < 5 && cool <= 0 && p.mode === 'move') { if (rnd() < skill) { back = true; Input.sim('back', true); G.tap('dodge'); out.rolls++; } cool = 0.5; }
    else if (d > 2.0) fwd = true; else if (!a && p.mode === 'move' && !p.act && p.stam > 25) G.tap('attack');
    Input.sim('forward', fwd); if (!back) Input.sim('back', false);
    G.step(1 / 60); out.t = i / 60;
  }
  Input.sim('forward', false); Input.sim('back', false); G.noDraw = drew;
  return { ...out, t: +out.t.toFixed(1), pHp: Math.round(p.hp), lost: Math.round(hp0 - p.hp), foeHp: Math.round(f.hp), foeDead: f.dead, pDead: p.dead, flasks: p.flasks };
};

// index.html?curve (?curve=3 for three times the speed): the fighter that measures the levelling curve plays the vale's fights
// before you, a line for each stop (curve.js, backlog 1.3; `node tools/curve.mjs` is the same run with nothing drawn). It
// keeps save rows of its own. &strikes=, &roll=, &guard=, &sprint= and &seed= change the fighter. The file is fetched only when asked.
const query = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
if (query.has('curve')) {
  const o = { watch: Number(query.get('curve')) || 1 };
  for (const k of ['strikes', 'roll', 'guard', 'sprint', 'seed']) if (query.has(k)) o[k] = Number(query.get(k));
  if (query.has('way')) o.way = query.get('way');
  import('./curve.js').then((m) => m.watch(o)).catch((e) => console.error('curve', e));
}
// index.html?jump=bridge&lock=3: the lock's own game (ui/lock.js) laid over wherever the link puts you, at that tier (1
// to 4) with nine picks, until something in the vale is locked. When one ends another comes, a new lock each time; put
// down with Esc, it stays down.
if (query.has('lock')) {
  const tier = Number(query.get('lock')) || 1; let n = 0;
  const next = () => { const w = setInterval(() => {
    if (!G.started || !G.Panels || G.Panels.current || G.talking || G.cinematic || (G.player && G.player.dead)) return;
    clearInterval(w); G.pick(tier, 9, 'link:' + n++).then((r) => { if (r.opened || r.broke >= 9) next(); });
  }, 500); };
  next();
}
/* every chest there is so far, and how far one may walk straight out from its front before a wall or an edge: metres from
   its front, 4 at most (Session 3583; his note, 25 Dec 2026: "some of the chests do not face the player and instead face a wall").
   A region's are made as it is loaded and a room's as it is entered; those out of doors in another region are left out, for their land is not there to ask. The `jumps` suite asks a metre and a half of each */
G.chestRoom = () => (G.chests || []).filter((c) => !G.Zones[c.zone].open || c.zone === G.region).map(({ def: d, zone, group }) => {
  const Z = G.Zones[zone], k = d.small ? 0.66 : 1, sx = -Math.sin(d.yaw), sz = -Math.cos(d.yaw); let feet = group.position.y, s = 0.75 * k;
  for (; s < 4; s += 0.1) {
    const x = d.x + sx * s, z = d.z + sz * s, g = Z.groundAt(x, z, feet + 0.1);
    if (g > feet + 0.6 || (g < feet - 0.9 && s > 0.8) || !Z.clearAt(x, z, g, 1, null, 0.3)) break; feet = g;
  }
  return { id: d.id, zone, room: +(s - 0.36 * k).toFixed(1) };
});
