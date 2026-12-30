/* global THREE */
// Stone's second spell, The Boulders (Session 4100; docs/design/gate-casts.md). Michael, 29 Dec 2026, on #3641: A, "The magic key, F": "You press 3 for stone, as you do now to change spells, and F
// throws. If you have stone's other spell too, pressing 3 again switches between them." It is a row of CASTS (game/gatecast.js, whose head is the contract), in a file of its own, and no gate gives it: it is
// earned at a place (`own`; world/mark-stones-gorge.js), as stone's moves are.
//
//   F once: boulders come up out of the ground and hang by you. F again: one goes where you look, or at the enemy you are locked on to. The last one thrown, the wait begins. What is not thrown in `secs`
//   sinks again. They hang over your head, so they go over a wall you stand behind.
//   WHERE ONE GOES: at what is locked; else at whatever stands within `CONE` of the middle of the screen and can be seen; else where the screen points.
//   A place that wants one thrown at a thing of its own adds a row to `Boulders.marks`: { zone, r, at(out) → true while it is wanted, hit() }. It is aimed at as a body is, and `hit` is called as one bursts at it.
import { G, say, shown } from './ctx.js';
import { Zones } from '../world/collide.js';
import { strike } from './combat.js';
import { bowl, shoved } from '../actors/bowled.js';
import { isBig } from './cold.js';
import { aimPoint, clear, seen } from '../actors/sightline.js';
import { BoulderLooks } from '../fx/boulderfx.js';
import { damp } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _d = new V3(), _q = new V3();
export const HURL = { speed: 28, fall: 14, far: 62, again: 0.34, at: 0.2, most: 5 }, CONE = 0.085;
const HIT = { name: 'boulder', word: true, skill: 'arcana', dmg: 2.6 /* two and a half darts of a staff: each is an eighth of a new character's magicka, and there is a wait after */, post: 3, big: true, stop: 0.07, unblockable: true };
/* the arm that sends one: back, and through */
const THROW = { name: 'boulder_throw', dur: 0.6, noHit: true, left: [-0.3, 1.2, -0.4], keys: [[0, 0.34, 1.3, -0.1, 0.1, 0.8, -0.5, 0, 0, 0], [0.13, 0.4, 1.66, 0.22, 0.2, 0.9, 0.4, 0.35, -0.12, 0.05], [0.24, 0.2, 1.42, -0.62, 0, 0.3, -1, -0.4, 0.2, 0.1], [0.6, 0.3, 1.0, -0.24, -0.18, 0.5, -0.85, 0, 0, 0]] };
const alive = (f) => !f.dead && !f.gone && f.zone === G.zone && f.team === 'foe';
const SEAT = [[-1.15, 2.0], [1.15, 2.0], [0, 2.85], [-1.75, 2.75], [1.75, 2.75]];

export const Boulders = {
  marks: [], flung: [], T: { thrown: 0, burst: 0 },
  /* where the next one goes */
  aim(out) {
    const p = G.player, t = p.target; if (t && alive(t)) return t.centre(out); const o = G.cam.c.position, d = G.cam.c.getWorldDirection(_d); let best = null, k = 1;
    const ask = (q, wide, give) => { const x = q.x - o.x, y = q.y - o.y, z = q.z - o.z, l = Math.hypot(x, y, z) || 1, a = Math.acos(Math.min(1, (x * d.x + y * d.y + z * d.z) / l)); if (l > HURL.far + 8) return; const u = a / (CONE + wide / l); if (u < k && give()) { k = u; best = q.clone(); } };
    for (const f of G.foes) if (alive(f) && !f.k?.prey && shown(f)) ask(f.centre(_q), f.radius, () => seen(p, f));
    for (const m of this.marks) if (m.zone === p.zone && m.at(_q)) { const q = _q.clone(); ask(q, m.r, () => !G.foes.some((f) => alive(f) && f.radius > 0.6 && across(o, q, f))); }
    return best ? out.copy(best) : aimPoint(out);
  },
  hurl(l) {
    const p = G.player, b = l.b.reduce((q, e) => (!q || e.k > q.k + 0.2 || (e.k > q.k - 0.2 && e.y > q.y) ? e : q), null); if (!b || G.t - (l.last ?? -9) < HURL.again) return; l.last = G.t; l.b.splice(l.b.indexOf(b), 1); this.T.thrown++;
    const to = this.aim(new V3()), Z = Zones[p.zone]; b.y = Math.max(b.y, p.pos.y + 2.45); if (!clear(Z, p.pos.x, p.pos.y + 1.6, p.pos.z, b.x, b.y, b.z)) { b.x = p.pos.x; b.z = p.pos.z; b.y = p.pos.y + 1.7; }
    const dx = to.x - b.x, dy = to.y - b.y, dz = to.z - b.z, s = Math.max(0.12, Math.hypot(dx, dy, dz) / HURL.speed); this.flung.push({ i: b.i, s: b.s, x: b.x, y: b.y, z: b.z, vx: dx / s, vy: dy / s + HURL.fall * s / 2, vz: dz / s, t: 0, zone: p.zone, r: l.r, hits: l.hits, down: l.down, n: ++p.swingN });
    if (p.grounded && p.mode === 'move') { p.startMove(THROW); p.mode = 'attack'; p.block = false; p.yaw = Math.atan2(-dx, -dz); } p.armed = true; p.combatT = G.t; say('boulder_throw', p.pos); G.cam?.shake(0.12);
  },
  burst(s) {
    this.T.burst++; const p = G.player; _a.set(s.x, s.y, s.z); BoulderLooks.burst(s); say('boulder_break', _a); const near = Math.hypot(p.pos.x - s.x, p.pos.z - s.z); if (near < 30) G.cam?.shake(0.35 * (1 - near / 30));
    for (const f of [...G.foes]) {
      if (!alive(f)) continue; const dx = f.pos.x - s.x, dz = f.pos.z - s.z, d = Math.hypot(dx, dz); if (d > s.r + f.radius || s.y < f.pos.y - s.r || s.y > f.pos.y + f.height + s.r) continue; const l = Math.hypot(s.vx, s.vz) || 1, kx = s.on === f || d < 0.4 ? s.vx / l : dx / d, kz = s.on === f || d < 0.4 ? s.vz / l : dz / d;
      if (strike(p, f, HIT, { n: s.n, charge: s.hits * (s.on === f ? 1 : 0.6) }, f.centre(new V3()), f.pos.x - kx, f.pos.z - kz) !== 'hit' || f.dead) continue;
      if (s.down && bowl(f, kx * 4, 4.5, kz * 4, 1.1)) continue; if (isBig(f)) { if (!f.boss && f.mode !== 'stagger') f.onStagger?.(1.1); } else shoved(f, kx, kz, 8);
    }
    for (const m of this.marks) if (m.zone === s.zone && m.at(_q) && _q.distanceTo(_a) < m.r + 1.2) m.hit(s);
    G.emit('boulder', s);
  },
  /* those in the air, whatever has become of the spell that sent them */
  update(dt) {
    if (dt > 0) for (const s of [...this.flung]) {
      const Z = Zones[s.zone]; if (s.zone !== G.zone) { this.flung.splice(this.flung.indexOf(s), 1); continue; } const n = Math.max(1, Math.ceil(Math.hypot(s.vx, s.vy, s.vz) * dt / 0.3)), h = dt / n; s.t += dt; let done = s.t > 5;
      for (let i = 0; i < n && !done; i++) {
        s.vy -= HURL.fall * h; s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h;
        for (const f of G.foes) if (alive(f) && (f.within ? f.within(s.x, s.y, s.z, 0.35) : Math.hypot(f.pos.x - s.x, f.pos.z - s.z) < f.radius + 0.4 && s.y > f.pos.y - 0.2 && s.y < f.pos.y + f.height + 0.35)) { s.on = f; done = true; break; }
        if (!done && (s.y < Z.groundAt(s.x, s.z, s.y + 0.4) + 0.2 || (s.t > 0.06 && Z.blocked(s.x, s.y, s.z, 0.25)))) done = true; if (!done) for (const m of this.marks) if (m.zone === s.zone && m.at(_q) && _q.distanceTo(_b.set(s.x, s.y, s.z)) < m.r) done = true;
      }
      if (done) { this.flung.splice(this.flung.indexOf(s), 1); this.burst(s); }
    }
    BoulderLooks.draw(live, this.flung, dt);
  },
  clear() { this.flung.length = 0; live = null; BoulderLooks.clear(); },
};
/* a body on the line from the eye to a mark, before it */
const across = (o, q, f) => { const x = q.x - o.x, z = q.z - o.z, l2 = x * x + z * z || 1, u = ((f.pos.x - o.x) * x + (f.pos.z - o.z) * z) / l2; if (u < 0 || u > 1) return false; const y = o.y + (q.y - o.y) * u; return Math.hypot(o.x + x * u - f.pos.x, o.z + z * u - f.pos.z) < f.radius && y < f.pos.y + f.height && y > f.pos.y; };
let live = null;

export const BOULDERS = {
  school: 'cloch', own: true, name: 'The Boulders', gloss: 'bolláin', line: 'Boulders come up and hang beside you. Press the key again to throw each one.', cost: 25, wait: 14, secs: 15, r: 1.8 /* how far it reaches as it bursts */, n: 2, hits: 1, down: false, look: true /* (drawn by itself: fx/boulderfx.js) */,
  steps: [
    [25, { n: 3 }, 'Three come up.'],
    [50, { r: 2.6, hits: 1.25, down: true }, 'They are heavier, burst wider, and knock down whoever they hit.', 'Whoever is hit is knocked down. A troll or a bear only reels.'],
    [75, { n: 4, wait: 10 }, 'Four come up. A shorter wait.'],
    [100, { n: 5, secs: 20, r: 3.2, hits: 1.5 }, 'Five come up, heavier again.'],
  ],
  ways: { mend: '', take: '' },
  facts: (q) => `${['', 'One', 'Two', 'Three', 'Four', 'Five'][q.n]} at a time. They hang by you for ${q.secs} seconds, and fly as far as ${HURL.far} metres. Then a wait of ${q.wait}.`,
  /* the free hand low, and up: they come with it */
  move: { dur: 0.95, fire: 0.36, noHit: true, left: [-0.5, 1.7, -0.3], keys: [[0, 0.3, 1.0, -0.24, 0, 0.2, -1, 0, 0, 0], [0.24, 0.36, 0.7, -0.24, 0.1, 0.3, -0.95, 0, 0.4, 0.4], [0.44, 0.5, 1.6, -0.3, 0.2, 0.95, -0.2, 0, -0.06, 0.05], [0.7, 0.5, 1.62, -0.3, 0.2, 0.95, -0.2, 0, -0.06, 0.03], [0.95, 0.3, 1.0, -0.24, -0.18, 0.5, -0.85, 0, 0, 0]] },
  press: (l) => 'again to throw one (' + l.b.length + ')',
  begin(l) { live = l; const p = G.player; l.b = Array.from({ length: l.n }, (_, i) => { const x = p.pos.x + Math.cos(p.yaw) * SEAT[i][0] * 1.1, z = p.pos.z - Math.sin(p.yaw) * SEAT[i][0] * 1.1; return { i, s: SEAT[i], t: -0.1 * i, k: 0, x, y: p.pos.y - 0.7, z }; }); say('boulder_rise', p.pos); G.cam?.shake(0.25); BoulderLooks.begin(l, p.pos); },
  tick(l, dt) {
    const p = G.player, c = Math.cos(p.yaw), n = Math.sin(p.yaw); for (const b of l.b) { b.t += dt; if (b.t < 0) continue; const [s, h] = b.s; b.k = damp(b.k, 1, 7, dt); b.x = damp(b.x, p.pos.x + c * s - p.fx * 0.3, 11, dt); b.z = damp(b.z, p.pos.z - n * s - p.fz * 0.3, 11, dt); b.y = damp(b.y, p.pos.y + h + Math.sin(b.t * 1.7 + b.i * 2) * 0.09, 6.5, dt); }
    if (!l.b.length) l.secs = Math.min(l.secs, l.t);
  },
  again(l) { Boulders.hurl(l); return true; },
  end(l) { if (l.b.length && !G.player.dead) say('boulder_break', G.player.pos, 0.5); for (const b of l.b) BoulderLooks.burst(b, 0.5); if (live === l) live = null; },
};
