// Session 514: the co-op rules' step 3, ids for what has none (CLAUDE.md, Michael's A on #119; backlog K). A herb in the open world
// is <chunk>:herb|verge|hot:<i> (the placing try that put it), a sea-bed herb <chunk>:seabed:<i>, a glade's ring <site>:herb:<i>.
// The try, not a running count: whether a spot is taken reads the solids and roads loaded at that moment, which one machine can
// have and another not yet, and a count would then shift every later herb's id. One chunk's herbs are placed twice, the second
// time with a box set down on one herb's spot: that herb is refused, every other keeps its id, its place and its kind, and the
// chunk's next try fills its count under that try's own id. Session 533: placed a third time with no town built, nothing changes
// (a herb's kind read the towns built so far, and CI, which had not built Dunmore when the chunk loaded, saw other kinds).
import { boot, check } from './lib/game.mjs';
const g = await boot(); const { page } = g;
await g.intoWorld(); await g.spin(null, 240);

const all = await page.evaluate(() => { const H = ZONES.world.herbs; const ids = H.map(h => h.id);
  const re = /^(-?\d+,-?\d+:(herb|verge|hot|seabed):\d+|[^:]+:herb:\d+|\d+:gp:\d+)$/; /* S1886 — a gate's plant is <seed>:gp:<i> */
  return { n: H.length, withId: ids.filter(id => typeof id === 'string').length, unique: new Set(ids).size, shaped: ids.filter(id => re.test(id)).length,
    kinds: [...new Set(ids.map(id => String(id).split(':').slice(-2, -1)[0]))], sample: ids.slice(0, 4) }; });
console.log('herbs', JSON.stringify(all));
check(`every herb in the loaded world has an id of its place and try, one each (${all.n} herbs; ${all.kinds.join('/')})`, all.n > 20 && all.withId === all.n && all.unique === all.n && all.shaped === all.n, all);

const twice = await page.evaluate(() => { const H = ZONES.world.herbs; const byChunk = {};
  for (const h of H) { const m = /^(-?\d+),(-?\d+):herb:\d+$/.exec(h.id || ''); if (m) (byChunk[m[1] + ',' + m[2]] = byChunk[m[1] + ',' + m[2]] || []).push(h); }
  const key = Object.keys(byChunk).sort((a, b) => byChunk[b].length - byChunk[a].length)[0]; if (!key) return { none: true };
  const [cx, cz] = key.split(',').map(Number); const live = {}; for (const h of H) if ((h.id || '').startsWith(key + ':')) live[h.id] = [+h.x.toFixed(3), +h.z.toFixed(3), h.type];
  const place = (treePts) => { const n0 = H.length, m0 = HERB_IMS.length, ch = { cx, cz, herbs: [], group: new THREE.Group(), treePts }; spawnChunkHerbs(ch); H.splice(n0); HERB_IMS.splice(m0); const out = {}; for (const h of ch.herbs) out[h.id] = [+h.x.toFixed(3), +h.z.toFixed(3), h.type]; return out; };
  const A = place(); const first = byChunk[key][0]; const box = { cx: first.x, cz: first.z, rx: .3, rz: .3 }; WORLD.STATIC_SOL.push(box);
  const B = place(); WORLD.STATIC_SOL.splice(WORLD.STATIC_SOL.indexOf(box), 1);
  const dense = []; for (let x = 0; x < 64; x += 2) for (let z = 0; z < 64; z += 2) dense.push(cx * 64 + x, cz * 64 + z); const D = place(dense); /* S533 — a chunk whose trees were all planted */
  const treeSame = Object.keys(A).filter(id => JSON.stringify(A[id]) === JSON.stringify(D[id])).length;
  const kept0 = [...SETTLE.entries()]; SETTLE.clear(); const C = place(); for (const [k, v] of kept0) SETTLE.set(k, v); /* S533 — as if no town had been built yet */
  const shared = Object.keys(A).filter(id => id in C), unbuilt = shared.filter(id => JSON.stringify(A[id]) === JSON.stringify(C[id])).length, towns = kept0.length, diff = shared.filter(id => JSON.stringify(A[id]) !== JSON.stringify(C[id])).map(id => [id, A[id][2], C[id][2]]);
  const aIds = Object.keys(A), bIds = Object.keys(B); const kept = bIds.filter(id => JSON.stringify(A[id]) === JSON.stringify(B[id])).length;
  const common = aIds.filter(id => id in live), asLive = common.filter(id => JSON.stringify(A[id]) === JSON.stringify(live[id])).length;
  return { chunk: key, live: Object.keys(live).length, a: aIds.length, b: bIds.length, asLive, common: common.length, refused: first.id, refusedGone: !(first.id in B), kept, inBoth: bIds.filter(id => id in A).length, added: bIds.filter(id => !(id in A)), unbuilt, towns, shared: shared.length, diff, treeSame }; });
console.log('twice', JSON.stringify(twice));
check(`placed again, chunk ${twice.chunk}'s herbs come back under the same ids, each where the world has it (${twice.asLive} of ${twice.common} shared; ${twice.a} now, ${twice.live} at load)`, !twice.none && twice.a > 3 && twice.common >= twice.live - 2 && twice.asLive === twice.common, twice);
check(`with ${twice.refused}'s spot taken by a solid it is refused; the other ${twice.inBoth} keep their ids, places and kinds, and a later try fills the gap under its own id (${twice.added.join(', ') || 'none'})`, !twice.none && twice.refusedGone && twice.inBoth === twice.a - 1 && twice.kept === twice.inBoth && twice.added.length <= 1 && twice.added.every(id => /:(herb|verge|hot):\d+$/.test(id)), twice);

check(`with no town built (${twice.towns} taken out), every herb placed both times has the same spot and kind (${twice.unbuilt} of ${twice.shared}; S533)`, !twice.none && twice.towns > 0 && twice.shared >= twice.a - 2 && twice.unbuilt === twice.shared, twice);
check(`a chunk that planted a tree on every spot gives every herb the same kind (${twice.treeSame} of ${twice.a}; S533: the kind read the trees planted so far)`, !twice.none && twice.treeSame === twice.a, twice);
// S1886 — the plants that mark a gate (Michael's B on #1164): a ring of its condition's plant round each old gate, keyed <seed>:gp:<i>
// from the seed alone; the Greenmeadow (ordinary herbs ×1.3 within 60 m of a failing or catastrophic gate); the plant read by what it looks
// like until a pick and an entry within the hour teach it, then by its name, the gate's condition and school
const GP = await page.evaluate(() => {
  const out = { conds: {} }, H = ZONES.world.herbs, [ci, cj] = cellOf(px, pz), found = {};
  for (let r = 0; r <= 3 && Object.keys(found).length < 3; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { const c = getCell(ci + di, cj + dj); if (!c || !c.doors) continue;
    for (const e of c.doors) if (gateHerbDoor(e)) { const k = gateHerbCond(e); if (!found[k]) found[k] = e; } }
  const spawnAt = (e) => { const R = gateRing(e), [ex, ez] = [R.x, R.z], chunks = new Set(R.pts.map(p => Math.floor(p.at[0] / CHUNK) + ',' + Math.floor(p.at[1] / CHUNK))), recs = [];
    for (const k of chunks) { const [cx, cz] = k.split(',').map(Number), n0 = H.length, ch = { cx, cz, herbs: [{ id: 'probe', x: ex + 10, z: ez + 10, type: 'firemoss' }, { id: 'far', x: ex + 200, z: ez, type: 'firemoss' }] };
      spawnGateHerbs(ch); H.splice(n0); recs.push(...ch.herbs.filter(h => h.gate && h.gate.seed === e.seed)); if (!out.meadow) out.meadow = {}; out.meadow[gateHerbCond(e)] = [ch.herbs[0].gm || 1, ch.herbs[1].gm || 1]; }
    return { R, recs }; };
  for (const cond in found) { const e = found[cond], A = spawnAt(e), B = spawnAt(e), d = A.recs.map(h => Math.hypot(h.x - A.R.x, h.z - A.R.z));
    out.conds[cond] = { seed: e.seed, n: A.R.pts.length, recs: A.recs.length, ids: A.recs.every(h => new RegExp('^' + e.seed + ':gp:\\d+$').test(h.id)), unique: new Set(A.recs.map(h => h.id)).size,
      home: e.zone !== 'gen', type: [...new Set(A.recs.map(h => h.type))], school: A.recs[0] && A.recs[0].gate.school, want: gateSchool(e), dMin: Math.min(...d), dMax: Math.max(...d),
      same: JSON.stringify(A.recs.map(h => [h.id, h.x, h.z])) === JSON.stringify(B.recs.map(h => [h.id, h.x, h.z])), rec: A.recs[0] }; }
  // the prompt, the pick, the entry within the hour
  const any = Object.values(out.conds)[0], h = any && any.rec; out.rec = !!h;
  if (h) { const K = herbsKnown(), keepR = K.read, keepP = K.gatePick; delete K.read; delete K.gatePick;
    out.unread = herbPromptName(h); out.n0 = BAG.length; harvestHerb(h); out.bag = BAG.length > out.n0 ? BAG[BAG.length - 1].name : null; if (out.bag) BAG.pop();
    out.pick = K.gatePick && K.gatePick.seed === h.gate.seed; out.other = gateReadOnEnter({ seed: h.gate.seed + 1 });
    const t0 = worldState.gameTimeAbsMinutes; worldState.gameTimeAbsMinutes = (t0 || 0) + 61; out.late = gateReadOnEnter({ seed: h.gate.seed }); worldState.gameTimeAbsMinutes = t0;
    out.inTime = gateReadOnEnter({ seed: h.gate.seed }); out.read = herbPromptName(h); gateHerbPicked(h); out.again = gateReadOnEnter({ seed: h.gate.seed });
    K.read = keepR; K.gatePick = keepP; if (!keepR) delete K.read; if (!keepP) delete K.gatePick; }
  let gl = 0; for (let i = 0; i < 3000; i++) { const it = randomLootHerb(); if (it && /Lichenbloom|Gatelotus|Gate Resin/.test(it.name)) gl++; } out.loot = gl;
  out.fx = ['lichenbloom', 'gatelotus', 'gateresin'].map(k => [k, HERB_DEF[k] && HERB_DEF[k].zone, (HERB_FX[k] || []).some(f => f === 'nightEye' || f === 'featherfall')]);
  return out; });
console.log('gateplants', JSON.stringify(GP));
const PL = { steady: 'lichenbloom', failing: 'gatelotus', catastrophic: 'gateresin' };
const cs = Object.entries(GP.conds);
check(`each old gate keeps 6 to 10 of its condition's plant in a ring, 20 to 80 m out (Gate Resin to 120), keyed <seed>:gp:<i>: ${cs.map(([k, c]) => `${k} #${c.seed} ${c.recs} ${c.type} ${c.dMin.toFixed(0)}–${c.dMax.toFixed(0)} m`).join('; ')}`,
  cs.length >= 2 && cs.every(([k, c]) => c.recs === c.n && c.n >= 6 && c.n <= 10 && c.ids && c.unique === c.n && c.type.length === 1 && c.type[0] === PL[k] && c.dMin >= 20 && c.dMax <= (k === 'catastrophic' ? 120 : 80) + .01), GP.conds);
check('the ring is laid from the seed alone: placed twice, the same ids at the same spots; each plant carries its gate\'s school', cs.every(([k, c]) => c.same && c.school === c.want), GP.conds);
check(`the Greenmeadow: an ordinary herb 14 m from a failing or catastrophic gate stands ×1.3, from a steady one ×1; one 200 m off ×1 (${JSON.stringify(GP.meadow)})`,
  Object.entries(GP.meadow).every(([k, v]) => v[0] === (k === 'steady' ? 1 : 1.3) && v[1] === 1), GP.meadow);
check(`unread, the plant is what it looks like ("${GP.unread}"); picked, it is in the bag (${GP.bag}) and remembered; another gate or an entry after the hour teaches nothing`, GP.rec && !/gate of/.test(GP.unread) && !!GP.bag && GP.pick && !GP.other && !GP.late, GP);
check(`entered within the hour, its gate teaches it: "${GP.read}"; once only`, GP.inTime && /gate of/.test(GP.read) && !GP.again, GP);
check(`no barrel or corpse draws a gate's plant (${GP.loot} of 3,000); each is zone 'gate' and carries Night Eye or Featherfall`, GP.loot === 0 && GP.fx.every(f => f[1] === 'gate' && f[2]), GP.fx);
// S1887 — what reading gives: once a gate's condition's plant is read, its map entry and card say the condition and school; nothing before
const ML = await page.evaluate(() => { const K = herbsKnown(), keep = K.read, all = [];
  for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const [ci, cj] = cellOf(px, pz); all.push(...mapEntries(getCell(ci + di, cj + dj)).filter(o => /^door_/.test(o.id))); }
  const gates = all.filter(o => { const e = doorAnywhere(+o.id.slice(5)); return e && gateHerbDoor(e); }).map(o => { const e = doorAnywhere(+o.id.slice(5)); return { id: o.id, cond: gateHerbCond(e), school: SCHOOL_DEF[gateSchool(e)].name }; });
  const fail = gates.find(x => x.cond === 'failing'), other = gates.find(x => x.cond !== 'failing'), sub = id => { for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const [ci, cj] = cellOf(px, pz); const o = mapEntries(getCell(ci + di, cj + dj)).find(o => o.id === id); if (o) return o.sub; } return null; };
  delete K.read; const before = fail && sub(fail.id); K.read = { gatelotus: 1 }; const after = fail && sub(fail.id), otherAfter = other && sub(other.id);
  K.read = keep; if (!keep) delete K.read; return { n: gates.length, fail, other, before, after, otherAfter }; });
console.log('mapline', JSON.stringify(ML));
check(`a gate's map entry says nothing of its state until its plant is read ("${ML.before}"); then "${ML.after}"; a gate of another condition still says nothing ("${ML.otherAfter}")`,
  !!ML.fail && !/failing/.test(ML.before) && ML.after === ML.before + ` · failing, of ${ML.fail.school}` && !!ML.other && !/(steady|catastrophic|failing), of/.test(ML.otherAfter), ML);
// S1940 — grown by island (#1202 A): each island's land herbs only on it, the twenty among them; a chest's herbs are its island's
const IS = await page.evaluate(() => {
  const o = { cand: {}, loot: {}, world: [] }, B = { gatelands: ['forest', 'plains', 'autumn', 'fen', 'moor', 'coast'], mark: ['forest', 'tundra', 'moor', 'plains', 'coast'], aurenne: ['plains', 'dunes', 'swamp', 'wasteland', 'wastes', 'coast'] };
  for (const I in B) { const ks = new Set(); let bare = 0; for (const b of B[I]) { let any = 0; for (const c of ['tree', 'water', 'sand', 'house', 'rock', 'open']) herbCandidates(b, c, I).forEach(([k]) => { ks.add(k); any++; }); if (!any) bare++; }
    o.cand[I] = { n: ks.size, wrong: [...ks].filter(k => herbIsland(k) !== I), bare }; }
  const pt = {}; for (let j = 0; j < GRID && Object.keys(pt).length < 3; j++) for (let i = 0; i < GRID; i++) { if (!isLandCell(i, j)) continue; const n = nationKeyOf(i, j); if (!pt[n]) pt[n] = [i * SIZE + SIZE / 2, j * SIZE + SIZE / 2]; }
  { const m = herbCandidates('forest', 'tree', 'mark'), wb = m.find(c => c[0] === 'wolfsbane'), fc = m.find(c => c[0] === 'frostcap'); o.wolf = wb && { w: wb[2], other: fc && fc[2], /* S3076 — the weight before the season's */ gl: herbCandidates('forest', 'tree', 'gatelands').some(c => c[0] === 'wolfsbane') }; }
  const sx = px, sz = pz;
  for (const I in pt) { px = pt[I][0]; pz = pt[I][1]; const seen = new Set(); for (let i = 0; i < 400; i++) { const h = randomLootHerb(); if (h) seen.add(herbKeyOf(h)); }
    o.loot[I] = { at: herbIsleHere(), wrong: [...seen].filter(k => herbIsland(k) !== null && herbIsland(k) !== I), n: seen.size }; }
  px = sx; pz = sz; herbIsleHere();
  o.home = herbIsleAt(px, pz); o.world = [...new Set(ZONES.world.herbs.filter(h => !h.gate && h.def && h.def.zone !== 'sea').map(h => h.type))].filter(k => herbIsland(k) !== o.home);
  return o; });
console.log(JSON.stringify(IS));
check(`by island: the Gatelands' ${IS.cand.gatelands.n} land herbs, the Mark's ${IS.cand.mark.n}, Aurenne's ${IS.cand.aurenne.n}; none grows on another's ground; no biome of an island bare`,
  ['gatelands', 'mark', 'aurenne'].every(I => !IS.cand[I].wrong.length && IS.cand[I].bare === 0) && IS.cand.mark.n >= 12 && IS.cand.aurenne.n === 11 && IS.cand.gatelands.n >= 15, IS.cand);
check(`Wolf's Bane grows on the Mark's forest floor, by trees, at a third of a common herb's weight (${JSON.stringify(IS.wolf)})`, IS.wolf && IS.wolf.w === 1 && IS.wolf.other === 3 && !IS.wolf.gl, IS.wolf);
// S3076 — seasons in play B (#2448; the page's A, *The herbs' year*): a herb's plenty (×2 its weight) and lean (×0.5) by shape: leaves and
// ferns spring, berries summer, fungi autumn, roots winter, the lean across the year; mosses, the sea's and the gates' none. At the counters
// food and herbs ×0.85 in their plenty and ×1.2 in their lean (food's are the harvest and the lean months), buying and selling.
const YR = await page.evaluate(() => { const D = { autumn: 1, winter: 85, spring: 169, summer: 253, wolf: 113 }, o = { w: {}, mul: {} };
  const w = (b, c, I, k) => { const r = herbCandidates(b, c, I).find(x => x[0] === k); return r && [r[1], r[2]]; };
  for (const [s, d] of Object.entries(D)) { const at = d * 1440 + 600; worldState.gameTimeAbsMinutes = at;
    o.w[s] = { fungus: w('forest', 'tree', 'mark', 'frostcap'), moss: w('tundra', 'rock', 'mark', 'shardmoss'), wolf: w('forest', 'tree', 'mark', 'wolfsbane') };
    o.mul[s] = { oats: seasonMul(secondItem('oats', 1)), meat: seasonMul({ ...SURV_ITEMS.meat }), frostcap: seasonMul({ ...HERB_DEF.frostcap.item }), silver: seasonMul({ ...HERB_DEF.silverleaf.item }),
      moss: seasonMul({ ...HERB_DEF.firemoss.item }), sword: seasonMul({ name: 'Iron Sword', type: 'equip', buyPrice: 50 }), seed: seasonMul(seedItem('oats', 1)) }; }
  worldState.gameTimeAbsMinutes = D.autumn * 1440 + 600;
  o.shapes = { frostcap: HERB_DEF.frostcap.shape, silverleaf: HERB_DEF.silverleaf.shape, shardmoss: HERB_DEF.shardmoss.shape };
  o.guide = { silver: herbWhere('silverleaf'), fire: herbWhere('firemoss'), heart: herbWhere('heartroot'), kelp: Object.keys(HERB_DEF).filter(k => HERB_DEF[k].zone === 'sea').map(herbWhere)[0] };
  return o; });
console.log(JSON.stringify(YR));
check(`the herbs' year: Frostcap (a fungus) weighs ${YR.w.autumn.fungus && YR.w.autumn.fungus[0]} under the Mark's pines in autumn, ${YR.w.spring.fungus && YR.w.spring.fungus[0]} in spring, ${YR.w.summer.fungus && YR.w.summer.fungus[0]} in summer, from 3; Shardmoss and Wolf's Bane the same all year`,
  YR.shapes.frostcap === 'fungus' && YR.shapes.silverleaf === 'leaf' && YR.w.autumn.fungus[0] === 6 && YR.w.spring.fungus[0] === 1.5 && YR.w.summer.fungus[0] === 3 && YR.w.winter.fungus[0] === 3 && ['autumn', 'winter', 'spring', 'summer'].every(s => YR.w[s].fungus[1] === 3 && YR.w[s].moss[0] === YR.w[s].moss[1] && YR.w[s].moss[0] > 0 && YR.w[s].wolf[0] === 1), YR.w);
check('the counters\' year: oats and meat ×0.85 at the harvest, ×1.2 in Wolfmonth, ×1 in spring and summer; Frostcap ×0.85 in autumn and ×1.2 in spring, Silverleaf the other way; a moss, a sword and a seed ×1',
  YR.mul.autumn.oats === .85 && YR.mul.autumn.meat === .85 && YR.mul.wolf.oats === 1.2 && YR.mul.spring.oats === 1 && YR.mul.summer.meat === 1 && YR.mul.autumn.frostcap === .85 && YR.mul.spring.frostcap === 1.2 && YR.mul.summer.frostcap === 1
  && YR.mul.spring.silver === .85 && YR.mul.autumn.silver === 1.2 && Object.values(YR.mul).every(m => m.moss === 1 && m.sword === 1 && m.seed === 1), YR.mul);
check(`the field guide names a herb's season: "${YR.guide.silver}"; a moss and the sea's none`, /Plentiful in spring\.$/.test(YR.guide.silver) && /Plentiful in winter\.$/.test(YR.guide.heart) && !/Plentiful/.test(YR.guide.fire) && !/Plentiful/.test(YR.guide.kelp || ''), YR.guide);
check(`a chest's herbs are its island's: ${Object.entries(IS.loot).map(([I, L]) => `${I} ${L.n} kinds, ${L.wrong.length} wrong`).join('; ')}`, Object.keys(IS.loot).length === 3 && Object.entries(IS.loot).every(([I, L]) => L.at === I && !L.wrong.length && L.n > 3), IS.loot);
check(`the loaded country round the start (${IS.home}) grows none of the other islands' herbs (${IS.world.join(',') || 'none'})`, IS.home === 'gatelands' && IS.world.length === 0, IS.world);
// Session 2704: a herb picked is heard (Michael, 25 Nov), by what the plant is: a pick in the world sounds once on the audio clock in its
// kind's voice, and every herb, specimen and Caverglow has one of the five
const PK = await page.evaluate(() => { const out = { err: null }; try { initAudio(); } catch (e) { out.err = 'init ' + e.message; }
  let nodes = 0; const cs = AX && AX.createBufferSource.bind(AX), co = AX && AX.createOscillator.bind(AX);
  if (AX) { AX.createBufferSource = () => { nodes++; return cs(); }; AX.createOscillator = () => { nodes++; return co(); }; }
  const h = ZONES.world.herbs.find(x => !x.harvested && !x.bed), n0 = PICK_SND.n, b0 = BAG.length;
  if (h) { harvestHerb(h); out.calls = PICK_SND.n - n0; out.voice = PICK_SND.last; out.type = h.type; out.want = pickVoice(h.type); out.nodes = nodes; if (BAG.length > b0) BAG.pop(); }
  if (AX) { AX.createBufferSource = cs; AX.createOscillator = co; }
  const V = ['leaf', 'ground', 'fungus', 'wet', 'crystal'];
  out.all = Object.keys(HERB_DEF).map(k => [k, pickVoice(k)]).concat(Object.keys(SPEC_DEF).map(k => [k, pickVoice(SPEC_DEF[k].kin)]));
  out.bad = out.all.filter(([, v]) => !V.includes(v)).map(([k]) => k);
  out.some = { thornberry: pickVoice('thornberry'), firemoss: pickVoice('firemoss'), shadowcap: pickVoice('shadowcap'), kelp: pickVoice('kelp'), caverglow: pickVoice('caverglow'),
    sunglass: pickVoice(SPEC_DEF.sunglass.kin), seabed: pickVoice('silverleaf', true) };
  out.used = [...new Set(out.all.map(a => a[1]))].sort(); return out; });
console.log('pick', JSON.stringify({ ...PK, all: PK.all.length }));
check(`a herb picked in the world is heard once, in its kind's voice (${PK.type}: ${PK.voice}, ${PK.nodes} sound nodes)`, !PK.err && PK.calls === 1 && PK.nodes >= 3 && PK.voice === PK.want, PK);
check(`every herb and specimen has a voice (${PK.all.length}; heard: ${PK.used.join(', ')}): a berry bush rustles, moss tears, a cap pops, kelp sloshes, a crystal chips`,
  PK.bad.length === 0 && PK.used.length === 5 && PK.some.thornberry === 'leaf' && PK.some.firemoss === 'ground' && PK.some.shadowcap === 'fungus' && PK.some.caverglow === 'fungus'
  && PK.some.kelp === 'wet' && PK.some.seabed === 'wet' && PK.some.sunglass === 'crystal', PK);
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
