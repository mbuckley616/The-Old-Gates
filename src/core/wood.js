// The Deepwood's music, conducted (Session 3494): three written pieces (wood-scores.js) on the orchestra
// (orchestra.js), one for each part of the region, chosen by where you stand (game/woodmusic.js) and thinned by
// night. Unlike a fight's music a piece here has no opening and no ending: it is walked into and walked out of.
//
//   want(id)        this piece is wanted. It comes up over a few seconds; whichever other was playing goes down
//                   under it, slowly (CROSS), so that walking from the road into the wood is one giving way to the
//                   other and never a cut. A piece that has gone silent stops being played; wanted again, it is
//                   taken up from its next section (a `mark`), not from its beginning, so that the same first bars
//                   are not what every fight ends on.
//   want(null)      something else has the music (a fight, the title, a room): what is playing goes down quickly
//                   (AWAY) and stops.
//   want(x, true)   a break: your own death. Everything goes in a tenth of a second.
//   hour(night)     how much of night there is, 0 to 1: a stave marked `day` or `night` reads it as its note is due.
//   pump(now)       every frame: the notes of the next LOOK seconds are handed to the orchestra.
//
// Each piece has a stage of its own (its seats, its gain), so that two can sound at once while one gives way; the
// three share one hall. The recorded notes (the orchestra's, and the four woodwinds') are asked for the first time a
// piece is wanted and never before: with the sound off, or outside the Deepwood, nothing is fetched. A piece waits
// up to WAIT seconds for them and then begins on the instruments made in code.

import { WOOD as WOODS, WOOD_KEYS as WOOD_ONLY, rowsOf, plays } from './wood-scores.js';
import { TOWNS } from './town-scores.js';
import { VAULT } from './vault-scores.js';   /* the Vault of the Tide's two (Session 3649) */
import { IRON } from './iron-scores.js';   /* Ironhaven's three (Session 3570; game/ironmusic.js chooses): the same conductor, and nothing new asked of it */
//
// Hearthwick's four (town-scores.js; Session 3523) are played by the same conductor, with three things a town's
// piece may ask that a wood's does not:
//   town   it wants the fiddle and the small drum, fetched the first time such a piece is wanted and never before
//   tone   it is heard from outside: nothing much above `tone` Hz of it, as through a door and a wall
//   room   it is played in a room: none of it goes to the hall, a little to a short close echo instead
//   coast  it wants the harpsichord, the squeezebox or the harp of the Gilded Coast (Session 3733), fetched likewise
//   big    it wants the whole orchestra: trumpets, tuba, basses, violas, drums and cymbals (Session 3794), fetched likewise, and waited
//          for longer. `fetch('big')` asks for them ahead of time
//   back   the beat it goes back to when it comes round, and where it begins: what stands before that is an opening,
//          heard only when it is cued. `cue(id)`: the piece goes to its first beat, on the next beat if it is playing
//   twin   another piece that is the same players at the same moment (the evening's tune from the street, and from
//          inside the inn). One begun while its twin plays is begun where the twin is, to the note, and the two
//          change places in TWIN seconds: walking in at the door the tune does not start again, it comes nearer.
const WOOD = { ...WOODS, ...TOWNS, ...IRON, ...VAULT }, WOOD_KEYS = Object.keys(WOOD);
import { stage, hallOn, record, sound, release, sweep } from './orchestra.js';

/* LEVEL: set by the meter (tools/music.mjs) so that the three sit where the vale's own music does; nobody has heard it */
const LOOK = 0.25, WAIT = 2.5, WAIT_BIG = 9, LEVEL = 1, IN = 1.1, CROSS = 2.6, AWAY = 0.55, GONE = 4.2, TWIN = 0.45, ROOM = { secs: 0.5, wet: 0.22 };   /* ROOM.secs is audio.js's own room's */
const HELD = ['vn', 'vc', 'hn', 'fl', 'ob', 'cl', 'bn', 'fid', 'tb', 'sq', 'tr', 'tu', 'cb', 'va'];
let ctx = null, out = null, top = null, door = null, rec = null, winds = null, town = null, coast = null, big = null, snug = null, wanted = null, night = 0;
//   clock  it is laid against a clock that is not its own (the Vault's water going; Session 3649): `Wood.clock(id, fn)`, where `fn` is how
//          many seconds in it should be, or null for its own time. It is begun there, with whatever should already be sounding, is
//          put right whenever the two part (a pause, a death, a save taken up), and is played once: at its end it is over.
const clocks = {}, DRIFT = 0.35;
const told = (k) => { const s = WOOD[k].clock && clocks[k] ? clocks[k]() : null; return Number.isFinite(s) ? s : null; };
const st = {};
const still = () => ({ S: null, g: null, send: null, on: false, pending: -1, t0: 0, at: 0, lap: 0, pos: -1, offAt: -1, begun: 0, cue: false });
for (const k of WOOD_KEYS) st[k] = still();
/* a piece that grows by what happens where it is played: a stave with `from: n` waits until its piece has been told n (`Wood.grow`; the hall of the gate of stone; Session 4050) */
const grown = {};

function build() {
  top = ctx.createGain(); top.gain.value = LEVEL; top.connect(out); door = hallOn(ctx, top);
}
/* a piece's own stage, made the first time it is wanted: all of them at once was a third of a second in one frame (Session 3794) */
function wire(k) {
    const s = st[k], P = WOOD[k]; s.g = ctx.createGain(); s.send = ctx.createGain(); s.g.gain.value = 0; s.send.gain.value = 0;
    let dry = top, wet = P.room ? room() : door;
    if (P.tone) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = P.tone; f.Q.value = 0.5; f.connect(top); dry = f; const w = ctx.createBiquadFilter(); w.type = 'lowpass'; w.frequency.value = P.tone; w.Q.value = 0.5; w.connect(door); wet = w; }
    s.g.connect(dry); s.send.connect(wet); s.S = stage(ctx, s.g, k, s.send);
}
/* a small room's answer: half a second of it, dull, and quiet. Made once, the first time a piece in a room is built */
function room() {
  if (snug) return snug;
  const n = Math.floor(ctx.sampleRate * ROOM.secs), buf = ctx.createBuffer(2, n, ctx.sampleRate);
  let seed = 3523; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { lp += 0.35 * (rnd() - lp); d[i] = lp * Math.pow(1 - i / n, 2.4) * (i < 64 ? i / 64 : 1); } }
  const conv = ctx.createConvolver(); conv.buffer = buf; const g = ctx.createGain(); g.gain.value = ROOM.wet; conv.connect(g); g.connect(top);
  snug = ctx.createGain(); snug.connect(conv); return snug;
}
const twinOn = (k) => { const t = WOOD[k].twin; return t && st[t] && st[t].on ? st[t] : null; };
function fade(s, to, now, tau) { for (const p of [s.g.gain, s.send.gain]) { p.cancelScheduledValues(now); p.setTargetAtTime(to, now, tau); } }
/* begin a piece at `when`, from the mark at or after where it last stopped (its beginning the first time) */
function begin(k, when) {
  const s = st[k], P = WOOD[k], rows = rowsOf(P);
  const tw = twinOn(k);
  if (tw) {   /* where its twin is, to the note: the same clock, the same time round */
    s.t0 = tw.t0; s.lap = tw.lap; const b = (when - s.t0) * P.bpm / 60; s.at = 0; while (s.at < rows.length && rows[s.at][0] < b - 1e-6) s.at++;
    s.on = true; s.pending = -1; s.offAt = -1; s.begun++; return;
  }
  if (P.clock) {
    const at = (told(k) || 0) * P.bpm / 60; s.t0 = when - at * 60 / P.bpm; s.at = 0;
    for (; s.at < rows.length && rows[s.at][0] < at - 0.02; s.at++) { const [b0, ins, midis, len, vel, o] = rows[s.at], left = b0 + len - at; if (left > 1 && HELD.includes(ins)) for (const m of midis) sound(s.S, ins, when, m, left * 60 / P.bpm, vel, o || undefined); }
    s.on = true; s.pending = -1; s.offAt = -1; s.begun++; return;
  }
  let from = 0;
  if (s.cue) { s.cue = false; s.lap = 0; } else if (P.back && s.pos < 0) from = P.back;
  else if (s.pos >= 0) { const m = P.marks.find((b) => b >= s.pos - 1e-6); if (m === undefined) { s.lap++; from = P.back || 0; } else from = m; }
  s.t0 = when - from * 60 / P.bpm; s.at = 0; while (s.at < rows.length && rows[s.at][0] < from - 1e-6) s.at++;
  s.on = true; s.pending = -1; s.offAt = -1; s.begun++;
}
function halt(k, now, secs) { const s = st[k], P = WOOD[k]; if (s.on) { s.pos = ((now - s.t0) * P.bpm / 60) % P.beats; release(s.S, now, secs); } s.on = false; s.pending = -1; s.offAt = -1; }

export const Wood = {
  join(c, dest) { ctx = c; out = dest; top = door = rec = winds = town = coast = big = snug = null; wanted = null; for (const k of WOOD_KEYS) Object.assign(st[k], { S: null, g: null, send: null, on: false, pending: -1, pos: -1, lap: 0, offAt: -1, cue: false }); },
  hour(n) { night = Number.isFinite(n) ? n : 0; },
  /* which time round a piece is on, set for tools/music.mjs, which renders each of them */
  round(id, lap) { if (st[id]) st[id].lap = lap; },
  has(id) { return !!WOOD[id]; },
  /* more pieces, in the scores' own form, from files that come after the start (world/coast-parts.js, `scores`; Session 3697) */
  add(more) { for (const k in more) { if (WOOD[k]) continue; WOOD[k] = more[k]; WOOD_KEYS.push(k); st[k] = still(); } },
  grow(id, n) { grown[id] = n; },
  cue(id) { if (st[id]) st[id].cue = true; },
  fetch(set) { if (!ctx) return; if (!rec) rec = record(ctx); if (!winds) winds = record(ctx, 'winds'); if (set === 'coast' && !coast) coast = record(ctx, 'coast'); if (set === 'big' && !big) big = record(ctx, 'big'); },
  clock(id, fn) { clocks[id] = fn; },
  get busy() { return WOOD_KEYS.some((k) => st[k].on || st[k].pending >= 0); },
  /* what is playing, for a check that has no ears and for the page that lists the music */
  state() {
    const o = { want: wanted, night, recorded: !!(rec && rec.ready && winds && winds.ready && (!town || town.ready) && (!coast || coast.ready) && (!big || big.ready)), failed: !!((rec && rec.failed) || (winds && winds.failed) || (town && town.failed) || (coast && coast.failed) || (big && big.failed)), bytes: (rec ? rec.bytes : 0) + (winds ? winds.bytes : 0) + (town ? town.bytes : 0) + (coast ? coast.bytes : 0) + (big ? big.bytes : 0), asked: !!winds, town: !!town, pieces: {} };
    for (const k of WOOD_KEYS) { const s = st[k], P = WOOD[k]; o.pieces[k] = { on: s.on, waiting: s.pending >= 0, lap: s.lap, beat: s.on && ctx ? +(((ctx.currentTime - s.t0) * P.bpm / 60) % P.beats).toFixed(2) : -1, level: s.g ? +s.g.gain.value.toFixed(3) : 0, begun: s.begun }; }
    return o;
  },
  want(id, cut) {
    if (!ctx) return;
    if (id && !WOOD[id]) id = null;
    const now = ctx.currentTime;
    if (cut) { for (const k of WOOD_KEYS) if (st[k].g) { halt(k, now, 0.1); fade(st[k], 0, now, 0.03); } wanted = null; }
    if (id === wanted) return;
    wanted = id;
    if (id) { if (!top) build(); if (!rec) rec = record(ctx); if (!winds) winds = record(ctx, 'winds'); if (WOOD[id].town && !town) town = record(ctx, 'town'); if (WOOD[id].coast && !coast) coast = record(ctx, 'coast'); if (WOOD[id].big && !big) big = record(ctx, 'big'); }
    if (!top) return; if (id && !st[id].g) wire(id);
    for (const k of WOOD_KEYS) {
      const s = st[k];
      if (k === id) { fade(s, WOOD[k].gain || 1, now, twinOn(k) ? TWIN : IN); s.offAt = -1; if (!s.on && s.pending < 0) s.pending = now; }
      else if (s.on || s.pending >= 0) { s.pending = -1; if (s.on) { const tau = !id ? AWAY : WOOD[k].twin === id ? TWIN : CROSS; fade(s, 0, now, tau); s.offAt = now + tau * GONE; } }
    }
  },
  pump(now) {
    if (!ctx || !top) return;
    for (const k of WOOD_KEYS) {
      const s = st[k], P = WOOD[k];
      if (s.pending >= 0 && !s.on) {
        const ready = (rec.ready || rec.failed) && (winds.ready || winds.failed) && (!P.town || !town || town.ready || town.failed) && (!P.coast || !coast || coast.ready || coast.failed) && (!P.big || !big || big.ready || big.failed);
        if (!(ready || now - s.pending > (P.big ? WAIT_BIG : WAIT))) continue;
        begin(k, now + 0.08);
      }
      if (!s.on) continue;
      if (s.offAt >= 0 && now >= s.offAt) { halt(k, now, 0.3); continue; }
      const b = 60 / P.bpm, rows = rowsOf(P);
      if (s.cue) {   /* what is held gives way over a second and a half, under the opening's first notes */
        const at = s.t0 + Math.ceil((now + 0.08 - s.t0) / b) * b; release(s.S, now + 0.05, 1.5); s.t0 = at; s.at = 0; s.lap = 0; s.cue = false;
      }
      if (P.clock) {
        const c = told(k); if (c !== null && Math.abs(now - s.t0 - c) > DRIFT) { s.t0 = now - c; s.at = 0; while (s.at < rows.length && rows[s.at][0] * b < c) s.at++; }
        if (now - s.t0 >= P.beats * b + 0.6) { s.on = false; s.offAt = -1; continue; }   /* over: what still rings is let ring */
      }
      for (let guard = 0; guard < 3; guard++) {
        const until = (now + LOOK - s.t0) / b;
        for (; s.at < rows.length && rows[s.at][0] < until; s.at++) {
          const [at, ins, midis, len, vel, o] = rows[s.at], t = s.t0 + at * b;
          if (t < now - 0.02 || !plays(P, o, s.lap, night) || (o && o.from > (grown[k] || 0))) continue;            /* the frame loop slept: what was missed is not played late */
          for (const m of midis) sound(s.S, ins, t, m, len * b * (HELD.includes(ins) ? 0.97 : 1), vel, o || undefined);
        }
        if (until < P.beats || P.clock) break;
        const back = P.back || 0; s.t0 += (P.beats - back) * b; s.at = 0; while (s.at < rows.length && rows[s.at][0] < back - 1e-6) s.at++; s.lap++;
      }
      sweep(s.S);
    }
  },
};
