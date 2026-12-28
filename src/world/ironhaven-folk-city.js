/* Ironhaven's people as they are met (Session 3768): the plan's ninety-nine and those `fill` adds (ironhaven-folk-more.js), stepped by the
   one crowd (ironhaven-folk-crowd.js, whose head says how). What is here is what the added ones need besides:
     RAIN. Some stay in when it rains and some are seen only then. Nobody comes or goes for it before your eyes: the change is made
     while they are indoors, or beyond `SEEN`. Whoever is out in it walks half as fast again, with their cloak held to
     THE NIGHT. Past half past midnight one still on a long way home is in, but for those with a reason to be out
     A FILE. Those of one walk where its first man walked, a stride and a half apart */
import { G } from '../game/ctx.js';
import { S } from '../game/state.js';
import { weatherAt } from '../render/weather.js';
import { Townsfolk, IRON } from './ironhaven-folk-crowd.js';
import { fill } from './ironhaven-folk-more.js';

const SEEN = 110, GAP = 1.25;
const PLAN = { ...IRON, *doors(T, B) { const D = (T.doors = IRON.doors(T, B)), m = yield* fill(T); this.PLACES = { ...IRON.PLACES, ...m.places }; this.PEOPLE = [...IRON.PEOPLE, ...m.people]; T.kinds = m.kinds; return D; } };

export class Ironfolk extends Townsfolk {
  constructor(B, zone, steps) { super(B, zone, { ...PLAN, DECKS: IRON.DECKS }, steps); }
  *raise(B, zone, plan) {
    yield* super.raise(B, zone, plan);
    for (const c of this.people) { if (c.o.file) { c.boss = this.people.find((q) => q.o.tag === c.o.file[0]); c.back = c.o.file[1] * GAP; } }
    /* the far figures of those behind the camera, and past 260 m where one is two pixels tall, are not drawn */
    const F = this.far, put = F.put, d = new THREE.Vector3(); F.put = (x, y, z, ...r) => { const c = G.camera.position; G.camera.getWorldDirection(d); const dx = x - c.x, dz = z - c.z; if (dx * d.x + dz * d.z > -6 && dx * dx + dz * dz < 67600) put.call(F, x, y, z, ...r); };
  }
  /* (for a few frames after the clock has been moved the sky has not caught up with it: the hour's own weather is asked) */
  get rain() { const w = G.weather; return !w ? 0 : this.leap && !w.force ? weatherAt(S.w.day, G.sky.hour).rain : this.leap && w.force ? w.force.rain || 0 : w.now.rain; }
  /* fewer of the added ones on a slower machine: three in four on Medium, half on Low. One who goes with another goes or stays with them */
  spare(c) { const q = G.quality ?? 2; return q < 2 && c.o.dwell !== undefined && !c.o.late && !c.boss && !c.o.tag && ((c.i * 7) % 12) >= (q ? 9 : 6); }
  place(c, hour) {
    if (this.spare(c)) return null; const L = c.boss || c; let q = super.place(L, hour); if (!q) return q;
    if (c.boss) { const m = q.raw - c.back; if (m < 0 && q.k > 0 && !L.feet) { const g = L.legs[q.k - 1], r = this.way(L, g); q = this.stood(q, g, r, r.total + m, false); } else q = this.stood(q, q.leg, q.r, m, false); return q; }
    /* one who was hurrying is ahead of their hour: at the next setting out they are with it again */
    if (c.late < 0 && c.was !== q.k) { c.late = 0; q = super.place(c, hour); } c.was = q.k;
    if (c.o.dwell === undefined) return q;
    const unseen = this.leap || !(c.d < SEEN) || q.hide; if (c.o.wet) { const out = c.o.wet === 'out' ? this.raining : !this.raining; if (c.out === undefined || unseen) c.out = out; if (!c.out) q.hide = true; }
    if (!c.o.late) { if (hour > 0.5 && hour < 5) c.abed = c.abed || unseen; else c.abed = false; if (c.abed) q.hide = true; }
    if (c.o.sway && !q.there && !q.hide && hour > 20.5 && q.left > 2 && q.m > 2) { const k = 0.35 * Math.sin(this.t * 0.8 + c.i); q.x += q.dz * k; q.z -= q.dx * k; }
    return q;
  }
  update(dt) {
    const h = G.sky.hour, Q = G.quality ?? 2, jump = this.hour < 0 || Math.abs(((h - this.hour + 36) % 24) - 12) > 0.05; if (Q !== this.qual) { this.qual = Q; this.hour = -1; } this.settle = jump ? 4 : Math.max(0, (this.settle || 0) - 1); this.leap = this.settle > 0; const r = this.rain; this.raining = this.raining ? r > 0.12 : r > 0.2;
    /* the pace of the rain: up to sixty metres ahead of their hour, given back while they stand */
    if (dt > 0) for (const c of this.people) { if (c.hide || c.lead || c.boss || c.feet) continue; if (c.there) { if (c.late < 0) c.late = Math.min(0, c.late + c.pace * dt); } else if (this.raining && !c.wait && c.left > 1 && c.d < 300) c.late = Math.max(-60, c.late - c.pace * 0.5 * dt); }
    super.update(dt); this.finery();
  }
  body(c, dt, p, night) {
    if (this.raining && !c.there && c.scared <= 0 && !c.o.carry) { const d = c.does; c.does = 'wet'; super.body(c, dt, p, night); c.does = d; return; }
    super.body(c, dt, p, night);
    /* a barrow's wheel runs on the ground before it, up a hill or down */
    if (c.o.carry === 'barrow' && (this.frame + c.i) % 3 === 0) { const x = c.pos.x - Math.sin(c.yaw) * 1.5, z = c.pos.z - Math.cos(c.yaw) * 1.5, y = this.lend(x, z, () => this.zone.groundAt(x, z, c.y)); c.tilt = Math.abs(y - c.y) < 0.4 ? Math.atan2(y - c.y, 1.5) : 0; const m = c.things[0].m; m.rotation.x += (c.tilt - m.rotation.x) * 0.4; }
  }
}
