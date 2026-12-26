/* global THREE */
/* What is seen from the window over the bed (Session 3599): the city itself. A room is a place of its own and the city is
   put away while you are in one, so the city is DRAWN ONCE from where the window is, as you come in, into a picture, and
   the picture is hung out of doors, FAR metres off beyond the glass, as big as that view is there. So it is the street at
   the hour and in the weather it has, its lamps and windows lit when they are lit, and leaning to the glass moves it as
   a street that far off moves. It is drawn afresh when the hour or the cloud has changed enough to show (STALE): one
   frame of the city about once a minute, and none between. Nobody walks in it: the people are put away with the city.
   Nothing here changes the game: what it borrows for the one drawing it gives back before it answers */
import { G } from '../game/ctx.js';
import { S } from '../game/state.js';
import { U } from '../render/shared.js';
import { DAY } from './ironhaven-rooms.js';

const FAR = 24, SIZE = [2048, 860], TALL = 37, STALE = { hours: 0.5, cloud: 0.2, secs: 0.35 };
const _p = new THREE.Vector3(), _f = new THREE.Vector3();

export class View {
  /* `eye` [x, y, z] of the room, at the glass; `from` the same place in the city's own metres. It looks north */
  constructor(g, eye, from) {
    this.from = from; this.rt = null; this.hour = null; this.cloud = 0; this.wait = 0; this.taken = 0;
    const w = TALL * SIZE[0] / SIZE[1]; this.cam = new THREE.PerspectiveCamera(2 * Math.atan(TALL / 2 / FAR) * 180 / Math.PI, SIZE[0] / SIZE[1], 0.4, 12000);
    this.cam.position.set(...from); this.cam.lookAt(from[0], from[1], from[2] - 10); this.cam.updateMatrixWorld();
    this.mat = new THREE.ShaderMaterial({ uniforms: { tView: { value: null }, uHave: { value: 0 }, uSky: { value: DAY.col } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      /* past the picture's edge it goes on as its edge is; and before there is one it is the sky's light, as in any pane */
      fragmentShader: 'uniform sampler2D tView; uniform float uHave; uniform vec3 uSky; varying vec2 vUv; void main() { vec2 q = (vUv - 0.5) * 1.6 + 0.5; gl_FragColor = vec4(uHave > 0.5 ? min(texture2D(tView, clamp(q, 0.002, 0.998)).rgb * 1.3, vec3(6.0)) : uSky, 1.0); }' });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.6, TALL * 1.6), this.mat); this.mesh.name = 'iron-room:view'; this.mesh.position.set(eye[0], eye[1], eye[2] - FAR); this.mesh.castShadow = this.mesh.receiveShadow = false; g.add(this.mesh);
  }
  /* each frame one is in the room; `fresh` as one comes in */
  tick(real, fresh) {
    this.wait -= real; if (G.noDraw || !G.post || !G.sky || !G.builtOf || !G.builtOf.ironhaven || G.region !== 'ironhaven') return;
    const h = G.sky.hour, c = G.weather ? G.weather.now.cloud : 0, off = this.hour === null ? 99 : Math.abs(((h - this.hour + 36) % 24) - 12);
    if (!fresh && this.rt && (this.wait > 0 || (off < STALE.hours && Math.abs(c - this.cloud) < STALE.cloud))) return;
    this.wait = STALE.secs; this.hour = h; this.cloud = c; this.take();
  }
  take() {
    const r = G.renderer, sky = G.sky, p = G.player.pos, T = [G.terrain.group, G.grass.group, G.flora.group, G.water.mesh], city = G.builtOf.ironhaven.group, room = G.rooms[G.zone] && G.rooms[G.zone].group;
    const was = { inside: sky.interior, zone: G.zone, on: T.map((t) => t.visible), city: city.visible, room: room && room.visible, x: p.x, y: p.y, z: p.z, target: r.getRenderTarget(), grass: G.grass.group.visible };
    if (!this.rt) this.rt = new THREE.WebGLRenderTarget(SIZE[0], SIZE[1], { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, samples: 4 });
    try {
      /* out of doors, for as long as one drawing takes: the city's near half round the window, its lamps, the sky's own light */
      G.zone = 'ironhaven'; p.set(...this.from); U.uPlayer.value.copy(p); sky.setInterior(null); sky.update(0, _f.set(this.from[0], this.from[1] - 8, this.from[2] - 22));
      if (G.weather) G.weather.update(0, this.cam, sky, S.w.day || 1, sky.hour, true, true);
      T.forEach((t) => { t.visible = true; }); G.grass.group.visible = false; city.visible = true; if (room) room.visible = false;
      G.terrain.update(this.cam); G.flora.update(this.cam); r.setRenderTarget(this.rt); r.clear(); r.render(G.scene, this.cam); this.taken++;
      this.mat.uniforms.tView.value = this.rt.texture; this.mat.uniforms.uHave.value = 1;
    } finally {
      r.setRenderTarget(was.target); G.zone = was.zone; p.set(was.x, was.y, was.z); U.uPlayer.value.copy(p); T.forEach((t, i) => { t.visible = was.on[i]; }); city.visible = was.city; if (room) room.visible = was.room;
      sky.setInterior(was.inside); sky.update(0, p); if (G.weather) G.weather.update(0, G.camera, sky, S.w.day || 1, sky.hour, false, false);
    }
  }
}
