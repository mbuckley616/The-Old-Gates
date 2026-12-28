// The curve's run (backlog 1.3): a plain fighter plays the vale once through, every quest and every fight on its way, and
// the character it has at each stop is told. The numbers of the curve (what a use pays, what a level costs, what a quest
// pays: game/state.js and game/quests.js) are set against it and against Michael's own play.
//   index.html?curve        watch it: the fights fought before you at the speed of play, the roads between them skipped, a
//                           line for each stop (about seven minutes). ?curve=3 is three times the speed. &strikes=1,
//                           &roll=0.6, &guard=0.1 and &sprint=0.3 change the fighter, as the tool's flags do.
// The run repeats (Session 3173): one build prints one table, and a change that must not alter play is proved by the same
// table after it. It is still one fighter's one fight with each foe. &seed=2 (the tool's --seed=2) is another fighter of the
// same habits, as repeatable: judge what a change to the curve does on a few of them.
//   node tools/curve.mjs    measures it: the same steps with nothing drawn, and the whole table printed (ninety seconds)
// Three ways to fight (backlog 1.7, Session 3236): &way=bow and &way=staff (the tool's --way=) send an archer or a mage
// down the same route against the same foes, so that the bow's and the staff's numbers are set against steel's by play
// as steel's are. See WAYS, below. With no way named the run is the fighter's, and its table is as it was.
// THE ROAD IT PLAYS IS THE OLDER ONE (Session 3898): Bram's five inside the north door, the keeper and the ring, as every game was until New Game became
// the first act (28 Dec 2026). It asks for that road by name, and so prints what it always did. The act's own road has no such table yet.
// The fights are the game's own, stepped at 1/60; the roads are counted, not walked (ten metres sprinted is one 'ran', as
// the player's own step counts it). What the fighter cannot know is how a person plays: it never runs past a foe, it is
// whole again before every fight, it gives up on a foe that has felled it four times, and it buys what the route tells it
// to. It is a floor to tune from, and play is the judge. The run keeps save rows of its own (og2.curve), so the player's
// save is never touched. This file is fetched only when one of the two asks for it (dev.js).
import { G } from './game/ctx.js';
import { S, SKILLS, ITEMS, need, levelCost, give, take, equip, gain, takeLevel, placePoints, count, majorsFor } from './game/state.js';
import { placed, attrFor } from './game/attrs.js';
import { MOVES, handOf } from './game/moves.js';
import { Zones } from './world/collide.js';
import { setStage } from './game/quests.js';
import { GATES, setGate } from './game/sealgates.js';
import { showZone } from './game/play.js';
import { spawnFoes } from './actors/foes.js';
import { Save } from './game/save.js';

// the fighter: how many swings it puts into an opening (99: it never waits), how many blows in ten it means to roll through
// and to meet with its guard (one in four of those a parry), the share of every road it sprints, and the speed it is
// watched at (0: measured, nothing drawn)
export const FIGHTER = { strikes: 2, roll: 0.45, guard: 0.3, sprint: 0.5, seed: 7, watch: 0, way: 'sword' };
/* The archer and the mage. Each wakes with what its way lays on it and keeps that in the hand for every fight: neither
   takes up Bram's hammer in the nave, and a shield is of no use beside a thing of both hands. Bram's Iron Sword is no
   use to either; the archer has his Hunting Bow in its place (the reward's coin and the sword sold come to its price),
   and nothing in the vale betters the mage's staff. In a fight it stands `off` metres away where there is room and a
   clear line, takes the lock as a player with a bow does, looses the held shot while the foe is further than `near` and
   the quick one inside it, and gives ground inside `near`, as far as `room` metres from where it stood: no player walks
   backward the length of a field, and one that did led the outlaws' chief 45 m to the end of his leash, where he mends
   as fast as he is struck (Session 3258). Inside `close` it meets a blow as the fighter does (the same rolls and guards
   in ten) and puts `strikes` quick shots into the opening after it. The archer's quiver is made up to `arrows` before
   each fight. Every distance is a first guess at how such a one is played */
const WAYS = {
  sword: { who: 'fighter' },
  bow: { who: 'archer', laid: 'bow', better: 'hunting_bow', off: 12, near: 7, close: 5, room: 15, arrows: 30 },
  staff: { who: 'mage', laid: 'staff', off: 12, near: 7, close: 5, room: 15 },
};
// how long a held shot is held: the bow's draw and the staff's gathering are both full by then
const FULL = 1.0;

// what is done between one rest and the next. A road is metres; a rest takes the level and brings the foes back, as it does.
// The nave to the keeper is fought in the order it is walked, its two Wraiths with it (Session 3258); Bram's five are five
// of the dead still, though a player meets the first Wraith before the fifth of them
const NAVE = (a, b) => Array.from({ length: b - a }, (_, i) => ['fight', 'hall:' + (a + i)]);
const ROAD_WOLVES = [['fight', 'road:0'], ['fight', 'road:1']];
/* who a stage is taken from or handed in to */
const GIVER = { 'first_blood:10': 'bram', first_blood: 'bram', 'strange_markings:5': 'edna', 'strange_markings:10': 'edna', strange_markings: 'edna', 'grey_wheat:10': 'tom', grey_wheat: 'tom', 'strongbox:10': 'corwin', strongbox: 'corwin', 'moonwort:10': 'mira', moonwort: 'mira', 'merchant_knows:20': 'corwin' };
export const ROUTE = [
  ['down to the village', [['road', 420], ['stage', 'out_of_dark', 100], ['trade', 2], ['stage', 'first_blood', 10], ['give', 'smith_hammer', 1]]],
  ['Bram’s five', [['road', 330], ...ROAD_WOLVES, ['road', 330], ['zone', 'gate'], ['hold', 'smith_hammer'], ...NAVE(0, 5), ['zone', 'vale'], ['road', 660],
    ['stage', 'first_blood', 100], ['wear', 'iron_sword'], ['stage', 'strange_markings', 5], ['trade', 3], ['rest']]],
  ['the old wolf', [['stage', 'grey_wheat', 10], ['road', 490], ...[0, 1, 2, 3].map((i) => ['fight', 'den:' + i]), ['fight', 'alpha'], ['road', 490],
    ['stage', 'grey_wheat', 100], ['wear', 'round_shield'], ['wear', 'leather_jerkin'], ['trade', 4], ['rest']]],
  ['the watchtower', [['stage', 'strongbox', 10], ['road', 650], ...[0, 1, 2, 3].map((i) => ['fight', 'ruin:' + i]), ['fight', 'ruin:chief'], ['give', 'strongbox', 1],
    ['road', 650], ['take', 'strongbox', 1], ['stage', 'strongbox', 100], ['trade', 3], ['rest']]],
  ['Mira’s moonwort', [['stage', 'moonwort', 10], ['road', 300], ['give', 'moonwort', 6], ['take', 'moonwort', 6], ['stage', 'moonwort', 100],
    ['stage', 'strange_markings', 10], ['trade', 4], ['rest']]],
  ['the nave, to the keeper', [['road', 330], ...ROAD_WOLVES, ['road', 330], ['zone', 'gate'], ['hold', 'smith_hammer'], ...NAVE(0, 4), ['fight', 'wraith:0'], ...NAVE(4, 5), ['fight', 'wraith:1'], ...NAVE(5, 9)]],
  ['the keeper', [['hold', 'iron_sword'], ['fight', 'warden'], ['sigil', 'seal'], ['zone', 'vale'], ['road', 660]]],
  ['the vale’s end', [['stage', 'strange_markings', 100], ['stage', 'merchant_knows', 10], ['road', 200], ['stage', 'merchant_knows', 20], ['rest']]],
];

// a new character, and the run's hands on it: go(i) plays stop i of the route (-1: none) and tells the character as it then
// stands, as a row of the table and as a line to read
export function begin(o = {}) {
  const opt = { ...FIGHTER, ...o }, way = WAYS[opt.way] || WAYS.sword;
  /* the run begins at the same instant of the game's clock every time. The title has been up for as long as this machine
     took to load, the clock ran under it, and a timer's rounding follows the size of the clock */
  G.t = 1000;
  /* a measured run draws nothing from its first step: the three hundred frames `G.quick()` steps were drawn until
     Session 3307, software GL queued every one, and the page was killed for want of memory two runs in three */
  Save.rows('og2.curve'); if (!opt.watch) G.noDraw = true; G.quick('Wanderer', 'old'); G.noDraw = true;
  /* an archer or a mage: the game begun again with that laid on the bier, and the sheet's own majors for it */
  if (way.laid) { G.emit('newGame', { name: 'Wanderer', road: 'old', laid: way.laid, majors: majorsFor(way.laid) }); G.run(4, 1 / 30); document.querySelector('.intro')?.click(); G.run(300, 1 / 30); G.noDraw = true; }
  /* the HUD's small map is a canvas of its own, redrawn every tenth of a second of the game's time whether or not the
     world is drawn. Minutes of play stepped in seconds queue thousands of those redraws on software GL, and the page
     then waits on them for longer than the run. A measured run has nobody to read the map */
  if (!opt.watch) G.hud.drawMini = () => {};
  const c = S.c, p = G.player, t = { hits: 0, slips: 0, guards: 0, parries: 0, taken: 0, deaths: 0, secs: 0, slept: 0, nights: [], last: '', lost: [], gone: [] }; let told = [];
  G.on('hit', (att, tgt) => { if (att.team === 'player') t.hits++; else if (tgt.team === 'player') t.taken++; });
  G.on('dodged', (tgt) => { if (tgt.team === 'player') t.slips++; });
  G.on('blocked', (tgt) => { if (tgt.team === 'player') t.guards++; });
  G.on('parry', (tgt) => { if (tgt.team === 'player') t.parries++; });
  let seed = (Math.max(1, Math.floor(opt.seed) || 7) % 2147483647) || 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // one step of the game. A measured run takes it at once and draws nothing; a watched one waits for the screen until the
  // clock owes it a step, and draws the last step before it waits again
  let owed = 0, seenAt = 0;
  const step = async (dt = 1 / 60) => {
    if (opt.watch) {
      while (owed < 1) { const now = await new Promise((r) => requestAnimationFrame(r)); owed += seenAt ? Math.min(now - seenAt, 100) * 0.06 * opt.watch : 1; seenAt = now; }
      owed -= dt * 60; G.noDraw = owed >= 1;
    }
    G.step(dt); G.noDraw = true;
  };
  const run = async (n, dt) => { for (let i = 0; i < n; i++) await step(dt); };
  const press = async (a) => { G.hold(a, true); await step(); G.hold(a, false); };
  // the fighter, after G.bot (dev.js): it closes and swings into an opening, and a blow it sees coming it means to roll
  // through, meet with its guard or take. An opening is the start, and the moment after each of the foe's blows.
  const duel = async (f, secs) => {
    let seen = null, how = '', cool = 0, left = opt.strikes, idle = 0;
    for (let i = 0; i < secs * 60 && !p.dead && !f.dead; i++) {
      const d = Math.hypot(f.pos.x - p.pos.x, f.pos.z - p.pos.z); G.cam.yaw = Math.atan2(-(f.pos.x - p.pos.x), -(f.pos.z - p.pos.z));
      /* a foe bent over its club after a chain is the moment after its blow, though the move is not over (`spent`,
         actors/wardenchain.js): the fighter stood and watched it recover (Session 3807) */
      const a = f.act && f.act.spent ? null : f.act, due = a && a.def.hit ? a.def.hit[0] / (a.rate || 1) - a.t : 9; let fwd = false, side = false, block = false;
      cool -= 1 / 60;
      if (a !== seen) { if (!a) left = opt.strikes; seen = a; const r = rnd(); how = !a ? '' : r < opt.roll ? 'roll' : r < opt.roll + opt.guard * 0.75 ? 'guard' : r < opt.roll + opt.guard ? 'parry' : 'take'; }
      /* a roll goes across the blow, not away from it: only a blow that reaches a rolling body is slipped. The game lets a
         roll or a guard cut a swing short only once the swing may chain, so a fighter caught in its own swing takes the blow */
      /* and a blow that runs at it from far off (the keeper's charge) is seen coming too: thrown clear of the keeper,
         the fighter stood and took every charge, which no player does (Session 3471) */
      /* a guard raised for a blow is kept up until the blow is over: it was let fall on the frame the blow came due,
         which is the frame it lands, and of 128 blows taken in a vale one was guarded (Session 3471) */
      if (a && due <= 0 && d < 6 && (how === 'guard' || how === 'parry') && a.def.hit && a.t < a.def.hit[1] / (a.rate || 1)) block = true;
      if (a && due > 0 && (d < 5 || (a.def.minRange && d < a.def.range))) {
        if (how === 'roll' && due < 0.16 && cool <= 0) { side = true; G.hold('left', true); await press('dodge'); cool = 0.5; }
        else if (how === 'guard' && due < 0.5) block = true;
        else if (how === 'parry' && due < 0.12) block = true;
      }
      /* a foe that will not swing (staggered, or out of reach) is an opening too, after a second and a half of waiting */
      idle = a || left > 0 ? 0 : idle + 1 / 60; if (idle > 1.5) { left = opt.strikes; idle = 0; }
      if (!side && !block) { if (d > 2.0) fwd = true; else if (!a && left > 0 && p.mode === 'move' && !p.act && p.stam > 25) { await press('attack'); left--; } }
      G.hold('forward', fwd); G.hold('block', block); if (!side) G.hold('left', false);
      await step(); t.secs += 1 / 60;
    }
    G.hold('forward', false); G.hold('left', false); G.hold('block', false);
  };
  // the archer and the mage (WAYS): where it stands to begin, and the fight. `from` and `shots` are told of each fight
  let from = 0, shots = 0, dry = false;
  const stand = (f) => {
    const Z = Zones[p.zone], y = f.pos.y;
    for (const r of [way.off, 9, 6]) for (let i = 0; i < 8; i++) {
      const a = Math.PI / 4 + i * Math.PI / 4, x = f.pos.x + Math.sin(a) * r, z = f.pos.z + Math.cos(a) * r;
      if (Math.abs(Z.groundAt(x, z, y + 1) - y) < 1.5 && !Z.blocked(x, y + 1.2, z, 0.5) && Z.sight(x, y + 1.4, z, f.pos.x, y + 1.4, f.pos.z)) { G.go(x, z, 0); return; }
    }
    G.go(f.pos.x + 2.5, f.pos.z + 2.5, 0);
  };
  const range = async (f, secs) => {
    let seen = null, how = '', cool = 0, left = opt.strikes, idle = 0, drawn = 0, last = null; const x0 = p.pos.x, z0 = p.pos.z; shots = 0; dry = false; from = Math.round(Math.hypot(f.pos.x - p.pos.x, f.pos.z - p.pos.z));
    const hand = handOf(ITEMS[c.equip.weapon]), quick = MOVES[hand.quick], held = MOVES[hand.held];
    for (let i = 0; i < secs * 60 && !p.dead && !f.dead; i++) {
      const d = Math.hypot(f.pos.x - p.pos.x, f.pos.z - p.pos.z); G.cam.yaw = Math.atan2(-(f.pos.x - p.pos.x), -(f.pos.z - p.pos.z)); p.target = f;
      const a = f.act, due = a && a.def.hit ? a.def.hit[0] / (a.rate || 1) - a.t : 9, inside = d < way.close; let side = false, block = false;
      cool -= 1 / 60;
      if (a !== seen) { if (!a) left = opt.strikes; seen = a; const r = rnd(); how = !a ? '' : r < opt.roll ? 'roll' : r < opt.roll + opt.guard * 0.75 ? 'guard' : r < opt.roll + opt.guard ? 'parry' : 'take'; }
      /* a held shot is let go when it is full, or when a blow is nearly on the one holding it */
      if (drawn > 0) { drawn += 1 / 60; if (drawn > FULL || (a && due > 0 && due < 0.4 && inside)) { G.hold('heavy', false); drawn = 0; } }
      if (a && due <= 0 && inside && drawn === 0 && (how === 'guard' || how === 'parry') && a.def.hit && a.t < a.def.hit[1] / (a.rate || 1)) block = true;
      if (a && due > 0 && inside && drawn === 0) {
        if (how === 'roll' && due < 0.16 && cool <= 0) { side = true; G.hold('left', true); await press('dodge'); cool = 0.5; }
        else if (how === 'guard' && due < 0.5) block = true;
        else if (how === 'parry' && due < 0.12) block = true;
      }
      idle = a || left > 0 ? 0 : idle + 1 / 60; if (idle > 1.5) { left = opt.strikes; idle = 0; }
      if (!side && !block && drawn === 0 && p.mode === 'move' && !p.act) {
        if (d > way.near && p.canBegin(held)) { G.hold('heavy', true); drawn = 1 / 60; }
        else if ((!inside || (!a && left > 0)) && p.canBegin(quick)) { await press('attack'); if (inside) left--; }
      }
      /* it gives ground inside `near` while it has room left, and follows one that draws away past its own stand-off (a foe
         with a bow of its own) */
      G.hold('back', !side && !block && d < way.near && Math.hypot(p.pos.x - x0, p.pos.z - z0) < way.room); G.hold('forward', !side && !block && drawn === 0 && d > way.off + 2); G.hold('block', block); if (!side) G.hold('left', false);
      await step(); t.secs += 1 / 60;
      if (p.act && p.act !== last && p.act.def.shot) shots++; last = p.act;
      /* an empty quiver ends the try: the next begins with it made up again, and the foe as it was left */
      if (way.arrows && !p.act && count('arrow') < 1) { dry = true; break; }
    }
    G.hold('heavy', false); G.hold('back', false); G.hold('forward', false); G.hold('left', false); G.hold('block', false); p.target = null;
  };
  const whole = () => { p.hp = p.hpMax; p.stam = p.stamMax; p.mp = p.mpMax; p.flasks = p.flaskMax; p.post = 0; };
  /* The people keep hours (actors/folk-day.js; Session 3588). The run's own clock is a new game's 8.6 and its minutes of
     play; whoever is due is found where that hour has them, at work or at the inn, and where they are abed (or, for a trade,
     every counter is shut) it does what a player would: it passes the night at a rest and finds them at eight */
  const hours = () => (8.6 + t.secs / 100 + t.slept) % 24;
  const sleep = (why) => { const h = hours(); t.nights.push(why + ' at ' + h.toFixed(1)); t.slept += (8 - h + 24) % 24; };
  const meet = (who) => { const f = G.folk.find((o) => o.id === who); if (f && f.day && f.day.place(hours()).abed) sleep(who); t.last = who + ' at ' + hours().toFixed(1); };
  const DO = {
    road: (m) => { for (let i = 0; i < Math.round(m * opt.sprint / 10); i++) G.emit('ran'); for (let i = 0; i < Math.round(m / 100); i++) G.emit('jumped'); t.secs += m * opt.sprint / 7.3 + m * (1 - opt.sprint) / 4.9; },
    stage: (q, s) => { const w = GIVER[q + ':' + s] || (s === 100 && GIVER[q]); if (w) meet(w); setStage(q, s); },
    zone: async (name) => { if (G.zone !== name) { showZone(name); await run(20, 1 / 30); } },
    wear: (id) => {
      if (way.laid && (id === 'iron_sword' || id === 'round_shield')) { if (id === 'iron_sword' && way.better) { give(way.better, 1, true); equip(way.better); } return; }
      give(id, 1, true); equip(id);
    },
    /* what Bram hands over is taken up at the North Door and put away for the keeper, who takes all harm alike */
    hold: (id) => { if (!way.laid && c.equip.weapon !== id) equip(id); },
    give: (id, n) => give(id, n, true),
    take: (id, n) => take(id, n),
    trade: (n) => { const h = hours(), at = ['bram', 'mira', 'barnaby', 'corwin'].map((id) => G.folk.find((o) => o.id === id)).filter((f) => f && f.day); if (at.length && !at.some((f) => f.day.place(h).post)) sleep('the shops'); for (let i = 0; i < n; i++) gain('speech', 0.5); },
    sigil: (how) => { setGate('gaoth', how === 'seal' ? 'mend' : 'take'); GATES.gaoth.pay(); },
    /* how the fighter places its points, written down (Session 3457): of each level's two, the first in Vigour and the
       second in what feeds the weapon in its hand (Might, for the sword) and in Endurance by turns, the weapon's first */
    rest: () => { whole(); spawnFoes(); takeLevel(); while (c.points > 0) { const n = placed(c.attrs); placePoints({ [n % 2 === 0 ? 'vig' : n % 4 === 1 ? attrFor(ITEMS[c.equip.weapon]) || 'might' : 'end']: 1 }); } whole(); },
    fight: async (id) => {
      for (let tries = 0; tries < 4; tries++) {
        const f = G.foes.find((x) => x.id === id); if (!f) { if (!t.gone.includes(id)) t.gone.push(id); return; } if (f.dead) return;
        const s0 = t.secs; whole();
        if (way.laid) { if (way.arrows && count('arrow') < way.arrows) give('arrow', way.arrows - count('arrow'), true); stand(f); G.cam.init = false; await run(6, 1 / 60); await range(f, 120); }
        else { G.go(f.pos.x + 2.5, f.pos.z + 2.5, 0); G.cam.init = false; await run(6, 1 / 60); await duel(f, 120); }
        told.push(id + ' ' + Math.round(t.secs - s0) + 's ' + (p.dead ? 'the ' + way.who + ' fell' : f.dead ? 'won with ' + Math.round(p.hp) + ' of ' + p.hpMax : dry ? 'the quiver ran dry' : 'neither fell')
          + (way.laid ? ', from ' + from + ' m, ' + shots + ' loosed' + (f.dead || p.dead ? '' : ', the foe at ' + Math.round(f.hp) + ' of ' + f.hpMax + ' and ' + Math.round(Math.hypot(f.pos.x - p.pos.x, f.pos.z - p.pos.z)) + ' m off') : ''));
        if (p.dead) { t.deaths++; p.revive(p.pos.x, p.pos.z, 0); G.control = true; f.reset(); await run(20, 1 / 30); } else if (f.dead) { await run(40, 1 / 30); return; }
      }
      t.lost.push(id);
    },
  };
  const ids = Object.keys(c.skills), lv = (k) => c.skills[k][0];
  const tot = (k) => { let s = c.skills[k][1]; for (let l = 0; l < lv(k); l++) s += need(l); return s; };
  const base = Object.fromEntries(ids.map((k) => [k, tot(k)]));
  const best = () => { const k = ids.reduce((a, b) => (lv(b) > lv(a) ? b : a)); return SKILLS[k].name + ' ' + lv(k); };
  const SHORT = { blade: 'Blade', blunt: 'Blunt', bow: 'Bow', guard: 'Guard', hand: 'Hand', athletics: 'Athl', acrobatics: 'Acro', armour: 'Arm', arcana: 'Arc', sneak: 'Snk', speech: 'Spch', alchemy: 'Alch' };
  const cells = (label, list) => label.padEnd(25) + list.map((s) => String(s).padStart(String(s).length > 6 ? 8 : 7)).join('');
  const head = () => (way.laid ? `the ${way.who} stands off ${way.off} m, looses the held shot beyond ${way.near} m and the quick one inside it, giving ground as far as ${way.room} m; inside ${way.close} m it puts ${opt.strikes} into an opening, and means to roll through ${opt.roll * 10} blows in ten and guard ${opt.guard * 10}; it sprints ${opt.sprint * 100}% of the road${opt.seed === 7 ? '' : ' (seed ' + opt.seed + ')'}\n`
    : `the fighter swings ${opt.strikes > 20 ? 'without pause' : opt.strikes + ' to an opening'}, means to roll through ${opt.roll * 10} blows in ten and guard ${opt.guard * 10}; it sprints ${opt.sprint * 100}% of the road${opt.seed === 7 ? '' : ' (seed ' + opt.seed + ')'}\n`)
    + cells('', ['level', 'marks', ...ids.map((k) => SHORT[k] || k), 'hits', 'slips', 'guards', 'parries', 'taken', 'deaths', 'mins']);
  const go = async (i, show = {}) => {
    const [label, steps] = i < 0 ? ['a new character', []] : ROUTE[i];
    if (opt.watch && i >= 0) G.emit('banner', label, 'The ' + way.who + ': level ' + c.level + ' · ' + best());
    for (const [what, ...a] of steps) { await DO[what](...a); G.noDraw = true; }
    const rows = [cells(label, [c.level, c.marks + '/' + levelCost(c.level), ...ids.map(lv), t.hits, t.slips, t.guards, t.parries, t.taken, t.deaths, Math.round(t.secs / 60)])];
    if (show.fights) for (const f of told) rows.push('    ' + f);
    if (show.raw) rows.push(cells('  practice', ['', '', ...ids.map((k) => +(tot(k) - base[k]).toFixed(1)), '', '', '', '', '', '', '']));
    told = [];
    return { table: rows.join('\n'), line: `${label}: level ${c.level}, ${c.marks} of ${levelCost(c.level)} toward the next · ${best()} · ${t.hits} blows landed, ${t.taken} taken, ${t.deaths} ${t.deaths === 1 ? 'fall' : 'falls'}` };
  };
  const end = () => (t.last ? 'the people, by the clock: ' + (t.nights.length ? 'a night passed for ' + t.nights.join(', ') : 'none was abed when wanted') + '; the last met was ' + t.last + '\n' : '') + (t.gone.length ? 'THE ROUTE NAMES FOES THE VALE NO LONGER HAS: ' + t.gone.join(' ') + ' (mend ROUTE in src/curve.js)\n' : '')
    + (t.lost.length ? 'gave up on: ' + t.lost.join(' ') + ' (the route goes on as if it had fallen)\n' : '') + (G.errs.length ? G.errs.length + ' errors in the page: ' + G.errs.join(' | ').slice(0, 600) : '');
  return { opt, go, head, end, stops: ROUTE.length, who: way.who };
}

// the run, watched: once the title is up it begins, and each stop's line is added to a slip in the corner
export async function watch(o = {}) {
  while (!(G.step && G.Panels && G.Panels.current === 'title')) await new Promise((r) => requestAnimationFrame(r));
  const C = begin({ watch: 1, ...o }), slip = document.createElement('pre');
  slip.style.cssText = 'position:fixed;left:14px;bottom:14px;margin:0;padding:10px 14px;max-width:62vw;white-space:pre-wrap;font:13px/1.5 ui-monospace,Consolas,monospace;color:#f3e9d2;background:rgba(20,14,8,.72);border-radius:6px;z-index:50;pointer-events:none';
  document.body.appendChild(slip);
  const lines = ['The curve’s run: a plain ' + C.who + ' plays the vale’s fights, at ' + C.opt.watch + '× the speed of play. The roads are skipped.'];
  for (let i = -1; i < C.stops; i++) { slip.textContent = lines.join('\n'); lines.push((await C.go(i)).line); }
  const last = C.end(); if (last) lines.push(last);
  lines.push('The run is over. Your own save was not touched.'); slip.textContent = lines.join('\n');
  /* the loop and the hands go back to whoever is watching */
  G.noDraw = false; G.manual = false; G.testing = false;
}
