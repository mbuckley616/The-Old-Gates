// What a throat says, in recordings of real people and animals (Session 3935). Michael, 28 Dec 2026, on the voices of Session 3906: "Generally, I lean towards
// recordings. The other options sounded too raw. However, some of the recorded ones sound too different from one another. I think we can do the recordings for
// now, but putting a pin in this - I may change my mind on this later." So everything here can be turned off: by the player (Recorded voices, in the settings),
// and for good by ON, below. Off, or where a file has not come, every sound is what it was, worked out in code (core/audio.js).
//
//   A VOICE is one throat, and its takes by the MOMENT: hurt, death, light, heavy... The files are sounds/voices/<voice>-<moment>-<n>.mp3, made as one set by
//   tools/voiceset.py, all equally loud. How loud a moment is lies in LOUD here, so that a man hurt is as loud as a woman hurt and an outlaw hurt.
//   ONE ROAD. `Sound.play` asks `answer` first, of every sound by its name. Whoever stands where the sound is asked for (the very `pos` of a body) is who speaks;
//   by their voice and the name of the sound it is a take, or it is nothing of ours. A new creature is a row of VOICES, and a line of `of` and of ASKED.
//   Never the same take twice running; each a little higher or lower; and one throat makes one sound at a time.
//   Nothing waits for a file. Yours are fetched once a game is on, everybody else's when one of them is within FAR of you.
//
// No laugh, no greeting and nothing before a line of talk: his "none of them", twice.
import { G } from '../game/ctx.js';
import { S, lookOf } from '../game/state.js';
import { Sound } from './audio.js';
import { VOICES, LOUD, files, gainOf, has, headOf, urlOf } from './voicetable.js';

export const ON = true;
const FAR = 70;

/* ---- the files ---- */
const got = new Map();   /* a voice: { takes: moment → [{ buf, skip }] } once it has come, { wait } until then */
function fetchTake(file) { return fetch(urlOf(file)).then((r) => { if (!r.ok) throw new Error(file + ' ' + r.status); return r.arrayBuffer(); }).then((b) => Sound.decode(b)).then((buf) => { if (!buf) throw new Error(file); return { buf, skip: headOf(buf) }; }); }
export function ready(voice) {
  const e = got.get(voice); if (e) return e.wait; if (!Sound.ready) return null;
  const row = {}, mine = { takes: null, wait: null }; got.set(voice, mine);
  /* one after another, so that a fight's first second is not spent on opening files */
  mine.wait = (async () => { for (const m in VOICES[voice].takes) { row[m] = []; for (const f of files(voice, [m])) row[m].push(await fetchTake(f)); } mine.takes = row; return true; })()
    .catch(() => { setTimeout(() => { if (got.get(voice) === mine) got.delete(voice); }, 30000); return false; });   /* asked for again, later */
  return mine.wait;
}

/* ---- who ---- */
const MEN = new Set(['bandit', 'chief', 'archer', 'chieftain', 'duelist', 'soldier', 'act_warden']);
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h ^ (h >>> 13)) >>> 0; };
/* a body's own voice and its own pitch, the same every time it is met */
export function voiceOf(e) {
  if (!e) return null; if (e === G.player) return [lookOf(S.c && S.c.look).voice, 1];
  if (e.voice !== undefined) return e.voice;   /* one with a voice of their own, or none (world/raidcaptains.js; Session 4001) */
  const t = e.type || e.kind, h = hash(e.id || t), size = 1 + ((h >>> 8) % 100 / 100 - 0.5) * 0.1;
  if (t === 'wolf') return ['wolf', size * 1.03]; if (t === 'alpha') return ['wolf', 0.86];
  if (t === 'whitebear') return ['bear', size * 0.9]; if (t === 'snowtroll') return ['troll', size * 0.94]; if (t === 'markcaptain') return ['outlaw2', 0.94];   /* the Mark's (Session 4016) */
  if (t === 'bear' || t === 'boar' || t === 'goat' || t === 'troll' || t === 'dead') return [t, size];
  if (!e.bloodless && MEN.has(t)) return [e.row && e.row.look && e.row.look.woman ? 'woman' : h & 1 ? 'outlaw' : 'outlaw2', t === 'chief' || t === 'chieftain' ? 0.94 : size];
  return null;
}
function whoAt(at) { const p = G.player; if (!at) return null; if (p && p.pos === at) return p; for (const a of G.actors) if (a.pos === at) return a; return null; }

/* ---- saying it ---- */
const last = new Map(), now = () => performance.now() / 1000, mouths = new WeakMap();   /* a body: { till, stop, quiet } */
export const heard = [];   /* the last forty said, for a check that has no ears: { who, voice, moment, n } */
/* `over`: it cuts short what the same throat is saying. True if it was said, or if it need not be */
export function utter(who, voice, moment, { vol = 1, pitch = 1, over = true, at = who && who.pos, flat = false } = {}) {
  const V = VOICES[voice], e = got.get(voice); if (!V || !has(voice, moment)) return false; if (!e || !e.takes) { ready(voice); return false; } if (!e.takes[moment].length) return false;
  const m = who && mouths.get(who), t = now(); if (m && m.till > t) { if (!over) return true; if (t - m.from < 0.03) return true; m.stop(); }
  const list = e.takes[moment], k = voice + moment, was = last.get(k); let n = Math.floor(Math.random() * list.length); if (n === was && list.length > 1) n = (n + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length; last.set(k, n);
  const take = list[n], p = pitch * (1 + (Math.random() * 2 - 1) * V.turn), stop = Sound.utter(take.buf, { at: flat ? undefined : at, vol: vol * gainOf(moment), pitch: p, rev: LOUD[moment][1], skip: take.skip });
  if (stop) { if (who) mouths.set(who, { from: t, till: t + take.buf.duration / p - 0.05, stop }); heard.push({ who: who && who.id, voice, moment, n }); if (heard.length > 40) heard.shift(); }
  return true;
}
export const on = () => ON && !(G.settings && G.settings.voices === false);

/* the names the game asks by, as moments: [the voices it may be, the moment], or a function of who speaks */
const ASKED = {
  hurt: 'hurt', death: 'death', bellow: 'bellow',
  wolf_growl: 'growl', wolf_bark: 'bark', wolf_yelp: 'yelp', bear_roar: 'roar', bear_growl: 'growl', bear_huff: 'huff', bear_groan: 'groan', boar_grunt: 'grunt', boar_squeal: 'squeal',
  undead_groan: (e) => (e && e.dead ? 'death' : 'groan'), boss_roar: (e, o) => ((e && e.dead) || (o.vol ?? 1) > 0.7 ? 'roar' : 'grunt'), goat_bleat: 'bleat',
};
const HORSE = { horse_snort: 'snort', horse_whinny: 'whinny' };
/* a sound asked for by its name: true where it has been said here, and false where the game's own is to be played */
function answer(name, o) {
  if (!on()) return false;
  if (name === 'swing_light' || name === 'swing_heavy') { effort(o); return false; }
  if (name === 'jump' || name === 'land') { const p = G.player; if (p && o.at === p.pos && (name === 'jump' || (o.vol ?? 1) > 0.62) && !p.dead) utter(p, voiceOf(p)[0], name, { over: false }); return false; }
  if (HORSE[name]) return utter(null, 'horse', HORSE[name], { vol: o.vol, pitch: o.pitch, at: o.at });
  const q = ASKED[name]; if (!q) return false; const who = whoAt(o.at), kin = name.split('_')[0], v = who ? voiceOf(who) : VOICES[kin] ? [kin, 1] : null; if (!v) return false;   /* (a growl from where nobody stands is still that creature's) */
  const moment = typeof q === 'function' ? q(who, o) : q; if (!has(v[0], moment)) return false;
  /* a creature's cries are as loud as it was asked to be; a man's are the moment's own */
  return utter(who, v[0], moment, { vol: moment === 'hurt' || moment === 'death' ? 1 : o.vol, pitch: v[1] * (o.pitch || 1) * (who && who.dead && moment === 'roar' ? 0.84 : 1) });
}
/* a blow's effort, under the blade: every heavy one of yours and one light one in three; an enemy's a little less often */
let swings = 0;
function effort(o) {
  const who = whoAt(o.at), v = who && !who.dead && voiceOf(who); if (!v || !(has(v[0], 'heavy') || has(v[0], 'light'))) return; const d = who.act && who.act.def, mine = who === G.player, big = d && (d.big || (d.heavy && !mine));
  if (big ? mine || Math.random() < 0.7 : mine ? ++swings % 3 === 0 : Math.random() < 0.25) utter(who, v[0], big ? 'heavy' : 'light', { pitch: v[1], over: false });
}
/* a man struck and still standing: the game had no sound for it. One of the dead, now and then, and a troll seldom */
const struck = new WeakMap();
G.on('hit', (att, tgt) => {
  if (!on() || !tgt || tgt === G.player || tgt.dead || tgt.hp <= 0) return; const v = voiceOf(tgt); if (!v) return;
  const moment = v[0] === 'outlaw' || v[0] === 'outlaw2' || v[0] === 'woman' ? 'hurt' : v[0] === 'dead' || v[0] === 'troll' ? 'grunt' : null; if (!moment || !has(v[0], moment)) return;
  const t = now(), wait = moment === 'hurt' ? 0.5 : v[0] === 'dead' ? 1.1 : 3; if (t - (struck.get(tgt) ?? -9) < wait) return; struck.set(tgt, t); utter(tgt, v[0], moment, { pitch: v[1], over: moment === 'hurt' });
});
/* and one of a band shouts as they find you: the first, for all of them */
let shoutedAt = -9;
G.on('roused', (e) => { if (!on() || !e || e.dead || e.zone !== G.zone) return; const v = voiceOf(e), t = now(); if (!v || !has(v[0], 'shout') || t - shoutedAt < 2.5) return; if (utter(e, v[0], 'shout', { pitch: v[1], over: false })) shoutedAt = t; });

/* a voice chosen with your looks says a word of itself */
G.on('voice', async () => { if (!on() || !G.player) return; const v = voiceOf(G.player)[0]; if (await ready(v) && v === voiceOf(G.player)[0]) utter(G.player, v, 'heavy', { flat: true }); });

/* ---- fetched before they are wanted: yours once a game is on, and whoever's is near ---- */
let looked = 0;
export function look() {
  if (!on() || !G.started || !G.player || !Sound.ready) return; ready(voiceOf(G.player)[0]);
  const p = G.player.pos; for (const a of G.actors) { if (a.zone !== G.zone || a === G.player || a.dead) continue; const x = a.pos.x - p.x, z = a.pos.z - p.z; if (x * x + z * z < FAR * FAR) { const v = voiceOf(a); if (v) ready(v[0]); } }
}
/* asked once a frame, and answered once a second */
export function update(real) { looked += real; if (looked < 1) return; looked = 0; look(); }

Sound.throats(answer);
/* for a check, and for the console */
G.throats = { VOICES, heard, look, ready, voiceOf, utter, answer, got };
