// One water (Session 4079; Michael, 29 Dec 2026, of the ice under a skater: "we should apply it everywhere"). The body of that ice and the frost on it, as two colours, and
// the same ice as something that stands: the teeth and the crust the powers make, a splinter in flight, what breaks off. fx/skateice.js lays it flat; this is for shapes.
//   iceMatter(key, opts)   a material of it. `opts` are three's (opacity, emissive, side); `more` in it is how much frost there is on it, 0 to 1
import { lambert } from '../render/shared.js';

export const DEEP = 'vec3(0.20, 0.44, 0.52)', FROST = 'vec3(0.86, 0.95, 1.0)';
export const iceMatter = (key, { more = 0.4, ...opts } = {}) => lambert({ color: 0xffffff, transparent: true, opacity: 0.7, emissive: 0x0c2e38, flatShading: true, ...opts }, {
  key: key + ':' + more, vpars: 'varying vec3 vIceP;', vmain: 'vIceP = position;', fpars: 'varying vec3 vIceP; uniform sampler2D noiseTex;',
  /* clear and deep in its body; frost in patches, more of it toward the point, and pale veins through it */
  fcolor: `{ vec3 p_ = vIceP; float n_ = texture2D(noiseTex, p_.xz * 0.6 + p_.y * vec2(0.31, 0.47)).r, m_ = texture2D(noiseTex, vec2(p_.x + p_.z, p_.y * 0.5) * 0.45 + 0.3).g, up_ = smoothstep(0.1, 1.1, p_.y);
  float fr_ = smoothstep(0.45, 0.75, n_ * 0.6 + m_ * 0.45 + 0.22 * up_ + ${((more - 0.4) * 0.5).toFixed(3)}), v_ = 1.0 - smoothstep(0.0, 0.05, abs(m_ - 0.5));
  diffuseColor.rgb = mix(${DEEP}, ${FROST}, clamp(fr_ * 0.75 + v_ * 0.3, 0.0, 1.0)); diffuseColor.a = min(0.95, diffuseColor.a * (0.8 + 0.4 * fr_ + 0.15 * v_)); }` });
