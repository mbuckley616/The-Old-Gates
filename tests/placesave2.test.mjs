// Saves by place, house ids through prosperity swings in Portclare and Colman's Rest (Session 2838, QA): `placesave`'s section 1 for
// two of its four towns, split from it for CI's 900 s cap. The weekly run of 29 Nov (46274186227, shard 18) killed both tries of
// `placesave` while it settled its four towns on a slow runner. The checks are placesave's own, unchanged.
globalThis.PLACESAVE_TOWNS = ['portclare', 'colmans_rest'];
await import('./placesave.test.mjs');
