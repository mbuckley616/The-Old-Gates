
// ── Creatures on the shape kit (backlog H.4, Session 166): the wolf family ──
// Built the way buildPerson builds a townsperson: bones, SK parts hung on them, one skinned mesh with vertex
// colours. Every wolf of a kind shares one baked geometry (and one distant copy); each has its own skeleton.
// The fur is counter-shaded at the bake from each vertex's normal (the saddle darkens what faces the sky, the
// belly lightens what faces the ground). The legs are placed by two-bone IK: a planted paw stays on the ground
// and slides back under the body at the pace it moved, as the townsfolk's feet do. Prototype: docs/prototypes/creatures.
// At scale 1 the wolf has the old box wolf's size (shoulder about .47, nose at z about .6), so reach and hits are unchanged.
const WOLF_KINDS={
  // S632 — Michael's A on #187: a fiercer face, a heavier build (bulk), the head carried below the back (neck); play: the size each
  // is built at in play (42-zone-enemies.js, its `scale`), which the inspector shows
  'Wolf':      {coat:0x7a6a5c,saddle:0x3e342c,belly:0xd8ccb4,eye:0xddaa44,ruff:1.15,ears:1.0,muzzle:1.05,bulk:1.1,neck:.12,play:1.05},
  'Snow Wolf': {coat:0xdcdce0,saddle:0x9a9ca4,belly:0xf4f2ee,eye:0x80c0ff,ruff:1.35,ears:.85,muzzle:.95,bulk:1.1,neck:.12,play:1.15},
  'Dire Wolf': {coat:0x3a3230,saddle:0x1a1614,belly:0x6a5e54,eye:0xffb030,ruff:1.45,ears:.9,muzzle:1.12,bulk:1.22,neck:.14,play:1.35},
  'Ash Hound': {coat:0x5a5048,saddle:0x2a2420,belly:0x8a7a6a,eye:0xff5020,ruff:.7,ears:1.25,muzzle:1.2,lean:.86,bulk:1.05,neck:.12,embers:true,play:1},
  // the boar shares the wolf's bones and gait; its parts are its own (wolfBakeQ's k.boar), its head carried low (neck)
  'Boar':      {coat:0x5a4030,saddle:0x2e2016,belly:0x8a6a50,eye:0x3a2010,boar:true,neck:.35,bulk:1.05},
  // S223 — the Cave Bear (Michael's answer B on Session 214, as shown): the wolf's bones and gait under its own heavy body (k.bear)
  'Cave Bear': {coat:0x4a3a2a,saddle:0x2e2218,belly:0x6a5440,eye:0x1a1008,bear:true,neck:.3,bulk:1.3,eyePos:[.04,.035,.062],play:1.55},
  // S262 — the coach's horses (Michael's A on Session 230): the wolf's bones on a horse's legs (a high hock, long cannons), a body of
  // their own (k.horse), a bay and a grey; legK scales the gait's stride to the longer legs
  'Horse':     {coat:0x6a4428,saddle:0x24160c,belly:0x8a6444,eye:0x140c08,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:1.05,eyePos:[.052,.02,.03]},
  'Grey Horse':{coat:0xb4aea4,saddle:0x5a5650,belly:0xd4cec4,eye:0x140c08,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:1.05,eyePos:[.052,.02,.03]},
  /* S1825 — Aurenne's coach mules (#1046 B), the kit's mule on the horse's driver, its far body in the mule's brown */
  'Mule':      {coat:0x4d3829,saddle:0x38291c,belly:0x9e8a75,eye:0x140c08,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:.95,eyePos:[.052,.02,.03]},
  // Session 1704 — the common land animals (L3, OG-084; Michael's A on #984: present and huntable), peaceful, on the wolf's bones and gait.
  // Their bodies are the creature kit's (HC_KINDS); the driver's own is seen only past the kit's last level. world: the root's scale that
  // stands the kit's body at its own size in metres (its hips at hipY·world: the deer's 0.87 m, the fox's 0.35, the hare's 0.29, the
  // badger's 0.21, the otter's 0.13), read by buildAnimal and the inspector. The deer stands on the horse's legs and body
  'Deer':      {coat:0x94613a,saddle:0x6b4526,belly:0xe6d6b8,eye:0x140c08,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:.8,eyePos:[.046,.02,.03],world:1.24,wild:true},
  'Red Fox':   {coat:0xb8571f,saddle:0x8c3d14,belly:0xf2ebdb,eye:0x2a1a08,ruff:.8,ears:1.2,muzzle:1.1,lean:.8,bulk:.9,neck:.1,world:.87,wild:true},
  'Brown Hare':{coat:0x8f6b47,saddle:0x664a2e,belly:0xe6dbc7,eye:0x2a1a08,ruff:.6,ears:1.4,muzzle:.8,lean:.85,bulk:.95,neck:.05,world:.71,wild:true},
  'Badger':    {coat:0x85807a,saddle:0x615e5c,belly:0x1f1c1c,eye:0x0f0a08,ruff:.7,ears:.7,muzzle:.9,bulk:1.2,neck:.2,world:.535,wild:true},
  'Otter':     {coat:0x523824,saddle:0x3d291a,belly:0x9e8566,eye:0x0f0a08,ruff:.6,ears:.6,muzzle:.85,lean:.8,bulk:.9,neck:.05,world:.335,wild:true},
  // Session 1719 — the farms' livestock (L3, OG-023 and OG-035; the kit's plans since Session 844): the cow, the sheep and the goat, on the
  // horse's long legs as the deer is (their hips at the kit's: 1.23, 0.65 and 0.55 m); farm marks a kind buildAnimal builds (as wild does), its kit body keyed farm:<key>
  'Cow':       {coat:0x7a4d2e,saddle:0x5c361f,belly:0xdbd1bd,eye:0x0f0a08,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:1.25,eyePos:[.05,.02,.03],world:1.78,farm:true},
  'Sheep':     {coat:0xdbd1b8,saddle:0xccc2a8,belly:0xc7bda3,eye:0x997f33,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:1.1,eyePos:[.046,.02,.03],world:.935,farm:true},
  'Goat':      {coat:0x998a75,saddle:0x665747,belly:0xd6ccb8,eye:0xbf9933,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:.85,eyePos:[.046,.02,.03],world:.80,farm:true},
  // Session 2148 (L3, OG-046; backlog L3's "oxen on a driver of their own for the ox cart"): the beasts of burden's ox and the same ox under
  // its yoke and bow (the kit's ox and yokedox, Session 867), on the cow's long legs and body, broader. burden marks a kind buildAnimal
  // builds that no spawn rolls (the wild and farm tables read wild and farm only); its kit body keyed burden:<key>. world stands the kit's
  // ox (the cow's plan at 1.15) at its own size: its hips at 1.43 m, the withers about a man's shoulder
  'Ox':        {coat:0x52362a,saddle:0x382318,belly:0x8f755c,eye:0x0f0a08,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:1.35,eyePos:[.05,.02,.03],world:2.047,burden:true},
  'Yoked Ox':  {coat:0x52362a,saddle:0x382318,belly:0x8f755c,eye:0x0f0a08,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:1.35,eyePos:[.05,.02,.03],world:2.047,burden:true},
  // Session 2154 (L3, OG-046): the beasts of burden's donkey and the pack mule (the kit's donkey, the horse at .72, and packmule, its mule under
  // the two packs, Sessions 855 and 867), on the horse's legs as the coach's mule. burden as the ox's: buildAnimal builds them and no spawn
  // rolls them; world is the coach horse's 1.6 times the kit's scale, as the coach's mule's 1.44, so each stands at its own size in metres
  'Donkey':    {coat:0x7f7a75,saddle:0x66615c,belly:0xdbd6cc,eye:0x0a0a0a,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:.95,eyePos:[.052,.02,.03],world:1.152,burden:true},
  'Pack Mule': {coat:0x4d3829,saddle:0x38291c,belly:0x9e8a75,eye:0x140c08,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:.95,eyePos:[.052,.02,.03],world:1.44,burden:true},
  // Session 2155 (L3, OG-046's caravans): the kit's camel (its own plan, Session 855: a hump, a long neck bowed down and up, long legs), on the
  // horse's legs and burden as the donkey's. world is the coach horse's 1.6 times the camel's hips over the horse's in the kit (1.7 to 1.4)
  'Camel':     {coat:0xbd9466,saddle:0x9e754d,belly:0xd6b88f,eye:0x0f0c0a,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:.95,eyePos:[.05,.02,.03],world:1.943,burden:true},
  // Session 2648 (the Caravan's string, *Festivals on the Calendar, III* §3): the camel under two saffron bales on a frame over its hump
  // (the kit's packcamel); burden as the camel's
  'Pack Camel':{coat:0xbd9466,saddle:0x9e754d,belly:0xd6b88f,eye:0x0f0c0a,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:.95,eyePos:[.05,.02,.03],world:1.943,burden:true},
  // Session 2156 (L3, OG-046, the Mark's): the kit's reindeer (the stag at .85, its antlers a sled deer's) on the Elderstag's legs at its
  // 1.66 times .85, and the highland yak (the cow at 1.05, a hump at the withers and a long skirt of hair) on the ox's at the cow's 1.78
  // times 1.05; burden as the ox's
  'Reindeer':  {coat:0x75665a,saddle:0x524538,belly:0xdbd6cc,eye:0x140c08,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:.95,eyePos:[.048,.02,.03],world:1.411,burden:true},
  'Highland Yak':{coat:0x291f1a,saddle:0x1a1412,belly:0x382e26,eye:0x0a0806,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:1.35,eyePos:[.05,.02,.03],world:1.869,burden:true},
  // Session 2164 (L3, OG-046): the kit's giant goat (the goat at 2.1, saddled: a blue blanket under a leather seat) on the goat's legs at its
  // .80 times 2.1; burden as the ox's. A mount: nothing rides it yet, so it stands and walks where a caller puts it
  'Giant Goat':{coat:0x998a75,saddle:0x665747,belly:0xd6ccb8,eye:0xbf9933,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:.85,eyePos:[.046,.02,.03],world:1.68,burden:true},
  // Session 1727 (first numbered 1722) — the Gatelands' own (L3, OG-009; the kit's GATELANDS since Session 846), wild as the common set: the Elderstag on the deer's
  // legs, the Gatefen Boar on the boar's body, the Redspine Fox, the Hollowcat and the Greenward Stoat on the wolf's
  'Elderstag': {coat:0x754a2b,saddle:0x4e3019,belly:0xd8c8a8,eye:0x140c08,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:.9,eyePos:[.048,.02,.03],world:1.66,wild:true},
  // Session 1745: the kit's plan at .79 (was 1.08), so its hips at 0.50 m, not 0.69
  'Gatefen Boar':{coat:0x3d3329,saddle:0x241e18,belly:0x5e5040,eye:0x2a1a0c,boar:true,neck:.35,bulk:1.1,world:1.287,wild:true},
  'Redspine Fox':{coat:0xa84d1a,saddle:0x5c2a10,belly:0xeee4d0,eye:0x2a1a08,ruff:.85,ears:1.2,muzzle:1.1,lean:.8,bulk:.92,neck:.1,world:.9,wild:true},
  'Hollowcat': {coat:0x806b52,saddle:0x4e4030,belly:0xd0c4ac,eye:0x9a8a20,ruff:.6,ears:1.1,muzzle:.6,lean:.85,bulk:.9,neck:.06,world:.81,wild:true},
  'Greenward Stoat':{coat:0x805733,saddle:0x5c3c22,belly:0xece2c8,eye:0x0f0a08,ruff:.5,ears:.6,muzzle:.8,lean:.75,bulk:.85,neck:.05,world:.165,wild:true},
  // Session 1739 — the Mark's own on four legs (L3, OG-031; the kit's MARK since Session 847), wild: the Icehorn, the Ironpine Elk and the
  // Craghorn Ram on the deer's long legs, the Stormlynx, the Glacial Marmot and the Snowleap Hare on the wolf's
  'Icehorn':   {coat:0xdbd6cc,saddle:0xbdb8ad,belly:0xe6e3db,eye:0xbf9933,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:.9,eyePos:[.046,.02,.03],world:1.0,wild:true},
  'Ironpine Elk':{coat:0x4d3826,saddle:0x332417,belly:0x806b52,eye:0x0f0a08,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:1.0,eyePos:[.048,.02,.03],world:2.08,wild:true},
  'Craghorn Ram':{coat:0x857057,saddle:0x66543d,belly:0xd6ccb8,eye:0x997f33,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:1.1,eyePos:[.046,.02,.03],world:.855,wild:true},
  'Stormlynx': {coat:0xa8a399,saddle:0x6b6661,belly:0xe6e0d6,eye:0xbfcc40,ruff:.7,ears:1.3,muzzle:.6,lean:.85,bulk:.95,neck:.06,world:1.0,wild:true},
  'Glacial Marmot':{coat:0x8f7a61,saddle:0x6b5945,belly:0xccb894,eye:0x0f0a08,ruff:.6,ears:.5,muzzle:.7,bulk:1.25,neck:.05,world:.32,wild:true},
  'Snowleap Hare':{coat:0xedede8,saddle:0xd6d6d1,belly:0xfafaf7,eye:0x1f120a,ruff:.6,ears:1.4,muzzle:.8,lean:.85,bulk:.95,neck:.05,world:.66,wild:true},
  // Session 1744 — Aurenne's own on four legs (L3, OG-030; the kit's AURENNE since Session 848), wild: the Duneskimmer and the Terrace Ram on the
  // deer's long legs, the Sunspire Lynx, the Oasis Hare and the Mirage Fox on the wolf's
  'Duneskimmer':{coat:0xcc9e66,saddle:0xa87a47,belly:0xf5eddb,eye:0x0f0a08,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:.75,eyePos:[.046,.02,.03],world:.995,wild:true},
  'Terrace Ram':{coat:0xdbc79e,saddle:0xbda37a,belly:0xf0e6d1,eye:0x997f33,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:1.1,eyePos:[.046,.02,.03],world:.836,wild:true},
  'Sunspire Lynx':{coat:0xa88561,saddle:0x8a6645,belly:0xf0e3cc,eye:0xbfcc40,ruff:.6,ears:1.4,muzzle:.6,lean:.85,bulk:.9,neck:.06,world:1.0,wild:true},
  'Oasis Hare':{coat:0xd1ad80,saddle:0xad8a61,belly:0xf5f0e6,eye:0x1f120a,ruff:.6,ears:1.6,muzzle:.8,lean:.85,bulk:.95,neck:.05,world:.70,wild:true},
  'Mirage Fox':{coat:0xe6c794,saddle:0xcca875,belly:0xfaf5eb,eye:0xd98c1a,ruff:.7,ears:1.5,muzzle:1.0,lean:.8,bulk:.9,neck:.1,world:.53,wild:true},
  // Session 1852 — OG-040's strange beasts on four legs (L3; the kit's STRANGE since Session 853), wild: the Gatelands' Crownstag and the Mark's
  // Frostmane on the deer's long legs, the Gatelands' Lanternfox and Thornrunner on the wolf's, the Mark's Stonejaw (a shell over a badger's legs)
  'Crownstag': {coat:0x5c4029,saddle:0x38261a,belly:0xbda885,eye:0x0f0a08,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:.95,eyePos:[.048,.02,.03],world:2.135,wild:true},
  /* S3078 — the spirit stag (OG-142, Michael's C on #2430; the kit's spiritstag, bodies Session 3051): the Crownstag's body in a pale coat */
  'Spirit Stag': {coat:0xcdd8e0,saddle:0xb3aea0,belly:0xeaf0ff,eye:0x0a0a0d,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:.95,eyePos:[.048,.02,.03],world:2.135,wild:true},
  'Frostmane': {coat:0xd1ccc2,saddle:0x99948c,belly:0xe6e0d6,eye:0x140c0a,horse:true,legK:1.8,legs:{fore:{root:[-.03,.03],a:[-.22,-.04],b:[-.22,.02],c:[-.23,.01]},hind:{root:[-.02,-.02],a:[-.2,.08],b:[-.2,-.1],c:[-.26,.01]}},hipY:.70,bulk:.9,eyePos:[.046,.02,.03],world:1.559,wild:true},
  'Lanternfox':{coat:0x12141c,saddle:0x08080d,belly:0x33384d,eye:0xb3c7eb,ruff:.8,ears:1.2,muzzle:1.1,lean:.8,bulk:.9,neck:.1,world:.918,wild:true},
  'Thornrunner':{coat:0x945c33,saddle:0x3d2414,belly:0xe0d1b3,eye:0x0f0a08,ruff:.7,ears:1.1,muzzle:1.0,lean:.75,bulk:.9,neck:.1,world:1.781,wild:true},
  'Stonejaw':  {coat:0x756b5c,saddle:0x574f45,belly:0xa89980,eye:0x1a120d,ruff:.5,ears:.5,muzzle:.9,bulk:1.25,neck:.15,world:.777,wild:true},
  // the world's dragon (S177): the wolf's legs and gait under a long neck, a long tail, horns and two wings of its own
  'Dragon':    {coat:0x5a2a1a,saddle:0x3a160c,belly:0xa87a48,eye:0xff8020,dragon:true,bulk:1.28,neck:-.15,eyePos:[.05,.04,.104],world:4.5} // S524 — world: the scale every dragon is built at in play, and the inspector shows it so; S546 — 4.5, about twice a man's height (Michael's B on #153, was 2.88)
};
const WOLF_RIGS=new Set();
const WOLF_GEO=new Map();
const WOLF_LOD={q:.5,far:17,near:15,shadowLo:true};
const WOLF_MAT=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0,...SKINNED});
// the legs: [shoulder or hip bone, elbow or stifle, wrist or hock, paw], each joint's offset from the one above
const WOLF_LEGS={
  fore:{root:[-.03,.03],a:[-.15,-.03],b:[-.15,.01],c:[-.07,.02]},
  hind:{root:[-.02,-.02],a:[-.15,.07],b:[-.13,-.09],c:[-.09,.02]}
};
// S262 — a kind may stand on longer legs (k.legK, the horse): its leg segments scaled (or its own table, k.legs, with
// k.hipY), the hips raised to match, and the gait's strides, lifts and bounce scaled by legK (WG_L/WG_LK, set per rig in
// tickCreatures); the wolf's own at 1
function wolfLegs(k){if(k._legs)return k._legs;if(k.legs)return k._legs=k.legs;const K=k.legK||1;if(K===1)return k._legs=WOLF_LEGS;const sc=L=>({root:L.root,a:L.a.map(v=>v*K),b:L.b.map(v=>v*K),c:L.c.map(v=>v*K)});return k._legs={fore:sc(WOLF_LEGS.fore),hind:sc(WOLF_LEGS.hind)};}
const wolfHipY=k=>k.hipY||.40+.37*((k.legK||1)-1);
let WG_L=WOLF_LEGS,WG_LK=1;
// Session 1556 (B5's turning: "the sweep follows the velocity in the body's frame"): null, every paw sweeps straight back under the
// body; else four [x, z] in the body's frame (+z ahead, +x its left), fore L and R then hind L and R, each a hip's way over the ground
// over the pace the phase runs at (1 long for a straight walk ahead)
let WG_U=null;
const wgLegH=L=>-(L.a[0]+L.b[0]+L.c[0]);
// the skeleton alone, the same bones in the same order every time, so one baked geometry skins to any wolf's
function wolfSkeleton(k){
  const bones=[],B={};const bw=k.bulk||1;
  const bone=(name,parent,x,y,z)=>{const b=new THREE.Bone();b.name=name;b.position.set(x,y,z);if(parent)parent.add(b);b.userData.i=bones.length;bones.push(b);B[name]=b;return b;};
  const dr=!!k.dragon; // a dragon's neck and tail are longer, and it has wings (after the legs, so the legs' bones keep their order)
  const hips=bone('hips',null,0,wolfHipY(k),-.2);const hr=!!k.horse; // S262 — a horse's neck is long and carried high
  const spine=bone('spine',hips,0,.03,.34);
  const neck=bone('neck',spine,0,dr?.07:hr?.09:.05,dr?.14:hr?.15:.1);
  const head=bone('head',neck,0,dr?.2:hr?.26:.11,dr?.17:hr?.13:.1);
  bone('jaw',head,0,-.035,dr?.05:.035);
  const t1=bone('tail1',hips,0,.04,dr?-.16:-.11),t2=bone('tail2',t1,0,dr?-.05:-.05,dr?-.26:-.1);bone('tail3',t2,0,dr?-.05:-.06,dr?-.28:-.08);
  const F=wolfLegs(k).fore,H=wolfLegs(k).hind;
  ['L','R'].forEach((K,i)=>{const s=i===0?1:-1;
    const sh=bone('sh'+K,spine,s*.074*bw,F.root[0],F.root[1]);const el=bone('el'+K,sh,0,F.a[0],F.a[1]);const wr=bone('wr'+K,el,0,F.b[0],F.b[1]);bone('pf'+K,wr,0,F.c[0],F.c[1]);
    const th=bone('th'+K,hips,s*.078*bw,H.root[0],H.root[1]);const kn=bone('kn'+K,th,0,H.a[0],H.a[1]);const hk=bone('hk'+K,kn,0,H.b[0],H.b[1]);bone('ph'+K,hk,0,H.c[0],H.c[1]);
  });
  if(dr){bone('wingL',spine,.09,.1,-.02);bone('wingR',spine,-.09,.1,-.02);}
  return {bones,B,hips};
}
function wolfBake(k,q){SK.q=q;try{return wolfBakeQ(k,q);}finally{SK.q=1;}}
function wolfBakeQ(k,q){
  const {bones,B,hips}=wolfSkeleton(k);
  const parts=[];
  // fur:true parts are counter-shaded at the bake
  const part=(geo,col,b,x,y,z,fur)=>{const o=new THREE.Object3D();o.position.set(x||0,y||0,z||0);o.userData.geo=geo;o.userData.col=col;o.userData.fur=fur;b.add(o);parts.push(o);return o;};
  const C=x=>new THREE.Color(x);const coat=C(k.coat),dark=C(0x16100c),bw=k.bulk||1,ln=k.lean||1;
  // a limb from a bone towards its child joint at (dy, dz): radius r0 at the joint, r1 at the far end, a muscle's belly
  // swelling it by `belly` a third of the way down, so a thigh or a forearm is not a tube
  const limbGeo=(L,r0,r1,belly)=>{const p=[];const n=belly?5:2;for(let i=0;i<=3;i++){const a=i/3*Math.PI/2;p.push(SK.v2(Math.max(1e-4,r1*Math.sin(a)),-L-r1*Math.cos(a)));}
    for(let i=n-1;i>=1;i--){const t=i/n;const r=r0+(r1-r0)*t+belly*Math.sin(Math.PI*Math.min(1,t*1.5));p.push(SK.v2(r,-L*t));}
    for(let i=0;i<=3;i++){const a=i/3*Math.PI/2;p.push(SK.v2(Math.max(1e-4,r0*Math.cos(a)),r0*Math.sin(a)));}return new THREE.LatheGeometry(p,SK.seg(8,5));};
  const seg=(b,d,r0,r1,belly,col)=>{const L=Math.hypot(d[0],d[1]);const o=part(limbGeo(L,r0,r1,belly||0),col||coat,b,0,0,0,true);o.rotation.x=Math.atan2(-d[1],-d[0]);return o;};
  // a lathe along +z (the body's axis)
  const zlathe=(pts,n)=>{const g=SK.lathe(pts,n||14);g.rotateX(Math.PI/2);return g;};
  if(k.dragon){ // v80 S177 — the dragon's parts on the wolf's bones and its own wings
    const F=wolfLegs(k).fore,H=wolfLegs(k).hind,bw=k.bulk||1,horn=C(0xe0d0b0),claw=C(0x2a1a14),mem=C(0x7a3a24);
    part(zlathe([[0,-.24],[.08,-.23],[.13,-.16],[.155,-.06],[.16,.04],[.14,.13],[.09,.19],[0,.21]],16),coat,B.spine,0,-.04,0,true).scale.set(.8*bw,1.05*bw,1);
    part(zlathe([[0,-.2],[.08,-.19],[.12,-.11],[.13,0],[.125,.12],[.11,.2],[0,.26]],14),coat,hips,0,0,0,true).scale.set(.84*bw,1.02*bw,1);
    // the neck in two tapering pieces to the head; a spine of horn along neck, back and tail
    seg(B.spine,[.07,.14],.1*bw,.085,.006).position.set(0,.0,.1);seg(B.neck,[.2,.17],.085,.06,.004);
    const spk=(b,x,y,z,h)=>{const o=part(SK.cone(.022,h,5),horn,b,x,y,z);o.rotation.x=-.45;o.scale.set(.5,1,1.3);};
    for(let i=0;i<4;i++)spk(B.neck,0,.05+i*.05,.04+i*.045,.05);for(let i=0;i<5;i++)spk(B.spine,0,.2-(i>3?.02:0),.18-i*.09,.07);for(let i=0;i<3;i++)spk(hips,0,.17-i*.02,.1-i*.11,.065);
    // the head: a long skull and snout, a jaw lined with teeth, brow ridges, swept-back horns, nostrils
    const head=B.head;part(SK.ball(.07,12,9),coat,head,0,.01,-.01,true).scale.set(.95,.85,1.2);
    part(zlathe([[0,0],[.06,0],[.055,.08],[.04,.16],[.028,.21],[0,.215]],12),coat,head,0,-.005,.03,true).scale.set(1,.7,1);
    part(zlathe([[0,0],[.045,0],[.04,.1],[.024,.18],[0,.185]],10),C(k.belly),B.jaw,0,-.01,0,true).scale.set(1,.4,1);
    for(const s2 of [1,-1]){for(let t=0;t<5;t++){const tt=part(SK.cone(.006,.02,4),horn,head,s2*(.036-t*.004),-.028,.07+t*.035);tt.rotation.x=Math.PI;}
      const hr=part(SK.cone(.024,.17,6),horn,head,s2*.045,.06,-.04);hr.rotation.set(-1.1,0,-s2*.35);
      const br=part(SK.ball(.022,7,5),coat,head,s2*.045,.045,.05,true);br.scale.set(1.1,.6,1.6);
      part(SK.ball(.007,5,4),claw,head,s2*.018,.02,.235);
      if(q>=1){part(SK.ball(.013,7,5),C(k.eye),head,s2*.05,.04,.1);part(SK.ball(.006,5,4),dark,head,s2*.054,.04,.11);}}
    // legs: heavy, scaled, three claws a foot
    ['L','R'].forEach(K=>{
      part(SK.ball(.08*bw,10,8),coat,B['sh'+K],0,.02,0,true).scale.set(.6,1.3,1);seg(B['sh'+K],F.a,.07*bw,.05*bw,.014);seg(B['el'+K],F.b,.05,.038,.008);seg(B['wr'+K],F.c,.036,.032,0);
      part(SK.ball(.1*bw,10,8),coat,B['th'+K],0,-.02,.01,true).scale.set(.6,1.2,1.05);seg(B['th'+K],H.a,.085*bw,.055*bw,.018);seg(B['kn'+K],H.b,.05,.036,.008);seg(B['hk'+K],H.c,.036,.032,0);
      for(const pw of [B['pf'+K],B['ph'+K]]){part(SK.ball(.04,8,6),coat,pw,0,-.004,.02,true).scale.set(1.1,.55,1.4);for(let c=-1;c<=1;c++){const cl=part(SK.cone(.01,.04,4),claw,pw,c*.022,-.012,.07);cl.rotation.x=Math.PI/2+.4;}}});
    // the tail: long tapering segments with a spade at the tip
    const tseg=(b,dy,dz,r0,r1,col,fur,k2)=>{const L=Math.hypot(dy,dz)*1.15;const o=part(SK.bumpy(SK.limb(L,r0,r1),.006,21,k2),col,b,0,0,0,fur);o.rotation.x=Math.atan2(-dz,-dy);return o;};
    tseg(B.tail1,-.05,-.16,.075,.065,coat,true,1);tseg(B.tail2,-.05,-.26,.065,.045,coat,true,2);tseg(B.tail3,-.05,-.28,.045,.02,coat,true,3);
    const sp2=part(SK.cone(.05,.12,4),horn,B.tail3,0,-.06,-.3);sp2.rotation.x=-Math.PI/2-.2;sp2.scale.set(1,1,.35);
    // the wings: an arm out from the shoulder, three fingers sweeping back, the membrane between them (both faces)
    for(const [n,s2] of [['wingL',1],['wingR',-1]]){const w=B[n];const arm=[s2*.5,.1,.02],fing=[[s2*.62,-.04,-.22],[s2*.5,-.12,-.4],[s2*.3,-.14,-.46]];
      const rod=(a,b,r0,r1)=>{const d=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),L=d.length();const g2=SK.cyl(r1,r0,L,5);g2.translate(0,L/2,0);const o=part(g2,coat,w,a[0],a[1],a[2]);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o;};
      rod([0,0,0],arm,.035,.025);fing.forEach(f=>rod(arm,f,.018,.008));
      const pts=[[0,0,0],arm,...fing,[s2*.12,-.05,-.3],[0,-.02,-.2]];const pos=[];const tri=(a,b,c)=>{pos.push(...a,...b,...c,...a,...c,...b);};
      tri(pts[0],pts[1],pts[2]);tri(pts[0],pts[2],pts[3]);tri(pts[0],pts[3],pts[4]);tri(pts[0],pts[4],pts[5]);tri(pts[0],pts[5],pts[6]);
      const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));mg.computeVertexNormals();part(mg,mem,w,0,0,0);}
  }else if(k.bear){ // S223 — the Cave Bear: a deep shaggy barrel with a hump over the shoulders, thick pillar legs on broad
    // clawed paws, a round head with a short muzzle and small round ears, the tail a stub
    const F=wolfLegs(k).fore,H=wolfLegs(k).hind,cl=C(0x1e1814);
    part(SK.bumpy(zlathe([[0,-.24],[.09,-.23],[.15,-.16],[.18,-.06],[.182,.04],[.16,.13],[.1,.2],[0,.22]],16),.008,23,1),coat,B.spine,0,-.02,0,true).scale.set(.95*bw,1.1*bw,1);
    part(SK.bumpy(zlathe([[0,-.2],[.09,-.19],[.15,-.11],[.16,0],[.155,.12],[.13,.2],[0,.25]],14),.008,23,2),coat,hips,0,-.01,0,true).scale.set(.95*bw,1.02*bw,1);
    part(SK.bumpy(SK.ball(.12,14,10),.012,19,3),coat,B.spine,0,.1*bw,.05,true).scale.set(.95*bw,.75,1.2);
    seg(B.spine,[.1,.13],.11*bw,.095*bw,.01).position.set(0,-.03,.08);
    part(SK.bumpy(SK.ball(.1*bw,14,10),.014,19,4),coat,B.neck,0,-.01,0,true).scale.set(.9,1,.85);
    const head=B.head;
    part(SK.ball(.085,14,10),coat,head,0,.01,-.01,true).scale.set(1.05,.95,1);
    [-1,1].forEach(s=>part(SK.ball(.045,10,7),coat,head,s*.045,-.012,.015,true).scale.set(.95,.85,1));
    part(zlathe([[0,0],[.05,0],[.046,.05],[.036,.1],[.02,.12],[0,.125]],12),C(k.belly),head,0,-.012,.045,true).scale.set(1,.78,1);
    part(zlathe([[0,0],[.038,0],[.032,.06],[.018,.095],[0,.1]],10),C(k.belly),B.jaw,0,-.01,0,true).scale.set(1,.45,1);
    part(SK.ball(.021,8,6),dark,head,0,-.002,.168).scale.set(1.3,.9,1);
    [-1,1].forEach(s=>{const e=part(SK.ball(.03,8,6),coat,head,s*.06,.075,-.02,true);e.scale.set(1,1,.45);part(SK.ball(.018,6,5),C(0x2a1e16),head,s*.06,.075,-.008).scale.set(1,1,.3);});
    ['L','R'].forEach(K=>{
      part(SK.ball(.08*bw,10,8),coat,B['sh'+K],0,.02,0,true).scale.set(.6,1.3,1);
      seg(B['sh'+K],F.a,.07*bw,.058*bw,.014);seg(B['el'+K],F.b,.056*bw,.05*bw,.006);seg(B['wr'+K],F.c,.05*bw,.046*bw,0);
      part(SK.ball(.1*bw,10,8),coat,B['th'+K],0,-.02,.01,true).scale.set(.6,1.2,1.05);
      seg(B['th'+K],H.a,.08*bw,.06*bw,.016);seg(B['kn'+K],H.b,.058*bw,.05*bw,.006);seg(B['hk'+K],H.c,.05*bw,.046*bw,0);
      for(const pw of [B['pf'+K],B['ph'+K]]){part(SK.ball(.05*bw,9,6),coat,pw,0,-.006,.02,true).scale.set(1.05,.5,1.35);
        for(let c=0;c<4;c++){const t=part(SK.cone(.008,.035,4),cl,pw,(c-1.5)*.02*bw,-.014,.075*bw);t.rotation.x=Math.PI/2+.5;}}});
    part(SK.ball(.035,8,6),coat,B.tail1,0,-.01,-.02,true);
  }else if(k.horse){ // S262 — the coach's horse (Michael's A on Session 230, as shown) on the wolf's bones, its legs 1.8 as long:
    // a deep barrel and haunches, a long neck carried high with a mane, a long head with its muzzle down, slim legs with
    // knobbed knees and hocks to dark hooves, a long hanging tail, a collar and a pad (the harness) in the coach's leather
    const F=wolfLegs(k).fore,H=wolfLegs(k).hind,bw=k.bulk||1,sad=C(k.saddle),hoof=C(0x1e1814),tack=C(0x3a2616),brass=C(0xb08a30);
    part(zlathe([[0,-.27],[.1,-.26],[.16,-.18],[.19,-.07],[.195,.04],[.18,.13],[.12,.2],[0,.23]],16),coat,B.spine,0,-.03,0,true).scale.set(.78*bw,1.02*bw,1);
    part(zlathe([[0,-.22],[.1,-.21],[.16,-.12],[.18,-.01],[.17,.12],[.13,.2],[0,.25]],14),coat,hips,0,0,-.01,true).scale.set(.84*bw,1*bw,1);
    // the neck from the withers up to the poll, deep where it meets the chest; the mane along its crest
    seg(B.spine,[.14,.13],.12*bw,.1*bw,.01).position.set(0,-.01,.1);
    seg(B.neck,[.26,.13],.1*bw,.062,.012);
    for(let i=0;i<8;i++){const t=i/7,o=part(SK.bumpy(SK.ball(.04,8,6),.01,17,i),sad,B.neck,0,.26*t+.05,.13*t-.06);o.scale.set(.5,1.1,1.3);}
    part(SK.bumpy(SK.ball(.035,8,6),.008,17,9),sad,B.head,0,.03,.03).scale.set(.6,1,1.4);
    // the head: a skull, the long face tapering down to the muzzle, nostrils, pricked ears, a bridle
    const head=B.head;part(SK.ball(.068,12,9),coat,head,0,0,0,true).scale.set(.9,.95,1.1);
    // S523 — the face fuller to the muzzle, a deep jowl and a heavier jaw (Michael, the inspector: "Same with the mouth/jaw")
    const face=part(zlathe([[0,0],[.064,0],[.07,.06],[.064,.15],[.06,.22],[.056,.26],[.032,.282],[0,.288]],12),coat,head,0,-.01,.02,true);face.rotation.x=.75;face.scale.set(.86,1,1);
    part(SK.ball(.062,10,8),coat,head,0,-.05,-.005,true).scale.set(.95,.85,1.1);
    for(const s of [1,-1]){part(SK.ball(.012,6,4),dark,head,s*.022,-.2,.19);const e=part(SK.cone(.022,.075,6),coat,head,s*.035,.075,-.02,true);e.rotation.set(-.2,0,-s*.2);e.scale.set(1,1,.55);}
    part(SK.torus(.056,.008,4,12),tack,head,0,-.1,.1).rotation.x=.75;part(SK.torus(.07,.008,4,12),tack,head,0,-.01,.03).rotation.x=Math.PI/2+.4;
    {const jw=part(zlathe([[0,0],[.05,0],[.052,.06],[.045,.12],[.026,.145],[0,.15]],10),coat,B.jaw,0,-.06,.03,true);jw.rotation.x=.8;jw.scale.set(.82,1,1);}
    // the harness: a collar round the neck's base, a pad over the back with its girth
    const col_=part(SK.torus(.12,.035,6,14),tack,B.spine,0,.1,.19);col_.rotation.x=-.9;col_.scale.set(.85,1.15,1);
    part(SK.rbox(.2,.04,.16,.015,1),tack,B.spine,0,.19,-.05);{const gt=part(SK.torus(.17,.012,4,14),tack,B.spine,0,-.02,-.05);gt.rotation.y=Math.PI/2;gt.scale.set(.8,1.1,1);}
    part(SK.ball(.018,6,4),brass,B.spine,0,.14,.29);
    // legs: a muscled forearm and gaskin, knobbed knees and hocks, cannons to a fetlock and a dark hoof. S523 — half as thick
    // again (Michael, the inspector: "Horse legs are far too small/lean. They should be considerably thicker"): a cannon .034
    // (was .022) under a barrel of .19, the joints and hooves to match; a draught horse's feathering at the fetlock
    ['L','R'].forEach((K,i)=>{const s=i===0?1:-1;
      part(SK.ball(.095*bw,10,8),coat,B['sh'+K],-s*.014,.03,0,true).scale.set(.6,1.5,1.05);
      seg(B['sh'+K],F.a,.084*bw,.052,.016);part(SK.ball(.046,8,6),coat,B['el'+K],0,0,0,true).scale.set(.9,1,1.1);
      seg(B['el'+K],F.b,.04,.034,.005);part(SK.ball(.04,8,6),coat,B['wr'+K],0,0,0,true);
      seg(B['wr'+K],F.c,.034,.032,0,sad);part(SK.bumpy(SK.ball(.046,8,6),.008,17,i),sad,B['pf'+K],0,.035,.004).scale.set(1,.8,1);part(SK.cyl(.04,.05,.055,10),hoof,B['pf'+K],0,-.004,.01);
      part(SK.ball(.115*bw,11,8),coat,B['th'+K],-s*.016,-.01,.01,true).scale.set(.6,1.25,1.12);
      seg(B['th'+K],H.a,.096*bw,.056,.018);part(SK.ball(.048,8,6),coat,B['kn'+K],0,0,0,true);
      seg(B['kn'+K],H.b,.044,.034,.006);part(SK.ball(.04,8,6),coat,B['hk'+K],0,0,-.01,true).scale.set(.9,1.1,1.3);
      seg(B['hk'+K],H.c,.034,.032,0,sad);part(SK.bumpy(SK.ball(.046,8,6),.008,17,i+2),sad,B['ph'+K],0,.035,.004).scale.set(1,.8,1);part(SK.cyl(.04,.05,.055,10),hoof,B['ph'+K],0,-.004,.01);});
    // the tail: a dock, then long hair hanging to the hocks
    const tl=(b,dy,dz,r0,r1,kk)=>{const L=Math.hypot(dy,dz);const o=part(SK.bumpy(SK.limb(L,r0,r1),.01,21,kk),sad,b,0,0,0);o.rotation.x=Math.atan2(-dz,-dy);o.scale.set(.8,1,.9);return o;};
    tl(B.tail1,-.06,-.08,.03,.04,1);tl(B.tail2,-.14,-.04,.045,.05,2);tl(B.tail3,-.2,-.02,.05,.03,3);
  }else if(k.boar){ // v80 S170 — the boar on the wolf's bones: a deep barrel that hides the upper legs, the head carried low, tusks, a bristled ridge, hooves
    const F=wolfLegs(k).fore,H=wolfLegs(k).hind,bw=k.bulk||1;
    part(zlathe([[0,-.24],[.08,-.23],[.14,-.16],[.17,-.06],[.172,.04],[.15,.13],[.09,.19],[0,.21]],16),coat,B.spine,0,-.025,0,true).scale.set(.84*bw,1.08*bw,1);
    part(zlathe([[0,-.2],[.09,-.19],[.14,-.11],[.152,0],[.15,.12],[.13,.2],[0,.26]],14),coat,hips,0,-.01,0,true).scale.set(.92*bw,1.05*bw,1);
    seg(B.spine,[.1,.13],.12*bw,.1*bw,.01).position.set(0,-.04,.08);
    // the bristled ridge down the neck and back
    for(let i=0;i<9;i++){const b=i<5?B.spine:hips,z=i<5?.2-i*.07:.14-(i-5)*.09;const o=part(SK.bumpy(SK.cone(.024,.055-Math.abs(i-3)*.004,6),.004,17,i),C(k.saddle),b,0,.18-(i>6?.02:0),z);o.rotation.x=-.6;o.scale.set(.6,1,1.4);}
    // the head: a heavy wedge to a flat disc snout, tusks curving up from the jaw, small eyes set high, small pricked ears
    const head=B.head;
    part(SK.ball(.085,14,10),coat,head,0,-.01,-.01,true).scale.set(.95,1,1.15);
    part(zlathe([[0,0],[.075,0],[.065,.08],[.05,.15],[.044,.19],[0,.195]],12),coat,head,0,-.03,.04,true).scale.set(1,.85,1);
    part(SK.cyl(.046,.046,.02,12),C(0x7a5a52),head,0,-.03,.235).rotation.x=Math.PI/2;
    for(const s of [1,-1]){part(SK.ball(.009,6,4),C(0x2a1a18),head,s*.017,-.028,.246);
      const t=part(SK.cone(.013,.075,6),C(0xe8e0c8),head,s*.045,-.06,.16);t.rotation.set(-.5,0,-s*.35);
      if(q>=1){part(SK.ball(.011,7,5),C(k.eye),head,s*.052,.035,.06);part(SK.ball(.005,5,4),dark,head,s*.055,.035,.066);}
      const e=part(SK.cone(.028,.07,5),coat,head,s*.05,.08,-.03,true);e.rotation.set(-.4,0,-s*.5);e.scale.set(1,1,.45);}
    part(zlathe([[0,0],[.05,0],[.045,.1],[.03,.15],[0,.155]],10),coat,B.jaw,0,-.02,0,true).scale.set(1,.4,1);
    // legs: short and sturdy below the barrel, dark hooves
    ['L','R'].forEach(K=>{
      seg(B['sh'+K],F.a,.055*bw,.04*bw,.012);seg(B['el'+K],F.b,.036,.028,.006);part(SK.ball(.028,7,5),coat,B['wr'+K],0,0,0,true);
      seg(B['wr'+K],F.c,.026,.024,0,C(0x2a2018));part(SK.cyl(.026,.03,.035,8),C(0x1e1612),B['pf'+K],0,.0,.01);
      seg(B['th'+K],H.a,.07*bw,.045*bw,.016);seg(B['kn'+K],H.b,.038,.028,.006);part(SK.ball(.028,7,5),coat,B['hk'+K],0,0,0,true);
      seg(B['hk'+K],H.c,.026,.024,0,C(0x2a2018));part(SK.cyl(.026,.03,.035,8),C(0x1e1612),B['ph'+K],0,.0,.01);});
    // a thin tail with a dark tuft
    const tl=part(SK.limb(.13,.014,.01),coat,B.tail1,0,0,0,true);tl.rotation.x=Math.atan2(.1,.05);part(SK.bumpy(SK.ball(.025,7,5),.008,19,2),C(k.saddle),B.tail2,0,-.02,-.02);
  }else{
  // the body: a deep chest on the spine (narrower than the prototype's, which was heavy from the front), a tucked waist and haunches on the hips
  part(zlathe([[0,-.22],[.07,-.21],[.12,-.15],[.145,-.05],[.15,.03],[.13,.11],[.08,.16],[0,.18]],16),coat,B.spine,0,-.04,0,true).scale.set(.76*bw*ln,1.16*bw,1);
  part(zlathe([[0,-.15],[.08,-.14],[.11,-.07],[.108,.02],[.092,.12],[.085,.2],[0,.24]],14),coat,hips,0,.005,0,true).scale.set(.8*bw*ln,1*bw,1);
  // the neck and its ruff
  seg(B.spine,[.14,.13],.088*bw,.074*bw,.006).position.set(0,-.02,.06);
  if(k.ruff>0)part(SK.bumpy(SK.ball(.1*k.ruff*bw,16,11),.018,19,3),coat,B.neck,0,-.01,0,true).scale.set(.84*ln,1.05,.85);
  // the head (S632, Michael's A on #187): a longer, lower skull; a brow ridge frowning over small slanted eyes with no round
  // pupil (the round ones read googly); a deep muzzle with a nasal bridge into the forehead, the jaw tucked under it, a dark
  // lip line and the four canines showing; small ears laid back. Then raised hackles along the back, fewer and lower on a lean kind
  const head=B.head,M=k.muzzle*1.2;
  part(SK.ball(.07,14,10),coat,head,0,.004,-.012,true).scale.set(.9,.76,1.22);
  [-1,1].forEach(s=>part(SK.ball(.042,10,7),coat,head,s*.04,-.014,.012,true).scale.set(.85,.85,1.25));
  [-1,1].forEach(s=>{const br=part(SK.ball(.024,9,6),coat,head,s*.028,.036,.044,true);br.scale.set(1.5,.5,1.15);br.rotation.z=s*.38;});
  part(zlathe([[0,0],[.054,0],[.05,.06],[.04,.115],[.026,.15],[0,.16]].map(p=>[p[0],p[1]*M]),12),coat,head,0,-.008,.03,true).scale.set(.95,.92,1);
  part(SK.ball(.042,10,7),coat,head,0,.026,.07,true).scale.set(.85,.62,2.1);
  part(zlathe([[0,0],[.04,0],[.034,.08],[.02,.13],[0,.135]].map(p=>[p[0],p[1]*M]),10),coat,B.jaw,0,.002,0,true).scale.set(.9,.62,1);
  part(SK.ball(.02,8,6),dark,head,0,.006,.03+.155*M).scale.set(1.3,.85,1);
  [-1,1].forEach(s=>{const lp=part(SK.ball(.02,8,5),dark,head,s*.03,-.03,.03+.085*M);lp.scale.set(.25,.22,3.2);lp.rotation.y=-s*.12;
    const ct=part(SK.cone(.0065,.03,5),C(0xece4d0),head,s*.019,-.038,.03+.13*M);ct.rotation.x=Math.PI;
    part(SK.cone(.006,.024,5),C(0xece4d0),B.jaw,s*.015,.004,.11*M);});
  [-1,1].forEach(s=>{
    if(q>=1){const ey=part(SK.ball(.0095,8,6),C(k.eye),head,s*.034,.024,.058);ey.scale.set(1.5,.55,.6);ey.rotation.z=s*.35;}
    const e=part(SK.cone(.03,.07*k.ears,6),coat,head,s*.046,.07,-.04,true);e.rotation.set(-.55,0,-s*.36);e.scale.set(1,1,.5);
    const ei=part(SK.cone(.019,.05*k.ears,5),C(0x3a2a24),head,s*.046,.065,-.033);ei.rotation.set(-.55,0,-s*.36);ei.scale.set(1,1,.3);
  });
  for(let i=0;i<8;i++){if(ln<1&&i%2)continue;const onSp=i<5,b=onSp?B.spine:hips,z=onSp?.17-i*.065:.12-(i-5)*.08;const h=(.07-Math.abs(i-2)*.007)*(ln<1?.6:1);
    const o=part(SK.bumpy(SK.cone(.03,h,6),.004,17,i),C(k.saddle),b,0,onSp?.13:.12,z);o.rotation.x=-1.0;o.scale.set(.75,.75,1.3);}
  // legs: a shoulder blade and a haunch worked into the body, muscled upper segments, slim cannons, knobbed joints
  const F=wolfLegs(k).fore,H=wolfLegs(k).hind;
  ['L','R'].forEach((K,i)=>{const s=i===0?1:-1;
    const sh=B['sh'+K],el=B['el'+K],wr=B['wr'+K],pf=B['pf'+K],th=B['th'+K],kn=B['kn'+K],hk=B['hk'+K],ph=B['ph'+K];
    part(SK.ball(.066*bw,10,8),coat,sh,-s*.01,.02,0,true).scale.set(.5,1.4,.95);
    seg(sh,F.a,.05*bw,.032*bw,.012*bw);part(SK.ball(.03,7,5),coat,el,0,0,-.006,true).scale.set(.9,1,1.15);
    seg(el,F.b,.039,.027,.006);part(SK.ball(.024,7,5),coat,wr,0,0,.004,true).scale.set(.95,1.1,1.05);
    seg(wr,F.c,.027,.025,0);part(SK.ball(.03,9,6),coat,pf,0,-.005,.018,true).scale.set(1,.6,1.45);
    part(SK.ball(.084*bw,11,8),coat,th,-s*.014,-.02,.01,true).scale.set(.55,1.15,1.05);
    seg(th,H.a,.064*bw,.034*bw,.016*bw);part(SK.ball(.033,7,5),coat,kn,0,0,.004,true).scale.set(.9,1,1.1);
    seg(kn,H.b,.042,.027,.007);part(SK.ball(.024,7,5),coat,hk,0,.004,-.012,true).scale.set(.9,1.1,1.25);
    seg(hk,H.c,.026,.023,0);part(SK.ball(.029,9,6),coat,ph,0,-.004,.016,true).scale.set(1,.6,1.4);
  });
  // the tail: a brush of bumped lobes, darker at the tip, each running down and back along its bone to the next joint
  const tseg=(b,dy,dz,r0,r1,col,fur,k2)=>{const L=Math.hypot(dy,dz)*1.25;const o=part(SK.bumpy(SK.limb(L,r0,r1),.009,21,k2),col,b,0,0,0,fur);o.rotation.x=Math.atan2(-dz,-dy);o.scale.set(.85,1,.95);return o;};
  tseg(B.tail1,-.05,-.1,.035,.058,coat,true,1);tseg(B.tail2,-.06,-.08,.06,.066,coat,true,2);tseg(B.tail3,-.06,-.07,.066,.026,C(k.saddle),false,4);
  // the Ash Hound's embers: glowing seams along the back
  if(k.embers)for(let i=0;i<5;i++)part(SK.ball(.012,6,4),C(0xff6a20),i<3?B.spine:hips,0,.1-(i<3?i*.005:0),i<3?.08-i*.08:.12-(i-3)*.12).scale.set(1,.5,2.2);
  }
  // bake: every part into one geometry, each vertex bound to its bone, the fur shaded by its normal
  const pos=[],nor=[],col=[],idx=[],si=[],sw=[],PR=[];const m=new THREE.Matrix4(),nm=new THREE.Matrix3(),v=new THREE.Vector3(),n=new THREE.Vector3();let base=0;
  const sad=C(k.saddle),bel=C(k.belly),tmp=new THREE.Color();
  hips.updateMatrixWorld(true);
  for(const o of parts){o.updateMatrix();m.multiplyMatrices(o.parent.matrixWorld,o.matrix);nm.getNormalMatrix(m);const geo=o.userData.geo,c=o.userData.col,bi=o.parent.userData.i;const pa=geo.attributes.position,na=geo.attributes.normal;
    for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(m);pos.push(v.x,v.y,v.z);n.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();nor.push(n.x,n.y,n.z);
      tmp.copy(c);if(o.userData.fur){const up=n.y;if(up>0)tmp.lerp(sad,Math.min(1,up*1.25)*(v.y>.3?.85:.35));else tmp.lerp(bel,Math.min(1,-up*1.4)*.8);if(v.y<.1)tmp.lerp(bel,.12*(1-v.y/.1));}
      col.push(tmp.r,tmp.g,tmp.b);si.push(bi,0,0,0);sw.push(1,0,0,0);}
    if(geo.index){const ia=geo.index;for(let i=0;i<ia.count;i++)idx.push(ia.getX(i)+base);}else for(let i=0;i<pa.count;i++)idx.push(i+base);
    PR.push([base,pa.count]);base+=pa.count;geo.dispose();}
  personAO(pos,nor,col,PR); // S270 — the creatures' creases shaded as the people's (Michael's A on Session 243: the people, then the creatures)
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));geo.setIndex(idx);
  geo.computeBoundingSphere();geo.boundingSphere.radius+=.15; // room for a stride or a lunge
  return {geo,tris:idx.length/3};
}
function wolfGeo(name,q){const key=name+'|'+q;let r=WOLF_GEO.get(key);if(!r){r=wolfBake(WOLF_KINDS[name],q);WOLF_GEO.set(key,r);}return r;}
// one wolf: its own skeleton on its kind's shared geometry; the eyes also shine at night (one small unlit mesh on the head)
function buildWolf(name,scale){
  const k=WOLF_KINDS[name];const hi=wolfGeo(name,1),lo=wolfGeo(name,WOLF_LOD.q);
  const {bones,B,hips}=wolfSkeleton(k);
  const mat=WOLF_MAT.clone(); // its own, so a wind-up's red flash and the corpse's darkening touch this wolf alone
  const mesh=new THREE.SkinnedMesh(hi.geo,mat);mesh.add(hips);mesh.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(bones));
  mesh.castShadow=true;mesh.receiveShadow=false;
  // bone matrices local to the mesh, as buildPerson's (world coordinates here are too large for the float32 cancel)
  mesh.bindMode='detached';mesh.bindMatrix.identity();mesh.bindMatrixInverse.identity();
  {const sk=mesh.skeleton,mats=bones.map(()=>new THREE.Matrix4()),off=new THREE.Matrix4();
    sk.update=function(){for(let i=0;i<bones.length;i++){const b=bones[i];b.updateMatrix();const p=b.parent&&b.parent.isBone?mats[b.parent.userData.i]:null;
      if(p)mats[i].multiplyMatrices(p,b.matrix);else mats[i].copy(b.matrix);off.multiplyMatrices(mats[i],this.boneInverses[i]);off.toArray(this.boneMatrices,i*16);}
      if(this.boneTexture)this.boneTexture.needsUpdate=true;};}
  if(!k.boar){const g1=new THREE.SphereGeometry(.011,6,4),a=g1.attributes.position.array,ix=g1.index.array,n=a.length/3;const P=new Float32Array(a.length*2),I=[];const ep=k.eyePos||[.038,.03,.056];
    for(let s=0;s<2;s++){for(let i=0;i<n;i++){P[(s*n+i)*3]=a[i*3]+(s?ep[0]:-ep[0]);P[(s*n+i)*3+1]=a[i*3+1]+ep[1];P[(s*n+i)*3+2]=a[i*3+2]+ep[2]+.004;}for(let i=0;i<ix.length;i++)I.push(ix[i]+s*n);}
    g1.dispose();const eg=new THREE.BufferGeometry();eg.setAttribute('position',new THREE.BufferAttribute(P,3));eg.setIndex(I);
    const eyes=new THREE.Mesh(eg,new THREE.MeshBasicMaterial({color:k.eye}));B.head.add(eyes);}
  const root=new THREE.Group();root.add(mesh);root.scale.setScalar(scale||1);
  const rig={root,mesh,B,k,name,geoHi:hi.geo,geoLo:lo.geo,tris:hi.tris,trisLo:lo.tris,lod:0,w:{stand:1,trot:0,gallop:0},phase:Math.random(),v:0,gallop:false,lx:null,lz:null,t0:Math.random()*20,e:null,deadPosed:false};
  root.userData.rig=rig;WOLF_RIGS.add(rig);
  return rig;
}
// Session 1704: one of the common animals (WOLF_KINDS' wild) at its own size, its kit body keyed by `key` (the spawner's id: a chunk's
// `cx,cz` and its index, so a chunk rolls the same deer each time it loads). Its group is the caller's to place and add to the scene; a
// rig moved by its group walks and gallops by the ground it covers, as the coach's horses do
// Session 1706: a deer is a hind one time in two by its key (its kit body the deer's without antlers, HC_KINDS' Hind), and a tenth smaller
function animalHash(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
// Session 1721: an island (one of the kit's ISLES: 'gatelands', 'mark', 'aurenne'; the spawner's nationAt(x, z)) gives the kit's body that
// island's coat (HC.COATS, Sessions 865 and 866: the Mark's colder and greyer, Aurenne's sandier); the same bones and flesh, the same key
function buildAnimal(name,key,island){const rig=buildAnimal0(name,key);if(rig&&ANIMAL_ISLES.includes(island))rig.hcIsland=island;return rig;}
const ANIMAL_ISLES=['gatelands','mark','aurenne'];
function buildAnimal0(name,key){if(BIRD[name])return buildBird(name,key);if(SWIMMER[name])return buildSwimmer(name,key);const k=WOLF_KINDS[name];if(!k||!(k.wild||k.farm||k.burden))return null;const hind=name==='Deer'&&key!=null&&(animalHash(String(key))&1)===1;
  const rig=buildWolf(name,k.world*(hind?.9:1));if(key!=null)rig.hcKey=(k.farm?'farm:':k.burden?'burden:':'wild:')+key;if(hind)rig.hcKind='Hind';return rig;}
// Session 1710: the raven and the crow (L3, for #984's A; the systems builder's note on S1707: "the raven and crow need a bird driver
// before they can spawn"). A bird has no four legs for the wolf's driver, so it has none: `buildAnimal('Raven'|'Crow', key)` gives a
// rig whose root holds a plain stand-in (a body, a head, a beak, a tail and two legs, one mesh, the far level and the old look's) and,
// near, the kit's own bird (HC_KINDS' Raven and Crow, fitted to the stand-in's length as the gulls are). The caller places the group
// and adds the root to it as a deer's; set `rig.e` to the foe (buildZoneEnemy does), and hcTick finds it among the world's foes.
// Its gait is read from its group, never from a rule: off the ground by more than BIRD.air it soars (the systems builder lifts it to
// fly), else by the ground its group covers a second, standing, walking or hopping, the phase advanced by the ground covered over the
// kit's own stride (the feet stay put). Killed, it is left as the kill laid it. A raven is 0.58 m from beak to tail, a crow 0.45
const BIRD={Raven:{len:.58,col:0x141416,hop:.9},Crow:{len:.45,col:0x19191c,hop:.7},air:.3,walk:.05,beat:1.7};
// Session 1719: the farms' hen (L3 livestock, OG-023 and OG-035; the kit's plan since Session 844) on the same path, keyed farm:<key>. She
// does not fly: lifted, she keeps her ground gaits, and fast she runs at the kit's trot (run), not a hop. 0.40 m from beak to tail
BIRD.Hen={len:.4,col:0x99602e,hop:.8,run:'trot',farm:true};
// Session 1723: the Gatelands' three (L3, OG-009; the kit's GATELANDS), wild. What a bird does fast and aloft is read from its plan's gaits
// (hcBirdPose): it hops if it has a hop, else trots, else walks; it soars only if it has a soar. So the Crag Hawk walks and soars, the Great
// Heron walks (lifted, it keeps walking), the Capercaillie trots as the hen does. Beak to tail 0.95, 0.55 and 0.85 m (the cock)
BIRD['Great Heron']={len:.95,col:0x9ea3a8,hop:1.2};BIRD['Crag Hawk']={len:.55,col:0x704f33,hop:.9};BIRD.Capercaillie={len:.85,col:0x1f2124,hop:1};
// Session 1740: the Mark's three (L3, OG-031; the kit's MARK), wild. The Skyraven is the kit's raven at full size (the common raven is it at
// .9), so it hops and soars; the Stormshrike, the hawk's plan in white, walks and soars; the Tundra Grouse, the hen's, trots and never soars
BIRD.Skyraven={len:.64,col:0x14141a,hop:1};BIRD.Stormshrike={len:.47,col:0xe0e0e2,hop:.9};BIRD['Tundra Grouse']={len:.40,col:0xd8d4cc,hop:.9};
// Session 1746: Aurenne's four (L3, OG-030; the kit's AURENNE), wild. The Scarlet Ibis is the heron's plan at .72 and the Cypress Stalker
// at 1.05, so both walk and never soar; the Sunbeak Vulture is the Crag Hawk's at 1.4, walking and soaring; the Cliffswift is the Skyraven's
// at .42 with only a soar and a stand (a swift does not walk), so on the ground it stands however its group moves
BIRD['Scarlet Ibis']={len:.68,col:0xe6331f,hop:1};BIRD['Cypress Stalker']={len:1.0,col:0x6b4d94,hop:1.2};BIRD['Sunbeak Vulture']={len:.77,col:0x523d2e,hop:1};BIRD.Cliffswift={len:.27,col:0x333033,hop:.6};
// Session 1756: Aurenne's Glasswing Moth (L3, OG-030: oases and ruins, crystal wings, a night ingredient; the kit's glasswingmoth, Session
// 864), wild, on the same path: it walks on its six legs and soars, its four glass wings beating on the soar's flap. A moth's wings beat far
// faster than a bird's, so its soar runs on its own clock (beat, cycles a second; the kit flaps twice a cycle). 0.07 m from its feelers' tips
// to its wings' trailing edge, the length the fit reads
BIRD['Glasswing Moth']={len:.07,col:0xd9d1b8,hop:.15,beat:6};
// Session 1892: four of OG-040's strange beasts on the same path (L3; the kit's STRANGE, Session 853), wild, at the kit's own size, as Session
// 1852 put the five on four legs. The Glasswing (the Mark's cliffs: a glider with a long tail and glass wings, 3.4 m across) walks and soars;
// the Stormplume (the Mark: a flightless bird 2.6 m to its crown) and the Redcrest (Aurenne's scrub: a feathered raptor that hunts in packs,
// short clawed arms, a fanned tail) walk and run at the kit's trot, never soaring; the Sunfan (Aurenne's plains: the heron's plan at 1.15 with a
// raised fan of 15 gold feathers) walks. Beak to tail 2.40, 2.56, 2.69 and 1.07 m, as the kit has them
BIRD.Glasswing={len:2.4,col:0xb3bdc7,hop:1};BIRD.Stormplume={len:2.56,col:0x57616f,hop:1.5};BIRD.Redcrest={len:2.69,col:0x804524,hop:1.4};BIRD.Sunfan={len:1.07,col:0xdbb870,hop:1.2};
// Session 2118: the dusk eagle of a failing Gaoth gate (#1424 C; the systems builder's flier, duskEagleBody in 68-dungeon-misc.js) on the
// same path, the kit's duskeagle (the Crag Hawk at 2.6, ragged primaries): 1.43 m beak to tail. It is no wild animal (nothing spawns it in
// the world); its gait is read from its flight (e.flier.mode, BIRD_DIVE): it soars as it circles and climbs, beats faster as it hangs for
// its tell, stoops on the dive (the kit's stoop: the wings half closed, the neck out) and strikes at its foot (wings up, feet forward)
BIRD['Dusk Eagle']={len:1.43,col:0x3b3f4c,hop:1};
// Session 3048 (the systems builder, for the bodies builder's owed step of S3032): the tawny owl on the same path, the kit's owl (S3032,
// S3042, S3047) at its own size; it hops and soars. Placed by the night wood's wild table (WILD_ISLE, 88-world-ticks.js)
BIRD['Tawny Owl']={len:.35,col:0x7a5a3a,hop:.8};
// Session 3091: the greylag goose (L12 animals by the hour, OG-142's geese; the kit's goose, S3036) on the same path, at its own size,
// wild: 0.95 m beak to tail, its neck up in an S standing and stretched out ahead aloft (the kit's neckFly). Its plan walks, stands and
// soars, so fast it walks and lifted it flies. Nothing places it yet: a goose on a lough or a farm's pond is the spawn's (the systems builder's)
BIRD['Greylag Goose']={len:.95,col:0x8a8478,hop:1.2};
// Session 3125: a grazing bird crops the grass (the `gaggle` jump's question: "geese grazing together"). The wild tick's `graze` (42-zone-
// enemies.js) is a stand, and the kit's stand carries a goose's neck up in its S, so the gaggle at noon stood five sentries, heads up, for
// as long as it grazed. Now, standing in `graze`, it feeds in bouts: the neck bowed forward and down (BIRD_GRAZE.neck, radians a bone from
// the base, the head turned back by `head` so the bill meets the grass), quick nips at `rate` a second while it is down, and between bouts
// the head up to look about, `down` and `up` seconds (a range each, cosmetic, so Math.random). Eased in and out by `tau`; never through the
// ground (the head held `min` over the terrain under it, the bend scaled back on a rising slope; on a falling one the body tips forward
// over its legs, up to `reach`, to the grass below the feet). Startled, walking or aloft it is the
// kit's pose as before. 0 bones, 0 triangles, 0 draws
const BIRD_GRAZE={'Greylag Goose':{neck:[1.5,.7,.3],head:-.6,peck:.16,rate:2.4,down:[2.5,7],up:[1,3.5],tau:.3,min:.06,reach:.35}};
// Session 3133: the farm's hen (owed by S3125, S3129 and S3130). A hen does not crop; she pecks. Her line has `hover`: while she is down
// the bend's share sits at `hover` with the head a hand over the ground, and each peck (`rate` a second, a sharp pulse, the pulse's
// power `sharp`) carries the share to 1, the beak to the ground, and back. Her neck is short (two bones rising at 75°), so most of the
// reach is the body tipped forward over her legs (`tip`, radians on the spine's root, shared as the neck's), as a hen leans to feed.
// The falling ground's lean (`reach`) is off for her: on top of `tip` it pitched her 40° at a peck and hid her head under the breast; and
// the neck's further bone is bent little (0.3), since more folds the head back into the breast's fur. The head's lowest vertex comes to 4 cm
BIRD_GRAZE.Hen={neck:[.9,.3],head:-.6,peck:0,rate:2.2,sharp:6,hover:.55,tip:.55,down:[2,5],up:[1,3],tau:.18,min:.03,reach:0};
const _GZV=new THREE.Vector3(),_GZP=new THREE.Vector3();
function hcBirdGraze(rig,e,gait,now,dt){const Z=BIRD_GRAZE[rig.name];if(!Z)return;const H=rig.hc,C=H&&H.C;if(!C)return;
  const nk=C.B.chains.neck,hd=C.byName.head;if(!nk||!hd)return;const W=e._w;
  const on=gait==='stand'&&!!W&&W.mode==='graze'&&!e.perch&&!e.dead;
  if(rig.gzT==null){rig.gzT=Math.random()*Z.up[1];rig.gzDown=false;rig.gzW=0;rig.gzO=Math.random()*6;}
  rig.gzT-=dt;if(rig.gzT<=0){rig.gzDown=!rig.gzDown;const R=rig.gzDown?Z.down:Z.up;rig.gzT=R[0]+Math.random()*(R[1]-R[0]);}
  rig.gzW+=((on&&rig.gzDown?1:0)-rig.gzW)*Math.min(1,dt/Z.tau);const w=rig.gzW;rig.grazing=w;if(w<.002)return;
  const pk=Z.peck*Math.max(0,Math.sin(Math.PI*2*Z.rate*now+rig.gzO))**2,last=nk.length-1,sp=C.byName[C.B.spineNames[0]];
  const bend=f=>{for(let k=0;k<nk.length;k++)C.byName[nk[k]].rotation.x+=f*((Z.neck[k]||0)+(k===last?pk:0));hd.rotation.x+=f*Z.head;
    if(Z.tip){sp.rotation.x+=f*Z.tip;sp.updateMatrixWorld(true);}else C.byName[nk[0]].updateMatrixWorld(true);};
  const ter=(x,z)=>typeof activeTerrainH==='function'?activeTerrainH(x,z):-1e9;
  const clear=()=>{hd.getWorldPosition(_GZV);return _GZV.y-ter(_GZV.x,_GZV.z)-Z.min;}; /* the head's height over the ground under it, past `min` */
  /* the largest share of a move (0 to `hi`) that keeps the head clear: the head's height is not linear in it, so five halvings */
  const fit=(move,hi)=>{move(hi);if(clear()>=0)return;let lo=0,at=hi;for(let i=0;i<5;i++){const m=(lo+hi)/2;move(m-at);at=m;if(clear()>=0)lo=m;else hi=m;}move(lo-at);};
  /* a pecker (hover) holds the share low and strikes on each pulse; a cropper holds it whole */
  const hv=Z.hover!=null?Z.hover+(1-Z.hover)*Math.abs(Math.sin(Math.PI*Z.rate*now+rig.gzO))**(Z.sharp||2):1;
  fit(bend,w*hv);if(hv<.97)return;
  /* on falling ground the grass is under the feet's level: the body tips forward over its legs (up to `reach`), by the head's lever off the
     spine's root; bowing the neck on would only swing the head back under the breast */
  const gap=clear()-.02;
  if(gap>0){const P=sp.getWorldPosition(_GZP),lev=Math.max(.15,Math.hypot(_GZV.x-P.x,_GZV.z-P.z));fit(f=>{sp.rotation.x+=f;sp.updateMatrixWorld(true);},w*Math.min(Z.reach,gap/lev));}}
const BIRD_DIVE={circle:'soar',climb:'soar',tell:'soar',dive:'stoop',low:'strike',tellBeat:1.8};
function birdStandIn(len,col){const k=len/.535,parts=[],M=new THREE.Matrix4(),put=(geo,x,y,z,sx,sy,sz,rx)=>{M.makeRotationX(rx||0);
    const g=geo.index?geo.toNonIndexed():geo;g.applyMatrix4(new THREE.Matrix4().makeScale(sx,sy,sz).premultiply(M).premultiply(new THREE.Matrix4().makeTranslation(x*k,y*k,z*k)));parts.push(g);};
  put(new THREE.SphereGeometry(1,10,7),0,.17,0,.08*k,.075*k,.17*k);put(new THREE.SphereGeometry(.055*k,8,6),0,.25,.15,1,1,1);
  put(new THREE.ConeGeometry(.02*k,.07*k,6),0,.245,.22,1,1,1,Math.PI/2);put(new THREE.BoxGeometry(.08*k,.015*k,.16*k),0,.15,-.2,1,1,1,-.25);
  for(const sx of [-1,1])put(new THREE.CylinderGeometry(.006*k,.006*k,.1*k,5),sx*.03,.05,0,1,1,1);
  let n=0;for(const g of parts)n+=g.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3);let o=0;
  for(const g of parts){P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);o+=g.attributes.position.count;g.dispose();}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P,3));geo.setAttribute('normal',new THREE.BufferAttribute(N,3));geo.computeBoundingSphere();
  const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:col}));m.castShadow=true;m.name='bird';return m;}
function buildBird(name,key){const B=BIRD[name];if(!B)return null;const root=new THREE.Group();root.name='kitroot';const mesh=birdStandIn(B.len,B.col);root.add(mesh);
  const rig={name,bird:true,fish:true,crawl:true,gait:'stand',k:{bird:true},root,mesh,e:null,hcKey:(B.farm?'farm:':'wild:')+(key!=null?key:name),reach:1,ph:0,t:0,lx:null,lz:null,v:0,tris:mesh.geometry.attributes.position.count/3};
  root.userData.rig=rig;return rig;}
// the bird's pose, near: the gait by where its group is, the phase by the ground it covers (or by the clock aloft and standing)
// Session 1915: the birds that fight with their feet (the Stormplume and the Redcrest, which answer back, #1050 A) kick: the kit's kick
// (HC.KICK, C.kick) chambered by the strike's wind-up (e._wind, 0 to 1, or a dungeon's e.atkAnim) and struck through the lunge (e._lunge,
// 0.3 s counting down): the foot out and back in a half sine. The side alternates strike by strike. Any other bird is posed as before
const KICKERS={Stormplume:1,Redcrest:1};
function hcBirdKick(rig,e){if(!KICKERS[rig.name]||!e)return null;const w=Math.max(0,Math.min(1,e._wind||0));
  const s=e._lunge!=null&&e._lunge>0?1-e._lunge/.3:e.atkAnim>0?1-Math.min(1,e.atkAnim/.35):-1;
  if(s>=0&&!rig.kickOn){rig.kickOn=true;rig.kickSide=-(rig.kickSide||-1);}if(s<0)rig.kickOn=false;
  const b=s>=0?Math.sin(Math.PI*s):0,a=s>=0?(s<.5?1:Math.max(0,1-(s-.5)*2)):w;
  return a>0||b>0?{a,b,side:rig.kickSide||1}:null;}
function hcBirdPose(rig){const H=rig.hc,e=rig.e,g=e&&e.mesh;if(!H||!g||e.dead)return;const now=performance.now()/1000,dt=rig.t?Math.min(.1,now-rig.t):0;rig.t=now;
  if(H.spineY0==null){H.C.root.updateMatrixWorld(true);const s0=H.C.byName.spine0;H.spineY0=s0?H.C.root.worldToLocal(s0.getWorldPosition(new THREE.Vector3())).y:0;} /* at the stand it was attached in */
  const x=g.position.x,z=g.position.z;let d=rig.lx==null?0:Math.hypot(x-rig.lx,z-rig.lz);rig.lx=x;rig.lz=z;if(d>2)d=0;
  rig.v=dt>0?rig.v+(d/dt-rig.v)*Math.min(1,dt*6):rig.v;
  const gy=typeof activeTerrainH==='function'?activeTerrainH(x,z):g.position.y,up=!e.perch&&g.position.y-gy>BIRD.air,B=BIRD[rig.name]||BIRD.Raven;
  const C=H.C,PG=C.plan.gaits||['hop','soar'],fast=B.run||(PG.includes('hop')?'hop':PG.includes('trot')?'trot':'walk');
  let gait=e.flier&&BIRD_DIVE[e.flier.mode]||(up&&PG.includes('soar')?'soar':rig.v>B.hop?fast:rig.v>BIRD.walk?'walk':'stand');
  if(C.plan.gaits&&!PG.includes(gait))gait='stand'; /* S1746: a gait its plan lacks (the swift's walk) is a stand */
  if(gait==='stand'&&e.perch&&PG.includes('perch')){gait='perch';C.perchR=typeof e.perch==='number'?e.perch:undefined;} /* S3079: a bird the caller set on a branch (e.perch, true or the branch's radius in metres): the group's height is the branch's top */
  C.gait=gait;C.kick=hcBirdKick(rig,e);
  if(gait==='soar'||gait==='stand'||gait==='perch'||gait==='stoop'||gait==='strike')rig.ph+=dt*(gait==='stand'||gait==='perch'?.25:(B.beat||BIRD.beat)*(e.flier&&e.flier.mode==='tell'?BIRD_DIVE.tellBeat:1));else rig.ph+=d/Math.max(1e-3,HC.strideOf(C)*H.f);
  HC.pose(C,rig.ph);
  // aloft the kit lifts its body by the plan's flyH: the group's own height is the flight, so the lift is taken back off
  if(gait==='soar'||gait==='stoop'||gait==='strike'){if(H.fly==null){C.root.updateMatrixWorld(true);const s0=C.byName.spine0;H.fly=s0?C.root.worldToLocal(s0.getWorldPosition(new THREE.Vector3())).y-H.spineY0:0;}H.W.position.y=H.y0-H.fly*H.f;}
  else H.W.position.y=H.y0;rig.gaitNow=gait;
  hcBirdGraze(rig,e,gait,now,dt); /* S3125 — a grazing goose crops the grass */
  // S2120 — a fighting bird's wind-up red and a parry's gold, lit on the stand-in (the far level, hidden near), on the kit's hide too, as hcFishPose does
  if(e.flier){const m=rig.mesh.material,em=m&&m.emissive?m.emissive.getHex():0;if(em!==H.em){H.em=em;for(const o of H.hide)for(const x of Array.isArray(o.material)?o.material:[o.material])if(x.emissive)x.emissive.setHex(em);}}}
// Session 1712: the trout (L3's last common animal, OG-084: "trout; Rock Trout"). A fish has no legs for the wolf's driver, so it has
// none, as the birds have none: `buildAnimal('Trout', key)` gives a rig whose root holds a plain stand-in (a body, a tail fan and a back
// fin, one mesh, its head at +z, centred on the group's origin: the group's height is the depth it swims at), the far level and the old
// look's; near, the kit's own trout (Session 843, the Riverjaw's body at .48, mottled), fitted nose to nose on the stand-in's axis by
// hcFishAttach as the shark is. The caller places the group (in the water) and sets `rig.e` as for a bird; hcTick finds it among the
// world's foes. It swims always: the tail's phase moves by the water its group covers over the kit's own stride (0.7 of its length),
// and holding still in the current it beats slowly on the clock (SWIMMER.idle, cycles a second). A trout is 0.40 m nose to tail
const SWIMMER={Trout:{len:.4,col:0x6e6a48,belly:0xd8cfb0},idle:.6};
// Session 1724: the Gatelands' River Pike (L3, OG-009: deep rivers and lakes; the kit's riverpike), on the trout's path, 0.80 m nose to tail
SWIMMER['River Pike']={len:.8,col:0x66753d,belly:0xe0dbb3};
// Session 1741: the Mark's Riverjaw Salmon (L3, OG-031: leaps the falls on its migration; the kit's riverjaw, the pike's parent), on the same
// path, 0.85 m nose to tail, in its run's red
SWIMMER['Riverjaw Salmon']={len:.85,col:0xad5c45,belly:0xdbd9cc};
// Session 1728: the Gatelands' Mire Snake (L3, OG-009: a banded water snake; the kit's miresnake), on the trout's path on land: land marks a
// swimmer that lies on the ground (the kit's belly at the group's origin, as the birds' crawl), whose stand-in is a long low body, and whose
// gait is the kit's slither while its group moves and its stand at rest (no beat on the clock). 1.0 m nose to tail
// its stride is the kit's for slither, a wave's length (about half the body) since Session 1729 (it was 1728's SWIMMER.wave, 0.5 of its length)
SWIMMER['Mire Snake']={len:1,col:0x4a5232,belly:0xc7b880,land:true};
// Session 1730: the Gatelands' Lantern Beetle (L3, OG-009: glows near old trees and ruins; the kit's lanternbeetle, its glow the kit's own),
// on the same path: the kit walks it on its own six legs (move, its gait while its group moves; the kit's stride by its legs), 6 cm long
SWIMMER['Lantern Beetle']={len:.06,col:0x3a3018,land:true,move:'walk',w:.6,h:.3};
// Session 1731: the last two of the fifteen, whose sprawling legs and hop no game driver has: the Stonecrawler (OG-009: a black-and-blue
// lizard of the dry-stone walls; the kit's at 0.50 m, a wall lizard's 0.30 here) scurries at the kit's trot, and the Marsh Frog (wetlands;
// the kit's bellthroat at 0.8, 0.30 m, a frog's 0.12 here) goes by the kit's hop, a pulse
SWIMMER['Stonecrawler']={len:.3,col:0x1c2230,land:true,move:'trot',w:.14,h:.1};
SWIMMER['Marsh Frog']={len:.12,col:0x4a6030,land:true,move:'hop',w:.55,h:.4};
// Session 1742: the Mark's two on the same path. The Frostspine Lizard (OG-031: rocky slopes, mineral-hardened scales; the kit's Stonecrawler at
// 1.7 with a crest of pale spines) is 0.50 m here, as the Stonecrawler is the kit's at .6, and scurries at the trot; the Icecrab (northern coasts,
// armoured, taken for its meat; the kit's Tidecrab at 1.35) goes sideways on its eight legs at the kit's walk, 0.80 m across its legs
SWIMMER['Frostspine Lizard']={len:.5,col:0x758f9e,land:true,move:'trot',w:.16,h:.11};
SWIMMER.Icecrab={len:.8,col:0x8fa6b8,land:true,move:'walk',w:1.1,h:.37};
// Session 1747: Aurenne's three on the same path (L3, OG-030). The Saltspine Monitor (coasts, spines crusted with salt, aggressive; the kit's
// Frostspine at 4.2, 2.1 m) is 1.8 m here, a big monitor's; the Spined Gekko (ruins, nocturnal; the kit's Frostspine at 1, 0.5 m) is 0.30 m, a
// gekko's, as the Stonecrawler is the kit's at .6; both scurry at the trot. The Amber Shellcrab (tide pools, its shell prized; the kit's Tidecrab
// at .8) goes sideways on its eight legs as the Icecrab does, 0.40 m across its legs
SWIMMER['Saltspine Monitor']={len:1.8,col:0x6b665a,land:true,move:'trot',w:.16,h:.11};
SWIMMER['Spined Gekko']={len:.3,col:0xa8946b,land:true,move:'trot',w:.16,h:.11};
SWIMMER['Amber Shellcrab']={len:.4,col:0xdb8529,land:true,move:'walk',w:1.1,h:.37};
// Session 1757: Aurenne's Sand Wyrm (L3, OG-030: a massive burrowing predator, known by its tracks and sand funnels; the kit's sandwyrm, the
// Mire Snake's plan at 14 in sandy bands), on the snake's path: lying, slithering by its group, a wave's length a cycle. 14 m long, as the kit
// has it. Its levels go by its size (reach, as a whale's: near to 4x a man-sized beast's distance). How it rises from the sand, and whether
// it is ever seen whole, is the set piece's, not the body's: the caller places its group, and a group set under the ground hides it
SWIMMER['Sand Wyrm']={len:14,col:0xb38f61,land:true,reach:4};
// Session 1893: OG-040's Bellthroat (L3; the kit's bellthroat, Session 853, the Marsh Frog's parent: a red frog with a violet throat sac,
// whose call is heard at dusk), wild, on the frog's path at the kit's own size, 0.37 m nose to rump, going by the kit's hop
SWIMMER.Bellthroat={len:.37,col:0xc7331a,land:true,move:'hop',w:.55,h:.4};
// Session 1914: the sac swells as it calls (OG-040: "a huge violet throat sac whose call echoes across valleys at dusk"). A call is seen by
// e._calls going up (bellthroatCall, S1913), and the sac fills with sndBellthroat's three booms: up in `rise` s, held at `hold` over the
// call, and on each boom (0.32 s apart, 0.26 s long) a swell of `boom` more; it empties over `fall` s after the third. Scales the sac's
// radius, on the near body only (the kit's own pulse with the hop is under it). On the clock, so a dropped frame changes nothing
// Session 1923 (the critic, 6 Nov: "a balloon", larger than the frog, with a hard highlight): the call's peak is 1.5 times the sac's
// radius, was 2.15 (hold .55 and boom .6), and with the kit's own pulse under it the sac never passes `max` times its rest size
const BELL_SAC={rise:.08,hold:.3,boom:.2,gap:.32,len:.26,fall:.3,max:1.5};
function hcBellSac(t){const B=BELL_SAC,end=2*B.gap+B.len;if(!(t>=0)||t>end+B.fall)return 0;
  let k=B.hold*Math.min(1,t/B.rise)*(t>end?1-(t-end)/B.fall:1);
  for(let i=0;i<3;i++){const u=(t-i*B.gap)/B.len;if(u>0&&u<1)k+=B.boom*Math.sin(Math.PI*u);}
  return k;}
// Session 1906: OG-040's two tortoises (L3; the kit's mossback and sailshell, Session 775), wild, on the same path at the kit's own size: the
// Mossback, an ancient tortoise carrying a living garden (moss, ferns and flowers on its shell), and Aurenne's Sailshell, a desert tortoise
// with a sail standing on its shell; both go at the kit's plodding walk while their group moves, on four pillar legs, and stand at rest
SWIMMER.Mossback={len:2.3,col:0x4d6e29,land:true,move:'walk',w:.75,h:.5,reach:2};
SWIMMER.Sailshell={len:2,col:0xc29457,land:true,move:'walk',w:.75,h:.5,reach:2};
// Session 1907: OG-040's two on six legs (L3; the kit's shatterhorn and mineprowler, Sessions 773 to 775), which no game driver has legs
// for, on the same path: the kit poses all six. The Shatterhorn, the Mark's great shaggy beast with crystal horns sweeping back from its
// brow, at the kit's walk, its levels by its size (reach 4, as the Sand Wyrm's); Aurenne's Mineprowler, a striped six-legged hunter of the
// old workings with a stinging tail, scurrying at the kit's trot
SWIMMER.Shatterhorn={len:6.6,col:0x6e5f4d,land:true,move:'walk',w:.5,h:.45,reach:4};
SWIMMER.Mineprowler={len:2.5,col:0xbd8f57,land:true,move:'trot',w:.2,h:.16,reach:1.5};
// Session 2575: the sea's six fish (L3, OG-016; the kit's SEA, Session 854), on the trout's path: bodies only, as the land's were first;
// where they swim is a spawn's, the systems builder's. The Coastal Tuna (open ocean, fast schools; the kit's at 1.5) is 1.2 m; the Skyskimmer
// (a flying fish that glides on its fins) 0.35 m; the Abyssal Angler (deep, its lure lit) 1.0 m; the Stonefish (coastal, a rock among rocks)
// 0.38 m. The Reef Moray (coastal) and the Blackcurrent Eel (deep, its body lit in bands) are the Mire Snake's line: they swim by the kit's
// slither (`gait`), a wave's length a cycle, on a slim stand-in (`thin`, of the trout's girth), 1.4 m and 2.0 m
SWIMMER['Coastal Tuna']={len:1.2,col:0x56688a,belly:0xebebeb};
SWIMMER.Skyskimmer={len:.35,col:0x7d93b3,belly:0xebedf0};
SWIMMER['Abyssal Angler']={len:1,col:0x1f1a1a,belly:0x332b29};
SWIMMER.Stonefish={len:.38,col:0x6b5c4d,belly:0x8f7566};
SWIMMER['Reef Moray']={len:1.4,col:0x666b29,belly:0x9e994d,gait:'slither',thin:.45};
SWIMMER['Blackcurrent Eel']={len:2,col:0x14171f,belly:0x292e3d,gait:'slither',thin:.4};
// Session 2626 (#1925 B, the sea that pushes back; L3, OG-016): the Uisce gates' two antibodies of the eel's line, bodies only (where they
// rise and what they do are the systems builder's). The Gate Eel (the kit's gateeel, drawn to the sea gates, its bands lit amber as a gate's
// light) is 3.8 m, the kit's scale; the serpent of the open water is the gate eel grown, as the designer's page has it, to a galleon's length
// (22 m, the yard's galleon), on the same plan, its levels by its size (reach 5, the whale's). Both go by the kit's slither
SWIMMER['Gate Eel']={len:3.8,col:0x292e33,belly:0x4d4d4d,gait:'slither',thin:.4,reach:2};
SWIMMER['Sea Serpent']={len:22,col:0x292e33,belly:0x4d4d4d,gait:'slither',thin:.4,reach:5};
// Session 2576: the two rays (L3, OG-016; the kit's starweedray and sailfinray) on the same path. The kit waves a ray's body about its x axis
// (swimAxis), up and down as the whale's fluke, so the trout's fit along z holds; its stand-in is a flat disc (`wide`, of the trout's breadth;
// `thin`, its depth). The Starweed Ray of the shallows is 1.0 m nose to tail-tip; the Sailfin Ray, the great ray of the deep channels, 3.4 m,
// its levels by its size (reach 2)
SWIMMER['Starweed Ray']={len:1,col:0x614f38,belly:0xebe6d6,thin:.35,wide:4};
SWIMMER['Sailfin Ray']={len:3.4,col:0x3d4552,belly:0xe0e0dc,thin:.3,wide:4,reach:2};
// Session 2579: the sea's three soft bodies (L3, OG-016 and OG-084; the kit's lanternjelly, driftersquid and octopus) on the same path. The jelly
// and the squid hang upright in the water as the kit draws them (the bell or the mantle up, the arms and threads trailing down), so they are
// `drift`ers: `len` is their height, top of the bell to the threads' ends, their stand-in a bell over a trailing cone centred on the group's
// origin, and the kit's body is fitted to it by height, centre to centre. They beat on the kit's drift, on the clock and faster as their group
// moves. The Lantern Jelly (coastal, blooms on warm nights, its glow the kit's) is 0.9 m; the Drifter Squid (open ocean) 1.0 m. The giant
// octopus lies on the sea floor as the snake lies on land and goes by the kit's crawl, its arms rippling round the ring; 2.4 m across its arms
SWIMMER['Lantern Jelly']={len:.9,col:0xebbd6b,drift:true,bell:.22};
SWIMMER['Drifter Squid']={len:1,col:0xa83838,drift:true,bell:.14,mantle:.4};
SWIMMER['Giant Octopus']={len:2.4,col:0xb84d30,land:true,move:'crawl',w:1,h:.18};
// Session 2580: the sea turtle (L3, OG-084 and OG-016's coastal reefs; the kit's seaturtle, Session 861: the tortoise's low body under a flatter
// shell, the front flippers long and beating together, the rear pair short and steering) on the trout's path, nose to nose along z, at 1.1 m
// nose to tail on a broad, flat stand-in; and the Tidecrab (OG-016, the coast; the kit's tidecrab, the Icecrab's and the Amber Shellcrab's
// parent) on theirs, sideways on its eight legs at the kit's walk, 0.60 m across its legs. The maw turtle is a landmark at an island's size,
// not a body on this path
SWIMMER['Sea Turtle']={len:1.1,col:0x6e6e4f,belly:0xd6c794,thin:.4,wide:2.6};
SWIMMER.Tidecrab={len:.6,col:0x8a4a30,land:true,move:'walk',w:1.1,h:.37};
// Session 2585: the grey seal (L3, OG-084's seals, OG-016's coast; the kit's seal, its hump gait new this session) is `amph`ibious: in the
// water it is on the trout's path, its axis on the group's origin, swimming by the kit's swim and holding on the clock; ashore (`hcAshore`:
// the foe's own `ashore` if it says, else its group at or above the sea) it lies with its belly on the group's origin, still at the kit's
// stand, and moves by the kit's hump, a galumph a quarter of its length long. 2.0 m nose to tail on a round stand-in
SWIMMER['Grey Seal']={len:2,col:0x6f6b66,belly:0xb8b2a3,thin:1.1,wide:1.7,amph:true};
function landStandIn(len,col,w,h){const geo=new THREE.SphereGeometry(1,10,6).toNonIndexed();geo.applyMatrix4(new THREE.Matrix4().makeScale(w/2*len,h/2*len,len/2));
  geo.translate(0,h/2*len,0);geo.computeBoundingSphere();const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:col}));m.castShadow=false;m.name='crawler';return m;}
function fishStandIn(len,col,thin,wide){const k=len/.4,t=thin||1,w=wide||t,parts=[],M=new THREE.Matrix4(),put=(geo,x,y,z,sx,sy,sz,ry)=>{M.makeRotationY(ry||0);
    const g=geo.index?geo.toNonIndexed():geo;g.applyMatrix4(new THREE.Matrix4().makeScale(sx,sy,sz).premultiply(M).premultiply(new THREE.Matrix4().makeTranslation(x*k,y*k,z*k)));parts.push(g);};
  put(new THREE.SphereGeometry(1,10,6),0,0,.03,.032*k*w,.045*k*t,.15*k);
  const fan=new THREE.ConeGeometry(.045*k,.08*k,4);fan.rotateX(-Math.PI/2);put(fan,0,0,-.155,.25,1,1);
  put(new THREE.BoxGeometry(.004*k,.03*k,.05*k),0,.05,.02,1,1,1);
  let n=0;for(const g of parts)n+=g.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3);let o=0;
  for(const g of parts){P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);o+=g.attributes.position.count;g.dispose();}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P,3));geo.setAttribute('normal',new THREE.BufferAttribute(N,3));
  // S2631 — the parts span 0.92 of `len` nose to tail-fan (a trout 0.368 of 0.40, the sea serpent 20.2 of 22), and the kit's body is fitted
  // to this stand-in, so every swimmer came out 8% short: the whole is scaled about its origin to `len`, its proportions kept
  geo.computeBoundingBox();{const bb=geo.boundingBox,L0=bb.max.z-bb.min.z;if(L0>1e-6)geo.scale(len/L0,len/L0,len/L0);}geo.computeBoundingSphere();
  const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:col}));m.castShadow=false;m.name='fish';return m;}
// a drifter's stand-in: a bell (or a squid's long mantle, `mantle` of its height) at the top, over a cone of trailing arms, `len` tall about the origin
function driftStandIn(len,col,bell,mantle){const parts=[],r=bell*len,mh=(mantle||0)*len,top=len/2;
  const b=new THREE.SphereGeometry(1,10,6,0,Math.PI*2,0,mantle?Math.PI:Math.PI*.55).toNonIndexed();b.applyMatrix4(new THREE.Matrix4().makeScale(r,mantle?mh/2:r*.8,r));b.translate(0,top-(mantle?mh/2:r*.8),0);parts.push(b);
  const cH=len-(mantle?mh:r*.8),c=new THREE.ConeGeometry(r*.8,cH,6,1,true).toNonIndexed();c.rotateX(Math.PI);c.translate(0,top-(mantle?mh:r*.8)-cH/2,0);parts.push(c);
  let n=0;for(const g of parts)n+=g.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3);let o=0;
  for(const g of parts){P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);o+=g.attributes.position.count;g.dispose();}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P,3));geo.setAttribute('normal',new THREE.BufferAttribute(N,3));geo.computeBoundingSphere();
  const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:col,side:THREE.DoubleSide}));m.castShadow=false;m.name='drifter';return m;}
function buildSwimmer(name,key){const F=SWIMMER[name];if(!F)return null;const root=new THREE.Group();root.name='kitroot';const mesh=F.land?landStandIn(F.len,F.col,F.w||.044,F.h||.032):F.drift?driftStandIn(F.len,F.col,F.bell,F.mantle):fishStandIn(F.len,F.col,F.thin,F.wide);root.add(mesh);
  const rig={name,swimmer:true,fish:true,land:!!F.land,crawl:!!F.land,drift:!!F.drift,amph:!!F.amph,gait:F.land?'stand':F.drift?'drift':F.gait||'swim',k:{swimmer:true},root,mesh,e:null,hcKey:'wild:'+(key!=null?key:name),reach:F.reach||1,axis:0,ph:0,t:0,lx:null,lz:null,v:0,tris:mesh.geometry.attributes.position.count/3};
  root.userData.rig=rig;return rig;}
// S2585 — an amphibian's side of the water: the foe's own `ashore` if set, else its group at or above the sea; on a change, the kit's body
// (and the stand-in) moves between its two fits, the axis on the group's origin in the water and the belly on it ashore
function hcAshore(rig){const e=rig.e,g=e&&e.mesh;if(e&&typeof e.ashore==='boolean')return e.ashore;return !!g&&g.position.y>=(typeof SEA_Y!=='undefined'?SEA_Y:0)-.05;}
function hcAmph(rig){const dry=hcAshore(rig);if(dry===rig.dry&&rig.amphHc===rig.hc)return;rig.dry=dry;rig.amphHc=rig.hc;
  const bb=rig.mesh.geometry.boundingBox||(rig.mesh.geometry.computeBoundingBox(),rig.mesh.geometry.boundingBox);rig.mesh.position.y=dry?-bb.min.y:0;
  const H=rig.hc;if(H&&H.yDry!=null){H.W.position.y=H.y0=dry?H.yDry:H.yWet;}}
// Session 2614: the seal's hump and its stand meet by a blend, not in one frame. Stopping (or setting off) mid-hump jumped the whole body:
// the chest's lift, the hips' rise, the arch and S2606's surge offset (up to 8 cm of the root). `rig.humpW` eases to its target over
// `HUMP_FADE` seconds; while it is between 0 and 1 the stand is posed at the frozen phase, kept, the hump posed, and every bone set between
// the two. A seal at rest holds the stand and one in motion the hump, as before
const HUMP_FADE=.35,HUMP_Q=new THREE.Quaternion();
function hcHumpBlend(rig,to,dt){const C=rig.hc.C;let w=rig.humpW==null?to:rig.humpW;w+=Math.sign(to-w)*Math.min(Math.abs(to-w),dt/HUMP_FADE);rig.humpW=w;
  if(w<=0||w>=1){C.gait=w>=1?'hump':'stand';HC.pose(C,rig.ph);return;}
  C.gait='stand';HC.pose(C,rig.ph);const S=rig.humpS||(rig.humpS=C.bones.map(()=>({p:new THREE.Vector3(),q:new THREE.Quaternion(),s:new THREE.Vector3()})));
  C.bones.forEach((b,i)=>{S[i].p.copy(b.position);S[i].q.copy(b.quaternion);S[i].s.copy(b.scale);});
  C.gait='hump';HC.pose(C,rig.ph);C.bones.forEach((b,i)=>{b.position.lerpVectors(S[i].p,b.position,w);HUMP_Q.copy(b.quaternion);b.quaternion.copy(S[i].q).slerp(HUMP_Q,w);b.scale.lerpVectors(S[i].s,b.scale,w);});}
// the trout's pose, near: the phase by the water its group covers (3D: a fish climbs and dives), or slowly on the clock holding still
function hcSwimPose(rig){const H=rig.hc,e=rig.e,g=e&&e.mesh;if(!H||!g||e.dead)return;const now=performance.now()/1000,dt=rig.t?Math.min(.1,now-rig.t):0;rig.t=now;
  const p=g.position;let d=rig.lx==null?0:Math.hypot(p.x-rig.lx,p.y-rig.ly,p.z-rig.lz);rig.lx=p.x;rig.ly=p.y;rig.lz=p.z;if(d>2)d=0;
  rig.v=dt>0?rig.v+(d/dt-rig.v)*Math.min(1,dt*6):rig.v;
  if(rig.amph){hcAmph(rig);if(rig.dry){const gait=rig.v>.02?'hump':'stand';rig.ph+=d/Math.max(1e-3,HC.strideOf(H.C,'hump')*H.f);hcHumpBlend(rig,gait==='hump'?1:0,dt);rig.gaitNow=gait;return;}rig.humpW=0;if(H.C.gait!=='swim')H.C.gait='swim';}
  if(rig.land){const gait=rig.v>.02?SWIMMER[rig.name].move||'slither':'stand';if(H.C.gait!==gait)H.C.gait=gait;rig.ph+=d/Math.max(1e-3,HC.strideOf(H.C)*H.f);HC.pose(H.C,rig.ph);rig.gaitNow=gait;
    if(H.C.sac){const c=e._calls||0;if(rig.calls===undefined)rig.calls=c;else if(c!==rig.calls){rig.calls=c;rig.callT=now;}const k=rig.callT!=null?hcBellSac(now-rig.callT):0;if(k>0){const q=H.C.sac.scale,f=Math.max(1,Math.min(1+k,BELL_SAC.max/Math.max(q.z,1e-3)));q.set(q.x*f,q.y*f,q.z*f);}rig.sacK=k;}
    return;}
  rig.ph+=rig.drift?dt*SWIMMER.idle*(1+rig.v):Math.max(dt*SWIMMER.idle,d/Math.max(1e-3,HC.strideOf(H.C)*H.f)); /* S2579 — a drifter's bell beats on the clock, quicker as it goes (a metre a second doubles it) */HC.pose(H.C,rig.ph);rig.gaitNow=rig.v>.05?(rig.drift?'drift':'swim'):'hold';
  if(e.serpent)hcSerpCoils(rig,d,dt);}
/* S2677 — the sea serpent's coils. The eel's slither is a wave from side to side, so all 22 m lay on the sea at once, like a log (S2653).
   A serpent shows its head reared and two or three humps of its back above the water and the rest below: a wave in the upright plane,
   laid on after the kit's pose. Each bone's pitch is set so its joint stands on a profile h(s) metres over the sea, s the length back
   from the head: the head 2.1 m up, then humps of 1.05 m on a line 0.6 m down, 7.5 m apart, that keep their place in the water as the body
   slides through them (and drift slowly while it holds). The side wave is kept at 0.35 of the eel's. The kit body's group is moved so the
   spine's root stands at its height; SERP.g (86-world-crime.js) is untouched. */
const SERP_COIL={head:2.1,neck:5.5,line:-.6,amp:1.05,len:7.5,side:.35,drift:.8,nod:.15};
function hcSerpCoils(rig,d,dt){const H=rig.hc,C=H.C,B=C.byName,g=rig.e.mesh,P=SERP_COIL;
  if(!rig.coil){const F=['spine0','spine1','spine2','spine3','spine4','spine5','spine6','spine7','head'].filter(n=>B[n]),T=['tail0','tail1','tail2','tail3','tail4','tail5','tail6','tail7','tail8'].filter(n=>B[n]);
    if(F.length<3)return;C.root.updateMatrixWorld(true);const gp=n=>B[n].getWorldPosition(new THREE.Vector3()),sc=g.getWorldScale(new THREE.Vector3()).y||1,s={},len=(a,b)=>gp(a).distanceTo(gp(b))/sc;
    s.head=0;for(let k=F.length-2;k>=0;k--)s[F[k]]=s[F[k+1]]+len(F[k],F[k+1]);let p='spine0';for(const n of T){s[n]=s[p]+len(p,n);p=n;}
    rig.coil={F,T,s,D:0};}
  const Q=rig.coil,s=Q.s;Q.D+=d>0?d:dt*P.drift;
  const h=x=>{const w=P.line+P.amp*Math.sin(Math.PI*2*(x+Q.D)/P.len),u=Math.min(1,x/P.neck),k=1-u*u*(3-2*u);return w+(P.head-.25*x-w)*k;};
  const el=(a,b)=>{const L=Math.abs(s[b]-s[a])||1;return Math.asin(Math.max(-1,Math.min(1,(h(s[b])-h(s[a]))/L)));};
  for(const n of [...Q.F,...Q.T])B[n].rotation.y*=P.side;
  const F=Q.F,abs={};abs.spine0=-el('spine0',F[1]);for(let k=1;k<F.length-1;k++)abs[F[k]]=-el(F[k],F[k+1]);abs.head=P.nod;
  let pa=abs.spine0;B.spine0.rotation.x=abs.spine0;for(let k=1;k<F.length;k++){B[F[k]].rotation.x=abs[F[k]]-pa;pa=abs[F[k]];}
  pa=abs.spine0;const T=Q.T;for(let k=0;k<T.length;k++){const a=k<T.length-1?el(T[k],T[k+1]):(T.length>1?el(T[k-1],T[k]):0);B[T[k]].rotation.x=a-pa;pa=a;}
  const off=Math.abs(SEA_Y-g.position.y)<3?SEA_Y-g.position.y:.4;H.W.position.y=H.y0;C.root.updateMatrixWorld(true);g.updateMatrixWorld(true);
  const sp=g.worldToLocal(B.spine0.getWorldPosition(new THREE.Vector3()));H.W.position.y=H.y0+(off+h(s.spine0)-sp.y)/((H.W.parent&&H.W.parent.scale.y)||1);
  hcSerpHull(rig,dt);}
/* S2685 — the coil about her hull. S2656's coil holds her 6 s, and its body still swam 12 m off her beam (SERP.g holds there; S2677 left it
   owed). While SERP.on.coil holds, the body is laid on a path round her instead, in her own frame (u along her keel, v out to its side,
   from targetOf's ship, SHIP): the head reared over her deck a pace inboard of the rail on its side, looking down at it; the neck arched out
   over the rail and down into the sea; then the body along her side aft, round her stern and up her far side, on a stadium a metre clear of
   her waterline, its back riding 0.1 to 0.6 m above the sea. Each bone is turned the least way that puts its child on the path, and the kit
   body's group is moved so the spine's root stands on it. It eases in and out over 0.8 s (each bone's turn and the group's place blended
   from the swimming pose). Only the drawing: SERP.g, the coil's rule and its head's sphere (86-world-crime.js) are untouched. */
const SERP_HULL={clear:1.1,ends:1.2,headU:2.4,headIn:.9,headY:3.1,archY:4.5,entryU:-.6,lineY:.35,amp:.25,len:6,ease:.8};
function serpHullPath(P,L,W){const out=[],b=W/2+P.clear,l=Math.max(.5,L/2+P.ends-b),V=THREE.Vector3,bz=(a,c,d,e,t)=>{const m=1-t;return a.clone().multiplyScalar(m*m*m).addScaledVector(c,3*m*m*t).addScaledVector(d,3*m*t*t).addScaledVector(e,t*t*t);};
  const H0=new V(P.headU,W/2-P.headIn,P.headY),E=new V(P.entryU,b,P.lineY),A1=new V(P.headU+.3,W/2+.7,P.archY),A2=new V(P.entryU+2.4,b+.3,P.lineY+1.4);
  for(let i=0;i<=24;i++)out.push(bz(H0,A1,A2,E,i/24));
  const seg=(u0,v0,u1,v1,n)=>{for(let i=1;i<=n;i++){const t=i/n;out.push(new V(u0+(u1-u0)*t,v0+(v1-v0)*t,0));}},arc=(cu,a0,a1,n)=>{for(let i=1;i<=n;i++){const a=a0+(a1-a0)*i/n;out.push(new V(cu+Math.cos(a)*b,Math.sin(a)*b,0));}};
  const neck=out.length;for(let r=0;r<2;r++){seg(r?l:P.entryU,b,-l,b,12);arc(-l,Math.PI/2,Math.PI*1.5,24);seg(-l,-b,l,-b,24);arc(l,-Math.PI/2,Math.PI/2,24);}
  const S=[0];for(let i=1;i<out.length;i++)S.push(S[i-1]+out[i].distanceTo(out[i-1]));const sn=S[neck-1];
  for(let i=neck;i<out.length;i++)out[i].z=P.lineY+P.amp*Math.sin(Math.PI*2*(S[i]-sn)/P.len);
  for(let i=neck;i<out.length;i++)S[i]=S[i-1]+out[i].distanceTo(out[i-1]);return {pts:out,S,b,l};}
function hcSerpHull(rig,dt){const H=rig.hc,C=H.C,B=C.byName,Q=rig.coil,P=SERP_HULL;if(!Q)return;
  const O=typeof SERP!=='undefined'&&SERP.on,on=!!(O&&O.coil&&O.phase==='up'&&typeof SHIP!=='undefined'&&SHIP&&SHIP.L);
  if(Q.wx==null){Q.wx=H.W.position.x;Q.wz=H.W.position.z;}
  Q.k=Math.max(0,Math.min(1,(Q.k||0)+(on?1:-1)*(dt>0?dt:1/60)/P.ease));const k=Q.k*Q.k*(3-2*Q.k);
  for(const m of C.meshes)m.frustumCulled=k<=0;
  if(k<=0){H.W.position.x=Q.wx;H.W.position.z=Q.wz;Q.ship=null;return;}
  if(on)Q.ship={x:SHIP.x,z:SHIP.z,yaw:SHIP.yaw,L:SHIP.L,W:SHIP.W||SHIP.L/3,sx:O.x,sz:O.z};const sh=Q.ship;if(!sh)return;
  if(!Q.path||Q.path.L!==sh.L||Q.path.W!==sh.W){Q.path=serpHullPath(P,sh.L,sh.W);Q.path.L=sh.L;Q.path.W=sh.W;}
  const V=THREE.Vector3,fx=-Math.sin(sh.yaw),fz=-Math.cos(sh.yaw),lx=fz,lz=-fx,sg=((sh.sx-sh.x)*lx+(sh.sz-sh.z)*lz)>=0?1:-1,{pts,S}=Q.path;
  const world=q=>new V(sh.x+fx*q.x+lx*sg*q.y,SEA_Y+q.z,sh.z+fz*q.x+lz*sg*q.y);
  const at=x=>{x=Math.max(0,Math.min(S[S.length-1],x));let lo=0,hi=S.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(S[m]<=x)lo=m;else hi=m;}const t=(x-S[lo])/Math.max(1e-6,S[hi]-S[lo]);return world(pts[lo].clone().lerp(pts[hi],t));};
  const chain=[...Q.F,...Q.T],q0={};for(const n of chain)q0[n]=B[n].quaternion.clone();
  H.W.position.x=Q.wx;H.W.position.z=Q.wz;const y0=H.W.position.y;C.root.updateMatrixWorld(true);H.W.updateMatrixWorld(true);
  const s=Q.s,s0=s.spine0,sp=B.spine0.getWorldPosition(new V()),to=at(s0),hw=H.W.getWorldPosition(new V()),wp=H.W.parent?H.W.parent.worldToLocal(hw.clone().add(to.sub(sp))):hw.add(to.sub(sp));
  const swim=new V(Q.wx,y0,Q.wz);H.W.position.copy(wp);H.W.updateMatrixWorld(true);
  const qa=new THREE.Quaternion(),qp=new THREE.Quaternion(),qd=new THREE.Quaternion();
  const aim=(b,r,D)=>{b.getWorldQuaternion(qa);const cur=r.clone().applyQuaternion(qa).normalize();if(cur.dot(D)>.99999)return;qd.setFromUnitVectors(cur,D);qa.premultiply(qd);
    if(b.parent){b.parent.getWorldQuaternion(qp);qa.premultiply(qp.invert());}b.quaternion.copy(qa);b.updateMatrixWorld(true);};
  const lay=list=>{for(let i=0;i<list.length-1;i++){const b=B[list[i]],c=B[list[i+1]],bp=b.getWorldPosition(new V()),D=at(s[list[i+1]]).sub(bp);if(D.lengthSq()<1e-8)continue;aim(b,c.position.clone().normalize(),D.normalize());}};
  /* spine0 has two children, the forward chain's and the tail's: it is turned once, along the chord between their two places on the path */
  const hd=B.head,t0=Q.T.length&&B[Q.T[0]];
  if(t0){const r=B[Q.F[1]].position.clone().sub(t0.position),D=at(s[Q.F[1]]).sub(at(s[Q.T[0]]));if(r.lengthSq()>1e-8&&D.lengthSq()>1e-8)aim(B.spine0,r.normalize(),D.normalize());lay(Q.F.slice(1));lay(Q.T);}
  else lay(Q.F);
  if(hd)aim(hd,hd.position.clone().normalize(),new V(fx*.35-lx*sg,-.9,fz*.35-lz*sg).normalize());
  const tl=Q.T.length>1&&B[Q.T[Q.T.length-1]];if(tl){const a=at(s[Q.T[Q.T.length-1]]),D=at(s[Q.T[Q.T.length-1]]+1).sub(a);if(D.lengthSq()>1e-8)aim(tl,tl.position.clone().normalize(),D.normalize());}
  if(k<1){for(const n of chain)B[n].quaternion.copy(q0[n].clone().slerp(B[n].quaternion,k));H.W.position.lerpVectors(swim,wp,k);}
  C.root.updateMatrixWorld(true);}
// ── the wolf's motion: every joint an [x,y,z] rotation; `drop` lowers the hips ──
const WG={
  JOINTS:['hips','spine','neck','head','jaw','tail1','tail2','tail3','shL','elL','wrL','pfL','shR','elR','wrR','pfR','thL','knL','hkL','phL','thR','knR','hkR','phR'],
  // a trot moves the diagonal pairs together; the gallop is a transverse one: hinds, then fores, each pair a beat apart
  TROT:{S:.14,D:.46,LIFT:[.06,.05],DROP:.03,off:{L:[0,.5],R:[.5,0]}},
  GALLOP:{S:.22,D:.3,LIFT:[.09,.07],DROP:.055,off:{L:[.5,0],R:[.6,.1]},on:1.3,back:1.0}
};
WG.TROT.cycle=WG.TROT.S/WG.TROT.D;WG.GALLOP.cycle=WG.GALLOP.S/WG.GALLOP.D;
const wgAng=v=>Math.atan2(v[1],v[0]); // a leg vector [y,z]: a turn of θ about x adds θ to this angle
const wgWrap=a=>{while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a;};
const wgRot=(v,t)=>[v[0]*Math.cos(t)-v[1]*Math.sin(t),v[0]*Math.sin(t)+v[1]*Math.cos(t)];
// Place a leg's paw at (dz, dy) from where it stands at rest, with the lowest segment turned by `fold` from its rest
// angle (a paw curled up in the swing). Two-bone IK in the leg's plane for the upper two segments; returns their three angles.
function wgLeg(L,dz,dy,fold){
  const a=L.a,b=L.b,c=L.c;const rest=[a[0]+b[0]+c[0],a[1]+b[1]+c[1]];
  const cw=wgRot(c,fold);const T=[rest[0]+dy-cw[0],rest[1]+dz-cw[1]];
  const L1=Math.hypot(a[0],a[1]),L2=Math.hypot(b[0],b[1]);const d=Math.max(Math.abs(L1-L2)+1e-4,Math.min(Math.hypot(T[0],T[1]),L1+L2-1e-4));
  const ab=[a[0]+b[0],a[1]+b[1]],sg=(ab[0]*a[1]-ab[1]*a[0])>0?1:-1; // bend the joint the way it bends at rest
  const al=Math.acos(Math.max(-1,Math.min(1,(L1*L1+d*d-L2*L2)/(2*L1*d))));
  const s1=wgAng(T)+sg*al,t1=wgWrap(s1-wgAng(a));const kn=[L1*Math.cos(s1),L1*Math.sin(s1)];
  const t2=wgWrap(wgAng([T[0]-kn[0],T[1]-kn[1]])-wgAng(b)-t1);
  return [t1,t2,wgWrap(fold-t1-t2)];
}
function wgZero(){const p={};WG.JOINTS.forEach(j=>p[j]=[0,0,0]);p.drop=0;return p;}
function wgSetLeg(p,side,fore,r){const n=fore?['sh','el','wr']:['th','kn','hk'];for(let i=0;i<3;i++)p[n[i]+side][0]=r[i];}
function wgStand(t){const p=wgZero();const b=Math.sin(t*1.9);p.drop=.008+.003*b;
  p.neck=[-.1+.02*b,.28*Math.sin(t*.21)*Math.sin(t*.13+1),0];p.head=[.15,0,.05*Math.sin(t*.17)];p.tail1=[-.25,.12*Math.sin(t*.7),0];p.tail2=[-.2,.08*Math.sin(t*.7-.6),0];p.tail3=[-.05,0,0];
  ['L','R'].forEach(s=>{wgSetLeg(p,s,true,wgLeg(WG_L.fore,0,p.drop,0));wgSetLeg(p,s,false,wgLeg(WG_L.hind,0,p.drop,0));});return p;}
// a stride: each paw planted for D of the cycle, sliding back under the body at a steady speed, then swung forward on an eased arc
function wgStride(G,ph,t,gallop){const p=wgZero();const a=Math.PI*2*ph;
  p.drop=(G.DROP+(gallop?.018*Math.sin(a*2+.6):.008*Math.abs(Math.cos(a*2))))*WG_LK;const S=G.S*WG_LK;
  const one=(u,fore)=>{u=((u%1)+1)%1;const h=S/2;if(u<G.D)return {dz:h-S*u/G.D,dy:0,fold:0};const s=(u-G.D)/(1-G.D),e=s*s*(3-2*s);
    return {dz:-h+S*e,dy:G.LIFT[fore?0:1]*WG_LK*Math.sin(Math.PI*s),fold:(fore?1.1:-.4)*Math.sin(Math.PI*Math.min(1,s*1.2))};};
  ['L','R'].forEach(s=>{const o=G.off[s];const f=one(ph+o[0],true),h=one(ph+o[1],false);
    if(!WG_U){wgSetLeg(p,s,true,wgLeg(WG_L.fore,f.dz,f.dy+p.drop,f.fold));wgSetLeg(p,s,false,wgLeg(WG_L.hind,h.dz,h.dy+p.drop,h.fold));return;}
    // Session 1556: each paw sweeps along its own hip's way over the ground (WG_U, set by tickCreatures): the share ahead runs through
    // the leg's plane as before, the share to the side turns the shoulder or the hip out about the body's long axis
    const uf=WG_U[s==='L'?0:1],uh=WG_U[s==='L'?2:3];
    wgSetLeg(p,s,true,wgLeg(WG_L.fore,f.dz*uf[1],f.dy+p.drop,f.fold));p['sh'+s][2]=Math.atan2(f.dz*uf[0],wgLegH(WG_L.fore));
    wgSetLeg(p,s,false,wgLeg(WG_L.hind,h.dz*uh[1],h.dy+p.drop,h.fold));p['th'+s][2]=Math.atan2(h.dz*uh[0],wgLegH(WG_L.hind));});
  if(gallop){p.neck=[.1+.1*Math.sin(a*2+1.2),0,0];p.head=[-.06-.06*Math.sin(a*2+1.2),0,0];p.tail1=[.25,.05*Math.sin(a),0];p.tail2=[-.05,0,0];p.jaw=[.12,0,0];}
  else{p.neck=[.12,0,0];p.head=[-.04,0,0];p.tail1=[.05+.05*Math.sin(a*2),.14*Math.sin(a),0];p.tail2=[-.08,.06*Math.sin(a-.6),0];}
  return p;}
// the attack: a crouch as it winds up (hindquarters loaded, head low), then a spring: forepaws reach, hind legs drive back straight
function wgAttack(w,s,p){const q=wgZero();
  q.drop=.07*w*(1-s)-.015*s;
  const fz=.13*s,fy=.07*s,hz=-.1*s;
  ['L','R'].forEach(K=>{wgSetLeg(q,K,true,wgLeg(WG_L.fore,fz-.02*w,fy+q.drop,.5*s));wgSetLeg(q,K,false,wgLeg(WG_L.hind,hz+.03*w*(1-s),q.drop,-.25*s));});
  q.neck=[.3*w*(1-s)-.15*s,0,0];q.head=[-.15*w-.1*s,0,0];q.jaw=[.2*w+.6*s,0,0];q.tail1=[-.3*w+.1*s,0,0];q.tail2=[-.1,0,0];
  const k=Math.min(1,Math.max(w,s));WG.JOINTS.forEach(j=>{for(let i=0;i<3;i++)p[j][i]+=(q[j][i]-p[j][i])*k;});p.drop+=(q.drop-p.drop)*k;return p;}
// Session 2866 — the four-legged master's poses (a lair's Cave Bear; the dragon and the Faolchú when their moves come), for the phase
// machine and the charge, as foeBossPose (32-people.js) gives the two-legged: read from the same clock (bossPoseWhat). The rear: up on its
// hind legs, the whole body pitched about the hips to WGB.up (0.75 rad, so a bear 1.5× its size still stands under a cavern's roof; a dragon 0.3), the
// hind thighs turned back by as much so the hind feet stay where they stood, the forelegs drawn up and out, the head up and the jaw open;
// in the last 0.2 s it drops onto its forefeet, the head down. Standing open: the head hung low, the jaw open, the flanks heaving. The
// charge's tell: the head low and the jaw open; the run is its gallop (the run moves it), the head carried low.
const WGB={up:.75,wyrm:.3,tau:.08};
const WG_WING_REAR={raise:[1,1.8],slam:[1,2.4],open:[.4,.35]};
const WG_WING_DROOP={tau:.3,heave:.06}; /* Session 2885 — standing winded a dragon's wings droop open to the ground (rig.wDroop 0..1, eased in τ 0.3 s by the rear's own weight): the kit's fold goes to 1, the plan's "hang open to the ground", the beat damped to a fifth and the wings heaving with the flanks (1.1 Hz, ± heave rad) */ /* Session 2881 — a dragon's wings while it rears: [how open (rig.wing), the beat's pace over the roused 6.5 rad/s]; the charge leaves them as they were */ /* a lair's wyrm already fills its cavern (dragonBody): it rears only a little, its wings up; under the open sky (S2877) a dragon rears as far as a bear */
// Session 2936 — the dragon's tail sweep posed (owed by S2935: the sweep held the body still and glowed through its tell). Through the tell
// (e._sweep, its own 0.7 s ×0.9 a phase) the tail coils to the side away from you, its three driver joints turned about y, the spine turned
// a little the other way and the head looking back over that shoulder at you; when the tell ends (the rules strike then) the tail whips
// across its back through where you stand in WG_SWEEP.whip s, past the middle to the far side, and comes back to rest in WG_SWEEP.back s.
// The side is fixed at the tell's start from where you stand off its back (straight behind: by its id). The kit's dragon spreads the
// driver's tail turn over its ten joints (hcWings, ×1.5), so the coil reads along the whole tail. Pose only: no rule reads it.
const WG_SWEEP={tail:[.5,.42,.32],spine:.14,neck:.38,head:.22,whip:.3,back:.55,over:1};
function wgTailSweep(rig,e,p){const S=e&&e._sweep,ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};let f=0;
  if(S){if(rig._swT0!==S.t0){rig._swT0=S.t0;rig._swDone=false;const T=typeof targetOf==='function'?targetOf(e):null,y=e.combatYaw||0;
      const lat=T?(T.x-e.x)*Math.cos(y)-(T.z-e.z)*Math.sin(y):0;rig._swS=Math.abs(lat)>.15?Math.sign(lat):(String(e.id||'').length%2?1:-1);}
    f=ease((playClockS-S.t0)/(S.tell||.7));if(f>=.98)rig._swDone=true;}
  else if(rig._swT0!=null){const u=playClockS-(e._sweepEnd??-99);
    if(rig._swDone&&u>=0&&u<WG_SWEEP.whip)f=1-(1+WG_SWEEP.over)*ease(u/WG_SWEEP.whip);
    else if(rig._swDone&&u>=0&&u<WG_SWEEP.whip+WG_SWEEP.back)f=-WG_SWEEP.over*(1-ease((u-WG_SWEEP.whip)/WG_SWEEP.back));
    else{rig._swT0=null;rig._swDone=false;rig._swK=0;return;}}
  else return;
  const s=rig._swS||1,g=f*s;rig._swK=f;WG_SWEEP.tail.forEach((a,i)=>{p['tail'+(i+1)][1]+=a*g;});
  const look=Math.max(0,f);p.spine[1]+=WG_SWEEP.spine*g;p.neck[1]+=WG_SWEEP.neck*s*look;p.head[1]+=WG_SWEEP.head*s*look;} /* a driver tail joint's +y carries the tip to its own −x, a neck's +y the head to +x (s, the side you stand on) */
function wgBossPose(rig,e,p,dt){const W=typeof bossPoseWhat==='function'&&!rig.limp?bossPoseWhat(e):null;
  const k0=rig._bpK||0;rig._bpK=k0+((W?1:0)-k0)*(1-Math.exp(-dt/WGB.tau));if(!W&&rig._bpK<.004){rig._bpK=0;rig._bpW=null;return;}
  if(W)rig._bpW=W;const w=rig._bpW;if(!w)return;const K=rig._bpK,add=(j,x,f)=>{p[j][0]+=x*f;},set=(j,x,f)=>{p[j][0]+=(x-p[j][0])*f;};
  const rear=f=>{const a=(rig.k&&rig.k.dragon&&activeZoneId==='dungeon'?WGB.wyrm:WGB.up)*f;add('hips',-a,1);['L','R'].forEach(s=>{add('th'+s,a,1);set('sh'+s,-.9,f);set('el'+s,1.1,f);set('wr'+s,-.6,f);});add('neck',.25*f,1);add('head',.2*f,1);set('jaw',.55,f);add('tail1',.4*f,1);};
  if(w.m==='raise')rear(K*w.k);
  else if(w.m==='slam'){rear(K*(1-w.k));['L','R'].forEach(s=>set('sh'+s,-.35,K*w.k*(1-w.k)*4));add('neck',.35*K*w.k,1);}
  else if(w.m==='open'){const f=K*(1-w.up),b=Math.sin(playClockS*Math.PI*2*1.1);add('neck',.6*f,1);add('head',.3*f,1);set('jaw',.35+.1*b,f);add('spine',.05*b*f,1);}
  else if(w.m==='tell'){const f=K*w.k;add('neck',.7*f,1);add('head',.35*f,1);set('jaw',.25,f);}
  else if(w.m==='run'){add('neck',.6*K,1);add('head',.3*K,1);}}
// a body on its side: the legs slack, the head and tail down, the jaw a little open
function wgDead(){const p=wgZero();p.drop=0;p.neck=[.35,0,0];p.head=[.2,0,0];p.jaw=[.25,0,0];p.tail1=[-.6,0,0];p.tail2=[-.2,0,0];
  ['L','R'].forEach((K,i)=>{p['sh'+K]=[-.35-.15*i,0,0];p['el'+K]=[.3,0,0];p['wr'+K]=[.4,0,0];p['th'+K]=[.4+.2*i,0,0];p['kn'+K]=[-.3,0,0];p['hk'+K]=[.35,0,0];});return p;}
// Session 3129: a grazing beast crops the grass (S3125's owed step: the goose grazed, the four-legged grazers stood heads up). The wild
// tick's `graze` (42-zone-enemies.js) is a stand, and the driver's stand carries the head at the withers' height, so a field of cows at
// noon "grazed" looking at the horizon. Now a grazer standing in `graze` feeds in bouts, as the goose does: down `down` seconds, then up
// `up` to look about (cosmetic, so Math.random), eased by `tau`. Down: the driver's neck (which the kit's neck0 copies) bows by `neck`
// radians, the kit's own further neck bones (hcBeastGraze) by `neck2`, the head turned back by `head` so the muzzle points down and ahead;
// and since the kit's necks are short (the cow's 0.39 m from its base, 1.19 m up, to the head bone) no bend alone reaches the grass, so the
// chest dips: the driver's spine pitched forward by `dip`, the shoulders turned back by as much and the forelegs folded by the drop at the
// shoulder (times `legK`), the forefeet left where they stood. A pull at the grass every 1/`rate` s (the head tugged up by `tug`, the jaw
// working by `chew` where the kit has one), the muzzle swept side to side (`sweep`). The whole bend is a share `rig.gzK` (0.3 to `over`)
// fitted over a few frames so the kit's lower lip stays `min` over the terrain under it (hcBeastGrazeFit): less on rising ground, more on
// falling. Past about 1.25 of these values the neck curls back and the muzzle rises again, so `over` is the cap. Walking, startled or
// sitting it is the stand as before. 0 bones, 0 triangles, 0 draws
const BEAST_GRAZE_DEF={down:[4,11],up:[1.5,4],tau:.45,rate:.75,tug:.12,chew:.12,sweep:.12,min:.03,over:1.25,keep:1,legK:2.2};
const BEAST_GRAZE={Cow:{neck:1.25,head:-.5,neck2:.75,dip:.3},Sheep:{neck:1.2,head:-.5,neck2:.7,dip:.3},Goat:{neck:1.2,head:-.5,neck2:.7,dip:.25},Deer:{neck:1.25,head:-.55,neck2:.9,dip:.32,down:[2.5,7],up:[2,5]},
  Elderstag:{neck:1.25,head:-.55,neck2:.9,dip:.32,down:[2.5,7],up:[2,5]},'Ironpine Elk':{neck:1.25,head:-.55,neck2:.9,dip:.36,down:[2.5,7],up:[2,5]},Icehorn:{neck:1.2,head:-.5,neck2:.7,dip:.25},
  'Craghorn Ram':{neck:1.2,head:-.5,neck2:.7,dip:.25},'Terrace Ram':{neck:1.2,head:-.5,neck2:.7,dip:.25},Duneskimmer:{neck:1.25,head:-.55,neck2:.8,dip:.24,down:[2.5,7],up:[2,5]}};
for(const n in BEAST_GRAZE)BEAST_GRAZE[n]=Object.assign({},BEAST_GRAZE_DEF,BEAST_GRAZE[n]);
function wgGraze(rig,e,out,dt,t){const Z=BEAST_GRAZE[rig.name],W=e._w;
  const on=!!W&&W.mode==='graze'&&!e.angry&&!e.dead&&!e.swim&&!e.watch&&!e.aloft;
  if(rig.gzW==null){rig.gzW=0;rig.gzK=1;rig.gzO=Math.random()*6;}if(rig.gzT==null){rig.gzT=Math.random()*Z.up[1];rig.gzDown=Math.random()<.6;}
  rig.gzT-=dt;if(rig.gzT<=0){rig.gzDown=!rig.gzDown;const R=rig.gzDown?Z.down:Z.up;rig.gzT=R[0]+Math.random()*(R[1]-R[0]);}
  rig.gzW+=((on&&rig.gzDown?1:0)-rig.gzW)*Math.min(1,dt/Z.tau);rig.grazing=rig.gzW;
  const w=rig.gzW*(rig.w.stand||0);if(w<.002)return;const k=w*rig.gzK,a=Math.PI*2*Z.rate*t+rig.gzO,pull=Math.max(0,Math.sin(a))**4;
  out.neck[0]+=k*Z.neck;out.head[0]+=k*Z.head-w*Z.tug*pull;out.neck[1]+=w*Z.sweep*Math.sin(t*.37+rig.gzO);out.neck[2]*=1-w;out.head[2]*=1-w;
  if(out.jaw)out.jaw[0]+=w*Z.chew*Math.max(0,Math.sin(a*2));
  /* the chest dipped: the spine pitched forward by `dip`, the shoulders turned back by as much, and the forelegs folded by the drop at the
     shoulder (its lever off the spine's joint), so the forefeet stay where they stood */
  if(Z.dip){const f=k*Z.dip,B=rig.B;if(rig.gzLs==null){rig.root.updateMatrixWorld(true);const A=rig.root.worldToLocal(B.spine.getWorldPosition(new THREE.Vector3())),S=rig.root.worldToLocal(B.shL.getWorldPosition(new THREE.Vector3()));rig.gzLs=Math.max(0,S.z-A.z);}
    const dl=rig.gzLs*Math.sin(f)*(Z.legK||1),r0=wgLeg(WG_L.fore,0,out.drop,0),r1=wgLeg(WG_L.fore,0,out.drop+dl,0);out.spine[0]+=f;
    for(const sd of ['L','R'])['sh','el','wr'].forEach((j,i)=>{out[j+sd][0]+=r1[i]-r0[i]-(i?0:f);});}}
const _BGV=new THREE.Vector3();
// the kit's neck bones the driver has none for (the cow's and the sheep's neck1, the deer's neck1 and neck2) bend on by `neck2` radians
// shared among them, set from their rest each pose (nothing else poses them), and the head is turned back by as much, so it keeps the
// driver's pitch
function hcBeastGraze(rig){const Z=BEAST_GRAZE[rig.name],H=rig.hc,C=H&&H.C;if(!Z||!C)return;const nk=C.B.chains.neck,hd=C.byName.head;if(!nk||!hd)return;
  const xs=nk.slice(1).map(n=>C.byName[n]).filter(Boolean);if(!xs.length)return;if(!H.gzRest)H.gzRest=xs.map(b=>b.rotation.x);
  const k=(rig.gzW||0)*(rig.w.stand||0)*(rig.gzK||1),a=k*(Z.neck2||0)/xs.length;xs.forEach((b,i)=>{b.rotation.x=H.gzRest[i]+a;});hd.rotation.x-=a*xs.length*(Z.keep==null?1:Z.keep);
  if(rig.gzW>.9)hcBeastGrazeFit(rig);}
function hcBeastGrazeFit(rig){const Z=BEAST_GRAZE[rig.name],H=rig.hc,C=H&&H.C;if(!Z||!C||!(rig.gzW>.9)||H.L>1)return;
  const F=C.B.headFrame,hb=C.byName.head,by=C.B.by&&C.B.by.head;if(!F||!hb||!by)return;
  if(!H.gzTip)H.gzTip=F.base.clone().addScaledVector(F.dir,F.len*.95).addScaledVector(F.up,-F.r*.4).sub(by.p); /* the lower lip, in the head bone's frame */
  hb.updateWorldMatrix(true,false);_BGV.copy(H.gzTip).applyMatrix4(hb.matrixWorld);
  const gy=typeof activeTerrainH==='function'?activeTerrainH(_BGV.x,_BGV.z):_BGV.y-Z.min,c=_BGV.y-gy-Z.min;
  rig.gzClear=c;rig.gzK=Math.max(.3,Math.min(Z.over,rig.gzK+Math.max(-.15,Math.min(.05,c*.8))));}
function wgApply(rig,P){const B=rig.B;WG.JOINTS.forEach(j=>{const r=P[j];B[j].rotation.set(r[0],r[1],r[2]);});B.hips.position.y=wolfHipY(rig.k)-P.drop;if(rig.k.horse){B.tail1.rotation.x=-.3;B.tail2.rotation.x=-.05;} /* S262 — a horse's tail hangs, swinging only side to side */if(rig.k.neck){B.neck.rotation.x+=rig.k.neck;B.head.rotation.x-=rig.k.neck*.6;}
  if(rig.hunch){B.spine.rotation.x+=rig.hunch[0];B.neck.rotation.x+=rig.hunch[1];B.head.rotation.x+=rig.hunch[2];} // S211 — the Faolchú's hunch
  // a dragon's wings (S177): folded back along its flanks at rest, beating while it is roused (rig.wing 0..1 blends them)
  if(B.wingL){const w=rig.wing||0,f=rig.flap||0,d=rig.wDroop||0,hv=d?WG_WING_DROOP.heave*Math.sin(playClockS*Math.PI*2*1.1):0;const z=(-.3*(1-w)+(.15+.5*Math.sin(f))*w*(1-.8*d))*(1-d)+(-.75+hv)*d,y=1.35*(1-w)*(1-d)+.45*d;B.wingL.rotation.set(0,y,z);B.wingR.rotation.set(0,-y,-z);}} /* S2885 — the driver's wing, drooped (rig.wDroop): half open out to the side and hanging down along it */
// S427 — the beasts on the wolf's bones fall as ragdolls too (Michael's C on #107): the wolves, the Snow Wolf, the Dire Wolf
// (and the Faolchú on it), the Ash Hound, the boar and the Cave Bear. Session 422's prototype made to run every frame, on the
// people's loop (RAGDOLLS, tickRagdolls in 32-people.js, which calls R.step and R.apply): 31 points (hips, spine, neck, head and
// a nose past it, three tail joints and the tail's end, four legs of four bones and a paw's end, and a keel of chest and belly
// below the back); the torso box braced rigid, deeper than it is wide, so the body does not come to rest on its belly;
// the head may not fold back through the shoulders nor the tail onto the back; each leg joint bends only the way it juts at rest
// (the elbow and the hock back, the carpus and the stifle forward). The hips, spine and neck drop and roll to one side at random
// and the lower legs kick the other way, and the deaths end on the flank (Session 427's devlog says how). Prototype: docs/prototypes/ragdoll-creatures.png.
const _crd1=new THREE.Vector3(),_crd2=new THREE.Vector3(),_crd3=new THREE.Vector3(),_crdq1=new THREE.Quaternion(),_crdq2=new THREE.Quaternion(),_crdm=new THREE.Matrix4();
function creatureRagdollStart(rig,push,opts){
  const B=rig&&rig.B;if(!B||!B.hips||!B.phR||!B.tail3||rig.spider||rig.k.dragon||rig.k.horse||!opts||!opts.ground)return null;
  for(const r of RAGDOLLS)if(r.rig===rig)RAGDOLLS.delete(r);
  const top=rig.root.parent||rig.root;top.updateMatrixWorld(true);
  const O=top.getWorldPosition(new THREE.Vector3()),V=(x,y,z)=>new THREE.Vector3(x||0,y||0,z||0),W=b=>b.getWorldPosition(V());
  // S905 (F2a) — a beast drawn K times its tuned size (rig.drawK: the beasts of #187 drawn to the taller man, SCALE.BEAST) falls in
  // its tuned size, its points and its size divided by K, and is drawn K times as large (R.K, in the ground and in creatureRagdollApply):
  // the same fall it was tuned on (S632's falls), only larger. 1 for every other beast
  const K=rig.drawK||1,s=(rig.root.getWorldScale(V()).y||1)/K;
  // an end point past a bone with no child: f of its own length on from its parent, in the bone's own frame
  const endOff=(b,f)=>{const p=W(b),q=W(b.parent);return b.worldToLocal(V().copy(p).addScaledVector(V().subVectors(p,q),f));};
  // the keel: the chest and the belly hang below the back, so the trunk is deeper than it is wide and does not rest on its belly
  const bw=rig.k.bulk||1;
  const J=[['hips',B.hips],['spine',B.spine],['neck',B.neck],['head',B.head],['nose',B.head,endOff(B.head,1.1)],['tail1',B.tail1],['tail2',B.tail2],['tail3',B.tail3],['tailE',B.tail3,endOff(B.tail3,1)],
    ['chest',B.spine,V(0,-.11*bw,0)],['belly',B.hips,V(0,-.1*bw,.14)]];
  for(const K of ['L','R'])J.push(['sh'+K,B['sh'+K]],['el'+K,B['el'+K]],['wr'+K,B['wr'+K]],['pf'+K,B['pf'+K]],['pfE'+K,B['pf'+K],endOff(B['pf'+K],.6)],
    ['th'+K,B['th'+K]],['kn'+K,B['kn'+K]],['hk'+K,B['hk'+K]],['ph'+K,B['ph'+K]],['phE'+K,B['ph'+K],endOff(B['ph'+K],.6)]);
  const I={},P=J.map(([n,b,off],i)=>{I[n]=i;const w=b.localToWorld(off?off.clone():V()).sub(O).divideScalar(K);return {p:w,q:w.clone(),b,off,sx:0,sz:0};});
  const L=(a,b,min)=>min?[I[a],I[b],P[I[a]].p.distanceTo(P[I[b]].p)*min,1]:[I[a],I[b],P[I[a]].p.distanceTo(P[I[b]].p),0];
  const C=[['spine','neck'],['neck','head'],['head','nose'],['neck','nose'],['hips','tail1'],['tail1','tail2'],['tail2','tail3'],['tail3','tailE']].map(([a,b])=>L(a,b));
  for(const K of ['L','R'])[['sh','el'],['el','wr'],['wr','pf'],['pf','pfE'],['wr','pfE'],['th','kn'],['kn','hk'],['hk','ph'],['ph','phE'],['hk','phE']].forEach(([a,b])=>C.push(L(a+K,b+K)));
  const box=['hips','spine','neck','shL','shR','thL','thR','chest','belly'];
  for(let i=0;i<box.length;i++)for(let j=i+1;j<box.length;j++)C.push(L(box[i],box[j]));
  C.push(L('spine','head',.75),L('hips','tail2',.7)); // a minimum only: the neck turns, the tail swings
  const rad=J.map(([n])=>s*(n==='hips'||n==='spine'?.09*bw:n==='chest'||n==='belly'?.05:/^(sh|th)[LR]$/.test(n)?.01:n==='neck'?.08:n==='head'?.06:n==='nose'?.03:/^tail/.test(n)?.025:.028));
  const R={rig,top,O,P,I,C,rad,s,K,ground:opts.ground,solid:opts.solid||null,acc:0,t:0,quiet:0,done:false,step:creatureRagdollStep,apply:creatureRagdollApply};
  const fwd=v=>v.subVectors(P[I.neck].p,P[I.hips].p).normalize();
  // each leg's joints, below its root (a leg swings in its own plane along the body; R.LEGS limits how far out or in it may stray)
  R.LEGS=[];for(const K of ['L','R'])for(const [r,...js] of [['sh','el','wr','pf','pfE'],['th','kn','hk','ph','phE']])R.LEGS.push([I[r+K],K==='L'?1:-1,js.map(j=>I[j+K])]);
  R.H=[];for(const K of ['L','R'])for(const [a,m,c] of [['sh','el','wr'],['el','wr','pf'],['th','kn','hk'],['kn','hk','ph']]){
    const f=fwd(_crd3),A=P[I[a+K]].p,M=P[I[m+K]].p,d=_crd1.subVectors(P[I[c+K]].p,A),t=_crd2.subVectors(M,A).dot(d)/Math.max(1e-6,d.lengthSq());
    R.H.push([I[a+K],I[m+K],I[c+K],_crd2.subVectors(M,A).addScaledVector(d,-t).dot(f)>=0?1:-1]);}
  // the hips' frame: across from the right thigh to the left, forward to the neck
  R.frame=q=>{const z=fwd(_crd1),x=_crd2.subVectors(P[I.thL].p,P[I.thR].p);x.addScaledVector(z,-x.dot(z)).normalize();
    return q.setFromRotationMatrix(_crdm.makeBasis(x,_crd3.crossVectors(z,x),z));};
  R.F0inv=R.frame(new THREE.Quaternion()).invert();R.hipsQ0=B.hips.getWorldQuaternion(new THREE.Quaternion());
  R.hipsOff=W(B.hips).sub(O).addScaledVector(P[I.hips].p,-K);
  R.AIM=[['spine','neck'],['neck','head'],['head','nose'],['tail1','tail2'],['tail2','tail3'],['tail3','tailE']];
  for(const K of ['L','R'])R.AIM.push(['sh'+K,'el'+K],['el'+K,'wr'+K],['wr'+K,'pf'+K],['pf'+K,'pfE'+K],['th'+K,'kn'+K],['kn'+K,'hk'+K],['hk'+K,'ph'+K],['ph'+K,'phE'+K]);
  R.AIM=R.AIM.map(([a,c])=>[I[a],I[c]]);
  // the blow: the higher the joint the harder (it tips from the feet); the trunk drops and rolls one way, the lower legs kick the other
  const rnd=Math.random,hi=Math.max(...P.map(o=>o.p.y))||1,lat=V().crossVectors(V(0,1,0),push);if(lat.lengthSq()<1e-6)lat.set(1,0,0);lat.normalize();
  const roll=rnd()<.5?1:-1;
  const vel=P.map(o=>V().copy(push).multiplyScalar(.3+.7*Math.max(0,o.p.y/hi)).add(V((rnd()-.5)*.3,(rnd()-.5)*.2,(rnd()-.5)*.3)));
  for(const n of ['hips','spine','neck']){vel[I[n]].y-=1.0;vel[I[n]].addScaledVector(lat,roll*(1.6+rnd()*.6));}
  for(const K of ['L','R'])for(const n of ['wr','pf','hk','ph'])vel[I[n+K]].addScaledVector(lat,-roll*(1.1+rnd()*.5));
  P.forEach((o,i)=>o.q.copy(o.p).addScaledVector(vel[i],-RD_DT));
  R.lat=lat;R.roll=roll;
  rig.deadPosed=true; // tickCreatures leaves the bones to the fall
  rig.mesh.frustumCulled=false;
  RAGDOLLS.add(R);return R;
}
function creatureRagdollStep(R){
  const {P,C,O,H}=R;
  // once it is down (.8 s) the air drags harder, so the braces' small fights die out and it comes to rest
  const dm=R.t<.8?.995:.9;
  // S505 — a body still upright from .35 s to 1.2 s is turned on over the side it rolls, a little each step (the back one way, the keel
  // the other): in about one fall in a hundred and fifty the
  // trunk's roll was spent against the legs folding under, and the wolf came to rest standing on them (CI's beastfall, up .97)
  if(R.t>.35&&R.t<1.2){const z=_crd1.subVectors(P[R.I.neck].p,P[R.I.hips].p).normalize(),x=_crd2.subVectors(P[R.I.thL].p,P[R.I.thR].p);x.addScaledVector(z,-x.dot(z)).normalize();
  // S632 — at Michael's larger sizes (A on #187) a bigger body falls slower against the same gravity and push, and came to rest standing
  // in 3 Wolf falls of 400 and 7 Dire Wolf falls (the Cave Bear already 7 at 1.35); it is now turned while it stands past .6 (was .8),
  // twice as hard: 0 in 400 for the Wolf, the Snow Wolf and the Ash Hound, 1 for the Dire Wolf and the bear
    if(_crd3.crossVectors(z,x).y>.6){R.tipped=(R.tipped||0)+1;for(const n of ['hips','spine','neck','chest','belly'])P[R.I[n]].q.addScaledVector(R.lat,(n==='chest'||n==='belly'?1:-1)*R.roll*R.s*2.4*RD_DT);}}
  for(const o of P){const vx=(o.p.x-o.q.x)*dm,vy=(o.p.y-o.q.y)*dm,vz=(o.p.z-o.q.z)*dm;o.q.copy(o.p);o.sx=o.p.x;o.sz=o.p.z;o.sy=o.p.y;o.w0=o.w;o.w=false;o.p.x+=vx;o.p.y+=vy-9.8*RD_DT*RD_DT;o.p.z+=vz;}
  for(let it=0;it<10;it++){
    for(const [a,b,len,min] of C){const pa=P[a].p,pb=P[b].p,d=_crd1.subVectors(pb,pa),l=d.length()||1e-6;if(min&&l>=len)continue;const k=(l-len)/l*.5;pa.addScaledVector(d,k);pb.addScaledVector(d,-k);}
    // a leg joint across its limb's line, the wrong way along the body, is set back onto it
    const f=_crd3.subVectors(P[R.I.neck].p,P[R.I.hips].p).normalize();
    for(const [a,m,c,sign] of H){const A=P[a].p,M=P[m].p,d=_crd1.subVectors(P[c].p,A),t=_crd2.subVectors(M,A).dot(d)/Math.max(1e-6,d.lengthSq());
      const k=_crd2.subVectors(M,A).addScaledVector(d,-t).dot(f);if(k*sign<0)M.addScaledVector(f,-k);}
    // a leg barely swings out or in at the shoulder or the hip while it falls: without this it splays sideways and props the body
    // on its belly (once it is down the limit is let go, or it and the ground nudge the body along for ever)
    const x=_crd1.subVectors(P[R.I.thL].p,P[R.I.thR].p);x.addScaledVector(f,-x.dot(f)).normalize();
    if(R.t<.8)for(const [r,sd,js] of R.LEGS){const rp=P[r].p;for(const j of js){const p=P[j].p,d=_crd2.subVectors(p,rp),l=d.length(),lat=d.dot(x)*sd,lim=.3*l;
      if(lat>lim)p.addScaledVector(x,-(lat-lim)*sd);else if(lat<-lim)p.addScaledVector(x,(-lim-lat)*sd);}}
    for(let i=0;i<P.length;i++){const o=P[i],gy=(R.ground(O.x+o.p.x*R.K,O.z+o.p.z*R.K)-O.y)/R.K+R.rad[i];
      if(o.p.y<gy){o.p.y=gy;o.q.x=o.p.x-(o.p.x-o.q.x)*.55;o.q.z=o.p.z-(o.p.z-o.q.z)*.55;if(o.q.y<o.p.y)o.q.y=o.p.y;
        // S482: the people's floor grip (S466): a point on the ground creeping slower than RD_GRIP.floor a step is held where
        // the step began; without it one wolf death in eighty crept sideways on its raised foreleg past the four-second cap
        if(Math.abs(o.p.x-o.sx)+Math.abs(o.p.z-o.sz)<RD_GRIP.floor*R.s){o.p.x=o.q.x=o.sx;o.p.z=o.q.z=o.sz;}}}
    // S1091: the people's wall (S466): a point the wall stopped last step is held in every pass, not the last two only, and held
    // in height too when it barely moves; without it a head leaning on a tree was driven into it and shoved back, step after step,
    // and the Dire Wolf and the boar lay rocking against it past the four-second cap
    // S1132: and a held point never rises, though it may always fall (at half its pace, the wall's rub). Held in height whenever it
    // moved less than RD_GRIP.wall, a point at rest on a wall never fell (gravity is 2.7 mm a step), and a rise the bones gave it was
    // kept as half a velocity every step, so a Cave Bear killed over Hearthwick's well, 30 of its 31 points inside the column,
    // climbed it to 12 and hung there at 10.5, quiet (QA's 3.49, S1128)
    if(R.solid)for(const o of P)if((it>=8||o.w0)&&R.solid(O.x+o.p.x*R.K,O.z+o.p.z*R.K)&&!R.solid(O.x+o.sx*R.K,O.z+o.sz*R.K)){o.p.x=o.q.x=o.sx;o.p.z=o.q.z=o.sz;o.w=true;
      const vy=o.p.y-o.sy;if(vy>=0)o.p.y=o.q.y=o.sy;else o.q.y=o.p.y-vy*.5;}
  }
}
function creatureRagdollApply(R){
  const {P,O}=R,B=R.rig.B;
  const d=R.frame(_crdq1).multiply(R.F0inv);
  const hw=_crd1.copy(R.hipsOff).applyQuaternion(d).addScaledVector(P[R.I.hips].p,R.K).add(O);B.hips.parent.updateMatrixWorld(true);
  B.hips.position.copy(B.hips.parent.worldToLocal(hw));d.multiply(R.hipsQ0);B.hips.parent.getWorldQuaternion(_crdq2);B.hips.quaternion.copy(_crdq2.invert().multiply(d));B.hips.updateMatrixWorld(true);
  for(const [a,c] of R.AIM){const o=P[a],t=P[c],b=o.b;b.updateMatrixWorld(true);
    const from=b.getWorldPosition(_crd1),cur=(t.b===b?b.localToWorld(_crd2.copy(t.off)):t.b.getWorldPosition(_crd2)).sub(from),want=_crd3.copy(t.p).multiplyScalar(R.K).add(O).sub(from);
    if(cur.lengthSq()<1e-8||want.lengthSq()<1e-8)continue;
    _crdq1.setFromUnitVectors(cur.normalize(),want.normalize());b.getWorldQuaternion(_crdq2);_crdq1.multiply(_crdq2);b.parent.getWorldQuaternion(_crdq2);b.quaternion.copy(_crdq2.invert().multiply(_crdq1));b.updateMatrixWorld(true);}
}
function wgCycle(w){const a=w.trot||0,b=w.gallop||0;return a+b>.001?(a*WG.TROT.cycle+b*WG.GALLOP.cycle)/(a+b):WG.TROT.cycle;}
// every wolf (and spider, tickSpider) in the active scene, each frame: the stride is driven by how far the creature moved (its logical
// position, so the lunge's forward lurch does not step the feet), trot below WG.GALLOP.on body-lengths a second
function tickCreatures(dt,now){
  for(const rig of WOLF_RIGS){
    const g=rig.root.parent;
    if(!g||!g.parent){WOLF_RIGS.delete(rig);try{rig.mesh.material.dispose();}catch(e){}continue;} // the geometry is the kind's, shared
    if(g.parent!==scene||!g.visible)continue;
    const e=rig.e;
    if(e&&e.dead){if(!rig.deadPosed){rig.deadPosed=true;rig.wing=.3;rig.flap=-1.2;if(rig.spider)sgApply(rig,sgDead(rig.k));else wgApply(rig,wgDead());}continue;}
    if(rig.geoLo){const cd=Math.hypot(CAM.position.x-g.position.x,CAM.position.z-g.position.z);
      const lod=rig.lod?(cd>WOLF_LOD.near?1:0):(cd>WOLF_LOD.far?1:0);
      if(lod!==rig.lod){rig.lod=lod;rig.mesh.geometry=lod?rig.geoLo:rig.geoHi;}}
    if(rig.spider){tickSpider(rig,g,e,dt,now);continue;}
    const x=e?e.x:g.position.x,z=e?e.z:g.position.z;
    let d=rig.lx==null?0:Math.hypot(x-rig.lx,z-rig.lz);rig.lx=x;rig.lz=z;if(d>1.5)d=0;
    const s=rig.root.scale.x*(g.scale.x||1);
    // S213 — turning on the spot steps round: the heading's change counts as ground covered by the paws, a quarter of a
    // body-length out from the middle, so a wolf that swings to face you treads round instead of pivoting on planted feet
    const d0=d;let om=0,lx=0,lz=0;
    {const q=g.quaternion,yw=Math.atan2(2*(q.x*q.z+q.w*q.y),1-2*(q.x*q.x+q.y*q.y));if(rig.lyaw!=null){let dy=yw-rig.lyaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));if(Math.abs(dy)<1.2){d+=Math.abs(dy)*.25*s;om=dy;}}
      if(d0>0&&rig.px!=null){const mx=x-rig.px,mz=z-rig.pz,c=Math.cos(yw),n=Math.sin(yw);lx=mx*c-mz*n;lz=mx*n+mz*c;}rig.lyaw=yw;}
    rig.px=x;rig.pz=z;
    const spd=dt>0?d/dt:0,kv=1-Math.exp(-dt/.15);
    rig.v+=(spd-rig.v)*kv;
    // Session 1556: the way it moves in its own frame, and its turn, smoothed as the pace is. A pack wolf closing on its flank point
    // goes sideways while it faces you, an archer backs off, and a body that turns on the spot treads round: before, every paw swept
    // straight back under the body whatever the way. Each hip's way over the ground is the body's way plus the turn's at that hip
    if(!rig.vl)rig.vl=[0,0,0];if(dt>0){const iv=1/dt;rig.vl[0]+=(lx*iv-rig.vl[0])*kv;rig.vl[1]+=(lz*iv-rig.vl[1])*kv;rig.vl[2]+=(om*iv-rig.vl[2])*kv;}
    WG_U=null;if(rig.v>.02){const [vx,vz,w]=rig.vl,U=rig.U||(rig.U=[[0,1],[0,1],[0,1],[0,1]]),hx=(rig.k.bulk||1)*.076*s,fz=.17*s,bz=-.22*s;
      [[hx,fz],[-hx,fz],[hx,bz],[-hx,bz]].forEach(([hx2,hz],i)=>{let ux=(vx+w*hz)/rig.v,uz=(vz-w*hx2)/rig.v;const m=Math.hypot(ux,uz);if(m>1.3){ux*=1.3/m;uz*=1.3/m;}U[i][0]=ux;U[i][1]=uz;});WG_U=U;}
    WG_LK=rig.k.legK||1;WG_L=wolfLegs(rig.k); // S262 — this kind's legs for the poses below (reset after the loop)
    // S905 (F2a) — a beast drawn larger (rig.drawK, SCALE.BEAST) breaks into a gallop at the pace it did at its tuned size, so a
    // Dire Wolf still gallops at its chase; its paws stay planted (the phase below reads the size it is drawn at)
    {const sg=s/(rig.drawK||1);if(!rig.gallop&&rig.v/(sg*WG_LK)>WG.GALLOP.on)rig.gallop=true;else if(rig.gallop&&rig.v/(sg*WG_LK)<WG.GALLOP.back)rig.gallop=false;}
    rig.phase=(rig.phase+d/(wgCycle(rig.w)*s*WG_LK))%1;
    const mode=rig.v>.06?(rig.gallop?'gallop':'trot'):'stand';const k=1-Math.exp(-dt/.12);
    for(const m in rig.w)rig.w[m]+=((m===mode?1:0)-rig.w[m])*k;
    const t=now/1000+rig.t0;const out=wgZero();let tot=0;
    for(const m in rig.w){const wm=rig.w[m];if(wm<.001)continue;tot+=wm;const p=m==='stand'?wgStand(t):wgStride(m==='gallop'?WG.GALLOP:WG.TROT,rig.phase,t,m==='gallop');
      WG.JOINTS.forEach(j=>{const a=out[j],b=p[j];a[0]+=b[0]*wm;a[1]+=b[1]*wm;a[2]+=b[2]*wm;});out.drop+=p.drop*wm;}
    if(tot>0){WG.JOINTS.forEach(j=>{const a=out[j];a[0]/=tot;a[1]/=tot;a[2]/=tot;});out.drop/=tot;}
    const w=e?(e._wind||0):0,st=e&&e._lunge!=null?Math.sin(Math.max(0,e._lunge)/.3*Math.PI):0;
    if(w>0||st>0)wgAttack(w,st,out);
    if(e&&(e.master||rig._bpK||typeof bossPhased==='function'&&bossPhased(e)))wgBossPose(rig,e,out,dt);if(e&&e.dragon&&(e._sweep||rig._swT0!=null))wgTailSweep(rig,e,out); /* S2936 — the tail sweep's coil and whip; S2866 — a master beast rears on its hind legs, comes down, stands winded, lowers its head to charge; S2877 — the Faolchú and a world dragon too, as the rules phase them */
    if(rig.B.wingL){const roused=e&&(e.alert||e._agg)?1:0,bp=rig._bpK&&rig._bpW?rig._bpW.m:null,DW=WG_WING_REAR[bp]||null;
      rig.wing=(rig.wing||0)+((DW?roused+(DW[0]-roused)*rig._bpK:roused)-(rig.wing||0))*(1-Math.exp(-dt/(DW?.15:.5)));rig.flap=((rig.flap||0)+dt*6.5*(DW?1+(DW[1]-1)*rig._bpK:1))%(Math.PI*2);rig.wDroop=(rig.wDroop||0)+((bp==='open'?rig._bpK:0)-(rig.wDroop||0))*(1-Math.exp(-dt/WG_WING_DROOP.tau));if(rig.wDroop<.002)rig.wDroop=0;} /* S2881 — a dragon's wings in its rear: spread and beating hard going up and in the slam, half-folded and slow standing winded (WG_WING_REAR) */
    if(e&&e.wild&&BEAST_GRAZE[rig.name])wgGraze(rig,e,out,dt,t); /* S3129 — a grazing beast crops the grass */
    if(rig===MOUNT.rig)wgHopTuck(rig,out); /* S3066 — the legs folded over a rail */
    wgApply(rig,out);
  }
  WG_L=WOLF_LEGS;WG_LK=1;WG_U=null;
  if(hcOn())hcTick(now); // S1202 (F4) — the wolves' kit bodies follow their drivers
  try{caravanStringTick();}catch(e){console.warn('caravan string',e);} /* S2648 */
}
// Session 2648 — the Caravan's string (*Festivals on the Calendar, III* §3: "the caravan's string on the square from 6:00 to 18:00 (pack-beasts
// and bales …)"; owed since S2351). While the caravan-master stands (CARAVAN, 87-world-quests.js: an Aurennais town keeping the Caravan, 6 to
// 18, not occupied, you within LANTERN_NEAR), 2 to 4 pack camels stand nose to tail behind them, away from the square's middle, the line
// across that way and centred behind the keeper, CSTR.back m out and CSTR.gap m apart. How many by the town and the year; each camel keyed
// `caravan:<site>:<year>:<i>`. A spot inside a solid steps out along the keeper's line, 1 m at a time, up to CSTR.step times. Out with the
// keeper. The new look only (the kit's bodies): the old look's driver has no camel of its own
const CSTR={back:3.6,gap:3.3,step:6,slide:4};
let CSTRING=null; /* {key, groups:[]} */
function caravanStringOut(){if(!CSTRING)return;for(const g of CSTRING.groups)if(g.parent)g.parent.remove(g);if(CSTRING.rope&&CSTRING.rope.parent)CSTRING.rope.parent.remove(CSTRING.rope);CSTRING=null;}
// Session 2652 — the string tied nose to tail (owed by S2648): a lead rope from each camel's halter ring (the kit's packcamel wears a halter
// since this session, P.bridle's `halter`, its ring under the chin; reinsBit finds it) to the root of the tail of the camel it follows; the
// first in the line, the one led, has none. One mesh for the string's ropes (1 draw), a tube of CROPE.sides round CROPE.n segments each,
// sagging by CROPE.sag of its span, laid again every frame from the posed bones while both bodies are the kit's and within its middle
// level; a rope whose ends are not both drawn is folded to a point. In the first camel's frame, so no world coordinate reaches the GPU
// Session 2832: a slack rope rests on the ground (CROPE.lie, its middle's height off it) when the string couches, never through it
const CROPE={n:16,sides:5,r:.011,sag:.14,up:.12,lie:.07,col:0x6e5a3e};
let CROPE_MAT=null;
function caravanRopeMesh(k){const n=CROPE.n,s=CROPE.sides,V=k*(n+1)*s,g=new THREE.BufferGeometry(),I=[];
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(V*3),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(V*3),3));
  for(let r=0;r<k;r++)for(let i=0;i<n;i++)for(let j=0;j<s;j++){const a=(r*(n+1)+i)*s,j1=(j+1)%s;I.push(a+j,a+j1,a+s+j,a+j1,a+s+j1,a+s+j);}g.setIndex(I);
  const M=CROPE_MAT||(CROPE_MAT=new THREE.MeshStandardMaterial({color:CROPE.col,roughness:.95,metalness:0}));
  const m=new THREE.Mesh(g,M);m.name='caravanRopes';m.castShadow=true;m.frustumCulled=false;m.userData.ends=[];return m;}
const _CR={a:new THREE.Vector3(),b:new THREE.Vector3(),c:new THREE.Vector3(),p:new THREE.Vector3(),t:new THREE.Vector3(),u:new THREE.Vector3(),v:new THREE.Vector3(),o:new THREE.Vector3()};
function caravanRopeTick(){const S=CSTRING,m=S&&S.rope;if(!m)return;const G=S.groups,P=m.geometry.attributes.position,N=m.geometry.attributes.normal,n=CROPE.n,s=CROPE.sides,X=_CR,o=m.position;
  m.userData.ends.length=0;
  for(let r=0;r<G.length-1;r++){const f=G[r].children[0]&&G[r].children[0].userData.rig,l=G[r+1].children[0]&&G[r+1].children[0].userData.rig,b0=r*(n+1)*s;
    const lt=l&&l.hc&&l.hc.C&&l.hc.C.byName&&l.hc.C.byName.tail0,ok=f&&f.hc&&f.hc.L<2&&l.hc&&l.hc.L<2&&lt&&reinsBit(f,X.a,X.c);
    if(!ok){for(let i=0;i<(n+1)*s;i++){P.setXYZ(b0+i,0,0,0);N.setXYZ(b0+i,0,1,0);}m.userData.ends.push(null);continue;}
    lt.getWorldPosition(X.b);X.b.y+=CROPE.up;const span=X.a.distanceTo(X.b);m.userData.ends.push([X.a.clone(),X.b.clone()]);
    X.t.subVectors(X.b,X.a).normalize();X.u.set(0,1,0).cross(X.t);if(X.u.lengthSq()<1e-6)X.u.set(1,0,0);X.u.normalize();X.v.crossVectors(X.t,X.u);
    for(let i=0;i<=n;i++){const q=i/n;X.p.lerpVectors(X.a,X.b,q);X.p.y-=CROPE.sag*span*4*q*(1-q);if(typeof worldH==='function')X.p.y=Math.max(X.p.y,worldH(X.p.x,X.p.z)+CROPE.lie);X.p.sub(o);
      for(let j=0;j<s;j++){const th=j/s*Math.PI*2,cx=Math.cos(th),sy=Math.sin(th);X.o.copy(X.u).multiplyScalar(cx).addScaledVector(X.v,sy);
        const k=b0+i*s+j;P.setXYZ(k,X.p.x+X.o.x*CROPE.r,X.p.y+X.o.y*CROPE.r,X.p.z+X.o.z*CROPE.r);N.setXYZ(k,X.o.x,X.o.y,X.o.z);}}}
  P.needsUpdate=true;N.needsUpdate=true;}
function caravanStringSpots(C){const n0=C.npc&&C.npc.g;if(!n0)return [];const s=C.site,kx=n0.position.x,kz=n0.position.z;
  let dx=kx-s.x,dz=kz-s.z;const dl=Math.hypot(dx,dz)||1;dx/=dl;dz/=dl;const key=s.id+':'+C.year,n=2+animalHash('caravanstring:'+key)%3,out=[];
  const solid=(x,z)=>typeof solidAt==='function'&&!!solidAt(x,z);
  // Session 2832: the whole string moves together off a solid, so the line stays straight nose to tail: slid along its line up to
  // CSTR.slide first, then stepped in a metre at a time; each its own way only if no common place clears them all
  const at=(i,k,sl)=>{const t=(i-(n-1)/2)*CSTR.gap+sl;return [kx+dx*(CSTR.back-k)-dz*t,kz+dz*(CSTR.back-k)+dx*t];},bad=(x,z)=>solid(x,z)||solid(x+dz*1.4,z-dx*1.4)||solid(x-dz*1.4,z+dx*1.4);
  let K=-1,SL=0;for(let k=0;k<=CSTR.step&&K<0;k++)for(let j=0;j<=2*CSTR.slide&&K<0;j++){const sl=(j%2?1:-1)*Math.ceil(j/2)*.5;let ok=true;
    for(let i=0;i<n&&ok;i++){const p=at(i,k,sl);if(bad(p[0],p[1]))ok=false;}if(ok){K=k;SL=sl;}}
  for(let i=0;i<n;i++){let k=K;if(k<0){k=0;while(k<CSTR.step&&bad(...at(i,k,0)))k++;}const p=at(i,k,SL);out.push({x:p[0],z:p[1],ry:Math.atan2(-dz,dx)});}
  return out;}
// Session 2687: the string couches while the caravan trades (S2686's couch): down from 7:00 and up again by 17:00, each camel a seeded
// 0 to 40 minutes later down and earlier up, so they kneel one by one; standing the hour the caravan comes in and the hour it packs
// Session 2703: and goes down and up by the kit's kneel (forequarters first, hips first up) over CCOUCH.kneel game minutes (a second each),
// read off the clock (rig.couchK, 0 standing to 1 couched), so a paused game or a dropped frame never leaves it half down
// Session 2706: eight minutes, with the kit's rest on the knees (KNEEL.rest) between the halves, so each half keeps its three seconds
const CCOUCH={from:7,to:17,stagger:40,kneel:8};
function caravanCouch(){const S=CSTRING;if(!S)return;const h=typeof gameHour==='function'?gameHour():12;
  S.groups.forEach((g,i)=>{const rig=g.children[0]&&g.children[0].userData.rig;if(!rig)return;const off=(animalHash('couch:'+S.key+':'+i)%(CCOUCH.stagger+1))/60;
    const k=Math.max(0,Math.min(1,(h-CCOUCH.from-off)*60/CCOUCH.kneel,(CCOUCH.to-off-h)*60/CCOUCH.kneel));rig.couchK=k;rig.couch=k>0;});}
function caravanStringTick(){const C=typeof CARAVAN!=='undefined'?CARAVAN:null;
  if(!C||!C.npc||!hcOn()||typeof scene==='undefined'){caravanStringOut();return;}
  const key=C.site.id+':'+C.year;if(CSTRING&&CSTRING.key!==key)caravanStringOut();if(CSTRING){caravanCouch();caravanRopeTick();return;}
  const groups=[];caravanStringSpots(C).forEach((P,i)=>{const rg=buildAnimal('Pack Camel','caravan:'+key+':'+i,'aurenne');if(!rg)return;const g=new THREE.Group();g.add(rg.root);
    g.position.set(P.x,typeof worldH==='function'?worldH(P.x,P.z):0,P.z);g.rotation.y=P.ry;g.userData.caravanString=i;scene.add(g);groups.push(g);});
  CSTRING={key,groups,rope:null};caravanCouch();if(groups.length>1){const m=caravanRopeMesh(groups.length-1);m.position.copy(groups[0].position);scene.add(m);CSTRING.rope=m;}}

// ── The spider on the shape kit (backlog H.4, Session 169): the second family, built the way the wolf is ──
// A cephalothorax and a hairy abdomen, eight legs of three bones each (a hip that swings the leg round, a femur that
// rises from it, a tibia that comes down to the ground: the knee stands up above the body, as a spider's does), fangs,
// palps and a cluster of eyes. The legs are placed by IK: the hip turns the leg towards its foot, then two-bone IK in
// that plane with the knee up. It walks on the spider's alternating tetrapods (L1 R2 L3 R4, then the other four), each
// foot planted while it carries the body. One bake per kind, shared; each spider its own skeleton and material.
const SPIDER_KINDS={
  'Spider':{coat:0x2a2230,band:0x6a4a3a,belly:0x3a3040,mark:0xb09060,eye:0xff2200},
  // S224 — the Sand Scorpion (Michael's answer B on Session 214, as shown): the spider's legs and gait in sand, a long flat
  // plated abdomen, two pincers on the fang bones, and a jointed tail on a bone of its own curling over the back to a sting
  'Sand Scorpion':{coat:0xb89a58,band:0x8a6e38,belly:0xd8c890,mark:0x6a5028,eye:0x202020,scorpion:true},
  // S236 — the Bog Crawler, a giant water bug (Michael's answer B on Session 225): flat and oval, mud-brown with pale
  // flecks, wing covers crossing at the tail, a short beak; the raptorial forelegs held up on the fang bones (a femur and
  // a hooked tibia that closes on it), and it walks on the other four legs in diagonal pairs, the hind pair paddles
  'Bog Crawler':{coat:0x4a4230,band:0x2a2418,belly:0x3a3424,mark:0x7a6a48,eye:0x7a8a38,bug:true,H:.12,
    legs:[[.2,.04,.06,.24,.25,.36],[.2,-.22,-.76,.28,.36,.5]]}
};
// the legs: hip position on the cephalothorax (x, z), the rest angle the leg points out at (0 = straight out to the side,
// + forwards), and the femur and tibia lengths
const SPIDER_LEGS=[[.075,.085,.75,.22,.3],[.085,.03,.28,.24,.3],[.085,-.025,-.2,.23,.29],[.075,-.08,-.62,.25,.32]];
const SPIDER_H=.2,SPIDER_REACH=.36;
// S236 — each kind may carry its own legs ([x, z, rest angle, femur, tibia, reach]) and body height; the spider's by default
const spLegs=k=>(k&&k.legs)||SPIDER_LEGS,spH=k=>(k&&k.H)||SPIDER_H;
const SPIDER_GEO=new Map();
// S236 — the water bug's foreleg, from the fang bone (+x side; mirrored): the knee raised forward, the tibia folding back
// and down to a hook; axis() is the fold's hinge, across the femur and the tibia
const BUG_ARM={knee:[.14,.2,.12],tip:[-.08,-.12,.16],claw:[-.12,-.16,.12],
  axis:s=>new THREE.Vector3(s*.14,.2,.12).cross(new THREE.Vector3(-s*.08,-.12,.16)).normalize()};
function spiderSkeleton(k){
  const bones=[],B={};
  const bone=(name,parent,x,y,z)=>{const b=new THREE.Bone();b.name=name;b.position.set(x,y,z);if(parent)parent.add(b);b.userData.i=bones.length;bones.push(b);B[name]=b;return b;};
  const body=bone('body',null,0,spH(k),0);
  if(k.bug){bone('abd',body,0,.04,-.05);bone('fangL',body,.1,0,.34);bone('fangR',body,-.1,0,.34);}
  else{bone('abd',body,0,.03,-.1);bone('fangL',body,.03,-.02,.15);bone('fangR',body,-.03,-.02,.15);}
  // legs 0–3 on the spider's left (+x), 4–7 on its right; each hip's rest yaw points the leg out (and forward or back)
  spLegs(k).forEach(([x,z,ang,lf,lt],i)=>{for(const s of [1,-1]){const n=(s>0?'L':'R')+i;
    const hip=bone('hip'+n,body,s*x,0,z);hip.rotation.y=s>0?-ang:Math.PI+ang;
    const fem=bone('fem'+n,hip,0,0,0);bone('tib'+n,fem,lf,0,0);}});
  if(k.scorpion)bone('tail',B.abd,0,.06,-.33); // S224 — appended last, so the spider's own bones keep their order
  // S236 — a water bug's foreleg tibia: a bone at the knee that jack-knifes shut on the femur (the fang bone)
  if(k.bug)for(const [n,s] of [['L',1],['R',-1]])bone('hook'+n,B['fang'+n],s*BUG_ARM.knee[0],BUG_ARM.knee[1],BUG_ARM.knee[2]);
  return {bones,B,body};
}
function spiderBake(k,q){SK.q=q;try{return spiderBakeQ(k,q);}finally{SK.q=1;}}
function spiderBakeQ(k,q){
  const {bones,B,body}=spiderSkeleton(k);const parts=[];
  const part=(geo,col,b,x,y,z,fur)=>{const o=new THREE.Object3D();o.position.set(x||0,y||0,z||0);o.userData.geo=geo;o.userData.col=col;o.userData.fur=fur;b.add(o);parts.push(o);return o;};
  const C=x=>new THREE.Color(x);const coat=C(k.coat),band=C(k.band),dark=C(0x0c080c);
  // a leg segment along +x from its bone: a hairy tapered limb (SK.limb runs down -y; turned to run out along +x)
  const seg=(b,len,r0,r1,col,hair)=>{let g=SK.limb(len,r0,r1);if(hair)g=SK.bumpy(g,hair,23,len*40);const o=part(g,col,b,0,0,0,true);o.rotation.z=Math.PI/2;return o;};
  // the cephalothorax: a low shield, the head end raised a little; the abdomen a hairy egg behind it
  const bug=!!k.bug;
  if(!bug){part(SK.lathe([[0,-.13],[.07,-.12],[.11,-.07],[.12,0],[.1,.07],[.07,.12],[0,.14]],14).rotateX(Math.PI/2),coat,body,0,0,0,true).scale.set(1,.55,1);
  part(SK.ball(.07,12,8),coat,body,0,.035,.06,true).scale.set(1,.7,1.1);}
  const AB=[.152,.12,.192],AC=[0,.035,-.15]; // the abdomen's semi-axes and centre on its bone
  const scor=!!k.scorpion,sting=C(0x3a2410);
  // a rod between two points on a bone: radius r0 at a, r1 at c
  const rod=(b,a,c,r0,r1,col,fur)=>{const d=new THREE.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2]),L=d.length();const g2=SK.cyl(r1,r0,L,7);g2.translate(0,L/2,0);const o=part(g2,col,b,a[0],a[1],a[2],fur);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o;};
  if(scor){part(SK.ball(.16,14,10),coat,B.abd,AC[0],AC[1]-.02,AC[2]-.02,true).scale.set(AB[0]/.16,AB[1]*.65/.16,AB[2]*1.12/.16);
    for(let i=0;i<5;i++)part(SK.ball(.1,12,6),band,B.abd,0,AC[1]+.052-Math.abs(i-2)*.006,-.03-i*.065,true).scale.set(1.35-Math.abs(i-2)*.12,.2,.34);}
  else if(!bug)part(SK.bumpy(SK.ball(.16,14,10),.011,17,2),coat,B.abd,AC[0],AC[1],AC[2],true).scale.set(AB[0]/.16,AB[1]/.16,AB[2]/.16);
  // S236 — the water bug (the prototype's shapes, Session 225; its y less the body's height): a flat oval body narrowing
  // to the head, the two wing covers crossing at the tail on the abdomen bone, the pronotum, the head and beak, pale
  // flecks and moss on the back (the eyes are the glow mesh, buildSpider); the forelegs on the fang bones and hook bones
  if(bug){const H=spH(k),mem=C(k.belly),pale=C(k.mark),moss=C(0x4a6a2a);
    const bd=SK.ball(.3,24,14),bp=bd.attributes.position;for(let i=0;i<bp.count;i++){const zz=bp.getZ(i);bp.setX(i,bp.getX(i)*(1-.18*Math.max(0,zz/.3)));}bd.computeVertexNormals();
    part(bd,coat,body,0,.16-H,-.08,true).scale.set(.95,.32,1.45);
    for(const sd of [1,-1]){const o=part(SK.ball(.2,14,8),mem,B.abd,sd*.09,.23-H-.04,-.2+.05,true);o.rotation.y=sd*.12;o.scale.set(.85,.12,1.6);}
    part(SK.ball(.18,14,8),coat,body,0,.2-H,.2,true).scale.set(1.15,.3,.6);
    part(SK.ball(.09,12,8),coat,body,0,.17-H,.34,true).scale.set(1,.6,.9);
    rod(body,[0,.14-H,.4],[0,.08-H,.5],.03,.006,dark);
    for(let i=0;i<14;i++){const r=i<7;part(SK.ball(.03+(i%3)*.01,6,4),pale,r?B.abd:body,Math.sin(i*2.1)*.2,.245-H-(r?.04:0),-.35+i*.05+(r?.05:0)).scale.set(1.4,.15,1);}
    for(let i=0;i<6;i++)part(SK.bumpy(SK.ball(.035+(i%3)*.01,7,5),.01,9,i),moss,B.abd,Math.sin(i*2.7)*.12,.26-H-.04,-.3+Math.cos(i*1.3)*.2+.05,true);
    for(const [n,s] of [['L',1],['R',-1]]){const f=B['fang'+n],h=B['hook'+n],A=BUG_ARM,kn=[s*A.knee[0],A.knee[1],A.knee[2]];
      part(SK.ball(.042,8,6),coat,f,0,0,0,true);rod(f,[0,0,0],kn,.04,.034,coat,true);part(SK.ball(.03,8,6),dark,h,0,0,0);
      rod(h,[0,0,0],[s*A.tip[0],A.tip[1],A.tip[2]],.022,.012,coat,true);rod(h,[s*A.tip[0],A.tip[1],A.tip[2]],[s*A.claw[0],A.claw[1],A.claw[2]],.01,.003,dark);}}
  // the abdomen's markings, each set on its surface: a pale chevron of paired spots down the back
  const onAbd=(x,z)=>AC[1]+AB[1]*Math.sqrt(Math.max(0,1-(x/AB[0])**2-((z-AC[2])/AB[2])**2));
  if(!scor&&!bug)for(let i=0;i<4;i++)for(const s of [1,-1]){const x=s*(.022+i*.011),z=-.08-i*.045;const o=part(SK.ball(.016,6,4),C(k.mark),B.abd,x,onAbd(x,z)-.003,z);o.scale.set(1.8,.45,1);o.rotation.y=s*.6;}
  if(!scor&&!bug)part(SK.ball(.02,6,4),C(k.mark),B.abd,0,onAbd(0,-.03)-.004,-.03).scale.set(1,.45,1.4);
  // a scorpion's pincers on the fang bones (the fangs' spread opens them): an arm out and forward, a swollen claw, two fingers
  if(scor)for(const [n,s] of [['fangL',1],['fangR',-1]]){const f=B[n],K=1.7,P=v=>v.map(x=>x*K);const a0=[s*.01,0,0],el=[s*.11,.03,.09],wr=[s*.085,.04,.2];
    part(SK.ball(.026*K,8,6),coat,f,...P(a0),true);rod(f,P(a0),P(el),.024*K,.02*K,coat,true);part(SK.ball(.022*K,8,6),band,f,...P(el),true);rod(f,P(el),P(wr),.022*K,.026*K,coat,true);
    part(SK.ball(.045*K,12,8),coat,f,...P([s*.08,.04,.25]),true).scale.set(.85,.62,1.3);
    rod(f,P([s*.095,.04,.28]),P([s*.07,.04,.36]),.016*K,.004,sting);rod(f,P([s*.06,.035,.28]),P([s*.058,.035,.35]),.013*K,.004,sting);}
  // the tail: six segments on their own bone, arching up from the abdomen's end and over the back, a bulb and a sting
  if(scor){const T=[[0,0,0],[0,.08,-.05],[0,.18,-.06],[0,.27,-.01],[0,.33,.07],[0,.35,.16],[0,.33,.24]];
    for(let i=0;i<T.length;i++){const r=.046-i*.0025;part(SK.ball(r,10,8),i%2?band:coat,B.tail,T[i][0],T[i][1],T[i][2],true).scale.set(1,.95,1.1);if(i)rod(B.tail,T[i-1],T[i],r+.002,r,coat,true);}
    part(SK.ball(.04,10,8),C(k.mark),B.tail,0,.3,.29,true).scale.set(1,.9,1.25);rod(B.tail,[0,.29,.31],[0,.22,.35],.014,.002,sting);}
  // fangs: a stout chelicera each with a curved dark fang; palps in front
  for(const [n,s] of [['fangL',1],['fangR',-1]]){if(scor||bug)break;const f=B[n];part(SK.limb(.07,.024,.017),coat,f,0,0,0,true).rotation.x=-.25;
    const t=part(SK.cone(.01,.045,5),dark,f,0,-.075,.02);t.rotation.x=Math.PI+.6;
    const p=part(SK.limb(.09,.012,.009),band,body,s*.05,-.01,.15,true);p.rotation.set(-.9,0,-s*.5);}
  // eyes: two large at the front, six small around them (the glow is its own unlit mesh on the body)
  if(q>=1&&!bug)for(const [x,y,z,r] of [[.018,.07,.12,.014],[-.018,.07,.12,.014],[.04,.068,.105,.009],[-.04,.068,.105,.009],[.03,.08,.09,.008],[-.03,.08,.09,.008],[.012,.082,.1,.007],[-.012,.082,.1,.007]])part(SK.ball(r,6,4),dark,body,x,y,z);
  // the legs: femur and tibia, hairy, a pale band at each joint, dark at the tip
  if(!bug)SPIDER_LEGS.forEach(([x,z,ang,lf,lt],i)=>{for(const s of [1,-1]){const n=(s>0?'L':'R')+i;
    part(SK.ball(.028,7,5),band,B['hip'+n],0,0,0,true);
    seg(B['fem'+n],lf,.024,.018,coat,.004);
    part(SK.ball(.021,7,5),band,B['tib'+n],0,0,0,true);
    seg(B['tib'+n],lt*.62,.018,.013,coat,.003).position.x=0;
    const ta=seg(B['tib'+n],lt*.4,.012,.007,band,0);ta.position.x=lt*.6;
    part(SK.ball(.009,5,4),dark,B['tib'+n],lt,0,0);}});
  // S236 — the water bug's walking legs: smooth, a dark knee, the hind pair's tibia a flattened paddle fringed pale
  if(bug)spLegs(k).forEach(([x,z,ang,lf,lt],i)=>{for(const s of [1,-1]){const n=(s>0?'L':'R')+i,r=i?.026:.024;
    part(SK.ball(r*1.1,7,5),coat,B['hip'+n],0,0,0,true);seg(B['fem'+n],lf,r,r*.8,coat,0);
    part(SK.ball(r*.95,7,5),band,B['tib'+n],0,0,0);seg(B['tib'+n],lt,r*.8,r*.35,coat,0).position.x=0;
    if(i)part(SK.ball(.06,8,6),C(k.mark),B['tib'+n],lt*.62,0,0).scale.set(1.7,.9,.22);}});
  // bake, the fur counter-shaded: the back a shade darker, the underside lighter, the leg joints banded
  const pos=[],nor=[],col=[],idx=[],si=[],sw=[],PR=[];const m=new THREE.Matrix4(),nm=new THREE.Matrix3(),v=new THREE.Vector3(),nn=new THREE.Vector3();let base=0;
  const bel=C(k.belly),tmp=new THREE.Color(),sad=C(k.coat).multiplyScalar(.7);
  body.updateMatrixWorld(true);
  for(const o of parts){o.updateMatrix();m.multiplyMatrices(o.parent.matrixWorld,o.matrix);nm.getNormalMatrix(m);const geo=o.userData.geo,c=o.userData.col,bi=o.parent.userData.i;const pa=geo.attributes.position,na=geo.attributes.normal;
    for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(m);pos.push(v.x,v.y,v.z);nn.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();nor.push(nn.x,nn.y,nn.z);
      tmp.copy(c);if(o.userData.fur){if(nn.y>0)tmp.lerp(sad,Math.min(1,nn.y)*.5);else tmp.lerp(bel,Math.min(1,-nn.y*1.3)*.6);}
      col.push(tmp.r,tmp.g,tmp.b);si.push(bi,0,0,0);sw.push(1,0,0,0);}
    if(geo.index){const ia=geo.index;for(let i=0;i<ia.count;i++)idx.push(ia.getX(i)+base);}else for(let i=0;i<pa.count;i++)idx.push(i+base);
    PR.push([base,pa.count]);base+=pa.count;geo.dispose();}
  personAO(pos,nor,col,PR); // S270 — as the wolf family's
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));geo.setIndex(idx);
  geo.computeBoundingSphere();geo.boundingSphere.radius+=.2;
  return {geo,tris:idx.length/3};
}
function spiderGeo(name,q){const key=name+'|'+q;let r=SPIDER_GEO.get(key);if(!r){r=spiderBake(SPIDER_KINDS[name],q);SPIDER_GEO.set(key,r);}return r;}
function buildSpider(name,scale){
  const k=SPIDER_KINDS[name];const hi=spiderGeo(name,1),lo=spiderGeo(name,WOLF_LOD.q);
  const {bones,B,body}=spiderSkeleton(k);
  const mat=WOLF_MAT.clone();
  const mesh=new THREE.SkinnedMesh(hi.geo,mat);mesh.add(body);mesh.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(bones));
  mesh.castShadow=true;mesh.receiveShadow=false;
  // bone matrices local to the mesh, as buildPerson's and buildWolf's
  mesh.bindMode='detached';mesh.bindMatrix.identity();mesh.bindMatrixInverse.identity();
  {const sk=mesh.skeleton,mats=bones.map(()=>new THREE.Matrix4()),off=new THREE.Matrix4();
    sk.update=function(){for(let i=0;i<bones.length;i++){const b=bones[i];b.updateMatrix();const p=b.parent&&b.parent.isBone?mats[b.parent.userData.i]:null;
      if(p)mats[i].multiplyMatrices(p,b.matrix);else mats[i].copy(b.matrix);off.multiplyMatrices(mats[i],this.boneInverses[i]);off.toArray(this.boneMatrices,i*16);}
      if(this.boneTexture)this.boneTexture.needsUpdate=true;};}
  // the eyes shine: the two big ones and the six small, one unlit mesh on the body
  {const P=[],I=[];const pts=[[.018,.07,.123,.013],[-.018,.07,.123,.013],[.04,.068,.108,.008],[-.04,.068,.108,.008],[.03,.08,.093,.007],[-.03,.08,.093,.007],[.012,.082,.103,.006],[-.012,.082,.103,.006]];
    if(k.bug)pts.splice(0,8,[.085,.08,.375,.036],[-.085,.08,.375,.036]);
    for(const [x,y,z,r] of pts){const g1=new THREE.SphereGeometry(r,5,4),a=g1.attributes.position.array,ix=g1.index.array,n0=P.length/3;for(let i=0;i<a.length;i+=3)P.push(a[i]+x,a[i+1]+y,a[i+2]+z);for(let i=0;i<ix.length;i++)I.push(ix[i]+n0);g1.dispose();}
    const eg=new THREE.BufferGeometry();eg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));eg.setIndex(I);body.add(new THREE.Mesh(eg,new THREE.MeshBasicMaterial({color:k.eye})));}
  const root=new THREE.Group();root.add(mesh);root.scale.setScalar(scale||1);
  const rig={spider:true,hookAx:{},root,mesh,B,k,name,geoHi:hi.geo,geoLo:lo.geo,tris:hi.tris,trisLo:lo.tris,lod:0,w:{stand:1,walk:0,run:0},run:false,phase:Math.random(),v:0,lx:null,lz:null,t0:Math.random()*20,e:null,deadPosed:false};
  root.userData.rig=rig;WOLF_RIGS.add(rig);
  return rig;
}
// ── the spider's motion ──
// SG.D: each foot on the ground for this share of the stride; the two tetrapods half a stride apart
// SG.RUN: the chase, a longer stride with the feet down for less of it, blended in past RUN.on body-lengths a second
const SG={S:.16,D:.55,LIFT:.07,RUN:{S:.3,D:.4,LIFT:.1,on:1.6,off:1.2},
  group:i=>((i>>1)+(i&1))%2 // leg i (0–7: L0 R0 L1 R1 …): L0 R1 L2 R3 in one tetrapod, the rest in the other
};
SG.cycle=SG.S/SG.D;SG.RUN.cycle=SG.RUN.S/SG.RUN.D;
const sgCycle=w=>{const a=w.walk||0,b=w.run||0;return a+b>.001?(a*SG.cycle+b*SG.RUN.cycle)/(a+b):SG.cycle;};
// the rest foot of each leg in the body's frame, on the ground: out along its rest yaw by SPIDER_REACH
// (S236: per kind, from its legs; a leg's own reach if it gives one. A water bug's four walking feet L0 R0 L1 R1 fall into
// SG.group's diagonal pairs, L0 R1 and R0 L1)
const SP_FEET=new Map();
function spiderFeet(k){const legs=spLegs(k);let out=SP_FEET.get(legs);if(out)return out;out=[];
  legs.forEach(([x,z,ang,lf,lt,rc],i)=>{const R=rc||SPIDER_REACH;for(const s of [1,-1]){const yaw=s>0?-ang:Math.PI+ang;out.push({s,i,n:(s>0?'L':'R')+i,hx:s*x,hz:z,fx:s*x+Math.cos(yaw)*R,fz:z-Math.sin(yaw)*R});}});
  SP_FEET.set(legs,out);return out;}
const SPIDER_FEET=spiderFeet(null);
// hip yaw, femur and tibia angles that put leg L's foot at (fx, fy, fz) in the body's frame, with the knee up
function sgLeg(L,fx,fy,fz,lf,lt){const dx=fx-L.hx,dz=fz-L.hz,dy=fy;const yaw=Math.atan2(-dz,dx);const r=Math.hypot(dx,dz);
  const d=Math.max(Math.abs(lf-lt)+1e-4,Math.min(Math.hypot(r,dy),lf+lt-1e-4));const ph=Math.atan2(dy,r);
  const al=Math.acos(Math.max(-1,Math.min(1,(lf*lf+d*d-lt*lt)/(2*lf*d))));const t1=ph+al;const kx=lf*Math.cos(t1),ky=lf*Math.sin(t1);
  const t2=Math.atan2(dy-ky,r-kx)-t1;return [yaw,t1,t2];}
// a pose: per leg [yaw,t1,t2], the body's drop, the fangs' spread, the abdomen's tilt; feet given as offsets from rest
function sgPose(feet,drop,fang,abd,K){const LG=spLegs(K),H=spH(K);const legs=spiderFeet(K).map((L,k)=>{const f=feet[k];const lg=LG[L.i];return sgLeg(L,L.fx+f[0],-H+drop+f[1],L.fz+f[2],lg[3],lg[4]);});return {legs,drop,fang,abd};}
function sgStand(t,K){const b=Math.sin(t*1.3);return sgPose(spiderFeet(K).map(()=>[0,0,0]),.004*b,.05+.05*Math.max(0,Math.sin(t*.7)),.04*b,K);}
function sgStride(ph,t,G,K){G=G||SG;const h=G.S/2;const a=Math.PI*2*ph;
  const feet=spiderFeet(K).map((L,k)=>{const u=((ph+.5*SG.group(k))%1+1)%1;if(u<G.D)return [0,0,h-G.S*u/G.D];const s=(u-G.D)/(1-G.D),e=s*s*(3-2*s);return [0,G.LIFT*Math.sin(Math.PI*s),-h+G.S*e];});
  return sgPose(feet,(G===SG?.012:.03)+.006*Math.cos(a*2),.05,.03*Math.sin(a*2),K);}
// the attack: winding up, it rears, the front legs rising off the ground and the fangs spreading; the strike drops it forward
function sgAttack(w,s,P,K){
  // S236 — a water bug keeps its feet and rises a little on them, the forelegs opening wide, then lunges and snaps them shut
  if(K&&K.bug){const q=sgPose(spiderFeet(K).map(()=>[0,0,-.03*w]),-.03*w*(1-s)+.03*s,.1+1.1*w*(1-s)-.5*s,-.12*w,K);const k=Math.min(1,Math.max(w,s));
    P.legs=P.legs.map((l,i)=>l.map((x,j)=>x+(q.legs[i][j]-x)*k));P.drop+=(q.drop-P.drop)*k;P.fang+=(q.fang-P.fang)*k;P.abd+=(q.abd-P.abd)*k;return P;}
  const feet=SPIDER_FEET.map(L=>L.i===0?[0,.2*w*(1-s)+.02*s,.06*w+.12*s]:L.i===1?[0,.05*w*(1-s),.03*s]:[0,0,-.03*w]);
  const q=sgPose(feet,-.035*w*(1-s)+.03*s,.1+.5*w*(1-s)+.2*s,-.15*w);const k=Math.min(1,Math.max(w,s));
  P.legs=P.legs.map((l,i)=>l.map((x,j)=>x+(q.legs[i][j]-x)*k));P.drop+=(q.drop-P.drop)*k;P.fang+=(q.fang-P.fang)*k;P.abd+=(q.abd-P.abd)*k;return P;}
// dead: the legs curl in under the body
function sgDead(K){const LG=spLegs(K);return {legs:spiderFeet(K).map(L=>[L.s>0?-LG[L.i][2]:Math.PI+LG[L.i][2],-.5,-2.2]),drop:K&&K.bug?.06:.1,fang:K&&K.bug?-.5:.2,abd:-.1};}
function sgApply(rig,P){const B=rig.B,K=rig.k;spiderFeet(K).forEach((L,k)=>{const [y,t1,t2]=P.legs[k];B['hip'+L.n].rotation.y=y;B['fem'+L.n].rotation.z=t1;B['tib'+L.n].rotation.z=t2;});
  B.body.position.y=spH(K)-P.drop;B.abd.rotation.x=P.abd;
  // S236 — a water bug's fang is its foreleg: open raises the femur and swings the hooked tibia out; shut folds it in
  if(B.hookL){const o=P.fang;for(const [n,s] of [['L',1],['R',-1]]){B['fang'+n].rotation.set(-.5*o,0,0);B['hook'+n].quaternion.setFromAxisAngle(rig.hookAx[n]||(rig.hookAx[n]=BUG_ARM.axis(s)),-1.2*o);}}
  else{B.fangL.rotation.set(-P.fang*.4,0,P.fang);B.fangR.rotation.set(-P.fang*.4,0,-P.fang);}
  if(B.tail)B.tail.rotation.x=P.tail||0;}
function tickSpider(rig,g,e,dt,now){
  const x=e?e.x:g.position.x,z=e?e.z:g.position.z;
  let d=rig.lx==null?0:Math.hypot(x-rig.lx,z-rig.lz);rig.lx=x;rig.lz=z;if(d>1.5)d=0;
  const s=rig.root.scale.x*(g.scale.x||1),spd=dt>0?d/dt:0;rig.v+=(spd-rig.v)*(1-Math.exp(-dt/.12));
  if(!rig.run&&rig.v/s>SG.RUN.on)rig.run=true;else if(rig.run&&rig.v/s<SG.RUN.off)rig.run=false;
  rig.phase=(rig.phase+d/(sgCycle(rig.w)*s))%1;
  const mode=rig.v>.05?(rig.run?'run':'walk'):'stand';const k=1-Math.exp(-dt/.1);for(const m in rig.w)rig.w[m]+=((m===mode?1:0)-rig.w[m])*k;
  const t=now/1000+rig.t0;let P=null,tot=0;
  // blend the motions by weight; a hip's yaw is taken the short way round
  for(const m in rig.w){const wm=rig.w[m];if(wm<.001)continue;const q=m==='stand'?sgStand(t,rig.k):sgStride(rig.phase,t,m==='run'?SG.RUN:SG,rig.k);tot+=wm;
    if(!P){P={legs:q.legs.map(l=>l.map(x=>x*wm)),drop:q.drop*wm,fang:q.fang*wm,abd:q.abd*wm,ref:q.legs};continue;}
    q.legs.forEach((l,i)=>l.forEach((x,j)=>{let y=x;if(j===0){const r=P.ref[i][0];while(y-r>Math.PI)y-=Math.PI*2;while(r-y>Math.PI)y+=Math.PI*2;}P.legs[i][j]+=y*wm;}));P.drop+=q.drop*wm;P.fang+=q.fang*wm;P.abd+=q.abd*wm;}
  P.legs=P.legs.map(l=>l.map(x=>x/tot));P.drop/=tot;P.fang/=tot;P.abd/=tot;
  const w=e?(e._wind||0):0,st=e&&e._lunge!=null?Math.sin(Math.max(0,e._lunge)/.3*Math.PI):0;
  if(w>0||st>0)sgAttack(w,st,P,rig.k);
  if(rig.B.tail)P.tail=.06*Math.sin(t*1.7)-.35*w*(1-st)+.9*st; // S224 — a scorpion's tail sways, cocks back through the wind-up and strikes over its head
  sgApply(rig,P);
}
// ═══ THE WOLVES AS PLANS (v80 S1202, card F4) ════════════════════════════════════════════════════════════════════════════
// On the new look the Wolf, the Snow Wolf and the Dire Wolf wear the creature kit's body (docs/prototypes/levelup/creatures.js,
// the bodies builder's; loaded as vendor/creatures.builder.js, window.HC, made by scripts/creatures_bundle.py): its flesh grown
// round its own 33 bones, a hide and nine shells of fur. As the people do, the old rig stays underneath as the driver: buildWolf
// still builds the wolf's 24 bones, tickCreatures still poses them (stand, trot, gallop, the wind-up and the lunge), the ragdoll
// still throws them (creatureRagdollStep), and the kit's skeleton copies the driver's joints each frame (hcPose), so every motion
// the game has today reaches the new body with no code of its own. The kit's own gait engine is not used: the paws follow the
// driver's, so where they plant is where the driver's plant. Three levels by the eye's distance:
//   0, under HC_BODY.near: the hide and its fur;
//   1, to HC_BODY.mid: the hide and its ears, without the fur's nine shells (each as many triangles as the hide) or the bits under
//      HC_BODY.small across (claws, nose, eyes): three draw calls;
//   2, beyond: the driver's own body and its distant copy, as before.
// The shadow is always the driver's (the kit's meshes cast none), so the shadow pass is as it was. The body is the kind's plan with
// its colours (the Snow Wolf's pale coat, the Dire Wolf's near black on the heavier Ironwolf), its genome rolled from the foe's id
// (`wolf:<id>`, the co-op rule's place and index), never Math.random; a wolf with no id yet (the inspector's) takes its kind's name.
// Built one at a time, the nearest first, after the world's loading and never in the same frame as a person (HBODY.last, shared).
// The boar and the Cave Bear (Session 1251) wear theirs on the same driver: the kit's wild boar in its own coat, and its bear (the
// Frostreach) in the Cave Bear's brown. The bear's legs are plantigrade, three joints to the driver's four: its paw takes the driver's
// paw and the driver's wrist and hock move nothing of it (hcMap); a tail shorter than the driver's three joints takes the first.
// The coach's two horses (Session 1273) wear the kit's horse (Session 1261's, heavier) in their own coats, the mane in the saddle's
// tone, on the same driver. They are no foes, so a horse's genome is keyed by the coach's road and its place in the team (rig.hcKey,
// `coach:<road>:<i>`, set by buildCoachLine), and the two of a team are two bodies.
// The Ash Hound (Session 1274) is the kit's own `ashhound`: the wolf leaner and ash-grey, its eyes lit, and the old body's embers along
// the back as a broken seam of ember in its hide (the kit's glow, which takes the tell's red over it as any hide does).
// The Spider (Session 1319) wears the kit's giant spider (OG-041: pale, thorned, egg sacs under the abdomen) on its own driver, the
// spider's 28 bones (buildSpider; posed by tickSpider and sgApply, curled in death by sgDead). Its body and abdomen copy the driver's
// (hcSpMap: body to spine0, abd to tail0); its eight legs are the kit's own solve (HC.footAt) on a foot set where the driver's foot is
// now, counted from each one's rest: the kit's rest foot plus how far the driver's has moved from its own, in the driver's root, so a
// planted foot stays planted and a lifted one lifts as high. It stands at the driver's footprint (W's scale makes the kit's eight rest
// feet as far from their middle as the driver's, ~0.34 of the kit's size), its body a little higher than the driver's. Its flesh is
// grown at twice the kit's cell (K.cell, 0.028 to the kit's 0.014): 21,000 triangles and about a quarter of a second to build, where
// the kit's own is 86,000 and 1.6 s, which would be a stutter on the frame it was built in. Its genome is keyed `wolf:<id>` as a wolf's.
// The Sand Scorpion (Session 1325) wears the kit's Dunescorpion (OG-030, OG-085: four pairs of legs, pincers on jointed arms, a tail of
// seven joints to a sting) on the same spider driver and the same foot solve. Its driver has one tail bone, which sways, cocks back
// through the wind-up and strikes over the head (tickSpider's P.tail): that turn is spread over the kit's seven tail joints, a seventh
// and a half each, so the jointed tail curls as one. Its pincers are the driver's fangs: their spread (P.fang, lifted and out) turns
// the kit's shoulders as it turns the fang bones (hcScorp). Its body copies the driver's; the driver's abdomen, which is the kit's
// spine, moves nothing. Grown at a cell of 0.02: 15,000 triangles, ~125 ms.
// The Bog Crawler (Session 1337) wears the kit's water bug (Session 1336's `bogcrawler`: flat and oval, four walking legs, the raptorial
// forelegs as arms) on the same spider driver and foot solve, its two leg pairs on the driver's two. Its forelegs are the driver's fang
// and hook bones: the femur takes the fang's lift about the body's side axis, and the tibia the hook's fold about its own hinge, the
// femur's line crossed with the tibia's, as the driver's BUG_ARM.axis is (hcBug).
// Session 1324: the spider's middle level is one mesh. Near, it is the hide and 33 bits (thorns along each leg, egg sacs, eyes, fangs),
// 34 draw calls; at the middle level the hide and the 27 bits that are not small were 28. Those 28 are now baked into one skinned mesh
// on the kit's skeleton (HC_KINDS' merge; people's hbMerge, each bit on the bone it hangs from), made the first time the spider comes
// to the middle level, in a material of its own (the wind-up's red and the kill's darkening are its alone). The wolves, the boar, the
// bear and the horses keep theirs: three draw calls, and the Ash Hound's ember seam is the hide's own shader, which the bake would lose.
// The dragon wears the kit's own dragon since Session 1348 (hcWings: its wings and tail).
// Session 1342: the Faolchú (the boss and its lesser kin) wears the kit's own Faolchú, with both pairs of arms from its seam, over the
// Dire Wolf's rig it is driven by. buildFaolchuMesh names it (rig.hcKind; a boss is otherwise never dressed) and hands over its sigil
// material (rig.sigil), whose colour the phases set: the kit's seam takes it, at the plan's own brightness (hcPose).
// Session 1561: within the near level the fur is thinned past HC_BODY.furAll (QA, S1558: a kit wolf near was ~250k triangles, nine shells
// over a 23–27k hide, and six close by took a frame from 0.89 M to 2.43 M). Past 6 m a 3 cm coat is four pixels deep, so three shells
// draw it: the first (the densest, at the skin), the middle and the last (the tips' outline), as hcThin keeps them.
const HC_BODY={on:true,near:12,mid:40,build:44,furAll:6,small:.03,ms:0,n:0,slice:8,job:null,worst:0,frames:0};
const HC_RIGS=new Set();
// the game's kinds and the kit's plans: a kind's own colours over the plan's (the kit's palettes are sRGB triples)
// Session 1364: the goblin's (OG-041's crouched frame, Michael's folklore goblin of 27 Sep: green). The kit's spine, neck and head already
// carry its hunch, which the driver's goblin poses add again (pwGoblin: the spine 0.38 forward, the neck and head back to keep the face up),
// so that much is taken off the driver's turns before they are copied (hcPose); its hide in the driver's green (buildFoe: 0x7a9a4a to 0x5a7a3a)
const HC_GOB_REST={spine:[.38,0,0],neck:[-.32,0,0],head:[-.06,0,0]};
const HC_GOB_COAT={coat:0x6a8a42,saddle:0x4e6a30,belly:0x86a058,skin:0x72924a};
// Session 1378: the trolls' (OG-041's hunched cave troll, Session 926, with its lashed-on armour and the game's maul, Session 1378), in the
// game's hides by where they live (FOE_DRESS: skin to skin2; the moss on what faces the sky the forest's deeper, the frost troll's rime)
// and its eyes in the driver's colour; the driver stands upright, so nothing is taken off its turns
// Session 1371: the golem's (Session 1175: OG-018's mossy golem, hewn blocks on the skeleton's frame), sized by its stature as the
// Skeleton is, since it stands upright; its eyes lit the game's rune-blue (FOE_DRESS: 0x6ab0ff) at the plan's own size
// Session 1375: the gargoyle's (Session 956: OG-018's stone Gargoyle, the goblin's crouched frame with stone bat wings, horns and a tail),
// sized by its legs as the goblin is, its eyes the driver's ember (0xff5020), set out from under the heavy brow (glowAt) where the plan's
// small grey ones are lost; its wings and tail posed by hcGarg from the driver's fold
// Session 1429: the ghosts' (Session 1177's wraith, Session 1428's phantom: no legs, a robe floating clear of the ground, the long clawed
// arms). The kit's plan already stands in the hunting stance the driver's pwWraith gives (Michael's B on #158), so that stance is taken
// off the driver's turns before they are copied, as the goblin's hunch is; what is left is its sway, the claws' flex and a blow's swing
const HC_WRAITH_REST={spine:[.42,0,0],neck:[.22,0,0],head:[-.42,0,0],shL:[-1.8,0,.08],shR:[-1.74,0,-.08],elL:[-.3,0,.04],elR:[-.3,0,-.04],wrL:[.28,0,0],wrR:[.28,0,0]};
const HC_TROLL_COAT={cave:{coat:0x6e7a5c,saddle:0x5a664c,belly:0x7e8a6c,skin:0x646e54},forest:{coat:0x5a6e40,saddle:0x4a5a34,belly:0x6a7e50,skin:0x52643a,moss:0x34501a},
  frost:{coat:0xaebac2,saddle:0x96a4ae,belly:0xc0cad0,skin:0xa2aeb6,moss:0xe0e4e8}};
const HC_KINDS={'Wolf':{plan:'wolf'},'Snow Wolf':{plan:'wolf',own:true},'Dire Wolf':{plan:'ironwolf',own:true},'Boar':{plan:'boar'},'Cave Bear':{plan:'bear',own:true,ik:true},'Frost Wraith Bear':{plan:'frostbear',own:true,ik:true},'Blight Boar':{plan:'blightboar',own:true},'Stag of Shadows':{plan:'shadowstag',own:true,ik:true}, /* S1933 — a failing gate's corrupted animals (OG-088, #1201 B), on the Cave Bear's, the Boar's and the Elderstag's drivers (gateCorruptBody) */
  'Ash Hound':{plan:'ashhound'},'Horse':{plan:'horse',own:true,ik:true},'Grey Horse':{plan:'horse',own:true,ik:true},'Riding Horse':{plan:'horse',own:true,ik:true,coatOf:'Horse',saddle:{at:.36,len:.6},bridle:{}},'Grey Riding Horse':{plan:'horse',own:true,ik:true,coatOf:'Grey Horse',saddle:{at:.36,len:.6},bridle:{}},'Mule':{plan:'mule',ik:true},'Riding Mule':{plan:'ridingmule',ik:true},'Riding Reindeer':{plan:'ridingreindeer',ik:true},'Riding Camel':{plan:'ridingcamel',ik:true}, /* S3021 — your own beast's tack (MOUNT_TACK, 10-player.js) */
  
  'Spider':{plan:'spider',own:true,spider:true,cell:.028,merge:true},'Sand Scorpion':{plan:'dunescorpion',own:true,spider:true,cell:.02,merge:true},
  'Bog Crawler':{plan:'bogcrawler',own:true,spider:true,cell:.018,merge:true},'Faolchú':{plan:'faolchu',own:true,cell:.03,unhunch:true,arms:true},
  'Dragon':{plan:'dragon',own:true,cell:.11,wings:true,sway:true},
  'Skeleton':{plan:'skeleton',own:true,person:true,glow:[.5,.75,1],gear:{kind:'sword',arm:0,side:-1,len:.7,w:.05,rise:-40,splay:.1,notches:5}},
  'Skeleton (spear)':{plan:'skeleton',own:true,person:true,glow:[.5,.75,1],gear:{kind:'spear',arm:0,side:-1,len:1.75,r:.017,head:.17,grip:.32,rise:72,splay:.05}},
  'Goblin':{plan:'goblin',own:true,person:true,cell:.05,merge:true,ik:true,rest:HC_GOB_REST,coat:HC_GOB_COAT,gear:{kind:'sword',arm:0,side:-1,len:.24,w:.036,rise:-35,splay:.05,notches:3}},
  'Goblin Slinger':{plan:'goblin',own:true,person:true,cell:.05,merge:true,ik:true,rest:HC_GOB_REST,coat:HC_GOB_COAT,gear:null},
  'Cave Troll':{plan:'troll',own:true,person:true,merge:true,ik:true,coat:HC_TROLL_COAT.cave,eye:0xd0a020,gear:'plan'},
  'Forest Troll':{plan:'troll',own:true,person:true,merge:true,ik:true,coat:HC_TROLL_COAT.forest,eye:0xd8b030,gear:'plan'},
  'Frost Troll':{plan:'troll',own:true,person:true,merge:true,ik:true,coat:HC_TROLL_COAT.frost,eye:0x70b0ff,gear:'plan'},
  'Golem':{plan:'golem',own:true,person:true,merge:true,ik:true,tall:true,glow:[.42,.69,1],glowR:.02},
  'Gargoyle':{plan:'gargoyle',own:true,person:true,merge:true,ik:true,glow:[1,.31,.13],glowR:.032,glowAt:{f:.8,up:.55,out:.5},garg:true},
  'Wraith':{plan:'wraith',own:true,person:true,legless:true,rest:HC_WRAITH_REST},'Phantom':{plan:'phantom',own:true,person:true,legless:true,rest:HC_WRAITH_REST},
  'Wraith (failing)':{plan:'failingwraith',own:true,person:true,legless:true,rest:HC_WRAITH_REST,arms:true,float:.05}, /* S1866 — its hem is 15% longer, so it rides 5 cm higher, clear of the floor */
  'Deer':{plan:'deer',ik:true},'Hind':{plan:'deer',own:true,ik:true,bare:true},'Red Fox':{plan:'redfox'},'Brown Hare':{plan:'brownhare'},'Badger':{plan:'badger'},'Otter':{plan:'otter'},'Cow':{plan:'cow',ik:true},'Sheep':{plan:'sheep',ik:true},'Goat':{plan:'goat',ik:true},'Ox':{plan:'ox',ik:true},'Yoked Ox':{plan:'yokedox',ik:true},'Donkey':{plan:'donkey',ik:true},'Pack Mule':{plan:'packmule',ik:true},'Camel':{plan:'camel',ik:true},'Pack Camel':{plan:'packcamel',ik:true},'Reindeer':{plan:'reindeer',ik:true},'Highland Yak':{plan:'yak',ik:true},'Giant Goat':{plan:'giantgoat',ik:true},'Elderstag':{plan:'stag',ik:true},'Gatefen Boar':{plan:'gatefenboar'},'Redspine Fox':{plan:'redspinefox'},'Hollowcat':{plan:'hollowcat'},'Greenward Stoat':{plan:'stoat'},'Icehorn':{plan:'icehorn',ik:true},'Ironpine Elk':{plan:'ironpineelk',ik:true},'Craghorn Ram':{plan:'craghornram',ik:true},'Stormlynx':{plan:'stormlynx'},'Glacial Marmot':{plan:'glacialmarmot'},'Snowleap Hare':{plan:'snowhare'},'Duneskimmer':{plan:'duneskimmer',ik:true},'Terrace Ram':{plan:'terraceram',ik:true},'Sunspire Lynx':{plan:'sunspirelynx'},'Oasis Hare':{plan:'oasishare'},'Mirage Fox':{plan:'miragefox'},'Crownstag':{plan:'crownstag',ik:true},'Spirit Stag':{plan:'spiritstag',ik:true} /* S3078 */,'Frostmane':{plan:'frostmane',ik:true},'Lanternfox':{plan:'lanternfox',night:true},'Thornrunner':{plan:'thornrunner'},'Stonejaw':{plan:'stonejaw'},
  'Shark':{plan:'reefshark',fish:true},'Whale':{plan:'stormwhale',fish:true},'Dolphin':{plan:'stormswift',fish:true},'Gull':{plan:'gull',fish:true,own:true,cell:.014},'Raven':{plan:'raven',fish:true,own:true,cell:.014},'Crow':{plan:'crow',fish:true,own:true,cell:.012},'Tawny Owl':{plan:'owl',fish:true,own:true,cell:.014},'Greylag Goose':{plan:'goose',fish:true,own:true,cell:.018},'Trout':{plan:'trout',fish:true,own:true,cell:.014},'River Pike':{plan:'riverpike',fish:true,own:true,cell:.02},'Riverjaw Salmon':{plan:'riverjaw',fish:true,own:true,cell:.02},'Coastal Tuna':{plan:'coastaltuna',fish:true,own:true,cell:.02},'Skyskimmer':{plan:'skyskimmer',fish:true,own:true,cell:.016},'Abyssal Angler':{plan:'abyssalangler',fish:true,own:true,cell:.026},'Stonefish':{plan:'stonefish',fish:true,own:true,cell:.016},'Reef Moray':{plan:'reefmoray',fish:true,own:true,cell:.018},'Blackcurrent Eel':{plan:'blackcurrenteel',fish:true,own:true,cell:.024},'Gate Eel':{plan:'gateeel',fish:true,own:true,cell:.024},'Sea Serpent':{plan:'gateeel',fish:true,own:true,cell:.016},'Starweed Ray':{plan:'starweedray',fish:true,own:true,cell:.016},'Sailfin Ray':{plan:'sailfinray',fish:true,own:true,cell:.02},'Lantern Jelly':{plan:'lanternjelly',fish:true,own:true,cell:.04},'Drifter Squid':{plan:'driftersquid',fish:true,own:true,cell:.035},'Giant Octopus':{plan:'octopus',fish:true,own:true,cell:.05},'Sea Turtle':{plan:'seaturtle',fish:true,own:true,cell:.04},'Tidecrab':{plan:'tidecrab',fish:true,own:true,cell:.02},'Grey Seal':{plan:'seal',fish:true,own:true,cell:.03},'Mire Snake':{plan:'miresnake',fish:true,own:true,cell:.016},'Lantern Beetle':{plan:'lanternbeetle',fish:true,own:true,cell:.03},'Stonecrawler':{plan:'stonecrawler',fish:true,own:true,cell:.01},'Marsh Frog':{plan:'marshfrog',fish:true,own:true,cell:.012},'Bellthroat':{plan:'bellthroat',fish:true,own:true,cell:.016},'Mossback':{plan:'mossback',fish:true,own:true,cell:.05},'Sailshell':{plan:'sailshell',fish:true,own:true,cell:.053},'Shatterhorn':{plan:'shatterhorn',fish:true,own:true,cell:.17},'Mineprowler':{plan:'mineprowler',fish:true,own:true,cell:.045},'Frostspine Lizard':{plan:'frostspinelizard',fish:true,own:true,cell:.01},'Icecrab':{plan:'icecrab',fish:true,own:true,cell:.02},'Saltspine Monitor':{plan:'saltspinemonitor',fish:true,own:true,cell:.008},'Spined Gekko':{plan:'spinedgekko',fish:true,own:true,cell:.01},'Amber Shellcrab':{plan:'ambershellcrab',fish:true,own:true,cell:.02},'Sand Wyrm':{plan:'sandwyrm',fish:true,own:true,cell:.01},'Hen':{plan:'hen',fish:true,own:true,cell:.012},'Great Heron':{plan:'heron',fish:true,own:true,cell:.016},'Crag Hawk':{plan:'craghawk',fish:true,own:true,cell:.014},'Capercaillie':{plan:'capercaillie',fish:true,own:true,cell:.016},'Skyraven':{plan:'skyraven',fish:true,own:true,cell:.014},'Stormshrike':{plan:'stormshrike',fish:true,own:true,cell:.014},'Tundra Grouse':{plan:'tundragrouse',fish:true,own:true,cell:.012},'Scarlet Ibis':{plan:'scarletibis',fish:true,own:true,cell:.016},'Cypress Stalker':{plan:'cypressstalker',fish:true,own:true,cell:.016},'Sunbeak Vulture':{plan:'sunbeakvulture',fish:true,own:true,cell:.016},'Dusk Eagle':{plan:'duskeagle',fish:true,own:true,cell:.03},'Cliffswift':{plan:'cliffswift',fish:true,own:true,cell:.01},'Glasswing Moth':{plan:'glasswingmoth',fish:true,own:true,cell:.014},'Glasswing':{plan:'glasswing',fish:true,own:true,cell:.016},'Stormplume':{plan:'stormplume',fish:true,own:true,cell:.028},'Redcrest':{plan:'redcrest',fish:true,own:true,cell:.016},'Sunfan':{plan:'sunfan',fish:true,own:true,cell:.016},'Slime':{plan:'slime',fish:true},'Slime (failing)':{plan:'failingslime',fish:true},'Slime (tine)':{plan:'magmaslime',fish:true},'Fire Elemental':{plan:'fireelemental',fish:true}};
// Session 1867 (L4, OG-073): a failing gate's skeletons, the sword's and the spear's, on the kit's failing skeleton: two more pairs of arms
// (posed by hcArms), spurs down the back, more ribs, the bones cracked and only the cracks lit white-gold. What each holds is the game's,
// as the steady one's; its sockets keep the plan's own gold (no K.glow), the colour of the cracks
// Session 1868: and its Golem on the failing golem (OG-073's Cloch form: doubled into a pair on one rig, two heads and two pairs of arms
// on a widened chest, the blocks cracked and only the cracks lit violet), its four eyes lit in the plan's violet; it stands at the driver's stature,
// as every kit body does, not the plan's 1.45
HC_KINDS['Golem (failing)']=Object.assign({},HC_KINDS.Golem,{plan:'failinggolem',glow:[.72,.32,1],arms:true});
// Session 1872: and its Gargoyle on the failing gargoyle (OG-073's Gaoth form, the only failing gargoyle the kit draws: wings half again
// the Cloch gargoyle's span, a second pair of wings behind them (hcGarg) and a second pair of clawed arms out of the shoulder blades
// (hcArms), the stone cracked and only the cracks lit a storm's blue-white); its eyes in the plan's pale blue, not the steady one's ember
HC_KINDS['Gargoyle (failing)']=Object.assign({},HC_KINDS.Gargoyle,{plan:'failinggargoyle',glow:[.55,.75,1],arms:true});
// Session 2082 (L4, OG-018: canon §9a puts gargoyles in Cloch and in Gaoth): a steady Gaoth gate's gargoyle on the kit's Gaoth gargoyle, the same
// stone body weathered pale by the wind, its moss scoured off, its horns laid flatter and its wings a quarter wider; its eyes the storm's
// blue-white, as its failing form's. A Gaoth gate holds gargoyles when it drew the ruins' roster (gateSchool's one in six)
HC_KINDS['Gargoyle (gaoth)']=Object.assign({},HC_KINDS.Gargoyle,{plan:'gaothgargoyle',glow:[.55,.75,1]});
// a gargoyle's form by its gate: the failing gargoyle in a failing or catastrophic gate (the condition shows over the school, as the
// skeleton's), else Gaoth's in a Gaoth gate, else Cloch's mossy stone (and outside a gate)
function hcGargKind(){return hcFailing()?'Gargoyle (failing)':hcGateSchool()==='gaoth'?'Gargoyle (gaoth)':'Gargoyle';}
// Session 1877: the gate's trolls, in their plan's own hide and eyes (no coat or eye of the driver's), with the troll's maul
for(const [k,plan] of [['tine','tinetroll'],['uisce','uiscetroll'],['cloch','stonetroll']])HC_KINDS['Cave Troll ('+k+')']={plan,own:true,person:true,merge:true,ik:true,gear:'plan',gearFrom:'troll'};
for(const k of ['Skeleton','Skeleton (spear)'])HC_KINDS[k.replace(/\)$/,', failing)').replace(/^Skeleton$/,'Skeleton (failing)')]=Object.assign({},HC_KINDS[k],{plan:'failingskeleton',glow:null,arms:true});
// Session 1878: and an Uisce gate's on the kit's drowned skeleton (OG-018: grey-green from the sea, weed on its bones and hanging in strands
// from its skull, spine and arms), its sockets the sea's blue, holding what the game dealt it as the steady one does
for(const k of ['Skeleton','Skeleton (spear)'])HC_KINDS[k.replace(/\)$/,', drowned)').replace(/^Skeleton$/,'Skeleton (drowned)')]=Object.assign({},HC_KINDS[k],{plan:'drownedskeleton',glow:[.35,.75,.95]});
// the driver's joints and the kit's bones they move, parents first (the kit's front legs hang on spine3, the hind on spine0)
const HC_MAP=[['hips','spine0'],['spine','spine1'],['neck','neck0'],['head','head'],['jaw','jaw'],['tail1','tail0'],['tail2','tail1'],['tail3','tail2'],
  ['shL','leg0L_0'],['elL','leg0L_1'],['wrL','leg0L_2'],['pfL','leg0L_3'],['shR','leg0R_0'],['elR','leg0R_1'],['wrR','leg0R_2'],['pfR','leg0R_3'],
  ['thL','leg1L_0'],['knL','leg1L_1'],['hkL','leg1L_2'],['phL','leg1L_3'],['thR','leg1R_0'],['knR','leg1R_1'],['hkR','leg1R_2'],['phR','leg1R_3']];
// the driver's joints and the bones of this kit body they move. A kit leg has a bone at each joint and one at the toe's tip: five on a
// wolf's or a boar's (paw …_3), four on a plantigrade's (no …_4), whose paw (…_2) takes the driver's paw, so the driver's wrist or hock
// moves nothing of it; a tail joint the kit's tail lacks is left out, and a jaw (the hare's, S1704); any other bone missing is a failure
function hcMap(by){const out=[];
  for(const [j,n] of HC_MAP){let b=by[n];const m=/^(leg\d[LR])_(\d)$/.exec(n);
    if(m&&!by[m[1]+'_4']){if(m[2]==='2')continue;if(m[2]==='3')b=by[m[1]+'_2'];}
    if(!b){if(/^tail/.test(j)||j==='jaw')continue;return n;}out.push([j,b]);}
  return out;}
// a spider's (Session 1319): its body and abdomen; the legs are set by their feet (hcSpFeet)
function hcSpMap(by,sc){const out=[];for(const [j,n] of sc?[['body','spine0']]:[['body','spine0'],['abd','tail0']]){if(!by[n])return n;out.push([j,by[n]]);}
  if(sc)for(const n of ['tail0','arm0L_0','arm0R_0'])if(!by[n])return n;return out;}
// Session 1356: a person's 17-bone driver (buildPerson's: the Skeleton foe) and the kit's biped bones it moves: its one spine bone the
// kit's first above the hips (the three over it follow), each arm and leg joint for joint (the kit's toe, …_3, has no driver's)
const HC_PMAP=[['hips','spine0'],['spine','spine1'],['neck','neck0'],['head','head'],['shL','arm0L_0'],['elL','arm0L_1'],['wrL','arm0L_2'],['shR','arm0R_0'],['elR','arm0R_1'],['wrR','arm0R_2'],
  ['thL','leg0L_0'],['knL','leg0L_1'],['anL','leg0L_2'],['thR','leg0R_0'],['knR','leg0R_1'],['anR','leg0R_2']];
// a ghost's (Session 1429, HC_KINDS' legless): the driver keeps its leg bones (its poses read them) but the kit has none to move
function hcPMap(by,legless){const out=[];for(const [j,n] of HC_PMAP){if(legless&&/^leg/.test(n))continue;if(!by[n])return n;out.push([j,by[n]]);}return out;}
function hcOn(){return HC_BODY.on&&window.OG_LOOK==='new'&&typeof HC!=='undefined';}
// a kind's plan: the kit's own, or (k.own) a copy of it in the kind's coat, saddle and belly, made once
// Session 1825 (#1046 B, Michael's B of 3 Nov: each island its own vehicles with its own animals): the coach's team by its road's island.
// The Gatelands keep the bay and the grey (Session 1273); the Mark's two are its fjord horses (the kit's horse in the Mark's dun, COATS.mark
// .horse); Aurenne's are two mules (the carpentum's team in wagons.js), on the horse's driver at nine tenths its size, as the kit's mule
// is to its horse. Keyed as before, `coach:<road>:<i>`, so a team's two are two bodies and the same two every time.
function buildCoachBeast(key,i,isle){const au=isle==='aurenne',mk=isle==='mark';
  const rg=buildWolf(au?'Mule':(i&&!mk&&(pHash(key)&1))?'Grey Horse':'Horse',au?1.44:1.6);rg.hcKey='coach:'+key+':'+i;if(ANIMAL_ISLES.includes(isle))rg.hcIsland=isle;return rg;}
// Session 1866 (backlog L4, OG-073: "failing gates change their foes"): the condition of the gate you are in, or null outside one. A gate
// is buildDungeon's own test (a cave that is no keep, lair or tutorial; 56-dungeon-build.js), and its condition makeGate's: the world's
// entry's if it names one, else the gate's seed's (gateCondRoll, 52-dungeon-gen.js). Read when a foe's driver is built, so a gate's foes
// take its form as they are made
function hcGateCond(){try{const P=currentPortal;if(activeZoneId!=='dungeon'||!P||P.tutorial||dunKeepKind(P)||fortShapeFor(P)!=='cave')return null;
  const W=(WORLD_DUNGEONS.find(e=>e.seed===P.seed)||{}).cond;return GATE_CONDS.includes(W)?W:gateCondRoll(P.seed);}catch(e){return null;}}
// a foe whose kind the kit has a failing form for wears it in a failing gate, and in a catastrophic one, which has failed further
function hcFailing(){const c=hcGateCond();return c==='failing'||c==='catastrophic';}
// Session 1877 (backlog L4, OG-018 and OG-088: each school's antibodies wear the animals of its country): the school of the gate you are in, or
// null outside one, and null in an occupied gate (its trolls came in with the goblins). The gate is hcGateCond's; its school gateSchool's
// (87-world-quests.js), read off the world's entry, so a gate's foes take its school's form as they are made
function hcGateSchool(){try{const P=currentPortal;if(hcGateCond()==null||typeof gateSchool!=='function')return null;
  const W=WORLD_DUNGEONS.find(e=>e.seed===P.seed)||P;if(gateOf(W).occupied)return null;return gateSchool(W);}catch(e){return null;}}
// a gate's cave troll by its school: Tine's basalt troll with forge-light in its cracks and Uisce's drowned-pale one (OG-018, the kit's
// tinetroll and uiscetroll), and Cloch's stone troll fused with rock (OG-088's corrupted troll, the kit's stonetroll). Any other school, and
// a cave troll outside a gate, keeps the moss-backed troll
const HC_TROLL_SCHOOL={tine:'Cave Troll (tine)',uisce:'Cave Troll (uisce)',cloch:'Cave Troll (cloch)'};
function hcTrollKind(type){return type==='Cave Troll'&&HC_TROLL_SCHOOL[hcGateSchool()]||type;}
// Session 1878 (L4, OG-018; the roster's own note, S763: "deep Uisce (its Skeleton the drowned)"): a skeleton's form by its gate, the
// failing skeleton in a failing or catastrophic gate (Session 1867, the condition shows over the school), else the drowned skeleton in an
// Uisce gate, else the steady. base is 'Skeleton' or 'Skeleton (spear)'; the form is added to its brackets
function hcSkelKind(base){const t=hcFailing()?'failing':hcGateSchool()==='uisce'?'drowned':null;return t?base.replace(/\)$|$/,m=>m?', '+t+')':' ('+t+')'):base;}
function hcPlan(name){const K=HC_KINDS[name];if(!K.own)return K.plan;const id='game:'+name;
  // a person's (Session 1356): what it holds is the game's (a sword, or a spear), not the plan's sword and shield, which no rule of the
  // Skeleton's fight has; its sockets lit in the foe's eye colour (ZONE_FOE_DEF's 0x80c0ff), as the old body's are
  // a goblin's (Session 1364): the game's rusted knife or, the slinger's, nothing; its hide in the driver's green (K.coat)
  if(!HC.PLANS[id]&&K.person){const P=HC.PLANS[K.plan],c=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255],pal=K.coat?Object.fromEntries(Object.entries(K.coat).map(([k,h])=>[k,c(h)])):null;
    // a troll's (Session 1378): the plan's own maul (gear 'plan'), and its eyes in the driver's colour (K.eye)
    HC.PLANS[id]=Object.assign({},P,K.cell?{name,cell:K.cell}:{name},pal?{palette:Object.assign({},P.palette,pal)}:{},{parts:P.parts.map(([k,o])=>k==='gear'&&K.gear!=='plan'?[k,{list:K.gear?[K.gear]:[]}]
    :k==='head'&&K.glow?[k,Object.assign({},o,{eyes:o.eyes.map(e=>Object.assign({},e,{r:K.glowR||.017,glow:1.6,color:K.glow},K.glowAt||{}))})]
    :k==='head'&&K.eye!=null?[k,Object.assign({},o,{eyes:o.eyes.map(e=>Object.assign({},e,{color:c(K.eye)}))})]:[k,o])});
    // a plan copied from another before that one took its gear (the school trolls, made from the troll before its maul, Session 1378)
    // borrows that one's gear part (K.gearFrom; Session 1877)
    if(K.gearFrom&&!HC.PLANS[id].parts.some(([k])=>k==='gear')){const G=HC.PLANS[K.gearFrom].parts.find(([k])=>k==='gear');if(G)HC.PLANS[id].parts=[...HC.PLANS[id].parts,G];}}
  // a hind (Session 1706, K.bare): the deer's plan without its antlers
  if(!HC.PLANS[id]&&(K.spider||!WOLF_KINDS[K.coatOf||name]))HC.PLANS[id]=Object.assign({},HC.PLANS[K.plan],{name,cell:K.cell},K.bare?{parts:HC.PLANS[K.plan].parts.map(([k,o])=>k==='head'?[k,Object.assign({},o,{antlers:null})]:[k,o])}:{});
  // a riding horse (Session 2291, the road's rider): the horse's coat (K.coatOf) and the kit's saddle on its back (P.saddle, the giant
  // goat's and the post hare's: a wool blanket under a leather seat and a horn), set where the rider's hips sit (K.saddle), in RIDE_TACK's colours
  // and (Session 2294) the kit's bridle on its head (P.bridle: crownpiece, browband, noseband, cheekpieces, the bit's rings and bar; K.bridle)
  if(!HC.PLANS[id]){const k=WOLF_KINDS[K.coatOf||name],c=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255],P=HC.PLANS[K.plan];
    HC.PLANS[id]=Object.assign({},P,K.cell?{cell:K.cell}:{},{name,palette:Object.assign({},P.palette,{coat:c(k.coat),saddle:c(k.saddle),belly:c(k.belly)},P.palette.mane?{mane:c(k.saddle)}:{},K.saddle?{blanket:c(RIDE_TACK.blanket),leather:c(RIDE_TACK.leather)}:{})},
      K.saddle?{parts:[...P.parts,['saddle',K.saddle],...(K.bridle?[['bridle',K.bridle]]:[])]}:{});}
  // Session 1969 (L3, OG-031: "Stonefang Wolf and Frostreach Bear as reskins of the Snow Wolf and Cave Bear"): a kind named in
  // HC_ISLE_COATS takes, on an island it names, that kit plan's own coat, saddle and belly, and on any other island keeps its own
  // (the Snow Wolf stays white in Aurenne's snow, not the lowland wolf's sand)
  if(HC.COATS&&HC_ISLE_COATS[name])for(const isle of ANIMAL_ISLES){const T=HC.COATS[isle]||(HC.COATS[isle]={}),src=HC_ISLE_COATS[name][isle],P=src&&HC.PLANS[src];
    if(!T[id])T[id]=P?{coat:P.palette.coat,saddle:P.palette.saddle,belly:P.palette.belly}:{};}
  // an own plan takes its kit plan's island coats (Session 1721: the hind the deer's, the hen and the crow their own)
  if(HC.COATS)for(const isle in HC.COATS){const T=HC.COATS[isle];if(T[K.plan]&&!T[id])T[id]=T[K.plan];}
  return id;}
// Session 1969: the Mark's two reskins (OG-031): its Snow Wolf the kit's Stonefang (the Ironwolf's stone grey over a near-black saddle),
// its Cave Bear the kit's own Frostreach, pale as the plan has it. The same bones and flesh; only the coat
const HC_ISLE_COATS={'Snow Wolf':{mark:'ironwolf'},'Cave Bear':{mark:'bear'}};
// Session 1969: a beast met in the open world wears its island's coat, as a wild animal has since Session 1721 (the Wolf and the Boar the
// kit's island coats, the Snow Wolf and the Cave Bear HC_ISLE_COATS). The island is read where it was made (its home), so it never
// changes as it runs; in a gate, a room or the inspector there is none. The kit's plans are the Gatelands' coats, so there it names none
// either, and a Gatelands foe's genome is the one its id alone rolls
function hcIsleOf(rig){const e=rig.e;if(!e||!e.mesh||typeof WORLD==='undefined'||!WORLD.scene||e.mesh.parent!==WORLD.scene)return null;
  try{const x=e.homeX!=null?e.homeX:e.x,z=e.homeZ!=null?e.homeZ:e.z,c=cellOf(x,z),n=nationKeyOf(c[0],c[1]);return n==='mark'||n==='aurenne'?n:null;}catch(err){return null;}}
// a wolf the kit may dress: one of HC_KINDS, on the wolf's own body (not a boss on it, unless its builder names its kind: rig.hcKind)
function hcKind(rig){return rig.hcKind||rig.name;}
function hcOk(rig){const K=HC_KINDS[hcKind(rig)];return !!K&&!K.fish&&!rig.spider===!K.spider&&(!!rig.hcKind||!rig.hunch&&!(rig.e&&rig.e.bossId));}
// its genome, keyed by its foe id (or its name)
function hcGenome(rig){const key=rig.hcKey||(HC_KINDS[hcKind(rig)].person?'foe:'+(rig.e&&rig.e.id!=null?rig.e.id:rig.g.seed):'wolf:'+(rig.e&&rig.e.id!=null?rig.e.id:rig.name));const isle=rig.hcIsland||!rig.hcKey&&hcIsleOf(rig),o=isle?{island:isle}:{};const sc=hcEliteScar(rig);if(sc)o.scar=sc;return HC.genome(hcPlan(hcKind(rig)),key,o);}
/* S2869 — the beasts' elite mark (foes and bosses B, Michael's B on #2204: "a scar"; S2859 marked the people). An elite of the kit's bodies
   (a wolf, a bear, a boar, a spider; a troll or a goblin, whose coarse hides take it faintly) is built with the kit's genome `scar`: three
   healed stripes raked across one shoulder with the coat parted along them, and a line down through the eye, on the side its id's own
   stream gives, as a person's. Only the copy built for this spawn carries it; nothing is saved, and the elite is rolled again at each spawn */
function hcEliteScar(rig){const e=rig&&rig.e;if(!e||!e.elite||e.dead)return null;return typeof seededRng==='function'&&seededRng('eliteMark',String(e.id))()<.5?'L':'R';}
// C, the kit's body when hcTick has built it a step at a time; without it (foewarm) the body is built here in one go
function hcAttach(rig,C){const tA=performance.now();
  if(!C)try{C=HC.build(hcGenome(rig));}catch(e){rig.hcFail=true;console.warn('F4: the kit could not build',rig.name,e);return;}
  const sp=!!rig.spider,sc=!!(rig.k&&rig.k.scorpion),by=C.byName,K=HC_KINDS[hcKind(rig)];let map=sp?hcSpMap(by,sc):K.person?hcPMap(by,K.legless):hcMap(by);
  // a dragon's tail (Session 1348) is the kit's ten joints at their own rest: the driver's three hang a wolf's tail (0.5 rad down in all),
  // which on the first three of ten dragged it to the ground; only the driver's side-to-side sway is spread over them (hcWings)
  if(K.sway&&typeof map!=='string')map=map.filter(([j])=>!/^tail/.test(j));if(typeof map==='string'){rig.hcFail=true;console.warn('F4: the kit\'s',rig.name,'has no bone',map);return;}
  // at the driver's size: the kit's hips (spine0) at the driver's hips' height, and over them, in the driver's root (rig.root, which
  // carries the kind's size in play); the kit's rig carries its own size (C.S)
  const B=rig.B,W=new THREE.Group();W.name='kit';const h0=by.spine0.position.clone().multiplyScalar(C.S);let f,feet=null;
  if(sp){// a spider at the driver's footprint: each kit leg (front pair first, as the driver's 0 to 3) and the driver's foot at rest,
    // in the driver's root (spiderFeet: on the ground under the body's frame); W scaled so the kit's feet lie as far from their middle
    const order=[...new Set(C.B.legs.map(L=>L.at))].sort((a,b)=>b-a),DF=spiderFeet(rig.k),LG=spLegs(rig.k);
    feet=C.B.legs.map((L,i)=>{const n=(L.side>0?'L':'R')+order.indexOf(L.at),d=DF.find(x=>x.n===n),F0=L.rest[L.rest.length-1];
      return d?{i,n,lt:LG[d.i][4],d0:new THREE.Vector3(d.fx,0,d.fz),k:new THREE.Vector3(F0.x*C.S,0,F0.z*C.S)}:null;});
    if(feet.some(x=>!x)){rig.hcFail=true;console.warn('F4: the kit\'s',rig.name,'has legs the driver lacks');return;}
    const cd=new THREE.Vector3(),ck=new THREE.Vector3();for(const F of feet){cd.add(F.d0);ck.add(F.k);}cd.divideScalar(feet.length);ck.divideScalar(feet.length);
    let sd=0,sk=0;for(const F of feet){sd+=Math.hypot(F.d0.x-cd.x,F.d0.z-cd.z);sk+=Math.hypot(F.k.x-ck.x,F.k.z-ck.z);}
    f=sd/sk;W.scale.setScalar(f);W.position.set(cd.x-ck.x*f,0,cd.z-ck.z*f);}
  // a person's (Session 1356) by its stature: the kit's head at the driver's at rest. The kit's skeleton stands on longer legs than the
  // people's rig (its hips at 0.57 of its height to the rig's 0.49), so sized by the hips it stood 11–12 cm short; its own legs reach the ground
  // A goblin's (Session 1364) by its legs: the kit's stands hunched, so its head is no measure of the driver's upright rest; its legs from
  // hip to ankle are the driver's, whose crouch they take (hcLegIK holds the ankles at the driver's)
  else if(K.person){C.root.updateMatrixWorld(true);const P=n=>by[n].getWorldPosition(new THREE.Vector3());
    f=K.ik&&!K.tall?(B.knL.position.length()+B.anL.position.length())/(P('leg0L_0').distanceTo(P('leg0L_1'))+P('leg0L_1').distanceTo(P('leg0L_2')))
      :(PW.HIPS+B.spine.position.y+B.neck.position.y+B.head.position.y)/P('head').y;W.scale.setScalar(f);W.position.set(0,0,-h0.z*f);}
  else{f=wolfHipY(rig.k)/h0.y;W.scale.setScalar(f);W.position.set(B.hips.position.x,0,B.hips.position.z-h0.z*f);}
  W.add(C.root);rig.root.add(W);HB_ATTACH_N++; /* S1492 — a corpse's search (bodyAimed) collects its bones again: the kit's skeleton hangs under the driver's */
  // a spider's feet: the kit's at rest in the driver's root, once W is placed
  if(feet){rig.root.updateMatrixWorld(true);for(const F of feet){const F0=C.B.legs[F.i].rest[C.B.legs[F.i].rest.length-1];F.k0=rig.root.worldToLocal(C.rig.localToWorld(F0.clone()));}}
  // skinned in the mesh's own frame (CLAUDE.md: bone matrices kept local; the world sits at x, z ≈ 13,000–25,000): each bone's
  // world matrix less the meshes' (all of them children of the kit's rig), in float64, times the bind as it was built
  const meshes=C.meshes,bind=meshes[0].bindMatrix.clone();
  {const inv=new THREE.Matrix4(),off=new THREE.Matrix4(),sk=C.skel;
    sk.update=function(){inv.copy(C.rig.matrixWorld).invert();const bs=this.bones;
      for(let i=0;i<bs.length;i++){off.multiplyMatrices(inv,bs[i].matrixWorld).multiply(this.boneInverses[i]).multiply(bind);off.toArray(this.boneMatrices,i*16);}
      if(this.boneTexture)this.boneTexture.needsUpdate=true;};}
  // the bits hung on the bones (B.bits): those under HC_BODY.small across are drawn near only
  const small=[];for(const {obj} of C.B.bits)obj.traverse(o=>{if(!o.isMesh)return;o.geometry.computeBoundingSphere();if(o.geometry.boundingSphere.radius*Math.max(o.scale.x,o.scale.y,o.scale.z)<HC_BODY.small)small.push(o);});
  const fur=[];for(const m of meshes){m.bindMode='detached';m.bindMatrix.identity();m.bindMatrixInverse.identity();m.castShadow=false;m.receiveShadow=true;if(/^fur/.test(m.name))fur.push(m);}
  C.root.traverse(o=>{if(o.isMesh||o.isPoints)o.castShadow=false;if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(m.onBeforeCompile!==THREE.Material.prototype.onBeforeCompile)m.clone=hbClone;});
  // the rest: the kit's bones' rest turns are the identity, as are the driver's; read both from their rest, as hbAttach does
  const keep=map.map(([j])=>B[j].quaternion.clone());map.forEach(([j])=>B[j].quaternion.identity());
  const s0=map.map(([j])=>hbRel(B[j],rig.root,new THREE.Quaternion()).invert()),t0=map.map(([,b])=>hbRel(b,W,new THREE.Quaternion()));
  map.forEach(([j],i)=>B[j].quaternion.copy(keep[i]));
  // the hips' travel: the driver's hips from their rest (the trot's bob, the crouch, the ragdoll's fall), in the driver's root,
  // into the kit's rig at f·C.S
  // the horses' hooves (HC_KINDS' ik): each leg's paw bone and its height over the driver's paw at rest, for hcLegIK
  // a goblin's (Session 1364): each ankle (…_2) over the driver's, bent at the knee and the hip
  let ik=null;if(HC_KINDS[hcKind(rig)].ik){rig.root.updateMatrixWorld(true);ik=K.person?[['anL','leg0L'],['anR','leg0R']].map(([d,l])=>
    ({d,bs:[by[l+'_1'],by[l+'_0']],end:by[l+'_2'],oy:by[l+'_2'].getWorldPosition(new THREE.Vector3()).y-B[d].getWorldPosition(new THREE.Vector3()).y}))
    :[['pfL','leg0L'],['pfR','leg0R'],['phL','leg1L'],['phR','leg1R']].map(([d,l])=>
    ({d,bs:[by[l+'_2'],by[l+'_1'],by[l+'_0']],end:by[l+'_3'],oy:by[l+'_3'].getWorldPosition(new THREE.Vector3()).y-B[d].getWorldPosition(new THREE.Vector3()).y}));}
  // a gargoyle's (Session 1375) taken with both at rest: buildFoe sets it crouched, and one woken before its body is built still was
  // when this ran, which put its ankles 5.6 cm high through its stand and its stride
  if(ik&&K.garg){const kp=map.map(([j])=>B[j].quaternion.clone()),hp=B.hips.position.clone();map.forEach(([j])=>B[j].quaternion.identity());B.hips.position.y=PW.HIPS;
    rig.root.updateMatrixWorld(true);const gy=rig.root.getWorldPosition(new THREE.Vector3()).y;
    for(const L of ik)L.oy=L.end.getWorldPosition(new THREE.Vector3()).y-gy-(B[L.d].getWorldPosition(new THREE.Vector3()).y-gy);
    map.forEach(([j],i)=>B[j].quaternion.copy(kp[i]));B.hips.position.copy(hp);rig.root.updateMatrixWorld(true);}
  const hb=sp?B.body:B.hips;
  const scorp=sc?{tail:Object.keys(by).filter(n=>/^tail\d+$/.test(n)).map(n=>by[n]),arms:[[by.arm0L_0,1],[by.arm0R_0,-1]]}:null;
  // a water bug's forelegs (Session 1337): each femur and tibia, and the tibia's hinge from the kit's rest (its bones' rest turns are the identity)
  const bug=rig.k&&rig.k.bug&&by.arm0L_2?['L','R'].map(n=>({n,fem:by['arm0'+n+'_0'],tib:by['arm0'+n+'_1'],ax:by['arm0'+n+'_1'].position.clone().cross(by['arm0'+n+'_2'].position).normalize()})):null;
  // the Faolchú's two pairs of arms (Session 1347): the kit's own list, posed by hcArms (the driver has no arm bones)
  const arms=HC_KINDS[hcKind(rig)].arms?C.B.arms.map(A=>({b:A.names.slice(0,3).map(n=>by[n]),side:A.side,ph:A.phase,sw:A.swing,pair:+A.names[0][3]})).filter(A=>!K.person||A.pair>0):null; /* S1866 — a person's first pair is the driver's own arms (HC_PMAP); only its extra pairs are posed by hcArms */
  // a dragon's wings (Session 1348): the kit's membrane wings, each arm's three bones and its fingers, posed by hcWings from the driver's
  const wings=HC_KINDS[hcKind(rig)].wings?C.B.wings.filter(W=>!W.feathered).map(W=>({side:W.side,ph:W.phase||0,arm:W.arm.map(n=>by[n]),fing:W.fingers.map(f=>by[f[0]])})):null;
  // a gargoyle's (Session 1375): the same wings, and its tail's joints
  const garg=K.garg?{wings:C.B.wings.map(W=>({side:W.side,arm:W.arm.map(n=>by[n]),fing:W.fingers.map(f=>by[f[0]]),R:W.rest||null,ph:W.pair?W.phase||0:0})),tail:Object.keys(by).filter(n=>/^tail\d+$/.test(n)).map(n=>by[n]),R:C.plan.wingRest}:null;
  const sway=K.sway?Object.keys(by).filter(n=>/^tail\d+$/.test(n)).map(n=>by[n]):null;
  rig.hc={W,C,map,s0,t0,fur,small,ik,feet,hb,scorp,bug,arms,wings,sway,garg,merge:!!HC_KINDS[hcKind(rig)].merge,unhunch:!!HC_KINDS[hcKind(rig)].unhunch,rest:K.rest?Object.entries(K.rest):null,ank:K.person&&ik?map.map(([j],i)=>/^an/.test(j)?i:-1).filter(i=>i>=0):null,glow:meshes.map(m=>m.material.userData&&m.material.userData.uGlow).filter(u=>u&&u.value&&u.value.isColor),mid:null,bits:C.B.bits.map(b=>b.obj),hide:meshes.filter(m=>!fur.includes(m)),lift:K.legless?.24*SCALE.ROOM_K-(K.float||0):0,hip0:sp?B.body.position.clone():K.person?new THREE.Vector3(0,PW.HIPS,0):new THREE.Vector3(B.hips.position.x,wolfHipY(rig.k),B.hips.position.z),pos0:by.spine0.position.clone(),k:1/(f*C.S),L:-1,drv:rig.mesh.material,em:-1};
  rig.hc.gr=hcGroundLegs(rig,by,K,W);
  if(HC_KINDS[hcKind(rig)].night)rig.hc.night=rig.hc.glow.map(u=>u.value.clone()); /* S1853 — a glow lit only at night (the Lanternfox), its full colour kept */
  if(rig.e&&!sp&&!K.person&&!hcTellGear(rig))hcJawOn(rig); /* S2210 — a beast foe's tell on its muzzle and jaw (Michael's B on #1522); a peaceful animal never tells */
  HC_BODY.ms+=performance.now()-tA;HC_BODY.n++;}
// Session 1785: the watcher (S1784, 42-zone-enemies.js' watchMake; Michael's B on #1005, as the prototype's wrongness.js has it) sits.
// The kit's own `sit` gait poses its body, not a copy of the driver's stand: the haunches down on its hocks, the forelegs straight,
// breathing on a 4.5 s cycle. It turns to keep you in front of it at the rule's 1.2 rad/s; the neck and head lead the turn by up to
// HC_SIT.lead (its share of what is left of it), so it looks round at you first and the body follows. Killed, it takes the driver's again
const HC_SIT={rate:.22,lead:.9,share:.75};
function hcSitPose(rig){const H=rig.hc,C=H.C,e=rig.e;C.gait='sit';H.sat=true;
  if(H.drop){H.W.position.y+=H.drop;H.drop=0;}
  if(rig.sitPh==null)rig.sitPh=Math.random(); /* cosmetic: the breath's phase */ rig.sitPh=(rig.sitPh+HC_SIT.rate*Math.min(.1,Math.max(0,(performance.now()-(H.sitT||performance.now()))/1000)))%1;H.sitT=performance.now();
  HC.pose(C,rig.sitPh);
  const T=typeof targetOf==='function'?targetOf(e):{x:px,z:pz};let dy=Math.atan2(T.x-e.x,T.z-e.z)-(e.combatYaw||0);dy=Math.atan2(Math.sin(dy),Math.cos(dy));
  const a=Math.max(-HC_SIT.lead,Math.min(HC_SIT.lead,dy*HC_SIT.share)),N=[...(C.B.chains.neck||[]),'head'].filter(n=>C.byName[n]);
  for(const n of N)C.byName[n].rotation.y+=a/N.length;H.lead=a;rig.gaitNow='sit';}
// Session 1853: OG-040's Lanternfox glows "at night": the kit's glow (HC_KINDS' night) at full from 19:00 to 05:00, out from 07:00 to
// 17:00, faded linearly between; read off the clock each pose (gameHour), never the frame count
function hcNightK(){const h=typeof gameHour==='function'?gameHour():12;return h>=19||h<5?1:h>=7&&h<17?0:h<7?(7-h)/2:(h-17)/2;}
// Session 2687: a camel couched (the kit's `couch`, S2686: the forelegs folded under the chest, on its chest pad) poses its own body, as the
// watcher's sit does, not a copy of the driver's stand; rig.couch is set by whoever rests it (the Caravan's string). Up again, H.sat puts
// every bone back at the stand before the copy
function hcCouchPose(rig){const H=rig.hc,C=H.C;C.gait='couch';H.sat=true;if(H.drop){H.W.position.y+=H.drop;H.drop=0;}
  C.kneel=rig.couchK!=null&&rig.couchK<1?rig.couchK:null; /* S2703 — the kit's kneel on the way down and up */HC.pose(C,0);C.kneel=null;rig.gaitNow=rig.couchK!=null&&rig.couchK<1?'kneel':'couch';}
function hcPose(rig){const H=rig.hc,B=rig.B,map=H.map,uh=H.unhunch&&rig.hunch,rs=H.rest;
  if(rig.e&&rig.e.watch&&!rig.e.dead&&!H.spider&&!H.feet){hcSitPose(rig);return;}
  if(rig.couch&&H.C.plan.gaits&&H.C.plan.gaits.includes('couch')){hcCouchPose(rig);return;}
  if(H.sat){H.sat=false;H.C.gait='stand';HC.pose(H.C,0);} /* S1785 — up from the sit: every bone back at the stand before the copy */
  if(uh){B.spine.rotation.x-=uh[0];B.neck.rotation.x-=uh[1];B.head.rotation.x-=uh[2];}
  if(rs)for(const [j,v] of rs){const r=B[j].rotation;r.x-=v[0];r.y-=v[1];r.z-=v[2];}
  const cp=i=>{const [j,b]=map[i];hbRel(B[j],rig.root,_hbq).multiply(H.s0[i]).multiply(H.t0[i]);
    if(b.parent&&b.parent.isBone){hbRel(b.parent,H.W,_hbq2).invert();b.quaternion.copy(_hbq2.multiply(_hbq));}else b.quaternion.copy(_hbq);};
  for(let i=0;i<map.length;i++)cp(i);
  H.C.byName.spine0.position.copy(_hbv.copy(H.hb.position).sub(H.hip0).multiplyScalar(H.k)).add(H.pos0);
  // Session 1557: last frame's drop on a slope (hcGround) is put back before the bend, which otherwise held the paws to the driver's
  // under a body still lowered, so they stood that much high once it rose again (the Cave Bear's toes 5 cm up on a 0.2 slope). With it
  // the Cave Bear takes the bend (HC_KINDS' ik): its legs are longer than the driver's, and its planted paws slid 0.95 m/s walking ahead
  if(H.drop){H.W.position.y+=H.drop;H.drop=0;}
  if(H.ik)hcLegIK(rig);
  // a ghost's (Session 1429): tickPeople floats the driver's root 0.35 m up for the old body's long robe; the kit's robe already clears
  // the ground, so it is set back down by that much and keeps only the bob
  if(H.lift)H.W.position.y=-H.lift/(rig.root.scale.y||1);
  // a goblin's feet (Session 1364): the IK's bend at the knee and the hip tipped them toe-up by 7 cm, so each ankle takes the driver's
  // foot again, as the copy first gave it
  if(H.ank)for(const i of H.ank)cp(i);
  if(H.gr)hcGround(rig);
  if(H.feet)hcSpFeet(rig);
  if(H.scorp)hcScorp(rig);
  if(H.bug)hcBug(rig);
  if(H.arms)hcArms(rig);
  if(H.wings)hcWings(rig);
  if(H.garg)hcGarg(rig);
  if(BEAST_GRAZE[rig.name])hcBeastGraze(rig); /* S3129 — the grazing neck, and the muzzle held to the grass */
  if(rig.thrust>0&&!rig.limp){const wb=(map.find(m=>m[0]==='wrR')||[])[1],sp=wb&&foeSpearOf(rig,H.W,wb);if(sp)foeSpearAim(rig,wb,sp);} /* S1464 — a spearman's thrust levels the kit's spear (32-people.js, foeThrust) */
  if(uh){B.spine.rotation.x+=uh[0];B.neck.rotation.x+=uh[1];B.head.rotation.x+=uh[2];}
  if(rs)for(const [j,v] of rs){const r=B[j].rotation;r.x+=v[0];r.y+=v[1];r.z+=v[2];}
  // the Faolchú's seam in the phase's colour (its sigils' red, 1,0.1,0.04, is the plan's 3.2,0.55,0.2 at a third)
  if(rig.sigil)for(const u of H.glow)u.value.copy(rig.sigil.color).multiplyScalar(3.2);
  if(H.night){const k=hcNightK();H.glow.forEach((u,i)=>u.value.copy(H.night[i]).multiplyScalar(k));}
  // the wind-up's red and the parry's gold on the driver's material, on the kit's (its eyes and claws keep their own)
  const m=rig.mesh.material;let em=m&&m.emissive?m.emissive.getHex():0;if(m!==H.drv&&m&&m.color&&m.color.getHex()===0xffdd44)em=0xb08010;
  {const tell=m===H.drv&&em&&em!==0xffaa00&&(!rig.e||rig.e._wind>0);if((tell||H.tellK)&&hcTell(rig,tell?em:0)&&tell)em=0;} /* S2192 — an armed one's tell is its weapon's (Michael's B on #1278) */
  if(em!==H.em){H.em=em;for(const o of [...H.hide,...H.fur,...(H.mid?[H.mid]:[])])for(const x of Array.isArray(o.material)?o.material:[o.material])if(x.emissive)x.emissive.setHex(em);}}
// Session 2192 (Michael's B on #1278, "the weapon's edge carries it", carried to the kit's armed people: the skeletons' swords and spears,
// the goblin's sword, the trolls' mauls): in the tell's last 0.15 s the body keeps its own colours and what it holds takes the colour, as
// a builder's foe's does (hbTell, S2092): a blade's two edges and a spear's head round its outline as thin strips, a maul's iron head in a
// skin of light a tenth larger, and the glare on its middle. Built once, from the kit's own gear (creatures.js P.gear: the blade, the
// head up +y, its flat across x). The group hangs on the gear's bone beside it, not in it, so it still shows at the middle level, where
// a merged kind's gear is baked into one mesh (hcBake) and hidden. The beasts (no gear) light their jaws (hcJawOn, S2210, #1522 B)
const HC_TELL_GEAR={sword:1,spear:1,maul:1};
function hcTellGear(rig){const H=rig.hc;if(H.gearT===undefined){H.gearT=null;H.C.root.traverse(o=>{if(!H.gearT&&HC_TELL_GEAR[o.name])H.gearT=o;});}return H.gearT;}
function hcTellBuild(g){const kind=g.name,D={g:new THREE.Group(),kind,mid:new THREE.Vector3(),look:'none'};D.g.name='tellEdge';D.g.visible=false;
  D.mat=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false});D.shell=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,side:THREE.DoubleSide});
  const parts=kind==='maul'?g.children.slice(2):g.children.slice(0,1),T=[];
  for(const o of parts){if(!o.isMesh||!o.geometry)continue;o.updateMatrix();const pa=o.geometry.attributes.position,ix=o.geometry.index,n=ix?ix.count:pa.count,v=i=>new THREE.Vector3().fromBufferAttribute(pa,ix?ix.getX(i):i).applyMatrix4(o.matrix);
    for(let i=0;i+2<n;i+=3)T.push([v(i),v(i+1),v(i+2)]);}
  let part=null;
  if(kind!=='maul'){const R=hbTellOutline(T,false);if(R){part=hbTellStrips(R,D.mat);D.look='edge';D.mid.set((R[0].lo+R[0].hi)/2,(R[0].y+R[R.length-1].y)/2,R[0].z);}}
  if(!part&&T.length){const c=new THREE.Vector3(),P=[];for(const t of T)for(const p of t)c.add(p);c.multiplyScalar(1/(T.length*3));
    for(const t of T)for(const p of t){const q=p.clone().sub(c).multiplyScalar(HB_TELL.shell).add(c);P.push(q.x,q.y,q.z);}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));part=new THREE.Mesh(geo,D.shell);part.userData.tell=1;part.castShadow=false;D.look='shell';D.mid.copy(c);}
  if(part)D.g.add(part);
  D.glare=new THREE.Sprite(new THREE.SpriteMaterial({map:hbTellTex(),color:0xffffff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
  D.glare.position.copy(D.mid);D.g.add(D.glare);D.g.position.copy(g.position);D.g.quaternion.copy(g.quaternion);D.g.scale.copy(g.scale);g.parent.add(D.g);g.userData.tell=D;return D;}
// lit by the driver's emissive; a beast with no gear lights its jaws (hcJawLight); false for a kind with neither (it glows whole, as before)
function hcTell(rig,em){const H=rig.hc,g=hcTellGear(rig);if(!g){if(!H.jaw)return false;H.tellK=hcJawLight(H.jaw,em);return true;}const D=g.userData.tell||hcTellBuild(g);H.tellD=D;H.tellK=hbTellLight(D,em);return true;}
// Session 2210 (Michael's B on #1522, "the muzzle and jaw glow"; the prototype is docs/prototypes/levelup/beasttells.js): #1278's rule
// carried to the beasts that hold nothing (the wolves, the Dire Wolf, the bears, the boars, the corrupted three, the Ash Hound). What bites
// is the weapon, so in the tell's last 0.15 s the muzzle and the jaw take the tell's colour and the rest of the hide keeps its own. The
// mask is read once from the bind pose: 1 on skin weighted to the jaw bone, and on skin weighted to the head from half the head's length
// (ahead of the eyes) growing whole by three quarters; about 2.5% of a wolf's hide. It is one attribute (aTell) on the hide and every fur
// shell (each shell is a copy of the hide's geometry), and one uniform (uTell) the hide's and the shells' shaders add to their emissive,
// at half the tell's hue (a surface, not a blade's line). A small glare (a sprite on the head bone) sits in the open mouth at 0.82 of the
// head's length, a third of its radius low. Built at attach for every beast foe (rig.e; prewarmFoes builds them too), so the shader's one variant is compiled with the body,
// never at a first bite. The far level is still the old driver, which glows whole.
const HC_JAW={eye:.5,whole:.75,hue:.5,at:.82,low:.35,size:2.4,glare:.35};
function hcJawMask(C){const B=C.B,F=B&&B.headFrame,hi=B&&B.by&&B.by.head?B.by.head.i:-1,ji=B&&B.by&&B.by.jaw?B.by.jaw.i:-1;if(!F||hi<0)return null;
  const geo=C.meshes[0].geometry,P=geo.attributes.position,SI=geo.attributes.skinIndex,SW=geo.attributes.skinWeight;if(!SI||!SW)return null;
  const a=new Float32Array(P.count),v=new THREE.Vector3();let s=0;
  for(let i=0;i<P.count;i++){let wh=0,wj=0;for(let q=0;q<4;q++){const b=SI.getComponent(i,q),w=SW.getComponent(i,q);if(b===hi)wh+=w;else if(b===ji)wj+=w;}
    if(!wh&&!wj)continue;const t=THREE.MathUtils.smoothstep(v.fromBufferAttribute(P,i).sub(F.base).dot(F.dir)/F.len,HC_JAW.eye,HC_JAW.whole);
    a[i]=Math.min(1,wj+wh*t);s+=a[i];}
  return s>0?{a,share:s/P.count}:null;}
function hcJawOn(rig){const H=rig.hc,C=H.C,M=hcJawMask(C);if(!M)return;const u={value:new THREE.Color(0,0,0)};
  for(const o of [...H.hide,...H.fur]){if(o.name!=='hide'&&!/^fur/.test(o.name))continue;const m=o.material,prev=m.onBeforeCompile,k0=m.customProgramCacheKey();
    if(o.geometry.attributes.position.count!==M.a.length)continue;o.geometry.setAttribute('aTell',new THREE.BufferAttribute(M.a,1));
    m.onBeforeCompile=function(s,r){prev.call(this,s,r);s.uniforms.uTell=u;
      s.vertexShader='attribute float aTell; varying float vTell;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vTell = aTell;');
      s.fragmentShader='uniform vec3 uTell; varying float vTell;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance += uTell * vTell;');};
    m.customProgramCacheKey=()=>k0+'|tell';m.clone=hbClone;m.needsUpdate=true;}
  const F=C.B.headFrame,hb=C.byName.head,p=F.base.clone().addScaledVector(F.dir,F.len*HC_JAW.at).addScaledVector(F.up,-F.r*HC_JAW.low).sub(C.B.by.head.p);
  const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:hbTellTex(),color:0xffffff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
  gl.name='tellGlare';gl.userData.tell=1;gl.position.copy(p);gl.scale.setScalar(F.r*HC_JAW.size);gl.visible=false;gl.castShadow=false;hb.add(gl);
  H.jaw={u,glare:gl,share:M.share};}
// the jaws lit by the driver's emissive at its height k (0 puts them out), as hbTellLight lights a blade
function hcJawLight(J,em){const r=(em>>16&255)/255,gC=(em>>8&255)/255,b=(em&255)/255,k=Math.min(1,r/.75);
  if(!k){J.u.value.setRGB(0,0,0);J.glare.visible=false;J.k=0;return 0;}
  const h=HC_JAW.hue*k;J.u.value.setRGB(h,gC/r*h,b/r*h);J.glare.material.color.setRGB(1,gC/r,b/r);J.glare.material.opacity=HC_JAW.glare*k;J.glare.visible=true;J.k=k;return k;}
// Session 1273: the kit's horse has its legs in other proportions than the driver's, so the driver's joint turns copied onto it lift a
// planted hoof up to 11 cm off the ground at the trot. Each leg is bent back onto the driver's paw height (its rest offset kept) by
// two passes of turns at its three upper joints about the body's own side axis, so the leg stays in its plane and the stride is the
// driver's; a turn is held to 0.35 rad a pass
const _hcA=new THREE.Vector3(),_hcE=new THREE.Vector3(),_hcT=new THREE.Vector3(),_hcJ=new THREE.Vector3(),_hcQ=new THREE.Quaternion(),_hcP=new THREE.Quaternion();
function hcLegIK(rig){const H=rig.hc,B=rig.B;rig.root.updateMatrixWorld(true);_hcA.set(1,0,0).transformDirection(H.W.matrixWorld);
  for(const L of H.ik)hcBend(L,B[L.d].getWorldPosition(_hcT).y+L.oy);}
// one leg (L.bs its joints, distal first; L.end its tip) bent so the tip comes to the height ty, about _hcA, the body's side axis
function hcBend(L,ty){for(let it=0;it<2;it++)for(const b of L.bs){b.updateMatrixWorld(true);b.getWorldPosition(_hcJ);L.end.getWorldPosition(_hcE);_hcT.copy(_hcE);_hcT.y=ty;
    _hcE.sub(_hcJ).projectOnPlane(_hcA);_hcT.sub(_hcJ).projectOnPlane(_hcA);if(_hcE.lengthSq()<1e-8||_hcT.lengthSq()<1e-8)continue;
    const a=Math.max(-.35,Math.min(.35,Math.atan2(_hcA.dot(_hcJ.crossVectors(_hcE,_hcT)),_hcE.dot(_hcT))));if(Math.abs(a)<1e-4)continue;
    b.parent.getWorldQuaternion(_hcP);_hcQ.setFromAxisAngle(_hcA,a);b.quaternion.premultiply(_hcP).premultiply(_hcQ).premultiply(_hcP.invert());}}
// Session 1547: the feet on a slope (character-builder.md's B5: "a foot's target takes the ground's height under it"). The driver
// stands on the ground at its middle (activeTerrainH), so on a 14° hillside the kit's Cave Bear held its downhill paws 19 cm over the
// ground and its uphill paws 16 cm under it, a wolf's 8 and 6. Each leg's tip (its last bone) is moved by the ground's height under it
// less the ground's under the body, held to a third of the leg's length. hcBend's turns cannot lengthen or shorten a leg that stands
// nearly straight, so this is a two-bone reach: the knee or elbow (…_1) opened or closed by the law of cosines for the hip's distance
// to the target, bending the way it bends at rest, then the hip (…_0) swung to point the tip at it, all about the body's side axis.
// Not while it lies dead (the ragdoll has the ground), nor when the body is not standing on the ground it reads (a deck, a coach's road)
const _hcG=new THREE.Vector3(),_hcK=new THREE.Vector3(),_hcU=new THREE.Vector3(),_hcV=new THREE.Vector3(),_hcX=new THREE.Vector3();
function hcGroundLegs(rig,by,K,W){if(rig.spider||K.fish||K.legless)return null;rig.root.updateMatrixWorld(true);_hcA.set(1,0,0).transformDirection(W.matrixWorld);const out=[];
  for(const l of ['leg0L','leg0R','leg1L','leg1R']){if(!by[l+'_0'])continue;let n=0;while(by[l+'_'+(n+1)])n++;if(n<2)continue;
    let len=0;for(let j=0;j<n;j++)len+=by[l+'_'+j].getWorldPosition(_hcJ).distanceTo(by[l+'_'+(j+1)].getWorldPosition(_hcE));
    const L={hip:by[l+'_0'],knee:by[l+'_1'],end:by[l+'_'+n],len,s:1};L.s=hcKnee(L)<0?-1:1;out.push(L);}
  return out.length?out:null;}
// the knee's signed angle between the hip and the tip, about _hcA (_hcJ the hip, _hcK the knee, _hcE the tip, as found)
function hcKnee(L){L.hip.getWorldPosition(_hcJ);L.knee.getWorldPosition(_hcK);L.end.getWorldPosition(_hcE);
  _hcU.subVectors(_hcJ,_hcK).projectOnPlane(_hcA);_hcV.subVectors(_hcE,_hcK).projectOnPlane(_hcA);return Math.atan2(_hcA.dot(_hcX.crossVectors(_hcU,_hcV)),_hcU.dot(_hcV));}
function hcTurn(b,a){a=Math.max(-.6,Math.min(.6,a));if(Math.abs(a)<1e-4)return;b.parent.getWorldQuaternion(_hcP);_hcQ.setFromAxisAngle(_hcA,a);b.quaternion.premultiply(_hcP).premultiply(_hcQ).premultiply(_hcP.invert());}
function hcReach(L,ty){for(let it=0;it<2;it++){const th=hcKnee(L);_hcT.copy(_hcE);_hcT.y=ty;
    const a=_hcJ.distanceTo(_hcK),b=_hcK.distanceTo(_hcE),d=Math.min(a+b-1e-3,Math.max(Math.abs(a-b)+1e-3,_hcJ.distanceTo(_hcT)));
    const want=Math.acos(Math.max(-1,Math.min(1,(a*a+b*b-d*d)/(2*a*b)))),s=Math.abs(th)<.02?L.s:Math.sign(th);hcTurn(L.knee,s*want-th);
    L.end.getWorldPosition(_hcE);_hcU.subVectors(_hcE,_hcJ).projectOnPlane(_hcA);_hcV.subVectors(_hcT,_hcJ).projectOnPlane(_hcA);
    if(_hcU.lengthSq()>1e-8&&_hcV.lengthSq()>1e-8)hcTurn(L.hip,Math.atan2(_hcA.dot(_hcX.crossVectors(_hcU,_hcV)),_hcU.dot(_hcV)));}}
function hcGround(rig){const H=rig.hc,G=H.gr;if(!G)return;if(H.drop){H.W.position.y+=H.drop;H.drop=0;}if(rig.limp||rig.deadPosed||(rig.e&&rig.e.dead))return;
  rig.root.updateMatrixWorld(true);rig.root.getWorldPosition(_hcG);const g0=activeTerrainH(_hcG.x,_hcG.z);if(!(Math.abs(_hcG.y-g0)<.25))return;
  _hcA.set(1,0,0).transformDirection(H.W.matrixWorld);let any=false,m=1e9;
  for(const L of G){L.end.getWorldPosition(_hcG);const k=L.len/3,dg=Math.max(-k,Math.min(k,activeTerrainH(_hcG.x,_hcG.z)-g0));m=Math.min(m,L.len);
    L.ty=Math.abs(dg)>.005?_hcG.y+dg:null;if(L.ty!==null){any=true;hcReach(L,L.ty);}}
  if(!any)return;
  // a downhill leg already straight still stands short: the body comes down by the worst of it (to a quarter of the shortest leg),
  // and every leg reaches again, the uphill ones bending the more
  let r=0;for(const L of G)if(L.ty!==null)r=Math.max(r,L.end.getWorldPosition(_hcG).y-L.ty);if(r<.01)return;
  const sy=rig.root.getWorldScale(_hcG).y||1;H.drop=Math.min(r,m/4)/sy;H.W.position.y-=H.drop;H.W.updateMatrixWorld(true);
  for(const L of G)if(L.ty!==null)hcReach(L,L.ty);}
// Session 1319: a spider's eight feet, each the kit's at rest plus the driver's foot's travel from its own rest (the tibia's tip), in
// the driver's root; then the kit's solve in its rig's frame
const _hcF=new THREE.Vector3();
function hcSpFeet(rig){const H=rig.hc,B=rig.B,C=H.C;rig.root.updateMatrixWorld(true);
  for(const F of H.feet){B['tib'+F.n].localToWorld(_hcF.set(F.lt,0,0));rig.root.worldToLocal(_hcF).sub(F.d0).add(F.k0);
    HC.footAt(C,F.i,C.rig.worldToLocal(rig.root.localToWorld(_hcF)),0);}}
// Session 1325: a scorpion's tail and pincers from its driver's tail bone and fangs (the kit's rest turns are the identity, and the
// kit's frame is the driver's: +z ahead, +x its left)
const _hcE3=new THREE.Euler();
function hcScorp(rig){const S=rig.hc.scorp,B=rig.B,a=B.tail?B.tail.rotation.x*1.5/S.tail.length:0;for(const b of S.tail)b.quaternion.setFromAxisAngle(_hcA.set(1,0,0),a);
  for(const [b,s] of S.arms){const f=s>0?B.fangL.rotation.z:-B.fangR.rotation.z;b.quaternion.setFromEuler(_hcE3.set(-f*.4,0,s*f));}}
// Session 1337: a water bug's forelegs from its driver's fangs and hooks (tickSpider: the fang lifted -0.5·P.fang about x, the hook
// folded -1.2·P.fang about its hinge)
function hcBug(rig){const B=rig.B;for(const A of rig.hc.bug){const o=B['fang'+A.n].rotation.x/-.5;A.fem.quaternion.setFromAxisAngle(_hcA.set(1,0,0),-.5*o);A.tib.quaternion.setFromAxisAngle(A.ax,-1.2*o);}}
// Session 1347: the Faolchú's arms. The driver has none to copy, so the kit's four are posed here from what drives the rest: they
// swing with the stride as the kit's own gait swings them (against the legs, each pair at its plan's phase, still at a stand); through
// the wind-up (e._wind) they rise and draw back over the seam, the forearms cocked; in the strike (e._lunge, 0.3 s) they rake down and
// forward past their rest and settle, the hind pair a beat behind the fore. The kit's arm bones rest at the identity, so a turn about
// x swings an arm fore and aft in the body's plane, as the kit's gait does (creatures.js, pose's "arms swing against the legs")
const HC_FAOL={rise:.7,cock:-1.1,push:.9,reach:-.9,lag:.3};
// Session 1866: a dungeon's foe strikes by e.atkAnim (0.35 s, counting down), not by the open world's e._lunge, so the rake reads either
// a person's extra pair (Session 1866, the failing wraith's from the robe's middle) reaches ahead and down, where the Faolchú's hang
// straight down, so the same turn about x runs the other way: drawn back and low through the wind-up, raked forward and up (sg); and
// a pair that reaches out to the side (the failing skeleton's, Session 1867) barely moves about x, so the shoulder also turns about y
function hcArms(rig){const H=rig.hc,sg=HC_KINDS[hcKind(rig)].person?-1:1,e=rig.e,w=e?(e._wind||0):0,lk=e&&e._lunge!=null?1-Math.max(0,e._lunge)/.3:e&&e.atkAnim>0?1-Math.min(1,e.atkAnim/.35):-1,mv=1-((rig.w&&rig.w.stand)||0),tau=Math.PI*2,F=HC_FAOL;
  for(const A of H.arms){let u=-w;
    // the strike's course: from drawn back (-1) through the rake (+1) to the rest (0); the hind pair starts a beat late
    if(lk>=0){const k=Math.max(0,Math.min(1,(lk-(A.pair?F.lag:0))/(1-F.lag)));u=-Math.cos(1.5*Math.PI*k);}
    const s=A.sw*mv*Math.sin(tau*(rig.phase||0)+(A.side>0?0:Math.PI)+A.ph);
    const f0=s+(u<0?F.rise:F.push)*u;A.b[0].rotation.set(sg*f0,sg<0?-A.side*.8*f0:0,0);A.b[1].rotation.set(sg*(-Math.abs(s)*.6-.2-F.cock*Math.max(0,-u)+F.reach*Math.max(0,u)),0,0);A.b[2].rotation.set(sg*.3*u,0,0);}
  if(rig._bpK&&rig._bpW&&sg>0)hcArmsRear(rig,H.arms,rig._bpW,rig._bpK);}
// Session 2881: the Faolchú's four arms in its rear (wgBossPose moves only the driver's bones, and the driver has no arms). Going up, the fore
// pair is thrown up and held out to its sides, the claws cocked, the hind pair lifted lower; in the slam they rake down and ahead as the body drops; standing
// open they hang slack, swinging a little with the flanks' heave. Each is [shoulder about x (minus is up and ahead), its z turn by the
// side, elbow, wrist, and (S2921) its y turn by the side, which spreads it out], blended over what the gait and the strike gave by the pose's own weight
// Session 2921 (the critic's 1 Dec note on S2881: thrown up, the claws read as a mantis's on a creature smaller in the frame than a dragon's
// head; a lower, wider spread makes it larger): going up the fore pair is flung out wide instead, a little over the shoulder, turned out
// about the shoulder's y (the fifth value, by the side; the z turn of S2881 only closed them over the back), elbows half bent, claws cocked.
// From in front at 9 m the body and its claws span 183 px of a 1280 frame where S2881's rear spanned 120 (the idle 133)
const HC_FAOL_REAR={fore:[-.9,0,-.6,-.45,.8],hind:[-.25,.3,-.35,-.25],slam:[.85,.3,-.95,.35],open:[.5,.08,.25,.15]};
function hcArmsRear(rig,arms,w,K){const R=HC_FAOL_REAR,mix=(A,T,f)=>{if(f<=0)return;const b=A.b;
    b[0].rotation.x+=(T[0]-b[0].rotation.x)*f;b[0].rotation.z+=(A.side*T[1]-b[0].rotation.z)*f;b[0].rotation.y+=(A.side*(T[4]||0)-b[0].rotation.y)*f;b[1].rotation.x+=(T[2]-b[1].rotation.x)*f;b[2].rotation.x+=(T[3]-b[2].rotation.x)*f;};
  for(const A of arms){const up=A.pair?R.hind:R.fore;
    if(w.m==='raise')mix(A,up,K*w.k);
    else if(w.m==='slam'){mix(A,up,K*(1-w.k));mix(A,R.slam,K*Math.sin(Math.PI*w.k)*(A.pair?.6:1));}
    else if(w.m==='open'){const b=Math.sin(playClockS*Math.PI*2*1.1);mix(A,[R.open[0]+.08*b,R.open[1],R.open[2],R.open[3]],K*(1-w.up));}}}
// Session 1348: a dragon's wings. The driver has one bone a side, folded along the back at rest and spread and beating once roused
// (wgApply: rig.wing 0 to 1, rig.flap the beat's phase). The kit's wings take the same two numbers through its own pose's turns
// (creatures.js, "wings rest half-folded … or beat"): folded at the plan's own rest (wingFold, 0.22; at 1 a dragon's wings hang open to
// the ground) by 1 - rig.wing, and beating by sin(rig.flap) · rig.wing
function hcWings(rig){const w=rig.wing||0,C=rig.hc.C,d=rig.wDroop||0,fold=(C.plan.wingFold??.5)*(1-w)*(1-d)+d,f=rig.flap||0,hv=d?WG_WING_DROOP.heave*d*Math.sin(playClockS*Math.PI*2*1.1):0;
  for(const W of rig.hc.wings){const s=W.side,flap=Math.sin(f+W.ph)*w*(1-.8*d);
    W.arm[0].rotation.set(-.15*fold,-s*.7*fold,s*(.5*flap-.35*fold+hv));W.arm[1].rotation.set(0,s*1.1*fold,-s*.3*flap);W.arm[2].rotation.set(0,-s*.9*fold,-s*.2*flap);
    W.fing.forEach((b,k)=>b.rotation.set(0,s*(k/W.fing.length)*.4*fold,0));}
  const T=rig.hc.sway;if(T){const B=rig.B,y=1.5*(B.tail1.rotation.y+B.tail2.rotation.y+B.tail3.rotation.y)/T.length;for(const b of T)b.rotation.set(0,y,0);}}
// Session 1375: a gargoyle's wings and tail. The driver folds its wings down its back while it sleeps as a statue and spreads them, beating
// slowly, once it wakes (tickPeople: rig.fold 1 to 0, rig.beat the beat already scaled by 1 - fold). The kit's wings take the same two
// numbers: folded at the plan's own rest (wingRest, its turns for an upright back) by the fold, and open from the kit's rest, beating
// about z, by the rest; the tail carries the driver's one tail bone's sway spread over its joints
// Session 1872: a second pair of wings (the failing gargoyle's, the kit's wing2L/R) folds to its own rest (W.R) and beats on its own phase
function hcGarg(rig){const G=rig.hc.garg,fo=rig.fold??1,b0=rig.beat||0,o=1-fo,B=rig.B;
  for(const W of G.wings){const s=W.side,bz=[.5,-.3,-.2],R=W.R||G.R,b=W.ph&&rig.beatA!=null?Math.sin(rig.beatA+W.ph)*o:b0;
    for(let k=0;k<3;k++)W.arm[k].rotation.set(R[k][0]*fo,s*R[k][1]*fo,s*(R[k][2]*fo+bz[k]*b));
    W.fing.forEach((f,k)=>f.rotation.set(0,s*(k/W.fing.length)*((R[3]??.2)*fo+.1*o),0));}
  if(B.tail&&G.tail.length){const y=1.5*B.tail.rotation.y/G.tail.length;for(const t of G.tail)t.rotation.set(0,y,0);}}
function hcLevel(rig,L){const H=rig.hc;if(H.L===L)return;H.L=L;H.W.visible=L<2;rig.mesh.visible=L===2;
  for(const o of [rig.weapon,rig.eyeGlow,...(rig.runes||[]),...(rig.hollow||[])])if(o)o.visible=L===2; /* a person's (Session 1356): the driver's weapon and lit eyes go with its body (a golem's runes too, Session 1371); the kit's own show */
  if(H.merge&&L===1&&!H.mid)hcBake(rig);
  if(H.mid){const one=L===1;H.mid.visible=one;for(const m of H.hide)m.visible=!one;for(const o of H.bits)o.visible=!one;}
  for(const m of H.fur)m.visible=L===0&&!(H.thin&&m.userData.thinOff);for(const m of H.small)m.visible=L===0;}
// Session 1561: the near level's fur thinned to three shells (HC_BODY.furAll); the shells kept are the first, the middle and the last
function hcThin(rig,thin){const H=rig.hc;if(!H||H.thin===thin)return;H.thin=thin;const n=H.fur.length;
  if(!H.thinSet){H.thinSet=true;const keep=new Set([0,Math.round((n-1)/2),n-1]);H.fur.forEach((m,i)=>{m.userData.thinOff=!keep.has(i);});}
  if(H.L===0)for(const m of H.fur)m.visible=!(thin&&m.userData.thinOff);}
// Session 1324: the middle level's one mesh (HC_KINDS' merge): the hide and every bit not small, by hbMerge, under the kit's rig as the
// hide is, skinned by the same skeleton (the kit's bind is the identity, as people's is); its own copy of the people's middle material
function hcBake(rig){const H=rig.hc,C=H.C,t=performance.now();let mid;
  try{mid=hbMerge({skeleton:C.skel,byName:{root:C.bones[0]},root:C.root},new Set(H.small));}catch(e){H.merge=false;console.warn('F4: the kit\'s',rig.name,'would not bake',e);return;}
  mid.material=HB_MID_MAT.clone();if(H.em>0)mid.material.emissive.setHex(H.em);if(rig.e&&rig.e.dead)mid.material.color.multiplyScalar(.35);mid.frustumCulled=false;mid.name='kitmid';C.rig.add(mid);H.mid=mid;H.bakeMs=performance.now()-t;}
function hcDrop(rig){const H=rig.hc;if(!H)return;if(H.W.parent)H.W.parent.remove(H.W);HB_ATTACH_N++;
  H.C.root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();});
  if(H.C.skel.boneTexture)H.C.skel.dispose();rig.hc=null;rig.mesh.visible=true;for(const o of [rig.weapon,rig.eyeGlow,...(rig.hollow||[])])if(o)o.visible=true;}
// S1484 — a body is built a step at a time (the kit's buildIter: the parts, each capsule's share of the flesh's field, slabs of its
// surface and faces, the smoothing, 800 vertices of its dressing at a time, each shell of fur), at most HC_BODY.slice ms of a frame and
// always one step, as the people's are (hbBuildStep), instead of 100 to 250 ms in one frame; the driver's own body stands in meanwhile.
// One creature's at a time, beside the people's one (so at most two slices a frame).
// A body left behind (its creature gone from the scene) is dropped half made, and one that fails is never tried again
function hcBuildStep(){const J=HC_BODY.job,rig=J.rig,g=rig.root.parent;
  // gone, or dressed meanwhile in one go (foewarm's hcAttach)
  if(!g||!g.parent||rig.hc){HC_BODY.job=null;return null;}
  const t0=performance.now();let r;
  try{do{r=J.it.next();J.steps++;}while(!r.done&&performance.now()-t0<HC_BODY.slice);}
  catch(e){HC_BODY.job=null;rig.hcFail=true;console.warn('F4: the kit could not build',rig.name,e);return null;}
  const dt=performance.now()-t0;J.ms+=dt;HC_BODY.ms+=dt;HC_BODY.worst=Math.max(HC_BODY.worst,dt);HC_BODY.frames++;
  if(!r.done)return null;
  HC_BODY.job=null;rig.hcC=r.value;return rig;}
// each frame, after the driver is posed (tickCreatures' end): the level by distance, the pose copied, and at most one body built
// Session 1529: the Shark wears the kit's reef shark (Session 1528's plan: a pointed snout over an underslung mouth, gill slits, a
// heterocercal tail). The game's shark has no skeleton to copy: its old body is two lathed meshes, the tail on a pivot that tickSharks
// sweeps. So the kit's own swim gait poses it (HC.pose, the fish's wave from head to tail, the pectorals' scull), its phase running at
// the old tail's beat (3.4 rad a second cruising, 7 hunting). The old body is gathered into one group (rig.mesh), which stays as the
// far level and the corpse's tint carries to both. The kit's body is sized to the old one's length and laid on its axis (y 0.2 of the
// old body's unit, 1.2), nose to nose; its genome keyed by the foe's id (`shark:<id>`), the co-op rule's place and index.
function hcFishRig(e){const g=e.mesh,root=new THREE.Group();root.name='kitroot';g.add(root);
  const old=new THREE.Group();old.name='sharkold';g.add(old);for(const o of [e.limbs&&e.limbs.torso,g._sharkTail])if(o)old.add(o);
  e._hcRig=true;return {name:'Shark',fish:true,e,root,mesh:old,hcKey:'shark:'+(e.id!=null?e.id:'0'),ph:(e.homeX||0)%1,t:0,rate:[3.4,7],axis:.2*1.2,reach:1};}
// Session 1536: the whales at sea (86-world-crime.js' spawnWhale, peaceful, one merged mesh 18 m long on its own axis, y 0) wear the
// kit's Storm Whale by the same path. The old mesh is put in a group in its place (w.m), so tickWhales moves, pitches and removes the
// group, and the old mesh in it is the far level. The fluke beats at a quarter stroke a second (1.6 rad), a whale's slow drive; its
// levels and its build reach five times the shark's (60 m near, 200 m middle, built within 220 m), as the body is five times as long.
// A whale has no id and decides nothing, so its genome is keyed by its spawn's count (`whale:<n>`).
// Session 1537: the two dolphins that ride the bow wave (85-world-sea.js' tickDolphins, LIFE.dolphins: a 1.5 m lathe, its head at +z)
// wear the kit's Stormswift the same way, at the old body's length; the fluke at 9 rad a second (1.4 strokes), the shark's levels.
// tickDolphins hides them (the group) when the ship slows, and a hidden one is not posed; they are made once and kept, `dolphin:<k>`
let HC_WHALE_N=0;
function hcSeaRig(w,name,key,o){const old=w.m,g=new THREE.Group();g.name=name.toLowerCase();g.position.copy(old.position);g.rotation.copy(old.rotation);g.visible=old.visible;
  if(old.parent){old.parent.add(g);old.parent.remove(old);}old.position.set(0,0,0);old.rotation.set(0,0,0);old.visible=true;g.add(old);w.m=g;
  const root=new THREE.Group();root.name='kitroot';g.add(root);w._hcRig=true;
  return {name,fish:true,e:{mesh:g},w,root,mesh:old,hcKey:key,ph:(w.ph||0)%1,t:0,...o};}
function hcWhaleRig(w){return hcSeaRig(w,'Whale','whale:'+(HC_WHALE_N++),{rate:[1.6,1.6],axis:0,reach:5});}
function hcDolphinRig(d,k){return hcSeaRig(d,'Dolphin','dolphin:'+k,{rate:[9,9],axis:0,reach:1});}
// Session 1595: the gulls over a port's quay (85-world-sea.js' spawnGulls: four of a cone and a card, LIFE.gulls) wear the kit's `gull`
// (the raven's flier, white with a grey mantle and black wingtips) the same way, at the old body's length (0.5 m), soaring with a slow
// beat. tickGulls moves each by its place among the group's children, so the new group takes the old mesh's index. The old cone's
// point is its tail, so the kit's head (its +z) is turned to the old mesh's −z. Keyed by count, `gull:<n>`: a gull decides nothing
let HC_GULL_N=0;
function hcGullRig(m){const par=m.parent,i=par.children.indexOf(m),w={m},rig=hcSeaRig(w,'Gull','gull:'+(HC_GULL_N++),{rate:[10,10],axis:0,reach:1,gait:'soar',nest:true});
  par.children.splice(par.children.indexOf(w.m),1);par.children.splice(i,0,w.m);rig.root.rotation.y=Math.PI;return rig;}
// Session 1599: the shallows' fish schools (85-world-sea.js' spawnFishSchool: one InstancedMesh of ten to seventeen 0.42 m cones, its
// head at +z, which tickFish turns to face out from the circle it swims, not along it) wear the kit's `herring`. Seventeen skinned
// bodies a school would be seventeen draws, so the kit's fish is built once at a coarse cell, baked at rest (hbMerge) into one plain
// geometry the old cone's length, its head turned to −x (so tickFish's turn points it along its circle), and every school near the eye
// draws it instanced, its tail swung in the vertex shader by the instance's own phase: one draw a school, as before. A school past
// HC_SCHOOL.near keeps the old cone (8 triangles a fish), so the shallows of a loaded coast stay cheap. A fish decides nothing: no key
const HC_SCHOOL={near:35,cell:.036,geo:null,mat:null,tris:0,ms:0,u:{value:0}};
function hcSchoolKit(){if(HC_SCHOOL.geo!==null)return HC_SCHOOL.geo;const t=performance.now();HC_SCHOOL.geo=false;
  try{const id='game:Herring';if(!HC.PLANS[id])HC.PLANS[id]=Object.assign({},HC.PLANS.herring,{name:'Herring',cell:HC_SCHOOL.cell});
    const C=HC.build(HC.genome(id,'school:herring')),m=hbMerge({skeleton:C.skel,byName:{root:C.bones[0]},root:C.root},new Set()),src=m.geometry,G=new THREE.BufferGeometry();
    for(const k of ['position','normal','color'])G.setAttribute(k,src.attributes[k]);G.setIndex(src.index);G.rotateY(-Math.PI/2);G.computeBoundingBox();
    const b=G.boundingBox,f=.42/(b.max.x-b.min.x);G.translate(-(b.max.x+b.min.x)/2,-(b.max.y+b.min.y)/2,-(b.max.z+b.min.z)/2);G.scale(f,f,f);G.computeBoundingSphere();
    C.root.traverse(o=>{if(o.isMesh&&o.geometry)o.geometry.dispose();});src.dispose();
    const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.25});
    mat.onBeforeCompile=sh=>{sh.uniforms.uSwim=HC_SCHOOL.u;sh.vertexShader='uniform float uSwim;\n'+sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n float hcW=smoothstep(-0.05,0.21,transformed.x);\n transformed.z+=sin(uSwim*11.0+float(gl_InstanceID)*2.3-transformed.x*14.0)*0.035*hcW*hcW;');};
    mat.customProgramCacheKey=()=>'hcschool';
    HC_SCHOOL.geo=G;HC_SCHOOL.mat=mat;HC_SCHOOL.tris=G.index.count/3;}catch(e){console.warn('F4: the kit could not build the herring',e);}
  HC_SCHOOL.ms=performance.now()-t;return HC_SCHOOL.geo;}
function hcSchools(now,busy){HC_SCHOOL.u.value=now/1000;
  for(const s of LIFE.fish){const im=s.im;if(!im.parent)continue;if(!s.hcOld)s.hcOld={geo:im.geometry,mat:im.material};
    const near=Math.hypot(CAM.position.x-s.cx,CAM.position.z-s.cz)<HC_SCHOOL.near+(s.hcNear?1:-1);if(near===!!s.hcNear)continue;
    if(near&&HC_SCHOOL.geo===null&&busy)continue;const G=near?hcSchoolKit():null;if(near&&!G)continue;
    s.hcNear=near;im.geometry=near?G:s.hcOld.geo;im.material=near?HC_SCHOOL.mat:s.hcOld.mat;}}
function hcSchoolDrop(s){if(s&&s.hcOld){s.im.geometry=s.hcOld.geo;s.im.material=s.hcOld.mat;s.hcNear=false;}}
// Session 1592: the dungeon's Slime and Small Slime (56-dungeon-build.js' buildEnemy, S222's glassy blob) wear the kit's `slime` (Session
// 928, OG-041: arched like a wave, holes through it, bones and rubble inside) by the same path, since the old blob has no skeleton either.
// Its parts but the health bar's planes go into one group, the far level; the lights stay. The kit's body is the old blob's length,
// centred on it, on the floor (the group's origin), crawling; the old quiver (90-main.js' squash of limbs.body) is copied onto it
// about the floor, and the wind-up's glow is read off limbs.body (enemyBodyMesh's). Keyed by the foe's id, `slime:<id>`
// Session 1593: the Fire Elemental (S222's figure of additive flame over a molten core) wears the kit's `fireelemental` (Session 1185,
// OG-018: a crust of slag cracked and lit, tongues of flame grown out of it, arms of flame, a crown) the same way, standing: fitted by
// its height (the old crown's top), hovering on the plan's own bob, its tongues licking on the plan's flicker. The old core's own orange
// (limbs.coreEm) is its glow, not a flash, so only a wind-up's or a parry's colour on it is carried to the kit's crust
function hcDunRig(e,name,o){const g=e.mesh,old=new THREE.Group();old.name=name.toLowerCase().replace(/ /g,'')+'old';
  for(const c of [...g.children])if(c.isGroup||c.isMesh&&!(c.geometry&&c.geometry.type==='PlaneGeometry'))old.add(c);
  g.add(old);const root=new THREE.Group();root.name='kitroot';g.add(root);e._hcRig=true;
  return {name,fish:true,e,root,mesh:old,hcKey:name.toLowerCase().replace(/ /g,'')+':'+(e.id!=null?e.id:'0'),ph:(e.ph||0)/(Math.PI*2)%1,t:0,axis:0,reach:1,em0:e.limbs.body,...o};}
// Session 1879 (L4, OG-073's Uisce row: the slime "multiplies into a cresting wave of jelly"): in a failing or catastrophic Uisce gate the
// slime, and the Small Slimes it splits into, wear the kit's failing slime (Session 1174: a third bigger, pale blue-white and clearer, three
// more crests breaking off its back, two skulls inside, only its veins lit sea-blue); the kit draws no failing slime for another school
// Session 1882 (L4, OG-018's Tine row: "a magma slime, orange jelly with dark holes"): in a Tine gate the slime, and the Small Slimes it splits
// into, wear the kit's magma slime (Session 928: molten orange, less clear, lit from inside, carrying clinker for bones), in any condition,
// since the kit draws no failing form for Tine's; every other gate (a steady Uisce one, an occupied one) and the world keep the steady slime
function hcSlimeKind(){const s=hcGateSchool();return s==='uisce'&&hcFailing()?'Slime (failing)':s==='tine'?'Slime (tine)':'Slime';}
function hcSlimeRig(e){return hcDunRig(e,'Slime',{crawl:true,gait:'crawl',rate:[3,7],die:HC_PUDDLE,hcKind:hcSlimeKind()});}
// Session 1897 (L4, OG-073's Tine row: the fire elemental "grows a stone skeleton inside its flame"): in a failing or catastrophic Tine gate
// the Fire Elemental wears the kit's failing fire elemental (Session 1186: the crust burnt through to clearer flame, a skeleton of dark hewn
// stone inside it, a second pair of flaming arms off the ribs on their own beat, stone spurs at the shoulders and back, its tongues a fifth
// longer); the kit draws no failing form for another school's, so every other gate keeps the steady one
HC_KINDS['Fire Elemental (failing)']={plan:'failingfireelemental',fish:true};
function hcElemKind(){return hcGateSchool()==='tine'&&hcFailing()?'Fire Elemental (failing)':'Fire Elemental';}
function hcElemRig(e){return hcDunRig(e,'Fire Elemental',{tall:true,gait:'hover',rate:[2.5,4],die:HC_GUTTER,hcKind:hcElemKind(),emOwn:e.limbs.coreEm?e.limbs.coreEm.getHex():null});}
// Session 2495 (L4, OG-018's Gaoth row: "a glowing jellyfish-like air spirit with trailing threads"): Gaoth's Gale Wisp (S2115, gaothWispBody in
// 68-dungeon-misc.js: the coast's Shore Wisp's light on the Skeleton's numbers) wears the kit's `wisp` (Session 776: a pale blue bell, four oral
// arms, fourteen lit threads) by the slime's path, the old light its far level. It hangs (HC_WISP_HANG): its bell's crown 2.1 m up, over a
// man's head as the prototype draws it, its threads trailing to 0.3 m, so the drift's longest stroke and the hover's bob keep them off the
// floor; its health bar lifted over the bell. The bell pulses on the kit's own drift, faster once it has seen you. A look only: its numbers,
// its reach, its shove and its light are the systems builder's. The coast's Shore Wisp keeps its light (Michael's B on Session 214)
HC_KINDS['Gale Wisp']={plan:'wisp',fish:true};
const HC_WISP_HANG={top:2.1,low:.3,bar:2.25};
function hcWispRig(e){return hcDunRig(e,'Gale Wisp',{hang:HC_WISP_HANG,gait:'drift',rate:[2,3.6],die:HC_GUTTER});}
function hcFishAttach(rig,C){const tA=performance.now();
  if(!C)try{C=HC.build(hcGenome(rig));}catch(e){rig.hcFail=true;console.warn('F4: the kit could not build',rig.name,e);return;}
  const g=rig.e.mesh,W=new THREE.Group();W.name='kit';C.gait=rig.gait||'swim';HC.pose(C,0);C.root.updateMatrixWorld(true);
  // the two bodies' extents along the axis (the kit's rest pose is its bind), and the kit's spine root's height
  const kb=new THREE.Box3();for(const m of C.meshes){m.geometry.computeBoundingBox();kb.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld));}
  const ob=new THREE.Box3(),inv=new THREE.Matrix4();g.updateMatrixWorld(true);inv.copy(g.matrixWorld).invert();
  rig.mesh.traverse(o=>{if(!o.isMesh)return;o.geometry.computeBoundingBox();ob.union(o.geometry.boundingBox.clone().applyMatrix4(_hcM.multiplyMatrices(inv,o.matrixWorld)));});
  let f=(ob.max.z-ob.min.z)/(kb.max.z-kb.min.z);const ky=C.byName.spine0.getWorldPosition(new THREE.Vector3()).y;
  if(rig.tall)f=ob.max.y/kb.max.y;
  if(rig.hang)f=(rig.hang.top-rig.hang.low)/(kb.max.y-kb.min.y);
  if(rig.drift)f=(ob.max.y-ob.min.y)/(kb.max.y-kb.min.y); /* S2579 — a drifter by its height, centre to centre */
  W.scale.setScalar(f);if(rig.hang){W.position.set(-(kb.max.x+kb.min.x)/2*f,rig.hang.low-kb.min.y*f,-(kb.max.z+kb.min.z)/2*f);const e=rig.e;for(const o of [e.limbs&&e.limbs.hpBg,e.hpBg,e.hpFg])if(o&&o.position)o.position.y=rig.hang.bar;}else if(rig.drift)W.position.set((ob.max.x+ob.min.x-(kb.max.x+kb.min.x)*f)/2,(ob.max.y+ob.min.y-(kb.max.y+kb.min.y)*f)/2,(ob.max.z+ob.min.z-(kb.max.z+kb.min.z)*f)/2);else if(rig.tall)W.position.set(0,0,(ob.max.z+ob.min.z-(kb.max.z+kb.min.z)*f)/2);else if(rig.crawl)W.position.set(0,-kb.min.y*f,(ob.max.z+ob.min.z-(kb.max.z+kb.min.z)*f)/2);else W.position.set(0,rig.axis-ky*f,ob.max.z-kb.max.z*f);W.add(C.root);rig.root.add(W);HB_ATTACH_N++;
  const meshes=C.meshes,bind=meshes[0].bindMatrix.clone();
  {const inv2=new THREE.Matrix4(),off=new THREE.Matrix4(),sk=C.skel;
    sk.update=function(){inv2.copy(C.rig.matrixWorld).invert();const bs=this.bones;
      for(let i=0;i<bs.length;i++){off.multiplyMatrices(inv2,bs[i].matrixWorld).multiply(this.boneInverses[i]).multiply(bind);off.toArray(this.boneMatrices,i*16);}
      if(this.boneTexture)this.boneTexture.needsUpdate=true;};}
  const small=[];for(const {obj} of C.B.bits)obj.traverse(o=>{if(!o.isMesh)return;o.geometry.computeBoundingSphere();if(o.geometry.boundingSphere.radius*Math.max(o.scale.x,o.scale.y,o.scale.z)*f<HC_BODY.small)small.push(o);});
  for(const m of meshes){m.bindMode='detached';m.bindMatrix.identity();m.bindMatrixInverse.identity();m.castShadow=false;m.receiveShadow=true;}
  C.root.traverse(o=>{if(o.isMesh||o.isPoints)o.castShadow=false;if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(m.onBeforeCompile!==THREE.Material.prototype.onBeforeCompile)m.clone=hbClone;});
  rig.hc={W,C,f,fur:[],small,mid:null,merge:false,bits:C.B.bits.map(b=>b.obj),hide:meshes,L:-1,em:0,y0:W.position.y,glow:meshes.map(m=>m.material.userData&&m.material.userData.uGlow).filter(Boolean)};
  if(rig.amph){rig.hc.yWet=W.position.y;rig.hc.yDry=-kb.min.y*f;rig.amphHc=null;hcAmph(rig);} /* S2585 — the seal's two fits, in the water and ashore */ /* S1631 — the hide's glow uniforms, as built: killE's clones copy the userData, but the shader keeps reading these */
  HC_BODY.ms+=performance.now()-tA;HC_BODY.n++;}
function hcFishPose(rig){const H=rig.hc,e=rig.e,now=performance.now()/1000,dt=rig.t?Math.min(.1,now-rig.t):0;rig.t=now;
  if(e.dead){if(rig.die)hcPuddle(rig);return;}rig.ph+=dt*rig.rate[e.alert?1:0]/(Math.PI*2);HC.pose(H.C,rig.ph);
  if(rig.crawl&&rig.em0){const q=rig.em0.scale,f=H.f;H.W.scale.set(f*q.x,f*q.y,f*q.z);H.W.position.y=H.y0*q.y;} /* S1592 — the slime's quiver, about the floor */
  // the wind-up's red and the parry's gold, lit on the old body's torso (enemyBodyMesh), on the kit's hide
  const src=rig.em0||e.limbs&&e.limbs.torso,m=src&&src.material;let em=m&&m.emissive?m.emissive.getHex():0;if(rig.emOwn!=null&&!(e._wind>0||e._parryFlash))em=0; /* S1593 — the elemental's core: its own glow and its ease back to it are not a flash */
  if(em!==H.em){H.em=em;for(const o of H.hide)for(const x of Array.isArray(o.material)?o.material:[o.material])if(x.emissive)x.emissive.setHex(em);}}
// Session 1630: a slime killed slumps where it died, as a jelly does, not tipped on its side as killE lays every unragdolled foe: its
// foe group stood up again on the floor, and the kit's body (and the old blob, the far level) squashed to .28 and spread to 1.3 about
// the floor over 0.45 s, read on the clock (a dropped frame lands it in the same place). A look only: the corpse, its loot and its box
// are killE's, untouched. Session 1631: a fire elemental killed gutters out the same way, over 1.2 s: it sinks to a heap of its crust
// (.35 high, 1.15 across), its flames shrink to .15 and their light goes out, and its cracks dim to .12 of their glow, still warm
// Session 1882: a slime lit from inside (the magma slime's molten veins, the failing slime's sea-blue ones) cools as it slumps, its glow to .12
const HC_PUDDLE={t:.45,sy:.28,sxz:1.3,out:true,flame:1,crack:.12},HC_GUTTER={t:1.2,sy:.35,sxz:1.15,out:true,flame:.15,crack:.12};
function hcPuddle(rig){const H=rig.hc,e=rig.e,D=rig.die,now=performance.now()/1000;
  if(!rig.oldS){if(rig.dead0==null)rig.dead0=now;e.mesh.rotation.z=0;e.mesh.position.y=typeof e.baseY==='number'?e.baseY:(e.floor===2?FLOOR2_Y:0);rig.oldS=rig.mesh.scale.clone();
    if(D.out){H.glow0=H.glow.map(u=>u.value.clone());H.flames=[];for(const o of H.bits){const m=[];o.traverse(x=>{if(x.isMesh)for(const q of [].concat(x.material))if(q.emissive&&q.emissive.getHex())m.push([q,q.emissiveIntensity]);});if(m.length)H.flames.push({o,s:o.scale.clone(),m});}}}
  const u=Math.min(1,(now-rig.dead0)/D.t),k=1-(1-u)*(1-u)*(1-u),sy=1+(D.sy-1)*k,sx=1+(D.sxz-1)*k,f=H.f;
  H.W.scale.set(f*sx,f*sy,f*sx);H.W.position.y=H.y0*sy;rig.mesh.scale.set(rig.oldS.x*sx,rig.oldS.y*sy,rig.oldS.z*sx);rig.puddle=k;
  if(D.out){H.glow.forEach((g,i)=>g.value.copy(H.glow0[i]).multiplyScalar(1+(D.crack-1)*k));
    for(const F of H.flames){F.o.scale.copy(F.s).multiplyScalar(1+(D.flame-1)*k);for(const [q,i0] of F.m)q.emissiveIntensity=i0*(1-k);}}}
const _hcM=new THREE.Matrix4();
// S1595 — a rig nested in a group of its own place (a port's gulls, rig.nest) is read through its ancestors: shown while every one is
// visible and the top is this scene, dropped once the top is no scene at all (the town unloaded), its distance from its place in the world
const _hcW=new THREE.Vector3();
function hcTop(o){while(o.parent)o=o.parent;return o;}
function hcShown(o){for(;o;o=o.parent)if(!o.visible)return false;return true;}
function hcAt(rig,g){return rig.nest?g.getWorldPosition(_hcW):g.position;}
// S1785 — the watcher's driver stands, so it keeps the kit's body (the middle level past HC_BODY.mid) wherever it is seen: one in a cell at most
function hcSits(rig){return !!(rig.e&&rig.e.watch&&!rig.e.dead);}
// Session 2006 (QA's dunwarm, s1368): in a gate a foe's kit body is built when you first come within HC_BODY.build of it, and the first
// Skeleton, Phantom or Fire Elemental (its eyes' physical material, the skeleton's fins, the elemental's glow) compiled 1–2 programs on
// the frame it came into view. The world's prewarmFoes dresses the kit's kinds behind its loading fade, but against the world's 24 lights
// and fog, which key other programs than a dungeon's pool of 8 or 20. So on the first creature tick in a new dungeon scene (the frame
// behind the way-down fade) one foe of every kit kind on the floors is dressed at once, both its levels shown, and compiled against the
// dungeon's own lights; the body stays on that foe, and hcTick sets its level by distance from the next frame. The slimes' and the
// elementals' rigs are made by hcTick itself a frame or more after the floor's foes, so each kind is taken when it first appears, not once
function hcDunWarm(){if(typeof REN==='undefined'||!REN.compile)return;const D=HC_BODY.dunWarm&&HC_BODY.dunWarm.sc===dScene?HC_BODY.dunWarm:(HC_BODY.dunWarm={sc:dScene,kinds:new Set(),log:[]});
  let todo=null;for(const rig of HC_RIGS){const g=rig.root.parent;if(!g||g.parent!==dScene||rig.bird||rig.swimmer||rig.nest||rig.hcFail||rig.e&&rig.e.dead)continue;
    const k=hcKind(rig);if(D.kinds.has(k))continue;D.kinds.add(k);if(!rig.hc)(todo||(todo=[])).push(rig);}
  if(!todo)return;const t0=performance.now(),p0=REN.info.programs.length,warm=[];
  for(const rig of todo){const g=rig.root.parent;
    if(HC_BODY.job&&HC_BODY.job.rig===rig)HC_BODY.job=null;
    try{(rig.fish?hcFishAttach:hcAttach)(rig);}catch(e){rig.hcFail=true;console.warn('F4: the kit could not build',rig.name,e);} /* a slime's and an elemental's are fish-like rigs (hcDunRig) */
    if(!rig.hc)continue;const H=rig.hc,shown=[];
    try{hcLevel(rig,0);if(H.merge&&!H.mid)hcBake(rig);(rig.fish?hcFishPose:hcPose)(rig);}catch(e){}
    for(let o=g;o;o=o.parent)if(!o.visible){o.visible=true;shown.push(o);} /* a foe on the other floor */
    H.W.traverse(o=>{if(!o.visible){o.visible=true;shown.push(o);}});warm.push([rig,shown]);}
  for(const [rig] of warm)try{hbCompile(rig.hc.W,false);rig.hc.W.traverse(hbUpload);}catch(e){}
  const ps=REN.info.programs;for(let i=p0;i<ps.length;i++)try{ps[i].getUniforms();}catch(e){} /* Chrome links a program when first asked: now, not on the first draw */
  for(const [rig,shown] of warm){for(const o of shown)o.visible=false;rig.hc.L=null;}
  D.log.push({kinds:todo.map(hcKind),dressed:warm.length,programs:REN.info.programs.length-p0,ms:Math.round(performance.now()-t0)});}
function hcTick(now){let best=null,bd=HC_BODY.build;
  const busy=now-HBODY.last<HBODY.gap||(typeof JOBS!=='undefined'&&JOBS.length&&activeZoneId==='world'&&!(typeof isInterior==='function'&&isInterior())); /* S1591 — as the people's (hbTick): the world's queue only where the world runs it, or no kit body is built in a gate entered with town jobs queued */
  for(const rig of WOLF_RIGS){if(!rig.hc&&(rig.hcFail||!hcOk(rig)))continue;HC_RIGS.add(rig);}
  if(activeZoneId==='world')for(const e of ZONES.world.enemies)if(e.name==='Shark'&&!e.dead&&!e._hcRig&&e.mesh&&e.mesh._sharkTail)HC_RIGS.add(hcFishRig(e));
  if(typeof dScene!=='undefined'&&dScene&&scene===dScene)for(const e of ENEMIES)if(e.limbs&&e.limbs.body&&(e.limbs.slime||e.limbs.flames||e.baseType==='Gale Wisp'&&e.buildFn==='wisp')&&!e.dead&&!e._hcRig&&e.mesh)HC_RIGS.add(e.limbs.slime?hcSlimeRig(e):e.limbs.flames?hcElemRig(e):hcWispRig(e)); /* S1592 — the dungeon's slimes; S1593 — its fire elementals */
  if(activeZoneId==='world'&&typeof WHALES!=='undefined')for(const w of WHALES)if(!w._hcRig&&w.m&&w.m.parent)HC_RIGS.add(hcWhaleRig(w));
  if(activeZoneId==='world'&&typeof LIFE!=='undefined')LIFE.dolphins.forEach((d,k)=>{if(!d._hcRig&&d.m&&d.m.parent)HC_RIGS.add(hcDolphinRig(d,k));});
  if(activeZoneId==='world'&&typeof LIFE!=='undefined')hcSchools(now,busy); /* S1599 — the shallows' schools */
  /* S2653 — the sea serpent (S2651's SERP.g, 86-world-crime.js) is no foe, so its rig was never handed the kit's body: the stand-in lay
     flat and unposed. Its group stands in for the foe's mesh, so it is built as the sea's fish are and slithers by its group's way */
  if(activeZoneId==='world'&&typeof SERP!=='undefined'&&SERP.g){const c=SERP.g.children.find(o=>o.userData&&o.userData.rig),r=c&&c.userData.rig;
    if(r&&!r._hcIn){r._hcIn=true;r.e={name:r.name,mesh:SERP.g,dead:false,serpent:true};HC_RIGS.add(r);}}
  if(typeof dScene!=='undefined'&&dScene&&scene===dScene)for(const e of ENEMIES){const r=e.limbs&&e.limbs.bird;if(r&&!r._hcIn&&r.e&&!e.dead&&e.mesh&&e.mesh.parent){r._hcIn=true;HC_RIGS.add(r);}} /* S2118 — a gate's dusk eagle */
  if(activeZoneId==='world')for(const e of ZONES.world.enemies){const r=e.limbs&&e.limbs.wolf;if(r&&(r.bird||r.swimmer)&&!r._hcIn&&r.e&&e.mesh&&e.mesh.parent){r._hcIn=true;HC_RIGS.add(r);}} /* S1710 — the raven and the crow; S1712 — the trout */
  if(activeZoneId==='world'&&typeof LIFE!=='undefined')for(const gl of LIFE.gulls)if(gl.g.parent)for(const m of [...gl.g.children])if(m.isMesh&&!m.userData.hcGull){m.userData.hcGull=true;HC_RIGS.add(hcGullRig(m));} /* S1595 — the ports' gulls */
  if(typeof dScene!=='undefined'&&dScene&&scene===dScene)hcDunWarm(); /* S2006 — one of each kind dressed and compiled as it first comes into the dungeon, behind the fade on the way down */
  for(const rig of HC_RIGS){const g=rig.root.parent;
    if(!g||!g.parent||rig.nest&&!hcTop(g).isScene){hcDrop(rig);HC_RIGS.delete(rig);continue;}
    if(rig.nest?hcTop(g)!==scene||!hcShown(g):g.parent!==scene||!g.visible)continue;
    if(rig.amph)hcAmph(rig); /* S2588 — an amphibian's fit follows its side of the water at every level, not only while the near pose runs */
    const gp=hcAt(rig,g),d=Math.hypot(CAM.position.x-gp.x,CAM.position.z-gp.z)/(rig.reach||1); /* S1536 — a whale's levels by its size */
    if(!rig.hc){if(!busy&&!HC_BODY.job&&!rig.hcFail&&!(rig.fish&&rig.e.dead)&&d<bd){bd=d;best=rig;}continue;} /* S1529 — a shark killed before its body was built keeps the old one */
    const L=rig.hc.L,a=HC_BODY.near+(L>0?-1:1),b=HC_BODY.mid+(L>1?-1:1);hcLevel(rig,d<a?0:d<b||hcSits(rig)?1:2);hcThin(rig,d>HC_BODY.furAll+(rig.hc.thin?-.5:.5));
    if(rig.hc.L<2)(rig.bird?hcBirdPose:rig.swimmer?hcSwimPose:rig.fish?hcFishPose:hcPose)(rig);else if(rig.die&&rig.e.dead)hcPuddle(rig);}
  if(best&&HC.buildIter){try{HC_BODY.job={rig:best,it:HC.buildIter(hcGenome(best)),ms:0,steps:0};}catch(e){best.hcFail=true;console.warn('F4: the kit could not build',best.name,e);}best=null;}
  if(!best&&HC_BODY.job&&!busy)best=hcBuildStep();
  if(best){const C=best.hcC;best.hcC=null;(best.fish?hcFishAttach:hcAttach)(best,C);HBODY.last=now;if(best.hc){const g=best.root.parent,gp=hcAt(best,g),d=Math.hypot(CAM.position.x-gp.x,CAM.position.z-gp.z)/(best.reach||1);hcLevel(best,d<HC_BODY.near?0:d<HC_BODY.mid||hcSits(best)?1:2);hcThin(best,d>HC_BODY.furAll);if(best.hc.L<2)(best.bird?hcBirdPose:best.swimmer?hcSwimPose:best.fish?hcFishPose:hcPose)(best);}}}
// Session 1421: a foe's blow (attackPose, 42-zone-enemies.js) turns its driver's arm after hcTick has copied the frame's pose, so the kit's
// body of a person-plan kind (the Goblin, the Skeleton, the trolls) never wound up: the copy again, as hbRepose does for the people's
function hcRepose(rig){if(rig&&rig.hc&&rig.hc.L<2)hcPose(rig);}
// the shadow pass draws the driver (hidden for the eye while the kit's body shows), as the townsfolk's does (32-people.js)
{const _r=REN.shadowMap.render;
  REN.shadowMap.render=function(){const hv=[];for(const rig of HC_RIGS)if(rig.hc&&!rig.mesh.visible){rig.mesh.visible=true;hv.push(rig);}
    try{return _r.apply(this,arguments);}finally{for(const rig of hv)rig.mesh.visible=false;}};}
/* Session 3061 — a seasoned beast over a rail fence (S3037's note: "the beast's body goes through the rails with no lift as it steps over").
   S3037 lets your own point in the saddle pass a rail ring of 1.2 m or less; the body, 2.6 m long, stood on the ground through it, the
   rails at 1.15 m through its barrel. Now, while a fence your beast may cross (mountOverFence) runs across its line within reach, the body
   rises: the full lift while the rail is under its barrel (within .9 m of its middle along its heading), easing over the .9 m either side,
   nose up going in and down coming off by the lift's slope. Read by the rail's own frame (a ring's rail is a rotated rect, the rail along
   its x); a rail crossed at under 20° to it, or past its ends, does not count. mountAfter adds the lift to the body's height and its pitch;
   rideTick reads the beast's root, so the seat rises with it, and the eye in the saddle by MOUNT.lift. Eased at 8 a second, so turning
   about on the rail does not snap. */
const MOUNT_HOP={up:.62,flat:.9,ramp:.9,pitch:.55,ease:8,reach:3.2};
function mountHopTarget(x,z,ey){if(typeof SETTLE==='undefined'||typeof mountOverFence!=='function')return null;const fx=-Math.sin(ey),fz=-Math.cos(ey),H=MOUNT_HOP;let best=null;
  for(const S of SETTLE.values()){const t=S.site,reach=(S.reach||t.pad+6)+H.reach;if(Math.abs(x-t.x)>reach||Math.abs(z-t.z)>reach)continue;
    for(const s of S.sol){if(!s.fence||!mountOverFence(s.fence))continue;const dx=x-s.cx,dz=z-s.cz;if(Math.abs(dx)>s.rx+s.rz+H.reach+2||Math.abs(dz)>s.rx+s.rz+H.reach+2)continue;
      const c=s.c!==undefined?s.c:1,sn=s.c!==undefined?s.s:0,lx=dx*c-dz*sn,lz=dx*sn+dz*c,hx=fx*c-fz*sn,hz=fx*sn+fz*c;
      if(Math.abs(hz)<Math.sin(20*Math.PI/180))continue;const tt=-lz/hz;if(Math.abs(tt)>H.flat+H.ramp)continue;if(Math.abs(lx+hx*tt)>s.rx+.3)continue;
      if(!best||Math.abs(tt)<Math.abs(best))best=tt;}}
  if(best==null)return {y:0,p:0,t:null};const d=Math.abs(best);if(d<=H.flat)return {y:H.up,p:0,t:best};
  const u=1-(d-H.flat)/H.ramp,y=H.up*u*u*(3-2*u),sl=H.up*6*u*(1-u)/H.ramp; /* smoothstep, and its slope per metre toward the rail */
  return {y,p:Math.atan(sl)*H.pitch*(best>0?1:-1),t:best};}
function mountFenceLift(R,dt){const H=MOUNT_HOP;let T={y:0,p:0,t:null};if(MOUNT.on&&!R.away){const t=mountHopTarget(R.x,R.z,R.yaw);if(t)T=t;}
  const k=Math.min(1,dt*H.ease),L=MOUNT.hop||(MOUNT.hop={y:0,p:0});L.y+=(T.y-L.y)*k;L.p+=(T.p-L.p)*k;if(L.y<1e-4)L.y=0;if(Math.abs(L.p)<1e-4)L.p=0;
  L.t=T.t;MOUNT.lift=L.y;return L;}
/* Session 3066 — the legs over the rail (S3061's note: "the legs still pass through the lower rails"). The body rose 0.62 m, but its legs
   hung straight under it through both rails (0.5 and 1.0 m). Now each pair folds as the rail passes under it: the forelegs as the rail
   comes under the shoulders (the forearm swung forward, the knee folded hard, the hoof up under the elbow), then the hinds (the stifle
   forward, the hock folded up, the hoof under the belly): each hoof 0.62 m over the body's ground, so 1.24 m with the lift, over the top rail.
   The angles are the wolf rig's own (its rest bends the other way to the master's rear), found on the riding horse by a search. Each pair's place along the heading is read off the rig's own bones once (a
   mule's and a camel's legs are not a horse's); the fold is full within MOUNT_TUCK.flat of the rail and eases out over MOUNT_TUCK.ramp. Set
   on the mount's driver before wgApply, so the kit's body copies it as it copies the gait (hcPose). */
const MOUNT_TUCK={flat:.5,ramp:.45,fore:{sh:-1.2,el:.4,wr:2.2},hind:{th:-.2,kn:.4,hk:-2}};
function mountTuckZ(rig){if(rig._tuckZ)return rig._tuckZ;const B=rig.B,v=new THREE.Vector3(),r=rig.root;r.updateMatrixWorld(true);
  const z=b=>{r.worldToLocal(b.getWorldPosition(v));return v.z*r.scale.z;};return rig._tuckZ={fore:(z(B.shL)+z(B.shR))/2,hind:(z(B.thL)+z(B.thR))/2};}
function wgHopTuck(rig,out){const L=MOUNT.hop;if(!L||L.t==null||!MOUNT.on||rig!==MOUNT.rig)return;const Z=mountTuckZ(rig),T=MOUNT_TUCK;
  const w=dz=>{const d=Math.abs(L.t-dz);if(d<=T.flat)return 1;if(d>=T.flat+T.ramp)return 0;const u=1-(d-T.flat)/T.ramp;return u*u*(3-2*u);};
  const fold=(P,k)=>{if(k<=0)return;for(const j in P)['L','R'].forEach(s=>{const a=out[j+s];a[0]+=(P[j]-a[0])*k;a[1]*=1-k;a[2]*=1-k;});};
  fold(T.fore,w(Z.fore));fold(T.hind,w(Z.hind));}
