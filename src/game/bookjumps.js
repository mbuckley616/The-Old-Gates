// The jump-ins of the journal and of market day (backlog 3.7; Session 3594), handed to game/jumps.js as rows. The book's
// is a character some two weeks into the vale: every entry is written by the game's own changes, each on its day.
import { G } from './ctx.js';
import { equip, S, ITEMS, seen, give, foundRest, clockHours, earn, setFoot } from './state.js';
import { setStage, chooseSigil, TALK } from './quests.js';
import { TORS, torFoot } from '../world/layout.js';

/* the days so far: [day, hour, what was done] */
const said = (who, node) => () => TALK[who].nodes[node][2]();
const met = (...ids) => () => { for (const id of ids) { S.c.met[id] = true; seen('people', id, clockHours()); } };
const found = (name) => () => seen('places', 'vale/' + name, clockHours());
const to = (q, s) => () => setStage(q, s);
const LIVED = [
  [1, 8.7, to('out_of_dark', 10)], [1, 8.8, found('The Crypt of First Light')], [1, 9.5, found('Ashenmoor')], [1, 9.6, to('out_of_dark', 100)], [1, 9.9, met('bram')], [1, 10, to('first_blood', 10)], [1, 11.4, met('finn')], [1, 11.8, met('barnaby')], [1, 20.3, met('nessa')], [1, 21.5, () => foundRest('inn')],
  [2, 9.2, found('An Dearg')], [2, 10.1, found('The Crown’s Camp')], [2, 10.3, met('captain')], [2, 10.8, found('The North Door')], [2, 15.6, to('first_blood', 20)],
  [3, 9.4, said('bram', 'done')], [3, 10.2, met('edna')], [3, 10.6, to('strange_markings', 10)], [3, 14.5, met('tom')], [3, 14.7, to('grey_wheat', 10)],
  [5, 12.4, found('The Greywood')], [5, 13.2, to('grey_wheat', 20)], [6, 8.9, said('tom', 'left')], [6, 11.2, met('oswin')],
  [8, 10.4, met('corwin')], [8, 10.6, to('strongbox', 10)], [9, 13.8, found('The Old Watchtower')], [9, 14.6, () => give('strongbox')], [10, 9.7, said('corwin', 'boxGive')],
  [13, 16.2, to('strange_markings', 20)], [13, 16.5, () => chooseSigil('seal')], [15, 10.1, said('edna', 'backSealed')], [15, 10.3, to('strange_markings', 100)], [15, 10.4, to('merchant_knows', 10)], [15, 10.5, () => give('edna_account')],
  [16, 9.6, met('mira')], [16, 9.8, to('moonwort', 10)],
];
export function live() { for (const [d, h, f] of LIVED) { S.w.day = d; S.w.hour = h; f(); } }

export const bookJumps = ({ after }) => {
  const turnTo = (k, id) => { const A = G.Panels.atlas; if (A) A.to(k, id, true); };
  const mapRow = (id, o, walked = [], then) => ({ ...o, hour: 10.2, get at() { const f = torFoot(TORS.find((t) => t.id === 'tor-knoll')); return [f.at[0], f.at[1], Math.atan2(-(f.face[0] - f.at[0]), -(f.face[1] - f.at[1]))]; },
    setup() { live(); for (const r of walked) setFoot(r); S.w.day = 16; S.w.hour = 10.2; }, open() { const go = () => { if (G.jumped !== id || G.Panels.current) return; if (!G.atlas) { after(0.5, go); return; } G.Panels.open('map'); if (then) then(); }; after(1.4, go); } });
  return {
  /* the journal (Session 3594): the book opened by itself, on a knoll with nobody near */
  journal: { name: 'The journal, two weeks in', what: 'The book opens by itself at the journal of someone who has been in the vale for two weeks. It has four chapters along its head: by day, by quest, people and places, and a calendar. A name in an entry can be clicked. Up and down choose, Enter goes to the other page, 1 to 4 turn the chapters, Esc closes the book.', hour: 10.2,
    say: 'The journal opens by itself. Click a name in it.',
    get at() { const f = torFoot(TORS.find((t) => t.id === 'tor-knoll')); return [f.at[0], f.at[1], Math.atan2(-(f.face[0] - f.at[0]), -(f.face[1] - f.at[1]))]; },
    setup() { live(); S.w.day = 16; S.w.hour = 10.2; }, open() { after(1.4, () => { if (G.jumped === 'journal' && !G.Panels.current) G.Panels.open('journal'); }); } },
  /* the map and its levels (Session 3976; ui/atlas.js): the same two weeks, and the island's roads walked */
  'map-region': mapRow('map-region', { name: 'The map, on the vale', what: 'The map opens by itself on the vale. Point at the village or the hamlet and click, or turn the wheel, to go into its own map. Right click goes back out, to the island and then the world. Drag moves a map you have gone nearer to.', say: 'The map opens by itself. Click Ashenmoor; right click goes back out.' }, [], () => turnTo('region', 'vale')),
  'map-world': mapRow('map-world', { name: 'The map, on the whole world', what: 'The map opens by itself on the world: three islands and the sea. Click the island in the south for its regions, a region for its map, a town for its streets. Right click goes back out, and so does a name at the top of the page. You have walked all four regions.', say: 'The map opens by itself. Click an island, then a region, then a town.' }, ['deepwood', 'ironhaven', 'coast'], () => turnTo('world', 'world')),
  /* three books in the hands that wrote them (Session 3922; ui/openbook.js): the pack open at the best of them */
  'day-book': { name: 'Books as they were written', what: 'Your pack holds three books: a priest’s day-book, a shepherd’s herd-book and a scholar’s notes. The day-book opens by itself. Each is written in its owner’s hand. Enter shows plain letters, Esc goes back to the pack for the others.', hour: 10.2,
    say: 'The day-book opens by itself. Esc goes back to the pack, where two more are.',
    get at() { const f = torFoot(TORS.find((t) => t.id === 'tor-knoll')); return [f.at[0], f.at[1], Math.atan2(-(f.face[0] - f.at[0]), -(f.face[1] - f.at[1]))]; },
    setup() { for (const id of ['book_oswin', 'book_stones', 'of_binding_stones']) give(id, 1, true); }, open() { after(1.4, () => { if (G.jumped === 'day-book' && !G.Panels.current) { G.Panels.open('inventory'); G.Panels.open('book', ITEMS.book_oswin); } }); } },
  /* market day (Session 3594; world/market.js): the first one there is, mid-morning, seven metres from the stalls */
  market: { name: 'Market day in Ashenmoor', what: 'Ashenmoor holds a market once a week, from eight until dusk. Three stalls stand in the square, with traders behind them and villagers looking, and each sells what the village’s shops do not. You have 250 gold. The stalls pack up at half past six.', hour: 10.4,
    say: 'Market day. Walk up to a stall to see what it sells.', at: [-35.6, 147.4, -Math.PI / 2],
    setup() { S.w.day = 3; setStage('out_of_dark', 100); met('bram', 'barnaby')(); earn(250, true); } },
  /* everything taken off (Session 4095; `strip`, game/state.js): the same morning in the square, a sword and a shield on you, and the pack open at what is worn */
  'all-off': { name: 'Take everything off', what: 'A market morning in Ashenmoor’s square. Your pack opens by itself. At the foot of the right page is a button, Take everything off: it leaves you in linen underclothes, and the page is then yours, large: drag to turn. Under it, Put it back on returns just what you wore. Walk through the square without your clothes and people turn to look, once.', hour: 10.4,
    say: 'The pack opens by itself. Press Take everything off, then close it and walk about.', at: [-35.6, 147.4, -Math.PI / 2],
    setup() { S.w.day = 3; setStage('out_of_dark', 100); met('bram', 'barnaby')(); for (const id of ['round_shield', 'leather_jerkin', 'leather_cap', 'hide_gauntlets', 'leather_greaves', 'hide_cloak']) { give(id, 1, true); equip(id); } }, open() { after(1.4, () => { if (G.jumped === 'all-off' && !G.Panels.current) G.Panels.open('inventory'); }); } },
};
};
