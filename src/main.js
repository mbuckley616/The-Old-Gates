/* global THREE */
// Boot: build the vale and the hall, put the people and the foes in them, and run the frame.
import * as Land from './world/land.js';
import { U, buildSharedTextures } from './render/shared.js';
import { Terrain } from './render/terrain.js';
import { Sky } from './render/sky.js';
import { Grass } from './render/grass.js';
import { Water } from './render/water.js';
import { Flora } from './render/flora.js';
import { Post } from './render/post.js';
import { firstInSpareTime } from './core/idle.js';
import { prime } from './render/primer.js';   /* the shaders of a start, asked for before anything else (Session 3669) */
import { Weather } from './render/weather.js';
import { Gloom } from './render/gloom.js';
import { CaveDark } from './world/cavedark.js';   /* the eyes of what stands in a dark cave (Session 3488) */
import { Lives } from './render/life.js';
import { G } from './game/ctx.js';
import { Input } from './core/input.js';
import { Zones, isOpen } from './world/collide.js';
import { layLand } from './world/aside.js';
import { REGIONS, root, regionOf, isNear, landAhead, bring } from './world/regions.js';
import { give as giveRests } from './world/wayshrines.js';
import { FAR, comeFar, farAhead } from './world/far.js';   /* Ironhaven's files, after the start (Session 3669) */
import { landAt } from './actors/actor.js';
import { Player, Cam } from './actors/player.js';
import { sweep } from './game/combat.js';
import { drain } from './core/util.js';
import { valeSteps, tickDoors } from './world/build.js';
import { hallSteps } from './world/hall.js';
import { buildCrypt } from './world/crypt.js';
import { buildWays } from './world/cryptways.js';   /* what opens in it (Session 3785) */
import { roomAt } from './world/layout.js';
import { Shelter } from './world/shelter.js'; import './world/shelter-places.js';   /* under a roof it does not rain (Session 3519) */
import { FX } from './fx/fx.js';
import { spawnFolk, folkSteps } from './actors/folk.js';
import { wireAlly } from './actors/ally.js';
import { pieceSwitch } from './actors/figure-piece.js';   /* a worn thing off the body is cut from the body the player has (Session 3611), on a line of its own */
import { wirePeople, People, figureLevel } from './actors/people.js';   /* the new figure on its two test links (Session 3536), on a line of its own */
import { Level } from './ui/levelup.js';
import { HUD } from './ui/hud.js';
import { Play, startNew, continueGame, fadeTo } from './game/play.js';
import { Save } from './game/save.js';
import { Picture } from './game/picture.js';   /* the picture a save keeps (Session 3598), on a line of its own */
import { S } from './game/state.js';
import { LATE, asked, query, comeLate } from './game/late.js';   /* what a start never uses, after it (Session 3800) */
import { Lifts } from './game/lifts.js';
import { GateWind } from './world/gatewind.js';
import { Haunt } from './world/shrine.js';
import { Wild } from './world/wild.js';
import { Bands } from './actors/band.js';   /* bands, who answer for each other (Session 3510), on a line of its own */
import { spawnFoes, targetOf } from './actors/foes.js';
import { Duels } from './actors/duelist.js';   /* the Duelists, when the day turns (Session 3423), on a line of its own */
import { BarrowNight } from './world/barrow.js';
import { Keep } from './world/chapelkeep.js';
import { Audience } from './world/towerstage.js';
import { FallsHint } from './world/fallshint.js';   /* Session 3404, on a line of its own */
import { Patrol } from './world/patrol.js';   /* the Crown's patrol on each region's road (Session 3516), on a line of its own */
import { Crown, wireCrown } from './actors/crown.js';   /* the Crown's soldiers as a side that fights (Session 3515), on a line of its own */
import { Garrison } from './world/thorngate.js';   /* Thorngate's four (Session 3482), on a line of its own */
import { Venom } from './game/venom.js';   /* poison, as it runs (Session 3449), on a line of its own */
import { HotGround } from './world/hotground.js';   /* glowing metal underfoot (Session 3685) */
import { Voices } from './game/voices.js';   /* whoever is about, heard talking (Session 3621), on a line of its own */
import { Horses } from './actors/horse.js';
import { Feet } from './render/feet.js';
import { Circle } from './world/circle.js';   /* the Standing Stones (Session 3483), on a line of its own */
import { Nests } from './world/nests.js';   /* the spiders' nests (Session 3449), on a line of its own */
import { Loading } from './ui/loading.js';   /* a page to read over a long wait (Session 3961), on a line of its own */
import './dev.js';
G.on('far', () => { import('./world/hearthwick-sellers.js').catch((e) => console.warn('sellers', e)); });   /* whoever stands behind goods sells them (Session 3798); the two cities' tables come with their files */
import { Perf } from './perf.js';

// shadows fade out toward the edge of the sun's box instead of ending on a line
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(
  'return mix( 1.0, shadow, shadowIntensity );',
  'vec2 e_ = abs( shadowCoord.xy * 2.0 - 1.0 ); float fd_ = smoothstep( 0.78, 1.0, max( e_.x, e_.y ) ); return mix( 1.0, mix( shadow, 1.0, fd_ ), shadowIntensity );');

/* nobody is pushed into ground that stands over their knees: the step after would stand them on top of it. The Sky Leviathan's dive put
   one 18 cm into the foot of the last landing in the Wind gate, and they were on it, forty-six metres up (Session 3799) */
function kept(b, x, z) {
  const Z = Zones[b.zone], p = b.pos, lim = p.y + 0.6; if (!Z || !Z.land || landAt(Z, p.x, p.z, p.y) <= lim || landAt(Z, x, z, p.y) > lim) return;
  if (landAt(Z, p.x, z, p.y) <= lim) p.z = z; else if (landAt(Z, x, p.z, p.y) <= lim) p.x = x; else { p.x = x; p.z = z; }
}
function apart(a, b) {
  const ax = a.pos.x, az = a.pos.z, bx = b.pos.x, bz = b.pos.z; push(a, b);
  if (a.pos.x !== ax || a.pos.z !== az) kept(a, ax, az); if (b.pos.x !== bx || b.pos.z !== bz) kept(b, bx, bz);
}
function push(a, b) {
  if (a.shove) { a.shove(b); return; }   /* one many times a body's size keeps others out of itself, part by part (actors/colossus.js; Session 3593) */
  const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, min = (a.radius + b.radius) * 0.92, d2 = dx * dx + dz * dz;
  if (d2 >= min * min || Math.abs(a.pos.y - b.pos.y) > 1.6) return;
  /* two of them on a deck are eased apart, never thrown: one who climbs aboard may come down where another stands (world/boarding.js; Session 3938) */
  const d = Math.sqrt(d2), k = Math.min(min - d, a.deck && a.deck === b.deck && b !== G.player ? 5 * G.dt : 1e9), nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0, wb = a.mass / (a.mass + b.mass);
  a.pos.x -= nx * k * (1 - wb); a.pos.z -= nz * k * (1 - wb); b.pos.x += nx * k * wb; b.pos.z += nz * k * wb;
}

const canvas = document.getElementById('view'), ui = document.getElementById('ui');
window.G = G;

async function boot() {
  G.bootAt = performance.now();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.info.autoReset = false;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.25, 12000);
  Object.assign(G, { renderer, scene, camera, Land, U, Input, Zones, S, Save, Picture });
  await Loading.boot();   /* a page to read while all of this is made (ui/loading.js; Session 3961); `breath`, below, is a turn of the browser's own while it is up, and nothing where it is not */

  /* The land the start is made on: the vale, which the title looks out over, or the region a jump-in opens in. A link to the
     Deepwood used to make the whole vale first and put it away unseen, three seconds of the wait; it is made now when
     somebody goes there (`raiseVale`; Session 3669) */
  /* Ironhaven's files are waited for where the start may need them: a link of its own or one not known, the list of links, the
     readout, a save that wakes there. And in a browser a script drives, whose checks ask for anything at once; `&far=late`
     in the address leaves it to be tried there as it is played */
  let begun = null;
  /* What a start does without is waited for first by all of those, by any link and by the fighter of `?curve` (game/late.js; Session 3800) */
  const drove = navigator.webdriver && !/[?&]far=late/.test(location.search);
  if (asked !== null || Perf.wanted === 'run' || query.has('curve') || drove) { try { await comeLate().catch(() => comeLate()); } catch (e) { console.error('late', e); window.notArrived(); return; } }
  if (asked === '' || (asked && LATE.all.isFar(asked)) || Perf.wanted === 'run' || (asked === null && Save.register().some((q) => q.saves.some((e) => !isNear(e.zone)))) || drove) {
    /* and what needs none of them is begun while they are on the way, for the region the link's name says: its shaders, then its land (Session 3771) */
    const come = comeFar().catch(() => comeFar()), to = asked && !FAR.here ? asked.split('-')[0] : null;
    if (to === 'coast' || to === 'ironhaven') { G.sky = new Sky(scene); G.post = new Post(renderer); begun = { id: to, ground: prime(G, REGIONS[to], true) }; begun.aside = layLand(REGIONS[to], () => FAR.here); }
    try { await come; if (begun) await begun.aside; } catch (e) { console.error('far', e); window.notArrived(); return; }
  }
  const JUMPS = LATE.here ? LATE.all.JUMPS : {}, link = asked && JUMPS[asked] ? asked : Perf.wanted === 'run' ? Perf.spots[0].jump : null; if (link) bring(JUMPS[link].zone);
  const first = link ? regionOf(JUMPS[link].zone || 'vale') : 'vale';
  const aside = first === 'ironhaven' ? FAR.all.statueAside() : null;   /* its statue is carved on a thread of its own meanwhile (world/aldredstatue.js) */
  const laid = begun ? null : layLand(REGIONS[first]);   /* its land, on threads of its own as well (world/aside.js; Session 3774) */
  if (!begun) { G.sky = new Sky(scene); G.post = new Post(renderer); }
  const primeGround = begun && begun.id === first ? begun.ground : prime(G, REGIONS[first], !!link);   /* the card works on the shaders while the land is made here */
  await laid; G.landMs = Land.use(REGIONS[first]); primeGround();
  buildSharedTextures(); await Loading.breath();
  G.terrain = new Terrain(scene); await Loading.breath();
  G.grass = new Grass(scene, 1); await Loading.breath();
  G.water = new Water(scene, G.sky); await Loading.breath();
  G.flora = new Flora(scene, 1); await Loading.breath();
  /* (in steps: a game begun elsewhere has it made as its player walks to it, and nothing says it is there until it, the hall and the crypt all are; Session 3886) */
  const makeVale = function* (unseen) { const built = yield* valeSteps(scene, unseen); yield; const hall = yield* hallSteps(scene); yield; const crypt = buildCrypt(scene); yield; buildWays(crypt); for (const k of ['smokes', 'fires', 'lamps']) for (const f of built[k]) f.zone = 'vale'; G.built = G.builtOf.vale = built; G.hall = hall; G.crypt = crypt; };
  if (first === 'vale') { root('vale'); await Loading.run(makeVale()); }   /* its trees and rocks, solid, and what is built in it; another region's own is made when it is first loaded (world/regions.js, `raise`) */
  else { giveRests(); G.region = null; }   /* none is loaded yet: the jump-in loads its own, whose land is worked out already */
  Feet.init(scene, G); G.feet = Feet;   /* the soft dark under every foot (render/feet.js; Session 3654) */
  G.weather = new Weather(scene); G.weather.post = G.post;
  G.life = new Lives(scene, first);   /* every region's, by its own table (Session 3493) */
  G.fx = new FX(scene, ui);
  if (G.built) { G.fx.smokes = G.built.smokes; G.fx.fires = [...G.built.fires, ...G.hall.fires, ...G.crypt.fires]; G.fx.lamps = G.built.lamps; }
  else { let work = null; G.valeAhead = () => work || (work = raiseVale()); G.raiseVale = () => drain(G.valeAhead()); }   /* begun ahead or not, it is finished by whoever needs it now (world/regions.js, `raise`) */
  function* raiseVale() { yield* makeVale(true); yield; G.fx.smokes.push(...G.built.smokes); G.fx.fires.push(...G.built.fires, ...G.hall.fires, ...G.crypt.fires); G.fx.lamps.push(...G.built.lamps); yield* folkSteps(); yield; G.raiseVale = null; G.emit('built', 'vale', G.built); }

  Input.init(canvas);
  /* (G.mouseFree: something on screen is being clicked with the game going on under it; the look on the glass, game/opening.js) */
  canvas.addEventListener('click', () => { if (G.started && !G.paused && !G.talking && !G.cinematic && !G.mouseFree) Input.capture(); });
  G.cam = new Cam(camera);
  G.player = new Player(Land.PLACES.spawn.x, Land.PLACES.spawn.z);
  G.actors.push(G.player);
  if (G.built) spawnFolk(); wireAlly();
  wireCrown();   /* the Crown's posts and who stands in for their soldiers in a fight (actors/crown.js) */
  pieceSwitch(() => !!figureLevel());
  wirePeople();   /* the new figure's row of bodies, on its test link alone (Session 3536) */
  HUD.init(ui); G.hud = HUD; Level.init(ui);
  Play.init();
  /* New Game is the glass (his A, 16 Dec 2026): a name, a thing taken up and a want, then the crypt */
  if (LATE.here) LATE.all.wire(scene, ui); else G.on('late', (all) => all.wire(scene, ui));   /* (game/late.js) */
  /* another region has been loaded (world/regions.js): its life is made if it has none yet, and what its hares have cropped is written into its land again */
  G.on('region', (id) => G.life.use(id));
  // what is underfoot, for the sound of a step
  G.surfaceAt = (x, z) => {
    const R = G.rooms && G.rooms[G.zone]; if (R && R.step) return typeof R.step === 'function' ? R.step(x, z, G.player.pos.y) : R.step;   /* a room says what its floor is (world/ironhaven-rooms.js; Session 3569) */
    if (!isOpen(G.zone)) return 'step_stone';
    if (G.under) return 'step_stone';   /* under rock (world/under.js; Session 3404): the land's own masks are those of the turf overhead */
    const Z = Zones[G.zone];
    /* in a room, anything above its flags is timber: the inn's stair and its landing. The flags lie 0.42 m over the
       ground the house stands on, and the first tread 0.19 over them (Session 3237) */
    const h = G.zone === 'vale' ? roomAt(x, z) : null; if (h && h.kind !== 'oratory' && Z.groundAt(x, z, G.player.pos.y) > Land.heightAt(h.x, h.z) + 0.5) return 'step_wood';
    if (Z.groundAt(x, z, G.player.pos.y) > Land.heightAt(x, z) + 0.1) return 'step_stone';
    return Land.maskAt(x, z, 1) > 0.45 ? 'step_stone' : Land.maskAt(x, z, 0) > 0.3 ? 'step_dirt' : 'step_grass';
  };

  // how much is drawn: three levels, and under them a render scale that gives way when frames run long
  const full = G.grass.layers.map((l) => l.geometry.instanceCount), cap = Math.min(window.devicePixelRatio || 1, 1.5);
  let dyn = 1, slow = 0, quick = 0, hold = 0, lastUp = -99;
  const resize = () => { renderer.setSize(window.innerWidth, window.innerHeight, false); camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); G.post.resize(); };
  G.setQuality = (q) => {
    G.quality = q;
    renderer.setPixelRatio(q === 0 ? Math.min(cap, 0.85) : q === 1 ? Math.min(cap, 1) : cap);
    G.grass.layers.forEach((l, i) => { l.geometry.instanceCount = Math.round(full[i] * (q === 0 ? 0.3 : q === 1 ? 0.62 : 1)); });
    G.flora.hiR = q === 0 ? 70 : q === 1 ? 110 : 150; G.flora.lastX = 1e9;
    G.sky.sun.castShadow = true; G.sky.sun.shadow.radius = q === 0 ? 1.2 : 2.2;
    G.post.samples = q === 0 ? 0 : q === 1 ? 2 : 4; G.post.scale = dyn; resize();
  };
  G.on('settings', (s) => {
    Input.sens = s.sens || 1; Input.invertY = !!s.invertY;
    if (G.sound) G.sound.setVolume({ master: s.master, music: s.music, sfx: s.sfx, ambience: s.sfx });
    if (s.quality !== G.qSet) { G.qSet = s.quality; G.setQuality(s.quality); }
    G.settings = s;
  });
  addEventListener('resize', resize);
  // the readout (perf.js) measures at the full render scale: the easing below is held off, and the scale put back to 1
  G.holdScale = (on) => { G.scaleHeld = on; if (on) { dyn = 1; slow = 0; quick = 0; hold = 0; G.post.scale = 1; G.post.resize(); } };

  let Panels = null;
  try { Panels = (await import('./ui/panels.js')).Panels; Panels.init(ui); G.Panels = Panels; } catch (e) { console.error('panels', e); window.notArrived(); return; }   /* (it went on without them until Session 3669, into a new game with no page to leave it by) */
  if (G.qSet === undefined) G.setQuality(2);
  import('./core/audio.js').then((m) => {
    G.sound = m.Sound;
    const go = () => { m.Sound.init(); if (G.settings) m.Sound.setVolume({ master: G.settings.master, music: G.settings.music, sfx: G.settings.sfx, ambience: G.settings.sfx }); };
    addEventListener('pointerdown', go, { once: true }); addEventListener('keydown', go, { once: true });
  }).catch((e) => console.error('audio', e));

  // the title: the vale from the crypt hill, the door on the far wall
  const tp = new THREE.Vector3(36, (link ? 60 : Land.heightAt(36, 512)) + 16, 512), ta = new THREE.Vector3(52, 46, -430);
  G.cam.frame(tp, ta, 46, 0.01); G.cam.cutK = 1;
  fadeTo(0, 2.4);
  // the address may ask for one moment of the game, or for the list of them (game/jumps.js), or for the numbers (perf.js)
  if (aside) await aside;
  if (link) LATE.all.runJump(link);
  else if (Panels) Panels.open(asked === null ? 'title' : 'jumps', asked || undefined);
  else if (!continueGame()) startNew('Wanderer');
  if (new URLSearchParams(location.search).has('music')) import('./musicpage.js').then((m) => m.open());   /* index.html?music: every piece of music, to listen to (Session 3450) */

  const focus = new THREE.Vector3();
  let last = performance.now(), readied = null;   /* the zone whose shaders have been asked for (render/post.js, `ready`) */
  G.step = (real) => {
    G.frame++;
    Input.begin(G.t);
    let dt = real;
    if (G.hitstop > 0) { G.hitstop -= real; dt = real * 0.05; }
    const run = G.started && !G.paused, live = run || !G.started;
    if (!live) dt = 0;
    G.dt = dt; G.t += dt; U.uTime.value = G.t;
    const p = G.player;
    if (run) {
      if (LATE.here) LATE.all.Sail.update(dt);   /* a ship, and all who are aboard her carried with her, before any of them is stepped (game/sail.js; Session 3698: its test links alone) */
      if (LATE.here) LATE.all.Skin.ahead();   /* great creatures' bodies read for the blade (actors/drawnbody.js; Session 4082) */
      if (LATE.here) LATE.all.Titan.update(dt);   /* a giant one stands on, and whoever is on him carried with him (actors/titan.js; Session 3981: its test links alone) */
      if (LATE.here) LATE.all.Ride.update(dt);   /* the ridden horse, and you on it, before the bodies are stepped (game/ride.js; Session 3517) */
      if (!G.schools) for (const a of G.actors) a.update(dt); else G.schools.step(dt);   /* (a body that is chilled, frozen or thrown is stepped by what holds it: game/schools.js) */
      for (const a of G.actors) if (a.act && a.hitting()) sweep(a, a.act);
      // the living do not share ground: foes shoulder each other and you apart (a roll slips through)
      const F = G.foes;
      for (let i = 0; i < F.length; i++) {
        const a = F[i]; if (a.dead || a.zone !== G.zone || a.adrift /* (in the water, on a ship's side or holding on to you: world/fogclimb.js; Session 3904) */) continue;
        for (let j = i + 1; j < F.length; j++) { const b = F[j]; if (!b.dead && !b.adrift && b.zone === a.zone) apart(a, b); }
        if (!p.dead && p.mode !== 'roll' && !p.down && !p.water /* (gone to water: game/mixfour.js; Session 3850) */) apart(a, p); /* nor one an enemy has hold of (actors/taken.js) */
      }
      /* and one who fights beside you shoulders them, and you, as they do each other */
      const al = G.ally;
      if (al && !al.dead && al.zone === G.zone) { for (const b of F) if (!b.dead && !b.adrift && b.zone === al.zone) apart(al, b); if (!p.dead && p.mode !== 'roll' && !p.water) al.shoulder(p, dt, apart); /* he is the one who gives way (Session 3769) */ }
    } else if (!G.started && G.cam.cut) { G.cam.cut.pos.x = tp.x + Math.sin(G.t * 0.04) * 14; G.cam.cut.pos.y = tp.y + Math.sin(G.t * 0.027) * 3; }
    if (run && LATE.here) LATE.all.Titan.outside(p);   /* and nobody is within the giant when they are drawn (actors/titan.js; Session 4074) */
    G.cam.update(real, p); if (LATE.here) LATE.all.Titan.eyed(p, camera);
    Play.update(run ? dt : 0, real);
    if (LATE.here) LATE.all.Sealing.update(run ? dt : 0);   /* the seal at the end of a great gate: after the hall's own waking, before the sky's light and the wind (game/sealmoment.js; Session 3913) */
    if (G.opening) G.opening.update(run ? dt : 0, real);
    if (G.feast) G.feast.update(run ? dt : 0, real);   /* a draft's jump-in (game/feast.js) */
    if (G.started) focus.copy(p.pos); else focus.copy(camera.position).addScaledVector(camera.getWorldDirection(new THREE.Vector3()), 40);
    U.uPlayer.value.copy(p.pos);
    G.sky.update(run ? dt : 0, focus);
    G.weather.update(dt, camera, G.sky, S.w.day || 1, G.sky.hour, isOpen(G.zone) && !G.sky.interior && !G.opening, false /* a roof stops the rain by where each drop is, not where the eye is (world/shelter.js; Session 3519) */);
    Shelter.update(camera); if (LATE.here && LATE.all.Sail.cross) G.crossing.light(dt);   /* the mist off a coast, and one country's light giving way to another's (game/crossing.js; Session 3789: its test links alone) */
    if (LATE.here) LATE.all.Burned.update(run ? dt : 0, camera);   /* after the sky and the weather, whose light it browns (world/burned.js; Session 3687) */
    if (G.act) G.act.sky();   /* the great gate stirring dims the day (world/act-stir.js; Session 3799) */
    Gloom.update(); CaveDark.update();   /* under rock the day does not reach (render/gloom.js, Session 3443) */
    if (isOpen(G.zone) && G.zone !== 'sea') { G.terrain.update(camera); G.grass.update(camera); G.flora.update(camera); }
    G.life.update(dt, camera, G.started ? p : null, G.zone, isOpen(G.zone) && !G.opening, G.sky.night || 0, G.fx);
    tickDoors(dt, p); if (G.zone === 'vale') G.builtOf.vale.boats.update(LATE.here && LATE.all.Sail.on ? 0 /* at anchor, out of the ship's way */ : G.sky.hour, G.t);   /* the boats on the bay, by the hour (world/hamlet.js) */
    if (G.zone === 'vale') G.builtOf.vale.redmouth.update(run ? dt : 0, G.sky.hour, G.t, p, run);   /* Redmouth: its lift's basket, its people and which of its two states it is in (world/redmouth.js) */
    People.update(dt, camera);   /* who wears the new body, near and far; nothing while its switch is off (actors/people.js; Session 3610) */
    if (run) Duels.update(dt, spawnFoes);   /* the Duelists, when the day turns (actors/duelist.js; Session 3423) */
    if (run) Haunt.update(G.sky.hour, spawnFoes);   /* the shrine's Wraiths, by the hour (world/shrine.js) */
    if (G.zone === 'deepwood') Garrison.update(run ? dt : 0, G.sky.hour, p);
    Patrol.update(run ? dt : 0, G.sky.hour, p);   /* the two who walk the loaded region's road, by the day and the hour (world/patrol.js) */
    if (run) Crown.update(dt);   /* the watch of each post, and its soldiers into a fight and out of it (actors/crown.js) */   /* Thorngate's four at their posts, by the hour (world/thorngate.js) */
    if (run && LATE.here) LATE.all.Roadside.update(dt);   /* the small things on the long roads (world/roadside.js; Session 3870) */
    if (run && LATE.here) LATE.all.Blown.update(dt);   /* leaves, rags and the gates' own writing on a great wind (fx/blown.js; Session 3968) */
    if (run && LATE.here) LATE.all.Struck.update(dt);   /* a beast cut deep goes on bleeding for a moment (fx/struck.js; Session 3928) */
    if (run && LATE.here) LATE.all.Treasures.update(dt);   /* what the eight treasures do (game/treasures.js; Session 3859) */
    if (LATE.here) LATE.all.ColdLand.update(run ? dt : 0);   /* the cold, on its test links (game/coldland.js; Session 3988) */
    if (run && LATE.here) LATE.all.Ride.after(dt);   /* people out of a ridden horse's way, after all of them have moved (game/makeway.js; Session 3661) */
    if (G.zone === 'deepwood') FallsHint.update(dt, G.t, G.sky.hour, G.sky.night || 0, G.weather ? G.weather.now.rain : 0);   /* what gives the cave behind the fall away (world/fallshint.js) */
    if (run) Venom.update(dt);   /* poison in the blood (game/venom.js; Session 3449) */
    if (run) HotGround.update(dt);   /* glowing metal underfoot (world/hotground.js; Session 3685) */
    Horses.update(run ? dt : 0, run ? p : null, camera);   /* the horses, where they are kept (actors/horse.js; Session 3485) */
    Circle.update(dt, G.t, run ? p : null, G.sky.night || 0);   /* the Standing Stones: the middle stone's gift, the night's cold light and quiet, the day's shafts (world/circle.js; Session 3483) */
    Nests.update(dt, run ? p : null);   /* the nests' strands, which hold the feet (world/nests.js; Session 3449) */
    if (run) Wild.update(dt, G.sky.hour, spawnFoes, targetOf);   /* the bears on their rounds and the stalker by night (world/wild.js) */
    if (run) Bands.update(dt, p);   /* a band roused comes as one, and stands down when its mark is gone (actors/band.js; Session 3510) */
    if (run) BarrowNight.update(G.sky.hour, spawnFoes);   /* the barrow's Wraiths, by the hour (world/barrow.js) */
    if (run) Keep.update(G.sky.hour, spawnFoes);   /* the chapel's two companies, by the hour, and the fall of the one that holds the dead up (world/chapelkeep.js; Session 3590) */
    if (run) Audience.update(G.sky.hour, spawnFoes);   /* the old theatre's audience, by the hour (world/towerstage.js; Session 3666) */
    if (run && FAR.here) FAR.all.Vigil.update(G.sky.hour, spawnFoes);   /* the dead about the Crypt of Embers, by the hour (world/ironhaven-heath.js; Session 3571) */
    if (G.zone === 'vale') G.builtOf.vale.stones.update(G.t, run ? p : null, G.fx);   /* the sinking stones, by the clock (world/stones.js) */
    if (G.zone === 'vale') G.builtOf.vale.oldroad.update(G.t, run ? dt : 0, p, run, G.fx, G.sky.hour);   /* the old road's slabs and the two who watch it (world/oldroad.js) */
    G.fx.update(dt, camera, p); Lifts.update(dt, camera, G.fx);
    if (G.IronAlive) G.IronAlive.update(run ? dt : 0);   /* Ironhaven: its hammer, cranes, ore tub, boats, clock and bells (world/ironhaven-alive.js; Session 3568) */
    if (G.Coast) G.Coast.update(run ? dt : 0);   /* the Gilded Coast's pieces, each its own `tick` (world/coast-parts.js; Session 3697) */
    if (G.Mark) G.Mark.update(run ? dt : 0);   /* and the Mark’s (world/mark-parts.js; Session 4008) */
    GateWind.update(dt, camera, G.fx);   /* the Old Gate's wind: its gust, its dust and its tune (world/gatewind.js; Session 3490) */
    People.faces(dt);   /* the new bodies' eyes and what each looks at, after every animation has run (actors/gaze.js; Session 3617) */
    if (G.diving) G.diving.frame(run ? dt : 0, real);   /* under the water: how it looks and is heard, on its test links (game/diving.js; Session 3614) */
    if (FAR.here) FAR.all.RoomWorks.update(run ? dt : 0);   /* hammers and bellows within doors (world/ironhaven-rooms-heard.js; Session 3621) */
    if (run && LATE.here) LATE.all.GiantMusic.update();   /* the giant's music by the parts of his fight, and out of the way of his hands (game/giantmusic.js; Session 4050) */
    if (LATE.here) LATE.all.Throats.update(real);   /* the recorded voices of who is near, fetched before they are wanted (core/voicelist.js; Session 3935) */
    Voices.update(real);   /* the voices of a room and a street (game/voices.js; Session 3621) */
    if (G.sound) { G.sound.listener(camera.position.x, camera.position.y, camera.position.z, G.cam.yaw); G.sound.update(real); }
    HUD.update(real);
    if (Panels) Panels.update(real);
    Level.update(real);   /* the level's leaf, which lies over a game that goes on (ui/levelup.js) */
    renderer.info.reset();
    if (!G.noDraw) { if (G.zone !== readied) { readied = G.zone; G.post.ready(scene, camera); firstInSpareTime(G.post.later(scene, camera)); } G.post.render(scene, camera); }
    Picture.frame();   /* while the last pass still holds the frame (game/picture.js; Session 3598) */
    Input.end();
  };
  /* what any game needs, and then Ironhaven's and the Coast's. (If it fails now, whoever needs it asks again.) The next region's land is worked
     out in the time a frame leaves over, and not before then: the Deepwood's great trees keep off the jump-ins' stands (world/greatwood.js) */
  const restAhead = () => comeLate().then(() => { landAhead(regionOf(Save.zone())); farAhead(); }, (e) => console.warn('late', e));
  const loop = (now) => {
    requestAnimationFrame(loop);   /* asked for first: a frame that throws is one frame lost and said, and not the end of the game (Session 3895) */
    /* never less than nothing (Session 3393): the first frame's time can be from before `last` was read, by as long as the
       game took to build, and a step of minus three seconds ran the clock back and left the wind's run at nine times full */
    const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05), raw = now - last; last = now;
    G.ms = G.ms ? G.ms * 0.95 + raw * 0.05 : raw;
    if (!G.manual && !Loading.held) {   /* (nothing goes on under a page that is being read: ui/loading.js) */
      G.step(dt);
      // the render scale: down when frames run long for a while, back up when there has been room for longer
      if (document.hasFocus() && raw < 200 && !G.scaleHeld) {
        hold -= dt; slow = raw > 21.5 ? slow + dt : Math.max(0, slow - dt * 2); quick = raw < 17.4 ? quick + dt : 0;
        if (slow > 2.5 && dyn > 0.6) { if (G.t - lastUp < 20) hold = 300; dyn = Math.max(0.6, dyn - 0.12); slow = 0; quick = 0; G.post.scale = dyn; G.post.resize(); }
        else if (quick > 8 && dyn < 1 && hold <= 0) { dyn = Math.min(1, dyn + 0.12); quick = 0; lastUp = G.t; G.post.scale = dyn; G.post.resize(); }
      }
    }
  };
  G.builtAt = performance.now();
  requestAnimationFrame((now) => { setTimeout(restAhead, 60); loop(now); Loading.booted(); });   /* the first frame is out: now the rest (game/late.js, world/far.js) */
  Perf.init();
}
boot().catch((e) => { console.error(e); document.body.insertAdjacentHTML('beforeend', `<pre style="position:fixed;inset:20px;color:#f88;white-space:pre-wrap;z-index:999">${e.stack}</pre>`); });
