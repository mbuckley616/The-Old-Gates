// Half of what was `moments` (Session 4080): who and what lives in the wild, and the places out there. The packs, the bear, the Duelists, the horses and the hare, what is fought
// in the water, the Crown's soldiers and the outlaws' fort, the Deepwood's trees, animals and caves, the lesser gate and the great hall. What is in the crypts and the chests, the
// air, the sea and the hand is `moments`. A new check goes beside others of its kind.
import { open, suite } from './lib/kit.mjs';

const t = suite('moments-wild'), game = await open(), page = game.page;
page.setDefaultNavigationTimeout(120000);   /* (as `jumps` does, and why) */
const ARMS_OUT = -12;   /* centimetres: how far inside his padded chest an elbow or a wrist of the Outlaw Chief's may be in a move (Session 3537; -20 to -27 before it) */
try {
  await game.title();
  await page.goto(game.url + '?jump=warden');
  await page.waitForFunction(() => window.G && G.step && G.started && G.sound, null, { timeout: 120000 });
  const w = await page.evaluate(() => { G.manual = true; G.testing = true; G.noDraw = true; G.run(60, 1 / 30); return { errs: G.errs }; });
  t.check('a link opens past the title and nothing is thrown', w.errs.length === 0, w.errs.join(' | '));

  /* the packs that roam (backlog 1.14; Session 3347): where the hour has them, in sight of one who comes near and moved on
     when nobody is; and the one that leads gives up all its kind can */
  const roam = await page.evaluate(async () => {
    const { roamAt, PACKS, ROAM } = await import('/src/world/layout.js'), { S } = await import('/src/game/state.js'), was = G.noDraw, p = G.player;
    G.jump('pack'); G.run(45, 1 / 30);
    const mine = G.foes.filter((f) => f.id.startsWith('pack:westmeadow:')), lead = mine[0], all = G.foes.filter((f) => f.route && f.id.startsWith('pack:') /* the bears walk rounds too (world/wild.js), and are no pack */);
    const out = { packs: PACKS.vale.length, bodies: all.length, wet: all.filter((f) => f.pos.y < 0.3).length, near: mine.map((f) => Math.round(f.dist(p))), idle: mine.every((f) => f.ai === 'idle'), every: 24 % ROAM.every };
    /* no round crosses anything built (Session 3413: the east shore's ran through the tall ruin, and wolves set down on that leg stood on its top) */
    out.built = PACKS.vale.filter((k) => k.route.some((a, i) => { const b = k.route[(i + 1) % k.route.length]; for (let u = 0; u <= 1; u += 0.02) { const x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u; if (G.Zones.vale.groundAt(x, z, 1e9) > G.Land.heightAt(x, z) + 1) return true; } return false; })).map((k) => k.id).join();
    /* and none walks through another, on a leg and at rest (Session 3842) */
    { let m = 99; const at = [p.pos.x, p.pos.z]; for (const f of mine) f.sight = 0; for (let i = 0; i < 260; i++) { G.go(lead.pos.x + 45, lead.pos.z); G.run(8, 1 / 30); mine.forEach((f, n) => mine.slice(n + 1).forEach((o) => { m = Math.min(m, f.dist(o)); })); } out.apart = m > 1.5 || m; for (const f of mine) f.sight = f.k.sight; G.go(...at); }
    /* two hours on, from far off: put where the hour has them, with no walking */
    const at = [p.pos.x, p.pos.z]; G.go(at[0] + 300, at[1]); G.sky.hour += 2; G.run(3, 1 / 30);
    const q = roamAt(lead.route, G.sky.hour, lead.phase); out.moved = +Math.hypot(lead.pos.x - q.x, lead.pos.z - q.z).toFixed(1); out.far = Math.round(Math.hypot(q.x - (at[0] - 30), q.z - at[1]));
    /* and met there: stood by it, it is fought and falls, and its pelt lies where it fell (a wolf's is a chance; a leader's is sure) */
    G.go(lead.pos.x + 12, lead.pos.z); G.run(20, 1 / 30); const bot = G.bot(lead.id, 60, 0.8); G.noDraw = was; G.run(30, 1 / 30);
    out.dead = lead.dead; out.pelt = S.w.drops.some((d) => d.k.startsWith('foe:' + lead.id + ':') && d.id === 'wolf_pelt'); out.bot = bot; out.errs = G.errs.length;
    return out;
  });
  t.check('the packs that roam: nineteen in the vale on dry ground and none whose round crosses anything built, the west meadow’s wolves thirty metres off at rest in their jump, none walking through another, where the hour has them two hours on with nobody near, and the leader’s pelt on the ground when it falls',
    roam.packs === 19 && roam.bodies === 48 && roam.wet === 0 && roam.built === '' && roam.every === 0 && roam.near.every((d) => d >= 27 && d <= 34) && roam.idle && roam.apart === true && roam.moved < 1 && roam.far > 40 && roam.dead && roam.pelt && roam.errs === 0, JSON.stringify(roam));

  /* the bear and the stalker in the world (Session 3434; world/wild.js): a bear on its round does not come for one who
     keeps off, watches, warns and only then fights; beaten, its wood is empty for some days and then is not. The
     stalker is in the Deepwood by night only, and finds one who stands in its stretch */
  const wild = await page.evaluate(async () => {
    const W = await import('/src/world/wild.js'), { S } = await import('/src/game/state.js'), { spawnFoes } = await import('/src/actors/foes.js'), p = G.player, out = {}, sec = (s) => G.run(Math.round(s * 30), 1 / 30);
    G.jump('bear-wild'); sec(6); let f = G.foes.find((x) => x.id === 'wild:bear:highwood');
    const to = (d) => { const dx = p.pos.x - f.pos.x, dz = p.pos.z - f.pos.z, l = Math.hypot(dx, dz); G.go(f.pos.x + dx / l * d, f.pos.z + dz / l * d); };
    out.bears = G.foes.filter((x) => x.type === 'bear' && x.id.startsWith('wild:')).length; /* (the lodge's keeps its den: Session 3841) */ out.off = [f.ai, f.wild.st, Math.round(f.dist(p) / 10), !p.steep && p.grounded].join();
    out.built = W.BEARS.filter((k) => k.route.some((a, i) => { const b = k.route[(i + 1) % k.route.length]; for (let u = 0; u <= 1; u += 0.02) { const x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u; if (G.Zones.vale.groundAt(x, z, 1e9) > G.Land.heightAt(x, z) + 1 || G.Land.heightAt(x, z) < 0.5) return true; } return false; })).map((k) => k.id).join();
    to(30); sec(1.5); out.watch = [f.ai, f.wild.st, !f.act].join(); to(18); sec(1); out.warn = [f.ai, f.wild.st, f.act && f.act.def.name].join();
    to(30); sec(9); out.kept = [f.ai, f.wild.st, f.hp === f.hpMax].join(); to(18); sec(6.5); out.came = f.ai;
    const d0 = S.w.day; f.hp = 0; f.onDie(p, 0, 0); sec(1); G.go(0, 150); spawnFoes(); sec(1); out.empty = G.foes.filter((x) => x.id === f.id).length; out.back = 0;
    for (let i = 1; i <= 4 && !out.back; i++) { S.w.day = d0 + i; sec(1.2); if (G.foes.some((x) => x.id === f.id && !x.dead)) out.back = i; }
    p.hp = p.hpMax; G.jump('stalker-night'); sec(1.5); f = G.foes.find((x) => x.type === 'stalker'); out.night = f ? [f.id === 'wild:stalker:' + W.huntAt(1).id, f.ai, Math.round(f.dist(p) / 10), !p.steep && p.grounded].join() : 'none';
    let n = 0; while (f && f.ai !== 'fight' && n++ < 600) G.run(1, 1 / 30); out.found = Math.round(n / 30);
    G.go(p.pos.x + 400, p.pos.z); G.sky.hour = 12; sec(60); out.day = G.foes.filter((x) => x.type === 'stalker').length; out.errs = G.errs.length;
    return out;
  });
  t.check('the bear and the stalker in the world: two bears in the vale on rounds that cross nothing built, one sixty metres off left alone, watching at thirty, roaring at eighteen, letting one who backs off be, and fighting one who stays; its wood empty when it falls and a bear there again within four days; the stalker in tonight’s stretch of the Deepwood, on one who stands there inside a quarter of a minute, and gone by day',
    wild.bears === 2 && wild.off === 'idle,calm,6,true' && wild.built === '' && wild.watch === 'idle,watch,true' && wild.warn === 'idle,warn,roar' && wild.kept === 'idle,watch,true' && wild.came === 'fight' && wild.empty === 0 && wild.back >= 2 && wild.back <= 4
    && wild.night === 'true,idle,5,true' && wild.found >= 8 && wild.found <= 14 && wild.day === 0 && wild.errs === 0, JSON.stringify(wild));
  /* the Duelists (Session 3423; actors/duelist.js): a kind met now and then. Nobody waits on the first day; a place's
     roll for a day is the same whenever it is asked; no two of a region wait within sight on any of a thousand days; in
     their jump one waits forty metres off on level dry ground and lets you pass; beaten, it leaves gold, a draught and
     a piece of gear, the world remembers it by place and day, and it is not back that day but another is on a later one */
  const duel = await page.evaluate(async () => {
    const D = await import('/src/actors/duelist.js'), { S } = await import('/src/game/state.js'), { spawnFoes } = await import('/src/actors/foes.js'), was = G.noDraw;
    const all = () => G.foes.filter((f) => String(f.id).startsWith('duel:')), o = { places: Object.values(D.DUELS).map((q) => q.length).join(), sight: 0, n: 0, regions: Object.keys(D.DUELS).length };   /* (by the region: a new one has places of its own; Session 3755) */
    for (let d = 1; d <= 1000; d++) for (const r in D.DUELS) { const w = D.DUELS[r].filter((q) => D.waits(q.id, d)); o.n += w.length; if (d === 1 && w.length) o.sight = -1; for (const a of w) for (const b of w) if (a !== b && Math.hypot(a.x - b.x, a.z - b.z) < D.DUELING.apart) o.sight++; }
    o.same = JSON.stringify(D.duelRows('vale', 14)) === JSON.stringify(D.duelRows('vale', 14)) && JSON.stringify(D.duelRows('deepwood', 9)) === JSON.stringify(D.duelRows('deepwood', 9));
    G.jump('duelist-road'); G.noDraw = true; G.run(60, 1 / 30);
    const p = G.player, f = all()[0], day = S.w.day;
    o.met = [all().length, f && f.id === 'duel:wayside:' + day, f && f.name, f && Math.round(f.dist(p)), !p.steep, f && f.ai, f && f.unique, f && f.pos.y > 0.5].join();
    G.go(f.pos.x, f.pos.z - 38); G.run(90, 1 / 30); o.passed = f.ai;
    f.hp = 0; f.onDie(p, 0, 0); G.run(8, 1 / 30);
    const got = S.w.drops.filter((d) => d.k.startsWith('foe:' + f.id + ':')); o.left = [got.some((d) => d.id === 'gold'), got.some((d) => d.id === 'draught'), got.filter((d) => d.id !== 'gold' && d.id !== 'draught' && d.id !== 'duelist_clasp').length, got.some((d) => d.id === 'duelist_clasp')].join();
    o.dead = S.w.dead['duel:wayside:' + day] === true; spawnFoes(); o.back = all().length;
    S.w.day = D.duelDay('wayside', () => true, day + 1); spawnFoes(); o.later = all().some((q) => q.id === 'duel:wayside:' + S.w.day);
    /* its bow (Session 3650): begun within two seconds of its seeing you, harmless, and whatever strikes it then, from behind and unblockable as well, is turned and answered; once a fight */
    const { strike } = await import('/src/game/combat.js'), C = new THREE.Vector3(), e = () => G.foes.find((q) => q.id === 'duelist:0'); G.jump('duelist'); G.noDraw = true; G.run(30, 1 / 60);
    let q = e(), n = 0; const close = () => { G.go(q.pos.x + q.fx * 2.5, q.pos.z + q.fz * 2.5); n = 0; while (!q.bowing && n++ < 90) G.step(1 / 60); }; close(); const h0 = G.player.hp; n = 0; while (q.bowing && n++ < 400) G.step(1 / 60); o.bow = [n > 180 && n < 260, G.player.hp === h0].join(); G.run(60, 1 / 60); o.once = !q.bowing;
    q.reset(); G.run(2, 1 / 60); close(); G.player.pos.set(q.pos.x - q.fx * 1.6, q.pos.y, q.pos.z - q.fz * 1.6); const h1 = q.hp; o.turned = [q.bowing, strike(G.player, q, { dmg: 9, post: 9, crit: true, unblockable: true }, { n: 1, charge: 1 }, q.centre(C)), q.hp === h1, q.bowing].join(); n = 0; while (!(q.act && q.act.def.name === 'du_retort') && n++ < 120) G.step(1 / 60); o.answers = n < 120;
    o.errs = G.errs.length; G.noDraw = was; return o;
  });
  t.check('a Duelist bows before it fights, once and harmless, and a blow struck at it then is turned from any side and answered (Session 3650)', duel.bow === 'true,true' && duel.once && duel.turned === 'true,parry,true,false' && duel.answers, JSON.stringify(duel));
  t.check('the Duelists: three places or more in each region, nobody on the first day and never two in sight on a thousand, the same roll whenever it is asked; in their jump one waits forty metres off and lets you pass; beaten it leaves gold, a draught, one piece of gear and its clasp (Session 3433), is not back that day, and another waits on a later one',
    duel.places.split(',').every((n) => +n >= 3) && duel.sight === 0 && duel.n > 750 * duel.regions && duel.n < 1500 * duel.regions && duel.same && duel.met === '1,true,Duelist,40,true,idle,true,true' && duel.passed === 'idle' && duel.left === 'true,true,1,true' && duel.dead && duel.back === 0 && duel.later && duel.errs === 0, JSON.stringify(duel));

  /* the Deepwood's own (Session 3394): twelve, made only there; at four hours of the day nobody of them stands in water,
     on a face, inside a trunk or a rock, or within 60 m of where a traveller from the pass arrives; in their jump the
     wolves come on behind their alpha and have seen you inside half a minute; and the alpha gives up the tier's pelts */
  const wood = await page.evaluate(async () => {
    const { PACKS } = await import('/src/world/layout.js'), { steepAt } = await import('/src/actors/actor.js'), { S } = await import('/src/game/state.js'), { CAMPS } = await import('/src/world/woodcamps.js'), Land = G.Land, was = G.noDraw, p = G.player;
    G.jump('wood-pack'); G.run(3, 1 / 30);
    const Z = G.Zones.deepwood, mine = G.foes.filter((f) => f.id.startsWith('pack:greywood:')), lead = mine[0], all = () => G.foes.filter((f) => f.route && f.id.startsWith('pack:'));
    const inside = (f) => { for (let cz = Math.floor((f.pos.z - 4) / 8); cz <= Math.floor((f.pos.z + 4) / 8); cz++) for (let cx = Math.floor((f.pos.x - 4) / 8); cx <= Math.floor((f.pos.x + 4) / 8); cx++) for (const it of Z.grid.get(cx + ',' + cz) || []) if (it.t === 0 && Math.hypot(f.pos.x - it.x, f.pos.z - it.z) < it.r) return true; return false; };
    const out = { region: G.region, packs: PACKS.deepwood.length, vale: PACKS.vale.length, bodies: all().length, valeBodies: G.foes.filter((f) => f.zone !== 'deepwood' && f.zone !== 'gate2' /* the lesser gate is the Deepwood's own room (Session 3437) */).length, level: !p.steep, lead: [lead.type, lead.name, lead.tier, lead.unique].join(), near: mine.map((f) => Math.round(f.dist(p))), bad: [] };
    let t = 0; while (t < 30 && !mine.some((f) => f.ai !== 'idle')) { G.run(6, 1 / 30); t += 0.2; } out.seen = +t.toFixed(1);
    const here = [p.pos.x, p.pos.z];
    for (const hr of [2, 8.1, 13.3, 19.7]) { G.go(900, 900); G.sky.hour = hr; G.run(4, 1 / 30);
      for (const f of all()) { const x = f.pos.x, z = f.pos.z, h = Land.heightAt(x, z); if (h < Land.waterAt(x, z) + 0.3 || steepAt(Z, x, z) || (inside(f) && !f.stay /* the lookout's archer stands on its rock */) || Math.hypot(x - 800, z - 382) < 60 || Math.hypot(x - 1012, z - 360) < 150) out.bad.push(hr + ' ' + f.id); } }
    G.sky.hour = 8.1; G.run(4, 1 / 30); G.go(lead.pos.x + 40, lead.pos.z); G.run(2, 1 / 30); lead.hp = 0; lead.onDie(p, 0, 0); G.run(8, 1 / 30);
    out.pelts = S.w.drops.filter((d) => d.k.startsWith('foe:' + lead.id + ':') && d.id === 'wolf_pelt').reduce((n, d) => n + (d.n || 1), 0);
    /* the three that keep a place (Session 3402; world/woodcamps.js): in their jump the lookout's three are thirty metres off, the archer two
       metres up on the rock and still there five seconds on, nobody roused; the den's and the wallow's stand where they are built */
    G.jump('wood-camp'); G.run(3, 1 / 30); const up = (f) => +(f.pos.y - Land.heightAt(f.pos.x, f.pos.z)).toFixed(1), at = (id) => G.foes.filter((f) => f.id.startsWith('pack:' + id + ':'));
    const look = at('lookout'); out.camp = [!p.steep, look.map((f) => f.type).join(), look.every((f) => f.dist(p) > 26 && f.dist(p) < 34), up(look[0])].join(); G.run(150, 1 / 30); out.camp += ',' + [up(look[0]), look.every((f) => f.ai === 'idle'), look[0].tier].join();
    /* each has a jump-in of its own (Session 3416): on level ground, the three ahead and unroused five seconds on */
    out.kept = ['den', 'wallow'].map((id) => { G.jump('wood-' + id); G.run(150, 1 / 30); const c = CAMPS[id], F = at(id), home = id === 'den' ? F.filter((f) => f.asleep) : F /* the den's three are in it or out of it by the hour (Session 3522): by day two asleep inside, behind the bank */; if (p.steep || !F.every((f) => f.ai === 'idle') || !home.every((f) => f.dist(p) > 18 && f.dist(p) < 36)) return 'jump ' + id + ' ' + F.map((f) => f.ai + Math.round(f.dist(p))).join(); return F.map((f) => f.type).join('') + ':' + F[0].tier + ':' + home.every((f) => Math.hypot(f.pos.x - c.x, f.pos.z - c.z) < (id === 'den' ? 18 : 9)); }).join();
    /* the den by the hour (Session 3522; world/woodden.js): by day two of its three asleep inside and one out, by night one asleep and two out, the same three bodies; nobody roused by one who stands twenty metres off */
    { const tally = () => { const F = at('den'); return [F.filter((f) => f.asleep).length, F.filter((f) => !f.asleep && f.dist(p) > 60).length, F.every((f) => f.ai === 'idle')].join(); }; G.jump('wood-den'); G.run(150, 1 / 30); out.den = tally(); G.jump('wood-den-night'); G.run(150, 1 / 30); out.den += ' ' + tally(); }
    G.noDraw = was; out.errs = G.errs.length;
    return out;
  });
  t.check('the Deepwood’s packs: forty-seven of its own (twelve, and the thirty-five of Session 3402) and none of the vale’s, nobody in water, on a face, in a trunk, by where a traveller arrives or within 150 m of the pass at four hours of the day; the lookout’s archer keeps his rock, the den and the wallow are kept, and the den’s three are two asleep inside by day and one by night; in their jump three wolves come on from under forty metres behind an alpha and have seen you inside half a minute; the alpha is a wolf of the wood’s tier and gives up four pelts (three, and one for its grade)',
    wood.region === 'deepwood' && wood.packs === 47 && wood.vale === 19 && wood.bodies === 117 && wood.valeBodies === 0 && wood.level && wood.lead === 'alpha,Wolf,3,false' && wood.near.every((d) => d >= 30 && d <= 42) && wood.seen < 30 && wood.bad.length === 0 && wood.pelts === 4 && wood.camp === 'true,archer,bandit,bandit,true,2,2,true,2' && wood.kept === 'alphawolfwolf:3:true,boarboarboar:2:true' && wood.den === '2,1,true 1,2,true' && wood.errs === 0, JSON.stringify(wood));

  /* a horse (Session 3485; actors/horse.js, world/paddock.js): the paddock's three are no enemy's kind, keep inside
     their fence for a minute left alone, and the fence stops a walker while its gate lets one in; a drawn weapon
     moves one off, a body walked at one is put off it; a walk is four beats, a trot two and a canter three; and the
     nine at the rail stand only on their own jump-in, saddled, each in another coat */
  const horse = await page.evaluate(async () => {
    const { PADDOCK: P } = await import('/src/world/paddock.js'), { inShape, COAT_IDS } = await import('/src/actors/horse.js'), was = G.noDraw, p = G.player; G.noDraw = true;
    G.jump('horse'); G.run(20, 1 / 30);
    const H = G.horses.list.filter((h) => /^paddock:\d$/.test(h.id)), row = G.horses.list.filter((h) => h.id.startsWith('paddock:row:')), keep = { box: [P.x, P.z, P.hx, P.hz, 0] };
    const out = { zone: G.zone, level: !p.steep, n: H.length, coats: H.map((h) => h.rig.coat.name).join(), seen: H.filter((h) => h.root.visible).length, row0: row.filter((h) => h.root.visible).length, foes: G.foes.filter((f) => /horse|paddock/.test(f.id + f.type)).length, tris: Math.max(...G.horses.list.map((h) => h.rig.tris + h.rig.tackTris)) };
    G.go(P.x, P.z + 60); out.out = 0; out.went = 0; const at0 = H.map((h) => [h.pos.x, h.pos.z]);
    for (let i = 0; i < 60 * 20; i++) { G.run(1, 1 / 20); for (const h of H) if (!inShape(keep, h.pos.x, h.pos.z, 0.5)) out.out++; }
    out.went = H.filter((h, i) => Math.hypot(h.pos.x - at0[i][0], h.pos.z - at0[i][1]) > 1).length;
    const walk = (x, z, n = 150) => { G.go(x, z, 0); G.cam.yaw = 0; G.hold('forward', true); G.run(n, 1 / 30); G.hold('forward', false); G.run(2, 1 / 30); };
    const aside = () => { for (const h of H) { h.pos.x = P.x + 14; h.pos.z = P.z - 9; h.to = null; h.v = 0; } };
    aside(); walk(P.x + 8, P.z + P.hz + 4); out.fence = p.pos.z > P.z + P.hz;
    aside(); walk(P.x + P.gate, P.z + P.hz + 4); out.gate = p.pos.z < P.z + P.hz - 3;
    const h = H[0], put = (dx, dz, yaw) => { aside(); h.pos.x = p.pos.x + dx; h.pos.z = p.pos.z + dz; h.yaw = yaw; h.to = null; h.v = 0; h.mode = 'stand'; h.t = 99; h.seen = 99; h.shyT = -9; };
    G.go(P.x, P.z + 4, 0); put(3, 0, 0); G.run(10, 1 / 30); const d0 = h.dist(p); p.sheath(true); G.run(70, 1 / 30); out.shy = h.dist(p) - d0 > 1.2; p.sheath(false); G.run(4, 1 / 30);
    G.go(P.x, P.z + 4, 0); put(0, -3, Math.PI / 2); G.cam.yaw = 0; G.hold('forward', true); for (let i = 0; i < 90; i++) { h.to = null; h.t = 99; h.seen = 99; G.run(1, 1 / 30); } G.hold('forward', false); out.push = +(p.pos.z - h.pos.z).toFixed(1);
    const a = h.anim, log = [], step = a.onStep; a.onStep = (i) => log.push(a.t); out.beats = [];
    for (const [g, v] of [['walk', 1.6], ['trot', 3.6], ['canter', 6.6]]) { const s = { x: h.pos.x, y: h.pos.y, z: h.pos.z, yaw: 0, zone: 'deepwood', v, turn: 0 }; for (let i = 0; i < 360; i++) a.update(1 / 120, s); log.length = 0; const t0 = a.t; for (let i = 0; i < 600; i++) a.update(1 / 120, s);
      const stride = (a.t - t0) / (log.length / 4); let n = 1; for (let i = 1; i < 4; i++) if (log[i] - log[i - 1] > 0.04 * stride) n++; out.beats.push(n); }
    a.onStep = step; out.beats = out.beats.join();
    G.jump('horse-row'); G.run(20, 1 / 30); const r2 = G.horses.list.filter((q) => q.id.startsWith('paddock:row:'));
    out.row = r2.filter((q) => q.root.visible && q.tack).length; out.rowCoats = new Set(r2.map((q) => q.rig.coat.name)).size === COAT_IDS.length; out.rowLevel = !p.steep; out.rowNear = +Math.min(...r2.map((q) => q.dist(p))).toFixed(0);
    /* Hearthwick's stable (Sessions 3503 and 3901; world/wickstable.js): before Wat is answered every stall holds a horse, one of them saddled, one stands saddled at the rail and his own grey at the next; three are shut in the paddock; half a minute and each is still where it was put */
    G.jump('hearthwick-stable'); G.run(900, 1 / 30); { const { STALLS } = await import('/src/world/hearthwick.js'), W = G.horses.list.filter((q) => q.id.startsWith('wick:horse:')), st = W.filter((q) => q.id !== 'wick:horse:rail'), at = (id) => G.horses.list.filter((q) => q.id.startsWith(id) && q.root.visible).length;
      out.wick = { n: W.length, seen: W.filter((q) => q.root.visible).length, stalled: st.filter((q) => STALLS.some((k) => Math.hypot(k.x - q.pos.x, k.z - q.pos.z) < 1.4 && Math.abs(k.y - q.pos.y) < 0.2)).length, bare: st.filter((q) => !q.tack).length, coats: new Set(W.map((q) => q.rig.coat.name)).size, rail: W.filter((q) => q.tack && Math.hypot(q.pos.x - 350.25, q.pos.z - 363.5) < 1.5).length, field: at('wick:field:'), grey: at('wick:grey'), level: !p.steep }; }
    /* riding, on its two links only (Session 3517; game/ride.js): up, the paces, the gallop's wind, the rail refused and jumped, thrown at a gallop, the whistle, and the wood */
    { const R = G.ride, r = out.ride = { none: !R.mount && !(G.prompt && G.prompt.type === 'ride') }, { COURSE } = await import('/src/world/ridecourse.js'), { heightAt } = await import('/src/world/land.js');
      G.jump('ride'); G.run(30, 1 / 30); const m = R.mount; r.there = !!m && m.dist(p) < 3 && !G.foes.includes(m) && !G.actors.includes(m); r.ask = !!G.prompt && G.prompt.label;
      G.tap('interact'); G.run(200, 1 / 60); r.on = R.phase === 'on' && p.mode === 'ride' && Math.hypot(p.pos.x - m.pos.x, p.pos.z - m.pos.z) < 0.01; r.bar = !!document.querySelector('.ride-wind');
      const pace = []; for (let i = 0; i < 3; i++) { G.tap('forward'); G.run(300, 1 / 60); pace.push(+m.v.toFixed(1)); } r.pace = pace.join();
      G.hold('sprint', true); G.run(240, 1 / 60); r.gallop = +m.v.toFixed(1); r.wind = +m.wind.toFixed(2);
      const at = [m.pos.x, m.pos.z]; G.emit('hit', { id: 'test', team: 'foe', pos: p.pos.clone(), yaw: 0, kind: {} }, p, 0, {}); G.run(3, 1 / 60); G.hold('sprint', false); r.thrown = !R.phase && !!p.down;
      G.run(600, 1 / 60); r.ran = +Math.hypot(m.pos.x - at[0], m.pos.z - at[1]).toFixed(0); r.up = p.mode === 'move' && !p.dead;
      G.go(m.pos.x + 30, m.pos.z + 3, 0); G.run(30, 1 / 60); G.tap('spell'); G.run(600, 1 / 60); r.came = +m.dist(p).toFixed(1);
      /* the rail on the verge: it stops a horse that is not asked to jump, and a jump clears it */
      const o = COURSE.rail, put = () => { m.pos.set(o.x + 14, heightAt(o.x + 14, o.z), o.z); m.yaw = Math.PI / 2; m.v = 7.6; m.gear = 3; m.vel.set(0, 0, 0); m.grounded = true; };
      G.go(m.pos.x, m.pos.z + 1.6, 0); G.run(10, 1 / 60); G.tap('interact'); G.run(200, 1 / 60); r.again = R.phase === 'on';
      put(); G.run(240, 1 / 60); r.stopped = m.pos.x > o.x && m.v < 1;
      put(); for (let i = 0; i < 300 && m.pos.x > o.x + 3; i++) G.run(1, 1 / 60); G.tap('jump'); G.run(120, 1 / 60); r.cleared = m.pos.x < o.x - 2;
      G.hold('back', true); G.run(180, 1 / 60); G.hold('back', false); G.tap('interact'); G.run(90, 1 / 60); r.down = !R.phase && p.mode === 'move' && m.dist(p) > 0.6 && m.dist(p) < 2;
      G.jump('ride-wood'); G.run(30, 1 / 30); const w = R.mount; r.wood = !!w && w.dist(p) < 3; if (w) { G.tap('interact'); G.run(200, 1 / 60); for (let i = 0; i < 4; i++) { G.tap('forward'); G.run(270, 1 / 60); } r.woodV = +w.v.toFixed(1); let slow = 99, stop = 0; G.on('refused', () => { stop++; }); G.hold('forward', true); G.hold('sprint', true); G.run(90, 1 / 60); const wx = w.pos.x, wz = w.pos.z; for (let i = 0; i < 300; i++) { w.wind = 1; G.run(1, 1 / 60); slow = Math.min(slow, w.v); } G.hold('forward', false); G.hold('sprint', false); r.race = slow > 11 && !stop && Math.hypot(w.pos.x - wx, w.pos.z - wz) > 60 && G.Land.forestAt(w.pos.x, w.pos.z) > 0.55; r.slow = [slow.toFixed(1), stop, G.Land.forestAt(w.pos.x, w.pos.z).toFixed(2), w.pos.x | 0, w.pos.z | 0].join(); }
      /* and a link begun again from the saddle leaves you on your feet where it begins, the horse on its row */
      G.jump('ride'); G.run(10, 1 / 30); r.fresh = !R.phase && p.mode === 'move' && !p.riding && !!R.mount && R.mount.dist(p) < 3;
      /* the second pass (Session 3533): forward held goes up through the paces with no second press; the jump is a metre and a half; getting down across a slope leaves the body upright, square to the horse and able to walk; and `ride-pick` stands three whose five numbers differ, each named in its prompt */
      { const m2 = R.mount, q = new THREE.Quaternion(), up = new THREE.Vector3(), tilt = (o) => { o.getWorldQuaternion(q); up.set(0, 1, 0).applyQuaternion(q); return Math.acos(Math.min(1, up.y)) * 180 / Math.PI; };
        G.tap('interact'); G.run(260, 1 / 60); G.hold('forward', true); G.run(300, 1 / 60); G.hold('forward', false); r.held = m2.gear === 3 && m2.v > 6.5;
        G.tap('jump'); let top = 0; for (let i = 0; i < 90; i++) { G.run(1, 1 / 60); top = Math.max(top, m2.pos.y - heightAt(m2.pos.x, m2.pos.z)); } r.rise = +top.toFixed(2);
        G.hold('back', true); G.run(180, 1 / 60); G.hold('back', false); m2.pos.set(304, heightAt(304, 379.5), 379.5); m2.yaw = 0; m2.v = 0; m2.gear = 0; G.run(60, 1 / 60); r.sloped = +tilt(p.rig.root).toFixed(0);
        let step = 0, pr = p.rig.root.getWorldPosition(new THREE.Vector3()); G.tap('interact'); for (let i = 0; i < 150; i++) { G.run(1, 1 / 60); const a = p.rig.root.getWorldPosition(new THREE.Vector3()); step = Math.max(step, a.distanceTo(pr)); pr = a; } r.step = +step.toFixed(3);
        r.upright = +tilt(p.rig.root).toFixed(2); r.square = Math.abs(Math.atan2(Math.sin(p.yaw - m2.yaw), Math.cos(p.yaw - m2.yaw))) < 0.01 && p.mode === 'move' && !R.phase;
        const x0 = p.pos.x, z0 = p.pos.z; G.hold('forward', true); G.run(40, 1 / 60); G.hold('forward', false); r.walks = Math.hypot(p.pos.x - x0, p.pos.z - z0) > 1; }
      G.jump('ride-pick'); G.run(30, 1 / 30); const { HORSES } = await import('/src/game/ride.js'), F = ['speed', 'accel', 'stamina', 'agility', 'jump'];
      r.pick = R.all.length; r.rows = Object.keys(HORSES).length === 3 && F.every((f) => new Set(Object.values(HORSES).map((h) => h[f])).size === 3); r.level = !p.steep;
      const g = R.all[0]; G.go(g.pos.x + Math.cos(g.yaw) * -1.3, g.pos.z + Math.sin(g.yaw) * 1.3, g.yaw); G.run(20, 1 / 60); r.named = !!G.prompt && G.prompt.label; }
    /* a giant hare, on her two links only (Session 3808; game/hares.js): up, over the field's wall and the old fold that is taller than a man; a jink; called over a wall; and put by with her fold when the link is left */
    { const R = G.ride, Z = G.Zones.vale, r = out.hare = {}, up = () => { G.jump('hare'); G.run(30, 1 / 30); const m = R.mount; G.go(m.pos.x + 1.6, m.pos.z + 0.6, Math.PI / 2); G.run(20, 1 / 60); r.ask = G.prompt && G.prompt.label; R.up(); G.run(230, 1 / 60); return m; }; const m = up(); r.on = R.phase === 'on' && m.root.visible; r.fold = Z.blocked(-222, 13.6, 254);
      { const { HORSES } = await import('/src/game/ride.js'); r.fast = m.pace[3] > 7.3 * 1.4 && Object.values(HORSES).every((h) => m.pace[4] > h.speed * 1.5) && m.pace[4] * m.h.stamina > 900; } /* faster at a lope than a man sprinting, and a kilometre at a run (Session 4004) */
      m.pos.set(-212, 13.6, 254); m.yaw = G.cam.yaw = Math.PI / 2; m.v = 12; m.gear = 3; G.hold('forward', true); G.hold('sprint', true); G.run(2, 1 / 60); G.tap('jump'); G.run(75, 1 / 60); r.over = m.pos.x < -224 && m.grounded && m.v > 12;
      const y0 = m.yaw; G.cam.yaw = m.yaw + 2; G.run(20, 1 / 60); r.jink = m.yaw - y0 > 1.8; G.run(20, 1 / 60); r.back = m.v > 14; G.hold('forward', false); G.hold('sprint', false); G.run(120, 1 / 60); R.askDown = true; G.run(120, 1 / 60); r.down = !R.phase && p.mode === 'move';
      G.go(-180, 262, 0); m.pos.set(-200, 15, 262); m.v = 0; G.run(10, 1 / 60); R.whistle(); G.run(300, 1 / 60); r.came = +m.dist(p).toFixed(1);
      G.jump('hare-horse'); G.run(30, 1 / 30); r.two = R.all.length; G.jump('hamlet'); G.run(30, 1 / 30); r.gone = !R.all.length && !Z.blocked(-222, 13.6, 254); }
    /* her chase, on its two links only (Sessions 3808 and 3827; game/harehunt.js): run at, she keeps away, round one of the rings; a gate shut stops her and you; of a pair of turning stones one goes down as the other comes up;
       cornered she lies still; the stone gives the sprint and opens everything; within a stride she stops and is ridden; and no other link has any of it */
    { const R = G.ride, r = out.hunt = {}, H = G.hareHunt, S = G.S; G.jump('hare-chase'); G.run(30, 1 / 30); let near = 99; const run = (n) => { for (let i = 0; i < n; i++) { G.cam.yaw = Math.atan2(p.pos.x - H.m.pos.x, p.pos.z - H.m.pos.z); G.run(1, 1 / 60); near = Math.min(near, H.m.dist(p)); } };
      r.start = [H.stage, !!S.c.swift, G.prompt ? G.prompt.label : ''].join(); const lit = () => [H.light.k, H.m.rig.mesh.visible, H.light.body.visible].join(); r.light = [lit()]; G.hold('forward', true); G.hold('sprint', true); run(600); G.hold('forward', false); G.hold('sprint', false); r.kept = near > 6; r.ditch = /^[onsw]/.test(H.at); r.off = Math.round(H.m.dist(p));
      G.go(-867, -327.8, 0); G.run(20, 1 / 60); r.gate = G.prompt && G.prompt.label; G.tap('interact'); G.run(10, 1 / 60); r.shut = G.prompt && G.prompt.label; r.solid = G.Zones.vale.blocked(-867.2, G.Zones.vale.groundAt(-867.2, -330.2, 60) + 1, -330.2);
      const slabs = () => [[-905.2, -290.7], [-917.3, -308.9]].map(([x, z]) => G.Zones.vale.blocked(x, G.Land.heightAt(x, z) + 1, z)).join(); r.slabs = slabs(); G.go(-902.9, -289, 0); G.run(20, 1 / 60); r.turn = G.prompt && G.prompt.label; G.tap('interact'); G.run(10, 1 / 60); r.slabs += ' ' + slabs();
      G.jump('hare-stone'); G.run(60, 1 / 30); G.run(330, 1 / 60); r.lies = [H.stage, H.m.act, !!S.c.swift].join(); r.light.push(lit()); G.go(-904, -316.4, 0); G.run(20, 1 / 60); r.ask = G.prompt && G.prompt.label; G.tap('interact'); for (let i = 0; i < 500 && H.stage === 'lying'; i++) G.run(1, 1 / 60); G.run(300, 1 / 60) /* a second and three quarters of fright, and then she is off (Session 3964) */; r.woke = [H.stage, !!S.c.swift, G.Zones.vale.blocked(-874.4, 47.9, -320)].join(); r.ran = H.m.dist(p) > 25; r.light.push(lit());
      p.pos.copy(H.m.pos); p.pos.x += 1.4; G.run(90, 1 / 60); r.had = [H.stage, H.m.state].join(); G.run(90, 1 / 60); r.light.push(lit()); r.light = r.light.join(' '); G.go(H.m.pos.x + 1.4, H.m.pos.z, 0); G.run(20, 1 / 60); r.up = G.prompt && G.prompt.label; G.jump('rath'); G.run(30, 1 / 30); const gone = !H.m && !R.all.length && !G.Zones.vale.blocked(-867.2, G.Zones.vale.groundAt(-867.2, -330.2, 60) + 1, -330.2) && !S.c.swift; G.jump('hare-chase'); G.run(30, 1 / 30); G.go(-904, -316.4, 0); G.run(2, 1 / 60); const lamp = () => H.made.awake(); r.first = [H.stage, !!S.c.swift, lamp(), G.prompt ? G.prompt.label : ''].join(); G.jump('hare-stone'); G.run(60, 1 / 30); G.run(330, 1 / 60); r.dark = [lamp()]; G.go(-816, -318, 0); G.run(60, 1 / 60); r.dark = [...r.dark, lamp(), H.stage].join(); G.jump('rath'); G.run(30, 1 / 30); r.gone = gone && !(G.prompt && /stone/.test(G.prompt.label));
      /* and where she is somebody's (`G.sitters`), her rein is taken and she is not ridden */
      const sat = G.sitters; let rein = 0; G.on('hareRein', () => { rein++; }); G.sitters = { ...sat, hare: () => null, hers: () => true }; G.jump('hare-stone'); G.run(60, 1 / 30); G.run(330, 1 / 60); G.go(H.m.pos.x + 1.6, H.m.pos.z, 0); G.run(20, 1 / 60); r.rein = [G.prompt && G.prompt.label]; G.tap('interact'); G.run(20, 1 / 60); r.rein = [...r.rein, H.stage, rein, G.prompt ? G.prompt.label : ''].join(); G.sitters = sat; G.jump('rath'); G.run(30, 1 / 30); }
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('a horse: three in the paddock in three coats and none an enemy; a minute alone and none is over the fence and some have moved; the fence stops a walker and the gate lets one in; a drawn weapon moves one off and a walker is put off its flank; a walk is four beats, a trot two, a canter three; the nine coats stand saddled at the rail on their own jump-in and not on the other; under 8,000 triangles each',
    horse.zone === 'deepwood' && horse.level && horse.n === 3 && horse.coats === 'chestnut,dapple grey,bay' && horse.seen === 3 && horse.row0 === 0 && horse.foes === 0 && horse.tris < 8000 && horse.out === 0 && horse.went >= 1 && horse.fence && horse.gate && horse.shy && horse.push > 0.6 && horse.beats === '4,2,3'
    && horse.row === 9 && horse.rowCoats && horse.rowLevel && horse.rowNear >= 4 && horse.rowNear <= 12 && horse.errs === 0, JSON.stringify(horse));
  /* Hodge's hare once the stone has woken (Session 3964): she always goes, one who holds sprint has her in half a minute, she is ridden to him, and his first words are of what he saw */
  const back = await page.evaluate(async () => {
    const { Talk } = await import('/src/game/quests.js'), was = G.noDraw, e0 = G.errs.length, p = G.player, H = G.hareHunt, r = {}, to = (q) => { G.cam.yaw = Math.atan2(p.pos.x - q.x, p.pos.z - q.z); }; G.noDraw = true; const pick = (s) => Talk.pick(Talk.view.options.findIndex((o) => o.includes(s)));
    G.jump('hodge-run'); G.run(3, 1 / 30); const t0 = G.t; let far = 0; G.hold('forward', true); G.hold('sprint', true); for (let i = 0; i < 1500 && H.stage === 'free'; i++) { to(H.m.pos); G.run(1, 1 / 30); far = Math.max(far, H.m.dist(p)); } G.hold('sprint', false); G.hold('forward', false); r.secs = G.t - t0; r.far = far; r.had = H.stage; G.run(40, 1 / 30);
    G.hold('forward', true); for (let i = 0; i < 200 && !(G.prompt && G.prompt.label === 'Mount'); i++) { to(H.m.pos); G.run(1, 1 / 30); } G.hold('forward', false); G.tap('interact'); G.run(80, 1 / 30); r.up = p.mode;
    const F = G.hodge.T.folk; G.hold('forward', true); for (let i = 0; i < 700 && H.stage === 'had'; i++) { to(F.pos); G.run(1, 1 / 30); } G.hold('forward', false); G.run(80, 1 / 30); r.home = [H.stage, p.mode, G.prompt && G.prompt.label].join(); Talk.close(); Talk.open('hodge', F); r.says = [Talk.nid]; for (const w of ['I ran', 'She’s here', 'letters', 'warm']) { pick(w); r.says.push(Talk.nid); } r.says = r.says.join(' '); Talk.close(); G.noDraw = was; r.errs = G.errs.slice(e0).map(String); return r;
  });
  t.check('the hare runs once the stone wakes, is had inside half a minute, is ridden back to Hodge, and he speaks first of what he saw', back.had === 'had' && back.secs < 30 && back.far > 12 && back.up === 'ride' && back.home === 'kept,move,Talk to Hodge' && back.says === 'seen legs caught letters hand' && !back.errs.length, JSON.stringify(back));
  /* and borrowed when the errand is done (Session 3978): ridden from his camp, turned at the pass, and gone home by herself once left; your own horse's row is not touched */
  const lent = await page.evaluate(() => {
    const was = G.noDraw, e0 = G.errs.length, p = G.player, H = G.hareHunt, r = {}, to = (x, z) => { G.cam.yaw = Math.atan2(p.pos.x - x, p.pos.z - z); }; G.noDraw = true; G.jump('hodge-borrow'); G.run(40, 1 / 30); const row = JSON.stringify(G.S.w.horse), home = [H.m.pos.x, H.m.pos.z];
    const up = () => { for (let i = 0; i < 120 && !(G.prompt && G.prompt.label === 'Ride Dorcas'); i++) { to(H.m.pos.x, H.m.pos.z); G.hold('forward', true); G.run(1, 1 / 30); } G.hold('forward', false); G.tap('interact'); G.run(90, 1 / 30); return p.mode; };
    r.up = up(); G.ride.off(); G.go(-900, 32, 0); H.put(-898.5, 32, 0); H.loan = 'out'; H.left = 0; G.run(10, 1 / 30); r.again = up(); G.hold('forward', true); G.hold('sprint', true); for (let i = 0; i < 300; i++) { to(-1024, 30); G.run(1, 1 / 30); } G.hold('forward', false); G.hold('sprint', false); r.zone = G.zone; r.x = p.pos.x;
    G.ride.off(); G.go(p.pos.x + 60, 32, 0); for (let i = 0; i < 900 && H.loan; i++) G.run(1, 1 / 30); G.run(300, 1 / 30); r.home = Math.hypot(H.m.pos.x - home[0], H.m.pos.z - home[1]) < 3 && !H.loan; r.row = JSON.stringify(G.S.w.horse) === row; G.noDraw = was; r.errs = G.errs.slice(e0).map(String); return r;
  });
  t.check('Hodge’s hare is borrowed from his camp, will not go over the pass, and goes home when she is left', lent.up === 'ride' && lent.again === 'ride' && lent.zone === 'vale' && lent.x > -1005 && lent.home && lent.row && !lent.errs.length, JSON.stringify(lent));
  /* diving, on its three links only (Session 3614; game/diving.js) */
  const dive = await page.evaluate(async () => {
    const was = G.noDraw, p = G.player, out = {}; G.noDraw = true; const cap = () => [!!G.diving, !!G.Zones.vale.rock, G.chests.some((c) => String(c.def.id).startsWith('dive:'))].join();
    G.jump('dive'); G.run(30, 1 / 30); out.there = cap(); p.pos.set(820, -1.25, 712); G.run(20, 1 / 60); out.afloat = p.afloat; G.tap('walk'); G.run(120, 1 / 60); out.under = p.mode + (p.pos.y < -2) + (G.diving.breath < 28.5); out.save = !!G.Save.cannot() && G.Save.write() === false;
    G.diving.breath = 0; const hp = p.hp; G.run(120, 1 / 60); out.drown = Math.round(hp - p.hp); G.hold('jump', true); for (let i = 0; i < 600 && p.mode === 'dive'; i++) G.run(1, 1 / 60); G.hold('jump', false); G.run(150, 1 / 60); out.air = p.mode + (G.diving.breath === 30) + !p.dead;
    G.jump('dive-magic'); G.run(30, 1 / 30); p.pos.set(820, -1.25, 712); G.run(20, 1 / 60); G.tap('walk'); G.run(60, 1 / 60); const m = p.mp; G.cam.pitch = 0; G.hold('forward', true); G.hold('sprint', true); G.run(50, 1 / 60); out.sprint = p.vel.length() < 6 && p.mp >= m; G.hold('sprint', false);
    /* the power is on jump, with a way asked for (Session 3648); up through the top with it on is a leap, which costs no health; and jump alone only rises */
    const b2 = G.diving.breath, m2 = p.mp; G.hold('jump', true); G.run(50, 1 / 60); out.thrown = p.vel.length() > 11 && b2 - G.diving.breath < 0.05 && m2 - p.mp > 12;
    const leap = () => { G.hold('forward', false); G.hold('jump', false); if (p.mode !== 'dive') { p.pos.set(820, -1.25, 712); p.vel.set(0, 0, 0); G.run(20, 1 / 60); G.tap('walk'); } G.run(30, 1 / 60); p.pos.set(820, -8, 712); p.mp = p.mpMax; G.cam.pitch = -0.8; G.hold('forward', true); G.hold('jump', true); for (let i = 0; i < 200 && p.mode === 'dive'; i++) G.run(1, 1 / 60); };
    leap(); G.hold('forward', false); G.hold('jump', false); const h0 = p.hp; let top = -9; for (let i = 0; i < 200 && p.mode === 'move'; i++) { G.run(1, 1 / 60); top = Math.max(top, p.pos.y); } out.leap = top >= 3 && top <= 4.5 && p.mode === 'dive' && p.hp >= h0;
    leap(); let gl = false; for (let i = 0; i < 90 && !gl; i++) { G.run(1, 1 / 60); gl = p.gliding; } out.glide = gl && p.pos.y > 3; G.hold('forward', false); G.hold('jump', false); G.run(150, 1 / 60);
    p.pos.set(820, -1.25, 712); if (p.mode !== 'dive') { p.vel.set(0, 0, 0); G.run(20, 1 / 60); G.tap('walk'); G.run(40, 1 / 60); } p.pos.y = -5; p.vel.set(0, 0, 0); const m3 = p.mp; G.hold('jump', true); for (let i = 0; i < 400 && p.mode === 'dive'; i++) G.run(1, 1 / 60); G.hold('jump', false); out.rise = p.mode === 'move' && p.grounded && p.mp >= m3;
    G.jump('hamlet'); G.run(30, 1 / 30); out.gone = cap(); p.pos.set(820, -1.25, 712); G.run(20, 1 / 60); G.tap('walk'); G.tap('sneak'); G.run(60, 1 / 60); out.plain = p.mode + (p.pos.y === -1.25); out.walk = p.walk; p.walk = false;   /* there C still turns walking on, and it stays on for every check after this one */
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('diving, on its three links only: C puts you under, breath runs, and no save is made there; with none left health goes slowly, and the top gives it all back; sprint is only swimming faster; the power, on jump with a way asked for, throws you and uses magicka and no breath, and up through the top with it on you leap 3 to 4.5 m clear, can glide from there, and fall back in unhurt; jump alone only rises; on any other link there is no rock, no chest and no diving, and the sea holds you up as it did',
    dive.there === 'true,true,true' && dive.afloat && dive.under === 'divetruetrue' && dive.save && dive.drown >= 9 && dive.drown <= 13 && dive.air === 'movetruetrue' && dive.sprint && dive.thrown && dive.leap && dive.glide && dive.rise && dive.gone === 'false,false,false' && dive.plain === 'movetrue' && dive.walk && dive.errs === 0, JSON.stringify(dive));
  /* a fight in the water, on it and under it (Session 3920; game/waterfight.js, world/sea-dead-fight.js) */
  const wet = await page.evaluate(() => {
    const was = G.noDraw, mini = G.hud.drawMini, p = G.player, out = {}; G.noDraw = true; G.hud.drawMini = () => {}; const D = () => G.seatown.dead, face = (b) => { const y = Math.atan2(-(b.x - p.pos.x), -(b.z - p.pos.z)); G.cam.yaw = y; if (p.mode !== 'dive') p.yaw = y; };
    /* left alone it takes hold; struck then, it lets go; and struck on, it dies, sinks and leaves nothing lying */
    const fight = (id, press, from = 2.4) => { G.jump(id); G.run(10, 1 / 60); const b = D().away[0], hp = p.hp, o = { mode: p.mode }; let i = 0; while (i++ < 900 && !D().shoal.holder) G.step(1 / 60); const h = D().shoal.holder; o.held = !!h && p.hp >= hp; /* (a hold, and not a blow: Session 4073) */ if (!h) return o; face(h); const f = h.foe, h0 = f.hp; G.tap('attack'); for (i = 0; i < 60 && h.st === 'hold'; i++) G.step(1 / 60); o.loosed = h.st !== 'hold' && f.hp < h0 && i < 45; o.mine = p.mode;
      for (i = 0; i < 2400 && !b.dead && !p.dead; i++) { if (id[0] === 'd') G.diving.breath = 30; if (!G.waterfight.act && b.foe && b.foe.dist(p) < from && i % 8 === 0) { face(b); if (id[0] === 'd') G.cam.pitch = Math.atan2(p.pos.y - b.y, Math.hypot(b.x - p.pos.x, b.z - p.pos.z)); G.tap(press); } G.step(1 / 60); } o.killed = b.dead && !p.dead; const y = b.y; G.run(600, 1 / 60); o.sunk = b.over && b.y < y - 0.5 && !(G.S.w.drops || []).length && !G.foes.some((q) => q.kind === 'drowned' && q.dead); return o; };
    /* those about the tower itself, who come up out of the water by themselves: one takes hold; and when the bell is rung (Session 4073) they all come and stand round the roof you are on, each an enemy, and do not move or go for two minutes nor for a second ring; the water touched, they all do, and one who does nothing then is drowned, and by nothing but his breath; and awake again, they are as they were */
    { G.jump('swim-fight'); G.run(10, 1 / 60); const d = D(), h = d.homeOf(3), k = 24 / Math.hypot(...h), stay = () => { p.pos.set(h[0] * k, -1.25, h[1] * k); p.hp = p.hpMax; d.peak = 1; }; let i = 0; stay(); while (i++ < 1200 && !d.shoal.holder) { d.peak = 1; p.hp = p.hpMax; G.step(1 / 60); } const b = d.shoal.holder; out.tower = !!b && p.hp === p.hpMax;
      if (b) { d.lure.call(); G.jump('sea-town-low'); out.bell = [!D().lure.on]; G.jump('sea-town-rung'); const q = D(), L = q.lure, spot = () => q.list.map((o) => [o.x, o.z]), all = q.list.length, hp = p.hp; G.run(60, 1 / 30); const a = spot(); G.run(1800, 1 / 30); L.call(); G.run(1800, 1 / 30); const z = spot(); out.bell.push(all > 60, L.stood === all, q.list.every((o) => !!o.foe && Math.abs(Math.atan2(Math.sin(o.yaw - Math.atan2(o.x - p.pos.x, o.z - p.pos.z)), Math.cos(o.yaw - Math.atan2(o.x - p.pos.x, o.z - p.pos.z)))) < 0.1), a.every((o, k) => Math.hypot(o[0] - z[k][0], o[1] - z[k][1]) < 0.3), p.hp === hp && !p.dead);
        p.pos.set(-55, -1.25, 55); p.vel.set(0, 0, 0); G.run(60, 1 / 30); out.bell.push(L.loosed, L.stood === 0); let blow = 0; for (i = 0; i < 1800 && !p.dead; i++) { const h = p.hp, air = G.diving.breath; G.step(1 / 30); if (p.hp < h && air > 0.2) blow += h - p.hp; } out.bell.push(p.dead, blow < 0.01); G.run(6, 1 / 30); p.revive(-44, 55, 0); G.run(10, 1 / 30); out.bell.push(!p.dead, !L.on); out.bell = out.bell.join(); } }
    /* and where the stone's gift is had already and they come after you: fallen in among them, it is the same fight (his note of 28 Dec 2026 was written there) */
    { G.jump('orla-asleep'); const d = D(), h = d.homeOf(3), k = 24 / Math.hypot(...h); p.pos.set(h[0] * k, -1.25, h[1] * k); G.run(3, 1 / 60); let i = 0; while (i++ < 3000 && !(d.shoal.holder && d.shoal.holder.st === 'hold')) { p.hp = p.hpMax; if (G.diving.hold && i % 12 === 0) G.tap('attack'); /* (a drowner had you first: out of that one's hands) */ G.step(1 / 60); } const b = i < 3000 ? d.shoal.holder : null; out.chased = false; if (b) { const h0 = b.foe.hp; face(b); G.tap('attack'); for (i = 0; i < 60 && b.st === 'hold'; i++) G.step(1 / 60); out.chased = d.mode === 'run' && b.st !== 'hold' && b.foe.hp < h0; } }
    out.top = fight('swim-fight', 'attack'); out.below = fight('dive-fight', 'attack'); out.staff = fight('dive-fight-staff', 'attack', 10) /* (from where a staff is used) */;
    /* a guard turns it, on the water; and a kick away as it falls on you is out of its reach under it */
    G.jump('swim-fight'); G.run(10, 1 / 60); let hp = p.hp; for (let i = 0; i < 900; i++) { face(D().away[0]); G.hold('block', true); G.step(1 / 60); } G.hold('block', false); out.guard = p.hp === hp;
    G.jump('dive-fight'); G.run(10, 1 / 60); hp = p.hp; let kicks = 0; for (let i = 0; i < 900; i++) { const r = D().away.find((b) => (b.st === 'reach' && b.sT > 0.6) || b.st === 'grab'); if (r && !G.waterfight.act) { face(r); G.tap('dodge'); kicks++; } G.diving.breath = 30; G.step(1 / 60); } out.kick = kicks > 1 && p.hp === hp && p.mode === 'dive';
    /* a thrust costs breath below; with no weapon-swing of the land's left running on either side of the water */
    G.jump('dive-fight'); G.run(10, 1 / 60); const b0 = G.diving.breath; G.tap('attack'); G.run(4, 1 / 60); out.breath = b0 - G.diving.breath > 0.9 && !p.act;
    /* a chain of two: the second another blow than the first, begun sooner, and the first again after it */
    out.chain = ['swim-fight', 'dive-fight'].map((id) => { G.jump(id); G.run(10, 1 / 60); D().away.forEach((b) => { b.rest = 99; }); const L = []; let a = null, t = 0; for (let i = 0; i < 200; i++) { if (i % 8 === 0) G.tap('attack'); G.step(1 / 60); t += 1 / 60; const q = G.waterfight.act; if (q && q !== a) { a = q; L.push([q.kind, t]); } } return L.slice(0, 4).map((q) => q[0]).join() === 'quick,second,quick,second' && L[1][1] - L[0][1] < L[2][1] - L[1][1]; }).join();
    /* one who pulls you under (Session 3945; world/drowner.js): `per` presses a second, or the button held down; how long it had you, and what came of it */
    const pull = (per) => { G.jump('drowned-one'); G.run(10, 1 / 60); const b = D().away[0], hp = p.hp; let i = 0, n = 0; while (i++ < 600 && !G.diving.hold) G.step(1 / 60); if (!G.diving.hold) return { held: 0 }; const y = p.pos.y, h = b.foe.hp, bar = !!p.clutch; for (i = 0; i < 900 && G.diving.hold; i++) { if (per === 'held') G.hold('attack', true); else if ((n += per / 60) >= 1) { n--; G.tap('attack'); } G.step(1 / 60); } G.hold('attack', false); return { held: i / 60, bar, harm: hp - p.hp, sank: y - p.pos.y, struck: b.foe.hp < h, off: b.st, free: !p.clutch && p.mode === 'dive' && p.vel.y > 1, air: G.diving.breath }; };
    { const slow = pull(0), five = pull(5), fast = pull(15), held = pull('held'); out.pull = [slow, five, fast, held].map((q) => +q.held.toFixed(1)); out.pulled = [slow, five, fast, held].every((q) => q.held && q.bar && q.harm === 0 && q.free && q.off !== 'clutch') && slow.sank > 4 && slow.air > 8 && slow.held < 8 && !slow.struck && five.struck && fast.struck && held.struck && five.held < 2 && Math.abs(fast.held - five.held) < 0.4 && held.held > five.held && held.held < 4; }
    /* at a sprint too (Session 4073): straight through the ten one is had; three metres kept off each of them, one is not */
    { const swim = (wide) => { G.jump('drowned-pull'); G.run(10, 1 / 60); const g = [p.pos.x - Math.sin(G.cam.yaw) * 60, p.pos.z - Math.cos(G.cam.yaw) * 60]; let had = false; for (let i = 0; i < 720 && !had; i++) { if (wide) { let x = g[0] - p.pos.x, z = g[1] - p.pos.z, ax = 0, az = 0; const l = Math.hypot(x, z); x /= l; z /= l; for (const b of D().away) if (b.up > 0.5) { const u = p.pos.x - b.x, v = p.pos.z - b.z, d = Math.hypot(u, v); if (d < 6.6 && u * x + v * z < 2) { ax += u / d * (3 / d) ** 2; az += v / d * (3 / d) ** 2; } } const s = Math.sign(ax * -z + az * x || 1) * Math.min(1, Math.hypot(ax, az)); G.cam.yaw = Math.atan2(-(x + ax - z * s), -(z + az)); } G.hold('forward', true); G.hold('sprint', true); G.step(1 / 60); had = !!G.diving.hold || D().shoal.arms.length > 0; } G.hold('forward', false); G.hold('sprint', false); return had; }; out.reach = swim(false) + ',' + swim(true); }
    /* and the rest come as well (Session 4010): one who does nothing has five and more on them, each at a place of its own; and pressing then takes them off one by one, the last to come first, and leaves one alive */
    { G.jump('drowned-pull'); G.run(10, 1 / 60); const on = () => D().away.filter((b) => b.st === 'clutch'); let i = 0, n = 0, wild = 0; const at = new Map(); while (i++ < 1800 && on().length < 5) { G.step(1 / 60); for (const b of D().away) { const q = at.get(b); if (q && b.st !== 'clutch') wild = Math.max(wild, Math.hypot(b.x - q[0], b.y - q[1], b.z - q[2]) * 60); at.set(b, [b.x, b.y, b.z]); } } const five = on(), last = five.length; let steps = true, had = last, k = 0; out.pile = [last, new Set(five.map((b) => b.place)).size === last, wild < 8];
      for (i = 0; i < 1200 && G.diving.hold && !p.dead; i++) { if ((k += 5.5 / 60) >= 1) { k--; G.tap('attack'); } G.step(1 / 60); n = on().length; if (n < had - 1) steps = false; had = n; } out.pile.push(steps, !p.dead && !G.diving.hold, i > 180); out.pile = out.pile.join(); }
    G.jump('hamlet'); p.armed = false; p.combatT = -99; /* (nothing left drawn for whoever comes after: the whistle takes the other hand) */ G.run(20, 1 / 30); out.gone = !G.foes.some((q) => q.kind === 'drowned') && !G.actors.some((q) => q.kind === 'drowned'); G.noDraw = was; G.hud.drawMini = mini; out.errs = G.errs.length; return out;
  });
  { const ok = (o, m) => o.mode === m && o.held && o.loosed && o.mine === m && o.killed && o.sunk; t.check('a fight in the water: on it, under it, and under it with a staff, one of the drowned takes hold, lets go when it is struck, can be killed, sinks and leaves nothing; those about the drowned tower come up and take hold as well, and none of it costs any health; the bell brings sixty and more, who stand about you with their faces to you, do not stir or go however long one waits or rings, all come when the water is touched, drown one who does nothing, and are gone when one wakes; swum straight through at a sprint they take hold, and given room they do not; a guard on the water turns it, a kick away under it is out of reach of it; a thrust costs breath below; a second press is another blow than the first; one who comes from below pulls you under and down with no harm but the breath, lets go of itself in time, is struck and thrown off by presses at any ordinary pace, no sooner by faster ones, and by the button held; where there are others and one does nothing five and more of them have hold at once, each in a place of its own, swum to, and they are pressed off one by one; and away from the sea none of them is left',
    wet.chain === 'true,true' && wet.pulled && wet.pile === '5,true,true,true,true,true' && ok(wet.top, 'move') && ok(wet.below, 'dive') && ok(wet.staff, 'dive') && wet.tower && wet.chased && /^(true,?){12}$/.test(wet.bell) && wet.reach === 'true,false' && wet.guard && wet.kick && wet.breath && wet.gone && !wet.errs, JSON.stringify(wet)); }
  /* one who skates is never had (Session 4119; Michael: "If you are skating on the water you should be unable to be grabbed"). The bell rung and the ice under you, held on one spot: at a skater's pace one of them
     is put at your side at every step, and one already falling on you, round you or at your legs, closes on nothing; standing there, each of the three has you */
  const spared = await page.evaluate(() => {
    const was = G.noDraw, mini = G.hud.drawMini, p = G.player, D = () => G.seatown.dead, out = {}; G.noDraw = true; G.hud.drawMini = () => {};
    /* one step of being there: at `pace` over the ice, with `b` at your side */
    const step = (pace, b) => { p.mp = p.mpMax; p.pos.x = -55; p.pos.z = 55; p.vel.x = pace; p.vel.z = 0; G.hold('forward', pace > 0); if (b) { b.x = b.foe.pos.x = p.pos.x + 1; b.z = b.foe.pos.z = p.pos.z; b.up = 1; } G.step(1 / 60); };
    const set = () => { G.jump('sea-town-rung-skate'); G.run(30, 1 / 30); p.iceOff = 0; p.mp = p.mpMax; p.pos.set(-55, 0.1, 55); p.vel.set(0, 0, 0); G.hold('sprint', true);
      /* (up to speed with nobody near: one who is slow is theirs) */ for (let i = 0; i < 20; i++) { for (const b of D().list) if (b.foe && Math.hypot(b.x - p.pos.x, b.z - p.pos.z) < 9) b.x = b.foe.pos.x = p.pos.x + 14; step(12, null); } return D().list.find((b) => b.hunt && !b.dead && b.foe && b.up > 0.9); };
    const held = (had) => D().had !== had || !!D().shoal.holder || !!G.diving.hold;
    { const b = set(); out.ice = !!p.icy; const had = D().had; let slowest = 99; for (let i = 0; i < 360; i++) { step(12, b); slowest = Math.min(slowest, Math.hypot(p.vel.x, p.vel.z)); } out.past = !held(had) && !!p.icy && slowest > 5;
      /* and the same one, you standing */
      for (let i = 0; i < 120 && !held(had); i++) step(0, b); out.stood = held(had); }
    for (const [k, low] of [['arms', false], ['legs', true]]) out[k] = [12, 0].map((pace) => { const b = set(), had = D().had; if (!p.icy) return 'dry'; b.st = 'grab'; b.sT = 0; b.low_ = low; b.rest = 0; b.y = low ? p.pos.y - 1.5 : (p.waterY || 0) - 1.35; step(pace, null); b.x = b.foe.pos.x = p.pos.x; b.z = b.foe.pos.z = p.pos.z; b.st = 'grab'; b.sT = 0; b.y = low ? p.pos.y - 1.5 : (p.waterY || 0) - 1.35; step(pace, null); return held(had) ? b.st : 'free'; }).join();
    G.hold('sprint', false); G.hold('forward', false); G.jump('hamlet'); p.armed = false; p.combatT = -99; /* (nothing left drawn or held for whoever comes after) */ G.run(20, 1 / 30); G.noDraw = was; G.hud.drawMini = mini; return out;
  });
  t.check('the drowned town, the bell rung: one who skates is taken hold of by none of them, neither one at their side nor one already falling on them, round them or at their legs; standing there, they are had',
    spared.ice && spared.past && spared.stood && spared.arms === 'free,hold' && spared.legs === 'free,clutch', JSON.stringify(spared));
  { const r = horse.hare; t.check('a giant hare, on her two links only: up; over the old fold at a bound, which is taller than a man; asked a new way at speed she is round in a third of a second and away again; down; called, she comes over the field’s wall; beside a horse on the other; and she and the fold are gone from any other link',
    r.ask === 'Mount' && r.on && r.fold && r.fast && r.over && r.jink && r.back && r.down && r.came < 4 && r.two === 2 && r.gone, JSON.stringify(r)); }
  { const r = horse.hunt; t.check('the chase of the giant hare, on its two links only: run at for ten seconds she is never within six metres and is on one of the rings; a gate is shut by hand and is solid; the stones turned, one that stood is down and its fellow up; she is light while she is loose, a hare once she has lain down by the stone, light again as she is off and a hare when she is had; cornered she lies still and is not to be mounted; the stone gives the magic sprint, throws every gate open and she is off; within a stride she stops and may be ridden; while she is loose the stone is dark and asks for nothing, and it is dark again if she is let go; and the fort on its own link has no hare, no hurdle and no sprint; and where she is somebody’s her rein is taken, and she is not to be mounted',
    r.start === 'loose,false,' && r.kept && r.light === '1,false,true 0,true,false 1,false,true 0,true,false' && r.ditch && r.gate === 'Shut the gate' && r.shut === 'Open the gate' && r.solid && r.slabs === 'false,true true,false' && r.turn === 'Turn the stones' && r.rein === 'Take the rein,kept,1,' && r.lies === 'lying,flat,false' && r.ask === 'Touch the stone' && r.woke === 'free,true,false' && r.ran && r.had === 'had,stand' && r.up === 'Mount' && r.first === 'loose,false,false,' && r.dark === 'true,false,loose' && r.gone, JSON.stringify(r)); }
  { const r = horse.ride;
    t.check('riding, on its two links only: no horse to get up on at the stable; on `ride` one stands by you that is in no list an enemy reads; up, and the paces are a walk, a trot and a canter; the gallop spends its wind; a blow at a gallop throws you and it runs on and stands; a whistle brings it; the rail stops it and a jump clears it; down again beside it; through the old wood it gallops, never slowed or stopped by a trunk; and a link begun again from the saddle leaves you on your feet; forward held goes up to a canter by itself, the jump is a metre and a half, getting down on a slope moves the body by no jump and leaves it upright and square, and three horses stand on `ride-pick` whose five numbers all differ, each named in its prompt',
      r.none && r.there && r.ask === 'Mount' && r.on && r.bar && r.pace.split(',').every((v, i) => Math.abs(v - [1.7, 4, 8.4][i]) < 0.9) && r.gallop > 12 && r.wind < 0.9 && r.thrown && r.ran >= 12 && r.ran <= 30 && r.up && r.came < 4 && r.again && r.stopped && r.cleared && r.down && r.wood && r.race && r.fresh
      && r.held && r.rise > 1.4 && r.rise < 1.7 && r.sloped > 5 && r.step < 0.09 && r.upright < 0.01 && r.square && r.walks && r.pick === 3 && r.rows && r.level && r.named === 'Mount: Quick grey', JSON.stringify(r)); }
  /* two notes of his of 26 Dec 2026 (Session 3620): the hand goes to the mouth for the whistle; and one asleep upstairs at the inn is offered at their door and not through the floor */
  { const r = await page.evaluate(async () => {
      const dt = 1 / 30, p0 = () => G.player, out = {}, { asleep } = await import('/src/actors/folk-day.js'), { Zones } = await import('/src/world/collide.js');
      G.jump('horse-whistle'); G.noDraw = true; G.run(40, dt); G.tap('interact'); G.run(4, dt); out.tap = !!p0().pose; G.hold('interact', true); G.run(14, dt); const h = new THREE.Vector3(), m = new THREE.Vector3(); p0().rig.root.updateMatrixWorld(true); p0().anim.b.handR.getWorldPosition(h); p0().headPos(m); out.near = +h.distanceTo(m).toFixed(2); out.far = Math.round(G.ride.mine.dist(p0())); G.run(4, dt); G.hold('interact', false); G.run(60, dt); out.down = !p0().pose; out.came = G.ride.mine.dist(p0()) < out.far - 8;
      G.jump('village-night'); G.noDraw = true; G.run(5, dt); G.sky.hour = 2.5; G.run(5, dt); const f = G.folk.find((q) => q.id === 'corwin'), at = asleep(f), Z = Zones.vale, stand = (x, z, y) => { const p = p0(); p.pos.set(x, Z.groundAt(x, z, y + 0.6), z); p.vel.set(0, 0, 0); G.run(4, dt); return G.prompt && G.prompt.npc ? G.prompt.label : 'nobody'; };
      out.doors = at.length; out.over = stand(at[0].x, at[0].z, at[0].y); out.under = stand(at[0].x, at[0].z, at[0].y - 2.7); out.in = stand(-60, 176, at[0].y - 2.7); out.storey = +(at[0].y - p0().pos.y).toFixed(1); return out;
    });
    t.check('the whistle for a horse puts the hand to the mouth and takes it down again, and a tap of the key does not; by night Corwin, asleep in his room at the inn, is offered at his door upstairs and to nobody under it', !r.tap && r.near < 0.36 && r.down && r.came && r.doors === 1 && r.over === 'Corwin is asleep' && r.under === 'nobody' && r.in === 'nobody' && r.storey > 2, JSON.stringify(r)); }
  t.check('Hearthwick’s stable before Wat is answered: a horse in each of its nine stalls, all but one unsaddled, on the stalls’ floor, another saddled at the yard’s rail, three in the paddock and Wat’s grey, and half a minute on each is where it was put',
    horse.wick.n === 10 && horse.wick.seen === 10 && horse.wick.stalled === 9 && horse.wick.bare === 8 && horse.wick.coats >= 7 && horse.wick.rail === 1 && horse.wick.field === 3 && horse.wick.grey === 1 && horse.wick.level, JSON.stringify(horse.wick));
  /* the Standing Stones (Session 3483; world/circle.js): its jump-in stands level outside the ring with the middle stone
     ahead and no magicka; by the middle stone magicka comes back `WELL.k` times as fast as it does forty metres off;
     a stone stops one who walks at it and its head is stood on; the ring's own chest stands inside it, more than five
     metres from every great tree; and by night the cold light is lit and the wood's sound is held under inside the ring
     and given back outside it */
  const ring = await page.evaluate(async () => {
    const { CIRCLE: C, WELL, Circle, stones, chestAt } = await import('/src/world/circle.js'), { greatsNear } = await import('/src/world/trunks.js'), was = G.noDraw, Z = G.Zones.deepwood; G.noDraw = true;
    G.jump('standing-stones'); G.run(3, 1 / 30); const p = G.player, d0 = Math.hypot(p.pos.x - C.x, p.pos.z - C.z), out = { zone: G.zone, level: !p.steep, edge: d0 > C.R && d0 < C.R + 8, spent: p.mp < 3 };
    const fill = (x, z) => { G.go(x, z); p.mp = 0; G.run(60, 1 / 30); return p.mp; };
    out.gift = +(fill(C.x + 1.6, C.z + 1.2) / fill(C.x + 40, C.z - 4)).toFixed(2); out.k = WELL.k;
    const s = stones()[0], top = Z.groundAt(s.x, s.z, 1e9) - G.Land.heightAt(s.x, s.z); out.head = top > s.h - 0.6 && top < s.h + 0.3;
    G.go(s.x - Math.sin(s.a) * 5, s.z - Math.cos(s.a) * 5, s.a + Math.PI); G.cam.yaw = s.a + Math.PI; G.hold('forward', true); G.run(150, 1 / 60); G.hold('forward', false); out.stopped = Math.hypot(p.pos.x - C.x, p.pos.z - C.z) < C.R + 0.2;
    const ch = chestAt(), c = G.chests.find((q) => q.def.id === 'dw-stones'), g = greatsNear(ch.x, ch.z, 30)[0]; out.chest = !!c && c.zone === 'deepwood' && Math.hypot(ch.x - C.x, ch.z - C.z) < C.R; out.clear = !g || Math.hypot(g.x - ch.x, g.z - ch.z) - g.r > 5;
    out.open = greatsNear(C.x, C.z, C.R).length;
    G.jump('standing-stones-night'); G.run(3, 1 / 30); G.go(C.x + 6, C.z + 5); G.run(30, 1 / 30); out.cold = Circle.state.cold > 0.5; out.quiet = Circle.state.duck > 0.5;
    G.go(C.x + 70, C.z + 20); G.run(10, 1 / 30); out.given = Circle.state.duck === 0;
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the Standing Stones: the jump-in stands level at the ring’s edge with no magicka; by the middle stone it comes back twice as fast; a stone stops a walker and its head is stood on; the chest is inside the ring and clear of every great tree, and none stands in the ring; by night the cold light is lit and the wood is quiet inside the ring and heard again outside it',
    ring.zone === 'deepwood' && ring.level && ring.edge && ring.spent && Math.abs(ring.gift - ring.k) < 0.15 && ring.head && ring.stopped && ring.chest && ring.clear && ring.open === 0 && ring.cold && ring.quiet && ring.given && ring.errs === 0, JSON.stringify(ring));

  /* the hunters' lookout (Session 3403; world/lookout.js): its jump-in stands on level ground 25 m from the ladder; the
     archer who keeps it stands on the first stage, not on the grass; the hide's chest is eighteen metres up and a fine
     one, and the box across the gap is on its own stage; and the first of the way up is climbed with a jump and a pull
     alone, twice, through the game's own keys */
  const look = await page.evaluate(async () => {
    const { LOOKOUT: O } = await import('/src/world/lookout.js'), was = G.noDraw, p = G.player; G.noDraw = true;
    G.jump('lookout'); G.run(3, 1 / 30);
    const gy = G.Land.heightAt(O.x + O.foot[0], O.z + O.foot[1]), up = (y) => +(y - gy).toFixed(1), keep = G.foes.filter((f) => f.id.startsWith('dw-lookout:'));
    const out = { zone: G.zone, level: !p.steep, far: Math.round(Math.hypot(p.pos.x - O.x - O.foot[0], p.pos.z - O.z - O.foot[1])), powers: [p.canLeap, p.canGlide].join(), keep: keep.map((f) => f.type + ' ' + up(f.pos.y)).join(), chests: G.chests.filter((c) => /^dw-lookout/.test(c.def.id)).map((c) => c.def.kind + ' ' + up(c.group.position.y)).join() };
    for (const f of G.foes) f.sight = 0;
    let n = 0; const face = (lx, lz) => { G.cam.yaw = Math.atan2(-(O.x + lx - p.pos.x), -(O.z + lz - p.pos.z)); }, got = { mantled: 0 }; G.on('mantled', () => got.mantled++);
    G.hold('forward', true); while (n++ < 900 && Math.hypot(p.pos.x - O.x, p.pos.z - O.z - 5.2) > 0.3) { face(0, 5.2); G.run(1, 1 / 60); }
    for (const z of [3.4, 1.6]) { face(0, z); G.run(2, 1 / 60); G.tap('jump'); for (let i = 0; i < 110; i++) { face(0, z); G.run(1, 1 / 60); if (i > 20 && p.grounded && p.mode === 'move') break; } }
    G.hold('forward', false); G.run(10, 1 / 60); out.climbed = up(p.pos.y) + ' ' + got.mantled; G.noDraw = was; out.errs = G.errs.length;
    return out;
  });
  t.check('the hunters’ lookout: its jump-in stands level 25 m from the ladder with the great jump and the glide; an archer keeps the first stage and an outlaw the ground; the hide’s chest is 18 m up and a fine one, the box on its own stage; and two jumps and two pulls reach the first stage',
    look.zone === 'deepwood' && look.level && look.far === 25 && look.powers === 'true,true' && /^archer 4\.6,bandit /.test(look.keep) && look.chests === 'gilt 18,gilt 7.7' && look.climbed === '4.6 2' && look.errs === 0, JSON.stringify(look));

  /* the Crown's soldiers fight (actors/crown.js; Session 3515): wolves at you by Thorngate bring its soldiers out as
     bodies that fight; you and they are in no list of each other's, and an enemy has both; one who falls is written
     down and his place is empty until the next morning; and when it is over nobody is left afield */
  const crown = await page.evaluate(async () => {
    const { targets } = await import('/src/game/combat.js'), { Garrison } = await import('/src/world/thorngate.js'), { S } = await import('/src/game/state.js'), was = G.noDraw, p = G.player; G.noDraw = true;
    G.jump('crown-help'); G.run(60, 1 / 30);
    const wolves = G.foes.filter((f) => f.id.startsWith('crownjump:')), s = G.crown[0], out = { zone: G.zone, wolves: wolves.length, afield: G.crown.length };
    out.lists = s ? [targets(p).includes(s), targets(s).includes(p), targets(wolves[0]).includes(s) && targets(wolves[0]).includes(p)].join() : 'nobody';
    if (s) { s.onDie(wolves[0], 0, 1); out.fell = !!S.w.dead[s.id] && !G.crown.includes(s); }
    let n = 0; while (n++ < 30 * 120 && wolves.some((f) => !f.dead)) { p.hp = p.hpMax; for (const c of G.crown) c.hp = c.hpMax; G.run(1, 1 / 30); }   /* (you and they are kept whole: left to its dice, the wolves won this fight one time in three, or took a second soldier; Session 3653) */
    out.dead = wolves.filter((f) => f.dead).length; G.run(30 * 35, 1 / 30);
    out.after = G.crown.length + ' ' + Garrison.list.filter((w) => w.away).length; S.w.day += 1; G.run(15, 1 / 30); out.morning = Garrison.list.filter((w) => w.away).length;
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the Crown’s soldiers fight: three wolves at you by Thorngate bring its four out; your blows cannot land on them nor theirs on you, and a wolf’s can on both; one who falls is written down; the wolves die; then nobody is afield, one place at the post is empty, and it is filled the next morning', crown.zone === 'deepwood' && crown.wolves === 3 && crown.afield === 4 && crown.lists === 'false,false,true' && crown.fell && crown.dead === 3 && crown.after === '0 1' && crown.morning === 0 && !crown.errs, JSON.stringify(crown));

  /* the Crown's patrols (world/patrol.js; Sessions 3516 and 3532): each round fits its days; in the vale's jump-in two
     soldiers are on the road a dozen steps off; they come up, stop and face you, never at more than a jog or turning
     faster than a walking body, and you are not moved; the interact button gets one line and a farewell, and they hold
     while it is open and walk on after; in the Deepwood's you stand on the bridge's deck with them */
  const patrol = await page.evaluate(async () => {
    const { ROUNDS, Patrol, MEET } = await import('/src/world/patrol.js'), { Talk, PATROL_WHEN } = await import('/src/game/quests.js'), was = G.noDraw, p = G.player; G.noDraw = true;
    G.jump('patrol'); G.run(10, 1 / 30);
    const far = (pair) => Math.min(...pair.map((w) => Math.hypot(w.x - p.pos.x, w.z - p.pos.z)));
    let pair = Patrol.pairs.vale; const out = { over: ROUNDS.vale.over + ROUNDS.deepwood.over, zone: G.zone, seen: pair.map((w) => w.rig.root.visible).join(), off: Math.round(far(pair)), lines: Object.keys(PATROL_WHEN).length + 1 }, at = [p.pos.x, p.pos.z];
    let n = 0, fast = 0, turn = 0, last = null; const dt = 1 / 30;
    for (; n < 30 * 30 && !pair.some((w) => w.stay > 0); n++) { G.run(1, dt); const now = pair.map((w) => [w.x, w.z, w.yaw]); if (last) now.forEach((a, i) => { fast = Math.max(fast, Math.hypot(a[0] - last[i][0], a[1] - last[i][1]) / dt); turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(a[2] - last[i][2]), Math.cos(a[2] - last[i][2]))) / dt); }); last = now; }
    G.run(40, dt); out.secs = Math.round(n / 30); out.near = +far(pair).toFixed(1); out.moved = +Math.hypot(p.pos.x - at[0], p.pos.z - at[1]).toFixed(1); out.fast = +fast.toFixed(1); out.turn = +turn.toFixed(1); out.lim = [MEET.jog, MEET.turn].join();
    out.faced = pair.every((w) => Math.abs(Math.atan2(Math.sin(Math.atan2(-(p.pos.x - w.x), -(p.pos.z - w.z)) - w.yaw), Math.cos(Math.atan2(-(p.pos.x - w.x), -(p.pos.z - w.z)) - w.yaw))) < 0.2);
    out.prompt = G.prompt && G.prompt.label; G.tap('interact'); G.run(4, dt); out.says = Talk.view ? Talk.view.text : null; out.answers = Talk.view ? Talk.view.options.length : 0;
    const held = pair.map((w) => [w.x, w.z]); G.run(30 * 8, dt); out.held = pair.every((w, i) => Math.hypot(w.x - held[i][0], w.z - held[i][1]) < 0.05); Talk.close(); G.run(30 * 12, dt); out.on = +far(pair).toFixed(0) > 4;
    G.jump('wood-patrol'); G.run(10, 1 / 30); pair = Patrol.pairs.deepwood;
    out.wood = [G.zone, pair.map((w) => w.rig.root.visible).join(), Math.abs(p.pos.y - pair[0].y) < 0.6, Math.round(far(pair)) < 25].join();
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the Crown’s patrols: both rounds fit their days; on the vale’s road two soldiers are a dozen steps off, come up, stop and face you without a jolt and without moving you; one line of talk is theirs, they hold while it is open and walk on after; on Droichead’s bridge you stand on the deck with them', patrol.over === 0 && patrol.zone === 'vale' && patrol.seen === 'true,true' && patrol.off > 10 && patrol.off < 25 && patrol.secs < 15 && patrol.near < 3.3 && patrol.moved < 0.2 && patrol.fast <= 3.5 && patrol.turn <= 3.3 && patrol.faced && patrol.prompt === 'Talk to the soldier' && typeof patrol.says === 'string' && patrol.says.length > 10 && patrol.answers === 1 && patrol.held && patrol.on && patrol.lines === 10 && patrol.wood === 'deepwood,true,true,true,true' && !patrol.errs, JSON.stringify(patrol));

  /* the way, asked of a guard (game/askway.js; Session 3787): in every town that has a table each place stands where a body can, and has a sentence from
     where the town's others are; one is marked at a time, on the compass, and the mark goes when you come to it; nobody is asked in a fight */
  const ways = await page.evaluate(async () => {
    const A = G.askway, p = G.player, S = G.S, { Talk } = await import('./src/game/quests.js'), was = G.noDraw, bad = [], out = {}; G.noDraw = true;
    const { Patrol } = await import('./src/world/patrol.js');
    /* the soldiers, guards and watch who stand in the region you are in, the nearest first */
    const standing = () => { const T = Object.values(A.TOWNS); return [...T.flatMap((t) => (t.men && t.region === G.region ? t.men() : [])), ...Patrol.posts.flatMap((o) => (o.zone === G.zone && o.men) || []), ...Object.values(Patrol.pairs).flat()].filter((m) => m.rig && m.rig.root.visible && (G.region === 'vale' /* the two on the road */ || T.some((t) => t.region === G.region && t.holds(m.st.x, m.st.z)))).sort((a, b) => Math.hypot(a.st.x - p.pos.x, a.st.z - p.pos.z) - Math.hypot(b.st.x - p.pos.x, b.st.z - p.pos.z)); };
    /* wait for the guard and not for a time (Session 4122): the Mark's watch is raised when its files have come (world/mark-folk.js), which on a slow machine is after any fixed wait. No guard stands by the Hearthwick jump, which is here for its town's places */
    const tick = async (id) => {
      G.jump(id); G.run(10, 1 / 30); await new Promise((r) => setTimeout(r, 200));
      if (id !== 'hearthwick') { const till = performance.now() + 60000; while (!standing().length && performance.now() < till) { await new Promise((r) => setTimeout(r, 100)); G.run(1, 1 / 30); } if (!standing().length) bad.push(id + ': no guard came'); }
      G.run(40, 1 / 30);
    };
    out.hail = [];const { HAIL } = await import('./src/game/welcome.js'), { actAs } = await import('./src/actors/faces-show.js');
    for (const jump of ['patrol', 'hearthwick', 'thorngate', 'mark-guards', 'coast-guard', 'ask-guard']) {
      await tick(jump);
      /* a soldier, a guard or one of the watch there greets one of the Mark by what they are, the first time and no more (game/welcome.js; Session 4102) */
      actAs('markwoman'); G.run(4, 1 / 30); const men = standing();
      if (men[0]) for (let i = 0; i < 12; i++) { const m = men[0].st; p.pos.set(m.x + Math.sin(i < 6 ? 0 : m.yaw) * -1.4, m.y, m.z - Math.cos(i < 6 ? 0 : m.yaw) * 1.4); G.run(1, 1 / 30); } const man = A.talkers(p)[0] || (G.prompt && men[0] && { npc: men[0] }); if (man) { const heard = () => { Talk.open(A.talkOf(man.npc), man.npc); const t = Talk.view.text; Talk.close(); return t; }, a = heard(), b = heard(); if (Talk.id === null && a === HAIL[G.region].mark.replace('{mark}', 'Markwoman') && b !== a && b.length > 5 && !out.hail.includes(G.region)) out.hail.push(G.region); }
      for (const t of Object.values(A.TOWNS)) if (t.region === G.region) for (const q of t.places) {
        const d = A.doorOf(q), v = d && { x: d.x, z: d.z }; if (!d) { bad.push(t.id + ':' + q.id + ' has no door'); continue; }
        if (!q.room && (G.Zones[t.region].resolve(v, 0.3, G.Zones[t.region].groundAt(d.x, d.z, 1000), 1.7) && Math.hypot(v.x - d.x, v.z - d.z) > 0.3)) bad.push(t.id + ':' + q.id + ' in a wall');
        for (const o of t.places) { const a = o !== q && A.doorOf(o); if (a && !/^[A-Z].*\.$/.test(A.sentence(t, q, { ...a, within: false })) || a && /undefined|NaN/.test(A.sentence(t, q, { ...a, within: false }))) bad.push(t.id + ':' + o.id + '>' + q.id); }
      }
    }
    const marks = () => G.hud.marks().length, n0 = marks(); out.prompt = G.prompt && G.prompt.label; G.cam.pitch = 0.3; G.run(5, 1 / 30); const had = [G.cam.yaw, G.cam.pitch]; G.tap('interact'); G.run(4, 1 / 30); out.first = Talk.view ? Talk.view.options.join('|') : ''; Talk.pick(0); G.run(40, 1 / 30); out.list = Talk.view ? Talk.view.options.length : 0;
    /* who speaks is the picture: the head near the middle and wholly over the page (game/talkview.js; Session 3806) */
    { const V = G.talkView.V, H = V.head.clone().project(G.camera), top = document.querySelector('.talk').getBoundingClientRect().top / innerHeight, half = 0.17 / (V.head.distanceTo(G.camera.position) * 2 * Math.tan(G.camera.fov * Math.PI / 360)); out.face = [H.x / 2 + 0.5, 0.5 - H.y / 2 + half, top].map((v) => +v.toFixed(2)); }
    Talk.pick(1); G.run(2, 1 / 30); const one = S.c.asked && S.c.asked.place; Talk.pick(0); Talk.pick(2); G.run(2, 1 / 30); out.one = !!one && S.c.asked.place !== one && marks() === n0 + 1; Talk.close(); out.back = Math.abs(G.cam.yaw - had[0]) < 1e-6 && G.cam.pitch === had[1];
    const m = A.asked(); G.go(m.x, m.z + 3); G.run(5, 1 / 30); out.gone = S.c.asked === null && marks() === n0; G.noDraw = was; out.bad = bad.join(' '); out.errs = G.errs.length; return out;
  });
  t.check('the way, asked of a guard: one of the Mark is greeted by what they are in every region where a guard stands by, once; every place on every town’s list is one a body can stand at and has a sentence; the guard inside the Lake Gate asks first and then lists eight and an end, his face near the middle and over the page, and the view is given back as it was; the one asked for last is the one marked, and the mark goes at its door', !ways.bad && ways.hail.join() === 'vale,deepwood,mark,coast,ironhaven' && ways.prompt === 'Talk to the soldier' && ways.first === 'I’m looking for a place.|Nothing.' && ways.list === 9 && ways.face[0] > 0.4 && ways.face[0] < 0.6 && ways.face[1] < ways.face[2] && ways.back && ways.one && ways.gone && ways.errs === 0, JSON.stringify(ways));

  /* the stone in the ice (world/coast-scarp-ice-run.js; Session 3811): pressed far too soon it throws you and leaves you alive, however little was left; pressed as it
     comes it goes through you, and then the move is had, the way out is open and the creature is gone for good */
  const icy = await page.evaluate(async () => {
    const was = G.noDraw, out = {}, p = G.player; G.noDraw = true; G.jump('coast-ice-stone'); G.run(40, 1 / 30); const { IceRun: R } = await import('./src/world/coast-scarp-ice-run.js');
    for (let i = 0; i < 240 && !R.on; i++) { if (G.prompt) G.tap('interact'); G.run(1, 1 / 30); } out.touched = R.on; out.moves = G.S.c.moves.join();
    const run = (secs) => { let done = false; for (let i = 0; i < 300 && R.st === 'go'; i++) G.run(1); /* the last one is over */ const n = R.tries; for (let i = 0; i < 1500 && R.tries === n && R.st !== 'out'; i++) { const d = (p.pos.x - R.x - 1.55) / 13; if (!done && R.st === 'go' && R.dir > 0 && d < secs) { done = true; G.tap('dodge'); } else G.run(1); } };
    p.hp = 5; run(1.6); out.soon = [R.tries, p.hp > 0 && !p.dead]; out.shut = R.place.wall.visible; run(0.25); out.water = R.st; G.run(200, 1 / 30); out.gone = !!G.S.w.flags['coast:scarp:ice:gone'] && R.st === 'gone' && !R.place.wall.visible; p.pos.set(-588, 84.7, -86); G.run(4, 1 / 30); out.ice = p.slick > 0; G.jump('deepwood'); G.run(4, 1 / 30); out.feet = !p.slick; G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the stone in the ice: too soon and it throws you and you live, in time and it goes through you; then turning to water is yours, the wall of ice is down, the creature is gone, and the ice is not under your feet in another country', icy.touched && icy.moves === 'uisce:dodge' && icy.soon.join() === '1,true' && icy.shut && icy.water === 'out' && icy.gone && icy.ice && icy.feet && !icy.errs, JSON.stringify(icy));

  /* gone to water (fx/waterform.js; Session 3850): off the round tower and water before the ground, the fall takes nothing and you rise out of a puddle; and all that was kept
     from being drawn is given back, when it ends of itself and when a death cuts it short with a blow just gone through */
  const flown = await page.evaluate(async () => {
    const was = G.noDraw, out = {}, p = G.player; G.noDraw = true; const { Form } = await import('./src/fx/waterform.js'), { strike } = await import('./src/game/combat.js'); G.jump('water-fall'); G.run(60, 1 / 30);
    const held = () => { let n = 0; p.rig.root.traverse((o) => { if (o.isMesh && o.layers.mask === 0) n++; }); return n + (p.cape && p.cape.mesh.layers.mask === 0 ? 1 : 0); }, clean = () => !Form.on && !Form.put.size && !held() && !p.water;
    const y = p.pos.y, hp = p.hp; G.hold('forward'); for (let i = 0; i < 300 && p.pos.y > y - 11; i++) G.run(1); G.hold('forward', false); G.tap('dodge'); for (let i = 0; i < 120 && !Form.pud; i++) G.run(1); G.run(12); out.pud = !!Form.pud && held() > 1; out.drop = Math.round(y - p.pos.y); out.hurt = hp - p.hp; G.run(90); out.up = clean() && p.mode === 'move';
    p.mp = p.mpMax; G.tap('dodge'); G.run(8); const f = G.foes.find((e) => !e.dead && e !== p); out.how = strike(f, p, { name: 'check', dmg: 1, post: 0, stop: 0 }, { n: 1, charge: 1 }, p.centre(new THREE.Vector3())); G.run(14); out.burst = !!Form.hit && held() > 1; p.iframe = false; p.hp = 0; p.onDie(p, 0, 0); G.run(2); out.dead = p.dead && clean(); G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('gone to water: off the round tower the fall takes nothing, you are a puddle and stand again; a blow goes through and the shape bursts; and the body, the cloak and the weapon all come back, when it ends and when a death cuts it short', flown.pud && flown.drop > 14 && flown.hurt <= 0 && flown.up && flown.how === 'dodge' && flown.burst && flown.dead && !flown.errs, JSON.stringify(flown));

  /* everyone's body (actors/people.js; Session 3610): the game's own until the switch is thrown; on `people-fight` you
     and its three outlaws wear the new one, each on its own nineteen bones with its weapon still drawn in its hand; the
     next link that is not one of its four leaves nobody in it */
  const bodies = await page.evaluate(() => {
    const P = G.people.People, was = G.noDraw, worn = () => { let k = 0; G.scene.traverse((o) => { if (o.userData.person) k++; }); return k; }, out = {}; G.noDraw = true;
    out.all = G.people.EVERYONE; G.jump('band'); G.run(10, 1 / 30); out.off = [P.on, worn(), G.player.rig.level || null, P.count().far + P.count().near].join();
    G.jump('people-fight'); G.run(20, 1 / 30); const three = G.foes.filter((f) => /^peoplethree:/.test(f.id)), e = three.map((f) => P.all.find((q) => q.rig === f.rig));
    out.on = [P.on, G.player.rig.level, three.length, e.filter((q) => q && q.fig && q.isNear && !q.rig.mesh.layers.test(G.cam.c.layers) && q.near.skeleton.bones[4] === q.rig.bones.head).length, three.filter((f) => { let ok = false, n = f.anim.item; for (; n; n = n.parent) { if (!n.visible) return false; if (n.isScene) ok = true; } return ok; }).length].join();
    out.misfit = P.misfit;
    G.jump('band'); G.run(10, 1 / 30); out.after = [P.on, worn(), G.player.rig.level || null, P.count().far + P.count().near].join();
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the new bodies are on their own links alone: off before, you and three outlaws in them on `people-fight`, each on the bones it had, and off after', (bodies.all ? /^true,\d+,B,[1-9]/.test(bodies.off) && /^true,\d+,B,[1-9]/.test(bodies.after) : bodies.off === 'false,0,,0' && bodies.after === 'false,0,,0') /* (what it asks is that a link wears what the switch says: nobody while `EVERYONE` is false, everybody once it is true; Session 3623) */ && bodies.on === 'true,B,3,3,3' && !bodies.errs, JSON.stringify(bodies));

  /* Ironhaven's townsfolk in the new body (Session 3612): on `people-town`, once the crowd is in, somebody of the crowd
     wears it with their own hat or apron laid into it (more corners than the bare figure of that look), still one mesh
     drawn; and the link after it leaves nobody in it */
  const townDrew = await page.evaluate(() => { const was = G.noDraw; G.noDraw = true; G.jump('people-town'); G.run(5, 1 / 30); return was; });
  await page.waitForFunction(() => !!G.ironfolk, null, { timeout: 60000 });
  const towns = await page.evaluate((was) => {
    const P = G.people.People, out = {}; G.run(200, 1 / 30);
    const own = P.all.filter((e) => e.o.over && e.fig), e = own[0];
    out.own = own.length; out.more = !!e && e.fig.far.geometry.attributes.position.count > G.people.buildFigure(e.look, { level: 'far' }).mesh.geometry.attributes.position.count;
    out.women = P.all.filter((q) => q.look.woman && q.fig).length; out.misfit = P.misfit;   /* (a woman's narrower shoulders are no misfit) */
    out.far = G.ironfolk.farNew === true && G.ironfolk.people.filter((c) => c.inkNew).length;   /* (the far figures take the new body's colours while it is on; Session 3626) */
    out.one = !!e && e.rig.root.children.filter((m) => m.isSkinnedMesh && m.visible && m.layers.test(G.cam.c.layers)).length === 1;
    G.jump('ironhaven-square'); G.run(10, 1 / 30); out.after = [P.on, P.count().far + P.count().near].join(); out.farOff = G.ironfolk.farNew; out.all = G.people.EVERYONE; G.noDraw = was; out.errs = G.errs.length; return out;
  }, townDrew);
  t.check('Ironhaven’s townsfolk wear the new body on `people-town` with their own hats and aprons laid into it, one mesh drawn each, women among them; off on the next link', towns.own >= 1 && towns.far >= 1 && /* (off on the next link, unless the switch for everyone is thrown; Session 3623) */ (towns.all ? towns.farOff === true && /^true,[1-9]/.test(towns.after) : towns.farOff === false && towns.after === 'false,0') && towns.women >= 1 && !towns.misfit && towns.more && towns.one && !towns.errs, JSON.stringify(towns));

  /* the chase over Ironhaven's roofs (Session 3652; game/chase.js): the figure runs, every stride of the written run is
     on something that holds a body (a roof rebuilt under it would leave it running on air), and nothing of it stays
     when the jump-in is left */
  const chase = await page.evaluate(() => {
    G.noDraw = true; G.jump('ironhaven-chase'); G.run(30, 1 / 60); const C = G.chase, Z = G.Zones.ironhaven, K = G.chaseKit, out = { wait: C && C.phase, floors: Z.floors.length };
    /* (one who only holds forward and sprint, eyes on the lantern, is still on the roofs four seconds on: the plank lies on that line) */
    { const p = G.player; p.canLeap = false; G.hold('forward', true); G.hold('sprint', true); for (let i = 0; i < 240; i++) { G.cam.yaw = Math.atan2(-(C.runner.s.x - p.pos.x), -(C.runner.s.z - p.pos.z)); G.run(1, 1 / 60); } G.hold('forward', false); G.hold('sprint', false); out.first = [C.falls, p.grounded && p.pos.y > 250, Math.round(C.behind) < 25].join(); }
    G.run(60 * 3, 1 / 60); out.run = C.phase; out.moved = +Math.hypot(C.runner.s.x - K.STAND.it[0], C.runner.s.z - K.STAND.it[2]).toFixed(1); out.music = G.music;
    /* (on its feet means a floor at its height under it, or within half a metre: a stride is written as the foot leaves a step's edge) */
    const on = (r) => [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].some(([a, b]) => Math.abs(Z.groundAt(r[0] + a, r[2] + b, r[1] + 0.6) - r[1]) <= 0.4);
    let air = 0, n = 0; for (const R of [K.ROUTE, ...K.FORKS.map((f) => f.rows)]) for (const r of R) if (r[3] === 0) { n++; if (!on(r)) air++; }
    out.n = n; out.air = air;
    G.jump('ironhaven-kit'); G.run(10, 1 / 60); out.left = [!!G.chase, Z.floors.length < out.floors, !!G.scene.getObjectByName('chase:props'), G.music || null].join();
    out.errs = G.errs.length; return out;
  });
  t.check(`the chase over Ironhaven’s roofs: the figure waits, then runs; holding forward and sprint alone crosses the plank; every stride of its written run is on a roof, a prop or a stair; nothing stays when the link is left — ${JSON.stringify(chase)}`, chase.wait === 'wait' && chase.first === '0,true,true' && chase.run === 'run' && chase.moved > 8 && chase.n > 500 && chase.air === 0 && chase.left === 'false,true,false,' && !chase.errs);

  /* Greywatch, the fort (Session 3481; world/greywatch.js): its three jump-ins stand where they say, its own ten keep
     it and its own two chests are in it, and the tower is climbed to its roof with jumps and pulls and no power. It
     names what it counts: the ids that begin `greywatch` */
  const grey = await page.evaluate(async () => {
    const { greyAt, GREY, GREY_AT } = await import('/src/world/greywatch.js'), { lockOf } = await import('/src/game/play.js');
    const was = G.noDraw; G.noDraw = true; G.jump('greywatch'); G.run(40, 1 / 30);
    const p = G.player, mine = G.foes.filter((f) => String(f.id).startsWith('greywatch:')), up = (y) => +(y - GREY.y).toFixed(1), gate = greyAt(0, 20);
    const out = { path: [G.zone, !p.steep, Math.round(Math.hypot(p.pos.x - gate[0], p.pos.z - gate[1])), p.canLeap || p.canGlide || false, mine.every((f) => f.ai === 'idle')].join() };
    out.who = mine.map((f) => f.type[0] + (f.pos.y > GREY.y + 4 ? '^' : '')).join(''); out.chief = (mine.find((f) => f.type === 'chieftain') || {}).name;
    out.chests = G.chests.filter((c) => /^greywatch/.test(c.def.id)).map((c) => c.def.id.slice(10) + ' ' + up(c.group.position.y) + ' ' + lockOf(c.def)).sort().join();
    G.jump('greywatch-yard'); G.run(10, 1 / 30); out.yard = [!p.steep, up(p.pos.y), G.foes.filter((f) => GREY_AT.outside.includes(f.id)).length].join();
    G.jump('greywatch-top'); G.run(30, 1 / 30); out.top = [up(p.pos.y), p.grounded, G.foes.filter((f) => String(f.id).startsWith('greywatch:')).length].join();
    /* the climb, from before the tower's door: each place in the tower's own frame (east, south of its middle) */
    const T = (tu, tw) => greyAt(tu, tw - 9), face = ([x, z]) => { G.cam.yaw = Math.atan2(-(x - p.pos.x), -(z - p.pos.z)); }; let pulls = 0; G.on('mantled', () => pulls++);
    const walk = (tu, tw) => { const t = T(tu, tw); let n = 0; G.hold('forward', true); while (n++ < 400 && Math.hypot(p.pos.x - t[0], p.pos.z - t[1]) > 0.22) { face(t); G.run(1, 1 / 60); } G.hold('forward', false); G.run(8, 1 / 60); };
    const hop = (tu, tw) => { const t = T(tu, tw); face(t); G.run(2, 1 / 60); G.hold('forward', true); G.tap('jump'); for (let i = 0; i < 120; i++) { face(t); G.run(1, 1 / 60); if (i > 20 && p.grounded && p.mode === 'move') break; if (Math.hypot(p.pos.x - t[0], p.pos.z - t[1]) < 0.25) G.hold('forward', false); } G.hold('forward', false); G.run(10, 1 / 60); };
    const [x, z] = T(0, 6.5); p.pos.set(x, GREY.y, z); p.vel.set(0, 0, 0); G.run(20, 1 / 60); const hp = p.hp;
    for (const [k, a, b] of [['w', 0, 2.2], ['w', -0.9, 2.6], ['h', -2.3, 2.2], ['w', -2.5, 1.8], ['h', -2.65, 0.3], ['w', -2.65, -0.3], ['h', -2.65, -1.9], ['w', -2.5, -2.3], ['w', -1.2, -2.4], ['w', 2.4, -2.3],
      ['h', 2.65, -0.6], ['w', 2.65, -0.2], ['h', 2.65, 1.9], ['w', 2.45, 2.1], ['h', 0.9, 2.65], ['w', 0.65, 2.65], ['h', -0.8, 2.4], ['w', -2.6, 0.7], ['h', -2.65, -0.9], ['w', -2.5, -1.35], ['h', -1.5, -2.65], ['w', -0.8, -2.65],
      ['h', 1.2, -2.4], ['w', 2.6, 0.05], ['h', 2.65, 1.3], ['w', 2.45, 1.65], ['h', 1.2, 2.65], ['w', 0.6, 2.65], ['h', -1.5, 2.4]]) (k === 'w' ? walk : hop)(a, b);
    out.climbed = [up(p.pos.y), pulls, p.hp === hp].join(); G.noDraw = was; out.errs = G.errs.length;
    return out;
  });
  t.check('Greywatch: its path’s jump-in stands level 46 m from the gate with no power and nobody woken; two outlaws keep the path, two archers the wall and six the yard with their chief, who is nobody; the strongbox is locked and the other chest is on the tower’s roof; the yard’s jump-in stands in the arch with the path’s two down, the top’s on the roof with all ten down; and thirteen jumps, ten with a pull, climb the tower unhurt',
    grey.path === 'deepwood,true,46,false,true' && grey.who === 'baa^a^cbbbaa' && grey.chief === 'Outlaw Chief' && grey.chests === 'box 0 2,top 20 0' && grey.yard === 'true,0,0' && grey.top === '20,true,0' && grey.climbed === '20,10,true' && grey.errs === 0, JSON.stringify(grey));

  /* Greywatch is one band (Session 3510; actors/band.js): strike one of the two on the path and the horn is blown, all
     ten are in the fight within twelve seconds, and the chief and the yard's three blades are outside the ring, by the
     gate or the gap, twenty seconds on, while its two archers are up on the walk; a wall archer killed in one with
     nobody looking rouses nobody; and with the player 120 m gone the fort stands down */
  const band = await page.evaluate(async () => {
    const { GREY } = await import('/src/world/greywatch.js'), { BANDS } = await import('/src/actors/band.js');
    const was = G.noDraw; G.noDraw = true; const b = BANDS.greywatch, out = {}, p = G.player, mine = () => G.foes.filter((f) => f.band === 'greywatch');
    const off = (f) => Math.hypot(f.pos.x - GREY.x, f.pos.z - GREY.z), safe = (secs) => { for (let i = 0; i < secs * 4; i++) { p.hp = p.hpMax; G.run(15, 1 / 60); } };
    G.jump('greywatch'); G.run(30, 1 / 60); let horns = 0; G.on('band', (n, on) => { if (n === 'greywatch' && on) horns++; });
    for (const f of mine()) if (f.id !== 'greywatch:3' && f.pos.y < GREY.y + 2) { f.yaw += Math.PI; f.home.yaw += Math.PI; }
    G.run(3, 1 / 60); mine()[3].hp = 0; mine()[3].onDie(p, 0, 1); safe(4); out.silent = [b.roused, horns, mine().filter((f) => f.ai === 'fight').length].join();
    G.jump('greywatch'); G.run(30, 1 / 60); const e = mine()[0]; e.hp -= 5; e.aggro(false); safe(12);
    out.roused = [b.roused, horns, mine().length, mine().filter((f) => f.ai === 'fight').length].join();
    safe(20); out.came = [mine().filter((f) => f.type !== 'archer' && off(f) > GREY.R + 2).length, mine().filter((f) => f.type === 'archer' && f.posted && f.pos.y > GREY.y + 4.5).length].join();
    G.go(-144, -347, 0); safe(2); out.gone = [b.roused, mine().filter((f) => f.ai === 'fight').length].join();
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('Greywatch is one band: a wall archer killed in one with every back turned rouses nobody; a sentry struck on the path has the horn blown and all ten in the fight within twelve seconds; twenty seconds on its chief and four blades are outside the ring and four archers are on the wall; and with the player 120 m gone the fort stands down',
    band.silent === 'false,0,0' && band.roused === 'true,1,10,10' && band.came === '5,4' && band.gone === 'false,0' && band.errs === 0, JSON.stringify(band));

  /* the Outlaw Chief (Session 3511; actors/chief.js): his jump-in stands in the arch with him alone in the fort; hurt
     to under six tenths he calls once, and two outlaws who were not there come to within eight metres of the player on
     their own feet; and he leaves his horn, every time */
  const chief = await page.evaluate(async () => {
    const was = G.noDraw; G.noDraw = true; G.jump('greywatch-chief'); G.run(30, 1 / 60);
    const p = G.player, own = () => G.foes.filter((f) => f.band === 'greywatch' && !f.dead), f = own().find((x) => x.type === 'chieftain'), out = {};
    out.stands = [own().length, f && f.name, f && f.hpMax, !!(f && f.cape), f.dist(p) > 11 && f.dist(p) < 17].join();
    let calls = 0, made = 0; G.on('called', (c, n) => { calls++; made += n; });
    const safe = (secs) => { for (let i = 0; i < secs * 4; i++) { p.hp = p.hpMax; G.run(15, 1 / 60); } };
    f.hp = f.hpMax * 0.55; f.aggro(false); safe(8); const men = own().filter((x) => x !== f);
    out.called = [calls, made, men.length, men.every((x) => x.type === 'bandit' && x.ai === 'fight')].join();
    safe(14); out.came = men.filter((x) => x.dist(p) < 8).length; safe(20); out.once = calls;
    f.hp = 0; f.onDie(p, 0, 1); G.run(120, 1 / 60); out.left = G.S.w.drops.filter((d) => d.id === 'chief_horn').length;
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the Outlaw Chief: his jump-in stands in the arch some 14 m from him with nobody else left in the fort; under six tenths of his health he calls once, two outlaws are made who were not there, and both are on the player within fourteen seconds; and he leaves his horn',
    chief.stands === '1,Outlaw Chief,420,true,true' && chief.called === '1,2,2,true' && chief.came === 2 && chief.once === 1 && chief.left === 1 && chief.errs === 0, JSON.stringify(chief));

  /* his arms (Session 3537; `clearArms`, actors/chief.js): through each of his six moves by name and a second of standing, the
     middle of each elbow and each wrist is measured against his own torso and head (`outside`: the chest as he is built, with
     5 cm before it for the pelt). Standing, none is inside at all; in a move none is more than `ARMS_OUT` inside, which is the
     right elbow at his collar as the back-hew lands, where the blade is left where the move puts it. Before the session the
     left wrist stood 11 cm inside as he stood and 20 to 27 in every move. The moves are named: a seventh is added here by hand */
  const arms = await page.evaluate(async () => {
    const { CHIEF_MOVES, outside } = await import('./src/actors/chief.js');
    const was = G.noDraw; G.noDraw = true; G.jump('greywatch-chief'); G.run(30, 1 / 60);
    const p = G.player, f = G.foes.find((x) => x.type === 'chieftain'), b = f.rig.bones, at = [f.pos.x, f.pos.y, f.pos.z], yaw = f.yaw, v = new THREE.Vector3(), out = {};
    const put = () => { f.ai = 'idle'; f.act = null; f.mode = 'move'; f.sight = 0; f.cm.sight = 0; f.pos.set(at[0], at[1], at[2]); f.yaw = yaw; f.vel.set(0, 0, 0); f.hp = f.hpMax; p.hp = p.hpMax; };
    const least = (m) => { for (const n of ['foreL', 'handL', 'foreR', 'handR']) m = Math.min(m, outside(f.rig, v.setFromMatrixPosition(b[n].matrixWorld), 0, false)); return m; };
    G.go(at[0] - 40, at[2] + 60, 0);
    for (const n of ['HEW', 'BACKHEW', 'SPLIT', 'RUSH', 'SWEEP', 'CALL']) {
      put(); f.cm.seq.length = 0; f.cm.wait = 99; f.cm.called = true; f.ai = 'fight'; const a = f.begin(CHIEF_MOVES[n], p, 7); let m = 9, i = 0;
      while (f.act === a && i++ < 400) { p.hp = p.hpMax; G.run(1, 1 / 60); m = least(m); }
      out[n] = Math.round(m * 100);
    }
    let m = 9; for (let i = 0; i < 60; i++) { put(); G.run(1, 1 / 60); if (i > 10) m = least(m); } out.stand = Math.round(m * 100);
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the Outlaw Chief: standing, no elbow or wrist of his is inside his own chest, pelt or head, and through his hew, back-hew, split, rush, sweep and call none is ever deep in it',
    ['HEW', 'BACKHEW', 'SPLIT', 'RUSH', 'SWEEP', 'CALL'].every((n) => arms[n] >= ARMS_OUT) && arms.stand >= 0 && arms.errs === 0, JSON.stringify(arms));

  /* enemies in groups (Session 3529; actors/band.js, `gangs`): the passage's two are one group and the floor's two and
     their Wraith another; rouse one of the pair and the other comes while the next group down the way stands where it
     was; and of a group no two begin a blow within `TURN` seconds of each other */
  const gang = await page.evaluate(async () => {
    const { TURN } = await import('/src/actors/foes.js'), { SOLO } = await import('/src/actors/band.js');
    const was = G.noDraw; G.noDraw = true; G.jump('gate-pair'); G.run(30, 1 / 60);
    const p = G.player, by = (id) => G.foes.find((f) => f.id === id), of = (id) => G.foes.filter((f) => f.band && f.band === by(id).band), out = {};
    out.groups = [of('hall:0').map((f) => f.id).join('+'), of('hall:3').map((f) => f.type[0]).sort().join(''), by('warden').band || 'none', G.foes.filter((f) => SOLO.has(f.type) && f.band && f.band.startsWith('gang:')).length].join();
    out.stands = Math.round(by('hall:0').dist(p));
    const begun = []; let last = null;
    by('hall:0').aggro(false);
    for (let i = 0; i < 20 * 60; i++) { p.hp = p.hpMax; G.run(1, 1 / 60); for (const f of of('hall:0')) { if (f.act && f.act !== f.seenAct) { f.seenAct = f.act; if (last && last.f !== f) begun.push(G.t - last.t); last = { f, t: G.t }; } } if (i === 4 * 60) out.came = [of('hall:0').filter((f) => f.ai === 'fight').length, by('hall:2').ai, by('gate:way:0').ai].join(); }
    out.turns = begun.length > 3 && Math.min(...begun) >= TURN - 0.02; out.least = +Math.min(...begun).toFixed(2); out.n = begun.length;
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('enemies in groups: the passage’s two dead are one group and the floor’s two and their Wraith another, and the keeper is of none; the pair’s jump-in stands fourteen metres from them; rouse one and both are in the fight four seconds on while the two on the next landing stand idle; and in twenty seconds no two of the pair begin a blow within the turn’s 0.7 s of each other',
    gang.groups === 'hall:0+hall:1,ddw,none,0' && gang.stands >= 12 && gang.stands <= 17 && gang.came === '2,idle,idle' && gang.turns && gang.errs === 0, JSON.stringify(gang));

  /* the Wind gate's own guard (Session 3667): on its two links none of the dead and no Wraith is in the hall; a creeper is let
     by a sleeper that a runner wakes, one at a time; a wisp's gust lifts one who stands and is held by a guard; and off the
     links nothing of it is left: no wisp, no wind over the player, its stones put away */
  const wind = await page.evaluate(() => {
    const was = G.noDraw, out = {}, p = G.player, hall = () => G.foes.filter((f) => f.zone === 'gate'), sleeper = () => hall().find((f) => f.id === 'gate:garg:0'); G.noDraw = true;
    const by = (how) => { G.jump('gate-keepers'); G.run(3, 1 / 60); G.go(-45.4, -60.5, 0); p.pos.y = -16; p.sneak = how === 'creep'; G.cam.yaw = 0; G.hold('forward', true); G.hold('sprint', how === 'run'); for (let i = 0; i < 600 && p.pos.z > -74; i++) { p.hp = p.hpMax; G.run(1, 1 / 60); } G.hold('forward', false); G.hold('sprint', false); return sleeper().gg.state === 'stone' && p.pos.z <= -74; };
    out.crept = by('creep'); out.ran = by('run'); out.awake = hall().filter((f) => f.type === 'gargoyle' && f.ai === 'fight').length; out.dead = hall().filter((f) => f.type === 'dead' || f.type === 'wraith').length;
    /* and none of the three sleeps with its body in a wall (Session 3679: the first one's plinth stood half in a rib of the hall's wall) */
    G.jump('gate-keepers'); G.run(3, 1 / 60); out.clear = hall().filter((f) => f.type === 'gargoyle').every((f) => { for (let i = 0; i < 12; i++) { const a = i / 6 * Math.PI; if (G.Zones.gate.blocked(f.pos.x + Math.cos(a) * 0.9, f.pos.y + 1, f.pos.z + Math.sin(a) * 0.9, 0)) return false; } return true; });
    const gust = (guard) => {
      G.jump('wisp'); G.run(30, 1 / 60); G.go(20, -105.2, Math.PI / 2); p.pos.y = 12; p.twist = G.t + 99; const f = hall().find((x) => x.id === 'gate:wisp:one'); f.w.last = 'pull'; f.aggro(); let up = 0;
      for (let i = 0; i < 900 && f.w.state !== 'gust'; i++) { if (f.w.state === 'hover') f.w.last = 'pull'; if (guard && f.w.state === 'tell') { G.cam.yaw = p.yaw = Math.atan2(-(f.pos.x - p.pos.x), -(f.pos.z - p.pos.z)); G.hold('block', true); } G.run(1, 1 / 60); }
      for (let i = 0; i < 30; i++) { G.run(1, 1 / 60); up = Math.max(up, p.pos.y - 12); } G.hold('block', false); p.twist = 0; return [+(up > 0.5), f.w.state];
    };
    out.open = gust(false); out.guard = gust(true);
    G.jump('gate-ledge'); G.run(3, 1 / 60); out.left = hall().filter((f) => f.type === 'wisp' || f.type === 'gargoyle').length; out.air = !!G.Zones.gate.air; out.stones = G.scene.getObjectByName('gate:keepers').visible; out.hall = hall().filter((f) => f.type === 'dead').length > 0;
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the Wind gate’s own guard, on its links alone: no dead there; a sleeping gargoyle lets a creeper by and wakes to a runner, the only one awake, and none asleep in a wall; a wisp’s gust throws one who stands and is spent on a guard; and the ordinary hall has none of it',
    wind.clear && wind.crept && !wind.ran && wind.awake === 1 && wind.dead === 0 && wind.open[0] === 1 && wind.guard[0] === 0 && ['sink', 'spent'].includes(wind.guard[1]) && wind.left === 0 && !wind.air && !wind.stones && wind.hall && wind.errs === 0, JSON.stringify(wind));

  /* the Deepwood's great trees (Session 3426; world/greatwood.js, render/greattree.js): there are many, each thirty to
     forty-five metres tall and a metre and a half to three through; the jump-in stands level at the end of its ride
     under a closed roof, in a frame opened up for the shade and greener; a trunk stops a walker from four sides; and
     none stands by a jump-in, a chest, a standing enemy, a pack's round, the road or rising air */
  const great = await page.evaluate(async () => {
    const { JUMPS } = await import('/src/game/jumps.js'), { LIFTS } = await import('/src/game/lifts.js'), { PACKS } = await import('/src/world/layout.js'), { REGIONS } = await import('/src/world/regions.js'), was = G.noDraw, p = G.player; G.noDraw = true;
    G.jump('wood-giants'); G.run(40, 1 / 30);
    const F = G.flora, gs = F.greats, off = (x, z) => { let m = 1e9; for (const g of gs) m = Math.min(m, Math.hypot(g.x - x, g.z - z) - g.r); return m; };
    const trunks = F.trees.filter((t) => t.top && t.top - t.y > 5), tall = trunks.map((t) => (t.top - t.y) / 0.8), thick = trunks.map((t) => t.r * 2), tint = G.post.final.uniforms.uTint.value;
    const out = { zone: G.zone, level: !p.steep, n: gs.length, tall: [Math.min(...tall), Math.max(...tall)].map(Math.round).join(), thick: [Math.min(...thick), Math.max(...thick)].map((v) => v.toFixed(1)).join(), roof: +F.shadeAt(p.pos.x, p.pos.z).toFixed(2), dim: +Math.max(tint.r, tint.g, tint.b).toFixed(2), green: tint.g > tint.r && tint.g > tint.b };
    /* into the nearest trunk from four sides, through the game's own keys */
    const g = gs.reduce((a, b) => (Math.hypot(a.x - p.pos.x, a.z - p.pos.z) < Math.hypot(b.x - p.pos.x, b.z - p.pos.z) ? a : b)), shaft = trunks.find((t) => t.x === g.x && t.z === g.z).r; out.stopped = [];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      G.go(g.x + dx * (g.r + 3), g.z + dz * (g.r + 3)); G.run(2, 1 / 60); G.hold('forward', true);
      for (let i = 0; i < 150; i++) { G.cam.yaw = Math.atan2(-(g.x - p.pos.x), -(g.z - p.pos.z)); G.run(1, 1 / 60); }
      G.hold('forward', false); G.run(2, 1 / 60); out.stopped.push(Math.hypot(p.pos.x - g.x, p.pos.z - g.z) >= shaft);
    }
    out.stopped = out.stopped.join();
    let jm = 1e9; for (const k in JUMPS) if (JUMPS[k].zone === 'deepwood') { G.jump(k); G.run(2, 1 / 30); jm = Math.min(jm, off(p.pos.x, p.pos.z)); }
    out.jumps = +jm.toFixed(1);
    out.chests = +Math.min(...G.chests.filter((c) => /^dw-/.test(c.def.id)).map((c) => off(c.group.position.x, c.group.position.z))).toFixed(1);
    out.keepers = +Math.min(...G.foes.filter((f) => f.zone === 'deepwood' && !f.route && !f.k.arboreal /* a kind that lives on the trunks (the spider; Session 3449) */).map((f) => off(f.pos.x, f.pos.z))).toFixed(1);
    let lm = 1e9; for (const q of PACKS.deepwood) { const R = q.route; for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length]; for (let u = 0; u <= 1; u += 0.05) lm = Math.min(lm, off(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)); } }
    out.rounds = +lm.toFixed(1);
    out.road = +Math.min(...REGIONS.deepwood.roads.main.map((q) => off(q.x, q.z))).toFixed(1);
    out.lifts = +Math.min(...LIFTS.filter((l) => l.zone === 'deepwood').map((l) => off(l.x, l.z) - l.r)).toFixed(0);
    G.noDraw = was; out.errs = G.errs.length;
    return out;
  });
  t.check('the Deepwood’s great trees: over 1,500 of them, 30 to 45 m tall and 1.5 to 3 m through; the jump-in stands level under a closed roof, the frame opened up for the shade and greener; a trunk stops a walker from four sides; none within 8 m of a jump-in, 5 m of a chest, a keeper or a pack’s round, 20 m of the road, or by rising air',
    great.zone === 'deepwood' && great.level && great.n > 1500 && /^(29|3\d),4[0-6]$/.test(great.tall) && /^1\.[5-9],(2\.\d|3\.[01])$/.test(great.thick) && great.roof > 0.8 && great.dim >= 1 && great.dim < 1.7 && great.green && great.stopped === 'true,true,true,true'
    && great.jumps >= 8 && great.chests >= 5 && great.keepers >= 5 && great.rounds >= 5 && great.road >= 20 && great.lifts >= 50 && great.errs === 0, JSON.stringify(great));

  /* the Deepwood's wildlife (Session 3493; world/woodlife.js, render/wildlife.js): in its jump-in a herd grazes ahead
     and a heron stands in the shallows; each goes when you come near, and none of it is an enemy; at dusk under the
     great trees the fireflies are out and the owl crosses, and they stop when what hunts is near; the vale's life is
     the vale's own again on the way back */
  const life = await page.evaluate(async () => {
    const { WILD } = await import('/src/render/wildlife.js'), was = G.noDraw, p = G.player, out = {}; G.noDraw = true;
    G.jump('wood-life'); G.run(3, 1 / 30);
    const L = G.life.now, W = L.wilds, herd = W.herds[0], hn = W.herons[0], far = (o) => Math.round(Math.hypot(o.x - p.pos.x, o.z - p.pos.z)), sec = (s) => G.run(Math.round(s * 30), 1 / 30);
    out.there = [G.life.now === G.life.of.deepwood, !p.steep, L.hares.length > 15, L.fish.length > 60, herd.deer.length, herd.mode, hn.mode, W.squirrels.length > 8, W.pigeons.length > 12].join();
    out.deer = herd.deer.map(far); out.heron = far(hn); out.foes = G.foes.length; out.mine = G.foes.filter((f) => /wildlife|woodlife/.test(String(f.id))).length;
    const at = (x, z) => { G.cam.yaw = Math.atan2(-(x - p.pos.x), -(z - p.pos.z)); };
    /* walked at, the herd watches and then runs, and is well off ten seconds on; none of it is an enemy */
    G.hold('forward', true); let n = 0; while (n++ < 600 && herd.mode === 'calm') { at(herd.cx, herd.cz); G.run(1, 1 / 30); } out.watch = Math.min(...herd.deer.map(far));
    while (n++ < 900 && herd.mode !== 'flee') { at(herd.deer[0].x, herd.deer[0].z); G.run(1, 1 / 30); } out.bolt = Math.min(...herd.deer.map(far));
    for (let i = 0; i < 300; i++) { at(herd.deer[0].x, herd.deer[0].z); G.run(1, 1 / 30); } out.ran = Math.min(...herd.deer.map(far)); G.hold('forward', false);
    out.dry = herd.deer.every((d) => d.y > G.Land.waterAt(d.x, d.z)); out.same = G.foes.length === out.foes;
    /* a heron lifts off when you come near, and is up and away eight seconds on (the broad water's, which the herd's run has not put up) */
    const h2 = W.herons[1]; G.go(h2.hx + 9, h2.hz + 11); sec(1); out.lift = h2.mode; sec(8); out.flew = [far(h2) > 30, h2.y - h2.hy > 5].join();
    /* pigeons go up, and a squirrel goes up its tree and keeps it between you */
    const g = W.flights[0]; G.go(g.x + 9, g.z); sec(2); out.pigeons = g.mode + ' ' + (g.birds[0].y - G.Land.heightAt(g.birds[0].x, g.birds[0].z) > 3);
    const sq = W.squirrels[0]; G.go(sq.tx + 6, sq.tz); sec(3); const side = Math.cos(sq.a) * (p.pos.x - sq.tx) + Math.sin(sq.a) * (p.pos.z - sq.tz); out.squirrel = [sq.mode, sq.h > 3, side < 0].join();
    out.sounds = ['lark', 'swallow', 'crow_caw', 'raven_croak', 'woodpecker', 'pigeon_coo', 'pigeon_clap', 'heron_cry', 'squirrel_chit'].filter((s) => !G.sound.has(s)).join();
    /* dusk under the great trees: the fireflies are out and the owl crosses; and when what hunts is near, they stop */
    G.jump('wood-life-dusk'); sec(3); const D = G.life.now.wilds; out.dusk = [D.place, D.glow.visible, D.glowU.uShow.value > 0.2].join();
    n = 0; while (n++ < 600 && !D.owl.on) G.run(1, 1 / 30); out.owl = D.owl.on && n < 450;
    const T = D.T, hunters = T.hunters, reach = WILD.still; T.hunters = [...new Set(G.foes.map((f) => f.type))]; WILD.still = 1e5; sec(3); out.still = [G.still, D.glow.visible].join();
    T.hunters = hunters; WILD.still = reach; sec(9); out.after = [G.still, D.glow.visible].join();
    /* the heron's own jump-in (Session 3513): level on the bank, the heron stood 10 to 14 m off, and still stood five seconds on */
    G.jump('wood-life-heron'); sec(1); { const W2 = G.life.now.wilds, h0 = W2.herons[0], d0 = far(h0); sec(5); out.bank = [!p.steep, d0 >= 10 && d0 <= 14, h0.mode].join(); }
    G.jump('hares'); sec(1); out.vale = [G.life.now === G.life.of.vale, G.life.now.hares.length, G.life.now.birds.geometry.instanceCount, !!(G.life.now.wilds && (G.life.now.wilds.herds.length || G.life.now.wilds.herons.length || G.life.now.wilds.pigeons.length || G.life.now.wilds.owl)) /* none of the wood's: its farms' sheep are its own (Session 3586) */, G.life.of.deepwood.hareMesh.visible].join();
    G.noDraw = was; out.errs = G.errs.length;
    return out;
  });
  t.check('the Deepwood’s wildlife: its jump-in stands level with a herd of four grazing 30 to 50 m ahead and a heron in the shallows; the heron lifts off and is away; walked at, the herd watches, bolts and is 40 m and more off ten seconds on, dry, and no enemy is made of any of it; pigeons go up; a squirrel goes up its tree and round it; every call it makes is a sound the game has; at dusk under the great trees the fireflies are out and the owl crosses inside fifteen seconds, and with a hunter near the wood is still and dark until it has gone; and the vale’s thirty hares and fifty-three birds are the vale’s again',
    life.there === 'true,true,true,true,4,calm,stand,true,true' && life.deer.every((d) => d >= 30 && d <= 50) && life.heron >= 25 && life.heron <= 45 && life.mine === 0 && life.lift === 'fly' && life.flew === 'true,true'
    && life.watch <= 34 && life.bolt <= 20 && life.ran >= 40 && life.dry && life.same && life.pigeons === 'up true' && life.squirrel === 'up,true,true' && life.sounds === '' && life.dusk === 'deep,true,true' && life.owl === true
    && life.still === '1,false' && life.after === '0,true' && life.bank === 'true,true,stand' && life.vale === 'true,30,53,false,false' && life.errs === 0, JSON.stringify(life));

  /* the lesser gate (Session 3437; world/gate2.js, world/gate2ruin.js): the second dungeon, under the Greenmeadow in the
     Deepwood. Its jump-in stands on the path; the door in the rings is walked to and takes you in, onto floor; nine
     stand in it on its floors, three of them the kinds beaten once; its three chests are there; the way on from the
     court is shut while the gargoyle lives and open when it has fallen; and the other three jump-ins stand on floor */
  const gate2 = await page.evaluate(async () => {
    const { GATE2 } = await import('/src/world/gate2.js'), { RUIN } = await import('/src/world/gate2ruin.js'), was = G.noDraw, p = G.player, out = {}, Z = G.Zones.gate2; G.noDraw = true;
    const floor = () => G.zone === 'gate2' && Z.ground(p.pos.x, p.pos.z) < 40 && Math.abs(p.pos.y - Z.groundAt(p.pos.x, p.pos.z, p.pos.y + 0.5)) < 0.3;
    const west = (secs) => { G.cam.yaw = Math.PI / 2; G.hold('forward', true); G.run(secs * 60, 1 / 60); G.hold('forward', false); return +p.pos.x.toFixed(0); };
    G.jump('gate2'); G.run(3, 1 / 30); out.path = [G.zone, G.region, !p.steep].join();
    let n = 0; G.hold('forward', true); while (n++ < 2400 && !(G.prompt && G.prompt.label === 'Enter the lesser gate')) { G.cam.yaw = Math.atan2(-(RUIN.x - p.pos.x), -(RUIN.z - 12 - p.pos.z)); G.run(1, 1 / 60); } G.hold('forward', false);
    out.door = G.prompt ? G.prompt.label : '-'; G.tap('interact'); G.run(150, 1 / 30); out.inside = floor();
    const mine = G.foes.filter((f) => f.zone === 'gate2'); out.foes = mine.length + ' ' + mine.filter((f) => f.unique).map((f) => f.type).sort().join(); out.stood = mine.every((f) => Z.ground(f.pos.x, f.pos.z) < 40);
    out.chests = G.chests.filter((c) => c.zone === 'gate2').length;
    const g = mine.find((f) => f.id === GATE2.ids.gargoyle); p.pos.set(-16, GATE2.court.y, GATE2.court.z); G.run(2, 1 / 60); out.shut = west(3) > -21;
    g.onDie(p, 0, 0); G.run(30, 1 / 60); out.open = west(3) < -23 && G.S.w.dead[GATE2.ids.gargoyle] === true;
    out.jumps = ['gate2-in', 'gate2-guardian', 'gate2-boss'].map((id) => { G.jump(id); G.run(3, 1 / 30); return floor(); }).join();
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the lesser gate: its jump-in stands on the path in the Deepwood, the door in the rings is walked to and takes you in onto its floor; nine stand on its floors, three of them beaten once; its five chests are there; the way on from the court is shut while the gargoyle lives and open when it falls; and its other three jump-ins stand on floor',
    gate2.path === 'deepwood,deepwood,true' && gate2.door === 'Enter the lesser gate' && gate2.inside && gate2.foes === '9 gargoyle,sentinel,warden' && gate2.stood && gate2.chests === 5 /* two lesser boxes more, Session 3444 */ && gate2.shut && gate2.open && gate2.jumps === 'true,true,true' && gate2.errs === 0, JSON.stringify(gate2));

  /* the Warden in the last room of the lesser gate (Session 3934): an empty suit until one is by him; he is held inside its walls, and one who
     steps back into the doorway is fought there, one who goes back into the passage has him stand beside the doorway out of their sight, no better than they left him (Session 3971), and only half a minute of it has him go home and be whole, and come again when one is back in the room; his leap has all its height there, and a view locked on him keeps both of you in it all the way up and down (Session 3949); beaten, he is on the world's row and the slab over
     the way on is gone. And the fire elemental he took it from stands at its kiln off the Deepwood's road, looks at nobody on the road, and
     beaten its kiln goes out */
  const keeper = await page.evaluate(async () => {
    const { LEAP } = await import('/src/actors/wardenwind.js'), { inForge } = await import('/src/world/gate2.js'), was = G.noDraw, out = {}, p = G.player, e0 = G.errs.length; G.noDraw = true;
    G.jump('act-keeper'); G.run(20, 1 / 30); const f = G.foes.find((x) => x.id === 'gate2:warden'), hp = p.hpMax; out.waits = [f.ai, f.stance.near < 0.05].join();
    G.go(-30, 7.5, Math.PI); G.run(30, 1 / 30); out.woke = f.ai; p.hp = p.hpMax = 1e6; f.act = null; f.mode = 'move'; p.target = f; G.run(30, 1 / 60); f.act = null; f.begin(LEAP, p, f.dist(p)); let top = -9, kept = true, seen = 0, up = 0; const v = new THREE.Vector3(), in_ = (o) => { v.set(o.pos.x, o.pos.y + 1.5, o.pos.z).project(G.cam.c); return Math.abs(v.x) < 1 && Math.abs(v.y) < 1.03 && v.z < 1; }; for (let i = 0; i < 300; i++) { G.step(1 / 60); top = Math.max(top, f.pos.y); kept = kept && inForge(f.pos.x, f.pos.z, f.radius); if (f.aloft) { up++; if (f.rig.root.visible && in_(f) && in_(p) && p.target === f) seen++; } } out.leap = Math.round(top + 9); out.seen = up > 60 && seen > up * 0.95; p.target = null; 
    f.hp = 200; for (let i = 0; i < 1800; i++) { p.pos.set(-30, -9, i < 240 ? -6.5 : -9); G.step(1 / 30); if (i === 239) out.near = f.ai; if (i === 840) out.aside = [f.ai, f.hp === 200, G.Zones.gate2.sight(f.pos.x, f.pos.y + 2, f.pos.z, p.pos.x, p.pos.y + 1.4, p.pos.z)].join(); kept = kept && inForge(f.pos.x, f.pos.z, f.radius); } out.kept = kept; out.whole = [f.ai, f.hp === f.hpMax]; G.go(-30, 7.5, Math.PI); G.run(30, 1 / 30); out.whole = [...out.whole, f.ai].join(); p.hpMax = hp; p.hp = hp;
    G.go(-30, 24, Math.PI); f.onDie(p, 0, 0); G.run(200, 1 / 30); out.down = G.S.w.dead['gate2:warden'] === true; G.go(-30, 29, Math.PI); G.hold('forward', true); G.run(60, 1 / 30); G.hold('forward', false); out.on = p.pos.z > 36;
    { G.go(-36, 31.8, -0.4); p.pos.y = -9; p.target = null; G.cam.snap(p); let last = null; out.eye = 0; G.hold('right', true); for (let i = 0; i < 200; i++) { G.cam.yaw = -0.4; G.cam.pitch = -0.12; G.step(1 / 60); const e = G.cam.at.clone().sub(G.cam.pos).normalize(); if (last && i > 5) out.eye = Math.max(out.eye, last.angleTo(e) * 57.3); last = e; } G.hold('right', false); out.eye = +out.eye.toFixed(2); }
    G.jump('kiln'); G.run(200, 1 / 30); const k = G.foes.find((x) => x.id === 'kiln:0'), lit = () => G.fx.fires.filter((q) => q.zone === 'deepwood').length, n = lit(); out.kiln = [k.type, k.ai, k.dist(p) > 80].join(); k.onDie(p, 0, 0); G.run(120, 1 / 30); out.cold = n - lit();
    G.noDraw = was; out.errs = G.errs.length - e0; return out;
  });
  t.check('the Warden keeps the lesser gate’s last room: empty until you are by him, his whole leap under its flue and in the view of one locked on him, never out of it, fighting on with one who steps back into the doorway, waiting out of sight for one in the passage and whole again only after half a minute of it, and the way on open when he falls; the view held still along its wall does not turn as you pass the doorway (Session 3971); and the fire elemental stands at its kiln, lets the road alone, and its fire goes out with it',
    keeper.waits === 'idle,true' && keeper.woke === 'fight' && keeper.leap === 10 && keeper.seen && keeper.kept && keeper.near === 'fight' && keeper.aside === 'fight,true,false' && keeper.whole === 'return,true,fight' && keeper.down && keeper.on && keeper.eye < 0.3 && keeper.kiln === 'ember,idle,true' && keeper.cold === 3 && !keeper.errs, JSON.stringify(keeper));

  /* La Porte Grise (Session 3484; world/portegrise.js): the Crown's post where the Deepwood road leaves for Ironhaven,
     its gate shut. Its jump-in stands level on the road; the road walked north ends at the portcullis, and a line says
     the gate is shut; the stone stair and the timber one are walked to the east tower's top, where the chest stands
     12.5 m up; eight soldiers keep it, who drill by day and warm their hands by night; its six braziers burn only from
     dusk; and every floor of the post lies south of where the north edge's wind begins (`GRISE.band`) */
  const grise = await page.evaluate(async () => {
    const P = await import('/src/world/portegrise.js'), { edgeWind } = await import('/src/world/regions.js'), was = G.noDraw, p = G.player, out = {}, Z = G.Zones.deepwood, B = P.GRISE.level; G.noDraw = true;
    const notes = [], hear = (s) => notes.push(s); G.on('note', hear);
    const loc = () => { const dx = p.pos.x - P.GRISE.x, dz = p.pos.z - P.GRISE.z, c = Math.cos(P.GRISE.yaw), s = Math.sin(P.GRISE.yaw); return [dx * c - dz * s, dx * s + dz * c, p.pos.y - B]; };
    const put = (lx, lz) => { const [x, z] = P.at(lx, lz); p.pos.set(x, Z.groundAt(x, z, B + 1), z); p.vel.set(0, 0, 0); };
    const to = (lx, lz, secs = 10) => { const [x, z] = P.at(lx, lz); G.hold('forward', true); for (let n = 0; n < secs * 60 && Math.hypot(x - p.pos.x, z - p.pos.z) > 0.35; n++) { G.cam.yaw = Math.atan2(-(x - p.pos.x), -(z - p.pos.z)); G.step(1 / 60); } G.hold('forward', false); G.run(6, 1 / 60); return loc(); };
    const mine = (f) => f.zone === 'deepwood' && Math.hypot(f.x - P.GRISE.x, f.z - P.GRISE.z) < 70;
    G.jump('porte-grise'); G.run(3, 1 / 30); out.road = [G.zone, !p.steep, Math.round(loc()[1])].join();
    out.day = [G.fx.fires.filter(mine).length, G.grise.length, G.grise.filter((s) => s.pose === 'drill').length].join();
    put(0, 14); out.gate = +to(0, -6, 6)[1].toFixed(1); out.said = notes.includes(P.SHUT);
    put(15.5, 2.5); to(30.3, 2.5); to(30.3, -0.4); to(25.2, -0.4); to(25.2, 0.85); to(13.6, 0.85); { const q = to(10, -0.5); out.top = [Math.hypot(q[0] - 10, q[1] + 0.5) < 0.6, +q[2].toFixed(1)].join(); }
    const c = G.chests.find((q) => q.def.id === 'dw-grise'); out.chest = c ? +(c.group.position.y - B).toFixed(1) : -1;
    let north = 1e9; for (const f of Z.floors) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const lx = a * f.hx, lz = b * f.hz, x = f.x + lx * f.c + lz * f.s, z = f.z - lx * f.s + lz * f.c; if (Math.hypot(f.x - P.GRISE.x, f.z - P.GRISE.z) < 60) north = Math.min(north, z); }
    const w = { x: 0, z: 0 }; out.clear = north - P.GRISE.band > 4 && edgeWind(...P.at(-46, -2), w) === 0 && edgeWind(...P.at(0, 4), w) === 0;
    G.jump('porte-grise-dusk'); G.run(8, 1 / 30); out.dusk = [G.zone, !p.steep, G.fx.fires.filter(mine).length, G.grise.filter((s) => s.pose === 'warm').length].join();
    G.off && G.off('note', hear); G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('La Porte Grise: its jump-in stands level on the road 72 m south of the gate; the road walked north ends at the portcullis and a line says the gate is shut; the two stairs are walked to the east tower’s top, 12.5 m up, where the chest is; eight soldiers keep it, three drilling by day and four at the braziers by night; its six braziers burn only from dusk; and all of it lies south of the north edge’s wind',
    grise.road === 'deepwood,true,72' && grise.day === '0,8,3' && grise.gate > 2.6 && grise.gate < 3.3 && grise.said && grise.top === 'true,12.5' && grise.chest === 12.5 && grise.clear && grise.dusk === 'deepwood,true,6,4' && grise.errs === 0, JSON.stringify(grise));

  /* the Old Gate's great hall (Session 3446; world/oldgate.js): its three jump-ins stand on the ledge, on the hung bridge
     and on the floor; the dead of the way through stand where the way passes, and this file's own dead and chests are
     there; a step off the ledge is a fall to the floor that kills; the short way is no floor until it is let down; the
     vault's door holds until it is picked */
  const oldgate = await page.evaluate(async () => {
    const { OLDGATE, GATE_FOES, GATE_CHESTS, gateRoom, syncOldGate } = await import('/src/world/oldgate.js'), { setFlag } = await import('/src/game/state.js'), was = G.noDraw, p = G.player, out = {}, Z = G.Zones.gate; G.noDraw = true;
    const walk = (yaw, secs) => { G.cam.yaw = yaw; G.hold('forward', true); G.run(secs * 60, 1 / 60); G.hold('forward', false); };
    const at = () => [G.zone, gateRoom(p.pos.x, p.pos.z), Math.round(p.pos.y)].join();
    G.jump('gate-ledge'); G.run(3, 1 / 30); out.ledge = at();
    out.way = ['hall:2', 'hall:3', 'hall:4', 'hall:5', 'hall:6', 'hall:7', 'hall:8', 'wraith:0', 'wraith:1'].map((id) => { const f = G.foes.find((q) => q.id === id); return f ? Math.round(f.pos.y) : 'gone'; }).join();
    out.foes = GATE_FOES.filter((r) => G.foes.some((q) => q.id === r.id) && gateRoom(r.x, r.z) && Math.abs(Z.ground(r.x, r.z) - r.y) < 0.01).length + ' of ' + GATE_FOES.length;
    out.chests = GATE_CHESTS.filter((r) => G.chests.some((c) => c.def.id === r.id && c.zone === 'gate') && gateRoom(r.x, r.z)).length + ' of ' + GATE_CHESTS.length;
    G.foes.length = 0; G.go(-9, -69, 0); G.run(2, 1 / 60); walk(0, 5); out.fell = at() + ',' + (p.hp <= 0);
    G.jump('gate-bridge'); G.run(3, 1 / 30); out.bridge = at();
    out.deck0 = Z.groundAt(0, -132, 0) < -40; setFlag(OLDGATE.flags.bridge); syncOldGate(false); out.deck1 = Math.round(Z.groundAt(0, -132, 0));
    G.jump('gate-floor'); G.run(3, 1 / 30); out.floor = at(); G.foes.length = 0;
    G.go(-49, OLDGATE.vaultDoor.z, Math.PI / 2); G.run(2, 1 / 60); walk(Math.PI / 2, 3); out.locked = p.pos.x > OLDGATE.vaultDoor.x; setFlag(OLDGATE.flags.vault); syncOldGate(false); walk(Math.PI / 2, 3); out.picked = gateRoom(p.pos.x, p.pos.z);
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the Old Gate’s great hall: the three jump-ins stand on the ledge, on the hung bridge 25 m over it and on the floor 46 m under it; the dead and the Wraiths of the way through stand where it goes, down to the floor and up again; this file’s own dead and chests are there; a step off the ledge is a fall that kills; the short way is a floor once it is let down; the vault’s door holds until it is picked',
    oldgate.ledge === 'gate,ledge,0' && oldgate.way === '-16,-46,-31,12,26,26,0,-46,12' /* the spire's stands with the tower's since Session 3529 */ && /^(\d+) of \1$/.test(oldgate.foes) /* every row of GATE_FOES, however many */ && /^(\d+) of \1$/.test(oldgate.chests) /* every chest of GATE_CHESTS, however many (a place built in the hall adds one: Session 3521) */ && oldgate.fell === 'gate,hall,-46,true' && oldgate.bridge === 'gate,hall,25'
    && oldgate.deck0 && oldgate.deck1 === -5 && oldgate.floor === 'gate,hall,-46' && oldgate.locked && oldgate.picked === 'vault' && oldgate.errs === 0, JSON.stringify(oldgate));

  /* the gods' shrine (Session 3454; actors/gargoyle.js): its steps are walked up with no jump, a plinth is read as a
     line on the page, and the gargoyle on its gate sleeps through the visit */
  const gods = await page.evaluate(() => {
    const p = G.player, dt = 1 / 60, was = G.noDraw; G.noDraw = true; G.jump('gods-shrine'); G.run(40, dt);
    const f = G.foes.find((x) => x.id === 'gargoyle:0'), out = { from: +(p.pos.y - 21.75).toFixed(1) }; let air = 0;
    G.cam.yaw = 0; G.hold('forward', true); for (let k = 0; k < 420 && p.pos.z > -138; k++) { G.run(1, dt); if (!p.grounded) air++; } G.hold('forward', false); out.top = +(p.pos.y - 21.75).toFixed(2); out.air = air;
    out.read = [[-11.8, -1.4, 0.35], [0, -6, 0]].map(([x, z, yaw]) => { G.go(852 + x + Math.sin(yaw) * 2.1, -148 + z + Math.cos(yaw) * 2.1); p.pos.y = 21.75; G.run(80, dt); const l = G.prompt && (G.prompt.label || G.prompt); G.tap('interact'); G.run(6, dt); const n = [...document.querySelectorAll('.note')].pop(); return l + ': ' + (n && n.textContent); }).join(' | ');
    out.asleep = f && f.gg.state; G.noDraw = was; return out;
  });
  t.check('the gods’ shrine: from the foot of its steps the top is walked to with no jump, the Sea’s plinth and the bare one are each read, and the gargoyle sleeps through it',
    gods.from < -2 && gods.top === 0 && gods.air === 0 && gods.read === 'Read the plaque: A statue of An Mhuir, the Sea, god of tides, ships and whales. | Read the plaque: There is no statue here. The plaque has been defaced.' && gods.asleep === 'stone', JSON.stringify(gods));

  /* water at a height (Session 3355; Actor.physics asks `waterAt`): the pool under the Deepwood's fall lies 45 m up, and
     is waded at its edge and swum in its middle as the vale's river is; a long fall into its deep end costs nothing */
  const pool = await page.evaluate(async () => {
    const Land = await import('/src/world/land.js'), p = G.player, dt = 1 / 60, was = G.noDraw; G.noDraw = true;
    G.jump('pool'); G.run(30, dt); const out = { zone: G.zone, dry: p.wet < 0.05 && !p.steep, level: Land.waterAt(250, -24) };
    G.go(250, -14, 0); p.vel.set(0, 0, 0); G.cam.yaw = 0; G.run(20, dt); out.afloat = p.afloat; out.y = +p.pos.y.toFixed(2);
    G.hold('forward', true); G.run(30, dt); const z = p.pos.z; let lie = 0; for (let k = 0; k < 60; k++) { G.run(1, dt); if (p.st.mode === 'swim') lie++; } G.hold('forward', false); out.pace = +(z - p.pos.z).toFixed(1); out.lie = lie;
    G.go(250, -24, 0); G.run(5, dt); p.pos.y = out.level + 30; p.grounded = false; p.vel.set(0, 0, 0); p.airT = 0; const hp = p.hp; for (let k = 0; k < 600 && !p.grounded; k++) G.run(1, dt); G.run(5, dt); out.hurt = Math.round(hp - p.hp);
    const h = Land.region().heard; out.heard = [h(250, -20), h(800, 382)].map((o) => +o.falls.toFixed(1) + ':' + +o.river.toFixed(1)).join(' ');
    /* the camera keeps clear of a face that runs beside it (Session 3408): on the beach under the gorge's wall, where the
       jump-in first stood, the lens was 0.1 m off the rock. What is clear to each side of it, and where it would stand
       without the step aside */
    const { Zones } = await import('/src/world/collide.js'), c = G.cam, zone = Zones[p.zone];
    G.go(255.5, -2.5, 0.35); p.vel.set(0, 0, 0); c.init = false; for (let k = 0; k < 70; k++) { c.yaw = 0.35; c.pitch = 0.2; G.run(1, dt); }
    const rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw), side = (x, z) => Math.min(zone.ray(x, c.pos.y, z, rx, 0, rz, 1, 0.05), zone.ray(x, c.pos.y, z, -rx, 0, -rz, 1, 0.05));
    out.cam = +side(c.pos.x + rx * c.shy, c.pos.z + rz * c.shy).toFixed(2) + ' ' + +side(c.pos.x, c.pos.z).toFixed(2);
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  const camSide = String(pool.cam).split(' ').map(Number);
  t.check('the pool under the Deepwood’s fall, 45 m up: its beach is dry, its middle is swum at 2.6 m/s, a thirty-metre fall into its deep end costs nothing, and the fall is heard there and not on the road; under the gorge’s wall the camera stands 0.35 m or more clear of the rock beside it, where its arm alone left it under 0.2',
    pool.zone === 'deepwood' && pool.dry && pool.level === 45 && pool.afloat && pool.y === 43.75 && pool.pace === 2.6 && pool.lie === 60 && pool.hurt === 0 && pool.heard === '1:0.5 0:0' && camSide[0] < 0.2 && camSide[1] >= 0.35 && pool.errs === 0, JSON.stringify(pool));

  /* a lock on a chest (2.3; Session 3398): the jump hangs one on the loft's chest. It is offered as his word, the page
     opens with the picks in the pack, a pick snapped there is gone from the pack and the chest stays shut, put down it
     is still locked; laid at its angle it opens, spends nothing, the chest gives up what it holds and the lock is
     remembered open. With no pick the page comes and nothing turns */
  const locked = await page.evaluate(async () => {
    const P = G.Panels, St = await import('/src/game/state.js'), Pl = await import('/src/game/play.js'), dt = 1 / 60, was = G.noDraw, out = {}; G.noDraw = true;
    G.jump('locked'); G.run(90, dt); const c = G.chests.find((x) => x.def.id === 'ruin'), errs = G.errs.length;
    out.label = G.prompt && G.prompt.label; out.tier = Pl.lockOf(c.def); out.had = St.count('lockpick');
    const lay = (to) => { const st = P.lock; let n = 0; while (Math.abs(st.a - to) > 0.7 && n++ < 400) { const d = to > st.a ? 'right' : 'left'; G.hold(d, true); G.run(1, dt); G.hold(d, false); } };
    const go = async (off, secs) => { G.run(90, dt); G.tap('interact'); G.run(3, dt); if (P.current !== 'lock') return 'no page'; const st = P.lock, n = st.picks; lay(st.s > 0 ? st.s - off : st.s + off); G.hold('interact', true); G.run(Math.round(secs * 60), dt); G.hold('interact', false); if (P.current === 'lock' && !st.open) P.close(); G.run(50, dt); await 0; return [n, St.count('lockpick'), c.open, !!St.S.w.flags['picked:chest:ruin'], P.current, G.paused].join(); };
    out.forced = await go(50, 1.6); out.still = G.prompt && G.prompt.label;
    St.take('lockpick', St.count('lockpick')); out.none = await go(0, 1); St.give('lockpick', 2, true);
    out.opened = await go(0, 1); G.run(120, dt); G.Drops.gather(); out.got = St.count('strongbox'); out.after = Pl.lockOf(c.def) + ':' + (G.prompt ? G.prompt.label : '');
    out.sold = (await import('/src/game/quests.js')).SHOPS.barnaby.includes('lockpick'); out.errs = G.errs.length - errs; G.noDraw = was; return out;
  });
  t.check('a locked chest: it is offered as “Pick the lock”, a pick snapped on its page is gone from the pack and the chest stays shut, with no pick nothing turns, and at its angle it opens for nothing, gives up what it holds and stays open',
    locked.label === 'Pick the lock' && locked.tier === 2 && locked.had === 5 && locked.forced === '5,4,false,false,,false' && locked.still === 'Pick the lock'
    && locked.none === '0,0,false,false,,false' && locked.opened === '2,2,true,true,,false' && locked.got === 1 && locked.after === '0:' && locked.sold && locked.errs === 0, JSON.stringify(locked));

  /* a mimic in the world (Session 3435; game/mimics.js): an extra chest in a cave or the nave, never one of the game's.
     Which places hold one is rolled off the world's number and is one or two of them, the same each time it is asked;
     the jump's world puts it in the wolves' den. Asleep it is offered as a chest is and harms nobody who stands beside
     it; opened it wakes where it stood; beaten it throws what it held and the world's row remembers it by place, so
     it is not there when everyone is back at their posts. The game's own chests are as many as they were */
  const lairs = await page.evaluate(async () => {
    const Mi = await import('/src/game/mimics.js'), St = await import('/src/game/state.js'), Fo = await import('/src/actors/foes.js'), dt = 1 / 60, was = G.noDraw, out = {}; G.noDraw = true;
    const all = Mi.HAUNTS.map((h) => h.id); let ok = true, ones = 0; for (let s = 0; s < 400; s++) { const m = Mi.mimicsIn(s); if (m.length < 1 || m.length > 2 || m.join() !== Mi.mimicsIn(s).join() || !m.every((id) => all.includes(id))) ok = false; if (m.length === 1) ones++; }
    out.roll = ok && ones > 120 && ones < 280; out.places = all.length;
    G.jump('mimic-wild'); G.run(120, dt); const errs = G.errs.length, p = G.player, n = G.chests.length, f = G.foes.find((x) => x.id === 'mimic:den'), den = G.chests.find((c) => c.def.id === 'den');
    out.world = Mi.mimicsIn(St.S.w.seed).join(); out.level = !p.steep; out.both = [f.lair, den.def].map((c) => Math.round(Math.hypot(c.x - p.pos.x, c.z - p.pos.z))).join();
    const before = (c) => G.go(c.x - Math.sin(c.yaw) * 1.3, c.z - Math.cos(c.yaw) * 1.3, c.yaw + Math.PI);
    before(f.lair); const hp = p.hp; G.run(900, dt); out.asleep = f.mm.asleep && p.hp === hp && !G.boss && G.foes.every((x) => x.ai !== 'fight'); out.offer = G.prompt && G.prompt.type + ':' + G.prompt.label;
    G.tap('interact'); G.run(20, dt); out.woke = !f.mm.asleep && f.zone === 'vale' && G.boss === f && !f.lair.g.visible;
    f.hp = 0; f.onDie(p, 0, 0); G.run(120, dt); out.lying = St.S.w.drops.length > 3 && St.S.w.drops.every((d) => d.zone === 'vale' && Math.hypot(d.x - f.pos.x, d.z - f.pos.z) < 6); G.Drops.gather(); out.left = St.S.w.drops.length;
    out.kept = St.S.w.dead['mimic:den'] === true; Fo.spawnFoes(); before(f.lair || Mi.hauntOf('den').at()); G.run(90, dt); out.gone = !G.foes.some((x) => x.id === 'mimic:den') && !G.prompt;
    out.chests = G.chests.length === n; out.errs = G.errs.length - errs; G.noDraw = was; return out;
  });
  t.check('a mimic in the world: one or two of its places hold one, by the world’s number; in the jump’s world it is in the wolves’ den, five metres from you as the den’s own chest is; it is offered as a chest and harms nobody who only stands by it; opened it wakes; beaten it throws what it held where it can be picked up, the world remembers it and it does not come back; and the game’s chests are as many as before',
    lairs.roll && lairs.places >= 4 && lairs.world === 'den' && lairs.level && lairs.both === '5,5' && lairs.asleep && lairs.offer === 'lair:Open the chest' && lairs.woke && lairs.lying && lairs.left === 0 && lairs.kept && lairs.gone && lairs.chests && lairs.errs === 0, JSON.stringify(lairs));
  /* the cave behind that fall (Session 3387): a pocket under the land (a pit with a `top`), so the rules it leans on are
     checked from both sides: one in the pool swims in through the mouth and walks to the chest, and is held by the
     cave's walls and roof; one on the shelf thirty metres over it stands on the land as before */
  const cave = await page.evaluate(async () => {
    const p = G.player, dt = 1 / 60, was = G.noDraw; G.noDraw = true;
    G.jump('falls-cave'); G.run(30, dt); const out = { zone: G.zone, dry: p.wet < 0.05 && !p.steep };
    const to = (tx, tz, max) => { for (let i = 0; i < max && Math.hypot(tx - p.pos.x, tz - p.pos.z) > 0.5; i++) { p.yaw = G.cam.yaw = Math.atan2(-(tx - p.pos.x), -(tz - p.pos.z)); G.hold('forward', true); G.run(1, dt); } G.hold('forward', false); };
    G.go(250, -24, 0); G.run(10, dt); to(250, -29.5, 400); out.swum = +p.pos.y.toFixed(2) + ':' + (p.pos.z < -29);
    to(250, -31, 400); to(248.6, -33.2, 400); to(246, -33.7, 400); to(244.4, -33.7, 300); G.run(80, dt);
    out.floor = +p.pos.y.toFixed(2); out.prompt = !!(G.prompt && G.prompt.type === 'chest' && G.prompt.c.def.id === 'dw-cave'); out.kind = G.chests.find((c) => c.def.id === 'dw-cave').def.kind;
    let top = 0; for (const yaw of [0, Math.PI / 2, Math.PI]) { p.yaw = G.cam.yaw = yaw; G.hold('forward', true); G.tap('jump'); for (let k = 0; k < 90; k++) { G.run(1, dt); top = Math.max(top, p.pos.y); } G.hold('forward', false); }
    out.held = top < 48 && Math.abs(p.pos.y - out.floor) < 0.05 && p.pos.x > 242 && p.pos.x < 247 && p.pos.z > -35.6 && p.pos.z < -31.5;
    G.go(248, -33, 0); G.run(10, dt); const shelf = p.pos.y; for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { p.yaw = G.cam.yaw = yaw; G.hold('forward', true); G.run(25, dt); G.hold('forward', false); }
    out.shelf = Math.abs(shelf - 75) < 0.3 && Math.abs(p.pos.y - 75) < 0.5;
    /* and walked off the shelf's edge, thirty metres into the pool, which is deep enough there to break the fall */
    G.go(253, -31, Math.PI); G.run(10, dt); p.hp = p.hpMax; p.yaw = G.cam.yaw = Math.PI; G.hold('forward', true); let air = 0; for (let k = 0; k < 900 && !(air > 20 && p.grounded); k++) { G.run(1, dt); if (!p.grounded) air++; } G.hold('forward', false); G.run(10, dt);
    out.dive = [air > 60, Math.round(p.hpMax - p.hp), +p.pos.y.toFixed(2), !p.dead].join();
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the cave behind the Deepwood’s fall: its beach is dry, the mouth is swum through, the floor comes up dry to a chest that is not a plain one, its walls and roof hold a jumper, the shelf over it is stood on as before, and a walk off the shelf’s edge is a fall into deep water that costs nothing',
    cave.zone === 'deepwood' && cave.dry && cave.swum === '43.75:true' && cave.floor === 45.45 && cave.prompt && cave.kind !== 'plain' /* (as the line says: a cloak made it a gilt one; Session 3640) */ && cave.held && cave.shelf && cave.dive === 'true,0,43.75,true' && cave.errs === 0, JSON.stringify(cave));

  /* Droichead's bridge and the climb to the shelf behind the fall (Session 3393; world/droichead.js, world/climb.js),
     by the game's own inputs: the bridge walked dry from bank to bank and jumped off; the climb's first
     two pulls, its gap cleared at a sprint and missed at a run, and its last ledges walked onto the shelf */
  const d93 = await page.evaluate(async () => {
    const p = G.player, dt = 1 / 60, was = G.noDraw; G.noDraw = true; const out = {};
    const face = (tx, tz) => { p.yaw = G.cam.yaw = Math.atan2(-(tx - p.pos.x), -(tz - p.pos.z)); };
    const to = (tx, tz, max = 600, tol = 0.3) => { G.hold('forward', true); for (let i = 0; i < max && Math.hypot(tx - p.pos.x, tz - p.pos.z) > tol; i++) { face(tx, tz); G.run(1, dt); } G.hold('forward', false); G.run(6, dt); };
    const { bridgeAt } = await import('/src/world/droichead.js');
    G.jump('droichead'); G.run(30, dt); const b = bridgeAt(), mid = b.at(0, 0), far = b.at(b.hl + 5, 0), arch = b.at(b.mid, 0);
    out.stand = G.zone + ':' + (p.grounded && !p.steep);
    /* built again in Session 3425: 128 m and level, eleven metres over water too deep to wade. Walked to its middle, where the
       parapet holds a walker and a jump clears it into the river, unhurt and afloat; and walked from end to end */
    to(mid[0], mid[1], 2400); out.deck = +(p.pos.y - b.level).toFixed(1);
    { const side = b.at(0, 14), off = () => { const dx = p.pos.x - b.x, dz = p.pos.z - b.z; return -dx * b.az + dz * b.ax; }; to(side[0], side[1], 150); out.held = off() < 3.2 && p.grounded;
      G.hold('forward', true); for (let k = 0; k < 500 && !p.afloat; k++) { face(side[0], side[1]); if (k % 25 === 0 && p.grounded) G.tap('jump'); G.run(1, dt); } G.hold('forward', false); G.run(30, dt); out.under = p.afloat && off() > 3.5 && p.hp === p.hpMax; }
    let wide = 0; for (let lx = -b.hl; lx <= b.hl; lx += 1) { const q = b.at(lx, 20); if (G.Land.heightAt(q[0], q[1]) < b.level - 1.3) wide++; } out.roofed = wide;
    G.jump('droichead'); G.run(30, dt); to(far[0], far[1], 4000); out.over = Math.hypot(far[0] - p.pos.x, far[1] - p.pos.z) < 0.6 && p.wet === 0 && p.hp === p.hpMax;
    G.jump('shelf-climb'); G.run(30, dt); out.foot = G.zone + ':' + (p.grounded && !p.steep && p.wet < 0.05) + ':' + (!G.S.c.leap && !G.S.c.glide && !G.S.c.swift);
    const Z = G.Zones.deepwood, i0 = Z.floors.findIndex((f) => Math.abs(f.y - 46.4) < 0.01 && Math.abs(f.x - 261.3) < 1), F = (i) => Z.floors[i0 + i];
    const ends = (f) => { const c = [f.x + (250 - f.x) * 0.01, f.z + (-18 - f.z) * 0.01]; return [[c[0] - f.c * f.hx, c[1] + f.s * f.hx], [c[0] + f.c * f.hx, c[1] - f.s * f.hx]]; }, d2 = (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1]), mix = (u, v, k) => [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k];
    let pulls = 0; G.on('mantled', () => pulls++);
    // onto the first ledge from before it, then the pull onto the second
    { const a = F(0), front = [a.x + (250 - a.x) * 0.09, a.z + (-18 - a.z) * 0.09]; to(front[0], front[1], 600, 0.15); G.hold('forward', true); face(a.x, a.z); G.run(3, dt); G.tap('jump'); for (let k = 0; k < 90 && !(p.grounded && Math.abs(p.pos.y - a.y) < 0.05); k++) { face(a.x, a.z); G.run(1, dt); } G.hold('forward', false); G.run(8, dt);
      const bb = F(1), ea = ends(a).sort((u, v) => d2(u, [bb.x, bb.z]) - d2(v, [bb.x, bb.z]))[0], st = mix(ea, [a.x, a.z], 0.42 / a.hx); to(st[0], st[1], 300, 0.12);
      G.hold('forward', true); face(bb.x, bb.z); G.run(2, dt); G.tap('jump'); for (let k = 0; k < 150 && !(p.grounded && p.mode === 'move' && Math.abs(p.pos.y - bb.y) < 0.05); k++) { face(bb.x, bb.z); G.run(1, dt); } G.hold('forward', false); G.run(8, dt);
      out.low = +(p.pos.y - 45).toFixed(1) + ':' + pulls; }
    // the gap: from the far end of the run, at a sprint and then at a run
    { const a = F(14), bb = F(15); let [o, e] = ends(a); if (d2(o, [bb.x, bb.z]) < d2(e, [bb.x, bb.z])) [o, e] = [e, o]; let [n, f] = ends(bb); if (d2(f, e) < d2(n, e)) [n, f] = [f, n];
      out.gap = +d2(e, n).toFixed(1);
      const leap = (sprint) => { const s = mix(o, e, 0.08), aim = mix(n, f, 0.4); p.pos.set(s[0], a.y, s[1]); p.vel.set(0, 0, 0); p.grounded = true; p.mode = 'move'; p.stam = p.stamMax; face(aim[0], aim[1]); G.run(10, dt);
        G.hold('forward', true); if (sprint) G.hold('sprint', true); for (let k = 0; k < 200 && p.grounded && ((e[0] - p.pos.x) * (e[0] - o[0]) + (e[1] - p.pos.z) * (e[1] - o[1])) / d2(o, e) > 0.3; k++) { face(aim[0], aim[1]); G.run(1, dt); }
        G.tap('jump'); for (let k = 0; k < 200 && !(p.grounded && p.mode === 'move' && k > 5); k++) { face(aim[0], aim[1]); G.run(1, dt); } G.hold('forward', false); G.hold('sprint', false); G.run(8, dt);
        return Math.abs(p.pos.y - bb.y) < 0.05 ? 'over' : p.pos.y < a.y - 2 && p.hp === p.hpMax ? 'caught below' : 'hurt'; };
      out.sprint = leap(true); out.run = leap(false); }
    // from the corner ledge along the back wall, over the doorstep and onto the shelf, to its chest
    { const c = F(22); p.pos.set(c.x, c.y, c.z); p.vel.set(0, 0, 0); p.grounded = true; p.mode = 'move'; G.run(10, dt);
      for (const i of [23, 24, 25]) to(F(i).x, F(i).z + 0.12, 300, 0.2); to(253.6, -28.9, 300); out.step = +(p.pos.y - 75).toFixed(2); to(253.4, -31.5, 300); to(247.6, -32.2, 400, 0.4); G.run(80, dt);
      out.shelf = (Math.abs(p.pos.y - 75) < 0.3) + ':' + !!(G.prompt && G.prompt.type === 'chest' && G.prompt.c.def.id === 'dw-falls'); }
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('Droichead’s bridge is walked over dry from end to end, eleven metres over An Dearg at its middle, where its parapet holds a walker and a jump over it is a fall into the river that costs nothing; beside it the river is over a swimmer’s depth for seventy metres and more; the climb’s foot is level and dry with no power on, its first two ledges are taken by their edges, its gap is cleared at a sprint and a run at it lands unhurt on the pass below, and its last ledges are walked along the back wall onto the shelf and its chest',
    d93.stand === 'deepwood:true' && d93.deck > 11.4 && d93.deck < 11.9 && d93.held && d93.over && d93.under && d93.roofed >= 70 && d93.foot === 'deepwood:true:true' && d93.low === '3.4:2' && d93.gap > 4.5 && d93.gap < 4.9
    && d93.sprint === 'over' && d93.run === 'caught below' && d93.step === 0.25 && d93.shelf === 'true:true' && d93.errs === 0, JSON.stringify(d93));

  /* the broad water (Session 3386; world/mere.js): An Dearg ninety metres across, swum; a stack in it that nothing swims
     up, a chest on its crown; a shelf on the far bank with the outlaws' camp and their chest */
  const mere = await page.evaluate(async () => {
    const Land = await import('/src/world/land.js'), { MERE } = await import('/src/world/mere.js'), p = G.player, dt = 1 / 60, was = G.noDraw; G.noDraw = true;
    G.jump('mere'); G.run(30, dt); const K = MERE.rock, lv = Land.waterAt(K.x - 30, K.z), out = { zone: G.zone, dry: p.wet < 0.05 && !p.steep && p.grounded && p.pos.y > lv + 0.5, powers: [G.S.c.swift, G.S.c.leap, G.S.c.glide].join() };
    let wide = 0; for (let z = K.z - 80; z < K.z + 80; z += 1) if (Land.heightAt(K.x - 30, z) < lv - 1.3) wide++; out.wide = wide;
    G.go(K.x, K.z + 25, 0); p.vel.set(0, 0, 0); G.cam.yaw = 0; G.run(20, dt); out.afloat = p.afloat;
    G.hold('forward', true); let top = -9; for (let k = 0; k < 900; k++) { G.run(1, dt); if (k % 30 === 0) G.tap('jump'); top = Math.max(top, p.pos.y - lv); } G.hold('forward', false); out.foot = top < 0.5 && Math.hypot(p.pos.x - K.x, p.pos.z - K.z) < K.r + 6;
    G.go(K.x - 1.5, K.z + 1.5, 0); G.run(30, dt); out.crown = p.grounded && !p.steep && Math.abs(p.pos.y - lv - K.top) < 0.4;
    out.chests = G.chests.filter((c) => /^dw-mere/.test(c.def.id)).map((c) => Math.round(c.group.position.y - lv)).join();
    out.camp = G.foes.filter((f) => /^dw-mere/.test(f.id) && !f.dead && f.pos.y > lv + 2).length;
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the broad water: its jump-in stands dry on the near shore with the three powers; it is over a swimmer’s depth for sixty metres and more of its width; nothing swims up the stack; its crown is level ground seven metres up with a chest on it, and three outlaws and their chest are on the far bank’s shelf',
    mere.zone === 'deepwood' && mere.dry && mere.powers === 'true,true,true' && mere.wide >= 60 && mere.afloat && mere.foot && mere.crown && mere.chests === '7,3' && mere.camp === 3 && mere.errs === 0, JSON.stringify(mere));

  const errs = await page.evaluate(() => G.errs);
  t.check('nothing was thrown', errs.length === 0 && w.errs.length === 0, errs.concat(w.errs).join(' | ').slice(0, 400));
} catch (e) {
  t.fail(e);
} finally {
  await game.close();
}
t.done();
