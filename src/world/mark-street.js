/* global THREE */
/* The Mark, piece 3: the city's one great street (Session 4024). A stair from the harbour's deck to the captains' court, a fire under a roof of its own on every terrace it crosses, the river that falls beside it,
   the plank bridges, two wheels and the hoists they drive. What a piece is and what its row may hold: the head of world/mark-parts.js. Its ground: s 274 to 340, w -152 to -340.
   Every edge and landing is where world/mark-plan.js has it (`STAIRS`, `HEARTHS`, `BRIDGES`): the terraces either side are laid to s 274 and from s 340, at `level(k) + 0.12`.
     mark-street-draw.js  what all of it is drawn with, and THE FRAME: x metres east of the stair's middle, z out over the water
     mark-street-stair.js the beasts, banners and gates along the flights      mark-street-fires.js  the five fires
     mark-street-river.js the river, its ice, its bridges and wheels           mark-street-hoist.js  the sledges, which carry whoever stands on them */
import { G } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { PARTS } from './mark.js';
import { STAIRS, CITY, level, front, on, off, KEEP } from './mark-plan.js';
import { begin } from './mark-kit.js';
import { Pen, kitMaterial } from './mark-kit-mat.js';
import { Set_, WATER, at, deck, edge, M, SNOW, STONE, lerp } from './mark-street-draw.js';
import { water, channel, bridge, wheelSeat, wheelMesh, WHEELS, BRIDGES } from './mark-street-river.js';
import { place, FX, FZ } from './mark-street-fires.js';
import { flight, gate } from './mark-street-stair.js';
import { HOISTS, hoistSeat, hoistRise, hoistTick } from './mark-street-hoist.js';

export const SPAN = [274, 340];
const LEVELS = [2, 3, 4, 5, 6], wheels = [], done = (id) => PARTS.some((p) => p.id !== 'kit' && (p.replaces || []).includes(id));
/* the kit's own links lay the whole of each terrace's length themselves, this street's too (world/mark-kit.js, `KIT`) */
const kitLaysIt = () => PARTS.some((p) => p.id === 'kit' && (p.replaces || []).includes('east'));

/* the land's lip under each terrace's paving, let down half a metre and brought up again gently. It rose from the terrace below as a cliff right up to the feet of whoever walked on the paving, and in a band a hand
   wide it was near enough to be the ground they stood on: they stopped dead there, as at a cliff (`steepAt`, actors/actor.js) */
const lip = (() => { const c = [on(SPAN[0], front(2)), on(SPAN[1], front(2)), on(SPAN[0], -322), on(SPAN[1], -322)], X = c.map((p) => p[0]), Z = c.map((p) => p[1]); return { box: [Math.min(...X) - 1, Math.max(...X) + 1, Math.min(...Z) - 1, Math.max(...Z) + 1], y(x, z, h) {
  const [s, w] = off(x, z); if (s < SPAN[0] || s > SPAN[1] || w > front(2) || w < -322) return h; const k = Math.min(6, Math.floor((-w - CITY.shore) / CITY.deep)), u = front(k) - w; return Math.min(h, level(k) - 0.6 * Math.max(0, Math.min(1, (6.4 - u) / 2))); } }; })();

export const STREET = {
  id: 'street', order: 3, replaces: ['street', 'bridges'], land: [lip],
  *build(g, zone) {
    const D = begin(g, zone, { id: 'street' }), mine = { fires: [], smokes: [], lit: [], lamps: [] }, near = new THREE.Group(); near.name = 'mark:street:near'; g.add(near);
    if (!kitLaysIt()) for (const k of LEVELS) D.terrace({ k, s: SPAN, gaps: HOISTS.some((h) => h.k + 1 === k) ? [[CITY.street + 9.9, CITY.street + 14.7]] : [] });
    for (const t of STAIRS) if (!t.side) D.stair(t);
    /* a mill beside each wheel, and what lies about */
    for (const w of WHEELS) D.house({ kind: 'shed', id: 'mill' + w.k, s: CITY.street - (w.x - 3.75), w: w.z, y: deck(w.k - 1), width: 3.4, depth: 5.2, face: 'out', smoke: true });
    const put = (what, k, x, u, face) => D.thing(what, { s: CITY.street - x, w: edge(k) - u, y: deck(k), face });
    put('fish', 2, 13.2, 3.2, 'cliff'); put('boat', 2, 24, 1.5, 'cliff'); put('nets', 2, 29, 2.0, 'cliff'); put('barrel', 2, 11.2, 31.5, 'out'); put('sledge', 3, 14, 1.4, 'cliff'); put('sacks', 3, 24, 1.4, 'cliff'); put('barrel', 3, 27.5, 1.4, 'cliff'); put('hides', 4, 13.5, 1.6, 'cliff'); put('hides', 4, 26, 1.6, 'cliff'); put('logs', 4, 19.5, 1.4, 'cliff'); put('skis', 5, 11, 30, 'out'); put('bench', 5, 16, 1.4, 'cliff'); put('bench', 5, 25, 1.4, 'cliff'); put('logs', 6, 12.0, 31, 'out'); put('bench', 6, 22, 1.4, 'cliff');
    for (const h of HOISTS) { put('sacks', h.k, -13.8, 2.2, 'cliff'); put('barrel', h.k + 1, -11.6, 8.9, 'cliff'); } put('heap', 5, -30, 3, 'cliff'); put('logs', 2, -30.5, 24, 'out'); put('boat', 6, -30.6, 14, 'out'); put('heap', 3, -30, 14, 'out');
    const out = yield* D.done();
    for (const k of LEVELS) { const S = new Set_(zone, String(k)); flight(S, k, mine); place(S, k, mine); yield; channel(S, k); bridge(S, BRIDGES.find((b) => b.over === 'river' && b.k === k)); if (k === 2 || k === 6) gate(S, k); for (const w of WHEELS) if (w.k - 1 === k) wheelSeat(S, w); for (const h of HOISTS) if (h.k === k) hoistSeat(S, h); yield; yield* S.into(g, near); }
    mine.smokes.push(...water(g)); yield; beacons(g, mine.fires.slice()); yield; for (const w of WHEELS) wheels.push({ w, m: wheelMesh(g, w) }); yield; for (const h of HOISTS) hoistRise(g, zone, h); yield;
    if (!done('west')) ravine(g, zone); { const o = yield* sides(g, zone); if (o) for (const k of ['fires', 'smokes', 'lit', 'lamps']) mine[k].push(...(o[k] || [])); }
    const bits = near.children.slice(), eye = new THREE.Vector3(); near.updateMatrixWorld = function (f) { THREE.Group.prototype.updateMatrixWorld.call(this, f); if (!G.camera) return; eye.setFromMatrixPosition(G.camera.matrixWorld); for (const m of bits) { const s = m.geometry.boundingSphere; m.visible = eye.distanceTo(s.center) < s.radius + 90; } };
    for (const k of ['fires', 'smokes', 'lit', 'lamps']) out[k] = [...(out[k] || []), ...mine[k]]; return out;
  },
  tick(dt, p) { const t = U.uTime.value; for (const { w, m } of wheels) m.rotation.set(-(t * 0.42 + w.k), WATER, 0, 'YXZ'); hoistTick(dt, p); },
  /* the river, heard from the stair and from the terraces either side of it, loudest at the foot of a fall */
  mix(m) { const p = G.player.pos, [s, w] = off(p.x, p.z); if (w > -150 || w < -345) return m; const d = Math.abs(s - CITY.river); m.river = Math.max(m.river || 0, 0.85 * Math.max(0, 1 - d / 46)); return m; },
  views: [{ jump: 'mark-street', name: 'The Mark: the great stair from its foot' }],
  jumps(kit) {
    const X = CITY.street, get = () => { kit.glider(200); }, spot = (s, w, s2, w2) => { const [x, z] = on(s, w), [a, b] = on(s2, w2); return [x, z, Math.atan2(-(a - x), -(b - z))]; }, y = (k) => level(k) + 0.26;
    return {
      'mark-street': { name: 'The Mark: the great stair', what: 'at the foot of the snowy city’s one great street, on a cold morning. A stair goes straight up the cliff to the captains’ hall, with a river falling beside it and a fire under a roof on each of the five terraces', hour: 9.6, zone: 'mark', say: 'Go up. Each terrace has a fire of its own, on the right.', at: spot(X, front(2) + 6, X, front(4)), y: level(2) + 0.14, pitch: -0.16, setup: get },
      'mark-street-hoist': { name: 'The Mark: the goods sledges', what: 'on the same street, beside the river, where a water wheel hauls two sledges up and down the cliff. One waits in front of you', hour: 10.5, zone: 'mark', say: 'Stand on a sledge. It goes by itself in a few seconds.', at: spot(X + 11.0, front(2) - 5.0, X + 12.6, front(2) - 14), y: level(2) + 0.14, pitch: -0.04, setup() { get(); for (const h of HOISTS) h.t = 0; } },
      'mark-street-night': { name: 'The Mark: the ring of posts by night', what: 'four terraces up the same street after dark, at the fire with the ring of carved posts', hour: 21.4, zone: 'mark', say: 'The cold wears you down out here. A fire brings you back.', at: spot(X - FX, FZ(5) + 6.4, X - FX, FZ(5)), y: y(5), pitch: -0.02, setup: get },
      'mark-street-captains': { name: 'The Mark: the captains’ fire', what: 'on the top terrace of the same street at dusk: an open hall with three fires in it, and the last flight to the keep beyond', hour: 17.2, zone: 'mark', say: 'The last flight goes to the keep.', at: spot(X - FX, FZ(6) + 9.8, X - FX, FZ(6)), y: y(6), pitch: -0.03, setup: get },
    };
  },
};
/* the fires as they are seen from the water: a flame on each that is drawn only from afar, where the sparks and the light of a real one are not */
function beacons(g, fires) {
  const b = new Pen(false, 1 << 11); b.home({ x: 0, z: 0, a: 0, cs: 1, sn: 0, F: 0, seed: 11 }); b.frame(0, 0, 0); for (const f of fires) { const r = Math.max(0.7, f.r) * 1.7; for (const [dx, dz, h] of [[0, 0, 2.6], [0.4, 0.2, 1.7], [-0.35, -0.3, 1.5]]) b.ink(0xffa040, M.fire, 0.03).drum(f.x + dx * r, f.y - 0.2, f.z + dz * r, r * 0.62, r * 0.42, h * r * 0.35, 6, false).drum(f.x + dx * r, f.y - 0.2 + h * r * 0.35, f.z + dz * r, r * 0.42, 0, h * r * 0.65, 6); }
  const all = new THREE.Mesh(b.geometry(), kitMaterial()); all.name = 'mark:street:beacons'; all.matrixAutoUpdate = false; const eye = new THREE.Vector3(), mid = at(0, front(4)); const near = new THREE.Group(); near.add(all); g.add(near); near.updateMatrixWorld = function (f) { THREE.Group.prototype.updateMatrixWorld.call(this, f); if (!G.camera) return; eye.setFromMatrixPosition(G.camera.matrixWorld); all.visible = Math.hypot(eye.x - mid[0], eye.z - mid[1]) > 150; };
}
/* until each side of the city is built by its own piece, the house kit's plain terraces of it, as its own links show them (world/mark-kit.js, `KIT`): the grey ones are laid over this street too, and their parapets
   stand across the head of the sledges' way. Each is gone the day its piece says it replaces its side */
function* sides(g, zone) {
  if (kitLaysIt()) return null; const want = [['east', 100, SPAN[0]], ['west', SPAN[1], CITY.s1]].filter(([q]) => !done(q)); if (!want.length) return null; const D = begin(g, zone, { id: 'kit' });
  for (const [q, a, b] of want) { STREET.replaces.push(q); for (let k = 0; k < CITY.n; k++) { const s = k < 2 ? (q === 'east' ? [a, CITY.street] : [CITY.street, b]) : [a, b]; D.terrace({ k, s }); D.row({ k, s }); } for (const t of STAIRS) if (t.side && (t.s < CITY.street) === (q === 'east')) D.stair(t); yield; }
  for (const [s, k, w, tall] of [[106, 0, 11, 26], [108, 3, 10, 22], [544, 4, 9, 22]]) if (want.some(([q]) => (q === 'east') === (s < CITY.street))) D.house({ kind: 'tower', id: `tower:${k}`, s, w: front(k) - 7.2, y: deck(k), width: w, tall, face: 'cliff' });
  return yield* D.done();
}
/* until the west side is built (its three stone bridges are that piece's): plain spans over the ravine, and the ravine's water, where the plan has them */
function ravine(g, zone) {
  const S = new Set_(zone, 'ravine'), X = CITY.street - CITY.ravine, { b, K } = S; for (const q of BRIDGES) if (q.over === 'ravine') { const y = deck(q.k), z = q.w, L = q.long, H = q.half; b.ink(STONE[1], M.block, 0.02).box(X - L, X + L, y - 2, y, z - H, z + H, 63); K.hard(X - L, X + L, y - 2, y - 0.1, z - H, z + H); K.hold(X - L, X + L, z - H, z + H, y); for (const e of [-1, 1]) { b.ink(STONE[0], M.block).box(X - L, X + L, y - 0.1, y + 1.0, z + e * H - 0.3, z + e * H + 0.3, 63).ink(SNOW, M.snow, 0).box(X - L, X + L, y + 1, y + 1.14, z + e * H - 0.33, z + e * H + 0.33, 63); K.hard(X - L, X + L, y - 0.1, y + 1.1, z + e * H - 0.3, z + e * H + 0.3); } }
  for (let k = 0; k < 7; k++) { const z = front(k), y = -5 + (-z - CITY.shore) * 0.36; b.ink(0xbfdcec, M.ice, 0.03).quad(X - 4, y + 1, z, X + 4, y + 1, z, X + 4, y + 9, z - 34, X - 4, y + 9, z - 34); }
  for (const _ of S.into(g, g)); void lerp; void at; void KEEP;
}
