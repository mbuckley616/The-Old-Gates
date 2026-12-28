// Is that a flick? What a hand does with a mouse or a stick, read frame by frame (Session 3857; actors/lockon.js asks). Nothing here knows of the game.
/* A flick is known by its shape, not by its speed alone: it starts from rest, is over in a moment (`most`), and is sideways (`flat`). A drag of
   any speed goes on for longer, and a hand's start in a fight is shorter. `start`: counts a second at which a stroke begins; `end`: it is over when it
   has fallen to this much of its best; `least`, `best`: the counts and the speed it must have had, at a sensitivity of 1 (a mouse that counts fine is set
   slow and a coarse one fast, so half of the setting, by its root, is counted); `back`: for so long after one, a stroke the other way is the hand coming
   back. Every one was measured against modelled strokes (the devlog of 3857), and no hand but Michael's can say if they are right */
export const FLICK = { start: 650, end: 0.45, least: 280, best: 4500, most: 0.26, flat: 1.6, over: 0.03, rest: 0.04, back: 0.4,
  pad: { from: 0.3, to: 0.8, secs: 0.1, again: 0.35, back: 0.28 } };
export class Flick {
  constructor() { this.clear(); }
  clear() { this.win = []; this.w = 0; this.state = 'spent'; this.still = 0; this.side = 0; this.T = 0; this.sx = 0; this.sy = 0; this.peak = 0; this.last = 0; this.since = 9; this.fired = false; this.padT = 9; this.padUp = false; this.padSince = 9; this.padLast = 0; }
  /* counts since the last frame: -1 or 1 on the frame a flick to that side is over, else 0 */
  mouse(dt, lx, ly, sens = 1) {
    const F = FLICK, k = Math.sqrt(sens), x = lx * k, y = ly * k; this.since += dt; if (dt <= 0) return 0;
    this.win.push([dt, x, y]); this.w += dt; while (this.win.length > 1 && this.w - this.win[0][0] >= F.over - 1e-6) this.w -= this.win.shift()[0];
    let vx = 0, vy = 0; for (const q of this.win) { vx += q[1]; vy += q[2]; } const wx = vx, wy = vy; vx /= this.w; const fast = Math.abs(vx) > F.start;
    this.still = fast ? 0 : this.still + dt;
    const begin = () => { this.state = 'stroke'; this.side = Math.sign(vx); this.T = this.w; this.sx = wx; this.sy = Math.abs(wy); this.peak = Math.abs(vx); };
    if (this.state === 'stroke') {
      this.T += dt; this.sx += x; this.sy += Math.abs(y); this.peak = Math.max(this.peak, vx * this.side);
      if (this.T > F.most + this.w) { this.state = 'spent'; this.fired = false; return 0; }
      if (vx * this.side >= F.end * this.peak) return 0;
      const s = this.side, ok = Math.abs(this.sx) >= F.least && this.peak >= F.best && Math.abs(this.sx) > F.flat * this.sy; this.state = 'spent'; this.fired = ok || (this.fired && s !== this.last);
      if (!ok || (s !== this.last && this.since < F.back)) return 0;
      this.last = s; this.since = 0; return s;
    }
    if (this.still >= F.rest) { this.state = 'ready'; this.fired = false; }
    /* and straight out of a flick into the hand's way back, and out of that into the next */
    if (fast && (this.state === 'ready' || (this.fired && Math.sign(vx) !== this.side))) begin();
    return 0;
  }
  /* a stick, -1 to 1: it is thrown over from its middle, and let come back before the next */
  stick(dt, x, y) {
    const P = FLICK.pad, a = Math.abs(x); this.padSince += dt; if (Math.hypot(x, y) < P.from) { this.padT = 0; this.padUp = true; return 0; }
    if (a < P.again) { this.padT += dt; return 0; } this.padT += dt;
    if (!this.padUp || a < P.to) return 0; this.padUp = false; const s = Math.sign(x); if (this.padT > P.secs || a < FLICK.flat * Math.abs(y) || (s !== this.padLast && this.padSince < P.back)) return 0;
    this.padLast = s; this.padSince = 0; return s;
  }
}
