// The opening, "The Wrong Side of Glass" (docs/story/the-opening.md; Michael's C of 16 Dec 2026: "Everything above /
// around the glass 'not below' should be a black void"). You stand on a round floor of clear glass hung over the vale
// before dawn. Above it and all round it is black; the only thing to see is down. A voice asks your name, then which
// of four things was laid on you (they come out of the glass as he asks, each over a stand of marble, and you take
// one), then what you want, and answers that; he writes each down (his order and his words of 22 Dec 2026; Session
// 3368). Then you walk to the edge and step off, and wake in the crypt as a new game does.
//
// What the title's New Game begins on (his A of 16 Dec 2026; Session 3280), and the jump `opening`. The one who stands on
// the glass is nobody yet: a character with empty hands, never saved. What was chosen is handed to `startNew` as the
// sheet handed it, with `want` and `look` beside it (state.js).
//
// The look comes first (his A of 16 Dec 2026 on where a look is chosen; Session 3282): before the voice has noticed
// you, you are shown yourself from the front and choose a skin, a hair and its colour, a beard and a build (LOOKS in
// state.js), each change made on your own body at once. Done, the view comes round behind you and he speaks.
//
// The void is two black surfaces, not a sky gone dark: a ring of black level with the glass, from its rim outward, and a
// black bowl over it. What is seen through the glass is the vale itself, drawn as it always is.
import { G, say } from './ctx.js';
import { S, LAID, LOOKS, PEOPLES, usualOf, setLooks, majorsFor, give, take, equip, setLook } from './state.js';
import { CHALLENGE, setChallenge, stepOf } from './challenge.js';   /* the last row of the look's page (Session 3598), on a line of its own */
/* the rows of that page: the look's, and how hard the fights are. What a row stands at, by its key */
const CHOICES = [...LOOKS, ['challenge', 'Challenge', CHALLENGE.map((c) => [c.id, c.name])]], chosen = (k) => (k === 'challenge' ? CHALLENGE[stepOf(S.w)].id : S.c.look[k]);
import { Zones } from '../world/collide.js';
import { Input } from '../core/input.js';
import { heldItem } from '../actors/rig.js';
import { Mesher, SURF } from '../world/kit.js';
import { fadeTo, startNew, startScene } from './play.js';
import { Loading } from '../ui/loading.js';
import * as Land from '../world/land.js';
import { lerp, clamp, damp } from '../core/util.js';

/* Where the glass hangs: south of Ashenmoor and UP metres over its green, so that the village lies ahead of your feet
   as you look down and north. R is its radius. HOUR is before dawn, with the windows still lit. All first guesses,
   chosen from pictures of the vale from above (Session 3272) */
export const GLASS = { x: -40, z: 250, up: 110, r: 11, hour: 5.8 };
const R = GLASS.r, VOID = 90, LAMP = [6, 3, 2.1];
/* the view while a look is chosen, from before you: how long the camera's arm is, how high it looks from, and how far the
   picture is drawn in (degrees off the view's 58) for everything but the build. And the view behind you that the glass
   has had since Session 3272, with how long the camera takes to come round to it. First guesses */
/* (`lamp`: a second light for as long as the look is chosen, before you and nearer white, so that a skin and a hair are
   seen as what they are: how high, how far north of you, its colour. It goes out as the view comes round) */
const FACE = { arm: 2.5, pitch: 0.05, narrow: 26, lamp: [2.3, 3.1, [0.6, 0.53, 0.45]] }, BEHIND = { arm: 4.2, pitch: 0.42, secs: 2.2 };

/* his lines. Michael's own (22 Dec 2026, in chat: "I took a pass at the introduction, with one set of branching dialog
   included"), with the four changes of wording he took the same day; docs/decisions.md has both. The order is his too:
   the name first, then the four things, which are not there until he asks, then what you want, which he answers. Each
   row of a list is said by itself, one after another (`tell`) */
export const SAYS = {
  hello: ['Another one. Good morning.', 'Don’t trouble yourself with how you’ve wound up here. It’s not important.', 'You, however, very well could be.'],
  name: 'What was your name?',
  /* said after your name, which he says back first */
  named: ['A name is a strange thing. A sound you agree to answer to.', 'The only meaning it carries is the meaning you offer it.'],
  laid: 'Now — which of these was laid upon you?',
  chose: ['It can be difficult to make a choice.', 'Paralyzing, even.', 'But you cannot dwell on choices made.'],
  want: 'What is it that you want? The last one wanted his family.',
  go: 'There is a village below. They are kind. I have all their names.',
};
/* what you may answer to that, and what he says to each: the id is what is kept (S.c.want) */
export const WANTS = [
  ['home', 'To go home.', 'Of course. To return to where you belong, where you are loved. A comforting notion.'],
  ['debt', 'To pay a debt.', 'A debt? Driven by guilt are we? Or is it Duty? Honor?'],
  ['who', 'To know who put me here.', 'A seeker. Do you know what ‘here’ is? Would knowing who put you here satisfy you?'],
  ['breakfast', 'Breakfast.', 'That may be a first. Very pragmatic. Who wants to begin a journey on an empty stomach?'],
];
/* how long a thing said stands once it has arrived, before the next: a beat, and more for each letter; and the "brief
   pause" of his draft, in seconds with nothing said. RISE is how the four come when he asks for them: each stand grows
   out of the glass over `secs`, one `gap` after another from the west, the thing over it with it, gold coming off both.
   All first guesses */
const SAID = { base: 0.9, per: 0.035, pause: 1.4 }, RISE = { secs: 1.5, gap: 0.22, motes: 34 };
/* the four things, from west to east: [what is laid, the mesh, the word for it, how it is turned to stand: a quarter
   turn that puts its point down (-1) or up (1), or as it is made (0)] */
const THINGS = [['sword', 'rustsword', 'the sword', -1], ['bow', 'oldbow', 'the bow', 0], ['staff', 'staff', 'the staff', 1], ['wand', 'wand', 'the wand', 1]];
/* What each is raised on (Michael, 17 Dec 2026: "raise the weapons onto marble pedestals of some sort in the glass
   intro, and separate them a bit more"; Session 3285): a stand of pale marble, on an arc about where you first stand,
   so that each faces you. `arc` is the arc's radius and `step` the angle from one to the next (2.4 m apart; they lay
   1.7 m apart in a row); `h` a stand's height and `r` how near its middle a body may come; the thing hangs `gap` over
   its top, drawn `big` times its size so that a thin thing is seen against the black, and comes round once in `turn`
   seconds. `lamp` is a light of their own, nearer white than the marks' gold, so that marble is seen as marble: how
   high, how far north of the middle, how bright, its colour. All first guesses. */
const STAND = { arc: 5.4, step: 0.45, h: 0.92, r: 0.4, gap: 0.12, turn: 18, big: 1.3, stone: 0xe9ecf2, lamp: [3.1, -1.9, 0.9, [0.8, 0.86, 1.0]] };
/* Looked at before it is taken, and the rest going as they should (Michael, 17 Dec 2026, on the stands: "Give you the
   option to inspect each weapon, with a brief description of what each one does / what it means / how it defines you
   as a player (without literally telling you), before confirming it as your choice", and "The other weapons should
   fade / shimmer away after you've made your choice instead of just blinking out of existence"; Session 3292).
   LOOKAT is the near view of one: where you are stood before it (`back`, metres from its stand), how narrow the
   picture is and how long the view takes to come in and to go back, how far it is put to the left of the middle
   (`aside`, of the view's distance) so that its words have the right, and how fast it turns while looked at. FADE is
   how the three not chosen go: one after another (`gap` seconds apart), each over `secs`, rising `rise` metres as it
   thins, with `motes` sparks a second off it. All first guesses. */
const LOOKAT = { back: 1.15, fov: 36, secs: 0.75, out: 0.9, aside: 0.26, turn: 9 }, FADE = { gap: 0.28, secs: 1.7, rise: 0.55, motes: 46 };
/* What is read beside each: its name, what it does in the hand, and what taking it says of you. DRAFTS, the session's
   own (no line of these is Michael's yet); his to change. What each does is as docs/design/three-ways-to-fight.md has it */
const READ = {
  sword: ['The sword', 'Close work. You strike, you block, and a blow met at the right moment is turned aside.', 'Pitted iron, heavier than it looks. Whoever takes this means to stand where the danger is, and look at it.'],
  bow: ['The bow', 'Far work. You draw, you hold, you loose, and you count your arrows.', 'Dry ash and a string that has been mended. Whoever takes this would sooner choose the moment than meet it.'],
  staff: ['The staff', 'Old words, thrown. It takes both hands: gathered, a word bursts wide, and a ward is your only guard.', 'Grey ash as tall as you are. Whoever takes this trusts what they know over what they can lift.'],
  wand: ['The wand', 'The same words, quicker and further, from one hand. The other is free for a shield or a torch.', 'Grey ash the length of your forearm. Whoever takes this keeps a hand back for whatever comes next.'],
};

let built = null, ui = null;
const st = { on: false, stage: '', t: 0, row: 0, mine: {}, turn: 0, from: 0, drag: false, laid: null, name: '', want: '', lit: 0, full: '', typed: 0, lines: [], then: null, hold: 0, gap: 0, skip: 0, navWas: 0, near: null, seen: null, floor: null, fire: null, face: null, shine: null, y: 0, hint: '' };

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
  // the four things, each over a stand of its own, on an arc north of where you first stand (STAND)
  const H = STAND.h;
  const things = THINGS.map(([laid, mesh, word, up], i) => {
    /* (a mesh a stand, so that each can come out of the glass by itself: RISE) */
    const M = new Mesher(41 + i), a = (i - 1.5) * STAND.step, x = Math.sin(a) * STAND.arc, z = 1.5 - Math.cos(a) * STAND.arc;
    /* the stand: a foot of two steps, a shaft that narrows, a neck that opens and a table, turned to face you */
    M.ink(STAND.stone, SURF.slab, 0.035);
    M.box(x, 0.05, z, 0.36, 0.05, 0.36, -a, 0.8).box(x, 0.13, z, 0.29, 0.03, 0.29, -a, 0.9);
    M.drum(x, 0.16, z, 0.195, 0.165, H - 0.33, 14, false, 0.82).drum(x, H - 0.17, z, 0.165, 0.25, 0.08, 14, false, 0.9);
    M.box(x, H - 0.045, z, 0.31, 0.045, 0.31, -a, 0.92);
    /* the thing, stood on end over the table and brought to the middle of it, in a holder that turns */
    const m = heldItem(mesh), hold = new THREE.Group(); m.rotation.x = up * Math.PI / 2; m.scale.setScalar(STAND.big); m.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(m); m.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
    hold.add(m); hold.position.set(x, H + STAND.gap, z); hold.rotation.y = -a;
    /* and a small ring of the marks' own gold round each foot, so that four are found at a glance */
    const at = new THREE.Mesh(new THREE.RingGeometry(0.66, 0.685, 48), script.material); at.rotation.x = -Math.PI / 2; at.position.set(x, 0.012, z);
    const stand = M.mesh('stand' + i); stand.castShadow = false; stand.frustumCulled = false;
    g.add(hold, at, stand); return { laid, word, m: hold, at, stand, x, z, a, h: box.max.y - box.min.y, up: -1, fade: -1, wait: 0, mats: null };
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
  /* what is read beside a thing while it is looked at (READ): its name, what it does, what it says of you */
  const card = el('div', 'op-card', root), cardName = el('h3', '', card), cardDoes = el('p', 'op-does', card), cardMeans = el('p', 'op-means', card);
  /* the look (his A of 16 Dec 2026): a row for each thing that can be chosen, beside the body it is chosen on. A colour is
     shown as itself, and anything else by its word between two arrows. All of it can be clicked */
  const look = el('div', 'op-look', root), rows = CHOICES.map(([k, label, list], r) => {
    const row = el('div', 'op-row', look), pick = (i) => { if (st.stage === 'look' && !G.paused) { st.row = r; Opening.choose(k, list[i][0]); } }, step = (d) => { if (st.stage === 'look' && !G.paused) { st.row = r; Opening.step(d); } };
    el('span', 'op-key', row, label);
    const val = el('div', 'op-val', row), colours = !list[0][1], prev = el('button', 'op-arrow', val, '‹');
    const dots = colours ? list.map(([, , o], i) => { const b = el('button', 'op-dot', val); b.style.background = '#' + (o.skin || o.hair).toString(16).padStart(6, '0'); b.addEventListener('click', () => pick(i)); return b; }) : null;
    const word = colours ? null : el('span', 'op-word', val), next = el('button', 'op-arrow', val, '›');
    prev.addEventListener('click', () => step(-1)); next.addEventListener('click', () => step(1)); row.addEventListener('mouseenter', () => { if (st.stage === 'look') st.row = r; });
    return { row, dots, word, k, list };
  });
  const told = el('div', 'op-told', look), gives = el('div', 'op-gives', look);
  const done = el('button', 'op-done', look); done.addEventListener('click', () => { if (st.stage === 'look' && !G.paused) looked(); });
  const turnTip = el('div', 'op-turn', look);
  /* held and drawn across the picture, the mouse turns the view round you */
  addEventListener('mousedown', (e) => { st.drag = st.on && st.stage === 'look' && !G.paused && e.button === 0 && !look.contains(e.target); });
  addEventListener('mouseup', () => { st.drag = false; });
  addEventListener('mousemove', (e) => { if (st.drag && st.stage === 'look') st.turn -= e.movementX * 0.008; });
  field.addEventListener('keydown', (e) => { if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); if (st.stage === 'name') named(field.value); } else if (e.code === 'Tab') e.preventDefault(); });
  addEventListener('keydown', (e) => {
    if (st.on && st.stage === 'look' && !G.paused) {
      const c = e.code;
      if (c === 'ArrowUp' || c === 'KeyW') move('row', -1);
      else if (c === 'ArrowDown' || c === 'KeyS') move('row', 1);
      else if (c === 'ArrowLeft' || c === 'KeyA') Opening.step(-1);
      else if (c === 'ArrowRight' || c === 'KeyD') Opening.step(1);
      else if (c === 'Enter' || c === 'NumpadEnter' || c === 'KeyE') looked();
      else return;
      e.preventDefault(); return;
    }
    if (!st.on || st.stage !== 'want' || G.paused || st.typed < st.full.length) return;
    const n = /^(Digit|Numpad)([1-4])$/.exec(e.code);
    if (n) wanted(Number(n[2]) - 1);
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') move('lit', -1);
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') move('lit', 1);
    else if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') wanted(st.lit);
  });
  return (ui = { root, says, ask, hint, skip, field, list, opts, look, rows, told, gives, done, turnTip, card, cardName, cardDoes, cardMeans });
}
const speak = (line) => { st.full = line || ''; st.typed = 0; page().says.textContent = ''; page().says.classList.toggle('on', !!line); };
/* several things said one after another: each arrives as speech does, stands for as long as it takes to read (SAID)
   and gives way to the next; a number among them is that many seconds with nothing said. The last stays, and `then`
   is called the moment it has arrived. `hush` ends whatever was being said */
function next() { st.hold = 0; const l = st.lines.shift(); if (typeof l === 'number') { st.gap = l; speak(''); } else { st.gap = 0; speak(l); } }
function tell(lines, then) { st.lines = lines.slice(); st.then = then || null; next(); }
function hush() { st.lines = []; st.then = null; st.hold = st.gap = 0; speak(''); }
const writes = () => say('pen');
/* the skins as they are shown: those usual among your people first, and then every other */
const skins = () => { const U = PEOPLES[S.c.look.people].skins; return [...U, ...LOOKS.find((q) => q[0] === 'skin')[2].map((q) => q[0]).filter((id) => !U.includes(id))]; };
/* the light moved over the look's rows or the four answers, with the tick every other list has (Session 3779) */
function move(k, d) { const n = (k === 'row' ? CHOICES : WANTS).length; st[k] = (st[k] + (d > 0 ? 1 : n - 1)) % n; say('ui_tick', null, 0.3); }
/* a man or a woman, and which people: with it come the looks that are usual there, but for a row you have set yourself (Session 4102) */
function born(key, id) {
  const L = { ...S.c.look, [key]: id }; if (!LOOKS.find((q) => q[0] === key)[2].some((q) => q[0] === id) || S.c.look[key] === id) return false;
  const U = usualOf(L.people, L.sex); for (const k in st.mine) U[k] = S.c.look[k]; return setLooks(U);
}
const go = (stage) => { st.stage = stage; st.t = 0; };

/* the look is chosen: the view comes round behind you again, and only then does he notice you */
function looked() {
  if (st.stage !== 'look') return; G.player.atEase = 0;
  const c = G.cam; st.from = [Math.atan2(Math.sin(c.yaw), Math.cos(c.yaw)), c.pitch, c.want, c.narrow || 0]; st.drag = false;
  page().look.classList.remove('on'); G.mouseFree = false; writes(); go('turned');
}
/* One of the four looked at, before it is taken: you are stood before its stand and not drawn, the view comes in to
   the thing itself, and what it is stands written beside it. From there it is taken, or left, or the next one is
   looked at */
const _eye = new THREE.Vector3(), _at = new THREE.Vector3();
function inspect(th) {
  const p = G.player, fresh = st.stage !== 'inspect', y = st.y, sa = Math.sin(th.a), ca = Math.cos(th.a), sx = GLASS.x + th.x, sz = GLASS.z + th.z;
  /* far enough off that the whole of it and the top of its stand are in the picture, however tall it is */
  const mid = y + STAND.h + STAND.gap + th.h * 0.5, far = (th.h + 0.5) / (2 * Math.tan(LOOKAT.fov * Math.PI / 360)) * 1.08, off = far * LOOKAT.aside;
  st.seen = th; p.pos.set(sx - sa * LOOKAT.back, y, sz + ca * LOOKAT.back); p.vel.set(0, 0, 0); p.yaw = -th.a; G.control = false;
  G.cam.frame(_eye.set(sx - sa * far + ca * off, mid + 0.12, sz + ca * far + sa * off), _at.set(sx + ca * off, mid, sz + sa * off), LOOKAT.fov, fresh ? LOOKAT.secs : 0.45);
  G.cam.yaw = -th.a; G.cam.pitch = BEHIND.pitch;
  const u = page(), [name, does, means] = READ[th.laid]; u.cardName.textContent = name; u.cardDoes.textContent = does; u.cardMeans.textContent = means; u.card.classList.add('on');
  say('ui_tick'); if (fresh) go('inspect'); else st.t = 0.2;
}
/* the near view let go: the body is drawn again and the view goes back behind it */
function unlook() { if (!st.seen) return; st.seen = null; if (ui) ui.card.classList.remove('on'); G.player.unseen(false); if (G.cam.cut) G.cam.release(LOOKAT.out); }
function picked(th) {
  unlook(); G.control = true;
  /* the one taken is in your hand, and its stand is left bare; the others go one after another (FADE) */
  st.laid = th.laid; th.m.visible = false; let n = 0;
  for (const o of built.things) if (o !== th) { o.fade = 0; o.wait = n++ * FADE.gap; }
  say('heal', null, 0.35);
  /* it is in your hands at once: given and worn by the game's own changes, on a character that is never kept */
  const id = LAID[th.laid].weapon; give(id, 1, true); equip(id);
  hush(); go('picked');
}
function named(v) {
  st.name = (v || '').trim().slice(0, 18) || 'Wanderer';
  const u = page(); u.field.blur(); u.ask.classList.remove('name'); hush(); writes(); go('named');
}
function wanted(i) {
  st.want = WANTS[i][0]; st.lit = i;
  page().ask.classList.remove('want'); hush(); writes(); go('wanted');
}
/* off the glass, or past it: the one who was asked becomes a new game's character, as the sheet's would */
function finish() {
  /* stepping off is waking on the slab; skipping skips the crypt too, and wakes on the hill with what its chest holds */
  const make = { name: st.name || 'Wanderer', laid: st.laid || 'sword', majors: majorsFor(st.laid || 'sword'), want: st.want, look: { ...S.c.look }, challenge: stepOf(S.w), wake: st.skipped ? 'past' : 'crypt' };
  Opening.stop(); Loading.during(st.skipped ? 'vale' : 'crypt', () => startNew(make), { telling: true, wait: (go) => go(), ready: true });   /* (on a slow machine it is some seconds of dark: ui/loading.js; Session 3961) */
}

/* a thing as it is before he asks for it: not there, whole, and its own stuff on it again if it had begun to go */
function whole(o) {
  o.m.visible = o.at.visible = o.stand.visible = false; o.up = -1; o.fade = -1; o.wait = 0; o.m.position.y = STAND.h + STAND.gap; o.m.scale.setScalar(1); o.stand.scale.y = 1; o.stand.updateMatrix(); o.at.scale.setScalar(1);
  if (o.mats) { for (const [mesh, mat, thin] of o.mats) { mesh.material = mat; thin.dispose(); } o.mats = null; }
}
/* as it comes (RISE): the stand grows out of the glass and the thing over it with it, the ring at its foot opens, and
   gold comes off both. Cosmetic, so its rolls are the page's own */
function rise(o, dt) {
  if (o.wait > 0) { o.wait -= dt; return; }
  o.up = Math.min(1, o.up + dt / RISE.secs); const k = o.up, e = Math.max(0.001, k * k * (3 - 2 * k));
  o.m.visible = o.at.visible = o.stand.visible = true;
  o.stand.scale.y = e; o.stand.updateMatrix(); /* (a built mesh keeps its matrix until told: world/kit.js) */ o.m.position.y = (STAND.h + STAND.gap) * e; o.m.scale.setScalar(e); o.at.scale.setScalar(e);
  const n = RISE.motes * Math.sin(Math.PI * k) * dt, x = GLASS.x + o.x, z = GLASS.z + o.z;
  for (let i = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); i > 0; i--) G.fx.glow.emit(x + (Math.random() - 0.5) * 0.5, st.y + Math.random() * (o.m.position.y + o.h * e), z + (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.2, 0.3 + Math.random() * 0.5, (Math.random() - 0.5) * 0.2, 0.7 + Math.random() * 0.6, 0.045, 2.6, 1.9, 0.8, 1, 0, 0.8);
}
/* and as it goes (FADE): its stuff is changed for a copy that can thin (the game's held things share theirs), it rises
   and thins and turns faster, the ring at its foot closes, and gold comes off it. Cosmetic, so its rolls are the page's own */
function thin(o, dt) {
  if (o.wait > 0) { o.wait -= dt; return; }
  if (!o.mats) { o.mats = []; o.m.traverse((q) => { if (!q.material) return; const c = q.material.clone(); c.onBeforeCompile = q.material.onBeforeCompile; c.customProgramCacheKey = q.material.customProgramCacheKey; c.transparent = true; c.depthWrite = false; o.mats.push([q, q.material, c]); q.material = c; }); }
  o.fade = Math.min(1, o.fade + dt / FADE.secs); const k = o.fade, e = k * k * (3 - 2 * k);
  for (const [, mat, c] of o.mats) c.opacity = (mat.opacity === undefined ? 1 : mat.opacity) * (1 - e);
  o.m.position.y = STAND.h + STAND.gap + FADE.rise * e; o.m.rotation.y += dt * 5 * e; o.at.scale.setScalar(Math.max(0.001, 1 - e));
  const n = FADE.motes * Math.sin(Math.PI * k) * dt, x = GLASS.x + o.x, z = GLASS.z + o.z, y0 = st.y + o.m.position.y;
  for (let i = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); i > 0; i--) G.fx.glow.emit(x + (Math.random() - 0.5) * 0.3, y0 + Math.random() * o.h, z + (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.25, 0.25 + Math.random() * 0.5, (Math.random() - 0.5) * 0.25, 0.7 + Math.random() * 0.6, 0.045, 2.6, 1.9, 0.8, 1, 0, 0.8);
  if (k >= 1) o.m.visible = o.at.visible = false;
}

export const Opening = {
  get stage() { return st.on ? st.stage : ''; },
  /* where one of the four stands, in the world, as [x, z]: for a check that walks to it */
  where(laid) { const o = build().things.find((t) => t.laid === laid); return o ? [GLASS.x + o.x, GLASS.z + o.z] : null; },
  get made() { return { name: st.name, laid: st.laid, want: st.want, look: { ...S.c.look } }; },
  /* which of the four still hang over their stands, for a check */
  get hung() { return built ? built.things.filter((o) => o.m.visible).map((o) => o.laid).join() : ''; },
  /* what he is saying now, as far as it has arrived, for a check */
  get said() { return st.on ? st.full.slice(0, Math.floor(st.typed)) : ''; },
  /* a row of the look set to one of its ids, or stepped along from where it is (the row that is lit); and the look done.
     What the page's keys, its arrows and a pad all come to, and a check */
  choose(key, id) { if (st.stage !== 'look' || !(key === 'challenge' ? setChallenge(CHALLENGE.findIndex((c) => c.id === id)) : key === 'sex' || key === 'people' ? born(key, id) : setLook(key, id))) return false; if (key !== 'sex' && key !== 'people') st.mine[key] = true; say('ui_tick'); if (key === 'voice' || key === 'sex') G.emit('voice'); /* and you hear it (core/voicelist.js) */ return true; },
  step(d) { const [k, , list] = CHOICES[st.row], i = list.findIndex((q) => q[0] === chosen(k)); if (k === 'skin') { const O = skins(); return this.choose(k, O[(O.indexOf(S.c.look.skin) + d + O.length) % O.length]); } return this.choose(k, list[(i + d + list.length) % list.length][0]); },
  looked() { looked(); },
  /* the title's New Game (main.js, on 'glass'): a new character stood up over the valley, and the glass hung under them */
  start() { startScene([GLASS.x, GLASS.z + 1.5, 0], GLASS.hour, () => this.begin()); },
  /* called with a new character already stood up in the vale (a jump's `open`, game/jumps.js) */
  begin() {
    const p = G.player, b = build(), u = page(), y = Math.round(Math.max(Land.heightAt(-40, 150), 0)) + GLASS.up;
    Object.assign(st, { on: true, stage: 'dark', t: 0, row: 0, turn: 0, drag: false, navXWas: 0, laid: null, name: '', want: '', lit: 0, lines: [], then: null, hold: 0, gap: 0, skip: 0, skipped: false, near: null, y, hint: '' });
    G.opening = Opening;
    /* empty hands: what a fresh character was given is taken back until one of the four is chosen */
    for (const [id, n] of LAID[S.c.laid].inv) take(id, n);
    b.g.position.set(GLASS.x, y, GLASS.z); b.g.visible = true; for (const o of b.things) whole(o);
    /* a floor only inside the rim, and only for one who stands on it (a `high` floor: the land's own checks pass under it) */
    st.floor = Zones.vale.floor(GLASS.x, GLASS.z, R, R, 0, (lx, lz) => (lx * lx + lz * lz <= R * R ? y : -1e9), true);
    /* the marks give the light, as the ring in the hall does: one of the game's own lamps, asked for as a fire */
    /* (LAMP: how high, how far south of the middle, how bright. `r` is not a size here: a ring has no flame. It hangs
       overhead, where nothing is drawn, and a little behind where you first stand, so that a back is lit as well as a face) */
    st.fire = { x: GLASS.x, y: y + LAMP[0], z: GLASS.z + LAMP[1], r: LAMP[2], amber: true, zone: 'vale', ring: true }; G.fx.fires.push(st.fire);
    st.shine = { x: GLASS.x, y: y + STAND.lamp[0], z: GLASS.z + STAND.lamp[1], r: STAND.lamp[2], color: STAND.lamp[3], zone: 'vale', ring: true }; G.fx.fires.push(st.shine);
    st.face = { x: GLASS.x, y: y + FACE.lamp[0], z: GLASS.z + 1.5 - FACE.lamp[1], r: 0.6, color: [...FACE.lamp[2]], zone: 'vale', ring: true }; G.fx.fires.push(st.face);
    G.sky.dome.visible = false; G.sky.hour = GLASS.hour;
    p.pos.set(GLASS.x, y, GLASS.z + 1.5); p.vel.set(0, 0, 0); p.yaw = 0; p.grounded = true; p.mode = 'move'; p.act = null; p.anim.started = false;
    /* the first thing seen is yourself, from before you (FACE): the view comes round behind you when the look is chosen */
    G.cam.yaw = Math.PI; G.cam.pitch = FACE.pitch; G.cam.want = FACE.arm; G.cam.narrow = FACE.narrow; G.cam.init = false; G.cam.cut = null;
    G.control = false; fadeTo(1, 0.01); G.prompt = null;
    u.root.classList.add('on'); u.look.classList.remove('on'); u.ask.classList.remove('name', 'want'); u.field.value = ''; hush(); this.hint('');
  },
  /* the glass comes down. Safe to call twice, and with a new telling already begun */
  stop() {
    if (!st.on) return; st.on = false; G.opening = null; st.lines = []; st.then = null;
    if (st.seen) { st.seen = null; G.player.unseen(false); G.cam.cut = null; } if (ui) ui.card.classList.remove('on');
    if (built) built.g.visible = false;
    const F = Zones.vale.floors, i = F.indexOf(st.floor); if (i >= 0) F.splice(i, 1); st.floor = null;
    for (const k of ['fire', 'face', 'shine']) { const f = G.fx.fires.indexOf(st[k]); if (f >= 0) G.fx.fires.splice(f, 1); st[k] = null; }
    G.sky.dome.visible = true; G.mouseFree = false; G.cam.narrow = 0; G.cam.want = BEHIND.arm;
    if (ui) { ui.root.classList.remove('on'); ui.look.classList.remove('on'); ui.ask.classList.remove('name', 'want'); if (document.activeElement === ui.field) ui.field.blur(); }
  },
  hint(text) { if (text === st.hint && ui) return; st.hint = text; const h = page().hint; h.classList.toggle('on', !!text); if (text) h.innerHTML = text; },

  update(dt, real) {
    if (!st.on) return;
    const p = G.player, u = page(), b = built, cx = GLASS.x, cz = GLASS.z, y = st.y, key = (k) => '<b>' + k + '</b>';
    st.t += dt; G.sky.hour = GLASS.hour;                      // the hour stands still over the glass
    /* the words arrive as speech does */
    if (st.typed < st.full.length && !G.paused) { st.typed = Math.min(st.full.length, st.typed + real * 34); u.says.textContent = st.full.slice(0, Math.floor(st.typed)); }
    const said = st.typed >= st.full.length, at = (secs) => st.t >= secs && st.t - dt < secs;
    if (said && !G.paused && (st.lines.length || st.then)) {
      if (!st.lines.length) { const f = st.then; st.then = null; f(); }
      else { st.hold += real; if (st.hold >= (st.gap || SAID.base + st.full.length * SAID.per)) next(); }
    }
    let dx = p.pos.x - cx, dz = p.pos.z - cz; const d = Math.hypot(dx, dz), falling = st.stage === 'fall';
    /* until he has finished with you there is no stepping off: the rim holds */
    if (st.stage !== 'go' && !falling && d > R - 0.5) { p.pos.x = cx + dx / d * (R - 0.5); p.pos.z = cz + dz / d * (R - 0.5); }
    /* the stands are stone: a body goes round one. And what hangs over each comes slowly round */
    if (!falling) for (const o of b.things) if (o.up > 0.5) { const ex = p.pos.x - cx - o.x, ez = p.pos.z - cz - o.z, q = Math.hypot(ex, ez), keep = STAND.r + p.radius; if (q < keep && q > 1e-4) { p.pos.x = cx + o.x + ex / q * keep; p.pos.z = cz + o.z + ez / q * keep; } }
    dx = p.pos.x - cx; dz = p.pos.z - cz;
    for (const o of b.things) { if (o.up >= 0 && o.up < 1) rise(o, dt); if (o.m.visible) { o.m.rotation.y += dt * Math.PI * 2 / (o === st.seen ? LOOKAT.turn : STAND.turn); if (o.fade >= 0) thin(o, dt); } }
    /* and the eye stays over the glass: from under it the vale would stand round you where there is nothing */
    if (!falling && G.camera.position.y < y + 0.3) G.camera.position.y = y + 0.3;
    b.shade.position.x = dx; b.shade.position.z = dz; b.shade.visible = p.grounded && !falling && !st.seen;
    /* the marks breathe, as the Door's do */
    b.script.material.color.setRGB(1.5, 0.72, 0.2).multiplyScalar(0.8 + 0.2 * Math.sin(G.t * 1.1));

    if (st.stage === 'dark') {
      if (st.t >= 0.5 && st.t - dt < 0.5) writes();
      if (st.t >= 2.6) { fadeTo(0, 3.2); u.look.classList.add('on'); G.mouseFree = true; Input.release(); go('look'); }
    } else if (st.stage === 'look') {
      p.atEase = 1;   /* the weight on one leg, not a sentry's stand */
      /* a pad's cross or stick walks the rows and changes one, its right stick turns the view, and A is done with it */
      const ly = Math.abs(Input.navY) > 0.5 ? Math.sign(Input.navY) : 0, lx = Math.abs(Input.navX) > 0.5 ? Math.sign(Input.navX) : 0;
      if (!G.paused) {
        if (ly !== st.navWas) { st.navWas = ly; if (ly) move('row', ly); }
        if (lx !== st.navXWas) { st.navXWas = lx; if (lx) this.step(lx); }
        st.turn -= Input.padLook[0] * 2.6 * real;
      }
      /* the body is seen whole while its build is chosen, and from the chest up for the rest */
      const c = G.cam, born = CHOICES[st.row][0] === 'sex' || CHOICES[st.row][0] === 'people', whole = born || CHOICES[st.row][0] === 'build', hard = CHOICES[st.row][0] === 'challenge';
      c.yaw = damp(c.yaw, Math.PI + st.turn, 9, real); c.pitch = FACE.pitch; c.want = FACE.arm; c.narrow = damp(c.narrow || 0, whole ? 0 : FACE.narrow, 5, real);
      u.rows.forEach((o, r) => {
        const i = o.list.findIndex((q) => q[0] === chosen(o.k)); o.row.classList.toggle('lit', r === st.row);
        if (o.dots) { const O = o.k === 'skin' ? skins() : null, n = O && PEOPLES[S.c.look.people].skins.length; o.dots.forEach((b, j) => { b.classList.toggle('on', j === i); if (O) { const at = O.indexOf(o.list[j][0]); b.style.order = at + 1; b.style.marginRight = at === n - 1 ? '9px' : ''; } }); } else if (o.word.textContent !== o.list[i][1]) o.word.textContent = o.list[i][1];
      });
      const told = hard ? CHALLENGE[stepOf(S.w)].line + ' It can be changed at any time from the pause.' : born ? PEOPLES[S.c.look.people].name[S.c.look.sex === 'woman' ? 1 : 0] + '. ' + PEOPLES[S.c.look.people].say : '', gives = born ? PEOPLES[S.c.look.people].gift : '';
      if (u.told.textContent !== told) u.told.textContent = told; if (u.gives.textContent !== gives) u.gives.textContent = gives;
      const dk = Input.pad ? 'A' : 'Enter', tip = Input.pad ? 'Right stick to turn' : 'Hold the mouse and drag to turn';
      if (u.doneKey !== dk) { u.doneKey = dk; u.done.innerHTML = key(dk) + 'Done'; u.turnTip.textContent = tip; }
      if (!G.paused && Input.navTake) looked();
    } else if (st.stage === 'turned') {
      const c = G.cam, e = clamp(st.t / BEHIND.secs, 0, 1), k = e * e * (3 - 2 * e), [y0, p0, w0, n0] = st.from;
      c.yaw = lerp(y0, 0, k); c.pitch = lerp(p0, BEHIND.pitch, k); c.want = lerp(w0, BEHIND.arm, k); c.narrow = lerp(n0, 0, k);
      if (st.face) st.face.color = FACE.lamp[2].map((v) => v * (1 - k));
      if (e >= 1) { c.yaw = 0; c.narrow = 0; const f = G.fx.fires.indexOf(st.face); if (f >= 0) G.fx.fires.splice(f, 1); st.face = null; G.control = true; Input.capture(); go('hello'); }
    } else if (st.stage === 'hello') {
      /* he notices you: three things said with your feet your own, and then the first thing asked */
      if (at(1.2)) tell([...SAYS.hello, SAYS.name], () => { G.control = false; u.ask.classList.add('name'); u.field.value = ''; go('name'); });
    } else if (st.stage === 'glass') {
      /* your feet are yours again a frame after a thing is left, and the key that left it is forgotten (unlook's caller), so that it is not also a roll */
      if (!G.control) G.control = true;
      let near = null, nd = 1.5;
      if (p.grounded && p.mode === 'move' && !G.paused) for (const o of b.things) if (o.up >= 1) { const q = Math.hypot(dx - o.x, dz - o.z); if (q < nd) { nd = q; near = o; } }
      this.hint(near ? key(Input.pad ? 'X' : 'E') + 'Look at ' + near.word : '');
      if (near && Input.pressed('interact')) inspect(near);
    } else if (st.stage === 'inspect') {
      /* looked at: it is taken, or left where it hangs, or the one beside it is looked at instead */
      const th = st.seen, i = b.things.indexOf(th), lean = Math.abs(Input.navX) > 0.5 ? Math.sign(Input.navX) : 0, pad = Input.pad;
      p.unseen(true);
      this.hint(key(pad ? 'X' : 'E') + 'Take ' + th.word + ' &nbsp; ' + key(pad ? 'B' : 'Q') + 'Leave it &nbsp; ' + key(pad ? '◂ ▸' : 'A D') + 'The others');
      const side = (Input.pressed('right') ? 1 : 0) - (Input.pressed('left') ? 1 : 0) || (lean !== st.navXWas ? lean : 0); st.navXWas = lean;
      if (G.paused || st.t < 0.25) { /* a key still down from the step before is not an answer */ }
      else if (Input.pressed('interact')) { this.hint(''); picked(th); }
      else if (Input.pressed('dodge') || Input.pressed('back') || Input.navBack) { this.hint(''); unlook(); Input.clear('dodge'); say('ui_tick'); go('glass'); st.t = 2; }
      else if (side && b.things[i + side]) inspect(b.things[i + side]);
    } else if (st.stage === 'picked') {
      /* it is written down; then what he has to say of choosing, a silence, and the last thing asked */
      if (at(0.5)) writes();
      if (at(2.1)) tell([...SAYS.chose, SAID.pause, SAYS.want], () => { G.control = false; st.lit = 0; u.ask.classList.add('want'); go('want'); });
    } else if (st.stage === 'name') {
      if (!G.paused && document.activeElement !== u.field) u.field.focus();
      this.hint(Input.pad ? key('A') + 'Leave it blank' : key('Enter') + 'Write it');
      if (Input.navTake) named(u.field.value);
    } else if (st.stage === 'named') {
      this.hint('');
      /* your name said back, what he thinks of names, and then the four come out of the glass as he asks which */
      if (at(1.2)) { G.control = true; tell([st.name + '…', ...SAYS.named, SAYS.laid], () => { b.things.forEach((o, i) => { o.up = 0; o.wait = i * RISE.gap; }); /* (they come without a sound: the chime that was here is gone at his word, 23 Dec 2026) */ go('glass'); }); }
    } else if (st.stage === 'want') {
      u.list.classList.toggle('show', said);
      const lean = Math.abs(Input.navY) > 0.5 ? Math.sign(Input.navY) : 0;
      if (lean !== st.navWas) { st.navWas = lean; if (lean && said) move('lit', lean); }
      u.opts.forEach((o, i) => o.classList.toggle('lit', i === st.lit));
      if (said && Input.navTake) wanted(st.lit);
    } else if (st.stage === 'wanted') {
      /* what he says to what you want, a silence, and the last thing he tells you */
      if (at(1.2)) { G.control = true; tell([WANTS.find((w) => w[0] === st.want)[2], SAID.pause, SAYS.go], () => go('go')); }
    } else if (st.stage === 'go') {
      this.hint(said && st.t > 5 ? 'Step off the edge' : '');
      if (!p.grounded && d > R && p.pos.y < y - 1.2) { this.hint(''); hush(); G.control = false; go('fall'); fadeTo(1, 1.3, finish); }
    }
    /* and it can be skipped: hold the key, and you wake with whatever you had answered by then */
    if (!falling && st.stage !== 'name') {
      st.skip = Input.down('lock') && !G.paused ? st.skip + real : 0;
      if (st.skip >= 0.9) { st.skip = 0; st.skipped = true; this.hint(''); hush(); u.ask.classList.remove('name', 'want'); u.look.classList.remove('on'); u.card.classList.remove('on'); G.mouseFree = false; G.control = false; go('fall'); fadeTo(1, 0.7, finish); }
    } else st.skip = 0;
    const sk = (Input.pad ? 'R3' : 'Tab'); if (u.skipKey !== sk) { u.skipKey = sk; u.skip.lastChild.innerHTML = 'Hold ' + key(sk) + ' to skip'; }
    u.skip.classList.toggle('on', st.stage !== 'dark' && !falling && st.stage !== 'name'); u.skip.firstChild.style.transform = 'scaleX(' + clamp(st.skip / 0.9, 0, 1) + ')';
    u.root.classList.toggle('held', !!G.paused);
  },
};
/* nothing reads this yet but a check and the console */
G.Opening = Opening;
