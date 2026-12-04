// v71 — Bash (block-bash). Fired from the mousedown handler when LMB is clicked
// while RMB is held (blocking) and a weapon or shield is equipped. Costs stamina
// like a swing, shares the swing cooldown (atkCd), deals NO damage — it staggers.
//
//   • Shield equipped → FULL force-break (drain max posture) on any breakable
//     enemy in the front cone.
//   • Bare / weapon-only → drain BASH_BARE_POSTURE; breaks weak enemies, dents brutes.
//
// A raised Shieldbearer guard (shieldUp) is IMMUNE (design call G) — bashing the
// thing whose entire job is to absorb a bash does nothing. Flank it or power it.
// Hits all eligible enemies in the cone (it's a shove, not a single-target poke);
// cleave caps don't apply since there's no damage to balance.
function doBash(){
  // Gate: must be in combat context, off cooldown, and have stamina. Mirrors the
  // attack() stamina-min gate so bash can't be spammed when gassed.
  if(isInterior()) return;
  const sh = EQ.offhand;
  const hasShield = sh && sh.shieldType === 'shield';
  const stCost = hasShield ? ((sh.armorW||4) * 1.5 + 4) : BASH_STAM_BARE;
  const stMin = stCost * 0.7;
  if(atkCd > 0 || stamina < stMin) return;
  const _swFactor = _weaponSwingFactor();
  atkCd = 0.5 * (1 - attrEff('swiftness')*0.01) * _swFactor;   // shares the swing recovery
  stamina = Math.max(0, stamina - _stamCost(stCost));
  // Visual: punch the shield/sword forward INTO the enemy (the 'bash' kind is a
  // big −Z thrust, not the parry's small jostle-and-twist). Pass a synthetic
  // attacker point dead-ahead so localForward ≈ 1 and the shove drives straight out.
  shieldImpact('bash', 30, px + fwdX, pz + fwdZ);
  sndBash(hasShield);
  if(typeof barricadeBash==='function'&&barricadeBash())return; /* S2411 — a gate's barricade takes the blow (68-dungeon-misc.js) */
  // Resolve against the active enemy list.
  const list = isOverworldZone() ? ZE : ENEMIES;
  let landed = false, anyGuard = false;
  for(const e of list){
    if(!e || e.dead || e.locked || e.aloft || (e.swim&&!e.ashore)) continue; /* S2624 — a seal hauled out can be shoved */ /* S1711 — nor a bird in the air; S1759 — nor a trout under the water */
    if(!isOverworldZone() && (e.floor !== currentFloor || e.disguised)) continue;
    const ex = e.x - px, ez = e.z - pz;
    const dist = Math.hypot(ex, ez);
    if(dist >= reachTo(e, BASH_RANGE)) continue; // S1035 — hull to hull (F2b)
    if((ex*fwdX + ez*fwdZ)/(dist||1) <= BASH_CONE_COS) continue;  // front cone only
    if(e.alert)skillUse('guard',1,e); /* S941 — a bash is a Guard use */
    e.alert = true;
    // Shieldbearer with guard up — immune. Flag for a one-shot feedback toast.
    if(e.shieldUp){ anyGuard = true; continue; }
    landed = true;
    if(typeof e.posture === 'number' && !isStaggered(e)){
      const now = performance.now()/1000;
      const broke = hasShield
        ? (applyPostureDamage(e, (e.maxPosture||999), now), true)   // shield = force-break
        : applyPostureDamage(e, BASH_BARE_POSTURE*bulwarkMult(), now);  // weapon = chunk; S1048 — Bulwark (Guard 50) ×1.5
      if(broke){
        staggered.push({e, t: POSTURE_BREAK_STUN});
        const body = enemyBodyMesh(e);
        const m = body && body.material;
        if(m && m.emissive){
          m.emissive.setHex(0xffaa00);
          setTimeout(()=>{ if(m && m.emissive) m.emissive.setHex(0); }, 220);
        }
      }
    }
  }
  if(landed) showMsg(hasShield ? '🛡️ Shield bash!' : '🛡️ Bash!', '#ffcc66');
  else if(anyGuard) showMsg("Bash glances off the raised shield.", '#cc8844');
  else showMsg('Bash!', '#888');
}
function attack(isPower, _isDeferred){
  if(typeof glassDown==='function')glassDown(); /* S2234 — a blow lowers the spyglass */
  if(playerStaggered(performance.now()/1000))return; // S281
  if(DRINK&&!_isDeferred)return; // S940 — no swing while you drink
  if(isOverworldZone()){attackZoneEnemies(isPower, _isDeferred);return;}
  // v62 — Power attack: hold LMB past POWER_CHARGE_THRESHOLD before release.
  // Requires a weapon equipped (bare-hand is the fallback path; no power
  // attack with empty hands). Falls through to normal attack if no weapon.
  // v62.8 — When called with _isDeferred=true, this is the second-phase fire
  // of a power attack that was committed in mouseup (stamina + cooldown were
  // already paid up front). Skip the cost gates and bookkeeping; jump
  // straight to swing-tween + sound + hit detection. Lets the visible swing
  // align with the end of the forward lunge instead of firing at release.
  const _w=EQ.weapon;
  const _isPow = !!(isPower && _w);
  // v66.1 — weight→speed factor scales swing duration AND cooldown together.
  const _swFactor = _weaponSwingFactor();
  if(!_isDeferred){
    const _wt=(_w&&_w.weight)||FISTS.weight;
    const _stMul = _isPow ? POWER_STAM_MULT : 1.0;
    const _stCost=_wt*7*_stMul;const _stMin=_wt*5*_stMul;
    if(atkCd>0)return;
    _exhaustedStrike=stamina<_stMin; if(_exhaustedStrike)flashStamina(); // v80 S9
    // Cooldown now scales with weapon weight (heavy = longer recovery), kept
    // in lockstep with the slower animation so a hammer can't be re-swung
    // before its longer swing would have finished.
    atkCd=.5*(1-attrEff('swiftness')*0.01)*(_isPow?POWER_ATK_CD_MULT:1)*_swFactor;
    stamina=Math.max(0,stamina-_stamCost(_stCost));
  }
  // S940 — the swing's times from the weapon's row in the attack table (74-strikes.js), the whoosh now and the hit at
  // its impact (v66.1, _pendingStrike); the chain and the commitment start here
  beginSwing(_isPow,_resolveDungeonStrike);
}
function _resolveDungeonStrike(_isPow){return resolvePlayerStrike(_isPow);} // S940 — the one resolver (74-strikes.js)
// v64 — fireArrow: spawn an arrow projectile and consume one from EQ.ammo.
//
// Routing: rides the existing BALLS[] (dungeon) / ZB[] (zone) projectile
// arrays alongside spells. The tickBalls / tickZoneBalls loops gain new
// branches that detect userData.isArrow and apply ranged damage via
// applyMeleeDamage with wType:'pierce' (or arrow-override).
//
// strength is the normalized 0..1 draw strength at release time.
// Final damage = (bow.atk roll + arrow.arrowDmg roll) × drawMult × finesseMult × resists,
// where drawMult interpolates BOW_DAMAGE_MULT_MIN → BOW_DAMAGE_MULT_MAX.
//
// Arrow geometry: small elongated box with a sub-cone tip + tail fletching.
// Built fresh per shot (no template caching yet — defer to Session 4 if perf
// becomes an issue; arrows are sparse compared to enemy orbs).
// S480 — an arrow's damage at the hit: a keyed foe (keyFoe) rolls the bow's and the arrow's spread from its own stream, as a
// swing does; anything else takes the roll made at release
function arrowRawFor(u,e){const R=u&&u.roll;if(!R||!e||!e.rng)return u.arrowDmg;
  const b=rollRange(R.bLo,R.bHi,foeRand(e)),a=rollRange(R.aLo,R.aHi,foeRand(e)); /* S2745 — both ends */return Math.max(1,Math.floor((b+a+R.lv)*R.m));}
// S2777 — ranged by job A (Michael's B on #2153, docs/design/ranged-by-job.md, the heads' table): an arrow's head by purpose, on the
// item as `arrowHead`. `beast` multiplies the roll on a beast of def 0–1, `armoured` on any foe of def `armDef` or more, `mult` always;
// the bodkin takes off none of the foe's def (half is taken today); the broadhead bleeds flesh; fire and ice carry Caor's and Sioc's
// hit riders at the word's own numbers (`RIDERS`), never the schools' 75 perks. A broadhead's slash is its item's `wType`.
const ARROW_HEADS={
  hunting:  {name:'Hunting',  beast:1.25,armoured:.6,armDef:2},
  broadhead:{name:'Broadhead',armoured:.8,armDef:3,bleed:true},
  bodkin:   {name:'Bodkin',   beast:.85,noDef:true},
  fire:     {name:'Fire',     mult:.7,rider:'caor'},
  ice:      {name:'Ice',      mult:.7,rider:'sioc'},
};
const ARROW_BLEED={dps:1.5,dur:6};
// a beast: the wolves, boars and hounds, the spiders, the bears, the eagle and the shark; a wisp is none
function arrowBeast(e){if(!e||foeUndead(e))return false;const n=e.baseType||e.baseName||e.name||'';if(/Wisp/.test(n))return false;
  return ['beast','spider','shark'].includes(foeFamily(e))||/Bear|Boar|Wolf|Hound|Stag|Elk/.test(n);}
// flesh bleeds: not the undead, the constructs (Golem, Gargoyle), the slimes, the wisps, the elementals
function arrowFlesh(e){if(!e||foeUndead(e))return false;const n=e.baseType||e.baseName||e.name||'';if(/Wisp|Golem|Gargoyle/.test(n))return false;
  return !['slime','elemental','wraith'].includes(foeFamily(e));}
function arrowHeadMult(head,e){const H=ARROW_HEADS[head];if(!H||!e)return 1;const d=e.def||0;let m=H.mult||1;
  if(H.beast&&d<=1&&arrowBeast(e))m*=H.beast;if(H.armoured&&d>=H.armDef)m*=H.armoured;return m;}
// the arrow's blow on e before the place's own terms (a dormant foe, the challenge): the resist, the roll, the luck, the head and the def
function arrowDealt(u,e){const wt=u.wType||'pierce',H=ARROW_HEADS[u.arrowHead];
  const resistMult=(e.resist&&typeof e.resist[wt]==='number')?e.resist[wt]:1.0;
  let dmg=Math.max(1,Math.floor(arrowRawFor(u,e)*resistMult*_fortuneCrit(e)*arrowHeadMult(u.arrowHead,e)));
  const defPierced=!!(H&&H.noDef);
  if(typeof e.def==='number'&&!defPierced)dmg=Math.max(1,dmg-Math.floor(e.def*0.5));
  return {dmg,resistMult,wt,defPierced};}
// the head's rider on a foe the arrow left standing: the bleed (not stacked: a second refreshes its time), the burn, the slow
function arrowRider(u,e,dealt){const H=ARROW_HEADS[u&&u.arrowHead];if(!H||!e||e.dead||e.hp<=0)return null;
  if(H.rider)return riderHit(e,H.rider,dealt,{arrow:true,caught:true});
  if(H.bleed&&arrowFlesh(e)){const now=playClockS,B=e._bleed;
    if(B&&B.until>now)B.until=now+ARROW_BLEED.dur;
    else e._bleed={dps:ARROW_BLEED.dps,until:now+ARROW_BLEED.dur,next:now+1,acc:0,dun:!!(lid&&lid.startsWith('dyn_')),key:laidKey()};
    RIDDEN.add(e);return {bleed:ARROW_BLEED.dur};}
  return null;}
// S2781 — the noise and the look (ranged by job B, Michael's B on #2153): an arrow of yours that plants in wood or stone draws the nearest
// unaware foe within 10 m that cannot see you to go and look; on earth or grass 5 m, in snow, mud or water none, and half in the rain.
// A gate is stone; the open world's landing is named by arrowLandSurfaceOW (S2953; earth until then, the page's *What must be true
// first*). The foe turns to the spot, walks there at 0.6 of its chase pace (12 s at most), scans for 6 s and goes home. It calls no
// pack, and its sight works all the while, so a careless step still alerts it. One foe a noise; one that has looked ignores noises for
// 30 s. All on the play clock; nothing is saved past the visit. The look is aimed at a spot, never at you: targetOf(e) is untouched.
const ARROW_NOISE_M={stone:10,wood:10,earth:5,grass:5,snow:0,mud:0,water:0},NOISE_RAIN=.5;
const LOOK_PACE=.6,LOOK_GO_MAX_S=12,LOOK_SCAN_S=6,LOOK_DEAF_S=30,LOOK_REACH=.8;
function arrowNoiseR(surface,isOW){let r=ARROW_NOISE_M[surface]||0;
  if(isOW&&typeof WX!=='undefined'&&(WX.type==='rain'||WX.type==='storm'))r*=NOISE_RAIN;return r;}
// the named action: a noise at (x, z); returns the foe it draws, or null
function arrowNoise(x,z,isOW,surface){const R=arrowNoiseR(surface||(isOW?'earth':'stone'),isOW);if(!(R>0))return null;const now=playClockS;
  const L=isOW?(typeof ZE!=='undefined'?ZE:[]):(typeof ENEMIES!=='undefined'?ENEMIES:[]);let best=null,bd=R+1e-9;
  for(const e of L){if(!e||e.dead||e.alert||e._agg||e._flee||e.isBoss||e.wild||e.dormant||e.disguised||e.locked||e.cloakSleep||(!isOW&&e.floor!==currentFloor))continue;
    if((e._lookDeaf||0)>now||(e._lookAt&&now<e._lookAt.until))continue;
    if(!isOW&&['slime','mimic'].includes(enemyPostureFamily(e)))continue;
    const d=Math.hypot(e.x-x,e.z-z);if(d>bd)continue;
    if(canSeePlayer(e,Math.hypot(e.x-px,e.z-pz),isOW?20:9))continue;best=e;bd=d;}
  if(!best)return null;best._lookAt={x,z,phase:'go',until:now+LOOK_GO_MAX_S};best._lookDeaf=now+LOOK_DEAF_S;return best;}
// S2953 — the open world's landing names its stuff, as the page asks once the world's solids name theirs (S1960's impactWorldSurface):
// into a solid, the solid's (a tree, a gate leaf, a yard's fence or a Mark house wood; a wall, a house, a rock, a bridge stone), probed
// up to 0.4 m on along the flight, since the world's solid test pads its boxes by 0.3 m; onto the ground, the footsteps' kind
// (groundKind: snow lying, mud after rain, a paved street or a crag stone, grass), with the sea and a river's or a lake's water water.
// Sand, gravel and a solid that names nothing count as earth, as every landing did before.
const ARROW_LAND_AS={stone:'stone',wood:'wood',snow:'snow',mud:'mud',water:'water',grass:'grass'};
function arrowLandSurfaceOW(x,y,z,dx,dz,solid){
  if(solid){const L=Math.hypot(dx||0,dz||0)||1;
    if(typeof impactWorldSolid==='function')for(let d=0;d<=.4+1e-6;d+=.1){const h=impactWorldSolid(x+dx/L*d,z+dz/L*d,y);if(h){return impactWorldSurface(h.s,h.S)||'earth';}}
    return 'earth';}
  try{if(typeof worldH==='function'&&worldH(x,z)<SEA_Y)return 'water';
    if(typeof ambFresh==='function'){const f=ambFresh(x,z,1);if(f&&f.d<=0)return 'water';}
    const k=typeof groundKind==='function'?groundKind(x,z):'earth';return ARROW_LAND_AS[k]||'earth';}catch(e){return 'earth';}}
// one step of a foe's look, from its unaware branch; true when it moved the foe this frame
function foeLookStep(e,dt,dun){const L=e&&e._lookAt;if(!L)return false;const now=playClockS;
  if(e.alert||e.dead||now>=L.until){e._lookAt=null;if(dun&&!e.alert&&!e.dead){e._homing=true;e.path=[];e.pathT=0;}return false;}
  const dx=L.x-e.x,dz=L.z-e.z,d=Math.hypot(dx,dz);
  if(L.phase==='go'){
    if(d<=LOOK_REACH){L.phase='scan';L.until=now+LOOK_SCAN_S;L.yaw=d>1e-3?Math.atan2(dx,dz):(e.combatYaw||0);L.t0=now;}
    else{const step=Math.min(d,(dun?dungeonChaseSpeed(e):chaseSpeed(e)*foeFootMult(e))*LOOK_PACE*dt);let nx=e.x+dx/d*step,nz=e.z+dz/d*step;
      if(dun){[nx,nz]=dSlide(e.x,e.z,dx/d*step,dz/d*step);}
      else if(currentZoneSolid(nx,nz)){nx=e.x;nz=e.z;const a0=Math.atan2(dx,dz); /* a tree or a wall in the way: it steps round it, 45° then 90° either side */
        for(const t of [.785,-.785,1.571,-1.571]){const qx=e.x+Math.sin(a0+t)*step,qz=e.z+Math.cos(a0+t)*step;if(!currentZoneSolid(qx,qz)){nx=qx;nz=qz;break;}}}
      if(Math.hypot(nx-e.x,nz-e.z)<step*.2){L.phase='scan';L.until=now+LOOK_SCAN_S;L.yaw=Math.atan2(dx,dz);L.t0=now;} /* the way is shut: it looks from here */
      e.x=nx;e.z=nz;e.combatYaw=Math.atan2(dx,dz);}}
  if(L.phase==='scan')e.combatYaw=L.yaw+Math.sin((now-L.t0)*1.2)*.9;
  if(dun){const hy=e.isWraith?Math.sin(swT*1.4+e.ph)*.12:0;e.mesh.position.set(e.x,e.baseY+hy,e.z);e.mesh.rotation.y=e.combatYaw;e.el.position.set(e.x,.8,e.z);}
  else{const y=foeY(e);e.mesh.position.set(e.x,y,e.z);e.el.position.set(e.x,y+.8,e.z);e.mesh.lookAt(e.x+Math.sin(e.combatYaw),y,e.z+Math.cos(e.combatYaw));}
  return true;}
// S2791 — the chandelier's rope (ranged by job B, Michael's B on #2153): an arrow of yours, of any head, that passes through a fort
// hall's chandelier rope within 1.2 m of its hook cuts it (D_CHANDELIERS, the look builder's S2785 records). The wheel falls freely to
// the floor, on the play clock, and its light goes out as it drops. Where it lands, every foe on that floor within 2 m of the spot
// under the hook takes 30 and the posture break's 1.5 s stagger (a Wolf or a Skeleton dies of it; a Hollowed, 40, stands staggered).
// Once a chandelier: it stays down for the visit, as a lit brazier stays lit, and is hung again with the fort. The rope is 2.2 cm; an
// arrow counts as in it within 12 cm of its axis. Nothing is saved past the visit.
const ROPE_HOOK_M=1.2,ROPE_HIT_M=.12,CHAND_FALL_DMG=30,CHAND_FALL_R=2,CHAND_STAGGER_S=1.5,CHAND_G=9.8;
function chandBase(c){return c.floor===2?FLOOR2_Y:0;}
// the arrow's step from (x0, y0, z0) to where it is now; the chandelier it cut, or null
function arrowRopeCut(a,x0,y0,z0){if(typeof D_CHANDELIERS==='undefined'||!D_CHANDELIERS.length||!a)return null;
  const x1=a.position.x,y1=a.position.y,z1=a.position.z,dx=x1-x0,dz=z1-z0,L2=dx*dx+dz*dz;
  for(const c of D_CHANDELIERS){if(c.down||c.floor!==currentFloor||!c.rope)continue;
    let t=L2>1e-12?((c.x-x0)*dx+(c.z-z0)*dz)/L2:0;t=Math.max(0,Math.min(1,t));
    if(Math.hypot(x0+dx*t-c.x,z0+dz*t-c.z)>c.rope.r+ROPE_HIT_M)continue;
    const y=y0+(y1-y0)*t-chandBase(c);if(y>c.rope.y1||y<Math.max(c.rope.y0,c.hookY-ROPE_HOOK_M))continue;
    if(dropChandelier(c))return c;}
  return null;}
// the named action: the chandelier c's rope parts and it falls; false if it is down already or not this fort's
function dropChandelier(c){if(!c||c.down||typeof D_CHANDELIERS==='undefined'||D_CHANDELIERS.indexOf(c)<0)return false;
  c.down=true;c.fallAt=playClockS;c.drop=Math.max(.1,c.ringY-.05);c.landAt=c.fallAt+Math.sqrt(2*c.drop/CHAND_G);c.landed=false;
  if(c.light){const i=TORCHES.findIndex(q=>q.l===c.light);if(i>=0)TORCHES.splice(i,1);c.light.intensity=0;if(c.light.parent)c.light.parent.remove(c.light);c.lightOut=c.light;c.light=null;} /* the scene's light pool keeps a source it swept, and skips one at 0 */
  if(c.mesh&&typeof INT_CHAND_MAT!=='undefined')c.mesh.traverse(o=>{if(o.isMesh&&o.material===INT_CHAND_MAT.flame)o.visible=false;});
  showMsg('The rope parts.','#c8b880');return true;}
// each frame below ground: a falling chandelier's drop, and what it lands on
function tickChandeliers(){if(typeof D_CHANDELIERS==='undefined')return;const now=playClockS;
  for(const c of D_CHANDELIERS){if(!c.down||c.landed)continue;const T=c.landAt-c.fallAt,f=T>0?Math.min(1,Math.max(0,(now-c.fallAt)/T)):1;
    if(c.mesh)c.mesh.position.y=chandBase(c)-c.drop*f*f;
    if(now>=c.landAt){c.landed=true;if(c.mesh)c.mesh.rotation.z=.12;chandelierLand(c);}}}
function chandelierLand(c){const hit=[];if(typeof sndPowerHit==='function')sndPowerHit();
  for(const e of (typeof ENEMIES!=='undefined'?ENEMIES:[])){if(!e||e.dead||e.floor!==c.floor||Math.hypot(e.x-c.x,e.z-c.z)>CHAND_FALL_R)continue;
    e.hp=Math.max(0,e.hp-CHAND_FALL_DMG);if(e.hpFg){e.hpFg.scale.x=e.hp/e.maxHp;e.hpFg.position.x=(e.hp/e.maxHp-1)*.275;}
    if(typeof dmgNum==='function')dmgNum(e,CHAND_FALL_DMG,{},{kind:''});
    if(e.hp<=0){killE(e,' (CHANDELIER)');hit.push(e);continue;}
    e.alert=true;
    if(typeof e.posture==='number'&&!isStaggered(e))applyPostureDamage(e,e.maxPosture||999,performance.now()/1000);
    if(!isStaggered(e)){staggered.push({e,t:CHAND_STAGGER_S});if(typeof staggerFlash==='function')staggerFlash(e);}
    hit.push(e);}
  c.hit=hit.length;return hit;}
// S2779 — the quiver key (ranged by job A, Michael's B on #2153): B while a bow or a crossbow is in hand turns the quiver to the next kind
// of its ammo in the bag (the first in the bag's order; the one put away goes to the bag's end, so B again walks them all). It takes 0.4 s,
// on the play clock, and no draw starts and no bolt is loosed while it turns; a draw held when it is pressed is let down.
const QUIVER_TURN_S=.4;let _quiverUntil=0;
function quiverTurning(){return playClockS<_quiverUntil;}
function quiverTurn(){if(!_isBowEquipped()&&!_isCrossbowEquipped())return false;
  const kind=_isCrossbowEquipped()?'bolt':'arrow',cur=EQ.ammo&&(EQ.ammo.qty||0)>0&&(EQ.ammo.ammoType||'arrow')===kind?EQ.ammo:null;
  const i=BAG.findIndex(b=>b&&b.type==='ammo'&&(b.ammoType||'arrow')===kind&&(b.qty||0)>0&&(!cur||b.name!==cur.name));
  if(i<0){showMsg(kind==='bolt'?'No other bolts in the bag.':'No other arrows in the bag.','#cc8844');return false;}
  const it=BAG[i];BAG.splice(i,1);if(EQ.ammo&&EQ.ammo.name&&(EQ.ammo.qty||0)>0)bagAdd({...EQ.ammo});EQ.ammo={...it};
  _quiverUntil=playClockS+QUIVER_TURN_S;if(_bowDrawing){_bowDrawing=false;_bowDrawT=0;}
  if(typeof sndEquipItem==='function')sndEquipItem(it);showMsg(`🏹 ${it.name} — ${it.qty} in the quiver`,'#c8a878');
  if(typeof renderInv==='function')renderInv();return true;}
// S1457 — the crossbow's shot (#745 2 A): a click while spanned, with bolts in the quiver, shoots at once; the span starts over
function xbowShoot(){
  if(quiverTurning())return false; /* S2779 — the quiver turning */
  if(!_hasArrows()){sndBowEmpty();showMsg('No bolts equipped.','#cc8844');return false;}
  if(!xbowSpanned()){showMsg('The crossbow is not spanned yet.','#aaa');return false;}
  stamina=Math.max(0,stamina-_stamCost(BOW_RELEASE_STAM_COST));
  XBOW.spanT=0;fireArrow(1,{xbow:true});return true;
}
function fireArrow(strength,o){
  const xb=!!(o&&o.xbow);
  const ammo = EQ.ammo;
  const bow = EQ.weapon;
  if(!ammo || !bow) return; // defensive — caller already checked
  _offenceS=playClockS; /* S408 */
  // ── Consume one arrow ─────────────────────────────────────────
  ammo.qty = Math.max(0, (ammo.qty||0) - 1);
  const arrowsLeft = ammo.qty;
  if(arrowsLeft <= 0){
    // Empty stack — clear the slot. Player keeps the (now zero-qty) item
    // out of view; future arrows must be re-equipped from BAG.
    EQ.ammo = null;
  }
  // ── Damage roll ───────────────────────────────────────────────
  // Bow contribution (atk roll, scales with material tier).
  const bowLo = bow.atk ? bow.atk[0] : 6;
  const bowHi = bow.atk ? bow.atk[1] : 10;
  const bowRoll = rollRange(bowLo, bowHi, Math.random()); /* S2745 — both ends of the range */
  // Arrow contribution (per-arrow type).
  const aLo = (ammo.arrowDmg && ammo.arrowDmg[0]) || 0;
  const aHi = (ammo.arrowDmg && ammo.arrowDmg[1]) || 0;
  const arrowRoll = rollRange(aLo, aHi, Math.random());
  // Draw scaling — linear MIN..MAX over strength 0..1.
  const drawMult = xb ? BOW_DAMAGE_MULT_MAX * XBOW_DMG_MULT : BOW_DAMAGE_MULT_MIN + (bowNow().mult - BOW_DAMAGE_MULT_MIN) * strength; /* S1457 — a crossbow: the full draw ×1.15; S1549 — a longbow's full draw ×1.70, a war bow's ×2.00 */
  // Finesse — bow's primary attribute, mirrors Might’s melee scaling (ATTR_DMG_PER_POINT).
  const finesseMult = 1 + attrEff('finesse') * BOW_FINESSE_DMG;
  // S941 — the Bow skill carries the damage (skills and perks A); the per-level floor is gone.
  const rawDmg = Math.max(1, Math.floor((bowRoll + arrowRoll) * skillMult('bow') * drawMult * finesseMult * _buffMult('bowDmg',1))); /* S1483 — a tincture's Fortify Bow */
  // ── Resolve damage type ───────────────────────────────────────
  // Arrow overrides bow's wType (per lore: silver/broadhead arrows). Iron
  // arrows omit wType → falls through to bow's 'pierce'.
  const wTypeResolved = ammo.wType || bow.wType || 'pierce';
  // ── Arrow mesh ────────────────────────────────────────────────
  const arrowGroup = new THREE.Group();
  const shaftMat = new THREE.MeshLambertMaterial({color:0x886040});
  const tipMat = new THREE.MeshLambertMaterial({color:ammo.matCol||0xa8b0b8});
  const fletchMat = new THREE.MeshLambertMaterial({color:0xddd8c0});
  // Shaft — slender box, long Z-axis (orientation handled after spawn)
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(.04,.04,.6), shaftMat);
  arrowGroup.add(shaft);
  // Arrowhead (tip) at +Z end
  const tip = new THREE.Mesh(new THREE.ConeGeometry(.04,.12,4), tipMat);
  tip.rotation.x = Math.PI/2;
  tip.position.z = .36;
  arrowGroup.add(tip);
  // Fletching at -Z end (three small fins)
  for(let f=0;f<3;f++){
    const ang = f * (Math.PI*2/3);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(.005,.05,.10), fletchMat);
    fin.position.set(Math.cos(ang)*.04, Math.sin(ang)*.04, -.28);
    fin.rotation.z = ang;
    arrowGroup.add(fin);
  }
  // ── Spawn position + velocity ────────────────────────────────
  const isOW = isOverworldZone();
  const sc = isOW ? scene : dScene;
  const groundY = isOW ? activeTerrainH(px,pz) : (currentFloor===2?FLOOR2_Y:0);
  // Spawn at eye-height in front of player, slightly to right of camera
  // (matches the bow viewmodel's right-hand grip).
  const spawnY = groundY + (_eyeHeightCur||0.92);
  const spawnX = px + fwdX*0.5 + rgtX*0.15;
  const spawnZ = pz + fwdZ*0.5 + rgtZ*0.15;
  arrowGroup.position.set(spawnX, spawnY, spawnZ);
  const _tpShot = tpShotFrom('L', sc);
  if(_tpShot) arrowGroup.position.copy(_tpShot.from);
  // v64.1 — Speed scales with draw strength (mirrors damage scaling). A weak
  // shot fires slower (more readable, more arc-feeling); a full draw snaps.
  const speedMult = ARROW_SPEED_MULT_MIN + (ARROW_SPEED_MULT_MAX - ARROW_SPEED_MULT_MIN) * strength;
  const arrowSpd = (xb ? ARROW_SPEED : bowNow().speed) * speedMult; /* S1549 — a longbow's 33, a war bow's 36 */
  // S1028 — the aim's sway (bowSway, 10-player.js): the line the arrow leaves on is turned by the drift of a long full draw
  const _sw = xb ? {yaw:0,pitch:0} : bowSway(); /* S1457 — a crossbow does not sway */
  const _ay = (_tpShot ? Math.atan2(-_tpShot.dir.x, -_tpShot.dir.z) : yaw) + _sw.yaw;
  const _ap = (_tpShot ? Math.asin(Math.max(-1, Math.min(1, _tpShot.dir.y))) : pitch) + _sw.pitch;
  const vx = -Math.sin(_ay) * Math.cos(_ap) * arrowSpd;
  const vz = -Math.cos(_ay) * Math.cos(_ap) * arrowSpd;
  const vy = Math.sin(_ap) * arrowSpd;
  // Orient arrow group so its +Z axis points along the velocity vector.
  // We use the same yaw-based lookAt as enemies — three-point trig.
  arrowGroup.rotation.y = Math.atan2(vx, vz);
  arrowGroup.rotation.x = -Math.asin(vy / arrowSpd);
  arrowGroup.userData = {
    vx, vy, vz,
    life: ARROW_LIFE,
    isArrow: true,
    arrowDmg: rawDmg,
    // S480 — the roll's terms, so the hit rolls the spread on the struck foe's stream (arrowRawFor); arrowDmg is the roll
    // for a target with no id
    roll: {bLo: bowLo, bHi: bowHi, aLo, aHi, lv: 0, m: skillMult('bow') * drawMult * finesseMult}, /* S941 — no level floor; the Bow skill in the multiplier */
    wType: wTypeResolved,
    arrowHead: ammo.arrowHead || null, /* S2777 — the head by purpose (ARROW_HEADS) */
    // Carry source-bow ref for hit-message attribution (no need to retain
    // ammo ref — damage was already rolled).
    bowName: bow.name,
    // S982 — Long eye measures the flight from here; Through is a full draw at Bow 100
    longEye: perk('bow',75), x0: arrowGroup.position.x, z0: arrowGroup.position.z,
    through: perk('bow',100) && strength >= 1,
  };
  sc.add(arrowGroup);
  if(isOW) ZB.push(arrowGroup); else BALLS.push(arrowGroup);
  if(isOW && typeof buttsLoose === 'function') buttsLoose(arrowGroup); /* S2314 — an arrow from Riverfair's mark is the end's next */
  // ── Audio + feedback ─────────────────────────────────────────
  sndBowRelease(strength);
  // Light HUD feedback — strength readout + arrows-remaining nudge so the
  // player learns the rhythm. Shorter than melee hit messages because the
  // arrow flight itself is the primary feedback channel.
  const pct = Math.round(strength*100);
  showMsg(xb?`🏹 Loosed — ${arrowsLeft} bolts left`:`🏹 Fired (${pct}% draw) — ${arrowsLeft} arrows left`,'#c8a878');
  // Stats tracking — reuse the existing arrowsFired counter if present,
  // otherwise add it. lvAct is per-life stats; lifetime stats go elsewhere.
  if(typeof lvAct.arrowsFired === 'number') lvAct.arrowsFired++;
  else lvAct.arrowsFired = 1;
}
function killE(e,tag=''){
  if(typeof WORLD!=='undefined'&&!e._guildCounted){e._guildCounted=true;WORLD.guild.onKill(e,'dungeon');} // v80 S12
  e.dead=true;e.el.intensity=0;unstagger(e);
  if(e.master&&currentPortal&&typeof slayMaster==='function')slayMaster(currentPortal); /* S694 — the master dies once, at the blow */
  if(e._slamRing)e._slamRing.visible=false;if(e._chargeLine)e._chargeLine.visible=false;e._charge=null; /* S2864 */
  if(typeof parryFlashEnd==='function')parryFlashEnd(e); /* S564 — a foe killed while parried falls in its own colours */
  sndEnemyDeath();kills++;lvAct.kills++;xp+=Math.round(e.maxHp*_buffMult('xpBoost',1));chkLvl();
  // Quest progress — dungeon kill events
  if(currentPortal){
    checkQuestProgress('kill_in_dungeon',{seed:currentPortal.seed});
    checkQuestProgress('kill_on_dungeon_floor',{seed:currentPortal.seed,floor:currentFloor});
    checkQuestProgress('kill_in_zone',{zone:(currentPortal.zone==='world'?((WORLD_DUNGEONS.find(d=>d.seed===currentPortal.seed)||{}).zone||'world'):currentPortal.zone)||'overworld'}); // v80 S240 — a world door counts as its canonical dungeon's zone (Q6: Ironhaven's dungeons)
  }
  // Notable kill logging
  const isBrute=e.name==='Cave Troll'||e.name==='Golem';
  const firstKill=!seenEnemyTypes.has(e.name);
  if(firstKill){seenEnemyTypes.add(e.name);addLog('⚔','First blood — slew '+foeLogName(e));}
  else if(isBrute){addLog('⚔','Slew '+foeLogName(e)+' in '+(currentPortal?currentPortal.name:'the old gate'));}
  else if(kills===10||kills===25||kills===50||kills===100){addLog('⚔',kills+' enemies slain');}
  // Slump mesh — rotate to lie flat, tint dark
  // Floor base: wraith baseY includes float offset, so use the floor's ground Y
  const floorGroundY=e.floor===2?FLOOR2_Y:0;
  // S419 — a people-bodied foe falls as a ragdoll on the floor (Michael's C on #102); the rest slump as before
  if(!(typeof ragdollFoe==='function'&&ragdollFoe(e,tag,()=>floorGroundY,(x,z)=>dSolid(x,z)))){
  e.mesh.rotation.z=Math.PI/2;
  e.mesh.position.y=floorGroundY+0.15;}
  e.mesh.traverse(c=>{if(c.isMesh&&c.material){c.material=c.material.clone();c.material.color.multiplyScalar(.35);if(c.material.emissive&&c.material.emissive.getHex()===0xffaa00)c.material.emissive.setHex(0);}}); /* S626 — a guard-break flash still on at the kill: its timer clears the old material, not this clone */
  // Hide HP bar
  e.hpFg.visible=false;if(e.hpFg.parent)e.hpFg.parent.children.forEach(c=>{if(c.geometry&&c.geometry.type==='PlaneGeometry')c.visible=false;});
  // Loot glow — small pulsing light over corpse, at correct floor height
  const lootY=floorGroundY+0.5;
  const lootGl=new THREE.PointLight(0xffcc44,1.2,3);lootGl.position.set(e.x,lootY,e.z);dScene.add(lootGl);
  const lootSparkTmpl=SPELL_ORB_TEMPLATES['lootSpark'];
  const lootSpark=lootSparkTmpl?lootSparkTmpl.clone():new THREE.Mesh(new THREE.SphereGeometry(.06,5,5),new THREE.MeshBasicMaterial({color:0xffdd66}));
  lootSpark.position.set(e.x,lootY,e.z);dScene.add(lootSpark);
  // Roll corpse loot — uses lootDropChance for first item roll, then 25% bonus roll for a second.
  // Items array (possibly empty) — panel displays and the prompt hides once items.length===0.
  const ds = currentPortal?currentPortal.diffScale:null;
  const th = currentPortal?currentPortal.theme:null;
  const items = rollContainerLoot('corpse', ds, th, lootDropChance(e), e.id?`${e.id}:corpse:${lootDay()}`:undefined, e.tier); // S478 — a keyed foe's corpse rolls on its id
  if(e.elite&&typeof foeEliteLoot==='function')foeEliteLoot(e,items,ds,th); /* S2855 — an elite's one more roll */
  bodyMeat(e,items,e.id?`${e.id}:corpse:${lootDay()}`:undefined); /* S1486 — meat off a bear, a boar or a wolf */
  bodyHide(e,items); /* S2123 — its hide, for a skinning knife */
  bodyPicks(e,items,e.id?`${e.id}:corpse:${lootDay()}`:undefined); // S633 — a bandit's, kobold's, skeleton's or goblin's body may hold picks (#191 A)
  const drops = items.length > 0;
  CORPSES.push({id:e.id?`${e.id}:corpse`:null,x:e.x,z:e.z,name:e.name,looted:false,items,gl:lootGl,spark:lootSpark,age:0,floorY:floorGroundY,displayName:e.name,body:e.mesh});
  if(drops){showMsg(`${e.name} slain!${tag} Press E to loot.`,'#c8a84a');}
  else{showMsg(`${e.name} slain!${tag}`,'#888');lootGl.intensity=0;lootSpark.visible=false;}
  // Slime split — spawns 2 Small Slimes at the kill point. Flag is on the base def and copied via baseType check.
  // Small Slimes are themselves regular enemies (no further splitting since base def lacks splitsOnDeath).
  if(e.baseType === 'Slime' && e.variant !== 'small'){
    // Skip if this is already a Small Slime that got here somehow
    const smallDef = {col:0x5fd85f,hp:10,spd:0.75,scale:0.42,buildFn:'slime',dmgMult:1.2,ranged:false,eyeCol:0xffdd44,light:0x44ff44,def:0,resist:{cloch:1.35,tine:1.5,uisce:0.7}};
    const splitAt=slimeSplitSpots(e);
    for(let s=0; s<2&&_dungeonBuildEnemy; s++){
      // S481 — where the two fall is the slain slime's own roll, and each is keyed by it: <slime's id>:s<k> (co-op rules)
      const sx = splitAt[s][0], sz = splitAt[s][1];
      const nb = _dungeonBuildEnemy(smallDef);
      const byE = (0)+floorGroundY; // slimes sit on floor
      nb.g.position.set(sx, byE, sz);
      dScene.add(nb.g);
      const el = new THREE.PointLight(dunSlimeLight(smallDef.light), 0.5, 3); el.position.set(sx, byE+0.5, sz); dScene.add(el);
      ENEMIES.push({x:sx, z:sz, hp:smallDef.hp, maxHp:smallDef.hp, mesh:nb.g, hpFg:nb.hpFg, limbs:nb.limbs, el,
        name:'Small Slime', spd:smallDef.spd, size:smallDef.scale||1, dead:false, alert:true, atkCd:0.5, ph:Math.random()*Math.PI*2,
        path:[], pathT:0, _origCol:smallDef.col, baseY:byE, isWraith:false, atkAnim:0, atkDir:{x:0,z:0},
        walkT:Math.random()*Math.PI*2, ranged:false, rangedCd:0, dmgMult:smallDef.dmgMult, hasCried:true,
        floor:e.floor, def:smallDef.def, resist:smallDef.resist, baseType:'Slime', variant:'small',
        drainCd:0, disguised:false, dormant:false, fleeT:0, telegraphT:0, telegraphMax:0,
        buildFn:'slime', combatYaw:Math.random()*Math.PI*2});
      if(e.id)keyFoe(ENEMIES[ENEMIES.length-1],e.id+':s'+s);
      // v61gj — Posture init for split-spawned Small Slime
      initPosture(ENEMIES[ENEMIES.length-1]);
    }
    showMsg(`The Slime splits!`, '#88ff88');
  }
}
// S1686 — the split's two fall either side of the slain slime, clear of its puddle (S1630: 1.3 its width, so 0.65 × its size
// from its middle), with a Small Slime's 0.21 and a hand's breadth more: 0.755 m at the Slime's 0.7. They fell within 0.6 m in
// each axis on the corpse, so one sat on the puddle and hid the slump (the critic, 31 Oct). One bearing from the slime's own roll
// (co-op rules); a side in a wall, a pool or a chasm's air turns the bearing by 45° until both stand clear, then comes in to
// half the reach, then onto the corpse as before.
function slimeSplitSpots(e){
  const d=0.65*(e.size||0.7)+0.3, a0=foeRand(e)*Math.PI*2, blk=typeof dBlkF==='function'?dBlkF:(typeof dBlk==='function'?dBlk:()=>false);
  for(const k of [1,0.5]){for(let i=0;i<8;i++){const a=a0+i*Math.PI/4,cx=Math.sin(a)*d*k,cz=Math.cos(a)*d*k;
    const A=[e.x+cx,e.z+cz],B=[e.x-cx,e.z-cz];if(!blk(A[0],A[1])&&!blk(B[0],B[1]))return [A,B];}}
  return [[e.x,e.z],[e.x,e.z]];
}
// v80 S9 — experience banks; the level is taken when you sleep (inn, home, camp bedroll, fort cot).
let _lvlReadyShown=false;
function chkLvl(){
  try{const b=document.getElementById('lvready');if(b)b.style.display=levelReady()?'inline-block':'none';}catch(e){} /* S952 — the level comes on skill marks, not xp */
  if(levelReady()&&!_lvlReadyShown){_lvlReadyShown=true;showMsg('You feel ready to advance — find a bed and rest.','#e8d8a0',{kind:'level',title:`Level ${level+1}`,line:'You feel ready to advance — find a bed and rest.'});addLog('✨','Ready to level. Rest in a bed.');}
}
function takeLevelIfReady(){
  if(!levelReady()||luOpen)return false;
  levelMarks=Math.max(0,levelMarks-marksNeeded(level));level++;maxStamina+=10;stamina=Math.min(stamina+10,maxStamina);_lvlReadyShown=false;try{const b=document.getElementById('lvready');if(b)b.style.display=levelReady()?'inline-block':'none';}catch(e){}
  sndLevelUp();openLevelUp();return true;
}
// S685 — the caster's own rolls (co-op rules): an Impression's wild chance, its pattern and a scatter's swing draw from a
// stream keyed by where you cast (the house, the dungeon's floor, or the world's chunk), the game minute and the count of
// casts in that minute, not Math.random. Loaded back at the same minute in the same place, the same casts go the same way.
let _castMin=null,_castN=0;
function casterHereKey(){
  if(typeof currentHouse!=='undefined'&&currentHouse&&currentHouse.id)return 'h:'+currentHouse.id;
  if(activeZoneId==='dungeon'&&typeof currentPortal!=='undefined'&&currentPortal)return 'd:'+dKeyOf(currentPortal,currentFloor||1);
  if(activeZoneId==='world'){const C=(typeof WORLD!=='undefined'&&WORLD.CHUNK)||64;return 'w:'+Math.floor(px/C)+','+Math.floor(pz/C);}
  return 'z:'+activeZoneId;
}
function casterRand(spId){
  const m=Math.floor(worldState.gameTimeAbsMinutes||0),here=casterHereKey();
  if(_castMin!==here+':'+m){_castMin=here+':'+m;_castN=0;}
  return seededRng('wild',_castMin+':'+(_castN++)+':'+spId);
}
// S1575 — the Cast row's clock, on performance.now() (a dropped frame never moves it): the wind-up runs until the release, and
// another cast waits the row's recovery after it. A buff or a fizzle has no wind-up of its own and leaves both clear.
let _castReleaseAt=0,_castFreeAt=0;
function castMark(tellS){const t=performance.now()/1000;_castReleaseAt=t+tellS;_castFreeAt=_castReleaseAt+WEAPON_ATTACKS.Cast.recovery;}
function castWinding(){return performance.now()/1000<_castReleaseAt;}
function castRecovering(){return performance.now()/1000<_castFreeAt;}
function castSpell(rel){if(typeof mountRiding==='function'&&mountRiding())return; /* S2987 — no casting from the saddle (riding A) */ /* S1854 — rel: an orb's kept Sent entry, let go (orbRelease) */
  if(!rel&&ORB_KEPT&&typeof orbHeld==='function'&&orbHeld()){orbRelease();return;} /* S1854 — the orb's next F lets its word go */
  // Empty-knownWords hint — one of the two signals (along with HUD dimming) that there are carvings to find.
  if(!activeSpellId||Object.keys(knownWords).length===0){
    if(Object.keys(knownWords).length){showMsg('The words you hold are not yet spells you can cast.','#a8a8d4');return;} /* S1586 — a new word from a carving, before its forms are built */
    showMsg('You know no magic. Words are carved into the walls deep in the gates.','#a8a8d4');
    return;
  }
  {const lb=rel||spellBook[bookSync()];if(lb&&lb.form==='laid'){castLaid(lb);return;}if(lb&&lb.form==='held'){castHeld(lb);return;}if(lb&&lb.form==='touched'){if(!rel&&orbRaised())castOrbKeep(lb);else castTouched(lb);return;}} /* S1854 — touched into the orb */ /* S1590 — a laid entry (64-spells.js); S1601 — a held one; S1603 — a touched one */
  const sp=SPELLS.find(s=>s.id===(rel?rel.word:activeSpellId));
  if(!sp){showMsg('Spell not learned!','#6688cc');return;}
  const tier=effTier(sp.id); /* S1346 — a great gate torn or bound moves the tier cast */
  if(!tier){showMsg('Spell not learned!','#6688cc');return;}

  // Block re-cast while hand animation is in flight — prevents double-spawns and tangled state
  if(isCasting()||castRecovering()){return;} /* S1575 — and the Cast row's 0.30 s after the release */
  // S1575 — the spell F casts is the book's entry for it (magic B): its form, its word, its rider, and wordCost's mana. Until the
  // composing page, the book holds only Novice forms, Sent for the bolts and Worn for the rest, as the spells always cast.
  const bk=rel||spellBook[bookSync()]||{form:bookFormFor(sp.id)||'sent',word:sp.id,rider:null};
  if(!rel&&bk.form==='sent'&&orbRaised()){castOrbKeep(bk);return;} /* S1854 — sent into the orb */
  const actualCost=rel?0:wordCost(bk.word,bk.form,bk.rider,{tier}); /* S941 — the school's skill sets the cost, inside wordCost since S1575 */
  const short=Math.max(0,actualCost-Math.floor(mana)),blood=short*OVERCAST_HP; /* S1571 — the overcast */
  if(short&&PHP-blood<1){showMsg(`Not enough mana! (need ${actualCost})`,'#6688cc');return;}
  if(spCd>0&&!rel){showMsg('Cooling down...','#6688cc');return;}
  const paid=actualCost-short;mana=Math.max(0,mana-actualCost);_offenceS=playClockS; /* S408 */
  if(short){PHP-=blood;PPOST.stagUntil=Math.max(PPOST.stagUntil,performance.now()/1000+OVERCAST_STAGGER_S);blocking=false;powerCharging=false;powerCharge=0;
    lvAct.damageTaken+=blood;updateHUD();showMsg(`Not enough mana: the word takes ${blood} health.`,'#d48a8a');}
  if(sp.role==='buff'&&SKILL_DEF[sp.school])skillUse(sp.school,1,'cast'); /* S941 — a cast that does something */
  spCd=spellCooldown(sp,tier);

  const dispName=spellDisplayName(sp,tier);

  // ── Wild effects at Impression tier ───────────────────────────
  // Tier 1 spells have a chance to roll a pattern from the spell's `wild` list.
  // Effect is applied BEFORE the normal cast body — fizzle short-circuits the cast,
  // scatter perturbs aim, backlash deals self-damage after resolution.
  let wildPattern=null;
  let selfDmgOnResolve=0;
  let aimJitter=0; // radians added to yaw for scatter
  const mixed=bk.rider&&riderMixedWild(bk.word,bk.rider); /* S1602 — two schools: 10% wild at any tier until both reach 25 */
  const wr=((tier===1||mixed) && sp.wild && sp.wild.length)?casterRand(sp.id):null;
  if(wr && wr()<(tier===1?wordWildChance(sp.id):0)+(mixed?mixedWildChance():0)){ /* S1623 — Steady voice */
    wildPattern=sp.wild[Math.floor(wr()*sp.wild.length)];
    if(wildPattern==='fizzle'){
      // Half-refund mana, nothing else happens. Brief hand-raise with no orb release.
      mana=Math.min(effMaxMana(),mana+Math.round(paid*0.5)); /* S1571 — half of the mana paid; health spent stays spent */
      showMsg(`${sp.ico} ${sp.nameIr} fizzles — the shape will not hold.`,'#8a8ac8');
      // Still show the hand animation to hint at the failed cast — but mark type so no projectile spawns
      startCastAnim(sp, 'fizzle');
      return;
    } else if(wildPattern==='scatter'){
      aimJitter=(wr()*2-1)*(20*Math.PI/180); // ±20°
      showMsg(`${sp.ico} ${sp.nameIr} wavers in the casting...`,'#a8a8d4');
    } else if(wildPattern==='backlash'){
      // Telegraph; actual damage applied after cast body runs.
      selfDmgOnResolve=0.15;
      showMsg(`${sp.ico} ${sp.nameIr} bites back at you...`,'#d48a8a');
    } else if(wildPattern==='reversal'){
      // For Leigheas: brief inverse before the heal — 1s light damage.
      PHP=Math.max(1,PHP-Math.round(spellHealMag(sp,tier)*0.3));
      showMsg(`${sp.nameIr} stings before it soothes...`,'#d48a8a');
    }
  }

  if(typeof WORLD!=='undefined'&&isInterior())WORLD.guild.onCast(sp); /* S672 — the hearth task: a spell that went off, not a press of F */
  // Animation type: projectile spells use the forward-thrust curve; heal/self uses the raise-up curve
  if(bk.form==='worn'&&bk.word==='dul_thart'){if(SKILL_DEF[sp.school])skillUse(sp.school,1,'cast');startCastAnim(sp,'self');showMsg(`${sp.ico} ${sp.nameEn} — ${phaseWord()}s`,'#c0e0ff');return;} /* S1628 — Dul Thart worn: the phase */
  if(sp.role==='buff'){startCastAnim(sp,'self');applySpellBuff(sp,tier);return;} // v80 — self spells
  const animType = sp.role==='heal' ? 'self' : 'projectile';
  startCastAnim(sp, animType);
  // Charge-up sound — per-school ambient buildup that plays during the cast animation.
  // Fizzle is the one case where the charge still plays (the shape almost held) — reinforces the failed-cast fiction.
  if(!rel)sndSpellCharge(sp.school);

  // Delay the actual projectile/heal resolution to the release frame of the animation (60% through).
  // This creates the classic telegraph-then-release rhythm players expect from spellcasting.
  const releaseDelayMs = rel?0:Math.round(castTell()*1000); /* S1854 — the orb lets it go at once */ /* S1575 — the Cast row's wind-up (was 60% of the hand's 0.55 s) */
  castMark(releaseDelayMs/1000);
  // Snapshot aim state at the moment of release so the spell follows where you WERE looking when you pressed F,
  // NOT wherever you've moved the camera during the 330ms animation. This prevents late-frame yaw changes from
  // making wild-looking misfires feel like bugs. Right vector snapped too so weapon-tip spawn position is stable.
  const snapFwdX=fwdX, snapFwdZ=fwdZ, snapRgtX=rgtX, snapRgtZ=rgtZ;
  const snapPitch=pitch, snapPx=px, snapPz=pz;
  const snapIsOW=isOverworldZone(), snapScene=snapIsOW?scene:dScene, snapFloor=currentFloor;
  const snapKey=laidKey(); /* S1618 — the place the cast began in */
  const snapAim=thirdPerson?tpAimPoint():null; // S175 — the crosshair's point at the click, as the rest is snapped

  setTimeout(()=>{
    // Main cast SFX fires at release so the sound lines up with the visual release and projectile spawn.
    sndSpell(sp.id, tier);
    // ── Projectile spells ────────────────────────────────────────
    if(sp.speed>0){
      const template=SPELL_ORB_TEMPLATES[sp.id];
      const fb=template?template.clone():new THREE.Group();
      if(!template){
        fb.add(new THREE.Mesh(new THREE.SphereGeometry(.1,8,8),new THREE.MeshBasicMaterial({color:sp.col})));
        fb.add(new THREE.Mesh(new THREE.SphereGeometry(.2,8,8),new THREE.MeshBasicMaterial({color:sp.glowCol,transparent:true,opacity:.3})));
      }
      const TIER_SCALE=[1.0, 1.35, 1.75][tier-1];
      const TIER_LIGHT=[2.5, 3.8, 5.5][tier-1];
      const TIER_RANGE=[6, 8, 11][tier-1];
      fb.scale.setScalar(TIER_SCALE);
      fb.add(new THREE.PointLight(sp.glowCol, TIER_LIGHT, TIER_RANGE));
      if(tier===3){
        const halo=new THREE.Mesh(
          new THREE.TorusGeometry(0.32,0.035,6,20),
          new THREE.MeshBasicMaterial({color:sp.glowCol,transparent:true,opacity:0.75,side:THREE.DoubleSide})
        );
        halo.rotation.x=Math.PI/2;
        fb.add(halo);
        fb.userData._halo=halo;
      }
      // Weapon-tip spawn approximation — offsets from player center using the snapped right + forward vectors.
      // Right: ~0.3u (weapon is in right hand); Forward: ~0.7u (extended at peak of thrust); Up: ~1.0u (shoulder height).
      // Matches the visual position of the cast orb on the sword tip during the release frame.
      const groundY = snapIsOW?activeTerrainH(snapPx,snapPz):(snapFloor===2?FLOOR2_Y:0);
      const spellBaseY = groundY + 1.0;
      /* S1864 — an orb's kept word leaves the orb, in the left hand (magical-implements.md B: "The release leaves from the left hand") */
      const _side = rel ? -0.3 : 0.3;
      const spawnX = snapPx + snapRgtX*_side + snapFwdX*0.7;
      const spawnZ = snapPz + snapRgtZ*_side + snapFwdZ*0.7;
      fb.position.set(spawnX, spellBaseY, spawnZ);
      const _tpShot=tpShotFrom(rel?'L':'R',snapScene,snapAim);
      if(_tpShot)fb.position.copy(_tpShot.from);
      const cosPitch=_tpShot?Math.hypot(_tpShot.dir.x,_tpShot.dir.z):Math.cos(snapPitch);
      const cj=Math.cos(aimJitter), sj=Math.sin(aimJitter);
      const _fx=_tpShot?_tpShot.dir.x/(cosPitch||1):snapFwdX, _fz=_tpShot?_tpShot.dir.z/(cosPitch||1):snapFwdZ;
      const aimFwdX = _fx*cj - _fz*sj;
      const aimFwdZ = _fx*sj + _fz*cj;
      const vx=aimFwdX*sp.speed*cosPitch;
      const vz=aimFwdZ*sp.speed*cosPitch;
      const vy=_tpShot?_tpShot.dir.y*sp.speed:Math.sin(snapPitch)*sp.speed;
      fb.userData={vx,vy,vz,life:3*sentReachMult(),spell:sp,tier,rider:bk.rider||null,_halo:fb.userData._halo}; /* S1602 — the joined word's rider rides the bolt */
      snapScene.add(fb);
      if(snapIsOW)ZB.push(fb); else BALLS.push(fb);

      // Cast flash at release — at the weapon tip, not the player center
      const flash=new THREE.PointLight(sp.glowCol, TIER_LIGHT*0.9, TIER_RANGE*0.7);
      flash.position.copy(fb.position);
      snapScene.add(flash);
      let fLife=0.18;
      const flashTick=()=>{
        fLife-=1/60;
        if(fLife<=0){ snapScene.remove(flash); return; }
        flash.intensity = TIER_LIGHT*0.9 * (fLife/0.18);
        requestAnimationFrame(flashTick);
      };
      requestAnimationFrame(flashTick);

      if(!wildPattern)showMsg(`${sp.ico} ${dispName}!`,'#88ccff');
    }
    // ── Heal spells (Leigheas) ───────────────────────────────────
    else if(sp.role==='heal'){
      const heal=Math.round(spellHealMag(sp,tier)*(SKILL_DEF[sp.school]?skillMult(sp.school):1)*(perk(sp.school,75)&&sp.school==='solas'?SCHOOL75.healMult:1)); /* S1625 — Solas 75 */ /* S941 — the school's skill, not the level */
      if(PHP<effMaxHP())skillUse(sp.school,1,'heal');
      PHP=Math.min(effMaxHP(),PHP+heal);
      const TIER_LIGHT=[2.5, 3.8, 5.5][tier-1];
      const TIER_RANGE=[5, 7, 9][tier-1];
      const flash=new THREE.PointLight(sp.glowCol, TIER_LIGHT, TIER_RANGE);
      const spellBaseY=snapIsOW?activeTerrainH(snapPx,snapPz)+0.9:(snapFloor===2?FLOOR2_Y:0)+0.9;
      flash.position.set(snapPx, spellBaseY, snapPz);
      snapScene.add(flash);
      let fLife=0.55;
      const flashTick=()=>{
        fLife-=1/60;
        if(fLife<=0){ snapScene.remove(flash); return; }
        flash.intensity = TIER_LIGHT * (fLife/0.55);
        requestAnimationFrame(flashTick);
      };
      requestAnimationFrame(flashTick);
      showMsg(`${sp.ico} ${dispName} — restored ${heal} HP`,'#aaffaa');
    }
    // ── Tonn's wave (S1611): no bolt, a line struck at the release along the snapped aim ──
    else if(sp.wave&&isOverworldZone()===snapIsOW){
      const cj=Math.cos(aimJitter),sj=Math.sin(aimJitter),ux=snapFwdX*cj-snapFwdZ*sj,uz=snapFwdX*sj+snapFwdZ*cj,n=Math.hypot(ux,uz)||1;
      tonnWave(sp,tier,bk.rider||null,snapPx,snapPz,ux/n,uz/n,snapFloor);
      if(!wildPattern)showMsg(`${sp.ico} ${dispName}!`,'#88ccff');
    }

    // ── Dul Thart's step (S1618): no bolt, you are moved along the snapped aim at the release ──
    else if(sp.step&&isOverworldZone()===snapIsOW&&laidKey()===snapKey&&!dead){
      const cj=Math.cos(aimJitter),sj=Math.sin(aimJitter),ux=snapFwdX*cj-snapFwdZ*sj,uz=snapFwdX*sj+snapFwdZ*cj,n=Math.hypot(ux,uz)||1;
      const st=stepWord(px,pz,ux/n,uz/n,(perk('scath',75)?SCHOOL75.step:WORD_BY.dul_thart.forms.sent.step)*(wildPattern==='overshoot'?STEP_OVERSHOOT:1));
      if(st.len>=1&&SKILL_DEF[sp.school])skillUse(sp.school,1,'step');
      if(st.len>=1&&perk('scath',100))_applyBuff({type:'vanish',duration:SCATH_UNSEEN_S,label:'Unseen',col:'#7a60a8'}); /* S1626 — Scáth 100 */
      if(wildPattern==='overshoot')showMsg(`${sp.ico} ${sp.nameIr} overshoots — the step runs past its shape.`,'#a8a8d4');
      else if(!wildPattern)showMsg(`${sp.ico} ${dispName}!`,'#88ccff');
    }
    // Backlash resolves AFTER the cast body so the player sees the spell go off, then feels the rebound
    if(selfDmgOnResolve>0){
      const selfDmg=Math.max(1,Math.round(spellMag(sp,tier)*selfDmgOnResolve));
      PHP=Math.max(0,PHP-selfDmg);
      showMsg(`Backlash! ${selfDmg} damage.`,'#e88a8a');
      if(PHP<=0)playerDead();
    }
  }, releaseDelayMs);
}

// Kick off the cast animation. Called at the start of castSpell once the cast is committed.
// animType: 'projectile' (forward thrust), 'self' (raise overhead), 'fizzle' (brief flutter, no orb bloom)
// The animation and orb are both driven from the vmSword tick (see render loop).
function startCastAnim(sp, animType){
  if(!vmSword)return;
  castT = CAST_ANIM_DURATION;
  castAnimType = animType;
  castSpellSchoolCol = sp.glowCol || 0xffffff;
  // Initialize the orb at the weapon tip — color matches the spell's school
  const orb = vmSword.userData.castOrb;
  const halo = vmSword.userData.castOrbHalo;
  const lightTip = vmSword.userData.castOrbLight;
  if(orb){orb.material.color.setHex(castSpellSchoolCol); orb.material.opacity=0;}
  if(halo){halo.material.color.setHex(castSpellSchoolCol); halo.material.opacity=0;}
  if(lightTip){lightTip.color.setHex(castSpellSchoolCol); lightTip.intensity=0;}
}

// Spell button: shows active spell display name, or dimmed placeholder if no magic known.
function updateSpellButton(){
  const btn=document.getElementById('fbtn');
  if(!btn)return;
  /* S2584 — the button is the vitals plate's spell roundel: the glyph on it, the name in its title */
  const show=(g,t,on)=>{btn.textContent=g;btn.title=t;btn.style.opacity=on?'1':'.55';btn.style.fontStyle='normal';};
  const nKnown=Object.keys(knownWords).length;
  if(!nKnown||!activeSpellId){show('◯','No magic (F)',false);return;}
  {const lb=spellBook[bookSync()],lw=lb&&lb.form==='laid'&&WORD_BY[lb.word];if(lw){show(lw.ico,`${lw.nameIr}${lb.rider&&WORD_BY[lb.rider]?' and '+WORD_BY[lb.rider].nameIr:''}, laid (F)`,true);return;}} /* S1590 */
  const sp=SPELLS.find(s=>s.id===activeSpellId);
  if(!sp){show('◯','No magic (F)',false);return;}
  const tier=effTier(sp.id);
  show(sp.ico,`${spellDisplayName(sp,tier)} (F)`,true);
}

// ═══════════════════════════════════════════════════════════════════
// v61x: POTION ELIXIR SYSTEM
// ═══════════════════════════════════════════════════════════════════
// Fifteen potions generated from 5 lines × 3 tiers. Each line has a family
// name (Regeneration, Focus, Energy, Warding, Swiftness) plus a per-tier
// scaling of mult/rate/duration/price. Rarity drives both loot weight and
// shop availability. Potions use the same `effect:{type,...}` shape as herbs
// so they route through _applyBuff and appear in ACTIVE_BUFFS like herb effects.
//
// Tier comparison model: when a potion is consumed, we check ACTIVE_BUFFS for
// the same buff type. If a higher-tier buff is active, the new potion is rejected
// (not consumed, toast explains). If equal or lower tier is active, the new one
// replaces it — upgrading if higher, refreshing if equal. Matches Michael's
// v61x design: "can't waste Mild on top of Strong, but upgrade path exists."

const POTION_LINES = [
  {base:'regen_hp', family:'Regeneration', ico:'❤️', buffType:'hpRegen', buffCol:'#44cc44',
   tiers:[
     {tier:1,label:'Mild',   rate:0.5, duration:60, price:30,  sellMult:0.4, lootW:4,   lootTables:['easy','medium','hard']},
     {tier:2,label:'Strong', rate:1.2, duration:60, price:90,  sellMult:0.4, lootW:2,   lootTables:['medium','hard']},
     {tier:3,label:'Master', rate:2.5, duration:60, price:240, sellMult:0.4, lootW:0.8, lootTables:['hard']},
   ]},
  {base:'regen_mp', family:'Focus', ico:'✦', buffType:'mpRegen', buffCol:'#4a8ad4',
   tiers:[
     {tier:1,label:'Mild',   rate:0.5, duration:60, price:35,  sellMult:0.4, lootW:4,   lootTables:['easy','medium','hard']},
     {tier:2,label:'Strong', rate:1.1, duration:60, price:100, sellMult:0.4, lootW:2,   lootTables:['medium','hard']},
     {tier:3,label:'Master', rate:2.2, duration:60, price:270, sellMult:0.4, lootW:0.8, lootTables:['hard']},
   ]},
  {base:'regen_st', family:'Energy', ico:'⚡', buffType:'stRegen', buffCol:'#40a040',
   tiers:[
     {tier:1,label:'Mild',   rate:0.6, duration:60, price:28,  sellMult:0.4, lootW:4,   lootTables:['easy','medium','hard']},
     {tier:2,label:'Strong', rate:1.3, duration:60, price:85,  sellMult:0.4, lootW:2,   lootTables:['medium','hard']},
     {tier:3,label:'Master', rate:2.8, duration:60, price:220, sellMult:0.4, lootW:0.8, lootTables:['hard']},
   ]},
  {base:'ward', family:'Warding', ico:'🛡', buffType:'dmgReduce', buffCol:'#ccaa44',
   // For dmgReduce the buff `mult` is <1 (damage multiplier). pct is the display form.
   tiers:[
     {tier:1,label:'Mild',   mult:0.85, pct:15, duration:45, price:40,  sellMult:0.4, lootW:4,   lootTables:['easy','medium','hard']},
     {tier:2,label:'Strong', mult:0.75, pct:25, duration:60, price:120, sellMult:0.4, lootW:2,   lootTables:['medium','hard']},
     {tier:3,label:'Master', mult:0.60, pct:40, duration:75, price:320, sellMult:0.4, lootW:0.8, lootTables:['hard']},
   ]},
  {base:'swift', family:'Swiftness', ico:'💨', buffType:'sprintSpeed', buffCol:'#aaccaa',
   // For sprintSpeed the buff `mult` is >1. pct is how much extra above 100%.
   tiers:[
     {tier:1,label:'Mild',   mult:1.10, pct:10, duration:30, price:32,  sellMult:0.4, lootW:4,   lootTables:['easy','medium','hard']},
     {tier:2,label:'Strong', mult:1.18, pct:18, duration:45, price:95,  sellMult:0.4, lootW:2,   lootTables:['medium','hard']},
     {tier:3,label:'Master', mult:1.28, pct:28, duration:60, price:255, sellMult:0.4, lootW:0.8, lootTables:['hard']},
   ]},
];

// Generated potion registry — id → item template. Use makePotion(id) to stamp a
// fresh copy for drops/shops. Also used by the buff-compare logic to know a
// potion's tier given just its effect-type match.
const POTIONS = {};
(function generatePotions(){
  POTION_LINES.forEach(line=>{
    line.tiers.forEach(t=>{
      const id = `${line.base}_${t.label.toLowerCase()}`;
      const name = `Elixir of ${line.family} (${t.label})`;
      // Effect payload — matches the herb hiddenEffect shape so _applyBuff can consume it
      const eff = {type:line.buffType, duration:t.duration, label:`${line.family} (${t.label})`, col:line.buffCol, _potionTier:t.tier};
      if(line.buffType==='hpRegen'||line.buffType==='mpRegen'||line.buffType==='stRegen'){
        eff.rate = t.rate;
      } else {
        eff.mult = t.mult;
        eff.pct = t.pct;
      }
      POTIONS[id] = {
        potionId:id,
        name, ico:line.ico, type:'potion',
        effect:eff,
        weight:0.5,
        buyPrice:t.price, sellMult:t.sellMult,
        _tier:t.tier, _line:line.base,
      };
    });
  });
})();

// Stamp a fresh copy for drops/shops — never mutate POTIONS[id] directly.
function makePotion(id){
  const tpl = POTIONS[id];
  if(!tpl) return null;
  // Deep-ish copy — effect object is small, no nested mutation expected
  return {...tpl, effect:{...tpl.effect}};
}

// v61x: append potion entries to the existing LOOT_POOLS. Each tier has a
// pool-specific weight — Mild is common filler, Strong uncommon, Master rare.
// Appended rather than replacing existing entries so the familiar drop mix
// (health potions, herbs, torches) is preserved alongside the new tonics.
(function wirePotionsIntoLoot(){
  if(typeof LOOT_POOLS==='undefined')return;
  // Per-pool weights keyed by tier. Chest is slightly skewed toward higher tiers
  // (they're the "reward" container); barrels/corpses lean common.
  const WEIGHTS = {
    barrel: {1:3,  2:1,   3:0.3},
    chest:  {1:3,  2:2,   3:1},
    corpse: {1:3,  2:1,   3:0.4},
  };
  Object.entries(WEIGHTS).forEach(([poolKey, tierW])=>{
    POTION_LINES.forEach(line=>{
      line.tiers.forEach(t=>{
        const id = `${line.base}_${t.label.toLowerCase()}`;
        LOOT_POOLS[poolKey].push({w:tierW[t.tier], roll:()=>makePotion(id)});
      });
    });
  });
})();

// v61x: extend shop potion stock.
//   Mira's Apothecary (Ashenmoor) — all 5 Mild tonics
//   Edna's Cottage (Ashenmoor)   — all 5 Mild tonics at slightly cheaper prices
//   Ironhaven's War Supplies     — 5 Strong + 1-2 Master (rotating curio stock)
// Both Ashenmoor shops share SHOP_STOCK.potion, so to differentiate them we'd
// need a per-keeper stock table. For now, simplest thing that works: everyone
// in Ashenmoor sees the same Mild lineup; Ironhaven gets Strong/Master upgrades.
(function wirePotionsIntoShops(){
  if(typeof SHOP_STOCK==='undefined' || typeof IH_SHOP_STOCK==='undefined') return;
  // Ashenmoor potion shop — all 5 Mild tier
  POTION_LINES.forEach(line=>{
    const mild = POTIONS[`${line.base}_mild`];
    if(mild) SHOP_STOCK.potion.push({...mild, effect:{...mild.effect}});
  });
  // Ironhaven War Supplies — Strong tier full set + Master HP regen + Master Warding
  POTION_LINES.forEach(line=>{
    const strong = POTIONS[`${line.base}_strong`];
    if(strong) IH_SHOP_STOCK.potion.push({...strong, effect:{...strong.effect}});
  });
  // Master tier — only the two most combat-useful lines as rotating endgame stock
  ['regen_hp','ward'].forEach(base=>{
    const master = POTIONS[`${base}_master`];
    if(master) IH_SHOP_STOCK.potion.push({...master, effect:{...master.effect}});
  });
})();

// Tier-aware buff application. Returns:
//   'applied'  — new or equal-tier buff applied (refresh or upgrade)
//   'blocked'  — existing buff is higher tier, nothing happens (potion not consumed)
// Non-potion callers (herbs, etc.) should keep using _applyBuff directly; this
// wrapper is what useItem calls for effects that carry _potionTier.
function _applyPotionBuff(eff){
  const existing = ACTIVE_BUFFS.find(b=>b.type===eff.type);
  if(existing && (existing._potionTier||0) > (eff._potionTier||0)){
    return 'blocked';
  }
  _applyBuff(eff);
  return 'applied';
}

function openInv(){_releasePointerLockForMenu();invOpen=true;document.getElementById('ip').style.display='block';renderInv();}
function closeInv(){invOpen=false;document.getElementById('ip').style.display='none';G.focus();}
// S2745 — what a swing deals before the buffs, the blow's row and armour: the weapon's range (both ends, rollRange) × its skill × Might, floored as meleeDamageChain does
function atkShown(){const w=EQ.weapon,fa=!w&&perk('hand',100)?STONE_HAND_ATK:FISTS.atk,lo=w&&w.atk?w.atk[0]:fa[0],hi=w&&w.atk?w.atk[1]:fa[1],k=skillMult(weaponSkill(w))*(1+attrEff('might')*ATTR_DMG_PER_POINT);return [Math.floor(lo*k),Math.floor(hi*k)];}
function renderInv(){[['head','🪖'],['chest','👕'],['hands','🧤'],['legs','👖'],['feet','👢'],['weapon','⚔️'],['offhand','🛡']].forEach(([k,def])=>{const el1=document.getElementById('qi-'+k),el2=document.getElementById('qn-'+k);if(!el1)return;const it=EQ[k];if(it)el1.innerHTML=iconHTML(it).replace('margin-right:6px','margin:0');else el1.textContent=def;el2.textContent=it?it.name:'—';});{const A=atkShown();document.getElementById('sa').textContent=`${A[0]}–${A[1]}`;} /* S2745 — the swing's range, not S941's gone level × 1.5 */const def2=Object.values(EQ).reduce((a,v)=>a+(v&&v.def?v.def:0),0);document.getElementById('sd').textContent=def2;document.getElementById('sl').textContent=level;document.getElementById('sk').textContent=kills;document.getElementById('sg').textContent=gold;const _tw=totalCarryWeight(),_mx=maxCarry();document.getElementById('si').textContent=_tw.toFixed(1);document.getElementById('bc').textContent=`(${_tw.toFixed(1)}/${_mx.toFixed(0)} wt)`;const grid=document.getElementById('bgrid');grid.innerHTML='';const cellCount=Math.max(20,BAG.length);for(let i=0;i<cellCount;i++){const div=document.createElement('div');if(i<BAG.length){const it=BAG[i];div.className='bi';div.innerHTML=`<span class="bo">${iconHTML(it)}</span><span class="bn">${it.name}</span>${it.qty>1?`<span class="bq">x${it.qty}</span>`:''}`;div.onclick=()=>useItem(i);}else{div.className='be';}grid.appendChild(div);}}
/* S2906 — a "potion" useItem has no branch for: nothing to drink, eat or throw (the harbour outfitter's Lantern Oil, a trade good kept a
   potion so it stacks and sells as before). The bag's card offers no use for it, as for the sundries beside it. */
function potionInert(it){return !!it&&it.type==='potion'&&!(it.effect||it.heal||it.mana||it.stam||it.brew||it.vessel||it.cup||it.meal||it.food||it.second||it.firePot||it.jar||it.log||it._typeKey==='fish');}
function useItem(i){
  const it=BAG[i];if(!it)return;
  if(typeof ringForfeit==='function')ringForfeit(it); /* S1645 — drunk, eaten or read inside a ladder's rope: the bout is forfeit */
  if(it.type==='herb'){useHerb(i);return;}
  if(it.brew){useTincture(i);return;} /* S1483 — a tincture drunk, a poison on the blade */
  if(it.name===MORTAR_NAME){openBrewPage();return;}
  if(it.firePot){const r=throwPot();if(r!==true)showMsg(r,'#cc8844');return;} /* S1837 — a fire pot thrown at a ship */
  if(it.name==='Charcoal'&&typeof filterWater==='function'&&filterWater(i))return; /* S2013 — a filter for raw water */
  if(it.vessel){drinkWater(i);return;} /* S2012 — water B: a drink leaves you Watered */
  if(it.cup){drinkCup(i);return;} /* S2035 — an inn's cup */
  if(it.meal){eatMeal(i);return;} /* S1486 — a meal leaves you fed */
  if(it.name===TINDERBOX_NAME||it.log||it.food||it.second||it._typeKey==='fish'){useFireThing(i);return;} /* S1486 — a fire, and what it makes */
  if(it.tool==='glass'){if(typeof glassToggle==='function')glassToggle();return;} /* S2234 — the spyglass raised or lowered */
  if(it.tool==='shovel'){useShovelThing();return;} /* S2138 — clay */
  if(it.jar&&!it.meal){useJarThing();return;} /* S2139 — a meal into a jar */
  if(it.arc&&it.arc.school){joinArcs(it.arc.school);return;} /* S2372 — three arcs set together into their armillary */
  if(it.tool==='pick'||it.ore||it.ingot){useOreThing(i);return;} /* S1491 — a pick at a vein */
  if(it.roll||it.tent){layRoll(i);return;} /* S2090 — lay out your bedroll (a tent is pitched over the best one you carry) */
  if(it.tool==='hatchet'){useHatchet();return;} /* S1511 — a hatchet at a tree */
  if(it.tool==='joiner'||it.plank||it.spar||it.heartwood||it.feather||(it.name===SURV_ITEMS.pitch.name&&benchHere())){useBenchThing(i);return;} /* S1517 — the bench */
  if(it.type==='spellbook'){readSpellbook(i);return;} // v80
  if(it.artifact==='sundial_ring'){if(typeof noonRingTurn==='function')noonRingTurn();return;} /* S786 — the Noon Ring turns the weather */
  if(it.type==='rubbing'){(worldState.rubbings||(worldState.rubbings={}))[it.seed]=it.gate;showMsg(`${it.gate} is marked on your map.`,'#c0e0ff');it.qty=(it.qty||1)-1;if(it.qty<=0)BAG.splice(i,1);if(typeof renderInv==='function')renderInv();return;} // v80 — a rubbing marks a sigil gate
  if(it.erRub&&typeof erRubLook==='function'){erRubLook(it);return;} /* S1910 — an errand's lent rubbing, looked at: what you can read of it yourself (S1908) */
  // v61x: potions with an `effect` field use the buff system (regen, warding, swiftness).
  // Tier-aware: a lower-tier potion doesn't overwrite a higher-tier active buff — instead
  // the potion is NOT consumed and the player gets a message. Equal or higher tier replaces.
  // S940 — a potion takes 0.8 s at walking pace (combat B's commitment): it leaves the bag now and works when it is down
  // (startDrink, tickDrink in 74-strikes.js). One at a time; a tonic a stronger one already outranks is refused untouched.
  if(it.type==='potion'&&(it.effect||it.heal||it.mana||it.stam)&&DRINK){showMsg('You are still drinking.','#cc8844');return;}
  if(it.type==='potion' && it.effect){
    const ex=_activeBuffs(it.effect.type)[0];
    if(ex&&(ex._potionTier||0)>(it.effect._potionTier||0)){
      showMsg(`A stronger ${it.effect.label.split(' (')[0]} is already active.`, '#cc8844');
      return; // Don't consume
    }
    const eff=it.effect;
    it.qty = (it.qty||1) - 1;
    if(it.qty<=0) BAG.splice(i,1);
    startDrink(()=>_applyPotionBuff(eff),it.name);
    return;
  }
  if(it.type==='potion'&&it.heal){const n=it.heal,nm=it.name;it.qty--;if(it.qty<=0)BAG.splice(i,1);startDrink(()=>{PHP=Math.min(effMaxHP(),PHP+n);showMsg('Used '+nm+'! +'+n+' HP','#44ee44');},nm);}
  else if(it.type==='potion'&&it.mana){const n=it.mana,nm=it.name;it.qty--;if(it.qty<=0)BAG.splice(i,1);startDrink(()=>{mana=Math.min(effMaxMana(),mana+n);showMsg('Used '+nm+'! +'+n+' Mana','#88aaff');},nm);}
  else if(it.type==='potion'&&it.stam){const n=it.stam,nm=it.name;it.qty--;if(it.qty<=0)BAG.splice(i,1);startDrink(()=>{stamina=Math.min(effMaxStamina(),stamina+n);staminaCD=0;showMsg('Used '+nm+'! +'+n+' Stamina','#88ff88');},nm);}
  else if(it.type==='book'){openBookReader(i);}
  else if(it.type==='misc'&&it.name==='Mystic Scroll'){/* Mystic Scrolls are vestigial from the old magic system — silently consumed, no effect. Old saves may still have some in bags. */it.qty--;if(it.qty<=0)BAG.splice(i,1);showMsg('The scroll crumbles to dust. Its meaning is lost to a dead tradition.','#888');}
  // v64 — Ammo equip path. Mirrors the type==='equip' branch but skips
  // canEquip (no attribute reqs on arrows currently) and routes to the ammo
  // slot specifically. If an existing stack of the same arrow type is
  // already equipped, MERGE quantities rather than swapping — the player
  // should be able to top up their quiver from a fresh purchase. If the
  // equipped ammo is a DIFFERENT arrow type, fall through to the swap path:
  // displaced ammo goes to the bag, new ammo gets equipped.
  else if(it.type==='ammo'){
    const cur = EQ.ammo;sndEquipItem(it);
    if(cur && cur.name === it.name){
      // Same arrow type — merge stacks.
      cur.qty = (cur.qty||0) + (it.qty||1);
      BAG.splice(i,1);
      showMsg(`+${it.qty||1} ${it.name} — ${cur.qty} in quiver`,'#c8a878');
    } else {
      // Different arrow type or empty slot — swap.
      EQ.ammo = {...it};
      BAG.splice(i,1);
      if(cur && cur.name){
        bagAdd({...cur, qty:cur.qty||1});
        showMsg(`Equipped ${it.name}. ${cur.name} returned to bag.`,'#c8a84a');
      } else {
        showMsg('Equipped '+it.name+'!','#c8a84a');
      }
    }
    renderInv();
  }
  else if(it.type==='equip'){
    // v61ar: equip-block uses showMsgLong (5.5s) rather than the standard
    // 2.8s showMsg. The message — "Requires Might 5 (you have 3)" — needs
    // a beat to parse: the player has to register what attribute is
    // gating, what value is needed, and what they've got. 2.8s was tight
    // for that. Combined with the z-index bump on #msg (now 210, was 5),
    // the warning is also no longer hidden behind the hub overlay (z 55).
    const req=canEquip(it);if(!req.ok){showMsgLong(`⚠ ${req.msg}`,'#cc8844');return;}
    // v64 — Inverse two-hander guard: can't equip an offhand while a
    // two-handed weapon is in the weapon slot. Player must unequip the
    // two-hander first. We do this as a soft refusal (showMsgLong) rather
    // than auto-unequipping the weapon, because the auto path could surprise
    // players mid-combat (e.g. mis-click a torch and lose your bow).
    if(it.slot==='offhand' && EQ.weapon && EQ.weapon.twoHand){
      showMsgLong(`⚠ Can't equip ${it.name} — ${EQ.weapon.name} is two-handed. Unequip it first.`,'#cc8844');
      return;
    }
    // v64 — Two-handed weapons (bow now; claymore/great axe/war hammer ship
    // will reuse this hook). Equipping a two-hander auto-stows the offhand to
    // the bag. Done BEFORE the EQ[it.slot]=it line so the displaced item
    // doesn't get tangled with weapon-replacement bookkeeping.
    let _displacedOff = null;
    if(it.slot==='weapon' && it.twoHand){
      _displacedOff = _clearOffhandForTwoHander('two-hander equipped');
    }
    const old=EQ[it.slot];EQ[it.slot]=it;BAG.splice(i,1);if(old&&old.name)bagAdd(eqBagCopy(old,it.slot));
    if(_displacedOff){
      showMsg(`Equipped ${it.name}! (${_displacedOff.name} stowed — two-handed weapon)`,'#c8a84a');
    } else {
      showMsg('Equipped '+it.name+'!','#c8a84a');
    }
    invalidateArmorCache();
    sndEquipItem(it); /* S2710 — heard by what it is (72-audio.js) */
    if(it.slot==='weapon'){buildViewmodel();}
    else if(it.slot==='offhand'){buildShieldViewmodel();}
    else if(it.slot==='hands' || it.slot==='chest'){
      // v70/v70.1 — gauntlets drive the FPV hand colour; the chestplate drives
      // the arm (sleeve) colour. Either changing rebuilds both viewmodels so
      // the weapon hand(s) AND the shield/torch hand+arm recolour.
      buildViewmodel(); buildShieldViewmodel();
    }}renderInv();}

// S762 — the health bar's tail (Michael's A on DECISION #198, docs/prototypes/hud/): a blow you take shows as the pale stretch the
// bar has just lost, held 0.8 s from the last loss and then drained at half the bar a second; a heal past it takes it along. It
// watches the bar, not the blows, so a trap, a fall or a burn shows the same. Cosmetic, on the page's clock.
const HP_TAIL_HOLD_S=.8,HP_TAIL_DRAIN=.5,HP_TAIL={v:null,last:null,t:0,at:0};
function hpTailStep(frac,now){
  const T=HP_TAIL;frac=Math.max(0,Math.min(1,frac));
  if(T.v==null||frac>=T.v){T.v=frac;T.last=frac;T.at=now;return T.v;}
  if(frac<T.last-1e-6)T.t=now;
  const dt=Math.max(0,(now-T.at)/1000);T.at=now;T.last=frac;
  const past=(now-T.t)/1000-HP_TAIL_HOLD_S;if(past>0)T.v=Math.max(frac,T.v-HP_TAIL_DRAIN*Math.min(dt,past));
  return T.v;
}
/* S1407 — a home's line names its resident, and says so while they sleep (the critic's s896): *keeper* is a shop's word */
function homeTalkLine(){const h=currentHouse;if(!h||h.type!=='home'||!h.keeper)return 'Press E near the keeper to talk';return (typeof sleeperAsleep==='function'&&sleeperAsleep())?h.keeper+' is asleep · Press E to wake':'Press E near '+h.keeper+' to talk';}
/* S2584 — the vitals plate (#198 A): each bar's maximum beside its value, the marks as a thin bar under the level, and the weapon's
   roundel showing what is in the hand (the spell's is updateSpellButton's). Written only when a value changes */
function hudPlate(emHP,emMana,emSt){
  const set=(id,v)=>{const e=document.getElementById(id);if(e&&e._v!==v){e._v=v;e.textContent=v;}};
  set('hvm',Math.floor(emHP));set('mvm',Math.floor(emMana));set('svm',Math.floor(emSt));
  const xf=document.getElementById('xpf');if(xf){const w=Math.max(0,Math.min(100,levelMarks/Math.max(1e-6,marksNeeded())*100)).toFixed(1)+'%';if(xf._w!==w){xf._w=w;xf.style.width=w;}}
  const ib=document.getElementById('ibtn');if(ib){const w=EQ.weapon,g=w?weaponGlyph(w):'✊',t=(w?w.name:'Bare hands')+' · Inventory (I)';if(ib._g!==g){ib._g=g;ib.textContent=g;}if(ib.title!==t)ib.title=t;}
}
function updateHUD(){
  const emHP=effMaxHP(),emMana=effMaxMana(),emSt=effMaxStamina();
  document.getElementById('hb').style.width=(PHP/emHP*100)+'%';document.getElementById('hv').textContent=Math.floor(PHP);
  {const tl=document.getElementById('hbt');if(tl)tl.style.width=(hpTailStep(PHP/emHP,performance.now())*100)+'%';}
  document.getElementById('mb').style.width=(mana/emMana*100)+'%';document.getElementById('mv').textContent=Math.floor(mana);
  document.getElementById('stb').style.width=(stamina/(emSt/(typeof climateStamCap==='function'?climateStamCap():1))*100)+'%'; /* S1917 — under Bitter's ceiling the bar keeps the whole maximum, the lost part hatched */
  document.getElementById('stb').style.background=staminaCD>0?'#a03030':'#40a040';{const sb=document.getElementById('stb').parentElement,cp=typeof climateStamCap==='function'?climateStamCap():1;if(sb){const want=cp<1?`repeating-linear-gradient(45deg,transparent 0 3px,${(typeof _clim!=='undefined'&&_clim.side==='hot')?'rgba(255,150,60,.45)':'rgba(170,210,255,.45)'} 3px 5px) ${cp*100}% 0/${(1-cp)*100}% 100% no-repeat,#1a1410`:'';if(sb._climBg!==want){sb._climBg=want;sb.style.background=want;}}}document.getElementById('sv').textContent=Math.floor(stamina);{const mr=document.getElementById('mntrow');if(mr){const on=typeof mountRiding==='function'&&mountRiding();if(mr.style.display!==(on?'':'none'))mr.style.display=on?'':'none';if(on){document.getElementById('mntb').style.width=MOUNT.stam+'%';document.getElementById('mntv').textContent=MOUNT.gallop?'Gallop':MOUNT_GAITS[MOUNT.gait].w;}}} /* S2987 — the beast's bar and gait while you ride */document.getElementById('lv').textContent=level;document.getElementById('xv').textContent=+levelMarks.toFixed(2);document.getElementById('xn').textContent=marksNeeded(); /* S952 — the level's marks */hudPlate(emHP,emMana,emSt);/* S2659 — the last two things in the bag no longer show under the bars (Michael's playtest: they "serve no purpose") */
  // Active buffs line
  const buffEl=document.getElementById('buff-bar');
  if(buffEl){
    // v61x: icon-based Active Effects. Each buff type maps to a symbolic glyph; the
    // pill shows the glyph + remaining seconds. Hovering reveals the full label via
    // native title. Unknown buff types fall through to a generic ✧ so the system
    // stays forward-compatible with new buff flavors without breaking the display.
    const BUFF_ICONS = {
      hpRegen:'❤️', mpRegen:'✦', stRegen:'⚡',
      dmgReduce:'🛡', physResist:'🛡',
      sprintSpeed:'💨',
      spellDmg:'🔮', magicDmg:'🔮', spellCost:'💠',
      meleeDmg:'⚔️', dmgBurst:'⚔️',
      goldFind:'🪙', xpBoost:'⭐',
      minimapPulse:'🗺', detectReduce:'👁',
      maxStamBuff:'⚡',
    };
    const _fedP = (typeof fedPill==='function' ? fedPill() : '') + (typeof waterPill==='function' ? waterPill() : '') + (typeof climatePill==='function' ? climatePill() : '') + (typeof footPill==='function' ? footPill() : '') + (typeof restPill==='function' ? restPill() : ''); // S1486 — fed; S1917 — climate
    if(ACTIVE_BUFFS.length||_fedP){
      buffEl.classList.add('has-buffs');
      buffEl.innerHTML = _fedP + ACTIVE_BUFFS.map(b=>{
        const ico = BUFF_ICONS[b.type] || '✧';
        const secs = Math.ceil(b.remaining);
        const lbl = (b.label||b.type).replace(/"/g,'');
        return `<span class="buff-pill" title="${lbl} — ${secs}s remaining"><span class="bp-ico">${ico}</span><span class="bp-time">${secs}s</span></span>`;
      }).join('');
    } else {
      buffEl.classList.remove('has-buffs');
      buffEl.innerHTML='';
    }
  }
  const ob=document.getElementById('ob');if(lid==='overworld'){ob.style.color='#88cc44';
  const _shipHint=(activeZoneId==='world'&&typeof WORLD!=='undefined')?WORLD.shipPrompt():null; // v80 C — the ship comes first
  if(_shipHint){ob.style.color='#c8b880';ob.textContent=_shipHint;}else
  if(activeZoneId==='world'&&ZONES.world&&ZONES.world.beds&&ZONES.world.beds.some(b=>Math.hypot(px-b.x,pz-b.z)<TOUCH)){ob.style.color='#c8b880';ob.textContent="A bedroll — Press 'E' to rest"+(levelReady()?' and take your level':'');}else
  if(activeZoneId==='forest'){const alive=ZE.filter(e=>!e.dead&&!e.locked).length;ob.textContent=alive?`${alive} creature${alive>1?'s':''} nearby · Stay on the path`:'Deep in the Deepwood Forest · E near gate to travel';}
  else if(activeZoneId==='ironhaven'){ob.textContent='Press E near a soldier or gate · Press E near a building to enter';}
  else{ob.textContent='';} /* S2659 — no "Press E near a villager / a door" hint (Michael's playtest, 25 Nov 2026: it reads as a tech demo) */
}else if(lid==='overworld'&&activeZoneId==='world'&&typeof WORLD!=='undefined'&&WORLD.shipPrompt()){ob.style.color='#c8b880';ob.textContent=WORLD.shipPrompt();}else if(lid&&isInterior()){ob.style.color='#c8b880';const _nb=intBedTarget();const _wx=(typeof currentHouse!=='undefined'&&currentHouse&&currentHouse._exitText)?(currentHouse._towerCellar?'Up the stair to the hatch, or west to the pit':currentHouse._limeCave?'Back along the passage to the mouth':'E at the ladder to go on deck'):'Walk south to exit'; /* S1765 — the tower house's cellar */ /* S1566 — below deck the way out is the ladder */const _hp=(typeof WORLD!=='undefined')?(WORLD.guestPrompt()||WORLD.hatchPrompt()||WORLD.lootPrompt()||WORLD.shelfPrompt()||WORLD.boxPrompt()):null;ob.textContent=_hp?_hp:nearBarberChair()?"Press 'E' to sit in the barber’s chair":_nb?((typeof WORLD!=='undefined'&&WORLD.bedPrompt(_nb))||"Someone else's bed")+' · '+_wx:(intNPCMesh?homeTalkLine()+' · '+_wx:(typeof currentHouse!=='undefined'&&currentHouse&&(currentHouse.type==='byre'||currentHouse.type==='barn'||currentHouse._exitText)?_wx:'No one is in · '+_wx)) /* S2487 — a cave is nobody's home either (the critic, s1812) */ /* S2505 — nor a ship's hold or a tower's cellar: any room that names its own way out (_exitText) */;} /* S1508 — a byre or a barn is nobody's home (the critic, 27 Oct): the way out alone */else{const a=ENEMIES.filter(e=>!e.dead).length;const uk=KEYS.filter(k=>!k.collected).length;const ud=DOORS.filter(d=>!d.open&&d.locked).length;const sh=EQ.offhand&&EQ.offhand.shieldType==='shield';ob.style.color=blocking?'#88aaff':'#c8a84a';ob.textContent=a+' enemies'+(uk?' · '+uk+' key'+(uk>1?'s':'')+(ud?' to find':''):'')+(ud&&!uk?' · '+ud+' locked door'+(ud>1?'s':''):'')+(blocking?' · 🛡 '+(sh?'Blocking':'Guarding'):'');}}

const mmC=document.getElementById('mm').getContext('2d');
function drawMM(){
  if(activeZoneId==='world'&&lid==='overworld'&&typeof WORLD!=='undefined'){WORLD.drawMinimap(mmC,104);if(typeof prospectorDots==='function')prospectorDots(mmC,104,58);if(typeof raceArrows==='function')raceArrows(mmC,104);return;} /* S1495 — Prospector's veins */ // v80 S12 — local map
  mmC.clearRect(0,0,104,104);mmC.fillStyle='rgba(0,0,0,.78)';mmC.fillRect(0,0,104,104);
  let sc=1;
  if(lid==='overworld'){
    const zSz=activeZoneId==='forest'?FOREST_SIZE:activeZoneId==='ironhaven'?IH_SIZE:activeZoneId==='bealach_south'?BEALACH_SOUTH_SIZE:activeZoneId==='hearthwick'?HEARTHWICK_SIZE:OW;
    sc=104/zSz;
    const bgCol=activeZoneId==='forest'?'#1a3010':activeZoneId==='ironhaven'?'#4a4858':activeZoneId==='bealach_south'?'#5a7030':activeZoneId==='hearthwick'?'#3a5020':'#2a5018';
    mmC.fillStyle=bgCol;mmC.fillRect(0,0,104,104);
    if(activeZoneId==='overworld'){
      PORTALS.forEach(p=>{mmC.fillStyle='#9988ff';mmC.fillRect(p.x*sc-3,p.z*sc-3,6,6);});
      OW_NPCS.forEach(n=>{mmC.fillStyle='#44ff44';mmC.fillRect(n.g.position.x*sc-2,n.g.position.z*sc-2,4,4);});
      ASHENMOOR_GATES.forEach(g=>{mmC.fillStyle='#c8a84a';mmC.fillRect(g.x*sc-3,g.z*sc-3,6,6);});
    } else if(activeZoneId==='ironhaven'){
      // Draw fortress clearing as lighter square
      const fcx=(100)*sc,fcz=(100)*sc,fr=55*sc;
      mmC.fillStyle='#6a8070';mmC.fillRect(fcx-fr,fcz-fr,fr*2,fr*2);
      // Fortress perimeter
      const fsx=(65)*sc,fsy=(65)*sc,fsz=70*sc;
      mmC.strokeStyle='#888888';mmC.lineWidth=2;mmC.strokeRect(fsx,fsy,fsz,fsz);
      // Buildings as small squares
      mmC.fillStyle='#707878';
      IRONHAVEN_HOUSES.forEach(h=>{mmC.fillRect(h.doorX*sc-4,h.doorZ*sc-4,8,8);});
      IRONHAVEN_NPCS.forEach(n=>{mmC.fillStyle='#44ff44';mmC.fillRect(n.g.position.x*sc-2,n.g.position.z*sc-2,4,4);});
      IRONHAVEN_GATES.forEach(g=>{mmC.fillStyle='#c8a84a';mmC.fillRect(g.x*sc-3,g.z*sc-3,6,6);});
      // Portals in outer ring
      if(PORTALS&&PORTALS.length){PORTALS.forEach(p=>{mmC.fillStyle='#9988ff';mmC.fillRect(p.x*sc-3,p.z*sc-3,6,6);});}
    } else if(activeZoneId==='forest'){
      // Draw path as lighter line
      mmC.strokeStyle='#887060';mmC.lineWidth=Math.max(2,FOREST_PATH_W*2*sc);
      const wp=[{x:150,z:10},{x:150,z:70},{x:90,z:70},{x:90,z:140},{x:180,z:140},{x:180,z:210},{x:120,z:210},{x:120,z:270},{x:150,z:290}];
      mmC.beginPath();mmC.moveTo(wp[0].x*sc,wp[0].z*sc);
      wp.slice(1).forEach(p=>mmC.lineTo(p.x*sc,p.z*sc));
      mmC.stroke();
      FOREST_GATES.forEach(g=>{mmC.fillStyle='#c8a84a';mmC.fillRect(g.x*sc-3,g.z*sc-3,6,6);});
      ZE.forEach(e=>{if(!e.dead&&!e.locked){mmC.fillStyle='#cc3322';mmC.fillRect(e.x*sc-2,e.z*sc-2,5,5);}});
      if(PORTALS&&PORTALS.length){PORTALS.forEach(p=>{mmC.fillStyle='#9988ff';mmC.fillRect(p.x*sc-3,p.z*sc-3,6,6);});}
    } else if(activeZoneId==='bealach_south'){
      // v61: plains path (sandy color), wolves + bandits, two gates
      mmC.strokeStyle='#b8a068';mmC.lineWidth=Math.max(2,FOREST_PATH_W*2*sc);
      const wp=BEALACH_SOUTH_CONFIG.pathWaypoints;
      mmC.beginPath();mmC.moveTo(wp[0].x*sc,wp[0].z*sc);
      wp.slice(1).forEach(p=>mmC.lineTo(p.x*sc,p.z*sc));
      mmC.stroke();
      BEALACH_SOUTH_GATES.forEach(g=>{mmC.fillStyle='#c8a84a';mmC.fillRect(g.x*sc-3,g.z*sc-3,6,6);});
      ZE.forEach(e=>{if(!e.dead&&!e.locked){mmC.fillStyle='#cc3322';mmC.fillRect(e.x*sc-2,e.z*sc-2,5,5);}});
    } else if(activeZoneId==='hearthwick'){
      // v61: small inn-village. Building, NPCs, gates
      HEARTHWICK_HOUSES.forEach(h=>{mmC.fillStyle='#707060';mmC.fillRect(h.doorX*sc-4,h.doorZ*sc-4,8,8);});
      HEARTHWICK_NPCS.forEach(n=>{mmC.fillStyle='#44ff44';mmC.fillRect(n.g.position.x*sc-2,n.g.position.z*sc-2,4,4);});
      HEARTHWICK_GATES.forEach(g=>{mmC.fillStyle='#c8a84a';mmC.fillRect(g.x*sc-3,g.z*sc-3,6,6);});
    }
  }
  else if(lid&&isInterior()){
    // Room dims by type — must match DIMS in buildInterior
    const _mmDims={weapon:{W:11,D:10},armor:{W:11,D:10},potion:{W:9,D:9},misc:{W:10,D:9},inn:{W:13,D:11},church:{W:10,D:16},castle:{W:18,D:22}};
    const itype=currentHouse?currentHouse.type:'misc';
    const {W:iW,D:iD}=_mmDims[itype]||{W:10,D:9};
    const mmSZ=96; const mmOff=4;
    const scX=mmSZ/iW, scZ=mmSZ/iD;
    sc=mmSZ/Math.max(iW,iD);
    // Background
    mmC.fillStyle='#1a1208';mmC.fillRect(0,0,104,104);
    // Room floor
    mmC.fillStyle='#3a2a10';mmC.fillRect(mmOff,mmOff,iW*scX,iD*scZ);
    // Walls (slightly lighter border)
    mmC.strokeStyle='#6a4820';mmC.lineWidth=2;mmC.strokeRect(mmOff,mmOff,iW*scX,iD*scZ);
    // Exit door on south wall
    mmC.fillStyle='#c8a84a';
    mmC.fillRect(mmOff+(iW/2-0.5)*scX, mmOff+iD*scZ-4, scX, 4);
    // Counter position by type
    const _counterX={weapon:iW/2,armor:iW/2,potion:iW/2,misc:iW/2,inn:iW/2,church:iW/2};
    const _counterZ={weapon:2.5,armor:2.5,potion:2.8,misc:2.5,inn:1.0,church:iD*.1};
    const _counterW={weapon:iW*.55,armor:iW*.55,potion:iW*.43,misc:iW*.55,inn:iW*.7,church:2.2};
    if(itype!=='church'){
      mmC.fillStyle='#6a3a10';
      const cW=_counterW[itype]||iW*.5;
      const cX=mmOff+(_counterX[itype]-cW/2)*scX;
      const cZ=mmOff+_counterZ[itype]*scZ;
      mmC.fillRect(cX, cZ, cW*scX, 0.5*scZ);
    }
    // NPC dot
    mmC.fillStyle='#ffdd00';
    mmC.beginPath();mmC.arc(mmOff+intNPCPos.x*scX, mmOff+intNPCPos.z*scZ, 3, 0, Math.PI*2);mmC.fill();
  }
  else{sc=104/Math.max(dR,dC);
    // Update fog of war — reveal cells within sight radius
    const _D=DCELL,qx=px/_D,qz=pz/_D,pr=Math.round(qz),pc=Math.round(qx),rev=5; /* S1283 — the map is cells, you are metres */
    const mmRev=currentFloor===2?mmRevealed2:mmRevealed;
    for(let r=Math.max(0,pr-rev);r<=Math.min(dR-1,pr+rev);r++)
      for(let c=Math.max(0,pc-rev);c<=Math.min(dC-1,pc+rev);c++)
        if(Math.hypot(c-qx,r-qz)<=rev)mmRev[r][c]=1;
    // S1334 (card F5, the sheet's drawMM) — in a gate a space is revealed whole the first time you step into it, and drawn as its
    // outline: a pale edge wherever its open cells meet rock. Side rooms and their corridors still show only as far as you see.
    const _gz=DZONE,_gf=_gz&&currentFloor===2&&_gz.two?1:0,_gg=_gz?_gz.grids[_gf]:null;
    if(_gg){const z=pc>=0&&pr>=0&&pc<_gz.W&&pr<_gz.H?_gg[pr*_gz.W+pc]:-1;const seen=_gz.mmSeen||(_gz.mmSeen=[new Set(),new Set()]);
      if(z>=0&&z<_gz.n&&!seen[_gf].has(z)){seen[_gf].add(z);for(let i=0;i<_gg.length;i++)if(_gg[i]===z)mmRev[(i/_gz.W)|0][i%_gz.W]=1;}}
    const curMap=activeMap();
    for(let r=0;r<dR;r++)for(let c=0;c<dC;c++){
      if(!mmRev[r][c]){mmC.fillStyle='#0a0908';mmC.fillRect(c*sc,r*sc,sc,sc);continue;}
      const mv=curMap[r][c];
      mmC.fillStyle=mv===0||mv===9?'#1e1a14':mv===8?'#050506':mv===5?'#8a4a10':mv===6?'#3a3020':mv===3?'#7a6840':'#4a4438'; /* S1293 — a chasm black, a pier as rock */
      mmC.fillRect(c*sc,r*sc,sc-.5,sc-.5);}
    if(_gg){const W=_gz.W,H=_gz.H,open=(c,r)=>c>=0&&r>=0&&c<W&&r<H&&_gg[r*W+c]>=0;mmC.strokeStyle='#b8a070';mmC.lineWidth=1;mmC.beginPath();
      for(let r=0;r<H;r++)for(let c=0;c<W;c++){const a=_gg[r*W+c];if(a<0||a>=_gz.n||!mmRev[r][c])continue;const x=c*sc,y=r*sc;
        if(!open(c-1,r)){mmC.moveTo(x,y);mmC.lineTo(x,y+sc);}if(!open(c+1,r)){mmC.moveTo(x+sc,y);mmC.lineTo(x+sc,y+sc);}
        if(!open(c,r-1)){mmC.moveTo(x,y);mmC.lineTo(x+sc,y);}if(!open(c,r+1)){mmC.moveTo(x,y+sc);mmC.lineTo(x+sc,y+sc);}}
      mmC.stroke();}
    // S329 (Michael's A on #58) — Ashwort's pulse: for its 5 s, every undisguised foe on this floor within 20 units shows, seen or not
    // S364 — a disguised mimic is never drawn, seen or not: the map drew it as a foe on any revealed cell, beside no chest
    const _pulse=_hasBuff('minimapPulse');
    ENEMIES.forEach(e=>{if(!e.dead&&!e.disguised&&e.floor===currentFloor&&(mmRev[Math.round(e.z/_D)]?.[Math.round(e.x/_D)]||(_pulse&&!e.disguised&&Math.hypot(e.x-px,e.z-pz)<20))){mmC.fillStyle='#cc3322';mmC.fillRect(e.x/_D*sc-2,e.z/_D*sc-2,5,5);}});
    KEYS.forEach(k=>{if(!k.collected&&k.floor===currentFloor&&mmRev[Math.round(k.z/_D)]?.[Math.round(k.x/_D)]){mmC.fillStyle='#ffd700';mmC.fillRect(k.x/_D*sc-2,k.z/_D*sc-2,5,5);}});
    // Sigils — gold ✦ glyph on cells that have been revealed.
    (typeof SIGILS!=='undefined'?SIGILS:[]).forEach(s=>{
      if(s.floor!==currentFloor)return;
      if(!mmRev[Math.round(s.z/_D)]?.[Math.round(s.x/_D)])return;
      mmC.fillStyle='#daa520';
      mmC.font='bold 10px sans-serif';
      mmC.textAlign='center';
      mmC.textBaseline='middle';
      mmC.fillText('✦',s.x/_D*sc,s.z/_D*sc);
    });
    // Show staircase on minimap
    if(dStairC!==null&&mmRev[dStairR]?.[dStairC]){mmC.fillStyle=currentFloor===1?'#ffcc66':'#dd88ff';mmC.fillRect(dStairC*sc-3,dStairR*sc-3,7,7);}
    // Dungeon exit (back to overworld) — only meaningful on floor 1. Drawn on every minimap update
    // regardless of fog, since the player entered through this cell and it's their emergency out.
    if(currentFloor===1 && typeof dEntranceX!=='undefined'){
      mmC.fillStyle='#66cc66';
      mmC.font='bold 11px sans-serif';
      mmC.textAlign='center';
      mmC.textBaseline='middle';
      mmC.fillText('↑',dEntranceX*sc,dEntranceZ*sc);
    }
    // Floor label
    if(currentFloor===2){mmC.fillStyle='#cc88ff';mmC.font='bold 9px sans-serif';mmC.fillText('B2',2,10);}
  }
  const _mD=!isInterior()&&activeZoneId==='dungeon'?DCELL:1,mx=px/_mD*sc,mz=pz/_mD*sc; /* S1283 — a dungeon's map is cells */
  mmC.save();
  mmC.translate(mx,mz);
  // ── FIXED ARROW: use -yaw so left turn on screen = left turn on minimap
  mmC.rotate(-yaw);
  mmC.fillStyle='#e8d4a0';mmC.beginPath();mmC.moveTo(0,-6);mmC.lineTo(4,4);mmC.lineTo(-4,4);mmC.closePath();mmC.fill();
  mmC.restore();
}
