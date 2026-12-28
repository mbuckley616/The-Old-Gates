// Tag Nine, the errand of the pack with no name (Session 3962; docs/story/the-deepwood-lines.md, sections 3, 4, 8 and 10, chosen by Michael on 28 Dec 2026, #3444). THE RULES:
// who is there is world/sorcha.js, world/aoife.js and world/ninth.js. The journal's words and the tracker's are the page's.
//   it goes      Sorcha shows you the tag (10), Oda sells you a ghost (20), the child on the tower gives you their half (30), and it ends (100) when Sorcha has it or Aoife
//                has been told, whichever is first. One who climbs first begins at 30. Aoife told after that still counts, and the journal says so.
//   the child    `whereabouts()`: 'tower'; and once Aoife has been told, from the next morning, 'mill' if her wheel turns by then and 'gone' if it does not. It is settled
//                once, while you are out of sight of both or behind a dark, and kept (`aoife:went`)
import { G } from './ctx.js';
import { S, note } from './state.js';
import { setStage, stage } from './quests.js';
import { sat, sit, sitterQuest } from './sitters.js';
import { town } from './wick.js';
import { MARKS } from '../world/layout.js';

const Q = 'tag_nine';
const TOLD = 'I told Aoife. She had her apron off before I had finished.', LATER = { mill: 'They are home. They are not speaking to me.', gone: 'She shouted all the way up, so that it would not be a surprise.' };
sitterQuest(Q, { name: 'Tag Nine', stages: {
  10: { obj: 'Find out who left number nine at the inn', mark: 'sitter_wickinn', log: 'Somebody left a pack on the inn’s step with a coin on it and no name. Sorcha has a name for a hat, and none for this.' },
  20: { obj: 'Climb the tower at Greywatch', mark: 'sitter_ninth', log: 'I paid ten gold to hear that Greywatch has a ghost and that it eats bread.' },
  30: { obj: 'Give the torn tag to Sorcha, or tell Aoife at the mill', mark: 'sitter_wickinn', log: 'It is Aoife’s eldest, who is not in Ironhaven. They live on top of a tower full of thieves and nobody has looked up. They would rather I only took the tag.' },
  100: { get log() { return sat('aoife:told') !== undefined ? TOLD : 'Sorcha has her half. Aoife still thinks nobody writes to her because Ironhaven is busy.'; } },
} });
MARKS.sitter_wickinn = { x: 339.6, z: 378.6, zone: 'deepwood' };
MARKS.sitter_ninth = { x: -312.7, z: -340.6, zone: 'deepwood' };   /* the middle of the tower at Greywatch (world/greywatch.js) */

const upTo = (n) => { if (stage(Q) < n) setStage(Q, n); };
export const began = () => upTo(10), heard = () => upTo(20), torn = () => upTo(30), handed = () => upTo(100);
export function toldAoife() {
  if (sat('aoife:told') !== undefined) return; sit('aoife:told', S.w.day); if (stage(Q) < 100) setStage(Q, 100); else note(TOLD, Q);
}
/* the page's later leaf, once you have seen how it went */
export const saw = () => { const t = LATER[whereabouts()]; if (t && !S.c.journal.some((e) => e.text === t)) note(t, Q); };
export const whereabouts = () => sat('aoife:went') || 'tower';
const MILL = [297, 424], TOWER = [MARKS.sitter_ninth.x, MARKS.sitter_ninth.z];
/* settled now, whoever is looking: for a link that opens on it */
export function went() { if (sat('aoife:told') === undefined || sat('aoife:went')) return; sit('aoife:went', town() === 'sell' ? 'mill' : 'gone'); G.emit('ninth'); G.emit('save'); }
let last = null, of = null;
function tick() {
  if (!S.c || !S.w || !G.started) return; const h = S.w.day * 24 + (G.sky ? G.sky.hour : 0), leapt = of === S.c && last !== null && Math.abs(h - last) > 0.2; last = h; of = S.c;
  if (sat('aoife:told') === undefined || sat('aoife:went') || h < (sat('aoife:told') + 1) * 24 + 6) return;
  const p = G.player && G.player.pos; if (leapt || !p || G.zone !== 'deepwood' || [[MILL, 130], [TOWER, 130]].every(([q, r]) => Math.hypot(p.x - q[0], p.z - q[1]) > r)) went();
}
G.actors.push({ id: 'wick:nine', team: 'folk', act: null, dead: true, zone: 'none', pos: { x: 0, y: -999, z: 0 }, hitting: () => false, update: tick });
