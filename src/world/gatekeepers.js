// The Wind gate's own guard (Session 3667): in every new game since Session 3898, and on its test links. docs/story/the-wind-gate.md, approved: "Gargoyles
// asleep as stone on the great stairs, wisps over the drops, and something winged on the keeper's ground", and the
// skeletons and the wraiths leave the hall. The first two are here; the winged one is not (DECISION #3184).
//
// `keepers()` is the one place that reads the world's flag `wind_keepers`: nothing, 'all' (the first act, and the jump-in `gate-keepers`)
// or 'wisp' (the jump-in `wisp`: three wisps by the great viaduct and nobody else). Without it no row, no stone, no
// solid and no wind of this file exists, and the hall is what it was. The table of foes hands its rows to `keep`.
//
// The gargoyles are the shrine's (actors/gargoyle.js), half as strong and with no pillar to mend on, each in a court of
// its own (`COURTS`): a seat on a plinth against the stair's wall, and the part of the stairs it fights over (`ways`).
// Five more plinths carry five of the same shape that are only stone. A sleeper is told from those by what a carving
// would not have: dust falls from it now and then, as it breathes. One wakes at a time.
import { G } from '../game/ctx.js';
import { flag } from '../game/state.js';
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { COURTS, GargAnim, buildGargoyle } from '../actors/gargoyle.js';
import { air, WI } from '../actors/wisp.js';
import { targetOf } from '../actors/foes.js';

const H = 1.5 /* a plinth's height */, E = -Math.PI / 2, W = Math.PI / 2, S = Math.PI, N = 0;   /* which way a plinth looks */
/* what wakes one: walked near, run past, crept by; and a blow struck anywhere within `noise` */
export const WAKE = { walk: 4.6, run: 11, creep: 1.1, noise: 14, tall: 6 };
const HIT = { hp: 125, power: 11 };
/* (none may stand on a rib of the walls, three metres wide and a metre and a half deep every twelve and a half: the first
   stood half in one until Session 3679) */
/* the sleepers: a plinth, and the ways it may fight over, [x0, x1, z0, z1] */
const SLEEP = [
  { id: 'gate:garg:0', x: -47.4, y: -16, z: -57.1, yaw: N, ways: [[-50.3, -45.2, -91, -58.4], [-45.2, -17, -62.9, -58]] },   /* the descent's first landing */
  { id: 'gate:garg:1', hp: 112 /* a tenth less than the others: held out of the ribs it was a fifth longer to beat (Session 3679) */, x: 48.4, y: -31, z: -194.9, yaw: S, ways: [[45.2, 50.3, -194.4, -155], [23, 45.2, -194.4, -189.2]] },   /* the climb's first landing */
  { id: 'gate:garg:2', x: -50.9, y: 26, z: -157.6, yaw: E, ways: [[-50.3, -23.4, -158.9, -147.2], [-50.3, -45.2, -187, -158.9]] },   /* the north-west tower */
];
/* and the ones that are only stone: on the same stairs, before and after them, at the height the stair has there */
const STILL = [{ x: -26, z: -57.1, yaw: N }, { x: -50.9, z: -96.4, y: -30, yaw: E }, { x: 50.9, z: -151, y: -10, yaw: W }, { x: 50.9, z: -98.5, y: 12, yaw: W }, { x: -38, z: -158.9, y: 26, yaw: S }];
const wisp = (id, x, y, z, line, slotW = 0) => ({ id: 'gate:wisp:' + id, kind: 'wisp', zone: 'gate', x, z, y: y + WI.high, line, slotW });
const WISPS = [
  wisp('stair', -41.5, -22, -80, [-41.5, -69, -41.5, -90.5]),                                                       /* the descent's long flight */
  wisp('climb:0', 41.3, 0, -132, [41.3, -118, 41.3, -147], 0), wisp('climb:1', 41.3, -2, -141, [41.3, -118, 41.3, -147], 1),   /* the climb's last */
  wisp('span:0', 12, 12, -110.6, [32, -110.6, -16, -110.6], 0), wisp('span:1', 4, 12, -95.4, [32, -95.4, -16, -95.4], 1),       /* the great viaduct, one a side */
  wisp('hung', -21, 27, -132, [-21, -116, -21, -143]),                                                                  /* the hung bridge */
];
const ALONE = [wisp('one', 14, 12, -110.6, [30, -110.6, 4, -110.6]), wisp('two:0', -8, 12, -110.6, [2, -110.6, -17, -110.6], 0), wisp('two:1', -10, 12, -95.4, [2, -95.4, -17, -95.4], 1)];

/* the one reading of the flag */
export const keepers = () => flag('wind_keepers') || null;
/* the table of foes, as it is or with this guard in place of the hall's dead (actors/foes.js, `table`) */
export function keep(rows) {
  if (G.act) rows = G.act.keep(rows);   /* the first act's links: no Warden within, and nothing let out at a barred door (world/act-gate.js; Session 3710) */
  const k = keepers(); if (!k || G.region !== 'vale' /* the gate is the vale's: in any other region nobody of it is made (Session 3898) */) return rows;
  rows = rows.filter((o) => o.zone !== 'gate' || (o.kind !== 'dead' && o.kind !== 'wraith')); if (k === 'wisp') return [...rows.filter((o) => o.zone !== 'gate'), ...ALONE];
  courts(); return [...rows, ...SLEEP.map((q) => ({ id: q.id, kind: 'gargoyle', zone: 'gate', x: q.x, z: q.z, y: q.y, yaw: q.yaw, hp: q.hp || HIT.hp, power: HIT.power })), ...WISPS];
}

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function courts() {
  for (const q of SLEEP) {
    if (COURTS[q.id]) continue; let y = q.y;
    COURTS[q.id] = {
      top: q.y, pillars: [], show() {}, mend() { y = q.y; }, seat: { x: q.x, y: q.y + H, z: q.z, out: [-Math.sin(q.yaw) * 2.2, -Math.cos(q.yaw) * 2.2] },
      gg: { ring: 5, alt: 4.6, arena: 14, push: 8, leash: 34, spent: 1.8, spent2: 1.5 },
      /* the nearest place on its stairs */
      keep(x, z, o, round) { let b = 1e9; for (const w of q.ways) { const cx = clamp(x, w[0], w[1]), cz = clamp(z, w[2], w[3]), d = Math.hypot(cx - x, cz - z); if (d < b) { b = d; o.x = cx; o.z = cz; } }
        /* but one who has gone over the edge and stands on a floor far below is gone down to, not circled over for ever: round a place out from the stairs, so that it has clear air down (Session 3679) */
        if (b > 0.5 && Zones.gate.groundAt(o.x, o.z, q.y + 3) > y + 4) { const k = round ? 6.5 : 0; o.x = clamp(x - Math.sign(x) * k, -47, 47); o.z = clamp(z, -191, -61); } return o; },
      low(f) { const t = targetOf(f); if (t && t.grounded) y = t.pos.y; return y; },
      lost: (f, t) => Math.abs(t.pos.y - q.y) > 24,
      /* and circling, it eases further off the walls, where there is room for its wings (Session 3679) */
      hold(p, dt) { p.x = clamp(p.x, -50.6, 50.6); p.z = clamp(p.z, -194.6, -57.4); if (dt) { const ix = clamp(p.x, -48.4, 48.4), iz = clamp(p.z, -192.4, -59.6), k = 5 * dt; p.x += clamp(ix - p.x, -k, k); p.z += clamp(iz - p.z, -k, k); } },
      wakes(f, t) {
        if (Math.abs(t.pos.y - q.y) > WAKE.tall || G.foes.some((e) => e !== f && e.type === 'gargoyle' && !e.dead && e.ai === 'fight')) return false;
        const d = Math.hypot(t.pos.x - q.x, t.pos.z - q.z), v = Math.hypot(t.vel.x, t.vel.z), hit = t.act && t.hitting && t.hitting() && t.act.hit && t.act.hit.size;
        return d < (hit ? WAKE.noise : t.sneak ? WAKE.creep : v > 6.3 ? WAKE.run : WAKE.walk);
      },
    };
  }
}

// ---- the plinths and what sits on them, made the first time they are asked for
let group = null, solids = [], sift = 0;
const groundOf = (q) => (q.y !== undefined ? q.y : Zones.gate.groundAt(q.x, q.z, 0));
/* the gargoyle's own body in its sleeping pose, as plain stone: its skin worked out once and kept, so five cost one draw */
function carvings(at) {
  const rig = buildGargoyle(), f = { gg: { state: 'stone', st: 0 }, act: null, mode: 'move', grounded: true, vel: new THREE.Vector3(), pos: new THREE.Vector3(), room: 1 /* its tail curled in, off the wall behind it, as a sleeper's is */ }, an = new GargAnim(rig, f, () => 0.4);
  for (let i = 0; i < 60; i++) an.update(0.05, { x: 0, y: 0, z: 0, yaw: 0, look: null });
  const g = rig.mesh.geometry, P = g.attributes.position, v = new THREE.Vector3(), one = new Float32Array(P.count * 3); rig.root.updateMatrixWorld(true); rig.mesh.skeleton.update();
  for (let i = 0; i < P.count; i++) { rig.mesh.getVertexPosition(i, v); v.toArray(one, i * 3); }
  const n = at.length, pos = new Float32Array(one.length * n), col = new Float32Array(one.length * n), idx = [], C = g.attributes.color, I = g.index;
  at.forEach((q, k) => { const c = Math.cos(q.yaw), s = Math.sin(q.yaw), m = q.flip ? -1 : 1, o = k * P.count;
    for (let i = 0; i < P.count; i++) { const x = one[i * 3] * m, z = one[i * 3 + 2], j = (o + i) * 3; pos[j] = q.x + x * c + z * s; pos[j + 1] = q.top + one[i * 3 + 1]; pos[j + 2] = q.z - x * s + z * c; col[j] = C.getX(i); col[j + 1] = C.getY(i); col[j + 2] = C.getZ(i); }
    const cnt = I ? I.count : P.count; for (let i = 0; i < cnt; i += 3) { const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, d = I ? I.getX(i + 2) : i + 2; if (m > 0) idx.push(o + a, o + b, o + d); else idx.push(o + a, o + d, o + b); } });
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.setIndex(idx); out.computeVertexNormals();
  const mat = rig.mesh.material; mat.userData.tint.value.setRGB(1.106, 1.14, 1.186); rig.seams.geometry.dispose(); rig.seams.material.dispose(); g.dispose();
  const mesh = new THREE.Mesh(out, mat); mesh.name = 'gate:stills'; mesh.frustumCulled = false; return mesh;
}
function build() {
  const Z = Zones.gate, M = new Mesher(3667); M.at(0, 0, 0); group = new THREE.Group(); group.name = 'gate:keepers';
  const plinth = (q, y) => {
    const s = Math.sin(q.yaw), c = Math.cos(q.yaw), bx = q.x + s * 0.2, bz = q.z + c * 0.2, ax = Math.abs(s) > 0.5;   /* (set back a little, to the wall) */
    const slab = (y0, y1, w, d, hex) => { M.ink(hex, SURF.stone, 0.08).box(bx, (y0 + y1) / 2, bz, ax ? d : w, (y1 - y0) / 2, ax ? w : d, 0, 0.8); };
    slab(y - 1.2, y + 0.22, 1.02, 1.02, 0x3c4049); slab(y + 0.22, y + H - 0.24, 0.84, 0.84, 0x4b505b); slab(y + H - 0.24, y + H, 1.0, 1.0, 0x69707d);
    /* the wind's streaming lines, cut in its face */
    for (let i = 0; i < 3; i++) { const u = 0.5 - i * 0.12, h = y + 0.48 + i * 0.26, fx = bx - s * 0.85, fz = bz - c * 0.85; M.ink(0x7d8492, SURF.slab, 0.04).box(fx, h, fz, ax ? 0.03 : u, 0.035, ax ? u : 0.03, 0, 1); }
    const fl = Z.floor(bx, bz, 0.95, 0.95, 0, y + H); fl.top = y + H; solids.push(Z.box(bx, bz, 0.95, 0.95, 0, y - 1.2, y + H), fl);
  };
  for (const q of SLEEP) plinth(q, q.y); const at = STILL.map((q, i) => { const y = groundOf(q); plinth(q, y); return { x: q.x, z: q.z, yaw: q.yaw, top: y + H, flip: i % 2 }; });
  group.add(M.mesh('gate:plinths'), carvings(at));
}
/* its stone stands and its wind blows while its guard does (called when the foes are made) */
function sync() {
  const k = keepers(), Z = Zones.gate; if (!Z) return; Z.air = k ? (p, dt) => { sleepers(dt); return air(p, dt); } : null;
  /* (no hall yet: a link that opens in another region raises the vale only when somebody goes there, and the foes made then call this again; Session 3766) */
  const on = k === 'all', hall = G.scene.getObjectByName('oldgate'); if (on && !group && hall) { build(); hall.parent.add(group); }
  if (group) { group.visible = on; for (const s of solids) if (s.t === undefined) s.y = on ? s.top : -999; else s.dead = !on; }   /* (a floor has no `dead`: put away, it lies under everything) */
}
G.on('foes', sync);
/* a sleeper breathes: a little dust goes from it every few seconds, and none from a carving */
function sleepers(dt) {
  if (!group || !group.visible || G.noDraw || !G.fx || (sift -= dt) > 0) return; sift = 0.12;
  for (const f of G.foes) if (f.gg && f.gg.state === 'stone' && f.type === 'gargoyle' && COURTS[f.id] && (G.t * 0.24 + f.home.z) % 1 < 0.16) { const p = f.pos, r = () => Math.random() - 0.5; G.fx.soft.emit(p.x + r() * 0.9, p.y + 0.9 + Math.random() * 0.5, p.z + r() * 0.9, r() * 0.2, -0.3, r() * 0.2, 1.4, 0.045, 0.72, 0.72, 0.7, 0.6, 2.2, 0.4); }
}
