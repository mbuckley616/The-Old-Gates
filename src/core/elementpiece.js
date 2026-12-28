// What is heard as a power is given: one short piece for each of the six elements (Session 3915). Michael, 28 Dec 2026: "each of these should still have some sort
// of mechanical / technical / electrical sound ... something more modern and layered", "largely the same across each magic type", and the choruses "follow what the
// element dictates". Each is four layers, the same four in all six: the element itself, its instrument, its voices, and the machine. They are written and mixed ahead by
// tools/elementpieces.py into sounds/stones/ (its CREDITS.md says whose recordings are in them), and index.html?stones plays them layer by layer.
//
//   const h = elementPiece(school, { at, length })
//     school   'wind' 'water' 'stone' 'fire' 'shadow' 'light', or the schools' own ids: 'gaoth' 'uisce' 'cloch' 'tine' 'scath' 'solas'
//     at       seconds from NOW until the light is home: the great beat of the piece falls there, to the hundredth. 4.1 (a stone's) if nothing is said.
//     length   seconds from now by which it is silent again; it is let go over its last second and a half. If nothing is said it rings out by itself, about 5 s after `at`.
//     vol      1
//     kind     'taken' for the long one gone wrong (below)
//   h.stop(secs)   lets it go over so many seconds (0.4), if the moment is cut short. h.recorded says whether the piece itself is played.
//   readyPiece(school, kinds)   fetches an element's pieces: call it as the player comes near, some seconds before. Nothing ever waits for them. kinds is ['gift', 'wake'], a stone's two, if
//                               nothing is said; a scene whose light is home later than 4.5 s in wants ['great']. It hands back null while the game has no sound yet: ask again.
//
// THE TIMES. All six keep one pulse, 120 to the minute, and its strong beats fall half a second apart, counted back from `at`. Up to `at` = 4.5 the stone's own piece is played, and
// one shorter than 4.1 comes in on its way. Over that the long one is: ten seconds of climbing before the beat, and it too comes in on its way where `at` is under 10.1. Longer than
// that and it begins late, 10.1 seconds before the beat. So a scene of any length need only say when its light is home; one that begins its light on a half second before that falls on the pulse.
// What is under it at the beat is best kept silent: nothing else of the game's should strike there.
//
// Until the file has come (or where it never does) the old chant is played, worked out in code, with its own beat at the same moment (`stand`; core/stonesounds.js hands it over).
// One piece at a time: a new one lets the last go. It goes out by the effects' volume. This file imports nothing.
export const ELEMENTS = ['wind', 'water', 'stone', 'fire', 'shadow', 'light'];
const OWN = { gaoth: 'wind', uisce: 'water', cloch: 'stone', tine: 'fire', scath: 'shadow', solas: 'light' };
export const elementOf = (school) => OWN[school] || (ELEMENTS.includes(school) ? school : 'wind');
/* seconds into each file at which its beat falls: the stone waking, the stone giving, and the long one; and the long one gone wrong, for a gate's light taken and not given (Session 3932):
   at its beat no chord opens, and one thin line is left, which breaks off 4.2 s after. The wind and water have one (`SOUR`): the others are given their long one, run low and slow */
export const BEATS = { wake: 2.2, gift: 4.1, great: 10.1, taken: 10.1 }, SOUR = new Set(['wind', 'water']);
export const fileOf = (el, kind = 'gift') => new URL('../../sounds/stones/' + el + (kind === 'gift' ? '' : '-' + kind) + '.mp3', import.meta.url).href;

/* over the battle music by seven to nine decibels, and level with the great gates' own openings (measured at the ear, Session 3915) */
const LEVEL = 0.7;
let way = null, stand = null, last = null; const bufs = new Map();
/* the way in to the game's sound, and what is played until a file is there */
export function wirePieces(getWay, standIn) { way = getWay; stand = standIn; }
function fetched(c, el, kind) {
  const k = el + kind; let e = bufs.get(k); if (e && e.c === c) return e; bufs.set(k, e = { c, buf: null });
  e.done = fetch(fileOf(el, kind)).then((r) => { if (!r.ok) throw new Error(k + ' ' + r.status); return r.arrayBuffer(); }).then((b) => c.decodeAudioData(b)).then((b) => { e.skip = lead(b); e.buf = b; }, () => { setTimeout(() => { if (bufs.get(k) === e) bufs.delete(k); }, 20000); /* asked for again, later */ });
  return e;
}
/* an mp3 has a moment of nothing before it, and not the same moment in every browser: each file begins with one dry sample at a set place, before its music, to measure by */
export function lead(b) { const d = b.getChannelData(0), n = Math.min(d.length, Math.round(b.sampleRate * 0.12)); let at = -1, m = 0.02; for (let i = 0; i < n; i++) { const a = Math.abs(d[i]); if (a > m) { m = a; at = i; } } return at < 0 ? 0 : at / b.sampleRate; }
const own = (el, k) => (k === 'taken' && !SOUR.has(el) ? 'great' : k);
export function readyPiece(school, kinds = ['gift', 'wake']) { const w = way && way(), el = elementOf(school); return w ? Promise.all(kinds.map((k) => fetched(w[0], el, own(el, k)).done)) : null; }

export function elementPiece(school, { at = BEATS.gift, length = 0, vol = 1, kind = at > 4.5 ? 'great' : 'gift' } = {}) {
  const none = { recorded: false, stop() {} }, w = way && way(); if (!w) return none;
  const [c, out] = w, el = elementOf(school), now = c.currentTime + 0.02, low = own(el, kind) !== kind ? 0.9 : 1, e = fetched(c, el, own(el, kind)); if (last) last.stop(0.3);
  vol *= LEVEL; const g = c.createGain(); g.connect(out); g.gain.value = vol; let src = null, over = false;
  if (e.buf) {
    src = c.createBufferSource(); src.buffer = e.buf; src.playbackRate.value = low; src.connect(g); const off = BEATS[kind] - at * low;
    if (off > 0.02) { g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(vol, now + Math.min(0.45, at * 0.3)); }
    src.start(now + Math.max(0, -off / low), e.skip + 0.02 + Math.max(0, off)); src.onended = () => { over = true; try { g.disconnect(); } catch (x) { /* gone already */ } };
  } else if (stand) stand(c, g, now, { el, at, kind });
  if (length) { const t = now + Math.max(0.5, length - 1.5); g.gain.setValueAtTime(vol, t); g.gain.linearRampToValueAtTime(0, now + Math.max(0.6, length)); }
  return last = { recorded: !!src, el, kind, stop(secs = 0.4) { if (over) return; over = true; const t = c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, secs / 4); if (src) src.stop(t + secs * 1.5); else setTimeout(() => { try { g.disconnect(); } catch (x) { /* gone already */ } }, secs * 1500); } };
}
/* the moment it goes with was cut short */
export const hushPiece = (secs = 0.5) => { if (last) last.stop(secs); };
