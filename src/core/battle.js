// The battle music's conductor (Session 3450): plays one written piece (battle-scores.js) on the orchestra
// (orchestra.js). A piece is begun, played round, and ended; nothing here chooses which (game/war.js does), and
// nothing here knows the game's graph but the one node it is told to play into.
//
//   want(id)   a fight wants this piece. Nothing playing: its opening, then its body, round and round. Another
//              playing: that one breaks off at its next `cut` and this one begins there (a fight's music is only
//              ever changed for a greater piece: war.js sees to that).
//   want(null) the fight is over: at the next `cut` what is sounding is let go and the piece's ending is played,
//              a bar or two that comes home. Never a hard stop. Asked for again before the cut, it plays on.
//   stop()     a break: your own death. Everything goes in a tenth of a second.
//   lift(on)   the fight is nearly won or nearly lost: the piece's `lift` staves are laid over its body, from the
//              next bar line, and taken off at a bar line when it is no longer so.
//   hold(on)   a piece that has a slow part (`held`) begins with that in place of its opening and goes round it until
//              it is let go; then the body begins at once, on that frame, its first four bars lifted (Session 3650).
//   grow(n)    a piece whose fight has parts: a stave with `from: n` waits for part n, one with `till: n` is over after it. A piece begun
//              again is at part 1 (Session 4050: the giant).
//   room(at)   a very great blow lands in `at` seconds: the whole orchestra gives way before it, is all but gone as it falls, and comes
//              back after it, so that the blow is what is heard. `hush(on)`: the same, held for as long as it is on, though not so far.
//   pump(now)  every frame: the notes of the next LOOK seconds are handed to the orchestra.
//
// The recorded notes are asked for the first time a piece is wanted. A piece waits up to WAIT seconds for them and
// then begins on the coded instruments; once they have come, the next note is a recorded one.

import { PIECES, rowsOf } from './battle-scores.js';
import { stage, record, sound, release, sweep } from './orchestra.js';

const LOOK = 0.25, WAIT = 2.5, LEVEL = 0.62;
const ROOM = { low: 0.14, lead: 0.42, hold: 0.3, back: 0.4, hush: 0.3 };
let S = null, ctx = null, out = null, rec = null, big = null, top = null, way = null, part = 1, quiet = false;
const st = { id: null, part: null, t0: 0, at: 0, lap: 0, lift: false, hold: false, liftBars: null, next: null, ending: false, cutAt: -1, waitFrom: -1, started: 0 };

function begin(id, part, t0) {
  st.id = id; st.part = part; st.t0 = t0; st.at = 0; st.atL = 0; st.ending = false; st.cutAt = -1; st.liftBars = new Map();
  if (part !== 'body') st.lap = 0;
  if ((part === 'intro' || part === 'held') && top) top.gain.setTargetAtTime(LEVEL * (PIECES[id].gain || 1), Math.max(t0 - 0.05, ctx.currentTime), 0.03);   /* a spare piece is written quieter than a full one, and is brought nearer to it here */
}
const beat = (P) => 60 / P.bpm;
const opening = (id) => (st.hold && PIECES[id].held ? 'held' : 'intro');
function idle() { st.id = st.part = st.next = null; st.ending = false; st.cutAt = -1; st.waitFrom = -1; }

/* hand over the notes of `rows` that begin before `until` (a beat), from the cursor `key` */
function hand(P, rows, key, until, lifted) {
  const b = beat(P);
  for (; st[key] < rows.length && rows[st[key]][0] < until; st[key]++) {
    const [at, ins, midis, len, vel, o] = rows[st[key]], t = st.t0 + at * b;
    if (t < ctx.currentTime - 0.02) continue;                               /* the frame loop slept: what was missed is not played late */
    if (o && (o.lap && st.lap < o.lap || o.from > part || o.till < part)) continue;
    if (lifted) { const bar = Math.floor(at / P.bar + 1e-6); if (!st.liftBars.has(bar)) st.liftBars.set(bar, st.lift); if (!st.liftBars.get(bar)) continue; }
    if (st.cutAt >= 0 && t >= st.cutAt - 1e-4) continue;
    for (const m of midis) sound(S, ins, t, m, len * b * (ins === 'vn' || ins === 'vc' || ins === 'hn' || ins === 'tb' || ins === 'choir' || ins === 'cb' || ins === 'va' || ins === 'tr' || ins === 'tu' ? 0.97 : 1), vel / (midis.length > 2 ? 1.25 : 1), o || undefined);
  }
}

export const Battle = {
  /* the node the orchestra plays into (the music's bus), on the game's context. Nothing is made until a piece is wanted */
  join(c, dest) { ctx = c; out = dest; S = null; rec = null; big = null; top = null; way = null; part = 1; quiet = false; idle(); },
  grow(n) { part = n; },
  room(at) {
    if (!way || !st.id) return; const g = way.gain, t = ctx.currentTime, land = t + Math.max(0, at), from = Math.max(t, land - ROOM.lead);
    g.cancelScheduledValues(from); g.setTargetAtTime(ROOM.low, from, ROOM.lead / 3.5); g.setTargetAtTime(quiet ? ROOM.hush : 1, land + ROOM.hold, ROOM.back);
  },
  hush(on) { if (quiet === !!on) return; quiet = !!on; if (way) { way.gain.cancelScheduledValues(ctx.currentTime); way.gain.setTargetAtTime(quiet ? ROOM.hush : 1, ctx.currentTime, quiet ? 0.5 : 0.8); } },
  get busy() { return !!st.id || st.waitFrom >= 0; },
  /* what is playing, for a check that has no ears, and for the page that lists the music */
  state() { return { piece: st.id || st.next, part: st.id ? st.part : st.waitFrom >= 0 ? 'wait' : null, lap: st.lap, lift: st.lift, grown: part, way: way ? +way.gain.value.toFixed(3) : 1, ending: st.ending, recorded: !!(rec && rec.ready), failed: !!(rec && rec.failed), bytes: rec ? rec.bytes : 0 }; },
  lift(on) { st.lift = !!on; },
  hold(on) {
    on = !!on; if (on === st.hold) return; st.hold = on;
    if (!ctx || !S || !st.id || !PIECES[st.id].held) return;
    /* asked for while the piece is already on its way (another of them, before the last one's music was over): back to it at the next cut */
    if (on) { if (!st.ending && st.part !== 'held' && st.part !== 'end') { this.cut(ctx.currentTime, false); st.next = st.id; } return; }
    if (st.ending && st.next === st.id) { st.ending = false; st.cutAt = -1; st.next = null; }
    if (st.part !== 'held' || st.ending) return;
    const at = ctx.currentTime + 0.03; release(S, at, 0.25); begin(st.id, 'body', at); for (let i = 0; i < 4; i++) st.liftBars.set(i, true);
  },
  want(id) {
    if (!ctx) return;
    const now = ctx.currentTime;
    if (id && !PIECES[id]) id = null;
    if (id) {
      if (!S) { top = ctx.createGain(); top.gain.value = LEVEL; way = ctx.createGain(); way.gain.value = quiet ? ROOM.hush : 1; top.connect(way); way.connect(out); S = stage(ctx, top); }
      if (!rec) rec = record(ctx); if (PIECES[id].big && !big) big = record(ctx, 'big');
      if (!st.id) { if (st.waitFrom < 0) st.waitFrom = now; st.next = id; return; }
      if (st.id === id) { if (st.ending && st.next === id && st.part !== 'end') return; /* on its way back to its own slow part (`hold`) */ if (st.ending && st.part !== 'end') { st.ending = false; st.cutAt = -1; st.next = null; } else if (st.part === 'end') st.next = id; return; }
      st.next = id; if (st.part !== 'end') this.cut(now, false);
    } else {
      if (st.waitFrom >= 0 && !st.id) { idle(); return; }
      if (!st.id || st.part === 'end') { st.next = null; return; }
      st.next = null; if (!st.ending) this.cut(now, true);
    }
  },
  /* break off at the next `cut` of the part that is playing: for the ending, or for another piece */
  cut(now, ending) {
    const P = PIECES[st.id], b = beat(P), at = (now + 0.3 - st.t0) / b, c = Math.ceil(at / P.cut - 1e-6) * P.cut;
    st.cutAt = st.t0 + Math.min(c, P[st.part].beats) * b; st.ending = true; st.toEnd = ending;
  },
  stop() { if (!ctx || !S) { idle(); return; } release(S, ctx.currentTime, 0.1); idle(); },
  pump(now) {
    if (!ctx) return;
    if (st.waitFrom >= 0 && !st.id) {
      if (!((rec.ready || rec.failed) && (!PIECES[st.next].big || big.ready || big.failed) || now - st.waitFrom > (PIECES[st.next].big ? WAIT * 2 : WAIT))) return;
      st.waitFrom = -1; st.lap = 0; begin(st.next, opening(st.next), now + 0.08); st.next = null; st.started++;
    }
    if (!st.id) return;
    for (let guard = 0; guard < 4; guard++) {
      const P = PIECES[st.id], b = beat(P), part = P[st.part], until = (now + LOOK - st.t0) / b;
      hand(P, rowsOf(part), 'at', until, false);
      if (st.part === 'body') hand(P, rowsOf(P.lift), 'atL', until, true);
      /* the cut has come: what is sounding is let go, and the ending (or the next piece) begins on it */
      if (st.cutAt >= 0 && now + LOOK >= st.cutAt) {
        const at = st.cutAt; release(S, at, 0.35);
        if (st.next) { const n = st.next; st.next = null; st.lap = 0; begin(n, opening(n), at); } else if (st.toEnd) begin(st.id, 'end', at); else idle();
        continue;
      }
      if (until < part.beats) break;
      const t1 = st.t0 + part.beats * b;
      if (st.part === 'intro') begin(st.id, 'body', t1);
      else if (st.part === 'held') begin(st.id, 'held', t1);
      else if (st.part === 'body') { const lap = st.lap + 1; begin(st.id, 'body', t1); st.lap = lap; }
      else { const n = st.next; idle(); if (n) { st.next = n; st.waitFrom = now; } break; }
    }
    sweep(S);
  },
};
