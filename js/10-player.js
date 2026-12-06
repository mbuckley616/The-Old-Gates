// v61aj: DEBUG HELPER — window._debugResetBurn(). Defined at the TOP of the
// script so it attaches to window even if a later init error halts execution.
// Resets all state required to re-trigger the burn sequence on next Ashenmoor
// entry. Function body references globals (worldState, QS, owBurnedScene,
// _burnedSmokeMeshes/_Materials, ZONE_CORPSES, _syncAshenmoorZoneEntry) which
// are declared later in the script — but those references are resolved at
// CALL time, not at definition time, so this ordering is safe.
window._debugResetBurn = function(){
  try{
    worldState.ashenmoorBurned  = false;
    worldState.ashenmoorPending = true;
    worldState.bramBodyRead     = false;
    if(QS.q7_the_rubbing){
      // v61ak: reset state to 'active' (not 'locked'). Q7 is now given by
      // Aldwyn at Q6 completion, so by the time the player walks into
      // Ashenmoor in-fiction, Q7 is already active. For the burn trigger's
      // enter_zone event to have an objective to tick, Q7 must be active.
      // Setting 'active' simulates "as if Q6 just completed and the player
      // is about to walk home."
      QS.q7_the_rubbing.state = 'active';
      if(Array.isArray(QS.q7_the_rubbing.objectives)){
        QS.q7_the_rubbing.objectives.forEach(o=>{ if(o) o.current=0; });
      }
    }
    owBurnedScene = null;
    if(typeof _burnedSmokeMeshes    !== 'undefined') _burnedSmokeMeshes.length    = 0;
    if(typeof _burnedSmokeMaterials !== 'undefined') _burnedSmokeMaterials.length = 0;
    if(typeof ZONE_CORPSES !== 'undefined'){
      for(let i=ZONE_CORPSES.length-1;i>=0;i--){
        if(ZONE_CORPSES[i].bramBody) ZONE_CORPSES.splice(i,1);
      }
    }
    if(typeof _syncAshenmoorZoneEntry === 'function') _syncAshenmoorZoneEntry();
    console.log('%cBurn state reset. Walk into Ashenmoor to trigger.', 'color:#ffd700;font-weight:600');
    console.log('Current state: ashenmoorBurned=false, ashenmoorPending=true, q7=active');
    return 'OK';
  }catch(e){
    console.error('_debugResetBurn failed:',e);
    return 'ERROR: '+e.message;
  }
};
// Confirm attachment — should log once on page load if script executes this far.
console.log('%c_debugResetBurn() is ready. Type it in the console to reset the burn state.', 'color:#88ccff');

const G=document.getElementById('g'),CV=document.getElementById('c');
// S722 — a panel that closes hands the keys back to the view. A button clicked inside it held the focus, and when the panel
// hid, the focus fell to the page, where the game reads no keys: W did nothing until you clicked the view. A text field you
// are still typing in keeps it (a popup can close on its own while you write in the Journal).
function refocusView(){const a=document.activeElement;if(a&&a!==G&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.offsetParent!==null)return;if(G)G.focus();}
let REN;
try {
  REN=new THREE.WebGLRenderer({canvas:CV,antialias:true,powerPreference:'high-performance'});
} catch(e) {
  document.getElementById('ov').innerHTML='<h2 style="color:#ff8844">⚠ WebGL Required</h2><p style="color:#c8b880;margin-top:12px;font-size:13px;text-align:center;max-width:300px">This game requires WebGL which is not available here.<br><br>Save the HTML file and open it in <b style="color:#c8e88a">Chrome</b> or <b style="color:#c8e88a">Firefox</b> on your desktop.</p>';
  document.getElementById('sb').style.display='none';
  console.error('WebGL init failed:',e);
  // Don't re-throw — let the overlay message show cleanly
}
REN.setPixelRatio(Math.min(devicePixelRatio,1.5));
// v80 — shadow maps for the streamed world's sun. Other scenes have no
// shadow-casting lights, so this costs nothing outside the world.
REN.shadowMap.enabled=true;REN.shadowMap.type=THREE.PCFSoftShadowMap;
// v80 — far plane raised from 200 so the far-terrain mesh and sky dome are visible.
const CAM=new THREE.PerspectiveCamera(75,1,0.05,3400);
CAM.rotation.order='YXZ';
// Viewmodel — separate scene rendered on top, no depth conflict with world
const VM_SCENE=new THREE.Scene();
const VM_CAM=new THREE.PerspectiveCamera(55,1,0.01,10);
VM_SCENE.add(new THREE.AmbientLight(0xffffff,.8));
const VM_SUN=new THREE.DirectionalLight(0xffd080,1.2);VM_SUN.position.set(1,2,1);VM_SCENE.add(VM_SUN);
function resize(){const w=G.clientWidth,h=G.clientHeight;REN.setSize(w,h,false);CAM.aspect=w/h;CAM.updateProjectionMatrix();VM_CAM.aspect=w/h;VM_CAM.updateProjectionMatrix();}
window.addEventListener('resize',resize);resize();

let started=false,dead=false,won=false,invOpen=false,shopOpen=false,lootOpen=false,stashOpen=false;
// v61b0: pauses the main game tick during the character-creator intro
// fade. Player was getting attacked / killed by skeletons during the
// ~12s intro because enemies kept ticking AI and dealing damage while
// the overlay was up. Set true in ccBegin before the fade starts,
// cleared in the showIntroFade() resolve callback.
let _introFadeActive=false;
let _locTimer=null;
function showZoneName(text){
  const el=document.getElementById('loc');
  if(!el)return;
  clearTimeout(_locTimer);
  el.textContent=text;
  el.style.display='block';
  el.style.opacity='1';
  _locTimer=setTimeout(()=>{
    el.style.opacity='0';
    setTimeout(()=>{el.style.display='none';el.style.opacity='1';},650);
  },2200);
}
let lid='overworld',scene=null;
let px=15,pz=20,yaw=0,pitch=0;
// S468 — co-op rule (CLAUDE.md): a foe picks its target through targetOf(e), never by reading px/pz. Solo it is you.
// PLAYER_TARGET reads the live position through getters, so a call allocates nothing; a co-op build returns the nearest
// of the party here, and every foe tick follows.
const PLAYER_TARGET={get x(){return px;},get z(){return pz;},get y(){return jumpY;},get yaw(){return yaw;},player:true}; /* S2851 — yaw: the way it faces is (-sin yaw, -cos yaw), so its back is the bearing yaw (the flankers, foeRingStep) */
function targetOf(e){return PLAYER_TARGET;}
let velY=0,onGround=true,jumpY=0,landShake=0; // jump physics
let fwdX=0,fwdZ=-1,rgtX=1,rgtZ=0;
let PHP=100,maxHP=100,mana=100,maxMana=100,stamina=100,maxStamina=100,staminaCD=0;
let atkCd=0,spCd=0,hurtT=0;
let xp=0,level=1,xpNext=200,kills=0,gold=0;
let swingT=0; // viewmodel swing animation timer
// v65.6 — Swing direction is now randomized per swing across three variants
// (UR→LL, UL→LR, overhead chop), latched onto vmSword.userData.swingVariant
// at swing-start. The old _lastSwingDir alternation flag is RETIRED — kept
// as a dead variable to preserve the declaration block, but no longer read
// or written. Safe to delete in a future cleanup pass.
let _lastSwingDir = -1;
const seenEnemyTypes=new Set(); // for first-kill log entries

// ── BLOCKING STATE ───────────────────────────────────────────
let blocking=false;      // is right-click held
// Session 2659 (Michael's playtest, 25 Nov 2026: "almost always completely out of stamina at the beginning of the game"; "if the
// player is motionless, their stamina recovery should be much faster"): stamina comes back at 6 a second at level 1 (was 3), plus
// 0.4 a level and 0.3 a Resolve point as before; ×2 once you have stood still for 0.75 s; ×0.25 while your guard is up, which
// replaces the old drain for holding block. The main loop (90-main.js) applies it and counts _stillS; the hub's row shows the base.
const ST_REGEN={base:6,still:2,stillS:.75,guard:.25};
let _stillS=0;
function stRegenBase(){return ST_REGEN.base+(level-1)*0.4+(ATTRS.resolve||0)*0.3;}
function stRegenPose(){return blocking?ST_REGEN.guard:(_stillS>=ST_REGEN.stillS?ST_REGEN.still:1);}
let blockT=0;            // how long we've been blocking this press
let lastHitT=-99;        // game time when last hit landed (for late-block window)
// ── POWER ATTACK STATE (v62) ─────────────────────────────────
// Tracks whether LMB is held and how long it's been held. Set on mousedown,
// ticked in the render loop, consumed on mouseup. powerArmed is the latched
// "we crossed the threshold" flag — set once charging hits POWER_CHARGE_THRESHOLD,
// cleared on release. We track armed-state separately from charge-time so that
// (a) the "charge complete" SFX/feedback fires exactly once per charge, and
// (b) any mid-charge cancel (RMB block, hit-stun) can clear armed without recomputing.
let powerCharging=false; // LMB currently held
let powerCharge=0;       // seconds LMB has been held this press
let powerArmed=false;    // crossed POWER_CHARGE_THRESHOLD this press
// v62.5 — Screen-edge gold tint while a power attack is armed. While
// powerArmed is held, the render block writes the tint directly each frame.
// When the player releases (powerArmed flips back to false), this timer
// catches the fade-out so the gold doesn't snap off abruptly. The block-
// flash system (`blockFlashT`) is intentionally separate — block flashes
// are short-lived single events, this is a held-state indicator.
let powerFlashFadeT=0;   // fade-out timer after release, decays toward 0
// v62.7 — Forward lunge on power-attack release. A 0.4s window where the
// player's forward movement speed is multiplied to close distance during
// the swing. Fires only on a power-attack release where W (or ArrowUp) was
// held at release time, per design: tap = positionless, power = committed
// lunge. Lunge cancels on hit (hurtT > 0) — taking damage interrupts the
// commitment, matching the rest of the combat-redesign's "commitment carries
// risk" theme. Lunge also auto-cancels if W is released mid-lunge: the speed
// multiplier is applied to the existing W-driven movement vector, so letting
// go of W leaves nothing for the multiplier to act on. Player gets free
// bailout for "I changed my mind."
let lungeT=0;            // remaining lunge duration in seconds (0 = inactive)
const LUNGE_DURATION = 0.4;   // seconds of boosted forward speed
// v62.9 — Reduced from 2.4 → 1.8 after playtest found the player was
// overshooting enemies. Total lunge distance is now ~25% shorter while the
// "rush forward" feel is preserved. Tuned in tandem with the absence of mob
// collision (v63 ship) — without enemy bodies stopping the lunge, every bit
// of overshoot becomes a clean pass-through and miss. Once mob collision
// ships, this can probably bump back up since the wall-stop will handle the
// "I went too far" case naturally.
const LUNGE_SPEED_MULT = 1.8; // forward-speed multiplier during lunge (≈ 1.5× sprint)
const LUNGE_FOV = 92;         // FOV target during lunge (vs sprint's 85, idle 75)
// v62.8 — Deferred power-attack swing. Set in the mouseup handler on a
// power-attack release; ticked down each frame in the render loop. When it
// crosses zero, the actual swing-tween + hit-check fires via attack(true,true).
// During the windup, the sword stays in its cocked pose (the chargeT gate in
// the viewmodel block reads (powerArmed || powerSwingDelayT > 0)) so the
// player visually sees "rushing in with blade ready" rather than "blade
// flailing during the rush". Cancelled by death or block — NOT by hit
// (taking damage during the lunge doesn't cancel the swing per design;
// the blade is committed). Routing info cached at release time so the
// deferred fire knows whether to call attack() or attackZoneEnemies().
let powerSwingDelayT = 0;          // time remaining until deferred swing fires
let powerSwingDelayPower = false;  // whether the deferred swing is a power attack (always true in v62.8 since only power attacks are deferred)
// ── BOW DRAW STATE (v64) ─────────────────────────────────────
// LMB-hold routing diverges by weapon class. With a bow equipped, mousedown
// starts a draw (instead of a power-charge); mouseup releases an arrow if the
// draw is past BOW_DRAW_MIN. The draw is gated on having both a bow equipped
// AND ammo in EQ.ammo (otherwise mousedown falls through to the normal
// power-charge path with the bow's modest atk values as a defensive fallback
// — the bow's weight is its real weakness without arrows).
//
// Architectural pattern: weapon class determines mouse grammar. Same hook
// future weapon classes will reuse — staves (channel), crossbows (tap-fire,
// no draw). The branch site is the mousedown handler, and the predicate is
// _isBowEquipped(). Add new predicates alongside as new classes ship.
let _bowDrawing = false;     // LMB currently held with bow equipped + ammo
let _bowDrawT = 0;           // seconds of current draw (0 → BOW_DRAW_MAX)
function _isBowEquipped(){
  const w = EQ.weapon;
  return !!(w && w.weaponShape === 'bow');
}
function _hasArrows(){ /* S1457 — and the right kind: a bow takes arrows, a crossbow bolts (ammoType) */
  return !!(EQ.ammo && (EQ.ammo.qty||0) > 0 && (EQ.ammo.ammoType||'arrow') === (_isCrossbowEquipped()?'bolt':'arrow'));
}
// S1457 — the crossbow (Michael's 2 A on #745): no draw. A click shoots at once, at the bow's full draw ×1.15 (XBOW_DMG_MULT)
// with no sway (xbowShoot, 62-actions.js); then the string is spanned again over 2.0 s (XBOW_SPAN_S), at a potion's walking pace
// with no sprint (commitMoveMult, the loop's sprint). A roll, or a blow that wounds you (hurtT set anew), starts the span over.
// A crossbow taken in hand starts unspanned. It shoots bolts (ammoType 'bolt'), the bow arrows; it is trained by Bow (weaponSkill).
const XBOW_SPAN_S=2.0,XBOW_DMG_MULT=1.15;
const XBOW={w:null,spanT:0,lastHurt:0};
function _isCrossbowEquipped(){const w=EQ.weapon;return !!(w&&w.weaponShape==='crossbow');}
function xbowSpanned(){return _isCrossbowEquipped()&&XBOW.w===EQ.weapon&&XBOW.spanT>=XBOW_SPAN_S;}
function xbowSpanning(){return _isCrossbowEquipped()&&!xbowSpanned();}
function tickCrossbow(dt){
  if(!_isCrossbowEquipped()){XBOW.w=null;XBOW.lastHurt=hurtT;return;}
  if(XBOW.w!==EQ.weapon){XBOW.w=EQ.weapon;XBOW.spanT=0;}
  const hit=hurtT>XBOW.lastHurt+1e-6;XBOW.lastHurt=hurtT;
  if(XBOW.spanT>=XBOW_SPAN_S)return;
  if(hit||ROLL){XBOW.spanT=0;return;}
  XBOW.spanT+=dt;
  if(XBOW.spanT>=XBOW_SPAN_S&&typeof showMsg==='function')showMsg('The crossbow is spanned.','#c8a878');
}
// Draw strength normalized 0..1, clamped. Damage multiplier is a linear
// interpolation BOW_DAMAGE_MULT_MIN → BOW_DAMAGE_MULT_MAX over BOW_DRAW_MIN
// → BOW_DRAW_MAX. Below BOW_DRAW_MIN, release is rejected entirely (cancel).
function _bowDrawStrength(){
  const span = BOW_DRAW_MAX - BOW_DRAW_MIN;
  return Math.max(0, Math.min(1, (_bowDrawT - BOW_DRAW_MIN) / span));
}
// v64 — Two-handed weapon helper. Called from the equip site when a weapon
// with twoHand:true is being equipped. Moves the offhand slot's contents
// (shield/torch/etc.) to the inventory bag, clears EQ.offhand, refreshes the
// shield viewmodel. The bow ship is the first user; the claymore/great
// axe/war hammer ship reuses this verbatim — DO NOT inline the body.
//
// Returns the displaced item (or null) for the equip path to message about.
function _clearOffhandForTwoHander(reason){
  const off = EQ.offhand;
  if(!off) return null;
  EQ.offhand = null;
  bagAdd({...off, qty:1});
  // buildShieldViewmodel handles the null case (clears any existing mesh).
  if(typeof buildShieldViewmodel === 'function') buildShieldViewmodel();
  return off;
}
// ── POINTER LOCK MENU RELEASE (v62.4) ────────────────────────
// Module-scope helper so every open* function can call it. Chrome's pointer-
// lock heuristics silently reject programmatic exitPointerLock() calls that
// happen on a delayed/decoupled callback — but accept the call cleanly when
// invoked synchronously from the user-gesture handler that opened the menu.
// Calling this AT THE TOP OF every open* function ensures the release happens
// inside that gesture's tick (player presses I → openHub fires → exit fires →
// menu shows). The reconciler still calls exit as a defense-in-depth fallback
// for any code paths that didn't go through an open* function. Cursor-toggle
// trick in pointerlockchange handler forces the OS cursor cache to invalidate.
// S691 — the settings (Michael's B on #208): kept in this browser under 'og.settings', for every character, never in a save. The volumes
// are percentages over the loud/quiet/off button's levels (`applyVolumes`, 72-audio.js); look speed multiplies the mouse's .004 a
// pixel; brightness is a CSS filter on the canvas; the field of view is the resting one (sprint adds 10, a lunge 17, as before).
const SETTINGS_DEF={master:100,music:100,effects:100,ambience:100,voices:100,look:1,invert:false,bright:0,fov:75,quality:1,qualityProbed:false}; // quality: the new look's drawing (S1181, F3; the table QUALITY, S1341), 0 low, 1 middle, 2 high; qualityProbed: the first-run probe has decided, or the row was moved (S1352)
const SETTINGS=Object.assign({},SETTINGS_DEF);
try{const s=JSON.parse(localStorage.getItem('og.settings')||'{}');for(const k in SETTINGS_DEF)if(typeof s[k]===typeof SETTINGS_DEF[k])SETTINGS[k]=s[k];}catch(e){}
function settingsSave(){try{localStorage.setItem('og.settings',JSON.stringify(SETTINGS));}catch(e){}}
function settingsLight(){CV.style.filter=SETTINGS.bright?`brightness(${(1+SETTINGS.bright/100).toFixed(2)})`:'';}
settingsLight();
// S1341 — the three quality levels as one table (card F3; docs/design/streaming-and-quality-build.md, Michael's B on #543): what
// each level spends on drawing, never what exists (the chunk ring, the solids, the herbs and the foes are the same at every level).
// Middle is every number as it was. `qualityApply()` writes the row into the objects that hold the numbers (the renderer's pixel
// ratio, the sun's shadow box and map, HBODY, HC_BODY, HOUSE_LOD, HERB_LOD) and then the land's (`landQuality`); the land reads its
// grass, flowers, clouds and bloom from the same row through `landQ()`. The point lights are compiled into every lit shader, so
// `lights` is read once, when the world builds them (`buildLights`): a change takes effect at the next start. The old look is Middle.
const QUALITY=[
  {name:'Low',   px:1,  shadow:1024,box:45, grass:0,    ring:0,flowers:0,  clouds:6, bloom:0,people:[6,28], creatures:[8,28], houses:[50,60],  herbs:[70,30], lights:12,trees:1},
  {name:'Middle',px:1.5,shadow:2048,box:70, grass:6000, ring:1,flowers:.04,clouds:14,bloom:1,people:[16,42],creatures:[12,40],houses:[70,80],  herbs:[100,45],lights:24,trees:2},
  {name:'High',  px:2,  shadow:4096,box:100,grass:12000,ring:1,flowers:.05,clouds:30,bloom:1,people:[24,60],creatures:[18,56],houses:[100,110],herbs:[140,60],lights:24,trees:4}];
function qualityRow(){if(window.OG_LOOK!=='new')return QUALITY[1];const q=SETTINGS.quality;return QUALITY[Math.max(0,Math.min(2,(q==null?1:q)|0))];}
function qualityApply(){
  if(window.OG_LOOK!=='new')return;const Q=qualityRow();
  if(REN){const r=Math.min(devicePixelRatio,Q.px);if(REN.getPixelRatio()!==r)REN.setPixelRatio(r);}
  if(typeof HBODY!=='undefined'){HBODY.near=Q.people[0];HBODY.mid=Q.people[1];}
  if(typeof HC_BODY!=='undefined'){HC_BODY.near=Q.creatures[0];HC_BODY.mid=Q.creatures[1];}
  if(typeof HOUSE_LOD!=='undefined'){HOUSE_LOD.near=Q.houses[0];HOUSE_LOD.far=Q.houses[1];}
  if(typeof HERB_LOD!=='undefined'){HERB_LOD.far=Q.herbs[0];HERB_LOD.shadow=Q.herbs[1];}
  if(typeof sun!=='undefined'&&sun){const c=sun.shadow.camera;if(c.right!==Q.box){c.left=c.bottom=-Q.box;c.right=c.top=Q.box;c.updateProjectionMatrix();}}
  if(typeof landQuality==='function')landQuality();}
if(REN)REN.setPixelRatio(Math.min(devicePixelRatio,qualityRow().px));
let _lockReleaseAskedAt=-1e9; // S690 — when a panel last let the pointer go: a lock lost without one opens the pause leaf
function _releasePointerLockForMenu(){
  if(document.pointerLockElement){
    _lockReleaseAskedAt=performance.now();
    try{ document.exitPointerLock(); }catch(_){}
  }
}
// v61c6 — Tracks when blocking was last engaged. Set when the block input
// fires (right-click mousedown). The "late block" branch in executeStrike
// gates on this so the player must actually have attempted to block for
// the forgiveness window to apply. Pre-v61c6 the late-block fired purely
// on hit-recency, which auto-treated every back-to-back hit as blocked
// even if the player never raised guard — produced false "Blocked!"
// messages during multi-attacker fights (boss + lessers).
let lastBlockAttemptT=-99;
// S368 — the play clock: seconds of play, the loop's capped dt summed (the clock a foe's wind-up runs on). The parry window
// is read on it, so a slow frame between the block and the blow cannot close the window (the critic, s321)
let playClockS=0,lastBlockAttemptG=-99;
// S408 — when the player last began a blow (a swing, an arrow, a cast), on playClockS: the duel's yield checks a blow begun within 0.4 s of it
let _offenceS=-1e9;
// S275 — the roll (combat, Michael's B: A's first piece). Q rolls you (keys: the held-key map, which lives in the loop's scope) the way you are moving, or back if you are
// standing. Light: 0.45 s over 2.6 units, untouchable from 0.08 to 0.30 s. Carrying over 70% of what you can: 0.6 s
// over 1.8 units, untouchable 0.08–0.24 s. 18 stamina either way. Distance and window read performance.now(), so a
// dropped frame changes neither.
const ROLL_LIGHT={dur:.45,dist:2.6,i0:.08,i1:.30},ROLL_HEAVY={dur:.6,dist:1.8,i0:.08,i1:.24},ROLL_STAM=18,ROLL_HEAVY_AT=.7;
let ROLL=null;
function rollUntouchable(nowS){if(nowS<FINISHER_SAFE_UNTIL||nowS<PHASE_UNTIL)return true;if(!ROLL)return false;const t=nowS-ROLL.t0;return t>=ROLL.i0&&t<=ROLL.i1;}
function startRoll(nowS,keys){
  const K=keys||{};
  if(typeof mountRiding==='function'&&mountRiding())return false; /* S2989 — no roll from the saddle */
  if(!ROLL&&!onGround&&airDashStart(K))return true; /* S1011 — Swallow's turn: Q in the air is the air dash while it is unspent */
  if(!ROLL&&!dead&&started&&!onGround)FALL.qAt=FALL.clock; // S429 — pressed in the air: rolled on landing if it is within FALL_ROLL_WIN
  if(ROLL||dead||!started||!onGround||playerStaggered(nowS))return false;
  if(typeof swingCommitted==='function'&&swingCommitted())return false; // S940 — a swing's wind-up and strike are committed; its recovery cancels into the roll
  if(typeof WORLD!=='undefined'&&activeZoneId==='world'&&WORLD.isSwimming())return false;
  if(typeof spellLevitating==='function'&&spellLevitating())return false;
  const enc=encumbranceState();if(enc==='immobile')return false;
  if(stamina<ROLL_STAM||staminaCD>0){showMsg('Too winded to roll.','#dd8844');flashStamina();return false;}
  let mx=0,mz=0;
  if(K['KeyW']||K['ArrowUp']){mx+=fwdX;mz+=fwdZ;}
  if(K['KeyS']||K['ArrowDown']){mx-=fwdX;mz-=fwdZ;}
  if(K['KeyA']){mx-=rgtX;mz-=rgtZ;}
  if(K['KeyD']){mx+=rgtX;mz+=rgtZ;}
  if(!mx&&!mz){mx=-fwdX;mz=-fwdZ;}
  const l=Math.hypot(mx,mz)||1;mx/=l;mz/=l;
  const heavy=rollLoad()/maxCarry()>ROLL_HEAVY_AT,sp=heavy?ROLL_HEAVY:ROLL_LIGHT;
  blocking=false;powerCharging=false;powerCharge=0;powerArmed=false;lungeT=0;if(typeof swingCancel==='function')swingCancel();
  stamina=Math.max(0,stamina-_stamCost(ROLL_STAM));if(stamina===0){staminaCD=2;lvAct.staminaDepleted++;}
  ROLL={t0:nowS,dur:sp.dur,dist:sp.dist*(typeof footRollMult==='function'?footRollMult():1),i0:sp.i0,i1:sp.i1,dx:mx,dz:mz,done:0,heavy,fwd:(mx*fwdX+mz*fwdZ)>=-.01?1:-1};
  if(FALL.pend)fallSettle(true); // S429 — a roll within 0.2 s of landing halves the fall
  try{sndJump();}catch(err){}
  return true;
}
// the roll's move this frame, {dx,dz,p}, or null; the way you go eases out, fast off the mark and slowing to your feet
function tickRoll(nowS){
  if(!ROLL)return null;
  const p=Math.min(1,Math.max(0,(nowS-ROLL.t0)/ROLL.dur)),want=ROLL.dist*(1-(1-p)*(1-p)),step=want-ROLL.done;ROLL.done=want;
  const r={dx:ROLL.dx*step,dz:ROLL.dz*step,p};
  if(p>=1)ROLL=null;
  return r;
}
// S429 — falls hurt (platforming, Michael's B on the designer's page, 2 Oct 2026): free up to FALL_FREE units, then
// FALL_PER of your health a unit beyond, so about 21 units from full is death. The drop is from the highest point of
// the time in the air to where you land. The blow waits FALL_ROLL_WIN after landing: a roll begun in that window (or
// pressed in the air that long before) halves it. The clock is the loop's dt, so a dropped frame changes nothing.
// A change of place (a door, a zone, a dungeon) or a jump of more than 3 units in a frame (travel) starts the count again.
// Water and Levitate are not landings. Acrobatics' Cat's fall is fallFree() (S977); Éan's Wingless is fallFree() too (S1605).
const FALL_FREE=4,FALL_PER=.06,FALL_ROLL_WIN=.2;
const FALL={top:null,key:'',x:0,z:0,clock:0,qAt:-9,pend:null,last:null};
function fallKey(){return lid+'|'+activeZoneId+'|'+(isInterior()&&currentHouse?currentHouse.id:'');}
// called by the loop once a frame, after the jump physics
function fallTrack(dt){
  FALL.clock+=dt;
  if(FALL.pend){FALL.pend.t-=dt;if(FALL.pend.t<=0)fallSettle(false);}
  if(onGround||dead){FALL.top=null;return;}
  const k=fallKey(),lev=typeof spellLevitating==='function'&&spellLevitating();
  if(FALL.top==null||lev||k!==FALL.key||Math.hypot(px-FALL.x,pz-FALL.z)>3){FALL.top=jumpY;FALL.key=k;}
  else FALL.top=Math.max(FALL.top,jumpY);
  FALL.x=px;FALL.z=pz;
}
// called where the loop lands you; y is the ground you landed on. Returns the drop.
let _jumpFrom=null; // S941 — the ground a jump left from (Acrobatics)
function fallLand(y){
  const top=FALL.top;FALL.top=null;
  if(top==null||fallKey()!==FALL.key||Math.hypot(px-FALL.x,pz-FALL.z)>3)return 0;
  const drop=top-y;
  if(_jumpFrom!=null&&drop<=fallFree()&&y>_jumpFrom+.3)skillUse('acrobatics',1,'jump'); /* S941 — a jump that lands higher than it left */
  _jumpFrom=null;
  const free=fallFree(); /* S977 — Cat's fall (Acrobatics 50) */
  if(drop>free&&!dead){
    const dmg=Math.max(1,Math.round(maxHP*FALL_PER*(drop-free)));
    FALL.pend={dmg,drop,t:FALL_ROLL_WIN};
    landShake=Math.min(.3,.06+.02*(drop-free));
    if(FALL.clock-AIRDASH.endAt<=FALL_ROLL_WIN||AIRDASH.soft){AIRDASH.soft=false;fallSettle(true);return drop;} /* S1011 — a dash that ended within 0.2 s of landing, or began within 0.2 s of it (airDashStart), is the landing roll */
    if(FALL.clock-FALL.qAt<=FALL_ROLL_WIN&&typeof window!=='undefined'&&window._K)startRoll(performance.now()/1000,window._K);
  }
  return drop;
}
// S1009 — Second step, Acrobatics 75: the double jump (docs/design/double-jump-and-dash-build.md, its session 1). A fresh
// press of Space in the air sets the rise to 4.5 m/s (set, not added), once a flight, for 12 stamina; a held Space never
// fires it, and it comes back on landing. Carrying over 70% the rise is 3.2, immobile none; never swimming, levitating or
// staggered; too winded (under 12, or in staminaCD) the bar flashes. It does not reset the fall's count: fallTrack keeps
// the flight's top. The air-speed cap the sheet asks beside it is airCapK below (S1027).
// S1027 — the air-speed cap, Michael's A on DECISION #370: in the air nobody moves faster than 4.7 m/s across the ground,
// the sprint of untrained legs (3.83 × 1.225), so a gap's length is the jump's and Acrobatics' alone and the sheet's step
// table holds for every character. Fast legs win on the ground, not over a gap. The factor (≤ 1) the loop puts on the
// frame's step; 1 on the ground, in the air dash (its own 3 m), the roll, the water and under Levitate. The frame that
// jumps is capped too: the loop moves you before it lifts you, so that frame is already flight, and at 20 fps under Haste
// it would otherwise carry 0.23 m of ground speed into the gap (the dropped-frame rule).
const AIR_CAP=4.7;
function airCapK(dx,dz,dt){
  if(!(dt>0))return 1;
  if(onGround&&!(typeof K!=='undefined'&&K['Space']))return 1;
  if(typeof WORLD!=='undefined'&&activeZoneId==='world'&&WORLD.isSwimming())return 1;
  if(typeof spellLevitating==='function'&&spellLevitating())return 1;
  const v=Math.hypot(dx,dz)/dt;return v>AIR_CAP?AIR_CAP/v:1;
}
const AIRSTEP={used:false,up:false},AIRSTEP_V=4.5,AIRSTEP_V_HEAVY=3.2,AIRSTEP_STAM=12;
function airStepTick(K){
  if(onGround){AIRSTEP.used=false;AIRSTEP.up=false;AIRDASH.used=false;AIRDASH.soft=false;return false;}
  if(!K['Space']){AIRSTEP.up=true;return false;}
  if(!AIRSTEP.up||AIRSTEP.used)return false;
  AIRSTEP.up=false;
  if(!perk('acrobatics',75)||dead||!started||playerStaggered(performance.now()/1000))return false;
  if(typeof WORLD!=='undefined'&&activeZoneId==='world'&&WORLD.isSwimming())return false;
  if(typeof spellLevitating==='function'&&spellLevitating())return false;
  if(encumbranceState()==='immobile')return false;
  if(stamina<AIRSTEP_STAM||staminaCD>0){flashStamina();return false;}
  stamina=Math.max(0,stamina-_stamCost(AIRSTEP_STAM));if(stamina===0){staminaCD=2;lvAct.staminaDepleted++;}
  AIRSTEP.used=true;velY=totalCarryWeight()/maxCarry()>ROLL_HEAVY_AT?AIRSTEP_V_HEAVY:AIRSTEP_V;
  try{sndJump();}catch(err){}
  return true;
}
// S1011 — Swallow's turn, Acrobatics 100: the air dash (the same sheet, its session 2). Q in the air while it is unspent
// carries you 3.0 m level in 0.2 s, toward the held keys or straight on; the fall pauses and starts again from rest. Once
// a flight, for 20 stamina; none over 70% of your carry, immobile, swimming, levitating or staggered. Spent, Q buffers the
// landing roll as before. It stops at a solid as the walk does (the loop moves it through the walk's own collision), has no
// untouchable window and no strike, and adds no height. A dash that ends within 0.2 s of landing counts as the landing roll
// and halves the fall. Its clock is performance.now(), as the roll's, so a dropped frame changes neither its length nor its
// time; the loop's dt is capped at 0.05, so no frame of it moves more than 0.75 m and fallTrack's 3 m travel rule holds.
const AIRDASH={used:false,t0:null,dx:0,dz:0,done:0,endAt:-9,soft:false},AIRDASH_DIST=3.0,AIRDASH_DUR=.2,AIRDASH_STAM=20;
function airDashStart(K){
  if(AIRDASH.used||AIRDASH.t0!=null||!perk('acrobatics',100)||dead||!started||mantling())return false;
  const nowS=performance.now()/1000;if(playerStaggered(nowS))return false;
  if(typeof WORLD!=='undefined'&&activeZoneId==='world'&&WORLD.isSwimming())return false;
  if(typeof spellLevitating==='function'&&spellLevitating())return false;
  if(encumbranceState()==='immobile'||totalCarryWeight()/maxCarry()>ROLL_HEAVY_AT)return false;
  if(stamina<AIRDASH_STAM||staminaCD>0){flashStamina();return false;}
  const k=K||{};let mx=0,mz=0;
  if(k['KeyW']||k['ArrowUp']){mx+=fwdX;mz+=fwdZ;}
  if(k['KeyS']||k['ArrowDown']){mx-=fwdX;mz-=fwdZ;}
  if(k['KeyA']){mx-=rgtX;mz-=rgtZ;}
  if(k['KeyD']){mx+=rgtX;mz+=rgtZ;}
  if(!mx&&!mz){mx=fwdX;mz=fwdZ;}
  const l=Math.hypot(mx,mz)||1;
  stamina=Math.max(0,stamina-_stamCost(AIRDASH_STAM));if(stamina===0){staminaCD=2;lvAct.staminaDepleted++;}
  /* the sheet's "one key": Q pressed to soften a fall still softens it. A dash begun within 0.2 s of where you would have
     landed holds you up 0.2 s and then drops you from rest, so its end is never that near the ground; it counts as the roll */
  const gy=dashGroundY(),dn=Math.max(0,-velY),h=jumpY-gy;
  const soft=gy!=null&&h>=0&&(Math.sqrt(dn*dn+36*h)-dn)/18<=FALL_ROLL_WIN;
  Object.assign(AIRDASH,{used:true,t0:nowS,dx:mx/l,dz:mz/l,done:0,soft});velY=0;
  try{sndJump();}catch(err){}
  return true;
}
function airDashing(){return AIRDASH.t0!=null;}
// the ground under you, as the loop's landing reads it
function dashGroundY(){const dun=lid&&lid.startsWith('dyn_');
  if(dun||isInterior()){const b=(dun&&DUNGEON_STAIRWELL)?Math.min(0,FLOOR2_Y):((dun&&currentFloor===2)?FLOOR2_Y:0);return laidGround(px,pz,jumpY,footholdY(px,pz,jumpY,dun?dPitBase(px,pz,b):b));} /* S1327 — a chasm's pit; S1590 — a laid top */
  return laidGround(px,pz,jumpY,activeTerrainH(px,pz));}
// S1385 — the mantle, everyone's (platforming B; the numbers are F2b's, scale-numbers-build.md's Movement table): in the
// air, pressed forward into a ledge the flight's own top cannot step onto (higher than its apex plus STEP_UP) and no more than
// 1.6 m over your feet, you pull up onto it in 0.5 s, for no stamina. Anyone does it on the way up and at the top; Catch
// (Acrobatics 25) reaches 2.2 m and catches an edge on the way down too, and the catch ends the fall's count. A ledge is a
// top the ground already stands you on (a foothold, a gate's floating stone, a chasm's rim from below), with room to stand
// on it: clear of solids at that height and the head under the ceiling. Indoors and in dungeons only: outdoors the world's
// solids have no tops yet (platforming's heights for solids, the deep-work session), so nothing there is a ledge.
// The clock is the loop's (FALL.clock), so a dropped frame changes nothing.
// S2405 — MANTLE_EPS: the fixed step tops a jump out a fraction of a millimetre under its rule's apex (an updraft's 2.2 m reaches
// 2.19972), so a ledge a sheet sets at a sum to the edge (a Gaoth seal's gallery, 2.2 + 1.6 = 3.8 m) is reached by 5 mm of grace.
const MANTLE_EPS=.005;
const MANTLE={t0:null,x0:0,z0:0,y0:0,x1:0,z1:0,y1:0,key:''},MANTLE_HI=1.6,MANTLE_CATCH=2.2,MANTLE_DUR=.5,MANTLE_FALL_V=-.5,MANTLE_G=18; /* MANTLE_G is the loop's GRAVITY */
function mantling(){return MANTLE.t0!=null;}
// the highest top at x,z no higher than cap, as the loop's ground reads it
function mantleSurf(x,z,cap){const dun=lid&&lid.startsWith('dyn_');
  if(!dun&&!isInterior())return laidGround(x,z,cap-STEP_UP,-1e9); /* S1590 — outdoors only a laid top is a ledge (the terrain is none) */
  const b=(dun&&DUNGEON_STAIRWELL)?Math.min(0,FLOOR2_Y):((dun&&currentFloor===2)?FLOOR2_Y:0);
  return laidGround(x,z,cap-STEP_UP,footholdY(x,z,cap-STEP_UP,dun?dPitBase(x,z,b):b));}
// room to stand at x,z with your feet at y
function mantleClear(x,z,y){const R=.3;
  if(isInterior()){if(intSolidAt(x,z,R,y))return false;const h=currentHouse;
    if(h&&h._roomW&&(x<R||x>h._roomW-R||z<R||z>(h._roomD||1e9)-R))return false;}
  else if(!(lid&&lid.startsWith('dyn_'))){if(currentZoneSolid(x,z))return false;} /* S1590 — outdoors, onto a laid top */
  else{DPROP_Y=y;try{for(const[a,b]of[[-R,-R],[R,-R],[-R,R],[R,R]])if(!dAirAt(x+a,z+b)&&dSolid(x+a,z+b))return false;}finally{DPROP_Y=null;}} /* S2405 — a ledge's top is room to stand */
  if(laidBlocks(x,z,y))return false;
  if(mantleSurf(x,z,y+HEAD_H)>y+STEP_UP)return false; /* a foothold within your height over the ledge (headCeil reads only what is over the head) */
  if(isInterior()&&(INT_SOL||[]).some(s=>s.y0!=null&&s.y0>y+STEP_UP&&s.y0<y+HEAD_H&&x>s.x0-R&&x<s.x1+R&&z>s.z0-R&&z<s.z1+R))return false;
  return headCeil(x,z,y)-y>=HEAD_H;}
// called by the loop before the double jump; true while the pull holds you (the loop leaves your flight alone)
function mantleTick(K){
  if(MANTLE.t0!=null){
    if(dead||fallKey()!==MANTLE.key){MANTLE.t0=null;return false;}
    const p=Math.min(1,(FALL.clock-MANTLE.t0)/MANTLE_DUR),sm=t=>t*t*(3-2*t);
    const up=sm(Math.min(1,p/.7)),on=sm(Math.max(0,(p-.45)/.55));
    jumpY=MANTLE.y0+(MANTLE.y1-MANTLE.y0)*up;px=MANTLE.x0+(MANTLE.x1-MANTLE.x0)*on;pz=MANTLE.z0+(MANTLE.z1-MANTLE.z0)*on;velY=0;
    if(p>=1){MANTLE.t0=null;jumpY=MANTLE.y1;onGround=true;fallLand(jumpY);}
    return true;
  }
  if(onGround||dead||!started||airDashing())return false;
  if(!(K&&(K['KeyW']||K['ArrowUp'])))return false;
  const dun=lid&&lid.startsWith('dyn_');if(!dun&&!isInterior()&&!laidLive())return false; /* S1590 — outdoors, a laid top */
  if(encumbranceState()==='immobile')return false;
  const caught=perk('acrobatics',25);if(velY<MANTLE_FALL_V&&!caught)return false;
  const cap=jumpY+(caught?MANTLE_CATCH:MANTLE_HI)+MANTLE_EPS,v=Math.max(0,velY),apex=jumpY+v*v/(2*MANTLE_G);
  const fx=-Math.sin(yaw),fz=-Math.cos(yaw);let edge=null,top=0;
  for(let d=.05;d<=.46;d+=.05){const y=mantleSurf(px+fx*d,pz+fz*d,cap);if(y>apex+STEP_UP+.001){edge=d;top=y;break;}}
  if(edge==null)return false;
  const d1=edge+.35,x1=px+fx*d1,z1=pz+fz*d1,y1=mantleSurf(x1,z1,cap);
  if(Math.abs(y1-top)>.08||!mantleClear(x1,z1,y1))return false;
  Object.assign(MANTLE,{t0:FALL.clock,x0:px,z0:pz,y0:jumpY,x1,z1,y1,key:fallKey()});velY=0;
  FALL.top=jumpY;
  return true;
}
// the dash's move this frame, {dx,dz,p}, or null; it ends at its 3 m, or on landing
function tickAirDash(nowS){
  if(AIRDASH.t0==null)return null;
  if(onGround||dead){AIRDASH.t0=null;AIRDASH.endAt=FALL.clock;return null;}
  const p=Math.min(1,Math.max(0,(nowS-AIRDASH.t0)/AIRDASH_DUR)),want=AIRDASH_DIST*p,step=want-AIRDASH.done;AIRDASH.done=want;
  if(p>=1){AIRDASH.t0=null;AIRDASH.endAt=FALL.clock;}
  return {dx:AIRDASH.dx*step,dz:AIRDASH.dz*step,p};
}
// S1009 — the head stops at the ceiling (the same sheet): a rise ends where the top of the head, SCALE.PERSON over the feet,
// meets the room's ceiling (`_roomH` for a generated room, `_ceilH` for the old ones), the dungeon's floor height, or the
// underside of a foothold or a solid over you (an inn's gallery, the floor above). Outdoors nothing is over you yet.
// y is the feet before this frame's rise: what is over the head there is the ceiling.
const HEAD_H=SCALE.PERSON;
function headCeil(x,z,y){
  const intr=isInterior();let c=1e9;
  if(intr){const h=currentHouse&&(currentHouse._roomH||currentHouse._ceilH);if(h)c=h;}
  else if(lid&&lid.startsWith('dyn_'))c=(currentFloor===2?FLOOR2_Y:0)+dCeil(x,z); /* S1293 — a gate's spaces stand taller */
  else return c;
  const head=y+HEAD_H-.02;
  for(const f of FOOTHOLDS){if(f.kind==='spiral'||x<f.x0||x>f.x1||z<f.z0||z>f.z1)continue;
    if(f.hole&&x>f.hole.x0&&x<f.hole.x1&&z>f.hole.z0&&z<f.hole.z1)continue;
    if(f.holes&&f.holes.some(h=>x>h.x0&&x<h.x1&&z>h.z0&&z<h.z1))continue;
    let fy=f.y;if(f.axis){const t=f.axis==='x'?(x-f.x0)/(f.x1-f.x0):(z-f.z0)/(f.z1-f.z0);fy=f.y0+(f.y1-f.y0)*Math.max(0,Math.min(1,t));}
    const u=fy-.16;if(u>=head&&u<c)c=u;}
  if(intr)for(const s of (INT_SOL||[]))if(s.y0!=null&&s.y0>=head&&s.y0<c&&x>=s.x0&&x<=s.x1&&z>=s.z0&&z<=s.z1)c=s.y0;
  return c;
}
function fallSettle(rolled){
  const p=FALL.pend;FALL.pend=null;if(!p||dead)return;
  const dmg=rolled?Math.max(1,Math.round(p.dmg/2)):p.dmg;
  {const aw=(rolled?1:0)+(p.drop>4?2:0);if(aw&&PHP-dmg>0)skillUse('acrobatics',aw,'fall');} /* S941 — a landing roll 1; a fall over 4 m lived through 2 */
  FALL.last={drop:+p.drop.toFixed(2),dmg,rolled};
  PHP=Math.max(0,PHP-dmg);lvAct.damageTaken+=dmg;updateHUD();
  showMsg(rolled?`You roll with the fall. ${dmg} damage.`:`A hard landing. ${dmg} damage.`,'#ff6060');
  if(PHP<=0&&!dead)playerDead();
}
// S281 — the player's posture (combat, Michael's B: A's third piece). 100 + 2 an armour point. An unblocked blow
// drains its damage ×1.5, one taken on a held block its damage ×1, a perfect parry nothing. Empty, you are staggered
// 0.8 s and open: the guard drops, and you can't swing, block, roll or step. You come out of it with it full; otherwise
// it refills as an enemy's does (5 a second, 1.5 s after the last blow; POSTURE_REGEN). The stagger reads performance.now().
const PPOST={posture:100,maxPosture:100,lastHitAt:0,stagUntil:0},PLAYER_STAGGER_S=.8;
function playerMaxPosture(){return (100+2*Object.values(EQ).reduce((a,v)=>a+(v&&v.def?v.def:0),0))*unbowedMult();} /* S1050 — Unbowed (Armour 50) */
function playerStaggered(nowS){return nowS<PPOST.stagUntil;}
function playerPostureHit(amount,nowS,guard,heavy){
  PPOST.maxPosture=playerMaxPosture();
  PPOST.lastHitAt=nowS;
  if(playerStaggered(nowS))return false;
  const _before=Math.min(PPOST.posture,PPOST.maxPosture);
  PPOST.posture=Math.max(holdTheLine(_before,PPOST.maxPosture,heavy)?1:0,_before-amount); // S1050 — Hold the line (Armour 75)
  if(PPOST.posture>0)return false;
  PPOST.stagUntil=nowS+PLAYER_STAGGER_S;PPOST.broke=true;
  blocking=false;powerCharging=false;powerCharge=0;powerArmed=false;lungeT=0;powerSwingDelayT=0;_bowDrawing=false;ROLL=null;
  landShake=.14;
  showMsg(guard?'Your guard breaks!':'You are knocked off balance!','#ff9040');
  return true;
}
function tickPlayerPosture(dt,nowS){
  PPOST.maxPosture=playerMaxPosture();
  if(!playerStaggered(nowS)){
    if(PPOST.broke){PPOST.broke=false;PPOST.posture=PPOST.maxPosture;}
    else if(nowS-PPOST.lastHitAt>=POSTURE_REGEN_DELAY)PPOST.posture=Math.min(PPOST.maxPosture,PPOST.posture+POSTURE_REGEN*dt);
  }
  PPOST.posture=Math.min(PPOST.posture,PPOST.maxPosture);
  const b=document.getElementById('psb'),w=document.getElementById('psw');
  if(b&&w){const f=PPOST.posture/PPOST.maxPosture;b.style.width=(f*100)+'%';b.style.background=playerStaggered(nowS)?'#c04030':'#c8a84a';w.style.opacity=f<.999||playerStaggered(nowS)?'1':'0';}
}
// S297 — lock-on (combat, Michael's B). The middle mouse button locks the nearest foe you are looking towards, within
// 14 units and 60° of your view; pressed again, it lets go. While locked the view turns to hold the foe (yaw and pitch
// eased, the mouse set aside), in both views; A/D then circle it, since strafing runs across the view, and the roll
// already goes the way you press. It lets go by itself when the foe dies, leaves the fight (another floor, another zone)
// or is more than 20 units off. A small gold diamond marks the foe.
const LOCK_RANGE=14,LOCK_CONE=Math.cos(Math.PI/3),LOCK_BREAK=20;
const LOCK={t:null,h:1,hid:0,chk:0};
// S311 — the lock needs a clear line: a foe behind a wall can't be locked, and one that stays behind a wall for
// LOCK_HIDDEN seconds is let go. The same solids the foes' own sight uses (the dungeon's walls; in the open world the
// camera's solids, so trunks and posts don't hide a foe), stepped every 0.4 units, sparing the half-unit at either end.
const LOCK_HIDDEN=1.5,LOCK_CHECK=.15;
function lockSolidFn(){
  if(activeZoneId==='dungeon')return dSolid;
  if(activeZoneId==='world'&&typeof WORLD!=='undefined'&&WORLD.camSolid)return WORLD.camSolid;
  return currentZoneSolid;
}
function lockSight(e){
  if(typeof isInterior==='function'&&isInterior()&&typeof WORLD!=='undefined'&&WORLD.intSightLine)return WORLD.intSightLine(px,pz,e.x,e.z); // S314 — in a room, its walls and shut doors (the witnesses' line), not the world's solids at room coordinates
  const sol=lockSolidFn(),dx=e.x-px,dz=e.z-pz,d=Math.hypot(dx,dz);if(d<1.2)return true;
  const n=Math.ceil((d-1)/.4);
  for(let i=0;i<=n;i++){const r=(.5+(d-1)*i/n)/d;if(sol(px+dx*r,pz+dz*r))return false;}
  return true;
}
function lockPool(){
  if(activeZoneId==='dungeon')return ENEMIES.filter(e=>!e.dead&&e.hp>0&&e.floor===currentFloor&&!e.disguised&&e.mesh);
  return ZE.filter(e=>!e.dead&&e.hp>0&&!e.locked&&e.mesh);
}
function lockPick(){
  const fx=-Math.sin(yaw),fz=-Math.cos(yaw);let best=null,bs=1e9;
  for(const e of lockPool()){
    const dx=e.x-px,dz=e.z-pz,d=Math.hypot(dx,dz);if(d>LOCK_RANGE||d<1e-3)continue;
    const c=(dx*fx+dz*fz)/d;if(c<LOCK_CONE)continue;
    const s=d*(2-c);if(s<bs&&lockSight(e)){bs=s;best=e;}
  }
  return best;
}
function lockOn(e){
  LOCK.t=e;LOCK.h=1;LOCK.hid=0;LOCK.chk=0;LOCK.blind=false;
  try{const b=new THREE.Box3().setFromObject(e.mesh);if(isFinite(b.max.y))LOCK.h=Math.max(.3,Math.min(3,(b.max.y-e.mesh.position.y)*.6));}catch(err){}
}
function lockRelease(){LOCK.t=null;const m=document.getElementById('lockmk');if(m)m.style.display='none';}
function toggleLock(){
  if(LOCK.t){lockRelease();return false;}
  if(dead||!started)return false;
  const e=lockPick();
  if(!e){showMsg('Nothing to lock on to.','#aaa');return false;}
  lockOn(e);return true;
}
// S312 — switching foes while locked: a sideways flick of the mouse (LOCK_FLICK pixels within LOCK_FLICK_MS) moves the
// lock to the next foe on that side of the one held, the nearest by angle as seen from you; the same reach, cone-free,
// and the same clear line as a fresh lock. Nothing on that side, the lock stays. After a switch the mouse is ignored
// for a moment so one flick moves the lock once.
const LOCK_FLICK=90,LOCK_FLICK_MS=200,LOCK_FLICK_REST=250;
const LFL={sum:0,t0:0,rest:0};
function lockSwitch(dir){
  const cur=LOCK.t;if(!cur)return false;
  const bx=cur.x-px,bz=cur.z-pz,bd=Math.hypot(bx,bz)||1,fx=bx/bd,fz=bz/bd,rx=-fz,rz=fx;
  let best=null,ba=1e9;
  for(const e of lockPool()){
    if(e===cur)continue;const dx=e.x-px,dz=e.z-pz,d=Math.hypot(dx,dz);if(d>LOCK_RANGE||d<1e-3)continue;
    const a=Math.atan2(dx*rx+dz*rz,dx*fx+dz*fz)*dir;if(a<=.03)continue;
    if(a<ba&&lockSight(e)){ba=a;best=e;}
  }
  if(!best)return false;
  lockOn(best);return true;
}
function lockFlick(mx,now){
  if(!LOCK.t)return;
  if(now<LFL.rest){LFL.sum=0;return;}
  if(now-LFL.t0>LOCK_FLICK_MS||Math.sign(mx)!==Math.sign(LFL.sum)){LFL.sum=0;LFL.t0=now;}
  LFL.sum+=mx;
  if(Math.abs(LFL.sum)>=LOCK_FLICK){const dir=Math.sign(LFL.sum);LFL.sum=0;LFL.rest=now+LOCK_FLICK_REST;lockSwitch(dir);}
}
function lockValid(e){
  if(!e||e.dead||!(e.hp>0)||!e.mesh||dead)return false;
  if(lockPool().indexOf(e)<0)return false;
  return Math.hypot(e.x-px,e.z-pz)<=LOCK_BREAK;
}
// turns the view to the foe; run before the frame's facing (fwdX…) is taken from yaw
function tickLock(dt){
  if(!LOCK.t)return;
  if(!lockValid(LOCK.t)){lockRelease();return;}
  const e=LOCK.t,dx=e.x-px,dz=e.z-pz,d=Math.hypot(dx,dz);
  LOCK.chk-=dt;
  if(LOCK.chk<=0){LOCK.chk=LOCK_CHECK;LOCK.blind=!lockSight(e);}
  if(LOCK.blind){LOCK.hid+=dt;if(LOCK.hid>=LOCK_HIDDEN){lockRelease();return;}}else LOCK.hid=0;
  if(d>.05){let dy=Math.atan2(-dx,-dz)-yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));yaw+=dy*Math.min(1,dt*12);}
  const ty=e.mesh.position.y+LOCK.h,ey=CAM.position.y,hd=Math.hypot(e.x-CAM.position.x,e.z-CAM.position.z)||d||1;
  const wp=Math.max(-.7,Math.min(.5,Math.atan2(ty-ey,hd)-.06));
  pitch+=(wp-pitch)*Math.min(1,dt*8);
}
const _lockV=new THREE.Vector3();
function drawLockMark(){
  const m=document.getElementById('lockmk');if(!m)return;
  const e=LOCK.t;if(!e||!e.mesh){m.style.display='none';return;}
  _lockV.set(e.mesh.position.x,e.mesh.position.y+LOCK.h,e.mesh.position.z).project(CAM);
  if(_lockV.z>1||_lockV.z<-1){m.style.display='none';return;}
  m.style.display='block';m.style.left=((_lockV.x+1)/2*100)+'%';m.style.top=((1-_lockV.y)/2*100)+'%';
}
let staggered=[];       // enemies currently staggered {e, t}
let vmShield=null;       // shield viewmodel mesh group
let blockFlashT=0;       // blue/gold vignette timer
let blockFlashCol='';    // '#4488ff' normal, '#ffd700' parry
// v61gj-a2 — Parry timing window. Perfect parry now requires the block to have
// been raised within this window before the hit lands. Holding-block-and-waiting
// no longer auto-parries. S1047 — the window is Guard's now: parryWindowS() (12-character.js), 160 ms + 1 ms a level.
// v61gj-a2 — Impact recoil state. Set by shieldImpact() when a hit lands, decays
// to zero each frame in the viewmodel animation block. Sword has its own state so
// bare-hand blocking can recoil even without a shield equipped.
let shieldImpactX = 0, shieldImpactZ = 0, shieldImpactRot = 0;
let shieldImpactT = 0, shieldImpactMax = 0;
let swordImpactX = 0, swordImpactZ = 0, swordImpactRot = 0;
let swordImpactT = 0, swordImpactMax = 0;
// shieldImpact(kind, rawDmg, attackerWorldX, attackerWorldZ): triggers a recoil
// impulse on the shield viewmodel (and the sword as fallback for bare-hand blocks).
// `kind` is 'parry' (forward kick — you shoved the strike outward) or 'block'
// (backward push — you absorbed it). Magnitude scales with rawDmg so a 32-dmg bite
// recoils harder than a 5-dmg nick. Direction is converted from world-space to
// camera-local using the player's fwd/right vectors, so hits from the player's
// flank jostle the shield laterally — meaningful during pack fights, near-zero
// during 1v1 with the enemy dead-ahead.
function shieldImpact(kind, rawDmg, ax, az){
  const sh = EQ.offhand;
  const hasShield = sh && sh.shieldType === 'shield';
  // Normalise damage to a 0..1 magnitude. 30 damage = full kick; weaker hits scale
  // down linearly. Clamp at 1.0 so a Faolchú phase-3 bite doesn't break the model.
  const mag = Math.min(1.0, Math.max(0.15, rawDmg / 30));
  // Convert world-relative attack vector to camera-local. `localRight` is +1 for
  // an attacker to the player's right, -1 for left. `localForward` is +1 for
  // dead-ahead, -1 for directly behind.
  const dx = ax - px, dz = az - pz;
  const dist = Math.hypot(dx, dz) || 1;
  const wx = dx / dist, wz = dz / dist;
  const localRight   = wx * rgtX + wz * rgtZ;
  const localForward = wx * fwdX + wz * fwdZ;
  if(hasShield){
    if(kind === 'bash'){
      // v71 — BASH. A deliberate forward thrust INTO the enemy, not a recoil.
      // Dominated by a large forward translation (−Z = away from camera, toward
      // the target); only a touch of outward rotation so it reads as a punch, not
      // a twist. localForward is ~1.0 for the dead-ahead synthetic target doBash
      // passes, so the shield drives straight out and snaps back.
      shieldImpactX = 0.02 * mag * localRight;
      shieldImpactZ = -0.42 * mag;                   // big shove forward into the enemy
      shieldImpactRot = -0.18 * mag;                 // slight outward cant, not a spin
      shieldImpactT = 0.26; shieldImpactMax = 0.26;  // fast, punchy
    } else if(kind === 'parry'){
      // Parry — sharp forward shove (you deflected the strike outward toward the
      // attacker). Direction component: shield kicks toward the threat's side.
      shieldImpactX = 0.06 * mag * localRight;       // jostle toward attacker side
      shieldImpactZ = -0.08 * mag * Math.max(0.4, localForward); // forward toward threat
      shieldImpactRot = -0.55 * mag;                 // rotate as if punching outward
      shieldImpactT = 0.35; shieldImpactMax = 0.35;  // sharp, fast recovery
    } else {
      // Held block — backward absorption. You got pushed back.
      shieldImpactX = -0.03 * mag * localRight;      // small lateral jostle opposite to attacker
      shieldImpactZ = 0.10 * mag * Math.max(0.4, localForward); // pushed back toward player
      shieldImpactRot = 0.35 * mag;                  // rotate as if shoved
      shieldImpactT = 0.50; shieldImpactMax = 0.50;  // slower, heavier settle
    }
  } else {
    if(kind === 'bash'){
      // v71 — Weapon/bare bash. A pommel strike / weapon shove: thrust the sword
      // forward into the enemy. Same punch-out shape as the shield bash, on the
      // sword viewmodel. Strong −Z translation, minimal rotation.
      swordImpactX = 0.02 * mag * localRight;
      swordImpactZ = -0.40 * mag;                    // shove forward
      swordImpactRot = -0.12 * mag;                  // slight cant
      swordImpactT = 0.26; swordImpactMax = 0.26;
    } else {
      // Bare-hand: sword recoils backward regardless of branch. There's no real
      // bare-hand "parry" in the physical sense — you're catching the blow on your
      // sword arm, not deflecting it outward. The mechanic still rewards timing
      // (parry zeros damage + staggers); the visual just sells "this hit landed."
      swordImpactX = -0.04 * mag * localRight;
      swordImpactZ = 0.07 * mag * Math.max(0.4, localForward);
      swordImpactRot = 0.30 * mag;
      swordImpactT = 0.40; swordImpactMax = 0.40;
    }
  }
}

// ── POSTURE SYSTEM (v61gj) ──────────────────────────────────
// Hidden posture meter on every melee enemy. Drains with hits, regens out of
// combat. Empty → forced stagger window. Parry-into-staggered-crit chain is
// the highest-DPS option in melee. The applyPostureDamage helper is intentionally
// generalised — works on any entity with a `posture` field — so player-stagger
// can drop in cleanly in a later ship by just adding the field to the player.
const POSTURE_REGEN = 5.0;          // posture/sec regen when not hit for 1.5s
const POSTURE_REGEN_DELAY = 1.5;    // seconds after last hit before regen begins
const POSTURE_DRAIN_NORMAL = 8;     // normal melee swing drains this much posture
const POSTURE_DRAIN_POWER = 25;     // power attack drains this much (3.1× normal)
const POSTURE_BREAK_STUN = 1.5;     // stagger duration on posture break (seconds)
const POSTURE_CRIT_MULT = 1.5;      // damage multiplier when striking a staggered enemy
// S298 — the counters (combat, Michael's B). A perfect parry drains 40% of the foe's posture and opens a riposte for 0.8 s:
// the first swing begun in it lands ×2.5 and goes through a raised shield, however late its blade arrives. A broken
// posture opens a finisher from the front for as long as the stagger lasts: the first blow from the foe's front half is
// ×3 and leaves you untouchable for 1.2 s (rollUntouchable reads it). Other blows on a staggered foe keep today's ×1.5.
const RIPOSTE_S=.8,RIPOSTE_MULT=2.5,RIPOSTE_POSTURE=.4,FINISHER_MULT=3,FINISHER_SAFE_S=1.2;
let _swingStartS=-1e9,FINISHER_SAFE_UNTIL=0;
// S1628 — Dul Thart worn's phase (64-spells.js, phaseWord): until this clock (performance.now() in s) every blow, arrow
// and bolt passes through you, as the roll's window does (Michael's B on #926). Foes' bodies never stopped your walk.
let PHASE_UNTIL=0;
function riposteOpen(e){return !!e&&typeof e._ripUntil==='number'&&_swingStartS>=e._ripAt&&_swingStartS<=e._ripUntil;}
function finisherOpen(e,nowS){
  if(!e||!(e._finUntil>nowS)||!isStaggered(e))return false;
  if(e._downUntil>nowS)return true; /* S1078 — a thrown foe is open from any side */
  if(typeof e.combatYaw!=='number')return true;
  const dx=px-e.x,dz=pz-e.z,d=Math.hypot(dx,dz)||1;
  return (Math.sin(e.combatYaw)*dx+Math.cos(e.combatYaw)*dz)/d>=0;
}
// v71 — Bash (block-bash). Hold RMB (blocking) + click LMB → a guard-bash that
// staggers nearby enemies. NO damage — pure control, parallel to the player-side
// parry → enemy-stagger loop. Two strengths per the v71 design (D):
//   • With a shield equipped → FULL force-break (drains max posture, instant
//     stagger on any breakable enemy). The shield is a real bashing surface.
//   • Bare / weapon-only ("pommel strike / weapon shove") → a big posture chunk
//     (BASH_BARE_POSTURE) that breaks weak enemies outright but only dents a
//     brute. Matches the v65 "no real absorbing surface" register.
// A raised Shieldbearer guard (shieldUp) is IMMUNE to bash (design call G) — the
// shield is exactly the thing a bash can't crack; flank it or power-attack it.
const BASH_BARE_POSTURE = 20;       // posture drained by a bare/weapon-only bash (2.5× a normal swing)
const BASH_RANGE = 0.8;             // S1035 (F2b) — hull to hull, shield to chest: 1.4 centre to centre against a townsperson (it was 2.0 centre to centre)
const BASH_CONE_COS = 0.45;         // same front cone as a swing (~117°)
const BASH_STAM_BARE = 10;          // flat stamina for a weapon-only/bare bash

// v65 — Two-handed weapon constants. Per-weapon postureMult is a multiplier on
// the existing POSTURE_DRAIN_* values, applied at the call site in attack() and
// attackZoneEnemies(). A weapon's postureMult comes from its WEAPON_TYPES entry
// (1H weapons have no field → 1.0 fallback). Cleave is the new cap on
// how many enemies a single swing hits — defaults to 1 for 1H, overridden per
// 2H WEAPON_TYPES entry (claymore 3, great axe 2, war hammer 1 + dmg comp).
const CLEAVE_DEFAULT = 1;           // 1H weapons hit exactly one target per swing
// Block reduction tier. Shields ~0.65, steel 2H ~0.50, wooden 2H ~0.40, bare/1H 0.35.
// Encoded on WEAPON_TYPES entries via blockReduce; falls back to 0.35 if absent.
const BLOCK_REDUCE_NO_SHIELD = 0.35;  // default bare-hand / 1H-no-shield rate
// ── BACKSTAB SYSTEM (Combat Redesign Session 2) ─────────────
// Backstab is POSITIONAL: the player must be physically behind the enemy
// when the strike lands. "Behind" is measured against the enemy's combatYaw —
// a stored facing that captures where the enemy was looking at the moment
// they committed to their current action. Idle enemies update combatYaw
// every tick (they pivot freely to face the player; their back is always
// away from you). Mid-attack enemies (telegraphT > 0 windup, or atkCd > 0
// recovery) have combatYaw FROZEN at the start of windup — the player can
// sidestep their swing and circle into their back arc during their
// commitment window. Unaware enemies (e.alert false) use their last
// patrol/idle yaw, naturally exposing their back to a stealth approach.
//
// Daggers are the dedicated backstab weapon and carry a substantially higher
// multiplier; other weapons get a modest bonus so positioning matters even
// for sword/mace builds. Backstab and the staggered-crit are DISTINCT
// bonuses — a backstab on a staggered enemy stacks multiplicatively
// (×3.0 × ×1.5 = ×4.5 for dagger) but the player must EARN both: parry
// to stagger, then sprint around to land the strike from behind.
//
// Bosses, dormant enemies (Gargoyle statue form already gets ×2 dormant),
// slimes (no clear facing), and ranged enemies (Phantom/Wraith/Fire Elemental —
// no melee telegraph yet, will revisit in Bow session) are all excluded.
const BACKSTAB_DAGGER_MULT = 3.0;   // dagger-type weapon backstab multiplier
const BACKSTAB_OTHER_MULT = 1.5;    // all other weapon types backstab multiplier
const BACKSTAB_CONE_COS = -0.259;   // cos(105°). Player is "behind" enemy when
                                    // dot(enemyForward, enemy→player) < this.
                                    // Per the locked design call: 150° back cone
                                    // = ±75° from dead-rear. cos(180°−75°) =
                                    // cos(105°) = -0.259. Generous to player
                                    // without trivializing — they still have to
                                    // clear the side arcs into true rear.
// Player-from-enemy facing test. Returns true if the player is in the
// enemy's rear arc per BACKSTAB_CONE_COS. Uses combatYaw (stored facing
// frozen during attacks, live during idle) rather than the visual mesh
// rotation, which always lookAt's the player.
function isPlayerBehind(e){
  if(typeof e.combatYaw !== 'number') return false; // no stored facing yet
  // Enemy's forward direction in world XZ.
  const fX = Math.sin(e.combatYaw);
  const fZ = Math.cos(e.combatYaw);
  // Vector from enemy to player, normalized in XZ.
  const dx = px - e.x;
  const dz = pz - e.z;
  const dist = Math.hypot(dx, dz) || 1;
  const nx = dx / dist;
  const nz = dz / dist;
  // Dot product: 1 = directly in front, -1 = directly behind.
  const dot = fX * nx + fZ * nz;
  return dot < BACKSTAB_CONE_COS;
}
// Returns the backstab multiplier to apply to the given enemy. Returns 1.0
// (no bonus) when the enemy is excluded, the player isn't behind the enemy
// per its combatYaw, or no eligible state. Otherwise returns the dagger or
// other-weapon multiplier.
function applyBackstab(e){
  if(!e) return 1.0;
  // Exclusion list — bosses and slimes don't have a stable "back," dormant
  // enemies already get a dormant ×2 multiplier we don't want to compound,
  // ranged enemies don't enter the telegraph state that gives backstab a
  // window (revisit in Bow session).
  if(e.isBoss) return 1.0;
  if(e.dormant) return 1.0;
  if(e.ranged) return 1.0;
  if(enemyPostureFamily(e) === 'slime') return 1.0;
  // Positional check — is the player actually behind the enemy?
  if(!isPlayerBehind(e)) return 1.0;
  // Weapon type — daggers are the dedicated backstab weapon. We check
  // weaponShape (the authoritative field; pierce-type covers daggers but
  // could theoretically apply to future spears, so shape is the right gate).
  if(EQ.weapon && EQ.weapon.weaponShape === 'dagger') return BACKSTAB_DAGGER_MULT * shadowHandMult(); /* S1001 — Shadow's hand */
  // Non-dagger weapon (or bare hand) — the other-weapon bonus still applies
  // to reward positioning on swords/maces. Bare hand (no EQ.weapon) still
  // counts — you snuck up on them, you get the bonus.
  return BACKSTAB_OTHER_MULT * shadowHandMult();
}
// v71 — Shieldbearer frontal block. A raised guard (shieldUp:true) reduces
// FRONTAL melee damage to this fraction until the guard is broken. Flanking /
// rear-cone hits bypass it entirely (the player is behind → no block), so the
// v63 positional system is the alternative answer to a power-attack guard break.
const SHIELDBEARER_FRONT_BLOCK = 0.35;  // frontal hits do 35% until guard breaks
// Returns the damage multiplier a shielded enemy imposes on an incoming melee
// hit. 1.0 (no reduction) unless the enemy currently has shieldUp AND the hit
// is from the front (player not in the rear cone). Power attacks never reach
// here — they branch to the force-break path before damage resolves.
function shieldFrontMult(e){
  if(!e || !e.shieldUp) return 1.0;
  if(isPlayerBehind(e)) return 1.0;   // flanked — shield doesn't cover the back
  return SHIELDBEARER_FRONT_BLOCK;
}
// ── SNEAK SYSTEM (Combat Redesign Session 2 — Stealth Approach) ───────
// Sneak is a movement state toggled with Ctrl. While active:
//   1. Enemy detection radius is multiplied by _sneakDetectMult() — base
//      0.7 (30% reduction) with -1% per Finesse point. At Finesse 0 = 0.7×;
//      at Finesse 10 = 0.6× (40% reduction). Conservative scaling keeps the
//      baseline useful without making high-Finesse builds invisible.
//   2. Movement speed is multiplied by SNEAK_MOVE_MULT (0.7×). A gentle
//      penalty — sneaking is slightly slower walking, not a crawl.
//   3. The HUD shows a "SNEAKING" indicator (bottom-left) and a subtle
//      dark vignette fades in around the screen edges.
//
// Sneak STACKS multiplicatively with the existing detectReduce potion buff
// (Muirfhear Shroud at 0.70×). At Finesse 10 with the potion active, total
// detection multiplier is 0.6 × 0.70 = 0.42× — substantial stealth synergy.
//
// Toggle (not hold) because sneak is a sustained movement state, not an
// instantaneous action. Ctrl press flips _sneaking; persists through
// inventory/dialog. Excluded from input handling while modals are open.
//
// Design note: sneak does NOT break stealth automatically on attack. A
// successful backstab from sneak alerts enemies normally via their post-
// damage alert flag — the player gets ONE big hit, then combat begins.
// Sneaking during active combat still reduces detection radius for
// re-detection windows but doesn't make alert enemies forget the player.
const SNEAK_DETECT_BASE = 0.7;        // base sneak detection multiplier
const SNEAK_DETECT_PER_FINESSE = 0.01;// each Finesse point reduces by this
const SNEAK_MOVE_MULT = 0.7;          // movement speed multiplier while sneaking
// v63 — Vision cone + hearing. Detection is now directional: enemies see in
// a forward arc (150° total, 75° each side of their combatYaw) AND have a
// small omnidirectional "hearing" radius. The player can sneak behind an
// enemy at sight-detection ranges and not be seen; getting within 1.5u
// alerts regardless of facing (you brushed past them). Together with the
// existing LOS check (walls block sight in both zone + dungeon), this
// makes flanking and stealth approach actually viable.
// cos(VISION_CONE_HALF) is the dot-product threshold; 75° → cos = 0.259.
// Player is "in vision cone" when dot(forward, toPlayer) > VISION_CONE_COS.
const VISION_CONE_COS = 0.259;        // cos(75°) — half-angle of vision cone
const HEARING_RADIUS = 0.9;           // omnidirectional detection radius, metres centre to centre (S1035, F2b: two bodies touch at 0.6, so 0.5 let you stand inside a guard unheard)
// S634 — Michael's A on #190: a foe hears you walk at 3 units, sneak at 1, in any direction; standing still you are heard
// only at HEARING_RADIUS, as before. _pStep is set by the loop's movement each frame (90-main.js).
const HEARING_WALK = 3, HEARING_SNEAK = 1;
let _pStep = false;
// S2211 — Michael's B on #1511: rain and snow cover your steps outdoors (wxHearScale, 86-world-crime.js): walking 2 m in rain or snow,
// 1.5 m in a storm, heavy rain or a blizzard; sneaking never under the still HEARING_RADIUS
// S2735 — and the ground's (groundHear, 50-travel.js; the place-sound sheet's third session): walk 3 × g × w, sneak max(0.9, 1 × g × w),
// g 0.8 on grass, sand and snow, 1 on earth and mud, 1.15 on stone and wood, 1.3 on gravel and in the shallows. Noisy hobnails keep 4 and 1.5
function hearingRadius(){if(!_pStep)return HEARING_RADIUS;const w=(typeof wxHearScale==='function')?wxHearScale():1;
  const nl=typeof hobnailNoisy==='function'&&hobnailNoisy(); /* S2477 — hobnails on stone and planks */
  if(nl)return _sneaking?Math.max(HEARING_RADIUS,HOBNAIL.sneak*w):HOBNAIL.walk*w;
  const g=typeof groundHear==='function'?groundHear():1;
  return _sneaking?Math.max(HEARING_RADIUS,HEARING_SNEAK*g*w):HEARING_WALK*g*w;}
// Directional detection predicate. Returns true if the enemy can detect
// the player given current distance, sneak state, and facing. Detection
// fires when EITHER:
//   1. Distance < HEARING_RADIUS (omnidirectional; you brushed past them)
//   2. Distance < sightRadius AND player is in forward vision cone
// sightRadius is passed in (different for zone vs dungeon — 9u vs 3.5u
// historically) and is modulated by both detectReduce buffs and sneak.
// LOS is NOT checked here — caller does that with its own solid function.
// Uses e.combatYaw which is the canonical facing field (frozen during
// attacks, live during idle alert, randomized at spawn for unaware enemies).
function canSeePlayer(e, dist, baseSightRadius){
  if(typeof wxSightCap === 'function') baseSightRadius = Math.min(baseSightRadius, wxSightCap()); /* S1420 — the weather's sight (#679 C) */
  const sightMult = _buffMult('detectReduce', 1) * _sneakDetectMult();
  const sightRadius = baseSightRadius * sightMult;
  // Hearing: omnidirectional, NOT modulated by sneak. The player is
  // literally next to them — facing irrelevant. This is the "you can't
  // sneak through someone" guarantee.
  if(dist < hearingRadius()) return true;
  // Sight: requires distance AND forward cone. If combatYaw isn't set
  // (shouldn't happen post-spawn-init, but defensive), fall back to
  // omnidirectional at the sight radius.
  if(dist >= sightRadius){ if(_sneaking&&dist<baseSightRadius) _stealthNearT=performance.now(); return false; } /* S941 — inside its range, unseen: Stealth */
  if(typeof e.combatYaw !== 'number') return true;
  const fX = Math.sin(e.combatYaw);
  const fZ = Math.cos(e.combatYaw);
  const dx = px - e.x, dz = pz - e.z;
  const nx = dx / dist, nz = dz / dist;
  const dot = fX * nx + fZ * nz;
  if(dot > VISION_CONE_COS) return true;
  if(_sneaking) _stealthNearT=performance.now();
  return false;
}
// v63 — Crouch visuals. Eye height lowers from EYE_STAND (0.92) to EYE_CROUCH
// (0.60) while sneaking, smoothed via exponential lerp at CROUCH_LERP_RATE.
// Rate ≈ 10 gives ~95% completion in 0.30s (weighted-but-responsive transition).
// Headbob is halved while sneaking via SNEAK_BOB_MULT — subtler movement
// completes the body-state visual without needing skeletal animation.
// S880 (F2a): in metres, from SCALE (07-scale.js); they were 0.92 and 0.60 when a person stood 1.1 high
const EYE_STAND = SCALE.EYE_STAND;    // standing eye height, 1.65
const EYE_CROUCH = SCALE.EYE_CROUCH;  // crouched eye height, 1.1
const CROUCH_LERP_RATE = 10;          // exponential lerp k for camera height
const SNEAK_BOB_MULT = 0.5;           // headbob amplitude multiplier while sneaking
let _sneaking = false;                // sneak state — toggled by Ctrl
let _eyeHeightCur = EYE_STAND;        // smoothed current eye height (lerps each frame)
// Combined sneak detection multiplier. Returns 1.0 when not sneaking
// (no effect on detection); otherwise base minus Finesse scaling, clamped
// to a floor of 0.25 so even very high Finesse doesn't go to zero.
function _sneakDetectMult(){
  if(!_sneaking) return 1.0;
  const fin = attrEff('finesse');
  const mult = SNEAK_DETECT_BASE - SNEAK_DETECT_PER_FINESSE * fin;
  return inTheDarkMult()*Math.max(0.25, mult)*(1-.4*skillLv('stealth')/100)*((typeof cloakOn==='function'&&cloakOn('hood'))?.95:1)*(1-.03*(typeof linePieces==='function'?linePieces('light'):0)); // S552 — the dark hood; S564 — 3% a light piece worn
}
// Toggle sneak. Called from the Ctrl keydown handler. No-ops if a modal
// is open (handler-level guard handles that, but defensive here too).
function toggleSneak(){
  _sneaking = !_sneaking;
  // Drive the HUD vignette + indicator. Defensive guards in case DOM
  // isn't loaded yet (shouldn't happen post-boot, but cheap).
  const _vig = document.getElementById('sneakVignette');
  const _ind = document.getElementById('sneakInd');
  if(_vig) _vig.classList.toggle('on', _sneaking);
  if(_ind) _ind.style.display = _sneaking ? 'block' : 'none';
  if(_sneaking){
    showMsg('Sneaking', '#aaccaa');
    // Sound cue: a soft fabric/cloth shift — reuse footstep with quiet params.
    if(typeof sfxNoise === 'function') sfxNoise(0.04, 1, 1, 0.08, 280);
  } else {
    showMsg('Walking', '#888');
  }
}
// ── POWER ATTACK SYSTEM (v62) ───────────────────────────────
// Skyrim-style click-and-hold. Hold LMB past the threshold → power attack on release.
// Release before threshold → normal attack. Per Session 47 design pivot, this REPLACES
// the original `combat_redesign.md` three-stance system. The two combat tools that
// system was offering map cleanly elsewhere: backstab × 2.5 becomes the dagger
// weapon-type-native bonus in Session 2; anti-shield becomes the power-attack rule.
// v62.5 — Threshold raised from 0.35 → 0.5 after playtest found that swing-while-
// moving clicks were crossing the original threshold incidentally. 0.5s reads
// as "I'm holding deliberately" without being so long that intentional power
// attacks feel sluggish. Sits in the Skyrim/Soulslike range (~0.4-0.5s).
const POWER_CHARGE_THRESHOLD = 0.5;   // seconds LMB must be held to arm a power attack
const POWER_DMG_MULT = 1.8;           // damage multiplier on a power-attack hit
const POWER_STAM_MULT = 2.0;          // stamina cost multiplier vs a normal swing
const POWER_MOVE_MULT = 0.4;          // movement speed multiplier while charging
const POWER_SWING_T = 0.65;           // swingT for the longer, heavier power swing arc (v65.5: bumped from 0.55 alongside normal 0.38→0.50; threshold check stays robust)
// v65.7 — ANIM_PARAMS: live-tunable animation parameter object. Exposes every
// magnitude, target, and phase boundary used by the swing and block tweens so
// the in-game debug panel (toggled with backtick) can mutate them at runtime.
// The render loop reads from this object each frame; sliders in the panel write
// to it. NOT serialized to save — this is purely a development/tuning surface.
// When values feel right, dump via panel's "Copy values" button and bake into
// the defaults below in a follow-up commit.
//
// Conventions:
//   - posX/posY in viewmodel-space units (rest pose is ~0.28, -0.28, -0.55)
//   - rotX/rotY/rotZ in radians
//   - Phase boundaries in [0, 1] progress through a swing
//   - antX/antY = anticipation offset (where weapon moves DURING windup)
//   - tgtX/tgtY/tgtZ/tgtPitch = swing extreme target pose
//
// Variant codes used by swing.variantLock: -1 = random (default), 0 = UR→LL,
//   1 = UL→LR, 2 = overhead chop.
const ANIM_PARAMS = {
  swing: {
    // Phase boundaries (progress 0→1)
    // v65.8: tuned values. holdEnd < sweepEnd intentionally — produces a
    // "long windup, fast snap, then drift back" curve that feels punchier
    // than the canonical hold-then-settle.
    antEnd:    0.44,
    sweepEnd:  0.79,
    holdEnd:   0.60,
    // Swing durations
    normalDur: 0.55,
    powerDur:  0.46,
    // v66.1 — Impact sync. Damage + swing audio fire when swing progress p
    // crosses impactPoint (not at click). 0.55 sits just before the visual
    // sweepEnd (0.79) — the blade is most of the way to its target pose, and
    // audio/damage landing a hair early reads as "on time" to the ear. Tunable
    // live via the debug panel.
    impactPoint: 0.55,
    // v66.1 — Weight→speed scaling. swingDur and atkCd both scale by
    // factor = clamp(weightA + weightB*weapon.weight, weightMin, weightMax).
    // Calibrated so a Sword (weight 3) = 1.0× (the unchanged baseline):
    //   weightA + weightB*3 = 1.0. Dagger(1.5)≈0.84×, Hammer(7)=1.40× (capped).
    // Partial scaling — bounded so daggers don't blur and hammers don't freeze.
    weightA:   0.67,
    weightB:   0.11,
    weightMin: 0.72,
    weightMax: 1.40,
    // Variant 0: UR→LL diagonal slash. v65.8 tuned.
    v0_antX:    0.50, v0_antY: -0.08,
    v0_tgtX:   -2.00, v0_tgtY: -0.46, v0_tgtZ:  1.25, v0_tgtPitch: -2.20,
    // Variant 1: UL→LR diagonal slash. v65.8 tuned (mirror with own feel).
    v1_antX:   -1.00, v1_antY:  0.19,
    v1_tgtX:    2.00, v1_tgtY: -0.06, v1_tgtZ:  0,    v1_tgtPitch: -2.80,
    // Variant 2: overhead chop. v65.8 tuned.
    v2_antX:   -0.02, v2_antY:  0.50,
    v2_tgtX:    0.02, v2_tgtY: -1.48, v2_tgtZ:  1.30, v2_tgtPitch: -2.75,
    // v65.8 — Z push. Pushes the weapon AWAY from the camera during the
    // sweep+hold phases so it doesn't visually collide with the player's
    // shield/body. Negative = further from camera (deeper into scene).
    // Eases in during sweep, holds through hold phase, eases out during settle.
    // Anticipation has no push — windup happens at rest depth.
    swingPushZ: -1.00,
    // Variant chances — explicit weights for V0/V1/V2. Normalized at runtime,
    // so absolute values don't matter, only ratios. v65.9: V2 promoted from
    // implicit remainder to explicit weight so overhead chops can fire on
    // normal swings (previous "1, 1" defaults gave V2 zero weight). Default
    // 1, 1, 0.2 → roughly 45/45/9 V0/V1/V2.
    v0_chance: 1.00,
    v1_chance: 1.00,
    v2_chance: 0.20,
    // Variant override: -1 = random, 0/1/2 = locked to that variant.
    // Wins over power-attack binding — useful for debug/tuning sessions.
    variantLock: -1,
    // v65.9 — Power-attack variant binding. Power attacks default to the
    // big committed variant for the weapon class:
    //   1H weapons → V0 (UR→LL slash, the heaviest tuned committed swing)
    //   2H weapons → V2 (overhead chop, the natural heavy-weapon power feel)
    // -1 = no bind (use random weights instead). variantLock takes precedence
    // over both — if a developer locks V1 in the panel for tuning, power
    // attacks honor that lock rather than overriding it.
    powerVariant1H: 0,
    powerVariant2H: 2,
  },
  block: {
    // Position targets per weapon class. v65.8 tuned.
    posX_1h:  0.21, posX_2h:  0.40, posX_bow: -0.05,
    posY_1h: -0.05, posY_2h: -0.08, posY_bow: -0.10,
    posZ_1h: -0.50, posZ_2h: -0.55, posZ_bow: -0.50,
    // Rotation targets per weapon class (radians). v65.8 tuned.
    rotX_1h:  0,    rotX_2h: -0.05, rotX_bow:  0.25,
    rotY_1h:  0,    rotY_2h:  0,    rotY_bow:  0,
    rotZ_1h:  1.55, rotZ_2h:  1.50, rotZ_bow:  1.50,
  },
};
// v66.1 — Weapon weight → swing-speed factor. Drives BOTH swing animation
// duration and attack cooldown so they stay locked (a slow weapon animates
// slow AND can't be re-swung until the slow animation would finish). Bare hand
// (no weapon) uses weight 2. Returns a clamped multiplier; Sword (w3) = 1.0.
function _weaponSwingFactor(){
  const _SP = ANIM_PARAMS.swing;
  const w = (EQ.weapon && EQ.weapon.weight) || FISTS.weight;
  return Math.min(_SP.weightMax, Math.max(_SP.weightMin, _SP.weightA + _SP.weightB * w)) / _buffMult('atkSpeed', 1);
}
// v66.1 — Pending melee strike. Set by attack()/attackZoneEnemies() at click;
// fired by the swing render loop when progress crosses ANIM_PARAMS.swing
// .impactPoint. Decouples the visual swing from the damage+audio moment so the
// hit lands when the blade visually arrives, not at the instant of the click.
// resolveFn gathers candidates AND resolves damage at fire time (impact-gather
// per design decision — an enemy that walked into range during the windup is
// hit; one that left is not). isPow carried so the impact resolution knows
// whether to run power-attack rules.
let _pendingStrike = null;
// v62.8 — Power attacks now run a windup → swing sequence instead of firing
// hit detection immediately on release. POWER_WINDUP_DELAY is the time between
// the LMB-release moment and the swing-tween + hit-check actually firing.
// Sequenced with LUNGE_DURATION (0.4): lunge carries player 0→0.4s, swing
// fires at 0.30s, hit lands at swing peak ~0.575s. Net effect: the player
// rushes in during 0-0.3s with the sword still in the cocked pose, the
// strike connects at the end of the lunge instead of at the start. Earlier
// v62.7 behaviour (swing immediately, lunge after) felt mechanically wrong —
// stamina was paid up front but the blade was waving uselessly while the
// lunge closed the gap. POWER_ATK_CD_MULT bumped 1.4 → 1.7 to cover the
// extended commitment cycle (windup 0.30 + swing 0.55 = 0.85s end-to-end).
const POWER_WINDUP_DELAY = 0.30;      // seconds between release and swing firing
const POWER_ATK_CD_MULT = 1.7;        // attack cooldown multiplier after a power hit
// v64 — Bow / arrow constants. Bows use the same LMB-hold input grammar as
// power attacks but route to a draw-and-release path instead. Mousedown
// branches on EQ.weapon weaponShape: 'bow' → start draw; else → power-charge.
// See _isBowEquipped() and the mousedown handler. Two-handed flag on
// WEAPON_TYPES (twoHand:true) triggers _clearOffhandForTwoHander() at equip
// time — same hook claymores will reuse in the two-hander ship.
const BOW_DRAW_MIN = 0.25;            // seconds of minimum draw before release fires an arrow
const BOW_DRAW_MAX = 1.10;            // seconds at which draw is fully maxed
const BOW_DAMAGE_MULT_MIN = 0.45;     // damage multiplier at BOW_DRAW_MIN (releasing early = weak)
const BOW_DAMAGE_MULT_MAX = 1.40;     // damage multiplier at BOW_DRAW_MAX (full draw = punchy)
const BOW_STAM_DRAIN_PER_SEC = 8;     // stamina drained per second while holding draw
const BOW_RELEASE_STAM_COST = 6;      // flat stamina paid at release on top of drain
const ARROW_SPEED = 28;               // u/s arrow flight speed at FULL draw (was uniform pre-v64.1)
// S1549 — Bowyer's two bows (Michael's A on #851): a bow's kind is `bowKind` on the item, none for the plain bow. The draw
// runs on the plain bow's clock (`_bowDrawT` to BOW_DRAW_MAX, so the hands, the string and the strength read as before),
// filled at BOW_DRAW_MAX/draw of its pace (bowDrawRate); the full draw's multiplier, the arrow's speed and the stamina held
// are the kind's. A war bow is drawn at a potion's walk, with no sprint (warBowDrawn: commitMoveMult and the loop's sprint).
const BOW_KINDS={
  bow:    {name:'Bow',     draw:1.10,mult:1.40,speed:28,stam:8, weight:3,  planks:2},
  longbow:{name:'Longbow', draw:1.40,mult:1.70,speed:33,stam:10,weight:3.5,planks:3},
  warbow: {name:'War Bow', draw:1.80,mult:2.00,speed:36,stam:14,weight:4.5,planks:3,walk:true}};
function bowKindOf(w){return BOW_KINDS[w&&w.bowKind]||BOW_KINDS.bow;}
function bowNow(){return bowKindOf(EQ.weapon);}
function warBowDrawn(){return _bowDrawing&&!!bowNow().walk;}
// S2402 — Michael's A on #1748: an arrow flies until it lands, up to 8 s (the butts' BUTT_FLIGHT), not 2.2 s; reach is the bow's,
// the drop's and your aim's, and Long eye's half drop past 50 m now carries it farther. Damage, drop, wind and speed unchanged.
const ARROW_LIFE = 8;                 // seconds before an arrow still in the air despawns
const ARROW_HIT_RADIUS = 0.55;        // arrow-vs-enemy collision radius (matches spell orbs)
// v64.1 — Arrow speed also scales with draw strength. Mirrors the damage
// spread (BOW_DAMAGE_MULT_MIN/MAX): a weak shot is both weaker AND slower,
// reading as a low-energy release; a full draw is fast and punchy. Speed
// multiplier interpolates ARROW_SPEED_MULT_MIN → ARROW_SPEED_MULT_MAX over
// strength 0..1, then multiplied with ARROW_SPEED. Min is intentionally not
// as low as the damage min — even a weak arrow needs to feel like it left
// the bow with intent; a 28% speed arrow would just lob and feel broken.
const ARROW_SPEED_MULT_MIN = 0.55;    // speed multiplier at BOW_DRAW_MIN release
const ARROW_SPEED_MULT_MAX = 1.0;     // speed multiplier at BOW_DRAW_MAX release
// v64.2 — Arrow gravity. Low value (4 u/s²) so close-range shots feel
// point-and-click but long-range shots demonstrably arc. Real-world gravity
// ≈ 9.8 m/s². At 4 u/s² and ARROW_SPEED 28, a flat shot drops ~0.5u over a
// 1-second flight (~28u horizontal range) — barely visible at melee range,
// clearly visible at distance. Weak draws fly slower so they arc more for
// the same range (emergent skill gradient).
const ARROW_GRAVITY = 4.0;            // u/s² downward acceleration on in-flight arrows
// S1028 — the aim's sway, Michael's A on DECISION #369. A full draw held past 1 s starts to drift: the arrow leaves up to
// 2° off the crosshair, the drift growing over the next 2 s, and the bow in hand wobbles with it. Steady (Bow 25) holds the
// aim true for the first 3 s of a full draw. The hold is counted on the draw's own clock (`_bowFullS`, the loop's step, as
// `_bowDrawT` is), and the drift is a smooth figure in yaw and pitch whose size never passes the amplitude, so the same
// hold always leaves the same way.
const BOW_SWAY_AFTER=1,BOW_SWAY_STEADY=3,BOW_SWAY_GROW=2,BOW_SWAY_MAX=2*Math.PI/180;
let _bowFullS=-1;
function bowSwayAmp(){if(_bowFullS<0)return 0;const grace=perk('bow',25)?BOW_SWAY_STEADY:BOW_SWAY_AFTER;
  return BOW_SWAY_MAX*Math.max(0,Math.min(1,(_bowFullS-grace)/BOW_SWAY_GROW));}
function bowSway(){const A=bowSwayAmp();if(!A)return {yaw:0,pitch:0,amp:0};const t=_bowFullS;
  return {yaw:A*.8*Math.sin(2*Math.PI*.55*t),pitch:A*.6*Math.sin(2*Math.PI*.8*t+1.1),amp:A};}
// v64.2 — Stuck arrows persist for STUCK_ARROW_LIFE seconds after landing.
// Stuck-in-enemy arrows are reparented to the enemy body mesh so they
// follow movement. When the enemy dies, killE/killZoneEnemy removes the
// body mesh which takes parented arrows with it (despawn-with-corpse).
const STUCK_ARROW_LIFE = 30;          // seconds a planted arrow remains visible
const FIRE_ARROW_SPENT = 1;         // S2780 — a fire arrow burns out a second after it lands (ranged by job: spent on landing)
// v64.2 — Per-frame arrow motion helper. Called from both projectile loops
// (tickZoneBalls and the dungeon BALLS loop). Handles three states:
//
//   'flying'      — apply gravity + motion, update orientation, check
//                   geometry-stick. Caller should then run enemy-hit logic.
//   'stuck-geom'  — arrow planted in a wall/floor/terrain. Just count down
//                   its stuckLife; despawn at zero. Caller should skip
//                   enemy-collision check. Returns 'flying' once stuck so
//                   the caller knows whether to look for enemies.
//   'stuck-enemy' — arrow attached to an enemy body mesh. Tick down its
//                   stuckLife; despawn at zero. Caller should skip
//                   everything else.
//   'expired'     — arrow's lifetime exceeded (whether in-flight life or
//                   stuck life). Caller should remove from scene + array.
//
// Returns the arrow's NEW state after the tick. The caller decides what to
// do based on the return value:
//   - 'expired'     → remove arrow from scene + ZB/BALLS, continue
//   - 'stuck-geom'  → leave alone (it's been planted), continue (no enemy check)
//   - 'stuck-enemy' → leave alone (parented to enemy), continue
//   - 'flying'      → run enemy collision check next
//
// The geometry-stick detection uses dSolid() for dungeons and a combined
// wall+terrain check for overworld. Both are existing helpers.
function tickArrowMotion(arrow, dt, isOW){
  const ud = arrow.userData;
  // ── STUCK PATHS — tick down lifetime and bail ─────────────────
  if(ud.stuck){
    ud.stuckLife -= dt;
    if(ud.stuckLife <= 0) return 'expired';
    return ud.stuckType; // 'stuck-geom' or 'stuck-enemy', stable across frames
  }
  // ── FLIGHT PATH ───────────────────────────────────────────────
  // Lifetime countdown for in-flight arrows (separate from stuckLife).
  ud.life -= dt;
  if(ud.life <= 0) return 'expired';
  // Apply gravity to vy (in-place; vy on the userData is the live velocity).
  ud.vy = (ud.vy || 0) - arrowGravity(arrow) * dt; /* S982 — Long eye halves it past 50 m */
  // S2216 — Michael's B on #1511: the wind carries it across its flight in the open (arrowWindAcc, 86-world-crime.js); Long eye halves it
  if(isOW && typeof arrowWindAcc === 'function'){ const wa = arrowWindAcc(ud.vx, ud.vz, ud.longEye ? .5 : 1); if(wa){ ud.vx += wa.x * dt; ud.vz += wa.z * dt; } }
  // Sub-step motion to catch fast arrows through thin walls. ARROW_SPEED 28
  // × dt 0.016 ≈ 0.45u per frame; tile walls are 1.0u thick so single-step
  // is normally fine, but a 60fps drop or a fast-moving arrow could tunnel.
  // 3 sub-steps brings the per-step distance to ~0.15u — safely below any
  // wall thickness. The geometry check runs after each sub-step.
  const STEPS = 3;
  const sdt = dt / STEPS;
  let stuckThisFrame = false;
  for(let s = 0; s < STEPS && !stuckThisFrame; s++){
    const ox = arrow.position.x, oy = arrow.position.y, oz = arrow.position.z;
    arrow.position.x += ud.vx * sdt;
    arrow.position.y += ud.vy * sdt;
    arrow.position.z += ud.vz * sdt;
    // Re-apply gravity proportionally to each sub-step is NOT done here —
    // it was already applied once for the whole frame above. Sub-stepping
    // for collision detection only; the velocity change is per-frame.
    //
    // Geometry-stick check. Two cases:
    //   1. Hit a wall (overworld zone solid or dungeon dSolid)
    //   2. Hit the ground (overworld terrain or dungeon floor Y)
    if(isOW){
      if(ud.butt && typeof buttsCross === 'function' && buttsCross(arrow, ud.vx * sdt, ud.vy * sdt, ud.vz * sdt)){ stuckThisFrame = true; break; } /* S2314 — Riverfair's butts: the arrow in the face */
      if(currentZoneSolid(arrow.position.x, arrow.position.z)){
        // Hit a wall. Back the arrow up a fraction so it visually plants
        // ON the wall surface rather than inside the geometry.
        if(ud.bowName && typeof arrowLandSurfaceOW === 'function') ud.landOn = arrowLandSurfaceOW(arrow.position.x, arrow.position.y, arrow.position.z, ud.vx, ud.vz, true); /* S2953 — what it struck, for the noise */
        arrow.position.x -= ud.vx * sdt * 0.5;
        arrow.position.z -= ud.vz * sdt * 0.5;
        stuckThisFrame = true;
        break;
      }
      const gy = activeTerrainH(arrow.position.x, arrow.position.z);
      if(arrow.position.y <= gy){
        // Hit ground. Plant the arrow at the terrain surface, angled
        // downward (the velocity vector at impact already points down so
        // the orientation update below will pose it naturally).
        arrow.position.y = gy + 0.02;
        stuckThisFrame = true;
        break;
      }
    } else {
      if(ud.bowName && typeof arrowRopeCut === 'function') arrowRopeCut(arrow, ox, oy, oz); /* S2791 — through a fort chandelier's rope: it falls */
      if(dSolid(arrow.position.x, arrow.position.z)){
        arrow.position.x -= ud.vx * sdt * 0.5;
        arrow.position.z -= ud.vz * sdt * 0.5;
        stuckThisFrame = true;
        break;
      }
      const gy = (currentFloor === 2 ? FLOOR2_Y : 0);
      /* S2402 — an arrow now lives 8 s: one loosed high plants in the roof over it (dCeil, a gate's vault to 50 m), not through it */
      const cy = gy + (typeof dCeil === 'function' ? dCeil(arrow.position.x, arrow.position.z) : FLOOR_HEIGHT) - .05;
      if(arrow.position.y >= cy){ arrow.position.y = cy; stuckThisFrame = true; break; }
      if(arrow.position.y <= gy){
        arrow.position.y = gy + 0.02;
        stuckThisFrame = true;
        break;
      }
    }
  }
  // ── Orientation update — arrow always points along its velocity vector ──
  // Without this, gravity makes the arrow descend while staying horizontal,
  // which reads "broken." Recompute yaw + pitch from the live velocity each
  // frame so the arrow nose tracks the arc properly.
  const spdNow = Math.hypot(ud.vx, ud.vy, ud.vz) || 1;
  arrow.rotation.y = Math.atan2(ud.vx, ud.vz);
  arrow.rotation.x = -Math.asin(Math.max(-1, Math.min(1, ud.vy / spdNow)));
  // ── Convert to stuck-geometry state if we hit something this frame ──
  if(stuckThisFrame){
    ud.stuck = true;
    ud.stuckType = 'stuck-geom';
    ud.stuckLife = STUCK_ARROW_LIFE;
    if(ud.bowName && typeof arrowNoise === 'function') arrowNoise(arrow.position.x, arrow.position.z, isOW, isOW ? (ud.landOn || (typeof arrowLandSurfaceOW === 'function' ? arrowLandSurfaceOW(arrow.position.x, arrow.position.y, arrow.position.z, 0, 0, false) : 'earth')) : undefined); /* S2781 — your arrow's landing draws a foe to look; S2953 — by what it landed in */
    if(ud.arrowHead === 'fire'){ ud.stuckLife = FIRE_ARROW_SPENT; if(!isOW && typeof arrowFireThing === 'function') arrowFireThing(arrow); } /* S2780 — a fire arrow is spent on landing, and fires the gate's thing it lands in */
    // Zero out velocity so any future code that reads it gets a sane value.
    ud.vx = 0; ud.vy = 0; ud.vz = 0;
    return 'stuck-geom';
  }
  return 'flying';
}
// v64.2 — Attach a flying arrow to an enemy body mesh on hit. Called from
// the arrow-vs-enemy hit branches in both projectile loops. Reparents the
// arrow to the enemy's body mesh so it follows movement/rotation. The
// arrow's WORLD position at impact must be converted to the enemy's LOCAL
// coordinate space; otherwise the arrow would snap to the enemy origin.
//
// Uses Three.js parent.worldToLocal() which handles the matrix inversion
// internally. Both the arrow and the body's world matrices must be up to
// date — call updateMatrixWorld(true) on the body first as a defense
// against parent transforms that haven't been baked yet.
function _stickArrowToEnemy(arrow, body, scene){
  if(!body){
    // No body mesh available — fall back to geometry-stick at current pos
    arrow.userData.stuck = true;
    arrow.userData.stuckType = 'stuck-geom';
    arrow.userData.stuckLife = STUCK_ARROW_LIFE;
    arrow.userData.vx = 0; arrow.userData.vy = 0; arrow.userData.vz = 0;
    return;
  }
  // Capture world transforms before reparenting.
  body.updateMatrixWorld(true);
  arrow.updateMatrixWorld(true);
  // Convert arrow's world position to the body's local space.
  const localPos = body.worldToLocal(arrow.position.clone());
  // Also convert the orientation: world rotation → local rotation. Easiest
  // way: compose matrices. Save world rotation as quaternion, then after
  // reparenting, compute the inverse of the body's world quaternion times
  // the saved world quaternion.
  const worldQuat = arrow.getWorldQuaternion(new THREE.Quaternion());
  const bodyWorldQuat = body.getWorldQuaternion(new THREE.Quaternion());
  const localQuat = bodyWorldQuat.invert().multiply(worldQuat);
  // Remove from current parent (scene) and attach to body.
  if(arrow.parent) arrow.parent.remove(arrow);
  body.add(arrow);
  arrow.position.copy(localPos);
  arrow.quaternion.copy(localQuat);
  // Mark stuck. Velocity zeroed since the arrow no longer flies.
  arrow.userData.stuck = true;
  arrow.userData.stuckType = 'stuck-enemy';
  arrow.userData.stuckLife = STUCK_ARROW_LIFE;
  arrow.userData.vx = 0; arrow.userData.vy = 0; arrow.userData.vz = 0;
}
// Finesse contribution to bow damage. Mirrors Might’s melee scaling but
// rebases on finesse. The bow build identity: Finesse is the primary stat.
// v80 S173: attributes are a small buff on damage, 1% a point (Michael, 27 Sep);
// the weapon, and later its skill, carries the damage. Might (melee), Finesse (bow)
// and Intelligence (spells) all read this.
const ATTR_DMG_PER_POINT = 0.01;
const BOW_FINESSE_DMG = ATTR_DMG_PER_POINT;
// S684 — the challenge (Michael's B on DECISION #208, Oblivion's and Skyrim's slider): five steps, Novice to Master, that change
// damage only. Your blows ×2, 1.5, 1, .75, .5 and the foes' ×.5, .75, 1, 1.5, 2; Adept (2) is the game as it was. The step is the
// world's (`worldState.challenge`, the world row), so in co-op the host's rules. A trap is not a foe and is not scaled.
const CHALLENGE_STEPS = ['Novice','Apprentice','Adept','Expert','Master'];
const CHALLENGE_DEALT = [2, 1.5, 1, .75, .5], CHALLENGE_TAKEN = [.5, .75, 1, 1.5, 2];
function challengeStep(){const n=typeof worldState!=='undefined'&&worldState?worldState.challenge:undefined;return Number.isInteger(n)&&n>=0&&n<=4?n:2;}
function challengeDealt(d){const m=CHALLENGE_DEALT[challengeStep()];return m===1||!(d>0)?d:Math.max(1,Math.round(d*m));}
function challengeTaken(d){const m=CHALLENGE_TAKEN[challengeStep()];return m===1||!(d>0)?d:Math.max(1,Math.round(d*m));}
// the named action (the co-op rules): the one way the step changes
function setChallenge(n){n=Math.round(+n);if(!(n>=0&&n<=4))return false;if(n===2)delete worldState.challenge;else worldState.challenge=n;return CHALLENGE_STEPS[n];}
// Family multipliers on posture max (brutes are sturdier, light enemies break faster).
// Resolved from enemy build-family field (`buildFn` for dungeon enemies; `shape` for
// zone enemies; bosses keyed on `bossId`). Default 1.0 covers anything unrecognised.
const POSTURE_FAMILY_MULT = {
  brute:1.5, golem:1.5, troll:1.5,
  humanoid:1.0, bandit:1.0, goblin:1.0, kobold:1.0, skeleton:1.0,
  wraith:0.9, phantom:0.9,
  slime:0.8, elemental:1.0, mimic:1.2,
  spider:0.7, wolf:0.8,
  faolchu:2.5 // boss — posture-break is meaningful but not trivial to achieve
};
// Resolve a family key for any enemy. buildFn (dungeon), shape (zone), bossId (boss).
function enemyPostureFamily(e){
  if(!e) return 'humanoid';
  if(e.bossId) return e.bossId; // 'faolchu'
  // Dungeon enemies carry buildFn on their EM def; zone enemies on shape. We don't
  // store buildFn on the spawned entity directly today, so fall back via name match
  // for the common cases. Bosses + slimes + zone-shape entries we can read directly.
  if(e.isWraith) return 'wraith';
  if(e.shape) return e.shape;          // zone enemy (wolf/spider/brute/humanoid)
  if(e.buildFn) return e.buildFn;      // future-proof if we start stamping it
  const n = (e.name||e.baseType||'').toLowerCase();
  if(n.includes('troll')||n.includes('golem')||n.includes('gargoyle')) return 'brute';
  if(n.includes('wraith')) return 'wraith';
  if(n.includes('phantom')) return 'phantom';
  if(n.includes('slime')) return 'slime';
  if(n.includes('elemental')) return 'elemental';
  if(n.includes('mimic')) return 'mimic';
  if(n.includes('spider')) return 'spider';
  if(n.includes('wolf')) return 'wolf';
  return 'humanoid';
}
// Compute and stamp the posture fields on an entity. Idempotent — defensive default
// for save-load on entries that don't have posture yet.
const ENEMY_POSTURE_FLOOR=19; /* S681 — Michael's A on #211: 19, so a normal war hammer swing (8 × 2.25 = 18) no longer breaks a Wolf at once (was 18, S663) */
function initPosture(e){
  if(!e) return;
  if(typeof e.posture==='number' && typeof e.maxPosture==='number') return; // already stamped
  const fam = enemyPostureFamily(e);
  const mult = POSTURE_FAMILY_MULT[fam] || 1.0;
  // Base posture = half maxHp scaled by family. Mirrors enemy HP scaling so high-HP
  // enemies are also sturdier on posture (doesn't reduce all fights to posture-spam
  // on tanks). The 0.5 coefficient keeps a typical enemy at ~4-6 normal hits to break
  // (e.g. 30 HP skeleton → 15 posture, floored to 18 / 8 drain → 3 hits; 80 HP troll → 60 → 8 hits).
  // The floor is 18 (Michael's A on DECISION #206): over a greatclub's 12, so no foe breaks to one normal swing.
  const baseHp = e.maxHp || e.hp || 30;
  e.maxPosture = Math.max(ENEMY_POSTURE_FLOOR, Math.round(baseHp * 0.5 * mult));
  e.posture = e.maxPosture;
  e.lastHitAt = 0;
}
// Is this entity currently in the global staggered[] list? Generalised lookup that
// works for any entity (enemy or future player). Cheap — staggered[] is rarely >2.
function isStaggered(target){
  if(!target) return false;
  for(let i=0;i<staggered.length;i++){ if(staggered[i].e===target) return true; }
  return false;
}
// S1333 — a foe that dies staggered is dropped from staggered[] where it dies (killE, killZoneEnemy), and each foe tick
// sweeps out any dead or removed one left by another death (a guard stood down, a duel's end): the ticks return at e.dead
// before the stagger countdown, so nothing else ever drops it (QA, S1332: 11 dead entries after ten fights).
function unstagger(e){for(let i=staggered.length-1;i>=0;i--)if(staggered[i].e===e)staggered.splice(i,1);}
function staggerSweep(){for(let i=staggered.length-1;i>=0;i--){const q=staggered[i].e;if(!q||q.dead)staggered.splice(i,1);}}
// Drain posture from any entity. Returns true if this drain broke posture (caller
// can fire stagger feedback). Generalised so future player-stagger ship just adds
// a posture field to the player and calls this same function.
function applyPostureDamage(target, amount, now){
  if(!target || typeof target.posture!=='number') return false;
  // Already staggered? Don't break twice. Refresh the regen-delay clock so posture
  // can't instantly start regenning under sustained pressure, but don't re-stagger.
  if(isStaggered(target)) { target.lastHitAt = now; return false; }
  target.lastHitAt = now;
  if(typeof bossOpen==='function'&&bossOpen(target))amount*=BOSS_PHASES.openPosture; /* S2865 — a boss stands open after its rear: posture ×2 */
  target.posture = Math.max(0, target.posture - amount);
  if(target.posture <= 0){
    target._finUntil = now + POSTURE_BREAK_STUN;
    // Caller pushes to staggered[] and fires flash. Posture refills automatically
    // when the stagger entry expires (handled in the enemy tick — see tickPostureRegen
    // call site, which detects expired stagger and refills before regenning).
    return true;
  }
  return false;
}
// Regen tick — called per-frame in the enemy update path. Only ticks if the entity
// has a posture field, hasn't been hit recently, and isn't currently staggered.
// On stagger expiry, refills posture to max (recovery beat — you got staggered,
// you recover with a full posture pool, but you took the HP hits along the way).
// S431 — `now` is the loop's clock in ms (both enemy ticks pass it so); lastHitAt is stamped in seconds. The two were
// compared raw, so the 1.5 s delay never held: posture regenerated 5/s straight after every hit. A foe out of its
// stagger now refills at once, whoever is still hitting it (Session 47's rule, and the player's own in tickPlayerPosture).
function tickPostureRegen(target, dt, now){
  if(!target || typeof target.posture!=='number') return;
  if(isStaggered(target)) return;
  // Just out of a stagger (posture 0, no longer in staggered[]): the recovery beat, a full pool.
  if(target.posture <= 0){
    target.posture = target.maxPosture;
    return;
  }
  if(target.posture >= target.maxPosture) return;
  if(now/1000 - (target.lastHitAt||0) < POSTURE_REGEN_DELAY) return;
  target.posture = Math.min(target.maxPosture, target.posture + POSTURE_REGEN * dt);
}
/* ── Riding (Session 2989; Michael's A on #2371, docs/design/riding.md: "a horse for the road that grows by use") ──────────────────────
   This session is the page's first slice, the mounted mode and its gaits. Your beast is worldState.mount (the character's, as the page
   says: a friend arrives with their own horse): its kind, name, km ridden, health and where it stands (x, z, yaw, in the world). E within
   MOUNT_NEAR of it, facing it, mounts in 0.6 s; E dismounts in 0.4 s. Mounted, W and S step through the gaits (stand, walk, trot, canter:
   a tap each, the beast keeps the gait you leave it in), A and D turn it (the mouse turns it too), and Shift held at a canter gallops on the
   beast's own bar, MOUNT.stam, 100 drained at 8 a second (12.5 s), filled at a walk or standing by 10 and at a trot by 6, never at a canter;
   emptied, the gallop stops until Shift is pressed again. Your eye rides at 2.5 m. In the saddle you do not jump, roll, sneak, swing, guard,
   draw or cast (the page's A: no fighting from the saddle). Its distance counts into km (the stages are the page's last session). Through
   any door, into a gate or off the open world you are set down where you stand and the beast waits there. The ostler, the whistle, the
   ground and slopes, the blow in the saddle and the growth are the page's later sessions; mountGive(kind) gives a beast meanwhile. */
const MOUNT_KINDS={ /* the page's "By island" table; gallop in m/s, slope in degrees, bag in carry, hp the beast's health */
  gatelands:{name:'Gatelands horse',body:'Horse',scale:1.6,isle:'gatelands',price:250,gallop:12,slope:35,bag:40,hp:120},
  fjord:{name:'Fjord horse',body:'Grey Horse',scale:1.6,isle:'mark',price:220,gallop:11,slope:40,bag:40,hp:120},
  reindeer:{name:'Reindeer',body:'Reindeer',isle:'mark',price:180,gallop:10.5,slope:42,bag:25,hp:120},
  mule:{name:'Mule',body:'Mule',scale:1.44,isle:'aurenne',price:120,gallop:9,slope:42,bag:80,hp:100},
  camel:{name:'Camel',body:'Camel',isle:'aurenne',price:300,gallop:10.5,slope:30,bag:100,hp:140}};
const MOUNT_GAITS=[{w:'Standing',v:0,st:10},{w:'Walk',v:1.7,st:10},{w:'Trot',v:4.0,st:6},{w:'Canter',v:7.5,st:0}]; /* the gallop: the kind's speed, −8 a second */
const MOUNT_EYE=2.5,MOUNT_NEAR=2.5,MOUNT_UP=.6,MOUNT_DOWN=.4,MOUNT_DRAIN=8,MOUNT_TURN=1.6; /* turn: rad a second on A or D */
const MOUNT={on:false,t:0,tr:null,gait:0,gallop:false,stam:100,shiftHeld:false,wHeld:false,sHeld:false,g:null,rig:null,builtFor:null};
function mountRec(){return (typeof worldState!=='undefined'&&worldState&&worldState.mount&&MOUNT_KINDS[worldState.mount.kind])?worldState.mount:null;}
function mountRiding(){return MOUNT.on||MOUNT.tr==='up';}
function mountInWorld(){return typeof lid!=='undefined'&&lid==='overworld'&&activeZoneId==='world'&&typeof WORLD!=='undefined';}
/* the beast's rec: given, or bought (the ostler's session); stands 2 m to your right */
function mountGive(kind,name){const K=MOUNT_KINDS[kind];if(!K)return null;mountDrop();const sx=Math.cos(yaw)*2,sz=-Math.sin(yaw)*2;
  worldState.mount={kind,name:name||K.name,km:0,health:K.hp,x:px+sx,z:pz+sz,yaw,home:{x:px+sx,z:pz+sz,yaw,name:'where you were given it'}};MOUNT.stam=100;MOUNT.gait=0;MOUNT.gallop=false;return worldState.mount;}
function mountDrop(){MOUNT.on=false;MOUNT.tr=null;MOUNT.t=0;mountUnbuild();}
/* the beast's body taken out of the world (S2991: alone, so building it never sets you down) */
function mountUnbuild(){if(MOUNT.g){try{if(MOUNT.g.parent)MOUNT.g.parent.remove(MOUNT.g);}catch(e){}}MOUNT.g=null;MOUNT.rig=null;MOUNT.builtFor=null;}
const MOUNT_TACK={Mule:'Riding Mule',Reindeer:'Riding Reindeer',Camel:'Riding Camel'}; /* S3021 — the kit's riding plans (HC_KINDS, 34-creatures.js) */
function mountBuild(){const R=mountRec();if(!R)return null;const key=R.kind+'|'+((typeof worldState!=='undefined'&&worldState.charId)||'');if(MOUNT.g&&MOUNT.builtFor===key)return MOUNT.g;mountUnbuild(); /* S2991 — was mountDrop: a body built the frame after E (bought, then mounted before the next frame) threw you off the mount */
  const K=MOUNT_KINDS[R.kind];let rg=null;try{rg=K.scale?buildWolf(K.body,K.scale):buildAnimal(K.body,null,K.isle);}catch(e){rg=null;}
  const g=new THREE.Group();if(rg){rg.hcKey='mount:'+((worldState&&worldState.charId)||'c');if(ANIMAL_ISLES.includes(K.isle))rg.hcIsland=K.isle;
    if(K.body==='Horse'||K.body==='Grey Horse')rg.hcKind=K.body==='Horse'?'Riding Horse':'Grey Riding Horse'; /* saddled, as the road's rider's (S2291) */
    else if(MOUNT_TACK[K.body])rg.hcKind=MOUNT_TACK[K.body]; /* S3021 — the mule, the reindeer and the camel saddled too, and bridled or haltered */
    g.add(rg.root);}
  g.userData.mount=true;MOUNT.g=g;MOUNT.rig=rg;MOUNT.builtFor=key;return g;}
/* Session 3016 — the saddlebag (riding.md, "It carries a saddlebag"; the kind's bag, +40 a Gatelands horse to +100 a camel). It counts as
   the ship's hold does (cargoBonus, 86: within 20 m or on her deck): in the saddle, or with the beast standing within 20 m of you in the open
   world; not indoors, not while it is away, in a hold or in a stable */
const MOUNT_BAG_NEAR=20;
function mountBagBonus(){const R=mountRec();if(!R||R.away||R.aboard||R.keep||R.owed||!mountInWorld()||isInterior())return 0;const K=MOUNT_KINDS[R.kind];
  return MOUNT.on||MOUNT.tr||Math.hypot(R.x-px,R.z-pz)<MOUNT_BAG_NEAR?K.bag:0;}
function mountNear(){const R=mountRec();if(!R||R.away||R.aboard||MOUNT.on||MOUNT.tr||!mountInWorld()||isInterior())return false;const dx=R.x-px,dz=R.z-pz,d=Math.hypot(dx,dz);if(d>MOUNT_NEAR)return false;
  return d<.8||(dx*-Math.sin(yaw)+dz*-Math.cos(yaw))/d>.3;}
/* the gait it moves at: in a town's pad a trot or canter is held to the walk, and says so (S3009) */
function mountGaitWord(){return MOUNT.gallop?'Gallop':MOUNT_GAITS[MOUNT.pad&&MOUNT.gait>1?1:MOUNT.gait].w;}
function mountPrompt(){const R=mountRec();if(!R)return null;if(MOUNT.on)return `Riding ${R.name} — ${mountGaitWord()} · W/S the gait · Shift gallops · E to dismount`;
  if(!mountNear())return null;if(R.keep)return `${R.name} — its keep at the stable at ${R.keep.name}: ${mountKeepDue(R)} gold · Press 'E' to pay`;return R.owed?`${R.name} — the ostler at ${mountHomeName(R)} wants ${R.owed} gold for its care`:`${R.name} — Press 'E' to mount`;}
/* interact()'s first word (50-travel.js): true when E was the saddle's */
function mountInteract(){if(MOUNT.tr)return true;if(MOUNT.on){MOUNT.tr='down';MOUNT.t=MOUNT_DOWN;MOUNT.gait=0;MOUNT.gallop=false;return true;}
  if(!mountNear()||dead||!onGround)return false;const R=mountRec();if(R.keep){mountKeepPay(R);return true;}if(R.owed){showMsg(`The ostler at ${mountHomeName(R)} keeps your ${R.name} until its care is paid: ${R.owed} gold.`,'#c8b880');return true;}if(typeof WORLD!=='undefined'&&WORLD.isSwimming&&WORLD.isSwimming())return false;
  _sneaking=false;MOUNT.tr='up';MOUNT.t=MOUNT_UP;MOUNT.gait=0;MOUNT.gallop=false;MOUNT.wHeld=!!(K['KeyW']||K['ArrowUp']);MOUNT.sHeld=!!(K['KeyS']||K['ArrowDown']);
  px=R.x;pz=R.z;return true;}
/* the loop's step while mounted (90-main.js): the way and speed you move this frame, or null on foot. Holding you still through the
   0.6 s up and the 0.4 s down. */
function mountStep(dt){const R=mountRec();
  if(!R){if(MOUNT.on||MOUNT.tr)mountDrop();return null;}
  if((MOUNT.on||MOUNT.tr)&&(!mountInWorld()||isInterior()||dead)){MOUNT.on=false;MOUNT.tr=null;MOUNT.gait=0;MOUNT.gallop=false;return null;} /* through a door: set down, the beast waits where it was last ridden */
  if(MOUNT.tr){MOUNT.t-=dt;if(MOUNT.t<=0){if(MOUNT.tr==='up')MOUNT.on=true;else{MOUNT.on=false;const sx=Math.cos(R.yaw+Math.PI/2),sz=-Math.sin(R.yaw+Math.PI/2);
      const nx=px-sx*1.2,nz=pz-sz*1.2;if(typeof currentZoneSolid!=='function'||!currentZoneSolid(nx,nz,jumpY)){px=nx;pz=nz;}} /* down on its left */
    MOUNT.tr=null;}return {dx:0,dz:0,v:0,still:true};}
  if(!MOUNT.on)return null;
  _sneaking=false;
  const w=!!(K['KeyW']||K['ArrowUp']),s=!!(K['KeyS']||K['ArrowDown']),sh=!!(K['ShiftLeft']||K['ShiftRight']);
  if(w&&!MOUNT.wHeld)MOUNT.gait=Math.min(3,MOUNT.gait+1);if(s&&!MOUNT.sHeld)MOUNT.gait=Math.max(0,MOUNT.gait-1);MOUNT.wHeld=w;MOUNT.sHeld=s;
  if(K['KeyA'])yaw+=MOUNT_TURN*dt;if(K['KeyD'])yaw-=MOUNT_TURN*dt;
  const KD=MOUNT_KINDS[R.kind];
  const padHere=MOUNT.gait>0&&!!mountGroundHere(R.kind).pad;MOUNT.pad=padHere; /* S3009 — a town's pad holds it to a walk: no gallop taken there, no bar spent */
  if(MOUNT.gait<3||!sh||padHere)MOUNT.gallop=false;else if(sh&&!MOUNT.shiftHeld&&MOUNT.stam>0)MOUNT.gallop=true;MOUNT.shiftHeld=sh;
  if(MOUNT.gallop){MOUNT.stam=Math.max(0,MOUNT.stam-100/mountStage(R).bar*dt);if(MOUNT.stam<=0)MOUNT.gallop=false;} /* S3002 — the bar lasts 12.5 s green, 18 steady, 25 seasoned */
  else MOUNT.stam=Math.min(100,MOUNT.stam+MOUNT_GAITS[padHere?Math.min(1,MOUNT.gait):MOUNT.gait].st*dt);
  let v=MOUNT.gallop?KD.gallop:MOUNT_GAITS[MOUNT.gait].v;
  if(v>0&&mountSteep(R.kind,-Math.sin(yaw),-Math.cos(yaw))){MOUNT.gait=0;MOUNT.gallop=false;v=0;if(!MOUNT.steepMsg||performance.now()-MOUNT.steepMsg>2500){MOUNT.steepMsg=performance.now();showMsg(`Too steep for your ${R.name}.`,'#dd8844');}} /* S2991 — past its slope it stops */
  else if(v>0){const G=mountGroundHere(R.kind);v*=G.m;if(G.pad)v=Math.min(v,MOUNT_GAITS[1].v);} /* S2991 — mud, deep snow, sand, the road; a town's pad at a walk */
  if(typeof WORLD!=='undefined'&&WORLD.isSwimming&&WORLD.isSwimming())v=Math.min(v,1.5); /* the page: past 1.4 m of water it swims at 1.5 */
  if(mountShy(R,dt))v=0; /* S3002 — shying at wolves, by its stage */
  const _dv=(typeof DEV_SPEED_MUL!=='undefined')?DEV_SPEED_MUL:1;
  return {dx:-Math.sin(yaw),dz:-Math.cos(yaw),v:v*_dv,still:v<=0};}
/* after the step: the beast under you (or where it stands), its km, and the gait dropped to a stand against a wall */
function mountAfter(dt,x0,z0,want){const R=mountRec();if(!R)return;const inW=mountInWorld()&&!isInterior();mountAwayTick(R,dt);if(R.aboard&&mountHoldTick(R,inW)){if(MOUNT.g)MOUNT.g.visible=false;return;}
  if((MOUNT.on||MOUNT.tr)&&!R.away){if(inW){const d=Math.hypot(px-x0,pz-z0);R.km+=d/1000;if(MOUNT.on&&want>0&&d<want*.1){MOUNT.gait=0;MOUNT.gallop=false;}R.x=px;R.z=pz;R.yaw=yaw;}}
  if(!inW||(R.away&&!R.flee)){if(MOUNT.g)MOUNT.g.visible=false;return;}
  if(!MOUNT.on&&!MOUNT.tr)mountCome(R,dt); /* S2990 — whistled for */
  const sc=WORLD.scene;if(!sc)return;const g=mountBuild();if(!g)return;if(g.parent!==sc)sc.add(g);
  const far=Math.hypot(R.x-px,R.z-pz)>320;g.visible=!far;if(far)return;
  const y=typeof activeTerrainH==='function'?activeTerrainH(R.x,R.z):0;const L=typeof mountFenceLift==='function'?mountFenceLift(R,dt):{y:0,p:0}; /* S3061 — over a rail fence (34-creatures.js) */
  g.position.set(R.x,y+L.y,R.z);g.rotation.order='YXZ';g.rotation.y=R.yaw+Math.PI;g.rotation.x=-L.p;}
/* Session 2990 — riding's second slice: the stable and the whistle (riding.md: "You buy a beast from the ostler at a coaching inn's or a
   town's stables … G whistles it to you"). Every inn sells its island's beasts at the page's prices, one beast at a time: the Gatelands'
   horse; the Mark's fjord horse and reindeer; Aurenne's mule and camel. Bought, it stands 2 m beside the inn's door, facing out, and
   gives its name. G whistles: within reach (the page's growth table by km ridden, 150 m green, 300 steady, 600 seasoned) it comes to you
   at a canter and stops 2 m off; farther, nothing hears. Not indoors. */
const MOUNT_SOLD={gatelands:['gatelands'],mark:['fjord','reindeer'],aurenne:['mule','camel']};
const MOUNT_STAGES=[{at:0,w:'Green',reach:150,bar:12.5,shy:1},{at:15,w:'Steady',reach:300,bar:18,shy:3},{at:50,w:'Seasoned',reach:600,bar:25,shy:0}]; /* km ridden; bar: the gallop's seconds; shy: the wolves within 15 m it shies at (0 never) — S3002 */
function mountStage(R){let s=MOUNT_STAGES[0];for(const S of MOUNT_STAGES)if((R&&R.km||0)>=S.at)s=S;return s;}
/* Session 3037 — a seasoned beast clears a 1.2 m fence (riding.md's growth table; Michael's A on #2433): the rail ring round a poorer walled
   village (WALL_SPEC.fence, 1.15 m) is the only fence that low, and it stands inside the pad, so the beast steps over it at the walk and you
   leave such a village anywhere on its ring. Only your own step in the saddle asks (solidAt → settleSolid, with the feet's height); the
   whistle's way, the foes and the camera still meet the fence, and every taller wall still stops a seasoned beast. */
const MOUNT_FENCE=1.2;
function mountOverFence(h){if(!MOUNT.on)return false;const R=mountRec();return !!R&&!R.away&&mountStage(R)===MOUNT_STAGES[MOUNT_STAGES.length-1]&&h<=MOUNT_FENCE;}
function mountIsleAt(x,z){try{const c=WORLD.cellOf(x,z);return nationKeyOf(c[0],c[1])||'gatelands';}catch(e){return 'gatelands';}}
/* bought at an inn: it stands beside the door the inn lets you out of */
/* Session 3028 — where a beast stands at an inn's door: 2 m to the door's right as before, or the first spot of the door's left, 3 m out to
   either side, then a step further from the wall, where its whole body (2.6 m nose to tail, 0.8 m across, facing out) stands clear of the
   world's solids; where none does (a door onto a lane), along the wall 2.5 or 3.5 m to a side, its nose away from the door. Read through the
   world's own test, since you buy from inside the inn. Dunmore's Salt Hound, whose door opens 2.3 m from Fionn's House's back wall, put 9 of
   27 of the body's points in that wall (the critic, 4 Dec); the other ten inns of seed 1 loaded then keep their spot */
const MOUNT_BODY={half:1.3,side:.4};
function mountBodyClear(x,z,ey){const W=typeof ZONES!=='undefined'&&ZONES.world&&ZONES.world.solidFn;if(!W)return true;const fx=-Math.sin(ey),fz=-Math.cos(ey),rx=Math.cos(ey),rz=-Math.sin(ey),B=MOUNT_BODY;
  for(let a=-B.half;a<=B.half+1e-6;a+=B.half/4)for(const b of [-B.side,0,B.side])if(W(x+fx*a+rx*b,z+fz*a+rz*b))return false;return true;}
function mountDoorSpot(ex,ez,ey){const fx=-Math.sin(ey),fz=-Math.cos(ey),rx=Math.cos(ey),rz=-Math.sin(ey),at=(side,out,yaw)=>({x:ex+rx*side+fx*out,z:ez+rz*side+fz*out,yaw});
  for(const out of [0,1,2])for(const side of [2,-2,3,-3]){const p=at(side,out,ey);if(mountBodyClear(p.x,p.z,ey))return p;}
  for(const out of [0,-.5])for(const side of [2.5,-2.5,3.5,-3.5]){const p=at(side,out,ey+(side>0?-1:1)*Math.PI/2);if(mountBodyClear(p.x,p.z,p.yaw))return p;}
  return at(2,0,ey);}
function mountBuy(kind,house){const K=MOUNT_KINDS[kind];if(!K)return null;if(mountRec())return null;if(gold<K.price)return null;
  const ex=house&&house.exitX!=null?house.exitX:(house&&house.x!=null?house.x:px),ez=house&&house.exitZ!=null?house.exitZ:(house&&house.z!=null?house.z:pz),ey=house&&house.exitYaw!=null?house.exitYaw:yaw;
  gold-=K.price;if(typeof updateHUD==='function')updateHUD();const at=mountDoorSpot(ex,ez,ey);
  mountDrop();worldState.mount={kind,name:K.name,km:0,health:K.hp,x:at.x,z:at.z,yaw:at.yaw};worldState.mount.home={x:worldState.mount.x,z:worldState.mount.z,yaw:at.yaw,name:(house&&house.name)||'the inn',id:(house&&house.id)||null}; /* S3009 — keyed by the house's id (g_<site>_<lot>): two inns of one name are two stables */ /* S3000 — the stable it bolts home to */MOUNT.stam=100;MOUNT.gait=0;MOUNT.gallop=false;MOUNT.call=false;
  if(typeof addLog==='function')addLog('🐎',`Bought a ${K.name} at ${(house&&house.name)||'the inn'} for ${K.price} gold.`);return worldState.mount;}
/* S3001 — the stable's lines by the keeper's people (the quest writer's Finding 58, docs/quest_review.md), as lampTopics has them; a people
   not in the table reads as gatelander. The player's own labels are as they were. */
const MOUNT_LINES={
  gatelander:{have:b=>`You've a ${b} at the door already. A rider with two beasts feeds two mouths and sits the one saddle.`,
    stable:l=>`There's ${l} in the stable, if your road's long enough to want one.`,
    poor:(n,g)=>`${n} gold, and you've ${g}. A beast is bought with the purse you have, not the one you mean to have.`,
    bought:b=>`Then the ${b}'s yours, and the road's the shorter for it. It's waiting at the door.`,
    not:"The stable'll keep. So will the beasts, more's the pity for my hay."},
  markman:{have:b=>"You've one. One's plenty.",stable:l=>`Stable's got ${l}.`,poor:(n,g)=>`${n} gold. You've ${g}. Come back with the rest.`,
    bought:b=>`Aye. The ${b}'s yours. At the door.`,not:'Suit yourself.'},
  aurennais:{have:b=>`You have a ${b} in your keeping already, Master. The house does not sell a second against the first.`,
    stable:l=>`The stable can offer ${l}, Master, each sound in wind and foot.`,
    poor:(n,g)=>`The price is ${n} gold, Master, and your purse holds ${g}. The house regrets it cannot write the difference.`,
    bought:b=>`Then the ${b} is yours, Master, by fair sale. You will find it at the door.`,not:'As you wish, Master. The offer stands.'},
  oldblood:{have:b=>'You have one. One is enough.',stable:l=>`In the stable: ${l}.`,poor:(n,g)=>`${n} gold. You have ${g}.`,
    bought:b=>'It is yours. It waits by the door.',not:'Then not.'}};
function mountTopics(house,people){const isle=mountIsleAt(house&&house.exitX!=null?house.exitX:px,house&&house.exitZ!=null?house.exitZ:pz),kinds=MOUNT_SOLD[isle]||MOUNT_SOLD.gatelands;
  const L=MOUNT_LINES[people]||MOUNT_LINES.gatelander;
  return [{label:'A beast for the road?',get response(){const R=mountRec();if(R)return L.have(R.name);
      return L.stable(kinds.map(k=>`${/^[AEIOU]/.test(MOUNT_KINDS[k].name)?'an':'a'} ${MOUNT_KINDS[k].name} at ${MOUNT_KINDS[k].price} gold`).join(' or '));},
    get follow(){if(mountRec())return [];return [...kinds.map(k=>{const K=MOUNT_KINDS[k];return {label:`The ${K.name}. ${K.price} gold.`,quest:true,fn:()=>{
        if(mountRec())return L.have(mountRec().name);if(gold<K.price)return L.poor(K.price,gold);
        mountBuy(k,house);return L.bought(K.name);}};}),{label:'Not today.',response:L.not}];}},...mountCareTopics(house,people)];}
function mountWhistle(){const R=mountRec();if(!R||MOUNT.on||MOUNT.tr||dead)return false;
  if(R.aboard){showMsg(`Your ${R.name} is in the ${(typeof SHIP!=='undefined'&&SHIP.name)||'ship'}'s hold.`,'#c8b880');return false;} /* S3004 */
  if(R.keep){showMsg(`Your ${R.name} is in the stable at ${R.keep.name}, its keep owed.`,'#c8b880');return false;}
  if(R.away||R.owed){showMsg(R.away?`Your ${R.name} has bolted for ${mountHomeName(R)}. It will be there at dawn.`:`Your ${R.name} is in the stable at ${mountHomeName(R)}, its care unpaid.`,'#c8b880');return false;}
  if(!mountInWorld()||isInterior()){showMsg('Nothing outside hears you whistle in here.','#c8b880');return false;}
  const d=Math.hypot(R.x-px,R.z-pz),S=mountStage(R);
  if(d>S.reach){showMsg(`You whistle. Your ${R.name} is too far off to hear.`,'#c8b880');return false;}
  if(d<=2.2){showMsg(`Your ${R.name} is here.`,'#c8b880');return true;}
  MOUNT.stuck=false;MOUNT.pathAt=performance.now();MOUNT.path=mountPath(R.x,R.z,px,pz);
  if(!MOUNT.path){MOUNT.call=false;MOUNT.lost=(MOUNT.lost||0)+1;showMsg(`You whistle. Your ${R.name} cannot find a way to you.`,'#dd8844');return false;} /* S3015 — the way is found before it sets off */
  MOUNT.call=true;showMsg(`You whistle. Your ${R.name} comes.`,'#c8b880');return true;}
/* Session 3015 — the whistle finds a way (S2990's owed path-finding). A grid search on 2 m cells over the box round the beast and you, padded
   40 m, with the same solid test the beast's step uses (`currentZoneSolid` at the ground's height), kept 0.6 m off it: eight ways, no corner cut past a solid,
   at most MOUNT_PATH_MAX cells opened, then the cells pulled into straight runs, each as long as its line stays clear.
   A straight clear line needs no search. No way within the box is the S3010 line, said at once. */
const MOUNT_PATH_STEP=2,MOUNT_PATH_PAD=40,MOUNT_PATH_MAX=20000;
function mountSolidAt(x,z){return typeof currentZoneSolid==='function'&&!!currentZoneSolid(x,z,typeof activeTerrainH==='function'?activeTerrainH(x,z):0);}
/* the way is laid as the foes ask the world's solids, with no feet's height (every solid blocks): the static solids, the loaded chunks' and
   the towns' (solidAt's three lists, 81), gathered once a search into 4 m buckets over its box, since one scan of them all is 150 µs */
let MOUNT_PLAN=null;
function mountPlanGather(x0,z0,x1,z1){const R=.3,B=4,m=2,lx=x0-m,lz=z0-m,hx=x1+m,hz=z1+m,W=Math.ceil((hx-lx)/B)+1,H=Math.ceil((hz-lz)/B)+1,cells=new Map();
  const add=s=>{const r=(s.c!==undefined?Math.hypot(s.rx,s.rz):Math.max(s.rx,s.rz))+R;if(s.cx+r<lx||s.cx-r>hx||s.cz+r<lz||s.cz-r>hz)return;
    const i0=Math.max(0,Math.floor((s.cx-r-lx)/B)),i1=Math.min(W-1,Math.floor((s.cx+r-lx)/B)),j0=Math.max(0,Math.floor((s.cz-r-lz)/B)),j1=Math.min(H-1,Math.floor((s.cz+r-lz)/B));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*W+i;let L=cells.get(k);if(!L)cells.set(k,L=[]);L.push(s);}};
  if(typeof STATIC_SOL!=='undefined')for(const s of STATIC_SOL)add(s);
  if(typeof chunks!=='undefined'&&typeof CHUNK!=='undefined')for(let cz=Math.floor(lz/CHUNK)-1;cz<=Math.floor(hz/CHUNK)+1;cz++)for(let cx=Math.floor(lx/CHUNK)-1;cx<=Math.floor(hx/CHUNK)+1;cx++){const ch=chunks.get(chunkKey(cx,cz));if(ch&&ch.sol)for(const s of ch.sol)add(s);}
  if(typeof SETTLE!=='undefined')for(const S of SETTLE.values()){const t=S.site,reach=S.reach||t.pad+6;if(t.x+reach<lx||t.x-reach>hx||t.z+reach<lz||t.z-reach>hz||!S.sol)continue;for(const s of S.sol)if(!(typeof NPC_THRU_DRESS!=='undefined'&&NPC_THRU_DRESS&&s.dress))add(s);}
  return (x,z)=>{if(x<lx||z<lz||x>hx||z>hz)return mountPlanFall(x,z);const L=cells.get(Math.floor((z-lz)/B)*W+Math.floor((x-lx)/B));if(!L)return false;
    for(let n=0;n<L.length;n++){const s=L[n],dx=x-s.cx,dz=z-s.cz;if(s.c!==undefined){const ax=dx*s.c-dz*s.s,az=dx*s.s+dz*s.c;if(Math.abs(ax)<s.rx+R&&Math.abs(az)<s.rz+R)return true;}else if(Math.abs(dx)<s.rx+R&&Math.abs(dz)<s.rz+R)return true;}return false;};}
function mountPlanFall(x,z){return typeof currentZoneSolid==='function'&&!!currentZoneSolid(x,z);}
function mountPlanSolid(x,z){return MOUNT_PLAN?MOUNT_PLAN(x,z):mountPlanFall(x,z);}
const MOUNT_PATH_CLEAR=.6; /* the way keeps this far off a solid, so the beast's own step (a point) never snags on an edge the way grazed */
function mountClearAt(x,z){const c=MOUNT_PATH_CLEAR;return !mountPlanSolid(x,z)&&!mountPlanSolid(x+c,z)&&!mountPlanSolid(x-c,z)&&!mountPlanSolid(x,z+c)&&!mountPlanSolid(x,z-c);}
/* clear at every half metre, with the clearance except within 1.2 m of either end (where the beast or you may stand close to a wall) */
function mountLineClear(x0,z0,x1,z1){const d=Math.hypot(x1-x0,z1-z0),n=Math.ceil(d/.5);for(let i=1;i<=n;i++){const t=i/n,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,e=Math.min(t,1-t)*d;if(e<1.2?mountPlanSolid(x,z):!mountClearAt(x,z))return false;}return true;}
function mountPath(x0,z0,x1,z1){const P=MOUNT_PATH_PAD+2;MOUNT_PLAN=typeof solidAt==='function'&&ZONES.world&&ZONES.world.solidFn===solidAt&&activeZoneId==='world'?mountPlanGather(Math.min(x0,x1)-P,Math.min(z0,z1)-P,Math.max(x0,x1)+P,Math.max(z0,z1)+P):null;
  try{return mountPathFind(x0,z0,x1,z1);}finally{MOUNT_PLAN=null;}}
function mountPathFind(x0,z0,x1,z1){if(mountLineClear(x0,z0,x1,z1))return [{x:x1,z:z1}];
  const S=MOUNT_PATH_STEP,ox=Math.min(x0,x1)-MOUNT_PATH_PAD,oz=Math.min(z0,z1)-MOUNT_PATH_PAD,W=Math.ceil((Math.abs(x1-x0)+2*MOUNT_PATH_PAD)/S)+1,H=Math.ceil((Math.abs(z1-z0)+2*MOUNT_PATH_PAD)/S)+1,N=W*H;
  const cx=i=>ox+(i%W)*S,cz=i=>oz+Math.floor(i/W)*S,at=(x,z)=>Math.min(H-1,Math.max(0,Math.round((z-oz)/S)))*W+Math.min(W-1,Math.max(0,Math.round((x-ox)/S)));
  const solid=new Int8Array(N),g=new Float32Array(N).fill(Infinity),from=new Int32Array(N).fill(-1),shut=new Uint8Array(N);
  const blk=i=>{if(!solid[i])solid[i]=mountClearAt(cx(i),cz(i))?2:1;return solid[i]===1;};
  const s0=at(x0,z0),s1=at(x1,z1),hx=i=>{const ax=Math.abs(cx(i)-x1),az=Math.abs(cz(i)-z1);return Math.max(ax,az)+.4142*Math.min(ax,az);};
  const heap=[],push=(i,f)=>{heap.push([f,i]);let k=heap.length-1;while(k){const p=(k-1)>>1;if(heap[p][0]<=heap[k][0])break;[heap[p],heap[k]]=[heap[k],heap[p]];k=p;}};
  const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let k=0;for(;;){const a=2*k+1,b=a+1;let m=k;if(a<heap.length&&heap[a][0]<heap[m][0])m=a;if(b<heap.length&&heap[b][0]<heap[m][0])m=b;if(m===k)break;[heap[m],heap[k]]=[heap[k],heap[m]];k=m;}}return top[1];};
  g[s0]=0;push(s0,hx(s0));let open=0,end=-1;
  while(heap.length&&open<MOUNT_PATH_MAX){const i=pop();if(shut[i])continue;shut[i]=1;open++;
    if(i===s1||Math.hypot(cx(i)-x1,cz(i)-z1)<=S*1.5&&mountLineClear(cx(i),cz(i),x1,z1)){end=i;break;}
    const ix=i%W,iz=(i-ix)/W;
    for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;const jx=ix+dx,jz=iz+dz;if(jx<0||jz<0||jx>=W||jz>=H)continue;const j=jz*W+jx;
      if(shut[j]||blk(j))continue;if(dx&&dz&&(blk(iz*W+jx)||blk(jz*W+ix)))continue;
      const ng=g[i]+(dx&&dz?1.4142:1)*S;if(ng<g[j]){g[j]=ng;from[j]=i;push(j,ng+hx(j));}}}
  MOUNT.pathOpened=open;if(end<0)return null;
  const cells=[];for(let i=end;i>=0&&i!==s0;i=from[i])cells.push({x:cx(i),z:cz(i)});cells.reverse();cells.push({x:x1,z:z1});
  const out=[];let ax=x0,az=z0,k=0;while(k<cells.length){let j=k;while(j+1<cells.length&&mountLineClear(ax,az,cells[j+1].x,cells[j+1].z))j++;out.push(cells[j]);ax=cells[j].x;az=cells[j].z;k=j+1;}
  return out;}
function mountGiveUp(R){MOUNT.call=false;MOUNT.path=null;MOUNT.lost=(MOUNT.lost||0)+1;showMsg(`Your ${R.name} cannot find a way to you.`,'#dd8844');}
/* each frame in the world, not ridden (from mountAfter): a called beast comes on at a canter, along its path (S3015); the path is laid again
   when you have moved 6 m from its end, or when the beast is stopped on it, at most once a second (by the clock), and given up when no way is found */
function mountCome(R,dt){if(!MOUNT.call){MOUNT.path=null;return;}if(MOUNT.on||MOUNT.tr||!mountInWorld()||isInterior()){MOUNT.call=false;MOUNT.path=null;return;}
  const d=Math.hypot(px-R.x,pz-R.z);if(d<=2){MOUNT.call=false;MOUNT.path=null;return;}
  const now=performance.now(),P=MOUNT.path,endMoved=!P||!P.length||Math.hypot(P[P.length-1].x-px,P[P.length-1].z-pz)>6&&!(MOUNT.pathAt&&now-MOUNT.pathAt<1000);
  if(MOUNT.stuck&&d<=3){MOUNT.call=false;MOUNT.path=null;MOUNT.stuck=false;return;} /* held up at your side: it stands there */
  if(endMoved||MOUNT.stuck){if(MOUNT.stuck&&MOUNT.pathAt&&now-MOUNT.pathAt<1000&&!endMoved){mountGiveUp(R);MOUNT.stuck=false;return;}
    MOUNT.stuck=false;MOUNT.pathAt=now;MOUNT.path=mountPath(R.x,R.z,px,pz);if(!MOUNT.path){mountGiveUp(R);return;}}
  const path=MOUNT.path;while(path.length>1&&Math.hypot(path[0].x-R.x,path[0].z-R.z)<.02)path.shift(); /* a corner is reached, never cut */
  const w=path[0],last=path.length===1,tx=last?px:w.x,tz=last?pz:w.z,dx=tx-R.x,dz=tz-R.z,dw=Math.hypot(dx,dz)||1e-6;
  const st=Math.min(last?Math.max(0,d-2):dw,MOUNT_GAITS[3].v*dt),ux=dx/dw,uz=dz/dw,nx=R.x+ux*st,nz=R.z+uz*st;
  const x0=R.x,z0=R.z;if(!mountSolidAt(nx,R.z))R.x=nx;if(!mountSolidAt(R.x,nz))R.z=nz;
  R.yaw=Math.atan2(-ux,-uz);if(st>0&&Math.hypot(R.x-x0,R.z-z0)<st*.5)MOUNT.stuck=true;}
/* Session 2991 — riding's third slice: the ground, and fast travel (riding.md, "The ground" and "The rest"). Past its slope the beast stops
   (the rise or fall over the next 2 m against the kind's: a Gatelands horse 35°, the fjord horse 40, the reindeer and the mule 42, the camel
   30): the gait drops to a stand, and you dismount and climb. Mud takes 30% off, deep snow 40% (not the fjord horse or the reindeer), sand off a
   road 30% (not the camel); on a road the Gatelands horse goes 10% faster. Inside a town's pad (a village's, town's, city's, port's,
   garrison's or outpost's) it walks: no faster than 1.7. Water past 1.4 m: 1.5 (S2989). Read once a quarter second, as your own footing is.
   Fast travel mounted costs half the minutes and brings the beast under you; on foot it brings it if it is within the whistle's reach. */
const MOUNT_GROUND={mud:.7,deep:.6,sand:.7,road:1.1,ahead:2,snowOwn:{fjord:1,reindeer:1},sandOwn:{camel:1},padKinds:{village:1,town:1,city:1,port:1,garrison:1,outpost:1}};
const _mntG={at:-1e9,x:0,z:0,m:1,pad:false,why:''};
function mountGroundAt(kind,x,z){const G=MOUNT_GROUND,out={m:1,pad:false,why:''};if(typeof footOutside!=='function'||!footOutside())return out;
  try{for(const t of SITES){if(!G.padKinds[t.kind])continue;if(Math.hypot(x-t.x,z-t.z)<(t.pad||0)){out.pad=true;break;}}}catch(e){}
  let road=false;try{const ri=roadInfo(x,z);road=!!(ri&&ri.d<ROAD_HALF);}catch(e){}
  if(road){if(kind==='gatelands'){out.m=G.road;out.why='road';}return out;}
  const f=footingAt(x,z);
  if(f.k==='mud'){out.m=G.mud;out.why='mud';}
  else if(f.k==='deep'&&!G.snowOwn[kind]){out.m=G.deep;out.why='deep snow';}
  else{try{if(!stampAt(x,z)&&CLIMATE.sand[specBiome(x,z)]&&!G.sandOwn[kind]){out.m=G.sand;out.why='sand';}}catch(e){}}
  return out;}
function mountGroundHere(kind){const now=performance.now();if(now-_mntG.at>250||Math.hypot(px-_mntG.x,pz-_mntG.z)>1){Object.assign(_mntG,mountGroundAt(kind,px,pz));_mntG.at=now;_mntG.x=px;_mntG.z=pz;}return _mntG;}
/* too steep the way it faces: the rise or fall over MOUNT_GROUND.ahead m, in degrees, against the kind's */
function mountSteep(kind,fx,fz){if(!mountInWorld()||typeof activeTerrainH!=='function')return false;const a=MOUNT_GROUND.ahead,h0=activeTerrainH(px,pz),h1=activeTerrainH(px+fx*a,pz+fz*a);
  return Math.atan2(Math.abs(h1-h0),a)*180/Math.PI>MOUNT_KINDS[kind].slope;}
/* fastTravel's (83-world-generator.js): the minutes' multiplier, and the beast brought after the jump */
function mountTravelMul(){return mountRiding()?.5:1;}
function mountTravelled(x0,z0){const R=mountRec();if(!R||R.away||R.owed||R.aboard||R.keep||mountRiding())return;if(Math.hypot(R.x-x0,R.z-z0)>mountStage(R).reach)return;
  R.x=px+Math.cos(yaw)*2;R.z=pz-Math.sin(yaw)*2;R.yaw=yaw;MOUNT.call=false;}
/* Session 3002 — riding's growth by use (riding.md, "Growth by use"): a beast's km sets its stage, green, steady at 15 km, seasoned at 50.
   The stage sets the gallop bar (12.5 s, 18, 25: the bar drains 100 over that many seconds; MOUNT_STAGES.bar), the whistle's reach
   (S2990) and the shying. A green beast shies at a wolf within 15 m, a steady one only at a pack of three or more, a seasoned one never.
   To shy is to stop dead for 1 s, the gallop dropped, the keys not heeded, then go on in the gait you left it in. It shies once as the
   wolves close, and again only after they have dropped under its count. Riding gives your own skills nothing (the page). */
const MOUNT_SHY_R=15,MOUNT_SHY_S=1;
function mountWolvesNear(){let n=0;try{if(typeof ZE==='undefined'||!ZE)return 0;for(const e of ZE){if(!e||e.dead||!(e.hp>0)||!/Wolf\b/.test(e.name||''))continue;if(Math.hypot(e.x-px,e.z-pz)<=MOUNT_SHY_R)n++;}}catch(_){}return n;}
function mountShy(R,dt){if(MOUNT.shyT>0){MOUNT.shyT-=dt;return true;}const need=mountStage(R).shy;if(!need){MOUNT.shyLatch=false;return false;}
  const n=mountWolvesNear();if(n<need){MOUNT.shyLatch=false;return false;}if(MOUNT.shyLatch)return false;
  MOUNT.shyLatch=true;MOUNT.shyT=MOUNT_SHY_S;MOUNT.gallop=false;MOUNT.shies=(MOUNT.shies||0)+1;showMsg(`Your ${R.name} shies at the ${n>1?'wolves':'wolf'}.`,'#dd8844');return true;}
/* Session 3000 — riding's fourth slice: a blow in the saddle, and bolting home (riding.md, "A blow in the saddle"). No fighting from the
   saddle, so a foe's blow that lands while you ride lands on the beast (its health: 120; the mule 100, the camel 140), from the one
   resolver every melee blow goes through (executeStrike, 74-strikes.js), at the blow's raw damage: your armour is not on it. A heavy blow
   (the families' HEAVY_ROW) unhorses you instead: you land in 0.8 s and take the blow yourself, and fight on foot. Struck under 40% of its
   health the beast throws you the same way and bolts: it gallops away from the foe, out of sight, and does not die. It is at the stable it
   was bought at by the next dawn (5:00), where the ostler asks 15 gold for its care before you can ride it again; paid, its health is full.
   Until dawn the whistle cannot reach it and fast travel does not bring it. */
const MOUNT_BOLT=.4,MOUNT_CARE=15,MOUNT_THROWN=.8,MOUNT_DAWN=300,MOUNT_FLEE=150; /* the bolt's share of health; gold; s; the dawn's minute; m out of sight */
function mountHomeName(R){return (R&&R.home&&R.home.name)||'the stable';}
/* executeStrike's first word: true when the beast took the blow */
function mountBlow(e,raw,hv){const R=mountRec();if(!R||!MOUNT.on||MOUNT.tr||R.away)return false;
  const nm=(e&&e.name)||'The blow';
  if(hv){mountThrow();showMsg(`${nm}'s heavy blow throws you from the saddle.`,'#ff6060');return false;} /* you take it, on foot */
  const K=MOUNT_KINDS[R.kind],d=Math.max(1,Math.round(raw||0));R.health=Math.max(0,(R.health==null?K.hp:R.health)-d);if(e)e._lunge=.3;
  MOUNT.lastBlow={by:nm,dmg:d,health:R.health};
  if(R.health<K.hp*MOUNT_BOLT){mountBolt(R,e);return true;}
  showMsg(`${nm} strikes your ${R.name}.`,'#dd8844');return true;}
/* off the saddle, landing in 0.8 s: mountStep holds you still and sets you down at its side, as a dismount does */
function mountThrow(){MOUNT.on=false;MOUNT.tr='thrown';MOUNT.t=MOUNT_THROWN;MOUNT.gait=0;MOUNT.gallop=false;}
function mountDawnAfter(m){const t=Math.floor(m/1440)*1440+MOUNT_DAWN;return t>m?t:t+1440;}
function mountBolt(R,e){mountThrow();const m=(worldState&&worldState.gameTimeAbsMinutes)||0;R.away=mountDawnAfter(m);R.owed=MOUNT_CARE;MOUNT.call=false;
  let ux=R.x-(e?e.x:px),uz=R.z-(e?e.z:pz);const l=Math.hypot(ux,uz);if(l<.01){ux=-Math.sin(R.yaw);uz=-Math.cos(R.yaw);}else{ux/=l;uz/=l;}
  R.flee={ux,uz,t:0};showMsg(`Your ${R.name} throws you and bolts for ${mountHomeName(R)}.`,'#ff6060');
  if(typeof addLog==='function')addLog('🐎',`Your ${R.name} bolted, hurt. It will be at ${mountHomeName(R)} by dawn.`);}
/* each frame (mountAfter): a bolting beast gallops off until out of sight; at dawn it stands at its stable */
function mountAwayTick(R,dt){if(!R.away)return;const m=(worldState&&worldState.gameTimeAbsMinutes)||0;
  if(m>=R.away){const H=R.home||{x:R.x,z:R.z,yaw:R.yaw};R.x=H.x;R.z=H.z;R.yaw=H.yaw||0;delete R.away;delete R.flee;return;}
  const F=R.flee;if(!F)return;if(MOUNT.tr==='thrown')return; /* it goes as you land */
  if(!mountInWorld()||isInterior()||Math.hypot(R.x-px,R.z-pz)>MOUNT_FLEE||(F.t+=dt)>30){delete R.flee;return;}
  const st=MOUNT_KINDS[R.kind].gallop*dt,nx=R.x+F.ux*st,nz=R.z+F.uz*st;
  const sol=(x,z)=>typeof currentZoneSolid==='function'&&currentZoneSolid(x,z,typeof activeTerrainH==='function'?activeTerrainH(x,z):0);
  if(!sol(nx,R.z))R.x=nx;else F.ux=-F.ux;if(!sol(R.x,nz))R.z=nz;else F.uz=-F.uz;R.yaw=Math.atan2(-F.ux,-F.uz);}
/* the ostler where it was bought: its care, 15 gold, its health full again */
/* S3030 — the ostler's care by the keeper's people (the quest writer's Finding 59, docs/quest_review.md), as MOUNT_LINES; a people not in
   the table reads as gatelander. The player's own labels are as they were. */
const MOUNT_CARE_LINES={
  gatelander:{none:"There's nothing of yours in my stable, and I've looked twice.",
    away:"Not in yet. A frightened beast goes home the long way round, but it goes home. Look for it by dawn.",
    well:b=>`Your ${b}'s in the stable and none the worse. Better fed than when it left, I'd say.`,
    hurt:n=>`It came in, and it came in hurt. I've dressed it. The dressing's ${n} gold, and the hay I'll not count.`,
    paid:"That's settled. A debt paid twice is a gift, and I'd not take a gift off a rider.",
    poor:(n,g)=>`${n} gold, and you've ${g}. It'll eat my hay the while, but it'll wait.`,
    fit:b=>"Then it's fit, and it's yours. Ride it gentler than whatever ran it off.",
    not:"It keeps. So does the bill, mind."},
  markman:{none:'Nothing of yours here.',away:'Not in. They come home by dawn. Mostly.',well:b=>`Your ${b}'s fine. Eating.`,
    hurt:n=>`In. Hurt. I've seen to it. ${n} gold.`,paid:'Paid already.',poor:(n,g)=>`${n} gold. You've ${g}. It stays.`,
    fit:b=>'Aye. Fit to ride.',not:'It keeps. So does the bill.'},
  aurennais:{none:'The house holds nothing in your name at present, Master.',
    away:'It has not come in yet, Master. They return by dawn, as a rule, and the house will receive it when it does.',
    well:b=>`Your ${b} is in the house's keeping, Master, and in good health.`,
    hurt:n=>`It came in hurt, Master, and the house has had it seen to. The account stands at ${n} gold.`,
    paid:'The account is settled, Master.',
    poor:(n,g)=>`The account stands at ${n} gold, Master, and your purse holds ${g}. The house will keep the beast until it is settled.`,
    fit:b=>`The account is settled, Master. Your ${b} is fit to ride.`,not:'As you wish, Master. The account will keep.'},
  oldblood:{none:'Nothing of yours is here.',away:'Not yet. By dawn.',well:b=>'It is well.',hurt:n=>`It is hurt. It is tended. ${n} gold.`,
    paid:'It is paid.',poor:(n,g)=>`${n} gold. You have ${g}.`,fit:b=>'It is whole. Ride.',not:'It waits.'}};
function mountCareTopics(house,people){const R=mountRec();if(!R||!(R.away||R.owed))return [];if(R.home&&house&&(R.home.id?R.home.id!==house.id:(house.name&&R.home.name!==house.name)))return []; /* S3009 — its own stable by id; a save from before S3009 keeps the name */
  const L=MOUNT_CARE_LINES[people]||MOUNT_CARE_LINES.gatelander;
  return [{label:`My ${R.name} bolted.`,get response(){const R=mountRec();if(!R)return L.none;if(R.away)return L.away;
      if(!R.owed)return L.well(R.name);return L.hurt(R.owed);},
    get follow(){const R=mountRec();if(!R||R.away||!R.owed)return [];return [{label:`Pay ${R.owed} gold.`,quest:true,fn:()=>{const R=mountRec();if(!R||!R.owed)return L.paid;
        if(gold<R.owed)return L.poor(R.owed,gold);gold-=R.owed;if(typeof updateHUD==='function')updateHUD();
        R.health=MOUNT_KINDS[R.kind].hp;delete R.owed;return L.fit(R.name);}},{label:'Not today.',response:L.not}];}}];}
/* Session 3004 — riding's hold (riding.md, "The rest": "A cog or larger carries it in the hold (10 space); a sloop cannot, so it waits at
   the port's stable, 2 gold a day"). When you take the helm of your ship with your beast within the whistle's reach (fast travel's rule,
   S2991): a ship of the cog's length or more (the cog, the caravel, the galleon; SHIP_CLASSES.L 17 and up) leads it into the hold, where it
   takes 10 of her space (holdUsed, 84-world-interiors.js), if she has 10 free; the sloop and the cutter (13) cannot, and if it stands at a
   port it waits in that port's stable, beside the inn's door, for 2 gold a day begun. It comes off with you when you step ashore within
   40 m of her, at rest. A kept beast is paid for at the stable (E beside it), then ridden. A ship that sinks with it aboard: it does not
   drown, as a beast at 0 health does not die (the page's bolt); it is at the stable it was bought at by the next dawn, 15 gold of care. */
const MOUNT_HOLD=10,MOUNT_HOLD_L=17,MOUNT_KEEP=2,MOUNT_OFF=40;
function mountShipCarries(){try{const st=worldState.ship;const C=SHIP_CLASSES[(st&&st.cls)||'sloop'];return !!C&&C.L>=MOUNT_HOLD_L;}catch(e){return false;}}
function mountInHold(){const R=mountRec();return !!(R&&R.aboard);}
function mountKeepDue(R){if(!R||!R.keep)return 0;const m=(worldState&&worldState.gameTimeAbsMinutes)||0;return MOUNT_KEEP*Math.max(1,Math.ceil((m-R.keep.at)/1440));}
function mountKeepPay(R){const n=mountKeepDue(R);if(gold<n){showMsg(`The stable at ${R.keep.name} keeps your ${R.name} until its keep is paid: ${n} gold.`,'#c8b880');return false;}
  gold-=n;if(typeof updateHUD==='function')updateHUD();const at=R.keep.name;delete R.keep;showMsg(`Paid ${n} gold for its keep. Your ${R.name} is yours to ride.`,'#c8b880');
  if(typeof addLog==='function')addLog('🐎',`Paid ${n} gold at the stable at ${at} for your ${R.name}'s keep.`);return true;}
/* the port the beast stands at, if any: a port whose pad (and 60 m round it) holds it */
function mountPortAt(x,z){let best=null,bd=1e9;try{for(const t of SITES){if(t.kind!=='port')continue;const d=Math.hypot(x-t.x,z-t.z);if(d<(t.pad||0)+60&&d<bd){bd=d;best=t;}}}catch(e){}return best;}
/* shipInteract's (85-world-sea.js), as you take the helm: the line to add to the helm's, or '' */
function mountShipSail(){const R=mountRec();if(!R||R.aboard||R.away||R.owed||R.keep||mountRiding()||!mountInWorld())return '';
  if(Math.hypot(R.x-px,R.z-pz)>mountStage(R).reach)return '';const ship=(typeof SHIP!=='undefined'&&SHIP.name)||'ship';
  if(mountShipCarries()){if(typeof holdUsed==='function'&&holdUsed()+MOUNT_HOLD>holdCap())return `No room in the ${ship}'s hold for your ${R.name} (it takes ${MOUNT_HOLD}); it stays ashore.`;
    R.aboard=true;MOUNT.call=false;if(typeof addLog==='function')addLog('🐎',`Your ${R.name} went aboard the ${ship}, in her hold.`);return `Your ${R.name} is led into the hold.`;}
  const port=mountPortAt(R.x,R.z);if(!port)return '';
  let inn=null;try{inn=ZONES.world.houses.find(h=>h&&h.siteId===port.id&&h.type==='inn'&&h.exitX!=null);}catch(e){}
  if(inn){const ey=inn.exitYaw!=null?inn.exitYaw:0,at=mountDoorSpot(inn.exitX,inn.exitZ,ey);R.x=at.x;R.z=at.z;R.yaw=at.yaw;}
  R.keep={name:port.name,site:port.id,at:(worldState&&worldState.gameTimeAbsMinutes)||0};MOUNT.call=false;
  if(typeof addLog==='function')addLog('🐎',`Your ${R.name} waits in the stable at ${port.name}, ${MOUNT_KEEP} gold a day.`);
  return `The ${ship} has no hold for your ${R.name}: it waits in the stable at ${port.name}, ${MOUNT_KEEP} gold a day.`;}
/* each frame while it is aboard (mountAfter): true while it stays in the hold. It rides at her place; off with you when you are ashore near her */
function mountHoldTick(R,inW){if(typeof SHIP==='undefined'||!SHIP.mesh){if(!(worldState&&worldState.ship)){delete R.aboard;return false;}return true;}
  R.x=SHIP.x;R.z=SHIP.z;R.yaw=SHIP.yaw;
  if(!inW||SHIP.sailing||dead||!onGround||(typeof onDeck==='function'&&onDeck())||(WORLD.isSwimming&&WORLD.isSwimming()))return true;
  const p=SHIP.plat;const d=p?Math.hypot(Math.max(p.x0-px,0,px-p.x1),Math.max(p.z0-pz,0,pz-p.z1)):Math.hypot(SHIP.x-px,SHIP.z-pz);if(d>MOUNT_OFF)return true;
  const sx=px+Math.cos(yaw)*2,sz=pz-Math.sin(yaw)*2;let wet=false;try{wet=worldH(sx,sz)<SEA_Y-.3;}catch(e){} /* over the water off a quay: it stands where you do */
  R.x=wet?px:sx;R.z=wet?pz:sz;R.yaw=yaw;delete R.aboard;showMsg(`Your ${R.name} comes off the ${SHIP.name||'ship'} with you.`,'#c8b880');return false;}
/* shipSink's (86-world-crime.js): the hold goes down; the beast swims clear and is at its stable by dawn */
function mountShipSunk(){const R=mountRec();if(!R||!R.aboard)return '';delete R.aboard;const m=(worldState&&worldState.gameTimeAbsMinutes)||0;R.away=mountDawnAfter(m);R.owed=MOUNT_CARE;delete R.flee;
  if(typeof addLog==='function')addLog('🐎',`Your ${R.name} swam clear of the wreck. It will be at ${mountHomeName(R)} by dawn.`);return `Your ${R.name} swims clear; it will be at ${mountHomeName(R)} by dawn.`;}
