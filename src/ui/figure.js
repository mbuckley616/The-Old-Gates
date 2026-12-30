/* global THREE */
// A figure of you on a page (Michael's C of 14 Dec 2026 on showing a thing before it is worn or bought, "Both": "You
// wearing it in the pack, where you dress; the thing alone on the shop's card, where you choose"). This is the pack's
// half: a second body of yours, made by the same builder from the same things (state.js, dressed), standing in a small
// scene of its own while the eye goes slowly round it. A chosen weapon is in its hand; anything else is worn or held as
// it would be, and the weapon rides where it rides.
//
// There is one renderer (main.js) and the panels are the page over its canvas, so the figure is drawn by that renderer
// into a small target, put through the frame's own curve (render/post.js, FINAL, without the bloom and the vignette),
// and its pixels laid on a canvas of the page. The pixels are asked for and taken when the card has them (three's
// readRenderTargetPixelsAsync), a frame or two later, so that no frame waits on the card for them; the next picture is
// not begun until the last has come. Nothing is drawn while no page shows it, and the body is let go.
//
// The card answers when it has done everything asked of it before the pixels, and on a card worked out in software that
// takes whatever else is in the frame with it: a picture asked for in the same step as a frame of the world came back
// when the world's frame had been drawn, two seconds later on a desk and thirty on the runner that checks the game
// (Session 3405). So a check asks for the picture by itself (picture, below) and waits on what that hands back, never
// on a frame of the world and a clock.
//
// The shop's half is here too (makeThing, at the foot): the chosen thing by itself, turning, on the shop's card, and since
// Session 3622 on the pack's stand and a rented chest's card. It is the thing the hand holds (rig.js, heldItem), what is
// worn, or an item's own shape (actors/things.js), on the same stage under the same two lights.
// Every number here is a first guess.
import { G } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { GLOOM_U } from '../render/gloom.js';
import { LAMP_U } from '../render/lamplight.js';
import { World } from '../world/collide.js';
import { buildHuman, heldItem } from '../actors/rig.js';
import { pieceFor as wornPiece } from '../actors/figure-piece.js';   /* (the old body's piece, or the new figure's when that is what you wear; Session 3611) */
import { HumanAnim } from '../actors/anim.js';
import { bodyFor } from '../actors/people.js';   /* the page shows the body the player has (Session 3536) */
import { cloakFor } from '../actors/cloaks.js';
import { damp } from '../core/util.js';
import { ITEMS, shapeOf, pieceOf, count } from '../game/state.js';
import { THINGS, hasThing, thing } from '../actors/things.js';

// once round in a little over twelve seconds; the eye's lens; the room left round the figure; how thick a limb is round
// its joint; the most of the card's pixels drawn to one of the page's
const TURN = 0.5, FOV = 24, EDGE = 0.1, BODY = 0.2, MOST = 2;
// the thing alone: once round in seven seconds; the most a long thing leans from upright; how many times longer than it is
// broad a thing must be to lean; the room left round it, as a part of it
const SPIN = 0.9, LEAN = 1.1, LONG = 1.6, ROOM = 1.05;
// how far above a worn piece the eye stands, as an angle
const ABOVE = 0.2;
const TONE = /* glsl */`
uniform sampler2D tSrc; varying vec2 vUv;
vec3 filmic(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main(){
  vec4 s = texture2D(tSrc, vec2(vUv.x, 1.0 - vUv.y));
  vec3 c = s.a > 0.001 ? s.rgb / s.a : vec3(0.0);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, 1.12);
  c *= mix(vec3(0.94, 0.98, 1.08), vec3(1.06, 1.01, 0.93), smoothstep(0.0, 0.9, l));
  c = pow(filmic(c), vec3(1.0 / 2.2));
  gl_FragColor = vec4(c, s.a);
}`;
const _v = new THREE.Vector3(), _b = new THREE.Box3(), _col = new THREE.Color(), PTS = new Float32Array(256);
const SKY = new THREE.Color(0.5, 0.6, 0.78);
let QUAD = null;

/* a scene drawn into `rt` and put through the frame's curve into `out`, and everything of the world's left as it was found */
export function expose(scene, cam, rt, out) {
  const r = G.renderer, was = r.getRenderTarget(), alpha = r.getClearAlpha(), sky = U.uSkyColor.value, fog = U.uFogDensity.value, lamps = LAMP_U.uLampOn.value, lit = lamps.x, dark = GLOOM_U.uGloomB.value.map((v) => v.z);
  r.getClearColor(_col);
  /* the sky's edge light and the mist are the world's and change with its hour: the page has its own, and none. Nor does a
     cave's dark or a town's lamps fall on it, wherever in the world its scene would stand (a thing alone stands at the
     world's origin, which in the vale's zones may be under rock; Session 3622) */
  U.uSkyColor.value = SKY; U.uFogDensity.value = 0; lamps.x = 0; for (const v of GLOOM_U.uGloomB.value) v.z = 0;
  r.setClearColor(0x000000, 0); r.setRenderTarget(rt); r.render(scene, cam);
  QUAD.quad.material.uniforms.tSrc.value = rt.texture; r.setRenderTarget(out); r.render(QUAD.scene, QUAD.cam);
  U.uSkyColor.value = sky; U.uFogDensity.value = fog; lamps.x = lit; GLOOM_U.uGloomB.value.forEach((v, i) => { v.z = dark[i]; }); r.setClearColor(_col, alpha); r.setRenderTarget(was);
}

// A stage: a scene of its own with an eye and its two lights, a canvas of the page, and the drawing of the one to the
// other. The figure and the thing alone each stand on one.
export function studio() {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 0.3, 40);
  /* the light goes round with the eye, so the figure turns under it as a thing held up and turned does */
  const key = new THREE.DirectionalLight(0xfff1dc, 2.9), fill = new THREE.DirectionalLight(0x9fb4d8, 0.75), hemi = new THREE.HemisphereLight(0xdfe6f2, 0x54483a, 1.15);
  key.position.set(-2.2, 2.6, 3); fill.position.set(3, 0.6, -2.5); cam.add(key, key.target, fill, fill.target); scene.add(cam, hemi);
  if (!QUAD) {
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: TONE, uniforms: { tSrc: { value: null } }, depthTest: false, depthWrite: false }));
    quad.frustumCulled = false; QUAD = { quad, scene: new THREE.Scene(), cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) }; QUAD.scene.add(quad);
  }
  return { scene, cam };
}
function stage(cls) {
  const el = document.createElement('div'), cv = document.createElement('canvas'), ctx = cv.getContext('2d'), { scene, cam } = studio();
  el.className = cls; cv.setAttribute('aria-hidden', 'true'); el.appendChild(cv);
  let rt = null, out = null, buf = null, img = null, busy = false, frames = 0, refused = 0, last = Promise.resolve(false);
  function size() {
    const k = Math.min(window.devicePixelRatio || 1, MOST), w = Math.round(cv.clientWidth * k), h = Math.round(cv.clientHeight * k);
    if (w < 8 || h < 8) return false;
    if (rt && rt.width === w && rt.height === h) return true;
    rt?.dispose(); out?.dispose();
    rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, samples: 4 });
    out = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    buf = new Uint8Array(w * h * 4); img = new ImageData(new Uint8ClampedArray(buf.buffer), w, h); cv.width = w; cv.height = h;
    cam.aspect = w / h; cam.updateProjectionMatrix(); return true;
  }
  function draw() {
    busy = true; const r = G.renderer, im = img; expose(scene, cam, rt, out);
    /* what is handed back says whether these pixels reached the page. A read the card refuses is counted and not thrown:
       the next frame asks again, so a player sees the last picture a frame longer */
    last = r.readRenderTargetPixelsAsync(out, 0, 0, out.width, out.height, buf).then(() => { busy = false; if (im !== img) return false; ctx.putImageData(im, 0, 0); frames++; return true; }, () => { busy = false; refused++; return false; });
    return last;
  }
  /* nothing is on the page between one thing and the next */
  function wipe() { ctx.clearRect(0, 0, cv.width, cv.height); }
  /* one picture by itself, whatever G.noDraw says, for a check: after any picture already on its way, and handing back
     whether this one's pixels reached the page. `aim` sets the eye for it, as a tick would */
  async function alone(aim) { while (busy) await last; if (!size()) return false; aim(); return draw(); }
  return { el, cv, scene, cam, size, draw, wipe, alone, get busy() { return busy; }, get frames() { return frames; }, get refused() { return refused; }, get px() { return rt ? [rt.width, rt.height] : null; } };
}

export function makeFigure() {
  const S0 = stage('pn-figure'), { el, scene, cam } = S0;
  /* a shadow painted under the feet, so it stands on the page and does not hang in it */
  const sg = new THREE.CircleGeometry(0.62, 28), sn = sg.attributes.position.count, sc = new Float32Array(sn * 4);
  for (let i = 0; i < sn; i++) sc[i * 4 + 3] = i === 0 ? 0.42 : 0;
  sg.setAttribute('color', new THREE.BufferAttribute(sc, 4)); sg.rotateX(-Math.PI / 2);
  const shade = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })); scene.add(shade);
  const st = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0, armed: false, block: false, action: null, fall: 0, gesture: null, look: null, aim: null };
  const PAGE = { page: true, eye: cam.position, glance: null };
  let want = null, bodyKey = '', handKey = '', hasBody = '', hasHand = '', rig = null, anim = null, cape = null;
  let hand = null, idle = 9, asp = 0;   /* turned by hand where the page lets it be taken hold of (ui/panels.css, .is-bare): it goes on by itself a little after it is let go (Session 4111) */
  el.addEventListener('pointerdown', (e) => { hand = e.clientX; idle = 0; el.setPointerCapture(e.pointerId); e.preventDefault(); });
  el.addEventListener('pointermove', (e) => { if (hand === null) return; ang -= (e.clientX - hand) * 0.011; hand = e.clientX; });
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(k, () => { hand = null; });
  let ang = 0.5, t = 0, dist = 0, mid = 0, cx = 0, cz = 0, rad = 0;

  function drop() {
    if (!rig) return;
    anim.hold(null, null); scene.remove(rig.root); if (cape) cape.dispose(); rig.mesh.geometry.dispose(); rig.mesh.material.dispose(); rig.mesh.skeleton.dispose();
    rig = anim = cape = null; hasBody = hasHand = '';
  }
  /* the body is made again only when what is worn changes; a change of what is held is a change of hands. Either way it
     is given a second to settle before it is seen, so that it is not seen being built */
  function build() {
    if (hasBody !== bodyKey) {
      if (rig) PAGE.glance = 'body';
      drop();
      rig = bodyFor(want.spec); anim = new HumanAnim(rig, { scale: want.spec.tall || 1 });
      cape = cloakFor(rig, want.spec);   /* (null with none worn; Session 3640) */
      scene.add(rig.root); if (cape) scene.add(cape.mesh); hasBody = bodyKey; hasHand = ''; st.x = 1e9;
    }
    if (hasHand !== handKey && hasHand !== '') PAGE.glance = want.weapon ? 'handR' : want.off ? 'handL' : null;
    if (hasHand !== handKey) { anim.hold(want.weapon ? heldItem(want.weapon) : null, want.off ? heldItem(want.off) : null); hasHand = handKey; }
    stand(); anim.arrows = count('arrow');   /* what its weapon is carried in comes with it (actors/scabbard.js) */
    for (let i = 0; i < 30; i++) { anim.update(1 / 30, st); if (cape) { cape.floor = st.y; cape.update(1 / 30, t += 1 / 30); } }
    dist = 0;
  }
  // where it stands: on the ground under you, so its feet find what yours do
  function stand() {
    const p = G.player;
    if (Math.hypot(p.pos.x - st.x, p.pos.z - st.z) < 0.5 && st.zone === World.name) return;
    st.x = p.pos.x; st.z = p.pos.z; st.y = World.zone.groundAt(p.pos.x, p.pos.z, p.pos.y + 0.5); st.yaw = 0; st.zone = World.name;
    anim.started = false; dist = 0;
  }
  /* The eye goes round the middle of the whole of it, body and what is held, and stands off far enough to hold it all at
     any point of the turn: the middle is that of the smallest circle on the ground that its joints and its things stand
     inside (found by walking a point toward whichever of them is furthest, a few times). A sword held out does not
     make the figure small, as it would if the eye went round the body's own middle */
  function frame(dt) {
    if (asp !== cam.aspect) { asp = cam.aspect; dist = 0; }   /* (another shape of page: it is stood off for that at once) */
    let top = st.y + 1.9, foot = st.y, n = 0;
    const see = (v) => { top = Math.max(top, v.y); foot = Math.min(foot, v.y); PTS[n++] = v.x - st.x; PTS[n++] = v.z - st.z; };
    for (const k in rig.bones) see(_v.setFromMatrixPosition(rig.bones[k].matrixWorld));
    for (const m of [anim.item, anim.case, anim.shield, anim.torch]) {
      if (!m || !m.visible) continue;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      m.updateWorldMatrix(true, false); _b.copy(m.geometry.boundingBox);
      for (let i = 0; i < 8; i++) see(_v.set(i & 1 ? _b.max.x : _b.min.x, i & 2 ? _b.max.y : _b.min.y, i & 4 ? _b.max.z : _b.min.z).applyMatrix4(m.matrixWorld));
    }
    let ox = 0, oz = 0, r = 0;
    for (let k = 0; k < 24; k++) {
      let fx = 0, fz = 0; r = 0;
      for (let i = 0; i < n; i += 2) { const d = Math.hypot(PTS[i] - ox, PTS[i + 1] - oz); if (d > r) { r = d; fx = PTS[i]; fz = PTS[i + 1]; } }
      ox += (fx - ox) / (k + 2); oz += (fz - oz) / (k + 2);
    }
    r = Math.max(r + BODY, 0.5);
    const tall = top - foot + EDGE * 2, th = Math.tan(FOV * Math.PI / 360), at = (top + foot) / 2;
    if (!dist) { cx = ox; cz = oz; rad = r; mid = at; } else { cx = damp(cx, ox, 3, dt); cz = damp(cz, oz, 3, dt); rad = damp(rad, r, 3, dt); mid = damp(mid, at, 3, dt); }
    const need = Math.max(tall / (2 * th) + rad * 0.5, (rad + EDGE) / (th * cam.aspect) + rad);
    dist = dist ? damp(dist, need, 3, dt) : need;
    const X = st.x + cx, Z = st.z + cz;
    cam.position.set(X + Math.sin(ang) * dist, mid + dist * 0.07, Z + Math.cos(ang) * dist); cam.lookAt(X, mid, Z);
    shade.position.set(st.x, st.y + 0.012, st.z);
  }

  return {
    el,
    // what it is to be seen in: { spec, weapon, off } as state.js's dressed() gives them, and whether the weapon is out
    show(dress, armed) { want = dress; st.armed = !!armed; bodyKey = JSON.stringify(dress.spec); handKey = JSON.stringify([dress.weapon, dress.off, !!armed]); },
    tick(dt) {
      if (!want || !G.player || !G.renderer) return;
      if (hasBody !== bodyKey || hasHand !== handKey) build();
      stand(); t += dt; if (hand !== null) idle = 0; else idle += dt; ang += dt * TURN * Math.min(1, Math.max(0, idle - 1.5)); anim.arrows = count('arrow');
      anim.update(dt, st); if (cape) { cape.floor = st.y; cape.update(dt, t); }
      if (rig.tick) rig.tick(dt, PAGE);   /* the new figure's eyes: out of the page at you, about, and at what was just put on (actors/gaze.js; Session 3617). The old body has no tick */
      if (G.noDraw || S0.busy || !S0.size()) return;
      frame(dt); S0.draw();
    },
    // turned to look out of the page
    face() { ang = Math.PI + 0.2; idle = 0.8; },
    // no page shows it: the body is let go, and built again when one does
    rest() { drop(); hand = null; want = null; bodyKey = handKey = ''; },
    /* for a check: the figure as it stands, drawn once by itself; true when it is on the page */
    picture() { return rig ? S0.alone(() => frame(0)) : Promise.resolve(false); },
    /* what it shows, for a check to read: whether a body stands, what is in its hands, what it wears, how many times it has been drawn */
    get state() {
      const offM = anim ? anim.shield || anim.torch : null;
      return { on: !!rig, armed: st.armed, held: anim && anim.item ? anim.item.userData.kind : null, off: offM ? offM.userData.kind || 'shield' : null, look: want ? want.spec : null, drawn: S0.frames, refused: S0.refused, size: S0.px, round: +rad.toFixed(2), turned: +ang.toFixed(3), away: +dist.toFixed(2) };
    },
  };
}

// The thing alone (his C, the shop's half): what the hand would hold, by itself, turning. It is stood on its longest
// measure with its broad side to the eye, and drawn as large as its place on the card lets it be: a long thing leans by
// whatever makes it largest there, which on a card broader than it is tall lays it along the slant, and it turns about
// its own length. So a dagger and a greatsword are as long as each other on the card: each is shown, not measured.
// A thing that is worn is taken off a body made in its look (rig.js, wornPiece) and stands as it stands on you, seen
// from a little above, so that a coat or a helm is seen to be hollow. Anything else has a shape of its own
// (actors/things.js), standing as it was modelled: Michael, 25 Dec 2026, "every item needs to be shown when it's
// selected, like weapons are now" (Session 3622).

/* what a page shows an item as: its own shape's id in an object, the kind of a held thing, or { slot, spec } for a worn
   one off a body like `base`; null for a thing with no shape, which the `smoke` suite allows nothing to be */
export function seenAs(id, base) { const it = ITEMS[id]; return hasThing(id) ? { thing: id } : (it && (shapeOf(it) || pieceOf(it, base))) || null; }
/* (`posed`: a shape that is no item's, stood and measured by whoever hands it over: ui/loading.js; Session 3961) */
export const keyOf = (w) => (!w ? null : typeof w === 'string' ? w : w.posed ? 'posed:' + w.id : w.thing ? 'thing:' + w.thing : w.slot + JSON.stringify(w.spec));
/* the thing made, and stood about its own middle: how it is to be framed, and `drop` to let it go */
export function pose(want) {
  const own = !!want.thing, worn = !own && typeof want !== 'string', t = own ? THINGS[want.thing] : {}, mesh = own ? thing(want.thing) : worn ? wornPiece(want.spec, want.slot) : heldItem(want); if (!mesh) return null;
  const g = mesh.geometry, c = new THREE.Vector3(); if (!g.boundingBox) g.computeBoundingBox();
  const sz = g.boundingBox.getSize(_v); let X = sz.x, Y = sz.y, Z = sz.z;
  /* a held thing's length stood upright: a blade's point, a mace's head and a torch's are at -Z (rig.js), so that end
     goes up. A worn piece stands as it is worn, and a thing with a shape of its own as it was made */
  if (worn || own) mesh.rotation.set(0, 0, 0); else if (sz.z >= sz.x && sz.z >= sz.y) { mesh.rotation.set(Math.PI / 2, 0, 0); Y = sz.z; Z = sz.y; } else if (sz.x > sz.y) { mesh.rotation.set(0, 0, Math.PI / 2); X = sz.y; Y = sz.x; }
  mesh.position.copy(g.boundingBox.getCenter(c)).applyEuler(mesh.rotation).negate();
  let deep = Math.hypot(X, Z) / 2, wide = deep; const sway = t.sway || 0;
  /* how far it truly reaches from the line it turns about: a round thing is not as broad as the box round it */
  if (own) { const p = g.attributes.position, m = mesh.position; let r = 0; for (let i = 0; i < p.count; i++) r = Math.max(r, (p.getX(i) + m.x) ** 2 + (p.getZ(i) + m.z) ** 2); deep = wide = Math.sqrt(r); if (sway) wide = Math.min(wide, X / 2 + Z / 2 * Math.sin(sway)); }
  return { mesh, half: Y / 2, wide, deep, sway, long: own ? !!t.lean : !worn && Y > LONG * Math.max(X, Z), above: own ? (t.up === undefined ? ABOVE : t.up) : worn ? ABOVE : 0,
    /* seen first a little past its broad side, which for a shield is its face; a worn piece a little past its front (a
       body faces -Z); a thing of its own as its row says */
    yaw: own ? (t.yaw === undefined ? 0.3 : t.yaw) : (worn ? Math.PI : X < Z ? -Math.PI / 2 : 0) - 0.55, kind: own ? want.thing : worn ? want.slot : want, worn,
    /* a held thing's shape and its stuff are every such thing's, and stay; a bow's string is its own, and so
       is the shape of a worn piece and of a thing's own, which were made for this card */
    drop() { const u = mesh.userData; if (u.string) u.string.geometry.dispose(); if (worn || u.own) g.dispose(); } };
}
/* the eye set so that the thing fills its picture at every point of its turn */
export function frameThing(q, cam, lean) {
  /* how large it can be at each lean: as it turns it fills a round bar of its length and girth, and the bar must lie
     inside the picture, whose half height is the measure here and whose half breadth is then its shape */
  const th = Math.tan(FOV * Math.PI / 360), up = Math.abs(q.above); let a = 0, most = 0;
  for (let e = 0; e <= (q.long ? LEAN : 0) + 1e-6; e += 0.05) {
    const k = Math.min(cam.aspect / (q.half * Math.sin(e) + q.wide * Math.cos(e)), 1 / (q.half * Math.cos(e + up) + q.deep * Math.sin(e + up)));
    if (k > most) { most = k; a = e; }
  }
  const far = ROOM / (most * th) + q.deep;
  lean.rotation.z = -a; cam.position.set(0, far * Math.sin(q.above), far * Math.cos(q.above)); cam.lookAt(0, 0, 0);
}
export function makeThing() {
  const S0 = stage('pn-thing'), lean = new THREE.Group(), spin = new THREE.Group();
  S0.scene.add(lean); lean.add(spin);
  let want = null, key = null, has = null, q = null, t = 0, fresh = false;
  function drop() { if (q) { spin.remove(q.mesh); q.drop(); S0.wipe(); } q = null; has = null; }
  function build() { drop(); has = key; q = want.posed ? want.posed() : pose(want); t = 0; fresh = true; if (q) spin.add(q.mesh); }
  const aim = () => { spin.rotation.y = q.sway ? q.yaw * 0.5 + Math.sin(t * SPIN * 1.1) * q.sway : q.yaw + t * SPIN; frameThing(q, S0.cam, lean); };
  return {
    el: S0.el,
    // what to show, as seenAs gives it, or nothing
    show(what) { want = what || null; key = keyOf(want); if (!want) drop(); },
    tick(dt) {
      if (!want || !G.renderer) return;
      if (has !== key) build();
      if (!q) return;
      t += dt;
      if (G.noDraw || S0.busy || !S0.size()) return;
      aim(); const come = S0.draw();
      /* a new thing comes up softly, from the moment there is a picture of it */
      if (fresh) { fresh = false; const cv = S0.cv; cv.style.opacity = 0; come.then((ok) => { cv.style.opacity = ''; if (ok && cv.animate) cv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' }); }); }
    },
    rest() { drop(); want = null; key = null; },
    /* for a check: the thing as it stands, drawn once by itself; true when it is on the page */
    picture() { return q ? S0.alone(aim) : Promise.resolve(false); },
    /* what it shows, for a check to read: whether a thing is there, which, whether it is one that leans, how many times drawn */
    get state() { return { on: !!q, kind: q ? q.kind : null, worn: !!q && q.worn, leans: !!q && q.long, drawn: S0.frames, refused: S0.refused, size: S0.px }; },
  };
}
