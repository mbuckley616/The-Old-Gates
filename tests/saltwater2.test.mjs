// Salt Water from the ferry to Corwin's pay (Sessions 2879 and 2886, QA): `saltwater`'s second half, split from it for CI's 900 s cap.
// The weekly run of 29 Nov (46274186227, shard 16) killed `saltwater` at 900 s on a slow runner, in the report's jump back.
// The line is opened at the ferry step as "Teach me the sea." opens it (checked in `saltwater`); every later step is played.
globalThis.SALTWATER_PARTS = [2];
await import('./saltwater.test.mjs');
