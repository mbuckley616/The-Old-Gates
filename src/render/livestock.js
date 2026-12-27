/* global THREE */
// How the farms' animals live (Session 3586). Each row of world/livestock.js is a flock on its own piece of ground: the
// ground is read once, when it is first come near, into a small grid of where a foot may go (nothing solid, wet, steep or
// kept clear), so none of them can leave it, walk through a wall or stand in a road, whatever is built later. They graze
// and drift together about a place that moves; one who walks among them is stepped aside for; one who runs at them sends
// the lot off in a bunch; a blade swung near scatters them; at night they lie down. The player is never held: it is the
// sheep that gives way. Drawn and heard, never hunted, solid or saved. Every roll is from a stream keyed by the flock's id
// and the animal's place in it. The drawing is render/herdmesh.js, the poses actors/farmposes.js.
import * as Land from '../world/land.js';
import { Zones } from '../world/collide.js';
import { G, say } from '../game/ctx.js';
import { rng, clamp, damp, angDelta, TAU } from '../core/util.js';
import { STOCK, HerdMesh, boneRows, boneSent, ROWS, isMade, shapeSoon, skeletonOf } from './herdmesh.js';
import { Pose, write, ROW, familyOf } from '../actors/farmposes.js';
import { COATS, offLimits } from '../world/livestock.js';

/* metres and seconds, all first guesses. `wake`: how near before a flock is made, `far` how far one is drawn; `fine`: how
   near the finer body is; `runs`: the speed that is running at them (a jog is 4.9, a sprint 7.3) and `flee` how near;
   `jog`: how near one at a jog moves those close by; `swing`: how near a blade scatters them; `calm` before they graze */
export const FLOCK = { wake: 230, far: { sheep: 170, cattle: 200, fowl: 75 }, fine: { sheep: 30, cattle: 34, fowl: 11 }, runs: 6, flee: 10, jogs: 3.4, jog: 3.6, swing: 7.5, calm: [2.5, 6], stay: [45, 110], aside: 1.1 };
/* by family: how they turn (radians a second), how far apart they graze, how steep a ground they take */
const WAY = { sheep: { turn: 3.2, apart: 1.9, steep: 0.62, cell: 1 }, cattle: { turn: 1.5, apart: 3.4, steep: 0.5, cell: 1 }, fowl: { turn: 7.5, apart: 1.1, steep: 0.5, cell: 0.5 } };
/* the room a body takes: half its width, half its length */
const BODY = { ewe: [0.27, 0.42], ram: [0.33, 0.5], lamb: [0.13, 0.2], cow: [0.38, 0.8], calf: [0.2, 0.42], hen: [0.1, 0.08], cock: [0.11, 0.1] };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _f = new THREE.Vector3();

class Flock {
  constructor(row, region) {
    this.row = row; this.region = region; this.id = region + ':' + row.id; this.R = rng('stock:' + this.id); this.kinds = Object.keys(STOCK).filter((k) => row[k]); this.fam = familyOf(this.kinds[0]); this.way = WAY[this.fam];
    this.size = row.r || Math.hypot(row.hx, row.hz); this.animals = []; this.callT = 3 + this.R() * 8; this.anchorT = 0; this.scared = 0; this.made = false;
  }
  within(x, z) { const q = this.row, dx = x - q.x, dz = z - q.z; if (q.r) return dx * dx + dz * dz < q.r * q.r; const c = Math.cos(q.rot || 0), s = Math.sin(q.rot || 0); return Math.abs(dx * c - dz * s) < q.hx && Math.abs(dx * s + dz * c) < q.hz; }
  /* the ground read into a grid: where the widest of them may stand; and of that, the one piece that hangs together */
  survey() {
    const C = this.way.cell, n = this.n = Math.ceil(this.size * 2 / C) + 1, q = this.row, Z = Zones[this.region], off = offLimits(this.region, q.x, q.z, this.size), r = this.kinds.reduce((m, k) => Math.max(m, BODY[k][0]), 0) + (this.fam === 'fowl' ? 0.12 : 0.3), t = { x: 0, z: 0 };
    const bushes = []; for (const k of (G.flora && G.flora.kinds) || []) if (k.sp === 'bush') for (const b of k.list) if (Math.hypot(b.x - q.x, b.z - q.z) < this.size + 3) bushes.push([b.x, b.z, b.s * 0.95 + r]);   /* a bush is not solid, but nothing grazes in one */
    this.x0 = q.x - (n - 1) * C / 2; this.z0 = q.z - (n - 1) * C / 2; const ok = this.ok = new Uint8Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = this.x0 + i * C, z = this.z0 + j * C; if (!this.within(x, z)) continue;
      const h = Land.heightAt(x, z); if (h < Land.waterAt(x, z) + 0.2 || Land.slopeAt(x, z) > this.way.steep || off(x, z) || Land.maskAt(x, z, 2) > 0.3 /* corn */ || bushes.some((b) => Math.hypot(x - b[0], z - b[1]) < b[2])) continue;
      t.x = x; t.z = z; Z.resolve(t, r, h, 1.2); if (Math.abs(t.x - x) + Math.abs(t.z - z) > 1e-4) continue;
      ok[j * n + i] = 1;
    }
    /* the largest piece of it */
    const seen = new Int32Array(n * n); let best = 0, bestN = 0, id = 0;
    for (let s = 0; s < n * n; s++) if (ok[s] && !seen[s]) { id++; let c = 0; const Q = [s]; seen[s] = id; while (Q.length) { const a = Q.pop(); c++; const i = a % n; for (const b of [i > 0 ? a - 1 : -1, i < n - 1 ? a + 1 : -1, a - n, a + n]) if (b >= 0 && b < n * n && ok[b] && !seen[b]) { seen[b] = id; Q.push(b); } } if (c > bestN) { bestN = c; best = id; } }
    this.cells = []; for (let s = 0; s < n * n; s++) { ok[s] = bestN && seen[s] === best ? 1 : 0; if (ok[s]) this.cells.push(s); }
  }
  open(x, z) { const C = this.way.cell, i = Math.round((x - this.x0) / C), j = Math.round((z - this.z0) / C); return i >= 0 && j >= 0 && i < this.n && j < this.n && this.ok[j * this.n + i] === 1; }
  cellAt(k) { const C = this.way.cell; return [this.x0 + (k % this.n) * C, this.z0 + Math.floor(k / this.n) * C]; }
  /* whether one could walk straight from a to b */
  clear(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (this.way.cell * 0.7)); for (let i = 1; i <= n; i++) if (!this.open(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false; return true; }
  make(night) {
    this.made = true; this.survey(); if (!this.cells.length) return;
    /* the middle of the open ground is where they begin */
    let mx = 0, mz = 0; for (const k of this.cells) { const [x, z] = this.cellAt(k); mx += x; mz += z; } mx /= this.cells.length; mz /= this.cells.length;
    let a = null, bd = 1e9; for (const k of this.cells) { const [x, z] = this.cellAt(k), d = Math.hypot(x - mx, z - mz); if (d < bd) { bd = d; a = [x, z]; } }
    this.ax = a[0]; this.az = a[1]; this.anchorT = this.R.range(...FLOCK.stay);
    const coats = this.row.coat || []; let c = 0;
    for (const k of this.kinds) for (let i = 0; i < this.row[k]; i++) {
      const idx = this.animals.length, R = rng('stock:' + this.id + ':' + idx), K = STOCK[k], own = 0.93 + R() * 0.14, tint = [1, 1, 1], coat = k === 'cock' ? null : COATS[coats[c++ % (coats.length || 1)]];
      if (coat) for (let j = 0; j < 3; j++) tint[j] = coat[j] * (0.92 + R() * 0.16); else { const g = 0.86 + R() * 0.3; tint[0] = g; tint[1] = g * (0.97 + R() * 0.03); tint[2] = g * (0.9 + R() * 0.1); }
      const e = { k, K, fam: this.fam, R, size: K.size * own, tint, x: a[0], z: a[1], y: 0, yaw: R() * TAU, v: 0, mode: 'graze', t: R() * 7, to: null, dash: 0, look: 0, lookT: 0, pitch: 0, roll: 0, wait: 0, lie: 0, young: k === 'lamb' || k === 'calf', dam: null, sleep: R() * 0.12, s: {} };
      const at = this.near(a[0], a[1], this.spread(), R, e); e.x = at[0]; e.z = at[1]; e.y = Land.heightAt(e.x, e.z);
      e.pose = new Pose(this.fam, skeletonOf(k), R, e.size, K.sink || 0); this.animals.push(e);
    }
    const dams = this.animals.filter((e) => e.k === 'ewe' || e.k === 'cow'); this.animals.filter((e) => e.young).forEach((e, i) => { e.dam = dams[(i * 2) % dams.length] || null; if (e.dam) { const at = this.near(e.dam.x, e.dam.z, 1.6, e.R, e); e.x = at[0]; e.z = at[1]; } });
    for (const e of this.animals) { if (night > 0.5 + e.sleep) { e.mode = 'lie'; e.lie = 1; } this.speak(e, 0); e.pose.snap(e.s); }
  }
  spread() { return this.way.apart * Math.sqrt(this.animals.length + 6) * 0.72; }
  /* an open place within `r` of (x, z), not on top of another of them */
  near(x, z, r, R, self) {
    let best = null, bs = -1e9;
    for (let i = 0; i < 14; i++) { const a = R() * TAU, d = Math.sqrt(R()) * r, qx = x + Math.cos(a) * d, qz = z + Math.sin(a) * d; if (!this.open(qx, qz)) continue; let m = 9; for (const o of this.animals) if (o !== self) m = Math.min(m, Math.hypot((o.to ? o.to[0] : o.x) - qx, (o.to ? o.to[1] : o.z) - qz)); const s = Math.min(m, this.way.apart) - i * 0.01; if (s > bs) { bs = s; best = [qx, qz]; } }
    return best || [x, z];
  }
  /* off, the lot of them: to the open ground that is farthest from what frightened them and nearest to hand, in a bunch */
  bolt(px, pz, how) {
    if (this.scared > 0.6 && how !== 'swing') return; this.scared = 1.6; let best = null, bs = -1e9, cx = 0, cz = 0; for (const e of this.animals) { cx += e.x; cz += e.z; } cx /= this.animals.length; cz /= this.animals.length;
    for (let i = 0; i < 40; i++) { const [x, z] = this.cellAt(this.cells[Math.floor(this.R() * this.cells.length)]), d = Math.hypot(x - px, z - pz), own = Math.hypot(x - cx, z - cz), past = ((x - cx) * (px - cx) + (z - cz) * (pz - cz)) / (own * Math.hypot(px - cx, pz - cz) + 0.1); const s = Math.min(d, 28) - 0.35 * own - Math.max(0, past) * 14; if (s > bs) { bs = s; best = [x, z]; } }
    this.ax = best[0]; this.az = best[1]; this.anchorT = this.R.range(...FLOCK.stay);
    this.animals.forEach((e, i) => {
      const d = Math.hypot(e.x - px, e.z - pz); if (d > (how === 'swing' ? 16 : 22)) return; e.wait = Math.min(0.55, d * 0.035) * (0.6 + 0.8 * e.R()); e.mode = 'flee'; e.t = 6; e.dash = how === 'swing' ? 1 : clamp(1.15 - d / 22, 0.35, 1);
      if (how === 'swing') { const a = Math.atan2(e.z - pz, e.x - px) + (e.R() - 0.5) * 2.2; for (let r = 11; r > 1; r -= 1.5) { const x = e.x + Math.cos(a) * r, z = e.z + Math.sin(a) * r; if (this.open(x, z)) { e.to = [x, z]; return; } } }
      const a = i * 2.4, r = Math.sqrt(i) * this.way.apart * 0.55, x = best[0] + Math.cos(a) * r, z = best[1] + Math.sin(a) * r; e.to = this.open(x, z) ? [x, z] : [best[0], best[1]];
    });
    const loud = this.animals[Math.floor(this.R() * this.animals.length)]; this.call(loud, true);
  }
  call(e, alarm) {
    if (this.fam === 'fowl') say(alarm ? 'hen_squawk' : e.k === 'cock' && this.dawn ? 'cock_crow' : 'hen_cluck', _p.set(e.x, e.y + 0.3, e.z), e.k === 'cock' && this.dawn ? 0.9 : alarm ? 0.6 : 0.4);
    else if (this.fam === 'cattle') say(e.k === 'calf' ? 'calf_low' : 'cow_low', _p.set(e.x, e.y + 1, e.z), 0.7); else say(e.k === 'lamb' ? 'lamb_bleat' : e.k === 'ram' ? 'ram_bleat' : 'ewe_bleat', _p.set(e.x, e.y + 0.8, e.z), 0.6);
  }
  /* what the body is told of the mind */
  speak(e, v) {
    const s = e.s, bird = this.fam === 'fowl'; s.v = v; s.graze = !bird && e.mode === 'graze' ? 1 : 0; s.lie = e.lie; s.chew = !bird && (e.mode === 'stand' || e.lie > 0.5) && !(this.scared > 0) ? 1 : 0; s.alert = e.mode === 'flee' || e.mode === 'watch' ? 1 : 0; s.look = e.look;
    if (bird) { s.peck = e.mode === 'graze' ? 1 : 0; s.scratch = e.mode === 'scratch' ? 1 : 0; s.flap = e.mode === 'flee' && e.dash > 0.8 && e.t > 4.6 ? 1 : e.mode === 'flap' ? 1 : 0; }
  }
  update(dt, p, night) {
    const W = this.way, bird = this.fam === 'fowl', A = this.animals; this.scared = Math.max(0, this.scared - dt); if (!A.length) return;
    const hour = G.sky ? G.sky.hour : 12; this.dawn = hour > 4.8 && hour < 7.2;
    /* the place they graze about moves on */
    if ((this.anchorT -= dt) <= 0 && night < 0.5) { this.anchorT = this.R.range(...FLOCK.stay); const o = this.cells[Math.floor(this.R() * this.cells.length)], [x, z] = this.cellAt(o); if (this.clear(this.ax, this.az, x, z)) { this.ax = x; this.az = z; } else this.anchorT = 2; }
    /* now and then one of them says something: seldom, and hardly at night */
    if ((this.callT -= dt) <= 0) { this.callT = (bird ? 6 : this.fam === 'cattle' ? 26 : 13) * (0.5 + this.R()) * (night > 0.5 ? 5 : 1); if (bird && this.dawn) { const c = A.find((e) => e.k === 'cock'); this.call(c || A[0]); } else this.call(A[Math.floor(this.R() * A.length)]); }
    // -- the player: how near, how fast, and whether a blade is swung
    const live = p && !p.dead, pv = live ? Math.hypot(p.vel.x, p.vel.z) : 0;
    if (live) {
      let near = 1e9, ahead = false; for (const e of A) { const dx = e.x - p.pos.x, dz = e.z - p.pos.z, d = Math.hypot(dx, dz); if (d < near && Math.abs(p.pos.y - e.y) < 4) { near = d; ahead = dx * p.vel.x + dz * p.vel.z > 0; } }
      const swing = p.act && p.hitting && p.hitting(); if (swing && near < FLOCK.swing && this.swung !== p.act) { this.swung = p.act; this.scared = 0; this.bolt(p.pos.x, p.pos.z, 'swing'); }
      else if (pv > FLOCK.runs && near < FLOCK.flee && ahead) this.bolt(p.pos.x, p.pos.z, 'run');
      else if (near > 30 && this.swung) this.swung = null;
    }
    for (const e of A) {
      const K = e.K, dam = e.dam; let want = 0, tx = e.to ? e.to[0] : e.x, tz = e.to ? e.to[1] : e.z; e.t -= dt; e.pushed = 0;
      const pdx = live ? e.x - p.pos.x : 99, pdz = live ? e.z - p.pos.z : 99, pd = Math.hypot(pdx, pdz);
      // -- night: down where they are, each in its own time; up again by day, or when something comes at them
      const sleepy = night > 0.5 + e.sleep;
      if (sleepy && e.mode !== 'flee' && e.mode !== 'watch' && e.mode !== 'aside') { if (e.mode !== 'lie') { e.mode = 'lie'; e.to = null; } } else if (!sleepy && e.mode === 'lie' && e.t <= 0) { e.mode = 'stand'; e.t = 2 + e.R() * 3; }
      e.lie = e.mode === 'lie' || e.mode === 'rest' ? 1 : 0;
      // -- one at a jog close by is trotted away from; one who walks is only looked at
      if (live && pv > FLOCK.jogs && pd < FLOCK.jog && e.mode !== 'flee') { const a = Math.atan2(pdz, pdx) + (e.R() - 0.5) * 0.9; let to = null; for (let r = 5; r > 1 && !to; r -= 1) for (const o of [0, 0.7, -0.7, 1.4, -1.4]) { const x = e.x + Math.cos(a + o) * r, z = e.z + Math.sin(a + o) * r; if (this.open(x, z)) { to = [x, z]; break; } } if (to) { e.to = to; e.mode = 'flee'; e.t = 3; e.dash = 0.4; e.wait = 0; } }
      switch (e.mode) {
        case 'graze': case 'stand': case 'scratch': case 'rest': case 'flap': case 'lie':
          if (e.mode === 'lie' || e.t > 0) break;
          { const r = e.R(), hx = dam ? dam.x : this.ax, hz = dam ? dam.z : this.az, reach = dam ? (this.fam === 'cattle' ? 3 : 1.8) : this.spread(), off = Math.hypot(e.x - hx, e.z - hz);
            if (off > reach * 1.25 || r < (bird ? 0.5 : 0.42)) {   /* a few steps on: back to the others if it has strayed, else to the next mouthful */
              e.mode = 'step'; e.t = 14; e.dash = 0; if (off > reach * 1.25) e.to = this.near(hx, hz, reach * 0.8, e.R, e); else { const a = e.yaw + (e.R() - 0.5) * 2, d = (bird ? 0.4 : 0.8) + e.R() * (bird ? 1.6 : 2.4), x = e.x - Math.sin(a) * d, z = e.z - Math.cos(a) * d; e.to = this.open(x, z) ? [x, z] : this.near(hx, hz, reach, e.R, e); }
              if (e.young && !sleepy && e.R() < 0.3) { e.dash = 0.6; const at = this.near(e.x, e.z, 5, e.R, e); e.to = at; }   /* the young run for no reason at all */
            } else if (bird) { e.mode = r < 0.78 ? 'graze' : r < 0.93 ? 'scratch' : r < 0.96 ? 'flap' : 'stand'; e.t = e.mode === 'flap' ? 0.9 : 1.5 + e.R() * 3.5; }
            else { e.mode = r < 0.8 ? 'graze' : r < 0.95 || this.fam === 'sheep' && !e.young ? 'stand' : 'rest'; e.t = e.mode === 'rest' ? 30 + e.R() * 50 : 5 + e.R() * (e.mode === 'graze' ? 16 : 7); } }
          break;
        case 'step': want = e.dash > 0 ? K.trot : K.walk * (Math.hypot(tx - e.x, tz - e.z) > 6 ? 1.5 : 1); if (e.t <= 0) { e.mode = 'stand'; e.t = 1; e.to = null; } break;
        case 'aside': want = K.walk * 1.7; if (e.t <= 0) { e.mode = 'stand'; e.t = 1 + e.R() * 2; e.to = null; } break;
        case 'flee': if ((e.wait -= dt) > 0) break; want = K.trot + (K.run - K.trot) * clamp((e.dash - 0.4) / 0.5, 0, 1); if (e.t <= 0) e.to = null; if (!e.to) { e.mode = 'watch'; e.t = e.R.range(...FLOCK.calm); } break;
        case 'watch': if (e.t <= 0) { e.mode = 'graze'; e.t = 4 + e.R() * 8; } break;
      }
      // -- the head turns to one who comes near, or idly to something else
      if ((e.lookT -= dt) <= 0) { e.lookT = bird ? 0.5 + e.R() * 1.3 : 2 + e.R() * 5; e.idle = e.mode === 'stand' || e.mode === 'watch' || e.lie ? (e.R() - 0.5) * (bird ? 1.8 : 1.5) : 0; }
      e.look = live && pd < 9 && (e.mode === 'stand' || e.mode === 'watch') ? clamp(angDelta(e.yaw, Math.atan2(pdx, pdz)), -1.1, 1.1) : e.idle || 0;
      // -- the step itself: turned toward where it goes, slowed while it turns, and never off the ground it keeps to
      if (e.pose.ly > 0.3 && !e.lie) want = 0;   /* up first */
      let vx = 0, vz = 0;
      if (want > 0 && e.to) {
        const dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz);
        if (d < (want > K.walk * 1.8 ? 0.7 : 0.2)) { e.to = null; want = 0; if (e.mode !== 'flee') { e.mode = e.R() < 0.75 ? 'graze' : 'stand'; e.t = (bird ? 1.5 : 5) + e.R() * (bird ? 3 : 14); } }
        else {
          let a = Math.atan2(-dx, -dz), free = false; const L = Math.max(this.way.cell, want * 0.22);
          for (const o of [0, 0.45, -0.45, 0.95, -0.95, 1.5, -1.5]) { const s = o * (e.side || 1); if (this.open(e.x - Math.sin(a + s) * L, e.z - Math.cos(a + s) * L)) { a += s; free = true; if (o) e.side = Math.sign(s); break; } }
          if (!free) { e.stuck = (e.stuck || 0) + dt; if (e.stuck > 0.6) { e.stuck = 0; e.to = null; } want = 0; } else e.stuck = 0;
          const off = Math.abs(angDelta(e.yaw, a)); e.yaw += clamp(angDelta(e.yaw, a) * 6, -1, 1) * Math.min(Math.abs(angDelta(e.yaw, a)), W.turn * (1 + e.dash) * dt); want *= clamp(1.25 - off / 1.3, e.fam === 'fowl' ? 0 : 0.12, 1);
        }
      } else want = 0;
      e.v = damp(e.v, want, want > e.v ? 4 : 6, dt); if (e.v > 0.02) { vx = -Math.sin(e.yaw) * e.v * dt; vz = -Math.cos(e.yaw) * e.v * dt; if (this.open(e.x + vx, e.z + vz)) { e.x += vx; e.z += vz; } else e.v = 0; }
    }
    // -- no two in one place, and none in the player's: each body is two rounds, breast and haunch
    for (let i = 0; i < A.length; i++) { const a = A[i]; for (let j = i + 1; j < A.length; j++) { const b = A[j], dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > 9) continue; this.part(a, b); } }
    if (live) this.give(p.pos.x, p.pos.z, p.pos.y, p.radius || 0.35, pv > 0.3);
    for (const f of G.folk || []) if (f.pos && Math.abs(f.pos.x - this.row.x) < this.size + 2 && Math.abs(f.pos.z - this.row.z) < this.size + 2) this.give(f.pos.x, f.pos.z, f.pos.y, 0.3, true);
    // -- the ground under each, and the body told
    for (const e of A) {
      const [, l] = BODY[e.k], fx = -Math.sin(e.yaw) * l, fz = -Math.cos(e.yaw) * l, a = Land.heightAt(e.x + fx, e.z + fz), b = Land.heightAt(e.x - fx, e.z - fz); e.y = (a + b) / 2;
      const pi = Math.atan2(a - b, l * 2); let ro = 0; if (!bird) { const w = BODY[e.k][0], c = Land.heightAt(e.x - fz / l * w, e.z + fx / l * w), d = Land.heightAt(e.x + fz / l * w, e.z - fx / l * w); ro = Math.atan2(c - d, w * 2) * 0.6; } e.pitch = damp(e.pitch, bird ? pi * 0.4 : pi, 8, dt); e.roll = damp(e.roll, ro, 8, dt);
      this.speak(e, Math.max(e.v, e.pushed ? Math.min(1.2, e.pushed / Math.max(dt, 1e-3)) : 0)); if (e.mode === 'flee' && e.pose.ly > 0.02) e.pose.ly = Math.max(0, e.pose.ly - dt * 1.6); e.pose.update(dt, e.s);
    }
  }
  /* two of them pressed apart, by whichever of their ends are nearest */
  part(a, b) {
    const [ra, la] = BODY[a.k], [rb, lb] = BODY[b.k], need = ra + rb + 0.03; let m = need, mx = 0, mz = 0;
    for (const p of [1, -1]) for (const q of [1, -1]) { const dx = b.x - Math.sin(b.yaw) * lb * q * 0.6 - a.x + Math.sin(a.yaw) * la * p * 0.6, dz = b.z - Math.cos(b.yaw) * lb * q * 0.6 - a.z + Math.cos(a.yaw) * la * p * 0.6, d = Math.hypot(dx, dz); if (d < m) { m = d; mx = dx; mz = dz; } }
    if (m >= need) return; if (m < 1e-3) { mx = 1; mz = 0; m = 1; } const k = (need - m) * 0.5 / m; this.shift(a, -mx * k, -mz * k); this.shift(b, mx * k, mz * k);
  }
  shift(e, dx, dz) { if (this.open(e.x + dx, e.z + dz)) { e.x += dx; e.z += dz; return true; } if (this.open(e.x + dx, e.z)) { e.x += dx; return true; } if (this.open(e.x, e.z + dz)) { e.z += dz; return true; } return false; }
  /* they give way to one who walks through them: a step aside as one comes, and out from under their feet at the last */
  give(px, pz, py, r, moving) {
    for (const e of this.animals) {
      const dx = e.x - px, dz = e.z - pz; if (dx * dx + dz * dz > 6 || Math.abs(py - e.y) > 1.6) continue; const [w, l] = BODY[e.k], fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw), t = clamp(-dx * fx - dz * fz, -l, l), nx = dx + fx * t, nz = dz + fz * t, d = Math.hypot(nx, nz), need = w + r + 0.04;
      if (d < need) { const k = (need - d) / Math.max(d, 0.02), a = nx * k, b = nz * k; if (this.shift(e, a, b)) e.pushed = Math.hypot(a, b); }
      if (moving && d < need + FLOCK.aside * (this.fam === 'fowl' ? 0.6 : 0.45) && e.mode !== 'flee' && e.mode !== 'aside') { for (const g of [1.6, 0.9]) { const x = e.x + nx / Math.max(d, 0.05) * g, z = e.z + nz / Math.max(d, 0.05) * g; if (this.open(x, z)) { e.mode = 'aside'; e.to = [x, z]; e.t = 2.2; e.dash = 0; break; } } }
    }
  }
}

/* A region's animals together: made as they are come near, a shape a frame, and drawn from one texture of poses */
export class Livestock {
  constructor(scene, rows, region) { this.scene = scene; this.flocks = rows.map((r) => new Flock(r, region)); this.mesh = {}; this.shown = 0; }
  get all() { return this.flocks.flatMap((f) => f.animals); }
  hide() { for (const k in this.mesh) this.mesh[k].mesh.visible = false; }
  update(dt, camera, p, night) {
    const eye = camera.position; let budget = 1, row = 0; for (const k in this.mesh) this.mesh[k].begin(); this.shown = 0;
    camera.getWorldDirection(_f);
    for (const f of this.flocks) {
      const d = Math.hypot(eye.x - f.row.x, eye.z - f.row.z) - f.size; if (d > FLOCK.wake || (G.burned && G.burned.off(f.row))) continue;
      /* its shapes, one a frame, before it is first drawn (made beside the game while it is still well off) */
      let ready = true; for (const k of f.kinds) for (const far of [true, false]) if (!isMade(k, far)) { if (budget <= 0) ready = false; else if (shapeSoon(k, far, d)) budget--; else ready = false; } if (!ready) continue;
      if (!f.made) f.make(night); if (d > FLOCK.far[f.fam]) continue; f.update(dt, p, night);
      for (const e of f.animals) {
        const dx = e.x - eye.x, dy = e.y - eye.y, dz = e.z - eye.z, r = Math.hypot(dx, dy, dz); if (r > FLOCK.far[f.fam] || row >= ROWS) continue; if (r > 14 && (dx * _f.x + dy * _f.y + dz * _f.z) / r < 0.35) continue;
        const near = r < FLOCK.fine[f.fam] * (e.young ? 0.7 : 1), key = e.k + (near ? '' : ':far'), M = this.mesh[key] || (this.mesh[key] = new HerdMesh(this.scene, e.k, !near, 40)); if (!this.mesh[key].n) M.n = 0;
        write(e.pose.sk, e.pose.a, boneRows, row * ROW); _e.set(e.pitch, e.yaw, e.roll); _m.compose(_p.set(e.x, e.y - 0.012, e.z), _q.setFromEuler(_e), _s.setScalar(e.size)); M.add(_m, row, e.tint); row++; this.shown++;
      }
    }
    for (const k in this.mesh) this.mesh[k].end(); if (row) boneSent();
  }
}
