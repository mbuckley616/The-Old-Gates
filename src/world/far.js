/* What only Ironhaven needs, fetched after the start and not before it (Session 3669). The city's pieces, its rooms, its
   two dungeons, Aldred's statue and the chase are a hundred files and more than a quarter of what the game sent before
   its first picture, whatever a link opened. They are one import, `ironhaven-all.js`, that nothing else names: it is asked for as soon
   as the title or a link's own place is up, and `FAR` says whether it has come.
   - Nothing else may import a piece, a room or a dungeon by `import … from`: one line that does brings all of them back into
     the start (the `start` suite fails on it by name).
   - Whoever must have it asks `whenFar(fn)`: `fn` runs at once if it is here, or when it comes, and the caller has the screen
     dark till then, as it has while a region is made. That is every way there is into another place (game/play.js, game/rest.js,
     `runJump`), so nobody who writes a piece need think of it.
   - A start that is made in Ironhaven, or that cannot tell (a save that wakes in a zone nobody has heard of yet, the list of
     jump-ins, the readout, a script's browser), waits for it first: `farFirst`.
   - What is to be done once it is here is a listener of 'far' (`G.on('far', (all) => …)`), handed the module */
import { G } from '../game/ctx.js';
import { comeLate } from '../game/late.js';

export const FAR = { here: false, all: null, tries: 0 };
/* the Mark is no part of the game yet: its files are sent to a link of its own, to the list of links and to a browser a script drives, and to nobody else */
const MARKED = navigator.webdriver || /[?&](jump=mark|jumps\b)/.test(location.search);
let coming = null;
export function comeFar() {
  if (!coming) {
    FAR.tries++; if (window.fetchLater) window.fetchLater('later');   /* (all the files side by side: index.html) */
    coming = comeLate() /* what every game needs, first: the jump-ins hear 'far' (Session 3800) */.then(() => Promise.all([import('./ironhaven-all.js'), import('./coast-all.js') /* the Gilded Coast's, by the same rule (Session 3697) */, MARKED ? import('./mark-all.js') : {} /* and the Mark's, for its own links (Session 4008) */, import('../game/crossing.js').then(() => ({})) /* and the sea's, which hangs itself on G (Session 3789) */,
      import('../game/askway.js').then(() => ({})) /* and the way to a place, asked of a guard or an innkeeper (Session 3787) */])).then((each) => { const all = Object.assign({}, ...each); FAR.all = all; FAR.here = true; G.emit('far', all); }, (e) => { coming = null; throw e; });
  }
  return coming;
}
/* a file that does not arrive is asked for once more, and then the player is told (index.html, `notArrived`) */
export function whenFar(fn) {
  if (FAR.here) { fn(); return; }
  comeFar().catch(() => comeFar()).then(fn, (e) => { console.error('far', e); window.notArrived(); });
}
/* the same in advance, by itself and in silence: if it fails now, whoever needs it asks again */
export function farAhead() { if (!FAR.here) comeFar().catch((e) => console.warn('far', e)); }
