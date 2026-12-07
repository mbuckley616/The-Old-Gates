
// S3142 — the new look builds none of the five 1.0 zones at boot and starts on an empty black scene: the old Ashenmoor was the first
// scene the page drew, faint behind the title and whole behind a playtest link's load (Michael, 7 Dec 2026). goToZone and the fallbacks
// (owSceneNow) still build one the first time something sends you there. The old look keeps its boot as it was.
if(window.OG_LOOK==='new'){scene=new THREE.Scene();scene.background=new THREE.Color(0);}
else{buildOW();buildForest();buildHearthwick();buildBealachSouth();buildIronhaven();}
buildDungeon(PORTALS[0]||WORLD_DUNGEONS.filter(e=>e.zone==='overworld'&&e.kind!=='fort_door').map(makePortalDef)[0]); /* S3142 — the same first gate buildOW put in PORTALS */buildViewmodel();buildShieldViewmodel();buildSpellOrbTemplates();if(window.OG_LOOK!=='new')scene=owScene;
// v80 — expose the streamed-world entry as a dev shortcut (paste in console): devWorld()
window.devUnlockAll=function(){return WORLD.devUnlockAll();};
window.devGold=function(n){n=(n==null?1000:+n)|0;gold+=n;updateHUD();showMsg(`+${n} gold (dev)`,'#e8d8a0');return gold;};
window.devWorld=function(x,z){WORLD.enter(x==null?null:x,z==null?null:z,0,'🌍 The open country');};


let prevT=0,swT=0,atmT=0;
const K={};window._K=K;
window.addEventListener('keydown',e=>{if(e.code==='F9'&&started){e.preventDefault();perfToggle();return;}if(e.code==='F8'&&started&&activeZoneId==='world'){e.preventDefault();try{WORLD.devSurvey();}catch(err){console.warn(err);}return;}if(e.code==='KeyV'&&started&&!dead&&!e.repeat){const ae=document.activeElement;if(ae&&(ae.tagName==='INPUT'||ae.tagName==='TEXTAREA'))return;tpToggle();}});

// v80 S176 — F9: a frame-rate readout, so a playtest on a real machine can say where a frame goes. Headless
// Chromium draws on software GL and cannot time the GPU; this is the number that counts. Half-second averages:
// frames a second, the frame's length and the worst in the window, the loop's work before the draw (the world's
// tick, people, weather), the draw's own call (with the shadow pass), draw calls and triangles, the pixel ratio.
const PERF={on:false,el:null,n:0,t0:0,frame:0,worst:0,js:0,draw:0,calls:0,tris:0,last:null,prev:0};window.PERF=PERF;
function perfToggle(){PERF.on=!PERF.on;if(!PERF.el){const d=document.createElement('div');d.id='perf-hud';d.style.cssText='position:fixed;top:6px;left:50%;transform:translateX(-50%);z-index:300;pointer-events:none;font:11px/1.35 monospace;color:#dfe8c8;background:rgba(10,12,8,.72);padding:3px 8px;border-radius:3px;white-space:pre';document.body.appendChild(d);PERF.el=d;}
  PERF.el.style.display=PERF.on?'block':'none';PERF.n=0;PERF.t0=0;PERF.prev=0;PERF.worst=0;if(PERF.on)PERF.el.textContent='measuring…';else if(PERF.last)console.log('PERF',JSON.stringify(PERF.last));}
function perfNote(now,tLoop,tDraw0,tDraw1){
  if(PERF.prev){const f=now-PERF.prev;PERF.frame+=f;if(f>PERF.worst)PERF.worst=f;PERF.n++;}PERF.prev=now;
  PERF.js+=tDraw0-tLoop;PERF.draw+=tDraw1-tDraw0;PERF.calls+=REN.info.render.calls;PERF.tris+=REN.info.render.triangles;
  if(!PERF.t0)PERF.t0=now;if(now-PERF.t0<500||!PERF.n)return;
  const n=PERF.n,_fps=1000*n/PERF.frame,r={fps:_fps<10?+_fps.toFixed(1):Math.round(_fps),frameMs:+(PERF.frame/n).toFixed(1),worstMs:+PERF.worst.toFixed(1),jsMs:+(PERF.js/n).toFixed(1),drawMs:+(PERF.draw/n).toFixed(1),calls:Math.round(PERF.calls/n),tris:Math.round(PERF.tris/n),px:REN.getPixelRatio(),shadows:!!REN.shadowMap.enabled,w:REN.domElement.width,h:REN.domElement.height};
  PERF.last=r;PERF.el.textContent=`${r.fps} fps · frame ${r.frameMs} ms (worst ${r.worstMs}) · loop ${r.jsMs} · draw ${r.drawMs}\n${r.calls} calls · ${(r.tris/1000).toFixed(0)}k tris · ${r.w}×${r.h} at ${r.px}× · shadows ${r.shadows?'on':'off'}`;
  PERF.n=0;PERF.t0=now;PERF.frame=0;PERF.worst=0;PERF.js=0;PERF.draw=0;PERF.calls=0;PERF.tris=0;}
let _bareSwingMax=0; // v80 S382 — the length of a swing with no view model, latched on its first frame (issue #81)
// S623 — Michael's playtest of 6 Oct: you walked through foes and townsfolk. After your step, a live foe or a townsperson in
// sight of the world stands as a disc and pushes you out to its edge, never into a wall. A foe's disc follows its size, capped
// so it can still come inside its own blow (the dungeon's foes stop at 0.6 and swing within 0.9; the open world's at 1.0, 1.1).
const BODY_YOU=.25;
function bodyR(e,cap){const s=e.size||(e.mesh&&e.mesh.scale&&e.mesh.scale.x)||1;return Math.max(.2,Math.min(cap,.3*s));}
function pushFromBodies(){
  if(dead)return;
  const _int=isInterior(),inD=!_int&&activeZoneId==='dungeon';
  const free=(x,z)=>_int?!intSolidAt(x,z,.3,0):inD?!dBlk(x,z):!currentZoneSolid(x,z);
  const push=(bx,bz,r)=>{const dx=px-bx,dz=pz-bz,d=Math.hypot(dx,dz),R=r+BODY_YOU;if(d>=R)return;
    const ux=d>1e-4?dx/d:-fwdX,uz=d>1e-4?dz/d:-fwdZ;const nx=bx+ux*R,nz=bz+uz*R;
    if(free(nx,nz)){px=nx;pz=nz;}else if(free(nx,pz))px=nx;else if(free(px,nz))pz=nz;};
  if(_int){if(typeof INT_NPCS!=='undefined')for(const n of INT_NPCS){if(n&&n.g&&n.g.visible)push(n.g.position.x,n.g.position.z,.3);}return;}
  if(inD){if(typeof ENEMIES!=='undefined')for(const e of ENEMIES){if(e.dead||e.aloft||e.floor!==currentFloor||Math.abs(e.x-px)>2||Math.abs(e.z-pz)>2)continue;push(e.x,e.z,bodyR(e,.5));}return;}
  for(const e of ZE){if(!e||e.dead||e.locked||Math.abs(e.x-px)>3||Math.abs(e.z-pz)>3)continue;if(e.mesh&&!e.mesh.visible)continue;push(e.x,e.z,bodyR(e,e.isBoss||e.boss?.9:.7));}
  if(activeZoneId==='world'&&typeof npcs!=='undefined')for(const n of npcs){if(!n.g||!n.g.visible)continue;const p=n.g.position;if(Math.abs(p.x-px)>2||Math.abs(p.z-pz)>2)continue;push(p.x,p.z,.3);}
}
/* S2701 — a full pause: the book (Tab), the pause leaf (Esc) or the pack (I) is open in play. The loop's own bail-out below holds the
   clock, the foes and your vitals for every panel; this holds what it ran before that, too. Dialogue, books and the quest card keep the
   street breathing behind them, as before. */
function menuHeld(){return !!(started&&!dead&&(hubOpen||invOpen||(typeof pauseOpen!=='undefined'&&pauseOpen)));}
function loop(now){
  const _pfL=PERF.on?performance.now():0;
  requestAnimationFrame(loop);
  if(typeof INSPECTOR!=='undefined'&&INSPECTOR.open){INSPECTOR.frame(now);return;} /* S492 — the mesh inspector (97-inspector.js) owns the frame while it is open */
  const dt=Math.min((now-prevT)/1000,.05);prevT=now;
  // Main scene render
  REN.autoClear=true;
  /* S2701 — Michael, 25 Nov: Tab and Esc are full pauses. With the book (Tab), the pause leaf (Esc) or the pack (I) open, nothing below moves:
     the people's and creatures' motion, the blows' numbers and debris, the growls, the dragons, a gate's foes and traps, the story's handover. */
  const _menuHeld=menuHeld();
  tickCrosshair(); // v80 — the crosshair shows what E will open
  if(!_menuHeld)try{tickDmgNums();}catch(e){} // S761 — the damage numbers rise and fade (74-strikes.js)
  if(!_menuHeld)try{tickImpacts();}catch(e){} // S1949 — what a blow throws off, by surface (74-strikes.js)
  if(!_menuHeld)try{tickPeople(dt,now);}catch(e){} // v80 S153 — every townsperson's stride and breath, indoors too
  if(!_menuHeld)try{tickMimicJaws(now);}catch(e){} // v80 S198
  if(!_menuHeld)try{tickCreatures(dt,now);}catch(e){} // v80 S166 — every wolf's stride, crouch and spring
  try{if(typeof WORLD!=='undefined'&&WORLD.rainIndoor)WORLD.rainIndoor(activeZoneId!=='world'?0:(currentHouse?(/^(inn|home|church|castle|guild_f|guild_m|weapon|armor|potion|misc|goods|forge|apothecary|armoury|shipwright)$/.test(currentHouse.type)?.22:0):1));}catch(e){} // v80 — rain is muffled indoors, silent underground
  if(!_menuHeld)try{tickMonsterSounds(1/60);tickEnemyDetail();tickPortalFx(1/60);tickDragons(1/60);}catch(e){} // v80 — dungeon feel, dragons
  if(typeof WORLD!=='undefined'&&scene===WORLD.scene)WORLD.sweepLights(); // v80 — never render with a changed light count
  else if(scene){_sweepScenePool(scene);if(typeof WORLD!=='undefined'&&scene===dScene&&!dead&&!_menuHeld)try{WORLD.tickBehaviours();}catch(e){}if(scene===dScene&&!dead&&!_menuHeld)try{tickDungeonTraps(1/60);}catch(e){}} // v80 — dungeons and interiors get a pool too (the freeze on a kill was this); behaviours run in dungeons
  // v80 — the main story is handed to you: if a main quest is complete and what it unlocks is still locked, hand it over with the popup
  if(!_menuHeld)try{if(!window._mqT||performance.now()-window._mqT>1500){window._mqT=performance.now();for(const q of QUEST_DEFS){if(qState(q.id)!=='complete'||!q.unlocks)continue;for(const nid of q.unlocks){const nq=getQuest(nid);if(!nq||qState(nid)!=='locked'||!QS[nid])continue;QS[nid].state=nq.autoAccept?'active':'available';if(nq.autoAccept){showQuestUpdatePopup('accept',nq);if(typeof addLog==='function')addLog('📜',`New quest: ${nq.title}.`);}else if(nq.announce&&!QS[nid]._announced){QS[nid]._announced=true;showQuestUpdatePopup('accept',Object.assign({},nq,{title:`${nq.title} — speak with ${nq.giver}`}));if(typeof addLog==='function')addLog('📜',`${nq.giver} has something for you: ${nq.title}.`);}}}}}catch(e){}
  const _pfD=PERF.on?performance.now():0;
  const _held=impactHeld(); /* S1949 — the 50 ms hold on a blow's contact (#1239 B): the picture only, nothing waits on it */
  if(_held){}else if(scene===dScene)dRender(scene,CAM);else REN.render(scene,CAM); /* S1302 — a gate draws by space (56-dungeon-build.js) */
  if(PERF.on)perfNote(now,_pfL,_pfD,performance.now());
  // Viewmodel render on top (clear depth only, not colour)
  if(!_held&&started&&!dead&&!won&&!invOpen&&!shopOpen&&!lootOpen&&!stashOpen&&!hubOpen&&!(typeof stocksSeated==='function'&&stocksSeated())&&!(document.getElementById('quest-popup')&&document.getElementById('quest-popup').style.display==='flex')&&(vmSword||vmShield)){
    // v70.2 — recompute arm bridges so they span shoulder→wrist AFTER the swing
    // tween has moved the hands this frame. Matrices must be fresh for the
    // hand world-position read.
    if(vmSword) vmSword.updateMatrixWorld(true);
    if(vmShield) vmShield.updateMatrixWorld(true);
    _updateArmBridge(vmArmR);
    _updateArmBridge(vmArmL);
    try{vmLight(scene,dt);}catch(e){} /* S1306 — the hands take the lights of the place (16-viewmodel.js) */
    REN.autoClear=false;REN.clearDepth();
    REN.render(VM_SCENE,VM_CAM);
    REN.autoClear=true;
  }
  // v62.1 — Pointer lock state reconciler. Runs BEFORE the pause bailout so
  // that opening a menu correctly releases the lock even though the loop will
  // return early on the same frame. Cheap: a handful of property reads, a DOM
  // style write only when state actually changes. No-op until `started`.
  if(typeof reconcilePointerLock==='function') reconcilePointerLock();
  // v61ag: quest update popup also pauses the game tick — player is reading
  // a reflective journal beat; enemies shouldn't be attacking, stamina shouldn't
  // be regening, buffs shouldn't tick down. Mirrors how hub/dialog/shop pause.
  const _qpop = document.getElementById('quest-popup');
  const _qpopOpen = _qpop && _qpop.style.display==='flex';
  if(typeof lockOpen!=='undefined'&&lockOpen&&LP.live)lpWatch(); // S327 — before the pause: a halt's dialogue must close the lock
  if(!started||dead||won||invOpen||shopOpen||lootOpen||stashOpen||luOpen||hubOpen||dlgOpen||nbOpen||isBookOpen()||_qpopOpen||_introFadeActive||(typeof lockOpen!=='undefined'&&lockOpen&&!LP.live)||(typeof sleepOpen!=='undefined'&&sleepOpen)||(typeof barberOpen!=='undefined'&&barberOpen)||(typeof cargoOpen!=='undefined'&&cargoOpen)||(typeof brewOpen!=='undefined'&&brewOpen)||(typeof cookOpen!=='undefined'&&cookOpen)||(typeof yardOpen!=='undefined'&&yardOpen)||(typeof pauseOpen!=='undefined'&&pauseOpen))return;
  // v61e6 Session A: clock tick. Placed AFTER the pause bailout so UI-open
  // pauses the clock (consistent with stamina/buffs/cooldowns pausing).
  advanceClock(dt);
  // v61e7 Session B: day/night lighting interpolation. Throttled to 1Hz
  // internally — visible delta over 1 in-game minute (= 1 real second
  // at our cadence) is below perceptual threshold, and lerping per-frame
  // would burn cycles for nothing. The applier is also a no-op for
  // dungeons/interiors and for owBurnedScene (locked).
  applyDayNightLighting(now/1000);
  swT+=dt;playClockS+=dt;
  if(atkCd>0)atkCd-=dt;if(spCd>0)spCd-=dt;
  // Single armor bonus lookup per frame (cached, dirty-flagged on equip change)
  const _ab=getArmorEnchantBonuses();
  const _emHP=effMaxHP();
  const _emMana=effMaxMana();
  const _emSt=effMaxStamina();
  // Stamina — cooldown before regen, scales with level + Resolve attr
  // Encumbrance: burdened (80%+) applies -20% regen; overloaded (100%+) keeps same penalty.
  const _encState = encumbranceState();
  const _stRegenMult = (_encState==='burdened' || _encState==='overloaded' || _encState==='immobile') ? 0.8 : 1.0;
  if(staminaCD>0){staminaCD=Math.max(0,staminaCD-dt);}
  else if(stamina<_emSt){stamina=Math.min(_emSt,stamina+dt*(stRegenBase()+_ab.stRegen)*stRegenPose()*_stRegenMult*(furWarm()?1.1:1)*(typeof climateRegenMult==='function'?climateRegenMult():1)*(typeof waterRegenMult==='function'?waterRegenMult():1)*(typeof restRegenMult==='function'?restRegenMult():1));} /* S1917 — climate B */ /* S2085 — Well rested ×1.1 */ /* S2012 — Watered ×1.1 */
  mana=Math.min(_emMana,mana+dt*(0.8+(level-1)*0.15+attrEff('intelligence')*0.2+_ab.mpRegen)*fedManaMult()); /* S1486 — Clear, +10% */
  // HP regen from armor enchants
  if(PHP<_emHP&&_ab.hpRegen>0){PHP=Math.min(_emHP,PHP+dt*_ab.hpRegen);}
  // Herb + potion hpRegen buffs (v61x adds potion source; mechanism unchanged)
  ACTIVE_BUFFS.filter(b=>b.type==='hpRegen').forEach(b=>{PHP=Math.min(_emHP,PHP+dt*(b.rate||0));});
  // v61x: mpRegen / stRegen buffs — parallel tick to hpRegen. Stacks additively on
  // top of the armor-enchant static regen and the base per-level regen, same as
  // hpRegen does. Clamped to effective max (which includes enchant bonuses).
  ACTIVE_BUFFS.filter(b=>b.type==='mpRegen').forEach(b=>{mana=Math.min(_emMana,mana+dt*(b.rate||0));});
  ACTIVE_BUFFS.filter(b=>b.type==='stRegen').forEach(b=>{stamina=Math.min(_emSt,stamina+dt*(b.rate||0));});
  ACTIVE_BUFFS.filter(b=>b.type==='regen').forEach(b=>{const r=dt*(b.rate||0);PHP=Math.min(_emHP,PHP+r);mana=Math.min(_emMana,mana+r);stamina=Math.min(_emSt,stamina+r);});
  // v61as: buff countdown — runs every frame regardless of zone. Used to
  // be inside tickHerbs (only called from outdoor zones), so buff timers
  // froze in dungeons and interiors and the player saw effects persist
  // far longer than the duration claimed. Clearer side-effect: the buff
  // pill in the HUD ticked down outdoors and stalled the moment the
  // player entered a portal. Now decoupled from zone dispatch entirely.
  tickActiveBuffs(dt);
  tickSurvival(dt); /* S1486 — the fires, and Steady */
  // v62.5 — Screen-edge tint priority chain:
  //   hurtT > 0           → red (full damage taken)
  //   blockFlashT > 0     → blue (held block) or gold (perfect parry)
  //   bare-hand blocking  → subtle blue (held)
  //   powerArmed          → gold tint while LMB held past threshold
  //   powerFlashFadeT > 0 → gold tint fading after release
  //   else                → no tint
  // The power-armed tint is the second-lowest priority. Anything more urgent
  // (hurt, block events) overrides it for the duration of that event, then the
  // chain falls back to power-armed if the player is still charging.
  const _bareHandBlocking = blocking && !(EQ.offhand&&EQ.offhand.shieldType==='shield');
  if(hurtT>0){
    hurtT-=dt;
    if(blockFlashT<=0) document.getElementById('df').style.boxShadow=`inset 0 0 60px rgba(180,20,20,${(hurtT*.7).toFixed(2)})`;
  } else if(blockFlashT<=0 && !_bareHandBlocking){
    // Power-attack armed tint — gold, distinct from parry-gold because it's
    // held (steady alpha) rather than a single flash (decaying alpha). When
    // the player releases, powerFlashFadeT carries the tint a moment longer
    // so the cue doesn't snap off jarringly.
    if(powerArmed){
      document.getElementById('df').style.boxShadow='inset 0 0 50px rgba(220,170,50,.42)';
    } else if(powerFlashFadeT>0){
      powerFlashFadeT=Math.max(0, powerFlashFadeT - dt);
      const _pa=(powerFlashFadeT/0.25*0.42).toFixed(2);
      document.getElementById('df').style.boxShadow=`inset 0 0 50px rgba(220,170,50,${_pa})`;
    } else {
      document.getElementById('df').style.boxShadow='';
    }
  }
  tickLock(dt);
  commitTurn(dt); /* S940 — while a swing is committed you turn at most 90° a second */
  tickDrink();
  const _mnt=typeof mountStep==='function'?mountStep(dt):null; /* S2989 — in the saddle (riding, 10-player.js): the gait's way and speed, A and D turn it */
  fwdX=-Math.sin(yaw);fwdZ=-Math.cos(yaw);rgtX=Math.cos(yaw);rgtZ=-Math.sin(yaw);

  // Sprint — blocked during cooldown AND when overloaded (>=100% cap)
  // v63 — Also blocked while sneaking (sneak + sprint is incoherent;
  // sneaking is a deliberate stealth posture).
  const _canSprint = _encState!=='overloaded' && _encState!=='immobile' && !_sneaking;
  const _sprintAttempt = K['ShiftLeft']&&stamina>0&&staminaCD<=0&&(K['KeyW']||K['ArrowUp']);
  const sprinting = !_mnt && _sprintAttempt && _canSprint && !DRINK && !xbowSpanning() && !warBowDrawn(); /* S1549 — a war bow is drawn at it; S940 — a potion is drunk at walking pace; S1457 — a crossbow spanned at it */
  // Feedback: if player tries to sprint but is too encumbered, show message (throttled to once per 2s).
  if(_sprintAttempt && !_canSprint){
    if(!window._lastEncMsg || performance.now()-window._lastEncMsg > 2000){
      window._lastEncMsg = performance.now();
      showMsg('Too heavy to run!','#dd8844');
    }
  }
  const basespd=((typeof WORLD!=='undefined'&&activeZoneId==='world'&&WORLD.isSwimming())?swimSpeed():3.83+.37*skillT('athletics')) /* S941 — Athletics: the run 3.83 to 4.2, the swim ×0.8 to ×1.3 */*(fxOn('haste')?1.5:1); // v80 — swimming is slow; Haste
  const swiftMult=1+(attrEff('swiftness')*0.005); /* S953 — the attributes at ≤1% a point (skills and perks A): Swiftness's move 0.5% (was 2%); Athletics carries the run */
  const sprintBuff=_buffMult('sprintSpeed',1)*_buffMult('swiftness',1); // S316 — the Boon of the Road (×1.25), read nowhere before
  // Encumbrance speed penalty: -50% when overloaded. Immobile zeros speed entirely.
  const _encSpeedMult = _encState==='immobile' ? 0 : _encState==='overloaded' ? 0.5 : 1.0;
  // v61f: DEV_SPEED_MUL is a window-scoped playtest knob. Default 1 (no change).
  // Set `DEV_SPEED_MUL = 10` in the console to walk 10× faster for testing
  // zone transitions. Not persisted anywhere — goes away on page reload.
  const _devSpdMul = (typeof DEV_SPEED_MUL !== 'undefined') ? DEV_SPEED_MUL : 1;
  // v62 — Power-attack charge tick. Accumulate hold time while LMB is down;
  // latch powerArmed exactly once when threshold is crossed (sound cue fires
  // here, not at input time, so the "you're committed" feedback is at the
  // mechanically meaningful moment). Charge cleared on mouseup or block.
  if(powerCharging){
    const wasArmed = powerArmed;
    powerCharge += dt;
    if(!wasArmed && powerCharge >= POWER_CHARGE_THRESHOLD){
      powerArmed = true;
      sndPowerCharge();
    }
  }
  // v64 — Bow draw tick. Accumulate draw time, drain stamina at the per-second
  // rate. If stamina hits zero, draw auto-releases (mirrors the realistic
  // "your arms gave out" failure mode). Auto-cancel also triggers if blocking
  // somehow becomes true (defensive — the mousedown branch blocks the RMB
  // path during drawing, but a save/load mid-draw or hurt-cancel could leave
  // a stale state).
  tickCrossbow(dt); /* S1457 — the crossbow's span */
  if(!_bowDrawing) _bowFullS = -1; /* S1028 — the sway's hold ends with the draw */
  if(_bowDrawing){
    _bowDrawT += dt * bowDrawRate(); /* S982 — Quick nock */
    // Stamina drain — continuous, so the player can't infinitely hold a draw.
    // Tunable via BOW_STAM_DRAIN_PER_SEC; current 8/sec means a full-tier
    // 1 player can hold a max draw for ~6 seconds before running dry.
    const drain = _stamCost(bowNow().stam * dt); /* S1549 — the bow's kind: 8, a longbow 10, a war bow 14 */
    stamina = Math.max(0, stamina - drain);
    // Cap draw at BOW_DRAW_MAX (further hold = no more damage but still costs
    // stamina, which is the realistic feel — "you can't draw harder than the
    // bow allows").
    if(_bowDrawT > BOW_DRAW_MAX) _bowDrawT = BOW_DRAW_MAX;
    _bowFullS = _bowDrawT >= BOW_DRAW_MAX ? Math.max(0, _bowFullS) + (_bowFullS < 0 ? 0 : dt) : -1; /* S1028 — the hold at full draw, for the sway */
    // Out of stamina → forced release. Fires whatever draw they've got.
    if(stamina <= 0){
      const strength = _bowDrawStrength();
      const heldEnough = _bowDrawT >= BOW_DRAW_MIN;
      _bowDrawing = false;
      _bowDrawT = 0;
      if(heldEnough && _hasArrows()){
        fireArrow(strength);
        showMsg('⚠ Out of stamina — bow released!','#cc8844');
      } else {
        showMsg('⚠ Out of stamina — draw lost.','#cc8844');
      }
    }
  }
  // v64 — Animate the bow viewmodel during a draw. The string is built as
  // two tip-anchored segments (v64.1). At rest both lie flat along the bow
  // plane. As _bowDrawT increases, the shared "nock point" translates back
  // toward the player (+Z in viewmodel-local space, since the bow group
  // sits at z=-.55 in world and +Z brings the nock toward the camera at
  // z=0). Each segment pivots around its tip to track the new nock position.
  //
  // Rotation math: each segment is a child Group whose origin sits at the
  // tip. The string box inside it extends along Y from that origin toward
  // the bow midline (top segment: -Y; bottom segment: +Y). To swing the box's
  // far end toward +Z (toward camera), the X rotation sign depends on which
  // direction the box extends from its pivot:
  //   - Top group (box extends along -Y): negative X rotation swings -Y toward +Z. ✓
  //   - Bottom group (box extends along +Y): positive X rotation swings +Y toward +Z. ✓
  if(vmSword && vmSword.userData && vmSword.userData.bowStringTopGroup){
    const topGrp = vmSword.userData.bowStringTopGroup;
    const botGrp = vmSword.userData.bowStringBotGroup;
    const tipY = vmSword.userData.bowTipY || 0.40;
    const nock = vmSword.userData.bowNockArrow;
    const drawNorm = _bowDrawing ? Math.min(1, _bowDrawT / BOW_DRAW_MAX) : 0;
    // Pullback distance toward camera (+Z in viewmodel-local).
    const pullback = drawNorm * 0.22;
    // Angle each segment rotates to point its far end at (z=+pullback) when
    // the segment originally lay along its respective Y axis. Same magnitude,
    // opposite sign per segment because the geometry mirrors across the
    // bow's horizontal midline.
    const ang = Math.atan2(pullback, tipY);
    if(topGrp) topGrp.rotation.x = -ang;
    if(botGrp) botGrp.rotation.x =  ang;
    // Nock arrow indicator — slides toward camera with the string. Rest
    // position z=-0.10 sits slightly ahead of the bow grip; full draw brings
    // it to z=-0.10+pullback (toward camera). Fade opacity proportional to
    // draw so the arrow appears smoothly rather than popping in.
    if(nock){
      nock.material.opacity = drawNorm * 0.95;
      nock.position.z = pullback;
    }
  }
  // v62 — Movement penalty while a power attack is armed. Applied before
  // sprint multiplier so an armed player can't sprint-cancel the penalty.
  // POWER_MOVE_MULT=0.4: still mobile enough to reposition, slow enough to
  // make the commitment feel real.
  // v62.6 — Gates on powerArmed (threshold crossed), NOT powerCharging
  // (mousedown). Tap-and-release clicks below the threshold leave movement
  // untouched — the "I'm charging" feel only kicks in once the player has
  // actually committed by holding long enough.
  const _powMoveMult = powerArmed ? POWER_MOVE_MULT : 1.0;
  // v62.7 — Forward lunge tick. Decay lungeT; cancel on hit (hurtT > 0,
  // taking damage interrupts the lunge per design). The lunge speed multiplier
  // is applied selectively (forward-component only) at the movement step
  // below, so strafing mid-lunge doesn't accelerate sideways. Lunge ALSO
  // cancels naturally on W-release because the multiplier acts on the W
  // movement vector — let go of W, nothing to multiply.
  if(lungeT > 0){
    lungeT = Math.max(0, lungeT - dt);
    if(hurtT > 0) lungeT = 0; // hit-cancel
  }
  const _lungeMult = lungeT > 0 ? LUNGE_SPEED_MULT : 1.0;
  // v62.8 — Deferred power-swing tick. The mouseup handler commits the
  // power attack (cost/cooldown/lunge fire on release) but defers the swing
  // animation and hit detection by POWER_WINDUP_DELAY so the strike lands
  // near the end of the forward lunge. Cancel conditions: player dead, or
  // player started blocking (RMB held). Hit (hurtT > 0) does NOT cancel —
  // the blade is committed; this is the risk/reward of power attacks.
  if(powerSwingDelayT > 0){
    if(dead || blocking){
      // Cancel: refund nothing (cost was paid, that's the commitment).
      powerSwingDelayT = 0;
      powerSwingDelayPower = false;
    } else {
      powerSwingDelayT = Math.max(0, powerSwingDelayT - dt);
      if(powerSwingDelayT === 0){
        // Fire the deferred swing. attack() routes to dungeon or zone path
        // internally; the _isDeferred flag tells it to skip cost gates.
        const _wasPow = powerSwingDelayPower;
        powerSwingDelayPower = false;
        attack(_wasPow, true);
      }
    }
  }
  // v63 — Sneak movement multiplier. When _sneaking is true, player moves
  // at SNEAK_MOVE_MULT (0.7×) of normal. Sprint is suppressed while sneaking
  // (the modal commitment is intentional — Ctrl is a state, not modifier).
  const _sneakMoveMult = sneakMoveMult(); /* S976 — Soft step (Stealth 25) */
  tickPlayerPosture(dt,performance.now()/1000); // S281
  const spd=basespd*swiftMult*sprintBuff*(sprinting?1.225:1)*_encSpeedMult*_devSpdMul*_powMoveMult*_sneakMoveMult*commitMoveMult()*(typeof footRunMult==='function'?footRunMult():1)*(playerStaggered(performance.now()/1000)?0:1)*dt; /* S2475 — the ground underfoot (footingAt, 50-travel.js) */
  if(sprinting){
    const sprintDrain=14*_buffMult('staminaCost',1)*_finesseSprint()*(1-.3*skillT('athletics'))*(typeof gateBladeDrawn==='function'&&gateBladeDrawn()?1.25:1)*(roadLegsNow()?0:1)*(typeof footDrainMult==='function'?footDrainMult():1); /* S2475 — snow and mud */ /* S779 — the Gate-Blade drawn; S976 — Road legs (Athletics 75) */
    stamina=Math.max(0,stamina-dt*sprintDrain);
    if(stamina===0){staminaCD=perk('athletics',100)?0:2;lvAct.staminaDepleted++;} /* S976 — Tireless (Athletics 100): no pause after a sprint */
    lvAct.sprintDist+=spd;
  }
  _sprintNow=!!sprinting; /* S976 — Light foot reads it */
  // Session 2659 (Michael's playtest, 25 Nov 2026: "Stamina drain on blocking is too aggressive"): holding block no longer drains
  // stamina a second (it was 13.75 with a shield, 8.75 without, against 3 back); the guard instead slows recovery to a quarter
  // (stRegenPose), and each blow taken on the guard still costs stamina, less with Resolve (resolveBlockMult, 74-strikes.js).
  // Can't block in overworld or shops
  if(isInterior())blocking=false; // no combat in shops
  // FOV shift for sprint. v62.7: LUNGE_FOV (92) overrides while lungeT > 0
  // for a small "rush" punch. Reverts to sprint/idle FOV after lunge expires
  // via the same dt*8 lerp.
  const targetFOV = (lungeT > 0 ? LUNGE_FOV : (sprinting?85:75)) + SETTINGS.fov - 75; /* S691 — the settings' field of view moves all three */
  const _gz=typeof glassZoom==='function'?glassZoom():1,_fovT=_gz>1?2*Math.atan(Math.tan(targetFOV*Math.PI/360)/_gz)*180/Math.PI:targetFOV; /* S2234 — the spyglass narrows the view ×5 (86-world-crime.js) */
  CAM.fov+=(_fovT-CAM.fov)*Math.min(1,dt*8);CAM.updateProjectionMatrix();

  let mdx=0,mdz=0;
  if(K['KeyW']||K['ArrowUp']){mdx+=fwdX;mdz+=fwdZ;}
  if(K['KeyS']||K['ArrowDown']){mdx-=fwdX;mdz-=fwdZ;}
  if(K['KeyA']){mdx-=rgtX;mdz-=rgtZ;}
  if(K['KeyD']){mdx+=rgtX;mdz+=rgtZ;}
  const _roll=tickRoll(performance.now()/1000);
  if(_roll){mdx=_roll.dx;mdz=_roll.dz;}
  const _dash=_roll?null:tickAirDash(performance.now()/1000); /* S1011 — Swallow's turn, the air dash (10-player.js) */
  if(_dash){mdx=_dash.dx;mdz=_dash.dz;}
  if(_mnt){mdx=_mnt.still?0:_mnt.dx;mdz=_mnt.still?0:_mnt.dz;} /* S2989 — the beast goes where it faces, at its gait */
  let moving=!!(mdx||mdz);
  _pStep=moving; // S634 — a foe hears you walk (hearingRadius, 10-player.js)
  /* S2659 — standing still: the play time since you last moved, rolled, swung, sprinted or left the ground (stRegenPose) */
  _stillS=(moving||sprinting||SWING||ROLL||!onGround)?0:_stillS+dt;
  if(moving&&!_mnt)athleticsStep(spd,sprinting); /* S2989 — riding gives your own skills nothing (the page) */ /* S941 — Athletics: ten metres sprinted or swum */
  stealthTick(dt);
  // v62.7 — Forward lunge boost. If lungeT > 0 AND W is currently held, add an
  // extra forward-direction displacement on top of normal WASD motion. The
  // boost is forward-only (uses fwdX/fwdZ, not the normalized WASD vector) so
  // strafing mid-lunge doesn't accelerate sideways. Bailout: release W and
  // the boost disappears the same frame because _lungeBoostActive flips
  // false. The boost ALSO respects the same collision-slide logic as normal
  // movement, so lunging into a wall stops at the wall rather than clipping.
  const _wHeldNow = !!(K['KeyW']||K['ArrowUp']);
  const _lungeBoostActive = lungeT > 0 && _wHeldNow && !_roll && !_dash;
  let _iceStep=false; /* S2476 — ice: the step eases (iceTick, 50-travel.js); a roll or a dash on it hands on its own speed */
  const _mx0=px,_mz0=pz,_mWant=_mnt&&!_mnt.still?_mnt.v*dt:0;
  if(typeof iceTick==='function'&&!_mnt){const _ir=iceTick(moving?mdx:0,moving?mdz:0,spd,dt,!!(_roll||_dash));if(_ir){mdx=_ir.dx;mdz=_ir.dz;moving=!!(mdx||mdz);_iceStep=true;}}
  if(moving){const len=Math.sqrt(mdx*mdx+mdz*mdz)||1,_sp=_mnt?_mWant:spd,dx=(_roll||_dash||_iceStep)?mdx:mdx/len*_sp,dz=(_roll||_dash||_iceStep)?mdz:mdz/len*_sp; /* S2989 — mounted, the gait's speed */
    // Extra forward displacement during lunge — added to the WASD-driven dx/dz.
    // Magnitude is (_lungeMult - 1) × spd so the total forward component
    // resolves to spd × _lungeMult (matching the design intent of "forward
    // speed multiplied by LUNGE_SPEED_MULT").
    const _lbx = _lungeBoostActive ? fwdX*spd*(_lungeMult-1) : 0;
    const _lbz = _lungeBoostActive ? fwdZ*spd*(_lungeMult-1) : 0;
    const _ak = (_roll||_dash) ? 1 : airCapK(dx + _lbx, dz + _lbz, dt); /* S1027 — the air-speed cap (10-player.js) */
    const tdx = (dx + _lbx) * _ak;
    const tdz = (dz + _lbz) * _ak;
    if(lid==='overworld'){const _rl=typeof shipRailHolds==='function'; /* S1588 — the ship's rail (#882 A) */
      if(!currentZoneSolid(px+tdx,pz,jumpY)&&!(_rl&&shipRailHolds(px,pz,px+tdx,pz))&&!laidBlocks(px+tdx,pz,jumpY))px+=tdx;if(!currentZoneSolid(px,pz+tdz,jumpY)&&!(_rl&&shipRailHolds(px,pz,px,pz+tdz))&&!laidBlocks(px,pz+tdz,jumpY))pz+=tdz;} /* S1590 — a laid pillar, floe or bridge (64-spells.js) */
    else if(isInterior()){
      const R=0.3,idx=dx*_ak,idz=dz*_ak,nx2=px+idx,nz2=pz+idz;
      const _intW={weapon:11,armor:11,potion:9,misc:10,inn:13,church:10,castle:18};
      const _intDd={weapon:10,armor:10,potion:9,misc:9,inn:11,church:16,castle:22};
      const iW=(currentHouse&&currentHouse._roomW)||_intW[currentHouse&&currentHouse.type||'misc']||10; // v80 — generated rooms carry their size
      const iD=(currentHouse&&currentHouse._roomD)||_intDd[currentHouse&&currentHouse.type||'misc']||9;
      const _gen=currentHouse&&currentHouse.id&&String(currentHouse.id).startsWith('g_');
      const behindCounter=_gen?(intSolidAt(nx2,nz2,R)):(nz2<2.5&&nx2>2.6&&nx2<iW-2.6); // v80 — generated rooms use their own furniture solids
      if(nx2>R&&nx2<iW-R&&!behindCounter&&!laidBlocks(nx2,pz,jumpY))px+=idx; /* S1590 — a laid thing */
      if(nz2>R&&nz2<iD-R&&!behindCounter&&!laidBlocks(px,nz2,jumpY))pz+=idz;
    }
    else{let[nx,nz]=dSlideP(px,pz,tdx,tdz);if(laidBlocks(nx,nz,jumpY)){if(!laidBlocks(nx,pz,jumpY))nz=pz;else if(!laidBlocks(px,nz,jumpY))nx=px;else{nx=px;nz=pz;}}px=nx;pz=nz;}} /* S1590 — a laid thing */ /* S1327 — a gate's chasm is open air to you (dSlideP) */
  try{pushFromBodies();}catch(err){} /* S623 — foes and townsfolk are solid to you */
  if(typeof mountAfter==='function')mountAfter(dt,_mx0,_mz0,_mWant); /* S2989 — the beast under you, or where it stands */
  const _inStocks=typeof stocksHold==='function'&&stocksHold(); /* S2892 — sat in the stocks: held on their bench (86-world-crime.js) */

  // Jump physics
  const GRAVITY=18,JUMP_VEL=5.5+1.1*skillT('acrobatics'); /* S941 — Acrobatics: 5.5 to 6.6 */
  // Determine context: dungeon lid starts with 'dyn_', interior with 'int_', overworld is 'overworld'
  const inDungeon=lid&&lid.startsWith('dyn_');
  const inOverworld=!inDungeon&&!isInterior();
  const floorBaseY0=(inDungeon&&DUNGEON_STAIRWELL)?Math.min(0,FLOOR2_Y):((inDungeon&&currentFloor===2)?FLOOR2_Y:0); // v80 — with a stairwell the base is the lower floor; the upper floor is a foothold with the shaft as its hole
  let floorBaseY=(inDungeon||isInterior())?laidGround(px,pz,jumpY,footholdY(px,pz,jumpY,inDungeon?dPitBase(px,pz,floorBaseY0):floorBaseY0)):floorBaseY0; /* S1590 — a laid top */ /* S1327 — over a chasm's air the ground is its pit's floor */ // v80 — footholds (stairs, galleries)
  if(isInterior()&&typeof roomFloorTick==='function'){const _rw=roomFloorTick(dt,floorBaseY);if(_rw!=null)floorBaseY=_rw;} /* S1805 (#1083 A) — a room's water: the bed, the swimmer's line or the diver's depth; S1807, a ladder's climb (88-world-ticks.js) */
  if(typeof tickSheath==='function')tickSheath(); /* S1080 — the sheath (S2659: only H sheathes it now) */
  if(!mantleTick(K)) /* S1385 — the mantle (10-player.js): while it pulls you up, nothing else moves your flight */
  airStepTick(K); /* S1009 — Second step, the double jump (10-player.js); before the ground's jump, so a landing always resets it first */
  if(onGround&&K['Space']&&!_mnt){ /* S2989 — no jump from the saddle */
    if(inOverworld) jumpY=laidGround(px,pz,jumpY,activeTerrainH(px,pz)); /* S1590 — from a laid top */
    velY=Math.max(laidUpdraft(px,pz)?Math.max(JUMP_VEL,laidUpdraftV()):JUMP_VEL,eanRise());onGround=false;sndJump();_jumpFrom=jumpY; /* S1590 — Séideán's updraft; S1605 — Éan's rise */
  }
  if(!onGround&&(airDashing()||mantling()))velY=0; /* S1011 — the dash holds you level; the fall starts again from rest after it */
  else if(!onGround){
    /* S1009 — the flight is integrated exactly, so its height is the same at any frame rate (the dropped-frame rule); it was
       velY first and then jumpY, which lost velY×dt/2 of every rise (0.05 of a jump at 60 fps, 0.16 at 20) */
    const _y0=jumpY;jumpY+=velY*dt-GRAVITY*dt*dt/2;velY-=GRAVITY*dt;
    if(velY>0||jumpY>_y0){const hc=headCeil(px,pz,_y0);if(jumpY+HEAD_H>hc){jumpY=Math.max(_y0,hc-HEAD_H);velY=Math.min(velY,0);}} /* S1009 — the head stops at the ceiling */
    // Flat floor clamp for dungeons and interiors (not terrain-following overworld)
    if((inDungeon||isInterior())&&jumpY<=floorBaseY){jumpY=floorBaseY;velY=0;onGround=true;sndLand();landShake=0.06;fallLand(jumpY);}
  }
  if(landShake>0){landShake=Math.max(0,landShake-dt*4);}
  if(typeof tickSpellFx==='function')tickSpellFx(dt); // v80
  // v80 — indoors: follow the foothold under you (climb a ramp) or step off it (fall)
  if((inDungeon||isInterior())&&onGround){if(floorBaseY>=jumpY-.02)jumpY+=(floorBaseY-jumpY)*Math.min(1,dt*18);else if(jumpY-floorBaseY>.06){onGround=false;velY=0;}}
  if(inDungeon&&DUNGEON_STAIRWELL){const nf=(currentFloor===1&&dGapOne(px,pz))?1:(FLOOR2_Y>0?jumpY>FLOOR2_Y*.5:jumpY<FLOOR2_Y*.5)?2:1; /* S1358 — a floor-one gap's fall stays on floor one */if(nf!==currentFloor)currentFloor=nf;
    const sp=FOOTHOLDS.find(f=>f.kind==='spiral');if(sp){const lo=Math.min(0,FLOOR2_Y)+.25,hi=Math.max(0,FLOOR2_Y)-.25;if(jumpY>lo&&jumpY<hi&&Math.abs(px-sp.cx)<sp.r1+.55&&Math.abs(pz-sp.cz)<sp.r1+.55){ /* S1283 — round the helix as wide as its cell made it (was 1.6, for r1 1.05) */const dx=px-sp.cx,dz=pz-sp.cz,rd=Math.hypot(dx,dz)||.001;const rmax=(sp.rwalk!=null?sp.rwalk:sp.r1-.08),rmin=sp.r0+.12;if(rd>rmax){px=sp.cx+dx/rd*rmax;pz=sp.cz+dz/rd*rmax;}else if(rd<rmin){px=sp.cx+dx/rd*rmin;pz=sp.cz+dz/rd*rmin;}}if(sp.posts)for(const q of sp.posts){if(Math.abs(jumpY-q[1])>.5)continue;const ox=sp.cx-q[0],oz=sp.cz-q[2],qa=Math.hypot(ox,oz)||1;let ex=px-q[0],ez=pz-q[2],e=Math.hypot(ex,ez);if(e>=sp.postR)continue;if(e<.001){ex=ox;ez=oz;e=qa;}let nx=q[0]+ex/e*sp.postR,nz=q[2]+ez/e*sp.postR;if(dBlk(nx,nz)){nx=q[0]+ox/qa*sp.postR;nz=q[2]+oz/qa*sp.postR;}px=nx;pz=nz;}}} // v80 — which floor is live follows your height; a rail keeps you on the helix
  // Terrain height follow — only in open overworld zones
  let terrainY=0;
  if(inOverworld){
    terrainY=activeTerrainH(px,pz);
    {const _lg=laidGround(px,pz,jumpY,terrainY);if(_lg>terrainY){terrainY=_lg;_onLaid=true;}else if(_onLaid){_onLaid=false;if(onGround&&jumpY-terrainY>.25){onGround=false;velY=0;}}} /* S1590 — a laid top; stepped off it, you fall */
    if(typeof spellLevitating==='function'&&spellLevitating()){velY=0;onGround=false;const up=(K['Space']?3.2:0)-(K['KeyC']?3.2:0);jumpY=Math.max(terrainY,jumpY+up*dt);if(up===0&&jumpY<terrainY+.3)jumpY=terrainY;} // v80 — Levitate
    else if(activeZoneId==='world'&&typeof WORLD!=='undefined'){const dy=WORLD.diveTick(dt,terrainY);if(dy!=null){terrainY=dy;if(jumpY<=dy+.05){onGround=true;velY=0;}else{onGround=false;}}} // v80 D — diving; falling into water is a fall
    if(onGround){
      jumpY+=(terrainY-jumpY)*Math.min(1,dt*18);
    } else if(jumpY<=terrainY){
      jumpY=terrainY;velY=0;onGround=true;sndLand();landShake=0.06;fallLand(jumpY);
    }
  }
  fallTrack(dt); // S429 — the height of a fall, and its blow after the roll window (10-player.js)
  // v71 — Jump DISPLACEMENT above the current ground reference, for the
  // viewmodel's jump-bob term. `jumpY` is an ABSOLUTE world Y: 0 on floor 1, but
  // FLOOR2_Y (5.0) on floor 2 — and terrain height in the overworld. Feeding raw
  // jumpY into the viewmodel made the weapon ride ~0.20u higher on floor 2 (and
  // would drift on elevated terrain). The viewmodel only wants the *bounce* — how
  // far above the ground the player currently is — so subtract the ground ref.
  const _groundRefY = inOverworld ? terrainY : floorBaseY;
  const jumpDisp = jumpY - _groundRefY;   // 0 at rest on any floor/terrain; >0 mid-jump
  // v63 — Smoothed crouch transition. Eye height lerps toward EYE_CROUCH when
  // sneaking, EYE_STAND otherwise. Rate constant gives ~0.30s for ~95% complete.
  // Headbob amplitude halves while sneaking — completes the "stealth posture"
  // visual without needing a separate skeletal crouch animation.
  // S880 (F2a) — a swimmer's eye stays where the old eye put it over the water (SCALE.EYE_SWIM), not 1.65 above the swim floor
  const _swimEye = activeZoneId==='world' && typeof WORLD!=='undefined' && WORLD.isSwimming();
  const _eyeTarget = Math.min((typeof mountRiding==='function'&&mountRiding()) ? MOUNT_EYE+(MOUNT.lift||0) : _swimEye ? SCALE.EYE_SWIM : (_sneaking||_inStocks) ? EYE_CROUCH : EYE_STAND, (isInterior() && currentHouse && currentHouse._eyeMax) || 9); /* S1555 — a room may stoop you: the sloop's hold, 1.58 m under her beams */
  _eyeHeightCur += (_eyeTarget - _eyeHeightCur) * Math.min(1, dt * CROUCH_LERP_RATE);
  const _bobMult = _sneaking ? SNEAK_BOB_MULT : 1.0;
  const bob=moving?(lid==='overworld'?Math.sin(swT*4)*.008*_bobMult:Math.sin(swT*3.8)*.012*_bobMult):0;
  // In overworld: camera sits at terrain+eye. jumpY tracks terrain on ground, rises above on jump.
  // In dungeons/interiors: flat floor, jumpY is absolute Y above floor.
  const _rollDip=_roll?.55*Math.sin(Math.PI*_roll.p):0; // S275 — the eye drops through a roll
  const camY=(lid==='overworld'&&isOverworldZone())
    ? jumpY+_eyeHeightCur+bob-landShake-_rollDip
    : jumpY+_eyeHeightCur+bob-landShake-_rollDip;
  CAM.position.set(px,camY,pz);CAM.rotation.y=yaw;CAM.rotation.x=pitch;
  // v80 S126 — third person: the jointed body, its kit and pose, and a camera that walls pull in
  try{tpUpdate(dt,{moving,sprinting,camY,now:performance.now(),roll:_roll});}catch(e){if(!window._tpErr){window._tpErr=1;console.warn('third person',e);}}
  drawLockMark();

  // Viewmodel sword animation
  if(vmSword){
    const idleBob  = Math.sin(swT*1.8)*.004;
    // v63 — Halve sword bob/sway while sneaking, matching the camera's _bobMult.
    // Keeps the sword's perceived motion coherent with the player's stealthy
    // body language — exaggerated sway during a careful crawl looks wrong.
    const _vmBobMult = _sneaking ? SNEAK_BOB_MULT : 1.0;
    const walkBob  = moving ? Math.sin(swT*(sprinting?9:6))*(sprinting?.022:.014)*_vmBobMult : 0;
    const walkSway = moving ? Math.sin(swT*(sprinting?4.5:3))*(sprinting?.016:.010)*_vmBobMult : 0;
    const totalBob = idleBob + walkBob;
    // Swing animation. v62: track the duration the current swing was started with
    // so the arc tween divides by the right value — a power swing starts at 0.55s,
    // a normal at 0.38s. Without this the power swing would render the same shape
    // as the normal swing but stretched in time (wrong: a power swing should look
    // like a bigger arc, not a slo-mo of the small one).
    let swingX=0,swingY=0,swingZ=0,swingPosX=0,swingPosY=0,swingPosZ=0;
    if(swingT>0){
      // Latch the start-duration on the first frame of a swing. Cleared when
      // swingT returns to 0 below. swingMax tracks "what was swingT when this
      // swing started" so we can compute progress as p = 1 - swingT/swingMax.
      // v65.6 — Randomized variant per swing matching Oblivion's swing feel.
      // The v65.5 alternating R/L direction was replaced with random pick from
      // three variants per swing: UR→LL diagonal slash, UL→LR diagonal slash,
      // and overhead chop (UC→LC). Each variant has its own target end pose;
      // the timing phases (anticipation/sweep/hold/settle) are shared.
      //
      // v65.7 — All numeric parameters read from ANIM_PARAMS.swing so the debug
      // panel can tune them live. variantLock=-1 means random; 0/1/2 lock to
      // that specific variant (so a slider tuning session can isolate one).
      const _SP = ANIM_PARAMS.swing;
      if(!vmSword.userData.swingMax){
        vmSword.userData.swingMax = swingT;
        // v66.1 — Power detection now reads the pending strike's isPow flag.
        // The old `swingT > 0.57` heuristic broke once swingT became weight-
        // scaled (a heavy normal swing can exceed 0.57; a light power swing can
        // fall under it). _pendingStrike.isPow is authoritative.
        vmSword.userData.swingIsPower = !!(_pendingStrike && _pendingStrike.isPow);
        // v65.9 — Variant selection priority:
        //   1. Panel variantLock (debug override, wins over everything)
        //   2. Power-attack bind (1H → V0, 2H → V2 by default)
        //   3. Weighted random across V0/V1/V2 weights
        if(_SP.variantLock >= 0 && _SP.variantLock <= 2){
          vmSword.userData.swingVariant = _SP.variantLock;
        } else if(vmSword.userData.swingIsPower){
          // Power-attack bind: pick variant based on weapon class. The check
          // mirrors _w2h further down: twoHand:true AND not a bow.
          const _isW2H = !!(EQ.weapon && EQ.weapon.twoHand && EQ.weapon.weaponShape !== 'bow');
          const _bound = _isW2H ? _SP.powerVariant2H : _SP.powerVariant1H;
          // If the bind value is invalid (-1 or out of range), fall through to
          // weighted random. Otherwise use it.
          if(_bound >= 0 && _bound <= 2){
            vmSword.userData.swingVariant = _bound;
          } else {
            const _total = _SP.v0_chance + _SP.v1_chance + _SP.v2_chance;
            const _r = Math.random() * _total;
            vmSword.userData.swingVariant = _r < _SP.v0_chance ? 0
              : (_r < (_SP.v0_chance + _SP.v1_chance) ? 1 : 2);
          }
        } else {
        // Weighted random — all three variants weighted explicitly. Total
        // weight is the sum; random pick scales to that sum. So weights of
        // (1, 1, 0.2) give probabilities (1/2.2, 1/2.2, 0.2/2.2) ≈ (45, 45, 9).
        const _total = _SP.v0_chance + _SP.v1_chance + _SP.v2_chance;
        const _r = Math.random() * _total;
        vmSword.userData.swingVariant = _r < _SP.v0_chance ? 0
          : (_r < (_SP.v0_chance + _SP.v1_chance) ? 1 : 2);
        }
      }
      swingT=Math.max(0,swingT-dt);
      const swingMax = vmSword.userData.swingMax || _SP.normalDur;
      const p=1-(swingT/swingMax);
      // v66.1 — Impact sync: fire the deferred strike (audio + hit resolution)
      // the first frame progress crosses impactPoint. One-shot per swing via
      // the fired flag. resolveFn gathers candidates at THIS moment so reach is
      // evaluated when the blade visually arrives, not at click.
      if(_pendingStrike && !_pendingStrike.fired && p >= _SP.impactPoint){
        _pendingStrike.fired = true;
        const _ps = _pendingStrike;
        _pendingStrike = null;       // clear before resolve so re-entrancy is safe
        _ps.resolveFn(_ps.isPow);
      }
      const arc=Math.sin(p*Math.PI);
      const arcMag = vmSword.userData.swingIsPower ? 1.4 : 1.0;
      const variant = vmSword.userData.swingVariant || 0;
      //
      // Per-variant target pose pulled from ANIM_PARAMS.swing.
      let _tgtX = 0, _tgtY = 0, _tgtZ = 0, _tgtPitch = 0;
      let _antX = 0, _antY = 0;
      if(variant === 0){
        _tgtX     = _SP.v0_tgtX     * arcMag;
        _tgtY     = _SP.v0_tgtY     * arcMag;
        _tgtZ     = _SP.v0_tgtZ     * arcMag;
        _tgtPitch = _SP.v0_tgtPitch * arcMag;
        _antX     = _SP.v0_antX;
        _antY     = _SP.v0_antY;
      } else if(variant === 1){
        _tgtX     = _SP.v1_tgtX     * arcMag;
        _tgtY     = _SP.v1_tgtY     * arcMag;
        _tgtZ     = _SP.v1_tgtZ     * arcMag;
        _tgtPitch = _SP.v1_tgtPitch * arcMag;
        _antX     = _SP.v1_antX;
        _antY     = _SP.v1_antY;
      } else {
        _tgtX     = _SP.v2_tgtX     * arcMag;
        _tgtY     = _SP.v2_tgtY     * arcMag;
        _tgtZ     = _SP.v2_tgtZ     * arcMag;
        _tgtPitch = _SP.v2_tgtPitch * arcMag;
        _antX     = _SP.v2_antX;
        _antY     = _SP.v2_antY;
      }
      // Phase boundaries from ANIM_PARAMS so they're live-tunable.
      const antEnd = _SP.antEnd;
      const sweepEnd = _SP.sweepEnd;
      const holdEnd = _SP.holdEnd;
      // ease(t) is a smooth 0-1 transition curve, used for all phases.
      const ease = (t) => (1 - Math.cos(t * Math.PI)) / 2;
      let phaseX = 0, phaseY = 0, phaseZ = 0, phasePitch = 0, phasePushZ = 0;
      // v65.8 — Depth push (Z translation away from camera). Follows the
      // same phase pattern as position X/Y but ramps from 0 (rest depth)
      // toward _SP.swingPushZ at the swing extreme. Anticipation: no push
      // (windup happens at rest). Sweep: ease toward push target. Hold: full
      // push. Settle: ease back to 0.
      const _pushTgt = _SP.swingPushZ || 0;
      if(p < antEnd){
        const ap = ease(p / antEnd);
        phaseX = _antX * ap;
        phaseY = _antY * ap;
        phaseZ = 0;
        phasePitch = 0;
        phasePushZ = 0;
      } else if(p < sweepEnd){
        const sp = ease((p - antEnd) / (sweepEnd - antEnd));
        phaseX = _antX * (1 - sp) + _tgtX * sp;
        phaseY = _antY * (1 - sp) + _tgtY * sp;
        phaseZ = _tgtZ * sp;
        phasePitch = _tgtPitch * sp;
        phasePushZ = _pushTgt * sp;
      } else if(p < holdEnd){
        phaseX = _tgtX;
        phaseY = _tgtY;
        phaseZ = _tgtZ;
        phasePitch = _tgtPitch;
        phasePushZ = _pushTgt;
      } else {
        const tp = ease((p - holdEnd) / (1 - holdEnd));
        phaseX = _tgtX * (1 - tp);
        phaseY = _tgtY * (1 - tp);
        phaseZ = _tgtZ * (1 - tp);
        phasePitch = _tgtPitch * (1 - tp);
        phasePushZ = _pushTgt * (1 - tp);
      }
      swingPosX = phaseX;
      swingPosY = phaseY;
      swingPosZ = phasePushZ;
      swingX    = phasePitch;
      swingZ    = phaseZ;
      swingY    = 0;
      if(((typeof workShown==='function'&&workShown())||EQ.weapon||{}).weaponShape==='spear'&&vmSword.userData.level){ /* S1526 — the tool in hand while you work, not the spear on the belt */ const o=fpThrust(p,vmSword.userData.swingIsPower,_SP);swingPosX=o.x;swingPosY=o.y;swingPosZ=o.z;swingX=swingZ=0;} /* S1465 — the spear thrusts along its shaft (16-viewmodel.js) */
      if(swingT===0){
        // v66.1 — Safety net: if the swing ended without ever crossing
        // impactPoint (e.g. impactPoint mis-set high in the debug panel, or a
        // 1-frame swing), fire the pending strike now so the click is never
        // silently dropped.
        if(_pendingStrike && !_pendingStrike.fired){
          const _ps = _pendingStrike;
          _pendingStrike = null;
          _ps.resolveFn(_ps.isPow);
        }
        vmSword.userData.swingMax = 0;
        vmSword.userData.swingIsPower = false;
        vmSword.userData.swingVariant = 0;
      }
    }
    // Guard raise — sword sweeps up across body when blocking without shield
    const noShield=!(EQ.offhand&&EQ.offhand.shieldType==='shield');
    const guardT=blocking&&noShield?1:0;
    // Lerp guard pose: raise forward, tilt across body
    vmSword.userData.guardBlend=(vmSword.userData.guardBlend||0)+(guardT-( vmSword.userData.guardBlend||0))*Math.min(1,dt*12);
    const gb=vmSword.userData.guardBlend;
    // v62 — Power-attack charge pose. The sword lerps back over the player's
    // shoulder into a "cocked" wind-up pose. powerBlend ramps in over ~125ms
    // (dt*8 lerp rate), holds at 1 while armed, lerps back to 0 on release.
    // Mutually exclusive with guard in practice since block cancels charge —
    // but if both ever co-exist, the additive layering means guard dominates
    // (its rotation deltas are larger). Sword pulls up-and-back: position
    // rises and shifts right toward the shoulder, rotation pitches up so the
    // blade angles back over the player's head.
    // v62.6 — Gates on powerArmed (threshold crossed), NOT powerCharging
    // (mousedown). Tap-and-release clicks leave the sword in its idle/walk
    // pose; the cock animation only begins once the player has committed by
    // holding past POWER_CHARGE_THRESHOLD.
    // v62.8 — Also holds the cocked pose during the windup delay between
    // release and the deferred swing fire (powerSwingDelayT > 0). Visually:
    // player commits → sword stays cocked back → lunge carries them forward
    // → swing tween fires at the end of the lunge. Without this, the sword
    // would snap back to idle on release before the deferred swing started,
    // and the player would see "cocked → idle → swing" instead of the
    // intended "cocked → cocked-during-lunge → swing".
    const chargeT = (powerArmed || powerSwingDelayT > 0) ? 1 : 0;
    vmSword.userData.powerBlend = (vmSword.userData.powerBlend||0) + (chargeT-(vmSword.userData.powerBlend||0))*Math.min(1,dt*8);
    const pb = vmSword.userData.powerBlend;
    // v65.2 — Per-weapon-class base pose. 1H weapons keep the canonical right-hand
    // grip (.28, -.28, -.55) with slight forward tip. 2H weapons (claymore, great
    // axe, war hammer, great club) are held two-handed: centered horizontally,
    // tilted across the body to read as "both hands gripping." Bows already had
    // their own viewmodel-internal grip; their base pose stays the 1H default
    // because the bow shape geometry is centered on the riser (the right hand
    // grip is at world origin in the viewmodel local space, not offset like
    // a sword's hilt).
    //
    // The pose is read off EQ.weapon each frame so it switches instantly on
    // equip. No per-frame allocations — six fields read from a stamped object.
    const _w2h = !!(EQ.weapon && EQ.weapon.twoHand && EQ.weapon.weaponShape !== 'bow');
    const _basePX = _w2h ? .14 : .28;     // less to the right (more centered for 2H)
    const _basePY = _w2h ? -.30 : -.28;   // slightly lower (haft drops between hands)
    const _basePZ = _w2h ? -.58 : -.55;   // marginally closer to camera
    const _baseRX = _w2h ? .05 : .10;     // less forward pitch (the weapon stands up)
    const _baseRY = _w2h ? -.42 : -.15;   // BIG inward yaw — weapon angles across screen
    const _baseRZ = _w2h ? -.20 : -.08;   // more left-tilt (haft visible at lower-right)
    // v65.3 — Absolute guard pose target, not additive deltas. The v65.2
    // version layered guard deltas on top of the base pose, which produced
    // a vertical-blade-pointing-skyward look because the base pose's forward
    // tip and right offset were still active. The correct approach is to
    // LERP THE FULL POSE between base and guard targets using gb as the
    // blend coefficient. When gb=0 we're at base; when gb=1 we're exactly
    // at the guard target. No accumulated drift, no surprise compositions.
    //
    // Guard pose target (Skyrim-style horizontal-across-body):
    //   - Position: hilt at lower-right, blade extending across to upper-left.
    //   - Rotation X: ~0, blade lies horizontal (no forward pitch).
    //   - Rotation Y: ~PI/2 (1.57), blade rotated 90° to point LEFT instead
    //     of forward — this is the key change. The weapon's long axis is
    //     now parallel to the screen X axis.
    //   - Rotation Z: ~0, blade stays parallel to ground (no upward tilt).
    //
    // 2H weapons get a slight variant — both hands grip a long haft, weapon
    // sits a bit lower and more horizontally. Bow: softer variant because
    // the bow viewmodel's "blade" axis is already vertical (the bow is
    // upright at rest), so blocking with it should still look like holding
    // the bow up to deflect, not flat-across-body.
    const _isBow = !!(EQ.weapon && EQ.weapon.weaponShape === 'bow');
    // Guard pose ABSOLUTE targets — read from ANIM_PARAMS.block so the debug
    // panel can tune them live. v65.7.
    const _BP = ANIM_PARAMS.block;
    const _gTgtPX = _w2h ? _BP.posX_2h : (_isBow ? _BP.posX_bow : _BP.posX_1h);
    const _gTgtPY = _w2h ? _BP.posY_2h : (_isBow ? _BP.posY_bow : _BP.posY_1h);
    const _gTgtPZ = _w2h ? _BP.posZ_2h : (_isBow ? _BP.posZ_bow : _BP.posZ_1h);
    const _gTgtRX = _w2h ? _BP.rotX_2h : (_isBow ? _BP.rotX_bow : _BP.rotX_1h);
    const _gTgtRY = _w2h ? _BP.rotY_2h : (_isBow ? _BP.rotY_bow : _BP.rotY_1h);
    const _gTgtRZ = _w2h ? _BP.rotZ_2h : (_isBow ? _BP.rotZ_bow : _BP.rotZ_1h);
    // Lerp position between base pose and guard target via gb.
    // walkSway/bob/jumpY still apply (idle motion never freezes), and the
    // swing tween's swingPosX/Y add on top so a swing-during-guard reads as
    // "swing breaks the guard" rather than being absorbed. Power pose
    // deltas (pb*) also additive so charge can override during the
    // mutually-exclusive cancel-block-on-power-start contract.
    const _basePX_eff = _basePX*(1-gb) + _gTgtPX*gb;
    const _basePY_eff = _basePY*(1-gb) + _gTgtPY*gb;
    const _basePZ_eff = _basePZ*(1-gb) + _gTgtPZ*gb;
    const _baseRX_eff = _baseRX*(1-gb) + _gTgtRX*gb;
    const _baseRY_eff = _baseRY*(1-gb) + _gTgtRY*gb;
    const _baseRZ_eff = _baseRZ*(1-gb) + _gTgtRZ*gb;
    const gx = _basePX_eff + walkSway + swingPosX + pb*.10;
    const gy = _basePY_eff + totalBob + jumpDisp*.04 + swingPosY + pb*.32;
    const gz = _basePZ_eff + swingPosZ + pb*.18; // v65.8: swingPosZ pushes weapon away during swings
    vmSword.position.set(gx,gy,gz);
    vmSword.rotation.set(
      _baseRX_eff + swingX + pb*-.85,
      _baseRY_eff + swingY + pb*-.25,
      _baseRZ_eff + swingZ + pb*-.35
    );
    if(_bowDrawing&&_bowFullS>0){const _sw=bowSway();vmSword.rotation.y+=_sw.yaw*1.5;vmSword.rotation.x+=_sw.pitch*1.5;} /* S1028 — the bow wobbles with the aim's sway */
    // S396 — the fists keep their own poses: the jab, the guard and the power punch's draw
    if(vmSword.userData.fists)vmFistPose(gb,pb,walkSway,totalBob+jumpDisp*.04);
    vmMantle(); /* S1401 — the mantle's pull in first person (16-viewmodel.js) */
    vmXbowSpan(); /* S1476 — the crossbow's span drawn (16-viewmodel.js) */
    vmAirDip(); /* S1594 — the double jump's and the air dash's hands (16-viewmodel.js) */
    vmDraw(); /* S2466 — the draw and the sheathe (16-viewmodel.js) */
    vmImplPose(dt); /* S1862 — the orb's and the tome's hold in first person (16-viewmodel.js) */
    // Animate enchant sparks (orbitPhase children)
    if(EQ.weapon&&EQ.weapon.enchant){
      vmSword.children.forEach(c=>{
        if(c.userData.orbitPhase!==undefined){
          const ph=c.userData.orbitPhase+swT*2.2;
          const baseY=0.12+Math.floor(vmSword.children.indexOf(c)/3)*0.12;
          c.position.set(Math.cos(ph)*.055,baseY+Math.sin(swT*1.4)*.015,Math.sin(ph)*.055);
        }
      });
    }
    // Casting animation — applied ON TOP of the base sword pose.
    // Two curves:
    //   projectile: sword rises + tip thrusts forward at the release (CAST_RELEASE_P, 54%), then retracts
    //   self:       sword raises vertically overhead (tip pointed up), peaks at the middle, lowers
    //   fizzle:     brief flutter, orb barely blooms
    if(castT>0){
      castT=Math.max(0, castT-dt);
      const p = 1 - (castT / CAST_ANIM_DURATION); // 0→1 progress
      const arc = Math.sin(p*Math.PI);            // 0→1→0 curve, peaks at 50%
      let castDx=0, castDy=0, castDz=0, castRx=0, castRy=0, castRz=0;
      if(castAnimType==='projectile'){
        // Ease-out thrust: sword drives forward, tip pitches down to "aim"
        const thrust = arc;                        // 0→1→0
        const R=CAST_RELEASE_P, extend = p<R ? p/R : 1 - (p-R)/(1-R) * 0.6;
        castDx = -extend*0.06;                     // shift slightly toward center
        castDy = extend*0.08;                      // rise a bit
        castDz = -thrust*0.12;                     // push forward
        castRx = -thrust*1.1;                      // pitch the blade forward (tip down-and-out)
        castRy = thrust*0.12;
        castRz = thrust*0.22;                      // small roll for drama
      } else if(castAnimType==='self'){
        // Raise overhead. Blade tip points straight up at the peak.
        const rise = arc;
        castDx = -rise*0.12;                       // shift toward center
        castDy = rise*0.32;                        // high rise
        castDz = rise*0.08;                        // slightly forward for visibility
        castRx = -rise*1.6;                        // pitch WAY back so tip points up
        castRy = rise*0.25;
        castRz = -rise*0.3;                        // roll so blade faces forward
      } else if(castAnimType==='fizzle'){
        const flutter = Math.sin(p*Math.PI*2)*0.4 * (1-p);
        castDy = flutter*0.05;
        castRx = flutter*0.4;
        castRz = flutter*0.3;
      }
      // Add to the base pose computed above
      vmSword.position.x += castDx;
      vmSword.position.y += castDy;
      vmSword.position.z += castDz;
      vmSword.rotation.x += castRx;
      vmSword.rotation.y += castRy;
      vmSword.rotation.z += castRz;

      // Orb at the blade tip: charges from 0→0.6 progress, fades from 0.6→1.0
      const chargeP = Math.min(1, p/CAST_RELEASE_P);
      const releaseP = p>CAST_RELEASE_P ? (p-CAST_RELEASE_P)/(1-CAST_RELEASE_P) : 0;
      const orbOpacity = p<CAST_RELEASE_P ? chargeP*0.95 : (1-releaseP)*0.95;
      const fizzMult = castAnimType==='fizzle' ? 0.3 : 1;
      const orb = vmSword.userData.castOrb;
      const halo = vmSword.userData.castOrbHalo;
      const lightTip = vmSword.userData.castOrbLight;
      if(orb){
        orb.material.opacity = orbOpacity * fizzMult;
        const pulse = 1 + 0.15*Math.sin(p*30);
        orb.scale.setScalar(0.5 + chargeP*0.9*pulse);
      }
      if(halo){
        halo.material.opacity = orbOpacity * fizzMult * 0.55;
      }
      if(lightTip){
        lightTip.intensity = (p<CAST_RELEASE_P ? chargeP*1.8 : (1-releaseP)*1.8) * fizzMult;
      }
      // Animation done — zero out the orb so the base pose returns clean
      if(castT<=0){
        if(orb) orb.material.opacity=0;
        if(halo) halo.material.opacity=0;
        if(lightTip) lightTip.intensity=0;
      }
    }
  } else if(swingT>0){
    // v80 S382 — no view model (an empty hand: buildViewmodel draws nothing for fists), so nothing above counts the
    // swing down or fires its strike; a punch froze at its start and never landed (issue #81). Same clock, same impact point.
    if(!_bareSwingMax)_bareSwingMax=swingT;
    swingT=Math.max(0,swingT-dt);
    const _bp=1-(swingT/_bareSwingMax);
    if(_pendingStrike && !_pendingStrike.fired && (_bp>=ANIM_PARAMS.swing.impactPoint || swingT===0)){
      _pendingStrike.fired=true;
      const _ps=_pendingStrike;
      _pendingStrike=null;
      _ps.resolveFn(_ps.isPow);
    }
    if(swingT===0)_bareSwingMax=0;
  }
  if(isInterior()&&typeof WORLD!=='undefined')WORLD.tickInterior(dt,now); // v80 S12
  if(typeof WORLD!=='undefined')try{WORLD.shipBarsUI();}catch(e){} /* S411 — the ship's hull and rig while you are aboard; hidden in every other zone */
  if(typeof WORLD!=='undefined')WORLD.tickRealClock(); // v80 S242 — the Reader's clock runs in every zone, or an hour underground reads as an hour away
  if(typeof tickShuttle==='function')tickShuttle(); /* S782 — the Shuttle's Cold, in every zone (once a second) */
  if(typeof tickWaylamp==='function')tickWaylamp(); /* S783 — the Waylamp lit again, and its first sight */
  if(typeof tickRingCairn==='function')tickRingCairn(); /* S800 — the Noon Ring's cairn, and its first sight */
  if(typeof tickFlagstone==='function')tickFlagstone(); /* S1353 — the Ashfeld's flagstone */
  if(typeof tickBladeStone==='function')tickBladeStone(); /* S802 — the Gate-Blade's stone, and its first sight */
  if(typeof tickBellWreck==='function')tickBellWreck(); /* S801 — the Drowned Bell's wreck, set by the tide, and its first sight */
  if(typeof tickAmbience==='function')try{tickAmbience(dt);}catch(e){} /* S2727 — the place's own sound (#2071 B), indoors too so the beds fade at the door */
  if(lid==='overworld'){
    // v80 — streamed world: chunk streaming + atmosphere. Runs before the zone chain.
    if(activeZoneId==='world'&&typeof WORLD!=='undefined')WORLD.tick(dt,now);
    else if(typeof WORLD!=='undefined'&&scene&&scene.userData&&scene.userData.chimneys)WORLD.smokeLegacy(dt,scene); /* S354 — a legacy village's chimney smoke */
    if(typeof WORLD!=='undefined'&&WORLD.wxAudio)WORLD.wxAudio(dt); // v80 S145 — the weather's sound follows you indoors and underground
    // Tick active zone systems
    if(activeZoneId==='overworld'){
      // v61c6 — tickZoneBalls scene must match the scene the orbs were
      // ADDED to. Boss-fired Caor orbs in burned Ashenmoor are added to
      // owBurnedScene; the orb cleanup `sc.remove(fb)` runs against the
      // sc passed in here. Pre-v61c6 this was hardcoded to owScene — so
      // boss orbs in the burned village were spliced out of ZB but
      // visually persisted in owBurnedScene forever. Now we resolve the
      // active overworld scene once and use it for both ticks.
      const _owActiveScene = (worldState.ashenmoorBurned && owBurnedScene) ? owBurnedScene : owScene;
      tickNPCs(dt,now);tickHerbs(dt,now);tickZoneBalls(dt,_owActiveScene);
      // v61ae: smoke animation only runs when the player is in burned Ashenmoor.
      // The tick short-circuits internally if the smoke arrays are empty, so
      // this gate is belt-and-suspenders.
      if(worldState.ashenmoorBurned) tickBurnedSmoke(now);
      // v61d1 — Faolchú death-burst particle tick. Cheap when idle (early-
      // out on empty array) so the unconditional call is fine — bursts are
      // one-shot per boss death, typically 0 or 1 active. Lives on every
      // overworld tick so a burst started in burned Ashenmoor continues to
      // resolve even if the player walks out mid-burst (the scene reference
      // captured on spawn keeps it tied to the right scene graph).
      if(typeof tickFaolchuDeathBursts==='function') tickFaolchuDeathBursts(dt);
      // v61c2 — Tick zone enemies for the overworld too. Previously only
      // forest / bealach_south called this because the village zones had
      // empty ZE arrays. Now burned Ashenmoor can host the Faolchú (and
      // any future scripted zone-enemy spawns), so the tick must fire.
      // ZE.forEach is a no-op when ZE is empty, so the cost is negligible
      // for non-burned overworld where no enemies are present.
      // v61c6 — reuse the _owActiveScene resolved above (was duplicating
      // the same conditional twice).
      tickZoneEnemies(dt,now,_owActiveScene);
      // v61c2 — Boss healthbar HUD tick. Reads the active boss from ZE
      // and updates the top-of-screen bar. Cheap; runs every frame.
      if(typeof tickBossHud==='function') tickBossHud();
    }
    else if(activeZoneId==='forest'){tickZoneEnemies(dt,now,forestScene);tickZoneBalls(dt,forestScene);tickHerbs(dt,now);}
    else if(activeZoneId==='ironhaven'){tickNPCsFor(IRONHAVEN_NPCS,dt,now,IH_SIZE);tickZoneBalls(dt,ironhavenScene);tickHerbs(dt,now);}
    // v61: plains + inn-village
    else if(activeZoneId==='bealach_south'){tickZoneEnemies(dt,now,bealachSouthScene);tickZoneBalls(dt,bealachSouthScene);tickHerbs(dt,now);}
    else if(activeZoneId==='hearthwick'){tickNPCsFor(HEARTHWICK_NPCS,dt,now,HEARTHWICK_SIZE);tickZoneBalls(dt,hearthwickScene);tickHerbs(dt,now);}
    // v61f9: generic tick dispatch for placeholder wilderness zones (any
    // zone registered via registerPlaceholderZone that isn't in the
    // hand-built branches above). Before this, bandits at Greywatch
    // (bealach_north_approach) spawned correctly but never ticked —
    // their mesh.position.y was never updated from 0, so they appeared
    // clipped into the ground and never chased the player. Same bug
    // would have hit any other placeholder wilderness zone with enemy
    // spawns (e.g., the bealach_central fort prototype). The scene ref
    // comes from ZONES[id].scene populated by every wilderness builder.
    else if(ZONES[activeZoneId] && ZONES[activeZoneId].scene){
      const _wScene = ZONES[activeZoneId].scene;
      tickZoneEnemies(dt, now, _wScene);
      tickZoneBalls(dt, _wScene);
      tickHerbs(dt, now);
      if(activeZoneId==='world'){if(typeof tickFaolchuDeathBursts==='function')tickFaolchuDeathBursts(dt);if(typeof tickBossHud==='function')tickBossHud();} // S270 — the Faolchú fights in the world's Ashenmoor too
    }

    // Zone-corpse glow pulse — only corpses in the current zone; emptied corpses stop glowing.
    // No despawn timer: corpses persist until the player returns later (or never, if they never revisit).
    // v61aj: both `gl` and `spark` are guarded — Bram's body has `spark:null`
    // (no loot-particle, since it's a named body) and the tick was throwing a
    // null-deref on `.position.y`. That exception killed the whole forEach,
    // which stopped interact-prompt updates, compass refresh, footstep SFX,
    // and everything else downstream in the tick. Defensive null checks are
    // worth a small cost; a thrown exception is catastrophic.
    ZONE_CORPSES.forEach(c=>{
      if(c.zone !== activeZoneId) return;
      if(c.items && c.items.length > 0){
        if(c.gl) c.gl.intensity = 0.8 + Math.sin(now*.004 + c.x) * .4;
        if(c.spark){
          c.spark.position.y = (c.y||0) + 0.55 + Math.sin(now*.003 + c.z) * .06;
          c.spark.visible = true;
        }
      } else {
        if(c.gl) c.gl.intensity = 0;
        if(c.spark) c.spark.visible = false;
      }
    });

    // Interaction prompts
    const activeGates=ZONES[activeZoneId]?ZONES[activeZoneId].gates:ASHENMOOR_GATES;
    const nearGate=activeGates.find(g=>Math.hypot(px-g.x,pz-g.z)<1.8);
    const nearPortal=PORTALS.find(p=>Math.hypot(px-p.x,pz-p.z)<2.0);
    // v61al: gate destroyed Ashenmoor houses out of the prompt — they can't
    // be entered (see the E-key guard in the interact handler). Without this
    // the player walks up to a pile of rubble and sees "Press E to enter
    // Bram's Forge." Damaged-but-standing buildings (Edna, oratory) keep
    // their prompt because they're still enterable quest targets.
    const nearHouseRaw=activeZoneId==='overworld'?HOUSES.find(h=>Math.hypot(px-h.doorX,pz-h.doorZ)<TOUCH)
                   :activeZoneId==='hearthwick'?HEARTHWICK_HOUSES.find(h=>Math.hypot(px-h.doorX,pz-h.doorZ)<TOUCH)
                   :activeZoneId==='ironhaven'?IRONHAVEN_HOUSES.find(h=>Math.hypot(px-h.doorX,pz-h.doorZ)<TOUCH)
                   // v61e1: generic per-zone houses lookup mirrors the interact handler.
                   :((ZONES[activeZoneId]&&ZONES[activeZoneId].houses)||[]).find(h=>!h.byAim&&Math.hypot(px-h.doorX,pz-h.doorZ)<TOUCH&&doorAtFeet(h))||null; /* S614 — a door entered by the crosshair (the ship's hatch) is not found by standing on it */
    const nearHouse = (nearHouseRaw && activeZoneId==='overworld' && _houseDestroyed(nearHouseRaw)) ? null : nearHouseRaw;
    const activeNPCs=(ZONES[activeZoneId]&&ZONES[activeZoneId].npcs)||[];
    const nearNPC=talkAimedNPC(activeNPCs); // v80 — aimed, not near; S596 — the nearest of those aimed at, the one E talks to
    const nearHerbPrompt=activeHerbs().find(h=>!h.harvested&&!h._tolled&&Math.hypot(px-h.x,pz-h.z)<TOUCH);
    // v61b: notice boards zone-scoped (each entry carries a `zone` tag).
    const nearBoard=(typeof isSettlementZone==='function' && isSettlementZone(activeZoneId))
      ? OW_NOTICE_BOARDS.find(b=>b.zone===activeZoneId&&Math.hypot(px-b.x,pz-b.z)<TOUCH) : null;
    const nearZCorpse=ZONE_CORPSES.find(c=>c.zone===activeZoneId&&c.items&&c.items.length>0&&lookingAt(c)); // v80 — look-at
    // v61al: Bram's body gets its own interact prompt — "investigate" on first
    // read (flavor text beat, advances Q7 obj 1), "loot" on subsequent visits
    // (once items remain but the flavor text has already landed). Without
    // this, the generic "loot" prompt misled the player into expecting the
    // loot panel and getting the investigate branch instead.
    const nearBramBodyPrompt=ZONE_CORPSES.find(c=>c.zone===activeZoneId&&c.bramBody&&Math.hypot(px-c.x,pz-c.z)<1.3);
    const iprOW=document.getElementById('ipr');
    if(typeof mountPrompt==='function'&&mountPrompt()){iprOW.textContent=mountPrompt();iprOW.style.opacity='1';iprOW.style.display='block';} /* S2989 — the saddle */
    else if(nearPortal&&typeof erNamePrompt==='function'&&erNamePrompt(nearPortal)){iprOW.textContent=erNamePrompt(nearPortal);iprOW.style.opacity='1';iprOW.style.display='block';} /* S1600 — a name owed at this door (Asked in Passing, errand 4) */
    else if(nearPortal&&typeof greatDoorPrompt==='function'&&greatDoorPrompt(nearPortal)){iprOW.textContent=greatDoorPrompt(nearPortal);iprOW.style.opacity='1';iprOW.style.display='block';} /* S1354 — a great gate's way back */
    else if(nearPortal){const ds=nearPortal.diffScale||DIFF_SCALE.normal;iprOW.innerHTML=`Press 'E' to enter <b>${nearPortal.name}</b>`; /* S2659 — no [difficulty · theme · size] on the door (Michael's playtest: they break immersion) */iprOW.style.opacity='1';iprOW.style.display='block';}
    else if(nearGate){
      // v61d7: tide-guarded gates show a different prompt when blocked.
      // v61d9: commission-guarded gates likewise.
      // Mirrors the v61d6 Caldric-safehouse pattern — visible obstacle that
      // explains itself instead of a silent no-op.
      if(nearGate.guard==='tide' && !isTideOut()){
        iprOW.textContent='The ferry to '+nearGate.label+' is held by the tide.';
      } else if(nearGate.guard==='commission' && !worldState.commissioned){
        iprOW.textContent=_commissionPrompt(nearGate.targetZone, nearGate.label);
      } else {
        iprOW.textContent=`Press 'E' to travel to ${nearGate.label}`;
      }
      iprOW.style.opacity='1';iprOW.style.display='block';
    }
    else if(nearHouse){
      // v61d6 — Locked-state prompt for the Caldric Safehouse pre-grant.
      // Same gate as the entry handler. Reads as "this is a real door, but
      // it isn't your door yet" rather than a silent no-op.
      if(nearHouse.id==='ih7' && !worldState.safehouseGranted){
        iprOW.textContent='Locked. Lord Caldric has the key.';
      } else if(typeof spireDoorHeld==='function'&&spireDoorHeld(nearHouse)){
        iprOW.textContent="Press 'E' to talk"; /* S1390 — the night sergeant's door: E turns you to him */
      } else if(activeZoneId==='world'&&typeof WORLD!=='undefined'&&WORLD.doorLockNow(nearHouse)&&!WORLD.doorPicked(nearHouse)){
        const lk=WORLD.doorLockNow(nearHouse);iprOW.textContent=(typeof knockPrompt==='function'&&knockPrompt(nearHouse,lk))/* S2650 — the knock */||(lk.kind==='home'?`${nearHouse.name} — locked for the night · E to pick the lock`:`${nearHouse.name} — locked till ${lk.opens} · E to pick the lock`); // S155
      } else {
        iprOW.textContent=`Press 'E' to enter ${nearHouse.name}`;
      }
      iprOW.style.opacity='1';iprOW.style.display='block';
    }
    else if(!nearHerbPrompt&&typeof specNear==='function'&&specNear()){iprOW.textContent=specPrompt(specNear());iprOW.style.opacity='1';iprOW.style.display='block';} /* S2160 */
    else if(nearHerbPrompt){iprOW.textContent=`Press 'E' to harvest ${typeof herbPromptName==='function'?herbPromptName(nearHerbPrompt):nearHerbPrompt.def.name}`;iprOW.style.opacity='1';iprOW.style.display='block';}
    else if(typeof pearlNear==='function'&&pearlNear()){iprOW.textContent="Press 'E' to open the oyster";iprOW.style.opacity='1';iprOW.style.display='block';} /* S2520 — an oyster on its bed */
    else if(typeof veinNear==='function'&&veinNear()){const v=veinNear(),n=veinLeft(v);iprOW.textContent=n<=0?'Worked out':MINE&&MINE.v===v?`Working the ${ORE_DEF[v.ore].name.toLowerCase()} · E to stop`:`Press 'E' to mine ${ORE_DEF[v.ore].name.toLowerCase()}`+(hasPick()?(typeof pickNeed==='function'?pickNeed(v):''):' (you need a pick)');iprOW.style.opacity='1';iprOW.style.display='block';} /* S1491 — a vein */
    else if(typeof treeNear==='function'&&(chopTool()||CHOP)&&treeNear()){const n=treeNear();iprOW.textContent=CHOP&&CHOP.t===n.t?`Felling · ${CHOP.n} of ${fellStrikes()} · E to stop`:`Press 'E' to fell the tree`+(chopTool()==='axe'?' (slow with an axe)':'');iprOW.style.opacity='1';iprOW.style.display='block';} /* S1511 — a tree, with a hatchet */
    else if(typeof clayPrompt==='function'&&clayPrompt()){iprOW.textContent=clayPrompt();iprOW.style.opacity='1';iprOW.style.display='block';} /* S2138 — clay */
    else if(typeof waterPrompt==='function'&&waterPrompt()){iprOW.textContent=waterPrompt();iprOW.style.opacity='1';iprOW.style.display='block';} /* S2012 — water B */
    else if(typeof campfireNear==='function'&&campfireNear()&&!cookOpen){iprOW.textContent="Press 'E' to tend the fire";iprOW.style.opacity='1';iprOW.style.display='block';} /* S1525 — a lit fire */
    else if(typeof homeYardAt==='function'&&homeYardAt()&&!homeOpen&&!benchOpen&&!cureOpen){iprOW.textContent="Press 'E' to see to the house";iprOW.style.opacity='1';iprOW.style.display='block';} /* S2153 — your house's yard */
    else if(nearBramBodyPrompt){
      // v61al: prompt changes based on whether the body has been read yet.
      // First-read branch advances the quest and shows the flavor text.
      if(!worldState.bramBodyRead){
        iprOW.textContent="Press 'E' to see to Bram";
      } else if(nearBramBodyPrompt.items && nearBramBodyPrompt.items.length>0){
        iprOW.textContent=`Press 'E' to loot ${nearBramBodyPrompt.name}`;
      } else {
        iprOW.textContent=`Press 'E' — Bram`;
      }
      iprOW.style.opacity='1';iprOW.style.display='block';
    }
    else if(nearZCorpse){iprOW.textContent=`Press 'E' to loot ${nearZCorpse.name}`;iprOW.style.opacity='1';iprOW.style.display='block';}
    else if(activeZoneId==='salthaven' && Math.hypot(px-24, pz-62)<1.5){
      // v61em: Salthaven Sea-Folk Shrine — examine prompt. Lore-canonical
      // sailors'-luck offering point. Hardcoded position (24,62) matches
      // the shrine mesh placed in salthaven's detailFn (west-harbor flip).
      iprOW.textContent="Press 'E' to examine the shrine";iprOW.style.opacity='1';iprOW.style.display='block';
    }
    else if(activeZoneId==='inis_rua' && Math.hypot(px-28, pz-53)<2.0){
      // v61ey: Inis Rua — the Mouth (Béal an Domhain). Sea-cave dungeon
      // entrance at the south cliff face. Examine prompt fires when the
      // player stands in front of the arch.
      iprOW.textContent="Press 'E' to examine the Mouth";iprOW.style.opacity='1';iprOW.style.display='block';
    }
    else if(activeZoneId==='droichead' && Math.hypot(px-44, pz-30)<2.0){
      // v61ez: Droichead — the Bridge keystones. Examine prompt fires
      // when the player stands at the bridge midpoint.
      iprOW.textContent="Press 'E' to examine the keystones";iprOW.style.opacity='1';iprOW.style.display='block';
    }
    // v61f7-v61f8: Greywatch examines (gate pillar + broken stair) lived
    // here. Removed v61f9 — see interact() comment block above for the
    // rationale. The fort_door portal handles its own E-prompt.
    else if(nearBoard){iprOW.textContent=`Press 'E' to read ${nearBoard.title}`;iprOW.style.opacity='1';iprOW.style.display='block';}
    else if(typeof flagstonePrompt==='function'&&flagstonePrompt()){iprOW.textContent=flagstonePrompt();iprOW.style.opacity='1';iprOW.style.display='block';} /* S1353 */
    else if(typeof spireStonePrompt==='function'&&spireStonePrompt()){iprOW.textContent=spireStonePrompt();iprOW.style.opacity='1';iprOW.style.display='block';} /* S1387 — the spire's stone */
    else if(typeof bladeStonePrompt==='function'&&bladeStonePrompt()){iprOW.textContent=bladeStonePrompt();iprOW.style.opacity='1';iprOW.style.display='block';} /* S802 — the Gate-Blade's stone */
    else if(typeof towerCellarPrompt==='function'&&towerCellarPrompt()){iprOW.textContent=towerCellarPrompt();iprOW.style.opacity='1';iprOW.style.display='block';} /* S1765 — a tower house's hatch and pit */
    else if(typeof limeCavePrompt==='function'&&limeCavePrompt()){iprOW.textContent=limeCavePrompt();iprOW.style.opacity='1';iprOW.style.display='block';} /* S1768 — a limestone cave's mouth */
    else if(typeof bellWreckPrompt==='function'&&bellWreckPrompt()){iprOW.textContent=bellWreckPrompt();iprOW.style.opacity='1';iprOW.style.display='block';} /* S801 — the Drowned Bell's wreck */
    else if(typeof ringCairnPrompt==='function'&&ringCairnPrompt()){iprOW.textContent=ringCairnPrompt();iprOW.style.opacity='1';iprOW.style.display='block';} /* S800 — the Noon Ring's cairn */
    else if(typeof townRackPrompt==='function'&&townRackPrompt()){iprOW.textContent=townRackPrompt();iprOW.style.opacity='1';iprOW.style.display='block';} /* S2136 — a smith's or a harbour's rack in its yard */
    else if(typeof yardRackPrompt==='function'&&yardRackPrompt()){iprOW.textContent=yardRackPrompt();iprOW.style.opacity='1';iprOW.style.display='block';} /* S1657 — a Markish yard's staff rack */
    else if(typeof ringPrompt==='function'&&ringPrompt()){iprOW.textContent=ringPrompt();iprOW.style.opacity='1';iprOW.style.display='block';} /* S1658 — the ladder's ring's gate and post */
    else if(typeof roadPackPrompt==='function'&&roadPackPrompt()){iprOW.textContent=roadPackPrompt();iprOW.style.opacity='1';iprOW.style.display='block';} /* S2301 — the road's pack */
    else if(activeZoneId==='world'&&typeof WORLD!=='undefined'&&WORLD.shipPrompt()){iprOW.textContent=WORLD.shipPrompt();iprOW.style.opacity='1';iprOW.style.display='block';} // v80 C
    else if(nearNPC){const _nd=nearNPC.def||{},_nm=(activeZoneId==='world'&&_nd.name)?`${_nd.name}${_nd.role&&_nd.role!=='Villager'?' — '+_nd.role:''}`:null;iprOW.textContent=_nm?`${_nm} — Press 'E' to talk`:"Press 'E' to talk";iprOW.style.opacity='1';iprOW.style.display='block';}
    else{iprOW.style.opacity='0';setTimeout(()=>{if(iprOW.style.opacity==='0')iprOW.style.display='none';},260);}
  }
  else if(lid&&isInterior()){
    // Interior NPC — amble + animation
    if(intNPCMesh&&!intNPCMesh.userData.asleep){ /* S739 — a sleeper lies still */
      const am=intNPCMesh.userData.amble;
      if(am&&!am.paused){
        intAmbleStep(intNPCMesh,dt); // S365 — the step lives in intAmbleStep so a test can walk the keeper
      } else if(am&&am.paused){
        // Priest: gentle rotation sway only, stays at altar
        intNPCMesh.rotation.y=(am.ry||0)+Math.sin(swT*.4)*.08; /* S1437 — about the heading its builder gave (am.ry), else 0 as before */
      }
      // Subtle unified breath bob — same scale as exterior NPCs
      intNPCMesh.position.y=(intNPCMesh.userData.floorY||0)+Math.sin(swT*1.4)*.006; /* S1436 — on her own floor (a resident woken upstairs) */
      const armSwing=am&&!am.paused?Math.sin(swT*3.2)*.28:Math.sin(swT*1.2)*.08;
      // Arms are children index 3 and 4 in buildNPCMesh (after body=0,head=1,eyes=2)
      if(intNPCMesh.children[3])intNPCMesh.children[3].rotation.x= armSwing;
      if(intNPCMesh.children[4])intNPCMesh.children[4].rotation.x=-armSwing;
    }
    const nearKeeper=keeperAimed(); // v80 — aimed; S798 — one rule with E's (50-travel.js)
    // v61d4 — added safehouse:8 to room-depth lookup so the exit threshold
    // resolves correctly indoors. Same fix applies in the interact handler.
    const _rd=(currentHouse&&(currentHouse._roomD||{weapon:10,armor:10,potion:9,misc:9,inn:11,church:16,castle:22,safehouse:8}[currentHouse.type||'misc']))||9,_rw=(currentHouse&&currentHouse._roomW)||10;
    const nearExit=intExitZ(currentHouse,pz,_rd)&&Math.abs(px-intDoorX(currentHouse))<((currentHouse&&currentHouse._exitW)||1.6)&&jumpY<.6&&!personAimedIn(); /* S1392 — the door's reach as E reads it (50-travel.js): a kit room's own */ /* S905 — a person aimed at wins, as E's own rule */ // v80 S13 — at the door, on the ground floor
    // v61d4 — Stash + bed proximity prompts. Both check the live globals
    // set by buildInterior's safehouse branch; null in any other interior.
    const nearStash=stashAimed(); /* S656 — the prompt asks what E does */
    const _nbd=INT_BEDS.length?intBedTarget():null;const nearBed=INT_BEDS.length?(!!_nbd&&!!(typeof WORLD!=='undefined'&&WORLD.bedPrompt(_nbd))):(intBedPos && Math.hypot(px-intBedPos.x,pz-intBedPos.z)<TOUCH && bedAimed(intBedPos)); /* S645 — the prompt asks what E does: under the crosshair, and intBedPos only where E reads it */ // v80 — any usable bed
    const iprInt=document.getElementById('ipr');
    const _dpr=(typeof WORLD!=='undefined'&&WORLD.intDoorPrompt)?WORLD.intDoorPrompt():null; // v80 S143
    if(nearExit){iprInt.textContent=(currentHouse&&currentHouse._exitText)||"Press 'E' to leave";iprInt.style.opacity='1';iprInt.style.display='block';}
    else if(_dpr&&!(_nbd&&nearBed)){iprInt.textContent=_dpr;iprInt.style.opacity='1';iprInt.style.display='block';}
    else if(nearStash){iprInt.textContent="Press 'E' to access stash";iprInt.style.opacity='1';iprInt.style.display='block';}
    else if(typeof benchNear==='function'&&benchNear()&&!benchOpen){iprInt.textContent="Press 'E' to work at the bench";iprInt.style.opacity='1';iprInt.style.display='block';} /* S1527 — the cabin's bench */
    else if(typeof chartHoldNear==='function'&&chartHoldNear()){iprInt.textContent=CHART_PROMPT;iprInt.style.opacity='1';iprInt.style.display='block';} /* S1880 — her chart table */
    else if(nearBed){iprInt.textContent=(_nbd&&typeof WORLD!=='undefined'&&WORLD.bedPrompt(_nbd))||"Press 'E' to rest";iprInt.style.opacity='1';iprInt.style.display='block';} // v80 S141 — the bed says whose it is
    else if(typeof greatForgeNear==='function'&&greatForgeNear()&&!forgeOpen&&!personAimedIn()){iprInt.textContent="Press 'E' to work the forge";iprInt.style.opacity='1';iprInt.style.display='block';} /* S2562 — the keep's great forge, at its corner */
    else if(typeof stillNear==='function'&&stillNear()&&!brewOpen&&!keeperAimed()){iprInt.textContent="Press 'E' to work the still";iprInt.style.opacity='1';iprInt.style.display='block';} /* S2560 — a drawn apothecary's still, unless you look at the keeper */
    else if(nearKeeper){iprInt.textContent=(typeof sleeperAsleep==='function'&&sleeperAsleep())?(currentHouse&&currentHouse.keeper?currentHouse.keeper:'The resident')+" (asleep) — Press 'E' to wake":(currentHouse&&currentHouse.keeper?currentHouse.keeper+" — ":"")+"Press 'E' to talk"; /* S770 — over a sleeper (#255) */iprInt.style.opacity='1';iprInt.style.display='block';}
    else if(typeof homeHere==='function'&&homeHere()&&!homeOpen&&!benchOpen&&!cureOpen){iprInt.textContent="Press 'E' to see to the house";iprInt.style.opacity='1';iprInt.style.display='block';} /* S2137 — your house's page */
    else{iprInt.style.opacity='0';setTimeout(()=>{if(iprInt.style.opacity==='0')iprInt.style.display='none';},260);}
  }
  else{
    if(typeof tickBossHud==='function')tickBossHud(); /* S732 — the bar below ground: the master's, or none */
    KEYS.forEach(k=>{if(k.collected||k.floor!==currentFloor)return;k.obj.rotation.y+=dt*2.2;k.obj.position.y=.5+Math.sin(swT*1.9)*.08;if(Math.hypot(px-k.x,pz-k.z)<.8){k.collected=true;bagAdd({name:k.keyName,ico:'🗝',type:'misc',qty:1});dScene.remove(k.obj);dScene.remove(k.gl);addLog('🗝','Found the '+k.keyName);showMsg('Found the '+k.keyName+'!','#ffd700');}});
    if(typeof tickChandeliers==='function')tickChandeliers(); /* S2791 — a cut chandelier's fall, and what it lands on */
    for(let i=BALLS.length-1;i>=0;i--){const fb=BALLS[i];
      // v64.2 — Arrow motion path (gravity, sub-stepped collision, stuck states).
      // Routed before the generic spell motion. See tickZoneBalls for the
      // matching shape; logic is identical except dungeon scene cleanup.
      if(fb.userData.isArrow){
        const arrowState = tickArrowMotion(fb, dt, /*isOW=*/false);
        if(arrowState === 'expired'){
          if(fb.parent) fb.parent.remove(fb);
          BALLS.splice(i,1);
          continue;
        }
        if(arrowState === 'stuck-geom' || arrowState === 'stuck-enemy'){
          continue;
        }
        // 'flying' — fall through to the arrow-vs-enemy block below. The
        // generic spell motion section is gated by an else branch so arrows
        // skip the spell tick path entirely.
      } else {
      fb.userData.life-=dt;fb.position.x+=fb.userData.vx*dt;fb.position.y+=(fb.userData.vy||0)*dt;fb.position.z+=fb.userData.vz*dt;if(fb.userData._halo){fb.userData._halo.rotation.z+=dt*6;fb.userData._halo.rotation.y=Math.sin(performance.now()*0.004)*0.25;}
      // End-of-flight: life expired OR hit geometry. Caor Mastery detonates on wall or floor impact — solid contact of any kind.
      // Life expiry does NOT detonate — out-of-energy embers fizzle silently.
      {
        if(typeof liftVaneHit==='function'&&liftVaneHit(fb)){dScene.remove(fb);BALLS.splice(i,1);continue;} /* S2418 — Séideán into a lift's vane (68-dungeon-misc.js) */
        const hitWall=dSolid(fb.position.x,fb.position.z);
        const groundY=currentFloor===2?FLOOR2_Y:0;
        const hitGround=fb.position.y<=groundY;
        if(fb.userData.life<=0||hitWall||hitGround){
          if((hitWall||hitGround) && fb.userData.spell && fb.userData.spell.id==='caor' && fb.userData.tier===3){
            const blastY = hitGround ? groundY+0.1 : fb.position.y;
            triggerCaorBlast(dScene, fb.position.x, blastY, fb.position.z, fb.userData.spell, fb.userData.tier, false);
          }
          dScene.remove(fb);BALLS.splice(i,1);continue;
        }
      }
      } // end of v64.2 non-arrow branch
      // Enemy orbs — checked independently, hit player not enemies
      if(fb.userData.isEnemyOrb){
        if(Math.hypot(fb.position.x-px,fb.position.z-pz)<0.65&&!rollUntouchable(performance.now()/1000)){ // S283 — and through a bolt
          const dmg=fb.userData.dmg||10;
          const def2=_armour();
          // v61c7 — Magic block check now applies in dungeons too.
          // Pre-v61c7 the Phantom/Wraith bolt path skipped blocking
          // entirely — right-click did NOTHING against magic in dungeons
          // even though it worked against melee. Now mirrors the boss
          // Caor fireball path: 40% reduction with shield, 15% bare,
          // stamina cost scaled by Resolve.
          const sh = EQ.offhand;
          const hasShield = sh && sh.shieldType==='shield';
          const _resolveMult = resolveBlockMult(); // S1047 — 1% a Resolve point
          let finalDmg;
          if(blocking){
            const magicReduction = _blockBoost(hasShield ? (sh.magicBlock||0.40) : 0.15);
            const reducedRaw = Math.round(dmg * (1-magicReduction) * _magicResist());
            finalDmg = _warded(Math.max(1, reducedRaw - Math.floor(def2*.3)), fb.userData.fire?FIRE_SRC:null);
            const absorbed = dmg - Math.round(dmg * (1-magicReduction));
            const magicBlockStamCost = Math.max(1, Math.round(absorbed * _resolveMult));
            stamina = Math.max(0, stamina - magicBlockStamCost);
            if(stamina===0){ staminaCD = 2; lvAct.staminaDepleted++; }
            sndBlock(); blockFlashT = 0.4; blockFlashCol = '#cc44ff';
          } else {
            finalDmg = _warded(Math.max(1, Math.round(dmg * _magicResist()) - Math.floor(def2*.3)), fb.userData.fire?FIRE_SRC:null);
            sndPlayerHurt();
          }
          PHP=Math.max(0,PHP-finalDmg);hurtT=.4;
          lvAct.damageTaken+=finalDmg;armourUse();
          lastHitT=performance.now()/1000;
          if(PHP<=0&&!dead)playerDead();
          dScene.remove(fb);BALLS.splice(i,1);
        }
        continue;
      }
      // v64 — Arrow vs dungeon enemy. Dungeon-side mirror of the tickZoneBalls
      // arrow branch. Uses ENEMIES (not ZE), checks e.floor + e.disguised
      // (mimics in chest-pose ignore arrows just like they ignore melee).
      // Hit applies wType-resolved physical damage and triggers normal-melee
      // posture drain. Single-target, despawns on contact.
      if(fb.userData.isArrow){
        let arrowHit = false;
        ENEMIES.forEach(e=>{
          if(arrowHit || e.dead || e.floor!==currentFloor || e.disguised || fb.userData.passed===e) return;
          if(Math.hypot(fb.position.x-e.x, fb.position.z-e.z) < ARROW_HIT_RADIUS){
            arrowHit = true;
            const _thru = arrowPasses(fb.userData, e); /* S982 — Through: the arrow flies on past this one */
            const _ad = arrowDealt(fb.userData, e); /* S2777 — the head by purpose (arrowDealt, 62-actions.js): the roll, the resist, the def */
            const wt = _ad.wt, resistMult = _ad.resistMult;
            let dmg = _ad.dmg;
            // Dormant Gargoyle bonus (matches melee path: dormant enemies take 2×).
            if(e.dormant) dmg = Math.floor(dmg * 2);
            dmg = challengeDealt(dmg); /* S684 — the challenge */
            if(e.alert)skillUse('bow',1,e); /* S941 — an arrow on an alert foe */
            e.hp = Math.max(0, e.hp - dmg);
            if(e.hpFg){ e.hpFg.scale.x = e.hp/e.maxHp; e.hpFg.position.x = (e.hp/e.maxHp-1)*.275; }
            e.alert = true;
            sndHitEnemy((typeof wType!=='undefined'?wType:(typeof wt!=='undefined'?wt:undefined)),((typeof physResistMult!=='undefined'&&physResistMult<.8)||(typeof resistMult!=='undefined'&&resistMult<.8)));
            // Posture drain (normal melee tier)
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
            const tagInfo = {dmg, resistMult, wType:wt, crit:false, backstab:false, defPierced:_ad.defPierced};
            arrowRider(fb.userData, e, dmg); /* S2777 — the head's bleed, burn or slow */
            dmgNum(e,dmg,tagInfo); /* S761 — #198 A */
            if(e.hp<=0){
              killE(e, ` (ARROW)${dmgTag(tagInfo, e)}`);
              if(!_thru){ dScene.remove(fb); BALLS.splice(i,1); }
            } else {
              // v64.2 — Stick arrow into enemy body (parent to body mesh).
              // Arrow stays in BALLS so stuckLife ticks down via
              // tickArrowMotion. On enemy death, the body mesh despawn
              // will pull the arrow with it (despawn-with-corpse).
              const body = enemyBodyMesh(e);
              if(!_thru) _stickArrowToEnemy(fb, body, dScene);
            }
          }
        });
        if(arrowHit) continue;
        // Arrow missed — let it keep flying.
        continue;
      }
      // Player spells — hit enemies
      // Caor Mastery intercept: blast on first enemy contact, skip single-target damage path.
      if(fb.userData.spell && fb.userData.spell.id==='caor' && fb.userData.tier===3){
        let contact=false;
        for(const e of ENEMIES){
          if(e.dead||e.floor!==currentFloor||e.disguised)continue;
          if(Math.hypot(fb.position.x-e.x,fb.position.z-e.z)<.6){contact=true;break;}
        }
        if(contact){
          triggerCaorBlast(dScene, fb.position.x, fb.position.y, fb.position.z, fb.userData.spell, fb.userData.tier, false);
          dScene.remove(fb);BALLS.splice(i,1);continue;
        }
      }
      ENEMIES.forEach(e=>{if(e.dead||e.floor!==currentFloor||e.disguised)return;if(Math.hypot(fb.position.x-e.x,fb.position.z-e.z)<.6){const sp=fb.userData.spell||SPELLS[0];const tier=fb.userData.tier||1;
        if(sp.status){statusBolt(e,sp,tier,fb.userData.rider);dScene.remove(fb);BALLS.splice(i,1);return;} /* S1610 — a status bolt (Fréamh) deals nothing */
        const info=applySpellDamage(e, sp, tier);const dmg=info.dmg;e.hp=Math.max(0,e.hp-dmg);e.hpFg.scale.x=e.hp/e.maxHp;e.hpFg.position.x=(e.hp/e.maxHp-1)*.275;e.alert=true;
        if(fb.userData.rider)riderHit(e,fb.userData.rider,dmg); /* S1602 — the joined word's rider */
        if(sp.id==='tintreach')tintreachLeap(e,sp,tier); /* S1606 — the leap */
        if(sp.school==='gaoth')gaothKnock(e); /* S1626 — Gaoth 100 */
        if(sp.school==='solas')solasStagger(e); /* S1659 — Solas 100 */
        // Sioc — freeze on hit. Mastery (Still-Winter's Touch) stacks the duration on repeat hits up to a 4.5s ceiling;
        // lower tiers just refresh to 1.5s. Also fixes a pre-v35 leak where every hit pushed a new entry (only the first was read).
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
        // Solas-Gheal — Morning's-First-Word (Mastery): heals caster on kill. Fires BEFORE killE so the message ordering reads naturally.
        if(e.hp<=0 && sp.id==='solas_gheal' && tier===3){
          const healAmt=Math.round(effMaxHP()*0.15);
          PHP=Math.min(effMaxHP(), PHP+healAmt);
          showMsg(`✨ Morning's-First-Word — +${healAmt} HP`,'#aaffaa');
        }
        dmgNum(e,dmg,info); /* S761 — #198 A: the number, not the line */
        if(e.hp<=0)killE(e,dmgTag(info,e));dScene.remove(fb);BALLS.splice(i,1);}});}
    staggerSweep();
    try{foeDunPack(ENEMIES,currentFloor);}catch(err){} /* S2923 — a fort's or a lair's pack, and its break (74-strikes.js) */
    ENEMIES.forEach(e=>{if(e.dead||e.floor!==currentFloor)return;if(typeof dFoeIce==='function')dFoeIce(e); /* S1692 — a foe on a frozen pool stands on its ice */const T=targetOf(e);const dist=Math.hypot(T.x-e.x,T.z-e.z);
      if(e.flier&&typeof eagleTick==='function'&&eagleTick(e,dt,T,dist))return; /* S2116 — the dusk eagle flies on its own tick (68-dungeon-misc.js) */
      // S222 — a slime quivers, faster as it creeps; a fire elemental's flames flicker and its core eases back to its glow
      if(e.limbs&&e.limbs.slime&&e.limbs.body){const q=Math.sin(swT*(e.alert?7:3)+(e.ph||0))*.05;e.limbs.body.scale.set(1+q,1-q*1.4,1+q);}
      if(e.limbs&&e.limbs.flames){const L=e.limbs.flames;for(let i=0;i<L.length;i++){const m=L[i],f=1+.18*Math.sin(swT*9+i*1.7+(e.ph||0))+.08*Math.sin(swT*23+i);m.scale.set(m.userData.s0.x,m.userData.s0.y*f,m.userData.s0.z);}
        const cm=e.limbs.body&&e.limbs.body.material;if(cm&&cm.emissive&&e.limbs.coreEm&&!(e._wind>0))cm.emissive.lerp(e.limbs.coreEm,Math.min(1,dt*4));}
      // v61gj — Defensive lazy init for pre-ship saves + posture regen tick.
      // Runs regardless of alert state so an enemy posture-broken then kited
      // out of detection range still recovers cleanly while off-screen.
      if(typeof e.posture!=='number') initPosture(e);
      tickPostureRegen(e, dt, now);
      if(e._rout){foeCowerStep(e,dt,T);const _cy=e.baseY;e.mesh.position.set(e.x,_cy,e.z);if(e._cower)e.mesh.lookAt(T.x,_cy,T.z);else e.mesh.lookAt(e.x+Math.sin(e._routYaw||0),_cy,e.z+Math.cos(e._routYaw||0));e.el.position.set(e.x,.8,e.z);return;} /* S2923 — broken below ground: it runs to the cell farthest from you and cowers (foeCowerStep, 74-strikes.js) */
      if(e.cloakSleep&&typeof cloakSleepTick==='function'&&cloakSleepTick(e))return; /* S992 — the cloak's master sleeps until struck (#270 1A) */
      // v63 — Directional detection. canSeePlayer combines distance,
      // sneak/buff modulation, vision cone, and hearing radius. LOS still
      // checked separately (existing dungeon behavior) since it uses dSolid.
      const _ward=typeof solasWards==='function'&&solasWards(e); /* S1349 — Solas's gift: the undead leave you be until one is struck */
      const _calm=_ward||(typeof beastAtPeace==='function'&&beastAtPeace(e));if(_calm)e.alert=false;if(_calm&&!_ward&&typeof cloakTurnAway==='function')cloakTurnAway(e,()=>canSeePlayer(e,dist,8)); /* S777 — the Wolf-Mother's Cloak, underground as in the open */
      const _sight=e.pocket&&e.ranged?GATE_ARCHER_SIGHT:8;
      const _blind=typeof blindTick==='function'&&blindTick(e); /* S1627 — Dorcha: a blind foe loses you until it ends */
      if(!e.alert && !_calm && !_blind && !e._homing && canSeePlayer(e, dist, _sight)){ /* S635 — 3.5 → 8 (Michael's A on #190); S1323 — an archer in a gate's pocket sees 20 m, and a foe walking home sees nothing until it is home */
        // Quick LOS: cast ~8 steps between enemy and player, check for walls
        let los=true;
        for(let t=0.15;t<0.9;t+=0.15){
          const tx=e.x+(T.x-e.x)*t,tz=e.z+(T.z-e.z)*t;
          if(dSolid(tx,tz)){los=false;break;}
        }
        if(los)e.alert=true;
      }
      // Stay alert while within a larger radius — only forget player when far away
      if(e.alert&&dist>Math.max(14,_sight,e.ranged?ARCHER_COVER.shoot[1]:0))e.alert=false; /* S2867 — a ranged foe shoots to 20 m, so it keeps you to 20 m */ /* S1323 — an archer of a pocket forgets you past its own 20 m, not at 14 */
      // S1323 (F5's session 3, the build sheet's leash) — a foe of a gate's pocket wakes its pocket when it wakes, by sight or by a
      // blow; past the pocket's radius + 10 m it gives up and walks home, keeping its wounds, as it does when it forgets you at 14 m
      if(e.pocket){const P=e.pocket;
        if(e.alert&&!e._pkAwake){if(e._homing){e.path=[];e.pathT=0;}e._homing=false;e._pkAwake=true;for(const o of ENEMIES)if(o!==e&&!o.dead&&o.floor===e.floor&&o.pocket&&o.pocket.id===P.id&&!o.alert&&!o.dormant&&!o.disguised&&!o.cloakSleep){o.alert=true;o._homing=false;o._pkAwake=true;}}
        if(e.alert&&Math.hypot(e.x-P.x,e.z-P.z)>P.r+GATE_LEASH)e.alert=false;
        if(!e.alert&&e._pkAwake&&!_blind){e._homing=true;e.hasCried=false;e.path=[];e.pathT=0;}
        e._pkAwake=e.alert||(_blind&&e._pkAwake);} /* S1627 — a blind foe is not sent home: it finds you again when the 4 s end */
      // Vanish buff — enemies lose the player
      if(_hasBuff('vanish')&&e.alert){e.alert=false;e.hasCried=false;}
      // v63 — Unaware patrol behavior. Dungeon enemies previously stood
      // motionless when unaware; now they wander/scan around their spawn point.
      // Two patterns chosen randomly at spawn (e.patrolType):
      //   'wander' — slow circle near homeX/homeZ (~2u radius), like zone enemies
      //   'scan'   — stand still, slowly rotate combatYaw to sweep the area
      // Dormant enemies (Gargoyle statues) skip patrol — they're statues
      // until activated by the dormant block below. Slimes also skip; they
      // hover/jiggle but don't need a patrol path.
      if(!e.alert){
        if(typeof foeLookStep==='function'&&foeLookStep(e,dt,true))return; /* S2781 — gone to look at an arrow's noise */
        if(e._homing&&!e.dormant){const hd=Math.hypot(e.homeX-e.x,e.homeZ-e.z); /* S1323 — home by the cells' path, at a walk */
          if(hd<.75){e._homing=false;e.path=[];}
          else{e.pathT-=dt;if(e.pathT<=0||!e.path||!e.path.length){e.path=bfs(e.x,e.z,e.homeX,e.homeZ);e.pathT=2;}
            const nx0=e.path&&e.path.length?dAt(e.path[0][0]):e.homeX,nz0=e.path&&e.path.length?dAt(e.path[0][1]):e.homeZ,dx=nx0-e.x,dz=nz0-e.z,d=Math.hypot(dx,dz);
            if(d<.1&&e.path&&e.path.length)e.path.shift();
            else if(d>0){const step=Math.min(d,dungeonChaseSpeed(e)*.6*dt);const [nx,nz]=dSlide(e.x,e.z,dx/d*step,dz/d*step);e.x=nx;e.z=nz;e.combatYaw=Math.atan2(dx,dz);}
            if(e.limbs&&!e.isWraith){e.walkT+=dt*e.spd*6;const sw=Math.sin(e.walkT)*.45;if(e.limbs.legL)e.limbs.legL.rotation.x=sw;if(e.limbs.legR)e.limbs.legR.rotation.x=-sw;}
            const _hy=e.isWraith?Math.sin(swT*1.4+e.ph)*.12:0;e.mesh.position.set(e.x,e.baseY+_hy,e.z);e.mesh.rotation.y=e.combatYaw;e.el.position.set(e.x,.8,e.z);return;}}
        if(e.dormant){
          // Statue pose — keep mesh at home position, no rotation, no movement.
          e.mesh.position.set(e.x, e.baseY, e.z);
          e.el.position.set(e.x, .8, e.z);
          return;
        }
        // Slimes have no clear "front" and just bob in place visually; mimics
        // stay static whether disguised (chest pose) or revealed (lurking). Both
        // skip patrol but still update mesh position so terrain following works.
        const _patrolFam = enemyPostureFamily(e);
        if(_patrolFam === 'slime' || _patrolFam === 'mimic'){
          e.mesh.position.set(e.x, e.baseY, e.z);
          e.el.position.set(e.x, .8, e.z);
          return;
        }
        // Resolve patrol type (defensive — older saves may lack the field).
        const _patrolType = e.patrolType || 'scan';
        if(_patrolType === 'wander'){
          // Slow circular wander near home. Mirrors zone enemy wander logic
          // but uses dSolid for dungeon collision. Speed is e.spd*.3 — same
          // ratio as the zone code so wander feels consistent across biomes.
          e.walkT = (e.walkT || 0) + dt * 0.5;
          const wx = e.homeX + Math.sin(e.walkT * 0.4 + (e.patrolPhase||0)) * 2.0;
          const wz = e.homeZ + Math.cos(e.walkT * 0.4 + (e.patrolPhase||0)) * 2.0;
          const dx2 = wx - e.x, dz2 = wz - e.z;
          const wd = Math.hypot(dx2, dz2) || 1;
          const step = e.spd * 0.3 * dt;
          const [nx, nz] = dSlide(e.x, e.z, dx2/wd*step, dz2/wd*step);
          e.x = nx; e.z = nz;
          // Face the direction of motion — gives the patrol a real "front".
          if(wd > 0.1){
            e.combatYaw = Math.atan2(dx2/wd, dz2/wd);
          }
        } else {
          // 'scan' — stand still, slowly rotate combatYaw. Sweep ~0.4 rad/sec
          // gives a full 360° turn in ~16s with sine variation. The patrolPhase
          // offset ensures multiple scanners aren't all facing the same way.
          e.scanT = (e.scanT || 0) + dt;
          e.combatYaw = (e.patrolPhase || 0) + Math.sin(e.scanT * 0.4) * Math.PI;
        }
        // Apply mesh transform — wraiths hover, others sit at baseY.
        const _hoverY = e.isWraith ? Math.sin(swT * 1.4 + e.ph) * 0.12 : 0;
        e.mesh.position.set(e.x, e.baseY + _hoverY, e.z);
        e.mesh.rotation.y = e.combatYaw;
        e.el.position.set(e.x, .8, e.z);
        return;
      }
      // First-alert cry
      if(!e.hasCried){e.hasCried=true;sndEnemyCry(e.name);}
      e.atkCd-=dt;e.pathT-=dt;
      if(e._slamT>0&&isStaggered(e))slamCancel(e); // S404 — a staggered master loses its slam
      // Stagger check
      if(bossRearing(e))unstagger(e); /* S2865 — a rearing boss is beyond any stagger */
      const stag=staggered.find(s=>s.e===e);if(stag){stag.t-=dt;if(stag.t<=0){staggered=staggered.filter(s=>s.e!==e);reraiseGuard(e);}else{e.mesh.position.set(e.x,e.baseY,e.z);e.mesh.lookAt(T.x,e.mesh.position.y,T.z);e.el.position.set(e.x,.8,e.z);if(typeof foeDeflect==='function')foeDeflect(e);return;}} /* S1898 — a parried foe's deflect (32-people.js) */
      // Dormant state (Gargoyle) — statue-frozen until player comes close. No movement, no attack, no orbit.
      // Activation happens when player within 4u: flash + cry + clears dormant flag.
      if(e.dormant){
        if(dist < 4.0){
          e.dormant = false;
          e.alert = true;
          e.hasCried = true; sndEnemyCry(e.baseType||'Gargoyle');
          showMsg(`A ${e.name} awakens!`, '#cc8844');
          // Restore normal aura + brief flash. Flash decays back to 0.7 over 500ms.
          e.el.intensity = 2.5;
          const flashStart = performance.now();
          const flashTick = () => {
            if(e.dead) return;
            const ft = (performance.now() - flashStart) / 500;
            if(ft >= 1){ e.el.intensity = 0.7; return; }
            e.el.intensity = 2.5 - (2.5 - 0.7) * ft;
            requestAnimationFrame(flashTick);
          };
          requestAnimationFrame(flashTick);
        } else {
          // Keep mesh in dormant pose — still looks at nothing
          e.mesh.position.set(e.x, e.baseY, e.z);
          e.el.position.set(e.x, .8, e.z);
          return;
        }
      }
      // Disguised (Mimic) — looks like a chest. Pre-v61d5 the reveal AND
      // burst hit fired automatically when the player walked within 1.0u,
      // making the Mimic a proximity landmine: a free 30-50dmg hit on first
      // encounter with no opportunity to block. Now the disguise persists
      // until the player INTERACTS — same E-press they'd use on a real
      // chest. Reveal+telegraph fires from revealMimic() (called from the
      // dungeon interact handler), giving the player a block window before
      // the burst lands. The chest-prompt-detection in iprEl picks up
      // disguised mimics via a parallel ENEMIES.find at the prompt site
      // so the affordance reads identically to a real chest.
      if(e.disguised){
        // Still disguised — chest sits motionless. No proximity reveal.
        e.mesh.position.set(e.x, e.baseY, e.z);
        e.el.position.set(e.x, .8, e.z);
        return;
      }
      // Flee state (Kobold Thief) — at low HP, back away from player for a few seconds then rejoin the fight.
      // fleeT > 0 means currently fleeing. Entered when canFlee and hp < 30% and not already triggered.
      if(e.canFlee && !e._fleeTriggered && e.hp < e.maxHp * 0.3){
        e._fleeTriggered = true;
        e.fleeT = 3.0;
        showMsg(`${e.name} breaks away!`, '#ddcc44');
      }
      if(e.fleeT > 0){
        e.fleeT -= dt;
        // Run away from player
        const dx = e.x - T.x, dz = e.z - T.z, dd = Math.hypot(dx, dz) || 1;
        const step = e.spd * 1.1 * dt; // slightly faster when panicked
        const [nx, nz] = dSlide(e.x, e.z, (dx/dd) * step, (dz/dd) * step);
        e.x = nx; e.z = nz;
        e.mesh.position.set(e.x, e.baseY, e.z);
        e.mesh.lookAt(T.x, e.baseY, T.z); // still faces player while backing away
        e.el.position.set(e.x, .8, e.z);
        // Limb walk while fleeing
        if(e.limbs && !e.isWraith){
          e.walkT += dt * e.spd * 10;
          const swing = Math.sin(e.walkT) * .6;
          if(e.limbs.legL) e.limbs.legL.rotation.x = swing;
          if(e.limbs.legR) e.limbs.legR.rotation.x = -swing;
          if(e.limbs.armL) e.limbs.armL.rotation.x = -swing * 0.8;
          if(e.limbs.armR) e.limbs.armR.rotation.x = swing * 0.8;
        }
        return;
      }
      // S404 — a lair's master winds up its slam: it holds still and starts no other blow until it lands
      if(bossPhaseTick(e,now)){e.mesh.position.set(e.x,e.baseY,e.z);foeFace(e,T,e.baseY);e.el.position.set(e.x,.8,e.z);return;} /* S2865 — it rears or stands open (BOSS_PHASES, 74-strikes.js) */
      if(tickMasterCharge(e,dt,dist,now)){e.mesh.position.set(e.x,e.baseY,e.z);e.mesh.lookAt(e.x+e._charge.ux,e.baseY,e.z+e._charge.uz);e.el.position.set(e.x,.8,e.z);return;} /* S2864 — the master's charge (74-strikes.js) */
      if(e.dragon){dragonTurn(e,T,dt);if(tickTailSweep(e,dt,now,null)){e.mesh.position.set(e.x,e.baseY,e.z);foeFace(e,T,e.baseY);e.el.position.set(e.x,.8,e.z);return;}} /* S2935 — a dragon turns at 90° a second, and sweeps its back with its tail (74-strikes.js) */
      const _slam=tickMasterSlam(e,dt,dist,now);
      // Ranged enemies hold at distance 3-5; melee enemies always close
      // S2867 — foes and bosses B, the archer's row below ground: a Phantom, a Wraith or a Fire Elemental shoots from 8–20 m out of cover
      // (a pier, a jamb, a wall's end), steps out for the 0.7 s draw, backs off within 6 m and after 3 s closes as a blade (archerStep,
      // 74-strikes.js). With no cover and no line to you, or past 18 m, it comes along the cells' path until it has one.
      let _arc=null,_rpath=false,_rmv=false;
      if(e.ranged&&e.alert&&!_slam){const _rp=!e._knife&&e._draw==null&&!(e._cov&&e._cov.p)&&(dist>ARCHER_COVER.keep[1]||!archerClear(e.x,e.z,T,dSolid));
        _arc=archerStep(e,T,dt,{solid:dSolid,reach:(x,z)=>archerClear(x,z,{x:e.x,z:e.z},dSolid),step:(sx,sz)=>{if(_rp)return;const[nx,nz]=dSlide(e.x,e.z,sx,sz);_rmv=true;e.x=nx;e.z=nz;},spd:dungeonChaseSpeed(e),list:ENEMIES});
        _rpath=_rp&&e._draw==null&&_arc!=='knife';}
      const _rk=e.ranged&&_arc==='knife'; /* its knife out: it fights as a blade */
      const _dgs=!e.ranged&&!_slam&&!(e.telegraphT>0)?foeGuardSpot(e,T,ENEMIES):null; /* S2851 — a defender stands between you and its archer (74-strikes.js) */
      if(_dgs){const gx=_dgs.x-e.x,gz=_dgs.z-e.z,gd=Math.hypot(gx,gz);if(gd>.05){const step=Math.min(gd,(e.spd||1.2)*dt);const[nx,nz]=dSlide(e.x,e.z,gx/gd*step,gz/gd*step);e.x=nx;e.z=nz;}}
      const _dwait=!_dgs&&(!e.ranged||_rk)&&!e.isBoss&&!_slam&&!(e.telegraphT>0)&&!foeTurnOpen(e,ENEMIES); /* S2843 — no turn free: it holds the ring, 3.5–5 m round you (foeRingStep, 74-strikes.js) */
      const _dring=_dwait&&dist<=FOE_TURNS.ring[1]+.3; /* farther off it comes along its path as any, and stops at the ring's 3.5 m */
      if(_dring){const st=foeRingStep(e,T,dt,dungeonChaseSpeed(e),ENEMIES);const[nx,nz]=dSlide(e.x,e.z,st[0],st[1]);e.x=nx;e.z=nz;e._close=true;}
      e._close=false;
      const wantsToChase=!_slam&&!_dring&&!_dgs&&(!e.ranged||_rk||_rpath||(!e.alert&&dist>4.5)); /* S2867 — an alert ranged foe moves by archerStep, or by the path while it has no line */
      // S622 — the path is cells: in your cell it is empty, and a foe that stopped there 0.9–1.4 off never swung. It now comes
      // straight at you in your cell, and plans again a quarter-second after you step into another cell, not up to 1.2 s later.
      if(wantsToChase){const _cs=dungeonChaseSpeed(e),_sr=Math.max(.6,bodyR(e,.5)+.25,foeHoldDist(e,true,.6),_dwait?FOE_TURNS.ring[0]:0); /* S2659 — it holds where its tell starts (foeHoldDist, 74-strikes.js) */ /* S635 — near your walk (#190 A); it stops at its disc and yours, which at the old pace it never reached along its path */const _tk=dCellOf(T.x)+','+dCellOf(T.z);if(e.pathT<=0||(e._pathTo!==_tk&&e.pathT<.95)){e.path=bfs(e.x,e.z,T.x,T.z);e.pathT=1.2;e._pathTo=_tk;}if(e.path&&e.path.length){const tc=dAt(e.path[0][0]),tr=dAt(e.path[0][1]),dx=tc-e.x,dz2=tr-e.z, /* S1283 — the path is cells, the foe metres */d=Math.hypot(dx,dz2);if(d<.1)e.path.shift();else{const step=_cs*dt;const[nx,nz]=dSlide(e.x,e.z,dx/d*step,dz2/d*step);if(Math.hypot(nx-T.x,nz-T.z)>=_sr||Math.hypot(nx-T.x,nz-T.z)>dist){e.x=nx;e.z=nz;}}}
        else if(dist>_sr&&dCellOf(e.x)===dCellOf(T.x)&&dCellOf(e.z)===dCellOf(T.z)){const step=Math.min(_cs*dt,dist-_sr);const[nx,nz]=dSlide(e.x,e.z,(T.x-e.x)/dist*step,(T.z-e.z)/dist*step);e.x=nx;e.z=nz;e._close=true;}}
      // Attack lunge animation
      let lungeFwd=0;
      if(e.atkAnim>0){e.atkAnim=Math.max(0,e.atkAnim-dt);const p=e.atkAnim/.35;lungeFwd=Math.sin(p*Math.PI)*.28;}
      const hoverY=e.isWraith?Math.sin(swT*1.4+e.ph)*.12:0;
      const _wb=(e._wind||0)*.2,_wd=Math.hypot(T.x-e.x,T.z-e.z)||1,_wx=(T.x-e.x)/_wd,_wz=(T.z-e.z)/_wd;
      e.mesh.position.set(e.x+e.atkDir.x*lungeFwd-_wx*_wb,e.baseY+hoverY,e.z+e.atkDir.z*lungeFwd-_wz*_wb);
      foeFace(e,T,e.mesh.position.y);e.el.position.set(e.x,.8,e.z);try{attackPose(e,true);}catch(err){} /* S2935 — a dragon by its own facing */
      // v63 — Live-update combatYaw only when NOT mid-attack (see zone tick).
      if(e.telegraphT <= 0 && e.atkCd <= 0 && !e.dragon){ /* S2935 — a dragon's turns at its own rate (dragonTurn) */
        e.combatYaw = Math.atan2(T.x - e.x, T.z - e.z);
      }
      // Limb walk animation — only for humanoid/brute when alert and moving
      if(e.limbs&&!e.isWraith){
        const moving=(e.path&&e.path.length>0)||e._close||_rmv; /* S2867 — or stepping by archerStep */
        e.walkT+=(moving?dt*e.spd*8:dt*.5); // idle sway when still
        const swing=moving?Math.sin(e.walkT)*.55:Math.sin(e.walkT)*.04;
        const armSwing=moving?Math.sin(e.walkT)*.45:Math.sin(e.walkT)*.03;
        if(e.limbs.legL)e.limbs.legL.rotation.x= swing;
        if(e.limbs.legR)e.limbs.legR.rotation.x=-swing;
        if(e.limbs.armL)e.limbs.armL.rotation.x=-armSwing;
        if(e.limbs.armR)e.limbs.armR.rotation.x= armSwing;
      }
      // Melee life-drain — Phantom and Wraith heal themselves when player is too close.
      // Deterrent to free meleeing them, especially at low levels where HP is scarce.
      // Tick every 1.0s while player within 1.6u; drains a portion of the enemy's normal damage and heals for 50% of that.
      // Gated specifically to Phantom/Wraith baseType — Fire Elemental is also ranged but doesn't drain.
      const isDrainer = e.baseType==='Phantom' || e.baseType==='Wraith';
      if(isDrainer && e.alert && dist < 1.6 && !e.disguised && !e.dormant){
        e.drainCd = (e.drainCd || 0) - dt;
        if(e.drainCd <= 0){
          e.drainCd = 1.0;
          const isWraithType = e.baseType==='Wraith';
          const baseDrain = isWraithType ? 6 : 4;
          const rawDrain = Math.max(1, Math.round((baseDrain + foeTierLevel(e) * 0.5) * (e.dmgMult || 1.0))); // S1036 — the tier's level, not yours (#373 A)
          const def2 = _armour();
          const finalDrain = _warded(Math.max(1, rawDrain - Math.floor(def2 * 0.3)));
          PHP = Math.max(0, PHP - finalDrain);
          hurtT = 0.25;
          // Heal for 50% of damage dealt (rounded up so it's never zero)
          const healAmt = Math.max(1, Math.ceil(finalDrain * 0.5));
          e.hp = Math.min(e.maxHp, e.hp + healAmt);
          e.hpFg.scale.x = e.hp/e.maxHp;
          e.hpFg.position.x = (e.hp/e.maxHp - 1)*.275;
          spawnDrainFX(dScene, T.x, T.z, e.x, e.z);
          sndDrain();
          showMsg(`${e.name} drains ${finalDrain} HP (heals ${healAmt})`, '#aa44cc');
          lvAct.damageTaken += finalDrain;armourUse();
          lastHitT = performance.now()/1000;
          if(PHP <= 0 && !dead) playerDead();
        }
      }
      // Ranged attack — Phantoms and Wraiths fire magic orbs
      if(_arc==='loose'){ /* S2867 — the draw ended on a clear line with a turn to shoot (archerStep); was a 2.5–3.5 s timer at 2.5–12 m */
        {e._shotT=2.5+foeRand(e)*1.0;
          // Fire orb toward player
          const dx2=T.x-e.x,dz3=T.z-e.z,dd=Math.hypot(dx2,dz3)||1;
          const orbType=e.baseType==='Wraith'?'enemy_wraith':'enemy_phantom';
          const orbGlow=e.baseType==='Wraith'?0xdd0088:0x6666ff;
          const tmpl=SPELL_ORB_TEMPLATES[orbType];
          const orb=tmpl?tmpl.clone():new THREE.Group();
          orb.add(new THREE.PointLight(orbGlow,1.8,5));
          // v61d5 — Floor-aware spawn Y. Pre-v61d5 the orb spawned at y=0.8
          // unconditionally — correct for floor 1 (ground Y = 0) but well
          // below floor-2 ground (ground Y = FLOOR2_Y), so floor-2 orbs
          // spawned beneath the floor mesh and rendered invisibly. Same
          // pattern that v61c8 fixed for the boss-corpse loot indicator.
          // The +0.8 offset puts the orb at chest-height for both floors.
          const orbGroundY = e.floor===2 ? FLOOR2_Y : 0;
          orb.position.set(e.x, orbGroundY+0.8, e.z);
          orb.userData={vx:(dx2/dd)*5,vy:0,vz:(dz3/dd)*5,life:Math.max(4,dd/5+.4), /* S2867 — it reaches you from the 20 m it shoots from */isEnemyOrb:true,fire:fireFoe(e),dmg:8+Math.floor(foeRand(e)*7)+Math.floor(foeTierLevel(e)*1.5)}; /* S1979 — a Fire Elemental's orb burns (Tine's gift, Resist Heat) */ /* S1036 — the orb grows with the foe's tier's level, not yours (#373 A) */
          dScene.add(orb);BALLS.push(orb);sndEnemyOrb();foeLoosed(e);
        }
      }
      // Pre-attack telegraph — winds up for telegraphDuration(e), pulses emissive red,
      // then calls executeDungeonStrike. If in range and off cooldown, a fresh telegraph starts.
      if(e.telegraphT>0){
        e.telegraphT -= dt;
        const p = 1 - Math.max(0, e.telegraphT) / (e.telegraphMax||0.35);
        telegraphPulse(e, p);
        if(e.telegraphT<=0){
          e.telegraphT = 0;
          telegraphReset(e);
          if(foeReach(e,true).lunge&&e._string!==2)foeLunge(e,dBlk); /* S1041 — the wolf leaps at the bite; S1162 — not at the snap */
          executeDungeonStrike(e, now);
          foeTurnStruck(e); /* S2843 — its turn ends 0.6 s after the recovery */
        }
      } else if(!_slam&&!_dwait&&!(e._slamT>0)&&dist<foeReach(e,true).engage&&e.atkCd<=0&&(!e.ranged||_rk)&&(!_dgs||(dist<=FOE_ROLES.close&&foeTurnOpen(e,ENEMIES)))&&(!e.dragon||dragonFacesFor(e,T))){ /* S2851 — a defender only within 2 m */ /* S2935 — a dragon bites only what is in front of it */ /* S1041 — F2b: hull to hull for the sheet's families, 0.9 for the rest */
        e.telegraphMax = foeWindUp(e); // S1136 — one in four heavy, for the families with a heavy row
        e.telegraphT = e.telegraphMax;
        foeTurnTake(e); /* S2843 — the tell starts its turn */
        // v63 — Stamp combatYaw at windup start (see zone tick for rationale).
        if(!e.dragon)e.combatYaw = Math.atan2(T.x - e.x, T.z - e.z); /* S2935 — a dragon bites along its own facing */
        foeTellCue(e); /* S2851 */
      }});
    CHESTS.forEach(ch=>{if(ch.floor===currentFloor&&lookingAt(ch)&&(!ch.opened||ch.items.length>0)){ch._near=true;}else{ch._near=false;}}); // v80 — look-at
    // Sigil glow — brightens with proximity + slow breathing pulse
    // Also compute the closest sigil proximity in [0..1] for the ambient hum gain.
    let maxSigilProx=0;
    SIGILS.forEach(s=>{
      const ud=s.mesh.userData;
      if(!ud._glow)return;
      const d=Math.hypot(px-s.x,pz-s.z);
      const prox=Math.max(0, 1 - d/6);
      if(prox>maxSigilProx)maxSigilProx=prox;
      const breathe=0.82 + 0.18*Math.sin(performance.now()*0.0028 + s.x);
      // Main glow (range 5) + inner glow (range 1.8) both scale
      ud._glow.intensity = (ud._baseIntensity + prox*2.4) * breathe;
      if(ud._glow2)ud._glow2.intensity = (0.8 + prox*1.8) * breathe;
      // Backing plane pulses opacity — makes the carving look "lit from within"
      if(ud._backGlow)ud._backGlow.material.opacity = (0.22 + prox*0.35) * breathe;
    });
    // Drive the ambient hum based on closest-sigil proximity
    if(typeof updateSigilHum==='function')updateSigilHum(maxSigilProx);
    if(typeof knotTick==='function')knotTick(); /* S1346 — a great gate's ring, seen the first time */
    if(typeof shuttleTick==='function')shuttleTick(); /* S797 — the Shuttle's room, seen the first time */
    if(typeof cloakDenTick==='function')cloakDenTick(); /* S992 — the cloak's den, seen the first time */
    const nearSigilPrompt=SIGILS.find(s=>s.floor===currentFloor&&Math.hypot(px-s.x,pz-s.z)<TOUCH); /* S1670 — the prompt asks what E asks: TOUCH */
    // interact prompt
    const nearCorpsePrompt=CORPSES.find(c=>!c.looted&&c.items&&c.items.length>0&&lookingAt(c)); // v80 — look-at
    const nearChest=CHESTS.find(ch=>ch._near&&ch.floor===currentFloor);
    // v61d5 — Disguised mimic shows the same prompt as a real chest. The
    // bait IS the prompt — players who learn to recognize chests as safe
    // affordances now have to live with the fact that some of them aren't.
    // Detected separately from nearChest so the prompt fallthrough can
    // give it a unique label only if we ever want one (currently doesn't —
    // a tell would defeat the bait). TOUCH, as interact() asks (S1670).
    const nearMimic=ENEMIES.find(en=>!en.dead&&en.disguised&&en.floor===currentFloor&&Math.hypot(px-en.x,pz-en.z)<TOUCH);
    const nearBarrelPrompt=BARRELS.find(b=>b.floor===currentFloor&&lookingAt(b,2.6)&&(!b.opened||b.items.length>0)); // v80 — look-at
    const nearCot=fortCotNear(); // S624 — the cot's prompt, when it is nearer than the way out
    const nearEntrance=!nearCot&&currentFloor===1&&Math.hypot(px-dAt(dEntranceX),pz-dAt(dEntranceZ))<TOUCH;
    const nearStair=dStairC!==null&&!DUNGEON_STAIRWELL&&Math.hypot(px-dAt(dStairC),pz-dAt(dStairR))<TOUCH;
    const nearDoorObj2=DOORS.find(d=>d.floor===currentFloor&&Math.hypot(px-d.x,pz-d.z)<TOUCH);
    const iprEl=document.getElementById('ipr');
    /* S1671 — the prompt names what E does: interact()'s order, the knot first and the way out after a chest, a cot, the forge and a barrel */
    if(typeof slideStoneNear==='function'&&slideStoneNear()){iprEl.textContent="Press 'E' on the pale stone";iprEl.style.opacity='1';iprEl.style.display='block';} /* S2409 — a sliding wall */
    else if(typeof stairSlabNear==='function'&&hasPick()&&stairSlabNear()){iprEl.textContent=STAIR_PRY&&STAIR_PRY.rec===stairSlabNear()?"Working the slab · E to stop":"Press 'E' to prise up the slab with the pick";iprEl.style.opacity='1';iprEl.style.display='block';} /* S2416 — a hollow slab */
    else if(typeof sluiceWheelNear==='function'&&sluiceWheelNear()){iprEl.textContent=SLUICE_TURN&&SLUICE_TURN.rec===sluiceWheelNear()?'Turning the wheel':"Hold 'E' to turn the wheel";iprEl.style.opacity='1';iprEl.style.display='block';} /* S2417 — a sluice */
    else if(typeof liftLeverNear==='function'&&liftLeverNear()){iprEl.textContent=LIFT_HOLD&&LIFT_HOLD.rec===liftLeverNear()?'Winding the lever':"Hold 'E' to wind the lever";iprEl.style.opacity='1';iprEl.style.display='block';} /* S2418 — a lift */
    else if(typeof scriptLintelNear==='function'&&scriptLintelNear()){iprEl.textContent=scriptPrompt(scriptLintelNear());iprEl.style.opacity='1';iprEl.style.display='block';} /* S2423 — the plates' script */
    else if(typeof mouthNear==='function'&&mouthNear()){iprEl.textContent=mouthPrompt();iprEl.style.opacity='1';iprEl.style.display='block';} /* S3019 */
    else if(typeof knotNear==='function'&&knotNear()){iprEl.textContent=knotPrompt();iprEl.style.opacity='1';iprEl.style.display='block';} /* S1346 */
    else if(typeof gateCacheNear==='function'&&gateCacheNear()){iprEl.textContent="Press 'E' to take what the niche holds";iprEl.style.opacity='1';iprEl.style.display='block';} /* S2469 */
    else if(typeof gateAltarNear==='function'&&(gateAltarNear()||gateVeinNear())){iprEl.textContent=gateAltarNear()?"Press 'E' to take the arc":gateVeinWord(gateVeinNear());iprEl.style.opacity='1';iprEl.style.display='block';} /* S2371 */
    else if(typeof shuttleNear==='function'&&shuttleNear()){iprEl.textContent="Press 'E' to take up the shuttle";iprEl.style.opacity='1';iprEl.style.display='block';} /* S797 */
    else if(typeof varekListNear==='function'&&varekListNear()){iprEl.textContent="Press 'E' to take the worn paper";iprEl.style.opacity='1';iprEl.style.display='block';} /* S2174 */
    else if(typeof cloakDenNear==='function'&&cloakDenNear()){iprEl.textContent="Press 'E' to take the grey cloak from under it";iprEl.style.opacity='1';iprEl.style.display='block';} /* S992 */
    else if(typeof caverglowNear==='function'&&caverglowNear()){iprEl.textContent="Press 'E' to pick the Caverglow";iprEl.style.opacity='1';iprEl.style.display='block';} /* S1896 */
    else if(nearSigilPrompt){
      const sp2=spellOrWord(nearSigilPrompt.spellId); /* S1586 */
      iprEl.textContent=`Press 'E' — Touch the sigil of ${sp2?sp2.nameIr:'?'}`;
      iprEl.style.opacity='1';iprEl.style.display='block';
    }
    else if(nearCorpsePrompt){iprEl.textContent=`Press 'E' to loot ${nearCorpsePrompt.name}`;iprEl.style.opacity='1';iprEl.style.display='block';}
    else if(nearMimic){ // S150 — a mimic wears the same lock a chest there would
      iprEl.textContent=chestLockedAt(nearMimic.x,nearMimic.z,nearMimic.floor)?"Press 'E' to pick the chest's lock":"Press 'E' to open chest";iprEl.style.opacity='1';iprEl.style.display='block';}
    else if(nearChest){iprEl.textContent=nearChest.say?nearChest.say:nearChest.coffer!=null?(gateCofferShut(nearChest)?"Press 'E' — a coffer sealed with script":nearChest.opened?"Press 'E' — the coffer":"Press 'E' to open the coffer"):nearChest.locked?(nearChest.treasure?"Press 'E' to pick the treasure chest's lock":"Press 'E' to pick the chest's lock"):nearChest.treasure?(nearChest.opened?"Press 'E' — treasure chest":"Press 'E' to open treasure"):(nearChest.opened?"Press 'E' — chest":"Press 'E' to open chest");iprEl.style.opacity='1';iprEl.style.display='block';}
    else if(nearCot){iprEl.textContent="Press 'E' to rest";iprEl.style.opacity='1';iprEl.style.display='block';}
    else if(typeof dunForgeNear==='function'&&dunForgeNear()){iprEl.textContent="Press 'E' to work the forge";iprEl.style.opacity='1';iprEl.style.display='block';} /* S1514 */
    else if(nearBarrelPrompt){iprEl.textContent="Press 'E' to open "+(nearBarrelPrompt.displayName||'Barrel').toLowerCase();iprEl.style.opacity='1';iprEl.style.display='block';}
    else if(nearEntrance){iprEl.textContent="Press 'E' to leave dungeon";iprEl.style.opacity='1';iprEl.style.display='block';}
    else if(nearStair){
      const stairLabel=DUNGEON_STAIRWELL?'':currentFloor===1&&dMap2?"Press 'E' to descend to Floor 2":"Press 'E' to ascend to Floor 1"; // v80 S8 — physical stairs need no prompt
      if(stairLabel){iprEl.textContent=stairLabel;iprEl.style.opacity='1';iprEl.style.display='block';}
    }
    else if(nearDoorObj2){
      // v61g6: distinct prompt by lock state and open state.
      let promptText;
      if(nearDoorObj2.locked){
        if(nearDoorObj2.open){promptText=null;} // open locked door — no prompt needed
        else {
          const hk=BAG.some(b=>b.name===nearDoorObj2.keyName);
          promptText=hk?"Press 'E' to unlock door":"Locked — find the "+nearDoorObj2.keyName;
        }
      } else {
        promptText=nearDoorObj2.open?"Press 'E' to close door":"Press 'E' to open door";
      }
      if(promptText){iprEl.textContent=promptText;iprEl.style.opacity='1';iprEl.style.display='block';}
      else{iprEl.style.opacity='0';setTimeout(()=>{if(iprEl.style.opacity==='0')iprEl.style.display='none';},260);}
    }
    else if(typeof waterPrompt==='function'&&waterPrompt()){iprEl.textContent=waterPrompt();iprEl.style.opacity='1';iprEl.style.display='block';} /* S2022 — water B: a gate's pool or flooded hall */
    else{iprEl.style.opacity='0';setTimeout(()=>{if(iprEl.style.opacity==='0')iprEl.style.display='none';},260);}
    TORCHES.forEach(({l,fl,ph})=>{
      const flicker=Math.sin(now*.003+ph)*.5+Math.sin(now*.007+ph)*.2+Math.sin(now*.019+ph)*.1;
      l.intensity=1.6+flicker*.55;
      if(fl&&fl.isMesh){
        // Ember color flickers orange→yellow
        fl.material.color.setHex(Math.random()>.55?0xff8822:0xffaa33);
      }
    });
    // Corpse loot glow pulse + despawn after 60s. Glow auto-dims when items are all taken.
    CORPSES.forEach(c=>{
      c.age+=dt;
      if(!c.looted){
        if(c.items && c.items.length>0){
          c.gl.intensity=0.8+Math.sin(now*.004+c.x)*.4;
          const cFloorY=c.floorY||0;
          c.spark.position.y=cFloorY+0.5+Math.sin(now*.003+c.z)*.06;
          c.spark.visible=true;
        } else {
          // Fully emptied — hide effects
          c.gl.intensity=0;
          c.spark.visible=false;
        }
        if(c.age>60){c.looted=true;c.gl.intensity=0;c.spark.visible=false;}
      }
    });
    /* S2659 — the flashed dungeon lines ('A distant growl echoes.' and three more, one every 40 s or so) are gone: Michael's playtest, 25 Nov 2026 */
  }
    // Block vignette flash
    if(blockFlashT>0){
      blockFlashT=Math.max(0,blockFlashT-dt);
      const a=(blockFlashT/.55*.6).toFixed(2);
      document.getElementById('df').style.boxShadow=`inset 0 0 60px ${blockFlashCol}${blockFlashCol==='#ffd700'?Math.round(a*255).toString(16).padStart(2,'0'):'88'}`;
    }
    // Shield viewmodel animation — raise when blocking, rest at lower-left otherwise
    if(vmShield){
      const sh=EQ.offhand;const hasShield=sh&&sh.shieldType==='shield';
      const targetX=blocking&&hasShield?-.18:-.28;
      const targetY=blocking&&hasShield?-.18:-.32;
      const targetRY=blocking&&hasShield?-.2:-.5;
      vmShield.position.x+=(targetX-vmShield.position.x)*Math.min(1,dt*14);
      vmShield.position.y+=(targetY-vmShield.position.y)*Math.min(1,dt*14);
      vmShield.rotation.y+=(targetRY-vmShield.rotation.y)*Math.min(1,dt*14);
      // v61gj-a4 — Ease position.z and rotation.z back to BASE POSE (not zero).
      // The pre-a4 fix lerped these to zero, which was wrong: the shield's
      // canonical pose has position.z=-0.55 (held forward) and rotation.z=0.08
      // (slight roll), set in buildShieldViewmodel. Lerping to zero would have
      // slowly walked the shield into a flat-against-the-camera pose over time.
      // Now both axes return to their base-pose values. Rate bumped from dt*14
      // to dt*30 so recovery from any accumulated drift (e.g. a save from the
      // a2 build with the original accumulation bug) snaps back in ~100ms
      // rather than dragging for several seconds. The recoil fade itself is
      // independent of this lerp rate (uses its own shieldImpactT timer), so
      // the kick still feels punchy — only the return-to-rest gets snappier.
      const _shBaseZ = -0.55;
      const _shBaseRotZ = 0.08;
      vmShield.position.z+=(_shBaseZ-vmShield.position.z)*Math.min(1,dt*30);
      vmShield.rotation.z+=(_shBaseRotZ-vmShield.rotation.z)*Math.min(1,dt*30);
      if(!blocking){
        const idleBob  = Math.sin(swT*1.8+Math.PI)*.004;                          // counter-phase to sword
        const walkBob  = moving ? Math.sin(swT*(sprinting?9:6)+Math.PI)*(sprinting?.022:.014) : 0;
        vmShield.position.y += idleBob + walkBob;
      } else if(hasShield){
        vmShield.position.y += Math.sin(swT*1.8)*.003;                            // gentle hold-breath when blocking
      }
      // v61gj-a2 — Shield impact recoil. shieldImpact() sets these on parry/block;
      // decay each frame and add to the position/rotation that the easing above
      // resolved to. Linear-out feel (fade = remaining/max), which gives a sharp
      // initial kick that softens as it settles — more visceral than ease-out.
      if(shieldImpactT > 0){
        shieldImpactT = Math.max(0, shieldImpactT - dt);
        const fade = shieldImpactMax > 0 ? (shieldImpactT / shieldImpactMax) : 0;
        vmShield.position.x += shieldImpactX * fade;
        vmShield.position.z += shieldImpactZ * fade;
        vmShield.rotation.z += shieldImpactRot * fade;
      }
    }
    // v61gj-a2 — Sword impact recoil (bare-hand block fallback). Same shape as
    // shield decay above. Sword always recoils backward regardless of parry vs
    // block — bare-hand "parry" mechanically rewards timing (zero damage, stagger)
    // but the visual just sells "this hit landed on your sword arm."
    if(vmSword && swordImpactT > 0){
      swordImpactT = Math.max(0, swordImpactT - dt);
      const fade = swordImpactMax > 0 ? (swordImpactT / swordImpactMax) : 0;
      vmSword.position.x += swordImpactX * fade;
      vmSword.position.z += swordImpactZ * fade;
      vmSword.rotation.z += swordImpactRot * fade;
    }
    // Bare-hand block ghost (no shield) — slight dark vignette while blocking
    if(blocking&&!(EQ.offhand&&EQ.offhand.shieldType==='shield')&&blockFlashT<=0){
      document.getElementById('df').style.boxShadow='inset 0 0 30px rgba(80,100,180,.25)';
    }
  
  tickFootsteps(dt,moving,sprinting);
  tickMusic(dt);
  // ── Held torch light: follow player through all scenes ───────
  if(window._playerTorchLight){
    const tl=window._playerTorchLight;
    const activeScene=isOverworldZone()?scene:dScene;
    if(tl.parent!==activeScene){
      if(tl.parent)tl.parent.remove(tl);
      activeScene.add(tl);
    }
    tl.position.set(px,camY+0.15,pz);
    // Gentle flicker
    const _wt=activeZoneId==='world';tl.distance=_wt?16:11;tl.intensity=(_wt?4.6:2.6)+Math.sin(now*.004)*0.35+Math.sin(now*.013)*0.15; // v80 S133 — the open country is bigger and darker than a corridor
  }
  updateHUD();drawMM();tickQuestWaypoints();drawCompass();drawSundial();
}
if(REN)requestAnimationFrame(loop);

// ── Title screen: show Continue/Load once the save store has read its index (and moved any old localStorage slots in) ──
ssMigrate().then(()=>{document.getElementById('lgb').style.display='block';if(hasAnySave())document.getElementById('cb').style.display='block';}); // S251 — Load Game always: with no saves it holds the Import button, the way into a new browser
