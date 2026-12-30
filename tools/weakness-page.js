// The page's half of tools/weakness.mjs: every kind of enemy there is against every kind of blow, and what magicka is worth, read off the running
// game. Nothing here is a copy of a number of the game's: a blow is `strike`'s own, a fighter's pace is the player's own body stepped, and a kind's
// row is KINDS'. What an enemy is when it is open and when it is shut is asked of its own module (`STATES`).
import { G } from '../src/game/ctx.js';
import { S, equip, give, recalc } from '../src/game/state.js';
import { strike } from '../src/game/combat.js';
import { MOVES, MAGE, HELD } from '../src/game/moves.js';
import { SPELLS } from '../src/game/quests.js';
import { KINDS, Foe } from '../src/actors/foes.js';
import { KIN, GW } from '../src/actors/gate-wisps.js';
import { Input } from '../src/core/input.js';
import { Zones } from '../src/world/collide.js';
import { LEAP, SWIFT, GLIDE } from '../src/actors/player.js';
import { GG, GARGOYLE } from '../src/actors/gargoyle.js';
import { MM } from '../src/actors/mimic.js';
import { QUILLS } from '../src/actors/stalker.js';
import { HULK } from '../src/world/coast-wreck-crab.js';

const V3 = THREE.Vector3, DT = 1 / 60, r2 = (v) => Math.round(v * 100) / 100;
/* one in the middle of the first act: level 6, forty in the skill of what is in the hand, and ten points placed as the run of src/curve.js places
   them (half in Vigour, then the weapon's own and Endurance by turns). Every way has the same, and the iron step of its weapon */
export const WHO = { level: 6, skill: 40, points: 3, vig: 5, end: 2, hp: 45, stam: 15 };
const FEEDS = { sword: 'might', axe: 'might', mace: 'might', great: 'might', greataxe: 'might', maul: 'might', dagger: 'fin', bow: 'fin', staff: 'will', wand: 'will' };
export const ARMS = { sword: 'iron_sword', mace: 'iron_mace', dagger: 'iron_dagger', axe: 'iron_axe', great: 'iron_greatsword', greataxe: 'iron_greataxe', maul: 'iron_maul', bow: 'hunting_bow', staff: 'iron_staff', wand: 'iron_wand' };
/* what is measured is one skill: practice is wiped as it is had, or a hundred blows struck would raise it */
const still = () => { const k = S.c.skills; for (const s in k) k[s][1] = 0; };
const step = (n = 1) => { for (let i = 0; i < n; i++) G.step(DT); };
const loose = () => { for (const a of ['attack', 'heavy', 'forward', 'back', 'left', 'right', 'block', 'jump', 'sprint', 'spell', 'walk']) Input.sim(a, false); };
let spot = null;
/* level ground under the open sky with nothing on it: looked for once, out from the village */
function field() {
  if (spot) return spot; const Z = Zones.vale, h = (x, z) => G.Land.heightAt(x, z);
  for (let r = 40; r < 900; r += 25) for (let i = 0; i < 16; i++) {
    const x = Math.cos(i * 0.3927) * r, z = 160 + Math.sin(i * 0.3927) * r; if (Math.abs(x) > 850 || Math.abs(z) > 850) continue; const y = h(x, z); let ok = y > 3;
    for (let a = 0; a < 8 && ok; a++) for (const d of [4, 9, 14, 20]) { const X = x + Math.cos(a * 0.785) * d, Q = z + Math.sin(a * 0.785) * d; if (Math.abs(h(X, Q) - y) > 0.9 || Z.blocked(X, y + 1.2, Q, 0.4) || Z.groundAt(X, Q, y + 3) - h(X, Q) > 0.2) { ok = false; break; } }
    if (ok) return (spot = [x, z, y]);
  }
  throw new Error('no level ground');
}
export function arm(way, worn = ['leather_jerkin'], skill = WHO.skill) {
  const p = G.player, c = S.c, id = ARMS[way] || way; loose();
  for (const k in c.skills) c.skills[k] = [18, 0]; for (const k of ['blade', 'blunt', 'bow', 'arcana']) c.skills[k] = [skill, 0];
  c.level = WHO.level; c.bonus.hp = WHO.hp; c.bonus.stam = WHO.stam; c.attrs = { vig: WHO.vig, end: WHO.end, might: 0, fin: 0, will: 0 }; c.attrs[FEEDS[way] || 'might'] += WHO.points;
  for (const k of ['shield', 'body', 'head', 'hands', 'legs', 'charm', 'cloak']) c.equip[k] = null; for (const w of [id, ...worn]) { if (!c.inv.some((q) => (q.id || q[0]) === w)) give(w, 1, true); equip(w); }
  if (way === 'bow') give('arrow', 900, true); recalc(); G.emit('skills'); whole(); return p;
}
export const whole = () => { const p = G.player; p.hp = p.hpMax; p.stam = p.stamMax; p.mp = p.mpMax; p.post = 0; p.stamT = p.mpT = -99; };
const alone = () => { const F = new Set(G.foes); G.actors = G.actors.filter((a) => !F.has(a)); for (const f of F) { f.release(); f.dispose(); } G.foes.length = 0; };
export const make = (o) => { const f = new Foe({ zone: 'vale', yaw: 0, ...o }); f.rig.root.visible = false; G.foes.push(f); return f; };

// ---- what each takes of each kind of blow
/* the states an enemy's hide has, where it has more than the one its row says: `set` puts it in one, on the body itself */
const part = (key, name) => (f) => { f[key].part = name; f[key].partT = G.t; };
const hide = (v) => (f) => { f.armor = v; };
const STATES = {
  stalker: [['quills down', hide(0)], ['quills up', hide(QUILLS)]],
  gargoyle: [['spent or down', hide(0)], ['awake', hide(GARGOYLE.armor)], ['stone', hide(GG.asleep)]],
  mimic: [['lid open', hide(0)], ['lid shut', hide(MM.shut)]],
  colossus: [['its light', part('co', 'light')], ['a bare knee', part('co', 'knee')], ['stone', part('co', 'stone')]],
  leviathan: [['its open places', part('lv', 'open')], ['bone', part('lv', 'bone')]],
  icebound: [['head or arm', part('ib', 'head')], ['its shadow', part('ib', 'moving')]],
  hulk: [['soft body', part('wk', 'soft')], ['a leg that is in', (f) => { f.anim.feet[0].sunk = 1; part('wk', 'leg0')(f); }], ['shell', part('wk', 'shell')]],
  ember: [['its fire whole', (f) => { f.em.phase2 = false; }], ['its fire low', (f) => { f.em.phase2 = true; }]],
  'gate-water': [['drawn up', hide(GW.water.drawn)], ['about', hide(GW.water.hide)]], 'gate-stone': [['bare', hide(0)], ['its stones up', hide(GW.stone.hide)]],
};
export const BLOWS = {
  edge: ['sword', { dmg: 1 }], hew: ['axe', { dmg: 1 }], point: ['dagger', { dmg: 1 }], weight: ['mace', { dmg: 1 }], arrow: ['bow', { dmg: 1, shot: true }], magic: ['staff', { dmg: 1, shot: true, word: true }],
  spell: ['sword', { dmg: 1, spell: true, unblockable: true }], ember: ['warden_brand', { dmg: 1 }],
};
export function table(want, share = 0, of = 1) {
  alone(); const p = G.player, [x, z] = field(), rows = [], out = [], list = Object.entries(KINDS).filter(([k]) => !k.includes(':')).map(([k, row]) => ({ kind: k, row }));
  for (const k in KIN) list.push({ kind: 'gate-' + k, row: KIN[k], own: KIN[k] });
  list.push({ kind: 'hulk', row: HULK, own: HULK }, { kind: 'bandit', in: 'steel', row: KINDS.bandit });   /* the last: an outlaw of the third grade, in steel (game/grades.js) */
  const err = [];
  for (const [i, q] of list.entries()) {
    if (i % of !== share || (want && !want.includes(q.kind))) continue; let f; const id = 'weak:' + (q.in || q.kind);
    try { f = make({ id, kind: q.kind, x: x + 12, z, ...(q.own ? { own: q.own } : null), ...(q.in ? { grade: 3 } : null) }); q.hp = f.hpMax; } catch (e) { err.push(q.kind + ': ' + String(e.message).slice(0, 80)); continue; }
    f.onHurt = f.onStagger = f.onDie = () => {}; f.iframe = false; f.meets = null; f.braced = null; f.knows = null; f.type = f.type || q.kind;
    rows.push({ f, q });
  }
  const got = {}, id = (q) => q.in || q.kind;
  for (const b in BLOWS) {
    const [way, d] = BLOWS[b]; arm(way);
    for (const { f, q } of rows) for (const [name, set] of STATES[q.kind] || [['', null]]) {
      let sum = 0; const N = 40;
      try { for (let n = 0; n < N; n++) { f.block = false; f.mode = 'move'; f.post = 0; f.hp = f.hpMax = 1e6; if (set) set(f); still(); strike(p, f, { name: 'measure', post: 0, stop: 0, ...d }, { n: 50000 + n, charge: 1 }, f.pos.clone()); f.dead = false; sum += 1e6 - f.hp; } } catch (e) { err.push(q.kind + ' ' + b + ': ' + String(e.message).slice(0, 80)); continue; }
      ((got[id(q)] || (got[id(q)] = {}))[name] || (got[id(q)][name] = {}))[b] = sum / N / p.power;
    }
  }
  for (const { q } of rows) for (const s in got[id(q)]) out.push({ i: list.indexOf(q), kind: q.kind, state: s || (q.in ? 'in steel' : ''), name: q.row.name, hp: q.hp, shield: !!q.row.shield, prey: !!q.row.prey, takes: got[id(q)][s] });
  alone(); return { rows: out, err };
}

// ---- how a weapon goes, struck at one who stands: when each blow lands and what it is worth, for `secs` seconds from a full bar
const RANGED = new Set(['bow', 'staff', 'wand']);
function dummy(x, y, z) { const f = make({ id: 'dummy', kind: 'bandit', x, z }); f.type = 'dummy'; f.armor = 0; f.hp = f.hpMax = 1e9; f.update = () => { f.pos.set(x, y, z); f.post = 0; f.hp = 1e9; f.vel.set(0, 0, 0); f.block = false; f.mode = 'move'; }; f.onHurt = f.onStagger = () => {}; return f; }
/* `rest`: with too little left for the next blow it stops until the bar is full again; else it strikes as soon as it can pay for one */
export function pace(way, held, rest, secs = 30) {
  alone(); loose(); for (let i = 0; i < 180 && (G.player.act || i < 30); i++) step(); const p = arm(way); p.act = null; p.mode = 'move'; Input.flush ? Input.flush() : 0; const [x, z, y] = field(), far = RANGED.has(way) ? 9 : 1.75, f = dummy(x, y, z - far), log = []; let t0 = 0, wait = false, dry = 0, press = 0, spent = 0;
  G.go(x, z, 0); step(20); G.go(x, z, 0); whole(); p.target = f; f.update(0); const quick = MOVES[p.hand.quick], big = MOVES[p.hand.held], mix = held === 'both'; let def = held ? big : quick; const fuel = p.hand.mage && held && !mix ? 'mp' : 'stam', most = fuel + 'Max';
  const on = (a, t, dmg) => { if (a === p && t === f) log.push([G.t - t0, dmg / p.power]); }; G.on('hit', on); t0 = G.t; let was = p[fuel];
  for (let i = 0; i < secs * 60; i++) {
    p.target = f; if (p.pos.z < z - far + 1.6 && !RANGED.has(way)) p.pos.z = z - far + 1.75; G.cam.yaw = p.yaw = 0; if (way === 'bow') p.hp = p.hpMax;
    /* both (a staff, a wand): a held cast whenever there is magicka for one, and darts between */
    if (mix && !p.act) { const h = p.canBegin(big); if (h !== (def === big)) Input.sim('attack', false); def = h ? big : quick; }
    const can = p.canBegin(def) && (def.mp || fuel === 'mp' || p.stam > def.stam * 0.6); if (rest && !can && p.mode === 'move') wait = true; if (wait && p[fuel] >= p[most] - 0.5) wait = false; if (p.mode === 'move' && (wait || !can)) dry++;
    if (def === big) { if (!p.act && !wait && can) Input.sim('heavy', true); else if (p.act && p.act.def === big && (!big.drawn || p.act.glow)) Input.sim('heavy', false); }
    else { press = (press + 1) % 6; Input.sim('attack', !wait && can && press === 0); }
    still(); G.step(DT); if (p[fuel] < was) spent += was - p[fuel]; was = p[fuel];
  }
  loose(); const sum = log.reduce((s, q) => s + q[1], 0);
  return { way, held, rest, power: p.power, log, secs, per: sum * p.power / secs, first: log.filter((q) => q[0] < 5).reduce((s, q) => s + q[1], 0) * p.power / 5, mid: log.filter((q) => q[0] < 12).reduce((s, q) => s + q[1], 0) * p.power / 12, dry: dry / 60 / secs, spent: spent / secs * 60, n: log.length };
}

// ---- magicka
/* seconds to a full bar from an empty one, doing `how` */
const HOW = { standing: [], walking: ['forward', 'walk'], running: ['forward'], sprinting: ['forward', 'sprint'], 'guard up': ['block'] };
function fill(how) { const p = G.player, [x, z] = field(); G.go(x, z, 0); whole(); step(10); p.mp = 0; p.mpT = G.t; for (const a of HOW[how]) Input.sim(a, true); let t = 0; while (p.mp < p.mpMax - 0.01 && t < 60) { step(); t += DT; p.stam = Math.max(p.stam, 30); if (Math.hypot(p.pos.x - x, p.pos.z - z) > 12) p.pos.set(x, p.pos.y, z); } loose(); return r2(t); }
/* what a minute holds of one thing, begun on a full bar: `act` says what is done each step */
function minute(act, secs = 60) { const p = G.player, [x, z] = field(); G.go(x, z, 0); step(20); whole(); const o = { n: 0, on: 0, top: 0, y: p.pos.y }; for (let i = 0; i < secs * 60; i++) { act(p, o, i); still(); G.step(DT); if (p.grounded && Math.hypot(p.pos.x - x, p.pos.z - z) > 12) p.pos.set(x, p.pos.y, z); p.stam = p.stamMax; } loose(); step(60); return o; }
export function magicka(way) {
  alone(); const p = arm(way), out = { way, pool: p.mpMax, fill: {} }; for (const h in HOW) if (h !== 'guard up' || p.ward) out.fill[h] = fill(h);
  S.c.leap = true; recalc(); p.canLeap = true; const full = Math.min(LEAP.most, p.mpMax);
  /* the great jump: all of the pool each time, and one of ten metres */
  const leaps = (cost) => minute((q, o) => { if (o.air) { if (q.grounded) { o.air = false; o.n++; o.top = Math.max(o.top, o.peak); o.peak = 0; } else o.peak = Math.max(o.peak || 0, q.pos.y - o.y); return; } if (!o.go && q.grounded && q.mp >= cost - 0.6) { o.go = true; Input.sim('jump', true); } else if (o.go && (q.charge >= cost - 0.9 || q.mp <= 0.01)) { Input.sim('jump', false); o.go = false; o.air = true; o.peak = 0; q.airT = 0; o.skip = 1; G.step(DT); } });
  const a = leaps(full), b = leaps(10); out.leap = { full: a.n, high: r2(a.top), ten: b.n }; S.c.leap = false; recalc(); p.canLeap = false;
  /* the wind's run */
  S.c.swift = true; recalc(); p.canSwift = true; { const o = minute((q, m) => { if (q.swift <= 0 && q.mp >= q.mpMax - 0.5) m.go = true; if (q.mp <= 0.01) m.go = false; Input.sim('forward', !!m.go); Input.sim('sprint', !!m.go); if (q.swift > 0.5) m.on += DT; }); out.swift = r2(o.on); } S.c.swift = false; recalc(); p.canSwift = false;
  out.glide = { once: r2(p.mpMax / GLIDE.cost), back: out.fill.standing };
  /* the word button: what it does in a minute, spoken whenever it can be paid for */
  for (const id of ['slan', 'caor']) { S.c.spell = id; G.emit('skills'); const cost = p.spell.cost, o = minute((q, m) => { const go = q.mp >= cost && !q.act && q.mode === 'move'; if (go && !m.was) { Input.sim('spell', true); m.n++; } else Input.sim('spell', false); m.was = go; q.hp = q.hpMax; }); out[id] = { cost: r2(cost), n: o.n, power: SPELLS[id].power }; }
  S.c.spell = null; G.emit('skills'); return out;
}
/* a pool filled by a staff taken up for it: the pack opened, a staff in the hand, and the sword again */
export function swap() { alone(); const p = arm('sword'); give('iron_staff', 1, true); G.go(...field().slice(0, 2), 0); step(10); p.mp = 0; p.mpT = G.t; equip('iron_staff'); let t = 0; while (p.mp < p.mpMax - 0.01 && t < 60) { step(); t += DT; } equip('iron_sword'); return { secs: r2(t), pool: p.mpMax }; }

// ---- one who casts, against one who fights back
export const SUITS = { none: [], light: ['studded_coat', 'leather_cap', 'hide_gauntlets', 'leather_greaves'], heavy: ['crown_mail', 'kettle_hat', 'iron_gauntlets', 'iron_greaves'] };
export const armourOf = (way, suit) => { const p = arm(way, SUITS[suit]); return { armor: r2(p.armor), roll: r2(p.rollCost), stam: p.stamMax, hp: p.hpMax }; };
/* the caster: held casts from beyond seven metres, quick ones inside it, giving ground as it goes; seven blows in ten are rolled through, a tenth warded */
export function fight(kind, way, suit, seed, rule = {}, secs = 90) {
  alone(); loose(); for (let i = 0; i < 180 && (G.player.act || i < 30); i++) step(); const p = arm(way, SUITS[suit]), [x, z] = field(), back = MAGE.back; if (rule.cost) p.casts = { ...p.casts, cost: (p.casts.cost || 1) * rule.cost }; if (rule.rate) MAGE.back *= rule.rate; S.c.spell = rule.mend ? 'slan' : null; { const c = p.casts; G.emit('skills'); p.casts = c; } let healed = -99, words = 0;
  let sd = (seed * 7919 + 17) % 2147483647; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, fs = [].concat(kind).map((k, i) => make({ id: 'mk:' + k + i + ':' + seed, kind: k, x: rule.close ? x + Math.sin(i * 2.1) * 3.5 : x + i * 2.4 - 1, z: rule.close ? z - Math.cos(i * 2.1) * 3.5 : z - 11 })), ready = MOVES[p.hand.held], quick = MOVES[p.hand.quick], casts = RANGED.has(way);
  G.go(x, z, 0); step(4); whole(); p.flasks = 0; for (const f of fs) { G.actors.push(f); f.aggro(true); } let t = 0, seen = null, how = '', cool = 0, dry = 0, drawn = 0, shut = 0;
  /* one who falls is taken away before he is dead: a death ends in a fade and a rest, and the fights after it were fought with that */
  let fell = false; p.onDie = () => { fell = true; p.hp = 1; };
  while (t < secs && !fell && fs.some((f) => !f.dead)) {
    const f = fs.filter((q) => !q.dead).sort((a, b) => a.dist(p) - b.dist(p))[0], d = f.dist(p), a = fs.map((q) => q.act).find((q) => q && q.def.hit && q.t < q.def.hit[1]) || null; p.target = f; G.cam.yaw = p.yawTo(f); cool -= DT;
    if (a !== seen) { seen = a; const r = rnd(); how = !a || rule.stand ? '' : r < 0.7 ? 'roll' : r < 0.8 ? 'ward' : ''; }
    const due = a ? a.def.hit[0] / (a.rate || 1) - a.t : 9, near = d < 5.5; let ward = false;
    if (drawn && (p.act && p.act.glow || (due < 0.45 && near))) { Input.sim('heavy', false); drawn = 0; } if (drawn) drawn += DT; if (drawn > 1.6) { Input.sim('heavy', false); drawn = 0; }
    Input.sim('attack', false); Input.sim('dodge', false); Input.sim('left', false); Input.sim('spell', false);
    if (due < 0.17 && due > 0 && near && how === 'roll' && cool <= 0) { Input.sim('left', true); Input.sim('dodge', true); cool = 0.5; } else if (due < 0.5 && near && how === 'ward') ward = true;
    else if (rule.mend && !p.act && p.mode === 'move' && p.hp < p.hpMax * 0.6 && p.mp >= p.spell.cost && due > 0.9 && t - healed > (rule.wait || 0.5)) { Input.sim('spell', true); healed = t; words++; }
    else if (!p.act && p.mode === 'move' && !drawn) { if (casts && d > 7 && !rule.stand && p.canBegin(ready)) { Input.sim('heavy', true); drawn = DT; } else if (rule.big && !casts && d < 2.6 && due > 1 && p.canBegin(ready) && ++shut % 5 === 0 && rnd() < rule.big) { Input.sim('heavy', true); drawn = DT; } /* (`big`: how many of a hand weapon's blows are the held one; Session 4078) */ else if (p.canBegin(quick) && (casts || d < 2.6) && ++shut % 5 === 0) Input.sim('attack', true); else if (!p.canBegin(quick)) dry += DT; }
    const out = Math.hypot(p.pos.x - x, p.pos.z - z); Input.sim('block', ward); Input.sim('back', casts && d < 7 && !ward && !rule.stand); Input.sim('forward', !casts && d > 2.1); if (out > 13 && casts) Input.sim(rnd() < 0.5 ? 'left' : 'right', true); else Input.sim('right', false);
    still(); G.step(DT); t += DT;
  }
  const o = { won: fs.every((f) => f.dead), fell, t: r2(t), hp: fell ? 0 : Math.max(0, Math.round(p.hp / p.hpMax * 100)), dry: r2(dry), words }; S.c.spell = null; G.emit('skills'); loose(); MAGE.back = back; delete p.onDie; p.down = p.dying = null; whole(); return o;
}
export function setup() { G.manual = G.testing = G.noDraw = true; G.quick(); G.noDraw = true; G.hud.drawMini = () => {}; G.patrolOff = true; G.emit('late'); return field().map(Math.round); }
