
// ══════════════════════════════════════════════════════════════
// FOREST ZONE
// ══════════════════════════════════════════════════════════════
// (v61: forestScene/FOREST_SOL/FOREST_NPCS/FOREST_SIZE and all Hearthwick/
// Bealach-South globals are declared in the zone-globals block above
// ASHENMOOR_CONFIG. This section keeps only the build function.)

// Wolf/spider/troll enemy builders for overworld combat
// Monster Overhaul Session 1: each enemy gains `def` (flat damage reduction) and `resist` (per-school multiplier map).
// Resist keys match SPELLS[i].school (tine/uisce/gaoth/cloch/scath/solas). Missing keys default to 1.0 (neutral).
// v80 S477 — co-op rules (Michael's A on #119): a foe with an id (its place and index, never a position) carries its own
// stream, e.rng = seededRng('foe', id), and every roll that decides its fight (its blows, its arrows' sting and timing, its
// flank, your swing's spread on it) draws from foeRand(e), so two machines that agree on the id roll the same fight.
// A foe with no id yet (camps, raids, quest spawns) rolls Math.random, as before.
function keyFoe(e,id){if(e){e.id=String(id);e.rng=seededRng('foe',e.id);if(e.limbs&&e.limbs.person&&typeof hbFoeKeyed==='function')hbFoeKeyed(e.limbs.person,e);}return e;} /* S1224 (F4) — a human foe's body rolled from its id when it is named */
// S543 — a legacy zone's foe: the zone, the group's index in its config's enemies (not in a filtered list), and its count
function legacyFoeId(zone,groups,group,i){const k=(groups||[]).indexOf(group);return `${zone||'zone'}:foe:${k<0?0:k}:${i}`;}
function foeRand(e){return e&&e.rng?e.rng():Math.random();}
// ── BOSSES (module-top) ────────────────────────────────────────────
// v61c2 (Faolchú): boss enemies are scripted spawns, not procedural pool
// roster entries. They mount onto ZE alongside regular zone enemies, share
// the same tick path (with isBoss-gated branches in tickZoneEnemies for
// longer telegraph + bigger bite range + phase machine), and die through
// killZoneEnemy with a defeat_boss event hook for quest progression.
//
// This block is at module-top scope (not inside the dungeon-build IIFE) so
// the burn trigger in goToZone and the overworld-entry resync code can
// reference it. The dungeon-scope EM registry is unchanged.
//
// TUNING LEVERS — adjust on playtest, no other code changes needed:
//   - hp: total fight length. v61c5 = 2000. Was 1000 in v61c3 (still ended
//     too fast against a tooled-up player); 500 in v61c2. Each phase is
//     hp/3 of work — Phase 1 from 100% to 66% (~660 HP), Phase 2 to 33%
//     (~660 HP plus the lesser-add HP since they aggro alongside),
//     Phase 3 final third (~660 HP plus the second lesser-add).
//   - spd: 4.0 = slightly faster than player walk (3.83), slower than
//     sprint (4.69). Player can disengage with sprint+stamina, can't kite
//     while walking.
//   - dmg: 32 lands above Cave Troll (~22 at level 5) and above Golem
//     (~26). Faolchú hits hard. Block timing matters.
//   - resist.solas 0.4: explicit weakness. Light spells (Leigheas / Solas-
//     Gheal at Mastery) do 60% bonus damage. Encourages spell-tier combat.
//   - resist.tine 0.7: secondary weakness. Caor Mastery (Living Ember)
//     applies on the homing fireball — meaningful for Caor-touched players.
//   - resist.blunt 1.5: signature mechanic. Hammer/mace builds chip rather
//     than carve — but they still WIN, just slower. Slash/pierce builds
//     have an easier melee path. Reads as "wolf flesh deflects impact".
//   - biteRange 2.8: the mesh's snout extends ~1.8u forward of body center,
//     so 2.8u covers the visual reach AND a small overshoot. Below this and
//     the boss "passes through" the player on chase — telegraph never fires.
const BOSSES={
  Faolchu: {
    col:0x6a4838, hp:2000, spd:4.0, scale:1.85,
    dmg:32, atk:1.4, xpVal:1500,
    eyeCol:0xff2200, light:0xff3a14,
    def:3,
    resist:{ solas:0.4, tine:0.7, scath:1.2, cloch:0.9,
             slash:0.95, pierce:0.95, blunt:1.5 },
    isBoss:true,
    bossId:'faolchu',
    displayName:'Faolchú',
    // Phase HP fractions (descending). Phase 1 is implicit (1.0 = full hp).
    // Phase 2/3 wired in Session B; Session A logs the transition only.
    phases:[
      { id:1, threshold:1.00, telegraphMult:1.0, embers:false },
      { id:2, threshold:0.60, telegraphMult:0.90, embers:false }, /* S2865 — 60 / 30 and ×0.9 a phase (BOSS_PHASES, 74-strikes.js) */
      { id:3, threshold:0.30, telegraphMult:0.81, embers:true  },
    ],
    biteRange:2.8, telegraphBase:0.55,
  },
};

// v61c2 — Faolchú mesh build. Module-top so spawnFaolchu can call it from
// the burn trigger / overworld resync (which run outside any dungeon scope).
// v61c3 — Major mesh rework. Adds face detail (separate eyes, ears, lower
// jaw, teeth) and two back-emerging arm-like appendages matching the
// concept art. Body color brightened slightly so the boss reads against
// grey-ash backdrop. Sigil pulse covers more of the silhouette so the
// "this thing is alive and wrong" reads even at distance.
//
// Returns {g, hpFg, hpBg, limbs} — same shape as buildEnemy / buildZoneEnemy.
// hpFg is updated each tick for the HUD healthbar's data source even though
// the world-space bar itself is hidden (HUD takes over for bosses).
function buildFaolchuMesh(d){
  // S211 — the Faolchú on the shape kit (Michael's answer on Session 201: "great as is"): the Dire Wolf's skinned body
  // hunched, two pairs of clawed arms from a red seam down its spine, orange sigil-script along its flanks. About the old
  // box's height (its ears topped out at .92 of its scale), a little shorter from nose to tail; bite range and hits are unchanged.
  // The glowing parts share one unlit material (limbs.sigilTrace, which the phases recolour) and are listed in
  // limbs.sigilMeshes (the death burst reads their positions); the arms and claws are ordinary meshes on the wolf's bones.
  const sc = d.scale;
  const g = new THREE.Group();
  const limbs = {};
  const sigilMat = new THREE.MeshBasicMaterial({color:0xff1a0a});
  const runeMat = new THREE.MeshBasicMaterial({color:0xff7a30});
  const armMat = new THREE.MeshStandardMaterial({color:0x3a322c,roughness:.9});
  const clawMat = new THREE.MeshStandardMaterial({color:0xd8d0c0,roughness:.6});
  const w = buildWolf('Dire Wolf', sc*1.45);
  g.add(w.root);
  w.hunch=[-.18,.35,.15]; // the spine arched, the neck and head carried low (wgApply adds it to every pose)
  limbs.torso = w.mesh; limbs.wolf = w;
  const B = w.B, sigilMeshes = [];
  const add = (bone, geo, mat, p, r) => { const m = new THREE.Mesh(geo, mat); m.position.set(p[0], p[1], p[2]); if (r) m.rotation.set(r[0], r[1], r[2]); bone.add(m); if (mat === sigilMat || mat === runeMat) sigilMeshes.push(m); return m; };
  add(B.spine, new THREE.BoxGeometry(.018, .015, .42), sigilMat, [0, .085, .02], [.05, 0, 0]);
  add(B.hips, new THREE.BoxGeometry(.018, .015, .26), sigilMat, [0, .095, -.05]);
  add(B.head, new THREE.BoxGeometry(.05, .008, .008), sigilMat, [0, .07, .02]);
  [-1, 1].forEach(sd => [[.16, .3], [-.02, -.1]].forEach(([z, a], k) => { const sh = new THREE.Group(); sh.position.set(sd * .04, .11, z); sh.rotation.set(a, 0, sd * 1.1); B.spine.add(sh);
    add(sh, SK.limb(.2, .026, .02), armMat, [0, 0, 0]); const el = new THREE.Group(); el.position.set(0, -.2, 0); el.rotation.set(.9, 0, -sd * .6); sh.add(el); add(el, SK.limb(.18, .02, .014), armMat, [0, 0, 0]);
    for (let f = -1; f <= 1; f++) add(el, SK.cone(.008, .05, 4), clawMat, [f * .012, -.2, .01], [Math.PI, 0, 0]);
    add(sh, SK.ball(.03, 6, 5), sigilMat, [0, 0, 0]); if (k === 0) limbs['backArm' + (sd < 0 ? 'L' : 'R')] = sh; }));
  for (const sd of [1, -1]) for (let k = 0; k < 7; k++) { const gl = k % 3 === 0 ? SK.torus(.018, .004, 4, 8, Math.PI * (1 + (k % 2) * .5)) : new THREE.BoxGeometry(.006, .03 + (k % 2) * .02, .006);
    add(B.spine, gl, runeMat, [sd * .115, .02 + (k % 3) * .025, -.12 + k * .06], [0, sd * Math.PI / 2, k * .7]); }
  const eyeGl=new THREE.PointLight(d.eyeCol,1.6,3.5);
  eyeGl.position.set(0, .70*sc, 1.05*sc);
  g.add(eyeGl);
  limbs.sigilTrace = sigilMat;
  w.hcKind = 'Faolchú'; w.sigil = sigilMat; // S1342 — on the new look the creature kit's Faolchú dresses it (hcOk, hcPose)
  limbs.sigilMeshes = sigilMeshes;
  const auraGl=new THREE.PointLight(d.light, 2.2, 9);
  auraGl.position.set(0, .6*sc, 0);
  g.add(auraGl);
  // HP bar — hidden in-world for bosses (HUD takes over) but kept on the
  // mesh for tick-update parity with regular zone enemies. Bar Y is higher
  // for the wolf scale — body tops out around 1.0*sc, ears reach 0.92*sc.
  const barY = 1.35*sc;
  const hpBg=new THREE.Mesh(new THREE.PlaneGeometry(.6,.07),new THREE.MeshBasicMaterial({color:0x440000,side:THREE.DoubleSide}));
  hpBg.position.set(0,barY,.01); hpBg.visible=false; g.add(hpBg);
  const hpFg=new THREE.Mesh(new THREE.PlaneGeometry(.6,.07),new THREE.MeshBasicMaterial({color:0x22dd22,side:THREE.DoubleSide}));
  hpFg.position.set(0,barY,.02); hpFg.visible=false; g.add(hpFg);
  limbs.hpBg = hpBg;
  return {g, hpFg, hpBg, limbs};
}

// v61c2 — spawnFaolchu: place the boss in burned Ashenmoor's village square.
// Idempotent: if the boss is already alive in ZE, returns it; if defeated,
// returns null. Called from:
//   - the burn trigger (immediate spawn after ashenmoorBurned flips true)
//   - overworld zone-entry resync (handles the case where the player saved
//     mid-fight, reloaded, and ZE was rebuilt; the boss should respawn
//     from full HP since ZE state isn't serialized)
//
// Position: village square area, ~(32, 32) — north of Bram's body at the
// forge (25.5, 21.5), roughly at the notice board (30.7, 30). The player
// enters the burned village from the south at (28, 78) facing north and
// walks past Bram's body before encountering the boss in the square.
// S270 — Bram's body, lifted out of buildAshenmoorBurned so the world's Ashenmoor lays the same one at its forge.
// `zone` is the corpse's zone for the interact check ('overworld' in the legacy zone, 'world' in the open world).
function buildBramBody(sc,bramX,bramY,bramZ,zone){
    // Body — prone: flattened torso + head + one visible arm + boots
    const bodyMat = new THREE.MeshLambertMaterial({color:0x3a2820}); // dark tunic
    const skinMat = new THREE.MeshLambertMaterial({color:0x7a5a42});
    const bootMat = new THREE.MeshLambertMaterial({color:0x221812});
    const bram = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.45,0.22,0.95),bodyMat);
    torso.position.set(0, 0.11, 0);
    bram.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16,10,8),skinMat);
    head.position.set(0, 0.14, -0.55); // head facing north (Bram fell looking toward the village)
    bram.add(head);
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.12,0.12,0.55),bodyMat);
    armR.position.set(0.26, 0.08, 0.12);
    armR.rotation.y = -0.3; // splayed slightly
    bram.add(armR);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.12,0.12,0.55),bodyMat);
    armL.position.set(-0.24, 0.08, -0.05);
    armL.rotation.y = 0.15;
    bram.add(armL);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.14,0.14,0.7),bodyMat);
    legR.position.set(0.11, 0.08, 0.6);
    bram.add(legR);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14,0.14,0.7),bodyMat);
    legL.position.set(-0.11, 0.08, 0.65);
    bram.add(legL);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16,0.12,0.2),bootMat);
    boot.position.set(0.11, 0.06, 0.95);
    bram.add(boot);

    // Goblin axe stuck in the ground at his right hand — iconography for "weapon
    // in hand" even though he's fallen. Slight tilt as if dropped.
    const axeHandleMat=new THREE.MeshLambertMaterial({color:0x3a2818});
    const axeHeadMat=new THREE.MeshLambertMaterial({color:0x504840});
    const axeGroup=new THREE.Group();
    const axeHandle=new THREE.Mesh(new THREE.CylinderGeometry(0.028,0.028,0.7,6),axeHandleMat);
    axeHandle.rotation.z = 0.35;
    axeGroup.add(axeHandle);
    const axeHead=new THREE.Mesh(new THREE.BoxGeometry(0.28,0.18,0.06),axeHeadMat);
    axeHead.position.set(0.15,0.28,0);
    axeHead.rotation.z = 0.35;
    axeGroup.add(axeHead);
    axeGroup.position.set(0.45, 0.0, 0.15);
    bram.add(axeGroup);

    bram.position.set(bramX, bramY, bramZ);
    bram.rotation.y = 0.2; // slightly skewed
    sc.add(bram);

    // Subtle glow so the body is visible from a few meters out — dim, warm,
    // not a shiny-loot-drop vibe. Just enough that the player notices from the
    // gate path.
    const bramGl = new THREE.PointLight(0xaa7733, 0.6, 4);
    bramGl.position.set(bramX, bramY+0.4, bramZ);
    sc.add(bramGl);

    // Register in ZONE_CORPSES so the standard E-to-interact pipeline kicks in.
    // items = [hammer]; looted = false; custom flag bramBody = true so the
    // interaction layer can show flavor text on first read (one-shot via
    // worldState.bramBodyRead) before opening the loot panel.
    //
    // v61ad: hammer-respawn guard. ZONE_CORPSES isn't serialized across saves,
    // so on a reload into the already-burned state the builder would otherwise
    // drop a fresh hammer at Bram's body on every load. Before seeding the
    // items array, check if the player already carries (equipped or bagged)
    // The Forge-Man's Hammer — if so, the body is just a body, no loot.
    const _hasHammer = (EQ.weapon && EQ.weapon.name==="The Forge-Man's Hammer")
                    || BAG.some(b=>b && b.name==="The Forge-Man's Hammer");
    const _bramItems = _hasHammer ? [] : [{
        name:"The Forge-Man's Hammer",
        ico:'🔨',
        type:'equip',
        slot:'weapon',
        unique:true,
        weaponShape:'mace',
        weaponType:'Mace',
        wType:'blunt',
        tier:3,
        material:'Iron',
        matCol:0x6a6862,
        atk:[11,17],
        weight:5,
        buyPrice:0, sellMult:0,
        reqAttr:'might', reqVal:8,
        mightBonus:2,
        desc:"The last hammer Bram forged. Heavier than a warhammer should be and better-balanced than it has any right to be. The grip still smells of his forge.",
      }];
    ZONE_CORPSES.push({
      x:bramX, z:bramZ, y:bramY,
      name:'Bram', displayName:'Bram',
      items:_bramItems,
      gl:bramGl, spark:null, age:0, scene:sc, zone, looted:_hasHammer,
      bramBody:true, // marker — interaction layer shows flavor text on first read
      corpseId:'bram', // v61al: marker-iterator lookup key (Q7 obj 1 read_corpse)
      // v61ae: axe mesh reference so takeLootItem can remove it when the hammer
      // is taken. parent is `bram`, not the top-level scene.
      bramAxe:axeGroup, bramGroup:bram,
    });
    // v61ae: if the player already has the hammer on reload, the axe should
    // ALSO be absent — otherwise the scene re-renders an axe that was already
    // "taken" on a previous session. Matches the items:[] guard above.
    if(_hasHammer){
      bram.remove(axeGroup);
    }
}

// S270 — the Faolchú built at a point in a scene, for the legacy zone and for the world's Ashenmoor alike.
function faolchuAt(sc, sx, sz, ey){
  const d = BOSSES.Faolchu;
  const {g, hpFg, hpBg, limbs} = buildFaolchuMesh(d);
  g.position.set(sx, ey, sz);
  sc.add(g);
  // Aura point light — separate light for ground-glow (mesh has its own
  // body-aura light internally; this one sits at ground level for the
  // village-floor red wash).
  const el = new THREE.PointLight(d.light, 0.9, 6);
  el.position.set(sx, ey+0.6, sz);
  sc.add(el);
  // Construct the ZE entry. Mirrors buildZoneEnemy's enemy shape so
  // tickZoneEnemies / killZoneEnemy / attackZoneEnemies all work without
  // a separate boss tick path. Boss-specific fields (isBoss, phase, etc)
  // are read on top of the standard fields in the few branches that care.
  const e = {
    x:sx, z:sz, hp:d.hp, maxHp:d.hp,
    homeX:sx, homeZ:sz,
    name:d.displayName, displayName:d.displayName,
    mesh:g, hpFg, hpBg, limbs, el,
    size:d.scale, spd:d.spd, dmg:d.dmg, atk:d.atk, atkSpd:d.atk, atkCd:0,
    xpVal:d.xpVal,
    dead:false, alert:false, locked:false,
    walkT:Math.random()*Math.PI*2,
    ph:Math.random()*Math.PI*2, path:[], pathT:0,
    ranged:false, telegraphT:0, telegraphMax:0,
    def:d.def||0, resist:d.resist||{},
    variant:'boss', xpMult:1,
    baseType:'Faolchu',
    _origCol:d.col,
    // Boss-specific
    isBoss:true,
    bossId:d.bossId,
    bossDef:d,
    phaseId:1, // current phase, advances on threshold cross
    sigilPulseT:Math.random()*Math.PI*2, // independent pulse phase for sigil glow
    // v61c4 — Caor fireball cooldown. Boss spits a tine projectile every
    // ~10s when alert + line-of-sight. Initial cooldown is 5s so the boss
    // doesn't fire immediately on engage (gives the player a chance to
    // close to melee first). Telegraph builds through caorChargeT.
    caorCd: 5.0,
    caorChargeT: 0, // counts up during wind-up; fires when reaches caorChargeMax
    caorChargeMax: 0,
  };
  // v61gj — Posture init for the boss. bossId 'faolchu' resolves to 2.5× family
  // mult against the boss's 2000 maxHp → 2500 posture. So 100 posture damage from
  // a power swing = 25 power hits to break, or proportionally more normal swings.
  // Posture-break gives a 1.5s stagger window — meaningful, but not trivial to repeat.
  if(limbs.wolf)limbs.wolf.e=e; // S211 — the wolf body strides by the boss's own position
  initPosture(e);
  return e;
}

function spawnFaolchu(){
  if(worldState.faolchuDefeated) return null;
  if(activeZoneId !== 'overworld') return null;
  if(!worldState.ashenmoorBurned) return null;
  // Idempotency: if a Faolchú is already in ZE (alive or dead), don't
  // double-spawn. The 'dead' branch shouldn't happen since faolchuDefeated
  // would be true in that case, but defensive.
  if(ZE && ZE.find(e=>e && e.isBoss && e.bossId==='faolchu')) return null;
  // Spawn position — village square, north of Bram's forge. Slight
  // randomization within ~0.5u so the boss isn't on the exact same patrol
  // tile every reload (visual variety only; doesn't affect fight).
  const fr = seededRng('faolchu','spawn');
  const sx = 32 + (fr()-0.5)*0.6;
  const sz = 32 + (fr()-0.5)*0.6;
  const ey = (typeof activeTerrainH==='function') ? activeTerrainH(sx,sz) : 0;
  // Add to the active overworld scene. After the burn fires,
  // ZONE_BUILDERS.overworld.sceneGet returns owBurnedScene; before, owScene.
  const sc = (typeof owBurnedScene!=='undefined' && owBurnedScene)
             ? owBurnedScene
             : owSceneNow();
  const e = keyFoe(faolchuAt(sc, sx, sz, ey), 'ashenmoor:faolchu');
  ZE.push(e);
  // Also push into ZONES.overworld.enemies so a zone re-entry that re-reads
  // the array doesn't lose the reference. ZE is a reference to that array
  // (set in goToZone), so this is the same array — but defensive in case
  // anything else clobbers ZE.
  if(typeof ZONES!=='undefined' && ZONES.overworld && ZONES.overworld.enemies && ZONES.overworld.enemies !== ZE){
    ZONES.overworld.enemies.push(e);
  }
  if(typeof addLog==='function') addLog('🐺','Something is moving in the ruins.');
  return e;
}

// v61c2 — despawnFaolchu: removes the boss from ZE + scene. Currently used
// only by the debug helper for resetting a fight. Normal flow is
// killZoneEnemy → corpse stays in ZE for loot, faolchuDefeated flag flips.
function despawnFaolchu(){
  if(typeof ZE==='undefined') return;
  for(let i=ZE.length-1; i>=0; i--){
    const e = ZE[i];
    if(!e || !e.isBoss || e.bossId!=='faolchu') continue;
    if(e.mesh && e.mesh.parent) e.mesh.parent.remove(e.mesh);
    if(e.el && e.el.parent) e.el.parent.remove(e.el);
    ZE.splice(i,1);
  }
  if(typeof ZONES!=='undefined' && ZONES.overworld && ZONES.overworld.enemies){
    const arr = ZONES.overworld.enemies;
    for(let i=arr.length-1; i>=0; i--){
      const e = arr[i];
      if(e && e.isBoss && e.bossId==='faolchu') arr.splice(i,1);
    }
  }
}

// v61c4 — spawnLesserFaolchu: spawns a smaller Faolchú add at the boss's
// current position (offset randomly so they don't stack). Called from the
// phase 2 / phase 3 entry hooks. Adds use the same wolf mesh at scale 0.7
// (so they read as "kin of the boss" — same silhouette, smaller, dimmer
// sigils). They follow normal zone-enemy AI, no phase machine, no special
// attacks, no boss healthbar HUD. Tagged with isLesserFaolchu so they can
// be swept on boss defeat.
//
// Stat budget: ~1/8 the boss's HP, ~1/2 the boss's damage. At HP 125 they
// die in 2-3 hits from a level 6 player; their threat is positional —
// they break the line-of-sight tunneling on the boss and force the player
// to choose targets.
function spawnLesserFaolchu(parentBoss){
  if(activeZoneId !== 'overworld' && activeZoneId !== 'world') return null; // S271 — and in the world's burnt Ashenmoor
  if(typeof ZE === 'undefined') return null;
  if(parentBoss && parentBoss.dead) return null;
  // Pick a spawn offset around the boss — random angle, ~3u out so the
  // add doesn't materialize on top of the player or the boss.
  const baseX = parentBoss ? parentBoss.x : 32;
  const baseZ = parentBoss ? parentBoss.z : 32;
  const ang = foeRand(parentBoss) * Math.PI * 2;
  const dist = 2.5 + foeRand(parentBoss) * 1.0;
  const sx = baseX + Math.cos(ang) * dist;
  const sz = baseZ + Math.sin(ang) * dist;
  // Lesser stat block — quarter HP, half damage, slightly slower than boss.
  // v61c5 — HP 125 → 250 after playtest showed lessers dying in a single
  // weapon swing for a tooled-up player, which made the phase-add mechanic
  // feel cosmetic. 250 lands ~3-5 melee hits for a level 6+ player, so the
  // adds actually exert positional pressure during the fight.
  // v61c9 — Speed 3.4 → 5.0. Lessers now outrun BOTH the boss (4.0) and
  // the player sprint (4.69). Repositioned as the "harasser" role —
  // they catch up first, force the player to engage them while the boss
  // closes more slowly. Player can no longer kite them with sprint;
  // they have to be killed or actively dodged. Pairs with the 250 HP
  // (3-5 hits) so the fight stays winnable — they're glass-cannon
  // pressure pieces, not bullet sponges.
  const lesserDef = {
    col:0x5a3828, hp:250, spd:5.0, scale:1.10,
    dmg:14, atk:1.2, xpVal:120,
    eyeCol:0xff2200, light:0xff3a14,
    def:1,
    resist:{ solas:0.5, tine:0.8, blunt:1.25 },
  };
  const {g, hpFg, hpBg, limbs} = buildFaolchuMesh(lesserDef);
  // Dim the sigil glow on adds so they're visually subordinate to the boss
  if(limbs.sigilTrace && limbs.sigilTrace.color){
    limbs.sigilTrace.color.setRGB(0.65, 0.10, 0.05);
  }
  const ey = (typeof activeTerrainH==='function') ? activeTerrainH(sx,sz) : 0;
  g.position.set(sx, ey, sz);
  const sc = (parentBoss && parentBoss.mesh && parentBoss.mesh.parent) // S271 — the boss's own scene (the world's, in the world)
             || ((typeof owBurnedScene!=='undefined' && owBurnedScene)
             ? owBurnedScene
             : owSceneNow());
  sc.add(g);
  const el = new THREE.PointLight(lesserDef.light, 0.6, 4);
  el.position.set(sx, ey+0.5, sz);
  sc.add(el);
  // ZE entry — mirrors regular zone enemy shape. NOT marked isBoss; gets
  // standard tick path + standard HP bar (which the buildFaolchuMesh
  // hides via the isBoss check, but we override that for adds since
  // we DO want to see their HP). World-space HP bar shows.
  hpBg.visible = true;
  hpFg.visible = true;
  const e = {
    x:sx, z:sz, hp:lesserDef.hp, maxHp:lesserDef.hp,
    homeX:sx, homeZ:sz,
    name:'Lesser Faolchú', displayName:'Lesser Faolchú',
    mesh:g, hpFg, hpBg, limbs, el,
    size:lesserDef.scale, spd:lesserDef.spd, dmg:lesserDef.dmg, atk:lesserDef.atk, atkSpd:lesserDef.atk, atkCd:0.5,
    xpVal:lesserDef.xpVal,
    dead:false, alert:true, locked:false,
    walkT:Math.random()*Math.PI*2,
    ph:Math.random()*Math.PI*2, path:[], pathT:0,
    ranged:false, telegraphT:0, telegraphMax:0,
    def:lesserDef.def||0, resist:lesserDef.resist||{},
    variant:'lesser', xpMult:1,
    baseType:'LesserFaolchu',
    _origCol:lesserDef.col,
    isLesserFaolchu:true, // marker for despawn-on-boss-death sweep
  };
  // v61gj — Lesser Faolchú posture. baseType 'LesserFaolchu' doesn't match the
  // family map directly, but enemyPostureFamily falls back to name-matching;
  // "Lesser Faolchú" contains no family keywords so it lands on humanoid default.
  // Stamp shape:'wolf' so it resolves to the wolf entry (0.8×) — appropriate for
  // a small fast canine add. Boss stays at faolchu (2.5×) for its bossId path.
  if(limbs.wolf)limbs.wolf.e=e;
  e.shape = 'wolf';
  initPosture(e);
  if(parentBoss && parentBoss.id){parentBoss._lessers=(parentBoss._lessers||0)+1;keyFoe(e,parentBoss.id+':lesser:'+parentBoss._lessers);} // S543 — the boss's id and the add's count
  ZE.push(e);
  if(activeZoneId==='overworld' && typeof ZONES!=='undefined' && ZONES.overworld && ZONES.overworld.enemies && ZONES.overworld.enemies !== ZE){
    ZONES.overworld.enemies.push(e);
  }
  return e;
}

// v61c4 — despawnLesserFaolchus: sweep ZE removing all lesser-Faolchú
// adds. Called from killZoneEnemy when the boss dies, so the fight
// resolves cleanly even if 1-2 lessers are still alive. Adds disappear
// in a small puff of red light to sell "the binding that held you here
// just dissolved with its source."
function despawnLesserFaolchus(){
  if(typeof ZE === 'undefined') return;
  for(let i=ZE.length-1; i>=0; i--){
    const e = ZE[i];
    if(!e || !e.isLesserFaolchu) continue;
    // Despawn flash — brief red flicker via the eye-aura light, then remove
    if(e.el){ e.el.intensity = 4; e.el.distance = 6; }
    setTimeout(()=>{
      if(e.mesh && e.mesh.parent) e.mesh.parent.remove(e.mesh);
      if(e.el && e.el.parent) e.el.parent.remove(e.el);
    }, 180);
    e.dead = true;
    ZE.splice(i,1);
  }
  if(typeof ZONES!=='undefined' && ZONES.overworld && ZONES.overworld.enemies){
    const arr = ZONES.overworld.enemies;
    for(let i=arr.length-1; i>=0; i--){
      const e = arr[i];
      if(e && e.isLesserFaolchu) arr.splice(i,1);
    }
  }
}

// ── FAOLCHÚ DEATH BURST (v61d1) ──────────────────────────────────────────
// "Bursts apart at the sigil-seams" — the lore-canonical death visual. The
// six sigil-trace strips on the boss discharge as a particle burst when
// the binding releases its hold on the failed-antibody form. Particles fly
// outward from each seam location with randomized velocity, rotate as they
// travel, and fade to nothing over ~0.85s. Coordinated with the existing
// audio sequence: sndFaolchuDeath kicks off at boss death (initial crack +
// stuttering unmaking + descending wail at 700ms-1900ms), the burst fires
// in parallel and resolves before the loot reveal chime at 1800ms.
//
// Active bursts are held in `_faolchuDeathBursts` and ticked from the main
// overworld branch alongside tickBurnedSmoke. One-shot per boss death; the
// boss is the only entity that uses this system, so the array is typically
// empty or has at most one active burst.
const _faolchuDeathBursts = [];

// Spawn a particle burst from a Faolchú-shape boss/lesser. Reads the six
// sigil meshes from boss.limbs.sigilMeshes, captures their world positions
// at call time (so rotation from the corpse-pose set in killZoneEnemy is
// already applied — the bursts emerge from where the seams are visually),
// emits ~6 shards per seam, and queues a tick entry that fades opacity +
// rotates particles + ramps each sigil's color toward black over 0.5s.
function spawnFaolchuDeathBurst(boss, sc){
  if(!boss || !boss.limbs || !boss.limbs.sigilMeshes || !sc) return;
  const sigilMeshes = boss.limbs.sigilMeshes;
  if(!sigilMeshes.length) return;
  // v61d2 — Refresh the boss group's world matrix before reading sigil
  // world positions. killZoneEnemy mutates boss.mesh.rotation.z (corpse
  // pose) and boss.mesh.position (terrainY+0.15) just before this spawn
  // fires, but the matrixWorld doesn't recompute until the next render
  // frame. Without this update, sigilMesh.getWorldPosition() walks
  // through the parent's STALE matrixWorld and returns positions from
  // the upright pre-rotation pose — which puts shards roughly 1.4m
  // above the corpse, off-camera if the player is looking down. The
  // recursive `true` flag refreshes children too, so each sigil's
  // matrixWorld is fresh by the time getWorldPosition() reads it.
  // v61d1 had this bug — particles spawned but at wrong positions, so
  // playtest reported "no visible burst" since the cloud was off-screen.
  if(boss.mesh && typeof boss.mesh.updateMatrixWorld === 'function'){
    boss.mesh.updateMatrixWorld(true);
  }
  // Shared shard material — single MeshBasicMaterial across all particles
  // in this burst so the per-frame opacity fade is a single property write.
  const shardMat = new THREE.MeshBasicMaterial({
    color:0xff2010, transparent:true, opacity:1.0,
  });
  const particles = [];
  const velocities = [];
  const rotSpeeds = [];
  const SHARDS_PER_SIGIL = 6;
  // Reusable Vector3 for getWorldPosition — three.js writes into the target.
  const _wp = new THREE.Vector3();
  for(const sm of sigilMeshes){
    if(!sm) continue;
    sm.getWorldPosition(_wp);
    const ox = _wp.x, oy = _wp.y, oz = _wp.z;
    for(let i=0; i<SHARDS_PER_SIGIL; i++){
      // Small flat shard. Slightly randomized size so the cloud reads as
      // organic rather than a uniform spray of identical pixels.
      const w = 0.04 + Math.random()*0.03;
      const h = 0.06 + Math.random()*0.04;
      const d = 0.018 + Math.random()*0.012;
      const shard = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), shardMat);
      shard.position.set(ox, oy, oz);
      shard.rotation.set(Math.random()*Math.PI, Math.random()*Math.PI, Math.random()*Math.PI);
      sc.add(shard);
      particles.push(shard);
      // Velocity: random direction biased outward from the boss center, with
      // a slight upward component so the burst arcs UP before drag stalls
      // it. Magnitude 1.5-2.6 u/s — enough to clear the body's silhouette
      // but not so fast the particles fly off-camera before fading.
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.3) * Math.PI; // bias toward +y
      const speed = 1.5 + Math.random() * 1.1;
      velocities.push({
        x: Math.cos(theta) * Math.cos(phi) * speed,
        y: Math.abs(Math.sin(phi) * speed) + 0.4, // floor ensures upward bias
        z: Math.sin(theta) * Math.cos(phi) * speed,
      });
      rotSpeeds.push({
        x: (Math.random()-0.5) * 6,
        y: (Math.random()-0.5) * 6,
        z: (Math.random()-0.5) * 6,
      });
    }
  }
  // Capture each sigil mesh's current material + color so the fade-to-black
  // can be undone if needed (it isn't — but leaving the structure clean for
  // future reuse). The sigil material was already cloned in killZoneEnemy's
  // dim-traverse, so each mesh has its own material reference here.
  const sigilMats = [];
  const sigilOrigCols = [];
  for(const sm of sigilMeshes){
    if(sm && sm.material && sm.material.color){
      sigilMats.push(sm.material);
      sigilOrigCols.push({
        r: sm.material.color.r,
        g: sm.material.color.g,
        b: sm.material.color.b,
      });
    }
  }
  _faolchuDeathBursts.push({
    particles, velocities, rotSpeeds, mat: shardMat,
    sigilMats, sigilOrigCols,
    t: 0, dur: 0.85, scene: sc,
  });
}

// Per-frame advance for active death bursts. Called from the overworld
// branch of the main render loop (alongside tickBurnedSmoke). Cheap when
// idle — early-out if the bursts array is empty (typical case). Each
// burst lives for `dur` seconds; once expired, particles are removed
// from the scene, geometries disposed, and the entry is spliced.
function tickFaolchuDeathBursts(dt){
  if(!_faolchuDeathBursts.length) return;
  for(let bi = _faolchuDeathBursts.length - 1; bi >= 0; bi--){
    const b = _faolchuDeathBursts[bi];
    b.t += dt;
    const u = Math.min(1, b.t / b.dur);
    // Particle motion + rotation + drag. Drag (×0.94 per tick at ~60fps,
    // applied as Math.pow(0.94, dt*60) for frame-rate independence) keeps
    // particles from flying off-camera; they slow visibly as they fade.
    const drag = Math.pow(0.94, dt * 60);
    for(let i=0; i<b.particles.length; i++){
      const p = b.particles[i];
      const v = b.velocities[i];
      const r = b.rotSpeeds[i];
      p.position.x += v.x * dt;
      p.position.y += v.y * dt;
      p.position.z += v.z * dt;
      v.x *= drag; v.y *= drag; v.z *= drag;
      // Subtle gravity drift — not free-fall, just a hint of weight so the
      // upward-arc pieces fall back as they slow. -0.6 u/s² — visible but
      // gentle, doesn't yank particles down before they fade.
      v.y -= 0.6 * dt;
      p.rotation.x += r.x * dt;
      p.rotation.y += r.y * dt;
      p.rotation.z += r.z * dt;
    }
    // Shared opacity fade — one material write per frame for the whole
    // burst, regardless of particle count.
    b.mat.opacity = 1 - u;
    // Sigil fade — 0.5s window (dur*0.59), faster than the particle fade.
    // Lerps each sigil's color from its original toward black.
    const sigilU = Math.min(1, b.t / 0.5);
    const sigilK = 1 - sigilU;
    for(let i=0; i<b.sigilMats.length; i++){
      const sm = b.sigilMats[i];
      const oc = b.sigilOrigCols[i];
      if(sm && sm.color && oc){
        sm.color.setRGB(oc.r * sigilK, oc.g * sigilK, oc.b * sigilK);
      }
    }
    if(u >= 1){
      // Cleanup — remove particles from scene, dispose geometries, drop the
      // shared material once. Splice burst entry from the active list.
      for(const p of b.particles){
        if(p && p.parent) p.parent.remove(p);
        if(p && p.geometry) p.geometry.dispose();
      }
      if(b.mat) b.mat.dispose();
      _faolchuDeathBursts.splice(bi, 1);
    }
  }
}


// ═══ CREATURES, SECOND PASS (Session 130) ═══════════════════════════
// Shapes of their own for the spider family and the dragon, arm pivots on
// the world's humanoids, and one attack pose shared by the world and the
// dungeon: the body pulls back and the arm (or tail) rises through the
// wind-up, then lunges and swings through the strike.
function zShapeExtra(type,d,g,mat,sc2,limbs){
  const M=c=>new THREE.MeshLambertMaterial({color:c});const dark=new THREE.Color(d.col).multiplyScalar(.7).getHex();const light=new THREE.Color(d.col).multiplyScalar(1.25).getHex();
  const box=(w,h,dp,m,x,y,z,parent)=>{const mm=new THREE.Mesh(new THREE.BoxGeometry(w*sc2,h*sc2,dp*sc2),m||mat);mm.position.set(x*sc2,y*sc2,z*sc2);(parent||g).add(mm);return mm;};
  const piv=(x,y,z,parent)=>{const p=new THREE.Group();p.position.set(x*sc2,y*sc2,z*sc2);(parent||g).add(p);return p;};
  // a jointed leg: a pivot at the hip, an upper segment out and up, a knee, a lower segment down to the ground
  const jointedLeg=(s,x,y,z,up,down,spread,lift)=>{const hip=piv(x,y,z);hip.rotation.y=spread;hip.rotation.z=s*lift;const u=new THREE.Mesh(new THREE.CylinderGeometry(.022*sc2,.028*sc2,up*sc2,4),mat);u.rotation.z=s*Math.PI/2;u.position.x=s*up/2*sc2;hip.add(u);const knee=piv(s*up,0,0,hip);knee.rotation.z=-s*(lift+1.2);const l=new THREE.Mesh(new THREE.CylinderGeometry(.014*sc2,.024*sc2,down*sc2,4),new THREE.MeshLambertMaterial({color:dark}));l.rotation.z=s*Math.PI/2;l.position.x=s*down/2*sc2;knee.add(l);return hip;};
  if(type==='Sand Scorpion'&&!SPIDER_KINDS[type]){
    box(.5,.16,.62,mat,0,.16,0);box(.4,.06,.56,M(light),0,.25,0);for(let i=0;i<4;i++)box(.44,.02,.06,M(dark),0,.26,-.2+i*.13);
    box(.24,.12,.2,mat,0,.15,.38);box(.12,.03,.02,new THREE.MeshBasicMaterial({color:d.eyeCol}),0,.2,.48);
    for(const s of [-1,1])for(let i=0;i<4;i++)jointedLeg(s,s*.24,.14,.2-i*.14,.22,.2,0,.45);
    // claws: a pivot at the shoulder, an arm forward, a pincer
    for(const s of [-1,1]){const sh=piv(s*.2,.16,.36);sh.rotation.y=-s*.35;box(.09,.08,.3,mat,0,0,.15,sh);const p=piv(0,0,.3,sh);box(.14,.07,.18,M(light),0,0,.09,p);const jaw=box(.05,.05,.16,M(light),s*.06,0,.24,p);jaw.rotation.y=s*.5;box(.05,.05,.16,M(light),-s*.05,0,.22,p);limbs['claw'+(s<0?'L':'R')]=sh;}
    // the tail: segments curling up and over, a sting at the end; the root pivot swings it
    let parent=piv(0,.2,-.3);limbs.tail=parent;parent.rotation.x=-.9;
    for(let i=0;i<4;i++){box(.1-i*.012,.1-i*.012,.18,i%2?M(dark):mat,0,0,.09,parent);const nx=piv(0,0,.17,parent);nx.rotation.x=-.55;parent=nx;}
    const st=new THREE.Mesh(new THREE.ConeGeometry(.04*sc2,.16*sc2,5),M(0x2a2018));st.rotation.x=Math.PI/2;st.position.z=.06*sc2;parent.add(st);
    return true;}
  if(type==='Bog Crawler'&&!SPIDER_KINDS[type]){
    const body=new THREE.Mesh(new THREE.SphereGeometry(.28*sc2,8,6),mat);body.scale.set(1.2,.5,1);body.position.y=.16*sc2;g.add(body);
    box(.5,.05,.4,M(dark),0,.27,-.02);box(.12,.04,.02,new THREE.MeshBasicMaterial({color:d.eyeCol}),0,.2,.3);
    for(const s of [-1,1]){const m=box(.04,.04,.14,M(light),s*.07,.12,.34);m.rotation.y=-s*.4;}
    for(const s of [-1,1])for(let i=0;i<3;i++)jointedLeg(s,s*.28,.12,.16-i*.16,.2,.16,(i-1)*.45,.3);
    return true;}
  if(type==='Shore Wisp'){ // S224 — a cold light over the tide line (Michael's B on Session 214, as shown): a white core in layered
    // blue haloes, three motes circling (attackPose's hover moves them), a tail of fading light behind it. Unlit and additive.
    const u=sc2/.6,glow=(r,c,o,x,y,z,seg)=>{const m=new THREE.Mesh(SK.ball(r*u,seg||12,seg?Math.max(4,seg-3):9),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false}));m.position.set(x*u,y*u,z*u);g.add(m);return m;};
    limbs.body=glow(.07,0xffffff,1,0,.8,0);glow(.13,0xa8e0ff,.5,0,.8,0);glow(.26,0x60b0ff,.16,0,.8,0);glow(.42,0x4090e0,.06,0,.8,0);
    for(let i=0;i<3;i++){const a=i/3*Math.PI*2;glow(.035,0xffffff,.8,Math.cos(a)*.32,.8+Math.sin(a)*.12,Math.sin(a)*.32,8)._mote=a;}
    for(let i=1;i<=8;i++)glow(.1*(1-i/10),0x80c8ff,.35*(1-i/9),Math.sin(i*.6)*.06*i,.8-i*.06,-i*.07,8);
    g._hover=true;return true;}
  if(type==='Dragon'){
    const S=M(d.col),B=M(0x9a6a3a),H=M(0xe0d0b0),W=new THREE.MeshLambertMaterial({color:new THREE.Color(d.col).multiplyScalar(.8).getHex(),side:THREE.DoubleSide});
    box(.7,.5,1.4,S,0,.75,0);box(.5,.16,1.2,B,0,.5,0);for(let i=0;i<5;i++){const sp=new THREE.Mesh(new THREE.ConeGeometry(.06*sc2,.16*sc2,4),H);sp.position.set(0,1.05*sc2,(.5-i*.25)*sc2);g.add(sp);}
    let n=piv(0,.9,.65);limbs.neck=n;n.rotation.x=-.5;for(let i=0;i<3;i++){box(.3-i*.04,.3-i*.04,.36,S,0,0,.18,n);const nx=piv(0,0,.34,n);nx.rotation.x=.25;n=nx;}
    const hd=box(.32,.26,.5,S,0,.02,.22,n);box(.24,.1,.36,B,0,-.1,.3,n);limbs.head=n;box(.16,.03,.02,new THREE.MeshBasicMaterial({color:d.eyeCol}),0,.1,.46,n);
    for(const s of [-1,1]){const h=new THREE.Mesh(new THREE.ConeGeometry(.04*sc2,.24*sc2,4),H);h.position.set(s*.1*sc2,.2*sc2,.08*sc2);h.rotation.x=-.9;n.add(h);}
    for(const s of [-1,1]){const w=piv(s*.3,.95,0);const wing=new THREE.Mesh(new THREE.PlaneGeometry(1.6*sc2,.9*sc2),W);wing.position.set(s*.8*sc2,0,-.1*sc2);wing.rotation.x=-.2;w.add(wing);const bone=box(1.6,.06,.06,S,s*.8,.42,0,w);w._wing=s;limbs['wing'+(s<0?'L':'R')]=w;}
    for(const [s,f] of [[-1,1],[1,1],[-1,-1],[1,-1]]){box(.18,.5,.2,S,s*.3,.3,f*.45);box(.22,.08,.28,M(0x3a2018),s*.3,.04,f*.45+.03);}
    let t=piv(0,.7,-.7);limbs.tail=t;for(let i=0;i<5;i++){box(.24-i*.035,.2-i*.03,.36,S,0,0,-.18,t);const nx=piv(0,0,-.34,t);nx.rotation.x=.08;t=nx;}
    const tip=new THREE.Mesh(new THREE.ConeGeometry(.08*sc2,.3*sc2,4),H);tip.rotation.x=-Math.PI/2;tip.position.z=-.12*sc2;t.add(tip);
    limbs.armR=limbs.head;return true;}
  return false;
}
// the shared pose. wind 0→1 through the telegraph, strike 0→1 through the lunge
function enemyArm(e){const L=e&&e.limbs;if(!L)return null;if(!Array.isArray(L))return L.armR||L.tail||L.armL||null;const a=L[0];return a?(a.rotation?a:a[0]):null;}
function attackPose(e,inDungeon){
  const w=e._wind||0;const st=inDungeon?(e.atkAnim>0?e.atkAnim/.35:0):(e._lunge!=null?Math.max(0,e._lunge)/.3:0);const s=Math.sin(st*Math.PI);
  const arm=enemyArm(e);const isTail=e.limbs&&!Array.isArray(e.limbs)&&arm===e.limbs.tail;
  if(arm&&arm.rotation){if(isTail){arm.rotation.x=(e._tailBase!=null?e._tailBase:(e._tailBase=arm.rotation.x))-w*.45+s*1.1;}else{const P=e.limbs&&e.limbs.person,wa=P&&P.wraithArm;if(P&&P.g&&P.g.gear==='spear'&&arm===P.B.shR)foeThrust(P,w,st);else arm.rotation.x=wa!=null?wa-w*1.0+s*1.3:w*1.4-s*1.3;}} /* S555 — a wraith's blow starts from its reaching arm (tickPeople): the claw goes up over its head through the wind and rakes down */
  if(arm&&!isTail&&e.limbs&&e.limbs.person){if(e.limbs.person.hb)hbRepose(e.limbs.person);else if(e.limbs.person.hc)hcRepose(e.limbs.person);} /* S1415 — the builder's body takes the blow's pose (32-people.js); S1421 — and the creature kit's (34-creatures.js) */
  if(e.mesh&&(!arm||isTail)&&!(e.limbs&&e.limbs.wolf)){const lean=-w*.22+s*.18;if(inDungeon)e.mesh.rotateX(lean);else e.mesh.rotation.x=lean;}
  if(e.mesh&&e.mesh._hover){const t=performance.now()*.003;e.mesh.position.y=(e.baseY||e.mesh.position.y-Math.sin(t-.05)*.08)+Math.sin(t)*.08;e.mesh.children.forEach(c=>{if(c._mote!=null){c.position.x=Math.cos(t+c._mote)*.3*(e.mesh.scale.x||1);c.position.z=Math.sin(t+c._mote)*.3;}});}
}
// S688 — the zone foes' table, at the top level so prewarmFoes can name every kind; buildZoneEnemy reads it as ZDEF.
const ZONE_FOE_DEF={
    // v59: minLevel gates zone enemies the same way dungeon enemies are gated. Below-gate enemies
    // still spawn their full data structure, but are flagged `locked` — mesh hidden, AI + collision
    // skipped — until the player reaches minLevel. On first tick past the gate, they unlock and appear.
    // This lets a zone built at level 1 still produce Forest Trolls and Bandits once the player grows.
    Wolf:           {minLevel:1, col:0x706058,eyeCol:0xddaa44,hp:18, maxHp:18, spd:1.6,dmg:5, atk:1.4, xpVal:12, scale:1.05,shape:'wolf',     def:1, resist:{tine:1.35}},
    Spider:         {minLevel:1, col:0x282030,eyeCol:0xff2200,hp:12, maxHp:12, spd:1.4,dmg:4, atk:1.2, xpVal:8,  scale:.60,shape:'spider',   def:0, resist:{tine:1.5, scath:0.7, pierce:1.2, blunt:1.1}},
    'Forest Troll': {minLevel:2, col:0x3a5030,eyeCol:0xff4400,hp:35, maxHp:35, spd:.7, dmg:9, atk:1.6, xpVal:30, scale:1.2,shape:'brute',    def:3, resist:{tine:1.5, cloch:0.7, blunt:1.2}},
    Bandit:         {minLevel:2, col:0x604828,eyeCol:0xcc8822,hp:25, maxHp:25, spd:1.2,dmg:7, atk:1.3, xpVal:20, scale:1.0,shape:'humanoid', def:2, resist:{}},
    // v80 — regional encounter types for the streamed world.
    'Cave Bear':    {minLevel:4, col:0x4a3a2a,eyeCol:0xffc860,hp:60, maxHp:60, spd:.9, dmg:12,atk:1.8, xpVal:55, scale:1.55,shape:'brute',   def:4, resist:{blunt:0.8, pierce:1.15}},
    'Ash Hound':    {minLevel:4, col:0x5a5048,eyeCol:0xff5020,hp:28, maxHp:28, spd:1.9,dmg:8, atk:1.2, xpVal:26, scale:1.0, shape:'wolf',    def:2, resist:{tine:0.6, scath:1.3}},
    'Hollowed':     {minLevel:5, col:0x8a8478,eyeCol:0xa0ffe0,hp:40, maxHp:40, spd:.8, dmg:10,atk:1.5, xpVal:40, scale:1.0,shape:'humanoid',def:3, resist:{tine:0.7, blunt:0.85, pierce:1.2}},
    // v80 S5 — dungeon-familiar faces in the open country, away from settlements.
    'Goblin':       {minLevel:1, col:0x5a7a2a,eyeCol:0xffe040,hp:14, maxHp:14, spd:1.5,dmg:5, atk:1.0, xpVal:12, scale:.72,shape:'humanoid',def:1, resist:{}},
    'Skeleton':     {minLevel:3, col:0xd8d0c0,eyeCol:0x80c0ff,hp:26, maxHp:26, spd:1.0,dmg:8, atk:1.4, xpVal:24, scale:.95,shape:'humanoid',def:2, resist:{pierce:0.5, blunt:1.4}},
    'Ogre':         {minLevel:6, col:0x7a6a4a,eyeCol:0xff9040,hp:90, maxHp:90, spd:.8, dmg:16,atk:2.0, xpVal:80, scale:1.6,shape:'brute',   def:5, resist:{blunt:0.8}},
    'Rogue Mage':   {minLevel:1, col:0x3a2a5a,eyeCol:0xc080ff,hp:45, maxHp:45, spd:1.1,dmg:12,atk:1.6, xpVal:60, scale:1.0,shape:'humanoid',def:2, resist:{scath:0.5}},
    'Shore Wisp':   {minLevel:1, col:0x80d0ff,eyeCol:0xffffff,hp:38, maxHp:38, spd:1.7,dmg:9, atk:1.1, xpVal:50, scale:.6, shape:'spider',  def:1, resist:{pierce:0.4, blunt:0.4, tine:1.5}},
    'Shark':        {minLevel:1, col:0x5a6a74,eyeCol:0x202020,hp:55, maxHp:55, spd:2.4,dmg:14,atk:1.6, xpVal:70, scale:1.2,shape:'shark',   def:3, resist:{blunt:0.8}},
    // v80 combat pass — the wider overworld bestiary
    'Boar':         {minLevel:1, col:0x5a4030,eyeCol:0xe0c080,hp:16, maxHp:16, spd:1.7,dmg:5, atk:1.3, xpVal:10, scale:.7, shape:'wolf',    def:1, resist:{}},
    'Dragon':       {minLevel:8, col:0x5a2a1a,eyeCol:0xff8020,hp:160,maxHp:160,spd:1.3,dmg:22,atk:1.8,xpVal:400,scale:1.8,shape:'wolf',def:6, resist:{fire:0,slash:.7,pierce:.6}},
    'Bandit Archer':{minLevel:2, col:0x4a3a2a,eyeCol:0xd0a050,hp:20, maxHp:20, spd:1.4,dmg:6, atk:1.6, xpVal:24, scale:1.0,shape:'humanoid',def:1, resist:{}},
    'Goblin Slinger':{minLevel:1,col:0x5a6a30,eyeCol:0xffe080,hp:14, maxHp:14, spd:1.5,dmg:4, atk:1.6, xpVal:12, scale:.8, shape:'humanoid',def:0, resist:{}},
    'Highwayman':   {minLevel:2, col:0x3a3028,eyeCol:0xd0a050,hp:22, maxHp:22, spd:1.5,dmg:8, atk:1.2, xpVal:22, scale:1.0,shape:'humanoid',def:1, resist:{}},
    'Deserter':     {minLevel:3, col:0x505058,eyeCol:0xc0c0a0,hp:34, maxHp:34, spd:1.1,dmg:9, atk:1.4, xpVal:28, scale:1.0,shape:'humanoid',def:3, resist:{}},
    'Bandit Captain':{minLevel:5,col:0x6a2a20,eyeCol:0xffc060,hp:62, maxHp:62, spd:1.3,dmg:13,atk:1.3, xpVal:70, scale:1.08,shape:'humanoid',def:4, resist:{}},
    'Kobold':       {minLevel:1, col:0x7a5a30,eyeCol:0xffe080,hp:14, maxHp:14, spd:1.6,dmg:4, atk:1.1, xpVal:9,  scale:.75,shape:'humanoid',def:1, resist:{}},
    'Cultist':      {minLevel:4, col:0x3a2a4a,eyeCol:0xc080ff,hp:30, maxHp:30, spd:1.2,dmg:10,atk:1.4, xpVal:38, scale:1.0,shape:'humanoid',def:2, resist:{scath:0.6}},
    'Ghoul':        {minLevel:3, col:0x6a7a5a,eyeCol:0xe0ff80,hp:30, maxHp:30, spd:1.8,dmg:8, atk:1.1, xpVal:30, scale:.95,shape:'humanoid',def:1, resist:{tine:1.3, pierce:0.8}},
    'Phantom':      {minLevel:3, col:0x3030a0,eyeCol:0xaaaaff,hp:42, maxHp:42, spd:1.5,dmg:11,atk:1.5, xpVal:60, scale:1.0, shape:'humanoid',def:1, resist:{solas:1.4, cloch:0.5, scath:0.7, pierce:0.4, blunt:0.5}}, // S1374 — the dungeon's lesser ghost on the roads at night (Scáth's toll): its numbers to the zone Wraith's as the dungeon's are
    'Wraith':       {minLevel:6, col:0x8090b0,eyeCol:0xa0e0ff,hp:48, maxHp:48, spd:1.4,dmg:12,atk:1.5, xpVal:75, scale:1.05,shape:'humanoid',def:2, resist:{pierce:0.4, blunt:0.5, scath:1.4}},
    'Dire Wolf':    {minLevel:4, col:0x3a3230,eyeCol:0xffb030,hp:40, maxHp:40, spd:1.9,dmg:10,atk:1.3, xpVal:40, scale:1.35,shape:'wolf',    def:2, resist:{tine:1.2}},
    'Snow Wolf':    {minLevel:3, col:0xdcdce0,eyeCol:0x80c0ff,hp:34, maxHp:34, spd:1.9,dmg:9, atk:1.3, xpVal:34, scale:1.15, shape:'wolf',    def:2, resist:{cloch:0.6}},
    'Bog Crawler':  {minLevel:3, col:0x2a3a28,eyeCol:0xa0ff60,hp:26, maxHp:26, spd:1.5,dmg:7, atk:1.2, xpVal:24, scale:.8, shape:'spider',  def:1, resist:{tine:1.4}},
    'Sand Scorpion':{minLevel:3, col:0xb89a50,eyeCol:0x202020,hp:30, maxHp:30, spd:1.3,dmg:9, atk:1.4, xpVal:30, scale:.85,shape:'spider',  def:3, resist:{pierce:0.7}},
    'Frost Troll':  {minLevel:6, col:0xd8e0e8,eyeCol:0x60a0ff,hp:95, maxHp:95, spd:.75,dmg:16,atk:1.9, xpVal:95, scale:1.55,shape:'brute',   def:5, resist:{cloch:0.5, tine:1.5}},
    'Marsh Hag':    {minLevel:5, col:0x4a6a3a,eyeCol:0xffff80,hp:44, maxHp:44, spd:1.3,dmg:11,atk:1.5, xpVal:60, scale:1.0,shape:'humanoid',def:2, resist:{scath:0.7, tine:1.2}},
    'Ash Wight':    {minLevel:7, col:0x3a3634,eyeCol:0xff6020,hp:70, maxHp:70, spd:1.2,dmg:15,atk:1.5, xpVal:110,scale:1.1,shape:'humanoid',def:4, resist:{tine:0.4, cloch:1.4}},
    'Pirate':       {minLevel:1, col:0x3a2a2a,eyeCol:0xffd080,hp:32, maxHp:32, spd:1.3,dmg:9, atk:1.3, xpVal:34, scale:1.0,shape:'humanoid',def:2, resist:{}},
    // S1707 — the peaceful animals (Michael's A on #984): never hostile, one blow or one arrow kills (1 health at any tier), no reward but
    // their meat (bodyMeat). Built by buildAnimal at their own size; driven by tickWildOne, not the foes' chase. wild: never alert, never in a fight
    'Deer':         {minLevel:1, col:0x94613a,eyeCol:0x140c08,hp:1,  maxHp:1,  spd:1.0,dmg:0, atk:9,   xpVal:0,  scale:1.24,shape:'wolf',    def:0, resist:{}, wild:true},
    'Red Fox':      {minLevel:1, col:0xb8571f,eyeCol:0x2a1a08,hp:1,  maxHp:1,  spd:1.0,dmg:0, atk:9,   xpVal:0,  scale:.87, shape:'wolf',    def:0, resist:{}, wild:true},
    'Brown Hare':   {minLevel:1, col:0x8f6b47,eyeCol:0x2a1a08,hp:1,  maxHp:1,  spd:1.0,dmg:0, atk:9,   xpVal:0,  scale:.71, shape:'wolf',    def:0, resist:{}, wild:true},
    'Badger':       {minLevel:1, col:0x85807a,eyeCol:0x0f0a08,hp:1,  maxHp:1,  spd:1.0,dmg:0, atk:9,   xpVal:0,  scale:.535,shape:'wolf',    def:0, resist:{}, wild:true},
    'Otter':        {minLevel:1, col:0x523824,eyeCol:0x0f0a08,hp:1,  maxHp:1,  spd:1.0,dmg:0, atk:9,   xpVal:0,  scale:.335,shape:'wolf',    def:0, resist:{}, wild:true},
    // S1711 — the raven and the crow (#984 A: "ravens or crows on open ground … the birds take off"), on the bodies builder's bird (buildBird, S1710)
    'Raven':        {minLevel:1, col:0x141416,eyeCol:0x0a0a0c,hp:1,  maxHp:1,  spd:1.0,dmg:0, atk:9,   xpVal:0,  scale:1,   shape:'bird',    def:0, resist:{}, wild:true},
    'Crow':         {minLevel:1, col:0x19191c,eyeCol:0x0a0a0c,hp:1,  maxHp:1,  spd:1.0,dmg:0, atk:9,   xpVal:0,  scale:1,   shape:'bird',    def:0, resist:{}, wild:true},
    // S1759 — the trout in the rivers and lakes (#1014 A), on the bodies builder's fish (buildSwimmer, S1712): taken by hand swimming (E), or struck from the bank by an arrow or the spear
    'Trout':        {minLevel:1, col:0x6e6a48,eyeCol:0x0a0a0c,hp:1,  maxHp:1,  spd:1.0,dmg:0, atk:9,   xpVal:0,  scale:1,   shape:'fish',    def:0, resist:{}, wild:true, swim:true},
  };
// S1707 — the peaceful animals (Michael's A on #984): they graze and wander near where they stand, and on seeing or hearing you (a foe's
// own senses, canSeePlayer: its cone, your sneaking, the weather) or on a blow they run 40 m from you, turning off walls, water and
// steep ground; a startled one startles the rest of its group within 12 m. They never fight and never stay alert, so they hold no fight
// open (passing time, the music). Pace in metres a second, walking and running
const WILD_PACE={Deer:{walk:1.1,run:9},'Red Fox':{walk:1,run:7},'Brown Hare':{walk:.6,run:9},Badger:{walk:.6,run:4},Otter:{walk:.5,run:4},
  Raven:{walk:.35,run:11,fly:true},Crow:{walk:.4,run:10,fly:true},Trout:{walk:.3,run:4,swim:true}};
// S1769 — the islands' own animals (L3: OG-009 the Gatelands', OG-031 the Mark's, OG-030 Aurenne's; their bodies the bodies builder's,
// Sessions 1723 to 1757), peaceful as the common set (Michael's A on #984): one blow, no reward but their meat, built by buildAnimal and
// driven by tickWildOne. Pace in metres a second, walking and running; fly, the birds whose plan soars (the rest run on foot). The four the
// catalogue calls aggressive or hostile (the Gatefen Boar, the Icecrab, the Saltspine Monitor, the Sand Wyrm) are not here: how they
// fight is asked (DECISION #1050, Session 1769). The fish (the River Pike, the Riverjaw Salmon) wait with them
const WILD_ISLE_KINDS={
  'Elderstag':{walk:1.1,run:9},'Redspine Fox':{walk:1,run:7},'Hollowcat':{walk:.7,run:8},'Greenward Stoat':{walk:.5,run:5},
  'Great Heron':{walk:.4,run:5},'Crag Hawk':{walk:.3,run:12,fly:true},'Capercaillie':{walk:.4,run:5},
  'Marsh Frog':{walk:.2,run:1.5},'Stonecrawler':{walk:.3,run:3},'Mire Snake':{walk:.3,run:1.5},'Lantern Beetle':{walk:.05,run:.3},
  'Icehorn':{walk:.8,run:6},'Ironpine Elk':{walk:1.1,run:8.5},'Craghorn Ram':{walk:.8,run:7},'Stormlynx':{walk:.7,run:8},
  'Glacial Marmot':{walk:.4,run:3.5},'Snowleap Hare':{walk:.6,run:9},'Skyraven':{walk:.35,run:11,fly:true},
  'Stormshrike':{walk:.3,run:12,fly:true},'Tundra Grouse':{walk:.4,run:5},'Frostspine Lizard':{walk:.3,run:3},
  'Duneskimmer':{walk:1.2,run:11},'Terrace Ram':{walk:.8,run:7},'Sunspire Lynx':{walk:.7,run:9},'Oasis Hare':{walk:.6,run:9},
  'Mirage Fox':{walk:1,run:7},'Scarlet Ibis':{walk:.4,run:5},'Cypress Stalker':{walk:.4,run:5},'Sunbeak Vulture':{walk:.3,run:11,fly:true},
  'Cliffswift':{walk:.1,run:12,fly:true},'Glasswing Moth':{walk:.05,run:3,fly:true},'Amber Shellcrab':{walk:.2,run:1.5},'Spined Gekko':{walk:.3,run:3},
  /* S1870 — OG-040's five strange beasts with bodies in the game (Session 1852), peaceful as the rest: the Crownstag the Elderstag's pace,
     the Lanternfox a fox's, the Thornrunner ("very fast") 12 at a run, past a hare's 9, the Frostmane a browser's, the Stonejaw a burrower's */
  'Crownstag':{walk:1.1,run:9},'Lanternfox':{walk:1,run:7},'Thornrunner':{walk:1,run:12},'Frostmane':{walk:.8,run:7},'Stonejaw':{walk:.4,run:3.5},
  /* S1895 — the birds' four and the Bellthroat (bodies Sessions 1892 and 1893): the Glasswing glides as the Crag Hawk, the Sunfan walks as
     the heron, the Bellthroat hops at a little more than the Marsh Frog's pace, three times its size. The Stormplume and the Redcrest the
     catalogue calls hostile: they answer back (WILD_ANSWER_KINDS, below) */
  'Glasswing':{walk:.3,run:12,fly:true},'Sunfan':{walk:.4,run:5},'Bellthroat':{walk:.3,run:2},
  /* S1911 — the last three peaceful ones (bodies Sessions 1906 and 1907, on the crawlers' path): the two tortoises plod at 0.2 and make off at
     0.4, the Shatterhorn ("a peaceful giant") a browser's walk and 6 at a run, under the Frostmane's 7 for its size */
  'Mossback':{walk:.2,run:.4},'Sailshell':{walk:.2,run:.4},'Shatterhorn':{walk:.8,run:6},
  /* S3048 — the tawny owl (OG-142; bodies Session 3032): a bird of the night wood that hops on the ground and soars off as the Crag Hawk does */
  'Tawny Owl':{walk:.3,run:10,fly:true},
  /* S3111 — the greylag goose (L12; Michael's A on #2526; its body bodies Session 3091): a gaggle that grazes at the heron's walk and,
     startled, rises together (the group's startle, WILD_HERD) and flies off at the hawk's 12 */
  'Greylag Goose':{walk:.4,run:12,fly:true},
  /* S3078 — the spirit stag (OG-142's rare sight; Michael's C on #2430, its body bodies Session 3051): the Crownstag's pace. Its pool of
     light on the ground (the kit's SPIRIT_POOL: a cool white point light 1.25 m up, 9 m reach) is a light in its group, which the world's
     light pool takes over (sweepLights) */
  'Spirit Stag':{walk:1.1,run:9}};
// S1796 — animals that answer back (Michael's A on #1050): the three the catalogue calls aggressive (the Gatefen Boar, the Icecrab, the
// Saltspine Monitor) graze as the rest do and never bolt, but one you strike or come within WILD_ANSWER.near of turns on you (e.angry) and
// fights as a foe with the hostile Boar's blow (5, every 1.3 s) and 16 health at tier 1 everywhere; WILD_ANSWER.quit off it gives up and
// grazes again where it stands. Dead, it is an animal: its meat, no loot. The Sand Wyrm waits for its set piece
const WILD_ANSWER={near:4,quit:25};
const WILD_ANSWER_KINDS={'Gatefen Boar':{walk:.7,run:6},'Icecrab':{walk:.2,run:1.8},'Saltspine Monitor':{walk:.3,run:4},
  'Stormplume':{walk:.8,run:8},'Redcrest':{walk:.8,run:9},'Mineprowler':{walk:.6,run:7}}; /* S1911 — the Mineprowler ("lithe six-legged spiny sand predator: hostile"), a lynx's walk and a fox's run, the rule's 16 health and blow */ /* S1895 — OG-040's two the catalogue calls hostile (the Stormplume territorial, the Redcrest in packs), on #1050 A's rule; on foot, never flying */
for(const k in WILD_ANSWER_KINDS)WILD_ISLE_KINDS[k]=Object.assign({answer:true},WILD_ANSWER_KINDS[k]);
// S1797 — the two river fish (#1050 A) swim as the trout does, on its path and its rules (wildTroutChunk rolls which)
for(const k of ['River Pike','Riverjaw Salmon']){WILD_PACE[k]=WILD_PACE.Trout;ZONE_FOE_DEF[k]=Object.assign({},ZONE_FOE_DEF.Trout,{col:SWIMMER[k].col});}
// S2622 — the sea's creatures (Michael's A on #1954; their bodies the bodies builder's, Sessions 2575 to 2585): peaceful swimmers on the
// trout's path and rules (#1014 A, #1050 A), placed by wildSeaChunk (88-world-ticks.js) by the water's depth. Each holds at its own depth
// (SEA_KINDS: `under` metres under the surface, or `bed` metres over the sea floor, followed as it swims), darts 10 m when it sees or hears
// you, and is taken by hand while you swim or dive beside it, or struck by the spear or an arrow at its height. Pace in metres a second.
// The reef rock's three that answer back (the moray, the stonefish, the octopus) and the seals hauled out are the decision's second session
const SEA_KINDS={'Starweed Ray':{walk:.4,run:4,bed:.25},'Sea Turtle':{walk:.3,run:2.5,under:1.5},'Tidecrab':{walk:.2,run:1.5,bed:0},
  'Lantern Jelly':{walk:.05,run:.4,under:1.2},'Coastal Tuna':{walk:.6,run:8,under:2},'Drifter Squid':{walk:.3,run:5,under:3},
  'Skyskimmer':{walk:.5,run:9,under:.4},'Abyssal Angler':{walk:.2,run:3,bed:.5},'Blackcurrent Eel':{walk:.3,run:4,bed:.4},'Sailfin Ray':{walk:.5,run:5,bed:.6},
  'Grey Seal':{walk:.3,run:6,under:1}, /* S2624 — in the water; ashore, SEAL */
  /* S2623 — the reef rock's three that answer back (SEA_ANSWER) */
  'Reef Moray':{walk:.3,run:4,bed:.3,answer:true},'Stonefish':{walk:0,run:0,bed:0,answer:true,near:1,still:true},'Giant Octopus':{walk:.2,run:2,bed:0,answer:true}};
// S2623 — the reef's three answer back (#1954 A, on #1050 A's rule): the Reef Moray and the Giant Octopus when struck or when you come within
// 4 m of them, the Stonefish only when struck or trodden on (within 1 m: you are over it). Each takes the hostile Boar's row (16 health, its
// blow 5) at tier 1, as the land's do. Under the water it never leaves the water: it swims at you at its run (the stonefish stays where it
// lies), rising or sinking toward your body at 2 m/s between the bed and the surface. Within its reach of you it winds up for 0.6 s (the
// combat page's 150 ms floor, four times over) and bites through executeStrike, so a guard, a parry and a roll answer it as they answer
// any blow; then 1.3 s before the next. 25 m off it gives up, as on land, and holds again where it is. Only the spear and arrows reach it
const SEA_ANSWER={near:4,reach:1.5,wind:.6,gap:1.3,rise:2,body:.3}; /* body: the swimmer's middle over jumpY, the feet's line */
// S2624 — the grey seal hauled out (#1954 A; placed by wildSealChunk, 88-world-ticks.js; its body S2585's `amph`, `hcAshore` reading e.ashore):
// ashore it lies where it is, and the kit's hump carries it. Seen or heard, or struck, it makes for the water it hauled out beside (e._sea)
// at SEAL.run, and once the water is deep enough to swim it is a swimmer, darting off from you as the trout does and holding a metre under.
// Peaceful on the land animals' rules: one blow; no catch and no meat (it is not taken by hand, nor in MEAT_BODIES). Ashore a blade reaches
// it; in the water only the spear and arrows do, as every swimmer
const SEAL={run:2.5,n:[2,5],shore:[.2,1.6],reach:[6,12,20,30],spread:6}; /* reach: the rings searched for the sea beside a seal; the coast's shelf is gentle */
function sealShoreStep(e,W,P,T,dt){
  if(W.mode==='flee'&&e._sea){const dx=e._sea.x-e.x,dz=e._sea.z-e.z,d=Math.hypot(dx,dz),st=Math.min(d,SEAL.run*dt);
    if(d>.01){e.x+=dx/d*st;e.z+=dz/d*st;let dy=Math.atan2(dx,dz)-e.combatYaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));e.combatYaw+=dy*Math.min(1,dt*6);}
    if(wildWet(e.x,e.z)){e.ashore=false;W.left=Math.max(W.left||0,WILD_SWIM.dart);W.yaw=Math.atan2(e.x-T.x,e.z-T.z);}
    else if(d<=.01){e._sea=null;W.mode='graze';W.t=5;}}
  if(e.mesh){const g=typeof worldH==='function'?worldH(e.x,e.z):0;e.mesh.position.set(e.x,e.ashore?Math.max(g,SEA_Y-1.2):seaHoldY(e,e.x,e.z),e.z);e.mesh.rotation.set(0,e.combatYaw,0);}}
function seaTargetY(T){return T&&typeof T.y==='number'?T.y:(typeof jumpY==='number'?jumpY:SEA_Y-1.45);}
function seaAnswerStep(e,W,P,T,dt){const S=SEA_KINDS[e.baseName]||{},A=SEA_ANSWER,ty=seaTargetY(T)+A.body,y0=e.mesh?e.mesh.position.y:seaHoldY(e,e.x,e.z);
  const flat=Math.hypot(T.x-e.x,T.z-e.z),d3=Math.hypot(flat,ty-y0);
  if(!e.angry){if(!(e.alert||(flat<(S.near||A.near)&&d3<(S.near||A.near)+.6)))return false;
    e.angry=true;e.alert=true;e._agg=true;e._quit=Math.max(WILD_ANSWER.quit,flat+A.near);e._wind=0;e.atkCd=0;if(typeof e.posture!=='number'&&typeof initPosture==='function')initPosture(e);}
  const stag=typeof isStaggered==='function'&&isStaggered(e);let y=y0;
  if(!S.still&&!stag&&d3>A.reach*.8&&P.run>0){const st=P.run*dt,yw=Math.atan2(T.x-e.x,T.z-e.z),nx=e.x+Math.sin(yw)*Math.min(st,flat),nz=e.z+Math.cos(yw)*Math.min(st,flat);
    if(wildWet(nx,nz)){e.x=nx;e.z=nz;}let dy=yw-e.combatYaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));e.combatYaw+=dy*Math.min(1,dt*8);}
  if(!S.still&&typeof worldH==='function'){const bed=worldH(e.x,e.z),lo=bed+Math.min(.2,S.bed!=null?S.bed:.2),hi=SEA_Y-.3,want=Math.max(lo,Math.min(hi,ty));y=y0+Math.max(-A.rise*dt,Math.min(A.rise*dt,want-y0));y=Math.max(lo,Math.min(hi,y));}
  if(e.mesh){e.mesh.position.set(e.x,y,e.z);e.mesh.rotation.set(0,e.combatYaw,0);}
  e.atkCd=Math.max(0,(e.atkCd||0)-dt);const near=Math.hypot(flat,ty-y)<=A.reach;
  if(stag){e._wind=0;return true;}
  if(near&&e.atkCd<=0){e._wind=(e._wind||0)+dt;if(e._wind>=A.wind){e._wind=0;e.atkCd=A.gap;const now=performance.now();if(typeof executeStrike==='function'&&typeof foeBlow==='function')executeStrike(e,foeBlow(e),now);e._bites=(e._bites||0)+1;}}
  else if(!near)e._wind=0;
  return true;}
for(const k in SEA_KINDS){if(!SWIMMER[k])continue;const S=SEA_KINDS[k];WILD_PACE[k]={walk:S.walk,run:S.run,swim:true};ZONE_FOE_DEF[k]=Object.assign({},ZONE_FOE_DEF.Trout,{col:SWIMMER[k].col});
  if(S.answer){const B=ZONE_FOE_DEF.Boar;Object.assign(ZONE_FOE_DEF[k],{hp:B.hp,maxHp:B.maxHp,dmg:B.dmg,atk:B.atk,spd:B.spd,xpVal:B.xpVal,def:B.def,answer:true});}} /* S2623 — the reef's three on the Boar's row at tier 1 (SEA_ANSWER) */
function seaHoldY(e,x,z){const S=SEA_KINDS[e.baseName];if(!S||activeZoneId!=='world'||typeof worldH!=='function')return SEA_Y-WILD_SWIM.under;const bed=worldH(x,z);
  return Math.max(bed+Math.min(.2,S.bed!=null?S.bed:.2),Math.min(SEA_Y-.3,S.bed!=null?bed+S.bed:SEA_Y-S.under));}
// S1784 — the watcher's three sheep (the farm's Sheep, OG-023's livestock body): peaceful on the wild path, no meat (not in MEAT_BODIES)
WILD_PACE.Sheep={walk:.5,run:5};
ZONE_FOE_DEF.Sheep={minLevel:1,col:WOLF_KINDS.Sheep.coat,eyeCol:0x0a0a0c,hp:1,maxHp:1,spd:1.0,dmg:0,atk:9,xpVal:0,scale:1,shape:'wolf',def:0,resist:{},wild:true};
// S1973 — the farms' stock (L3 livestock, OG-023 and OG-035; bodies Sessions 1719 and 1720), on the same path and rules as the watcher's
// sheep: peaceful, one blow, no meat (the farmer's, not the country's). Tame (FARM_TAME): it bolts only when struck, when one of its group is,
// or when you come within FARM_TAME.near of it, facing it or not, not at sight from 20 m as the wild do. Placed by wildFarmChunk (88-world-ticks.js)
const FARM_TAME={near:3};
WILD_PACE.Cow={walk:.6,run:4};WILD_PACE.Goat={walk:.6,run:6};WILD_PACE.Hen={walk:.3,run:3};
for(const k of ['Cow','Goat'])ZONE_FOE_DEF[k]=Object.assign({},ZONE_FOE_DEF.Sheep,{col:WOLF_KINDS[k].coat});
ZONE_FOE_DEF.Hen=Object.assign({},ZONE_FOE_DEF.Sheep,{col:BIRD.Hen.col,shape:'bird'});
for(const k in WILD_ISLE_KINDS){const P=WILD_ISLE_KINDS[k];WILD_PACE[k]=P;
  const body=(WOLF_KINDS[k]&&WOLF_KINDS[k].wild)?'wolf':BIRD[k]?'bird':(SWIMMER[k]&&SWIMMER[k].land)?'crawl':null;if(!body)continue;
  const col=body==='wolf'?WOLF_KINDS[k].coat:body==='bird'?BIRD[k].col:SWIMMER[k].col;
  ZONE_FOE_DEF[k]={minLevel:1,col,eyeCol:0x0a0a0c,hp:1,maxHp:1,spd:1.0,dmg:0,atk:9,xpVal:0,scale:1,shape:body,def:0,resist:{},wild:true};
  if(P.answer){const B=ZONE_FOE_DEF.Boar;Object.assign(ZONE_FOE_DEF[k],{hp:B.hp,maxHp:B.maxHp,dmg:B.dmg,atk:B.atk,spd:B.spd,xpVal:B.xpVal,def:B.def,answer:true});}} /* S1796 — the Boar's row at tier 1 (wild: never scaled) */
// Session 1933 (Michael's B on #1201: "Only in failing or catastrophic gates"): a gate's corrupted animals (OG-088; the kit's plans since
// Session 919). In a failing or catastrophic gate of Uisce, Cloch or Scáth (not an occupied one) one slot of the school's roster becomes
// its corrupted animal: Uisce's first Slime the Frost Wraith Bear, Cloch's first Skeleton the Blight Boar, Scáth's first Skeleton the Stag of
// Shadows. A steady gate keeps its roster. Each takes its kin's numbers (the Cave Bear's, the Boar's, and a new stag row at the Dire Wolf's),
// graded by the floor's tier as any gate foe's are (foeRebody, 68-dungeon-misc.js), its kin's least tier, and its school's resistance
// (its own school ×0.7, as the Slime's uisce and the Phantom's scáth). It runs on its kin's driver (body) and wears the kit's corrupted
// plan (HC_KINDS by its name). The dusk eagle waits for Gaoth's roster. Not in ZONE_FOE_DEF: they never stand in the open
const GATE_CORRUPT={
  deep:   {slot:'Slime',   kind:'Frost Wraith Bear',body:'Cave Bear',school:'uisce'},
  ruins:  {slot:'Skeleton',kind:'Blight Boar',      body:'Boar',     school:'cloch'},
  haunted:{slot:'Skeleton',kind:'Stag of Shadows',  body:'Elderstag',school:'scath',from:'Dire Wolf'}};
function gateCorruptDef(kind){const C=Object.values(GATE_CORRUPT).find(c=>c.kind===kind);if(!C)return null;const K=ZONE_FOE_DEF[C.from||C.body];if(!K)return null;
  return Object.assign({},K,{wild:false,answer:false,resist:Object.assign({},C.from?{}:K.resist,{[C.school]:.7}),corrupt:C.school});}
function gateCorruptOf(kind){return Object.values(GATE_CORRUPT).find(c=>c.kind===kind)||null;}
// the roster a gate's floor draws from: its school's six, with the corrupted slot when the gate is failing or worse and the floor's tier
// reaches the kin's least tier (Cave Bear and Dire Wolf 2, Boar 1)
// S2115 — Gaoth's gates (Michael's C on #1424, its first part; the canon's §9a: wisps, Gargoyles, something winged). One old gate in six is
// Gaoth's by its seed (gateSchool, 87-world-quests.js); it held the roster of the theme it drew. Now it holds Gaoth's: the Gale Wisp in the
// Skeleton's two slots, then Gargoyles and Phantoms. The wisp is the Skeleton's row in the dungeon's table at the floor's tier (35 health at
// tier 1), on the Shore Wisp's light and resists, Gaoth's words at ×0.7, and its blow that lands shoves you 1 m (GALE_WISP, gaothWispBody,
// 68-dungeon-misc.js). The dusk eagle in a failing gate is the decision's second part, still to build.
const GAOTH_ROSTER=['Gale Wisp','Gale Wisp','Gargoyle','Phantom','Gargoyle','Phantom'];
const GALE_WISP={from:'Shore Wisp',ward:.7,shove:1,light:0xa8ecff};
function gaothGate(portal,gen){try{if(!portal||portal.occupied||portal.tutorial||!gen||!gen.gate||typeof gateSchool!=='function')return false;
  if(typeof greatSchoolOf==='function'&&greatSchoolOf(portal))return false;
  const W=(typeof WORLD_DUNGEONS!=='undefined'&&WORLD_DUNGEONS.find(x=>x.seed===portal.seed))||portal;if(gateOf(W).occupied)return false;
  return gateSchool(W)==='gaoth';}catch(err){return false;}}
// S2116 — the decision's second part: a failing or catastrophic Gaoth gate gives its first wisp's slot to the dusk eagle, from the Dire
// Wolf's least tier (2), as S1933's corrupted animals take theirs (DUSK_EAGLE, eagleTick, 68-dungeon-misc.js)
function gaothRoster(gen,tier){const L=GAOTH_ROSTER.slice();if(gen&&(gen.cond==='failing'||gen.cond==='catastrophic')&&minTierOf(ZONE_FOE_DEF[DUSK_EAGLE.from].minLevel)<=tier)L[0]='Dusk Eagle';return L;}
function gateRoster(portal,gen,tier,list){if(gaothGate(portal,gen))return gaothRoster(gen,tier);
  if(!portal||portal.occupied||portal.tutorial||!gen||!gen.gate||!(gen.cond==='failing'||gen.cond==='catastrophic'))return list;
  const C=GATE_CORRUPT[portal.theme],D=C&&gateCorruptDef(C.kind);if(!D||minTierOf(D.minLevel)>tier)return list;
  const i=list.indexOf(C.slot);if(i<0)return list;const L=list.slice();L[i]=C.kind;return L;}
// S1759 — a trout holds a metre under the surface, head to the current, wandering a little where the water is deep enough to hide it.
// Seen or heard (the same senses) it darts 10 m downstream (on a lake, away from you) and holds again. Under the water an arrow strikes it
// only when it passes within 0.6 m of the fish's height (wildArrowMisses), and of the blows only the spear's reaches it (strikeCandidate)
const WILD_SWIM={under:1,dart:10,wet:1.6,wander:3};
function wildWet(x,z){return activeZoneId!=='world'||(typeof worldH==='function'&&worldH(x,z)<SEA_Y-WILD_SWIM.wet);}
function wildDownstream(x,z){const bk=typeof RVG!=='undefined'&&RVG.get(sgKey(Math.floor(x/RVSG),Math.floor(z/RVSG)));let best=null;
  if(bk)for(const b of bk){if(!b.rv)continue;const n=rvNearest(b.rv,x,z);if(n.d<n.w+2&&(!best||n.d<best.d))best=n;}
  return best?Math.atan2(best.tx,best.tz):null;}
function wildSwimStep(e,W,P,T,dt){
  if(W.mode==='flee'){const down=wildDownstream(e.x,e.z);if(W.yaw==null||W.left===WILD_FLEE)W.yaw=down!=null?down:Math.atan2(e.x-T.x,e.z-T.z);if(W.left>WILD_SWIM.dart)W.left=WILD_SWIM.dart;}
  let sp=0;
  if(W.mode==='flee'){sp=P.run;if(W.left<=0){W.mode='graze';W.t=2+e.rng()*4;e.homeX=e.x;e.homeZ=e.z;sp=0;}}
  else if(W.mode==='walk'){sp=P.walk;if(Math.hypot(W.tx-e.x,W.tz-e.z)<.3){W.mode='graze';W.t=3+e.rng()*6;sp=0;}else W.yaw=Math.atan2(W.tx-e.x,W.tz-e.z);}
  else{W.t-=dt;if(W.t<=0){const a=e.rng()*Math.PI*2,r=.5+e.rng()*(WILD_SWIM.wander-.5);W.tx=e.homeX+Math.sin(a)*r;W.tz=e.homeZ+Math.cos(a)*r;
    if(wildWet(W.tx,W.tz))W.mode='walk';else W.t=1+e.rng()*2;}
    const down=wildDownstream(e.x,e.z);if(down!=null){let dy=down+Math.PI-e.combatYaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));e.combatYaw+=dy*Math.min(1,dt*2);}} /* holding, head to the current */
  if(sp>0){let ok=false,nx=e.x,nz=e.z,yaw=W.yaw;const st=sp*dt;
    for(const off of [0,.6,-.6,1.2,-1.2,2,-2]){const y=W.yaw+off;nx=e.x+Math.sin(y)*st;nz=e.z+Math.cos(y)*st;if(wildWet(nx,nz)){yaw=y;ok=true;break;}}
    if(!ok){if(W.mode==='flee')W.left=0;else{W.mode='graze';W.t=1+e.rng()*2;}}
    else{W.yaw=yaw;e.x=nx;e.z=nz;if(W.mode==='flee')W.left-=st;let dy=yaw-e.combatYaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));e.combatYaw+=dy*Math.min(1,dt*(W.mode==='flee'?14:4));}}
  if(e.mesh){e.mesh.position.set(e.x,SEA_KINDS[e.baseName]?seaHoldY(e,e.x,e.z):SEA_Y-WILD_SWIM.under,e.z);e.mesh.rotation.set(0,e.combatYaw,0);}} /* S2622 — a sea creature at its own depth */
// S1711 — a bird startled takes off: it climbs at 3 m/s to its own cruise of 8 to 14 m, flies 60 m from you, then glides down at 2 m/s and
// lands on the first open ground (wildOpen) past that, flying on up to 150 m if there is none. Over 1.5 m up it is aloft: out of a blade's
// reach (strikeCandidate, the bash), and an arrow must pass within 0.6 m of its height to strike it (wildArrowMisses)
const WILD_FLY={far:60,max:150,climb:3,glide:2,lo:8,hi:14,aloft:1.5};
function wildArrowMisses(e,y){if(e&&e.swim&&e.mesh)return Math.abs(y-e.mesh.position.y)>.6; /* S1759 — a trout under the water, at its own height */return !!(e&&e.aloft&&e.mesh&&Math.abs(y-(e.mesh.position.y+.15))>.6);}
const WILD_FLEE=40,WILD_HERD=12,WILD_HOME=10;
function wildOpen(x,z){if(activeZoneId!=='world')return true;if(typeof worldH==='function'&&worldH(x,z)<.5)return false;
  if(typeof slopeNormalY==='function'&&slopeNormalY(x,z)<.6)return false;return !(typeof solidAt==='function'&&solidAt(x,z));}
function wildFlee(e,T){if(e.watch||e.answer)return; /* S1784 — the watcher never runs; S1796 — nor does an animal that answers back */const W=e._w||(e._w={});if(W.mode==='flee'||W.mode==='fly')return;
  W.mode='flee';W.left=WILD_FLEE;W.yaw=Math.atan2(e.x-T.x,e.z-T.z)+(e.rng()-.5)*.6;
  if((WILD_PACE[e.baseName]||{}).fly){W.mode='fly';W.gone=0;W.cruise=WILD_FLY.lo+e.rng()*(WILD_FLY.hi-WILD_FLY.lo);W.fy=W.fy||0;}
  for(const o of ZE)if(o!==e&&o.wild&&!o.dead&&Math.hypot(o.x-e.x,o.z-e.z)<WILD_HERD)wildFlee(o,T);}
// S1913 — the Bellthroat calls at dusk (OG-040; the clock's dusk, 17 to 19): heard within BELL_CALL.r, one call every BELL_CALL.gap seconds
// or so, never while it runs from you. Cosmetic, so the gap is Math.random's; e._calls counts them
const BELL_CALL={r:150,gap:12};
function bellthroatCall(e,W,dist,dt){if(W.mode==='flee'||dist>BELL_CALL.r||gameTimeOfDay()!=='dusk'){if(e._call==null)e._call=Math.random()*BELL_CALL.gap;return;}
  if(e._call==null)e._call=Math.random()*BELL_CALL.gap;e._call-=dt;if(e._call>0)return;
  e._call=BELL_CALL.gap*(.7+Math.random()*.6);e._calls=(e._calls||0)+1;if(typeof sndBellthroat==='function')sndBellthroat(1-dist/BELL_CALL.r);}
// S3048 — the tawny owl hoots at night (OG-142's "an owl at night"): heard within OWL_CALL.r, one call every OWL_CALL.gap seconds or so, never
// while it flies from you. Cosmetic, as the Bellthroat's: the gap is Math.random's; e._calls counts them
const OWL_CALL={r:150,gap:16};
function owlCall(e,W,dist,dt){if(e._call==null)e._call=Math.random()*OWL_CALL.gap;if(W.mode==='fly'||W.mode==='flee'||dist>OWL_CALL.r||!isNight())return;
  e._call-=dt;if(e._call>0)return;
  e._call=OWL_CALL.gap*(.7+Math.random()*.6);e._calls=(e._calls||0)+1;if(typeof sndOwl==='function')sndOwl(1-dist/OWL_CALL.r);}
// S3080 — the tawny owl sits in a tree, not on the ground (backlog L, *Animals by the hour*: "a perch in a tree rather than the ground"; the
// pose is the bodies builder's S3079, `e.perch`). Still, it takes the nearest standing tree within OWL_PERCH.r of where it is, read from the
// trees its chunk draws (the instances felling also reads, so a felled tree is never one), and sits on a branch of it: OWL_PERCH.at of the
// tree's own height by its kit (under a broadleaf's crown, below a pine's), OWL_PERCH.out times the tree's scale out from the trunk, facing
// out. Scrub, dead trees and the snowpine take none. Up there it is aloft (a blade cannot reach it; an arrow must pass near its height), and
// startled it flies off from the branch's height. Where it lands again it looks for a tree as before. Which tree is the nearest drawn one,
// a cosmetic place for a bird that is one blow and gives nothing
const OWL_PERCH={r:30,branch:.035,out:.5,at:{broad:.42,oak:.42,birch:.5,cone:.24,pine:.6}};
function owlPerchFind(x,z){if(activeZoneId!=='world'||typeof chunks==='undefined'||typeof LAND_TREE_KIT==='undefined')return null;
  let best=null,bd=OWL_PERCH.r;const cx0=Math.floor(x/CHUNK),cz0=Math.floor(z/CHUNK),m=new THREE.Matrix4(),v=new THREE.Vector3(),q=new THREE.Quaternion(),sc=new THREE.Vector3();
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const ch=chunks.get(chunkKey(cx0+dx,cz0+dz));if(!ch||!ch.group)continue;
    for(const o of ch.group.children){const sp=o.isInstancedMesh&&o.userData.tids&&o.userData.scatter,kit=sp&&LAND_TREE_KIT[sp];if(!kit)continue;
      for(let j=0;j<o.count;j++){o.getMatrixAt(j,m);v.setFromMatrixPosition(m);const d=Math.hypot(v.x-x,v.z-z);if(d>=bd)continue;
        m.decompose(v,q,sc);if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
        bd=d;best={x:v.x,z:v.z,y:v.y,H:o.geometry.boundingBox.max.y*sc.y,s:sc.x,kit,id:o.userData.tids[j]};}}}
  if(!best)return null;
  const a=Math.atan2(x-best.x,z-best.z)||0,out=OWL_PERCH.out*Math.max(.8,best.s);
  return {x:best.x+Math.sin(a)*out,z:best.z+Math.cos(a)*out,y:best.y+best.H*OWL_PERCH.at[best.kit],yaw:a,tree:best.id};}
function owlPerchStep(e,W){if(W.mode!=='graze'&&W.mode!=='walk')return false;
  if(!e._perch){if(e._perchTry)return false;e._perchTry=true;const P=owlPerchFind(e.x,e.z);if(!P)return false;
    e._perch=P;e.x=P.x;e.z=P.z;e.combatYaw=P.yaw;e.homeX=P.x;e.homeZ=P.z;}
  const P=e._perch;e.perch=OWL_PERCH.branch;e.aloft=true;W.mode='graze';W.t=99;
  if(e.mesh){e.mesh.position.set(P.x,P.y,P.z);e.mesh.rotation.set(0,e.combatYaw,0);}return true;}
// flown far enough from you, it picks the tree nearest where it is and flies into it, down to the branch's height, at its flight's speed
function owlFlyIn(e,W,P,dt){if(W.mode!=='fly')return false;if(!(W.gone>=WILD_FLY.far)){W.to=undefined;return false;}
  if(W.to===undefined)W.to=owlPerchFind(e.x,e.z);const T=W.to;if(!T)return false;
  const dx=T.x-e.x,dz=T.z-e.z,d=Math.hypot(dx,dz),st=P.run*dt,g=typeof activeTerrainH==='function'?foeY(e):0;
  if(d<=st){e.x=T.x;e.z=T.z;W.to=undefined;W.fy=0;e._perch=T;e._perchTry=true;e.combatYaw=T.yaw;e.homeX=T.x;e.homeZ=T.z;W.mode='graze';owlPerchStep(e,W);return true;}
  W.yaw=Math.atan2(dx,dz);e.x+=dx/d*st;e.z+=dz/d*st;W.gone+=st;W.fy+=Math.max(-WILD_FLY.climb*dt,Math.min(WILD_FLY.climb*dt,(T.y-g)-W.fy));e.aloft=true;
  let dr=W.yaw-e.combatYaw;dr=Math.atan2(Math.sin(dr),Math.cos(dr));e.combatYaw+=dr*Math.min(1,dt*8);
  if(e.mesh){e.mesh.position.set(e.x,g+W.fy,e.z);e.mesh.rotation.set(0,e.combatYaw,0);}return true;}
function owlPerchLeave(e,W){if(!e._perch)return;const g=typeof activeTerrainH==='function'?foeY(e):0;W.fy=Math.max(W.fy||0,e._perch.y-g);W.to=undefined;e._perch=null;e.perch=null;e._perchTry=false;}
function tickWildOne(e,dt){if(!(dt>0))return;
  if(e.watch){watchTick(e,dt);return;}
  const P=WILD_PACE[e.baseName]||WILD_PACE.Deer,W=e._w||(e._w={mode:'graze',t:2+e.rng()*6});
  const T=targetOf(e),dist=Math.hypot(T.x-e.x,T.z-e.z);
  if(e.baseName==='Bellthroat')bellthroatCall(e,W,dist,dt);
  if(e.baseName==='Tawny Owl')owlCall(e,W,dist,dt);
  if(e.answer&&!e.swim&&(e.alert||dist<WILD_ANSWER.near)){e.angry=true;e.alert=true;e._agg=true;e._quit=Math.max(WILD_ANSWER.quit,dist+WILD_ANSWER.near);W.mode='graze';W.t=0;return;} /* S1796 — struck, or come too near: it turns on you (an arrow from past 25 m: it comes for you, and gives up 4 m past where you shot from) */
  if(e.answer&&e.swim&&P.swim&&seaAnswerStep(e,W,P,T,dt))return; /* S2623 — a reef creature that answers back, in the water */
  if(e.alert){e.alert=false;wildFlee(e,T);} /* a blow that did not kill, or a pack's cry */
  else if(W.mode!=='flee'&&W.mode!=='fly'&&!_hasBuff('vanish')&&(e.tame?dist<FARM_TAME.near:canSeePlayer(e,dist,20)))wildFlee(e,T);
  if(e.baseName==='Tawny Owl'){if(W.mode==='fly'||W.mode==='flee'){owlPerchLeave(e,W);if(owlFlyIn(e,W,P,dt))return;}else if(owlPerchStep(e,W))return;}
  if(W.mode==='fly'){wildFlyStep(e,W,P,T,dt);return;}
  if(e.seal&&e.ashore){sealShoreStep(e,W,P,T,dt);return;} /* S2624 — a seal hauled out */
  if(P.swim){wildSwimStep(e,W,P,T,dt);return;} /* S1759 — a trout */
  let sp=0;
  if(W.mode==='flee'){sp=P.run;
    /* keep running from you as it goes: the way off is mostly away, bent round what blocks it */
    const away=Math.atan2(e.x-T.x,e.z-T.z);let dy=away-W.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));W.yaw+=dy*Math.min(1,dt*1.5);
    if(W.left<=0){W.mode='graze';W.t=3+e.rng()*5;e.homeX=e.x;e.homeZ=e.z;sp=0;}}
  else if(W.mode==='walk'){sp=P.walk;if(Math.hypot(W.tx-e.x,W.tz-e.z)<.6){W.mode='graze';W.t=4+e.rng()*8;sp=0;}else W.yaw=Math.atan2(W.tx-e.x,W.tz-e.z);}
  else{W.t-=dt;if(W.t<=0){const a=e.rng()*Math.PI*2,r=2+e.rng()*(WILD_HOME-2);W.tx=(e.homeX!=null?e.homeX:e.x)+Math.sin(a)*r;W.tz=(e.homeZ!=null?e.homeZ:e.z)+Math.cos(a)*r;
    if(wildOpen(W.tx,W.tz))W.mode='walk';else W.t=1+e.rng()*2;}}
  if(sp>0){let yaw=W.yaw,ok=false,nx=e.x,nz=e.z;const st=sp*dt;
    for(const off of [0,.8,-.8,1.6,-1.6,2.4,-2.4]){const y=W.yaw+off;nx=e.x+Math.sin(y)*st;nz=e.z+Math.cos(y)*st;if(wildOpen(nx,nz)){yaw=y;ok=true;break;}}
    if(!ok){if(W.mode==='flee')W.left=0;else{W.mode='graze';W.t=1+e.rng()*3;}}
    else{W.yaw=yaw;e.x=nx;e.z=nz;if(W.mode==='flee')W.left-=st;
      let dy=yaw-e.combatYaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));e.combatYaw+=dy*Math.min(1,dt*(W.mode==='flee'?14:5));}}
  if(e.mesh){const y=typeof activeTerrainH==='function'?foeY(e):e.mesh.position.y;e.mesh.position.set(e.x,y,e.z);e.mesh.rotation.set(0,e.combatYaw,0);}
}
// S1784 — the watcher (L5, OG-096; Michael's B on #1005; placed by watcherAt, 88-world-ticks.js): the hostile Wolf's body, made a peaceful
// animal (#984 A: one blow, no reward but its meat, never in a fight, no eye-glow) that never hunts and never runs. It stays where it stands
// and turns, at WATCH_TURN radians a second, to keep you in front of it, wherever you are and whether or not it could see you. B's one
// impossible element: it casts no shadow (its driver, which the shadow pass draws for the kit's body, casts none). Its sheep (the farm's
// Sheep on the wild path) graze and bolt as any peaceful animal; the watcher stays
const WATCH_TURN=1.2;
function watchMake(e){if(!e)return e;e.wild=true;e.watch=true;e.alert=false;e.hp=e.maxHp=1;e.dmg=0;e.xpVal=0;if(e.el)e.el.intensity=0;
  if(e.mesh)e.mesh.traverse(o=>{if(o.isMesh||o.isPoints)o.castShadow=false;});return e;}
function watchTick(e,dt){e.alert=false;const T=targetOf(e);
  let dy=Math.atan2(T.x-e.x,T.z-e.z)-e.combatYaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));const st=WATCH_TURN*dt;e.combatYaw+=Math.max(-st,Math.min(st,dy));
  if(e.mesh){const y=typeof activeTerrainH==='function'?foeY(e):e.mesh.position.y;e.mesh.position.set(e.x,y,e.z);e.mesh.rotation.set(0,e.combatYaw,0);}}
// S1711 — a bird's flight from you: straight off, bent a little to keep away, over walls, water and slopes alike; down only onto open ground
function wildFlyStep(e,W,P,T,dt){const F=WILD_FLY;
  const away=Math.atan2(e.x-T.x,e.z-T.z);let dy=away-W.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));if(W.gone<F.far)W.yaw+=dy*Math.min(1,dt*.8);
  const st=P.run*dt;e.x+=Math.sin(W.yaw)*st;e.z+=Math.cos(W.yaw)*st;W.gone+=st;
  if(W.gone<F.far)W.fy=Math.min(W.cruise,W.fy+F.climb*dt);
  else{const open=wildOpen(e.x,e.z);
    if(W.gone>F.max&&!open){W.fy=Math.max(1,W.fy-F.glide*dt);}
    else W.fy=Math.max(open?0:1,W.fy-F.glide*dt);
    if(W.fy<=0&&open){W.fy=0;W.mode='graze';W.t=3+e.rng()*5;e.homeX=e.x;e.homeZ=e.z;e._perchTry=false;}}
  e.aloft=W.fy>F.aloft;
  let dr=W.yaw-e.combatYaw;dr=Math.atan2(Math.sin(dr),Math.cos(dr));e.combatYaw+=dr*Math.min(1,dt*8);
  if(e.mesh){const g=typeof activeTerrainH==='function'?foeY(e):0;e.mesh.position.set(e.x,g+W.fy,e.z);e.mesh.rotation.set(0,e.combatYaw,0);}}
// S1701 — a person-bodied foe's weapon changed after it is built: the old one and any shield taken away, the kit's `kind` put in the
// driver's fist as buildFoe puts it (a quarter turn about the shaft, the gear bone), and the genome's weapon set, so foeWeaponKind reads it.
// On the new look the builder's body carries what the driver holds (hbHold); if that body is already attached, its held list is changed
// with it and the new weapon follows the same fingers. The yard's trainer takes a staff from the rack (arenas-build.md: both sides).
function foeRearm(e,kind){const P=e&&e.limbs&&e.limbs.person;if(!P||!P.B||!P.B.gear||typeof buildWeapon!=='function')return false;
  const H=P.hb,old=P.weapon,sh=P.shieldKit;
  for(const o of [old,sh])if(o&&o.parent)o.parent.remove(o);
  P.g.wpn=kind;if(kind==='sword'&&!P.g.swordMake&&typeof foeSwordMake==='function')P.g.swordMake=foeSwordMake(P.g,e.x,e.z); /* S2133 — a sword given here is its island's, as buildFoe's (S2129) */
  const wk=typeof foeWpnKit==='function'?foeWpnKit(P.g):kind;
  const w=buildWeapon(wk);w.rotation.y=Math.PI/2;P.B.gear.add(w);if(typeof wpnTrue==='function')wpnTrue(wk,w,P.root);w.updateMatrix();
  P.weapon=w;P.shieldKit=null;P.g.gear='kit';P.g.shieldKit=null;
  if(H&&H.held){const h=H.held.find(q=>q.o===old);H.held=H.held.filter(q=>q.o!==old&&q.o!==sh);
    H.held.push({o:w,par:P.B.gear,m0:w.matrix.clone(),f:h?h.f:null,sd:'R'});}
  return true;}
function buildZoneEnemy(sc,sol,x,z,type,variantKey,zOpts){
  const ZDEF=ZONE_FOE_DEF;
  const baseDef=ZDEF[type]||ZDEF.Wolf;
  // Apply variant overlay if one was selected upstream. Zones pass diff='normal' to pickVariant so only Greater can apply.
  const vr=applyVariantToDef(baseDef, type, variantKey);
  const d={...vr.def};
  // S1034 — scaled by the danger of the place it stands in (#373 A), not by your level; a caller that knows the place passes zOpts.tier
  const _tier=(zOpts&&zOpts.tier!=null)?zOpts.tier:foeTier(sc,x,z);
  const _hpLvl=enemyHpScale(_tier);
  const _dmgLvl=enemyDmgScale(_tier);
  if(d.hp&&!d.wild){d.hp=Math.max(1,Math.round(d.hp*_hpLvl));} /* S1707 — a wild animal is one blow at any tier */
  if(d.maxHp&&!d.wild){d.maxHp=Math.max(1,Math.round(d.maxHp*_hpLvl));}
  if(d.dmg){d.dmg=Math.max(1,Math.round(d.dmg*_dmgLvl));}
  const displayName=vr.displayName;
  const g=new THREE.Group();
  const mat=new THREE.MeshLambertMaterial({color:d.col});
  const sc2=d.scale;
  const limbs={}; // v80 S130 — the world's creatures register their pivots
  let wolfRig=null,personRig=null;
  if(type==='Dragon'&&WOLF_KINDS.Dragon){ // v80 S177 — the dragon on the shape kit: the wolf's bones and gait, its own neck, tail and wings
    wolfRig=buildWolf(type,sc2/1.8*WOLF_KINDS.Dragon.world);g.add(wolfRig.root);limbs.torso=wolfRig.mesh;limbs.wolf=wolfRig;
  }
  else if(d.wild&&((WOLF_KINDS[type]&&(WOLF_KINDS[type].wild||WOLF_KINDS[type].farm))||(typeof BIRD!=='undefined'&&BIRD[type])||(typeof SWIMMER!=='undefined'&&SWIMMER[type]&&(d.swim||SWIMMER[type].land)))){ /* S1769 — or one of the islands' on the land path (a snake, a lizard, a frog, a beetle, a crab) */ /* S1759 — or a trout (buildSwimmer) */ /* S1711 — or a bird (buildBird) */ /* S1707 — a peaceful animal at its own size, its kit body keyed by the spawner's id (a hind by it, S1706) */
    wolfRig=buildAnimal(type,zOpts&&zOpts.key!=null?zOpts.key:null,zOpts&&zOpts.island); /* S1769 — the island's coat (S1721) */g.add(wolfRig.root);limbs.torso=wolfRig.mesh;limbs.wolf=wolfRig;
    if(type==='Spirit Stag'){const L=new THREE.PointLight(0xa8ccff,1.4,9);L.position.y=1.25;L.name='spirit pool';g.add(L);} /* S3078 — its pool of light on the grass (SPIRIT_POOL's colour, 1.25 m up, 9 m), a street lamp's strength; the world's light pool takes it over */
  }
  else if(zShapeExtra(type,d,g,mat,sc2,limbs)){}
  else if((d.shape==='wolf'||type==='Cave Bear')&&WOLF_KINDS[type]){ // v80 S166 (S223: and the Cave Bear, still a brute) — the wolf family on the shape kit: one skinned mesh, planted paws
    wolfRig=buildWolf(type,WOLF_KINDS[type].play?sc2*SCALE.BEAST:sc2);g.add(wolfRig.root);if(WOLF_KINDS[type].play)wolfRig.drawK=SCALE.BEAST; /* S905 (F2a) — the beasts of #187 drawn to the taller man (SCALE.BEAST); drawK, so their fall keeps its tuning */
    limbs.torso=wolfRig.mesh; // the wind-up's red and the parry's flash light this wolf's own material
    limbs.wolf=wolfRig;
  }
  else if((d.shape==='humanoid'&&(FOE_DRESS[type]||(zOpts&&zOpts.genome)))||(d.shape==='brute'&&FOE_DRESS[type])){ // v80 S171 — a human foe is a person (S208: and a troll)
    const pr=buildFoe(type,x,z,zOpts&&zOpts.genome,d.eyeCol,zOpts&&zOpts.arm);pr.root.scale.multiplyScalar(sc2);g.add(pr.root);limbs.torso=pr.mesh;limbs.armR=pr.B.shR;limbs.person=pr;personRig=pr;if(/Captain/.test(type))limbs.armL=pr.B.shL;
  }
  else if(d.shape==='spider'&&SPIDER_KINDS[type]){ // v80 S169 — the spider on the shape kit: eight IK legs on alternating tetrapods
    wolfRig=buildSpider(type,sc2);g.add(wolfRig.root);limbs.torso=wolfRig.mesh;limbs.wolf=wolfRig;
  }
  else if(d.shape==='wolf'){
    const body=new THREE.Mesh(new THREE.BoxGeometry(.45*sc2,.3*sc2,.7*sc2),mat);body.position.y=.32*sc2;g.add(body);
    const head=new THREE.Mesh(new THREE.BoxGeometry(.28*sc2,.25*sc2,.32*sc2),mat);head.position.set(0,.5*sc2,.3*sc2);g.add(head);
    const snout=new THREE.Mesh(new THREE.BoxGeometry(.16*sc2,.14*sc2,.2*sc2),mat);snout.position.set(0,.44*sc2,.46*sc2);g.add(snout);
    const ey=new THREE.Mesh(new THREE.BoxGeometry(.1*sc2,.04*sc2,.02),new THREE.MeshBasicMaterial({color:d.eyeCol}));ey.position.set(0,.52*sc2,.47*sc2);g.add(ey);
    [-1,1].forEach(s=>{const leg=new THREE.Mesh(new THREE.BoxGeometry(.09*sc2,.28*sc2,.09*sc2),mat);leg.position.set(s*.17*sc2,.14*sc2,s*.1*sc2);g.add(leg);});
    [-1,1].forEach(s=>{const leg=new THREE.Mesh(new THREE.BoxGeometry(.09*sc2,.28*sc2,.09*sc2),mat);leg.position.set(s*.17*sc2,.14*sc2,-s*.1*sc2);g.add(leg);});
    const tail=new THREE.Mesh(new THREE.CylinderGeometry(.04*sc2,.07*sc2,.3*sc2,5),mat);tail.rotation.x=-.7;tail.position.set(0,.45*sc2,-.36*sc2);g.add(tail);
    // v80 S9 — ears, darker back, paws, nose
    [-1,1].forEach(s=>{const ear=new THREE.Mesh(new THREE.ConeGeometry(.05*sc2,.12*sc2,4),mat);ear.position.set(s*.09*sc2,.66*sc2,.28*sc2);g.add(ear);});
    const back=new THREE.Mesh(new THREE.BoxGeometry(.36*sc2,.08*sc2,.6*sc2),new THREE.MeshLambertMaterial({color:new THREE.Color(d.col).multiplyScalar(.7)}));back.position.set(0,.48*sc2,-.02*sc2);g.add(back);
    const nose=new THREE.Mesh(new THREE.BoxGeometry(.06*sc2,.05*sc2,.05*sc2),new THREE.MeshLambertMaterial({color:0x1a1210}));nose.position.set(0,.47*sc2,.57*sc2);g.add(nose);
    [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([s,f])=>{const paw=new THREE.Mesh(new THREE.BoxGeometry(.11*sc2,.06*sc2,.13*sc2),new THREE.MeshLambertMaterial({color:new THREE.Color(d.col).multiplyScalar(.6)}));paw.position.set(s*.17*sc2,.03*sc2,f*.1*sc2+.02*sc2);g.add(paw);});
  } else if(d.shape==='shark'){
    // S260 — the shark on the kit (Michael's A on Session 230, as shown): a lathed body counter-shaded, grey above and pale
    // beneath, a pointed snout, extruded fins (a tall dorsal, pectorals, a crescent tail, a small second dorsal), gill slits
    // and eyes; the body from behind the dorsal is a second mesh on a pivot, so the tail sweeps as it swims (tickSharks).
    // Built in the prototype's units about the old body's middle (y .2), times sc2 as the old one was.
    const u=sc2,back=new THREE.Color(0x5a6a74),belly=new THREE.Color(0xd8dcd8),gill=new THREE.Color(0x3a4a54),eyeC=new THREE.Color(0x0a0a0a),Y0=.2,ZP=-.35;
    const MX=(x,y,z,rx,ry,rz,k)=>new THREE.Matrix4().compose(new THREE.Vector3(x*u,y*u,z*u),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx||0,ry||0,rz||0)),new THREE.Vector3(u*(k||1),u*(k||1),u*(k||1)));
    const prof=[[0,-1.5],[.07,-1.3],[.14,-.9],[.24,-.4],[.31,.1],[.32,.45],[.27,.85],[.17,1.2],[.07,1.45],[0,1.56]];
    const bodyPart=(z0,z1)=>{const pts=[];for(const q of prof){if(q[1]<z0-1e-6||q[1]>z1+1e-6)continue;pts.push(q);}
      const lo=prof.filter(q=>q[1]<z0),hi=prof.filter(q=>q[1]>z1);const lerpAt=z=>{for(let k=0;k<prof.length-1;k++){const a=prof[k],b=prof[k+1];if(z>=a[1]&&z<=b[1]){const t=(z-a[1])/(b[1]-a[1]);return [a[0]+(b[0]-a[0])*t,z];}}return [0,z];};
      if(lo.length)pts.unshift(lerpAt(z0));if(hi.length)pts.push(lerpAt(z1));if(lo.length)pts.unshift([0,z0]);if(hi.length)pts.push([0,z1]);
      const g=new THREE.LatheGeometry(pts.map(q=>new THREE.Vector2(Math.max(1e-4,q[0]),q[1])),20);g.rotateX(Math.PI/2);g.scale(.78,.88,1);return g;};
    const fin=(pts2)=>{const sh=new THREE.Shape();sh.moveTo(pts2[0][0],pts2[0][1]);for(let k=1;k<pts2.length;k++)sh.lineTo(pts2[k][0],pts2[k][1]);const g=new THREE.ExtrudeGeometry(sh,{depth:.03,bevelEnabled:true,bevelThickness:.015,bevelSize:.015,bevelSegments:2});g.translate(0,0,-.015);return g;};
    const F=[],T=[];
    F.push([bodyPart(ZP,1.56),back,MX(0,Y0,0)]);F.push([fin([[0,0],[.18,.55],[.3,.56],[.42,0]]),back,MX(0,Y0+.28,.05,0,Math.PI/2,0)]);
    for(const sd of [1,-1]){F.push([fin([[0,0],[.5*sd,-.38],[.43*sd,-.47],[0,-.17]]),back,MX(sd*.22,Y0-.1,.5,Math.PI/2,0,-sd*.3)]);F.push([SK.ball(.03,8,6),eyeC,MX(sd*.15,Y0+.09,1.12)]);
      for(let k=0;k<4;k++)F.push([SK.cyl(.006,.006,.14,4),gill,MX(sd*.25,Y0+.02,.78-k*.06)]);}
    {const tg=bodyPart(-1.5,ZP+.1);tg.scale(1.02,1.02,1);T.push([tg,back,MX(0,Y0,-ZP)]);}T.push([fin([[0,0],[-.2,.75],[-.08,.75],[.22,.06],[-.18,-.5],[-.28,-.48],[0,0]]),back,MX(0,Y0+.02,-1.45-ZP,0,Math.PI/2,0)]);
    T.push([fin([[0,0],[.1,.22],[.2,0]]),back,MX(0,Y0+.12,-.95-ZP,0,Math.PI/2,0,.8)]);T.push([fin([[0,0],[.14,-.16],[.22,-.14],[.2,0]]),back,MX(0,Y0-.2,-.95-ZP,0,Math.PI/2,0,.8)]);
    const shade=m=>{const n=m.geometry.attributes.normal,c=m.geometry.attributes.color;for(let k=0;k<c.count;k++){if(Math.abs(c.getX(k)-back.r)>1e-3||Math.abs(c.getZ(k)-back.b)>1e-3)continue;const t=Math.max(0,Math.min(1,(-n.getY(k)+.05)/.45));c.setXYZ(k,back.r+(belly.r-back.r)*t,back.g+(belly.g-back.g)*t,back.b+(belly.b-back.b)*t);}c.needsUpdate=true;};
    const front=dunMerge(F,'shark');shade(front);g.add(front);const tail=dunMerge(T,'shark');shade(tail);tail.material.dispose();tail.material=front.material;
    const piv=new THREE.Group();piv.position.set(0,0,ZP*u);piv.add(tail);g.add(piv);g._sharkTail=piv;limbs.torso=front;
  } else if(d.shape==='spider'){ // v80 S130 — an abdomen behind, a head with fangs, eight jointed legs
    const body=new THREE.Mesh(new THREE.SphereGeometry(.16*sc2,7,6),mat);body.position.set(0,.26*sc2,.02*sc2);g.add(body);
    const abd=new THREE.Mesh(new THREE.SphereGeometry(.22*sc2,8,6),new THREE.MeshLambertMaterial({color:new THREE.Color(d.col).multiplyScalar(.8).getHex()}));abd.scale.set(1,.85,1.25);abd.position.set(0,.3*sc2,-.3*sc2);g.add(abd);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.11*sc2,6,5),mat);head.position.set(0,.26*sc2,.22*sc2);g.add(head);
    const ey=new THREE.Mesh(new THREE.BoxGeometry(.12*sc2,.04*sc2,.02),new THREE.MeshBasicMaterial({color:d.eyeCol}));ey.position.set(0,.29*sc2,.32*sc2);g.add(ey);
    [-1,1].forEach(s=>{const f=new THREE.Mesh(new THREE.ConeGeometry(.02*sc2,.1*sc2,4),new THREE.MeshLambertMaterial({color:0x1a1210}));f.position.set(s*.04*sc2,.2*sc2,.3*sc2);f.rotation.x=Math.PI;g.add(f);});
    [-1,1].forEach(s=>{for(let i=0;i<4;i++){const hip=new THREE.Group();hip.position.set(s*.12*sc2,.26*sc2,(.14-i*.1)*sc2);hip.rotation.y=(i-1.5)*.35;hip.rotation.z=s*.55;const up=.22,dn=.24;const u=new THREE.Mesh(new THREE.CylinderGeometry(.018*sc2,.024*sc2,up*sc2,4),mat);u.rotation.z=s*Math.PI/2;u.position.x=s*up/2*sc2;hip.add(u);const knee=new THREE.Group();knee.position.x=s*up*sc2;knee.rotation.z=-s*1.75;hip.add(knee);const l=new THREE.Mesh(new THREE.CylinderGeometry(.012*sc2,.02*sc2,dn*sc2,4),new THREE.MeshLambertMaterial({color:new THREE.Color(d.col).multiplyScalar(.7).getHex()}));l.rotation.z=s*Math.PI/2;l.position.x=s*dn/2*sc2;knee.add(l);g.add(hip);}});
  } else if(d.shape==='brute'){
    const legH=.24*sc2;
    [-1,1].forEach(s=>{const leg=new THREE.Mesh(new THREE.BoxGeometry(.16*sc2,legH,.16*sc2),mat);leg.position.set(s*.12*sc2,legH/2,0);g.add(leg);});
    const torso=new THREE.Mesh(new THREE.BoxGeometry(.5*sc2,.44*sc2,.32*sc2),mat);torso.position.set(0,legH+.22*sc2,0);g.add(torso);
    const hd=new THREE.Mesh(new THREE.BoxGeometry(.32*sc2,.26*sc2,.26*sc2),mat);hd.position.set(0,legH+.58*sc2,0);g.add(hd);
    const ey=new THREE.Mesh(new THREE.BoxGeometry(.18*sc2,.05*sc2,.02),new THREE.MeshBasicMaterial({color:d.eyeCol}));ey.position.set(0,legH+.59*sc2,.14*sc2);g.add(ey);
    // v80 S9 — brute: heavy arms with fists, jaw, tusks, hide belt
    [-1,1].forEach(s=>{const arm=new THREE.Mesh(new THREE.BoxGeometry(.16*sc2,.5*sc2,.16*sc2),mat);arm.position.set(s*.34*sc2,legH+.2*sc2,0);g.add(arm);const fist=new THREE.Mesh(new THREE.BoxGeometry(.19*sc2,.16*sc2,.19*sc2),new THREE.MeshLambertMaterial({color:new THREE.Color(d.col).multiplyScalar(.8)}));fist.position.set(s*.34*sc2,legH-.05*sc2,0);g.add(fist);});
    const jaw=new THREE.Mesh(new THREE.BoxGeometry(.28*sc2,.1*sc2,.2*sc2),new THREE.MeshLambertMaterial({color:new THREE.Color(d.col).multiplyScalar(.85)}));jaw.position.set(0,legH+.47*sc2,.06*sc2);g.add(jaw);
    [-1,1].forEach(s=>{const tusk=new THREE.Mesh(new THREE.ConeGeometry(.025*sc2,.09*sc2,4),new THREE.MeshLambertMaterial({color:0xe8e0c8}));tusk.position.set(s*.08*sc2,legH+.54*sc2,.17*sc2);g.add(tusk);});
    const belt=new THREE.Mesh(new THREE.BoxGeometry(.52*sc2,.07*sc2,.34*sc2),new THREE.MeshLambertMaterial({color:0x3a2a1a}));belt.position.set(0,legH+.02*sc2,0);g.add(belt);
  } else { // humanoid
    const legH=.32*sc2;
    [-1,1].forEach(s=>{const leg=new THREE.Mesh(new THREE.BoxGeometry(.11*sc2,legH,.11*sc2),mat);leg.position.set(s*.08*sc2,legH/2,0);g.add(leg);});
    const torso=new THREE.Mesh(new THREE.BoxGeometry(.28*sc2,.38*sc2,.18*sc2),mat);torso.position.set(0,legH+.19*sc2,0);g.add(torso);limbs.torso=torso;
    [-1,1].forEach(s=>{const piv=new THREE.Group();piv.position.set(s*.2*sc2,legH+.36*sc2,0);const arm=new THREE.Mesh(new THREE.BoxGeometry(.09*sc2,.32*sc2,.09*sc2),mat);arm.position.y=-.14*sc2;piv.add(arm);g.add(piv);limbs[s<0?'armL':'armR']=piv;}); // v80 S130 — pivots at the shoulder
    const hd=new THREE.Mesh(new THREE.BoxGeometry(.22*sc2,.22*sc2,.2*sc2),mat);hd.position.set(0,legH+.57*sc2,0);g.add(hd);
    const ey=new THREE.Mesh(new THREE.BoxGeometry(.14*sc2,.04*sc2,.02),new THREE.MeshBasicMaterial({color:d.eyeCol}));ey.position.set(0,legH+.58*sc2,.11*sc2);g.add(ey);
  }
  // HP bar
  const hpBg=new THREE.Mesh(new THREE.PlaneGeometry(.6,.07),new THREE.MeshBasicMaterial({color:0x440000,side:THREE.DoubleSide}));hpBg.position.set(0,d.scale*1.1,.01);g.add(hpBg);
  const hpFg=new THREE.Mesh(new THREE.PlaneGeometry(.6,.07),new THREE.MeshBasicMaterial({color:0x22dd22,side:THREE.DoubleSide}));hpFg.position.set(0,d.scale*1.1,.02);g.add(hpFg);
  hpBg.visible=false;hpFg.visible=false;hpBg.userData.hpBar=true;hpFg.userData.hpBar=true; // v80 — bars show once the creature has been hurt
  const el=new THREE.PointLight(0xffaa44,.5,4);el.position.set(x,.8,z);
  if(typeof WORLD!=='undefined'&&WORLD.scene===sc){WORLD.mirrorLight(el);}else sc.add(el); // v80 — the world pools its lights
  // Place at terrain height for this zone
  const ey0=typeof _forestTerrainH==='function'&&activeZoneId==='forest'?_forestTerrainH(x,z):
             typeof _ironhavenTerrainH==='function'&&activeZoneId==='ironhaven'?_ironhavenTerrainH(x,z):0;
  g.position.set(x,ey0,z);sc.add(g);
  // v59: locked state — enemy was latent until the player reached minLevel. S1059: never, now: the spawn tables are
  // filtered by the kind's least tier before the pick (kindAllowed, 74-strikes.js); `locked` stays for unlockFoe's callers.
  const minLevel=baseDef.minLevel||1;
  const isLocked=false;
  g.visible=!isLocked;
  // v61gj — Build the zone enemy state, init posture, then return. Stamp `shape`
  // so the posture-family lookup resolves directly (zone shapes are wolf/spider/
  // brute/humanoid — distinct from dungeon buildFn vocabulary).
  const zoneE = {size:sc2,limbs,hpBg,x,z,hp:d.hp,maxHp:d.maxHp,mesh:g,hpFg,el,name:displayName,baseName:type,spd:d.spd,dmg:d.dmg,atkSpd:d.atk,dead:false,alert:false,atkCd:0,ph:Math.random()*Math.PI*2,homeX:x,homeZ:z,xpVal:d.xpVal,walkT:Math.random()*Math.PI*2,def:d.def||0,resist:d.resist||{},variant:vr.variant,xpMult:vr.xpMult,telegraphT:0,telegraphMax:0,minLevel,locked:isLocked,_origCol:d.col,shape:d.shape,beast:BEAST_TYPES.has(type),combatYaw:Math.random()*Math.PI*2};
  zoneE.tier=_tier;
  if(d.wild){zoneE.wild=true;el.intensity=0;if(d.swim)zoneE.swim=true;if(wolfRig&&wolfRig.hcKind==='Hind')zoneE.hind=true;if(d.answer)zoneE.answer=true;} /* S1707 — no foe's eye-glow on a deer */
  initPosture(zoneE);
  if(wolfRig)wolfRig.e=zoneE;
  if(personRig){personRig.e=zoneE;hpBg.position.y=hpFg.position.y=1.3*SCALE.ROOM_K*sc2;} // the bar over a person's head (S905: at the taller man's, F2a)
  if(wolfRig&&wolfRig.k.play){hpBg.position.y=hpFg.position.y=1.1*sc2*SCALE.BEAST;} /* S905 (F2a) — over the back of a beast drawn to the taller man */
  if(wolfRig&&wolfRig.k.dragon){hpBg.position.y=hpFg.position.y=1.55*sc2*WOLF_KINDS.Dragon.world/2.88;} /* S546 — over its head at any size */
  // v80 S130 — captains hold a frontal guard (the Shieldbearer's mechanic: a power attack or a bash breaks it); the world's dragon breathes
  if(/Captain/.test(type)&&limbs.armL){try{attachShieldProp(g,limbs,limbs.person?1:sc2,'round');zoneE.shieldUp=true;limbs.shieldArmUpX=-1.15;limbs.shieldArmUpZ=limbs.person?-.5:.5;reraiseGuard(zoneE);}catch(err){}} // a person's left arm is on its +x side: across the body is -z
  if(type==='Dragon'){zoneE.dragon=true;zoneE._dragonBuilt=true;}
  if(g._hover)zoneE.baseY=g.position.y;
  return zoneE;
}

// v80 S386 — a foe a quest or the war sets down on purpose (a duel, a commission, a raid, a road job, a caravan's attackers, a siege) is there at any level:
// the minLevel gate is for the wild's own spawns, and a latent one is hidden, never ticked and can't be hit
// S688 — the first wolf, or the first night's foes, compiled their shader programs on the frame they first drew: a hitch on a
// GPU, seconds on software GL (Session 233). Once a page, behind the world's loading fade, one foe of every kind is built
// into a group the world never ticks, its light taken out (a light would change every program's key), and REN.compile
// builds their programs against the world's own lights and fog. The group is then dropped and its rigs struck from the
// tick lists; the materials are not disposed, so the programs stay in three.js's cache for the real foes that follow.
let _foesWarm=null;
// S1267 — the builder's dressed foes whose bodies the prewarm builds (1.2 s each on CI's CPU): these five wear every garment program
// the eight dressed kinds use (the Bandit's, the Rogue Mage's and the Captain's are all among them); foewarm says when that changes
const FOE_WARM_HB=['Bandit Archer','Highwayman','Deserter','Cultist','Pirate'];
let _fitWarmMat=null; /* S2828 — the stand-in for the swords' worked fittings, kept so its program stays cached */
function prewarmFoes(sc,cam){
  if(_foesWarm||typeof REN==='undefined'||!REN||!sc||!cam)return null;_foesWarm=true;
  const t0=performance.now(),p0=REN.info.programs?REN.info.programs.length:0,tmp=new THREE.Group(),kinds=Object.keys(ZONE_FOE_DEF);
  for(const k of kinds){try{buildZoneEnemy(tmp,[],0,0,k,null);}catch(e){}}
  try{buildZoneEnemy(tmp,[],0,0,'Bandit',null,{genome:personGenome({name:'warm',role:'guard'},{key:'warm'})});}catch(e){} /* a town guard drawn on you: a Bandit on a townsman's genome */
  /* S1267 — on the new look a human foe wears the builder's body (F4), dressed by hbTick a frame or more after it is first seen, and its
     garments (mail, a mail skirt, a wrap, a coat, a robe) keyed programs of their own that compiled then (QA's foewarm, 4 programs):
     a body is built here for the kinds in FOE_WARM_HB, both its levels shown, and compiled with the rest. Its materials are kept,
     never disposed, so the programs stay cached; its geometry goes once compiled. The builder's own count (HBODY.n, .ms) is left as it was */
  const inTmp=r=>{for(let a=r&&r.root;a;a=a.parent)if(a===tmp)return true;return false;},hbw=[];
  if(typeof hbOn==='function'&&hbOn()){const n0=HBODY.n,ms0=HBODY.ms;
    for(const r of [...HB_RIGS]){if(!inTmp(r))continue;HB_RIGS.delete(r);if(!r.hbFoe||!FOE_WARM_HB.includes(r.hbFoe))continue;
      try{if(!r.hbG)r.hbG=hbFoeGenome(r);hbAttach(r);}catch(e){}
      if(r.hb){const H=r.hb;H.root.visible=true;H.mid.visible=true;for(const m of H.full)m.visible=true;H.root.traverse(o=>{o.visible=true;});try{hbPose(r);}catch(e){}hbw.push(r);}}
    HBODY.n=n0;HBODY.ms=ms0;}
  /* S1299 — the same for the beasts the creature kit dresses (the Wolf, the Snow Wolf, the Dire Wolf…; hcAttach, built by hcTick when first
     near): their hide and nine fur shells keyed programs of their own that compiled on the frame they were first seen (foewarm, 29 programs
     once main built the townsfolk a few pieces a frame and no wild wolf had shown its body during the settle). Built here at the near
     level, compiled with the rest, its materials kept and its geometry dropped; the kit's own count (HC_BODY.n, .ms) is left as it was.
     S1414 — and the person-plan kinds (the Goblin, the Skeleton, the trolls, the Golem, the Gargoyle), whose drivers buildPerson puts in
     HC_RIGS, not WOLF_RIGS: the kit's flat-shaded iron sword keyed a program of its own on the first one seen (QA's foewarm, s901) */
  const hcw=[];
  if(typeof hcOn==='function'&&hcOn()){const n0=HC_BODY.n,ms0=HC_BODY.ms;
    for(const r of new Set([...WOLF_RIGS,...HC_RIGS])){if(!inTmp(r)||r.hc||!hcOk(r))continue;
      try{hcAttach(r);}catch(e){}
      if(r.hc){try{hcLevel(r,0);hcPose(r);}catch(e){}r.hc.W.traverse(o=>{o.visible=true;});r.mesh.visible=true;hcw.push(r);}} /* the driver too, which the shadow pass draws */
    HC_BODY.n=n0;HC_BODY.ms=ms0;}
  /* S2828 — a sword's worked fitting (S2189's `fit:knotBand` and its three kin, wpnFitMat) is made the first time a weapon cut with one is
     built, and all four share one program (vertex colour, a map and a bump). Whether the prewarm's own foes roll one is chance: the
     Bandit Captain raised beside you did and the warm one had not (QA's foewarm, 29 Nov: 157 → 158 programs). One stand-in made as
     wpnFitMat makes them is compiled here; its material is kept, so the program stays cached */
  if(typeof wpnFitMat==='function')try{if(!_fitWarmMat){const cv=document.createElement('canvas');cv.width=cv.height=4;const t=new THREE.Texture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.needsUpdate=true;
    _fitWarmMat=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.7,roughness:.34,map:t,bumpMap:t,bumpScale:2.4});_fitWarmMat.userData.fitMetal=true;}
    const bg=new THREE.BoxGeometry(.05,.05,.05),n=bg.attributes.position.count;bg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3).fill(.7),3));
    const fm=new THREE.Mesh(bg,_fitWarmMat);fm.castShadow=false;fm.userData.fitWarm=true;tmp.add(fm);}catch(e){}
  if(typeof slamRingMesh==='function')try{const r=slamRingMesh();r.visible=true;r.material.opacity=1;tmp.add(r);}catch(e){} /* S2095 — the master's slam ring (its line's texture, added), compiled here and not on the first slam */
  const lights=[];tmp.traverse(o=>{if(o.isLight)lights.push(o);});for(const l of lights)if(l.parent)l.parent.remove(l);
  tmp.traverse(o=>{o.frustumCulled=false;});
  if(typeof WORLD!=='undefined'&&sc===WORLD.scene)try{WORLD.sweepLights();}catch(e){} /* the world's tick folds stray lights into its pool of 24; before the first tick there are more, and every program would be keyed to that count */
  sc.add(tmp);try{REN.compile(sc,cam);}catch(e){}
  /* S988 — compile() leaves out the shadow pass's depth materials, and on three.js 0.170 a foe casting a shadow keys one of its
     own (QA's foewarm on the new look): one drawn frame with the shadow map forced makes it here, behind the loading fade */
  if(REN.shadowMap&&REN.shadowMap.enabled){const nu=REN.shadowMap.needsUpdate;for(const r of hbw)r.hb.root.visible=false; /* the builder's bodies cast no shadow, and are compiled already */
    try{REN.shadowMap.needsUpdate=true;REN.render(sc,cam);}catch(e){}REN.shadowMap.needsUpdate=nu;}
  sc.remove(tmp);
  tmp.traverse(o=>{if(o.userData&&o.userData.fitWarm&&o.geometry)o.geometry.dispose();});
  for(const r of hbw){r.hb.root.traverse(o=>{if(o.geometry)o.geometry.dispose();});if(r.hb.P.skeleton.boneTexture)r.hb.P.skeleton.dispose();}
  for(const r of hcw){const H=r.hc;H.C.root.traverse(o=>{if(o.geometry)o.geometry.dispose();});if(H.C.skel.boneTexture)H.C.skel.dispose();r.hc=null;}
  for(const r of [...WOLF_RIGS])if(inTmp(r))WOLF_RIGS.delete(r);
  if(typeof HC_RIGS!=='undefined')for(const r of [...HC_RIGS])if(inTmp(r))HC_RIGS.delete(r);
  for(const r of [...PEOPLE_RIGS])if(inTmp(r))PEOPLE_RIGS.delete(r);
  return _foesWarm={kinds:kinds.length+1,programs:(REN.info.programs?REN.info.programs.length:0)-p0,ms:Math.round(performance.now()-t0)};
}
function unlockFoe(e){if(!e)return e;e.locked=false;e.minLevel=1;if(e.mesh)e.mesh.visible=true;return e;}

// v80 S135 — one of them sees you, the rest of the camp hears: everyone within reach wakes
function alertPack(e,r){try{const E=(activeZoneId==='world'&&ZONES.world)?ZONES.world.enemies:(typeof ZE!=='undefined'?ZE:[]);for(const o of E){if(o===e||o.dead||o.alert)continue;if(typeof beastAtPeace==='function'&&beastAtPeace(o)){if(!(e._struck||e.hp<e.maxHp))continue;o._struck=true;} /* S777 — the Wolf-Mother's Cloak: a beast wakes only for a packmate you struck, and then stays awake */if(Math.hypot(o.x-e.x,o.z-e.z)<r)o.alert=true;}if(typeof foePackForm==='function')foePackForm(e,E,r); /* S2920 — the pack it woke, for the break */}catch(err){}}
// S3096 — #2509 A (Michael, 6 Dec 2026): a camp wakes whole. When one foe of a site (a camp, a glade, a lair: siteCreatures gives
// each its _site) wakes, by sight, a blow, a spell or a call, every living foe of that site wakes with it, however far apart they
// stand; a foe of no site keeps alertPack's 16 m call. Read each tick of the open world's foes, so every way of waking counts. The
// beasts the Wolf-Mother's Cloak keeps at peace, a wild animal (it answers on its own rule), and a sleeping, dormant or disguised foe
// are left as they are. While any of the site's foes that is awake stands within the forget distance of you, a far one keeps up the
// fight (foeSiteFight), or an archer 32 m off woke and forgot you on the next tick.
function foeSiteWake(e){
  if(!e||!e._site)return 0;if(!e.alert){e._siteAwake=false;return 0;}if(e._siteAwake)return 0;e._siteAwake=true;
  const E=(ZONES.world&&ZONES.world.enemies)||[];let n=0;const struck=!!(e._struck||e.hp<e.maxHp);
  for(const o of E){if(o===e||!o||o.dead||o.alert||o._site!==e._site||o.wild||o.dormant||o.disguised||o.cloakSleep)continue;
    if(typeof beastAtPeace==='function'&&beastAtPeace(o)&&!struck)continue;o.alert=true;o._siteAwake=true;n++;}
  if(typeof foePackForm==='function')foePackForm(e,E,16);
  return n;
}
function foeSiteFight(e,reach){
  if(!e||!e._site)return false;const E=(ZONES.world&&ZONES.world.enemies)||[];
  for(const o of E){if(o===e||!o||o.dead||!o.alert||o._site!==e._site)continue;const T=targetOf(o);if(Math.hypot(o.x-T.x,o.z-T.z)<=reach)return true;}
  return false;
}
// v80 S135 — an archer's arrow: a shaft that flies flat at the player and can be blocked
const ZARROWS=[];
function fireZoneArrow(e,sc){const T=targetOf(e),ax=T.x-e.x,az=T.z-e.z,ad=Math.hypot(ax,az)||1;
  const m=new THREE.Mesh(new THREE.BoxGeometry(.05,.05,.7),new THREE.MeshLambertMaterial({color:0x9a7a4a}));const y=foeY(e)+1.0;m.position.set(e.x,y,e.z);m.rotation.y=Math.atan2(ax,az);sc.add(m);
  ZARROWS.push({m,x:e.x,z:e.z,y,vx:ax/ad*17,vz:az/ad*17,life:1.6,dmg:e.dmg,from:e,sc});}
function tickZoneArrows(dt,now){for(let i=ZARROWS.length-1;i>=0;i--){const a=ZARROWS[i];a.life-=dt;
    {const wa=(typeof arrowWindAcc==='function')?arrowWindAcc(a.vx,a.vz,1):null;if(wa){a.vx+=wa.x*dt;a.vz+=wa.z*dt;a.m.rotation.y=Math.atan2(a.vx,a.vz);}} /* S2216 — #1511 B: a foe's arrow drifts on the same wind as yours */
   a.x+=a.vx*dt;a.z+=a.vz*dt;a.m.position.set(a.x,a.y,a.z);
    const dh=Math.hypot(px-a.x,pz-a.z);const hit=dh<.75&&!rollUntouchable(performance.now()/1000);const ground=activeTerrainH(a.x,a.z)>a.y;
    if(hit&&!dead){const raw=foeBlow(a.from,a.dmg+Math.floor(foeRand(a.from)*4)); /* S940 — armour as a share, as of every blow */
      const fx=-Math.sin(yaw),fz=-Math.cos(yaw);const toA=(a.from.x-px),toZ=(a.from.z-pz),tl=Math.hypot(toA,toZ)||1;const facing=(fx*toA+fz*toZ)/tl>.4;
      if(wardTurnsArrows()){try{sndBlock();}catch(err){}blockFlashT=.3;blockFlashCol='#c0b090';showMsg('🛡 The arrow turns on your ward.','#c0b090');} /* S1626 — Cloch 100 */
      else if(facing&&deflectsArrows()){skillUse('guard',1,a);stamina=Math.max(0,stamina-6);try{sndBlock();}catch(err){}blockFlashT=.3;blockFlashCol='#ffd700';showMsg('🛡 The arrow glances off your shield.','#ffd700');} /* S1048 — Deflect (Guard 25) */
      else if(blocking&&facing){const red=_warded(Math.max(1,Math.round(raw*(1-_blockBoost(.65)))));PHP=Math.max(0,PHP-red);lvAct.damageTaken+=red;armourUse();skillUse('guard',1,a); /* S941 fix — the arrow, not a foe: there is no e here */hurtT=.25;stamina=Math.max(0,stamina-6);try{sndBlock();}catch(err){}blockFlashT=.3;blockFlashCol='#4488ff';showMsg(`🛡 Arrow blocked — ${red}`,'#88aaff');}
      else{const hitD=_warded(raw);PHP=Math.max(0,PHP-hitD);lvAct.damageTaken+=hitD;armourUse();hurtT=.4;} /* S762 — the line went with #198 A: the bar's tail says it */
      if(PHP<=0&&!dead)playerDead();}
    if(hit||ground||a.life<=0){a.sc.remove(a.m);ZARROWS.splice(i,1);}}}
// S2361 — a foe on a bridge walks its deck. S2288 made each run of a deck a platform that lifts the player and, for anyone
// else, only where the ground is within 0.6 m of it (its ends); S2292 put the road's people on it (roadY). A foe still read
// the causeway mid-span, 0.8 m under the setts, or the river's bed at a deep crossing. The player's rule, kept for the foe:
// it steps on where the deck meets the ground (within 0.6 m) and stays on while it is over that bridge's deck (e._deck, the
// bridge's id); one that walks under a high bridge, or never came up at an end, keeps the ground. Outdoors only.
function foeDeckTop(id,x,z){const P=ZONES.world&&ZONES.world.platforms;let y=null;if(!P)return null;
  for(let i=0;i<P.length;i++){const p=P[i];if(!p.bridge||!p.top||(id!=null&&p.bridge!==id)||x<p.x0||x>p.x1||z<p.z0||z>p.z1)continue;const t=p.top(x,z);if(t!=null&&(y==null||t>y))y=t;}return y;}
function foeY(e){const g=activeTerrainH(e.x,e.z);if(activeZoneId!=='world'||(typeof isInterior==='function'&&isInterior())||e.swim){e._deck=null;return g;}
  const P=ZONES.world&&ZONES.world.platforms;let y=null,on=null;
  if(P)for(let i=0;i<P.length;i++){const p=P[i];if(!p.bridge||!p.top||e.x<p.x0||e.x>p.x1||e.z<p.z0||e.z>p.z1)continue;const t=p.top(e.x,e.z);
    if(t==null||t<g-.01)continue;if((e._deck===p.bridge||t-g<=.6)&&(y==null||t>y)){y=t;on=p.bridge;}}
  e._deck=on;return y==null?g:y;}
function foeGroundFn(e){if(activeZoneId!=='world'||e._deck==null)return activeTerrainH;const id=e._deck;
  return (x,z)=>{const t=foeDeckTop(id,x,z);return t!=null?t:activeTerrainH(x,z);};}
// S616 — a foe whose straight step is blocked (a barrel on a deck, a post, a trunk) slides along it: the step's one axis or
// the other, else a sidestep to one side, kept until that side is blocked too. It stood still behind it before, for good.
// S2888 — and two ways out of what the slide cannot leave: a foe inside a solid walks out (foeUnstick), and a foe the slide has
// held in a pocket (blocked 0.6 s and 0.15 m or less nearer the way it wants: on a black sail's deck, between her chest and her
// hatch) takes a detour (foeDetourPick) and holds it.
function foeSlide(e,ux,uz,step){
  if(foeUnstick(e,ux,uz,step))return true;
  const pc=typeof playClockS==='number'?playClockS:0,st=e._stall;
  if(!st||pc-st.last>FOE_DETOUR.gap||pc<st.t)e._stall={x:e.x,z:e.z,t:pc,last:pc};
  else{st.last=pc;if(pc-st.t>=FOE_DETOUR.stall){const gain=(e.x-st.x)*ux+(e.z-st.z)*uz;e._stall=null;if(gain<FOE_DETOUR.gain&&foeDetourPick(e,ux,uz,step))return true;}}
  if(Math.abs(ux)>.3&&!currentZoneSolid(e.x+ux*step,e.z)){e.x+=ux*step;return true;}
  if(Math.abs(uz)>.3&&!currentZoneSolid(e.x,e.z+uz*step)){e.z+=uz*step;return true;}
  const sd=e._slide||1;for(const k of [sd,-sd]){const sx=e.x-uz*step*k,sz=e.z+ux*step*k;if(!currentZoneSolid(sx,sz)){e.x=sx;e.z=sz;e._slide=k;return true;}}
  return foeDetourPick(e,ux,uz,step);}
// S2888 — a foe standing inside a solid (a black sail's Captain's Chest is laid at the boarding, square to the world, where her
// crew may stand) found every step solid, the slide's too, and stood there for good. It walks out instead, to the nearest free
// ground within 1.5 m (16 bearings; of the nearest ring the one nearest the way it wants), the step taken whole through the solid it is leaving.
const FOE_UNSTICK_R=[.15,.3,.5,.75,1,1.5];
function foeUnstick(e,ux,uz,step){
  if(!currentZoneSolid(e.x,e.z))return false;
  for(const r of FOE_UNSTICK_R){let best=null,bd=-2;
    for(let k=0;k<16;k++){const a=k/16*Math.PI*2,cx=Math.cos(a),cz=Math.sin(a);if(currentZoneSolid(e.x+cx*r,e.z+cz*r))continue;const dot=cx*ux+cz*uz;if(dot>bd){bd=dot;best=[cx,cz];}}
    if(best){const s=Math.min(step,r);e.x+=best[0]*s;e.z+=best[1]*s;e._detTo=null;return true;}}
  return false;}
// The detour: of 16 bearings, the one nearest the way it wants that is clear 1.2 m on (else 0.5), on her deck too if it stands on one
// (deckSolid), held 0.7 s by the play clock (foeDetourStep, ahead of the chase's straight step) while the next step stays clear.
const FOE_DETOUR={stall:.6,gain:.15,gap:.2,look:[1.2,.5],hold:.7};
function foeDetourSolid(e){const dk=e._ship&&typeof deckSolid==='function'?deckSolid(e):null;return dk?(x,z)=>currentZoneSolid(x,z)||dk(x,z):currentZoneSolid;}
function foeDetourPick(e,ux,uz,step){const S=foeDetourSolid(e),pc=typeof playClockS==='number'?playClockS:0;
  for(const L of FOE_DETOUR.look){let best=null,bd=-2;
    for(let k=0;k<16;k++){const a=k/16*Math.PI*2,cx=Math.cos(a),cz=Math.sin(a);if(S(e.x+cx*step,e.z+cz*step)||S(e.x+cx*L*.5,e.z+cz*L*.5)||S(e.x+cx*L,e.z+cz*L))continue;const dot=cx*ux+cz*uz;if(dot>bd){bd=dot;best=[cx,cz];}}
    if(best){e._det=best;e._detTo=pc+FOE_DETOUR.hold;e.x+=best[0]*step;e.z+=best[1]*step;return true;}}
  e._detTo=null;return false;}
function foeDetourStep(e,step){const pc=typeof playClockS==='number'?playClockS:0;
  if(e._detTo==null||!e._det)return false;if(pc>=e._detTo||pc<e._detTo-FOE_DETOUR.hold){e._detTo=null;return false;}
  const nx=e.x+e._det[0]*step,nz=e.z+e._det[1]*step;if(foeDetourSolid(e)(nx,nz)){e._detTo=null;return false;}
  e.x=nx;e.z=nz;return true;}
function tickZoneEnemies(dt,now,sc){
  try{tickZoneArrows(dt,now);}catch(err){}
  staggerSweep();
  // v59: unlock any latent enemies the player has grown into. Cheap — runs once per tick.
  ZE.forEach(e=>{
    if(e.locked && (e.minLevel||1)<=level){
      e.locked=false;
      if(e.mesh)e.mesh.visible=true;
    }
  });
  try{foePackTick(ZE);}catch(err){} /* S2920 — a pack whose leader, or enough of it, is down breaks */
  ZE.forEach(e=>{
    if(e.dead||e.locked)return;
    if(e._duelHold)return; /* S373 — Rowe holds: talking, or on one knee */
    if(e.wild&&e.angry){const T=targetOf(e);if(Math.hypot(T.x-e.x,T.z-e.z)>(e._quit||WILD_ANSWER.quit)){e.angry=false;e.alert=false;e._agg=false;e.homeX=e.x;e.homeZ=e.z;}} /* S1796 — 25 m off, it gives up */
    if(e.wild&&(!e.angry||e.swim)){tickWildOne(e,dt);return;} /* S2623 — a sea creature fights in the water, on its own step */ /* S1707 — a peaceful animal grazes, wanders and runs; it never fights (S1796 — unless it answers back) */
    // v61gj — Defensive lazy init for pre-ship saves (enemies in ZONES[id].enemies
    // that predate v61gj). Idempotent — no-op if already stamped. Then regen tick.
    if(typeof e.posture!=='number') initPosture(e);
    tickPostureRegen(e, dt, now);
    if(e._rout&&e._ship&&foeDeckRout(e,dt))return; /* S2931 — cornered at her rail, a ship's survivor goes over the side (foeDeckRout, 74-strikes.js) */
    if(e._rout){if(!foeRoutStep(e,dt,e._ship?foeDetourSolid(e):null)){const _ry=foeY(e);e.mesh.position.set(e.x,_ry,e.z);e.mesh.lookAt(e.x+Math.sin(e._routYaw),_ry,e.z+Math.cos(e._routYaw));e.combatYaw=e._routYaw;if(e.el)e.el.position.set(e.x,_ry+.8,e.z);if(e.hpFg){e.hpFg.scale.x=e.hp/e.maxHp;e.hpFg.position.x=(e.hp/e.maxHp-1)*.275;}}return;} /* S2920 — a broken pack's survivor runs: no turn, no blow (foeRoutStep, 74-strikes.js) */
    const T=targetOf(e); /* S468 — co-op rule: the foe's target, never px/pz */
    const dist=Math.hypot(T.x-e.x,T.z-e.z);
    // v61c2 — Boss-specific tick block. Runs alongside the standard enemy
    // tick path so the boss inherits chase/AI/HP-bar updates. Adds:
    //   (1) sigil-trace pulse — emissive red on the seams, breathing in/out
    //       at ~1.5 Hz. Independent of telegraph; signals "this is alive."
    //   (2) phase machine — checks current HP fraction against bossDef
    //       phase thresholds, advances e.phaseId on cross. Phase 1→2→3 are
    //       descending thresholds (1.0/0.66/0.33). Session A logs the
    //       transition + adjusts telegraphMult; Session B will wire adds,
    //       AOE roar, and ember trails to the entry hooks.
    if(e.isBoss && e.bossDef){
      // Sigil pulse — animate emissive intensity by scaling color brightness.
      // sigilTrace is a MeshBasicMaterial whose color is shared by 5 strip
      // meshes; mutating .color on the material updates all of them at once.
      e.sigilPulseT = (e.sigilPulseT||0) + dt;
      const baseR = 0.92 + Math.sin(e.sigilPulseT*1.5)*0.30; // 0.62 to 1.22
      // Phase 3 throbs harder — frenzied, almost angry.
      const phaseBoost = (e.phaseId>=3) ? 0.15 : 0;
      if(e.limbs && e.limbs.sigilTrace && e.limbs.sigilTrace.color){
        e.limbs.sigilTrace.color.setRGB(
          Math.min(1.0, (baseR + phaseBoost)),
          Math.max(0.05, 0.10 - phaseBoost*0.5),
          Math.max(0.0, 0.04 - phaseBoost*0.3)
        );
      }
      // Phase machine — check thresholds top-down (descending). The first
      // phase whose threshold the current HP fraction is BELOW becomes the
      // active phase. Crossing into a new phase fires the entry hook ONCE.
      const hpFrac = e.hp / e.maxHp;
      const phases = e.bossDef.phases || [];
      let newPhaseId = 1;
      for(const ph of phases){
        if(hpFrac <= ph.threshold) newPhaseId = ph.id;
      }
      if(newPhaseId !== e.phaseId){
        const oldPhaseId = e.phaseId;
        e.phaseId = newPhaseId;
        // Phase entry hook. Session A: log the transition + brief HUD
        // signal (a stronger sigil pulse for ~0.5s). Session B will fire
        // the actual mechanic — add-spawn for Phase 2, ember-trail for
        // Phase 3, and a knockback roar AOE on each transition.
        if(typeof console!=='undefined' && console.log){
          console.log('[Faolchú] Phase transition:', oldPhaseId, '→', newPhaseId, 'at HP', e.hp+'/'+e.maxHp);
        }
        if(typeof addLog==='function'){
          if(newPhaseId===2) addLog('🐺','The Faolchú\u2019s seams tear wider.');
          else if(newPhaseId===3) addLog('🔥','The Faolchú\u2019s sigils burn white-hot.');
        }
        // v61c3 — Phase transition roar. Plays the full multi-voice scream-
        // roar so the transition lands audibly. Fires for any phase advance
        // (1→2, 2→3, theoretically 1→3 if a single hit blew past 66%); the
        // single sound is appropriate for either since it's "the boss
        // escalating," not phase-specific text.
        if(e.isBoss && e.bossId==='faolchu' && typeof sndFaolchuRoar==='function'){
          sndFaolchuRoar();
        }
        // v61c4 — Phase entry mechanic: spawn a Lesser Faolchú add on
        // entry to phase 2 and again on entry to phase 3. The boss has
        // company. Lessers are tagged isLesserFaolchu and despawn when
        // the boss dies, so the fight always resolves with the boss kill.
        // If the boss skips phase 2 entirely (single huge hit lands at
        // <33% HP), spawn TWO lessers since we missed the phase 2 spawn.
        if(e.isBoss && e.bossId==='faolchu' && typeof spawnLesserFaolchu==='function'){
          if(newPhaseId===2){
            spawnLesserFaolchu(e);
            if(typeof addLog==='function') addLog('🐺','A second wolf-shape splits from its flank.');
          } else if(newPhaseId===3){
            spawnLesserFaolchu(e);
            // Catch-up spawn — if we jumped 1→3 without firing the phase 2
            // hook, spawn the missed lesser too.
            if(oldPhaseId<2) spawnLesserFaolchu(e);
            if(typeof addLog==='function') addLog('🐺','Another tears free of the seams.');
          }
        }
        // Visible feedback: brief flash on the sigil-trace material so the
        // player sees the transition land. Session B will replace this with
        // the proper roar VFX + add-spawn.
        if(e.limbs && e.limbs.sigilTrace && e.limbs.sigilTrace.color){
          e.limbs.sigilTrace.color.setRGB(1.0, 0.85, 0.6);
        }
      }
      // v61c4 — Caor fireball special attack on cooldown. Conditions:
      //   - boss is alert (player is engaged)
      //   - player is in 4-15u range (close enough to aim, far enough
      //     that the attack adds value over melee)
      //   - cooldown elapsed (caorCd <= 0)
      //   - not currently charging or melee-telegraphing
      // Wind-up: 1.0s during which sigils flare bright. Player can see
      // it coming and dodge by sprinting laterally. Fires from the snout
      // at the player's position (locked at telegraph end, so a moving
      // player can sidestep).
      const _bossDist = Math.hypot(T.x-e.x, T.z-e.z);
      if(e.alert && e.caorChargeT>0){
        // Currently winding up — advance charge timer, pulse sigils
        e.caorChargeT -= dt;
        // Brighter pulse during charge so the player reads "ranged attack"
        if(e.limbs && e.limbs.sigilTrace && e.limbs.sigilTrace.color){
          const flare = 1.0 + Math.sin(performance.now()*0.025)*0.4;
          e.limbs.sigilTrace.color.setRGB(Math.min(1, flare), 0.4, 0.1);
        }
        if(e.caorChargeT<=0){
          // Fire — spawn a tine projectile from the snout toward the
          // player's CURRENT position (locked at fire time, not telegraph
          // start, so the player must keep moving to dodge consistently).
          e.caorChargeT = 0;
          const dxF = T.x - e.x, dzF = T.z - e.z;
          const ddF = Math.hypot(dxF, dzF) || 1;
          // Snout origin — boss's body center plus forward offset based
          // on current facing (boss mesh.lookAt's the player each tick,
          // so forward is the player direction).
          const snoutY = (typeof activeTerrainH==='function' ? activeTerrainH(e.x,e.z) : 0) + 1.2;
          const orbStart = {
            x: e.x + (dxF/ddF) * 1.2, // 1.2u out from body center toward player
            y: snoutY,
            z: e.z + (dzF/ddF) * 1.2,
          };
          // Build orb mesh — bright tine red/orange, slightly bigger than
          // player Caor for visual weight. Reuses player Caor template
          // with tinted material if available; otherwise builds inline.
          const orb = new THREE.Group();
          orb.add(new THREE.Mesh(
            new THREE.SphereGeometry(.18, 10, 10),
            new THREE.MeshBasicMaterial({color:0xff5520})
          ));
          orb.add(new THREE.Mesh(
            new THREE.SphereGeometry(.36, 10, 10),
            new THREE.MeshBasicMaterial({color:0xff8844, transparent:true, opacity:0.35})
          ));
          orb.add(new THREE.PointLight(0xff5520, 2.4, 6));
          orb.position.set(orbStart.x, orbStart.y, orbStart.z);
          // Velocity — v61c5 raised from 8u/s to 12u/s. Player sprint is
          // 4.69u/s, so the orb travels ~2.5× sprint speed — running away
          // doesn't dodge it; you have to STRAFE laterally during the
          // 1.0s wind-up. dy=0 keeps it horizontal.
          const projSpd = 12.0;
          orb.userData = {
            vx: (dxF/ddF) * projSpd,
            vy: 0,
            vz: (dzF/ddF) * projSpd,
            life: 2.0, // 2.0s × 12u/s = 24u max range — covers any reasonable engagement distance
            fromBoss: true,
            // v61c5 — 26 → 38. Now slightly above melee bite (32). The
            // ranged attack should be a meaningful threat that punishes
            // a player trying to camp at safe distance, not a softer
            // chip-damage option. Block reduces it normally; raw ranged
            // hit on an unblocking player is ~19% of a level-8 max HP.
            dmg: 38,
          };
          sc.add(orb);
          ZB.push(orb);
          // Reset cooldown — 8-12s spread for next shot
          e.caorCd = 8 + foeRand(e) * 4;
          if(typeof sndFaolchuRoar==='function'){
            // Brief wet-fire crackle as the orb leaves
            sfxNoise(0.20, 1, 1, 0.30, 1400);
            sfxTone(380, 180, 0.18, 0.18, 'sawtooth');
          }
          if(typeof addLog==='function') addLog('🔥','The Faolchú spits fire from the seams.');
        }
      } else if(e.alert && e.caorCd>0){
        // Cool down idle
        e.caorCd -= dt;
      } else if(e.alert && e.caorCd<=0 && _bossDist>4 && _bossDist<15 && e.telegraphT<=0){
        // Cooldown elapsed and player is in ranged sweet spot → start
        // wind-up. Don't start if boss is also winding up a melee bite.
        e.caorChargeMax = 1.0;
        e.caorChargeT = 1.0;
        if(typeof sndFaolchuGrowl==='function'){
          // A second growl variant would be nice but the existing growl
          // works as the wind-up cue. Pitched a bit different via tone.
          sfxTone(280, 140, 0.6, 0.14, 'sawtooth');
          sfxNoise(0.6, 1, 1, 0.16, 600);
        }
      }
    }
    // Stagger check — frozen in place for stagger duration. Mirrors dungeon tick behavior.
    // Without this the zone hit handler's staggered.push() would be silent (no tick consumes `t`).
    if(bossRearing(e))unstagger(e); /* S2865 — a rearing boss is beyond any stagger */
    const stag=staggered.find(s=>s.e===e);
    if(stag){
      stag.t-=dt;
      if(stag.t<=0){
        staggered=staggered.filter(s=>s.e!==e);
        reraiseGuard(e);
      } else {
        const ety=foeY(e);
        e.mesh.position.set(e.x,ety,e.z);
        e.mesh.lookAt(T.x,ety,T.z);
        e.el.position.set(e.x,ety+.8,e.z);
        if(typeof foeDeflect==='function')foeDeflect(e); /* S1898 — a parried foe's deflect (32-people.js) */
        return;
      }
    }
    // S441 — a lair beast's charge and its daze (tickBehaviours, the world) move and hold it themselves: no chase and no
    // blow of the ordinary kind meanwhile, or the chase bent the charge off its line and a dazed beast walked after you and bit
    if(e._charge!=null||e._stun>0){const ety=foeY(e);e.mesh.position.y=ety;e.el.position.set(e.x,ety+.8,e.z);return;}
    // v63 — Directional detection. Vision cone (forward 150° arc) + hearing
    // radius (1.5u omnidirectional). Sight is modulated by detectReduce buffs
    // and sneak; hearing is not. LOS check (step-cast for walls) added — the
    // zone previously had no LOS check, so enemies detected through walls.
    const _inWorld=activeZoneId==='world';
    if(_hasBuff('vanish')){e.alert=false;e._agg=false;} // S322 — Shadowcap's veil in the open world as underground
    const _blind=typeof blindTick==='function'&&blindTick(e); /* S1627 — Dorcha: a blind foe loses you until it ends */
    const _ward=typeof solasWards==='function'&&solasWards(e); /* S1349 — Solas's gift */
    e._calm=_ward||(typeof beastAtPeace==='function'&&beastAtPeace(e));if(e._calm){e.alert=false;e._agg=false;}if(e._calm&&!_ward&&typeof cloakTurnAway==='function')cloakTurnAway(e,()=>canSeePlayer(e,dist,_inWorld?20:9)); /* S777 — the Wolf-Mother's Cloak: wolves, bears and spiders leave you alone unless you strike first */
    /* S634 — a coward running for help or a kiter at range (_flee, _agg) is driven by tickBehaviours (85-world-sea.js), which takes it out of alert; seeing you here put it back each frame, and at the faster chase it ran at you between steps of its flight */
    if(!e.alert && !e._flee && !e._agg && !_hasBuff('vanish') && !_blind && !e._calm && canSeePlayer(e, dist, _inWorld?20:9)){ // v80 S135 — the open country sees further; S634 — 15 → 20 (#190 A)
      let los = true;const _losSolid=(_inWorld&&typeof WORLD!=='undefined'&&WORLD.camSolid)?WORLD.camSolid:currentZoneSolid; // trunks and posts don't hide you
      for(let t = 0.15; t < 0.9; t += 0.15){
        const tx = e.x + (T.x - e.x) * t, tz = e.z + (T.z - e.z) * t;
        if(_losSolid(tx, tz)){ los = false; break; }
      }
      if(los){ e.alert = true; alertPack(e, _inWorld?16:10); }
    }
    if(_inWorld&&e._site)foeSiteWake(e); /* S3096 — #2509 A: a camp wakes whole */
    if(e.alert && dist > (_inWorld?30:18) && !(_inWorld&&e._site&&foeSiteFight(e,30))) e.alert = false; /* S3096 — a site's far foe fights on while one of its own is near you */
    // v61c2 — Bosses are ALWAYS alert. The fight starts on entry and doesn't
    // soft-disengage if the player kites past 18u. Ashenmoor's village square
    // is small enough this rarely matters in practice, but explicit here so
    // the boss doesn't go back to "wandering near home" if the player runs.
    if(e.isBoss) e.alert = true;
    if(!e.alert){
      if(typeof foeLookStep==='function'&&foeLookStep(e,dt,false))return; /* S2781 — gone to look at an arrow's noise */
      if(e._beat&&typeof patrolStep==='function'&&patrolStep(e,dt))return; /* S2069 — a garrison's patrol on its beat (87-world-quests.js) */
      // Wander near home
      e.walkT+=dt*.5;
      const wx=e.homeX+Math.sin(e.walkT*.4)*3,wz=e.homeZ+Math.cos(e.walkT*.4)*3;
      const dx2=wx-e.x,dz2=wz-e.z,wd=Math.hypot(dx2,dz2)||1;
      const step=e.spd*.3*dt*foeFootMult(e); /* S2475 — the ground underfoot */
      const nx=e.x+dx2/wd*step,nz=e.z+dz2/wd*step;
      if(!e._agg&&!currentZoneSolid(nx,nz)){e.x=nx;e.z=nz;} /* S2845 — a kiting archer is moved by tickBehaviours alone: this wander drifted it home under its draw */
      const ety=foeY(e);
      e.mesh.position.set(e.x,ety,e.z);e.el.position.set(e.x,ety+.8,e.z);
      /* S628 — it faces the way it walks, and looks that way: the body stood at its spawn's turn and the sight cone at a random one, as the dungeon's wander (90-main.js) already turns both */
      if(!e.isBoss&&!e._agg){e.combatYaw=Math.atan2(dx2,dz2);e.mesh.lookAt(e.x+dx2/wd,ety,e.z+dz2/wd);}
      return;
    }
    if(bossPhaseTick(e,now)){const ety=foeY(e);e.mesh.position.set(e.x,ety,e.z);e.el.position.set(e.x,ety+.8,e.z);foeFace(e,T,ety);return;} /* S2865 — it rears or stands open (BOSS_PHASES, 74-strikes.js) */
    if(e.dragon){dragonTurn(e,T,dt);if(tickTailSweep(e,dt,now,currentZoneSolid)){const ety=foeY(e);e.mesh.position.set(e.x,ety,e.z);e.el.position.set(e.x,ety+.8,e.z);foeFace(e,T,ety);return;}} /* S2935 — a dragon turns at 90° a second, and sweeps its back with its tail (74-strikes.js) */
    // Chase player
    let dx2=T.x-e.x,dz2=T.z-e.z,d=Math.hypot(dx2,dz2)||1;
    const _fr = foeReach(e); /* S1041 — F2b: where its tell starts and how far its blow reaches, hull to hull (foeReach, 74-strikes.js); it still closes to 1.0, inside your shove */
    const _stopDist = e.isBoss ? Math.max(1.5, (e.bossDef.biteRange||2.0)-1.0) : foeHoldDist(e,false,1.0); /* S2659 — it holds where its tell starts, not at 1.0 */
    const _archer=/Archer|Slinger/.test(e.name||'')&&!e._knife;let _flk=false; /* S2845 — with its knife out (archerStep, 74-strikes.js) it fights as a blade */ /* S2843 — heading for its flank point, d is the way there, not to you */
    if(_archer){ // v80 S135 — archers keep 6–13u, back off when you close, and shoot
      e.arrowCd=(e.arrowCd||0)-dt;
      let want=0;if(d<6)want=-1;else if(d>13)want=1;
      if(want!==0){const step=e.spd*dt*(want<0?1.2:1)*foeFootMult(e);const nx=e.x+dx2/d*step*want,nz=e.z+dz2/d*step*want;if(!currentZoneSolid(nx,nz)){e.x=nx;e.z=nz;}}
      if(e.alert&&d>=3&&d<=17&&e.arrowCd<=0&&e.telegraphT<=0&&foeShotOk(e,ZE)){let los=true;const _ls=(activeZoneId==='world'&&typeof WORLD!=='undefined'&&WORLD.camSolid)?WORLD.camSolid:currentZoneSolid;for(let t=.1;t<.95;t+=.15){if(_ls(e.x+dx2*t,e.z+dz2*t)){los=false;break;}}
        if(los){e.arrowCd=2.2+foeRand(e)*.8;fireZoneArrow(e,sc);foeLoosed(e);}} /* S2843 — 2 shooting at you, 0.8 s apart (foeShotOk) */
    } else if(e.alert&&!e.isBoss){ // v80 S135 — a pack spreads: each takes an angle around you instead of queueing on one line
      const packN=ZE.filter(o=>!o.dead&&o.alert&&o!==e&&Math.hypot(o.x-e.x,o.z-e.z)<14).length;
      if(packN>0&&!(foeIsFlanker(e)&&typeof T.yaw==='number'&&!foeBehindClaim(e,T,ZE))){if(e._flank==null)e._flank=(foeRand(e)<.5?-1:1)*(.5+foeRand(e)*.8);const base=Math.atan2(dz2,dx2);const r=Math.max(_stopDist+.3,Math.min(d-.2,2.6));const tx=T.x-Math.cos(base+e._flank)*r,tz=T.z-Math.sin(base+e._flank)*r;const fdx=tx-e.x,fdz=tz-e.z,fd=Math.hypot(fdx,fdz);if(fd>.4&&d>_stopDist+.6){dx2=fdx;dz2=fdz;d=fd;_flk=true;}} /* S2851 — a beast not holding your back comes straight in: the flank point curved it round behind you in its tell */
    }
    const _gs=!_archer&&e.alert&&!(e.telegraphT>0)?foeGuardSpot(e,T,ZE):null; /* S2851 — a defender stands between you and its archer (74-strikes.js) */
    const _wait=!_archer&&!_gs&&e.alert&&!e.isBoss&&!(e.telegraphT>0)&&!foeTurnOpen(e,ZE); /* S2843 — no turn free: it holds the ring, 3.5–5 m round you (foeRingStep) */
    if(_gs){const gx=_gs.x-e.x,gz=_gs.z-e.z,gd=Math.hypot(gx,gz);if(gd>.05){const step=Math.min(gd,(e.spd||1.2)*foeFootMult(e)*dt),nx=e.x+gx/gd*step,nz=e.z+gz/gd*step;if(!currentZoneSolid(nx,nz)){e.x=nx;e.z=nz;}else foeSlide(e,gx/gd,gz/gd,step);}} /* at its walk */
    else if(_wait){const st=foeRingStep(e,T,dt,chaseSpeed(e)*foeFootMult(e),ZE),nx=e.x+st[0],nz=e.z+st[1];if(!currentZoneSolid(nx,nz)){e.x=nx;e.z=nz;}else{const sl=Math.hypot(st[0],st[1]);if(sl>1e-6)foeSlide(e,st[0]/sl,st[1]/sl,sl);}}
    else if(!_archer&&(_flk||d>_stopDist)&&e._windup==null){ /* S2843 — a flank point nearer than its stand stalled it: 1 Bandit in 4 never closed */ /* S634 — a boss winding up its heavy (85-world-sea.js) holds its ground, so a step clear stays clear at the faster chase */
      const step=Math.min(_flk?d:1e9,(e.alert&&!e.isBoss?chaseSpeed(e):e.spd)*foeFootMult(e)*dt); /* S2475 — snow and mud slow the chase as the flight */ // alert, they come at a run (S634: near your walk)
      const nx=e.x+dx2/d*step,nz=e.z+dz2/d*step;
      if(foeDetourStep(e,step)){} /* S2888 — a detour round a pocket is held before the straight step */
      else if(!currentZoneSolid(nx,nz)){e.x=nx;e.z=nz;}else foeSlide(e,dx2/d,dz2/d,step);
    }
    const _gy=foeY(e);e.mesh.position.set(e.x,_gy,e.z);
    foeFace(e,T,_gy); /* S2935 — a dragon by its own facing */
    // v63 — Live-update combatYaw only when NOT mid-attack. The visual mesh
    // turret tracks the player every frame, but combat facing freezes during
    // windup (telegraphT > 0) and recovery (atkCd > 0) — the player can
    // sidestep their swing and circle into the back arc during those windows.
    // Idle alert state keeps facing live: no back available to attack head-on.
    if(e.telegraphT <= 0 && e.atkCd <= 0 && !e.dragon){ /* S2935 — a dragon's turns at its own rate (dragonTurn) */
      e.combatYaw = Math.atan2(T.x - e.x, T.z - e.z);
    }
    e.el.position.set(e.x,_gy+.8,e.z);
    e.hpFg.scale.x=e.hp/e.maxHp;
    e.hpFg.position.x=(e.hp/e.maxHp-1)*.275;
    if(e.hp<e.maxHp&&e.hpBg&&!e.hpBg.visible){e.hpBg.visible=true;e.hpFg.visible=true;} // v80 — show once hurt
    // Attack — now gated by telegraph. Winds up, pulses emissive red, then strikes.
    e.atkCd-=dt;
    if(e.telegraphT>0){
      e.telegraphT -= dt;
      const p = 1 - Math.max(0, e.telegraphT) / (e.telegraphMax||0.35);
      telegraphPulse(e, p);
      if(e.telegraphT<=0){
        e.telegraphT = 0;
        telegraphReset(e);
        // Strike — re-check range (whiff if player stepped out of the wind-up bubble).
        // v61l: delegates to executeStrike (shared with dungeon) so parry/late-block/
        // unblocked branches all work in zone combat. Previously the zone path applied
        // straight damage with no `blocking` check — right-click drained stamina but
        // didn't reduce damage.
        // v61c2 — bosses use a per-boss biteRange (Faolchú: 2.0u, vs the
        // 1.4u default). Bigger creature, longer reach. Damage roll
        // unchanged — boss damage tuning lives in BOSSES.dmg.
        e.atkCd=e.atkSpd;
        // v61c3 — Boss-specific strike sound. Fires regardless of hit/whiff
        // because the bite motion happens either way; the player sees jaws
        // close and should hear the snap. Layered with the player-hurt
        // sound (from executeStrike) on a successful land — they reinforce
        // each other without muddying.
        if(e.isBoss && e.bossId==='faolchu' && typeof sndFaolchuBite==='function'){
          sndFaolchuBite();
        }
        if(_fr.lunge&&e._string!==2&&foeLunge(e,currentZoneSolid)>0){const _ly=foeY(e);e.mesh.position.set(e.x,_ly,e.z);e.el.position.set(e.x,_ly+.8,e.z);} /* S1041 — the wolf leaps at the bite */
        if(strikeReaches(e)){
          executeStrike(e, foeBlow(e), now); // S940 — the blow from the attack table, armour as a share
        } else {
          e._heavy = false;
          sndSwing();
        }
        foeStringNext(e); /* S1162 — the string's second blow: the snap, no second leap; the stamp all round */
        foeTurnStruck(e); /* S2843 — its turn ends 0.6 s after the recovery */
      }
    } else if(dist<_fr.engage && e.atkCd<=0 && !_wait && (!_gs||(dist<=FOE_ROLES.close&&foeTurnOpen(e,ZE))) && (!e.dragon||dragonFacesFor(e,T))){ /* S2935 — a dragon bites only what is in front of it */ /* S2851 — a defender takes its turn only with you within 2 m */ /* S1041 — F2b: where the tell starts, hull to hull for the sheet's families; a boss's bite its biteRange less its snout */
      // v61c2 — bosses use bossDef.telegraphBase (0.6s for Faolchú) scaled
      // by the current phase's telegraphMult (1.0 / 0.85 / 0.55) so the
      // wind-up shortens as HP drops — Phase 3 reads as frenzy.
      if(e.isBoss && e.bossDef){
        const phases = e.bossDef.phases || [];
        const ph = phases.find(p=>p.id===e.phaseId) || phases[0] || {telegraphMult:1.0};
        e.telegraphMax = Math.max(TELL_MIN, (e.bossDef.telegraphBase||0.6) * (bossPhased(e)?bossTellMult(e):(ph.telegraphMult||1.0))); // S282 — no tell under 0.45 s, the frenzy included; S2865 — ×0.9 a phase (BOSS_PHASES)
      } else {
        e.telegraphMax = foeWindUp(e); // S1136 — one in four heavy, for the families with a heavy row
      }
      e.telegraphT = e.telegraphMax;
      foeTurnTake(e); /* S2843 — the tell starts its turn */
      // v63 — Stamp combatYaw at windup start. The enemy's mesh.lookAt
      // continues to track the player for the visual turret feel, but
      // combatYaw freezes here — captures the direction toward the player
      // at the moment of commitment. Backstab tests against this stored
      // value, giving the player a window to sidestep the swing and
      // strike from the flank/rear during windup + recovery.
      if(!e.dragon)e.combatYaw = Math.atan2(T.x - e.x, T.z - e.z); /* S2935 — a dragon bites along its own facing */
      // v61c3 — Boss-specific telegraph sound. The Faolchú gets a
      // descending growl-scream replacing the generic chirp; signals to
      // the player that this is not a regular enemy wind-up.
      if(e.isBoss && e.bossId==='faolchu' && typeof sndFaolchuGrowl==='function'){
        foeTellCue(e,sndFaolchuGrowl);
      } else {
        foeTellCue(e); /* S2851 — from outside your view, the heavier cue (74-strikes.js) */
      }
    }
  });
}

// v61c2 — Boss healthbar HUD tick. Reads the active boss out of ZE (only
// one alive boss at a time in current design) and updates the top-of-screen
// bar's width + phase color class. Hides the HUD when no boss is present
// or the boss is dead.
//
// Called from the main render loop alongside tickZoneEnemies. Cheap — one
// ZE.find per frame plus a single style mutation when the bar value changed.
// The find returns null in 99%+ of frames over the course of a playthrough
// (one fight per character, ~3 minutes), so the perf impact is negligible.
function tickBossHud(){
  const hud = document.getElementById('bossHpHud');
  if(!hud) return;
  // Find the first alive boss in ZE. Multi-boss support is forward-compat
  // — for Session A there's only the Faolchú in burned Ashenmoor.
  // S732 — below ground the bar reads the cavern's own foes on your floor, never the world's (the critic's s572: the crag's bear
  // came down both floors at 100% and the master's bar never showed); in a room of another kind there is no boss
  const dun=activeZoneId==='dungeon',under=dun||((typeof lid!=='undefined')&&lid!=='overworld'); /* S738 — a dungeon is read from the zone, not from lid: a portal without an id left lid undefined and the floor unchecked */
  let boss = (!under && typeof ZE!=='undefined' && ZE)
               ? ZE.find(e=>e && e.isBoss && !e.dead && !e.locked && (activeZoneId!=='world' || (e.alert && Math.hypot(e.x-px,e.z-pz)<40))) // S270 — in the world, only a boss that is on you
               : null;
  if(!boss){ // v80 — lair beasts, captains, wyrms, and the masters below: the nearest alert boss within 40u
    const L=dun?(typeof ENEMIES!=='undefined'?ENEMIES:[]):under?[]:(activeZoneId==='world')?((ZONES.world&&ZONES.world.enemies)||[]):(typeof ENEMIES!=='undefined'?ENEMIES:[]);let bd=40;for(const e of L){if(!e||e.dead||!(e.boss||e.isBoss)||!(e.alert||e._agg))continue;if(dun&&(e.floor||1)!==(typeof currentFloor!=='undefined'?currentFloor:1))continue;const d=Math.hypot(e.x-px,e.z-pz);if(d<bd){bd=d;boss=e;}}if(boss&&!boss.displayName)boss.displayName=boss.name;}
  if(!boss){
    if(hud.style.display !== 'none') hud.style.display = 'none';
    return;
  }
  if(hud.style.display !== 'block') hud.style.display = 'block';
  const nameEl = document.getElementById('bossHpName');
  if(nameEl && nameEl.textContent !== boss.displayName) nameEl.textContent = boss.displayName;
  const fill = document.getElementById('bossHpFill');
  if(!fill) return;
  const frac = Math.max(0, Math.min(1, boss.hp / boss.maxHp));
  fill.style.width = (frac * 100) + '%';
  // Phase color class — set based on the boss's current phaseId so the
  // class transition matches the in-engine phase machine in tickZoneEnemies.
  // Fallback to HP fraction if phaseId isn't set (defensive).
  const ph = boss.phaseId || (bossPhased(boss) ? (boss._phase||bossPhaseOf(boss)) : (frac > 0.66 ? 1 : frac > 0.33 ? 2 : 3)); /* S2865 — a master's and a dragon's by BOSS_PHASES */
  fill.classList.remove('ph2','ph3');
  if(ph===2) fill.classList.add('ph2');
  else if(ph===3) fill.classList.add('ph3');
}

function tickZoneBalls(dt,sc){
  for(let i=ZB.length-1;i>=0;i--){
    const fb=ZB[i];
    // v64.2 — Arrows have their own motion + collision pipeline (gravity,
    // sub-stepped geometry-stick, orientation tracking). Handled before the
    // generic spell motion. Returns 'expired' (despawn), 'stuck-geom' or
    // 'stuck-enemy' (skip enemy collision this frame), or 'flying' (proceed
    // to enemy-hit check below).
    if(fb.userData.isArrow){
      const arrowState = tickArrowMotion(fb, dt, /*isOW=*/true);
      if(arrowState === 'expired'){
        // Stuck-enemy arrows have body as parent (not sc directly), so
        // sc.remove(fb) is a no-op for them — they'll be cleaned up by
        // the body's despawn or via the parent pointer. Stuck-geom arrows
        // sit in sc; this remove handles them. In-flight expiration also
        // sits in sc.
        if(fb.parent) fb.parent.remove(fb);
        ZB.splice(i,1);
        continue;
      }
      if(arrowState === 'stuck-geom' || arrowState === 'stuck-enemy'){
        // Planted — skip both spell motion and enemy collision. The arrow
        // remains in ZB so its lifetime ticks down on subsequent frames.
        continue;
      }
      // Else 'flying' — fall through to the arrow-vs-enemy branch below
      // (which is the existing v64 ZE collision block). The generic spell
      // motion block immediately below is skipped via the early branch
      // structure: arrows never reach the spell-motion line because we
      // jump straight to the enemy-check below.
    } else {
      fb.userData.life-=dt;
      fb.position.x+=fb.userData.vx*dt;
      fb.position.y+=(fb.userData.vy||0)*dt;
      fb.position.z+=fb.userData.vz*dt;
      // Mastery halo: orbit spin + subtle tilt wobble
      if(fb.userData._halo){
        fb.userData._halo.rotation.z+=dt*6;
        fb.userData._halo.rotation.y=Math.sin(performance.now()*0.004)*0.25;
      }
      // End-of-flight: life expired OR hit geometry (wall, ground).
      // Caor Mastery (Living Ember) detonates on solid contact of either kind — stone, earth, floor, hillside all count.
      // Life expiry does NOT detonate — an ember that runs out of energy mid-air fizzles; only physical impact blasts.
      {
        const hitWall=currentZoneSolid(fb.position.x,fb.position.z);
        const groundY=activeTerrainH(fb.position.x,fb.position.z);
        const hitGround=fb.position.y<=groundY;
        if(fb.userData.life<=0||hitWall||hitGround){
          if((hitWall||hitGround) && fb.userData.spell && fb.userData.spell.id==='caor' && fb.userData.tier===3){
            // Snap blast Y to ground + small offset so the ring sits on the surface rather than clipping below it
            const blastY = hitGround ? groundY+0.1 : fb.position.y;
            triggerCaorBlast(sc, fb.position.x, blastY, fb.position.z, fb.userData.spell, fb.userData.tier, true);
          }
          sc.remove(fb);ZB.splice(i,1);continue;
        }
      }
    }
    // v61c4 — Boss-fired projectiles: check player collision instead of
    // ZE collision, and apply damage to the player. Mirrors the dungeon-
    // side enemy-orb path. Runs BEFORE the player-spell-vs-enemy block
    // so a boss orb can't accidentally damage the boss itself if its
    // path crossed the boss's body center.
    if(!fb.userData.fromBoss&&typeof serpentTakes==='function'&&serpentTakes(fb)){if(fb.parent)fb.parent.remove(fb);ZB.splice(i,1);continue;} /* S2656 — the sea serpent's head */
    if(fb.userData.fromBoss){
      // Player collision sphere — ~0.7u radius, similar to the enemy
      // collision used by player projectiles. Y is checked loosely since
      // the orb travels horizontally and the player's "body" is roughly
      // 0.6 to 1.7 above ground.
      const ddP = Math.hypot(fb.position.x-px, fb.position.z-pz);
      const playerHitR = 0.75;
      if(ddP < playerHitR && !rollUntouchable(performance.now()/1000)){ // S283 — a roll takes you through the fire
        const baseDmg = fb.userData.dmg || 20;
        const def2 = _armour();
        const dmgReduceMult = _wardMult()*_magicResist();
        // v61c7 — Magic block path. Distinct from physical block rates:
        //   shield: 40% reduction (down from 65% for physical) — shields
        //          don't fully stop fire/magic, lore-fits the seam-fire
        //   bare:   15% reduction (down from 35%) — bare hands against
        //          fire is mostly a token gesture
        // Future: shields can override via sh.magicBlock property; default
        // 0.40 if not specified.
        const sh = EQ.offhand;
        const hasShield = sh && sh.shieldType==='shield';
        const _resolveMult = resolveBlockMult(); // S1047 — 1% a Resolve point
        let finalDmg;
        if(blocking){
          const magicReduction = _blockBoost(hasShield ? (sh.magicBlock||0.40) : 0.15);
          finalDmg = Math.max(1, Math.round(baseDmg * (1-magicReduction) * dmgReduceMult) - Math.floor(def2*0.3));
          // v61c7 — Stamina cost = absorbed * Resolve mult, mirroring the
          // late-block formula in executeStrike. Less than physical block
          // because absorbed is smaller (less damage was reduced).
          const absorbed = baseDmg - finalDmg;
          const magicBlockStamCost = Math.max(1, Math.round(absorbed * _resolveMult));
          stamina = Math.max(0, stamina - magicBlockStamCost);
          if(stamina===0){ staminaCD = 2; lvAct.staminaDepleted++; }
          sndBlock();
        } else {
          finalDmg = Math.max(1, Math.round(baseDmg * dmgReduceMult) - Math.floor(def2*0.3));
          sndPlayerHurt();
        }
        finalDmg = challengeTaken(finalDmg); /* S684 — the challenge (her fire never went through _warded) */
        PHP = Math.max(0, PHP-finalDmg);
        hurtT = .4;
        lvAct.damageTaken += finalDmg;armourUse();
        lastHitT = performance.now()/1000;
        if(PHP<=0 && !dead) playerDead();
        sc.remove(fb); ZB.splice(i,1);
        continue;
      }
      // No player hit and orb still has life — let the next iteration tick.
      continue;
    }
    // v64 — Arrow vs enemy. Arrows use applyMeleeDamage (the canonical
    // physical-damage pipeline; pierce-type lands here just like a melee
    // hit). Arrow is single-target, despawns on first contact. Backstab is
    // NOT applied to arrow hits — bow play doesn't have the positional
    // commitment loop melee does (Session 4 will revisit if archery
    // backstab feels missing). Posture drain applied at the normal melee
    // amount so a bow build can still posture-break enemies.
    if(fb.userData.isArrow){
      let arrowHit = false;
      ZE.forEach(e=>{
        if(arrowHit || e.dead || e.locked || fb.userData.passed===e) return;
        if(Math.hypot(fb.position.x-e.x, fb.position.z-e.z) < ARROW_HIT_RADIUS && !wildArrowMisses(e, fb.position.y)){ /* S1711 — a bird aloft is struck only at its height */
          arrowHit = true;
          const _thru = arrowPasses(fb.userData, e); /* S982 — Through: the arrow flies on past this one */
          // Reach into the arrow's pre-rolled rawDmg and route through the
          // resist pipeline. wType is stamped on the arrow at fire time
          // (typically 'pierce'; silver/broadhead arrows override).
          const _savedWType = e._tmpWType;
          // applyMeleeDamage reads wType from EQ.weapon; we want it to use
          // the arrow's resolved wType instead. The cleanest path is to
          // pass via a per-call override. Inline the resist logic here to
          // avoid widening applyMeleeDamage's signature for one caller.
          const _ad = arrowDealt(fb.userData, e); /* S2777 — the head by purpose (arrowDealt, 62-actions.js): the roll, the resist, the def */
          const wt = _ad.wt, resistMult = _ad.resistMult;
          let dmg = _ad.dmg;
          dmg = challengeDealt(dmg); /* S684 — the challenge */
          if(e.alert)skillUse('bow',1,e); /* S941 — an arrow on an alert foe */
          e.hp = Math.max(0, e.hp - dmg);
          e.alert = true;
          if(e.hpFg){ e.hpFg.scale.x = e.hp/e.maxHp; e.hpFg.position.x = (e.hp/e.maxHp-1)*.275; }
          sndHitEnemy((typeof wType!=='undefined'?wType:(typeof wt!=='undefined'?wt:undefined)),((typeof physResistMult!=='undefined'&&physResistMult<.8)||(typeof resistMult!=='undefined'&&resistMult<.8)));
          // Posture drain — arrows deal normal-melee posture drain (not
          // power-attack; that's the melee commitment loop's reward).
          if(e.hp>0 && typeof e.posture==='number' && !isStaggered(e)){
            const broke = applyPostureDamage(e, POSTURE_DRAIN_NORMAL, performance.now()/1000);
            if(broke){
              staggered.push({e, t: POSTURE_BREAK_STUN});
              const body = enemyBodyMesh(e);
              const m = body && body.material;
              if(m && m.emissive){ m.emissive.setHex(0xffaa00); setTimeout(()=>{ if(m && m.emissive) m.emissive.setHex(0); }, 220); }
              showMsg(`💥 ${e.name} staggered!`, '#ffcc66');
            }
          }
          // Resist tag (Weak!/Resisted/etc.) — synthetic info object for dmgTag.
          const tagInfo = {dmg, resistMult, wType:wt, crit:false, backstab:false, defPierced:_ad.defPierced};
          arrowRider(fb.userData, e, dmg); /* S2777 — the head's bleed, burn or slow */
          dmgNum(e,dmg,tagInfo); /* S761 — #198 A */
          if(e.hp<=0){
            // Kill — route through the same kill path as melee. zone kill
            // path uses killZoneEnemy. The arrow is removed cleanly because
            // the enemy body it would stick into is about to be despawned
            // by the kill path anyway (despawn-with-corpse canon).
            const _killTag = ` (ARROW)${dmgTag(tagInfo, e)}`;
            if(typeof killZoneEnemy === 'function') killZoneEnemy(e, sc, _killTag);
            else { e.dead = true; }
            if(!_thru){ sc.remove(fb); ZB.splice(i,1); }
          } else {
            // v64.2 — Stick the arrow into the enemy body. The body mesh
            // becomes the arrow's parent so it follows movement/rotation.
            // The arrow stays in ZB (not removed from the array) so its
            // stuckLife counts down on subsequent frames via tickArrowMotion.
            const body = enemyBodyMesh(e);
            if(!_thru) _stickArrowToEnemy(fb, body, sc);
          }
        }
      });
      if(arrowHit) continue;
      // Arrow missed all enemies this frame — let it keep flying.
      continue;
    }
    // Caor — Living Ember (Mastery): blast on first enemy contact. Detects any enemy in hit radius
    // and detonates at the projectile's current position, damaging all enemies within BLAST_R of impact.
    if(fb.userData.spell && fb.userData.spell.id==='caor' && fb.userData.tier===3){
      let contact=false;
      for(const e of ZE){
        if(e.dead||e.locked)continue;
        if(Math.hypot(fb.position.x-e.x,fb.position.z-e.z)<.7){contact=true;break;}
      }
      if(contact){
        triggerCaorBlast(sc, fb.position.x, fb.position.y, fb.position.z, fb.userData.spell, fb.userData.tier, true);
        sc.remove(fb);ZB.splice(i,1);continue;
      }
    }
    ZE.forEach(e=>{
      if(e.dead||e.locked)return;
      if(Math.hypot(fb.position.x-e.x,fb.position.z-e.z)<.7){
        const sp=fb.userData.spell||SPELLS[0];
        const tier=fb.userData.tier||1;
        if(sp.status){statusBolt(e,sp,tier,fb.userData.rider);sc.remove(fb);ZB.splice(i,1);return;} /* S1610 — a status bolt (Fréamh) deals nothing */
        const info=applySpellDamage(e, sp, tier);
        const dmg=info.dmg;
        e.hp=Math.max(0,e.hp-dmg);e.alert=true;
        if(fb.userData.rider)riderHit(e,fb.userData.rider,dmg); /* S1602 — the joined word's rider */
        if(sp.id==='tintreach')tintreachLeap(e,sp,tier); /* S1606 — the leap */
        if(sp.school==='gaoth')gaothKnock(e); /* S1626 — Gaoth 100 */
        if(sp.school==='solas')solasStagger(e); /* S1659 — Solas 100 */
        // Sioc — freeze on hit. Mastery stacks up to 4.5s, lower tiers refresh to 1.5s.
        // Brings zone parity with dungeon hit handler (pre-v35 Sioc stagger worked in dungeons only).
        if(sp.id==='sioc'){
          const existing=staggered.find(s=>s.e===e);
          if(existing){
            if(tier===3){ existing.t=Math.min(4.5, existing.t+1.5); showMsg(`❄️ Still-Winter's Touch deepens (${existing.t.toFixed(1)}s)`,'#aaddff'); }
            else existing.t=Math.max(existing.t, 1.5);
          } else {
            staggered.push({e,t:1.5});
          }
          uisceChill(e,(staggered.find(s=>s.e===e)||{t:1.5}).t); /* S1659 — the freeze, for Uisce 100 */
        }
        // Solas-Gheal — Morning's-First-Word (Mastery): heals caster on kill.
        if(e.hp<=0 && sp.id==='solas_gheal' && tier===3){
          const healAmt=Math.round(effMaxHP()*0.15);
          PHP=Math.min(effMaxHP(), PHP+healAmt);
          showMsg(`✨ Morning's-First-Word — +${healAmt} HP`,'#aaffaa');
        }
        dmgNum(e,dmg,info); /* S761 — #198 A: the number, not the line */
        if(e.hp<=0)killZoneEnemy(e,sc,dmgTag(info,e));
        sc.remove(fb);ZB.splice(i,1);
      }
    });
  }
}

// Loot drop chance — based on fortune attribute and enemy difficulty (hp as proxy for rarity)
// Base 35% chance, fortune adds up to +25%, harder enemies add up to +20%
function lootDropChance(e){
  const fortuneBonus=(ATTRS.fortune||0)*0.01; // S953 — +1% per fortune point (was 2.5%), the attributes at ≤1%
  const hpRatio=Math.min(1,(e.maxHp||e.hp||20)/90); // scales 0→1 from weakest to golem
  const diffBonus=hpRatio*0.20;
  return Math.min(0.85,0.35+fortuneBonus+diffBonus);
}

// S634 — Michael's A on #190: an alert foe in the open chases at 85–110% of your walk (3.83), so walking away fails and a
// sprint (4.69) escapes slowly. Its own speed places it on that scale: the slowest of the table (a Forest Troll, 0.7) at
// 85%, the beasts (a Wolf 1.6, an Ash Hound or Dire Wolf 1.9) near the top, 2.0 and over at 110%. Bosses keep their own.
const CHASE_WALK=3.83, CHASE_LO=.85, CHASE_HI=1.10, CHASE_SPD_LO=.7, CHASE_SPD_HI=2.0;
function chaseSpeed(e,lo=CHASE_SPD_LO,hi=CHASE_SPD_HI,sp){const s=sp!=null?sp:(e.spd==null?1:e.spd);if(!(s>0))return 0;const k=Math.max(0,Math.min(1,(s-lo)/(hi-lo)));return CHASE_WALK*(CHASE_LO+(CHASE_HI-CHASE_LO)*k)*(typeof foeSlowMult==='function'?foeSlowMult(e):1);} /* S1483 — a poison's Slow */ /* a foe held at speed 0 stays held */
// S635 — underground the same band, placed on the dungeon's own table: a Golem (0.42) at 85%, a Goblin (2.02) at 110%. It reads
// the def's speed (rankSpd), not the speed the difficulty scaled, so a very hard dungeon's goblins stay at 110% of your walk.
const DCHASE_SPD_LO=.42, DCHASE_SPD_HI=2.02;
function dungeonChaseSpeed(e){if(!(e.spd>0))return 0;return chaseSpeed(e,DCHASE_SPD_LO,DCHASE_SPD_HI,e.rankSpd!=null?e.rankSpd:e.spd);}
// S697 — a foe as the log names it: a named one bare (a lair's beast or master, a wyrm, a duel's rival: *slew Carrigowen the
// Marsh Hag*, not *slew a Carrigowen the Marsh Hag*), the rest with *a* or *an* as the word begins (*an Ogre*).
function foeLogName(e){const n=String((e&&e.name)||'');if(e&&(e.boss||e.master||e.lair||e._duel||e.named)||/ — | the /.test(n))return n;return (/^[aeiou]/i.test(n)?'an ':'a ')+n;}
function killZoneEnemy(e,sc,tag=''){
  if(e._duel&&typeof WORLD!=='undefined'&&WORLD.duelKill&&WORLD.duelKill(e))return; /* S373 — Rowe yields before she falls */
  if(typeof WORLD!=='undefined'&&!e._guildCounted){e._guildCounted=true;WORLD.guild.onKill(e,'zone');} // v80 S12
  e.dead=true;unstagger(e);
  if(e._guard&&typeof WORLD!=='undefined'&&WORLD.guardKilled)try{WORLD.guardKilled(e);}catch(err){} // S157
  sndEnemyDeath();kills++;lvAct.kills++;xp+=Math.round(e.xpVal*_buffMult('xpBoost',1));chkLvl();
  const firstKill=!seenEnemyTypes.has(e.name);
  if(firstKill){seenEnemyTypes.add(e.name);addLog('⚔','First blood — slew '+foeLogName(e));}
  // Corpse system — unified with dungeon via the same loot panel. Mesh slumps + tints; glow+spark mark the body.
  const groundH=e._fy!=null&&isInterior()?(x,z)=>footholdY(x,z,e._fy,0):foeGroundFn(e); /* S2361 — on a bridge's deck, the deck; S1439 — a guard killed upstairs falls on his own floor */
  const terrainY = e.swim&&activeZoneId==='world'?SEA_Y-.15:typeof activeTerrainH==='function' ? groundH(e.x,e.z) : 0; /* S1759 — a struck trout floats up to the surface */
  // S419 — a people-bodied foe falls as a ragdoll on the ground (Michael's C on #102); the rest slump as before
  if(typeof parryFlashEnd==='function')parryFlashEnd(e); /* S564 — a foe killed while parried falls in its own colours */
  if(!(typeof ragdollFoe==='function'&&ragdollFoe(e,tag,groundH,activeZoneId==='world'&&typeof WORLD!=='undefined'?(WORLD.deckSolid&&WORLD.deckSolid(e))||WORLD.solidAt:null))){
  e.mesh.rotation.z=Math.PI/2;
  e.mesh.position.set(e.x, terrainY+0.15, e.z);}
  e.mesh.traverse(c=>{if(c.isMesh&&c.material){c.material=c.material.clone();c.material.color.multiplyScalar(.35);if(c.material.emissive&&c.material.emissive.getHex()===0xffaa00)c.material.emissive.setHex(0);}}); /* S626 — a guard-break flash still on at the kill: its timer clears the old material, not this clone */
  // Hide HP bar
  if(e.hpFg){e.hpFg.visible=false;if(e.hpFg.parent)e.hpFg.parent.children.forEach(c=>{if(c.geometry&&c.geometry.type==='PlaneGeometry')c.visible=false;});}
  // Loot glow + spark (scene-aware — uses the scene the enemy was added to)
  // v61c8 — Loot indicator height. Was a flat 0.55u above terrain, which
  // tucked the spark INSIDE the boss's slumped corpse mesh. The Faolchú is
  // scale 1.85; rotated 90° on Z (corpse pose), the body's vertical extent
  // reaches ~0.82u — the yellow loot glow at 0.55u sat buried under it.
  // Bosses get 2.2u so the spark floats clearly above the silhouette;
  // regular zone enemies stay at 0.55u.
  // v61d0 — Bumped from 1.6u to 2.2u after playtest reported the indicator
  // still wasn't reliably visible. Boss aura light at intensity 2.2 / range
  // 9 was visually competing with the loot spark; raising it clears the
  // glow envelope and reads as "above the body" rather than "in the body."
  const lootY = terrainY + (e.isBoss ? 2.2 : 0.55);
  const lootGl = new THREE.PointLight(0xffcc44, 1.2, 3);
  lootGl.position.set(e.x, lootY, e.z);
  sc.add(lootGl);
  const lootSparkTmpl = (typeof SPELL_ORB_TEMPLATES!=='undefined') ? SPELL_ORB_TEMPLATES['lootSpark'] : null;
  const lootSpark = lootSparkTmpl ? lootSparkTmpl.clone() : new THREE.Mesh(new THREE.SphereGeometry(.06,5,5), new THREE.MeshBasicMaterial({color:0xffdd66}));
  lootSpark.position.set(e.x, lootY, e.z);
  sc.add(lootSpark);
  // Roll loot via shared pipeline — corpse drop chance + bonus roll, zone-appropriate theme
  const items = e.wild?[]:rollContainerLoot('corpse', null, null, lootDropChance(e), e.id?`${e.id}:corpse:${lootDay()}`:undefined, e.tier); // S478 — a keyed foe's corpse rolls on its id; S1707 — an animal carries only its meat
  if(e.wild&&typeof wildTaken==='function')wildTaken(e);
  if(e.farmStock&&typeof stockKilled==='function')try{stockKilled(e);}catch(err){console.warn('stock',err);} /* S2008 — a farm's beast is theft (#1275 B) */
  if(!e.farmStock&&typeof poachKilled==='function')try{poachKilled(e);}catch(err){console.warn('poach',err);} /* S2235 — a beast of a lord's chase (#1540 B) */
  if(e.elite&&typeof foeEliteLoot==='function')foeEliteLoot(e,items); /* S2855 — an elite's one more roll */
  bodyMeat(e,items,e.id?`${e.id}:corpse:${lootDay()}`:undefined); /* S1486 — meat off a bear, a boar or a wolf */
  bodyHide(e,items); /* S2123 — its hide, for a skinning knife */
  bodyPicks(e,items,e.id?`${e.id}:corpse:${lootDay()}`:undefined); // S633 — a bandit's, kobold's, skeleton's or goblin's body may hold picks (#191 A)
  // v61c2 — Boss death hooks. The Faolchú gets:
  //   - guaranteed unique drop (The Faolchú's Mark amulet) prepended to
  //     the loot items array, so the corpse always carries it
  //   - worldState.faolchuDefeated flag flip (gates re-spawn on re-entry,
  //     gates Q7 obj 1 prereq for triage objectives)
  //   - defeat_boss event fired through checkQuestProgress for Q7 obj 1
  //   - addLog beat so the player has a journal entry
  // The flag flip happens BEFORE the event fires so any quest objective
  // that conditions on the flag (rather than the event) sees the new state.
  if(e.isBoss && e.bossId==='faolchu'){
    worldState.faolchuDefeated = true;
    // Prepend the Mark to the loot. v61c8 rebuild — was an inert curio
    // (intBonus/resistTine were stored as top-level fields the stat
    // aggregator never read; buyPrice/sellMult of 0 meant zero merchant
    // value). Now: a tier-5 amulet carrying a unique boss-only enchant
    // ("of the Sigil-Reader") that gives +3 INT, +30 max mana, +0.30
    // mana/s regen — properly routed through enchantStats so the
    // armor-bonus aggregator picks it up. Worth ~800g to merchants
    // (sellMult 0.5 → 400g sell). Reads as a serious endgame piece for
    // Act I's signature kill.
    // v61d0 — Mark is now also an essential quest item (Q7 obj 2).
    // sellItem gates on `unique:true` (this session) so the 800/400 prices
    // remain as fictional value but can no longer be acted on at the
    // merchant counter. The takeLootItem hook fires `receive_item` to
    // tick obj 2 when the Mark enters BAG. Aldwyn's customActiveDialog
    // also branches on whether the Mark is on the player at conversation
    // time — see buildQuestTopicsForNPC.
    const _markEnchant = ARMOR_ENCHANTS.find(e=>e.id==='faolchu_mark');
    const mark = {
      name:"The Faolchú's Mark",
      ico:'📿',
      type:'equip',
      slot:'amulet',
      unique:true,
      tier:5,
      material:'Sigil-Bone',
      matCol:0x4a3026,
      armorType:'Amulet',
      armorW:0.2,
      def:3,
      weight:0.2,
      buyPrice:800,
      sellMult:0.5,
      reqAttr:'intelligence', reqVal:8,
      // Apply the unique enchant directly. enchant ref + id for save/load,
      // enchantStats stamped here so getArmorEnchantBonuses() picks up the
      // +3 INT / +30 max mana / +0.30 mana regen immediately on equip.
      enchant: _markEnchant,
      enchantId: 'faolchu_mark',
      enchantName: _markEnchant ? _markEnchant.name : 'of the Sigil-Reader',
      enchantStats: _markEnchant ? _markEnchant.apply({tier:5}) : {intBonus:3, maxManaBonus:30, mpRegen:0.30},
      desc:"A blackened-bone disc on a sinew cord, taken from the seam where the wolf-shape's binding tried to close. The carving on the face almost spells something — the strokes are right, the order isn't. Worth nothing to anyone who cannot read it. Worth something to the one who can.",
    };
    items.unshift(mark);
    // Quest event — Q7 obj 1 (defeat_boss faolchu) ticks here. Fired AFTER
    // worldState.faolchuDefeated is set so any objective gated on that flag
    // sees consistent state.
    if(typeof checkQuestProgress==='function'){
      checkQuestProgress('defeat_boss', {bossId:'faolchu', zone:'overworld'});
    }
    if(typeof addLog==='function'){
      addLog('🐺','The Faolchú collapses. The seams unmake themselves.');
    }
    // v61c3 — Death sound. Procedural cracking/dissolve. Fires once.
    if(typeof sndFaolchuDeath==='function'){
      sndFaolchuDeath();
    }
    // v61d1 — Bespoke death VFX. Bursts particles outward from the six
    // sigil-trace seams while ramping the sigils' own color to black over
    // 0.5s. Runs in parallel with the death audio (initial crack at 0ms,
    // stuttering unmaking 200-700ms, descending wail 700-1900ms) and
    // resolves before the loot reveal chime at 1800ms. Uses the boss's
    // limbs.sigilMeshes references — captured at corpse-pose-rotation time
    // so the bursts emerge from where the seams visually are after the
    // body slumps.
    if(typeof spawnFaolchuDeathBurst==='function'){
      spawnFaolchuDeathBurst(e, sc);
    }
    // v61d0 — Loot reveal cue. Fired 1.8s after death, as the descending
    // wail dissolves to silence. Two-sine perfect-fifth chime + subtle
    // high-band breath — clean, brief, tonally opposite the boss's noise
    // palette. Pairs with the bumped loot-indicator height (2.2u) to make
    // the "loot is here" beat unmissable across audio + visual channels.
    if(typeof sndFaolchuLootReveal==='function'){
      setTimeout(()=>sndFaolchuLootReveal(), 1800);
    }
    // v61c4 — Despawn any lesser Faolchú adds still alive at the moment
    // the boss dies. Their binding source is gone; they unmake themselves
    // along with the boss. Without this sweep, lessers remain alive in
    // ZE after the boss kill and the fight doesn't feel "resolved."
    if(typeof despawnLesserFaolchus==='function'){
      despawnLesserFaolchus();
    }
  }
  const drops = items.length > 0;
  ZONE_CORPSES.push({
    x:e.x, z:e.z, y:(activeZoneId==='world')?0.45:terrainY, name:e.name, displayName:e.name, // v80 S135 — relative in the world (lookingAt adds the ground)
    items, gl:lootGl, spark:lootSpark, age:0, scene:sc, zone:activeZoneId, looted:false,
    id:e.id?`${e.id}:corpse`:null, // S516 — a keyed foe's corpse is <foe id>:corpse (co-op rules); its loot rolls on that and the day
    body:e.mesh, // S417 — searched anywhere on the body (lookingAt)
  });
  // Dim enemy aura light now that it's a corpse (enemy.el keeps existing but dim)
  if(e.el) e.el.intensity = 0;
  if(drops){showMsg(`${e.name} slain!${tag} Search the body.`,'#c8a84a');}
  else{showMsg(`${e.name} slain!${tag}`,'#888');lootGl.intensity=0;lootSpark.visible=false;}
}

function attackZoneEnemies(isPower, _isDeferred){
  if(playerStaggered(performance.now()/1000))return; // S281
  // v62 — see attack() for the design rationale. Same isPower semantics.
  // v62.8 — _isDeferred mirrors attack(): when true, the deferred fire of a
  // power attack that committed stamina+cooldown in mouseup. Skip cost gates;
  // jump to swing-tween + sound + hit detection.
  const _w=EQ.weapon;
  const _isPow = !!(isPower && _w);
  const _swFactor = _weaponSwingFactor();
  if(!_isDeferred){
    const _wt=(_w&&_w.weight)||FISTS.weight;
    const _stMul = _isPow ? POWER_STAM_MULT : 1.0;
    const _stCost=_wt*7*_stMul;const _stMin=_wt*5*_stMul;
    if(atkCd>0)return;
    _exhaustedStrike=stamina<_stMin; if(_exhaustedStrike)flashStamina(); // v80 S9 — swing anyway, weakly
    atkCd=.5*(1-attrEff('swiftness')*0.01)*(_isPow?POWER_ATK_CD_MULT:1)*_swFactor*(_exhaustedStrike?1.3:1);
    stamina=Math.max(0,stamina-_stamCost(_stCost));
  }
  beginSwing(_isPow,_resolveZoneStrike); // S940 — the swing's times from the attack table; the hit at its impact
}
function _resolveZoneStrike(_isPow){return resolvePlayerStrike(_isPow);} // S940 — the one resolver (74-strikes.js)
