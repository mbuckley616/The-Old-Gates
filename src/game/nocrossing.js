// Nobody will take you across (Session 3931; docs/story/the-ship.md, "Before that"): in a world begun with the first act, until your own ship is on the water.
// Two may be asked, and each says why in the page's own words: Redmouth's boatman, on the sand by his boats, and the traders' men at Portclare, on the quay with
// a sack to go. The reason behind both is the same, and is said once to each. One who swims for it instead is turned back by the edge's own wind, and told of the
// tide the first time (game/play.js, `TIDE_LINE`). Nothing here shuts a road: in an ordinary game no ship has ever carried anybody
import { G, say } from './ctx.js';
import { flag, setFlag } from './state.js';
import { addSpot, after } from './play.js';

const WHY = { redmouth: '“She’d fill at the second wave.”', portclare: '“Crates, yes. Crates don’t have mothers.”' }, DARK = '“The lighthouse is dark. Nobody crosses blind.”';   /* DARK is a draft: the page gives the reason and not the words */
const wants = () => !!flag('act') && !flag('ship') && !flag('tag:launched');
export function ask(who) { say('ui_tick'); G.emit('note', WHY[who]); after(2.6, () => G.emit('note', DARK)); setFlag('asked:over:' + who); }
/* the nearest of them on their feet and by you, asked for as the prompts are looked over */
const spot = (id, zone, who, near) => addSpot({ id: 'across:' + id, zone, x: 0, z: 0, r: 2.8, label: 'Ask to be taken across', when() { if (!wants() || G.zone !== zone) return false; const q = near(G.player.pos); if (!q) return false; this.x = q.x; this.z = q.z; return true; }, act: () => ask(who) });
spot('redmouth', 'vale', 'redmouth', (p) => { const b = G.redmouth && G.redmouth.boatman; return b && b.shown && Math.hypot(b.x - p.x, b.z - p.z) < 6 ? b : null; });
const man = { x: 0, z: 0 };
spot('portclare', 'coast', 'portclare', (p) => {
  const F = G.shipfolk, c = F && F.crews && F.crews.find((q) => q.name === 'trader'); if (!c) return null; let d = 4;
  for (const m of c.men) { if (m.wx === undefined || !m.rig || !m.rig.root.visible || Math.abs(m.wy - p.y) > 2) continue; const l = Math.hypot(m.wx - p.x, m.wz - p.z); if (l < d) { d = l; man.x = m.wx; man.z = m.wz; } } return d < 4 ? man : null;
});
G.noCrossing = { wants, ask };
