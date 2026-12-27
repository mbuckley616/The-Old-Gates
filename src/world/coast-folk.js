/* The Gilded Coast, piece 22: its people and their day (Session 3736). What a piece is and what its row may hold: the head of
   world/coast-parts.js. Two hundred and thirty or so, unnamed: they nod, let you by, start if you draw a sword beside them,
   and say nothing. Who they are and where they go is `coast-folk-plan.js`; what they wear, hold and do, `-body.js`; what steps
   them, `-crowd.js`, which is Ironhaven's crowd with this plan. That one is loaded after the region is built, because a person is an
   actor and the land's modules are read before the actors'. Nobody here can be hurt and nothing of them is saved: where
   each is comes off the hour. `G.coastfolk` is the crowd; `G.coastfolk.on = false` puts them all away, for a check or a clock */
import { G } from '../game/ctx.js';
import { lambert, mergeGeos, RIM } from '../render/shared.js';

/* the old men's bench at Portclare, where there was nothing to sit on */
function bench(g, zone) {
  const x = 440.6, z = 722, y = 2.75, G3 = [], add = (hx, hy, hz, px, py, pz) => { const b = new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2); b.translate(px, py, pz); G3.push(b); };
  add(0.2, 0.05, 1.2, 0, 0.42, 0); for (const s of [-0.95, 0.95]) add(0.15, 0.19, 0.12, 0, 0.18, s);
  const m = new THREE.Mesh(mergeGeos(G3), lambert({ color: 0x8a7a5e }, { key: 'coast:folk:bench', fpars: '#define RIM_K 0.2', flight: RIM })); m.name = 'coast:folk:bench'; m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); zone.box(x, z, 0.2, 1.2, 0, y - 0.2, y + 0.47); zone.floor(x, z, 0.2, 1.2, 0, y + 0.47);
}

export const FOLK = {
  id: 'folk', order: 22, replaces: [],
  build(g, zone) {
    bench(g, zone); const made = { crowd: null, ready: null };
    made.ready = Promise.resolve().then(() => import('./coast-folk-crowd.js')).then((m) => { made.crowd = G.coastfolk = new m.Coastfolk(G.builtOf.coast, zone); G.actors.push(made.crowd); }).catch((e) => { console.error('coast folk', e); (G.errs || (G.errs = [])).push(String(e && e.stack || e)); });
    return made;
  },
  jumps({ facing, leaper, S }) {
    const setup = () => { leaper(200); S.c.glide = true; }, zone = 'coast';
    return {
      'coast-people': { name: 'The Gilded Coast: the Avenue, with its people', what: 'noon on the Avenue, the capital’s great street, with the people who live there: ladies under parasols, porters, maids at the kiosks, old men on the benches under the limes, children running round the fountain at the far end. They nod as you pass, let you by, and get out of a horse’s way. None of them speaks or can be hurt', hour: 12, zone, say: 'Walk up the Avenue to the fountain.', at: facing(236, -410, 300, -411), setup },
      'coast-market-people': { name: 'The Gilded Coast: the market, with its people', what: 'mid-morning on the floating market under the palace. There is somebody behind every stall and people haggling before them, some eating at the table beside you, and men fishing off the quay under the first arch', hour: 10, zone, say: 'Step across the rafts.', at: facing(427, -278.5, 415, -283), y: 0.6, setup },
      'coast-people-night': { name: 'The Gilded Coast: the Avenue after midnight', what: 'one in the morning on the Avenue. Everybody has gone home but the watchman with his lantern and one man who has had enough to drink', hour: 1.1, zone, say: 'Find the watchman.', at: facing(280, -410, 300, -411), setup },
    };
  },
};
