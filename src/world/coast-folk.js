/* The Gilded Coast, piece 22: its people and their day (Session 3736). What a piece is and what its row may hold: the head of
   world/coast-parts.js. Four hundred and sixty or so, unnamed: they nod, let you by, start if you draw a sword beside them,
   and say nothing. Who they are and where they go is `coast-folk-plan.js`; what they wear, hold and do, `-body.js`; what steps
   them, `-crowd.js`, which is Ironhaven's crowd with this plan. That one is loaded after the region is built, because a person is an
   actor and the land's modules are read before the actors'. Nobody here can be hurt and nothing of them is saved: where
   each is comes off the hour. `G.coastfolk` is the crowd; `G.coastfolk.on = false` puts them all away, for a check or a clock */
import { G } from '../game/ctx.js';
import { lambert, mergeGeos, RIM } from '../render/shared.js';
import { heightAt } from './land.js';
import { REAP } from './coast-folk-plan.js';
import './coast-sellers.js';   /* what the stalls and shops sell (Session 3798) */

/* the old men's bench at Portclare, where there was nothing to sit on */
function bench(g, zone) {
  const x = 440.6, z = 722, y = 2.75, G3 = [], add = (hx, hy, hz, px, py, pz) => { const b = new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2); b.translate(px, py, pz); G3.push(b); };
  add(0.2, 0.05, 1.2, 0, 0.42, 0); for (const s of [-0.95, 0.95]) add(0.15, 0.19, 0.12, 0, 0.18, s);
  const m = new THREE.Mesh(mergeGeos(G3), lambert({ color: 0x8a7a5e }, { key: 'coast:folk:bench', fpars: '#define RIM_K 0.2', flight: RIM })); m.name = 'coast:folk:bench'; m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); zone.box(x, z, 0.2, 1.2, 0, y - 0.2, y + 0.47); zone.floor(x, z, 0.2, 1.2, 0, y + 0.47);
}

/* what the reapers have cut: sheaves stood up in threes in rows behind them, along the track */
function sheaves(g) {
  const L = []; let n = 0; const cone = (x, y, z, r0, r1, h, lean, turn) => { const c = new THREE.CylinderGeometry(r1, r0, h, 7, 1, true).toNonIndexed(); c.deleteAttribute('uv'); c.translate(0, h / 2, 0); c.rotateX(lean); c.rotateY(turn); c.translate(x, y, z); L.push(c); };
  for (let row = 0; row < 3; row++) for (let u = 0; u < 7; u++) { const [x, z] = REAP.at(u * 3.3 - 1.6 + (row % 2) * 1.5, -2.7 - row * 1.8 - u * 0.12), y = heightAt(x, z) - 0.05; for (let i = 0; i < 3; i++) { const a = i * 2.094 + n++, sx = x + Math.sin(a) * 0.26, sz = z + Math.cos(a) * 0.26; cone(sx, y, sz, 0.21, 0.09, 0.6, -0.3, a); cone(sx - Math.sin(a) * 0.18, y + 0.56, sz - Math.cos(a) * 0.18, 0.09, 0.24, 0.42, -0.1, a); } }
  const G3 = mergeGeos(L); G3.computeVertexNormals(); const m = new THREE.Mesh(G3, lambert({ color: 0xc9a452, side: THREE.DoubleSide }, { key: 'coast:folk:sheaves', fpars: '#define RIM_K 0.2', flight: RIM })); m.name = 'coast:folk:sheaves'; m.castShadow = m.receiveShadow = true; g.add(m);
}

export const FOLK = {
  id: 'folk', order: 22, replaces: [],
  *build(g, zone) {
    bench(g, zone); yield; sheaves(g); yield; const made = { crowd: null, ready: null };
    made.ready = Promise.resolve().then(() => import('./coast-folk-crowd.js')).then(async (m) => {
      /* made while she sails toward them, a few milliseconds between two frames; at once as soon as the Coast is where you are (Session 3873) */
      const F = new m.Coastfolk(G.builtOf.coast, zone, true); let t = performance.now(); for (const _ of F.making) if (G.region !== 'coast' && performance.now() - t > 3) { await new Promise((ok) => setTimeout(ok, 12)); t = performance.now(); }
      made.crowd = G.coastfolk = F; G.actors.push(made.crowd); if (G.CoastAir) G.CoastAir.people = (x, y, z) => made.crowd.heard(x, y, z); }).catch((e) => { console.error('coast folk', e); (G.errs || (G.errs = [])).push(String(e && e.stack || e)); });
    return made;
  },
  jumps({ facing, leaper, S }) {
    const setup = () => { leaper(200); S.c.glide = true; }, zone = 'coast';
    return {
      'coast-people': { name: 'The Gilded Coast: the Avenue, with its people', what: 'noon on the Avenue, the capital’s great street, with the people who live there: ladies under parasols, porters, maids at the kiosks, old men on the benches under the limes, children running round the fountain at the far end. They nod as you pass, let you by, and get out of a horse’s way. None of them speaks or can be hurt', hour: 12, zone, say: 'Walk up the Avenue to the fountain.', at: facing(236, -410, 300, -411), setup },
      /* begins before whoever keeps the fruit stall, wherever they stand: only the first guess at the place is written here (Session 3798) */
      'coast-fruit': { name: 'The Gilded Coast: buy an orange', what: 'the fruit seller’s stall on the Avenue, the capital’s great street, at ten in the morning with 200 gold in your purse. Press the button at the stall and its shop opens. Whoever stands behind goods in any town sells what is in front of them', hour: 10, zone, say: 'Press E at the fruit stall.', at: facing(236.5, -405.3, 236.5, -401.5), setup() { setup(); S.c.gold = 200; } },
      'coast-market-people': { name: 'The Gilded Coast: the market, with its people', what: 'mid-morning on the floating market under the palace. There is somebody behind every stall and people haggling before them, some eating at the table beside you, and men fishing off the quay under the first arch', hour: 10, zone, say: 'Step across the rafts.', at: facing(427, -278.5, 415, -283), y: 0.6, setup },
      'coast-plaza-people': { name: 'The Gilded Coast: the great plaza, its people out', what: 'late morning in the Great Court, at the end of the capital’s great street: people sit on the fountain’s rim and the benches, children run round it, couples cross the square, and a fruit seller has a stall by the corner', hour: 11, zone, say: 'Walk round the fountain.', at: facing(407, -411, 430, -410), setup },
      'coast-people-evening': { name: 'The Gilded Coast: the evening walk', what: 'seven in the evening on the Avenue, when the whole city is out, walking up it and back again under the lamps', hour: 19, zone, say: 'Walk with them.', at: facing(236, -408.5, 300, -409), setup },
      'coast-people-night': { name: 'The Gilded Coast: the Avenue after midnight', what: 'one in the morning on the Avenue. Everybody has gone home but the watchman with his lantern and one man who has had enough to drink', hour: 1.1, zone, say: 'Find the watchman.', at: facing(280, -410, 300, -411), setup },
    };
  },
};
