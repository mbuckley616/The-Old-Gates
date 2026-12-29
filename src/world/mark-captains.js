/* The Mark's seven captains, and how a piece of adamant is earned (Session 4103). Michael took A on #3630, 29 Dec 2026: "The island's seven captains own the crystal. Beat one in the ring of
   shields and you've earned one piece of gear. Then you strike the shard at the anvil, in time and along its cracks. A bad blow breaks it." And: "a full set means beating six of the seven."
   ONE CAPTAIN, ONE TOKEN, ONE SHARD, ONE PIECE. This file is who they are, which of them stands in the ring on a day, and what the character has had from each. It draws nothing and nobody fights in it:
   the ring is mark-wild-ring.js, the men mark-ring-men.js (and the great axe's own, mark-wild-axe.js), the weight mark-mine-works.js, the anvil mark-anvil.js.
   WHO STANDS is worked out from the day and the world's seed, never rolled as it is asked: the first of them until he is beaten, and after that one of those whose token you have not had.
   WHAT IS KEPT is the character's (`S.c.met`), three things, each by its name and no count anywhere:
     captain:<id>          the day you beat them
     captain:<id>:shard    what became of their token's shard: 'fell' (the weight was let go for it), 'broke' (at the anvil, and another is not bought), or what was made of it ('sword')
     captains:lost         the day you were last beaten: nobody fights you twice in a day. Nought: you have heard of the ring, and not lost in it */
import { G } from '../game/ctx.js';
import { S, give, take, count } from '../game/state.js';
import { errand } from '../game/questmarks.js';
import { rng } from '../core/util.js';

/* `sign`, `c`, `q`: whose tower and flag at the keep is theirs (`SEVEN`, mark-keep-kit.js). `built`: their fight is. In the order they are to be met by one who asks who is worst */
export const CAPTAINS = [
  { id: 'osk', name: 'Osk', title: 'Captain of the Ring', he: 'he', c: 0x27506e, q: 0xd2c6a8, sign: 'bars', arms: 'a sword and a shield', built: true, first: true, tip: 'He’s the youngest. He never knows when to stop swinging, and then he falls over his own feet.' },
  { id: 'inga', name: 'Inga', title: 'Captain of the Ring', he: 'she', c: 0x3f5d3a, q: 0xd2c6a8, sign: 'peak', arms: 'a mace and a tall shield', built: true, tip: 'She doesn’t step back for anybody. Don’t stand in front of that shield. Get round behind it.' },
  { id: 'hakon', name: 'Hakon', title: 'Captain of the Ring', he: 'he', c: 0xb27c2a, q: 0x26282d, sign: 'ring', arms: 'a spear', built: true, tip: 'He’s twice as long as you are, with the spear. Get in close to him, and he hasn’t a notion what to do.' },
  { id: 'gunnar', name: 'Gunnar', title: 'Captain of the Ring', he: 'he', c: 0x8f2a1f, q: 0xd2c6a8, sign: 'wave', arms: 'a great axe', built: true, tip: 'He starts with a small axe and ends with a big one. When the big one sticks in the ice, that’s when you hit him.' },
  { id: 'ketil', name: 'Ketil', title: 'Captain of the Ring', he: 'he', c: 0xc4b795, q: 0x7e2a20, sign: 'bars', arms: 'two throwing axes', built: true, tip: 'He throws them. Then he has to go and pick them up.' },
  { id: 'svala', name: 'Svala', title: 'Captain of the Ring', he: 'she', c: 0x5a2638, q: 0xc08a35, sign: 'peak', arms: 'two knives', built: true, tip: 'You’ll lose sight of her. When you do, turn round.' },
  { id: 'eirik', name: 'Eirik', title: 'Captain of the Ring', he: 'he', c: 0x2a2d34, q: 0xc08a35, sign: 'star', arms: 'a greatsword', built: true, tip: 'He waits for you to swing first. So don’t.' },
];
const BY = Object.fromEntries(CAPTAINS.map((c) => [c.id, c])), TOKEN = (id) => 'token_' + id, NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
export const captain = (id) => BY[id];
/* the hours they stand there, by the clock */
export const HOURS = [9, 16];
export const inHours = (h) => h >= HOURS[0] && h < HOURS[1];
/* (their tokens are things of game/metals.js, which is there before any save is opened) */

/* ---------------- what the character has had of them ---------------- */
const FELL = 'fell', BROKE = 'broke';
const met = () => (S.c && S.c.met) || {}, key = (id, k) => 'captain:' + id + (k ? ':' + k : '');
export const today = () => (S.w && S.w.day) || 1;
export const won = (id) => met()[key(id)] || 0;
/* somebody has told you of the ring */
export const heard = () => met()['captains:lost'] !== undefined;
export function hear() { if (!heard()) S.c.met['captains:lost'] = 0; }
const shard = (id) => met()[key(id, 'shard')];
export const everLost = () => (met()['captains:lost'] || 0) > 0;
export const lost = () => met()['captains:lost'] === today();
/* the tokens in hand, oldest first; and of those the first the weight has not been let go for */
export const tokens = () => CAPTAINS.filter((c) => won(c.id) && [undefined, FELL, BROKE].includes(shard(c.id))).sort((a, b) => won(a.id) - won(b.id));
export const owed = () => tokens().find((c) => !shard(c.id)) || null;
export const beaten = () => CAPTAINS.filter((c) => won(c.id));
/* the named changes. Beaten: their token is yours from that moment, whatever becomes of the talk after it */
export function win(id, day = today()) { if (won(id)) return false; S.c.met[key(id)] = day; if (!count(TOKEN(id))) give(TOKEN(id), 1, true); G.emit('captains', id); G.emit('save'); return true; }
export function lose(day = today()) { S.c.met['captains:lost'] = day; G.emit('captains'); G.emit('save'); }
export function strikeFor(id) { S.c.met[key(id, 'shard')] = FELL; G.emit('captains', id); }
/* one token for one piece: the first whose shard has been had, else the first there is */
export function spend(kind) { const L = tokens(), c = L.find((q) => shard(q.id)) || L[0]; if (!c) return false; S.c.met[key(c.id, 'shard')] = kind; if (count(TOKEN(c.id))) take(TOKEN(c.id), 1); G.emit('captains', c.id); return true; }

/* its shard is in pieces, and she has another for gold: the token is still good */
const inWork = () => tokens().find((q) => shard(q.id)) || null;
export const broke = () => { const c = inWork(); return !!c && shard(c.id) === BROKE; };
export function breakIt() { const c = inWork(); if (c) S.c.met[key(c.id, 'shard')] = BROKE; }
export function mended() { const c = inWork(); if (c) S.c.met[key(c.id, 'shard')] = FELL; }

/* ---------------- who stands ---------------- */
/* on a day: whoever you beat that day is still there for the rest of it. With every token had it is any of them, for the sport of it, and there is nothing to win */
export function stands(day = today()) {
  const all = CAPTAINS.filter((c) => c.built), left = all.filter((c) => !won(c.id) || won(c.id) >= day), L = left.length ? left : all; if (L[0].first && left.length) return L[0];
  return L[Math.floor(rng('mark:captain:' + ((S.w && S.w.seed) || 0) + ':' + day)() * L.length)];
}
export const anyLeft = () => CAPTAINS.some((c) => c.built && !won(c.id));
export const howMany = (n) => NUM[n] || String(n);
/* WHERE IT GOES NEXT, for the compass, the maps and the marks in the world: once somebody has said it to you (the breaker, the man at the weight) or you have a token. It is no quest */
errand(() => {
  if (!S.c || !S.w) return null; const t = tokens(), row = (o) => [{ key: 'captains', name: 'A Captain’s Token', ...o }], mine = { zone: 'mark-mine' };
  if (t.length) return count('adamant_shard') || broke() ? row({ on: 'person', words: 'The breaker', x: 8.3, y: 0, z: 18.3, ...mine }) : owed() ? row({ on: 'thing', words: 'The weight', x: 9.6, y: -12, z: -7, ...mine }) : row({ on: 'area', r: 9, words: 'Your shard, at the bottom', x: 9, y: -34, z: 6, ...mine });
  if (!heard() || !anyLeft() || lost() || won(stands().id) === today()) return null; return row({ on: 'person', words: stands().name + (inHours(G.sky ? G.sky.hour : 12) ? ', until four' : ', from nine until four'), x: 740, z: -320, zone: 'mark' });
});

/* for a jump-in: every other of them has been beaten and had his piece, some days ago, and this one stands there */
export function onlyLeft(id) { S.w.day = Math.max(S.w.day || 1, 9); for (const c of CAPTAINS) if (c.id !== id && c.built) { S.c.met[key(c.id)] = 1; S.c.met[key(c.id, 'shard')] = 'dagger'; } }
