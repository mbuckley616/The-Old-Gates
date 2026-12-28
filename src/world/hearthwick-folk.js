/* global THREE */
// Hearthwick's townsfolk (Session 3480): seven, as the vale's are (world/layout.js, `TOWN`; actors/folk.js): no names,
// no lines, a day read off the hour and a nod when you pass. None is one of the story's eight named people, who are
// not made yet. An eighth keeps the inn, and is spoken to (Session 3787). Each sleeps in a cottage, and its `day` is [hour, where, gesture]: at that hour it leaves for there, by
// its own way out to the road, along the road, and in by the other place's way. Where it is, is read off the clock, so
// nothing of it is saved. They are loaded after the town is built (world/hearthwick.js), because a person is an actor,
// and the land's modules are read before the actors'. Every hour and place is a first guess.
import { G } from '../game/ctx.js';
import { Actor } from '../actors/actor.js';
import { buildHuman, heldItem } from '../actors/rig.js';
import { person } from '../actors/people.js';   /* which body a person has (Session 3610) */
import { HumanAnim } from '../actors/anim.js';
import './hearthwick-ways.js';   /* the places one may ask the way to (Session 3787), on a line of its own */
import { heightAt } from './land.js';
import { dampAngle, rng } from '../core/util.js';

const _a = new THREE.Vector3(), PACE = 1.25, PACE_OLD = 0.9;
export const WICKFOLK = [
  { home: 'c1', look: { tunic: 0x5a3e2a, hairStyle: 'short', apron: 0x4a3a2a }, day: [[5.8, 'well', 'scrub'], [7.5, 'yard', 'arms'], [12.5, 'bar', 'talk'], [14.4, 'mill', 'arms'], [18.6, 'hearth', 'warm'], [22.0, 'c1']] } /* (he stood in the stable's aisle until Wat did: Session 3901) */,
  { home: 'c2', look: { tunic: 0x6a5a3a, hairStyle: 'short' }, tool: 'hoe', day: [[5.6, 'rows', 'hoe'], [12.2, 'cross', 'arms'], [13.2, 'rows', 'hoe'], [18.0, 'bar2', 'talk'], [21.6, 'c2']] },
  { home: 'c3', look: { tunic: 0x4e4a36, hairStyle: 'short', beard: true }, tool: 'hoe', day: [[5.4, 'wheat', 'hoe'], [18.2, 'room', 'talk'], [22.2, 'c3']] },
  { home: 'c7', look: { woman: true, dress: true, tunic: 0x7a4a3a, apron: 0xd0c4a8, skirt: 'long', hairStyle: 'bun' }, day: [[6.6, 'wash', 'scrub'], [11.6, 'c7'], [13.4, 'cross2', 'talk'], [16.5, 'c7'], [19.0, 'room2', 'talk'], [21.4, 'c7']] },
  { home: 'c4', look: { tunic: 0x54504a, hair: 0xc0c0b8, hairStyle: 'short', beard: true }, old: true, day: [[7.8, 'graves', 'pray'], [10.2, 'cross', 'arms'], [12.4, 'c4'], [15.2, 'smithy', 'warm'], [18.4, 'hearth2', 'warm'], [21.0, 'c4']] },
  { home: 'c5', look: { tunic: 0x3e5a4a, hairStyle: 'tail' }, day: [[7.2, 'cross', 'arms'], [10.0, 'mill', 'arms'], [14.0, 'well', 'scrub'], [18.8, 'bar', 'talk'], [22.6, 'c5']] } /* (he kept the trader's counter until Godric did: Session 3962) */,
  { home: 'c6', look: { woman: true, dress: true, tunic: 0x4a5a6e, apron: 0xc8bea4, skirt: 'long', hairStyle: 'tail' }, day: [[7.9, 'well', 'scrub'], [10.4, 'c6'], [12.6, 'cross2', 'talk'], [15.4, 'yard', 'arms'], [19.4, 'room', 'talk'], [21.8, 'c6']] },
  /* who keeps the inn, and is asked for a bed, a room and the way (game/askway.js; Session 3787): Oda since Session 3901, who has talk of her own as well (world/oda.js) and goes up
     the inn's own stair to bed. Stout, and she laughs (OG-082) */
  { home: 'stair', keeps: true, look: { woman: true, dress: true, fair: 0.42, faceSeed: 5, skin: 0xc48f6c, hair: 0x8a4a26, tunic: 0x7a3a2c, sleeve: 0xd8ceb4, apron: 0xd4c8a8, trim: 0x5a2a20, skirt: 'long', hairStyle: 'bun', bulk: 1.24, shoulders: 1.06 }, day: [[6.2, 'keep', 'arms'], [23.7, 'stair']] },
];
const SKIN = [0xc9966f, 0xb88660, 0xd0a482, 0xa8784f, 0xc49470], HAIR = [0x2a1c14, 0x5a3a1e, 0x8a5a2a, 0x3a2a1a, 0x9a6a3a], CLOTH = [0x9a8460, 0xb89a70, 0xc8b490, 0x86704e], LEGS = [0x3a3026, 0x2e2a26, 0x4a3c2a];
function lookOf(i, o) {
  const R = rng('wick:' + i), pick = (a) => a[Math.floor(R() * a.length)];
  const L = { skin: pick(SKIN), hair: pick(HAIR), tunic: 0x6a5a40, sleeve: pick(CLOTH), trousers: pick(LEGS), boots: 0x2a1c12, leather: 0x3a2a1a, trim: 0x4a3c2a, skirt: 'tunic', bulk: 0.94 + R() * 0.16, shoulders: 0.94 + R() * 0.1, ...o.look };
  if (L.beard === true) L.beard = L.hair; if (L.dress === true) L.dress = L.tunic;
  if (o.old) { L.bulk = 0.9; L.shoulders = 0.9; }
  return L;
}
const face = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));
/* where they go: each a place with the way out from it to the road (`via`); places with the same `g` are walked
   between directly. `hide`: gone indoors there */
function placesOf(AT) {
  const I = AT.inn, P = I.P, pt = (lx, lz) => { const q = P(lx, lz); return { x: q[0], z: q[1] }; }, w = ([x, z]) => ({ x, z });
  const door = [pt(-1.55, -4.2), w(I.door), { x: 341.4, z: 386.6 } /* straight out to the road, and not aslant across where the rope of horses stands (world/wickafter.js; Session 3929) */], inn = (lx, lz, tx, tz, more = []) => { const a = pt(lx, lz), t = pt(tx, tz); return { ...a, yaw: face(a.x, a.z, t.x, t.z), g: 'inn', via: [...more, ...door] }; };
  const yardWay = [{ x: 356, z: 373 }, { x: 356, z: 382.5 }], out = {
    keep: inn(1.75, -0.3, -0.6, -1.9),   /* the innkeeper's, at the bar's end: there is no room to stand behind it (Session 3787) */
    bar: inn(0.75, 2.3, 1.6, 2.3), bar2: inn(0.75, 3.5, 1.6, 3.5), room: inn(-1.5, -1.0, -2.4, -0.2), room2: inn(-2.5, -0.1, -1.5, -1.0),
    hearth: inn(-3.5, 3.4, -3.5, 5), hearth2: inn(-2.55, 3.8, -3.3, 5),
    stair: { ...inn(-8.1, 1.75, -8.1, 5, [pt(-7.6, 0.3), pt(-1.7, -0.4)]), hide: true },   /* the foot of the stair to the floor above: where the innkeeper goes to bed (Session 3901) */
    well: { x: 354.1, z: 362.9, yaw: face(354.1, 362.9, 355.5, 361.5), g: 'yard', via: yardWay },
    yard: { x: 355.4, z: 370.5, yaw: 2.4, /* (west of where eight horses are once roped, down the yard) */ g: 'yard', via: yardWay },
    smithy: { ...w(AT.smithy), yaw: Math.PI, via: [] }, trader: { ...w(AT.trader), yaw: Math.PI, via: [] },
    cross: { x: 353.1, z: 395.4, yaw: 0.5, via: [] }, cross2: { x: 347.6, z: 396.4, yaw: -0.9, via: [] },
    wash: { x: 303.4, z: 372.9, yaw: face(303.4, 372.9, 299, 373.6), via: [{ x: 305.6, z: 374.5 }, { x: 306, z: 381 }] },   /* on the east quay (Session 3509) */
    graves: { x: 240.6, z: 402.6, yaw: Math.PI, via: [{ x: 239.4, z: 398.2 }, { x: 248, z: 394 }, { x: 258, z: 384 }, { x: 268, z: 365.5 }] },
    mill: { ...w(AT.millDoor), yaw: face(AT.millDoor[0], AT.millDoor[1], AT.millDoor[0] - 2, AT.millDoor[1]), via: [{ x: 305.5, z: 417 }, { x: 307.5, z: 409 }, { x: 313, z: 399 }, { x: 326, z: 396.5 }, { x: 331, z: 389.5 }] },   /* by the lane round the head of the cutting (Session 3509) */
    rows: { x: 348.2, z: 440, yaw: Math.PI, via: [{ x: 348.2, z: 432.5 }, { x: 346, z: 412 }, { x: 345.2, z: 400.5 }] },
    wheat: { x: 394.2, z: 426.4, yaw: Math.PI, via: [{ x: 394.2, z: 420.5 }, { x: 399.8, z: 413 }, { x: 399.8, z: 396 }] },
  };
  for (const id in AT.homes) { const hm = AT.homes[id]; out[id] = { ...w(hm.at), yaw: hm.yaw + Math.PI, hide: true, via: [w(hm.out)] }; }
  /* two homes whose lanes reach the road above the cutting, not straight across its walls (Session 3509) */
  if (out.c7) out.c7.via.push({ x: 272, z: 358.5 }, { x: 268.5, z: 365.5 }); if (out.c3) out.c3.via.push({ x: 319.5, z: 398.5 }, { x: 326, z: 396.5 }, { x: 331, z: 389.5 });
  return out;
}
function route(A, B, road) {
  let way;
  if (A === B) way = [A, B];
  else if (A.g && A.g === B.g) way = A.g === 'inn' ? [A, ...A.via.slice(0, -3), ...B.via.slice(0, -3).reverse(), B] : [A, B];
  else {
    const a = [A, ...A.via], b = [B, ...B.via], near = (p) => { let k = 0, bd = 1e9; road.forEach((q, j) => { const e = Math.hypot(q.x - p.x, q.z - p.z); if (e < bd) { bd = e; k = j; } }); return k; };
    const ia = near(a[a.length - 1]), ib = near(b[b.length - 1]), mid = ia <= ib ? road.slice(ia, ib + 1) : road.slice(ib, ia + 1).reverse();
    way = [...a, ...mid, ...b.reverse()];
  }
  const len = [0]; for (let i = 1; i < way.length; i++) len.push(len[i - 1] + Math.hypot(way[i].x - way[i - 1].x, way[i].z - way[i - 1].z));
  return { way, len, total: len[len.length - 1], hide: !!B.hide, from: !!A.hide, yaw: B.yaw };
}
export class Wickfolk extends Actor {
  constructor(i, o, places, road, zone) {
    const first = places[o.day[0][1]];
    super({ id: 'wick:' + i, team: 'folk', name: '', zone: 'deepwood', x: first.x, z: first.z, hp: 999, scale: o.old ? 0.96 : 0.97 + rng('wick:' + i + ':h')() * 0.07 });
    this.o = o; this.old = !!o.old; this.title = ''; this.turns = rng('walk:wick:' + i); this.land = zone;
    this.rig = person(lookOf(i, o)); this.anim = new HumanAnim(this.rig, { scale: this.scale, r: this.turns });
    if (o.tool) this.anim.hold(heldItem(o.tool), null);
    const D = o.day; this.legs = D.map((d, k) => ({ at: d[0], to: d[1], gesture: d[2] || null, r: route(places[D[(k + D.length - 1) % D.length][1]], places[d[1]], road) }));
    this.inside = false; this.rig.root.visible = false; G.scene.add(this.rig.root);
  }
  /* where the hour puts them: the leg they are on and how far along it */
  place(hour) {
    const L = this.legs; let k = L.length - 1; for (let j = 0; j < L.length; j++) if (L[j].at <= hour) k = j;
    const g = L[k], secs = ((hour - g.at + 24) % 24) * 100, m = secs * (this.old ? PACE_OLD : PACE), r = g.r;
    if (m >= r.total) { const q = r.way[r.way.length - 1]; return { x: q.x, z: q.z, yaw: r.yaw, there: true, hide: r.hide, gesture: g.gesture }; }
    let i = 1; while (i < r.len.length - 1 && r.len[i] < m) i++;
    const a = r.way[i - 1], b = r.way[i], t = (m - r.len[i - 1]) / Math.max(1e-6, r.len[i] - r.len[i - 1]);
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, yaw: Math.atan2(-(b.x - a.x), -(b.z - a.z)), there: false, hide: r.from && m < 0.6 };
  }
  update(dt) {
    if (G.zone !== 'deepwood' || G.region !== 'deepwood') { this.rig.root.visible = false; return; }
    const p = G.player, q = this.place(G.sky.hour), pos = this.pos;
    const was = { x: pos.x, z: pos.z }; pos.x = q.x; pos.z = q.z;
    const moved = Math.hypot(pos.x - was.x, pos.z - was.z), jumped = moved > 3;
    const d = this.dist(p), near = !q.hide && d < 130;
    this.rig.root.visible = near; this.inside = !!q.hide;
    if (!near) { this.yaw = q.yaw; return; }
    pos.y = this.land.groundAt(pos.x, pos.z, heightAt(pos.x, pos.z) + 1.4);
    let look = null, gesture = q.there ? q.gesture : null, vx = 0, vz = 0;
    if (!q.there && dt > 0 && !jumped) { const v = moved / dt; if (v > 0.05 && v < 3) { vx = (pos.x - was.x) / dt; vz = (pos.z - was.z) / dt; } }
    const tool = gesture === 'hoe'; if (tool && this.anim.draw < 1) gesture = null;
    this.yaw = jumped ? q.yaw : dampAngle(this.yaw, q.yaw, q.there ? 3 : 8, dt);
    /* a nod in passing: within a few metres they look at you, and stop their work to do it when you are right by them */
    if (d < 5 && !p.dead) { look = p.headPos(_a); if (q.there && d < 2.6 && gesture !== 'pray') gesture = null; } if (this.pointing) gesture = this.pointing;   /* the innkeeper shows the way (game/askway.js; Session 3787) */
    if (d < 0.8 && !p.dead) { const k = (0.8 - d) / (d || 1); p.pos.x += (p.pos.x - pos.x) * k; p.pos.z += (p.pos.z - pos.z) * k; }
    const s = this.st;
    s.x = pos.x; s.y = pos.y; s.z = pos.z; s.yaw = this.yaw; s.vx = vx; s.vz = vz; s.vy = 0; s.mode = 'move'; s.u = 0; s.armed = tool; s.block = false; s.action = null; s.gesture = gesture; s.look = look;
    this.anim.update(dt, s);
  }
}
export function spawnWickfolk(AT, zone, road) {
  if (G.wick) return G.wick;
  const places = placesOf(AT);
  G.wick = WICKFOLK.map((o, i) => new Wickfolk(i, o, places, road, zone)); G.actors.push(...G.wick);
  return G.wick;
}
