
// Shared UI reveal + input binding — called by all entry paths
function _enterGame(){
  document.getElementById('ov').style.display='none';
  document.getElementById('hud').style.display='block';
  document.getElementById('mm').style.display='block';
  document.getElementById('xh').style.display='block';
  document.getElementById('cbar').style.display='block';
  document.getElementById('vol-btn').style.display='block';
  document.getElementById('save-btn').style.display='block';
  document.getElementById('dp').style.display='grid';
  document.getElementById('hudnote').style.display='block'; /* S2584 — the notes that stood under the bars; the cast and inventory buttons are the vitals plate's roundels now */
  document.getElementById('fbtn').style.display='block';
  G.setAttribute('tabindex','0');G.focus();
  G.addEventListener('keydown',e2=>{
    if(hubOpen&&e2.target&&(e2.target.tagName==='INPUT'||e2.target.tagName==='TEXTAREA')){if(e2.code==='Escape'){e2.target.blur();G.focus();}return;} // S490 — typing in the Journal's search is typing, not play
    if(dead&&e2.code!=='KeyM'){if(e2.code==='Tab')e2.preventDefault();return;} /* S677 — the death screen holds the keys: E, F, I, Tab and Q played on behind it */
    if(e2.code==='Tab'){e2.preventDefault();if(hubOpen)closeHub();else openHub(hubLastTab);return;}
    // Global TTS mute toggle — works from any context including mid-speech
    if(e2.code==='KeyM'&&!e2.repeat){
      if(!(e2.target&&(e2.target.tagName==='INPUT'||e2.target.tagName==='TEXTAREA'))){
        ttsToggleMute();return;
      }
    }
    const sigOv=document.getElementById('sigil-overlay');
    if(sigOv&&sigOv.style.display==='flex'){if(e2.code==='Escape'||e2.code==='KeyE'){e2.preventDefault();closeSigilOverlay();}return;}
    // v61af: quest update popup — Esc or E closes. Must be checked BEFORE
    // other modal handlers because a popup can appear on top of a dialog
    // (quest-complete popup fires after reward is taken, dialog still open).
    const qpop=document.getElementById('quest-popup');
    if(qpop&&qpop.style.display==='flex'){if(e2.code==='Escape'||e2.code==='KeyE'){e2.preventDefault();closeQuestUpdatePopup();}return;}
    if(document.getElementById('slmenu').style.display==='flex'){if(e2.code==='Escape')closeSLMenu();return;}
    if(lootOpen){
      // v61g7: E = take all + close (the common case — most loot is worth
      // grabbing and the click-each-item flow was a friction tax). Escape
      // remains a "close without taking" exit. The Take All button in the
      // panel does the same thing as E.
      if(e2.code==='KeyE'){e2.preventDefault();takeAllLoot();closeLoot();G.focus();return;}
      if(e2.code==='Escape'){closeLoot();G.focus();return;}
      return;
    }
    if(shopOpen){
      // v68 — quantity prompt swallows Esc/E first so the player cancels the
      // prompt without dropping out of the whole shop.
      if(_qtyCtx){ if(e2.code==='Escape'||e2.code==='KeyE'){ e2.preventDefault(); closeQtyModal(); } return; }
      if(e2.code==='KeyE'||e2.code==='Escape'){closeShop();if(lid&&isInterior()){}else G.focus();}
      return;
    }
    // v61d4 — Stash close on E or Escape, mirrors loot.
    if(stashOpen){if(e2.code==='KeyE'||e2.code==='Escape'){closeStash();G.focus();}return;}
    if(nbOpen){if(e2.code==='Escape'||e2.code==='KeyE'){e2.preventDefault();closeNoticeBoard();}return;}
    if(isBookOpen()){
      if(e2.code==='Escape'||e2.code==='KeyE'){e2.preventDefault();closeBookReader();G.focus();return;}
      if(e2.code==='ArrowRight'||e2.code==='Space'){e2.preventDefault();bookNextPage();return;}
      if(e2.code==='ArrowLeft'){e2.preventDefault();bookPrevPage();return;}
      return;
    }
    if(dlgOpen){
      if(e2.code==='Escape'){e2.preventDefault();closeDialog();return;}
      const num=parseInt(e2.key);
      // S392 — every numbered choice answers its key, 1–9 and 0 for the tenth (was 1–4 only: a harbourmaster lists ten)
      const idx=e2.key==='0'?9:num-1;
      if(!e2.repeat&&idx>=0&&idx<=9&&dlgNode&&dlgNode.choices&&idx<dlgNode.choices.length){pickDialogChoice(idx);}
      return;
    }
    if(hubOpen){
      // v61r: X toggles quick-destroy mode while the hub is open so the player
      // can bulk-delete junk without click-confirming each item. Non-blocking —
      // falls through to Escape handling below.
      if(e2.code==='KeyX'){ setQuickDestroy(true); e2.preventDefault(); }
      if(e2.code==='Escape')closeHub();
      return;
    }
    if(invOpen){if(e2.code==='KeyI'||e2.code==='Escape')closeInv();return;}
    if(luOpen)return;
    if(e2.code==='Escape'){e2.preventDefault();openPauseLeaf();return;} // S690 — Esc in play, no panel open: the pause leaf
    K[e2.code]=true;if(['KeyW','KeyS','KeyA','KeyD','KeyF','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e2.code))e2.preventDefault();if(e2.code==='KeyF'&&!(typeof stocksSeated==='function'&&stocksSeated()))castSpell();if(e2.code==='KeyI')openHub('inv');if(e2.code==='KeyE'){e2.preventDefault();interact();}if(e2.code==='KeyG'&&!e2.repeat&&typeof mountWhistle==='function')mountWhistle(); /* S2990 — the whistle (riding) */
    if(e2.code==='KeyQ'&&!e2.repeat)startRoll(performance.now()/1000,K); // S275 — the roll
    if(e2.code==='KeyH'&&!e2.repeat)toggleSheath(); // S1080 — sheathe or draw (#399)
    if(e2.code==='KeyB'&&!e2.repeat&&typeof quiverTurn==='function')quiverTurn(); /* S2779 — the quiver key, a bow or crossbow in hand */
    // S389 — R locks on as the middle button does (Michael's A on #89: a trackpad has no middle button); again, it lets go.
    if(e2.code==='KeyR'&&!e2.repeat){e2.preventDefault();toggleLock();}
    // v63 — Ctrl toggles sneak. Both ControlLeft and ControlRight handled.
    // !e2.repeat prevents key-held repeat-firing the toggle every frame.
    if((e2.code==='ControlLeft'||e2.code==='ControlRight')&&!e2.repeat){
      e2.preventDefault();
      toggleSneak();
    }});
  G.addEventListener('keyup',e2=>{
    K[e2.code]=false;
    // v61r: release X — disengage quick-destroy. Runs regardless of hub state
    // so losing focus mid-hold doesn't leave us stuck in quick-destroy.
    if(e2.code==='KeyX') setQuickDestroy(false);
  });
  G.addEventListener('mousedown',()=>{if(!invOpen)G.focus();});
  // ── POINTER LOCK SYSTEM (v62.1) ──────────────────────────────
  // Replaces v1's drag-to-look camera model. Mouse moves the camera continuously
  // while pointer is locked; LMB/RMB are pure combat inputs. Locks when in
  // combat (overworld or dungeon, no menu open, game started). Unlocks for any
  // menu, on Esc (browser default), or on visibility loss.
  //
  // Architecture: state-driven reconciliation, not call-site instrumentation.
  // A single _isMenuOpen() predicate ORs every menu/modal state; the render
  // loop calls reconcilePointerLock() each frame to release lock when a menu
  // opens and to show the resume overlay when lock is unexpectedly dropped.
  // No need to touch the ~14 individual open*/close* functions.
  //
  // Browser constraint: requestPointerLock() must follow a user gesture, so the
  // canvas listens for click and re-locks when appropriate. The "Click to
  // resume" overlay is the player-visible cue when we're in combat but unlocked.
  function _isMenuOpen(){
    // Module-level flags. luOpen is read defensively (level-up screen).
    if(invOpen||hubOpen||shopOpen||lootOpen||stashOpen||dlgOpen||nbOpen||luOpen) return true;
    if(typeof lockOpen!=='undefined'&&lockOpen) return true; // v80 S142
    if(typeof _questPopupOpen!=='undefined' && _questPopupOpen) return true;
    // DOM-flagged modals — checked via display style. Catches sigil overlay,
    // book reader, wait menu, save/load menu, character creator, title overlay.
    // Each id is gated on existence because the DOM is built lazily.
    const ids=['sigil-overlay','book-overlay','sleepui','slmenu','cc-modal','ov','quest-popup','lockpick','barberui','pauseui','brewui','cookui'];
    for(const id of ids){
      const el=document.getElementById(id);
      if(el && el.style.display && el.style.display!=='none') return true;
    }
    return false;
  }
  window.isMenuOpenNow=_isMenuOpen; // S690 — the pause leaf asks the same question
  // Build the resume overlay once. Reused for the lifetime of the page.
  let _resumeOverlay=null;
  function _ensureResumeOverlay(){
    if(_resumeOverlay) return _resumeOverlay;
    const el=document.createElement('div');
    el.id='resume-overlay';
    el.style.cssText='position:absolute;inset:0;background:rgba(8,6,4,.55);z-index:180;display:none;align-items:center;justify-content:center;cursor:pointer;border-radius:8px;color:#e8d8b8;font-family:Georgia,serif;text-align:center;user-select:none;-webkit-user-select:none';
    el.innerHTML='<div style="padding:32px;background:rgba(20,16,10,.85);border:1px solid #5a4a30;border-radius:6px;box-shadow:0 8px 24px rgba(0,0,0,.5)">'+
      '<div style="font-size:22px;letter-spacing:1px;margin-bottom:10px;color:#d4b878">⏸  Paused</div>'+
      '<div style="font-size:14px;color:#b0a088">Click to resume</div>'+
      '</div>';
    const gameWin=document.getElementById('g')||document.body;
    gameWin.appendChild(el);
    // Click anywhere on the overlay re-requests pointer lock. The click event
    // itself is the user-gesture the API needs. After lock is granted, the
    // pointerlockchange listener hides the overlay.
    el.addEventListener('click',()=>{
      if(!_isMenuOpen() && started && !dead && !won){
        try{ CV.requestPointerLock(); }catch(_){}
      }
    });
    _resumeOverlay=el;
    return el;
  }
  function _showResumeOverlay(){ _ensureResumeOverlay().style.display='flex'; }
  function _hideResumeOverlay(){ if(_resumeOverlay) _resumeOverlay.style.display='none'; }
  // Reconciler — called once per render frame. Cheap (a handful of property
  // reads + style writes only when state actually changes).
  //
  // v62.4 update: the primary lock-release path is now the _releasePointerLockForMenu()
  // call at the top of every open* function (openHub, openInv, openDialog,
  // openShop, openLoot, openStash, openBookReader, openSLMenu, openNoticeBoard,
  // openWaitMenu, openLevelUp, showSigilOverlay, _renderQuestUpdatePopup).
  // Calling exitPointerLock() inside the user gesture that opens the menu is
  // the only path Chrome reliably honors — the reconciler's frame-delayed call
  // was being silently rejected as an "accidental exit" by Chrome's heuristic.
  //
  // The reconciler now serves as defense-in-depth for any future code paths
  // that open menus without going through one of those functions, plus the
  // resume-overlay logic for showing the "Click to resume" UI.
  function reconcilePointerLock(){
    if(!started) return;
    const locked=(document.pointerLockElement===CV);
    const menuOpen=_isMenuOpen();
    const inCombat=!dead && !won && !menuOpen;
    if(menuOpen && locked){
      // Defense-in-depth: a menu opened without releasing the lock first.
      // Set cursor to default and call exit (may or may not succeed — the
      // gesture-context window has likely already closed).
      document.body.style.cursor='default';
      try{ document.exitPointerLock(); }catch(_){}
      _hideResumeOverlay();
      return;
    }
    if(inCombat && !locked){
      // Should be locked but isn't — show the resume overlay. We can't auto-
      // request lock here (no user gesture); the overlay click does that.
      _showResumeOverlay();
      return;
    }
    if(locked){
      // Locked and combat — clear any lingering overlay (defensive; mostly
      // already hidden by the pointerlockchange handler).
      _hideResumeOverlay();
    }
  }
  // Browser fires this when pointer-lock state changes (gained, lost, denied).
  // We use it to hide the overlay immediately on success and to react to the
  // browser's auto-unlock on Esc / alt-tab / visibility loss.
  document.addEventListener('pointerlockchange',()=>{
    if(document.pointerLockElement===CV){
      _hideResumeOverlay();
      // Cancel any drag state left over from the legacy model — defensive,
      // since drag is no longer how we look.
      drag=false;
      // Cancel any in-progress charge / block on re-lock. Avoids weird states
      // where the player tabbed away mid-charge.
      powerCharging=false;powerCharge=0;powerArmed=false;
      blocking=false;
      lungeT=0; // v62.7 — kill any in-flight lunge on lock acquire
      powerSwingDelayT=0;powerSwingDelayPower=false; // v62.8 — drop any pending swing
      // Hide the OS cursor over the game window while locked. Pointer lock
      // already does this implicitly, but we set it explicitly so that the
      // unlock branch below can restore it without ambiguity.
      document.body.style.cursor='none';
    } else {
      // Lost lock. If we're in combat, the reconciler will show the overlay
      // on the next frame. Cancel transient combat states either way.
      powerCharging=false;powerCharge=0;powerArmed=false;
      blocking=false;
      lungeT=0; // v62.7 — kill any in-flight lunge on lock loss
      powerSwingDelayT=0;powerSwingDelayPower=false; // v62.8 — drop any pending swing
      _bowDrawing=false;_bowDrawT=0; // v64 — drop any in-progress bow draw on lock loss
      // S690 — a lock lost that no panel asked for (the browser's own Esc, or the pointer let go some other way) opens the pause leaf
      if(!document.hidden&&performance.now()-_lockReleaseAskedAt>600&&!_isMenuOpen())openPauseLeaf();
      // v62.2/v62.3 — Restore the OS cursor. Chrome and other browsers
      // sometimes leave the cursor invisible after exitPointerLock() until the
      // user moves the mouse OR hits Esc (Esc forces the browser's native exit
      // path which fully resets cursor state). Setting `cursor:default` alone
      // is often a no-op because the style is already default — the BROWSER's
      // cursor cache doesn't know to repaint.
      //
      // The trick: toggle to a DIFFERENT cursor value, force a layout flush,
      // then set the final value. The intermediate change is what triggers the
      // browser's cursor-repaint code path. `crosshair` is harmless visually
      // because it's only there for one paint frame at most before being
      // overwritten back to `default`.
      document.body.style.cursor='crosshair';
      void document.body.offsetHeight;          // force reflow
      document.body.style.cursor='default';
      // Some browsers still need a mousemove to update the cursor. Dispatch a
      // synthetic one to nudge them. clientX/Y of 0 is fine — the menu DOM
      // is full-screen and any pointermove triggers the cursor refresh.
      try{
        document.body.dispatchEvent(new MouseEvent('mousemove',{
          bubbles:true, clientX:0, clientY:0
        }));
      }catch(_){}
    }
  });
  // Also flush combat state if the tab is hidden. Catches alt-tab cleanly.
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      powerCharging=false;powerCharge=0;powerArmed=false;
      blocking=false;
      lungeT=0; // v62.7 — kill any in-flight lunge on tab hide
      powerSwingDelayT=0;powerSwingDelayPower=false; // v62.8 — drop any pending swing
      _bowDrawing=false;_bowDrawT=0; // v64 — drop bow draw on tab hide
    }
  });
  let drag=false,dx0=0,dy0=0;
  CV.addEventListener('mousedown',e2=>{
    if(invOpen)return;
    // v62.1 — Pointer Lock. If we aren't locked, this click is the user
    // gesture the API needs. Acquire lock and consume the event; no combat
    // input fires on this click. The next click (now locked) routes normally.
    // Skip this branch when a menu is open: opening the canvas to a fresh
    // lock while a menu is on top would feel broken (the menu uses the cursor).
    if(document.pointerLockElement!==CV && !_isMenuOpen() && started && !dead && !won){
      try{ CV.requestPointerLock(); }catch(_){}
      return;
    }
    if(e2.button===1){e2.preventDefault();toggleLock();return;}
    if(playerStaggered(performance.now()/1000)&&(e2.button===0||e2.button===2))return; // S281 — staggered, open
    if(typeof stocksSeated==='function'&&stocksSeated()&&(e2.button===0||e2.button===2))return;if(typeof mountRiding==='function'&&mountRiding()&&(e2.button===0||e2.button===2))return; /* S2989 — no fighting from the saddle (riding A) */ /* S2949 — sat in the stocks your hands are in the boards: no swing, no guard, no draw */
    if(e2.button===2){
      // v64 — RMB while drawing a bow cancels the draw (no arrow consumed,
      // no release fired). Does NOT start a block — bow + shield are mutually
      // exclusive anyway (bows are two-handed) so the "blocking with a bow"
      // state is meaningless. Reaching this branch with _bowDrawing true and
      // a bow equipped (the only path that sets _bowDrawing) is the cancel.
      if(_bowDrawing){
        _bowDrawing=false;_bowDrawT=0;
        showMsg('Draw released.','#aaa');
        return;
      }
      if(!raiseGuard())return; // S940 — no guard in a swing's wind-up or strike; in its recovery the block cuts it short
      // v62 — Starting a block cancels any in-progress power charge. Block
      // and power-attack are mutually exclusive states; without this, holding
      // LMB then tapping RMB would leave powerCharging true with no LMB held.
      powerCharging=false;powerCharge=0;powerArmed=false;
      return;
    }
    // v62.1 — drag tracking removed (was the legacy camera-look model).
    // LMB is now purely combat input. Begin power-attack charge on LMB-down.
    // Interior contexts and active blocking short-circuit; the attack() path
    // detects no-weapon and falls through to normal damage either way.
    //
    // v64 — Weapon-class routing. Bow equipped → start draw, NOT power-charge.
    // The two states are mutually exclusive (a bow can't power-attack; a sword
    // can't draw arrows). Bow draw also gates on having ammo: no arrows →
    // dry-click and bail (player learns instantly). Future weapon classes
    // plug new branches alongside (staff = channel, crossbow = tap-fire).
    // v71 — Bash. LMB while RMB held (blocking) → guard-bash instead of a
    // power-charge. Fires on mousedown (it's an instant action, not a hold).
    // Requires a weapon or shield equipped — an empty-handed "bash" has no
    // surface. Bows never reach here (RMB cancels a draw rather than blocking).
    // This branch sits BEFORE the normal LMB combat branch and returns, so a
    // bash never also starts a power-charge.
    if(!isInterior() && blocking){
      const _sh = EQ.offhand;
      const _canBash = (_sh && _sh.shieldType==='shield') || !!EQ.weapon;
      if(_canBash){ doBash(); }
      else { showMsg('Nothing to bash with.','#cc8844'); }
      return;
    }
    if(!isInterior()&&!blocking){
      if(_isCrossbowEquipped()){
        xbowShoot(); /* S1457 — no draw: the click shoots */
      } else if(_isBowEquipped()){
        if(typeof quiverTurning==='function'&&quiverTurning()){ /* S2779 — no draw while the quiver turns */
        } else if(_hasArrows()){
          _bowDrawing = true;
          _bowDrawT = 0;
          sndBowDraw();
        } else {
          // No arrows — dry click, no draw state set. Player can keep clicking
          // but nothing fires until they equip ammo.
          sndBowEmpty();
          showMsg('No arrows equipped.','#cc8844');
        }
      } else {
        powerCharging=true;powerCharge=0;powerArmed=false;
      }
    }
  });
  window.addEventListener('mouseup',e2=>{
    if(e2.button===1)return;
    if(e2.button===2){blocking=false;return;}
    // v62.1 — No drag check. LMB-up always fires attack() in combat context.
    // Pointer lock means the cursor never moved during the press from the
    // player's perspective; legitimate combat clicks no longer fail the
    // drag-distance heuristic. Touch input still uses the drag flag below.
    if(document.pointerLockElement===CV && !isInterior() && !blocking){
      // v64 — Bow release path. If a draw is in progress, fire (or fizzle) and
      // bail before the melee path runs. The melee path (power/normal) assumes
      // a melee weapon was the LMB-down originator, so we must not fall through.
      if(_bowDrawing){
        const strength = _bowDrawStrength();
        const drewLongEnough = _bowDrawT >= BOW_DRAW_MIN;
        // Always clear draw state on release.
        const _heldT = _bowDrawT;
        _bowDrawing=false;_bowDrawT=0;
        if(!drewLongEnough){
          // Released before the minimum draw — no arrow, no stamina cost
          // beyond what the drain already took. Player got a clear signal
          // (showMsg + click).
          showMsg('Draw too short — no arrow fired.','#aaa');
          return;
        }
        if(!_hasArrows()){
          // Edge case: arrows depleted mid-draw (e.g. last arrow consumed by
          // some future system between mousedown and mouseup). Dry click.
          sndBowEmpty();
          showMsg('No arrows equipped.','#cc8844');
          return;
        }
        // Pay release stamina (drain during draw was paid each frame in the
        // render tick).
        stamina = Math.max(0, stamina - _stamCost(BOW_RELEASE_STAM_COST));
        fireArrow(strength);
        return;
      }
      // v64.1 — If a bow is equipped, NEVER fall through to the melee path.
      // The mouseup with _bowDrawing===false can happen in three legitimate
      // ways with a bow: (a) the first mousedown after equipping the bow was
      // consumed by pointer-lock acquisition so we never entered draw state;
      // (b) alt-tab cleared _bowDrawing while LMB was held, the OS sends a
      // stale mouseup on return; (c) RMB-cancel already cleared _bowDrawing
      // and the user is just releasing LMB after. In all three cases, the
      // correct behavior is "do nothing" — NOT swing the bow as a sword.
      // The melee swing animation on a bow viewmodel was the v64 ship bug
      // playtest caught immediately.
      if(_isBowEquipped()||_isCrossbowEquipped()){ /* S1457 — nor the crossbow */
        // No-op. Reset charge state below catches any stale powerCharging too.
        powerCharging=false;powerCharge=0;powerArmed=false;
        return;
      }
      // Resolve power vs normal at release time. powerArmed was latched when
      // the charge timer crossed POWER_CHARGE_THRESHOLD in the render tick.
      const wasArmed = powerArmed;
      if(wasArmed){
        // v62.8 — Power-attack release path. Commit cost + cooldown + lunge
        // immediately (so the player feels the commit at the release moment),
        // but DEFER the swing animation and hit detection by POWER_WINDUP_DELAY.
        // The deferred swing fires in the render-loop tick when powerSwingDelayT
        // crosses zero, calling attack(true, true) which skips the cost gates
        // and jumps straight to swing-tween + sound + hit loop. Result: lunge
        // carries the player in over 0-0.4s, swing fires at 0.3s, blade lands
        // at the swing peak ~0.575s — strike connects at the end of the rush.
        const _w = EQ.weapon;
        const _wt = (_w && _w.weight) || 2;
        const _stCost = _wt * 7 * POWER_STAM_MULT;
        const _stMin  = _wt * 5 * POWER_STAM_MULT;
        // Gate: bail if the cost can't be paid. Mirrors attack()'s setup gate.
        // Note: _w being truthy is checked indirectly via the lunge condition
        // below — power attacks without a weapon would have fallen through to
        // a normal attack in attack(), but here we explicitly gate the lunge
        // and deferred swing on EQ.weapon to match.
        if(atkCd<=0 && stamina>=_stMin && _w){
          atkCd = .5 * (1 - attrEff('swiftness')*0.01) * POWER_ATK_CD_MULT;
          stamina = Math.max(0, stamina - _stamCost(_stCost));
          powerSwingDelayT = POWER_WINDUP_DELAY;
          powerSwingDelayPower = true;
          powerFlashFadeT = 0.25;
          // Forward lunge (per v62.7) — only fires if W is held at release.
          const _wHeld = !!(K['KeyW']||K['ArrowUp']);
          if(_wHeld) lungeT = LUNGE_DURATION;
        }
      } else {
        // Normal attack — fires hit-check immediately, as before.
        attack(false);
      }
    }
    powerCharging=false;powerCharge=0;powerArmed=false;
  });
  CV.addEventListener('contextmenu',e2=>e2.preventDefault());
  // v62.1 — Mousemove drives the camera continuously whenever pointer is locked.
  // movementX/Y are already delta-based (no anchor math needed) so we just feed
  // them into yaw/pitch the same way the old drag-look did. invOpen guard kept
  // for defense — invOpen forces unlock via the reconciler, but a still-pending
  // event in the queue at the moment of unlock would otherwise leak a frame of
  // rotation. The pointerLockElement check is the real gate.
  window.addEventListener('mousemove',e2=>{
    if(document.pointerLockElement!==CV) return;
    if(invOpen) return;
    if(LOCK.t){lockFlick(e2.movementX||0,performance.now());return;}
    yaw-=e2.movementX*.004*SETTINGS.look; // S691 — look speed and up-and-down from the settings
    pitch=Math.max(-1.45,Math.min(1.45,pitch-e2.movementY*.004*SETTINGS.look*(SETTINGS.invert?-1:1)));
  });
  // Touch input keeps its drag-based model — pointer lock is desktop only.
  CV.addEventListener('touchstart',e2=>{e2.preventDefault();const t=e2.touches[0];drag=true;dx0=t.clientX;dy0=t.clientY;},{passive:false});
  CV.addEventListener('touchmove',e2=>{e2.preventDefault();if(!drag)return;const t=e2.touches[0];yaw-=(t.clientX-dx0)*.004;pitch=Math.max(-1.45,Math.min(1.45,pitch-(t.clientY-dy0)*.004));dx0=t.clientX;dy0=t.clientY;},{passive:false});
  CV.addEventListener('touchend',()=>drag=false);
  [['pw','KeyW'],['ps','KeyS'],['pa','KeyA'],['pd','KeyD']].forEach(([id,code])=>{const b=document.getElementById(id);b.addEventListener('pointerdown',e2=>{e2.preventDefault();K[code]=true;});b.addEventListener('pointerup',()=>K[code]=false);b.addEventListener('pointerleave',()=>K[code]=false);});
  started=true;
  initAudio();
  updateSpellButton();
  document.getElementById('compass').style.display='block';
  // v61e7 — sundial sibling to the compass; flipped at the same moment.
  const _sd = document.getElementById('sundial');
  if(_sd) _sd.style.display='block';
  // v61e9 — wait button flipped alongside.
  const _wb = document.getElementById('wait-btn');
  if(_wb) _wb.style.display='block';
  updateQuestDots();
}

// ── Character creator (v61at, expanded v61au) ─────────────────────────
//
// Intercepts "Start New Adventure" to let the player pick name, archetype,
// starting weapon, and a refined attribute distribution before world spawn.
//
//   - openCharacterCreator()  — show modal, hide title screen
//   - renderArchetypes()      — 2×4 grid of archetype tiles + selected description
//   - renderWeaponPicker()    — 4-tile starter weapon row
//   - renderAttrAllocation()  — +/- grid with primary-attribute highlights
//   - applyArchetypePreset()  — copy archetype.attrs into the working buffer + select default weapon
//   - ccBegin()               — commit name + archetype + attrs + weapon, spawn into world
//
// v61au additions:
//   - 8 archetypes (Warrior, Sentinel, Duelist, Scout, Monk, Scholar, Diplomat, Vagrant)
//   - 8-point budget (was 6)
//   - Starting weapon picker (Sword/Club/Dagger/Staff)
//   - Per-attribute description text on the +/- grid
//   - Primary-attribute highlight (★ + gold border) on the rows the
//     player's archetype gets a +1/level bonus on
//   - Archetype description renders in a dedicated text block beneath
//     the tile grid so each tile stays compact
const _ccState={
  archetypeId:'warrior',
  attrs:{...ARCHETYPES.find(a=>a.id==='warrior').attrs},
  weaponId:'sword',
};
function _ccPointsSpent(){
  return Object.values(_ccState.attrs).reduce((a,v)=>a+v,0);
}
function _ccPointsLeft(){
  return CC_POINT_BUDGET - _ccPointsSpent();
}
function applyArchetypePreset(id){
  const a=ARCHETYPES.find(x=>x.id===id);
  if(!a)return;
  _ccState.archetypeId=id;
  try{window._ccArch=id;if(window._ccLook&&!CCL.explicit.tunic){window._ccLook.tunic=lookDefault(window._ccPeople||'gatelander',id).tunic;ccLookRows();ccLookRebuild();}}catch(e){} // v80 S127 — the tunic follows the beginning until you pick one
  // Reset all attrs to 0 then copy preset. Doing it in two steps keeps the
  // attribute set complete (every attribute key is present, even at 0)
  // which simplifies the +/- grid render.
  for(const k of Object.keys(ATTRS)) _ccState.attrs[k]=0;
  for(const k of Object.keys(a.attrs)) _ccState.attrs[k]=a.attrs[k];
  // Pick the archetype's default weapon. Player can override via the
  // weapon picker after — but switching archetype resets the weapon to
  // the new archetype's default for sane re-flow.
  _ccState.weaponId = a.defaultWeapon || 'sword';
  const A=SKILL_ARCH[id]||SKILL_ARCH.warrior;_ccState.majors=A.maj.slice();_ccState.minors=A.min.slice(); /* S952 — the archetype's suggested skills */
  renderSkillPicker();
}
// S952 — the creator's majors and minors (the build sheet's session 2): a skill clicked goes none → major → minor → none,
// five of each; the archetype suggests a set and any of it can change
function renderSkillPicker(){const grid=document.getElementById('cc-skill-grid');if(!grid)return;const M=_ccState.majors||[],m=_ccState.minors||[];
  grid.innerHTML=Object.keys(SKILL_DEF).map(id=>`<span class="cc-skill${M.includes(id)?' maj':m.includes(id)?' min':''}" data-skill="${id}">${SKILL_DEF[id].label}${M.includes(id)?' · 25':m.includes(id)?' · 15':''}</span>`).join('');
  grid.querySelectorAll('.cc-skill').forEach(el=>el.onclick=()=>ccSkillCycle(el.dataset.skill));
  const c=document.getElementById('cc-skill-count');if(c)c.textContent=`— majors ${M.length} of 5 (start at 25), minors ${m.length} of 5 (15), the rest at 5`;}
function ccSkillCycle(id){const M=_ccState.majors,m=_ccState.minors;
  if(M.includes(id)){M.splice(M.indexOf(id),1);if(m.length<5)m.push(id);}
  else if(m.includes(id))m.splice(m.indexOf(id),1);
  else if(M.length<5)M.push(id);else if(m.length<5)m.push(id);
  renderSkillPicker();}
function _archetypePrimaries(){
  const a=ARCHETYPES.find(x=>x.id===_ccState.archetypeId);
  return a ? new Set(a.primaries||[]) : new Set();
}
function renderArchetypes(){
  // v80 — the people step: four buttons, camouflage for three of them
  (function(){const pg=document.getElementById('cc-people-grid');if(!pg||pg.children.length)return;const PP={gatelander:['Gatelander','Fair, wiry, freckled. The home island\'s people; at ease anywhere the old tongue is spoken.'],markman:['Markman','Tall, broad, pale. The Mark\'s people; warmer welcomes in the north, colder in the Compact\'s churches.'],aurennais:['Aurennais','Olive, lean, quick. Aurenne\'s people; honoured in the ports, mistrusted where the gates are dug.'],oldblood:['Old Blood','Grey-pale, black-haired, marked at the wrists. The makers\' remnant. Nobody quite agrees what you look like.']};
    for(const k in PP){const b=document.createElement('button');b.type='button';b.textContent=PP[k][0];b.dataset.pp=k;b.style.cssText='padding:6px 10px;background:#2a2020;color:#c8b8a0;border:1px solid #5a4a3a;border-radius:4px;cursor:pointer;font:13px Georgia,serif';b.onclick=()=>{if(typeof worldState!=='undefined')worldState.people=k;window._ccPeople=k;try{ccLookPeople(k);}catch(e){}pg.querySelectorAll('button').forEach(x=>{x.style.background='#2a2020';x.style.color='#c8b8a0';});b.style.background='#3a2a16';b.style.color='#f0e2c0';document.getElementById('cc-people-desc').textContent=PP[k][1];};pg.appendChild(b);}
    const first=pg.querySelector('button');if(first)first.click();})();
  const grid=document.getElementById('cc-arch-grid');
  if(!grid)return;
  grid.innerHTML='';
  ARCHETYPES.forEach(a=>{
    const tile=document.createElement('div');
    tile.className='cc-arch-tile'+(a.id===_ccState.archetypeId?' selected':'');
    tile.innerHTML=`
      <div class="cc-arch-icon">${a.icon}</div>
      <div class="cc-arch-name">${a.label}</div>`;
    tile.onclick=()=>{
      applyArchetypePreset(a.id);
      renderArchetypes();
      renderArchetypeDesc();
      renderWeaponPicker();
      renderAttrAllocation();
    };
    grid.appendChild(tile);
  });
}
function renderArchetypeDesc(){
  const box=document.getElementById('cc-arch-desc');
  if(!box)return;
  const a=ARCHETYPES.find(x=>x.id===_ccState.archetypeId);
  if(!a){box.textContent='';return;}
  // Show description + primaries summary (the 3 attributes the archetype
  // gets a +1 per-level bonus on). Keeps the player aware of what they're
  // picking even before they see the highlights in the +/- grid.
  const primaryLabels = (a.primaries||[]).map(k=>ATTR_DEF[k]?.label||k).join(' · ');
  box.innerHTML = `<div class="cc-arch-desc-text">${a.desc}</div>
    <div class="cc-arch-primaries">★ Primary: ${primaryLabels} <span class="cc-arch-primaries-note">(+1 per level)</span></div>`;
}
function renderWeaponPicker(){
  const grid=document.getElementById('cc-weapon-grid');
  if(!grid)return;
  grid.innerHTML='';
  Object.entries(STARTER_WEAPONS).forEach(([id,w])=>{
    const tile=document.createElement('div');
    tile.className='cc-weapon-tile'+(id===_ccState.weaponId?' selected':'');
    // v66 — two-handed weapons (bow, great club) get a small badge so the
    // player knows the offhand/shield slot will be unavailable. Bow also notes
    // it ships with arrows. atk range + wType render for every starter.
    const twoHandBadge = w.twoHand ? ` · <span class="cc-weapon-2h">2H</span>` : '';
    const atkLo=(w.atk&&w.atk[0])||0, atkHi=(w.atk&&w.atk[1])||0;
    tile.innerHTML=`
      <div class="cc-weapon-ico">${w.ico}</div>
      <div class="cc-weapon-name">${w.name.replace('Wooden ','')}</div>
      <div class="cc-weapon-stat">${atkLo}–${atkHi} · ${w.wType}${twoHandBadge}</div>
      <div class="cc-weapon-desc">${w.desc}</div>`;
    tile.onclick=()=>{
      _ccState.weaponId=id;
      renderWeaponPicker();
    };
    grid.appendChild(tile);
  });
}
function renderAttrAllocation(){
  const grid=document.getElementById('cc-attr-grid');
  if(!grid)return;
  grid.innerHTML='';
  const primaries=_archetypePrimaries();
  Object.keys(ATTRS).forEach(key=>{
    const def=ATTR_DEF[key];
    if(!def)return;
    const v=_ccState.attrs[key]||0;
    const left=_ccPointsLeft();
    const isPrimary=primaries.has(key);
    const row=document.createElement('div');
    row.className='cc-attr-row'+(isPrimary?' cc-attr-primary':'');
    row.innerHTML=`
      <span class="cc-attr-icon">${def.icon}</span>
      <div class="cc-attr-text">
        <span class="cc-attr-name">${def.label}${isPrimary?' <span class="cc-attr-star">★</span>':''}</span>
        <span class="cc-attr-desc">${def.desc||''}</span>
      </div>
      <span class="cc-attr-controls">
        <button class="cc-attr-btn cc-attr-dec" ${v<=0?'disabled':''}>−</button>
        <span class="cc-attr-val">${v}</span>
        <button class="cc-attr-btn cc-attr-inc" ${(v>=CC_ATTR_CAP||left<=0)?'disabled':''}>+</button>
      </span>`;
    row.querySelector('.cc-attr-dec').onclick=()=>{
      if((_ccState.attrs[key]||0)>0){_ccState.attrs[key]--; renderAttrAllocation();}
    };
    row.querySelector('.cc-attr-inc').onclick=()=>{
      if((_ccState.attrs[key]||0)<CC_ATTR_CAP && _ccPointsLeft()>0){_ccState.attrs[key]++; renderAttrAllocation();}
    };
    grid.appendChild(row);
  });
  const left=_ccPointsLeft();
  const badge=document.getElementById('cc-points-left');
  if(badge){
    badge.textContent=`— ${left} point${left===1?'':'s'} remaining`;
    badge.classList.toggle('warn',left<0);
  }
}
function openCharacterCreator(){
  CCL.yaw=0;CCL.touch=performance.now(); // S188 — the preview starts facing you, still
  // Reset state to a fresh Warrior load. Clears any leftover from a prior
  // creator session that the player escaped out of.
  applyArchetypePreset('warrior');
  document.getElementById('ov').style.display='none';
  const modal=document.getElementById('cc-modal');
  modal.style.display='flex';
  setTimeout(()=>{const el=document.getElementById('cc-name');if(el)el.focus();},10);
  renderArchetypes();
  renderArchetypeDesc();
  try{const pg=document.getElementById('cc-people-grid');const pb=pg&&pg.querySelector('button');window._ccLook=null;CCL.explicit={};if(pb)pb.click();else ccLookPeople('gatelander');}catch(e){} // v80 S127 — the look starts fresh with the first people
  renderWeaponPicker();
  renderAttrAllocation();
}
// v61aw / v61b3: per-archetype intro text. Four paragraphs now:
//   universal opening — sets the "wake without past" atmosphere
//   archetype middle  — one line tying the player's identity to a small
//                       physical / mental detail their character notices
//   awakening line    — universal: anchors the player physically inside
//                       the open sarcophagus, and plants the Varek meta-
//                       awareness hook (something distant, attentive,
//                       that registers the player's first breath). The
//                       villain Varek can sense the player across the
//                       world because he alone perceives the AI/human
//                       duality — this seeds that thread without
//                       spoiling. Players read it as atmosphere; on a
//                       second playthrough after the late-game reveal
//                       it lands as foreshadowing.
//   universal closing — points them toward the light at the end of the
//                       corridor
const TUTORIAL_INTROS = {
  _opening: "Stone above. Stone below. The breath in your chest is your own — that, at least, you remember.",
  _awakening: "The lid of the coffin lies aside. Your hand still rests on its edge, as if you only just pushed it free. Somewhere very far from here, something turns its attention toward you. You feel it the way you feel weather coming.",
  _closing: "There is light somewhere ahead. You move toward it.",
  warrior:  "The weight of a weapon is familiar. Your hands have known it before.",
  sentinel: "The cold against your back tells you where the wall is. You learned to listen for it long ago.",
  duelist:  "Your balance comes back before your name does. The body remembers what the mind has not yet.",
  scout:    "You marked the directions before you were upright. A habit older than language.",
  monk:     "Your breath finds its rhythm without asking. Let it lead you.",
  scholar:  "Letters cross your mind unbidden — a passage from a book you cannot quite place. They will return.",
  diplomat: "You take stock of what you have, what you do not, and what you might still be owed. A reflex.",
  vagrant:  "You've woken up in worse. You'll wake up in worse again. Stand.",
};

// v61ax: shows the black-screen intro overlay on top of an already-loaded
// dungeon scene. NOT skippable — the player accidentally clicked once and
// missed the whole sequence. The intro is short (~12s total) and only fires
// for new characters; it earns its time. Caller must enter the dungeon
// BEFORE showing the fade so dungeon music starts and the scene is rendered
// behind the overlay (Ashenmoor briefly flashing was the symptom of doing
// the fade first then teleporting). Returns a Promise that resolves after
// the overlay fades to transparent.
function showIntroFade(archetypeId){
  return new Promise(resolve=>{
    const overlay = document.getElementById('intro-overlay');
    const textBox = document.getElementById('intro-text');
    if(!overlay || !textBox){ resolve(); return; }
    const lines = [
      TUTORIAL_INTROS._opening,
      TUTORIAL_INTROS[archetypeId] || "Your hands feel like your own. That will have to be enough.",
      TUTORIAL_INTROS._awakening,
      TUTORIAL_INTROS._closing,
    ];
    textBox.innerHTML = lines.map(t=>`<div class="intro-line">${t}</div>`).join('');
    // Reset overlay state in case a prior intro left it half-faded.
    overlay.style.transition = '';
    overlay.style.opacity = '';
    overlay.style.display = 'flex';
    const lineEls = textBox.querySelectorAll('.intro-line');
    // Stagger the fade-in. Each line fades over 1.6s (CSS transition); the
    // delay between starts is 2.6s so each line has air to breathe before
    // the next begins. Total text duration: ~7.4s. After the last line is
    // fully visible, hold for 3s so the player can finish reading. Then
    // fade the whole overlay (text + black) out over 1.6s. End-to-end:
    // ~12s of intro before gameplay control returns.
    const STAGGER = 2600;
    const HOLD_AFTER_LAST = 3000;
    const FADE_OUT_MS = 1600;
    lineEls.forEach((el,i)=>{
      setTimeout(()=>el.classList.add('visible'), 300 + i*STAGGER);
    });
    const totalTextDone = 300 + (lineEls.length-1)*STAGGER + 1600; // last line fully visible
    setTimeout(()=>{
      // Fade overlay to transparent.
      overlay.style.transition = `opacity ${FADE_OUT_MS}ms ease-out`;
      overlay.style.opacity = '0';
      setTimeout(()=>{
        overlay.style.display = 'none';
        overlay.style.opacity = '';
        overlay.style.transition = '';
        resolve();
      }, FADE_OUT_MS);
    }, totalTextDone + HOLD_AFTER_LAST);
  });
}

function ccBegin(){
  if(SS_JUMP==null)try{const c=JSON.parse(localStorage.getItem('og_carry')||'null');if(c){window._ogCarry=c;localStorage.removeItem('og_carry');}}catch(e){} /* S3056 — a jump's opening never takes the player's carried world */ // v80 — the loom released: a new world, same name
  // Read name. Empty/whitespace falls back to the placeholder default.
  const nameEl=document.getElementById('cc-name');
  if(window._ogCarry&&window._ogCarry.name&&nameEl&&!nameEl.value)nameEl.value=window._ogCarry.name;
  const raw=(nameEl&&nameEl.value||'').trim();
  playerName = raw || 'Traveller';
  playerArchetype = _ccState.archetypeId;
  skillsInit(playerArchetype,1); // S941 — the archetype's majors at 25, minors at 15, the rest at 5
  { const A=SKILL_ARCH[playerArchetype]||SKILL_ARCH.warrior,M=(_ccState.majors||A.maj).slice(),m=(_ccState.minors||A.min).filter(k=>!M.includes(k)); // S952 — the skills chosen on the sheet; a set left short is filled from the archetype's
    for(const k of A.maj.concat(A.min)){if(M.length<5&&!M.includes(k)&&!m.includes(k))M.push(k);}for(const k of A.min.concat(A.maj)){if(m.length<5&&!M.includes(k)&&!m.includes(k))m.push(k);}
    skillsChoose(M,m); levelMarks=0; levelUps={}; }
  _ssLoadGen++; // S951 — a new character, like a load: the last one's autosave still in flight keeps its save but not Continue
  // Copy chosen attribute distribution into the live ATTRS.
  for(const k of Object.keys(_ccState.attrs)){
    ATTRS[k] = _ccState.attrs[k]||0;
  }
  // Equip the chosen starter weapon. Deep-clone the template so the player
  // doesn't mutate STARTER_WEAPONS by, e.g., enchanting the equipped copy.
  const wTpl = STARTER_WEAPONS[_ccState.weaponId] || STARTER_WEAPONS.sword;
  if(wTpl.buildVia){
    // v66 — bow / great club: materialize the real item from the live
    // WEAPON_TYPES def so the player's starter is identical to the shop copy
    // (correct twoHand/cleaveTargets/postureMult/blockReduce + viewmodel +
    // _isBowEquipped fields). makeItem already deep-builds a fresh object, so
    // no separate clone needed. Tier 1 = Wooden, matching Barnaby's stock.
    const _typeObj = WEAPON_TYPES.find(t=>t.type===wTpl.buildVia);
    EQ.weapon = _typeObj ? makeItem(1,_typeObj,null,false) : JSON.parse(JSON.stringify(STARTER_WEAPONS.sword));
    // Bow is useless without ammo until the player reaches Barnaby — grant the
    // standard starting quiver so the choice is playable from session 1.
    if(wTpl.grantsAmmo==='arrow'){
      EQ.ammo = JSON.parse(JSON.stringify(ARROW_IRON));
    }
  } else {
    EQ.weapon = JSON.parse(JSON.stringify(wTpl));
  }
  // Apply Fortitude starting stat patches — base maxHP/maxStamina derived
  // from gains × ATTR value, mirroring how level-up applies them.
  const fort = ATTRS.fortitude||0;
  if(fort>0){ maxHP+=10*fort; PHP=maxHP; maxStamina+=5*fort; stamina=maxStamina; }
  // Intelligence starting stat patch — max mana + initial mana.
  const intel = ATTRS.intelligence||0;
  if(intel>0){ maxMana+=10*intel; mana=maxMana; }
  // Clear creator-only state so a future "new game" doesn't inherit it.
  metNPCs.clear();
  // Hide modal.
  document.getElementById('cc-modal').style.display='none';
  if(window._ccLook)worldState.look=JSON.parse(JSON.stringify(window._ccLook));applyLook();try{buildViewmodel();}catch(e){}ccLookStop(); // v80 S127 — the look
  if(window._ogCarry){try{if(window._ogCarry.people)worldState.people=window._ogCarry.people;if(window._ogCarry.look)worldState.look=window._ogCarry.look;if(window._ogCarry.item&&typeof bagAdd==='function')bagAdd(window._ogCarry.item);if(window._ogCarry.list)worldState.varekList={n:window._ogCarry.deaths|0,state:'laid'}; /* S2174 — The Last Entry: laid in the crypt */if(typeof addLog==='function')addLog('📖','A new world. The same name; one thing carried through.');}catch(e){}window._ogCarry=null;}
  // v61aw / v61ax: tutorial flow.
  //   1. Show the intro overlay BLACK and OPAQUE first (no text yet) — this
  //      hides every scene transition that follows so the player never
  //      sees a frame of Ashenmoor or the title-screen behind the action.
  //   2. _enterGame() turns on the in-game UI (HUD, hub button, etc.).
  //   3. goToDungeon(TUTORIAL_PORTAL) fires its own doFade and builds the
  //      crypt scene + spawns the player + starts dungeon music. All of
  //      this happens behind our opaque overlay — invisible to the player.
  //   4. After ~1.4s (long enough for goToDungeon's doFade to settle),
  //      start fading in the per-archetype intro text.
  //   5. After all text shown + 3s hold, the overlay fades to transparent
  //      and the player sees the dim crypt around them with dungeon music
  //      already playing.
  //   6. Q0 popup fires once the overlay is gone, giving the player their
  //      first "I find myself inside of a crypt" journal beat.
  worldState.tutorialDone = false;
  // v61b0: gate the main game tick on this flag so enemies don't attack /
  // damage the player during the ~12s intro fade. Cleared in the
  // showIntroFade resolve callback below before the Q0 popup fires.
  _introFadeActive = true;
  // v61b0: tell initAudio (called inside _enterGame) to start dungeon
  // music directly instead of its default 'overworld' track. Without
  // this, overworld music briefly fires between initAudio and the
  // explicit startMusic('dungeon') below, which players hear as a
  // fragment of village music after character creation. Reset to null
  // immediately after _enterGame so the override doesn't leak.
  _initialMusicOverride = {zone:'dungeon', theme: TUTORIAL_PORTAL.theme};
  // Step 1: paint the overlay black immediately. We deliberately don't
  // call showIntroFade yet — that function fades text IN. We just want
  // the black layer up first so the next steps are masked.
  const _introOv = document.getElementById('intro-overlay');
  if(_introOv){
    _introOv.style.transition = '';
    _introOv.style.opacity = '1';
    _introOv.style.display = 'flex';
  }
  _enterGame();
  _initialMusicOverride = null;
  buildViewmodel();
  goToDungeon(TUTORIAL_PORTAL);
  addLog('🪦', `${playerName} woke in the dark.`);
  // Wait for goToDungeon's doFade to settle, then run the text fade-in.
  setTimeout(()=>{
    showIntroFade(playerArchetype).then(()=>{
      // Clear the pause flag — game tick resumes, enemies can act, the
      // player can be hurt again. Done BEFORE the Q0 popup fires so the
      // popup itself can pause via its own _qpopOpen mechanism.
      _introFadeActive = false;
      // Q0 popup as the first quest beat. showQuestUpdatePopup queues if
      // anything else is on screen, but at this point the dungeon scene
      // is the only thing live so it fires right away.
      const q0 = getQuest('q0_arrival');
      if(q0 && typeof showQuestUpdatePopup === 'function'){
        showQuestUpdatePopup('accept', q0);
      }
    });
  }, 1400);
}
// Wire the creator's begin button (defensive — element may not exist yet
// if HTML hasn't fully parsed, but on a normal load it will).
// ── v80 S127 — the look panel: swatches and a live preview of the third-person rig ──
window.CCL={r:null,s:null,c:null,rig:null,raf:0,explicit:{},yaw:0,touch:-1e9,last:0,rCv:null,
  // S561 — where the panel draws: the creator's, or the barber's chair (openBarberChair), which leaves out the skin and adds the cloak
  ui:{cv:'cc-look-cv',rows:'cc-look-rows',modal:'cc-modal',skin:true,cloak:false,cloakCol:null}};
// S188 — the preview (Michael, playtest s162): framed head to knees whatever the height, facing you to start, turned by
// dragging on it or with the arrow keys; it turns itself slowly only after four seconds untouched
const CCL_IDLE=4000,CCL_SPIN=.3;
function ccLookFrame(){const R=CCL.rig;if(!R||!CCL.c)return;R.root.rotation.y=0;R.root.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(R.rig.mesh);
  /* S2900 — a tall window (the one sheet's, taller than 0.7 of its width) shows the figure whole, crown to sole; the barber's, head to knees */
  const top=bb.max.y,knee=CCL.c.aspect<.7?Math.min(0,bb.min.y):top*.17,mid=(top+knee)/2,half=(top-knee)/2*(CCL.c.aspect<.7?1.12:1.08),d=half/Math.tan(THREE.MathUtils.degToRad(CCL.c.fov/2));
  CCL.c.position.set(0,mid+.04,d);CCL.c.lookAt(0,mid,0);R.root.rotation.y=CCL.yaw;}
function ccLookTurn(d){CCL.yaw+=d;CCL.touch=performance.now();if(CCL.rig)CCL.rig.root.rotation.y=CCL.yaw;}
(function(){const cv=document.getElementById('cc-look-cv');if(!cv)return;let drag=null;cv.style.cursor='grab';cv.style.touchAction='none';
  cv.addEventListener('pointerdown',e=>{drag=e.clientX;cv.style.cursor='grabbing';try{cv.setPointerCapture(e.pointerId);}catch(err){}ccLookTurn(0);});
  cv.addEventListener('pointermove',e=>{if(drag==null)return;ccLookTurn((e.clientX-drag)*.012);drag=e.clientX;});
  const up=()=>{drag=null;cv.style.cursor='grab';};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  window.addEventListener('keydown',e=>{const m=document.getElementById('cc-modal');if(!m||m.style.display==='none'||!CCL.rig)return;const a=document.activeElement;if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return;
    if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();ccLookTurn((e.code==='ArrowLeft'?-1:1)*.2);}});})();
function ccLookPeople(pp){const L=lookDefault(pp,window._ccArch||playerArchetype,document.getElementById('cc-name')&&document.getElementById('cc-name').value);const cur=window._ccLook||{};
  window._ccLook=Object.assign(L,{style:cur.style||L.style,beard:cur.beard||false,tunic:CCL.explicit.tunic?cur.tunic:L.tunic,breeches:cur.breeches!=null?cur.breeches:L.breeches,boots:cur.boots!=null?cur.boots:L.boots,body:cur.body||'man',tall:cur.tall,build:cur.build,seed:cur.seed,hb:cur.hb,hbTall:cur.hbTall,hbBuild:cur.hbBuild});ccLookRows();ccLookRebuild();}
// S2796 (Michael's B on #2185, the creator's sheet; the concept artist's prototype, docs/prototypes/levelup/creator.js) — on the new look
// the Style and Beard rows hold only what the builder draws: 12 styles (a crest, curly, an afro and thinning are all short hair of some
// length in LOOK_HB_STYLE, two braids and warrior braids one cut), and a beard by its length, 5 (the builder draws one beard, 2 to 7 cm,
// LOOK_HB_BEARD). The old look keeps its 16 and 15. A look saved with a name not in the list keeps it and is drawn as before; the row
// lights the entry the builder draws nearest it (ccDrawnOn).
const CC_STYLES_DRAWN=[['bald','Shorn'],['short','Cropped'],['afro','Short'],['shaggy','Shaggy'],['long','Long'],['tied','Tied back'],['braid','A braid'],['twin','Two braids'],['bun','A bun'],['crown','A crown braid'],['plait','A plait over the shoulder'],['shaved','Shaved sides']];
const CC_BEARDS_DRAWN=[['no','None'],['stubble','Stubble'],['short','Trimmed'],['full','Full'],['long','Long']];
function ccDrawnLists(){const hb=typeof hbOn==='function'&&hbOn();return {styles:hb?CC_STYLES_DRAWN:LOOK_STYLES,beards:hb?CC_BEARDS_DRAWN:LOOK_BEARDS,hb};}
// the entry of a drawn list that stands for a name: itself if listed, else the one the builder draws nearest (same cut, nearest length)
function ccDrawnOn(list,cur,kind){if(list.some(it=>it[0]===cur))return cur;
  if(kind==='beard'){const len=LOOK_HB_BEARD[cur]||0;let best=list[0][0],d=1e9;for(const it of list){const e=Math.abs((LOOK_HB_BEARD[it[0]]||0)-len);if(e<d-1e-9){d=e;best=it[0];}}return best;}
  const st=LOOK_HB_STYLE[cur];if(!st)return cur;let best=cur,d=1e9;
  for(const it of list){const o=LOOK_HB_STYLE[it[0]];if(!o||o[0]!==st[0])continue;const e=Math.abs(o[1]-st[1]);if(e<d-1e-9){d=e;best=it[0];}}return best;}
// S2804 (Michael's B on #2185) — the Height row is your height in metres, a stepper of 1 cm inside your people's range for your body
// (people.js's PEOPLES[pp].body[m|f].metres: a Gatelander man 1.72–1.84 m). The look still keeps the share of the range (L.tall, 0 to 1),
// so a save and a change of people read as before; the stepper shows lo + (hi − lo)·tall to the centimetre and steps it by one.
function ccHeightRange(pp,L){try{const P=HB.PEOPLES[pp]||HB.PEOPLES.gatelander;return P.body[L.body==='woman'?'f':'m'].metres;}catch(e){return null;}}
function ccHeightCm(pp,L){const r=ccHeightRange(pp,L);if(!r)return null;const t=L.tall==null?.5:L.tall;return Math.round((r[0]+(r[1]-r[0])*t)*100);}
function ccHeightStep(pp,L,d){const r=ccHeightRange(pp,L);if(!r)return;const lo=Math.round(r[0]*100),hi=Math.round(r[1]*100),cm=Math.max(lo,Math.min(hi,ccHeightCm(pp,L)+d));
  L.tall=+((cm/100-r[0])/(r[1]-r[0])).toFixed(4);if(L.tall<0)L.tall=0;if(L.tall>1)L.tall=1;}
function ccHeightRow(box,L,pp,row){const r=ccHeightRange(pp,L);if(!r){row('Height',LOOK_HB_TALL,()=>L.tall==null?.5:L.tall,v=>{L.tall=v;});return;}
  const cm=ccHeightCm(pp,L),lo=Math.round(r[0]*100),hi=Math.round(r[1]*100),ink=CCL.ui.ink||'#b8a880';
  const d=document.createElement('div');d.className='cc-height'+(CCL.ui.skin?' cc-half':'');d.style.cssText='display:flex;align-items:center;gap:6px';
  const l=document.createElement('span');l.textContent='Height';l.style.cssText='width:'+(CCL.ui.skin?52:64)+'px;color:'+ink+';font-size:12px;flex:none';d.appendChild(l);
  const ar=(t,dd,off)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.title=dd<0?'1 cm shorter':'1 cm taller';b.disabled=off;
    b.style.cssText='padding:1px 8px;cursor:'+(off?'default':'pointer')+';font:14px Georgia,serif;border-radius:4px;background:#2a2020;color:'+(off?'#5a4a3a':'#c8b8a0')+';border:1px solid #5a4a3a';
    b.onclick=()=>{ccHeightStep(pp,L,dd);ccLookRows();ccLookRebuild();};return b;};
  d.appendChild(ar('‹',-1,cm<=lo));
  const v=document.createElement('b');v.className='cc-height-m';v.textContent=(cm/100).toFixed(2)+' m';v.style.cssText='min-width:52px;text-align:center;font:13px Georgia,serif;color:#f0e2c0;font-variant-numeric:tabular-nums';d.appendChild(v);
  d.appendChild(ar('›',1,cm>=hi));
  const s=document.createElement('small');s.textContent=(lo/100).toFixed(2)+'–'+(hi/100).toFixed(2);s.style.cssText='color:'+ink+';font-size:11px;opacity:.8';d.appendChild(s);
  box.appendChild(d);}
function ccLookRows(){const box=document.getElementById(CCL.ui.rows);if(!box)return;const pp=window._ccPeople||'gatelander';let P=null;try{P=WORLD.PEOPLES[pp];}catch(e){}const L=window._ccLook;
  /* S2900 — the one sheet: on the creator a short row takes half the width beside its pair (Body and Height, Skin and Hair, Breeches and Boots) */
  const half=CCL.ui.skin?' cc-half':'';
  const row=(label,items,get,set,opt)=>{const r=document.createElement('div');r.className='cc-row'+(opt&&opt.half?half:'');r.style.cssText='display:flex;align-items:center;gap:6px;flex-wrap:wrap';const l=document.createElement('span');l.textContent=label;l.style.cssText='width:'+(opt&&opt.half&&half?52:64)+'px;color:'+(CCL.ui.ink||'#b8a880')+';font-size:12px;flex:none';r.appendChild(l);
    for(const it of items){const b=document.createElement('button');b.type='button';const col=typeof it==='number';b.title=col?'#'+it.toString(16).padStart(6,'0'):it[1];b.textContent=col?'':it[1];const on=get()===(col?it:it[0]);
      b.style.cssText=col?`width:22px;height:22px;border-radius:50%;cursor:pointer;background:#${it.toString(16).padStart(6,'0')};border:2px solid ${on?'#e8c860':'rgba(0,0,0,.5)'};box-shadow:${on?'0 0 0 1px #e8c860':'none'}`:`padding:3px 8px;cursor:pointer;font:12px Georgia,serif;border-radius:4px;background:${on?'#3a2a16':'#2a2020'};color:${on?'#f0e2c0':'#c8b8a0'};border:1px solid ${on?'#c8a84a':'#5a4a3a'}`;
      b.onclick=()=>{set(col?it:it[0]);ccLookRows();ccLookRebuild();};r.appendChild(b);}
    box.appendChild(r);};
  box.innerHTML='';
  /* F10 (S1246) — on the new look the builder's body: man or woman, and the height and build inside the people's ranges (the creator only) */
  const hbRows=CCL.ui.skin&&typeof hbOn==='function'&&hbOn();
  if(hbRows){row('Body',[['man','Man'],['woman','Woman']],()=>L.body||'man',v=>{L.body=v;if(v==='woman')L.beard=false;},{half:true});ccHeightRow(box,L,pp,row);ccBuildRow(box,L);}
  if(CCL.ui.skin)row('Skin',P&&P.skin||[0xd4a878],()=>L.skin,v=>{L.skin=v;},{half:true});
  row('Hair',P&&P.hair||[0x3a2a1a],()=>L.hair,v=>{L.hair=v;},{half:true});
  const DL=ccDrawnLists();
  row('Style',DL.styles,()=>DL.hb?ccDrawnOn(DL.styles,L.style,'style'):L.style,v=>{L.style=v;});
  if(!(DL.hb&&L.body==='woman'))row('Beard',DL.beards,()=>{const b=L.beard===true?'full':L.beard||'no';return DL.hb?ccDrawnOn(DL.beards,b,'beard'):b;},v=>{L.beard=v==='no'?false:v;});
  row('Tunic',LOOK_TUNICS,()=>L.tunic,v=>{L.tunic=v;CCL.explicit.tunic=true;});
  row('Breeches',LOOK_BREECHES,()=>L.breeches,v=>{L.breeches=v;},{half:true});
  row('Boots',LOOK_BOOTS,()=>L.boots,v=>{L.boots=v;},{half:true});
  if(CCL.ui.cloak)row('Cloak',LOOK_TUNICS,()=>CCL.ui.cloakCol,v=>{CCL.ui.cloakCol=v;});}
function ccLookRebuild(){const cv=document.getElementById(CCL.ui.cv);if(!cv||!window._ccLook)return;
  if(CCL.r&&CCL.rCv!==cv){try{CCL.r.dispose();}catch(e){}CCL.r=null;}
  /* S2900 — the preview's size is its canvas's own (the creator's 300 × 470 on the one sheet, the barber's 200 × 250), read once */
  if(!cv.dataset.w){cv.dataset.w=cv.getAttribute('width')||200;cv.dataset.h=cv.getAttribute('height')||250;}const cw=+cv.dataset.w,ch=+cv.dataset.h;
  if(!CCL.r){CCL.rCv=cv;try{CCL.r=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});CCL.r.setSize(cw,ch,false);CCL.r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));CCL.s=new THREE.Scene();CCL.s.add(new THREE.AmbientLight(0xffffff,.55));const d=new THREE.DirectionalLight(0xfff0d0,.9);d.position.set(1.2,2,1.6);CCL.s.add(d);const d2=new THREE.DirectionalLight(0xc0c8ff,.35);d2.position.set(-1.5,.8,-1);CCL.s.add(d2);CCL.c=new THREE.PerspectiveCamera(28,cw/ch,.1,10);}catch(e){CCL.r=null;return;}}
  if(CCL.rig)tpDispose(CCL.rig);
  const keep={};for(const k in EQ){keep[k]=EQ[k];}EQ.head=null;EQ.chest={name:'Tattered Tunic'};EQ.legs={name:'Worn Breeches'};EQ.feet={name:'Leather Boots'};EQ.hands=null;EQ.weapon=null;EQ.offhand=null;EQ.ammo=null;EQ.amulet=null;if(EQ.back&&CCL.ui.cloakCol!=null)EQ.back=Object.assign({},EQ.back,{col:CCL.ui.cloakCol});
  try{CCL.rig=tpBuild(window._ccLook,window._ccPeople||'gatelander');}finally{for(const k in keep)EQ[k]=keep[k];}
  /* F10 (S1246) — on the new look the look carries the builder's genome it was built with (worldState.look.hb, the character row) */
  if(CCL.rig&&CCL.rig.hbSaved){const L=window._ccLook;L.hb=CCL.rig.hbSaved;L.hbTall=L.tall;L.hbBuild=L.build;}
  /* S2815 (the critic's s2129) — a look with no height of its own wears the stature its seed rolled, while the Height row read the
     middle of the range: the row takes its share from the body built, so the row, the preview and the four peoples' cards agree. A
     stature outside the people's range is held to it, and the body is built again at that height. The creator only: the barber's chair
     keeps the look as it came. */
  if(CCL.ui.skin&&CCL.rig&&CCL.rig.hbSaved&&window._ccLook.tall==null&&CCL.rig.rig&&CCL.rig.rig.hbG){const L=window._ccLook,r=ccHeightRange(window._ccPeople||'gatelander',L);
    if(r&&r[1]>r[0]){const st=HB.statureOf(CCL.rig.rig.hbG),t=+((st-r[0])/(r[1]-r[0])).toFixed(4),tc=Math.max(0,Math.min(1,t));L.tall=tc;
      if(tc===t){L.hbTall=tc;ccLookRows();}else{ccLookRows();return ccLookRebuild();}}}
  if(CCL.rig){CCL.rig.root.position.set(0,0,0);CCL.s.add(CCL.rig.root);
    // an easy stance: arms down, a slight turn of the head
    tpSet(CCL.rig.shL,.05,0,.08,1);tpSet(CCL.rig.shR,.05,0,-.08,1);tpSet(CCL.rig.elL,-.15,0,0,1);tpSet(CCL.rig.elR,-.15,0,0,1);tpSet(CCL.rig.head,0,-.15,0,1);tpHBPose(CCL.rig);ccLookFrame();}
  CCL.touch=performance.now(); /* F10 — the builder's body takes most of a second to build: the preview holds still for its four seconds from when it is shown */
  if(!CCL.raf)ccLookLoop();
  ccPeopleSoon();}
function ccLookLoop(){CCL.raf=requestAnimationFrame(ccLookLoop);const m=document.getElementById(CCL.ui.modal);if(!m||m.style.display==='none'){ccLookStop();return;}const now=performance.now(),dt=Math.min(.1,(now-(CCL.last||now))/1000);CCL.last=now;if(CCL.r&&CCL.rig){if(now-CCL.touch>CCL_IDLE)CCL.yaw+=dt*CCL_SPIN;CCL.rig.root.rotation.y=CCL.yaw;try{CCL.r.render(CCL.s,CCL.c);}catch(e){}}}
// S2805 (Michael's B on #2185; the concept artist's creator.js, peopleB) — on the new look each of the four peoples' buttons shows you as
// that people would make you: the same seed, body and share of the height and build, your people's choices for your own and the other
// peoples' first skin and second hair, in what the creator dresses you in. All four at one scale (2.05 m of height in each picture, a
// tick at 1.8 m), with the height under each, crown to sole. Drawn one body at a time after the preview, a beat after the last change,
// by an offscreen renderer of their own; a picture whose choices have not changed is kept.
const CC_PP={span:2.05,w:88,h:128,wait:450,gen:0,t:0,R:null,S:null,C:null,keys:{},st:{},sil:{}};
function ccPeopleKey(L,pp){return JSON.stringify([pp,L.body||'man',L.seed||null,L.tall==null?.5:L.tall,L.build==null?.5:L.build,L.style,L.beard,L.tunic,L.breeches,L.boots,pp===(window._ccPeople||'gatelander')?[L.skin,L.hair,L.hb&&L.hb.seed]:0]);}
function ccPeopleLook(L,pp){if(pp===(window._ccPeople||'gatelander'))return L;let P=null;try{P=WORLD.PEOPLES[pp];}catch(e){}
  return Object.assign({},L,{skin:P&&P.skin?P.skin[0]:L.skin,hair:P&&P.hair?P.hair[Math.min(1,P.hair.length-1)]:L.hair,hb:null,hbTall:null,hbBuild:null});}
function ccPeopleSoon(){if(!(CCL.ui&&CCL.ui.skin)||typeof hbOn!=='function'||!hbOn())return;const g=++CC_PP.gen,L=window._ccLook,pg=document.getElementById('cc-people-grid');
  /* a picture whose choices changed is stale until it is drawn again: its height mark goes */
  if(L&&pg)for(const b of pg.querySelectorAll('button'))if(b.dataset.pp&&CC_PP.keys[b.dataset.pp]!==ccPeopleKey(L,b.dataset.pp))delete b.dataset.stature;clearTimeout(CC_PP.t);CC_PP.t=setTimeout(()=>ccPeopleDraw(g,0),CC_PP.wait);}
function ccPeopleCell(b){let c=b.querySelector('canvas.cc-pp');if(c)return c;
  b.style.display='flex';b.style.flexDirection='column';b.style.alignItems='center';b.style.gap='2px';
  c=document.createElement('canvas');c.className='cc-pp';const k=Math.min(2,window.devicePixelRatio||1);c.width=Math.round(CC_PP.w*k);c.height=Math.round(CC_PP.h*k);
  c.style.cssText='width:'+CC_PP.w+'px;height:'+CC_PP.h+'px;background:rgba(20,14,6,.6);border-radius:4px;pointer-events:none';b.insertBefore(c,b.firstChild);
  const m=document.createElement('small');m.className='cc-pp-m';m.style.cssText='font:11px Georgia,serif;opacity:.85;font-variant-numeric:tabular-nums;pointer-events:none';b.appendChild(m);return c;}
function ccPeopleRenderer(w,h,span){if(!CC_PP.R){const cv=document.createElement('canvas');CC_PP.R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:true});CC_PP.R.setPixelRatio(1);CC_PP.R.setClearColor(0,0);
    const S=CC_PP.S=new THREE.Scene();S.add(new THREE.AmbientLight(0xffffff,.55));const d=new THREE.DirectionalLight(0xfff0d0,.9);d.position.set(1.2,2,1.6);S.add(d);const d2=new THREE.DirectionalLight(0xc0c8ff,.35);d2.position.set(-1.5,.8,-1);S.add(d2);
    CC_PP.C=new THREE.PerspectiveCamera(20,w/h,.5,40);}
  CC_PP.R.setSize(w,h,false);const C=CC_PP.C;C.aspect=w/h;const half=span/2,d=half/Math.tan(THREE.MathUtils.degToRad(C.fov/2));C.position.set(0,half,d);C.lookAt(0,half,0);C.updateProjectionMatrix();return CC_PP.R;}
// one body drawn: the genome for a look and a people, dressed as the creator dresses you, built lean, drawn once, disposed
function ccPeopleShot(Lx,pp,w,h,span,yaw){let P=null;try{const L=window._ccLook,nm=typeof playerName==='string'?playerName:'',E=lookHBGenome(Lx,pp,nm,Lx.body==='woman');if(!E)return null;
    const G=JSON.parse(JSON.stringify(E.G)),D=Object.assign({skirt:null},HB.DRESS_FLAGS);for(const k of HB.GARMENTS)D[k]=null;
    D.tunic=hbRGB(L.tunic!=null?L.tunic:0x5a2a20);D.trousers=hbRGB(L.breeches!=null?L.breeches:0x3a2a1a);D.boots=hbRGB(L.boots!=null?L.boots:0x2a1c10);D.belt=[.3,.2,.12];G.dress=D;G.scar=null;
    const R=ccPeopleRenderer(w,h,span);P=HB.makePerson(G,HB_LEAN);P.root.traverse(o=>{if(o.isMesh)o.frustumCulled=false;});P.root.rotation.y=yaw;CC_PP.S.add(P.root);P.root.updateMatrixWorld(true);
    R.render(CC_PP.S,CC_PP.C);const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(R.domElement,0,0,w,h);return {c,G,st:HB.statureOf(G)};}
  finally{if(P){P.root.removeFromParent();P.root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){const ms=Array.isArray(o.material)?o.material:[o.material];for(const q of ms){if(q.map&&q.map.isCanvasTexture)q.map.dispose();q.dispose();}}});if(P.skeleton&&P.skeleton.boneTexture)P.skeleton.dispose();}}}
// S2806 (Michael's B on #2185; creator.js's BUILDS5) — the Build row is five silhouettes of your own body, slight to strong, in ink, the
// one you have in rubric. Inside a people's own range the builds barely differ (the concept artist measured 5% of silhouette area
// from end to end), so the five run past it on the same lerp, −3 to 3.5 of the people's range of muscle and weight, clamped to the
// builder's .05 to 1 (lookHBGenome): the prototype's one rule change, which Michael's B takes with it. The middle is the people's middle.
// A look saved with a build of its own keeps it, and the row lights the silhouette nearest it.
const CC_BUILDS=[[-3,'Slight'],[-1.25,'Lean'],[.5,'Middling'],[2,'Broad'],[3.5,'Strong']],CC_INK=[62,40,22],CC_RUBRIC=[122,31,16];
function ccBuildOn(L){const v=L.build==null?.5:L.build;let best=CC_BUILDS[0][0],d=1e9;for(const [b] of CC_BUILDS){const e=Math.abs(b-v);if(e<d-1e-9){d=e;best=b;}}return best;}
function ccBuildKey(L,v){const pp=window._ccPeople||'gatelander';return ccPeopleKey(Object.assign({},L,{build:v}),pp);}
// a mask (the body's alpha) inked into a cell's canvas
function ccBuildPaint(c,mask,on){const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);if(!mask)return;x.globalCompositeOperation='source-over';x.drawImage(mask,0,0,c.width,c.height);
  x.globalCompositeOperation='source-in';const k=on?CC_RUBRIC:CC_INK;x.fillStyle='rgb('+k.join(',')+')';x.fillRect(0,0,c.width,c.height);x.globalCompositeOperation='source-over';}
function ccBuildRow(box,L){const ink=CCL.ui.ink||'#b8a880',on=ccBuildOn(L),pp=window._ccPeople||'gatelander',k=Math.min(2,window.devicePixelRatio||1);
  const d=document.createElement('div');d.className='cc-build';d.style.cssText='display:flex;align-items:flex-end;gap:6px';
  const l=document.createElement('span');l.textContent='Build';l.style.cssText='width:64px;color:'+ink+';font-size:12px;flex:none;align-self:center';d.appendChild(l);
  for(const [v,name] of CC_BUILDS){const b=document.createElement('button');b.type='button';b.title=name;b.dataset.build=v;const lit=v===on;
    b.style.cssText='display:flex;flex-direction:column;align-items:center;gap:1px;padding:2px 3px;cursor:pointer;border-radius:4px;background:'+(lit?'#e8dcc0':'#d8ccb0')+';border:1px solid '+(lit?'#c8a84a':'#5a4a3a');
    const c=document.createElement('canvas');c.className='cc-build-s';c.width=Math.round(30*k);c.height=Math.round(56*k);c.style.cssText='width:30px;height:56px;pointer-events:none';b.appendChild(c);
    const t=document.createElement('small');t.textContent=name;t.style.cssText='font:10px Georgia,serif;color:'+(lit?'#7a1f10':'#3e2816')+';pointer-events:none';b.appendChild(t);
    const S=CC_PP.sil[v];if(S&&S.key===ccBuildKey(L,v))ccBuildPaint(c,S.mask,lit);else b.dataset.stale='1';
    b.onclick=()=>{L.build=v;ccLookRows();ccLookRebuild();};d.appendChild(b);}
  box.appendChild(d);}
// the jobs after a change: the four peoples' pictures, then the five builds, each skipped when its choices have not changed
function ccPeopleDraw(g,i){if(g!==CC_PP.gen)return;const m=document.getElementById(CCL.ui.modal),pg=document.getElementById('cc-people-grid'),L=window._ccLook;if(!m||m.style.display==='none'||!pg||!L)return;
  const ppB=[...pg.querySelectorAll('button')].filter(b=>b.dataset.pp),own=window._ccPeople||'gatelander';
  if(i<ppB.length){const b=ppB[i],pp=b.dataset.pp,key=ccPeopleKey(L,pp),c=ccPeopleCell(b);
    if(CC_PP.keys[pp]===key){if(!b.dataset.stature&&CC_PP.st[pp])b.dataset.stature=CC_PP.st[pp];return ccPeopleDraw(g,i+1);} /* back to choices already drawn: the mark returns */
    const t0=performance.now();try{const r=ccPeopleShot(ccPeopleLook(L,pp),pp,c.width,c.height,CC_PP.span,-.25);if(r){
      const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);x.drawImage(r.c,0,0);
      // the tick at 1.8 m, at the body's own depth, so the four compare
      const y=(1-(new THREE.Vector3(0,1.8,0).project(CC_PP.C).y+1)/2)*c.height;x.strokeStyle='rgba(232,200,96,.45)';x.lineWidth=1;x.setLineDash([3,3]);x.beginPath();x.moveTo(0,y);x.lineTo(c.width,y);x.stroke();x.setLineDash([]);
      b.querySelector('.cc-pp-m').textContent=r.st.toFixed(2)+' m';b.dataset.stature=CC_PP.st[pp]=r.st.toFixed(3);b.dataset.ms=Math.round(performance.now()-t0);CC_PP.keys[pp]=key;}}
    catch(e){console.warn('S2805: the people\'s picture failed',pp,e);}
    CC_PP.t=setTimeout(()=>ccPeopleDraw(g,i+1),30);return;}
  const j=i-ppB.length;if(j>=CC_BUILDS.length)return;const v=CC_BUILDS[j][0],key=ccBuildKey(L,v),S=CC_PP.sil[v];
  if(S&&S.key===key)return ccPeopleDraw(g,i+1);
  const t0=performance.now();try{const cm=ccHeightCm(own,L)||175,w=Math.round(30*2),h=Math.round(56*2),r=ccPeopleShot(Object.assign({},L,{build:v}),own,w,h,cm/100+.06,0);
    if(r){CC_PP.sil[v]={key,mask:r.c,st:r.st,ms:Math.round(performance.now()-t0),muscle:r.G.muscle,weight:r.G.weight};
      const cell=document.querySelector('#cc-look-rows .cc-build button[data-build="'+v+'"]');if(cell){ccBuildPaint(cell.querySelector('canvas'),r.c,v===ccBuildOn(L));delete cell.dataset.stale;}}}
  catch(e){console.warn('S2806: the build\'s silhouette failed',v,e);}
  CC_PP.t=setTimeout(()=>ccPeopleDraw(g,i+1),30);}
function ccLookStop(){if(CCL.raf)cancelAnimationFrame(CCL.raf);CCL.raf=0;}
(function(){const sh=document.getElementById('cc-look-shuffle');if(sh)sh.onclick=()=>{const pp=window._ccPeople||'gatelander';let P=null;try{P=WORLD.PEOPLES[pp];}catch(e){}const pk=a=>a[Math.floor(Math.random()*a.length)];const L=window._ccLook||lookDefault(pp,playerArchetype);L.skin=pk(P&&P.skin||[L.skin]);L.hair=pk(P&&P.hair||[L.hair]);const DL=ccDrawnLists();L.style=pk(DL.styles)[0];L.beard=Math.random()<.35?pk(DL.beards.slice(1))[0]:false;L.tunic=pk(LOOK_TUNICS);L.breeches=pk(LOOK_BREECHES);L.boots=pk(LOOK_BOOTS);L.seed='player:'+Math.random().toString(36).slice(2,9);L.hb=null;if(L.body==='woman')L.beard=false;CCL.explicit.tunic=true;window._ccLook=L;ccLookRows();ccLookRebuild();};})();
// S561 — the barber's chair (barber slice 2; Michael's B on #144, the fee his A on #151): the look panel on a parchment slip, your
// hair, style and beard, the dyes of your own tunic, breeches and boots, and your cloak's if you wear one. The skin is not the
// barber's. Rising keeps what you chose and pays the visit's fee through the systems builder's barberPay(house, changed): nothing
// changed is free, a short purse keeps you in the chair with nothing taken. "Leave as you came" puts it all back.
let barberOpen=false;
function openBarberChair(house){
  if(!worldState.look)worldState.look=lookDefault((()=>{try{return WORLD.playerPeople();}catch(e){return 'gatelander';}})(),playerArchetype,playerName);
  if(typeof _releasePointerLockForMenu==='function')_releasePointerLockForMenu();
  let ov=document.getElementById('barberui');
  if(!ov){ov=document.createElement('div');ov.id='barberui';
    ov.style.cssText='position:fixed;inset:0;z-index:8500;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.35)';
    ov.innerHTML='<div style="width:560px;max-width:94vw;padding:20px 24px;background:#e9dcc2;color:#3a2c18;border:6px double #8a7040;border-radius:6px;font-family:Georgia,serif;box-shadow:0 10px 40px #000a">'+
      '<div id="barber-title" style="font-size:20px;letter-spacing:.04em;text-align:center"></div>'+
      '<div style="display:flex;gap:14px;margin:12px 0;align-items:flex-start"><canvas id="barber-cv" width="200" height="250" style="width:200px;height:250px;background:rgba(40,28,12,.85);border:1px solid #a89060;border-radius:4px;flex:none;cursor:grab;touch-action:none"></canvas>'+
      '<div id="barber-rows" style="flex:1;display:flex;flex-direction:column;gap:7px"></div></div>'+
      '<div id="barber-fee" style="font-size:13px;color:#6a5a3a;text-align:center;min-height:18px"></div>'+
      '<div style="display:flex;justify-content:space-around;border-top:1px solid #a89060;padding-top:10px;margin-top:6px">'+
      '<button type="button" id="barber-rise" style="background:none;border:none;font:18px Georgia,serif;color:#3a2c18;cursor:pointer">Rise</button>'+
      '<button type="button" id="barber-leave" style="background:none;border:none;font:18px Georgia,serif;color:#3a2c18;cursor:pointer">Leave as you came</button></div></div>';
    document.body.appendChild(ov);
    const cv=ov.querySelector('#barber-cv');let drag=null;
    cv.addEventListener('pointerdown',e=>{drag=e.clientX;try{cv.setPointerCapture(e.pointerId);}catch(err){}ccLookTurn(0);});
    cv.addEventListener('pointermove',e=>{if(drag==null)return;ccLookTurn((e.clientX-drag)*.012);drag=e.clientX;});
    const up=()=>{drag=null;};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);}
  const was=JSON.stringify(worldState.look),cloak=EQ.back&&EQ.back.cloak?EQ.back:null,cloakWas=cloak&&cloak.col!=null?cloak.col:null;
  window._ccLook=JSON.parse(was);CCL.explicit={tunic:true};
  CCL.ui={cv:'barber-cv',rows:'barber-rows',modal:'barberui',skin:false,cloak:!!cloak,cloakCol:cloakWas,ink:'#5a4426'};
  ov.querySelector('#barber-title').textContent=(house&&house.name)||'The barber’s chair';
  const fee=typeof barberFee==='function'?barberFee(house):null;
  ov.querySelector('#barber-fee').textContent=fee!=null?`${fee} gold for the visit, whatever is changed; nothing, if nothing is.`:'';
  const close=()=>{ov.style.display='none';barberOpen=false;ccLookStop();CCL.ui={cv:'cc-look-cv',rows:'cc-look-rows',modal:'cc-modal',skin:true,cloak:false,cloakCol:null};};
  ov.querySelector('#barber-leave').onclick=()=>{window._ccLook=null;close();};
  ov.querySelector('#barber-rise').onclick=()=>{const L=window._ccLook,bare=o=>JSON.stringify(Object.assign({},o,{hb:null,hbTall:null,hbBuild:null})),changed=bare(L)!==bare(JSON.parse(was))||(cloak&&CCL.ui.cloakCol!==cloakWas);
    const res=typeof barberPay==='function'?barberPay(house,changed):(changed?'paid':'free');
    if(res==='poor'){ov.querySelector('#barber-fee').textContent=fee!=null?`Not enough gold: the visit is ${fee}.`:'Not enough gold.';return;}
    if(changed){worldState.look=JSON.parse(JSON.stringify(L));if(cloak&&CCL.ui.cloakCol!=null)cloak.col=CCL.ui.cloakCol;applyLook();try{buildViewmodel();}catch(e){}}
    window._ccLook=null;close();showMsg(changed?'You rise from the chair, changed.':'You rise from the chair as you sat down.','#c8b880');};
  ov.style.display='flex';barberOpen=true;CCL.yaw=0;CCL.touch=performance.now();ccLookRows();ccLookRebuild();}
// S690 — the pause leaf (backlog E, Michael's B on #208; the leaf routed to the look builder by the producer, 9 Oct). Esc in play,
// with no panel open, stops the world and opens one parchment leaf over it: the date, the place and the rows (Resume, Save, Load,
// Settings (S691), The keys, Quit to the title). In a real browser the first Esc in play is the browser's, to let the pointer go, and the page never
// sees the key: so the leaf also opens when the lock is lost and no panel asked for that (`_lockReleaseAskedAt`, 10-player.js).
// ↑/↓ choose, E or Enter takes, Esc resumes (or goes back from the keys). Quit asks a second time. The world stays stopped while
// Save or Load is open from here, and the leaf comes back when that menu closes, unless a load replaced the world.
let pauseOpen=false;
const PAUSE_ROWS=[['resume','Resume','back to the road','▷'],['save','Save','write this day in the register','✒'],['load','Load','go back to a day you kept','❧'],['settings','Settings','sound, look speed, the light','⚙'],['keys','The keys','what each key does','⌨'],['quit','Quit to the title','what you have not saved is lost','⎋']];
const PAUSE_KEYS=[[['W','A','S','D'],'walk'],[['Mouse'],'look'],[['Left'],'strike; hold for a power blow'],[['Right'],'block; strike while blocking to bash'],[['Shift'],'run'],[['Space'],'jump'],[['Q'],'roll'],[['R','Wheel'],'lock on, and let go'],
  [['Ctrl'],'sneak'],[['E'],'speak, open, take, use'],[['F'],'cast the spell in hand'],[['I'],'your pack'],[['Tab'],'the book: map, quests, journal'],[['M'],'mute the spoken lines'],[['Esc'],'close a panel; in play, this leaf'],[['1','–','0'],'answer in a talk']];
const pauseLeaf={on:0,view:'leaf',quit:false,sub:null,set:0};
// S691 — the settings sheet: the rows in order (↑/↓ walk them, ←/→ set). The challenge row is there only when the systems builder's
// rule is (`setChallenge`, `challengeStep`, Session 684 on auto/systems): it is kept with the world, the rest in this browser.
const CHALLENGE_MUL=[[2,.5],[1.5,.75],[1,1],[.75,1.5],[.5,2]];
function settingRows(){const r=[
  {k:'master',g:'Sound',w:'Everything',min:0,max:100,st:5,note:'over the speaker button’s loud or quiet'},
  {k:'music',w:'Music',min:0,max:100,st:5,note:'by the place you stand'},
  {k:'effects',w:'Blows and steps',min:0,max:100,st:5,note:'the sword, the bow, the doors, the weather'},
  {k:'ambience',w:'Ambience',min:0,max:100,st:5,note:'the place: the wind, the water, a town about you'}, /* S2727 — #2071 B */
  {k:'voices',w:'Spoken lines',min:0,max:100,st:5,note:'the people’s voices; M still mutes them anywhere'},
  {k:'bright',g:'The light',w:'Brightness',min:-50,max:50,st:5,note:'set it so the left mark can only just be seen',marks:true},
  {k:'fov',w:'Field of view',min:60,max:100,st:5,fmt:v=>v+'°',note:'75 as it was; from 60 to 100'},
  {k:'full',w:'Full screen',opts:['On','Off'],get:()=>document.fullscreenElement?0:1},
  {k:'look',g:'The mouse',w:'Look speed',min:.25,max:3,st:.05,fmt:v=>v.toFixed(2)+'×',note:'at 1×, 0.23° a pixel, as it was; from a quarter to three times'},
  {k:'invert',w:'Up and down',opts:['As is','Inverted'],get:()=>SETTINGS.invert?1:0},
  {k:'renderer',g:'The renderer',w:'Renderer',opts:['As it was','three.js 0.170'],get:()=>rendererChoice()==='new'?1:0,note:rendererNote()}];
  if(window.OG_LOOK==='new')r.push({k:'quality',w:'Quality',opts:['Low','Middle','High'],get:()=>SETTINGS.quality,note:'the land: grass, shadows, clouds; Middle suits most machines, Low a slow one'}); // S1181 (F3): what the new look's land spends
  if(typeof setChallenge==='function'&&typeof challengeStep==='function'&&typeof CHALLENGE_STEPS!=='undefined')
    r.push({k:'challenge',g:'The challenge',w:'How hard the world strikes',opts:CHALLENGE_STEPS,get:()=>challengeStep()});
  return r;}
function settingSet(row,v){
  if(row.opts){v=Math.max(0,Math.min(row.opts.length-1,v));
    if(row.k==='full'){try{if(v===0&&!document.fullscreenElement){const p=document.documentElement.requestFullscreen();if(p&&p.catch)p.catch(()=>{});}else if(v===1&&document.fullscreenElement)document.exitFullscreen();}catch(e){}}
    else if(row.k==='invert'){SETTINGS.invert=v===1;settingsSave();}
    else if(row.k==='challenge')setChallenge(v);
    else if(row.k==='renderer')setRenderer(v===1?'new':'old',{reload:!started});
    else if(row.k==='quality'){SETTINGS.quality=v;SETTINGS.qualityProbed=true;settingsSave();qualityApply();} /* S1341 — every knob of the level, not the land's alone; S1352 — a level chosen is never probed */
    return;}
  v=Math.max(row.min,Math.min(row.max,Math.round(v/row.st)*row.st));SETTINGS[row.k]=+v.toFixed(2);settingsSave();
  if(['master','music','effects','ambience','voices'].includes(row.k)&&typeof applyVolumes==='function')applyVolumes();
  if(row.k==='bright')settingsLight();}
// S822 (F1) — the renderer: kept in this browser as og.renderer and read by index.html's head script before the game loads,
// so it takes hold on a reload. Since 18 Oct 2026 the new look is the default and the setting keeps only 'old', the way back. Chosen on the title screen it reloads at once; in play it waits, so nothing unsaved is lost.
function rendererChoice(){try{return localStorage.getItem('og.renderer')==='old'?'old':'new';}catch(e){return 'new';}}
function rendererNote(){const want=rendererChoice(),run=window.OG_LOOK||'new';
  return want===run?(run==='new'?'running on three.js 0.170: the same world, the new look to come':'three.js r128, the game as it has been'):'takes hold when the game next loads: save, then reload';}
function setRenderer(look,o){look=look==='new'?'new':'old';try{if(look==='old')localStorage.setItem('og.renderer','old');else localStorage.removeItem('og.renderer');}catch(e){}
  if(o&&o.reload){const u=new URL(location.href);u.searchParams.delete('look');location.replace(u.href);}return look;}
function settingsBack(){Object.assign(SETTINGS,SETTINGS_DEF,{qualityProbed:true});settingsSave();if(typeof applyVolumes==='function')applyVolumes();settingsLight();qualityApply();}
function settingsSheetHTML(){const L=pauseLeaf,rows=settingRows(),ink='#3a2c18',rub='#7a1f10',soft='#8a7050';
  const cols=[['Sound'],['The light'],['The mouse','The renderer','The challenge']],grp={};let cur=null;rows.forEach((r,i)=>{if(r.g)cur=r.g;(grp[cur]=grp[cur]||[]).push([r,i]);});
  const rowHTML=([r,i])=>{const on=i===L.set,wide=r.k==='challenge';let ctl='',val=wide?r.opts[r.get()]:'';
    if(r.opts){const sel=r.get();ctl=`<span style="display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end">${r.opts.map((o,j)=>`<span data-so="${i}:${j}" style="cursor:pointer;font-variant:small-caps;font-size:15px;color:${j===sel?rub:soft};border-bottom:${j===sel?'2px solid '+rub:'2px solid transparent'}">${o}</span>`).join('')}</span>`;}
    else{val=r.fmt?r.fmt(SETTINGS[r.k]):String(SETTINGS[r.k]);ctl=`<input type="range" data-sr="${i}" min="${r.min}" max="${r.max}" step="${r.st}" value="${SETTINGS[r.k]}" style="width:100%;accent-color:${rub};margin:4px 0 0">`;}
    let extra='';
    if(r.marks)extra='<div style="display:flex;gap:8px;align-items:center;margin-top:4px">'+['#060606','#0d0d0d','#161616'].map((c,j)=>`<span style="width:44px;height:24px;border-radius:3px;background:#020202;display:flex;align-items:flex-end;justify-content:center"><span style="width:18px;height:9px;border-radius:9px 9px 0 0;background:${c};margin-bottom:5px;filter:brightness(${(1+SETTINGS.bright/100).toFixed(2)})"></span></span>`).join('')+`<span style="font-style:italic;font-size:11px;color:${soft}">three marks on the night’s black</span></div>`;
    if(r.k==='challenge'){const n=r.get(),m=typeof CHALLENGE_DEALT!=='undefined'&&typeof CHALLENGE_TAKEN!=='undefined'?[CHALLENGE_DEALT[n],CHALLENGE_TAKEN[n]]:CHALLENGE_MUL[n]||[1,1];extra=`<div style="font-size:13px;margin-top:6px;display:flex;justify-content:space-between"><span>Your blows</span><span style="color:${rub}">×${m[0]}</span></div><div style="font-size:13px;display:flex;justify-content:space-between"><span>The foes’ blows</span><span style="color:${rub}">×${m[1]}</span></div>`;}
    const note=r.k==='challenge'?'Adept is the game as it was. Only blows change: levels, loot and gold stay. Kept with this world.':r.note||'';
    return `<div data-srow="${i}" style="padding:8px 10px;border-top:1px solid #c8b48a;border-left:3px solid ${on?rub:'transparent'};background:${on?'rgba(122,31,16,.07)':'none'}">`+
      `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px"><span style="font-size:17px;color:${ink}">${r.w}</span>${r.opts&&!wide?ctl:`<span data-sv="${i}" style="color:${rub};font-variant:small-caps">${val}</span>`}</div>`+
      (r.opts&&!wide?'':`<div style="margin-top:4px">${ctl}</div>`)+extra+(note?`<div style="font-style:italic;font-size:11px;color:${soft};margin-top:2px">${note}</div>`:'')+'</div>';};
  return `<div style="display:flex;align-items:baseline;gap:16px;flex-wrap:wrap"><span style="font-size:34px;color:${rub};font-variant:small-caps;letter-spacing:.04em">Settings</span><span style="flex:1;font-style:italic;font-size:14px;color:#5a4128">Kept in this browser, for every character${rows.some(r=>r.k==='challenge')?'; the challenge is kept with the world':''}.</span><span data-pk="back" style="cursor:pointer;font-variant:small-caps;color:${soft}">${pauseKeyCap('Esc')} back to the leaf</span></div>`+
    '<div style="border-top:1px solid #a89060;margin:8px 0 4px"></div>'+
    `<div style="display:flex;gap:22px;flex-wrap:wrap">${cols.map(gs=>`<div style="flex:1 1 240px;min-width:220px">${gs.filter(g=>grp[g]).map(g=>`<div style="font-variant:small-caps;letter-spacing:.12em;color:${soft};font-size:14px;margin:8px 0 2px">${g}</div>`+grp[g].map(rowHTML).join('')).join('')}</div>`).join('')}</div>`+
    `<div style="border-top:1px solid #a89060;margin:10px 0 6px"></div><div style="display:flex;align-items:center;gap:14px"><button type="button" data-sb="reset" style="background:none;border:1px solid #8a7040;border-radius:2px;padding:3px 10px;font:14px Georgia,serif;color:${ink};font-variant:small-caps;cursor:pointer">As they were</button><span style="flex:1;font-style:italic;font-size:12px;color:${soft}">Every change is heard or seen at once, behind the sheet.</span><button type="button" data-pk="back" style="background:none;border:none;cursor:pointer;font:20px Georgia,serif;color:${rub};font-variant:small-caps">Done</button></div>`;}
function pauseKeyCap(k){return k==='–'?'<span style="margin:0 2px;color:#8a7050">–</span>':`<span style="display:inline-block;min-width:16px;padding:1px 6px;margin-right:3px;border:1px solid #8a7040;border-bottom-width:2px;border-radius:3px;background:#f3e8d0;font:12px Georgia,serif;color:#3a2c18;text-align:center">${k}</span>`;}
function pauseLeafEl(){let ov=document.getElementById('pauseui');if(ov)return ov;
  ov=document.createElement('div');ov.id='pauseui';
  ov.style.cssText='position:fixed;inset:0;z-index:8400;display:none;background:rgba(10,8,4,.45);backdrop-filter:blur(2px) sepia(.25);-webkit-backdrop-filter:blur(2px) sepia(.25);cursor:default';
  ov.innerHTML='<div style="position:absolute;top:28px;right:36px;font:14px Georgia,serif;letter-spacing:.32em;color:#e9dcc2cc;text-transform:uppercase;pointer-events:none">The world stands still</div>'+
    '<div id="pause-paper" style="position:absolute;left:max(16px,6vw);top:50%;transform:translateY(-50%);width:420px;max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;padding:24px 30px 16px;background:#e9dcc2;color:#3a2c18;border:6px double #8a7040;border-radius:6px;font-family:Georgia,serif;box-shadow:0 10px 40px #000a"></div>'+
    '<div id="pause-foot" style="position:absolute;right:36px;bottom:22px;font:italic 12px Georgia,serif;color:#e9dcc2cc;pointer-events:none"></div>';
  document.body.appendChild(ov);return ov;}
function pauseLeafDraw(){const ov=pauseLeafEl(),P=ov.querySelector('#pause-paper'),L=pauseLeaf;
  const rule='<div style="border-top:1px solid #a89060;margin:10px 0 8px"></div>';
  P.style.width=L.view==='settings'?'min(1100px, calc(100vw - 32px))':'420px';P.style.left=L.view==='settings'?'50%':'max(16px,6vw)';P.style.transform=L.view==='settings'?'translate(-50%,-50%)':'translateY(-50%)';
  if(L.view==='settings'){
    P.innerHTML=settingsSheetHTML();
    ov.querySelector('#pause-foot').innerHTML=`${pauseKeyCap('↑')}${pauseKeyCap('↓')} choose · ${pauseKeyCap('←')}${pauseKeyCap('→')} set · ${pauseKeyCap('Esc')} back`;
    const rows=settingRows();
    P.querySelectorAll('[data-sr]').forEach(inp=>{const i=+inp.dataset.sr;inp.oninput=()=>{L.set=i;settingSet(rows[i],+inp.value);const sv=P.querySelector(`[data-sv="${i}"]`);if(sv)sv.textContent=rows[i].fmt?rows[i].fmt(SETTINGS[rows[i].k]):String(SETTINGS[rows[i].k]);if(rows[i].marks)P.querySelectorAll('[data-srow="'+i+'"] span span').forEach(s=>s.style.filter=`brightness(${(1+SETTINGS.bright/100).toFixed(2)})`);};inp.onchange=()=>pauseLeafDraw();});
    P.querySelectorAll('[data-so]').forEach(s=>{const [i,j]=s.dataset.so.split(':').map(Number);s.onclick=()=>{L.set=i;settingSet(rows[i],j);pauseLeafDraw();setTimeout(pauseLeafDraw,250);};});
    P.querySelectorAll('[data-srow]').forEach(r=>{r.onmousedown=()=>{L.set=+r.dataset.srow;};});
    const rs=P.querySelector('[data-sb="reset"]');if(rs)rs.onclick=()=>{settingsBack();pauseLeafDraw();};
  } else if(L.view==='keys'){
    P.innerHTML='<div style="font-size:32px;color:#7a1f10;font-variant:small-caps;letter-spacing:.04em">The keys</div>'+rule+
      PAUSE_KEYS.map(([ks,w])=>`<div style="display:flex;align-items:baseline;gap:10px;padding:3px 0;font-size:14px"><span style="min-width:120px">${ks.map(pauseKeyCap).join('')}</span><span style="font-style:italic">${w}</span></div>`).join('')+
      rule+`<button type="button" data-pk="back" style="background:none;border:none;cursor:pointer;padding:0;font:16px Georgia,serif;color:#7a1f10;font-variant:small-caps">${pauseKeyCap('Esc')} back to the leaf</button>`;
    ov.querySelector('#pause-foot').innerHTML='';
  } else {
    let place='';try{place=typeof ssPlaceName==='function'?ssPlaceName()||'':'';}catch(e){}
    let when='';try{when=gameDateLine();}catch(e){}
    const arch=(ARCHETYPES.find(a=>a.id===playerArchetype)||{}).label||'';
    const tag=((document.getElementById('cbar')||{}).textContent||'').match(/build s\d+/);
    P.innerHTML='<div style="font-size:40px;line-height:1;color:#7a1f10;font-variant:small-caps;letter-spacing:.04em">Paused</div>'+
      '<div style="font-style:italic;font-size:16px;color:#5a4128;margin-top:4px">The world waits for you.</div>'+rule+
      `<div style="font-size:16px">${when}</div><div style="font-style:italic;font-size:14px;color:#5a4128">${place}</div>`+
      '<div style="margin-top:8px">'+PAUSE_ROWS.map(([id,w,note,ic],i)=>{const on=i===L.on,ask=id==='quit'&&L.quit;
        return `<div data-pi="${i}" style="display:flex;align-items:center;gap:14px;padding:7px 10px;border-top:${i?'1px solid #c8b48a':'none'};border-left:3px solid ${on?'#7a1f10':'transparent'};background:${on?'rgba(122,31,16,.08)':'none'};cursor:pointer">`+
          `<span style="width:20px;text-align:center;font-size:17px;color:${on?'#7a1f10':'#5a4128'}">${ic}</span>`+
          `<span style="flex:1"><span style="display:block;font-size:21px;font-variant:small-caps;letter-spacing:.03em;color:${on?'#7a1f10':'#3a2c18'}">${ask?'Leave without saving?':w}</span>`+
          `<span style="display:block;font-style:italic;font-size:12px;color:#8a7050">${ask?'E again to go to the title; Esc to stay':note}</span></span>`+
          (id==='resume'?pauseKeyCap('Esc'):'')+'</div>';}).join('')+'</div>'+rule+
      `<div style="display:flex;justify-content:space-between;align-items:baseline;font-size:13px"><span><span style="font-variant:small-caps">${playerName}</span> · ${arch} · level ${level} · ${gold} gold</span><span style="font-style:italic;font-size:11px;color:#a08a60">${tag?tag[0]:''}</span></div>`;
    ov.querySelector('#pause-foot').innerHTML=`${pauseKeyCap('↑')}${pauseKeyCap('↓')} choose · ${pauseKeyCap('E')} take · ${pauseKeyCap('Esc')} resume`;
  }
  P.querySelectorAll('[data-pi]').forEach(r=>{r.onmouseenter=()=>{if(L.on!==+r.dataset.pi){L.on=+r.dataset.pi;L.quit=false;pauseLeafDraw();}};r.onclick=()=>{L.on=+r.dataset.pi;pauseTake();};});
  P.querySelectorAll('[data-pk="back"]').forEach(b=>b.onclick=()=>{L.view='leaf';pauseLeafDraw();});}
function openPauseLeaf(){
  if(pauseOpen||!started||dead||won)return false;
  if(typeof isMenuOpenNow==='function'&&isMenuOpenNow())return false;
  if((typeof cargoOpen!=='undefined'&&cargoOpen)||(typeof brewOpen!=='undefined'&&brewOpen)||(typeof cookOpen!=='undefined'&&cookOpen)||(typeof yardOpen!=='undefined'&&yardOpen))return false; /* the systems builder's factor's board and yard (auto/systems) */
  if(typeof _releasePointerLockForMenu==='function')_releasePointerLockForMenu();
  K.KeyW=K.KeyA=K.KeyS=K.KeyD=K.ShiftLeft=K.Space=false;blocking=false;powerCharging=false;powerCharge=0;
  Object.assign(pauseLeaf,{on:0,view:'leaf',quit:false,sub:null});
  pauseOpen=true;pauseLeafEl().style.display='block';pauseLeafDraw();return true;}
function closePauseLeaf(relock){
  const ov=document.getElementById('pauseui');if(ov)ov.style.display='none';
  pauseOpen=false;pauseLeaf.sub=null;pauseLeaf.quit=false;
  const G=document.getElementById('g');if(G)G.focus();
  if(relock&&started&&!dead&&!won&&document.pointerLockElement!==CV){try{const p=CV.requestPointerLock();if(p&&p.catch)p.catch(()=>{});}catch(e){}}}
function pauseTake(){const L=pauseLeaf,id=PAUSE_ROWS[L.on][0];
  if(id!=='quit')L.quit=false;
  if(id==='resume'){closePauseLeaf(true);return;}
  if(id==='save'||id==='load'){L.sub=id;_slLoaded=false;const G=document.getElementById('g');if(G)G.focus();document.getElementById('pauseui').style.display='none';openSLMenu(id,false);return;}
  if(id==='keys'){L.view='keys';pauseLeafDraw();return;}
  if(id==='settings'){L.view='settings';L.set=0;pauseLeafDraw();return;}
  if(id==='quit'){if(!L.quit){L.quit=true;pauseLeafDraw();return;}location.reload();}}
// closeSLMenu calls this: back to the leaf after a save, or out of it when a load has replaced the world.
function pauseReturn(){if(!pauseOpen||!pauseLeaf.sub)return;pauseLeaf.sub=null;
  if(_slLoaded){closePauseLeaf(false);return;}
  document.getElementById('pauseui').style.display='block';pauseLeafDraw();}
window.addEventListener('keydown',e=>{if(!pauseOpen||pauseLeaf.sub)return;const c=e.code,L=pauseLeaf;let hit=true;
  if(c==='KeyM')hit=false;
  else if(L.view==='settings'){const rows=settingRows(),r=rows[L.set];
    if(c==='Escape'||c==='Backspace'){L.view='leaf';pauseLeafDraw();}
    else if(c==='ArrowUp'||c==='KeyW'){L.set=(L.set+rows.length-1)%rows.length;pauseLeafDraw();}
    else if(c==='ArrowDown'||c==='KeyS'){L.set=(L.set+1)%rows.length;pauseLeafDraw();}
    else if(r&&(c==='ArrowLeft'||c==='ArrowRight'||c==='KeyA'||c==='KeyD')){const d=(c==='ArrowLeft'||c==='KeyA')?-1:1;settingSet(r,r.opts?r.get()+d:SETTINGS[r.k]+d*r.st);pauseLeafDraw();}
    else if(r&&r.opts&&(c==='KeyE'||c==='Enter'||c==='Space')){settingSet(r,(r.get()+1)%r.opts.length);pauseLeafDraw();}}
  else if(L.view==='keys'){if(c==='Escape'||c==='KeyE'||c==='Enter'||c==='Backspace'){L.view='leaf';pauseLeafDraw();}}
  else if(c==='Escape'){if(L.quit){L.quit=false;pauseLeafDraw();}else closePauseLeaf(true);}
  else if(c==='ArrowUp'||c==='KeyW'){L.on=(L.on+PAUSE_ROWS.length-1)%PAUSE_ROWS.length;L.quit=false;pauseLeafDraw();}
  else if(c==='ArrowDown'||c==='KeyS'){L.on=(L.on+1)%PAUSE_ROWS.length;L.quit=false;pauseLeafDraw();}
  else if(c==='KeyE'||c==='Enter'||c==='Space'){if(!e.repeat)pauseTake();}
  if(hit){e.preventDefault();e.stopPropagation();}},true);
const _ccBeginBtn=document.getElementById('cc-begin');
if(_ccBeginBtn) _ccBeginBtn.onclick=ccBegin;
const _ccNameEl=document.getElementById('cc-name');
if(_ccNameEl) _ccNameEl.addEventListener('keydown',e=>{
  if(e.code==='Enter'){e.preventDefault();ccBegin();}
});

// ── Start New Adventure ────────────────────────────────────────────────
document.getElementById('sb').onclick=function(e){
  e.stopPropagation();
  // v61at: route through character creator first instead of spawning
  // directly. ccBegin() handles the world spawn that used to live here.
  openCharacterCreator();
};

// ── Continue Adventure (load most-recent active slot) ─────────────────
document.getElementById('cb').onclick=function(e){
  e.stopPropagation();
  const _key=ssActiveKey();
  const _go=(d)=>{
  if(!d){
    if(window.OG_LOOK==='new'){_enterGame();WORLD.enter(null,null,null,'🌍 The open country');showMsg('Could not load save — starting fresh.','#e8c88a');return;} /* S3142 — the new look starts fresh in the world, never in the 1.0 Ashenmoor */
    px=15;pz=20;yaw=0;pitch=0;lid='overworld';activeZoneId='overworld';scene=owSceneNow();ZE=[];ZB=[];velY=0;jumpY=0;onGround=true;
    showZoneName('🌿 Village of Ashenmoor');
    _enterGame();
    showMsg('Could not load save — starting fresh.','#e8c88a');
    return;
  }
  setActiveSlot(_key);
  _applyLoadData(d);
  _applyZoneFromSave(d);
  _enterGame();
  updateHUD(); renderInv();
  buildViewmodel();
  buildShieldViewmodel();
  {const _m=ssEntry(_key);addLog('💾',`${_m&&_m.kind==='auto'?'Autosave':'Slot '+((_m?_m.slot:0)+1)} loaded — Lv${d.level}, ${d.gold}\uD83E\uDE99`);} // v80 S137 — was slotN, gone since the S136 keys
  // v61eb: Use post-migration activeZoneId (not d.zone) so saves referencing
  // the deleted 'hollowed_wastes' zone show the correct migrated label.
  showMsg(`Welcome back! (${ZONE_LABEL[activeZoneId]||activeZoneId} \u00B7 ${new Date(d.ts).toLocaleDateString()})`,'#c8e88a');
  };
  if(_key&&ssEntry(_key))ssLoad(_key).then(_go);else _go(null);
};

// ── Load Game (slot picker from title) ────────────────────────────────
document.getElementById('lgb').onclick=function(e){
  e.stopPropagation();
  // Silently enter game world so scene is ready, then show load menu
  /* S3142 — the new look waits on its black boot scene behind the menu (a load puts you in the world; closing it reloads to the title) */
  if(window.OG_LOOK!=='new'){px=15;pz=20;yaw=0;pitch=0;lid='overworld';activeZoneId='overworld';scene=owSceneNow();ZE=[];ZB=[];velY=0;jumpY=0;onGround=true;
  showZoneName('🌿 Village of Ashenmoor');}
  _enterGame();
  openSLMenu('load', true);
};

// In-game 💾 button — open save menu
document.getElementById('save-btn').onclick=function(e){
  e.stopPropagation();
  openSLMenu('save', false);
};
