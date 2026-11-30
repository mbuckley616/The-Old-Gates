// Saves by place, the inn's cellar (Session 2836, QA): `placerooms`' body with the third of `placerooms2`'s rooms, split from it for CI's
// 900 s cap. The weekly run of 29 Nov (46274186227, shard 6) took 250–272 s a round trip on a slow runner and killed both tries of
// `placerooms2` in the cellar, its third room. The check is placerooms' own, unchanged.
globalThis.PLACEROOMS_KINDS = ['cellar'];
await import('./placerooms.test.mjs');
