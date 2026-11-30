// Saves by place, a save that names another building (Session 2837, QA): `placeload`'s section 2, split from it for CI's 900 s cap.
// The weekly run of 29 Nov (46274186227, shard 16) took 231–262 s a reload on a slow runner and killed both tries of `placeload` in
// its third section. The check is placeload's own, unchanged.
globalThis.PLACELOAD_PARTS = [2];
await import('./placeload.test.mjs');
