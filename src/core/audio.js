// Every sound in the game, synthesised at run time with the WebAudio API: no samples, no fetch, no dependencies.
//
//   voice ──► bus (sfx | music | ambience) ──► master ──► compressor ──► speakers
//      └────► the bus's send ──► one shared convolver (a generated 2.2 s hall) ──┘
// In a room (ROOM, below) the beds of the open air pass a wall on their way to the ambience bus, and the effects
// bus feeds a second, short convolver besides: the room's own answer. Under rock (UNDER, below) the same wall closes
// further, a third convolver answers in an echo sized to the place, and the place's own bed comes up.
//
// A voice is one sounding thing (a footfall, a harp note, a bird's call): a gain node, the sources that feed it and
// the time it ends. At most MAX_VOICES sound at once; the one nearest its end is faded out to make room.
// Sound effects are recipes over three primitives (tone, hiss, pluck). Ambience is nine looped beds with random
// events on top; music is six generative moods. Events and music are scheduled from update(dt) on the audio clock.
// A seventh mood is not made as it goes: the glass's is a written piece, on a piano (piano.js) from its rows
// (scores.js), in a longer room of its own (GLASS, below).

import { strike, vault, warm, record, recorded } from './piano.js';
import { lifeSounds } from './lifesounds.js';
import { rideSounds } from './ridesounds.js';
import { shipSounds, buildHull, toneHull } from './shipsounds.js';   /* (Session 3698) */
import { vaultSounds, buildTide, toneTide, buildHum, buildGateHum } from './vaultsounds.js';   /* the Vault of the Tide (Session 3619) */
import { SCORES } from './scores.js';
import { Battle } from './battle.js';   /* the battle music: five written pieces on an orchestra (Session 3450) */
import { PIECE_KEYS } from './battle-scores.js';
import { Wood } from './wood.js';   /* the Deepwood's music: three written pieces, by where you stand in it (Session 3494) */
import { buildRoof } from './roofrain.js';   /* rain on a roof (Session 3519) */
import { guardSounds } from './guardsounds.js';   /* the Gilded Coast's guard changing (Session 3737) */
import { ironSounds, buildIron } from './ironsounds.js';   /* Ironhaven at work (Session 3568) */
import { deadSounds } from './deadsounds.js';   /* the shield soldier and the one that rises (Session 3643) */
import { emberSounds, buildEmbers, buildShutwind } from './embersounds.js';   /* the Crypt of Embers (Session 3618) */
import { furnaceSounds, buildFurnace } from './furnacesounds.js';   /* inside the Furnace House (Session 3584) */
import { Chatter, tableSounds } from './chatter.js';   /* the voices of whoever is about (Session 3621) */
import { buildGale } from './gale.js';   /* the wind in the Old Gate's hall (Session 3490) */

const MAX_VOICES = 24;
const LOOKAHEAD = 0.2;                                   // seconds of music scheduled ahead of the audio clock
const MAX_DIST = 90;                                     // metres: a positioned sound further off is not played
const TRIM = { sfx: 0.9, music: 0.85, ambience: 0.7 };   // a bus's gain when its volume setting is 1
const BUS_KEYS = ['sfx', 'music', 'ambience'];
const AMB_KEYS = ['wind', 'birds', 'river', 'night', 'cave', 'rock', 'tomb', 'fire', 'falls', 'camp', 'gate', 'rain', 'lift'];

let talk = null;   /* the voices' own way out (core/chatter.js) */
let yields = null, dipT = 0, dipK = 0;   /* the way out of the music and the air, and until when it is held under, and how far (Sound.dip) */
let ducked = 0;   /* how far the open air's beds are held under (Sound.duck) */
let ctx = null, master = null, reverb = null, NOISE = null, whistleWave = null, failed = false, warned = false;
const bus = {}, cache = {}, voices = [], lastPlay = {};
const vol = { master: 0.8, sfx: 0.9, music: 0.7, ambience: 0.8 };
const ear = { x: 0, y: 0, z: 0, yaw: 0 };
const ambWant = { wind: 0, birds: 0, river: 0, night: 0, cave: 0, rock: 0, tomb: 0, fire: 0, falls: 0, camp: 0, gate: 0, rain: 0, lift: 0 };
let moodWant = 'none';
let demo = null;   /* the listening page (index.html?music) has asked for a piece: the game's own asking is not heard until it lets go */
/* The hour, for the music (Session 3246; the list he passed on 15 Dec: "then music by the hour"): how much of each
   part of the day there is in it, 0 to 1. `night` is the sky's own, as the crickets and the birds have it, so the
   three agree. `dawn` is first light until the day is up. `eve` is the inn's hours in the village and `late` its
   sleeping ones. The open air's music reads night and dawn, the village's eve and late (tickVale, tickVillage).
   The hours themselves are first guesses */
const HOUR = { h: 12, night: 0, dawn: 0, eve: 0, late: 0 };
function setHour(h, night) {
  const up = (a, b) => clamp((h - a) / (b - a), 0, 1);
  HOUR.h = h; HOUR.night = clamp(night, 0, 1);
  HOUR.dawn = up(4.75, 5.75) * (1 - up(7.5, 9));
  HOUR.eve = up(16.5, 17.5) * (1 - up(21.5, 22.5));
  HOUR.late = h >= 12 ? up(21.5, 22.5) : 1 - up(4.5, 5.5);
}
// a check's ear: while set, the four instruments of the title, the vale and the village tell it their notes and sound nothing (Sound.audition)
let tap = null;
/* A room (Session 3237; his note of 14 Dec on the inn: "sound effects should be different indoors"). What belongs to
   the open air (OUTSIDE) reaches you through the wall: `level` of it, and little above `tone` Hz, so that the crickets
   and the birds stay outside while the wind's body, the river and an owl come through. The room's door swings in when
   you are near it, and while it stands open more comes in by the doorway, the crickets with it. And the room answers
   what sounds in it: `wet` of every effect, in an echo `secs` long. Every number here is a first guess */
const ROOM = { shut: { level: 0.3, tone: 700 }, open: { level: 0.65, tone: 3600 }, wet: 3.5, secs: 0.5 };
const OUTSIDE = ['wind', 'birds', 'river', 'night', 'falls', 'camp', 'gate', 'rain', 'lift'];
/* Under rock (Session 3404; the helper who built the cave behind the scarp fall wrote "no sound inside"). One rule, which
   a place opts into by being a named volume with a kind (world/under.js): `cave` or `chamber`. As you go in, by how far
   in you are (0 to 1), the open air falls away behind the rock (`out` of it left, and little above `tone` Hz), the
   place's own bed comes up (`bed`, a layer of the ambience that only this rule asks for), and every effect, a footstep,
   a blow, a voice, is answered in a short dark echo: `wet` of it, `per` seconds long for each metre of the place
   between `secs`, its top taken off by `dark`. A place may keep one bed of the open air (`keep`: the fall, for the cave
   behind it), heard through KEPT.tone Hz at the level the place gives. All of it moves over UNDER_T seconds, so a step
   over the threshold is never a cut. A cave: slow drips and a low air tone. A burial chamber: drier, closer, nearly
   dead. Nothing reads any of this back: it is heard, and that is all. Every number is a first guess nobody has heard */
const UNDER = {
  cave:    { out: 0.05, tone: 420, wet: 2.2, dark: 0.45, per: 0.085, secs: [0.6, 1.5], bed: 'rock' },
  /* a great hall under rock (the Old Gate's; world/gatewind.js, Session 3490): nothing of the open air is taken away, since none is asked for there, and every effect is answered in a long echo. A first guess nobody has heard */
  hall:    { out: 1, tone: 20000, wet: 0.7, dark: 0.7, per: 0.055, secs: [2.4, 3.3], bed: null },
  /* under water, on the diving test's links alone (game/diving.js; Session 3614): the world over it a dull murmur, and nothing rings */
  water:   { out: 0.16, tone: 210, wet: 0.25, dark: 0.15, per: 0.02, secs: [0.2, 0.4], bed: null },
  /* below in a ship (world/ship-below-live.js; Session 3861): the open air through planks, and small rooms of wood that hardly ring */
  hull:    { out: 0.3, tone: 900, wet: 0.4, dark: 0.5, per: 0.02, secs: [0.16, 0.32], bed: null },
  chamber: { out: 0.02, tone: 260, wet: 1.4, dark: 0.3,  per: 0.05,  secs: [0.2, 0.45], bed: 'tomb' },
};
const UNDER_BEDS = ['rock', 'tomb'], UNDER_T = 0.45, KEPT = { tone: 380, q: 0.5 };
const place = { room: 0, open: 0, kind: null, deep: 0, size: 8, keep: null, kept: 0, sent: '', was: false };
let walls = null, thru = null, outSend = null, roomIn = null, rockIn = null, rockConv = null, rockKey = '', keptIn = null, keptG = null, keptFrom = null;
function applyPlace() {
  const k = place.room, o = place.open, u = place.kind ? UNDER[place.kind] : null, d = u ? place.deep : 0;
  const key = k.toFixed(2) + ' ' + o.toFixed(2) + ' ' + (u ? place.kind + d.toFixed(2) + ' ' + place.size.toFixed(0) + ' ' + (place.keep || '') + place.kept.toFixed(2) : '');
  if (key === place.sent) return;
  const tc = u || place.was ? UNDER_T : 0.25;   /* the last step out is as slow as the steps before it */
  place.sent = key; place.was = !!u;
  const now = ctx.currentTime;
  let level = 1, tone = 20000, send = 1;
  if (k > 0) { level = ROOM.shut.level + (ROOM.open.level - ROOM.shut.level) * o; tone = ROOM.shut.tone * (ROOM.open.tone / ROOM.shut.tone) ** o; send = level * 0.5; }
  if (d > 0) { level *= u.out ** d; tone *= (u.tone / tone) ** d; send = level * (1 - 0.5 * Math.max(d, k > 0 ? 1 : 0)); }
  walls.frequency.setTargetAtTime(tone, now, tc);
  thru.gain.setTargetAtTime(level, now, tc); outSend.gain.setTargetAtTime(send, now, tc);
  roomIn.gain.setTargetAtTime(k * ROOM.wet, now, 0.25);
  /* the place's own answer: its echo is made the first time it is wanted and kept, and changed only while nothing of
     the last one is being sent */
  if (u) {
    const secs = clamp(place.size * u.per, u.secs[0], u.secs[1]), ck = place.kind + secs.toFixed(2);
    if (ck !== rockKey) { rockConv.buffer = cache['under' + ck] || (cache['under' + ck] = impulse(secs, u.dark)); rockKey = ck; }
  }
  rockIn.gain.setTargetAtTime(u ? d * u.wet : 0, now, tc);
  /* the one bed of the open air a place keeps, muffled and low */
  const keep = u && place.keep && AMB[place.keep] && AMB[place.keep].in ? place.keep : null;
  if (keep && keep !== keptFrom) { if (keptFrom) { try { AMB[keptFrom].in.disconnect(keptIn); } catch (e) { /* not joined */ } } AMB[keep].in.connect(keptIn); keptFrom = keep; }
  keptG.gain.setTargetAtTime(keep ? d * place.kept : 0, now, tc);
  for (const b of UNDER_BEDS) ambWant[b] = u && u.bed === b ? d : 0;
}

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const num = (x, d) => (Number.isFinite(x) ? x : d);
const rnd = (a, b) => a + Math.random() * (b - a);
const irnd = (a, b) => Math.floor(rnd(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const j = () => rnd(0.93, 1.07);                         // filter jitter: no two calls quite alike
const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const live = () => !!ctx && ctx.state === 'running';
function safe(fn) {
  try { return fn(); } catch (e) { if (!warned) { warned = true; console.warn('[audio]', e); } }
  return undefined;
}

// ───────────────────────────── generated buffers ─────────────────────────────

// White, pink or brown noise. The tail is folded over the head, so the loop has no seam.
function noiseBuf(kind, secs) {
  const sr = ctx.sampleRate, n = Math.floor(sr * secs), fade = Math.floor(sr * 0.05), raw = new Float32Array(n + fade);
  let b0 = 0, b1 = 0, b2 = 0, last = 0;
  for (let i = 0; i < raw.length; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === 'pink') {
      b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913;
      raw[i] = (b0 + b1 + b2 + w * 0.1848) * 0.22;
    } else if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; raw[i] = last * 3.5; } else raw[i] = w;
  }
  const buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0);
  d.set(raw.subarray(0, n));
  for (let i = 0; i < fade; i++) { const k = i / fade; d[i] = raw[i] * k + raw[n + i] * (1 - k); }
  return buf;
}

// The hall: stereo noise under an exponential decay, through a low-pass that closes as it dies (highs go first).
// `dark` under 1 takes the top off it (rock, not a hall), at the same loudness.
function impulse(secs, dark = 1) {
  const sr = ctx.sampleRate, n = Math.floor(sr * secs), buf = ctx.createBuffer(2, n, sr), gain = 1 / Math.sqrt(dark);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const x = i / n;
      lp += (0.5 * (1 - x) * (1 - x) + 0.06) * dark * (Math.random() * 2 - 1 - lp);
      d[i] = lp * Math.exp(-6.2 * x) * Math.min(1, i / 240) * gain;
    }
  }
  return buf;
}

// A plucked string (Karplus–Strong), rendered once per pitch and kept. The delay line is a whole number of
// samples, so the buffer is a hair off pitch and `rate` plays it back in tune.
function pluckBuf(midi) {
  const key = 'pluck' + midi;
  if (cache[key]) return cache[key];
  const sr = ctx.sampleRate, f = mtof(midi), P = Math.max(2, Math.round(sr / f + 0.5));
  const secs = midi < 55 ? 2.6 : midi < 72 ? 2.1 : 1.6, n = Math.floor(sr * secs);
  const buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0), line = new Float32Array(P);
  const soft = clamp(0.15 + (midi - 36) / 80, 0.15, 0.8);              // a fingertip, not a plectrum: duller low down
  let lp = 0, mean = 0, peak = 0;
  for (let i = 0; i < P; i++) { lp += soft * (Math.random() * 2 - 1 - lp); line[i] = lp; mean += lp / P; }
  for (let i = 0; i < P; i++) line[i] -= mean;
  const damp = Math.exp(-6.2 / (f * secs));
  for (let i = 0, k = 0; i < n; i++) {
    const nx = k + 1 === P ? 0 : k + 1, y = line[k];
    d[i] = y;
    if (Math.abs(y) > peak) peak = Math.abs(y);
    line[k] = damp * 0.5 * (y + line[nx]);
    k = nx;
  }
  const fade = Math.floor(sr * 0.25), g = 0.9 / (peak || 1);
  for (let i = 0; i < n; i++) d[i] *= g * (i > n - fade ? (n - i) / fade : 1);
  return (cache[key] = { buf, rate: (f * (P - 0.5)) / sr });
}

// One cricket: a few short pulses of a high tone, then silence, looped.
function cricketBuf(freq, pulses, gap, period) {
  const sr = ctx.sampleRate, n = Math.floor(sr * period), len = Math.floor(sr * 0.014);
  const buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0);
  for (let k = 0; k < pulses; k++) {
    const at = Math.floor(sr * k * gap);
    for (let i = 0; i < len && at + i < n; i++) d[at + i] = Math.sin((2 * Math.PI * freq * i) / sr) * Math.sin((Math.PI * i) / len) ** 2 * 0.5;
  }
  return buf;
}

// A fire's crackle: sparse pops of noise, each with its own size and ring.
function crackleBuf(secs) {
  const sr = ctx.sampleRate, n = Math.floor(sr * secs), buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0);
  let e = 0, k = 0.99;
  for (let i = 0; i < n - 2400; i++) {
    if (Math.random() < 9 / sr) { e = Math.random() ** 3 * 0.9 + 0.05; k = 1 - 1 / (sr * rnd(0.0004, 0.006)); }
    d[i] = (Math.random() * 2 - 1) * e;
    e *= k;
  }
  return buf;
}

// ───────────────────────────── nodes and voices ─────────────────────────────

function gainTo(value, dest) { const g = ctx.createGain(); g.gain.value = value; if (dest) g.connect(dest); return g; }
function biq(type, f, q, dest) {
  const b = ctx.createBiquadFilter();
  b.type = type; b.frequency.value = f; b.Q.value = q;
  if (dest) b.connect(dest);
  return b;
}
function panTo(pan, dest) {
  if (!ctx.createStereoPanner) return dest;
  const p = ctx.createStereoPanner();
  p.pan.value = clamp(pan, -1, 1); p.connect(dest);
  return p;
}

function prune(now) {
  for (let i = voices.length - 1; i >= 0; i--) {
    if (voices[i].end >= now) continue;
    for (const n of voices[i].tail) { try { n.disconnect(); } catch (e) { /* already gone */ } }
    voices.splice(i, 1);
  }
}

function kill(v, now) {
  v.dead = true; v.end = now + 0.12;
  v.out.gain.cancelScheduledValues(now); v.out.gain.setTargetAtTime(0, now, 0.02);
  for (const s of v.srcs) { try { s.stop(now + 0.1); } catch (e) { /* never started */ } }
}

// Allocate a voice into `dest` ({ in, rev? }): a bus, a music mood or an ambience layer. `dur` is its whole life
// from `t`, tail included. o: { vol, pan, rev } — rev is the share sent to the hall, where dest has a send.
function voice(dest, t, dur, o = {}) {
  const now = ctx.currentTime;
  prune(now);
  let count = 0, first = null;
  for (const v of voices) if (!v.dead) { count++; if (!first || v.end < first.end) first = v; }
  if (count >= MAX_VOICES) kill(first, now);
  const out = gainTo(o.vol ?? 1, null), v = { out, end: t + dur + 0.1, srcs: [], tail: [out], dead: false };
  const node = o.pan ? panTo(o.pan, dest.in) : dest.in;
  out.connect(node);
  if (node !== dest.in) v.tail.push(node);
  if (o.rev > 0 && dest.rev) { const send = gainTo(o.rev, dest.rev); out.connect(send); v.tail.push(send); }
  voices.push(v);
  return v;
}

let throat = null;                                         /* core/voicelist.js, asked first of every sound (Sound.throats) */
/* how loud a thing is where the ear is, which side it is on and how much of the place's echo is in it; null if it is not heard */
function heard(o, rev) {
  let level = clamp(num(o.vol, 1), 0, 2), pan = 0;
  if (o.at) {
    const dx = num(o.at.x, ear.x) - ear.x, dy = num(o.at.y, ear.y) - ear.y, dz = num(o.at.z, ear.z) - ear.z;
    const flat = Math.hypot(dx, dz), d = Math.hypot(flat, dy);
    if (d > (o.carry ? o.carry[1] : MAX_DIST)) return null;
    if (o.carry) { const e = 1 / (1 + (o.carry[1] / o.carry[0]) ** 1.5); level *= Math.max(0, 1 / (1 + (d / o.carry[0]) ** 1.5) - e) / (1 - e); }   /* a voice that carries further: half at the first of these, nothing at the second */
    else level *= Math.max(0, 1 / (1 + (d / 12) ** 1.5) - 0.046) / 0.954;   // half at 12 m, nothing at MAX_DIST
    pan = clamp((dx * Math.cos(ear.yaw) - dz * Math.sin(ear.yaw)) / (flat + 2), -1, 1) * 0.9;
    rev = Math.min(1, rev + d / 150);
  }
  return level > 0.001 ? { level, pan, rev } : null;
}

// ───────────────────────────── primitives ─────────────────────────────

// An envelope from silence: up to `peak` in `a` seconds, then either a struck decay (gone by `dur`) or, for a
// hump, a straight fall to nothing at `dur` (whooshes, swells).
function shape(p, t, dur, peak, a, hump) {
  a = Math.min(a, dur * 0.9);
  p.setValueAtTime(0, t);
  p.linearRampToValueAtTime(peak, t + a);
  if (hump) p.linearRampToValueAtTime(0, t + dur);
  else p.setTargetAtTime(0, t + a, Math.max(0.003, (dur - a) / 5));
}
// A held envelope: up in `a`, level, down over the last `r`.
function swell(p, t, dur, peak, a, r) {
  a = Math.min(a, dur * 0.45); r = Math.min(r, dur * 0.5);
  p.setValueAtTime(0, t); p.linearRampToValueAtTime(peak, t + a);
  p.setValueAtTime(peak, t + dur - r); p.linearRampToValueAtTime(0, t + dur);
}

// One oscillator. o: { type, f, to (glide target), det (cents), dur, vol, a, hump, dest }. Returns its gain node.
function tone(v, t, o) {
  const dur = o.dur ?? 0.3, osc = ctx.createOscillator(), g = gainTo(0, o.dest || v.out);
  osc.type = o.type || 'sine';
  osc.frequency.setValueAtTime(o.f, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  if (o.det) osc.detune.value = o.det;
  shape(g.gain, t, dur, o.vol ?? 0.3, o.a ?? 0.004, o.hump);
  osc.connect(g); osc.start(t); osc.stop(t + dur + 0.02);
  v.srcs.push(osc);
  return g;
}

// Filtered noise. o: { buf ('white'|'pink'|'brown'), ft (filter type), f, to, q, dur, vol, a, hump, dest }.
function hiss(v, t, o) {
  const dur = o.dur ?? 0.2, buf = NOISE[o.buf || 'white'], src = ctx.createBufferSource();
  const g = gainTo(0, o.dest || v.out), f = biq(o.ft || 'bandpass', o.f, o.q ?? 1, g);
  f.frequency.setValueAtTime(o.f, t);
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  shape(g.gain, t, dur, o.vol ?? 0.3, o.a ?? 0.003, o.hump);
  src.buffer = buf; src.loop = true; src.connect(f);
  src.start(t, Math.random() * (buf.duration - 0.05)); src.stop(t + dur + 0.02);
  v.srcs.push(src);
  return g;
}

// A plucked string from the cache; `p` bends it (sound effects only).
function pluck(v, t, midi, level, p = 1, soft = true) {
  const e = pluckBuf(midi), s = ctx.createBufferSource(), g = gainTo(level, v.out);
  s.buffer = e.buf; s.playbackRate.value = e.rate * p;
  if (soft) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + 0.003); }   /* the string’s first sample is a fifth of its height: out of silence that is a click (tools/sounds.mjs; Session 3864). The harp of the music is as it was heard */
  s.connect(g); s.start(t);
  v.srcs.push(s);
}

// Struck metal and bells: sine partials at `ratios` of f0, each later one quieter and shorter.
function ring(v, t, f0, ratios, dur, level, dest) {
  ratios.forEach((r, i) => tone(v, t, { f: f0 * r, dur: dur / (1 + i * 0.4), vol: level / (1 + i * 0.6), a: 0.003, dest }));
}

// A gain that flutters at `rate`: the roughness in a growl, a creak, a groan. Feed it; it feeds `dest`.
function trem(v, t, dur, rate, depth, dest, type = 'sawtooth') {
  const g = gainTo(1 - depth / 2, dest), l = ctx.createOscillator();
  l.type = type; l.frequency.value = rate;
  l.connect(gainTo(depth / 2, g.gain)); l.start(t); l.stop(t + dur + 0.05);
  v.srcs.push(l);
  return g;
}
const filt = (v, type, f, q) => biq(type, f, q, v.out);

// A steady oscillator for held notes (pads, drones, brass); the caller shapes the node it feeds.
function sus(v, t, dur, type, f, det, level, dest) {
  const o = ctx.createOscillator();
  o.type = type; o.frequency.value = f; o.detune.value = det;
  o.connect(level === 1 ? dest : gainTo(level, dest)); o.start(t); o.stop(t + dur + 0.05);
  v.srcs.push(o);
}

// A run of sine notes on one oscillator, [offset, f0, f1, dur] each, in order and not overlapping: birds, the owl, drips.
function chirps(dest, t, notes, level, pan) {
  const last = notes[notes.length - 1], total = last[0] + last[3];
  const v = voice(dest, t, total + 0.05, { pan }), o = ctx.createOscillator(), g = gainTo(0, v.out);
  for (const [at, f0, f1, d] of notes) {
    o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + d);
    g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(level, t + at + d * 0.3); g.gain.linearRampToValueAtTime(0, t + at + d);
  }
  o.connect(g); o.start(t); o.stop(t + total + 0.03);
  v.srcs.push(o);
}

// ───────────────────────────── sound effects ─────────────────────────────
// def(name, life in seconds, share sent to the hall, recipe(v, t, p), tuned). `p` is the pitch factor: the caller's,
// times ±4% of chance, except for tuned cues (they are in the music's key and stay there).

const SFX = Object.create(null), TWICE = [];   /* names taken a second time: the later hides the earlier without a word (Session 3864: three of them had) */
const def = (name, dur, rev, fn, tuned = false) => { if (SFX[name]) TWICE.push(name); SFX[name] = { dur, rev, fn, tuned }; };

// combat
def('swing_light', 0.2, 0.06, (v, t, p) => hiss(v, t, { f: 650 * p, to: 2600 * p, q: 1.2, dur: 0.18, a: 0.09, hump: 1, vol: 0.8 }));
def('deer_bleat', 0.35, 0.12, (v, t, p) => { tone(v, t, { type: 'triangle', f: 520 * p, to: 330 * p, dur: 0.26, vol: 0.16 }); hiss(v, t, { buf: 'pink', f: 900 * p, q: 2, dur: 0.2, a: 0.03, hump: 1, vol: 0.3 }); });
lifeSounds(def, { tone, hiss, trem, filt });
guardSounds(def, { tone, hiss });   /* its drum, and the poles put down (core/guardsounds.js; Session 3737) */
ironSounds(def, { tone, hiss, trem, filt });   /* its hammer, its bells, its quays (core/ironsounds.js; Session 3568) */
tableSounds(def, { tone, hiss, filt });   /* cups, plates, pages and dice (core/chatter.js; Session 3621) */
deadSounds(def, { tone, hiss });   /* a blade turned on old boards; bones falling, stirring, rising (core/deadsounds.js; Session 3643) */
emberSounds(def, { tone, hiss, trem, filt });   /* the Crypt of Embers: ash, its dead, its fires (core/embersounds.js; Session 3618) */
furnaceSounds(def, { tone, hiss, trem, filt });   /* its great bellows and iron poured (core/furnacesounds.js; Session 3584) */
vaultSounds(def, { tone, hiss, trem, filt });   /* its bells and its water (core/vaultsounds.js; Session 3619) */
shipSounds(def, { tone, hiss, trem, filt });   /* a ship's timbers, canvas and wheel, on her test links (core/shipsounds.js; Session 3698) */
rideSounds(def, { tone, hiss, trem, filt });   /* a ridden horse's hooves, its whinny and the whistle (core/ridesounds.js; Session 3517) */   /* what a region's small life is heard to do (core/lifesounds.js; Session 3493) */
/* a goat's call (actors/goat.js; Session 3452): a flat reedy note that wavers and falls, through the nose */
def('goat_bleat', 0.6, 0.12, (v, t, p) => { const am = trem(v, t, 0.55, 11 * j(), 0.55, filt(v, 'bandpass', 1150 * j(), 1.3)); tone(v, t, { type: 'sawtooth', f: 430 * p, to: 350 * p, dur: 0.5, a: 0.03, hump: 1, vol: 0.5, dest: am }); tone(v, t, { type: 'square', f: 862 * p, to: 700 * p, dur: 0.45, a: 0.04, hump: 1, vol: 0.12, dest: am }); });
/* a horse blows through its nose (actors/horse.js; Session 3485): a short flutter of breath */
def('horse_snort', 0.5, 0.08, (v, t, p) => { const am = trem(v, t, 0.42, 27 * j(), 0.85, filt(v, 'lowpass', 1500 * j(), 0.7)); hiss(v, t, { buf: 'pink', f: 620 * p, q: 0.7, dur: 0.4, a: 0.02, hump: 1, vol: 0.55, dest: am }); });
/* the dipper at the scarp fall (world/fallshint.js; Session 3404): two thin notes, the call of a small bird over loud water */
def('dipper', 0.3, 0.2, (v, t, p) => { tone(v, t, { f: 5200 * p, to: 4500 * p, dur: 0.07, a: 0.01, hump: 1, vol: 0.09 }); tone(v, t + 0.11, { f: 5400 * p, to: 4700 * p, dur: 0.08, a: 0.01, hump: 1, vol: 0.11 }); });
// the staff: a dart leaving it and landing, light gathering at its head, and a blow met by the ward
def('dart', 0.3, 0.2, (v, t, p) => { tone(v, t, { type: 'triangle', f: 620 * p, to: 1480 * p, dur: 0.14, a: 0.01, vol: 0.13 }); hiss(v, t, { f: 2400 * p, to: 6000 * p, q: 2, dur: 0.16, a: 0.01, hump: 1, vol: 0.4 }); });
def('dart_hit', 0.3, 0.25, (v, t, p) => { tone(v, t, { f: 240 * p, to: 110, dur: 0.12, vol: 0.2 }); [2637, 3520].forEach((f, i) => tone(v, t + i * 0.02, { f: f * p, dur: 0.25, vol: 0.03 })); });
def('gather', 0.7, 0.3, (v, t, p) => { tone(v, t, { f: 196 * p, to: 392 * p, dur: 0.6, a: 0.35, hump: 1, vol: 0.1 }); tone(v, t, { type: 'triangle', f: 294 * p, to: 588 * p, dur: 0.6, a: 0.4, hump: 1, vol: 0.05 }); hiss(v, t, { f: 600, to: 3000, q: 3, dur: 0.6, a: 0.4, hump: 1, vol: 0.35 }); });
def('ward', 0.6, 0.4, (v, t, p) => { ring(v, t, 784 * p, [1, 2.01, 2.99], 0.5, 0.09); hiss(v, t, { ft: 'lowpass', f: 1800, to: 400, q: 0.7, dur: 0.14, a: 0.008, vol: 0.4 }); });
// the bow: the stave creaking as it bends, the string let go and the air after it, an arrow going into wood or earth
def('bow_draw', 0.42, 0.04, (v, t, p) => { for (let i = 0; i < 5; i++) hiss(v, t + 0.05 + i * 0.06, { buf: 'pink', f: (260 + i * 45) * p, q: 5, dur: 0.045, a: 0.006, vol: 1.5 }); });   /* (three times what it was: 21 dB under the string let go, and an archer’s warning; Session 3864) */
def('bow_loose', 0.3, 0.08, (v, t, p) => { tone(v, t, { type: 'triangle', f: 210 * p, to: 120, dur: 0.11, vol: 0.2 }); hiss(v, t, { f: 1500 * p, to: 4200 * p, q: 1.4, dur: 0.16, a: 0.012, hump: 1, vol: 0.6 }); });
def('arrow_stick', 0.16, 0.05, (v, t, p) => { tone(v, t, { f: 300 * p, to: 110, dur: 0.07, vol: 0.3 }); hiss(v, t, { buf: 'pink', f: 1100 * p, q: 1.2, dur: 0.035, a: 0.003, vol: 0.5 }); });
def('swing_heavy', 0.36, 0.08, (v, t, p) => {
  hiss(v, t, { f: 280 * p, to: 1250 * p, q: 1.1, dur: 0.34, a: 0.18, hump: 1, vol: 0.9 });
  hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 160, to: 520, q: 0.5, dur: 0.3, a: 0.16, hump: 1, vol: 0.9 });
});
/* a sword's fourth blow (LONGER, game/moves.js; Session 4077): the heavy swing drawn out and rising, with the blade itself singing a little at the end of it */
def('swing_fourth', 0.5, 0.08, (v, t, p) => {
  hiss(v, t, { f: 240 * p, to: 2100 * p, q: 1.3, dur: 0.42, a: 0.24, hump: 1, vol: 0.95 });
  hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 150, to: 620, q: 0.5, dur: 0.36, a: 0.2, hump: 1, vol: 0.95 });
  tone(v, t + 0.2, { type: 'sine', f: 1870 * p, to: 1840 * p, dur: 0.28, vol: 0.05 }); tone(v, t + 0.2, { type: 'sine', f: 2790 * p, to: 2760 * p, dur: 0.2, vol: 0.03 });
});
def('hit_flesh', 0.25, 0.08, (v, t, p) => {
  tone(v, t, { f: 150 * p, to: 58, dur: 0.16, vol: 0.55 });
  hiss(v, t, { ft: 'lowpass', f: 1900 * j(), to: 420, q: 0.6, dur: 0.07, vol: 0.7 });
  hiss(v, t, { buf: 'pink', f: 820 * p, q: 1.1, dur: 0.05, vol: 0.8 });
});
def('hit_metal', 0.5, 0.18, (v, t, p) => {
  ring(v, t, 1180 * p, [1, 1.48, 2.63, 3.91], 0.42, 0.16);
  hiss(v, t, { ft: 'highpass', f: 3200, dur: 0.03, vol: 0.3 });
  tone(v, t, { f: 210 * p, to: 120, dur: 0.06, vol: 0.3 });
});
/* a blow the foe cares little for (an edge on the Uncleared): the knock of it, and none of the ring */
def('hit_dull', 0.2, 0.06, (v, t, p) => {
  tone(v, t, { f: 118 * p, to: 66, dur: 0.1, vol: 0.5 });
  hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 640, to: 240, q: 0.7, dur: 0.09, vol: 0.85 });
  tone(v, t, { type: 'triangle', f: 310 * p, dur: 0.03, vol: 0.12 });
});
def('block', 0.25, 0.08, (v, t, p) => {
  tone(v, t, { f: 235 * p, to: 160, dur: 0.1, vol: 0.5 });
  tone(v, t, { type: 'triangle', f: 540 * p, dur: 0.05, vol: 0.2 });
  hiss(v, t, { f: 1500 * j(), q: 2, dur: 0.04, vol: 0.9 });
  tone(v, t, { f: 1900 * p, dur: 0.07, vol: 0.05 });
});
def('parry', 0.9, 0.3, (v, t, p) => {
  ring(v, t, 1760 * p, [1, 2.01, 2.74, 3.76], 0.7, 0.14);
  hiss(v, t, { ft: 'highpass', f: 4000, dur: 0.025, vol: 0.35 });
  tone(v, t, { f: 240, to: 110, dur: 0.06, vol: 0.35 });
  tone(v, t + 0.03, { f: 2640 * p, to: 5280 * p, dur: 0.45, a: 0.12, hump: 1, vol: 0.05 });
  tone(v, t + 0.06, { f: 3960 * p, to: 7040 * p, dur: 0.5, a: 0.2, hump: 1, vol: 0.03 });
  hiss(v, t + 0.02, { f: 5000, to: 9500, q: 3, dur: 0.4, a: 0.15, hump: 1, vol: 0.25 });
});
/* the answer leaving: the turned blade rung and carried up, so the ear knows it from a swing (Session 3203) */
def('riposte', 0.5, 0.18, (v, t, p) => {
  ring(v, t, 1320 * p, [1, 1.5, 2.01], 0.3, 0.06);
  tone(v, t, { type: 'triangle', f: 660 * p, to: 1980 * p, dur: 0.24, a: 0.04, hump: 1, vol: 0.07 });
  hiss(v, t, { f: 1400 * p, to: 6200 * p, q: 2.2, dur: 0.26, a: 0.06, hump: 1, vol: 0.5 });
});
def('stagger', 0.35, 0.1, (v, t, p) => {
  tone(v, t, { f: 96 * p, to: 44, dur: 0.26, vol: 0.55 });
  hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 950 * j(), to: 200, q: 0.7, dur: 0.22, vol: 1.2 });
  hiss(v, t + 0.015, { f: 430 * p, q: 3, dur: 0.1, vol: 0.9 });
});
def('crit', 0.6, 0.2, (v, t, p) => {
  tone(v, t, { f: 170 * p, to: 52, dur: 0.2, vol: 0.55 });
  tone(v, t, { f: 72, to: 36, dur: 0.34, vol: 0.5 });
  hiss(v, t, { ft: 'lowpass', f: 3200, to: 600, q: 0.6, dur: 0.08, vol: 0.7 });
  [2637, 3520, 4699].forEach((f, i) => tone(v, t + 0.03 + i * 0.035, { f: f * p, dur: 0.3, vol: 0.05 }));
});
def('roll', 0.4, 0.05, (v, t, p) => {
  hiss(v, t, { buf: 'pink', f: 480 * p, to: 950 * p, q: 0.7, dur: 0.3, a: 0.1, hump: 1, vol: 1.1 });
  hiss(v, t + 0.12, { buf: 'pink', ft: 'lowpass', f: 600 * j(), to: 250, q: 0.5, dur: 0.18, a: 0.03, vol: 0.9 });
});
def('hurt', 0.3, 0.08, (v, t, p) => {
  const voiced = tone(v, t, { type: 'sawtooth', f: 138 * p, to: 104 * p, dur: 0.2, a: 0.02, vol: 0.9, dest: filt(v, 'bandpass', 690 * j(), 5) });
  voiced.connect(filt(v, 'bandpass', 1120 * j(), 6));
  hiss(v, t, { f: 1000 * p, q: 0.9, dur: 0.22, a: 0.03, hump: 1, vol: 0.25 });
});
def('death', 1.4, 0.4, (v, t, p) => {
  tone(v, t, { type: 'sawtooth', f: 185 * p, to: 46, dur: 1.2, a: 0.04, vol: 0.3, dest: filt(v, 'lowpass', 520, 0.7) });
  tone(v, t, { f: 92 * p, to: 30, dur: 1.2, a: 0.04, vol: 0.35 });
  hiss(v, t, { f: 1300, to: 280, q: 0.8, dur: 1.3, a: 0.2, hump: 1, vol: 0.5 });
});
def('arrow', 0.3, 0.06, (v, t, p) => {
  tone(v, t, { type: 'triangle', f: 190 * p, to: 130, dur: 0.09, vol: 0.3 });
  hiss(v, t, { f: 1100 * p, to: 4200 * p, q: 2, dur: 0.24, a: 0.05, hump: 1, vol: 0.8 });
  tone(v, t, { f: 900 * p, to: 2100 * p, dur: 0.2, a: 0.04, hump: 1, vol: 0.04 });
});
def('spell_cast', 0.6, 0.35, (v, t, p) => {
  tone(v, t, { f: 330 * p, to: 990 * p, dur: 0.5, a: 0.3, hump: 1, vol: 0.16 });
  tone(v, t, { type: 'triangle', f: 495 * p, to: 1485 * p, dur: 0.5, a: 0.34, hump: 1, vol: 0.07 });
  hiss(v, t, { f: 800, to: 5200, q: 2.5, dur: 0.5, a: 0.32, hump: 1, vol: 0.6 });
});
def('spell_hit', 0.7, 0.35, (v, t, p) => {
  hiss(v, t, { ft: 'lowpass', f: 2600, to: 300, q: 0.6, dur: 0.3, a: 0.012, vol: 0.7 });
  tone(v, t, { f: 140 * p, to: 58, dur: 0.22, vol: 0.4 });
  [2093, 2794, 3136, 4186].forEach((f, i) => tone(v, t + 0.02 + i * 0.03, { f: f * p * j(), dur: 0.5, vol: 0.04 }));
});
def('heal', 1.6, 0.45, (v, t, p) => [67, 71, 74, 79].forEach((n, i) => ring(v, t + i * 0.12, mtof(n) * p, [1, 2, 3.01], 1, 0.11)), true);

// movement
def('step_grass', 0.12, 0.03, (v, t, p) => {
  hiss(v, t, { buf: 'pink', f: 1500 * p * j(), q: 0.6, dur: 0.09, a: 0.02, hump: 1, vol: 0.5 });
  hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 190, q: 0.5, dur: 0.06, vol: 0.5 });
});
def('step_dirt', 0.1, 0.03, (v, t, p) => {
  hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 700 * p * j(), to: 260, q: 0.6, dur: 0.07, vol: 0.8 });
  hiss(v, t + 0.01, { f: 2300 * j(), q: 1, dur: 0.03, vol: 0.12 });
});
def('step_stone', 0.1, 0.1, (v, t, p) => {
  hiss(v, t, { f: 1900 * p * j(), q: 1.5, dur: 0.045, vol: 0.4 });
  hiss(v, t, { ft: 'highpass', f: 3600, dur: 0.012, vol: 0.12 });
  tone(v, t, { f: 165 * p, to: 110, dur: 0.045, vol: 0.14 });
});
/* a bare foot on stone or on boards: the slap of it, soft, and nothing hard in it (Session 4095) */
def('step_bare', 0.1, 0.05, (v, t, p) => {
  hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 900 * p * j(), to: 280, q: 0.6, dur: 0.05, vol: 0.6 });
  hiss(v, t + 0.006, { f: 1250 * p * j(), q: 0.9, dur: 0.03, vol: 0.14 });
});
def('step_wood', 0.14, 0.06, (v, t, p) => {
  tone(v, t, { f: 195 * p * j(), to: 128, dur: 0.08, vol: 0.22 });
  hiss(v, t, { f: 820 * j(), q: 3, dur: 0.04, vol: 0.5 });
});
def('step_water', 0.25, 0.06, (v, t, p) => {
  hiss(v, t, { f: 900 * p, to: 2400 * j(), q: 1.2, dur: 0.17, a: 0.03, hump: 1, vol: 0.45 });
  tone(v, t + 0.02, { f: 620 * p * j(), to: 1250, dur: 0.05, vol: 0.06 });
  tone(v, t + 0.08, { f: 840 * p * j(), to: 1500, dur: 0.05, vol: 0.04 });
});
def('jump', 0.22, 0.04, (v, t, p) => hiss(v, t, { buf: 'pink', f: 380 * p, to: 1150 * p, q: 0.8, dur: 0.17, a: 0.06, hump: 1, vol: 0.8 }));
/* a great leap let go: air torn upward, and a thread of the charge's own hum going up with it. A charge that has
   filled: one soft bell on D and its fifth, in the music's key (his note of 20 Dec 2026) */
def('leap', 0.75, 0.3, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 280 * p, to: 2300 * p, q: 0.7, dur: 0.6, vol: 0.34, a: 0.05, hump: 1 }); tone(v, t, { f: 196 * p, to: 784 * p, dur: 0.5, a: 0.04, hump: 1, vol: 0.07 }); });
/* a charge that will not gather, or a leap gone out (STILLS, actors/player.js): the hum's own note, sinking away */
def('still', 0.6, 0.3, (v, t) => { tone(v, t, { f: 196, to: 92, dur: 0.45, a: 0.03, hump: 1, vol: 0.075 }); hiss(v, t, { buf: 'pink', f: 900, to: 220, q: 0.7, dur: 0.4, vol: 0.05, a: 0.04, hump: 1 }); });
def('charged', 1.3, 0.5, (v, t) => { ring(v, t, 587.33, [1, 1.5, 2.005], 1.1, 0.055); hiss(v, t, { ft: 'highpass', f: 5200, dur: 0.25, vol: 0.02, a: 0.03, hump: 1 }); }, true);
def('land', 0.22, 0.05, (v, t, p) => {
  tone(v, t, { f: 122 * p, to: 54, dur: 0.15, vol: 0.4 });
  hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 950 * j(), to: 240, q: 0.6, dur: 0.11, vol: 1 });
});

// creatures
def('wolf_growl', 0.7, 0.1, (v, t, p) => {
  const am = trem(v, t, 0.65, 27 * j(), 0.8, filt(v, 'lowpass', 720, 1));
  tone(v, t, { type: 'sawtooth', f: 76 * p, to: 66 * p, dur: 0.62, a: 0.12, hump: 1, vol: 0.5, dest: am });
  hiss(v, t, { buf: 'pink', f: 520 * j(), q: 1.2, dur: 0.6, a: 0.15, hump: 1, vol: 1.2, dest: am });
});
def('wolf_bark', 0.25, 0.15, (v, t, p) => {
  tone(v, t, { type: 'sawtooth', f: 205 * p, to: 112 * p, dur: 0.14, a: 0.012, vol: 0.9, dest: filt(v, 'bandpass', 780 * j(), 2.5) });
  hiss(v, t, { f: 1150 * p, q: 1, dur: 0.09, a: 0.008, vol: 0.5 });
  tone(v, t, { f: 150 * p, to: 80, dur: 0.1, vol: 0.25 });
});
def('wolf_yelp', 0.3, 0.15, (v, t, p) => {
  tone(v, t, { type: 'sawtooth', f: 1080 * p, to: 500 * p, dur: 0.24, a: 0.02, vol: 0.5, dest: filt(v, 'bandpass', 1500 * j(), 2) });
  tone(v, t, { f: 1080 * p, to: 500 * p, dur: 0.22, a: 0.02, vol: 0.12 });
});
// the boar (backlog 1.11): a grunt from the chest, two short pushes of it; and a squeal that climbs, breaks and falls
def('boar_grunt', 0.42, 0.1, (v, t, p) => {
  const am = trem(v, t, 0.4, 34 * j(), 0.7, filt(v, 'lowpass', 520, 1.4));
  for (const [at, f, vol] of [[0, 92, 0.8], [0.17, 80, 0.6]]) {
    tone(v, t + at, { type: 'sawtooth', f: f * p, to: f * 0.72 * p, dur: 0.14, a: 0.015, vol, dest: am });
    hiss(v, t + at, { buf: 'pink', f: 340 * j(), q: 1.4, dur: 0.13, a: 0.012, vol: 0.9, dest: am });
  }
});
def('boar_squeal', 0.7, 0.18, (v, t, p) => {
  const am = trem(v, t, 0.64, 41 * j(), 0.45, filt(v, 'bandpass', 1750 * j(), 1.6));
  tone(v, t, { type: 'sawtooth', f: 620 * p, to: 1320 * p, dur: 0.2, a: 0.02, vol: 0.5, dest: am });
  tone(v, t + 0.19, { type: 'sawtooth', f: 1320 * p, to: 880 * p, dur: 0.42, a: 0.01, vol: 0.5, dest: am });
  hiss(v, t, { f: 2400 * j(), q: 1.2, dur: 0.56, a: 0.03, hump: 1, vol: 0.35, dest: am });
});
export const KIT = { def, tone, hiss, trem, filt, j };   /* the kit, for a creature whose sounds are a module of its own (actors/spider-sounds.js; Session 3496) */
/* the quilled stalker (actors/stalker.js; Session 3406): its quills rattling as they stand up, which is the leap's tell
   heard; a hiss through the teeth, its threat and its feint; and a short shriek as it leaves the ground */
def('stalker_rattle', 0.75, 0.12, (v, t, p) => {
  for (let i = 0; i < 16; i++) hiss(v, t + i * 0.04 + Math.random() * 0.014, { ft: 'highpass', f: (3000 + i * 150) * p * j(), q: 0.8, dur: 0.02, a: 0.002, vol: 0.2 + i * 0.022 });
  hiss(v, t, { f: 5200 * p, q: 2, dur: 0.7, a: 0.3, hump: 1, vol: 0.1 });
});
def('stalker_hiss', 0.55, 0.12, (v, t, p) => {
  hiss(v, t, { f: 3100 * p * j(), to: 1900 * p, q: 1.6, dur: 0.5, a: 0.06, hump: 1, vol: 0.55 });
  hiss(v, t, { buf: 'pink', f: 700 * p, q: 1, dur: 0.4, a: 0.1, hump: 1, vol: 0.3 });
});
def('stalker_shriek', 0.5, 0.2, (v, t, p) => {
  const am = trem(v, t, 0.46, 58 * j(), 0.5, filt(v, 'bandpass', 2300 * j(), 1.4));
  tone(v, t, { type: 'sawtooth', f: 980 * p, to: 1760 * p, dur: 0.12, a: 0.01, vol: 0.5, dest: am });
  tone(v, t + 0.11, { type: 'sawtooth', f: 1760 * p, to: 1180 * p, dur: 0.3, a: 0.01, vol: 0.45, dest: am });
  hiss(v, t, { f: 3400 * j(), q: 1.2, dur: 0.4, a: 0.02, hump: 1, vol: 0.3, dest: am });
});
/* the mimic (actors/mimic.js; Session 3411): old wood and a wet hinge creaking, heard faintly from one that is still a
   chest and loud as its tongue coils; its lid coming down on its teeth; the shriek it wakes with; the tongue let go,
   a whip's hiss and crack; and the heave of what it has swallowed coming up */
def('mimic_creak', 0.7, 0.2, (v, t, p) => {
  const am = trem(v, t, 0.66, 19 * j(), 0.85, filt(v, 'bandpass', 620 * j(), 3));
  tone(v, t, { type: 'sawtooth', f: 150 * p, to: 215 * p, dur: 0.6, a: 0.12, hump: 1, vol: 0.5, dest: am });
  hiss(v, t + 0.1, { buf: 'pink', f: 420, q: 1, dur: 0.4, a: 0.1, hump: 1, vol: 0.18 });
});
def('mimic_snap', 0.34, 0.14, (v, t, p) => {
  tone(v, t, { type: 'triangle', f: 210 * p, to: 70 * p, dur: 0.12, a: 0.002, vol: 0.7 });
  hiss(v, t, { ft: 'lowpass', f: 2600 * j(), q: 0.7, dur: 0.06, a: 0.001, vol: 0.8 });
  for (let i = 0; i < 4; i++) hiss(v, t + 0.012 + i * 0.011, { ft: 'highpass', f: 3600 * j(), q: 0.8, dur: 0.018, a: 0.001, vol: 0.3 });
  ring(v, t + 0.01, 1240 * p * j(), [1, 2.3], 0.16, 0.05);
});
def('mimic_shriek', 0.9, 0.3, (v, t, p) => {
  const am = trem(v, t, 0.85, 37 * j(), 0.6, filt(v, 'bandpass', 1500 * j(), 1.3));
  tone(v, t, { type: 'sawtooth', f: 330 * p, to: 760 * p, dur: 0.22, a: 0.02, vol: 0.5, dest: am });
  tone(v, t + 0.2, { type: 'sawtooth', f: 760 * p, to: 410 * p, dur: 0.62, a: 0.01, vol: 0.5, dest: am });
  tone(v, t, { type: 'sawtooth', f: 96 * p, to: 70 * p, dur: 0.8, a: 0.05, hump: 1, vol: 0.4, dest: filt(v, 'lowpass', 500, 1.2) });
  hiss(v, t, { buf: 'pink', f: 900 * j(), q: 0.9, dur: 0.75, a: 0.05, hump: 1, vol: 0.3 });
});
def('mimic_lash', 0.4, 0.15, (v, t, p) => {
  hiss(v, t, { f: 900 * p, to: 5200 * p, q: 2.2, dur: 0.16, a: 0.08, hump: 1, vol: 0.5 });
  hiss(v, t + 0.15, { ft: 'highpass', f: 2800 * j(), q: 0.8, dur: 0.03, a: 0.001, vol: 0.9 });
  tone(v, t + 0.15, { type: 'triangle', f: 320 * p, to: 110 * p, dur: 0.09, a: 0.002, vol: 0.4 });
});
def('mimic_spit', 0.5, 0.14, (v, t, p) => {
  const am = trem(v, t, 0.45, 27 * j(), 0.7, filt(v, 'lowpass', 700, 1.5));
  tone(v, t, { type: 'sawtooth', f: 78 * p, to: 150 * p, dur: 0.3, a: 0.1, vol: 0.6, dest: am });
  hiss(v, t + 0.24, { buf: 'pink', f: 1300 * j(), to: 500, q: 1, dur: 0.2, a: 0.01, vol: 0.7 });
});
/* the bear (backlog 1.14; actors/bear.js): the boar's chest an octave down. A roar that swells and breaks, the growl
   under a blow gathering, a huff of breath, the jaws clapped shut, and the long breath that goes out of it as it falls */
def('bear_roar', 1.9, 0.5, (v, t, p) => {
  const am = trem(v, t, 1.8, 23 * j(), 0.75, filt(v, 'lowpass', 640, 1.2));
  tone(v, t, { type: 'sawtooth', f: 58 * p, to: 86 * p, dur: 0.5, a: 0.18, vol: 0.5, dest: am });
  tone(v, t + 0.45, { type: 'sawtooth', f: 86 * p, to: 49 * p, dur: 1.3, a: 0.05, hump: 1, vol: 0.55, dest: am });
  tone(v, t + 0.1, { type: 'sawtooth', f: 174 * p, to: 118 * p, dur: 1.5, a: 0.3, hump: 1, vol: 0.3, dest: filt(v, 'bandpass', 820 * j(), 2.5) });
  hiss(v, t, { buf: 'pink', f: 300, to: 760, q: 0.9, dur: 1.7, a: 0.3, hump: 1, vol: 1.4, dest: am });
  tone(v, t, { f: 44, dur: 1.5, a: 0.3, hump: 1, vol: 0.35 });
});
def('bear_growl', 0.9, 0.15, (v, t, p) => {
  const am = trem(v, t, 0.85, 21 * j(), 0.8, filt(v, 'lowpass', 480, 1.1));
  tone(v, t, { type: 'sawtooth', f: 54 * p, to: 47 * p, dur: 0.8, a: 0.15, hump: 1, vol: 0.55, dest: am });
  hiss(v, t, { buf: 'pink', f: 380 * j(), q: 1.2, dur: 0.78, a: 0.2, hump: 1, vol: 1.2, dest: am });
});
def('bear_huff', 0.5, 0.12, (v, t, p) => {
  for (const [at, vol] of [[0, 1], [0.2, 0.7]]) {
    hiss(v, t + at, { buf: 'pink', ft: 'lowpass', f: 900 * j(), to: 300, q: 0.7, dur: 0.16, a: 0.02, vol: 0.9 * vol });
    tone(v, t + at, { type: 'sawtooth', f: 70 * p, to: 50 * p, dur: 0.14, a: 0.015, vol: 0.4 * vol, dest: filt(v, 'lowpass', 420, 1) });
  }
});
def('bear_snap', 0.3, 0.12, (v, t, p) => {
  tone(v, t, { type: 'sawtooth', f: 132 * p, to: 70 * p, dur: 0.16, a: 0.01, vol: 0.9, dest: filt(v, 'bandpass', 520 * j(), 2) });
  hiss(v, t + 0.05, { f: 1900 * p, q: 1.5, dur: 0.035, a: 0.004, vol: 0.7 });
  tone(v, t + 0.05, { f: 210 * p, to: 90, dur: 0.07, vol: 0.4 });
});
/* taken off your feet (actors/taken.js; Session 3420): a great weight coming down on four feet; a body borne to the
   ground under it; jaws shut on flesh and shaken; a body driven into the ground by a fist; a limp body come to earth */
def('pounce_land', 0.6, 0.25, (v, t, p) => {
  tone(v, t, { f: 82 * p, to: 34, dur: 0.4, vol: 0.9 });
  hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 260, q: 0.6, dur: 0.45, a: 0.01, vol: 1.2 });
  hiss(v, t + 0.02, { ft: 'lowpass', f: 1400 * j(), to: 300, q: 0.6, dur: 0.16, vol: 0.5 });
});
def('tackle', 0.6, 0.15, (v, t, p) => {
  tone(v, t, { f: 120 * p, to: 44, dur: 0.22, vol: 1 });
  hiss(v, t, { ft: 'lowpass', f: 900 * j(), to: 220, q: 0.7, dur: 0.2, vol: 0.9 });
  tone(v, t + 0.03, { type: 'sawtooth', f: 190 * p, to: 110 * p, dur: 0.2, a: 0.02, vol: 0.45, dest: filt(v, 'bandpass', 700 * j(), 2.5) });
  hiss(v, t + 0.16, { buf: 'brown', ft: 'lowpass', f: 200, q: 0.5, dur: 0.3, a: 0.01, vol: 1 });
});
def('maul', 0.5, 0.1, (v, t, p) => {
  hiss(v, t, { f: 1500 * j(), to: 500, q: 1.2, dur: 0.07, a: 0.003, vol: 0.8 });
  tone(v, t, { f: 150 * p, to: 60, dur: 0.12, vol: 0.7 });
  for (let i = 0; i < 4; i++) hiss(v, t + 0.07 + i * 0.07, { buf: 'pink', f: rnd(500, 1100), q: 2, dur: 0.05, a: 0.01, vol: 0.5 - i * 0.08 });
  tone(v, t + 0.06, { type: 'sawtooth', f: 62 * p, to: 50 * p, dur: 0.34, a: 0.04, vol: 0.4, dest: filt(v, 'lowpass', 420, 1) });
});
def('body_slam', 0.9, 0.35, (v, t, p) => {
  tone(v, t, { f: 104 * p, to: 30, dur: 0.5, vol: 1 });
  hiss(v, t, { ft: 'lowpass', f: 1300, to: 160, q: 0.6, dur: 0.3, vol: 1 });
  hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 170, q: 0.5, dur: 0.8, a: 0.03, vol: 1.1 });
  hiss(v, t + 0.01, { f: 2400 * j(), q: 2, dur: 0.03, vol: 0.4 });
});
def('body_land', 0.45, 0.12, (v, t, p) => {
  tone(v, t, { f: 98 * p, to: 42, dur: 0.2, vol: 0.8 });
  hiss(v, t, { ft: 'lowpass', f: 800 * j(), to: 200, q: 0.7, dur: 0.16, vol: 0.8 });
  hiss(v, t + 0.09, { buf: 'pink', ft: 'lowpass', f: 600, to: 250, q: 0.6, dur: 0.22, a: 0.02, vol: 0.45 });
});
def('bear_groan', 1.7, 0.5, (v, t, p) => {
  const am = trem(v, t, 1.6, 15 * j(), 0.6, filt(v, 'lowpass', 520, 1.2));
  tone(v, t, { type: 'sawtooth', f: 78 * p, to: 38 * p, dur: 1.5, a: 0.1, hump: 1, vol: 0.6, dest: am });
  hiss(v, t, { buf: 'pink', f: 520, to: 200, q: 0.9, dur: 1.5, a: 0.15, hump: 1, vol: 1.1, dest: am });
});
def('undead_groan', 1.6, 0.5, (v, t, p) => {
  const am = trem(v, t, 1.5, 8.5 * j(), 0.35, filt(v, 'bandpass', 370 * j(), 6), 'sine');
  am.connect(filt(v, 'bandpass', 920 * j(), 8));
  tone(v, t, { type: 'sawtooth', f: 84 * p, to: 67 * p, dur: 1.4, a: 0.4, hump: 1, vol: 1, dest: am });
  hiss(v, t, { f: 600, to: 380, q: 2, dur: 1.5, a: 0.5, hump: 1, vol: 0.8 });
});
/* the gate's Wraith (1.11): a thin wail that climbs as it turns on you, and a long breath going out of it as it falls;
   an ember kindling in its hand (the throw's tell, heard), and the throw */
def('wraith_wail', 1.5, 0.6, (v, t, p) => {
  const am = trem(v, t, 1.4, 6.5 * j(), 0.3, filt(v, 'bandpass', 1250 * j(), 5), 'sine');
  tone(v, t, { type: 'sawtooth', f: 392 * p, to: 622 * p, dur: 1.3, a: 0.45, hump: 1, vol: 0.5, dest: am });
  tone(v, t + 0.05, { type: 'sawtooth', f: 398 * p, to: 610 * p, dur: 1.25, a: 0.5, hump: 1, vol: 0.35, dest: am });
  hiss(v, t, { f: 2600, to: 4200, q: 3, dur: 1.3, a: 0.5, hump: 1, vol: 0.35 });
});
def('wraith_sigh', 1.8, 0.6, (v, t, p) => {
  const am = trem(v, t, 1.7, 5 * j(), 0.25, filt(v, 'bandpass', 900 * j(), 4), 'sine');
  tone(v, t, { type: 'sawtooth', f: 520 * p, to: 180 * p, dur: 1.6, a: 0.12, hump: 1, vol: 0.5, dest: am });
  hiss(v, t, { f: 3200, to: 700, q: 2, dur: 1.7, a: 0.1, hump: 1, vol: 0.6 });
});
def('ember_gather', 1.0, 0.2, (v, t, p) => {
  for (let i = 0; i < 9; i++) hiss(v, t + 0.08 + i * 0.1 * j(), { ft: 'highpass', f: 2600 + i * 260, dur: 0.02, vol: 0.14 + i * 0.03 });
  tone(v, t, { f: 110 * p, to: 220 * p, dur: 0.95, a: 0.6, hump: 1, vol: 0.14 });
  hiss(v, t, { buf: 'pink', f: 500, to: 1800, q: 2, dur: 0.95, a: 0.7, hump: 1, vol: 0.4 });
});
def('ember_throw', 0.4, 0.15, (v, t, p) => {
  hiss(v, t, { buf: 'pink', f: 500 * p, to: 2200 * p, q: 1.2, dur: 0.3, a: 0.05, hump: 1, vol: 0.9 });
  tone(v, t, { f: 180 * p, to: 90, dur: 0.2, vol: 0.2 });
});
/* the fire elemental (actors/ember.js; Session 3412): it has no throat either, and what is heard of it is fire and
   stone. Waking, a roar of flame catching over stone that grinds; fire taking hold on the floor, a soft rush; a
   burst of it, a thump with a tearing edge; its flame guttering, the roar falling away to a hiss and stone
   knocking; and its end, the fire going out and the stones coming down */
def('fe_wake', 1.9, 0.5, (v, t, p) => {
  const am = trem(v, t, 1.8, 13 * j(), 0.5, filt(v, 'lowpass', 900, 0.8));
  hiss(v, t, { buf: 'pink', f: 260, to: 1500, q: 0.7, dur: 1.7, a: 0.5, hump: 1, vol: 1.4, dest: am });
  hiss(v, t, { buf: 'brown', f: 120 * p, to: 70, q: 1.2, dur: 1.5, a: 0.2, hump: 1, vol: 1.2 });
  tone(v, t, { type: 'sawtooth', f: 52 * p, to: 38 * p, dur: 1.6, a: 0.3, hump: 1, vol: 0.3, dest: am });
  for (let i = 0; i < 6; i++) hiss(v, t + 0.2 + i * 0.22 * j(), { ft: 'bandpass', f: 380 * j(), q: 3, dur: 0.05, vol: 0.5 });
});
def('fe_whoosh', 0.8, 0.25, (v, t, p) => {
  hiss(v, t, { buf: 'pink', f: 300 * p, to: 1400 * p, q: 0.9, dur: 0.7, a: 0.12, hump: 1, vol: 0.9 });
  tone(v, t, { f: 90 * p, to: 55, dur: 0.4, a: 0.05, hump: 1, vol: 0.25 });
  for (let i = 0; i < 4; i++) hiss(v, t + 0.1 + i * 0.13 * j(), { ft: 'highpass', f: 3000, dur: 0.015, vol: 0.25 });
});
def('fe_burst', 0.9, 0.45, (v, t, p) => {
  hiss(v, t, { ft: 'highpass', f: 1500, dur: 0.06, vol: 0.6 });
  hiss(v, t, { buf: 'pink', f: 1100 * p, to: 180, q: 0.7, dur: 0.6, a: 0.01, vol: 1.1 });
  tone(v, t, { f: 120 * p, to: 42, dur: 0.45, vol: 0.55 });
});
def('fe_gutter', 2.0, 0.5, (v, t, p) => {
  hiss(v, t, { buf: 'pink', f: 1600, to: 240, q: 0.8, dur: 1.1, a: 0.05, hump: 1, vol: 1.2 });
  hiss(v, t + 0.9, { ft: 'highpass', f: 4200, dur: 0.9, a: 0.1, hump: 1, vol: 0.25 });
  tone(v, t + 1.0, { type: 'sawtooth', f: 70 * p, to: 48 * p, dur: 0.9, a: 0.1, hump: 1, vol: 0.4, dest: trem(v, t + 1.0, 1, 17 * j(), 0.7, filt(v, 'lowpass', 700, 1)) });
  for (let i = 0; i < 5; i++) hiss(v, t + 0.25 + i * 0.16 * j(), { ft: 'bandpass', f: 320 * j(), q: 4, dur: 0.05, vol: 0.6 });
});
def('fe_die', 2.2, 0.5, (v, t, p) => {
  hiss(v, t, { buf: 'pink', f: 1400, to: 160, q: 0.8, dur: 1.5, a: 0.03, hump: 1, vol: 1.1 });
  hiss(v, t + 0.6, { ft: 'highpass', f: 5000, dur: 1.4, a: 0.2, hump: 1, vol: 0.2 });
  for (let i = 0; i < 9; i++) { const at = t + 0.35 + i * 0.15 * j(); hiss(v, at, { ft: 'bandpass', f: (240 + i * 25) * j(), q: 3, dur: 0.06, vol: 0.7 }); tone(v, at, { f: (95 - i * 4) * p, to: 50, dur: 0.12, vol: 0.3 }); }
});
def('boss_roar', 2, 0.6, (v, t, p) => {
  const am = trem(v, t, 1.9, 19 * j(), 0.7, filt(v, 'lowpass', 560, 1));
  tone(v, t, { type: 'sawtooth', f: 64 * p, to: 44 * p, dur: 1.8, a: 0.25, hump: 1, vol: 0.5, dest: am });
  tone(v, t, { type: 'sawtooth', f: 97 * p, to: 61 * p, dur: 1.7, a: 0.3, hump: 1, vol: 0.3, dest: am });
  tone(v, t + 0.05, { type: 'sawtooth', f: 228 * p, to: 150 * p, dur: 1.3, a: 0.3, hump: 1, vol: 0.35, dest: filt(v, 'bandpass', 1100, 3) });
  hiss(v, t, { buf: 'pink', f: 340, to: 900, q: 0.9, dur: 1.7, a: 0.35, hump: 1, vol: 1.3, dest: am });
  tone(v, t, { f: 41, dur: 1.6, a: 0.3, hump: 1, vol: 0.4 });
});
/* a big man's bellow (actors/chief.js; Session 3511): the Outlaw Chief before his rush and his sweep, and at his call */
def('bellow', 1.2, 0.5, (v, t, p) => {
  const am = trem(v, t, 1.0, 23 * j(), 0.5, filt(v, 'bandpass', 620, 1.4));
  tone(v, t, { type: 'sawtooth', f: 118 * p, to: 92 * p, dur: 0.85, a: 0.07, hump: 1, vol: 0.6, dest: am });
  tone(v, t, { type: 'sawtooth', f: 236 * p, to: 180 * p, dur: 0.8, a: 0.09, hump: 1, vol: 0.3, dest: am });
  hiss(v, t, { buf: 'pink', f: 900, to: 500, q: 1, dur: 0.8, a: 0.1, hump: 1, vol: 0.5, dest: am });
});
/* a band's horn (actors/band.js; Session 3510): two blasts of a cow's horn, the second longer and a fourth up */
def('horn', 3.6, 0.8, (v, t, p) => {
  for (const [at, f, dur] of [[0, 174, 1.1], [1.35, 233, 2.0]]) {
    const lp = filt(v, 'lowpass', 1050, 1.2);
    tone(v, t + at, { type: 'sawtooth', f: f * 0.93 * p, to: f * p, dur: 0.22, a: 0.06, vol: 0.5, dest: lp });
    tone(v, t + at + 0.2, { type: 'sawtooth', f: f * p, dur: dur, a: 0.02, hump: 1, vol: 0.55, dest: lp });
    tone(v, t + at + 0.2, { type: 'square', f: f * 2 * p, det: 6, dur: dur, a: 0.1, hump: 1, vol: 0.12, dest: lp });
    hiss(v, t + at, { buf: 'pink', f: 700, q: 1.2, dur: dur + 0.2, a: 0.1, hump: 1, vol: 0.25 });
  }
});
/* the great gate stirring (world/act-stir.js; Session 3799): one low note over a whole valley, that comes up out of the ground, stands and goes
   down again. Its fifth and its octave come in after it, a little out of tune with one another, so that it beats */
def('gate_note', 11, 0.9, (v, t, p) => {
  const lp = filt(v, 'lowpass', 420, 0.8);
  tone(v, t, { f: 49 * p, dur: 9.5, a: 1.6, hump: 1, vol: 0.85 }); tone(v, t, { f: 49.4 * p, dur: 9.2, a: 1.9, hump: 1, vol: 0.6 });
  tone(v, t + 0.5, { type: 'sawtooth', f: 73.5 * p, dur: 8.2, a: 2.2, hump: 1, vol: 0.22, dest: lp }); tone(v, t + 0.9, { type: 'sawtooth', f: 98.3 * p, dur: 7.4, a: 2.4, hump: 1, vol: 0.2, dest: lp });
  tone(v, t + 1.6, { type: 'triangle', f: 196.6 * p, dur: 5.6, a: 2, hump: 1, vol: 0.07 }); tone(v, t + 1.9, { type: 'triangle', f: 294.2 * p, dur: 5, a: 2, hump: 1, vol: 0.04 });
  hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 110, q: 0.6, dur: 8.5, a: 1.4, hump: 1, vol: 1.1 });
}, true);
def('boss_slam', 1.4, 0.5, (v, t, p) => {
  tone(v, t, { f: 96 * p, to: 28, dur: 0.75, vol: 0.8 });
  hiss(v, t, { ft: 'lowpass', f: 1600, to: 120, q: 0.6, dur: 0.5, vol: 1 });
  hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 150, q: 0.5, dur: 1.2, a: 0.05, vol: 1.2 });
  for (let i = 0; i < 6; i++) hiss(v, t + rnd(0.08, 0.8), { f: rnd(1100, 3600), q: 2.5, dur: rnd(0.03, 0.07), vol: rnd(0.2, 0.5) });
});
/* the Warden before a chain of swings, and before nothing else (actors/wardenchain.js; Session 3807): a hollow breath drawn in
   through the teeth, rising, and the club's iron dragged half a metre over stone under it */
def('boss_breath', 1.1, 0.5, (v, t, p) => {
  hiss(v, t, { buf: 'pink', f: 380 * p, to: 1500 * p, q: 2.2, dur: 0.62, a: 0.3, hump: 1, vol: 1.5 });
  tone(v, t, { type: 'sawtooth', f: 58 * p, to: 88 * p, dur: 0.6, a: 0.25, hump: 1, vol: 0.4, dest: trem(v, t, 0.7, 13 * j(), 0.6, filt(v, 'lowpass', 420, 1.5)) });
  for (let i = 0; i < 7; i++) hiss(v, t + 0.04 + i * 0.07 * j(), { f: rnd(1700, 3400), q: 4, dur: 0.07, a: 0.01, vol: rnd(0.35, 0.6) });
});
def('boss_step', 0.5, 0.35, (v, t, p) => {
  tone(v, t, { f: 82 * p, to: 36, dur: 0.32, vol: 0.65 });
  hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 650 * j(), to: 150, q: 0.6, dur: 0.22, vol: 1.2 });
  hiss(v, t + rnd(0.1, 0.25), { f: rnd(1200, 2600), q: 2.5, dur: 0.04, vol: 0.2 });
});

// world and UI
const rustle = (v, t, n, span, f0, f1, level) => {
  for (let i = 0; i < n; i++) {
    const k = i / Math.max(1, n - 1);
    hiss(v, t + k * span * rnd(0.85, 1.1), { f: (f0 + (f1 - f0) * k) * j(), q: 0.8, dur: rnd(0.03, 0.07), a: 0.012, hump: 1, vol: level * rnd(0.6, 1) });
  }
};
def('pickup', 0.3, 0.12, (v, t, p) => {
  tone(v, t, { type: 'triangle', f: 880 * p, dur: 0.16, vol: 0.14 });
  tone(v, t + 0.055, { type: 'triangle', f: 1318 * p, dur: 0.22, vol: 0.12 });
  hiss(v, t, { f: 2600, q: 1, dur: 0.05, a: 0.015, hump: 1, vol: 0.15 });
});
def('coin', 0.45, 0.15, (v, t, p) => { ring(v, t, 2640 * p, [1, 1.5, 2.33], 0.3, 0.07); ring(v, t + 0.07, 3140 * p, [1, 1.5, 2.33], 0.36, 0.06); });
def('equip', 0.3, 0.06, (v, t, p) => {
  hiss(v, t, { buf: 'pink', f: 900 * p, q: 0.8, dur: 0.13, a: 0.04, hump: 1, vol: 0.9 });
  tone(v, t + 0.08, { f: 150, to: 100, dur: 0.07, vol: 0.25 });
  ring(v, t + 0.08, 1720 * p, [1, 1.52], 0.12, 0.05);
});
/* a thing put on or taken off, by what it is made of (Session 3635; his note of 26 Dec 2026: the first piece "should look
   and feel noticeable"): cloth is a rustle and no more, leather creaks and its buckle ticks, iron rings as it settles */
def('equip_cloth', 0.3, 0.06, (v, t, p) => {
  hiss(v, t, { buf: 'pink', f: 1400 * p, q: 0.6, dur: 0.16, a: 0.05, hump: 1, vol: 0.7 });
  hiss(v, t + 0.13, { buf: 'pink', f: 900 * p, q: 0.7, dur: 0.12, a: 0.04, hump: 1, vol: 0.5 });
});
def('equip_leather', 0.3, 0.06, (v, t, p) => {
  hiss(v, t, { buf: 'pink', f: 520 * p, q: 1.4, dur: 0.2, a: 0.05, hump: 1, vol: 1 });
  tone(v, t + 0.02, { type: 'sawtooth', f: 92 * p, to: 138 * p, dur: 0.16, a: 0.03, vol: 0.09 });
  tone(v, t + 0.2, { f: 170, to: 95, dur: 0.07, vol: 0.32 });
  ring(v, t + 0.23, 2150 * p, [1, 1.52], 0.1, 0.05);
});
def('equip_iron', 0.3, 0.06, (v, t, p) => {
  hiss(v, t, { f: 3200 * p, q: 1.2, dur: 0.14, a: 0.01, hump: 1, vol: 0.3 });
  ring(v, t, 1480 * p, [1, 1.47, 2.09, 2.9], 0.32, 0.1);
  ring(v, t + 0.07, 1960 * p, [1, 1.51, 2.3], 0.26, 0.07);
  tone(v, t + 0.11, { f: 190, to: 80, dur: 0.1, vol: 0.4 });
  ring(v, t + 0.17, 2620 * p, [1, 1.6], 0.2, 0.05);
});
def('potion', 0.6, 0.1, (v, t, p) => {
  tone(v, t, { f: 520 * p, to: 190, dur: 0.035, vol: 0.2 });
  [300, 380, 470].forEach((f, i) => tone(v, t + 0.09 + i * 0.085, { f: f * p * j(), to: f * 2 * p, dur: 0.075, a: 0.012, vol: 0.14 }));
  ring(v, t + 0.36, 1568 * p, [1, 2], 0.25, 0.03);
});
/* an empty drink filled from the ground (game/drops.js; Session 3673): a stopper's knock, the glass filling (a pour whose
   note climbs as it does), and the glass rung once, over the noise of a fight */
def('flask_fill', 0.9, 0.2, (v, t, p) => {
  tone(v, t, { f: 620 * p, to: 210, dur: 0.04, vol: 0.22 });
  hiss(v, t + 0.03, { f: 900 * p, to: 2600 * p, q: 5, dur: 0.42, a: 0.05, hump: 1, vol: 0.34 });
  [330, 400, 490, 600, 735].forEach((f, i) => tone(v, t + 0.06 + i * 0.07, { f: f * p * j(), to: f * 1.7 * p, dur: 0.07, a: 0.012, vol: 0.15 }));
  ring(v, t + 0.45, 1760 * p, [1, 2.01, 2.98], 0.5, 0.1);
});
def('ui_open', 0.3, 0.04, (v, t, p) => rustle(v, t, 5, 0.18, 1800 * p, 4200 * p, 0.3));
def('ui_close', 0.25, 0.04, (v, t, p) => rustle(v, t, 4, 0.13, 3800 * p, 1700 * p, 0.26));
def('ui_tick', 0.05, 0.02, (v, t, p) => { hiss(v, t, { f: 3200 * p, q: 3, dur: 0.018, vol: 0.4 }); tone(v, t, { f: 1400 * p, to: 1000, dur: 0.016, vol: 0.05 }); });
/* the lock's own game (ui/lock.js): the lock meeting its stop, a pick breaking, the bolt going back */
def('lock_bind', 0.06, 0.02, (v, t, p) => { hiss(v, t, { f: 1900 * p, q: 4, dur: 0.02, vol: 0.45 }); tone(v, t, { f: 520 * p, to: 380, dur: 0.03, vol: 0.1 }); });
def('lock_snap', 0.25, 0.05, (v, t, p) => { hiss(v, t, { ft: 'highpass', f: 3800, dur: 0.016, vol: 0.5 }); ring(v, t, 2900 * p, [1, 1.47, 2.6], 0.22, 0.06); tone(v, t + 0.01, { f: 900 * p, to: 300, dur: 0.05, vol: 0.16 }); });
def('lock_open', 0.5, 0.1, (v, t, p) => { tone(v, t, { f: 180 * p, to: 110, dur: 0.09, vol: 0.36 }); hiss(v, t, { buf: 'pink', f: 700 * p, q: 0.8, dur: 0.08, a: 0.01, hump: 1, vol: 0.7 }); ring(v, t + 0.09, 1320 * p, [1, 1.5], 0.3, 0.05); });
def('ui_page', 0.35, 0.05, (v, t, p) => {
  hiss(v, t, { f: 1500 * p, to: 4000 * p, q: 0.9, dur: 0.22, a: 0.09, hump: 1, vol: 0.3 });
  rustle(v, t + 0.05, 3, 0.16, 2600, 3400, 0.2);
});
def('quest', 3, 0.45, (v, t, p) => [[62, 0], [69, 0.14], [76, 0.3]].forEach(([n, at]) => pluck(v, t + at, n, 0.4, p)), true);
def('levelup', 3.5, 0.5, (v, t, p) => {
  [[62, 0], [69, 0.12], [74, 0.24], [76, 0.36], [79, 0.48], [81, 0.68], [86, 0.68]].forEach(([n, at]) => pluck(v, t + at, n, 0.34, p));
  ring(v, t + 0.68, mtof(74) * p, [1, 2, 3.01], 1.8, 0.07);
  ring(v, t + 0.68, mtof(81) * p, [1, 2], 1.6, 0.05);
  [50, 57].forEach((n) => tone(v, t, { type: 'triangle', f: mtof(n) * p, dur: 2.4, a: 0.7, hump: 1, vol: 0.1 }));
}, true);
def('skillup', 2.6, 0.4, (v, t, p) => { pluck(v, t, 69, 0.36, p); pluck(v, t + 0.15, 74, 0.4, p); ring(v, t + 0.15, mtof(86) * p, [1, 2], 0.8, 0.03); }, true);
def('door', 0.6, 0.15, (v, t, p) => {
  const am = trem(v, t, 0.32, 31 * j(), 0.9, filt(v, 'bandpass', 880 * j(), 5));
  tone(v, t, { type: 'sawtooth', f: 92 * p, to: 138 * p, dur: 0.3, a: 0.1, hump: 1, vol: 0.5, dest: am });
  tone(v, t + 0.32, { f: 128 * p, to: 76, dur: 0.14, vol: 0.4 });
  hiss(v, t + 0.32, { buf: 'pink', ft: 'lowpass', f: 900, to: 300, q: 0.6, dur: 0.08, vol: 0.9 });
});
// the Old Gate's short bridge let down (world/oldgate.js; Session 3534): three seconds of planks running out off a roll,
// the rope groaning under them, and the thud as its end seats on the far stub
/* a key in an old lock, then iron run up through stone; and a slab let down into the floor (world/cryptways.js) */
def('crypt_grille', 2.4, 0.4, (v, t, p) => {
  for (const [at, f] of [[0, 900], [0.16, 640]]) { hiss(v, t + at, { buf: 'white', f: f * 3 * p, q: 3, dur: 0.04, vol: 0.5 }); tone(v, t + at, { type: 'square', f: f * p, to: f * 0.7, dur: 0.05, vol: 0.12 }); }
  for (let i = 0; i < 11; i++) { const a = t + 0.42 + i * 0.13 * (1 + 0.04 * (i % 3)); hiss(v, a, { buf: 'white', f: (2300 + (i % 3) * 260) * p, q: 5, dur: 0.05, vol: 0.34 }); tone(v, a, { type: 'triangle', f: (410 + (i % 2) * 60) * p, to: 300, dur: 0.07, vol: 0.13 }); }
  tone(v, t + 1.95, { f: 120 * p, to: 62, dur: 0.24, vol: 0.5 });
});
def('crypt_slab', 4.2, 0.5, (v, t, p) => {
  hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 340 * p, to: 210 * p, q: 0.8, dur: 3.3, a: 0.35, hump: 1, vol: 1.1 }); tone(v, t, { type: 'triangle', f: 47 * p, to: 41, dur: 3.3, a: 0.4, hump: 1, vol: 0.42 });
  for (let i = 0; i < 7; i++) hiss(v, t + 0.3 + i * 0.42, { buf: 'pink', f: (620 + (i * 137) % 260) * p, q: 2, dur: 0.12, vol: 0.32 });
  tone(v, t + 3.25, { f: 84 * p, to: 40, dur: 0.42, vol: 0.7 });
});
/* a wayshrine's hum, and the chime over a lit one (world/wayshrines.js) */
def('shrine_hum', 3.2, 0.3, (v, t, p) => { tone(v, t, { f: 98 * p, dur: 3.1, a: 1.2, hump: 1, vol: 0.1 }); tone(v, t, { f: 147.2 * p, dur: 3.0, a: 1.4, hump: 1, vol: 0.05 }); tone(v, t + 0.3, { f: 196.6 * p, dur: 2.4, a: 1.0, hump: 1, vol: 0.025 }); }, true);
def('shrine_chime', 1.8, 0.45, (v, t, p) => { tone(v, t, { type: 'triangle', f: 1174.7 * p, dur: 1.6, a: 0.004, vol: 0.05 }); tone(v, t, { f: 2349.3 * p, dur: 0.7, a: 0.003, vol: 0.02 }); tone(v, t + 0.42, { type: 'triangle', f: 1568 * p, dur: 1.3, a: 0.004, vol: 0.03 }); }, true);
def('bridge', 3.7, 0.3, (v, t, p) => {
  tone(v, t, { type: 'sawtooth', f: 58 * p, to: 96 * p, dur: 3.0, a: 0.5, hump: 1, vol: 0.16, dest: filt(v, 'bandpass', 420 * j(), 3) });
  for (let i = 0, at = 0.05; at < 3.0; i++, at += 0.2 - 0.1 * Math.sin(Math.min(1, at / 3) * Math.PI)) {
    hiss(v, t + at, { buf: 'pink', ft: 'bandpass', f: (620 + 260 * (i % 3)) * j(), to: 380, q: 2.2, dur: 0.05, vol: 0.34 });
    tone(v, t + at, { f: (170 + 30 * (i % 4)) * p * j(), to: 110, dur: 0.045, vol: 0.12 });
  }
  tone(v, t + 3.1, { f: 96 * p, to: 44, dur: 0.34, vol: 0.75 });
  hiss(v, t + 3.1, { buf: 'pink', ft: 'lowpass', f: 700, to: 180, q: 0.6, dur: 0.22, vol: 0.9 });
});
// a pen on a page (the opening, game/opening.js): a word written, in short strokes with the lift between them
def('pen', 1.9, 0.12, (v, t, p) => {
  let at = t;
  for (let i = 0; i < 9; i++) {
    const d = 0.05 + Math.random() * 0.11;
    hiss(v, at, { f: (3000 + Math.random() * 1600) * p, to: (2500 + Math.random() * 2400) * p, q: 2.4, dur: d, a: 0.014, hump: 1, vol: 0.2 });
    hiss(v, at, { buf: 'pink', ft: 'lowpass', f: 700, q: 0.7, dur: d, a: 0.014, hump: 1, vol: 0.1 });
    at += d + (i % 3 === 2 ? 0.17 : 0.04);
  }
});
def('chest', 0.9, 0.2, (v, t, p) => {
  hiss(v, t, { f: 2400 * j(), q: 3, dur: 0.02, vol: 0.5 });
  const am = trem(v, t + 0.05, 0.28, 38 * j(), 0.9, filt(v, 'bandpass', 1150 * j(), 5));
  tone(v, t + 0.05, { type: 'sawtooth', f: 120 * p, to: 185 * p, dur: 0.26, a: 0.1, hump: 1, vol: 0.45, dest: am });
  tone(v, t + 0.3, { f: 140 * p, to: 90, dur: 0.1, vol: 0.3 });
  ring(v, t + 0.34, 1175 * p, [1, 1.5, 2], 0.5, 0.04);
});
/* the Clearing Light (actors/sentinel.js; Session 3399): it has no throat, and what is heard of it is struck glass and
   bronze. Waking, a chord of thin bells going up; light gathering in it, a tone that climbs; a mark set on the floor,
   two small notes; the mark burning, a crack with a bright ring in it; the blink, a quick chirp upward; the beam, a
   hard held note that beats; and its end, the bells going down and out */
def('sn_wake', 1.6, 0.6, (v, t, p) => { [74, 81, 86, 93].forEach((n, i) => ring(v, t + i * 0.09, mtof(n) * p, [1, 2.76, 5.4], 1.2, 0.07)); hiss(v, t, { f: 5000, to: 9000, q: 2, dur: 0.9, a: 0.4, hump: 1, vol: 0.1 }); });
def('sn_gather', 1.0, 0.3, (v, t, p) => { tone(v, t, { f: 587 * p, to: 1175 * p, dur: 0.9, a: 0.6, hump: 1, vol: 0.09 }); tone(v, t, { type: 'triangle', f: 880 * p, to: 1760 * p, dur: 0.9, a: 0.7, hump: 1, vol: 0.04 }); hiss(v, t, { f: 3000, to: 7000, q: 4, dur: 0.9, a: 0.7, hump: 1, vol: 0.14 }); });
def('sn_brand', 0.7, 0.4, (v, t, p) => { ring(v, t, 1568 * p, [1, 2.76], 0.5, 0.06); ring(v, t + 0.11, 1175 * p, [1, 2.76], 0.55, 0.06); });
def('sn_flare', 0.8, 0.45, (v, t, p) => { hiss(v, t, { ft: 'highpass', f: 1800, dur: 0.07, vol: 0.7 }); hiss(v, t, { buf: 'pink', f: 900 * p, to: 200, q: 0.8, dur: 0.4, a: 0.01, vol: 0.6 }); ring(v, t, 1319 * p, [1, 1.5, 2.76], 0.6, 0.07); tone(v, t, { f: 150 * p, to: 60, dur: 0.3, vol: 0.3 }); });
def('sn_blink', 0.6, 0.3, (v, t, p) => { tone(v, t, { type: 'triangle', f: 440 * p, to: 2640 * p, dur: 0.5, a: 0.3, hump: 1, vol: 0.1 }); hiss(v, t, { f: 1500, to: 8000, q: 3, dur: 0.5, a: 0.35, hump: 1, vol: 0.3 }); });
def('sn_beam', 1.7, 0.4, (v, t, p) => { const am = trem(v, t, 1.6, 31 * j(), 0.5, filt(v, 'bandpass', 1900 * j(), 2), 'sine'); tone(v, t, { type: 'sawtooth', f: 392 * p, to: 415 * p, dur: 1.55, a: 0.05, hump: 1, vol: 0.4, dest: am }); tone(v, t, { type: 'sawtooth', f: 588 * p, to: 622 * p, dur: 1.55, a: 0.05, hump: 1, vol: 0.25, dest: am }); hiss(v, t, { f: 6000, q: 1.5, dur: 1.5, a: 0.05, hump: 1, vol: 0.12 }); });
def('sn_die', 2.2, 0.6, (v, t, p) => { [93, 86, 81, 74, 62].forEach((n, i) => ring(v, t + i * 0.16, mtof(n) * p, [1, 2.76, 5.4], 1.3, 0.07)); tone(v, t, { f: 880 * p, to: 110 * p, dur: 1.4, a: 0.02, hump: 1, vol: 0.08 }); });
/* the gargoyle (actors/gargoyle.js; Session 3410): stone and wind. Waking, rock splitting over a low growl; its cry
   before a dive, a dry scream going up; a wingbeat, a soft heavy push of air; turning to stone, a slow grind that
   closes; and its end, the grind and a fall of rubble */
def('gg_wake', 1.7, 0.5, (v, t, p) => {
  for (let i = 0; i < 7; i++) hiss(v, t + rnd(0, 0.7), { f: rnd(700, 2600), q: 3, dur: rnd(0.03, 0.09), vol: rnd(0.3, 0.7) });
  hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 220, q: 0.6, dur: 1.1, a: 0.05, vol: 1 });
  const am = trem(v, t + 0.5, 1.1, 23 * j(), 0.7, filt(v, 'lowpass', 620, 1));
  tone(v, t + 0.5, { type: 'sawtooth', f: 88 * p, to: 60 * p, dur: 1.05, a: 0.2, hump: 1, vol: 0.45, dest: am });
  hiss(v, t + 0.5, { buf: 'pink', f: 500, to: 1100, q: 1, dur: 1, a: 0.3, hump: 1, vol: 0.8, dest: am });
});
def('gg_shriek', 1.0, 0.45, (v, t, p) => {
  const am = trem(v, t, 0.9, 47 * j(), 0.55, filt(v, 'bandpass', 2100 * j(), 1.4));
  tone(v, t, { type: 'sawtooth', f: 520 * p, to: 1480 * p, dur: 0.55, a: 0.05, vol: 0.5, dest: am });
  tone(v, t + 0.5, { type: 'sawtooth', f: 1480 * p, to: 1180 * p, dur: 0.38, a: 0.01, vol: 0.45, dest: am });
  hiss(v, t, { f: 3200 * j(), q: 1.1, dur: 0.85, a: 0.1, hump: 1, vol: 0.4, dest: am });
});
def('gg_wing', 0.5, 0.25, (v, t, p) => { hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 900 * p, to: 180, q: 0.5, dur: 0.42, a: 0.09, hump: 1, vol: 1.1 }); tone(v, t, { f: 70 * p, to: 44, dur: 0.3, a: 0.06, hump: 1, vol: 0.3 }); });
def('gg_stone', 1.2, 0.4, (v, t, p) => {
  const am = trem(v, t, 1.1, 31 * j(), 0.8, filt(v, 'bandpass', 480 * j(), 1.2));
  hiss(v, t, { buf: 'brown', f: 900, to: 260, q: 0.8, dur: 1.05, a: 0.1, hump: 1, vol: 1.6, dest: am });
  tone(v, t + 0.95, { f: 120 * p, to: 50, dur: 0.16, vol: 0.5 }); hiss(v, t + 0.95, { f: 1800, q: 2, dur: 0.05, vol: 0.5 });
});
def('gg_die', 2.2, 0.55, (v, t, p) => {
  const am = trem(v, t, 1.2, 27 * j(), 0.8, filt(v, 'bandpass', 520 * j(), 1.1));
  tone(v, t, { type: 'sawtooth', f: 300 * p, to: 70 * p, dur: 1.1, a: 0.03, hump: 1, vol: 0.4, dest: am });
  hiss(v, t, { buf: 'brown', f: 800, to: 200, q: 0.8, dur: 1.2, a: 0.05, hump: 1, vol: 1.5, dest: am });
  for (let i = 0; i < 12; i++) hiss(v, t + rnd(0.5, 1.9), { f: rnd(500, 2400), q: 2.5, dur: rnd(0.03, 0.08), vol: rnd(0.2, 0.6) });
  tone(v, t + 0.6, { f: 90 * p, to: 30, dur: 0.6, vol: 0.6 });
});
// The seal: a suspended fourth of bells that resolves to the major. The tear: the same weight, soured and falling.
def('sigil_seal', 2.6, 0.6, (v, t, p) => {
  [74, 79, 81].forEach((n, i) => ring(v, t + i * 0.05, mtof(n) * p, [1, 2, 3.01], 1.2, 0.07));
  [74, 78, 81, 86].forEach((n, i) => ring(v, t + 0.5 + i * 0.04, mtof(n) * p, [1, 2, 3.01, 4.2], 2, 0.085));
  tone(v, t, { f: mtof(50) * p, dur: 2.5, a: 0.5, hump: 1, vol: 0.12 });
  hiss(v, t + 0.45, { f: 6000, to: 9000, q: 2, dur: 0.6, a: 0.1, hump: 1, vol: 0.08 });
}, true);
def('sigil_tear', 2.6, 0.6, (v, t, p) => {
  const lp = filt(v, 'lowpass', 950, 2);
  lp.frequency.setValueAtTime(950, t); lp.frequency.exponentialRampToValueAtTime(220, t + 2.3);
  for (const [f, det] of [[220, -18], [220, 16], [311, -11], [311, 21]]) tone(v, t, { type: 'sawtooth', f: f * p, to: f * p * 0.47, det, dur: 2.4, a: 0.08, hump: 1, vol: 0.11, dest: lp });
  ring(v, t, 233 * p, [1, 1.41, 2.09, 2.9], 1.6, 0.1);
  tone(v, t, { type: 'sawtooth', f: 55 * p, to: 41 * p, dur: 2.4, a: 0.6, hump: 1, vol: 0.5, dest: trem(v, t, 2.5, 23 * j(), 0.8, filt(v, 'lowpass', 320, 1)) });
  hiss(v, t, { f: 2200, to: 180, q: 1.5, dur: 2.2, a: 0.1, hump: 1, vol: 0.4 });
}, true);
def('gate_hum', 2.1, 0.5, (v, t, p) => {
  [[36.71, 0.3], [73.42, 0.3], [110.6, 0.12], [77.8, 0.08]].forEach(([f, level]) => tone(v, t, { f: f * p, dur: 2, a: 1.1, hump: 1, vol: level }));
  const lp = filt(v, 'lowpass', 160, 1.5);
  lp.frequency.setValueAtTime(160, t); lp.frequency.linearRampToValueAtTime(420, t + 1.1); lp.frequency.linearRampToValueAtTime(150, t + 2);
  tone(v, t, { type: 'sawtooth', f: 73.42 * p, det: 9, dur: 2, a: 1.1, hump: 1, vol: 0.25, dest: lp });
}, true);
def('bell', 4.2, 0.55, (v, t, p) => { ring(v, t, 293.66 * p, [1, 0.5, 2, 1.2, 1.5, 3, 4.2], 4, 0.2); hiss(v, t, { f: 2500, q: 1, dur: 0.04, vol: 0.3 }); }, true);
/* Bram's hammer on the iron. (There were two of this name, and the later is the one that has always been heard; Session 3864) */
def('anvil', 0.9, 0.3, (v, t, p) => {
  ring(v, t, 2080 * p, [1, 1.34, 2.21, 2.93], 0.8, 0.09);
  hiss(v, t, { ft: 'highpass', f: 4200, dur: 0.012, vol: 0.35 });
  tone(v, t, { f: 310 * p, to: 180, dur: 0.05, vol: 0.3 });
});
def('deny', 0.25, 0.04, (v, t, p) => [0, 0.11].forEach((at) => {
  tone(v, t + at, { f: 215 * p, to: 172 * p, dur: 0.07, vol: 0.25 });
  hiss(v, t + at, { ft: 'lowpass', f: 700, q: 0.5, dur: 0.02, vol: 0.4 });
}));

// ───────────────────────────── ambience ─────────────────────────────
// A layer is a gain (`in`) that follows the mix, a looped bed built when first wanted and torn down once it has
// faded right out, and for some an event (a gust, a bird, an owl, a drip) rolled from update().

function loopSrc(buf, dest, rate = 1) {
  const s = ctx.createBufferSource();
  s.buffer = buf; s.loop = true; s.playbackRate.value = rate;
  s.connect(dest); s.start(0, Math.random() * buf.duration * 0.9);
  return s;
}
function lfo(rate, depth, param) {
  const o = ctx.createOscillator();
  o.frequency.value = rate; o.connect(gainTo(depth, param)); o.start();
  return o;
}

function buildWind(root, L) {
  const gusts = gainTo(0.55, root), body = biq('bandpass', 420, 0.7, gusts), whis = biq('bandpass', 1400, 4, gainTo(0.1, gusts));
  const src = loopSrc(NOISE.pink, body);
  src.connect(whis);
  L.gust = gusts.gain; L.tone = body.frequency; L.whis = whis.frequency;
  return [src, lfo(0.09, 0.15, gusts.gain), lfo(0.23, 60, body.frequency)];
}
function buildRiver(root) {
  const bed = biq('lowpass', 2800, 0.3, root), rush = loopSrc(NOISE.pink, gainTo(0.9, biq('highpass', 260, 0.3, bed)), 1.2);
  const band = biq('bandpass', 900, 1.4, root), babble = gainTo(0.35, band);
  return [rush, loopSrc(NOISE.white, babble, 0.8), lfo(0.21, 0.18, babble.gain), lfo(0.067, 260, band.frequency), lfo(0.13, 500, bed.frequency)];
}
/* Rain (Session 3338; owed since the weather of Session 3311): a steady hiss of drops in the air over the duller
   patter of them on the ground, each swelling a little and not together, as a shower does. It is a bed of the open
   air, so in a room it comes through the wall as its patter alone (ROOM), which is rain on a roof. */
function buildRain(root) {
  const hiss = biq('highpass', 3200, 0.4, gainTo(0.34, root)), patter = biq('bandpass', 1100, 0.5, gainTo(0.6, root)), low = biq('lowpass', 380, 0.4, gainTo(0.3, root));
  return [loopSrc(NOISE.white, hiss, 1.1), loopSrc(NOISE.pink, patter, 0.9), loopSrc(NOISE.brown, low), lfo(0.13, 0.07, root.gain), lfo(0.19, 240, patter.frequency), lfo(0.31, 500, hiss.frequency)];
}
function buildNight(root) {
  if (!cache.crickets) cache.crickets = [cricketBuf(4300, 3, 0.022, 0.61), cricketBuf(4760, 2, 0.031, 0.97), cricketBuf(3900, 7, 0.048, 2.3)];
  const out = cache.crickets.map((buf, i) => loopSrc(buf, panTo([-0.5, 0.45, 0.05][i], gainTo([0.3, 0.22, 0.16][i], root))));
  out.push(loopSrc(NOISE.pink, gainTo(0.06, biq('lowpass', 500, 0.3, root))));
  return out;
}
/* HUM: how much of the hum and the rumble under the ground reaches the mix. It was 1, and by the meter the loudest thing
   in the game that plays without stopping: level with the dead's groan at eight metres and 17 dB over your own footstep
   on stone. Now it is level with that footstep, as the river on its bank is with a footstep on grass (his "Yes, bring
   it down", 9 Dec). A first guess; halfway back is 0.375. The drips do not pass through it and are as they were */
const HUM = 0.14;
function buildCave(root) {
  const bed = gainTo(HUM, root), hum = gainTo(0.35, bed);
  const out = [[36.71, 0.5], [73.6, 0.3], [110.3, 0.1]].map(([f, level]) => { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(gainTo(level, hum)); o.start(); return o; });
  out.push(loopSrc(NOISE.brown, biq('lowpass', 160, 0.5, gainTo(0.8, bed))), lfo(0.05, 0.12, hum.gain));
  return out;
}
/* Under rock (UNDER, above). A cave's air: a low breath in the passage, slow and never level, a tone in it as a bottle
   has when air goes over its mouth, and the weight of the rock under both. A burial chamber's: the weight alone, and
   little of it, which is as near to nothing as a bed can be and still tell you the wind has gone */
function buildRock(root) {
  const air = biq('bandpass', 190, 0.8, gainTo(0.6, root)), note = biq('bandpass', 116, 7, gainTo(0.55, root)), low = biq('lowpass', 90, 0.5, gainTo(0.8, root));
  const src = loopSrc(NOISE.pink, air, 0.6); src.connect(note);
  return [src, loopSrc(NOISE.brown, low), lfo(0.06, 0.2, root.gain), lfo(0.041, 45, air.frequency), lfo(0.027, 6, note.frequency)];
}
function buildTomb(root) { return [loopSrc(NOISE.brown, biq('lowpass', 70, 0.5, gainTo(0.6, root)))]; }
function buildFire(root) {
  if (!cache.crackle) cache.crackle = crackleBuf(5.3);
  const roar = gainTo(0.5, root);
  return [loopSrc(cache.crackle, biq('bandpass', 2400, 0.5, gainTo(0.9, root))), loopSrc(NOISE.brown, biq('lowpass', 420, 0.4, roar)), lfo(0.37, 0.12, roar.gain), lfo(1.3, 0.06, roar.gain)];
}
/* A place's own sound (Session 3245; the list he passed on 15 Dec: "each place its own, the falls, the forge at work,
   the Crown's camp, the gate heard over the hill"). Three more beds, each asked by how far you stand from its place
   (game/play.js). The forge's is no bed: it is Bram's hammer, an effect at each blow he strikes (`anvil`).
   The falls: the weight of the water under the hiss of its spray, each swelling slowly and not together. */
function buildFalls(root) {
  const low = biq('lowpass', 420, 0.4, gainTo(0.9, root)), spray = biq('bandpass', 2600, 0.5, gainTo(0.3, root)), mid = biq('bandpass', 900, 0.6, gainTo(0.5, root));
  return [loopSrc(NOISE.brown, low), loopSrc(NOISE.white, spray, 0.9), loopSrc(NOISE.pink, mid, 1.1), lfo(0.11, 70, low.frequency), lfo(0.17, 400, spray.frequency), lfo(0.07, 0.08, root.gain)];
}
/* Rising air (game/lifts.js; his note of 22 Dec 2026: "There is no sound effect here", of a thing he pictured as "a
   gentle tornado"): a column of air going up and round. A low breath that swells and sinks as the turn comes by, and a
   thin high thread over it that wanders, as wind does in a chimney. No gusts: it is steady, which is how it is told
   from the weather */
function buildLift(root) {
  const low = biq('bandpass', 260, 0.7, gainTo(0.9, root)), high = biq('bandpass', 1500, 2.2, gainTo(0.22, root)), swell = gainTo(0.6, root), body = biq('lowpass', 520, 0.5, swell);
  return [loopSrc(NOISE.pink, low, 0.8), loopSrc(NOISE.white, high, 1.1), loopSrc(NOISE.brown, body), lfo(0.43, 0.25, swell.gain), lfo(0.19, 90, low.frequency), lfo(0.31, 420, high.frequency), lfo(0.07, 0.06, root.gain)];
}
/* The Crown's camp: its canvas and its banners in the wind, a flutter that comes and goes, and now and then a tent's
   wall snapping taut or a guy rope taking the strain (`slap`). */
function buildCamp(root) {
  const flut = gainTo(0.5, root), cloth = biq('bandpass', 520, 0.8, flut);
  return [loopSrc(NOISE.pink, cloth, 0.8), lfo(7.3, 0.2, flut.gain), lfo(11.9, 0.11, flut.gain), lfo(0.13, 0.18, flut.gain), lfo(0.31, 120, cloth.frequency)];
}
/* The gate, from outside: the hum under the ground coming up through the hill. The hall's own notes (buildCave), the
   lowest left out since no small speaker carries it, each doubled a little off itself so that it throbs, slowly. */
function buildGate(root) {
  const hum = gainTo(0.5, root), out = [];
  for (const [f, level] of [[73.6, 0.5], [74.5, 0.4], [110.3, 0.3], [111.5, 0.22], [147.2, 0.07], [220.6, 0.035]]) { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(gainTo(level, hum)); o.start(); out.push(o); }
  out.push(loopSrc(NOISE.brown, biq('lowpass', 140, 0.5, gainTo(0.5, root))), lfo(0.05, 0.1, hum.gain));
  return out;
}

// Each event plays at `t` and returns the seconds until the next.
function slap(L, t) {
  const pan = rnd(-0.8, 0.8);
  if (Math.random() < 0.3) { const f = rnd(190, 260); chirps(L, t, [[0, f, f * 1.12, 0.16], [0.2, f * 1.1, f * 0.94, 0.22]], rnd(0.05, 0.09), pan); return rnd(4, 11); }
  const v = voice(L, t, 0.4, { pan });
  hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 1500 * j(), to: 420, dur: 0.09, vol: rnd(0.35, 0.7), a: 0.002 });
  hiss(v, t + 0.05, { buf: 'pink', f: 600 * j(), q: 0.7, dur: 0.28, vol: 0.14, a: 0.04, hump: 1 });
  return rnd(2, 8);
}
function gust(L, t) {
  if (!L.srcs) return 1;
  const s = Math.random(), tc = rnd(0.7, 1.8);
  L.gust.setTargetAtTime(0.3 + 0.7 * s, t, tc); L.tone.setTargetAtTime(300 + 480 * s, t, tc); L.whis.setTargetAtTime(1000 + 1300 * s, t, tc);
  return rnd(1.5, 5);
}
const BIRDS = [
  // two notes see-sawing, like a tit
  () => { const a = rnd(3800, 4400), b = a * 0.78, out = []; for (let i = 0, n = irnd(2, 4); i < n; i++) out.push([i * 0.3, a, a * 0.98, 0.1], [i * 0.3 + 0.14, b, b * 0.98, 0.11]); return out; },
  // a quick run of scattered notes, like a warbler
  () => { const out = []; for (let i = 0, at = 0, n = irnd(6, 12); i < n; i++) { const gap = rnd(0.07, 0.13), f = rnd(2600, 5200); out.push([at, f, f * rnd(0.8, 1.25), gap * rnd(0.5, 0.85)]); at += gap; } return out; },
  // whistles that slur downward, each a little lower
  () => { const f = rnd(2800, 3600); return Array.from({ length: irnd(2, 4) }, (_, i) => [i * 0.32, f * (1 - i * 0.06), f * 0.72 * (1 - i * 0.06), 0.2]); },
  // a dry trill, like a wren
  () => { const f = rnd(4600, 5600); return Array.from({ length: irnd(10, 18) }, (_, i) => [i * 0.045, f, f * 0.9, 0.03]); },
];
function birdCall(L, t) {
  const cuckoo = Math.random() < 0.04;
  chirps(L, t, cuckoo ? [[0, 660, 650, 0.22], [0.42, 523, 515, 0.3]] : pick(BIRDS)(), (cuckoo ? 0.07 : 0.11) * rnd(0.35, 1), rnd(-0.8, 0.8));
  return rnd(0.7, 3.6) / (0.35 + L.cur);
}
function owl(L, t) {
  const f = rnd(330, 390);
  chirps(L, t, [[0, f, f * 0.93, 0.34], [0.72, f * 0.98, f * 0.92, 0.2], [0.98, f, f * 0.9, 0.5]], 0.16, rnd(-0.7, 0.7));
  return rnd(14, 40);
}
function drip(L, t) {
  const f = rnd(700, 1500), notes = [[0, f, f * 1.9, 0.05]];
  if (Math.random() < 0.3) notes.push([rnd(0.09, 0.2), f * 1.2, f * 2.1, 0.04]);
  chirps(L, t, notes, rnd(0.1, 0.25), rnd(-0.8, 0.8));
  return rnd(0.7, 4.5);
}

/* a cave's drip: one drop into standing water, now and then two, seconds apart and never evenly (UNDER) */
function slowDrip(L, t) {
  const f = rnd(600, 1300), notes = [[0, f, f * 1.9, 0.055]];
  if (Math.random() < 0.25) notes.push([rnd(0.12, 0.3), f * 1.25, f * 2.1, 0.04]);
  chirps(L, t, notes, rnd(0.35, 0.8), rnd(-0.8, 0.8));
  return Math.random() < 0.2 ? rnd(0.6, 1.6) : rnd(2.5, 11);
}

// level: the layer's gain at mix 1. wet: its share of the hall. clock: seconds before its first event.
// The wind and the river are beds, and sit under what tells you something: a blow, your own step, a wolf's voice.
// They were 0.9 and 0.5, and on its bank the river was louder at the ear than a blow landing and 15 dB over your own
// footsteps (his note of 9 Dec: "very loud compared to other effects"). First guesses, both
const AMB = {
  wind:  { level: 0.22, wet: 0.05, build: buildWind, event: gust, clock: 1 },
  birds: { level: 1,    wet: 0.3,  event: birdCall, clock: 1.5 },
  river: { level: 0.08, wet: 0.04, build: buildRiver },
  night: { level: 0.5,  wet: 0.25, build: buildNight, event: owl, clock: 9 },
  cave:  { level: 0.6,  wet: 0.8,  build: buildCave, event: drip, clock: 2 },
  /* under rock (UNDER): asked for by that rule alone, never by the mix. First guesses, not yet heard by anyone: a
     cave's air under the wind's level in the open, its drips as loud as the nave's; a chamber's a third of that */
  rock:  { level: 0.16, wet: 0.7,  build: buildRock, event: slowDrip, clock: 3 },
  tomb:  { level: 0.06, wet: 0,    build: buildTomb },
  fire:  { level: 0.55, wet: 0.06, build: buildFire },
  /* first guesses, all three, set by the meter: the falls at their foot 6 dB over the river on its bank and under a
     blow landing; the camp's canvas level with the river; the gate at its door level with the hum inside it, so that
     going in is no step down */
  falls: { level: 0.17, wet: 0.2,  build: buildFalls },
  camp:  { level: 0.2,  wet: 0.05, build: buildCamp, event: slap, clock: 2 },
  gate:  { level: 0.055, wet: 0.5, build: buildGate },
  /* the Old Gate's hall, inside (core/gale.js; Session 3490). A first guess, not yet heard by anyone: on the floor a little under the wind on an open hill */
  gale:  { level: 0.17, wet: 0.45, build: (root) => buildGale(root, { ctx, biq, gainTo, loopSrc, lfo, NOISE }) },
  /* Ironhaven's furnace, quays, beacon and wall, one bed (core/ironsounds.js; Session 3568). A first guess, not yet heard by anyone: every part of it under the wind on an open hill */
  iron:  { level: 0.1, wet: 0.1, build: (root) => buildIron(root, { ctx, biq, gainTo, loopSrc, lfo, NOISE, crackle: crackleBuf }) },
  /* the Crypt of Embers (core/embersounds.js; Session 3618): a hearth, and the wind in a way that is shut. First guesses, heard by nobody yet */
  embers: { level: 0.24, wet: 0.35, build: (root) => buildEmbers(root, { biq, gainTo, loopSrc, lfo, NOISE, crackle: crackleBuf }) },
  shutwind: { level: 0.16, wet: 0.5, build: (root) => buildShutwind(root, { biq, gainTo, loopSrc, lfo, NOISE }) },
  /* the Furnace House from within (core/furnacesounds.js; Session 3584). Twice what it was (Session 3621; his note: "an industrial site, should sound a bit more intense"): by the meter 5 dB more of it on the floor and 9 at the hammer's blow */
  furnace: { level: 0.2, wet: 0.3, build: (root) => buildFurnace(root, { ctx, biq, gainTo, loopSrc, lfo, NOISE, crackle: crackleBuf }) },
  /* a first guess, not yet heard by anyone: a downpour a little over the river on its bank and well under the falls */
  rain:  { level: 0.11, wet: 0.08, build: buildRain },
  /* the same rain on the roof you stand under (core/roofrain.js; Session 3519). A first guess, not yet heard by anyone: a little under the open air's rain, and it is not of the open air, so no wall muffles it */
  roof:  { level: 0.1, wet: 0.12, build: (root) => buildRoof(root, { ctx, biq, gainTo, loopSrc, lfo, NOISE }) },
  /* a first guess, not yet heard by anyone: inside a column, level with the river on its bank */
  lift:  { level: 0.14, wet: 0.1, build: buildLift },
};
AMB_KEYS.splice(AMB_KEYS.indexOf('lift'), 0, 'gale'); ambWant.gale = 0;
AMB_KEYS.splice(AMB_KEYS.indexOf('lift'), 0, 'iron'); ambWant.iron = 0; OUTSIDE.push('iron');   /* the city's bed: of the open air, so a room's wall holds it out */
AMB_KEYS.splice(AMB_KEYS.indexOf('lift'), 0, 'embers', 'shutwind'); ambWant.embers = ambWant.shutwind = 0;
AMB_KEYS.splice(AMB_KEYS.indexOf('lift'), 0, 'furnace'); ambWant.furnace = 0;
AMB_KEYS.splice(AMB_KEYS.indexOf('lift'), 0, 'roof'); ambWant.roof = 0;   /* (and rain on a roof, on its own line likewise) */   /* (a line of its own: the two lists above are one line each, and everyone's) */

/* a bed that comes after the start, from a file that is fetched later (Session 3733; core/coastsounds.js): the same row as those above,
   with `open` if it is of the open air. Its `build` is handed the parts as theirs are */
KIT.bed = (key, { open, ...row }) => {
  if (AMB[key]) return; AMB[key] = { ...row, build: (root) => row.build(root, { ctx, biq, gainTo, loopSrc, lfo, NOISE }) };
  AMB_KEYS.splice(AMB_KEYS.indexOf('lift'), 0, key); ambWant[key] = 0; if (open) OUTSIDE.push(key); if (ctx) seatBed(key);
};
/* a held sound that comes with a creature of its own (Session 3793; actors/leviathan-sounds.js): a row of HELD, its `build` handed the parts as a bed's are */
KIT.held = (key, row) => { if (HELD[key]) return; HELD[key] = { ...row, build: (root, L) => row.build(root, L, { ctx, biq, gainTo, loopSrc, lfo, NOISE }), want: 0, k: 0, cur: 0, sent: 0, sentK: -1, asked: -9, srcs: null, root: null, in: null }; HELD_KEYS.push(key); if (ctx) seatHeld(key); };
function seatHeld(k) { const L = HELD[k]; L.in = gainTo(0, bus.sfx.in); L.in.connect(gainTo(L.wet, bus.sfx.rev)); L.srcs = L.root = null; L.sent = 0; L.cur = 0; }
function seatBed(k) { const L = AMB[k], out = OUTSIDE.includes(k); L.cur = 0; L.sent = 0; L.in = gainTo(0, out ? walls : bus.ambience.in); L.in.connect(gainTo(L.wet, out ? outSend : bus.ambience.rev)); }

function applyAmbience() {
  const now = ctx.currentTime;
  for (const k of AMB_KEYS) {
    const L = AMB[k], w = ambWant[k];
    if (w > 0 && !L.srcs && L.build) { L.root = gainTo(1, L.in); L.srcs = L.build(L.root, L); }
    if (w === L.sent || (Math.abs(w - L.sent) < 0.004 && w > 0 && w < 1)) continue;
    L.in.gain.setTargetAtTime(w * L.level, now, 0.5);
    L.sent = w;
  }
}

function tickAmbience(dt, now) {
  const k = 1 - Math.exp(-dt / 0.5);
  for (const key of AMB_KEYS) {
    const L = AMB[key], w = ambWant[key];
    L.cur += (w - L.cur) * k;
    if (L.srcs && w === 0 && L.cur < 0.003) {
      for (const s of L.srcs) { try { s.stop(); } catch (e) { /* already stopped */ } }
      L.root.disconnect(); L.srcs = L.root = null;
    }
    if (!L.event || L.cur < 0.03 || (L.clock -= dt) > 0) continue;
    L.clock = L.event(L, now + 0.03);
  }
}

// ───────────────────────────── held sounds ─────────────────────────────
// A sound that lasts for as long as the player keeps something up: a great leap being gathered, and the air going by
// under the glide (his note of 20 Dec 2026: "some sort of soft 'charging' or 'charged' sound effect to indicate you are
// charging up energy", and "a really soft sound to accompany the glide"). Each is a small graph on the effects' bus,
// built when it is first asked for and taken down when it has been silent a moment. `Sound.hold(name, level, k)` is
// called every frame that it should sound: a frame that does not ask is the end of it (HELD_FOR), so a pause, a death
// or a fade never leaves one ringing. `k`, 0 to 1, is how full the charge is, or how fast the air goes by.
const HELD_FOR = 0.3;
const CHARGE = { lo: 110, hi: 392, air: [900, 3600], beat: [4, 9] };   // the hum's pitch empty and full; its breath; its flutter
const HELD = {
  charge: { level: 0.095, wet: 0.4, fade: 0.07, build: buildCharge, tone: toneCharge },
  tide:   { level: 0.3, wet: 0.3, fade: 0.6, build: buildVaultTide, tone: toneTide },   /* the Vault’s water going or coming, and its falls (Session 3619) */
  fallwater: { level: 0.16, wet: 0.35, fade: 0.6, build: buildVaultTide, tone: toneTide },
  bellhum: { level: 0.05, wet: 0.5, fade: 0.9, build: (root, L) => buildHum(root, L, { gainTo, tones: (list, to) => list.map(([f, k]) => { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(gainTo(k, to)); o.start(); return o; }) }), tone: () => {} },   /* (Session 3619) */
  gatehum: { level: 0.1, wet: 0.5, fade: 0.9, build: (root, L) => buildGateHum(root, L, { gainTo, biq, loopSrc, NOISE, tones: (list, to) => list.map(([f, k]) => { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(gainTo(k, to)); o.start(); return o; }) }), tone: () => {} },   /* (water's great gate; Session 3833) */
  glide:  { level: 0.09, wet: 0.08, fade: 0.3, build: buildGlide, tone: toneGlide },
  hull:   { level: 0.2, wet: 0.08, fade: 0.4, build: (root, L) => buildHull(root, L, { biq, gainTo, loopSrc, lfo, NOISE }), tone: toneHull },   /* the water along a ship's side, on her test links (Session 3698) */
  skate:  { level: 0.075, wet: 0.05, fade: 0.08, build: buildSkate, tone: toneSkate },   /* a blade on ice, and the dark worn as a cloak: the schools' test links alone (Session 3602) */
  deep:   { level: 0.2, wet: 0.1, fade: 0.25, build: buildDeep, tone: toneDeep },   /* under water, and the power that throws you through it: the diving test's links alone (Session 3614) */
  spear:  { level: 0.17, wet: 0.2, fade: 0.1, build: buildSpear, tone: () => {} },
  slide_rope: { level: 0.16, wet: 0.06, fade: 0.06, build: (r, L) => buildSlide(r, L, 1250, 31), tone: toneSlide },   /* a rope, and a ladder's poles, running through the hands (Session 3986) */
  slide_pole: { level: 0.17, wet: 0.06, fade: 0.06, build: (r, L) => buildSlide(r, L, 620, 19), tone: toneSlide },
  cloak:  { level: 0.1, wet: 0.35, fade: 0.4, build: buildCloak, tone: () => {} },
};
const HELD_KEYS = Object.keys(HELD);
for (const k of HELD_KEYS) Object.assign(HELD[k], { want: 0, k: 0, cur: 0, sent: 0, sentK: -1, asked: -9, srcs: null, root: null, in: null });

/* a hum of two sines a hair apart, so it beats, with an octave over it and a breath of air above: all of it rises as the
   charge fills, and the beating quickens with it */
function buildCharge(root, L) {
  const hum = gainTo(0.5, root), air = biq('bandpass', CHARGE.air[0], 1.1, gainTo(0.5, root)), out = [];
  L.osc = [];
  for (const [mul, level, type] of [[1, 0.5, 'sine'], [1.007, 0.42, 'sine'], [2.004, 0.1, 'triangle'], [3.01, 0.03, 'sine']]) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = CHARGE.lo * mul; o.connect(gainTo(level, hum)); o.start(); L.osc.push([o, mul]); out.push(o);
  }
  const flutter = lfo(CHARGE.beat[0], 0.1, hum.gain);
  L.flutter = flutter.frequency; L.air = air.frequency; L.airQ = air.Q;
  out.push(loopSrc(NOISE.pink, air), flutter);
  return out;
}
function toneCharge(L, k, now) {
  const f = CHARGE.lo * (CHARGE.hi / CHARGE.lo) ** k;
  for (const [o, mul] of L.osc) o.frequency.setTargetAtTime(f * mul, now, 0.06);
  L.air.setTargetAtTime(CHARGE.air[0] * (CHARGE.air[1] / CHARGE.air[0]) ** k, now, 0.06);
  L.flutter.setTargetAtTime(CHARGE.beat[0] + (CHARGE.beat[1] - CHARGE.beat[0]) * k, now, 0.1);
}
/* air going by: one band of pink noise that the speed opens, a thread of hiss over it, and a slow unevenness, as a
   cloak has in the wind */
function buildGlide(root, L) {
  const body = biq('bandpass', 420, 0.6, root), src = loopSrc(NOISE.pink, body, 0.9);
  src.connect(biq('highpass', 2600, 0.4, gainTo(0.07, root)));
  L.body = body.frequency;
  return [src, lfo(0.37, 0.14, root.gain), lfo(0.19, 60, body.frequency)];
}
function toneGlide(L, k, now) { L.body.setTargetAtTime(380 + 520 * k, now, 0.25); }
/* a blade carving: a bright band that the speed opens, uneven as an edge is, over the hollow run of the sheet under it */
function buildSkate(root, L) {
  const edge = biq('bandpass', 2300, 1.3, gainTo(0.7, root)), run = biq('bandpass', 260, 0.9, gainTo(1.1, root));
  L.edge = edge.frequency;
  return [loopSrc(NOISE.white, edge), loopSrc(NOISE.brown, run, 1.2), lfo(7.3, 0.12, root.gain), lfo(2.9, 0.16, root.gain), lfo(5.1, 260, edge.frequency)];
}
function toneSkate(L, k, now) { L.edge.setTargetAtTime(1700 + 2100 * k, now, 0.12); }
/* something long run through two hands: a dry band the speed opens, broken up by the lay of it, over a low hum of the whole thing shaking */
function buildSlide(root, L, f, rasp) {
  const dry = biq('bandpass', f, 1.1, gainTo(0.9, root)), low = biq('bandpass', f * 0.2, 1.4, gainTo(0.8, root)), r = lfo(rasp, 0.3, root.gain); L.dry = dry.frequency; L.base = f; L.rasp = r.frequency; L.lay = rasp;
  return [loopSrc(NOISE.pink, dry), loopSrc(NOISE.brown, low, 1.1), r, lfo(3.7, 0.14, root.gain)];
}
function toneSlide(L, k, now) { L.dry.setTargetAtTime(L.base * (0.7 + 0.9 * k), now, 0.06); L.rasp.setTargetAtTime(L.lay * (0.5 + k), now, 0.06); }
function buildVaultTide(root, L) { return buildTide(root, L, { biq, gainTo, loopSrc, lfo, NOISE }); }
function buildCloak(root) { const air = biq('lowpass', 210, 0.8, gainTo(1, root)); return [loopSrc(NOISE.pink, air), lfo(0.31, 0.3, root.gain), lfo(0.13, 70, air.frequency)]; }

/* the weight of water in the ears, a low slow swell, and the wash of going through it, which the pace opens */
function buildDeep(root, L) { const low = biq('lowpass', 130, 0.9, gainTo(1.5, root)), wash = biq('bandpass', 240, 0.7, gainTo(0.5, root)); L.wash = wash.frequency; return [loopSrc(NOISE.brown, low, 0.8), loopSrc(NOISE.pink, wash, 0.7), lfo(0.17, 0.25, root.gain), lfo(0.11, 34, low.frequency)]; }
function toneDeep(L, k, now) { L.wash.setTargetAtTime(170 + 420 * k, now, 0.3); }
function buildSpear(root) { const rush = biq('bandpass', 620, 0.6, gainTo(1, root)); return [loopSrc(NOISE.pink, rush, 1.1), lfo(11, 0.2, root.gain), lfo(0.9, 160, rush.frequency)]; }

function applyHeld(L, now) {
  const w = L.want;
  if (w > 0 && !L.srcs) { L.root = gainTo(1, L.in); L.srcs = L.build(L.root, L); L.sentK = -1; }
  if (!L.srcs) return;
  if (w !== L.sent && (Math.abs(w - L.sent) > 0.01 || w === 0 || w === 1)) { L.in.gain.setTargetAtTime(w * L.level, now, L.fade); L.sent = w; }
  if (w > 0 && Math.abs(L.k - L.sentK) > 0.008) { L.tone(L, L.k, now); L.sentK = L.k; }
}
function tickHeld(dt, now) {
  for (const key of HELD_KEYS) {
    const L = HELD[key];
    if (L.want > 0 && now - L.asked > HELD_FOR) L.want = 0;
    applyHeld(L, now);
    L.cur += (L.want - L.cur) * (1 - Math.exp(-dt / Math.max(0.03, L.fade)));
    if (L.srcs && L.want === 0 && L.cur < 0.003) {
      for (const s of L.srcs) { try { s.stop(); } catch (e) { /* already stopped */ } }
      L.root.disconnect(); L.srcs = L.root = null; L.sent = 0;
    }
  }
}

// ───────────────────────────── music: instruments ─────────────────────────────
// Each takes the mood it plays in (its gain is the cross-fade), a start time on the audio clock and a MIDI note.

const DOR = [0, 2, 3, 5, 7, 9, 10], AEO = [0, 2, 3, 5, 7, 8, 10];
// Scale degree → MIDI note: degree 0 is `root`, 7 the octave above, −1 the note below.
const deg = (d, scale, root) => root + 12 * Math.floor(d / 7) + scale[((d % 7) + 7) % 7];
const dor = (d, root = 62) => deg(d, DOR, root);

function harp(m, t, midi, level, pan = 0) {
  if (tap) { tap('harp', midi); return; }
  t += Math.random() * 0.012;
  pluck(voice(m, t, 2.7, { pan }), t, midi, level * rnd(0.85, 1), 1, false);
}

// Strings: two detuned saws a note, through a low-pass. Long with slow edges it is a pad; short, a bowed note.
function pad(m, t, midis, dur, level, o = {}) {
  if (tap) { for (const n of midis) tap('pad', n); return; }
  const v = voice(m, t, dur), g = gainTo(0, v.out), lp = biq('lowpass', o.cut || 850, 0.6, g);
  swell(g.gain, t, dur, level / Math.sqrt(midis.length * 2), o.a ?? dur * 0.4, o.r ?? dur * 0.45);
  for (const n of midis) for (const det of [-7, 7]) sus(v, t, dur, 'sawtooth', mtof(n), det + rnd(-2, 2), 1, lp);
}

function drone(m, t, midi, dur, level) {
  if (tap) { tap('drone', midi); return; }
  const v = voice(m, t, dur), f = mtof(midi), g = gainTo(0, v.out);
  swell(g.gain, t, dur, level, dur * 0.3, dur * 0.4);
  sus(v, t, dur, 'sine', f, 0, 1, g); sus(v, t, dur, 'sine', f * 2, 4, 0.35, g); sus(v, t, dur, 'sine', f * 3, -3, 0.12, g);
  sus(v, t, dur, 'sawtooth', f, -5, 0.3, biq('lowpass', 260, 0.5, g));
}

// A tin whistle: a near-sine with a little breath, a cut from above (`cut`, a MIDI note) or a small scoop into
// the note, and vibrato that arrives late, as a player's does.
function whistle(m, t, midi, dur, level, cut = 0) {
  if (tap) { tap('whistle', midi); return; }
  const v = voice(m, t, dur + 0.2, { pan: 0.12 }), f = mtof(midi), o = ctx.createOscillator(), g = gainTo(0, v.out);
  o.setPeriodicWave(whistleWave);
  o.frequency.setValueAtTime(cut ? mtof(cut) : f * 0.975, t);
  o.frequency.setTargetAtTime(f, t + (cut ? 0.05 : 0), 0.012);
  swell(g.gain, t, dur + 0.08, level, 0.04, 0.09);
  o.connect(g); o.start(t); o.stop(t + dur + 0.15);
  v.srcs.push(o);
  if (dur > 0.4) {
    const l = ctx.createOscillator(), depth = gainTo(0, o.frequency);
    l.frequency.value = rnd(4.8, 5.6);
    depth.gain.setValueAtTime(0, t + 0.15); depth.gain.linearRampToValueAtTime(f * 0.006, t + 0.45);
    l.connect(depth); l.start(t); l.stop(t + dur + 0.15);
    v.srcs.push(l);
  }
  hiss(v, t, { f: f * 2, q: 1.5, dur: dur + 0.08, a: 0.03, hump: 1, vol: level * 1.4 });
}

// A bodhrán: the skin's falling thump and the tipper's tap. `pitch` above 1 is a light stroke near the rim.
function drum(m, t, level, pitch = 1) {
  const v = voice(m, t, 0.3);
  tone(v, t, { f: 118 * pitch, to: 60 * pitch, dur: 0.2 / Math.sqrt(pitch), vol: level });
  tone(v, t, { type: 'triangle', f: 196 * pitch, to: 120 * pitch, dur: 0.07, vol: level * 0.3 });
  hiss(v, t, { ft: 'lowpass', f: 1500, to: 500, q: 0.5, dur: 0.035, vol: level * 0.8 });
}

// Brass, near enough: saws whose filter opens with the attack and settles.
function brass(m, t, midi, dur, level) {
  const v = voice(m, t, dur + 0.1), f = mtof(midi), g = gainTo(0, v.out), lp = biq('lowpass', 300, 1.4, g);
  swell(g.gain, t, dur, level, 0.09, 0.3);
  lp.frequency.setValueAtTime(280, t); lp.frequency.linearRampToValueAtTime(1500, t + 0.16); lp.frequency.setTargetAtTime(820, t + 0.16, 0.5);
  sus(v, t, dur, 'sawtooth', f, -6, 0.5, lp); sus(v, t, dur, 'sawtooth', f, 6, 0.5, lp); sus(v, t, dur, 'sawtooth', f / 2, 0, 0.3, lp);
}

const GATE_BELL = [1, 2.76, 0.5, 5.4, 1.19];             // a bar's partials and a bell's, mixed: glassy, unsettled
function bellTone(m, t, midi, dur, level, pan) { ring(voice(m, t, dur, { pan }), t, mtof(midi), GATE_BELL, dur, level); }
function thump(m, t, level) {
  const v = voice(m, t, 1.2);
  tone(v, t, { f: 52, to: 33, dur: 1, a: 0.04, vol: level });
  hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 180, q: 0.5, dur: 0.5, a: 0.03, vol: level * 2 });
}

// ───────────────────────────── music: moods ─────────────────────────────
// A mood's tick(m, t, i) is called once per step, a little ahead of the clock: t is the step's time, i its index
// since the mood began, m.s its scratch state. Chords are scale degrees from D3; tunes are degrees from D4 or D5.

// title — D Dorian, slow fours. A pad on each bar, a harp arpeggio most bars, and now and then the whistle.
const TITLE_CH = [0, 0, -1, -4, 0, 0, -3, -1];           // Dm Dm C G | Dm Dm Am C
const TITLE_ARPS = [                                     // [step, scale steps above the chord's root, level]
  [[0, 0, 0.3], [1, 7, 0.2], [2, 11, 0.22], [3, 14, 0.2], [5, 16, 0.18]],
  [[0, 0, 0.3], [2, 9, 0.2], [3, 11, 0.2], [4, 14, 0.22], [6, 11, 0.16]],
  [[0, 7, 0.24], [4, 11, 0.2]],
  [[0, 16, 0.2], [1, 14, 0.2], [2, 11, 0.2], [4, 9, 0.2], [6, 7, 0.24]],
  [[0, 0, 0.3], [4, 11, 0.2], [6, 14, 0.2], [7, 13, 0.16]],
];
const TITLE_TUNES = [                                    // [step, degree from D5, length in steps], two bars over Dm
  [[0, 4, 3], [3, 5, 1], [4, 7, 4], [8, 6, 1], [9, 5, 1], [10, 4, 5]],
  [[0, 0, 2], [2, 2, 1], [3, 3, 1], [4, 4, 4], [8, 3, 1], [9, 2, 1], [10, 1, 2], [12, 0, 4]],
  [[0, 7, 3], [3, 6, 1], [4, 4, 2], [6, 3, 2], [8, 4, 6]],
  [[2, 4, 2], [4, 7, 2], [6, 8, 1], [7, 7, 1], [8, 5, 3], [11, 4, 5]],
];
function tickTitle(m, t, i) {
  const s = m.s, st = i % 8, bar = (i - st) / 8, r = TITLE_CH[bar % 8], n = (k) => deg(r + k, DOR, 50);
  if (st === 0) {
    pad(m, t, [n(0), n(4), n(9)], 5.6, 0.14);
    if (bar % 2 === 0) drone(m, t, 38, 9, 0.07);
    s.arp = Math.random() < 0.22 ? null : pick(TITLE_ARPS);
    if (bar % 4 === 0 && bar > 0 && !s.tune && Math.random() < 0.55) s.tune = { at: i, notes: pick(TITLE_TUNES) };
  }
  if (s.arp) for (const [at, k, level] of s.arp) if (at === st) harp(m, t, n(k), level, (k - 9) / 18);
  if (!s.tune) return;
  const rel = i - s.tune.at;
  for (const [at, d, len] of s.tune.notes) if (at === rel) whistle(m, t, dor(d, 74), len * m.step * 0.95, 0.08, len >= 3 && Math.random() < 0.4 ? dor(d + 1, 74) : 0);
  if (rel >= 15) s.tune = null;
}

// vale — the open air. One short harp figure from a small set, then a long rest; the centre drifts between D
// (Dorian) and G (Mixolydian: the same notes, the figure moved a fourth). Sometimes the whistle takes the figure.
// By the hour (HOUR): at night a figure is `dark`, an octave down with the sixth flattened (D Aeolian, and G minor
// when the centre is G), the harp alone, and the rest after it longer by NIGHT_REST; the strings under it are darker
// too. At dawn the whistle takes the figure far more often, and the harp plays it an octave up nearly half the time.
// Between, each figure is one or the other by the share of night or dawn in the hour, so dusk is the two mixed.
const NIGHT_REST = 1.7;
const VALE_FIGS = [                                      // [step, degree from D4]
  [[0, 0], [1, 4], [2, 7], [4, 8], [6, 7], [9, 4]],
  [[0, 7], [2, 6], [3, 4], [6, 3], [8, 4]],
  [[0, 4], [2, 3], [3, 2], [4, 0], [8, -3]],
  [[0, 0], [3, 2], [4, 4], [6, 7], [10, 6], [12, 4]],
  [[0, 9], [1, 7], [2, 4], [4, 5], [5, 4], [8, 2], [10, 0]],
  [[0, -3], [2, 0], [4, 1], [6, 2], [9, 1], [10, 0]],
  [[0, 4], [4, 7], [8, 5], [12, 4]],
  [[0, 0], [0, 4], [4, -1], [4, 3], [8, 0], [8, 4]],
  [[0, 7], [1, 4], [2, 2], [3, 0], [6, 1], [8, 4]],
];
function tickVale(m, t, i) {
  const s = m.s;
  if (i === 0) { s.c = 0; s.wait = 3; s.pad = 0; }
  if (i >= s.pad) {
    const r = s.c ? -4 : 0, dark = Math.random() < HOUR.night, n = (k) => deg(r + k, dark ? AEO : DOR, 50);
    if (Math.random() < (dark ? 0.9 : 0.75)) pad(m, t, [n(0), n(4), n(8)], 11, 0.11, { cut: dark ? 520 : 720 });
    s.pad = i + irnd(20, 28);
  }
  if (!s.ph && --s.wait <= 0) {
    if (Math.random() < 0.3) s.c = 1 - s.c;
    let notes = pick(VALE_FIGS);
    if (notes === s.last) notes = pick(VALE_FIGS);
    s.last = notes;
    const dawn = Math.random() < HOUR.dawn, dark = !dawn && Math.random() < HOUR.night;
    const wh = !dark && Math.random() < (dawn ? 0.4 : 0.12), up = !wh && !dark && Math.random() < (dawn ? 0.45 : 0.2) ? 7 : 0;
    s.ph = { notes, wh, dark, at: i, shift: dark ? (s.c ? -4 : -7) : s.c ? (Math.random() < 0.5 ? 3 : -4) : up, len: notes[notes.length - 1][0] + 2 };
    if (Math.random() < 0.5) harp(m, t, deg(s.c ? -4 : 0, dark ? AEO : DOR, 50), 0.3);
  }
  const ph = s.ph;
  if (!ph) return;
  const rel = i - ph.at;
  ph.notes.forEach(([at, d], k) => {
    if (at !== rel) return;
    const midi = deg(d + ph.shift, ph.dark ? AEO : DOR, 62), len = (k + 1 < ph.notes.length ? ph.notes[k + 1][0] : at + 3) - at;
    if (!ph.wh) harp(m, t, midi, rnd(0.24, 0.34), rnd(-0.35, 0.35));
    else if (len > 0) whistle(m, t, midi + 12, len * m.step * 0.9, 0.06);
  });
  if (rel >= ph.len) { s.ph = null; s.wait = Math.round((Math.random() < 0.15 ? irnd(30, 55) : irnd(7, 22)) * (ph.dark ? NIGHT_REST : 1)); }
}

// village — a 6/8 lilt in G. The harp keeps the bar (bass, third, fifth); the whistle plays four bars of a tune
// made as it goes — chord notes on the two beats, steps between — then rests a while.
// By the hour (HOUR): in the evening, the inn's hours, the tune rests less and the harp fills every bar. Late, the
// village sleeps: eight bars at a time are `late`, slower by LATE_SLOW, the harp on the bar alone and half the time
// its answer, the strings darker, and no tune at all.
const LATE_SLOW = 1.3;
const VILLAGE_CH = [-4, -1, -4, -5, -4, -1, 0, -4];      // G C G F | G C Dm G
const JIGS = [[0, 2, 3, 5], [0, 1, 2, 3, 5], [0, 3], [0, 2, 3, 4, 5], [0, 3, 4, 5], [0, 2, 3]];
function tickVillage(m, t, i) {
  const s = m.s, st = i % 6, bar = (i - st) / 6, r = VILLAGE_CH[bar % 8], n = (k) => deg(r + k, DOR, 50);
  if (i === 0) { s.rest = 2; s.tune = 0; s.d = 4; }
  if (st === 0 && bar % 8 === 0) { s.late = Math.random() < HOUR.late; m.k = s.late ? LATE_SLOW : 1; if (s.late) s.tune = 0; }
  const late = s.late, step = m.step * (m.k || 1);
  if (st === 0) {
    if (bar % 2 === 0) pad(m, t, [n(7), n(11)], step * 14, 0.08, { cut: late ? 700 : 950 });
    if (late) s.rest = 2;
    else if (s.tune > 0) { if (--s.tune === 0) s.rest = Math.random() < HOUR.eve ? irnd(1, 3) : irnd(3, 7); } else if (--s.rest <= 0) s.tune = 4;
    s.rh = pick(JIGS);
  }
  if (st === 0) harp(m, t, n(0), late ? 0.26 : 0.34, -0.2);
  else if (st === 3) { if (!late || Math.random() < 0.5) harp(m, t, n(11), late ? 0.15 : 0.22, 0.2); }
  else if (!late && (st === 2 || st === 5) && Math.random() < (Math.random() < HOUR.eve ? 1 : 0.75)) harp(m, t, n(st === 2 ? 9 : 7), 0.16, 0.25);
  if (s.tune <= 0 || !s.rh.includes(st) || (s.tune === 1 && st > 3)) return;
  const strong = st % 3 === 0, last = s.tune === 1 && st === 3;
  let d = s.d;
  if (strong) {
    const dir = d > 6 ? -1 : d < 2 ? 1 : Math.random() < 0.5 ? 1 : -1;
    const tries = Math.random() < 0.5 ? [dir, -dir, 2 * dir, 0, -2 * dir] : [0, dir, -dir, 2 * dir, -2 * dir];
    for (const off of tries) if ([0, 2, 4].includes((((s.d + off - r) % 7) + 7) % 7)) { d = s.d + off; break; }
  } else d += pick([-1, 1, 1, -1, 2, -2]);
  s.d = d = clamp(d, 0, 9);
  const k = s.rh.indexOf(st), len = last ? 3 : (k + 1 < s.rh.length ? s.rh[k + 1] : 6) - st;
  whistle(m, t, dor(d, 74), len * step * 0.9, 0.07, strong && Math.random() < 0.3 ? dor(d + 1, 74) : 0);
}

// combat and boss — 6/8 in D Aeolian. A bodhrán, low strings lilting on the chord, one slow upper voice leaning
// on the flat sixth. The boss (m.heavy) doubles the strings an octave down, deepens the drum and adds the brass.
const WAR_CH = [0, 0, 0, 0, -2, -2, -1, -1, 0, 0, 0, 0, -4, -4, -3, -3];   // Dm ×4 | B♭ B♭ C C | Dm ×4 | Gm Gm Am Am
const WAR_DRUM = [[1, 0, 0.4, 0.75, 0, 0.4], [1, 0.3, 0.4, 0.75, 0.3, 0.5], [1, 0.4, 0.5, 0.8, 0.6, 0.9]];
const WAR_OST = [[0, -1, 0, 2, -1, 0], [0, -1, 0, 4, -1, 2]];              // scale steps above the root; −1 rests
const WAR_LINE = [4, 5, 7, 8, 9, 8, 7, 8];                                 // A B♭ D E F E D E, two bars each
const BOSS_TUNE = [[0, 2], 0, [2, 1], [1, 1], [0, 2], 0, [1, 1], [-1, 1], [0, 2], 0, [4, 2], 0, [5, 2], 0, [4, 1], [1, 1]];   // [degree from D3, bars]
function tickCombat(m, t, i) {
  const s = m.s, hv = !!m.heavy, st = i % 6, bar = (i - st) / 6, r = WAR_CH[bar % 16], beat = st % 3 === 0;
  const hit = WAR_DRUM[bar % 4 === 3 ? 2 : bar % 2][st] * (hv ? 0.42 : 0.32);
  if (hit > 0) drum(m, t, hit, beat ? (hv ? 0.85 : 1) : 1.45);
  if (hv && st === 0 && bar % 2 === 0) drum(m, t, 0.4, 0.5);
  const k = WAR_OST[bar % 2][st];
  if (k >= 0) {
    const len = m.step * (beat ? 1.8 : 0.95), note = deg(r + k, AEO, 50);
    pad(m, t, hv ? [note - 12, note] : [note], len, beat ? 0.16 : 0.11, { a: 0.02, r: len * 0.55, cut: hv ? 900 : 1150 });
  }
  if (st !== 0) return;
  if (bar % 2 === 0) pad(m, t, [deg(WAR_LINE[(bar / 2) % 8], AEO, 62)], m.step * 12.6, 0.06, { a: 0.5, r: 0.9, cut: 1500 });
  if (bar % 4 === 0) drone(m, t, hv ? 26 : 38, m.step * 26, hv ? 0.11 : 0.07);
  if (!hv) return;
  if (bar % 4 === 0) s.brass = bar >= 4 && Math.random() < 0.8;
  const b = BOSS_TUNE[bar % 16];
  if (s.brass && b) brass(m, t, deg(b[0], AEO, 50), b[1] * 6 * m.step * 0.92, 0.13);
}

// gate — the hall beyond a gate: a drone on D with E♭ rubbing against it, bells a tritone or a semitone apart,
// a far-off thump, a thin cold cluster. No tune.
const GATE_TONES = [62, 63, 68, 69, 73, 56];
function tickGate(m, t, i) {
  const s = m.s;
  if (i === 0) { s.bell = 4; s.pulse = 6; s.air = 10; }
  if (i % 11 === 0) drone(m, t, 26, 15, 0.12);
  if (i % 23 === 9) drone(m, t, 39, 12, 0.03);
  if (--s.bell <= 0) {
    const n = pick(GATE_TONES);
    bellTone(m, t + rnd(0, 0.6), n, 7, 0.07, rnd(-0.6, 0.6));
    if (Math.random() < 0.4) bellTone(m, t + rnd(1.8, 3.2), n + pick([1, 6, -1, 13]), 6, 0.045, rnd(-0.6, 0.6));
    s.bell = irnd(6, 14);
  }
  if (--s.pulse <= 0) {
    thump(m, t, 0.3);
    if (Math.random() < 0.5) thump(m, t + 0.6, 0.18);
    s.pulse = irnd(5, 10);
  }
  if (--s.air <= 0) { pad(m, t, [74, 75], 9, 0.035, { cut: 1300 }); s.air = irnd(14, 26); }
}

/* The glass (game/opening.js; Michael, 16 Dec 2026: "very atmospheric Piano notes with a lot of echo/reverb. Something
   slow, deliberate, somber, haunting"; Session 3284). Not made as it goes, as every other mood is: a piece that someone
   wrote, played from its rows (core/scores.js) on the piano (core/piano.js), in a room of its own that is three times
   the hall's length (GLASS.hall, built with the graph). A step is a quarter of a beat. A note is held to the end of its
   bar at least, which is the pedal; a hand does not land a chord all at once, so the notes of one are `roll` seconds
   apart; the piece is played through, `rest` beats of nothing follow, and it begins again.
   The piano is the recorded one (`recorded`; piano.js, RECORDED) once its files have come, and the made one until then.
   Every level here is a first guess that nobody has heard in the game. */
const GLASS = { piece: 'gym2', rest: 9, level: 0.9, wet: 0.9, echo: [0.75, 0.28, 0.22], floor: 140, roll: 0.013, recorded: true };
function tickGlass(m, t, i, piece = GLASS.piece) {
  const P = SCORES[piece], beat = 60 / P.bpm, s = m.s;
  if (!s.rows) { s.rows = P.notes; s.at = 0; s.lap = 0; }
  const span = (P.beats + GLASS.rest) * 4, at = i % span, b0 = at / 4, b1 = (at + 1) / 4;
  if (at === 0) s.at = 0;
  for (; s.at < s.rows.length && s.rows[s.at][0] < b1; s.at++) {
    const [b, midi, d, v] = s.rows[s.at]; if (b < b0) continue;
    if (tap) { tap('piano', midi); continue; }
    s.nth = b === s.last ? s.nth + 1 : 0; s.last = b;
    if (s.bar !== (s.bar = Math.floor(b / P.bar + 1e-6))) s.real = GLASS.recorded && recorded(ctx);   /* the piano changes, if it must, on a bar line */
    const toBar = (Math.floor(b / P.bar + 1e-6) + 1) * P.bar - b, hold = Math.max(d, toBar) * beat + 0.15, when = t + (b - b0) * beat + s.nth * GLASS.roll + Math.random() * 0.01;
    const vc = voice(m, when, hold + 1.4, { vol: GLASS.level }), r = strike(ctx, vc.out, when, midi, v * rnd(0.93, 1.07), hold, s.real);
    vc.srcs.push(...r.srcs);
  }
}

// step: seconds per step. wet: the mood's share of the hall.
const MOODS = {
  glass:   { step: 60 / SCORES[GLASS.piece].bpm / 4, wet: 0, tick: tickGlass },
  /* the same piano in the same room, on a passage of its own: what is heard while Varek is with you (scores.js, `list`; fx/hush.js; Session 3445) */
  list:    { step: 60 / SCORES.list.bpm / 4, wet: 0, tick: (m, t, i) => tickGlass(m, t, i, 'list') },
  title:   { step: 0.5,          wet: 0.45, tick: tickTitle },
  vale:    { step: 60 / 72 / 2,  wet: 0.5,  tick: tickVale },
  village: { step: 60 / 56 / 3,  wet: 0.32, tick: tickVillage },
  combat:  { step: 60 / 132 / 3, wet: 0.2,  tick: tickCombat },
  gate:    { step: 1,            wet: 0.75, tick: tickGate },
  boss:    { step: 60 / 126 / 3, wet: 0.24, tick: tickCombat, heavy: true },
};
const MOOD_KEYS = Object.keys(MOODS), CUT = 0.03;

// One mood gives way to the next over a couple of seconds. `cut` is a break: whatever is sounding, a mood on its way
// out included, stops in a tenth of a second, and only what the hall already holds rings on (your own death, 1.9)
function setMood(cut) {
  const now = ctx.currentTime;
  for (const k of MOOD_KEYS) {
    const m = MOODS[k], on = k === moodWant;
    if (on && !m.on) { m.i = 0; m.s = {}; m.k = 1; m.next = now + 0.1; }
    if (on !== m.on || (cut && !on)) m.in.gain.setTargetAtTime(on ? 1 : 0, now, cut && !on ? CUT : 0.8);
    m.on = on;
  }
}

function tickMusic(now) {
  for (const k of MOOD_KEYS) {
    const m = MOODS[k];
    if (!m.on) continue;
    if (m.next < now - 0.05) m.next = now + 0.05;        // the frame loop slept: do not replay what was missed
    for (let guard = 0; m.next < now + LOOKAHEAD && guard < 12; guard++) { m.tick(m, m.next, m.i++); m.next += m.step * (m.k || 1); }
  }
}

// ───────────────────────────── the graph and the public face ─────────────────────────────

function buildGraph() {
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -10; comp.knee.value = 10; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.22;
  /* the last word before the speakers (Session 3793): what is under 0.85 goes out as it is, and what is over it is bent to under 1 and never cut off square */
  const edge = ctx.createWaveShaper(), curve = new Float32Array(4097); for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * 2, a = Math.abs(x); curve[i] = a <= 0.85 ? x : Math.sign(x) * (0.85 + 0.14 * Math.tanh((a - 0.85) / 0.14)); }
  edge.curve = curve; edge.connect(ctx.destination); comp.connect(gainTo(0.5, edge));
  master = gainTo(vol.master, comp);
  NOISE = { white: noiseBuf('white', 2), pink: noiseBuf('pink', 4), brown: noiseBuf('brown', 4) };
  reverb = ctx.createConvolver();
  reverb.buffer = impulse(2.2); reverb.connect(gainTo(1, master));        // the hall's return level: one number to tune
  yields = gainTo(1, master);   /* what gives way to a great sound (Sound.dip): the music and the open air */
  for (const k of BUS_KEYS) bus[k] = { in: gainTo(vol[k] * TRIM[k], k === 'sfx' ? master : yields), rev: gainTo(vol[k] * TRIM[k], reverb) };
  whistleWave = ctx.createPeriodicWave(new Float32Array(5), new Float32Array([0, 1, 0.22, 0.08, 0.03]));
  for (const k of MOOD_KEYS) { const m = MOODS[k]; m.on = false; m.in = gainTo(0, bus.music.in); m.in.connect(gainTo(m.wet, bus.music.rev)); }
  Battle.join(ctx, bus.music.in);
  Wood.join(ctx, bus.music.in);
  KIT.way = () => (ctx ? [ctx, bus.sfx.in] : null);   /* the way in for recorded players who are an effect and not a music (core/stonesounds.js; Session 3826) */
  /* the glass's own room (GLASS): what the piano sends goes in above `floor` Hz, once clean and once as an echo that
     answers itself, and what the room gives back is music like the rest, under the music's volume */
  {
    const room = ctx.createConvolver(), back = gainTo(GLASS.wet, bus.music.in), door = biq('highpass', GLASS.floor, 0.5, room), [beats, again, level] = GLASS.echo;
    room.buffer = vault(ctx); room.connect(back); warm(ctx, SCORES[GLASS.piece].notes); if (GLASS.recorded) record(ctx);
    const echo = ctx.createDelay(2), fb = gainTo(again, echo), eg = gainTo(level, room); echo.delayTime.value = beats * 60 / SCORES[GLASS.piece].bpm;
    door.connect(echo); echo.connect(fb); echo.connect(eg); eg.connect(bus.music.in);
    MOODS.glass.in.connect(door); MOODS.list.in.connect(door); warm(ctx, SCORES.list.notes);
  }
  // the wall the open air's beds pass in a room, and the room's own echo of every effect (ROOM)
  thru = gainTo(1, bus.ambience.in); walls = biq('lowpass', 20000, 0.5, thru); outSend = gainTo(1, bus.ambience.rev);
  const answer = ctx.createConvolver(); answer.buffer = impulse(ROOM.secs); answer.connect(gainTo(1, master)); roomIn = gainTo(0, answer); bus.sfx.in.connect(roomIn);
  /* under rock (UNDER): the place's own answer to every effect, and the way in for the one bed of the open air it keeps */
  rockConv = ctx.createConvolver(); rockConv.connect(gainTo(1, master)); rockIn = gainTo(0, rockConv); bus.sfx.in.connect(rockIn); rockKey = '';
  /* the voices of whoever is about (core/chatter.js; Session 3621): the effects' volume, and answered by the room only as much as they ask to be */
  { const g = vol.sfx * TRIM.sfx; talk = { in: gainTo(g, master), room: gainTo(g, answer), rev: gainTo(g, reverb) }; Chatter.join(ctx, { out: talk.in, room: talk.room, hall: talk.rev }); }
  keptG = gainTo(0, bus.ambience.in); keptIn = biq('lowpass', KEPT.tone, KEPT.q, keptG); keptFrom = null;
  for (const k of AMB_KEYS) seatBed(k);
  for (const k of HELD_KEYS) seatHeld(k);
  place.sent = '';
}

function applyVolume() {
  const now = ctx.currentTime;
  master.gain.setTargetAtTime(vol.master, now, 0.04);
  for (const k of BUS_KEYS) { const g = vol[k] * TRIM[k] * (k === 'ambience' ? 1 - ducked : 1); bus[k].in.gain.setTargetAtTime(g, now, 0.04); bus[k].rev.gain.setTargetAtTime(g, now, 0.04); }
  if (talk) for (const k of ['in', 'room', 'rev']) talk[k].gain.setTargetAtTime(vol.sfx * TRIM.sfx * (1 - ducked), now, 0.04);
}

export const Sound = {
  // Call from a user gesture (a click, a key). Makes the context and the graph once; later calls only resume it.
  init() {
    if (failed) return false;
    try {
      if (!ctx) {
        const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!AC) { failed = true; return false; }
        ctx = new AC({ latencyHint: 'interactive' });
        buildGraph(); applyAmbience(); applyPlace(); setMood();
      }
      if (ctx.state !== 'running' && ctx.state !== 'closed') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) {
      failed = true; console.warn('[audio] no sound:', e);
      try { if (ctx) ctx.close(); } catch (e2) { /* nothing to close */ }
      ctx = null;
    }
    return live();
  },
  get ready() { return live(); },
  /* how many voices are sounding now, for a check that has no ears */
  get sounding() { return voices.filter((v) => !v.dead && ctx && v.end >= ctx.currentTime).length; },
  /* whether a sound of this name is made here: a name nothing answers to plays as silence, and nobody hears a silence */
  has(name) { return !!SFX[name]; },
  /* everything there is to hear, by its own name, for the page of every sound and the tool that measures them (soundspage.js, tools/sounds.mjs; Session 3864): one-offs,
     beds and held sounds, and the names two recipes have both taken. `lasts` is a one-off's life in seconds */
  names() { return { once: Object.keys(SFX), beds: [...AMB_KEYS], held: [...HELD_KEYS], twice: [...TWICE] }; },
  lasts(name) { return SFX[name] ? SFX[name].dur : 0; },
  /* every effect that is sounding ended now, in a twentieth of a second (that page's Stop) */
  cut() { safe(() => { if (ctx) for (const v of voices) if (!v.dead) kill(v, ctx.currentTime); }); },

  // opts: { vol = 1, pitch = 1, at: { x, y, z }, carry: [half, end] }. With `at`, the sound thins with distance and pans by where it
  // lies from the listener; without, it plays flat (UI, the player's own sounds).
  play(name, opts) {
    safe(() => {
      if (!live() || (throat && throat(name, opts || {}))) return;   /* what comes from a throat is asked of the recordings first (core/voicelist.js; Session 3935) */
      const s = SFX[name];
      if (!s) return;
      const o = opts || {}, now = ctx.currentTime;
      if (now - (lastPlay[name] ?? -1) < 0.03) return;             // the same sound twice in a frame is one sound
      const h = heard(o, s.rev); if (!h) return;
      lastPlay[name] = now;
      const p = clamp(num(o.pitch, 1), 0.25, 4) * (s.tuned ? 1 : rnd(0.96, 1.04));
      const t = now + 0.004 + Math.random() * 0.008;
      s.fn(voice(bus.sfx, t, s.dur, { vol: h.level * rnd(0.9, 1), pan: h.pan, rev: h.rev }), t, p);
    });
  },
  /* A recording, by the same road as any effect: its distance, its side, the echo of the place and the count of what may sound at once (core/voicelist.js; Session 3935).
     o: play's own, with `rev` (its echo near by) and `skip` (seconds of nothing at its head). Hands back what lets it go again, or null if it is not heard */
  utter(buf, o) {
    let v = null; safe(() => {
      if (!live()) return; const h = heard(o, num(o.rev, 0.1)); if (!h) return;
      const p = clamp(num(o.pitch, 1), 0.25, 4), t = ctx.currentTime + 0.004, src = ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = p;
      v = voice(bus.sfx, t, buf.duration / p, { vol: h.level, pan: h.pan, rev: h.rev }); src.connect(v.out); src.start(t, num(o.skip, 0)); v.srcs.push(src);
    });
    return v && (() => safe(() => { if (!v.dead && v.end > ctx.currentTime) kill(v, ctx.currentTime); }));
  },
  decode(bytes) { return live() ? ctx.decodeAudioData(bytes) : null; },
  /* who is asked first, of every sound: a function of its name and play's options, true if it has answered */
  throats(fn) { throat = fn; },

  /* The hour of the day, 0 to 24, and how much of night the sky has in it: the music's (HOUR, above). */
  hour(h, night) { safe(() => { setHour(((num(h, 12) % 24) + 24) % 24, num(night, 0)); Wood.hour(HOUR.night); }); },
  /* A check's ear, since no sound plays in a test: what the title, the vale or the village would play over `steps`
     steps at that hour, as [instrument, MIDI note, step, how slow] rows, with nothing sounded and the hour put back. */
  audition(mood, steps, h, night) {
    const M = MOODS[mood], out = [], was = { ...HOUR };
    if (!M || !['title', 'vale', 'village', 'glass', 'list'].includes(mood)) return out;
    const m = { ...M, s: {}, k: 1 }; let at = 0;
    setHour(h, night); tap = (what, midi) => out.push([what, midi, at, m.k]);
    try { for (at = 0; at < steps; at++) M.tick(m, at * M.step, at); } finally { tap = null; Object.assign(HOUR, was); }
    return out;
  },

  /* Who is about and talking, and how the place is: game/voices.js says, core/chatter.js makes them heard (Session 3621).
     Cheap to call every frame. `chatting` is what is made of it, for a check that has no ears */
  chat(rows, o) { safe(() => Chatter.set(rows, o)); },
  chatting() { return Chatter.state(); },

  // Where the player's ears are, and which way they face: forward is (−sin yaw, −cos yaw) in x, z.
  listener(x, y, z, yaw) { ear.x = num(x, ear.x); ear.y = num(y, ear.y); ear.z = num(z, ear.z); ear.yaw = num(yaw, ear.yaw); },

  // { wind, birds, river, night, cave, fire, falls, camp, gate, rain }, each 0..1; a missing key is 0. Cheap to call every frame.
  ambience(mix) {
    safe(() => { for (const k of AMB_KEYS) if (!UNDER_BEDS.includes(k)) ambWant[k] = clamp(num(mix && mix[k], 0), 0, 1); if (ctx) applyAmbience(); });
  },

  // A held sound ('charge', 'glide'; HELD): how loud, 0 to 1, and how full or how fast, 0 to 1. Call it every frame
  // that it should sound; it ends by itself when the calls do. Cheap to call every frame.
  hold(name, level, k) {
    const L = HELD[name]; if (!L) return;
    L.want = clamp(num(level, 0), 0, 1); L.k = clamp(num(k, 0), 0, 1);
    safe(() => { if (live()) { L.asked = ctx.currentTime; applyHeld(L, L.asked); } });
  },
  /* what a held sound was last asked for, for a check that has no ears: [how loud, how full] */
  holding(name) { const L = HELD[name]; return L ? [L.want, L.k] : null; },

  // Whether the listener stands in a room (0 or 1), and how far its door stands open (0 shut to 1). Cheap to call
  // every frame.
  indoors(room, open) {
    safe(() => { place.room = clamp(num(room, 0), 0, 1); place.open = clamp(num(open, 0), 0, 1); if (ctx) applyPlace(); });
  },

  // Whether the listener is under rock (UNDER): the kind of place ('cave', 'chamber', or nothing for the open air), how
  // far in, 0 to 1, and { size: metres, keep: a bed of the open air it keeps, kept: how much of it, 0 to 1 }. Cheap to
  // call every frame, and safe before the sound has started: what it was last told is what it starts with.
  under(kind, deep, o) {
    safe(() => {
      place.kind = UNDER[kind] ? kind : null; place.deep = place.kind ? clamp(num(deep, 0), 0, 1) : 0;
      place.size = clamp(num(o && o.size, 8), 1, 60); place.keep = (o && o.keep) || null; place.kept = clamp(num(o && o.kept, 0), 0, 1);
      if (ctx) { applyPlace(); applyAmbience(); }
    });
  },
  /* the mix as the graph holds it now, for a check that has no ears: how much of the open air comes through and under
     what pitch, how much of each effect the place answers and for how long, the kept bed, and the two beds under rock */
  levels() {
    if (!ctx) return null;
    return { out: thru.gain.value, tone: walls.frequency.value, answer: rockIn.gain.value, secs: rockConv.buffer ? rockConv.buffer.duration : 0, kept: keptG.gain.value, rock: AMB.rock.in.gain.value, tomb: AMB.tomb.in.gain.value, falls: AMB.falls.in.gain.value, wind: AMB.wind.in.gain.value };
  },

  // 'none' | 'title' | 'vale' | 'village' | 'combat' | 'gate' | 'boss' | 'glass', or a battle piece: 'skirmish' | 'beast' |
  // 'duel' | 'battle' | 'dread'. Anything else is 'none'. With `cut` what is
  // playing breaks off where it is; without, it gives way
  music(mood, cut) {
    if (demo !== null) return;
    /* a battle piece (core/battle.js) is not a mood: it is begun, and when another mood is asked for it is ended, and
       the mood waits for its ending. While one is playing or ending, the moods are silent */
    const war = PIECE_KEYS.includes(mood) ? mood : null;
    if (ctx) safe(() => { if (cut) Battle.stop(); Battle.want(war); });
    if (ctx) safe(() => Wood.want(!war && !(Battle.busy && !cut) && Wood.has(mood) ? mood : null, cut));   /* nor is one of the Deepwood's three (core/wood.js): it waits for a fight's ending as a mood does */
    const next = war || (Battle.busy && !cut) ? 'none' : MOOD_KEYS.includes(mood) ? mood : 'none';
    if (next === moodWant && !cut) return;
    moodWant = next;
    if (ctx) safe(() => setMood(cut));
  },

  /* The music and the open air step back for a moment, that a great sound is heard and not piled on top of them (Session 3793):
     by `k` of what they are, for `hold` seconds, and back over about a second. A lesser one never lifts a deeper one still held */
  dip(k, hold = 0.5) {
    safe(() => {
      if (!live()) return; const now = ctx.currentTime; k = clamp(num(k, 0), 0, 0.9); if (now < dipT && k < dipK) return;
      dipK = k; dipT = now + hold; yields.gain.cancelScheduledValues(now); yields.gain.setTargetAtTime(1 - k, now, 0.05); yields.gain.setTargetAtTime(1, dipT, 0.35);
    });
  },
  /* The world's own sound held under, 0 (as it is) to 1 (none of it): its beds only, never the music or an effect.
     For a moment in which the world falls away (fx/hush.js; Session 3445). Cheap to call every frame */
  duck(k) { const d = clamp(num(k, 0), 0, 1); if (Math.abs(d - ducked) < 0.004 && (d > 0) === (ducked > 0)) return; ducked = d; if (ctx) safe(applyVolume); },
  /* the battle music's lift: the fight is nearly won or nearly lost (game/war.js). And what is playing of it, for a
     check that has no ears: { piece, part, lap, lift, ending, recorded } */
  lift(on) { if (demo === null) Battle.lift(on); },
  heldBack(on) { if (demo === null) Battle.hold(on); },   /* a piece's slow part, kept up until it is let go (core/battle.js; a Duelist's bow) */
  battle() { return Battle.state(); },
  wood() { return Wood.state(); },   /* the same of the Deepwood's music: { want, night, recorded, pieces } */
  /* The listening page's (index.html?music; musicpage.js): play this mood or this battle piece whatever the game asks
     for; 'end' lets a battle piece play its ending; null gives the music back to the game. */
  demo(what) {
    safe(() => {
      if (what === 'end') { Battle.want(null); return; }
      if (what === 'lift' || what === 'unlift') { Battle.lift(what === 'lift'); return; }
      demo = null; this.music('none', true); demo = what;
      if (what === null || !ctx) return;
      if (PIECE_KEYS.includes(what)) { Battle.lift(false); Battle.want(what); } else if (Wood.has(what)) Wood.want(what); else if (MOOD_KEYS.includes(what)) { moodWant = what; setMood(); }
    });
  },
  get demoing() { return demo; },

  // { master, sfx, music, ambience }, each 0..1, any subset.
  setVolume(v) {
    for (const k of ['master', 'sfx', 'music', 'ambience']) if (v && Number.isFinite(v[k])) vol[k] = clamp(v[k], 0, 1);
    if (ctx) safe(applyVolume);
  },

  // Every frame: schedules the music a little ahead, rolls the ambience's events, retires finished voices.
  update(dt) {
    safe(() => {
      if (!live()) return;
      const now = ctx.currentTime;
      prune(now); Chatter.tick(now, ear); tickAmbience(clamp(num(dt, 0.016), 0, 0.25), now); tickHeld(clamp(num(dt, 0.016), 0, 0.25), now); tickMusic(now); Battle.pump(now); Wood.pump(now);
    });
  },
};
