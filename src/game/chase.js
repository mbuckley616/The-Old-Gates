/* global THREE */
/* A chase over Ironhaven's roofs by night, to try (Session 3652; his note of 26 Dec 2026: "chasing a bandit or
   suspicious figure across rooftops or something would be fun"). On the jump-in `ironhaven-chase` and nowhere else:
   no quest, no name, no line of talk, nothing saved, nothing left standing in the city when the jump-in is left.

   What it is. A hooded figure stands on a roof's edge in sight of you, looks at you, and runs. You run it down.
   - THE ROUTE is `ROUTE` (game/chase-route.js): where a body with no powers at all ran, written down as it ran, a
     row every tenth of a second: [x, y, z, what it was doing]. The runner goes where that body went, so everything
     it does a player can do: it was done by the player's own body, on the player's own rules.
   - PACE. The runner plays that run back faster or slower by how far behind you are (`PACE`): a little faster than
     a sprint when you are close, slower when you are far, so that it is in sight at nearly every moment. It never
     leaves the line and never jumps along it.
   - TWO WAYS at the foot of the stage (`FORKS`): with you close behind it takes the gate's near stair and goes
     through the rooms over the gate; with you well back it crosses under the gate to the far stair.
   - WHAT WAS MENDED is `PROPS`: a roofer's ladder or a builder's stage where the roofs as built leave a step no
     plain jump climbs. They stand only while the chase does.
   - LOST: farther behind than `LOSE.far` for `LOSE.secs` and it is gone, and the chase begins again. So does a death.
   - CAUGHT: a blow that reaches it, or running into it, brings it down: on its knees, hood up. There it ends. */
import { G } from './ctx.js';
import { Zones } from '../world/collide.js';
import { lambert } from '../render/shared.js';
import { person } from '../actors/people.js';
import { HumanAnim } from '../actors/anim.js';
import { ROUTE as WHOLE, FORKS, PROPS, STAND } from './chase-route.js';
/* the written run begins where its body was set down, on your roof: the runner's begins over the plank, on the next roof's edge */
const FROM = WHOLE.slice(Math.max(0, WHOLE.findIndex((r) => r[2] > -280.3)));
/* where it waits: on the verge of the next roof, clear of the stack at its ridge, and its first strides from there */
const ROUTE = [0, 1, 2, 3, 4, 5].map((k) => { const a = STAND.it, b = FROM[6], t = k / 6; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, 0]; }).concat(FROM.slice(6));

export const PACE = { close: 9, far: 34, fast: 1.12, slow: 0.62, least: 0.3, head: 1.6 };
export const LOSE = { far: 60, secs: 10 };
export const CATCH = { reach: 1.5, blow: 2.6 };
export const FORK = { close: 14 };   /* nearer than this when it comes to a fork, and it takes the other way */

/* where each fork leaves the run: the row of it nearest the fork's own first */
const AT = {}; for (const f of FORKS) { let bd = 1e9; ROUTE.forEach((r, i) => { const e = Math.hypot(r[0] - f.rows[0][0], r[1] - f.rows[0][1], r[2] - f.rows[0][2]); if (e < bd) { bd = e; AT[f.id] = i; } }); }

/* ---------------- what was mended: ladders and stages, standing only while the chase does ---------------- */
const WOOD = 0x6b5138, POLE = 0x4a3a2a;
function buildProps(zone) {
  const root = new THREE.Group(); root.name = 'chase:props'; const solid = [];
  const wood = lambert({ color: WOOD }), pole = lambert({ color: POLE });
  const box = (m, w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; return b; };
  for (const p of PROPS) {
    if (p.t === 'ramp') {
      /* a ladder or a plank from a to b: a floor that climbs with it */
      const [ax, ay, az] = p.a, [bx, by, bz] = p.b, dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), len = Math.hypot(L, by - ay), w = p.w || 1.1;
      const f = zone.floor((ax + bx) / 2, (az + bz) / 2, w / 2, L / 2, Math.atan2(dx, dz), (lx, lz) => (ay + by) / 2 + lz * (by - ay) / L, true); f.high = false; solid.push(f);
      const g = new THREE.Group(); g.position.set((ax + bx) / 2, (ay + by) / 2 - 0.04, (az + bz) / 2); g.lookAt(bx, by - 0.04, bz);
      if (p.plank) g.add(box(wood, w, 0.06, len, 0, 0, 0));
      else { g.add(box(pole, 0.09, 0.1, len, -w / 2 + 0.05, 0, 0), box(pole, 0.09, 0.1, len, w / 2 - 0.05, 0, 0)); for (let s = -len / 2 + 0.2; s < len / 2; s += 0.34) g.add(box(wood, w - 0.1, 0.05, 0.09, 0, 0.01, s)); g.add(box(wood, w * 0.5, 0.03, len, 0, -0.03, 0)); }
      root.add(g);
    } else if (p.t === 'deck') {
      /* a builder's stage: boards on poles, down to the ground or to `foot` */
      const [x, y, z] = p.at, hx = p.hx, hz = p.hz, yaw = p.yaw || 0, foot = p.foot ?? zone.ground(x, z);
      solid.push(zone.floor(x, z, hx, hz, yaw, y, false));
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; g.add(box(wood, hx * 2, 0.07, hz * 2, 0, y - 0.035, 0));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(pole, 0.11, y - foot + 0.9, 0.11, sx * (hx - 0.06), (y + 0.9 + foot) / 2, sz * (hz - 0.06)));
      for (const sx of [-1, 1]) g.add(box(pole, 0.07, 0.07, hz * 2, sx * (hx - 0.06), y + 0.9, 0));
      root.add(g);
    }
  }
  G.scene.add(root);
  return { root, remove() { G.scene.remove(root); root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); for (const f of solid) zone.remove(f); const a = zone.floors; for (let i = a.length - 1; i >= 0; i--) if (solid.includes(a[i])) a.splice(i, 1); } };
}

/* ---------------- the runner: a body that goes where the written run went ---------------- */
const LOOK = { skin: 0xc9a27e, hair: 0x2a221c, tunic: 0x56617c, trousers: 0x3c4152, boots: 0x25211c, leather: 0x4a3e33, hood: 0x4c5670, bulk: 0.94 };
const N = () => ROUTE.length, V = new THREE.Vector3();
/* where the run is at `u` seconds of it: place, what the body is doing, and how far through a pull up it is */
function at(R, u, out) {
  const f = Math.max(0, Math.min(R.length - 1.001, u * 10)), i = Math.floor(f), k = f - i, a = R[i], b = R[i + 1];
  out.x = a[0] + (b[0] - a[0]) * k; out.y = a[1] + (b[1] - a[1]) * k; out.z = a[2] + (b[2] - a[2]) * k; out.m = a[3]; out.i = i;
  out.dx = (b[0] - a[0]) * 10; out.dy = (b[1] - a[1]) * 10; out.dz = (b[2] - a[2]) * 10;
  if (a[3] === 2) { let i0 = i, i1 = i; while (i0 > 0 && R[i0 - 1][3] === 2) i0--; while (i1 < R.length - 1 && R[i1][3] === 2) i1++; out.mu = (f - i0) / Math.max(1, i1 - i0); out.top = R[i1][1]; }
  return out;
}
function makeRunner() {
  const rig = person(LOOK, { id: 'chase:runner' }), anim = new HumanAnim(rig, { scale: 1 });
  /* a lantern in its hand: what it is known by across sixty metres of roofs */
  const lamp = new THREE.Group(), glow = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.5, 0.5), fog: false }));
  const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.16, 6, 1, true), lambert({ color: 0x1a1612, side: THREE.DoubleSide })); cage.scale.set(1, 1, 1);
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; { const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(0.6, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), color: new THREE.Color(2.4, 1.35, 0.45), transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); halo.scale.setScalar(0.8);
  lamp.add(glow, halo, cage); cage.position.y = 0.11; cage.scale.set(0.5, 0.5, 0.5); lamp.position.set(0, -0.2, 0); rig.bones.handL.add(lamp);   /* carried low in the left hand, so it swings as it runs and is seen from before and behind */
  G.scene.add(rig.root);
  return { rig, anim, lamp, halo, s: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0, armed: false, block: false, action: null, look: null, gesture: null, fall: null, reach: 0, sneak: false } };
}

const P = {}, smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const Chase = {
  on: false, props: null, phase: 'off', u: 0, rate: 0, behind: 0, far: 0, t: 0, runner: null, again: null, R: ROUTE, took: null, stride: 0, seen: 0,
  /* the props alone, for a check that tries the route before anything runs it */
  mend(on = true) { if (this.props) { this.props.remove(); this.props = null; } if (on) this.props = buildProps(Zones.ironhaven); return this.props; },
  begin(again) {
    this.end(); this.mend(true); this.on = true; this.patrolWas = !!G.patrolOff; G.patrolOff = true; this.again = again || null; G.chase = this; this.R = ROUTE; this.took = null;
    this.phase = 'wait'; this.u = 0; this.t = 0; this.far = 0; this.rate = 0; this.stride = 0; this.seen = 0; this.time = 0;
    this.runner = makeRunner(); this.yaw = STAND.yaw || 0; this.tick = { update: (dt) => this.update(dt) }; G.actors.push(this.tick); this.pose(0, 0);
  },
  end() {
    this.mend(false); if (this.tick) { const i = G.actors.indexOf(this.tick); if (i >= 0) G.actors.splice(i, 1); this.tick = null; }
    if (this.runner) { G.scene.remove(this.runner.rig.root); this.runner = null; }
    if (G.music === MUSIC) G.music = null; if (this.on) { G.patrolOff = this.patrolWas; if (G.ironfolk) G.ironfolk.on = true; } this.on = false; this.phase = 'off'; if (G.chase === this) G.chase = null;
  },
  /* how fast the run is played back, by how far behind you are */
  pace(d) { return PACE.fast + (PACE.slow - PACE.fast) * smooth(PACE.close, PACE.far, d); },
  /* the body put where the run is, and animated as what it was doing there */
  pose(dt, rate) {
    const r = this.runner, s = r.s, R = this.R; at(R, this.u, P);
    const sp = Math.hypot(P.dx, P.dz) * rate; if (sp > 0.6) { const want = Math.atan2(-P.dx, -P.dz); let d = want - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * Math.min(1, dt * 12); }
    s.x = P.x; s.y = P.y; s.z = P.z; s.yaw = this.yaw; s.vx = P.dx * rate; s.vz = P.dz * rate; s.vy = P.dy * rate;
    s.mode = P.m === 1 ? 'air' : 'move'; s.gesture = null; s.reach = 0; s.u = 0; s.sneak = false;
    if (P.m === 2) { s.mode = 'air'; s.gesture = 'mantle'; s.u = P.mu; s.reach = Math.max(0, P.top - P.y); s.vx = s.vz = 0; }
    r.rig.root.position.set(P.x, P.y, P.z); r.rig.root.rotation.y = this.yaw;
    return P;
  },
  update(dt) {
    if (!this.on || !this.runner) return;
    if (G.jumped !== ID || G.zone !== 'ironhaven') { this.end(); return; }   /* the jump-in was left: nothing of it stays */
    if (G.ironfolk && G.ironfolk.on) G.ironfolk.on = false;   /* the streets are empty (the townsfolk arrive a moment after the city does) */
    const p = G.player, r = this.runner, s = r.s, R = this.R; this.t += dt;
    const dx = p.pos.x - s.x, dy = p.pos.y - s.y, dz = p.pos.z - s.z, d = Math.hypot(dx, dz), d3 = Math.hypot(d, dy);
    this.behind = d3;
    if (this.phase === 'wait') {
      /* on the roof's edge, looking at you: it goes when you come for it, or soon enough anyway */
      this.yaw = Math.atan2(-dx, -dz); this.pose(dt, 0); s.look = V.set(p.pos.x, p.pos.y + 1.55, p.pos.z); s.vx = s.vz = 0;
      const moved = Math.hypot(p.pos.x - STAND.you[0], p.pos.z - STAND.you[1]);
      if (this.t > STAND.wait || (this.t > 1.2 && moved > 1.5)) { this.phase = 'run'; this.t = 0; G.music = MUSIC; G.emit('chase', 'run'); }
    } else if (this.phase === 'run') {
      this.time += dt;
      /* the fork: which way down the row's end, by where you are when it gets there */
      for (const f of FORKS) if (!this.took && this.u * 10 >= AT[f.id]) { this.took = d3 < FORK.close ? f.id : 'main'; if (this.took === f.id) this.R = ROUTE.slice(0, AT[f.id]).concat(f.rows); }
      let rate = this.pace(d3); const slip = SLIPS.find((q) => this.u >= q[0] && this.u < q[0] + q[1]);
      if (slip) { rate *= 0.5; if (this.slipped !== slip) { this.slipped = slip; if (G.sound) { G.sound.play('gg_stone', { at: r.rig.root.position, vol: 0.22, pitch: 1.9 }); G.sound.play('step_stone', { at: r.rig.root.position, vol: 0.5, pitch: 1.6 }); } } }
      if (P.m === 2) rate = Math.min(rate, 0.9);   /* a pull up is not hurried */
      this.rate = rate; this.u = Math.min((this.R.length - 1) / 10, this.u + dt * rate);
      const was = P.m; this.pose(dt, rate);
      /* it looks back now and then, more often when you are close */
      this.seen -= dt; const lookFor = d3 < 16 ? 0.9 : 0.5; if (this.seen < -2.6) this.seen = lookFor;
      s.look = this.seen > 0 && P.m === 0 ? V.set(p.pos.x, p.pos.y + 1.5, p.pos.z) : null;
      /* its feet, heard: slate under them on the roofs, stone in the street */
      if (P.m === 0) { this.stride += Math.hypot(s.vx, s.vz) * dt; if (this.stride > 1.25) { this.stride = 0; if (G.sound) G.sound.play('step_stone', { at: r.rig.root.position, vol: 0.34, pitch: s.y > 228 ? 1.45 : 1 }); } }
      else if (was === 0 && P.m === 1 && G.sound) G.sound.play('jump', { at: r.rig.root.position, vol: 0.3 });
      if (this.u >= (this.R.length - 1) / 10 - 0.01) { this.phase = 'bay'; this.t = 0; }
      /* lost: too far behind for too long, and it is gone */
      this.far = d3 > LOSE.far ? this.far + dt : 0;
      if (this.far > LOSE.secs) { this.phase = 'lost'; this.t = 0; G.emit('chase', 'lost'); G.emit('banner', 'Lost', 'It is gone over the wall. Again.'); }
      else if (this.caught(p, d, dy)) return;
    } else if (this.phase === 'bay') {
      /* nowhere left to run: it turns to face you */
      this.yaw += Math.atan2(Math.sin(Math.atan2(-dx, -dz) - this.yaw), Math.cos(Math.atan2(-dx, -dz) - this.yaw)) * Math.min(1, dt * 6); this.pose(dt, 0); s.vx = s.vz = 0; s.yaw = this.yaw; r.rig.root.rotation.y = this.yaw;
      s.look = V.set(p.pos.x, p.pos.y + 1.5, p.pos.z); this.time += dt; this.caught(p, d, dy);
    } else if (this.phase === 'caught') {
      /* brought down: a stagger, then on its knees with its hands up, hood still on */
      s.vx = s.vz = s.vy = 0; s.look = null; s.mode = this.t < 0.45 ? 'stagger' : 'move'; s.u = Math.min(1, this.t / 0.45); s.sneak = this.t >= 0.45; s.gesture = this.t >= 0.45 ? 'pray' : null;
      if (this.t > 1.4 && G.music === MUSIC) G.music = null;
    } else if (this.phase === 'lost') {
      r.rig.root.visible = false; if (this.t > 1.6 && this.again) { const again = this.again; this.again = null; again(); return; }
    }
    /* the lantern's glow keeps a size on the screen: a point of light at sixty metres, a small flame near */
    r.halo.material.opacity = 0.75 + 0.2 * Math.sin(G.t * 9.3) * Math.sin(G.t * 3.1); r.halo.scale.setScalar(Math.max(0.75, G.camera.position.distanceTo(r.rig.root.position) * 0.034));
    r.anim.update(dt, s);
  },
  caught(p, d, dy) {
    const hit = p.act && p.hitting && p.hitting() && d < CATCH.blow && Math.abs(dy) < 1.8, ran = d < CATCH.reach && Math.abs(dy) < 1.4;
    if (!hit && !ran) return false;
    this.phase = 'caught'; this.t = 0; this.where = this.u; if (G.sound) G.sound.play(hit ? 'hit_dull' : 'tackle', { at: this.runner.rig.root.position, vol: 0.7 });
    G.emit('chase', 'caught'); G.emit('banner', 'Caught', 'In ' + Math.round(this.time) + ' seconds. That is the end of this try.');
    return true;
  },
};
const MUSIC = 'skirmish', ID = 'ironhaven-chase';
/* where it loses time: a loose tile under its foot, [seconds into the run, how long] */
export const SLIPS = [[9.5, 0.7], [22.5, 0.7], [31, 0.6]];
G.chaseKit = { Chase, ROUTE, FORKS, PROPS, STAND, at };

/* the jump-in (game/jumps.js spreads it in): past midnight, clear, on the roofs at the head of the King's Way */
export const chaseJumps = ({ again, findDay, S }) => ({
  [ID]: { name: 'Ironhaven: a chase over the roofs', what: 'Past midnight on the roofs at the top of the King’s Way, the streets empty and the moon up. A hooded figure with a lantern at its belt stands on the next roof’s edge, looks at you, and runs: over a plank, down the long row of roofs, down a builder’s stage to the street, and up onto the city wall. Run it down. A blow or running into it brings it down, and there this try ends. Fall far behind for ten seconds and it is gone, and you begin again. You have no powers here: sprint and the plain jump are enough.', hour: 0.7, zone: 'ironhaven',
    say: 'Run it down. Sprint, and jump the gaps.',
    at: [STAND.you[0], STAND.you[1], Math.atan2(-(ROUTE[0][0] - STAND.you[0]), -(ROUTE[0][2] - STAND.you[1])) + 0.22], y: STAND.y,
    setup() { S.w.day = findDay('clear', 0.7); S.c.glide = false; }, open() { Chase.begin(again); } },
});
