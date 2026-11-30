// Saves by place, the guild hall and the church (Session 2001, QA): `placerooms`' body with two rooms of the other three.
// Split for CI's 900 s cap: the weekly run of 8 Nov (42479827264, shard 7) took 166–196 s a round trip and killed both tries of the
// six-room suite in its fourth room. Session 2836 (QA): split again, the inn's cellar in `placerooms3`. The weekly run of 29 Nov
// (46274186227, shard 6, a runner at half `placerooms`' speed on shard 5) took 250–272 s a round trip (the reload 65–88 s, Continue's
// load 137 s, the room 47 s) and the cap killed both tries in the third room. The checks are placerooms' own, unchanged.
globalThis.PLACEROOMS_KINDS = ['guild_f', 'church'];
await import('./placerooms.test.mjs');
