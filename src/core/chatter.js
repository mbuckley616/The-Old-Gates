// The voices of a room, a square or a street, made from who is in it (Session 3621). Michael, 25 Dec 2026: "idle chatter /
// background crowd noise that is proportionate to the amount of people in a room."
//
// THE RULE. game/voices.js says who is there: a row for each person awake and at something one talks over, and where they
// stand. `loudness` below turns that list into sound:
//   - each voice thins with distance (half at `half` metres) and is dulled by a wall between;
//   - voices add as they do in life, by their power, and people raise theirs over each other (`RAISE`): twice the people is
//     about 3.5 dB more, plainly heard;
//   - past `FULL` voices' worth it is held there: a crowd never drowns a blow or the music.
// The nearest SLOTS voices are each heard by themselves, from where they are; the rest are one murmur (`rest`), made of the same voices
// laid over each other; and those behind a wall are another (`wall`), heard from their door. With nobody there, nothing sounds.
//
// NO WORDS. A voice is a buzz in a throat of its own pitch, through a mouth that glides between vowels drawn at random and pulled
// toward the middle one, closing a little between syllables, with a breath of air where a consonant would be: the melody of talk and its pace, no more. All made in code,
// a clip at a time, up to SPARE milliseconds of a frame, the first time a manner of voice is wanted, and kept:
//   talk · merry (wider, brighter) · whisper · prayer (low, level, long) · shout (over a hammer) · laugh · cough · hum · snore
//
// Nothing here decides anything and nothing is saved. Every level is set by the meter (`node tools/roomsounds.mjs`): nobody has heard it.

const SR = 16000, SPARE = 2, TAU = Math.PI * 2;
export const SLOTS = 10, FULL = 14, RAISE = 0.08, LEVEL = 0.175;
/* how much of the time one who is in a conversation is speaking, as the murmur reckons it: with two, one at a time */
const TALKS = 0.45;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), rnd = (a, b) => a + Math.random() * (b - a), pick = (l) => l[Math.floor(Math.random() * l.length)];

/* ---------------- how loud, and which ---------------- */
/* What is heard of a list, from an ear at { x, y, z, yaw }. A row: { id, x, y, z, manner, vol (0 to 1.5), wall (0 none, 1 a shut
   one), hush (0 to 1), n (how many people it stands for, if a houseful) }. `quiet`, 0 to 1, lowers all of it (you are being spoken to).
   Answers { own: rows heard by themselves, loudest first, rest, wall: [power, pan, dulled], total }, all of it numbers */
export function loudness(list, ear, half = 8, quiet = 0) {
  const own = [], rest = { p: 0, x: 0, d: 0 }, wall = { p: 0, x: 0, d: 0 }, c = Math.cos(ear.yaw || 0), s = Math.sin(ear.yaw || 0); let power = 0;
  const rows = [];
  for (const r of list) {
    const dx = r.x - ear.x, dy = r.y - ear.y, dz = r.z - ear.z, flat = Math.hypot(dx, dz), d = Math.hypot(flat, dy), w = r.wall || 0;
    const a = (r.vol ?? 1) * (1 - (r.hush || 0)) * (1 - 0.72 * w) / (1 + (d / half) ** 1.5), pan = clamp((dx * c - dz * s) / (flat + 1.6), -1, 1) * 0.85;
    if (a < 0.004) continue; const n = r.n || 1; power += a * a * n; rows.push({ r, a, pan, w, p: a * a * n });
  }
  /* people raise their voices over each other; and the whole is held at FULL people's worth */
  const lift = power > 1 ? power ** RAISE : 1, most = FULL ** (0.5 + RAISE), sum = Math.sqrt(power) * lift, k = LEVEL * lift * (sum > most ? most / sum : 1) * (1 - 0.65 * clamp(quiet, 0, 1));
  rows.sort((a, b) => b.a - a.a);
  for (const q of rows) {
    if (q.w > 0.45 || q.r.n) { wall.p += q.p; wall.x += q.p * q.pan; wall.d += q.p * q.w; } else if (own.length < SLOTS) own.push({ row: q.r, g: q.a * k, pan: q.pan, wall: q.w });
    else { rest.p += q.p; rest.x += q.p * q.pan; rest.d += q.p * q.w; }
  }
  const bed = (o) => ({ g: Math.sqrt(o.p * TALKS) * k, pan: o.p ? o.x / o.p : 0, wall: o.p ? o.d / o.p : 0 });
  return { own, rest: bed(rest), wall: bed(wall), total: sum * k / lift, n: rows.length };
}
/* what a wall leaves of a voice's top, in Hz: 0 none, 1 a shut one */
const dull = (w) => 5200 * (430 / 5200) ** clamp(w, 0, 1);

/* ---------------- the throats ---------------- */
/* pitch, size of the mouth (its vowels lie that much higher), breath, syllables a second. Even ones are men, odd ones women */
const THROAT = [[104, 0.97, 0.05, 4.1], [206, 1.16, 0.09, 4.5], [122, 1.0, 0.08, 4.7], [188, 1.12, 0.06, 3.9], [92, 0.93, 0.1, 3.6], [229, 1.19, 0.12, 4.8], [141, 1.04, 0.06, 4.9], [172, 1.1, 0.13, 3.7]];
const VOWEL = [[310, 2050, 2700], [420, 1900, 2550], [560, 1750, 2500], [690, 1250, 2500], [600, 950, 2450], [430, 900, 2400], [350, 1000, 2350], [500, 1450, 2500]];
/* how each manner is spoken: [clips a throat has, which throats (null all), fewest and most syllables, reach of its melody, pitch, pace, brightness 0 to 1] */
const MANNER = {
  talk: [4, null, 4, 13, 1, 1, 1, 0.45], merry: [3, null, 3, 10, 1.9, 1.16, 1.08, 0.75], whisper: [3, [1, 2, 5, 6], 3, 9, 0, 1, 0.95, 0.6], prayer: [2, [0, 2, 3, 7], 9, 17, 0.35, 0.94, 0.82, 0.2],
  shout: [4, [0, 2, 6], 1, 2, 1.6, 1.62, 0.5, 1], laugh: [2, null, 4, 8, 1, 1.25, 1.2, 0.7], cough: [2, [0, 1, 4, 7], 2, 3, 0, 1, 1, 0.5], hum: [2, [0, 1, 2, 3], 5, 9, 1, 1.15, 0.5, 0], dirge: [2, [0, 1, 2, 3], 4, 7, 1, 0.94, 0.5, 0], snore: [2, [0, 4], 1, 1, 0, 1, 1, 0],
};
const MANNERS = Object.keys(MANNER), HUMMED = new Set(['hum', 'dirge']);
/* the syllables of one breath of talk: [when it begins, how long, pitch at its start and end, how loud, its vowel] */
function phrase(manner, T) {
  const [, , lo, hi, reach, high, pace] = MANNER[manner], n = Math.round(rnd(lo, hi)), out = [], base = T[0] * high, turn = Math.random() < 0.25 ? 1 : 0; let t = 0.02, f = pick(VOWEL);
  const low = manner === 'dirge', STEP = low ? [0, 3, 5, 7, 10, 12] /* hummed in the minor, lower and slower: how the Mark hums (Session 4087) */ : [0, 2, 4, 7, 9, 12]; let note = Math.floor(rnd(0, 4));
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? i / (n - 1) : 1, last = i === n - 1; let d = rnd(0.72, 1.3) / (T[3] * pace), p0, p1, k = rnd(0.7, 1); do f = pick(VOWEL); while (Math.random() < 0.3);
    if (manner === 'hum' || low) { note = clamp(note + pick([-1, -1, 1, 1, 2, -2, 0]), 0, 5); if (last) note = 0; d = pick(low ? [0.62, 0.62, 1.24] : [0.36, 0.36, 0.72]) * (last ? 1.8 : 1); p0 = p1 = base * 2 ** (STEP[note] / 12); k = 0.8; f = [270, 900, 2200]; }
    else if (manner === 'laugh') { d = rnd(0.16, 0.2); p0 = base * (1.5 - 0.55 * u) * rnd(0.97, 1.03); p1 = p0 * 0.86; k = 1 - 0.55 * u; f = [600, 1350, 2500]; }
    else if (manner === 'shout') { d = last ? rnd(0.3, 0.46) : rnd(0.14, 0.2); p0 = base * (last ? 1.05 : 0.92); p1 = base * (last ? rnd(0.72, 0.9) : 1.02); k = last ? 1 : 0.8; }
    else { const accent = i % 3 === 1 || Math.random() < 0.18 ? 0.17 : 0; if (last) d *= 1.5; p0 = base * (1 + reach * (0.1 - 0.2 * u + accent + rnd(-0.04, 0.04))); p1 = p0 * (last ? 1 + reach * (turn ? 0.22 : -0.14) : 1 + reach * rnd(-0.07, 0.05)); k *= 1 + accent - 0.3 * u; }
    /* pulled toward the middle vowel: said carelessly, and never one that could be told for certain */
    const c = manner === 'shout' || manner === 'hum' || low ? 0 : 0.35, V = [500, 1450, 2500]; out.push([t, d, p0, p1, k, [0, 1, 2].map((j) => (f[j] + (V[j] - f[j]) * c) * T[1])]); t += d * (manner === 'laugh' ? 1.08 : 1);
  }
  return [out, t + 0.12];
}
/* one clip: the buzz (or the breath) of each syllable through three resonances one after another, which glide */
function* speak(ctx, manner, T) {
  if (manner === 'snore') return breathe(ctx, T); if (manner === 'cough') return cough(ctx, T);
  const [sy, secs] = phrase(manner, T), n = Math.floor(secs * SR), d = new Float32Array(n), bright = MANNER[manner][7], air = manner === 'whisper' ? 1 : manner === 'laugh' ? 0.3 : T[2], tilt = 0.1 + 0.3 * bright;
  const a = [0, 0, 0], b = [0, 0, 0], cb = [0, 0, 0], cc = [0, 0, 0], F = [500 * T[1], 1450 * T[1], 2500 * T[1]], BW = HUMMED.has(manner) ? [70, 400, 600] : [85, 130, 210]; let ph = 0, lp = 0, was = 0, i = 0, jit = 0, slow = 0;
  for (let s = 0; s < n; s++) {
    if (s % 4000 === 3999) yield;
    const t = s / SR; while (i < sy.length - 1 && t >= sy[i + 1][0]) i++; const [t0, len, p0, p1, k, V] = sy[i], u = clamp((t - t0) / len, 0, 1), gone = t > t0 + len;
    /* the mouth opens and closes over a syllable; in talk it never quite shuts within a breath */
    const open = gone ? 0 : Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.6, shut = HUMMED.has(manner) ? 0.55 : manner === 'laugh' ? 0 : i && i < sy.length - 1 ? 0.13 : 0, e = k * (gone ? 0 : shut + (1 - shut) * open); slow += 0.006 * (e - slow);
    if (s % 32 === 0) { jit += 0.2 * (rnd(-0.012, 0.012) - jit); for (let j = 0; j < 3; j++) { const to = j ? V[j] : V[0] * (0.62 + 0.38 * open); F[j] += 0.16 * (to - F[j]); const r = Math.exp(-Math.PI * BW[j] / SR); cb[j] = 2 * r * Math.cos(TAU * Math.min(F[j], 7200) / SR); cc[j] = -r * r; } }
    ph += (p0 + (p1 - p0) * u) * (1 + jit + (HUMMED.has(manner) ? 0.012 * Math.sin(TAU * 5.1 * t) : 0)) / SR; if (ph >= 1) ph -= 1;
    /* the throat: open for six tenths of each turn and shut sharply */
    const g = ph < 0.6 ? (ph / 0.6) ** 2 * (3 - 2 * (ph / 0.6)) * (1 - (ph / 0.6) ** 6) : 0, dg = g - was; was = g; lp += tilt * (dg * 9 - lp);
    let x = (manner === 'whisper' ? 0 : lp * (1 - air * 0.5)) + (Math.random() - 0.5) * air * (manner === 'whisper' ? 0.5 : 0.32 * (0.35 + g)); x *= slow;
    for (let j = 0; j < 3; j++) { const y = x * (1 - cb[j] - cc[j]) + cb[j] * a[j] + cc[j] * b[j]; b[j] = a[j]; a[j] = y; x = y; }
    d[s] = x;
  }
  /* and the breath of consonants, about one syllable in two, without which it is sung and not said: a soft hiss or a tick of air between two
     vowels, at random, so that there is still no word in it */
  if (manner === 'talk' || manner === 'merry' || manner === 'prayer' || manner === 'whisper') {
    let sum = 0; for (let q = 0; q < n; q++) sum += d[q] * d[q]; const lvl = Math.sqrt(sum / n) * (manner === 'prayer' ? 0.5 : 0.95);
    for (let q = 0; q < sy.length; q++) { if (Math.random() < 0.5) continue; const hiss = Math.random() < 0.55, len = Math.floor((hiss ? rnd(0.05, 0.1) : 0.022) * SR), from = Math.max(0, Math.floor(sy[q][0] * SR - len * 0.7)), k = lvl * (hiss ? rnd(0.5, 1) : 1.3), low = rnd(0.35, 0.75); let l = 0, m = 0; for (let j = 0; j < len && from + j < n; j++) { const u = j / len, e = hiss ? Math.sin(Math.PI * u) : (1 - u) ** 2; l += low * (Math.random() * 2 - 1 - l); m += 0.5 * (l - m); d[from + j] = d[from + j] * (1 - 0.7 * e) + (l - m) * 2.4 * k * e; } }
  }
  return seal(ctx, d);
}
function cough(ctx, T) {
  const n = Math.floor(0.9 * SR), d = new Float32Array(n), many = Math.random() < 0.5 ? 2 : 3; let l = 0, h = 0;
  for (let c = 0; c < many; c++) { const at = Math.floor((0.02 + c * rnd(0.24, 0.29)) * SR), len = Math.floor(rnd(0.13, 0.2) * SR), k = 1 - 0.25 * c; for (let i = 0; i < len && at + i < n; i++) { const u = i / len, e = Math.min(1, u * 14) * (1 - u) ** 2, w = Math.random() * 2 - 1 + 0.7 * Math.sin(TAU * T[0] * 1.3 * i / SR); l += 0.33 * T[1] * (w - l); h += 0.06 * (l - h); d[at + i] += (l - h) * e * k; } }
  return seal(ctx, d);
}
/* asleep: a rough breath in, a longer one out, and a while of nothing. A clip is one breath */
function breathe(ctx, T) {
  const n = Math.floor(3.5 * SR), d = new Float32Array(n), rate = rnd(24, 34); let l = 0, m = 0;
  for (let i = 0; i < n; i++) { const t = i / SR, u = t / 1.3, o = (t - 1.55) / 1.7, e = u < 1 ? Math.sin(Math.PI * u) ** 1.5 : o > 0 && o < 1 ? 0.3 * Math.sin(Math.PI * o ** 0.7) ** 2 : 0, ph = (t * rate * (1 + 0.1 * Math.sin(3 * t))) % 1, r = u < 1 ? 0.15 + 0.85 * (1 - ph) ** 3 : 0.5; l += (u < 1 ? 0.13 : 0.24) * (Math.random() * 2 - 1 - l); m += 0.03 * (l - m); d[i] = (l - m) * e * r; }
  void T; return seal(ctx, d);
}
/* every clip as loud as every other while it sounds (0.1 RMS over what is not silence), so that the rule above is the only thing that sets a level */
function seal(ctx, d) {
  let sum = 0, on = 0; const W = 160; for (let i = 0; i + W <= d.length; i += W) { let s = 0; for (let j = i; j < i + W; j++) s += d[j] * d[j]; if (s > 1e-9) { sum += s; on += W; } } const k0 = 0.1 / (Math.sqrt(sum / (on || 1)) || 1);
  for (let i = 0; i < d.length; i++) { const y = d[i] * k0; d[i] = 0.75 * Math.tanh(y / 0.75); }
  const b = ctx.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); return b;
}
/* a murmur of many: the talk already made, laid over itself on both sides, round and round with no seam */
function* murmur(ctx, clips, voices, secs) {
  const n = Math.floor(secs * SR), b = ctx.createBuffer(2, n, SR); let sum = 0;
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let v = 0; v < voices; v++) { let at = Math.floor(Math.random() * n), left = n; const own = clips[v % clips.length]; while (left > 0) { const s = pick(own).getChannelData(0), k = rnd(0.7, 1); for (let i = 0; i < s.length; i++) d[(at + i) % n] += s[i] * k; const step = s.length + Math.floor(rnd(0.3, 1.8) * SR); at = (at + step) % n; left -= step; } yield; } for (let i = 0; i < n; i++) sum += d[i] * d[i]; }
  const k = 0.1 / Math.sqrt(sum / (2 * n)); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] *= k; } return b;
}

/* ---------------- the pool ---------------- */
/* what there is of it: SLOTS mouths, two murmurs and the way out, made once (`join`); nothing is made after but the clip each mouth speaks */
let A = null, list = [], how = {}, heard = null, fresh = 0;
const bank = {}, jobs = []; let bed = null, asked = {};
function want(manner) { if (asked[manner] || !MANNER[manner]) return; asked[manner] = true; jobs.push(cast(manner)); if (manner !== 'talk') want('talk'); }
function* cast(manner) {
  const [many, who] = MANNER[manner], B = bank[manner] = THROAT.map(() => []);
  for (let i = 0; i < many; i++) for (let v = 0; v < THROAT.length; v++) if (!who || who.includes(v)) { B[v].push(yield* speak(A.ctx, manner, THROAT[v])); yield; }
  if (manner === 'talk') { bed = yield* murmur(A.ctx, B, 14, 11.3); for (const M of A.beds) { M.src = A.ctx.createBufferSource(); M.src.buffer = bed; M.src.loop = true; M.src.playbackRate.value = M.rate; M.src.connect(M.dull); M.src.start(0, Math.random() * 10); } }
}
/* the throat nearest one's own that has this manner */
const clipsOf = (manner, v) => { const B = bank[manner]; if (!B) return null; for (const e of [0, 2, 4, 6, 1, 3, 5, 7]) { const l = B[(v + e) % 8]; if (l && l.length) return l; } return null; };

function mouth(ctx, out) {
  const m = { dull: ctx.createBiquadFilter(), gain: ctx.createGain(), pan: ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(), row: null, src: null, next: 0, off: 0 };
  m.dull.type = 'lowpass'; m.dull.frequency.value = 5200; m.dull.Q.value = 0.4; m.gain.gain.value = 0; m.dull.connect(m.gain); m.gain.connect(m.pan); m.pan.connect(out); return m;
}
function say(m, clip, rate, now, when) {
  if (m.src) return; const s = A.ctx.createBufferSource(), secs = clip.duration / rate; s.buffer = clip; s.playbackRate.value = rate; s.connect(m.dull); s.start(now + when); m.src = s; m.last = clip; m.end = now + when + secs; A.said++;
  s.onended = () => { s.disconnect(); if (m.src === s) m.src = null; };
}
const PAUSE = { talk: [0.15, 0.9], merry: [0.1, 0.7], whisper: [0.4, 1.8], prayer: [0.5, 1.3], shout: [5, 14], hum: [3, 11], snore: [0.2, 1.1] };

export const Chatter = {
  /* `out`: where the dry voices go; `room` and `hall`: the ways into the room's short answer and the long one */
  join(ctx, { out, room, hall }) {
    const g = (v, to) => { const n = ctx.createGain(); n.gain.value = v; if (to) n.connect(to); return n; }, sum = g(1, out);
    A = { ctx, sum, room: g(0, room), hall: g(0, hall), mouths: [], beds: [], said: 0, ms: 0 }; sum.connect(A.room); sum.connect(A.hall);
    for (let i = 0; i < SLOTS; i++) A.mouths.push(mouth(ctx, sum)); for (const rate of [1, 0.93]) { const M = mouth(ctx, sum); M.rate = rate; A.beds.push(M); }
    bed = null; asked = {}; jobs.length = 0; for (const k of MANNERS) delete bank[k];
  },
  /* who is here now, and how the place is: { half: metres at which a voice is half as loud, room, hall: how much each answers, quiet, laugh: how
     often one laughs } */
  set(rows, o = {}) { list = rows; how = o; fresh = 1; },
  /* each frame */
  tick(now, ear) {
    if (!A) return; if (!list.length && !heard) return;
    if (jobs.length) { const t0 = performance.now(); while (jobs.length && performance.now() - t0 < (A.offline ? 1e9 : SPARE)) if (jobs[0].next().done) jobs.shift(); A.ms += performance.now() - t0; }
    if (fresh || !A.at || now - A.at > 0.12) { this.mix(now, ear); A.at = now; fresh = 0; }
    for (const m of A.mouths) if (m.row && !m.src && now >= m.next) this.turn(m, now);
  },
  mix(now, ear) {
    for (const r of list) want(MANNER[r.manner] ? r.manner : 'talk'); if (how.laugh) { want('laugh'); } if (list.length > 3) want('cough');
    const H = heard = loudness(list, ear, how.half, how.quiet), T = A.mouths, to = (p, v, tc) => p.setTargetAtTime(v, now, tc);
    /* each keeps the mouth they have; one who has none takes one that is free and has fallen silent */
    const by = new Map(H.own.map((o) => [o.row.id, o])); for (const m of T) { const o = m.row && by.get(m.row.id); if (o) { m.row = o.row; this.place(m, o, now); by.delete(o.row.id); } else if (m.row) { m.row = null; to(m.gain.gain, 0, 0.12); m.off = now + 0.5; } }
    for (const o of by.values()) { const m = T.find((q) => !q.row && now >= q.off && !(q.src && q.end > now + 0.4)); if (!m) break; if (m.src) { try { m.src.stop(); } catch (e) { /* over */ } m.src.disconnect(); m.src = null; } m.row = o.row; m.pan.pan && (m.pan.pan.cancelScheduledValues(now), m.pan.pan.setValueAtTime(o.pan, now)); m.next = now + rnd(0, 0.7); m.spoke = false; this.place(m, o, now); }
    [H.rest, H.wall].forEach((b, i) => { const M = A.beds[i]; to(M.gain.gain, b.g, 0.3); to(M.dull.frequency, i ? dull(b.wall) : 3000 * (dull(b.wall) / 5200), 0.3); if (M.pan.pan) to(M.pan.pan, b.pan * 0.8, 0.3); });
    to(A.room.gain, how.room || 0, 0.3); to(A.hall.gain, how.hall || 0, 0.3); if (!list.length) heard = null;
  },
  place(m, o, now) { m.gain.gain.setTargetAtTime(o.g, now, 0.18); m.dull.frequency.setTargetAtTime(dull(o.wall), now, 0.2); if (m.pan.pan) m.pan.pan.setTargetAtTime(o.pan, now, 0.12); },
  /* one whose turn it is says something; one whose turn it is not may laugh at it, or cough */
  turn(m, now) {
    const r = m.row, one = (k) => clipsOf(k, r.v || 0), rate = r.rate || 1; let k = null;
    if (r.on === false) { if (how.laugh && Math.random() < 0.05 * how.laugh) k = 'laugh'; else if (r.manner !== 'snore' && Math.random() < 0.004) k = 'cough'; else { m.next = now + 0.4; return; } }
    else k = m.spoke && how.laugh && Math.random() < 0.1 * how.laugh ? 'laugh' : r.manner;
    const L = one(k) || (k === r.manner ? null : one(r.manner)); if (!L) { m.next = now + 0.1; return; } const c = L.length > 1 ? pick(L.filter((q) => q !== m.last)) : L[0], P = PAUSE[k] || PAUSE.talk; m.spoke = true; say(m, c, rate * rnd(0.97, 1.03), now, 0.01); m.next = m.end + rnd(P[0], P[1]);
  },
  /* for a check that has no ears */
  state() { return { n: list.length, heard, joined: !!A, nodes: A ? 3 + (SLOTS + 2) * 3 + A.mouths.filter((m) => m.src).length + A.beds.filter((m) => m.src).length : 0, speaking: A ? A.mouths.filter((m) => m.src).length : 0, said: A ? A.said : 0, ms: A ? A.ms : 0, waiting: jobs.length, made: MANNERS.filter((k) => bank[k]) }; },
  /* a check that renders ahead of time makes every clip at once */
  set offline(v) { if (A) A.offline = v; },
  want(k) { if (A) want(k); },
};

/* ---------------- what is on the table ---------------- */
/* the small sounds of a room with people in it, each played where somebody sits (game/voices.js) */
export function tableSounds(def, { tone, hiss, filt }) {
  def('cup_down', 0.25, 0.1, (v, t, p) => { tone(v, t, { type: 'triangle', f: 330 * p, to: 210, dur: 0.07, a: 0.001, vol: 0.3 }); hiss(v, t, { f: 900 * p, q: 1.5, dur: 0.04, a: 0.001, vol: 0.4 }); });
  def('cups_meet', 0.5, 0.15, (v, t, p) => { for (const [f, k] of [[1240, 1], [1910, 0.6], [2730, 0.3]]) tone(v, t, { f: f * p, dur: 0.28 * k + 0.08, a: 0.001, vol: 0.07 * k }); hiss(v, t, { f: 1500 * p, q: 2, dur: 0.03, a: 0.001, vol: 0.3 }); });
  def('spoon_plate', 0.4, 0.1, (v, t, p) => { const n = 1 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { const at = t + i * (0.1 + Math.random() * 0.05); tone(v, at, { f: 2350 * p * (1 + i * 0.02), dur: 0.09, a: 0.001, vol: 0.045 }); tone(v, at, { f: 3720 * p, dur: 0.05, a: 0.001, vol: 0.025 }); hiss(v, at, { f: 3000 * p, q: 2, dur: 0.02, a: 0.001, vol: 0.12 }); } });
  def('bench_scrape', 0.7, 0.12, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 420 * p, to: 560 * p, q: 3, dur: 0.34, a: 0.1, hump: 1, vol: 0.6 }); tone(v, t + 0.02, { type: 'sawtooth', f: 128 * p, to: 150 * p, dur: 0.3, a: 0.08, hump: 1, vol: 0.08, dest: filt(v, 'bandpass', 640, 3) }); hiss(v, t + 0.36, { buf: 'brown', ft: 'lowpass', f: 300, q: 0.6, dur: 0.1, a: 0.002, vol: 0.5 }); });
  def('page_over', 0.6, 0.12, (v, t, p) => { hiss(v, t, { f: 2600 * p, to: 4600 * p, q: 0.8, dur: 0.3, a: 0.16, hump: 1, vol: 0.2 }); hiss(v, t + 0.3, { f: 1900 * p, q: 1, dur: 0.12, a: 0.01, vol: 0.22 }); });
  def('dice_roll', 0.7, 0.1, (v, t, p) => { let at = 0; for (let i = 0; i < 8; i++) { tone(v, t + at, { type: 'triangle', f: (1100 + Math.random() * 700) * p, to: 700, dur: 0.03, a: 0.001, vol: 0.12 * (1 - i / 10) }); hiss(v, t + at, { f: 2400 * p, q: 2, dur: 0.02, a: 0.001, vol: 0.2 * (1 - i / 10) }); at += 0.03 + i * 0.012; } });
}
