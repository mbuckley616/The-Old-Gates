/* global THREE */
// When raiders beat you (Session 3972). Michael, 28 Dec 2026: "Maybe if you're 'killed', their leader (or whoever is left) will ask you to yield and give up your gold. You can decline, but you will
// have to keep fighting with basically one hit left, and may actually die at that point. They may also take any trade goods you've purchased while out at sea."
//   - In a raid (world/searaid.js), once a raid, a blow of THEIRS that would kill puts you on one knee instead (`spare`, asked by Player.onDie). The sea, a fall and anybody else kill as they always do.
//   - The raid's phase is then 'parley' and nobody strikes. They stand round you; whoever leads them comes over: one of five captains (world/raidcaptains.js; Session 4001), or, that one dead, the mate or whoever is left (`speaker`). Struck down while she is still
//     off, or by an arrow at the wheel, or if he cannot get to you in `YIELD.wait` seconds: the picture goes dark, and when it comes back she is alongside and he stands there (`stage`).
//   - The price is named before you answer: with most a third of the coin on you, and the trade goods in your pack (`WARES`, game/wares.js; what each asks is `TERMS`, raid-talk.js). Nothing else, ever: not gear, chests, nor the ship.
//     With less than `POOR` gold and no goods it is another talk.
//   - Yield: it is handed over, they go home over the rail, and in the dark she casts off; you are at your own wheel. No raider makes for you for `YIELD.days` days (`spared`, the world's
//     flag 'raid:paid': the day).
//   - Refuse: up with health for one blow, `grace` seconds in which nothing lands, `dry` before the flask can be had. They give ground; one throws down his axe and goes home; their
//     captain hangs back until `first` of his men are down; and all are a little slower to begin a blow (`Raid.refused`, world/raidcrew.js). To fall again is to die. Win, and whoever leads them asks YOU (`beg`).
//   - One of the five asks for nothing (`kill`): she hears you out, or does not, and it is an ordinary death. Nor does anybody ask, once you have struck one with his hands up (`Raid.broken`).
// The words are game/raid-talk.js's. Nobody of a crew or beside you is asked for, taken or hurt.
import { G, say } from './ctx.js';
import { ITEMS, S, earn, flag, pay, setFlag, take } from './state.js';
import { TALK, Talk } from './quests.js';
import { WARES } from './wares.js';
import { after, fadeTo } from './play.js';
import { stopFor } from './waylay.js';
import { quote, raidTalk } from './raid-talk.js';
import { feel } from '../actors/mood.js';
import { Captain } from './raid-captain.js';   /* and when it is their captain who is beaten, and you have refused them nothing (Session 4145) */
import { lambert } from '../render/shared.js';
import { Zones } from '../world/collide.js';
import { SHIP } from '../world/ship.js';
import { SeaShips } from '../world/seaships.js';
import { MOVES } from './moves.js';
import { CREW, crossTo, toAxe, vanish } from '../world/raidcrew.js';
import { damp, lerp, rng, sat } from '../core/util.js';

/* seconds, metres and shares; first guesses */
export const YIELD = { days: 7, wait: 11, near: 2.1, least: 1.7, round: 2.25, up: 0.8, health: 5, grace: 1.4, dry: 8, back: 2.0, woken: 1 / 3, ask: 0.2, slow: 0.15, first: 4 };
/* and clicking at them is not the way out of it: the rule of actors/clearing.js, as the fort's outlaws have it (Session 3925). Their captain is not stopped by the second blow running, nor they by the third */
const PLACES = [[0, 1], [0.25, 1], [-0.25, 1], [0.5, 1], [-0.5, 1], [0.8, 1], [-0.8, 1], [0, 1.15], [1.1, 1], [-1.1, 1]];
const STANDS = { within: 2, swung: 1.6, secs: 9, cools: 1, knocks: 2, knock: 1.2, firm: 2, keeps: 0.4, earned: 1, missed: 0.8, steady: 5, trade: 2 };
const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), KNEEL = { kind: 'knee', k: 0, h: 0, give: 0 };
/* on one knee, a hand to the planks; `give`: the other holding something up */
KNEEL.pose = (P, an, e, h, hy) => {
  const br = Math.sin(an.t * 3.4), g = KNEEL.give; an.f0.set(0.12, 0.12, 0.34); an.f1.set(-0.16, 0.085, -0.3);
  P.lw = 1; P.lh.set(-0.2, 0.62, -0.4); P.rw = 1; P.rh.set(lerp(0.3, 0.1, g), lerp(0.3 + br * 0.006, 1.02, g), lerp(-0.2, -0.56, g)); P.rd.set(0.2, lerp(-0.7, 0, g), -0.7); P.twist = 0; P.lean = lerp(P.lean, 0.34 - 0.14 * g + br * 0.03, e); P.head = lerp(P.head, 0.3, e);
  return lerp(hy, 0.5 + br * 0.005, e);
};
/* and one of them, who asks */
export const BEG = { kind: 'knee', k: 1, h: 0, pose(P, an, e, h, hy) { an.f0.set(0.12, 0.12, 0.34); an.f1.set(-0.16, 0.085, -0.3); P.lw = P.rw = 1; P.lh.set(-0.22, 0.95, -0.42); P.rh.set(0.22, 0.95, -0.42); P.rd.set(-0.3, 0.6, -0.7); P.lean = 0.12; P.head = 0.2; return lerp(hy, 0.5, e); } };

/* what they ask of one who carries this */
export function price(key = 'captain') {
  return quote(key, S.c.gold, S.c.inv.filter((q) => WARES[q[0]] && q[1] > 0).map((q) => [q[0], q[1]]), (id) => ITEMS[id].name);
}

export const Yield = {
  on: false, st: '', t: 0, R: null, who: null, asked: null, begs: false, ended: '', props: [],
  /* no raider makes for one who has paid, for so long */
  spared() { const d = flag('raid:paid'); return typeof d === 'number' && S.w.day - d < YIELD.days; },
  /* the blow that would have killed: whether it is this instead */
  spare(p, from) {
    if (this.on && p === G.player && this.st === 'kill') { this.died(); return false; }
    const R = G.raid; if (!R || !R.on || !from || from.raid !== R || this.on || R.refused || R.broken || p !== G.player || p.zone !== 'sea' || !['shoot', 'close', 'throw', 'fly', 'hook', 'lashed'].includes(R.phase)) return false;
    this.fall(R.phase !== 'lashed' || !this.aboard()); return true;
  },
  aboard() { const R = G.raid, p = G.player; return !!R.mine && !!R.hers && !(p.wet > 0.5) && (R.mine.has(p.pos) || R.hers.has(p.pos)); },
  go(st) { this.st = st; this.t = 0; },
  /* down: `dark` when there is nobody near enough to see it from here */
  fall(dark, then) {
    const p = G.player, R = G.raid, s = G.sail; if (R.cutting) R.drop(); if (s.helm) s.letGo(); this.on = true; this.R = R; this.asked = null; this.begs = false; this.ended = ''; this.swung = false; this.dark = dark; this.then = then || null; this.who = null; this.placed = 0; this.go('fall');
    p.hp = 1; p.act = null; p.block = false; p.mode = 'move'; p.target = null; p.gliding = p.leaping = p.sneak = false; p.charge = -1; p.post = 0; p.vel.x = p.vel.z = 0; p.rapt = true; KNEEL.k = 0; KNEEL.give = 0; p.knelt = KNEEL; p.upT = G.t + 1; G.hitstop = Math.max(G.hitstop, 0.12); G.cam.shake(0.5); say('stagger', p.pos); feel(p, 'pain', 3);
    R.set('parley'); this.stop();
  },
  /* every one of them leaves off (and those who have only now stood up on her) */
  stop() { for (const f of this.R.men) if (!f.dead && !f.gone && f.job !== 'ring' && !f.quit) { if (f.act) f.act = null; f.release(); if (f.mode !== 'move') f.mode = 'move'; f.ai = 'idle'; f.job = 'ring'; f.at = null; } },
  /* the captain; the mate; or, with both of those dead, the first of whoever is left */
  speaker() {
    const L = this.R.alive().filter((f) => !f.quit), m = L.find((f) => f.captain && f.cap) || L.find((f) => f.iron) || L[0]; if (!m) return null;
    if (!m.cap) { m.captain = true; m.name = 'The Mate'; this.R.fell = false; } this.key = m.cap ? m.cap.key : 'mate'; m.talkId = 'raid:' + this.key; return m;
  },
  /* where each stands: whoever speaks before you, and the rest about you */
  spots() {
    const p = G.player, R = this.R, D = p.deck || R.mine.deck, S0 = R.mine.deck === D ? R.mine : R.hers, A = [1.25, -1.25, 2.1, -2.1, 3.0];
    for (const f of [this.who, ...R.alive().filter((o) => o !== this.who)]) {
      if (f.cross || f.on !== S0) continue; const led = f === this.who; if (led && f.at) continue; const a = led ? 0 : f.turn !== undefined && f.at ? f.turn : (f.turn = A[this.ring++ % A.length]), r = led ? 1.45 : YIELD.round;
      f.at = this.clear(f, D, p.yaw + a, r); /* on her planks: she sails on under them */
    }
  },
  /* a place where nothing leans on him: put half into her side, a man is moved off his mark a little every frame, and goes back to it, for as long as he stands there (Session 4001) */
  clear(f, D, yaw, r) {
    const p = G.player, Z = Zones[p.zone]; let best = null, off = 1e9;   /* (asked of the zone and not of the deck: the other ship lies alongside, and it is her side that leans in) */
    for (const [da, k] of PLACES) {
      const a = yaw + da, x = p.pos.x - Math.sin(a) * r * k, z = p.pos.z - Math.cos(a) * r * k, q = { x, z }; let n = 0; while (n < 6 && Z.resolve(q, f.radius + 0.08, p.pos.y, f.height || 1.8)) n++;
      const e = Math.hypot(q.x - x, q.z - z) + (n > 5 ? 5 : 0) + Math.abs(da) * 0.3; if (e < off) { off = e; const l = D.local(_a.set(q.x, p.pos.y, q.z), _a); best = [l.x, l.z]; }
    }
    return best;
  },

  /* the raid's own step, for as long as it is 'parley' (world/searaid.js) */
  tick(dt) {
    const p = G.player, R = this.R; if (!this.on) return; this.t += dt; if (this.st !== 'rise' && this.st !== 'kill') { p.rapt = this.st !== 'talk'; p.upT = Math.max(p.upT, G.t + 0.3); if (p.grounded && !G.talking) p.vel.x = p.vel.z = 0; p.hp = Math.max(1, p.hp); }
    KNEEL.k = this.st === 'rise' ? Math.max(0, KNEEL.k - dt / 0.6) : Math.min(1, KNEEL.k + dt / 0.45); KNEEL.give = damp(KNEEL.give, this.st === 'hand' && this.t < 1.3 && this.ended !== 'let' ? 1 : 0, 8, dt); for (const f of R.men) if (!f.dead && !f.gone) f.iframe = this.st !== 'rise'; if (this.st !== 'rise' && this.st !== 'hand' && this.st !== 'kill') this.stop();
    this.carry(dt);
    if (this.st === 'fall') { if (R.men.length < CREW.length) return; if (!this.who) { this.who = this.speaker(); this.ring = 0; if (!this.who) { this.over(); p.rapt = false; p.knelt = null; R.set('lashed'); return; } } if (this.dark) { if (this.t > (this.then ? 0 : 1)) this.stage(); return; } this.gather(); }
    else if (this.st === 'dark') this.set();
    else if (this.st === 'talk') { if (!G.talking) { if (!this.ended) { this.go('fall'); this.t = 9; } else this.answer(); } }
    else if (this.st === 'hand') this.handed();
    else if (this.st === 'rise') this.rise();
    else if (this.st === 'kill') this.kill();
  },
  gather() {
    const R = this.R, p = G.player, w = this.who, at = p.deck === R.hers.deck ? R.hers : R.mine;
    if (w.on !== at && !w.cross) { const L = R.over(at); if (L && L.length) { const z = at.deck.local(p.pos, _a).z; crossTo(w, at, at === R.mine ? R.side : -R.side, L.reduce((a, b) => (Math.abs(b - z) < Math.abs(a - z) ? b : a))); w.hurry = true; } }
    this.spots(); if (!w.cross && w.on === at && w.dist(p) < YIELD.near && this.t > YIELD.least && p.grounded) { this.speak(); return; } if (this.t > YIELD.wait) this.stage();
  },
  speak() {
    this.asked = this.asked || price(this.key); const L = this.who.cap; if (L && L.kills && !this.then && rng('raid:deaf:' + this.R.q.id + ':' + S.w.day + ':' + (S.w.seed || 0)).chance(L.deaf) && this.R.deaf) { this.kill(); return; } this.go('talk'); G.player.rapt = false; if (this.then) { const f = this.then; this.then = null; this.ended = f; this.answer(); return; } stopFor(this.who.talkId, this.who);
  },

  /* she who asks for nothing: she lifts the blade, there is time to see it, and it comes down. The blow is one like any other, and so is the death (Session 4001) */
  kill() {
    const p = G.player, w = this.who; if (this.st !== 'kill') { this.go('kill'); p.rapt = true; this.swung = false; return; } p.upT = Math.min(p.upT, G.t); p.hp = 1;
    if (this.t > 0.7 && !this.swung) { this.swung = true; w.iframe = true; w.begin(MOVES.f_chop, p, w.dist(p)); } if (this.t > 4 && !p.dead) { p.hp = 0; p.onDie(w, 0, 0); }
  },
  /* it is death after all */
  died() { const p = G.player; p.knelt = null; p.rapt = false; this.over(); },

  /* in the dark: she is laid alongside, and they stand round you on your own deck */
  stage() { if (this.st === 'dark') return; this.go('dark'); this.placed = 0; fadeTo(1, this.then ? 0.01 : 0.45); },
  set() {
    if (!G.dark()) return; const R = this.R, q = R.q, b = q.b, p = G.player, y = SeaShips.you(), M = R.mine;
    if (!this.placed) { this.placed = 1; R.throwing = null; R.tail = null; R.held = [R.side * R.lying, 0.5, 0]; R.rv = [0, 0, 0]; R.put(q, y, R.held); R.was = R.held; q.v = y.v; b.sea.at = -9; b.fresh = true; R.pair(b); G.sail.trim(0); return; }
    if (this.placed++ < 3) return; const D = M.deck, stand = (f, S0, x, z) => { S0.deck.world(x, S0.deck.body.groundAt(x, z, S0.floor(z) + 0.3), z, f.pos); f.vel.set(0, 0, 0); f.deck = f.homeDeck = S0.deck; f.deckK = 1; f.on = S0; f.grounded = true; f.cross = null; f._way = null; f.at = null; };
    p.deck = D; D.world(0.5, SHIP.waist + 0.02, -1.4, p.pos); p.vel.set(0, 0, 0); p.deckK = 1; p.grounded = true; p.wet = 0; p.mode = 'move'; p.act = null; p.yaw = G.cam.yaw = D.yaw - R.side * Math.PI / 2; G.cam.pitch = 0.1; G.cam.init = false;
    let n = 0; this.ring = 0; for (const f of R.alive()) { toAxe(f); f.hands = null; if (f === this.who || (n < 3 && !f.quit && !f.captain && n++ < 3)) stand(f, M, 0, 0); else stand(f, R.hers, f.spot[0], f.spot[1]); }
    this.spots(); for (const f of [...R.alive(), this.who]) if (f.at && f.on === M) { D.world(f.at[0], D.body.groundAt(f.at[0], f.at[1], M.floor(f.at[1]) + 1.2), f.at[1], f.pos); f.yaw = f.yawTo(p); }
    KNEEL.k = 1; this.dark = false; this.go('fall'); this.t = YIELD.least - 0.6; fadeTo(0, 0.6);
  },

  /* ---------------- and what you said ---------------- */
  act(k) { this.ended = k; if (k === 'third') { this.asked = price('captain'); this.ended = 'yield'; } },
  answer() { const k = this.ended; if (k === 'refuse') { this.refuse(); return; } if (k === 'kill') { this.kill(); return; } this.go('hand'); this.sent = false; const P = this.asked, w = this.who; this.got = [];
    if (k === 'let') return; const purse = k === 'all' ? S.c.gold : P.coin; if (purse > 0) this.toss('purse', w); if (k === 'yield' && P.goods.length) { const o = this.R.alive().find((f) => f !== w && f.at && !f.cross) || w; this.toss('bale', o, 0.5); }
    if (purse > 0) pay(purse); if (k === 'yield') for (const [id, n] of P.goods) take(id, n); if (purse > 0) G.emit('note', '−' + purse + ' gold'); if (k === 'yield') for (const [id, n] of P.goods) G.emit('note', '−' + (n > 1 ? n + ' × ' : '') + ITEMS[id].name);
  },
  /* what is handed over goes from your hand to his, and home with him */
  toss(kind, to, wait = 0) {
    const m = kind === 'purse' ? new THREE.Mesh(new THREE.SphereGeometry(0.085, 9, 7), lambert({ color: 0x6b4a2c })) : new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.26, 3, 9), lambert({ color: 0xa8946a })); if (kind === 'purse') m.scale.set(1, 1.15, 1); m.castShadow = true; m.visible = false; G.scene.add(m); this.props.push({ m, to, kind, t: -wait - 0.45, had: false });
  },
  carry(dt) {
    for (const o of this.props) { o.t += dt; if (o.t < 0 || o.to.gone) { o.m.visible = false; continue; } o.m.visible = true; G.player.anim.hand(1, _a); o.to.anim.hand(o.kind === 'purse' ? 1 : -1, _b); const u = sat(o.t / 0.55); o.m.position.lerpVectors(_a, _b, u); o.m.position.y += Math.sin(u * Math.PI) * 0.35 - (u >= 1 ? 0.1 : 0); if (u >= 1 && !o.had) { o.had = true; say(o.kind === 'purse' ? 'coin' : 'equip_iron', o.m.position, 0.9); } if (o.kind === 'bale') o.m.rotation.z = 1.4; }
  },
  drop() { for (const o of this.props) { o.m.removeFromParent(); o.m.geometry.dispose(); o.m.material.dispose(); } this.props = []; },
  handed() {
    const R = this.R; if (!this.sent && this.t > 1.9) { this.sent = true; say('seaship_hail2', this.who.pos, 0.7); }
    /* home over the rail, each by a place of his own */
    if (this.sent && this.t < 90) { const L = R.over(R.hers); if (L && L.length) { const busy = R.men.filter((f) => f.cross).map((f) => f.cross.z); for (const f of R.alive()) if (f.on === R.mine && !f.cross) { f.at = null; const z = R.hers.deck.local(f.pos, _a).z, N = L.filter((v) => !busy.some((b) => Math.abs(b - v) < 1.1)).sort((a, b) => Math.abs(a - z) - Math.abs(b - z)); if (!N.length) continue; busy.push(N[0]); crossTo(f, R.hers, -R.side, N[0]); } } }
    const left = R.alive().some((f) => f.on === R.mine); if (this.t > (left ? 8.5 : 4) && !this.leaves) { this.leaves = true; R.cry('seaship_horn', 'horn', 0.7); fadeTo(1, 0.7, () => this.wheel()); }
  },
  /* she is gone from your side, and you are at your wheel */
  wheel() {
    const R = this.R, p = G.player, s = G.sail, y = SeaShips.you(), q = R.q; if (!this.on || !R.on || p.dead) return; for (const f of [...R.men]) if (!f.gone && G.foes.includes(f)) vanish(f); R.men = []; R.enlisted = null; if (q.b) { R.unpair(q.b); q.b.sea.at = -9; q.b.fresh = true; } say('raid_cut', p.pos, 0.8);
    R.throwing = R.tail = R.held = null; R.put(q, y, [R.side * 48, -34, -R.side * 0.5]); q.head = q.want = q.yaw; q.v = 9; this.over(); R.leave('off'); p.rapt = false; p.knelt = null; p.mode = 'move'; p.hp = Math.max(p.hp, Math.round(p.hpMax * YIELD.woken)); const D = s.ship.deck; D.world(0, SHIP.quarter, SHIP.helm[2] + 0.74, p.pos); p.deck = D; p.deckK = 1; p.vel.set(0, 0, 0); p.grounded = true; p.yaw = G.cam.yaw = s.yaw; G.cam.pitch = 0.14; G.cam.init = false; s.take();
    setFlag('raid:paid', S.w.day); after(1.2, () => G.emit('note', 'They will let you be for a week.')); fadeTo(0, 1); G.emit('save');
  },
  over() { this.drop(); this.on = false; this.leaves = false; this.who = null; this.st = ''; },

  refuse() {
    const R = this.R, p = G.player; this.go('rise'); p.rapt = true; p.hp = Math.min(YIELD.health, p.hpMax); p.upT = G.t + YIELD.up + YIELD.grace; p.dryT = G.t + YIELD.up + YIELD.dry; p.armed = true; p.combatT = G.t; p.stam = p.stamMax; say('sheathe', p.pos, 0.1); R.refused = true; this.downs = R.downs;
    const L = R.alive().filter((f) => f.on === (p.deck === R.hers.deck ? R.hers : R.mine) && !f.cross); for (const f of L) { feel(f, 'afraid', 3.5); f.job = 'back'; f.at = null; }
    for (const f of R.alive()) f.k = { ...f.k, parked: f.captain ? STANDS : { ...STANDS, firm: 3 } };
    /* one of them has seen enough */
    const one = L.filter((f) => f !== this.who && !f.captain); if (one.length > 1) { const f = one[one.length - 1]; this.quits(f); }
  },
  quits(f) { f.quit = true; f.anim.hold(null, null); say('equip_iron', f.pos, 1); this.home(f); },
  /* one who wants no more of it goes back over, as soon as there is a place to go by */
  home(f) { const R = f.raid, L = R.over(R.hers), z = R.hers.deck.local(f.pos, _a).z; if (f.on === R.mine && L && L.length) crossTo(f, R.hers, -R.side, L.reduce((a, b) => (Math.abs(b - z) < Math.abs(a - z) ? b : a))); else f.job = 'beaten'; },
  rise() {
    const R = this.R, p = G.player; if (this.t > YIELD.up) { p.rapt = false; p.knelt = null; } if (this.t < YIELD.back) return; p.knelt = null; p.rapt = false; this.on = false; this.drop(); this.st = '';
    let k = 0; for (const f of R.alive()) { f.iframe = !!f.quit; if (f.quit) continue; f.ai = 'fight'; f.job = f.on === f.raid.hers ? 'post' : 'over'; f.cool = 0.5 + 0.6 * k++; }
    R.set('lashed'); R.sentAt = 0;
  },

  /* ---------------- they are beaten, and you had said no (world/searaid.js, `give`) ---------------- */
  turned() { this.R = G.raid; if (Captain.takes(this.R)) return; const was = this.key; this.who = this.speaker(); if (!this.who) { this.unask(); return; } this.asked = this.asked && was === this.key ? this.asked : price(this.key); this.begs = true; this.ended = ''; this.heard = false; this.t = 0; this.who.knee = BEG; },
  /* nobody asks any more: one of them was struck with his hands up */
  unask() { Captain.broken(G.raid); if (this.who) this.who.knee = null; this.begs = false; this.heard = true; this.talks = false; },
  /* (he who wanted half offers a third, as anybody would) */
  back() { return Math.max(20, this.key === 'greedy' ? price('captain').coin : this.asked ? this.asked.coin : 0); },
  /* he waits where he is until he has been heard, or you have gone */
  waits(f) { return Captain.waits(f) || this.begs && !this.heard && f === this.who && this.t < 40; },
  hear() { if (this.heard || G.talking) return; stopFor(this.who.talkId, this.who); this.talks = true; },
  begging(dt) {
    Captain.tick(dt);
    if (!this.begs || this.heard || !this.who) return; this.t += dt; const p = G.player, w = this.who; if (w.dead || w.gone) { this.heard = true; return; }
    if (this.talks) { if (G.talking) return; this.talks = false; this.heard = true; w.knee = null; if (this.ended === 'paid') earn(this.back()); return; }
    if (this.t > 1.5 && w.dist(p) < 5 && Math.abs(w.pos.y - p.pos.y) < 1.2 && !w.cross && p.mode === 'move' && p.grounded && !p.act && !p.down && !(p.wet > 0.5) && G.control && !G.paused && !Talk.id && !G.panelOpen) this.hear(); else if (this.t > 40) { this.heard = true; w.knee = null; }
  },
  /* the raid is over, however it was */
  end() { Captain.end(); const p = G.player; if (this.on && p) { p.rapt = false; if (G.dark()) fadeTo(0, 0.6); } if (p && p.knelt === KNEEL) p.knelt = null; this.over(); this.begs = this.heard = this.talks = false; this.asked = null; },
};
const TERMS_TALK = raidTalk({ price: (key) => (key === Yield.key && Yield.asked) || price(key), begs: () => Yield.begs, back: () => Yield.back(), act: (k) => Yield.act(k) }); for (const k in TERMS_TALK) TALK[k] = Object.assign(TERMS_TALK[k], { ends: true });   /* his last word is the last: a threat is not a chat (Talk, game/quests.js; Session 4165) */
