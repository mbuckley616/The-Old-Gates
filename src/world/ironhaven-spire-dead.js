/* global THREE */
/* The drowned dead of the spire in Ironhaven's lake (Session 3809; the place is `ironhaven-spire.js`).
   They are not enemies: nothing here is in `G.foes`, has health, or can be struck. They are what is in the water.
   THE CLIMB. The first come up when you pass the first floor, and more with every floor after it, round the foot, heads and hands out
   of the water, looking up. They cannot climb. All `N` of them are there when you stand at the stone, and that is what it waited for.
   THE WATER. Go into it among them and they come, a little faster than an easy stroke and slower than a hard one, and take hold
   (`HANDS`). Under the tower's walls they never take the last fifth of you: a fall costs you the climb, not the game. Out in the open they can.
   THE RUN, from the stone until you are ashore. Two sorts, every body is used again and again: those BESIDE AND BEHIND, which
   break the water just out of reach on either hand and where you have just been; and those AHEAD, each a ring on the water for `RUN.warn` seconds before it is
   there, never in a wall: there is always a way between. One that has you takes a little and most of your pace. They leave you a tenth.
   The stone's gift feeds the ice until you are ashore, and a fall onto it does no harm.
   ASHORE they sink, and the world remembers it (`spire:quiet`): they do not come again. Every number is a first guess.
   Which of them comes up where is cosmetic but for those ahead, and it is rolled from a stream of its own (`R`) */
import { G, say } from '../game/ctx.js';
import { flag, setFlag } from '../game/state.js';
import { theirs } from '../game/challenge.js';
import { hasMove } from '../game/earned.js';
import { rng, clamp, damp, dampAngle, lerp, smooth } from '../core/util.js';
import { buildDead, FAR } from '../actors/dead.js';
import { Zones } from './collide.js';
import { H, tideAt, lakeD } from './ironhaven.js';

export const N = 26, HANDS = { reach: 1.35, every: 0.95, harm: 0.09, swim: 3.0, wall: 16, near: 0.2 }, RUN = { warn: 0.95, ahead: [15, 21], wide: 5.5, every: 0.42, harm: 0.07, slow: 0.4, leaves: 0.1, grace: 2.2 };
const TAU = Math.PI * 2, _e = new THREE.Euler(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), R = rng('ironhaven:spire:dead');
let P = null, W = null, stone = null, group = null, list = [], peak = 0, had = 0, next = 0, cry = 0, side = 0, ran = 0, mode = 'still';

const water = () => tideAt(G.sky && isFinite(G.sky.hour) ? G.sky.hour : 9);
/* a ring on the water, and what is thrown up */
function ring(x, z, r = 0.8, n = 12) { const s = G.fx && G.fx.soft; if (!s || G.noDraw) return; const y = water() + 0.05; for (let i = 0; i < n; i++) { const a = (i + Math.random()) / n * TAU, v = r * 1.5; s.emit(x + Math.cos(a) * 0.2, y, z + Math.sin(a) * 0.2, Math.cos(a) * v, 0, Math.sin(a) * v, 0.9, 0.05, 0.8, 0.86, 0.88, 0.4, 0, 1.6, 0.06); } }
function spray(x, z, n = 10, up = 3) { const s = G.fx && G.fx.soft; if (!s || G.noDraw) return; const y = water(); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 0.4 + Math.random() * 1.2; s.emit(x + Math.cos(a) * 0.3, y, z + Math.sin(a) * 0.3, Math.cos(a) * v, up * (0.4 + Math.random() * 0.6), Math.sin(a) * v, 0.6 + Math.random() * 0.4, 0.09, 0.82, 0.88, 0.9, 0.5, 9, 0.6, 0.1); } }

/* where each waits, round the foot: not on the fallen stones, nor in the bridge's pier */
function homeOf(i) {
  for (let k = 0; k < 20; k++) { const a = i * 2.39996 + k * 0.31, r = 9.6 + ((i * 7) % 11) * 0.62 + k * 0.1, u = Math.cos(a) * r, w = Math.sin(a) * r; if (u > 4 && w > -6 && w < 0.4) continue; const c = Math.cos(P.yaw), s = Math.sin(P.yaw), l = W(0, 0, 0); return [l[0] + u * c + w * s, l[2] - u * s + w * c]; }
  return [P.x + 12, P.z];
}
function make(i) {
  const rig = buildDead({ fam: i % 3 === 2 ? 'grave' : 'gate', n: (i * 3 + (i >> 2)) % 4 }), h = homeOf(i); rig.mesh.castShadow = rig.farMesh.castShadow = false; rig.root.visible = false; group.add(rig.root);
  rig.mesh.material.userData.tint.value.setRGB(0.78, 0.98, 0.93);   /* long in the lake */
  return { i, rig, x: h[0], z: h[1], home: h, y: 0, up: 0, want: 0, pace: 1, wait: 0, yaw: R() * TAU, ph: R() * 20, k: 0.7 + R() * 0.6, low: R() * 0.32, ahead: false, flank: false, stay: 0, laid: 0, far: null };
}
const turn = (b, x, y, z) => b.quaternion.setFromEuler(_e.set(x, y, z));
/* the look of one: treading water, its head thrown back at whoever is over it, its arms up out of it */
function pose(b, dt, p, mad) {
  const B = b.rig.bones, t = (b.ph += dt * (mad ? 1.9 : 1) * b.k), dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz), y = b.y + 1.5, el = clamp(Math.atan2(p.y + 1.2 - y, Math.max(0.6, d)), -0.2, 1.25);
  b.yaw = dampAngle(b.yaw, Math.atan2(-dx, -dz), 3.5, dt);
  const high = clamp(0.55 + el * 0.4, 0.4, 1), reach = mad ? 0.5 : 0.24, a = Math.sin(t * 1.7), c = Math.sin(t * 1.3 + 2);
  turn(B.hips, -0.12 + 0.05 * a, 0.12 * c, 0.05 * a); turn(B.spine, -0.1 * el + 0.06 * c, 0, 0.05 * c); turn(B.chest, 0.12 * el, 0.14 * a, 0);
  turn(B.neck, 0.35 * el, 0, 0.1 * c); turn(B.head, 0.5 * el + 0.06 * a, 0.1 * c, 0.16 * Math.sin(t * 0.6)); turn(b.rig.more.jaw, -0.3 - 0.2 * Math.max(0, a), 0, 0);
  /* the one arm and the other, never together: one claws higher as the other falls back */
  for (const [s, k] of [['R', a], ['L', -a]]) { const sd = s === 'R' ? 1 : -1; turn(B['arm' + s], 1.35 + high * 1.25 + reach * k, 0, sd * (0.22 + 0.12 * c)); turn(B['fore' + s], 0.35 - 0.3 * k, 0, 0); turn(B['hand' + s], -0.35 - 0.3 * k, 0, 0); }
  for (const s of ['R', 'L']) { turn(B['thigh' + s], 0.2 + 0.3 * (s === 'R' ? a : -a), 0, 0); turn(B['shin' + s], -0.5, 0, 0); }
}
function place(b, y, dt) {
  const r = b.rig.root, on = b.up > 0.01; r.visible = on; if (!on) return; b.y = lerp(y - 3.3, y - 1.18 - b.low + (mode === 'run' ? 0.42 : 0) + 0.06 * Math.sin(b.ph * 1.1), smooth(0, 1, b.up)); r.position.set(b.x, b.y, b.z); r.rotation.y = b.yaw;
  G.cam.c.getWorldPosition(_w); const off = _w.distanceTo(r.position); if (off < 30 && Math.random() < dt * 7) ring(b.x, b.z, 0.32, 5);   /* the water broken round it */
  const far = off > FAR + (b.far ? -1.5 : 1.5); if (far !== b.far) { b.far = far; b.rig.farMesh.visible = far; b.rig.mesh.visible = !far; }
}
/* a hand on you: a little of your health, and never more than it may */
function grip(p, share, leaves, b) {
  const floor = p.hpMax * leaves, h = Math.min(p.hp - floor, p.hpMax * share * theirs()); had = G.t; spray(b.x, b.z, 12, 3.4); say('undead_groan', p.pos, 0.8); say('hurt', p.pos, 0.6); G.cam?.shake(0.3); if (h <= 0) return;
  p.hp -= h; p.flash = 1; G.emit('playerHurt'); if (p.hp <= 0) p.onDie(null, 0, 0);
}
const surface = (b, x, z, wait, pace, ahead) => { b.x = x; b.z = z; b.up = 0; b.want = 1; b.wait = wait; b.pace = pace; b.ahead = ahead; b.laid = G.t; if (wait > 0.4) { ring(x, z, 0.9); } };

export const Spire = {
  get list() { return list; }, get mode() { return mode; }, get peak() { return peak; }, get up() { let n = 0; for (const b of list) if (b.up > 0.6) n++; return n; },
  lay(g, spire, frame, st) { P = spire; W = frame; stone = st; group = new THREE.Group(); group.name = 'ironhaven:spire:dead'; g.add(group); G.Spire = this; G.on('started', () => this.still()); },
  still() { for (const b of list) { b.up = b.want = 0; b.rig.root.visible = false; b.x = b.home[0]; b.z = b.home[1]; b.ahead = false; b.wait = 0; } peak = 0; mode = 'still'; ran = 0; this.rope?.(); },
  gathered() { return flag('spire:quiet') || (peak >= 1 && this.up >= N * 0.7); },
  woke() { mode = 'woken'; ran = 0; for (const b of list) { b.k *= 1.2; } say('undead_groan', G.player.pos, 1); },
  update(dt) {
    const p = G.player; if (!(dt > 0) || !p || !P || G.zone !== 'ironhaven') return; const dx = p.pos.x - P.x, dz = p.pos.z - P.z, d = Math.hypot(dx, dz);
    if (d > (mode === 'run' || mode === 'ashore' ? 900 : 330)) {   /* (the long way down the lake is a run of 400 m) */ if (mode !== 'still') this.still(); return; }
    const y = water(), quiet = !!flag('spire:quiet'), owned = hasMove('uisce', 'sprint'), swims = p.wet > 0.7 && !p.icy;
    if (quiet) { this.sinkAll(dt, y, p); return; }
    /* how many there should be: by the highest you have been, for as long as you are about the place */
    if (d < 16 && p.pos.y > P.first) peak = Math.max(peak, clamp((p.pos.y - P.first) / (P.top[1] - 3 - P.first), 0.05, 1)); if (flag('spire:up') || (owned && d < 40)) peak = 1;
    if (!owned && d > 60) { peak = 0; }
    if (peak <= 0) { if (mode !== 'still') { this.sinkAll(dt, y, p); if (!this.up) mode = 'still'; } return; }
    if (mode === 'still') mode = 'gather';
    const n = Math.max(2, Math.ceil(peak * N)); if (list.length < n) list.push(make(list.length));   /* (one a step: a body is a skeleton and a material) */
    /* away over the water with what the stone gave: the run, until you are ashore */
    const out = owned && (p.icy || swims || (!p.grounded && d > 9)) && d > 8 && p.pos.y < y + 14; if (out && mode !== 'run') { mode = 'run'; ran = 0; next = 0; }
    if (mode === 'run') { this.run(dt, y, p, d); return; }
    for (const b of list) {
      const w = b.i < n; if (w && !b.want) { b.want = 1; b.pace = 0.5 + R() * 0.3; b.wait = R() * 1.6; ring(b.x, b.z, 0.8); }
      if (b.wait > 0) { b.wait -= dt; continue; } const was = b.up; b.up = clamp(b.up + dt * (b.want ? b.pace : -0.6), 0, 1); if (was < 0.35 && b.up >= 0.35) { spray(b.x, b.z, 8, 2.2); say('step_water', _v.set(b.x, y, b.z), 0.5); }
      /* swum among, they come; else each goes back to where it waits */
      let gx = b.home[0], gz = b.home[1], v = 0.8; if (swims && d < 60) { const a = b.i * 2.39996, r = 0.9; gx = p.pos.x + Math.cos(a) * r; gz = p.pos.z + Math.sin(a) * r; v = HANDS.swim * (0.8 + 0.2 * b.k); }
      const ex = gx - b.x, ez = gz - b.z, e = Math.hypot(ex, ez); if (e > 0.15) { const m = Math.min(e, v * dt), nx = b.x + ex / e * m, nz = b.z + ez / e * m; if (!Zones.ironhaven.blocked(nx, y, nz, 0.35) && Zones.ironhaven.groundAt(nx, nz, y) < y - 1.4) { b.x = nx; b.z = nz; } }
      if (swims && b.up > 0.6 && G.t - had > HANDS.every && Math.hypot(p.pos.x - b.x, p.pos.z - b.z) < HANDS.reach) grip(p, HANDS.harm, d < HANDS.wall ? HANDS.near : 0, b);
      pose(b, dt, p.pos, mode === 'woken' || swims); place(b, y, dt);
      if (Math.random() < dt * 0.12) ring(b.x, b.z, 0.5, 6);
    }
    cry -= dt; if (cry <= 0 && this.up) { cry = 2.2 + Math.random() * 5 / (0.4 + peak); const b = list[Math.floor(Math.random() * list.length)]; say('undead_groan', _v.set(b.x, y, b.z), 0.55 * (0.5 + peak / 2)); }
  },
  run(dt, y, p, d) {
    ran += dt; const sp = Math.hypot(p.vel.x, p.vel.z), fx = sp > 1 ? p.vel.x / sp : p.fx, fz = sp > 1 ? p.vel.z / sp : p.fz, low = p.pos.y < y + 1.6;
    if (p.icy) p.mp = p.mpMax; if (!p.grounded && d > 6) p.softFall = true;
    const shore = lakeD(p.pos.x, p.pos.z); if (shore > -9 || (p.grounded && !p.icy && p.pos.y > y - 0.6 && d > 45)) { setFlag('spire:quiet'); setFlag('spire:up', false); mode = 'ashore'; for (const b of list) { b.want = 0; b.ahead = false; b.wait = R() * 1.6; } say('undead_groan', _v.set(p.pos.x - fx * 14, y, p.pos.z - fz * 14), 0.7); G.emit('save'); return; }
    if (list.length < N) list.push(make(list.length));
    const swims = p.wet > 0.7 && !p.icy; next -= dt; side -= dt;
    for (const b of list) {
      const ox = b.x - p.pos.x, oz = b.z - p.pos.z, along = ox * fx + oz * fz, off = Math.hypot(ox, oz);
      if (low && b.up < 0.05 && b.wait <= 0 || (low && (off > 30 || ((b.ahead || b.flank) && along < -7)) && b.wait <= 0)) {   /* used again: ahead of you, or in your wake */
        const sort = b.i % 5, put = (f, s) => [p.pos.x + fx * f - fz * s, p.pos.z + fz * f + fx * s];
        if (sort < 2) { if (sp > 5 && next <= 0 && shore < -24) { const f = lerp(...RUN.ahead, R()), s = R() < 0.4 ? R.range(-1.4, 1.4) : R.range(-RUN.wide, RUN.wide), [x, z] = put(f, s); if (lakeD(x, z) < -16) { next = RUN.every; surface(b, x, z, RUN.warn, 4.5, true); continue; } } }
        else if (sort < 4) { if (sp > 5 && side <= 0 && shore < -16) { side = 0.16; const f = 7 + sp * 0.55 + R() * 8, s = (R() < 0.5 ? -1 : 1) * (2.7 + R() * R() * 6), [x, z] = put(f, s); if (lakeD(x, z) < -9) { surface(b, x, z, 0.12 + R() * 0.3, 5, false); b.stay = 9; b.flank = true; continue; } } }
        else { const back = lerp(1.6, 3.6, clamp(sp / 12, 0, 1)) + R() * 4, [x, z] = put(-back, R.range(-1, 1) * (1.2 + back * 0.5)); surface(b, x, z, R() * 0.3, 5.5, false); b.stay = 0.8 + R() * 0.8; b.flank = false; continue; }
      }
      if (b.wait > 0) { const w = b.wait; b.wait -= dt; if (b.ahead && Math.floor(w * 4) !== Math.floor(b.wait * 4)) ring(b.x, b.z, 0.55 + (RUN.warn - b.wait) * 0.5, 9); if (b.wait > 0) { b.up = 0; place(b, y, dt); continue; } spray(b.x, b.z, b.ahead ? 26 : 18, 4.6); say('step_water', _v.set(b.x, y, b.z), b.ahead ? 0.9 : 0.6); }
      if (b.want === 1 && !b.ahead && b.up >= 1 && !swims) { b.stay = (b.stay || 0.8) - dt; if (b.stay <= 0) b.want = 0; }
      b.up = clamp(b.up + dt * (b.want ? b.pace : -2.4), 0, 1);
      if ((swims || sp < 4) && low) { const m = Math.min(off, 3.4 * dt); if (off > 0.8) { b.x -= ox / off * m; b.z -= oz / off * m; } }
      else if (!b.ahead && !b.flank && b.up > 0.3) { b.x += fx * 3.2 * dt; b.z += fz * 3.2 * dt; }   /* they throw themselves after you */
      if (b.up > 0.55 && low && off < (b.ahead ? 1.15 : HANDS.reach) && G.t - had > RUN.grace && ran > 1) { grip(p, swims ? HANDS.harm : RUN.harm, swims && d > HANDS.wall ? 0 : RUN.leaves, b); if (!p.dead) { p.vel.x *= RUN.slow; p.vel.z *= RUN.slow; } }
      pose(b, dt, p.pos, true); place(b, y, dt);
    }
    cry -= dt; if (cry <= 0) { cry = 0.7 + Math.random() * 0.8; say('undead_groan', _v.set(p.pos.x - fx * 5, y, p.pos.z - fz * 5), 0.75); }
  },
  /* they go down, each in its own time, looking after you */
  sinkAll(dt, y, p) { for (const b of list) { if (b.up <= 0 && !b.rig.root.visible) continue; b.want = 0; if (b.wait > 0) b.wait -= dt; else { const was = b.up; b.up = Math.max(0, b.up - dt * 0.38); if (was > 0.3 && b.up <= 0.3) ring(b.x, b.z, 0.9); } pose(b, dt, p.pos, false); place(b, y, dt); } },
};
