// Keys, mouse and pad, read as actions. A press is remembered briefly so a move can be queued a moment early.
const BIND = {
  forward: ['KeyW', 'ArrowUp'], back: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  sprint: ['ShiftLeft', 'ShiftRight', 'Pad10'], jump: ['Space', 'Pad0'], dodge: ['KeyQ', 'AltLeft', 'Pad1'], interact: ['KeyE', 'Pad2'],
  flask: ['KeyR', 'Pad3'], trade: ['KeyG', 'Pad3'] /* a pad's Y buys and sells before one who trades, and is the flask everywhere else (game/trade.js; Session 4090) */, spell: ['KeyF', 'Pad6'], lock: ['Tab', 'Mouse1', 'Pad11'], next: ['Backquote'] /* the lock, to the next (actors/lockon.js; Session 3857): a pad has no button free, and flicks its stick */, attack: ['Mouse0', 'Pad5'], heavy: ['Pad7'], block: ['Mouse2', 'Pad4'],
  inventory: ['KeyI', 'Pad8'], journal: ['KeyJ'], map: ['KeyM'], character: ['KeyK'], pause: ['Escape', 'Pad9'], walk: ['KeyC'], rest: ['KeyT'], sheath: ['KeyX', 'Pad13'], sneak: ['ControlLeft', 'ControlRight', 'Pad12'],
  /* the schools' test links alone read these (game/schools.js) */
  school1: ['Digit1'], school2: ['Digit2'], school3: ['Digit3'], school4: ['Digit4'], school5: ['Digit5'], school6: ['Digit6'], schoolNext: ['Pad14'], power: ['KeyV', 'Pad15'],
  tryWeapon: ['KeyZ'], tryMagicka: ['KeyB'], tryFoes: ['KeyN'], tryHour: ['KeyG'], tryMoves: ['KeyL'], tryPage: ['KeyP'],
};
const held = new Set(), pressedAt = {}, justDown = new Set(), justUp = new Set();
/* Which keys and buttons are down, each by its own name. An action is held for as long as any one of its own is down,
   and a key or a button lets go only of what it pressed. (A pad that is awake reads every button on every frame, and a
   button read as up used to let go of the action whoever was holding it: with a pad awake and untouched, a held mouse
   button was a tap, so no gathered cast, no drawn bow and no guard, and Shift and Space held nothing. Found on his
   staff's second note, 9 Dec.) LET: a trigger that is down stays down until it is nearly all the way out, so one
   resting at the edge of where the browser calls it pressed is one press and not a run of them. A first guess */
const codes = new Set(), LET = 0.09;
/* The pad in a panel (ui/panels.js) and in talk (ui/hud.js): `navX` and `navY` are where its cross or its left stick
   leans (a stick past LEAN), and `navTake`, `navBack` and `navUse` are true on the frame A, B or X went down. What is
   made of them, and how a held lean repeats, is the panel's. LEAN is a first guess */
const LEAN = 0.55;
/* `pad` is true from the press of any button of a pad until a key or a mouse button is pressed: which of the two was
   used last. What a page says of the controls follows it (ui/panels.js, the pause's list; ui/hud.js, the two lines that
   name a key): his A of 15 Dec 2026, "one list that follows what you last used". `usedPad` is the older word, true
   once a pad has ever been pressed, and is left as it was */
const byCode = {};
for (const a in BIND) for (const c of BIND[a]) (byCode[c] = byCode[c] || []).push(a);
let canvas = null, now = 0;

export const Input = {
  lookX: 0, lookY: 0, wheel: 0, locked: false, enabled: true, padLook: [0, 0], padMove: [0, 0], padRaw: [0, 0], sens: 1, usedPad: false, pad: false, _btn: [],
  navX: 0, navY: 0, navTake: false, navBack: false, navUse: false, _nav: [false, false, false],
  init(cv) {
    canvas = cv;
    const set = (code, down, e) => {
      const acts = byCode[code]; if (!acts) return false;
      /* one that has not changed does nothing: it neither presses again nor lets go of what another is holding */
      if (down === codes.has(code)) return true;
      if (down) codes.add(code); else codes.delete(code);
      for (const a of acts) {
        if (down) { if (!held.has(a)) { justDown.add(a); pressedAt[a] = now; } held.add(a); }
        else if (held.has(a) && !BIND[a].some((c) => codes.has(c))) { held.delete(a); justUp.add(a); }
      }
      return true;
    };
    this._set = set;
    addEventListener('keydown', (e) => {
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      this.pad = false;
      if (e.repeat) { if (byCode[e.code]) e.preventDefault(); return; }
      /* Ctrl is the game's own key (sneak), and in play the browser's Ctrl+S, Ctrl+R, Ctrl+F and Ctrl+D are kept from a
         hand that has it down as it steps, drinks or speaks a word. Ctrl+W no page can keep: sneak is a press, not a hold */
      if (e.ctrlKey && this.locked && byCode[e.code]) e.preventDefault();
      if (set(e.code, true) && (e.code === 'Tab' || e.code === 'Space' || e.code === 'AltLeft' || e.code.startsWith('Arrow'))) e.preventDefault();
    });
    addEventListener('keyup', (e) => set(e.code, false));
    addEventListener('blur', () => { codes.clear(); for (const a of [...held]) { held.delete(a); justUp.add(a); } });
    cv.addEventListener('mousedown', (e) => { if (this.locked) { set('Mouse' + e.button, true); e.preventDefault(); } });
    addEventListener('mousedown', () => { this.pad = false; });
    addEventListener('mouseup', (e) => set('Mouse' + e.button, false));
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mousemove', (e) => { if (this.locked) { this.lookX += e.movementX; this.lookY += e.movementY; } });
    addEventListener('wheel', (e) => { if (this.locked) this.wheel += Math.sign(e.deltaY); }, { passive: true });
    /* (asked for, and let go before the browser had given it: it is given all the same, a moment later, and is handed straight back; Session 4054) */
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement === cv && !this._want) document.exitPointerLock(); this.locked = document.pointerLockElement === cv; if (!this.locked) for (const c of ['Mouse0', 'Mouse1', 'Mouse2']) set(c, false); this.onLock?.(this.locked); });
  },
  /* A browser that a script drives (`navigator.webdriver`: the suites, tools/curve.mjs, tools/look.mjs) has no hand on a
     mouse and is never given the pointer. Headless Chromium does grant the lock, when the asking falls within five
     seconds of the script's own call (that call counts as a gesture), and from then on its browser process sends the
     page mouse moves without end: a page kept busy stepping the game queues every one, a million in seven seconds, and
     both processes grow by gigabytes until one is killed (Session 3323) */
  capture() { this._want = true; if (canvas && !this.locked && !navigator.webdriver) { const p = canvas.requestPointerLock?.(); if (p && p.catch) p.catch(() => {}); } },
  release() { this._want = false; if (document.pointerLockElement) document.exitPointerLock(); },
  down: (a) => held.has(a),
  pressed: (a) => justDown.has(a),
  released: (a) => justUp.has(a),
  // true once if the action was pressed within the last `win` seconds
  buffered(a, win = 0.16) { if (pressedAt[a] !== undefined && now - pressedAt[a] <= win) { pressedAt[a] = undefined; return true; } return false; },
  clear(a) { pressedAt[a] = undefined; },
  /* a panel took what the pad pressed: none of it is also a jump, a roll or a weapon put away when the world wakes */
  eatPad() { for (const c of codes) if (c.startsWith('Pad')) for (const a of byCode[c]) { justDown.delete(a); pressedAt[a] = undefined; } },
  heldFor: (a) => (held.has(a) && pressedAt[a] !== undefined ? now - pressedAt[a] : 0),
  move(out) {
    let x = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0), y = (held.has('forward') ? 1 : 0) - (held.has('back') ? 1 : 0);
    if (Math.abs(this.padMove[0]) + Math.abs(this.padMove[1]) > 0.01) { x = this.padMove[0]; y = -this.padMove[1]; }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    out[0] = x; out[1] = y; return l > 0.01;
  },
  sim(a, down) { if (down) { if (!held.has(a)) { justDown.add(a); pressedAt[a] = now; } held.add(a); } else if (held.has(a)) { held.delete(a); justUp.add(a); } },
  begin(t) {
    now = t;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let pad = null; for (const p of pads) if (p && p.connected && p.mapping === 'standard') { pad = p; break; }
    if (pad) {
      const dz = (v) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84);
      this.padRaw[0] = pad.axes[0] || 0; this.padRaw[1] = pad.axes[1] || 0;
      this.padMove[0] = dz(pad.axes[0]); this.padMove[1] = dz(pad.axes[1]); this.padLook[0] = dz(pad.axes[2]); this.padLook[1] = dz(pad.axes[3]);
      for (let i = 0; i < pad.buttons.length; i++) { const b = pad.buttons[i], c = 'Pad' + i, d = b.pressed || b.value > (codes.has(c) ? LET : 0.5); if (d) this.usedPad = true; if (d && !this._btn[i]) this.pad = true; this._btn[i] = d; if (byCode[c]) this._set(c, d); }
      const on = (i) => { const b = pad.buttons[i]; return !!b && (b.pressed || b.value > 0.5); }, was = this._nav, is = [on(0), on(1), on(2)];
      this.navX = (on(15) || pad.axes[0] > LEAN ? 1 : 0) - (on(14) || pad.axes[0] < -LEAN ? 1 : 0); this.navY = (on(13) || pad.axes[1] > LEAN ? 1 : 0) - (on(12) || pad.axes[1] < -LEAN ? 1 : 0);
      this.navTake = is[0] && !was[0]; this.navBack = is[1] && !was[1]; this.navUse = is[2] && !was[2]; this._nav = is;
    } else {
      this.padMove[0] = this.padMove[1] = this.padLook[0] = this.padLook[1] = this.padRaw[0] = this.padRaw[1] = 0;
      this.navX = this.navY = 0; this.navTake = this.navBack = this.navUse = false; this._nav = [false, false, false];
      /* a pad that has gone lets go of what it was holding */
      for (const c of codes) if (c.startsWith('Pad')) this._set(c, false);
    }
  },
  end() { justDown.clear(); justUp.clear(); this.lookX = 0; this.lookY = 0; this.wheel = 0; },
};
