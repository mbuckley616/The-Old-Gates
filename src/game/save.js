// The saves (backlog 3.8; Session 3598; Michael's B on DECISION #199). The player has several characters and several saves of
// each. A save is two rows: who you are (`...c`) and the world you did it in (`...w`). They are written together and read
// together, but neither needs the other's shape, so one could travel without the other.
//
// WHERE A SAVE IS. The rows are the register: there is no list of them to fall out of step, or for two open windows to
// write over each other. A row's key is `og2.save[.<who>][.<slot>].<c|w>`.
//   who    a character: nothing for the first (so the one save there was before Session 3598 is the first character's, where
//          it always lay), `kept` for what a new game used to set aside, and `k...` for every one begun since.
//   slot   nothing for the one the game writes by itself, `s...` for one the player made, and `back` for where you were
//          when you last loaded another (`keep`), so that loading costs nobody anything.
// WHO: 8 characters. MADE: 8 saves each, and the game's two. Measured in Session 3598: a save is 1,600 characters at the
// start and 35,000 with one of everything carried, every quest done and a journal of 120 entries. Eighty like the second
// would be 2.8 million; Chrome and Firefox give a site 5 million, Safari half that, and a store that is full loses nothing
// and says so. Their pictures are elsewhere (game/picture.js).
//
// NOTHING IS LOST BUT BY THE PLAYER'S OWN PRESS. A write that fails puts back what was there and says why (`trouble`). A
// character open in two windows becomes two characters (`write`). A save this build cannot read stays where it is, with the reason.
//
// Each row carries the number of its own shape, `v`. A build that changes what a row holds adds a step to STEPS, and a
// step that has landed is never edited: someone's save has already been through it.
import { G } from './ctx.js';
import { S, ITEMS, newGame } from './state.js';
import { QUESTS } from './quests.js';
import { Picture } from './picture.js';

const OWN = 'og2.save';
let P = OWN;
export const WHO = 8, MADE = 8;
const key = (who, slot, row) => [P, who, slot, row].filter(Boolean).join('.');
const plain = (v) => v && typeof v === 'object' && !Array.isArray(v);
function merge(into, from) { for (const k in from) { if (plain(from[k]) && plain(into[k])) merge(into[k], from[k]); else into[k] = from[k]; } }

// STEPS.c[n] takes a character row of shape n and gives it back in shape n + 1; STEPS.w does the same for the world.
// The newest shape is the number of steps. A row with no number is the slice's (before Session 3155): shape 0.
const STEPS = {
  /* 0 to 1: the slice's rows carried no number, and their shape is this one */
  c: [
    (c) => c,
    /* 1 to 2 (Session 3165): the six skills became the book's list. Evasion is Acrobatics, with what it had learnt; the
       count toward the level was of five and is of ten or more, so what was banked is doubled. The skills the book adds,
       and the majors and minors, are a new character's (fresh() in game/state.js). */
    (c) => {
      const k = c.skills;
      if (plain(k) && 'evasion' in k) { if (!('acrobatics' in k)) k.acrobatics = k.evasion; delete k.evasion; }
      if ('ups' in c) { if (!('marks' in c)) c.marks = Math.max(0, c.ups | 0) * 2; delete c.ups; }
      return c;
    },
    /* 2 to 3 (the character you make, backlog 1.1): a character carries what was laid on it. Every one before this woke
       with the sword */
    (c) => { if (!c.laid) c.laid = 'sword'; return c; },
    /* 3 to 4 (embers, backlog 1.13): a character carries how many blows each warm thing has left. One with no number
       has not been used and is full, so a Brand carried before this is warm */
    (c) => { if (!plain(c.warm)) c.warm = {}; return c; },
    /* 4 to 5 (Session 3457): a level is points placed in five attributes (game/attrs.js), two a level, where it was
       one choice of Health +10, Stamina +10 or Magicka +8. Each choice already made becomes the matching point: Vigour
       is 10 health, as the choice was; Will is 8 magicka, as it was; Endurance is 8 stamina, and the 2 over stay in
       `bonus`, so nobody loses what they had. Whatever else `bonus` held (a sigil's magicka) stays there. Then one
       more point is owed for every level taken, and one for each choice that was still owed */
    (c) => {
      const b = plain(c.bonus) ? c.bonus : (c.bonus = { hp: 0, stam: 0, mp: 0 }), lv = Math.max(0, (c.level | 0) - 1), owed = Math.min(lv, Math.max(0, c.pending | 0));
      const made = lv - owed, vig = Math.min(made, Math.max(0, Math.floor((+b.hp || 0) / 10))), end = Math.min(made - vig, Math.max(0, Math.floor((+b.stam || 0) / 10))), will = Math.min(made - vig - end, Math.max(0, Math.floor((+b.mp || 0) / 8)));
      b.hp = (+b.hp || 0) - vig * 10; b.stam = (+b.stam || 0) - end * 8; b.mp = (+b.mp || 0) - will * 8;
      c.attrs = { vig, end, might: 0, fin: 0, will }; c.points = lv + owed; delete c.pending;
      return c;
    },
    /* 5 to 6 (Session 3461): the flask takes several effects, so what was one id is a list (`brew`, `brewed`;
       game/brew.js), 'plain' being none; and Alchemy is a skill of the book, a minor at a minor's beginning for every
       character made before it */
    (c) => {
      for (const k of ['brew', 'brewed']) { const v = c[k]; c[k] = Array.isArray(v) ? v : typeof v === 'string' && v !== 'plain' ? [v] : []; }
      if (plain(c.skills) && !('alchemy' in c.skills)) { c.skills.alchemy = [10, 0]; if (Array.isArray(c.minors) && !(Array.isArray(c.majors) && c.majors.includes('alchemy')) && !c.minors.includes('alchemy')) c.minors.push('alchemy'); }
      return c;
    },
    /* 6 to 7 (Session 3495): the Stamina Tonic is gone and yarrow, a herb, is in its place, one for one */
    (c) => {
      if (Array.isArray(c.inv)) { let n = 0; c.inv = c.inv.filter((q) => !(Array.isArray(q) && q[0] === 'tonic' && (n += +q[1] || 0, true))); if (n > 0) { const y = c.inv.find((q) => Array.isArray(q) && q[0] === 'yarrow'); if (y) y[1] = (+y[1] || 0) + n; else c.inv.push(['yarrow', n]); } }
      return c;
    },
    /* 7 to 8 (Session 3605): Sneak is a skill of the book, a minor at a minor's beginning for every character made before it */
    (c) => {
      if (plain(c.skills) && !('sneak' in c.skills)) { c.skills.sneak = [10, 0]; if (Array.isArray(c.minors) && !(Array.isArray(c.majors) && c.majors.includes('sneak')) && !c.minors.includes('sneak')) c.minors.push('sneak'); }
      return c;
    },
    /* 8 to 9 (Session 3640): a cloak is a thing worn, in a slot of its own. Every character before this wore the blue
       one, which was part of the body: it is now a thing in the pack, and on */
    (c) => {
      if (plain(c.equip) && !('cloak' in c.equip)) { c.equip.cloak = 'blue_cloak'; if (Array.isArray(c.inv) && !c.inv.some((q) => Array.isArray(q) && q[0] === 'blue_cloak')) c.inv.push(['blue_cloak', 1]); }
      return c;
    },
    /* 9 to 10 (Session 3673; his A on #3181): a Healing Draught is a pickup and never carried, so those in the pack are
       their price in gold, 18 each. (The numbers are written out: a step never follows a table that may change) */
    (c) => {
      if (Array.isArray(c.inv)) { let n = 0; c.inv = c.inv.filter((q) => !(Array.isArray(q) && q[0] === 'draught' && (n += Math.max(0, +q[1] || 0), true))); if (n) c.gold = (+c.gold || 0) + 18 * n; }
      return c;
    },
  ],
  w: [(w) => w,
    /* 1 to 2 (Session 3495): and a tonic lying on the ground is yarrow lying there */
    (w) => { if (Array.isArray(w.drops)) for (const d of w.drops) if (d && d.id === 'tonic') d.id = 'yarrow'; return w; },
    /* 2 to 3 (Session 3673): and those kept in a rented room's chest are gold as well. The purse is the character's row and a
       step sees one row, so what they come to is written down here (`owed`) and paid as the two are put together
       (`settle`). One lying on the ground stays, and is the pickup */
    (w) => {
      let n = 0; if (plain(w.stores)) for (const id in w.stores) if (Array.isArray(w.stores[id])) w.stores[id] = w.stores[id].filter((q) => !(Array.isArray(q) && q[0] === 'draught' && (n += Math.max(0, +q[1] || 0), true)));
      if (n) w.owed = (+w.owed || 0) + 18 * n; return w;
    },
    /* 3 to 4 (Session 3785): three rooms were built into the crypt between its long hall and its last stair, which stands 52 m
       further north for them. One saved in the crypt before that has its grille open (its chest may be open already, with no key
       in it); and one who was past the hall is on the same step of the stair, with the rooms between behind them: the stone door
       down and what waits there put down. The four rooms before are where they were. (Numbers written out, not read) */
    (w) => {
      if (w.zone !== 'crypt') return w;
      if (!plain(w.flags)) w.flags = {}; w.flags.crypt_grille = true;
      if (Array.isArray(w.drops)) for (const d of w.drops) if (d && d.zone === 'crypt' && d.z <= -66) d.z -= 52;
      if (Number.isFinite(w.z) && w.z <= -66) { w.z -= 52; w.flags.crypt_shrine = true; if (!plain(w.dead)) w.dead = {}; for (const i of [3, 4, 5, 6]) w.dead['crypt:' + i] = true; }
      return w;
    },
    /* 4 to 5 (Session 3934): the last fight of the lesser gate is the Warden, and the fire elemental that was is out in the Deepwood. One
       who had beaten it there has the way on open behind them still, and whoever keeps it is down */
    (w) => { if (plain(w.dead) && w.dead['gate2:ember']) { w.dead['gate2:warden'] = true; delete w.dead['gate2:ember']; } return w; },
    /* 5 to 6 (Session 4097): the sea was made more than twice as wide, and everything in it but the home coast lies elsewhere. Whoever was at a place is at it still, to the hand's
       breadth, and so is the ship by herself; one between places is as far along the same crossing as before. What stands on the chart goes where the place went */
    (w) => {
      if (plain(w.chart)) for (const id in w.chart) { const q = w.chart[id], p = WIDE.places[id]; if (Array.isArray(q) && p && Number.isFinite(q[1]) && Number.isFinite(q[2])) { q[1] += p[2] - p[0]; q[2] += p[3] - p[1]; } }
      const s = w.sea; if (!Array.isArray(s) || s.length !== 5 || !s.every(Number.isFinite)) return w; const out = w.zone === 'sea' && Number.isFinite(w.x) && Number.isFinite(w.z), X = s[0] + w.x, Z = s[1] + w.z, own = Array.isArray(w.aboard);
      const ship = widened(s[2], s[3]), you = !out || own || Math.hypot(X - s[2], Z - s[3]) < 400 ? ship : widened(X, Z);
      /* one with grass under them, and nothing that has a place of its own near: they are on the low green island, which lies where the day has it (game/crossing.js, `back`) */
      if (out && !own && Number.isFinite(w.y) && w.y > 0.4 && !you[2]) w.onIsle = true;
      s[0] += you[0]; s[1] += you[1]; s[2] += ship[0]; s[3] += ship[1]; return w;
    },
  ],
};
/* the sea before Session 4097 and after it, for the step above (numbers written out, not read: they are what those saves were made in). A place: x, z before, x, z after, and how far
   round it is its own. A way: its points before, and after */
const WIDE = {
  places: { light: [620, -5250, 800, -9000, 700], perch: [2950, -3650, 3450, -4700, 700], town: [1080, -3980, 650, -5300, 700], rings: [620, -7250, -300, -11900, 800], fog: [-1050, -4750, -1150, -8050, 800], ice: [-950, -8250, -2200, -14600, 900],
    slige: [-1500, -6480, -3700, -13700, 700], aurenne: [2480, -5900, 4700, -10500, 700], arch: [2590, -4640, 4560, -9300, 180], stacks: [2220, -5120, 3540, -7500, 180] },
  ways: [[[[1700, -1468], [2130, -1700], [2350, -2700], [2380, -4200], [2440, -5880]], [[1700, -1468], [2130, -1700], [2500, -3600], [3100, -6000], [4200, -8600], [4660, -10480]]],
    [[[1700, -1468], [2130, -1700], [2150, -3300], [1300, -4450], [-300, -5450], [-1440, -6460]], [[1700, -1468], [2130, -1700], [2150, -3500], [900, -6200], [-1500, -9600], [-3640, -13680]]],
    [[[-1440, -6460], [-300, -6350], [1300, -6250], [2440, -5880]], [[-3640, -13680], [-1800, -13300], [1500, -12100], [4660, -10480]]]],
};
/* how far one at (x, z) of the old sea is moved, and by what place, if by one: [dx, dz, id]. Off the home coast, nothing has moved */
function widened(x, z) {
  if (z > -2300) return [0, 0, '']; let best = null, d = 1e9;
  for (const id in WIDE.places) { const p = WIDE.places[id], e = Math.hypot(x - p[0], z - p[1]) / p[4]; if (e < 1 && e < d) { d = e; best = [p[2] - p[0], p[3] - p[1], id]; } } if (best) return best;
  const long = (P) => P.slice(1).map((q, i) => Math.hypot(q[0] - P[i][0], q[1] - P[i][1])), sum = (L) => L.reduce((a, b) => a + b, 0); let share = 0, to = null, side = 0; d = 1e18;
  for (const [A, B] of WIDE.ways) { const L = long(A), all = sum(L); let at = 0; for (let i = 0; i < L.length; i++) { const [ax, az] = A[i], ux = (A[i + 1][0] - ax) / L[i], uz = (A[i + 1][1] - az) / L[i], t = Math.max(0, Math.min(L[i], (x - ax) * ux + (z - az) * uz)), e = Math.hypot(x - ax - ux * t, z - az - uz * t); if (e < d) { d = e; share = (at + t) / all; to = B; side = (z - az) * ux - (x - ax) * uz; } at += L[i]; } }
  /* (never further to one side of it than there is known to be open water) */
  const L = long(to); let m = share * sum(L), i = 0; while (i < L.length - 1 && m > L[i]) m -= L[i++]; const ux = (to[i + 1][0] - to[i][0]) / L[i], uz = (to[i + 1][1] - to[i][1]) / L[i], o = Math.max(-110, Math.min(110, side)); return [to[i][0] + ux * m - uz * o - x, to[i][1] + uz * m + ux * o - z, ''];
}
const WHY = {
  damaged: 'This save is damaged and cannot be read.',
  half: 'Half of this save is missing, and the rest cannot be read alone.',
  newer: 'This save was made by a newer build of the game than this one. Reload the page to fetch that build.',
  carry: 'This save is from an older build and could not be brought up to this one.',
  broke: 'The game stumbled on this save and could not open it.',
};
const TROUBLE = {
  full: 'Not saved: this browser has no room left for the game. Your last save is still there. Delete an old one to make room.',
  shut: 'Not saved: this browser will not let the game keep anything (a private window?).',
  who: 'Not saved: there is no room for another character. Delete one from Load.',
  made: 'You have eight saves of this character. Save over one, or delete one.',
  other: 'This character is being played in another window, so this one goes on as a character of its own.',
};

const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const put = (k, v) => { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); };

// one row brought up to this build's shape, or the reason it cannot be
function lift(row, steps) {
  let v = row.v === undefined ? 0 : row.v;
  if (!Number.isInteger(v) || v < 0) return 'damaged';
  if (v > steps.length) return 'newer';
  try { for (; v < steps.length; v++) row = steps[v](row) || row; } catch (e) { return 'carry'; }
  if (!plain(row)) return 'carry';
  row.v = steps.length; return row;
}
// what this build does not know is left out rather than left to break it (a step should have renamed it)
function mend(c) {
  if (plain(c.quests)) for (const q in c.quests) if (!QUESTS[q]) delete c.quests[q];
  if (Array.isArray(c.inv)) c.inv = c.inv.filter((q) => Array.isArray(q) && ITEMS[q[0]] && q[1] > 0);
  if (plain(c.equip) && Array.isArray(c.inv)) for (const s in c.equip) if (c.equip[s] && !c.inv.some((q) => q[0] === c.equip[s])) c.equip[s] = null;
}
// what a step of the world's owes the character's purse: paid as the pair is read, and gone from the world with it
function settle(c, w) { if (w.owed > 0) c.gold = (+c.gold || 0) + w.owed; delete w.owed; }
// what lies in a pair of rows, read but not taken up: `state` is 'ok' (with both rows, in this build's shape), 'none', or a
// reason from WHY (with whatever of the two could be made out, for a name to show). Nothing is written.
function open(sc, sw) {
  if (sc === null && sw === null) return { state: 'none' };
  const part = (t) => { try { const o = JSON.parse(t); return plain(o) ? o : null; } catch (e) { return null; } }, rc = sc === null ? null : part(sc), rw = sw === null ? null : part(sw), bad = (state) => ({ state, rc, rw });
  if (sc === null || sw === null) return bad('half');
  if (!rc || !rw) return bad('damaged');
  const c = lift(rc, STEPS.c); if (typeof c === 'string') return bad(c);
  const w = lift(rw, STEPS.w); if (typeof w === 'string') return bad(w);
  mend(c); settle(c, w);
  return { state: 'ok', c, w };
}
const raw = (who, slot) => [get(key(who, slot, 'c')), get(key(who, slot, 'w'))];
const look = (who, slot) => open(...raw(who, slot));

// ---- the register: read off the rows themselves
const IS_WHO = /^k[0-9a-z]+$/, IS_SLOT = /^(back|s[0-9a-z]+)$/;
/* every pair of rows there is under this prefix, as [who, slot] */
function pairs() {
  const at = new Map(); let ks = []; try { ks = Object.keys(localStorage); } catch (e) { /* no store */ }
  for (const k of ks) {
    if (!k.startsWith(P + '.')) continue; const q = k.slice(P.length + 1).split('.'), row = q.pop(); if (row !== 'c' && row !== 'w') continue;
    const who = q.length && IS_WHO.test(q[0]) ? q.shift() : '', slot = q.length && IS_SLOT.test(q[0]) ? q.shift() : ''; if (!q.length) at.set(who + '.' + slot, [who, slot]);
  }
  return [...at.values()];
}
const num = (v) => (Number.isFinite(v) ? v : 0);
/* one save as a page shows it. `ref` ({ who, slot }) is how it is asked for */
function entry([who, slot]) {
  const r = look(who, slot), c = r.c || r.rc || {}, w = r.w || r.rw || {};
  return { ref: { who, slot }, key: key(who, slot), kind: slot === '' ? 'auto' : slot === 'back' ? 'back' : 'made', state: r.state, why: WHY[r.state] || '', name: typeof c.name === 'string' && c.name ? c.name.slice(0, 18) : '', level: num(c.level) || 1, gold: num(c.gold),
    day: num(w.day) || 1, hour: num(w.hour), zone: typeof w.zone === 'string' ? w.zone : 'vale', x: num(w.x), z: num(w.z), at: num(w.wrote), ship: w.flags && w.flags['tag:named'] && typeof w.shipName === 'string' ? w.shipName.replace(/[^\p{L} \-’]/gu, '').slice(0, 20) : '' /* what she is called (game/one-tag.js; Session 3931) */ };
}
/* newest first; of two written at one time (or before saves kept the time), the game's own, and the first character's, before the rest */
const newer = (a, b) => b.at - a.at || (a.ref.slot === '' ? 0 : 1) - (b.ref.slot === '' ? 0 : 1) || (a.ref.who < b.ref.who ? -1 : a.ref.who > b.ref.who ? 1 : 0);
const all = () => pairs().map(entry).sort(newer);
/* an id nobody has: by the clock and by chance, so that two windows open at once never choose the same */
const id = (letter) => letter + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
/* a place for a new character: the first's if it stands empty. Null when there are as many as there may be */
function room() { const o = new Set(pairs().map((q) => q[0])); return o.size >= WHO ? null : o.has('') ? id('k') : ''; }

/* where the player last stood on something, for a save made off the ground: told each frame by the flow (game/play.js),
   forgotten when a telling begins. `NEAR`: how far from it a save in the air may still be and be kept there, in metres;
   `WET`: how deep in water counts as swimming. Not saved: it is how the next save is made, no more */
let stood = null;
const NEAR = 60, WET = 0.6;
/* who is being played (null: nobody yet, or a new one with no place), the world's row as this window last wrote or read it,
   whether what is played has been deleted, and whether the player has been told of a write that failed */
let live = null, seen = null, gone = false, told = false;

/* both rows or neither: what was there is put back when the second will not go in */
function commit(who, slot, c, w) {
  const kc = key(who, slot, 'c'), kw = key(who, slot, 'w'), was = raw(who, slot);
  try { put(kc, c); put(kw, w); return ''; } catch (e) {
    for (const [k, v] of [[kc, was[0]], [kw, was[1]]]) try { put(k, v); } catch (e2) { /* no more can be done */ }
    /* (a browser that lets nothing be kept refuses the smallest thing too) */
    try { localStorage.setItem(P + '.try', '1'); localStorage.removeItem(P + '.try'); return 'full'; } catch (e2) { return pairs().length ? 'full' : 'shut'; }
  }
}
/* the game as it stands, as the two rows' text */
function compose() {
  const p = G.player;
  S.c.hp = p.hp; S.c.flasks = p.flasks; S.c.mp = p.mp; S.c.v = Save.version.c;
  if (G.ride) G.ride.keep();   /* your horse, where it stands (game/ride.js; Session 3578) */
  let at = G.rest && G.rest.stand ? G.rest.stand : p.pos, y = at.y;   /* one who is resting is kept where they would stand (game/rest.js) */
  /* The height is kept with the place (Session 3497), so a load stands you on the floor you stood on and not on
     whatever is highest or lowest there. One in the air, on a climb or on a face is kept where they last stood
     (`stood`, below), if that is near; with nowhere known, no height is kept and the load is the old one. One who
     swims is kept where they are: the water bears them up again */
  if (at === p.pos && !((p.grounded && !p.steep && p.mode !== 'mantle') || p.wet > WET)) {
    if (stood && stood.zone === G.zone && Math.hypot(stood.x - p.pos.x, stood.z - p.pos.z) < NEAR) { at = stood; y = stood.y; } else y = null;
  }
  S.w.zone = G.elsewhere || G.zone /* (`elsewhere`: where you are, while a scene shows another place: game/sealmoment.js; Session 3932) */; S.w.x = at.x; S.w.z = at.z; S.w.y = Number.isFinite(y) ? y : null; S.w.yaw = p.yaw; S.w.hour = G.sky.hour; S.w.v = Save.version.w; S.w.sea = G.crossing ? G.crossing.keep() : null; /* out at sea, where in it (Session 3860) */ S.w.aboard = G.crossing ? G.crossing.aboard() : null; /* and where in your ship (Session 3861) */
  /* (the time only goes forward: two saves in one thousandth of a second are still one after the other) */
  S.w.wrote = Math.max(Date.now(), num(S.w.wrote) + 1);
  return [JSON.stringify(S.c), JSON.stringify(S.w)];
}
/* A save this build cannot read, lying where the game writes by itself, is moved among that character's own before it could
   be written over: it goes only by the player's press */
function spare(who, slot) { const [c, w] = raw(who, slot), st = open(c, w).state; if (st === 'ok' || st === 'none') return true; const to = id('s'); try { for (const [r, v] of [['c', c], ['w', w]]) if (v !== null) put(key(who, to, r), v); } catch (e) { for (const r of ['c', 'w']) put(key(who, to, r), null); return false; } for (const r of ['c', 'w']) put(key(who, slot, r), null); return true; }
const fail = (why) => { Save.trouble = TROUBLE[why] || ''; if (!told) { told = true; G.emit('note', Save.trouble); } return false; };

export const Save = {
  stand(p) { if (!p) { stood = null; return; } if (p.grounded && !p.steep && !p.dead && p.mode !== 'rest' && p.mode !== 'mantle' && !(p.wet > WET)) { if (!stood) stood = {}; stood.zone = G.zone; stood.x = p.pos.x; stood.y = p.pos.y; stood.z = p.pos.z; } },
  version: { c: STEPS.c.length, w: STEPS.w.length },
  // why the last read failed, and why the last write did, in words
  why: '', trouble: '',
  /* A jump-in keeps rows of its own (game/jumps.js), as the measuring fighter does: after this nothing reads or writes the
     player's. What an earlier one left under that name is cleared; the player's own is never cleared this way */
  /* (`keep`: what is there is left, for a link that is gone on with from one day to the next: game/jumps.js, `lives`; Session 3761) */
  rows(prefix, keep) { P = prefix; live = seen = null; gone = told = false; if (P === OWN || keep) return; for (const [who, slot] of pairs()) for (const r of ['c', 'w']) put(key(who, slot, r), null); Picture.wipe(P); },
  // who is being played, or null
  get live() { return live; },
  /* the characters, the one last played first, each with its saves, newest first */
  register() {
    const by = new Map(); for (const e of all()) { const q = by.get(e.ref.who) || { who: e.ref.who, saves: [] }; q.saves.push(e); by.set(e.ref.who, q); }
    return [...by.values()].map((q) => { const top = q.saves.find((e) => e.state === 'ok') || q.saves[0]; return { ...q, name: top.name || 'No name', level: top.level, at: top.at, top, live: q.who === live }; });
  },
  newest() { return all().find((e) => e.state === 'ok') || null; },
  /* what the title needs to know before anything is taken up: the newest save that can be continued, how many characters
     there are, and one that cannot be read, if there is one */
  look() { const a = all(), top = a.find((e) => e.state === 'ok') || null, bad = a.find((e) => e.state !== 'ok') || null; return { state: top ? 'ok' : bad ? bad.state : 'none', top, bad, who: new Set(a.map((e) => e.ref.who)).size }; },
  has() { return !!this.newest(); },
  /* is there a place for one more character */
  room() { return room() !== null; },
  /* the zone a save would wake you in, or null: its region's land is begun while the title is up (world/regions.js, `landAhead`) */
  zone() { const e = this.newest(); return e ? e.zone : null; },
  /* may this moment be saved? '' if so, or why not. (Nobody is saved on the glass: the one standing there is not yet
     anyone; game/opening.js) */
  cannot() { const p = G.player; return !G.started || !p || G.opening || gone ? 'There is nobody to save yet.' : p.dead || p.dying ? 'The dead cannot be saved.' : p.mode === 'dive' ? 'Come up for air first.' : p.down && p.down.grip ? 'Not while you are held.' /* (over the rail and under the water is no place to wake: world/foggrab.js; Session 3904) */ /* (game/diving.js, on its test links; Session 3614) */ : ''; },
  /* the save the game writes by itself, over the one before it */
  write() {
    const p = G.player; if (!G.started || !p || p.dead || G.opening || gone || p.mode === 'dive' || (p.down && p.down.grip)) return false;
    if (live === null && (live = room()) === null) return fail('who');
    /* Another window has written this character since we last did: neither is written over. This one is a character of its
       own from here on. (One that has been deleted in another window, while it is played in this, is written again) */
    const now = get(key(live, '', 'w'));
    if (now !== null && now !== seen) { const to = room(); if (to === null) return fail('who'); live = to; G.emit('note', TROUBLE.other); }
    const [c, w] = compose(), bad = commit(live, '', c, w); if (bad) return fail(bad);
    seen = w; told = false; Save.trouble = ''; Picture.want(key(live, ''), S.w.wrote); return true;
  },
  /* a save the player asks for: a new one, or over one of theirs (`slot`). Gives the save's `ref`, or null and `trouble` */
  make(slot) {
    const no = this.cannot(); if (no) { Save.trouble = no; return null; }
    if (live === null && !this.write()) return null;
    if (!slot && pairs().filter(([who, s]) => who === live && s[0] === 's').length >= MADE) { Save.trouble = TROUBLE.made; return null; }
    const to = slot || id('s'), [c, w] = compose(), bad = commit(live, to, c, w); if (bad) { Save.trouble = TROUBLE[bad]; return null; }
    Save.trouble = ''; Picture.give(key(live, to), S.w.wrote); return { who: live, slot: to };
  },
  /* Before another save is taken up: what would otherwise be written over is kept as that character's `back`. That is the
     game being played, as it stands; and the save the game last wrote of the character being loaded, when that is newer
     than the one chosen. Gives what `read` is handed (the chosen rows' text, for it may be `back` that is chosen), or null
     when there is no room to keep it: asked again with `anyway`, it goes on without */
  keep(ref, anyway) {
    const took = { ...ref, raw: raw(ref.who, ref.slot) }, r = open(...took.raw); if (r.state !== 'ok') { Save.trouble = WHY[r.state] || ''; return null; }
    let bad = '', mine = false;
    if (live !== null && !this.cannot()) { const [c, w] = compose(); bad = spare(live, 'back') ? commit(live, 'back', c, w) : 'full'; mine = !bad; if (mine) Picture.give(key(live, 'back'), S.w.wrote); }
    if (ref.slot !== '' && !(mine && ref.who === live)) {
      const own = raw(ref.who, ''), o = open(...own); if (o.state === 'ok' && num(o.w.wrote) > num(r.w.wrote)) { const b = spare(ref.who, 'back') ? commit(ref.who, 'back', ...own) : 'full'; if (b) bad = b; else Picture.copy(key(ref.who, ''), key(ref.who, 'back'), o.w.wrote); }
    }
    if (bad && !anyway) { Save.trouble = 'There is no room to keep where you are now. Press again to load all the same.'; return null; }
    Save.trouble = ''; return took;
  },
  /* A save taken up into the game's state: the one `keep` gave, or with nothing the one being played, or else the newest */
  read(took) {
    const at = took || (live !== null ? { who: live, slot: '' } : (this.newest() || all()[0] || { ref: { who: '', slot: '' } }).ref), r = open(...(at.raw || raw(at.who, at.slot)));
    if (r.state !== 'ok') { Save.why = WHY[r.state] || ''; return false; }
    Save.why = ''; Save.unborn = !(r.c.look && r.c.look.people); newGame(); merge(S.c, r.c); merge(S.w, r.w); live = spare(at.who, '') ? at.who : null; seen = live === null ? null : get(key(live, '', 'w')); gone = told = false; return true;
  },
  // the save was read, and broke this build as it was stood up (game/play.js): it stays in its rows, and the title says so
  stumbled() { Save.why = WHY.broke; live = seen = null; },
  // a new game begins: a character of its own, beside whoever there is. Nothing is written until the first save
  begin() { live = room(); seen = null; gone = told = false; },
  // a jump-in's own rows made empty as it begins (never the player's)
  clear() { if (P === OWN) { this.begin(); return; } live = ''; seen = null; gone = told = false; for (const r of ['c', 'w']) try { put(key('', '', r), null); } catch (e) { /* no store */ } },
  /* deleted, by the player's own press (ui/register.js asks twice): one save, or a character with every save of theirs.
     When it is the one being played, nothing more is written of it (`gone`): the page goes back to the title */
  drop(ref) { for (const r of ['c', 'w']) try { put(key(ref.who, ref.slot, r), null); } catch (e) { return false; } Picture.forget(key(ref.who, ref.slot)); return true; },
  dropWho(who) { if (who === live && G.started) gone = true; for (const [w, slot] of pairs()) if (w === who) this.drop({ who: w, slot }); return true; },
  /* a save laid down whole: for a jump-in that shows the register, on its own rows and never the player's */
  lay(who, slot, c, w) { if (P === OWN) return null; c.v = this.version.c; w.v = this.version.w; if (commit(who, slot, JSON.stringify(c), JSON.stringify(w))) return null; return entry([who, slot]); },
};
