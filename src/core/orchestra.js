// An orchestra for the battle music (core/battle.js; Session 3450). Michael, 23 Dec 2026: "Combat music needs to be
// elevated. It feels too frumpy/simple. Compared to the exploration music and the intro piano, it falls very flat."
// And of the first piano made in code (17 Dec): "tinny ... very clearly sounds like a fake piano / synth", where the
// recorded one he then chose "sounds a bit better". So this is made as that piano is: recorded notes of real players
// where there are any to be had, and an instrument worked out in code under each for until they have come.
//
// The recorded notes (sounds/orchestra/, 38 small files, 562 KB; CREDITS.md there says whose and on what terms: the
// VSCO 2 Community Edition, CC0) are a section of cellos and one of violins, each bowed long and bowed short, horns,
// trombones, three kettledrums, a bass drum and a drum roll. A note between two recorded ones is the nearer played a
// little faster or slower. They are asked for the first time a piece is wanted, never when the game loads, and a
// piece waits a moment for them (battle.js, WAIT) before it begins on the coded ones.
//
// What is made in code whatever has loaded: the voices (a choir is the one thing the set does not have: saws through
// the mouth's three resonances, kept under the real cellos so that it is a colour and never the sound), a harp (the
// game's own plucked string, audio.js), a bell (the gate's own partials) and the hall they all sit in.
//
// Nothing here knows the game's graph: `stage` takes the context and the node it is to play into, so that a page
// with no game in it, or an offline context, can render the same orchestra to a file (tools/music.mjs).

const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

/* The seats: where a section sits from left to right, how much of it the hall answers (the further back, the more),
   and its level in the mix. `div`: a held note is played by two desks, the second from the next recorded note, a few
   cents off and a moment late, on the other side of the seat: a section twice the size. Every level is a first guess
   set by the meter (tools/music.mjs), and nobody has heard them but him */
export const SEATS = {
  vn:    { pan: -0.5,  wet: 0.5,  level: 0.95, div: 0.22 },
  vns:   { pan: -0.45, wet: 0.42, level: 0.62 },
  vc:    { pan: 0.34,  wet: 0.42, level: 0.9, div: 0.18 },
  vcs:   { pan: 0.3,   wet: 0.34, level: 0.75 },
  hn:    { pan: -0.28, wet: 0.85, level: 1.0 },
  tb:    { pan: 0.2,   wet: 0.6,  level: 0.8 },
  tp:    { pan: 0.04,  wet: 0.6,  level: 0.85 },
  bd:    { pan: -0.12, wet: 0.5,  level: 0.95 },
  roll:  { pan: 0.04,  wet: 0.6,  level: 0.7 },
  choir: { pan: 0,     wet: 1.1,  level: 0.5 },
  harp:  { pan: -0.3,  wet: 0.5,  level: 0.8 },
  bell:  { pan: 0.3,   wet: 0.9,  level: 0.55 },
  /* the woodwinds, one player each, in a row behind the strings (Session 3494: the Deepwood's music, core/wood.js) */
  fl:    { pan: -0.16, wet: 0.7,  level: 0.9 },
  ob:    { pan: 0.1,   wet: 0.75, level: 0.8 },
  cl:    { pan: -0.04, wet: 0.65, level: 0.9 },
  bn:    { pan: 0.18,  wet: 0.6,  level: 0.9 },
  /* a town's players (Session 3523: Hearthwick's music, core/town-scores.js): one fiddle and a small drum */
  fid:   { pan: -0.22, wet: 0.45, level: 0.95 },
  tab:   { pan: 0.26,  wet: 0.35, level: 0.8 },
  /* the Gilded Coast's (Session 3733: core/coast-scores.js): a harpsichord, a squeezebox, and a concert harp that is a real one */
  hc:    { pan: 0.12,  wet: 0.4,  level: 0.7 },
  sq:    { pan: -0.06, wet: 0.22, level: 0.95 },
  hp:    { pan: -0.2,  wet: 0.75, level: 0.9 },
  /* the rest of a full orchestra (Session 3794): trumpets, a tuba, basses, violas, the cellos plucked, a snare, a great drum, cymbals */
  tr:    { pan: 0.12,  wet: 0.7,  level: 1, div: 0.16 },
  tu:    { pan: 0.26,  wet: 0.5,  level: 0.8 },
  cb:    { pan: 0.42,  wet: 0.36, level: 0.75 },
  va:    { pan: 0.12,  wet: 0.45, level: 0.85, div: 0.18 },
  cp:    { pan: 0.32,  wet: 0.4,  level: 0.85 },
  sn:    { pan: -0.2,  wet: 0.55, level: 0.5 },
  gd:    { pan: 0,     wet: 0.6,  level: 0.95 },
  cy:    { pan: -0.26, wet: 0.6,  level: 0.5 },
};
/* the recorded notes each section has, by MIDI number (a file is the section's name and the number; a short cello
   note has two takes, played turn about, so that a repeated note is never the same stroke twice) */
export const RECORDED = {
  from: '../../sounds/orchestra/',
  notes: { vc: [36, 43, 50, 57, 64], vn: [55, 62, 69, 76, 83], vcs: [36, 43, 50, 57, 64], vns: [59, 66, 72, 79], hn: [46, 50, 53, 57, 60], tb: [41, 46, 50, 53], tp: [41, 47, 50] },
  takes: { vcs: ['a', 'b'] }, tuned: { tp: { 41: 41.5, 47: 46.8, 50: 49.6 }, roll: 50 }, one: ['bd', 'roll'],
};
/* the woodwinds' recorded notes (fifteen, 256 KB; CREDITS.md): a set of their own, asked for only by music that has
   winds in it (`record(ctx, 'winds')`), so that a fight still fetches what it did */
export const WINDS = { fl: [60, 69, 76, 84], cl: [50, 58, 65, 74], bn: [41, 48, 55, 63], ob: [65, 70, 77] };
const isWind = (k) => k in WINDS;
/* a town's players (six files, 81 KB): a fiddle, one player, held, and a small drum struck, two takes. A set of
   their own again (`record(ctx, 'town')`), asked for only by a town's music */
export const TOWN = { fid: [55, 64, 72, 81] };
const TOWN_ONE = ['taba', 'tabb'];
/* the Gilded Coast's players (seventeen files, 284 KB; Session 3733): a harpsichord and a harp, plucked, and a button accordion,
   held. A set of their own (`record(ctx, 'coast')`), asked for only by that region's music. A reed is held by going round a
   piece of its note (`ROUND`: from how far in, and how long, in seconds, as tools/orchestra.py cut them), never by bowing it again */
export const COAST = { hc: [38, 46, 54, 62, 70, 78], sq: [47, 55, 62, 67, 72, 76], hp: [45, 55, 62, 69, 76] };
const ROUND = { 47: [0.81, 0.61034], 55: [1.48, 0.57812], 62: [0.485, 0.55206], 67: [0.665, 0.41553], 72: [0.542, 0.47872], 76: [0.79, 0.43853] };
/* a full orchestra's others (thirty-two files; Session 3794): a set of their own (`record(ctx, 'big')`), asked for only by music that says `big`.
   `hh` is the horn's top note: a horn asked for more than its first set reaches is played from it */
export const BIG = { tr: [60, 67, 70, 74, 77, 81], tu: [34, 39, 46], hh: [74], cb: [30, 34, 40, 45], va: [48, 55, 62, 69], cp: [36, 43, 50, 57, 64] };
const BIG_ONE = ['sna', 'snb', 'snc', 'snd', 'gda', 'gdb', 'gdc', 'crash', 'swell'], HIGH = 68, CREST = 4;
const BRASS = ['hn', 'tb', 'tr', 'tu'], isBrass = (k) => BRASS.includes(k);
export const HALL = { secs: 3.1, gap: 0.022, floor: 170, level: 0.5 };

/* the hall: a few early returns from its walls, then stereo noise under a fall whose top goes first; nothing under
   `floor` Hz is sent to it. Seeded, so it is the same hall every time */
function hallBuf(ctx) {
  const sr = ctx.sampleRate, n = Math.floor(sr * HALL.secs), g = Math.floor(sr * HALL.gap), buf = ctx.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c); let lp = 0, s = 4177 + c * 977; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = g; i < n; i++) { const x = (i - g) / (n - g); lp += (0.5 * (1 - x) ** 2 + 0.07) * (rnd() * 2 - 1 - lp); d[i] = lp * (0.7 * Math.exp(-7.5 * x) + 0.3 * Math.exp(-4 * x)) * Math.min(1, (i - g) / 300); }
    for (let k = 0; k < 7; k++) { const at = Math.floor(sr * (0.009 + rnd() * 0.07)), a = (0.5 - k * 0.05) * (rnd() < 0.5 ? -1 : 1); for (let i = 0; i < 24 && at + i < n; i++) d[at + i] += a * Math.sin(Math.PI * i / 24) ** 2 * 0.25; }
  }
  return buf;
}

/* A stage on a context, playing into `out`: the hall, and a way in for each seat. Made once for a context and kept */
const stages = new WeakMap(), halls = new WeakMap(), noises = new WeakMap();
/* the hall on a context, answering into `out`: its way in. The buffer is worked out once a context */
export function hallOn(ctx, out) {
  const hall = ctx.createConvolver(), back = ctx.createGain(), door = ctx.createBiquadFilter();
  let hb = halls.get(ctx); if (!hb) halls.set(ctx, hb = hallBuf(ctx));
  hall.buffer = hb; back.gain.value = HALL.level; door.type = 'highpass'; door.frequency.value = HALL.floor; door.Q.value = 0.5;
  door.connect(hall); hall.connect(back); back.connect(out);
  return door;
}
/* `key`: a stage of its own on the same context (the Deepwood's music has one a piece, so that one can give way to
   another: core/wood.js). `into`: the way in to a hall it shares with others, where it is not to have its own */
export function stage(ctx, out, key = 'battle', into = null) {
  let all = stages.get(ctx); if (!all) stages.set(ctx, all = new Map());
  let S = all.get(key); if (S) return S;
  const door = into || hallOn(ctx, out);
  S = { ctx, out, seat: {}, noise: null, plucks: new Map(), turn: 0, live: new Set() };
  for (const k of Object.keys(SEATS)) {
    const s = SEATS[k], g = ctx.createGain(), send = ctx.createGain(); g.gain.value = s.level; send.gain.value = s.wet;
    let into = out; if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = s.pan; p.connect(out); into = p; }
    g.connect(into); g.connect(send); send.connect(door);
    /* a desk to either side of the seat, for the second players of a held note */
    const side = (dx) => { if (!ctx.createStereoPanner) return g; const p = ctx.createStereoPanner(), gg = ctx.createGain(); gg.gain.value = s.level; p.pan.value = clamp(s.pan + dx, -1, 1); gg.connect(p); p.connect(out); gg.connect(send); return gg; };
    S.seat[k] = { in: g, left: s.div ? side(-s.div) : g, right: s.div ? side(s.div) : g };
  }
  let nb = noises.get(ctx); if (nb) { S.noise = nb; all.set(key, S); return S; }   /* one noise a context */
  const n = Math.floor(ctx.sampleRate * 2); noises.set(ctx, nb = ctx.createBuffer(1, n, ctx.sampleRate)); const d = nb.getChannelData(0); let s = 99; for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; }
  S.noise = nb;
  all.set(key, S);
  return S;
}

/* The recorded notes on a context: asked for once, all together. `ready` when every one has come; `failed` if one
   never does, and then the coded instruments play for good */
const sets = new WeakMap(), windSets = new WeakMap(), townSets = new WeakMap(), coastSets = new WeakMap(), bigSets = new WeakMap();
const setFor = (k) => (k in BIG ? bigSets : k in COAST ? coastSets : isWind(k) ? windSets : k in TOWN || k === 'tab' ? townSets : sets);
export function record(ctx, which = 'orchestra') {
  const map = which === 'winds' ? windSets : which === 'town' ? townSets : which === 'coast' ? coastSets : which === 'big' ? bigSets : sets;
  let T = map.get(ctx); if (T) return T;
  map.set(ctx, T = { ready: false, failed: false, bufs: new Map(), bytes: 0 });
  const names = [];
  if (which === 'winds') { for (const [k, list] of Object.entries(WINDS)) for (const m of list) names.push(k + m); }
  else if (which === 'coast') { for (const [k, list] of Object.entries(COAST)) for (const m of list) names.push(k + m); }
  else if (which === 'big') { for (const [k, list] of Object.entries(BIG)) for (const m of list) names.push(k + m); names.push(...BIG_ONE); }
  else if (which === 'town') { for (const [k, list] of Object.entries(TOWN)) for (const m of list) names.push(k + m); names.push(...TOWN_ONE); }
  else { for (const [k, list] of Object.entries(RECORDED.notes)) for (const m of list) for (const t of RECORDED.takes[k] || ['']) names.push(k + m + t);
  names.push(...RECORDED.one); }
  T.done = Promise.all(names.map(async (name) => {
    const r = await fetch(new URL(RECORDED.from + name + '.mp3', import.meta.url)); if (!r.ok) throw new Error(name + ' ' + r.status);
    const raw = await r.arrayBuffer(); T.bytes += raw.byteLength;
    const buf = await ctx.decodeAudioData(raw), d = buf.getChannelData(0);
    /* where the note itself begins: an mp3 has a moment of nothing before it, and not the same moment in every browser */
    let peak = 0; for (let i = 0; i < d.length; i += 4) { const a = Math.abs(d[i]); if (a > peak) peak = a; }
    let on = 0; while (on < d.length && Math.abs(d[on]) < peak * 0.02) on++;
    T.bufs.set(name, { buf, skip: Math.max(0, on / buf.sampleRate - 0.004) });
  })).then(() => { T.ready = true; }, (e) => { T.failed = true; T.why = String(e); });
  return T;
}
export const recorded = (ctx) => !!sets.get(ctx)?.ready;
const listOf = (k) => RECORDED.notes[k] || WINDS[k] || TOWN[k] || COAST[k] || BIG[k];
function take(S, k, midi) {
  if (k === 'hn' && midi >= HIGH && bigSets.get(S.ctx)?.ready) k = 'hh';
  const T = setFor(k).get(S.ctx); if (!T || !T.ready) return null;
  const list = listOf(k), tuned = RECORDED.tuned[k]; let near = list[0];
  for (const m of list) if (Math.abs((tuned ? tuned[m] : m) - midi) < Math.abs((tuned ? tuned[near] : near) - midi)) near = m;
  const takes = RECORDED.takes[k], e = T.bufs.get(k + near + (takes ? takes[S.turn++ % takes.length] : ''));
  return e ? { ...e, rate: 2 ** ((midi - (tuned ? tuned[near] : near)) / 12), near } : null;
}
function other(S, k, midi, not) {
  const T = setFor(k).get(S.ctx), list = listOf(k); let near = null;
  for (const m of list) if (m !== not && Math.abs(m - midi) <= 7 && (near === null || Math.abs(m - midi) < Math.abs(near - midi))) near = m;
  const e = near === null ? null : T.bufs.get(k + near); return e ? { ...e, rate: 2 ** ((midi - near) / 12) } : null;
}

/* A note that is sounding: its last gain, so that whoever conducts can let it go early (`release`), and when it ends */
function note(S, seat, t, end) {
  const g = S.ctx.createGain(); g.connect(seat);
  const n = { g, end, srcs: [] }; S.live.add(n);
  return n;
}
export function release(S, at, secs = 0.3) {
  for (const n of S.live) {
    if (n.end <= at) { if (n.end < S.ctx.currentTime - 1) S.live.delete(n); continue; }
    n.g.gain.setValueAtTime(1, at); n.g.gain.linearRampToValueAtTime(0, at + secs); n.end = at + secs;
    for (const s of n.srcs) { try { s.stop(at + secs + 0.05); } catch (e) { /* already stopped */ } }
  }
}
export function sweep(S) { const now = S.ctx.currentTime; for (const n of S.live) if (n.end < now - 0.5) { S.live.delete(n); try { n.g.disconnect(); } catch (e) { /* gone */ } } }

function play(S, into, e, t, gain, offset = 0, rateMul = 1) {
  const src = S.ctx.createBufferSource(), g = S.ctx.createGain();
  src.buffer = e.buf; src.playbackRate.value = e.rate * rateMul; g.gain.value = gain; src.connect(g); g.connect(into);
  src.start(t, e.skip + offset);
  return { src, g, len: (e.buf.duration - e.skip - offset) / (e.rate * rateMul) };
}

/* ── held notes: the bowed strings and the brass ──
   A recorded note is four seconds long. A longer one is bowed again before the first has gone, the two crossed over
   BOW seconds, which is what a section does. `vel`, 0 to 1, is how hard: a soft note is quieter and duller. `a`
   and `r` are the seconds it takes to speak and to stop */
const BOW = 0.4;
function held(S, k, t, midi, dur, vel, o = {}) {
  const ctx = S.ctx, seat = S.seat[k], a = o.a ?? (k === 'tr' ? 0.045 : isBrass(k) ? 0.07 : k === 'fid' ? 0.045 : isWind(k) ? 0.09 : 0.11), r = o.r ?? (k === 'fid' ? 0.16 : 0.28), end = t + dur + r;
  const n = note(S, seat.in, t, end), e = take(S, k, midi);
  if (!e) { codedHeld(S, k, n, t, midi, dur, vel, a, r); return n; }
  const tone = ctx.createBiquadFilter(), env = ctx.createGain(), brass = isBrass(k);
  tone.type = 'lowpass'; tone.Q.value = 0.4; tone.frequency.value = clamp((brass ? 1100 : 2200) * 2 ** (vel * (brass ? 3.3 : 3)), 500, 16000);
  /* brass opens as it is blown: the filter comes up with the note */
  if (brass) { tone.frequency.setValueAtTime(tone.frequency.value * 0.45, t); tone.frequency.linearRampToValueAtTime(tone.frequency.value, t + a * 2.2); }
  env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(vel ** 1.3, t + a);
  if (o.swell) { env.gain.linearRampToValueAtTime(vel ** 1.3 * o.swell, t + dur); } else env.gain.setValueAtTime(vel ** 1.3, t + dur);
  env.gain.linearRampToValueAtTime(0, end);
  tone.connect(env); env.connect(n.g);
  const desks = [[e, tone, 1, 0, 1]];
  if (SEATS[k].div && !o.solo) {
    const e2 = other(S, k, midi, e.near);
    if (e2) { const t2 = ctx.createBiquadFilter(), env2 = ctx.createGain(), g2 = ctx.createGain(); t2.type = 'lowpass'; t2.Q.value = 0.4; t2.frequency.value = tone.frequency.value; g2.connect(seat.right);
      env2.gain.setValueAtTime(0, t); env2.gain.linearRampToValueAtTime(vel ** 1.3, t + a + 0.03); env2.gain.setValueAtTime(vel ** 1.3 * (o.swell || 1), t + dur); env2.gain.linearRampToValueAtTime(0, end);
      t2.connect(env2); env2.connect(g2); const n2 = { g: g2, end, srcs: n.srcs }; S.live.add(n2);
      n.g.disconnect(); n.g.connect(seat.left); desks[0][2] = 0.75; desks.push([e2, t2, 0.75, 0.017, 2 ** (5 / 1200)]); }
  }
  for (const [ee, into, gain, late, det] of desks) {
    let at = t + late, off = 0;
    for (let guard = 0; at < end && guard < 40; guard++) {
      const p = play(S, into, ee, at, 0, off, det), stop = Math.min(end + 0.05, at + p.len);
      /* cross in over BOW (at once for the first bow: the envelope shapes that), and out over BOW before the note runs out */
      const fin = at + p.len - 0.42 - BOW;
      p.g.gain.setValueAtTime(guard ? 0 : gain, at); if (guard) p.g.gain.linearRampToValueAtTime(gain, at + BOW);
      if (fin + BOW < end) { p.g.gain.setValueAtTime(gain, Math.max(at + BOW, fin)); p.g.gain.linearRampToValueAtTime(0, Math.max(at + BOW, fin) + BOW); }
      p.src.stop(stop); n.srcs.push(p.src);
      if (fin + BOW >= end) break;
      at = Math.max(at + BOW, fin); off = 0.3;
    }
  }
  return n;
}
/* the coded section, for until the recorded one has come: six saws a little apart under a filter, with the slow
   unevenness a section has; brass is three, and its filter opens with the note */
function codedHeld(S, k, n, t, midi, dur, vel, a, r) {
  if (isWind(k)) return codedWind(S, k, n, t, midi, dur, vel, a, r);
  const ctx = S.ctx, brass = isBrass(k), f = mtof(midi), lp = ctx.createBiquadFilter(), env = ctx.createGain(), end = t + dur + r;
  lp.type = 'lowpass'; lp.Q.value = brass ? 1.2 : 0.6; const cut = clamp(f * (brass ? 3.5 : 5) * (0.5 + vel), 300, 6000);
  lp.frequency.setValueAtTime(brass ? cut * 0.4 : cut, t); if (brass) lp.frequency.linearRampToValueAtTime(cut, t + 0.14);
  const lvl = vel ** 1.3 * (brass ? 0.16 : 0.1); env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(lvl, t + a * 1.3); env.gain.setValueAtTime(lvl, t + dur); env.gain.linearRampToValueAtTime(0, end);
  lp.connect(env); env.connect(n.g);
  for (const det of brass ? [-6, 0, 7] : k === 'fid' ? [-3, 4] : [-17, -9, -3, 4, 10, 16]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; o.connect(lp); o.start(t); o.stop(end + 0.05); n.srcs.push(o); }
  const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.2; lg.gain.value = f * 0.004; l.connect(lg); for (const s of n.srcs) lg.connect(s.frequency); l.start(t + 0.2); l.stop(end + 0.05); n.srcs.push(l);
}

/* a wind made in code, for until the recorded one has come: a pipe's few partials (a reed's are the odd ones, and an
   oboe's are many), a little breath, and a vibrato that arrives late */
const PIPE = { fl: [1, 0.3, 0.1, 0.04], cl: [1, 0.04, 0.42, 0.03, 0.16], bn: [1, 0.5, 0.42, 0.2, 0.14, 0.06], ob: [0.7, 1, 0.75, 0.5, 0.3, 0.14] };
function codedWind(S, k, n, t, midi, dur, vel, a, r) {
  const ctx = S.ctx, f = mtof(midi), env = ctx.createGain(), end = t + dur + r, lvl = vel ** 1.3 * 0.11;
  env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(lvl, t + a * 1.2); env.gain.setValueAtTime(lvl, t + dur); env.gain.linearRampToValueAtTime(0, end); env.connect(n.g);
  const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 5; vg.gain.setValueAtTime(0, t + 0.2); vg.gain.linearRampToValueAtTime(f * 0.004, t + 0.7); vib.connect(vg); vib.start(t); vib.stop(end + 0.05); n.srcs.push(vib);
  PIPE[k].forEach((g, i) => { if (f * (i + 1) > 9000) return; const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = f * (i + 1); og.gain.value = g / (1 + i * (1 - vel)); vg.connect(o.frequency); o.connect(og); og.connect(env); o.start(t); o.stop(end + 0.05); n.srcs.push(o); });
  n.srcs.push(hiss(S, env, t, dur + r, 'bandpass', clamp(f * 2.5, 600, 5000), 1.2, lvl * (k === 'fl' ? 0.5 : 0.15)));
}

/* ── short notes: the bow thrown at the string ── */
function short(S, k, t, midi, dur, vel) {
  const ctx = S.ctx, e = take(S, k, midi), len = Math.max(0.12, Math.min(dur * 1.5 + 0.12, 0.9)), n = note(S, S.seat[k].in, t, t + len + 0.1);
  if (e) {
    const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.Q.value = 0.4; tone.frequency.value = clamp(2500 * 2 ** (vel * 3), 800, 16000); tone.connect(n.g);
    const p = play(S, tone, e, t, vel ** 1.4); p.g.gain.setValueAtTime(vel ** 1.4, t + len * 0.55); p.g.gain.linearRampToValueAtTime(0, t + len); p.src.stop(t + len + 0.05); n.srcs.push(p.src);
    return n;
  }
  const f = mtof(midi), lp = ctx.createBiquadFilter(), env = ctx.createGain(); lp.type = 'lowpass'; lp.Q.value = 0.8;
  lp.frequency.setValueAtTime(clamp(f * 8, 500, 7000), t); lp.frequency.exponentialRampToValueAtTime(clamp(f * 2.5, 300, 3000), t + 0.18);
  env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(vel ** 1.4 * 0.14, t + 0.012); env.gain.setTargetAtTime(0, t + 0.03, Math.min(0.11, len / 4));
  lp.connect(env); env.connect(n.g);
  for (const det of [-11, -3, 5, 12]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + len + 0.05); n.srcs.push(o); }
  return n;
}

/* ── drums ── a kettledrum struck (tuned: `midi` is its note), the bass drum, and a roll that swells over `dur` */
function hiss(S, into, t, dur, type, f, q, level) {
  const ctx = S.ctx, src = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = S.noise; src.loop = true; flt.type = type; flt.frequency.value = f; flt.Q.value = q;
  g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); src.connect(flt); flt.connect(g); g.connect(into);
  src.start(t, (t * 7.31) % 1.5); src.stop(t + dur + 0.02); return src;
}
function thud(S, into, t, f0, f1, dur, level) {
  const ctx = S.ctx, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.6);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(into); o.start(t); o.stop(t + dur + 0.02); return o;
}
function drum(S, k, t, midi, dur, vel) {
  const ctx = S.ctx, ring = k === 'bd' ? 1.5 : 2.1, n = note(S, S.seat[k].in, t, t + ring), T = sets.get(ctx);
  const e = k === 'bd' ? (T && T.ready ? { ...T.bufs.get('bd'), rate: 1 } : null) : take(S, 'tp', midi);
  if (e) {
    const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.Q.value = 0.4; tone.frequency.value = clamp(700 * 2 ** (vel * 4), 500, 14000); tone.connect(n.g);
    const p = play(S, tone, e, t, vel ** 1.5); p.g.gain.setValueAtTime(vel ** 1.5, t + ring * 0.5); p.g.gain.linearRampToValueAtTime(0, t + ring); p.src.stop(t + ring + 0.05); n.srcs.push(p.src);
    return n;
  }
  const lv = vel ** 1.5;
  if (k === 'bd') n.srcs.push(thud(S, n.g, t, 95, 42, 0.9, lv * 0.9), hiss(S, n.g, t, 0.25, 'lowpass', 500, 0.5, lv * 0.5));
  else { const f = mtof(midi); n.srcs.push(thud(S, n.g, t, f * 1.12, f, 1.3, lv * 0.6), thud(S, n.g, t, f * 1.6, f * 1.5, 0.7, lv * 0.25), thud(S, n.g, t, f * 2.05, f * 1.99, 0.4, lv * 0.12), hiss(S, n.g, t, 0.07, 'bandpass', 1800, 0.7, lv * 0.35)); }
  return n;
}
/* a small drum, struck with a stick: two recorded takes turn about, or a skin's short thump and a tap made in code */
function tabor(S, t, vel) {
  const ctx = S.ctx, n = note(S, S.seat.tab.in, t, t + 0.9), T = townSets.get(ctx), lv = vel ** 1.5;
  if (T && T.ready) { const e = { ...T.bufs.get(TOWN_ONE[S.turn++ % 2]), rate: 1 }, p = play(S, n.g, e, t, lv); p.g.gain.setValueAtTime(lv, t + 0.5); p.g.gain.linearRampToValueAtTime(0, t + 0.85); p.src.stop(t + 0.9); n.srcs.push(p.src); return n; }
  n.srcs.push(thud(S, n.g, t, 170, 95, 0.22, lv * 0.5), hiss(S, n.g, t, 0.05, 'bandpass', 1400, 0.7, lv * 0.3));
  return n;
}
function roll(S, t, midi, dur, vel) {
  const ctx = S.ctx, n = note(S, S.seat.roll.in, t, t + dur + 0.5), T = sets.get(ctx), env = ctx.createGain(); env.connect(n.g);
  env.gain.setValueAtTime(vel * 0.12, t); env.gain.linearRampToValueAtTime(vel, t + dur); env.gain.linearRampToValueAtTime(0, t + dur + 0.45);
  if (T && T.ready) {
    const e = { ...T.bufs.get('roll'), rate: 2 ** ((midi - RECORDED.tuned.roll) / 12) };
    for (let at = t, i = 0; at < t + dur + 0.45 && i < 6; i++) { const p = play(S, env, e, at, 1, i ? 0.5 : 0.2); p.g.gain.setValueAtTime(i ? 0 : 1, at); if (i) p.g.gain.linearRampToValueAtTime(1, at + 0.4); const fin = at + p.len - 1; p.g.gain.setValueAtTime(1, fin); p.g.gain.linearRampToValueAtTime(0, fin + 0.5); p.src.stop(Math.min(t + dur + 0.6, at + p.len)); n.srcs.push(p.src); at = fin; }
    return n;
  }
  const f = mtof(midi); for (let at = t, i = 0; at < t + dur; at += 0.062, i++) n.srcs.push(thud(S, env, at, f * 1.1, f, 0.3, i % 2 ? 0.5 : 0.6));
  return n;
}

/* ── the snare, the great drum and the cymbals (Session 3794) ── recorded; until they have come, a made thump and a made hiss. A soft stroke of the
   snare is a soft one's recording. The cymbals' `swell` is laid so that it is at its loudest as its beats run out */
function struck(S, k, t, dur, vel) {
  const ctx = S.ctx, T = bigSets.get(ctx), soft = vel < 0.45, name = k === 'sn' ? (soft ? 'sncd' : 'snab') : 'gdab', id = k === 'cy' ? 'crash' : k === 'gd' && soft ? 'gdc' : k + name[2 + (S.turn++ % 2)], lv = vel ** 1.4, n = note(S, S.seat[k].in, t, t + (k === 'cy' ? 3.6 : k === 'gd' ? 1.4 : 0.5));
  if (T && T.ready) {
    const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.Q.value = 0.4; tone.frequency.value = clamp(1400 * 2 ** (vel * 3.6), 900, 16000); tone.connect(n.g);
    const p = play(S, tone, { ...T.bufs.get(id), rate: 1 }, t, lv); n.srcs.push(p.src); return n;
  }
  if (k === 'gd') n.srcs.push(thud(S, n.g, t, 80, 46, 0.8, lv * 0.8)); else n.srcs.push(hiss(S, n.g, t, k === 'cy' ? 2.2 : 0.16, 'bandpass', k === 'cy' ? 6500 : 2400, 0.5, lv * (k === 'cy' ? 0.2 : 0.4)));
  return n;
}
function swell(S, t, dur, vel) {
  const T = bigSets.get(S.ctx), n = note(S, S.seat.cy.in, t, t + dur + 1.5); if (!T || !T.ready) return n;
  const e = T.bufs.get('swell'), from = Math.max(0, CREST - dur), late = Math.max(0, dur - CREST), p = play(S, n.g, { ...e, skip: 0, rate: 1 }, t + late, 0, from), lv = vel ** 1.3;
  p.g.gain.setValueAtTime(0, t + late); p.g.gain.linearRampToValueAtTime(lv, t + late + Math.min(0.5, dur * 0.3)); n.srcs.push(p.src); return n;
}
/* the cellos plucked: let ring for as long as the string does */
function pizz(S, t, midi, vel) {
  const e = take(S, 'cp', midi); if (!e) return harp(S, t, midi, 1, vel); const n = note(S, S.seat.cp.in, t, t + 1.5), p = play(S, n.g, e, t, vel ** 1.3 * 0.8); n.srcs.push(p.src); return n;
}

/* ── voices ── a choir, made: for each note three saws and one an octave up, bent a little by a slow unevenness, sung
   through the three resonances of a mouth held open ("ah", and darker low down). It speaks slowly and stops slowly */
const MOUTH = [[620, 5, 1], [1080, 7, 0.5], [2550, 9, 0.16]];
function choir(S, t, midi, dur, vel) {
  const ctx = S.ctx, f = mtof(midi), a = 0.38, r = 0.6, end = t + dur + r, n = note(S, S.seat.choir.in, t, end), env = ctx.createGain(), pre = ctx.createGain();
  const lvl = vel ** 1.2 * 0.2; env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(lvl, t + a); env.gain.setValueAtTime(lvl, t + dur); env.gain.linearRampToValueAtTime(0, end); env.connect(n.g);
  const low = midi < 58 ? 0.86 : 1;
  for (const [hz, q, g] of MOUTH) { const b = ctx.createBiquadFilter(), bg = ctx.createGain(); b.type = 'bandpass'; b.frequency.value = hz * low; b.Q.value = q; bg.gain.value = g; pre.connect(b); b.connect(bg); bg.connect(env); }
  const body = ctx.createBiquadFilter(), bodyG = ctx.createGain(); body.type = 'lowpass'; body.frequency.value = Math.min(900, f * 2.2); bodyG.gain.value = 0.3; pre.connect(body); body.connect(bodyG); bodyG.connect(env);
  const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 4.6 + (midi % 5) * 0.17; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.0045, t + 0.8); vib.connect(vg); vib.start(t); vib.stop(end + 0.05); n.srcs.push(vib);
  for (const [mul, det, g] of [[1, -13, 0.3], [1, 2, 0.34], [1, 14, 0.3], [2, -6, 0.06]]) { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f * mul; o.detune.value = det; og.gain.value = g; vg.connect(o.frequency); o.connect(og); og.connect(pre); o.start(t); o.stop(end + 0.05); n.srcs.push(o); }
  n.srcs.push(hiss(S, env, t, dur + r, 'bandpass', 2200, 0.8, lvl * 0.02));
  return n;
}

/* ── the harp ── the game's own plucked string (audio.js, pluckBuf), worked out once a pitch and kept */
function pluckBuf(S, midi) {
  let e = S.plucks.get(midi); if (e) return e;
  const ctx = S.ctx, sr = ctx.sampleRate, f = mtof(midi), P = Math.max(2, Math.round(sr / f + 0.5)), secs = midi < 55 ? 2.6 : midi < 72 ? 2.1 : 1.6, n = Math.floor(sr * secs);
  const buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0), line = new Float32Array(P), soft = clamp(0.15 + (midi - 36) / 80, 0.15, 0.8);
  let lp = 0, mean = 0, peak = 0, s = 31 + midi * 7919; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < P; i++) { lp += soft * (rnd() * 2 - 1 - lp); line[i] = lp; mean += lp / P; }
  for (let i = 0; i < P; i++) line[i] -= mean;
  const damp = Math.exp(-6.2 / (f * secs));
  for (let i = 0, k = 0; i < n; i++) { const nx = k + 1 === P ? 0 : k + 1, y = line[k]; d[i] = y; if (Math.abs(y) > peak) peak = Math.abs(y); line[k] = damp * 0.5 * (y + line[nx]); k = nx; }
  const fade = Math.floor(sr * 0.25), g = 0.9 / (peak || 1); for (let i = 0; i < n; i++) d[i] *= g * (i > n - fade ? (n - i) / fade : 1);
  S.plucks.set(midi, e = { buf, skip: 0, rate: (f * (P - 0.5)) / sr });
  return e;
}
function harp(S, t, midi, dur, vel) {
  const n = note(S, S.seat.harp.in, t, t + 2.7), p = play(S, n.g, pluckBuf(S, midi), t, vel ** 1.3 * 0.42); n.srcs.push(p.src); return n;
}
/* ── the Gilded Coast's three ── recorded, or not themselves at all: until their notes have come, or if they never do, the two that
   are plucked are the harp above, and the squeezebox's line is an oboe's */
function plucked(S, k, t, midi, dur, vel) {
  const e = take(S, k, midi); if (!e) return harp(S, t, midi, dur, vel);
  /* a harpsichord's damper falls as the key comes up; a harp's string is left to ring. A quill plucks as hard however the key is struck, so there `vel` is only how near it is */
  const quill = k === 'hc', whole = (e.buf.duration - e.skip) / e.rate, len = Math.min(whole, quill ? Math.max(0.12, dur) + 0.16 : 3.6), n = note(S, S.seat[k].in, t, t + len), p = play(S, n.g, e, t, vel ** 1.3 * 0.6);
  if (len < whole) { p.g.gain.setValueAtTime(vel ** 1.3 * 0.6, t + len - 0.15); p.g.gain.linearRampToValueAtTime(0, t + len); } p.src.stop(t + len + 0.02); n.srcs.push(p.src); return n;
}
function reed(S, t, midi, dur, vel, o = {}) {
  const e = take(S, 'sq', midi); if (!e) return held(S, 'ob', t, Math.max(58, midi), dur, vel, o);
  const ctx = S.ctx, a = o.a ?? 0.035, r = o.r ?? 0.09, end = t + dur + r, n = note(S, S.seat.sq.in, t, end), R = ROUND[e.near], v = vel ** 1.3, p = play(S, n.g, e, t, 0), g = p.g.gain;
  p.src.loop = true; p.src.loopStart = e.skip + R[0] + 0.1; p.src.loopEnd = p.src.loopStart + R[1];
  /* the bellows: a note leans a little as it begins and gives a little before it ends */
  g.setValueAtTime(0, t); g.linearRampToValueAtTime(v, t + a); g.linearRampToValueAtTime(v * 0.82, t + Math.max(a + 0.01, dur * 0.5)); g.linearRampToValueAtTime(v * (o.swell || 0.9), t + Math.max(a + 0.02, dur)); g.linearRampToValueAtTime(0, end);
  p.src.stop(end + 0.03); n.srcs.push(p.src); return n;
}
/* ── a bell ── the gate's own (audio.js, GATE_BELL): a bar's partials and a bell's, mixed */
const BELL = [1, 2.76, 0.5, 5.4, 1.19];
function bell(S, t, midi, dur, vel) {
  const ctx = S.ctx, ring = Math.max(3, dur + 2), n = note(S, S.seat.bell.in, t, t + ring), f = mtof(midi);
  BELL.forEach((r, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), d = ring / (1 + i * 0.4), lv = vel * 0.16 / (1 + i * 0.6);
    o.frequency.value = f * r; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv, t + 0.004); g.gain.setTargetAtTime(0, t + 0.004, d / 5); o.connect(g); g.connect(n.g); o.start(t); o.stop(t + d + 0.05); n.srcs.push(o); });
  return n;
}

/* One note of one instrument, at `t` for `dur` seconds, `vel` hard (0 to 1). o: { a, r, swell, solo } for a held one.
   The instruments: vn vc hn tb (held), vns vcs (short), tp bd (struck), roll, choir, harp, bell */
export function sound(S, ins, t, midi, dur, vel, o) {
  switch (ins) {
    case 'vn': case 'vc': case 'hn': case 'tb': case 'fl': case 'cl': case 'bn': case 'ob': case 'fid': case 'tr': case 'tu': case 'cb': case 'va': return held(S, ins, t, midi, dur, vel, o);
    case 'tab': return tabor(S, t, vel);
    case 'vns': case 'vcs': return short(S, ins, t, midi, dur, vel);
    case 'tp': case 'bd': return drum(S, ins, t, midi, dur, vel);
    case 'roll': return roll(S, t, midi, dur, vel);
    case 'choir': return choir(S, t, midi, dur, vel);
    case 'hc': case 'hp': return plucked(S, ins, t, midi, dur, vel);
    case 'cp': return pizz(S, t, midi, vel);
    case 'sn': case 'gd': case 'cy': return struck(S, ins, t, dur, vel);
    case 'cw': return swell(S, t, dur, vel);
    case 'sq': return reed(S, t, midi, dur, vel, o);
    case 'harp': return harp(S, t, midi, dur, vel);
    case 'bell': return bell(S, t, midi, dur, vel);
    default: return null;
  }
}
export const INSTRUMENTS = ['vn', 'vc', 'hn', 'tb', 'vns', 'vcs', 'tp', 'bd', 'roll', 'choir', 'harp', 'bell', 'fl', 'cl', 'bn', 'ob', 'fid', 'tab', 'hc', 'sq', 'hp', 'tr', 'tu', 'cb', 'va', 'cp', 'sn', 'gd', 'cy', 'cw'];
