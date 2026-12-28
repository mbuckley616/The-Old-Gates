// The voice of the thing in the ice, recorded (Session 3963): seven files in sounds/icebound/, mixed by tools/icescream.py from beasts and people (its CREDITS.md). They are fetched as a fight with
// it is made ready (`readyVoice`), and nothing waits for them: until one has come, or where it never does, icebound-sounds.js plays what it works out in code.
export const TAKES = ['scream', 'roar', 'lunge', 'maul', 'yelp', 'shaken', 'draw'], fileOf = (k) => new URL('../../sounds/icebound/' + k + '.mp3', import.meta.url).href;
let way = null; const bufs = new Map(); export const wireVoice = (get) => { way = get; };
/* true once all that is wanted has been asked for: false while the game has no sound yet */
export function readyVoice(c = way && way()?.[0]) {
  if (!c) return false; for (const k of TAKES) { if (bufs.has(k)) continue; const e = { buf: null }; bufs.set(k, e); e.done = fetch(fileOf(k)).then((r) => { if (!r.ok) throw new Error(k + ' ' + r.status); return r.arrayBuffer(); }).then((b) => c.decodeAudioData(b)).then((b) => { e.buf = b; }, () => { setTimeout(() => { if (bufs.get(k) === e) bufs.delete(k); }, 20000); }); } return true;
}
/* all of it here, for whoever plays every sound there is (src/soundsall.js) */
export const voiceHere = () => { readyVoice(new OfflineAudioContext(1, 1, 32000)); return Promise.all([...bufs.values()].map((e) => e.done)); };
export const cameVoice = () => TAKES.filter((k) => bufs.get(k)?.buf);
/* a take, into a sound of the game's own (`v`), at the pitch it was asked for: false where it is not there to play */
export function utter(v, t, k, p, vol) { const e = bufs.get(k), c = v.out.context; if (!e || !e.buf) { readyVoice(c); return false; } const s = c.createBufferSource(), g = c.createGain(); s.buffer = e.buf; s.playbackRate.value = p; g.gain.value = vol; s.connect(g); g.connect(v.out); s.start(t); v.srcs.push(s); return true; }
