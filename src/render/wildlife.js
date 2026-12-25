/* global THREE */
// What lives in a region besides its hares, its flocks and its fish (render/life.js), each read from the region's own
// `life` table (Session 3493; the Deepwood's is world/woodlife.js). All of it is drawn and heard and nothing more: none
// of it is saved, hunted, solid or in anything's way, and no roll here decides an outcome.
//   deer         herds that graze, lift their heads and watch you, and bound away between the trunks (the body and the
//                gait of the deer you can hunt, actors/foes.js, with nothing of a foe behind them)
//   herons       one stands in the shallows and, when you come near, lifts off slowly and goes away down the water
//   pigeons      a few feed on the ground and clatter up into the trees when you come close
//   squirrels    one sits at the foot of a tree, runs up it when you come near, and keeps the trunk between you
//   dragonflies  hold and dart over the water's edge by day, worked out wholly in the shader
//   glow         fireflies and moths in the dark under great trees: a field that goes with the eye, in the shader
//   owl          crosses between great trees at dusk and by night, without a sound
//   calls        what is heard by place and hour: a lark, a crow, a woodpecker's knock, a raven
// And a stillness (`G.still`, 0 to 1): when what hunts in the wood by night is near, the small things stop a little
// before it could be seen. The fireflies go out, nothing calls, and the night's crickets fall silent (game/play.js).
import * as Land from '../world/land.js';
import { G, say } from '../game/ctx.js';
import { Zones } from '../world/collide.js';
import { U, HEAD, FOG, lambert, mergeGeos, paint } from './shared.js';
import { rng, lerp, smooth, clamp, damp, dampAngle } from '../core/util.js';
import { WolfAnim } from '../actors/foes.js';
import { buildDeer, deerPose } from '../actors/deer.js';
import { Fowl, heronGeo, owlGeo, pigeonGeo, squirrelGeo, boughGeo } from './fowl.js';
import { trunkAt } from '../world/trunks.js';
import { Livestock } from './livestock.js';   /* the farms' animals (Session 3586) */
import { grazed } from '../world/livestock.js';

const TAU = Math.PI * 2;
/* every number a first guess. A herd watches from `watch` m and bolts at `bolt` (or after `wait` s of being watched
   from nearer than three quarters of `watch`), runs until you are `safe` m off, and is drawn within `far` of the eye;
   crouched, you come to `creep` of those distances. A heron lifts at `heron` m, pigeons at `pigeon`, a squirrel climbs
   at `squirrel` and comes down when you have been `calm` m off for a while. `still`: how near what hunts must be for
   the wood to go quiet; `owl`: seconds between its crossings */
export const WILD = { watch: 32, bolt: 18, wait: 7, safe: 80, far: 190, creep: 0.55, run: 8.4, walk: 1.1, heron: 24, pigeon: 13, squirrel: 11, calm: 24, still: 95, owl: [24, 50] };

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3();
const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
const yawTo = (dx, dz) => Math.atan2(-dx, -dz);
/* how big each is drawn against the shape it was made at, and how it moves: a heron's one step and how long it takes; a
   squirrel's burst; the owl's flight, and its boughs (how high on the trunk, how long, how many at most) */
const HERON = { size: 1.15, step: 0.24, stepT: 1.5 }, PIGEON = { size: 1.2 }, SQUIRREL = { size: 1.3, run: 3.4 }, OWL = { size: 1.3, speed: 7.2, lift: 0.045, high: [4.2, 6.2], bough: [1.5, 2.1], most: 160 };

// ---- the ground: is anything solid standing at (x, z), and may a deer or a pigeon stand there
function trunk(Z, x, z, pad) {
  const cx = Math.floor(x / 8), cz = Math.floor(z / 8);
  for (let j = cz - 1; j <= cz + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) { const a = Z.grid.get(i + ',' + j); if (a) for (const it of a) if (it.t === 0 && Math.hypot(x - it.x, z - it.z) < it.r + pad) return true; }
  return false;
}
function stands(Z, x, z, pad = 0.5) {
  if (Math.abs(x) > 960 || Math.abs(z) > 960) return false;
  const h = Land.heightAt(x, z);
  return h > Land.waterAt(x, z) + 0.15 && Land.slopeAt(x, z) < 0.75 && !trunk(Z, x, z, pad);
}
/* the nearest place to (x, z) that `ok` takes, looked for in rings out to `far` */
function seek(x, z, far, ok, step = 1.5) {
  if (ok(x, z)) return [x, z];
  for (let r = step; r <= far; r += step) for (let k = 0, n = Math.ceil(TAU * r / step); k < n; k++) { const a = k / n * TAU + r, qx = x + Math.cos(a) * r, qz = z + Math.sin(a) * r; if (ok(qx, qz)) return [qx, qz]; }
  return null;
}

// ---- deer
const COATS = [{ fur: 0x8a623c, dark: 0x5a3e26 }, { fur: 0x94703f, dark: 0x60452a }, { fur: 0x7d5a38, dark: 0x4e3722 }];
class Herd {
  constructor(scene, h, region) {
    this.h = h; this.cx = h.x; this.cz = h.z; this.mode = 'calm'; this.t = 0; this.deer = []; this.shown = false; this.moved = false; this.Z = Zones[region];
    const R = rng('wildlife:herd:' + h.id);
    /* who is in it: a stag, does and a fawn in a herd of four or more, does and a fawn in a smaller one (or the table's `roles`) */
    const roles = h.roles || (h.n >= 4 ? ['stag', 'doe', 'doe', 'fawn'] : ['doe', 'doe', 'fawn']);
    for (let i = 0; i < h.n; i++) {
      const kind = roles[i] || 'doe', stag = kind === 'stag', T = rng('wildlife:deer:' + h.id + ':' + i);
      const at = seek(h.x + R.range(-6, 6), h.z + R.range(-6, 6), 12, (x, z) => stands(this.Z, x, z, 1)) || [h.x, h.z];
      const rig = buildDeer({ ...R.pick(COATS), kind }), anim = new WolfAnim(rig, stag ? 1.1 : kind === 'fawn' ? 0.6 : R.range(0.92, 0.98), T); anim.post = deerPose;
      rig.root.visible = false; scene.add(rig.root);
      this.deer.push({ kind, chew: 0, rig, anim, x: at[0], z: at[1], y: 0, yaw: R.range(0, TAU), v: 0, goal: null, t: R.range(0, 6), graze: true, T, hx: at[0], hz: at[1], st: { zone: region, mode: 'move', vx: 0, vz: 0, vy: 0 } });
    }
    for (const d of this.deer) if (d.kind === 'fawn') d.mother = this.deer.find((m) => m.kind === 'doe') || null;
  }
  show(v) { if (this.shown === v) return; this.shown = v; for (const d of this.deer) d.rig.root.visible = v; }
  /* back where they live, at rest: done only when nobody is near enough to see it */
  home() { this.cx = this.h.x; this.cz = this.h.z; this.mode = 'calm'; this.moved = false; for (const d of this.deer) { d.x = d.hx; d.z = d.hz; d.goal = null; d.v = 0; } }
  update(dt, eye, p) {
    const far = Math.hypot(this.cx - eye.x, this.cz - eye.z);
    if (far > WILD.far) { this.show(false); if (this.mode === 'watch') this.mode = 'calm'; if (this.moved && far > WILD.far + 70) this.home(); return; }
    this.show(true);
    const Z = this.Z, k = p && p.sneak ? WILD.creep : 1; let pd = 1e9;
    if (p && !p.dead) for (const d of this.deer) pd = Math.min(pd, Math.hypot(d.x - p.pos.x, d.z - p.pos.z));
    /* one who was not here a moment ago (a door, a jump-in) is not one they were watching */
    if (p) { if (this.mode === 'watch' && this.px !== undefined && Math.hypot(p.pos.x - this.px, p.pos.z - this.pz) > 25) this.mode = 'calm'; this.px = p.pos.x; this.pz = p.pos.z; }
    if (this.mode === 'calm') { if (pd < WILD.watch * k) { this.mode = 'watch'; this.t = 0; } }
    else if (this.mode === 'watch') {
      this.t += dt;
      if (pd < WILD.bolt * k || (this.t > WILD.wait && pd < WILD.watch * k * 0.75)) { this.mode = 'flee'; this.t = 0; this.moved = true; say('deer_bleat', _p.set(this.deer[0].x, this.deer[0].y + 1, this.deer[0].z), 0.5); }
      else if (pd > WILD.watch * k + 8) this.mode = 'calm';
    } else if ((this.t += dt) > 2 && pd > WILD.safe) {
      this.mode = 'calm'; let sx = 0, sz = 0; for (const d of this.deer) { sx += d.x; sz += d.z; d.goal = null; d.t = d.T.range(1, 4); }
      this.cx = sx / this.deer.length; this.cz = sz / this.deer.length;
    }
    for (const d of this.deer) {
      let want = d.yaw, speed = 0;
      d.chew = Math.max(0, d.chew - dt);
      if (this.mode === 'calm') {
        d.t -= dt;
        /* a fawn keeps by its mother: when she has gone a few steps off it trots after her */
        if (d.mother && !d.goal && Math.hypot(d.mother.x - d.x, d.mother.z - d.z) > 3.5) { const a = d.T() * TAU; d.goal = [d.mother.x + Math.cos(a) * 1.6, d.mother.z + Math.sin(a) * 1.6]; d.quick = true; }
        if (d.t <= 0) {
          /* it comes up from the grass chewing */
          if (d.graze && !d.goal) d.chew = d.T.range(2.5, 6);
          d.t = d.T.range(3, 10); d.graze = d.T() < 0.7; d.goal = null; d.quick = false; if (d.chew > 0) d.graze = false;
          if (d.T() < 0.5) { const a = d.T() * TAU, r = 2 + d.T() * 6, gx = this.cx + Math.cos(a) * r, gz = this.cz + Math.sin(a) * r; if (stands(Z, gx, gz, 1)) d.goal = [gx, gz]; }
        }
        if (d.goal) { const dx = d.goal[0] - d.x, dz = d.goal[1] - d.z; if (Math.hypot(dx, dz) < 0.6) d.goal = null; else { want = yawTo(dx, dz); speed = d.quick ? 2.3 : WILD.walk; } }
      } else if (this.mode === 'watch') want = yawTo(p.pos.x - d.x, p.pos.z - d.z);
      else {
        /* away from you, each turned aside until the next strides are clear of trunks, water and a steep bank */
        const away = yawTo(d.x - p.pos.x, d.z - p.pos.z); want = away; speed = WILD.run * (0.9 + 0.15 * (d.T.s || (d.T.s = d.T())));
        for (const o of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2]) {
          const a = away + o, fx = -Math.sin(a), fz = -Math.cos(a);
          if (stands(Z, d.x + fx * 2.5, d.z + fz * 2.5, 0.7) && stands(Z, d.x + fx * 6, d.z + fz * 6, 0.5)) { want = a; break; }
        }
      }
      d.yaw = dampAngle(d.yaw, want, this.mode === 'flee' ? 7 : 3.5, dt); d.v = damp(d.v, speed, this.mode === 'flee' ? 5 : 3, dt);
      const s = d.st, vx = -Math.sin(d.yaw) * d.v, vz = -Math.cos(d.yaw) * d.v, nx = d.x + vx * dt, nz = d.z + vz * dt;
      if (d.v < 0.05 || !trunk(Z, nx, nz, 0.3)) { d.x = nx; d.z = nz; }
      d.y = Land.heightAt(d.x, d.z);
      s.x = d.x; s.y = d.y; s.z = d.z; s.yaw = d.yaw; s.vx = vx; s.vz = vz; s.alert = this.mode !== 'calm'; s.flee = this.mode === 'flee'; s.graze = this.mode === 'calm' && !d.goal && d.graze; s.chew = this.mode !== 'flee' && d.chew > 0;
      s.look = this.mode === 'watch' && p ? p.headPos(_v) : null;
      d.anim.update(dt, s);
    }
  }
}

// ---- dragonflies and the glow under the trees: each one draw, moved wholly in the shader
const FLY_VERT = /* glsl */`
${HEAD}
uniform float uDay;
attribute vec4 aHome;    // where its ground is: x, the water's height, z, and how far it ranges
attribute vec3 aSeed;    // phase, how often it darts, colour
attribute float aPart;   // 0 the body, 1 and -1 the wings of each side
varying vec3 vW; varying float vPart; varying float vHue;
vec3 h3(float n){ return fract(sin(vec3(n * 12.9898, n * 78.233, n * 37.719)) * 43758.5453) * 2.0 - 1.0; }
void main(){
  float t = uTime * aSeed.y + aSeed.x * 31.0, n = floor(t), f = fract(t), go = smoothstep(0.72, 1.0, f);
  vec3 a = h3(n + aSeed.x * 17.0), b = h3(n + 1.0 + aSeed.x * 17.0);
  vec3 o = mix(a, b, go) * vec3(aHome.w, 0.45, aHome.w);
  vec3 p = vec3(aHome.x, aHome.y + 0.75, aHome.z) + o + vec3(0.0, sin(uTime * 3.1 + aSeed.x * 40.0) * 0.03, 0.0);
  // it faces the way of its last dart, and of this one once it has begun
  vec2 d0 = a.xz - h3(n - 1.0 + aSeed.x * 17.0).xz, d1 = b.xz - a.xz;
  vec2 fwd = normalize(mix(d0, d1, smoothstep(0.7, 0.8, f)) + vec2(1e-4, 0.0));
  vec3 v = position * 1.4;
  // the wings are a blur: they beat faster than they can be drawn, so they flick between up and down
  v.y += abs(v.x) * 0.5 * sin(uTime * 55.0 + aSeed.x * 90.0 + aPart) * abs(aPart);
  vec3 w = p + vec3(-fwd.y, 0.0, fwd.x) * v.x + vec3(0.0, v.y, 0.0) - vec3(fwd.x, 0.0, fwd.y) * v.z;
  vW = w; vPart = abs(aPart); vHue = aSeed.z;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  if (uDay * step(uRain * 0.9, fract(aSeed.x * 13.7) + 0.2) < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const FLY_FRAG = /* glsl */`
${HEAD}
${FOG}
varying vec3 vW; varying float vPart; varying float vHue;
void main(){
  vec3 body = vHue < 0.34 ? vec3(0.03, 0.22, 0.5) : vHue < 0.67 ? vec3(0.05, 0.3, 0.12) : vec3(0.5, 0.07, 0.03);
  vec3 alb = mix(body, vec3(0.3, 0.35, 0.37), vPart);
  vec3 col = alb * (uSkyColor * 0.8 + uSunColor * (0.5 + 0.9 * vPart));
  gl_FragColor = vec4(applyFog(col, vW), 1.0);
}`;
const GLOW_VERT = /* glsl */`
${HEAD}
uniform vec3 uEye; uniform float uBase; uniform float uShow; uniform float uCell;
attribute vec4 aSeed;    // where in the cell, three ways, and its phase; a moth's phase is over 1
varying vec2 vUv; varying float vLit; varying float vMoth;
void main(){
  float ph = fract(aSeed.w), moth = step(1.0, aSeed.w), t = uTime;
  // most keep low, over the fern; a few are up among the boughs
  vec3 w = vec3(aSeed.x * uCell, 0.25 + pow(aSeed.y, 2.4) * 3.6, aSeed.z * uCell);
  // a firefly wanders: two slow turns of different lengths, so that it never comes round the same way twice
  w.xz += vec2(sin(t * 0.13 + ph * 37.0) + 0.6 * sin(t * 0.31 + ph * 11.0), cos(t * 0.11 + ph * 23.0) + 0.6 * cos(t * 0.27 + ph * 71.0)) * 1.7;
  w.y += sin(t * 0.23 + ph * 51.0) * 0.3;
  // its light swells in a breath, holds, and dies away slowly, and then it is dark for some seconds; each keeps a time
  // of its own. While it is lit it climbs a hand's breadth, as they do
  float per = 3.4 + 4.6 * fract(ph * 5.3), u = fract(t / per + ph * 13.0);
  float lit = smoothstep(0.0, 0.07, u) * (1.0 - smoothstep(0.11, 0.4, u));
  w.y += smoothstep(0.0, 0.4, u) * 0.3 - smoothstep(0.4, 1.0, u) * 0.3;
  // a moth blunders about
  w += moth * vec3(sin(t * 5.1 + ph * 60.0), sin(t * 7.3 + ph * 20.0) * 0.6 + 1.0, cos(t * 4.3 + ph * 80.0)) * 0.45;
  // the field goes with the eye: each keeps its place in the world and is met again a cell on
  vec2 rel = mod(w.xz - uEye.xz + uCell * 0.5, uCell) - uCell * 0.5;
  vec3 p = vec3(uEye.x + rel.x, uBase + w.y, uEye.z + rel.y);
  float edge = 1.0 - smoothstep(uCell * 0.36, uCell * 0.5, length(rel));
  float mine = step(fract(ph * 7.7), uShow * 1.02);          // they come and go one by one, not all together
  vLit = mix(lit, 0.5 + 0.5 * abs(sin(t * 21.0 + ph * 9.0)), moth) * edge * mine; vMoth = moth; vUv = position.xy;
  float size = mix(0.13 + 0.05 * lit, 0.06, moth);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  mv.xy += position.xy * size * vec2(mix(1.0, 0.45 + 0.55 * abs(sin(t * 21.0 + ph * 9.0)), moth) * (1.0 + moth), 1.0);
  gl_Position = projectionMatrix * mv;
  if (vLit < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const GLOW_FRAG = /* glsl */`
uniform vec3 uFire; uniform vec3 uMoth;
varying vec2 vUv; varying float vLit; varying float vMoth;
void main(){
  // a small bright body and a soft light about it
  float r = length(vUv), halo = max(0.0, 1.0 - r), core = smoothstep(0.24, 0.0, r);
  vec3 col = mix(uFire * (halo * halo * 0.45 + core * 2.6), uMoth * smoothstep(1.0, 0.6, r), vMoth) * vLit;
  gl_FragColor = vec4(col, 1.0);
}`;

export class Wilds {
  static wanted(T) { return !!(T.deer || T.herons || T.pigeons || T.squirrels || T.dragonflies || T.glow || T.owl || T.calls || T.stock); }
  constructor(scene, T, region) {
    this.T = T; this.region = region; this.Z = Zones[region]; this.still = 0; this.place = null; this.deep = 0; this.tick = 0; this.near = 1e9;
    const R = rng('wildlife:' + region), Z = this.Z;
    this.stock = T.stock ? new Livestock(scene, T.stock, region) : null;   /* sheep, cattle and hens, on the farms' own ground (render/livestock.js; Session 3586) */
    this.herds = (T.deer || []).map((h) => new Herd(scene, h, region));

    // -- herons: each stood in the nearest shallows to where the table says
    this.herons = [];
    for (const h of T.herons || []) {
      const at = seek(h.x, h.z, 30, (x, z) => { const d = Land.waterAt(x, z) - Land.heightAt(x, z); return d > 0.1 && d < 0.32; }, 1);
      if (at) this.herons.push({ hx: at[0], hz: at[1], x: at[0], z: at[1], y: Land.heightAt(at[0], at[1]), hy: Land.heightAt(at[0], at[1]), yaw: h.yaw ?? R.range(0, TAU), hyaw: 0, mode: 'stand', t: 0, spread: 0, v: 0, ph: R.range(0, TAU), wait: R.range(3, 9), act: null, near: h.near || WILD.heron });
    }
    for (const h of this.herons) h.hyaw = h.yaw;
    if (this.herons.length) this.heronMesh = new Fowl(scene, heronGeo(), this.herons.length, 'herons');

    // -- pigeons: a few together on open ground
    this.pigeons = [];
    (T.pigeons || []).forEach((g, gi) => {
      const c = seek(g.x, g.z, 30, (x, z) => stands(Z, x, z, 2.5) && Land.slopeAt(x, z) < 0.3); if (!c) return;
      const grp = { x: c[0], z: c[1], mode: 'feed', t: 0, birds: [] };
      for (let i = 0; i < g.n; i++) {
        const at = seek(c[0] + R.range(-2.5, 2.5), c[1] + R.range(-2.5, 2.5), 6, (x, z) => stands(Z, x, z, 0.4)) || c;
        const b = { g: grp, hx: at[0], hz: at[1], x: at[0], z: at[1], y: 0, yaw: R.range(0, TAU), t: R.range(0, 3), peck: 0, wait: 0, v: 0, vy: 0, spread: 0, ph: R.range(0, TAU), R: rng('wildlife:pigeon:' + gi + ':' + i), shown: true };
        grp.birds.push(b); this.pigeons.push(b);
      }
      (this.flights || (this.flights = [])).push(grp);
    });
    if (this.pigeons.length) this.pigeonMesh = new Fowl(scene, pigeonGeo(), this.pigeons.length, 'pigeons');

    // -- squirrels: each has a tree, the stoutest plain one near where the table says
    this.squirrels = [];
    const taken = new Set();
    for (const q of (T.squirrels || [])) {
      const near = G.flora.trees.filter((t) => !t.top && t.r > 0.28 && t.r < 0.9 && Math.hypot(t.x - q[0], t.z - q[1]) < q[2] && !taken.has(t)).sort((a, b) => Math.hypot(a.x - q[0], a.z - q[1]) - Math.hypot(b.x - q[0], b.z - q[1]));
      for (const t of near.slice(0, q[3] || 2)) {
        taken.add(t);
        this.squirrels.push({ tx: t.x, tz: t.z, ty: Land.heightAt(t.x, t.z), r: t.r - 0.1, a: R.range(0, TAU), out: R.range(0.5, 1.3), h: 0, mode: 'ground', t: R.range(0, 4), calm: 0, up: 0, top: R.range(4.2, 6.5), yaw: 0, sit: 0, hop: 0, R: rng('wildlife:squirrel:' + this.squirrels.length) });
      }
    }
    if (this.squirrels.length) {
      this.squirrelMesh = new Fowl(scene, squirrelGeo(), this.squirrels.length, 'squirrels');
    }
    this._o = { alt: 0, tuck: 0, step: 0, stride: 0, turn: 0, roll: 0 };

    // -- the owl: one, and only ever crossing
    if (T.owl) {
      this.owlMesh = new Fowl(scene, owlGeo(), 1, 'owl', OWL.lift); this.owl = { on: false, at: null, t: T.owl.first ?? 8, s: 0 };
      /* its boughs: a dead limb low on every other great tree, on the side away from the next trunk, where it sits */
      this.perches = [];
      const Gs = (G.flora.greats || []).filter((g, i) => g.t && i % 2 === 0).slice(0, OWL.most), c = {};
      for (const g of Gs) {
        const r = rng('wildlife:bough:' + Math.round(g.x) + ':' + Math.round(g.z)), y = g.t.y + lerp(OWL.high[0], OWL.high[1], r()), len = lerp(OWL.bough[0], OWL.bough[1], r()); let a = r() * TAU;
        for (let k = 0; k < 6 && G.flora.greatNear(g.x + Math.cos(a) * 4, g.z + Math.sin(a) * 4, 0.5) && k < 5; k++) a += 1.05;
        trunkAt(g, y, c); const ux = Math.cos(a), uz = Math.sin(a), bx = c.x + ux * (c.r - 0.15), bz = c.z + uz * (c.r - 0.15), sit = 0.15 + len * 0.62;
        this.perches.push({ bx, bz, by: y, ux, uz, len: len + 0.15, x: bx + ux * sit, z: bz + uz * sit, y: y + 0.07 + sit * 0.12, yaw: yawTo(ux, uz) + (r() < 0.5 ? 1 : -1) * (Math.PI / 2 + r() * 0.5 - 0.25) });
      }
      if (this.perches.length) {
        const B = this.boughs = new THREE.InstancedMesh(boughGeo(), lambert({ vertexColors: true }, { key: 'bough' }), this.perches.length); B.name = 'owl boughs'; B.visible = false;
        this.perches.forEach((b, i) => { _e.set(0.12, yawTo(b.ux, b.uz), 0); B.setMatrixAt(i, _m.compose(_p.set(b.bx, b.by, b.bz), _q.setFromEuler(_e), _s.set(1, 1, b.len))); });
        B.computeBoundingSphere(); scene.add(B);
      }
    }

    // -- dragonflies over the water's edge
    if (T.dragonflies && T.dragonflies.length) {
      const body = new THREE.BoxGeometry(0.014, 0.014, 0.11).toNonIndexed(), head = new THREE.BoxGeometry(0.024, 0.02, 0.02).toNonIndexed(); head.translate(0, 0, -0.06);
      const pos = [...body.attributes.position.array, ...head.attributes.position.array], part = new Array(pos.length / 3).fill(0);
      for (const sd of [1, -1]) for (const z of [-0.03, 0.0]) { pos.push(0, 0.008, z - 0.012, sd * 0.1, 0.008, z - 0.022, sd * 0.1, 0.008, z + 0.012, 0, 0.008, z - 0.012, sd * 0.1, 0.008, z + 0.012, 0, 0.008, z + 0.008); for (let i = 0; i < 6; i++) part.push(sd * (z < -0.01 ? 1 : 1.7)); }
      const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
      const home = [], seed = [];
      for (const d of T.dragonflies) {
        const at = seek(d.x, d.z, 40, (x, z) => { const k = Land.waterAt(x, z) - Land.heightAt(x, z); return k > 0.05 && k < 0.5; }, 1.5); if (!at) continue;
        for (let i = 0; i < d.n; i++) { home.push(at[0] + R.range(-4, 4), Land.waterAt(at[0], at[1]), at[1] + R.range(-4, 4), R.range(1.6, 3.2)); seed.push(R(), R.range(0.5, 1.1), R()); }
      }
      q.setAttribute('aHome', new THREE.InstancedBufferAttribute(new Float32Array(home), 4)); q.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(seed), 3));
      q.instanceCount = seed.length / 3;
      const fu = { uDay: { value: 1 } }; for (const k in U) fu[k] = U[k];
      this.flies = new THREE.Mesh(q, new THREE.ShaderMaterial({ vertexShader: FLY_VERT, fragmentShader: FLY_FRAG, uniforms: fu, side: THREE.DoubleSide }));
      this.flies.frustumCulled = false; this.flies.name = 'dragonflies'; this.flies.visible = false; this.flyAt = home;
      if (q.instanceCount) scene.add(this.flies); else this.flies = null;
    }

    // -- the glow under the trees
    if (T.glow) {
      const n = T.glow.n, q = new THREE.InstancedBufferGeometry(), seed = [];
      q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
      for (let i = 0; i < n; i++) seed.push(R(), R(), R(), R() * 0.999 + (i < T.glow.moths ? 1 : 0));
      q.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(seed), 4)); q.instanceCount = n;
      this.glowU = { uTime: U.uTime, uEye: { value: new THREE.Vector3() }, uBase: { value: 0 }, uShow: { value: 0 }, uCell: { value: T.glow.cell }, uFire: { value: new THREE.Color().setRGB(...T.glow.fire) }, uMoth: { value: new THREE.Color().setRGB(...T.glow.moth) } };
      this.glow = new THREE.Mesh(q, new THREE.ShaderMaterial({ vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG, uniforms: this.glowU, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      this.glow.frustumCulled = false; this.glow.name = 'fireflies'; this.glow.visible = false; this.glow.renderOrder = 7; scene.add(this.glow);
    }
    this.callT = {};
    /* where the grass is kept short, as it is round a hare's home, so that what is small on the ground is seen in it */
    this.lawns = [...this.squirrels.map((q) => ({ x: q.tx, z: q.tz, r: 4.5 })), ...grazed(T.stock || []), ...(this.flights || []).map((g) => ({ x: g.x, z: g.z, r: 7 }))];
  }

  hideAll() {
    for (const h of this.herds) h.show(false);
    if (this.stock) this.stock.hide();
    for (const k of ['heronMesh', 'pigeonMesh', 'owlMesh', 'squirrelMesh']) if (this[k]) this[k].mesh.visible = false;
    for (const k of ['flies', 'glow', 'boughs']) if (this[k]) this[k].visible = false;
  }

  /* shown: this region's outdoors is in view; p: the player once the game has begun */
  update(dt, camera, p, shown, night, fx) {
    if (!shown) { if (this.was) { this.hideAll(); this.was = false; this.still = 0; if (G.still) G.still = 0; } return; }
    this.was = true;
    const eye = camera.position, T = this.T, rain = U.uRain.value || 0, day = night < 0.5;
    // twice a second: what kind of place this is, how deep under great trees, and whether what hunts is near
    if ((this.tick -= dt) <= 0) {
      this.tick = 0.5;
      const at = p ? p.pos : eye;
      this.place = T.where ? T.where(at.x, at.z) : null; this.deepK = T.deep ? T.deep(at.x, at.z) : 0;
      this.near = 1e9;
      if (p && T.hunters) for (const f of G.foes) if (!f.dead && f.zone === this.region && T.hunters.includes(f.type)) this.near = Math.min(this.near, f.dist(p));
    }
    this.deep = damp(this.deep, this.deepK || 0, 1.2, dt);
    /* the stillness: it falls in a second and a half, and lifts slowly after */
    const quiet = this.near < WILD.still ? 1 : 0; this.still = clamp(this.still + (quiet ? dt / 1.5 : -dt / 7), 0, 1); G.still = this.still;

    for (const h of this.herds) h.update(dt, eye, p);
    if (this.stock) this.stock.update(dt, camera, p, night);
    if (this.boughs) this.boughs.visible = true;
    if (this.heronMesh) this.updateHerons(dt, eye, p, fx);
    if (this.pigeonMesh) this.updatePigeons(dt, eye, p);
    if (this.squirrelMesh) this.updateSquirrels(dt, eye, p);
    if (this.owlMesh) this.updateOwl(dt, camera, p, night, rain);
    if (this.flies) { let d = 1e9; for (let i = 0; i < this.flyAt.length; i += 4) d = Math.min(d, Math.abs(this.flyAt[i] - eye.x) + Math.abs(this.flyAt[i + 2] - eye.z)); this.flies.visible = d < 130 && night < 0.6; this.flies.material.uniforms.uDay.value = night < 0.35 ? 1 : 0; }
    if (this.glow) {
      const k = this.deep * smooth(0.1, 0.5, night) * (1 - rain) * (1 - this.still);
      this.glow.visible = k > 0.01;
      if (k > 0.01) { const u = this.glowU; u.uShow.value = k; u.uEye.value.copy(eye); u.uBase.value = damp(u.uBase.value || eye.y, Land.heightAt(eye.x, eye.z), 2, dt); if (Math.abs(u.uBase.value - eye.y) > 30) u.uBase.value = Land.heightAt(eye.x, eye.z); }
    }
    if (p && T.calls) this.calls(dt, p, day, rain);
  }

  /* what is heard, by the kind of place you stand in: each call of the table's on a clock of its own, from somewhere
     off among the trees or overhead. Nothing calls in the stillness, little in rain, and the day's callers not at night */
  calls(dt, p, day, rain) {
    const list = this.T.calls[this.place]; if (!list) return;
    for (const c of list) {
      const key = this.place + ':' + c.name;
      if (this.callT[key] === undefined) this.callT[key] = c.every[0] * (0.3 + Math.random() * 0.7);
      if ((this.callT[key] -= dt) > 0) continue;
      this.callT[key] = lerp(c.every[0], c.every[1], Math.random());
      if (this.still > 0.2 || (c.night ? day : !day) || Math.random() < rain * 0.8) continue;
      /* a lark's song comes from a lark: the nearest one that is up, and none sings when none is */
      if (c.name === 'lark') { const at = larkUp(p.pos, _p); if (at) say(c.name, at, c.vol || 1); continue; }
      const a = Math.random() * TAU, d = lerp(c.far[0], c.far[1], Math.random());
      say(c.name, _p.set(p.pos.x + Math.cos(a) * d, p.pos.y + (c.up || 4), p.pos.z + Math.sin(a) * d), c.vol || 1);
    }
  }

  /* A heron stands for a long time with only its head turning; now and then it takes one slow step; now and then it
     strikes at a fish. Come near and it is up: the wings first, the legs hanging and the neck out, and only when it
     has way on are the legs laid out behind and the neck drawn back onto the shoulders */
  updateHerons(dt, eye, p, fx) {
    let any = false; const t = U.uTime.value, M = this.heronMesh, o = this._o;
    this.herons.forEach((h, i) => {
      const far = Math.hypot(h.x - eye.x, h.z - eye.z), pd = p ? Math.hypot(h.x - p.pos.x, h.z - p.pos.z) : 1e9;
      if (h.mode === 'stand') {
        if (far > 260) { M.hide(i); return; }
        if (p && !p.dead && pd < h.near * (p.sneak ? WILD.creep : 1)) {
          /* up and away along the water, whichever way is from you */
          h.mode = 'fly'; h.t = 0; h.v = 0; h.act = null; say('heron_cry', _p.set(h.x, h.y + 1, h.z), 1);
          const W = this.T.water, d = W ? W.dir(h.x, h.z) : [1, 0], sgn = (h.x - p.pos.x) * d[0] + (h.z - p.pos.z) * d[1] >= 0 ? 1 : -1; h.dir = yawTo(d[0] * sgn, d[1] * sgn);
        }
        h.spread = damp(h.spread, 0, 4, dt);
        if (!h.act && (h.wait -= dt) <= 0) {
          h.wait = 5 + Math.random() * 9;
          if (Math.random() < 0.45) h.act = { k: 'strike', t: 0 };
          else {
            /* one step, if the water a step on is still the shallows; else it turns a little where it stands */
            const nx = h.x - Math.sin(h.yaw) * HERON.step, nz = h.z - Math.cos(h.yaw) * HERON.step, d = Land.waterAt(nx, nz) - Land.heightAt(nx, nz);
            if (d > 0.08 && d < 0.34 && Math.hypot(nx - h.hx, nz - h.hz) < 4) h.act = { k: 'step', t: 0, x0: h.x, z0: h.z, x1: nx, z1: nz, sd: (h.foot = -(h.foot || 1)) };
            else { h.yaw += (Math.random() < 0.5 ? 1 : -1) * 0.9; h.wait = 2; }
          }
        }
        let alt = 0, step = 0, stride = 0, turn = Math.sin(t * 0.23 + h.ph) * 0.5 + Math.sin(t * 0.61 + h.ph * 2) * 0.15;
        const A = h.act;
        if (A && A.k === 'strike') {
          /* it leans and draws a bead for a second, stabs in a tenth of one, holds, and comes up slowly */
          A.t += dt; const T = A.t;
          alt = T < 1.1 ? 0.22 * smooth(0, 1.1, T) : T < 1.22 ? lerp(0.22, 1, (T - 1.1) / 0.12) : T < 1.6 ? 1 : 1 - smooth(1.6, 2.7, T);
          if (!A.hit && T >= 1.22) { A.hit = true; const hx = h.x - Math.sin(h.yaw) * 0.72, hz = h.z - Math.cos(h.yaw) * 0.72; if (fx && far < 90) { const was = fx.wy; fx.wy = Land.waterAt(hx, hz); fx.ripple(hx, hz, 0.5, 12); fx.wy = was; } }
          if (T > 2.7) h.act = null; turn *= 1 - alt;
        } else if (A) {
          A.t += dt; const k = clamp(A.t / HERON.stepT, 0, 1), e = k * k * (3 - 2 * k);
          h.x = lerp(A.x0, A.x1, e); h.z = lerp(A.z0, A.z1, e); h.y = Land.heightAt(h.x, h.z);
          step = (A.sd > 0 ? 0 : Math.PI) + (k - 0.5) * Math.PI; stride = Math.sin(k * Math.PI);   /* the one leg lifted and carried through */
          if (k >= 1) h.act = null;
        }
        o.alt = alt; o.tuck = 0; o.step = step; o.stride = stride; o.turn = turn; o.roll = 0;
        M.set(i, h.x, h.y, h.z, h.yaw, 0, HERON.size, 0, h.spread, o); any = true;
      } else if (h.mode === 'fly') {
        h.t += dt; h.spread = damp(h.spread, 1, 5, dt); h.v = damp(h.v, 8.5, 0.45, dt); h.yaw = dampAngle(h.yaw, h.dir, 1.3, dt);
        h.x -= Math.sin(h.yaw) * h.v * dt; h.z -= Math.cos(h.yaw) * h.v * dt;
        h.y = Math.max(h.y + Math.min(1.9, 0.35 + h.t * 0.5) * dt * (h.y - h.hy < 11 ? 1 : 0), Land.heightAt(h.x, h.z) + 2.5 * smooth(0, 3, h.t));
        /* slow deep beats, deepest as it heaves itself up; the body steep at first and levelling as it gets way on */
        const heave = 1 - smooth(1, 5, h.t);
        o.alt = 0; o.tuck = smooth(1.6, 3.6, h.t); o.step = 0; o.stride = 0; o.turn = 0; o.roll = 0;
        M.set(i, h.x, h.y, h.z, h.yaw, 0.5 * heave, HERON.size, Math.sin(h.t * (5.4 + 1.4 * heave)) * (0.5 + 0.25 * heave) + 0.08, h.spread, o); any = true;
        if (h.t > 6 && far > 170) h.mode = 'gone';
      } else {
        M.hide(i);
        /* back to its stand when nobody is near enough to see it come */
        if (Math.hypot(h.hx - eye.x, h.hz - eye.z) > 140 && (!p || Math.hypot(h.hx - p.pos.x, h.hz - p.pos.z) > 140)) { h.mode = 'stand'; h.x = h.hx; h.z = h.hz; h.y = h.hy; h.yaw = h.hyaw; h.spread = 0; h.act = null; }
      }
    });
    M.done(any);
  }

  /* Woodpigeons feed in a loose party: a few steps with the head going, a stop, a peck. Put up, they go all but at
     once, near straight up on wings that clap, each bird's own clap heard, and are over the trees in three seconds */
  updatePigeons(dt, eye, p) {
    let any = false; const Z = this.Z, M = this.pigeonMesh, o = this._o; o.alt = 0; o.roll = 0;
    for (const g of this.flights) {
      const far = Math.hypot(g.x - eye.x, g.z - eye.z), pd = p && !p.dead ? Math.hypot(g.x - p.pos.x, g.z - p.pos.z) : 1e9;
      if (g.mode === 'feed' && pd < WILD.pigeon * (p.sneak ? WILD.creep : 1) + 2) {
        g.mode = 'up'; g.t = 0; say('pigeon_clap', _p.set(g.x, Land.heightAt(g.x, g.z) + 1.5, g.z), 1);
        const away = yawTo(g.x - p.pos.x, g.z - p.pos.z);
        for (const b of g.birds) { b.wait = b.R.range(0, 0.22); b.dir = away + b.R.range(-0.7, 0.7); b.v = 0; b.vy = 0; b.fly = 0; b.clap = b.R() < 0.6; b.rise = b.R.range(5.5, 7.5); }
      } else if (g.mode === 'up') { g.t += dt; if (g.t > 9 || (g.t > 3 && g.birds.every((b) => Math.hypot(b.x - eye.x, b.z - eye.z) > 95))) { g.mode = 'gone'; g.t = 0; } }
      else if (g.mode === 'gone') { g.t += dt; if (g.t > 20 && far > 75 && pd > 75) { g.mode = 'feed'; for (const b of g.birds) { b.x = b.hx; b.z = b.hz; b.spread = 0; b.t = b.R.range(0, 3); } } }
    }
    this.pigeons.forEach((b, i) => {
      const g = b.g;
      if (g.mode === 'gone' || Math.hypot(b.x - eye.x, b.z - eye.z) > 170) { M.hide(i); return; }
      any = true;
      if (g.mode === 'feed') {
        /* it walks a few steps, stops, and pecks */
        b.t -= dt; b.y = Land.heightAt(b.x, b.z);
        if (b.t <= 0) { b.t = b.R.range(0.8, 3.5); b.peck = b.R() < 0.6 ? 0.5 : 0; b.walk = b.peck ? 0 : b.R.range(0.4, 1.1); if (b.walk) b.yaw = Math.hypot(b.x - b.hx, b.z - b.hz) > 3 ? yawTo(b.hx - b.x, b.hz - b.z) : b.yaw + b.R.range(-1.6, 1.6); }
        const walking = b.walk > 0;
        if (walking) { const s = Math.min(b.walk, dt), nx = b.x - Math.sin(b.yaw) * 0.45 * s, nz = b.z - Math.cos(b.yaw) * 0.45 * s; b.walk -= dt; b.gait = (b.gait || 0) + dt * 13; if (stands(Z, nx, nz, 0.3)) { b.x = nx; b.z = nz; } }
        b.peck = Math.max(0, b.peck - dt);
        o.tuck = 0; o.step = b.gait || 0; o.stride = walking ? 0.45 : 0; o.turn = walking ? 0 : Math.sin(U.uTime.value * 0.9 + b.ph) * 0.5;
        M.set(i, b.x, b.y - 0.04, b.z, b.yaw, -Math.sin(Math.min(1, b.peck * 2) * Math.PI) * 0.8 + (walking ? Math.sin((b.gait || 0) * 2) * 0.09 : 0), PIGEON.size, 0, 0, o);
      } else {
        o.step = 0; o.stride = 0; o.turn = 0;
        /* a crouch, and up */
        if ((b.wait -= dt) > 0) { o.tuck = 0; M.set(i, b.x, b.y - 0.06, b.z, b.yaw, -0.25, PIGEON.size, 0, 0, o); return; }
        if (b.fly === 0 && b.clap) say('pigeon_clap', _p.set(b.x, b.y + 1, b.z), 0.55);
        b.fly += dt; b.spread = damp(b.spread, 1, 22, dt); b.yaw = dampAngle(b.yaw, b.dir, 4, dt);
        const out = smooth(0.9, 2.6, b.fly);
        b.v = damp(b.v, lerp(2.5, 12, out), 3, dt); b.vy = b.fly < 2.2 ? damp(b.vy, b.rise, 9, dt) : damp(b.vy, 0.6, 1.5, dt);
        b.x -= Math.sin(b.yaw) * b.v * dt; b.z -= Math.cos(b.yaw) * b.v * dt; b.y += b.vy * dt;
        /* the body near upright and the wings beating right round at first, flattening out as it goes */
        o.tuck = b.spread;
        M.set(i, b.x, b.y, b.z, b.yaw, lerp(1.05, 0.12, out), PIGEON.size, Math.sin(b.fly * lerp(34, 44, out) + b.ph) * lerp(1.25, 0.85, out), b.spread, o);
      }
    });
    M.done(any);
  }

  /* A squirrel is never between two speeds: it goes in a burst, flat out and low with its tail streaming, and stops
     dead, most often sat bolt upright with its tail up its back. On a trunk it is flat to the bark */
  updateSquirrels(dt, eye, p) {
    let any = false; const t = U.uTime.value, M = this.squirrelMesh, o = this._o; o.alt = 0; o.step = 0; o.stride = 0; o.turn = 0; o.roll = 0; o.tuck = undefined;
    this.squirrels.forEach((s, i) => {
      if (Math.hypot(s.tx - eye.x, s.tz - eye.z) > 110) { M.hide(i); return; }
      any = true;
      const px = p ? p.pos.x - s.tx : 1e9, pz = p ? p.pos.z - s.tz : 1e9, pd = Math.hypot(px, pz), R = s.R;
      const sx = s.tx + Math.cos(s.a) * (s.r + s.out), sz = s.tz + Math.sin(s.a) * (s.r + s.out);
      if (s.mode === 'ground') {
        s.t -= dt;
        if (p && !p.dead && Math.hypot(p.pos.x - sx, p.pos.z - sz) < WILD.squirrel * (p.sneak ? WILD.creep : 1)) { s.mode = 'up'; s.calm = 0; s.go = null; say('squirrel_chit', _p.set(sx, s.ty + 0.5, sz), 0.8); }
        else if (s.t <= 0 && !s.go) { s.t = R.range(0.7, 3.6); const r = R(); if (r < 0.62) { s.go = [s.a + R.range(-1.1, 1.1), R.range(0.5, 2.2)]; s.t = 0; } else s.sit = r < 0.9 ? 1 : 0; }
        if (s.go) {
          const da = s.go[0] - s.a, dr = s.go[1] - s.out, rad = s.r + s.out, k = SQUIRREL.run * dt;
          s.yaw = yawTo(-Math.sin(s.a) * da * rad + Math.cos(s.a) * dr, Math.cos(s.a) * da * rad + Math.sin(s.a) * dr);
          s.a += clamp(da, -k / rad, k / rad); s.out += clamp(dr, -k, k); s.hop += dt * 17;
          if (Math.abs(da) * rad < 0.03 && Math.abs(dr) < 0.03) { s.go = null; s.sit = R() < 0.75 ? 1 : 0; s.t = R.range(0.8, 3.5); }
        }
        /* running, it bounds: up and down, the back arching; stopped upright it now and then flicks */
        s.up = damp(s.up ?? 1, s.go ? 1 : 1 - s.sit, s.go ? 30 : 16, dt);
        const b = s.go ? Math.abs(Math.sin(s.hop)) : 0, y = Land.heightAt(sx, sz) + b * 0.09;
        M.set(i, sx, y, sz, s.yaw + (s.go ? 0 : Math.sin(t * 0.7 + i) * 0.25 * s.sit), s.go ? Math.cos(s.hop) * 0.3 : 0, SQUIRREL.size, 0, s.up, o);
        return;
      }
      /* on the trunk: it keeps the tree between you and it, going up to where the boughs hide it, and comes down head
         first when you have been gone a while */
      const want = Math.atan2(-pz, -px);
      if (s.mode === 'up') {
        s.out = damp(s.out, 0, 14, dt); if (s.out < 0.12) s.h = Math.min(s.top, s.h + 3.6 * dt);
        if (s.h > 0.5) s.a = dampAngle(s.a, want, 2.2, dt);
        if (pd > WILD.calm) { s.calm += dt; if (s.calm > 7) s.mode = 'down'; } else s.calm = 0;
      } else {
        s.h = Math.max(0, s.h - 2.6 * dt);
        if (pd < WILD.squirrel) { s.mode = 'up'; s.calm = 0; }
        else if (s.h <= 0) { s.mode = 'ground'; s.out = 0.5; s.go = [s.a, R.range(0.6, 1.3)]; s.t = 2; }
      }
      s.up = 1;
      const onBark = s.out < 0.12, rr = s.r * Math.max(0.6, 1 - s.h * 0.035) + s.out, cx = Math.cos(s.a), cz = Math.sin(s.a), dn = s.mode === 'down' ? -1 : 1;
      const still = s.mode === 'up' && s.h >= s.top, jig = still ? 0 : Math.sin(t * 22 + i) * 0.05;
      if (!onBark) { M.set(i, s.tx + cx * rr, s.ty, s.tz + cz * rr, yawTo(-cx, -cz), 0, SQUIRREL.size, 0, 1, o); return; }
      /* its belly to the bark and its head the way it goes: the body's axes set by hand */
      _y.set(cx, 0, cz); _z.set(-cz * jig, -dn, cx * jig).normalize(); _x.crossVectors(_y, _z).normalize();
      _m.makeBasis(_x, _y, _z); _q.setFromRotationMatrix(_m); _p.set(s.tx + cx * rr, s.ty + 0.15 + s.h, s.tz + cz * rr); _s.setScalar(SQUIRREL.size);
      M.setM(i, _m.compose(_p, _q, _s), 0, 1, o);
    });
    M.done(any);
  }

  /* The owl, under great trees at dusk and by night. It sits on a dead bough, upright, and its head turns: slowly
     about the wood, and now and then round to you and held there. Then it drops off the bough, crosses in front of you
     low on set wings without a sound, and swings up onto another. By day, in rain and in the stillness it is not out */
  updateOwl(dt, camera, p, night, rain) {
    const o = this.owl, M = this.owlMesh, P = this.perches, q = this._o; q.alt = 0; q.step = 0; q.stride = 0; q.tuck = undefined;
    const out = p && this.deep >= 0.5 && night >= 0.12 && this.still <= 0.05 && rain <= 0.5;
    const seen = (b, pad = 0) => { camera.getWorldDirection(_v); const dx = b.x - camera.position.x, dz = b.z - camera.position.z, d = Math.hypot(dx, dz) || 1; return (dx * _v.x + dz * _v.z) / d > 0.55 - pad; };
    if (!o.at && !o.on) {
      M.mesh.visible = false;
      if (!out || !P.length) { o.t = Math.max(o.t, 2); return; }
      /* it is found already sat: on a bough off to one side of where you look, 14 to 40 m away */
      let best = null, bd = 1e9;
      for (const b of P) { const d = Math.hypot(b.x - p.pos.x, b.z - p.pos.z); if (d > 14 && d < 60 && !seen(b) && d < bd) { best = b; bd = d; } }
      if (!best) return;
      o.at = best; o.turn = 0; o.want = 0; o.look = 1;
      return;
    }
    if (o.at && !o.on) {
      const b = o.at, pd = p ? Math.hypot(b.x - p.pos.x, b.z - p.pos.z) : 1e9;
      /* gone when it should not be out and nobody is near, or when you have walked away from it */
      if ((!out && (pd > 45 || !seen(b))) || pd > 110) { o.at = null; M.hide(0); M.done(false); return; }
      if ((o.look -= dt) <= 0) { o.look = 1.2 + Math.random() * 3.5; o.want = p && Math.random() < 0.5 ? clamp(wrap(yawTo(p.pos.x - b.x, p.pos.z - b.z) - b.yaw), -2.3, 2.3) : (Math.random() - 0.5) * 3.4; }
      o.turn = damp(o.turn, o.want, 9, dt);
      q.turn = o.turn; q.roll = 0;
      M.set(0, b.x, b.y, b.z, b.yaw, 0, OWL.size, 0, 0, q); M.done(true);
      if (!out) return;
      if ((o.t -= dt) > 0 && pd > 7) return;
      /* off: to a bough on the far side of where you look, by a line that no great trunk stands in */
      o.t = lerp(WILD.owl[0], WILD.owl[1], Math.random());
      camera.getWorldDirection(_v); const fl = Math.hypot(_v.x, _v.z) || 1, fx = _v.x / fl, fz = _v.z / fl, side = (b.x - p.pos.x) * fz - (b.z - p.pos.z) * fx;
      let to = null, score = -1e9;
      for (const c of P) {
        if (c === b) continue; const dx = c.x - p.pos.x, dz = c.z - p.pos.z, d = Math.hypot(dx, dz), len = Math.hypot(c.x - b.x, c.z - b.z); if (d < 10 || d > 55 || len < 16 || len > 80) continue;
        const sd = dx * fz - dz * fx, ahead = ((b.x + c.x) / 2 - p.pos.x) * fx + ((b.z + c.z) / 2 - p.pos.z) * fz;
        const sc = (sd * side < 0 ? 40 : 0) + (ahead > 4 && ahead < 26 ? 30 : 0) + (seen(c, -0.15) ? 35 : 0) + (d < 20 ? 30 : d < 28 ? 12 : 0) - Math.abs(len - 40) * 0.4 + Math.random() * 6;   /* across you, and to a bough you are looking at: the eye follows it there and has it found */ if (sc <= score) continue;
        let clear = true; for (let s = 0.08; s < 0.93 && clear; s += 0.05) if (G.flora.greatNear(lerp(b.x, c.x, s), lerp(b.z, c.z, s), 0.8)) clear = false;
        if (clear) { to = c; score = sc; }
      }
      if (!to) { o.t = 3; return; }
      const mx = (b.x + to.x) / 2, mz = (b.z + to.z) / 2;
      Object.assign(o, { on: true, s: 0, from: b, to, x0: b.x, z0: b.z, x1: to.x, z1: to.z, y0: b.y, y1: to.y, ym: Math.max(Land.heightAt(mx, mz) + 2.2, Math.min(b.y, to.y) - 2.2 - Math.random()), len: Math.hypot(to.x - b.x, to.z - b.z) });
      return;
    }
    o.s += dt * OWL.speed / o.len;
    if (o.s >= 1) { o.on = false; o.at = o.to; o.turn = 0; o.want = 0; o.look = 0.6; return; }
    const s = o.s, x = lerp(o.x0, o.x1, s), z = lerp(o.z0, o.z1, s), dip = 4 * s * (1 - s), y = lerp(lerp(o.y0, o.y1, s), o.ym, dip);
    const dy = (o.y1 - o.y0) + (o.ym - lerp(o.y0, o.y1, s)) * 4 * (1 - 2 * s) - dip * (o.y1 - o.y0);
    /* it opens its wings as it leaves, beats a few times to get way on, glides the long middle on set wings, and
       at the end throws them up and back to stop on the bough, turning to sit as it sat */
    const tt = s * o.len / OWL.speed, left = (1 - s) * o.len / OWL.speed, land = 1 - smooth(0, 0.55, left), yaw = yawTo(o.x1 - o.x0, o.z1 - o.z0);
    const beat = Math.sin(tt * 8) * 0.55 * (1 - smooth(0.9, 1.6, tt)) + Math.sin(left * 13) * 0.6 * land * (1 - land) * 4 * 0.6 + 0.1 * (1 - land);
    q.turn = 0; q.roll = 0;
    M.set(0, x, y, z, yaw + wrap(o.to.yaw - yaw) * smooth(0.5, 1, land), Math.atan2(dy, o.len) * 0.8 * (1 - land) + 0.5 * land * (1 - land) * 4 * 0.5, OWL.size, beat, Math.min(smooth(0, 0.3, tt), 1 - smooth(0.6, 1, land)), q); M.done(true);
  }
}
/* where the nearest lark that is up over its field is, within 150 m of `at`: render/life.js's shader, kind 3, by hand */
export function larkUp(at, out) {
  const L = G.life.now && G.life.now.larks; if (!L) return null;
  const t = U.uTime.value; let bd = 150, got = null;
  for (const k of L) {
    const u = (((t / 44 + k.s * 5.3) % 1) + 1) % 1, up = smooth(0, 0.3, u) * (1 - smooth(0.62, 0.8, u)); if (up < 0.5) continue;
    const ph = k.s * TAU, la = t * 1.1 + ph, lr = 1.5 + 2.5 * up, x = k.x + Math.cos(ph * 3) * k.r + Math.cos(la) * lr, z = k.z + Math.sin(ph * 3) * k.r + Math.sin(la) * lr, d = Math.hypot(x - at.x, z - at.z);
    if (d < bd) { bd = d; got = out.set(x, k.y - k.top + 0.15 + up * k.top, z); }
  }
  return got;
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
