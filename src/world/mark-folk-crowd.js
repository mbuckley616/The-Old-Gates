/* The Mark's people as they go about (Session 4044): Ironhaven's crowd (ironhaven-folk-crowd.js, whose head says how it works) with a plan of its own. What is added here is what a city hung on a cliff
   asks: a floor found by the way's own height, since a terrace reaches out past the land under it and the harbour's quay lies under its deck, and the doors of the Mark's house kit.
   `G.markfolk.on = false` puts them all away, for a check or a clock */
import { G } from '../game/ctx.js';
import { Townsfolk } from './ironhaven-folk-crowd.js';
import { along } from './ironhaven-folk-ways.js';
import { Patrol } from './patrol.js';
import { Watch } from './mark-folk-watch.js';
import { WAYS, PLACES, PEOPLE, INDOORS, ANVILS } from './mark-folk-plan.js';
import { lookName } from './mark-folk-body.js';
import { inks, lookOf } from './ironhaven-folk-body.js';
import { front, level, on } from './mark-plan.js';

const SEEN = 110, _d = new THREE.Vector3(), _w = {}, within = (h, a, b) => h >= a && h < b;

/* every house the kit has laid in the region, by its piece */
const houses = (B) => Object.values(B.made).flatMap((m) => (m && m.houses) || []);
/* its door as a place to go in at: the middle of the doorway, out over the sill, and what its leaf is painted */
function doorOf(h) { const c = Math.cos(h.yaw), s = Math.sin(h.yaw), f = (v) => [h.x + h.dx * c + v * s, h.z - h.dx * s + v * c], a = f(h.gd - 0.95), m = f(h.gd - 0.1); return { x: a[0], z: a[1], y: h.F, hide: true, via: [f(h.gd + 0.3), [h.door.x, h.door.z]], yaw: h.yaw, leaf: { x: m[0], z: m[1], y: h.F, yaw: h.yaw, w: h.dw || 1.1, h: h.dh || 2, paint: null } }; }
/* a home is the house whose door is nearest to where the plan says one is, on that terrace; or it is called by its name */
function doors(T, B) {
  const H = houses(B).filter((h) => h.door && !h.posts && /house|tall|hall|hull|inn/.test(h.kind)), out = {}, by = (id) => houses(B).find((h) => h.id === id);
  const near = (k, s) => { const y = level(k) + 0.12, [x, z] = on(s, front(k) - 18); let b = null, bd = 1e9; for (const h of H) { if (Math.abs(h.door.y - y) > 2) continue; const d = Math.hypot(h.x - x, h.z - z); if (d < bd) { bd = d; b = h; } } if (!b) throw new Error(`mark folk: no house on ${k} at ${s}`); return b; };
  for (const [home] of PEOPLE) { if (out[home]) continue; const m = /^(port|keep):(.+)/.exec(home), h = m ? by('mark:' + home) : near(...home.split(',').map(Number)); if (!h) throw new Error('mark folk: no house ' + home); out[home] = doorOf(h); }
  for (const id in INDOORS) { const [k, s] = INDOORS[id]; PLACES[id] = doorOf(near(k, s)); } PLACES['in:ale'] = doorOf(by('mark:port:alehouse'));
  /* a smithy's anvil (`forge`, mark-kit-house.js) is two metres along from its coals and a little before them: its smith stands before it with their face to the wall */
  const F = Object.values(B.made).flatMap((m) => (m && m.fires) || []);
  for (const id in ANVILS) { const h = by(ANVILS[id]); if (!h) throw new Error('mark folk: no smithy ' + ANVILS[id]); let f = null, fd = 81; for (const q of F) { const d = (q.x - h.x) ** 2 + (q.z - h.z) ** 2; if (d < fd && q.r === 0.5 && Math.abs(q.y - h.F) < 1.6) { fd = d; f = q; } } if (!f) throw new Error('mark folk: no forge in ' + h.id); const c = Math.cos(h.yaw), s = Math.sin(h.yaw), a = -2.19, b = 0.88 + 0.87; Object.assign(PLACES[id], { x: f.x + a * c + b * s, z: f.z - a * s + b * c, y: h.F, yaw: h.yaw, via: [[f.x + a * c + (b + 1.4) * s, f.z - a * s + (b + 1.4) * c]] }); }
  return out;
}
/* What somebody's day asks them to wear (`lookName`): the cold, but for one whose work is at a furnace or an anvil; a fur for one who keeps still at it; breeches for one who sits */
const STILL = new Set(['warm', 'chat', 'hearth', 'ale', 'knit', 'carve', 'sell', 'bench', 'rail', 'doze', 'look', 'arms', 'supper', 'boast', 'talk', 'mend', 'soak']), HOT = (id) => /^k4:(feed|tend)/.test(id) || id in ANVILS;
const where = (day) => { const D = day.filter((d) => PLACES[d[1]] && !PLACES[d[1]].hide); return { cold: !D.some((d) => HOT(d[1])), still: !!D.length && STILL.has(D[0][2]), sat: D.some((d) => PLACES[d[1]].seat !== undefined && !PLACES[d[1]].bath) }; };
/* what goes with a change of clothes */
const WARD = ['name', 'look', 'ink', 'inkNew', 'rig', 'anim', 'things', 'hands', 'props', 'box', 'cloth', 'iron', 'shade'];
const PLAN = { aside: [1.3, -1.3, 2.6, -2.6], most: [10, 18, 32], pre: 'mark', where: 'mark', name: 'mark:folk', WAYS, PLACES, PEOPLE: PEOPLE.map(([h, look, ...r]) => [h, lookName(look, where(r[0])), ...r]), DECKS: [], rounds: 'mark-', guards: false, doors };

/* what is held in one hand, and what lies along both (the rest is held between them: `body` there) */
const RIGHT = new Set(['split', 'ale', 'drive']), LEFT = new Set(['supper']), ALONG = new Set(['stir', 'dig']), UP = new THREE.Vector3(0, 1, 0);

export class Markfolk extends Townsfolk {
  constructor(B, zone, steps) { super(B, zone, PLAN, steps); }
  *raise(B, zone, plan) {
    yield* super.raise(B, zone, plan); this.far.mesh.name = 'mark:folk:far';
    /* the small figures of those far off: only the ones before the camera, and none past 260 m */
    const F = this.far, put = F.put; F.put = (x, y, z, ...r) => { const c = G.camera.position; G.camera.getWorldDirection(_d); const dx = x - c.x, dz = z - c.z; if (dx * _d.x + dz * _d.z > -6 && dx * dx + dz * dz < 67600) put.call(F, x, y, z, ...r); };
    const end = F.end; F.end = () => { if (this.on) Watch.afar(F); end.call(F); };   /* the watch, where they are too far off for a body */
  }
  /* every place here says its height, so who stands in something is asked of those too */
  clear() { for (const id in this.at) { const a = this.at[id]; if (a.hide || a.seat || a.kneel || a.edge !== undefined) continue; if (!a.anvil) a.y = this.zone.groundAt(a.x, a.z, a.y + 0.4); const v = this.out(a); if (v && v.d < 0.6) { a.x = v.x; a.z = v.z; } } }
  /* (one in the baths leans on the pool's own rim, which is stone) */
  stuck() { return super.stuck().filter((q) => !/:pool/.test(q)); }
  /* nobody but those with a lantern sets out before it is light */
  times() { for (const c of this.people) { const L = c.legs; if (!L.length) continue; let was = c.o.lantern ? -9 : 5 + (c.i % 14) * 0.09; for (const g of L) { const t = this.way(c, g).total / c.pace / 100; g.at = Math.max(g.due - t, was); was = g.at + t + (c.o.dwell ?? 0.2); } c.over = was - 24 - L[0].at; } }
  soldiers() {
    super.soldiers(); const S = this.crown, eye = G.player.pos; let n = this.crownN;
    for (const o of Patrol.posts) if (o.zone === 'mark' && o.men) for (const w of o.men) { const p = w.pos; if (!p || !w.on || w.away || Math.abs(p.x - eye.x) > 70 || Math.abs(p.z - eye.z) > 70) continue; const q = S[n] || (S[n] = {}); n++; q.x = p.x; q.z = p.z; q.vx = q.vz = 0; } this.crownN = n;
  }
  place(c, hour) {
    if (this.spare(c)) return null; const q = super.place(c, hour); if (!q) return q;
    if (!c.o.lantern) { if (within(hour, 0.4, 5)) c.abed = c.abed || this.leap || !(c.d < SEEN); else c.abed = false; if (c.abed) q.hide = true; } return q;
  }
  /* fewer of them on a slower machine: half on Low, three in four on Medium. The old at the fires, the counters and whoever has a trade in their hands stay */
  spare(c) { const q = G.quality ?? 2; return q < 2 && !c.o.lantern && !c.o.tool && ((c.i * 7) % 12) >= (q ? 9 : 6); }
  /* how much of a crowd is heard at a place, 0 to 1: two dozen people within forty metres are all of it */
  heard(x, y, z) { if (!this.on || !this.root.visible) return 0; let n = 0; for (const c of this.people) { if (c.hide || Math.abs(c.pos.y - y) > 12) continue; const d = Math.hypot(c.pos.x - x, c.pos.z - z); if (d < 40) n += 1 - d / 40; } return Math.min(1, n / 12); }
  update(dt) { this.dt = dt; const h = G.sky.hour, Q = G.quality ?? 2; if (Q !== this.was) { this.was = Q; this.hour = -1; } this.leap = this.hour < 0 || Math.abs(((h - this.hour + 36) % 24) - 12) > 0.05; this.change(); super.update(dt); this.finery(); this.shades(); }
  /* into their linen as they get into the water, and out of it as they leave: two bodies, each made when it is first wanted and kept */
  change() { for (const c of this.people) { const wet = !!(c.there && !c.hide && c.spot && c.spot.bath); if (wet === !!c.wet) continue; const o = c.ward || {}; c.ward = {}; for (const k of WARD) { c.ward[k] = c[k]; c[k] = o[k]; } if (c.ward.rig) c.ward.rig.root.visible = false; c.wet = wet; if (!c.look) { c.name = lookName(/^mark:(\w+)/.exec(c.ward.name)[1], { bath: true }); c.look = lookOf(c.id, c.name); c.ink = inks(c.look); } } }
  /* the old go bent: whatever their hands do, the back is a little forward and the face held up (Session 4063) */
  make(c) {
    super.make(c); if (!c.look.o.old) return; const up = c.anim.update.bind(c.anim), g = (P, t) => { if (g.of) g.of(P, t); P.lean += 0.2; P.head -= 0.12; };
    c.anim.update = (dt, s) => { const was = s.gesture; if (typeof was === 'string') return up(dt, s); g.of = was; s.gesture = g; up(dt, s); s.gesture = was; };
  }
  /* a person's shadow is a second drawing of them. A dozen metres off it is a dark smear that the dark under their feet already is (render/feet.js): only those nearer throw one */
  shades() { this.turn_ = ((this.turn_ || 0) + 1) % 8; for (const c of this.people) if (c.rig && c.want && c.i % 8 === this.turn_) { const on = c.d < (c.shade ? 13 : 11.5); c.shade = on; c.rig.root.traverse((m) => { const s = on && !!m.isSkinnedMesh; if (m.isMesh && m.castShadow !== s) m.castShadow = s; }); } }
  /* the floor under one seen on their way for the first time: the nearest way of the kind they are on says about how high it runs there, and the floor is looked for from that */
  footing(c, x, z, y) {
    if (y !== null) { const h = super.footing(c, x, z, y); return h < y - 0.5 ? this.ground(x, z, y) : h; }
    const g = c.leg, A = g && this.at[g.from], B = g && this.at[g.to]; if (!g || c.there || c.m < 1.2 || c.left < 1.2) return super.footing(c, x, z, null);
    /* between the quay and the deck one is over the other: gone over from where they set out */
    if ((A.on || null) !== (B.on || null) || A.on) { along(g.r, 0, _w); let q = this.stand(_w.x, _w.z, A); const n = Math.floor(c.m / 0.4); for (let k = 1; k <= n; k++) { along(g.r, k * 0.4, _w); q = this.ground(_w.x, _w.z, q); } return this.ground(x, z, q); }
    let best = 1e9, at = A.y; for (const [, L, , name] of WAYS) { if (name) continue; for (let i = 1; i < L.length; i++) { const [ax, az, ay] = L[i - 1], [bx, bz, by] = L[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2; if (d < best) { best = d; at = ay + (by - ay) * t; } } }
    return this.zone.groundAt(x, z, at + 0.9);
  }
  /* two floors laid side by side may leave a hand's breadth between them: nobody goes down it */
  ground(x, z, y) { const Z = this.zone, h = Z.groundAt(x, z, y); if (h > y - 0.45) return h; let k = h; for (const [a, b] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) k = Math.max(k, Z.groundAt(x + a, z + b, y)); return k; }
  body(c, dt, p, night) {
    super.body(c, dt, p, night); if (!c.props.length || !c.there) return; const r = c.anim.cur.rh, l = c.anim.cur.lh;
    for (const { k, m } of c.props) { if (!m.visible) continue; if (RIGHT.has(k)) { m.position.copy(r); m.rotation.set(0, 0, 0); } else if (LEFT.has(k)) { m.position.copy(l); m.rotation.set(0, 0, 0); } else if (ALONG.has(k)) { m.position.copy(r).add(l).multiplyScalar(0.5); _d.copy(r).sub(l).normalize(); m.quaternion.setFromUnitVectors(UP, _d); } else if (k === 'haul' || k === 'twist') { m.position.copy(r).add(l).multiplyScalar(0.5); m.rotation.set(0, 0, 0); } }
  }
}
