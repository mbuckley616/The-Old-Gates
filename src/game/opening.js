// The opening, "The Wrong Side of Glass" (docs/story/the-opening.md; Michael's C of 16 Dec 2026: "Everything above /
// around the glass 'not below' should be a black void"). You stand on a round floor of clear glass hung over the vale
// before dawn. Above it and all round it is black; the only thing to see is down. Four things lie on the glass and you
// take one. A voice asks what was laid on you, your name and what you want, and writes each down. Then you walk to
// the edge and step off, and wake by the crypt as a new game does.
//
// A first version (Session 3272), reached by the jump `opening` alone: New Game still opens the sheet. The one who
// stands on the glass is nobody yet: a character with empty hands, never saved. What was chosen is handed to
// `startNew` as the sheet hands it, with `want` beside it (state.js).
//
// The void is two black surfaces, not a sky gone dark: a ring of black level with the glass, from its rim outward, and a
// black bowl over it. What is seen through the glass is the vale itself, drawn as it always is.
import { G, say } from './ctx.js';
import { S, LAID, majorsFor, give, take, equip } from './state.js';
import { Zones } from '../world/collide.js';
import { Input } from '../core/input.js';
import { heldItem } from '../actors/rig.js';
import { fadeTo, startNew, startScene } from './play.js';
import * as Land from '../world/land.js';
import { lerp, clamp } from '../core/util.js';

/* Where the glass hangs: south of Ashenmoor and UP metres over its green, so that the village lies ahead of your feet
   as you look down and north. R is its radius. HOUR is before dawn, with the windows still lit. All first guesses,
   chosen from pictures of the vale from above (Session 3272) */
export const GLASS = { x: -40, z: 250, up: 110, r: 11, hour: 5.8 };
const R = GLASS.r, VOID = 90, LAMP = [6, 3, 2.1];

/* his lines: drafts from the writers' room (docs/story/sessions/002-minutes.md), Michael's to change */
const SAYS = {
  laid: 'Another one. Good morning. What did they lay on you?',
  name: 'What name shall I put?',
  want: 'And what do you want? The last one wanted his boots.',
  go: 'There is a village below. They are kind. I have all their names.',
};
/* what you may answer to the third: a first guess, and the id is what is kept (S.c.want) */
export const WANTS = [['home', 'To go home.'], ['debt', 'To pay a debt.'], ['who', 'To know who put me here.'], ['breakfast', 'Breakfast.']];
/* the four things, as they lie from west to east: [what is laid, the mesh, the word for it, how it is turned to lie flat] */
const THINGS = [['sword', 'rusty', 'the sword', 0], ['bow', 'wornbow', 'the bow', 1], ['staff', 'staff', 'the staff', 0], ['wand', 'wand', 'the wand', 0]];

let built = null, ui = null;
const st = { on: false, stage: '', t: 0, laid: null, name: '', want: '', lit: 0, full: '', typed: 0, skip: 0, navWas: 0, near: null, floor: null, fire: null, y: 0, hint: '' };

// ---- what is drawn
function marks() {
  /* the ring of old marks at the rim: two lines and the glyphs between them, as the blade's script is cut (actors/rig.js),
     laid round a circle. Cosmetic, so its own small stream */
  const pos = []; let seed = 23; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const P = (rad, a) => [Math.sin(a) * rad, 0, -Math.cos(a) * rad];
  const q = (r0, r1, a0, a1) => { const A = P(r0, a0), B = P(r1, a0), C = P(r1, a1), D = P(r0, a1); pos.push(...A, ...B, ...C, ...A, ...C, ...D); };
  const lo = R - 0.92, hi = R - 0.3, w = 0.022;
  for (let i = 0; i < 96; i++) { const a = i / 96 * Math.PI * 2, b = (i + 1) / 96 * Math.PI * 2; q(lo - 0.1, lo - 0.1 + w, a, b); q(hi + 0.1 - w, hi + 0.1, a, b); }
  for (let a = 0; a < Math.PI * 2 - 0.02;) {
    if (r() < 0.14) { a += 0.03; continue; }
    const cw = 0.022 + r() * 0.016, m = r(), s = w / R;
    q(lo, hi, a, a + s);
    if (m < 0.45) q(lerp(lo, hi, 0.42), lerp(lo, hi, 0.58), a, a + cw);
    else if (m < 0.72) { const top = r() < 0.5; q(top ? hi - 0.09 : lo, top ? hi : lo + 0.09, a, a + cw); }
    if (r() < 0.55) q(lo, lerp(lo, hi, 0.3 + r() * 0.7), a + cw - s, a + cw);
    if (r() < 0.3) q(lerp(lo, hi, 0.6), hi, a + cw * 0.5, a + cw * 0.5 + s);
    a += cw + 0.011;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
function build() {
  if (built) return built;
  const g = new THREE.Group(), black = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide, fog: false });
  // the void: level with the glass from its rim outward, and over it
  const ring = new THREE.Mesh(new THREE.RingGeometry(R, VOID, 96, 1), black); ring.rotation.x = -Math.PI / 2;
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(VOID, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), black);
  // the glass: all but nothing, so that it is the marks and what lies on it that say there is a floor
  const glass = new THREE.Mesh(new THREE.CircleGeometry(R, 96), new THREE.MeshBasicMaterial({ color: 0x9fb6d0, transparent: true, opacity: 0.035, depthWrite: false, fog: false }));
  glass.rotation.x = -Math.PI / 2; glass.renderOrder = 5;
  const script = new THREE.Mesh(marks(), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(1.5, 0.72, 0.2), side: THREE.DoubleSide, fog: false }));
  script.position.y = 0.012;
  for (const m of [ring, bowl, glass, script]) { m.frustumCulled = false; g.add(m); }
  /* what says there is a floor under you: the dark your own body leaves on it (the light is overhead), which follows your feet */
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  { const c = cv.getContext('2d'), gr = c.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.62)'); gr.addColorStop(0.55, 'rgba(0,0,0,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); }
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, fog: false }));
  shade.rotation.x = -Math.PI / 2; shade.position.y = 0.02; shade.renderOrder = 6; g.add(shade);
  // the four things, laid in a row north of where you stand
  const things = THINGS.map(([laid, mesh, word, flat], i) => {
    const m = heldItem(mesh), x = (i - 1.5) * 1.7, z = -3.6;
    m.position.set(x, 0.035, z + (laid === 'staff' ? 0.9 : laid === 'sword' ? 0.4 : laid === 'wand' ? 0.2 : 0)); if (flat) m.rotation.z = Math.PI / 2;
    /* and a small ring of the marks' own gold round each, so that four thin things on glass are found at a glance */
    const at = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.645, 48), script.material); at.rotation.x = -Math.PI / 2; at.position.set(x, 0.012, z);
    g.add(m, at); return { laid, word, m, at, x, z };
  });
  g.visible = false; G.scene.add(g);
  return (built = { g, things, script, shade });
}

// ---- what is said and asked
function page() {
  if (ui) return ui;
  const el = (tag, cls, into, text) => { const e = document.createElement(tag); e.className = cls; if (text) e.textContent = text; into.appendChild(e); return e; };
  const root = el('div', 'opening', document.getElementById('ui') || document.body);
  /* the words, what is asked and the key for it stand in one column, so that none lies over another */
  const col = el('div', 'op-col', root), says = el('p', 'op-say', col), ask = el('div', 'op-ask', col), hint = el('div', 'op-hint', col), skip = el('div', 'op-skip', root);
  const field = el('input', 'op-field', ask); field.type = 'text'; field.maxLength = 18; field.placeholder = 'Wanderer'; field.spellcheck = false; field.autocomplete = 'off';
  const list = el('div', 'op-wants', ask);
  const opts = WANTS.map(([, label], i) => { const b = el('button', 'op-want', list); b.innerHTML = '<b>' + (i + 1) + '</b>'; b.appendChild(document.createTextNode(label)); b.addEventListener('click', () => { if (st.stage === 'want') wanted(i); }); b.addEventListener('mouseenter', () => { st.lit = i; }); return b; });
  el('i', '', skip); el('span', '', skip);
  field.addEventListener('keydown', (e) => { if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); if (st.stage === 'name') named(field.value); } else if (e.code === 'Tab') e.preventDefault(); });
  addEventListener('keydown', (e) => {
    if (!st.on || st.stage !== 'want' || G.paused || st.typed < st.full.length) return;
    const n = /^(Digit|Numpad)([1-4])$/.exec(e.code);
    if (n) wanted(Number(n[2]) - 1);
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') st.lit = (st.lit + WANTS.length - 1) % WANTS.length;
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') st.lit = (st.lit + 1) % WANTS.length;
    else if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') wanted(st.lit);
  });
  return (ui = { root, says, ask, hint, skip, field, list, opts });
}
const speak = (line) => { st.full = line || ''; st.typed = 0; page().says.textContent = ''; page().says.classList.toggle('on', !!line); };
const writes = () => say('pen');
const go = (stage) => { st.stage = stage; st.t = 0; };

function picked(th) {
  st.laid = th.laid; for (const o of built.things) o.m.visible = o.at.visible = false;
  /* it is in your hands at once: given and worn by the game's own changes, on a character that is never kept */
  const id = LAID[th.laid].weapon; give(id, 1, true); equip(id);
  speak(''); go('picked');
}
function named(v) {
  st.name = (v || '').trim().slice(0, 18) || 'Wanderer';
  const u = page(); u.field.blur(); u.ask.classList.remove('name'); speak(''); writes(); go('named');
}
function wanted(i) {
  st.want = WANTS[i][0]; st.lit = i;
  page().ask.classList.remove('want'); speak(''); writes(); go('wanted');
}
/* off the glass, or past it: the one who was asked becomes a new game's character, as the sheet's would */
function finish() {
  /* stepping off is waking on the slab; skipping skips the crypt too, and wakes on the hill with what its chest holds */
  const make = { name: st.name || 'Wanderer', laid: st.laid || 'sword', majors: majorsFor(st.laid || 'sword'), want: st.want, wake: st.skipped ? 'past' : 'crypt' };
  Opening.stop(); startNew(make);
}

export const Opening = {
  get stage() { return st.on ? st.stage : ''; },
  get made() { return { name: st.name, laid: st.laid, want: st.want }; },
  /* the title's New Game (main.js, on 'glass'): a new character stood up over the valley, and the glass hung under them */
  start() { startScene([GLASS.x, GLASS.z + 1.5, 0], GLASS.hour, () => this.begin()); },
  /* called with a new character already stood up in the vale (a jump's `open`, game/jumps.js) */
  begin() {
    const p = G.player, b = build(), u = page(), y = Math.round(Math.max(Land.heightAt(-40, 150), 0)) + GLASS.up;
    Object.assign(st, { on: true, stage: 'dark', t: 0, laid: null, name: '', want: '', lit: 0, skip: 0, skipped: false, near: null, y, hint: '' });
    G.opening = Opening;
    /* empty hands: what a fresh character was given is taken back until one of the four is chosen */
    for (const [id, n] of LAID[S.c.laid].inv) take(id, n);
    b.g.position.set(GLASS.x, y, GLASS.z); b.g.visible = true; for (const o of b.things) o.m.visible = o.at.visible = true;
    /* a floor only inside the rim, and only for one who stands on it (a `high` floor: the land's own checks pass under it) */
    st.floor = Zones.vale.floor(GLASS.x, GLASS.z, R, R, 0, (lx, lz) => (lx * lx + lz * lz <= R * R ? y : -1e9), true);
    /* the marks give the light, as the ring in the hall does: one of the game's own lamps, asked for as a fire */
    /* (LAMP: how high, how far south of the middle, how bright. `r` is not a size here: a ring has no flame. It hangs
       overhead, where nothing is drawn, and a little behind where you first stand, so that a back is lit as well as a face) */
    st.fire = { x: GLASS.x, y: y + LAMP[0], z: GLASS.z + LAMP[1], r: LAMP[2], amber: true, zone: 'vale', ring: true }; G.fx.fires.push(st.fire);
    G.sky.dome.visible = false; G.sky.hour = GLASS.hour;
    p.pos.set(GLASS.x, y, GLASS.z + 1.5); p.vel.set(0, 0, 0); p.yaw = 0; p.grounded = true; p.mode = 'move'; p.act = null; p.anim.started = false;
    G.cam.yaw = 0; G.cam.pitch = 0.42; G.cam.init = false; G.cam.cut = null;
    G.control = false; fadeTo(1, 0.01); G.prompt = null;
    u.root.classList.add('on'); u.ask.classList.remove('name', 'want'); u.field.value = ''; speak(''); this.hint('');
  },
  /* the glass comes down. Safe to call twice, and with a new telling already begun */
  stop() {
    if (!st.on) return; st.on = false; G.opening = null;
    if (built) built.g.visible = false;
    const F = Zones.vale.floors, i = F.indexOf(st.floor); if (i >= 0) F.splice(i, 1); st.floor = null;
    const f = G.fx.fires.indexOf(st.fire); if (f >= 0) G.fx.fires.splice(f, 1); st.fire = null;
    G.sky.dome.visible = true;
    if (ui) { ui.root.classList.remove('on'); ui.ask.classList.remove('name', 'want'); if (document.activeElement === ui.field) ui.field.blur(); }
  },
  hint(text) { if (text === st.hint && ui) return; st.hint = text; const h = page().hint; h.classList.toggle('on', !!text); if (text) h.innerHTML = text; },

  update(dt, real) {
    if (!st.on) return;
    const p = G.player, u = page(), b = built, cx = GLASS.x, cz = GLASS.z, y = st.y, key = (k) => '<b>' + k + '</b>';
    st.t += dt; G.sky.hour = GLASS.hour;                      // the hour stands still over the glass
    /* the words arrive as speech does */
    if (st.typed < st.full.length && !G.paused) { st.typed = Math.min(st.full.length, st.typed + real * 34); u.says.textContent = st.full.slice(0, Math.floor(st.typed)); }
    const said = st.typed >= st.full.length;
    const dx = p.pos.x - cx, dz = p.pos.z - cz, d = Math.hypot(dx, dz), falling = st.stage === 'fall';
    /* until he has finished with you there is no stepping off: the rim holds */
    if (st.stage !== 'go' && !falling && d > R - 0.5) { p.pos.x = cx + dx / d * (R - 0.5); p.pos.z = cz + dz / d * (R - 0.5); }
    /* and the eye stays over the glass: from under it the vale would stand round you where there is nothing */
    if (!falling && G.camera.position.y < y + 0.3) G.camera.position.y = y + 0.3;
    b.shade.position.x = dx; b.shade.position.z = dz; b.shade.visible = p.grounded && !falling;
    /* the marks breathe, as the Door's do */
    b.script.material.color.setRGB(1.5, 0.72, 0.2).multiplyScalar(0.8 + 0.2 * Math.sin(G.t * 1.1));

    if (st.stage === 'dark') {
      if (st.t >= 0.5 && st.t - dt < 0.5) writes();
      if (st.t >= 2.6) { fadeTo(0, 3.2); G.control = true; Input.capture(); go('glass'); }
    } else if (st.stage === 'glass') {
      if (st.t >= 2.4 && !st.full) speak(SAYS.laid);
      let near = null, nd = 1.5;
      if (p.grounded && p.mode === 'move' && !G.paused) for (const o of b.things) { const q = Math.hypot(dx - o.x, dz - o.z); if (q < nd) { nd = q; near = o; } }
      this.hint(near ? key(Input.pad ? 'X' : 'E') + 'Take ' + near.word : '');
      if (near && Input.pressed('interact')) { this.hint(''); picked(near); }
    } else if (st.stage === 'picked') {
      if (st.t >= 0.5 && st.t - dt < 0.5) writes();
      if (st.t >= 2.1) { speak(SAYS.name); G.control = false; u.ask.classList.add('name'); u.field.value = ''; go('name'); }
    } else if (st.stage === 'name') {
      if (!G.paused && document.activeElement !== u.field) u.field.focus();
      this.hint(Input.pad ? key('A') + 'Leave it blank' : key('Enter') + 'Write it');
      if (Input.navTake) named(u.field.value);
    } else if (st.stage === 'named') {
      this.hint('');
      if (st.t >= 1.9) { speak(SAYS.want); st.lit = 0; u.ask.classList.add('want'); go('want'); }
    } else if (st.stage === 'want') {
      u.list.classList.toggle('show', said);
      const lean = Math.abs(Input.navY) > 0.5 ? Math.sign(Input.navY) : 0;
      if (lean !== st.navWas) { st.navWas = lean; if (lean && said) st.lit = (st.lit + (lean > 0 ? 1 : WANTS.length - 1)) % WANTS.length; }
      u.opts.forEach((o, i) => o.classList.toggle('lit', i === st.lit));
      if (said && Input.navTake) wanted(st.lit);
    } else if (st.stage === 'wanted') {
      if (st.t >= 1.9) { speak(SAYS.go); G.control = true; go('go'); }
    } else if (st.stage === 'go') {
      this.hint(said && st.t > 5 ? 'Step off the edge' : '');
      if (!p.grounded && d > R && p.pos.y < y - 1.2) { this.hint(''); speak(''); G.control = false; go('fall'); fadeTo(1, 1.3, finish); }
    }
    /* and it can be skipped: hold the key, and you wake with whatever you had answered by then */
    if (!falling && st.stage !== 'name') {
      st.skip = Input.down('lock') && !G.paused ? st.skip + real : 0;
      if (st.skip >= 0.9) { st.skip = 0; st.skipped = true; this.hint(''); speak(''); u.ask.classList.remove('name', 'want'); G.control = false; go('fall'); fadeTo(1, 0.7, finish); }
    } else st.skip = 0;
    const sk = (Input.pad ? 'R3' : 'Tab'); if (u.skipKey !== sk) { u.skipKey = sk; u.skip.lastChild.innerHTML = 'Hold ' + key(sk) + ' to skip'; }
    u.skip.classList.toggle('on', st.stage !== 'dark' && !falling && st.stage !== 'name'); u.skip.firstChild.style.transform = 'scaleX(' + clamp(st.skip / 0.9, 0, 1) + ')';
    u.root.classList.toggle('held', !!G.paused);
  },
};
/* nothing reads this yet but a check and the console */
G.Opening = Opening;
