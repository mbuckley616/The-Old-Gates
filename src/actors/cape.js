/* global THREE */
// A cloak: a small sheet of points hung from the shoulders, pulled by its own weight and the wind, kept off the body.
import { lambert, U } from '../render/shared.js';

export const mappedCloth = (map, cutout) => lambert({ vertexColors: true, side: THREE.DoubleSide, map, alphaTest: cutout ? 0.5 : 0 }, { key: cutout ? 'cape-cut' : 'cape-map' });
const V3 = THREE.Vector3;
const _pa = new V3(), _p = new V3(), _c = new V3(), _h = new V3(), _w = new V3(), _n = new V3(), _x = new V3(), _y = new V3();
const W = 6, H = 8, EASE = [0.76, 0.66, 0.56];   /* how near two rows (at an edge, within) and two columns either side of a third may come, as a share of the cloth between them */
/* SHED: how much more toward the back than out an arm sheds the cloth; MOVES: how much of that is a move and not a speed;
   SEWN: rows down over which the top of the sheet comes from its seam back to the points */
const SIDES = [['armL', 'foreL', 'handL'], ['armR', 'foreR', 'handR']], SHED = 2, MOVES = 0.9, SEWN = 1.4, FLAP = 34 /* metres a second a second at the hem, at the pace of flight */;
export class Cape {
  constructor(rig, o = {}) {
    this.rig = rig; this.len = o.length || 0.78; this.wide = o.width || 0.19; this.girth = 1 + (o.girth || 0) * 0.6; /* (how much wider than most the one is whom it hangs on: it is held off them by as much; Session 4102) */ this.n = W * H; this.scale = rig.root.scale.x;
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
    const cl = o.cloth || {}; this.fall = cl.fall === undefined ? 1 : cl.fall; this.keepK = cl.keep || 0; this.fallK = 1 / (this.fall || 1) * (1 - 0.35 * (cl.stiff || 0)); this.blow = cl.blow === undefined ? 1 : cl.blow; this.stiff = cl.stiff || 0;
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
      this.rp = rp; this.map = map; this.rn = n; this.RW = RW; this.RH = RH; this.col = new Float32Array(RW * H * 3); this.nor = new Float32Array(W * H * 3); this.sew = new Float32Array(RW * 3);
      /* `o.seam(u)`: where each fine column of it is sewn to what it hangs from, a pin like the others (Session 3701) */
      this.seam = o.seam ? Array.from({ length: RW }, (_, a) => o.seam(a / (RW - 1))) : null;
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
    // on the wind of a glide (actors/player.js), let go of and only hung from the shoulders, as it is afoot (his note of 27 Dec
    // 2026: "It just needs to flap around semi realistically"): `air` is how fast one goes, 1 at the pace of flight, and
    // `low`, 0 to 1, that one glides at all, when no point of it may stand far over its own shoulder pin (Session 3677)
    this.air = 0; this.low = 0; this.beat = 0;
    // what is slung over it, if anything: { at, dir } on the chest's axes (a two-hander across the back, actors/anim.js)
    this.under = null; this.blade = null;
    // 0 upright, 1 bent over from the hips (a bow; actors/duelist.js): the cloth lies on the back and falls behind the legs
    this.bent = 0;
    // 1 while one goes over in a roll: the cloth stays down the back, whichever way up the back is (Session 3815)
    this.tuck = 0;
  }
  /* a cloak that sits on the shoulders (`o.pins`; actors/cloaks.js): each column hangs from its own place under the
     yoke's edge, carried by the chest and, toward the arm, by the upper arm as well */
  on(q, out) { const b = this.rig.bones, r = this.rig.rest; out.set(q.p[0] - r.chest.x, q.p[1] - r.chest.y, q.p[2] - r.chest.z).applyMatrix4(b.chest.matrixWorld); if (q.w > 0) { const a = b[q.arm], ra = r[q.arm]; _pa.set(q.p[0] - ra.x, q.p[1] - ra.y, q.p[2] - ra.z).applyMatrix4(a.matrixWorld); out.lerp(_pa, q.w); } return out; }
  pin(i, out) {
    if (this.pins) return this.on(this.pins[i], out);
    const u = (i / (W - 1)) * 2 - 1; return out.set(u * this.wide, 0.2 - 0.035 * u * u, 0.128 - 0.07 * u * u).applyMatrix4(this.rig.bones.chest.matrixWorld); }
  reset() {
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { this.pin(i, _p); const k = (j * W + i) * 3; this.p[k] = this.q[k] = _p.x; this.p[k + 1] = this.q[k + 1] = _p.y - j * this.len / (H - 1) * this.scale; this.p[k + 2] = this.q[k + 2] = _p.z; }
    this.ready = true; this.pinned = false;
  }
  update(dt, t) {
    const p = this.p, q = this.q, sc = this.scale, b = this.rig.bones, air = this.air;
    /* a swimmer's cloak (rig.swim, 0 to 1, from actors/anim.js) floats: it is borne up to the top of the water (y 0), the
       water slows it, and it is kept behind the back as a glider's is. It had hung down through the lying body and come
       out in front of it (his note of 16 Dec: "cape almost always seems to drape in front of the player"). It was borne up
       with all its force under the top of the water and pulled down with all its weight over it, so a point lying at the
       top was thrown from one to the other each step and the cloth shivered (his note of 17 Dec, "a pulsing/stuttering
       ... around the cape while swimming in freestyle"): now the lift eases off as a point nears the top, as a float's does; and
       the rows by the shoulders are borne up less, or with the shoulders under water they were lifted past their own pins
       and stood up behind the head in a fold */
    const dp = this.rig.deep || 0 /* under the water it neither hangs nor floats up: it trails (Session 3614) */, sw = (this.rig.swim || 0) * (1 - dp), back = Math.max(this.low, sw, dp), keep = 0.975 - 0.045 * sw - 0.05 * dp - this.keepK, FALL = this.fall, BLOW0 = this.blow;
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
    const wind = U.uWind.value;
    // a glider's cloak lies over the back, and nothing of it over the trunk may come before the plane of the back: the body
    // pushes cloth out of itself by the nearest way, and under a lying body that was the front (his note of 9 Dec, Session
    // 3176), or, going backwards, the wind carries it there
    const e = b.chest.matrixWorld.elements; _n.set(e[8], e[9], e[10]).normalize(); _x.set(e[0], e[1], e[2]).normalize(); _y.set(e[4], e[5], e[6]).normalize();
    /* a blade slung across the back lies on the cloak and holds it down: the cloth for a hand's breadth either side of
       the blade's line is kept under the blade, and eases free beyond that. (His note of 10 Dec on the two-hander: laid
       flat, the blade was half sunk in a cloak that the body holds a hand's breadth off the back) */
    const un = this.under, ux = un ? un.dir[0] : 0, uy = un ? un.dir[1] : 0, ul = Math.hypot(ux, uy) || 1;
    /* lying on the back (a bed: game/rest.js), the cloak is under the body and lies along it toward the feet, flat on
       what the body lies on: 0 until the back is two thirds of the way down, 1 flat. Left to hang, it was drawn under
       the shoulders as they went down, pushed out by the chest the nearest way, which was past the head, and lay up
       over the pillow and out through the bed's head. The body's own push is let go by as much: the cloth is under it */
    const lie = this.low > 0.02 || sw > 0.02 ? 0 : Math.min(1, Math.max(0, (-_n.y - 0.62) / 0.3)), off = 1 - lie;
    const he = b.hips.matrixWorld.elements, hl = Math.hypot(he[8], he[10]) || 1, hbx = he[8] / hl, hbz = he[10] / hl;   /* straight back from the hips, level */
    /* one that sits on the shoulders is kept off the arms too, all along them: shoulder, elbow, hand, as two lengths with
       a thickness at each end (it was four balls, and the forearm between two of them came through; Session 3701) */
    const BL = this.pins ? this.blade : null;
    let AR = null; if (this.pins) { AR = this.ar || (this.ar = new Float32Array(18)); let n = 0; for (const sd of SIDES) { _w.setFromMatrixPosition(b[sd[0]].matrixWorld); _pa.setFromMatrixPosition(b[sd[1]].matrixWorld); _p.setFromMatrixPosition(b[sd[2]].matrixWorld); AR[n++] = _w.x; AR[n++] = _w.y; AR[n++] = _w.z; AR[n++] = _pa.x; AR[n++] = _pa.y; AR[n++] = _pa.z; AR[n++] = _p.x; AR[n++] = _p.y - 0.05 * sc; AR[n++] = _p.z; } }
    const flat = Math.min(1, Math.max(0, (_n.y - 0.35) / 0.4));   /* laid out in flight, where it may lift off the back and not reach the head */
    const side0 = 0.2 + 0.22 * (1 - flat) * this.low;   /* how far out from the spine the back holds it: farther for one upright on the air */
    const up = Math.min(1, Math.max(0, (_y.y - 0.4) / 0.3));   /* how upright the body is, 0 bent right over to 1 */
    for (let st = 0; st < steps; st++) {
      /* a step's length may differ from the last frame's: what the cloth carries on from its last step is scaled to it,
         and the water's and the air's slowing is by the time, not by the step */
      const h = span / steps, f = (st + 1) / steps, rk = h / (this.hPrev || h), kp = Math.pow(keep, h * 90) * rk; this.hPrev = h; const gust = (0.5 + 0.5 * Math.sin(t * 2.3 + p[0] * 0.7)) * wind.z;
      /* the slap of it at speed: a wave running down it from the shoulders, quicker and harder the faster one goes, one side
         a little before the other, now stronger, now weaker. Out from the back mostly, and a little across */
      const bt = this.beat += h * (4 + 8.5 * air), F = air > 0.02 ? FLAP * Math.pow(Math.min(air, 1.7), 1.6) * this.fallK * (0.72 + 0.28 * Math.sin(bt * 0.23) + 0.2 * Math.sin(bt * 0.61 + 1)) * h * h : 0;
      for (let k = W; k < this.n; k++) {
        const a = k * 3, vx = (p[a] - q[a]) * kp, vy = (p[a + 1] - q[a + 1]) * kp, vz = (p[a + 2] - q[a + 2]) * kp;
        q[a] = p[a]; q[a + 1] = p[a + 1]; q[a + 2] = p[a + 2];
        const fl = Math.sin(t * 5 + k * 1.3) * 0.5; const BLOW = this.pins ? BLOW0 * Math.pow((k / W | 0) / (H - 1), 2) : BLOW0;   /* (a cloak on the shoulders lifts at its hem; it does not go sideways from the neck) */
        p[a] += vx + (wind.x * gust * 3.2 + fl * wind.y * gust) * BLOW * h * h; p[a + 1] += vy + (-13 * FALL * (1 - sw) * (1 - 0.93 * dp) + sw * Math.min(16 * Math.min(1, k / (W * H * 0.45)), Math.max(-9, (0.02 - p[a + 1]) * 320))) * h * h; p[a + 2] += vz + (wind.y * gust * 3.2 - fl * wind.x * gust) * BLOW * h * h;
        if (F) { const j = k / W | 0, i = k % W, v = j / (H - 1), g = F * v * (0.4 + 0.6 * v), o = g * Math.sin(bt - j * 0.95 + i * 0.55), x = g * 0.35 * Math.sin(bt * 0.7 - j * 0.6 + 2); p[a] += _n.x * o + _x.x * x; p[a + 1] += _n.y * o + _x.y * x; p[a + 2] += _n.z * o + _x.z * x; }
      }
      for (let it = 0; it < 3; it++) {
        for (let i = 0; i < W * 3; i++) p[i] = pp[i] + (pc[i] - pp[i]) * f;
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
          const k = j * W + i;
          if (j > 0) this.link(k - W, k, rv, j === 1);
          if (i > 0 && j > 0) this.link(k - 1, k, rh * (1 + j * FLARE), false);
          /* stiff stuff does not fold: a point is kept nearly two rows from the one two rows up */
          if (this.stiff && j > 1) this.unfold(k - 2 * W, k, rv * 2 * (0.9 + 0.09 * this.stiff), this.stiff);
          /* and no cloth doubles back on itself between one row, or one column, and the next but one: it may turn a
             corner and hang in pleats as it likes, and only the last of the turn is refused, most firmly at its two free
             edges, which had nothing beside them to hold them and came out in teeth (Session 3701) */
          if (this.pins) { const e = i === 0 || i === W - 1; if (j > 1) this.unfold(k - 2 * W, k, rv * 2 * (e ? EASE[0] : EASE[1]), e ? 0.7 : 0.5); if (i > 1 && j > 0) this.unfold(k - 2, k, rh * (1 + j * FLARE) * 2 * EASE[2], 0.5); }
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
          const cut = ((un && un.cut || 0.085) + 0.215 * (this.girth - 1)) * w * sc;
          if (BL && a >= W * 2) for (let s = 0; s < 12; s += 3) this.push(a, BL[s], BL[s + 1], BL[s + 2], 0.085 * sc);   /* (a sword at the hip: the cloth lies off it, not through it) */
          if (AR && off > 0.01) for (let s = 0; s < 18; s += 9) { this.shun(a, AR, s, 0.1 * sc * off, 0.078 * sc * off); this.shun(a, AR, s + 3, 0.078 * sc * off, 0.13 * sc * off); }   /* (and the hands, with what they hold: a lowered sword hangs outside the cloth) */
          if (off > 0.01) { this.push(a, _c.x, _c.y + 0.08 * sc, _c.z, (0.2 * sc - cut) * off); this.push(a, _h.x, _h.y + 0.02 * sc, _h.z, (0.215 * sc * this.girth - cut) * off); this.push(a, _h.x, _h.y - 0.3 * sc, _h.z, (0.2 * sc * this.girth - cut) * off); }
          if (lie > 0) {
            /* its place lying: as far down the spine from its own pin as its row is, on the ground */
            const c = (k % W) * 3, d = Math.floor(k / W) * rv, m = lie * 0.5, gy = this.floor === undefined ? -1e9 : this.floor + 0.03;
            const tx = pc[c] - _y.x * d, ty = Math.max(gy, pc[c + 1] - _y.y * d - 0.02), tz = pc[c + 2] - _y.z * d;
            const mx = (tx - p[a]) * m, my = (ty - p[a + 1]) * m, mz = (tz - p[a + 2]) * m; p[a] += mx; p[a + 1] += my; p[a + 2] += mz; q[a] += mx; q[a + 1] += my; q[a + 2] += mz;
          }
          if (back > 0.02) {
            const dx = p[a] - _c.x, dy = p[a + 1] - _c.y, dz = p[a + 2] - _c.z, u = Math.min(1, Math.max(0, (Math.abs(dx * _x.x + dy * _x.y + dz * _x.z) / sc - side0) / 0.14));
            const need = (0.12 * sc - (dx * _n.x + dy * _n.y + dz * _n.z)) * back * (1 - u * u * (3 - 2 * u));
            /* a glider's is brought back a little at a time and with no speed of its own: all at once, a hem that the wind of a
               drift backwards had carried round the side was behind again in one frame */
            if (need > 0) { const m = this.low > 0.02 ? Math.min(need, 0.03 + need * 0.3) : need, e = this.low > 0.02 ? 0.8 : 0; p[a] += _n.x * m; p[a + 1] += _n.y * m; p[a + 2] += _n.z * m; if (e) { q[a] += _n.x * m * e; q[a + 1] += _n.y * m * e; q[a + 2] += _n.z * m * e; } }
          }
          /* nor does it stand up behind the head of one who stands: a hand's breadth over its own shoulder is as high as it flies (Session 3701) */
          if (this.pins && up > 0) { const over = p[a + 1] - pc[(k % W) * 3 + 1] - 0.09 * sc; if (over > 0) { const m = over * up * 0.5; p[a + 1] -= m; q[a + 1] -= m * 0.5; } }
          if (this.low > 0.02) { const over = p[a + 1] - pc[(k % W) * 3 + 1] - (0.03 + 0.3 * flat * (k / W | 0) / (H - 1)) * sc; if (over > 0) p[a + 1] -= over * 0.6 * this.low; }
          /* head over heels, the cloth is measured by the body and not by the world: none of it past the shoulders toward the head, nor
             round before them. Left to its weight it fell over the head as the head went under (Session 3815) */
          if (this.tuck > 0.02) {
            const c = (k % W) * 3, over = (p[a] - pc[c]) * _y.x + (p[a + 1] - pc[c + 1]) * _y.y + (p[a + 2] - pc[c + 2]) * _y.z - 0.04 * sc; if (over > 0) { const m = over * this.tuck; p[a] -= _y.x * m; p[a + 1] -= _y.y * m; p[a + 2] -= _y.z * m; }
            const fore = 0.06 * sc - ((p[a] - _c.x) * _n.x + (p[a + 1] - _c.y) * _n.y + (p[a + 2] - _c.z) * _n.z); if (fore > 0) { const m = fore * this.tuck * 0.5; p[a] += _n.x * m; p[a + 1] += _n.y * m; p[a + 2] += _n.z * m; }
          }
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
    const most = this.len * sc * 1.25;
    for (let k = W; k < this.n; k++) {
      const a = k * 3, c = (k % W) * 3, dx = p[a] - pc[c], dy = p[a + 1] - pc[c + 1], dz = p[a + 2] - pc[c + 2], d = Math.hypot(dx, dy, dz), lim = most * Math.floor(k / W) / (H - 1) + 0.05;
      if (!(d <= lim)) { const m = d > 0 ? lim / d : 0; p[a] = q[a] = pc[c] + (d > 0 ? dx * m : 0); p[a + 1] = q[a + 1] = pc[c + 1] + (d > 0 ? dy * m : -lim); p[a + 2] = q[a + 2] = pc[c + 2] + (d > 0 ? dz * m : 0); }
    }
    pp.set(pc);
    if (this.rp) this.lay();
    const g = this.mesh.geometry; g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  }
  /* the finer sheet, laid through the points: across, a curve through four columns (the cloth goes round a body, and six
     flat panels showed); down, a curve through four rows (straight between two, each row was a crease across it and a
     turned edge a tooth; Session 3701). The curves across are worked out once a row for each fine column */
  lay() {
    const p = this.p, r = this.rp, m = this.map, RW = this.RW, C = this.col, N = this.nor, w3 = RW * 3;
    for (let a = 0; a < RW; a++) {
      const x = m[a * 2], i = Math.min(W - 2, x | 0), f = x - i, t2 = f * f, t3 = t2 * f, c0 = -0.5 * t3 + t2 - 0.5 * f, c1 = 1.5 * t3 - 2.5 * t2 + 1, c2 = -1.5 * t3 + 2 * t2 + 0.5 * f, c3 = 0.5 * t3 - 0.5 * t2, i0 = Math.max(0, i - 1) * 3, i1 = i * 3, i2 = i1 + 3, i3 = Math.min(W - 1, i + 2) * 3;
      for (let j = 0; j < H; j++) { const A = j * W * 3, o = (j * RW + a) * 3; for (let e = 0; e < 3; e++) C[o + e] = p[A + i0 + e] * c0 + p[A + i1 + e] * c1 + p[A + i2 + e] * c2 + p[A + i3 + e] * c3; }
    }
    /* bunched under a raised arm, two rows of points make a horn that cloth would round off: the drawn line down each
       column goes part of the way to the middle of its neighbours, all of it at the two free edges and hardly any in between, where
       the cloth lies on the legs */
    for (let a = 0; a < RW; a++) {
      const u = a / (RW - 1) * 2 - 1, e = 0.1 + 0.9 * u * u * u * u;
      for (let c = 0; c < 3; c++) { let was = C[a * 3 + c]; for (let j = 1; j < H - 1; j++) { const o = (j * RW + a) * 3 + c, v = C[o]; C[o] += ((was + C[o + w3]) / 2 - v) * 0.6 * e; was = v; } }
    }
    /* sewn to the yoke all along its top: the curve through six pins is not the yoke's own edge, and between two of them it
       stood up to 5 cm off it, and the shirt showed through (Session 3701). Row by row the rest comes back to the points */
    const S = this.seam, D = this.sew; if (S) for (let a = 0; a < RW; a++) { this.on(S[a], _p); D[a * 3] = _p.x - C[a * 3]; D[a * 3 + 1] = _p.y - C[a * 3 + 1]; D[a * 3 + 2] = _p.z - C[a * 3 + 2]; }
    /* which way the cloth faces at each of the points, for its folds: one a panel, they broke at every panel's edge */
    if (this.folds) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const a = (j * W + Math.max(0, i - 1)) * 3, b = (j * W + Math.min(W - 1, i + 1)) * 3, c = (Math.max(0, j - 1) * W + i) * 3, d = (Math.min(H - 1, j + 1) * W + i) * 3, o = (j * W + i) * 3;
      const ax = p[b] - p[a], ay = p[b + 1] - p[a + 1], az = p[b + 2] - p[a + 2], dx = p[d] - p[c], dy = p[d + 1] - p[c + 1], dz = p[d + 2] - p[c + 2], nx = ay * dz - az * dy, ny = az * dx - ax * dz, nz = ax * dy - ay * dx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; N[o] = nx / l; N[o + 1] = ny / l; N[o + 2] = nz / l;
    }
    for (let k = 0, a = 0; k < this.rn; k++, a = a === RW - 1 ? 0 : a + 1) {
      const x = m[k * 2], y = m[k * 2 + 1], j = Math.min(H - 2, y | 0), f = y - j, t2 = f * f, t3 = t2 * f, c0 = -0.5 * t3 + t2 - 0.5 * f, c1 = 1.5 * t3 - 2.5 * t2 + 1, c2 = -1.5 * t3 + 2 * t2 + 0.5 * f, c3 = 0.5 * t3 - 0.5 * t2, o = (j * RW + a) * 3, o0 = j ? o - w3 : o, o3 = j < H - 2 ? o + 2 * w3 : o + w3, q = k * 3;
      for (let e = 0; e < 3; e++) r[q + e] = C[o0 + e] * c0 + C[o + e] * c1 + C[o + w3 + e] * c2 + C[o3 + e] * c3;
      if (S && y < SEWN) { const g = 1 - y / SEWN, h = g * g; r[q] += D[a * 3] * h; r[q + 1] += D[a * 3 + 1] * h; r[q + 2] += D[a * 3 + 2] * h; }
      /* folds that are there in shape (`o.folds`): the cloth pushed out and in along its own face, more toward the hem */
      if (this.folds) { const i = Math.min(W - 2, x | 0), g = x - i, A = (j * W + i) * 3, B = A + W * 3, d = this.foldD * Math.min(1, y / (H - 1) * 1.6) * Math.cos(x / (W - 1) * Math.PI * 2 * this.folds + 0.6), g0 = (1 - g) * (1 - f) * d, g1 = g * (1 - f) * d, g2 = (1 - g) * f * d, g3 = g * f * d; for (let e = 0; e < 3; e++) r[q + e] += N[A + e] * g0 + N[A + 3 + e] * g1 + N[B + e] * g2 + N[B + 3 + e] * g3; }
    }
  }
  unfold(a, b, least, k) {
    const p = this.p, i = a * 3, j = b * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-5; if (d >= least) return;
    const m = (least - d) / d * k * (a < W ? 1 : 0.5); p[j] += dx * m; p[j + 1] += dy * m; p[j + 2] += dz * m; if (a >= W) { p[i] -= dx * m; p[i + 1] -= dy * m; p[i + 2] -= dz * m; }
  }
  /* done with: its sheet, and whatever it wore of its own (a collar on the shoulders) */
  dispose() { this.mesh.parent?.remove(this.mesh); this.mesh.geometry.dispose(); if (this.collar) { this.collar.parent?.remove(this.collar); this.collar.geometry.dispose(); } }
  link(a, b, rest, firm) {
    const p = this.p, i = a * 3, j = b * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-5, k = (d - rest) / d;
    if (a < W || firm) { p[j] -= dx * k; p[j + 1] -= dy * k; p[j + 2] -= dz * k; }
    else { const h = k * 0.5; p[i] += dx * h; p[i + 1] += dy * h; p[i + 2] += dz * h; p[j] -= dx * h; p[j + 1] -= dy * h; p[j + 2] -= dz * h; }
  }
  /* off a length of the arm, from A[s] to the point after it, r0 thick at the one end and r1 at the other */
  shun(a, A, s, r0, r1) {
    const p = this.p, ex = A[s + 3] - A[s], ey = A[s + 4] - A[s + 1], ez = A[s + 5] - A[s + 2]; let dx = p[a] - A[s], dy = p[a + 1] - A[s + 1], dz = p[a + 2] - A[s + 2];
    const u = Math.min(1, Math.max(0, (dx * ex + dy * ey + dz * ez) / (ex * ex + ey * ey + ez * ez + 1e-9))), r = r0 + (r1 - r0) * u; dx -= ex * u; dy -= ey * u; dz -= ez * u; const d2 = dx * dx + dy * dy + dz * dz; if (d2 >= r * r) return;
    /* it is shed toward the back, not by the nearest way: that was up and over a raised arm as often as not, and there it hung */
    const g = SHED * (r - Math.sqrt(d2)), nx = dx + _n.x * g, ny = dy + _n.y * g, nz = dz + _n.z * g, k = r / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1e-5), mx = nx * k - dx, my = ny * k - dy, mz = nz * k - dz, q = this.q, e = MOVES;
    p[a] += mx; p[a + 1] += my; p[a + 2] += mz; q[a] += mx * e; q[a + 1] += my * e; q[a + 2] += mz * e;   /* moved aside, and little of it as speed: a swung arm threw the whole cloak over the head */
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
