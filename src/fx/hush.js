// The world falls away (Session 3445). Michael, 23 Dec 2026, of Varek coming to the table: "there should be some sort
// of lighting effect, to imply that he is only visible to you, and that everything else is blocked out. Like make the
// entire world go dark/greyscale, and just illuminate himself and you. Also, recycling the piano music from the
// beginning would be a nice touch, or something comparable, but the music should also change."
//
// One effect for any scene that wants it: the picture goes dark and grey but for two lit places (render/post.js,
// `hush`), the world's own sound is held under (core/audio.js, `duck`), and a music of the scene's choosing plays in
// place of the place's (`G.music`, which game/play.js asks before it picks a mood). It is only seen and heard: nothing
// in the world stops for it, and nothing is saved. The scene that begins it steps it (`update`) and ends it.
//
//   Hush.on({ music: 'list', secs: 2.5 });          // begins to fall away
//   Hush.at(0, x, y, z, 1.5); Hush.at(1, x, y, z);  // each frame: the feet of the two who stay lit, and how far out
//   Hush.update(dt);                                 // each frame, while it is on or coming back
//   Hush.off(3);                                     // the world comes back over three seconds;  Hush.cut(): at once
import { G } from '../game/ctx.js';

export const Hush = {
  k: 0, want: 0, secs: 2, music: null,
  get live() { return this.k > 0 || this.want > 0; },
  on(o = {}) { this.want = 1; this.secs = o.secs || 2; this.music = o.music || null; },
  off(secs = 2.5) { this.want = 0; this.secs = secs; },
  cut() { this.want = 0; this.k = 0; this.apply(); },
  /* the i-th lit place (0 or 1): someone's feet, and how many metres out they are lit (0: nobody) */
  at(i, x, y, z, r = 1.5) { const P = G.post && G.post.hush; if (P) (i ? P.b : P.a).set(x, y, z, r); },
  update(dt) {
    if (this.k === this.want) return;
    const d = dt / Math.max(this.secs, 0.05); this.k = this.want > this.k ? Math.min(this.want, this.k + d) : Math.max(this.want, this.k - d);
    this.apply();
  },
  apply() {
    /* eased at both ends, so that it neither begins nor ends on a step */
    const k = this.k * this.k * (3 - 2 * this.k);
    if (G.post && G.post.hush) { G.post.hush.k = k; if (!k) { G.post.hush.a.w = 0; G.post.hush.b.w = 0; } }
    if (G.sound && G.sound.duck) G.sound.duck(k);
    /* the music changes as the world begins to go and is the place's again once most of it is back */
    G.music = this.music && (this.want > 0 || this.k > 0.6) ? this.music : null;
  },
};
G.Hush = Hush;
