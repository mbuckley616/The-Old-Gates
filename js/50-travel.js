
function goToZone(targetZone,spawnX,spawnZ,spawnYaw,label){
  doFade(()=>{
    _clearInteractPrompt();
    // v61h: capture origin zone BEFORE we swap activeZoneId, for auto-spawn lookup.
    const _originZone = activeZoneId;
    // v61ad: BURN TRIGGER. If the player is re-entering Ashenmoor with Q6 done
    // and the pending flag set, flip the world state BEFORE ZONE_BUILDERS is
    // consulted. This ensures the burned scene is the one that builds and the
    // player arrives into ruins, not into pre-burn Ashenmoor with a one-frame
    // stale render.
    //
    // v61aj: burn trigger now also AUTO-ACCEPTS Q7 and fires its acceptText
    // popup. Previously Q7 went 'locked' → 'available', and the player had to
    // find Edna and talk to her to actually accept it. That meant the beat of
    // "oh god, the village is destroyed, I need to find out what happened"
    // was invisible — no quest in the log, no compass marker, no popup. Now
    // arrival IS the accept: state goes directly to 'active', triage
    // objectives become live immediately, acceptText popup fires via the
    // queue (waits for player-free state). Cleaner emotional beat.
    // v61ad: BURN TRIGGER. If the player is re-entering Ashenmoor with Q6 done
    // and the pending flag set, flip the world state BEFORE ZONE_BUILDERS is
    // consulted. This ensures the burned scene is the one that builds and the
    // player arrives into ruins, not into pre-burn Ashenmoor with a one-frame
    // stale render.
    //
    // v61ak: burn trigger no longer mutates Q7 state. Q7 is now given directly
    // by Aldwyn (auto-accept via Q6.unlocks → Q7.autoAccept + showAcceptPopup),
    // so Q7 is already 'active' by the time the player walks back to Ashenmoor.
    // The trigger instead FIRES an enter_zone event that ticks Q7's obj 0.
    // That objective has a completionText carrying the "burned to the ground"
    // journal beat, which fires as a 'update' popup via checkQuestProgress.
    //
    // One cleaner emotional arc: Q6 completes at Aldwyn → Q7 accept popup
    // ("Aldwyn heard smoke, I need to get home fast") → player walks to
    // Ashenmoor → burn fires behind the fade → 'update' popup fires ("burned
    // to the ground, I should see if anyone survived") → three quest markers
    // appear for Bram/Oswin/Edna simultaneously → player triages in any order.
    if(targetZone==='overworld' && worldState.ashenmoorPending && !worldState.ashenmoorBurned){
      worldState.ashenmoorBurned = true;
      worldState.ashenmoorPending = false;
      // v61e6 Session A: cinematic time-lock. The burn is canonically a
      // morning-after scene per lore_canon — "scorched ground, ambient
      // silence, no music" reads as dawn, the village gone overnight.
      // Force the clock to dawn (5:30 AM) regardless of when the player
      // walked back. Justified by the cinematic nature of the scene.
      forceTime('dawn');
      _syncAshenmoorZoneEntry();
      // Clear any lingering outdoor corpses / zone enemies belonging to the
      // pre-burn overworld — they'd otherwise persist into the burned scene
      // because ZONE_CORPSES is a global array keyed by zone id.
      if(typeof ZONE_CORPSES!=='undefined'){
        for(let ci=ZONE_CORPSES.length-1; ci>=0; ci--){
          if(ZONE_CORPSES[ci].zone==='overworld' && !ZONE_CORPSES[ci].bramBody){
            ZONE_CORPSES.splice(ci,1);
          }
        }
      }
      addLog('🔥','Ashenmoor has burned.');
      // v61ak: fire enter_zone event — Q7 obj 0 ticks here if Q7 is active,
      // which it should be (Aldwyn just gave it). If for some reason Q7 isn't
      // active (e.g. old save mid-upgrade), the event is a no-op and the
      // player just sees the burned scene without a popup. Defensive.
      checkQuestProgress('enter_zone', {zone:'overworld'});
    }
    blocking=false;staggered=[];
    activeZoneId=targetZone;
    if(typeof wmDiscoverZone==='function')wmDiscoverZone(targetZone);
    const zb=ZONE_BUILDERS[targetZone];
    if(!zb){
      // Unknown zone — fall back to overworld to avoid a black-screen hang
      activeZoneId='overworld';
      scene=owSceneNow();lid='overworld';ZE=[];ZB=[];
      PORTALS=WORLD_DUNGEONS.filter(e=>e.zone==='overworld').map(makePortalDef);
    } else {
      if(zb.builder && !zb.sceneGet())zb.builder();
      scene=zb.sceneGet();
      lid='overworld';
      ZE=(ZONES[targetZone]&&ZONES[targetZone].enemies)||[];
      ZB=[];
      // v61e9 — Day/Night Session C: respawn + retreat on zone entry.
      // Respawn check fires AFTER the scene is resolved (so the cfg ref
      // exists). It's a no-op on first build (lastSpawnedAt was just set
      // by the builder). On re-entry, if 24+ in-game hours have passed,
      // it removes respawnable enemies and re-rolls them with current
      // time-of-day for density + nightOnly/duskOnly filters. Re-binds
      // ZE to the (now updated) enemies array since the array reference
      // is the same but contents changed.
      if(typeof checkZoneRespawn === 'function'){
        checkZoneRespawn(targetZone);
        ZE=(ZONES[targetZone]&&ZONES[targetZone].enemies)||ZE;
      }
      // Retreat application — fires on every settlement entry so an
      // entering player at night sees the village empty immediately
      // without waiting for the 1Hz tick.
      if(typeof _isSettlementZone === 'function' && _isSettlementZone(targetZone)){
        const _zoneNpcs = (ZONES[targetZone] && ZONES[targetZone].npcs) || null;
        if(_zoneNpcs && typeof _applyRetreatToZone === 'function'){
          _applyRetreatToZone(targetZone, _zoneNpcs);
        }
      }
      if(targetZone==='overworld'){
        // Overworld regenerates its portal set each entry (legacy behaviour)
        PORTALS=WORLD_DUNGEONS.filter(e=>e.zone==='overworld').map(makePortalDef);
      } else {
        PORTALS=(ZONES[targetZone]&&ZONES[targetZone].portals)||[];
      }
      // v61c2 — Faolchú spawn check. Fires on every overworld entry where
      // the village has burned but the boss hasn't been defeated yet. The
      // function is idempotent (no-op if a Faolchú is already alive in ZE),
      // so this works for both:
      //   (a) the initial burn entry, where the spawn lands as soon as the
      //       player walks into the ruined village square;
      //   (b) any re-entry after the player fled / left to grind, where the
      //       boss respawns at full HP. ZE state isn't serialized across
      //       save+load (see tech debt: ZONE_CORPSES not serialized), so
      //       we treat each overworld entry as the boss's "current state."
      // After defeat, faolchuDefeated is true and the call short-circuits.
      if(targetZone==='overworld' && worldState.ashenmoorBurned && !worldState.faolchuDefeated){
        if(typeof spawnFaolchu==='function') spawnFaolchu();
      }
    }
    // v61h: prefer auto-computed spawn (step-back from target's return gate).
    // Falls back to explicit spawn args for fast-travel / edge cases.
    const _auto = _autoGateSpawn(targetZone, _originZone);
    if (_auto) {
      px=_auto.x; pz=_auto.z; yaw=_auto.yaw;
    } else {
      px=spawnX; pz=spawnZ; yaw=spawnYaw||0;
    }
    pitch=0;velY=0;jumpY=0;onGround=true;
    if(targetZone==='world'&&typeof prewarmFoes==='function'&&typeof WORLD!=='undefined')prewarmFoes(WORLD.scene,CAM); /* S688 — every foe's shaders, once, behind the fade */
    showZoneName((ZONE_BUILDERS[targetZone]&&ZONE_BUILDERS[targetZone].displayName)||'—');
    document.getElementById('fbtn').style.display='block';
    // v61b: per-zone music track. Each ZONE_BUILDERS entry has a `musicTrack`
    // key that maps to one of startMusic's variants (village/town/forest/road
    // etc.). Previously hardcoded to 'overworld' for every overworld zone.
    startMusic((ZONE_BUILDERS[targetZone]&&ZONE_BUILDERS[targetZone].musicTrack)||'overworld');
    showMsg(`Entered ${label||targetZone}.`,'#c8e88a');
    addLog('🌍','Traveled to '+(label||targetZone));
    saveGame();
  });
}

// ── FAST TRAVEL ────────────────────────────────────────────────
// Resolves a world-map node name to one of the three playable zones and, if valid,
// invokes goToZone. Spawn points are borrowed from the matching gate in another zone
// so the player arrives where a walked transit would have dropped them.
//
// Refuses with a toast (no travel) when:
//   - player is in a dungeon or interior (lid !== 'overworld')
//   - destination is not yet a playable zone (Act II/III nodes)
//   - destination is already the current zone
//   - destination is not yet discovered (fog of war)
function fastTravelSpawn(targetZone){
  // v61e: search every registered zone's gates array (via ZONES[id].gates).
  // New placeholder zones populate this automatically through their builders,
  // so fast-travel to Act I additions (Redwater Ford, Salthaven, etc.) works
  // without maintaining a separate pool list. Legacy per-zone gate globals
  // remain as a fallback for safety.
  for(const zid in ZONES){
    const gs=ZONES[zid]&&ZONES[zid].gates;
    if(!gs)continue;
    const g=gs.find(gt=>gt && gt.targetZone===targetZone);
    if(g && typeof g.spawnX==='number' && typeof g.spawnZ==='number'){
      return {x:g.spawnX,z:g.spawnZ,yaw:g.spawnYaw||0};
    }
  }
  // Legacy pools — covers zones built before their ZONES[id] entry populates.
  const pools=[
    typeof ASHENMOOR_GATES!=='undefined'?ASHENMOOR_GATES:null,
    typeof BEALACH_SOUTH_GATES!=='undefined'?BEALACH_SOUTH_GATES:null,
    typeof HEARTHWICK_GATES!=='undefined'?HEARTHWICK_GATES:null,
    typeof FOREST_GATES!=='undefined'?FOREST_GATES:null,
    typeof IRONHAVEN_GATES!=='undefined'?IRONHAVEN_GATES:null,
  ].filter(Boolean);
  for(const pool of pools){
    const g=pool.find(gt=>gt && gt.targetZone===targetZone);
    if(g && typeof g.spawnX==='number' && typeof g.spawnZ==='number'){
      return {x:g.spawnX,z:g.spawnZ,yaw:g.spawnYaw||0};
    }
  }
  // Fallback — near player default spawn for each zone. Shouldn't normally hit this
  // since all three zones have at least one inbound gate.
  if(targetZone==='overworld')return {x:15,z:20,yaw:0};
  if(targetZone==='forest')  return {x:35,z:60,yaw:Math.PI};
  if(targetZone==='ironhaven')return {x:35,z:60,yaw:Math.PI};
  return {x:15,z:20,yaw:0};
}

function fastTravelTo(nodeName){
  // Dungeon/interior gate — per design: must exit first, no auto-exit.
  if(lid!=='overworld'){
    if(typeof showMsg==='function')showMsg('Must return to the surface before fast traveling.','#c88040');
    return false;
  }
  const targetZone=WM_NODE_TO_ZONE[nodeName];
  if(!targetZone){
    if(typeof showMsg==='function')showMsg('That location has not yet been reached.','#888');
    return false;
  }
  if(!WM.discovered[nodeName]){
    if(typeof showMsg==='function')showMsg('Undiscovered — travel there once on foot first.','#888');
    return false;
  }
  if(targetZone===activeZoneId){
    if(typeof showMsg==='function')showMsg("You're already here.",'#c8a84a');
    return false;
  }
  const sp=fastTravelSpawn(targetZone);
  // Close the hub so the fade/zone name drop plays over the game view.
  if(typeof closeHub==='function'&&hubOpen)closeHub();
  goToZone(targetZone,sp.x,sp.z,sp.yaw,nodeName);
  return true;
}

function tickNPCs(dt,now){OW_NPCS.forEach(n=>{n.wt-=dt;if(n.wt<=0){n.wa=Math.random()*Math.PI*2;n.wt=1.5+Math.random()*3;}const dh=Math.hypot(n.g.position.x-n.def.x,n.g.position.z-n.def.z);const ang=dh>4?Math.atan2(n.def.x-n.g.position.x,n.def.z-n.g.position.z):n.wa;const nx2=n.g.position.x+Math.sin(ang)*.4*dt,nz2=n.g.position.z+Math.cos(ang)*.4*dt;if(!owSolid(nx2,nz2)){n.g.position.x=nx2;n.g.position.z=nz2;}n.g.rotation.y=ang;const ty=getTerrainHeight(n.g.position.x,n.g.position.z);n.g.position.y=ty+Math.sin(now*.0025+n.ph)*.006;const sw=Math.sin(now*.006+n.ph)*.3;if(n.g.children[3])n.g.children[3].rotation.x=sw;if(n.g.children[4])n.g.children[4].rotation.x=-sw;if(n.g.children[5])n.g.children[5].rotation.x=-sw*.7;if(n.g.children[6])n.g.children[6].rotation.x=sw*.7;n.dot.position.set(n.g.position.x,ty+1.52+Math.sin(now*.0025+n.ph)*.006,n.g.position.z);});}
function tickNPCsFor(npcs,dt,now,sz){npcs.forEach(n=>{n.wt=(n.wt||0)-dt;if(n.wt<=0){n.wa=Math.random()*Math.PI*2;n.wt=2+Math.random()*4;}const ang=n.wa;const nx2=n.g.position.x+Math.sin(ang)*.3*dt,nz2=n.g.position.z+Math.cos(ang)*.3*dt;const R=0.3;if(nx2>R&&nx2<(sz||70)-R&&nz2>R&&nz2<(sz||70)-R&&!currentZoneSolid(nx2,nz2)){n.g.position.x=nx2;n.g.position.z=nz2;}n.g.rotation.y=ang;const gY=activeTerrainH(n.g.position.x,n.g.position.z);n.g.position.y=gY+Math.sin(now*.002+n.ph)*.006;n.dot.position.set(n.g.position.x,gY+1.52,n.g.position.z);});}
// S1278 — a herb's ground is read once and kept (h._by): every herb in every loaded cell read the whole terrain height each frame
// to bob 1.6 cm, 8.3 ms of a 24 ms tick in Dunmore on CI's CPU. HERB_RR of them are read again each frame, round the list, so
// ground a stamp or a road changes after the herb was set reaches it within a few seconds
const HERB_RR=8;let _herbRR=0;
function tickHerbs(dt,now){
  // Tick all zone herb arrays
  const allHerbs=activeZoneId==='world'?activeHerbs():activeZoneId==='forest'?FOREST_HERBS:activeZoneId==='ironhaven'?IH_HERBS:OW_HERBS; // v80 — streamed world keeps its herbs in ZONES.world.herbs
  const nH=allHerbs.length;if(nH){for(let k=0;k<Math.min(nH,HERB_RR);k++){const h=allHerbs[(_herbRR+k)%nH];if(h)h._by=null;}_herbRR=(_herbRR+HERB_RR)%nH;}
  const tine=activeZoneId==='world'&&typeof gateToll==='function'&&gateToll('tine'); /* S1369 — Tine's toll: half of Aurenne's herbs gone */
  allHerbs.forEach(h=>{
    if((tine||h._tolled)&&activeZoneId==='world'){const t=tine&&herbTolled(h,true);
      if(t){if(!h._tolled){h._tolled=true;h.harvested=false;h.g.visible=false;h.gl.intensity=0;}return;}
      h._tolled=false;if(!h.harvested)h.g.visible=true;}
    if(h.harvested){
      if(h.def.respawn!=null){h.respawnT-=dt;if(h.respawnT<=0){h.harvested=false;h.g.visible=true;h.gl.intensity=h.def.glowInt||.5;const u=h.g.userData;if(u&&u.picked){u.whole.visible=true;u.picked.visible=false;}}}
      return;
    }
    if(h._by==null)h._by=activeTerrainH(h.x,h.z);
    const baseY=h._by;
    h.g.position.y=baseY+Math.sin(now*.0046+h.ph)*.016;
    h.g.rotation.y+=dt*.004;
    const pulse=.45+Math.sin(now*.18+h.ph)*.15;
    h.gl.intensity=(h.def.glowInt||.5)*pulse;
  });
  // v61as: buff countdown moved to tickActiveBuffs(dt). Used to live here,
  // which meant it only ran in the five outdoor zones that called tickHerbs
  // — buffs froze the moment the player entered a dungeon or interior and
  // resumed counting down on exit. The new function runs unconditionally
  // from the main loop and is independent of zone.
}

// v61as: buff countdown — runs every frame regardless of zone (overworld,
// dungeon, interior, anywhere). Buffs decrement by dt each tick and expire
// when remaining drops to zero. Stat patches that were applied on activation
// (currently just maxStamBuff) are reversed on expiry. Called from the main
// loop, NOT from any per-zone tick, so it can never go un-called when the
// player wanders into a context the dispatch table doesn't enumerate.
function tickActiveBuffs(dt){
  for(let i=ACTIVE_BUFFS.length-1;i>=0;i--){
    const b=ACTIVE_BUFFS[i];
    b.remaining-=dt;
    for(let u=b._under;u;u=u._under)u.remaining-=dt;
    if(b.remaining<=0){
      let u=b._under;while(u&&u.remaining<=0)u=u._under;
      if(u){ACTIVE_BUFFS[i]=u;showMsg(b.label+' has worn off.','#888888');continue;}
      ACTIVE_BUFFS.splice(i,1);
      showMsg(b.label+' has worn off.','#888888');
      // Reverse any stat patches
      if(b.type==='maxStamBuff'){maxStamina-=(b._stamAdd!=null?b._stamAdd:Math.round(maxStamina-maxStamina/b.mult));stamina=Math.min(stamina,effMaxStamina());} // S325 — take back what it added, so a level taken meanwhile is kept
    }
  }
}

// v61ae: animate burned-Ashenmoor smoke. Each slab sways on X/Z via sine with
// its per-instance phase (higher slabs sway further), rotates around Y slowly,
// and each plume's material opacity cycles independently. Runs every frame
// while the player is in overworld AND ashenmoorBurned is true — short-
// circuited elsewhere to skip the iteration entirely when not needed.
function tickBurnedSmoke(now){
  if(!_burnedSmokeMeshes.length) return;
  const t = now * 0.001; // seconds
  for(const slab of _burnedSmokeMeshes){
    const u = slab.userData.smokeBase;
    if(!u) continue;
    slab.position.x = u.bx + Math.sin(t*0.6 + u.phase) * u.swayAmp;
    slab.position.z = u.bz + Math.cos(t*0.5 + u.phase) * u.swayAmp;
    slab.rotation.y += u.rotSpeed * 0.016; // ~per-frame (approx dt at 60fps)
  }
  // Opacity cycle — each material out of phase with the others.
  for(let i=0;i<_burnedSmokeMaterials.length;i++){
    _burnedSmokeMaterials[i].opacity = 0.38 + Math.sin(t*0.4 + i*1.1)*0.10;
  }
}

function _activeBuffs(type){return ACTIVE_BUFFS.filter(b=>b.type===type);}
function _buffMult(type,def){const b=_activeBuffs(type);return b.length?b[0].mult:def;}
function _hasBuff(type){return ACTIVE_BUFFS.some(b=>b.type===type);}
// S316 — damage taken, after the buffs: the Warding potion (`dmgReduce`) and the Shield spell or the Boon of Stone
// (`warding`, which nothing read before) are one kind of protection, so the stronger holds and they don't stack; the
// Stoneskin kind (`physResist`) multiplies on top, as before.
function _wardMult(){return Math.min(_buffMult('dmgReduce',1),_buffMult('warding',1))*_buffMult('physResist',1)*(_hasBuff('dmgBurst')?CAOR_RISK:1);}
// S328 (Michael's A on #58) — Caor Dubh's risk: while its fury lasts you take a fifth more from everything. Fortune's
// crit: 2% a point that a melee blow or an arrow lands for half again, on top of any stagger, riposte or backstab.
const CAOR_RISK=1.2,FORTUNE_CRIT_PCT=.005,FORTUNE_CRIT_MULT=1.5; /* S953 — Fortune's crit 0.5% a point (was 2%), the attributes at ≤1% */
const RENEWAL_RATE=.5;
function _fortuneCrit(e){const c=Math.min(.5,(ATTRS.fortune||0)*FORTUNE_CRIT_PCT);return c>0&&(typeof foeRand==='function'?foeRand(e):Math.random())<c?FORTUNE_CRIT_MULT:1;} // S480 — on the struck foe's stream (co-op rules)
// S320 — the same ward on every other blow, shot and trap that reaches you (at least 1 when something landed)
function _warded(d,src){if(!(d>0))return d;d=Math.max(1,Math.round(d*_wardMult()*(src&&src.beast?_buffMult('beastResist',1):1)*(fireFoe(src)?(typeof gateGift==='function'&&gateGift('tine')?.5:1)*_buffMult('resistHeat',1):1)));return src&&src.trap?d:challengeTaken(d);} /* S684 — the challenge scales a foe's blow after the ward; a trap's is its own */
const TRAP_SRC={trap:true};
// S1349 — a source of fire, for Tine's gift (fire takes half while its great gate is torn): a source tagged `fire` or a fire foe
const FIRE_FOES={'Fire Elemental':1};
const FIRE_SRC={fire:true};
// S1979 — what burns, in one place: a source tagged `fire`, a fire foe, or a Tine gate's slime (the kit's magma slime since Session 1882,
// worn by every Slime, Small Slime and Greater Slime in a Tine gate, by the same test the look reads, `hcGateSchool`), as devlog 1349 said
// a slime would be when it was made. The Fire Elemental's orb carries its foe's mark (`fire` on the orb, 90-main.js)
function fireFoe(src){if(!src)return false;if(src.fire||FIRE_FOES[src.baseType||src.baseName])return true;
  const k=String(src.baseType||src.baseName||src.name||'');return /Slime/.test(k)&&activeZoneId==='dungeon'&&typeof hcGateSchool==='function'&&hcGateSchool()==='tine';}
// S321 — the herbs' hidden effects, read where their text says: Wolf's Bane (`beastResist`, above, from a beast's blow),
// Thornberry (`blockBoost`, a raised guard stops a larger share, to .9), Briarweed (`atkSpeed`, in `_weaponSwingFactor`),
// Duilleog Ghorm (`spellDuration`, in `applySpellBuff`)
const BEAST_TYPES=new Set(['Wolf','Dire Wolf','Snow Wolf','Ash Hound','Spider','Cave Bear','Boar','Bog Crawler','Sand Scorpion','Shark']);
function _blockBoost(r){return Math.min(.9,r*_buffMult('blockBoost',1));}
// S322 — the rest of the herbs, the same in the open world and underground: Ferrous Guard (`defBoost`) counts as armour
// against every blow and shot; Mist Fern (`staminaCost`) lightens every swing, bash, roll and draw, not only the sprint
// S1047 — what you wear counts × the Armour skill's 0.775 (untrained) to 1.25 (at 100); a spell's ward is added whole
function _armour(){return Object.values(EQ).reduce((a,v)=>a+(v&&v.def?v.def:0),0)*armourSkillMult()+(_hasBuff('defBoost')?(_activeBuffs('defBoost')[0].amount||0):0);}
function _stamCost(c){return c*_buffMult('staminaCost',1);}
// S325 — max stamina without what an active Stonecress lends (the save keeps this; buffs don't survive a load)
function _baseMaxStamina(){return maxStamina-ACTIVE_BUFFS.filter(b=>b.type==='maxStamBuff').reduce((a,b)=>a+(b._stamAdd||0),0);}
// S323 — what the level-up card promises: Resolve +1% magic resist a point (the Faolchú's fire, the dungeon's bolts),
// Finesse -5% sprint cost a point (to a quarter)
function _magicResist(){return Math.max(.5,1-(ATTRS.resolve||0)*.01);}
function _finesseSprint(){return Math.max(.25,1-attrEff('finesse')*.01);} /* S953 — 1% a Finesse point (was 5%): Athletics carries the sprint's cost */
// S341 — two buffs of one kind don't stack, and neither may cut the other short: the stronger is the one that counts,
// and a weaker one that outlasts it waits underneath (`_under`, counting down all the while) and holds again when the
// stronger ends. So Firemoss eaten under the Boon of the Arm no longer ends the boon, and a Shield cast under the Boon
// of Stone gives the boon back when it lapses. For these kinds a lower multiplier is the stronger.
const BUFF_LOW_GOOD=new Set(['spellCost','warding','dmgReduce','detectReduce','staminaCost','physResist','beastResist','resistHeat']); /* S1483 — a tincture's Resist Heat */
function _buffStrength(b){if(b.rate!=null)return b.rate;if(b.amount!=null)return b.amount;const m=b.mult!=null?b.mult:1;return BUFF_LOW_GOOD.has(b.type)?1/Math.max(1e-6,m):m;}
function _stackBuffs(list){
  const order=list.slice().sort((a,b)=>_buffStrength(b)-_buffStrength(a)||b.remaining-a.remaining);
  const keep=[];for(const b of order){if(!keep.length||b.remaining>keep[keep.length-1].remaining)keep.push(b);}
  keep.forEach((b,i)=>{b._under=keep[i+1]||null;});return keep[0];
}
function _applyBuff(he){
  const idx=ACTIVE_BUFFS.findIndex(b=>b.type===he.type);
  if(idx>=0&&he.type!=='maxStamBuff'){
    const old=ACTIVE_BUFFS[idx];const entry={...he,remaining:he.duration};const chain=[];for(let b=old;b;b=b._under)chain.push(b);
    const top=_stackBuffs([...chain,entry]);ACTIVE_BUFFS[idx]=top;
    let kept=false;for(let b=top;b;b=b._under)if(b===entry)kept=true;
    if(kept)showMsg(he.label+' active!',he.col||'#88cc88');
    else showMsg(`${top.label} is the stronger; ${he.label} adds nothing.`,'#888888');
    return;
  }
  if(idx>=0){
    const old=ACTIVE_BUFFS[idx];
    // Undo any stat patches from expiring buff
    if(old.type==='maxStamBuff'){maxStamina-=(old._stamAdd!=null?old._stamAdd:Math.round(maxStamina-maxStamina/old.mult));stamina=Math.min(stamina,effMaxStamina());}
    ACTIVE_BUFFS.splice(idx,1);
  }
  const entry={...he,remaining:he.duration};
  // Apply immediate stat patches
  if(he.type==='maxStamBuff'){entry._stamAdd=Math.round(maxStamina*(he.mult-1));maxStamina+=entry._stamAdd;}
  ACTIVE_BUFFS.push(entry);
  showMsg(he.label+' active!',he.col||'#88cc88');
}

function activeHerbs(){
  // v61d: read from ZONES[id].herbs (populated by every builder). If the zone
  // doesn't appear in ZONES yet, fall through to legacy per-zone globals.
  const zr=ZONES[activeZoneId];
  if(zr&&zr.herbs)return zr.herbs;
  if(activeZoneId==='forest')return FOREST_HERBS;
  if(activeZoneId==='ironhaven')return IH_HERBS;
  if(activeZoneId==='bealach_south')return BEALACH_SOUTH_HERBS;
  if(activeZoneId==='hearthwick')return HEARTHWICK_HERBS;
  return OW_HERBS;
}

function harvestHerb(h){
  if(typeof WORLD!=='undefined')WORLD.guild.onHarvest(h); // v80 S12
  const item={...h.def.item,qty:1,_typeKey:h.type};
  if(!canCarry(item)){showMsg('Too heavy to carry!','#cc8844');return;}
  h.harvested=true;h.gl.intensity=0;skillUse('alchemy',plantPickMarks(h.type),h); /* S941 — a pick is an Alchemy use; S2157 — the first of its kind 10 (the field guide) */
  {const u=h.g.userData;if(u&&u.picked){u.whole.visible=false;u.picked.visible=true;}else h.g.visible=false;} // S217 — a bush picked in the old zones stays, bare, as in the world
  if(h.def.respawn!=null)h.respawnT=h.def.respawn;
  bagAdd(item);if(h.gate&&typeof gateHerbPicked==='function')gateHerbPicked(h); /* S1886 — a gate's plant: entered within the hour, its gate teaches it */
  addLog('🌿','Harvested '+h.def.name);
  if(typeof sndPick==='function')sndPick(h.type,!!h.bed); /* S2704 — the pick heard by the plant's kind, not the UI's beep */
  showMsg('Harvested '+h.def.name+'!','#88cc88');
}

function useHerb(i){
  const it=BAG[i];if(!it||it.type!=='herb')return;
  let eff=it.effect;
  if(!eff)return;
  if(!eff.type)eff=eff.heal?{type:'heal',amount:eff.heal}:eff.mana?{type:'mana',amount:eff.mana}:eff.stam?{type:'stamina',amount:eff.stam}:eff; /* S1483 — the sea's herbs are written {stam:20}, and eaten did nothing */
  sndConsume('herb'); /* S2710 — a herb is chewed, not drunk */
  // Apply known effect
  const said=herbKnownApply(eff,it.name);if(said)showMsg(`${it.name} — ${said[0]}`,said[1]);
  // Track consumption and check for hidden unlock
  const countKey=herbKeyOf(it)||it.name.toLowerCase().replace(/[^a-z]/g,''); /* S1483 — by HERB_DEF's key: a reload drops _typeKey, and Fearnóg's name made 'fearng' */
  HERB_CONSUME_COUNTS[countKey]=(HERB_CONSUME_COUNTS[countKey]||0)+1;
  const count=HERB_CONSUME_COUNTS[countKey],N=herbTellCount(),HK=herbsKnown(),told=HK.told||(HK.told={});
  // S1499 — Tell moves the reveal to 5 eats, so the flash is once a herb (told), not at one count; past 15 it was told already
  const justUnlocked=count>=N&&count-1<HIDDEN_UNLOCK_COUNT&&!told[countKey];if(justUnlocked)told[countKey]=1;
  const unlocked=(count>=N);
  // Apply hidden effect if already unlocked (not on the unlock consume itself — let the message land first)
  if(unlocked&&!justUnlocked&&HERB_DEF[countKey]&&HERB_DEF[countKey].zone==='sea'){const f=HERB_FX[countKey]&&HERB_FX[countKey][1],d=f&&ALCH_FX[f];if(d&&d.drink)d.drink(1);else if(d&&d.buff)_applyBuff({duration:ALCH_FORTIFY_S,...d.buff(1),label:d.label,col:d.col});} /* S1483 — a sea herb's hidden effect is its second brewing effect (its hiddenEffect was Firemoss's, copied) */
  else if(unlocked&&!justUnlocked&&it.hiddenEffect){
    const he=it.hiddenEffect;
    if(he.type==='manaFull'){mana=effMaxMana();showMsg('Luibh Uisce — Mana fully restored!','#66eebb');}
    else{_applyBuff(he);}
  }
  // Unlock flash — override the known-effect message
  if(justUnlocked){
    const def=HERB_DEF[countKey];
    const hiddenDesc=def?def.hiddenDesc:'hidden effect';
    showMsg('✦ '+it.name+': hidden effect revealed!','#ffcc44');
    addLog('✦',it.name+' — hidden effect unlocked: '+hiddenDesc);
    if(typeof sndLevelUp==='function')sndLevelUp();
  }
  it.qty--;if(it.qty<=0)BAG.splice(i,1);
  renderHubInv();updateHUD();
}
// a herb's known effect, applied: eaten whole (useHerb) or at a third in a seasoned meal (eatMeal). Returns [what, colour],
// or null for a buff, which says its own
function herbKnownEff(it){let eff=it&&it.effect;if(!eff)return null;
  if(!eff.type)eff=eff.heal?{type:'heal',amount:eff.heal}:eff.mana?{type:'mana',amount:eff.mana}:eff.stam?{type:'stamina',amount:eff.stam}:eff;return eff;}
function herbKnownApply(eff,name){
  if(eff.type==='heal'){PHP=Math.min(effMaxHP(),PHP+eff.amount);return [`+${eff.amount} HP`,'#44ee44'];}
  if(eff.type==='stamina'){stamina=Math.min(effMaxStamina(),stamina+eff.amount);return [`+${eff.amount} Stamina`,'#88ee44'];}
  if(eff.type==='mana'){mana=Math.min(effMaxMana(),mana+eff.amount);return [`+${eff.amount} Mana`,'#88aaff'];}
  if(eff.type==='hpRegen'){_applyBuff({...eff,label:name+' Regen',col:'#44cc44'});return null;}
  if(eff.type==='damage'){PHP=Math.max(1,PHP-eff.amount);return [`-${eff.amount} HP (bitter)...`,'#cc4444'];}
  if(eff.type==='nightEye'){const said=ALCH_FX.nightEye.drink(eff.s||1);return [said,ALCH_FX.nightEye.col];} /* S1896 — Caverglow */
  if(eff.type==='fx'){const d=ALCH_FX[eff.fx];if(!d||d.harm)return null;if(d.drink)return [d.drink(eff.s||1),d.col];if(d.buff){_applyBuff({duration:ALCH_FORTIFY_S,...d.buff(eff.s||1),label:d.label,col:d.col});return null;}return null;} /* S1939 — an island herb's first effect, eaten as a tincture */
  return null;}
// ── S1483 — Survival B, session 1: herbs and brewing (`docs/design/survival-build.md`, Michael's B of 30 Sep 2026) ──
// Every herb has four brewing effects from one pool of 22. The first is the one you learn by eating it; the second is its
// hidden effect's kin in the pool where it has one (learnt at 15 eats, as before), otherwise dealt; the third and fourth
// are dealt. A hidden effect with no kin in the pool (Luibh Uisce's flood, Goldenrod's luck) is still eaten as today and
// never brews. Two herbs ground together with a mortar make a tincture of every effect both carry; no shared effect, and
// nothing is made, the herbs are kept and the pair is marked. A shared harmful effect makes a poison that coats the blade
// for three blows. A tincture turns after five days to half its strength. Strength is the Alchemy curve (skillMult) and
// 1% an Intelligence point. Every effect sits on 4 to 7 herbs, Restore Health and Restore Mana on 8 (eight herbs already
// restore each when eaten), and no two herbs share more than two (`tests/herbpool`).
const ALCH_FX={
  restoreHealth:{label:'Restore Health',col:'#44ee44',price:15,drink:s=>{const n=Math.round(20*s);PHP=Math.min(effMaxHP(),PHP+n);return `+${n} HP`;}},
  restoreStamina:{label:'Restore Stamina',col:'#88ee44',price:22,drink:s=>{const n=Math.round(30*s);stamina=Math.min(effMaxStamina(),stamina+n);return `+${n} Stamina`;}},
  restoreMana:{label:'Restore Mana',col:'#88aaff',price:30,drink:s=>{const n=Math.round(30*s);mana=Math.min(effMaxMana(),mana+n);return `+${n} Mana`;}},
  regenHealth:{label:'Regenerate Health',col:'#44cc44',price:30,buff:s=>({type:'hpRegen',rate:+(1.5*s).toFixed(2)})},
  regenMana:{label:'Regenerate Mana',col:'#4a8ad4',price:35,buff:s=>({type:'mpRegen',rate:+(1*s).toFixed(2)})},
  fortifyMelee:{label:'Fortify Melee',col:'#ff6622',buff:s=>({type:'meleeDmg',mult:+(1+.1*s).toFixed(3)})},
  fortifyBlock:{label:'Fortify Block',col:'#ff4444',buff:s=>({type:'blockBoost',mult:+(1+.15*s).toFixed(3)})},
  fortifyBow:{label:'Fortify Bow',col:'#c8a878',buff:s=>({type:'bowDmg',mult:+(1+.1*s).toFixed(3)})},
  fortifyCarry:{label:'Fortify Carry',col:'#eedd88',buff:s=>({type:'carryBoost',amount:Math.round(20*s)})},
  swiftness:{label:'Swiftness',col:'#aaccaa',price:32,buff:s=>({type:'swiftness',mult:+(1+.1*s).toFixed(3)})},
  quiet:{label:'Quiet',col:'#446622',buff:s=>({type:'detectReduce',mult:+Math.max(.5,1-.2*s).toFixed(3)})},
  featherfall:{label:'Featherfall',col:'#d8e8ff',buff:()=>({type:'featherfall',amount:8})},
  resistCold:{label:'Resist Cold',col:'#a0c8ff',buff:()=>({type:'resistCold',amount:1})},
  resistHeat:{label:'Resist Heat',col:'#ff9a50',buff:s=>({type:'resistHeat',mult:+Math.max(.4,1-.25*s).toFixed(3)})},
  curePoison:{label:'Cure Poison',col:'#9adf9a',drink:()=>{let n=0;for(let i=ACTIVE_BUFFS.length-1;i>=0;i--)if(ACTIVE_BUFFS[i].harm){ACTIVE_BUFFS.splice(i,1);n++;}return n?'the poison is gone':'nothing to cure';}},
  waterBreathing:{label:'Water Breathing',col:'#80c0ff',drink:s=>{SPELL_FX.waterbreath=Math.max(SPELL_FX.waterbreath||0,performance.now()+60000*s);return 'you can breathe water';}},
  nightEye:{label:'Night Eye',col:'#c0c0ff',drink:s=>{SPELL_FX.nighteye=Math.max(SPELL_FX.nighteye||0,performance.now()+60000*s);return 'the dark gives way';}},
  vanish:{label:'Vanish',col:'#8833cc',buff:s=>({type:'vanish',duration:Math.round(5*s)})},
  damageHealth:{label:'Damage Health',col:'#cc2222',harm:(e,s)=>{const d=Math.max(1,Math.round(8*s));e.hp=Math.max(0,e.hp-d);if(e.hpFg){e.hpFg.scale.x=e.hp/e.maxHp;e.hpFg.position.x=(e.hp/e.maxHp-1)*.275;}return d;}},
  drainStamina:{label:'Drain Stamina',col:'#887733',harm:(e,s)=>{if(typeof e.posture==='number'&&applyPostureDamage(e,10*s,performance.now()/1000)){staggered.push({e,t:dazeS(POSTURE_BREAK_STUN)});staggerFlash(e);}return 0;}},
  slow:{label:'Slow',col:'#6a7a9a',harm:(e,s)=>{e._slowUntil=playClockS+4*s;return 0;}},
  weaken:{label:'Weaken',col:'#9a5a8a',harm:(e,s)=>{if(typeof e.posture==='number'&&applyPostureDamage(e,.25*(e.maxPosture||e.posture)*Math.min(1.4,s),performance.now()/1000)){staggered.push({e,t:dazeS(POSTURE_BREAK_STUN)});staggerFlash(e);}return 0;}},
};
const ALCH_FORTIFY_S=60,TINCTURE_TURN_DAYS=5,POISON_BLOWS=3,FOE_SLOW=.6,MORTAR_NAME='Mortar and Pestle';
const HERB_FX={
  firemoss:['restoreHealth','fortifyMelee','resistCold','swiftness'],silverleaf:['restoreStamina','swiftness','drainStamina','featherfall'],
  heartroot:['restoreMana','regenMana','fortifyCarry','slow'],ashwort:['restoreHealth','resistHeat','nightEye','vanish'],
  muirfhear:['restoreStamina','quiet','fortifyBow','drainStamina'],goldenrod:['restoreHealth','curePoison','vanish','fortifyCarry'],
  thornberry:['restoreHealth','fortifyBlock','damageHealth','curePoison'],coldmoss:['restoreMana','resistHeat','regenMana','fortifyBlock'],
  fearnog:['restoreHealth','fortifyBlock','resistCold','weaken'],shadowcap:['restoreMana','vanish','nightEye','weaken'],
  wolfsbane:['regenHealth','damageHealth','fortifyMelee','slow'],caorthann:['restoreStamina','fortifyBow','curePoison','vanish'],
  deepmoss:['restoreMana','regenHealth','nightEye','swiftness'],briarweed:['restoreStamina','slow','damageHealth','weaken'],
  luibhuisce:['restoreMana','waterBreathing','featherfall','resistHeat'],ferrousweed:['restoreHealth','fortifyBlock','resistHeat','slow'],
  graywort:['regenHealth','curePoison','vanish','quiet'],caordubh:['damageHealth','fortifyMelee','weaken','drainStamina'],
  mistfern:['restoreMana','quiet','featherfall','resistCold'],stonecress:['restoreStamina','fortifyCarry','featherfall','vanish'],
  veilwort:['restoreHealth','quiet','curePoison','featherfall'],credearg:['regenHealth','fortifyCarry','slow','swiftness'],
  duilleogghorm:['restoreMana','regenMana','waterBreathing','fortifyBow'],
  kelp:['restoreStamina','waterBreathing','slow','fortifyMelee'],sealily:['restoreMana','nightEye','regenMana','drainStamina'],
  pearlweed:['restoreHealth','waterBreathing','resistCold','fortifyBow'],
  /* S2657 — the Serpent Scale (the sea that pushes back, session 6): the sea's, the cold deep's, a hide's and a poison's; never eaten (no effect), all four found by brewing */
  serpentscale:['waterBreathing','resistCold','fortifyBlock','slow'],
  /* S1886 — the plants that mark a gate (#1164 B): each carries Night Eye or Featherfall, what a gate's dark and broken floors ask */
  lichenbloom:['restoreStamina','nightEye','fortifyBlock','resistCold'],gatelotus:['regenHealth','featherfall','waterBreathing','swiftness'],
  gateresin:['regenHealth','nightEye','featherfall','fortifyMelee'],
  caverglow:['nightEye','quiet','regenMana','fortifyCarry'], /* S1896 — Caverglow: Night Eye eaten, three from the effects on four herbs */
};
// S1939 — the Mark's nine and Aurenne's eleven (OG-039, Michael's A on #1202: all twenty, four effects, grown by island). The first is
// the atlas's (devlog 1903's list), eaten as a tincture of strength 1 for ALCH_FORTIFY_S; the other three are dealt so that every effect
// sits on 4 to 10 herbs (the rule widened from 4 to 7) and no two herbs share more than two. Priced as the herbs that share the first
// effect (their median; where none has it first, those that carry it at all). Zone 'island': no barrel, shop or gather task draws one
// until they grow. The mesh is a kin kind in the atlas's colours until the look builder's own kinds land.
const ISLAND_HERB={
  icebloom:{name:'Icebloom',island:'mark',ctx:['open','rock'],biomes:['tundra'],kin:'rosette',fx:['resistCold','slow','fortifyBlock','regenMana'],price:22,col:0xcfe8f8,stem:0x5a6a68,glow:[0xaaddff,.5,1.6],desc:'A pale flower of the snowfields, frost on its petals.'},
  frostcap:{name:'Frostcap',island:'mark',ctx:['tree'],biomes:['forest','tundra','plains','coast'],kin:'mushrooms',fx:['resistCold','nightEye','drainStamina','vanish'],price:22,col:0x7a4aa8,stem:0x3a2a4a,glow:[0xaa88ff,.4,1.4],desc:'Violet caps from the pine woods.'},
  rimeberry:{name:'Rimeberry',island:'mark',ctx:['open','house'],biomes:['moor','plains','coast'],kin:'lowbush',fx:['resistCold','regenHealth','swiftness','fortifyBow'],price:22,col:0x3a4a3a,stem:0x3a3a2a,glow:[0xcce0ff,.3,1.4],desc:'A heath shrub hung with frosted berries.'},
  snowthyme:{name:'Snowthyme',island:'mark',ctx:['open','rock'],biomes:['plains','moor','tundra'],kin:'moss',fx:['restoreStamina','resistCold','swiftness','fortifyCarry'],price:20,col:0x5a6a4a,stem:0x3a4a2a,glow:[0xeeccee,.3,1.3],desc:'Low thyme of the high pasture.'},
  pineresin:{name:'Pine Resin',island:'mark',ctx:['tree'],biomes:['forest'],kin:'clay',fx:['fortifyBow','regenHealth','fortifyBlock','curePoison'],price:30,col:0xe09020,stem:0x4a3828,glow:[0xffaa33,.5,1.5],desc:'Amber resin from a cut pine.'},
  shardmoss:{name:'Shardmoss',island:'mark',ctx:['rock'],biomes:['tundra','moor','forest'],kin:'moss',fx:['fortifyCarry','fortifyBlock','weaken','restoreStamina'],price:38,col:0x3a5a5a,stem:0x2a3a3a,glow:[0x88eeff,.6,1.6],desc:'Dark moss grown through with small crystals.'},
  glacierlily:{name:'Glacier Lily',island:'mark',ctx:['water','open'],biomes:['tundra','forest'],kin:'flowerspike',fx:['slow','resistCold','weaken','waterBreathing'],price:28,col:0xeef4fa,stem:0x4a6a50,glow:[0xddeeff,.4,1.5],desc:'A white lily from the glacier’s edge.'},
  gnarlroot:{name:'Gnarlroot',island:'mark',ctx:['rock','open'],biomes:['coast','moor','forest'],kin:'root',fx:['nightEye','fortifyCarry','featherfall','fortifyBow'],price:15,col:0x6a5a48,stem:0x4a3a2a,glow:[0xaa8866,.3,1.4],desc:'A twisted root from the cliffs.'},
  stormthistle:{name:'Stormthistle',island:'mark',ctx:['sand','water','open'],biomes:['coast','moor'],kin:'thistle',fx:['fortifyBlock','swiftness','damageHealth','waterBreathing'],price:19,col:0x5a7ac8,stem:0x5a6a58,glow:[0x88aaff,.4,1.6],desc:'A blue globe thistle of the storm coasts.'},
  sandlotus:{name:'Sandlotus',island:'aurenne',ctx:['water','sand'],biomes:['dunes','coast','swamp','plains','wastes','wasteland'],kin:'herb',fx:['resistHeat','waterBreathing','quiet','regenMana'],price:20,col:0xf0c8c0,stem:0x6a7a5a,glow:[0xffd8d0,.4,1.5],desc:'A pink lotus that flowers in the dunes.'},
  amberbloom:{name:'Amberbloom',island:'aurenne',ctx:['open','rock'],biomes:['plains','wasteland','wastes'],kin:'flowerspike',fx:['fortifyMelee','resistHeat','swiftness','fortifyBlock'],price:28,col:0xe88a20,stem:0x5a6a30,glow:[0xff9933,.5,1.6],desc:'An orange spike of the dry hills.'},
  sagepalm:{name:'Sagepalm',island:'aurenne',ctx:['open','house'],biomes:['plains','wasteland','coast','swamp'],kin:'broadleaf',fx:['resistHeat','curePoison','quiet','drainStamina'],price:20,col:0x7a9a70,stem:0x6a6a40,glow:[0xaaccaa,.3,1.5],desc:'A grey-green fan palm of the maquis.'},
  sunpetal:{name:'Sunpetal',island:'aurenne',ctx:['house','open'],biomes:['plains','coast'],kin:'cliffflower',fx:['fortifyCarry','resistHeat','featherfall','regenHealth'],price:38,col:0xf0b820,stem:0x5a7030,glow:[0xffcc33,.5,1.6],desc:'A yellow flower of the terraces.'},
  saltthorn:{name:'Saltthorn',island:'aurenne',ctx:['sand','open'],biomes:['wastes','wasteland','dunes','coast'],kin:'shrub',fx:['curePoison','resistHeat','waterBreathing','weaken'],price:22,col:0x7a9070,stem:0x7a7060,glow:[0xeeeeee,.3,1.4],desc:'A thorny shrub crusted with salt.'},
  drakesage:{name:'Drakesage',island:'aurenne',ctx:['rock'],biomes:['wasteland','wastes','plains','dunes'],kin:'herb',fx:['damageHealth','quiet','slow','vanish'],price:40,col:0x8a5ac0,stem:0x6a7058,glow:[0xaa77ee,.4,1.5],desc:'A purple sage from the limestone. Bitter.'},
  spicethorn:{name:'Spicethorn',island:'aurenne',ctx:['house','tree'],biomes:['plains','swamp','coast'],kin:'bush',fx:['restoreStamina','fortifyMelee','damageHealth','swiftness'],price:20,col:0xd02818,stem:0x3a5a28,glow:[0xff4422,.4,1.5],desc:'Red pods that burn the tongue.'},
  jadealoe:{name:'Jade Aloe',island:'aurenne',ctx:['rock','sand'],biomes:['coast','dunes','swamp'],kin:'rosette',fx:['regenHealth','curePoison','resistHeat','restoreHealth'],price:28,col:0x5a9a78,stem:0x5a6a48,glow:[0x77ccaa,.4,1.5],desc:'A thick-leaved aloe from the rocky coast.'},
  sunfungus:{name:'Sunfungus',island:'aurenne',ctx:['rock','tree'],biomes:['wastes','wasteland','swamp','dunes'],kin:'bracket',fx:['nightEye','regenMana','fortifyBow','weaken'],price:15,col:0xe8b030,stem:0x9a8670,glow:[0xffcc44,.4,1.5],desc:'A gold bracket from the canyon walls.'},
  cyprusblossom:{name:'Cypress Blossom',island:'aurenne',ctx:['tree','open'],biomes:['plains','swamp','coast'],kin:'bush',fx:['restoreMana','regenMana','quiet','vanish'],price:35,col:0xf0c0d8,stem:0x4a3a2a,glow:[0xffccee,.4,1.6],desc:'Pink blossom from the hillside groves.'},
  deserttruffle:{name:'Desert Truffle',island:'aurenne',ctx:['sand','open'],biomes:['dunes','wastes','wasteland'],kin:'clay',fx:['restoreHealth','fortifyCarry','drainStamina','regenMana'],price:14,col:0x3a2a20,stem:0x8a6a48,glow:[0xaa8866,.3,1.3],desc:'A dark truffle dug from under the sand.'}};
// what each first effect does eaten: the restores as the land herbs' medians, the rest as a tincture of strength 1
function islandHerbEat(f){if(f==='restoreHealth')return [{type:'heal',amount:15},'Restores 15 HP'];if(f==='restoreStamina')return [{type:'stamina',amount:20},'Restores 20 Stamina'];
  if(f==='restoreMana')return [{type:'mana',amount:25},'Restores 25 Mana'];if(f==='regenHealth')return [{type:'hpRegen',rate:1.5,duration:ALCH_FORTIFY_S},'+1.5 HP/s regen for 60s'];
  if(f==='damageHealth')return [{type:'damage',amount:10},'-10 HP immediately'];
  const d=ALCH_FX[f];return [{type:'fx',fx:f,s:1},d.harm?`${d.label} (harmful)`:d.buff?`${d.label} for 60s`:d.label];}
for(const k in ISLAND_HERB){const H=ISLAND_HERB[k],[eff,known]=islandHerbEat(H.fx[0]),kin=Object.keys(PLANT_KIND).find(p=>PLANT_KIND[p]===H.kin)||'firemoss',base=HERB_DEF[kin]||HERB_DEF.firemoss;
  HERB_DEF[k]=Object.assign({},base,{name:H.name,ico:'🌿',zone:'overworld',island:H.island,col:H.col,stemCol:H.stem,glowCol:H.glow[0],glowInt:H.glow[1],glowRad:H.glow[2],respawn:240,
    desc:H.desc,knownDesc:known,hiddenDesc:'',item:{name:H.name,ico:'🌿',type:'herb',effect:eff,buyPrice:H.price,sellMult:.8,weight:.1}});
  HERB_FX[k]=H.fx.slice();PLANT_KIND[k]=H.kin;}
// S1940 — grown by island (#1202 A, the atlas's lists): the twenty on their own island; the Mark's five of the game's herbs (Wolf's Bane,
// Coldmoss, Stonecress, Ferrous Weed, Cré Dearg) on the Mark, the rest of the land herbs on the Gatelands; the sea's three anywhere.
// A cell's island is its landmass's nation (nationKeyOf), fixed by the seed, so a chunk's herbs never hang on what has loaded.
for(const k of ['wolfsbane','coldmoss','stonecress','ferrousweed','credearg'])if(HERB_DEF[k])HERB_DEF[k].island='mark';
const HERB_PLACE_OVR={credearg:{ctx:['water','rock'],biomes:['plains','moor','tundra']}, /* the atlas's riverbeds of the Mark: its old dunes and wastes are Aurenne's */
  wolfsbane:{ctx:['tree'],biomes:['forest'],rare:true}}; /* the atlas's "high forests, rare": it had no place in the open world; rare is a third of the weight, and never a hotspot */
function herbIsland(k){const d=typeof HERB_DEF!=='undefined'&&HERB_DEF[k];return d&&d.zone==='sea'?null:(d&&d.island)||'gatelands';}
function herbIsleAt(x,z){try{const [i,j]=cellOf(x,z);return nationKeyOf(i,j);}catch(e){return null;}}
let HERB_ISLE_LAST=null;
// where a chest or a barrel stands: the open world under you, a gate's door, else the island you were last on outdoors
function herbIsleHere(){try{if(activeZoneId==='world'&&!(typeof isInterior==='function'&&isInterior())){const t=herbIsleAt(px,pz);if(t)HERB_ISLE_LAST=t;return t||HERB_ISLE_LAST||'gatelands';}
  if(activeZoneId==='dungeon'&&typeof currentPortal!=='undefined'&&currentPortal&&(currentPortal.zone==='world'||currentPortal.zone==='gen'))return herbIsleAt(currentPortal.x,currentPortal.z)||'gatelands';}catch(e){}
  return HERB_ISLE_LAST||'gatelands';}
// the herbs whose second effect is their hidden one's kin, so 15 eats teach it as well; the sea's three have no hidden of their own
const HERB_KIN=new Set(['firemoss','silverleaf','muirfhear','thornberry','shadowcap','deepmoss','caordubh','kelp','sealily','pearlweed']);
// a herb in the bag by its HERB_DEF key: the pick's _typeKey, which a reload drops, else its name
function herbKeyOf(it){if(!it)return null;if(it._typeKey&&HERB_FX[it._typeKey])return it._typeKey;const nm=herbDried(it)?String(it.name).slice(6):it.name; /* S2554 — a dried herb is its herb */
  if(typeof HERB_DEF!=='undefined')for(const k in HERB_DEF)if(HERB_DEF[k].name===nm)return k;
  const k=String(nm||'').toLowerCase().replace(/[^a-z]/g,'');return HERB_FX[k]?k:null;}
// S2554 — workstations B (#1883 C): a herb dried on a drying rack, known by its name, so a reload keeps it
// S2657 — a brewing ingredient's name by its key: a plant's, or one that grows nowhere (the Serpent Scale)
const HERB_ELSE={serpentscale:{name:'Serpent Scale',ico:'🐍',weight:.5,buyPrice:120,desc:'A scale off the sea serpent, as broad as a hand. It goes in a brew.'}};
function herbNameOf(k){return (HERB_DEF[k]&&HERB_DEF[k].name)||(HERB_ELSE[k]&&HERB_ELSE[k].name)||k;}
function serpentScaleItem(){const D=HERB_ELSE.serpentscale;return {name:D.name,ico:D.ico,type:'herb',weight:D.weight,buyPrice:D.buyPrice,sellMult:.8,desc:D.desc,_typeKey:'serpentscale',qty:1};}
function herbDried(it){return !!(it&&it.type==='herb'&&/^Dried /.test(String(it.name||'')));}
function driedHerbItem(k){const D=HERB_DEF[k];return {...D.item,name:'Dried '+D.item.name,_typeKey:k,qty:1};}
function herbsKnown(){return worldState.herbsKnown||(worldState.herbsKnown={fx:{},none:{}});}
// ── S2157 — the field guide (Michael's B on #1463, docs/design/rare-specimens-and-the-field-guide.md, session 1 of 3) ──
// What you have picked, kept as yours (herbsKnown().seen, in SS_CHAR_WS with the rest of it): notePlant is the named action, and the first
// pick of a kind is 10 Alchemy marks, not 1. The book, A Field Guide to the Three Islands, is drawn live from it: a page an island, and
// the sea's and the gates', each plant you have picked with where it grows, its rarity and its effects as far as you know them; the rest
// empty frames. Rarity is read from where a herb grows (HERB_PLACE, its override, ISLAND_HERB), so a new herb is graded without a list.
const FIELD_GUIDE_PRICE=20,FIRST_PICK_MARKS=10,GUIDE_PER_PAGE=6;
// an old save has no seen: what it has eaten, ground or carries counts as picked, with no marks for it
function herbsSeen(){const K=herbsKnown();if(K.seen)return K.seen;const S=K.seen={},ok=k=>typeof HERB_DEF!=='undefined'&&HERB_DEF[k];
  for(const k in HERB_CONSUME_COUNTS)if(ok(k)&&HERB_CONSUME_COUNTS[k]>0)S[k]=1;for(const k in K.fx||{})if(ok(k))S[k]=1;
  for(const it of BAG){if(!it||it.type!=='herb')continue;const k=herbKeyOf(it);if(k&&ok(k))S[k]=1;}return S;}
function plantSeen(k){return !!herbsSeen()[k];}
// the named action: a plant picked; true the first time of its kind
function notePlant(k){if(!k||typeof HERB_DEF==='undefined'||!HERB_DEF[k])return false;const S=herbsSeen();if(S[k])return false;S[k]=1;return true;}
function plantPickMarks(k){return notePlant(k)?FIRST_PICK_MARKS:1;}
function herbPlaceOf(k){if(typeof ISLAND_HERB!=='undefined'&&ISLAND_HERB[k])return ISLAND_HERB[k];if(HERB_PLACE_OVR[k])return HERB_PLACE_OVR[k];
  return typeof HERB_PLACE!=='undefined'&&HERB_PLACE[k]||null;}
// Common in 4 or more biomes, Uncommon in 2 or 3, Rare in 1, or flagged rare, or a gate's plant; the sea's grow in every island's waters
function herbRarity(k){const d=HERB_DEF[k];if(!d)return null;if(d.zone==='gate')return 'Rare';if(d.zone==='sea')return 'Common';
  const p=herbPlaceOf(k);if(!p)return 'Rare';if(p.rare)return 'Rare';const n=p.biomes.length;return n>=4?'Common':n>=2?'Uncommon':'Rare';}
const GUIDE_ISLE={gatelands:'the Gatelands',mark:'the Mark',aurenne:'Aurenne'};
const GUIDE_GROUND={rock:'on rock',open:'in the open',water:'by water',sand:'on sand',tree:'under trees',house:'by houses'};
const GUIDE_BIOME={plains:'grassland',forest:'forest',autumn:'the autumn woods',fen:'fen',swamp:'swamp',moor:'moor',tundra:'tundra',coast:'coast',dunes:'dunes',wastes:'the wastes',wasteland:'the wasteland'};
const GUIDE_GATE={lichenbloom:'On the stone about a steady gate.',gatelotus:'In the grass about a failing gate.',gateresin:'On bare stone about a gate near breaking.',caverglow:'On the walls of a lair’s way in.'};
// Session 3076 — seasons in play B (#2448; the page's A, *The herbs' year*): each herb has a season of plenty (×2 its weight where herbs are
// placed, herbCandidates) and a lean one (×0.5), by its shape: leaves and ferns in spring, berries in summer, fungi in autumn, roots in
// winter; the lean is the season across the year from it. Mosses, spikes and the rest, the sea's and the gates' have none. Nothing goes to
// zero (the field guide's rule). A chunk reads the season when it is built; nothing is saved.
const HERB_YEAR={leaf:['spring','autumn'],fern:['spring','autumn'],berry:['summer','winter'],fungus:['autumn','spring'],root:['winter','summer']},HERB_YEAR_W={plenty:2,lean:.5};
function herbYear(k){const d=typeof HERB_DEF!=='undefined'&&HERB_DEF[k];if(!d||d.zone==='sea'||d.zone==='gate')return null;return HERB_YEAR[d.shape]||null;}
function herbSeason(k,at){const Y=herbYear(k);if(!Y||typeof calDay!=='function')return null;const s=calDay(at).season;return s===Y[0]?'plenty':s===Y[1]?'lean':null;}
function herbSeasonW(k,at){const r=herbSeason(k,at);return r?HERB_YEAR_W[r]:1;}
function herbWhere(k){const d=HERB_DEF[k];if(!d)return '';if(d.zone==='gate')return GUIDE_GATE[k]||'About the gates.';if(d.zone==='sea')return 'On the sea floor, in any island’s waters.';
  const p=herbPlaceOf(k),isle=GUIDE_ISLE[herbIsland(k)]||'the Gatelands';if(!p)return isle[0].toUpperCase()+isle.slice(1)+'.';
  const gr=p.ctx.map(c=>GUIDE_GROUND[c]||c),bi=p.biomes.map(b=>GUIDE_BIOME[b]||b);
  const Y=herbYear(k); /* S3076 — its season of plenty */
  return (isle[0].toUpperCase()+isle.slice(1))+': '+gr.join(', ')+'; '+bi.join(', ')+'.'+(Y?' Plentiful in '+Y[0]+'.':'');}
function herbFxLine(k){const fx=HERB_FX[k];if(!fx){const d=HERB_DEF[k];return d&&d.knownDesc||'';}
  return fx.map((f,i)=>herbFxKnown(k,i)?(ALCH_FX[f]?ALCH_FX[f].label:f):'?').join(' · ');}
// the guide's sections, in HERB_DEF's order: each island's herbs, then the sea's and the gates'
function guideSections(){if(typeof ensureSeaHerbs==='function')try{ensureSeaHerbs();}catch(e){}
  const sec=[['THE GATELANDS',[]],['THE MARK',[]],['AURENNE',[]],['THE SEA AND THE GATES',[]]],at={gatelands:0,mark:1,aurenne:2};
  for(const k in HERB_DEF){const d=HERB_DEF[k];const i=d.zone==='sea'||d.zone==='gate'?3:at[herbIsland(k)];sec[i==null?0:i][1].push(k);}return sec;}
function fieldGuideCount(){let n=0,of=0;for(const [,ks] of guideSections())for(const k of ks){of++;if(plantSeen(k))n++;}return {n,of};}
function fieldGuidePages(){const sec=guideSections(),C=fieldGuideCount();
  const head='A FIELD GUIDE TO THE THREE ISLANDS\n\nWhat grows on the Gatelands, the Mark and Aurenne, in their waters and about the gates. A plant is entered here once you have picked it; the empty frames are those still to find.\n\n'+C.n+' of '+C.of+' found.\n\n'+
    sec.map(([t,ks])=>t[0]+t.slice(1).toLowerCase().replace(/\b(gatelands|mark|aurenne|sea|gates)\b/g,w=>w[0].toUpperCase()+w.slice(1))+': '+ks.filter(plantSeen).length+' of '+ks.length).join('\n');
  const pages=[head];
  for(const [t,ks] of sec){const parts=Math.ceil(ks.length/GUIDE_PER_PAGE);
    for(let p=0;p<parts;p++){const rows=ks.slice(p*GUIDE_PER_PAGE,(p+1)*GUIDE_PER_PAGE).map(k=>{if(!plantSeen(k))return '— an empty frame —';const d=HERB_DEF[k];
        return d.name+' — '+herbRarity(k)+'\n'+herbWhere(k)+'\n'+herbFxLine(k);});
      pages.push(t+(parts>1?' ('+(p+1)+' of '+parts+')':'')+'\n\n'+rows.join('\n\n'));}}
  /* S2160 — the rare specimens: named once picked or looked at shut, with their hour once known */
  if(typeof SPEC_DEF!=='undefined'){const S=specKnown(),ks=Object.keys(SPEC_DEF);pages[0]+='\nRare specimens: '+ks.filter(k=>S.seen[k]).length+' of '+ks.length;
    const rows=ks.map(k=>{const D=SPEC_DEF[k];if(!S.seen[k]&&!S.cond[k])return '— an empty frame —';const isle=GUIDE_ISLE[D.island];
      return D.name+' — Rare'+(S.seen[k]?'':' (seen shut)')+'\n'+isle[0].toUpperCase()+isle.slice(1)+': '+(D.ground?SPEC_GROUND[D.ground]:D.biomes.map(b=>GUIDE_BIOME[b]||b).join(', '))+(D.water==='bank'?', on river banks':D.water?', by water':'')+'.\n'+(S.cond[k]?SPEC_WHEN[D.open]:'When it opens is not yet known.')+(S.seen[k]?'\nIn the mortar: '+specCatLine(k):'');});
    for(let p=0;p<rows.length;p+=GUIDE_PER_PAGE)pages.push('RARE SPECIMENS'+(rows.length>GUIDE_PER_PAGE?' ('+(p/GUIDE_PER_PAGE+1)+' of '+Math.ceil(rows.length/GUIDE_PER_PAGE)+')':'')+'\n\n'+rows.slice(p,p+GUIDE_PER_PAGE).join('\n\n'));}
  return pages;}
BOOKS.push({id:'field_guide',name:'A Field Guide to the Three Islands',ico:'📗',attr:null,get pages(){return fieldGuidePages();}});
function fieldGuideFor(h){if(!h||!(h.type==='potion'||h.type==='apothecary'))return [];const def=BOOKS.find(b=>b.id==='field_guide');const it=makeBookItem(def);it.buyPrice=FIELD_GUIDE_PRICE;return [it];}
// ── S2160 — rare specimens (#1463 B, session 2 of 3: placement, hours and buds) ──
// Not herbs: no row in HERB_DEF or HERB_FX, so the four-effect pool and its suites stand. Each grows in patches on its own island,
// 4 to 6 tries a cell of 2 to 4 plants, placed once per cell from the cell's hash and stable reads only (the cell's and its eight
// neighbours' regions, rawH, the cell's sites), so a patch never hangs on what has loaded; each plant is <i>,<j>:sp:<kind>:<n>:<m>.
// It opens at its hour or in its weather and is a closed bud otherwise (specOpen). E at a bud writes its condition into your guide
// (learnSpecCond, the character's); E at an open one picks it (pickSpec): 10 Alchemy marks the first time, 1 after, the plant gone
// for SPEC_REGROW_D game days (worldState.picked, the world's). S2165: Skyshard and Saltcrystal, the last two (Michael's B named both); a
// fell is the Mark's open ground above SPEC_FELL m (the page's 250 m is above every hill the Mark has: its highest is about 126 m), a
// shore Aurenne's coast below SPEC_SHORE m. The stand-in mesh is a kin herb's, whole when open and small and shut as a bud, until the
// bodies builder's nine land. The catalysts and the study are session 3.
const SPEC_DEF={
  whispercap:{name:'Whispercap',island:'gatelands',kin:'shadowcap',biomes:['forest','autumn'],open:'dusk',price:45,eat:'stamina',desc:'A grey fungus of the old woods.'},
  moonfenorchid:{name:'Moonfen Orchid',island:'gatelands',kin:'veilwort',biomes:['moor','swamp','fen'],water:'wet',open:'clearNight',price:70,eat:'mana',desc:'A pale orchid of the moor pools.'},
  bloodreed:{name:'Bloodreed',island:'gatelands',kin:'muirfhear',biomes:['plains','forest','autumn','moor','fen','swamp'],water:'bank',open:'rain',price:50,eat:'health',desc:'A red-stemmed reed of the river margins.'},
  ironleaf:{name:'Ironleaf',island:'mark',kin:'coldmoss',biomes:['tundra'],open:'snow',price:55,eat:'health',desc:'A dark leaf that unrolls under snow.'},
  snowshroom:{name:'Snowshroom',island:'mark',kin:'frostcap',biomes:['forest'],open:'dawn',price:45,eat:'stamina',desc:'A white fungus of the spruce woods.'},
  miragebloom:{name:'Miragebloom',island:'aurenne',kin:'sandlotus',biomes:['dunes'],open:'noonClear',price:70,eat:'mana',desc:'A flower of the dunes that opens in the noon glare.'},
  sunglass:{name:'Sunglass',island:'aurenne',kin:'shardmoss',biomes:['dunes','wastes','wasteland'],open:'afterStorm',price:90,eat:'mana',desc:'Sand fused to glass where lightning struck.'},
  skyshard:{name:'Skyshard',island:'mark',kin:'shardmoss',biomes:['tundra','moor'],ground:'fell',open:'afterStorm',price:90,eat:'mana',desc:'A clear crystal of the high fells, bared by the storm’s rain.'},
  saltcrystal:{name:'Saltcrystal',island:'aurenne',kin:'shardmoss',biomes:['coast'],ground:'shore',open:'dry',price:60,eat:'stamina',desc:'Salt grown into clear cubes where the shore has dried.'}};
const SPEC_FELL=60,SPEC_SHORE=6,SPEC_DRY_D=2;
const SPEC_REGROW_D=7,SPEC_RAIN_AFTER=120,SPEC_STORM_AFTER=360;
const SPEC_GROUND={fell:'the high fells, above 60 m',shore:'coast sand by the sea'};
const SPEC_WHEN={dusk:'It opens at dusk.',clearNight:'It opens at night under a clear sky.',rain:'It opens in the rain, and for a while after.',snow:'It opens under snow.',
  dawn:'It opens at dawn.',noonClear:'It opens at noon under a clear sky.',afterStorm:'It opens after a storm.',dry:'It opens after two dry days.'};
// the named action for the weather's history (the world's, worldState.wxSeen): the last minute it rained and the last it stormed
function noteWeather(){if(typeof WX==='undefined')return;const t=WX.type,W=worldState.wxSeen||(worldState.wxSeen={}),now=gameMinNow();
  if(t==='rain'||t==='storm')W.rain=now;if(t==='storm')W.storm=now;}
function specClear(){return typeof WX!=='undefined'&&WX.type==='clear';}
function specOpen(kind){const D=SPEC_DEF[kind];if(!D)return false;const h=gameHour(),W=worldState.wxSeen||{},now=gameMinNow(),t=typeof WX!=='undefined'?WX.type:'clear';
  switch(D.open){case 'dusk':return h>=19&&h<22;case 'dawn':return h>=5&&h<8;case 'clearNight':return (h>=22||h<4)&&specClear();case 'noonClear':return h>=11&&h<15&&specClear();
    case 'rain':return t==='rain'||t==='storm'||(W.rain!=null&&now-W.rain<=SPEC_RAIN_AFTER);case 'snow':return typeof WX!=='undefined'&&WX.cover>=.5;
    case 'afterStorm':return t!=='storm'&&W.storm!=null&&now-W.storm<=SPEC_STORM_AFTER;
    case 'dry':return t!=='rain'&&t!=='storm'&&(W.rain==null||now-W.rain>=SPEC_DRY_D*1440);}return false;}
// the biome at a spot from the cell's and its neighbours' regions (lairBiome's read), never REGIONS
function specBiome(x,z){const [ci,cj]=cellOf(x,z);let best=null,bw=0;for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){const c=getCell(i,j);if(!c||!c.regions)continue;
    for(const r of c.regions){const d=Math.hypot(x-r.x,z-r.z)/r.r,w=Math.max(0,1-d);if(w>bw||(!bw&&(!best||d<best._d))){bw=w;best=r;r._d=d;}}}return best?best.biome:null;}
// by a river or a lake: within SPEC_BANK m of its water, read from the routed carve grid (RVG, the same whether a cell is loaded or not)
const SPEC_BANK=12,_specRs=[0,0];
function specWaterNear(x,z){if(typeof RVG==='undefined')return false;if(!RV.ready)routeWorld();const bk=RVG.get(sgKey(Math.floor(x/RVSG),Math.floor(z/RVSG)));if(!bk)return false;
  for(const e of bk){if(e.lk){if(Math.hypot(x-e.lk.x,z-e.lk.z)<e.lk.r+SPEC_BANK)return true;continue;}riverSample(e.rv,e.i0,e.i1,x,z,_specRs);if(_specRs[0]<_specRs[1]+SPEC_BANK)return true;}return false;}
const SPEC_CELLS=new Map();
function specCell(i,j){const key=i+','+j;if(SPEC_CELLS.has(key))return SPEC_CELLS.get(key);const out=[];SPEC_CELLS.set(key,out);
  let isle;try{isle=nationKeyOf(i,j);}catch(e){return out;}const c=getCell(i,j);const sites=[];for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){const n=getCell(a,b);if(n&&n.sites)sites.push(...n.sites);}
  const x0=i*SIZE,z0=j*SIZE;
  for(const kind in SPEC_DEF){const D=SPEC_DEF[kind];if(D.island!==isle)continue;const R=seededRng('spec',key+':'+kind),n=4+Math.floor(R()*3);
    for(let p=0;p<n;p++){let at=null;
      for(let t=0;t<(D.water==='bank'||D.ground?300:40)&&!at;t++){const x=x0+40+R()*(SIZE-80),z=z0+40+R()*(SIZE-80);if(D.water==='bank'&&!specWaterNear(x,z))continue;const y=rawH(x,z);if(y<1.6)continue;
        if(D.ground==='fell'&&y<SPEC_FELL)continue;if(D.ground==='shore'&&y>=SPEC_SHORE)continue;
        const b=specBiome(x,z);if(!D.biomes.includes(b))continue;if(D.water==='wet'&&b==='moor'&&!specWaterNear(x,z))continue; /* the moor's pools; a fen or a swamp is wet ground */
        if(sites.some(s=>Math.hypot(s.x-x,s.z-z)<(s.pad||30)+20))continue;at=[x,z];}
      if(!at)continue;const m=2+Math.floor(R()*3);
      for(let q=0;q<m;q++){const a=R()*Math.PI*2,r=q?1.2+R()*2:0;out.push({id:key+':sp:'+kind+':'+p+':'+q,kind,x:at[0]+Math.cos(a)*r,z:at[1]+Math.sin(a)*r,ph:R()*Math.PI*2});}}}
  return out;}
const SPECS=[];
function specGeo(kind){const D=SPEC_DEF[kind];try{return typeof plantGeo==='function'?plantGeo(D.kin,false):null;}catch(e){return null;}}
// a chunk's specimens, when it builds (called from spawnChunkVeins)
function spawnChunkSpecs(ch){if(typeof getCell!=='function')return;const x0=ch.cx*CHUNK,z0=ch.cz*CHUNK,[i,j]=cellOf(x0+CHUNK/2,z0+CHUNK/2);
  for(const p of specCell(i,j)){if(p.x<x0||p.x>=x0+CHUNK||p.z<z0||p.z>=z0+CHUNK)continue;const s={...p,g:null,ch};
    try{const geo=specGeo(p.kind);if(geo){const m=new THREE.Mesh(geo,typeof PLANT_MAT!=='undefined'?PLANT_MAT:new THREE.MeshLambertMaterial({vertexColors:true}));m.name='spec';m.receiveShadow=true;
      m.position.set(p.x,worldH(p.x,p.z),p.z);m.rotation.y=p.ph;s.g=m;ch.group.add(m);}}catch(e){}
    SPECS.push(s);specShow(s);}}
function specLive(s){return !s.g||!!(s.g.parent&&s.g.parent.parent);}
function specGone(s){const P=worldState.picked,t=P&&P[s.id];return t!=null&&gameMinNow()-t<SPEC_REGROW_D*1440;}
// open, a bud, or gone: the stand-in whole (×1.444, the herbs' true size), shut small, or hidden
function specShow(s){if(!s.g)return;const gone=specGone(s),open=specOpen(s.kind),K=typeof herbLift==='function'?herbLift():1;s.g.visible=!gone;
  if(open)s.g.scale.set(K,K,K);else s.g.scale.set(K*.45,K*.3,K*.45);s.shown=gone?'gone':open?'open':'bud';}
let _specT=0;
function tickSpecs(dt){_specT-=dt;if(_specT>0)return;_specT=1;noteWeather();
  for(let i=SPECS.length-1;i>=0;i--){const s=SPECS[i];if(!specLive(s)){SPECS.splice(i,1);continue;}if(Math.abs(s.x-px)<150&&Math.abs(s.z-pz)<150)specShow(s);}}
function specNear(){if(activeZoneId!=='world'||(typeof isInterior==='function'&&isInterior()))return null;let best=null,bd=TOUCH;
  for(const s of SPECS){if(!specLive(s)||specGone(s))continue;const d=Math.hypot(px-s.x,pz-s.z);if(d<bd){bd=d;best=s;}}return best;}
function specKnown(){const K=herbsKnown();return K.spec||(K.spec={seen:{},cond:{}});}
// the named actions: a condition learnt at a bud, a specimen picked
function learnSpecCond(kind){const S=specKnown();if(S.cond[kind])return false;S.cond[kind]=1;return true;}
function specItem(kind){const D=SPEC_DEF[kind],e=D.eat==='health'?[{type:'heal',amount:15},'Restores 15 HP']:D.eat==='stamina'?[{type:'stamina',amount:20},'Restores 20 Stamina']:[{type:'mana',amount:25},'Restores 25 Mana'];
  return {name:D.name,ico:'✿',type:'herb',spec:kind,effect:e[0],knownDesc:e[1],buyPrice:D.price,sellMult:.8,weight:.1,qty:1};}
function pickSpec(s){if(!s||specGone(s))return {why:''};const D=SPEC_DEF[s.kind];
  if(!specOpen(s.kind)){const fresh=learnSpecCond(s.kind);return {bud:true,said:`${D.name}: a closed bud. ${SPEC_WHEN[D.open]}`,fresh};}
  const it=specItem(s.kind);if(!canCarry(it))return {why:'Too heavy to carry!'};
  const S=specKnown(),first=!S.seen[s.kind];S.seen[s.kind]=1;learnSpecCond(s.kind);specObserve(s.kind);
  (worldState.picked||(worldState.picked={}))[s.id]=gameMinNow();bagAdd(it);skillUse('alchemy',first?FIRST_PICK_MARKS:1,s.id);specShow(s);
  return {picked:D.name,first};}
function specUse(s){const r=pickSpec(s);if(r.why){if(r.why)showMsg(r.why,'#cc8844');return;}
  if(r.bud){showMsg(r.said,'#c8b8e8');if(r.fresh)addLog('✿',r.said);return;}
  addLog('✿','Picked '+r.picked);if(typeof sndPick==='function')sndPick(SPEC_DEF[s.kind].kin); /* S2704 */showMsg('Picked '+r.picked+'!','#e8c8f0');}
function specPrompt(s){const D=SPEC_DEF[s.kind];return specOpen(s.kind)?`Press 'E' to pick the ${D.name}`:`A closed bud · E to look closer`;}
// ── S2159 — the specimens in the mortar (#1463 B, session 3 of 3): each a catalyst, one a grinding, riding with the herbs (brewMax unchanged)
// and spent. What it does is hidden until learnt, by any of three (OG-097, Morrowind's learning by doing): observe (pick SPEC_OBSERVE open
// ones), study (an hour at an apothecary's table, your house's workbench or your ship's still, spending one), experiment (grind with it once).
// It works whether learnt or not; learning only names it, on the brewing page and in the guide.
const SPEC_CAT={revealing:{name:'Revealing',says:'the brew teaches every effect of every herb in it'},steeping:{name:'Steeping',says:'strength ×1.25'},
  venom:{name:'Venom',says:'a poison coats a blade for 6 blows, not 3'},lasting:{name:'Lasting',says:'a tincture’s time ×2'},
  clean:{name:'Clean',says:'a harmful effect is left out, and the rest is a tincture'},
  steeping2:{name:'Steeping',says:'strength ×1.4'},binding:{name:'Binding',says:'herbs with nothing shared make a brew of each one’s first effect'}};
const SPEC_CAT_OF={whispercap:'revealing',moonfenorchid:'steeping',bloodreed:'venom',ironleaf:'lasting',snowshroom:'clean',miragebloom:'lasting',sunglass:'revealing',skyshard:'steeping2',saltcrystal:'binding'};
const SPEC_STEEP=1.25,SPEC_STEEP2=1.4,SPEC_VENOM_BLOWS=6,SPEC_LAST=2,SPEC_OBSERVE=3,SPEC_STUDY_MIN=60;
// the named action: a catalyst learnt (the character's, herbsKnown().spec.cat); true the first time
function learnSpecimen(kind){if(!SPEC_DEF[kind])return false;const S=specKnown(),C=S.cat||(S.cat={});if(C[kind])return false;C[kind]=1;return true;}
function specCatKnown(kind){const S=specKnown();return !!(S.cat&&S.cat[kind]);}
function specCatLine(kind){const c=SPEC_CAT[SPEC_CAT_OF[kind]];return specCatKnown(kind)&&c?`${c.name}: ${c.says}`:'— unknown —';}
// observe: each open one picked counts; the third teaches it
function specObserve(kind){const S=specKnown(),O=S.picks||(S.picks={});O[kind]=(O[kind]||0)+1;return O[kind]>=SPEC_OBSERVE&&learnSpecimen(kind);}
// where a specimen can be studied: an apothecary's room, your house's workbench, your ship's still
function studyWhere(){if(typeof isInterior==='function'&&isInterior()&&typeof currentHouse!=='undefined'&&currentHouse&&(currentHouse.type==='potion'||currentHouse.type==='apothecary'))return 'the apothecary’s table';
  if(typeof homeFitHere==='function'&&homeFitHere('bench'))return 'your workbench';if(typeof shipFitAtHand==='function'&&shipFitAtHand('still'))return 'the still';return null;}
function specInBag(kind){return BAG.findIndex(b=>b&&b.type==='herb'&&b.spec===kind);}
// the named action: an hour's study, one specimen spent. Returns {done, said} or {why}
function studySpecimen(kind){if(!SPEC_DEF[kind])return {why:''};if(specCatKnown(kind))return {why:'You know it already.'};const at=studyWhere();if(!at)return {why:'Study wants a table: an apothecary’s, your workbench, or a ship’s still.'};
  if(!bagTake(b=>b.type==='herb'&&b.spec===kind,1))return {why:`You have no ${SPEC_DEF[kind].name}.`};
  worldState.gameTimeMinutes=((worldState.gameTimeMinutes||0)+SPEC_STUDY_MIN)%1440;worldState.gameTimeAbsMinutes=(worldState.gameTimeAbsMinutes||0)+SPEC_STUDY_MIN;
  learnSpecimen(kind);skillUse('alchemy',8);const c=SPEC_CAT[SPEC_CAT_OF[kind]];return {done:true,said:`An hour over the ${SPEC_DEF[kind].name} at ${at}. In the mortar it is ${c.name}: ${c.says}.`};}
function specInBagList(){const m=new Map();BAG.forEach(b=>{if(b&&b.type==='herb'&&b.spec&&SPEC_DEF[b.spec])m.set(b.spec,(m.get(b.spec)||0)+(b.qty||1));});return [...m].map(([k,n])=>({k,n,name:SPEC_DEF[k].name}));}
// S1499 — Tell (Alchemy 25): a herb's hidden effect is learnt at 5 eats, not HIDDEN_UNLOCK_COUNT's 15
function herbTellCount(){return perk('alchemy',25)?5:HIDDEN_UNLOCK_COUNT;}
function herbFxKnown(k,i){const n=HERB_CONSUME_COUNTS[k]||0;if(i===0&&n>0)return true;if(i===1&&HERB_KIN.has(k)&&n>=herbTellCount())return true;const f=herbsKnown().fx[k];return !!(f&&f[i]);}
function learnHerbFx(k,i){const K=herbsKnown();const f=K.fx[k]||(K.fx[k]=[0,0,0,0]);const was=herbFxKnown(k,i);f[i]=1;return !was;}
function brewPairKey(a,b){return [a,b].sort().join('|');}
function alchStrength(){return skillMult('alchemy')*(1+.01*attrEff('intelligence'));} /* S2554 — the ship's still is a still now (stillHere), not S1733's ×1.10 on the mortar */
function gameDayNow(){return Math.floor((worldState.gameTimeAbsMinutes||0)/1440);}
function brewTurned(it){return !!(it&&it.brew&&!it.brew.draught&&gameDayNow()-it.brew.day>=TINCTURE_TURN_DAYS&&!perk('alchemy',75));} /* S2554 — a draught never turns */
function brewStrength(it){return it.brew.s*(brewTurned(it)?.5:1);}
function brewMax(){return perk('alchemy',50)?3:2;}
// what these herbs would make: every effect at least two of them carry; a harmful one makes it a poison of the harmful alone
function brewShared(keys){const c={};keys.forEach(k=>new Set(HERB_FX[k]||[]).forEach(f=>{c[f]=(c[f]||0)+1;}));
  const fx=Object.keys(c).filter(f=>c[f]>=2);const harm=fx.filter(f=>ALCH_FX[f].harm);return {fx:harm.length?harm:fx,poison:harm.length>0,all:fx};}
function hasMortar(){return BAG.some(b=>b&&b.name===MORTAR_NAME);}
function brewName(fx,poison){const l=fx.map(f=>ALCH_FX[f].label);return (poison?'Poison of ':'Tincture of ')+(l.length>1?l.slice(0,-1).join(', ')+' and '+l[l.length-1]:l[0]);}
// grind the herbs (HERB_DEF keys, one of each from the bag) into a tincture or a poison. Returns {made, item, learnt, kept}
function brewHerbs(keys,cat){
  keys=[...new Set(keys)];
  if(!hasMortar())return {made:false,why:'You need a mortar and pestle.'};
  if(cat&&(!SPEC_DEF[cat]||specInBag(cat)<0))return {made:false,why:'You do not have that specimen.'}; /* S2159 — one catalyst a grinding */
  const C=cat?SPEC_CAT_OF[cat]:null;
  if(keys.length<2||keys.length>brewMax())return {made:false,why:brewMax()===3?'Two or three herbs.':'Two herbs.'};
  const idx=keys.map(k=>{const d=BAG.findIndex(b=>b&&herbDried(b)&&herbKeyOf(b)===k);return d>=0?d:BAG.findIndex(b=>b&&b.type==='herb'&&herbKeyOf(b)===k);}); /* S2554 — a dried one first */
  if(idx.some(i=>i<0))return {made:false,why:'You do not have those herbs.'};
  const sh=brewShared(keys),K=herbsKnown(),dryK=1+DRIED_K*(idx.filter(i=>i>=0&&herbDried(BAG[i])).length/keys.length);
  if(C==='clean'&&sh.poison){const rest=sh.all.filter(f=>!ALCH_FX[f].harm);if(!rest.length)return {made:false,kept:true,why:'Nothing is left but harm. The herbs are kept.'};sh.fx=rest;sh.poison=false;}
  let bound=false;if(!sh.all.length&&C==='binding'){const f1=[...new Set(keys.map(k=>HERB_FX[k][0]))],harm=f1.filter(f=>ALCH_FX[f].harm); /* S2165 — Binding: each one's first effect */
    sh.fx=harm.length?harm:f1;sh.poison=harm.length>0;sh.all=f1;bound=true;}
  if(!sh.all.length){for(let i=0;i<keys.length;i++)for(let j=i+1;j<keys.length;j++)K.none[brewPairKey(keys[i],keys[j])]=1;
    return {made:false,kept:true,why:'Nothing between them. The herbs are kept.'};}
  const newPair=keys.some((a,i)=>keys.some((b,j)=>j>i&&!(K.pairs&&K.pairs[brewPairKey(a,b)])));
  K.pairs=K.pairs||{};for(let i=0;i<keys.length;i++)for(let j=i+1;j<keys.length;j++)K.pairs[brewPairKey(keys[i],keys[j])]=1;
  const learnt=[];keys.forEach(k=>HERB_FX[k].forEach((f,i)=>{if(((bound?i===0:sh.all.includes(f))||C==='revealing')&&learnHerbFx(k,i))learnt.push(k+':'+f);}));
  idx.sort((a,b)=>b-a).forEach(i=>{const b=BAG[i];b.qty=(b.qty||1)-1;if(b.qty<=0)BAG.splice(i,1);});
  let catNew=false;if(cat){bagTake(b=>b.type==='herb'&&b.spec===cat,1);catNew=learnSpecimen(cat);} /* experiment: grinding with it teaches it */
  const s=+(alchStrength()*dryK*(C==='steeping'?SPEC_STEEP:C==='steeping2'?SPEC_STEEP2:1)).toFixed(3),day=gameDayNow(); /* S2554 — dried herbs ×1.10 */
  const item={name:brewName(sh.fx,sh.poison),ico:sh.poison?'☠️':'🧪',type:'potion',weight:.5,sellMult:.4,
    buyPrice:Math.max(...sh.fx.map(f=>ALCH_FX[f].price||25)),brew:{fx:sh.fx,s,day,poison:sh.poison}};
  if(C==='venom'&&sh.poison)item.brew.blows=SPEC_VENOM_BLOWS;if(C==='lasting'&&!sh.poison)item.brew.last=SPEC_LAST;
  item.brewKey=sh.fx.join('+')+'@'+s+'/'+day+(item.brew.blows?'/b'+item.brew.blows:'')+(item.brew.last?'/l'+item.brew.last:'');
  const n=perk('alchemy',100)?2:1;if(n>1)item.qty=n; /* S1499 — Double measure (Alchemy 100): two from one grinding */
  bagAdd(item);
  brewNote(keys,cat,sh.fx,sh.poison);
  skillUse('alchemy',8+(newPair?25:0));
  return {made:true,item:BAG.find(b=>sameStack(b,item))||item,learnt,newPair,n,cat:cat||null,catNew};
}
// drink a tincture, or coat the blade with a poison
let BLADE_POISON=null;
function useTincture(i){
  const it=BAG[i];if(!it||!it.brew)return;const s=brewStrength(it),fx=it.brew.fx.slice();
  if(it.brew.poison){const w=EQ.weapon;if(!w||(typeof _isBowEquipped==='function'&&_isBowEquipped())){showMsg('Poison needs a blade in your hand.','#cc8844');return;}
    BLADE_POISON={fx,s,blows:it.brew.blows||POISON_BLOWS,name:it.name};it.qty=(it.qty||1)-1;if(it.qty<=0)BAG.splice(i,1);
    showMsg(`${it.name} coats your ${w.name}.`,'#9adf9a');if(typeof renderHubInv==='function')renderHubInv();return;}
  if(DRINK){showMsg('You are still drinking.','#cc8844');return;}
  const nm=it.name;it.qty=(it.qty||1)-1;if(it.qty<=0)BAG.splice(i,1);
  const L=it.brew.last||1;startDrink(()=>drinkBrew(fx,s,nm,L),nm);
}
function drinkBrew(fx,s,nm,L){const said=[];L=L||1; /* S2159 — Lasting: a buff's time and a sense's (Night Eye, Water Breathing) ×L */
  fx.forEach(f=>{const d=ALCH_FX[f];if(d.drink){if(L>1&&(f==='nightEye'||f==='waterBreathing')){const k=f==='nightEye'?'nighteye':'waterbreath';said.push(d.drink(s));SPELL_FX[k]=Math.max(SPELL_FX[k]||0,performance.now()+60000*s*L);}else said.push(d.drink(s));}
    else if(d.buff){const B={duration:ALCH_FORTIFY_S,...d.buff(s),label:d.label,col:d.col};B.duration*=L;_applyBuff(B);}});
  if(said.length)showMsg(`${nm} — ${said.join(', ')}`,ALCH_FX[fx[0]].col);
  if(typeof updateHUD==='function')updateHUD();}
// a landed blow with a poisoned blade (74's resolver): each harmful effect on the foe, three blows
function bladePoisonHit(e){const P=BLADE_POISON;if(!P||!e||e.hp<=0)return 0;let d=0;
  P.fx.forEach(f=>{d+=ALCH_FX[f].harm(e,P.s)||0;});e.alert=true;
  if(--P.blows<=0){BLADE_POISON=null;showMsg('The poison is spent.','#888888');}
  return d;}
// S1602 — and magic B's riders: Fréamh's root holds it where it stands, Sioc's slow takes 30% (the slower of the two slows wins)
function foeSlowMult(e){if(!e)return 1;if(e._rootUntil>playClockS)return 0;let m=e._slowUntil>playClockS?FOE_SLOW:1;
  if(e._riderSlowUntil>playClockS&&typeof RIDER_SLOW_MULT!=='undefined')m=Math.min(m,e._riderSlow!=null?e._riderSlow:RIDER_SLOW_MULT);return m;} /* S1625 — Uisce 75's deeper slow */
// the brewing page's text for a tincture in the bag
function brewLines(it){const b=it.brew;if(!b)return '';const t=brewTurned(it),s=brewStrength(it);
  return b.fx.map(f=>`<div class="bt-row" style="color:${ALCH_FX[f].col}">${ALCH_FX[f].label}</div>`).join('')+
    `<div class="bt-row" style="color:#a08860;font-size:9px">${b.poison?'Coats a blade for '+(b.blows||POISON_BLOWS)+' blows':'Strength ×'+s.toFixed(2)+(b.last?' · lasts ×'+b.last:'')}${t?' · turned':''}</div>`;}
// the mortar at an apothecary and the Mages' Guild (40 gold, weight 1)
const MORTAR_ITEM={name:MORTAR_NAME,ico:'🥣',type:'misc',weight:1,buyPrice:40,sellMult:.4};
function mortarFor(h){return h&&(h.type==='potion'||h.type==='apothecary'||h.type==='guild_m')?[{...MORTAR_ITEM}]:[];}
// S1837 — naval combat's fire pot (Michael's B on #1064, docs/design/naval-combat.md; his A on #1108): an empty clay pot, 3 gold and half
// a weight, sold at an apothecary and a goods shop; at the mortar, from Alchemy 25, a clay pot and a pitch are sealed into a fire pot
// (one a time, an Alchemy use as a grinding is). Thrown from the bag at a ship (throwPot, js/86-world-crime.js).
const CLAY_POT_ITEM={name:'Clay Pot',ico:'🏺',type:'misc',weight:.5,buyPrice:3,sellMult:.4};
const FIRE_POT_ITEM={name:'Fire Pot',ico:'🏺',type:'misc',weight:1,buyPrice:11,sellMult:.3,firePot:true};
const FIRE_POT_ALCH=25;
function clayPotFor(h){return h&&(h.type==='potion'||h.type==='apothecary'||h.type==='misc')?[{...CLAY_POT_ITEM}]:[];}
function clayPotCount(){return bagCount(b=>b.name===CLAY_POT_ITEM.name);}
function firePotCount(){return bagCount(b=>!!b.firePot);}
// why a fire pot cannot be sealed now, or null
function sealPotWhy(){if(skillLv('alchemy')<FIRE_POT_ALCH)return `Sealing a fire pot wants Alchemy ${FIRE_POT_ALCH}.`;if(clayPotCount()<1)return 'It needs a clay pot.';
  if(pitchCount()<1)return 'It needs a pitch.';return null;}
// the named action: a clay pot and a pitch from the bag, a fire pot into it
function sealFirePot(){const why=sealPotWhy();if(why)return why;bagTake(b=>b.name===CLAY_POT_ITEM.name,1);bagTake(b=>b.name===SURV_ITEMS.pitch.name,1);
  bagAdd({...FIRE_POT_ITEM});skillUse('alchemy',8);addLog('🏺','Sealed a fire pot');return true;}

// ── S2554 — Workstations B, session 1 (Michael's C on #1883, `docs/design/workstations.md`): dried herbs and the draught ──
// Prepare: a herb hung on a drying rack (a smith's, a harbour's goods shop's, your house's: A's racks, no salt) comes down Dried in the
// rack's 6 hours, 4 to a rack; a dried herb grinds at ×1.10 (in part, a third or a half, when only some of the grinding is dried).
// Heat and distil: at a still, an apothecary's (5 gold), the Mages' Guild's (free to its members) or your ship's, two tinctures of one
// brew (the same effects) run into one Draught at ×1.35 of their mean, catalysts' riders kept, in a game hour and an Alchemy use of 10.
// A draught never turns. Poisons are not distilled: a draught is drunk. The vial, your house's still and the stations as E points are
// session 2, the recipe leaf session 3. Distilling rolls nothing.
// S2560 — session 2. Bottle: a draught is run into a Glass Vial (2 gold, 0.1 kg; every apothecary, and a goods shop in Aurenne, the
// canon's glass), taken as it is made; with no vial the still refuses. Your house's still is a seventh fitting (60 gold and 2 bronze
// ingots), free. The drawn apothecaries (the Gatelands village's, Aurenne's, the Mark's healer's hall) keep their still at the kit's
// *distil* station: there the still is within STILL_REACH of it, E on it opens the page, and the rest of the room is the counter's.
// A room with no still drawn (a town's merchant's house, a generated room, the Mages' Guild) is at its still anywhere, as before.
const DRIED_K=.10,DRAUGHT_K=1.35,STILL_FEE=5,STILL_MIN=60,DRAUGHT_W=.2,STILL_REACH=2;
const VIAL_ITEM={name:'Glass Vial',ico:'🧴',type:'misc',weight:.1,buyPrice:2,sellMult:.4,vial:1};
function vialFor(h){if(!h)return [];if(h.type==='potion'||h.type==='apothecary')return [{...VIAL_ITEM}];
  if(h.type!=='misc')return [];try{const t=h.siteId&&typeof siteAnywhere==='function'&&siteAnywhere(h.siteId);if(t&&nationKeyOf(...cellOf(t.x,t.z))==='aurenne')return [{...VIAL_ITEM}];}catch(e){}return [];}
function vialCount(){return bagCount(b=>!!b.vial);}
let _stillN=0;
// the drawn still's station in the room's frame (x, z), or null: the three kit rooms are laid with x + inner.x1, z + inner.z1
function stillStation(h){h=h||(typeof currentHouse!=='undefined'?currentHouse:null);const T=h&&(h._apothecary||h._aurApothecary||h._markApothecary);
  const S=T&&T.inner&&Array.isArray(T.stations)&&T.stations.find(q=>q.step==='distil');return S?{x:S.x+T.inner.x1,z:S.z+T.inner.z1}:null;}
function stillNear(){if(typeof isInterior!=='function'||!isInterior())return false;const S=stillStation();return !!S&&Math.hypot(px-S.x,pz-S.z)<=STILL_REACH;}
function stillHere(){if(typeof shipFitAtHand==='function'&&shipFitAtHand('still'))return 'ship';
  if(typeof isInterior!=='function'||!isInterior()||typeof currentHouse==='undefined'||!currentHouse)return null;const t=currentHouse.type;
  if(homeFitHere('still'))return 'house';
  if(t==='potion'||t==='apothecary')return !stillStation()||stillNear()?'shop':null;if(t==='guild_m'||currentHouse.guild==='mages'&&/^guild/.test(t))return 'guild';return null;}
function stillFee(){const w=stillHere();if(w==='shop')return STILL_FEE;if(w==='guild')return typeof guildMember==='function'&&guildMember('mages')?0:STILL_FEE;return 0;}
// the tinctures in the bag that will distil, by brew: [{fx, key, n, name}] with n the count of that brew's tinctures
function stillGroups(){const m=new Map();BAG.forEach(b=>{if(!b||!b.brew||b.brew.poison||b.brew.draught)return;const k=b.brew.fx.slice().sort().join('+');
  const g=m.get(k)||{fx:b.brew.fx.slice(),key:k,n:0,name:b.name.replace(/^Tincture of /,'')};g.n+=b.qty||1;m.set(k,g);});return [...m.values()];}
// the named action: two tinctures of one brew into a draught. Returns {made, item, why}
function distilDraught(key){const w=stillHere();if(!w)return {made:false,why:'You need a still.'};
  const g=stillGroups().find(x=>x.key===key);if(!g)return {made:false,why:''};if(g.n<2)return {made:false,why:'It takes two tinctures of the one brew.'};
  const fee=stillFee();if(gold<fee)return {made:false,why:`The still is ${fee} gold.`};
  if(vialCount()<1)return {made:false,why:'A draught is bottled in a glass vial.'};
  const of=b=>b&&b.brew&&!b.brew.poison&&!b.brew.draught&&b.brew.fx.slice().sort().join('+')===key;
  const pick=BAG.filter(of).sort((a,b)=>brewStrength(b)-brewStrength(a)),took=[];let need=2;
  for(const b of pick){if(b.qty==null)b.qty=1;while(need>0&&b.qty>0){took.push({s:brewStrength(b),last:b.brew.last});b.qty--;need--;}if(!need)break;}
  for(let i=BAG.length-1;i>=0;i--)if(BAG[i]&&BAG[i].brew&&(BAG[i].qty||0)<=0)BAG.splice(i,1);
  gold-=fee;bagTake(b=>!!b.vial,1);const s=+((took[0].s+took[1].s)/2*DRAUGHT_K).toFixed(3),day=gameDayNow(),last=Math.min(took[0].last||1,took[1].last||1);
  const src=pick[0],price=Math.round((src.buyPrice||25)*2);
  const item={name:'Draught of '+g.name,ico:'⚗️',type:'potion',weight:DRAUGHT_W,sellMult:.4,buyPrice:price,brew:{fx:g.fx.slice(),s,day,poison:false,draught:1}};
  if(last>1)item.brew.last=last;item.brewKey='draught:'+g.fx.join('+')+'@'+s+(last>1?'/l'+last:'');
  bagAdd(item);skillUse('alchemy',10,'still'+(_stillN++));if(typeof advanceClock==='function')advanceClock(STILL_MIN);
  return {made:true,item:BAG.find(b=>sameStack(b,item))||item};}
// ── S2559 — Workstations B, session 3: the recipe leaf (`docs/design/workstations.md`, B's *recipe page*; OG-133) ──
// Every brew you make is written down by its herbs and its catalyst (`herbsKnown().brews`, the character's: herbsKnown is in SS_CHAR_WS
// and the S242 list), with what it gave and how often. The brewing page's second leaf, *Recipes*, reads it: each recipe in ink with one
// tap to choose it again (the herbs, and the specimen if you carry it), the pairs that gave nothing (herbsKnown().none), and every herb
// you know of whose four effects you have not all found, marked *study to discover*. Brews made before this session were never written.
function brewRecKey(keys,cat){return keys.slice().sort().join('+')+(cat?'#'+cat:'');}
function brewNote(keys,cat,fx,poison){const K=herbsKnown(),B=K.brews||(K.brews={}),k=brewRecKey(keys,cat),r=B[k]||(B[k]={h:keys.slice().sort(),c:cat||null,fx:[],poison:false,n:0});
  r.fx=fx.slice();r.poison=!!poison;r.n++;r.d=gameDayNow();return r;}
function brewRecipes(){const B=herbsKnown().brews||{};return Object.keys(B).map(k=>Object.assign({key:k},B[k])).sort((a,b)=>(b.d||0)-(a.d||0)||b.n-a.n);}
// why a recipe cannot be chosen now, or null
function brewRecWhy(r){const miss=r.h.filter(k=>!BAG.some(b=>b&&b.type==='herb'&&herbKeyOf(b)===k));
  if(miss.length)return 'You carry no '+miss.map(k=>herbNameOf(k)).join(' or ')+'.';if(r.h.length>brewMax())return 'Three herbs ask Alchemy 50.';return null;}
// the named action: choose a written recipe on the mortar's leaf. The specimen rides with it only if you carry one
function brewRecChoose(key){const r=(herbsKnown().brews||{})[key];if(!r)return {done:false,why:''};const why=brewRecWhy(r);if(why)return {done:false,why};
  brewSel=r.h.slice();brewCat=r.c&&typeof specInBag==='function'&&specInBag(r.c)>=0?r.c:null;
  return {done:true,cat:!!r.c&&!brewCat};}
// the herbs you know of (herbsSeen) with effects still unfound: [{k, name, known}]
function brewUnfound(){const S=Object.assign({},herbsSeen());for(const k in HERB_ELSE)if((herbsKnown().fx||{})[k]||BAG.some(b=>b&&b.type==='herb'&&herbKeyOf(b)===k))S[k]=1; /* S2657 — and an ingredient that grows nowhere, once in hand */
  return Object.keys(S).filter(k=>HERB_FX[k]).map(k=>({k,name:herbNameOf(k),known:HERB_FX[k].filter((f,i)=>herbFxKnown(k,i)).length,of:HERB_FX[k].length}))
  .filter(q=>q.known<q.of).sort((a,b)=>a.name<b.name?-1:1);}
let brewLeaf='mortar';
function brewLeafDraw(ov){const R=brewRecipes(),K=herbsKnown(),nm=k=>herbNameOf(k),el=ov.querySelector('#br-rec');
  let s='<div style="font-variant:small-caps;color:#7a1f10">Made</div>';
  s+=R.length?R.map(r=>{const why=brewRecWhy(r);return `<div style="padding-left:12px;margin:2px 0"><button type="button" data-r="${r.key}" style="background:none;border:1px solid ${why?'#a89060':'#7a1f10'};border-radius:3px;font:13px Georgia,serif;color:${why?'#a09070':'#7a1f10'};cursor:pointer;padding:1px 8px">Choose</button> ${r.h.map(nm).join(', ')}${r.c&&SPEC_DEF[r.c]?` <i>with the ${SPEC_DEF[r.c].name}</i>`:''} <span style="color:#8a7050;font-size:12px">×${r.n}</span>`+
    `<div style="padding-left:14px;font-style:italic;color:${r.poison?'#8a2a20':'#3a2c18'}">${r.fx.map(f=>ALCH_FX[f].label).join(', ')}${r.poison?' — a poison':''}</div></div>`;}).join(''):'<div style="padding-left:12px;color:#8a7050;font-style:italic">nothing ground yet</div>';
  const none=Object.keys(K.none||{});
  s+='<div style="font-variant:small-caps;color:#7a1f10;margin-top:8px">Nothing between them</div>'+(none.length?'<div style="padding-left:12px;color:#8a7050">'+none.map(p=>p.split('|').map(nm).join(' and ')).join(' · ')+'</div>':'<div style="padding-left:12px;color:#8a7050;font-style:italic">no pair has failed you</div>');
  const U=brewUnfound();
  s+='<div style="font-variant:small-caps;color:#7a1f10;margin-top:8px">Study to discover</div>'+(U.length?'<div style="padding-left:12px">'+U.map(q=>`${q.name} <span style="color:#8a7050;font-size:12px">${q.known} of ${q.of}</span>`).join(' · ')+'</div>':'<div style="padding-left:12px;color:#8a7050;font-style:italic">every herb you know is known whole</div>');
  el.innerHTML=s;
  el.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{const r=brewRecChoose(b.dataset.r);if(r.done){brewLeaf='mortar';brewSaid=r.cat?'Chosen, without its specimen: you carry none.':'Chosen.';}else brewSaid=r.why;brewDraw();});}
// ── the brewing page (parchment, Michael's A on the interface): the herbs on the left, the chosen herbs' four rows right ──
let brewOpen=false,brewSel=[],brewSaid='',brewCat=null;
function openBrewPage(){
  if(!hasMortar()&&!stillHere()){showMsg('You need a mortar and pestle.','#cc8844');return;} /* S2554 — or a still */
  if(typeof hubOpen!=='undefined'&&hubOpen&&typeof closeHub==='function')closeHub();
  if(typeof shopOpen!=='undefined'&&shopOpen&&typeof closeShop==='function')closeShop();
  if(typeof _releasePointerLockForMenu==='function')_releasePointerLockForMenu();
  let ov=document.getElementById('brewui');
  if(!ov){ov=document.createElement('div');ov.id='brewui';
    ov.style.cssText='position:fixed;inset:0;z-index:8500;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.35)';
    ov.innerHTML='<div style="width:640px;max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;padding:18px 24px 16px;background:#e9dcc2;color:#3a2c18;border:6px double #8a7040;border-radius:6px;font-family:Georgia,serif;box-shadow:0 10px 40px #000a">'+
      '<div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid #a89060;padding-bottom:6px"><span><span style="font-size:22px;color:#7a1f10;letter-spacing:.06em;font-variant:small-caps">The Mortar</span> <button type="button" id="br-leaf" style="background:none;border:1px solid #a89060;border-radius:3px;font:13px Georgia,serif;color:#7a1f10;cursor:pointer;padding:1px 8px;margin-left:8px">Recipes</button></span><span id="br-skill" style="font-style:italic;font-size:13px;color:#8a7050"></span></div>'+
      '<div id="br-rec" style="display:none;margin-top:10px;font-size:14px;line-height:1.6"></div>'+
      '<div id="br-cols" style="display:flex;gap:16px;flex-wrap:wrap;margin-top:10px"><div id="br-herbs" style="flex:1 1 200px;min-width:0;font-size:14px;line-height:1.7"></div><div id="br-right" style="flex:1.4 1 260px;min-width:0;font-size:14px;line-height:1.6"></div></div>'+
      '<div id="br-said" style="min-height:20px;margin-top:8px;font-style:italic;color:#7a1f10;font-size:14px"></div>'+
      '<div style="display:flex;align-items:center;gap:12px;margin-top:8px;border-top:1px solid #a89060;padding-top:8px"><button type="button" id="br-go" style="background:none;border:1px solid #7a1f10;border-radius:3px;font:18px Georgia,serif;color:#7a1f10;font-variant:small-caps;cursor:pointer;padding:2px 14px">Grind</button>'+
      '<span style="flex:1"></span><span style="font-size:12px;font-style:italic;color:#8a7050"><button type="button" id="br-no" style="background:none;border:1px solid #a89060;border-radius:3px;font:13px Georgia,serif;color:#3a2c18;cursor:pointer;padding:2px 7px">Esc</button> as you were · Enter grinds</span></div></div>';
    document.body.appendChild(ov);
    ov.querySelector('#br-go').onclick=()=>brewGo();ov.querySelector('#br-no').onclick=()=>closeBrewPage();
    ov.querySelector('#br-leaf').onclick=()=>{brewLeaf=brewLeaf==='mortar'?'recipes':'mortar';brewSaid='';brewDraw();};} /* S2559 — the recipe leaf */
  brewLeaf='mortar';
  brewSel=brewSel.filter(k=>BAG.some(b=>b&&b.type==='herb'&&herbKeyOf(b)===k));brewSaid='';
  ov.style.display='flex';brewOpen=true;brewDraw();
}
function closeBrewPage(){const ov=document.getElementById('brewui');if(ov)ov.style.display='none';brewOpen=false;if(typeof refocusView==='function')refocusView();}
function brewHerbList(){const m=new Map(),d=new Map();BAG.forEach(b=>{if(!b||b.type!=='herb')return;const k=herbKeyOf(b);if(!k)return;m.set(k,(m.get(k)||0)+(b.qty||1));if(herbDried(b))d.set(k,(d.get(k)||0)+(b.qty||1));});return [...m].map(([k,n])=>({k,n,dry:d.get(k)||0,name:herbNameOf(k)}));}
function brewDraw(){const ov=document.getElementById('brewui');if(!ov)return;const K=herbsKnown();
  ov.querySelector('#br-skill').textContent=`Alchemy ${skillLv('alchemy')} · strength ×${alchStrength().toFixed(2)}${stillHere()?` · at a still${stillFee()?`, ${stillFee()} gold`:''}`:''}`;
  {const rec=brewLeaf==='recipes',pot=ov.querySelector('#br-pot');ov.querySelector('#br-leaf').textContent=rec?'The mortar':'Recipes'; /* S2559 */
    ov.querySelector('#br-rec').style.display=rec?'block':'none';ov.querySelector('#br-cols').style.display=rec?'none':'flex';if(pot)pot.style.display=rec?'none':'block';
    if(rec){brewLeafDraw(ov);ov.querySelector('#br-said').textContent=brewSaid;return;}}
  const list=brewHerbList();
  ov.querySelector('#br-herbs').innerHTML=list.length?list.map(h=>{const on=brewSel.includes(h.k),nn=brewSel.some(o=>o!==h.k&&K.none[brewPairKey(o,h.k)]);
    return `<div data-k="${h.k}" style="cursor:pointer;padding:0 6px;border-radius:2px;${on?'background:rgba(122,31,16,.12);color:#7a1f10':''}${nn&&!on?';color:#a09070':''}">${on?'◆':'◇'} ${h.name} <span style="color:#8a7050;font-size:12px">×${h.n}${h.dry?` · ${h.dry} dried`:''}</span>${nn&&!on?' <i style="font-size:12px">· nothing between</i>':''}</div>`;}).join(''):'<i>You carry no herbs.</i>';
  ov.querySelectorAll('#br-herbs [data-k]').forEach(d=>d.onclick=()=>brewPick(d.dataset.k));
  {const SL=specInBagList();if(brewCat&&!SL.some(q=>q.k===brewCat))brewCat=null; /* S2159 — a specimen rides with the herbs, one a grinding */
    if(SL.length){const at=studyWhere();ov.querySelector('#br-herbs').insertAdjacentHTML('beforeend','<div style="margin-top:6px;font-variant:small-caps;color:#7a1f10">With a specimen</div>'+SL.map(q=>{const on=brewCat===q.k;
        return `<div data-c="${q.k}" style="cursor:pointer;padding:0 6px;border-radius:2px;${on?'background:rgba(122,31,16,.12);color:#7a1f10':''}">${on?'◆':'◇'} ${q.name} <span style="color:#8a7050;font-size:12px">×${q.n}</span><div style="padding-left:14px;font-size:12px;color:#8a7050">${specCatLine(q.k)}</div></div>`;}).join('')+
        (brewCat&&at&&!specCatKnown(brewCat)?`<button type="button" id="br-study" style="margin:4px 6px;background:none;border:1px solid #7a1f10;border-radius:3px;font:13px Georgia,serif;color:#7a1f10;cursor:pointer;padding:1px 8px">Study it at ${at} (an hour)</button>`:''));
      ov.querySelectorAll('#br-herbs [data-c]').forEach(d=>d.onclick=()=>{brewCat=brewCat===d.dataset.c?null:d.dataset.c;brewSaid='';brewDraw();});
      const sb=ov.querySelector('#br-study');if(sb)sb.onclick=()=>{const r=studySpecimen(brewCat);brewSaid=r.done?r.said:r.why;if(r.done)addLog('✿',r.said);brewDraw();};}}
  let r='';brewSel.forEach(k=>{r+=`<div style="font-variant:small-caps;color:#7a1f10;margin-top:4px">${herbNameOf(k)}</div>`;
    HERB_FX[k].forEach((f,i)=>{const kn=herbFxKnown(k,i);r+=`<div style="padding-left:12px">${kn?ALCH_FX[f].label+(ALCH_FX[f].harm?' <i style="font-size:12px;color:#8a2a20">(harmful)</i>':''):'<span style="color:#a09070">— unknown —</span>'}</div>`;});});
  if(brewSel.length>=2){const kn=new Set();brewSel.forEach(k=>HERB_FX[k].forEach((f,i)=>{if(herbFxKnown(k,i)&&brewSel.filter(o=>o!==k).some(o=>HERB_FX[o].some((g,j)=>g===f&&herbFxKnown(o,j))))kn.add(f);}));
    r+=`<div style="margin-top:8px;border-top:1px dotted #a89060;padding-top:4px;font-style:italic">${kn.size?'Known to share: '+[...kn].map(f=>ALCH_FX[f].label).join(', '):'Nothing known between them.'}</div>`;}
  ov.querySelector('#br-right').innerHTML=r||`<i style="color:#8a7050">Choose ${brewMax()===3?'two or three herbs':'two herbs'}.</i>`;
  {let fp=ov.querySelector('#br-pot');if(!fp){fp=document.createElement('div');fp.id='br-pot';fp.style.cssText='margin-top:8px;border-top:1px dotted #a89060;padding-top:6px;font-size:14px';ov.querySelector('#br-said').before(fp);}
    const why=sealPotWhy(); /* S1837 — the fire pot, under the herbs */
    fp.innerHTML=`<button type="button" id="br-seal" style="background:none;border:1px solid ${why?'#a89060':'#7a1f10'};border-radius:3px;font:14px Georgia,serif;color:${why?'#a09070':'#7a1f10'};cursor:pointer;padding:1px 8px">Seal a fire pot</button> <span style="color:#8a7050;font-size:13px">a clay pot ×${clayPotCount()} and a pitch ×${pitchCount()} · Alchemy ${FIRE_POT_ALCH}</span>`;
    fp.querySelector('#br-seal').onclick=()=>{const r=sealFirePot();brewSaid=r===true?`A fire pot, sealed. You carry ${firePotCount()}.`:r;if(r===true&&typeof uiTone==='function')uiTone(220,300,.1,.08,'sine');brewDraw();};
    if(stillHere()){const G=stillGroups(); /* S2554 — the still: two tinctures of one brew into a draught */
      fp.insertAdjacentHTML('beforeend',`<div style="margin-top:8px;font-variant:small-caps;color:#7a1f10">The still</div>`+(G.length?G.map((g,i)=>`<div style="padding-left:12px"><button type="button" data-d="${i}" style="background:none;border:1px solid ${g.n>=2?'#7a1f10':'#a89060'};border-radius:3px;font:13px Georgia,serif;color:${g.n>=2?'#7a1f10':'#a09070'};cursor:pointer;padding:1px 8px;margin:2px 0">Distil ${g.name}</button> <span style="color:#8a7050;font-size:13px">×${g.n}</span></div>`).join(''):'<div style="padding-left:12px;color:#8a7050;font-style:italic">no tinctures to run</div>')+
        `<div style="padding-left:12px;color:#8a7050;font-style:italic;font-size:12px">two tinctures of one brew make a draught: ×${DRAUGHT_K} their strength, an hour, bottled in a glass vial (you carry ${vialCount()}); it never turns</div>`);
      fp.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{const r=distilDraught(G[+b.dataset.d].key);brewSaid=r.made?`${r.item.name}.`:r.why;if(r.made){if(typeof uiTone==='function')uiTone(300,400,.1,.08,'sine');addLog('⚗️','Distilled '+r.item.name);}brewDraw();});}}
  ov.querySelector('#br-said').textContent=brewSaid;
}
function brewPick(k){const i=brewSel.indexOf(k);if(i>=0)brewSel.splice(i,1);else{if(brewSel.length>=brewMax())brewSel.shift();brewSel.push(k);}brewSaid='';brewDraw();}
function brewGo(){const r=brewHerbs(brewSel,brewCat);
  if(r.made){brewSaid=`${r.n>1?'Two: ':''}${r.item.name}.${r.learnt.length?' You learn '+r.learnt.length+(r.learnt.length>1?' effects.':' effect.'):''}${r.catNew?' The '+SPEC_DEF[r.cat].name+' is '+SPEC_CAT[SPEC_CAT_OF[r.cat]].name+'.':''}`;if(typeof uiTone==='function')uiTone(260,340,.1,.08,'sine');addLog('🧪','Made '+r.item.name);}
  else brewSaid=r.why||'';
  brewSel=brewSel.filter(k=>BAG.some(b=>b&&b.type==='herb'&&herbKeyOf(b)===k));brewDraw();}
window.addEventListener('keydown',e=>{if(!brewOpen)return;const c=e.code;let hit=true;
  if(c==='Escape')closeBrewPage();else if(c==='Enter'){if(!e.repeat)brewGo();}else hit=false;
  if(hit){e.preventDefault();e.stopPropagation();}},true);

// ── S1486 — Survival B, session 2: fires and meals (`docs/design/survival-build.md`) ──
// A tinderbox (5 gold, never used up) lights a campfire from one log; it burns one game-hour. The hearth of an inn or a home
// is a fire too. At a fire one food makes a meal (Cooking 6); two logs make a charcoal and a pine log three pitch. A meal
// eaten leaves you *fed*, one kind at a time, for 20 game-hours (S2050, Michael's B on #1339: ten times S1879's 2) times the cook's Cooking curve: Hearty (+15% stamina) from
// meat, Steady (+1 HP every 5 s) from fish, Clear (+10% mana regeneration) from produce. There is no hunger: fed is a gift.
// Meat comes off a bear, a boar or a wolf (1 to 3, seeded by the corpse's key); produce and fish from the goods shop and the
// inn, fish only in a port. Fed is kept by the game clock (`worldState.fed`, the character's), so sleep runs it down.
const FIRE_HOURS=1,FIRE_REACH=2.5,FED_MIN=1200,TINDERBOX_NAME='Tinderbox';
// S2050 — a pill's minutes left: under two hours in minutes, past that in whole hours (a meal is 20 to 45 of them)
function pillMin(m){return m<120?m+'m':Math.ceil(m/60)+'h';}
const FED_KIND={hearty:{label:'Hearty',ico:'🍖',col:'#e8a060',say:'+15% stamina · Warmth 1'},steady:{label:'Steady',ico:'🐟',col:'#80c8a0',say:'+1 health every 5 s'},
  clear:{label:'Clear',ico:'🥕',col:'#88aaff',say:'+10% mana regeneration · Cool 1'}};
const FOOD_MEAL={meat:{name:'Roast Meat',ico:'🍖',kind:'hearty'},fish:{name:'Baked Fish',ico:'🐟',kind:'steady'},produce:{name:'Pottage',ico:'🥣',kind:'clear'}};
const SURV_ITEMS={
  tinderbox:{name:TINDERBOX_NAME,ico:'🔥',type:'misc',weight:.2,buyPrice:5,sellMult:.4},
  log:{name:'Log',ico:'🪵',type:'misc',weight:3,buyPrice:4,sellMult:.3,log:'log'},
  pine:{name:'Pine Log',ico:'🪵',type:'misc',weight:3,buyPrice:5,sellMult:.3,log:'pine'},
  charcoal:{name:'Charcoal',ico:'⚫',type:'misc',weight:.5,buyPrice:6,sellMult:.3},
  pitch:{name:'Pitch',ico:'🛢',type:'misc',weight:.5,buyPrice:8,sellMult:.3},
  meat:{name:'Raw Meat',ico:'🥩',type:'misc',weight:.5,buyPrice:3,sellMult:.3,food:'meat'},
  fish:{name:'Fresh Fish',ico:'🐟',type:'misc',weight:.5,buyPrice:4,sellMult:.3,food:'fish'},
  produce:{name:'Root Vegetables',ico:'🥕',type:'misc',weight:.5,buyPrice:3,sellMult:.3,food:'produce'},
  messkit:{name:'Mess Kit',ico:'🥘',type:'misc',weight:1,buyPrice:8,sellMult:.4,tool:'messkit'}, /* S2028 — cooking B: a pot at a campfire */
  shovel:{name:'Shovel',ico:'🪏',type:'misc',weight:2.5,buyPrice:12,sellMult:.4,tool:'shovel'}, /* S2138 — resources B: clay from a bank */
  clay:{name:'Clay',ico:'🧱',type:'misc',weight:1.5,buyPrice:2,sellMult:.3,clay:1},
  skinknife:{name:'Skinning Knife',ico:'🔪',type:'misc',weight:.3,buyPrice:6,sellMult:.4,tool:'skinknife'}, /* S2123 — resources A: the hide off a hunted body */
  hide:{name:'Hide',ico:'🟫',type:'misc',weight:2,buyPrice:10,sellMult:.4,hide:1},
  salt:{name:'Salt',ico:'🧂',type:'misc',weight:.2,buyPrice:1,sellMult:.3,salt:1,bundle:1}, /* sold under a coin, so Aurenne's two for 1 is no trade */
  leather:{name:'Leather',ico:'🟤',type:'misc',weight:1,buyPrice:12,sellMult:.4,leather:1}, /* S2131 — off the tanner's rack; the smith sells it for 12 */
};
// ── S2028 — Cooking B, session 1: the pot (Michael's B on #1296; `docs/design/cooking-build.md`). A main (meat, fish, produce) and
// one of an island's three seconds make a dish: the main's kind, ×1.5 its length, and the second's rider. Each second is sold only
// at its own island's goods shop and inn. Every pair succeeds, and cooking one teaches it (`dishesKnown`, the character's); until a
// dish with a second is known, the page shows *?* for that second's rider. A dish wants a pot: a hearth, or a mess kit at a campfire.
const DISH_SECONDS={
  oats:{name:'Oats',ico:'🌾',isle:'gatelands',r:'filling',price:2},apples:{name:'Apples',ico:'🍎',isle:'gatelands',r:'restoring',price:3},
  butter:{name:'Butter',ico:'🧈',isle:'gatelands',r:'rich',price:4},
  rye:{name:'Rye',ico:'🌾',isle:'mark',r:'filling',price:2},berries:{name:'Berries',ico:'🫐',isle:'mark',r:'restoring',price:3},
  curd:{name:'Curd',ico:'🧀',isle:'mark',r:'warmth',price:4},
  wheat:{name:'Wheat',ico:'🌾',isle:'aurenne',r:'filling',price:2},dates:{name:'Dates',ico:'🌴',isle:'aurenne',r:'restoring',price:3},
  olives:{name:'Olives',ico:'🫒',isle:'aurenne',r:'cool',price:4}};
const DISH_RIDER={filling:{label:'Filling',say:'lasts half as long again'},restoring:{label:'Restoring',say:'30 health and 30 stamina when eaten, unless a Restoring dish already feeds you'},
  rich:{label:'Rich',say:'the meal’s gift a quarter stronger'},warmth:{label:'Warmth +1',say:'Warmth 1 beside the meal’s'},cool:{label:'Cool +1',say:'Cool 1 beside the meal’s'}};
const DISH_LEN=1.5,DISH_FILL=1.5,DISH_USES=9,DISH_RESTORE=30,DISH_RICH=1.25;
// working names, keyed <main>:<second>; the quest writer's names replace them here
const DISH_NAMES={
  'meat:oats':'Meat Stew with Oats','meat:apples':'Meat Stew with Apples','meat:butter':'Meat Stew with Butter',
  'meat:rye':'Meat Stew with Rye','meat:berries':'Meat Stew with Berries','meat:curd':'Meat Stew with Curd',
  'meat:wheat':'Meat Stew with Wheat','meat:dates':'Meat Stew with Dates','meat:olives':'Meat Stew with Olives',
  'fish:oats':'Fish Stew with Oats','fish:apples':'Fish Stew with Apples','fish:butter':'Fish Stew with Butter',
  'fish:rye':'Fish Stew with Rye','fish:berries':'Fish Stew with Berries','fish:curd':'Fish Stew with Curd',
  'fish:wheat':'Fish Stew with Wheat','fish:dates':'Fish Stew with Dates','fish:olives':'Fish Stew with Olives',
  'produce:oats':'Root Stew with Oats','produce:apples':'Root Stew with Apples','produce:butter':'Root Stew with Butter',
  'produce:rye':'Root Stew with Rye','produce:berries':'Root Stew with Berries','produce:curd':'Root Stew with Curd',
  'produce:wheat':'Root Stew with Wheat','produce:dates':'Root Stew with Dates','produce:olives':'Root Stew with Olives'};
// S2033 — session 2: a grain dish cooked at a clay oven is a bake (produce makes a bread, meat or fish a pie): the same dish, kept 15
// game days against a stew's or a roast's 3. A meal past its days has turned: half its length, its rider kept. Working names, keyed <main>:<grain>
const MEAL_TURN_DAYS=3,BAKE_TURN_DAYS=15,MEAL_TURNED=.5;
const BAKE_NAMES={'produce:oats':'Oat Bread','produce:rye':'Rye Bread','produce:wheat':'Wheat Bread',
  'meat:oats':'Meat Pie with Oats','meat:rye':'Meat Pie with Rye','meat:wheat':'Meat Pie with Wheat',
  'fish:oats':'Fish Pie with Oats','fish:rye':'Fish Pie with Rye','fish:wheat':'Fish Pie with Wheat'};
function secondItem(k,qty){const S=DISH_SECONDS[k];return {name:S.name,ico:S.ico,type:'misc',weight:.3,buyPrice:S.price,sellMult:.3,second:k,qty:qty||1};}
// Session 3075 — seasons in play B (Michael's B on #2448): the spring market's seed, one a bed at 3 gold, sown as its second is (`sow`, the
// second's key; it is not a second, so it never goes into a pot). A bed sown from seed yields as a bed sown from the second.
const SEED_PRICE=3;
function seedItem(k,qty){const S=DISH_SECONDS[k];return {name:'Seed '+S.name,ico:'🌱',type:'misc',weight:.1,buyPrice:SEED_PRICE,sellMult:.3,sow:k,qty:qty||1};}
// a food's main: its own, or a caught fish's kind (a trout, a pike, a salmon, a sea catch)
function foodOf(b){return b?(b.food||(b._typeKey==='fish'?'fish':null)):null;}
function dishesKnown(){return worldState.dishesKnown||(worldState.dishesKnown={});}
// the named action (co-op rules): a dish learnt. True when it is new
function learnDish(pair){const K=dishesKnown();if(K[pair])return false;K[pair]=1;return true;}
function secondKnown(k){return Object.keys(dishesKnown()).some(p=>p.split(':')[1]===k);}
function hasMessKit(){return BAG.some(b=>b&&b.tool==='messkit');}
function potHere(){return hearthHere()||(!!campfireNear()&&hasMessKit());}
// ── S2035 — session 3: the inn's table (`docs/design/cooking-build.md`). Every inn sells a dish of the day, one of its island's nine,
// drawn by the house and the day (a friend in a shared world sees the same menu); eating a dish teaches it. Its innkeeper, asked
// *What's cooking?*, teaches one other a day, by a second draw. And three cups of its island, one to each second's rider: the grain's
// adds half a FED_MIN to the meal you are eating, the sweet's restores 15 and 15, the island's own gives its rider (Rich, Warmth,
// Cool) for half a FED_MIN, beside fed, not instead (`worldState.cup`, the character's). Drink names are working names, keyed by second.
const DISH_DAY_PRICE=20,CUP_PRICE=12,CUP_LEN=.5,CUP_RESTORE=15,DISH_MAINS=['meat','fish','produce'];
const CUP_NAMES={oats:'Oat Ale',apples:'Apple Cider',butter:'Buttered Ale',rye:'Rye Beer',berries:'Berry Mead',curd:'Hot Whey',wheat:'Wheat Beer',dates:'Date Wine',olives:'Mint Tea'};
const DISH_ADJ={filling:'filling',restoring:'restoring',rich:'rich',warmth:'warming',cool:'cooling'};
function isleSeconds(nk){return Object.keys(DISH_SECONDS).filter(k=>DISH_SECONDS[k].isle===nk);}
function innPairs(h){const nk=houseIsle(h)||'gatelands';const out=[];DISH_MAINS.forEach(m=>isleSeconds(nk).forEach(k=>out.push(m+':'+k)));return out;}
function innKey(h){return (h&&(h.id||h.siteId))||'inn';}
function dishOfDay(h){const P=innPairs(h);return P[Math.floor(seededRng('dish',innKey(h)+':'+gameDayNow())()*P.length)];}
function dishTalk(h){const d=dishOfDay(h),P=innPairs(h).filter(p=>p!==d);return P[Math.floor(seededRng('dishtalk',innKey(h)+':'+gameDayNow())()*P.length)];}
function dishOfDayItem(h){const [m,k]=dishOfDay(h).split(':');const it=mealItem(m,1,null,k);it.buyPrice=DISH_DAY_PRICE;return it;}
function cupItem(k){return {name:CUP_NAMES[k],ico:k==='olives'||k==='curd'?'🍵':'🍺',type:'potion',weight:.5,buyPrice:CUP_PRICE,sellMult:.3,cup:k};}
function cupNow(){const C=worldState.cup;return C&&C.until>gameMinNow()?C:null;}
function cupRider(){const C=cupNow();return C?C.r:null;}
// the innkeeper's topic: the dish learnt, said in the innkeeper's people's voice (the named action is learnDish; quest review Finding 45, S2058)
function dishTalkSay(h,people){const p=dishTalk(h);if(!p)return '';learnDish(p);const S=DISH_SECONDS[p.split(':')[1]];
  const d=DISH_NAMES[p],s=S.name.toLowerCase(),a=DISH_ADJ[S.r];
  const L={gatelander:`${d}. A pot's only as good as what goes in it, they say: ${s}, and it's ${a}.`,
    markman:`${d}. ${s.charAt(0).toUpperCase()+s.slice(1)} in the pot. ${a.charAt(0).toUpperCase()+a.slice(1)}.`,
    aurennais:`${d}, Master. Put ${s} in the pot and the dish is ${a}; that much the kitchen will warrant.`,
    oldblood:`${d}. ${s.charAt(0).toUpperCase()+s.slice(1)} goes in the crock. It makes it ${a}.`};
  return L[people]||L.gatelander;}
function drinkCup(i){const it=BAG[i];if(!it||!it.cup)return;const S=DISH_SECONDS[it.cup];if(!S)return;
  if(typeof DRINK!=='undefined'&&DRINK){showMsg('You are still drinking.','#cc8844');return;}
  const nm=it.name,k=it.cup;it.qty=(it.qty||1)-1;if(it.qty<=0)BAG.splice(i,1);
  const go=()=>{let say;
    if(S.r==='filling'){const F=fedNow();if(F){F.until+=Math.round(FED_MIN*CUP_LEN);say=`${nm} — the meal lasts ${Math.round(FED_MIN*CUP_LEN/60*10)/10} hours more.`;}else say=`${nm} — there is no meal in you to fill out.`;}
    else if(S.r==='restoring'){PHP=Math.min(effMaxHP(),PHP+CUP_RESTORE);stamina=Math.min(effMaxStamina(),stamina+CUP_RESTORE);say=`${nm} — +${CUP_RESTORE} health and stamina.`;}
    else{worldState.cup={r:S.r,until:gameMinNow()+Math.round(FED_MIN*CUP_LEN),k};say=`${nm} — ${DISH_RIDER[S.r].label} for ${Math.round(FED_MIN*CUP_LEN/60*10)/10} hours.`;}
    showMsg(say,'#e8c890');if(typeof updateHUD==='function')updateHUD();};
  if(typeof startDrink==='function')startDrink(go,nm,'drink');else go();}
function survItem(k,qty){return {...SURV_ITEMS[k],qty:qty||1};}
function hasTinderbox(){return BAG.some(b=>b&&b.name===TINDERBOX_NAME);}
function bagCount(pred){let n=0;BAG.forEach(b=>{if(b&&pred(b))n+=b.qty||1;});return n;}
function bagTake(pred,n){for(let i=BAG.length-1;i>=0&&n>0;i--){const b=BAG[i];if(!b||!pred(b))continue;const t=Math.min(n,b.qty||1);b.qty=(b.qty||1)-t;n-=t;if(b.qty<=0)BAG.splice(i,1);}return n<=0;}
function gameMinNow(){return worldState.gameTimeAbsMinutes||0;}
// the fires burning now, outdoors in the world: {x,z,until,mesh}
const CAMPFIRES=[];
function hearthHere(){if(typeof isInterior!=='function'||!isInterior()||typeof currentHouse==='undefined'||!currentHouse)return false;return currentHouse.type==='inn'||currentHouse.type==='home'||(currentHouse.type==='cabin'&&typeof shipFitAtHand==='function'&&shipFitAtHand('galley'));} /* S1733 — her galley is a fire */
// S2033 — the clay oven: every inn, and every Aurennais home (by the house's type and its town's island, as hearthHere; the prop is the look builder's)
function houseIsle(h){try{const t=h.siteId&&typeof siteAnywhere==='function'&&siteAnywhere(h.siteId);const [i,j]=t?cellOf(t.x,t.z):cellOf(h.doorX,h.doorZ);return nationKeyOf(i,j);}catch(e){return null;}}
function ovenHere(){if(!hearthHere())return false;return currentHouse.type==='inn'||homeFitHere('oven')||(currentHouse.type==='home'&&houseIsle(currentHouse)==='aurenne');}
function campfireNear(){if(activeZoneId!=='world'||(typeof isInterior==='function'&&isInterior()))return null;const t=gameMinNow();
  return CAMPFIRES.find(f=>f.until>t&&Math.hypot(f.x-px,f.z-pz)<=FIRE_REACH)||null;}
function atFire(){return hearthHere()||!!campfireNear();}
function fireSpotOk(){if(activeZoneId!=='world'||(typeof isInterior==='function'&&isInterior()))return false;
  if(typeof WORLD!=='undefined'&&WORLD.isSwimming&&WORLD.isSwimming())return false;if(typeof SHIP!=='undefined'&&SHIP.sailing)return false;return true;}
// S2152 — where a fire is laid: 0.9 m ahead as before, unless a solid (a trunk, a wall, a rock) stands in its footprint; then
// camp and rest's own search (campSpot, S2102) turns off the line and steps out to 1.8 m, inside FIRE_REACH, so you are at it once lit.
// The footprint is the island's fire (the kit's, measured), by its own box at a turn of 0 (the Gatelands' turf seat to one side, the Mark's long fire across your way)
const FIRE_FOOT={gatelands:[-.9,1.6,-.8,.8],mark:[-1.2,1.2,-.64,.64],aurenne:[-.9,.75,-.75,.98]};
function fireSpot(){let isle='gatelands';try{isle=nationKeyOf(...cellOf(px,pz));}catch(e){}
  if(typeof campSpot!=='function')return {x:px-Math.sin(yaw)*.9,z:pz-Math.cos(yaw)*.9,ry:yaw};
  return campSpot(.9,FIRE_FOOT[isle]||FIRE_FOOT.gatelands,1.8);}
// a plain stand-in until the kit's fire arrives (the look builder's): three logs and a flame
function campfireMesh(x,z,ry){if(typeof ry!=='number')ry=typeof yaw==='number'?yaw:0;{let K=null;try{K=typeof campFireProp==='function'?campFireProp(x,z,ry):null;}catch(e){K=null;}if(K)return K;} /* S2114 — the kit's fire, laid by its island, on the new look */
  const g=new THREE.Group();const y=typeof worldH==='function'?worldH(x,z):0;
  const wood=new THREE.MeshLambertMaterial({color:0x5a3a20});
  for(let i=0;i<3;i++){const l=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.6,6),wood);l.rotation.z=Math.PI/2;l.rotation.y=i*Math.PI/3;l.position.y=.06;g.add(l);}
  const fl=new THREE.Mesh(new THREE.ConeGeometry(.16,.45,7),new THREE.MeshBasicMaterial({color:0xff8a30,transparent:true,opacity:.85}));fl.position.y=.3;g.add(fl);g.userData.flame=fl;
  g.position.set(x,y,z);return g;}
// light a fire at your feet from one log (a plain log before a pine one). Returns the fire, or null with a reason said
function lightFire(){
  if(!hasTinderbox()){showMsg('You need a tinderbox.','#cc8844');return null;}
  if(!fireSpotOk()){showMsg('There is no place for a fire here.','#cc8844');return null;}
  const plain=bagCount(b=>b.log==='log')>0;
  if(!bagTake(b=>plain?b.log==='log':!!b.log,1)){showMsg('A fire needs a log.','#cc8844');return null;}
  const S=fireSpot(),x=S.x,z=S.z;
  const f={x,z,until:gameMinNow()+FIRE_HOURS*60,mesh:null};
  try{f.mesh=campfireMesh(x,z,S.ry);scene.add(f.mesh);f.scn=scene;}catch(e){f.mesh=null;}
  CAMPFIRES.push(f);showMsg('The fire catches.','#ffb060');if(typeof renderHubInv==='function')renderHubInv();return f;}
function dropFire(f){if(f.mesh&&f.mesh.parent)f.mesh.parent.remove(f.mesh);}
// S2149 (first numbered 2147) — the cold ash: a fire burnt out or doused leaves the kit's 'out' stage (ash and charred stubs, a thread of smoke) where it lay, for
// ASH_HOURS of the game clock, the newest ASH_MAX kept; nothing reads it as a fire. On the old look the stand-in has no 'out' and goes as before
const ASH_HOURS=24,ASH_MAX=6,FIRE_ASH=[];
function layAsh(f){const g=f&&f.mesh,u=g&&g.userData.fire,par=g&&g.parent;if(!u||!par||typeof campFireProp!=='function')return false;
  let A=null;try{A=campFireProp(f.x,f.z,g.rotation.y,{island:u.island,stage:'out'});}catch(e){A=null;}if(!A)return false;
  par.add(A);FIRE_ASH.push({x:f.x,z:f.z,until:gameMinNow()+ASH_HOURS*60,mesh:A});
  while(FIRE_ASH.length>ASH_MAX)dropFire(FIRE_ASH.shift());return true;}
function tickAsh(t){for(let i=FIRE_ASH.length-1;i>=0;i--)if(FIRE_ASH[i].until<=t){dropFire(FIRE_ASH[i]);FIRE_ASH.splice(i,1);}}
// S2033 — a meal past its days: turned, and named so. Its day (`meal.made`) is the game day it was cooked; a meal from before this build has none and never turns
function mealKeepDays(m){return m.jerky?JERKY_TURN_DAYS:m.bake?BAKE_TURN_DAYS:MEAL_TURN_DAYS;} /* S2131 — jerky keeps 30 */
function mealTurned(it){const m=it&&it.meal;if(!m||m.made==null||it.jarred)return false; /* S2139 — a jar keeps it */return gameDayNow()-m.made>=mealKeepDays(m);}
function mealKeepSay(it){const m=it&&it.meal;if(!m||m.made==null)return '';if(it.jarred)return 'in a jar: keeps'; /* S2139 */if(mealTurned(it))return 'turned: half as long';
  const n=m.made+mealKeepDays(m)-gameDayNow();return `keeps ${n} day${n===1?'':'s'} more`;}
let _mealTurnAt=-1;
function mealTurnPass(){BAG.forEach(b=>{if(b&&b.meal&&!b.meal.turned&&mealTurned(b)){b.meal.turned=1;b.name+=' (turned)';}});}
// each frame: a fire burnt out is taken away, the flame flickers; Steady's health. Called from the loop beside the buffs
function tickSurvival(dt){const t=gameMinNow();
  try{tickSpecs(dt);}catch(e){} /* S2160 — the weather's history and the specimens' buds */
  for(let i=CAMPFIRES.length-1;i>=0;i--){const f=CAMPFIRES[i];if(f.until<=t){layAsh(f);dropFire(f);CAMPFIRES.splice(i,1);continue;}
    if(f.mesh&&f.mesh.userData.fire){try{f.mesh.userData.fire.tick(f,FIRE_HOURS);}catch(e){}continue;} /* S2114 — the kit's fire: its stage and its flames */
    const fl=f.mesh&&f.mesh.userData.flame;if(fl){const k=.85+.15*Math.sin(performance.now()*.013+i);fl.scale.set(1,k,1);}}
  tickAsh(t); /* S2149 (first numbered 2147) — the ash goes after its hours */
  if(t!==_mealTurnAt){_mealTurnAt=t;mealTurnPass();} /* S2033 — meals turn */
  tickLeanTos();tickMining(dt);tickDig();tickFelling(dt);tickTrunks();tickShipWork(dt);tickWater(); /* S2012 — rain fills your water */
  if(fedKind()==='steady'&&!dead)PHP=Math.min(effMaxHP(),PHP+dt*.2*fedRich());
  if(stamina>effMaxStamina())stamina=effMaxStamina();}
// fed: one kind at a time, by the game clock
function fedNow(){const F=worldState.fed;if(!F||!(F.until>gameMinNow()))return null;return F;}
function fedKind(){const F=fedNow();return F?F.kind:null;}
function fedRider(){const F=fedNow();return F&&F.r||null;}
function fedRich(){return fedRider()==='rich'||cupRider()==='rich'?DISH_RICH:1;} /* S2028 — Rich: the kind's number ×1.25 */
function fedStamMult(){return fedKind()==='hearty'?1+.15*fedRich():1;}
function fedManaMult(){return fedKind()==='clear'?1+.1*fedRich():1;}
// S1500 — Full belly (Cooking 75): fed lasts through sleep; restAtBed (60-shop.js) moves its end on by the hours slept
function fedSleep(mins){const F=fedNow();if(F&&perk('cooking',75))F.until+=mins;}
function setFed(kind,s,r,x){const was=fedNow();worldState.fed={kind,until:gameMinNow()+Math.round(FED_MIN*s*(x||1)),s:+(+s).toFixed(3)};if(r){worldState.fed.r=r;worldState.fed.x=x||1;} /* S2028 — a dish's rider and length */
  stamina=Math.min(stamina,effMaxStamina());return was;}
function mealItem(food,s,sea,sec,bake){const m=FOOD_MEAL[food];const day=gameDayNow();const it={name:m.name,ico:m.ico,type:'potion',weight:.4,buyPrice:10,sellMult:.3,meal:{kind:m.kind,s,made:day},brewKey:'meal@'+s+'@d'+day}; /* S2033 — its day */
  const D=sec&&DISH_SECONDS[sec];if(D){const pair=food+':'+sec;it.name=DISH_NAMES[pair]||it.name;it.ico='🍲'; /* S2028 — a dish */
    it.meal.r=D.r;it.meal.pair=pair;it.meal.x=D.r==='filling'?DISH_LEN*DISH_FILL:DISH_LEN;it.brewKey+='@'+pair;
    if(bake&&BAKE_NAMES[pair]){it.name=BAKE_NAMES[pair];it.ico=food==='produce'?'🍞':'🥧';it.meal.bake=1;it.brewKey+='@bake';}} /* S2033 — a bake */
  if(sea){it.name=`${it.name}${D?' and':' with'} ${sea.name}`;it.meal.season=sea;it.brewKey+='@'+sea.key;}return it;}
// a meal's length in game minutes, and what its rider says
function mealMins(m){return Math.round(FED_MIN*(m.s||1)*(m.x||1));}
function mealX(it){return (it.meal.x||1)*(mealTurned(it)?MEAL_TURNED:1);} /* S2033 — a turned meal feeds half as long */
function riderSay(r){const R=DISH_RIDER[r];return R?`${R.label}: ${R.say}`:'';}
// S1503 — Seasoned (Cooking 100): a herb in the pot adds its known effect at a third, to every portion. The herbs in the bag
// that can season, one row each by HERB_DEF's key; what a herb gives a meal: its eaten effect, a third of the amount (at least 1)
// or of a regeneration's rate over the same time
function seasonHerbs(){const out=[],seen={};BAG.forEach(b=>{if(!b||b.type!=='herb')return;const k=herbKeyOf(b);if(!k||seen[k]||!herbKnownEff(b))return;seen[k]=1;out.push({key:k,name:b.name,n:bagCount(x=>x.type==='herb'&&herbKeyOf(x)===k)});});return out;}
function seasonOf(herb){const e=herbKnownEff(herb);if(!e)return null;const eff={...e};
  if(eff.type==='hpRegen')eff.rate=+(e.rate/3).toFixed(2);else if(eff.amount!=null)eff.amount=Math.max(1,Math.round(e.amount/3));else return null;
  return {key:herbKeyOf(herb),name:herb.name,eff};}
function seasonSay(sea){const e=sea.eff;return e.type==='heal'?`+${e.amount} HP`:e.type==='stamina'?`+${e.amount} Stamina`:e.type==='mana'?`+${e.amount} Mana`:e.type==='hpRegen'?`+${e.rate} HP a second for ${e.duration} s`:e.type==='damage'?`−${e.amount} HP, bitter`:'';}
function eatMeal(i){const it=BAG[i];if(!it||!it.meal)return;
  if(typeof DRINK!=='undefined'&&DRINK){showMsg('You are still eating.','#cc8844');return;}
  const m=it.meal,nm=it.name,mx=mealX(it),jarred=!!it.jarred;it.qty=(it.qty||1)-1;if(it.qty<=0)BAG.splice(i,1);if(jarred)bagAdd({...JAR_ITEM}); /* S2139 — the jar comes back */
  const go=()=>{const was=fedNow();setFed(m.kind,m.s||1,m.r,mx);const learnt=m.pair?learnDish(m.pair):false; /* S2035 — eating a dish teaches it */const K=FED_KIND[m.kind];const sd=m.season&&m.season.eff?herbKnownApply(m.season.eff,m.season.name):null; /* S1503 — Seasoned */
    let rs='';if(m.r){rs=' '+DISH_RIDER[m.r].label+'.';if(m.r==='restoring'){if(was&&was.r==='restoring')rs=' Restoring: you are fed by one already.';else{PHP=Math.min(effMaxHP(),PHP+DISH_RESTORE);stamina=Math.min(effMaxStamina(),stamina+DISH_RESTORE);rs=` Restoring: +${DISH_RESTORE} health and stamina.`;}}} /* S2028 — a dish's rider */
    showMsg(`${nm} — ${K.label}: ${K.say} for ${Math.round(mealMins({s:m.s,x:mx})/60*10)/10} hours.${rs}${sd?' '+sd[0].replace(/\.+$/,'')+'.':''}${learnt?' A dish new to you.':''}`,K.col);if(typeof updateHUD==='function')updateHUD();};
  if(typeof startDrink==='function')startDrink(go,nm,'food');else go();}
// what the fire can make from the bag: each recipe, what it takes, whether you have it
const COOK_RECIPES=[
  {id:'meat',name:'Roast Meat',need:'1 Raw Meat',has:()=>bagCount(b=>foodOf(b)==='meat')>=1},
  {id:'fish',name:'Baked Fish',need:'1 fish',has:()=>bagCount(b=>foodOf(b)==='fish')>=1}, /* S2028 — a caught fish too */
  {id:'produce',name:'Pottage',need:'1 Root Vegetables',has:()=>bagCount(b=>foodOf(b)==='produce')>=1},
  {id:'charcoal',name:'Charcoal',need:'2 logs',has:()=>bagCount(b=>!!b.log)>=2},
  {id:'pitch',name:'Pitch ×3',need:'1 Pine Log',has:()=>bagCount(b=>b.log==='pine')>=1},
  {id:'firearrows',name:'Fire Arrows',need:'5 arrows and 1 Pitch',has:()=>!!fireArrowSource()&&pitchCount()>=1}, /* S2778 — ranged by job's fire head (#2153 B) */
  {id:'boil',name:'Boil Water',need:'Raw water, or water in a canteen',has:()=>vesselsInBag().some(boilable),only:()=>vesselsInBag().some(boilable)}, /* S2013 — water B */
  {id:'snow',name:'Melt Snow',need:'Snow on the ground and room in a vessel',has:()=>snowToMelt(),only:()=>snowToMelt()}, /* S2012 — water B; listed only when there is snow to melt */
];
// cook one recipe at the fire. Returns {made, item, why}
function cookAt(id,sk,sec,bake){
  if(!atFire())return {made:false,why:'You need a fire.'};
  const R=COOK_RECIPES.find(r=>r.id===id);if(!R)return {made:false,why:''};
  if(!R.has())return {made:false,why:`You need ${R.need.toLowerCase()}.`};
  if(FOOD_MEAL[id]){let sea=null;
    if(sec){const D=DISH_SECONDS[sec];if(!D)return {made:false,why:''}; /* S2028 — a dish: a pot, and the second in the bag */
      if(!potHere())return {made:false,why:'A dish needs a pot: a hearth, or a mess kit at the fire.'};
      if(!bagCount(b=>b.second===sec))return {made:false,why:`You have no ${D.name.toLowerCase()}.`};
      if(bake){if(D.r!=='filling')return {made:false,why:'A bake needs a grain.'};if(!ovenHere())return {made:false,why:'A bake needs an oven.'};}} /* S2033 */
    else if(bake)return {made:false,why:'A bake needs a grain.'};
    if(sk&&perk('cooking',100)){const h=BAG.find(b=>b&&b.type==='herb'&&herbKeyOf(b)===sk);sea=h?seasonOf(h):null;if(!sea)return {made:false,why:'You have none of that herb.'};}
    bagTake(b=>foodOf(b)===id,1);if(sec)bagTake(b=>b.second===sec,1);if(sea)bagTake(b=>b.type==='herb'&&herbKeyOf(b)===sk,1);const s=+skillMult('cooking').toFixed(3);const it=mealItem(id,s,sea,sec,bake);
    const n=perk('cooking',25)?2:1;if(n>1)it.qty=n; /* S1500 — Two portions (Cooking 25) */
    bagAdd(it);skillUse('cooking',sec?DISH_USES:6);const learnt=sec?learnDish(id+':'+sec):false;
    return {made:true,item:BAG.find(b=>sameStack(b,it))||it,n,learnt};}
  if(id==='charcoal'){const plain=bagCount(b=>b.log==='log');bagTake(b=>b.log==='log',Math.min(2,plain));if(plain<2)bagTake(b=>!!b.log,2-plain);const it=survItem('charcoal');bagAdd(it);return {made:true,item:it};}
  if(id==='pitch'){bagTake(b=>b.log==='pine',1);const it=survItem('pitch',3);bagAdd(it);return {made:true,item:it};}
  if(id==='firearrows'){const src=fireArrowSource();bagTake(b=>b.name===SURV_ITEMS.pitch.name,1);const it=fireArrowOf(src,FIRE_ARROW_N); /* S2778 */
    src.qty-=FIRE_ARROW_N;if(src.qty<=0){if(EQ.ammo===src)EQ.ammo=null;else{const i=BAG.indexOf(src);if(i>=0)BAG.splice(i,1);}}
    bagAdd(it);return {made:true,item:BAG.find(b=>sameStack(b,it))||it,n:FIRE_ARROW_N};}
  if(id==='boil'){const v=boilWater();return v?{made:true,item:v}:{made:false,why:''};}
  if(id==='snow'){const v=meltSnow();return v?{made:true,item:v}:{made:false,why:''};}
  return {made:false,why:''};}
// using a tinderbox, a log or a food from the bag: at a fire, the fire's page; else light one if you can
function useFireThing(i){const it=BAG[i];if(!it)return;
  if(atFire()){openCookPage();return;}
  if(foodOf(it)||it.second){showMsg('Cook it at a fire.','#cc8844');return;}
  if(lightFire())openCookPage();}
// meat off a bear, a boar or a wolf: 1 to 3, seeded by the corpse's key (as bodyPicks)
// S1707 — and off the hunted (Michael's A on #984): a deer 2 to 4, a hare 1; the fox, the badger and the otter give none
const MEAT_BODIES=/(^|\s)(Wolf|Bear|Boar|Deer|Hare|Elderstag|Elk|Duneskimmer|Icehorn|Ram|Crownstag|Frostmane|Shatterhorn)$/;
const MEAT_N={Deer:[2,4],Hare:[1,1],Elderstag:[2,4],Elk:[2,4],Crownstag:[2,4],Frostmane:[2,4],Shatterhorn:[2,4]}; /* S1911 — the Shatterhorn a grazer, a deer's; the tortoises and the Mineprowler none */ /* S1870 — the two strange grazers a deer's; the Lanternfox, the Thornrunner and the Stonejaw none, as the fox and the badger */ /* S1769 — the islands' grazers: the stag and the elk a deer's, the gazelle, the goat and the rams the default 1 to 3 */
function bodyMeat(e,items,key){if(e&&e.swim&&(e.baseName==='Trout'||RIVER_FISH[e.baseName]||SEA_FISH[e.baseName])){items.push(riverFishItem(e.baseName));return items;}if(!e||e.corrupt||!MEAT_BODIES.test(e.name||''))return items; /* S1933 — a gate's corrupted animal is the gate's, no meat on it */
  const N=MEAT_N[(e.name||'').split(' ').pop()]||[1,3];
  const r=key!=null?seededRng('meat',key):lootRand;items.push(survItem('meat',N[0]+Math.floor(r()*(N[1]-N[0]+1))));return items;}
// S1759 — a trout (#1014 A): one, a fish like the sea's (0.6 weight, 9 gold), taken by hand or off its body when struck
// ── S2123 — Resources and crafting A, session 1 (Michael's B on #1420; `docs/design/resources-and-crafting.md`): a hunted body's hide.
// A deer, an elk, a stag, a boar, a wolf (every body that gives meat) has 1, a bear 2; a hare, the fox kind and the corrupted none. It lies
// on the corpse beside the meat and is taken only with a skinning knife in the bag, in 2 s (`SKIN_MS`, read off the wall clock). No skill rises.
const SKIN_MS=2000,HIDE_N={Bear:2,Hare:0};
function bodyHide(e,items){if(!e||e.corrupt||e.swim||!MEAT_BODIES.test(e.name||''))return items;
  const k=(e.name||'').split(' ').pop(),n=HIDE_N[k]!=null?HIDE_N[k]:1;if(n>0)items.push({...survItem('hide',n),_skin:1});return items;}
function hasSkinKnife(){return BAG.some(b=>b&&b.tool==='skinknife');}
// salt at a harbour's goods shop, a gold a measure; Aurenne's salt pans sell two for the gold (half price)
function saltFor(h){const it=survItem('salt',houseIsle(h)==='aurenne'?2:1);return it;}
// ── S2131 — Resources and crafting A, session 2: the racks (`docs/design/resources-and-crafting.md`, A's table). A tanner's rack cures
// 1 hide with 1 salt into leather, and a drying rack 1 raw meat or fish with 1 salt into jerky, each in 6 game hours (`RACK_MIN`, read off
// the game clock) and 4 to a rack. Both stand in a smith's room (the town's tanner keeps his rack beside the forge), a drying rack alone at a
// harbour's goods shop. What hangs is the world's: `worldState.racks`, keyed `<site>:<lot>:rack` and `<site>:<lot>:dry`, each a list of
// {k, at}; it stays there till you take it, and taking it is the one named action (`cureTake`). Jerky is eaten cold: fed for half a
// roast's length, its main's kind, and it keeps 30 days. No skill rises, and nothing is asked for the rack.
const RACK_MIN=360,RACK_HOLD=4,JERKY_TURN_DAYS=30,JERKY_X=.5;
const RACK_KIND={rack:{name:'Tanner’s rack',takes:['hide']},dry:{name:'Drying rack',takes:['meat','fish','herb']}};
const RACK_HANG={hide:{need:b=>!!b.hide,say:'a hide'},meat:{need:b=>foodOf(b)==='meat',say:'raw meat'},fish:{need:b=>foodOf(b)==='fish',say:'a fish'},
  herb:{need:b=>!!b&&b.type==='herb'&&!herbDried(b)&&!b.spec&&!!herbKeyOf(b),say:'a herb',noSalt:true}}; /* S2554 — a herb dries with no salt */
function jerkyItem(food,day){const fish=food==='fish';
  return {name:fish?'Dried Fish':'Jerky',ico:fish?'🐟':'🥓',type:'potion',weight:.3,buyPrice:10,sellMult:.3,meal:{kind:FOOD_MEAL[food].kind,s:1,x:JERKY_X,made:day,jerky:1},brewKey:'jerky@'+food+'@d'+day};}
// the racks a house keeps: both at a smith's and at a Mark hall's yard (S2142), the drying rack at a harbour's goods shop. Returns [{kind, key}]
function curesOf(h){if(!h||!h.siteId)return [];const lot=String(h.id||'').replace('g_'+h.siteId+'_','')||'0',k=w=>`${h.siteId}:${lot}:${w}`;
  if(h.type==='weapon'||h._yard)return [{kind:'rack',key:k('rack')},{kind:'dry',key:k('dry')}]; /* S2142 — a Mark hall's yard (S1657) keeps both, as the page's every longhouse yard */
  if(homeMine(h))return ['rack','dry'].filter(f=>homeFitted(h,f)).map(f=>({kind:f,key:k(f)})); /* S2137 — your own house's racks, once fitted */
  const st=typeof SITE!=='undefined'?SITE[h.siteId]:null;if(h.type==='misc'&&st&&st.kind==='port')return [{kind:'dry',key:k('dry')}];return [];}
function curesHere(){const T=typeof townRackNear==='function'?townRackNear():null;if(T)return curesOf(T.h); /* S2136 — a rack stood in its yard (82) opens its house's page */
  return typeof isInterior==='function'&&isInterior()&&typeof currentHouse!=='undefined'?curesOf(currentHouse):[];}
function cureList(key){const R=worldState.racks||(worldState.racks={});return R[key]||(R[key]=[]);}
function cureReady(e){return gameMinNow()-e.at>=RACK_MIN;}
// the named actions: hang one thing with its salt; take everything done. Each returns {done, why}
function cureHang(r,what,hk){const K=RACK_KIND[r.kind],H=RACK_HANG[what];if(!K||!H||!K.takes.includes(what))return {done:false,why:''};
  const L=cureList(r.key);if(L.length>=RACK_HOLD)return {done:false,why:`The rack holds ${RACK_HOLD}.`};
  const need=hk?b=>H.need(b)&&herbKeyOf(b)===hk:H.need; /* S2554 — a herb by its kind */
  if(!bagCount(need))return {done:false,why:`You have no ${hk&&HERB_DEF[hk]?HERB_DEF[hk].name:H.say.replace(/^an? /,'')}.`};
  if(!H.noSalt&&!bagCount(b=>!!b.salt))return {done:false,why:'It wants a salt.'};
  const hb=what==='herb'?herbKeyOf(BAG.find(need)):null;
  bagTake(need,1);if(!H.noSalt)bagTake(b=>!!b.salt,1);L.push(hb?{k:what,h:hb,at:gameMinNow()}:{k:what,at:gameMinNow()});return {done:true};}
function cureTake(r){const L=cureList(r.key),done=L.filter(cureReady);if(!done.length)return {done:false,why:'Nothing on it is ready.'};
  const got=[];done.forEach(e=>{const it=e.k==='hide'?survItem('leather'):e.k==='herb'?driedHerbItem(e.h):jerkyItem(e.k,Math.floor((e.at+RACK_MIN)/1440));bagAdd(it);got.push(it.name);});
  worldState.racks[r.key]=L.filter(e=>!cureReady(e));return {done:true,got};}
function rackHerbs(){const m=new Map();BAG.forEach(b=>{if(!RACK_HANG.herb.need(b))return;const k=herbKeyOf(b);m.set(k,(m.get(k)||0)+(b.qty||1));});return [...m].map(([k,n])=>({k,n,name:HERB_DEF[k].item.name}));}
function cureLeft(e){const m=Math.ceil(Math.max(0,RACK_MIN-(gameMinNow()-e.at))); /* S2136 — whole minutes: the clock runs in fractions */ return m>=60?`${Math.floor(m/60)} h ${m%60} m`:`${m} m`;}
// the racks' page, the forge's paper: what hangs and how long it has, a row for each thing to hang, and Take
let cureOpen=false,cureSaid='';
function openCurePage(){const RS=curesHere();if(!RS.length){showMsg('There is no rack here.','#cc8844');return;}
  if(typeof shopOpen!=='undefined'&&shopOpen&&typeof closeShop==='function')closeShop();
  if(typeof _releasePointerLockForMenu==='function')_releasePointerLockForMenu();
  let ov=document.getElementById('rackui');
  if(!ov){ov=document.createElement('div');ov.id='rackui';
    ov.style.cssText='position:fixed;inset:0;z-index:8500;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.35)';
    ov.innerHTML='<div style="width:520px;max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;padding:18px 24px 16px;background:#e9dcc2;color:#3a2c18;border:6px double #8a7040;border-radius:6px;font-family:Georgia,serif;box-shadow:0 10px 40px #000a">'+
      '<div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid #a89060;padding-bottom:6px"><span style="font-size:22px;color:#7a1f10;letter-spacing:.06em;font-variant:small-caps">The Racks</span><span id="rk-salt" style="font-style:italic;font-size:13px;color:#8a7050"></span></div>'+
      '<div id="rk-body" style="font-size:14px;line-height:1.6;margin-top:8px"></div>'+
      '<div id="rk-said" style="min-height:20px;margin-top:8px;font-style:italic;color:#7a1f10;font-size:14px"></div>'+
      '<div style="display:flex;align-items:center;gap:12px;margin-top:8px;border-top:1px solid #a89060;padding-top:8px"><span style="flex:1"></span><span style="font-size:12px;font-style:italic;color:#8a7050"><button type="button" id="rk-no" style="background:none;border:1px solid #a89060;border-radius:3px;font:13px Georgia,serif;color:#3a2c18;cursor:pointer;padding:2px 7px">Esc</button> as you were</span></div></div>';
    document.body.appendChild(ov);ov.querySelector('#rk-no').onclick=()=>closeCurePage();}
  cureSaid='';ov.style.display='flex';cureOpen=true;cureDraw();}
function closeCurePage(){const ov=document.getElementById('rackui');if(ov)ov.style.display='none';cureOpen=false;if(typeof refocusView==='function')refocusView();}
function cureDraw(){const ov=document.getElementById('rackui');if(!ov)return;const RS=curesHere();if(!RS.length){closeCurePage();return;}
  ov.querySelector('#rk-salt').textContent=`${bagCount(b=>!!b.salt)} salt in your pack`;
  const btn=(id,label,ok)=>`<button type="button" data-a="${id}" style="background:none;border:1px solid ${ok?'#7a1f10':'#a89060'};border-radius:3px;font:13px Georgia,serif;color:${ok?'#7a1f10':'#a09070'};cursor:pointer;padding:1px 8px;margin:2px 4px 2px 0">${label}</button>`;
  let h='';RS.forEach((r,ri)=>{const K=RACK_KIND[r.kind],L=cureList(r.key);
    h+=`<div style="font-variant:small-caps;color:#7a1f10;margin-top:6px">${K.name} <i style="font-size:12px;color:#8a7050;font-variant:normal">${L.length} of ${RACK_HOLD}</i></div>`;
    L.forEach(e=>{const out=e.k==='hide'?'Leather':e.k==='fish'?'Dried Fish':e.k==='herb'?'Dried '+((HERB_DEF[e.h]&&HERB_DEF[e.h].item.name)||'herb'):'Jerky';h+=`<div style="padding-left:12px">${out} <i style="font-size:12px;color:#8a7050">${cureReady(e)?'ready':cureLeft(e)+' more'}</i></div>`;});
    if(!L.length)h+=`<div style="padding-left:12px;color:#8a7050;font-style:italic">bare</div>`;
    h+='<div style="padding-left:12px">'+K.takes.map(w=>w==='herb'?rackHerbs().map(q=>btn(ri+':herb:'+q.k,`Hang ${q.name} · ${q.n}`,L.length<RACK_HOLD)).join(''):btn(ri+':'+w,`Hang ${RACK_HANG[w].say} · ${bagCount(RACK_HANG[w].need)}`,L.length<RACK_HOLD&&bagCount(RACK_HANG[w].need)>0&&bagCount(b=>!!b.salt)>0)).join('')+
      btn(ri+':take','Take what is done',L.some(cureReady))+'</div>';});
  h+=`<div style="color:#8a7050;font-style:italic;font-size:12px;margin-top:6px">each with a salt, ${RACK_MIN/60} hours; jerky is eaten cold and keeps ${JERKY_TURN_DAYS} days${RS.some(r=>r.kind==='dry')?`; a herb needs no salt, and grinds dried at ×${1+DRIED_K}`:''}</div>`;
  const B=ov.querySelector('#rk-body');B.innerHTML=h;
  B.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const [ri,a]=b.dataset.a.split(':'),r=RS[+ri];let res;
    const hk=b.dataset.a.split(':')[2];if(a==='take'){res=cureTake(r);cureSaid=res.done?res.got.join(', ')+'.':res.why;}else{res=cureHang(r,a,hk);cureSaid=res.done?`Hung${a==='herb'?'':', with a salt'}. Ready in ${RACK_MIN/60} hours.`:res.why;}
    if(res.done&&typeof uiTone==='function')uiTone(660,880,.08,.08,'triangle');if(typeof renderHubInv==='function')renderHubInv();cureDraw();});
  ov.querySelector('#rk-said').textContent=cureSaid;}
window.addEventListener('keydown',e=>{if(!cureOpen)return;if(e.code==='Escape'){e.preventDefault();e.stopPropagation();closeCurePage();}},true);
// ── S2137 — Resources and crafting B, session 1 (Michael's B on #1420; `docs/design/resources-and-crafting.md`, B's table): a house that
// works. A house you own holds fittings by its size, as your ship does (S1726): a cottage 3, a townhouse 4, a farmstead or a longhouse 6
// (a keep, which the page does not name, as the largest). One of each. This session fits the three bought or joined: the tanner's rack
// (40 gold, or 4 planks at a bench), the drying rack (30 gold, or 3 planks) and the workbench (60 gold, or 6 planks). The racks at home are
// A's racks with no fee, keyed as a shop's are (`<site>:<lot>:rack`); the workbench is the joiner's bench of your cabin. The clay oven, the
// kiln and the garden come with clay and the shovel. What is fitted is the world's: `worldState.fittings[houseId] = {fit, stored}`; a
// fitting taken out is stored in the house and fitted back for nothing, as a ship's is. Until the look builder's fittings stand at a lot
// point, anywhere in the house is at them (the hold's rule, S1726), and E with nothing else in reach opens the house's page.
const HOME_PLACES={cottage:3,townhouse:4,farmstead:6,longhouse:6,keep:6};
const HOME_FITS={rack:{n:'tanner’s rack',a:'a tanner’s rack',gold:40,planks:4},dry:{n:'drying rack',a:'a drying rack',gold:30,planks:3},bench:{n:'workbench',a:'a workbench',gold:60,planks:6},
  oven:{n:'clay oven',a:'a clay oven',clay:6},kiln:{n:'kiln',a:'a kiln',clay:10},garden:{n:'garden',a:'a garden',gold:50,shovel:true},still:{n:'still',a:'a still',gold:60,bronze:2}}; /* S2560 — workstations B: the still, 60 gold and 2 bronze ingots */ /* S2140 — four beds, dug with a shovel */ /* S2139 — the oven and the kiln, laid of clay by hand */
function homeMine(h){return !!h&&(h.type==='home'||h.type==='castle')&&(h.ownedByPlayer||(typeof ownedHouse==='function'&&ownedHouse(h.id)));}
function homeSize(h){if(!h)return null;if(h.type==='castle')return 'keep';if(h.farm)return 'farmstead';const k=h.kit&&h.kit.kind;if(k==='markhall')return 'longhouse';
  if(k==='townhouse'||k==='merchant'||k==='marktown')return 'townhouse';return ['town','port','city'].includes(h.siteKind)?'townhouse':'cottage';}
function homePlaces(h){return HOME_PLACES[homeSize(h)]||3;}
function homeFitRec(h){const F=worldState.fittings||(worldState.fittings={});const r=F[h.id]||(F[h.id]={fit:[],stored:[]});
  if(!Array.isArray(r.fit))r.fit=[];if(!Array.isArray(r.stored))r.stored=[];r.fit=r.fit.filter(k=>HOME_FITS[k]);r.stored=r.stored.filter(k=>HOME_FITS[k]);return r;}
function homeFitted(h,k){const r=worldState.fittings&&h&&worldState.fittings[h.id];return !!(r&&Array.isArray(r.fit)&&r.fit.includes(k));}
// S2153 — the house's own yard counts (the page: B's fittings "stand in the yard first"; the look builder's S2147 asked for it). A fitting
// stood outdoors is `h._yardFits[k] = {x, z}`, world metres, unsaved, set by whoever lays it in the yard (84's homeFitsDress); outdoors,
// within HOME_YARD_REACH of a fitted one of your own house, you are at the house: its page opens on E and homeFitHere(k) holds for it.
// Indoors nothing changes: `h._fits` is the room's, and is never read outdoors
const HOME_YARD_REACH=2;
function homeYardAt(){if(activeZoneId!=='world'||(typeof isInterior==='function'&&isInterior()))return null;
  const F=worldState.fittings;if(!F||typeof SETTLE==='undefined')return null;let best=null,bd=HOME_YARD_REACH;
  for(const S of SETTLE.values()){if(!S||!S.site||!Array.isArray(S.houses)||Math.hypot(px-S.site.x,pz-S.site.z)>(S.reach||200)+60)continue;
    for(const h of S.houses){if(!h||!h._yardFits||!F[h.id]||!homeMine(h))continue;
      for(const k in h._yardFits){const sp=h._yardFits[k];if(!sp||!homeFitted(h,k))continue;const d=Math.hypot(px-sp.x,pz-sp.z);if(d<=bd){bd=d;best={h,k};}}}}
  return best;}
function homeHere(){if(typeof isInterior==='function'&&isInterior())return typeof currentHouse!=='undefined'&&homeMine(currentHouse)?currentHouse:null;
  const Y=homeYardAt();return Y?Y.h:null;}
function homeFitHere(k){if(!(typeof isInterior==='function'&&isInterior())){const Y=homeYardAt();if(!Y)return false;const sp=Y.h._yardFits[k];
    return !!sp&&homeFitted(Y.h,k)&&Math.hypot(px-sp.x,pz-sp.z)<=HOME_YARD_REACH;}
  const h=homeHere();if(!h||!homeFitted(h,k))return false;const sp=h._fits&&h._fits[k];return !sp||Math.hypot(px-sp.x,pz-sp.z)<=2;}
// why a fitting cannot go in now, by gold or by planks, or null
function homeFitWhy(h,k,how){if(!homeMine(h))return 'This is not your house.';const F=HOME_FITS[k];if(!F)return 'No such fitting.';const r=homeFitRec(h);
  if(r.fit.includes(k))return `The house has ${F.a} already.`;if(r.fit.length>=homePlaces(h))return `The house has room for ${homePlaces(h)}; take one out first.`;
  if(r.stored.includes(k))return null;
  if(F.shovel&&!r.stored.includes(k)&&!hasShovel())return 'A garden is dug with a shovel.';
  if(F.clay){const n=bagCount(b=>!!b.clay);return n<F.clay?`It takes ${F.clay} clay (you have ${n}).`:null;} /* S2139 — laid by hand */
  if(F.bronze){const n=bagCount(b=>b.ingot===2);if(n<F.bronze)return `It takes ${F.bronze} bronze ingots (you have ${n}).`;} /* S2560 — the still's copper */
  if(how==='planks'&&!F.planks)return 'It is not made of planks.';
  if(how==='planks'){if(!benchHere())return 'Planks are joined at a bench: a joiner’s kit is one.';if(plankCount()<F.planks)return `It takes ${F.planks} planks (you have ${plankCount()}).`;return null;}
  return gold<F.gold?`It costs ${F.gold} gold.`:null;}
// the named actions: fit one (a stored one back for nothing), take one out. Each returns {done, why}
function homeFit(h,k,how){const why=homeFitWhy(h,k,how);if(why)return {done:false,why};const r=homeFitRec(h),F=HOME_FITS[k],si=r.stored.indexOf(k);
  if(si>=0)r.stored.splice(si,1);else if(F.clay)bagTake(b=>!!b.clay,F.clay);else if(how==='planks')bagTake(b=>b.plank,F.planks);else{gold-=F.gold;if(F.bronze)bagTake(b=>b.ingot===2,F.bronze);if(typeof updateHUD==='function')updateHUD();}
  r.fit.push(k);if(typeof addLog==='function')addLog('🏠',`The house fitted with ${F.a}.`);if(typeof homeFitsDress==='function')homeFitsDress(h); /* S2143 — stood in the room or the yard (84) */return {done:true};}
function homeUnfit(h,k){if(!homeMine(h))return {done:false,why:'This is not your house.'};const r=homeFitRec(h),i=r.fit.indexOf(k);if(i<0)return {done:false,why:''};
  if(k==='garden'&&gardenBeds(h).some(Boolean))return {done:false,why:'Gather what grows in it first.'}; /* S2140 */
  if(k==='rack'||k==='dry'){const c=curesOf(h).find(x=>x.kind===k);if(c&&cureList(c.key).length)return {done:false,why:'Take down what hangs on it first.'};}
  r.fit.splice(i,1);r.stored.push(k);if(typeof homeFitsDress==='function')homeFitsDress(h);return {done:true};}
// the house's page, the racks' paper: places, what stands in it (and its use), what can go in
let homeOpen=false,homeSaid='';
function openHousePage(){const h=homeHere();if(!h){showMsg('This is not your house.','#cc8844');return;}
  if(typeof _releasePointerLockForMenu==='function')_releasePointerLockForMenu();
  let ov=document.getElementById('homeui');
  if(!ov){ov=document.createElement('div');ov.id='homeui';
    ov.style.cssText='position:fixed;inset:0;z-index:8500;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.35)';
    ov.innerHTML='<div style="width:520px;max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;padding:18px 24px 16px;background:#e9dcc2;color:#3a2c18;border:6px double #8a7040;border-radius:6px;font-family:Georgia,serif;box-shadow:0 10px 40px #000a">'+
      '<div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid #a89060;padding-bottom:6px"><span style="font-size:22px;color:#7a1f10;letter-spacing:.06em;font-variant:small-caps">The House</span><span id="hm-places" style="font-style:italic;font-size:13px;color:#8a7050"></span></div>'+
      '<div id="hm-body" style="font-size:14px;line-height:1.6;margin-top:8px"></div>'+
      '<div id="hm-said" style="min-height:20px;margin-top:8px;font-style:italic;color:#7a1f10;font-size:14px"></div>'+
      '<div style="display:flex;align-items:center;gap:12px;margin-top:8px;border-top:1px solid #a89060;padding-top:8px"><span style="flex:1"></span><span style="font-size:12px;font-style:italic;color:#8a7050"><button type="button" id="hm-no" style="background:none;border:1px solid #a89060;border-radius:3px;font:13px Georgia,serif;color:#3a2c18;cursor:pointer;padding:2px 7px">Esc</button> as you were</span></div></div>';
    document.body.appendChild(ov);ov.querySelector('#hm-no').onclick=()=>closeHousePage();}
  homeSaid='';ov.style.display='flex';homeOpen=true;homeDraw();}
function closeHousePage(){const ov=document.getElementById('homeui');if(ov)ov.style.display='none';homeOpen=false;if(typeof refocusView==='function')refocusView();}
function homeDraw(){const ov=document.getElementById('homeui');if(!ov)return;const h=homeHere();if(!h){closeHousePage();return;}const r=homeFitRec(h),n=homePlaces(h);
  ov.querySelector('#hm-places').textContent=`a ${homeSize(h)} · ${r.fit.length} of ${n} places · ${gold} gold · ${plankCount()} planks`;
  const btn=(id,label,ok)=>`<button type="button" data-a="${id}" style="background:none;border:1px solid ${ok?'#7a1f10':'#a89060'};border-radius:3px;font:13px Georgia,serif;color:${ok?'#7a1f10':'#a09070'};cursor:pointer;padding:1px 8px;margin:2px 4px 2px 0">${label}</button>`;
  let s='<div style="font-variant:small-caps;color:#7a1f10">Fitted</div>';
  if(!r.fit.length)s+='<div style="padding-left:12px;color:#8a7050;font-style:italic">nothing yet</div>';
  r.fit.forEach(k=>{s+=`<div style="padding-left:12px">${HOME_FITS[k].n[0].toUpperCase()+HOME_FITS[k].n.slice(1)} `+(k==='garden'?gardenRows(h,btn):k==='oven'?'<i style="font-size:12px;color:#8a7050">bakes at the hearth</i> ':k==='kiln'?Object.keys(KILN_WARES).map(w=>btn('kiln:'+w,`Fire ${KILN_WARES[w].a} · ${KILN_WARES[w].clay} clay`,!kilnWhy(h,w))).join(''):btn('use:'+k,k==='bench'?'Work':k==='still'?'Distil':'See to it',true))+btn('out:'+k,'Take out',true)+'</div>';}); /* S2139 — the oven and the kiln */
  const rest=Object.keys(HOME_FITS).filter(k=>!r.fit.includes(k));
  if(rest.length){s+='<div style="font-variant:small-caps;color:#7a1f10;margin-top:6px">To fit</div>';
    rest.forEach(k=>{const F=HOME_FITS[k],name=F.n[0].toUpperCase()+F.n.slice(1);
      if(r.stored.includes(k)){s+=`<div style="padding-left:12px">${name} <i style="font-size:12px;color:#8a7050">stored</i> `+btn('fit:'+k+':gold','Fit it back',!homeFitWhy(h,k,'gold'))+'</div>';return;}
      s+=`<div style="padding-left:12px">${name} `+(F.clay?btn('fit:'+k+':clay',`${F.clay} clay, by hand`,!homeFitWhy(h,k,'clay')):F.shovel?btn('fit:'+k+':gold',`${F.gold} gold, dug with a shovel`,!homeFitWhy(h,k,'gold')):F.bronze?btn('fit:'+k+':gold',`${F.gold} gold and ${F.bronze} bronze ingots`,!homeFitWhy(h,k,'gold')):btn('fit:'+k+':gold',`${F.gold} gold`,!homeFitWhy(h,k,'gold'))+btn('fit:'+k+':planks',`${F.planks} planks`,!homeFitWhy(h,k,'planks')))+'</div>';});}
  s+=`<div style="color:#8a7050;font-style:italic;font-size:12px;margin-top:6px">one of each; a fitting taken out is kept here and goes back for nothing</div>`;
  const B=ov.querySelector('#hm-body');B.innerHTML=s;
  B.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const [a,k,how]=b.dataset.a.split(':');
    if(a==='use'){closeHousePage();if(k==='bench')openBenchPage();else if(k==='still')openBrewPage();else openCurePage();return;}
    if(a==='bed'){const [,bi,what]=b.dataset.a.split(':');const res=what==='take'?gardenTake(h,+bi):gardenPlant(h,+bi,what,b.dataset.v);homeSaid=res.done?(what==='take'?res.got+'.':'Planted. Ready in '+gardenDays(gardenBeds(h)[+bi])+' days.'):res.why;if(res.done&&typeof uiTone==='function')uiTone(520,700,.08,.08,'triangle');if(typeof renderHubInv==='function')renderHubInv();homeDraw();return;} /* S2140 */
    if(a==='kiln'){const res=kilnFire(h,k);homeSaid=res.done?`${KILN_WARES[k].a[0].toUpperCase()+KILN_WARES[k].a.slice(1)}, fired.`:res.why;if(res.done&&typeof uiTone==='function')uiTone(440,660,.08,.08,'triangle');if(typeof renderHubInv==='function')renderHubInv();homeDraw();return;}
    const res=a==='fit'?homeFit(h,k,how):homeUnfit(h,k);homeSaid=res.done?(a==='fit'?`${HOME_FITS[k].a[0].toUpperCase()+HOME_FITS[k].a.slice(1)} stands in the house.`:`The ${HOME_FITS[k].n} is taken out and kept.`):res.why;
    if(res.done&&typeof uiTone==='function')uiTone(660,880,.08,.08,'triangle');if(typeof renderHubInv==='function')renderHubInv();homeDraw();});
  ov.querySelector('#hm-said').textContent=homeSaid;}
window.addEventListener('keydown',e=>{if(!homeOpen)return;if(e.code==='Escape'){e.preventDefault();e.stopPropagation();closeHousePage();}},true);
// ── S2138 — Resources and crafting B, session 4a: clay (the page's *Clay*). With a shovel (12 gold, 2.5 kg, every goods shop), E on a
// river's or a lake's bank, dry ground within 2 m of fresh water, digs 1 clay (1.5 kg) in 3 s of wall clock; walking off stops it. A bank
// holds 3 and comes back 7 days after it was dug out, as a vein does. The bank is the carve grid's cell (`RVG`, 160 m), the same for every
// player and every load: `worldState.clay[<bucket>] = {n, d}` (the world's), dug through the one named action `digClay`. No skill rises.
const CLAY_REACH=2,CLAY_S=3,CLAY_HOLD=3,CLAY_DAYS=7;
function hasShovel(){return BAG.some(b=>b&&b.tool==='shovel');}
// the water's edge is past a river's channel, in the carve's blend (rawH: up to 60 m), so the reach is counted to there
function clayFresh(x,z){try{return worldH(x,z)<SEA_Y-WATER_DEEP&&(wildRiverNear(x,z,60)||wildLakeNear(x,z));}catch(e){return false;}}
// the bank you stand on: its key, or null. Dry underfoot, fresh water within CLAY_REACH
function clayBankHere(){if(!_waterOutside())return null;let y;try{y=worldH(px,pz);}catch(e){return null;}if(!(y>=SEA_Y-WATER_DEEP))return null;
  for(let r=.5;r<=CLAY_REACH;r+=.5)for(let a=0;a<8;a++){const x=px+Math.cos(a*Math.PI/4)*r,z=pz+Math.sin(a*Math.PI/4)*r;
    if(clayFresh(x,z))return 'b'+sgKey(Math.floor(x/RVSG),Math.floor(z/RVSG));}
  return null;}
function clayRec(key){const W=worldState.clay||(worldState.clay={});let r=W[key];
  if(r&&r.n>=CLAY_HOLD&&gameMinNow()/1440-r.d>=CLAY_DAYS){r={n:0,d:r.d};W[key]=r;}return r||{n:0,d:0};}
function clayLeft(key){return Math.max(0,CLAY_HOLD-clayRec(key).n);}
// the named action: one clay off the bank. Returns {done, left} or {done:false, why}
// S2171 — the bank keeps where it was first cut (`x`, `z`, world metres to the centimetre, the dig's stand), for the look builder's cut;
// `at` is that stand (the player's place when omitted). A bank that comes back heals: its record loses the place, and the next dig sets it.
function digClay(key,at){if(!hasShovel())return {done:false,why:'You need a shovel.'};if(!key)return {done:false,why:'Clay is dug at a river’s or a lake’s edge.'};
  const r=clayRec(key);if(r.n>=CLAY_HOLD)return {done:false,why:'The bank is dug out here.'};const it=survItem('clay');
  if(typeof canCarry==='function'&&!canCarry(it))return {done:false,why:'Too heavy to carry!'};
  const q=v=>Math.round(v*100)/100,first=r.n<=0||r.x==null,rec={n:r.n+1,d:Math.floor(gameMinNow()/1440)};
  if(first){const a=at||{x:px,z:pz};rec.x=q(a.x);rec.z=q(a.z);}else{rec.x=r.x;rec.z=r.z;}
  bagAdd(it);(worldState.clay||(worldState.clay={}))[key]=rec;return {done:true,left:CLAY_HOLD-r.n-1};}
// the banks cut and not yet come back: [{key, x, z, n}], n the clay taken (1 to CLAY_HOLD). What the look builder draws the cut from
function clayCuts(){const W=worldState.clay||{},L=[];for(const k in W){const r=clayRec(k);if(r.n>0&&r.x!=null)L.push({key:k,x:r.x,z:r.z,n:r.n});}return L;}
let DIG=null;
function digStart(){if(DIG){DIG=null;showMsg('You stop digging.','#c8b890');return true;}const key=clayBankHere();if(!key||!hasShovel())return false;
  if(clayLeft(key)<=0){showMsg('The bank is dug out here.','#cc8844');return true;}
  DIG={key,x:px,z:pz,t0:performance.now()};showMsg('You dig into the bank.','#c8b890');return true;}
function tickDig(){if(!DIG)return;if(!_waterOutside()||Math.hypot(px-DIG.x,pz-DIG.z)>1.5||(typeof dead!=='undefined'&&dead)){DIG=null;showMsg('You leave the digging.','#cc8844');return;}
  if(performance.now()-DIG.t0<CLAY_S*1000)return;const r=digClay(DIG.key,{x:DIG.x,z:DIG.z});DIG=null;
  if(!r.done){showMsg(r.why,'#cc8844');return;}showMsg(r.left?'A clay.':'A clay. The bank is dug out here.','#d8c8a0');if(typeof renderHubInv==='function')renderHubInv();}
function clayPrompt(){if(!hasShovel())return '';if(DIG)return 'Digging · E to stop';const key=clayBankHere();if(!key)return '';return clayLeft(key)>0?"Press 'E' to dig clay":'Dug out';}
function useShovelThing(){if(!digStart())showMsg('Dig clay with it at a river’s or a lake’s edge.','#c8b890');}
// ── S2139 — Resources and crafting B, session 4b: the clay oven and the kiln, two of the house's fittings, each laid by hand of clay (6 and
// 10; the page's table). The oven makes your house an oven (`ovenHere`): a grain dish bakes at its hearth, as at an inn or an Aurennais
// home. At the kiln, 2 clay fire a Clay Pot (the one the apothecary sells for 3, which the mortar seals into a fire pot) and 3 a Jar.
// A jar keeps one meal from turning: used from the bag, it takes the meal nearest to turning (not one already turned) into it, and the
// jar comes back empty when the meal is eaten. The page names no time for the firing, so it is done as you ask; no skill rises.
const JAR_ITEM={name:'Jar',ico:'🏺',type:'misc',weight:.5,buyPrice:4,sellMult:.4,jar:1};
const KILN_WARES={pot:{a:'a clay pot',clay:2,item:()=>({...CLAY_POT_ITEM})},jar:{a:'a jar',clay:3,item:()=>({...JAR_ITEM})}};
function kilnWhy(h,w){const W=KILN_WARES[w];if(!W)return 'No such ware.';if(!homeMine(h)||!homeFitted(h,'kiln'))return 'There is no kiln here.';
  const n=bagCount(b=>!!b.clay);return n<W.clay?`It takes ${W.clay} clay (you have ${n}).`:null;}
// the named action: clay from the bag, the ware into it. Returns {done} or {done:false, why}
function kilnFire(h,w){const why=kilnWhy(h,w);if(why)return {done:false,why};const W=KILN_WARES[w],it=W.item();
  if(typeof canCarry==='function'&&!canCarry(it))return {done:false,why:'Too heavy to carry!'};bagTake(b=>!!b.clay,W.clay);bagAdd(it);return {done:true};}
// a jar used from the bag: the meal nearest to turning goes into it. Returns {done, name} or {done:false, why}
function jarMeal(){if(bagCount(b=>!!b.jar&&!b.meal)<1)return {done:false,why:'You have no empty jar.'};
  let best=null;BAG.forEach((b,i)=>{if(!b||!b.meal||b.jarred||b.meal.made==null||mealTurned(b))return;const left=b.meal.made+mealKeepDays(b.meal);if(!best||left<best.left)best={i,left};});
  if(!best)return {done:false,why:'Nothing in your pack would turn.'};const m=BAG[best.i];
  const one={...m,meal:{...m.meal},qty:1,jarred:1,weight:(m.weight||0)+JAR_ITEM.weight,brewKey:(m.brewKey||m.name)+'@jar'};
  m.qty=(m.qty||1)-1;if(m.qty<=0)BAG.splice(best.i,1);bagTake(b=>!!b.jar&&!b.meal,1);bagAdd(one);return {done:true,name:m.name};}
function useJarThing(){const r=jarMeal();showMsg(r.done?`The ${r.name.toLowerCase()} goes into a jar. It will keep.`:r.why,r.done?'#d8c8a0':'#cc8844');if(r.done&&typeof renderHubInv==='function')renderHubInv();}
// ── S2140 — Resources and crafting B, session 5: the garden (the page's *The garden*). A fitting like the others, one place: 50 gold for four
// beds, dug with the shovel (one in the bag). A bed takes one second of the house's own island (oats in the Gatelands, olives only in
// Aurenne), or a herb you have picked, and after 5 game days gives 4 of the second or 3 of the herb, read off the game clock, so time away
// counts. Gathering a second is a Cooking use, a herb an Alchemy use (each of 1, as a pick is). The beds are the world's:
// `worldState.garden[houseId]`, four entries, each null or {k:'second', s} or {k:'herb', item}, with `at`; sowing and gathering are the
// two named actions (`gardenPlant`, `gardenTake`). The page's yields are fixed numbers, so no stream is drawn.
const GARDEN_BEDS=4,GARDEN_DAYS=5,GARDEN_SECOND=4,GARDEN_HERB=3;
// Session 3097 — Michael's B on #2499: a bed sown from the spring market's seed yields 6, not 4 (the seed costs 3 gold a bed, as before; the
// crop sown as it is still yields 4). Kept on the bed (`seed`), so a bed sown before this reads 4. Seed is sown before the crop when you hold both.
const GARDEN_SEED=6;
// Session 3071 — seasons in play B (Michael's B on #2448), the garden's year: a bed sown in spring or summer is ready in 5 days, in autumn 7,
// in winter 10; Aurenne's beds 5 all year (its coast barely has a winter, canon §1.3). Read from the month it is sown and kept on the bed (`d`),
// so a bed sown in Leaffall keeps its 7 into Culling; a bed saved before this has none and reads 5.
const GARDEN_SEASON={spring:5,summer:5,autumn:7,winter:10};
function gardenDaysFor(h,at){return houseIsle(h)==='aurenne'?GARDEN_DAYS:(GARDEN_SEASON[calDay(at).season]||GARDEN_DAYS);}
function gardenDays(e){return (e&&e.d)||GARDEN_DAYS;}
function gardenBeds(h){const G=worldState.garden||(worldState.garden={});let L=G[h.id];if(!Array.isArray(L)||L.length!==GARDEN_BEDS)L=G[h.id]=Array.from({length:GARDEN_BEDS},(_,i)=>(Array.isArray(L)&&L[i])||null);return L;}
function gardenReady(e){return !!e&&gameMinNow()-e.at>=gardenDays(e)*1440;}
// S2175 — crops only (Michael's A on #1495): butter and curd are not grown; they stay bought at the inn and the goods shop
const GARDEN_UNSOWN=new Set(['butter','curd']);
function gardenSeconds(h){const isle=houseIsle(h);return Object.keys(DISH_SECONDS).filter(k=>DISH_SECONDS[k].isle===isle&&!GARDEN_UNSOWN.has(k));}
// sow a bed: what is 'second' (v the second's key) or 'herb' (v the herb's name). Returns {done} or {done:false, why}
function gardenPlant(h,bi,what,v){if(!homeMine(h)||!homeFitted(h,'garden'))return {done:false,why:'There is no garden here.'};const L=gardenBeds(h);
  if(bi<0||bi>=GARDEN_BEDS)return {done:false,why:''};if(L[bi])return {done:false,why:'Something grows in that bed already.'};
  if(what==='second'){if(!DISH_SECONDS[v])return {done:false,why:''};if(GARDEN_UNSOWN.has(v))return {done:false,why:`${DISH_SECONDS[v].name} does not grow in a bed.`};if(DISH_SECONDS[v].isle!==houseIsle(h))return {done:false,why:`${DISH_SECONDS[v].name} will not grow on this island.`};
    const seed=bagTake(b=>b.sow===v,1);if(!seed&&!bagTake(b=>b.second===v,1))return {done:false,why:`You have no ${DISH_SECONDS[v].name.toLowerCase()}.`};{const t=gameMinNow();L[bi]={k:'second',s:v,at:t,d:gardenDaysFor(h,t)};if(seed)L[bi].seed=true;}return {done:true,seed:!!seed};}
  if(what==='herb'){const i=BAG.findIndex(b=>b&&b.type==='herb'&&!b.spec&&b.name===v); /* S2160 — a rare specimen is not sown */if(i<0)return {done:false,why:'You have no such herb.'};
    const it=JSON.parse(JSON.stringify({...BAG[i],qty:1}));delete it.stolen;bagTake(b=>b===BAG[i],1);{const t=gameMinNow();L[bi]={k:'herb',item:it,at:t,d:gardenDaysFor(h,t)};}return {done:true};}
  return {done:false,why:''};}
// gather a bed that is ready. Returns {done, got} or {done:false, why}
function gardenTake(h,bi){const L=gardenBeds(h),e=L[bi];if(!e)return {done:false,why:'The bed is bare.'};if(!gardenReady(e))return {done:false,why:'It is not ready.'};
  const it=e.k==='second'?secondItem(e.s,e.seed?GARDEN_SEED:GARDEN_SECOND):{...e.item,qty:GARDEN_HERB}; /* S3097 — from seed, 6 */if(typeof canCarry==='function'&&!canCarry(it))return {done:false,why:'Too heavy to carry!'};
  bagAdd(it);L[bi]=null;skillUse(e.k==='second'?'cooking':'alchemy',1,'garden:'+h.id+':'+bi+':'+e.at);return {done:true,got:`${it.qty} ${it.name}`};}
function gardenLeft(e){const m=Math.max(0,gardenDays(e)*1440-(gameMinNow()-e.at)),H=Math.ceil(m/60),d=Math.floor(H/24),hh=H%24; /* S2220 — the hours ceiled before the days are taken, so 7,199.9 minutes is 5 d, not 4 d 24 h */return d?(hh?`${d} d ${hh} h`:`${d} d`):`${hh} h`;}
// the beds' rows on the house's page
function gardenRows(h,btn){const L=gardenBeds(h),secs=gardenSeconds(h).filter(k=>bagCount(b=>b.second===k||b.sow===k)>0) /* S3075 — or its seed */,herbs=[...new Set(BAG.filter(b=>b&&b.type==='herb'&&!b.spec).map(b=>b.name))]; /* S2220 — a rare specimen is not offered: gardenPlant refuses it (S2160) */
  let s='';L.forEach((e,bi)=>{s+=`<div style="padding-left:12px">Bed ${bi+1}: `;
    if(e){const nm=e.k==='second'?DISH_SECONDS[e.s].name+(e.seed?', from seed':''):e.item.name; /* S3097 */s+=`${nm} <i style="font-size:12px;color:#8a7050">${gardenReady(e)?'ready':gardenLeft(e)+' more'}</i> `+btn('bed:'+bi+':take','Gather',gardenReady(e));}
    else{s+='<i style="font-size:12px;color:#8a7050">bare</i> ';secs.forEach(k=>{s+=btn('bed:'+bi+':second',`Sow ${DISH_SECONDS[k].name.toLowerCase()}${bagCount(b=>b.sow===k)>0?' from seed':''}`,true) /* S3097 — seed first, and it yields 6 */.replace('data-a=',`data-v="${k}" data-a=`);});
      herbs.forEach(n=>{s+=btn('bed:'+bi+':herb',`Plant ${n}`,true).replace('data-a=',`data-v="${n.replace(/"/g,'&quot;')}" data-a=`);});
      if(!secs.length&&!herbs.length)s+='<i style="font-size:12px;color:#8a7050">nothing to sow: this island’s seconds, or a herb you have picked</i>';}
    s+='</div>';});
  return s;}
const NET_ITEM={name:'Fishing Net',ico:'🥅',type:'misc',weight:3,buyPrice:30,sellMult:.4,tool:'net'}; /* S2215 — Michael's B on #1504: from your deck over a school (86-world-crime.js) */
const GLASS_ITEM={name:'Spyglass',ico:'🔭',type:'misc',weight:1,buyPrice:60,sellMult:.4,tool:'glass'}; /* S2234 — Michael's B on #1504: used from the bag, the view narrows ×5 (86-world-crime.js) */
/* S3044 — under the sea B, the diver's stone (Michael's B on #2292, docs/design/under-the-sea-build.md): 4 kg, 5 gold, stacks; a harbour's goods shop.
   With one in the bag you sink at 3.5 m/s, hold your depth and climb at 1.2; Space under water lets one go and you rise (diveTick, 85-world-sea.js). */
const STONE_ITEM={name:'Diver’s Stone',ico:'🪨',type:'misc',weight:4,buyPrice:5,sellMult:.4,tool:'stone'};
const ROD_ITEM={name:'Fishing Rod',ico:'🎣',type:'misc',weight:1,buyPrice:15,sellMult:.4,tool:'rod'}; /* S2214 — Michael's B on #1504: cast at water 0.6 m deep (86-world-crime.js) */
function troutItem(){return {name:'Trout',ico:'🐟',type:'misc',weight:.6,sellMult:.7,buyPrice:9,qty:1,_typeKey:'fish',food:'fish'};} /* S2028 — food, which the save keeps */
// S1797 — the River Pike and the Riverjaw Salmon (Michael's A on #1050): taken as the trout is, 1.2 weight and 18 gold each
const RIVER_FISH={'River Pike':{weight:1.2,gold:18},'Riverjaw Salmon':{weight:1.2,gold:18}};
/* S2622 — the sea's creatures taken by hand or struck (#1954 A): 1.2 weight and 18 gold, the tuna 3 and 30 */
const SEA_FISH={'Starweed Ray':{weight:1.2,gold:18},'Sea Turtle':{weight:1.2,gold:18,ico:'🐢'},'Tidecrab':{weight:1.2,gold:18,ico:'🦀'},'Lantern Jelly':{weight:1.2,gold:18},
  'Coastal Tuna':{weight:3,gold:30},'Drifter Squid':{weight:1.2,gold:18,ico:'🦑'},'Skyskimmer':{weight:1.2,gold:18},'Abyssal Angler':{weight:1.2,gold:18},
  'Blackcurrent Eel':{weight:1.2,gold:18},'Sailfin Ray':{weight:1.2,gold:18},
  'Reef Moray':{weight:1.2,gold:18},'Stonefish':{weight:1.2,gold:18},'Giant Octopus':{weight:1.2,gold:18,ico:'🐙'}}; /* S2623 — the reef's three */
function riverFishItem(name){const f=RIVER_FISH[name]||SEA_FISH[name];if(!f)return troutItem();return {name,ico:f.ico||'🐟',type:'misc',weight:f.weight,sellMult:.7,buyPrice:f.gold,qty:1,_typeKey:'fish',food:'fish'};}
// the goods shop and the inn: the tinderbox and produce; fish in a port
function survivalFor(h){if(!h||!(h.type==='misc'||h.type==='inn'))return [];const out=[{...SURV_ITEMS.tinderbox},{...SURV_ITEMS.produce},waterItem('skin')]; /* S2012 — a waterskin at every goods shop and inn */
  if(h.type==='misc')out.push({...SURV_ITEMS.messkit}); /* S2028 — the mess kit at every goods shop */
  if(h.type==='misc')out.push({...SURV_ITEMS.skinknife}); /* S2123 — the skinning knife at every goods shop */
  if(h.type==='misc')out.push({...SURV_ITEMS.shovel}); /* S2138 — the shovel at every goods shop */
  if(h.type==='misc')out.push({...ROD_ITEM}); /* S2214 — the rod at every goods shop (#1504 B) */
  try{const t=h.siteId&&typeof siteAnywhere==='function'&&siteAnywhere(h.siteId);if(t){const nk=nationKeyOf(...cellOf(t.x,t.z));if(h.type==='misc')out.push(...campGearFor(nk)); /* S2090 — the rolls and the tent */if(h.type==='misc')out.push(packItem(nk)); /* S2213 — the island's pack (#1504 B) */if(nk==='mark')out.push(waterItem('canteen'));if(nk==='aurenne')out.push(waterItem('flask'));
    for(const k in DISH_SECONDS)if(DISH_SECONDS[k].isle===nk)out.push(secondItem(k));
    if(h.type==='inn'){out.push(dishOfDayItem(h));isleSeconds(nk).forEach(k=>out.push(cupItem(k)));}}}catch(e){} /* S2013 — by island; S2028 — its three seconds; S2035 — the inn's dish of the day and its three cups */
  const st=h.siteId&&typeof SITE!=='undefined'?SITE[h.siteId]:null;if(st&&st.kind==='port'){out.push({...SURV_ITEMS.fish});if(h.type==='misc')out.push(saltFor(h));if(h.type==='misc')out.push({...NET_ITEM});if(h.type==='misc')out.push({...GLASS_ITEM});if(h.type==='misc')out.push({...STONE_ITEM});} /* S2215 — the net at a harbour's goods shop (#1504 B) */ /* S2123 — salt at a harbour's goods shop */return out;}
// the buff bar's pill for fed
function fedPill(){const C=cupNow(),cp=C?`<span class="buff-pill" title="${DISH_RIDER[C.r].label} — a cup, ${Math.ceil(C.until-gameMinNow())} min remaining"><span class="bp-ico">🍺</span><span class="bp-time">${pillMin(Math.ceil(C.until-gameMinNow()))}</span></span>`:''; /* S2035 — a cup */
  return fedPill1()+cp;}
function fedPill1(){const F=fedNow();if(!F)return '';const K=FED_KIND[F.kind],m=Math.ceil(F.until-gameMinNow());
  return `<span class="buff-pill" title="${K.label} — ${K.say}${F.r?' · '+DISH_RIDER[F.r].label:''}, ${m} min remaining"><span class="bp-ico">${K.ico}</span><span class="bp-time">${pillMin(m)}</span></span>`;}

// ── S1917 — climate B (Michael's 5 B; docs/design/climate-build.md, session 1): the Mark's cold and Aurenne's heat wear your
// stamina, never your health. Exposure is a grade 0–2 read from where you stand, the hour, the season and the weather; warmth
// and cool take a grade off a point each (two at most); the grade rises at once and falls 3 s later, by the clock, not frames.
// cap2 is grade 2's ceiling on stamina: Michael's A on #1211 ("Regeneration ×0.5, stamina capped at 80%"), set in Session 1934.
const CLIMATE={regen:[1,.75,.5],cap2:.8,fall:3000,band:2,names:{cold:['','Cold','Bitter'],hot:['','Hot','Scorching']},
  ico:{cold:'❄',hot:'☀'},sand:{dunes:1,wasteland:1,wastes:1}};
const _clim={above:false,g:0,side:null,at:0,why:''};
function _climOutside(raw){if(activeZoneId!=='world'||lid!=='overworld')return false;if(typeof isInterior==='function'&&isInterior())return false;
  return raw||!atFire();}
// the raw grade where you stand: {g, side:'cold'|'hot'|null, why}. raw: the open's grade even by a fire (the night's sum takes its own off, S2102)
function exposureNow(raw){const none={g:0,side:null,why:''};if(!_climOutside(raw))return none;
  let cl;try{const [i,j]=cellOf(px,pz);cl=climateOfCell(i,j);HERB_ISLE_LAST=nationKeyOf(i,j);}catch(e){return none;} /* S1940 — the island a chest indoors draws its herbs from */
  const h=gameHour(),sea=calDay().season;
  if(cl==='cold'){let line=18;try{line=snowLineAt(px,pz);}catch(e){}const y=typeof worldH==='function'?worldH(px,pz):0;
    if(_clim.above){if(y<line-CLIMATE.band)_clim.above=false;}else if(y>line+CLIMATE.band)_clim.above=true;
    let swim=false;try{swim=WORLD.isSwimming();}catch(e){}
    const blizz=WX.type==='snow'&&(WX.heavy||0)>.5;
    if(blizz)return {g:2,side:'cold',why:'blizzard'};if(sea==='winter'&&(h>=20||h<6))return {g:2,side:'cold',why:'winter night'};
    if(swim&&sea!=='summer')return {g:2,side:'cold',why:'the water'};
    if(sea==='summer'&&h>=6&&h<20&&!_clim.above)return none;return {g:1,side:'cold',why:'the Mark'};}
  if(cl==='warm'){if(h<9||h>=17||sea==='winter'||WX.type==='rain'||WX.type==='storm')return none;
    let b='';try{b=dominantRegion(px,pz).r.biome;}catch(e){}
    let g=sea==='summer'&&h>=11&&h<16&&CLIMATE.sand[b]?2:1,why=g===2?'the noon sand':'the day’s heat';
    if(heavyChestOn()){g=Math.min(2,g+1);why+=', metal';}return {g,side:'hot',why};}
  return none;}
// a mail or plate chest (the heavy line from tier 3: AR_FAM's mail and plate)
function heavyChestOn(){const c=EQ.chest;return !!(c&&!c.line&&(c.tier||0)>=3);}
function warmthNow(){const w=[];if(typeof cloakOn==='function'&&cloakOn('fur'))w.push('fur cloak');if(_hasBuff('resistCold'))w.push('Resist Cold');
  if(fedKind()==='hearty')w.push('Hearty');if(fedRider()==='warmth')w.push('curd');if(cupRider()==='warmth')w.push('a warming cup'); /* S2035 */ /* S2028 — a curd dish */{const W=wateredNow();if(W&&W.hot)w.push('a hot drink');}return {n:Math.min(2,w.length),by:w};} /* S2013 — the canteen's boiled water */
function coolNow(){const w=[];if(typeof cloakOn==='function'&&cloakOn('cape'))w.push('cape');if(EQ.chest&&EQ.chest.line==='robe')w.push('robe');
  if(_hasBuff('resistHeat'))w.push('Resist Heat');if(fedKind()==='clear')w.push('Clear');if(fedRider()==='cool')w.push('olives');if(cupRider()==='cool')w.push('a cooling cup'); /* S2035 */ /* S2028 — an olive dish */{const W=wateredNow();if(W&&!W.hot)w.push('Watered');}return {n:Math.min(2,w.length),by:w};} /* S2012 — Watered, Cool 1; S2013 — not a hot drink */
// exposure after protection, with the 3 s fall; .raw is the grade before it, .by what is taking it off
function climateGrade(){const e=exposureNow(),P=e.side==='cold'?warmthNow():e.side==='hot'?coolNow():{n:0,by:[]};
  const g=Math.max(0,e.g-P.n),now=performance.now();
  if(g>=_clim.g){_clim.g=g;_clim.at=now;}else if(now-_clim.at>CLIMATE.fall){_clim.g=g;_clim.at=now;}
  if(e.side)_clim.side=e.side;_clim.raw=e.g;_clim.by=P.by;_clim.why=e.why;
  if(_clim.g>0&&_clim.side){const k=CLIMATE.names[_clim.side][_clim.g].toLowerCase();const S=worldState.exposureSeen||(worldState.exposureSeen={});if(!S[k])S[k]=1;}
  return _clim.g;}
function climateRegenMult(){return CLIMATE.regen[climateGrade()]||1;}
function climateStamCap(){return _clim.g>=2?CLIMATE.cap2:1;}
// the buff bar's chip: the grade's name; dimmed, naming what warms or cools you, when protection cancels it
function climatePill(){const g=_clim.g,raw=_clim.raw||0,side=_clim.side;if(!side||(!g&&!raw))return '';
  const N=CLIMATE.names[side],ico=CLIMATE.ico[side].repeat(Math.max(1,g||raw));
  if(!g)return `<span class="buff-pill" style="opacity:.45" title="${N[raw]} — ${side==='cold'?'warmed':'cooled'}: ${_clim.by.join(', ')}"><span class="bp-ico">${ico}</span><span class="bp-time">${N[raw]}</span></span>`;
  const cost=g>=2?(CLIMATE.cap2<1?`stamina regenerates at half and stops at ${Math.round(CLIMATE.cap2*100)}%`:'stamina regenerates at half'):'stamina regenerates at three quarters';
  return `<span class="buff-pill" title="${N[g]} (${_clim.why}) — ${cost}${_clim.by.length?'; '+(side==='cold'?'warmed':'cooled')+': '+_clim.by.join(', '):''}"><span class="bp-ico">${ico}</span><span class="bp-time">${N[g]}</span></span>`;}

// ── S2475 — ground that pushes back, session 1 (Michael's A on #1800, docs/design/ground-that-pushes-back.md): weather underfoot.
// footingAt(x,z) is the ground's kind where you or a foe stand, read only from what is saved or seeded: the road (roadInfo), a stamp's
// core (a town's pad, a farm, a site), steep rock, shore and desert sand, the snow lying (WX.cover), the rain seen (worldState.wxSeen) and
// the island. One kind, the worst; nothing below ×0.8. Off a road, on soil: snow from cover 0.5 (×0.9 the run, ×1.2 a sprint's drain),
// deep snow over 0.8 (×0.8, ×1.4, the roll ×0.85); mud while it rains and 120 game minutes after (360 after a storm), ×0.9, or ×0.85
// in heavy rain or a storm, the roll ×0.85; in Aurenne mud only after a storm. The north's 0.30 cover never slows. Ice is session 2's.
const FOOT={snow:.5,deep:.8,rock:.74,shore:3.2,rainAfter:120,stormAfter:360,
  kinds:{firm:{k:'firm',run:1,drain:1,roll:1,name:''},snow:{k:'snow',run:.9,drain:1.2,roll:1,name:'Snow'},deep:{k:'deep',run:.8,drain:1.4,roll:.85,name:'Deep snow'},
    mud:{k:'mud',run:.9,drain:1.2,roll:.85,name:'Mud'},mudHeavy:{k:'mud',run:.85,drain:1.2,roll:.85,name:'Mud'}},
  ico:{snow:'❄',deep:'❄',mud:'💧'},snowOwn:{'Snow Wolf':1,'Reindeer':1,'Frost Troll':1}};
function footOutside(){return activeZoneId==='world'&&lid==='overworld'&&!(typeof isInterior==='function'&&isInterior())&&typeof WX!=='undefined'&&typeof worldH==='function';}
// the mud's weather, the same everywhere on an island at one minute: 0 none, 1 mud, 2 heavy (heavy rain or a storm)
function footMudNow(isle){const t=WX.type,W=worldState.wxSeen||{},now=gameMinNow(),storm=t==='storm'||(W.storm!=null&&now-W.storm<=FOOT.stormAfter);
  if(isle==='aurenne')return storm?(t==='storm'?2:1):0;
  if(t==='storm'||(t==='rain'&&(WX.heavy||0)>.5))return 2;
  return (t==='rain'||storm||(W.rain!=null&&now-W.rain<=FOOT.rainAfter))?1:0;}
function footingAt(x,z){const F=FOOT.kinds;if(!footOutside())return F.firm;
  if(worldH(x,z)<FOOT.shore)return F.firm;
  const ri=roadInfo(x,z);if(ri&&ri.d<ROAD_HALF)return F.firm;
  if(stampAt(x,z))return F.firm;
  if(slopeNormalY(x,z)<FOOT.rock)return F.firm;
  const cv=WX.cover||0;if(cv>FOOT.deep)return F.deep;if(cv>=FOOT.snow)return F.snow;
  if(CLIMATE.sand[specBiome(x,z)])return F.firm;
  let isle='gatelands';try{const [i,j]=cellOf(x,z);isle=nationKeyOf(i,j);}catch(e){}
  const m=footMudNow(isle);return m===2?F.mudHeavy:m===1?F.mud:F.firm;}
// yours, read once a quarter second of the page's clock (the loop's run, the sprint's drain, the roll and the pill read it)
const _foot={k:FOOT.kinds.firm,at:-1e9,x:0,z:0};
function footHere(){const now=performance.now();if(now-_foot.at>250||Math.hypot(px-_foot.x,pz-_foot.z)>1){_foot.k=footingAt(px,pz);if(_foot.k.k==='deep'&&typeof bootsNailed==='function'&&bootsNailed())_foot.k=FOOT.kinds.snow; /* S2477 — nailed, deep snow is only snow */_foot.at=now;_foot.x=px;_foot.z=pz;}return _foot.k;}
function footRunMult(){return Math.max(.8,footHere().run);}
function footDrainMult(){return footHere().drain;}
function footRollMult(){return iceUnderfoot()?ICE.roll:footHere().roll;} /* S2476 — ice ×1.3 */
/* S2942 — the page's ice row, owed since S2476: a blow that knocks you back knocks you 1.5× as far on ice (the dragon's tail sweep,
   a lair beast's charge). Read once, where you stand as the blow lands; hobnails change the grip (iceAcc), not this. */
function knockMult(){return iceUnderfoot()?ICE.knock:1;}
// a foe's: the same ground at the same multiplier, kept on the foe half a second; the Mark's own (FOOT.snowOwn) ignore snow, not mud
function foeFootMult(e){if(!e||!footOutside())return 1;const now=performance.now();
  if(e._footAt==null||now-e._footAt>500){e._footAt=now;const f=footingAt(e.x,e.z);e._foot=(FOOT.snowOwn[e.name]&&(f.k==='snow'||f.k==='deep'))?1:Math.max(.8,f.run);}
  return e._foot;}
// S2476 — session 2: ice. Not slow, but it does not let go: on a frozen pool in a gate, Sioc's floe and bridge and an ice cave's lake your
// speed eases toward what you ask at ICE.acc (6 m/s²), so a stop from the run slides 1.2 m and from a sprint 1.8; you carry onto it the
// speed you came with, and out of a roll on it the roll's own. The roll on it goes ×1.3 as far. The page's clock: eased by the loop's dt.
// Foes still treat a frozen pool as a wall (S1682), so ice is your ground alone; nothing knocks you back on a stagger today, so its ×1.5 waits.
const ICE={acc:6,roll:1.3,knock:1.5,vx:0,vz:0,on:false};
function iceUnderfoot(){if(!onGround||!started)return false;
  const L=typeof laidLive==='function'?laidLive():null;if(L&&(L.kind==='floe'||L.kind==='bridge')&&laidInside(L,px,pz)&&Math.abs(jumpY-L.top)<.2)return true;
  if(lid&&lid.startsWith('dyn_'))return typeof dIceLift==='function'&&dIceLift(px,pz)>0;
  if(typeof isInterior==='function'&&isInterior()){const h=currentHouse,T=h&&h.ice&&h._limeCave;if(!T||!T.lake||!T.bounds)return false;
    const Lk=T.lake,Bd=T.bounds,x=px+Bd.x0,z=pz+Bd.z0,y=jumpY+(+(T.low-.25).toFixed(2));
    return x>=Lk.x0&&x<=Lk.x1&&z>=Math.min(Lk.z0,Lk.z1)&&z<=Math.max(Lk.z0,Lk.z1)&&Math.abs(y-Lk.y)<.15;}
  return false;}
// S2477 — session 3: hobnails. Any boots taken to a smith in the Gatelands or the Mark come back nailed, 25 gold and an hour (the forge's
// page, a row of its own); 5 gold draws them. Nailed (`nails` on the boots, so it rides in the character's row with EQ and BAG): ice
// grips at 20 m/s² (a stop from the run slides 0.37 m), and deep snow is only snow. The price is noise: indoors and in gates, on stone
// and planks, a foe hears you walk at 4 m, not 3, and sneak at 1.5, not 1 (hearingRadius, 10-player.js). Mud has no answer but the road.
const HOBNAIL={price:25,draw:5,min:60,acc:20,walk:4,sneak:1.5,isles:{gatelands:1,mark:1}};
function bootsNailed(){return !!(EQ.feet&&EQ.feet.nails);}
function hobnailNoisy(){return bootsNailed()&&((typeof isInterior==='function'&&isInterior())||!!(lid&&lid.startsWith('dyn_')));}
function hobnailHere(){if(!smithForge())return false;const h=currentHouse;let isle=null;
  try{const t=h.siteId&&WORLD.siteAnywhere(h.siteId);if(t)isle=nationKeyOf(...cellOf(t.x,t.z));}catch(e){}
  return !!HOBNAIL.isles[isle||(h.siteId?'':'gatelands')];}
function hobnailGo(){if(!hobnailHere())return {done:false,why:'No smith here nails boots.'};const b=EQ.feet;
  if(!b)return {done:false,why:'You have no boots on.'};
  if(b.nails){if(gold<HOBNAIL.draw)return {done:false,why:`The smith asks ${HOBNAIL.draw} gold to draw them.`};gold-=HOBNAIL.draw;delete b.nails;_foot.at=-1e9;return {done:true,nailed:false};}
  if(gold<HOBNAIL.price)return {done:false,why:`The smith asks ${HOBNAIL.price} gold.`};gold-=HOBNAIL.price;b.nails=true;_foot.at=-1e9;
  if(typeof advanceClock==='function')advanceClock(HOBNAIL.min);return {done:true,nailed:true};}
// ── S2735 — what a place sounds like, session 3 (Michael's B on #2071; docs/design/what-a-place-sounds-like-build.md): the ground underfoot.
// groundKind(x,z) is one of nine grounds, read only from what is seeded or saved (the room's kind, the dungeon's, the road, a stamp, a
// paved town's square and main streets, the slope, footingAt's snow and mud, the shore by island, the Mark's scree, a desert); groundHere()
// is yours, with the deck, a bridge's or a wonder's walk and the shallows, read once a quarter second. The step's voice is the ground's,
// and so is the hearing: walk 3 × g × w, sneak max(0.9, 1 × g × w), w the weather's (wxHearScale). Hobnails where they are noisy (indoors,
// in a gate) keep their 4 and 1.5 m unmultiplied; elsewhere nailed boots take the factor like any. A pure function of where you stand.
const GROUND={hear:{grass:.8,sand:.8,snow:.8,earth:1,mud:1,stone:1.15,wood:1.15,gravel:1.3,water:1.3},
  stoneRooms:{church:1,castle:1,guild_f:1,guild_m:1,constable:1,academy:1,cellar:1},shore:1.9,shallow:.1,street:2.15};
function groundRoom(){const H=typeof currentHouse!=='undefined'?currentHouse:null;return GROUND.stoneRooms[H&&H.type]?'stone':'wood';}
function groundDungeon(){const P=typeof currentPortal!=='undefined'?currentPortal:null;return P&&(P.lair||P.lairDoor)?'earth':'stone';}
// on a paved town's setts: its square (out to wob's edge) or a main street (through the middle, 2.3 m wide or more), or a road through it
function groundPaved(x,z){const T=typeof tdrTownAt==='function'?tdrTownAt(x,z):null;if(!T)return false;
  const ri=roadInfo(x,z);if(ri&&ri.d<ROAD_HALF)return true;
  const S=SETTLE.get(T.id),Q=S&&S.square;
  if(Q&&Q.paved){const a=Math.atan2(z-Q.z,x-Q.x),r=Q.r*(1+.1*Math.sin(a*3+T.x*.01)+.07*Math.sin(a*7+T.z*.01));if(Math.hypot(x-Q.x,z-Q.z)<r)return true;}
  for(const p of (S&&S.paths)||[]){if(!p||!p.pts||p.pts.length<2||(p.w||0)<2.3)continue;const a=p.pts[0],b=p.pts[p.pts.length-1],L=Math.hypot(b.x-a.x,b.z-a.z)||1;
    if(Math.abs((T.x-a.x)*(b.z-a.z)-(T.z-a.z)*(b.x-a.x))/L>=7)continue;
    for(let k=0;k<p.pts.length-1;k++){const A=p.pts[k],B=p.pts[k+1],dx=B.x-A.x,dz=B.z-A.z,l2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-A.x)*dx+(z-A.z)*dz)/l2));
      if(Math.hypot(x-A.x-dx*t,z-A.z-dz*t)<GROUND.street)return true;}}
  return false;}
function groundKind(x,z){
  if(typeof isInterior==='function'&&isInterior())return groundRoom();
  if(activeZoneId==='dungeon'||(lid&&String(lid).startsWith('dyn_')))return groundDungeon();
  if(!footOutside())return 'earth';
  const h=worldH(x,z);
  if(h<SEA_Y-GROUND.shallow&&h>SEA_Y-SWIM_DEPTH)return 'water';
  if(groundPaved(x,z))return 'stone';
  const ri=roadInfo(x,z);if(ri&&ri.d<ROAD_HALF)return 'earth';
  if(stampAt(x,z))return 'earth';
  if(slopeNormalY(x,z)<FOOT.rock)return 'stone';
  const f=footingAt(x,z).k;if(f==='snow'||f==='deep')return 'snow';if(f==='mud')return 'mud';
  const isle=shoreIsleAt(x,z);
  if(h<GROUND.shore){if(isle==='aurenne')return 'sand';if(isle==='mark')return 'gravel';
    return (_smoothNoise(x,z,SEED+21,6)*.7+_smoothNoise(x,z,SEED+22,1.8)*.3)>.58?'gravel':'sand';} /* the Gatelands' shingle where shoreColor lays it */
  if(isle==='mark'&&h>snowLineAt(x,z))return 'gravel';
  if(CLIMATE.sand[specBiome(x,z)])return 'sand';
  return 'grass';}
// yours: a ship's deck is wood; a bridge, an aqueduct's walk or a wonder's step is stone, any other walk wood; a river's or a lake's water
// you stand in (not swim) is the shallows
function groundPlat(){if(typeof onDeck==='function'&&onDeck())return 'wood';
  try{for(const p of ZONES.world.platforms){if(px>p.x0&&px<p.x1&&pz>p.z0&&pz<p.z1&&(!p.inside||p.inside(px,pz))&&Math.abs(jumpY-(p.top?(p.top(px,pz)??-1e9):p.y))<1.2)
    return (p.bridge||p.wonder||AQ_WALKS.includes(p))?'stone':'wood';}}catch(e){}return null;}
const _gnd={k:'earth',at:-1e9,x:0,z:0,key:''};
function groundHere(){const now=performance.now(),key=`${lid}|${activeZoneId}|${typeof currentHouse!=='undefined'&&currentHouse?currentHouse.type:''}|${typeof WX!=='undefined'?WX.type+(WX.cover>=FOOT.snow?'s':''):''}`; /* a door, a gate or the weather turning reads it again at once */
  if(now-_gnd.at>250||Math.hypot(px-_gnd.x,pz-_gnd.z)>1||key!==_gnd.key){_gnd.key=key;
    let k=null;if(footOutside()){k=groundPlat();if(!k&&typeof ambFresh==='function'){const f=ambFresh(px,pz,1);if(f&&f.d<=0&&!(typeof isSwimming==='function'&&isSwimming()))k='water';}}
    _gnd.k=k||groundKind(px,pz);_gnd.at=now;_gnd.x=px;_gnd.z=pz;}
  return _gnd.k;}
function groundHear(){return GROUND.hear[groundHere()]||1;}
function iceAcc(){return bootsNailed()?HOBNAIL.acc:ICE.acc;}
// the loop's step: mx, mz the way you ask (0, 0 for none), spd this frame's distance at your speed. Off ice it only keeps the velocity
// you are moving at and returns null; on ice it returns this frame's step, {dx, dz}
function iceTick(mx,mz,spd,dt,roll){const len=Math.hypot(mx,mz);
  if(roll){if(dt>0){ICE.vx=mx/dt;ICE.vz=mz/dt;}return null;}
  const tx=len&&dt>0?mx/len*spd/dt:0,tz=len&&dt>0?mz/len*spd/dt:0;
  if(!iceUnderfoot()){ICE.vx=tx;ICE.vz=tz;ICE.on=false;return null;}
  ICE.on=true;const a=iceAcc()*dt,ex=tx-ICE.vx,ez=tz-ICE.vz,e=Math.hypot(ex,ez);
  if(e<=a){ICE.vx=tx;ICE.vz=tz;}else{ICE.vx+=ex/e*a;ICE.vz+=ez/e*a;}
  return {dx:ICE.vx*dt,dz:ICE.vz*dt};}
// the buff bar's chip beside the climate's: the ground's word, and what it costs
function footPill(){if(ICE.on&&iceUnderfoot())return `<span class="buff-pill" title="Ice — it does not let go: you gain and lose speed slowly, and a roll goes ${Math.round(ICE.roll*100)}% as far."><span class="bp-ico">🧊</span><span class="bp-time">Ice</span></span>`; /* S2476 */
  if(!footOutside())return '';const f=footHere();if(f.k==='firm')return '';
  const cost=`you run at ${Math.round(f.run*100)}%, and a sprint tires you ${Math.round((f.drain-1)*100)}% faster${f.roll<1?'; a roll goes '+Math.round(f.roll*100)+'% as far':''}. A road is firm.`;
  return `<span class="buff-pill" title="${f.name} — ${cost}"><span class="bp-ico">${FOOT.ico[f.k]}</span><span class="bp-time">${f.name}</span></span>`;}

// ── S2012 — Water B, session 1 (Michael's B on #1254, `docs/design/water.md`): no thirst; water is a draught you carry. A vessel
// is a bag item with its uses and its kind (`vessel`, `wUses`, `wKind`), so it is the character's with no new key. E fills every
// vessel in the bag at a town's well (clean; foul while the town has the plague), standing in a river or a lake 0.3 m deep or more
// (raw; never the sea), from the rain outdoors (one use a vessel each 10 game minutes) and from snow at a fire (the fire's page).
// A vessel keeps the worst kind it was filled with. A drink (the potion's 0.8 s) leaves you Watered for the vessel's hours: stamina
// regenerates ×1.1 and you have Cool 1 in the heat; foul water does you no good. Watered is `worldState.watered`, the character's.
// S2013 — session 2: raw water leaves you Queasy one drink in eight (stamina regeneration ×0.8 for 20 game minutes), foul water
// always (60, and not Watered); the roll is seeded by the fill's chunk and day and the drink's index (`wSeed`, `wN`). A fill at a
// source pours out water worse than it gives. Boiling at a fire (*Boil Water*, one Cooking use) cleans raw water and heats a canteen
// for 3 game hours (a hot drink is Warmth 1, not Cool 1); one Charcoal used from the bag filters a vessel's raw water. A canteen at the
// Mark's goods shops and inns, a flask at Aurenne's. Nothing cleans foul water.
const QUEASY={raw:20,foul:60,odds:1/8,regen:.8},CANTEEN_HOT_MIN=180;
const WATER_USE_W=.25,WATER_REACH=2,WATER_DEEP=.3,RAIN_FILL_MIN=10,WATER_REGEN=1.1,WATER_SNOW=.3;
const WATER_VESSELS={
  skin:{name:'Waterskin',ico:'💧',uses:4,empty:.3,buyPrice:12,hours:2},
  canteen:{name:'Canteen',ico:'💧',uses:3,empty:.6,buyPrice:25,hours:2},
  flask:{name:'Flask',ico:'💧',uses:2,empty:.4,buyPrice:30,hours:4},
  bottle:{name:'Bottle',ico:'💧',uses:1,empty:.3,buyPrice:2,hours:2}};
const WATER_KINDS={clean:0,raw:1,foul:2};
function waterWeight(it){const V=WATER_VESSELS[it.vessel];return +(V.empty+WATER_USE_W*(it.wUses||0)).toFixed(2);}
function waterItem(k,uses,kind){const V=WATER_VESSELS[k];const it={name:V.name,ico:V.ico,type:'misc',vessel:k,wUses:uses||0,wKind:uses?(kind||'clean'):null,buyPrice:V.buyPrice,sellMult:.4,qty:1};
  it.weight=waterWeight(it);return it;}
// S2062 — water B's last vessel, found rather than bought (Michael on #1355): a barrel in 8, a chest in 16, a barrel in an inn's cellar
// in 3, found empty. Rolled on its own stream keyed by the container's key (a container's id and its loot day), so no other loot moves
// and a reload finds the same bottle. Only a keyed container rolls (the co-op rule); a corpse, a shelf or a library chest never does.
const BOTTLE_FIND={barrel:1/8,chest:1/16,cellar:1/3};
function bottleFind(kind,key){const p=BOTTLE_FIND[kind];if(!p||key==null)return null;return seededRng('bottle',kind+':'+key)()<p?waterItem('bottle',0):null;}
function vesselsInBag(){return BAG.filter(b=>b&&b.vessel&&WATER_VESSELS[b.vessel]);}
function vesselHasRoom(b){return (b.wUses||0)<WATER_VESSELS[b.vessel].uses;}
// up to n uses into one vessel (all its room when n is left out); returns how many went in
function fillVessel(it,kind,n,pour){if(pour&&it.wUses>0&&WATER_KINDS[it.wKind||'clean']>WATER_KINDS[kind])vesselEmpty(it);
  const room=WATER_VESSELS[it.vessel].uses-(it.wUses||0);if(room<=0)return 0;const t=n==null?room:Math.min(room,n);
  if(!(it.wUses>0)){it.wKind=kind;it.wSeed=null;it.wN=0;it.wHot=0;}else if(WATER_KINDS[kind]>WATER_KINDS[it.wKind||'clean'])it.wKind=kind;
  if(kind==='raw'&&!it.wSeed){let ck='0,0';try{ck=Math.floor(px/CHUNK)+','+Math.floor(pz/CHUNK);}catch(e){}it.wSeed=`${ck}:${Math.floor(gameMinNow()/1440)}`;}
  it.wUses=(it.wUses||0)+t;it.weight=waterWeight(it);return t;}
function vesselEmpty(it){it.wUses=0;it.wKind=null;it.wSeed=null;it.wN=0;it.wHot=0;it.weight=waterWeight(it);}
function _waterOutside(){return activeZoneId==='world'&&lid==='overworld'&&!(typeof isInterior==='function'&&isInterior());}
// the well in a town's plaza: the settlement generator sets it at the pad's centre + (6, 4), solid 1.3 m round, wherever the plan has rows
function wellNear(){if(!_waterOutside()||typeof SETTLE==='undefined')return null;
  for(const S of SETTLE.values()){const st=S&&S.site;if(!st||st.kind==='farm'||(typeof POI_KINDS!=='undefined'&&POI_KINDS.includes(st.kind)))continue;
    const P=typeof KIND_PLAN!=='undefined'?KIND_PLAN[st.kind]:null;if(!P||!(P.rows>0))continue;
    const x=st.x+6,z=st.z+4;if(Math.hypot(px-x,pz-z)<=1.3+WATER_REACH)return {site:st,x,z};}
  return null;}
function townPlague(site){const t=worldState.towns&&worldState.towns[site.id];return !!(t&&t.flags&&t.flags.plague!=null);}
// S2022 — water inside a gate (water.md's sources: foul in a failing or catastrophic gate, raw in a steady one): a pool's water (not
// frozen) within the reach of its kerb, or a flooded hall's, standing in it, on your floor. Pools are a gate's only (gateThings).
function _gateWaterHere(){if(lid==='overworld'||(typeof isInterior==='function'&&isInterior()))return null;
  const G=window._lastGen;if(!G||!G.gate||typeof DZONE==='undefined'||!DZONE)return null;const kind=G.cond==='failing'||G.cond==='catastrophic'?'foul':'raw';
  for(const t of (typeof GATE_THINGS!=='undefined'?GATE_THINGS:[])){if(t.kind!=='pool'||t.frozen||(t.floor||1)!==currentFloor)continue;
    if(Math.hypot(px-t.x,pz-t.z)-t.R<=WATER_REACH)return {kind,from:'the pool',gate:true};}
  const u=px/DCELL+.5,v=pz/DCELL+.5;
  for(const sp of G.spaces||[]){if(sp.type!=='flooded'||(sp.floor||1)!==currentFloor)continue;
    if(u>=sp.x&&u<sp.x+sp.w&&v>=sp.y&&v<sp.y+sp.h)return {kind,from:'the flooded hall',gate:true};}
  return null;}
// what you could fill from where you stand: {kind, from} or {sea:true}, or null
function waterSourceHere(){if(!_waterOutside())return _gateWaterHere();
  const w=wellNear();if(w)return {kind:townPlague(w.site)?'foul':'clean',from:'the well',site:w.site};
  let y=0;try{y=worldH(px,pz);}catch(e){return null;}if(!(y<SEA_Y-WATER_DEEP))return null;
  let fresh=false;try{fresh=wildRiverNear(px,pz,0)||wildLakeNear(px,pz);}catch(e){}
  return fresh?{kind:'raw',from:'the water'}:{sea:true};}
// E: fill every vessel in the bag. False when there is nothing here to fill or nothing to fill it with, so E goes on to the next thing
function fillHere(){const V=vesselsInBag();if(!V.length)return false;const s=waterSourceHere();if(!s)return false;
  if(s.sea){showMsg('It would not slake a gull.','#7a98c0');return true;}
  const room=V.filter(v=>vesselHasRoom(v)||(v.wUses>0&&WATER_KINDS[v.wKind||'clean']>WATER_KINDS[s.kind||'clean']));if(!room.length){showMsg('Your water is full.','#a89060');return true;}
  const poured=room.filter(v=>v.wUses>0&&WATER_KINDS[v.wKind||'clean']>WATER_KINDS[s.kind]).length;room.forEach(v=>fillVessel(v,s.kind,null,true));
  if(poured&&s.kind!=='foul'){const w=room.length>1?'your water':`the ${room[0].name.toLowerCase()}`;showMsg(`You pour out the old water and fill ${w} from ${s.from}.`,'#88b8e0');if(typeof renderHubInv==='function')renderHubInv();return true;}
  const what=room.length>1?'your water':`the ${room[0].name.toLowerCase()}`;
  showMsg(s.kind==='foul'?(s.gate?`You fill ${what} from ${s.from}. It smells of the gate.`:`You fill ${what} at the well. It smells of the sickness.`):`You fill ${what} from ${s.from}.`,s.kind==='foul'?'#a0a060':'#88b8e0');
  if(typeof renderHubInv==='function')renderHubInv();return true;}
function waterPrompt(){const V=vesselsInBag();if(!V.length)return '';const s=waterSourceHere();if(!s||s.sea)return '';
  const room=V.filter(v=>vesselHasRoom(v)||(v.wUses>0&&WATER_KINDS[v.wKind||'clean']>WATER_KINDS[s.kind]));if(!room.length)return '';
  return `Press 'E' to fill ${room.length>1?'your water':'the '+room[0].name.toLowerCase()}`;}
// rain or a storm outdoors: one use into every vessel each 10 game minutes, by the clock's ten-minute marks
let _rainMark=-1;
function tickWater(){const m=Math.floor(gameMinNow()/RAIN_FILL_MIN);if(m===_rainMark)return;const first=_rainMark<0;_rainMark=m;if(first)return;
  if(typeof WX==='undefined'||!(WX.type==='rain'||WX.type==='storm')||!_waterOutside())return;
  let n=0;vesselsInBag().forEach(v=>{n+=fillVessel(v,'clean',1);});if(n&&typeof renderHubInv==='function')renderHubInv();}
// snow at a fire outdoors: one vessel filled clean (a row of the fire's page)
function snowToMelt(){return !!campfireNear()&&typeof WX!=='undefined'&&(WX.cover||0)>WATER_SNOW&&vesselsInBag().some(vesselHasRoom);}
function meltSnow(){const v=vesselsInBag().find(vesselHasRoom);if(!v)return null;fillVessel(v,'clean');return v;}
// Watered: one slot beside fed, by the game clock
function wateredNow(){const W=worldState.watered;return W&&W.until>gameMinNow()?W:null;}
function queasyNow(){const Q=worldState.queasy;return Q&&Q.until>gameMinNow()?Q:null;}
function waterRegenMult(){return (wateredNow()?WATER_REGEN:1)*(queasyNow()?QUEASY.regen:1);}
function setQueasy(mins){const t=gameMinNow()+mins,Q=queasyNow();if(!Q||Q.until<t)worldState.queasy={until:t};}
function drinkWater(i){const it=BAG[i];if(!it||!it.vessel||!WATER_VESSELS[it.vessel])return;
  if(!(it.wUses>0)){showMsg(`The ${it.name.toLowerCase()} is empty.`,'#cc8844');return;}
  if(typeof DRINK!=='undefined'&&DRINK){showMsg('You are still drinking.','#cc8844');return;}
  const kind=it.wKind||'clean',V=WATER_VESSELS[it.vessel],idx=it.wN||0,hot=it.vessel==='canteen'&&(it.wHot||0)>gameMinNow();
  const sick=kind==='foul'||(kind==='raw'&&seededRng('water',`${it.wSeed||''}:${idx}`)()<QUEASY.odds);
  it.wUses--;it.wN=idx+1;if(!it.wUses)vesselEmpty(it);else it.weight=waterWeight(it);
  const go=()=>{if(kind==='foul'){setQueasy(QUEASY.foul);showMsg('The water is foul. Your stomach turns.','#a0a060');if(typeof updateHUD==='function')updateHUD();return;}
    worldState.watered={until:gameMinNow()+Math.round(60*V.hours),v:it.vessel,hot:hot||undefined};if(sick)setQueasy(QUEASY.raw);
    showMsg((hot?`Watered, and warm: stamina regenerates a tenth faster, and Warmth 1 in the cold, for ${V.hours} hours.`:`Watered: stamina regenerates a tenth faster, and Cool 1 in the heat, for ${V.hours} hours.`)+(sick?' The water sits badly.':''),sick?'#a0a060':'#88b8e0');if(typeof updateHUD==='function')updateHUD();};
  if(typeof startDrink==='function')startDrink(go,it.name,'drink');else go();if(typeof renderHubInv==='function')renderHubInv();}
function waterPill(){const W=wateredNow(),Q=queasyNow();let o='';
  if(W){const m=Math.ceil(W.until-gameMinNow());o+=`<span class="buff-pill" title="Watered — stamina regenerates ×${WATER_REGEN} · ${W.hot?'Warmth 1 in the cold':'Cool 1 in the heat'}, ${m} min remaining"><span class="bp-ico">💧</span><span class="bp-time">${m}m</span></span>`;}
  if(Q){const m=Math.ceil(Q.until-gameMinNow());o+=`<span class="buff-pill" title="Queasy — stamina regenerates ×${QUEASY.regen}, ${m} min remaining"><span class="bp-ico">🤢</span><span class="bp-time">${m}m</span></span>`;}
  return o;}
// boiling at a fire: every vessel of raw water comes clean, a canteen is hot for 3 game hours. Returns the first vessel boiled
function boilable(v){return v.wUses>0&&v.wKind!=='foul'&&(v.wKind==='raw'||v.vessel==='canteen');}
function boilWater(){const B=vesselsInBag().filter(boilable);if(!B.length)return null;const t=gameMinNow();
  B.forEach(v=>{if(v.wKind==='raw'){v.wKind='clean';v.wSeed=null;}if(v.vessel==='canteen')v.wHot=t+CANTEEN_HOT_MIN;});skillUse('cooking',1);return B[0];}
// one Charcoal from the bag filters the first vessel of raw water. False when nothing holds raw water
function filterWater(i){const it=BAG[i];if(!it||it.name!=='Charcoal')return false;const v=vesselsInBag().find(b=>b.wUses>0&&b.wKind==='raw');if(!v)return false;
  bagTake(b=>b.name==='Charcoal',1);v.wKind='clean';v.wSeed=null;showMsg(`You pour the ${v.name.toLowerCase()} through the charcoal. The water runs clear.`,'#88b8e0');if(typeof renderHubInv==='function')renderHubInv();return true;}
function waterSay(it){const V=WATER_VESSELS[it.vessel];const n=it.wUses||0;return n?`${n} of ${V.uses} · ${it.wKind||'clean'}${it.vessel==='canteen'&&(it.wHot||0)>gameMinNow()?', hot':''}`:`empty · holds ${V.uses}`;}

// ── the fire's page (the brewing page's layout): what can be made on the left, the recipe on the right ──
let cookOpen=false,cookSel=null,cookSaid='',cookSeason=null,cookSecond=null,cookBake=false;
function openCookPage(){
  if(!atFire()){showMsg('You need a fire.','#cc8844');return;}
  if(typeof hubOpen!=='undefined'&&hubOpen&&typeof closeHub==='function')closeHub();
  if(typeof _releasePointerLockForMenu==='function')_releasePointerLockForMenu();
  let ov=document.getElementById('cookui');
  if(!ov){ov=document.createElement('div');ov.id='cookui';
    ov.style.cssText='position:fixed;inset:0;z-index:8500;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.35)';
    ov.innerHTML='<div style="width:560px;max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;padding:18px 24px 16px;background:#e9dcc2;color:#3a2c18;border:6px double #8a7040;border-radius:6px;font-family:Georgia,serif;box-shadow:0 10px 40px #000a">'+
      '<div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid #a89060;padding-bottom:6px"><span style="font-size:22px;color:#7a1f10;letter-spacing:.06em;font-variant:small-caps">The Fire</span><span id="ck-skill" style="font-style:italic;font-size:13px;color:#8a7050"></span></div>'+
      '<div style="display:flex;gap:16px;flex-wrap:wrap;margin-top:10px"><div id="ck-list" style="flex:1 1 180px;min-width:0;font-size:14px;line-height:1.7"></div><div id="ck-right" style="flex:1.3 1 220px;min-width:0;font-size:14px;line-height:1.6"></div></div>'+
      '<div id="ck-said" style="min-height:20px;margin-top:8px;font-style:italic;color:#7a1f10;font-size:14px"></div>'+
      '<div style="display:flex;align-items:center;gap:12px;margin-top:8px;border-top:1px solid #a89060;padding-top:8px"><button type="button" id="ck-go" style="background:none;border:1px solid #7a1f10;border-radius:3px;font:18px Georgia,serif;color:#7a1f10;font-variant:small-caps;cursor:pointer;padding:2px 14px">Cook</button>'+
      '<span style="flex:1"></span><span style="font-size:12px;font-style:italic;color:#8a7050"><button type="button" id="ck-no" style="background:none;border:1px solid #a89060;border-radius:3px;font:13px Georgia,serif;color:#3a2c18;cursor:pointer;padding:2px 7px">Esc</button> as you were · Enter cooks</span></div></div>';
    document.body.appendChild(ov);
    ov.querySelector('#ck-go').onclick=()=>cookGo();ov.querySelector('#ck-no').onclick=()=>closeCookPage();}
  cookSaid='';if(!cookSel||!COOK_RECIPES.some(r=>r.id===cookSel&&r.has())){const r=COOK_RECIPES.find(r=>r.has());cookSel=r?r.id:COOK_RECIPES[0].id;}
  ov.style.display='flex';cookOpen=true;cookDraw();
}
function closeCookPage(){const ov=document.getElementById('cookui');if(ov)ov.style.display='none';cookOpen=false;if(typeof refocusView==='function')refocusView();}
function cookDraw(){const ov=document.getElementById('cookui');if(!ov)return;
  const f=campfireNear();ov.querySelector('#ck-skill').textContent=`Cooking ${skillLv('cooking')}`+(f?` · the fire burns ${Math.max(1,Math.ceil(f.until-gameMinNow()))} min more`:ovenHere()?' · the hearth and the oven':' · the hearth');
  ov.querySelector('#ck-list').innerHTML=COOK_RECIPES.filter(r=>!r.only||r.only()).map(r=>{const on=r.id===cookSel,ok=r.has();
    return `<div data-k="${r.id}" style="cursor:pointer;padding:0 6px;border-radius:2px;${on?'background:rgba(122,31,16,.12);color:#7a1f10':''}${!ok&&!on?';color:#a09070':''}">${on?'◆':'◇'} ${r.name}</div>`;}).join('');
  ov.querySelectorAll('#ck-list [data-k]').forEach(d=>d.onclick=()=>{cookSel=d.dataset.k;cookSaid='';cookDraw();});
  const R=COOK_RECIPES.find(r=>r.id===cookSel);let t='';
  if(R){t=`<div style="font-variant:small-caps;color:#7a1f10">${R.name}</div><div style="padding-left:12px">Takes ${R.need}${R.has()?'':' <i style="font-size:12px;color:#8a2a20">(you have none)</i>'}</div>`;
    const m=FOOD_MEAL[R.id];if(m){const K=FED_KIND[m.kind];const H=secondsInBag();if(cookSecond&&!H.some(h=>h.key===cookSecond))cookSecond=null;
      const D=cookSecond&&DISH_SECONDS[cookSecond],x=D?(D.r==='filling'?DISH_LEN*DISH_FILL:DISH_LEN):1;
      t+=`<div style="padding-left:12px">${K.label}: ${K.say}, ${Math.round(FED_MIN*skillMult('cooking')*x/60*10)/10} hours</div>`;
      if(H.length){const pot=potHere(); /* S2028 — cooking B: the second in the pot, its rider *?* until a dish with it is known */
        const row=(k,lab)=>`<div data-d="${k}" style="cursor:pointer;padding-left:18px;${(cookSecond||'')===k?'color:#7a1f10':''}">${(cookSecond||'')===k?'◆':'◇'} ${lab}</div>`;
        t+=`<div style="margin-top:6px;font-variant:small-caps;color:#7a1f10">With</div>`+row('',`nothing: ${FOOD_MEAL[R.id].name}`)+H.map(h=>{const S=DISH_SECONDS[h.key];
          return row(h.key,`${S.name} (${h.n}) <i style="font-size:12px;color:#8a7050">${secondKnown(h.key)?DISH_RIDER[S.r].label:'?'}</i>`);}).join('');
        const canBake=!!(D&&D.r==='filling'&&ovenHere());if(!canBake)cookBake=false; /* S2033 — at an oven a grain dish is a stew or a bake */
        if(canBake){const brow=(v,lab)=>`<div data-b="${v?1:''}" style="cursor:pointer;padding-left:18px;${cookBake===v?'color:#7a1f10':''}">${cookBake===v?'◆':'◇'} ${lab}</div>`;
          t+=`<div style="margin-top:6px;font-variant:small-caps;color:#7a1f10">As</div>`+brow(false,`a stew <i style="font-size:12px;color:#8a7050">keeps ${MEAL_TURN_DAYS} days</i>`)+brow(true,`a bake <i style="font-size:12px;color:#8a7050">keeps ${BAKE_TURN_DAYS} days</i>`);}
        if(D)t+=`<div style="padding-left:12px">${(cookBake&&BAKE_NAMES[R.id+':'+cookSecond])||DISH_NAMES[R.id+':'+cookSecond]}${dishesKnown()[R.id+':'+cookSecond]?'':' <i style="font-size:12px;color:#8a7050">(new to you)</i>'}${secondKnown(cookSecond)?' · '+riderSay(D.r):''}</div>`;
        if(D&&!pot)t+=`<div style="padding-left:12px;color:#8a2a20;font-style:italic;font-size:12px">a dish needs a pot: a hearth, or a mess kit at the fire</div>`;}
      if(perk('cooking',100)){const H=seasonHerbs();if(cookSeason&&!H.some(h=>h.key===cookSeason))cookSeason=null; /* S1503 — Seasoned: the pot's herb, one a cooking */
        const row=(k,lab)=>`<div data-s="${k}" style="cursor:pointer;padding-left:18px;${(cookSeason||'')===k?'color:#7a1f10':''}">${(cookSeason||'')===k?'◆':'◇'} ${lab}</div>`;
        t+=`<div style="margin-top:6px;font-variant:small-caps;color:#7a1f10">Season with</div>`+row('','nothing')+H.map(h=>{const sea=seasonOf(BAG.find(b=>b&&b.type==='herb'&&herbKeyOf(b)===h.key));return row(h.key,`${h.name} (${h.n}) <i style="font-size:12px;color:#8a7050">${seasonSay(sea)}</i>`);}).join('');}}
    else if(R.id==='charcoal')t+='<div style="padding-left:12px;color:#8a7050;font-style:italic">for steel, at the forge</div>';
    else if(R.id==='pitch')t+='<div style="padding-left:12px;color:#8a7050;font-style:italic">for a ship’s patch, or fire arrows</div>';
    else if(R.id==='firearrows'){const S=fireArrowSource();t+=`<div style="padding-left:12px;color:#8a7050;font-style:italic">${S?`from your ${S.name}s (${S.qty}): five ${fireArrowOf(S,1).name}s`:'five arrows of any kind, dipped'}; ${HEAD_SAY.fire}</div>`;}}
  const F=fedNow();if(F)t+=`<div style="margin-top:8px;border-top:1px dotted #a89060;padding-top:4px;font-style:italic">You are ${FED_KIND[F.kind].label.toLowerCase()}, ${(m=>m<120?m+' min':Math.round(m/6)/10+' hours')(Math.ceil(F.until-gameMinNow()))} more.</div>`;
  ov.querySelector('#ck-right').innerHTML=t;ov.querySelector('#ck-said').textContent=cookSaid;
  ov.querySelectorAll('#ck-right [data-s]').forEach(d=>d.onclick=()=>{cookSeason=d.dataset.s||null;cookSaid='';cookDraw();});
  ov.querySelectorAll('#ck-right [data-d]').forEach(d=>d.onclick=()=>{cookSecond=d.dataset.d||null;cookSaid='';cookDraw();});
  ov.querySelectorAll('#ck-right [data-b]').forEach(d=>d.onclick=()=>{cookBake=!!d.dataset.b;cookSaid='';cookDraw();});}
// the seconds in the bag, one row each by key
function secondsInBag(){const out=[],seen={};BAG.forEach(b=>{if(!b||!b.second||seen[b.second]||!DISH_SECONDS[b.second])return;seen[b.second]=1;out.push({key:b.second,n:bagCount(x=>x.second===b.second)});});return out;}
function cookGo(){const main=!!FOOD_MEAL[cookSel],r=cookAt(cookSel,main?cookSeason:null,main?cookSecond:null,main&&cookBake&&!!cookSecond);
  if(r.made){cookSaid=cookSel==='firearrows'?`${r.n} × ${r.item.name}.`:`${r.n>1?'Two: ':''}${r.item.name}.${r.learnt?' A dish new to you.':''}`; /* S2778 — fire arrows by the five */if(typeof uiTone==='function')uiTone(220,300,.1,.08,'sine');}else cookSaid=r.why||'';
  if(!atFire()){closeCookPage();return;}cookDraw();}
window.addEventListener('keydown',e=>{if(!cookOpen)return;const c=e.code;let hit=true;
  if(c==='Escape')closeCookPage();else if(c==='Enter'){if(!e.repeat)cookGo();}else hit=false;
  if(hit){e.preventDefault();e.stopPropagation();}},true);

// ── S1491 — Survival B, session 3: veins and ore (`docs/design/survival-build.md`) ──
// 2 to 5 veins a 64 m chunk, on the steepest of 40 tries by the chunk's dice (rock where it has any, as groundColor paints
// it; a bank on flat land), placed as the herbs are; each is <cx,cz>:<i>, the try that put it. The place sets the metal, as #394 set loot's: tier 1 copper and tin
// (iron one in four), 2 iron and silver, 3 iron and mithril, the wastes (4) mithril, adamant and obsidian. A vein holds 3 ore
// and comes back 7 game-days after its last is taken. With a pick (40 gold) in the bag, E at a vein works it: a strike every
// 0.9 s breaks an ore at 35% + 0.5% a Mining point, rolled on seededRng('ore', the vein, its returns and the strike's count),
// so a reload strikes the same ore at the same strike. `worldState.veins` (the world's): id → {n taken, s strikes, d day, e returns}.
const VEIN_ORE_N=3,VEIN_DAYS=7,VEIN_STRIKE=.9,PICK_NAME='Pick';
// S1495 — Seam (Mining 100): a vein holds 5
function veinCap(v){if(v&&v.star)return STAR.pieces;return perk('mining',100)?5:VEIN_ORE_N;} /* S2493 — a star holds 3, Seam or no */
const ORE_DEF={copper:{name:'Copper Ore',col:0xc07040,price:3},tin:{name:'Tin Ore',col:0xb8b8a8,price:3},iron:{name:'Iron Ore',col:0x8a5a48,price:5},
  silver:{name:'Silver Ore',col:0xe0e4ec,price:8},mithril:{name:'Mithril Ore',col:0x4466cc,price:12},adamant:{name:'Adamant Ore',col:0x33aa33,price:18},
  obsidian:{name:'Obsidian',col:0x221830,price:24},
  star:{name:'Star Iron',col:0x9ab8d8,price:300}}; /* S2493 — a fallen star's, never a vein's (the falling star, below) */
const VEIN_TABLE={1:[['copper',.375],['tin',.375],['iron',.25]],2:[['iron',2/3],['silver',1/3]],3:[['iron',2/3],['mithril',1/3]],4:[['mithril',1/3],['adamant',1/3],['obsidian',1/3]]};
// S1533 — the Fighters' Guild's *Supply* (Michael's A on #814): the ore a hall's own country yields, by the vein table's tier —
// copper or tin at 1, iron at 2, mithril in the highlands (3), and the wastes' three at 4
const SUPPLY_ORE={1:['copper','tin'],2:['iron'],3:['mithril'],4:['mithril','adamant','obsidian']};
function supplyOre(x,z,r){const L=SUPPLY_ORE[veinTier(x,z)]||SUPPLY_ORE[1];return L[Math.floor(r()*L.length)%L.length];}
// S1563 — timber (Michael's A on #864): where a Fighters' hall's country is wooded, one Supply in three asks for 4 + 2 × the
// rank's tier logs, pine in the Mark and the highlands (the vein table's tier 3), plain logs elsewhere. Only logs from trees you
// fell after taking the task count (`onFell`, as a Mages' Gather counts herbs picked); bought logs never do. Wooded: the region
// weighing most at the hall, among its cell's and the eight round it (read by place, never from REGIONS), is at least 0.4 dense
// in trees that are not scrub or dead. Returns 'pine', 'log', or null where the country is not wooded.
const TIMBER_P=1/3,TIMBER_DENSE=.4;
function supplyWood(x,z){if(typeof getCell!=='function'||typeof cellOf!=='function')return null;const [ci,cj]=cellOf(x,z);let best=null,bw=-1e9;
  for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){const c=getCell(i,j);if(!c||!c.regions)continue;
    for(const rg of c.regions){const w=1-Math.hypot(x-rg.x,z-rg.z)/rg.r;if(w>bw){bw=w;best=rg;}}}
  if(!best||!(best.density>=TIMBER_DENSE)||FELL_NOT.includes(best.trees)||best.trees==='dead')return null;
  let mark=false;try{mark=nationKeyOf(ci,cj)==='mark';}catch(e){}
  return mark||veinTier(x,z)===3?'pine':'log';}
const PICK_ITEM={name:PICK_NAME,ico:'⛏',type:'misc',weight:4,buyPrice:40,sellMult:.4,tool:'pick'};
function oreItem(k,qty){const o=ORE_DEF[k];return {name:o.name,ico:'🪨',type:'misc',weight:2,buyPrice:o.price,sellMult:.3,ore:k,qty:qty||1};}
function hasPick(){return BAG.some(b=>b&&b.tool==='pick');}
// S2494 — rare materials B, session 1 (`docs/design/rare-materials.md`, Michael's B on #1840): tool tiers. A pick or a hatchet is iron
// (bought, as before), steel or mithril (made at the forge, `forgeTool`); the best one in the bag is the one you work with. A strike
// takes 0.9, 0.75 or 0.6 s. An iron pick turns on the wastes' rock (a vein of the table's tier 4: mithril, adamant and obsidian
// there); steel reaches it. Mithril is for star iron, later. Every tree takes any hatchet.
const TOOL_STRIKE={3:.9,4:.75,5:.6},TOOL_METALS=[4,5],TOOL_PRICE={4:2,5:3.5};
function toolMetal(kind){let m=0;for(const b of BAG)if(b&&b.tool===kind)m=Math.max(m,b.toolMetal||3);return m;}
function toolStrike(kind){return TOOL_STRIKE[toolMetal(kind)]||TOOL_STRIKE[3];}
function pickReaches(v){return !pickWhy(v);}
const PICK_HARD='The rock turns the iron. It wants a steel pick.';
// S2493 — why the pick in the bag will not cut this: a star wants mithril, the wastes' rock steel; '' when it will
/* S2527 — the star's line names the pick you carry (an iron pick read 'the steel'); pickNeed is the prompt's note over a vein your pick cannot cut */
function pickWhy(v){const m=toolMetal('pick');if(v&&v.star)return m<STAR.metal?`The star iron turns ${(MATERIALS[m-1]||MATERIALS[2]).name.toLowerCase()}. It wants a mithril pick.`:'';return v&&v.tier>=4&&m<4?PICK_HARD:'';}
function pickNeed(v){if(!pickWhy(v))return '';return v&&v.star?' (it wants a mithril pick)':' (it wants a steel pick)';}
// the vein's tier: the place's danger tier, and 4 in the wastes (the open world's regions stop at 3)
function veinTier(x,z){let t=typeof worldTierAt==='function'?worldTierAt(x,z):1;
  try{const r=dominantRegion(x,z).r;if(r&&(r.id==='wastes'||r.biome==='wastes'||r.biome==='wasteland'))t=4;}catch(e){}
  return Math.max(1,Math.min(4,t|0||1));}
// S1562 — Lodestone (Mining 75, Michael's A on #860): at 75, one ore in ten struck from a vein in the Mark's highlands (the vein
// table's tier 3, in a cell of the Mark) comes with a lodestone (weight 0.5), on the strike's own third roll. Carried, it takes
// Prospector's veins to 120 m (past the minimap's 58 m edge they sit on its rim), and the compass points to the nearest vein
// with ore left (`lodestoneVein`, a glyph among the compass's places).
const LODE_P=.1,LODE_R=120;
const LODESTONE_ITEM={name:'Lodestone',ico:'🧭',type:'misc',weight:.5,buyPrice:20,sellMult:.3,lodestone:true};
function hasLodestone(){return BAG.some(b=>b&&b.lodestone);}
function lodestoneGround(v){if(!v||v.tier!==3||typeof nationKeyOf!=='function'||typeof cellOf!=='function')return false;
  try{const c=cellOf(v.x,v.z);return nationKeyOf(c[0],c[1])==='mark';}catch(e){return false;}}
function prospectR(){return hasLodestone()?LODE_R:40;}
// the nearest vein with ore left, while a lodestone is carried in the open world: {x,z,d} or null
function lodestoneVein(){if(!hasLodestone()||activeZoneId!=='world'||(typeof isInterior==='function'&&isInterior()))return null;let best=null,bd=1e9;
  for(const v of VEINS){if(!veinLive(v)||veinLeft(v)<=0)continue;const d=Math.hypot(v.x-px,v.z-pz);if(d<bd){bd=d;best=v;}}
  return best?{x:best.x,z:best.z,d:bd,ore:best.ore}:null;}
function veinOre(id,tier){const T=VEIN_TABLE[tier]||VEIN_TABLE[1];let r=seededRng('vein',id)();for(const [k,w] of T){r-=w;if(r<=0)return k;}return T[T.length-1][0];}
const VEINS=[];
// S1498 (look) — a vein is one mesh: the rock and its three seams merged, coloured by vertex, on one shared material, so a chunk's
// 2–5 veins are 2–5 draw calls and not four each (S1491's rock and seams were 460 of Dunmore's 1,150 at noon, most of them
// 120–440 m off). The rock is an icosahedron of 80 faces pushed in and out by its own corners, grey with a paler crown; the seams
// are stretched octahedra set into its flank. A seam goes as its ore is taken: the geometry is the one for that ore and that many
// seams (`_veinGeo[ore:n]`, the rock's faces first). Past VEIN_FAR the vein is not drawn (a THREE.LOD with nothing at that level).
const VEIN_FAR=80;
let _veinGeo=null,_veinMat=null;
function veinGeo(ore,n){const G=_veinGeo||(_veinGeo={});const k=ore+':'+n;if(G[k])return G[k];
  if(!G._rock){const g=new THREE.IcosahedronGeometry(.55,1),p=g.attributes.position,c=[],v=new THREE.Vector3();
    const h=(x,y,z)=>{const t=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return t-Math.floor(t);};
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const d=.82+.36*h(+v.x.toFixed(3),+v.y.toFixed(3),+v.z.toFixed(3));v.multiplyScalar(d);v.set(v.x*1.25,v.y*.75,v.z*1.05);p.setXYZ(i,v.x,v.y,v.z);}
    for(let f=0;f<p.count;f+=3){const y=(p.getY(f)+p.getY(f+1)+p.getY(f+2))/3,k2=.3+.08*h(f,1,2)+.08*Math.max(0,y)/.4;for(let j=0;j<3;j++)c.push(k2,k2*.97,k2*.93);}
    g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();G._rock=g;
    G._seams=[0,1,2].map(i=>{const s=new THREE.OctahedronGeometry(.2,0),t=i*2.1;s.scale(1,.6,1.5);s.rotateY(-t);s.rotateZ(.35);s.translate(Math.cos(t)*.44,.14+i*.08,Math.sin(t)*.44);return s;});}
  const col=new THREE.Color(ORE_DEF[ore]?ORE_DEF[ore].col:0x888888),parts=[G._rock,...G._seams.slice(0,n)];let N=0;parts.forEach(q=>N+=q.attributes.position.count);
  const pos=new Float32Array(N*3),nor=new Float32Array(N*3),cc=new Float32Array(N*3);let o=0;
  parts.forEach((q,pi)=>{const P=q.attributes.position,Nn=q.attributes.normal,C=q.attributes.color;for(let i=0;i<P.count;i++,o++){pos[o*3]=P.getX(i);pos[o*3+1]=P.getY(i);pos[o*3+2]=P.getZ(i);
    nor[o*3]=Nn.getX(i);nor[o*3+1]=Nn.getY(i);nor[o*3+2]=Nn.getZ(i);const sh=pi?.85+.3*((i>>1)%2):1;if(C){cc[o*3]=C.getX(i);cc[o*3+1]=C.getY(i);cc[o*3+2]=C.getZ(i);}else{cc[o*3]=col.r*sh;cc[o*3+1]=col.g*sh;cc[o*3+2]=col.b*sh;}}});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('color',new THREE.BufferAttribute(cc,3));g.computeBoundingSphere();
  return G[k]=g;}
function veinMesh(v){const M=_veinMat||(_veinMat=new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}));
  const m=new THREE.Mesh(veinGeo(v.ore,3),M);m.name='vein';m.castShadow=true;m.receiveShadow=true;const s=.9+.25*((v.ph*7.3)%1);m.scale.set(s,s,s);
  const g=new THREE.LOD();g.addLevel(m,0);g.addLevel(new THREE.Object3D(),VEIN_FAR);g.userData.mesh=m;g.userData.shown=3;
  g.position.set(v.x,worldH(v.x,v.z)-.12,v.z);g.rotation.y=v.ph;return g;}
// a chunk's veins, when it builds (called beside spawnChunkHerbs)
function spawnChunkVeins(ch){
  if(typeof hash01!=='function'||typeof slopeNormalY!=='function')return;
  const n=2+Math.floor(hash01(ch.cx,ch.cz,301)*4),cand=[];
  for(let i=0;i<40;i++){
    const x=ch.cx*CHUNK+3+hash01(ch.cx+i,ch.cz,302)*(CHUNK-6),z=ch.cz*CHUNK+3+hash01(ch.cz,ch.cx+i,303)*(CHUNK-6);
    const h=worldH(x,z);if(h<1.5)continue;
    if(solidAt(x,z))continue;const ri=roadInfo(x,z);if(ri&&ri.d<ROAD_HALF+2)continue;const st=stampAt(x,z);if(st&&st.kind==='site'&&Math.hypot(x-st.x,z-st.z)<st.r)continue;if(typeof placeClearAt==='function'&&placeClearAt(x,z))continue; /* S2065 — nor in a place by a road's or off it's clearing (the look builder's) */
    cand.push({i,x,z,ny:slopeNormalY(x,z)});}
  cand.sort((a,b)=>a.ny-b.ny||a.i-b.i); /* the steepest of the chunk's tries: rock where it has any, a bank where it is flat */
  for(const c of cand.slice(0,n)){
    const id=ch.cx+','+ch.cz+':'+c.i,tier=veinTier(c.x,c.z);
    const v={id,x:c.x,z:c.z,tier,ore:veinOre(id,tier),ph:hash01(ch.cx+c.i,ch.cz,304)*Math.PI*2,g:null};
    try{v.g=veinMesh(v);ch.group.add(v.g);}catch(e){}
    (ch.veins||(ch.veins=[])).push(v);VEINS.push(v);veinShow(v);}
  try{spawnChunkSpecs(ch);}catch(e){} /* S2160 — the rare specimens' patches in this chunk */
  try{spawnChunkStars(ch);}catch(e){} /* S2493 — a fallen star in this chunk */
  try{spawnChunkSky(ch);}catch(e){} /* S2496 — a skywood pine on a Mark peak in this chunk */
  try{spawnChunkPearls(ch);}catch(e){}} /* S2520 — an oyster bed off Aurenne in this chunk */
// ── S2493 — rare materials B, session 3 (`docs/design/rare-materials.md`, Michael's B on #1840): the falling star ──
// One star a game-week on each island (the nation's cells, `nationKeyOf`): its night (21:00 to 03:59, on one of the week's seven days)
// and its place are seededRng('star', '<island>:<week>'), so a friend in a hosted world sees the same star. Its place is a land cell of the
// island, then the first of 12 tries in that cell on ground that takes it, read from the terrain and the cells alone (`rawH`, `getCell`),
// never from what has loaded: over the sea by 3 m, a slope under about 25°, and 150 m from every site in its cell and the eight round it.
// Fallen, it lies as a crater 6 m across with a dark lump (a stand-in until the look builder's kit piece; the streak over the sky is the
// look builder's too), holding 3 pieces of Star Iron, struck as a vein (ORE_DEF.star, the vein's chance and Mining) but only with a
// mithril pick, never returning. An island keeps two: the two latest to have fallen; the older goes when a third falls. Its record is
// the vein's, worldState.veins['star:<island>:<week>'] (the world's). From the next morning (06:00) while it lies, anyone on its island has
// the news: *A star came down past <the nearest named place>.* (`starRumour`, read by liveRumours, 87-world-quests.js).
const STAR={days:7,pieces:3,metal:5,keep:2,clear:150,tries:12,from:21,hours:7,r:3,isles:['gatelands','mark','aurenne']};
let _starCells=null,_starMemo={};
function starCells(isle){if(!_starCells){_starCells={};for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++){if(!isLandCell(i,j))continue;let k='gatelands';try{k=nationKeyOf(i,j)||k;}catch(e){}(_starCells[k]||(_starCells[k]=[])).push([i,j]);}}
  return _starCells[isle]||[];}
function starWeek(m){return Math.floor(m/(STAR.days*1440));}
function starGround(x,z){try{const h=rawH(x,z);if(!(h>SEA_Y+3))return false;const d=4,sl=Math.hypot(rawH(x+d,z)-rawH(x-d,z),rawH(x,z+d)-rawH(x,z-d))/(2*d);if(sl>.47)return false;
  const [ci,cj]=cellOf(x,z);for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){if(i<0||j<0||i>=GRID||j>=GRID)continue;const c=getCell(i,j);for(const st of (c&&c.sites)||[])if(Math.hypot(st.x-x,st.z-z)<STAR.clear)return false;}
  return true;}catch(e){return false;}}
// an island's star of a week: {id, isle, week, at (the game minute it falls), x, z}, or null where no try found its ground
function starOf(isle,w){const key=isle+':'+w;if(key in _starMemo)return _starMemo[key];
  const r=seededRng('star',key),cells=starCells(isle);let out=null;
  const at=w*STAR.days*1440+Math.floor(r()*STAR.days)*1440+(STAR.from+Math.floor(r()*STAR.hours))*60+Math.floor(r()*60);
  if(cells.length){const [ci,cj]=cells[Math.floor(r()*cells.length)%cells.length];
    for(let t=0;t<STAR.tries&&!out;t++){const x=(ci+.1+.8*r())*SIZE,z=(cj+.1+.8*r())*SIZE;if(starGround(x,z))out={id:'star:'+key,isle,week:w,at,x,z};}}
  return _starMemo[key]=out;}
// the stars lying on an island now: the two latest to have fallen
function starsLive(isle){const now=gameMinNow(),w=starWeek(now),out=[];for(let k=w;k>=0&&k>=w-4&&out.length<STAR.keep;k--){const s=starOf(isle,k);if(s&&s.at<=now)out.push(s);}return out;}
function starsAllLive(){const out=[];for(const isle of STAR.isles)out.push(...starsLive(isle));return out;}
let _starMat=null;
function starMesh(v){{const K=typeof starKitMesh==='function'?starKitMesh(v,veinLeft(v)):null;if(K)return K;} /* S2519 — the kit's crater on the new look (82-world-structures.js) */
  const M=_starMat||(_starMat={scorch:new THREE.MeshLambertMaterial({color:0x2a2420,polygonOffset:true,polygonOffsetFactor:-2}),lump:new THREE.MeshLambertMaterial({color:0x2c3038,emissive:0x1c3050})});
  const g=new THREE.Group();g.name='fallenStar';g.position.set(v.x,worldH(v.x,v.z),v.z);
  const sc=new THREE.Mesh(new THREE.CircleGeometry(STAR.r,24).rotateX(-Math.PI/2),M.scorch);sc.position.y=.06;sc.receiveShadow=true;
  const lump=new THREE.Mesh(new THREE.DodecahedronGeometry(.45,0),M.lump);lump.scale.set(1.2,.8,1);lump.position.y=.2;lump.castShadow=true;
  g.add(sc,lump);g.userData.mesh=lump;return g;}
const STARS_SHOWN=new Map();
function starPut(ch,s){const v={id:s.id,x:s.x,z:s.z,tier:5,ore:'star',star:s,ph:0,g:null};try{v.g=starMesh(v);ch.group.add(v.g);}catch(e){}
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)starClearTrees(chunks.get(chunkKey(ch.cx+dx,ch.cz+dz)),s);
  (ch.veins||(ch.veins=[])).push(v);VEINS.push(v);STARS_SHOWN.set(s.id,v);veinShow(v);return v;}
function starTake(id){const v=STARS_SHOWN.get(id);if(!v)return;if(v.g&&v.g.parent)v.g.parent.remove(v.g);const i=VEINS.indexOf(v);if(i>=0)VEINS.splice(i,1);STARS_SHOWN.delete(id);}
// the trees standing in the crater go, as felled trees do but with no stump and no record (the crater is the star's, while it lies)
function starClearTrees(ch,s){if(!ch||!ch.trees)return;for(const t of ch.trees){if(t.out||Math.hypot(t.x-s.x,t.z-s.z)>STAR.r+1.5)continue;
  try{treeTakeOut(ch,t);const o=t.out;if(o.stump&&o.stump.parent)o.stump.parent.remove(o.stump);const k=STUMPS.findIndex(q=>q.t===t);if(k>=0)STUMPS.splice(k,1);o.star=1;}catch(e){}}
  if(typeof starKitBlast==='function')starKitBlast(ch,s);} /* S2530 — on the new look the wood past it blown down (82-world-structures.js) */
function spawnChunkStars(ch){for(const s of starsAllLive()){
  const x0=ch.cx*CHUNK,z0=ch.cz*CHUNK,R=typeof STAR_BLAST!=='undefined'&&window.OG_LOOK==='new'?(STAR_BLAST.scorch||STAR_BLAST.r):STAR.r+1.5;if(s.x>x0-R&&s.x<x0+CHUNK+R&&s.z>z0-R&&s.z<z0+CHUNK+R)starClearTrees(ch,s); /* its own chunk's trees, or a neighbour's at the edge */
  if(Math.floor(s.x/CHUNK)!==ch.cx||Math.floor(s.z/CHUNK)!==ch.cz)continue;const o=STARS_SHOWN.get(s.id);if(o&&veinLive(o))continue;if(o)starTake(s.id);starPut(ch,s);}}
// every few seconds of play: a star that has fallen in a chunk already built is put in it, and one an island no longer keeps is taken
let _starT=0;
function tickStars(dt){if(typeof starKitGlint==='function'){starKitGlint();starKitHoles();} /* S2519 — the glint by the clock, and the land cut under each crater shown */
  _starT-=dt;if(_starT>0)return;_starT=3;if(activeZoneId!=='world'||typeof chunks==='undefined')return;
  const live=starsAllLive(),ids=new Set(live.map(s=>s.id));
  for(const id of [...STARS_SHOWN.keys()])if(!ids.has(id)||!veinLive(STARS_SHOWN.get(id)))starTake(id);
  for(const s of live){if(STARS_SHOWN.has(s.id))continue;const ch=chunks.get(chunkKey(Math.floor(s.x/CHUNK),Math.floor(s.z/CHUNK)));if(ch&&ch.group&&ch.group.parent)starPut(ch,s);}}
// the morning's news on the star's island, while it lies with iron in it: '' or the line
function starRumour(site){if(!site)return '';let isle='gatelands';try{const c=cellOf(site.x,site.z);isle=nationKeyOf(c[0],c[1])||isle;}catch(e){return '';}
  const now=gameMinNow();for(const s of starsLive(isle)){if(!starKnown(s,now))continue;const place=starPlace(s);if(place)return `A star came down past ${place}.`;}
  return '';}
// S2500 — the star is news from the morning after it fell (06:00), while it lies with iron in it
function starNewsAt(s){return Math.floor((s.at-360)/1440)*1440+1800;}
function starKnown(s,now){return !!s&&(now==null?gameMinNow():now)>=starNewsAt(s)&&veinLeft({id:s.id,star:s})>0;}
// S2500 — the continent map marks the cell, not the spot (rare-materials.md): each star that is news, as {id, i, j, isle, place}
function starsOnMap(){const now=gameMinNow(),out=[];for(const s of starsAllLive()){if(!starKnown(s,now))continue;const [i,j]=cellOf(s.x,s.z);out.push({id:s.id,i,j,isle:s.isle,place:starPlace(s)});}return out;}
// the nearest settlement to it, two cells out: a village, a town, a city, an outpost or a port (not a ruin, a camp or a lair)
const STAR_PLACES=['village','town','city','outpost','port'];
function starPlace(s){const [ci,cj]=cellOf(s.x,s.z);let best=null,bd=1e9;
  for(let i=ci-2;i<=ci+2;i++)for(let j=cj-2;j<=cj+2;j++){if(i<0||j<0||i>=GRID||j>=GRID)continue;const c=getCell(i,j);for(const st of (c&&c.sites)||[]){if(!st.name||!STAR_PLACES.includes(st.kind))continue;const d=Math.hypot(st.x-s.x,st.z-s.z);if(d<bd){bd=d;best=st;}}}
  return best?best.name:'';}
// ── S2496 — rare materials B, session 4 (`docs/design/rare-materials.md`, Michael's B on #1840): skywood ──
// One lone pine on each of the Mark's peaks (`spinePeaks` in a cell of the Mark), standing on the summit: the highest of the ground
// round the peak (rings of 12 m to 72 m) that is not cliff, 60 m over the sea or more (one of the 18 is a low saddle, none), read from `rawH` alone, never from what has loaded. It is a tree record
// in its chunk's `ch.trees` (`sky:<peak>`, species 'skywood'), so E, the prompt and the strikes are felling's; but only a steel hatchet
// or better cuts it (no war axe), it falls for one Skywood Log, and it is back 30 game days after it fell: `worldState.skywood`
// (the world's), peak id → the day felled, changed only by `fellTree`. A skywood log makes 2 Skywood Planks at the bench; a bow of
// tiers 8–10 takes skywood planks in place of its planks. The pine is a plain stand-in (pale trunk, silver-blue tiers) until the
// look builder's kit piece.
const SKYWOOD={days:30,metal:4,logs:1,planks:2,rings:[12,24,36,48,60,72],cliff:1.2,minH:60};
let _skyPines=null;
function skyPines(){if(_skyPines)return _skyPines;const out=[];let P=[];try{P=spinePeaks();}catch(e){return [];}
  for(const p of P){let k='gatelands';try{k=nationKeyOf(p.i,p.j)||k;}catch(e){}if(k!=='mark')continue;
    let bx=p.x,bz=p.z,bh=-1e9;
    for(const R of [0,...SKYWOOD.rings])for(let a=0;a<(R?12:1);a++){const x=p.x+R*Math.cos(a*Math.PI/6),z=p.z+R*Math.sin(a*Math.PI/6),h=rawH(x,z);if(h<=bh||h<SEA_Y+3)continue;
      const d=3,sl=Math.hypot(rawH(x+d,z)-rawH(x-d,z),rawH(x,z+d)-rawH(x,z-d))/(2*d);if(sl>SKYWOOD.cliff)continue;bh=h;bx=x;bz=z;}
    if(bh>=SEA_Y+SKYWOOD.minH)out.push({id:'sky:'+p.k,x:bx,z:bz,peak:p.k});} /* a peak whose summit is under 60 m is no peak above the trees: none there */
  return _skyPines=out;}
function skyId(id){return typeof id==='string'&&id.startsWith('sky:');}
function skyDown(id){const d=(worldState.skywood||{})[id];return d!=null&&gameMinNow()/1440-d<SKYWOOD.days;}
// why the tools in the bag will not fell it: '' when they will
function skyWhy(){const m=toolMetal('hatchet');return m>=SKYWOOD.metal?'':m?'The skywood turns the iron. It wants a steel hatchet.':'The skywood wants a steel hatchet.';}
let _skyMat=null;
function skyMesh(t){{const K=typeof skyKitMesh==='function'?skyKitMesh(t,false):null;if(K)return K;} /* S2519 — the kit's pine on the new look */
  const M=_skyMat||(_skyMat={bark:new THREE.MeshLambertMaterial({color:0x9a8c7c}),leaf:new THREE.MeshLambertMaterial({color:0x5c7a86})});
  const g=new THREE.Group();g.name='skywood';g.position.set(t.x,t.h,t.z);
  const tr=new THREE.Mesh(new THREE.CylinderGeometry(.16,.3,7,7),M.bark);tr.position.y=3.5;tr.castShadow=true;g.add(tr);
  [[2.6,1.9,2.4],[4.2,1.5,2.1],[5.6,1.05,1.8],[6.8,.6,1.5]].forEach(([y,r,h])=>{const c=new THREE.Mesh(new THREE.ConeGeometry(r,h,8),M.leaf);c.position.y=y;c.castShadow=true;g.add(c);});
  return g;}
function spawnChunkSky(ch){if(!ch.trees)return;for(const s of skyPines()){if(Math.floor(s.x/CHUNK)!==ch.cx||Math.floor(s.z/CHUNK)!==ch.cz)continue;
  if(ch.trees.some(t=>t.id===s.id))continue;
  for(const t of ch.trees)if(!t.out&&Math.hypot(t.x-s.x,t.z-s.z)<4)try{treeTakeOut(ch,t);const o=t.out;if(o.stump&&o.stump.parent)o.stump.parent.remove(o.stump);const k=STUMPS.findIndex(q=>q.t===t);if(k>=0)STUMPS.splice(k,1);o.star=1;}catch(e){} /* it stands alone */
  const t={id:s.id,x:s.x,z:s.z,h:worldH(s.x,s.z)-.04,sp:'skywood',r:.3,sky:true};
  try{t.mesh=skyMesh(t);ch.group.add(t.mesh);}catch(e){}
  ch.sol.push({cx:t.x,cz:t.z,rx:.35,rz:.35,tid:t.id});ch.trees.push(t);}}
// ── S2520 — rare materials B, session 5 (`docs/design/rare-materials.md`, Michael's B on #1840 and his A on #1861): deep pearls ──
// The oyster beds lie off Aurenne in the deepest water there is, 8 m or more (#1861 A): the open sea's bed, which `landH` lays at 8 m
// flat once the land is gone. About one chunk in 40 of Aurenne's sea (the nation's cells, `nationKeyOf`) holds a bed, at the first of six
// hashed spots where the bed is 8 m down there and 3 m round, read by `placeH` (the land keyed by place, as the wrecks' spots are), never
// by what has loaded. A bed is 5 oysters within 2.4 m of its middle, each opened with E from down on the bed (your feet within 2.2 m of
// it): one in six holds a Deep Pearl, on `seededRng('pearl', '<bed>:<return>:<oyster>')`. A bed is whole again 14 game days after its
// last oyster was taken. Its record is `worldState.pearlBeds['<cx,cz>:pearl:0']` = {t: the oysters taken as bits, d: the day of the last,
// e: how often it has come back} (the world's), changed only by `pearlTake`. A pearl is the temper of tiers 8–10 at the forge (one a
// temper, at the metal's Smithing gate; `temperNeed`). The shells are a plain stand-in on the old look; on the new the kit's bed (S2619).
// S3065 (Michael's B on #2471): the sea's bed (S3050) left the shelf at 8–10 m the beds' only ground, 188 of them at one chunk in 40; the odds
// are one in 10 now, 718 beds as before the deep, every one on the shelf. A bed that stays keeps its record (its id is its chunk).
const PEARL={odds:1/10,depth:8,floor:10,n:5,p:1/6,days:14,ring:2.4,reach:2.2,tries:6,price:150};
function pearlBedSpot(cx,cz){if(hash01(cx,cz,410)>PEARL.odds)return null;
  let nk='';try{nk=nationKeyOf(...cellOf(cx*CHUNK+CHUNK/2,cz*CHUNK+CHUNK/2));}catch(e){return null;}if(nk!=='aurenne')return null;
  const deep=(x,z)=>{const b=placeH(x,z);return b<=SEA_Y-PEARL.depth+.05&&b>=SEA_Y-PEARL.floor&&seaShelfAt(x,z);}; /* S3050 — 8 to 10 m, on the shelf (within 300 m of land): the beds stay where #1861 A set them, not down the slope */
  for(let k=0;k<PEARL.tries;k++){const x=cx*CHUNK+6+hash01(cx+k,cz,411)*(CHUNK-12),z=cz*CHUNK+6+hash01(cz,cx+k,412)*(CHUNK-12);
    if([[0,0],[3,0],[-3,0],[0,3],[0,-3]].every(([u,v])=>deep(x+u,z+v)))return {id:cx+','+cz+':pearl:0',x,z};}
  return null;}
function isDeepPearl(b){return !!(b&&b.deepPearl);}
function pearlItem(){return {name:'Deep Pearl',ico:'⚪',type:'misc',weight:.05,buyPrice:PEARL.price,sellMult:.6,deepPearl:true,qty:1};}
// the bed's record, whole again once 14 days have passed since its last oyster was taken
function pearlRec(id){const W=worldState.pearlBeds||(worldState.pearlBeds={});let r=W[id];
  if(r&&r.t&&gameMinNow()/1440-r.d>=PEARL.days){r={t:0,d:r.d,e:(r.e||0)+1};W[id]=r;}
  return r||{t:0,d:0,e:0};}
function pearlTaken(id,i){return !!(pearlRec(id).t&(1<<i));}
// open one oyster (the one change to a bed): {pearl} or {why}
function pearlTake(bed,i){const r=pearlRec(bed.id);if(r.t&(1<<i))return {why:'Only the shell is left.'};
  const pearl=seededRng('pearl',bed.id+':'+(r.e||0)+':'+i)()<PEARL.p,it=pearlItem();
  if(pearl&&!canCarry(it))return {why:'Too heavy to carry!'};
  (worldState.pearlBeds||(worldState.pearlBeds={}))[bed.id]={t:r.t|(1<<i),d:Math.floor(gameMinNow()/1440),e:r.e||0};
  if(pearl)bagAdd(it);pearlShow(bed);return {pearl};}
const PEARL_BEDS=[];let _pearlMat=null;
function pearlMesh(bed){{const K=typeof pearlKitMesh==='function'?pearlKitMesh(bed,pearlRec(bed.id).t):null;if(K)return K;} /* S2619 — the kit's bed on the new look (82-world-structures.js) */const M=_pearlMat||(_pearlMat=new THREE.MeshLambertMaterial({color:0x6e665a,emissive:0x141a1e}));
  const g=new THREE.Group();g.name='pearlBed';g.userData.shells=[];
  bed.oy.forEach(o=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.17,8,5),M);m.scale.set(1,.32,.78);m.position.set(o.x,o.y+.05,o.z);m.rotation.y=o.ry;g.add(m);g.userData.shells.push(m);});
  return g;}
function pearlShow(bed){if(bed.g&&bed.g.userData.kit){pearlKitShow(bed,pearlRec(bed.id).t);return;} /* S2619 — the kit's bed: an opened oyster drawn open */const S=bed.g&&bed.g.userData.shells;if(!S)return;S.forEach((m,i)=>{m.visible=!pearlTaken(bed.id,i);});}
function spawnChunkPearls(ch){const D=pearlBedSpot(ch.cx,ch.cz);if(!D)return;
  const bed={id:D.id,x:D.x,z:D.z,oy:[],g:null};
  for(let i=0;i<PEARL.n;i++){const a=hash01(ch.cx+i,ch.cz,413)*Math.PI*2,d=.5+hash01(ch.cz,ch.cx+i,414)*(PEARL.ring-.5),x=D.x+Math.cos(a)*d,z=D.z+Math.sin(a)*d;
    bed.oy.push({x,z,y:worldH(x,z),ry:a});}
  try{bed.g=pearlMesh(bed);ch.group.add(bed.g);}catch(e){}
  for(let i=PEARL_BEDS.length-1;i>=0;i--)if(PEARL_BEDS[i].id===bed.id)PEARL_BEDS.splice(i,1);
  PEARL_BEDS.push(bed);pearlShow(bed);}
// the oyster you can open now: down on its bed and within touch, {bed, i} or null
function pearlNear(){if(activeZoneId!=='world'||(typeof isInterior==='function'&&isInterior())||!PEARL_BEDS.length)return null;
  for(let k=PEARL_BEDS.length-1;k>=0;k--){const b=PEARL_BEDS[k];if(b.g&&!(b.g.parent&&b.g.parent.parent)){PEARL_BEDS.splice(k,1);continue;}
    if(Math.hypot(px-b.x,pz-b.z)>PEARL.ring+TOUCH)continue;let best=null,bd=TOUCH;
    b.oy.forEach((o,i)=>{const d=Math.hypot(px-o.x,pz-o.z);if(d<bd&&jumpY<o.y+PEARL.reach&&!pearlTaken(b.id,i)){bd=d;best={bed:b,i};}});
    if(best)return best;}
  return null;}
function pearlUse(n){const r=pearlTake(n.bed,n.i);if(r.why){showMsg(r.why,'#cc8844');return;}
  showMsg(r.pearl?'A deep pearl.':'The oyster is empty.',r.pearl?'#d8e4f0':'#a0a8b0');}
function veinLive(v){return !v.g||!!(v.g.parent&&v.g.parent.parent);}
// the vein's record, brought back if 7 days have passed since it was worked out
function veinRec(v){const W=worldState.veins||(worldState.veins={});let r=W[v.id];
  if(r&&!v.star&&r.n>=veinCap(v)&&gameMinNow()/1440-r.d>=VEIN_DAYS){r={n:0,s:0,d:r.d,e:(r.e||0)+1};W[v.id]=r;}
  return r||{n:0,s:0,d:0,e:0};}
function veinLeft(v){return Math.max(0,veinCap(v)-veinRec(v).n);}
function veinShow(v){if(!v.g)return;if(v.star){if(v.g.userData.kit){starKitShow(v);return;} /* S2519 — the kit's crater loses a lobe a piece; struck out, the torn pit lies while the island keeps it */v.g.visible=veinLeft(v)>0;return;} /* S2493 — a star struck out is gone */const n=Math.min(3,veinLeft(v));v.g.userData.shown=n;v.g.userData.mesh.geometry=veinGeo(v.ore,n);}
function veinNear(){if(activeZoneId!=='world'||(typeof isInterior==='function'&&isInterior()))return null;
  for(let i=VEINS.length-1;i>=0;i--){const v=VEINS[i];if(!veinLive(v)){VEINS.splice(i,1);continue;}if(Math.hypot(px-v.x,pz-v.z)<TOUCH+.5)return v;}return null;}
// one strike at a vein: the outcome is the vein's seeded stream at this strike. Returns {ore, left} or {why}
function strikeVein(v){
  if(!hasPick())return {why:'You need a pick.'};
  if(!pickReaches(v))return {why:pickWhy(v)};
  let r=veinRec(v);if(r.n>=veinCap(v))return {why:v.star?'The star is all cut out.':'The vein is worked out.'};
  const it=oreItem(v.ore);if(!canCarry(it))return {why:'Too heavy to carry!'};
  const roll=seededRng('ore',v.id+':'+(r.e||0)+':'+r.s)();
  r={...r,s:r.s+1};const got=roll<.35+.005*skillLv('mining');
  /* S1495 — Mining 50: one ore in four comes double, on the strike's own second roll */
  let two=false,lode=false;if(got){two=!v.star&&perk('mining',50)&&seededRng('ore2',v.id+':'+(r.e||0)+':'+(r.s-1))()<.25;if(two)it.qty=2;r.n++;r.d=Math.floor(gameMinNow()/1440);bagAdd(it);skillUse('mining',4);if(typeof WORLD!=='undefined'&&WORLD.guild&&WORLD.guild.onOre)WORLD.guild.onOre(v.ore);
    lode=!v.star&&perk('mining',75)&&lodestoneGround(v)&&seededRng('lode',v.id+':'+(r.e||0)+':'+(r.s-1))()<LODE_P;if(lode)bagAdd({...LODESTONE_ITEM});}else skillUse('mining',1); /* S1562 */
  (worldState.veins||(worldState.veins={}))[v.id]=r;veinShow(v);
  return {ore:got?(two?'2 '+it.name:it.name)+(lode?', and a lodestone':''):null,left:Math.max(0,veinCap(v)-r.n),lode};}
// S1495 — Prospector (Mining 25): the veins within 40 m on the minimap (drawLocalMap's frame: north up, 58 m to the edge);
// S1562 — 120 m with a lodestone carried, a vein past the edge drawn on the rim in its bearing
function prospectorDots(ctx,size,radius){if(!perk('mining',25)||activeZoneId!=='world'||(typeof isInterior==='function'&&isInterior()))return 0;
  const s=size/(radius*2),R=prospectR(),rim=radius-4;let n=0;
  for(const v of VEINS){const d=Math.hypot(v.x-px,v.z-pz);if(!veinLive(v)||d>R)continue;const k=d>rim?rim/d:1,x=size/2+(v.x-px)*k*s,y=size/2+(v.z-pz)*k*s;
    ctx.fillStyle=veinLeft(v)>0?'#'+ORE_DEF[v.ore].col.toString(16).padStart(6,'0'):'#5a5a5a';ctx.strokeStyle='#111';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(x,y-3);ctx.lineTo(x+3,y);ctx.lineTo(x,y+3);ctx.lineTo(x-3,y);ctx.closePath();ctx.fill();ctx.stroke();n++;}
  return n;}
// working a vein: E starts it, E again, walking off, or the vein worked out stops it
let MINE=null;
function mineVein(v){if(MINE&&MINE.v===v){MINE=null;showMsg('You stop working the vein.','#c8b890');return;}
  if(!hasPick()){showMsg('You need a pick.','#cc8844');return;}
  if(veinLeft(v)<=0){showMsg(v.star?'The star is all cut out.':'The vein is worked out.','#cc8844');return;}
  if(!pickReaches(v)){showMsg(pickWhy(v),'#cc8844');return;}
  MINE={v,t:toolStrike('pick')};showMsg(`You set to the ${ORE_DEF[v.ore].name.toLowerCase()}.`,'#c8b890');}
function tickMining(dt){if(typeof tickArcJoin==='function')tickArcJoin(dt); /* S2372 — three arcs set together (68-dungeon-misc.js) */
  tickStars(dt); /* S2493 */
  if(typeof tickMills==='function')tickMills(dt); /* S2621 — the mills' sails (82-world-structures.js) */
  if(!MINE)return;const v=MINE.v;
  if(v.gate!=null){tickGateMining(dt);return;} /* S2371 — a gate keep's crystal (68-dungeon-misc.js) */
  if(!veinLive(v)||activeZoneId!=='world'||Math.hypot(px-v.x,pz-v.z)>TOUCH+1.2||(typeof dead!=='undefined'&&dead)){MINE=null;return;}
  MINE.t-=dt;if(MINE.t>0)return;MINE.t+=toolStrike('pick');
  const r=strikeVein(v);if(typeof uiNoise==='function')uiNoise(.06,.12,2400);
  if(r.why){showMsg(r.why,'#cc8844');MINE=null;return;}
  if(r.ore){showMsg(`${r.ore}.`+(r.left?'':v.star?' The star is all cut out.':' The vein is worked out.'),'#d8c8a0');if(typeof renderHubInv==='function')renderHubInv();}
  if(!r.left)MINE=null;}
function tickGateMining(dt){const v=MINE.v;
  if(!v.g||v.g.parent!==dScene||activeZoneId!=='dungeon'||currentFloor!==v.floor||Math.hypot(px-v.x,pz-v.z)>TOUCH+1.2||(typeof dead!=='undefined'&&dead)){MINE=null;return;}
  MINE.t-=dt;if(MINE.t>0)return;MINE.t+=toolStrike('pick');
  const r=gateVeinStrike(v);if(typeof uiNoise==='function')uiNoise(.06,.12,2400);
  if(r.why){showMsg(r.why,'#cc8844');MINE=null;return;}
  if(r.got){showMsg(`${r.got}.`+(r.left?'':v.key==='sigil'?' It comes free of the wall.':' The crystal is all cut out.'),'#d8c8a0');if(typeof renderHubInv==='function')renderHubInv();}
  if(!r.left)MINE=null;}
function useOreThing(i){const it=BAG[i];if(!it)return;
  if(it.tool==='pick'){const gv=typeof gateVeinNear==='function'&&gateVeinNear();if(gv){gateMine(gv);return;}const v=veinNear();if(v)mineVein(v);else showMsg('Strike a vein with it.','#c8b890');return;}
  if(it.ore||it.ingot){if(forgeHere())openForgePage();else showMsg(greatForgeKeep()&&forgeNone()||(it.ore?'Smelt it at a forge.':'Work it at a forge.'),'#c8b890');}} /* S1494 — at a smith's, the forge's page */
// the smith's and the goods shop's pick
function minersPickFor(h){return h&&(h.type==='weapon'||h.type==='misc')?[{...PICK_ITEM}]:[];}
// ── S1511 — Survival B, session 4: felling (deep work; `docs/design/survival-build.md`) ──
// A tree is `<cx,cz>:<i>` by its cell of the chunk's scatter lattice (80-world-terrain.js), so its id holds whatever had loaded.
// With a hatchet (30 gold, weight 3) in the bag, or a war axe in hand at half pace, E at a tree works it: a strike every 0.9 s
// (1.8 with the axe), and it falls at the 6th strike, one fewer for each 20 Woodcutting. It gives 2 to 4 logs (+1 at 100), a pine
// Pine Logs, rolled on seededRng('log', the tree and the day it last fell), so a reload fells it for the same logs. Every strike is
// a Woodcutting use. A felled tree goes from its chunk's mesh and its solids, and a stump stands in its place (a plain stand-in until
// the look builder's kit stump) for 10 game-days; then the tree is back. `worldState.felled` (the world's): id → the day felled,
// changed only by `fellTree`. A chunk built while a tree is down takes it out as it builds (`spawnChunkStumps`).
const FELL_STRIKES=6,FELL_DAYS=10,FELL_STRIKE=.9,HATCHET_NAME='Hatchet';
const HATCHET_ITEM={name:HATCHET_NAME,ico:'🪓',type:'misc',weight:3,buyPrice:30,sellMult:.4,tool:'hatchet'};
const FELL_NOT=['scrub'];
function hasHatchet(){return BAG.some(b=>b&&b.tool==='hatchet');}
function warAxeHeld(){const w=typeof EQ!=='undefined'&&EQ.weapon;return !!(w&&/axe/.test(w.weaponShape||''));}
// the hatchet first; a war axe in hand at half pace; null: nothing to cut with
function chopTool(){return hasHatchet()?'hatchet':warAxeHeld()?'axe':null;}
function fellStrikes(){return Math.max(1,FELL_STRIKES-Math.floor(skillLv('woodcutting')/20));}
function treeDown(id){if(skyId(id))return skyDown(id); /* S2496 */const d=(worldState.felled||{})[id];return d!=null&&gameMinNow()/1440-d<FELL_DAYS;}
function fellable(t){return t&&t.r>0&&!FELL_NOT.includes(t.sp)&&!(typeof MUSH_KINDS!=='undefined'&&MUSH_KINDS.includes(t.sp));}
// the stump: one short trunk, its cut face pale, shared by every stump and scaled to the trunk's collider
let _stumpGeo=null,_stumpMat=null;
function stumpMesh(t){if(t&&t.sky){const K=typeof skyKitMesh==='function'?skyKitMesh(t,true):null;if(K)return K;} /* S2519 — the skywood's own stump on its crown of rock */
  {let K=null;try{K=typeof stumpProp==='function'?stumpProp(t):null;}catch(e){K=null;}if(K)return K;} /* S2128 — the kit's stump on the new look */
  if(!_stumpGeo){_stumpGeo=new THREE.CylinderGeometry(.8,1,1,9);_stumpGeo.translate(0,.5,0);
    _stumpMat=[new THREE.MeshLambertMaterial({color:0x5a4030}),new THREE.MeshLambertMaterial({color:0xc8a878}),new THREE.MeshLambertMaterial({color:0x5a4030})];}
  const m=new THREE.Mesh(_stumpGeo,_stumpMat),rr=Math.max(.14,Math.min(.5,t.r*.55));m.scale.set(rr,.42,rr);
  m.position.set(t.x,t.h-.06,t.z);m.name='stump';m.castShadow=true;m.receiveShadow=true;m.userData.tree=t.id;return m;}
// take a standing tree out of its chunk: its instance (the last takes the gap), its collider; a stump in its place
function treeTakeOut(ch,t){if(t.out)return;const m=new THREE.Matrix4(),c=new THREE.Color();t.out={sol:[]};if(t.mesh)t.mesh.visible=false; /* S2496 — the skywood's own mesh */
  for(const o of ch.group.children){const T=o.isInstancedMesh&&o.userData.tids;if(!T)continue;const j=T.indexOf(t.id);if(j<0||j>=o.count)continue;
    o.getMatrixAt(j,m);t.out.im=o;t.out.m=m.clone();if(o.instanceColor){o.getColorAt(j,c);t.out.c=c.clone();}
    const last=o.count-1;if(j<last){o.getMatrixAt(last,m);o.setMatrixAt(j,m);if(o.instanceColor){o.getColorAt(last,c);o.setColorAt(j,c);}}
    T[j]=T[last];T.length=last;o.count=last;o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true;break;}
  for(let i=ch.sol.length-1;i>=0;i--)if(ch.sol[i].tid===t.id)t.out.sol.push(ch.sol.splice(i,1)[0]);
  try{t.out.stump=stumpMesh(t);ch.group.add(t.out.stump);}catch(e){}
  STUMPS.push({ch,t});}
// and back: the instance at the mesh's end, the collider, the stump gone
function treePutBack(ch,t){const o=t.out;if(!o)return;
  if(o.im&&o.im.userData.tids&&o.im.count<o.im.instanceMatrix.count){const k=o.im.count;o.im.setMatrixAt(k,o.m);if(o.c&&o.im.instanceColor)o.im.setColorAt(k,o.c);
    o.im.userData.tids[k]=t.id;o.im.count=k+1;o.im.instanceMatrix.needsUpdate=true;if(o.im.instanceColor)o.im.instanceColor.needsUpdate=true;}
  ch.sol.push(...o.sol);if(o.stump&&o.stump.parent)o.stump.parent.remove(o.stump);if(t.mesh)t.mesh.visible=true;t.out=null;}
const STUMPS=[];
// a chunk's trees that are down, taken out as it builds (called beside spawnChunkVeins)
function spawnChunkStumps(ch){if(!ch.trees||!(worldState.felled||worldState.skywood))return;for(const t of ch.trees)if(treeDown(t.id))treeTakeOut(ch,t);}
// a stamp that arrives after the chunk (clearScatterUnder): its trees are gone for good, standing or felled
function stumpsClearUnder(ch,hit){if(!ch.trees)return;const at=t=>hit.some(st=>Math.hypot(t.x-st.x,t.z-st.z)<st.r);
  for(const t of ch.trees)if(t.out&&at(t)){if(t.out.stump&&t.out.stump.parent)t.out.stump.parent.remove(t.out.stump);}
  ch.trees=ch.trees.filter(t=>!at(t));}
function chunkLive(ch){return typeof chunks!=='undefined'&&chunks.get(chunkKey(ch.cx,ch.cz))===ch;}
// the standing tree whose trunk you are at, nearest first: {ch,t}
function treeNear(){if(activeZoneId!=='world'||(typeof isInterior==='function'&&isInterior())||typeof chunks==='undefined')return null;
  const cx=Math.floor(px/CHUNK),cz=Math.floor(pz/CHUNK);let best=null,bd=1e9;
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const ch=chunks.get(chunkKey(cx+dx,cz+dz));if(!ch||!ch.trees)continue;
    for(const t of ch.trees){if(t.out||!fellable(t))continue;const d=Math.hypot(px-t.x,pz-t.z)-t.r;if(d<TOUCH&&d<bd){bd=d;best={ch,t};}}}
  return best;}
// the named action: the tree is down from today (the world's), and out of its chunk
function fellTree(ch,t){(t.sky?(worldState.skywood||(worldState.skywood={})):(worldState.felled||(worldState.felled={})))[t.id]=Math.floor(gameMinNow()/1440);treeTakeOut(ch,t);} /* S2496 — a skywood pine's day is the skywood's */
// the logs a tree gives, on its stream: keyed by the tree and the day it last fell (none: 'n'), so the same fall gives the same logs
// S1561 — a great tree (Heartwood, Woodcutting 75; Michael's A on #860): one oak or pine in ten, by its id's stream. At 75 its
// fall gives a heartwood log beside its logs; below 75 it falls as any tree. A chunk's scatter holds no new model for it.
const GREAT_SP=['oak','pine'],GREAT_P=.1;
function greatTree(t){return !!t&&GREAT_SP.includes(t.sp)&&seededRng('great',t.id)()<GREAT_P;}
function heartwoodHere(t){return perk('woodcutting',75)&&greatTree(t);}
function treeLogs(t){const prev=(worldState.felled||{})[t.id],r=seededRng('log',t.id+':'+(prev!=null?prev:'n'))();
  return 2+Math.floor(r*3)+(skillLv('woodcutting')>=100?1:0);}
// one strike at a tree. Returns {n strikes so far, need, logs on the fall} or {why}
function strikeTree(ch,t,n){
  if(t.sky&&!t.out&&!treeDown(t.id)){const w=skyWhy();if(w)return {why:w};} /* S2496 — skywood: a steel hatchet, one log */
  if(!chopTool())return {why:'You need a hatchet.'};
  if(t.out||treeDown(t.id))return {why:'It is down already.'};
  const it=t.sky?benchItem('skylog',SKYWOOD.logs):survItem(t.sp==='pine'?'pine':'log');if(!canCarry(it))return {why:'Too heavy to carry!'};
  n++;const need=fellStrikes();
  if(n<need){skillUse('woodcutting',1);return {n,need};}
  const k=t.sky?SKYWOOD.logs:treeLogs(t),hw=heartwoodHere(t);t.fall=yaw;fellTree(ch,t);it.qty=k;bagAdd(it);if(hw)bagAdd(benchItem('heartlog',1));skillUse('woodcutting',4);if(perk('woodcutting',25))layTrunk(ch,t,yaw);
  if(!t.sky&&typeof WORLD!=='undefined'&&WORLD.guild&&WORLD.guild.onFell)WORLD.guild.onFell(it.log,k); /* S1563 — a timber Supply counts the fall */
  return {n,need,logs:k,item:it,heart:hw};}
// working a tree: E starts it, E again, walking off, or the fall stops it
let CHOP=null;
function chopTree(ch,t){if(CHOP&&CHOP.t===t){CHOP=null;showMsg('You stop.','#c8b890');return;}
  const tool=chopTool();if(!tool){showMsg(t.sky?skyWhy():'You need a hatchet.','#cc8844');return;}
  if(t.sky&&skyWhy()){showMsg(skyWhy(),'#cc8844');return;} /* S2496 */
  const step=tool==='axe'?FELL_STRIKE*2:toolStrike('hatchet');CHOP={ch,t,n:0,step,tm:step};showMsg((tool==='axe'?'You set to the tree with the axe. It is slow work.':'You set to the tree.')+(heartwoodHere(t)?' It is a great tree, with heartwood in it.':''),'#c8b890');}
function tickFelling(dt){
  if(CHOP){const {ch,t}=CHOP;
    if(!chunkLive(ch)||t.out||activeZoneId!=='world'||Math.hypot(px-t.x,pz-t.z)-t.r>TOUCH+.8||(typeof dead!=='undefined'&&dead))CHOP=null;
    else{CHOP.tm-=dt;if(CHOP.tm<=0){CHOP.tm+=CHOP.step;
      const r=strikeTree(ch,t,CHOP.n);if(typeof uiNoise==='function')uiNoise(.08,.1,900);
      if(r.why){showMsg(r.why,'#cc8844');CHOP=null;}
      else if(r.logs){showMsg(`The tree falls. ${r.logs} ${r.item.name}${r.logs>1?'s':''}${r.heart?' and a Heartwood Log':''}.`,'#d8c8a0');CHOP=null;if(typeof renderHubInv==='function')renderHubInv();}
      else CHOP.n=r.n;}}}
  // the stumps of loaded chunks: back to a tree once its 10 days are up
  for(let i=STUMPS.length-1;i>=0;i--){const s=STUMPS[i];if(!chunkLive(s.ch)||!s.t.out){STUMPS.splice(i,1);continue;}
    if(!treeDown(s.t.id)){treePutBack(s.ch,s.t);STUMPS.splice(i,1);}}}
// S1534 — Felling (Woodcutting 25; survival B, session 7): the trunk falls where you face and lies there 10 minutes (600 on the
// world clock, as a campfire burns), a log you can walk: a level deck of ZONES.world.platforms along it, its top on the highest
// ground under it, so laid over a gully or a stream it is a bridge. Its length is the tree's own height (the instance taken out,
// ×0.85, 4 to 18 m), its girth the stump's. Not saved: like a campfire it is gone on a reload. A plain stand-in mesh, the stump's bark.
const TRUNK_MIN=600,TRUNKS=[];
function treeHeight(t){const o=t.out;try{if(o&&o.im&&o.m){const g=o.im.geometry;if(!g.boundingBox)g.computeBoundingBox();const s=new THREE.Vector3();o.m.decompose(new THREE.Vector3(),new THREE.Quaternion(),s);const H=g.boundingBox.max.y*s.y;if(H>2)return H;}}catch(e){}return 9;}
function trunkOn(T,x,z){const u=(x-T.x0)*T.dx+(z-T.z0)*T.dz,v=-(x-T.x0)*T.dz+(z-T.z0)*T.dx;return u>=0&&u<=T.L&&Math.abs(v)<=T.hw&&worldH(x,z)<T.y;}
// the named action: the trunk down from the stump along (dx,dz), its deck in the world's platforms
function layTrunk(ch,t,yw){const dx=-Math.sin(yw),dz=-Math.cos(yw),L=Math.max(4,Math.min(18,treeHeight(t)*.85)),R=Math.max(.25,.9*Math.max(.14,Math.min(.5,t.r*.55)));
  const x0=t.x+dx*.3,z0=t.z+dz*.3;let bot=-1e9;for(let i=0;i<=8;i++){const h=worldH(x0+dx*L*i/8,z0+dz*L*i/8);if(h>bot)bot=h;}
  const T={id:t.id,ch,x0,z0,dx,dz,L,R,hw:Math.max(.45,R),y:bot+2*R,until:gameMinNow()+TRUNK_MIN,mesh:null};
  const x1=x0+dx*L,z1=z0+dz*L;T.plat={x0:Math.min(x0,x1)-T.hw,x1:Math.max(x0,x1)+T.hw,z0:Math.min(z0,z1)-T.hw,z1:Math.max(z0,z1)+T.hw,y:T.y,inside:(x,z)=>trunkOn(T,x,z),trunk:t.id};
  ZONES.world.platforms.push(T.plat);
  /* S1540 — on the new look the kit's felled trunk (PKIT.props.trunk): bark, the butt chopped, the top torn, branch stubs */
  if(window.OG_LOOK==='new'&&typeof PKIT!=='undefined'&&PKIT.props&&PKIT.props.trunk)try{const K=PKIT.props.trunk(L,R,t.id);K.group.position.set(x0,bot+R,z0);K.group.rotation.y=Math.atan2(dx,dz);ch.group.add(K.group);T.mesh=K.group;TRUNKS.push(T);return T;}catch(e){}
  try{if(!_stumpMat)stumpMesh(t);const g=new THREE.CylinderGeometry(R*.85,R,L,9),m=new THREE.Mesh(g,_stumpMat);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx,0,dz));m.position.set(x0+dx*L/2,bot+R,z0+dz*L/2);m.name='trunk';m.castShadow=true;m.receiveShadow=true;ch.group.add(m);T.mesh=m;}catch(e){}
  TRUNKS.push(T);return T;}
function dropTrunk(T){const P=ZONES.world.platforms,i=P.indexOf(T.plat);if(i>=0)P.splice(i,1);if(T.mesh){if(T.mesh.parent)T.mesh.parent.remove(T.mesh);T.mesh.traverse(o=>{if(o.geometry)o.geometry.dispose();});}}
function tickTrunks(){const now=gameMinNow();for(let i=TRUNKS.length-1;i>=0;i--){const T=TRUNKS[i];if(T.until<=now||!chunkLive(T.ch)){dropTrunk(T);TRUNKS.splice(i,1);}}}
function useHatchet(){const n=treeNear();if(n)chopTree(n.ch,n.t);else if(bagCount(b=>!!b.log)>=LEANTO_LOGS&&!rollSpotWhy())cutLeanTo();else showMsg('Stand at a tree to fell it.','#c8b890');} /* S2090 — no tree, three logs: a lean-to */
// the smith's and the goods shop's hatchet, beside the pick
function hatchetFor(h){return h&&(h.type==='weapon'||h.type==='misc')?[{...HATCHET_ITEM}]:[];}
// ── S1494 — Survival B, session 5: the forge (`docs/design/survival-build.md`; Michael's A on #781) ──
// A forge is a smith's room (5 gold a use). Smelting is 2 ore → 1 ingot: bronze from a copper and a tin, steel from 2 iron
// ore and a charcoal; silver has no ingot. A piece takes its type's ingots (dagger 1, one-handed 2, two-handed 4, shield 3,
// helm 2, chest 5, legs 3, feet 2, hands 1) and 30 game-minutes, and Smithing must stand at the metal's gate (SKILL_GATE,
// the same gate that wearing it reads). A made piece is never enchanted, carries `made`, and sells back at 20%. A temper is
// 3 ore of the piece's own metal, +8% attack or defence, three to a piece; the smith does it for 20 gold × tier instead.
// Smithing: an ingot 2, a piece 10 + 5 × tier (the skills sheet). S1518 — a weapon takes one plank more, for its grip or haft
// (`forgePlanks`), now that the bench makes them.
// S1495 — Smithing's perks: *Smelter* (25) 3 ore → 2 ingots; *Fine work* (50) a made piece is Fine, +10%; *Temper* (75) four
// tempers; *Masterwork* (100) the first piece of each metal made after it is a Masterwork, +20% (`worldState.masterworks`).
const FORGE_FEE=5,FORGE_MIN=30,TEMPER_ORE=3,TEMPER_STEP=.08,MADE_SELL=.2;
const INGOT_DEF=[
  {tier:2,ore:[['copper',1],['tin',1]]},{tier:3,ore:[['iron',2]]},{tier:4,ore:[['iron',2]],charcoal:1},
  {tier:5,ore:[['mithril',2]]},{tier:6,ore:[['adamant',2]]},{tier:7,ore:[['obsidian',2]]},
  {tier:8,ore:[['obsidian',2]],rare:'scale',yield:2}, /* S2494 — Draconic: a dragon's scale and 2 obsidian make 2 ingots (rare materials B) */
  {tier:9,ore:[['obsidian',2]],rare:'sigil',yield:2}, /* S2492 — tier 9: a gate's sigil stone and 2 obsidian, gate salvage */
  {tier:10,ore:[],rare:'star',ingot:6,yield:1}]; /* S2493 — Cosmic: a piece of star iron and an adamant ingot make one */
// S2494 — a rare ingot (one with a scale, later a sigil stone or star iron) asks Smithing at its metal's gate to smelt, as the
// design's table has it, so a scale is not spent by a hand that cannot work what it makes; the Smelter perk passes it by: the
// rare piece is the limit, not the ore. A Dragon Scale is the lairs' drop (68-dungeon-misc.js); one saved before S2494 is known by name.
function isDragonScale(b){return !!(b&&(b.dragonScale||b.name==='Dragon Scale'));}
function scaleCount(){return bagCount(isDragonScale);}
// S2492 — the rare pieces: what each is, its price in an ingot's, and its mark. A sigil stone is gate salvage (68-dungeon-misc.js), and
// its ingots and every piece made of them carry the mark: sold in a Prior's town it is sacrilege, as the stone would be (86-world-crime.js)
const RARE_DEF={scale:{name:'Dragon Scale',has:isDragonScale,price:400,why:'It wants a dragon’s scale.'},
  sigil:{name:'Sigil Stone',has:b=>!!(b&&b.sigilStone),price:150,why:'It wants a sigil stone, cut in a failing gate.',salvage:true},
  star:{name:'Star Iron',has:b=>!!(b&&b.ore==='star'),price:300,why:'It wants a piece of star iron.'}};
function ingotRare(D){return !!(D&&D.rare&&RARE_DEF[D.rare]);}
function rareCount(D){return ingotRare(D)?bagCount(RARE_DEF[D.rare].has):0;}
function ingotSalvage(tier){const D=INGOT_DEF.find(d=>d.tier===tier);return !!(ingotRare(D)&&RARE_DEF[D.rare].salvage);}
// the ore a piece of each metal is tempered with
const TEMPER_ORES={2:['copper','tin'],3:['iron'],4:['iron'],5:['mithril'],6:['adamant'],7:['obsidian']};
// S2520 — what a temper takes: 3 of the metal's ore, or for tiers 8–10 a deep pearl (rare-materials.md B). {n, has, need, names} or null
const TEMPER_PEARL=1;
function temperNeed(it){if(it&&it.tier>=8)return {n:TEMPER_PEARL,has:isDeepPearl,need:'deep pearl',names:'Deep Pearl'};
  const ores=it&&TEMPER_ORES[it.tier];return ores?{n:TEMPER_ORE,has:b=>ores.includes(b.ore),need:ores.map(k=>ORE_DEF[k].name.toLowerCase()).join(' or '),names:ores.map(k=>ORE_DEF[k].name).join(' or ')}:null;}
function ingotItem(tier,qty){const D=INGOT_DEF.find(d=>d.tier===tier),M=MATERIALS[tier-1];
  const p=Math.round((D.ore.reduce((s,[k,n])=>s+ORE_DEF[k].price*n,0)+(D.charcoal?SURV_ITEMS.charcoal.buyPrice:0)+(ingotRare(D)?RARE_DEF[D.rare].price:0)+(D.ingot?ingotItem(D.ingot).buyPrice:0))/(D.yield||1));
  const it={name:`${M.name} Ingot`,ico:'🧱',type:'misc',weight:1,buyPrice:p,sellMult:.3,ingot:tier,qty:qty||1};if(ingotSalvage(tier))it.salvage=true;return it;}
// what a piece costs in ingots, and the types the forge makes: the heavy line, the shield, every blade and haft but the bows'
// (the bench's) and the wooden club
function forgePlanks(T){return T.slot==='weapon'?1:0;}
function forgeIngots(T){if(T.slot==='weapon')return T.type==='Dagger'?1:T.twoHand?4:2;if(T.line)return Math.ceil(forgeLeather(T)/2);
  return T.shieldType==='shield'?3:FORGE_SLOT_N[T.slot]||0;}
// S2132 — Resources and crafting A, session 2b (`docs/design/resources-and-crafting.md`): the light line at the forge. A piece takes leather
// by slot as the heavy line takes ingots (hands 1, feet and head 2, legs 3, chest 5), and half as many ingots of its metal, rounded up, which
// names it (an *Iron Jerkin*); 20 game minutes. Smithing's rules all hold: the metal's gate, Fine and Masterwork, never enchanted, a fifth
// back at the counter, a Smithing use of 10 + 5 × tier. Wearing it still asks Finesse (armorReq). The robe line stays bought and found.
const FORGE_SLOT_N={head:2,chest:5,legs:3,feet:2,hands:1},LIGHT_MIN=20;
function forgeLeather(T){return T&&T.line==='light'?FORGE_SLOT_N[T.slot]||0:0;}
function leatherCount(){return bagCount(b=>!!b.leather);}
const FORGE_TYPES=[...WEAPON_TYPES.filter(T=>!/^(Bow|Crossbow|GreatClub)$/.test(T.type)).map(T=>({T,arm:false})),
  ...ARMOR_TYPES.filter(T=>forgeIngots(T)>0).map(T=>({T,arm:true})),
  ...ARMOR_LINE_TYPES.filter(T=>T.line==='light').map(T=>({T,arm:true,light:true}))]; /* S2132 — the light line */
function forgeHere(){return smithForge()||!!dunForgeNear()||greatForgeHere();}
function smithForge(){return typeof isInterior==='function'&&isInterior()&&typeof currentHouse!=='undefined'&&!!currentHouse&&currentHouse.type==='weapon';}
// S1514 — the sheet's second forge: a fort armoury's smelter (D_FORGES, 56-dungeon-build.js), within touch on its floor. No smith
// keeps it, so it asks no fee and nobody tempers for gold there
function dunForgeNear(){if(activeZoneId!=='dungeon'||typeof D_FORGES==='undefined')return null;
  return D_FORGES.find(f=>f.floor===currentFloor&&Math.hypot(px-f.x,pz-f.z)<TOUCH)||null;}
// S2552 — Workstations A, session 1 (Michael's C on #1883, `docs/design/workstations.md`): the forge by grade. A village's smith and
// a fort armoury's smelter work to Steel (4); the smith of a town, a port, a garrison or a city to Obsidian (7); Draconic, tier 9 and
// Cosmic (8–10) and their tempers only at a city keep's great forge (`greatForgeHere`, S2553). Smelting, making, a tool and a temper,
// yours or the smith's, all refuse a metal above the grade, and the page greys those rows and names the forge that works them.
const FORGE_GRADES={smith:{max:4,word:'a village forge',head:'A village forge'},town:{max:7,word:'a town’s forge',head:'A town’s forge'},great:{max:10,word:'the great forge in a city’s keep',head:'The great forge'}};
const FORGE_TOWN_KINDS=['town','port','garrison','city'];
// S2553 — Workstations A, session 2: the great forge is a city keep's (the `castle` lot of a city; until the look builder draws its
// corner, the keep's hall is the forge). It asks the city's favour of +2 or better and no unpaid bounty there, 25 gold a use, and its
// forge-master tempers for gold as a smith does. In a Prior's town (Aurenne's, with a church) he will not work gate salvage: tier 9,
// the sigil stone's metal, is smelted in the Gatelands or the Mark. The steward's *The great forge.* opens it (lordTopics, 87).
const GREAT_FORGE={fee:25,favor:2,reach:2.5};
// S2562 — the forge reached at its corner (owed since S2557): where the keep's hall draws the great forge (`house._greatForge`, the
// spot before the hearth between the two anvils, in the room's metres), it works within GREAT_FORGE.reach of that spot, E on it opens
// the page, and the rest of the hall is the lord's. A keep with no corner drawn is at its forge anywhere in the hall, as before.
function greatForgeSpot(){const h=typeof currentHouse!=='undefined'?currentHouse:null;const S=h&&h._greatForge;return S&&isFinite(S.x)&&isFinite(S.z)?S:null;}
function greatForgeNear(){if(!greatForgeKeep())return false;const S=greatForgeSpot();return !!S&&Math.abs(jumpY)<1.2&&Math.hypot(px-S.x,pz-S.z)<=GREAT_FORGE.reach;}
function greatForgeAtHand(){return greatForgeKeep()&&(!greatForgeSpot()||greatForgeNear());}
function greatForgeKeep(){return typeof isInterior==='function'&&isInterior()&&typeof currentHouse!=='undefined'&&!!currentHouse&&currentHouse.type==='castle'&&currentHouse.siteKind==='city';}
// null when the forge is open to you, else why not
function greatForgeLeave(){const id=currentHouse&&currentHouse.siteId;if(!id)return null;
  if(typeof bountyAt==='function'&&bountyAt(id)>0)return 'The great forge is shut to you while the city holds a bounty on you.';
  const f=typeof favor==='function'?favor(id):0;if(f<GREAT_FORGE.favor)return `The great forge is the lord’s, open to the city’s friends: its favour of ${GREAT_FORGE.favor} or better (yours is ${f}).`;
  return null;}
function greatForgeHere(){return greatForgeAtHand()&&!greatForgeLeave();}
// the Prior's law at the great forge: null, or the refusal of a salvage metal
function forgeSalvageBar(tier){if(!ingotSalvage(tier)||!greatForgeHere())return null;const t=typeof counterSite==='function'?counterSite():null;
  return t&&typeof priorsTown==='function'&&priorsTown(t)?'The forge-master will not work gate salvage: the Prior’s law calls it sacrilege.':null;}
function forgeKept(){return smithForge()||greatForgeHere();}
// the refusal when no forge is open here: in a city's keep, why its forge is shut
function forgeNone(){return greatForgeKeep()&&(greatForgeLeave()||(!greatForgeAtHand()?GREAT_FORGE_WHERE:null))||'You need a forge.';}
const GREAT_FORGE_WHERE='The great forge stands in the corner of the hall, by the door.';
function forgeGrade(){if(greatForgeHere())return 'great';
  if(smithForge()&&FORGE_TOWN_KINDS.includes(currentHouse.siteKind))return 'town';return 'smith';}
function forgeMax(){return FORGE_GRADES[forgeGrade()].max;}
// null when this forge works the metal, else the line that says where to take it
function forgeAbove(tier){if(!(tier>forgeMax()))return null;const need=tier<=FORGE_GRADES.town.max?'town':'great';
  return `This forge works to ${MATERIALS[forgeMax()-1].name.toLowerCase()}. ${MATERIALS[tier-1].name} wants ${FORGE_GRADES[need].word}.`;}
function forgeFeeN(){return greatForgeHere()?GREAT_FORGE.fee:smithForge()?FORGE_FEE:0;}
function forgeFee(){const n=forgeFeeN();if(!n)return null;if(gold<n)return `The ${greatForgeHere()?'forge-master':'smith'} asks ${n} gold for the forge.`;gold-=n;return null;}
function oreCount(k){return bagCount(b=>b.ore===k);}
function ingotCount(t){return bagCount(b=>b.ingot===t);}
let _forgeN=0;
// smelt one ingot. Returns {made, item, why}
function forgeSmelt(tier){
  if(!forgeHere())return {made:false,why:forgeNone()};
  const D=INGOT_DEF.find(d=>d.tier===tier);if(!D)return {made:false,why:''};
  {const a=forgeAbove(tier)||forgeSalvageBar(tier);if(a)return {made:false,why:a};} /* S2552, S2553 */
  if(ingotRare(D)){const gate=SKILL_GATE[tier]||0;if(skillLv('smithing')<gate)return {made:false,why:`${MATERIALS[tier-1].name} asks Smithing ${gate} (you have ${skillLv('smithing')}).`};
    if(rareCount(D)<1)return {made:false,why:RARE_DEF[D.rare].why};
    if(D.ingot&&ingotCount(D.ingot)<1)return {made:false,why:`It wants ${MATERIALS[D.ingot-1].name.toLowerCase()==='adamant'?'an':'a'} ${MATERIALS[D.ingot-1].name.toLowerCase()} ingot to take it.`};}
  const two=ingotRare(D)?null:smelterTwo(D);
  if(!two)for(const [k,n] of D.ore)if(oreCount(k)<n)return {made:false,why:`You need ${n} ${ORE_DEF[k].name.toLowerCase()}.`};
  if(D.charcoal&&bagCount(b=>b.name===SURV_ITEMS.charcoal.name)<D.charcoal)return {made:false,why:'Steel needs a charcoal.'};
  const f=forgeFee();if(f)return {made:false,why:f};
  if(two)two.forEach(([k,n])=>bagTake(b=>b.ore===k,n));else for(const [k,n] of D.ore)bagTake(b=>b.ore===k,n);if(D.charcoal)bagTake(b=>b.name===SURV_ITEMS.charcoal.name,D.charcoal);
  if(ingotRare(D))bagTake(RARE_DEF[D.rare].has,1);if(D.ingot)bagTake(b=>b.ingot===D.ingot,1);
  const it=ingotItem(tier,two?2:(D.yield||1));bagAdd(it);skillUse('smithing',2,'f'+(_forgeN++));
  return {made:true,item:it};}
// Smelter: 3 ore of the recipe make 2 ingots when you have them (bronze: 3 of copper and tin, one of each at least, the more
// plentiful taken twice); the charcoal is one a smelt either way. Returns the ore to take, or null for the plain 2 → 1
function smelterTwo(D){if(!perk('smithing',25))return null;
  if(D.ore.length===1){const [k]=D.ore[0];return oreCount(k)>=3?[[k,3]]:null;}
  const [[a],[b]]=D.ore,na=oreCount(a),nb=oreCount(b);if(na<1||nb<1||na+nb<3)return null;return na>=nb?[[a,2],[b,1]]:[[a,1],[b,2]];}
// a made piece's quality: Masterwork once a metal at 100, else Fine at 50, else plain
function forgeQuality(tier){const M=worldState.masterworks||[];if(perk('smithing',100)&&!M.includes(tier))return 'master';return perk('smithing',50)?'fine':null;}
const FORGE_QUALITY={fine:{mult:1.1,word:'Fine'},master:{mult:1.2,word:'Masterwork'}};
function forgeQualityApply(it,q){const Q=FORGE_QUALITY[q];if(!Q)return it;it.quality=q;it.name=`${Q.word} ${it.name}`;
  if(it.atk)it.atk=it.atk.map(v=>Math.round(v*Q.mult));if(it.def)it.def=Math.max(1,Math.round(it.def*Q.mult));return it;}
// make a piece of one type in one metal. Returns {made, item, why}
function forgeMake(type,tier){
  if(!forgeHere())return {made:false,why:forgeNone()};
  const F=FORGE_TYPES.find(f=>f.T.type===type);if(!F||!INGOT_DEF.some(d=>d.tier===tier))return {made:false,why:''};
  {const a=forgeAbove(tier)||forgeSalvageBar(tier);if(a)return {made:false,why:a};} /* S2552, S2553 */
  const gate=SKILL_GATE[tier]||0;if(skillLv('smithing')<gate)return {made:false,why:`${MATERIALS[tier-1].name} asks Smithing ${gate} (you have ${skillLv('smithing')}).`};
  const n=forgeIngots(F.T);if(ingotCount(tier)<n)return {made:false,why:`You need ${n} ${MATERIALS[tier-1].name.toLowerCase()} ingot${n>1?'s':''}.`};
  const pl=forgePlanks(F.T);if(plankCount()<pl)return {made:false,why:'It needs a plank for the grip.'};
  const lt=forgeLeather(F.T);if(leatherCount()<lt)return {made:false,why:`You need ${lt} leather.`}; /* S2132 */
  const it=makeItem(tier,F.T,null,F.arm);it.made=true;it.sellMult=MADE_SELL;const q=forgeQuality(tier);forgeQualityApply(it,q);if(ingotSalvage(tier))it.salvage=true; /* S2492 */
  if(!canCarry(it))return {made:false,why:'Too heavy to carry!'};
  const f=forgeFee();if(f)return {made:false,why:f};
  bagTake(b=>b.ingot===tier,n);if(pl)bagTake(b=>b.plank,pl);if(lt)bagTake(b=>!!b.leather,lt);bagAdd(it);skillUse('smithing',10+5*tier,'f'+(_forgeN++));
  if(q==='master')(worldState.masterworks||(worldState.masterworks=[])).push(tier);
  if(typeof advanceClock==='function')advanceClock(F.light?LIGHT_MIN:FORGE_MIN);
  return {made:true,item:BAG[BAG.length-1]};}
// a piece's tempers: +8% each on the attack or defence it was made with, three to a piece
function temperMax(){return perk('smithing',75)?4:3;}
function temperable(it){return !!(it&&it.type==='equip'&&it.tier>=2&&it.tier<=10&&(it.atk||it.def)&&!it.cloak&&(it.tempers||0)<temperMax());}
function temperApply(it){if(it.atk&&!it.baseAtk)it.baseAtk=it.atk.slice();if(it.def&&it.baseDef==null)it.baseDef=it.def;
  it.tempers=(it.tempers||0)+1;const k=1+TEMPER_STEP*it.tempers;
  if(it.baseAtk)it.atk=it.baseAtk.map(v=>Math.round(v*k));if(it.baseDef!=null)it.def=Math.max(1,Math.round(it.baseDef*k));return it;}
// temper a piece (a bag item or one worn): with 3 of its own ore, or paid to the smith (bySmith). Returns {done, why}
function forgeTemper(it,bySmith){
  if(!forgeHere())return {done:false,why:forgeNone()};
  if(!temperable(it))return {done:false,why:it&&(it.tempers||0)>=temperMax()?'It will take no more tempering.':'That cannot be tempered.'};
  if(bySmith&&!forgeKept())return {done:false,why:'No smith keeps this forge.'};
  {const a=forgeAbove(it.tier)||forgeSalvageBar(it.tier);if(a)return {done:false,why:a};} /* S2552 — the smith tempers only what his forge could make, and so do you */
  if(bySmith){const c=20*it.tier;if(gold<c)return {done:false,why:`The ${greatForgeHere()?'forge-master':'smith'} asks ${c} gold.`};gold-=c;temperApply(it);return {done:true};}
  const T=temperNeed(it);if(!T)return {done:false,why:`There is no ore for ${MATERIALS[it.tier-1].name.toLowerCase()}: the smith can temper it.`};
  const gate=SKILL_GATE[it.tier]||0;if(skillLv('smithing')<gate)return {done:false,why:`${MATERIALS[it.tier-1].name} asks Smithing ${gate}.`};
  if(bagCount(T.has)<T.n)return {done:false,why:`You need ${T.n} ${T.need}.`};
  const f=forgeFee();if(f)return {done:false,why:f};
  bagTake(T.has,T.n);temperApply(it);return {done:true};}
// ── the forge's page (the fire's layout): smelt, make and temper on the left, the recipe and its gate on the right ──
let forgeOpen=false,forgeSel={k:'s',tier:2},forgeTier=null,forgeSaid='';
function forgePieces(){const out=[];for(const s in EQ){const it=EQ[s];if(temperable(it)&&!out.includes(it))out.push(it);}BAG.forEach(b=>{if(temperable(b))out.push(b);});return out;}
function forgeMetals(){return INGOT_DEF.map(d=>d.tier);}
function forgeCanSmelt(t){const D=INGOT_DEF.find(d=>d.tier===t);return t<=forgeMax()&&!forgeSalvageBar(t)&&D.ore.every(([k,n])=>oreCount(k)>=n)&&(!D.charcoal||bagCount(b=>b.name===SURV_ITEMS.charcoal.name)>=D.charcoal)&&
  (!ingotRare(D)||rareCount(D)>=1&&skillLv('smithing')>=(SKILL_GATE[t]||0))&&(!D.ingot||ingotCount(D.ingot)>=1);}
// S2494 — a steel or mithril pick or hatchet: 2 ingots of the metal and a plank for the haft, Smithing at the metal's gate, 30
// minutes, a Smithing use as a piece's. Made, so it sells back at a fifth. Returns {made, item, why}
function toolItem(kind,metal){const B=kind==='pick'?PICK_ITEM:HATCHET_ITEM,M=MATERIALS[metal-1];
  return {...B,name:`${M.name} ${B.name}`,toolMetal:metal,buyPrice:Math.round(B.buyPrice*(TOOL_PRICE[metal]||1))};}
function forgeTool(kind,metal){
  if(!forgeHere())return {made:false,why:forgeNone()};
  if(!TOOL_METALS.includes(metal)||(kind!=='pick'&&kind!=='hatchet'))return {made:false,why:''};
  {const a=forgeAbove(metal);if(a)return {made:false,why:a};} /* S2552 */
  const gate=SKILL_GATE[metal]||0;if(skillLv('smithing')<gate)return {made:false,why:`${MATERIALS[metal-1].name} asks Smithing ${gate} (you have ${skillLv('smithing')}).`};
  if(ingotCount(metal)<2)return {made:false,why:`You need 2 ${MATERIALS[metal-1].name.toLowerCase()} ingots.`};
  if(plankCount()<1)return {made:false,why:'It needs a plank for the haft.'};
  const it=toolItem(kind,metal);it.made=true;it.sellMult=MADE_SELL;if(!canCarry(it))return {made:false,why:'Too heavy to carry!'};
  const f=forgeFee();if(f)return {made:false,why:f};
  bagTake(b=>b.ingot===metal,2);bagTake(b=>b.plank,1);bagAdd(it);skillUse('smithing',10+5*metal,'f'+(_forgeN++));
  if(typeof advanceClock==='function')advanceClock(FORGE_MIN);
  return {made:true,item:BAG[BAG.length-1]};}
const FORGE_TOOLS=[['pick',4],['pick',5],['hatchet',4],['hatchet',5]];
function openForgePage(){
  if(!forgeHere()){showMsg(forgeNone(),'#cc8844');return;} /* S2553 — in a city's keep, why its forge is shut */
  if(typeof hubOpen!=='undefined'&&hubOpen&&typeof closeHub==='function')closeHub();
  if(typeof shopOpen!=='undefined'&&shopOpen&&typeof closeShop==='function')closeShop();
  if(typeof _releasePointerLockForMenu==='function')_releasePointerLockForMenu();
  let ov=document.getElementById('forgeui');
  if(!ov){ov=document.createElement('div');ov.id='forgeui';
    ov.style.cssText='position:fixed;inset:0;z-index:8500;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.35)';
    ov.innerHTML='<div style="width:600px;max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;padding:18px 24px 16px;background:#e9dcc2;color:#3a2c18;border:6px double #8a7040;border-radius:6px;font-family:Georgia,serif;box-shadow:0 10px 40px #000a">'+
      '<div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid #a89060;padding-bottom:6px"><span style="font-size:22px;color:#7a1f10;letter-spacing:.06em;font-variant:small-caps">The Forge</span><span id="fg-skill" style="font-style:italic;font-size:13px;color:#8a7050"></span></div>'+
      '<div style="display:flex;gap:16px;flex-wrap:wrap;margin-top:10px"><div id="fg-list" style="flex:1 1 180px;min-width:0;font-size:14px;line-height:1.6;max-height:52vh;overflow:auto"></div><div id="fg-right" style="flex:1.3 1 220px;min-width:0;font-size:14px;line-height:1.6"></div></div>'+
      '<div id="fg-said" style="min-height:20px;margin-top:8px;font-style:italic;color:#7a1f10;font-size:14px"></div>'+
      '<div style="display:flex;align-items:center;gap:12px;margin-top:8px;border-top:1px solid #a89060;padding-top:8px"><button type="button" id="fg-go" style="background:none;border:1px solid #7a1f10;border-radius:3px;font:18px Georgia,serif;color:#7a1f10;font-variant:small-caps;cursor:pointer;padding:2px 14px">Work</button>'+
      '<span style="flex:1"></span><span style="font-size:12px;font-style:italic;color:#8a7050"><button type="button" id="fg-no" style="background:none;border:1px solid #a89060;border-radius:3px;font:13px Georgia,serif;color:#3a2c18;cursor:pointer;padding:2px 7px">Esc</button> as you were · Enter works</span></div></div>';
    document.body.appendChild(ov);
    ov.querySelector('#fg-go').onclick=()=>forgeGo(false);ov.querySelector('#fg-no').onclick=()=>closeForgePage();}
  forgeSaid='';if(forgeSel.k==='t'&&!forgePieces().includes(forgeSel.it))forgeSel={k:'s',tier:2};
  ov.style.display='flex';forgeOpen=true;forgeDraw();
}
function closeForgePage(){const ov=document.getElementById('forgeui');if(ov)ov.style.display='none';forgeOpen=false;if(typeof refocusView==='function')refocusView();}
function forgeDraw(){const ov=document.getElementById('forgeui');if(!ov)return;
  ov.querySelector('#fg-skill').textContent=`${FORGE_GRADES[forgeGrade()].head}, to ${MATERIALS[forgeMax()-1].name.toLowerCase()} · Smithing ${skillLv('smithing')} · ${forgeFeeN()?`${forgeFeeN()} gold a use · `:''}${gold} gold`;
  const row=(on,ok,key,label)=>`<div data-k="${key}" style="cursor:pointer;padding:0 6px;border-radius:2px;${on?'background:rgba(122,31,16,.12);color:#7a1f10':''}${!ok&&!on?';color:#a09070':''}">${on?'◆':'◇'} ${label}</div>`;
  const head=t=>`<div style="font-variant:small-caps;color:#8a7050;margin-top:4px">${t}</div>`;const S=forgeSel,P=forgePieces();
  let h=head('Smelt')+INGOT_DEF.map(d=>row(S.k==='s'&&S.tier===d.tier,forgeCanSmelt(d.tier),'s'+d.tier,`${MATERIALS[d.tier-1].name} Ingot`)).join('');
  const mk=(f,i)=>row(S.k==='m'&&S.type===f.T.type,forgeMetals().some(t=>t<=forgeMax()&&ingotCount(t)>=forgeIngots(f.T))&&plankCount()>=forgePlanks(f.T)&&leatherCount()>=forgeLeather(f.T),'m'+i,f.T.type.replace(/([a-z])([A-Z])/g,'$1 $2'));h+=head('Make')+FORGE_TYPES.map((f,i)=>f.light?'':mk(f,i)).join('')+head('Make, light')+FORGE_TYPES.map((f,i)=>f.light?mk(f,i):'').join(''); /* S2132 — the light line's own row */
  h+=head('Tools')+FORGE_TOOLS.map(([k,m],i)=>row(S.k==='o'&&S.i===i,m<=forgeMax()&&ingotCount(m)>=2&&plankCount()>=1&&skillLv('smithing')>=(SKILL_GATE[m]||0),'o'+i,toolItem(k,m).name)).join(''); /* S2494 */
  if(P.length)h+=head('Temper')+P.map((it,i)=>row(S.k==='t'&&S.it===it,it.tier<=forgeMax(),'t'+i,`${it.name}${it.tempers?` (${it.tempers})`:''}`)).join('');
  const CP=typeof crystalPieces==='function'?crystalPieces():[];if(CP.length)h+=head('Set a crystal')+CP.map((it,i)=>row(S.k==='c'&&S.it===it,bagCount(b=>b.gateCrystal===it.school)>0,'c'+i,it.name)).join(''); /* S2372 — a gate's crystal makes a bought implement found (68-dungeon-misc.js) */
  if(typeof hobnailHere==='function'&&hobnailHere())h+=head('Boots')+row(S.k==='n',!!EQ.feet,'n0',bootsNailed()?'Draw the nails':'Hobnails'); /* S2477 */
  ov.querySelector('#fg-list').innerHTML=h;
  ov.querySelectorAll('#fg-list [data-k]').forEach(d=>d.onclick=()=>{const k=d.dataset.k,n=+k.slice(1);
    forgeSel=k[0]==='o'?{k:'o',i:n}:k[0]==='n'?{k:'n'}:k[0]==='s'?{k:'s',tier:n}:k[0]==='m'?{k:'m',type:FORGE_TYPES[n].T.type}:k[0]==='c'?{k:'c',it:CP[n]}:{k:'t',it:P[n]};forgeSaid='';forgeDraw();});
  const pad=s=>`<div style="padding-left:12px">${s}</div>`,note=s=>`<div style="padding-left:12px;color:#8a7050;font-style:italic">${s}</div>`;let t='';
  if(S.k==='s'){const D=INGOT_DEF.find(d=>d.tier===S.tier),M=MATERIALS[S.tier-1];
    t=`<div style="font-variant:small-caps;color:#7a1f10">${M.name} Ingot</div>`+D.ore.map(([k,n])=>pad(`${n} ${ORE_DEF[k].name} <i style="font-size:12px;color:#8a7050">(you have ${oreCount(k)})</i>`)).join('')+
      (D.charcoal?pad(`1 Charcoal <i style="font-size:12px;color:#8a7050">(you have ${bagCount(b=>b.name===SURV_ITEMS.charcoal.name)})</i>`):'')+
      (ingotRare(D)?pad(`1 ${RARE_DEF[D.rare].name} <i style="font-size:12px;color:#8a7050">(you have ${rareCount(D)})</i>`):'')+(D.ingot?pad(`1 ${MATERIALS[D.ingot-1].name} Ingot <i style="font-size:12px;color:#8a7050">(you have ${ingotCount(D.ingot)})</i>`):'')+(ingotSalvage(S.tier)?note('gate salvage, and so is all made of it'):'')+
      (D.yield>1?note(`makes ${D.yield}`):'')+(forgeAbove(S.tier)||forgeSalvageBar(S.tier)?note(forgeAbove(S.tier)||forgeSalvageBar(S.tier)):'')+(ingotRare(D)&&(SKILL_GATE[S.tier]||0)>skillLv('smithing')?note(`asks Smithing ${SKILL_GATE[S.tier]}`):'')+note(`you hold ${ingotCount(S.tier)}`);}
  else if(S.k==='o'){const [k,m]=FORGE_TOOLS[S.i],it=toolItem(k,m),g=SKILL_GATE[m]||0; /* S2494 */
    t=`<div style="font-variant:small-caps;color:#7a1f10">${it.name}</div>`+pad(`2 ${MATERIALS[m-1].name} Ingots <i style="font-size:12px;color:#8a7050">(you have ${ingotCount(m)})</i>`)+
      pad(`1 plank <i style="font-size:12px;color:#8a7050">(you have ${plankCount()})</i>, ${FORGE_MIN} minutes`)+pad(`a strike every ${TOOL_STRIKE[m]} s, not ${TOOL_STRIKE[3]}`)+
      (k==='pick'?note('steel cuts the wastes’ rock, which turns iron'):'')+(forgeAbove(m)?note(forgeAbove(m)):'')+(g>skillLv('smithing')?note(`asks Smithing ${g}`):'');}
  else if(S.k==='m'){const F=FORGE_TYPES.find(f=>f.T.type===S.type),n=forgeIngots(F.T);
    if(forgeTier==null||!forgeMetals().includes(forgeTier))forgeTier=forgeMetals().find(m=>m<=forgeMax()&&ingotCount(m)>=n)||2;
    t=`<div style="font-variant:small-caps;color:#7a1f10">${MATERIALS[forgeTier-1].name} ${S.type.replace(/([a-z])([A-Z])/g,'$1 $2')}</div>`+pad(`${n} ingot${n>1?'s':''}${forgePlanks(F.T)?` and a plank <i style="font-size:12px;color:#8a7050">(you have ${plankCount()})</i>`:''}${forgeLeather(F.T)?` and ${forgeLeather(F.T)} leather <i style="font-size:12px;color:#8a7050">(you have ${leatherCount()})</i>`:''}, ${F.light?LIGHT_MIN:FORGE_MIN} minutes`)+
      '<div style="padding-left:12px;display:flex;flex-wrap:wrap;gap:4px;margin:4px 0">'+forgeMetals().map(m=>{const g=SKILL_GATE[m]||0,ok=m<=forgeMax()&&ingotCount(m)>=n&&skillLv('smithing')>=g;
        return `<button type="button" data-m="${m}" style="background:${m===forgeTier?'rgba(122,31,16,.12)':'none'};border:1px solid ${m===forgeTier?'#7a1f10':'#a89060'};border-radius:3px;font:13px Georgia,serif;color:${ok?'#3a2c18':'#a09070'};cursor:pointer;padding:1px 6px">${MATERIALS[m-1].name} ${ingotCount(m)}${g?` · ${g}`:''}</button>`;}).join('')+'</div>'+
      (forgeAbove(forgeTier)?note(forgeAbove(forgeTier)):'')+((SKILL_GATE[forgeTier]||0)>skillLv('smithing')?note(`asks Smithing ${SKILL_GATE[forgeTier]}`):'')+note('made, never enchanted; sold back at a fifth');}
  else if(S.k==='t'){const it=S.it,T=temperNeed(it);
    t=`<div style="font-variant:small-caps;color:#7a1f10">${it.name}</div>`+pad(it.atk?`Attack ${it.atk[0]}–${it.atk[1]}`:`Defence ${it.def}`)+pad(`Tempered ${it.tempers||0} of ${temperMax()}, +${Math.round(TEMPER_STEP*100)}% each`)+
      (T?pad(`${T.n} ${T.names} <i style="font-size:12px;color:#8a7050">(you have ${bagCount(T.has)})</i>`):note('no ore of its metal'))+(forgeAbove(it.tier)?note(forgeAbove(it.tier)):'')+
      (forgeKept()&&!forgeAbove(it.tier)&&!forgeSalvageBar(it.tier)?`<div style="padding-left:12px;margin-top:4px"><button type="button" id="fg-smith" style="background:none;border:1px solid #a89060;border-radius:3px;font:13px Georgia,serif;color:#3a2c18;cursor:pointer;padding:1px 8px">The ${greatForgeHere()?'forge-master':'smith'} tempers it · ${20*it.tier} gold</button></div>`:'');}
  else if(S.k==='c'){const it=S.it,sn=schoolName(it.school);
    t=`<div style="font-variant:small-caps;color:#7a1f10">${it.name}</div>`+pad(`1 gate crystal of ${sn} <i style="font-size:12px;color:#8a7050">(you have ${bagCount(b=>b.gateCrystal===it.school)})</i>`)+
      (skillLv('smithing')<CRYSTAL_SET.smithing?note(`asks Smithing ${CRYSTAL_SET.smithing}`):'')+note(`found: ${sn}’s words ${Math.round(IMPLEMENT.foundCut*100)}% cheaper, not ${Math.round(IMPLEMENT.cut*100)}%`);}
  else if(S.k==='n'){const b=EQ.feet,on=bootsNailed(); /* S2477 — hobnails */
    t=`<div style="font-variant:small-caps;color:#7a1f10">${on?'Draw the nails':'Hobnails'}</div>`+pad(b?b.name:'No boots on')+pad(on?`${HOBNAIL.draw} gold`:`${HOBNAIL.price} gold, an hour`)+
      note(on?'the quiet back, and the ice as it was':`ice grips, and deep snow is only snow; indoors and in gates a foe hears you walk at ${HOBNAIL.walk} m, not 3, and sneak at ${HOBNAIL.sneak}, not 1`);}
  const R=ov.querySelector('#fg-right');R.innerHTML=t;
  R.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{forgeTier=+b.dataset.m;forgeSaid='';forgeDraw();});
  const sm=R.querySelector('#fg-smith');if(sm)sm.onclick=()=>forgeGo(true);
  ov.querySelector('#fg-said').textContent=forgeSaid;}
function forgeGo(bySmith){const S=forgeSel;let r;
  if(S.k==='s'){r=forgeSmelt(S.tier);forgeSaid=r.made?`${r.item.name}.`:r.why||'';}
  else if(S.k==='m'){r=forgeMake(S.type,forgeTier||2);forgeSaid=r.made?`${r.item.name}.`:r.why||'';}
  else if(S.k==='c'){r=forgeSetCrystal(S.it);forgeSaid=r.done?`${S.it.name}: the crystal is set.`:r.why||'';if(r.done)forgeSel={k:'s',tier:2};}
  else if(S.k==='o'){const [k,m]=FORGE_TOOLS[S.i];r=forgeTool(k,m);forgeSaid=r.made?`${r.item.name}.`:r.why||'';} /* S2494 */
  else if(S.k==='n'){r=hobnailGo();forgeSaid=r.done?(r.nailed?'Your boots are nailed.':'The nails are drawn.'):r.why||'';} /* S2477 */
  else if(S.k==='t'){r=forgeTemper(S.it,bySmith);forgeSaid=r.done?`${S.it.name}, tempered ${S.it.tempers} of ${temperMax()}.`:r.why||'';if(r.done&&typeof updateHUD==='function')updateHUD();}
  if(r&&(r.made||r.done)&&typeof uiTone==='function')uiTone(660,880,.08,.08,'triangle');
  if(typeof renderHubInv==='function')renderHubInv();
  if(!forgeHere()){closeForgePage();return;}forgeDraw();}
window.addEventListener('keydown',e=>{if(!forgeOpen)return;const c=e.code;let hit=true;
  if(c==='Escape')closeForgePage();else if(c==='Enter'){if(!e.repeat)forgeGo(false);}else hit=false;
  if(hit){e.preventDefault();e.stopPropagation();}},true);
// ── S1517 — Survival B, session 6: the bench (`docs/design/survival-build.md`) ──
// A bench is a joiner's kit in the bag (25 gold, weight 4, never used up; at the smith's and the goods shop, beside the pick).
// The cabin's bench comes with the ship's patch and splice. At it a log makes 2 planks and a pine log 1 spar (Joinery 2 each).
// A bow is 2 planks and an ingot for its fittings and takes the ingot's metal, gated by Joinery at the metal's SKILL_GATE; a
// wooden shield (the Wooden Buckler) is 3 planks. Both take the forge's 30 minutes, are never enchanted, carry `made` and sell
// back at a fifth (Joinery 15 each). S1549 — Bowyer (Joinery 75, Michael's A on #851): the longbow and the war bow, 3 planks and
// an ingot each, made only here and only with the perk (any hand draws one); BOW_KINDS (10-player.js) holds how each plays. Fletching
// is everyone's: a log, 10 feathers and an iron ingot make 10 Iron Arrows, 15 with Fletcher (Woodcutting 50; Woodcutting 2).
// Feathers are 1 gold for ten at the goods shop, beside its arrows.
// S1541 — an arrow of each metal (Michael's A on #829): any ingot fletches its own, the iron arrow's 3–6 scaled along the weapons'
// curve (`TIER_BASE_ATK`, iron's 13): Bronze 2–5, Steel 4–8, Mithril 5–10, Adamant 6–13, Obsidian 8–17. Fletched only, never sold.
const JOINER_NAME="Joiner's Kit",BENCH_PIECE=15,FLETCH_N=10,FLETCH_FEATHERS=10;
function arrowOf(t,qty){if(t===3)return {...ARROW_IRON,qty};const M=MATERIALS[t-1],B=TIER_BASE_ATK[t]/TIER_BASE_ATK[3];
  return {...ARROW_IRON,name:`${M.name} Arrow`,qty,arrowDmg:ARROW_IRON.arrowDmg.map(v=>Math.round(v*B)),buyPrice:Math.round(ARROW_IRON.buyPrice*B),tier:t,material:M.name,matCol:M.blade};}
// S2777 — an arrow (or a bolt) by its head (ARROW_HEADS, 62-actions.js; ranged by job A, Michael's B on #2153): hunting has no metal and
// the iron arrow's 3–6 and price; a broadhead (slash) and a bodkin take the metal's arrow, a bodkin from Steel up; a fire or an ice
// arrow is the metal's arrow with the head's rider and the bow's own damage type. Made at the bench and the fire in their own session.
function arrowHeadOf(head,t,qty,bolt){const H=ARROW_HEADS[head];if(!H)return null;t=t||3;
  if(head==='bodkin'&&t<4)return null;
  const base=head==='hunting'?{...ARROW_IRON,qty}:arrowOf(t,qty),M=head==='hunting'?null:MATERIALS[t-1],N=bolt?'Bolt':'Arrow';
  const it={...base,arrowHead:head,ammoType:bolt?'bolt':'arrow'};delete it.wType;
  if(head==='hunting'){it.name=`Hunting ${N}`;it.tier=1;delete it.material;it.matCol=0x8a7a62;}
  else if(head==='broadhead'){it.name=`${M.name} Broadhead${bolt?' Bolt':''}`;it.wType='slash';}
  else if(head==='bodkin')it.name=`${M.name} Bodkin${bolt?' Bolt':''}`;
  else it.name=`${M.name} ${H.name} ${N}`;
  return it;}
// S2778 — a fire arrow from any arrow (or bolt): its metal and roll kept, the head now fire's, the bow's own damage type
function fireArrowOf(base,qty){const N=base.ammoType==='bolt'?'Bolt':'Arrow';const it={...base,qty,arrowHead:'fire'};delete it.wType;
  it.name=it.material?`${it.material} Fire ${N}`:`Fire ${N}`;return it;}
// the stack the fire makes fire arrows from: the quiver's, if it holds 5 that are not fire already, else the bag's first such
function fireArrowSource(){const ok=b=>b&&b.type==='ammo'&&b.arrowHead!=='fire'&&(b.qty||0)>=FIRE_ARROW_N;
  if(ok(EQ.ammo))return EQ.ammo;return BAG.find(ok)||null;}
const FIRE_ARROW_N=5;
// the metal the bench fletches when none is chosen: iron if you hold it, else the first you hold
function fletchMetal(t){return t&&benchMetals().includes(t)?t:ingotCount(3)>=1?3:benchMetals().find(m=>ingotCount(m)>=1)||3;}
const JOINER_ITEM={name:JOINER_NAME,ico:'🧰',type:'misc',weight:4,buyPrice:25,sellMult:.4,tool:'joiner'};
const BENCH_ITEMS={
  plank:{name:'Plank',ico:'🪵',type:'misc',weight:2,buyPrice:3,sellMult:.3,plank:true},
  spar:{name:'Spar',ico:'🪵',type:'misc',weight:3,buyPrice:7,sellMult:.3,spar:true},
  feathers:{name:'Feathers',ico:'🪶',type:'misc',weight:.01,qty:FLETCH_FEATHERS,bundle:FLETCH_FEATHERS,buyPrice:1,sellMult:.4,feather:true},
  heartlog:{name:'Heartwood Log',ico:'🪵',type:'misc',weight:3,buyPrice:20,sellMult:.3,heartwood:'log'}, /* S1561 — Heartwood (#860 A) */
  heartspar:{name:'Heartwood Spar',ico:'🪵',type:'misc',weight:3,buyPrice:30,sellMult:.3,heartwood:'spar'},
  skylog:{name:'Skywood Log',ico:'🪵',type:'misc',weight:3,buyPrice:120,sellMult:.3,skywood:'log'}, /* S2496 — skywood (rare materials B) */
  skyplank:{name:'Skywood Plank',ico:'🪵',type:'misc',weight:1.5,buyPrice:60,sellMult:.3,skywood:'plank'}};
function benchItem(k,qty){return {...BENCH_ITEMS[k],qty:qty||1};}
function hasJoinerKit(){return BAG.some(b=>b&&b.tool==='joiner');}
function benchHere(){return hasJoinerKit()||cabinBench()||homeFitHere('bench');} /* S2137 — your house's workbench */
function joinerKitFor(h){return h&&(h.type==='weapon'||h.type==='misc')?[{...JOINER_ITEM}]:[];}
function feathersFor(h){return h&&h.type==='misc'?[{...BENCH_ITEMS.feathers}]:[];}
// S2779 — the Mark's ice arrows (ranged by job A, #2153 B): a dozen Iron Ice Arrows at every goods shop on the Mark and nowhere else; the
// Mark's make, so ×0.85 there and ×1.2 sold abroad (itemHome, 60-shop.js)
function iceArrowsFor(h){return h&&h.type==='misc'&&houseIsle(h)==='mark'?[arrowHeadOf('ice',3,12)]:[];}
function plankCount(){return bagCount(b=>b.plank);}
// the bow's metals: those an ingot is smelted of. S2496 — Draconic and above too: their bows take skywood planks for planks
function benchMetals(){return INGOT_DEF.map(d=>d.tier);}
function skyPlankCount(){return bagCount(b=>b.skywood==='plank');}
function bowSky(t){return t>=8;}
// the planks a bow of this metal is made of, and how many you hold
function bowWood(t){return bowSky(t)?skyPlankCount():plankCount();}
function bowCan(id){const K=BOW_KINDS[id];return benchMetals().some(t=>ingotCount(t)>=1&&bowWood(t)>=K.planks);}
const BENCH_RECIPES=[
  {id:'plank',name:'Planks',need:'1 Log',has:()=>bagCount(b=>b.log==='log')>=1},
  {id:'spar',name:'Spar',need:'1 Pine Log',has:()=>bagCount(b=>b.log==='pine')>=1},
  {id:'heartspar',name:'Heartwood Spar',need:'1 Heartwood Log',heart:true,has:()=>bagCount(b=>b.heartwood==='log')>=1}, /* S1561 */
  {id:'skyplank',name:'Skywood Planks',need:'1 Skywood Log',sky:true,has:()=>bagCount(b=>b.skywood==='log')>=1}, /* S2496 */
  {id:'bow',name:'Bow',need:'2 planks and an ingot',has:()=>bowCan('bow')},
  {id:'longbow',name:'Longbow',need:'3 planks and an ingot',bowyer:true,has:()=>perk('joinery',75)&&bowCan('longbow')},
  {id:'warbow',name:'War Bow',need:'3 planks and an ingot',bowyer:true,has:()=>perk('joinery',75)&&bowCan('warbow')},
  {id:'shield',name:'Wooden Buckler',need:'3 planks',has:()=>plankCount()>=3},
  {id:'arrows',name:'Arrows',need:'1 log, 10 feathers and an ingot',has:()=>bagCount(b=>!!b.log)>=1&&bagCount(b=>b.feather)>=FLETCH_FEATHERS&&benchMetals().some(t=>ingotCount(t)>=1)},
  {id:'hunting',name:'Hunting Arrows',need:'1 log and 10 feathers',head:'hunting',has:()=>bagCount(b=>!!b.log)>=1&&bagCount(b=>b.feather)>=FLETCH_FEATHERS}, /* S2778 — ranged by job's heads (#2153 B) */
  {id:'broadhead',name:'Broadheads',need:'1 log, 10 feathers and an ingot',head:'broadhead',has:()=>bagCount(b=>!!b.log)>=1&&bagCount(b=>b.feather)>=FLETCH_FEATHERS&&headMetals('broadhead').some(t=>ingotCount(t)>=1)},
  {id:'bodkin',name:'Bodkins',need:'1 log, 10 feathers and a steel ingot or better',head:'bodkin',has:()=>bagCount(b=>!!b.log)>=1&&bagCount(b=>b.feather)>=FLETCH_FEATHERS&&headMetals('bodkin').some(t=>ingotCount(t)>=1)},
  {id:'patch',name:'Patch the hull',need:'a plank and a pitch',ship:true,has:()=>!shipWorkWhy('patch')}, /* S1519 — shown only at your ship */
  {id:'splice',name:'Splice the rig',need:'a spar and a pitch',ship:true,has:()=>!shipWorkWhy('splice')},
  {id:'heartsplice',name:'Splice with heartwood',need:'a heartwood spar and a pitch',ship:true,heart:true,has:()=>!shipWorkWhy('heartsplice')},
  ...['stowage','still','galley','chart','bunks','arms','ballista'].map(k=>({id:'fit_'+k,fit:k,ship:true,get name(){return 'Build '+shipBenchName(k);},get need(){return shipBenchNeed(k);},has:()=>!shipBenchWhy(k)}))];
// S1733 — her fittings built at her own bench (the build sheet of #979 B, session 2): a third of the yard's gold or so, as the
// shipwright's own planks, spars and iron; Joinery 25, the chart table and the arms rack 50; a Joinery use of 12, twice a patch,
// and the forge's half-hour. A fitting is built into her, so it goes straight in, and the bench refuses one she has no place,
// no weight or no need for (fitShipWhy), before anything is spent
const SHIP_BENCH={stowage:{j:25,planks:6,spars:2,iron:0},still:{j:25,planks:4,spars:0,iron:2},galley:{j:25,planks:4,spars:0,iron:1},
  chart:{j:50,planks:4,spars:0,iron:0},bunks:{j:25,planks:8,spars:0,iron:0},arms:{j:50,planks:4,spars:0,iron:1},ballista:{j:50,planks:4,spars:1,iron:2}}; /* S1820 — the ballista, Joinery 50 as the page says; its stuff a third of its 350 or so, as the others */
const SHIP_BENCH_XP=12,SHIP_BENCH_IRON=3;
function shipBenchName(k){return k==='stowage'?'stowage':typeof SHIP_FITS!=='undefined'&&SHIP_FITS[k]?SHIP_FITS[k].n:k;}
function shipBenchNeed(k){const B=SHIP_BENCH[k],p=[`${B.planks} planks`];if(B.spars)p.push(`${B.spars} spars`);if(B.iron)p.push(B.iron>1?`${B.iron} iron ingots`:'an iron ingot');
  return p.length>1?p.slice(0,-1).join(', ')+' and '+p[p.length-1]:p[0];}
// why her bench cannot build this fitting now, or null
function shipBenchWhy(k){const B=SHIP_BENCH[k];if(!B)return 'No such fitting.';if(!shipWorkHere())return 'She must be hove to, and you at her side or in her cabin.';
  const nm=shipBenchName(k),Nm=nm[0].toUpperCase()+nm.slice(1);
  if(skillLv('joinery')<B.j)return `${Nm} ask${k==='bunks'?'':'s'} Joinery ${B.j} (you have ${skillLv('joinery')}).`;
  if(plankCount()<B.planks||bagCount(b=>b.spar)<B.spars||ingotCount(SHIP_BENCH_IRON)<B.iron)return `You need ${shipBenchNeed(k)}.`;
  return typeof fitShipWhy==='function'?fitShipWhy(k,'bench'):null;}
// the named action: build it and fit it. Returns {made, fit, said} or {made:false, why}
function shipBenchBuild(k){const why=shipBenchWhy(k);if(why)return {made:false,why};const B=SHIP_BENCH[k];
  bagTake(b=>b.plank,B.planks);if(B.spars)bagTake(b=>b.spar,B.spars);if(B.iron)bagTake(b=>b.ingot===SHIP_BENCH_IRON,B.iron);
  const r=fitShip(k,'bench');if(r!==true)return {made:false,why:r||''};
  skillUse('joinery',SHIP_BENCH_XP,'b'+(_benchN++));if(typeof advanceClock==='function')advanceClock(FORGE_MIN);
  const nm=shipBenchName(k);return {made:true,fit:k,said:`${nm[0].toUpperCase()+nm.slice(1)}, built and fitted. Her hold takes ${holdCap()} now.`};}
// S1561 — the heartwood rows are shown to a hand with Heartwood (Woodcutting 75), or one who holds a heartwood log or spar
function benchRows(){const hw=perk('woodcutting',75)||bagCount(b=>!!b.heartwood)>0,sk=bagCount(b=>!!b.skywood)>0;return BENCH_RECIPES.filter(r=>(!r.ship||shipWorkHere())&&(!r.heart||hw)&&(!r.sky||sk));} /* S2496 — the skywood row to one who holds skywood */
let _benchN=0;
// a made bow or shield: never enchanted, `made`, a fifth back, the forge's half-hour
function benchPiece(tier,T,arm){const it=makeItem(tier,T,null,arm);it.made=true;it.sellMult=MADE_SELL;return it;}
// work one recipe at the bench (tier: the bow's metal). Returns {made, item, n, why}
function benchMake(id,tier){
  if(!benchHere())return {made:false,why:'You need a bench.'};
  const R=BENCH_RECIPES.find(r=>r.id===id);if(!R)return {made:false,why:''};
  if(id==='plank'||id==='spar'){const pine=id==='spar';if(!bagCount(b=>b.log===(pine?'pine':'log')))return {made:false,why:`You need ${pine?'a pine log':'a log'}.`};
    bagTake(b=>b.log===(pine?'pine':'log'),1);const it=benchItem(id,pine?1:2);bagAdd(it);skillUse('joinery',2,'b'+(_benchN++));
    return {made:true,item:BAG.find(b=>sameStack(b,it))||it,n:it.qty};}
  if(id==='heartspar'){if(!bagCount(b=>b.heartwood==='log'))return {made:false,why:'You need a heartwood log.'};
    bagTake(b=>b.heartwood==='log',1);const it=benchItem('heartspar',1);bagAdd(it);skillUse('joinery',2,'b'+(_benchN++));
    return {made:true,item:BAG.find(b=>sameStack(b,it))||it,n:1};}
  if(id==='skyplank'){if(!bagCount(b=>b.skywood==='log'))return {made:false,why:'You need a skywood log.'}; /* S2496 */
    bagTake(b=>b.skywood==='log',1);const it=benchItem('skyplank',SKYWOOD.planks);bagAdd(it);skillUse('joinery',2,'b'+(_benchN++));
    return {made:true,item:BAG.find(b=>sameStack(b,it))||it,n:it.qty};}
  if(id==='bow'||R.bowyer){const t=tier||benchMetals().find(m=>ingotCount(m)>=1)||3;if(!benchMetals().includes(t))return {made:false,why:''};
    const K=BOW_KINDS[id];if(R.bowyer&&!perk('joinery',75))return {made:false,why:`A ${K.name.toLowerCase()} asks Bowyer (Joinery 75).`};
    const gate=SKILL_GATE[t]||0;if(skillLv('joinery')<gate)return {made:false,why:`${MATERIALS[t-1].name} asks Joinery ${gate} (you have ${skillLv('joinery')}).`};
    if(bowWood(t)<K.planks)return {made:false,why:`You need ${K.planks} ${bowSky(t)?'skywood ':''}planks.`}; /* S2496 — tiers 8–10 take skywood */
    if(ingotCount(t)<1)return {made:false,why:`You need ${MATERIALS[t-1].name.toLowerCase()==='iron'?'an':'a'} ${MATERIALS[t-1].name.toLowerCase()} ingot.`};
    const it=benchPiece(t,WEAPON_TYPES.find(T=>T.type==='Bow'),false);
    if(R.bowyer){it.bowKind=id;it.name=`${MATERIALS[t-1].name} ${K.name}`;it.weight=K.weight;it.buyPrice=Math.round(it.buyPrice*K.mult/BOW_KINDS.bow.mult);} /* S1549 */
    if(!canCarry(it))return {made:false,why:'Too heavy to carry!'};
    bagTake(bowSky(t)?(b=>b.skywood==='plank'):(b=>b.plank),K.planks);bagTake(b=>b.ingot===t,1);bagAdd(it);skillUse('joinery',BENCH_PIECE,'b'+(_benchN++));
    if(typeof advanceClock==='function')advanceClock(FORGE_MIN);return {made:true,item:BAG[BAG.length-1],n:1};}
  if(id==='shield'){if(plankCount()<3)return {made:false,why:'You need 3 planks.'};
    const it=benchPiece(1,ARMOR_TYPES.find(T=>T.type==='Buckler'),true);if(!canCarry(it))return {made:false,why:'Too heavy to carry!'};
    bagTake(b=>b.plank,3);bagAdd(it);skillUse('joinery',BENCH_PIECE,'b'+(_benchN++));
    if(typeof advanceClock==='function')advanceClock(FORGE_MIN);return {made:true,item:BAG[BAG.length-1],n:1};}
  if(R.fit)return shipBenchBuild(R.fit);
  if(R.ship){const s=shipWorkStart(id);return s.started?{made:true,work:true}:{made:false,why:s.why};}
  if(id==='arrows'){const t=fletchMetal(tier),m=MATERIALS[t-1].name.toLowerCase();
    if(!bagCount(b=>!!b.log)||bagCount(b=>b.feather)<FLETCH_FEATHERS)return {made:false,why:`You need ${R.need}.`};
    if(ingotCount(t)<1)return {made:false,why:`You need ${'aeiou'.includes(m[0])?'an':'a'} ${m} ingot.`};
    const plain=bagCount(b=>b.log==='log')>0;bagTake(b=>plain?b.log==='log':!!b.log,1);bagTake(b=>b.feather,FLETCH_FEATHERS);bagTake(b=>b.ingot===t,1);
    const n=perk('woodcutting',50)?15:FLETCH_N;const it=arrowOf(t,n);bagAdd(it);skillUse('woodcutting',2,'b'+(_benchN++));
    return {made:true,item:BAG.find(b=>sameStack(b,it))||it,n};}
  if(R.head){const t=R.head==='hunting'?null:headMetal(R.head,tier),m=t&&MATERIALS[t-1].name.toLowerCase(); /* S2778 — the heads at the bench */
    if(!bagCount(b=>!!b.log)||bagCount(b=>b.feather)<FLETCH_FEATHERS)return {made:false,why:`You need ${R.need}.`};
    if(t&&ingotCount(t)<1)return {made:false,why:`You need ${'aeiou'.includes(m[0])?'an':'a'} ${m} ingot.`};
    const plain=bagCount(b=>b.log==='log')>0;bagTake(b=>plain?b.log==='log':!!b.log,1);bagTake(b=>b.feather,FLETCH_FEATHERS);if(t)bagTake(b=>b.ingot===t,1);
    const n=headFletchN(R.head);const it=arrowHeadOf(R.head,t||3,n);bagAdd(it);skillUse('woodcutting',2,'b'+(_benchN++));
    return {made:true,item:BAG.find(b=>sameStack(b,it))||it,n};}
  return {made:false,why:''};}
// S2778 — the heads at the bench (ranged by job A, the heads' table): hunting 10 from a log and feathers, a broadhead 8 with an ingot of any
// metal, a bodkin 8 with Steel or better; Fletcher (Woodcutting 50) makes half as many again, as it does the plain arrow's 10 → 15
const HEAD_SAY={hunting:'a quarter more on a beast in its hide; much less on armour',broadhead:'it cuts, and flesh bleeds 9 over 6 s; less on heavy armour',
  bodkin:'it goes through armour; a little less on a beast',fire:'less on the strike; it burns 12 over 4 s',ice:'less on the strike; it slows by 30% for 3 s'};
const HEAD_FLETCH_N={hunting:10,broadhead:8,bodkin:8};
function headFletchN(head){const n=HEAD_FLETCH_N[head]||FLETCH_N;return perk('woodcutting',50)?Math.round(n*1.5):n;}
function headMetals(head){return benchMetals().filter(t=>head!=='bodkin'||t>=4);}
function headMetal(head,t){const M=headMetals(head);return t&&M.includes(t)?t:M.includes(3)&&ingotCount(3)>=1?3:M.find(m=>ingotCount(m)>=1)||M[0];}
// using the kit, a plank, a spar or feathers from the bag opens the bench's page
function useBenchThing(i){if(benchHere())openBenchPage();else showMsg('Work it at a bench: a joiner’s kit is one.','#c8b890');}

// S1519 — the ship's patch and splice (`sailing.md` A, the survival sheet's joinery row; the skills sheet's Joinery perks). Her cabin
// is a bench, and so is a joiner's kit at her side while she is hove to (within SHIP_WORK_R of her, not sailing). A patch is a
// plank and a pitch: +8 + Joinery/5 hull (×1.5 with Tight seams, 50) after 8 s of work (4 with Shipwright's hand, 100). A splice
// is a spar and a pitch: +20 rig, after the same work; at sea (no land within 25 m of her) only with Field splice (25). Field work
// reaches 60% + 0.4% a Joinery point of the bar (100% at 100); past that, the yard. Each is a Joinery use of 6. The work is timed
// by the frame's dt, and walking off or setting sail stops it with nothing spent.
// S1561 — Heartwood (Woodcutting 75, Michael's A on #860): a heartwood spar's splice is +40 rig, past the field cap to full, the
// one way to mend a mast fully at sea; at sea it still asks Field splice, as any splice does.
const PATCH_BASE=8,SPLICE_RIG=20,PATCH_S=8,SHIP_WORK_R=10,AT_SEA_R=25,HEART_RIG=40;
function cabinBench(){return typeof isInterior==='function'&&isInterior()&&typeof currentHouse!=='undefined'&&!!currentHouse&&currentHouse.type==='cabin';}
// S1527 — the cabin's bench prop (the look builder's S1524, `house._bench`, in the room's metres): E within 1.6 m of it, as at a fort's forge
function benchNear(){const b=cabinBench()&&currentHouse._bench;return !!b&&Math.hypot(px-b.x,pz-b.z)<=1.6;}
function shipWorkHere(){if(typeof SHIP==='undefined'||!worldState.ship||!SHIP.mesh||SHIP.sailing)return false;if(cabinBench())return true;
  return activeZoneId==='world'&&!(typeof isInterior==='function'&&isInterior())&&hasJoinerKit()&&Math.hypot(px-SHIP.x,pz-SHIP.z)<SHIP_WORK_R;}
function fieldCap(max){return Math.round(max*Math.min(1,.6+.004*skillLv('joinery')));}
function patchAmt(){return Math.round((PATCH_BASE+Math.floor(skillLv('joinery')/5))*(perk('joinery',50)?1.5:1));}
function patchSecs(){return perk('joinery',100)?PATCH_S/2:PATCH_S;}
function pitchCount(){return bagCount(b=>b.name===SURV_ITEMS.pitch.name);}
// no land within 25 m of her: the open water a splice needs Field splice for
function shipAtSea(){if(typeof worldH!=='function')return false;for(let a=0;a<8;a++){const c=Math.cos(a*Math.PI/4),s=Math.sin(a*Math.PI/4);
  for(let r=0;r<=AT_SEA_R;r+=5)if(worldH(SHIP.x+c*r,SHIP.z+s*r)>WORLD.SEA_Y)return false;}return true;}
// why a patch or a splice cannot start now, or null
function shipWorkWhy(kind){if(!shipWorkHere())return 'She must be hove to, and you at her side or in her cabin.';
  const b=shipBars(),pl=kind==='patch',hw=kind==='heartsplice';
  if(hw){if(bagCount(x=>x.heartwood==='spar')<1)return 'It needs a heartwood spar.';}
  else if(pl?plankCount()<1:bagCount(b=>b.spar)<1)return pl?'A patch needs a plank.':'A splice needs a spar.';
  if(pitchCount()<1)return 'It needs a pitch.';
  if(!pl&&shipAtSea()&&!perk('joinery',25))return 'At sea the rig will not take a splice: bring her in to the shore.';
  if(hw)return b.rig>=b.rigMax?'Her rig is sound.':null;
  const cap=fieldCap(pl?b.hullMax:b.rigMax),now=pl?b.hull:b.rig;
  if(now>=cap)return `Her ${pl?'hull':'rig'} is as sound as field work makes it (${now} of ${pl?b.hullMax:b.rigMax}). The rest is the yard’s.`;
  return null;}
let SHIPWORK=null;
// begin a patch or a splice. Returns {started, why}
function shipWorkStart(kind){const why=shipWorkWhy(kind);if(why)return {started:false,why};
  SHIPWORK={kind,t:patchSecs(),x:px,z:pz};showMsg(kind==='patch'?'You set to the patch.':kind==='heartsplice'?'You set the heartwood to the mast.':'You set to the splice.','#c8b890');return {started:true};}
// the work done: the plank or spar and the pitch go, the bar rises to the field cap. Returns {hull} or {rig}, or {why}
function shipWorkFinish(kind){const why=shipWorkWhy(kind);if(why)return {why};const st=shipCfg(),b=shipBars();
  bagTake(kind==='patch'?(x=>x.plank):kind==='heartsplice'?(x=>x.heartwood==='spar'):(x=>x.spar),1);bagTake(x=>x.name===SURV_ITEMS.pitch.name,1);skillUse('joinery',6,'w'+(_benchN++));
  if(kind==='heartsplice'){const to=Math.min(b.rigMax,b.rig+HEART_RIG);st.rig=to;if(typeof shipBarsUI==='function')shipBarsUI();return {rig:to-b.rig};}
  if(kind==='patch'){const to=Math.min(fieldCap(b.hullMax),b.hull+patchAmt());st.hull=to;if(typeof shipBarsUI==='function')shipBarsUI();return {hull:to-b.hull};}
  const to=Math.min(fieldCap(b.rigMax),b.rig+SPLICE_RIG);st.rig=to;if(typeof shipBarsUI==='function')shipBarsUI();return {rig:to-b.rig};}
// each frame, from tickSurvival
function tickShipWork(dt){if(!SHIPWORK)return;const W=SHIPWORK;
  if(!shipWorkHere()||Math.hypot(px-W.x,pz-W.z)>1.5||(typeof dead!=='undefined'&&dead)){SHIPWORK=null;showMsg('You leave the work.','#cc8844');return;}
  W.t-=dt;if(W.t>0)return;SHIPWORK=null;const r=shipWorkFinish(W.kind);
  if(r.why)showMsg(r.why,'#cc8844');else{const b=shipBars();showMsg(W.kind==='patch'?`The patch holds: hull +${r.hull}, ${b.hull} of ${b.hullMax}.`:`The splice holds: rig +${r.rig}, ${b.rig} of 100.`,'#d8c8a0');}
  if(typeof renderHubInv==='function')renderHubInv();}

// ── the bench's page (the fire's layout): what can be made on the left, the recipe on the right ──
let benchOpen=false,benchSel='plank',benchTier=null,benchSaid='';
function openBenchPage(){
  if(!benchHere()){showMsg('You need a bench.','#cc8844');return;}
  if(typeof hubOpen!=='undefined'&&hubOpen&&typeof closeHub==='function')closeHub();
  if(typeof _releasePointerLockForMenu==='function')_releasePointerLockForMenu();
  let ov=document.getElementById('benchui');
  if(!ov){ov=document.createElement('div');ov.id='benchui';
    ov.style.cssText='position:fixed;inset:0;z-index:8500;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.35)';
    ov.innerHTML='<div style="width:560px;max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;padding:18px 24px 16px;background:#e9dcc2;color:#3a2c18;border:6px double #8a7040;border-radius:6px;font-family:Georgia,serif;box-shadow:0 10px 40px #000a">'+
      '<div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid #a89060;padding-bottom:6px"><span style="font-size:22px;color:#7a1f10;letter-spacing:.06em;font-variant:small-caps">The Bench</span><span id="bn-skill" style="font-style:italic;font-size:13px;color:#8a7050"></span></div>'+
      '<div style="display:flex;gap:16px;flex-wrap:wrap;margin-top:10px"><div id="bn-list" style="flex:1 1 180px;min-width:0;font-size:14px;line-height:1.7"></div><div id="bn-right" style="flex:1.3 1 220px;min-width:0;font-size:14px;line-height:1.6"></div></div>'+
      '<div id="bn-said" style="min-height:20px;margin-top:8px;font-style:italic;color:#7a1f10;font-size:14px"></div>'+
      '<div style="display:flex;align-items:center;gap:12px;margin-top:8px;border-top:1px solid #a89060;padding-top:8px"><button type="button" id="bn-go" style="background:none;border:1px solid #7a1f10;border-radius:3px;font:18px Georgia,serif;color:#7a1f10;font-variant:small-caps;cursor:pointer;padding:2px 14px">Work</button>'+
      '<span style="flex:1"></span><span style="font-size:12px;font-style:italic;color:#8a7050"><button type="button" id="bn-no" style="background:none;border:1px solid #a89060;border-radius:3px;font:13px Georgia,serif;color:#3a2c18;cursor:pointer;padding:2px 7px">Esc</button> as you were · Enter works</span></div></div>';
    document.body.appendChild(ov);
    ov.querySelector('#bn-go').onclick=()=>benchGo();ov.querySelector('#bn-no').onclick=()=>closeBenchPage();}
  benchSaid='';if(!benchRows().some(r=>r.id===benchSel&&r.has())){const r=benchRows().find(r=>r.has());benchSel=r?r.id:BENCH_RECIPES[0].id;}
  ov.style.display='flex';benchOpen=true;benchDraw();
}
function closeBenchPage(){const ov=document.getElementById('benchui');if(ov)ov.style.display='none';benchOpen=false;if(typeof refocusView==='function')refocusView();}
function benchDraw(){const ov=document.getElementById('benchui');if(!ov)return;
  ov.querySelector('#bn-skill').textContent=`Joinery ${skillLv('joinery')} · Woodcutting ${skillLv('woodcutting')}`;
  ov.querySelector('#bn-list').innerHTML=benchRows().map(r=>{const on=r.id===benchSel,ok=r.has();
    return `<div data-k="${r.id}" style="cursor:pointer;padding:0 6px;border-radius:2px;${on?'background:rgba(122,31,16,.12);color:#7a1f10':''}${!ok&&!on?';color:#a09070':''}">${on?'◆':'◇'} ${r.name}</div>`;}).join('');
  ov.querySelectorAll('#bn-list [data-k]').forEach(d=>d.onclick=()=>{benchSel=d.dataset.k;benchSaid='';benchDraw();});
  const R=BENCH_RECIPES.find(r=>r.id===benchSel),pad=s=>`<div style="padding-left:12px">${s}</div>`,note=s=>`<div style="padding-left:12px;color:#8a7050;font-style:italic">${s}</div>`;
  const have=n=>` <i style="font-size:12px;color:#8a7050">(you have ${n})</i>`;let t=`<div style="font-variant:small-caps;color:#7a1f10">${R.name}</div>`;
  if(R.id==='plank')t+=pad('1 Log'+have(bagCount(b=>b.log==='log')))+note('two planks, for a grip, a bow, a shield or a ship’s patch');
  else if(R.id==='spar')t+=pad('1 Pine Log'+have(bagCount(b=>b.log==='pine')))+note('for a ship’s splice');
  else if(R.id==='heartspar')t+=pad('1 Heartwood Log'+have(bagCount(b=>b.heartwood==='log')))+note('a mast’s spar: its splice mends the rig past field work'); /* S1561 */
  else if(R.id==='skyplank')t+=pad('1 Skywood Log'+have(bagCount(b=>b.skywood==='log')))+note('two planks, for a Draconic, Demonic or Cosmic bow'); /* S2496 */
  else if(R.id==='heartsplice'){const b=shipBars(),why=shipWorkWhy('heartsplice');
    t+=pad('1 Heartwood Spar'+have(bagCount(x=>x.heartwood==='spar')))+pad('1 Pitch'+have(pitchCount()))+pad(`rig +${HEART_RIG}, ${patchSecs()} s of work`)+
      note(`rig ${b.rig} of ${b.rigMax}; heartwood mends it to full`)+(why?note(why):'');}
  else if(R.id==='bow'||R.bowyer){if(benchTier==null||!benchMetals().includes(benchTier))benchTier=benchMetals().find(m=>ingotCount(m)>=1)||3;const K=BOW_KINDS[R.id];
    t=`<div style="font-variant:small-caps;color:#7a1f10">${MATERIALS[benchTier-1].name} ${K.name}</div>`+pad(`${K.planks} ${bowSky(benchTier)?'Skywood ':''}Planks`+have(bowWood(benchTier)))+pad(`1 ingot and ${FORGE_MIN} minutes`)+
      '<div style="padding-left:12px;display:flex;flex-wrap:wrap;gap:4px;margin:4px 0">'+benchMetals().map(m=>{const g=SKILL_GATE[m]||0,ok=ingotCount(m)>=1&&skillLv('joinery')>=g;
        return `<button type="button" data-m="${m}" style="background:${m===benchTier?'rgba(122,31,16,.12)':'none'};border:1px solid ${m===benchTier?'#7a1f10':'#a89060'};border-radius:3px;font:13px Georgia,serif;color:${ok?'#3a2c18':'#a09070'};cursor:pointer;padding:1px 6px">${MATERIALS[m-1].name} ${ingotCount(m)}${g?` · ${g}`:''}</button>`;}).join('')+'</div>'+
      ((SKILL_GATE[benchTier]||0)>skillLv('joinery')?note(`asks Joinery ${SKILL_GATE[benchTier]}`):'')+
      (R.bowyer?note(`full draw in ${K.draw.toFixed(2)} s, ×${K.mult.toFixed(2)}, ${K.speed} m/s; ${K.stam} stamina a second held${K.walk?', drawn at a walk':''}`)+(perk('joinery',75)?'':note('asks Bowyer (Joinery 75)')):'')+
      note('made, never enchanted; sold back at a fifth');}
  else if(R.id==='shield')t+=pad('3 Planks'+have(plankCount()))+pad(`${FORGE_MIN} minutes`)+note('a Wooden Buckler; made, sold back at a fifth');
  else if(R.fit){const B=SHIP_BENCH[R.fit],why=shipBenchWhy(R.fit),F=typeof SHIP_FITS!=='undefined'&&SHIP_FITS[R.fit]; /* S1733 */
    t+=pad(`${B.planks} Planks`+have(plankCount()))+(B.spars?pad(`${B.spars} Spars`+have(bagCount(x=>x.spar))):'')+(B.iron?pad(`${B.iron} Iron Ingot${B.iron>1?'s':''}`+have(ingotCount(SHIP_BENCH_IRON))):'')+
      pad(`Joinery ${B.j}, ${FORGE_MIN} minutes`)+note(R.fit==='stowage'?'+25 of the hold, a place of hers':`a place of hers and ${F.w} of the hold; built into her`)+(why?note(why):'');}
  else if(R.ship){const b=shipBars(),pl=R.id==='patch',why=shipWorkWhy(R.id); /* S1519 */
    t+=pad(pl?'1 Plank'+have(plankCount()):'1 Spar'+have(bagCount(x=>x.spar)))+pad('1 Pitch'+have(pitchCount()))+pad(pl?`hull +${patchAmt()}, ${patchSecs()} s of work`:`rig +${SPLICE_RIG}, ${patchSecs()} s of work`)+
      note(`${pl?'hull':'rig'} ${pl?b.hull:b.rig} of ${pl?b.hullMax:b.rigMax}; field work to ${fieldCap(pl?b.hullMax:b.rigMax)}`)+(why?note(why):'');}
  else if(R.id==='arrows'){benchTier=fletchMetal(benchTier);const A=arrowOf(benchTier,1); /* S1541 — the metal chosen as the bow's is */
    t+=pad('1 log'+have(bagCount(b=>!!b.log)))+pad(`${FLETCH_FEATHERS} Feathers`+have(bagCount(b=>b.feather)))+pad('1 ingot')+
      '<div style="padding-left:12px;display:flex;flex-wrap:wrap;gap:4px;margin:4px 0">'+benchMetals().map(m=>`<button type="button" data-m="${m}" style="background:${m===benchTier?'rgba(122,31,16,.12)':'none'};border:1px solid ${m===benchTier?'#7a1f10':'#a89060'};border-radius:3px;font:13px Georgia,serif;color:${ingotCount(m)>=1?'#3a2c18':'#a09070'};cursor:pointer;padding:1px 6px">${MATERIALS[m-1].name} ${ingotCount(m)}</button>`).join('')+'</div>'+
      note(`${perk('woodcutting',50)?15:FLETCH_N} ${A.name}s, +${A.arrowDmg[0]}–${A.arrowDmg[1]} on the bow`);}
  else if(R.head){const hm=R.head!=='hunting';if(hm)benchTier=headMetal(R.head,benchTier);const A=arrowHeadOf(R.head,hm?benchTier:3,1); /* S2778 */
    t+=pad('1 log'+have(bagCount(b=>!!b.log)))+pad(`${FLETCH_FEATHERS} Feathers`+have(bagCount(b=>b.feather)))+(hm?pad('1 ingot')+
      '<div style="padding-left:12px;display:flex;flex-wrap:wrap;gap:4px;margin:4px 0">'+headMetals(R.head).map(m=>`<button type="button" data-m="${m}" style="background:${m===benchTier?'rgba(122,31,16,.12)':'none'};border:1px solid ${m===benchTier?'#7a1f10':'#a89060'};border-radius:3px;font:13px Georgia,serif;color:${ingotCount(m)>=1?'#3a2c18':'#a09070'};cursor:pointer;padding:1px 6px">${MATERIALS[m-1].name} ${ingotCount(m)}</button>`).join('')+'</div>':'')+
      note(`${headFletchN(R.head)} ${A.name}${/s$/.test(A.name)?'':'s'}, +${A.arrowDmg[0]}–${A.arrowDmg[1]} on the bow`)+note(HEAD_SAY[R.head]);}
  const Rt=ov.querySelector('#bn-right');Rt.innerHTML=t;
  Rt.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{benchTier=+b.dataset.m;benchSaid='';benchDraw();});
  ov.querySelector('#bn-said').textContent=benchSaid;}
function benchGo(){const r=benchMake(benchSel,benchSel==='bow'||benchSel==='arrows'||benchSel==='broadhead'||benchSel==='bodkin'||BOW_KINDS[benchSel]?benchTier:null);
  if(r.work){closeBenchPage();return;} /* S1519 — the patch and the splice are worked with the page shut */
  benchSaid=r.said?r.said:r.made?(r.n>1?`${r.n} × ${r.item.name}.`:`${r.item.name}.`):r.why||'';
  if(r.made&&typeof uiTone==='function')uiTone(330,440,.08,.08,'triangle');
  if(typeof renderHubInv==='function')renderHubInv();
  if(!benchHere()){closeBenchPage();return;}benchDraw();}
window.addEventListener('keydown',e=>{if(!benchOpen)return;const c=e.code;let hit=true;
  if(c==='Escape')closeBenchPage();else if(c==='Enter'){if(!e.repeat)benchGo();}else hit=false;
  if(hit){e.preventDefault();e.stopPropagation();}},true);
// v61e5: Per-gate flavor copy for the commission lock. Keyed by targetZone.
// The four canonical commission-gated edges (per v61d9) each get bespoke
// prompt + toast text leaning into their region's flavor — Ironhaven gates
// read military, the Bealach branch reads pastoral-old, the West Track reads
// salt-air, La Route Royale reads royal-formal. Falls back to generic copy
// for any future commission-gated edge not yet given bespoke voice.
const COMMISSION_LOCK_COPY={
  west_track:{
    prompt: "The path west is blocked at the Ashenmoor gate — the fishing villages won't admit a stranger without seal.",
    toast:  "Without commission, the fishing villages won't admit you. The salt road waits.",
  },
  bealach_central:{
    prompt: "The Bealach gate stands shut. The bridgekeepers do not pass strangers without seal.",
    toast:  "The road east is closed to those without seal. The bridgekeepers know their orders.",
  },
  northern_road:{
    prompt: "A sergeant turns you back at the gatehouse — the road north requires the king's seal.",
    toast:  "The gatehouse refuses you. The road north is for the commissioned.",
  },
  la_route_royale_west:{
    prompt: "The Royal Road is closed. La Route Royale runs on the king's authority, and you carry none.",
    toast:  "La Route Royale is the king's road. Without his seal, his road is not yours.",
  },
};
function _commissionPrompt(targetZone, label){
  const c = COMMISSION_LOCK_COPY[targetZone];
  return c ? c.prompt : ('The road to '+label+' is closed. Royal commission required.');
}
function _commissionToast(targetZone){
  const c = COMMISSION_LOCK_COPY[targetZone];
  return c ? c.toast : 'The road is closed to those without royal commission.';
}

// ════════════════════════════════════════════════════════════════
// v61e6 Session A — DAY/NIGHT CLOCK
// ════════════════════════════════════════════════════════════════
// Cadence: 1 in-game minute per real second (1 in-game hour per real
// minute). Locked in design_notes.md. Drives downstream systems via
// gameHour() / gameTimeOfDay() helpers — the tide system is ported below;
// future Sessions B (lighting/UI) and C (spawn/AI) read from the same
// helpers. No visible effect from Session A alone except cinematic
// time-locks at Q7 burn / Aldwyn turn-in / Caldric grant.
//
// State: worldState.gameTimeMinutes (single integer, persisted to save).
//   1440 = one full in-game day (24h × 60m).
//   Initial value 360 = 06:00 (dawn) — fresh games start at first light.
//
// Tick: advanceClock(dt) is called from the main game loop AFTER the
// pause bailout, so UI-open / dialog / shop / loot all pause the clock
// (matches existing stamina/buff/cooldown pause behavior).

// Returns current in-game hour as a float [0, 24). Use Math.floor() for
// the integer hour.
function gameHour(){
  return (worldState.gameTimeMinutes % 1440) / 60;
}

// Returns one of the 8 discrete time-of-day states. Used by the future
// sundial UI in Session B and by content gating ("brigands at dusk").
//   dawn          5-7
//   morning       7-9    (early morning per design notes)
//   mid_morning   9-11
//   midday        11-13
//   afternoon     13-17
//   dusk          17-19
//   night         19-25 (i.e. 19-24 plus 0-1)
//   deep_night    1-5
function gameTimeOfDay(){
  const h = gameHour();
  if(h >= 5  && h < 7 ) return 'dawn';
  if(h >= 7  && h < 9 ) return 'morning';
  if(h >= 9  && h < 11) return 'mid_morning';
  if(h >= 11 && h < 13) return 'midday';
  if(h >= 13 && h < 17) return 'afternoon';
  if(h >= 17 && h < 19) return 'dusk';
  if(h >= 19 || h < 1 ) return 'night';
  return 'deep_night';
}

// Advance the clock by real-time dt (seconds). Called once per frame
// from the main loop. Cadence is 1 real-second = 1 in-game minute,
// so we add dt directly. dt is already capped at 0.05s in the loop,
// so a hitchy frame can't fast-forward the clock catastrophically.
function advanceClock(dt){
  worldState.gameTimeMinutes += dt;
  // v61e9 — also track an absolute (non-wrapping) counter for respawn
  // threshold math. gameTimeMinutes wraps modulo 1440 so it can't be
  // used for "hours since X." gameTimeAbsMinutes is the same advance
  // without the wrap. Initialized lazily — pre-v61e9 saves load with
  // it absent and it starts at 0 the first time the clock advances,
  // which is fine: respawn doesn't fire until the threshold elapses
  // anyway.
  worldState.gameTimeAbsMinutes = (worldState.gameTimeAbsMinutes||0) + dt;
  // Wrap modulo 1440 to keep the integer reasonable across long sessions
  // (a full real-day of play = 1440 minutes = 24 in-game days; not huge,
  // but no reason to grow unbounded).
  if(worldState.gameTimeMinutes >= 1440){
    worldState.gameTimeMinutes -= 1440;
  }
}
// S3009 — the absolute count's hour is the clock's: abs % 1440 === gameTimeMinutes. A new game starts both at 360; a clock set
// on its own (forceTime, an old save whose count began at 0 while the clock began at 6h) carries the count forward to the next
// minute that reads the clock's hour, so the readers of the count (the calendar's day, the market's hours, a bolted beast's
// dawn) agree with the sundial. Never backward: what is stamped on the count stays in the past.
function clockAlign(){if(!worldState||typeof worldState.gameTimeMinutes!=='number')return 0;
  const abs=worldState.gameTimeAbsMinutes||0,d=(((worldState.gameTimeMinutes-abs)%1440)+1440)%1440;
  if(d>1e-3&&d<1440-1e-3)worldState.gameTimeAbsMinutes=abs+d;else if(worldState.gameTimeAbsMinutes==null)worldState.gameTimeAbsMinutes=abs;return d;}

// Cinematic time-lock. Sets the clock to a target hour. Used by Q7
// scripted scenes per design_notes.md: burn → 'dawn' (5:30), Aldwyn
// turn-in → 'evening' (19:00), Caldric grant → 'evening' (19:00).
// `targetHour` accepts either a number (0-23) or a state-name string
// from the gameTimeOfDay() set. State names map to canonical hours.
//
// Note: forceTime accepts 'evening' as a synonym for 19:00, but the
// gameTimeOfDay() classifier returns 'night' for that hour — there are
// only 8 discrete tod states and "evening" isn't one of them. This is
// intentional: the cinematic vocabulary ("force evening") is broader
// than the player-visible state vocabulary ("the sundial reads night").
function forceTime(targetHour){
  const STATE_TO_HOUR = {
    dawn:5.5, morning:7.5, mid_morning:9.5, midday:12,
    afternoon:14, dusk:17.5, evening:19, night:21, deep_night:2.5,
  };
  let h = (typeof targetHour==='string')
    ? (STATE_TO_HOUR[targetHour] != null ? STATE_TO_HOUR[targetHour] : 12)
    : targetHour;
  if(typeof h !== 'number' || isNaN(h)) h = 12;
  worldState.gameTimeMinutes = ((h % 24) * 60);
  clockAlign();
}

// v61d7 → v61e6: Inis Rua tidal causeway, ported to the in-game clock.
// Was driven by performance.now() % TIDE_HALF_PERIOD_MS (3-min real-
// time half-cycles); now reads from gameTimeMinutes. The "twice a day"
// lore claim is now literally true: low tide for 6 in-game hours (out),
// high tide for 6 hours (in), repeating across the 24-hour cycle.
//
// Calibration: tide is OUT during hours 0-6 and 12-18; IN during 6-12
// and 18-24. So Inis Rua is reachable during the deep-night-to-morning
// window and during midday-to-dusk — two windows per in-game day,
// roughly equal spacing.
function isTideOut(){
  const h = gameHour();
  return (h < 6) || (h >= 12 && h < 18);
}

// ─────────────────────────────────────────────────────────────────────
// v61e7 — Day/Night Session B: lighting interpolation + sundial UI.
//
// Core idea: every outdoor scene gets a `userData.dayNight` block stashed
// at build time, holding refs to its sun/ambient/hemi/fog plus a day
// palette (the values used at build time) and a night palette (hand-
// designed for Wastes + Coastal, auto-derived for everything else).
// applyDayNightLighting() runs once per second from the main loop,
// reads the active scene's dayNight block, lerps day↔night based on
// gameHour(), and applies the result to the live light/fog/bg objects.
//
// Throttled to 1Hz (design notes Q3) — the per-second visible delta
// at our cadence (1 game-min per real-sec) is below perceptual threshold.
//
// Settlements (kind:'village'/'town') get a universal-village-warm
// night palette regardless of region — design call C, the right shape
// for v1. Per-settlement bespoke night palettes can land later as
// one-line overrides.
//
// Burned Ashenmoor is locked: the scene's dayNight.isLocked flag
// short-circuits the interpolator. Clock keeps ticking globally;
// only the visuals stay frozen at the forced-dawn palette.
// ─────────────────────────────────────────────────────────────────────

// Hand-designed night palettes for the two lore-load-bearing regions.
// Auto-derived for the others (see _autoDeriveNight below).
const REGION_NIGHT_PALETTES = {
  coastal: {
    skyCol: 0x1a2438,    // deep moonlit blue
    fogColor: 0x3a4658,  // cool slate-blue, silver undertone
    fogDensityMul: 1.27, // ×day (0.011 → 0.014)
    sunCol: 0x8aa0c0,    // cool silver-blue moonlight — the Carraig Mór note
    ambientCol: 0x2a3848,// slate-blue, holds cold-water tonality
  },
  wastes: {
    skyCol: 0x0a0808,    // near-black, faint warm tint — the horizon is gone
    fogColor: 0x181410,  // charcoal-warm, ash that's stopped settling
    fogDensityMul: 1.55, // ×day (0.022 → 0.034) — visibility shrinks
    sunCol: 0x3a3038,    // sickly cold-purple, sun mostly off
    ambientCol: 0x1a1620,// faintly violet — "this is night, and night here is wrong"
  },
};

// Universal village-warm night palette (design call C). Single shared
// "night in a settlement" feel — when in a village/town, you stop
// noticing the sky and notice the lit windows.
const SETTLEMENT_NIGHT_PALETTE = {
  skyCol: 0x1a1820,    // deep blue-grey, cooler than wilderness
  fogColor: 0x2a2620,  // warm muddy fog — reads as smoke + lit windows
  fogDensityMul: 1.15, // gentle bump — settlements feel close at night
  sunCol: 0x9088a0,    // dim warm-cool, neither sun nor moon
  ambientCol: 0x3a3028,// warm shadow tone, lifted slightly so meshes read
};

// HSL shift + value reduction for regions without a hand-designed night
// palette. Produces functional (not crafted) night values from day inputs.
// rgb hex → night rgb hex with reduced saturation/value + cool shift.
function _autoDeriveNight(dayHex){
  const r=(dayHex>>16)&0xff, g=(dayHex>>8)&0xff, b=dayHex&0xff;
  // Reduce value to ~28% of day. Shift hue cool (drop red, lift blue).
  const nr = Math.floor(r * 0.28);
  const ng = Math.floor(g * 0.30);
  const nb = Math.floor(b * 0.36 + 8); // small floor lift to avoid pure black
  return ((nr&0xff)<<16) | ((ng&0xff)<<8) | (nb&0xff);
}

// Build a complete night palette for a region/settlement, given its
// day values. Hand-designed regions return their canonical palette;
// settlements get the universal warm palette; wilderness regions
// without a hand palette get auto-derived values. fogDensityMul is
// applied at interpolation time against the day fog density.
function resolveNightPalette(opts){
  const {region, isSettlement, daySkyCol, dayFogColor} = opts;
  if(isSettlement) return SETTLEMENT_NIGHT_PALETTE;
  if(region && REGION_NIGHT_PALETTES[region]) return REGION_NIGHT_PALETTES[region];
  // Auto-derive for bealach / foothills / royale / ashen.
  return {
    skyCol: _autoDeriveNight(daySkyCol),
    fogColor: _autoDeriveNight(dayFogColor),
    fogDensityMul: 1.20, // slight bump for everything at night
    sunCol: 0x6a6878,    // generic dim cool-grey
    ambientCol: _autoDeriveNight(daySkyCol),
  };
}

// Stash day/night refs on a scene at build time. Called from buildVillage,
// buildWildernessZone, buildTown after their lights are constructed.
//   scene  — THREE.Scene
//   refs   — {sun, ambient, hemi, fog} (all THREE objects)
//   day    — {skyCol, fogColor, fogDensity, sunCol, sunInt, ambientCol,
//             ambientInt, hemiInt} — captured at build time
//   region — string (e.g. 'coastal', 'wastes') or null
//   isSettlement — true for village/town builds
function instrumentSceneForDayNight(scene, refs, day, region, isSettlement){
  const night = resolveNightPalette({region, isSettlement, daySkyCol:day.skyCol, dayFogColor:day.fogColor});
  scene.userData.dayNight = {
    sun: refs.sun, ambient: refs.ambient, hemi: refs.hemi, fog: refs.fog,
    day, night,
    isLocked: false,
    _lastApplied: -1, // dirty flag — applies once on first tick, then per change
  };
}

// Linear color interpolation between two THREE.Color values into a target.
// Avoids allocating new Color objects per tick.
const _dnTmpDay = new THREE.Color();
const _dnTmpNight = new THREE.Color();
function _lerpColorInto(target, dayHex, nightHex, t){
  _dnTmpDay.setHex(dayHex);
  _dnTmpNight.setHex(nightHex);
  target.r = _dnTmpDay.r * (1-t) + _dnTmpNight.r * t;
  target.g = _dnTmpDay.g * (1-t) + _dnTmpNight.g * t;
  target.b = _dnTmpDay.b * (1-t) + _dnTmpNight.b * t;
}

// Returns a 0..1 "night-ness" value based on gameHour().
//   hours 7-17  → 0.0 (full day)
//   hours 5-7   → smoothstep ramp 1.0 → 0.0 (dawn, night fading out)
//   hours 17-19 → smoothstep ramp 0.0 → 1.0 (dusk, night fading in)
//   hours 19-5  → 1.0 (full night)
// v61eb: ramps changed from linear to smoothstep (3t² − 2t³). Linear made
// the boundaries of dawn/dusk visible as a noticeable inflection — the
// world would suddenly start brightening at exactly h=5 and stop at
// h=7. Smoothstep eases in and out at both ends, so the transitions
// land softer and feel more like an actual sunrise/sunset.
function _nightFactor(){
  const h = gameHour();
  if(h >= 7 && h < 17) return 0;
  if(h >= 5 && h < 7) { const u = (h - 5) / 2; const e = u*u*(3 - 2*u); return 1 - e; } // dawn smoothstep
  if(h >= 17 && h < 19) { const u = (h - 17) / 2; return u*u*(3 - 2*u); }                // dusk smoothstep
  return 1; // 19-24, 0-5
}

// Apply day/night lighting to the active outdoor scene. Called from the
// main loop, throttled to 1Hz via _dnLastTickT. No-op for non-outdoor
// scenes (dungeons, interiors don't see sky).
let _dnLastTickT = 0;
let _dnLastNightFactor = -1;
function applyDayNightLighting(now){
  if(now - _dnLastTickT < 1.0) return;
  _dnLastTickT = now;
  // v61e9 — piggyback NPC retreat tick on the same 1Hz throttle.
  // Cheap iteration over the active settlement NPC array; runs even
  // when lighting interpolator early-outs because retreat needs to
  // catch the hour-19 / hour-6 boundary even on stable night/day.
  if(typeof tickNPCRetreat === 'function') tickNPCRetreat();
  // Resolve active outdoor scene. For overworld (Ashenmoor) we have to
  // pick between owScene and owBurnedScene per ashenmoorBurned flag
  // (mirrors the _owActiveScene pattern in the main loop). For everything
  // else, ZONE_BUILDERS[id].sceneGet() returns the live scene object —
  // works for hearthwick, ironhaven, forest, bealach_south, AND every
  // placeholder zone registered via registerPlaceholderZone().
  let sc = null;
  if(activeZoneId === 'overworld'){
    sc = (worldState.ashenmoorBurned && owBurnedScene) ? owBurnedScene : owScene;
  } else if(typeof ZONE_BUILDERS !== 'undefined' && ZONE_BUILDERS[activeZoneId] && ZONE_BUILDERS[activeZoneId].sceneGet){
    sc = ZONE_BUILDERS[activeZoneId].sceneGet();
  }
  if(!sc || !sc.userData || !sc.userData.dayNight) return;
  const dn = sc.userData.dayNight;
  if(dn.isLocked) return; // burned Ashenmoor — visuals frozen
  const t = _nightFactor();
  // Cheap early-out: night factor unchanged AND already applied once.
  if(Math.abs(t - dn._lastApplied) < 0.01 && dn._lastApplied >= 0) return;
  dn._lastApplied = t;
  _dnLastNightFactor = t;
  // Sky / background.
  if(sc.background && sc.background.isColor){
    _lerpColorInto(sc.background, dn.day.skyCol, dn.night.skyCol, t);
  }
  // v61e8 — skyRing material tint. The skyRing is a giant cylinder mesh
  // with a hardcoded day-sky canvas texture (gradient + clouds + distant
  // mountain silhouettes), used as a "fake background" to fill the upper
  // hemisphere where scene.background's flat color geometrically can't
  // reach. Without tinting, the day canvas shows through at night as a
  // bright wedge against the night-blue background. We multiply the
  // material's .color from white (day, no tint, canvas shows as drawn)
  // toward the region's night skyCol at full night. Result: at night
  // the canvas reads as silhouettes-and-clouds darkly tinted to match
  // the region (Wastes near-black, Carraig Mór moonlit silver-blue,
  // auto-derived for the rest). Same per-region night palette philosophy
  // the rest of the interpolator uses.
  if(sc.userData.skyRingMat && sc.userData.skyRingMat.color){
    _lerpColorInto(sc.userData.skyRingMat.color, 0xffffff, dn.night.skyCol, t);
  }
  // Fog color + density. Density lerps against night.fogDensityMul × day.
  if(dn.fog){
    _lerpColorInto(dn.fog.color, dn.day.fogColor, dn.night.fogColor, t);
    // v80 S145 — in the open world the world module's atmosphere() owns fog density (biome blend ×
    // weather × altitude). This authored day/night curve was overwriting it every frame, which is why
    // 'fog' never thickened: it was being reset to the zone's clear-day value.
    const _worldOwnsFog=(typeof activeZoneId!=='undefined'&&activeZoneId==='world');
    if(dn.fog.density != null && !_worldOwnsFog){
      const nightDensity = dn.day.fogDensity * dn.night.fogDensityMul;
      dn.fog.density = dn.day.fogDensity * (1-t) + nightDensity * t;
    }
  }
  // Sun light: color lerps to cool/silver, intensity drops to ~20% at night.
  if(dn.sun){
    _lerpColorInto(dn.sun.color, dn.day.sunCol, dn.night.sunCol, t);
    dn.sun.intensity = dn.day.sunInt * (1-t) + dn.day.sunInt * 0.20 * t;
  }
  // Ambient: color lerps to night palette, intensity drops to ~30%.
  if(dn.ambient){
    _lerpColorInto(dn.ambient.color, dn.day.ambientCol, dn.night.ambientCol, t);
    dn.ambient.intensity = dn.day.ambientInt * (1-t) + dn.day.ambientInt * 0.30 * t;
  }
  // Hemisphere: drop intensity proportionally; color stays as-is (the
  // top/bottom split is doing region-specific work and shouldn't be
  // muddied by a generic night-shift).
  if(dn.hemi){
    dn.hemi.intensity = dn.day.hemiInt * (1-t) + dn.day.hemiInt * 0.35 * t;
  }
  // Sundial glyph reads gameTimeOfDay() directly; no need to push from here.
}

// ─────────────────────────────────────────────────────────────────────
// v61e9 — Day/Night Session C: spawn modulation, NPC retreat, respawn.
//
// Three subsystems shipping together because they're mutually dependent
// (you can't have density-modulation without a respawn trigger or the
// world goes static-cleared after one pass; you can't have retreat
// without a wait mechanic or the player gets stranded).
//
// Subsystems:
//   1. Wait button + modal — universal time-pass affordance, used by
//      both player flow and respawn cycles.
//   2. Spawn density multiplier (1.0 / 1.3 / 1.5 by gameHour) +
//      nightOnly/duskOnly filter flags + respawn:false flags on enemy
//      spawn entries. Multiplier rolls at zone-build OR zone-re-roll
//      time; round-up rounding (1.5× of 2 = 3).
//   3. Per-zone respawn — zones track lastSpawnedAt in worldState;
//      24-in-game-hour threshold; re-roll fires on zone re-entry.
//      Subtle "the wilds have stirred" log line on first re-entry
//      after a respawn.
//   4. Settlement NPC retreat — post-Q7 only. mesh.visible flip
//      at hour-19 / hour-6 boundaries. retreated NPCs filtered from
//      talkNPC; quest markers reroute through findNPCPos's existing
//      indoors:true branch.
// ─────────────────────────────────────────────────────────────────────

// Spawn density multiplier by current time-of-day. Round-up means 1.5×
// of 2 enemies = 3 (always feels like a bump for small groups).
function spawnDensityMultiplier(){
  const h = (typeof gameHour === 'function') ? gameHour() : 12;
  // Day window 7-17 (full daylight)
  if(h >= 7 && h < 17) return 1.0;
  // Night window 19-5 (full night)
  if(h >= 19 || h < 5) return 1.5;
  // Dusk/dawn windows 5-7 / 17-19
  return 1.3;
}

// Round-up multiplier for an integer count.
function _scaleSpawnCount(baseCount){
  return Math.ceil(baseCount * spawnDensityMultiplier());
}

// Filter a list of spawn entries against current time-of-day. Each
// entry can carry { nightOnly:true, duskOnly:true, dayOnly:true }
// flags; entries without flags spawn at all times. No flag = "always".
function filterSpawnEntriesByTime(entries){
  if(!entries || !entries.length) return entries || [];
  const h = (typeof gameHour === 'function') ? gameHour() : 12;
  const isNight = (h >= 19 || h < 5);
  const isDusk = (h >= 5 && h < 7) || (h >= 17 && h < 19);
  const isDay = (h >= 7 && h < 17);
  return entries.filter(e=>{
    if(e.nightOnly && !isNight) return false;
    if(e.duskOnly && !isDusk) return false;
    if(e.dayOnly && !isDay) return false;
    return true;
  });
}

// Per-zone respawn tracking. Stored on worldState so it persists in
// the save (same free-ride trick Session A used for gameTimeMinutes).
// Map: zoneId → gameTimeMinutes-when-last-spawned. Initialized lazily.
function _ensureRespawnTable(){
  if(!worldState.zoneSpawnT) worldState.zoneSpawnT = {};
  return worldState.zoneSpawnT;
}

const ZONE_RESPAWN_THRESHOLD_HOURS = 24; // one full in-game day
function _shouldRespawnZone(zoneId){
  const tbl = _ensureRespawnTable();
  const last = tbl[zoneId];
  if(last == null) return false; // never spawned before — first build, not a respawn
  // Account for clock wrap. gameTimeMinutes is mod 1440; we track total
  // elapsed game-minutes via a separate counter that doesn't wrap.
  const nowAbs = worldState.gameTimeAbsMinutes || 0;
  return (nowAbs - last) >= (ZONE_RESPAWN_THRESHOLD_HOURS * 60);
}
function _markZoneSpawned(zoneId){
  const tbl = _ensureRespawnTable();
  tbl[zoneId] = worldState.gameTimeAbsMinutes || 0;
}

// Wait button + modal. Universal time-pass affordance. Calls forceTime
// with a fade. Disabled in combat / dungeons / open UI.
function _canWait(){
  // Block in dungeons. S2527 — a room (an inn, a house: lid 'int_<house>') is not one; the wait was refused there by this line alone, with the dungeon's words
  if(lid !== 'overworld' && !(typeof isInterior==='function' && isInterior())) return {ok:false, reason:'You cannot pass time in a dungeon.'};
  // S1112 — on watch on the spire (the draft's §4 line); asked before the enemies, which stand on the roof with you
  if(typeof WORLD!=='undefined'&&WORLD.onWatch&&WORLD.onWatch()) return {ok:false, reason:'Not on watch.'};
  // Block during combat — any non-dead enemy aggroed within 20m.
  const inCombat = ZE && ZE.some(e=>e && !e.dead && !e.locked && (!e.wild||e.angry) && Math.hypot(px-e.x,pz-e.z)<20); /* S1707 — a grazing deer is no foe */
  if(inCombat) return {ok:false, reason:'You cannot pass time while enemies are near.'};
  // Block while a UI modal is open (dialog, shop, inventory etc).
  /* S2516 — the dialogue shows #dlg as 'block', never 'flex', so this read nothing and the HUD's wait button passed time mid-conversation; read the dialogue's own flag */
  if(typeof dlgOpen!=='undefined' && dlgOpen) return {ok:false, reason:''};
  return {ok:true};
}

function openWaitMenu(){
  const can = _canWait();
  if(!can.ok){
    if(can.reason) showMsg(can.reason, '#a89060');
    return;
  }
  openRestSlip('wait', restMarkMin(6)); // S532 — the rest slip (#142 A): waiting by any number of hours, the five times as marks
}
function closeWaitMenu(){
  if(typeof sleepOpen!=='undefined' && sleepOpen && restSlip.mode==='wait') closeSleepUI();
}

// Pass time to a target hour. Wraps day if target < current.
// Uses doFade for the screen transition. Does NOT restore HP/mana/
// stamina — that's safehouse-sleep's privilege. Also advances the
// absolute clock counter so respawn checks see the elapsed time.
function passTimeToHour(targetHour){
  const curHour = (worldState.gameTimeMinutes || 0) / 60;
  let elapsedHours = targetHour - curHour;
  if(elapsedHours <= 0) elapsedHours += 24; // wrap to next day
  passTimeMinutes(Math.round(elapsedHours * 60));
}
// S532 — pass any number of minutes (the rest slip's waiting); passTimeToHour is the five marks' old way in
function passTimeMinutes(elapsedMins){
  closeWaitMenu();
  const can = _canWait();
  if(!can.ok){
    if(can.reason) showMsg(can.reason, '#a89060');
    return;
  }
  elapsedMins = Math.max(1, Math.min(1440, Math.round(elapsedMins)));
  const curMins = worldState.gameTimeMinutes || 0;
  const targetHour = ((curMins + elapsedMins) % 1440) / 60;
  if(typeof doFade !== 'function'){
    // Fallback path — direct apply. Should never be reached in practice.
    worldState.gameTimeMinutes = (curMins + elapsedMins) % 1440;
    worldState.gameTimeAbsMinutes = (worldState.gameTimeAbsMinutes||0) + elapsedMins;
    return;
  }
  doFade(()=>{
    worldState.gameTimeMinutes = (curMins + elapsedMins) % 1440;
    worldState.gameTimeAbsMinutes = (worldState.gameTimeAbsMinutes||0) + elapsedMins;
    if(typeof updateHUD==='function') updateHUD();
    if(typeof saveGame==='function') saveGame();
    showMsg(`Time passes — ${_hourLabel(targetHour)}.`, '#c8b896');
  });
}
function _hourLabel(h){
  if(h===6) return 'dawn';
  if(h===8) return 'morning';
  if(h===12) return 'noon';
  if(h===18) return 'dusk';
  if(h===20) return 'night';
  return restClock(h); // S532 — any minute now, not only the five times
}

// ── NPC retreat ──────────────────────────────────────────────────────
//
// At night (hour ≥ 19 or hour < 6) AND post-Q7 (worldState.commissioned),
// settlement NPCs flip mesh+dot visibility off. retreated NPCs are
// filtered from talkNPC; quest markers reroute through findNPCPos's
// existing indoors:true branch (which already handles "NPC is in their
// keeper-house" — at night, every NPC reads as in-house even without
// a literal keeper assignment).
//
// Wilderness NPCs (Áine etc.) are exempt — they're outdoor characters
// by lore. Pre-Q7 retreat is also disabled: Q1-Q6 stay unbothered.
function _shouldNPCsRetreat(){
  if(!worldState || !worldState.commissioned) return false;
  const h = (typeof gameHour === 'function') ? gameHour() : 12;
  return (h >= 19 || h < 6);
}
function _isSettlementZone(zoneId){
  // Mirrors the buildVillage/buildTown isSettlement flag passed to
  // instrumentSceneForDayNight. Hardcoded list — every settlement
  // zone in the game.
  return zoneId === 'overworld' || zoneId === 'hearthwick' || zoneId === 'ironhaven';
}
// Apply current retreat state to an NPC array. Called on zone entry
// AND from the per-second day/night tick (so 18:55 → 19:05 hides NPCs
// live without leaving the settlement).
function _applyRetreatToZone(zoneId, npcs){
  if(!npcs || !npcs.length) return;
  if(!_isSettlementZone(zoneId)){
    // Non-settlement zone — make sure no NPCs are stuck retreated
    // (defensive — shouldn't happen but cheap to guard).
    npcs.forEach(n=>{
      if(n._retreated){ n._retreated = false; if(n.g) n.g.visible = true; if(n.dot) n.dot.visible = true; }
    });
    return;
  }
  const retreating = _shouldNPCsRetreat();
  npcs.forEach(n=>{
    if(retreating && !n._retreated){
      n._retreated = true;
      if(n.g) n.g.visible = false;
      if(n.dot) n.dot.visible = false;
    } else if(!retreating && n._retreated){
      n._retreated = false;
      if(n.g) n.g.visible = true;
      // Note: n.dot is a quest marker dot; its visibility is also
      // managed by the quest system. Restoring to true here is the
      // right default; the quest tick will re-flip to false next
      // frame for NPCs without active quest markers.
      if(n.dot) n.dot.visible = true;
    }
  });
}
// Resolve the active settlement zone's NPC array. Returns null for
// non-settlement zones.
function _activeSettlementNPCs(){
  if(activeZoneId === 'overworld') return (typeof OW_NPCS !== 'undefined') ? OW_NPCS : null;
  if(activeZoneId === 'hearthwick') return (typeof HEARTHWICK_NPCS !== 'undefined') ? HEARTHWICK_NPCS : null;
  if(activeZoneId === 'ironhaven') return (typeof IRONHAVEN_NPCS !== 'undefined') ? IRONHAVEN_NPCS : null;
  return null;
}
// Per-tick retreat update — called from applyDayNightLighting (1Hz throttle).
// Cheaper to piggyback on that timer than add another.
function tickNPCRetreat(){
  const npcs = _activeSettlementNPCs();
  if(!npcs) return;
  _applyRetreatToZone(activeZoneId, npcs);
}

// ── Respawn ──────────────────────────────────────────────────────────
//
// Re-rolls a zone's enemy roster from its cfg.enemies spec. Removes
// existing enemies (except bosses + respawn:false) from both the ZE
// array and the THREE scene, then re-runs the spawn loop with current
// time-of-day for the multiplier and nightOnly/duskOnly filters.
//
// Called from goToZone on entry, AFTER the scene exists, IF the zone's
// last-spawned timestamp is older than the threshold.
function respawnZoneEnemies(zoneId){
  // Resolve the zone's enemy array. Mirrors the goToZone resolution.
  const z = ZONES[zoneId];
  if(!z || !z.enemies) return false;
  const zScene = ZONE_BUILDERS[zoneId] && ZONE_BUILDERS[zoneId].sceneGet && ZONE_BUILDERS[zoneId].sceneGet();
  if(!zScene) return false;
  // Resolve the cfg used at original build time. Per-zone configs live
  // in zoneCfg field (set by registerPlaceholderZone) or hand-built
  // configs (BEALACH_SOUTH_CONFIG etc). Fall back to z._cfg if present.
  const cfg = z._cfg;
  if(!cfg || !cfg.enemies) return false; // no respawnable spec, nothing to do
  // Remove old respawnable enemies — keep bosses + flagged-permanent.
  // Permanent entries are tracked by setting e._noRespawn=true at build
  // time on entries from groups with respawn:false.
  for(let i = z.enemies.length - 1; i >= 0; i--){
    const e = z.enemies[i];
    if(!e) continue;
    if(e.isBoss) continue;
    if(e._noRespawn) continue;
    // Remove mesh from scene.
    if(e.mesh && e.mesh.parent) e.mesh.parent.remove(e.mesh);
    if(e.hpFg && e.hpFg.parent) e.hpFg.parent.remove(e.hpFg);
    if(e.hpBg && e.hpBg.parent) e.hpBg.parent.remove(e.hpBg);
    z.enemies.splice(i, 1);
  }
  // Re-roll spawns. Mark the cfg as a respawn build so the spawn loop
  // can filter respawn:false entries. We push directly into z.enemies
  // since the wilderness builder uses cfg.enemiesArr alias to the same
  // reference. To keep this self-contained (no dependency on which
  // builder originally ran), emit via a local mini-builder that
  // mirrors the spawn loop in buildWildernessZone.
  const filteredBase = (typeof filterSpawnEntriesByTime === 'function')
    ? filterSpawnEntriesByTime(cfg.enemies)
    : cfg.enemies;
  const filtered = filteredBase.filter(g => g.respawn !== false);
  // Resolve the appropriate sol array (collision/static-occluder list).
  const sol = z.sol || cfg.sol || [];
  filtered.forEach(group=>{
    if(!kindAllowed(group.name, zoneTier(zoneId))) return; /* S1059 — the kind's least tier, not your level (enemies by place) */
    const basePos = group.pos || [];
    const targetCount = (typeof _scaleSpawnCount === 'function') ? _scaleSpawnCount(basePos.length) : basePos.length;
    for(let i=0; i<targetCount; i++){
      const fid = legacyFoeId(zoneId, cfg.enemies, group, i); // S543 — the same id, spot and variant as the first build gave it
      let ex, ez;
      if(i < basePos.length){
        [ex, ez] = basePos[i];
      } else {
        const [bx, bz] = basePos[i % basePos.length], pr = seededRng('place', fid);
        ex = bx + (pr()*2-1)*4;
        ez = bz + (pr()*2-1)*4;
      }
      if(typeof buildZoneEnemy === 'function'){
        const e = keyFoe(buildZoneEnemy(zScene, sol, ex, ez, group.name, pickVariant(group.name, tierLevel(zoneTier(zoneId)), 'normal', seededRng('variant', fid)), {tier:zoneTier(zoneId)}), fid); /* S1034 — the zone's tier (#373 A) */
        if(group.respawn === false && e) e._noRespawn = true;
        z.enemies.push(e);
      }
    }
  });
  _markZoneSpawned(zoneId);
  return true;
}

// Check + maybe-fire respawn for the zone the player is entering.
// Returns true if a respawn fired (caller may want to log).
function checkZoneRespawn(zoneId){
  if(!_shouldRespawnZone(zoneId)) return false;
  const did = respawnZoneEnemies(zoneId);
  if(did){
    // v61e9 — subtle "the wilds have stirred" flavor on first re-entry
    // after respawn. Tells the player the system exists without being
    // intrusive. Settlement zones get a different line — the game-time
    // passage matters there too (NPCs may have retreated/returned),
    // but "the wilds have stirred" doesn't fit Hearthwick.
    if(typeof addLog === 'function'){
      if(_isSettlementZone(zoneId)) addLog('⏳','Time has passed.');
      else addLog('🌒','The wilds have stirred.');
    }
  }
  return did;
}

// S624 — the fort cot E reaches: within 1.3, and nearer you than the way out (the cot stands one cell from the door, and the door's cell said *leave* while E opened the cot).
function fortCotNear(){
  if(typeof D_BEDS==='undefined')return null;
  const bd=D_BEDS.find(b=>b.floor===currentFloor&&Math.hypot(px-b.x,pz-b.z)<TOUCH);if(!bd)return null;
  if(currentFloor===1){const de=Math.hypot(px-dAt(dEntranceX),pz-dAt(dEntranceZ));if(de<TOUCH&&de<=Math.hypot(px-bd.x,pz-bd.z))return null;}
  return bd;
}
// S798 — the room's keeper or resident answers E wherever the prompt says so (within 3.2 with the crosshair on them, 90-main.js's
// nearKeeper), and within 2.2 as before without aiming. E reached only 2.2, so from 2.2 to 3.2 the prompt promised what E did not.
function keeperAimed(){return !!(intNPCMesh&&Math.hypot(px-intNPCPos.x,pz-intNPCPos.z)<3.2&&Math.abs(jumpY)<1.2&&aimAt({g:intNPCMesh},3.6));}
// S905 (F2a) — a person under the crosshair (the keeper, or a guest within talking reach) wins over a door that is only near, as a
// bed does (S650): in a room of true size the door's 1.6 by 3.2 reaches the people waiting by it (the coaching inn's driver)
function personAimedIn(){return keeperAimed()||!!(typeof INT_NPCS!=='undefined'&&INT_NPCS.some(n=>Math.hypot(px-n.g.position.x,pz-n.g.position.z)<2.2&&Math.abs(jumpY-n.g.position.y)<1.2&&aimAt(n,3.6)));}
function keeperInReach(){return !!(intNPCMesh&&Math.abs(jumpY)<1.2&&(Math.hypot(px-intNPCPos.x,pz-intNPCPos.z)<2.2||keeperAimed()));}
// S1390 — a world door is taken only from the ground it stands on: on the spire's roof by its south parapet the tower's door is
// 4.8 m away across and 39 m below, and E took it in place of the stone (the quest writer's note, backlog A). Three metres is over
// any jump or step and under a storey.
function doorAtFeet(h){if(activeZoneId!=='world'||h.doorX==null)return true;return Math.abs(jumpY-activeTerrainH(h.doorX,h.doorZ))<3;}
function interact(){
  if(typeof mountInteract==='function'&&mountInteract())return; /* S2989 — E mounts the beast you face, and dismounts (10-player.js) */
  if(lid==='overworld'){
    // Zone gates — highest priority after portals
    const activeGates=ZONES[activeZoneId]?ZONES[activeZoneId].gates:ASHENMOOR_GATES;
    const nearGate=activeGates.find(g=>Math.hypot(px-g.x,pz-g.z)<1.8);
    if(nearGate){
      // v61d7: gate guards — a gate may be conditionally blocked.
      // 'tide' (v61d7, reframed v61ew): Carraig Mór ↔ Inis Rua ferry.
      // The strait runs too rough for the ferry at high tide; it crosses
      // only when the tide is out. Mechanically identical to the prior
      // "causeway submerged" framing — the guard predicate (!isTideOut)
      // is unchanged. The fiction is now boat-not-bridge; the strait
      // stays canon, the rhythm (twice a day) stays canon.
      // 'commission' (v61d9): royal-network spokes, gated by the Q7 commission.
      if(nearGate.guard==='tide' && !isTideOut()){
        showMsg('The strait is too rough for the ferry. The tide rises and falls — try again later.', '#7a98c0');
        return;
      }
      if(nearGate.guard==='commission' && !worldState.commissioned){
        showMsg(_commissionToast(nearGate.targetZone), '#a89060');
        return;
      }
      goToZone(nearGate.targetZone,nearGate.spawnX,nearGate.spawnZ,nearGate.spawnYaw,nearGate.label);
      return;
    }
    // Dungeon portals — any zone
    const nearPortal=PORTALS.find(p=>Math.hypot(px-p.x,pz-p.z)<2.0);
    if(nearPortal&&typeof erNameSay==='function'&&erNameSay(nearPortal))return; /* S1600 — a name owed at this door is said first, then the door is a door again */
    if(nearPortal&&typeof mouthDoorShut==='function'&&mouthDoorShut(nearPortal))return; /* S3019 — the Mouth lets in only a word at Comprehension */
    if(nearPortal){if(typeof greatRingBack==='function'&&greatRingBack(nearPortal)){greatDoorChoice(nearPortal);return;} /* S1354 — the way back to a great gate's ring */goToDungeon(nearPortal);return;}
    // House doors — Ashenmoor, Hearthwick, or Ironhaven
    if(activeZoneId==='overworld'){
      const nearHouse=HOUSES.find(h=>Math.hypot(px-h.doorX,pz-h.doorZ)<TOUCH);
      if(nearHouse){
        // v61al: destroyed buildings have no interior to enter. Emit a brief
        // flavor line and return. Damaged-but-standing buildings pass through
        // normally to goToInterior.
        if(_houseDestroyed(nearHouse)){
          showMsg(`There's nothing of ${nearHouse.name} left to enter.`, '#a89080');
          return;
        }
        goToInterior(nearHouse);return;
      }
    } else if(activeZoneId==='hearthwick'){
      const nearHWHouse=HEARTHWICK_HOUSES.find(h=>Math.hypot(px-h.doorX,pz-h.doorZ)<TOUCH);
      if(nearHWHouse){goToInterior(nearHWHouse);return;}
    } else if(activeZoneId==='ironhaven'){
      const nearIHHouse=IRONHAVEN_HOUSES.find(h=>Math.hypot(px-h.doorX,pz-h.doorZ)<TOUCH);
      if(nearIHHouse){
        // v61d6 — Safehouse is locked until Caldric grants it. Pre-grant,
        // the door responds with a fixed line in the player's voice rather
        // than silently doing nothing. Post-grant, falls through to normal
        // goToInterior. The same gate is reflected in the proximity prompt
        // text below so the affordance reads as locked from a distance.
        if(nearIHHouse.id==='ih7' && !worldState.safehouseGranted){
          showMsg('Locked. Lord Caldric has the key.','#a89080');
          return;
        }
        goToInterior(nearIHHouse);
        return;
      }
    } else {
      // v61e1: generic per-zone houses lookup. Any zone with a `houses`
      // array on its ZONES entry (currently the new Thorngate / La Porte
      // Grise outposts; future placeholder villages plug in the same way)
      // gets a near-house find without per-zone hardcoded branches.
      const zHouses=(ZONES[activeZoneId]&&ZONES[activeZoneId].houses)||null;
      if(zHouses){
        const nearZH=zHouses.find(h=>!h.byAim&&Math.hypot(px-h.doorX,pz-h.doorZ)<TOUCH&&doorAtFeet(h)); /* S614 — the ship's hatch is entered by the crosshair (WORLD.shipInteract) */
        if(nearZH){
          // S155 — a shop after hours or a home at night is locked: pick it (S142's lock), or come back
          if(typeof spireDoorHeld==='function'&&spireDoorHeld(nearZH)){openDialog(SPIRE_FOLK.sgt.def);return;} /* S1390 — the night sergeant's door: you ask him */
          if(activeZoneId==='world'&&typeof WORLD!=='undefined'&&WORLD.doorLockNow(nearZH)&&!WORLD.doorPicked(nearZH)){if(typeof knockDoor==='function'&&knockDoor(nearZH))return; /* S2650 — E knocks first (#2009 A) */tryLockpick(WORLD.doorLockFor(nearZH));return;}
          goToInterior(nearZH);return;
        }
      }
    }
    if(typeof ringCairnNear==='function'&&ringCairnNear()){ringCairnUse();return;} /* S800 — the Noon Ring's cairn */
    if(typeof townRackNear==='function'&&townRackNear()){openCurePage();return;} /* S2136 — a smith's or a harbour's rack in its yard */
    if(typeof yardRackNear==='function'&&yardRackNear()){yardRackUse();return;} /* S1657 — a Markish yard's staff rack (the spar) */
    if(typeof ringPrompt==='function'&&ringPrompt()){ringUse();return;} /* S1658 — the ladder's ring: its gate (a bout) and its post (the names) */
    if(typeof bellWreckNear==='function'&&bellWreckNear()){bellWreckUse();return;} /* S801 — the Drowned Bell's wreck */
    if(typeof flagstonePrompt==='function'&&flagstonePrompt()){flagstoneUse();return;} /* S1353 — the Ashfeld's flagstone */
    if(typeof spireStonePrompt==='function'&&spireStonePrompt()){spireStoneUse();return;} /* S1387 — the spire's stone */
    if(typeof bladeStoneNear==='function'&&bladeStoneNear()){bladeStoneUse();return;} /* S802 — the Gate-Blade's stone */
    if(typeof towerCellarPrompt==='function'&&towerCellarPrompt()){towerCellarUse();return;}
    if(typeof limeCavePrompt==='function'&&limeCavePrompt()){limeCaveUse();return;} /* S1768 — a limestone cave's mouth */ /* S1765 — a tower house's hatch and the pit behind its bawn */
    if(typeof roadPackTake==='function'&&roadPackTake())return; /* S2301 — a road merchant's pack or a family's handcart (87) */
    if(activeZoneId==='world'&&typeof WORLD!=='undefined'&&WORLD.shipInteract())return; // v80 C — the helm
    // v80 S9 — camp bedrolls in the open world
    if(activeZoneId==='world'&&ZONES.world&&ZONES.world.beds){const bd=ZONES.world.beds.find(b=>Math.hypot(px-b.x,pz-b.z)<TOUCH);if(bd){openSleepUI();return;}}
    // Herb harvest — all zones
    const nearHerb=activeHerbs().find(h=>!h.harvested&&!h._tolled&&Math.hypot(px-h.x,pz-h.z)<TOUCH);
    if(nearHerb){harvestHerb(nearHerb);return;}
    {const sp=specNear();if(sp){specUse(sp);return;}} /* S2160 — a rare specimen: picked open, looked at shut */
    {const pn=pearlNear();if(pn){pearlUse(pn);return;}} /* S2520 — an oyster on its bed */
    {const v=veinNear();if(v){mineVein(v);return;}} /* S1491 — a vein, with a pick */
    {const n=treeNear();if(n&&(chopTool()||(CHOP&&CHOP.t===n.t))){chopTree(n.ch,n.t);return;}} /* S1511 — a tree, with a hatchet */
    if(hasShovel()&&(DIG||clayBankHere())&&digStart())return; /* S2138 — clay from a bank, with a shovel */
    if(fillHere())return; /* S2012 — water B: a well, a river, a lake; the sea answers */
    if(campfireNear()){openCookPage();return;} /* S1525 — a lit fire: its page (the critic's s995: only the bag opened it) */
    if(homeYardAt()){openHousePage();return;} /* S2153 — your house's yard: a fitting stood there, its page */
    // v61ae: Bram's body needs special handling. The standard zone-corpse
    // check below requires items.length>0, which means an already-looted body
    // with empty items becomes NON-interactable. But Bram's body should always
    // show flavor text on approach (and after looting, show a "nothing more
    // remains" variant) — regardless of whether the hammer is still there.
    // Check for bramBody FIRST, before the items.length gate below.
    const nearBram=ZONE_CORPSES.find(c=>c.zone===activeZoneId&&c.bramBody&&Math.hypot(px-c.x,pz-c.z)<1.5);
    if(nearBram){
      // S270 — the quest event fires on every read: read before the Faolchú is down (its prereq), the one-shot flag
      // used to strand the objective, since nothing fired it again.
      if(typeof checkQuestProgress==='function')checkQuestProgress('read_corpse',{corpseId:'bram',zone:'overworld'});
      if(!worldState.bramBodyRead){
        worldState.bramBodyRead = true;
        showMsgLong("He's gone. A goblin's axe is still in his hand. The forge behind him is a ruin.", '#c8a884');
        // v61ae: fire quest event so Q7's Bram objective advances.
        if(typeof checkQuestProgress==='function'){
          checkQuestProgress('read_corpse', {corpseId:'bram', zone:'overworld'});
        }
        // v61al: removed the auto-save here. The flavor text + quest-update
        // popup are the visible state-change signals; the extra saveGame()
        // call was surprising in playtest (player read it as "why did it
        // save when I pressed E to loot?"). Save-on-event should be reserved
        // for completeQuest and major milestones, not per-interact.
        return;
      }
      // Subsequent interacts: if there's still loot, open panel. Otherwise
      // a short prose reminder — keeps the body meaningful to revisit.
      if(nearBram.items && nearBram.items.length>0){
        openLoot(nearBram);
      } else {
        showMsg("Bram is gone. You've taken what there was to take.", '#a89080');
      }
      return;
    }
    // Zone corpse loot — same panel as dungeon corpses, filtered by current zone
    const nearZoneCorpse=ZONE_CORPSES.find(c=>c.zone===activeZoneId&&c.items&&c.items.length&&lookingAt(c)); // v80 — look-at
    if(nearZoneCorpse){
      openLoot(nearZoneCorpse);return;
    }
    // Notice boards — v61b: zone-scoped. Each board carries a `zone` tag at
    // push time, so we filter by `activeZoneId` before the distance check.
    // Previously the unscoped find() could return Ashenmoor's board while
    // the player stood at matching coords in Hearthwick — the 3D mesh lived
    // in owScene (invisible) but the prompt fired with Ashenmoor's title.
    // v61f7-v61f8: Greywatch examines lived here, gating on
    // activeZoneId==='bealach_north_approach' with bespoke positions for
    // a worn gate-pillar carving and a broken interior staircase.
    // v61f9: removed when Greywatch refactored to the procedural-fort
    // model. The walkable interior and the unique-position gate pillar
    // no longer exist as walkable geometry; the fort_door portal handles
    // its own interact. The reusable FORT_EXTERIORS.watchtower builder
    // draws decorative gate-pillars and rubble but they are scenery,
    // not interactable.
    if(typeof isSettlementZone==='function' && isSettlementZone(activeZoneId)){
      // v61em: Salthaven Sea-Folk Shrine — examine prompt with bespoke text.
      // Reuses the notice-board popup DOM (same overlay) so we don't add a
      // new UI surface. Hardcoded position (24,62) matches the shrine mesh
      // in salthaven's detailFn (SW corner, west-harbor flip).
      if(activeZoneId==='salthaven' && Math.hypot(px-24, pz-62)<1.5){
        openNoticeBoard({
          title:'The Sea-Folk Shrine',
          text:"A small open-walled shrine of weather-grey wood, set back from the dock. The platform inside is worn smooth by knees. Coins — copper, mostly, a few silvered — cluster in the offering bowl. Beside them: small carved fish, a button, a scrap of red ribbon. Sailors' luck, paid forward.",
        });
        return;
      }
      // v61ey: Inis Rua — the Mouth (Béal an Domhain). Sea-cave dungeon
      // entrance at the south cliff. Examinable, NOT walkable as a dungeon
      // yet — the cave geometry is set, the WORLD_DUNGEONS hookup waits
      // for the Act II story beat that sends the player in. Position
      // (28, 53) puts the prompt firing when the player stands directly
      // in front of the arch (cave entrance is at z:55-56 in the cliff face).
      if(activeZoneId==='inis_rua' && Math.hypot(px-28, pz-53)<2.0){
        openNoticeBoard({
          title:'The Mouth',
          text:"A sea-cave mouth, low and wide, carved into the cliff at the south end of the island. The tide has been working at it for longer than there have been words for the sea. Inside, the air moves. Not blowing — moving. The sound is not quite a sound.\n\nYou are not ready to go in.",
        });
        return;
      }
      // v61ez: Droichead — the Bridge keystones. Two carved stones at the
      // bridge's midspan, examinable from on-bridge. Position (44, 30) is
      // the bridge midpoint between the two keystones (one at z:28, one
      // at z:32). Lore-canonical "markings that resemble sigils" — the
      // text honors the canon ambiguity (kin to but not the same as).
      if(activeZoneId==='droichead' && Math.hypot(px-44, pz-30)<2.0){
        openNoticeBoard({
          title:'The Keystones',
          text:"Set into the bridge's central span, one on either side, are two large keystones. Their faces are carved — not deeply, but carefully, in lines that catch the eye the way the carvings on certain other stones have caught your eye before. The work is not the same. It is older, perhaps. Or simpler. Or made by a hand that knew only part of the pattern.\n\nWhoever cut them did not sign their work. The river runs beneath the bridge. The bridge holds.",
        });
        return;
      }
      const nearBoard=OW_NOTICE_BOARDS.find(b=>b.zone===activeZoneId&&Math.hypot(px-b.x,pz-b.z)<TOUCH);
      if(nearBoard){openNoticeBoard(nearBoard);return;}
    }
    talkNPC();return;
  }
  if(lid&&isInterior()){
    // Exit — threshold based on room depth by type
    // v61d4 — added safehouse:8.
    const _intDx={weapon:10,armor:10,potion:9,misc:9,inn:11,church:16,castle:22,safehouse:8};
    const _roomD=currentHouse?(currentHouse._roomD||_intDx[currentHouse.type||'misc']||9):9; // v80 S10 — generated rooms carry their depth
    if(intExitZ(currentHouse,pz,_roomD)&&Math.abs(px-intDoorX(currentHouse))<((currentHouse&&currentHouse._exitW)||1.6)&&jumpY<.6&&!personAimedIn()){exitInterior();return;} // v80 S13 — the door, not the whole back wall
    if(typeof WORLD!=='undefined'&&WORLD.interiorTalk())return; // v80 S12 — guild members
    { // v80 S10 — any bed: rest (and take a banked level)
      if(typeof WORLD!=='undefined'&&WORLD.hatchInteract())return; // v80 — cellar hatch
      if(typeof WORLD!=='undefined'&&WORLD.boxInteract())return; // S155 — the strongbox, the home's chest
      if(typeof WORLD!=='undefined'&&WORLD.lootInteract())return; // v80 — tower chest
      if(typeof WORLD!=='undefined'&&WORLD.shelfInteract())return; // S1121 — a book from a shelf
      if(typeof WORLD!=='undefined'&&WORLD.guestInteract())return; // v80 — Cill an Aoi
      const bd=intBedTarget(); /* S645 — in range and under the crosshair */
      // S650 — a bed under the crosshair that offers rest wins over a door that is only near (the door is still found by nearness); the prompt in 90-main.js reads the same test
      const bdWins=!!bd&&(typeof WORLD==='undefined'||!!WORLD.bedPrompt(bd));
      if(!bdWins&&typeof WORLD!=='undefined'&&WORLD.intDoorInteract())return; // v80 S143 — the door in the doorway
      if(!bdWins&&nearBarberChair()){openBarberChair(INT_CHAIR.house);return;} // S561 — the barber's chair
      if(bd){if(typeof WORLD!=='undefined'&&WORLD.bedInteract(bd))return;openSleepUI();return;}
    }
    // v61d4 — Safehouse interactables. Stash chest opens the deposit/withdraw
    // panel, bed triggers a fade-rest that fully restores HP/mana/stamina.
    // Tighter proximity radius (1.4u) than the NPC dialog check (2.2u) so
    // the player has to deliberately stand at the object — there's no risk
    // of one masking the other given they're on opposite walls of the
    // safehouse, but the tighter check means accidental triggers from
    // walking past don't fire.
    if(stashAimed()){ /* S656 — under the crosshair */
      openStash();
      return;
    }
    if(benchNear()){openBenchPage();return;} /* S1527 — the cabin's bench */
    if(chartHoldNear()){chartRead();return;} /* S1880 — her chart table */
    if(intBedPos && !INT_BEDS.length && Math.hypot(px-intBedPos.x,pz-intBedPos.z)<TOUCH && bedAimed(intBedPos)){ // v80 S11 — generated rooms use INT_BEDS (height-aware)
      openSleepUI();
      return;
    }
    if(greatForgeNear()&&!personAimedIn()){openForgePage();return;} /* S2562 — the keep's great forge, at its corner */
    if(stillNear()&&!keeperAimed()){openBrewPage();return;} /* S2560 — a drawn apothecary's still: at it, E works it unless you look at the keeper */
    // Shopkeeper — open dialog first
    if(keeperInReach()){ // v80 S13 — same floor only; S798 — wherever the prompt shows, too
      if(typeof sleeperAsleep==='function'&&sleeperAsleep())wakeSleeper(intNPCMesh,true); /* S739 — E wakes a sleeper, who then talks */
      dlgWokenLine=(typeof wokenGreetNow==='function')?wokenGreetNow():null; /* S770 — woken in the night, she says so first (#255) */
      const keeper=currentHouse?currentHouse.keeper:'';
      // v61ad: prefer SHOP_DIALOG_BURNED[keeper] when Ashenmoor has burned.
      // Currently only Edna has a burned-variant dialog (she's the sole
      // remaining keeper in the ruins). Falls through to normal lookup for
      // any other house interior (and in Ironhaven where ashenmoorBurned is
      // narratively true but the UI hasn't changed).
      const _burned = worldState.ashenmoorBurned && (activeZoneId==='overworld'||(activeZoneId==='world'&&currentHouse&&currentHouse.siteId==='ashenmoor')); // S269 — and in the world's Ashenmoor
      const dlgData=(_burned && typeof SHOP_DIALOG_BURNED!=='undefined' && SHOP_DIALOG_BURNED[keeper])
                   ||SHOP_DIALOG[keeper]||IRONHAVEN_DIALOG[keeper];
      if(dlgData){const extra=(currentHouse&&currentHouse.type==='inn'&&currentHouse.dlg&&currentHouse.dlg._extra)?currentHouse.dlg._extra.filter(t=>/bed for the night/.test(t.label)):[];openDialog({...dlgData,name:keeper,topics:[...extra,...(dlgData.topics||[])]});} // v80 — the innkeeper lets rooms, authored or not
      else if(currentHouse&&currentHouse.dlg){openDialog(currentHouse.dlg);} // v80 — residences talk, they don't trade
      else{dlgWokenLine=null;openShop();}
      return;
    }
    if(homeHere()){openHousePage();return;} /* S2137 — your house: nothing else in reach, its page */
    return;
  }
  {const ss=typeof slideStoneNear==='function'&&slideStoneNear();if(ss){slideStonePress(ss);return;}} /* S2409 — a sliding wall's pale stone (68-dungeon-misc.js) */
  {const sl=typeof stairSlabNear==='function'&&hasPick()&&stairSlabNear();if(sl){stairPry(sl);return;}} /* S2416 — a hollow slab, with a pick (68-dungeon-misc.js) */
  {const sw=typeof sluiceWheelNear==='function'&&sluiceWheelNear();if(sw){sluiceGrip(sw);return;}} /* S2417 — a sluice's wheel, turned while E is held (68-dungeon-misc.js) */
  {const lv=typeof liftLeverNear==='function'&&liftLeverNear();if(lv){liftGrip(lv);return;}} /* S2418 — a lift's lever, wound while E is held (68-dungeon-misc.js) */
  {const sl=typeof scriptLintelNear==='function'&&scriptLintelNear();if(sl){scriptE(sl);return;}} /* S2423 — the plates' lintel, its script read (68-dungeon-misc.js) */
  if(typeof mouthNear==='function'&&mouthNear()){mouthTouch();return;} /* S3019 — the Mouth's carving */
  if(typeof knotNear==='function'&&knotNear()){knotUse();return;} /* S1346 — a great gate's knot */
  {const gc=typeof gateCacheNear==='function'&&gateCacheNear();if(gc){openCache(gc.seed);return;}} /* S2469 — the keep's cache, opened (68-dungeon-misc.js) */
  if(typeof gateAltarNear==='function'){const a=gateAltarNear();if(a){takeArc(a.seed);return;}const gv=gateVeinNear();if(gv){gateMine(gv);return;}} /* S2371 — a keep's arc and its crystal (68-dungeon-misc.js) */
  if(typeof shuttleNear==='function'&&shuttleNear()){shuttleTake();return;} /* S797 — the Shuttle, in its gate's deepest room */
  if(typeof varekListNear==='function'&&varekListNear()){varekListTake();return;} /* S2174 — the worn paper in the crypt */
  if(typeof cloakDenNear==='function'&&cloakDenNear()){cloakDenTake();return;} /* S992 — the cloak, from under its sleeping master */
  {const cg=typeof caverglowNear==='function'&&caverglowNear();if(cg){pickCaverglow(cg);return;}} /* S1896 — Caverglow on a lair's wall */
  // Sigil touch — floor 2 only, closer range than most interactables
  const nearSig=SIGILS.find(s=>s.floor===currentFloor && Math.hypot(px-s.x,pz-s.z)<TOUCH); /* S1670 — F2b's touch, 1.6 m, for every E in a dungeon (was 1.1 to 1.5 by thing) */
  if(nearSig){touchSigil(nearSig);return;}
  // corpse loot — opens panel. .looted remains for the 60s age-out despawn, independent of item state.
  const nearCorpse=CORPSES.find(c=>!c.looted&&c.items&&c.items.length&&lookingAt(c)); // v80 — look-at
  if(nearCorpse){ openLoot(nearCorpse); return; }
  // v61d5 — Disguised mimic E-press. Caught BEFORE the chest-find below
  // because a disguised mimic and a real chest both pass that find's
  // proximity check (mimic mesh is the same chest geometry). Without
  // this branch the chest-find could open a phantom loot panel on top
  // of the disguised entity. revealMimic flips e.disguised = false,
  // shows teeth/eyes, plays the cry, and starts the burst telegraph.
  // The actual burst hit lands when the telegraph resolves — block-able.
  const mim=ENEMIES.find(en=>!en.dead&&en.disguised&&en.floor===currentFloor&&Math.hypot(px-en.x,pz-en.z)<TOUCH);
  if(mim){ revealMimic(mim); return; }
  // chest — opens panel. Finds any chest on this floor in range whose items aren't exhausted OR hasn't been opened yet
  // (empty-on-spawn chests still show panel once so the "oh, empty" reveal happens).
  const ch=CHESTS.find(c=>c.floor===currentFloor&&lookingAt(c)&&(!c.opened||c.items.length>0)); // v80 — look-at
  if(ch){ if(ch.secret!=null){takeSecret(ch.secret);return;} /* S2405 — a seal's chest (68-dungeon-misc.js) */ if(ch.coffer!=null){openCoffer(ch);return;} if(ch.delver!=null){lootDelver(ch);return;} if(ch.locked){tryLockpick(ch);return;} openLoot(ch); return; } /* S2370 — a gate's coffer opens to its read carving (68-dungeon-misc.js) */ // S150 — a locked chest is picked first
  // barrel — same pattern as chests. v61g7: radius 1.0 → 1.1 for the larger
  // v61g7 container meshes (0.5u footprint vs the old 0.3u).
  if(fortCotNear()){openSleepUI();return;} // v80 S9 — fort cots; S624 — the exit wins when it is nearer
  if(dunForgeNear()){openForgePage();return;} /* S1514 — a fort armoury's smelter is a forge */
  const br=BARRELS.find(b=>b.floor===currentFloor&&lookingAt(b,2.6)&&(!b.opened||b.items.length>0)); // v80 — look-at
  if(br){ openLoot(br); return; }
  // exit via entrance cell (floor 1 only)
  if(currentFloor===1&&Math.hypot(px-dAt(dEntranceX),pz-dAt(dEntranceZ))<TOUCH){goToOW();return;}
  // staircase interaction
  if(dStairC!==null&&!DUNGEON_STAIRWELL&&Math.hypot(px-dAt(dStairC),pz-dAt(dStairR))<TOUCH){ // v80 S8 — legacy teleport only without a stairwell
    if(currentFloor===1&&dMap2)goToFloor2();
    else if(currentFloor===2)goToFloor1();
    return;
  }
  // v61g6: door interaction reworked.
  //   - Locked doors (cave treasure rooms): key check, one-way open, mesh removed on unlock.
  //   - Unlocked doors (forts + cave corridors): toggle open/close on E. Closing
  //     refused if an enemy or the player stands in the door cell. Mesh kept in
  //     scene; visibility toggled. Plays sndDoorOpen / sndDoorClose.
  const nearDoorObj=DOORS.find(d=>d.floor===currentFloor&&Math.hypot(px-d.x,pz-d.z)<TOUCH);
  if(nearDoorObj){
    if(nearDoorObj.locked){
      // Locked door — existing key-check behavior, preserved verbatim for caves.
      if(!nearDoorObj.open){
        if(typeof gateBladeOpens==='function'&&gateBladeOpens(nearDoorObj))gateBladeOpen(nearDoorObj); /* S780 — #263 3A: the Gate-Blade's key */
        else tryLockpick(nearDoorObj); // v80 — a pick and a steady hand
      }
      return;
    }
    // Unlocked door — toggle open/close.
    if(!nearDoorObj.open){
      sndDoorOpen();
      nearDoorObj.open=true;
      // v61gf: visible swing on the hinge sub-group instead of mesh.visible=false.
      // -1.48 rad (~−85°) swings the door open to the player's left when facing
      // the door from negative Z (a touch shy of 90° reads as "ajar" rather
      // than "flung against the wall"). Fallback for older save-state doors.
      if(nearDoorObj.hinge) nearDoorObj.hinge.rotation.y = -1.48;
      else nearDoorObj.mesh.visible=false;
    } else {
      // Closing — refuse if anything occupies the door cell.
      // S1283 — in the door's cell and within 0.6 of its plane (the cell is 2.5 or 3 m now; the leaf swings in its middle)
      const D_=nearDoorObj,inLeaf=(x,z)=>dCellOf(x)===D_.c&&dCellOf(z)===D_.r&&Math.abs(D_.isEW?x-D_.x:z-D_.z)<.6;
      const playerInCell = inLeaf(px,pz);
      const enemyInCell = ENEMIES.some(en=>!en.dead && en.floor===currentFloor && inLeaf(en.x,en.z));
      if(playerInCell || enemyInCell){
        showMsg('Something is in the way.','#cc8844');
      } else {
        sndDoorClose();
        nearDoorObj.open=false;
        if(nearDoorObj.hinge) nearDoorObj.hinge.rotation.y = 0;
        else nearDoorObj.mesh.visible=true;
      }
    }
    return;
  }
  if(fillHere())return; /* S2022 — water B: a gate's pool or flooded hall */
}
