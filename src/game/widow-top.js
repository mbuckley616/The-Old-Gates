/* global THREE */
// What is seen of the widow's fire (Session 4168; the errand, its words and its stages are game/widow.js). It comes with the city, and stands only in
// its own hours and only while it is wanted: nothing of it is left in Ironhaven by day, or once it is done, but the fire on the tower.
//
//   the lantern   after midnight somebody stands on the roof's edge at the top of the King's Way with a lantern held up: game/chase.js, with a quest of its
//                 own (`Q`). A roofer's ladder leans in the lane under it, for the roofs are not to be climbed to from the street
//   the tower     she runs there, by the long way round. Her fire is built up over the watch's low basket, and can be seen across the city
//   the thing     comes in over the roofs from the north as her words stop, whichever you chose. It is a gargoyle (actors/gargoyle.js) in a court
//                 eleven metres wide, and no ordinary one: scorched black, lit like embers; it will not lie still to be killed, and it drinks her fire and breathes
//                 it out (`HIT`, and `gg` and `hearth` below; Session 4203)
//   a death       up there wakes you at the foot of the tower's stair, and nowhere else you have slept is forgotten
import { G, say } from './ctx.js';
import { S, flag } from './state.js';
import { Talk } from './quests.js';
import { addSpot, fadeTo, place } from './play.js';
import { POINTS } from './rest.js';
import { Folk, LOOKS } from '../actors/folk.js';
import { Foe } from '../actors/foes.js';
import { COURTS } from '../actors/gargoyle.js';
import { Zones } from '../world/collide.js';
import { lambert } from '../render/shared.js';
import { acting } from './act-one.js';
import { NELL, ROOFS, THING, TOWER, Widow, at, dark, hours, nellSpeaks, wireTop } from './widow.js';

const ZONE = 'ironhaven', V3 = THREE.Vector3, PI = Math.PI, T = TOWER, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
/* she runs hooded, and has it down by her fire */
LOOKS[NELL] = { fair: 0.6, woman: true, skin: 0xc9a27e, hair: 0x4a3222, hairStyle: 'bun', tunic: 0x56617c, sleeve: 0x8a8678, trousers: 0x3c4152, boots: 0x25211c, leather: 0x4a3e33, apron: 0xcfc6ae, skirt: 'tunic', bulk: 0.94 };
const HOODED = { ...LOOKS[NELL], hood: 0x4c5670 };

/* where she stands by it, where she gets down when it comes, the foot of the stair up to her, and how near is near */
const BY = { x: 61.7, z: -82.2, yaw: 0.6 }, DOWN = { x: 66.6, z: -80.6 }, FOOT = { x: 47.4, y: 233, z: -85.6, yaw: -PI / 2 };
const NEAR = 120, HIGH = T.y - 2.4, BACK = 20;   /* (one who rolls off down the stair has this many seconds to climb back before it goes to its stone and mends) */
/* the fight, held to one who has just come to the city. It was the third grade's own numbers (190, 19; docs/devlog/4168.md), and one dive turned aside was the
   whole of it. Now no one opening is worth more than a fifth of it or so, and it has the health for five (Session 4203, measured there): what it will bear, and its
   fire, are the `gg` of its court. Each is over what game/grades.js would raise it to */
export const HIT = { hp: 660, power: 29 };

const off = (p, o) => Math.hypot(p.x - o.x, p.z - o.z), kit = () => G.chaseKit;
const onTop = (p) => p.y > HIGH && off(p, T) < T.r + 1.2;
let world = null, nell = null, foe = null, fire = null, ladder = null, moon = false, was = null, live = false, kept, seen = -1, down = 0;

// ---------------------------------------------------------------- the chase, with her in it
const Q = {
  look: HOODED,
  on: () => S.w === world && acting() && at() < 20 && G.zone === ZONE && (kit().Chase.phase !== 'idle' || (hours() && !!G.player && off(G.player.pos, ROOFS) < 260)),
  near(p) { const [x, z] = kit().STAND.you; if (p.dead || p.pos.y < 248 || Math.hypot(p.pos.x - x, p.pos.z - z) > 12) return false; night(true); return true; },
  run() { Widow.seen(); },
  top() { kit().Chase.end(); live = true; Widow.reached(); },
  lost() { stand(); night(false); fadeTo(0, 0.8); G.emit('note', 'The lantern is gone. It will be back where you first saw it.'); },
};
const mine = () => (G.chase && G.chase.quest === Q ? G.chase : null);
function stand() { const C = kit().Chase; C.fade = (v, secs) => fadeTo(v, secs); C.begin(null, Q); }

/* the chase's own night, for as long as the errand has you: its moon, no patrol, and nobody in the streets */
function night(on) {
  if (on === moon) { if (on && G.ironfolk && G.ironfolk.on) G.ironfolk.on = false; return; } moon = on;
  if (on) { was = !!G.patrolOff; G.patrolOff = true; if (G.sky) { G.sky.moonAt = new V3(...kit().MOON.at).normalize(); G.sky.moon = kit().MOON.k; } if (G.ironfolk) G.ironfolk.on = false; }
  else { G.patrolOff = was; if (G.sky) { G.sky.moonAt = null; G.sky.moon = 1; } if (G.ironfolk) G.ironfolk.on = true; }
}

// ---------------------------------------------------------------- what stands: the ladder in the lane, and her fire
const box = (m, w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; };
const drop = (root) => { G.scene.remove(root); root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); };
function lean(on) {
  if (!on) { if (ladder) { drop(ladder); ladder = null; } return; } if (ladder) return;
  const wood = lambert({ color: 0x6b5138 }), pole = lambert({ color: 0x4a3a2a }), a = new V3(ROOFS.x, ROOFS.y - 0.1, ROOFS.z), b = new V3(ROOFS.x, 255.3, -287.1), len = a.distanceTo(b), g = new THREE.Group(); g.name = 'widow:ladder';
  for (const x of [-0.27, 0.27]) g.add(box(pole, 0.08, 0.09, len, x, 0, 0)); for (let s = -len / 2 + 0.3; s < len / 2; s += 0.34) g.add(box(wood, 0.5, 0.05, 0.06, 0, 0.01, s));
  g.position.copy(a).add(b).multiplyScalar(0.5); g.up.set(0, 0, 1); g.lookAt(b); G.scene.add(g); ladder = g;
}
/* a light in the air: soft at its edge, and never lost in the haze */
let soft = null;
function glow(r, g, b) {
  if (!soft) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), q = c.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [at, a] of [[0, 1], [0.15, 0.45], [0.4, 0.12], [0.7, 0.025], [1, 0]]) q.addColorStop(at, `rgba(255,255,255,${a})`); c.fillStyle = q; c.fillRect(0, 0, 64, 64); soft = new THREE.CanvasTexture(cv); }
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: new THREE.Color(r, g, b), transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
}
/* her lantern, for whoever looks up from the street */
let spark = null;
function shine(C) {
  const r = C && C.live && C.runner, on = !!r && C.phase !== 'lost'; if (!on) { if (spark) spark.visible = false; return; } if (!spark) { spark = glow(5, 2.8, 0.9); spark.name = 'widow:lantern'; G.scene.add(spark); }
  spark.visible = true; r.lamp.getWorldPosition(spark.position); spark.scale.setScalar(clamp(G.camera.position.distanceTo(spark.position) * 0.06, 0.9, 5)); spark.material.opacity = 0.75;
}
/* more of her wood, stacked where the parapet is broken off beside the head of the stair: two metres and a half with a drop of eight under them, and every
   fighter who went off that roof went by there (Session 4203). As high as the parapet, and solid while it stands; the stair itself is open beside it. The
   parapet's own ring of stone holds one who comes down on the top of it (world/ironhaven-wall.js) */
const STACK = { x: -5.86, z: -1.02, yaw: 1.37, half: 1.2, deep: 0.36, high: 1 };
let bar = null;
function stack() {
  const n = 10, rows = 5, r = STACK.half / n, geo = new THREE.CylinderGeometry(r * 0.98, r * 0.98, STACK.deep * 2, 7), list = [], o = new THREE.Object3D();
  for (let j = 0; j < rows; j++) for (let i = 0; i < n - (j & 1); i++) list.push([(i + 0.5 + (j & 1) * 0.5) * 2 * r - STACK.half, r + j * (STACK.high - 2 * r) / (rows - 1), ((i * 7 + j * 5) % 5 - 2) * 0.022, i * 1.7 + j]);
  const m = new THREE.InstancedMesh(geo, [lambert({ color: 0x3a2b20 }), lambert({ color: 0x75593c }), lambert({ color: 0x75593c })], list.length); m.name = 'widow:stack'; m.castShadow = m.receiveShadow = true;
  list.forEach(([x, y, z, a], i) => { o.position.set(x, y, z); o.rotation.set(PI / 2, a, 0, 'XYZ'); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.position.set(STACK.x, 0, STACK.z); m.rotation.y = STACK.yaw; return m;
}
function shut(on) {
  if (on && !bar) bar = Zones[ZONE].box(T.x + STACK.x, T.z + STACK.z, STACK.half, STACK.deep, STACK.yaw, T.y - 0.2, T.y + STACK.high); if (bar) bar.dead = !on;
}
/* logs stood up over the watch's basket, flames twice the height of theirs, and a light that is seen from the other side of the city */
function burn(on) {
  if (!on) { if (fire) { shut(false); drop(fire.root); for (const f of fire.rows) { const i = G.fx.fires.indexOf(f); if (i >= 0) G.fx.fires.splice(i, 1); } fire = null; } return; } if (fire || !G.fx) return;
  const root = new THREE.Group(), bark = lambert({ color: 0x2c2018 }); root.name = 'widow:fire'; root.position.set(T.x, T.y, T.z);
  for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.7, 6), bark), a = i * 2.4; l.position.set(Math.cos(a) * 0.34, 2.75 + (i % 3) * 0.1, Math.sin(a) * 0.34); l.rotation.set(Math.sin(a) * -0.42, a, Math.cos(a) * 0.42); l.castShadow = true; root.add(l); }
  for (let i = 0; i < 7; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 1.1, 6), bark); l.rotation.z = PI / 2; l.rotation.y = 0.5; l.position.set(2.9 + (i % 2) * 0.05, 0.11 + Math.floor(i / 3) * 0.2, 2.3 + (i % 3) * 0.23); l.castShadow = true; root.add(l); }   /* the pile she feeds it from */
  root.add(stack()); shut(true);
  /* (a flame is drawn to ninety metres; beyond that the fire is these two, a bright heart and the light in the air about it) */
  const halo = glow(2.4, 1.05, 0.3), heart = glow(6, 3.6, 1.4); halo.position.y = heart.position.y = 4.1; root.add(halo, heart); G.scene.add(root);
  const rows = [{ x: T.x, y: T.y + 2.9, z: T.z, r: 1.7, reach: 40, zone: ZONE }, { x: T.x, y: T.y + 3.9, z: T.z, r: 1.15, reach: 40, zone: ZONE }]; G.fx.fires.push(...rows); for (const q of rows) q.full = q.r; fire = { root, rows, halo, heart };
}

// ---------------------------------------------------------------- Nell
function her() {
  if (nell) return nell; nell = new Folk(NELL, { x: BY.x, z: BY.z, yaw: BY.yaw, name: '', title: '' }); nell.zone = ''; nell.apart = true; nell.mute = true; G.folk.push(nell); G.actors.push(nell);
  Object.defineProperty(nell, 'name', { get: () => (S.c.met[NELL] ? 'Nell' : 'The woman by the fire') }); Object.defineProperty(nell, 'title', { get: () => (S.c.met[NELL] ? 'Baker' : '') });
  return nell;
}
/* got down by the parapet with her arms over her head: she runs there, and stays */
const SMALL = (P, t) => { const b = Math.sin(t * 7) * 0.012; P.lean += 0.62 + b; P.crouch += 0.34; P.head = 0.5; P.rw = P.lw = 1; P.rh.set(0.1, 0.98 + b, -0.34); P.lh.set(-0.1, 0.98 + b, -0.34); };
function cower(dt, d) {
  const f = nell, s = f.st; f.rig.root.visible = d < 130; const dx = DOWN.x - f.pos.x, dz = DOWN.z - f.pos.z, l = Math.hypot(dx, dz), go = l > 0.12;
  if (go) { const v = Math.min(4.6, l / Math.max(dt, 1e-3)); /* round the fire, and not through it */ let ux = dx / l, uz = dz / l; const rx = f.pos.x - T.x, rz = f.pos.z - T.z, r = Math.hypot(rx, rz) || 1; if (r < 1.5) { ux += rx / r; uz += rz / r; const k = Math.hypot(ux, uz) || 1; ux /= k; uz /= k; } f.pos.x += ux * v * dt; f.pos.z += uz * v * dt; f.vel.set(ux * v, 0, uz * v); f.yaw = Math.atan2(-ux, -uz); }
  else { f.vel.set(0, 0, 0); f.yaw += Math.atan2(Math.sin(-2.4 - f.yaw), Math.cos(-2.4 - f.yaw)) * Math.min(1, dt * 8); }   /* (her back to it, and her face to the wall) */
  f.pos.y = T.y; s.x = f.pos.x; s.y = T.y; s.z = f.pos.z; s.yaw = f.yaw; s.vx = f.vel.x; s.vz = f.vel.z; s.vy = 0; s.mode = 'move'; s.u = 0; s.armed = s.block = false; s.action = null; s.look = null; s.gesture = go ? null : SMALL; f.anim.update(dt, s);
}
function nellAt(on, low) {
  if (!on) { if (nell) { nell.zone = ''; nell.mute = true; nell.sits = null; nell.rig.root.visible = false; } return; }
  const f = her(); if (f.zone !== ZONE) { f.zone = ZONE; const q = low ? DOWN : BY; f.pos.set(q.x, T.y, q.z); f.vel.set(0, 0, 0); f.yaw = BY.yaw; f.home = { x: BY.x, z: BY.z, yaw: BY.yaw }; }
  if (low) f.sits = cower; else if (f.sits) { f.sits = null; f.home = { x: f.pos.x, z: f.pos.z, yaw: 0.9 }; }   /* (up again where she was, and looking at what is lying there) */
  f.mute = low || !nellSpeaks();
}

// ---------------------------------------------------------------- what comes to it
/* the nearest place on the boards that is neither the parapet nor the basket; going round, it goes round the whole tower */
function keep(x, z, o, round) { const dx = x - T.x, dz = z - T.z, l = Math.hypot(dx, dz) || 1e-3, r = round ? Math.min(l, 0.8) : clamp(l, 1.5, 4.3); o.x = T.x + dx / l * r; o.z = T.z + dz / l * r; return o; }
function court() {
  if (COURTS[THING]) return COURTS[THING];
  /* where it settles when it is left alone: on the tallest stone of the parapet, toward the mountains */
  let b = null; for (let a = -2.2; a <= -0.9; a += 0.06) { const x = T.x + Math.cos(a) * 6, z = T.z + Math.sin(a) * 6, y = Zones[ZONE].groundAt(x, z, T.y + 4); if (!b || y > b.y + 0.05) b = { x, y, z, out: [-Math.cos(a) * 2, -Math.sin(a) * 2] }; }
  return (COURTS[THING] = { top: T.y, pillars: [], show() {}, mend() {}, seat: b, keep, low: () => T.y,
    gg: { ring: 7.5, alt: 5.2, arena: 9, leash: 40, push: 4, spent: 2, spent2: 1.6, circle: [2.6, 4.2], circle2: [1.8, 3],
      wrench: 0.13, bare: 0.1, down: 2.2, feed: { first: 9, every: 22, every2: 16, draw: 2.2, knock: 3, spent: 1.6 } },
    look: { burnt: true }, hearth: { x: T.x, y: T.y, z: T.z, up: 2.9, by: 1.75, lit: () => !!fire, sink(k) { low = Math.max(low, k); } },
    lost: (f, t) => down > BACK || off(t.pos, T) > 38, wakes: (f, t) => onTop(t.pos) });
}
/* how far her fire has been drunk down, 0 to 1 (`hearth.sink`); it is some seconds coming up again */
let low = 0;
const SKY = { x: 14, y: 24, z: -50 };   /* where it is first heard, from the top: out over the roofs to the north */
function come() {
  court(); low = 0; foe = new Foe({ id: THING, kind: 'gargoyle', zone: ZONE, x: T.x, z: T.z, y: T.y, yaw: PI, hp: HIT.hp, power: HIT.power }); G.foes.push(foe); G.actors.push(foe);
  foe.pos.set(T.x + SKY.x, T.y + SKY.y, T.z + SKY.z); foe.yaw = Math.atan2(SKY.x, SKY.z); foe.grounded = false; foe.aggro(); const g = foe.gg; g.state = 'air'; g.st = 0; g.airT = 1.5; g.ang = Math.atan2(SKY.z, SKY.x); G.boss = foe; say('gg_shriek', foe.pos, 1);
}
const there = () => foe && G.foes.includes(foe) && !foe.dead;
function gone() { if (foe && G.foes.includes(foe)) { foe.release(); foe.dispose(); G.foes.splice(G.foes.indexOf(foe), 1); const i = G.actors.indexOf(foe); if (i >= 0) G.actors.splice(i, 1); if (G.boss === foe) G.boss = null; if (G.player && G.player.target === foe) G.player.target = null; } foe = null; }
G.on('death', (a) => { if (a.id === THING && acting()) Widow.killed(); });

/* one who falls up there wakes at the foot of the stair, this once: where they last slept is put back as they open their eyes */
const WAKE = 'widow:foot';
POINTS[WAKE] = { name: 'The foot of the tower', kind: 'none', region: ZONE, zone: ZONE, at: () => FOOT, lapsed: () => ({ zone: ZONE, ...FOOT }) };
function falls(p) {
  const q = at();
  if (p.dead) { if (S.w.restAt !== WAKE && q >= 20 && q <= 40 && live && G.zone === ZONE && off(p.pos, T) < 40) { kept = S.w.restAt; S.w.restAt = WAKE; } }
  else if (S.w.restAt === WAKE) { S.w.restAt = kept === undefined ? 'ironhaven' : kept; kept = undefined; G.emit('save'); }
}

// ---------------------------------------------------------------- the ladder gone up, behind a fade
let spot = false;
function spotOnce() {
  if (spot) return; spot = true;
  addSpot({ id: 'widow:ladder', zone: ZONE, x: ROOFS.x, z: ROOFS.z + 0.5, y: ROOFS.y, r: 1.9, label: 'Climb to the roofs', when: () => !!ladder && at() < 20 && (at() === 10 || !!mine()) && !(mine() && mine().phase !== 'idle'), act() {
    if (!hours()) { G.emit('note', 'There is nobody up there. Whoever it is comes after midnight.'); return; }
    G.control = false; say('ui_page'); fadeTo(1, 0.5, () => {
      const { STAND } = kit(), p = G.player; if (!mine()) stand(); place(p, STAND.you[0], STAND.you[1], PI, STAND.y); G.cam.pitch = 0.38; night(true); fadeTo(0, 0.7, () => { G.control = true; });
    });
  } });
}

function clear() { if (mine()) mine().end(); shine(null); night(false); lean(false); burn(false); nellAt(false); gone(); live = false; }
export const Top = {
  /* the one who runs, while she runs: where the compass points */
  get chasing() { const C = mine(); return C && C.live && C.phase === 'run' ? C.runner.s : null; },
  get near() { return live; },
  tick(dt, on) {
    if (S.w !== world) { clear(); world = S.w; kept = undefined; seen = -1; } const p = G.player; if (!p) return;
    if (on) falls(p); if (!on || G.zone !== ZONE) { if (live || fire || ladder || moon || mine()) clear(); return; }
    spotOnce(); const q = at(), dR = off(p.pos, ROOFS), dT = off(p.pos, T), h = hours(), C = mine();
    /* the roofs: a lantern after midnight, and the ladder by day too for one who has been told of it */
    if (q < 20) {
      lean(dR < 260 && (q === 10 || h)); if (!G.chase && h && dR < 230) stand();
      if (C && p.dead && C.phase !== 'idle') { stand(); night(false); }
      if (C && C.phase === 'idle' && q === 0 && dR < 60 && p.pos.y < 250 && seen !== S.w.day) { seen = S.w.day; G.emit('note', 'Somebody is standing on a roof over the King’s Way, holding up a lantern.'); }
    } else if (ladder) lean(false);
    /* the tower: in its hours, or for as long as you stay by it */
    live = q >= 20 && q < 50 ? (q === 40 || h || live) && dT < 400 : live && q >= 50 && dT < 60;
    down = onTop(p.pos) ? 0 : down + dt;
    const fight = q === 30 && live, late = q >= 100 && dark() && !h && G.sky.hour < 21.5;   /* (and of an evening she brings the watch their bread) */
    burn((live || (q >= 100 && flag('tower_fire'))) && dark() && dT < 1400); nellAt((live && dT < NEAR * 2) || (late && dT < NEAR * 2), fight && !Talk.id);
    if (fight && !Talk.id && !p.dead && !there() && onTop(p.pos)) { gone(); come(); } else if (foe && (!fight || dT > NEAR) && !(foe.dead && dT < NEAR)) gone();
    shine(mine()); if (fire) { const d = G.camera.position.distanceTo(fire.root.position); const k = clamp((d - 30) / 50, 0, 1), w = Math.sin(G.t * 7.1) * Math.sin(G.t * 2.3); fire.halo.scale.setScalar(Math.max(4, d * 0.17)); fire.halo.material.opacity = 0.2 + 0.5 * k + 0.05 * w; fire.heart.scale.setScalar(Math.max(2.4, d * 0.034) * (1 + 0.08 * w)); fire.heart.visible = k > 0; fire.heart.material.opacity = 0.9 * k;
      if (low || fire.sunk) { low = Math.max(0, low - dt / 5); fire.sunk = low; for (const r of fire.rows) r.r = r.full * (1 - 0.82 * low); fire.halo.material.opacity *= 1 - 0.7 * low; fire.heart.material.opacity *= 1 - 0.7 * low; } }
    const ours = (C && C.live && (C.phase === 'wait' || C.phase === 'run' || C.phase === 'lost')) || (live && h && dT < NEAR * 1.5);
    if (ours) night(true); else if (moon && !(C && C.phase === 'idle' && G.control === false)) night(false);
  },
};
wireTop(Top);
