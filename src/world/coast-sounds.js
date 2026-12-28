/* The Gilded Coast, piece 24: what is heard, and the music (Session 3733). What a piece is and what its row may hold: the head of
   world/coast-parts.js, and docs/regions/gilded-coast-pieces.md. The music is core/coast-scores.js, the sounds core/coastsounds.js.
   Its ground (x; z): none. It stands on everybody's, by the plan's numbers (coast-plan.js), so it does not wait for what it is heard beside.

   MUSIC, by place: the capital's inside either half of the city and on the palace's bridge, by day and after dark; the old port's in Portclare; the
   lip's on the shoulder and along the cliff's edge. Everywhere else is the open air's own. Each is taken up some metres inside its place and given back
   some metres out, so that one who stands on the line does not hear two turn over. The edge's is hardly there until you come up to the edge itself; then it
   opens, once a visit (`edge`), and settles again.
   HEARD, by place and by hour: `heardAt`. Nothing in a room, nothing in another region, and less than half of it in a fight.
   PEOPLE. A market's murmur is its people's: whoever puts them there (piece 22) sets `AIR.people = (x, y, z, hour) => 0 to 1`, how much of a crowd is heard from
   there. Until then there is none. Those near enough to be told apart talk for themselves (game/voices.js) */
import { G } from '../game/ctx.js';
import { KIT } from '../core/audio.js';
import { clamp, smooth } from '../core/util.js';
import { COASTS } from '../core/coast-scores.js';
import { GRAND, PICK } from '../core/coast-grand.js';   /* the capital's and the edge's, written again (Session 3794); the port's is as it was */
import { Wood } from '../core/wood.js';
import { join, tuneCoast, coastLevels, SILENT } from '../core/coastsounds.js';
import * as P from './coast-plan.js';
import { craneWork, SHIFT } from './coast-crane-work.js';

join(KIT);

/* ---------------- the music ---------------- */
export const HOURS = { dawn: 5.5, dusk: 18.5, gulls: [5.4, 18.6], cranes: SHIFT, larks: [5, 18.2] };
const between = (h, [a, b]) => h >= a && h < b;
/* metres from each piece's place, under 0 inside it */
const PLACES = {
  capital: (x, z) => Math.min(P.polyD(x, z, P.NORTH), P.polyD(x, z, P.SOUTH), Math.max(Math.abs(x - P.PALACE.x) - 30, Math.abs(z - P.PALACE.z) - P.PALACE.half)),
  port: (x, z) => P.polyD(x, z, P.PORT) - 34 /* and its harbour, which its line goes round */,
  lip: (x, z) => { const s = x - P.lipX(z); return Math.max(s - 24, -90 - s, z - 230, -700 - z); },
};
const IN = 6, OUT = 18; let at = null;
export function placeOf(x, z) { if (at && PLACES[at](x, z) > OUT) at = null; if (!at) for (const k in PLACES) if (PLACES[k](x, z) < -IN) { at = k; break; } return at; }
/* (where somebody plays in the street, the street's music is his: the city's own waits; Session 3786) */
let his = false; const played = (x, z) => { const q = G.coastfolk && G.coastfolk.court; his = !!q && q.playing && Math.hypot(x - q.at[0], z - q.at[1]) < (his ? 42 : 32); return his; };
export function music(x, z, hour) { if (played(x, z)) return 'none'; const h = ((hour % 24) + 24) % 24, k = placeOf(x, z); return k === 'capital' ? (h >= HOURS.dawn && h < HOURS.dusk ? PICK.day : PICK.night) : k === 'lip' ? PICK.lip : k ? 'coast-' + k : null; }
/* how near the edge it opens, in metres, and at what part of it: far enough back that at a run the tune arrives as the view does. A visit is over when the region is left */
export const EDGE = { from: -34, to: 12 }; let opened = false; G.on('region', (id) => { if (id !== 'coast') opened = false; else Wood.fetch('big'); });
function edge(p) {
  if (opened || !p || at !== 'lip' || p.pos.y < 150) return; const s = p.pos.x - P.lipX(p.pos.z); if (s < EDGE.from || s > EDGE.to || fighting()) return;
  opened = true; Wood.cue(PICK.lip);
}

/* ---------------- where things stand ---------------- */
/* [x, y, z, how big]: the great fountain in the Court, and the hill's small one */
const FOUNTS = [[P.COURT.x, P.H.high + 2, P.COURT.z, 1], [174, 45.5, -522, 0.42]];
/* the ships and the boats at moorings, for their rigging and their ropes */
const SHIPS = [[P.PLAN.ship.x, P.PLAN.ship.z], [505, 763], [524, 676], [668, 62], [668, 136], [668, 210], [600, 62], [600, 210]];
/* the river quays' cranes: along which bank (−1 the north), and where. The water's edge is asked of the river, once */
const CRANES = [[226, -1], [306, -1], [328, 1]]; let cranes = null;
const craneAt = () => cranes || (cranes = CRANES.map(([x, d]) => { let z = -165; for (let i = 0; i < 90 && P.riverD(x, z) < 3; i++) z += d * 2; return [x, P.H.quay + 3, z]; }));
const BELL = [P.CHURCH.x, P.H.church + 34, P.CHURCH.z], CARRY = { half: 170, end: 1500, far: 330 };
const FALL = [P.FALLS.x, 120, P.FALLS.z];

export const AIR = { people: null, last: SILENT(), rang: 0 };
const fall = (d, r, p = 1.5) => (d >= r ? 0 : Math.pow(1 - Math.max(0, d) / r, p));
const DOWNS = (x, z) => Math.max(smooth(26, 2, x - P.lipX(z)) * smooth(-780, -700, x), smooth(-585, -660, z) * smooth(560, 500, x) * smooth(-420, -380, x) * smooth(4, 40, P.polyD(x, z, P.NORTH)), smooth(850, 900, z));
/* how much of each part of the bed is heard at a place, 0 to 1 */
export function heardAt(x, y, z, h, wet = 0, fight = false) {
  const q = fight ? 0.42 : 1, e = P.inland(x, z), low = 1 / (1 + Math.max(0, y - 6) / 22), o = SILENT(), inCity = PLACES.capital(x, z) < 0;
  o.sea = (e > 0 ? fall(e, 230, 1.8) : 0.55 + 0.45 * fall(-e, 90)) * low * (PLACES.port(x, z) < 0 ? 0.4 : 1) /* a harbour is out of the swell */;
  const cd = z > 20 && z < 260 && x > 470 ? Math.min(...P.CANALS.map((c) => P.seg(x, z, c))) - 8 : 99, rd = x > 100 ? Math.abs(P.riverD(x, z)) : 99, pd = P.polyD(x, z, P.PORT) < 40 ? Math.abs(e) : 99;
  o.lap = fall(Math.min(cd, rd, pd), 26, 1.2) * smooth(16, 7, y);
  for (const [a, b, c, k] of FOUNTS) o.fount = Math.max(o.fount, k * fall(Math.hypot(x - a, (y - b) * 1.3, z - c) - 8 * k, 46 * Math.sqrt(k), 1.7));
  const df = Math.hypot(x - FALL[0], (y - FALL[1]) * 0.6, z - FALL[2]); o.roar = fall(df - 60, 820, 2.4) * (inCity ? 0.3 : 1);
  let ns = 1e9; for (const [a, b] of SHIPS) ns = Math.min(ns, Math.hypot(x - a, z - b)); o.rig = fall(ns - 6, 52, 1.3) * smooth(26, 12, y);
  o.down = DOWNS(x, z) * (0.75 + 0.25 * (1 - wet));
  if (AIR.people) o.murmur = clamp(+AIR.people(x, y, z, h) || 0, 0, 1);
  for (const k in o) { o[k] = clamp(o[k] * q, 0, 1); if (o[k] < 0.012) o[k] = 0; }
  return o;
}
const rain = () => (G.weather ? clamp(G.weather.now.rain, 0, 1) : 0), fighting = () => G.foes.some((f) => !f.dead && f.ai === 'fight' && f.zone === 'coast' && f.dist(G.player) < 30);
function mix(m) {
  const p = G.player.pos, o = AIR.last = heardAt(p.x, p.y, p.z, G.sky ? G.sky.hour : 12, rain(), fighting()); tuneCoast(o); m.coast = Object.values(o).some((v) => v > 0) ? 1 : 0;
  m.wind = clamp((m.wind || 0) + 0.18 * o.down, 0, 1); m.birds = (m.birds || 0) * (1 - 0.75 * Math.max(o.sea, o.down)); return m;
}

/* ---------------- what sounds now and then ---------------- */
const next = {}; let was = null, toll = [];
const due = (k, dt, lo, hi) => { if (next[k] === undefined) next[k] = lo + Math.random() * (hi - lo) * 0.5; if ((next[k] -= dt) > 0) return false; next[k] = lo + Math.random() * (hi - lo); return true; };
const play = (name, x, y, z, vol, pitch) => { if (G.sound && G.sound.ready) G.sound.play(name, { vol, pitch, at: { x, y, z } }); };
/* the bell as it is heard from where you stand. The audio lets nothing be heard past ninety metres, so it is played close to the ear on the side it comes from */
export function bellAt(c) { const dx = BELL[0] - c.x, dy = BELL[1] - c.y, dz = BELL[2] - c.z, d = Math.hypot(dx, dy, dz) || 1; return { name: d > CARRY.far ? 'coast_bell_far' : 'coast_bell', d, dir: [dx / d, dy / d, dz / d], k: d > CARRY.end ? 0 : 1 / (1 + (d / CARRY.half) ** 1.25) * (1 - (d / CARRY.end) ** 2) * (d > CARRY.far ? 1.5 : 1) }; }
/* the hour as it is lived through, never one slept past; softer in the small hours */
function bells(dt, h, c) {
  const last = was; was = h; if (last !== null) { const d = ((h - last) + 24) % 24; if (d > 0 && d < 0.06) { if (Math.floor(last) !== Math.floor(h)) { const n = ((Math.floor(h) + 11) % 12) + 1; toll = Array.from({ length: n }, (_, i) => [0.3 + i * 3.1, h > 21.5 || h < 5 ? 0.18 : 0.3]); } } else if (d) toll = []; }
  if (!toll.length) return; for (const q of toll) q[0] -= dt; while (toll.length && toll[0][0] <= 0) { const [, vol] = toll.shift(), b = bellAt(c), k = vol * b.k * (G.under ? 0.25 : 1); AIR.rang++; if (k > 0.004) play(b.name, c.x + b.dir[0] * 2, c.y + b.dir[1] * 2, c.z + b.dir[2] * 2, k); }
}
function tick(dt, p, h) {
  if (G.zone !== 'coast' || !G.camera) { was = null; toll = []; return; }
  if (!(dt > 0)) return; const c = G.camera.position; bells(dt, h, c); if (G.under) return; edge(p);
  const o = AIR.last, wet = rain(), out = (lo, hi) => { const a = Math.random() * 6.283, r = lo + Math.random() * (hi - lo); return [c.x + Math.cos(a) * r, c.z + Math.sin(a) * r]; };
  if (o.sea + o.lap * 0.7 > 0.12 && between(h, HOURS.gulls) && due('gull', dt, 6 + 9 * wet, 19 + 20 * wet)) { const [x, z] = out(25, 65); play('gull', x, Math.max(14, c.y + 6) + Math.random() * 12, z, 1.1, 0.92 + Math.random() * 0.16); }
  if (o.down > 0.3 && wet < 0.4 && between(h, HOURS.larks) && due('lark', dt, 7, 19)) { const [x, z] = out(18, 60); play('coast_lark', x, c.y + 22 + Math.random() * 14, z, 1.8, 0.94 + Math.random() * 0.12); }
  if (o.rig > 0.05) {
    let s = null, b = 60; for (const q of SHIPS) { const d = Math.hypot(q[0] - c.x, q[1] - c.z); if (d < b) { b = d; s = q; } }
    if (s && due('rope', dt, 4, 10)) play(Math.random() < 0.6 ? 'rope_creak' : 'timber_groan', s[0], 2, s[1], 0.7, 0.85 + Math.random() * 0.3);
    if (s && due('halyard', dt, 3, 9)) play('halyard', s[0], 9, s[1], 0.8, 0.9 + Math.random() * 0.25);
    if (s && due('sail', dt, 11, 26)) play('ship_canvas', s[0], 8, s[1], 0.2, 0.9 + Math.random() * 0.2);
  }
  if (between(h, HOURS.cranes) && wet < 0.7 && c.x < 480 && c.x > 100) for (const [i, [x, y, z]] of craneAt().entries()) {
    if (Math.hypot(x - c.x, z - c.z) > 55) continue; const k = 'crane' + i, w = craneWork(i, h);   /* a load goes up, the post groans round, and there is a wait: what the arm is seen to do (Session 3770) */
    if (w.rising && due(k, dt, 0.4, 0.46)) play('iron_pawl', x, y, z, 0.9, 0.85);
    if (w.turning && !next[k + 'g']) play('timber_groan', x, y + 2, z, 0.6, 0.9); next[k + 'g'] = w.turning;
  }
}
AIR.music = music; Object.defineProperty(AIR, 'opened', { get: () => opened, set: (v) => { opened = v; } }); AIR.heardAt = heardAt; AIR.levels = coastLevels; AIR.bellAt = bellAt; G.CoastAir = AIR;   /* for a check, and for whoever has people to put there */

export const SOUNDS = {
  id: 'sounds', order: 24, replaces: [], scores: { 'coast-port': COASTS['coast-port'], ...GRAND }, music, mix, tick,
  jumps({ facing }) {
    const setup = () => {}, row = (name, what, hour, say, at) => ({ name: 'The Gilded Coast, heard: ' + name, what, hour, zone: 'coast', say, at, setup });
    return {
      'coast-hear-bell': row('the great bell', 'in the old town above the river, a few seconds before ten in the morning. The bell of the great church strikes the hour. The city’s day music is trumpets, horns and marching drums', 9.985, 'The hour is about to strike. Listen to the bell, then to the music.', facing(400, 196, 366, 140)),
      'coast-hear-court': row('the fountain after dark', 'in the Great Court, late in the evening, beside its fountain. The city’s night music is the day’s tune over a dark pulse', 21.2, 'Walk round the fountain, then away from it.', facing(430, -376, 430, -400)),
      'coast-hear-port': row('the old port', 'on the quay of the old port at mid-morning, by the ships: ropes, rigging, small water and gulls. The music is one tired squeezebox', 10.4, 'One squeezebox, which keeps losing its place.', facing(436, 716, 460, 716)),
      'coast-hear-hill': row('where the country opens', 'at the top of the great cliff on a clear morning, sixty metres back from the edge. The music is almost nothing until you walk to the edge, and then it opens', 9, 'Walk to the edge. The music opens as you get there, once a visit.', facing(-684, -345, -600, -345)),
      'coast-hear-falls': row('the great falls, from a way off', 'on the plain below the cliff, with the great falls ahead: a low sound that grows as you walk to it', 11, 'Walk towards the falls. They should grow the whole way.', facing(-300, -190, -540, -74)),
    };
  },
};
