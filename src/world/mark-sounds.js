/* The Mark, piece 17, its second half: what is heard, and the music (Session 4045). What a piece is and what its row may hold: the head of world/mark-parts.js. The people and
   their talk are the first half's (mark-folk.js). The music is core/mark-scores.js, the sounds core/marksounds.js.
   Its ground: none. It stands on everybody's, by the plan's numbers (mark-plan.js), so it does not wait for what it is heard beside.

   MUSIC, by place: the keep's on its crag; the city's in the city and in the port, by day and after dark; the open snow's everywhere else, the water included. Each is taken up some metres inside
   its place and given back some metres out (`IN`, `OUT`), so that one who stands on the line does not hear two turn over; and one goes down slowly under the next (core/wood.js). A room has the
   music of the place its door is in.
   HEARD, by place and by hour: `heardAt`. Nothing in a room, nothing in another region, and less than half of it in a fight. Nothing of the vale's is left in it: no small birds, no crickets, and
   a third of its wind.
   UNDER THE ARCHES the open air falls away and a step is answered by stone, as in a cave but with the way out in sight; the fall comes in with you */
import { G } from '../game/ctx.js';
import { KIT } from '../core/audio.js';
import { clamp, smooth } from '../core/util.js';
import { MARKS } from '../core/mark-scores.js';
import { join, tuneMark, markLevels, SILENT } from '../core/marksounds.js';
import { under } from './under.js';
import * as P from './mark-plan.js';
import { indoors } from './mark-sounds-in.js';   /* the gate's hall and the rooms (Session 4050) */

join(KIT);
const { on, off, CITY, level, front } = P;

/* ---------------- the music ---------------- */
export const HOURS = { dawn: 5.5, dusk: 18.5, gulls: [6.5, 18], ravens: [6.2, 18.6], work: [7, 17.5], horn: [5.5, 18.5] };
const between = (h, [a, b]) => h >= a && h < b, seven = (h) => ((h % 24) + 24) % 24;
/* metres from each piece's place, under 0 inside it */
const PLACES = {
  keep: (x, z) => { const [s, w] = off(x, z); return Math.max(Math.abs(s - CITY.keep.s) - 52, Math.abs(w - CITY.keep.w) - 50); },
  city: (x, z) => P.cityD(x, z),
  port: (x, z) => Math.hypot(x - P.PORT.x, z - P.PORT.z) - P.PORT.r,
};
const IN = 6, OUT = 16; let at = null;
/* the keep stands inside the city's own bounds, so it is asked first, and one in the city who comes far enough into the keep has the keep's */
export function placeOf(x, z) {
  if (at && PLACES[at](x, z) > OUT) at = null;
  if (at !== 'keep' && PLACES.keep(x, z) < -IN) at = 'keep'; if (!at) for (const k in PLACES) if (PLACES[k](x, z) < -IN) { at = k; break; } return at;
}
export function music(x, z, hour) { const h = seven(hour), k = placeOf(x, z); return k === 'keep' ? 'mark-keep' : k ? (h >= HOURS.dawn && h < HOURS.dusk ? 'mark-day' : 'mark-night') : 'mark-snow'; }

/* ---------------- where things stand ---------------- */
const put = (s, w, y) => { const [x, z] = on(s, w); return [x, y, z]; };
const HORN = put(150, front(6) - 2, level(6) + 4), CARRY = { half: 150, end: 1400, far: 260 };
/* the iron terrace's three furnaces, and which of them has a hammer going */
const IRON = [150, 190, 222].map((s) => put(s, front(4) - 27, level(4) + 1.5));
const FALL = put(CITY.river, front(0) + 2, 14);
/* the ships and the boats, for their ropes: the harbour's jetties, the landing over the water, the port's quay */
const SHIPS = [put(282, -112, 3), put(312, -112, 3), put(344, -112, 3), put(424, 88, 2), [P.PORT.x + 34, 3, P.PORT.z + 40]];
/* the gate of stone's door, for the ice under it */
const GATEDOOR = put(P.GATE.s, 0, 40);
/* the harbour's cave: s 262 to 358 between its two walls, from the arches' face to the back, and the deck's underside */
const ARCH = { s: [264, 356], lip: -84, back: -153, top: 34.5 };
export const archK = (x, y, z) => { if (y > ARCH.top || y < -8) return 0; const [s, w] = off(x, z); return s < ARCH.s[0] || s > ARCH.s[1] || w > ARCH.lip || w < ARCH.back ? 0 : smooth(ARCH.lip, ARCH.lip - 26, w); };
{ const c = [[ARCH.s[0], ARCH.lip], [ARCH.s[1], ARCH.lip], [ARCH.s[0], ARCH.back], [ARCH.s[1], ARCH.back]].map(([s, w]) => on(s, w)), X = c.map((q) => q[0]), Z = c.map((q) => q[1]);
  /* never the whole of the open air gone (`ROOF`): three arches forty metres wide stand open on the strait */
  under({ id: 'mark:harbour', zone: 'mark', kind: 'cave', size: 46, box: [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)], at: (x, y, z) => { const k = archK(x, y, z); return k > 0 ? { k: k * ROOF, keep: 'falls', kept: 0.35 * k * near(off(x, z)[0] - CITY.river, 60) } : null; } }); }
const ROOF = 0.62;
function near(d, r, p = 1.5) { d = Math.max(0, Math.abs(d)); return d >= r ? 0 : Math.pow(1 - d / r, p); }

export const AIR = { last: SILENT(), blown: 0 };
const far3 = (q, x, y, z, up = 1) => Math.hypot(x - q[0], (y - q[1]) * up, z - q[2]);
/* how much of each part of the bed is heard at a place, 0 to 1. `wild`: how hard it is snowing or raining */
export function heardAt(x, y, z, h, wild = 0, fight = false) {
  const q = fight ? 0.42 : 1, o = SILENT(), arch = archK(x, y, z), town = Math.min(PLACES.city(x, z), PLACES.port(x, z)), wd = Math.min(P.waterD(x, z), P.inland(x, z)), low = 1 / (1 + Math.max(0, y - 5) / 20);
  o.snow = (0.4 + 0.25 * smooth(-10, 40, town) + 0.3 * smooth(30, 150, y) + 0.35 * wild) * (1 - 0.8 * arch) * (wd < 0 ? 0.7 : 1);
  o.brash = (wd > 0 ? near(wd, 130, 1.8) : 0.8) * low * (1 - 0.55 * arch);
  o.fall = near(far3(FALL, x, y, z, 0.8) - 14, 170, 1.9) * (0.55 + 0.45 * arch);
  o.lap = Math.max(arch * 0.9, near(Math.max(0, wd), 22, 1.2)) * smooth(15, 6, y);
  let ns = 1e9; for (const s of SHIPS) ns = Math.min(ns, far3(s, x, y, z)); o.rig = near(ns - 5, 48, 1.3);
  if (between(h, HOURS.work)) { let ni = 1e9; for (const s of IRON) ni = Math.min(ni, far3(s, x, y, z)); o.work = near(ni - 5, 75, 1.6); }
  for (const k in o) { o[k] = clamp(o[k] * q, 0, 1); if (o[k] < 0.012) o[k] = 0; }
  return o;
}
const wildness = () => (G.weather ? clamp(G.weather.now.rain, 0, 1) : 0), fighting = () => G.foes.some((f) => !f.dead && f.ai === 'fight' && f.zone === 'mark' && f.dist(G.player) < 30);
function mix(m) {
  const p = G.player.pos, o = AIR.last = heardAt(p.x, p.y, p.z, G.sky ? G.sky.hour : 12, wildness(), fighting()); tuneMark(o); m.mark = Object.values(o).some((v) => v > 0) ? 1 : 0;
  m.wind = (m.wind || 0) * 0.35; m.river = (m.river || 0) * (1 - archK(p.x, p.y, p.z)) /* (the street's river is over the roof) */; m.birds = 0; m.night = 0; return m;
}

/* ---------------- what sounds now and then ---------------- */
const next = {}; let was = null, blast = [];
const due = (k, dt, lo, hi) => { if (next[k] === undefined) next[k] = lo + Math.random() * (hi - lo) * 0.5; if ((next[k] -= dt) > 0) return false; next[k] = lo + Math.random() * (hi - lo); return true; };
const play = (name, x, y, z, vol, pitch) => { if (G.sound && G.sound.ready) G.sound.play(name, { vol, pitch, at: { x, y, z } }); };
/* a thing far off, as it is heard from where you stand. The audio lets nothing be heard past ninety metres, so it is played close to the ear on the side it comes from */
const toward = (c, q) => { const dx = q[0] - c.x, dy = q[1] - c.y, dz = q[2] - c.z, d = Math.hypot(dx, dy, dz) || 1; return { d, at: [c.x + dx / d * 2, c.y + dy / d * 2, c.z + dz / d * 2] }; };
export function hornAt(c) { const t = toward(c, HORN), d = t.d; return { name: d > CARRY.far ? 'mark_horn_far' : 'mark_horn', d, at: t.at, k: d > CARRY.end ? 0 : 1 / (1 + (d / CARRY.half) ** 1.2) * (1 - (d / CARRY.end) ** 2) * (d > CARRY.far ? 1.6 : 1) }; }
/* blown twice as the hour goes by, at first light and at dusk, which is when the city's music changes too: an hour lived through, never one slept past */
function horn(dt, h, c) {
  const last = was; was = h; if (last !== null) { const d = seven(h - last); if (d > 0 && d < 0.06) { if (HOURS.horn.some((a) => last < a && h >= a)) blast = [0.4, 10.5]; } else if (d) blast = []; }
  if (!blast.length) return; blast = blast.map((s) => s - dt); if (blast[0] > 0) return; blast.shift(); const b = hornAt(c), k = 0.55 * b.k * (G.under ? 0.4 : 1); AIR.blown++; if (k > 0.004) play(b.name, ...b.at, k);
}
/* a hammer is so many blows and a rest: [until the next, blows left] a furnace */
const smith = IRON.map((_, i) => [1 + i * 2.3, 5]);
function hammers(dt, c, h) {
  if (!between(h, HOURS.work)) return;
  smith.forEach((s, i) => {
    if ((s[0] -= dt) > 0) return; s[0] = s[1]-- > 0 ? 0.92 + i * 0.17 : 9 + Math.random() * 15; if (s[1] < 0) s[1] = 4 + Math.floor(Math.random() * 7);
    const t = toward(c, IRON[i]); if (t.d > 420) return;
    if (t.d < 45) play(i === 1 ? 'iron_hammer' : 'iron_anvil', ...IRON[i], 0.75, 0.9 + i * 0.08); else play('iron_hammer_far', ...t.at, 0.42 * Math.pow(1 - t.d / 420, 1.6), 0.9 + i * 0.08);
  });
}
function tick(dt, p, h) { indoors(dt, p);
  if (G.zone !== 'mark' || !G.camera) { was = null; blast = []; return; }
  if (!(dt > 0)) return; const c = G.camera.position, o = AIR.last, wild = wildness(), shut = G.under ? 0.4 : 1; horn(dt, h, c); if (G.under && !archK(p.pos.x, p.pos.y, p.pos.z)) return; /* (in the mine, or in the cave behind the fall) */ hammers(dt, c, h);
  const out = (lo, hi) => { const a = Math.random() * 6.283, r = lo + Math.random() * (hi - lo); return [c.x + Math.cos(a) * r, c.z + Math.sin(a) * r]; };
  /* gulls by the water and over the fish; ravens everywhere else, and over the crag */
  if (o.brash + o.lap * 0.7 > 0.1 && between(h, HOURS.gulls) && due('gull', dt, 8 + 9 * wild, 24 + 20 * wild)) { const [x, z] = out(25, 65); play('gull', x, Math.max(14, c.y + 6) + Math.random() * 12, z, shut, 0.86 + Math.random() * 0.14); }
  if (o.brash < 0.4 && between(h, HOURS.ravens) && due('raven', dt, 14, 44)) { const [x, z] = out(20, 60); play('raven_croak', x, c.y + 12 + Math.random() * 14, z, 0.95, 0.88 + Math.random() * 0.16); }
  /* the ice: a crack a long way off, one near when you are beside it, and a floe that settles as the tide goes. By the gate of stone it is only ever far */
  if (o.brash > 0.08) {
    if (due('far', dt, 13, 38)) { const [x, z] = out(16, 40); play('mark_ice_far', x, 0, z, (0.25 + 0.5 * o.brash) * shut, 0.8 + Math.random() * 0.4); }
    if (o.brash > 0.45 && due('crack', dt, 24, 70)) { const [x, z] = out(12, 34); play('mark_ice_crack', x, 0, z, 0.7 * o.brash, 0.85 + Math.random() * 0.3); }
    if (due('groan', dt, 30, 85)) { const [x, z] = out(14, 40); play('mark_ice_groan', x, 0, z, 0.3 + 0.45 * o.brash, 0.85 + Math.random() * 0.3); }
  } else if (far3(GATEDOOR, c.x, c.y, c.z) < 300 && due('gate', dt, 26, 70)) play('mark_ice_far', ...toward(c, GATEDOOR).at, 0.2, 0.7);
  /* a roof in the city lets its snow go */
  if (PLACES.city(c.x, c.z) < -8 && o.fall < 0.8 && !G.under && between(h, [8, 17]) && due('slide', dt, 40, 110)) { const [x, z] = out(18, 45); play('mark_snowfall', x, c.y, z, 0.8, 0.85 + Math.random() * 0.3); }
  if (o.rig > 0.05) {
    let s = null, b = 60; for (const q of SHIPS) { const d = Math.hypot(q[0] - c.x, q[2] - c.z); if (d < b) { b = d; s = q; } }
    if (s && due('rope', dt, 4, 11)) play(Math.random() < 0.6 ? 'rope_creak' : 'timber_groan', s[0], 2, s[2], 0.7, 0.75 + Math.random() * 0.25);
    if (s && due('knock', dt, 5, 14)) play('mark_rope', s[0], 7, s[2], 0.7, 0.85 + Math.random() * 0.3);
    if (s && due('sail', dt, 16, 38)) play('ship_canvas', s[0], 8, s[2], 0.18, 0.8 + Math.random() * 0.2);
  }
}
Object.assign(AIR, { music, heardAt, levels: markLevels, hornAt, archK }); G.MarkAir = AIR;   /* for a check, and for whoever has something to put there */

export const SOUNDS = {
  id: 'sounds', order: 17.5, replaces: [], scores: MARKS, music, mix, tick,
  jumps(kit) {
    const setup = () => { kit.glider(200); }, face = (s, w, s2, w2) => { const [x, z] = on(s, w), [a, b] = on(s2, w2); return [x, z, Math.atan2(-(a - x), -(b - z))]; };
    const row = (name, what, hour, say, at_, more) => ({ name: 'The Mark, heard: ' + name, what, hour, zone: 'mark', say, at: at_, setup, ...more });
    return {
      'mark-hear-horn': row('the great horn', 'on the top street of the snowy city, a few seconds before the great horn beside you is blown for dusk. It is blown twice, and the city’s day music gives way to its night music as it sounds', 18.488, 'Wait for the horn. Then stay half a minute for the change of music.', face(158.5, front(6) - 12, 150, front(6) - 4), { y: level(6) + 0.4 }),
      'mark-hear-iron': row('the iron street by day', 'on the street of the furnaces, by day, between two of them: hammers, a bellows, and the city’s day music, a slow heavy stroke with a hard tune in the low brass', 10.4, 'Walk along to the furnaces, then away from them.', face(204, front(4) - 12, 190, front(4) - 27), { y: level(4) + 0.4 }),
      'mark-hear-harbour': row('under the arches', 'on the quay under the harbour’s great arches: ropes, small water, and a river falling past the arch. Your steps echo there', 9.4, 'Walk to the arches and listen to the river. Then go up the stair, out of the echo.', face(340, -141.5, 310, -90), { y: P.QUAY.y + 0.02 }),
      'mark-hear-night': row('the city by night', 'by a fire under a wide roof in the middle of the city, after dark. The night music is one cello, alone, over a low note, with long silences', 21.4, 'Stay by the fire for a minute. Much of it is silence, for the fire and the wind.', face(CITY.street - 14, front(3) - 14, CITY.street - 20, front(3) - 20), { y: level(3) + 0.4 }),
      'mark-hear-keep': row('the captains’ keep', 'in the court of the keep over the city. The music is the lowest instruments there are, slow, with horns over them', 11, 'Listen for a minute. Then go down the stair: the city’s own music takes over.', face(CITY.street, P.KEEP.door - 8, CITY.street, P.KEEP.door - 40), { y: P.KEEP.y + 0.02 }),
      'mark-hear-snow': row('the open snow', 'on the road over the moor behind the city, in the morning: the wind, a raven, and music with very few notes in it', 9.6, 'Stand still for a minute. Most of it is silence.', [-160, -410, 1.9]),
    };
  },
};
