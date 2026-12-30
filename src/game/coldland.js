/* global THREE */
// The cold (Session 3988). Michael, 28 Dec 2026, for the Mark: "The sea should be deadly regardless, but there should be a Cold meter for survival, that can be managed
// if you have the right clothing / go near a fire. Should be like Skyrim survival mode, but maybe a bit more forgiving."
//   WHERE. A country is cold by one row on its definition (world/regions.js; the sea's is SEA), and nothing else need be told:
//     cold: { air: 1, wind: 0.5, sea: true, at(x, y, z) }
//       air   how cold it is by day out of the wind: 1 is snow. A number
//       wind  how hard it can blow, 0 to 1. It comes and goes by the hour (`gust`)
//       sea   true: its water kills
//       at    asked where, 0 to 1 of `air`: for a country only part of which is cold. Left out, all of it is
//   No country has a row yet. On the test links alone (the world's flag `cold`) the rows of TRY stand in: the ice at sea, and the snow over the vale.
//   HOW FAST. `S.c.cold` runs from 0, warm, to 100. It moves by one sum, so many a second, read off the game's clock and never the frame: how hard the place pulls
//     (`pull`: day, night, wind, wet through, sheltered, on the run) less what is worn (`WARM`, each thing's points), over `COLD.secs`. When what is worn is worth
//     more than the place takes, it comes back by itself, slowly. A fire brings it back in seconds; so does a room, more slowly.
//   WHAT IT DOES. Three steps (`STEP`): told, at a quarter; shivering, at half, and stamina comes back slowly; freezing, at three quarters, and the top of the health
//     bar is held away, up to `COLD.held` of it, and given back as you warm. It takes no more than that: on land the cold kills nobody.
//   THE SEA. Whatever is worn, `COLD.sea` seconds in it and then your health runs out in `COLD.last` more. Soup gives `COLD.soup` seconds. Out of it you are wet.
//   A BATH. A zone may say of its water that it is a hot bath or a plunge full of ice (`bath(x, z)` on it: 'hot', 'ice' or nothing; Session 4089). The ice takes you to shivering in four seconds
//     and no further, and does no harm; the hot gives it all back in a few, and fifteen seconds in it leave you warmed through (`setWarmed`, game/state.js): a fifth less cold for a day.
//   It stands still in a menu, in a talk and in a scene. Only ice's own creatures strike with cold (`BITE`); no enemy and no companion feels it.
import { G, say } from './ctx.js';
import { ITEMS, S, blowsLeft, chillTo, coldPace, count, flag, setFlag, setWarmed, warmed, WARMED } from './state.js';
import { REGIONS } from '../world/regions.js';
import { shelterAt } from '../world/shelter.js';
import { underAt } from '../world/under.js';
import { Zones, isOpen } from '../world/collide.js';
import { THINGS } from '../world/seachart.js';
import { SEA } from '../world/sea.js';
import { ColdCamp } from '../world/coldcamp.js';
import { SWIM } from '../actors/player.js';
import { U, yours } from '../render/shared.js';
import { clamp, damp, hash2, lerp, smooth } from '../core/util.js';
import { frostEdge, flame } from '../ui/coldmeter.js';

export const COLD = {
  secs: 360,                                                        /* from warm to 100 with nothing on, by day, out of the wind */
  night: 0.4, wind: 0.4, wet: 0.8, roof: 0.3, run: 0.15, torch: 0.3, /* what each adds to a pull of 1, or takes from it */
  point: 0.12, back: 1.5,                                           /* what a point of warmth takes from it; how much faster it comes back by itself than it went */
  fire: 22, near: 2.8, far: 7.5, room: 60,                          /* seconds beside a fire from 100 to 0; how near is beside it, and where it is not felt; seconds in a room */
  sea: 22, last: 8, soup: 10, dry: 12, damp: 120,                   /* seconds in the sea, and of dying in it; soup's; to dry by a fire, and without one */
  stam: [1, 1, 0.6, 0.4], held: 0.4, bite: 9,
  ice: 17, most: 66, bath: 13,                                      /* a second in a plunge full of ice, and how far it goes; a second in a hot bath */
};
export const STEP = [0, 25, 50, 75], stepOf = (v) => (v >= 75 ? 3 : v >= 50 ? 2 : v >= 25 ? 1 : 0);
/* what a thing that is worn is worth. A thing with no row here is worth its place's (`PLACE`), or a little if it is of metal */
export const WARM = {
  travel_clothes: 1.5, leather_jerkin: 2, studded_coat: 3, sack_cape: 1, blue_cloak: 2.5, hide_cloak: 2.5, striped_cloak: 2.5, check_cloak: 2.5, crimson_cloak: 2, sea_cloak: 3, fur_cloak: 5,
  leather_cap: 1, deerhide_hood: 1.5, deerhide_gloves: 1, deerhide_boots: 1, otter_boots: 1.5, dawn_circlet: 0,
};
const PLACE = { body: 2, cloak: 2, head: 1, hands: 0.5, legs: 0.5 }, METAL = { body: 1, cloak: 1, head: 0.5, hands: 0, legs: 0 };
/* a cloak that is fed by embers is warm as long as it is fed; and two things that never go out, carried */
const FED = 5, SPENT = 1, CARRIED = { keeper_coal: 1.5, warm_cinder: 1.5 }, FOOD = { orla_soup: 45, wine: 12, pie: 8 }, SOUP = 4;
export const warmthOf = (id) => { const it = ITEMS[id]; if (!it) return 0; if (it.type === 'cloak' && it.charge) return blowsLeft(id) > 0 ? FED : SPENT; return WARM[id] ?? ((it.heavy ? METAL : PLACE)[it.type] || 0); };
export const worn = () => { let n = 0; for (const s of ['body', 'cloak', 'head', 'hands', 'legs']) n += warmthOf(S.c.equip[s]); for (const k in CARRIED) if (count(k)) n += CARRIED[k]; return n; };

/* the rows of the test links: within hail of the ice, and the snow over the vale */
const TRY = {
  sea: { air: 1, wind: 0.4, sea: true, at: (x, y, z) => (THINGS.ice ? smooth(700, 560, Math.hypot(x + SEA.origin[0] - THINGS.ice.x, z + SEA.origin[1] - THINGS.ice.z)) : 0) },
  vale: { air: 1, wind: 0.6, at: (x, y) => smooth(320, 350, y) },
};
export const rowOf = (zone) => (zone === 'sea' ? SEA.cold : REGIONS[zone] && REGIONS[zone].cold) || (flag('cold') ? TRY[zone] : null) || null;
/* the wind of an hour, 0 to 1: it is slack for some and blows for some. `cold` = 'wind' or 'still' on a link holds it */
export const gust = (day, hour) => { const f = flag('cold'); if (f === 'wind') return 1; if (f === 'still') return 0; const t = day * 24 + hour, i = Math.floor(t / 2), k = smooth(0, 1, t / 2 - i), r = (n) => hash2(n, 7, 3988); return smooth(0.3, 0.9, lerp(r(i), r(i + 1), k)); };
/* the sum: `o` is { air, night, wind, wet, roof, run, torch, points }; what it comes to in points of `S.c.cold` a second */
export function pace(o) {
  const C = COLD, pull = o.air * (1 + C.night * (o.night || 0) + (o.roof ? -C.roof : C.wind * (o.wind || 0))) + C.wet * (o.wet || 0) - (o.run ? C.run : 0) - (o.torch ? C.torch : 0), net = pull - C.point * (o.points || 0);
  return net * 100 / C.secs * (net < 0 ? C.back : 1);
}

/* who strikes with it: the creature of ice and the thing in the ice (a blow that is guarded does not land, and brings none) */
const BITE = new Set(['ice', 'icebound']);
const SAY = [null, 'You are getting cold.', 'You are shivering. Your strength comes back slowly.', 'You are freezing. Get to a fire.'];
const KILLS = 'The water here kills in half a minute, whatever you wear.';
const _f = new THREE.Vector3(), _h = new THREE.Vector3();

export const ColdLand = {
  on: false, row: null, air: 0, wind: 0, heat: 0, rate: 0, sea: 0, wet: 0, step: 0, coming: 0, hp0: 0, breathT: 0, shakeT: 0, beatT: 0, warmWas: 0, bath: null, soak: 0, gasp: 0, t: 0, seen: 0, bare: 0, held: false,
  /* how far under you are held: the sea is the open water, and not a room of a ship below it or a skater's ice */
  inSea(p) { return !!(this.row && this.row.sea && this.air > 0.3 && !p.water && (p.mode === 'dive' || p.wet > SWIM.deep)); },
  /* the bath you are in to the waist, if you are in one */
  bathAt(p) { const z = Zones[G.zone]; return z && z.bath && p.wet > 0.35 && !p.dead ? z.bath(p.pos.x, p.pos.z) : null; },
  /* the fires that are lit where you stand, 0 to 1. Your own torch is among them, and is not one to stand by */
  fires(p, torch) {
    let k = 0; const F = G.fx ? G.fx.fires : [];
    for (const f of F) { if (f.zone !== G.zone || f.out || f.cold || (f.r || 0) < 0.3) continue; const dx = f.x - p.pos.x, dz = f.z - p.pos.z, d = Math.hypot(dx, dz); if (d > COLD.far || Math.abs(f.y - p.pos.y - 0.6) > 3.4 || (torch && Math.hypot(f.x - _f.x, f.y - _f.y, f.z - _f.z) < 0.4)) continue; k = Math.max(k, smooth(COLD.far, COLD.near, d) * Math.min(1, 0.5 + (f.r || 0.5))); }
    return k;
  },
  /* all of it at once: a rest, a death, a new game */
  clear() { chillTo(0, 0); this.sea = this.wet = this.step = this.coming = this.hp0 = 0; this.top = undefined; if (G.player) G.player.coldK = 1; },
  update(dt) {
    const p = G.player; if (!p) return;
    /* a new game or a save read in, and one who has died and is up again: nothing of the last telling's */
    if (this.of !== S.c) { this.of = S.c; this.sea = this.wet = this.coming = this.hp0 = 0; this.step = stepOf(S.c.cold || 0); this.top = undefined; p.frozen = false; p.coldK = 1; }
    if (this.gone && !p.dead) { this.gone = p.frozen = false; this.top = undefined; this.clear(); }
    ColdCamp.sync(); const row = this.row = rowOf(G.zone), open = isOpen(G.zone);
    this.bath = this.bathAt(p); if (this.bath !== 'hot') this.soak = Math.max(0, this.soak - dt * 2);
    this.on = !!row || S.c.cold > 0 || S.c.coldHeld > 0 || !!this.bath;
    if (!this.on) { if (this.shown) this.show(0, p); return; }
    this.air = row ? row.air * (row.at ? row.at(p.pos.x, p.pos.y, p.pos.z) : 1) : 0;
    const still = !(dt > 0) || !G.control || G.talking || G.cinematic || G.opening || p.dead || p.dying || p.mode === 'rest';
    if (!still) this.go(dt, p, open);
    this.show(dt, p);
  },
  go(dt, p, open) {
    const C = COLD, c = S.c, roof = !open || !!shelterAt(G.zone, p.pos.x, p.pos.y + 1, p.pos.z) || !!underAt(G.zone, p.pos.x, p.pos.y + 1, p.pos.z), torch = !!(p.anim && p.anim.flame && p.anim.flame(_f)) && !(G.torch && G.torch.out);
    let v = c.cold || 0; const sea = this.inSea(p), w = G.weather ? G.weather.now : null;
    this.wind = row0(this.row).wind * (roof ? 0 : gust(S.w.day || 1, G.sky.hour)); this.heat = sea ? 0 : this.fires(p, torch);
    /* soup, the moment it is had, and for as long as it lasts */
    const soup = p.warm > 0;
    if (this.bath) {
      this.sea = this.hp0 = 0; const ice = this.bath === 'ice'; if (ice) { if (this.gasp <= 0) { say('cold_plunge', p.pos, 1); G.cam.shake(0.3); this.breathT = 0.25; this.shakeT = 0.9; } this.gasp = 9; this.wet = 1; }
      this.rate = ice ? (v < C.most ? C.ice : 0) : -C.bath; v = ice && v < C.most ? Math.min(C.most, v + C.ice * dt) : ice ? v : v - C.bath * dt; if (!ice) { this.wet = Math.max(0, this.wet - dt / 6); if ((this.soak += dt) >= WARMED.secs) { this.soak = 0; if (setWarmed()) { G.emit('note', `You are warmed through. For a day the cold comes on ${Math.round(WARMED.less * 100)}% slower.`, 'quest'); } } }
    } else if (sea) {
      const secs = C.sea + (soup ? C.soup : 0); if (!this.sea) { say('cold_plunge', p.pos, 1); G.cam.shake(0.3); } this.sea += dt; this.wet = 1; v = Math.max(v, 100 * Math.min(1, this.sea / secs)); this.rate = 100 / secs;
      if (this.sea >= secs) { if (!this.hp0) this.hp0 = p.hp; p.hp -= this.hp0 / C.last * dt; if (p.hp <= 0) { p.hp = 0; p.frozen = true; p.onDie(p, 0, 0); return; } }
    } else {
      this.sea = Math.max(0, this.sea - dt * 2); this.hp0 = 0;
      const rain = w && !roof ? w.rain : 0; this.wet = clamp(this.wet - dt * (1 / C.damp + this.heat / C.dry + (!open && !this.air ? 0.05 : 0)), rain * 0.5 * (this.air > 0 ? 1 : 0), 1);
      if (this.air > 0) this.rate = pace({ air: this.air, night: U.uNight.value, wind: this.wind, wet: this.wet * this.air, roof, run: Math.hypot(p.vel.x, p.vel.z) > 4.5 || p.mode === 'attack' || p.mode === 'roll', torch, points: worn() + (soup ? SOUP : 0) });
      else this.rate = -100 / C.room;   /* a room, or a country that is not cold */
      if (this.rate > 0) this.rate *= coldPace(warmed() ? WARMED.less : 0);   /* your people's and a hot bath's, added, and no more than a third (never of the sea; Session 4102) */
      const r = this.rate * (1 - this.heat) - this.heat * 100 / C.fire; this.rate = r; v += r * dt;
    }
    v = clamp(v, 0, 100); this.coming = this.rate;
    /* the top of the bar, held away; and given back as it comes free, and no blow's harm with it */
    const top = p.hpMax * (1 - C.held * smooth(75, 100, v)), was = this.top ?? top; let held = c.coldHeld || 0;
    if (p.hp > top) { held += p.hp - top; p.hp = top; if (p.mend) p.mend.at = p.hp; } else if (held > 0 && top > was) { const g = Math.min(held, top - was, top - p.hp); held -= g; p.hp += g; if (p.mend) p.mend.at = p.hp; } held = Math.min(held, p.hpMax - top);   /* (healed while it is held away, by a drink or The Spring: no more is kept than was taken) */
    this.top = top; chillTo(v, held); p.coldK = lerp(C.stam[stepOf(v)], C.stam[Math.min(3, stepOf(v) + 1)], smooth(20, 25, v % 25) * (v < 75 && v >= 25 ? 1 : 0));
    this.tell(dt, p, v, sea);
  },
  /* what is said as it crosses each step, once each way; and before the water, once */
  tell(dt, p, v, sea) {
    const s = stepOf(v), up = s > this.step; if (up && !sea) { G.emit('note', SAY[s]); this.seen = 6; say(s > 1 ? 'cold_shudder' : 'cold_breath', p.pos, 0.6 + 0.2 * s); } if (up || v < STEP[this.step] - 4) this.step = s;   /* (it does not flicker at a line) */
    if (this.row && this.row.sea && this.air > 0.5 && p.grounded && !flag('cold:sea') && G.control) { setFlag('cold:sea'); G.emit('note', KILLS); }
    /* your own voice: breath through the teeth, oftener as it gets worse */
    this.shakeT -= dt; if (v > 50 && this.heat < 0.3 && this.shakeT <= 0) { this.shakeT = lerp(11, 4.5, smooth(50, 100, v)) * (0.8 + Math.random() * 0.4); say('cold_shudder', p.pos, lerp(0.45, 0.9, smooth(50, 100, v))); }
    if (sea) { this.beatT -= dt; if (this.beatT <= 0) { this.beatT = lerp(1.05, 0.45, clamp(this.sea / (COLD.sea + COLD.last), 0, 1)); say('cold_heart', null, lerp(0.35, 1, clamp(this.sea / COLD.sea, 0, 1))); } }
  },
  /* ---- what is seen of it */
  show(dt, p) {
    const v = this.on ? S.c.cold || 0 : 0, k = v / 100, sea = this.on && !p.dead && this.sea > 0 && this.inSea(p); this.shown = this.on;
    /* rime on hair and cloth, yours alone: it comes on slowly and goes as you warm */
    this.rime = damp(this.rime || 0, p.dead && !p.frozen ? 0 : smooth(30, 100, v), 1.5, dt); U.uRime.value = this.rime < 0.01 ? 0 : this.rime; if (U.uRime.value > 0) { yours(p.rig.root); if (p.cape) yours(p.cape.mesh); }
    p.shiver = v > 40 && !p.dead && G.started ? shiver : null; shake = smooth(40, 90, v) * (1 - this.heat * 0.7);
    /* breath on the air, wherever it is cold: yours, and that of whoever is near */
    if (dt > 0 && this.bath !== 'ice') this.gasp = Math.max(0, this.gasp - dt);
    if (dt > 0 && (this.air > 0.3 || this.gasp > 0) && G.fx && !sea && !this.heatNear()) {
      this.breathT -= dt; if (this.breathT <= 0) { this.breathT = lerp(3.1, 1.5, k) * (Math.hypot(p.vel.x, p.vel.z) > 4 ? 0.65 : 1); if (!p.hidden && !p.dead && p.mode !== 'dive') puff(p, 0.55 + 0.45 * k); if (this.air > 0.3) for (const o of G.folk || []) if (o.zone === G.zone && o.dist && o.dist(p) < 14 && Math.random() < 0.7) puff(o, 0.6); if (G.ally && G.ally.zone === G.zone) puff(G.ally, 0.6); }
      /* and the wind, as what it carries */
      const w = this.wind || 0; if (w > 0.15 && !G.noDraw) for (this.bare += dt * 46 * w; this.bare >= 1; this.bare--) { const e = G.camera.position, q = U.uWind.value, a = (Math.random() - 0.5) * 18, b = Math.random() * 12 - 9, y = Math.random() * 3.4 - 1.7; G.fx.soft.emit(e.x + q.x * b - q.y * a, e.y + y, e.z + q.y * b + q.x * a, q.x * (7 + 6 * w), -0.4 - Math.random(), q.y * (7 + 6 * w), 1.3, 0.016 + Math.random() * 0.02, 0.92, 0.95, 1, 0.75, 0, 0, 0); }
    }
    this.seen = Math.max(0, (this.seen || 0) - dt);
    const show = G.started && !p.dead && !G.opening && (sea || v >= 25 || (v > 12 && (this.rate > 0 ? this.seen > 0 : true)));
    flame({ show, k: 1 - k, step: this.step, way: this.heat > 0.15 || this.rate < -0.5 ? -1 : this.rate > 0.02 ? 1 : 0, sea: sea ? clamp(1 - this.sea / (COLD.sea + COLD.last + (p.warm > 0 ? COLD.soup : 0)), 0, 1) : -1, held: p.hpMax ? 1 - Math.min(1, (this.top ?? p.hpMax) / p.hpMax) : 0 });
    frostEdge(p.dead ? (p.frozen ? 1 : 0) : Math.max(smooth(45, 100, v) * 0.85, sea ? 0.35 + 0.65 * k : 0), dt);
  },
  heatNear() { return this.heat > 0.75; },
};
const row0 = (r) => r || { wind: 0 };
let shake = 0;
/* a body that shivers: shoulders up, chin down, arms in, and a tremble that comes in fits. Laid over whatever the animator has done */
function shiver(rig, dt) {
  const B = rig.bones, t = G.t, fit = 0.35 + 0.65 * smooth(-0.2, 0.7, Math.sin(t * 1.1) + 0.5 * Math.sin(t * 2.3 + 1)), a = shake * fit, q = Math.sin(t * 61) * 0.6 + Math.sin(t * 47 + 2) * 0.4, still = this.act || this.mode !== 'move' ? 0 : 1 - 0.7 * smooth(0.5, 3, Math.hypot(this.vel.x, this.vel.z));
  if (!B.chest) return; B.chest.rotation.x -= 0.1 * shake * still; B.chest.rotation.z += 0.012 * a * q; B.neck.rotation.x -= 0.1 * shake * still; B.head.rotation.z += 0.016 * a * q; B.head.rotation.x += 0.012 * a * Math.sin(t * 53);
  for (const [n, s] of [['L', 1], ['R', -1]]) { const A = B['arm' + n], F = B['fore' + n]; if (!A) continue; A.rotation.z += s * 0.02 * a * q; A.rotation.x += 0.025 * a * Math.sin(t * 57 + s); if (still && !this.armed) { A.rotation.x += 0.5 * shake * still; F.rotation.x += 1.0 * shake * still; } }
}
function puff(o, k) {
  o.headPos(_h); const s = o.fx ?? -Math.sin(o.yaw), c = o.fz ?? -Math.cos(o.yaw), v = o.vel || _z;
  for (let i = 0; i < 5; i++) { const q = 0.45 + i * 0.24; G.fx.soft.emit(_h.x + s * 0.16, _h.y - 0.07, _h.z + c * 0.16, v.x * 0.7 + s * q + (Math.random() - 0.5) * 0.15, 0.1 + Math.random() * 0.12, v.z * 0.7 + c * q + (Math.random() - 0.5) * 0.15, 0.7 + Math.random() * 0.7, 0.03 + i * 0.01, 0.9, 0.94, 1, 0.12 * k, -0.05, 1.7, 0.2); }
}
const _z = { x: 0, z: 0 };
G.on('used', (id) => { if (ColdLand.on && FOOD[id]) { chillTo(Math.max(0, (S.c.cold || 0) - FOOD[id]), S.c.coldHeld || 0); ColdLand.seen = 5; } });
G.on('hit', (att, tgt) => { if (ColdLand.on && ColdLand.row && att && tgt === G.player && BITE.has(att.type)) chillTo(Math.min(100, (S.c.cold || 0) + COLD.bite), S.c.coldHeld || 0); });
G.on('playerDead', () => { ColdLand.gone = true; });
/* what a page says of a thing, wherever the cold is a rule (ui/panels.js) */
export const eases = (id) => FOOD[id] || 0;
ColdLand.warmthOf = warmthOf; ColdLand.worn = worn; ColdLand.eases = eases; ColdLand.rule = () => !!(flag('cold') || ColdLand.row);
G.cold = ColdLand;
