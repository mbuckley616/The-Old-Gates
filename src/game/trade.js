// ONE WAY TO TRADE, WITH EVERYBODY (Session 4090). Michael, 29 Dec 2026, of Hearthwick's smith: "should there be a separate button to access the barter/shop menu for a
// vendor, if they also offer dialog? … I just think we're a bit inconsistent about how to actually open up trade for every vendor."
//   THE RULE      Whoever trades is traded with by one key, `trade` (G; Y on a pad), and by no answer in a talk. Before them the prompt says it under *Talk to …*; in a talk it
//                 stands at the foot of the page, apart from the answers (ui/hud.js), and shut, what was opened from a talk gives the talk back where it was.
//                 Who has nothing to say has that line alone, and the ordinary key does it too. Who will not trade now shows it grey, with why in a few words.
//   WHO           one with a talk of their own is a row of `ROWS` below, by the id of the talk: { word, why(), open(back) }. `why` answers '' when they will. One with none is a
//                 row of `addSellers` (game/sellers.js), and has all this with nothing more written. A thing that is itself for sale or for hire (a horse in its stall, the paper
//                 that lets a room) is a spot with `trade: { word?, only: true }`: its own label, on this key as well as the ordinary one.
//   A NEW TRADER  writes one of those two. The `jumps` suite tries every one there is by this key.
// `word` is what the line says: *Trade*, unless what is had is a room. Nothing here is saved.
import { G, say } from './ctx.js';
import { Talk } from './quests.js';
import { Input } from '../core/input.js';
import { SELLERS } from './sellers.js';
import { paid } from './lodging.js';

const NOT_THERE = 'not at the counter now', MORNING = 'in the morning';
const shop = (id, why = () => '') => ({ word: 'Trade', shop: id, why, open: () => G.Panels.open('shop', id) });
/* one of Ashenmoor's four: only at their own counter (actors/folk-day.js) */
const own = (id) => shop(id, () => (G.selling && !G.selling(id) ? NOT_THERE : ''));
export const room = (id) => ({ get word() { return paid(id) ? 'Your room' : 'Rent a room'; }, rent: id, why: () => '', open: () => G.Panels.open('rent', { id }) });
export const ROWS = { bram: own('bram'), mira: own('mira'), barnaby: own('barnaby'), corwin: own('corwin'), nessa: room('vale-room') };
/* a shop of game/sellers.js whose keeper talks. `why`: what keeps it shut, or ''; `when`: whether they trade at all */
export const trades = (talk, row) => { ROWS[talk] = row; };
export { shop as shopRow, NOT_THERE, MORNING };

/* who trades of those one can talk to: by the talk that is opened with them */
function of(id, npc) {
  let r = null; if (npc && npc.askId === 'innkeeper') { const i = G.askway && G.askway.innOf(npc); r = i && i.let ? room(i.let) : null; } else r = ROWS[id] || null;
  return r && (!r.when || r.when()) ? r : null;
}
/* what a prompt has of trade in it, put on it each frame (game/play.js): { word, why, open, only } */
function put(it) {
  if (it.type === 'talk') { const r = of(it.npc.talkId, it.npc); if (r) it.trade = { word: r.word, why: r.why(), open: () => r.open() }; }
  else if (it.type === 'asleep') { const r = of(it.npc.talkId, it.npc); if (r) it.trade = { word: r.word, why: MORNING, open: () => r.open() }; }
  else if (it.type === 'spot' && it.s.trade) { const t = typeof it.s.trade === 'function' ? it.s.trade() : it.s.trade; if (t) it.trade = { word: t.word || it.label, why: it.why || (t.why ? t.why() : ''), only: !!t.only, open: t.open || null }; }
}
const no = (t) => { say('deny'); G.emit('note', `${t.word}: ${t.why}.`); return false; };
let over = false;
export const Trade = {
  ROWS, of, put,
  /* the key, pressed before one who trades. True: it was taken here. `use` is what the ordinary key does with a spot */
  press(it, use) { const t = it.trade; if (!t || !(Input.pressed('trade') || (t.only && Input.pressed('interact')))) return false; if (t.why) no(t); else if (t.open) t.open(); else use(it); return true; },
  /* the line at the foot of a talk: who they are now, or null */
  here() { const r = Talk.id && of(Talk.id, Talk.npc); return r ? { word: r.word, why: r.why(), row: r } : null; },
  /* and that line taken: the talk is kept as it stands, under what is opened */
  inTalk() { const t = this.here(); if (!t || over) return false; if (t.why) return no(t); if (t.row.node) { Talk.go(t.row.node); return true; } over = true; G.hud.hideTalk(); t.row.open(true); if (!G.panelOpen) back(); return true; },
  get over() { return over; },
};
function back() { over = false; if (!Talk.id) return; Input.release(); Talk.again(); G.hud.showTalk(Talk.view); G.hud.endWriting(); }
/* whatever was opened over it is shut (or another page opened from it is: the talk waits for the last of them) */
G.on('panel', (name) => { if (over && !name) back(); });
G.on('talkClose', () => { over = false; });
G.trade = Trade;
