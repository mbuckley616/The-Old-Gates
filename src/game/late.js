/* What an ordinary start never uses, fetched after it and not before it (Session 3800). The jump-ins, the first act, the
   burned village, the six schools, the ships, diving, riding, the glass a new game begins on, Varek and the fights that stand
   on test links alone were seventy files of the start's three hundred and thirty, and nearly every session adds one or two.
   They are one import, `late-all.js`, that nothing else names, as Ironhaven's are (world/far.js), and it comes before Ironhaven's.
   - The title does not wait for them: they are asked for as soon as it is up. A game does: New Game, Continue and Load go
     through `whenLate` (game/play.js, main.js), so whatever is begun or taken up has every one of them, and nothing comes in play.
     A link, the list of links and the readout wait for them as they start (main.js), and ask for the files at once (index.html).
   - So a module that only does something once a game is on belongs in `late-all.js`, and is given its moment there: `wire`, `tick`,
     or a listener of its own. One the title draws, or that lays the vale's land, belongs to the start.
   - Nothing of the start's own may import one of them by `import … from`: `LATE.all` is how it is reached. The `start` suite
     reads the list in late-all.js and names the file that does.
   - To put one back in the start, the first act when it is the game's own, say: move its line from late-all.js to main.js. It need
     not go back for the game to have it, since no game begins before these are here */
import { G } from './ctx.js';

export const query = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
/* the jump-in the address asks for; '' is the list of them; null is an ordinary start */
/* links given out before what they show was moved: they open it where it is now (the spire of Ironhaven's lake stands at sea: Session 3825; the empty
   armour is the Warden: Session 3832). Read here, as the address is, and by `runJump`: a start looks the id up before any jump-in runs */
export const MOVED = { spire: 'sea-town-rock', 'spire-stone': 'sea-town-stone', 'warden-a': 'warden' };
export const asked = query.has('jump') ? MOVED[query.get('jump')] || query.get('jump') || '' : query.has('jumps') ? '' : query.get('loading') === '' ? 'loading-page' /* (`?loading`: every loading page there is; ui/loading.js) */ : null;

export const LATE = { here: false, all: null };
let coming = null;
export function comeLate() {
  if (!coming) {
    if (window.fetchLater) window.fetchLater('late');   /* (all the files side by side: index.html) */
    coming = import('./late-all.js').then((all) => { LATE.all = all; LATE.here = true; G.emit('late', all); }, (e) => { coming = null; throw e; });
  }
  return coming;
}
/* `fn` at once if they are here, or when they come; one that does not arrive is asked for once more, and then the player is told */
export function whenLate(fn) {
  if (LATE.here) { fn(LATE.all); return; }
  comeLate().catch(() => comeLate()).then(() => fn(LATE.all), (e) => { console.error('late', e); window.notArrived(); });
}
