/* global THREE */
/* A chase over Ironhaven's roofs by night, to try (Session 3652; his note of 26 Dec 2026: "chasing a bandit or
   suspicious figure across rooftops or something would be fun"). On the jump-in `ironhaven-chase` it is the
   chase alone: no quest, no name, no line of talk, nothing saved, nothing left standing in the city when the jump-in is left.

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
   - TO SEE BY (his session's note: "nobody can run what they cannot see"): this night's moon stands high in the
     north, behind you as you run, and is full (`MOON`; the sky's own two hooks, nobody else's night is changed); the
     figure's lantern throws a real pool of light on the roof round it; and a lantern on a pole stands at each place
     one can go wrong. No light follows you.
   - FALLEN: off the roofs, and you are back on the last firm one in a second or two, behind a fade.
   - LOST: farther behind than `LOSE.far` and it waits, in sight, its lantern held up; `LOSE.secs` of that and the
     chase ends without a word and begins again. So does a death.
   - CAUGHT: a blow that reaches it, or running into it, ends it: bent over and out of breath, a hand on the
     parapet if there is one, the lantern set down, hood up. No words anywhere.

   AND IN THE GAME, since Session 4168: the widow's fire (game/widow.js) begins it with a `quest` of its own, and then nobody is caught:
   she keeps ahead of you, blows and hands do nothing, and it ends where the run does, at the top of the tower. `quest` is
   { on(): still wanted, look: whose body, near(p): you are up there with her, run(): she has run, top(at): she is there, lost(): you were left behind };
   the moon and the empty streets are then the quest's own to ask for. Before `near` she only stands there (`idle`), seen from the street. */
import { G } from './ctx.js';
import { Zones } from '../world/collide.js';
import { lambert } from '../render/shared.js';
import { person } from '../actors/people.js';
import { HumanAnim } from '../actors/anim.js';
import { GLOWS } from '../world/cavedark.js';   /* lights that are not fires: game/play.js gives the nearest three a real light */
import './widow-top.js';   /* the errand it is part of in the game (Session 4168) */
import { ROUTE as WHOLE, FORKS, PROPS, STAND } from './chase-route.js';
/* the written run begins where its body was set down, on your roof: the runner's begins over the plank, where it waits */
const ROUTE = [[STAND.it[0], STAND.it[1], STAND.it[2], 0]].concat(WHOLE.slice(Math.max(0, WHOLE.findIndex((r) => r[2] > STAND.it[2] + 0.4))));

export const PACE = { close: 9, far: 34, fast: 1.12, slow: 0.62, least: 0.3, head: 1.6 };
export const LOSE = { far: 40, secs: 20 };
export const FALL = { drop: 6, near: 26, back: 0.35 };   /* this far under the run where it passes you, and you have fallen */
export const MOON = { at: [0.3, 0.62, -0.72], k: 2.6 };   /* this night's moon: high in the north, and full */
export const CATCH = { reach: 1.5, blow: 2.6 };
export const FORK = { close: 14 };   /* nearer than this when it comes to a fork, and it takes the other way */

/* where each fork leaves the run: the row of it nearest the fork's own first */
const AT = {}; for (const f of FORKS) { let bd = 1e9; ROUTE.forEach((r, i) => { const e = Math.hypot(r[0] - f.rows[0][0], r[1] - f.rows[0][1], r[2] - f.rows[0][2]); if (e < bd) { bd = e; AT[f.id] = i; } }); }

/* ---------------- what was mended: ladders and stages, standing only while the chase does ---------------- */
const WOOD = 0x6b5138, POLE = 0x4a3a2a;
function buildProps(zone) {
  const root = new THREE.Group(); root.name = 'chase:props'; const solid = [], glows = [];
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
    } else if (p.t === 'lamp') {
      /* a lantern on a pole: it shows the way, and is one of the lights the nearest three of which are real */
      const [x, y, z] = p.at, g = new THREE.Group(); g.position.set(x, y, z); g.add(box(pole, 0.07, 2.1, 0.07, 0, 1.05, 0), box(pole, 0.5, 0.05, 0.05, 0.22, 2.08, 0), box(pole, 0.13, 0.03, 0.13, 0.44, 1.98, 0), box(pole, 0.13, 0.03, 0.13, 0.44, 1.76, 0));
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 1.6, 0.5), fog: false })); fl.position.set(0.44, 1.87, 0); g.add(fl); root.add(g);
      const row = { zone: 'ironhaven', x: x + 0.44, y: y + 1.5, z, glow: true, dark: 1, r: 0.62, reach: 15, color: [1.0, 0.62, 0.26] }; GLOWS.push(row); glows.push(row);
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
  return { root, remove() { G.scene.remove(root); root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); for (const q of glows) { const i = GLOWS.indexOf(q); if (i >= 0) GLOWS.splice(i, 1); } for (const f of solid) zone.remove(f); const a = zone.floors; for (let i = a.length - 1; i >= 0; i--) if (solid.includes(a[i])) a.splice(i, 1); } };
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
function makeRunner(look = LOOK) {
  const rig = person(look, { id: 'chase:runner' }), anim = new HumanAnim(rig, { scale: 1 });
  /* a lantern in its hand: what it is known by across sixty metres of roofs */
  const lamp = new THREE.Group(), glow = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.5, 0.5), fog: false }));
  const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.16, 6, 1, true), lambert({ color: 0x1a1612, side: THREE.DoubleSide })); cage.scale.set(1, 1, 1);
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; { const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(0.6, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), color: new THREE.Color(2.4, 1.35, 0.45), transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); halo.scale.setScalar(0.8);
  lamp.add(glow, halo, cage); cage.position.y = 0.11; cage.scale.set(0.5, 0.5, 0.5); lamp.position.set(0, -0.2, 0); rig.bones.handL.add(lamp);   /* carried low in the left hand, so it swings as it runs and is seen from before and behind */
  G.scene.add(rig.root);
  const light = { zone: 'ironhaven', x: 0, y: 0, z: 0, glow: true, dark: 1, r: 0.7, reach: 16, color: [1.0, 0.62, 0.26] }; GLOWS.push(light);
  return { rig, anim, lamp, halo, light, s: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0, armed: false, block: false, action: null, look: null, gesture: null, fall: null, reach: 0, sneak: false } };
}

const P = {}, smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const Chase = {
  on: false, props: null, phase: 'off', u: 0, rate: 0, behind: 0, far: 0, t: 0, runner: null, again: null, R: ROUTE, took: null, stride: 0, seen: 0,
  /* the props alone, for a check that tries the route before anything runs it */
  mend(on = true) { if (this.props) { this.props.remove(); this.props = null; } if (on) this.props = buildProps(Zones.ironhaven); return this.props; },
  begin(again, quest) {
    this.end(); this.quest = quest || null; this.on = true; this.live = false; if (!quest) { this.patrolWas = !!G.patrolOff; G.patrolOff = true; } this.again = again || null; G.chase = this; this.phase = 'wait';
    this.tick = { update: (dt) => this.update(dt) }; G.actors.push(this.tick); if (this.ours()) this.start();
  },
  /* whether what began it still wants it, here */
  ours() { return G.zone === 'ironhaven' && (this.quest ? this.quest.on() : G.jumped === ID); },
  /* once the city is the place you stand in (a link opened from anywhere else loads it first): the props, the moon, the figure */
  start() {
    this.live = true; this.mend(true); this.R = ROUTE; this.took = null;
    this.phase = this.quest ? 'idle' : 'wait'; this.u = 0; this.t = 0; this.far = 0; this.rate = 0; this.stride = 0; this.seen = 0; this.time = 0; this.firm = []; this.firmT = 0; this.backT = 0; this.held = 0; this.wall = 0; this.falls = 0; this.down = null;
    if (G.sky && !this.quest) { G.sky.moonAt = new THREE.Vector3(...MOON.at).normalize(); G.sky.moon = MOON.k; }
    this.slipped = null; this.runner = makeRunner(this.quest ? this.quest.look : LOOK); this.yaw = STAND.yaw || 0; this.pose(0, 0);
  },
  end() {
    this.mend(false); if (this.tick) { const i = G.actors.indexOf(this.tick); if (i >= 0) G.actors.splice(i, 1); this.tick = null; }
    if (this.runner) { const r = this.runner, i = GLOWS.indexOf(r.light); if (i >= 0) GLOWS.splice(i, 1); G.scene.remove(r.rig.root); if (r.lamp.parent) r.lamp.parent.remove(r.lamp); this.runner = null; }
    if (this.on && !this.quest && G.sky) { G.sky.moonAt = null; G.sky.moon = 1; }
    if (G.music === MUSIC) G.music = null; if (this.on && !this.quest) { G.patrolOff = this.patrolWas; if (G.ironfolk) G.ironfolk.on = true; } this.on = false; this.quest = null; this.phase = 'off'; if (G.chase === this) G.chase = null;
  },
  /* how fast the run is played back, by how far behind you are */
  pace(d) { return (PACE.fast + (PACE.slow - PACE.fast) * smooth(PACE.close, PACE.far, d)) * (1 - smooth(PACE.far, LOSE.far, d)); },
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
    if (!this.on) return;
    if (!this.live) { if (this.ours()) this.start(); else if (this.quest || (G.jumped && G.jumped !== ID)) this.end(); return; }
    if (!this.ours()) { this.end(); return; }   /* the jump-in was left: nothing of it stays */
    if (!this.quest && G.ironfolk && G.ironfolk.on) G.ironfolk.on = false;   /* the streets are empty (the townsfolk arrive a moment after the city does) */
    const p = G.player, r = this.runner, s = r.s, R = this.R; this.t += dt;
    const dx = p.pos.x - s.x, dy = p.pos.y - s.y, dz = p.pos.z - s.z, d = Math.hypot(dx, dz), d3 = Math.hypot(d, dy);
    this.behind = d3;
    if (this.phase === 'idle') {
      /* a figure on the roof's edge with a lantern, for whoever looks up: turned to you when you are near, and to the mountains when nobody is */
      const near = d < 70; this.yaw += Math.atan2(Math.sin((near ? Math.atan2(-dx, -dz) : 0) - this.yaw), Math.cos((near ? Math.atan2(-dx, -dz) : 0) - this.yaw)) * Math.min(1, dt * 2); this.pose(dt, 0);
      s.look = near ? V.set(p.pos.x, p.pos.y + 1.55, p.pos.z) : null; s.vx = s.vz = 0; s.gesture = HELD_UP; if (this.quest.near(p)) { this.phase = 'wait'; this.t = 0; }
    } else if (this.phase === 'wait') {
      /* on the roof's edge, looking at you: it goes when you come for it, or soon enough anyway */
      this.yaw = Math.atan2(-dx, -dz); this.pose(dt, 0); s.look = V.set(p.pos.x, p.pos.y + 1.55, p.pos.z); s.vx = s.vz = 0; s.gesture = HELD_UP;
      const moved = Math.hypot(p.pos.x - STAND.you[0], p.pos.z - STAND.you[1]);
      if (this.t > STAND.wait || (this.t > 0.4 && moved > 1.5)) { this.phase = 'run'; this.t = 0; G.music = MUSIC; G.emit('chase', 'run'); if (this.quest) this.quest.run(); }
    } else if (this.phase === 'run') {
      this.time += dt;
      /* the fork: which way down the row's end, by where you are when it gets there */
      for (const f of FORKS) if (!this.took && this.u * 10 >= AT[f.id]) { this.took = d3 < FORK.close ? f.id : 'main'; if (this.took === f.id) this.R = ROUTE.slice(0, AT[f.id]).concat(f.rows); }
      let rate = this.pace(d3); if (this.quest && d3 < 6) rate *= 1.22;   /* (nobody lays a hand on her) */ const slip = !(this.quest && d3 < 6) && SLIPS.find((q) => this.u >= q[0] && this.u < q[0] + q[1]);
      if (slip) { rate *= 0.5; if (this.slipped !== slip) { this.slipped = slip; if (G.sound) { G.sound.play('gg_stone', { at: r.rig.root.position, vol: 0.22, pitch: 1.9 }); G.sound.play('step_stone', { at: r.rig.root.position, vol: 0.5, pitch: 1.6 }); } } }
      if (P.m === 2) rate = Math.min(rate, 0.9);   /* a pull up is not hurried */
      if (P.m !== 0) rate = Math.max(rate, PACE.slow);   /* nobody waits in the air */
      this.held = Math.max(0, this.held - dt); if (this.held > 0 && P.m === 0) rate = 0;   /* (while you are set back on a roof) */
      const waits = rate < 0.05;
      this.rate = rate; this.u = Math.min((this.R.length - 1) / 10, this.u + dt * rate);
      const was = P.m; this.pose(dt, rate);
      if (waits) { let q = Math.atan2(-dx, -dz) - this.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); this.yaw += q * Math.min(1, dt * 5); s.yaw = this.yaw; r.rig.root.rotation.y = this.yaw; s.vx = s.vz = 0; s.gesture = HELD_UP; }   /* far behind: it waits, turned to you, the lantern held up */
      /* it looks back now and then, more often when you are close */
      this.seen -= dt; const lookFor = d3 < 16 ? 0.9 : 0.5; if (this.seen < -2.6) this.seen = lookFor;
      s.look = (this.seen > 0 || waits) && P.m === 0 ? V.set(p.pos.x, p.pos.y + 1.5, p.pos.z) : null;
      /* its feet, heard: slate under them on the roofs, stone in the street */
      if (P.m === 0) { this.stride += Math.hypot(s.vx, s.vz) * dt; if (this.stride > 1.25) { this.stride = 0; if (G.sound) G.sound.play('step_stone', { at: r.rig.root.position, vol: 0.34, pitch: s.y > 228 ? 1.45 : 1 }); } }
      else if (was === 0 && P.m === 1 && G.sound) G.sound.play('jump', { at: r.rig.root.position, vol: 0.3 });
      if (this.u >= (this.R.length - 1) / 10 - 0.01) { this.phase = 'bay'; this.t = 0; if (this.quest) { this.quest.top(s); return; } }
      /* lost: it has waited long enough, and the try ends without a word */
      this.far = waits && !this.held ? this.far + dt : 0;
      if (this.far > LOSE.secs) { this.phase = 'lost'; this.t = 0; G.emit('chase', 'lost'); if (this.fade) this.fade(1, 0.9); }
      else if (this.caught(p, d, dy)) return;
      this.fallen(p, dt);
    } else if (this.phase === 'bay') {
      /* nowhere left to run: it turns to face you */
      this.yaw += Math.atan2(Math.sin(Math.atan2(-dx, -dz) - this.yaw), Math.cos(Math.atan2(-dx, -dz) - this.yaw)) * Math.min(1, dt * 6); this.pose(dt, 0); s.vx = s.vz = 0; s.yaw = this.yaw; r.rig.root.rotation.y = this.yaw;
      s.look = V.set(p.pos.x, p.pos.y + 1.5, p.pos.z); this.time += dt; if (!this.caught(p, d, dy)) this.fallen(p, dt);
    } else if (this.phase === 'caught') {
      /* run down: a stagger, then bent over and out of breath, a hand on the parapet where there is one, the lantern set down */
      s.vx = s.vz = s.vy = 0; s.look = null; s.sneak = false; s.mode = this.t < 0.45 ? 'stagger' : 'move'; s.u = Math.min(1, this.t / 0.45); s.gesture = this.t >= 0.45 && !(this.wall && this.step > 0) ? (this.wall ? SPENT_WALL : SPENT) : null;
      if (this.wall && this.step > 0 && this.t >= 0.3) { const m = Math.min(this.step, dt * 2.2); this.step -= m; s.x -= Math.sin(this.wall) * m; s.z -= Math.cos(this.wall) * m; r.rig.root.position.set(s.x, s.y, s.z); s.vx = -Math.sin(this.wall) * 2.2; s.vz = -Math.cos(this.wall) * 2.2; }   /* a step or two to the parapet */
      if (this.wall && this.t >= 0.3) { let q = this.wall - this.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); this.yaw += q * Math.min(1, dt * 5); s.yaw = this.yaw; r.rig.root.rotation.y = this.yaw; }
      if (this.t >= 0.7 && !this.down && !(this.wall && this.step > 0)) { const c = Math.cos(this.yaw), sn = Math.sin(this.yaw), lx = -0.55, lz = -0.1; this.down = true; r.lamp.parent.remove(r.lamp); r.lamp.position.set(s.x + lx * c + lz * sn, s.y + 0.2, s.z - lx * sn + lz * c); r.lamp.rotation.set(0, 0, 0); G.scene.add(r.lamp); }
      if (this.t > 1.4 && G.music === MUSIC) G.music = null;
    } else if (this.phase === 'lost') {
      if (this.t > 0.9) r.rig.root.visible = false; if (this.t > 1.3 && this.quest) { this.quest.lost(); return; } if (this.t > 1.3 && this.again) { const again = this.again; this.again = null; again(); return; }
    }
    r.anim.update(dt, s);
    /* the lantern's glow: a point of light kept at a size on the screen from far off, a small flame near; and the
       pool of light it throws goes where it goes */
    r.lamp.getWorldPosition(V); r.light.x = V.x; r.light.y = V.y - 0.35; r.light.z = V.z;
    const cd = G.camera.position.distanceTo(V), nearK = smooth(5, 12, cd);
    r.halo.material.opacity = (0.45 + 0.3 * nearK) + 0.15 * Math.sin(G.t * 9.3) * Math.sin(G.t * 3.1); r.halo.scale.setScalar(0.24 + (Math.max(0.75, cd * 0.034) - 0.24) * nearK);
  },
  /* off the roofs: back on the last firm one, behind a fade. Where the written run passes nearest you says how high you should be */
  fallen(p, dt) {
    if (this.backT > 0) { this.backT -= dt; if (p.vel.y < -4) p.vel.y = -4;   /* (nobody lands hard behind the fade) */ if (this.backT <= 0) { const f = this.firm[0]; if (f) { p.pos.set(f[0], f[1] + 0.05, f[2]); p.vel.set(0, 0, 0); p.yaw = f[3]; p.grounded = true; if (G.cam) G.cam.yaw = f[3]; } this.firm.length = Math.min(1, this.firm.length); if (this.fade) this.fade(0, 0.5); } return; }
    if (p.dead) return;
    const R = this.R, i1 = Math.min(R.length - 1, Math.ceil(this.u * 10) + 20); let best = 1e9, by = 0;
    for (let i = 0; i <= i1; i += 2) { const q = R[i], e = (q[0] - p.pos.x) ** 2 + (q[2] - p.pos.z) ** 2; if (e < best) { best = e; by = q[1]; } }
    best = Math.sqrt(best);
    if (best < FALL.near && p.pos.y < by - FALL.drop) { this.falls++; this.backT = FALL.back; this.held = 2.2; if (this.fade) this.fade(1, FALL.back * 0.9); return; }
    this.firmT -= dt; if (p.grounded && best < 4 && Math.abs(p.pos.y - by) < 2.5 && this.firmT <= 0) { this.firmT = 0.4; this.firm.push([p.pos.x, p.pos.y, p.pos.z, p.yaw]); if (this.firm.length > 3) this.firm.shift(); }
  },
  caught(p, d, dy) {
    if (this.quest) return false;
    const hit = p.act && p.hitting && p.hitting() && d < CATCH.blow && Math.abs(dy) < 1.8, ran = d < CATCH.reach && Math.abs(dy) < 1.4;
    if (!hit && !ran) return false;
    this.phase = 'caught'; this.t = 0; this.where = this.u; if (G.sound) G.sound.play(hit ? 'hit_dull' : 'tackle', { at: this.runner.rig.root.position, vol: 0.7 });
    /* a parapet within reach of where it stands: it turns to it and leans on it */
    { const s = this.runner.s, Z = Zones.ironhaven; this.wall = 0; this.step = 0;
      for (const far of [0.6, 0.9, 1.2, 1.5, 1.8, 2.2, 2.6, 3.0, 3.4, 3.8, 4.2]) { for (let k = 0; k < 16 && !this.wall; k++) { const a = this.yaw + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.39, h = Z.groundAt(s.x - Math.sin(a) * far, s.z - Math.cos(a) * far, s.y + 1.6) - s.y; if (h > 0.7 && h < 1.4 && Z.clearAt(s.x - Math.sin(a) * (far - 0.6), s.z - Math.cos(a) * (far - 0.6), s.y + 0.3, 1.3, null, 0.42)) { this.wall = a || 1e-6; this.step = Math.max(0, far - 0.6); }   /* (and room to stand at it: not at the flag's pole) */ } if (this.wall) break; } }
    G.emit('chase', 'caught');
    return true;
  },
};
const MUSIC = 'skirmish', ID = 'ironhaven-chase';
/* three things it does with its hands that no gesture had: the lantern held up to be seen; bent over, hands on its knees; and one hand on a parapet */
const HELD_UP = (P) => { P.lw = 1; P.lh.set(-0.34, 1.86, -0.16); };
const SPENT = (P, t) => { const b = Math.sin(t * 5.2) * 0.035; P.lean += 0.5 + b; P.crouch += 0.1 - b * 0.5; P.head = -0.25; P.rw = 1; P.lw = 1; P.rh.set(0.2, 0.6 - b, -0.3); P.lh.set(-0.2, 0.6 - b, -0.3); };
const SPENT_WALL = (P, t) => { const b = Math.sin(t * 5.2) * 0.035; P.lean += 0.5 + b; P.crouch += 0.07; P.head = -0.34; P.rw = 1; P.lw = 1; P.rh.set(0.24, 1.04, -0.62); P.rd.set(0, 1, -0.1); P.lh.set(-0.2, 0.62 - b, -0.26); };
/* where it loses time: a loose tile under its foot, [seconds into the run, how long] */
export const SLIPS = [[9.5, 0.7], [22.5, 0.7], [31, 0.6]];
G.chaseKit = { Chase, ROUTE, FORKS, PROPS, STAND, MOON, at };

/* the jump-in (game/jumps.js spreads it in): past midnight, clear, on the roofs at the head of the King's Way */
export const chaseJumps = ({ again, findDay, S, fade }) => ({
  [ID]: { name: 'Ironhaven: a chase over the roofs', what: 'Past midnight on the roofs at the top of the King’s Way, the streets empty and a full moon behind you. A hooded figure holds up a lantern at the far end of a plank, looks at you, and runs: down the long row of roofs, down a builder’s stage to the street, and up onto the city wall. Run it down. A blow or running into it ends the try. Fall off a roof and you are set back on it. Fall far behind and it waits for you; twenty seconds of that and the try begins again. You have no powers here. Nothing is saved.', hour: 0.7, zone: 'ironhaven',
    say: 'Run it down: straight over the plank. Sprint, and jump the gaps.',
    at: [STAND.you[0], STAND.you[1], Math.atan2(-(ROUTE[0][0] - STAND.you[0]), -(ROUTE[0][2] - STAND.you[1]))], y: STAND.y, pitch: 0.38,   /* looked down on a little, so that the plank is seen over your own head */
    setup() { S.w.day = findDay('clear', 0.7); S.c.glide = false; }, open() { Chase.fade = fade || null; Chase.begin(again); } },
});
