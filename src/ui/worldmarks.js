/* global THREE */
// The marks in the world, and the signs over doors that open (Session 3977; Michael, 28 Dec 2026: "quest markers visible in the world (over doors, objects,
// people, areas of where to find something, etc., with the option to toggle them off) would be a very very welcome addition", and of the towns, "It's really hard
// to know what doors are actually portals to new spaces, vs which are just for show"). What is marked, and where, is game/questmarks.js's list and nothing of this
// file's: this only draws it.
//   A MARK      a thin lozenge of old gold with what it is on cut in it: a head, an arch for a door, a star for a thing, a chevron for the way on. It hangs over the
//               head, the lintel or the thing, breathes a little, and goes with whoever walks. The one you follow is bright and larger; the others small and dull.
//               How far it is, in metres, from `FAR` on; what it is, in words, while you look at it. Behind a wall it is fainter, and never gone.
//   OF THE MAIN QUEST, the lozenge stands in a second and both are lapis (`STORY`, game/questmarks.js): followed or not, and told by its shape as well as its colour.
//   NEW WORK    a small round seal with a nail struck in it, old gold, over whoever has something to ask that you have not taken (`offers`, the same file; Session
//               4144): from about 25 metres, never behind a wall, three at most, their name while you look at them. The main quest's own seal is double, and lapis.
//   AN AREA     has no mark once you are in it, and nothing at any time says where in it: the finding is the quest. From outside the mark stands on the nearest of its
//               edge, and as you come up to that the ground is lit softly along it (`edge`: one mesh, a stretch of the ring about you).
//   A SIGN      a small pale arch over a door that can be gone in at, from `NEAR` metres, with what is behind it said from `CLOSE`. Never through a wall, and
//               not where a mark is already. Which doors those are is asked of the doors themselves (`G.at.spots`, and the vale's that swing), so a new room needs nothing.
//   NOTHING     of either in a talk, a fight, a held scene, under a page, or off the edge of the screen, where the compass has it.
//   The settings are `quests` and `doors` (ui/panels.js), both on as they come. Off, the world is clean; the compass and the maps go on as they did.
// It is drawn as the page's own elements, so night, haze and the bloom do nothing to it, and what is not in view costs a sum. First guesses, every number.
import { G } from '../game/ctx.js';
import { marks, offers, REACH } from '../game/questmarks.js';
import { heightAt } from '../world/land.js';
import { Zones } from '../world/collide.js';
import { clamp, smooth } from '../core/util.js';
import { Anchors } from './anchors.js';

const FAR = 14, NEAR = 14, CLOSE = 5.5, MOST = 6, NEW = 3, SIGNS = 6, LOOKS = 0.09 /* faced: within this of the screen's middle across, of its width */, FAINT = 0.55;
const OVER = { person: 2.32, door: 3.05, thing: 1.45, way: 3.2, area: 2.6 };
/* drawn twice, dark under gold, so that it is read on snow and on the night alike */
const CUT = {
  person: '<circle cx="0" cy="-2.6" r="2.3"/><path d="M-4.4 5.2Q0 -1.2 4.4 5.2"/>', door: '<path d="M-3.7 5V-1.2A3.7 3.7 0 0 1 3.7 -1.2V5"/>', thing: '<path d="M0 -5.4L1.3 -1.3 5.2 0 1.3 1.3 0 5.4 -1.3 1.3 -5.2 0 -1.3 -1.3Z"/>',
  way: '<path d="M-4.4 1.8L0 -3.2 4.4 1.8M-4.4 6L0 1 4.4 6"/>', area: '<circle cx="0" cy="0" r="4.4" stroke-dasharray="2.6 2"/>',
};
const FRAME = '<path d="M0 -17L10.5 0 0 17 -10.5 0Z"/>', two = (d) => `<g class="u">${d}</g><g class="o">${d}</g>`;
const TWICE = '<path d="M0 -23.5L14.6 0 0 23.5 -14.6 0Z"/>';   /* (the main quest's: a lozenge about the lozenge) */
const glyph = (on, story) => `<svg viewBox="-14 -20 28 48"><path class="f" d="${story ? 'M0 -23.5L14.6 0 0 23.5 -14.6 0Z' : 'M0 -17L10.5 0 0 17 -10.5 0Z'}"/>${two(FRAME + (story ? TWICE : '<path d="M0 19.5V26"/>'))}${two(CUT[on] || CUT.thing)}</svg>`;
const SEAL = (story) => `<svg viewBox="-14 -20 28 48"><circle class="f" cx="0" cy="2" r="${story ? 15 : 11}"/>${two('<circle cx="0" cy="2" r="11"/>' + (story ? '<circle cx="0" cy="2" r="15"/>' : ''))}<g class="u n"><path d="M0 -4V3.4M0 7.6V7.7"/></g><g class="o n"><path d="M0 -4V3.4M0 7.6V7.7"/></g></svg>`;
const ARCH = `<svg viewBox="-9 -11 18 20"><path class="f" d="M-5.6 7V-1.4A5.6 5.6 0 0 1 5.6 -1.4V7Z"/>${two('<path d="M-5.6 7V-1.4A5.6 5.6 0 0 1 5.6 -1.4V7"/><path d="M-2.2 7V-0.4A2.2 2.2 0 0 1 2.2 -0.4V7"/>')}</svg>`;

const _v = new THREE.Vector3(), _e = new THREE.Vector3(), el = (cls, inside) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = inside; return e; };
const set = (e, k, v) => { if (e['_' + k] !== v) { e['_' + k] = v; e.style[k] = v; } }, txt = (e, v) => { if (e._t !== v) { e._t = v; e.textContent = v; } };
const on = (k) => !(G.settings && G.settings[k] === false);

/* the height of the ground at a point no height is given for */
function footOf(m) {
  const Z = Zones[m.zone]; if (!Z) return 0; const p = G.player.pos, near = Math.hypot(m.x - p.x, m.z - p.z) < 60;
  if (!Z.open) return near ? Z.groundAt(m.x, m.z, p.y + 2.2) : p.y; const h = Math.max(heightAt(m.x, m.z), 0); return near && m.on !== 'area' ? Math.max(h, Z.groundAt(m.x, m.z, h + 1.6)) : h;
}
/* is there a wall or a hill between the eye and a point? The land alone from a way off, since a ray is walked step by step */
function behind(x, y, z, c = G.camera.position) {
  const Z = Zones[G.zone], d = Math.hypot(x - c.x, y - c.y, z - c.z); if (!Z) return false; if (d < 70) return !Z.sight(c.x, c.y, c.z, x, y, z, 0.5);
  if (!Z.open) return true; for (let i = 1; i < 24; i++) { const k = i / 24, X = c.x + (x - c.x) * k, W = c.z + (z - c.z) * k; if (heightAt(X, W) > c.y + (y - c.y) * k) return true; } return false;
}

/* a room's door is kept as the place one stands at before it: the leaf itself is behind that, as far as the first solid thing, and what hangs over it hangs there */
const leaves = new Map();
function leafOf(room, x, y, z) {
  let l = leaves.get(room); if (l && l.x0 === x && l.z0 === z) return l; const d = G.rooms && G.rooms[room] && G.rooms[room].door, Z = Zones[G.zone]; l = { x0: x, z0: z, x, z };
  if (d && d.yaw !== undefined && y !== undefined && Z && Math.hypot(d.x - x, d.z - z) < 1) { const s = Math.sin(d.yaw), c = Math.cos(d.yaw), k = Math.max(0, Math.min(3, Z.ray(x, y + 1.3, z, s, 0, c, 3.4, 0.15)) - 0.3); l.x = x + s * k; l.z = z + c * k; } leaves.set(room, l); return l;
}

/* ---- the doors one can go in at */
const HOUSE = { forge: 'The forge', inn: 'The inn', edna: 'Edna’s house', oratory: 'The oratory' }, WONT = /^(Locked|Hold|Lift|$)/;
const named = (l) => l.replace(/^Go in(?: at the window)?: /, '').replace(/^Climb (?:in|down): /, '').replace(/^Enter /, '').replace(/^the /, 'The ');
function doorsNear(p, out) {
  out.length = 0; if (!G.at) return out;
  for (const s of G.at.spots) {
    if (s.zone !== G.zone || !(s.door || s.act === 'enter' || s.act === 'leave')) continue; const d = Math.hypot(s.x - p.x, s.z - p.z); if (d > NEAR + 2 || (s.y !== undefined && Math.abs(s.y - p.y) > 4.5) || (s.when && !s.when()) || WONT.test(s.label || '')) continue;
    const l = s.id.endsWith(':in') ? leafOf(s.id.slice(0, -3), s.x, s.y, s.z) : s; out.push({ id: s.id, x: l.x, y: s.y, z: l.z, words: named(s.label) });
  }
  if (G.zone === 'vale' && !G.burned && G.builtOf && G.builtOf.vale) for (const o of G.builtOf.vale.doors) { if (o.barred || Math.hypot(o.x - p.x, o.z - p.z) > NEAR + 2 || (o.y != null && Math.abs(o.y - p.y) > 2)) continue; out.push({ id: 'swing:' + o.id, x: o.x, y: o.y ?? undefined, z: o.z, words: HOUSE[o.id] || '', leaf: o }); }
  return out;
}

/* ---- an area's edge on the ground: a low soft strip, `HALF` metres of it either way of where you come up to it */
const HALF = 30, SEG = 60, SHOWN = 26;
const edge = {
  m: null, at: '',
  make() {
    const g = new THREE.BufferGeometry(), n = (SEG + 1) * 5, a = new Float32Array(n), idx = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aA', new THREE.BufferAttribute(a, 1));
    for (let i = 0; i <= SEG; i++) { const e = Math.min(1, (1 - Math.abs(i / SEG * 2 - 1)) * 2.2); a[i * 5 + 1] = 0.55 * e; a[i * 5 + 2] = e; a[i * 5 + 3] = 0.6 * e; if (i < SEG) for (let j = 0; j < 4; j++) { const q = i * 5 + j; idx.push(q, q + 1, q + 5, q + 1, q + 6, q + 5); } } g.setIndex(idx);
    const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 }, uT: { value: 0 } },
      vertexShader: 'attribute float aA; varying float vA; varying vec3 vP;\n#include <common>\n#include <logdepthbuf_pars_vertex>\nvoid main(){ vA = aA; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n#include <logdepthbuf_vertex>\n}',
      fragmentShader: 'uniform float uK, uT; varying float vA; varying vec3 vP;\n#include <common>\n#include <logdepthbuf_pars_fragment>\nvoid main(){\n#include <logdepthbuf_fragment>\n float w = 0.82 + 0.18 * sin(vP.x * 0.35 + vP.z * 0.27 + uT * 0.8); float a = max(vA, 0.0); gl_FragColor = vec4(vec3(1.0, 0.72, 0.34) * a * a * w * uK, 1.0); }' });
    this.m = new THREE.Mesh(g, mat); this.m.name = 'questmarks:edge'; this.m.frustumCulled = false; this.m.renderOrder = 6; G.scene.add(this.m);
  },
  lay(m, th) {
    const P = this.m.geometry.attributes.position, step = HALF * 2 / m.r / SEG, Z = Zones[m.zone], rows = [[-3.4, 0.05], [-1.2, 0.26], [0, 0.42], [1.0, 0.26], [2.6, 0.05]];   /* (raised as the grass is, or it hides it) */
    for (let i = 0; i <= SEG; i++) { const t = th + (i - SEG / 2) * step, s = Math.sin(t), c = Math.cos(t); for (let j = 0; j < 5; j++) { const r = m.r + rows[j][0], x = m.x + s * r, z = m.z + c * r, h = Z.open ? Math.max(heightAt(x, z), 0) : Z.groundAt(x, z, G.player.pos.y + 2); P.setXYZ(i * 5 + j, x, h + rows[j][1], z); } } P.needsUpdate = true;
  },
  draw(m, dt) {
    let k = 0; const p = G.player.pos;
    if (m) { const dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz) - m.r; k = smooth(SHOWN, 6, d) * smooth(-14, -4, d);   /* seen as it is come up to, and let go once it is behind you */
      if (k > 0) { if (!this.m) this.make(); const g = 6 / m.r, th = Math.round(Math.atan2(dx, dz) / g) * g, at = [m.key, m.x | 0, m.z | 0, m.r, th.toFixed(4)].join(); if (at !== this.at) { this.at = at; this.lay(m, th); } } }
    if (!this.m) return; const U = this.m.material.uniforms, day = G.sky ? clamp(Math.sin((G.sky.hour - 6) / 12 * Math.PI) * 2, 0, 1) : 0; U.uT.value = G.t; U.uK.value += (k * (0.07 + 0.5 * day) - U.uK.value) * Math.min(1, dt * 5); this.m.visible = U.uK.value > 0.002;
  },
};

export const WorldMarks = {
  root: null, rows: [], news: [], signs: [], doors: [], told: new Map(), t: 0, turn: 0, k: 0,
  make() {
    this.root = el('wmarks', ''); G.hud.root.prepend(this.root);
    for (let i = 0; i < MOST; i++) { const e = el('wmark', '<i></i><b></b><span></span>'); this.root.append(e); this.rows.push({ e, g: e.children[0], d: e.children[1], w: e.children[2], a: 0, on: '' }); }
    for (let i = 0; i < NEW; i++) { const e = el('wmark new', '<i></i><span></span>'); this.root.append(e); this.news.push({ e, g: e.children[0], w: e.children[1], a: 0, id: '' }); }
    for (let i = 0; i < SIGNS; i++) { const e = el('wsign', `<i>${ARCH}</i><span></span>`); this.root.append(e); this.signs.push({ e, w: e.children[1], a: 0, id: '' }); }
  },
  /* whether anything is to be seen of either just now */
  quiet() { const p = G.player; return !G.started || G.cinematic || G.opening || G.talking || G.paused || G.panelOpen || !p || p.dead || p.rapt || !G.control || !!(G.Hush && G.Hush.live) || !!(G.rest && G.rest.on) || G.enemyNear(); },
  /* seen from here, told a few times a second and one thing a frame */
  hid(key, x, y, z, own) { let t = this.told.get(key); if (!t) this.told.set(key, t = { at: -9, v: false }); if (this.may && (G.t - t.at > 0.22 || G.t < t.at)) { this.may = false; t.at = G.t; t.v = behind(x, y, z) && !(own && !behind(x, y, z, own)); } return t.v; },
  update(dt, list) {
    if (!this.root) { if (!G.started) return; this.make(); }
    const p = G.player, cam = G.camera, still = this.quiet(), Q = on('quests'), D = on('doors'); this.k = clamp(this.k + (still ? -dt / 0.25 : dt / 0.5), 0, 1); this.may = true; if (this.told.size > 60) this.told.clear();
    if (!this.k) { set(this.root, 'opacity', '0'); edge.draw(null, dt); for (const r of this.rows) r.a = 0; for (const r of this.news) r.a = 0; for (const s of this.signs) s.a = 0; return; }
    set(this.root, 'opacity', this.k.toFixed(2)); const W = innerWidth, H = innerHeight; let n = 0, ring = null, rd = 1e9; const at = [];
    if (Q) for (const m of list = list || marks()) {
      if (n >= MOST) break; let x = m.x, z = m.z, y = m.y; const dx = p.pos.x - x, dz = p.pos.z - z, far = Math.hypot(dx, dz); let d = far, a = 1;
      if (m.on === 'area') { d = far - m.r; if (Math.abs(d) < rd) { rd = Math.abs(d); ring = m; } if (d < 3) continue; x += dx / far * m.r; z += dz / far * m.r; y = undefined; a = smooth(4, 14, d); }
      else if (at.some((q) => Math.hypot(q.x - x, q.z - z) < 1.5)) continue; else at.push({ x, z, door: m.on === 'door' });
      if (m.on === 'door' && m.room) { const l = leafOf(m.room, x, y, z); x = l.x; z = l.z; } if (m.body) { x = m.body.pos.x; z = m.body.pos.z; y = m.body.pos.y; } const foot = y ?? footOf({ ...m, x, z }), up = OVER[m.on] * (m.on === 'person' && m.body ? m.body.scale || 1 : 1) + (d > 200 ? 6 : 0); if (m.on !== 'person' && m.on !== 'area') a = smooth(1.6, 3.2, Math.hypot(d, foot - p.pos.y));
      _v.set(x, foot + up, z).project(cam); const r = this.rows[n++], sx = _v.x * 0.5 + 0.5, sy = 0.5 - _v.y * 0.5, seen = _v.z < 1 && sx > 0.015 && sx < 0.985 && sy > 0.02 && sy < 0.97; if (!seen) a = 0;
      if (sy < 0.09 && Math.abs(sx - 0.5) < 0.16) a *= 0.25;   /* (under the compass, which says the same) */
      if (a && this.hid(m.key, x, foot + (m.on === 'person' ? 1.6 : up) /* (their face, and not the roof they stand under) */, z)) a *= FAINT; r.a = r.id === m.key ? r.a + (a - r.a) * Math.min(1, dt * 7) : a; r.id = m.key; set(r.e, 'opacity', (r.a * (m.main ? 1 : 0.8)).toFixed(2)); if (!a && r.a < 0.02) continue;
      if (r.on !== m.on || r.story !== !!m.story) { r.on = m.on; r.story = !!m.story; r.g.innerHTML = glyph(m.on, r.story); r.e.classList.toggle('story', r.story); } if (r.main !== m.main) { r.main = m.main; r.e.classList.toggle('main', m.main); }
      const size = (m.main ? 1 : 0.72) * (1 - 0.22 * smooth(8, 90, d)), look = Math.abs(sx - 0.5) < LOOKS && Math.abs(sy - 0.5) < 0.4; r.px = sx * W; r.py = sy * H; set(r.e, 'transform', `translate(${(sx * W).toFixed(1)}px,${(sy * H).toFixed(1)}px) scale(${size.toFixed(3)})`);
      txt(r.d, d > FAR ? Math.round(d > 100 ? Math.round(d / 10) * 10 : d) + ' m' : ''); txt(r.w, m.words); if (r.look !== look) { r.look = look; r.e.classList.toggle('look', look); }
    }
    for (; n < MOST; n++) { const r = this.rows[n]; r.a = 0; r.id = ''; set(r.e, 'opacity', '0'); }
    edge.draw(Q ? ring : null, dt);
    /* who has work for you */
    n = 0; if (Q) for (const m of offers(list)) {
      const f = m.body, up = OVER.person * (f.scale || 1), x = f.pos.x, y = f.pos.y, z = f.pos.z; _v.set(x, y + up, z).project(cam); const r = this.news[n++], sx = _v.x * 0.5 + 0.5, sy = 0.5 - _v.y * 0.5; let a = smooth(REACH, REACH - 7, m.far) * 0.92;
      if (_v.z > 1 || sx < 0.015 || sx > 0.985 || sy < 0.02 || sy > 0.97) a = 0; if (sy < 0.09 && Math.abs(sx - 0.5) < 0.16) a *= 0.25; if (a && (this.hid(m.key, x, y + 1.6, z) || this.told.get(m.key).at < 0 /* (not looked for yet: nothing is shown before it is known to be in sight) */)) a = 0;
      r.a = r.id === m.key ? r.a + (a - r.a) * Math.min(1, dt * 7) : 0; r.id = m.key; set(r.e, 'opacity', r.a < 0.02 ? '0' : r.a.toFixed(2)); if (r.a < 0.02) continue;
      if (r.story !== m.story) { r.story = m.story; r.g.innerHTML = SEAL(m.story); r.e.classList.toggle('story', m.story); } const look = Math.abs(sx - 0.5) < LOOKS && Math.abs(sy - 0.5) < 0.4; r.px = sx * W; r.py = sy * H;
      set(r.e, 'transform', `translate(${(sx * W).toFixed(1)}px,${(sy * H).toFixed(1)}px) scale(${(1.04 * (1 - 0.16 * smooth(6, REACH, m.far))).toFixed(3)})`); txt(r.w, m.words); if (r.look !== look) { r.look = look; r.e.classList.toggle('look', look); }
    }
    for (; n < NEW; n++) { const r = this.news[n]; r.a = 0; r.id = ''; set(r.e, 'opacity', '0'); }
    /* the doors, asked for four times a second and drawn each frame */
    this.t -= dt; if (this.t <= 0) { this.t = 0.25; if (D) { doorsNear(p.pos, this.doors); this.doors.sort((a, b) => Math.hypot(a.x - p.pos.x, a.z - p.pos.z) - Math.hypot(b.x - p.pos.x, b.z - p.pos.z)); } else this.doors.length = 0; }
    Anchors.draw(this.root, dt, D);
    n = 0;
    for (const o of this.doors) {
      if (n >= SIGNS) break; const d = Math.hypot(o.x - p.pos.x, o.z - p.pos.z); let a = smooth(NEAR, NEAR - 3, d); if (!a || (o.leaf && o.leaf.open > 0.4) || at.some((q) => q.door && Math.hypot(q.x - o.x, q.z - o.z) < 2.5)) continue;
      if (o.foot === undefined) o.foot = o.y ?? footOf({ x: o.x, z: o.z, zone: G.zone, on: 'door' }); const y = o.foot + 2.8; _v.set(o.x, y, o.z).project(cam); const sx = _v.x * 0.5 + 0.5, sy = 0.5 - _v.y * 0.5; if (_v.z > 1 || sx < 0.01 || sx > 0.99 || sy < 0.01 || sy > 0.98) continue;
      if (this.hid('d:' + o.id, o.x + (p.pos.x - o.x) / (d || 1) * Math.min(0.8, d), o.foot + 1.7, o.z + (p.pos.z - o.z) / (d || 1) * Math.min(0.8, d) /* (just before the leaf: the sign itself is in the wall over it) */, _e.set(p.pos.x, p.pos.y + 1.6 * p.scale, p.pos.z)) /* (seen by you is enough: a pillar before the view alone hides no door) */) a = 0; if ([this.rows, this.news].some((L) => L.some((r) => r.a > 0.3 && Math.hypot(r.px - sx * W, r.py - sy * H) < 80))) a = 0; /* (never one over the other: the errand's own wins) */ const s = this.signs[n++]; s.a = s.id === o.id ? s.a + (a - s.a) * Math.min(1, dt * 7) : 0; s.id = o.id; set(s.e, 'opacity', (s.a * 0.92).toFixed(2)); set(s.e, 'transform', `translate(${(sx * W).toFixed(1)}px,${(sy * H).toFixed(1)}px)`);
      txt(s.w, o.words); const c = d < CLOSE; if (s.c !== c) { s.c = c; s.e.classList.toggle('close', c); }
    }
    for (; n < SIGNS; n++) { const s = this.signs[n]; s.a = 0; s.id = ''; set(s.e, 'opacity', '0'); }
  },
};
G.WorldMarks = WorldMarks;
