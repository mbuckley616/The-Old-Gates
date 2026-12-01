// Rowe along the Compact's line at Darona (Session 2878, QA): `rowelines`'s second half, split from it for CI's 900 s cap.
// The weekly run of 29 Nov (46274186227, shard 18) killed `rowelines` at 900 s on a slow runner while it walked this line.
// The checks are rowelines' own, unchanged.
globalThis.ROWELINES_LINES = ['compact'];
await import('./rowelines.test.mjs');
