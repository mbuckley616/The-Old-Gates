// Two of the night's fights given a place in the world (Session 3434). Asked where they should live, with "the bear in
// the first valley's woods" and "the quilled hunter in the Deepwood at night" as the suggestion, Michael, 23 Dec 2026:
// "Agree with proposed locations." What each is and how it fights is its own module's (actors/bear.js, actors/stalker.js)
// and nothing of that is changed here: this file says where they are, when, and how they are met.
//
//   The bear: two in the vale, one in the high wood of the north-west and one in the low wood of the south-west, each
//   on a round of three clearings that it walks by the hour, as a pack does (world/layout.js, `roamAt`). It is seen
//   before it is met (`WARY`): at 34 m it stops and turns to you and growls; at 20 m it rears and roars; and it comes
//   only at one who is inside 10 m, or who has stood inside 26 m for four and a half seconds after the roar, or who has
//   struck it. Step back past 26 m and it only watches; keep past 42 m for ten seconds and it goes back to its round.
//   Beaten, its wood is empty for two to four days and then another walks the same round.
//
//   The quilled stalker: one, in the Deepwood, from dusk to dawn (`HUNT.night`). Each night's roll picks which of
//   three stretches of deep wood it hunts. It prowls a small round there; one who has been inside that stretch for
//   twelve seconds is found, wherever in it they stand, and it comes. It gives up 100 m from the stretch's middle, and
//   at dawn it turns away and is gone. Beaten, it is gone until another night's roll.
//
// Nothing of where they are is saved: a round and a night's ground are read off the hour and the day, the same for
// everyone who asks. What is saved is the world's row remembering, by place, the day a bear fell or the night the
// stalker did (`S.w.flags`, under the foe's own id). Every number is a first guess.
import { G, say } from '../game/ctx.js';
import { S, flag, setFlag } from '../game/state.js';
import { Zones } from './collide.js';
import { roamAt } from './layout.js';
import { rng } from '../core/util.js';
import { BEAR_MOVES } from '../actors/bear.js';

/* Each round was found by a script (thrown away) as the packs' were: every point level, dry and 9 m or more from any
   trunk or rock, every leg clear by 1.8 m, and all of it 120 m or more from every pack's round, 90 m from a road, 110 m
   from every jump-in's standing ground, 380 m from the village's houses, and clear of every site, chest, standing
   enemy and column of rising air. `phase` sets where on its round the hour finds it; `from` is where its jump-in stands: open ground sixty metres east
   of the second clearing, picked from pictures for a clear view of the bear at rest there */
export const BEARS = [
  { id: 'highwood', route: [[-554, -636], [-488, -612], [-578, -594]], phase: 0.4, from: [-428.5, -620] },
  { id: 'lowwood', route: [[-448, 740], [-382, 758], [-364, 698]], phase: 2.2 },
];
export const WARY = { watch: 34, warn: 20, rush: 10, wait: 4.5, back: 6, far: 8, lose: 10, again: 14, crouch: 0.5, away: [2, 4], spawn: 130 };
/* dusk is over and it is dark by seven; first light is at six (render/sky.js). `r`: a stretch's reach about its middle;
   `leash`: how far from the middle it will follow; `sight`: how far it can be from its mark and still be hunting it
   (2.8 times this, as every foe's is); `find`: the seconds in its stretch before it has your scent; a stretch's `from`:
   where its jump-in stands, 48 m from where the stalker is just after dusk, on level ground with a clear line to it */
export const HUNT = { night: [19, 5.5], r: 70, leash: 100, sight: 45, find: 12, spawn: 60, gone: 75, slink: 45,
  grounds: [
    { id: 'eastwood', x: 158, z: -580, route: [[148, -584], [142, -536], [184, -620]], phase: 0.3, from: [183.1, -551.3] },
    { id: 'westwater', x: -456, z: -256, route: [[-468, -244], [-420, -232], [-468, -288]], phase: 1.6, from: [-466.4, -244.3] },
    { id: 'northwood', x: -184, z: -698, route: [[-168, -684], [-186, -720], [-198, -690]], phase: 2.9, from: [-208.1, -736.9] },
  ],
  /* the Gilded Coast's (Session 3755): one, under the great falls, on one bank of the river or the other, by a roll of its own */
  coast: [
    { id: 'fallsnorth', x: -430, z: -146, route: [[-430, -146], [-466, -150], [-438, -126]], phase: 0.3, from: [-390, -122] },
    { id: 'fallssouth', x: -404, z: 26, route: [[-404, 26], [-436, 30], [-372, 24]], phase: 1.6, from: [-356, 20] },
  ] };

export const isNight = (hour) => hour >= HUNT.night[0] || hour < HUNT.night[1];
/* a night is numbered by the day its dusk fell on: the small hours belong to the evening before */
export const nightOf = (day, hour) => (hour < HUNT.night[1] ? day - 1 : day);
/* which stretch it hunts on a night: one roll a night, keyed by the night alone, so everyone is told the same */
export const huntAt = (night) => HUNT.grounds[rng('wild:stalker:' + night).int(0, HUNT.grounds.length - 1)];
export const coastHunt = (night) => HUNT.coast[rng('wild:stalker:coast:' + night).int(0, HUNT.coast.length - 1)];
const groundOf = (id) => [...HUNT.grounds, ...HUNT.coast].find((g) => 'wild:stalker:' + g.id === id);
/* is a bear on its round on this day: yes, unless one fell there and the days it stays empty are not yet up */
export function bearHere(b, day) {
  const fell = flag('wild:bear:' + b.id); if (typeof fell !== 'number') return true;
  return day >= fell + rng('wild:bear:' + b.id + ':' + fell).int(WARY.away[0], WARY.away[1]);
}
/* where one on a round is at an hour (the middle of a pack of one) */
export const roundAt = (o, hour, out = {}) => roamAt(o.route, hour, o.phase, out, G.sky ? G.sky.dayLength : 2400);

const day = () => S.w.day || 1;
const bearRow = (b) => ({ id: 'wild:bear:' + b.id, kind: 'bear', zone: 'vale', x: b.route[0][0], z: b.route[0][1], route: b.route, phase: b.phase, slot: [0, 0] });
const stalkerRow = (g, zone) => ({ id: 'wild:stalker:' + g.id, kind: 'stalker', zone, x: g.route[0][0], z: g.route[0][1], route: g.route, phase: g.phase, slot: [0, 0] });
/* the rows they are made from (actors/foes.js, `table`): the bears that are in their woods today, and by night the
   stalker in tonight's stretch unless it fell there tonight */
export function wildRows(region, hour) {
  if (region === 'vale') return BEARS.filter((b) => bearHere(b, day())).map(bearRow);
  if ((region === 'deepwood' || region === 'coast') && isNight(hour)) { const n = nightOf(day(), hour), g = region === 'coast' ? coastHunt(n) : huntAt(n); return flag('wild:stalker:' + g.id) === n ? [] : [stalkerRow(g, region)]; }
  return [];
}
/* the world remembers by place: the day a bear fell, the night the stalker did (a named change, on the world's row) */
G.on('death', (o) => {
  const id = String((o && o.id) || '');
  if (id.startsWith('wild:bear:')) setFlag(id, day());
  else if (id.startsWith('wild:stalker:')) setFlag(id, nightOf(day(), G.sky ? G.sky.hour : S.w.hour || 0));
});

const _q = {};
const mine = (f) => typeof f.id === 'string' && f.id.startsWith('wild:');
/* a bear that is one of its region's packs (the mine's by Ironhaven, the Coast's oak wood's) warns as these do; who is there is its pack's (Session 3947) */
const warns = (f) => mine(f) || f.type === 'bear' && String(f.id).startsWith('pack:');
function remove(f) {
  const i = G.foes.indexOf(f); if (i < 0) return;
  if (G.player && G.player.target === f) G.player.target = null;
  if (G.boss === f) G.boss = null;
  f.release(); f.dispose(); G.foes.splice(i, 1); const k = G.actors.indexOf(f); if (k >= 0) G.actors.splice(k, 1);
}
/* it stops where it is: its round is set aside and its home is where it stands (or `at`) */
function stand(f, w, at) { f.route = null; f.pace = 0; f.home.x = at ? at.x : f.pos.x; f.home.z = at ? at.z : f.pos.z; f.home.yaw = f.yaw; w.off = true; }
function resume(f, w) { f.route = w.round; f.stay = false; f.leash = w.leash ?? f.k.leash; w.off = false; w.st = 'calm'; w.t = 0; }

/* one walking home with nobody within sight of it is not stepped (actors/foes.js: a foe 120 m off stands still), and with
   its round set aside nothing would put it back: it is set at its home, whole, and takes its round up again */
function unseen(f) { if (f.zone !== G.zone || f.dist(G.player) >= 120) f.reset(); }

// ---- the bear, when it is not fighting: it watches, then warns, and only then comes
function bear(f, dt, tg) {
  const w = f.wild || (f.wild = { st: 'calm', t: 0, see: 0, sees: false, round: f.route, leash: f.leash /* as its grade has it */, off: false });
  if (f.ai === 'fight') { f.sight = f.k.sight; if (!w.off) stand(f, w); f.stay = false; w.st = 'fight'; return; }
  /* its own eyes are shut while it is at peace: who it turns on, and when, is decided here */
  f.sight = 0;
  if (f.ai !== 'idle') { unseen(f); return; }
  if (w.st === 'fight') resume(f, w);
  if (!tg || tg.dead || f.act) { if (w.st !== 'calm' && !f.act) resume(f, w); return; }
  const d = f.dist(tg), k = tg.sneak ? WARY.crouch * (tg.hideK || 1) : 1; /* Sneak shortens it (Session 3605) */
  w.see -= dt; if (w.see <= 0) { w.see = 0.25; w.sees = d < WARY.watch * k + WARY.far + 4 && Zones[f.zone].sight(f.pos.x, f.pos.y + f.height * 0.8, f.pos.z, tg.pos.x, tg.pos.y + 1.4, tg.pos.z); }
  if (w.st === 'calm') {
    if (d < WARY.watch * k && w.sees) { w.st = 'watch'; w.t = 0; stand(f, w); f.stay = true; say('bear_growl', f.pos, 0.8); }
    return;
  }
  f.home.yaw = f.yawTo(tg);
  if (w.st === 'watch') {
    if (d < WARY.warn * k && w.sees) {
      w.st = 'warn'; w.t = 0;
      /* the warning: up on its hind legs, and the roar (its own notice, which it then does not give again as it comes) */
      if (G.t - (f.roarT ?? -99) > WARY.again) { f.roarT = G.t; f.yaw = f.home.yaw; f.begin(BEAR_MOVES.ROAR, tg, d); }
    } else if (d > WARY.watch * k + WARY.far || !w.sees) { w.t += dt; if (w.t > WARY.lose) resume(f, w); } else w.t = 0;
  } else if (w.st === 'warn') {
    w.t += dt;
    if (d < WARY.rush * k || w.t > WARY.wait) { f.sight = f.k.sight; f.stay = false; w.st = 'fight'; f.aggro(); }
    else if (d > WARY.warn * k + WARY.back) { w.st = 'watch'; w.t = 0; }
  }
}

// ---- the stalker by night: it prowls its round until someone has been in its stretch a while, and then it comes
function stalker(f, dt, tg, g) {
  const w = f.wild || (f.wild = { st: 'calm', t: 0, round: f.route, off: false });
  if (f.leaving) return;
  const hunt = () => { stand(f, w, g); f.sight = HUNT.sight; f.leash = HUNT.leash; w.st = 'hunt'; };
  if (f.ai === 'fight') { if (w.st !== 'hunt') hunt(); return; }
  if (f.ai !== 'idle') { unseen(f); return; }
  if (w.st === 'hunt') { resume(f, w); f.sight = f.k.sight; }
  if (tg && !tg.dead && Math.hypot(tg.pos.x - g.x, tg.pos.z - g.z) < HUNT.r) { w.t += dt; if (w.t >= HUNT.find) { hunt(); f.aggro(true); } } else w.t = 0;
}
/* dawn: it turns from whoever it was hunting and goes, and is gone once it is out of sight or has had its time */
function leave(f, p) {
  if (!f.leaving) {
    const d = f.dist(p) || 1; f.leaving = G.t; f.route = null; f.pace = 0; f.sight = 0; f.leash = 1e9;
    f.home.x = f.pos.x + (f.pos.x - p.pos.x) / d * 160; f.home.z = f.pos.z + (f.pos.z - p.pos.z) / d * 160;
    if (f.ai === 'fight' || f.ai === 'idle') { f.ai = 'return'; f.release(); }
  }
  if (f.zone !== G.zone || f.dist(p) > HUNT.gone || G.t - f.leaving > HUNT.slink) remove(f);
}

/* each frame of play (main.js): who is to be here is looked at twice a second, and those who are here are minded.
   `spawn` is `spawnFoes` and `targetOf` the one way a foe finds its mark (actors/foes.js), handed in by the frame */
export const Wild = {
  t: 0,
  update(dt, hour, spawn, targetOf) {
    const region = G.region, p = G.player;
    if (!G.started || G.opening || !p || G.zone !== region || !['vale', 'deepwood', 'ironhaven', 'coast'].includes(region)) return;
    this.t -= dt;
    if (this.t <= 0) {
      this.t = 0.5;
      const rows = wildRows(region, hour); let due = false, near = false;
      for (let i = G.foes.length - 1; i >= 0; i--) {
        const f = G.foes[i]; if (!mine(f) || f.zone !== region) continue;
        const row = rows.find((r) => r.id === f.id);
        if (f.dead) { if (f.gone) remove(f); }
        else if (!row) { if (f.type === 'stalker') leave(f, p); }
      }
      /* one who is due and not here is let in when nobody is near where it would stand */
      for (const r of rows) {
        if (G.foes.some((f) => f.id === r.id)) continue;
        due = true; const q = roundAt(r, hour, _q); if (Math.hypot(p.pos.x - q.x, p.pos.z - q.z) < (r.kind === 'bear' ? WARY.spawn : HUNT.spawn)) near = true;
      }
      if (due && !near) spawn(true);
    }
    for (const f of G.foes) {
      if (!warns(f) || f.dead || f.zone !== region) continue;
      if (f.type === 'bear') bear(f, dt, targetOf(f));
      else if (f.type === 'stalker') { if (f.leaving) leave(f, p); else stalker(f, dt, targetOf(f), groundOf(f.id)); }
    }
  },
};
