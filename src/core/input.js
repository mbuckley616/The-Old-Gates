// Keys, mouse and pad, read as actions. A press is remembered briefly so a move can be queued a moment early.
const BIND = {
  forward: ['KeyW', 'ArrowUp'], back: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  sprint: ['ShiftLeft', 'ShiftRight', 'Pad10'], jump: ['Space', 'Pad0'], dodge: ['KeyQ', 'AltLeft', 'Pad1'], interact: ['KeyE', 'Pad2'],
  flask: ['KeyR', 'Pad3'], spell: ['KeyF', 'Pad6'], lock: ['Tab', 'Mouse1', 'Pad11'], attack: ['Mouse0', 'Pad5'], heavy: ['Pad7'], block: ['Mouse2', 'Pad4'],
  inventory: ['KeyI'], journal: ['KeyJ'], map: ['KeyM'], character: ['KeyK'], pause: ['Escape', 'Pad9'], walk: ['KeyC'], rest: ['KeyT'], sheath: ['KeyX', 'Pad13'],
};
const held = new Set(), pressedAt = {}, justDown = new Set(), justUp = new Set();
const byCode = {};
for (const a in BIND) for (const c of BIND[a]) (byCode[c] = byCode[c] || []).push(a);
let canvas = null, now = 0;

export const Input = {
  lookX: 0, lookY: 0, wheel: 0, locked: false, enabled: true, padLook: [0, 0], padMove: [0, 0], sens: 1, usedPad: false,
  init(cv) {
    canvas = cv;
    const set = (code, down, e) => {
      const acts = byCode[code]; if (!acts) return false;
      for (const a of acts) {
        if (down) { if (!held.has(a)) { justDown.add(a); pressedAt[a] = now; } held.add(a); } else if (held.has(a)) { held.delete(a); justUp.add(a); }
      }
      return true;
    };
    this._set = set;
    addEventListener('keydown', (e) => {
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.repeat) { if (byCode[e.code]) e.preventDefault(); return; }
      if (set(e.code, true) && (e.code === 'Tab' || e.code === 'Space' || e.code === 'AltLeft' || e.code.startsWith('Arrow'))) e.preventDefault();
    });
    addEventListener('keyup', (e) => set(e.code, false));
    addEventListener('blur', () => { for (const a of [...held]) { held.delete(a); justUp.add(a); } });
    cv.addEventListener('mousedown', (e) => { if (this.locked) { set('Mouse' + e.button, true); e.preventDefault(); } });
    addEventListener('mouseup', (e) => set('Mouse' + e.button, false));
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mousemove', (e) => { if (this.locked) { this.lookX += e.movementX; this.lookY += e.movementY; } });
    addEventListener('wheel', (e) => { if (this.locked) this.wheel += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === cv; if (!this.locked) for (const a of ['attack', 'block', 'lock']) if (held.has(a)) { held.delete(a); justUp.add(a); } this.onLock?.(this.locked); });
  },
  capture() { if (canvas && !this.locked) { const p = canvas.requestPointerLock?.(); if (p && p.catch) p.catch(() => {}); } },
  release() { if (document.pointerLockElement) document.exitPointerLock(); },
  down: (a) => held.has(a),
  pressed: (a) => justDown.has(a),
  released: (a) => justUp.has(a),
  // true once if the action was pressed within the last `win` seconds
  buffered(a, win = 0.16) { if (pressedAt[a] !== undefined && now - pressedAt[a] <= win) { pressedAt[a] = undefined; return true; } return false; },
  clear(a) { pressedAt[a] = undefined; },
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
      this.padMove[0] = dz(pad.axes[0]); this.padMove[1] = dz(pad.axes[1]); this.padLook[0] = dz(pad.axes[2]); this.padLook[1] = dz(pad.axes[3]);
      for (let i = 0; i < pad.buttons.length; i++) { const d = pad.buttons[i].pressed || pad.buttons[i].value > 0.5; if (d) this.usedPad = true; if (byCode['Pad' + i]) this._set('Pad' + i, d); }
    } else { this.padMove[0] = this.padMove[1] = this.padLook[0] = this.padLook[1] = 0; }
  },
  end() { justDown.clear(); justUp.clear(); this.lookX = 0; this.lookY = 0; this.wheel = 0; },
};
