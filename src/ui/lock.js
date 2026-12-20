// The lock's own game (the plan's 2.3: "The picking game, read from the clock and never the frame"; his B of 15 Dec
// 2026, "Skyrim's: find the angle": "Turn the pick to find the angle by feel, then turn the lock; a wrong angle wears
// the pick until it snaps. No timing at all, and it sits well on a pad's stick").
//
// A lock has one angle at which it turns, somewhere over the top half of its face, and it is the same for that lock
// all day: a seeded roll keyed by the lock's id and the day. The pick is laid at an angle, then the lock is turned. At
// its angle, or within the lock's `zone` of it, the lock turns its whole quarter and is open. Off it, the lock turns
// part of the way, less the farther off (to nothing much at `give` degrees), and binds; and for as long as it is
// forced against that stop the pick wears. A pick bears `wear` seconds of forcing, over however many tries, and
// snaps. So how far the lock turns is how near the pick lies, and that is the whole game.
// Nothing in it is timed. Time only wears a pick while it is being forced, and it is read from the clock, never from a
// count of frames or from the loop's own step (which is held short when frames are slow, and would make a slow machine's
// lock turn slowly): a dropped frame wears no more and no less than the time it took. A stall longer than `stall` is not
// counted, so a window left and come back to does not cost a pick. When the game is stepped by hand (the tests, G.run)
// the step given is the time.
// The page has no word on it. Every number is a first guess.
import { G, say } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { rng, clamp } from '../core/util.js';
import { S } from '../game/state.js';

/* zone: half the width in degrees of the angle a lock of each tier turns at (tier 1 the plainest; there is no tier 0).
   give: the degrees beyond that over which its turn falls away. least: the least it turns, however far off.
   turn, back: how fast the lock turns under the hand and springs back, in degrees a second. wear: the seconds of
   forcing one pick bears. pick: how fast the keys or a pad's cross move the pick, in degrees a second.
   The four-stud lock's was 4 until Session 3319: "it's not that hard to do the 4 stud lock. Window could be smaller /
   harder" (his note of 16 Dec 2026 on Session 3261's card). 2.5 is the next guess */
export const LOCK = { zone: [0, 13, 9, 6, 2.5], give: 60, least: 0.05, turn: 200, back: 420, wear: 1.2, pick: 75, stall: 0.25 };
export const sweetOf = (id, day) => rng('lock:' + id + ':' + day).range(-80, 80);
/* how much of its quarter a lock of this tier turns with its own angle at `s` and the pick at `a` */
export const gives = (tier, s, a) => { const off = Math.max(0, Math.abs(a - s) - LOCK.zone[tier]); return off <= 0 ? 1 : clamp(1 - off / LOCK.give, LOCK.least, 0.97); };
export function newLock(id, tier, picks, day) {
  return { id, tier: clamp(tier | 0, 1, LOCK.zone.length - 1), s: sweetOf(id, day), a: 0, cyl: 0, wear: 0, picks: Math.max(0, picks | 0), broke: 0, open: false, bind: false, rest: false };
}
/* A step of it. `to` is where the pick is asked to lie, in degrees from straight up (null leaves it); `turn` is
   whether the lock is being turned. The pick cannot be moved while the lock is off its rest, and after a pick snaps
   the hand must let go before the next one turns. Returns 'open', 'snap', 'bind' (the moment the lock meets its
   stop) or '' */
export function stepLock(st, dt, to, turn) {
  if (st.open || st.picks <= 0) return '';
  if (!turn) st.rest = false;
  if (turn && !st.rest) {
    /* the step is cut where the lock meets its stop: the time before it turns the lock, the time after it wears the
       pick, so one long step and many short ones over the same seconds come to the same thing */
    const stop = 90 * gives(st.tier, st.s, st.a), was = st.bind, free = Math.max(0, stop - st.cyl) / LOCK.turn;
    if (dt < free) { st.cyl += LOCK.turn * dt; st.bind = false; return ''; }
    st.cyl = stop;
    if (stop >= 90) { st.open = true; st.bind = false; return 'open'; }
    st.bind = true; st.wear += (dt - free) / LOCK.wear;
    if (st.wear >= 1) { st.wear = 0; st.picks--; st.broke++; st.cyl = 0; st.bind = false; st.rest = true; return 'snap'; }
    return was ? '' : 'bind';
  }
  st.bind = false; st.cyl = Math.max(0, st.cyl - LOCK.back * dt);
  if (to != null && st.cyl < 1) st.a = clamp(to, -90, 90);
  return '';
}

const DEG = 180 / Math.PI;
/* where a point lies round the lock's middle, in degrees from straight up; below the middle is flat to its side */
const angleOf = (dx, up) => (up <= 0 ? (dx < 0 ? -90 : 90) : clamp(Math.atan2(dx, up) * DEG, -90, 90));
const FACE = '<svg viewBox="0 0 300 348" aria-hidden="true">'
  + '<path class="lk-plate" d="M62 14h176q22 0 22 22v230q0 46-110 70q-110-24-110-70V36q0-22 22-22z"/>'
  + '<g class="lk-studs"></g>'
  + '<path class="lk-arc" d="M40 150a110 110 0 0 1 220 0"/>'
  + '<circle class="lk-ring" cx="150" cy="150" r="88"/>'
  + '<g class="lk-cyl"><circle class="lk-drum" cx="150" cy="150" r="72"/><path class="lk-way" d="M143 104h14v58q0 9-7 9t-7-9z"/>'
  + '<path class="lk-bar" d="M146 168h8l4 78h-16z"/></g>'
  + '<g class="lk-pick"><path class="lk-shaft" d="M148.6 150V34h2.8v116z"/><path class="lk-grip" d="M144 34h12v-30q0-4-6-4t-6 4z"/></g>'
  + '<g class="lk-count"><path class="lk-mark" d="M116 290h26v-3h8v9h-8v-3h-26z"/><text class="lk-left" x="160" y="299"></text></g>'
  + '</svg>';

/* The leaf itself: what ui/panels.js opens as 'lock' with { id, tier, picks, snap(), done(opened) }. `snap` is called
   as each pick breaks and `done` once, however the leaf is left: opened, out of picks, or put down */
export function lockLeaf(h, close) {
  const el = h('div', 'pn-view pn-lock'); el.innerHTML = FACE;
  const q = (s) => el.querySelector(s), cyl = q('.lk-cyl'), pick = q('.lk-pick'), left = q('.lk-left'), studs = q('.lk-studs'), ring = q('.lk-ring'), shaft = q('.lk-shaft');
  let st = null, ask = null, aim = null, mouse = false, endT = 0, shown = '', last = 0;
  /* it is over: the leaf forgets the lock first, so that being shut does not end it a second time, and the one who
     asked is told last, with the page already gone */
  const end = (opened, shut) => { const a = ask, s = st; ask = null; st = null; mouse = false; if (shut) close(); if (a && a.done) a.done(opened, s ? s.broke : 0); };
  el.addEventListener('mousemove', (e) => { const r = ring.getBoundingClientRect(); aim = angleOf(e.clientX - (r.left + r.width / 2), r.top + r.height / 2 - e.clientY); });
  el.addEventListener('mousedown', (e) => { if (e.button === 0) { mouse = true; e.preventDefault(); } });
  addEventListener('mouseup', (e) => { if (e.button === 0) mouse = false; });
  addEventListener('blur', () => { mouse = false; });
  const draw = () => {
    if (!st) return;
    const shake = st.bind ? Math.sin(performance.now() * 0.09) * (1.2 + st.wear * 2.2) : 0;
    const now = st.cyl.toFixed(1) + '|' + (st.a + shake).toFixed(1) + '|' + st.picks + '|' + st.wear.toFixed(2);
    if (now === shown) return; shown = now;
    cyl.setAttribute('transform', 'rotate(' + st.cyl.toFixed(2) + ' 150 150)');
    pick.setAttribute('transform', 'rotate(' + (st.a + st.cyl * 0.12 + shake).toFixed(2) + ' 150 150)');
    pick.style.display = st.picks > 0 ? '' : 'none';
    /* a pick that is nearly spent shows it: from steel toward the red of worked iron */
    const w = st.wear; shaft.style.fill = 'rgb(' + Math.round(200 + 40 * w) + ',' + Math.round(200 - 95 * w) + ',' + Math.round(196 - 130 * w) + ')';
    left.textContent = String(st.picks);
  };
  return {
    el,
    get state() { return st; },
    show(arg) {
      if (st) end(false, false);
      ask = arg || {}; st = newLock(ask.id || 'lock', ask.tier || 1, ask.picks == null ? 1 : ask.picks, S.w.day); aim = null; mouse = false; endT = 0; shown = ''; last = performance.now();
      studs.innerHTML = ''; for (let i = 0; i < st.tier; i++) { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('cx', 150 + (i - (st.tier - 1) / 2) * 22); c.setAttribute('cy', 34); c.setAttribute('r', 5); studs.appendChild(c); }
      draw();
    },
    /* the keys that move the pick and turn the lock are read as held, in tick; here they are only kept from the page */
    key(e) { return ['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'KeyE', 'Space', 'Enter'].includes(e.code); },
    tick(given) {
      if (!st) return;
      const now = performance.now(), dt = G.manual ? given : Math.min(LOCK.stall, Math.max(0, (now - last) / 1000)); last = now;
      if (endT > 0) { endT -= dt; draw(); if (endT <= 0) end(st.open, true); return; }
      let to = aim; aim = null;
      /* a pad's left stick, leaned: the pick lies where it points (the stick as it is, `padRaw`: the dead middle the
         walking uses is cut from each axis alone and would bend the angle). Its cross, or the keys: a steady hand */
      const sx = Input.padRaw[0], sy = Input.padRaw[1], lean = Math.hypot(sx, sy) > 0.5;
      const step = lean ? 0 : (Input.down('right') ? 1 : 0) - (Input.down('left') ? 1 : 0) || Input.navX;
      if (lean) to = angleOf(sx, -sy); else if (step) to = st.a + step * LOCK.pick * dt;
      const what = stepLock(st, dt, to, mouse || Input.down('interact') || Input.down('jump'));
      if (what === 'bind') say('lock_bind');
      else if (what === 'snap') { say('lock_snap'); if (ask && ask.snap) ask.snap(); if (st.picks <= 0) endT = 0.5; }
      else if (what === 'open') { say('lock_open'); endT = 0.55; }
      draw();
    },
    /* put down by Esc or B before it was open (ui/panels.js tells it) */
    leave() { if (st) end(false, false); },
  };
}
