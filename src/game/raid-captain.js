/* global THREE */
// A raider captain who is beaten (Session 4145). Michael, 31 Dec 2026: "I'd rather the raider captain get 'downed' when he or she is defeated, force a dialog exchange, and either ask for mercy or a
// swift death, in order to spare their crew (or themselves)."
//   down     no blow kills one of the five (`lives`, `talks`: world/raidcaptains.js has both, for Mildred): near the end of their health they are on one knee, and so the fight is over, as it was when
//            they fell (`give`, world/searaid.js). Everybody stays where they are, hands up, and nobody can be hurt: a blow you had begun is not an answer. Down on the other ship, or off it, the captain comes to you
//   asked    the ordinary talk box opens by itself (`raid:down`, game/raid-talk.js): one talk for all five, with two beginnings, for a crew still standing and for a captain who is alone
//   mercy    they get up, and so do their men. The men go home over the rail first and the captain last, and there they stand, on their feet, with nothing in their hands
//   a quick  you strike once, with what is in your hand, and the captain is dead. What they carried lies there, as it always did. The men stay on their knees, go home over the rail, and kneel there
//    death
//   after    it is kept with the world, `raid:captain:<id>`, 'spared' or 'dead', and neither leads a raider again: another of the five does, and when there is none, the mate (`lead`)
// What was settled already is kept to. Once you have refused to yield, the captain who is beaten buys their life with gold, or is let go for nothing (`beg`, game/raidyield.js; Session 3972). Strike one
// who has given up and been answered, and they all take up their axes again (`struck`, world/searaid.js; Session 4001), the captain too, who can then be killed. Mildred has a talk of her own.
import { G, say } from './ctx.js';
import { S, flag, setFlag } from './state.js';
import { TALK, Talk } from './quests.js';
import { MOVES } from './moves.js';
import { fadeTo, startTalk } from './play.js';
import { downTalk } from './raid-talk.js';
import { feel } from '../actors/mood.js';
import { Zones } from '../world/collide.js';
import { CAPTAINS } from '../world/raidcaptains.js';
import { CREW, crossTo, strengthOf } from '../world/raidcrew.js';
import { lerp, rng } from '../core/util.js';

export const FIVE = ['trade', 'greedy', 'old', 'new', 'quiet'];
/* seconds and metres. `asks`: from their going down until they speak; `hands`: how long your own hands are waited for, if they are still swinging; `near`, and `far` once `call` seconds have gone by;
   `gives`: with no answer in so long they go home, and it was mercy; `last`: how long the captain waits for the last of the men; `blow`: from your answer to your blow; `stands`: how far from them you strike */
export const DOWN = { asks: 1.5, hands: 2.4, near: 6, far: 18, call: 4, again: 6, gives: 45, last: 7, blow: 0.5, stands: 1.45, share: 1.25 };
/* (they go down at a fifth of their health and not at nothing, so they are given a quarter more of it: as many blows as before) */
for (const id of FIVE) { const c = CAPTAINS[id]; c.lives = c.talks = true; c.fight.hp = Math.round((c.fight.hp || 170) * DOWN.share); }

const V3 = THREE.Vector3, _a = new V3(), _b = new V3();
/* on one knee, a hand to the planks, and the other on the knee that is up */
const knee = () => ({ kind: 'knee', k: 0, h: 0, pose(P, an, e, h, hy) { const br = Math.sin(an.t * 2.6) * 0.02; an.f0.set(0.12, 0.12, 0.34); an.f1.set(-0.16, 0.085, -0.3); P.lw = P.rw = 1; P.lh.set(-0.2, 0.66, -0.4); P.rh.set(0.3, 0.3, -0.24); P.rd.set(0.1, -0.8, -0.5); P.twist = 0; P.lean = lerp(P.lean, 0.3 + br, e); P.head = lerp(P.head, -0.16, e); return lerp(hy, 0.5 + br * 0.2, e); } });
/* and on their feet again: not the kneeling of those who have given up, and nothing in their hands (`job`, world/raidcrew.js) */
const STOOD = { kind: 'stood', k: 0, h: 0 };

export const Captain = {
  on: false, st: '', t: 0, R: null, w: null, said: '', DOWN,
  /* until they are answered */
  get open() { return this.on && (this.st === 'down' || this.st === 'talk' || this.st === 'blow'); },
  /* whether this one will speak, now that they have given up */
  due(R) { return !!R && !R.refused && !R.broken && !!R.cap && FIVE.includes(R.cap.id) && R.cap.talks && R.men.some((f) => f.captain && f.cap && !f.dead && !f.gone); },
  /* they have given up (`turned`, game/raidyield.js): true if it is for the captain to speak here, or nobody is to */
  takes(R) {
    if (!R || !R.on || !R.cap || R.refused || !FIVE.includes(R.cap.id)) return false; if (!this.due(R)) return true;
    this.on = true; this.R = R; this.w = R.men.find((f) => f.captain && f.cap); this.said = ''; this.knee = knee(); this.go('down'); this.w.hp = Math.max(1, this.w.hp); feel(this.w, 'pain', 4); say('body_land', this.w.pos, 0.7); return true;
  },
  go(st) { this.st = st; this.t = 0; },
  settle(how) { setFlag('raid:captain:' + this.w.cap.id, how); G.emit('save'); },
  /* nobody goes home before the captain has been answered, and the captain last of them */
  waits(f) { if (!this.on) return false; if (this.open) return true; return this.st === 'home' && f === this.w && this.t < DOWN.last && (this.t < 1.6 || this.R.alive().some((o) => o !== f && (o.on === this.R.mine || o.cross))); },
  men() { return this.on ? this.R.alive().filter((f) => f !== this.w).length : 0; },

  /* each frame of their having given up */
  tick(dt) {
    if (!this.on) return; const R = this.R, w = this.w, p = G.player; this.t += dt; if (w.gone || (w.dead && this.st !== 'blow')) { this.on = false; return; }
    if (this.open) { R.t = Math.min(R.t, 1.5); /* (she is not cast off, and the crew are not sent home, over this) */ for (const f of R.alive()) f.iframe = true; }
    if (this.st === 'down') this.down(dt);
    else if (this.st === 'talk') { if (!G.talking) { if (this.said === 'mercy') this.mercy(); else if (this.said === 'death') { this.go('blow'); this.a = null; this.dark = false; p.rapt = true; } else { this.go('down'); this.t = DOWN.asks - DOWN.again; } } }
    else if (this.st === 'blow') this.blow();
  },
  down(dt) {
    const R = this.R, w = this.w, p = G.player, at = p.deck === R.hers.deck ? R.hers : R.mine;
    if (w.cross) { w.knee = null; return; }
    if (w.on !== at && !this.asked) { /* to where you are, by the nearest place there is */ const L = R.over(at); w.knee = null; if (L && L.length) { const z = at.deck.local(p.pos, _a).z; w.hurry = true; crossTo(w, at, at === R.mine ? R.side : -R.side, L.reduce((a, b) => (Math.abs(b - z) < Math.abs(a - z) ? b : a))); } if (this.t < DOWN.gives) return; }
    w.job = 'beaten'; w.knee = this.knee; this.knee.k = Math.min(1, this.knee.k + dt / 0.45);
    const d = w.dist(p), busy = this.t < DOWN.hands ? p.mode !== 'move' || !!p.act : p.mode !== 'move' && p.mode !== 'attack';
    if (this.t > DOWN.asks && this.knee.k >= 1 && d < (this.t > DOWN.call ? DOWN.far : DOWN.near) && !busy && p.grounded && !p.dead && !p.down && !p.rapt && !(p.wet > 0.5) && G.control && !G.paused && !G.talking && !Talk.id && !G.panelOpen && !G.cinematic) { this.asked = true; this.go('talk'); w.talkId = 'raid:down'; w.yaw = w.yawTo(p); startTalk('raid:down', w); this.look(); return; }
    if (this.t > DOWN.gives) this.mercy();
  },
  /* the view for the whole of this talk: all of them, down on the planks, from beside you, and over the page. (Other talks that are begun for you leave the view where it was, game/waylay.js; here whoever has
     come to speak is below it, and behind your own back.) Where there is no clear place for it, the view on their face that any talk has */
  look() {
    if (!Talk.id) return; const w = this.w, p = G.player, Z = Zones[p.zone], a0 = Math.atan2(p.pos.x - w.pos.x, p.pos.z - w.pos.z); let best = null;
    for (const da of [0.7, -0.7, 1, -1, 0.45, -0.45, 1.5, -1.5]) for (const r of [3, 2.5]) { if (best) break; const s = Math.sin(a0 + da), c = Math.cos(a0 + da); let clear = true; for (let q = 0.8; q <= r + 0.3; q += 0.25) if (Z.blocked(w.pos.x + s * q, w.pos.y + 0.7 + 0.75 * q / r, w.pos.z + c * q, 0.14)) { clear = false; break; } if (clear) best = [s * r, c * r]; }
    if (best) G.cam.frame(_a.set(w.pos.x + best[0], w.pos.y + 1.45, w.pos.z + best[1]), _b.set(w.pos.x, w.pos.y + 0.47, w.pos.z), 40, 0.6);
  },
  mercy() {
    const w = this.w; this.settle('spared'); this.go('home'); feel(w, 'calm', 6); if (w.cap.voice) say('seaship_hail2', w.pos, 0.6);
    for (const f of this.R.alive()) { f.knee = STOOD; f.iframe = false; }
  },
  /* one blow, and it is yours: with whatever is in your hand, from a step away. Too far, or with something between, and it is dark for as long as it takes to walk there */
  blow() {
    const R = this.R, w = this.w, p = G.player; if (p.dead) { this.on = false; return; }
    if (!this.a) {
      const d = w.dist(p), near = d > 0.95 && d < 2.5 && Math.abs(w.pos.y - p.pos.y) < 0.5; p.vel.x = p.vel.z = 0;
      if (!near && !this.dark) { this.dark = true; fadeTo(1, 0.3); } if (this.dark === true) { if (!G.dark() && this.t < 2) return; this.place(); this.dark = 'over'; this.t = 0; fadeTo(0, 0.5); }
      p.yaw = p.yawTo(w); w.yaw = w.yawTo(p); p.armed = true; if (this.t < DOWN.blow + (this.dark ? 0.4 : 0)) return;
      const def = MOVES[p.hand.answer] || MOVES.riposte; this.a = p.startMove(def); p.mode = 'attack'; this.a.aim = w; this.a.aimYaw = p.yaw; this.a.lungeK = Math.min(1, Math.max(0.05, (w.dist(p) - 1.2) / ((def.lunge && def.lunge[2]) || 1.2))); return;
    }
    const df = this.a.def, lands = df.hit ? df.hit[0] + 0.03 : df.loose || 0.4; if (!w.dead) { if (this.a.t >= lands || p.act !== this.a) this.fell(); return; }
    if (p.act === this.a && this.t < 4) return; p.rapt = false; this.settle('dead'); this.on = false; for (const f of R.alive()) { f.iframe = false; feel(f, 'sad', 8); }
  },
  /* where you stand to do it: before them, where there is room */
  place() {
    const w = this.w, p = G.player, D = w.deck || this.R.mine.deck, Z = Zones[p.zone], a0 = Math.atan2(p.pos.x - w.pos.x, p.pos.z - w.pos.z); let best = null, off = 1e9;
    for (const da of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) { const x = w.pos.x + Math.sin(a0 + da) * DOWN.stands, z = w.pos.z + Math.cos(a0 + da) * DOWN.stands, q = { x, z }; let n = 0; while (n < 6 && Z.resolve(q, p.radius + 0.05, w.pos.y, p.height || 1.8)) n++; const e = Math.hypot(q.x - x, q.z - z) + (n > 5 ? 5 : 0) + Math.abs(da) * 0.05; if (e < off) { off = e; best = q; } }
    p.pos.set(best.x, Z.groundAt(best.x, best.z, w.pos.y + 0.6), best.z); p.vel.set(0, 0, 0); p.deck = D; p.deckK = 1; p.grounded = true; if (p.anim) p.anim.started = false;
  },
  fell() {
    const R = this.R, w = this.w, p = G.player, d = w.dist(p) || 1, kx = (w.pos.x - p.pos.x) / d, kz = (w.pos.z - p.pos.z) / d; w.headPos(_a); R.gaveT = G.t; /* (this blow was asked for: it is not one struck at somebody who has given up) */
    w.cap = { ...w.cap, lives: false }; w.iframe = false; w.knee = null; w.hp = 0; say('crit', w.pos); if (G.fx && !G.noDraw) G.fx.spark(_a, 'hit', 18, kx, kz); G.hitstop = Math.max(G.hitstop, 0.16); w.onDie(p, kx, kz);
  },
  /* one of them was struck once they had been answered: the captain is one of them again, and may be killed */
  broken(R) { for (const f of R.men) if (f.captain && f.cap && FIVE.includes(f.cap.id)) { f.cap = { ...f.cap, lives: false }; f.knee = null; } this.end(); },
  end() { if (this.on && this.st === 'blow' && G.player) { G.player.rapt = false; if (G.dark()) fadeTo(0, 0.5); } this.on = false; this.asked = false; this.st = ''; this.w = null; },

  /* ---------------- before and during the fight (world/crewfight.js, each frame of a raid) ---------------- */
  /* whose ship she is, if the one who was rolled for her is dead or was let go: another of the five, off a stream of the ship and the day; or the mate alone */
  lead(R) {
    if (this.q === R.q) return; this.q = R.q; this.none = false; if (R.men.length || !FIVE.includes(R.cap.id) || !flag('raid:captain:' + R.cap.id)) return;
    const L = FIVE.filter((id) => !flag('raid:captain:' + id)), T = rng('raid:next:' + R.q.id + ':' + S.w.day + ':' + (S.w.seed || 0)); let n = T() * L.reduce((a, id) => a + CAPTAINS[id].often, 0);
    if (!L.length) { this.none = true; /* (and Mildred has nobody to name) */ R.gone.add(CREW.findIndex((o) => o.captain)); R.hailed = true; return; } R.cap = CAPTAINS[L.find((id) => (n -= CAPTAINS[id].often) < 0) || L[0]]; R.strong = strengthOf(R.cap, R.more);
  },
  /* one shot down to nothing on their own deck before the ships have met gives up as soon as they have */
  watch(R) { if ((R.phase === 'hook' || R.phase === 'lashed') && !R.broken && !R.refused && FIVE.includes(R.cap.id)) { const w = R.men.find((f) => f.captain && f.cap && !f.dead && !f.gone); if (w && !w.cross && w.hp <= 1) R.give(); } },
};
TALK['raid:down'] = Object.assign(downTalk({ alone: () => !Captain.men(), act: (k) => { Captain.said = k; } }), { ends: true });
