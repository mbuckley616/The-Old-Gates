/* global THREE */
// A cloak: a small sheet of points hung from the shoulders, pulled by its own weight and the wind, kept off the body.
import { lambert, U } from '../render/shared.js';

export const mappedCloth = (map, cutout) => lambert({ vertexColors: true, side: THREE.DoubleSide, map, alphaTest: cutout ? 0.5 : 0 }, { key: cutout ? 'cape-cut' : 'cape-map' });
const V3 = THREE.Vector3;
const _pa = new V3(), _p = new V3(), _c = new V3(), _h = new V3(), _w = new V3(), _n = new V3(), _x = new V3(), _y = new V3();
const W = 6, H = 8;
export class Cape {
  constructor(rig, o = {}) {
    this.rig = rig; this.len = o.length || 0.78; this.wide = o.width || 0.19; this.n = W * H; this.scale = rig.root.scale.x;
    this.p = new Float32Array(this.n * 3); this.q = new Float32Array(this.n * 3); this.ready = false;
    const col = new THREE.Color(o.color || 0x5a1f1a), trim = new THREE.Color(o.trim || o.color || 0x5a1f1a), cols = new Float32Array(this.n * 3), idx = [];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i, c = j === H - 1 ? trim : col, sh = 0.82 + 0.18 * Math.abs(i - 2.5) / 2.5;
      cols[k * 3] = c.r * sh; cols[k * 3 + 1] = c.g * sh; cols[k * 3 + 2] = c.b * sh;
      if (j < H - 1 && i < W - 1) idx.push(k, k + W, k + 1, k + 1, k + W, k + W + 1);
    }
    const g = new THREE.BufferGeometry();
    /* a cloak that is a thing worn (actors/cloaks.js; Session 3640) is drawn on a finer sheet laid through the points:
       `o.cut(u)` is how far down the cloth each column of it goes (1 the whole length: a round, a ragged or a split
       hem), `o.paint(u, v, x, y)` the colour at a place on it (u across, v down, 0 to 1; x and y in metres), and
       `o.cloth` how it moves: `fall` its weight, `keep` what it carries on, `blow` what the wind does to it, `stiff`
       how little it folds. Without them it is the sheet of points itself, as every cloak was */
    this.folds = o.folds || 0; this.foldD = o.foldD || 0.014;
    this.pins = o.pins || null; this.flare = o.flare || 0; if (this.pins) { let d = 0; for (let i = 1; i < W; i++) d += Math.hypot(this.pins[i].p[0] - this.pins[i - 1].p[0], this.pins[i].p[1] - this.pins[i - 1].p[1], this.pins[i].p[2] - this.pins[i - 1].p[2]); this.across = d / (W - 1); }
    const cl = o.cloth || {}; this.fall = cl.fall === undefined ? 1 : cl.fall; this.keepK = cl.keep || 0; this.blow = cl.blow === undefined ? 1 : cl.blow; this.stiff = cl.stiff || 0; this.reach = Math.min(1, this.len / 0.7);
    if (o.paint || o.cut) {
      const RW = o.fine ? o.fine[0] : 19, RH = o.fine ? o.fine[1] : 29, n = RW * RH, rp = new Float32Array(n * 3), rc = new Float32Array(n * 3), ruv = new Float32Array(n * 2), ri = [], map = new Float32Array(n * 2), c = new THREE.Color();
      for (let b = 0; b < RH; b++) for (let a = 0; a < RW; a++) {
        const k = b * RW + a, u = a / (RW - 1), L = o.cut ? Math.min(1, Math.max(0.05, o.cut(u))) : 1, v = b / (RH - 1) * L, sh = 0.82 + 0.18 * Math.abs(u * 2 - 1);
        map[k * 2] = u * (W - 1); map[k * 2 + 1] = v * (H - 1); ruv[k * 2] = u; ruv[k * 2 + 1] = 1 - v;
        if (b < RH - 1 && a < RW - 1 && !(o.slit && a === (RW >> 1) && b / (RH - 1) >= o.slit)) ri.push(k, k + RW, k + 1, k + 1, k + RW, k + RW + 1);   /* (`o.slit`: open up the middle from that far down) */
      }
      /* its colours, which can be laid again (a cloak whose hem shows its charge: `repaint`) */
      this.repaint = () => { for (let b = 0; b < RH; b++) for (let a = 0; a < RW; a++) { const k = b * RW + a, u = a / (RW - 1), v = map[k * 2 + 1] / (H - 1), sh = 0.82 + 0.18 * Math.abs(u * 2 - 1);
        const got = o.paint ? o.paint(u, v, (u - 0.5) * 2 * this.wide, v * this.len, b === RH - 1) : (b === RH - 1 ? trim : col); if (typeof got === 'number') c.set(got); else c.copy(got);
        rc[k * 3] = c.r * sh; rc[k * 3 + 1] = c.g * sh; rc[k * 3 + 2] = c.b * sh; } const at = this.mesh && this.mesh.geometry.attributes.color; if (at) at.needsUpdate = true; };
      this.repaint();
      this.rp = rp; this.map = map; this.rn = n;
      g.setAttribute('position', new THREE.BufferAttribute(rp, 3)); g.setAttribute('color', new THREE.BufferAttribute(rc, 3)); g.setAttribute('uv', new THREE.BufferAttribute(ruv, 2)); g.setIndex(ri);
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    } else {
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.setIndex(idx);
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n * 3), 3));
    }
    /* `o.map`: a picture laid over the cloth's own columns (a cloak's pattern, drawn in code: actors/cloaks.js), under the point colours */
    this.mesh = new THREE.Mesh(g, o.map ? mappedCloth(o.map, o.cutout) : lambert({ vertexColors: true, side: THREE.DoubleSide }, { key: 'cape' }));
    this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    this.acc = 0;
    // 0 hung, 1 spread: a glider holds the hem out in both hands, and the cloak is the wing (actors/player.js)
    this.spread = 0; this.held = 1; this.low = 0;   /* `held`: how firmly, 0 to 1: a glider who floats sculls with the hands and lets the hem go. `low`: how far, 0 to 1, no point of it may stand over its own shoulder pin: a glider's swings threw it up over the head (Session 3677) */
    // what is slung over it, if anything: { at, dir } on the chest's axes (a two-hander across the back, actors/anim.js)
    this.under = null; this.blade = null;
    // 0 upright, 1 bent over from the hips (a bow; actors/duelist.js): the cloth lies on the back and falls behind the legs
    this.bent = 0;
  }
  pin(i, out) {
    /* a cloak that sits on the shoulders (`o.pins`; actors/cloaks.js): each column hangs from its own place under the
       yoke's edge, carried by the chest and, toward the arm, by the upper arm as well */
    if (this.pins) { const q = this.pins[i], b = this.rig.bones, r = this.rig.rest; out.set(q.p[0] - r.chest.x, q.p[1] - r.chest.y, q.p[2] - r.chest.z).applyMatrix4(b.chest.matrixWorld); if (q.w > 0) { const a = b[q.arm], ra = r[q.arm]; _pa.set(q.p[0] - ra.x, q.p[1] - ra.y, q.p[2] - ra.z).applyMatrix4(a.matrixWorld); out.lerp(_pa, q.w); } return out; }
    const u = (i / (W - 1)) * 2 - 1; return out.set(u * this.wide * (1 + this.spread * 0.9), 0.2 - 0.035 * u * u, 0.128 - 0.07 * u * u).applyMatrix4(this.rig.bones.chest.matrixWorld); }
  reset() {
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { this.pin(i, _p); const k = (j * W + i) * 3; this.p[k] = this.q[k] = _p.x; this.p[k + 1] = this.q[k + 1] = _p.y - j * this.len / (H - 1) * this.scale; this.p[k + 2] = this.q[k + 2] = _p.z; }
    this.ready = true; this.pinned = false;
  }
  update(dt, t) {
    const p = this.p, q = this.q, sc = this.scale, b = this.rig.bones, sp = this.spread;
    /* a swimmer's cloak (rig.swim, 0 to 1, from actors/anim.js) floats: it is borne up to the top of the water (y 0), the
       water slows it, and it is kept behind the back as a glider's is. It had hung down through the lying body and come
       out in front of it (his note of 16 Dec: "cape almost always seems to drape in front of the player"). It was borne up
       with all its force under the top of the water and pulled down with all its weight over it, so a point lying at the
       top was thrown from one to the other each step and the cloth shivered (his note of 17 Dec, "a pulsing/stuttering
       ... around the cape while swimming in freestyle"): now the lift eases off as a point nears the top, as a float's does; and
       the rows by the shoulders are borne up less, or with the shoulders under water they were lifted past their own pins
       and stood up behind the head in a fold */
    const dp = this.rig.deep || 0 /* under the water it neither hangs nor floats up: it trails (Session 3614) */, sw = (this.rig.swim || 0) * (1 - dp), back = Math.max(sp, sw, dp), keep = 0.975 - 0.045 * sw - 0.05 * dp - this.keepK, FALL = this.fall, BLOW0 = this.blow;
    this.pin(0, _p);
    if (!this.ready || Math.abs(p[0] - _p.x) + Math.abs(p[2] - _p.z) + Math.abs(p[1] - _p.y) > 3) this.reset();
    /* the cloth steps evenly through each frame: as many steps as 90 a second asks for, each an equal share of it, the
       pins carried from where the shoulders were a frame ago to where they are now. It stepped 90 times a second against
       frames that come 60, so a frame held one step or two by turns, each with the pins at the frame's end, and the cloth
       went on in a beat of short frame, long frame: 4 cm at a hem moving with a swimmer, and it showed as a stutter (his
       note of 17 Dec on the crawl, "a pulsing/stuttering ... around the cape") */
    const span = Math.min(Math.max(dt, 0), 0.05), steps = span > 0 ? Math.min(5, Math.ceil(span * 90 - 1e-6)) : 0;
    const pc = this.pc || (this.pc = new Float32Array(W * 3)), pp = this.pp || (this.pp = new Float32Array(W * 3));
    for (let i = 0; i < W; i++) { this.pin(i, _p); pc[i * 3] = _p.x; pc[i * 3 + 1] = _p.y; pc[i * 3 + 2] = _p.z; }
    if (!this.pinned) { pp.set(pc); this.pinned = true; }
    const rv = this.len / (H - 1) * sc, rh = (this.pins ? this.across : this.wide * 2 / (W - 1) * 1.06) * sc, FLARE = this.pins ? this.flare : 0.035;
    _c.setFromMatrixPosition(b.chest.matrixWorld); _h.setFromMatrixPosition(b.hips.matrixWorld);
    const wind = U.uWind.value, LIFT = this.reach > 0.75 ? 0.35 + 0.85 * this.held : 0.35;   /* only a cloak whose hem is held out in the hands is borne up as a wing is */
    // a glider's cloak lies over the back. Spread, nothing of it over the trunk may come before the plane of the back:
    // the body pushes cloth out of itself by the nearest way, and for a hem stretched from hand to hand under a lying
    // body that way was the front, so the cloak hung under the chest (his note of 9 Dec, Session 3176)
    const e = b.chest.matrixWorld.elements; _n.set(e[8], e[9], e[10]).normalize(); _x.set(e[0], e[1], e[2]).normalize(); _y.set(e[4], e[5], e[6]).normalize();
    /* a blade slung across the back lies on the cloak and holds it down: the cloth for a hand's breadth either side of
       the blade's line is kept under the blade, and eases free beyond that. (His note of 10 Dec on the two-hander: laid
       flat, the blade was half sunk in a cloak that the body holds a hand's breadth off the back) */
    const un = this.under, ux = un ? un.dir[0] : 0, uy = un ? un.dir[1] : 0, ul = Math.hypot(ux, uy) || 1;
    /* lying on the back (a bed: game/rest.js), the cloak is under the body and lies along it toward the feet, flat on
       what the body lies on: 0 until the back is two thirds of the way down, 1 flat. Left to hang, it was drawn under
       the shoulders as they went down, pushed out by the chest the nearest way, which was past the head, and lay up
       over the pillow and out through the bed's head. The body's own push is let go by as much: the cloth is under it */
    const lie = sp > 0.02 || sw > 0.02 ? 0 : Math.min(1, Math.max(0, (-_n.y - 0.62) / 0.3)), off = 1 - lie;
    const he = b.hips.matrixWorld.elements, hl = Math.hypot(he[8], he[10]) || 1, hbx = he[8] / hl, hbz = he[10] / hl;   /* straight back from the hips, level */
    /* one that sits on the shoulders is kept off the arms too: the shoulder, the middle of the upper arm, the elbow */
    const BL = this.pins ? this.blade : null;
    let AR = null; if (this.pins) { AR = this.ar || (this.ar = new Float32Array(24)); let n = 18; for (const sd of ['L', 'R']) { _w.setFromMatrixPosition(b['hand' + sd].matrixWorld); AR[n++] = _w.x; AR[n++] = _w.y - 0.05 * sc; AR[n++] = _w.z; } n = 0; for (const sd of ['L', 'R']) { _w.setFromMatrixPosition(b['arm' + sd].matrixWorld); _pa.setFromMatrixPosition(b['fore' + sd].matrixWorld); AR[n++] = _w.x; AR[n++] = _w.y; AR[n++] = _w.z; AR[n++] = (_w.x + _pa.x) / 2; AR[n++] = (_w.y + _pa.y) / 2; AR[n++] = (_w.z + _pa.z) / 2; AR[n++] = _pa.x; AR[n++] = _pa.y; AR[n++] = _pa.z; } }
    for (let st = 0; st < steps; st++) {
      /* a step's length may differ from the last frame's: what the cloth carries on from its last step is scaled to it,
         and the water's and the air's slowing is by the time, not by the step */
      const h = span / steps, f = (st + 1) / steps, rk = h / (this.hPrev || h), kp = Math.pow(keep, h * 90) * rk; this.hPrev = h; const gust = (0.5 + 0.5 * Math.sin(t * 2.3 + p[0] * 0.7)) * wind.z;
      for (let k = W; k < this.n; k++) {
        const a = k * 3, vx = (p[a] - q[a]) * kp, vy = (p[a + 1] - q[a + 1]) * kp, vz = (p[a + 2] - q[a + 2]) * kp;
        q[a] = p[a]; q[a + 1] = p[a + 1]; q[a + 2] = p[a + 2];
        const fl = Math.sin(t * 5 + k * 1.3) * 0.5; const BLOW = this.pins ? BLOW0 * Math.pow((k / W | 0) / (H - 1), 2) : BLOW0;   /* (a cloak on the shoulders lifts at its hem; it does not go sideways from the neck) */
        p[a] += vx + (wind.x * gust * 3.2 + fl * wind.y * gust) * BLOW * h * h; p[a + 1] += vy + (-13 * FALL * (1 - sp * LIFT) * (1 - sw) * (1 - 0.93 * dp) + sw * Math.min(16 * Math.min(1, k / (W * H * 0.45)), Math.max(-9, (0.02 - p[a + 1]) * 320))) * h * h; p[a + 2] += vz + (wind.y * gust * 3.2 - fl * wind.x * gust) * BLOW * h * h;
      }
      for (let it = 0; it < 3; it++) {
        for (let i = 0; i < W * 3; i++) p[i] = pp[i] + (pc[i] - pp[i]) * f;
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
          const k = j * W + i;
          if (j > 0) this.link(k - W, k, rv, j === 1);
          if (i > 0 && j > 0) this.link(k - 1, k, rh * (1 + j * (FLARE + sp * 0.42)), false);
          /* stiff stuff does not fold: a point is kept nearly two rows from the one two rows up */
          if (this.stiff && j > 1) this.unfold(k - 2 * W, k, rv * 2 * (0.9 + 0.09 * this.stiff), this.stiff);
        }
        if (sp > 0.02 && this.reach > 0.75) for (let s = 0; s < 2; s++) {
          _w.setFromMatrixPosition((s ? b.handR : b.handL).matrixWorld); const hd = sp * this.held, a = ((H - 1) * W + (s ? W - 1 : 0)) * 3;
          p[a] += (_w.x - p[a]) * hd; p[a + 1] += (_w.y - p[a + 1]) * hd; p[a + 2] += (_w.z - p[a + 2]) * hd;
        }
        // off the body: the chest, the hips, the thighs
        for (let k = W; k < this.n; k++) {
          const a = k * 3; let w = 0, lim = 0;
          if (un) {
            /* how nearly under the blade this point is (1 on its line, 0 a hand's breadth and more to the side), and
               how far out from the chest it may then be: under the blade no farther than the blade's inner face,
               easing to free at the side. The body's own push is drawn in by as much, or the two would fight and the
               cloth be squeezed out sideways from between them */
            const dx = p[a] - _c.x, dy = p[a + 1] - _c.y, dz = p[a + 2] - _c.z, lx = (dx * _x.x + dy * _x.y + dz * _x.z) / sc - un.at[0], ly = (dx * _y.x + dy * _y.y + dz * _y.z) / sc - un.at[1];
            const along = (lx * ux + ly * uy) / ul, side = Math.abs(lx * uy - ly * ux) / ul;
            if (along > -0.15 && along < 1.6) { w = 1 - Math.min(1, Math.max(0, (side - 0.09) / 0.09)); lim = un.at[2] + along * un.dir[2] / ul - 0.03 + (1 - w) * 0.08; }
          }
          const cut = (un && un.cut || 0.085) * w * sc;
          if (BL && a >= W * 2) for (let s = 0; s < 12; s += 3) this.push(a, BL[s], BL[s + 1], BL[s + 2], 0.085 * sc);   /* (a sword at the hip: the cloth lies off it, not through it) */
          if (AR && off > 0.01) for (let s = 0; s < 24; s += 3) this.push(a, AR[s], AR[s + 1], AR[s + 2], (s >= 18 ? 0.13 : s % 9 === 0 ? 0.1 : 0.078) * sc * off);   /* (and the hands, with what they hold: a lowered sword hangs outside the cloth) */
          if (off > 0.01) { this.push(a, _c.x, _c.y + 0.08 * sc, _c.z, (0.2 * sc - cut) * off); this.push(a, _h.x, _h.y + 0.02 * sc, _h.z, (0.215 * sc - cut) * off); this.push(a, _h.x, _h.y - 0.3 * sc, _h.z, (0.2 * sc - cut) * off); }
          if (lie > 0) {
            /* its place lying: as far down the spine from its own pin as its row is, on the ground */
            const c = (k % W) * 3, d = Math.floor(k / W) * rv, m = lie * 0.5, gy = this.floor === undefined ? -1e9 : this.floor + 0.03;
            const tx = pc[c] - _y.x * d, ty = Math.max(gy, pc[c + 1] - _y.y * d - 0.02), tz = pc[c + 2] - _y.z * d;
            const mx = (tx - p[a]) * m, my = (ty - p[a + 1]) * m, mz = (tz - p[a + 2]) * m; p[a] += mx; p[a + 1] += my; p[a + 2] += mz; q[a] += mx; q[a + 1] += my; q[a + 2] += mz;
          }
          if (back > 0.02) {
            const dx = p[a] - _c.x, dy = p[a + 1] - _c.y, dz = p[a + 2] - _c.z, u = Math.min(1, Math.max(0, (Math.abs(dx * _x.x + dy * _x.y + dz * _x.z) / sc - 0.2) / 0.14));
            const need = (0.12 * sc - (dx * _n.x + dy * _n.y + dz * _n.z)) * back * (1 - u * u * (3 - 2 * u));
            if (need > 0) { p[a] += _n.x * need; p[a + 1] += _n.y * need; p[a + 2] += _n.z * need; }
          }
          if (this.low > 0.02) { const over = p[a + 1] - pc[(k % W) * 3 + 1] - 0.03 * sc; if (over > 0) p[a + 1] -= over * 0.6 * this.low; }
          if (this.bent > 0.02) {
            /* behind the back, or, past the hips, behind the legs: whichever is the shorter way. Left to its weight it slid
               over the shoulders as they went down and hung before the breast when they came up again (Session 3650) */
            const dx = p[a] - _c.x, dy = p[a + 1] - _c.y, dz = p[a + 2] - _c.z, nb = 0.12 * sc - (dx * _n.x + dy * _n.y + dz * _n.z), nl = 0.14 * sc - ((p[a] - _h.x) * hbx + (p[a + 2] - _h.z) * hbz), m = Math.min(1, this.bent * 1.5);
            if (nb > 0 && nl > 0) { if (nb < nl) { p[a] += _n.x * nb * m; p[a + 1] += _n.y * nb * m; p[a + 2] += _n.z * nb * m; } else { p[a] += hbx * nl * m; p[a + 2] += hbz * nl * m; } }
          }
          if (w > 0) {
            /* and no nearer the chest than the back itself, which the smaller push no longer answers for */
            const d = (p[a] - _c.x) * _n.x + (p[a + 1] - _c.y) * _n.y + (p[a + 2] - _c.z) * _n.z, over = d - lim * sc, short = ((lim - (1 - w) * 0.08 - 0.014) * sc - d) * w, m = over > 0 ? -over : short > 0 ? short : 0;
            if (m) { p[a] += _n.x * m; p[a + 1] += _n.y * m; p[a + 2] += _n.z * m; }
          }
          const gy = this.floor; if (gy !== undefined && p[a + 1] < gy + 0.03) p[a + 1] = gy + 0.03;
        }
      }
    }
    /* and no point of it is ever farther from its own shoulder pin than the cloth is long, with a little give (Session
       3420). A body carried and thrown by an enemy (actors/taken.js) moves metres in a step, and a blow's held frame
       then makes the next step twenty times the last, so what the links had not yet taken up was carried on as speed:
       the cloak went out behind a thrown body in a band tens of metres long. A point brought in keeps none of that speed */
    const most = this.len * sc * (1.25 + 0.5 * sp);
    for (let k = W; k < this.n; k++) {
      const a = k * 3, c = (k % W) * 3, dx = p[a] - pc[c], dy = p[a + 1] - pc[c + 1], dz = p[a + 2] - pc[c + 2], d = Math.hypot(dx, dy, dz), lim = most * Math.floor(k / W) / (H - 1) + 0.05;
      if (!(d <= lim)) { const m = d > 0 ? lim / d : 0; p[a] = q[a] = pc[c] + (d > 0 ? dx * m : 0); p[a + 1] = q[a + 1] = pc[c + 1] + (d > 0 ? dy * m : -lim); p[a + 2] = q[a + 2] = pc[c + 2] + (d > 0 ? dz * m : 0); }
    }
    pp.set(pc);
    if (this.rp) this.lay();
    const g = this.mesh.geometry; g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  }
  /* the finer sheet, laid through the points: each of its own points is between four of them */
  lay() {
    const p = this.p, r = this.rp, m = this.map;
    for (let k = 0; k < this.rn; k++) {
      const x = m[k * 2], y = m[k * 2 + 1], i = Math.min(W - 2, x | 0), j = Math.min(H - 2, y | 0), fx = x - i, fy = y - j;
      /* across, a curve through four columns (the cloth goes round a body, and six flat panels showed); down, straight between two rows */
      const t2 = fx * fx, t3 = t2 * fx, c0 = -0.5 * t3 + t2 - 0.5 * fx, c1 = 1.5 * t3 - 2.5 * t2 + 1, c2 = -1.5 * t3 + 2 * t2 + 0.5 * fx, c3 = 0.5 * t3 - 0.5 * t2, i0 = Math.max(0, i - 1), i3 = Math.min(W - 1, i + 2);
      for (let e = 0; e < 3; e++) { const A = j * W * 3 + e, B = A + W * 3, top = p[A + i0 * 3] * c0 + p[A + i * 3] * c1 + p[A + (i + 1) * 3] * c2 + p[A + i3 * 3] * c3, low = p[B + i0 * 3] * c0 + p[B + i * 3] * c1 + p[B + (i + 1) * 3] * c2 + p[B + i3 * 3] * c3; r[k * 3 + e] = top + (low - top) * fy; }
      /* folds that are there in shape (`o.folds`): the cloth pushed out and in along its own face, more toward the hem */
      if (this.folds) { const a = (j * W + i) * 3, b = a + 3, c = a + W * 3, ax = p[b] - p[a], ay = p[b + 1] - p[a + 1], az = p[b + 2] - p[a + 2], dx = p[c] - p[a], dy = p[c + 1] - p[a + 1], dz = p[c + 2] - p[a + 2]; let nx = ay * dz - az * dy, ny = az * dx - ax * dz, nz = ax * dy - ay * dx; const l = Math.hypot(nx, ny, nz) || 1, v = y / (H - 1), d = this.foldD * Math.min(1, v * 1.6) * Math.cos(x / (W - 1) * Math.PI * 2 * this.folds + 0.6) / l; r[k * 3] += nx * d; r[k * 3 + 1] += ny * d; r[k * 3 + 2] += nz * d; }
    }
  }
  unfold(a, b, least, k) {
    const p = this.p, i = a * 3, j = b * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], d = Math.hypot(dx, dy, dz) || 1e-5; if (d >= least) return;
    const m = (least - d) / d * k * (a < W ? 1 : 0.5); p[j] += dx * m; p[j + 1] += dy * m; p[j + 2] += dz * m; if (a >= W) { p[i] -= dx * m; p[i + 1] -= dy * m; p[i + 2] -= dz * m; }
  }
  /* done with: its sheet, and whatever it wore of its own (a collar on the shoulders) */
  dispose() { this.mesh.parent?.remove(this.mesh); this.mesh.geometry.dispose(); if (this.collar) { this.collar.parent?.remove(this.collar); this.collar.geometry.dispose(); } }
  link(a, b, rest, firm) {
    const p = this.p, i = a * 3, j = b * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], d = Math.hypot(dx, dy, dz) || 1e-5, k = (d - rest) / d;
    if (a < W || firm) { p[j] -= dx * k; p[j + 1] -= dy * k; p[j + 2] -= dz * k; }
    else { const h = k * 0.5; p[i] += dx * h; p[i + 1] += dy * h; p[i + 2] += dz * h; p[j] -= dx * h; p[j + 1] -= dy * h; p[j + 2] -= dz * h; }
  }
  push(a, x, y, z, r) { const p = this.p, dx = p[a] - x, dy = p[a + 1] - y, dz = p[a + 2] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 < r * r) { const d = Math.sqrt(d2) || 1e-5, k = r / d; p[a] = x + dx * k; p[a + 1] = y + dy * k; p[a + 2] = z + dz * k; } }
}

/* A shroud (backlog 1.11; his note of 11 Dec on the gate's foe: "it needs flowing cloth material ... It should also float
   a few feet off of the ground"; and his C on #2645, 14 Dec, "Closer to the art: draw again": many more and longer
   strands, paler, the arms lost in them). Strands of the cloak's kind of cloth, each hung from a point on the body's
   bones, all in one mesh: a skirt of them all round the waist where legs would be, flaring as it falls; a ring over the shoulders;
   a long fall from the shoulders behind and another down the breast; a fringe from the back of the hood; and a row hung under
   each arm from the shoulder to the wrist, so the arms are lost in them. Each strand is two columns of points a few
   centimetres apart, tapering to a thread at its end, and each ends at its own length from a fixed list, so the same
   rags hang every time. It weighs a third of a cloak and is never still: a slow swell runs up through it, as through
   something hung in water, and it streams behind as it drifts. o.color is the cloth at the root, o.hem what it fades
   to at the ends, o.glow a faint light of its own (the art's wraith is pale light more than cloth). */
export class Shroud {
  constructor(rig, o = {}) {
    this.rig = rig; this.scale = rig.root.scale.x; this.sheets = []; this.ready = false; this.acc = 0; this.idle = 0; this.own = 0; this.was = new V3(); this.floor = undefined;
    const rest = rig.rest;
    /* a strand's root: a point on a bone (in the body's rest space) and the way across it, so its two columns lie side by side */
    const root = (b, x, y, z, tx, tz) => ({ b, at: [x, y, z], t: [tx, tz] });
    const ring = (b, n, y, rx, rz, a0 = 0, a1 = Math.PI * 2) => Array.from({ length: n }, (_, i) => { const a = a0 + ((i + 0.5) / n) * (a1 - a0); return root(b, Math.sin(a) * rx, y, -Math.cos(a) * rz, Math.cos(a), Math.sin(a)); });
    const row = (b, n, x0, x1, y, z, bow = 0) => Array.from({ length: n }, (_, i) => { const x = x0 + (x1 - x0) * (n > 1 ? i / (n - 1) : 0.5); return root(b, x, y - bow * x * x, z, 1, 0); });
    const arm = (sd) => {
      const sx = sd === 'R' ? 1 : -1, a = rest['arm' + sd], f = rest['fore' + sd], hd = rest['hand' + sd], out = [];
      for (let i = 0; i < 12; i++) {
        const u = i / 11, upper = u < 0.5, y = upper ? a.y - 0.04 + (f.y - a.y + 0.04) * (u * 2) : f.y + (hd.y + 0.03 - f.y) * ((u - 0.5) * 2);
        out.push(root(upper ? 'arm' + sd : 'fore' + sd, a.x + sx * (0.03 + 0.02 * (i % 2)), y, i % 2 ? 0.035 : -0.03, 0, 1));
      }
      return out;
    };
    const SHEETS = [
      { roots: ring('hips', 34, 1.02, 0.21, 0.17), H: 13, len: 1.6, w: 0.036, flare: 2.4 },
      { roots: ring('chest', 20, 1.45, 0.25, 0.17), H: 12, len: 1.3, w: 0.04, flare: 0.9 },
      { roots: row('chest', 12, -0.22, 0.22, 1.49, 0.12, 0.6), H: 14, len: 2.1, w: 0.04, flare: 0.6 },
      { roots: row('chest', 9, -0.15, 0.15, 1.38, -0.13, 0.9), H: 13, len: 1.75, w: 0.038, flare: 0.5 },
      { roots: ring('head', 12, rest.head.y + 0.07, 0.12, 0.12, Math.PI * 0.38, Math.PI * 1.62), H: 11, len: 1.4, w: 0.035, flare: 0.4 },
      { roots: arm('R'), H: 9, len: 1.2, w: 0.04 },
      { roots: arm('L'), H: 9, len: 1.2, w: 0.04 },
    ];
    const top = new THREE.Color(o.color || 0xd6d6d2), hem = new THREE.Color(o.hem || 0x8c9098), _c2 = new THREE.Color();
    let n = 0, m0 = 0; const idx = [], cols = [];
    for (const d of SHEETS) {
      const pins = [], W = d.roots.length * 2;
      for (const r of d.roots) for (const sgn of [-1, 1]) {
        const b = r.b, at = [r.at[0] + r.t[0] * sgn * d.w / 2, r.at[1], r.at[2] + r.t[1] * sgn * d.w / 2];
        pins.push({ b: rig.bones[b], at: new V3(at[0] - rest[b].x, at[1] - rest[b].y, at[2] - rest[b].z), out: new V3(r.at[0], 0, r.at[2]).normalize() });
      }
      const sh = { ...d, W, o: n, m0, pins };
      /* each strand's own length, from a fixed list: a seeded look, the same every time. The longest runs the whole
         length, the shortest a little over half */
      const span = Math.max(1, Math.floor((d.H - 1) * 0.45));
      sh.ends = d.roots.map((_, m) => d.H - 1 - (((m + m0) * 7 + 3) % span));
      for (let j = 0; j < d.H; j++) for (let i = 0; i < W; i++) {
        const m = i >> 1, f = Math.min(1, j / sh.ends[m]); _c2.copy(top).lerp(hem, Math.pow(f, 1.3));
        const shd = 0.86 + 0.14 * (((m + m0) * 5) % 4) / 3; cols.push(_c2.r * shd, _c2.g * shd, _c2.b * shd);
      }
      /* a quad only within a strand (between its two columns) and only above its end */
      for (let i = 0; i < W; i += 2) for (let j = 0; j < sh.ends[i >> 1]; j++) { const k = n + j * W + i; idx.push(k, k + W, k + 1, k + 1, k + W, k + W + 1); }
      this.sheets.push(sh); n += W * d.H; m0 += d.roots.length;
    }
    this.n = n; this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx);
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.mesh = new THREE.Mesh(g, lambert({ vertexColors: true, side: THREE.DoubleSide, emissive: new THREE.Color(o.glow || 0x000000) }, { key: 'cape' }));
    this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true;
  }
  pin(s, i, out) { const p = s.pins[i]; return out.copy(p.at).applyMatrix4(p.b.matrixWorld); }
  reset() {
    for (const s of this.sheets) for (let j = 0; j < s.H; j++) for (let i = 0; i < s.W; i++) {
      this.pin(s, i, _p); const k = (s.o + j * s.W + i) * 3; this.p[k] = this.q[k] = _p.x; this.p[k + 1] = this.q[k + 1] = _p.y - j * s.len / (s.H - 1) * this.scale; this.p[k + 2] = this.q[k + 2] = _p.z;
    }
    this.ready = true;
  }
  /* `far`: metres from the eye, or 1e9 for one it is not turned to (Session 3580). One Wraith's strands were 2 ms of
     every step wherever it stood, a hundred metres off as well, and the Old Gate's floor has four in reach: half a frame.
     Past `FAR.near` they are worked out on one step in `FAR.skip`, a ninetieth of a second of their time, and on the steps
     between carried along with the body as they lie: there they swell slowly, and a strand is under a pixel wide. It is one
     sum near and far, so nothing jumps as one comes near; a looser sum for the far ones threw them over the head */
  update(dt, t, far = 0) {
    if (!this.own) this.own = t;
    const p = this.p, q = this.q, sc = this.scale, b = this.rig.bones, s0 = this.sheets[0];
    this.pin(s0, 0, _p);
    if (!this.ready || Math.abs(p[0] - _p.x) + Math.abs(p[2] - _p.z) + Math.abs(p[1] - _p.y) > 3) { this.reset(); this.pin(s0, 0, _p); this.was.copy(_p); }
    _c.setFromMatrixPosition(b.chest.matrixWorld); _h.setFromMatrixPosition(b.hips.matrixWorld);
    if (far > FAR.near) {
      if (++this.idle < FAR.skip) {
        const dx = _p.x - this.was.x, dy = _p.y - this.was.y, dz = _p.z - this.was.z; this.was.copy(_p);   /* from where its pin was, not from the root: the body holds the roots off, 3 cm from their pins */
        if (dx || dy || dz) { for (let a = 0; a < p.length; a += 3) { p[a] += dx; p[a + 1] += dy; p[a + 2] += dz; q[a] += dx; q[a + 1] += dy; q[a + 2] += dz; } this.mesh.geometry.attributes.position.needsUpdate = true; }
        return;
      }
      dt = 1 / 90;
    }
    this.was.copy(_p); this.idle = 0; this.own += dt; t = this.own;   /* their swell goes by a clock of their own: by the game's, those stepped seldom were pushed four times too fast */
    this.acc = Math.min(this.acc + dt, 0.05);
    const e = b.hips.matrixWorld.elements; _n.set(e[8], e[9], e[10]).normalize(); _x.set(e[0], e[1], e[2]).normalize();
    if (this.acc < 1 / 90) { this.shape(); return; }
    /* where the roots are: the bones do not move while this runs, so they are asked once */
    for (const s of this.sheets) { const at = s.at0 || (s.at0 = new Float32Array(s.W * 3)); for (let i = 0; i < s.W; i++) { this.pin(s, i, _p); at[i * 3] = _p.x; at[i * 3 + 1] = _p.y; at[i * 3 + 2] = _p.z; } }
    const cx = _c.x, cy = _c.y + 0.05 * sc, cz = _c.z, cr = 0.2 * sc, hx = _h.x, hy = _h.y, hz = _h.z, hr = 0.21 * sc, gy = this.floor;
    while (this.acc >= 1 / 90) {
      const h = 1 / 90; this.acc -= h;
      for (const s of this.sheets) for (let j = 1; j < s.H; j++) for (let i = 0; i < s.W; i++) {
        const k = s.o + j * s.W + i, a = k * 3, m = s.m0 + (i >> 1), f = j / (s.H - 1);
        const vx = (p[a] - q[a]) * 0.985, vy = (p[a + 1] - q[a + 1]) * 0.985, vz = (p[a + 2] - q[a + 2]) * 0.985;
        q[a] = p[a]; q[a + 1] = p[a + 1]; q[a + 2] = p[a + 2];
        /* the swell: a slow wave up each strand, out from the body and round it, strongest at the ends. A strand's
           two columns share it, so the strand sways and does not twist */
        const ph = t * 1.7 - j * 0.55 + m * 2.3, sw = Math.sin(ph) * 2.4 * f, tw = Math.cos(ph * 0.8 + 1.3) * 1.9 * f;
        /* flaring out from the body's middle as it falls, as the art's tendrils spread over the floor */
        let fx = 0, fz = 0; if (s.flare) { const dx = p[a] - _h.x, dz = p[a + 2] - _h.z, dl = Math.hypot(dx, dz) || 1; fx = dx / dl * s.flare * f; fz = dz / dl * s.flare * f; }
        /* and it streams behind, as if the thing were always drifting forward through water (the body's back is +z) */
        p[a] += vx + (_n.x * (sw + 1.4 * f) + _x.x * tw + fx) * h * h; p[a + 1] += vy + (-4.2 + Math.sin(ph * 0.6) * 1.2 * f) * h * h; p[a + 2] += vz + (_n.z * (sw + 1.4 * f) + _x.z * tw + fz) * h * h;
      }
      for (let it = 0; it < 3; it++) {
        for (const s of this.sheets) {
          const rv = s.len / (s.H - 1) * sc, rw = s.w * sc, W = s.W, w3 = W * 3;
          p.set(s.at0, s.o * 3);
          for (let j = 1; j < s.H; j++) {
            const across = rw * (1 - 0.9 * j / (s.H - 1));
            for (let i = 0; i < W; i++) {
              const J = (s.o + j * W + i) * 3, I = J - w3, dx = p[J] - p[I], dy = p[J + 1] - p[I + 1], dz = p[J + 2] - p[I + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-5, k = (d - rv) / d;
              if (j === 1) { p[J] -= dx * k; p[J + 1] -= dy * k; p[J + 2] -= dz * k; }
              else { const u = k * 0.5; p[I] += dx * u; p[I + 1] += dy * u; p[I + 2] += dz * u; p[J] -= dx * u; p[J + 1] -= dy * u; p[J + 2] -= dz * u; }
              /* across a strand: its width, narrowing to a thread at the end */
              if (!(i & 1)) { const X = J + 3, ex = p[X] - p[J], ey = p[X + 1] - p[J + 1], ez = p[X + 2] - p[J + 2], l = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1e-5, u = (l - across) / l * 0.5; p[J] += ex * u; p[J + 1] += ey * u; p[J + 2] += ez * u; p[X] -= ex * u; p[X + 1] -= ey * u; p[X + 2] -= ez * u; }
            }
          }
        }
        // off the body: the chest and the hips (there are no legs)
        for (let a = 0, n = this.n * 3; a < n; a += 3) {
          let dx = p[a] - cx, dy = p[a + 1] - cy, dz = p[a + 2] - cz, d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < cr * cr) { const k = cr / (Math.sqrt(d2) || 1e-5); p[a] = cx + dx * k; p[a + 1] = cy + dy * k; p[a + 2] = cz + dz * k; }
          dx = p[a] - hx; dy = p[a + 1] - hy; dz = p[a + 2] - hz; d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < hr * hr) { const k = hr / (Math.sqrt(d2) || 1e-5); p[a] = hx + dx * k; p[a + 1] = hy + dy * k; p[a + 2] = hz + dz * k; }
          if (gy !== undefined && p[a + 1] < gy + 0.03) p[a + 1] = gy + 0.03;
        }
      }
    }
    this.shape();
  }
  shape() { const g = this.mesh.geometry; g.attributes.position.needsUpdate = true; g.computeVertexNormals(); }
}
/* metres from the eye past which a shroud's strands are worked out on only some steps, and one in how many */
export const FAR = { near: 40, skip: 3 };
Shroud.prototype.link = Cape.prototype.link; Shroud.prototype.push = Cape.prototype.push;
