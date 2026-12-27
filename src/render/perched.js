/* Birds that sit, and what they do when somebody comes (his note, 27 Dec 2026: "the gulls should scatter as you
   approach/land"; Session 3795). ONE RULE for every flock that sits, whatever it is and wherever:
     sit      each on its own perch, its head turning (and pecking and stepping about, where the row says `feed`)
     lift     when somebody comes within `near` of any one of them, the nearest go first and the rest with them; they cry
     wheel    about the place, over the head of whoever it was, for `out` seconds
     settle   each to its own perch again, one after another, unless somebody stands too near that perch: then it wheels on
   Whoever crouches comes to half as near. Drawn only: nothing here is solid, hunted or saved.
   A place says where its birds sit in one call as it is built and does nothing more:
     perch({ region, id, kind, at: [[x, y, z, yaw], …], … })
   A fifth number in a perch is how far about it that one walks and pecks (else `feed`). `when()` false puts the flock away.
   `region` is the region outdoors it stands in, `kind` a row of BIRDS; a row's own numbers may be given over.
   (The woodpigeons and the grouse that feed on open ground are render/wildlife.js's, which put up already) */
import { G, say } from '../game/ctx.js';
import { rng, lerp, smooth, clamp, damp, dampAngle } from '../core/util.js';
import { Fowl, pigeonGeo } from './fowl.js';

const WHITE = 0xf1f0ea, GREY = 0xb6bdc4, INK = 0x17171c;
/* near: how close one may come; r, up: how wide and how high they wheel; v: how fast; beat: wingbeats a second;
   out: how long they stay up; far: how far off they are drawn; cry: what is heard as they go up */
export const BIRDS = {
  gull: { size: 1.42, near: 13, r: 15, up: 9, v: 9.5, beat: 3.1, out: [22, 34], far: 260, cry: 'gull', feet: 0.045, look: { grey: WHITE, blue: WHITE, pink: WHITE, green: WHITE, dark: 0x2c2f34, tip: INK, band: WHITE, back: GREY, bar: GREY, bill: 0xe0a52c, eye: 0x2a2620, foot: 0xd98a6a, long: 1.4, span: 0.54, chord: 0.17 } },
  rook: { size: 1.4, near: 9, r: 13, up: 8, v: 8.5, beat: 3.4, out: [18, 28], far: 200, cry: 'crow_caw', feet: 0.045, look: { grey: 0x1c1c23, blue: 0x15151b, pink: 0x1a1a20, white: 0x1c1c23, green: 0x20222c, dark: INK, bill: 0x6e6a66, eye: 0x3a3a40, foot: 0x222026, long: 1.7, span: 0.46, chord: 0.2 } },
  dove: { size: 1.05, near: 4.2, r: 8, up: 6, v: 7.5, beat: 5.5, out: [9, 15], far: 120, cry: 'pigeon_clap', feet: 0.045, look: { grey: 0xdedbd2, blue: 0xc3c6cc, pink: 0xd9d2cc, green: 0x9aa79c, white: 0xe9e7e0, dark: 0x8d8f94, bill: 0x4a4038 } },
};
const FLOCKS = [], _p = new THREE.Vector3();
export const flocksOf = (region) => FLOCKS.filter((f) => f.region === region);

export function perch(row) {
  const was = FLOCKS.findIndex((f) => f.id === row.id); if (was >= 0) { const f = FLOCKS[was]; if (f.fowl) f.fowl.mesh.removeFromParent(); FLOCKS.splice(was, 1); }
  const K = { ...BIRDS[row.kind], ...row }, R = rng('perched:' + row.id), n = K.at.length, c = [0, 0, 0]; for (const a of K.at) for (let i = 0; i < 3; i++) c[i] += a[i] / n;
  const f = { ...K, R, c, reach: Math.max(...K.at.map((a) => Math.hypot(a[0] - c[0], a[2] - c[2]))), top: Math.max(...K.at.map((a) => a[1])), up_: false, fowl: null };
  f.birds = K.at.map(([x, y, z, yaw = 0, feed = K.feed || 0], i) => ({ i, feed, hx: x, hy: y, hz: z, x, y, z, yaw, hyaw: yaw, mode: 'sit', t: 0, wait: 0, vx: 0, vy: 0, vz: 0, spread: 0, roll: 0, ph: R() * 6.28, a: R() * 6.28, k: R.range(0.75, 1.2), dir: i % 3 ? 1 : -1, tx: x, tz: z, next: R() * 3, peck: 0 }));
  FLOCKS.push(f); return f;
}

const o = { alt: 0, tuck: 0, step: 0, stride: 0, turn: 0, roll: 0 };
const send = (f, b, wait) => { b.mode = 'up'; b.wait = wait; b.t = 0; b.stay = f.R.range(f.out[0], f.out[1]); };
function sit(f, b, dt, t) {
  let peck = 0; o.tuck = 0; o.step = 0; o.stride = 0; o.roll = 0; o.turn = Math.sin(t * 0.7 + b.ph) * 0.5 + Math.sin(t * 0.31 + b.ph * 2) * 0.35;
  if (b.feed) {   /* on the ground, among crumbs: a few steps, a stop, a peck */
    if ((b.next -= dt) <= 0) { b.next = f.R.range(1.2, 4); const a = f.R() * 6.28, r = f.R() * b.feed; b.tx = b.hx + Math.cos(a) * r; b.tz = b.hz + Math.sin(a) * r; }
    const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz);
    if (d > 0.05) { const s = Math.min(d, 0.4 * dt); b.x += dx / d * s; b.z += dz / d * s; b.yaw = dampAngle(b.yaw, Math.atan2(-dx, -dz), 8, dt); b.gait = (b.gait || 0) + dt * 13; o.step = b.gait; o.stride = 0.45; o.turn = 0; }
    else peck = Math.max(0, Math.sin(t * 7 + b.ph)) * (Math.sin(t * 0.9 + b.ph * 2) > -0.2 ? 0.8 : 0);
  }
  f.fowl.set(b.i, b.x, b.y - f.feet, b.z, b.yaw, -peck, f.size, 0, b.spread = damp(b.spread, 0, 9, dt), o);
}
/* on the wing: it steers for a point that goes round over the place, and beats harder the more it climbs */
function fly(f, b, dt, tx, ty, tz, v, t) {
  const dx = tx - b.x, dy = ty - b.y, dz = tz - b.z, d = Math.hypot(dx, dy, dz) || 1, ease = clamp(d / 3, 0.25, 1) * v / d, k = b.t < 1.2 ? 5 : 2.2;
  b.vx = damp(b.vx, dx * ease, k, dt); b.vy = damp(b.vy, dy * ease, k, dt); b.vz = damp(b.vz, dz * ease, k, dt); b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  const h = Math.hypot(b.vx, b.vz), yaw = h > 0.4 ? Math.atan2(-b.vx, -b.vz) : b.yaw, was = b.yaw; b.yaw = dampAngle(b.yaw, yaw, 7, dt); const turn = Math.atan2(Math.sin(b.yaw - was), Math.cos(b.yaw - was)) / Math.max(dt, 1e-3);
  b.roll = damp(b.roll, clamp(turn * 0.45, -0.8, 0.8), 4, dt); b.spread = damp(b.spread, 1, 14, dt);
  const work = clamp(0.35 + b.vy * 0.16 + (b.t < 1.6 ? 0.7 : 0), 0.12, 1.1), glide = Math.sin(t * 0.8 + b.ph) > 0.25 && work < 0.5 ? 0.1 : 1; b.work = damp(b.work ?? 1, work * glide, 4, dt);
  b.beat = (b.beat || 0) + dt * f.beat * 6.283 * (b.t < 1.6 ? 1.5 : 1); o.tuck = b.spread; o.step = o.stride = o.turn = 0; o.roll = b.roll;
  f.fowl.set(b.i, b.x, b.y, b.z, b.yaw, clamp(b.vy * 0.06, -0.35, 0.7), f.size, Math.sin(b.beat) * b.work + 0.12, b.spread, o);
}
/* asked each frame by the region's life (render/life.js), which does not import this: only the Coast has such birds so far, and a start does not wait for its files */
G.perched = tickPerched;
function tickPerched(dt, camera, p, zone, open) {
  if (!FLOCKS.length || !(dt > 0)) return; const e = camera.position, t = G.t || 0;
  for (const f of FLOCKS) {
    const on = open && zone === f.region && (!f.when || f.when()), far = on ? Math.hypot(f.c[0] - e.x, f.c[1] - e.y, f.c[2] - e.z) - f.reach : 1e9;
    if (far > f.far) { if (f.fowl) f.fowl.mesh.visible = false; if (f.up_) { f.up_ = false; for (const b of f.birds) { b.mode = 'sit'; b.x = b.hx; b.y = b.hy; b.z = b.hz; b.yaw = b.hyaw; b.spread = b.vx = b.vy = b.vz = 0; } } continue; }
    if (!f.fowl) { f.fowl = new Fowl(G.scene, pigeonGeo(f.look), f.birds.length, 'perched:' + f.id); f.fowl.mesh.castShadow = true; }
    const who = p && !p.dead ? p.pos : null, near = f.near * (p && p.sneak ? 0.5 : 1); let scare = null, best = 1e9;
    if (who) for (const b of f.birds) { if (b.mode === 'up') continue; const on = b.mode === 'sit' /* one on its way down minds who is by its perch, not who it passes */, d = Math.hypot((on ? b.x : b.hx) - who.x, ((on ? b.y : b.hy) - who.y) * 0.8, (on ? b.z : b.hz) - who.z); if (d < near && d < best) { best = d; scare = b; } }
    if (scare) {
      /* the one that saw it goes, and all that sit go with it: the farther off, the later */
      let loud = 0; for (const b of f.birds) if (b.mode !== 'up') { const d = Math.hypot(b.x - scare.x, b.y - scare.y, b.z - scare.z); if (b.mode === 'sit') { send(f, b, d / 26 + f.R.range(0, 0.3)); b.cry = loud++ < 5; } else if (b === scare) send(f, b, 0); }
    }
    f.up_ = false;
    for (const b of f.birds) {
      if (b.mode === 'sit') { sit(f, b, dt, t); continue; }
      f.up_ = true; if ((b.wait -= dt) > 0) { sit(f, b, dt, t); continue; }
      if (b.t === 0) { if (b.cry) say(f.cry, _p.set(b.x, b.y + 0.5, b.z), f.R.range(0.7, 1.1)); if (b.cry) say('pigeon_clap', _p.set(b.x, b.y, b.z), 0.4); b.cry = false; b.vx = b.vz = 0; b.vy = 3; if (who) b.a = Math.atan2(b.z - who.z, b.x - who.x); }
      b.t += dt;
      if (b.mode === 'up') {
        b.a += b.dir * f.v * b.k / f.r / 1.25 * dt; const r = f.reach * 0.6 + f.r * b.k, h = f.top + f.up * b.k + Math.sin(t * 0.4 + b.ph) * 2, out = smooth(0, 1.4, b.t);
        fly(f, b, dt, lerp(b.x + Math.cos(b.a) * 4, f.c[0] + Math.cos(b.a) * r, out), lerp(b.y + 5, h, out), lerp(b.z + Math.sin(b.a) * 4, f.c[2] + Math.sin(b.a) * r, out), f.v, t);
        if (f.R() < dt * 0.05) say(f.cry === 'pigeon_clap' ? 'pigeon_coo' : f.cry, _p.set(b.x, b.y, b.z), 0.6);
        if (b.t > b.stay) { if (who && Math.hypot(b.hx - who.x, b.hy - who.y, b.hz - who.z) < f.near * 1.25) b.stay += 4; else { b.mode = 'down'; b.t = 2; } }
      } else {
        /* down to its own perch: to a point over it first, then onto it with its wings working, and shut them */
        const d = Math.hypot(b.hx - b.x, b.hz - b.z), dy = b.hy - b.y;
        if (d < 0.35 && Math.abs(dy) < 0.35) { b.mode = 'sit'; b.x = b.hx; b.z = b.hz; b.y = b.hy; b.roll = 0; b.vx = b.vy = b.vz = 0; b.tx = b.x; b.tz = b.z; sit(f, b, dt, t); continue; }
        fly(f, b, dt, b.hx, b.hy + clamp(d * 0.35, 0, 5), b.hz, lerp(2.2, f.v * 0.8, smooth(1, 14, d)), t);
        /* the last few metres it is drawn in, so that none goes round and round its own perch */
        if (d < 4 && Math.abs(dy) < 4) { b.x = damp(b.x, b.hx, 1.9, dt); b.y = damp(b.y, b.hy, 1.9, dt); b.z = damp(b.z, b.hz, 1.9, dt); }
      }
    }
    f.fowl.done(true);
  }
}
