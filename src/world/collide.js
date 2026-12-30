// What stops a body: circles and turned boxes with a height range, kept in a grid; and floors laid over the land.
// A zone is a place with its own set (the vale; the hall inside the gate).
import * as Land from './land.js';

/* how far a point is outside a prism's nearest side (under 0: inside it), and which side that is */
const SIDE = { d: 0, nx: 0, nz: 0 };
function sideOf(it, x, z) {
  let d = -1e9, k = null;
  for (const q of it.e) { const v = (x - q[0]) * q[2] + (z - q[1]) * q[3]; if (v > d) { d = v; k = q; } }
  SIDE.d = d; SIDE.nx = k[2]; SIDE.nz = k[3]; return SIDE;
}
export const insidePrism = (it, x, z, r = 0) => sideOf(it, x, z).d < r;
/* the outline round a scatter of points that bulges everywhere, for `Zone.prism` */
export const bulging = (P) => { const Q = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (L) => { const o = []; for (const p of L) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (p[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (p[0] - o[o.length - 2][0]) <= 1e-6) o.pop(); o.push(p); } o.pop(); return o; }; return [...half(Q), ...half(Q.reverse())]; };
export const CELL = 8; /* the grid's cell, for one who reads it (actors/actor.js, `ceilAt`) */
/* The floors by place (Session 3580). A zone was asked for the ground some hundreds of times a step (every body, the
   camera's arm along its length), and each time looked at every floor it has: Ironhaven has three thousand. They are kept
   by the grid's squares as well now, so that a point asks only those that may hold it: the list a `floors` always was (it
   is pushed to, searched and spliced as before) that knows its own squares. `by(x, z, 0)` is a point's square, and
   `by(x, z, 1)` the rest, which any point may be over: floors too wide for squares (a district's, `WIDE` squares and
   more), one made by hand and not by `Zone.floor`, and any that has ever moved (a boat's deck, a crane's load). A floor
   tells its list itself when its `x`, `z` or `r` is set, so nobody who moves one has to know of this. Both `groundAt`
   and `ceilAt` (actors/actor.js) are the same tests as they were, in a shorter list */
const WIDE = 120, NONE = [], at = (cx, cz) => (cx + 4096) * 8192 + cz + 4096;
export const SEAM = 0.001;   /* a floor reaches a millimetre past its edge: of two laid edge to edge, one who stood on the very line was on neither, by the sums' last digit (Session 3751) */
const PIECE = 0.05; const SHY = 1.6, DOWN = 1.35;   /* `walkAt`: how far over the feet a floor is too far to be meant; how long a piece of a step is; and the steepest that is followed down, metres a metre (WALK, actors/actor.js) */
class Floor {
  constructor(x, z, hx, hz, c, s, y, high) { this._x = x; this._z = z; this.hx = hx; this.hz = hz; this.c = c; this.s = s; this.y = y; this._r = Math.hypot(hx, hz); this.high = high; this.in = undefined; this.home = null; this.roams = false; }
  get x() { return this._x; } set x(v) { if (v !== this._x) { this._x = v; this.moved(); } }
  get z() { return this._z; } set z(v) { if (v !== this._z) { this._z = v; this.moved(); } }
  get r() { return this._r; } set r(v) { if (v !== this._r) { this._r = v; this.moved(); } }
  moved() { if (this.home) { this.roams = true; this.home.fresh = false; this.home = null; } }
}
class Floors extends Array {
  static get [Symbol.species]() { return Array; }
  constructor() { super(); this.squares = new Map(); this.rest = []; this.n = 0; this.fresh = true; }
  splice(...a) { this.fresh = false; return super.splice(...a); }
  /* those added since it was last asked are put in their squares; one taken out, or moved for the first time, and all are */
  place() {
    if (!this.fresh || this.n > this.length) { this.squares.clear(); this.rest.length = 0; this.n = 0; this.fresh = true; }
    for (; this.n < this.length; this.n++) {
      const f = this[this.n], own = f instanceof Floor, x0 = Math.floor((f.x - f.r) / CELL - 0.01), x1 = Math.floor((f.x + f.r) / CELL + 0.01), z0 = Math.floor((f.z - f.r) / CELL - 0.01), z1 = Math.floor((f.z + f.r) / CELL + 0.01);
      if (!own || f.roams || !((x1 - x0 + 1) * (z1 - z0 + 1) <= WIDE)) { this.rest.push(f); continue; }
      f.home = this;
      for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) { const k = at(cx, cz), q = this.squares.get(k); if (q) q.push(f); else this.squares.set(k, [f]); }
    }
  }
  by(x, z, k) { if (!this.fresh || this.n !== this.length) this.place(); return k ? this.rest : this.squares.get(at(Math.floor(x / CELL), Math.floor(z / CELL))) || NONE; }
}
/* whether a place is within a ring of sides ([x, z, nx, nz, dx, dz, length] each), or within SEAM of one of them */
function insideRing(e, x, z) {
  let c = false; for (const [ax, az, , , dx, dz, l] of e) { const px = x - ax, pz = z - az; if ((az > z) !== (az + dz > z) && px < dx * pz / dz) c = !c; const t = (px * dx + pz * dz) / (l * l); if (t >= 0 && t <= 1 && Math.abs(px * dz - pz * dx) <= SEAM * l) return true; }
  return c;
}
export class Zone {
  constructor(name, ground) { this.name = name; this.grid = new Map(); this.floors = new Floors(); this.pits = []; this.ground = ground; this.n = 0; this.shy = this.held = this.gone = this.pull = false; this.fell = -1e9; }
  _put(it, x0, z0, x1, z1) {
    it.id = this.n++;
    for (let cz = Math.floor(z0 / CELL); cz <= Math.floor(z1 / CELL); cz++) for (let cx = Math.floor(x0 / CELL); cx <= Math.floor(x1 / CELL); cx++) {
      const k = cx + ',' + cz; let a = this.grid.get(k); if (!a) this.grid.set(k, (a = [])); a.push(it);
    }
    return it;
  }
  circle(x, z, r, y0 = -1e9, y1 = 1e9) { return this._put({ t: 0, x, z, r, y0, y1 }, x - r, z - r, x + r, z + r); }
  // a box turned by yaw about its centre; hx along its own x
  box(x, z, hx, hz, yaw = 0, y0 = -1e9, y1 = 1e9) {
    const c = Math.cos(yaw), s = Math.sin(yaw), ex = Math.abs(c) * hx + Math.abs(s) * hz, ez = Math.abs(s) * hx + Math.abs(c) * hz;
    return this._put({ t: 1, x, z, hx, hz, c, s, y0, y1 }, x - ex, z - ez, x + ex, z + ez);
  }
  // a wall from a to b
  wall(ax, az, bx, bz, thick = 0.5, y0, y1) { const dx = bx - ax, dz = bz - az; return this.box((ax + bx) / 2, (az + bz) / 2, Math.hypot(dx, dz) / 2, thick / 2, Math.atan2(-dz, dx), y0, y1); }
  // a floor: a turned box whose top is y (a number, or a function of its own x and z)
  // `high` marks an upper storey. It holds only what stands on it, from a tenth of a metre under it to 0.6 m over it (a foot is set from half a metre up): a body
  // placed with no height of its own (a jump, a load, a spawn) is put on the floor below, and the camera, which asks for the
  // ground two metres over its own head, is not lifted through the ceiling of the room beneath
  floor(x, z, hx, hz, yaw, y, high = false) { const c = Math.cos(yaw), s = Math.sin(yaw); const f = new Floor(x, z, hx, hz, c, s, y, high); this.floors.push(f); return f; }
  /* the floors a point may be over, in two lists: `k` 0 and 1 (a zone lent a plain list for a moment has the one: world/ironhaven-folk-crowd.js) */
  floorsBy(x, z, k) { const a = this.floors; return a.by ? a.by(x, z, k) : k ? NONE : a; }
  /* the pits that reach into the square a place is in, in the order they were dug: a town's stairs are hundreds of them (Session 3759) */
  pitsBy(x, z) {
    if (this.pits.length < 9) return this.pits; if (this.dug !== this.pits.length) {
      this.dug = this.pits.length; this.pitSquares = new Map();
      for (const p of this.pits) for (let j = Math.floor((p.z - p.r) / CELL - 0.01); j <= Math.floor((p.z + p.r) / CELL + 0.01); j++) for (let i = Math.floor((p.x - p.r) / CELL - 0.01); i <= Math.floor((p.x + p.r) / CELL + 0.01); i++) { const k = j * 65536 + i, a = this.pitSquares.get(k); if (a) a.push(p); else this.pitSquares.set(k, [p]); }
    }
    return this.pitSquares.get(Math.floor(z / CELL) * 65536 + Math.floor(x / CELL)) || NONE;
  }
  // a pit: a turned box in which the land lies at y, lower than the land drawn over it (the cellar under the inn: Session
  // 3304). Floors are still laid over it; a body in it is held by walls of its own
  /* a pit with a `top` is a pocket under the land (a cave cut into a cliff; world/fallscave.js, Session 3387): it holds
     only one whose feet are under its top, and anyone higher stands on the land that lies over it */
  pit(x, z, hx, hz, yaw, y) { const p = { x, z, hx, hz, c: Math.cos(yaw), s: Math.sin(yaw), y, r: Math.hypot(hx, hz) }; this.pits.push(p); return p; }
  remove(it) { it.dead = true; }
  /* a solid whose outline is a ring of corners, [x, z] each, bulging everywhere (a rock's course; Session 3427): a body
     is stopped at the outline itself, and one inside it is put out through its nearest side. Until this a rock's course
     was the widest circle that fits inside it, and a rock longer one way than the other was two and three metres of
     drawn stone outside its circle. Where the ring turns inward at a corner the solid is cut straight across.
     With `floorY` it is stood on at that height instead, to the same outline */
  prism(pts, y0 = -1e9, y1 = 1e9, floorY) {
    const n = pts.length; let mx = 0, mz = 0; for (const q of pts) { mx += q[0] / n; mz += q[1] / n; }
    let rin = 1e9, rmax = 0, x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; const e = [];
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1e-6; let nx = dz / l, nz = -dx / l;
      if ((mx - a[0]) * nx + (mz - a[1]) * nz > 0) { nx = -nx; nz = -nz; }   /* out, away from the middle */
      rin = Math.min(rin, (a[0] - mx) * nx + (a[1] - mz) * nz); rmax = Math.max(rmax, Math.hypot(a[0] - mx, a[1] - mz)); e.push([a[0], a[1], nx, nz, dx, dz, l]);
      x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]); z0 = Math.min(z0, a[1]); z1 = Math.max(z1, a[1]);
    }
    if (floorY === undefined) return this._put({ t: 2, x: mx, z: mz, r: rmax, e, y0, y1 }, x0, z0, x1, z1);
    /* one floor to the outline itself (Session 3824). It was a middle with a strip along each side, as deep as the nearest side is far: a long thin
       ring (a wedge of the lighthouse's round floors) had a bare strip inside it, drawn and solid from below, that held nobody */
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, out = this.floor(cx, cz, (x1 - x0) / 2, (z1 - z0) / 2, 0, floorY); out.in = (lx, lz) => insideRing(e, cx + lx, cz + lz); return [out];
  }

  /* `drop`: how far one in the air will fall in the step being taken. An upper storey takes hold of feet that far over it as
     well, or a fast fall in a long frame was over its 0.6 m in one step and under it in the next, and never on it (Session 3815) */
  groundAt(x, z, feet = 1e9, drop = 0) {
    let g = this.ground(x, z);
    for (const p of this.pitsBy(x, z)) { if (p.top !== undefined && feet >= p.top) continue; const dx = x - p.x, dz = z - p.z; if (Math.abs(dx) > p.r || Math.abs(dz) > p.r) continue; if (Math.abs(dx * p.c - dz * p.s) <= p.hx && Math.abs(dx * p.s + dz * p.c) <= p.hz) g = p.y; }
    for (let k = 0; k < 2; k++) for (const f of this.floorsBy(x, z, k)) {
      const dx = x - f.x, dz = z - f.z; if (Math.abs(dx) > f.r || Math.abs(dz) > f.r) continue;
      if (typeof f.y !== 'function' && !(f.y > g && f.y <= feet + 0.65)) continue;   /* a level one that is under what is found, or out of reach overhead: whatever its outline (Session 3771) */
      const lx = dx * f.c - dz * f.s, lz = dx * f.s + dz * f.c;
      if (Math.abs(lx) > f.hx + SEAM || Math.abs(lz) > f.hz + SEAM || (f.in && !f.in(lx, lz, feet))) continue;   /* `in`: a floor that holds only inside an outline of its own (world/climb.js; Session 3469); told whose feet ask, for one of many heights (world/tops.js; Session 4076) */
      const y = typeof f.y === 'function' ? f.y(lx, lz) : f.y;
      if (y > g && y < feet + SHY && y > feet + (f.high ? 0.1 : 0.65)) this.shy = true;
      if (f.high && (feet < y - 0.1 || feet > y + 0.6 + drop)) { if (y < feet && y > this.fell) this.fell = y; continue; }
      if (y > g && y <= feet + 0.65) g = y;
    }
    if (this.rock) g = this.rock.ground(x, z, feet, g);   /* a rock that is a field, on the diving test's links alone (world/searock.js; Session 3614) */
    if (this.decks) for (const d of this.decks) { g = d.ground(x, z, feet, g, drop); if (d.body && d.body.shy) { d.body.shy = false; this.shy = true; } }   /* a floor that goes somewhere: a ship's (world/deck.js; Session 3698) */
    return g;
  }
  /* the ground under one who has gone from x0, z0 to x, z in one step of the game (Session 4060). `groundAt` asks about where a step ends with the feet
     still where it began, and what holds a foot reaches a fixed way: at a sprint, thirty frames a second, a stair rises more in one step than the
     tenth of a metre an upper storey lets a foot be under it, and one went through the stair, or in under the landing at its head. So where a floor
     has just been refused for being a little too high (`shy`), or the ground has fallen away, the step is gone over again in pieces of PIECE,
     each from where the last one stood: what a slow walk over the same ground does, by the same rules, and nothing reaches further than it did.
     One going up in the air who begins the step under such a floor is under it, and is let be. `up`: how far a body in the air goes up in this step (down, under 0).
     `gone` after it: whether the step was gone over in pieces, and `held`: whether one in the air was met by a floor on the way */
  walkAt(x0, z0, x, z, feet, drop = 0, up = 0, air = false) {
    this.shy = this.held = this.gone = false; this.fell = -1e9; const g = this.groundAt(x, z, feet, drop); if (!this.shy && (air || g >= feet - 0.6)) return g;
    const d = Math.hypot(x - x0, z - z0), low = Math.max(g, this.fell);
    if (d <= PIECE || !(this.shy || (!air && g < feet - 0.6 && low > feet - 0.1 - DOWN * d))) return g;
    if (up > 0) { this.shy = false; this.groundAt(x0, z0, feet); if (this.shy) return g; }
    const n = Math.ceil(d / PIECE); let y = feet, on = !air;
    for (let i = 1; i <= n; i++) {
      const q = this.groundAt(x0 + (x - x0) * i / n, z0 + (z - z0) * i / n, y, on ? 0 : drop / n);
      if (on) { if (q < y - 0.21) return g; y = q; } else { y += up / n; if (q >= y) { y = q; this.held = true; on = up <= 0; } }
    }
    this.gone = on || this.held; return this.gone ? y : g;
  }
  // push a standing body of radius r out of whatever it overlaps; returns true if it touched anything
  resolve(p, r, feet, height = 1.7) {
    let hit = false;
    const x0 = Math.floor((p.x - r - 0.01) / CELL), x1 = Math.floor((p.x + r + 0.01) / CELL), z0 = Math.floor((p.z - r - 0.01) / CELL), z1 = Math.floor((p.z + r + 0.01) / CELL);
    for (let pass = 0; pass < 2; pass++) for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) {
      const a = this.grid.get(cx + ',' + cz); if (!a) continue;
      for (const it of a) {
        if (it.dead || it.cam || it.y1 < feet + (it.knee ? 0.64 /* (a bench on a deck: world/deck.js, `know`; Session 3938) */ : 0.35) || it.y0 > feet + height) continue; /* `cam`: stops the camera's arm and sight, not a body */
        if (it.t === 2) {
          if (it.y0 > feet + 0.6 && insidePrism(it, p.x, p.z)) continue;   /* wholly under it: a roof, not a wall */
          const q = sideOf(it, p.x, p.z); if (q.d < r) { const k = r - q.d; p.x += q.nx * k; p.z += q.nz * k; hit = true; }
        } else if (it.t === 0) {
          const dx = p.x - it.x, dz = p.z - it.z, rr = r + it.r, d2 = dx * dx + dz * dz;
          if (d2 < rr * rr) { const d = Math.sqrt(d2) || 1e-4, k = (rr - d) / d; p.x += dx * k; p.z += dz * k; hit = true; }
        } else {
          const dx = p.x - it.x, dz = p.z - it.z, lx = dx * it.c - dz * it.s, lz = dx * it.s + dz * it.c;
          const qx = Math.max(-it.hx, Math.min(it.hx, lx)), qz = Math.max(-it.hz, Math.min(it.hz, lz));
          let ex = lx - qx, ez = lz - qz; const d2 = ex * ex + ez * ez;
          if (d2 >= r * r) continue;
          /* a thing whose underside is over the knees is overhead (the bar room's ceiling, a bed upstairs, a stage of the
             watchtower). Wholly under one, a body has come up into it from below: it is a roof, not a wall, and is not got out
             of sideways. At its edge it holds the head off as before, unless that would put the body into a wall: at the
             cellar stair's head a jump was shoved 1.1 m out through the inn's front wall, and beside the upstairs furniture
             through its side walls (Session 3315) */
          const over = it.y0 > feet + 0.6;
          if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; ex *= k; ez *= k; if (over && !this.clear(p.x, p.z, p.x + ex * it.c + ez * it.s, p.z - ex * it.s + ez * it.c, feet, height, it)) continue; }
          else if (over) continue;
          else {
            /* wholly inside it: out by its nearest side. Inside a thing lower than the body (come down onto a table off a
               jump), by the nearest side that does not put the body into a wall: the nearest alone put a jump onto a settle
               by the inn's wall out through the wall (Session 3315) */
            const outs = [[it.hx - lx + r, 0], [-(it.hx + lx + r), 0], [0, it.hz - lz + r], [0, -(it.hz + lz + r)]].sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]));
            const pick = (it.y1 < feet + height && outs.find(([ax, az]) => this.clear(p.x, p.z, p.x + ax * it.c + az * it.s, p.z - ax * it.s + az * it.c, feet, height, it))) || outs[0];
            ex = pick[0]; ez = pick[1];
          }
          p.x += ex * it.c + ez * it.s; p.z += -ex * it.s + ez * it.c; hit = true;
        }
      }
    }
    if (this.rock && this.rock.push(p, r, feet, height)) hit = true;
    if (this.ring && this.ring.push(p, r, feet, height)) hit = true;   /* standing stones called up by a cast, for as long as they stand (game/ringcast.js; Session 4071) */
    if (this.decks) for (const d of this.decks) if (d.push(p, r, feet, height)) hit = true;
    return hit;
  }
  // whether the middle of a standing body moved from x0, z0 to x1, z1 keeps clear of every wall (what stands from under
  // its knees to over its head) by `r` all the way: a body that only grazes one is put right by the wall itself, and one
  // whose middle goes into it, or past it, is through it
  clear(x0, z0, x1, z1, feet, height, skip, r = 0.12) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.08));
    for (let i = 1; i <= n; i++) if (!this.clearAt(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, feet, height, skip, r)) return false;
    return true;
  }
  clearAt(x, z, feet, height, skip, r) {
    for (let cz = Math.floor((z - r) / CELL); cz <= Math.floor((z + r) / CELL); cz++) for (let cx = Math.floor((x - r) / CELL); cx <= Math.floor((x + r) / CELL); cx++) {
      const a = this.grid.get(cx + ',' + cz); if (!a) continue;
      for (const it of a) {
        if (it === skip || it.dead || it.cam || it.y1 < feet + height || it.y0 > feet + 0.6) continue;
        const dx = x - it.x, dz = z - it.z;
        if (it.t === 2) { if (insidePrism(it, x, z, r)) return false; }
        else if (it.t === 0) { if (dx * dx + dz * dz < (it.r + r) * (it.r + r)) return false; }
        else { const lx = dx * it.c - dz * it.s, lz = dx * it.s + dz * it.c, qx = lx - Math.max(-it.hx, Math.min(it.hx, lx)), qz = lz - Math.max(-it.hz, Math.min(it.hz, lz)); if (qx * qx + qz * qz < r * r) return false; }
      }
    }
    return true;
  }
  /* whether a point is where no water comes though it lies under the water's top: inside a ship (world/deck.js; Session 3861) */
  dry(x, y, z) { if (this.decks) for (const d of this.decks) if (d.dry && d.dry(x, y, z)) return true; return false; }
  /* whether a point is in a hedge or a crown a place has built, which slows whoever falls through it (world/tops.js; Session 4085) */
  leaves(x, y, z) { const r = this.leafy && this.leafy.get(Math.floor(z) * 8192 + Math.floor(x)); return !!r && y > r[0] - 0.5 && y < r[1] + 0.2 && r[1] - r[0] > 0.3; }
  blocked(x, y, z, r = 0.12) {
    if (y < this.groundAt(x, z, y + 0.2) - 0.02) return true;
    if (this.roof && y > this.roof(x, z) - 0.15) return true;
    if (this.rock && this.rock.blocked(x, y, z)) return true;
    if (this.decks) for (const d of this.decks) if (d.blocked(x, y, z, r)) return true;
    const a = this.grid.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)); if (!a) return false;
    for (const it of a) {
      if (it.dead || y < it.y0 || y > it.y1 || it.soft || (it.tree && this.past)) continue; /* (`past`: the view of one who rides by at speed asks, and a trunk that goes by is nothing to it: actors/player.js; Session 4064) */
      const dx = x - it.x, dz = z - it.z;
      if (it.t === 2) { if (insidePrism(it, x, z, r)) return true; }
      else if (it.t === 0) { if (dx * dx + dz * dz < (it.r + r) * (it.r + r)) return true; }
      else { const lx = dx * it.c - dz * it.s, lz = dx * it.s + dz * it.c; if (Math.abs(lx) < it.hx + r && Math.abs(lz) < it.hz + r) return true; }
    }
    return false;
  }
  // how far along from o toward o+d*max is clear (for the camera's arm, and for sight)
  ray(ox, oy, oz, dx, dy, dz, max, step = 0.3) {
    for (let t = step; t <= max; t += step) if (this.blocked(ox + dx * t, oy + dy * t, oz + dz * t)) {
      let lo = t - step, hi = t;
      for (let i = 0; i < 4; i++) { const m = (lo + hi) / 2; if (this.blocked(ox + dx * m, oy + dy * m, oz + dz * m)) hi = m; else lo = m; }
      return lo;
    }
    return max;
  }
  /* every round thing standing within `r` of a place that a body there would meet, once each: `fn(it)` (a mount among trees: game/ride.js, `weave`; Session 4064) */
  rounds(x, z, r, feet, height, fn) {
    const n = this.asked = (this.asked || 0) + 1; for (let cz = Math.floor((z - r) / CELL); cz <= Math.floor((z + r) / CELL); cz++) for (let cx = Math.floor((x - r) / CELL); cx <= Math.floor((x + r) / CELL); cx++) {
      const a = this.grid.get(cx + ',' + cz); if (a) for (const it of a) if (it.t === 0 && it.ask !== n && !it.dead && !it.cam && it.y1 >= feet + 0.35 && it.y0 <= feet + height) { it.ask = n; fn(it); }
    }
  }
  /* (`step`: looked along as finely as that, and clear all the way: a lock's line; actors/sightline.js, Session 3896) */
  sight(ax, ay, az, bx, by, bz, step = 0) { const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz) || 1; return this.ray(ax, ay, az, dx / d, dy / d, dz / d, d, step || 0.6) >= (step ? d - 1e-3 : d - 0.6); }
}

/* `land`: the zone's ground is a surface with slopes and faces in it, and a body is held to the land's rules on it: a rise
   too steep to walk is a wall, and one in the air is stopped by ground over its feet (actors/actor.js). `solid`: ground
   at or over this height is rock, and nobody may stand in it (the crypt, whose walls are its ground: world/crypt.js,
   which gives the zone its ground when it is built). `roof`: a ceiling's height at a place, which stops the camera's arm. `via(a, b)`: where one at a must make for first to come at b, where something
   it cannot cross lies between them (a foe closing on its mark asks) */
export const Zones = { vale: new Zone('vale', (x, z) => Land.heightAt(x, z)), gate: new Zone('gate', () => 0), crypt: new Zone('crypt', () => 0) };
Zones.vale.land = true; Zones.vale.open = true;
/* `open`: the zone is a region's outdoors, under the sky: it has weather, a day and a night, water at y = 0 to swim in,
   and its ground is the land that is loaded (world/land.js). One a region (world/regions.js); the rest are rooms */
export function landZone(name) { const z = Zones[name] || (Zones[name] = new Zone(name, (x, z) => Land.heightAt(x, z))); z.land = true; z.open = true; return z; }
/* a room of a region made after the first two (world/gate2.js; Session 3437): its zone, with the ground its builder gives it */
export const roomZone = (name, ground = () => 0) => Zones[name] || (Zones[name] = new Zone(name, ground));
export const isOpen = (name) => !!(Zones[name] && Zones[name].open);
export const World = { zone: Zones.vale, name: 'vale' };
export function setZone(name) { World.zone = Zones[name]; World.name = name; }
