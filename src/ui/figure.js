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
// Every number here is a first guess.
import { G } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { World } from '../world/collide.js';
import { buildHuman, heldItem } from '../actors/rig.js';
import { HumanAnim } from '../actors/anim.js';
import { Cape } from '../actors/cape.js';
import { damp } from '../core/util.js';

// once round in a little over twelve seconds; the eye's lens; the room left round the figure; how thick a limb is round
// its joint; the most of the card's pixels drawn to one of the page's
const TURN = 0.5, FOV = 24, EDGE = 0.1, BODY = 0.2, MOST = 2;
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

export function makeFigure() {
  const el = document.createElement('div'), cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  el.className = 'pn-figure'; cv.setAttribute('aria-hidden', 'true'); el.appendChild(cv);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 0.3, 40);
  /* the light goes round with the eye, so the figure turns under it as a thing held up and turned does */
  const key = new THREE.DirectionalLight(0xfff1dc, 2.9), fill = new THREE.DirectionalLight(0x9fb4d8, 0.75), hemi = new THREE.HemisphereLight(0xdfe6f2, 0x54483a, 1.15);
  key.position.set(-2.2, 2.6, 3); fill.position.set(3, 0.6, -2.5); cam.add(key, key.target, fill, fill.target); scene.add(cam, hemi);
  /* a shadow painted under the feet, so it stands on the page and does not hang in it */
  const sg = new THREE.CircleGeometry(0.62, 28), sn = sg.attributes.position.count, sc = new Float32Array(sn * 4);
  for (let i = 0; i < sn; i++) sc[i * 4 + 3] = i === 0 ? 0.42 : 0;
  sg.setAttribute('color', new THREE.BufferAttribute(sc, 4)); sg.rotateX(-Math.PI / 2);
  const shade = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })); scene.add(shade);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: TONE, uniforms: { tSrc: { value: null } }, depthTest: false, depthWrite: false }));
  quad.frustumCulled = false; const qscene = new THREE.Scene(), qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); qscene.add(quad);
  const SKY = new THREE.Color(0.5, 0.6, 0.78), st = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0, armed: false, block: false, action: null, fall: 0, gesture: null, look: null, aim: null };
  let want = null, bodyKey = '', handKey = '', hasBody = '', hasHand = '', rig = null, anim = null, cape = null, rt = null, out = null, buf = null, img = null;
  let ang = 0.5, t = 0, dist = 0, mid = 0, cx = 0, cz = 0, rad = 0, frames = 0, busy = false;

  function drop() {
    if (!rig) return;
    anim.hold(null, null); scene.remove(rig.root, cape.mesh); rig.mesh.geometry.dispose(); rig.mesh.material.dispose(); cape.mesh.geometry.dispose();
    rig = anim = cape = null; hasBody = hasHand = '';
  }
  /* the body is made again only when what is worn changes; a change of what is held is a change of hands. Either way it
     is given a second to settle before it is seen, so that it is not seen being built */
  function build() {
    if (hasBody !== bodyKey) {
      drop();
      rig = buildHuman(want.spec); anim = new HumanAnim(rig);
      cape = new Cape(rig, { color: want.spec.cloak || 0x34485c, trim: want.spec.cloakTrim || 0x2a3a4a });
      scene.add(rig.root, cape.mesh); hasBody = bodyKey; hasHand = ''; st.x = 1e9;
    }
    if (hasHand !== handKey) { anim.hold(want.weapon ? heldItem(want.weapon) : null, want.off ? heldItem(want.off) : null); hasHand = handKey; }
    stand();
    for (let i = 0; i < 30; i++) { anim.update(1 / 30, st); cape.floor = st.y; cape.update(1 / 30, t += 1 / 30); }
    dist = 0;
  }
  // where it stands: on the ground under you, so its feet find what yours do
  function stand() {
    const p = G.player;
    if (Math.hypot(p.pos.x - st.x, p.pos.z - st.z) < 0.5 && st.zone === World.name) return;
    st.x = p.pos.x; st.z = p.pos.z; st.y = World.zone.groundAt(p.pos.x, p.pos.z, p.pos.y + 0.5); st.yaw = 0; st.zone = World.name;
    anim.started = false; dist = 0;
  }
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
  /* The eye goes round the middle of the whole of it, body and what is held, and stands off far enough to hold it all at
     any point of the turn: the middle is that of the smallest circle on the ground that its joints and its things stand
     inside (found by walking a point toward whichever of them is furthest, a few times). A sword held out does not
     make the figure small, as it would if the eye went round the body's own middle */
  function frame(dt) {
    let top = st.y + 1.9, foot = st.y, n = 0;
    const see = (v) => { top = Math.max(top, v.y); foot = Math.min(foot, v.y); PTS[n++] = v.x - st.x; PTS[n++] = v.z - st.z; };
    for (const k in rig.bones) see(_v.setFromMatrixPosition(rig.bones[k].matrixWorld));
    for (const m of [anim.item, anim.shield, anim.torch]) {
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
  function draw() {
    const r = G.renderer, was = r.getRenderTarget(), alpha = r.getClearAlpha(), sky = U.uSkyColor.value, fog = U.uFogDensity.value;
    r.getClearColor(_col);
    /* the sky's edge light and the mist are the world's and change with its hour: the page has its own, and none */
    U.uSkyColor.value = SKY; U.uFogDensity.value = 0;
    r.setClearColor(0x000000, 0); r.setRenderTarget(rt); r.render(scene, cam);
    quad.material.uniforms.tSrc.value = rt.texture; r.setRenderTarget(out); r.render(qscene, qcam);
    busy = true; const im = img;
    r.readRenderTargetPixelsAsync(out, 0, 0, out.width, out.height, buf).then(() => { busy = false; if (im === img) { ctx.putImageData(im, 0, 0); frames++; } }, () => { busy = false; });
    U.uSkyColor.value = sky; U.uFogDensity.value = fog; r.setClearColor(_col, alpha); r.setRenderTarget(was);
  }

  return {
    el,
    // what it is to be seen in: { spec, weapon, off } as state.js's dressed() gives them, and whether the weapon is out
    show(dress, armed) { want = dress; st.armed = !!armed; bodyKey = JSON.stringify(dress.spec); handKey = JSON.stringify([dress.weapon, dress.off, !!armed]); },
    tick(dt) {
      if (!want || !G.player || !G.renderer) return;
      if (hasBody !== bodyKey || hasHand !== handKey) build();
      stand(); t += dt; ang += dt * TURN;
      anim.update(dt, st); cape.floor = st.y; cape.update(dt, t);
      if (G.noDraw || busy || !size()) return;
      frame(dt); draw();
    },
    // no page shows it: the body is let go, and built again when one does
    rest() { drop(); want = null; bodyKey = handKey = ''; },
    /* what it shows, for a check to read: whether a body stands, what is in its hands, what it wears, how many times it has been drawn */
    get state() {
      const offM = anim ? anim.shield || anim.torch : null;
      return { on: !!rig, armed: st.armed, held: anim && anim.item ? anim.item.userData.kind : null, off: offM ? offM.userData.kind || 'shield' : null, look: want ? want.spec : null, drawn: frames, size: rt ? [rt.width, rt.height] : null, round: +rad.toFixed(2), away: +dist.toFixed(2) };
    },
  };
}
