/* global THREE */
// Up the side of any ship out of the water (Session 3937; Michael, 28 Dec 2026: "There doesn't appear to be a way to climb up someone else's ship if you're swimming around it").
//   Every ship out there has rungs up both her sides, drawn with her (`rungs`, world/shiphull.js); your own has hers (game/sail.js), and this is the same climb by the same hands: swim to
// them and press, or only swim at them. One who swims along a ship's side and finds none is told which way they lie, once each time in the water (`HINT`), at your own ship too.
//   What comes of it is hers to say, however you came aboard, out of the water or off your own rail:
//     A TRADER     you are a guest. If she was under way she takes her sails in, and her master sells as he does over the plank
//     THE CROWN'S  she lies to until you go, and tells you so
//     A RAIDER     two hands take hold of you and put you back over the side. It costs nothing but the wetting. (One who fights is world/searaid.js's, and is let be)
//   A ship that goes by faster than `PACE` cannot be caught hold of. Nothing here is saved.
import { G, say } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { wayOf } from '../actors/climb.js';
import { fling, hold, take } from '../actors/taken.js';
import { half, SHIP } from './ship.js';

/* metres, metres a second, seconds. First guesses */
export const PACE = 5, NEAR = { along: 3.6, out: 2.4 }, HINT = { out: 4.5, secs: 2.5 }, THROW = { warn: 1.6, at: 3.4, lift: 0.9, side: 4.5, up: 2.6 };
const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _l = new V3(), mv = [0, 0];
const SAYS = {
  hint: { fore: 'There are rungs up her side, nearer her bow.', aft: 'There are rungs up her side, nearer her stern.' },
  aurenne: '“A swimmer, aboard! Take her sails in, before we lose another.”', gate: '“There’s somebody come up the side. Heave to, and find them a blanket.”',
  crown: '“This is the Crown’s ship. Get your breath, and then back over the side with you.”', mark: '“Who let that aboard? Over with it!”', gateraider: '“That’s no one of ours. Put them back where they came from.”',
};
export const Boarding = {
  push: 0, beside: 0, told: false, on: null, t: 0, lift: null,
  free(p) { return !p.dead && !p.down && !p.act && p.mode === 'move' && (p.wet > 0.8 || p.icy) && !G.paused && G.control && p.zone === 'sea'; },
  /* the hulls that can be touched, and the rungs of one on the side one is on */
  hulls() { const S = G.seaships; return S && S.on ? S.hulls.filter((b) => b.q && b.deck.on) : []; },
  /* the ship whose rungs are in reach: [hull, line] */
  find(p, along = NEAR.along, out = NEAR.out) {
    for (const b of this.hulls()) { if (b.deck.far(p.pos.x, p.pos.z) || Math.abs(b.q.v) > PACE) continue; const l = b.deck.local(p.pos, _l), w = b.lines.find((q) => q.kind === 'aboard' && Math.sign(q.a[0]) === (Math.sign(l.x) || 1)); if (w && Math.abs(l.z - w.a[2]) < along && Math.abs(Math.abs(l.x) - Math.abs(w.on.edge[0])) < out) return [b, w]; } return null;
  },
  prompt() { const p = G.player; if (!this.free(p)) return null; const q = this.find(p); return q ? { type: 'ship', label: 'Climb aboard', go: () => this.climb(...q) } : null; },
  climb(b, w) {
    const p = G.player, d = b.deck, e = w.on.edge, s = Math.sign(e[0]), m = b.ways || (b.ways = new Map()); let h = m.get(w); if (!h) m.set(w, (h = wayOf({ ...w.on, frame: d }))); d.world(e[0] + s * 0.5, -1.2, e[2], _a); d.world(w.to[0], w.to[1], e[2], _b);
    p.pos.x = _a.x; p.pos.z = _a.z; p.boarding = d; p.mode = 'mantle'; p.u = 0; p.act = null; p.block = false; p.vel.set(0, 0, 0); p.yaw = b.q.yaw + s * Math.PI / 2; p.man = { x0: _a.x, y0: p.pos.y, z0: _a.z, x: _b.x, y: _b.y, z: _b.z, secs: 1.2 + e[1] * 0.17, way: h, rise: Math.max(0, e[1] - w.to[1]) }; this.push = 0; say('step_water', p.pos, 0.8);
  },
  /* swimming at them for a third of a second is asking, as at your own */
  reach(dt) {
    const p = G.player; if (!this.free(p) || !Input.move(mv)) { this.push = 0; return; } const q = this.find(p, 3, 1.3); if (!q) { this.push = 0; return; }
    const y = G.cam.yaw, x = -Math.sin(y) * mv[1] + Math.cos(y) * mv[0], z = -Math.cos(y) * mv[1] - Math.sin(y) * mv[0], a = q[0].q.yaw, into = -Math.sign(q[1].a[0]) * (x * Math.cos(a) - z * Math.sin(a)); this.push = into > 0.4 ? this.push + dt : 0; if (this.push > 0.33) this.climb(...q);
  },
  /* told where they are, by one who has swum along her a while and has not come to them */
  hint(dt) {
    const p = G.player; if (!(p.wet > 0.8)) { if (p.grounded) this.told = false; this.beside = 0; return; } if (this.told || !this.free(p) || G.raid && G.raid.on) return; let z = null; const s = G.sail, mine = s && s.on && s.zone === 'sea' ? s.ship.deck : null;
    if (mine && !mine.far(p.pos.x, p.pos.z)) { const l = mine.local(p.pos, _l); if (Math.abs(l.z) < SHIP.len / 2 && Math.abs(l.x) - half(l.z / (SHIP.len / 2)) < HINT.out) z = l.z - SHIP.ladder; }
    if (z === null) for (const b of this.hulls()) { if (b.deck.far(p.pos.x, p.pos.z) || Math.abs(b.q.v) > PACE) continue; const l = b.deck.local(p.pos, _l); if (b.H.out(l.x, l.z) < HINT.out && Math.abs(l.z) < b.H.L) { z = l.z - b.lines.find((q) => q.kind === 'aboard').a[2]; break; } }
    if (z === null) { this.beside = 0; return; } if (Math.abs(z) < NEAR.along) { this.beside = 0; return; } this.beside += dt; if (this.beside > HINT.secs) { this.told = true; G.emit('note', z > 0 ? SAYS.hint.fore : SAYS.hint.aft); }
  },
  heave(dt) {
    const L = this.lift, p = G.player, b = L.q.b; if (!b || p.dead || !p.down || p.down.by !== L.by) { this.lift = null; return; } L.t += dt; const k = Math.min(1, L.t / THROW.lift), u = Math.min(1, k * 1.6), v = Math.max(0, k * 1.6 - 0.6); b.deck.world(L.a[0] + (L.b[0] - L.a[0]) * v, L.a[1] + (L.b[1] - L.a[1]) * u, L.a[2] + (L.b[2] - L.a[2]) * v, _a);
    if (k < 1) { hold(p, L.by, _a.x, _a.y, _a.z); return; } const c = Math.cos(L.q.yaw), n = Math.sin(L.q.yaw), x = -n * L.q.v, z = -c * L.q.v; if (p.deck === b.deck) { p.deck = null; p.deckK = 0; } fling(p, L.by, L.e * c * THROW.side + x, THROW.up, -L.e * n * THROW.side + z); this.lift = this.on = null; this.t = 0;
  },
  /* a stranger on her planks: `runs`, the ships that are out; `now`, their clock */
  update(dt, runs, now) {
    if (this.lift) { this.heave(dt); return; } this.reach(dt); this.hint(dt); const p = G.player, q = p.dead || p.mode === 'mantle' ? null : runs.find((o) => o.b && p.deck === o.b.deck); if (!q || q.raid) { this.on = null; return; }
    if (this.on !== q) { this.on = q; this.t = 0; this.said = false; } this.t += dt; const note = (t) => { this.said = true; q.hailAt = G.t; say(q.kind === 'raider' ? 'seaship_roar' : 'seaship_hail2', p.pos, 0.5); G.emit('note', t); };
    if (q.kind === 'trader') { if (q.state === 'way' && !q.sour) { q.state = 'heave'; q.since = now; q.idle = 0; q.lies = false; note(SAYS[q.people]); } return; }
    if (q.kind === 'patrol') { q.pace = 0; if (!this.said && this.t > 1) note(SAYS.crown); return; }
    if (!this.said && this.t > THROW.warn) note(q.people === 'gate' ? SAYS.gateraider : SAYS.mark);
    /* lifted to the rail, and over it: `heave` has the way in her own space, so that it goes with her */
    if (this.t > THROW.at && !p.down && !this.lift && G.control) { const l = q.b.deck.local(p.pos, _l), t = Math.max(-0.8, Math.min(0.8, l.z / q.b.H.L)), z = t * q.b.H.L, by = { zone: 'sea', team: 'sea', pos: p.pos.clone(), yaw: 0 }; if (p.riding) p.riding = null; if (take(p, by, 'held')) { p.armed = false; const e = Math.sign(l.x) || 1; this.lift = { by, q, e, t: 0, a: [l.x, l.y, l.z], b: [e * (q.b.H.half(t) + 0.45), q.b.H.side(t) + 0.55, z] }; } }
  },
};
