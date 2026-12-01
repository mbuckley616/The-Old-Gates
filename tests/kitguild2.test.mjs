// A town's guild hall inside, the Mages' (Session 2894, QA): `kitguild`'s second hall, split from it for CI's 900 s cap.
// The weekly run of 29 Nov (46274186227, shard 7) killed `kitguild` at 900 s on a slow runner, and its retry took 870 s.
globalThis.KITGUILD_HALLS = ['guild_m'];
await import('./kitguild.test.mjs');
