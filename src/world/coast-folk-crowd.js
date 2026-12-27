/* The Gilded Coast's people as they go about (Session 3736): Ironhaven's crowd (ironhaven-folk-crowd.js, whose head says how it
   works) with a plan of its own, and one thing more, those who keep to one spot. A stayer has no way to walk: they are there for
   some hours, and come and go only when nobody is within `SEEN` of them or the hour itself has been moved. One on a raft is
   carried by it, so they rise and lean with the water as you do */
import { G } from '../game/ctx.js';
import { Townsfolk } from './ironhaven-folk-crowd.js';
import { along } from './ironhaven-folk-ways.js';
import { Patrol } from './patrol.js';
import { thing } from './ironhaven-folk-body.js';
import { WAYS, PLACES, PEOPLE, DOORS, DOVES } from './coast-folk-plan.js';
import { lookName, PROPS, SEATED } from './coast-folk-body.js';
import { FLEET } from './coast-river-raft.js';
import { lambert, mergeGeos, RIM } from '../render/shared.js';
import { rng } from '../core/util.js';

const SEEN = 110, _a = new THREE.Vector3(), _d = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), _w = {}, REST = { eased: true, total: 0, way: [[0, 0]] };
const within = (h, [a, b]) => (a <= b ? h >= a && h < b : h >= a || h < b);

/* every house the kit has laid in the region */
function houses() { const H = []; G.scene.traverse((o) => { if (o.name === 'coast:kit:watch' && o.quarters) for (const D of o.quarters) for (const h of D.houses) if (h.stoop) H.push(h); }); return H; }
/* its door: a house over an arcade has it at the back of the arcade (the kit's `zs[0]`) */
function doorOf(h) {
  const f = (lx, lz) => [h.x + lx * h.cs + lz * h.sn, h.z - lx * h.sn + lz * h.cs], s = h.stoop, z = h.zf + (h.zs ? h.zs[0] : 0), a = f(s.x, z - 0.95), b = f(s.x, z), c = f(s.x, z + s.tread * s.n + 0.6), m = f(s.x, z - 0.17);
  return { x: a[0], z: a[1], y: h.F, hide: true, via: [b, c], yaw: h.yaw, leaf: { x: m[0], z: m[1], y: h.F, yaw: h.yaw, w: h.dw, h: h.dh, paint: h.cDoor || h.cPaint } };
}
/* Round the door steps (Session 3757). In the old town's narrow lanes a flight of steps stands out two metres from its door, and the lanes'
   lines take no notice of them. Every way is bent round every flight it would cross, by where the kit laid it: out in front by a body's width,
   and back in the metre and a half after. An arcade's floor and a single step are walked over as they were, and one's own door's steps are
   the way in */
const STEEP = 0.45, CLEAR = 0.36;
function flights() {
  const by = new Map(); for (const h of houses()) {
    const s = h.stoop, z0 = h.zf + (h.zs ? h.zs[0] : 0), z1 = h.zf + s.tread * s.n; if (h.A || s.rise * s.n < STEEP) continue;
    const f = { h, sx: s.x, hx: s.hx, z0, z1, x: h.x + s.x * h.cs + z1 * h.sn, z: h.z - s.x * h.sn + z1 * h.cs };
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const k = (Math.floor(f.x / 8) + a) + ',' + (Math.floor(f.z / 8) + b); if (!by.has(k)) by.set(k, []); by.get(k).push(f); }
  }
  return by;
}
function round(r, by, A, B) {
  const own = (P, f) => P.hide && P.via && Math.hypot(P.via[1][0] - f.x, P.via[1][1] - f.z) < 1, n = Math.ceil(r.total / 0.3), out = []; let hits = 0;
  for (let i = 0; i <= n; i++) {
    const m = r.total * i / n; along(r, m, _w); let { x, z } = _w, was = false;
    if (m > 0.6 && r.total - m > 0.6) for (const f of by.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)) || []) {
      const h = f.h, dx = x - h.x, dz = z - h.z, lx = dx * h.cs - dz * h.sn, home = (own(A, f) && m < 5) || (own(B, f) && r.total - m < 5); if (home && Math.abs(lx - f.sx) < f.hx - 0.1) continue;
      const lz = dx * h.sn + dz * h.cs, by1 = Math.max(0, Math.abs(lx - f.sx) - f.hx - CLEAR), want = f.z1 + CLEAR - by1 * 1.3;
      if (lz < f.z0 - 0.4 || lz >= want) continue; x += h.sn * (want - lz); z += h.cs * (want - lz); was = true; hits++;
    }
    if (was || !i || i === n) out.push([x, z]); else out.push([_w.x, _w.z]);
  }
  if (!hits) return;
  const K = [out[0]]; for (let i = 1; i < n; i++) { const a = K[K.length - 1], b = out[i], c = out[i + 1], ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1]; if (Math.abs(ux * vz - uz * vx) > 0.004 * Math.hypot(ux, uz) || ux * vx + uz * vz < 0) K.push(b); } K.push(out[n]);
  r.way = K; r.len = [0]; for (let i = 1; i < K.length; i++) r.len.push(r.len[i - 1] + Math.hypot(K[i][0] - K[i - 1][0], K[i][1] - K[i - 1][1])); r.total = r.len[r.len.length - 1];
}
/* a home is the house whose door is nearest to where the plan says it is */
function doors() {
  const H = houses().map((h) => ({ h, x: h.x + h.stoop.x * h.cs + h.zf * h.sn, z: h.z - h.stoop.x * h.sn + h.zf * h.cs })), out = { '-': { x: 430, z: -410, y: 36, hide: true } };
  for (const [home] of PEOPLE) { if (out[home]) continue; const [x, z] = home.split(',').map(Number); let b = null, bd = 1e9; for (const q of H) { const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; b = q; } } out[home] = b ? doorOf(b.h) : { x, z, hide: true }; }
  /* (a door gone in at for the siesta is a place as well as somebody's home) */
  for (const k of DOORS) PLACES['in:' + k] = out[k]; return out;
}
/* fewer whole bodies at once than Ironhaven's thirty: the Avenue's own view is already nine tenths of what a region may draw */
/* (`aside`: how far the later of two at one spot stands from it. Many here go by twos, and the second stands 0.72 m to the side) */
const PLAN = { aside: [1.5, -1.5, 3, -3], most: [8, 12, 16], pre: 'coast', where: 'coast', name: 'coast:folk', WAYS, PLACES, PEOPLE: PEOPLE.map(([h, look, ...r]) => [h, lookName(look), ...r]), DECKS: [[406, 454, -214, -116, 44.7], [577, 583, 50, 74, 5.2], [577, 583, 124, 148, 5.2], [537.5, 543, 50, 74, 5.2], [537.5, 543, 124, 148, 5.2], [414, 446, -360, 22, 36.5], [406, 454, -270, -248, 36.5], [406, 454, -82, -60, 36.5], [110, 480, -325, -278, 3.7], [628, 648, -450, -350, 3.7], [500, 666, 14, 290, 4.1], [430, 460, 690, 776, 3.2]], rounds: 'coast-', guards: false, doors };

/* the doves at the old mage's feet: they walk about pecking, and scatter from whoever comes too near and come back. Drawn within 90 m */
class Doves {
  constructor(root, zone, n = 9) {
    const B = [], ball = (x, y, z, a, b, c, hex) => { const g = new THREE.IcosahedronGeometry(1, 1); g.scale(a, b, c); g.translate(x, y, z); const k = new THREE.Color(hex), C = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < C.length; i += 3) { C[i] = k.r; C[i + 1] = k.g; C[i + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.deleteAttribute('uv'); B.push(g); };
    ball(0, 0.115, 0, 0.06, 0.06, 0.105, 0xcfccc4); ball(0, 0.115, 0.13, 0.035, 0.014, 0.085, 0xa9a7a4); ball(0, 0.205, -0.085, 0.031, 0.034, 0.036, 0xb8bcc4); ball(0, 0.165, -0.07, 0.032, 0.05, 0.036, 0x9aa79c); ball(0, 0.2, -0.125, 0.009, 0.009, 0.02, 0x4a4038); for (const s of [-1, 1]) ball(s * 0.022, 0.03, 0, 0.007, 0.045, 0.012, 0xb0604a);
    this.zone = zone; this.m = new THREE.InstancedMesh(mergeGeos(B), lambert({ vertexColors: true }, { key: 'coast:doves', fpars: '#define RIM_K 0.2', flight: RIM }), n); this.m.name = 'coast:folk:doves'; this.m.castShadow = true; this.m.frustumCulled = false; root.add(this.m);
    const R = rng('coast:doves'); this.b = Array.from({ length: n }, (_, i) => ({ x: DOVES.x + (R() - 0.5) * 2.4, z: DOVES.z + (R() - 0.5) * 2.4, tx: DOVES.x, tz: DOVES.z, yaw: R() * 6.28, t: R() * 3, i, up: 0 })); this.o = new THREE.Object3D(); this.R = R; this.y = null;
  }
  update(dt, on) {
    const p = G.player.pos, far = Math.hypot(p.x - DOVES.x, p.z - DOVES.z); this.m.visible = on && far < 90; if (!this.m.visible) return; if (this.y === null) this.y = this.zone.groundAt(DOVES.x, DOVES.z, 67.5); const R = this.R;
    for (const b of this.b) {
      const px = b.x - p.x, pz = b.z - p.z, pd = Math.hypot(px, pz), shy = pd < 2.2; b.t -= dt;
      if (shy) { b.tx = b.x + px / (pd || 1) * 2.5; b.tz = b.z + pz / (pd || 1) * 2.5; b.t = 1.5 + R() * 2; } else if (b.t <= 0) { const a = R() * 6.28, r = 0.2 + R() * 1.3; b.tx = DOVES.x + Math.cos(a) * r; b.tz = DOVES.z + Math.sin(a) * r; b.t = 2 + R() * 4; }
      const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz), v = shy ? 3 : d > 2.5 ? 1.6 : 0.35, go = d > 0.06; if (go) { const k = Math.min(1, v * dt / d); b.x += dx * k; b.z += dz * k; b.yaw = Math.atan2(-dx, -dz); }
      b.up += ((shy || d > 2.5 ? 0.35 : 0) - b.up) * Math.min(1, dt * 6); const peck = go ? 0 : Math.max(0, Math.sin(G.t * 7 + b.i * 1.7)) * (Math.sin(G.t * 0.9 + b.i * 2.1) > -0.3 ? 0.75 : 0);
      this.o.position.set(b.x, this.y + b.up, b.z); this.o.rotation.set(-peck, b.yaw, 0, 'YXZ'); this.o.updateMatrix(); this.m.setMatrixAt(b.i, this.o.matrix);
    }
    this.m.instanceMatrix.needsUpdate = true;
  }
}

export class Coastfolk extends Townsfolk {
  constructor(B, zone) {
    super(B, zone, PLAN); this.stayers = [];
    /* the small figures of those far off: only the ones before the camera, and none past 240 m, where one is two pixels tall */
    const F = this.far, put = F.put; F.put = (x, y, z, ...r) => { const c = G.camera.position; G.camera.getWorldDirection(_d); const dx = x - c.x, dz = z - c.z; if (dx * _d.x + dz * _d.z > -6 && dx * dx + dz * dz < 57600) put.call(F, x, y, z, ...r); };
    for (const c of this.people) {
      const s = c.o.stay; if (!s) continue; c.stay = s; c.in = null; const id = 'stay:' + c.i, spot = c.place = { id, x: s.x, z: s.z, yaw: s.yaw, seat: s.seat, edge: s.edge }; if (s.y !== undefined) spot.y = s.y;
      if (s.raft) { s.deck = FLEET.find((f) => f.id === s.raft); if (!s.deck) throw new Error('no raft ' + s.raft); }
      this.at[id] = spot; c.leg = { from: id, to: id, does: s.does, r: REST }; this.stayers.push(c);
    }
    this.doves = new Doves(this.root, zone);
  }
  way(c, g) { if (g.r) return g.r; const r = super.way(c, g); if (!r.lost) round(r, this.flights || (this.flights = flights()), this.at[g.from], this.at[g.to]); return r; }
  /* as Ironhaven's, but nobody but the watchman and his like sets out before it is light, however far they have to go */
  times() {
    for (const c of this.people) { const L = c.legs; if (!L.length) continue; let was = c.o.lantern || c.o.sway ? -9 : 5.1 + (c.i % 12) * 0.09; for (const g of L) { const t = this.way(c, g).total / c.pace / 100; g.at = Math.max(g.due - t, was, g.from.startsWith('in:') ? 14.9 + (c.i % 9) * 0.05 : -9); was = g.at + t + (c.o.child ? 0.06 : 0.2); } c.over = was - 24 - L[0].at; }
  }
  /* one on a raft, on the water's edge or in a seat starts where they are: there is nowhere behind them to hop to */
  watch(dt, p) { super.watch(dt, p); for (const c of this.stayers) if (c.scared > 0 && (c.stay.raft || c.stay.edge || c.stay.seat)) c.bx = c.bz = 0; }
  /* the city's guards who stand (world/coast-guards.js), as well as those who walk: gone round like anybody */
  soldiers() {
    super.soldiers(); const S = this.crown, eye = G.player.pos; let n = this.crownN;
    for (const o of Patrol.posts) if (o.zone === 'coast' && o.men) for (const w of o.men) { const p = w.pos; if (!p || !w.on || w.away || Math.abs(p.x - eye.x) > 70 || Math.abs(p.z - eye.z) > 70) continue; const q = S[n] || (S[n] = {}); n++; q.x = p.x; q.z = p.z; q.vx = q.vz = 0; }
    this.crownN = n;
  }
  place(c, hour) {
    if (this.spare(c)) return null;
    if (c.rough && c.d < 180) { c.rough = false; c.fresh = true; }
    const s = c.stay; if (!s) { const q = super.place(c, hour); /* past midnight whoever is still on a long way home is in, unless you are there to see them vanish */ if (q && !c.o.lantern && !c.o.sway) { if (within(hour, [0.4, 5])) c.abed = c.abed || this.leap || !(c.d < SEEN); else c.abed = false; if (c.abed) q.hide = true; } if (q && c.o.sway && !q.there && !q.hide && q.left > 2 && q.m > 2) { const k = 0.4 * Math.sin(this.t * 0.8); q.x += q.dz * k; q.z -= q.dx * k; } return q; }
    const want = within(hour, s.at) && !(s.nap && within(hour, [13, 15])), q = c.slot || (c.slot = { k: 0, raw: 0, dx: 0, dz: 0, m: 99, left: 0, r: REST, there: true }), S = c.place;
    if (c.in === null || this.leap || !(c.d < SEEN)) c.in = want;
    if (s.deck) { const D = s.deck.deck; D.world(s.x, s.deck.top, s.z, _a); S.x = _a.x; S.y = _a.y; S.z = _a.z; S.yaw = s.deck.yaw + s.yaw; }
    q.leg = c.leg; q.A = q.B = S; q.x = S.x; q.z = S.z; q.hide = !c.in; return q;
  }
  /* how much of a crowd is heard at a place, 0 to 1 (world/coast-sounds.js asks): two dozen people within forty metres are all of it */
  heard(x, y, z) {
    if (!this.on || !this.root.visible) return 0; let n = 0;
    for (const c of this.people) { if (c.hide || Math.abs(c.pos.y - y) > 14) continue; const d = Math.hypot(c.pos.x - x, c.pos.z - z); if (d < 40) n += 1 - d / 40; } return Math.min(1, n / 12);
  }
  /* fewer of them on a slower machine: half on Low, three in four on Medium. Whoever keeps a stall or has a place of work is always there,
     and one who goes with another goes or stays with them */
  spare(c) { const q = G.quality ?? 2; return q < 2 && !(c.stay && !c.stay.nap) && !c.o.lantern && !c.o.sway && ((c.i * 7) % 12) >= (q ? 9 : 6); }
  update(dt) {
    const h = G.sky.hour, Q = G.quality ?? 2; if (Q !== this.was) { this.was = Q; this.hour = -1; } this.leap = this.hour < 0 || Math.abs(((h - this.hour + 36) % 24) - 12) > 0.05; super.update(dt); this.doves.update(dt, this.root.visible && G.sky.hour > 6.2 && G.sky.hour < 19.4);
    /* What each may wear (`rig.detail`, actors/people.js). A body whole costs forty thousand triangles with its shadow, and the middle one eighteen:
       the nearest few are whole, a few more the middle one, and the rest plain. One keeps what they have until another is clearly nearer */
    const [whole, mid] = [[1, 3], [2, 4], [2, 5]][Q], L = this.people.filter((c) => c.near && c.rig).sort((a, b) => a.d * (1 - 0.1 * (a.rig.detail || 0)) - b.d * (1 - 0.1 * (b.rig.detail || 0)));
    for (let i = 0; i < L.length; i++) { const c = L[i]; c.rig.detail = i < whole && c.d < 12 ? 2 : i < whole + mid && c.d < 24 ? 1 : 0; }
  }
  /* the floor under one who is seen on their way for the first time: found by going over it from where they set out, since much here is built
     over other ground, and a stair, a bridge or the palace's road is not to be told from what lies under it by the land's height */
  footing(c, x, z, y) {
    if (y === null) {
      /* (only for one near enough to be made out: a hundred and sixty are on their way when the clock is moved. The rest stand on what the land says until you come nearer) */
      c.rough = c.d > 200 && !c.stay; if (c.rough) return this.stand(x, z, null);
      if (!c.stay && c.leg && c.m >= 1.2 && c.left >= 1.2) {
        const r = c.leg.r, back = c.left < c.m, T = r.total, n = Math.floor(Math.min(c.m, c.left) / 0.4); along(r, back ? T : 0, _w); y = this.stand(_w.x, _w.z, this.at[back ? c.leg.to : c.leg.from]);
        for (let k = 1; k <= n; k++) { along(r, back ? T - k * 0.4 : k * 0.4, _w); y = this.lend(_w.x, _w.z, () => this.ground(_w.x, _w.z, y)); }
      }
    }
    const h = super.footing(c, x, z, y); return y !== null && h < y - 0.5 ? this.ground(x, z, y) : h;
  }
  /* two floors laid side by side may leave a hand's breadth between them: nobody goes down it */
  ground(x, z, y) {
    const Z = this.zone, h = Z.groundAt(x, z, y); if (h > y - 0.45) return h; let k = h;
    for (let a = 0; a < 4; a++) k = Math.max(k, Z.groundAt(x + (a === 0 ? 0.3 : a === 1 ? -0.3 : 0), z + (a === 2 ? 0.3 : a === 3 ? -0.3 : 0), y)); return k;
  }
  seat(c) { if (!c.there || !c.spot) return null; return c.spot.kneel ? 0 : c.spot.edge !== undefined ? c.spot.edge : c.spot.seat !== undefined ? c.spot.seat : super.seat(c); }
  rest(c) {
    const S = c.spot; if (S.seat === undefined && S.edge === undefined && !S.kneel) return super.rest(c); const r = c.sat2 || (c.sat2 = { kind: 'sit', k: 1, h: 0, pose: null }), how = S.kneel ? SEATED.kneel : S.edge !== undefined ? SEATED.edge : SEATED.chair;
    r.h = S.kneel ? 0 : S.edge !== undefined ? S.edge : S.seat; if (r.how !== how) { r.how = how; r.pose = (P, A, e, h, hy) => { const y = how(P, A, e, h, hy); c.dy = y - 0.98; return y; }; } return r;
  }
  make(c) {
    super.make(c); c.props = []; const does = new Set(c.stay ? [c.stay.does] : c.day.map((d) => d[2]));
    for (const k in PROPS) if (does.has(k)) { const m = thing(PROPS[k]); m.visible = false; c.rig.root.add(m); c.props.push({ k, m }); } return c;
  }
  body(c, dt, p, night) {
    super.body(c, dt, p, night);
    if (!c.props.length) return; const on = c.there && c.scared <= 0 ? c.does : null, H = c.anim.cur;
    for (const { k, m } of c.props) {
      m.visible = k === on; if (!m.visible) continue; const r = H.rh, l = H.lh;
      if (k === 'fish') { m.position.copy(r); m.rotation.set(0, 0, 0); } else if (k === 'sweep' || k === 'reap') { m.position.copy(r); _d.copy(r).sub(l).normalize(); m.quaternion.setFromUnitVectors(UP, _d); }
      else { m.position.copy(r).add(l).multiplyScalar(0.5); if (k === 'read') m.rotation.set(-0.9, 0, 0); else { m.position.y += 0.02; m.rotation.set(-0.35, 0, 0); } }
      /* a jar being filled is the one that is carried: it is not on the shoulder as well */
      if (k === 'fill') for (const q of c.things) if (q.kind === 'jar') q.m.visible = false;
    }
  }
}
