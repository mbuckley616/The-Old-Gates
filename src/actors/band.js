// A band: enemies who hold one place together, and answer for each other (Session 3510). Michael, 24 Dec 2026, of
// Greywatch: "If any of these outlaws are attacked, they should all engage the player. I was able to kill the two out
// front and nothing else happened." A row of a region's `foes` that carries `band: '<name>'` is one of that band
// (actors/foes.js keeps the name on the body, and this file is the one place that reads it), and `band(name, def)`
// says what the band is. Nothing else changes for one who is of no band.
//
// A band is roused when one of its own
//   is struck or shot and lives (it is in the fight, and less than whole);
//   has seen its mark and fought it `beat` seconds (the time it takes to shout);
//   is killed while it was in a fight; or
//   is killed unseen, and another of the band, living, has a clear sight of where it fell (within its own sight, and
//   before it unless it is within five metres). A kill nobody saw rouses nobody: a blow or an arrow from hiding
//   that kills in one takes a sentry off the wall and the fort sleeps on. An arrow that misses is not heard.
// Roused, its horn is blown (`horn`, a sound, heard wherever the player stands; and a line on the banner), and every
// one of them comes: each wakes in turn, the nearest to the trouble first, `gap` seconds apart (so that they come in ones and twos, not as a wall), and whoever
// the band names `last` after the rest. They come by the game's own movement, by the way their place names (its
// zone's `via`: world/collide.js), and each is held to the fight for as long as the band is roused: its leash is let
// go, and it keeps its mark `far` metres off. One with a `post` on its row shoots from where it stands; one the band
// gives a `station` goes there first (the place's `via` again) and shoots from it.
// It stays roused until the player is dead, or out of the zone, or `far` metres from the band's place. Then every one
// of them walks home (a banded body is given its way home by its zone's `via` too), and it can be roused again.
//
// Nothing is saved: a band's state is of the fight, and a rest or a death makes the bodies again. Solo it answers to
// `targetOf`, as every foe does. First guesses, every number.
import { G, say } from '../game/ctx.js';
import { Zones } from '../world/collide.js';

export const BAND = { far: 120, beat: 1.2, gap: 0.8, first: 0.35, last: 2.5, near: 5 };
export const BANDS = {};
/* def: { zone, at: [x, z] (its place), far, horn (a sound's name), line (the banner's words), last: (e) => bool,
   station: (e) => what its place's `via` reads, or null } */
export function band(name, def) { BANDS[name] = { far: BAND.far, horn: 'horn', line: '', ...def, name, roused: false, since: 0 }; return BANDS[name]; }
export const bandOf = (e) => (e && e.band && BANDS[e.band]) || null;
export const roused = (name) => !!(BANDS[name] && BANDS[name].roused);

/* Groups (Session 3529). Michael, 24 Dec 2026: "I feel like we need more situations where there are 2 or more enemies
   clustered together. All of these enemies are really easy to overpower if there's only one of them." Those of a
   region's table who stand within `GANG.link` metres of one another (a chain of them counts), in one zone, are a band
   with no horn and no line: touch one and the group comes, each `gap` seconds after the last, and nobody else does.
   A row that names its own band keeps it. The kinds in `SOLO` are fights by themselves and are never of a group, nor
   is anything that runs (`prey`, asked of the caller), nor the crypt's three: a first fight is one enemy. A group
   gives up `GANG.far` metres from where it was roused. Its name is its first row's id, so it is the same after a
   reload. */
export const GANG = { link: 16, far: 55 };
export const SOLO = new Set(['bear', 'stalker', 'troll', 'duelist', 'gargoyle', 'mimic', 'sentinel', 'chieftain', 'warden', 'colossus', 'leviathan', 'ember', 'ice', 'spider' /* the nests are groups by their own rule (actors/spider.js): one drops, the rest follow */]);
export function gangs(rows, region, prey) {
  for (const name in BANDS) if (BANDS[name].gang) delete BANDS[name];
  for (const o of rows) if (o.gang) { delete o.band; delete o.gang; }   /* a row kept between calls (a room's own list) is grouped afresh */
  const free = rows.filter((o) => !o.band && !o.alone /* a row may say it answers for nobody (Session 3799) */ && !SOLO.has(o.kind) && o.zone !== 'crypt' && !prey(o)), seen = new Set();
  for (const first of free) {
    if (seen.has(first)) continue;
    const zone = first.zone || region, group = [first], y = (o) => o.y || 0; seen.add(first);
    for (let i = 0; i < group.length; i++) for (const o of free) if (!seen.has(o) && (o.zone || region) === zone && Math.hypot(o.x - group[i].x, o.z - group[i].z) + Math.abs(y(o) - y(group[i])) <= GANG.link) { seen.add(o); group.push(o); }
    if (group.length < 2) continue;
    const name = 'gang:' + first.id; for (const o of group) { o.band = name; o.gang = true; }
    band(name, { zone, at: [first.x, first.z], far: GANG.far, horn: null, gang: true });
  }
  return rows;
}
const members = (b) => G.foes.filter((e) => e.band === b.name && e.zone === b.zone);

/* one of the band is held to the fight for as long as the band is roused, and wakes at `at` */
function enlist(b, e, at) {
  if (!e.kept) e.kept = { sight: e.sight, leash: e.leash, posted: e.posted };
  e.leash = 1e9; e.sight = Math.max(e.sight, (b.far + 40) / 2.8);   /* it gives the fight up at 2.8 sights: past where the band does */
  if (b.station) e.station = b.station(e) || null;
  e.rouseAt = at;
}
function rouse(b, who, at) {
  b.roused = true; b.since = G.t;
  if (b.gang) b.at = [at.x, at.z];   /* a group's place is where the trouble began: a pack is wherever its round has it */
  const p = G.player, d = p ? Math.hypot(p.pos.x - b.at[0], p.pos.z - b.at[1]) : 0;
  if (b.horn) say(b.horn, null, Math.max(0.45, Math.min(1, 1.25 - d / 160)));
  if (b.line) G.emit('banner', '', b.line);
  const live = who.filter((e) => !e.dead).sort((m, n) => Math.hypot(m.pos.x - at.x, m.pos.z - at.z) - Math.hypot(n.pos.x - at.x, n.pos.z - at.z));
  let n = 0; const gap = b.gap ?? BAND.gap;   /* a band may be slower to its feet than most (three boars asleep: world/valefour.js; Session 3565) */
  for (const e of live) enlist(b, e, G.t + BAND.first + (n++) * gap);
  const late = live.filter((e) => b.last && b.last(e)), t = G.t + BAND.first + n * gap + BAND.last;
  for (const e of late) e.rouseAt = t;
  G.emit('band', b.name, true);
}
function standDown(b, who) {
  b.roused = false;
  for (const e of who) {
    if (e.kept) { e.sight = e.kept.sight; e.leash = e.kept.leash; e.posted = e.kept.posted; e.kept = null; }
    e.rouseAt = 0;
    if (!e.dead && e.ai === 'fight') { e.ai = 'return'; e.release(); e.unbalk(); }
    if (!e.dead) e.homeAt = G.t + e.distHome() / (e.k.walk * 1.7) + 4;   /* when it would be home, if nobody were there to see it walk */
  }
  G.emit('band', b.name, false);
}
/* does a living one of the band see where this one fell */
function witnessed(who, e) {
  const Z = Zones[e.zone];
  for (const o of who) {
    if (o === e || o.dead) continue;
    const dx = e.pos.x - o.pos.x, dz = e.pos.z - o.pos.z, d = Math.hypot(dx, dz);
    if (d > (o.kept ? o.kept.sight : o.sight)) continue;
    if (d > BAND.near && (o.fx * dx + o.fz * dz) / d < 0.1) continue;
    if (Z.sight(o.pos.x, o.pos.y + o.height * 0.8, o.pos.z, e.pos.x, e.pos.y + 0.6, e.pos.z)) return true;
  }
  return false;
}

export const Bands = {
  update(dt, p) {
    for (const name in BANDS) {
      const b = BANDS[name]; if (b.zone !== G.zone) { if (b.roused) standDown(b, members(b)); continue; }
      const who = members(b); if (!who.length) { b.roused = false; continue; }
      if (b.roused) {
        if (!p || p.dead || p.zone !== b.zone || Math.hypot(p.pos.x - b.at[0], p.pos.z - b.at[1]) > b.far || (b.lost && b.lost(p)) /* it is where none of them can come (world/valefour.js; Session 3565) */) { standDown(b, who); continue; }
        for (const e of who) {
          if (e.dead) { e.fell = true; continue; }
          if (!e.kept) enlist(b, e, G.t);   /* one who joined a band already roused (the Outlaw Chief's call, actors/chief.js) */
          if (e.posted) e.unbalk();   /* one at a post is not balked by the post's own stone */
          if (e.rouseAt && G.t >= e.rouseAt && (e.ai === 'idle' || (e.ai === 'return' && !e.off))) e.aggro(true);
        }
        continue;
      }
      let at = null;
      for (const e of who) {
        /* nobody steps a body its mark is 120 m from (actors/foes.js): one stood down out there is put home once it
           would have walked there, whole, as a pack out of sight is put where the hour has it */
        if (e.homeAt && !e.dead) { if (e.ai === 'idle') e.homeAt = 0; else if (G.t >= e.homeAt && (!p || p.zone !== e.zone || e.dist(p) >= 120)) { e.reset(); e.stn = 0; e.homeAt = 0; } }
        if (e.dead) { if (!e.fell) { e.fell = true; if (e.fought || witnessed(who, e)) at = e.pos; } continue; }
        e.fought = e.ai === 'fight'; if (G.gatecast && G.gatecast.hushed(e)) continue;   /* nobody hears it (game/gatecast.js; Session 3912) */
        if (e.fought && (e.hp < e.hpMax || e.aiT > BAND.beat)) at = e.pos;
      }
      if (at && p && !p.dead && !(b.lost && b.lost(p))) rouse(b, who, at);
    }
  },
};
/* bodies made again (a rest, a death, a region loaded): whoever is already dead fell before anyone was here to see it */
G.on('foes', (add) => { if (add) return; /* bodies added to those there (a night's wraiths, a stalker) change nothing */ for (const name in BANDS) BANDS[name].roused = false; for (const e of G.foes) if (e.band && e.dead) e.fell = true; });
