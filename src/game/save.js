// The save, in two rows: who you are (og2.save.c) and the world you did it in (og2.save.w). They are written
// together and read together, but neither needs the other's shape, so one could travel without the other.
//
// Each row carries the number of its own shape, `v`. A build that changes what a row holds adds a step to STEPS, and a
// step that has landed is never edited: someone's save has already been through it. A save this build cannot read is
// never destroyed. It stays where it is, the title says why in plain words, and a new game sets it aside.
import { G } from './ctx.js';
import { S, ITEMS, newGame } from './state.js';
import { QUESTS } from './quests.js';
import { dayShort } from './calendar.js';   /* (Session 3594) */

let P = 'og2.save';
const key = (row, aside) => P + (aside ? '.kept.' : '.') + row;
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
  ],
  w: [(w) => w,
    /* 1 to 2 (Session 3495): and a tonic lying on the ground is yarrow lying there */
    (w) => { if (Array.isArray(w.drops)) for (const d of w.drops) if (d && d.id === 'tonic') d.id = 'yarrow'; return w; },
  ],
};
const WHY = {
  damaged: 'The telling kept here is damaged, and cannot be read.',
  half: 'Half of the telling kept here is missing, and the rest cannot be taken up alone.',
  newer: 'The telling kept here was saved by a newer build of the game than this one. Reload the page to fetch that build.',
  carry: 'The telling kept here was saved by an older build, and could not be brought forward to this one.',
  broke: 'The telling kept here could not be taken up: this build stumbled on it.',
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
// what lies in a pair of rows, read but not taken up: `state` is 'none', 'ok' (with both rows, in this build's shape)
// or a reason from WHY. Nothing is written.
function look(aside) {
  const sc = get(key('c', aside)), sw = get(key('w', aside));
  if (sc === null && sw === null) return { state: 'none' };
  if (sc === null || sw === null) return { state: 'half' };
  let c, w;
  try { c = JSON.parse(sc); w = JSON.parse(sw); } catch (e) { return { state: 'damaged' }; }
  if (!plain(c) || !plain(w)) return { state: 'damaged' };
  c = lift(c, STEPS.c); if (typeof c === 'string') return { state: c };
  w = lift(w, STEPS.w); if (typeof w === 'string') return { state: w };
  mend(c);
  return { state: 'ok', c, w };
}
const whose = (r) => (r.state === 'ok' ? `${String(r.c.name || 'Wanderer').slice(0, 18)}, ${dayShort(r.w.day)}` : '');

/* where the player last stood on something, for a save made off the ground: told each frame by the flow (game/play.js),
   forgotten when a telling begins. `NEAR`: how far from it a save in the air may still be and be kept there, in metres;
   `WET`: how deep in water counts as swimming. Not saved: it is how the next save is made, no more */
let stood = null;
const NEAR = 60, WET = 0.6;
export const Save = {
  stand(p) { if (!p) { stood = null; return; } if (p.grounded && !p.steep && !p.dead && p.mode !== 'rest' && p.mode !== 'mantle' && !(p.wet > WET)) { if (!stood) stood = {}; stood.zone = G.zone; stood.x = p.pos.x; stood.y = p.pos.y; stood.z = p.pos.z; } },
  version: { c: STEPS.c.length, w: STEPS.w.length },
  // why the last read failed, in words for the title
  why: '',
  // a jump-in keeps rows of its own (game/jumps.js): after this, nothing reads or writes the player's
  rows(prefix) { P = prefix; },
  // what the title needs to know before anything is taken up: whether the save can be continued, why not if not, and
  // whose telling was set aside, if one was and this build can read it
  look() { const r = look(false), k = look(true); return { state: r.state, why: WHY[r.state] || '', aside: whose(k) }; },
  has() { return look(false).state === 'ok'; },
  /* the zone a save would wake you in, or null: its region's land is begun while the title is up (world/regions.js, `landAhead`) */
  zone() { const r = look(false); return r.state === 'ok' ? r.w.zone || null : null; },
  write() {
    /* (nobody is saved on the glass: the one standing there is not yet anyone, and the rows may hold a telling of the player's; game/opening.js) */
    const p = G.player; if (!G.started || !p || p.dead || G.opening) return false;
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
    S.w.zone = G.zone; S.w.x = at.x; S.w.z = at.z; S.w.y = Number.isFinite(y) ? y : null; S.w.yaw = p.yaw; S.w.hour = G.sky.hour; S.w.v = Save.version.w;
    try { put(key('c'), JSON.stringify(S.c)); put(key('w'), JSON.stringify(S.w)); return true; } catch (e) { return false; }
  },
  read() {
    const r = look(false);
    if (r.state !== 'ok') { Save.why = WHY[r.state] || ''; return false; }
    Save.why = ''; newGame(); merge(S.c, r.c); merge(S.w, r.w); return true;
  },
  // the save was read, and broke this build as it was stood up (game/play.js): it stays in its rows, and the title says so
  stumbled() { Save.why = WHY.broke; },
  // a new game begins: whatever lay in the rows is set aside, readable or not, in place of what was set aside before
  setAside() {
    const c = get(key('c')), w = get(key('w')); if (c === null && w === null) return;
    try { put(key('c', true), c); put(key('w', true), w); put(key('c'), null); put(key('w'), null); } catch (e) { /* no room: it stays where it was, and the first save writes over it */ }
  },
  // the telling set aside and the one in use change places
  swap() {
    try { for (const r of ['c', 'w']) { const a = get(key(r)), b = get(key(r, true)); put(key(r), b); put(key(r, true), a); } return true; } catch (e) { return false; }
  },
  clear() { try { put(key('c'), null); put(key('w'), null); } catch (e) { /* no store */ } },
};
