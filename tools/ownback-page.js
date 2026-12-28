// The page's half of tools/ownback.mjs: how much of the picture the player's own body takes, asked of the body's own pixels.
import { G } from '../src/game/ctx.js';
import { U } from '../src/render/shared.js';

const W = 160, H = 90, L = 9, HEAD = new THREE.Vector3(), px = new Uint8Array(W * H * 4); let rt = null;
/* what is yours and drawn: the body with all it carries, and the cloak */
const own = (p) => { const l = []; for (const r of [p.rig.root, p.cape && p.cape.mesh]) if (r) r.traverse((o) => { if (o.isMesh || o.isLine || o.isPoints || o.isSprite) l.push(o); }); return l; };
/* the share of the picture that is you, 0 to 1: `whole`, with nothing let through, and `drawn`, as the game draws it. You alone are drawn, small, in the game's own materials */
export function share(p = G.player) {
  const r = G.renderer, c = G.camera, s = G.scene, was = { t: r.getRenderTarget(), sh: r.shadowMap.autoUpdate, bg: s.background, a: r.getClearAlpha(), near: U.uNear.value, you: U.uYou?.value.x, mask: c.layers.mask, auto: r.autoClear };
  rt ||= new THREE.WebGLRenderTarget(W, H, { depthBuffer: true }); const mine = own(p);
  for (const o of mine) o.layers.enable(L); s.traverse((o) => { if (o.isLight) o.layers.enable(L); });
  c.layers.set(L); r.shadowMap.autoUpdate = false; s.background = null; r.autoClear = true; r.setClearAlpha(0); r.setRenderTarget(rt);
  const count = () => { r.clear(); r.render(s, c); r.readRenderTargetPixels(rt, 0, 0, W, H, px); let n = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 8) n++; return n / (W * H); };
  const drawn = count(); U.uNear.value = 0; if (U.uYou) U.uYou.value.x = 0; const whole = count(); U.uNear.value = was.near; if (U.uYou) U.uYou.value.x = was.you;
  for (const o of mine) o.layers.disable(L);
  c.layers.mask = was.mask; r.shadowMap.autoUpdate = was.sh; s.background = was.bg; r.setClearAlpha(was.a); r.autoClear = was.auto; r.setRenderTarget(was.t);
  return { drawn, whole };
}
/* the view turned that way by the hand, and come to rest */
export function look(yaw, pitch, frames = 24) { const c = G.cam, p = G.player; c.yaw = yaw; c.pitch = pitch; c.init = false; for (let i = 0; i < frames; i++) { c.yaw = yaw; c.pitch = pitch; c.update(1 / 60, p); } return c.pos.distanceTo(HEAD.set(p.pos.x, p.pos.y + 1.6 * p.scale, p.pos.z)); }

const PITCH = [-0.25, 0.2, 0.7], TIGHT = 2.4;
/* where one stands: eight ways round, the eye tipped up, level and tipped down; whatever has the eye nearer than TIGHT is measured */
function turn(id, at, out) {
  const p = G.player; let tight = 0; if (G.cam.cut || p.dead || p.down || p.hidden) return 0;
  const y0 = G.cam.yaw, q0 = G.cam.pitch, t = p.target; p.target = null;
  for (let k = 0; k < 8; k++) for (const pitch of PITCH) {
    const yaw = p.yaw + k * Math.PI / 4, eye = look(yaw, pitch); if (eye > TIGHT) continue; tight++;
    const s = share(p), arm = G.cam.arm; out.push({ id, at, zone: G.zone, turn: k * 45, pitch, eye: +eye.toFixed(2), arm: +arm.toFixed(2), open: +(G.cam.veil ?? G.cam.near / 1.3).toFixed(2), whole: +s.whole.toFixed(3), drawn: +s.drawn.toFixed(3), pos: [p.pos.x, p.pos.y, p.pos.z].map((v) => +v.toFixed(2)), yaw: +yaw.toFixed(3) });
  }
  G.cam.yaw = y0; G.cam.pitch = q0; p.target = t; return tight;
}
/* one jump-in: as it stands you, then a second forward, then a second to the left */
export function visit(id) {
  const out = []; if (!G.jump(id)) return { id, err: 'no such jump-in' }; G.run(45, 1 / 30); let views = 24, tight = turn(id, 'start', out);
  for (const way of ['forward', 'left']) { G.hold(way, true); G.run(30, 1 / 30); G.hold(way, false); G.run(6, 1 / 30); tight += turn(id, way, out); views += 24; }
  return { id, views, tight, out };
}
