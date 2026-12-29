// The jump-ins that open straight on a town's map (Session 3975; ui/townmap.js), handed to game/jumps.js as rows. The page is ui/panels.js's: `G.openTown(id)`, or the map as it opens for whoever
// stands there until that is in
export const mapJumps = ({ facing, leaper, seasoned, S, G, after }) => {
  const row = (id, town, o) => ({ hour: 10.5, open() { after(1.3, () => { if (G.jumped !== id || G.Panels.current) return; if (G.openTown) G.openTown(town); else G.Panels.open('map'); }); }, setup() { seasoned(); leaper(200); S.c.glide = true; }, ...o });
  return {
    'map-ashenmoor': row('map-ashenmoor', 'ashenmoor', { name: 'The map of Ashenmoor', what: 'The village, by day. Its map opens by itself: every house as it stands, and a sign on each door that opens. Point at one for its name', say: 'Point at a sign. Close the map and walk to it.', at: [-46, 160, 0] }),
    'map-hearthwick': row('map-hearthwick', 'hearthwick', { zone: 'deepwood', name: 'The map of Hearthwick', what: 'The Deepwood’s road town, by day. Its map opens by itself, with a sign on the inn and on the stable, the two places there you can walk into. Close it and look at the small map as you turn', say: 'Point at a sign. Close the map and walk to it.', at: [391, 390.4, Math.PI / 2] }),
    'map-ironhaven': row('map-ironhaven', 'ironhaven', { zone: 'ironhaven', name: 'The map of Ironhaven', what: 'The square of the great city, by day. Its map opens by itself: every roof, street and stair, and a sign on every door that opens and on no other. A pale sign is a door that is locked', say: 'Point at a sign. Close the map and walk to it.', at: facing(0, -356, 0, -300) }),
    'map-coeur': row('map-coeur', 'coeur', { zone: 'coast', name: 'The map of Coeur de Vie', what: 'The capital of the Gilded Coast, by day, at the great arch on its Avenue. Its map opens by itself: both halves of the city, the palace on its bridge and the canals, with a sign on every door that opens', say: 'Point at a sign. Close the map and walk to it.', at: facing(112, -410, 140, -410) }),
    'map-portclare': row('map-portclare', 'portclare', { zone: 'coast', name: 'The map of Portclare', what: 'The harbour town, by day. Its map opens by itself, with a sign on every door that opens. The pale one is locked', say: 'Point at a sign. Close the map and walk to it.', at: facing(446, 690, 446, 740) }),
  };
};
